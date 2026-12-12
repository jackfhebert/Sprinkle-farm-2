// Fox Round-Up prototype page: loop, input, sound and HUD.
import * as R from './round.js';
import { createScene } from './scene.js';
import { createSound } from '../game/sound.js';
import { drawFox } from '../art/characters.js';
import { APP_VERSION } from '../version.js';
import { PAGES, drawDemo } from './howto.js';
import { pickWeather, END_TITLE } from './weather.js';

const $ = (id) => document.getElementById(id);
const canvas = $('field');

// A two-finger click on a trackpad (or Ctrl-click, or a long press) would
// open the browser's "Save image as" menu over the game. The click itself
// still counts as a normal tap; only the menu (and dragging the picture
// away) is stopped.
for (const ev of ['contextmenu', 'dragstart']) {
  document.addEventListener(ev, (e) => { if (e.target?.tagName === 'CANVAS') e.preventDefault(); });
}
const ctx = canvas.getContext('2d');
const scene = createScene((w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
});
$('ver').textContent = `v${APP_VERSION}`;

// Embedded in the farm game (play.html opens us in a frame for a fox swarm):
// one round, then "Back to the farm" hands the result to the farm, which
// pays the reward. Standalone, it's the free-play prototype page.
const params = new URLSearchParams(location.search);
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(result) {
  window.parent.postMessage({ type: 'roundup-done', ...result }, location.origin);
}
if (embedded) {
  document.body.classList.add('embedded');
  $('restartBtn').hidden = true;
  $('again').hidden = true;
  $('toFarm').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => {
    e.preventDefault();
    // Leaving early still counts what you found so far.
    backToFarm(playing ? R.summary(round) : { caught: 0, total: 0, saved: 0 });
  };
  const island = params.get('island');
  if (island) document.title = `Fox swarm on ${island} island!`;
}

// ---- Sound -------------------------------------------------------------------------

const sound = createSound();
const SOUND_KEY = 'sprinkle-fox-lab-sound';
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
};
showSound();

const SOUND_FOR = {
  whistle: 'whistle', empty: 'rustle', rustle: 'rustle', munch: 'crunch', bolt: 'yip', escape: 'yip',
  show: 'yip', arrive: 'yip', start: 'unlock', end: 'fanfare',
  spray: 'rip', flop: 'giggle', tada: 'pop', ew: 'yip', sneakoff: 'sneak',
};

// ---- Size ---------------------------------------------------------------------------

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

// ---- The round ------------------------------------------------------------------------

// A farm's first Round-Up asks for fewer foxes (?foxes=6).
const roundOpts = embedded && params.has('foxes') ? { foxes: Number(params.get('foxes')) } : {};
// At night, skunks and opossums hide in the crops too. Don't catch them!
const optsFor = (weather) => ({ ...roundOpts, critters: weather === 'night' });
const HINT_DAY = 'Click a rustle to look · Click a fox you can see to whistle!';
const HINT_NIGHT = 'Skunks and opossums are out tonight. Look before you grab: only catch the foxes!';
let playing = false;   // false until the first round starts
let paused = false;    // true while How to play is open mid-round
let endShownAt = 0;

// Each round's weather: moonlit when it's dark outside (by your clock),
// otherwise usually golden hour and sometimes rain or snow. ?weather=rain|snow|night|golden
// picks one (for trying them out).
const newWeather = () => pickWeather(new Date(), Math.random, params.get('weather'));
scene.setWeather(newWeather());
let round = R.newRound(Math.random, optsFor(scene.weather));
let rounds = 0;

function start() {
  helpMode = false;
  paused = false;
  if (rounds++) scene.setWeather(newWeather()); // each new round, maybe new weather
  round = R.newRound(Math.random, optsFor(scene.weather));
  $('hint').textContent = scene.weather === 'night' ? HINT_NIGHT : HINT_DAY;
  $('endTitle').textContent = END_TITLE[scene.weather];
  scene.reset();
  playing = true;
  endShownAt = 0;
  $('intro').hidden = true;
  $('end').hidden = true;
  hint(true);
  setTimeout(() => hint(false), 7000);
  hud();
}
$('start').onclick = () => {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
  if (helpMode) closeHelp();
  else start();
};
hud();
$('again').onclick = start;
$('toFarm').onclick = () => backToFarm(R.summary(round));
$('restartBtn').onclick = () => { start(); $('restartBtn').blur(); };

// ---- How to play ---------------------------------------------------------------------
// Illustrated pages with little looping demos. The first visit walks through
// them all; later visits open on the last page with "Let's go!". The ? button
// reopens them mid-round (the round pauses).

const SEEN_KEY = 'sprinkle-fox-lab-howto-seen';
let page = 0;
let helpMode = false;  // opened from the ? button during a round
let demoTiles = [];    // { canvas, ctx, demo }

function seen() {
  try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}

