// Donut Defense prototype page: loop, input, sound and HUD. Tap (or click)
// the sky and the nearest sprinkle tower fires there. With keys, the arrows
// move an aiming ring and Space fires. P pauses, R starts again, Esc shows
// the levels.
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
// Embedded in the farm (the Donut Drop opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'donut-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-donut-lab';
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
const SOUND_KEY = 'sprinkle-donut-lab-sound';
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
const pad = () => ({ top: W < 560 ? 100 : 80, bottom: 0 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(B.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let tries = 0;
// A phone held upright gets a narrower field, so the donuts aren't tiny.
const fieldWidth = () => (W < H ? 480 : B.W);
let round = B.newRound(level, 1, fieldWidth());
let playing = false;
let paused = false;
let endAt = 0;
let result = null;
let demo = params.has('demo');
const aim = { x: B.W / 2, y: 200 };

function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = B.newRound(level, tries + Math.floor(Math.random() * 1000), fieldWidth());
  aim.x = round.W / 2; aim.y = 200;
  scene.reset();
  playing = true;
  paused = false;
  endAt = 0;
  result = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  status(round.level.say, 3600);
  hud();
}

function showLevels() {
  const going = playing && round.phase !== 'done';
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep popping' : `Let's pop! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep popping';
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
  if ($('startBtn').textContent === 'Keep popping') { $('intro').hidden = true; paused = false; } else start(level);
};
const leave = () => backToFarm(result ?? { won: false, stars: 0, thuds: round.thuds, level });
$('toFarmBtn').onclick = leave;
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); leave(); };
  const island = params.get('island');
  if (island) document.title = `Donut Defense: donuts are dropping on ${island} island!`;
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
  $('popNum').textContent = String(s.popped);
  const stars = s.phase === 'done' ? s.stars : B.starsFor(s.thuds);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const left = s.total - s.spawned + s.donuts.length;
  $('sub').textContent = s.phase === 'done' ? 'All done!' : `${left} ${left === 1 ? 'donut' : 'donuts'} to go` + (s.thuds ? ` · ${s.thuds} ${s.thuds === 1 ? 'thud' : 'thuds'}` : '');
  const k = B.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'fire') sound.play('whistle');
  if (e.type === 'burst') sound.play('pop');
  if (e.type === 'pop') { sound.play(e.combo >= 2 ? 'crystal' : 'pop'); if (e.combo === 3) status('Three in one puff!', 1400); }
  if (e.type === 'squish') sound.play('pop');
  if (e.type === 'thud') { sound.play('sneak'); status(['Thud! It grows back', 'Oops, a thud!', 'Thud!'][e.thuds % 3], 1200); }
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of B.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: true, stars: r.stars, thuds: r.thuds, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('fanfare'), 300);
  $('endTitle').textContent = r.stars === 3 ? 'All popped! Not one thud!' : 'The donuts are done!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = `You popped ${r.popped} ${r.popped === 1 ? 'donut' : 'donuts'}!`;
  if (r.best >= 2) line += ` Best combo: ${r.best} in one puff.`;
  if (r.thuds) line += ` ${r.thuds} ${r.thuds === 1 ? 'thud' : 'thuds'}: fewer, more stars.`;
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= B.LEVELS.length - 1;
  endAt = performance.now() + 1500;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const canPlay = () => playing && !paused && !demo && round.phase === 'play' && $('intro').hidden && $('end').hidden;
canvas.addEventListener('pointerdown', (e) => {
  if (!canPlay()) return;
  e.preventDefault();
  document.body.classList.remove('keyaim');
  const p = scene.toWorld(e.clientX, e.clientY);
  if (!B.fire(round, p.x, p.y)) sound.play('tick');
  flush();
});

function showAim() {
  const v = scene.view;
  $('aim').style.left = `${v.ox + aim.x * v.k}px`;
  $('aim').style.top = `${v.top + aim.y * v.k}px`;
}
const AIM = { ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0], ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1] };
const heldKeys = new Set();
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
  if (AIM[e.key]) { heldKeys.add(e.key); document.body.classList.add('keyaim'); }
  else if (e.key === ' ' || e.key === 'Enter') {
    document.body.classList.add('keyaim');
    if (canPlay()) { if (!B.fire(round, aim.x, aim.y)) sound.play('tick'); flush(); }
  } else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => heldKeys.delete(e.key));
window.addEventListener('blur', () => heldKeys.clear());

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const running = playing && !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    for (const k of heldKeys) {
      const [dx, dy] = AIM[k];
      aim.x = Math.max(10, Math.min(round.W - 10, aim.x + dx * 420 * dt));
      aim.y = Math.max(20, Math.min(B.GROUND - 60, aim.y + dy * 420 * dt));
    }
    if (demo) B.autoplay(round);
    B.step(round, dt);
    flush();
    if (now - hudAt > 150) { hudAt = now; hud(); }
  }
  scene.update(running || round.phase === 'done' ? dt : 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now, pad());
  showAim();
  if (endAt && now >= endAt) {
    endAt = 0;
    hud();
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
hud();
showLevels();
if ((params.has('play') || demo) && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  heldKeys.clear();
  if (document.hidden && playing && round.phase !== 'done' && !paused) { paused = true; status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.donut = {
  B, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { B.autoplay(round); B.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
