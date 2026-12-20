// Star Lander prototype page: loop, input, sound and HUD. Hold the big
// puff button (or Space / ↑) to puff up; hold ◀ ▶ (or ← →) to puff
// sideways. P pauses, R starts again, Esc shows the levels.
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
// Embedded in the farm (the Shooting Star Shower opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'lander-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-lander-lab';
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
const SOUND_KEY = 'sprinkle-lander-lab-sound';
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
const pad = () => ({ top: W < 560 ? 130 : 110, bottom: W < 560 ? 112 : 96 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(B.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let tries = 0;
// A phone held upright gets a narrower field, so things aren't tiny.
const fieldWidth = () => (W < H ? 560 : B.W);
let round = B.newRound(level, 1, fieldWidth());
let playing = false;
let paused = false;
let endAt = 0;
let result = null;
let demo = params.has('demo');

function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = B.newRound(level, tries + Math.floor(Math.random() * 1000), fieldWidth());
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
    $('startBtn').textContent = going ? 'Keep flying' : `Let's fly! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep flying';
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
  if ($('startBtn').textContent === 'Keep flying') { $('intro').hidden = true; paused = false; } else start(level);
};
const leave = () => backToFarm(result ?? { won: false, stars: 0, bonks: round.bonks, level });
$('toFarmBtn').onclick = leave;
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); leave(); };
  const island = params.get('island');
  if (island) document.title = `Star Lander: stars fell from ${island} island!`;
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
  $('starNum').textContent = `${s.got}/${s.total}`;
  const stars = s.phase === 'done' ? s.stars : B.starsFor(s.bonks);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const left = s.total - s.got;
  $('sub').textContent = s.phase === 'done' ? 'Home safe!' : (left ? `${left} ${left === 1 ? 'star' : 'stars'} to fetch` : 'Fly home!') + (s.bonks ? ` · ${s.bonks} ${s.bonks === 1 ? 'bonk' : 'bonks'}` : '');
  const k = B.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

let puffAt = 0;
function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'liftoff') sound.play('whistle');
  if (e.type === 'land') sound.play('pop');
  if (e.type === 'star') { sound.play('crystal'); if (!e.left) status('Every star aboard! Fly home to the flag!', 3000); }
  if (e.type === 'boing') sound.play('pop');
  if (e.type === 'bonk') { sound.play('sneak'); status(['Bonk! Come down slowly!', 'Oof! Gently does it!', 'Bonk!'][e.bonks % 3], 1400); }
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of B.takeEvents(round)) handle(e); };

function finish(r) {
  release();
  result = { won: true, stars: r.stars, bonks: r.bonks, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('fanfare'), 500);
  $('endTitle').textContent = r.stars === 3 ? 'Home safe! Not one bonk!' : 'Home safe!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = `You fetched all ${r.got} ${r.got === 1 ? 'star' : 'stars'}!`;
  if (r.bonks) line += ` ${r.bonks} ${r.bonks === 1 ? 'bonk' : 'bonks'}: fewer, more stars.`;
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= B.LEVELS.length - 1;
  endAt = performance.now() + 1800;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const canPlay = () => playing && !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
// Each control can be held by a key or a finger; it's on while either holds it.
const held = { up: new Set(), left: new Set(), right: new Set() };
function apply() {
  round.input.thrust = held.up.size > 0;
  round.input.side = (held.right.size ? 1 : 0) - (held.left.size ? 1 : 0);
  for (const [name, id] of [['up', 'puffBtn'], ['left', 'leftBtn'], ['right', 'rightBtn']]) $(id).classList.toggle('on', held[name].size > 0);
}
function release() { for (const h of Object.values(held)) h.clear(); if (round) apply(); }
function press(name, who, on) {
  if (on && canPlay()) held[name].add(who); else held[name].delete(who);
  apply();
}
for (const [name, id] of [['up', 'puffBtn'], ['left', 'leftBtn'], ['right', 'rightBtn']]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); press(name, `p${e.pointerId}`, true); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, (e) => press(name, `p${e.pointerId}`, false));
}
// A touch on the field (not a button) puffs up too, so little hands can't miss.
canvas.addEventListener('pointerdown', (e) => { if (!canPlay()) return; canvas.setPointerCapture?.(e.pointerId); press('up', `f${e.pointerId}`, true); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, (e) => press('up', `f${e.pointerId}`, false));

const KEYS = {
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'up', w: 'up', W: 'up', ' ': 'up', ArrowDown: 'up', s: 'up', S: 'up',
};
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
  if (KEYS[e.key]) press(KEYS[e.key], `k${e.key.toLowerCase()}`, true);
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    release();
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') { release(); showLevels(); }
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => { if (KEYS[e.key]) press(KEYS[e.key], `k${e.key.toLowerCase()}`, false); });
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
window.lander = {
  B, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { B.autoplay(round); B.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
