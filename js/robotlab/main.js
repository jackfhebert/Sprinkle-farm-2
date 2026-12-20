// Robot Rescue prototype page: building the program, running it, sound and HUD.
import * as R from './round.js';
import { createScene, drawCardIcon } from './scene.js';
import { createSound } from '../game/sound.js';
import { APP_VERSION } from '../version.js';
import { installTouchText } from '../touchtext.js';

const $ = (id) => document.getElementById(id);
const canvas = $('field');
const ctx = canvas.getContext('2d');
const scene = createScene();
$('ver').textContent = `v${APP_VERSION}`;
for (const ev of ['contextmenu', 'dragstart']) {
  document.addEventListener(ev, (e) => { if (e.target?.tagName === 'CANVAS') e.preventDefault(); });
}

const params = new URLSearchParams(location.search);
// Embedded in the farm (play.html opens us in a frame when the Gingerbread
// Robot turns up): one puzzle, then "Back to the farm" hands the result to
// the farm, which pays. Standalone, it's the free-play page.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'robot-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-robot-lab';
function loadProgress() {
  try { return { best: [], ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { return { best: [] }; }
}
let progress = loadProgress();
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
const unlocked = (i) => i === 0 || (progress.best[i - 1] ?? 0) > 0 || params.has('all');

// ---- Sound -----------------------------------------------------------------------------------------

const sound = createSound();
const SOUND_KEY = 'sprinkle-robot-lab-sound';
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
const SOUND_FOR = { move: 'tick', turn: 'pop', jump: 'whistle', cookie: 'harvest', bump: 'crunch', splash: 'splash', home: 'fanfare' };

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
/** Room the HUD and the desk take, so the board fits between them. */
const pad = () => ({ top: W < 560 ? 70 : 80, bottom: $('desk').offsetHeight + 20 });

// ---- The puzzle ----------------------------------------------------------------------------------------

let level = Math.max(0, Math.min(R.LEVELS.length - 1, Number(params.get('level')) || 0));
const L = () => R.LEVELS[level];
let prog = [];
/** The repeat card new cards go into (its index), or null for the main row. */
let target = null;
/** The run being played out: { result, i, wait } or null. */
let running = null;
/** Has the robot moved since it was put back at the start? */
let moved = false;
let bad = null;
let result = null;
let endAt = 0;
let cookiesLeft = 0;

function start(i = level) {
  level = i;
  prog = [];
  target = null;
  result = null;
  endAt = 0;
  backToStart();
  $('intro').hidden = true;
  $('end').hidden = true;
  status(L().say, 3500);
  build();
}

function backToStart() {
  running = null;
  moved = false;
  bad = null;
  scene.reset(L());
  cookiesLeft = R.parse(L()).cookies.length;
}

const BLURBS = [
  'Just go forward.', 'Turn left and right.', 'Grab the cookie.', 'Jump the puddle!', 'The repeat card.',
  'A staircase pattern.', 'Cookies in corners.', 'Hop, hop, hop.', 'Choc chips on steps.', 'The big one!',
];
function showLevels() {
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = `Let's go! (${L().name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = true;
  $('levels').replaceChildren(...R.LEVELS.map((lv, i) => {
    const b = document.createElement('button');
    b.className = 'lv';
    b.type = 'button';
    b.disabled = !unlocked(i);
    const best = progress.best[i] ?? 0;
    b.innerHTML = `<b>${i + 1}</b><span>${b.disabled ? '🔒' : lv.name}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
    b.title = b.disabled ? 'Solve the one before first' : `${lv.name}: ${BLURBS[i]}`;
    b.onclick = () => start(i);
    return b;
  }));
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
$('startBtn').onclick = () => start(level);
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, why: 'left', stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'againBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, why: 'left', stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Robot Rescue on ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
// "Fewer cards?" keeps the cards, so you can try to trim them.
$('againBtn').onclick = () => { $('end').hidden = true; backToStart(); build(); };
$('nextBtn').onclick = () => start(level + 1);

// ---- HUD ----------------------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

function hud() {
  $('lvlName').textContent = `${level + 1}. ${L().name}`;
  $('goalLine').textContent = `★★★ in ${L().par} card${L().par === 1 ? '' : 's'}`;
  $('cookiesNum').textContent = cookiesLeft;
  $('cardsNum').textContent = `${R.cardCount(prog)}/${L().max}`;
  $('goBtn').textContent = running ? 'Stop' : 'Go!';
  $('goBtn').disabled = !running && !prog.length;
  $('clearBtn').disabled = !prog.length;
  $('resetBtn').disabled = !moved;
  for (const b of $('palette').children) b.disabled = !R.canAdd(L(), prog, b.dataset.op, b.dataset.op === 'repeat' ? null : target);
}

