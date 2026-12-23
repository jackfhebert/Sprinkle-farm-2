// Sugar Ants prototype page: loop, input, sound and HUD.
import * as R from './round.js';
import { createScene, drawTower } from './scene.js';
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
// Embedded in the farm (play.html opens us in a frame when the Sugar Ants
// turn up): one round at the farm's level, then "Back to the farm" hands
// the result to the farm, which pays. Standalone, it's the free-play page.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(result) {
  window.parent.postMessage({ type: 'ants-done', ...result }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-ants-lab';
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
const SOUND_KEY = 'sprinkle-ants-lab-sound';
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
let seenFire = false; // said "Fire ants!" yet this game?
let seen = {};       // other first-time tips this game
const SOUND_FOR = {
  build: 'plant', upgrade: 'unlock', sell: 'buy', pop: 'pop', fizz: 'splash', gust: 'rustle',
  grab: 'yip', stolen: 'sneak', chomp: 'crunch', eaten: 'crunch', dig: 'plow', newHill: 'plow', bumped: 'buy', saved: 'harvest', wave: 'whistle', waveDone: 'ready', win: 'fanfare', lose: 'sneak',
};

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
/** Room the HUD and dock take, so the board fits between them. */
// On a phone the hint bubble sits under the HUD, so the board starts below it.
const pad = () => ({ top: innerWidth <= 560 ? 130 : $('dock').offsetHeight > 90 ? 64 : 70, bottom: $('dock').offsetHeight + 16 });

// ---- The round ----------------------------------------------------------------------------------------

let level = Math.max(0, Math.min(R.LEVELS.length - 1, Number(params.get('level')) || 0));
// A phone held upright gets the board turned on its side.
const tall = () => H > W * 1.1;
// Every game gets its own layout (mirrored or not, rocks somewhere new).
const seed = () => Math.floor(Math.random() * 1e9);
let round = R.newRound(level, { tall: tall(), seed: seed() });
let playing = false;
let paused = false;
let fast = false;
let endAt = 0;
let result = null;

function start(i = level) {
  seenFire = false;
  seen = {};
  level = i;
  round = R.newRound(level, { tall: tall(), seed: seed() });
  scene.reset();
  scene.picked = null;
  playing = true;
  paused = false;
  endAt = 0;
  result = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  closePop();
  hud();
  status(startTip(round), 4000);
}

/** The first hint of a level: says what's different about its towers. */
function startTip(s) {
  if (s.level.noBuild) return 'Tap a tower to upgrade it';
  const kinds = R.towerKinds(s);
  // A tower you've never had before gets the first word.
  const fresh = kinds.find((k) => !R.CLASSIC.includes(k) && R.LEVELS.findIndex((L) => (L.only ?? []).includes(k)) === s.levelIndex);
  if (fresh) return `New tower: ${R.TOWERS[fresh].name}! ${R.TOWERS[fresh].say}`;
  const bits = [];
  const off = R.CLASSIC.filter((k) => !kinds.includes(k));
  if (kinds.length <= 2) bits.push(`Only ${kinds.map((k) => R.TOWERS[k].name).join(' and ')} here`);
  else if (off.length === 1 && kinds.length === 3) bits.push(`No ${R.TOWERS[off[0]].name} here`);
  if (s.level.most) bits.push(`${s.level.most} towers at most`);
  const top = R.topLevel(s);
  if (top < R.MAX_LEVEL) bits.push(top === 1 ? 'no upgrades' : `upgrade once`);
  return bits.length ? `${bits.join(', ')}!` : 'Pick a tower and tap the grass to build';
}

const BLURBS = [
  'A short path. Learn the towers.',
  'A winding maze, and big ants.',
  'A short cut! Lots of speedy ants.',
  'Eight waves, and the Queen herself.',
  'The path splits in two!',
  'Two anthills at once.',
  'Three ways to the basket.',
  'Ants from both sides.',
  'Every path, and four Queens!',
  'Fire ants chew your towers!',
  'Pop too many in one spot and they dig!',
  'Flying ants skip the path!',
  'Jelly ants split in two!',
  'Everything goes wrong at once!',
  'A picnic on a big blanket.',
  'Across the kitchen floor.',
  'Slow in the sand. Tough ants!',
  'Slippy snow: speedy ants!',
  'Rain washes the ants back!',
  'A conveyor belt carries them in!',
  'Lots and lots of tiny ants.',
  'Leaf ants hide behind leaves!',
  'Digger ants pop under the ground!',
  'Sneaky ants! Towers see them up close.',
  'Hopper ants jump over caramel!',
  'Big candy beetles. Lollipops bounce off!',
  'A parade of all the new ants.',
  'Fire ants and leaf ants!',
  'Two baskets to guard!',
  'Build on one side only!',
  'Night waves: towers can\'t see far!',
  'Ants with candy run fast!',
  'The anthill and basket swap!',
  'Rain and night together.',
  'Two tunnels this time!',
  'Three ways and tunnels!',
  'No building! Upgrade the towers.',
  'Not much sugar, but rich ants.',
  'Only lollipops!',
  'No lollipops at all!',
  'Only lollipops and fans!',
  'Two anthills, two baskets.',
  'New anthills keep popping up!',
  'Four ways to the basket!',
  'So many Queens!',
  'Fire ants at night!',
  'Swap, and a sugar rush!',
  'Every kind of ant!',
  'The Giant Ant!',
  'The biggest picnic of all!',
  'Sneaky ants in the snow!',
  'Beetles on the beach!',
  'Flying ants in the kitchen!',
  'Jelly ants on the belt!',
  'Diggers under the blanket!',
  'Night, and a swap!',
  'Build on the right only!',
  'Two baskets at night!',
  'Cheap towers, rich ants, rain!',
  'Upgrade only, at night!',
  'Only cannons!',
  'Only fizzers!',
  'Just four towers!',
  'No upgrades at all!',
  'Only caramel and spinners!',
  'A big storm!',
  'Zoomy snow!',
  'A long, long belt!',
  'Five anthills, one trail!',
  'Surprise anthills!',
  'A Queen party!',
  'Fire ants in the kitchen!',
  'Two Giant Ants!',
  'Everything, at night!',
  'The giant party!',
  'The King Ant! He just wants coffee.',
];
const NEW_ANT_TIPS = {
  tiny: 'Tiny ants! So many, so fast. Fizzers splash lots at once!',
  leaf: 'Leaf ants! 🍃 Their leaf takes the first few hits.',
  digger: 'Digger ants pop under the ground now and then. Catch them when they pop up!',
  sneaky: 'Sneaky ants! 🥷 Towers only see them up close.',
  hopper: 'Hopper ants jump right over caramel!',
  beetle: 'Candy beetles! Lollipops bounce off their shells. Try fizzers!',
  king: 'The Giant Ant! 👑 Pop it before it gets the candy!',
  unfinished: 'Unfinished ants! ✏️ They stop to draw themselves in.',
  emperor: 'The King Ant! ☕ He can\'t be stopped, but he only wants coffee. Stop the others!',
};
function showLevels() {
  paused = playing && !endAt && $('end').hidden;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = playing ? 'Back to the ants' : `Let's go! (${R.LEVELS[level].name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !paused;
  $('startBtn').textContent = 'Keep going';
  $('levels').replaceChildren(...R.LEVELS.map((L, i) => {
    const b = document.createElement('button');
    b.className = 'lv';
    b.type = 'button';
    b.disabled = !unlocked(i);
    const best = progress.best[i] ?? 0;
    b.innerHTML = `<b>${i + 1}. ${L.name}</b><span>${b.disabled ? '🔒 Beat the one before' : BLURBS[i] ?? ''}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
    b.onclick = () => start(i);
    return b;
  }));
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
$('startBtn').onclick = () => { if (playing) { $('intro').hidden = true; paused = false; } else start(level); };
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, why: 'left', stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['restartBtn', 'levelsBtn', 'againBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, why: 'left', stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Sugar Ants on ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = () => start(level);
$('nextBtn').onclick = () => start(level + 1);
$('restartBtn').onclick = () => { start(level); $('restartBtn').blur(); };

// ---- HUD ----------------------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

const SHORT = { fizzer: 'Fizzer', caramel: 'Caramel', fan: 'Mint Fan', cannon: 'Cannon', spinner: 'Spinner', licorice: 'Licorice', lantern: 'Lantern', honey: 'Honey' };

function buildDock() {
  $('towers').replaceChildren(...R.TOWER_KINDS.map((kind, i) => {
    const T = R.TOWERS[kind];
    const b = document.createElement('button');
    b.className = 'tw';
    b.type = 'button';
    b.dataset.kind = kind;
    b.title = `${T.name}: ${T.say}`;
    const c = document.createElement('canvas');
    c.width = 88; c.height = 88;
    const name = document.createElement('span');
    name.textContent = SHORT[kind] ?? T.name;
    const cost = document.createElement('em');
    cost.textContent = `${T.cost} 🧊`;
    b.append(c, name, cost);
    b.onclick = () => { pick(kind); b.blur(); };
    return b;
  }));
}
function pick(kind) {
  scene.picked = scene.picked === kind ? null : kind;
  closePop();
  if (scene.picked) status(`${R.TOWERS[kind].name}: ${R.TOWERS[kind].say}. Tap the ${kind === 'jawbreaker' ? 'path' : 'grass'}!`, 2400);
  sound.play('tick');
  hud();
}

const NAMES = {
  worker: 'worker', runner: 'speedy', soldier: 'big', queen: 'QUEEN', fire: 'fire', flyer: 'flying', jelly: 'jelly', bean: 'jelly bean',
  tiny: 'tiny', leaf: 'leaf', digger: 'digger', sneaky: 'sneaky', hopper: 'hopper', beetle: 'beetle', king: 'GIANT', unfinished: 'unfinished',
};
/** What the next-wave line calls an ant (any new kind falls back to its own name). */
const antWord = (kind) => NAMES[kind] ?? R.ANTS[kind]?.name.toLowerCase() ?? 'ant';
function hud() {
  const s = round;
  $('candies').textContent = s.candies;
  $('sugar').textContent = s.sugar;
  $('capStat').hidden = !s.level.most;
  if (s.level.most) $('towersLeft').textContent = R.towersLeft(s);
  $('lvlName').textContent = `${s.levelIndex + 1}. ${s.level.name}`;
  $('waveLine').textContent = s.phase === 'wave' ? `Wave ${s.wave} of ${s.waves}` : s.wave < s.waves ? `Wave ${s.wave + 1} of ${s.waves} next` : `Wave ${s.wave} of ${s.waves}`;
  $('nextLine').textContent = s.phase === 'build' ? R.nextWave(s).map((g) => `${g.count} ${antWord(g.kind)}`).join(' · ') : '';
  $('waveBtn').disabled = !R.canSendWave(s);
  $('waveBtn').textContent = s.phase === 'wave' ? 'Here they come!' : s.wave === 0 ? 'Send the ants!' : 'Next wave!';
  for (const b of $('towers').children) {
    b.classList.toggle('on', scene.picked === b.dataset.kind);
    b.classList.toggle('poor', s.sugar < R.TOWERS[b.dataset.kind].cost || R.towersLeft(s) < 1);
    b.hidden = !R.towerKinds(s).includes(b.dataset.kind);
  }
  if (scene.selected) placePop();
}

function drawIcons(t) {
  for (const b of $('towers').children) {
    const c = b.querySelector('canvas');
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    drawTower(g, b.dataset.kind, 44, 44, 68, b.classList.contains('on') ? t : 0);
  }
}

// ---- The tower panel (upgrade / sell) ----------------------------------------------------------------------

function placePop() {
  const t = scene.selected;
  if (!t || !round.towers.includes(t)) return closePop();
  const p = scene.toScreen(t.x, t.y - 30);
  const pop = $('towerPop');
  pop.hidden = false;
  pop.style.left = `${Math.max(150, Math.min(W - 150, p.x))}px`;
  pop.style.top = `${Math.max(140, p.y)}px`;
  $('popName').textContent = `${R.TOWERS[t.kind].name}${t.level > 1 ? ` ${'★'.repeat(t.level - 1)}` : ''}`;
  const cost = R.upgradeCost(t, round);
  $('upBtn').textContent = cost != null ? `Upgrade ${cost} 🧊` : t.level < R.MAX_LEVEL ? 'No more upgrades here' : 'Top level!';
  $('upBtn').disabled = cost == null || round.sugar < cost;
  $('sellBtn').textContent = `Sell +${R.sellValue(t)}`;
}
function closePop() {
  scene.selected = null;
  $('towerPop').hidden = true;
}
$('upBtn').onclick = () => { if (scene.selected && R.upgrade(round, scene.selected)) { flush(); hud(); } };
$('sellBtn').onclick = () => { if (scene.selected) { R.sell(round, scene.selected); closePop(); flush(); hud(); } };

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e, round);
  const name = SOUND_FOR[e.type];
  if (name) sound.play(name);
  if (e.type === 'wave') status(e.wave === e.of ? 'Last wave!' : `Wave ${e.wave}! Here they come`, 1800);
  if (e.type === 'waveDone') status(`Wave done! +${e.sugar} sugar. Build more, then send the next`, 3000);
  if (e.type === 'grab') status(e.left ? `They grabbed a candy! Pop them before they get home` : 'The basket is empty! Get the candies back!', 2000);
  if (e.type === 'saved') status('Candy saved!', 1200);
  if (e.type === 'stolen') status(`They got ${e.stolen} home…`, 1600);
  if (e.type === 'spawn' && e.kind === 'queen') status('The Queen Ant! 👑', 2400);
  if (e.type === 'spawn' && e.kind === 'fire' && !seenFire) { seenFire = true; status('Fire ants! 🔥 They chew towers next to the path. Pop them fast!', 3600); }
  if (e.type === 'spawn' && e.kind === 'flyer' && !seen.flyer) { seen.flyer = true; status('Flying ants! 🪽 They fly straight over the grass. Caramel can\'t catch them!', 3600); }
  if (e.type === 'split' && !seen.split) { seen.split = true; status('Jelly ants split into two jelly beans! Pop them too!', 3000); }
  if (e.type === 'newHill') status('Uh oh! A new anthill popped up! Towers in the way were sold back', 4200);
  if (e.type === 'eaten') status(`A fire ant ate your ${R.TOWERS[e.kind].name}!`, 2000);
  if (e.type === 'chomp') status(`A fire ant nibbled your ${R.TOWERS[e.kind].name} down a level!`, 2000);
  if (e.type === 'spawn' && NEW_ANT_TIPS[e.kind] && !seen[e.kind]) { seen[e.kind] = true; status(NEW_ANT_TIPS[e.kind], 3600); }
  if (e.type === 'rain' && !seen.rain) { seen.rain = true; status('Whoosh! Rain washes the ants back! 🌧️', 2600); }
  if (e.type === 'swap') status('Switcheroo! The anthill and the basket swapped places!', 4000);
  if (e.type === 'wave' && R.isNight(round)) status('Night time! 🌙 Towers can\'t see as far', 2400);
  if (e.type === 'dig') status('The ants dug a tunnel! They can\'t be hit underground. Guard the far hole!', 4000);
  if (e.type === 'win' || e.type === 'lose') finish(e);
}
function flush() { for (const e of R.takeEvents(round)) handle(e); }

