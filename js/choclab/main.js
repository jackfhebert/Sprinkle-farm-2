// Choc Drop prototype page: input, loop, sound and HUD.
// Desktop first (the mouse): click to put down a plank, drag to move it,
// mouse wheel or Q/E to tilt, right-click or Delete to take it away, drag
// with the pen to draw. Space pours, R tries again, Z undoes. Touch works
// too: tap, drag, the yellow knobs tilt, and the buttons do the rest.
import * as G from './round.js';
import { createScene } from './scene.js';
import { flip, takeOver, tipTo } from './toys.js';
import { KIT, kitLeft, kitOf } from './tricks.js';
import { pop } from './fizz.js';
import { snip, strings } from './snap.js';
import { createSound } from '../game/sound.js';
import { APP_VERSION } from '../version.js';
import { installTouchText } from '../touchtext.js';

const $ = (id) => document.getElementById(id);
const canvas = $('field');
const ctx = canvas.getContext('2d');
const scene = createScene();
$('ver').textContent = `v${APP_VERSION}`;
for (const ev of ['contextmenu', 'dragstart', 'selectstart']) document.addEventListener(ev, (e) => e.preventDefault());

const params = new URLSearchParams(location.search);
// Embedded in the farm: one level, then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'choc-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-choc-lab';
function loadProgress() {
  try { return { best: [], ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { return { best: [] }; }
}
const progress = loadProgress();
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
const unlocked = (i) => i === 0 || (progress.best[i - 1] ?? 0) > 0 || params.has('all');

// ---- Sound -----------------------------------------------------------------------------------------

const sound = createSound();
const SOUND_KEY = 'sprinkle-choc-lab-sound';
sound.setEnabled(localStorage.getItem(SOUND_KEY) !== 'off');
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => sound.unlock(), { capture: true, passive: true });
function showSound() {
  $('soundBtn').classList.toggle('off', !sound.enabled);
  $('soundBtn').setAttribute('aria-pressed', String(sound.enabled));
}
$('soundBtn').onclick = () => {
  sound.setEnabled(!sound.enabled);
  try { localStorage.setItem(SOUND_KEY, sound.enabled ? 'on' : 'off'); } catch { /* private mode */ }
  sound.unlock();
  showSound();
  $('soundBtn').blur();
};
showSound();

// ---- Size -------------------------------------------------------------------------------------------

let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
}
window.addEventListener('resize', resize);
resize();
const pad = () => ({ top: W < 560 ? 64 : 74, bottom: ($('tools').offsetHeight || 60) + 18, side: 8 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(G.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let round = G.newRound(level);
let paused = true;
let endAt = 0;
let result = null;
let tool = 'plank';     // 'pen', or something from the level's kit: 'plank' | 'jelly' | 'fan' | 'magnet' | 'ice'
let sel = null;          // the picked plank
let hot = null;          // the plank under the mouse
let undo = [];           // earlier { planks, ink }

const snap = () => ({ planks: round.planks.map((p) => ({ ...p })), ink: round.ink.map((st) => st.map((p) => [...p])) });
function remember() {
  undo.push(snap());
  if (undo.length > 40) undo.shift();
}

function start(i = level) {
  level = i;
  round = G.newRound(level);
  scene.reset();
  paused = false;
  endAt = 0;
  result = null;
  sel = null;
  undo = [];
  tool = round.level.planks ? Object.keys(kitOf(round.level))[0] : 'pen';
  $('intro').hidden = true;
  $('end').hidden = true;
  status(round.level.say, 3500);
  hud();
}

function doPour() {
  if (round.phase !== 'build' || paused) return;
  drag = null;
  sel = null;
  G.pour(round);
  if (!round.auto && taps(round.level)) status(round.level.bubbles ? 'Tap a bubble to pop it!' : round.level.hung ? 'Tap the string to snip!' : ropes(round.level) ? 'Tap to snip the string!' : 'Tap to flip it!', 2500);
  if (!round.auto && round.level.tilts) status('Hold the left or right side to lean!', 2500);
  flush();
  hud();
}
/** Back to building, with everything where it was. */
function retry() {
  if (round.phase === 'build') return;
  G.again(round);
  scene.reset();
  endAt = 0;
  $('end').hidden = true;
  paused = false;
  status('Move things, then pour again!', 2200);
  hud();
}

const BLURBS = ['One plank.', 'Two planks.', 'Draw a bridge.', 'Round the marshmallow.', 'A windy fan.', 'Through the pipe.', 'Two leaks!', 'Milk and white.', 'A spinning lolly.', 'Everything!', 'Bouncy!', 'It falls up!', 'Magic holes.', 'Wobbly gravity.', 'Topsy-turvy!', ...G.LEVELS.slice(15).map((L) => L.blurb)];
function showLevels() {
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = `Let's go! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  const midway = round.phase !== 'done' && (round.planks.length || round.ink.length || round.phase === 'pour');
  $('startBtn').hidden = !midway;
  $('startBtn').textContent = 'Keep going';
  const buttons = G.LEVELS.map((L, i) => {
    const b = document.createElement('button');
    b.className = 'lv';
    b.type = 'button';
    b.disabled = !unlocked(i);
    const best = progress.best[i] ?? 0;
    b.innerHTML = `<b>${i + 1}. ${L.name}</b><span>${b.disabled ? '🔒 Finish the one before' : BLURBS[i]}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
    b.onclick = () => start(i);
    return b;
  });
  $('levels').replaceChildren(...buttons);
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
$('startBtn').onclick = () => {
  if (!embedded && !$('startBtn').hidden && $('startBtn').textContent === 'Keep going') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Choc Drop on ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = retry;
$('nextBtn').onclick = () => start(Math.min(G.LEVELS.length - 1, level + 1));

// ---- HUD ----------------------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

function hud() {
  const s = round, L = s.level, building = s.phase === 'build';
  const share = building ? 0 : G.tally(s).share;
  const stars = G.starsFor(share);
  $('savedNum').textContent = `${Math.round(share * 100)}%`;
  $('starNum').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('lvlName').textContent = `${s.index + 1}. ${L.name}`;
  $('barFill').style.width = `${Math.min(100, share * 100)}%`;
  if (building && tool !== 'pen' && L.kit && kitLeft(s, tool) < 1) tool = Object.keys(L.kit).find((k) => kitLeft(s, k) > 0) ?? tool; // (on to the next toy)
  for (const k of Object.keys(KIT)) {
    $(`${k}Btn`).hidden = !kitOf(L)[k];
    $(`${k}Left`).textContent = `${kitLeft(s, k)} left`;
    $(`${k}Btn`).classList.toggle('on', tool === k);
  }
  $('penBtn').hidden = !L.ink;
  $('penBtn').classList.toggle('on', tool === 'pen');
  $('inkFill').style.width = `${L.ink ? (G.inkLeft(s) / L.ink) * 100 : 0}%`;
  const has = sel != null && s.planks[sel];
  for (const id of ['leftBtn', 'rightBtn']) { $(id).hidden = !L.planks; $(id).disabled = !building || !has; }
  $('binBtn').disabled = !building || !(has || s.ink.length);
  $('undoBtn').disabled = !building || !undo.length;
  $('hintBtn').disabled = !building;
  for (const id of ['tipLeftBtn', 'tipRightBtn']) $(id).hidden = !L.tilts;
  $('flipBtn').hidden = !taps(L);
  $('flipWord').textContent = L.bubbles ? 'Pop!' : ropes(L) ? 'Snip!' : 'Flip!';
  if (L.hung) $('flipBtn').hidden = true; // (there you choose which: tap a string, or press its number)
  for (const id of ['tipLeftBtn', 'tipRightBtn', 'flipBtn']) $(id).disabled = s.phase !== 'pour';
  $('pourBtn').textContent = building ? 'Pour!' : 'Try again';
  $('pourBtn').title = building ? 'Pour! (Space)' : 'Move things and pour again (R)';
  $('pourBtn').disabled = s.phase === 'pour' && s.t < 1;
}

// ---- Events ----------------------------------------------------------------------------------------------------

let plopAt = 0;
function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'pour') sound.play('splash');
  if (e.type === 'splat') {
    const now = performance.now();
    if (now - plopAt > 160) { plopAt = now; sound.play('tick'); }
  }
  if (e.type === 'whoosh') {
    const now = performance.now();
    if (now - whooshAt > 220) { whooshAt = now; sound.play('pop'); }
  }
  if (e.type === 'flip') sound.play('pop');
  if (e.type === 'gate') { sound.play('unlock'); status(round.level.dominoes ? 'Clack! The door\'s open' : 'Open sesame! 🔑', 1800); }
  if (e.type === 'crumble') sound.play('rustle');
  if (['twang', 'burst', 'bang', 'snip', 'unhook'].includes(e.type)) sound.play('pop');
  if (e.type === 'topple') sound.play('rustle');
  if (e.type === 'unhook') status('Whoops! The bridge let go', 1800);
  if (e.type === 'plop' && performance.now() - plopAt > 160) { plopAt = performance.now(); sound.play('tick'); }
  if (e.type === 'lift') sound.play('tick');
  if (e.type === 'rollover') { sound.play('giggle'); status('Hee hee, that tickles! 💤➡️😄', 1800); }
  if (e.type === 'done') finish(e);
}
let whooshAt = 0;
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, share: r.share, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  sound.play(r.won ? 'fanfare' : 'giggle');
  const pct = Math.round(r.share * 100);
  $('endTitle').textContent = r.stars === 3 ? 'Perfect pour!' : r.won ? 'Yum!' : 'Oops, splat!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = round.level.moulds.some((m) => m.want) ? `${r.got.filter((n, i) => n >= (round.level.moulds[i].want ?? 1)).length} of ${r.got.length} moflins are full up!` : round.level.full ? `You got ${pct}% of the chocolate you need.` : `${pct}% of the chocolate went in the mould.`;
  if (r.wrong) line += ` ${r.wrong} drops went in the wrong mould.`;
  if (!r.won) line += ' Move the pieces and pour again!';
  else if (r.stars < 3) line += ' Can you catch even more?';
  if (embedded && r.won) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded && r.won;
  $('nextBtn').hidden = embedded || !r.won || level >= G.LEVELS.length - 1;
  $('levelsBtn').hidden = embedded;
  endAt = performance.now() + 900;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

let drag = null;   // { kind: 'move' | 'turn' | 'pen', ... }
let mouse = null;  // last pointer, board px (for the wheel and hover)

const near = (p, x0, y0, x1, y1) => {
  const ex = x1 - x0, ey = y1 - y0, l2 = ex * ex + ey * ey || 1;
  const k = Math.max(0, Math.min(1, ((p.x - x0) * ex + (p.y - y0) * ey) / l2));
  return Math.hypot(p.x - (x0 + ex * k), p.y - (y0 + ey * k));
};
function plankAt(p) {
  for (let i = round.planks.length - 1; i >= 0; i--) if (near(p, ...G.plankEnds(round.planks[i])) < G.PLANK_W / 2 + (round.planks[i].kind ? 28 : 12)) return i;
  return null;
}
function strokeAt(p) {
  for (let i = round.ink.length - 1; i >= 0; i--) {
    const st = round.ink[i];
    for (let j = 1; j < st.length; j++) if (near(p, st[j - 1][0], st[j - 1][1], st[j][0], st[j][1]) < G.PEN_W / 2 + 10) return i;
  }
  return null;
}
function knobAt(p) {
  if (sel == null || !round.planks[sel] || ['magnet', 'ice'].includes(round.planks[sel].kind)) return null;
  const [x0, y0, x1, y1] = G.plankEnds(round.planks[sel]);
  if (Math.hypot(p.x - x0, p.y - y0) < 22) return 0;
  if (Math.hypot(p.x - x1, p.y - y1) < 22) return 1;
  return null;
}
const building = () => round.phase === 'build' && !paused;

function tilt(i, da) {
  const p = round.planks[i];
  if (!p) return;
  G.placePlank(round, i, p.x, p.y, p.a + da);
}
function takeAway(p) {
  const i = p ? plankAt(p) : sel;
  if (i != null && round.planks[i]) {
    remember();
    G.removePlank(round, i);
    sel = null;
    sound.play('pop');
    return hud();
  }
  const j = p ? strokeAt(p) : round.ink.length - 1;
  if (j != null && round.ink[j]) {
    remember();
    G.removeStroke(round, j);
    sound.play('pop');
    hud();
  }
}

// Toys you play with while it pours: tap to flip, hold a side to lean.
let tipping = null;
const flips = (L) => Boolean(L.flips || L.belts?.some((b) => b.flip)), ropes = (L) => Boolean(L.hung || L.spouts.some((sp) => sp.bag)), taps = (L) => flips(L) || ropes(L) || Boolean(L.bubbles);
/** Tap! Flip the flipper or belt, or pop a bubble (the one at p, or else the highest one with chocolate in). */
function playTap(p, n = 0) { if (round.phase !== 'pour' || paused) return; takeOver(round); if (ropes(round.level)) snip(round, p?.x, p?.y, n); else if (round.level.bubbles) pop(round, p?.x, p?.y); else flip(round); flush(); hud(); }
function tip(dir, id = 'key') {
  if (round.phase !== 'pour' || paused || !round.level.tilts) return;
  takeOver(round); tipTo(round, dir); tipping = dir ? id : null;
}
for (const [id, dir] of [['tipLeftBtn', -1], ['tipRightBtn', 1]]) {
  $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); tip(dir, e.pointerId); });
}
$('flipBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); playTap(); });
for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, (e) => { if (e.pointerId === tipping) tip(0); });
window.addEventListener('blur', () => tip(0));
window.addEventListener('keyup', (e) => { if (tipping === 'key' && e.key.startsWith('Arrow')) tip(0); });

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (round.phase === 'pour' && !paused) {
    if (taps(round.level)) playTap(ropes(round.level) && !round.level.hung ? null : scene.toBoard(e.clientX, e.clientY));
    else if (round.level.tilts) tip(e.clientX < W / 2 ? -1 : 1, e.pointerId);
    return;
  }
  if (!building()) return;
  const p = scene.toBoard(e.clientX, e.clientY);
  mouse = p;
  if (e.button === 2) return takeAway(p);
  canvas.setPointerCapture?.(e.pointerId);
  const knob = knobAt(p);
  if (knob != null) {
    remember();
    drag = { kind: 'turn', id: e.pointerId, i: sel, end: knob };
    return;
  }
  const i = plankAt(p);
  if (i != null && tool !== 'pen') {
    remember();
    sel = i;
    drag = { kind: 'move', id: e.pointerId, i, dx: round.planks[i].x - p.x, dy: round.planks[i].y - p.y };
    sound.play('tick');
    return hud();
  }
  if (tool === 'pen' && G.inkLeft(round) > 0) {
    drag = { kind: 'pen', id: e.pointerId, pts: [[p.x, p.y]] };
    return;
  }
  if (i != null) {
    // Pen is out of ink, but they clicked a plank: pick it up anyway.
    remember();
    sel = i;
    drag = { kind: 'move', id: e.pointerId, i, dx: round.planks[i].x - p.x, dy: round.planks[i].y - p.y };
    return hud();
  }
  if (tool !== 'pen' && kitLeft(round, tool) > 0) {
    remember();
    G.placePlank(round, round.planks.length, p.x, p.y, 0, tool);
    sel = round.planks.length - 1;
    drag = { kind: 'move', id: e.pointerId, i: sel, dx: 0, dy: 0 };
    sound.play('plant');
    return hud();
  }
  if (tool !== 'pen' && round.level.planks) status(round.level.kit ? 'All used up! Drag one to move it.' : 'No planks left. Drag one to move it.', 1800);
  sel = null;
  hud();
});

