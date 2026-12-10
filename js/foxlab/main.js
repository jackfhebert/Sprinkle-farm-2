// Fox Round-Up prototype page: loop, input, sound and HUD.
import * as R from './round.js';
import { createScene } from './scene.js';
import { createSound } from '../game/sound.js';
import { drawFox } from '../art/characters.js';
import { APP_VERSION } from '../version.js';

const $ = (id) => document.getElementById(id);
const canvas = $('field');
const ctx = canvas.getContext('2d');
const scene = createScene((w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
});
$('ver').textContent = `v${APP_VERSION}`;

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

let round = R.newRound();
let playing = false;   // false while the intro card is up
let endShownAt = 0;

function start() {
  round = R.newRound();
  scene.reset();
  playing = true;
  endShownAt = 0;
  $('intro').hidden = true;
  $('end').hidden = true;
  hint(true);
  setTimeout(() => hint(false), 7000);
  hud();
}
$('start').onclick = start;
hud();
$('again').onclick = start;
$('restartBtn').onclick = () => { start(); $('restartBtn').blur(); };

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
      : e.caught >= e.total / 2 ? 'What a round-up!' : 'Those foxes are sneaky! Try again?';
  }
}

// ---- Input -------------------------------------------------------------------------------

canvas.addEventListener('pointerdown', (e) => {
  if (!playing || round.phase !== 'play') return;
  const r = canvas.getBoundingClientRect();
  const hit = scene.hitTest(round, W, H, e.clientX - r.left, e.clientY - r.top);
  if (!hit) return;
  if (hit.kind === 'fox') R.tapFox(round, hit.id);
  else if (hit.kind === 'clump') R.tapClump(round, hit.i);
  else R.tapGround(round, hit.x, hit.z);
  hint(false);
});

// Desktop: show what a click would pick (glow under it, hand cursor).
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const r = canvas.getBoundingClientRect();
  const hit = playing && round.phase === 'play' ? scene.hitTest(round, W, H, e.clientX - r.left, e.clientY - r.top) : null;
  scene.hover = hit && hit.kind !== 'ground' ? hit : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => { scene.hover = null; });

// ---- Loop ------------------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing) {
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
