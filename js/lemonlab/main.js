// Monster Lemonade prototype page: loop, input, sound and HUD. Tap a jar
// to scoop it into the cup, tap a monster to serve it next, then Serve!
// (or Tip out to start the cup again). Keys: 1-6 the jars, Space serves,
// Backspace tips out, ← → pick a monster, P pauses, Esc shows the levels.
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
// Embedded in the farm (the Lemonade Leak opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'lemon-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-lemon-lab';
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
const SOUND_KEY = 'sprinkle-lemon-lab-sound';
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
const pad = () => ({ top: W < 560 ? 96 : 84, bottom: W < 560 ? 84 : 90 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(B.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let tries = 0;
let round = B.newRound(level, 1);
let playing = false;
let paused = false;
let endAt = 0;
let result = null;
let demo = params.has('demo');

function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = B.newRound(level, tries + Math.floor(Math.random() * 1000));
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
    $('startBtn').textContent = going ? 'Keep playing' : `Let's play! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep playing';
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
  if ($('startBtn').textContent === 'Keep playing') { $('intro').hidden = true; paused = false; } else start(level);
};
const leave = () => backToFarm(result ?? { won: false, stars: 0, oops: round.oops, level });
$('toFarmBtn').onclick = leave;
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); leave(); };
  const island = params.get('island');
  if (island) document.title = `Monster Lemonade: lemonade is leaking on ${island} island!`;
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
  $('servedNum').textContent = `${s.served}/${s.total}`;
  const stars = s.phase === 'done' ? s.stars : B.starsFor(s.oops);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const left = s.total - s.served;
  $('sub').textContent = s.phase === 'done' ? 'Everyone is happy!' : `${left} thirsty ${left === 1 ? 'monster' : 'monsters'}` + (s.oops ? ` · ${s.oops} spat out` : '');
  const k = B.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
  const empty = !B.colourScoops(s.cup) && !s.cup.sugar && !s.cup.ice;
  $('serveBtn').disabled = !B.colourScoops(s.cup);
  $('tipBtn').disabled = empty;
  $('serveBtn').style.opacity = $('serveBtn').disabled ? 0.55 : 1;
  $('tipBtn').style.opacity = empty ? 0.55 : 1;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'scoop') sound.play('pop');
  if (e.type === 'full') { sound.play('tick'); status(e.what === 'sugar' || e.what === 'ice' ? 'That\'s plenty!' : 'The cup is full! Serve it or tip it out', 1600); }
  if (e.type === 'tip') sound.play('whistle');
  if (e.type === 'arrive') sound.play('tick');
  if (e.type === 'yum') { sound.play('crystal'); }
  if (e.type === 'oops') setTimeout(() => sound.play('sneak'), 300);
  if (e.type === 'done') finish(e);
  if (e.type !== 'swap') hud();
}
const flush = () => { for (const e of B.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: true, stars: r.stars, oops: r.oops, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('fanfare'), 300);
  $('endTitle').textContent = r.stars === 3 ? 'Every drink just right!' : 'Everyone is happy!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = `You served ${r.served} thirsty ${r.served === 1 ? 'monster' : 'monsters'}!`;
  if (r.oops) line += ` ${r.oops} spat out: fewer, more stars.`;
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= B.LEVELS.length - 1;
  endAt = performance.now() + 1500;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const canPlay = () => playing && !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
canvas.addEventListener('pointerdown', (e) => {
  if (!canPlay()) return;
  e.preventDefault();
  const h = scene.hit(round, e.clientX, e.clientY);
  if (h?.jar) B.add(round, h.jar);
  else if (h?.monster) B.choose(round, h.monster);
  flush();
});
$('serveBtn').onclick = () => { if (canPlay()) { B.serve(round); flush(); } $('serveBtn').blur(); };
$('tipBtn').onclick = () => { if (canPlay()) { B.tip(round); flush(); } $('tipBtn').blur(); };

function pickNext(d) {
  const q = round.queue.filter((m) => m.mood !== 'happy');
  if (!q.length) return;
  const cur = B.current(round);
  const i = Math.max(0, q.indexOf(cur));
  B.choose(round, q[(i + d + q.length) % q.length].id);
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
    }
    return;
  }
  const n = Number(e.key);
  if (n >= 1 && n <= 6) { const j = B.jars(round)[n - 1]; if (j && canPlay()) B.add(round, j); }
  else if (e.key === ' ' || e.key === 'Enter') { if (canPlay()) B.serve(round); }
  else if (e.key === 'Backspace' || e.key === 'Delete') { if (canPlay()) B.tip(round); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (canPlay()) pickNext(e.key === 'ArrowLeft' ? -1 : 1); }
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  flush();
  e.preventDefault();
});

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const running = playing && !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) B.autoplay(round);
    B.step(round, dt);
    flush();
    if (now - hudAt > 150) { hudAt = now; hud(); }
  }
  scene.update(running || round.phase === 'done' ? dt : 0);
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
if ((params.has('play') || demo) && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  if (document.hidden && playing && round.phase !== 'done' && !paused) { paused = true; status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.lemon = {
  B, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { B.autoplay(round); B.step(round, 1 / 60); flush(); } hud(); },
  /** Make the drink the current monster wants, without serving it. */
  mix() { const m = B.current(round); if (!m) return; B.tip(round); const w = B.wantOf(m); for (const k of B.ALL) for (let i = 0; i < (w[k] || 0); i++) B.add(round, k); flush(); },
};
installTouchText();