canvas.addEventListener('pointermove', (e) => {
  const p = scene.toBoard(e.clientX, e.clientY);
  mouse = p;
  if (!drag || e.pointerId !== drag.id) {
    if (building() && e.pointerType === 'mouse') {
      hot = plankAt(p);
      canvas.style.cursor = knobAt(p) != null ? 'grab' : hot != null && tool !== 'pen' ? 'move' : tool === 'pen' ? 'crosshair' : 'pointer';
    }
    return;
  }
  if (drag.kind === 'move') {
    const q = round.planks[drag.i];
    G.placePlank(round, drag.i, p.x + drag.dx, p.y + drag.dy, q.a);
  } else if (drag.kind === 'turn') {
    const q = round.planks[drag.i];
    const a = Math.atan2(p.y - q.y, p.x - q.x) + (drag.end === 0 ? Math.PI : 0);
    G.placePlank(round, drag.i, q.x, q.y, a);
  } else if (drag.kind === 'pen') {
    const last = drag.pts[drag.pts.length - 1];
    if (Math.hypot(p.x - last[0], p.y - last[1]) > 6) {
      drag.pts.push([p.x, p.y]);
      // Stop the line when the pen runs dry.
      if (G.strokeLen(drag.pts) >= G.inkLeft(round)) endDrag();
    }
  }
});

