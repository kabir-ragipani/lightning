// LIGHTNING end-to-end QA: laptop homepage -> Play -> QR pairing -> phone
// controller -> game on laptop -> analog input -> panel/pause/camera ->
// exit -> Play again while connected. Screenshots to SHOTS dir.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const exe = process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const base = process.env.BASE || 'http://127.0.0.1:8092';
const out = process.env.SHOTS || '/home/hatch/workspace/your_files/lightning-shots';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
    '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRTC-HideLocalIpsWithMdns'],
});
const lapCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const phCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
await lapCtx.addInitScript(() => {
  try {
    localStorage.setItem('lightning:settings', JSON.stringify({ quality: 'low', traffic: 'high', sound: 'off', steer: 1 }));
  } catch {}
});
const lap = await lapCtx.newPage(), ph = await phCtx.newPage();
await ph.addInitScript(() => {
  Object.defineProperty(document, 'hidden', { get: () => false });
  Object.defineProperty(document, 'visibilityState', { get: () => 'visible' });
});
const errors = [];
lap.on('pageerror', (e) => errors.push('laptop:' + e));
ph.on('pageerror', (e) => errors.push('phone:' + e));
lap.on('console', (m) => { if (m.type() === 'error') errors.push('laptop-console:' + m.text()); });
ph.on('console', (m) => { if (m.type() === 'error') errors.push('phone-console:' + m.text()); });
const log = (...a) => console.log(...a);
const results = {};
const check = (name, ok, extra = '') => { results[name] = ok; log(ok ? 'PASS' : 'FAIL', name, extra); };

// homepage: zero game-asset requests before Play
const gameReqs = [];
lap.on('request', (r) => { if (r.url().includes('/games/lightning/')) gameReqs.push(r.url()); });
await lap.goto(base + '/apps/console/');
await lap.waitForTimeout(1500);
await lap.screenshot({ path: out + '/laptop-homepage.png' });
check('homepage-no-game-download', gameReqs.length === 0, `gameReqs=${gameReqs.length}`);
check('homepage-branding', (await lap.evaluate(() => document.body.innerText)).includes('LIGHTNING'));
check('version-stamp', (await lap.evaluate(() => document.getElementById('versionStamp').textContent)).includes('2026-12-28.7'));
// cars panel
await lap.click('[data-open="carsPanel"]');
await lap.waitForTimeout(500);
await lap.screenshot({ path: out + '/laptop-cars.png' });
const carsText = await lap.evaluate(() => document.getElementById('carGrid').innerText);
check('cars-renamed', ['VOLT GT', 'APEX R', 'BLAZE RS', 'TEMPEST R'].every((n) => carsText.includes(n)), carsText.replace(/\n/g, ' | ').slice(0, 160));
check('apex-first-default', carsText.trimStart().startsWith('01') && carsText.indexOf('APEX R') < carsText.indexOf('VOLT GT') && await lap.evaluate(() => document.querySelector('#carGrid .car-card')?.classList.contains('is-on') && document.querySelector('#carGrid .car-card')?.dataset.car === '1'));
await lap.click('#carsPanel [data-close]');
// Play now -> QR scanner page (not direct game), Play with keyboard below QR
await lap.click('#playBtn');
await lap.waitForFunction(() => window.__lightning?.url, null, { timeout: 15000 });
await lap.waitForTimeout(500);
const scanState = await lap.evaluate(() => {
  const o = document.getElementById('pairOverlay');
  const kb = document.getElementById('keyboardBtn');
  const qr = document.querySelector('.qr-wrap');
  const kr = kb.getBoundingClientRect(), qrR = qr.getBoundingClientRect();
  return { open: o.classList.contains('open'), gameOpen: window.__lightning.gameOpen,
    kbText: kb.innerText.trim(), kbBelowQr: kr.top >= qrR.bottom - 2, kbH: Math.round(kr.height) };
});
log('play-now scanner', JSON.stringify(scanState));
check('play-now-opens-scanner', scanState.open && !scanState.gameOpen);
check('play-with-keyboard-below-qr', scanState.kbText.includes('Play with keyboard') && scanState.kbBelowQr && scanState.kbH >= 44);
await lap.screenshot({ path: out + '/laptop-scanner-keyboard.png' });
// Back/Cancel from scanner returns home
await lap.click('#pairCancel');
await lap.waitForTimeout(400);
check('scanner-back-home', await lap.evaluate(() => !document.getElementById('pairOverlay').classList.contains('open') && !window.__lightning.gameOpen));
// Play now again -> Play with keyboard starts game (APEX R default)
await lap.click('#playBtn');
await lap.waitForTimeout(600);
await lap.click('#keyboardBtn');
await lap.waitForFunction(() => window.__lightning.gameOpen, null, { timeout: 20000 });
await lap.waitForTimeout(800);
check('keyboard-path-starts-apex', await lap.evaluate(() => window.__lightning.gameOpen && window.__lightning.seededPrefs?.car === 1),
  JSON.stringify(await lap.evaluate(() => window.__lightning.seededPrefs)));