function showPage(i) {
  page = Math.max(0, Math.min(PAGES.length - 1, i));
  const P = PAGES[page];
  $('howTitle').textContent = P.title;
  $('howText').textContent = P.text;
  const box = $('howTiles');
  box.className = `tiles ${P.tiles.length === 1 ? 'one' : P.tiles.length === 4 ? 'four' : 'two'}`;
  box.replaceChildren();
  demoTiles = P.tiles.map((tile) => {
    const el = document.createElement('div');
    el.className = 'tile';
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    el.append(c);
    if (tile.label) {
      const span = document.createElement('span');
      span.textContent = tile.label;
      el.append(span);
    }
    box.append(el);
    return { canvas: c, ctx: c.getContext('2d'), demo: tile.demo };
  });
  $('howDots').replaceChildren(...PAGES.map((_, j) => Object.assign(document.createElement('i'), { className: j === page ? 'on' : '' })));
  const last = page === PAGES.length - 1;
  $('howBack').disabled = page === 0;
  $('howNext').hidden = last;
  $('start').hidden = !last;
  $('start').textContent = helpMode ? 'Back to the round' : "Let's go!";
}
$('howBack').onclick = () => showPage(page - 1);
$('howNext').onclick = () => showPage(page + 1);

function openHelp() {
  if (!$('end').hidden) return;
  helpMode = playing;
  paused = playing;
  $('intro').hidden = false;
  showPage(0);
}
function closeHelp() {
  helpMode = false;
  paused = false;
  $('intro').hidden = true;
}
$('helpBtn').onclick = () => { openHelp(); $('helpBtn').blur(); };

window.addEventListener('keydown', (e) => {
  if ($('intro').hidden) return;
  if (e.key === 'ArrowRight' && page < PAGES.length - 1) showPage(page + 1);
  else if (e.key === 'ArrowLeft') showPage(page - 1);
  else if (e.key === 'Escape' && helpMode) closeHelp();
  else return;
  e.preventDefault();
});

function drawHowTo(now) {
  for (const d of demoTiles) {
    const w = d.canvas.clientWidth || 200, h = d.canvas.clientHeight || 150;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (d.canvas.width !== pw || d.canvas.height !== ph) { d.canvas.width = pw; d.canvas.height = ph; }
    if (!d.ctx) continue;
    d.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawDemo(d.ctx, d.demo, w, h, now / 1000);
  }
}

showPage(seen() ? PAGES.length - 1 : 0);

function hint(on) { $('hint').classList.toggle('fade', !on); }

function hud() {
  const sum = R.summary(round);
  $('found').textContent = sum.caught;
  $('total').textContent = sum.total;
}

function handle(e) {
  scene.onEvent(e, round, performance.now());
  const name = SOUND_FOR[e.type];
  if (name) sound.play(name);
  if (e.type === 'catch') {
    sound.play('golden');
    setTimeout(() => sound.play('giggle'), 380);
    hud();
  }
  if (e.type === 'arrive') hud();
  if (e.type === 'end') {
    endShownAt = performance.now() + 3200; // let the parade start first
    $('endFound').textContent = `${e.caught} of ${e.total}`;
    $('endSaved').textContent = `${e.saved}%`;
    $('endLine').textContent = e.caught === e.total ? 'You found every single fox!'
      : e.caught >= e.total / 2 ? 'What a round-up!' : embedded ? 'Those foxes are sneaky!' : 'Those foxes are sneaky! Try again?';
    const oops = [e.skunked ? `skunked ${e.skunked === 1 ? 'once' : `${e.skunked} times`}` : '', e.flopped ? `fooled by an opossum${e.flopped === 1 ? '' : ` ${e.flopped} times`}` : ''].filter(Boolean);
    if (oops.length) $('endLine').textContent += ` (You got ${oops.join(' and ')}. Pee-yoo!)`;
    else if (scene.weather === 'night') $('endLine').textContent += ' And not one skunk!';
  }
}

// ---- Input -------------------------------------------------------------------------------

canvas.addEventListener('pointerdown', (e) => {
  if (!playing || paused || round.phase !== 'play') return;
  const r = canvas.getBoundingClientRect();
  const hit = scene.hitTest(round, W, H, e.clientX - r.left, e.clientY - r.top);
  if (!hit) return;
  if (hit.kind === 'fox') R.tapFox(round, hit.id);
  else if (hit.kind === 'critter') R.tapCritter(round, hit.id);
  else if (hit.kind === 'clump') R.tapClump(round, hit.i);
  else R.tapGround(round, hit.x, hit.z);
  hint(false);
});

// Desktop: show what a click would pick (glow under it, hand cursor).
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const r = canvas.getBoundingClientRect();
  const hit = playing && !paused && round.phase === 'play' ? scene.hitTest(round, W, H, e.clientX - r.left, e.clientY - r.top) : null;
  scene.hover = hit && hit.kind !== 'ground' ? hit : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => { scene.hover = null; });

// ---- Loop ------------------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!$('intro').hidden) drawHowTo(now);
  if (playing && !paused) {
    R.step(round, dt);
    for (const e of R.takeEvents(round)) handle(e);
  }
  scene.update(round, dt, W, H);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now);
  if (endShownAt && now >= endShownAt) {
    endShownAt = 0;
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The little fox in the counter.
{
  const ic = $('foxIcon').getContext('2d');
  drawFox(ic, 46, 58, 1.35, 0.6, { dir: 1 });
}

// Pause the clock while the tab is hidden, so a round isn't lost in the background.
document.addEventListener('visibilitychange', () => { last = performance.now(); });
