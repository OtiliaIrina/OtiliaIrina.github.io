/*
 * Starfield + shooting stars on a fixed, full-screen canvas.
 *
 * Fixes over the previous version:
 *  - stars are bigger and brighter (a few bright ones with a soft glow, slight colour tints);
 *  - star positions are stored as fractions of the screen, so a resize (e.g. the mobile
 *    address bar hiding while scrolling) rescales them instead of making them all jump;
 *  - shooting stars move in pixels per second, so they look the same on 60 Hz and 120 Hz screens;
 *  - shooting stars have a bright head and a tail that grows and fades;
 *  - "reduce motion" users get a still starfield and no animation loop.
 */
(() => {
  const canvas = document.getElementById('global-starfield');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let W = 0, H = 0, dpr = 1;
  let stars = [];
  let meteors = [];
  let nextMeteor = 1.2;      // seconds until the first shooting star
  let clock = 0;             // seconds of animation
  let lastFrame = null;
  let rafId = 0;

  const rand = (a, b) => a + Math.random() * (b - a);
  const TINTS = ['255,255,255', '255,255,255', '255,255,255', '200,222,255', '255,232,205'];

  function makeStars() {
    const count = Math.round(Math.min(480, Math.max(110, (W * H) / 4200)));
    stars = Array.from({ length: count }, () => {
      const bright = Math.random() < 0.07;
      return {
        x: Math.random(),                     // fraction of width
        y: Math.random(),                     // fraction of height
        r: bright ? rand(1.1, 1.7) : rand(0.35, 1.0),
        a: bright ? rand(0.8, 1.0) : rand(0.3, 0.8),
        tw: rand(0.5, 1.8),                   // twinkle speed (rad/s)
        ph: rand(0, Math.PI * 2),
        c: TINTS[Math.floor(Math.random() * TINTS.length)],
        glow: bright
      };
    });
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const newDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === W && h === H && newDpr === dpr) return;
    const areaChanged = !stars.length || Math.abs(w * h - W * H) / (W * H || 1) > 0.35;
    W = w; H = h; dpr = newDpr;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (areaChanged) makeStars();
    if (motionQuery.matches) drawFrame(0);
  }

  function spawnMeteor() {
    const scale = Math.min(1, Math.max(0.55, W / 1200));
    const angle = rand(2.45, 2.75);           // heading down and to the left (radians)
    const speed = rand(650, 1000) * scale;    // px per second
    meteors.push({
      x: rand(0.3, 1.05) * W,
      y: rand(-0.05, 0.4) * H,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,              // positive = downwards on the canvas
      age: 0,
      life: rand(0.7, 1.2),
      len: rand(140, 260) * scale,
      width: rand(1.2, 2.0),
      alpha: rand(0.75, 1)
    });
  }

  function drawStars(t) {
    for (const s of stars) {
      const twinkle = motionQuery.matches ? 1 : 0.72 + 0.28 * Math.sin(t * s.tw + s.ph);
      const a = s.a * twinkle;
      const x = s.x * W, y = s.y * H;
      if (s.glow) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, s.r * 5);
        g.addColorStop(0, `rgba(${s.c},${0.35 * a})`);
        g.addColorStop(1, `rgba(${s.c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, s.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(${s.c},${a})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMeteors(dt) {
    meteors = meteors.filter(m => m.age < m.life);
    for (const m of meteors) {
      m.age += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const p = Math.min(1, m.age / m.life);
      const fade = Math.sin(p * Math.PI);           // fade in, then out
      const tail = m.len * Math.min(1, p * 2.5);     // tail grows quickly
      const speed = Math.hypot(m.vx, m.vy);
      const tx = m.x - (m.vx / speed) * tail;
      const ty = m.y - (m.vy / speed) * tail;

      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, `rgba(255,255,255,${m.alpha * fade})`);
      grad.addColorStop(0.25, `rgba(190,225,245,${0.45 * m.alpha * fade})`);
      grad.addColorStop(1, 'rgba(160,180,230,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = m.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      const head = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 6);
      head.addColorStop(0, `rgba(255,255,255,${0.9 * m.alpha * fade})`);
      head.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFrame(dt) {
    ctx.clearRect(0, 0, W, H);
    drawStars(clock);
    if (!motionQuery.matches) drawMeteors(dt);
  }

  function loop(now) {
    const dt = lastFrame === null ? 0 : Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    clock += dt;
    nextMeteor -= dt;
    if (nextMeteor <= 0) {
      spawnMeteor();
      if (Math.random() < 0.18) setTimeout(spawnMeteor, rand(250, 700)); // occasional pair
      nextMeteor = rand(3, 7);
    }
    drawFrame(dt);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(rafId);
    lastFrame = null;
    if (motionQuery.matches) {
      meteors = [];
      drawFrame(0);
    } else {
      rafId = requestAnimationFrame(loop);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', start);
  resize();
  start();
})();

/* Mobile menu */
const menuButton = document.querySelector('.menu-button');
const navLinks = document.querySelector('.nav-links');
if (menuButton && navLinks) {
  menuButton.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
}

document.querySelectorAll('[data-year]').forEach(el => {
  el.textContent = new Date().getFullYear();
});