await lap.evaluate(() => window.__lightningHome.closeGame());
await lap.keyboard.press('Escape').catch(() => {}); // leave fullscreen if entered
await lap.waitForFunction(() => !window.__lightning.gameOpen && document.getElementById('phoneBtn')?.offsetParent !== null, null, { timeout: 20000 });
await lap.waitForTimeout(800);
// Free phone wheel -> QR (unchanged)
const pairStart = Date.now();
await lap.click('#phoneBtn');
await lap.waitForFunction(() => window.__lightning?.url, null, { timeout: 15000 });
await lap.waitForTimeout(500);
await lap.screenshot({ path: out + '/laptop-qr-pairing.png' });
const url = await lap.evaluate(() => window.__lightning.url);
log('pairing url', url.replace(/t=[^&]+/, 't=REDACTED'));
const phoneGameReqs = [];
ph.on('request', (r) => { if (r.url().includes('/games/')) phoneGameReqs.push(r.url()); });
await ph.goto(url);
await ph.waitForFunction(() => window.__lightningCtrl?.connected, null, { timeout: 30000 });
log('scan-to-connected ms', Date.now() - pairStart, 'transport', await ph.evaluate(() => window.__lightningCtrl.transport));
check('phone-connected', true);
check('phone-no-game-download', phoneGameReqs.length === 0, `phoneGameReqs=${phoneGameReqs.length}`);
await ph.screenshot({ path: out + '/phone-controller.png' });
// R recover button: top-middle, immediately right of Controls
const rGeo = await ph.evaluate(() => {
  const c = document.getElementById('controlsBtn').getBoundingClientRect();
  const r = document.getElementById('recoverBtn').getBoundingClientRect();
  return { cx: c.x, cw: c.width, rx: r.x, rw: r.width, rh: r.height, cy: c.y, ry: r.y, vw: innerWidth };
});
log('R button geometry', JSON.stringify(rGeo));
check('recover-r-beside-controls', rGeo.rx > rGeo.cx + rGeo.cw && rGeo.rx - (rGeo.cx + rGeo.cw) < 16 && Math.abs(rGeo.ry - rGeo.cy) < 4 && rGeo.rh >= 34);
await lap.waitForFunction(() => window.__lightning.gameOpen, null, { timeout: 15000 });
check('game-opens-on-laptop', true);
await lap.screenshot({ path: out + '/laptop-game-loading.png' }).catch(() => {});
await lap.waitForFunction(() => window.__lightning.gameReady, null, { timeout: 420000 });
log('game ready ms since launch', await lap.evaluate(() => Math.round(window.__lightning.loadMs)));
check('game-ready', true);
check('traffic-seeded-on', await lap.evaluate(() => window.__lightning.seededPrefs?.traffic === true && window.__lightning.seededPrefs?.car === 1),
  JSON.stringify(await lap.evaluate(() => window.__lightning.seededPrefs)));
await lap.waitForTimeout(2500);
// untouched steer = 0
const frame = lap.frames().find((f) => f.url().includes('/games/lightning/'));
check('game-iframe-found', !!frame, frame?.url());
await ph.bringToFront();
await ph.evaluate(() => window.__setInput(0, 0, 0));
await ph.waitForTimeout(800);
const neutral = await frame.evaluate(() => window.__lightningBridge.pad.axes[0]);
check('untouched-steer-zero', neutral === 0, `axis=${neutral}`);
// analog drive
await ph.evaluate(() => window.__setInput(0.45, 1, 0));
await frame.waitForFunction(() => {
  const p = window.__lightningBridge.pad;
  return p.buttons[7].value > 0.9 && Math.abs(p.axes[0]) > 0.2;
}, null, { timeout: 60000 }).catch(() => log('analog poll timeout'));
const pad1 = await frame.evaluate(() => {
  const b = window.__lightningBridge, p = b.pad;
  return { axes: p.axes, thr: p.buttons[7].value, stats: b.stats(), menu: b.menuOpen() };
});
log('virtual pad driving', JSON.stringify(pad1));
check('analog-steer-throttle', pad1.thr > 0.9 && Math.abs(pad1.axes[0]) > 0.2);
await lap.bringToFront();
await lap.waitForTimeout(4000);
await lap.screenshot({ path: out + '/laptop-gameplay.png', timeout: 120000 }).catch((e) => log('gameplay shot skipped', e.message));
// brake + handbrake
await ph.bringToFront();
await ph.evaluate(() => { window.__setInput(-0.3, 0, 0.85); window.__press('handbrake'); });
await frame.waitForFunction(() => window.__lightningBridge.pad.buttons[6].value > 0.7, null, { timeout: 60000 })
  .catch(() => log('brake poll timeout'));
