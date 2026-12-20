// Popcorn Pinball prototype page: loop, input, sound and HUD. Hold Space
// (or press and hold) to pull the plunger, let go to launch. Z / ← flip the
// left flipper, / / → the right one; on a touch screen, tap the left or
// right side. P pauses, R starts again, Esc shows the levels.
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
// Embedded in the farm (the Popcorn Storm opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'pinball-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-pinball-lab';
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
const SOUND_KEY = 'sprinkle-pinball-lab-sound';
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
const pad = () => ({ top: W < 560 ? 76 : 84, bottom: 8 });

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
  release();
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  status(round.level.say, 3600);
  hud();
}

const BLURBS = ['Pop the corn pots!', 'Three top lanes.', 'Knock them down!', 'Spin it!', 'Five pots!', 'Sliding pots.', 'Little flippers.', 'Two balls!', 'Windy!', 'Everything!', 'Floaty!', 'Falls up!', 'Bigger and bigger!', 'Three tiny balls!', 'The big party!'];
function showLevels() {
  paused = true;
  release();
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep playing' : `Play! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep playing';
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
  if ($('startBtn').textContent === 'Keep playing') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Popcorn Pinball on ${island} island!`;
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

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function hud() {
  const s = round;
  $('leftNum').textContent = `${Math.min(s.popcorn, s.goal)}/${s.goal}`;
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const what = G.ready(s) ? (touch ? 'Hold, then let go to launch!' : 'Hold Space, let go to launch!') : 'Fill the bucket!';
  const drains = s.drains ? plural(s.drains, 'roll-out', 'roll-outs') : '';
  $('sub').textContent = [what, drains].filter(Boolean).join(' · ');
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'bump') sound.play('pop');
  if (e.type === 'flip') sound.play('tick');
  if (e.type === 'sling') sound.play('step');
  if (e.type === 'launch') sound.play('whistle');
  if (e.type === 'target' || e.type === 'lane' || e.type === 'spin') sound.play('harvest');
  if (e.type === 'targets' || e.type === 'lanes') { sound.play('golden'); status(e.type === 'lanes' ? 'All three lanes lit! Bonus popcorn!' : 'All the targets down! Bonus popcorn!', 1800); }
  if (e.type === 'more') { sound.play('unlock'); status('Another popcorn ball!', 1400); }
  if (e.type === 'drain') { sound.play('rustle'); status('It rolled out! Here it is again.', 1800); }
  if (e.type === 'saved') { sound.play('unlock'); status('Saved! Have another go.', 1600); }
  if (e.type === 'nudge') sound.play('crunch');
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, misses: r.drains, level };
  release();
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('golden'), 500);
  setTimeout(() => sound.play('fanfare'), 1500);
  $('endTitle').textContent = r.stars === 3 ? 'The bucket is full! Perfect!' : 'The bucket is full!';
  let line = `You popped ${plural(r.popcorn, 'piece', 'pieces')} of popcorn!`;
  line += r.drains ? ` The ball rolled out ${r.drains === 1 ? 'once' : `${r.drains} times`}: fewer, more stars.` : ' It never rolled out once!';
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const touch = matchMedia('(pointer: coarse)').matches;
const LEFT = new Set(['z', 'Z', 'ArrowLeft', 'a', 'A']);
const RIGHT = new Set(['/', '?', 'ArrowRight', 'm', 'M', 'l', 'L']);
const PLUNGE = new Set([' ', 'ArrowDown', 's', 'S']);
const held = { L: new Set(), R: new Set(), plunge: new Set() };
function apply() {
  if (round.phase !== 'play' || paused) return;
  G.setFlip(round, 'L', held.L.size > 0);
  G.setFlip(round, 'R', held.R.size > 0);
  G.setPlunge(round, held.plunge.size > 0);
}
function release() {
  held.L.clear(); held.R.clear(); held.plunge.clear();
  G.setFlip(round, 'L', false); G.setFlip(round, 'R', false); G.setPlunge(round, false);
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
  if (demo) return;
  if (LEFT.has(e.key)) { held.L.add(e.key.toLowerCase()); apply(); }
  else if (RIGHT.has(e.key)) { held.R.add(e.key.toLowerCase()); apply(); }
  else if (PLUNGE.has(e.key)) { held.plunge.add(e.key.toLowerCase()); apply(); }
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    release();
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (LEFT.has(e.key)) held.L.delete(k);
  else if (RIGHT.has(e.key)) held.R.delete(k);
  else if (PLUNGE.has(e.key)) held.plunge.delete(k);
  else return;
  apply();
});
window.addEventListener('blur', release);

// Pointers: while a ball waits on the plunger, press and hold anywhere to
// pull it back; otherwise the left or right side works that flipper.
const pointers = new Map();
canvas.addEventListener('pointerdown', (e) => {
  if (demo || paused || round.phase !== 'play') return;
  const what = G.ready(round) && !held.L.size && !held.R.size ? 'plunge' : scene.leftHalf(e.clientX) ? 'L' : 'R';
  pointers.set(e.pointerId, what);
  held[what].add(`p${e.pointerId}`);
  canvas.setPointerCapture?.(e.pointerId);
  apply();
});
const lift = (e) => {
  const what = pointers.get(e.pointerId);
  if (!what) return;
  pointers.delete(e.pointerId);
  held[what].delete(`p${e.pointerId}`);
  apply();
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) G.autoplay(round, dt);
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
if (touch) {
  document.body.classList.add('touch');
  $('hint').textContent = 'Hold, then let go to launch! Tap a side to flip.';
}
hud();
showLevels();
if ((params.has('play') || demo) && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  if (document.hidden && round.phase !== 'done' && !paused) { paused = true; release(); status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.pinball = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round, 1 / 60); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
