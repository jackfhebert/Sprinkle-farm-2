// Candy Cannons prototype page: loop, input, sound and HUD.
import * as R from './round.js';
import { createScene, drawAmmo } from './scene.js';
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

// Embedded in the farm game (play.html opens us in a frame when the Candy
// Pirates turn up): one round at the farm's level, then "Back to the farm"
// hands the result to the farm, which pays. Standalone, it's the free-play
// prototype page with its own levels.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(result) {
  window.parent.postMessage({ type: 'cannons-done', ...result }, location.origin);
}

// ---- Progress: which levels are open, and the best stars on each ----------------------

const SAVE_KEY = 'sprinkle-cannon-lab';
function loadProgress() {
  try { return { best: [], ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { return { best: [] }; }
}
let progress = loadProgress();
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
const unlocked = (i) => i === 0 || (progress.best[i - 1] ?? 0) > 0 || params.has('all');

// ---- Sound ---------------------------------------------------------------------------------

const sound = createSound();
const SOUND_KEY = 'sprinkle-cannon-lab-sound';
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
};
showSound();
const SOUND_FOR = {
  fire: 'cannon', boom: 'boom', splash: 'splash', crystal: 'crystal', skip: 'pop', bounce: 'pop',
  burst: 'blast', mine: 'pop', shipHit: 'crunch', farmerHit: 'yip', aground: 'crystal', sail: 'sneak',
  win: 'fanfare', lose: 'sneak',
};

// ---- Size ------------------------------------------------------------------------------------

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

// ---- The round --------------------------------------------------------------------------------

let level = Math.max(0, Math.min(R.LEVELS.length - 1, Number(params.get('level')) || 0));
let round = R.newRound(Math.random, level);
let playing = false;
let endAt = 0;

function start(i = level) {
  level = i;
  round = R.newRound(Math.random, level);
  scene.reset();
  playing = true;
  endAt = 0;
  $('intro').hidden = true;
  $('end').hidden = true;
  buildAmmo();
  hud();
  status('Your turn! Drag back to aim, let go to fire', 5000);
}

function showLevels() {
  if (embedded) {
    // The farm picks the level: just a start button.
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = playing ? 'Back to the battle' : `Fire away! (${R.LEVELS[level].name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  const box = $('levels');
  box.replaceChildren(...R.LEVELS.map((L, i) => {
    const b = document.createElement('button');
    b.className = 'lv';
    b.type = 'button';
    b.disabled = !unlocked(i);
    const best = progress.best[i] ?? 0;
    const blurb = [
      'Barely a breeze. Learn to aim.',
      'Wind! It changes every turn.',
      'Strong wind, and the ship rides the waves.',
      'Big hull, two cannons. Good luck!',
      'Very windy! Watch the flag.',
      'A fast little ship. Quick!',
      'Two cannons on a smaller ship.',
      'Wild wind and big waves.',
      'A tough hull. Extra jawbreakers!',
      'The biggest pirate of all!',
    ][i];
    b.innerHTML = `<b>${i + 1}. ${L.name}</b><span>${b.disabled ? '🔒 Beat the one before' : blurb}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
    b.onclick = () => start(i);
    return b;
  }));
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
// (Opened again from ? mid-round, it only closes: one round per visit.)
$('startBtn').onclick = () => { if (playing) $('intro').hidden = true; else start(level); };
let result = null; // the round's result, once it's over (embedded)
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, why: 'left', stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['restartBtn', 'levelsBtn', 'againBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  // Leaving early: the pirates sail off, and nothing is lost.
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, why: 'left', stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Candy Pirates at ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = () => start(level);
$('nextBtn').onclick = () => start(level + 1);
$('restartBtn').onclick = () => { start(level); $('restartBtn').blur(); };

// ---- HUD ---------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

function buildAmmo() {
  const box = $('ammo');
  box.replaceChildren(...R.LOADOUT_KINDS.map((kind, i) => {
    const b = document.createElement('button');
    b.className = 'am';
    b.type = 'button';
    b.dataset.kind = kind;
    b.title = `${R.AMMO[kind].name} (${i + 1}): ${R.AMMO[kind].say}`;
    const c = document.createElement('canvas');
    c.width = 76; c.height = 76;
    const name = document.createElement('span');
    name.textContent = R.AMMO[kind].name.replace(' Bomb', '').replace('Popping Candy', 'Pop Mine');
    const n = document.createElement('em');
    b.append(c, name, n);
    b.onclick = () => { if (R.pickAmmo(round, kind)) { sound.play('tick'); hud(); } b.blur(); };
    return b;
  }));
}

function hud() {
  const s = round;
  $('cheerBar').style.width = `${(s.farmer.cheer / R.START_CHEER) * 100}%`;
  $('cheerNum').textContent = Math.ceil(s.farmer.cheer);
  $('hullBar').style.width = `${(s.ship.hp / s.ship.max) * 100}%`;
  $('hullNum').textContent = Math.ceil(s.ship.hp);
  $('lvlName').textContent = s.level.name;
  $('turnLine').textContent = `Turn ${s.turn} · Tide turns in ${s.holdLeft}`;
  const w = s.wind, a = Math.abs(w);
  $('windText').textContent = a < 0.05 ? 'No wind' : `${a < 0.5 ? 'Light' : a < 1 ? 'Breezy' : 'Strong'} wind`;
  const len = 6 + Math.min(1.5, a) * 30, dir = w >= 0 ? 1 : -1, cx = 27;
  $('windArrow').setAttribute('d', a < 0.05 ? '' : `M${cx - dir * len / 2} 6 L${cx + dir * (len / 2 - 8)} 6 L${cx + dir * (len / 2 - 8)} 2 L${cx + dir * len / 2} 9 L${cx + dir * (len / 2 - 8)} 16 L${cx + dir * (len / 2 - 8)} 12 L${cx - dir * len / 2} 12 Z`);
  for (const b of $('ammo').children) {
    const kind = b.dataset.kind, n = s.ammo[kind];
    b.querySelector('em').textContent = n === Infinity ? '∞' : n;
    b.disabled = !(n > 0);
    b.classList.toggle('on', s.pick === kind);
  }
  $('fireBtn').disabled = !R.canFire(s);
}

function drawIcons(t) {
  for (const b of $('ammo').children) {
    const c = b.querySelector('canvas');
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    drawAmmo(g, b.dataset.kind, 38, 38, 22, b.classList.contains('on') ? t : 0);
  }
}

// ---- Events -----------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  const name = SOUND_FOR[e.type];
  if (name) sound.play(name);
  if (e.type === 'turn' && e.who === 'pirates') status(e.target === 'reef' ? 'The pirates are blasting your reef!' : 'The pirates are taking aim…');
  if (e.type === 'turn' && e.who === 'you') status(round.wind ? 'Your turn! Check the wind' : 'Your turn!');
  if (e.type === 'sail') status('The ship sails closer!');
  if (e.type === 'aground') status('Blocked by your rock candy reef!');
  if (e.type === 'win' || e.type === 'lose') finish(e);
  hud();
}

