// Jelly Jar prototype page: loop, input, sound and HUD. ◀ ▶ slide the
// bean, ⟳ turns it, ▼ (held) drops it faster. Or tap a column in the jar to
// slide the bean there, and tap the bean to turn it. Keys: ← → slide, ↑ / X
// turn, ↓ faster, Space drop. P pauses, R starts again, Esc shows the levels.
import * as B from './round.js';
import { createScene } from './scene.js';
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
// Embedded in the farm (the Grape Jelly Ooze opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'jar-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-jar-lab';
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
const SOUND_KEY = 'sprinkle-jar-lab-sound';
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
const pad = () => ({ top: W < 560 ? 160 : 100, bottom: W < 560 ? 104 : 96 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(B.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let tries = 0;
// A phone held upright gets a narrower field, so things aren't tiny.
let round = B.newRound(level, 1);
let playing = false;
let paused = false;
let endAt = 0;
let result = null;
let demo = params.has('demo');

function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = B.newRound(level, tries + Math.floor(Math.random() * 1000));
  scene.reset();
  playing = true;
  paused = false;
  endAt = 0;
  result = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  status(round.level.say, 3600);
  release();
  hud();
}

function showLevels() {
  const going = playing && round.phase !== 'done';
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep going' : `Let's go! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep going';
  const buttons = B.LEVELS.map((L, i) => {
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
  if ($('startBtn').textContent === 'Keep going') { $('intro').hidden = true; paused = false; } else start(level);
};
const leave = () => backToFarm(result ?? { won: false, stars: 0, spills: round.spills, level });
$('toFarmBtn').onclick = leave;
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); leave(); };
  const island = params.get('island');
  if (island) document.title = `Jelly Jar: jelly from ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = () => start(level);
$('nextBtn').onclick = () => start(Math.min(B.LEVELS.length - 1, level + 1));

// ---- HUD ----------------------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

function hud() {
  const s = round;
  const left = B.blobsLeft(s.grid);
  $('blobNum').textContent = String(left);
  const stars = s.phase === 'done' ? s.stars : B.starsFor(s.spills);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  $('sub').textContent = s.phase === 'done' ? 'All clean!' : `${left} jelly ${left === 1 ? 'blob' : 'blobs'} left` + (s.spills ? ` · ${s.spills} ${s.spills === 1 ? 'spill' : 'spills'}` : '');
  const k = B.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'rotate') sound.play('tick');
  if (e.type === 'land') sound.play('pop');
  if (e.type === 'clear') { sound.play(e.bombs ? 'boom' : e.blobs ? 'crystal' : 'harvest'); if (e.combo > 1) status(`Combo ×${e.combo}! Great!`, 1400); }
  if (e.type === 'spill') { sound.play('sneak'); status('The jar was full! Shake, and try again', 2200); }
  if (e.type === 'wiggle') sound.play('whistle');
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of B.takeEvents(round)) handle(e); };

function finish(r) {
  release();
  result = { won: true, stars: r.stars, spills: r.spills, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('fanfare'), 500);
  $('endTitle').textContent = r.stars === 3 ? 'All clean! Not one spill!' : 'All clean!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = `You cleared all the jelly with ${r.pieces} ${r.pieces === 1 ? 'bean' : 'beans'}!`;
  if (r.best > 1) line += ` Best combo: ×${r.best}.`;
  if (r.spills) line += ` ${r.spills} ${r.spills === 1 ? 'spill' : 'spills'}: fewer, more stars.`;
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= B.LEVELS.length - 1;
  endAt = performance.now() + 1600;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const canPlay = () => playing && !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
// ◀ ▶ slide once, then keep sliding while held; ▼ drops faster while held.
const held = { left: 0, right: 0, down: new Set() };
let slideAt = 0;
function slide(dir) { if (canPlay()) B.move(round, dir); }
function apply() {
  round.input.down = held.down.size > 0;
  for (const [on, id] of [[held.left, 'leftBtn'], [held.right, 'rightBtn'], [held.down.size, 'downBtn']]) $(id).classList.toggle('on', !!on);
}
function release() { held.left = held.right = 0; held.down.clear(); if (round) apply(); }
function hold(side, on) {
  held[side] = on ? held[side] + 1 : Math.max(0, held[side] - 1);
  if (on) { slide(side === 'left' ? -1 : 1); slideAt = performance.now() + 260; }
  apply();
}
function holdButton(id, down, up) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); down(e); });
  for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, (e) => up(e));
}
holdButton('leftBtn', () => hold('left', true), () => hold('left', false));
holdButton('rightBtn', () => hold('right', true), () => hold('right', false));
holdButton('turnBtn', () => { if (canPlay()) B.rotate(round); $('turnBtn').classList.add('on'); }, () => $('turnBtn').classList.remove('on'));
holdButton('downBtn', (e) => { if (canPlay()) held.down.add(`p${e.pointerId}`); apply(); }, (e) => { held.down.delete(`p${e.pointerId}`); apply(); });

// Tap in the jar: on the bean turns it; anywhere else slides it to that column.
canvas.addEventListener('pointerdown', (e) => {
  if (!canPlay() || !round.piece) return;
  const cell = scene.toCell(e.clientX, e.clientY);
  if (!cell) return;
  const mine = B.pieceCells(round.piece).some(([x, y]) => x === cell.x && Math.abs(y - cell.y) <= 1);
  if (mine) { B.rotate(round); return; }
  const cells = B.pieceCells(round.piece);
  const left = Math.min(cells[0][0], cells[1][0]);
  const want = Math.min(cell.x, round.cols - (cells[0][0] === cells[1][0] ? 1 : 2));
  for (let i = 0; i < 12 && left !== want; i++) {
    const cur = Math.min(...B.pieceCells(round.piece).map(([x]) => x));
    if (cur === want || !B.move(round, Math.sign(want - cur))) break;
  }
});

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
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') slide(-1);
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') slide(1);
  else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'x' || k === 'X' || k === 'z' || k === 'Z') { if (canPlay() && !e.repeat) B.rotate(round); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { if (canPlay()) { held.down.add('key'); apply(); } }
  else if (k === ' ') { if (canPlay() && !e.repeat) B.drop(round); }
  else if (k === 'p' || k === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    release();
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (k === 'r' || k === 'R') start(level);
  else if (k === 'Escape') { release(); showLevels(); }
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => { if (['ArrowDown', 's', 'S'].includes(e.key)) { held.down.delete('key'); apply(); } });
window.addEventListener('blur', release);

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const running = playing && !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) B.autoplay(round);
    if ((held.left || held.right) && now >= slideAt) { slide(held.left ? -1 : 1); slideAt = now + 110; }
    B.step(round, dt);
    flush();
    if (now - hudAt > 150) { hudAt = now; hud(); }
  }
  scene.update(running || round.phase === 'done' ? dt : 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now, pad());
  if (endAt && now >= endAt) {
    endAt = 0;
    hud();
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
hud();
showLevels();
if ((params.has('play') || demo) && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  release();
  if (document.hidden && playing && round.phase !== 'done' && !paused) { paused = true; status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.jar = {
  B, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { B.autoplay(round); B.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
