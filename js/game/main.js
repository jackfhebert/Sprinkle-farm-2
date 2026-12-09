// Sprinkle Farm v2 page: game loop, autosave, camera, input and HUD.
import * as G from './rules.js';
import * as Save from './save.js';
import * as Cam from './camera.js';
import { drawWorld, burstConfetti } from './render.js';
import { fmt } from './format.js';
import { ISLANDS } from '../farmgrowth.js';
import { APP_VERSION } from '../version.js';

const $ = (id) => document.getElementById(id);
const canvas = $('farm');
const ctx = canvas.getContext('2d');

const loaded = Save.load();
let game = loaded ?? G.newGame();
let W = 800, H = 600;

const ui = { hover: null, blast: null, pops: new Map(), confetti: [] };

// ---- Camera ----------------------------------------------------------------

const AUTOSAVE_MS = 5000;
let cam = { cx: 0, cy: 0, b: 48 };
let camTarget = null; // glide here, unless the player takes over

function islandBox(i) {
  const box = Cam.boxOf(ISLANDS[i].tiles);
  // Include the bridge so you can see where it joins.
  for (const p of ISLANDS[i].bridge) {
    box.minX = Math.min(box.minX, p.x); box.maxX = Math.max(box.maxX, p.x);
    box.minY = Math.min(box.minY, p.y); box.maxY = Math.max(box.maxY, p.y);
  }
  return box;
}

const hudPad = () => (W < 768 ? 30 : 60);
const frameIsland = () => {
  const i = G.shownIsland(game);
  const started = G.islandProgress(game) > 0 || game.farm.bridges.size > 0 || i === 0;
  // Before the next island has started, frame the one just finished.
  return Cam.frame(islandBox(started ? i : Math.max(0, i - 1)), W, H - 120, { pad: hudPad() });
};
const frameWhole = () => {
  const pts = [...game.farm.land, ...game.farm.bridges].map((k) => k.split(',').map(Number));
  if (!G.farmComplete(game)) pts.push(...ISLANDS[G.shownIsland(game)].tiles);
  return Cam.frame(Cam.boxOf(pts), W, H - 120, { pad: hudPad(), minTile: Cam.MIN_TILE });
};

// ---- Canvas sizing ---------------------------------------------------------

function resize() {
  const r = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  W = r.width || 800;
  H = r.height || 600;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
new ResizeObserver(resize).observe(canvas);
resize();
cam = frameIsland();

// ---- Loops -----------------------------------------------------------------

let last = performance.now();
function frame(t) {
  const dt = Math.max(0, Math.min(0.1, (t - last) / 1000));
  last = t;
  if (camTarget) {
    cam = Cam.glide(cam, camTarget, dt);
    if (Cam.near(cam, camTarget)) camTarget = null;
  }
  ctx.clearRect(0, 0, W, H);
  drawWorld(ctx, game, cam, W, H, Date.now(), ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Helpers and raiders only move while the game is on screen; crops grow by
// the clock either way.
setInterval(() => {
  if (document.hidden) return;
  set(G.tick(game, Date.now()));
}, G.TICK_MS);

const persist = () => Save.save(game, Date.now());
setInterval(persist, AUTOSAVE_MS);
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
window.addEventListener('pagehide', persist);

// ---- State changes and events ----------------------------------------------

function set(next) {
  if (next === game) return;
  let events;
  [events, game] = G.takeEvents(next);
  for (const e of events) handleEvent(e);
  renderHud();
}

let bannerTimer = 0;
function handleEvent(e) {
  const now = Date.now();
  if (e.type === 'land') {
    e.keys.forEach((k, i) => ui.pops.set(k, now + i * 60));
  } else if (e.type === 'bridge') {
    camTarget = Cam.frame(islandBox(e.island), W, H - 120, { pad: hudPad() });
  } else if (e.type === 'island') {
    const name = ISLANDS[e.island].shape.name;
    showBanner(`You grew a ${name} island!`, `Bonus +${fmt(e.bonus)} gold`);
    burstConfetti(ui.confetti, W, H, now);
    persist();
  }
}

function showBanner(title, sub) {
  $('bannerTitle').textContent = title;
  $('bannerSub').textContent = sub;
  $('banner').hidden = false;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { $('banner').hidden = true; }, 3500);
}

// ---- Input: one path for mouse, pen and touch (Pointer Events) --------------

const DRAG_PX = 8;
const pointers = new Map();
let drag = null;   // { x, y, moved }
let pinch = null;  // { dist, cam, mx, my }

const local = (e) => {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture?.(e.pointerId);
  const p = local(e);
  pointers.set(e.pointerId, p);
  if (pointers.size === 1) drag = { x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false };
  else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, cam, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    drag = null;
  }
});

canvas.addEventListener('pointermove', (e) => {
  const p = local(e);
  if (e.pointerType === 'mouse') ui.hover = Cam.cellAt(cam, W, H, p.x, p.y);
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, p);
  if (pinch && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    cam = Cam.zoomAt(pinch.cam, W, H, pinch.mx, pinch.my, dist / pinch.dist);
    camTarget = null;
    return;
  }
  if (drag) {
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > DRAG_PX) drag.moved = true;
    if (drag.moved) {
      cam = Cam.pan(cam, p.x - drag.x, p.y - drag.y);
      camTarget = null;
      canvas.classList.add('grabbing');
    }
    drag.x = p.x;
    drag.y = p.y;
  }
});

