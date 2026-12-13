// Lights On! page: loop, input, sound and HUD (the rules are in round.js,
// the 3D farmyard in world.js).
import * as R from './round.js';
import { createSound } from '../game/sound.js';
import { APP_VERSION } from '../version.js';
import { CANDY } from '../art/palette.js';
import { shade } from '../art/kit.js';

const $ = (id) => document.getElementById(id);
const canvas = $('yard');
$('ver').textContent = `v${APP_VERSION}`;
for (const ev of ['contextmenu', 'dragstart']) {
  document.addEventListener(ev, (e) => { if (e.target?.tagName === 'CANVAS') e.preventDefault(); });
}

// Embedded in the farm game (play.html opens us in a frame when a burglar
// sneaks onto the farm): one night, then "Back to the farm" hands the
// result to the farm, which pays the reward.
const params = new URLSearchParams(location.search);
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(result) {
  window.parent.postMessage({ type: 'lightson-done', ...result }, location.origin);
}
if (embedded) {
  document.body.classList.add('embedded');
  $('again').hidden = true;
  $('toFarm').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => {
    e.preventDefault();
    backToFarm(round ? R.summary(round) : { caught: 0, total: 0 });
  };
}
$('noGlBack').onclick = () => (embedded ? backToFarm({ caught: 0, total: 0 }) : (location.href = 'play.html'));

// ---- Sound ---------------------------------------------------------------------------

const sound = createSound();
const SOUND_KEY = 'sprinkle-lights-on-sound';
sound.setEnabled(localStorage.getItem(SOUND_KEY) !== 'off');
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'click', 'keydown']) {
  window.addEventListener(ev, () => sound.unlock(), { capture: true, passive: true });
}
function showSound() {
  $('soundBtn').classList.toggle('off', !sound.enabled);
  $('soundBtn').setAttribute('aria-pressed', String(sound.enabled));
}
$('soundBtn').onclick = () => {
  sound.setEnabled(!sound.enabled);
  try { localStorage.setItem(SOUND_KEY, sound.enabled ? 'on' : 'off'); } catch { /* private mode */ }
  sound.unlock();
  setTimeout(() => sound.play('buy'), 80);
  showSound();
  $('soundBtn').blur();
};
showSound();

const SOUND_FOR = { critter: 'pop', light: 'tick', empty: 'rustle', surprise: 'giggle', arrive: 'sneak', torch: 'whistle', flee: 'pop', start: 'unlock', end: 'fanfare' };
const TELL_SOUND = { wobble: 'rustle', crunch: 'crunch', giggle: 'giggle' };

// ---- The 3D world (loaded after the page shows, so the panel comes up fast) -----------

let world = null;
let round = null;
let playing = false;
let paused = false;
let endAt = 0;
const sacks = embedded && params.has('sacks') ? Number(params.get('sacks')) : null;

// Gentle first nights: the farm says which night this is (first=1, easy=1);
// played on its own, the page counts nights in localStorage.
const NIGHTS_KEY = 'lightson-nights';
function nightsPlayed() {
  try { return Number(localStorage.getItem(NIGHTS_KEY)) || 0; } catch { return 0; }
}
function countNight() {
  try { localStorage.setItem(NIGHTS_KEY, String(nightsPlayed() + 1)); } catch { /* private mode: fine */ }
}
let nightsHere = 0; // nights started on this page (so "again" isn't another first night)
// Level 2, the big farm: opens once a night ends with every sack back. The
// farm says (level=2); played on its own, the page remembers.
const BIG_KEY = 'lightson-big';
function bigOpen() {
  try { return localStorage.getItem(BIG_KEY) === '1'; } catch { return false; }
}
const level = params.has('level') ? (params.get('level') === '2' ? 2 : 1) : embedded ? 1 : bigOpen() ? 2 : 1;
if (level === 2) {
  $('introTitle').textContent = 'The big farm!';
  $('introLine').textContent = "We're sneaking all round the big farm tonight. Watch out for burglars as we go!";
}
function roundOptions() {
  const before = embedded ? (params.has('first') ? 0 : params.has('easy') ? 1 : 3) : nightsPlayed();
  const n = before + nightsHere;
  return { sacks: embedded && params.has('sacks') ? sacks : null, firstNight: n === 0 && level === 1, easy: n < 3, level };
}

// If anything goes wrong, say so on screen (a phone has no console to look at).
let oopsShown = false;
function oops(err) {
  console.error(err);
  if (oopsShown) return;
  oopsShown = true;
  $('oops').textContent = `Oops, something went wrong: ${err?.message ?? err}`;
  $('oops').hidden = false;
}
window.addEventListener('error', (e) => oops(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => oops(e.reason));

let W = 0, H = 0;
function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  world?.resize(W, H, window.devicePixelRatio || 1);
}
window.addEventListener('resize', resize);


round = R.newRound(Math.random, roundOptions());
hud();
// ?debug: lets a test script reach the round (for checking the art).
if (params.has('debug')) window.__lightsOn = { R, get round() { return round; } };

