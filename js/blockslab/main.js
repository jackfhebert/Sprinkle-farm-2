// Sugar Blocks prototype page: loop, input, sound and HUD.
// Left/right slide (hold to keep sliding), up or X turns, Z turns back,
// down drops faster, Space drops straight down. On a touch screen, the
// buttons at the bottom. P pauses, R starts the level again, Esc shows the levels.
import * as G from './round.js';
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
// Embedded in the farm (the Sugarquake disaster opens us in a
// frame): one level, then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'blocks-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-blocks-lab';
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
const SOUND_KEY = 'sprinkle-blocks-lab-sound';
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
const touchy = () => document.body.classList.contains('touch');
const pad = () => ({ top: W < 560 ? 70 : 84, bottom: touchy() ? 80 : 14, side: 8 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(G.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let tries = 0;
let round = G.newRound(level);
let paused = true;
let endAt = 0;
let result = null;
let demo = params.has('demo');

function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = G.newRound(level, tries);
  scene.reset();
  paused = false;
  endAt = 0;
  result = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  $('hint').textContent = touchy() ? 'Use the buttons to slide, turn and drop' : '← → slide · ↑ turn · Space drop';
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  $('hint').classList.remove('fade');
  status(round.level.say, 3000);
  hud();
}

const BLURBS = ['Just blocks.', 'A bit of rubble.', 'Turn them!', 'A big crack.', 'Aftershocks!', 'Faster!', 'Deep cracks.', 'More rumbles.', 'Really fast!', 'The big one!'];
function showLevels() {
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    const going = round.phase !== 'done' && round.t > 0;
    $('startBtn').textContent = going ? 'Keep going' : `Let's build! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  const going = round.phase !== 'done' && round.t > 0;
  $('startBtn').hidden = !going;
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
  if ($('startBtn').textContent === 'Keep going') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Sugar Blocks on ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = () => start(level);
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
  const s = round;
  $('leafNum').textContent = `${Math.min(s.lines, s.level.lines)}/${s.level.lines}`;
  $('hearts').innerHTML = '❤️'.repeat(Math.max(0, s.lives)) + `<i>${'❤️'.repeat(Math.max(0, G.LIVES - s.lives))}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const k = Math.min(1, s.lines / s.level.lines);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'turn') sound.play('tick');
  if (e.type === 'land') sound.play('plant');
  if (e.type === 'lines') {
    sound.play(e.n >= 4 ? 'golden' : e.n >= 2 ? 'unlock' : 'pop');
    const left = round.level.lines - e.lines;
    if (e.n >= 4) status('Four rows at once! Amazing!', 2000);
    else if (left > 0 && left <= 3) status(`${left} more ${left === 1 ? 'row' : 'rows'}!`, 1500);
  }
  if (e.type === 'shake') { sound.play('crunch'); status('Rumble! An aftershock', 1500); }
  if (e.type === 'topout') {
    sound.play('crunch');
    if (e.lives > 0) status(`Too high! The ground shook it off. ${e.lives} ${e.lives === 1 ? 'try' : 'tries'} left`, 2600);
  }
  if (e.type === 'done') finish(e);
  if (e.type !== 'turn') hud();
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, lives: r.lives, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  held.clear();
  sound.play(r.won ? 'fanfare' : 'giggle');
  $('endTitle').textContent = r.won ? (r.stars === 3 ? 'Perfectly mended!' : 'All mended!') : 'Out of tries!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = r.won ? `You mended ${r.lines} rows and fixed the quake!` : `You mended ${r.lines} of ${r.goal} rows. Try again!`;
  if (r.won && r.stars < 3) line += ' Keep all 3 tries for 3 stars.';
  if (embedded && r.won) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded && r.won;
  $('nextBtn').hidden = embedded || !r.won || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 1200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------
// Holding left or right keeps sliding (after a short wait), like a keyboard does.

const playing = () => !paused && !demo && round.phase === 'play';
const held = new Map(); // 'left' | 'right' -> seconds held
const REPEAT_WAIT = 0.17, REPEAT_EVERY = 0.05;
function act(k) {
  if (!playing()) return;
  if (k === 'left') G.move(round, -1);
  else if (k === 'right') G.move(round, 1);
  else if (k === 'turn') G.rotate(round, 1);
  else if (k === 'back') G.rotate(round, -1);
  else if (k === 'drop') G.hardDrop(round);
  flush();
}
function press(k) {
  if (k === 'left' || k === 'right') { held.delete(k === 'left' ? 'right' : 'left'); held.set(k, 0); act(k); } else if (k === 'soft') G.setSoft(round, true);
  else act(k);
}
function release(k) {
  if (k === 'soft') G.setSoft(round, false);
  held.delete(k);
}
function repeat(dt) {
  for (const [k, t0] of held) {
    const t1 = t0 + dt;
    held.set(k, t1);
    if (t1 < REPEAT_WAIT) continue;
    const before = Math.floor((t0 - REPEAT_WAIT) / REPEAT_EVERY), now = Math.floor((t1 - REPEAT_WAIT) / REPEAT_EVERY);
    for (let i = Math.max(0, before); i < now; i++) act(k);
  }
}

const KEY = {
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'turn', w: 'turn', W: 'turn', x: 'turn', X: 'turn', z: 'back', Z: 'back',
  ArrowDown: 'soft', s: 'soft', S: 'soft', ' ': 'drop',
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
    } else if ((e.key === 'r' || e.key === 'R') && !$('againBtn').hidden) $('againBtn').click();
    return;
  }
  const k = KEY[e.key];
  if (k) { if (!e.repeat) press(k); }
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => { const k = KEY[e.key]; if (k) release(k); });
window.addEventListener('blur', () => { held.clear(); G.setSoft(round, false); });
for (const b of document.querySelectorAll('#pad button')) {
  const k = b.dataset.k === 'turn' ? 'turn' : b.dataset.k;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); document.body.classList.add('touch'); press(k); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => release(k));
}
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') document.body.classList.add('touch'); });
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let demoTick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible';
  if (running && round.phase !== 'done') {
    if (demo && (demoTick = (demoTick + 1) % 8) === 0) G.autoplay(round, { slow: true });
    repeat(dt);
    G.step(round, dt);
    flush();
  }
  scene.update(paused ? 0 : dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now, pad());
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
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  held.clear();
  if (document.hidden && round.phase === 'play') { paused = true; status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.blocks = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { if (i % 8 === 0) G.autoplay(round, { slow: true }); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
