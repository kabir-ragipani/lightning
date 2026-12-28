<p align="center"><img src="assets/logo/lightning-logo.webp" width="120" alt="LIGHTNING emblem"></p>

<h1 align="center">LIGHTNING</h1>
<p align="center"><b>Passo Volta. TEMPEST R. Own the road.</b><br>
Free browser racing — red, black, white. Phone steering wheel is free too.</p>

<p align="center">
  <a href="https://kabir-ragipani.github.io/lightning/"><b>▶ Play LIGHTNING</b></a>
</p>

![LIGHTNING homepage](docs/homepage-1280x720.jpg)

**Version 2026-12-28.7** — Pressing **Play now** opens the QR scanner:
scan it to drive with the free phone steering wheel, or tap
**Play with keyboard** below the QR to drive with keyboard/touch.
Based on 2026-12-28.6 (Done button fix, controller R Recover button,
red L logo, APEX R first/default) and the 2026-12-28.5 "IGNITION"
redesign. A 24 km mountain route (Laco Seren → Capo Volta), four cars
including the violet **TEMPEST R**, live traffic, four modes.

---

## What changed in 2026-12-28.5

### 1. One palette: red / black / white

Every screen — homepage, garage, HUD, pause, loading, pairing, controller
accents, favicon — is built from the same tokens.

| Token | Hex | Role |
|---|---|---|
| `--ln-black` | `#050505` | Page / loading background |
| `--ln-surface` | `#0d0d0f` | Raised panels, cards, menu rows |
| `--ln-red` | `#e10600` | Primary racing red — buttons, selected states, progress |
| `--ln-hot` | `#ff2a1f` | Hover / glow / gradient partner for red |
| `--ln-bright` | `#ff3b30` | Small red accents: chart, needle, active lamps, text links |
| `--ln-white` | `#f5f5f3` | Primary text, display headings |
| `--ln-muted` | `#a4a4ab` | Secondary text (AA on black: 8.9 : 1) |
| `--ln-line` | `rgba(255,255,255,.10)` | Hairlines, dividers |
| `--ln-amber` | `#ffb020` | **Only** for the damage/repair callout and error messages — the one "act now" tone |

Contrast: white on red `#e10600` = 5.1 : 1 (AA for bold/large text and
buttons), white on black = 19.6 : 1, muted grey on black = 8.9 : 1.
No gradient text, no purple, no blue chrome remains.

### 2. Homepage — the star

- Cinematic hero: photo-real Passo Volta coast road with the TEMPEST R,
  LIGHTNING title in Anton over the image, original emblem on black.
- One line of copy ("Passo Volta. Own the road."), one huge **Play now**
  button, a free phone-wheel strip, and visual rails: 4 car cards
  (TEMPEST R featured) + 4 mode cards with tiny spec numbers.
- Motion: staggered entrance, pointer parallax on hero and cards,
  animated Play button sheen, card lift on hover — transform/opacity
  only, GPU composited, fully disabled under `prefers-reduced-motion`.
- The game is **not** fetched until Play is pressed.

### 3. Every screen restyled

Garage (paint swatches, car list), route map (red elevation profile),
Volta Grand Prix and Passo Nord Climb setups, settings tabs/switches,
controls, loading (big % + real progress bar), pause, race HUD
(speedometer, minimap, position/standings, damage callout), QR pairing,
connecting/connected/error states, rotate-phone prompt, touch overlay.

In-game look is a single override sheet:
`games/lightning/assets/lightning-ui.css` (loaded after the game CSS) plus
a handful of hex literals in the bundle (elevation chart, speedometer
needle, assist lamps) recoloured to the tokens above. No game logic or
world art was changed.

### 4. Phone controller

Layout untouched (wheel, analog pedals, handbrake). Accents recoloured to
red/black/white; sensitivity, pedal response, layout side, button size
and tilt steering remain individually saved per device.

### 5. Loading + performance

| | Before (2026-12-28.4) | After (2026-12-28.5) |
|---|---|---|
| Game files in manifest | 75 (11 missing from ZIP) | 76 (all present) |
| Game payload raw | 70.2 MB | **63.1 MB** |
| Essential first load (no music / photo plates), gzip | ~47.0 MB | **47.1 MB** |
| Full game incl. music + 9 plates, gzip | — | **49.3 MB** (under the 50 MB CrazyGames cap) |
| Scenery photo plates | 2.88 MB JPEG (absent from ZIP) | **0.60 MB** WebP — 9 plates, 58–85 KB each |
| Music | 6.9 MB WAV (absent from ZIP) | 1.8 MB MP3 |
| Homepage first paint (gzip) | ~0.25 MB | ~0.35 MB (hero 94 KB + JS/CSS 65 KB + fonts 71 KB + logo) |
| Homepage incl. all car art | — | ~1.0 MB |

- Service-worker cache is keyed to the manifest version
  (`lightning-game-<version>`), so this release ships fresh files and a
  second visit is served from cache.
- Plates/music stream in the background after first paint; the game
  request starts only on Play; the loader reports real bytes.

