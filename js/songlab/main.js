// Storm Song prototype page: loop, input, sound and HUD. Watch and listen
// while the storm sings, then click the clouds in the same order (or press
// 1-8 for the clouds from left to right). Sky Drawing: drag from cloud to
// cloud. P pauses, R starts again, Esc shows the levels.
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
// Embedded in the farm (the Lollipop Lightning Storm opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'song-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-song-lab';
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
const SOUND_KEY = 'sprinkle-song-lab-sound';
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
  plain: 'Watch and listen, then click the clouds the same!',
  back: 'Backwards: click the last cloud first!',
  duet: 'You start: click any cloud!',
  mirror: 'Click the cloud on the other side of the mirror!',
  draw: 'Draw it back: drag from cloud to cloud!',
  chord: 'Two clouds sing at once: click both!',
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
  dragging = false;
  $('intro').hidden = true;
  $('end').hidden = true;
  const L = round.level;
  $('hint').textContent = HINTS[['back', 'duet', 'mirror', 'draw', 'chord'].find((k) => L[k]) ?? 'plain'];
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  status(L.say, 3600);
  hud();
}

const BLURBS = ['Copy two clouds.', 'Three clouds.', 'Four clouds.', 'A faster song.', 'Five clouds.', 'Drifting clouds.', 'Lights, no sound!', 'A long song.', 'Six clouds.', 'The big storm!', 'Backwards!', 'Take turns.', 'Through the mirror.', 'Draw a star.', 'Two at once!'];
function showLevels() {
  paused = true;
  dragging = false;
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep singing' : `Let's sing! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep singing';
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
  if ($('startBtn').textContent === 'Keep singing') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Storm Song on ${island} island!`;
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
  $('leftNum').textContent = String(s.songs);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${L.name}`;
  const turn = s.phase === 'show' ? 'Listen...' : s.phase === 'listen' ? 'Your turn!' : s.phase === 'oops' ? 'Again...' : '';
  const song = `Song ${Math.min(G.songsInAll(s), s.songs + 1)} of ${G.songsInAll(s)}`;
  const wrong = s.mistakes ? plural(s.mistakes, 'wrong note', 'wrong notes') : '';
  $('sub').textContent = [turn, s.phase === 'done' ? '' : song, wrong].filter(Boolean).join(' · ');
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'note') {
    if (e.wrong) sound.play('sneak');
    else if (!(e.quiet && e.by === 'storm')) sound.play(`note${e.note}`);
  }
  if (e.type === 'oops') status(['Oops! Listen again...', 'Not that one. Again!', 'Try again!'][round.mistakes % 3], 1200);
  if (e.type === 'good') { sound.play('unlock'); status(['Yes!', 'You got it!', 'Lovely singing!'][e.songs % 3], 900); }
  if (e.type === 'listen') {
    if (e.first) status('You start! Click any cloud.', 2000);
    else status(round.level.back ? 'Your turn! Backwards...' : 'Your turn!', 900);
  }
  if (e.type === 'yourNote') status('Now add a note of your own!', 1600);
  if (e.type === 'add') status('The storm will copy you, and add one...', 1400);
  if (e.type === 'done') finish(e);
  hud();
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, mistakes: r.mistakes, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  setTimeout(() => sound.play('golden'), 500);
  setTimeout(() => sound.play('fanfare'), 1500);
  $('endTitle').textContent = r.stars === 3 ? 'What a song! Perfect!' : 'What a song!';
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line = `You sang a song ${plural(r.len, 'note', 'notes')} long, and the storm turned into happy rain clouds!`;
  if (round.level.draw) line = 'You drew a star in lightning, and the storm turned into happy rain clouds!';
  line += r.mistakes ? ` ${plural(r.mistakes, 'wrong note', 'wrong notes')}: fewer, more stars.` : ' Not one wrong note!';
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2600;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;
function tapCloud(id) {
  if (!playing() || id < 0) return;
  G.tap(round, id);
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
  if (/^[1-9]$/.test(e.key)) {
    // the clouds counted from left to right
    const order = [...round.clouds].sort((a, b) => a.x - b.x || a.y - b.y);
    const c = order[Number(e.key) - 1];
    if (c && !e.repeat) tapCloud(c.id);
  } else if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else return;
  e.preventDefault();
});

// Click a cloud; in Sky Drawing, hold and drag through the clouds too.
let dragging = false;
let lastCloud = -1;
const cloudUnder = (e) => {
  const p = scene.toWorld(e.clientX, e.clientY);
  return G.cloudAt(round, p.x, p.y);
};
canvas.addEventListener('pointermove', (e) => {
  scene.pointer.x = e.clientX;
  scene.pointer.y = e.clientY;
  scene.pointer.on = e.pointerType === 'mouse';
  if (!dragging) return;
  const id = cloudUnder(e);
  if (id >= 0 && id !== lastCloud) { lastCloud = id; tapCloud(id); }
  if (id < 0) lastCloud = -1;
});
canvas.addEventListener('pointerleave', () => { scene.pointer.on = false; });
canvas.addEventListener('pointerdown', (e) => {
  const id = cloudUnder(e);
  if (round.level.draw) {
    dragging = true;
    canvas.setPointerCapture?.(e.pointerId);
  }
  lastCloud = id;
  tapCloud(id);
});
const endDrag = () => { dragging = false; lastCloud = -1; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && document.visibilityState === 'visible' && $('intro').hidden;
  if (running && round.phase !== 'done') {
    if (demo) G.autoplay(round);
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
window.song = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
