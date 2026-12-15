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
// Recorded sounds for rainy nights (free to use: see sounds/CREDITS.md).
sound.useRecorded({
  rain: { urls: ['sounds/rain-loop.mp3', 'sounds/rain-light.mp3'], vol: 0.4 },
  thunder: { urls: ['sounds/thunder-1.mp3', 'sounds/thunder-2.mp3', 'sounds/thunder-3.mp3'], vol: 0.6 },
  wind: { urls: ['sounds/wind-1.mp3', 'sounds/wind-2.mp3'], vol: 0.45 },
});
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

const SOUND_FOR = { critter: 'pop', light: 'tick', empty: 'rustle', surprise: 'giggle', arrive: 'sneak', torch: 'whistle', flee: 'pop', start: 'unlock', end: 'fanfare', gust: 'wind', thunder: 'thunder' };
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
  $('introLine').textContent = "Let's explore the big farm tonight! Where paths meet, you pick which way to go.";
  // The tips for the big farm: picking a way, and the map.
  const tips = document.querySelectorAll('#intro li');
  if (tips[3]) tips[3].textContent = 'Where paths meet, tap an arrow to pick a way.';
  const li = document.createElement('li');
  li.style.setProperty('--dot', '#7cc6ff');
  li.textContent = 'The map shows where you are, and ripples where a noise is.';
  tips[3]?.after(li);
  const look = document.createElement('li');
  look.textContent = 'Drag to look round.';
  li.after(look);
  $('mapBox').hidden = false;
}
function roundOptions() {
  const before = embedded ? (params.has('first') ? 0 : params.has('easy') ? 1 : 3) : nightsPlayed();
  const n = before + nightsHere;
  // ?weather=fog|rain|clear picks the weather (for testing); otherwise it's random.
  const w = params.get('weather');
  return { sacks: embedded && params.has('sacks') ? sacks : null, firstNight: n === 0 && level === 1, easy: n < 3, level, weather: R.WEATHER.includes(w) ? w : undefined };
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
  forks = 0;
  ripples.length = 0;
  nightsHere++;
  guiding = false;
  if (!embedded) countNight();
  playing = true;
  paused = false;
  endAt = 0;
  $('intro').hidden = true;
  $('end').hidden = true;
  hud();
  showHint(level === 2 ? `${R.WEATHER_SAY[round.weather]} ${HINT_START}` : HINT_START);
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
    showHint(level === 2 ? `He's hiding ${e.where}! Which way?` : `He's hiding ${e.where}! Tap there!`);
  }
  // The big farm: where paths meet, pick a way. The map ripples at noises.
  if (e.type === 'fork') {
    forks++;
    if (forks <= 3 && !guiding) showHint('Which way? Tap an arrow!');
  }
  if (e.type === 'way' && !guiding) hint(false);
  if (e.type === 'tell') {
    const p = round.spots[e.spot];
    ripples.push({ x: p.x, z: p.z, at: performance.now() });
  }
  if (e.type === 'arrive') {
    const b = round.burglars.find((x) => x.id === e.id);
    if (b) ripples.push({ x: b.x, z: b.z, at: performance.now() });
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

function tapAt(x, y) {
  if (!world || !playing || paused || round.phase !== 'play') return;
  const r = canvas.getBoundingClientRect();
  const hit = world.hitTest(round, x - r.left, y - r.top);
  if (!hit) return;
  if (hit.kind === 'burglar') R.tapBurglar(round, hit.id);
  else if (hit.kind === 'critter') R.tapCritter(round, hit.id);
  else R.tapSpot(round, hit.i);
  if (!guiding) hint(false);
}
// The little yard: a tap acts straight away. The big farm: a drag looks
// round (side to side), so a tap acts when the finger lifts without having
// dragged.
// (Little fingers wobble: a quick tap that slides a bit is still a tap.)
const DRAG_PX = 24, QUICK_MS = 300, QUICK_PX = 45;
let press = null;       // { id, x, y, lastX, at, dragging }
canvas.addEventListener('pointerdown', (e) => {
  if (level !== 2) { tapAt(e.clientX, e.clientY); return; }
  if (press) return;
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, at: performance.now(), dragging: false };
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!press || e.pointerId !== press.id) return;
  if (!press.dragging && Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_PX) {
    press.dragging = true;
    world?.lookHold(true);
  }
  if (press.dragging) world?.lookBy(e.clientX - press.lastX);
  press.lastX = e.clientX;
});
function release(e, tap) {
  if (!press || e.pointerId !== press.id) return;
  const quick = performance.now() - press.at < QUICK_MS && Math.hypot(e.clientX - press.x, e.clientY - press.y) < QUICK_PX;
  if (press.dragging) world?.lookHold(false);
  if (tap && (!press.dragging || quick)) tapAt(press.x, press.y);
  press = null;
}
canvas.addEventListener('pointerup', (e) => release(e, true));
canvas.addEventListener('pointercancel', (e) => release(e, false));
canvas.addEventListener('pointermove', (e) => {
  if (!world || e.pointerType !== 'mouse') return;
  const r = canvas.getBoundingClientRect();
  const hit = playing && !paused && round.phase === 'play' ? world.hitTest(round, e.clientX - r.left, e.clientY - r.top) : null;
  world.setHover(hit);
  canvas.style.cursor = hit ? 'pointer' : 'default';
});

