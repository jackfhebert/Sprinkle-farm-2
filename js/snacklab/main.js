// Snack Toss prototype page: loop, input, sound and HUD. Press anywhere,
// pull back and let go to throw the picked snack; click a snack on the
// cloth (or 1 2 3) to pick it. Snack Rain: the monster follows the
// pointer. Bubble Burps: click a bubble to pop it. You're the Snack: click
// (or Space) in the air to wiggle. P pauses, R starts again, Esc shows the
// levels.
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
// Embedded in the farm (the Gummy Monster opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'snack-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-snack-lab';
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
const SOUND_KEY = 'sprinkle-snack-lab-sound';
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
  plain: 'Pull back and let go!',
  crave: 'Throw what\'s in its thought bubble!',
  picky: 'Only what it wants: no sour ones!',
  wind: 'The flag shows the wind.',
  flip: 'Upside down! Pull up to throw down.',
  rain: 'Move the monster under the sweet ones!',
  bubbles: 'Click a bubble to pop it!',
  snack: 'Click in the air to wiggle!',
  bouncy: 'Bounce it off the floor and walls!',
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
  $('hint').textContent = HINTS[['rain', 'bubbles', 'snack', 'flip', 'bouncy', 'picky', 'wind', 'crave'].find((k) => L[k]) ?? 'plain'];
  drag = null;
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  status(L.say, 3600);
  hud();
}

const BLURBS = ['Your first throw.', 'Lots of snacks.', 'It hops!', 'What it wants.', 'A long throw.', 'Over the wall.', 'A picky eater.', 'Windy!', 'Two monsters!', 'A big dinner.', 'Upside down!', 'Snacks from the sky!', 'Burp bubbles!', 'You\'re the snack!', 'Everything bounces!'];
function showLevels() {
  paused = true;
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep going' : `Let's eat! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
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
  if (island) document.title = `Snack Toss on ${island} island!`;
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
  $('leftNum').textContent = String(s.eaten);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${L.name}`;
  const what = L.rain ? 'Catch the sweet ones!' : s.monsters.length > 1 ? 'Fill both tummies!' : 'Fill its tummy!';
  const miss = s.misses ? plural(s.misses, 'miss', 'misses') : '';
  $('sub').textContent = [what, miss].filter(Boolean).join(' · ');
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

const TIPS = {
  yuck: 'Yuck! It doesn\'t like sour things.',
  nope: 'Not that one! Look in its thought bubble.',
};
function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'throw') sound.play('rustle');
  if (e.type === 'pick') sound.play('tick');
  if (e.type === 'eat') sound.play(e.craved ? 'harvest' : 'crunch');
  if (e.type === 'hot' || e.type === 'burp' || e.type === 'pop') sound.play('pop');
  if (e.type === 'giggle') sound.play('giggle');
  if (e.type === 'wiggle') sound.play('yip');
  if (e.type === 'full') sound.play('golden');
  if (e.type === 'yuck' || e.type === 'nope') { sound.play('sneak'); status(TIPS[e.type], 1800); }
  if (e.type === 'miss' && e.counts) sound.play('step');
  if (e.type === 'trap') status('In a bubble! Click it to pop it.', 1600);
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, misses: r.misses, level };
  drag = null;
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('golden'), 500);
  setTimeout(() => sound.play('fanfare'), 1500);
  const two = round.monsters.length > 1;
  $('endTitle').textContent = r.stars === 3 ? 'So full! Perfect!' : 'So full!';
  let line = `${two ? 'Both tummies are' : 'Its tummy is'} full of ${plural(round.eaten, 'snack', 'snacks')}. Night night!`;
  line += r.misses ? ` ${plural(r.misses, 'miss', 'misses')}: fewer, more stars.` : ' Not one miss!';
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
// Press, pull back, let go.
let drag = null;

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
  if (['1', '2', '3'].includes(e.key)) { if (playing()) G.pickSlot(round, Number(e.key) - 1); flush(); }
  else if (e.key === ' ') { if (playing()) G.wiggle(round); flush(); }
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});

const at = (e) => scene.toWorld(e.clientX, e.clientY);
canvas.addEventListener('pointerdown', (e) => {
  if (!playing()) return;
  const p = at(e);
  const L = round.level;
  if (L.rain) { G.setAim(round, p.x); return; }
  const slot = G.slotAt(round, p.x, p.y);
  if (slot >= 0) { G.pickSlot(round, slot); flush(); return; }
  if (L.bubbles && G.popAt(round, p.x, p.y)) { flush(); return; }
  if (L.snack && G.wiggle(round)) { flush(); return; }
  drag = { x: p.x, y: p.y, id: e.pointerId };
  G.setPull(round, 0, 0);
  canvas.setPointerCapture?.(e.pointerId);
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', (e) => {
  const p = at(e);
  if (round.level.rain) { if (playing()) G.setAim(round, p.x); return; }
  if (drag) G.setPull(round, p.x - drag.x, p.y - drag.y);
});
function letGo(e, cancel) {
  if (!drag) return;
  const p = at(e);
  if (!cancel && playing()) G.throwFood(round, p.x - drag.x, p.y - drag.y);
  drag = null;
  G.setPull(round, null);
  canvas.style.cursor = '';
  flush();
}
canvas.addEventListener('pointerup', (e) => letGo(e, false));
canvas.addEventListener('pointercancel', (e) => letGo(e, true));
window.addEventListener('blur', () => { drag = null; G.setPull(round, null); });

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
window.snack = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round, 1 / 60); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
