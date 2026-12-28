<p align="center"><img src="assets/logo/lightning-logo.webp" width="120" alt="LIGHTNING emblem"></p>

<h1 align="center">LIGHTNING</h1>
<p align="center"><b>Passo Volta. McQueen 95. Own the road.</b><br>
Your laptop is the console. Your phone is the controller.</p>

<p align="center">
  <a href="https://kabir-ragipani.github.io/lightning/"><b>▶ Play LIGHTNING</b></a>
</p>

![LIGHTNING homepage](docs/homepage.jpg)

LIGHTNING is a premium browser racing game presented for the GPT 6.3 Astra
Arcade Challenge. A 24 km mountain route — Laco Seren, Bosco Pino, Villanova,
Seren Vale, Passo Nord and Riva Seren to Capo Volta — four premium cars
(including the red **McQUEEN 95**, fastest in the game), live NPC
traffic, and rival racers Lightning McQueen, Jackson Storm, Cruz
Ramirez, Chick Hicks and Doc Hudson — driven from your phone like a
real steering wheel. No app, no account, no install.

## 30-second demo

1. Open **[kabir-ragipani.github.io/lightning](https://kabir-ragipani.github.io/lightning/)** on a laptop.
2. Press **Play** — a QR code appears.
3. Scan it with your phone camera. The LIGHTNING controller opens in your
   phone browser; turn the phone sideways.
4. The game launches fullscreen on the laptop. Drag the wheel to steer,
   hold the pedals, handbrake the hairpins.

![Phone controller](docs/controller.jpg)

## Features

- **Laptop console + phone controller** — QR pairing in seconds, game only
  on the laptop, controller only on the phone.
- **Low-latency input** — WebRTC DataChannel analog steering/pedals
  (62° full lock, exact-zero untouched steering, multi-touch), with
  automatic internet-relay fallback for hotspot / isolated networks.
- **Four cars** — VOLT GT (518 hp twin-turbo flat six), APEX R
  (702 hp V10), BLAZE RS (362 hp turbo V6 classic), and the new
  **McQUEEN 95** (790 hp red stock car, lightning-bolt livery, 95
  roundels, red rims, fastest at 362 km/h with extra-smooth handling),
  selectable in the garage before you drive.
- **Fictional route & racers** — Passo Volta through Laco Seren, Bosco Pino,
  Villanova, Seren Vale, Passo Nord and Riva Seren to Capo Volta; local shop,
  tunnel and bridge signs; Volta Grand Prix + Passo Nord Climb
  against Cars-character rivals (Mater steps in when you drive McQueen).
- **NPC traffic** — realistic traffic vehicles on the route, with
  Off / Low / Medium / High density in Settings.
- **Premium homepage** — hero, garage, How to Play, Settings
  (graphics, traffic, sound, steering sensitivity), Credits.
- **Fast repeat plays** — the game downloads only after Play (never on
  page visit, never to the phone) and caches for instant restarts.
- **Free and open** — static hosting, no login, no ads, no analytics.

## Controls (phone)

| Control | Action |
|---|---|
| Drag steering wheel | Steer (or enable Tilt steering) |
| Accelerate / Brake pedals | Analog throttle / brake (press anywhere) |
| Handbrake (hold) | Handbrake |
| Controls (top centre) | Camera, look, photo, HUD, sound, music, pause, recover, cruise, gears, game menu, Exit |

## Run locally

```bash
npm install
npm run build
npm start          # http://localhost:8080/apps/console/
```

Tests: `npm test` (unit) and `npm run test:e2e` (two-browser
laptop + phone flow; needs the local server running).

## Tech

TypeScript + Vite multi-page build (console + controller), shared binary
input protocol, PeerJS signalling with WebRTC DataChannels, MQTT
internet-relay fallback, service-worker game cache. The driving game is a
production WebGL build integrated via a virtual-gamepad bridge.

## Credits & licences

- Driving game: **Strada — Passo Sera** by Leonxlnx and Strada
  contributors, used under the MIT licence — see
  [`games/lightning/LICENSE`](games/lightning/LICENSE) and
  [`games/lightning/NOTICE.md`](games/lightning/NOTICE.md). Display names
  rebranded to LIGHTNING; authorship unchanged. Full rename audit:
  [`docs/RENAME-TABLE.md`](docs/RENAME-TABLE.md).
- Three.js (MIT), QR Code Generator by Kazuhiko Arase (MIT),
  PeerJS (MIT).
- Fonts: Archivo + Anton (SIL Open Font License 1.1).
- Homepage hero art: AI-generated photo-real imagery created for this
  project. LIGHTNING emblem: original design for this project.

## Author

Kabir Ragipani — built for the GPT 6.3 Astra Arcade Challenge.
