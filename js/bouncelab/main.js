// Jawbreaker Bounce prototype page: loop, input, sound and HUD.
// The mouse moves the paddle and a click launches (desktop first); the
// arrow keys work too, and Space launches. On a touch screen, drag to move
// and tap to launch. P pauses, R starts the level again, Esc shows the levels.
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
// Embedded in the farm (the Jawbreaker Hail disaster opens us in a
// frame): one level, then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'bounce-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-bounce-lab';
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
const SOUND_KEY = 'sprinkle-bounce-lab-sound';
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
const pad = () => ({ top: W < 560 ? 70 : 78, bottom: 8, side: 8 });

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
  nudged = false;
  hopped = false;
  grown = false;
  $('intro').hidden = true;
  $('end').hidden = true;
  $('hint').textContent = 'Click to launch the jawbreaker!';
  $('hint').classList.remove('fade');
  status(round.level.say, round.level.gaps ? 4200 : 3000);
  hud();
}

const BLURBS = ['Candy bricks.', 'Wrapped sweets.', 'A candy hill.', 'Rock candy!', 'Licorice!', 'A big heart.', 'Lots of treats.', 'A castle.', 'Faster!', 'Everything!', 'A gumball moon.', 'Shy sweets.', 'It grows!', 'A round room.', 'A candy planet.'];
function showLevels() {
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    const going = round.phase !== 'done' && round.t > 0;
    $('startBtn').textContent = going ? 'Keep going' : `Let's bounce! (${round.level.name})`;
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
    b.innerHTML = `<b>${i + 1}. ${L.name}</b><span>${b.disabled ? '🔒 Finish the one before' : BLURBS[i] ?? L.blurb}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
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
  if (island) document.title = `Jawbreaker Bounce on ${island} island!`;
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
  const total = G.bricksFor(s.level).filter((k) => k.kind !== '#').length;
  const n = G.left(s);
  $('leafNum').textContent = n;
  $('hearts').innerHTML = '❤️'.repeat(Math.max(0, s.lives)) + `<i>${'❤️'.repeat(Math.max(0, G.LIVES - s.lives))}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const k = total ? 1 - n / total : 0;
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

const POWER_SAY = { wide: 'A wide paddle!', multi: 'Three jawbreakers!', slow: 'Slow motion!', life: 'An extra try!' };
let tickAt = 0;
function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'launch') $('hint').classList.add('fade');
  if (e.type === 'smash') sound.play('pop');
  if (e.type === 'crack') sound.play('crunch');
  if (e.type === 'hop') { sound.play('giggle'); if (!hopped) { hopped = true; status('Eek! A shy sweet hopped away!', 2000); } }
  if (e.type === 'grow' && e.size >= G.MAX_R && !grown) { grown = true; status('A giant jawbreaker!', 2000); }
  if (e.type === 'paddle' || e.type === 'bonk') { // (a guard's a paddle too)
    const now = performance.now();
    if (now - tickAt > 60) { tickAt = now; sound.play('tick'); }
  }
  if (e.type === 'power') { sound.play('unlock'); status(POWER_SAY[e.kind], 1600); }
  if (e.type === 'nudge' && !nudged) { nudged = true; status('The paddle is helping you aim!', 2200); }
  if (e.type === 'miss') {
    sound.play('splash');
    if (e.lives > 0) {
      status(`${e.out ? 'Out of the box!' : 'Missed!'} ${e.lives} ${e.lives === 1 ? 'try' : 'tries'} left`, 2200);
      $('hint').textContent = 'Click to launch again!';
      $('hint').classList.remove('fade');
    }
  }
  if (e.type === 'out') sound.play('whistle');
  if (e.type === 'done') finish(e);
  if (e.type !== 'bonk' && e.type !== 'paddle') hud();
}
let nudged = false, hopped = false, grown = false;
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, lives: r.lives, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  sound.play(r.won ? 'fanfare' : 'giggle');
  $('endTitle').textContent = r.won ? (r.stars === 3 ? 'Smashing!' : 'All smashed!') : 'Out of tries!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = r.won ? 'Every candy brick is smashed!' : `Only ${r.left} ${r.left === 1 ? 'brick' : 'bricks'} left. Try again!`;
  if (r.won && r.stars < 3) line += ' Keep all 3 tries for 3 stars.';
  if (embedded && r.won) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded && r.won;
  $('nextBtn').hidden = embedded || !r.won || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 1200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done';
function pointTo(e) {
  if (!playing()) return;
  round.keys = 0;
  const at = scene.toBoard(e.clientX, e.clientY);
  G.aim(round, at.x, at.y);
}
canvas.addEventListener('pointermove', pointTo);
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  canvas.setPointerCapture?.(e.pointerId);
  pointTo(e);
  if (playing()) { G.launch(round); flush(); }
});

const KEY = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
const held = new Set();
const KEY_Y = { ArrowUp: -1, w: -1, W: -1, ArrowDown: 1, s: 1, S: 1 }, heldY = new Set(); // (for the guards)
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
  if (KEY[e.key]) { held.add(KEY[e.key]); round.keys = KEY[e.key]; }
  else if (KEY_Y[e.key] && round.level.gaps && round.phase === 'play') { heldY.add(KEY_Y[e.key]); round.keysY = KEY_Y[e.key]; }
  else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { if (playing()) { G.launch(round); flush(); } }
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  if (KEY_Y[e.key]) { heldY.delete(KEY_Y[e.key]); round.keysY = heldY.size ? [...heldY].pop() : 0; }
  if (!KEY[e.key]) return;
  held.delete(KEY[e.key]);
  round.keys = held.size ? [...held].pop() : 0;
});
window.addEventListener('blur', () => { held.clear(); heldY.clear(); round.keys = round.keysY = 0; });

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible';
  if (running && round.phase !== 'done') {
    if (demo) G.autoplay(round);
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
  if (document.hidden && round.phase === 'play') { paused = true; status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.bounce = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
