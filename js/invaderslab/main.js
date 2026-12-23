// Gumdrop Invaders prototype page: loop, input, sound and HUD.
import * as R from './round.js';
import { createScene } from './scene.js';
import { createSound } from '../game/sound.js';
import { APP_VERSION } from '../version.js';
import { installTouchText } from '../touchtext.js';

const $ = (id) => document.getElementById(id);
const canvas = $('field');
const ctx = canvas.getContext('2d');
const scene = createScene();
$('ver').textContent = `v${APP_VERSION}`;
for (const ev of ['contextmenu', 'dragstart']) {
  document.addEventListener(ev, (e) => { if (e.target?.tagName === 'CANVAS') e.preventDefault(); });
}

const params = new URLSearchParams(location.search);
// Embedded in the farm (play.html opens us in a frame when the Gumdrop UFO
// turns up): one round at the farm's level, then "Back to the farm" hands
// the result to the farm, which pays. Standalone, it's the free-play page.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(result) {
  window.parent.postMessage({ type: 'invaders-done', ...result }, location.origin);
}

// ---- Progress ---------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-invaders-lab';
function loadProgress() {
  try { return { best: [], high: 0, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { return { best: [], high: 0 }; }
}
let progress = loadProgress();
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
const unlocked = (i) => i === 0 || (progress.best[i - 1] ?? 0) > 0 || params.has('all');

// ---- Sound --------------------------------------------------------------------------------------

const sound = createSound();
const SOUND_KEY = 'sprinkle-invaders-lab-sound';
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
const SOUND_FOR = {
  fire: 'pew', march: 'step', pop: 'pop', bonk: 'crunch', zap: 'blast', chomp: 'crunch', beam: 'pop',
  farmerHit: 'yip', bubblePop: 'pop', mother: 'ufo', motherHit: 'golden', powerUp: 'unlock',
  win: 'fanfare', lose: 'sneak', split: 'pop', merge: 'giggle',
};
const demo = params.has('demo');
let told = {};

// ---- Size -----------------------------------------------------------------------------------------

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

// ---- The round --------------------------------------------------------------------------------------

let level = Math.max(0, Math.min(R.LEVELS.length - 1, Number(params.get('level')) || 0));
// A phone held upright gets a narrower world, so the saucers aren't tiny.
const worldWidth = () => (W / Math.max(1, H - 74) < 0.9 ? R.NARROW_W : R.WORLD_W);
let round = R.newRound(Math.random, level, { width: worldWidth() });
let playing = false;
let paused = false;
let endAt = 0;
let result = null;

function start(i = level) {
  level = i;
  round = R.newRound(Math.random, level, { width: worldWidth() });
  scene.reset();
  playing = true;
  paused = false;
  endAt = 0;
  result = null;
  told = {};
  $('intro').hidden = true;
  $('end').hidden = true;
  hud();
  status(R.LEVELS[level].say ?? 'Get ready…', R.LEVELS[level].say ? 2600 : 1400);
}

const BLURBS = [
  'A small fleet. Learn to dodge.',
  'More saucers, more beans.',
  'Fast and full of beans!',
  'Tough top row, and the Mothership comes often.',
  'A storm of jelly beans!',
  'Two tough rows.',
  'Less cloud to hide behind.',
  'They start low!',
  'Motherships everywhere.',
  'The biggest fleet.',
  'Shots wiggle in waves.',
  'They move the other way.',
  'A spinning mandala.',
  'Blobs that split.',
  'Everything, far out!',
];
function showLevels() {
  paused = playing && !endAt && $('end').hidden;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = playing ? 'Back to the battle' : `Blast off! (${R.LEVELS[level].name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !paused;
  $('startBtn').textContent = 'Keep going';
  $('levels').replaceChildren(...R.LEVELS.map((L, i) => {
    const b = document.createElement('button');
    b.className = 'lv';
    b.type = 'button';
    b.disabled = !unlocked(i);
    const best = progress.best[i] ?? 0;
    b.innerHTML = `<b>${i + 1}. ${L.name}</b><span>${b.disabled ? '🔒 Beat the one before' : BLURBS[i]}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
    b.onclick = () => start(i);
    return b;
  }));
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
$('startBtn').onclick = () => { if (playing) { $('intro').hidden = true; paused = false; } else start(level); };
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, why: 'left', stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['restartBtn', 'levelsBtn', 'againBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, why: 'left', stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Gumdrop UFOs over ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = () => start(level);
$('nextBtn').onclick = () => start(level + 1);
$('restartBtn').onclick = () => { start(level); $('restartBtn').blur(); };

// ---- HUD ------------------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

function hud() {
  const s = round;
  const lives = Math.max(0, s.farmer.lives);
  $('hearts').innerHTML = `${'❤️'.repeat(lives)}<i>${'❤️'.repeat(R.START_LIVES - lives)}</i>`;
  $('score').textContent = s.score;
  $('lvlName').textContent = `${s.levelIndex + 1}. ${s.level.name}`;
  const left = R.aliveSaucers(s).length;
  $('leftLine').textContent = left ? `${left} saucer${left === 1 ? '' : 's'} to go` : 'All popped!';
  $('power').hidden = !s.power;
  if (s.power) $('power').textContent = `${R.POWER_NAMES[s.power.kind].replace('!', '')} · ${Math.ceil(s.power.left)}s`;
}

// ---- Events -----------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  const name = SOUND_FOR[e.type];
  if (name) sound.play(name);
  if (e.type === 'go') status('Go!', 900);
  if (e.type === 'mother') status('The Mothership! Hit it!', 1800);
  if (e.type === 'powerUp') status(R.POWER_NAMES[e.kind], 1600);
  if (e.type === 'split' && !told.split) { told.split = true; status('It split in two!', 1600); }
  if (e.type === 'merge') status('Two blobs merged!', 1400);
  if (e.type === 'descend' && R.aliveSaucers(round).length && Math.max(...R.aliveSaucers(round).map((sc) => R.saucerAt(round, sc).y)) > R.SHIELD_Y - 40) status('They\'re getting close!', 1500);
  if (e.type === 'win' || e.type === 'lose') finish(e);
}

