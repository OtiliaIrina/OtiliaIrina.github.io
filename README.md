# Otilia Manasoiu — personal academic website

A static website (plain HTML, CSS and JavaScript) with a black background, an animated starfield and shooting stars. It is hosted on GitHub Pages at https://otiliairina.github.io.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Home: intro, research focus, news |
| `about.html` | Biography, teaching, seminars, CosmoHike |
| `research.html` | Analytical covariance, fiducial-cosmology tests, forecasts |
| `publications.html` | Papers and work in preparation |
| `talks.html` | DESI collaboration meeting talks and other talks |
| `code.html`, `cv.html` | Tools and short CV |
| `styles.css` | All styling (one shared stylesheet) |
| `stars.js` | Starfield + shooting stars, and the mobile menu |
| `assets/avatar-640.jpg` | Portrait used on the About page |

## Editing

- To add a talk or news item, copy an existing `<li>…</li>` block in `talks.html` or `index.html` and change the text.
- After changing `styles.css` or `stars.js`, bump the `?v=3` number at the end of their links in **every** page (for example to `?v=4`). Otherwise browsers may keep the old cached version.
- The starfield's density, brightness and shooting-star frequency are set near the top of `stars.js` (`makeStars`, `spawnMeteor`, and `nextMeteor = rand(3, 7)` for the gap in seconds).
- Users with "reduce motion" switched on get a still starfield without shooting stars.

## Preview locally

```bash
python -m http.server 8000
```

Then open http://localhost:8000.
