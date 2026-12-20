// Achoo Flight prototype page: loop, input, sound and HUD. Desktop first:
// hold the mouse button (or Space, or Up) to flap, let go to glide; a right
// click (or X) sneezes when a pepper flower gave you one. Flap Time: hold
// to let time run, and the mouse (or Up/Down) says where to fly. You Are
// the Wind: click where to puff wind. On a touch screen, hold anywhere to
// flap and tap Achoo! to sneeze. P pauses, R starts again, Esc shows the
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
// Embedded in the farm (the Sneezy Sugar Dragon opens us in a frame): one
// level, then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'dragon-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-dragon-lab';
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
const SOUND_KEY = 'sprinkle-dragon-lab-sound';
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
const held = new Set();       // what's holding the flap: 'mouse', 'key', touch ids

const HINTS = {
  plain: 'Hold to flap up, let go to glide!',
  flapTime: 'Hold to make time go. Point where to fly!',
  wind: 'Click near the dragon to puff wind at it!',
};
function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = G.newRound(level, tries);
  scene.reset();
  held.clear();
  paused = false;
  endAt = 0;
  result = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  const L = round.level;
  $('hint').textContent = L.flapTime ? HINTS.flapTime : L.wind ? HINTS.wind : HINTS.plain;
  $('hint').classList.remove('fade');
  document.body.classList.toggle('wind', !!L.wind);
  status(L.say, 3600);
  hud();
}

const BLURBS = ['Learn to fly.', 'Lots of clouds.', 'A canyon.', 'Sneeze rocks!', 'Windy!', 'Gumdrop gates.', 'In the dark.', 'Boing!', 'Thunderclouds.', 'All the way!', 'Time stops!', 'Round and round.', 'You are the wind.', 'Two skies.', 'Inside a nose!'];
function showLevels() {
  paused = true;
  held.clear();
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep flying' : `Let's fly! (${round.level.name})`;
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
  if (island) document.title = `Achoo Flight on ${island} island!`;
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
  $('leftNum').textContent = String(s.sugar);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
  const L = s.level;
  if (s.phase === 'ready') $('sub').textContent = L.wind ? 'Click to puff!' : 'Hold to fly!';
  else if (L.planet) {
    const f = s.pickups.filter((p) => p.kind === 'flower');
    $('sub').textContent = `Flowers ${f.filter((p) => p.got).length} of ${f.length}`;
  } else if (L.sneeze) $('sub').textContent = s.reversed ? 'Blown back out!' : 'Into the nose...';
  else $('sub').textContent = s.bumps ? `${s.bumps} ${s.bumps === 1 ? 'bump' : 'bumps'}` : 'No bumps yet!';
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
  $('sneezeBtn').hidden = !(s.charges > 0 && s.phase !== 'done');
  $('sneezeBtn').textContent = s.charges > 1 ? `🌶️ Achoo! ×${s.charges}` : '🌶️ Achoo!';
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'go') $('hint').classList.add('fade');
  if (e.type === 'bump') { sound.play('boom'); status(['Oof!', 'Bonk!', 'Oops!'][round.bumps % 3], 900); }
  if (e.type === 'sugar') sound.play('pop');
  if (e.type === 'pepper') { sound.play('unlock'); status('A pepper flower! Right click (or X) to sneeze.', 2200); }
  if (e.type === 'sneeze') sound.play(e.auto ? 'whistle' : 'blast');
  if (e.type === 'smash') sound.play('crunch');
  if (e.type === 'boing') sound.play('yip');
  if (e.type === 'puff') sound.play('wind');
  if (e.type === 'bloom') { sound.play('plant'); if (e.left) status(`A flower! ${e.left} more to bloom`, 1400); }
  if (e.type === 'lap') status(`Round the planet ${e.laps === 1 ? 'once' : `${e.laps} times`}!`, 1400);
  if (e.type === 'bigSneeze') { sound.play('boom'); status('AH... AH... CHOO!', 2400); }
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, bumps: r.bumps, level };
  held.clear();
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('golden'), 700);
  setTimeout(() => sound.play('fanfare'), 1800);
  const L = round.level;
  $('endTitle').textContent = r.stars === 3 ? 'Made it! Perfect!' : 'Made it!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = L.planet ? 'Every flower on the tiny planet is in bloom!' : L.sneeze ? 'What a sneeze! And now the nose feels much better.' : 'A sniff of peppermint, and no more sneezes!';
  line += r.bumps ? ` ${r.bumps} ${r.bumps === 1 ? 'bump' : 'bumps'}: fewer bumps, more stars.` : ' Not one bump!';
  if (r.sugar) line += ` ${r.sugar} sugar ${r.sugar === 1 ? 'star' : 'stars'}.`;
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2800;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
function syncHold() { if (playing()) G.setHold(round, held.size > 0); }
function doSneeze() { if (playing() && G.sneeze(round)) { flush(); hud(); } }
let keyAim = 0;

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
  const ft = round.level.flapTime;
  if (e.key === ' ' || (!ft && (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W'))) { held.add('key'); syncHold(); }
  else if (ft && (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W')) keyAim = -1;
  else if (ft && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) keyAim = 1;
  else if (e.key === 'x' || e.key === 'X' || e.key === 'Shift') { if (!e.repeat) doSneeze(); }
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    held.clear();
    G.setHold(round, false);
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { held.delete('key'); syncHold(); }
  if (['ArrowUp', 'w', 'W', 'ArrowDown', 's', 'S'].includes(e.key)) keyAim = 0;
});

function aimAt(py) {
  if (!round.level.flapTime || !playing()) return;
  G.aim(round, scene.toWorld(0, py).y);
}
canvas.addEventListener('pointermove', (e) => aimAt(e.clientY));
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') document.body.classList.add('touch');
  if (!playing()) return;
  aimAt(e.clientY);
  if (round.level.wind) {
    const p = scene.toWorld(e.clientX, e.clientY);
    G.puff(round, p.x, p.y);
    flush();
    return;
  }
  if (e.button === 2) { doSneeze(); return; }
  held.add(e.pointerType === 'mouse' ? 'mouse' : e.pointerId);
  canvas.setPointerCapture?.(e.pointerId);
  syncHold();
});
const letGo = (e) => { held.delete(e.pointerType === 'mouse' ? 'mouse' : e.pointerId); syncHold(); };
canvas.addEventListener('pointerup', letGo);
canvas.addEventListener('pointercancel', letGo);
window.addEventListener('blur', () => { held.clear(); syncHold(); });
$('sneezeBtn').onclick = () => { doSneeze(); $('sneezeBtn').blur(); };

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) G.autoplay(round);
    else if (keyAim && round.level.flapTime) G.aim(round, (round.aimY ?? round.y) + keyAim * dt * 5);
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
  if (document.hidden && round.phase !== 'done' && !paused) { paused = true; held.clear(); G.setHold(round, false); status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.dragon = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
