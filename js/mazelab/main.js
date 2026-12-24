// Mouse Maze prototype page: loop, input, sound and HUD.
// Arrow keys or WASD steer the mouse (it keeps running until a wall, and
// turns at the next gap); on a touch screen, swipe, tap or use the arrow
// pad. P (or Space) pauses, R starts the level again, Esc shows the levels.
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
// Embedded in the farm (the Candy Mice disaster opens us in a
// frame): one level, then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'maze-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-maze-lab';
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
const SOUND_KEY = 'sprinkle-maze-lab-sound';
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
  spillSaid = false;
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
  const chase = G.isChase(round);
  $('hint').textContent = chase ? (touchy() ? 'Swipe to steer your kitten. Tap a kitten to swap!' : 'Arrow keys steer your kitten. Tab swaps kittens!') : touchy() ? 'Swipe to run!' : 'Press an arrow key to run!';
  $('foodWord').textContent = chase ? 'SAVED' : 'CRUMBS';
  $('foodStat').title = chase ? 'Crumbs saved from the mouse' : 'Crumbs left';
  $('lifeWord').textContent = chase ? 'CUDDLES' : 'LIVES';
  $('lifeStat').title = chase ? 'Cuddles to go' : 'Lives left';
  $('hint').classList.remove('fade');
  status(round.level.say, 3000);
  hud();
}

const BLURBS = ['One kitten.', 'Two kittens.', 'Mouse holes.', 'Three kittens.', 'One-way doors.', 'A big kitchen.', 'Lots of holes.', 'Four kittens!', 'Twisty!', 'Everything!', 'Jelly doors!', 'The cheese runs!', 'Messy kittens!', 'Slippery butter!', 'All wobbly!',
  'Now you\'re the kitten!', 'Two kittens to steer.', 'It hops through holes!', 'Three kittens!', 'One-way doors.', 'A big kitchen.', 'Lots of holes.', 'Four kittens!', 'Twisty, with cheese.', 'The big pantry.', 'Jelly doors!', 'Lots of cheese!', 'Crumb patrol.', 'Slippery butter!', 'Everything!'];
function showLevels() {
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    const going = round.phase !== 'done' && round.t > 0;
    $('startBtn').textContent = going ? 'Keep running' : `Let's run! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  const going = round.phase !== 'done' && round.t > 0;
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep running';
  const buttons = G.LEVELS.flatMap((L, i) => {
    const out = [];
    if (L.chase && !G.LEVELS[i - 1]?.chase) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Kitten Chase: now you\'re the kittens! 🐱<small>Steer a kitten, swap kittens, and catch the mouse for a cuddle</small>';
      out.push(h);
    }
    const b = document.createElement('button');
    b.className = 'lv';
    b.type = 'button';
    b.disabled = !unlocked(i);
    const best = progress.best[i] ?? 0;
    b.innerHTML = `<b>${i + 1}. ${L.name}</b><span>${b.disabled ? '🔒 Finish the one before' : BLURBS[i]}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
    b.onclick = () => start(i);
    out.push(b);
    return out;
  });
  $('levels').replaceChildren(...buttons);
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
$('startBtn').onclick = () => {
  if ($('startBtn').textContent === 'Keep running') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Mouse Maze on ${island} island!`;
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
  if (G.isChase(s)) {
    $('vegNum').textContent = `${Math.max(0, s.total - s.eaten)}`;
    const left = s.level.cuddles - s.cuddles;
    $('hearts').innerHTML = '🤗'.repeat(Math.max(0, left)) + `<i>${'🤗'.repeat(Math.max(0, s.cuddles))}</i>`;
    $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
    const k = Math.min(1, s.eaten / s.total);
    $('barFill').style.width = `${k * 100}%`;
    $('barBall').style.left = `${k * 100}%`;
    return;
  }
  $('vegNum').textContent = `${G.foodLeft(s)}`;
  $('hearts').innerHTML = '❤️'.repeat(Math.max(0, s.lives)) + `<i>${'❤️'.repeat(G.LIVES - Math.max(0, s.lives))}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const k = Math.min(1, s.eaten / s.total);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

let crumbN = 0;
let spillSaid = false;
function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'go') $('hint').classList.add('fade');
  if (e.type === 'crumb') { if (crumbN++ % 2 === 0) sound.play('tick'); if (e.left > 0 && e.left % 20 === 0) status(`${e.left} crumbs to go!`, 1500); if (e.left === 5) status('Five more crumbs!', 1500); }
  if (e.type === 'cheese') { sound.play('crystal'); status(G.isChase(round) ? 'The mouse got the cheese! Keep away while you\'re dizzy' : 'Cheese! The kittens are dizzy. Boop them!', 2200); }
  if (e.type === 'dizzyEnd') status('The kittens woke up!', 1500);
  if (e.type === 'hole') sound.play('pop');
  if (e.type === 'spill') { sound.play('tick'); if (!spillSaid) { spillSaid = true; status('Messy kitten! It dropped a crumb.', 1800); } }
  if (e.type === 'boop' && G.isChase(round)) { sound.play('whistle'); status(e.mine ? 'Boop! The cheesy mouse sent your kitten home. Tab to swap!' : 'Boop! A kitten went back to the basket', 1800); }
  else if (e.type === 'boop') { sound.play('whistle'); status(e.n > 1 ? `Boop! That's ${e.n}` : 'Boop! Back to the basket, kitty!', 1500); }
  if (e.type === 'ouch') {
    sound.play('giggle');
    if (e.lives > 0) status(`A kitten caught you for a cuddle! ${e.lives} ${e.lives === 1 ? 'try' : 'tries'} left`, 2600);
  }
  if (e.type === 'cuddle') { sound.play('giggle'); status(e.n >= e.of ? 'Got it! Cuddles all round!' : `Cuddle! ${e.of - e.n} more to go`, 1800); }
  if (e.type === 'refill') status('The mouse ate every crumb, so we baked more! Catch it!', 2400);
  if (e.type === 'pick') sound.play('tick');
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
  if (r.chase) {
    setTimeout(() => sound.play('golden'), 900);
    setTimeout(() => sound.play('fanfare'), 2100);
    $('endTitle').textContent = r.stars === 3 ? 'Super kittens!' : 'Got the mouse!';
    $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
    $('endLine').textContent = `${r.cuddles} cuddles! The mouse ate ${r.eaten} crumbs.${r.stars < 3 ? ' Catch it faster for 3 stars.' : ''}${embedded ? ' Your farm gets a reward!' : ''}`;
    $('againBtn').hidden = embedded;
    $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
    endAt = performance.now() + 3000;
    return;
  }
  $('endTitle').textContent = r.won ? (r.stars === 3 ? 'All crumbs! Perfect!' : 'All crumbs!') : 'Out of tries!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = r.won ? 'The mouse is full of crumbs, so it leaves our candy alone!' : `The mouse ate ${r.eaten} of ${r.total}. Try again!`;
  if (r.won && r.stars < 3) line += ' Keep all 3 tries for 3 stars.';
  if (embedded && r.won) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded && r.won;
  $('nextBtn').hidden = embedded || !r.won || level >= G.LEVELS.length - 1;
  endAt = performance.now() + (r.won ? 3600 : 1200);
}

