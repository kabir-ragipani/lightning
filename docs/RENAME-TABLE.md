# LIGHTNING rename table (Phase 0 audit → applied)

Audit finding: the game has **3 selectable cars** (models `0–2.car`);
models `3–5-lite.car` are NPC traffic vehicles only. All six LIGHTNING
names are applied; the three traffic names are internal labels (never
shown to players), so the selectable garage shows VOLT GT / APEX R /
BLAZE RS with their real specs.

## Cars
| Old | New | Where |
|---|---|---|
| Corsa 6S (518 hp twin-turbo flat six) | **VOLT GT** | garage, car select, standings, loading plates |
| Falco R (702 hp NA V10) | **APEX R** | garage, car select, standings, loading plates |
| Strale 82 (362 hp turbo V6, 1982) | **BLAZE RS** | garage, car select, standings, loading plates |
| Viaggio Livia Turismo (traffic sedan) | STORM S | internal label |
| Viaggio Rocca Q4 (traffic SUV) | NOVA X | internal label |
| Viaggio Borgo Furgone (traffic van) | THUNDER V12 | internal label |
| Verona (brand prefix in garage/workshop/plates) | LIGHTNING | kickers, plate captions |

## Game / route / places
| Old | New |
|---|---|
| STRADA — Passo Sera (title) | LIGHTNING — Own the Mountain Road |
| Passo Sera (route) | Passo Fulmine |
| Lago di Sera | Lago Serena |
| Bosco Verde | Bosco Alto |
| San Luca | Santa Luce |
| Val di Rocca | Val Serena |
| Passo delle Aquile | Passo Alto |
| Costa d'Oro | Costa Serena |
| Punta Stella (finish) | Punta Luce |
| Rocca dell'Airone | Rocca Serena |
| Strada brand SVG (boot + menu header) | LIGHTNING L emblem + wordmark |
| "Strada · Private drive" share title, photo filename | LIGHTNING … |

Sector names were chosen from the road-sign glyph set the game can draw
(A B C D E I L N O P Q R S T U V + space) — a name outside that set would
crash sign rendering. Signs shrink/split automatically.

## Deliberately NOT renamed (internal, invisible)
- Audio worklet class/processor `Verona`/`verona` (registration must match).
- Storage keys (`strada-passo-sera-1` prefs etc.) — renaming orphans saves.
- Private-drive datachannel `strada1`, `__stradaFiles` internals.
- Music track names Afterglow/Highline (also audio filenames).
- Licence notices: `LICENSE`, `NOTICE.md` credit Leonxlnx / Strada
  contributors (MIT requirement) and the in-game Credits panel.
- Loading plate photos (`.webp`) are scenic car photos; captions renamed.
  Any text baked into the photos themselves was not OCR-verified.

## Traffic density
Game pref `traffic` is boolean (default on). Density is real via a
one-line patch to the spawn-spacing function `E0`: spacing is divided by
`window.__lightningTrafficDensity`, set by the bridge from LIGHTNING
settings before the bundle loads (Low 0.55×, Medium 1×, High 1.7× cars).
- The player car's rear badge ("VERONA / FALCO R") and number plate are
  baked into the 3D model texture — not text, cannot be renamed without
  re-texturing the model. Visible only in close chase view.

## 2026-12-28.2 — Indian route + McQueen racers + McQUEEN 95 car

Route: Passo Fulmine → **Lonavala Pass**. Sectors (all drawable in the
road-sign glyph set A B C D E I L N O P Q R S T U V + space, verified):
Lago Serena → **Udaipur**, Bosco Alto → **Coonoor**, Santa Luce →
**Varanasi**, Val Serena → **Satara**, Passo Alto → **Nandi Pass**,
Costa Serena → **Puri Coast**, Punta Luce (finish) → **Calicut**,
Rocca Serena → **Vellore**. (Coorg/Kanyakumari/Rohtang contain letters
outside the sign glyph set, so glyph-safe Indian names were used.)
Shop signs repainted in `villages.webp` (Sharma Bakery, Kulfi House,
Udupi Hotel, Hotel Udaipur, Phool Wala, Punjabi Dhaba, Sharma Garage,
Coorg View, Chai Wala, Pune Lodge, Gupta Kirana, Hotel Sitara, Kirana
Store, Hotel Vellore, Vidya Store, Cycle Wala, aaj-ka-khana menu, CHAI/
DHABA roundels); tunnel signs in `tunnels.webp` (Lonavala, Khandala,
Coonoor, Varanasi, Satara, Nandi Pass, Puri Coast, Calicut, Udaipur,
Vellore, EXIT); bridge signs in `bridges.webp`; finish signs in
`stella.webp` (Calicut / Lighthouse). Building-model ids in
`villages.bin` keep internal keys (invisible); visible sign art is Indian.

Rival racers: G. Serra → **Lightning McQueen**, L. Riva → **Jackson
Storm**, N. Bellini → **Cruz Ramirez**, M. Gallo → **Chick Hicks**,
A. Costa → **Doc Hudson**; when the player drives McQUEEN 95 the
McQueen bot becomes **Mater** (no duplicate). Time-trial pace rival:
Jackson Storm. Events: Road race → **Lonavala Grand Prix**, Time trial
→ **Coorg Hill Climb** (pause-menu item text kept exact per .1 rule).

New 4th car **McQUEEN 95** (carId 3, existing 3 untouched): VOLT coupe
body cloned to `models/3.car`, shader livery (gloss red, yellow-orange
bolt, 95 door roundels + roof 95, windshield eyes, McQUEEN rear badge,
LIGHTNING plate kept, red rims), 790 hp, top speed 362 km/h, own
physics (corner 13.4, grip 1.26, brakes .74, lock .462, delivery .055,
gears to 368). Character names/livery are Disney/Pixar IP — text names
and original livery only, no Disney/Rust-eze logos or movie art.

## 2026-12-28.3 — fictional places (Kabir correction, supersedes .2 names)

Kabir: no real Indian city names — the map does not match those places.
Unique invented names matching each location type, all drawable in the
road-sign glyph set: route **Passo Volta**; lake **Laco Seren**; pine
forest **Bosco Pino**; old town **Villanova**; valley **Seren Vale**;
high pass **Passo Nord**; coast **Riva Seren**; finish cape
**Capo Volta**; fort town **Castel Volt**. Events: **Volta Grand Prix**,
**Passo Nord Climb**. Shop/tunnel/bridge/lighthouse sign art repainted
with neutral fictional names (Seren Bakery, Volta Diner, Coffee Bar,
today's menu, CAFE/DINER roundels, Passo Volta tunnel, Laco Seren
Bridge, Capo Volta lighthouse). Zero real Indian city names visible.
McQueen racers + McQUEEN 95 car unchanged.