function finish(e) {
  const sum = R.summary(round);
  result = { won: sum.won, why: e.why, stars: sum.stars, score: sum.score, level };
  let best = false;
  if (!embedded) {
    if (sum.won) progress.best[level] = Math.max(progress.best[level] ?? 0, sum.stars);
    if (sum.score > (progress.high ?? 0)) { progress.high = sum.score; best = sum.score > 0; }
    saveProgress();
  }
  const TITLES = { cleared: 'All popped!', landed: 'They landed!', hearts: 'Splat!' };
  const LINES = {
    cleared: 'Every gumdrop saucer popped. The farm is safe!',
    landed: 'The saucers reached the farm and beamed up a snack. Pop them sooner!',
    hearts: 'Too many jelly beans! The farmer needs a wash. Try again?',
  };
  $('endTitle').textContent = TITLES[e.why];
  $('endLine').textContent = `${LINES[e.why]} Score: ${sum.score}${best ? ' (your best!)' : ''}`;
  if (embedded) $('endLine').textContent += sum.won ? ' Your farm gets a reward!' : ' Nothing is lost on the farm.';
  $('endStars').innerHTML = sum.won ? `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>` : '';
  $('nextBtn').hidden = embedded || !sum.won || level >= R.LEVELS.length - 1;
  $('againBtn').textContent = sum.won ? 'Play again' : 'Try again';
  endAt = performance.now() + 1800;
  status(sum.won ? 'You did it!' : 'Oh no!', 1800);
}

// ---- Input ------------------------------------------------------------------------------------------------------

// Pointer: hold anywhere and slide to steer; the blaster fires while held.
// Keys: arrows (or A/D) to run, Space to fire (held keeps firing).
let holding = false;
let keyFire = false;
const keys = { left: false, right: false };
canvas.addEventListener('pointerdown', (e) => {
  if (!playing) return;
  canvas.setPointerCapture?.(e.pointerId);
  holding = true;
  R.setTarget(round, scene.toWorldX(e.clientX));
});
canvas.addEventListener('pointermove', (e) => {
  if (!playing) return;
  // A mouse steers just by moving; a finger only while it's down.
  if (holding || e.pointerType === 'mouse') R.setTarget(round, scene.toWorldX(e.clientX));
});
const letGo = () => { holding = false; };
canvas.addEventListener('pointerup', letGo);
canvas.addEventListener('pointercancel', letGo);

function keyDir() { R.setDir(round, (keys.right ? 1 : 0) - (keys.left ? 1 : 0)); }
window.addEventListener('keydown', (e) => {
  if (!playing || !$('intro').hidden) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
  else if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
  else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') keyFire = true;
  else return;
  keyDir();
  e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
  else if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
  else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') keyFire = false;
  else return;
  if (playing) keyDir();
});
window.addEventListener('blur', () => { holding = false; keyFire = false; keys.left = keys.right = false; if (playing) keyDir(); });

// ---- Loop -------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing && !paused && document.visibilityState === 'visible') {
    if (demo) R.autoplay(round);
    else if (holding || keyFire) R.fire(round);
    R.step(round, dt);
    for (const e of R.takeEvents(round)) handle(e);
    if (now - hudAt > 100) { hudAt = now; hud(); }
  }
  scene.update(paused ? 0 : dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now);
  if (endAt && now >= endAt) {
    endAt = 0;
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
hud();
showLevels();
if (params.has('play') && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// For screenshots and trying things out.
window.invaders = { get round() { return round; }, start, R, scene };
installTouchText();
