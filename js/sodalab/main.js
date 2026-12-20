// Fizz Pop prototype page: loop, input, sound and HUD. The mouse aims and
// clicks to shoot (desktop first); the arrow keys turn the aim and Space
// or Up shoots; X or a right click swaps the next bubble in. On a touch
// screen, drag to aim and let go to shoot. P pauses, R starts the level
// again, Esc shows the levels.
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
// (a right click on the board swaps bubbles instead of opening a menu)

const params = new URLSearchParams(location.search);
// Embedded in the farm (the Soda Volcano disaster opens us in a
// frame): one level, then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'soda-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-soda-lab';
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
const SOUND_KEY = 'sprinkle-soda-lab-sound';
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
const pad = () => ({ top: W < 560 ? 70 : 78, bottom: touchy() && W < 900 ? 180 : 16, side: touchy() && W >= 900 ? 190 : 12 });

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
  $('hint').textContent = touchy() ? 'Drag to aim, let go to shoot!' : 'Aim with the mouse, click to shoot!';
  $('hint').classList.remove('fade');
  status(round.level.say, 3000);
  hud();
}

const BLURBS = ['Three flavours.', 'Stripes.', 'Four flavours.', 'Hanging grapes.', 'Rocks!', 'The fizz rises.', 'Five flavours.', 'A castle.', 'Lots of bubbles.', 'All six!', 'Rainbows!', 'Swirly bubbles.', 'Windy!', 'Magic walls.', 'Everything!'];
function showLevels() {
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    const going = round.phase !== 'done' && round.t > 0;
    $('startBtn').textContent = going ? 'Keep popping' : `Let's pop! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  const going = round.phase !== 'done' && round.t > 0;
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep popping';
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
  if ($('startBtn').textContent === 'Keep popping') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Fizz Pop on ${island} island!`;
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

let startCount = 1;
function hud() {
  const s = round;
  const left = [...s.cells.values()].filter((k) => k >= 0).length;
  if (s.shots === 0) startCount = Math.max(1, left);
  $('leftNum').textContent = String(left);
  $('hearts').innerHTML = '❤️'.repeat(Math.max(0, s.lives)) + `<i>${'❤️'.repeat(G.LIVES - Math.max(0, s.lives))}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const k = Math.max(0, Math.min(1, 1 - left / startCount));
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'shoot') { $('hint').classList.add('fade'); sound.play('whistle'); }
  if (e.type === 'bounce') sound.play('tick');
  if (e.type === 'stick') sound.play('tick');
  if (e.type === 'pop') sound.play(e.n >= 6 ? 'golden' : 'pop');
  if (e.type === 'drop') { sound.play('rustle'); if (e.n >= 3 && round.phase !== 'done') status(`${e.n} dropped!`, 1200); }
  if (e.type === 'bombEarned') { sound.play('unlock'); status('Big pop! A fizz bomb is next!', 2000); }
  if (e.type === 'boom') sound.play('crunch');
  if (e.type === 'wrap') sound.play('whistle');
  if (e.type === 'rainbow') { sound.play('golden'); status('Rainbow pop!', 1200); }
  if (e.type === 'mood') sound.play('tick');
  if (e.type === 'swap') sound.play('tick');
  if (e.type === 'rise') { sound.play('splash'); status('The fizz rises! Pop some to stop it.', 2000); }
  if (e.type === 'ouch') {
    sound.play('splash');
    if (e.lives > 0) status(`Too low! The bottom fizzed away. ${e.lives} ${e.lives === 1 ? 'try' : 'tries'} left`, 2600);
  }
  if (e.type === 'done') finish(e);
  hud();
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, lives: r.lives, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  if (r.won) {
    setTimeout(() => sound.play('golden'), 900);
    setTimeout(() => sound.play('fanfare'), 2100);
  } else sound.play('giggle');
  $('endTitle').textContent = r.won ? (r.stars === 3 ? 'All popped! Perfect!' : 'All popped!') : 'Out of tries!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = r.won ? `Every bubble popped in ${r.shots} shots. The volcano's all fizzed out!` : `${r.left} bubbles left. So close! Try again!`;
  if (r.won && r.stars < 3) line += ' Keep all 3 tries for 3 stars.';
  if (embedded && r.won) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded && r.won;
  $('nextBtn').hidden = embedded || !r.won || level >= G.LEVELS.length - 1;
  endAt = performance.now() + (r.won ? 3600 : 1200);
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase === 'play' && $('intro').hidden && $('end').hidden;
let keyTurn = 0;                 // -1 / +1 while an arrow key is held
function fire() { if (playing() && G.shoot(round)) flush(); }
function swapBubbles() { if (playing() && G.swap(round)) flush(); }
function aimAtScreen(px, py) {
  if (!playing()) return;
  const p = scene.toBoard(px, py);
  G.aimAt(round, p.x, p.y);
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
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keyTurn = 1;
  else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keyTurn = -1;
  else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { if (!e.repeat) fire(); }
  else if (e.key === 'x' || e.key === 'X' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { if (!e.repeat) swapBubbles(); }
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
  if (['ArrowLeft', 'a', 'A', 'ArrowRight', 'd', 'D'].includes(e.key)) keyTurn = 0;
});

// Mouse: aim follows it, a click shoots, a right click swaps. Touch: drag to aim, let go to shoot.
let touchAim = null;
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' || touchAim === e.pointerId) aimAtScreen(e.clientX, e.clientY);
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') {
    document.body.classList.add('touch');
    touchAim = e.pointerId;
    aimAtScreen(e.clientX, e.clientY);
    return;
  }
  if (e.button === 2) swapBubbles();
  else if (e.button === 0) { aimAtScreen(e.clientX, e.clientY); fire(); }
});
canvas.addEventListener('pointerup', (e) => {
  if (touchAim !== e.pointerId) return;
  touchAim = null;
  aimAtScreen(e.clientX, e.clientY);
  fire();
});
canvas.addEventListener('pointercancel', () => { touchAim = null; });
$('swapBtn').onclick = () => { swapBubbles(); $('swapBtn').blur(); };

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible';
  if (running && round.phase !== 'done') {
    if (demo) G.autoplay(round);
    if (keyTurn && !paused && round.phase === 'play') round.aim = G.clampAim(round.aim + keyTurn * dt * 1.4);
    G.step(round, dt);
    flush();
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
if (params.has('play') && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  if (document.hidden && round.phase !== 'done' && !paused) { paused = true; status('Paused. Press Space to go on', 0); }
});

// For screenshots and trying things out.
window.soda = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
