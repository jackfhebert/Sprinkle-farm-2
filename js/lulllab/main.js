// Lullaby Hop prototype page: loop, input, sound and HUD. Click (or press
// Space) just as a bunny lands, to pat it; the Giant Bunny: click its
// shadow. P pauses, R starts again, Esc shows the levels.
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
// Embedded in the farm (the Giant Jelly Bunny opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'lull-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-lull-lab';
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
const SOUND_KEY = 'sprinkle-lull-lab-sound';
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
  plain: 'Click (or press Space) just as the bunny lands!',
  stars: 'Tap at the very top to grab a star!',
  alarm: 'Click the alarm clock before it rings!',
  apex: 'Backwards: tap at the TOP of the bounce!',
  pillow: 'Tap while it is up high: drop a pillow!',
  awake: 'Pats send you higher: bounce up to the moon!',
  giant: 'Click the shadow, just as it lands!',
  sheep: 'Tap each sheep at the top of its jump!',
  path: 'Tap as it lands, wherever it lands!',
  sync: 'One tap pats both twins!',
  hic: 'Hic! Wait for it to come down.',
  hide: 'Watch the shadow, and tap as it lands!',
  steady: 'Listen to the tune: pat, pat, pat, pat!',
  rush: 'It gets quicker with every pat!',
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
  $('hint').textContent = HINTS[['sheep', 'giant', 'hide', 'path', 'sync', 'hic', 'steady', 'rush', 'awake', 'pillow', 'apex', 'alarm', 'stars'].find((k) => L[k]) ?? 'plain'];
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  status(L.say, 3600);
  hud();
}

const BLURBS = ['Pat it to sleep.', 'A sleepy one.', 'Quick bounces.', 'Big and little.', 'Two bunnies!', 'Catch stars.', 'Tick tock!', 'Three bunnies.', 'Babies hop on.', 'The big one!', 'Pat at the top!', 'Pillows!', 'Stay awake!', 'A dreamy hop.', 'It hops away!',
  'Hop, hop, hop along.', 'Both at once!', 'Hic!', 'Where did it go?', 'Slow and floaty.', 'One sheep, two sheep...', 'Sing them to sleep.', 'Up on the ceiling!', 'Tick tock tick tock!', 'Quick, quicker!', 'Little hics.', 'Out in the dark.', 'Baa! Baa! Baa!', 'Twice as giant.', 'Everyone to bed!'];
function showLevels() {
  paused = true;
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep going' : `Bedtime! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep going';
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
  if ($('startBtn').textContent === 'Keep going') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Lullaby Hop on ${island} island!`;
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
  $('leftNum').textContent = String(s.pats);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${L.name}`;
  const live = s.bunnies.filter((b) => !b.gone);
  const all = (L.queue ?? L.lanes).length;
  const asleep = all - s.queue.length - live.filter((b) => !b.asleep).length;
  const what = L.awake ? 'Up to the moon!' : all > 1 ? `${asleep} of ${all} asleep` : asleep ? 'Asleep!' : 'Pat it to sleep';
  const miss = s.misses ? plural(s.misses, 'miss', 'misses') : '';
  const extra = L.stars ? plural(s.stars, 'star', 'stars') : '';
  $('sub').textContent = [what, extra, miss].filter(Boolean).join(' · ');
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

// Each pat plays the next note of a little lullaby.
const LULLABY = [4, 2, 4, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 0];
let tune = 0;
function handle(e) {
  scene.onEvent(e, round);
  const L = round.level;
  if (e.type === 'pat') sound.play(`note${L.awake ? Math.min(8, 2 + (tune++ % 7)) : LULLABY[tune++ % LULLABY.length]}`);
  if (e.type === 'pillow') { sound.play('rustle'); sound.play(`note${LULLABY[tune++ % LULLABY.length]}`); }
  if (e.type === 'giggle') { sound.play('giggle'); status(['Hee hee! Higher!', 'Missed it! Again...', 'Boing! Try again.'][round.misses % 3], 1000); }
  if (e.type === 'whiff') { sound.play('sneak'); if (e.pillow) status('Not now! When it is up high.', 1000); }
  if (e.type === 'land' && !e.patted && L.pillow) sound.play('step');
  if (e.type === 'asleep') { sound.play('crystal'); status(L.sheep ? `${round.pats} sheep...` : ['Shh... asleep!', 'Sweet dreams!', 'Night night!'][round.pats % 3], 1200); }
  if (e.type === 'star') { sound.play('golden'); status('A star!', 700); }
  if (e.type === 'clock') { sound.play('tick'); status('Tick tock! Click the clock!', 1600); }
  if (e.type === 'clockOff') { sound.play('pop'); status('Shh, clock!', 800); }
  if (e.type === 'ring') { sound.play('whistle'); status('Ring ring! Everyone\'s awake!', 1600); }
  if (e.type === 'hic') sound.play('yip');
  if (e.type === 'arrive' && !L.sheep) status('Another bunny hops on!', 1000);
  if (e.type === 'done') finish(e);
  hud();
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, misses: r.misses, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play(round.level.awake ? 'golden' : 'crystal'), 500);
  setTimeout(() => sound.play('fanfare'), 1500);
  const L = round.level;
  $('endTitle').textContent = L.awake ? (r.stars === 3 ? 'To the moon! Perfect!' : 'To the moon!') : r.stars === 3 ? 'Sweet dreams! Perfect!' : 'Sweet dreams!';
  const n = (L.queue ?? L.lanes).length;
  let line = L.awake ? `You bounced all the way up to the moon in ${plural(r.pats, 'pat', 'pats')}!`
    : L.sheep ? `You counted ${n} sheep, and they're all asleep!`
    : n > 1 ? `All ${n} bunnies are fast asleep!` : 'The Giant Jelly Bunny is fast asleep!';
  if (L.stars) line += ` You caught ${plural(r.starsGot, 'star', 'stars')}.`;
  line += r.misses ? ` ${plural(r.misses, 'miss', 'misses')}: fewer, more stars.` : ' Not one miss!';
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2600;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
function tapAt(x) {
  if (!playing()) return;
  G.tap(round, x);
  flush();
  hud();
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
    } else if ((e.key === 'r' || e.key === 'R') && !$('againBtn').hidden) $('againBtn').click();
    return;
  }
  if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') {
    // the Giant Bunny needs a click on its shadow
    if (!e.repeat && !round.level.giant) tapAt(null);
    else if (round.level.giant && !e.repeat) status('Click its shadow!', 900);
  } else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});

canvas.addEventListener('pointerdown', (e) => {
  const p = scene.toWorld(e.clientX, e.clientY);
  tapAt(p.x);
});

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) G.autoplay(round, dt);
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
window.lull = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round, 1 / 60); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
