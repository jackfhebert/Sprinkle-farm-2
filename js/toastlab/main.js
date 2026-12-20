// Toasty Space prototype page: loop, input, sound and HUD. The rocket
// turns to the pointer and floats after it; click (or Space) to puff, and
// hold to keep puffing. Arrow keys / WASD steer too. P pauses, R starts
// again, Esc shows the levels.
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
// Embedded in the farm (the Marshmallow Meteors open us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'toast-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-toast-lab';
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
const SOUND_KEY = 'sprinkle-toast-lab-sound';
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
  plain: 'Point to fly, click to puff!',
  comets: 'A dashed line? A comet is coming: get out of its way!',
  mug: 'Keep away from the mug! Your flames curve round it.',
  twin: 'The mint rocket copies you, the other way round.',
  recoil: 'Puff the other way to whoosh along!',
  meteor: 'Point to float. Dodge the flames!',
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
  $('hint').textContent = HINTS[['meteor', 'recoil', 'twin', 'mug', 'comets'].find((k) => L[k]) ?? 'plain'];
  firing = false;
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  status(L.say, 3600);
  hud();
}

const BLURBS = ['Two big ones.', 'They split!', 'Speedy ones.', 'Two waves.', 'Tiny swarm!', 'Two puffs each.', 'Dodge comets!', 'Breezy space.', 'A big shower.', 'The whole bag!', 'A cocoa mug!', 'They stick!', 'Twin rockets.', 'No engines!', 'You\'re the meteor!'];
function showLevels() {
  paused = true;
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep flying' : `Blast off! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep flying';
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
  if ($('startBtn').textContent === 'Keep flying') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Toasty Space over ${island} island!`;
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
  $('leftNum').textContent = String(L.meteor ? s.got : s.smores);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${L.name}`;
  const what = L.meteor ? `${s.got} of ${G.PIECES} bits` : L.waves.length > 1 ? `Wave ${Math.max(1, s.wave)} of ${L.waves.length}` : 'Toast them all!';
  const bump = s.bumps ? plural(s.bumps, 'bump', 'bumps') : '';
  $('sub').textContent = [what, bump].filter(Boolean).join(' · ');
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'puff') sound.play('pew');
  if (e.type === 'split') sound.play('pop');
  if (e.type === 'warm') sound.play('tick');
  if (e.type === 'smore') sound.play('harvest');
  if (e.type === 'grab') sound.play('harvest');
  if (e.type === 'dunk') sound.play('splash');
  if (e.type === 'clump') sound.play('crunch');
  if (e.type === 'campPuff') sound.play('blast');
  if (e.type === 'bump') {
    sound.play(e.what === 'mug' ? 'splash' : 'yip');
    const tip = { meteor: e.twin ? 'The mint rocket got bumped! Watch both.' : 'Sticky! Puff them before they bump you.', comet: 'Comets whizz along the dashed line: move away!', mug: 'Splash! Keep away from the mug.', flame: 'Toasty! Float out of the way of the flames.' }[e.what];
    status(tip, 1600);
  }
  if (e.type === 'cometSoon') { sound.play('whistle'); status('A comet is coming!', 1200); }
  if (e.type === 'wave' && e.wave > 1) status(`Here comes wave ${e.wave}!`, 1200);
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, bumps: r.bumps, level };
  firing = false;
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('golden'), 500);
  setTimeout(() => sound.play('fanfare'), 1500);
  const L = round.level;
  $('endTitle').textContent = L.meteor ? (r.stars === 3 ? 'S\'mores for all! Perfect!' : 'S\'mores for all!') : r.stars === 3 ? 'All toasted! Perfect!' : 'All toasted!';
  let line = L.meteor ? `You grabbed all ${G.PIECES} bits and made s'mores!` : `You toasted every meteor and made ${plural(r.smores, 's\'more', 's\'mores')}!`;
  line += r.bumps ? ` ${plural(r.bumps, 'bump', 'bumps')}: fewer, more stars.` : ' Not one bump!';
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
// Hold to keep puffing (mouse button or Space).
let firing = false;
const keys = new Set();
function steer() {
  const dx = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
  const dy = (keys.has('ArrowDown') || keys.has('s') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('w') ? 1 : 0);
  G.setMove(round, dx, dy);
  // steering by keys: the rocket faces where it goes
  if (dx || dy) G.setAim(round, null);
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
  if (e.key === ' ') firing = true;
  else if (STEER.has(k)) { keys.add(k); steer(); }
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
  if (e.key === ' ') firing = false;
  if (STEER.has(k)) { keys.delete(k); steer(); }
});
window.addEventListener('blur', () => { firing = false; keys.clear(); steer(); });

const aimAt = (e) => {
  if (keys.size) return;
  const p = scene.toWorld(e.clientX, e.clientY);
  G.setAim(round, p.x, p.y);
};
canvas.addEventListener('pointermove', aimAt);
canvas.addEventListener('pointerdown', (e) => { aimAt(e); firing = true; canvas.setPointerCapture?.(e.pointerId); });
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { firing = false; });

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) G.autoplay(round, dt);
    else if (firing && playing()) G.fire(round);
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
window.toast = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round, 1 / 60); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
