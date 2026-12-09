// Wires the v1 port together: the 100 ms simulation tick, the canvas
// renderer, mouse/touch input and the HUD.
import * as R from './rules.js';
import { layout, cellAt, raiderAt } from './view.js';
import { drawFarm } from './render.js';
import { APP_VERSION } from '../version.js';

const $ = (id) => document.getElementById(id);
const canvas = $('farm');
const ctx = canvas.getContext('2d');

let state = R.newGame();
let hover = null;
let blast = null;
let size = { w: 800, h: 600 };

const view = () => layout(state.farmSize, size.w, size.h);

// ---- Canvas sizing (crisp on high-DPI screens) ----------------------------

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  size = { w: rect.width, h: rect.height };
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
new ResizeObserver(resize).observe(canvas);
resize();

function frame(now) {
  ctx.clearRect(0, 0, size.w, size.h);
  drawFarm(ctx, state, view(), hover, blast, Date.now());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- Simulation ------------------------------------------------------------

function set(next) {
  if (next === state) return;
  state = next;
  renderHud();
}

setInterval(() => set(R.tick(state)), R.TICK_MS);

// ---- Input -----------------------------------------------------------------

function point(e) {
  const r = canvas.getBoundingClientRect();
  return { px: e.clientX - r.left, py: e.clientY - r.top };
}

/** Raiders first, as in v1. Returns true if one was hit. */
function hitRaider(px, py) {
  const hit = raiderAt(state, view(), px, py);
  if (!hit) return false;
  blast = { x: hit.cx, y: hit.cy, time: Date.now() };
  set(hit.kind === 'fox' ? R.scareFox(state, hit.id) : R.catchBurglar(state, hit.id));
  return true;
}

canvas.addEventListener('mousemove', (e) => {
  const { px, py } = point(e);
  hover = cellAt(view(), px, py);
});
canvas.addEventListener('mouseleave', () => { hover = null; });
canvas.addEventListener('click', (e) => {
  const { px, py } = point(e);
  if (hitRaider(px, py)) return;
  if (hover) set(R.clickTile(state, hover.x, hover.y));
});
// v1 also acted on touchstart (PRD-v1 §11 #8: may double-fire; fixed in M2).
canvas.addEventListener('touchstart', (e) => {
  const { px, py } = point(e.touches[0]);
  if (hitRaider(px, py)) return;
  const cell = cellAt(view(), px, py);
  if (cell) set(R.clickTile(state, cell.x, cell.y));
}, { passive: true });

// ---- HUD -------------------------------------------------------------------

$('buyPlow').onclick = () => set(R.buyPlow(state));
$('buyLevel').onclick = () => set(R.buyLevel(state));
$('buyHelper').onclick = () => set(R.buyHelper(state));
$('buySpeed').onclick = () => set(R.buySpeed(state));
$('start').onclick = () => { $('intro').hidden = true; };
$('hubris').onclick = () => set(R.dismissMessage(state));
$('levels').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-level]');
  if (btn) set(R.startLevel(state, Number(btn.dataset.level)));
});
$('ver').textContent = APP_VERSION;

const text = (id, value) => {
  const el = $(id);
  const s = String(value);
  if (el.textContent !== s) el.textContent = s;
};

let levelsKey = '';

function renderHud() {
  const s = state;
  text('gold', s.gold.toLocaleString());
  text('level', s.level);
  text('shape', R.shapeOf(s).toLowerCase());
  text('crop', R.cropName(R.activeCrop(s.plowLevel)));

  shopButton('buyPlow', `Plow (Lv.${s.plowLevel})`, R.plowCost(s));
  shopButton('buyLevel', `Level ${s.unlockedLevel + 1}`, R.levelCost(s));
  shopButton('buyHelper', `Helper (${s.helpers.length})`, R.helperCost(s));
  shopButton('buySpeed', `Speed (Lv.${s.helperSpeedLevel})`, R.speedCost(s));

  $('foxAlert').hidden = s.foxes.length === 0;
  text('foxCount', s.foxes.length);
  $('burglarAlert').hidden = s.burglars.length === 0;

  const key = `${s.unlockedLevel}:${s.level}`;
  if (key !== levelsKey) {
    levelsKey = key;
    $('levels').replaceChildren(...Array.from({ length: s.unlockedLevel }, (_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.level = i + 1;
      b.textContent = i + 1;
      if (i + 1 === s.level) b.className = 'current';
      return b;
    }));
  }

  $('revolt').hidden = !s.message;
  if (s.message) text('revoltText', s.message);
}

function shopButton(id, label, cost) {
  const btn = $(id);
  text(`${id}Label`, label);
  text(`${id}Cost`, `Cost: ${cost}`);
  btn.disabled = state.gold < cost;
}

renderHud();
