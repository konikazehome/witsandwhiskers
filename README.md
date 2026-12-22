# Wits & Whiskers

Static companion site for **Wits & Whiskers**, a cooperative family mystery game built around Sieglinde C. Othmer's books *Whims, Wits, and Whiskers* and *Adventure New Zealand: Beneath the Totaras*.

No build step. HTML, CSS, and a little JavaScript. Host the repository root as-is.

## Pages

| Path | Purpose |
| --- | --- |
| `/` | Play-first hub |
| `/play/` | Play menu |
| `/play/dog/` | Case 1 Team Dog screen (Red Vision) |
| `/play/cat/` | Case 1 Team Cat screen (Cyan Vision) |
| `/play/box/` | Case 1 physical box and card inspector |
| `/play/table/` | Shared table hub, soundscape, and Veranda Cam |
| `/c1/` | Case 1 Companion Hub |
| `/c1/soundtrack/` | Box-lid QR · ambient soundtrack |
| `/c1/exhibit-5/` | Exhibit 5 · Pig Barn Mozart Night Recording |
| `/c1/exhibit-6/` | Exhibit 6 · Miles's 10 Fence Posts Moonlight Clip |

Links and assets use relative paths, so the same files work at `witsandwhiskers.com`, a Cloudflare Pages preview, GitHub Pages, or a local server.

## Two-screen playtest

Open `/play/dog/` on one device and `/play/cat/` on the other. Each screen shows only that team's layer. Players describe what they see and do not show their screens.

## Local preview

```bash
python3 -m http.server 8000
```

Then open `http://127.0.0.1:8000/`.

## Deploy

**Cloudflare Pages:** connect the repo, leave the build command empty, and set the output directory to `/`.

**GitHub Pages:** serve the `main` branch from the repository root. `.nojekyll` is included so folders are published as-is.

**Grok Build / any static host:** publish this folder. `index.html` is the entry page.

## Swap in finished media

Case 1 media:

- `assets/audio/case1_silent_night_master.mp3` — NZ nocturnal soundscape
- `assets/video/veranda_cam_1105_take2_cam.mp4` — Veranda Cam, 11:05 PM
- `assets/audio/exhibit-5-placeholder.mp3` — Exhibit 5 stand-in

When the Exhibit 6 clip is ready, put it at `assets/video/exhibit-6.mp4` and swap the placeholder stage for the `<video>` tag noted in `c1/exhibit-6/index.html`.

## Credits

- Stories: Sieglinde C. Othmer
- Game emblem: Mr. Guinness (Team Dog) and Miles (Team Cat)
- The series is 3 standalone cases.