// ---- The big farm: picking a way where paths meet, turning round, the map ----------------

let forks = 0;          // forks met this night (the hint shows for the first few)
const ripples = [];     // noises, for the map: { x, z, at }
let shownWays = '';     // which arrows are up (so they're only rebuilt when they change)
const ARROW = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4 34 20h-8v15h-12V20H6z"/></svg>';
const canPick = () => playing && !paused && round.phase === 'play';
function showWays() {
  const ways = level === 2 && canPick() ? R.forkWays(round) : [];
  const key = ways.map((w) => `${w.e}${w.guide ? '*' : ''}`).join();
  if (key === shownWays) return;
  shownWays = key;
  const box = $('ways');
  box.hidden = !ways.length;
  box.replaceChildren(...ways.map((w, k) => {
    // Round a point below the middle: straight on is up, left is left.
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `${w.back ? 'back' : ''} ${w.guide ? 'guide' : ''}`;
    b.innerHTML = ARROW;
    b.setAttribute('aria-label', w.back ? 'Go back' : Math.abs(w.turn) < 0.6 ? 'Go straight on' : w.turn < 0 ? 'Go left' : 'Go right');
    b.style.left = `${150 + Math.sin(w.turn) * 110}px`;
    b.style.top = `${w.back ? 205 : 125 - Math.cos(w.turn) * 85}px`;
    b.querySelector('svg').style.transform = `rotate(${(w.turn * 180) / Math.PI}deg)`;
    b.onclick = () => { R.chooseWay(round, k); sound.play('tick'); showWays(); };
    return b;
  }));
}
$('turnBtn').onclick = () => {
  $('turnBtn').blur();
  if (!canPick()) return;
  R.turnAround(round);
  sound.play('tick');
};
// Keyboard: arrows pick a way (up: straight on, left, right, down: back).
window.addEventListener('keydown', (e) => {
  if (level !== 2 || !canPick()) return;
  const ways = R.forkWays(round);
  const by = (f) => ways.reduce((a, w, k) => (a === null || f(w) < f(ways[a]) ? k : a), null);
  let k = null;
  if (e.key === 'ArrowUp') k = by((w) => (w.back ? 9 : Math.abs(w.turn)));
  else if (e.key === 'ArrowLeft') k = by((w) => (w.back ? 9 : w.turn));
  else if (e.key === 'ArrowRight') k = by((w) => (w.back ? 9 : -w.turn));
  else if (e.key === 'ArrowDown') { R.turnAround(round); e.preventDefault(); return; }
  if (k === null) return;
  if (!ways.length) return;
  e.preventDefault();
  R.chooseWay(round, k);
  showWays();
});

// The map: the farm's fence, where we are (an arrow), and a ripple where a
// noise came from. No paths on it: you still have to find the way.
const mapCtx = $('map').getContext('2d');
function drawMap(now) {
  if (level !== 2 || !mapCtx) return;
  const c = $('map');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = mapCtx;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const B = R.BIG_BOUNDS, pad = 8;
  const k = Math.min((w - pad * 2) / (B.x1 - B.x0), (h - pad * 2) / (B.z1 - B.z0));
  const ox = (w - (B.x1 - B.x0) * k) / 2, oz = (h - (B.z1 - B.z0) * k) / 2;
  const mx = (x) => ox + (x - B.x0) * k, mz = (z) => oz + (z - B.z0) * k;
  g.fillStyle = 'rgba(20,10,40,.72)';
  g.beginPath(); g.roundRect(0, 0, w, h, 16); g.fill();
  // The farm inside its fence.
  g.fillStyle = 'rgba(108,182,77,.35)';
  g.strokeStyle = 'rgba(255,243,214,.7)';
  g.lineWidth = 2;
  g.beginPath(); g.roundRect(mx(B.x0), mz(B.z0), (B.x1 - B.x0) * k, (B.z1 - B.z0) * k, 6); g.fill(); g.stroke();
  // Noises: a ripple or two spreading out, for a couple of seconds.
  for (let i = ripples.length - 1; i >= 0; i--) {
    const age = (now - ripples[i].at) / 1000;
    if (age > 2.4) { ripples.splice(i, 1); continue; }
    for (const lag of [0, 0.5]) {
      const a = age - lag;
      if (a < 0 || a > 1.6) continue;
      g.strokeStyle = `rgba(255,216,74,${(1 - a / 1.6).toFixed(2)})`;
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(mx(ripples[i].x), mz(ripples[i].z), 3 + a * 14, 0, Math.PI * 2); g.stroke();
    }
    g.fillStyle = '#ffd84a';
    g.beginPath(); g.arc(mx(ripples[i].x), mz(ripples[i].z), 2.5, 0, Math.PI * 2); g.fill();
  }
  // You are here.
  const me = R.walkerPos(round);
  g.save();
  g.translate(mx(me.x), mz(me.z));
  g.rotate(Math.atan2(me.tz, me.tx) + Math.PI / 2);
  g.fillStyle = '#ff9fd2';
  g.strokeStyle = '#fff';
  g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke();
  g.restore();
}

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
      showWays();
      drawMap(now);
    } catch (err) { oops(err); }
  }
  // Rain all night on a rainy night (a real recording, looped; it fades
  // out at dawn, on pause, or with the sound off).
  sound.loop('rain', playing && !paused && round.weather === 'rain' && round.phase === 'play');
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