function endPointer(e, act) {
  const p = local(e);
  const wasDrag = drag?.moved;
  pointers.delete(e.pointerId);
  canvas.classList.remove('grabbing');
  if (pointers.size < 2) pinch = null;
  if (act && drag && !wasDrag && pointers.size === 0) tap(p.x, p.y);
  if (pointers.size === 0) drag = null;
}
canvas.addEventListener('pointerup', (e) => endPointer(e, true));
canvas.addEventListener('pointercancel', (e) => endPointer(e, false));
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ui.hover = null; });

function tap(px, py) {
  const k = cam.b / 48;
  const hitR = (r) => Math.max(14, r * k);
  const centre = (x, y) => Cam.toScreen(cam, W, H, x + 0.5, y + 0.5);
  for (const f of game.foxes) {
    const { sx, sy } = centre(f.x, f.y);
    if (Math.hypot(px - sx, py - sy) < hitR(f.isBaby ? 20 : 30)) {
      ui.blast = { x: sx, y: sy, time: Date.now() };
      return set(G.scareFox(game, f.id));
    }
  }
  for (const r of game.burglars) {
    const { sx, sy } = centre(r.x, r.y);
    if (Math.hypot(px - sx, py - sy) < hitR(30)) {
      ui.blast = { x: sx, y: sy, time: Date.now() };
      return set(G.catchBurglar(game, r.id));
    }
  }
  const c = Cam.cellAt(cam, W, H, px, py);
  set(G.clickTile(game, c.x, c.y, Date.now()));
}

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const p = local(e);
  cam = Cam.zoomAt(cam, W, H, p.x, p.y, Math.exp(-e.deltaY * 0.0015));
  camTarget = null;
}, { passive: false });

const zoomCentre = (f) => { cam = Cam.zoomAt(cam, W, H, W / 2, H / 2, f); camTarget = null; };

// ---- HUD controls ------------------------------------------------------------

const actions = {
  plow: () => set(G.buyPlow(game)),
  land: () => set(G.buyLand(game)),
  helper: () => set(G.buyHelper(game)),
  speed: () => set(G.buySpeed(game)),
};
$('buyPlow').onclick = actions.plow;
$('buyLand').onclick = actions.land;
$('buyHelper').onclick = actions.helper;
$('buySpeed').onclick = actions.speed;
$('zoomIn').onclick = () => zoomCentre(1.25);
$('zoomOut').onclick = () => zoomCentre(0.8);
$('whole').onclick = () => { camTarget = frameWhole(); };
$('mine').onclick = () => { camTarget = frameIsland(); };
$('newFarm').onclick = () => {
  if (!window.confirm('Start a brand new farm? Your gold, land and helpers will be gone.')) return;
  Save.clear();
  game = G.newGame();
  ui.pops.clear();
  camTarget = frameIsland();
  $('menu').open = false;
  renderHud();
  persist();
};
$('start').onclick = () => { $('intro').hidden = true; persist(); };
if (loaded) $('intro').hidden = true;
$('ver').textContent = APP_VERSION;

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
  const map = { p: actions.plow, g: actions.land, h: actions.helper, s: actions.speed,
    '+': () => zoomCentre(1.25), '=': () => zoomCentre(1.25), '-': () => zoomCentre(0.8),
    '0': () => { camTarget = frameWhole(); }, f: () => { camTarget = frameIsland(); } };
  const fn = map[e.key.toLowerCase()];
  if (fn) { fn(); e.preventDefault(); }
});

// ---- HUD rendering -------------------------------------------------------------

const text = (id, v) => {
  const el = $(id), s = String(v);
  if (el.textContent !== s) el.textContent = s;
};

function shop(id, label, cost, enabled) {
  text(`${id}Label`, label);
  text(`${id}Cost`, cost);
  $(id).disabled = !enabled;
}

let alertKey = '';
function renderHud() {
  const s = game;
  text('gold', fmt(s.gold));
  $('gold').title = Math.floor(s.gold).toLocaleString();
  text('tiles', G.tileCount(s).toLocaleString());
  text('crop', G.cropName(G.activeCrop(s.plowLevel)));

  const i = G.shownIsland(s);
  const pct = Math.floor(G.islandProgress(s) * 100);
  text('islandName', G.farmComplete(s) ? 'All islands grown!' : `${ISLANDS[i].shape.name} island`);
  text('islandPct', `${G.farmComplete(s) ? 100 : pct}%`);
  $('islandBar').style.width = `${G.farmComplete(s) ? 100 : pct}%`;

  shop('buyPlow', `Plow (Lv.${s.plowLevel})`, `Cost: ${fmt(G.plowCost(s))}`, s.gold >= G.plowCost(s));
  if (G.farmComplete(s)) shop('buyLand', 'Farm complete!', 'Every island grown', false);
  else shop('buyLand', `Grow Farm (+${G.landChunk(s)} tiles)`, `Cost: ${fmt(G.landCost(s))}`, G.canGrow(s));
  const full = s.helpers.length >= G.helperCap(s);
  shop('buyHelper', `Helper (${s.helpers.length}/${G.helperCap(s)})`,
    full ? `Grow the farm for more` : `Cost: ${fmt(G.helperCost(s))}`, G.canHire(s));
  shop('buySpeed', `Speed (Lv.${s.helperSpeedLevel})`, `Cost: ${fmt(G.speedCost(s))}`, s.gold >= G.speedCost(s));

  const key = `${s.foxes.length}:${s.burglars.length}`;
  if (key !== alertKey) {
    alertKey = key;
    $('foxAlert').hidden = s.foxes.length === 0;
    text('foxCount', s.foxes.length === 1 ? '1 Fox!' : `${s.foxes.length} Foxes!`);
    $('burglarAlert').hidden = s.burglars.length === 0;
  }
}

renderHud();