function finish(e) {
  const sum = R.summary(round);
  result = { won: sum.won, why: e.why, stars: sum.stars, kept: sum.kept, level };
  if (sum.won && !embedded) {
    progress.best[level] = Math.max(progress.best[level] ?? 0, sum.stars);
    saveProgress();
  }
  scene.picked = null;
  closePop();
  $('endTitle').textContent = sum.won ? (sum.stolen ? 'Saved!' : 'Every candy saved!') : 'They got the lot!';
  $('endLine').textContent = sum.won
    ? `The ants gave up and went home. You kept ${sum.kept} of ${R.CANDIES} candies and popped ${sum.popped} ants.`
    : `The ants carried every candy home. Try more towers near the basket, and upgrade them!`;
  if (embedded) $('endLine').textContent += sum.won ? ' Your farm gets a reward!' : ' Nothing is lost on the farm.';
  $('endStars').innerHTML = sum.won ? `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>` : '';
  $('nextBtn').hidden = embedded || !sum.won || level >= R.LEVELS.length - 1;
  $('againBtn').textContent = sum.won ? 'Play again' : 'Try again';
  endAt = performance.now() + 1800;
  status(sum.won ? 'You did it!' : 'Oh no!', 1800);
}

// ---- Input ---------------------------------------------------------------------------------------------------------

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const [c, r] = scene.toCell(e.clientX, e.clientY);
  scene.hover = { c, r };
});
canvas.addEventListener('pointerleave', () => { scene.hover = null; });
canvas.addEventListener('pointerdown', (e) => {
  if (!playing || round.phase === 'won' || round.phase === 'lost') return;
  const [c, r] = scene.toCell(e.clientX, e.clientY);
  scene.hover = { c, r };
  const t = R.towerOn(round, c, r);
  if (t) {
    scene.selected = scene.selected === t ? null : t;
    if (scene.selected) { scene.picked = null; placePop(); } else closePop();
    hud();
    return;
  }
  closePop();
  if (!scene.picked) {
    if (c >= 0 && r >= 0 && c < round.cols && r < round.rows) status('Pick a tower below first', 1600);
    return;
  }
  const kind = scene.picked;
  if (R.build(round, kind, c, r)) {
    flush();
    // Keep the tower picked while you can afford another.
    if (round.sugar < R.TOWERS[kind].cost) scene.picked = null;
  } else if (kind === 'jawbreaker' && !round.path.keys.has(`${c},${r}`)) {
    status('Jawbreakers go on the path!', 1800);
  } else if (kind === 'jawbreaker' && !R.onPathSpot(round, c, r)) {
    status('Not right by the anthill or the basket', 1800);
  } else if (kind !== 'jawbreaker' && round.path.keys.has(`${c},${r}`)) {
    status('Not on the path! Build on the grass beside it', 1800);
  } else if (round.level.noBuild) {
    status('No building here! Tap a tower to upgrade it', 2000);
  } else if (R.towersLeft(round) < 1 && R.canBuildHere(round, c, r, kind)) {
    status('No more towers on this level! Upgrade or sell one', 2200);
  } else if (!R.inZone(round, c, r)) {
    status('Build on the bright side only!', 1800);
  } else if (R.isRock(round, c, r)) {
    status('A rock is in the way! Build somewhere else', 1800);
  } else if (round.sugar < R.TOWERS[kind].cost) {
    status('Not enough sugar yet. Pop some ants!', 1800);
  }
  hud();
});