function endDrag() {
  if (!drag) return;
  if (drag.kind === 'pen') {
    const before = snap();
    if (G.addStroke(round, drag.pts)) {
      undo.push(before);
      sound.play('rustle');
    }
  } else if (drag.kind === 'move' || drag.kind === 'turn') {
    // Undo saved a step that changed nothing? Drop it.
    const prev = undo[undo.length - 1];
    if (prev && JSON.stringify(prev) === JSON.stringify(snap())) undo.pop();
  }
  drag = null;
  hud();
}
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, (e) => { if (drag && e.pointerId === drag.id) endDrag(); });

let wheelAt = 0;
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!building()) return;
  const p = scene.toBoard(e.clientX, e.clientY);
  const i = plankAt(p) ?? sel;
  if (i == null || !round.planks[i]) return;
  if (sel !== i) { sel = i; hud(); }
  if (performance.now() - wheelAt > 600) remember();
  wheelAt = performance.now();
  const step = Math.sign(e.deltaY || e.deltaX) * (e.shiftKey ? 0.015 : 0.06);
  tilt(i, step);
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (!$('intro').hidden) {
    if (e.key === 'Enter' && !$('startBtn').hidden) $('startBtn').click();
    return;
  }
  if (!$('end').hidden) {
    if (e.key === 'r' || e.key === 'R' || e.key === ' ') $('againBtn').hidden || $('againBtn').click();
    else if (e.key === 'Enter') (!$('nextBtn').hidden ? $('nextBtn') : $('againBtn')).click();
    else return;
    e.preventDefault();
    return;
  }
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (round.phase === 'pour' && round.level.tilts && (k === 'ArrowLeft' || k === 'ArrowRight')) { if (!e.repeat) tip(k === 'ArrowLeft' ? -1 : 1); }
  else if (round.phase === 'pour' && round.level.hung && k >= '1' && k <= '9') { if (!e.repeat && strings(round)[k - 1]) playTap(null, k - 1); }
  else if (round.phase === 'pour' && taps(round.level) && !round.level.hung && (k === ' ' || k === 'f')) { if (!e.repeat) playTap(); }
  else if (endAt && (taps(round.level) || round.level.tilts)) { /* still tapping away: let the stars come up */ }
  else if (k === ' ' || k === 'Enter') { round.phase === 'build' ? doPour() : retry(); }
  else if (k === 'r') retry();
  else if (k === 'Escape') { if (sel != null) { sel = null; hud(); } else showLevels(); }
  else if (!building()) return;
  else if (k === 'q' || k === 'e') {
    if (sel == null) return;
    if (!e.repeat) remember();
    tilt(sel, (k === 'q' ? -1 : 1) * (e.shiftKey ? 0.015 : 0.05));
  } else if (k === 'z' || (k === 'Backspace' && sel == null)) doUndo();
  else if (k === 'Delete' || k === 'Backspace') takeAway(null);
  else if (k === 'p' && round.level.ink) { tool = tool === 'pen' ? 'plank' : 'pen'; hud(); }
  else if (k === 'Tab' && round.planks.length) { sel = sel == null ? 0 : (sel + 1) % round.planks.length; hud(); }
  else if (sel != null && k.startsWith('Arrow')) {
    const q = round.planks[sel], d = e.shiftKey ? 1 : 6;
    if (!e.repeat) remember();
    G.placePlank(round, sel, q.x + (k === 'ArrowRight' ? d : k === 'ArrowLeft' ? -d : 0), q.y + (k === 'ArrowDown' ? d : k === 'ArrowUp' ? -d : 0), q.a);
  } else return;
  e.preventDefault();
});
window.addEventListener('blur', () => endDrag());

