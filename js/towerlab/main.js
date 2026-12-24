// Gumball Tower prototype page: loop, input, sound and HUD. Desktop first:
// arrow keys (or WASD) walk and climb, Space jumps. Ladder Maker: click
// where a ladder should go. You Are the Gumball: left and right speed up or
// slow down, Space hops, Down at a ladder rolls down it. On a touch screen,
// buttons along the bottom do the same. P pauses, R starts again, Esc shows
// the levels.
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
// Embedded in the farm (the Giant Gumball opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'tower-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-tower-lab';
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
const SOUND_KEY = 'sprinkle-tower-lab-sound';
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
const pad = () => ({ top: W < 560 ? 76 : 84, bottom: document.body.classList.contains('roll') ? 90 : document.body.classList.contains('touch') ? 86 : 8 });

// ---- The round --------------------------------------------------------------------------------------

const asLevel = (v) => Math.max(0, Math.min(G.LEVELS.length - 1, Number(v) || 0));
let level = asLevel(params.get('level'));
let tries = 0;
let round = G.newRound(level);
let paused = true;
let endAt = 0;
let result = null;
let demo = params.has('demo');
const keys = { left: false, right: false, up: false, down: false };

const HINTS = {
  plain: 'Arrows to walk and climb, Space to jump!',
  build: 'Click between two planks to put a ladder there!',
  flip: 'Walk into the star. Then walk off the ends of the planks!',
  ball: 'Left and right: faster or slower. Space to hop!',
  melt: 'Quick, up the ladders!',
  globe: 'Space to jump up onto the next ledge!',
  roll: 'Tap Roll (or Space) to roll a gumball. Tap a ladder to make a chute!',
};
function start(i = level) {
  if (i !== level) tries = 0;
  level = i;
  tries++;
  round = G.newRound(level, tries);
  scene.reset();
  for (const k in keys) keys[k] = false;
  paused = false;
  endAt = 0;
  result = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  const L = round.level;
  $('hint').textContent = HINTS[['build', 'flip', 'ball', 'melt', 'globe', 'roll'].find((k) => L[k]) ?? 'plain'];
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  document.body.classList.toggle('build', !!L.build);
  document.body.classList.toggle('roll', !!L.roll);
  if (L.roll) showKinds();
  $('barBall').textContent = L.ball || L.roll ? '🔴' : '👨‍🌾';
  $('barBall').parentElement.querySelector('.flag').textContent = L.ball ? '🫙' : '🍬';
  status(L.say, 3600);
  hud();
}

const KIND_LOOK = { ball: ['🔴', 'Gumball'], big: ['🟣', 'Big'], little: ['🟡', 'Little'], bouncy: ['🟢', 'Bouncy'] };
/** The roll bar: a button for each kind of gumball, and the Roll button. */
function showKinds() {
  const L = round.level;
  $('kinds').replaceChildren(...L.kinds.map((k, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'kind';
    b.innerHTML = `<span>${KIND_LOOK[k][0]}</span>${KIND_LOOK[k][1]}`;
    b.onpointerdown = (e) => { e.preventDefault(); G.pickKind(round, i); hud(); };
    return b;
  }));
  $('kinds').hidden = L.kinds.length < 2;
}
const BLURBS = ['Learn to climb.', 'Jump the gumballs!', 'Some ladders are broken.', 'Lollipop mallets!', 'Taffy belts.', 'Ride the lifts.', 'Boing boing!', 'Sticky syrup.', 'Big and little.', 'All of it!', 'Build ladders.', 'Up is down!', 'You\'re the gumball!', 'It\'s melting!', 'Inside the machine!',
  'Now you roll them!', 'Ladder chutes.', 'A jumpy climber.', 'Big and little.', 'Two chutes.', 'Boing boing!', 'Taffy belts.', 'A lift.', 'Mallet trouble.', 'Sticky syrup.', 'A tall tower.', 'A speedy climber.', 'Every kind!', 'Three chutes.', 'The big roll!'];