// ---- Input ---------------------------------------------------------------------------------------------------------

function steer(d) {
  if (paused || demo) return;
  if (G.isChase(round)) G.steerKitten(round, d); else G.steer(round, d);
  flush();
}

const KEY = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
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
  if (KEY[e.key]) steer(KEY[e.key]);
  else if (G.isChase(round) && (e.key === 'Tab' || e.key === 'k' || e.key === 'K')) { G.pickKitten(round); flush(); }
  else if (G.isChase(round) && e.key >= '1' && e.key <= '9') { G.pickKitten(round, Number(e.key) - 1); flush(); }
  else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press Space to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});

// Touch: swipe anywhere, or tap on a side of the mouse.
let swipe = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') document.body.classList.add('touch');
  swipe = { x: e.clientX, y: e.clientY, id: e.pointerId, done: false };
});
canvas.addEventListener('pointermove', (e) => {
  if (!swipe || e.pointerId !== swipe.id || swipe.done) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  if (Math.hypot(dx, dy) < 24) return;
  steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  // One turn a swipe.
  swipe.done = true;
  swipe.moved = true;
});
canvas.addEventListener('pointerup', (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  if (!swipe.moved && !swipe.done && (e.pointerType !== 'mouse' || G.isChase(round))) {
    // A tap: go towards it, along whichever way is further.
    const { u, ox, oy } = scene.view;
    if (G.isChase(round)) {
      // Tap a kitten to steer it.
      const near = round.cats.find((c) => { const p = G.posOf(c); return Math.hypot(e.clientX - (ox + (p.x + 0.5) * u), e.clientY - (oy + (p.y + 0.5) * u)) < u * 0.8; });
      if (near) { G.pickKitten(round, near.i); flush(); swipe = null; return; }
    }
    if (e.pointerType === 'mouse') { swipe = null; return; } // (a click only picks a kitten)
    const h = G.posOf(G.isChase(round) ? round.cats[round.pick] : round.mouse);
    const dx = e.clientX - (ox + (h.x + 0.5) * u), dy = e.clientY - (oy + (h.y + 0.5) * u);
    if (Math.hypot(dx, dy) > u * 0.6) steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  }
  swipe = null;
});
for (const b of document.querySelectorAll('#pad button')) {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); document.body.classList.add('touch'); steer(b.dataset.d); });
}

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible';
  if (running && round.phase !== 'done') {
    if (demo) (G.isChase(round) ? G.autoKitten : G.autoplay)(round);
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
window.maze = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { (G.isChase(round) ? G.autoKitten : G.autoplay)(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
