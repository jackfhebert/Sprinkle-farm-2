// Gum Roll prototype page: loop, input, sound and HUD.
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
// Embedded in the farm (play.html opens us in a frame when the Bubblegum
// Blob turns up): one level, then "Back to the farm" hands the result to
// the farm, which pays. Standalone, it's the free-play page.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'gum-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-gum-lab';
function loadProgress() {
  try { return { best: [], free: 0, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { return { best: [], free: 0 }; }
}
let progress = loadProgress();
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
const unlocked = (i) => i === 0 || (progress.best[i - 1] ?? 0) > 0 || params.has('all');

// ---- Sound -----------------------------------------------------------------------------------------

const sound = createSound();
const SOUND_KEY = 'sprinkle-gum-lab-sound';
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
const pad = () => ({ top: W < 560 ? 64 : 72, bottom: 10 });

// ---- The roll ---------------------------------------------------------------------------------------

const asLevel = (v) => (v === 'free' ? 'free' : Math.max(0, Math.min(G.LEVELS.length - 1, Number(v) || 0)));
let level = asLevel(params.get('level'));
let round = G.newRound(level);
let paused = true;
let endAt = 0;
let result = null;
let demo = params.has('demo');

function start(i = level) {
  level = i;
  round = G.newRound(level);
  scene.reset();
  paused = false;
  endAt = 0;
  result = null;
  held = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 5000);
  status(round.level.say, 3000);
  hud();
}

const BLURBS = ['Little sweets.', 'Cupcakes!', 'A candy town.', 'Candy trees.', 'Mountains!', 'The whole planet!', 'Star candy in space.', 'Rockets and comets!', 'Moons!', 'Suns and galaxies!', 'Melting in the sun!', 'Candy that runs away.', 'Only big things stick.', 'Put it all back.', 'Catch the gumdrop!',
  'Shells on the sand.', 'Crabs and starfish.', 'Fish and turtles.', 'Dolphins and boats!', 'Whales!',
  'Crumbs and buttons.', 'Toys!', 'Teddies and the cat.', 'Chairs and sofas.', 'The whole house!',
  'Candy comes to you.', 'So slippy!', 'Shh, sleepy candy.', 'One colour at a time.', 'Windy!',
  'A snowball!', 'Rainbow order.', 'Foggy!', 'Glowing candy at night.', 'A swirly storm.',
  'Only gumdrops.', 'Find the treasure!', 'Only big ones.', 'Only shadows.', 'Boing boing!',
  'Galaxies!', 'Star clouds.', 'Everything there is!', 'Shrink right down.', 'Tidy up the house.',
  'Drop candy, shrink down!', 'Cells that split.', 'Wiggly pond.', 'Catch the water bear!', 'Back to big!',
  'Melting at the beach!', 'Fish that swim away.', 'The farm!', 'Catch the tractor!', 'The whole farm!'];
const RUNNER = { gumdrop: 'gumdrop', tractor: 'tractor', waterbear: 'water bear' };
const COLOUR_NAMES = { [G.COLOURS]: ['red', 'yellow', 'blue', 'green'], [G.RAINBOW]: ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] };
const runnerName = () => RUNNER[round.runner?.kind] ?? 'gumdrop';
function showLevels() {
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = round.t > 0 && round.phase === 'run' ? 'Keep rolling' : `Let's roll! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !(round.t > 0 && round.phase === 'run');
  $('startBtn').textContent = 'Keep rolling';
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
  const e = document.createElement('button');
  e.className = 'lv endless';
  e.type = 'button';
  e.disabled = !unlocked(1);
  e.innerHTML = `<b>🌍 Free Roll</b><span>${e.disabled ? '🔒 Finish level 1' : 'Tiny to galaxy, no clock'}</span><div class="stars">${progress.free ? 'Rolled up a galaxy!' : '&nbsp;'}</div>`;
  e.onclick = () => start('free');
  $('levels').replaceChildren(...buttons, e);
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
$('startBtn').onclick = () => {
  if (round.t > 0 && round.phase === 'run') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, why: 'left', stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, why: 'left', stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Gum Roll on ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = () => start(level);
$('nextBtn').onclick = () => start(level === 'free' ? 'free' : level + 1);

// ---- HUD ----------------------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}
const clock = (secs) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;

function hud() {
  const s = round;
  $('sizeNum').textContent = G.sizeText(s.r);
  $('gotNum').textContent = s.level.count ? `${s.count}/${s.level.count}` : s.got;
  $('clockStat').hidden = s.free;
  $('clockNum').textContent = clock(s.t);
  $('lvlName').textContent = s.free ? 'Free Roll' : `${s.index + 1}. ${s.level.name}`;
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
  $('barGoal').textContent = s.level.goal >= G.GALAXY_GOAL ? '🌌' : s.level.goal === G.PLANET_GOAL ? '🌍' : '🏁';
  $('barGoal').title = `Grow to ${G.sizeText(s.level.goal)}`;
  if (s.level.unroll) { $('barGoal').textContent = '🧺'; $('barGoal').title = 'Put everything back'; }
  if (s.level.chase) { $('barGoal').textContent = '🍬'; $('barGoal').title = `Grow to ${G.sizeText(s.level.goal)}, then catch the ${runnerName()}`; }
  if (s.level.count) { $('barGoal').textContent = '🍬'; $('barGoal').title = `Roll up ${s.level.count}`; }
  if (s.level.treasure) { $('barGoal').textContent = '💰'; $('barGoal').title = 'Find all the treasure'; }
}

// ---- Events ----------------------------------------------------------------------------------------------------

let tipAt = 0;
function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'pick') sound.play(e.tier >= round.top - 1 ? 'pop' : 'tick');
  if (e.type === 'bump') {
    sound.play('crunch');
    const now = performance.now();
    if (now - tipAt > 4000) {
      tipAt = now;
      status(e.runner ? `Too big to catch! Grow to ${G.sizeText(e.need)} first` : `Too big! Grow to ${G.sizeText(e.need)} to roll that up`, 2200);
    }
  }
  if (e.type === 'grow') {
    sound.play('unlock');
    if (round.level.chase && round.runner && G.canTake(round.r, round.runner)) status(`Big enough! Catch the ${runnerName()}!`, 2600);
    else if (!round.level.flip) status(`You can roll up ${e.name} now!`, 2200);
  }
  if (e.type === 'putBack') {
    sound.play('pop');
    status(e.left ? `Put back! ${e.left} more to go` : 'All put back!', 1400);
  }
  if (e.type === 'colour') {
    const name = COLOUR_NAMES[round.level.colour ? G.COLOURS : G.RAINBOW][e.colour];
    if (round.level.colour) { sound.play('unlock'); status(`Now only ${name} sticks!`, 2400); } else status(`Next: ${name}!`, 1200);
  }
  if (e.type === 'treasure') {
    sound.play('unlock');
    if (e.left) status(`Treasure! ${e.left} more to find`, 1800);
  }
  if (e.type === 'split') sound.play('pop');
  if (e.type === 'planet' && e.on) {
    sound.play('fanfare');
    status('You rolled up the planet! Off into space!', 3500);
  } else if (e.type === 'goal' || e.type === 'planet' || e.type === 'galaxy') finish(e);
}

function finish(e) {
  const sum = G.summary(round);
  const planet = e.type === 'planet';
  const galaxy = e.type === 'galaxy';
  sound.play('fanfare');
  if (round.free) {
    progress.free = 1;
    saveProgress();
    result = { won: false, why: 'free', stars: 0, level };
    $('endTitle').textContent = 'You rolled up a galaxy!';
    $('endStars').innerHTML = '';
    $('endLine').textContent = `From a tiny gumball to ${sum.size} wide in ${clock(sum.secs)}, with ${sum.got} things stuck on!`;
    $('nextBtn').hidden = true;
  } else {
    result = { won: true, why: galaxy ? 'galaxy' : planet ? 'planet' : 'goal', stars: sum.stars, got: sum.got, level };
    if (!embedded) {
      progress.best[level] = Math.max(progress.best[level] ?? 0, sum.stars);
      saveProgress();
    }
    $('endTitle').textContent = galaxy ? 'You rolled up a galaxy!' : planet ? 'You rolled up the planet!' : e.caught ? `Caught the ${runnerName()}!` : e.unrolled ? 'All put back!' : e.treasure ? 'Found all the treasure!' : e.counted ? 'So many gumdrops!' : sum.stars === 3 ? 'Super sticky!' : 'So big!';
    $('endStars').innerHTML = `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>`;
    $('endLine').textContent = e.unrolled
      ? `Every candy back in its spot, in ${clock(sum.secs)}!${sum.stars < 3 ? ' Roll faster for more stars.' : ''}`
      : `${sum.size} wide in ${clock(sum.secs)}, with ${sum.got} things stuck on!${sum.stars < 3 ? ' Roll faster for more stars.' : ''}`;
    if (embedded) $('endLine').textContent += ' Your farm gets a reward!';
    $('againBtn').hidden = embedded;
    $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  }
  setAim(0, 0);
  endAt = performance.now() + (planet ? 3200 : galaxy ? 2200 : 1200);
}

// ---- Input ---------------------------------------------------------------------------------------------------------
// Hold a finger (or the mouse) on the screen: the ball rolls towards it,
// faster the further away it is. Or the arrow keys / WASD.

let held = null;      // { x, y } in px while a pointer is down
const keys = new Set();
function setAim(x, y) { G.setAim(round, x, y); }
function steer() {
  if (held) {
    const b = scene.ball;
    const dx = held.x - b.x, dy = held.y - b.y;
    const full = Math.max(60, Math.min(W, H) * 0.22);
    const d = Math.hypot(dx, dy);
    if (d < b.r * 0.6) setAim(0, 0);
    else setAim(dx / full, dy / full);
    return;
  }
  const kx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
  const ky = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
  if (kx || ky) setAim(kx * 10, ky * 10);
  else if (!demo) setAim(0, 0);
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  canvas.setPointerCapture?.(e.pointerId);
  held = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
canvas.addEventListener('pointermove', (e) => { if (held && e.pointerId === held.id) { held.x = e.clientX; held.y = e.clientY; } });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, (e) => { if (held && e.pointerId === held.id) held = null; });

const KEY = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
window.addEventListener('keydown', (e) => {
  if (!$('intro').hidden || !$('end').hidden) {
    if (e.key === 'Enter' && !$('end').hidden && !$('againBtn').hidden) $('againBtn').click();
    return;
  }
  if (KEY[e.key]) keys.add(KEY[e.key]);
  else if (e.key === 'Escape' || e.key === 'p') showLevels();
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => { if (KEY[e.key]) keys.delete(KEY[e.key]); });
window.addEventListener('blur', () => { keys.clear(); held = null; });

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible';
  if (running && round.phase === 'run') {
    if (demo) G.autoplay(round);
    else steer();
    G.step(round, dt);
    flush();
    if (now - hudAt > 100) { hudAt = now; hud(); }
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
document.addEventListener('visibilitychange', () => { last = performance.now(); keys.clear(); held = null; });

// For screenshots and trying things out.
window.gum = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead: run the robot player for `secs` without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase === 'run'; i++) { G.autoplay(round); G.step(round, 1 / 60); flush(); } hud(); },
  /** Grow the ball straight to radius r (mm), to look at a size. */
  grow(r) { round.r = r; round.top = G.topTier(r, round.world.realm); hud(); },
};
installTouchText();