// ---- Cards ------------------------------------------------------------------------------------------------

const NAMES = { step: 'Step', left: 'Left', right: 'Right', jump: 'Jump', repeat: 'Repeat' };
function icon(op, size = 80) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  drawCardIcon(c.getContext('2d'), op, size / 2, size / 2, size / 32);
  return c;
}
function cardEl(op, at) {
  const b = document.createElement('button');
  b.className = 'card';
  b.type = 'button';
  b.dataset.at = at.join('.');
  b.title = `${NAMES[op]} (tap to take it out)`;
  b.append(icon(op));
  b.onclick = (e) => { e.stopPropagation(); take(at); };
  return b;
}

/** Redraw the program row and the palette. */
function build() {
  const row = $('prog');
  const kids = [];
  prog.forEach((c, i) => {
    if (c.op !== 'repeat') { kids.push(cardEl(c.op, [i])); return; }
    const g = document.createElement('div');
    g.className = 'group';
    g.classList.toggle('target', target === i);
    g.dataset.at = String(i);
    g.title = 'Tap here to put cards in this repeat';
    g.onclick = (e) => { e.stopPropagation(); if (!running) { target = i; sound.play('tick'); build(); } };
    const times = document.createElement('button');
    times.className = 'times';
    times.type = 'button';
    times.title = 'How many times: tap to change. (Take the repeat out with the cards on the main row.)';
    times.innerHTML = `×${c.n}<small>tap</small>`;
    times.onclick = (e) => { e.stopPropagation(); edit(); prog = R.cycleRepeat(prog, i); target = i; sound.play('pop'); build(); };
    const x = document.createElement('button');
    x.className = 'card';
    x.type = 'button';
    x.dataset.at = String(i);
    x.title = 'Repeat (tap to take it out, and the cards in it)';
    x.append(icon('repeat'));
    x.onclick = (e) => { e.stopPropagation(); take([i]); };
    g.append(x, times, ...c.body.map((b, j) => cardEl(b.op, [i, j])));
    if (target === i) {
      const shut = document.createElement('button');
      shut.className = 'shut';
      shut.type = 'button';
      shut.textContent = '✓';
      shut.title = 'Done: new cards go after the repeat';
      shut.onclick = (e) => { e.stopPropagation(); target = null; sound.play('tick'); build(); };
      if (!c.body.length) {
        const slot = document.createElement('span');
        slot.className = 'slot';
        slot.textContent = '+';
        g.append(slot);
      }
      g.append(shut);
    }
    kids.push(g);
  });
  if (!kids.length) {
    const h = document.createElement('span');
    h.className = 'hint';
    h.textContent = 'Tap the cards below to tell the robot what to do';
    kids.push(h);
  }
  row.replaceChildren(...kids);
  row.classList.toggle('target', target == null && prog.length > 0);
  if (bad) row.querySelector(`.card[data-at="${bad.join('.')}"]`)?.classList.add('bad');
  $('palette').replaceChildren(...L().tools.map((op) => {
    const b = document.createElement('button');
    b.className = 'card';
    b.type = 'button';
    b.dataset.op = op;
    b.title = NAMES[op];
    const name = document.createElement('span');
    name.textContent = NAMES[op];
    b.append(icon(op), name);
    b.onclick = () => { add(op); b.blur(); };
    return b;
  }));
  hud();
}
$('prog').onclick = () => { if (target != null && !running) { target = null; build(); } };

/** Any change to the cards puts the robot back at the start. */
function edit() {
  if (running || moved) backToStart();
  bad = null;
}

function add(op) {
  if (running) return;
  const into = op === 'repeat' ? null : target;
  const next = R.addCard(L(), prog, op, into);
  if (next === prog) {
    sound.play('sneak');
    status(R.cardCount(prog) >= L().max ? `No room! Only ${L().max} cards fit` : 'That card can’t go there', 1800);
    return;
  }
  edit();
  prog = next;
  if (op === 'repeat') {
    target = prog.length - 1;
    status('Now tap cards to put them in the repeat', 2200);
  }
  sound.play('plant');
  build();
}

function take(at) {
  if (running) return;
  edit();
  const [i, j] = at;
  prog = R.removeCard(prog, at);
  if (j == null && target != null) target = target === i ? null : target > i ? target - 1 : target;
  sound.play('rustle');
  build();
}