function start() {
  round = R.newRound(Math.random, roundOptions());
  nightsHere++;
  guiding = false;
  if (!embedded) countNight();
  playing = true;
  paused = false;
  endAt = 0;
  $('intro').hidden = true;
  $('end').hidden = true;
  hud();
  showHint(HINT_START);
  const r = round;
  setTimeout(() => { if (round === r && !guiding) hint(false); }, 7000);
}
$('start').disabled = true;
$('start').textContent = 'Getting ready…';
$('start').onclick = () => {
  if (!world) return;
  if (playing && paused) { paused = false; $('intro').hidden = true; $('start').textContent = "Let's go!"; return; }
  start();
};
let bigNext = false; // "Play again" goes to the big farm (a fresh page, a new world)
$('again').onclick = () => {
  if (bigNext) { const u = new URL(location.href); u.searchParams.set('level', '2'); location.href = u.href; return; }
  start();
};
$('toFarm').onclick = () => backToFarm(R.summary(round));
$('helpBtn').onclick = () => {
  $('helpBtn').blur();
  if (!$('end').hidden || !playing) return;
  paused = true;
  $('start').textContent = 'Back to the night';
  $('intro').hidden = false;
};

const HINT_START = 'Tap a hiding spot to switch its lamp on!';
let guiding = false;
function hint(on) { $('hint').classList.toggle('fade', !on); }
function showHint(text) { $('hint').textContent = text; hint(true); }

function hud() {
  $('got').textContent = round.got;
  $('total').textContent = round.total;
  $('nightBar').style.transform = `scaleX(${R.nightLeft(round)})`;
}

function handle(e) {
  world?.onEvent(e, round);
  const name = e.type === 'tell' ? TELL_SOUND[e.kind] : SOUND_FOR[e.type];
  if (name) sound.play(name);
  if (e.type === 'guide') {
    guiding = true;
    showHint(`He's hiding ${e.where}! Tap there!`);
  }
  if (e.type === 'guideOff') { guiding = false; hint(false); }
  if (e.type === 'catch') {
    sound.play('blast');
    setTimeout(() => sound.play('golden'), 420);
    setTimeout(() => sound.play('giggle'), 700);
    hud();
  }
  if (e.type === 'end') {
    endAt = performance.now() + 1600;
    $('endGot').textContent = `${e.caught} of ${e.total}`;
    $('endTitle').textContent = e.caught === e.total ? 'All the candy is back!' : 'Good morning!';
    $('endLine').textContent = e.caught === e.total ? 'You caught every single burglar!'
      : e.caught ? 'The sun is up and the burglars ran home.' : 'Those burglars are sneaky! Look for wobbles and sprinkle trails.';
    // Every sack back on the little yard opens the big farm.
    if (level === 1 && e.total > 0 && e.caught >= e.total) {
      $('endLine').textContent = embedded ? 'You caught them all! Next time: the big farm!' : 'You caught them all! The big farm is open!';
      if (!embedded) {
        try { localStorage.setItem(BIG_KEY, '1'); } catch { /* private mode */ }
        bigNext = true;
      }
    }
  }
}

// ---- Input -------------------------------------------------------------------------

canvas.addEventListener('pointerdown', (e) => {
  if (!world || !playing || paused || round.phase !== 'play') return;
  const r = canvas.getBoundingClientRect();
  const hit = world.hitTest(round, e.clientX - r.left, e.clientY - r.top);
  if (!hit) return;
  if (hit.kind === 'burglar') R.tapBurglar(round, hit.id);
  else if (hit.kind === 'critter') R.tapCritter(round, hit.id);
  else R.tapSpot(round, hit.i);
  if (!guiding) hint(false);
});
canvas.addEventListener('pointermove', (e) => {
  if (!world || e.pointerType !== 'mouse') return;
  const r = canvas.getBoundingClientRect();
  const hit = playing && !paused && round.phase === 'play' ? world.hitTest(round, e.clientX - r.left, e.clientY - r.top) : null;
  world.setHover(hit);
  canvas.style.cursor = hit ? 'pointer' : 'default';
});

// ---- Loop ------------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing && !paused) {
    try {
      R.step(round, dt);
      for (const e of R.takeEvents(round)) handle(e);
      hud();
    } catch (err) { oops(err); }
  }
  if (world) {
    try {
      world.update(round, playing && !paused ? dt : 0, now);
      world.render();
    } catch (err) { oops(err); }
  }
  if (endAt && now >= endAt) {
    endAt = 0;
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// The little sack in the counter.
{
  const g = $('sackIcon').getContext('2d');
  if (g) {
    const cloth = CANDY.peanut;
    g.fillStyle = cloth;
    g.strokeStyle = shade(cloth, 0.45);
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(40, 50, 22, 20, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(30, 30); g.lineTo(50, 30); g.lineTo(46, 22); g.lineTo(34, 22); g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = CANDY.strawberry;
    g.fillRect(31, 29, 18, 5);
    for (const [x, y, c] of [[34, 18, CANDY.cherry], [42, 16, CANDY.sky], [48, 19, CANDY.lemon]]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.beginPath();
    g.ellipse(32, 44, 6, 4, -0.6, 0, Math.PI * 2);
    g.fill();
  }
}

// ---- Load the 3D world last, once every button already works -------------------------

try {
  const { createWorld } = await import('./world.js');
  world = createWorld(canvas, { level });
  resize();
} catch (err) {
  oops(err);
  $('intro').hidden = true;
  $('noGl').hidden = false;
}
$('loading').hidden = true;
$('start').disabled = false;
$('start').textContent = level === 2 ? "Let's walk!" : "Let's go!";