function showLevels() {
  paused = true;
  for (const k in keys) keys[k] = false;
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep climbing' : `Let's climb! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep climbing';
  const buttons = G.LEVELS.flatMap((L, i) => {
    const out = [];
    if (L.roll && !G.LEVELS[i - 1]?.roll) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Gumball Roller: now you roll the gumballs! 🔴<small>Bonk the climber down before it reaches the crank. Tap ladders to make chutes</small>';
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
  if ($('startBtn').textContent === 'Keep climbing') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Gumball Tower on ${island} island!`;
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
  const L = s.level;
  $('leftNum').textContent = String(s.sprinkles);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${L.name}`;
  const bonks = s.bonks ? `${s.bonks} ${s.bonks === 1 ? 'bonk' : 'bonks'}` : 'No bonks yet!';
  if (L.roll) {
    $('sub').textContent = `Bonks ${s.bonks} of ${L.goal}${s.ups ? ` · Got up ${s.ups}×` : ''}`;
    $('rollBtn').innerHTML = `Roll! <small>${'●'.repeat(s.ammo)}<i>${'●'.repeat(L.ammo - s.ammo)}</i></small>`;
    $('rollBtn').disabled = s.ammo <= 0;
    [...$('kinds').children].forEach((b, i) => b.classList.toggle('on', i === s.pick));
  } else if (L.ball) $('sub').textContent = `Jar ${s.laps} of ${L.laps ?? 3} · ${bonks}`;
  else if (L.build) $('sub').textContent = `${s.kit} ${s.kit === 1 ? 'ladder' : 'ladders'} to build · ${bonks}`;
  else if (s.mallet > 0) $('sub').textContent = `Mallet! ${Math.ceil(s.mallet)}s`;
  else $('sub').textContent = bonks;
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'jump') sound.play('step');
  if (e.type === 'bonk' && round.level.roll) { sound.play('boom'); status(round.bonks >= round.level.goal ? 'Bonk! That\'s enough!' : ['Bonk! Down a floor!', 'Boing! Down it goes!', 'Got it!'][round.bonks % 3], 1000); }
  else if (e.type === 'bonk') { sound.play('boom'); status(round.level.ball ? ['Oops! Sorry!', 'Bonk! Sorry!', 'Whoops!'][round.bonks % 3] : ['Bonk!', 'Oof!', 'Boing!'][round.bonks % 3], 900); }
  if (e.type === 'puff') { sound.play('wind'); status('The cloud puffed you up!', 1200); }
  if (e.type === 'hop') sound.play('pop');
  if (e.type === 'sprinkle') sound.play('plant');
  if (e.type === 'smash') sound.play('crunch');
  if (e.type === 'mallet') { sound.play('unlock'); status('A lollipop mallet! Smash!', 1600); }
  if (e.type === 'malletEnd') status('The mallet is all gone.', 1200);
  if (e.type === 'build') sound.play('plow');
  if (e.type === 'noBuild') status('A ladder needs a plank above and below.', 1600);
  if (e.type === 'noKit') status('No more ladders!', 1200);
  if (e.type === 'flip') { sound.play('ufo'); status('Up is down!', 1400); }
  if (e.type === 'melt') sound.play('rustle');
  if (e.type === 'lap') { sound.play('golden'); status(`Into the jar! ${e.laps} of ${round.level.laps ?? 3}`, 1400); }
  if (e.type === 'wave') sound.play('giggle');
  if (e.type === 'whoops') status('Whoops!', 900);
  if (e.type === 'spawn' && e.mine) sound.play('pop');
  if (e.type === 'chute') { sound.play('plow'); if (!told.chute) { told.chute = true; status('A chute! Gumballs roll down that ladder', 1600); } }
  if (e.type === 'climbed') { sound.play('giggle'); status('The climber reached the crank! Back to the bottom', 1800); }
  if (e.type === 'full') status('Lots of gumballs out already!', 900);
  if (e.type === 'done') finish(e);
}
let told = {};
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, bonks: r.bonks, level };
  for (const k in keys) keys[k] = false;
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  sound.play('harvest');
  setTimeout(() => sound.play('golden'), 700);
  setTimeout(() => sound.play('fanfare'), 1800);
  const L = round.level;
  if (L.roll) {
    $('endTitle').textContent = r.stars === 3 ? 'Bonk bonk! Perfect!' : 'Bonk bonk!';
    $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
    $('endLine').textContent = `The climber gave up and went for a snack!${round.ups ? ` It reached the crank ${round.ups}×: bonk it sooner for more stars.` : ' It never reached the crank!'}${embedded ? ' Your farm gets a reward!' : ''}`;
    $('againBtn').hidden = embedded;
    $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
    endAt = performance.now() + 2400;
    return;
  }
  $('endTitle').textContent = L.ball ? (r.stars === 3 ? 'Into the jar! Perfect!' : 'Into the jar!') : r.stars === 3 ? 'Switched off! Perfect!' : 'Switched off!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = L.ball ? 'Three gumballs home in the jar!' : L.globe ? 'You turned the crank from inside, and out it all poured!' : 'You turned the crank and the machine stopped!';
  line += r.bonks ? ` ${r.bonks} ${r.bonks === 1 ? 'bonk' : 'bonks'}: fewer bonks, more stars.` : ' Not one bonk!';
  if (round.sprinkles) line += ` ${round.sprinkles} sprinkles.`;
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2800;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
function syncMove() {
  G.setMove(round, (keys.right ? 1 : 0) - (keys.left ? 1 : 0), (keys.up ? 1 : 0) - (keys.down ? 1 : 0));
}
function doJump() { if (playing()) G.jump(round); }
const KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };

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
  if (round.level.roll && playing() && (e.key === ' ' || e.key === 'Enter')) { if (!e.repeat) { G.rollBall(round); flush(); hud(); } }
  else if (round.level.roll && playing() && e.key >= '1' && e.key <= '4') { G.pickKind(round, Number(e.key) - 1); hud(); }
  else if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = true; syncMove(); }
  else if (e.key === ' ') { if (!e.repeat) doJump(); }
  else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    for (const k in keys) keys[k] = false;
    syncMove();
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = false; syncMove(); }
});
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; syncMove(); });

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') document.body.classList.add('touch');
  if (playing() && round.level.roll) { const q = scene.toWorld(e.clientX, e.clientY); G.tapRoll(round, q.x, q.y); flush(); hud(); return; }
  if (!playing() || !round.level.build) return;
  const p = scene.toWorld(e.clientX, e.clientY);
  G.placeLadder(round, p.x, p.y);
  flush();
  hud();
});

$('rollBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); if (playing()) { G.rollBall(round); flush(); hud(); } });

// On-screen buttons (touch): hold to walk or climb, tap to jump.
for (const b of document.querySelectorAll('.pad button')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    b.setPointerCapture?.(e.pointerId);
    if (k === 'jump') doJump();
    else { keys[k] = true; syncMove(); }
  });
  const up = () => { if (k !== 'jump') { keys[k] = false; syncMove(); } };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
}

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) (round.level.roll ? G.autoRoll : G.autoplay)(round);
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
  if (document.hidden && round.phase !== 'done' && !paused) { paused = true; for (const k in keys) keys[k] = false; syncMove(); status('Paused. Press P to go on', 0); }
});

// For screenshots and trying things out.
window.tower = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { (round.level.roll ? G.autoRoll : G.autoplay)(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
