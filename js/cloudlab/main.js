// Cloud Hop prototype page: loop, input, sound and HUD. The bear bounces by
// itself; move the mouse (or the arrow keys) to steer it. On Sideways Sky
// the up and down keys steer; on You're the Cloud you move the cloud.
// P pauses, R starts again, Esc shows the levels.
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
// Embedded in the farm (the Sky Whale opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'cloud-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-cloud-lab';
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
const SOUND_KEY = 'sprinkle-cloud-lab-sound';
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

const HINTS = {
  plain: 'Move the mouse to steer the bear!',
  pop: 'Pink puffs pop, but they grow back.',
  rain: 'Grey rain clouds: you fall through!',
  flip: 'Upside down! Bounce down to the whale.',
  peek: 'Clouds pop up when you get close.',
  side: 'Sideways! Move the mouse up and down.',
  spouts: 'Land as a baby whale spouts!',
  you: 'Move your cloud under the bear!',
  tag: 'Tag the whale! It floats off higher.',
  round: 'Point where you want the bear to go.',
  bubble: 'Steer into a bubble to float up!',
  bow: 'Land on a rainbow to ride it up!',
  grav: 'Big slow moon bounces!',
  turn: 'Only land on the bright ones!',
  bird: 'You can bounce on the birds!',
  shrink: 'Three bounces and it\'s gone!',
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
  $('intro').hidden = true;
  $('end').hidden = true;
  const L = round.level;
  $('hint').textContent = HINTS[['you', 'tag', 'round', 'bubble', 'bow', 'grav', 'turn', 'bird', 'shrink', 'spouts', 'side', 'peek', 'flip', 'rain', 'pop'].find((k) => L[k]) ?? 'plain'];
  keys.clear();
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  status(L.say, 3600);
  hud();
}

const BLURBS = ['Your first hops.', 'Higher!', 'Wobbly clouds.', 'Puffs pop!', 'Springy!', 'Windy.', 'Little clouds.', 'Rain clouds.', 'All sorts!', 'Way up high!', 'Down we go!', 'Peekaboo!', 'Sideways!', 'Whale spouts!', 'You\'re the cloud!',
  'Float up in bubbles.', 'Big slow bounces.', 'Up and down.', 'Feathery!', 'Blue, pink, blue, pink.', 'Slide up a rainbow.', 'Smaller and smaller.', 'To and fro.', 'Catch that whale!', 'A tiny planet.', 'And a bit of rain.', 'Down, slowly.', 'Round the rainbows.', 'Which way is up?', 'Everyone\'s here!'];
function showLevels() {
  paused = true;
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep hopping' : `Hop! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep hopping';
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
  if ($('startBtn').textContent === 'Keep hopping') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Cloud Hop over ${island} island!`;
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
  const L = s.level;
  $('leftNum').textContent = String(s.got);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${L.name}`;
  const what = L.flip ? 'Down to the whale!' : 'Up to the whale!';
  const falls = s.falls ? plural(s.falls, 'fall', 'falls') : '';
  $('sub').textContent = [what, falls].filter(Boolean).join(' · ');
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'bounce') sound.play('step');
  if (e.type === 'spring') sound.play('unlock');
  if (e.type === 'spout') sound.play('splash');
  if (e.type === 'pop') sound.play('pop');
  if (e.type === 'grab') sound.play('harvest');
  if (e.type === 'splash') sound.play('rustle');
  if (e.type === 'bubble' || e.type === 'bow') sound.play('unlock');
  if (e.type === 'tag') { sound.play('giggle'); status(e.left ? 'Tag! It floated off higher!' : 'Tag! One more climb!', 2200); }
  if (e.type === 'fall') { sound.play('whistle'); status('Whoops! Hop back up.', 1400); }
  if (e.type === 'top') { sound.play('giggle'); status('Pat pat! The whale is happy!', 1800); }
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, misses: r.falls, level };
  keys.clear();
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('golden'), 500);
  setTimeout(() => sound.play('fanfare'), 1500);
  $('endTitle').textContent = r.stars === 3 ? 'You reached the whale! Perfect!' : 'You reached the whale!';
  let line = `The Sky Whale got a pat on the nose${r.got ? `, and you grabbed ${plural(r.got, 'crop', 'crops')}` : ''}!`;
  line += r.falls ? ` ${plural(r.falls, 'fall', 'falls')}: fewer, more stars.` : ' Not one fall!';
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
// Steer with the pointer, or the arrow keys.
const keys = new Set();
function steer() {
  const side = round.level.side;
  const plus = keys.has(side ? 'ArrowDown' : 'ArrowRight') || keys.has(side ? 's' : 'd');
  const minus = keys.has(side ? 'ArrowUp' : 'ArrowLeft') || keys.has(side ? 'w' : 'a');
  G.setMove(round, (plus ? 1 : 0) - (minus ? 1 : 0));
}
const STEER = new Set(['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd']);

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
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (STEER.has(k)) { keys.add(k); steer(); }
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
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (STEER.has(k)) { keys.delete(k); steer(); }
});
window.addEventListener('blur', () => { keys.clear(); steer(); });

const aimAt = (e) => { if (keys.size || demo) return; const p = scene.toWorld(e.clientX, e.clientY); G.setAim(round, p.x); };
canvas.addEventListener('pointermove', aimAt);
canvas.addEventListener('pointerdown', aimAt);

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
window.cloud = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round, 1 / 60); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
