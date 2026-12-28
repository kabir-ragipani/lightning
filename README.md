<p align="center"><img src="assets/logo/lightning-logo.webp" width="120" alt="LIGHTNING emblem"></p>

<h1 align="center">LIGHTNING</h1>
<p align="center"><b>Passo Volta. TEMPEST R. Own the road.</b><br>
Play instantly in your browser — phone steering wheel is a free option.</p>

<p align="center">
  <a href="https://kabir-ragipani.github.io/lightning/"><b>▶ Play LIGHTNING</b></a>
</p>

![LIGHTNING homepage](docs/homepage.jpg)

LIGHTNING is a free browser racing game. A 24 km mountain route — Laco
Seren, Bosco Pino, Villanova, Seren Vale, Passo Nord and Riva Seren to
Capo Volta — four cars (including the violet **TEMPEST R**, fastest in
the game), live NPC traffic, and original rival racers Kara Voss, Reno
Serra, Mila Corso, Dante Riva and Elio Marchetti. Press Play and drive
instantly with keyboard or touch, or scan with your phone to use it as a
free steering-wheel controller. No app, no account, no install.

## 30-second demo

1. Open **[kabir-ragipani.github.io/lightning](https://kabir-ragipani.github.io/lightning/)**.
2. Press **Play now** — drive instantly with **WASD / arrow keys**
   (Space = handbrake) or on-screen touch controls.
3. Want a steering wheel? Tap **"Want a steering wheel? Scan with your
   phone — free controller"** and scan the QR code. The controller opens
   in your phone browser; turn the phone sideways.

![Phone controller](docs/controller.jpg)

## Features

- **Instant play first** — keyboard (WASD/arrows) and same-device touch
  controls work immediately in one tab. The phone steering wheel is a
  free optional extra: QR pairing in seconds, controller only on the phone.
- **Low-latency input** — WebRTC DataChannel analog steering/pedals
  (62° full lock, exact-zero untouched steering, multi-touch), with
  automatic internet-relay fallback for hotspot / isolated networks.
- **Four cars** — VOLT GT (518 hp twin-turbo flat six), APEX R
  (702 hp V10), BLAZE RS (362 hp turbo V6 classic), and the new
  **TEMPEST R** (790 hp violet V8 coupe, cyan-magenta sweep livery, 07
  roundels, violet rims, fastest at 362 km/h with extra-smooth handling),
  selectable in the garage before you drive.
- **Fictional route & racers** — Passo Volta through Laco Seren, Bosco Pino,
  Villanova, Seren Vale, Passo Nord and Riva Seren to Capo Volta; local shop,
  tunnel and bridge signs; Volta Grand Prix + Passo Nord Climb
  against original fictional rivals (Nico Falco steps in when you drive
  TEMPEST R, so there is never a duplicate).
- **NPC traffic** — realistic traffic vehicles on the route, with
  Off / Low / Medium / High density in Settings.
- **Homepage** — hero, garage, How to Play, Settings
  (graphics, traffic, sound, steering sensitivity), Credits.
- **Fast repeat plays** — the game downloads only after Play (never on
  page visit, never to the phone) and caches for instant restarts.
- **Free for everyone** — static hosting, no login, no paywall; the phone
  controller is free too. CrazyGames SDK hooks are guarded and inactive
  off-platform.

## Controls

Keyboard: **W/↑** accelerate, **S/↓** brake, **A/D or ←/→** steer,
**Space** handbrake, **C** camera, **Esc** menu. Touch: on-screen
steering + pedals. Real gamepads are supported alongside the phone.

### Free phone controller (optional)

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