const pad2 = await frame.evaluate(() => {
  const p = window.__lightningBridge.pad;
  return { axes: p.axes, brk: p.buttons[6].value, hand: p.buttons[0].value };
});
log('pad brake+handbrake', JSON.stringify(pad2));
check('analog-brake', pad2.brk > 0.7);
await ph.evaluate(() => window.__setInput(0, 0, 0));
// multi-touch: simultaneous pointerdown on throttle + handbrake + wheel drag
const multi = await ph.evaluate(async () => {
  const fire = (el, type, id, x, y) =>
    el.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, isPrimary: false }));
  const thr = document.getElementById('throttle'), hb = document.getElementById('handbrake'), wheel = document.getElementById('wheel');
  const tr = thr.getBoundingClientRect(), wr = wheel.getBoundingClientRect();
  fire(thr, 'pointerdown', 101, tr.left + tr.width / 2, tr.top + 10);
  fire(hb, 'pointerdown', 102, 0, 0);
  const cx = wr.left + wr.width / 2, cy = wr.top + wr.height / 2;
  fire(wheel, 'pointerdown', 103, cx + wr.width / 2 - 6, cy);
  fire(wheel, 'pointermove', 103, cx, cy - wr.height / 2 + 6);
  await new Promise((r) => setTimeout(r, 350));
  const st = { ...window.__lightningCtrl.state };
  fire(thr, 'pointerup', 101, tr.left, tr.top);
  const afterLift = window.__lightningCtrl.state.buttons;
  fire(hb, 'pointerup', 102, 0, 0);
  fire(wheel, 'pointerup', 103, cx, cy);
  return { st, afterLift };
});
log('multi-touch state', JSON.stringify(multi));
check('multi-touch-simultaneous', multi.st.throttle > 0.8 && (multi.st.buttons & 1) === 1 && Math.abs(multi.st.steer) > 0.3);
check('multi-touch-lift-isolation', (multi.afterLift & 1) === 1, 'handbrake stayed held after throttle lift');
// R recover tap sends recover action immediately
await ph.tap('#recoverBtn');
await lap.waitForFunction(() => window.__lightning.events.some((e) => e.action === 'recover'), null, { timeout: 30000 }).catch(() => {});
check('recover-r-tap-event', await lap.evaluate(() => window.__lightning.events.some((e) => e.action === 'recover')));
// Controls panel: camera, pause, recover, exit
await ph.tap('#controlsBtn');
await ph.waitForTimeout(500);
check('panel-open', await ph.evaluate(() => window.__panel.isOpen()));
await ph.screenshot({ path: out + '/phone-controls-panel.png' });
await ph.tap('[data-act="camera"]');
await ph.waitForTimeout(600);
check('panel-auto-close-camera', await ph.evaluate(() => !window.__panel.isOpen()));
const menuBefore = await lap.evaluate(() => window.__lightning.menuOpen);
await ph.tap('#controlsBtn'); await ph.waitForTimeout(400);
await ph.tap('[data-act="pause"]');
await lap.waitForFunction((b) => window.__lightning.menuOpen !== b || window.__lightning.menuOpen, menuBefore, { timeout: 30000 }).catch(() => {});
await lap.waitForTimeout(1500);
const pauseEv = await lap.evaluate(() => window.__lightning.events.some((e) => e.action === 'pause'));
check('pause-event-and-menu', pauseEv, `menuBefore=${menuBefore} menuAfter=${await lap.evaluate(() => window.__lightning.menuOpen)}`);
await lap.bringToFront();
await lap.screenshot({ path: out + '/laptop-pause-menu.png', timeout: 60000 }).catch(() => {});
// Pause -> Change car -> Done button (IGNITION red pill)
for (let i = 0; i < 3; i++) {
  const cls = await frame.evaluate(() => document.getElementById('overlay')?.className || '');
  if (cls.includes('pause')) break;
  await lap.keyboard.press('Escape');
  await lap.waitForTimeout(1200);
}
await frame.evaluate(() => {
  const t = [...document.querySelectorAll('#overlay .row, #overlay button')].find((r) => /change car/i.test(r.innerText || ''));
  t?.click();
});
await lap.waitForTimeout(800);
await lap.keyboard.press('Enter');
await frame.waitForFunction(() => document.querySelector('#overlay .hints button[data-action="back"]')?.innerText.includes('Done'), null, { timeout: 30000 }).catch(() => {});
await lap.waitForTimeout(1000);
const doneStyle = await frame.evaluate(() => {
  const b = document.querySelector('#overlay .hints button[data-action="back"]');
  if (!b) return null;
  const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
  return { text: b.innerText.replace(/\s+/g, ' '), w: Math.round(r.width), h: Math.round(r.height), radius: cs.borderRadius, bg: cs.backgroundImage, color: cs.color };
});
log('Done button', JSON.stringify(doneStyle));
check('change-car-done-button', !!doneStyle && /Done/.test(doneStyle.text) && doneStyle.h >= 40 && doneStyle.radius !== '0px');
await lap.screenshot({ path: out + '/laptop-change-car.png', timeout: 120000 }).catch(() => {});
// Escape/Back from change car returns to pause, then Done click also works
await lap.keyboard.press('Escape');
await lap.waitForTimeout(1200);
const escBack = await frame.evaluate(() => document.getElementById('overlay')?.className || '');
check('change-car-escape-back', escBack.includes('pause'), escBack);
await frame.evaluate(() => {
  const t = [...document.querySelectorAll('#overlay .row, #overlay button')].find((r) => /change car/i.test(r.innerText || ''));
  t?.click();
});
await lap.waitForTimeout(800);
await lap.keyboard.press('Enter');
await frame.waitForFunction(() => document.querySelector('#overlay .hints button[data-action="back"]')?.innerText.includes('Done'), null, { timeout: 30000 }).catch(() => {});
await frame.evaluate(() => document.querySelector('#overlay .hints button[data-action="back"]')?.click());
await lap.waitForTimeout(1200);
const doneBack = await frame.evaluate(() => document.getElementById('overlay')?.className || '');
check('change-car-done-click-back', doneBack.includes('pause'), doneBack);
await ph.bringToFront();
await ph.tap('#controlsBtn'); await ph.waitForTimeout(400);
await ph.evaluate(() => { const s = document.getElementById('panelScroll'); s.scrollTop = s.scrollHeight; });
await ph.waitForTimeout(400);
await ph.tap('[data-act="menuDown"]');
await lap.waitForFunction(() => window.__lightning.events.some((e) => e.action === 'menuDown'), null, { timeout: 30000 }).catch(() => {});
await ph.tap('[data-act="back"]');
await lap.waitForFunction(() => window.__lightning.events.some((e) => e.action === 'back'), null, { timeout: 30000 }).catch(() => {});
await lap.waitForTimeout(1000);
check('menu-nav-events', await lap.evaluate(() =>
  window.__lightning.events.some((e) => e.action === 'menuDown') &&
  window.__lightning.events.some((e) => e.action === 'back')),
  'menuOpen=' + await lap.evaluate(() => window.__lightning.menuOpen));
