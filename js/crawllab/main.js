// Caterpillar Crawl prototype page: loop, input, sound and HUD.
// Arrow keys or WASD steer (desktop first); on a touch screen, swipe or
// use the arrow pad. Space pauses, R starts the level again, Esc shows the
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
// Embedded in the farm (the Hungry Caterpillars disaster opens us in a
// frame): one level, then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'crawl-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-crawl-lab';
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
const SOUND_KEY = 'sprinkle-crawl-lab-sound';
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
  $('hint').textContent = touchy() ? 'Swipe or tap an arrow to go!' : 'Press an arrow key to go!';
  $('hint').classList.remove('fade');
  status(round.level.say, 3000);
  hud();
}

const BLURBS = ['Lots of leaves.', 'Rocks!', 'Hedges.', 'Round and round.', 'Two leaves at once.', 'Tunnels!', 'Ladybugs!', 'A hedge maze.', 'Faster!', 'Everything!', 'Your old path follows you.', 'Twisted sides.', 'Leaves grow behind you.', 'A mirror twin.', 'Wings!'];
function showLevels() {
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    const going = round.phase === 'run' || round.phase === 'ouch' || (round.phase === 'ready' && round.t > 0);
    $('startBtn').textContent = going ? 'Keep crawling' : `Let's crawl! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  const going = round.phase !== 'done' && round.t > 0;
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep crawling';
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
  if ($('startBtn').textContent === 'Keep crawling') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Caterpillar Crawl on ${island} island!`;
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
  $('leafNum').textContent = `${s.eaten}/${s.level.goal}`;
  $('hearts').innerHTML = '❤️'.repeat(Math.max(0, s.lives)) + `<i>${'❤️'.repeat(G.LIVES - Math.max(0, s.lives))}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const k = Math.min(1, s.eaten / s.level.goal);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'go') $('hint').classList.add('fade');
  if (e.type === 'leaf') {
    sound.play('pop');
    const left = round.level.goal - e.eaten;
    if (left === 3) status('3 more leaves!', 1500);
  }
  if (e.type === 'tunnel') sound.play('plant');
  if (e.type === 'twist') { sound.play('whistle'); if (e.under) status('Upside down!', 1200); }
  if (e.type === 'seed') sound.play('plant');
  if (e.type === 'sprout') sound.play('ready');
  if (e.type === 'cocoon') { sound.play('rustle'); status('Wrap up snug…', 1800); }
  if (e.type === 'hatch') { sound.play('unlock'); status('Wings! Fly over the hedges!', 2500); }
  if (e.type === 'wind') { sound.play('wind'); status(`The wind blows ${e.dir}!`, 1800); }
  if (e.type === 'stop') {
    sound.play('tick');
    if (e.stuck) status('Stuck! Press the other way to turn round', 2500);
  }
  if (e.type === 'ouch') {
    sound.play('crunch');
    if (e.lives > 0) {
      const what = { bug: 'Bonk! A ladybug.', ghost: 'Bump! Your old self.' }[e.why] ?? 'Oops, your tail!';
      status(`${what} ${e.lives} ${e.lives === 1 ? 'life' : 'lives'} left`, 2500);
      setTimeout(() => {
        if (round.phase === 'ready') {
          $('hint').textContent = touchy() ? 'Swipe to go again!' : 'Press an arrow key to go again!';
          $('hint').classList.remove('fade');
        }
      }, G.OUCH_SECS * 1000 + 50);
    }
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
  $('endTitle').textContent = r.won ? (r.stars === 3 ? 'A beautiful butterfly!' : 'A butterfly!') : 'Out of lives!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = r.won ? `It ate ${r.eaten} leaves and turned into a butterfly!` : `It ate ${r.eaten} of ${r.goal} leaves. Watch out for that tail, and try again!`;
  if (r.won && r.stars < 3) line += ' Keep all 3 lives for 3 stars.';
  if (embedded && r.won) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded && r.won;
  $('nextBtn').hidden = embedded || !r.won || level >= G.LEVELS.length - 1;
  endAt = performance.now() + (r.won ? 3600 : 1200);
}

// ---- Input ---------------------------------------------------------------------------------------------------------

function steer(d) {
  if (paused || demo) return;
  G.setDir(round, d);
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
  else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press Space to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});

// Touch: swipe anywhere, or tap on a side of the caterpillar's head.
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
  // A long swipe can turn again: start over from here.
  swipe = { x: e.clientX, y: e.clientY, id: e.pointerId, done: false };
  swipe.moved = true;
});
canvas.addEventListener('pointerup', (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  if (!swipe.moved && e.pointerType !== 'mouse') {
    // A tap: go towards it, along whichever way is further.
    const { u, ox, oy } = scene.view;
    const h = round.body[0];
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
    if (demo) G.autoplay(round);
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
  if (document.hidden && round.phase === 'run') { paused = true; status('Paused. Press Space to go on', 0); }
});

// For screenshots and trying things out.
window.crawl = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
