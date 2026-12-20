// Cocoa Pipes prototype page: loop, input, sound and HUD. Desktop first,
// with the mouse:
//   turn levels   click a pipe to turn it (right click turns it back)
//   queue levels  click a square to lay the NEXT pipe there
//   ice           click an arrow round the edge to flick the pipe in;
//                 click a dry pipe to melt it away
//   rain          the falling pipe follows the mouse across; click turns it,
//                 right click drops it (or the arrow keys: left/right, up
//                 turns, down drops); click a dry pipe to melt it away
// Space pours the cocoa now, P pauses, R starts again, Esc shows the levels.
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
// Embedded in the farm (the Sprinkle Blizzard opens us in a frame): one
// level, then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'pipes-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-pipes-lab';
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
const SOUND_KEY = 'sprinkle-pipes-lab-sound';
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
const pad = () => ({ top: W < 560 ? 76 : 84, bottom: 70, side: 12 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(G.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let tries = 0;
let round = G.newRound(level);
let paused = true;
let endAt = 0;
let result = null;
let demo = params.has('demo');
let aimCol = null;            // rain: the column the mouse is over

const HINTS = {
  turn: 'Click a pipe to turn it!',
  queue: 'Click a square to lay the NEXT pipe!',
  ice: 'Click an arrow to flick a pipe in!',
  rain: 'Move to steer, click to turn, right click to drop!',
};
function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = G.newRound(level, tries);
  scene.reset();
  paused = false;
  endAt = 0;
  result = null;
  aimCol = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  $('hint').textContent = HINTS[round.mode];
  $('hint').classList.remove('fade');
  $('dropBtn').hidden = round.mode !== 'rain';
  status(round.level.say, 3600);
  hud();
}

const BLURBS = ['Turn the pipes.', 'Twisty turns.', 'You pick where.', 'Two crops.', 'Candy rocks.', 'Criss cross!', 'Bolted pipes.', 'The long way.', 'Three crops, faster.', 'The big freeze!', 'Red and blue!', 'Slippery ice!', 'Pipe rain!', 'Spin cycle!', 'Snow globe!'];
function showLevels() {
  paused = true;
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep piping' : `Let's pipe! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep piping';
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
  if ($('startBtn').textContent === 'Keep piping') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Cocoa Pipes on ${island} island!`;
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
  const left = s.crops.filter((c) => !c.thawed).length;
  $('leftNum').textContent = String(left);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  let k;
  if (s.phase === 'ready') {
    const secs = Math.ceil(Math.max(0, s.pourIn));
    $('sub').textContent = s.drains ? `Pours again in ${secs}` : `Cocoa pours in ${secs}`;
    k = 1 - s.pourIn / (s.drains ? G.DRAIN_WAIT : s.level.pourIn);
    $('barBall').textContent = '⏳';
  } else {
    $('sub').textContent = `Thawed ${s.crops.length - left} of ${s.crops.length}`;
    k = (s.crops.length - left) / s.crops.length;
    $('barBall').textContent = '☕';
  }
  k = Math.max(0, Math.min(1, k));
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
  $('pourBtn').hidden = s.phase !== 'ready' || paused;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'place') { $('hint').classList.add('fade'); sound.play('plant'); }
  if (e.type === 'swap') sound.play('rustle');
  if (e.type === 'turn') { $('hint').classList.add('fade'); sound.play('tick'); }
  if (e.type === 'slide') { $('hint').classList.add('fade'); sound.play('whistle'); }
  if (e.type === 'land') { $('hint').classList.add('fade'); sound.play('step'); }
  if (e.type === 'poof') sound.play('pop');
  if (e.type === 'zap') sound.play('pop');
  if (e.type === 'pour') { sound.play('splash'); status('Here comes the cocoa!', 1600); }
  if (e.type === 'thaw') {
    sound.play('harvest');
    if (e.left > 0) status(`Thawed! ${e.left} more to go`, 1600);
  }
  if (e.type === 'mix') { sound.play('crystal'); status('Red and blue make purple!', 1800); }
  if (e.type === 'spill') { sound.play('giggle'); status(e.stuck ? 'Oops, a spill! That way is blocked.' : 'Oops, a spill! Put a pipe there.', 2600); }
  if (e.type === 'drain') {
    sound.play('wind');
    status(e.why === 'loop' ? 'Round and round! The cocoa drained back.' : 'The cocoa drained back. Fix the pipes!', 3000);
  }
  if (e.type === 'spin') { sound.play('whistle'); status('Whee! Round it goes!', 1200); }
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, spills: r.spills, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('golden'), 900);
  setTimeout(() => sound.play('fanfare'), 2100);
  $('endTitle').textContent = r.stars === 3 ? 'All thawed! Perfect!' : 'All thawed!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = r.spills === 0 ? 'Not one spill. The crops are warm and cosy!' : `Every crop is warm again! ${r.spills} ${r.spills === 1 ? 'spill' : 'spills'}: fewer spills, more stars.`;
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 3200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;

function pourNow() {
  if (playing() && G.pour(round)) { flush(); hud(); }
}

/** A click (way 1) or right click (way -1) at a screen point. */
function clickAt(px, py, way) {
  if (!playing()) return;
  const s = round;
  const { x, y } = scene.pick(px, py);
  const inBoard = x >= 0 && y >= 0 && x < s.cols && y < s.rows;
  if (s.mode === 'turn') { if (inBoard) G.turn(s, x, y, way); }
  else if (s.mode === 'queue') { if (inBoard && !G.place(s, x, y) && G.spinning(s)) status('Wait for it to stop turning!', 1000); }
  else if (s.mode === 'ice') {
    if (inBoard) { if (!G.zap(s, x, y)) status('Flick pipes in with the arrows!', 1400); }
    else if (x === -1 && y >= 0 && y < s.rows) G.flick(s, 1, y);
    else if (x === s.cols && y >= 0 && y < s.rows) G.flick(s, 3, y);
    else if (y === -1 && x >= 0 && x < s.cols) G.flick(s, 2, x);
    else if (y === s.rows && x >= 0 && x < s.cols) G.flick(s, 0, x);
  } else if (s.mode === 'rain') {
    if (way < 0) G.drop(s);
    else if (!(inBoard && G.zap(s, x, y))) G.turnFall(s);
  }
  flush();
  hud();
}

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
  const rain = round.mode === 'rain' && playing();
  if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) pourNow(); }
  else if (rain && (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A')) { aimCol = null; G.steer(round, -1); }
  else if (rain && (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D')) { aimCol = null; G.steer(round, 1); }
  else if (rain && (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W')) { if (!e.repeat) G.turnFall(round); }
  else if (rain && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) G.drop(round);
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  flush();
  hud();
  e.preventDefault();
});

canvas.addEventListener('pointermove', (e) => {
  scene.hover = e.pointerType === 'mouse' ? scene.pick(e.clientX, e.clientY) : null;
  if (round.mode === 'rain' && e.pointerType === 'mouse') aimCol = scene.pick(e.clientX, e.clientY).x;
});
canvas.addEventListener('pointerleave', () => { scene.hover = null; });
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') {
    document.body.classList.add('touch');
    // touch, rain: tap a column to steer there; tap the piece's own column to turn it
    if (round.mode === 'rain' && round.fall) {
      const { x } = scene.pick(e.clientX, e.clientY);
      if (x !== round.fall.c) { aimCol = x; return; }
    }
  }
  if (e.button === 2) clickAt(e.clientX, e.clientY, -1);
  else if (e.button === 0) clickAt(e.clientX, e.clientY, 1);
});
$('pourBtn').onclick = () => { pourNow(); $('pourBtn').blur(); };
$('dropBtn').onclick = () => { if (playing()) G.drop(round); $('dropBtn').blur(); };

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) G.autoplay(round);
    // rain: the falling pipe drifts toward the mouse's column, a step at a time
    if (round.mode === 'rain' && round.fall && aimCol != null && !demo) {
      const want = Math.max(0, Math.min(round.cols - 1, aimCol));
      if (want !== round.fall.c && now - (frame.steerAt ?? 0) > 70) { G.steer(round, Math.sign(want - round.fall.c)); frame.steerAt = now; }
    }
    G.step(round, dt);
    flush();
    if (now - hudAt > 200) { hudAt = now; hud(); }
  }
  scene.update(paused && round.phase !== 'done' ? 0 : dt);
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
  if (document.hidden && round.phase !== 'done' && !paused) { paused = true; status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.pipes = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
