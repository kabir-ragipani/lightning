/**
 * LIGHTNING laptop console: homepage + QR pairing + game launch.
 * Laptop renders the game; the phone is controller only. Pairing reuses the
 * proven phone-controller transport design: PeerJS cloud signalling + WebRTC
 * DataChannel hosted, local WS signalling on LAN, MQTT internet-relay
 * fallback for hotspot / AP-isolation networks.
 */
import { decodeState } from '../shared/protocol';
import { ICE_CONFIG } from '../shared/ice';
import { Relay, relayTopic } from '../shared/relay';
const $ = (id: string): any => document.getElementById(id);
const VERSION = '2026-12-28.4';
// 4 selectable cars (0-2 originals + 3 TEMPEST R); models 3-5 lite are NPC traffic.
const CARS = [
  { id: 0, name: 'VOLT GT', cls: 'Twin-turbo flat six · 518 hp', desc: 'Balanced and confident — the perfect first drive up the mountain. Top speed 305 km/h.' },
  { id: 1, name: 'APEX R', cls: 'Naturally aspirated V10 · 702 hp', desc: 'Sharp steering, huge grip, respect required. Top speed 335 km/h.' },
  { id: 2, name: 'BLAZE RS', cls: 'Turbocharged V6 · 362 hp', desc: 'Lightweight 1982 classic — lively rear end, made for handbrake turns. Top speed 278 km/h.' },
  { id: 3, name: 'TEMPEST R', cls: 'Tempest V8 coupe · 790 hp · Fastest', desc: 'Violet 07. Fastest car in LIGHTNING, with extra-smooth controlling. Top speed 362 km/h.', hero: true },
];
interface Settings { quality: string; traffic: string; sound: string; steer: number; car: number }
function loadSettings(): Settings {
  try {
    return { quality: 'auto', traffic: 'medium', sound: 'on', steer: 1, car: 0, ...JSON.parse(localStorage.getItem('lightning:settings') || '{}') };
  } catch {
    return { quality: 'auto', traffic: 'medium', sound: 'on', steer: 1, car: 0 };
  }
}
let settings = loadSettings();
function saveSettings() {
  try { localStorage.setItem('lightning:settings', JSON.stringify(settings)); } catch {}
}
const S = (window.__lightning = {
  connected: false,
  code: null as string | null,
  url: null as string | null,
  packets: 0,
  events: [] as any[],
  transport: null as string | null,
  state: null as any,
  gameOpen: false,
  gameReady: false,
  menuOpen: false,
  lastInputAt: 0,
  launchedAt: 0,
  loadMs: 0,
  perf: null as any,
  cacheHit: 0,
  cacheTotal: 0,
  peerId: null as string | null,
  version: VERSION,
});
let toastTimer: any;
function toast(m: any) {
  const t = $('toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3400);
}
/* ---- panels ---- */
function openPanel(id: string) {
  document.querySelectorAll('.panel-overlay.open').forEach((o) => o.classList.remove('open'));
  $(id)?.classList.add('open');
  syncSettingsUI();
}
function closePanels() {
  document.querySelectorAll('.panel-overlay.open').forEach((o) => o.classList.remove('open'));
}
document.querySelectorAll('[data-open]').forEach((b: any) =>
  b.addEventListener('click', () => openPanel(b.dataset.open)),
);
document.querySelectorAll('[data-close]').forEach((b: any) =>
  b.addEventListener('click', closePanels),
);
document.querySelectorAll('.panel-overlay').forEach((o: any) =>
  o.addEventListener('pointerdown', (e: any) => { if (e.target === o) closePanels(); }),
);
addEventListener('keydown', (e: any) => {
  if (e.key === 'Escape') {
    closePanels();
    if (S.gameOpen && document.activeElement !== $('gameFrame')) closeGame();
  }
});
/* ---- cars ---- */
function renderCars() {
  $('carGrid').innerHTML = CARS.map(
    (c) => `<button class="car-card${(c as any).hero ? ' hero-car' : ''}${settings.car === c.id ? ' selected' : ''}" data-car="${c.id}" type="button">
      <span class="car-class">${c.cls}</span><h3>${c.name}</h3><p>${c.desc}</p>
      <span class="car-check">✓ Selected — ready on the start line</span></button>`,
  ).join('');
  document.querySelectorAll('[data-car]').forEach((b: any) =>
    b.addEventListener('click', () => {
      settings.car = Number(b.dataset.car);
      saveSettings();
      sendCarToPhone();
      renderCars();
      toast(`${CARS[settings.car].name} selected`);
    }),
  );
}
renderCars();
/* ---- settings ---- */
function syncSettingsUI() {
  const map: [string, string][] = [
    ['setQuality', settings.quality],
    ['setTraffic', settings.traffic],
    ['setSound', settings.sound],
    ['setSteer', String(settings.steer)],
  ];
  for (const [id, val] of map)
    document.querySelectorAll(`#${id} button`).forEach((b: any) =>
      b.classList.toggle('on', b.dataset.value === val),
    );
  $('setVersion').textContent = VERSION;
  $('settingsConnText').textContent = S.connected ? 'Connected' : 'Not connected';
}
function bindSeg(id: string, apply: (v: string) => void) {
  document.querySelectorAll(`#${id} button`).forEach((b: any) =>
    b.addEventListener('click', () => {
      apply(b.dataset.value);
      saveSettings();
      syncSettingsUI();
      toast('Saved — applies on your next drive');
    }),
  );
}
bindSeg('setQuality', (v) => (settings.quality = v));
bindSeg('setTraffic', (v) => (settings.traffic = v));
bindSeg('setSound', (v) => (settings.sound = v));
bindSeg('setSteer', (v) => (settings.steer = Number(v)));
syncSettingsUI();
/* ---- pairing / transport ---- */
let ws: any = null,
  pc: any = null,
  peer: any = null,
  peerConn: any = null,
  lastSeq = -1,
  launchTimer: any = null,
  zeroed = false,
  pausedByFailsafe = false;
let relay: Relay | null = null;
let sessionEpoch = 0;
function resetSessionSeq() { lastSeq = -1; sessionEpoch++; (S as any).sessionEpoch = sessionEpoch; }
function relaySend(m: any, qos: 0 | 1 = 0) { try { relay?.send(m, qos); } catch {} }
let relayTimer: any = null;
function scheduleRelay(roomSecret: string) {
  // Direct WebRTC/WS is the fast path; only open the internet relay if the
  // phone has not connected in 6s (hotspot / AP-isolation fallback).
  clearTimeout(relayTimer);
  relayTimer = setTimeout(() => { if (!S.connected) startRelay(roomSecret); }, 6000);
}
async function startRelay(roomSecret: string) {
  try { relay?.close(); } catch {}
  const topic = await relayTopic(roomSecret);
  relay = new Relay(topic, 'console', onRelayMessage, () => { (S as any).relayBroker = relay?.broker; });
  relay.start();
}
function onRelayMessage(m: any) {
  if (!m) return;
  if (m.k === 'hello') {
    if (!S.connected) resetSessionSeq();
    relaySend({ k: 'ack' }, 1);
    if (!S.connected) markConnected('internet-relay');
  } else if (m.k === 's') {
    const d = m.d;
    applyState({ seq: d[0], steer: d[1], throttle: d[2], brake: d[3], look: 0, buttons: d[4] }, 'internet-relay');
  } else if (m.k === 'event') applyEvent(m.event, 'internet-relay');
  else if (m.k === 'ping') relaySend({ k: 'pong', t: m.t });
}
const basePath = location.pathname.replace(/apps\/console\/?(index\.html)?$/, '');
const controllerBase = `${location.origin}${basePath}apps/controller/`;
function setPhoneStatus(c: any) {
  S.connected = c;
  $('phoneTitle').textContent = c ? 'Phone connected' : 'Phone wheel (free)';
  $('phoneSub').textContent = c ? 'Controller ready' : 'Optional — scan to connect';
  $('phoneState').dataset.connected = String(!!c);
  syncSettingsUI();
}
function consoleStatus(msg: any) { const el = $('pairStatus'); if (el) el.innerHTML = msg; }
function showQR(url: any, code: any) {
  S.url = url + (url.includes('?') ? '&' : '?') + 'car=' + encodeURIComponent(CARS[settings.car].name);
  S.code = code;
  url = S.url;
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  $('qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 8 });
  $('pairStatus').innerHTML = 'Free controller — scan QR with your phone — <span class="warn">waiting…</span>';
}
function openPairing() {
  closePanels();
  $('pairOverlay').classList.add('open');
  startGameDownload(); // download ONLY on Play, never on homepage visit
  if (S.connected) {
    // Phone already connected (Play again after Exit): launch straight in.
    markConnected(S.transport || 'webrtc-peerjs');
    return;
  }
  if (peer && !peer.destroyed && S.peerId && S.url) {
    showQR(S.url, S.code);
    return;
  }
  consoleStatus('Creating room…');
  const isLocal =
    location.hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(location.hostname);
  if (!isLocal || new URLSearchParams(location.search).get('peer') === '1') return startPeerHost();
  try {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/signal`);
  } catch {
    return startPeerHost();
  }
  let opened = false;
  ws.onopen = () => {
    opened = true;
    ws.send(JSON.stringify({ type: 'create-room', game: 'lightning' }));
  };
  ws.onerror = () => { if (!opened) startPeerHost(); };
  ws.onmessage = async (ev: any) => {
    const m = JSON.parse(ev.data);
    if (m.type === 'room-created') {
      scheduleRelay(m.code + ':' + m.token);
      showQR(`${controllerBase}?r=${m.code}&t=${m.token}`, m.code);
    }
    if (m.type === 'phone-joined') {
      resetSessionSeq();
      $('pairStatus').innerHTML = '<span class="ok">Phone joined — connecting…</span>';
      setupPC();
      setTimeout(() => { if (!S.connected) markConnected('websocket-fallback'); }, 3200);
    }
    if (m.type === 'sdp' && pc) {
      await pc.setRemoteDescription(m.sdp);
      for (const c of pendingIce.splice(0)) { try { await pc.addIceCandidate(c); } catch {} }
      if (m.sdp.type === 'offer') {
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        ws.send(JSON.stringify({ type: 'sdp', sdp: pc.localDescription }));
      }
    }
    if (m.type === 'ice' && pc && m.candidate) {
      if (pc.remoteDescription) { try { await pc.addIceCandidate(m.candidate); } catch {} }
      else pendingIce.push(m.candidate);
    }
    if (m.type === 'ws-input') {
      const bin = Uint8Array.from(atob(m.data), (c) => c.charCodeAt(0));
      applyState(decodeState(bin.buffer), 'websocket-fallback');
    }
    if (m.type === 'ws-event') applyEvent(m.event, 'websocket-fallback');
    if (m.type === 'peer-disconnected') onPhoneGone();
  };
}
function startPeerHost() {
  if (typeof Peer === 'undefined') {
    $('pairStatus').innerHTML = '<span class="warn">Signalling unavailable in this browser.</span>';
    return;
  }
  try { peer?.destroy(); } catch {}
  const code = Array.from(
    { length: 4 },
    () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)],
  ).join('');
  const id = 'lightning-' + code.toLowerCase() + '-' + Math.random().toString(36).slice(2, 10);
  peer = new Peer(id, { debug: 0, config: ICE_CONFIG });
  scheduleRelay(id);
  S.peerId = id;
  peer.on('open', () => showQR(`${controllerBase}?peer=${id}`, code));
  peer.on('disconnected', () => { try { if (!peer.destroyed) peer.reconnect(); } catch {} });
  peer.on('connection', (conn: any) => {
    if (conn.label === 'lightning-events') {
      conn.on('data', (m: any) => {
        if (m?.type === 'ping') conn.send({ type: 'pong', t: m.t });
        else if (m?.type === 'event') applyEvent(m.event, 'webrtc-peerjs');
      });
      conn.on('error', () => {});
      return;
    }
    const oldConn = peerConn;
    resetSessionSeq();
    peerConn = conn;
    if (oldConn && oldConn !== conn) { try { oldConn.close(); } catch {} }
    conn.on('open', () => markConnected('webrtc-peerjs'));
    conn.on('error', () => { if (peerConn === conn) { peerConn = null; onPhoneGone(); } });
    conn.on('data', (m: any) => {
      if (!m) return;
      if (m instanceof ArrayBuffer || ArrayBuffer.isView(m))
        applyState(
          decodeState(m instanceof ArrayBuffer ? m : (m.buffer as ArrayBuffer).slice(m.byteOffset, m.byteOffset + m.byteLength)),
          'webrtc-peerjs',
        );
      else if (m.type === 'state')
        applyState(decodeState(new Uint8Array(m.data).buffer), 'webrtc-peerjs');
      else if (m.type === 'event') applyEvent(m.event, 'webrtc-peerjs');
      else if (m.type === 'ping') conn.send({ type: 'pong', t: m.t });
    });
    conn.on('close', () => {
      if (peerConn !== conn) return;
      peerConn = null;
      onPhoneGone();
    });
  });
  peer.on('error', (e: any) => {
    console.warn('[lightning] peer error', e.type);
    if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
      try { if (!peer.destroyed) peer.reconnect(); } catch {}
      $('pairStatus').innerHTML = '<span class="warn">Reconnecting… scan again in a few seconds.</span>';
    } else if (e.type === 'unavailable-id' && !S.connected) {
      startPeerHost();
    }
  });
}
function markConnected(t: any) {
  S.transport = t;
  setPhoneStatus(true);
  $('pairStatus').innerHTML = '<span class="ok">Phone connected ✓</span>';
  $('disconnectBanner').classList.remove('show');
  if (pausedByFailsafe) {
    pausedByFailsafe = false;
    toGame({ type: 'resume' });
  }
  sendCarToPhone();
  if (!S.gameOpen) {
    clearTimeout(launchTimer);
    launchTimer = setTimeout(launchGame, 300);
  }
}
function onPhoneGone() {
  setPhoneStatus(false);
  zeroInput();
  pausedByFailsafe = true;
  toGame({ type: 'auto-pause' });
  if (S.gameOpen) $('disconnectBanner').classList.add('show');
  $('pairStatus').innerHTML =
    '<span class="warn">Phone disconnected — reconnect from the phone to resume.</span>';
}
function toGame(m: any) {
  $('gameFrame').contentWindow?.postMessage({ lightning: 1, ...m }, '*');
}
function zeroInput() {
  zeroed = true;
  S.state = { steer: 0, throttle: 0, brake: 0, look: 0, buttons: 0 };
  toGame({ type: 'zero-input' });
}
function applyState(s: any, t: any) {
  if (s.seq <= lastSeq && lastSeq - s.seq < 30000) return;
  lastSeq = s.seq;
  const steer = Math.max(-1, Math.min(1, s.steer * settings.steer));
  S.state = { ...s, steer };
  S.packets++;
  S.lastInputAt = performance.now();
  zeroed = false;
  if (!S.connected) markConnected(t);
  if (S.gameOpen)
    toGame({
      type: 'input-state',
      state: { steer, throttle: s.throttle, brake: s.brake, look: s.look || 0, buttons: s.buttons },
    });
}
function applyEvent(e: any, t: any) {
  S.events.push(e);
  S.lastInputAt = performance.now();
  if (!S.connected) markConnected(t);
  if (e.action === 'exitGame' && e.down) {
    closeGame();
    return;
  }
  if (S.gameOpen) toGame({ type: 'input-event', event: e });
}
let pendingIce: any[] = [];
function setupPC() {
  pendingIce = [];
  pc = new RTCPeerConnection(ICE_CONFIG);
  pc.onicecandidate = (e: any) =>
    e.candidate && ws?.send(JSON.stringify({ type: 'ice', candidate: e.candidate }));
  pc.ondatachannel = (e: any) => {
    const ch = e.channel;
    ch.binaryType = 'arraybuffer';
    ch.onopen = () => markConnected('webrtc');
    ch.onmessage = (ev: any) => {
      if (ev.data instanceof ArrayBuffer) applyState(decodeState(ev.data), 'webrtc');
      else {
        const m = JSON.parse(ev.data);
        if (m.type === 'event') applyEvent(m.event, 'webrtc');
        if (m.type === 'ping') ch.send(JSON.stringify({ type: 'pong', t: m.t }));
      }
    };
  };
}
/* ---- game prefs: laptop preset with NPC traffic ON ---- */
function seedPrefs() {
  try {
    const key = 'strada-passo-sera-1'; // game's own prefs key (internal)
    const prefs = JSON.parse(localStorage.getItem(key) || '{}');
    prefs.assist = 1; // Sport assist: real control, no auto-stabilising
    prefs.traffic = settings.traffic !== 'off';
    prefs.muted = settings.sound === 'off';
    if (prefs.sfx === undefined) prefs.sfx = 0.8;
    if (prefs.music === undefined) prefs.music = true;
    prefs.fps = false; // no diagnostics on screen
    prefs.imperial = false; // km/h everywhere
    if (settings.quality === 'low') { prefs.quality = 1; prefs.dynamic = true; prefs.frameLimit = 1; }
    else if (settings.quality === 'medium') { prefs.quality = 2; prefs.dynamic = true; prefs.frameLimit = 0; }
    else if (settings.quality === 'high') { prefs.quality = 3; prefs.dynamic = false; prefs.frameLimit = 0; }
    else { prefs.dynamic = true; prefs.frameLimit = 0; } // auto: adaptive resolution
    prefs.car = settings.car;
    localStorage.setItem(key, JSON.stringify(prefs));
    (S as any).seededPrefs = { traffic: prefs.traffic, quality: prefs.quality, assist: prefs.assist, car: prefs.car };
  } catch {}
}
/* ---- launch / close ---- */
let loadStageTimer: any = null;
function launchGame() {
  if (S.gameOpen) return;
  document.body.classList.add('playing');
  S.gameOpen = true;
  S.gameReady = false;
  S.launchedAt = performance.now();
  $('pairOverlay').classList.remove('open');
  closePanels();
  $('gameOverlay').classList.add('open');
  $('gameLoading').hidden = false;
  const t0 = performance.now();
  const stages: [number, string, number][] = [
    [0, 'Starting LIGHTNING…', 10],
    [2500, 'Downloading the road, mountains and cars…', 30],
    [9000, 'Building the 24 km route…', 55],
    [20000, 'Still loading — please wait…', 75],
    [45000, 'Very slow load — check your internet. The game will start when ready.', 88],
  ];
  clearInterval(loadStageTimer);
  loadStageTimer = setInterval(() => {
    if (S.gameReady || !S.gameOpen) { clearInterval(loadStageTimer); return; }
    const el = performance.now() - t0;
    const st = [...stages].reverse().find(([t]) => el >= t) || stages[0];
    if (!$('gameLoadMsg').dataset.fromGame) $('gameLoadMsg').textContent = st[1];
    $('loadBar').style.width = Math.max(parseFloat($('loadBar').style.width) || 0, st[2]) + '%';
    $('loadElapsed').textContent = Math.round(el / 1000) + 's';
  }, 500);
  $('gameLoadMsg').textContent = stages[0][1];
  delete $('gameLoadMsg').dataset.fromGame;
  $('loadBar').style.width = '10%';
  $('loadPct').textContent = '10';
  seedPrefs();
  const f = $('gameFrame');
  f.src = `${basePath}games/lightning/index.html`;
  f.addEventListener('load', () => toGame({ type: 'unlock-audio' }));
  $('gameOverlay').requestFullscreen?.().catch(() => {});
}
function closeGame() {
  document.body.classList.remove('playing');
  if (!S.gameOpen) return;
  S.gameOpen = false;
  S.gameReady = false;
  zeroInput();
  $('gameOverlay').classList.remove('open');
  $('gameFrame').src = 'about:blank';
  $('disconnectBanner').classList.remove('show');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  cgGameplayStop(); cgMidgameAd();
  toast('Back to LIGHTNING home. Phone stays connected — press Play to drive again.');
}
function startGameDownload() {
  try { navigator.storage?.persist?.(); } catch {}
  const rb = $('downloadRetry'); if (rb) rb.hidden = true;
  navigator.serviceWorker?.ready
    .then((reg) => (reg.active || navigator.serviceWorker.controller)?.postMessage({ type: 'download-game' }))
    .catch(() => {});
}
// Failsafe watchdog: zero inputs after 300 ms silence, auto-pause after 3 s.
setInterval(() => {
  if (!S.gameOpen || !S.gameReady || !S.lastInputAt || !S.connected) return; // keyboard/touch play never auto-pauses
  const age = performance.now() - S.lastInputAt;
  if (age > 300 && !zeroed) zeroInput();
  if (age > 3000 && S.connected && !pausedByFailsafe) {
    pausedByFailsafe = true;
    setPhoneStatus(false);
    toGame({ type: 'auto-pause' });
    $('disconnectBanner').classList.add('show');
  }
}, 200);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && S.gameOpen && S.gameReady) {
    zeroInput();
    toGame({ type: 'auto-pause' });
    pausedByFailsafe = true;
  }
});
addEventListener('message', (ev: any) => {
  const m = ev.data;
  if (!m || m.lightning !== 1) return;
  if (m.type === 'game-loading') {
    if (m.message) { $('gameLoadMsg').textContent = m.message; $('gameLoadMsg').dataset.fromGame = '1'; }
    if (m.pct) {
      $('loadBar').style.width = Math.max(8, Math.min(100, m.pct)) + '%';
      $('loadPct').textContent = String(Math.round(m.pct));
    }
  }
  if (m.type === 'game-ready') {
    S.gameReady = true;
    S.loadMs = performance.now() - S.launchedAt;
    S.lastInputAt = performance.now();
    $('loadBar').style.width = '100%';
    $('loadPct').textContent = '100';
    setTimeout(() => { $('gameLoading').hidden = true; }, 350);
    cgLoadingFinished(); cgGameplayStart();
    try { $('gameFrame').focus(); $('gameFrame').contentWindow?.focus(); } catch {}
  }
  if (m.type === 'game-status') { S.menuOpen = m.menuOpen; S.perf = m; }
});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  let swReloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (swReloaded || S.gameOpen) return;
    swReloaded = true;
    location.reload();
  });
  navigator.serviceWorker
    .register(basePath + 'sw.js?v=' + VERSION, { scope: basePath, updateViaCache: 'none' })
    .then((reg) => reg.update())
    .catch(() => {});
}
$('versionStamp').textContent = 'LIGHTNING ' + VERSION;
navigator.serviceWorker?.addEventListener?.('message', (e: any) => {
  if (e.data?.type === 'download-progress') {
    S.cacheHit = e.data.done;
    S.cacheTotal = e.data.total;
    (S as any).download = e.data;
    const mb = e.data.totalBytes
      ? ` ${(e.data.doneBytes / 1048576).toFixed(0)} / ${(e.data.totalBytes / 1048576).toFixed(0)} MB`
      : '';
    const pct = e.data.totalBytes
      ? Math.round((e.data.doneBytes / e.data.totalBytes) * 100)
      : Math.round((e.data.done / e.data.total) * 100);
    const rb = $('downloadRetry');
    if (e.data.failed > 0 && !e.data.complete && (e.data.attempted ?? 0) >= e.data.total) {
      if (rb) rb.hidden = false;
      consoleStatus(`Download incomplete — ${e.data.failed} file(s) failed. Tap Retry download.`);
      if (S.gameOpen && !S.gameReady)
        $('gameLoadMsg').textContent = 'Download incomplete — check internet, then Retry download from the pairing screen.';
    } else {
      if (rb && e.data.complete) rb.hidden = true;
      if (!S.gameOpen)
        consoleStatus(e.data.complete ? 'LIGHTNING ready ✓ — scan QR with your phone' : `Downloading LIGHTNING… ${pct}%${mb} — scan QR with your phone`);
      if (S.gameOpen && !S.gameReady) {
        $('loadBar').style.width = Math.max(parseFloat($('loadBar').style.width) || 0, Math.min(92, pct)) + '%';
        $('loadPct').textContent = String(Math.min(92, pct));
        if (!$('gameLoadMsg').dataset.fromGame)
          $('gameLoadMsg').textContent = e.data.complete ? 'Downloaded ✓ — starting LIGHTNING…' : `Downloading LIGHTNING… ${pct}%${mb}`;
      }
    }
  }
});
$('playBtn').addEventListener('click', playInstant);
$('phoneBtn')?.addEventListener('click', openPairing);
$('pairCancel').addEventListener('click', () => $('pairOverlay').classList.remove('open'));
$('downloadRetry').onclick = () => startGameDownload();
addEventListener('contextmenu', (e: any) => { if (S.gameOpen) e.preventDefault(); }, { capture: true });

/* ---- Instant play (keyboard/touch) + free phone controller option ---- */
function playInstant() {
  closePanels();
  startGameDownload();
  launchGame();
}
function sendCarToPhone() {
  const name = CARS[settings.car].name;
  try { peerConn?.send({ type: 'car', name }); } catch {}
  relaySend({ k: 'car', name }, 1);
}
// Touch controls (same device): steer left/right + pedals via virtual pad.
const touchState: any = { left: false, right: false, throttle: false, brake: false, handbrake: false };
if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window)
  document.body.classList.add('touch-device');
document.querySelectorAll('[data-touch]').forEach((b: any) => {
  const k = b.dataset.touch;
  const on = (e: any) => { e.preventDefault(); touchState[k] = true; sendTouch(); };
  const off = (e: any) => { e.preventDefault(); touchState[k] = false; sendTouch(); };
  b.addEventListener('pointerdown', on);
  b.addEventListener('pointerup', off);
  b.addEventListener('pointercancel', off);
  b.addEventListener('pointerleave', off);
});
function sendTouch() {
  if (!S.gameOpen || S.connected) return;
  toGame({ type: 'input-state', state: {
    steer: (touchState.right ? 1 : 0) - (touchState.left ? 1 : 0),
    throttle: touchState.throttle ? 1 : 0,
    brake: touchState.brake ? 1 : 0,
    look: 0, buttons: touchState.handbrake ? 1 : 0,
  }});
}
setInterval(sendTouch, 50);
/* ---- CrazyGames SDK (guarded: no-op standalone / GitHub Pages) ---- */
const CG: any = (window as any).CrazyGames?.SDK;
let cgReady = false, lastAdAt = 0;
async function cgInit() {
  try { if (CG) { await CG.init(); cgReady = true; } } catch {}
}
cgInit();
function cgCall(fn: () => void) { try { if (cgReady) fn(); } catch {} }
function cgLoadingFinished() { cgCall(() => CG.game.loadingFinished()); }
function cgGameplayStart() { cgCall(() => CG.game.gameplayStart()); }
function cgGameplayStop() { cgCall(() => CG.game.gameplayStop()); }
function cgMidgameAd() {
  // Natural break only (exit to home), throttled, off-platform = no-op.
  if (!cgReady || Date.now() - lastAdAt < 180000) return;
  lastAdAt = Date.now();
  cgCall(() => CG.ad.requestAd('midgame', { adFinished: () => {}, adError: () => {}, adStarted: () => {} }));
}
(S as any).cg = { get ready() { return cgReady; } };

(window as any).__lightningHome = { openPairing, launchGame, closeGame, applyState, resetSessionSeq, playInstant };