function doUndo() {
  if (!building() || !undo.length) return;
  const u = undo.pop();
  round.planks = u.planks;
  round.ink = u.ink;
  if (sel != null && !round.planks[sel]) sel = null;
  sound.play('tick');
  hud();
}

// The tool bar (for touch, and for anyone who likes buttons).
const tap = (id, fn) => { $(id).onclick = () => { fn(); $(id).blur(); }; };
for (const k of Object.keys(KIT)) tap(`${k}Btn`, () => { if (round.level.kit && kitLeft(round, k) < 1) status('Take a toy away to swap it (🗑️)', 2200); tool = k; hud(); });
tap('penBtn', () => { tool = 'pen'; sel = null; hud(); });
tap('leftBtn', () => { if (sel != null && building()) { remember(); tilt(sel, -0.08); hud(); } });
tap('rightBtn', () => { if (sel != null && building()) { remember(); tilt(sel, 0.08); hud(); } });
tap('binBtn', () => building() && takeAway(null));
tap('undoBtn', doUndo);
tap('hintBtn', () => {
  if (!building()) return;
  remember();
  G.useHint(round);
  sel = null;
  sound.play('unlock');
  status(round.level.hint.live ? 'Press Pour and watch! Tap to take over.' : 'Like this! Now press Pour.', 3000);
  hud();
});
tap('pourBtn', () => (round.phase === 'build' ? doPour() : retry()));

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let acc = 0;
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible';
  if (running && round.phase === 'pour') {
    acc += dt;
    let n = 0;
    while (acc >= G.DT && n < 10 && round.phase === 'pour') { G.step(round, G.DT); acc -= G.DT; n++; }
    if (n >= 10) acc = 0;
    flush();
    if (now - hudAt > 150) { hudAt = now; hud(); }
  }
  scene.update(paused ? 0 : dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now, pad(), { sel, hot: drag ? null : hot, stroke: drag?.kind === 'pen' ? drag.pts : null, handles: true });
  if (endAt && now >= endAt) {
    endAt = 0;
    hud();
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
hud();
showLevels();
if (params.has('play') && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); endDrag(); });

// For screenshots and trying things out.
window.choc = {
  G, scene, start, hud,
  get round() { return round; },
  hint() { G.useHint(round); hud(); },
  pour: doPour,
  /** Jump ahead in a pour, without drawing. */
  skip(secs) { for (let i = 0; i < secs / G.DT && round.phase === 'pour'; i++) G.step(round); flush(); hud(); },
  select(i) { sel = i; hud(); },
};
installTouchText();