function finish(e) {
  const sum = R.summary(round);
  result = { won: sum.won, why: e.why, stars: sum.stars, level };
  if (sum.won && !embedded) {
    progress.best[level] = Math.max(progress.best[level] ?? 0, sum.stars);
    saveProgress();
  }
  const TITLES = { sunk: 'Sunk!', tide: 'They give up!', landed: 'They landed!', cheer: 'Out of cheer!' };
  const LINES = {
    sunk: 'The galleon is going down. The pirates paddle home in a little yellow dinghy.',
    tide: 'The tide turned and the pirates sailed off home, grumbling.',
    landed: 'The pirates stormed your beach. Build a reef, or sink them sooner!',
    cheer: 'Too many gumballs! The farmer needs a sit down. Try again?',
  };
  $('endTitle').textContent = TITLES[e.why];
  $('endLine').textContent = LINES[e.why] + (sum.won ? ` (${sum.shots} shots, ${sum.turns} turns)` : '');
  $('endStars').innerHTML = sum.won ? `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>` : '';
  $('nextBtn').hidden = embedded || !sum.won || level >= R.LEVELS.length - 1;
  if (embedded) $('endLine').textContent += sum.won ? ' Your farm gets a reward!' : ' Nothing is lost on the farm.';
  $('againBtn').textContent = sum.won ? 'Play again' : 'Try again';
  endAt = performance.now() + (e.why === 'sunk' ? 3200 : 2400);
  status(sum.won ? 'You did it!' : 'Arr! They got you this time', 2400);
}