$('clearBtn').onclick = () => { if (running) return; edit(); prog = []; target = null; sound.play('rustle'); build(); $('clearBtn').blur(); };
$('resetBtn').onclick = () => { backToStart(); build(); $('resetBtn').blur(); };
$('goBtn').onclick = () => { go(); $('goBtn').blur(); };

// ---- Running ---------------------------------------------------------------------------------------------------

function go() {
  if (running) { backToStart(); status('Stopped', 1000); build(); return; }
  if (!prog.length) return;
  if (moved) backToStart();
  bad = null;
  target = null;
  build();
  running = { result: R.run(L(), prog), i: 0, wait: 0.15 };
  moved = true;
  hud();
}

function lit(at) {
  for (const el of $('prog').querySelectorAll('.card.now')) el.classList.remove('now');
  if (at) $('prog').querySelector(`.card[data-at="${at.join('.')}"]`)?.classList.add('now');
}

/** Move the run along: the next card once the robot has finished the last one. */
function tick(dt) {
  if (!running || scene.moving) return;
  running.wait -= dt;
  if (running.wait > 0) return;
  const { result: res } = running;
  const f = res.frames[running.i];
  if (!f) return finishRun(res);
  running.i++;
  running.wait = 0.08;
  scene.play(f);
  lit(f.at);
  if (f.event === 'cookie' || f.event === 'home') cookiesLeft = Math.max(0, cookiesLeft - (f.event === 'cookie' ? 1 : 0));
  if (f.event === 'cookie') status(cookiesLeft ? `Yum! ${cookiesLeft} to go` : 'Every cookie! Now to the charger', 1500);
  const name = SOUND_FOR[f.event];
  if (name) sound.play(name);
  if (f.event === 'bump' || f.event === 'splash') bad = f.at;
  hud();
}

function finishRun(res) {
  running = null;
  lit(null);
  if (res.won) {
    const n = R.cardCount(prog);
    const st = R.stars(L(), prog, res);
    result = { won: true, why: 'home', stars: st, cards: n, level };
    if (!embedded) {
      progress.best[level] = Math.max(progress.best[level] ?? 0, st);
      saveProgress();
    }
    $('endTitle').textContent = st === 3 ? 'Perfect!' : 'Home!';
    $('endStars').innerHTML = `${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i>`;
    $('endLine').textContent = st === 3
      ? `The robot is home, in just ${n} card${n === 1 ? '' : 's'}!`
      : `The robot is home! You used ${n} cards. Can you do it in ${L().par}?`;
    if (embedded) $('endLine').textContent += ' Your farm gets a reward!';
    $('againBtn').hidden = embedded || st === 3;
    $('nextBtn').hidden = embedded || level >= R.LEVELS.length - 1;
    endAt = performance.now() + 1400;
    status('You did it!', 1400);
  } else {
    sound.play(res.why === 'bump' || res.why === 'splash' ? 'sneak' : 'ready');
    const jump = L().tools.includes('jump');
    status({
      bump: 'Bonk! Something’s in the way. Fix the red card',
      splash: jump ? 'Splat! Sticky chocolate. Jump over puddles!' : 'Splat! Sticky chocolate. Go round it!',
      cookies: `Cookies left! Grab ${res.left === 1 ? 'the cookie' : `all ${res.left}`} before the charger`,
      short: 'Out of cards! Add more to reach the charger',
    }[res.why], 4000);
  }
  build();
}

// ---- Keys ---------------------------------------------------------------------------------------------------------

const KEYS = { ArrowUp: 'step', w: 'step', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', j: 'jump', ' ': 'jump', r: 'repeat' };
window.addEventListener('keydown', (e) => {
  if (!$('intro').hidden || !$('end').hidden) return;
  if (KEYS[e.key] && L().tools.includes(KEYS[e.key])) add(KEYS[e.key]);
  else if (e.key === 'Enter') go();
  else if (e.key === 'Backspace') {
    if (target != null && prog[target]?.body.length) take([target, prog[target].body.length - 1]);
    else if (prog.length) take([prog.length - 1]);
  } else if (e.key === 'Escape') { target = null; build(); }
  else return;
  e.preventDefault();
});

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  scene.update(dt);
  tick(dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, L(), W, H, now, pad());
  if (endAt && now >= endAt) {
    endAt = 0;
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
backToStart();
build();
showLevels();
if (params.has('play') && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// For screenshots and trying things out.
window.robot = {
  R, scene, start, go, build,
  get prog() { return prog; },
  set prog(p) { prog = p; target = null; backToStart(); build(); },
  get running() { return running; },
};
installTouchText();