await ph.tap('#panelClose'); await ph.waitForTimeout(400);
// latency
const lat = await ph.evaluate(() => ({ p50: window.__lightningCtrl.p50, p95: window.__lightningCtrl.p95, sent: window.__lightningCtrl.sent }));
log('latency', JSON.stringify(lat));
check('latency-measured', typeof lat.p50 === 'number' && lat.sent > 50);
// exit via phone, then Play again while connected
await ph.tap('#controlsBtn'); await ph.waitForTimeout(500);
await ph.tap('#panelExit'); await ph.waitForTimeout(600);
log('exit modal hidden?', await ph.evaluate(() => document.getElementById('exitModal').hidden));
await ph.tap('#confirmExitBtn');
await lap.waitForFunction(() => !window.__lightning.gameOpen, null, { timeout: 20000 }).catch(() => {});
await lap.waitForTimeout(800);
check('exit-to-homepage', await lap.evaluate(() => !window.__lightning.gameOpen));
await lap.bringToFront();
await lap.screenshot({ path: out + '/laptop-after-exit.png' });
await lap.click('#playBtn');
await lap.waitForFunction(() => window.__lightning.gameOpen, null, { timeout: 20000 });
check('play-again-while-connected', true);
await lap.waitForFunction(() => window.__lightning.gameReady, null, { timeout: 300000 });
check('second-launch-ready-cache', true, 'loadMs=' + await lap.evaluate(() => Math.round(window.__lightning.loadMs)));
// portrait rotate hint
const portCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const port = await portCtx.newPage();
await port.goto(url);
await port.waitForTimeout(1200);
await port.screenshot({ path: out + '/phone-portrait-rotate.png' });
check('portrait-rotate-visible', await port.evaluate(() => {
  const r = document.getElementById('rotate');
  return r && getComputedStyle(r).display !== 'none' && r.offsetParent !== null || r.getBoundingClientRect().height > 0;
}));
log('console/page errors', JSON.stringify(errors));
check('zero-console-errors', errors.length === 0);
const failed = Object.entries(results).filter(([, v]) => !v).map(([k]) => k);
log('RESULTS', JSON.stringify(results));
log(failed.length ? 'E2E FAILED: ' + failed.join(',') : 'E2E ALL PASS');
await browser.close();
process.exit(failed.length ? 1 : 0);