$('waveBtn').onclick = () => { if (R.sendWave(round)) { flush(); hud(); } $('waveBtn').blur(); };
$('fastBtn').onclick = () => { fast = !fast; $('fastBtn').classList.toggle('on', fast); $('fastBtn').setAttribute('aria-pressed', String(fast)); $('fastBtn').blur(); };

window.addEventListener('keydown', (e) => {
  if (!playing || !$('intro').hidden) return;
  const shown = R.TOWER_KINDS.filter((k) => R.towerKinds(round).includes(k));
  if (e.key >= '1' && e.key <= '9' && shown[Number(e.key) - 1]) pick(shown[Number(e.key) - 1]);
  else if (e.key === ' ' || e.key === 'Enter') $('waveBtn').click();
  else if (e.key === 'f') $('fastBtn').click();
  else if (e.key === 'u' && scene.selected) $('upBtn').click();
  else if (e.key === 'Escape') { scene.picked = null; closePop(); hud(); }
  else return;
  e.preventDefault();
});

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing && !paused && document.visibilityState === 'visible') {
    R.step(round, dt * (fast ? 2 : 1));
    flush();
    if (now - hudAt > 120) { hudAt = now; hud(); }
  }
  scene.update(paused ? 0 : dt * (fast ? 2 : 1));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now, pad());
  drawIcons(now / 1000);
  if (endAt && now >= endAt) {
    endAt = 0;
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
buildDock();
hud();
showLevels();
if (params.has('play') && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// For screenshots and trying things out.
window.ants = { get round() { return round; }, start, R, scene, flush, hud };
installTouchText();
