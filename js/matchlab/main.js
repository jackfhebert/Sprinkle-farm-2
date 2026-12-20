// Lolly Match prototype page: loop, input, sound and HUD. Drag a lolly onto
// a neighbour to swap them, or click one and then its neighbour. Arrow keys
// move a cursor, Space or Enter picks. R starts again, Esc shows the levels.
import * as M from './round.js';
import { createScene, drawLolly, drawSquareCloud, LOLLY_NAMES } from './scene.js';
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
// Embedded in the farm (the Lollipop Lightning Storm opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'match-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-match-lab';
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
const SOUND_KEY = 'sprinkle-match-lab-sound';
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
const pad = () => ({ top: W < 560 ? 124 : 118, bottom: W < 560 ? 64 : 56 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(M.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let tries = 0;
let round = M.newRound(level, 1);
let playing = false;
let endAt = 0;
let result = null;
let demo = params.has('demo');
let idleFor = 0;

function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = M.newRound(level, tries + Math.floor(Math.random() * 1000));
  scene.reset();
  scene.cursor = null;
  playing = true;
  endAt = 0;
  result = null;
  idleFor = 0;
  $('intro').hidden = true;
  $('end').hidden = true;
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  status(round.level.say, 3600);
  buildGoals();
  hud();
}

function showLevels() {
  const going = playing && round.phase !== 'done';
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep matching' : `Let's match! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep matching';
  const buttons = M.LEVELS.map((L, i) => {
    const b = document.createElement('button');
    b.className = 'lv';
    b.type = 'button';
    b.disabled = !unlocked(i);
    const best = progress.best[i] ?? 0;
    b.innerHTML = `<b>${i + 1}. ${L.name}</b><span>${b.disabled ? '🔒 Finish the one before' : L.blurb}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
    b.onclick = () => start(i);
    return b;
  });
  $('levels').replaceChildren(...buttons);
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
$('startBtn').onclick = () => {
  if ($('startBtn').textContent === 'Keep matching') $('intro').hidden = true; else start(level);
};
const leave = () => backToFarm(result ?? { won: false, stars: 0, moves: round.moves, level });
$('toFarmBtn').onclick = leave;
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); leave(); };
  const island = params.get('island');
  if (island) document.title = `Lolly Match on ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = () => start(level);
$('nextBtn').onclick = () => start(Math.min(M.LEVELS.length - 1, level + 1));

// ---- HUD ----------------------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

/** One little icon and count per part of the goal. */
function buildGoals() {
  const box = $('goals');
  box.replaceChildren(...M.goals(round).map((g) => {
    const el = document.createElement('span');
    el.className = 'goal';
    el.title = g.what === 'collect' ? `Pop ${LOLLY_NAMES[g.kind]} lollies` : g.what === 'clouds' ? 'Clear the clouds' : 'Bring the sun drops down';
    const cv = document.createElement('canvas');
    cv.width = cv.height = 52;
    const c = cv.getContext('2d');
    if (g.what === 'collect') drawLolly(c, g.kind, 26, 24, 17, { t: 0 });
    else if (g.what === 'clouds') drawSquareCloud(c, 26, 24, 52, false, 0);
    else drawLolly(c, M.DROP, 26, 26, 20, { t: 0 });
    el.append(cv, document.createElement('b'));
    return el;
  }));
}

function hud() {
  const s = round;
  $('movesNum').textContent = String(s.moves);
  const stars = s.phase === 'done' ? s.stars : M.starsFor(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const gs = M.goals(s);
  [...$('goals').children].forEach((el, i) => {
    const g = gs[i];
    if (!g) return;
    el.querySelector('b').textContent = g.what === 'collect' ? `${g.have}/${g.need}` : `${g.need - g.have}`;
    el.classList.toggle('done', g.have >= g.need);
  });
  const par = s.level.par;
  $('sub').textContent = s.moves < par ? `3 stars up to ${par} moves` : s.moves < Math.ceil(par * 1.5) ? `2 stars up to ${Math.ceil(par * 1.5)} moves` : 'Keep going!';
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'swap') sound.play('tick');
  if (e.type === 'nope') { sound.play('sneak'); status('No match there. Try another!', 1200); }
  if (e.type === 'pop') sound.play(e.combo > 1 ? 'golden' : 'pop');
  if (e.type === 'zap') sound.play('crystal');
  if (e.type === 'made') { sound.play('unlock'); status(e.special === 'rainbow' ? 'A rainbow swirl! Swap it with a lolly.' : 'A lightning lolly! Match it to zap a line.', 2200); }
  if (e.type === 'rainbow') sound.play('fanfare');
  if (e.type === 'cloud' && e.left === 0) sound.play('whistle');
  if (e.type === 'drop') { sound.play('harvest'); status(e.left ? `Sun drop! ${e.left} to go` : 'All the sun drops!', 1400); }
  if (e.type === 'shuffle') status('No matches left: mixing them up!', 1600);
  if (e.type === 'gravity') status({ down: 'Now they fall down!', left: 'Now they fall left!', up: 'Now they float up!', right: 'Now they fall right!' }[e.dir], 1400);
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of M.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: true, stars: r.stars, moves: r.moves, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('fanfare'), 600);
  $('endTitle').textContent = r.stars === 3 ? 'The storm cleared! Perfect!' : 'The storm cleared!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = `You did it in ${r.moves} ${r.moves === 1 ? 'move' : 'moves'}, and the storm turned into a rainbow!`;
  if (r.stars < 3) line += ` Try it in ${round.level.par} or fewer for 3 stars.`;
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= M.LEVELS.length - 1;
  endAt = performance.now() + 2200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const canPlay = () => playing && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
const onBoard = (p) => p && M.playable(round, p.r, p.c) && round.cells[p.r][p.c];
const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;

function trySwap(a, b) {
  scene.sel = null;
  scene.hint = null;
  idleFor = 0;
  if (round.phase !== 'idle') return;
  M.swap(round, a, b);
  flush();
}

/** Pick a lolly, or swap it with the one picked before if they're side by side. */
function pickCell(p) {
  if (!canPlay() || !onBoard(p)) { scene.sel = null; return; }
  idleFor = 0;
  if (scene.sel && near(scene.sel, p)) trySwap(scene.sel, p);
  else if (scene.sel && scene.sel.r === p.r && scene.sel.c === p.c) scene.sel = null;
  else { scene.sel = { r: p.r, c: p.c }; sound.play('tick'); }
}

let down = null; // where a drag started
canvas.addEventListener('pointerdown', (e) => {
  if (!canPlay()) return;
  const p = scene.toCell(e.clientX, e.clientY);
  if (!onBoard(p)) { scene.sel = null; return; }
  down = { r: p.r, c: p.c, x: e.clientX, y: e.clientY, swapped: false };
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!down || down.swapped || !canPlay()) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  const u = scene.view.u;
  if (Math.hypot(dx, dy) < u * 0.4) return;
  const b = Math.abs(dx) > Math.abs(dy) ? { r: down.r, c: down.c + Math.sign(dx) } : { r: down.r + Math.sign(dy), c: down.c };
  down.swapped = true;
  if (onBoard(b)) trySwap({ r: down.r, c: down.c }, b);
});
const endDrag = () => {
  if (down && !down.swapped) pickCell({ r: down.r, c: down.c });
  down = null;
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', () => { down = null; });

window.addEventListener('keydown', (e) => {
  if (!$('intro').hidden) {
    if (e.key === 'Enter' && !$('startBtn').hidden) { $('startBtn').click(); e.preventDefault(); }
    return;
  }
  if (!$('end').hidden) {
    if (e.key === 'Enter' || e.key === ' ') {
      (!$('nextBtn').hidden ? $('nextBtn') : !$('againBtn').hidden ? $('againBtn') : $('toFarmBtn')).click();
      e.preventDefault();
    }
    return;
  }
  const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  if (moves[e.key]) {
    const cur = scene.cursor ?? { r: Math.floor(round.rows / 2), c: Math.floor(round.cols / 2) };
    let next = { r: cur.r + moves[e.key][0], c: cur.c + moves[e.key][1] };
    // hop over gaps in shaped boards
    for (let i = 0; i < 8 && !M.playable(round, next.r, next.c) && next.r >= 0 && next.c >= 0 && next.r < round.rows && next.c < round.cols; i++) {
      next = { r: next.r + moves[e.key][0], c: next.c + moves[e.key][1] };
    }
    if (M.playable(round, next.r, next.c)) scene.cursor = next;
    else if (!scene.cursor) scene.cursor = cur;
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (scene.cursor) pickCell(scene.cursor);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const running = playing && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo && round.phase === 'idle') { idleFor += dt; if (idleFor > 0.5) { idleFor = 0; M.autoplay(round); } }
    M.step(round, dt);
    flush();
    // after a while with nothing happening, wiggle a swap that works
    if (!demo && round.phase === 'idle') {
      idleFor += dt;
      if (idleFor > 8 && !scene.hint) scene.hint = M.goodSwaps(round)[0] ?? null;
    }
    if (now - hudAt > 150) { hudAt = now; hud(); }
  }
  scene.update(dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now, pad(), M.progress(round));
  if (endAt && now >= endAt) {
    endAt = 0;
    hud();
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
buildGoals();
hud();
showLevels();
if ((params.has('play') || demo) && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// For screenshots and trying things out.
window.match = {
  M, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(moves) {
    for (let i = 0; i < 60 * 60 && round.phase !== 'done' && moves > 0; i++) {
      if (round.phase === 'idle') { M.autoplay(round); moves--; }
      M.step(round, 1 / 60);
      flush();
    }
    hud();
  },
};
installTouchText();
