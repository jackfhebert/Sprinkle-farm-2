// Piñata Bop prototype page: loop, input, sound and HUD. Click (or tap) a
// piñata while it's up to bop it; the lollipop mallet follows the mouse.
// You're the Piñata: click a hole to pop up there, click your own hole to
// duck. P pauses, R starts again, Esc shows the levels.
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
// Embedded in the farm (the Runaway Piñata opens us in a frame): one level,
// then "Back to the farm" hands the result over.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'whack-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-whack-lab';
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
const SOUND_KEY = 'sprinkle-whack-lab-sound';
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
  plain: 'Click the piñatas when they pop up!',
  you: 'Click a hole to pop up there. Click your hole to duck!',
  shh: 'Bop the drums. Shh, don\'t bop the sleepers!',
  whole: 'Bop the nose! Paws and tails just giggle.',
  team: 'Tap a hole to pop up for candy. Tap again to hide!',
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
  $('hint').textContent = HINTS[['you', 'shh', 'whole', 'team'].find((k) => L[k]) ?? 'plain'];
  $('hint').classList.remove('fade');
  setTimeout(() => $('hint').classList.add('fade'), 6000);
  document.body.classList.toggle('bop', !L.you && !L.team && !document.body.classList.contains('touch'));
  $('barBall').textContent = L.you || L.team ? '🪅' : L.whole ? '👃' : '🍭';
  status(L.say, 3600);
  hud();
}

const BLURBS = ['Bop your first piñatas.', 'More holes!', 'Quick ones.', 'Not the helpers!', 'Two at once.', 'Three bops each.', 'Peekaboo!', 'Golden ones!', 'Follow the trail.', 'Everybody!', 'You\'re the piñata!', 'Shh! Drums only.', 'On a conveyor belt.', 'The mallet grows!', 'One giant piñata.',
  'Now you\'re the piñatas!', 'Hide and seek.', 'A golden hole.', 'Nine piñatas.', 'Bang the drum!', 'A sleepy farmer.', 'Two farmers.', 'It looks round a lot.', 'Wide eyes.', 'A speedy farmer.', 'Gold rush!', 'Quick swings.', 'Nap time.', 'Three farmers!', 'The big party!'];
function showLevels() {
  paused = true;
  const going = round.phase !== 'done' && round.t > 0;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = going ? 'Keep bopping' : `Let's bop! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !going;
  $('startBtn').textContent = 'Keep bopping';
  const buttons = G.LEVELS.flatMap((L, i) => {
    const out = [];
    if (L.team && !G.LEVELS[i - 1]?.team) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Peekaboo Team: now you\'re the piñatas! 🪅<small>Pop up for candy where the farmer isn\'t looking, and hide before the bop</small>';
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
  if ($('startBtn').textContent === 'Keep bopping') { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Piñata Bop on ${island} island!`;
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
  $('leftNum').textContent = String(s.candy);
  const stars = G.starsNow(s);
  $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
  $('lvlName').textContent = `${s.index + 1}. ${L.name}`;
  if (L.team) $('sub').textContent = `Candy ${s.candy} of ${L.goal} · ${s.bonks ? plural(s.bonks, 'bonk', 'bonks') : 'No bonks yet!'}`;
  else if (L.you) $('sub').textContent = `Candy ${s.candy} of ${L.goal} · ${s.bonks ? plural(s.bonks, 'bonk', 'bonks') : 'No bonks yet!'}`;
  else if (L.whole) $('sub').textContent = `Noses ${s.noses} of ${L.noses} · ${s.misses ? plural(s.misses, 'miss', 'misses') : 'No misses yet!'}`;
  else $('sub').textContent = s.misses ? plural(s.misses, 'miss', 'misses') : 'No misses yet!';
  const k = G.progress(s);
  $('barFill').style.width = `${k * 100}%`;
  $('barBall').style.left = `${k * 100}%`;
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  if (e.type === 'swing') sound.play('step');
  if (e.type === 'bop' && e.quiet) { if (e.kind === 'gold' || round.candy % 3 === 0) sound.play('tick'); }
  else if (e.type === 'bop') { sound.play(e.kind === 'gold' ? 'golden' : e.kind === 'candy' ? 'harvest' : 'pop'); if (e.kind === 'gold') status('Golden! Five candies!', 1200); }
  if (e.type === 'crack') sound.play('crunch');
  if (e.type === 'oops') { sound.play('yip'); status(['Oops! That\'s a helper!', 'Not the helpers!', 'Ow! Sorry!'][round.misses % 3], 1100); }
  if (e.type === 'giggle') { sound.play('giggle'); status(e.kind === 'tail' ? 'Hee hee, that\'s its tail!' : 'Hee hee, a paw!', 1000); }
  if (e.type === 'nose') { sound.play('boom'); status(`Boop! Nose ${e.noses} of ${round.level.noses}`, 1100); }
  if (e.type === 'wake' && e.why === 'nap') status('The farmer woke up!', 1100);
  else if (e.type === 'wake') { sound.play('yip'); status(e.why === 'bop' ? 'Oops, you woke one up!' : 'The drums woke one up!', 1200); }
  if (e.type === 'pop') sound.play(e.kind === 'whole' ? 'rustle' : 'plant');
  if (e.type === 'duck') sound.play('sneak');
  if (e.type === 'aim' && !round.level.team) sound.play('whistle');
  if (e.type === 'slam') sound.play('boom');
  if (e.type === 'bonk') status(['Bonk!', 'Boing!', 'Oof!'][round.bonks % 3], 900);
  if (e.type === 'spotted') sound.play('whistle');
  if (e.type === 'huh') status(['Huh? Where did it go?', 'Hmm, nobody here!', 'Huh?'][Math.floor(Math.random() * 3)], 900);
  if (e.type === 'drum') { sound.play('boom'); status('Bang! The farmer goes to look', 1200); }
  if (e.type === 'nap') { sound.play('sneak'); status('Zzz… the farmer is napping. Pop up!', 1400); }
  if (e.type === 'dizzy') status('Still dizzy! Wait a moment', 900);
  if (e.type === 'done') finish(e);
}
const flush = () => { for (const e of G.takeEvents(round)) handle(e); };