---

## Screens

| | |
|---|---|
| ![Homepage 1024×600](docs/homepage-1024x600.jpg) | ![Homepage 1920×1080](docs/homepage-1920x1080.jpg) |
| ![Phone](docs/homepage-phone.jpg) | ![Pairing](docs/pairing.jpg) |
| ![Loading](docs/loading.jpg) | ![HUD](docs/hud.jpg) |
| ![Pause](docs/pause.jpg) | ![Garage](docs/garage.jpg) |
| ![Route](docs/route.jpg) | ![Grand Prix](docs/race.jpg) |
| ![Settings](docs/settings.jpg) | ![Phone controller](docs/controller.jpg) |

---

## Play

1. Open **kabir-ragipani.github.io/lightning** (or serve `dist/`).
2. Press **Play now** — drive with **WASD / arrows**, **Space** handbrake.
3. Want a wheel? Scan the QR from the phone-wheel strip; the controller
   opens in your phone browser — turn it sideways.

### Controls

| Input | Action |
|---|---|
| W / ↑ | Accelerate |
| S / ↓ | Brake / reverse |
| A D / ← → | Steer |
| Space | Handbrake |
| R | Recover & repair |
| C | Camera |
| Q / E, B | Look left/right, look back |
| P | Photo mode |
| F | Fullscreen |
| Esc | Pause / back |
| H / M / N / V / Z X | HUD, sound, next song, cruise, paddles |

Phone controller: drag the wheel (exactly 0 when untouched), analog
pedals, hold handbrake, secondary Controls panel for camera, look, photo,
pause, gears, exit. Multi-touch steer + throttle + handbrake works; tilt
steering and sensitivity are in the panel.

## Features

- Instant play first — keyboard and same-device touch work immediately.
  Phone wheel is a free optional extra (QR pairing, WebRTC DataChannel
  analog input, relay fallback).
- Four cars — VOLT GT (518 hp), APEX R (702 hp), BLAZE RS (362 hp) and
  TEMPEST R (790 hp, 362 km/h).
- Four ways to drive — free drive, Volta Grand Prix (6 cars, original
  fictional rivals), Passo Nord Climb time trial, scenic starts.
- Traffic density, day/weather moods, damage + repair, photo mode.
- Settings, records and paint choices saved locally.
- CrazyGames SDK hooks (loading finished, gameplay start/stop, midgame ad
  at natural breaks) are guarded and inert off-platform.
- Free for everyone — no accounts, no paywall.

## Run locally

```bash
npm install
npm run build      # type-check, build console + controller, copy games/ to dist/
npm start          # http://localhost:8080/apps/console/
```

`dist/` is the complete static site (console + controller + game);
host it anywhere. Tests: `npm test`, `npm run test:e2e` (needs the local
server running).

## Verified in this release

Checked end to end in Chrome (headless, software WebGL) at 1024×600 and
1280×720, zero console errors and zero failed requests:

- fresh load → homepage → Play now → drive with keyboard → pause →
  resume (pause keeps Resume selected even when the pointer rests on
  another row; real mouse hover still moves the selection);
- pause → garage (car/paint) → route → Grand Prix → Start race (grid,
  timer, position, HUD, in-race pause with Standings and Leave race) →
  settings → controls → trial setup;
- QR pairing: opened the pairing QR, followed its URL as a second
  browser (phone-sized) — the controller connected ("Connected") and the
  console switched to "Phone connected — launching LIGHTNING";
- homepage at 1024×600, 1280×720, 1366×768, 1440×900, 1920×1080,
  844×390 (phone landscape) and 390×844 (portrait) — no overlap, no
  horizontal overflow; loading overlay with live progress.

**Not verified in the sandbox** (please check on real devices): real
phone + laptop over WebRTC DataChannel (the pairing above ran on the
local signalling relay in one machine; the WebRTC path and relay
fallback code is unchanged from 2026-12-28.4), 60 fps on real GPUs,
finishing a full 24 km race to the results/standings screen, and the
CrazyGames portal itself (SDK hooks are guarded and inert off-platform).

## Tech

TypeScript + Vite multi-page build (console + controller), shared binary
input protocol, PeerJS signalling with WebRTC DataChannels, MQTT relay
fallback, versioned service-worker game cache.

## Credits & licences

- Driving game: **Strada — Passo Sera** by Leonxlnx and Strada
  contributors, MIT licence — see `games/lightning/LICENSE`,
  `games/lightning/NOTICE.md`. Display names rebranded to LIGHTNING.
  Full rename audit: `docs/RENAME-TABLE.md`.
- Three.js (MIT), QR Code Generator by Kazuhiko Arase (MIT), PeerJS (MIT).
- Fonts: Archivo + Anton (SIL Open Font License 1.1, `assets/fonts/`).
- Key art and scenery plates: AI-generated photo-real imagery created
  for this project (see `assets/CREDITS.md`). LIGHTNING emblem: original.

## Author

Kabir Ragipani — built for the GPT 6.3 Astra Arcade Challenge.