// ---- Input --------------------------------------------------------------------------------------

const PULL = 230; // px of drag for full power
canvas.addEventListener('pointerdown', (e) => {
  if (!playing || !R.canFire(round)) return;
  canvas.setPointerCapture?.(e.pointerId);
  scene.drag = { x0: e.clientX, y0: e.clientY };
});
canvas.addEventListener('pointermove', (e) => {
  const d = scene.drag;
  if (!d || !R.canFire(round)) return;
  // Pull back like a slingshot: the shot goes the opposite way to the drag.
  const dx = d.x0 - e.clientX, dy = e.clientY - d.y0;
  const len = Math.hypot(dx, dy);
  if (len < 8) return;
  R.setAim(round, Math.atan2(Math.max(0, dy), Math.max(0.01, dx)), len / PULL);
  d.moved = true;
});
canvas.addEventListener('pointerup', () => {
  const d = scene.drag;
  scene.drag = null;
  if (d?.moved && R.canFire(round)) fire();
});
canvas.addEventListener('pointercancel', () => { scene.drag = null; });
$('fireBtn').onclick = () => { fire(); $('fireBtn').blur(); };

function fire() {
  if (R.fire(round)) { $('status').classList.add('fade'); hud(); }
}

window.addEventListener('keydown', (e) => {
  if (!playing || !$('intro').hidden) return;
  const a = round.aim;
  if (e.key === 'ArrowLeft') R.setAim(round, a.angle + 0.02, a.power);
  else if (e.key === 'ArrowRight') R.setAim(round, a.angle - 0.02, a.power);
  else if (e.key === 'ArrowUp') R.setAim(round, a.angle, a.power + 0.01);
  else if (e.key === 'ArrowDown') R.setAim(round, a.angle, a.power - 0.01);
  else if (e.key === ' ' || e.key === 'Enter') fire();
  else if (e.key >= '1' && e.key <= '6') { R.pickAmmo(round, R.LOADOUT_KINDS[Number(e.key) - 1]); hud(); }
  else return;
  e.preventDefault();
});

// ---- Loop -----------------------------------------------------------------------------------------

let last = performance.now();
const demo = params.has('demo'); // a robot player, for trying things out
let aimedAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing && document.visibilityState === 'visible') {
    if (demo && R.canFire(round) && now - aimedAt > 900) { aimedAt = now; R.autoplay(round); }
    R.step(round, dt);
    for (const e of R.takeEvents(round)) handle(e);
  }
  scene.update(dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Keep the beach and cannon above the dock (it's two rows tall on a phone).
  scene.dock = Math.max(84, $('dock').offsetHeight + 20);
  scene.draw(ctx, round, W, H, now);
  drawIcons(now / 1000);
  if (endAt && now >= endAt) {
    endAt = 0;
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
buildAmmo();
hud();
showLevels();
if (params.has('play') && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// For screenshots and trying things out: window.cannon.round, .fire(), .aim(a, p).
window.cannon = { get round() { return round; }, fire, aim: (a, p) => R.setAim(round, a, p), start, R };
installTouchText();