function finish(r) {
  result = { won: r.won, stars: r.stars, misses: r.misses, level };
  if (!embedded && r.stars > (progress.best[level] ?? 0)) {
    progress.best[level] = r.stars;
    saveProgress();
  }
  sound.play('harvest');
  setTimeout(() => sound.play('golden'), 700);
  setTimeout(() => sound.play('fanfare'), 1800);
  const L = round.level;
  const perfect = r.stars === 3 ? ' Perfect!' : '';
  $('endTitle').textContent = L.you || L.team ? `Candy grabbed!${perfect}` : L.whole ? `Boop boop!${perfect}` : `All bopped!${perfect}`;
  $('endStars').innerHTML = `${'★'.repeat(r.stars)}<i>${'★'.repeat(3 - r.stars)}</i>`;
  let line;
  if (L.team) line = `The piñatas grabbed ${r.candy} candies!` + (r.bonks ? ` ${plural(r.bonks, 'bonk', 'bonks')}: hide in time for more stars.` : ' Not one bonk!');
  else if (L.you) line = `You grabbed ${r.candy} candies.` + (r.bonks ? ` ${plural(r.bonks, 'bonk', 'bonks')}: fewer bonks, more stars.` : ' Not one bonk!');
  else if (L.whole) line = 'The giant piñata giggled and ran away!' + (r.misses ? ` ${plural(r.misses, 'miss', 'misses')}.` : ' Not one miss!');
  else line = `${plural(r.candy, 'candy', 'candies')} out of the piñatas!` + (r.misses ? ` ${plural(r.misses, 'miss', 'misses')}: fewer misses, more stars.` : ' Not one miss!');
  if (embedded) line += ' Your farm gets a reward!';
  $('endLine').textContent = line;
  $('againBtn').hidden = embedded;
  $('nextBtn').hidden = embedded || level >= G.LEVELS.length - 1;
  endAt = performance.now() + 2200;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

const playing = () => !paused && !demo && round.phase !== 'done' && $('intro').hidden && $('end').hidden;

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
  if (e.key === 'p' || e.key === 'P') {
    if (round.phase === 'done') return;
    paused = !paused;
    status(paused ? 'Paused. Press P to go on' : 'Go!', paused ? 0 : 900);
  } else if (e.key === 'r' || e.key === 'R') start(level);
  else if (e.key === 'Escape') showLevels();
  else if (round.level.team && playing() && e.key >= '1' && e.key <= '9') { G.togglePinata(round, Number(e.key) - 1); flush(); hud(); }
  else if (round.level.team && playing() && (e.key === 'd' || e.key === 'D')) { G.bangDrum(round); flush(); }
  else return;
  e.preventDefault();
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  scene.pointer.x = e.clientX;
  scene.pointer.y = e.clientY;
  scene.pointer.on = true;
});
canvas.addEventListener('pointerleave', () => { scene.pointer.on = false; });
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') {
    document.body.classList.add('touch');
    document.body.classList.remove('bop');
  }
  scene.pointer.x = e.clientX;
  scene.pointer.y = e.clientY;
  scene.pointer.on = true;
  if (!playing()) return;
  const p = scene.toWorld(e.clientX, e.clientY);
  G.bop(round, p.x, p.y);
  flush();
  hud();
});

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
window.whack = {
  G, scene, start, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead with the robot player, without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase !== 'done'; i++) { G.autoplay(round); G.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
