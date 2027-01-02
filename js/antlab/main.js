// Sugar Ants prototype page: loop, input, sound and HUD.
import * as R from './round.js';
import { pushStamper, sendDecoy, DECOY_COST } from './tribunal.js';
import { createScene, drawTower, drawAnt } from './scene.js';
import { FOLD_SECS, snail, standingAnt } from './under.js';
import { catapult, ram } from './bigboard.js';
import { antWord, callOut } from './names.js';
import { CARDS, CARD_KINDS, FUSE_TURNS, poke, setCard, setPin, tip } from './toys.js';
import { icon } from './toyart.js';
import { drawWall, nextInk, tapPage } from './paper.js';
import { tapNight, turnMirror } from './dream.js';
import { liftChime, pullFlower, tapSky, turnChime } from './pod.js';
import { STARS, nextFork, nextStar, tapDrum, tapSong } from './song.js';
import { TEAMS, WARN, hop, tapFeast, teamOf, turnTray } from './picnic.js';
import { flipGate, nextHue, prod, tapTower, turnBlower } from './bazaar.js';
import { HUE_NAME, mark } from './dropart.js';
import { FLOATS, isFlat, isLand, lowTide, placeFlag, postTo, pullBag, sneeze } from './tide.js';
import * as N from './nest.js';
import { createNestPage } from './nestpage.js';
import { TRAYS, sayOf, traysOpen } from './plain.js';
import { GIFTS, canRing, dayLine, dropRing } from './xmas.js';
import { canTrick, trickOn, tryTrick } from './swap.js';
import { plainOpts } from './swapart.js';
import { createSound } from '../game/sound.js';
import { LANDS, OLD_LANDS } from './empire.js';
import { createCastlePage } from './castlepage.js';
import { CASTLES, CASTLE_MAPS, PER } from './castlemaps.js';
import { NEST_COUNT, PLACES, SECRETS, babiesFor, inPlace, placeOf } from './world.js';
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
/** The never-ending levels: the longest anybody's lasted, and the most ants squashed. */
const records = () => progress.records ?? {};
const recordLine = (i) => (records()[i] ? `<br>🏆 ${clock(records()[i].secs)} · ${records()[i].popped} ${R.isExtra(i) ? R.LEVELS[R.levelOf(i)].tally : 'ants'}` : '');
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
// (Endless Horde opens with The Horde: no need to go down the anthill first. And
// the levels under the anthill open once you've been in it, hordes or no hordes)
/** (The secret places wake up when he's found enough baby ants, and no other way.) */
const gate = (i) => (R.nestOf(i) >= 0 ? babiesFor(R.nestOf(i)) : 0);
const unlocked = (i) => (gate(i) ? (progress.nestExtra?.babies?.length ?? 0) >= gate(i) || params.has('all') : R.alwaysOpen(i) || (progress.best[R.opensAfter(i)] ?? 0) > 0 || (i === NEST + 1 && (progress.best[NEST - 1] ?? 0) > 0) || (i === R.NESTS[1] && (progress.best[NEST] ?? 0) > 0) || params.has('all'));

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
let seen = {};       // first-time tips this game
let calling = null;  // the kind of ant coming out now
let hordeAt = -1e9;  // when the last horde set off (its first few seconds are its own)
const SOUND_FOR = {
  ringWon: 'crystal', ringDrop: 'fanfare', ringBump: 'whistle',
  pause: 'tick', crowAll: 'yip', breeze: 'whistle', topUp: 'ready', ranDown: 'tick', splosh: 'splash', shushed: 'harvest', rubbed: 'rustle', snagged: 'rustle', soldOut: 'tick',
  raise: 'plow', splash: 'splash', ford: 'splash', plank: 'crunch', planks: 'fanfare', scouted: 'whistle', scoutPopped: 'ready', gate: 'tick', gateStuck: 'crunch', signRead: 'yip', lob: 'whistle', lobbed: 'crunch', smash: 'crunch',
  ready10: 'whistle', whistle10: 'fanfare', hop10: 'whistle', barrel10: 'splash', cupcake: 'harvest', restock: 'ready', splash10: 'splash', crow10: 'yip', photo: 'tick', strike: 'crystal', admire: 'giggle', crease: 'rustle', honk: 'pew', nibble: 'crunch', dinner: 'fanfare', runner: 'step', grab10: 'pop', home10: 'harvest', shared: 'harvest', captain: 'fanfare', team: 'fanfare', doodle: 'rustle', lift10: 'plow', tide10: 'splash', oneMore: 'whistle',
  perfect: 'crystal', plucked: 'pew', soak: 'splash', chord: 'harvest', burst9: 'fanfare', crash9: 'crunch', startled: 'yip', snipped9: 'tick', retied: 'ready', humming: 'tick', bong: 'crystal', hush: 'rustle', clap: 'crunch', conducted: 'rustle', layer: 'fanfare', nextAct: 'tick', tied9: 'tick', beetle: 'tick',
  whaleHome: 'crystal', crumbs: 'crunch', sneeze: 'splash', hopOnBack: 'tick', dusted: 'pop', docked: 'plow', chimeTurn: 'tick', chimeLift: 'whistle', grounded: 'crystal', frizzed: 'pew', smoothed: 'ready', zoom: 'whistle', yeehaw: 'fanfare', mothOn: 'rustle', lured: 'giggle', mothHappy: 'harvest', boingCloud: 'whistle', parcel: 'harvest', tug: 'step', untangled: 'pop', anchored: 'rustle', sawFlower: 'yip', foundMama: 'giggle', speakUp: 'ufo', heardYou: 'ready', baa: 'yip', archOpen: 'fanfare',
  cockadoodle: 'yip', flump: 'step', caughtSoft: 'rustle', slipped: 'whistle', fiveMore: 'rustle', awake: 'giggle', nodded: 'rustle', breakfast: 'harvest', snore: 'rustle', zzzPop: 'pop', lulled: 'rustle', towerUp: 'ready', mirror: 'tick', unpicked: 'tick', listening: 'tick', rumble: 'crunch', mama: 'boom', stomp: 'crunch', bellReady: 'ready', dawnBell: 'crystal', eclipse: 'whistle', rewind: 'whistle', echoes: 'giggle', sameAgain: 'tick',
  splat: 'splash', painted: 'pop', scribbled: 'giggle', wrongInk: 'tick', legs: 'tick', popUp: 'rustle', flattened6: 'rip', whited: 'rustle', inked: 'splash', spiked: 'rustle', poked: 'crunch', wall: 'tick', unwall: 'rustle', rubbedOut: 'rip', slipping: 'whistle', slid: 'step', dripped: 'splash', blot: 'splash', scrubbed: 'fanfare', fetch: 'yip', patted: 'giggle', twist: 'fanfare', cameAlive: 'ready', foldUp: 'cannon', foldDown: 'rustle', pageTurn: 'whistle', inkHue: 'tick', drained: 'rustle', sleepy: 'rustle',
  sold: 'harvest', fuss: 'yip', halved: 'crunch', soaked: 'splash', swelled: 'splash', squeak: 'pop', miteOff: 'tick', clung: 'tick', gulped: 'splash', letOut: 'pop', bounceOn: 'rustle', wobble: 'plow', opening: 'ready', nextUp: 'tick', boil: 'splash', giggle: 'yip', happySneeze: 'fanfare', held: 'unlock', flipped: 'tick', hue: 'tick', turned: 'tick', breathIn: 'whistle', puffUp: 'rustle', drifting: 'rustle', dribble: 'splash',
  wound: 'tick', sprang: 'plow', fort: 'tick', cork: 'crunch', offEdge: 'whistle', pinned: 'tick', twang: 'plow', card: 'tick', ding: 'ready', toppled: 'crunch', flattened: 'plow', stoodUp: 'tick', clonk: 'plow', woke: 'yip', fur: 'splash', zapped: 'fanfare', shrunk: 'fanfare', spark: 'whistle', twist: 'tick', fuseLit: 'ready', fuseOut: 'fanfare', blew: 'splash', drawUp: 'plow', sweptUp: 'harvest', dice: 'crunch',
  stamped: 'tick', returned: 'whistle', pearl: 'crunch', toot: 'whistle', squawk: 'yip', blown: 'splash', whirled: 'splash', tube: 'whistle', hugged: 'harvest', spotted: 'tick', plop: 'splash', iced: 'tick', thawed: 'harvest', weighed: 'plow', broadside: 'plow', shellPop: 'splash', flagged: 'tick', sorted: 'harvest', wrongDock: 'yip', bigHug: 'fanfare', achoo: 'plow', bag: 'ready', heave: 'splash', bagHome: 'fanfare', bagSank: 'splash', bottle: 'fanfare', tide: 'splash',
  dash: 'rustle', pinch: 'sneak', pocket: 'harvest', stink: 'splash', faint: 'yip', tadaaa: 'harvest', hoot: 'whistle', ventPuff: 'rustle', curtain: 'harvest', yarn: 'rustle', popcorn: 'pop', boo: 'whistle', tied: 'tick', decoyed: 'pop', fakeSack: 'pop', poke: 'pop', snatch: 'yip', hopped: 'tick', delivered: 'harvest', truth: 'fanfare', unplug: 'plow', plug: 'unlock',
  lateFee: 'yip', decoy: 'rustle', tada: 'harvest', push: 'rustle', queenJoins: 'harvest', royalBuzz: 'rustle',
  snip: 'crunch', boing: 'yip', waxOff: 'crunch', bumpedMail: 'yip', posted: 'harvest', swept: 'rustle', dust: 'rustle',
  dadJoke: 'giggle', trumpet: 'whistle', waspBuzz: 'rustle',
  net: 'rustle', clash: 'tick', nap: 'tick', stamp: 'crunch', candyMoved: 'plow', pardon: 'ready',
  build: 'plant', upgrade: 'unlock', sell: 'buy', pop: 'pop', fizz: 'splash', gust: 'rustle',
  whee: 'whistle', merge: 'fanfare', gulp: 'pop', burp: 'plow', flip: 'rustle', holeMoved: 'whistle', holeHop: 'rustle', puff: 'plow', gravity: 'whistle', send: 'tick', go: 'whistle', home: 'harvest', dizzy: 'pop', tunnel: 'plow', path: 'tick',
  balloonPop: 'pop', rolled: 'rustle', burst: 'splash', emptied: 'ready', grab: 'yip', loose: 'tick', relay: 'yip', stolen: 'sneak', chomp: 'crunch', eaten: 'crunch', dig: 'plow', newHill: 'plow', bumped: 'buy', saved: 'harvest', wave: 'whistle', waveDone: 'ready', win: 'fanfare', lose: 'sneak',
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

// In some levels the farmer sneaks into the anthill instead (nest.js). level is
// its place on the page; R.levelOf turns that into one of the tower levels.
const NEST = R.NEST_AT, COUNT = R.PAGES;
const nameOf = (i) => (R.castleOf(i) >= 0 ? CASTLE_MAPS[R.castleOf(i)].name : R.nestOf(i) >= 0 ? N.MAPS[R.nestOf(i)].name : R.LEVELS[R.levelOf(i)].name);
let level = Math.max(0, Math.min(COUNT - 1, Number(params.get('level')) || 0));
// A phone held upright gets the board turned on its side.
const tall = () => H > W * 1.1;
// Every game gets its own layout (mirrored or not, rocks somewhere new).
const seed = () => Math.floor(Math.random() * 1e9);
let round = R.newRound(Math.max(0, R.levelOf(level)), { tall: tall(), seed: seed() });
let playing = false;
let paused = false;
let fast = false;
let endAt = 0;
let result = null;

function start(i = level) {
  clearTimeout(tipTalk);
  calling = null;
  seen = {};
  level = i;
  $('mountBtn').hidden = true;
  if (R.castleOf(level) >= 0) { startCastle(); return; }
  if (keep.on) keep.stop();
  if (R.nestOf(level) >= 0) { startNest(); return; }
  if (nest.on) nest.stop();
  round = R.newRound(R.levelOf(level), { tall: tall(), seed: seed() });
  scene.reset();
  scene.picked = null;
  playing = true;
  paused = false;
  endAt = 0;
  result = null;
  $('intro').hidden = true;
  $('end').hidden = true;
  closePop();
  setMode();
  hud();
  status(startTip(round), round.level.start ? 7000 : 4000);
}

const nest = createNestPage({ $, status, sound, onWin: nestWon, save: saveNest, extra: (progress.nestExtra = { babies: [], letters: false, hexes: false, ...progress.nestExtra }), keep: saveProgress, when: () => $('end').hidden });
const babyIn = (n) => progress.nestExtra.babies.includes(n);
/** A door on a map: how many stars, and is it open yet? (If not, which level to beat first.) */
/** And the Dragon Castles, where he runs and jumps (castle.js). Nobody knows about them till he's been right past the mother dragon. */
const keep = createCastlePage({ $, status, sound, onWin: castleWon, keep: saveProgress, saved: (progress.castles = { got: {}, told: [], ...progress.castles }), when: () => $('end').hidden });
/** The sneaking levels or the castles, if one of those is on: they do their own keys, drawing and so on. */
const side = () => (keep.on ? keep : nest.on ? nest : null);
function startCastle() {
  if (nest.on) nest.stop();
  playing = true; paused = false; endAt = 0; result = null;
  $('intro').hidden = $('end').hidden = $('mountBtn').hidden = true;
  closePop(); document.body.classList.remove('raid');
  $('candyStat').title = 'Golden crumpets you have found'; $('sugarStat').title = 'Candy you have picked up';
  keep.start(R.castleOf(level), R.labelOf(level));
}
/** The mountain with the seven castles on. */
function openMountain() {
  if (nest.on) nest.stop();
  playing = true; paused = false; endAt = 0;
  $('intro').hidden = $('end').hidden = $('mountBtn').hidden = true; closePop(); document.body.classList.remove('raid');
  const doors = CASTLE_MAPS.map((m, k) => ({ open: unlocked(R.CASTLE_AT + k), stars: progress.best[R.CASTLE_AT + k] ?? 0, name: `${CASTLES[m.castle].name}: ${m.name}` }));
  let at = R.castleOf(level); if (at < 0) { at = doors.findIndex((d) => d.open && !d.stars); if (at < 0) at = 0; }
  keep.openMap(doors, at, (k) => start(R.CASTLE_AT + k), () => { keep.stop(); openWorld(); });
}
function castleWon(sum) {
  const m = CASTLE_MAPS[R.castleOf(level)], C = CASTLES[m.castle], top = m.n === PER - 1, last = R.nextPage(level) < 0;
  result = { won: true, why: 'out', stars: sum.stars, kept: sum.crumpets, level };
  if (!embedded) { progress.best[level] = Math.max(progress.best[level] ?? 0, sum.stars); saveProgress(); }
  $('partyBtn').hidden = $('watchBtn').hidden = true; $('mapBtn').hidden = embedded;
  $('endTitle').textContent = last ? 'All SEVEN baby dragons! 🐉💛' : top ? `You found ${C.baby}!` : 'Hooray! Further in!';
  $('endLine').textContent = `${last ? 'Every castle has a dragon flag, and dragons come to tea on Tuesdays. Thank you for playing!' : top ? `There's a dragon flag on ${C.name} now. ${CASTLES[m.castle + 1].name} is next!` : `You did it in ${clock(sum.secs)}.`} You have ${sum.crumpets} of 3 golden crumpets.${sum.crumpets < 3 ? ' Find them all for three stars!' : ''}`;
  $('endStars').innerHTML = `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>`;
  $('nextBtn').hidden = embedded || last; $('againBtn').textContent = 'Play again'; endAt = performance.now() + 300;
}
$('mountBtn').onclick = () => { openMountain(); $('mountBtn').blur(); };
const doorTo = (n) => { const page = R.NESTS[n]; return { name: `${R.labelOf(page)}. ${N.MAPS[n].name}`, stars: progress.best[page] ?? 0, open: unlocked(page), need: R.labelOf(Math.max(0, R.opensAfter(page))), baby: babyIn(n) }; };
function showMap(what, go, back) {
  if (keep.on) keep.stop();
  $('mountBtn').hidden = what.place !== 'world' || embedded || !unlocked(R.CASTLE_AT); // (the way to Dragon Mountain, once he's been asked)
  playing = true; paused = false; endAt = 0; result = null;
  $('intro').hidden = $('end').hidden = true;
  closePop();
  document.body.classList.remove('raid');
  $('candyStat').title = 'Stars from the sneaking levels'; $('sugarStat').title = 'Baby ants you have found';
  nest.openMap(what, go, back);
}
/** The levels in a place that he knows about: nobody says a word about what's under The Giant Burrow till he's been there. */
const known = (i) => inPlace(i).filter((n, k) => !k || !PLACES[i].hole || unlocked(R.NESTS[n]));
/** The whole world: every place with sneaking levels in it. */
function openWorld(from = null) {
  const doors = PLACES.map((p, i) => { const d = known(i).map(doorTo); return { name: p.name, stars: d.reduce((a, q) => a + q.stars, 0), of: d.length * 3, open: d.some((q) => q.open), need: d[0].need, done: d.every((q) => q.stars > 0), ...(p.babies && { babies: Math.max(0, p.babies - progress.nestExtra.babies.length) }) }; });
  // (Anywhere that's woken up since he last looked is marked NEW. The first time he looks, nothing is.)
  const awake = doors.flatMap((d, i) => (d.open ? [i] : [])), seen = progress.worldSeen ?? awake;
  for (const i of awake) doors[i].fresh = !seen.includes(i) || Boolean(PLACES[i].hole && doors[i].of > 3 && !doors[i].done); // (or there's another burrow under that one)
  // (Dino Dig and the others were added later, and they're open from the start: so they're news to anybody who's been before.)
  if (!params.has('all')) { progress.worldSeen = [...new Set([...seen, ...awake])]; saveProgress(); }
  const n = R.nestOf(level), at = from ?? (n >= 0 ? placeOf(n) : Math.max(0, awake.filter((i) => !i || (!PLACES[i].babies && !R.alwaysOpen(R.NESTS[PLACES[i].from]))).at(-1) ?? 0)); // (as far along as he's got: not one that's open from the start)
  showMap({ doors, at, place: 'world', title: 'The World Map', babies: progress.nestExtra.babies.length }, openPlace, () => { $('mountBtn').hidden = true; nest.stop(); playing = false; showLevels(); });
}
/** One place on it, with a door to each level there. */
function openPlace(i) {
  const list = known(i), n = R.nestOf(level);
  if (list.length === 1) { start(R.NESTS[list[0]]); return; } // (The Giant Burrow: straight in, till there's more of it)
  showMap({ doors: list.map(doorTo), at: Math.max(0, list.indexOf(n)), place: i, title: PLACES[i].name, babies: list.filter(babyIn).length }, (k) => start(R.NESTS[list[k]]), () => openWorld(i));
}
$('mapBack').onclick = () => { side()?.back(); $('mapBack').blur(); };
$('watchBtn').onclick = () => { nest.watch(); $('watchBtn').blur(); };
for (const ev of ['pointerdown', 'pointermove']) canvas.addEventListener(ev, (e) => { if (nest.watching && $('intro').hidden) nest.point(W, H, e.clientX); });
canvas.addEventListener('pointerdown', (e) => { if (keep.on) { if ($('end').hidden && $('intro').hidden) keep.tap(W, H, e.clientX, e.clientY); return; } if (nest.map && $('end').hidden && $('intro').hidden) nest.tap(W, H, e.clientX, e.clientY); });
$('mapBtn').onclick = () => { if (R.castleOf(level) >= 0) { openMountain(); return; } const i = placeOf(R.nestOf(level)); if (known(i).length === 1) openWorld(i); else openPlace(i); };
// (Into the Anthill was the only one for a while, so it keeps its own place)
const savedNest = (which) => (which ? progress.nests?.[which] : progress.nest) ?? null;
function saveNest(what) {
  const which = R.nestOf(level);
  if (which) progress.nests = { ...progress.nests, [which]: what }; else progress.nest = what;
  saveProgress();
}
function startNest() {
  playing = true; paused = false; endAt = 0; result = null;
  $('intro').hidden = $('end').hidden = true;
  closePop();
  document.body.classList.remove('raid');
  $('candyStat').title = 'Candies you have found'; $('sugarStat').title = 'Sugar cubes you have picked up';
  nest.start(savedNest(R.nestOf(level)), R.labelOf(level), R.nestOf(level));
}
const NEST_WHOOSH = ['out of the top of the anthill', 'out of the school chimney', 'up out of the mine', 'up from the Syrup Caves', 'out of the factory chimney', '', 'off the top of the beanstalk', 'out of the letter box', 'out of the biggest organ pipe', 'up out of the vault', 'out over the hedge', 'off the drying yard', 'up through the stage trapdoor', '', 'out of the sunk ship', 'out of the blowhole', 'out of the biggest oyster', '', '', 'off the dollhouse roof', 'out of the cuckoo\'s door', 'out of the button tin', '', 'off the top of the drop', 'out past the biggest crystal', '', 'off the edge of the page', 'over the rooftops', 'out of the canyon', 'out of the frame', '', 'up over the orchard', 'out of the top of the pillow fort', 'out of the chimney', '', 'off the top of the lookout', 'out of the wool chute', 'out from under the hat', '', 'off the end of the bridge', 'out of the biggest pipe of all', 'off the top of the metronome', 'out of the belfry, singing', '', 'into the picnic basket, sandwiches and all', 'through the ninth door, and right back home', '', ''];
/** The burrows under everything: what it says when he gets out of one, and that there's another. */
const UNDER = {
  giant: ['You went to the bottom of the WORLD!', 'But wait... the floor is WARM. There\'s ANOTHER burrow under this one! 🤫🔥'],
  toasty: ['Toasty! You did it!', 'And there\'s a popping noise coming from underneath... 🍿'],
  popcorn: ['POP! You did it!', 'Something\'s bubbling, even further down... 🌋'],
  bubbly: ['Hot, hot, HOORAY!', 'There\'s one more, right at the bottom. Did something just SNORE? 🐉'],
  dragon: ['You tiptoed past a DRAGON!', 'That\'s the very, very bottom. But wait... she\'s opening one eye. She wants to ask you something! 🐉'],
};
function nestWon(sum) {
  result = { won: true, why: 'out', stars: sum.stars, kept: N.CANDIES, level };
  if (!embedded) { progress.best[level] = Math.max(progress.best[level] ?? 0, sum.stars); saveProgress(); }
  $('partyBtn').hidden = true;
  $('mapBtn').hidden = embedded; $('watchBtn').hidden = true;
  $('endTitle').textContent = N.MAPS[R.nestOf(level)].pieces ? 'Sweet dreams, Your Majesty!' : UNDER[N.MAPS[R.nestOf(level)].look]?.[0] ?? 'You got it ALL back!';
  const end = N.MAPS[R.nestOf(level)].ending;
  const whoosh = end === 'hatch' ? `The hatch opened just a crack, and out came the sound of... a hundred and ONE of something? That's another story. You did it in ${clock(sum.secs)}!` : end === 'sunrise' ? `The sun came up on everybody you ever met, all dancing to the Ant King's lullaby. And Mumbles remembered your name. Thank you for playing! You did it in ${clock(sum.secs)}!` : end === 'duet' ? `One piano, two friends, and one very happy crab. Then: knock, knock! It's an invitation, and it's from EVERYBODY... You did it in ${clock(sum.secs)}!` : end === 'musicbox' ? `The hundred islands aren't floating in a sea at all. They're the PINS on one enormous golden music box... and somebody has just turned the handle! You did it in ${clock(sum.secs)}!` : end === 'grandpa' ? `There wasn't any baddie. It was Grandpa Beekeeper, with his radio tuned to the CLOUDS! And now something enormous is singing back... You did it in ${clock(sum.secs)}!` : end === 'clock' ? `Up the wet paint to the very last corner... and out of the smudge crawled a lot of little clock hands, ticking BACKWARDS. You did it in ${clock(sum.secs)}!` : end === 'tear' ? `Out of the spout, and straight through a rip in the SKY! Now everything's flat, and drawn on squared paper... You did it in ${clock(sum.secs)}!` : end === 'shrunk' ? `POP! Out came the plug... and the shrink-ray went the WRONG WAY! You're smaller than a sugar grain, inside a drop of syrup. And there are lights in here... You did it in ${clock(sum.secs)}!` : end === 'party' ? `They were never locking anybody up. It was Captain Taffybeard's surprise birthday! You did it in ${clock(sum.secs)}!` : end === 'dawn' ? `You're on the pier, and all the mail got through! But those soggy blueprints came from a tiny house... in OUR barn? You did it in ${clock(sum.secs)}!` : N.MAPS[R.nestOf(level)].window ? `The Burglar was never stealing. He was keeping watch! There are SIX glowing sea monsters out in the fog... You did it in ${clock(sum.secs)}!` : N.MAPS[R.nestOf(level)].pieces ? `The King is asleep at last, and the ants say sorry. They only took your candy because somebody has been taking THEIRS… You did it in ${clock(sum.secs)}!` : `Whoosh, ${NEST_WHOOSH[R.nestOf(level)] ?? 'up, up and out'} with all ${N.CANDIES} candies in ${clock(sum.secs)}!`;
  $('endLine').textContent = `${whoosh}${N.MAPS[R.nestOf(level)].look === 'vault' ? ' But the bees\' gold is gone, and who was THAT in the tiny wig?' : ''} ${sum.caught ? `The ${N.MAPS[R.nestOf(level)].feast ? 'ants' : N.MAPS[R.nestOf(level)].night ? 'night watch' : N.MAPS[R.nestOf(level)].nap ? 'sleepwalkers' : N.MAPS[R.nestOf(level)].ink ? 'doodles' : N.MAPS[R.nestOf(level)].drop ? 'bubble clumps' : N.MAPS[R.nestOf(level)].toy ? 'toys' : N.MAPS[R.nestOf(level)].wet ? { wreck: 'crabs', whale: 'barnacles', whirl: 'gulls' }[N.MAPS[R.nestOf(level)].look] ?? 'pirates' : N.MAPS[R.nestOf(level)].bees ? 'bees' : 'ants'} caught you ${sum.caught === 1 ? 'once' : `${sum.caught} times`}.` : 'And nobody ever caught you!'}${sum.stars < 3 ? ` For 3 stars, get caught ${N.STAR_CAUGHT[0]} times at most.` : ''} You found ${sum.cubes} of ${sum.allCubes} sugar cubes.${embedded ? ' Your farm gets a reward!' : ''}`;
  if (!embedded && UNDER[N.MAPS[R.nestOf(level)].look]) $('endLine').textContent += ` ${UNDER[N.MAPS[R.nestOf(level)].look][1]}`;
  $('endStars').innerHTML = `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>`;
  $('nextBtn').hidden = embedded || R.nextPage(level) < 0;
  $('againBtn').textContent = 'Play again';
  endAt = performance.now() + 500;
}

/** Tower levels show the tower dock; Ant Raid levels show the insects and the Dig button. */
/** What to call whoever's coming, one or lots, and what they're after. */
const foe = () => round.level.foe ?? (round.level.hive ? 'bee' : 'ant'), foes = () => round.level.foes ?? `${foe()}s`, goods = () => round.level.goods ?? 'candies';
function setMode() {
  const raid = R.isRaid(round), letters = round.level.letters;
  document.body.classList.toggle('raid', raid);
  scene.digging = false;
  bonks = 0;
  $('towers').hidden = raid;
  $('waveBtn').hidden = raid;
  $('insects').hidden = !raid;
  $('digBtn').hidden = !raid || !round.level.tunnels;
  $('candyStat').title = letters ? 'Letters at the farmer\'s door' : round.level.goods ? `${goods()[0].toUpperCase()}${goods().slice(1)} still safe` : raid ? 'Candies your ants have carried home' : 'Candies still in your basket';
  $('candyWord').textContent = round.level.word ? round.level.word : letters ? 'LETTERS' : raid ? 'HOME' : goods().toUpperCase();
  $('sugarStat').title = raid ? 'Crumbs, to send ants (they come back when the ants get home)' : 'Sugar cubes, to build and upgrade towers';
  $('sugarWord').textContent = raid ? 'CRUMBS' : 'SUGAR';
  if (raid) buildInsects();
  $('trickBtn').hidden = !round.level.trick;
  $('ringBtn').hidden = !round.xmas;
  trayTab = 0; trayCount = 1;
  $('dock').classList.toggle('many', round.level.trays === 'all');
  $('trayTabs').hidden = round.level.trays !== 'all';
  for (const b of $('towers').children) b.title = `${R.TOWERS[b.dataset.kind].name}: ${sayOf(round, b.dataset.kind)}`;
}
// The Everything Horde: too many towers for one row, so there's a tab for each tray.
let trayTab = 0, trayCount = 1;
/** The towers to show in the dock now. */
const inDock = (s) => (s.level.trays === 'all' ? TRAYS[trayTab].kinds : R.TOWER_KINDS.filter((k) => R.towerKinds(s).includes(k)));
function openTray(i) { trayTab = i; scene.picked = null; status(`${TRAYS[i].icon} ${TRAYS[i].name}`, 1600); sound.play('tick'); hud(); }
function trayHud(s) {
  const n = traysOpen(s);
  if (n > trayCount) { trayCount = n; trayTab = n - 1; scene.picked = null; status(`A new tray! ${TRAYS[trayTab].icon} ${TRAYS[trayTab].name}`, 3600); }
  if ($('trayTabs').children.length !== n) $('trayTabs').replaceChildren(...TRAYS.slice(0, n).map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.textContent = t.icon; b.title = t.name; b.setAttribute('aria-label', t.name); b.onclick = () => { openTray(i); b.blur(); }; return b; }));
  [...$('trayTabs').children].forEach((b, i) => b.classList.toggle('on', i === trayTab));
}
let tipTalk = 0; // (The Tipping: what to say once the ground stops moving)
let bonks = 0; // ants bonked since a candy last got home (for a hint)

/** The first hint of a level: says what's different about its towers. */
function startTip(s) {
  if (R.isRaid(s)) return s.level.start && s.level.plain ? s.level.start : RAID_TIPS[s.level.name] ?? 'Pick a path, then send your ants!';
  if (s.level.start) return s.level.start;
  if (s.level.noBuild) return 'Tap a tower to upgrade it';
  if (s.level.melt) return 'Rain melts lollipops! ☂️ An umbrella keeps the towers next to it dry';
  if (s.ride) return 'You can build on the giant snail! 🐌 Pick a tower, then tap a saddle';
  if (s.level.look === 'river') return 'A syrup river! One bridge. 🌉 Tap the bridge when ants are on it: splash!';
  if (s.level.look === 'clever') return 'These ants remember where they got popped! 🧠 New: gates, cookie crumbs and silly signs';
  if (s.level.look === 'siege') return 'Guard the fort! 🏰 Ladders, battering rams and catapults are coming. Tap the gate to open it';
  if (s.level.look === 'endless') { const b = records()[level]; return b ? `Record: ${clock(b.secs)} and ${b.popped} ants squashed! Can you beat it? 🏆` : 'Build first, then send them. They\'ll never stop! You can keep building 🐜'; }
  if (s.level.look === 'nighthorde') return 'It\'s dark! 🌙 Lantern Lollies help towers see. Hold out till the sun comes up!';
  if (s.level.look === 'double') return 'TWO giant anthills! 😮 Guard both sides of your candy!';
  if (s.level.look === 'moonhorde') return 'A horde on the moon! 🌝 Turn it with the arrows, and look for the hills';
  if (s.level.piles) return 'Three anthills, four baskets! 🧺 When one\'s empty, they go on to the next!';
  if (s.level.look === 'horde') return 'That is one BIG anthill! 😮 Three doors, one river. Tap the bridge to dunk them';
  if (s.craters) return 'Hardly any gravity! 🌙 Ants leap from crater to crater. Build on a crater to plug it!';
  if (s.level.waltz) return 'Three black holes pull each other together! 💫 The one that eats most pulls hardest. Tap a tummy for a burp!';
  if (s.gulps) return 'The black hole slurps up ants! 😴 Tap its tummy to make it burp them out where the arrow points!';
  if (s.holes) return 'Ants jump through the swirls! 🌀 Tap the blue one with the arrows to move it. Make them walk past your towers!';
  if (s.rings) return 'Towers ride the rings! 🪐 They turn while the ants walk. Tap ↻ to turn a ring the other way!';
  if (s.globe === 'ball') return 'It\'s round! Drag to spin it. 🌕 Ants go whichever way is shorter, so make one way longer!';
  if (s.globe === 'donut') return 'A giant donut! 🍩 Drag to spin it. Ants love the short way, around the hole!';
  if (s.level.rocket) return 'The ants built a rocket! 🚀 Your candy is the fuel. When it puffs, they all rush along!';
  if (s.level.floaty) return 'We\'re flying! 🚀 When the gravity goes off, ants float over your walls. Hits push them back!';
  if (s.grow) return 'Pink makes things BIG, blue makes them tiny. Towers too! Tiny ants slip through little gaps';
  if (s.level.look === 'court') return 'The candy is at the top of the steps! 🏛️ Put Wax Shields by the stairs. Boing!';
  if (s.heights) return 'The candy is on top of the cake! 🎂 Ants use the stairs. Towers higher up see further';
  if (s.level.fall) return 'Everything\'s falling! Build on the furniture. The dots show where ants will float';
  if (s.level.open) return 'No path! Ants walk round your towers. Make them a long way round!';
  if (s.level.tip) return 'A nice, normal picnic. Nothing odd here. Pick a tower!';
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
  // Ant Raid
  'Now YOU are the ants! Grab the candy.',
  'Pick the quiet path!',
  'Dig a tunnel under the towers!',
  'Fire ants chew towers up!',
  'Leaf ants block the lollipops!',
  'Flying ants skip the path!',
  'Beetles carry two and shrug off hits!',
  'Three ways to go. Which is best?',
  'Digger ants pop under the ground!',
  'Sneaky ants in the dark!',
  'Tiny ants wear out jawbreakers!',
  'A long path. Dig three tunnels!',
  'Jelly ants split in two!',
  'A big sugar fort. Use everything!',
  'Every insect. The great raid!',
  // The Underneath
  'A nice, normal picnic. Or is it?',
  'Your towers are the maze!',
  'Rain melts lollipops! Bring umbrellas.',
  'Slow snails, slippery slime, and one big ride.',
  'Down, down, down, on falling furniture!',
  'Pink makes things big. Blue makes them tiny!',
  'A basket on top of a cake!',
  'What are the ants building?',
  'Hold on tight! The gravity keeps going off.',
  'A round world! Ants come both ways round.',
  'Around the outside, or through the hole?',
  'Your towers ride the rings, round and round!',
  'Into one swirl, out of another!',
  'Giant leaps, from crater to crater.',
  'It\'s sleepy, it\'s hungry, and it burps.',
  'Three little black holes, dancing closer...',
  'One bridge. Until they find another way...',
  'They remember. So you have to be sneaky!',
  'Rams, ladders and catapults against your fort!',
  'The biggest anthill in the world. So. Many. Ants.',
  'Ants as big as you! Get all the candy back.',
  'They never, ever stop. How long can you last?',
  'It\'s dark! Hold out until the sun comes up.',
  'A giant anthill at each end, and you\'re in the middle!',
  'They\'re coming all the way round the moon!',
  'Three anthills. Four baskets. Good luck!',
  'Dress up as an ant, and march past the teachers. Don\'t stop!',
  'All aboard! Ride the mine carts, pull the levers, and DUCK!',
  'Dark, sticky and full of syrup. And who\'s that in the lake?',
  'So this is where the hordes come from! Run when the band plays.',
  'The Ant King can\'t sleep. Can you find his music box?',
  // Arc 1: The Wax Tax
  'Bees took the ants\' candy! Now the ants are on your side.',
  'Bees fly right over the wall. Pull them down!',
  'Bees up on the bridges, ants down below!',
  'Judge Hornet moves the candy!',
  'Sneezy pollen and wax armor! Achoo!',
  'Help the ant couriers post their stamps!',
  'Tow bees and their big wax chests!',
  'Up the honeycomb stairs! Bounce the bees back down',
  'Lanterns out! Catch the sneaky Receipt Moths',
  'Tap your basket to send out candy-ant decoys!',
  'The big trial! Five stamps in the Queen\'s gavel box 👑',
  'Climb the vines, bounce on dewdrops, and glide!',
  'Ride the honey-tubes, and learn to read bee writing',
  'Put on a Buzz-Mask, and only move while they sing',
  'Melt the amber doors. But where did all the gold go?',
  'Foxes and raccoons in the moonlight! Freeze them with spotlights',
  'Pee-yew! Blow the stink clouds back at the skunks',
  'Opossums play dead, then run. Ta-da!',
  'They\'re stealing the laundry! Or... are they?',
  'Now help the raccoons! Keep the owls and crows away',
  'Four critters, one real sack. Fool the owls!',
  'Sew short cuts over the mud with giant buttons',
  'Sneak the Burglar\'s letters past the sleepy owls',
  'Parachutes! Don\'t let the crows poke holes in them',
  'Owls from every side! Don\'t let the crows pull the plug',
  'The big foggy night! Get twelve panels to the barn 🌫️',
  'Play dead, and the owls look right past you',
  'Zip along the washing lines and float down on a parachute',
  'Pull the clapping levers and drop cake on the crows!',
  'Odd socks, glowing jars, and something out in the fog...',
  'Ahoy! Floating buoys, and stamps for everybody',
  'The tide goes out, the tide comes in. Mind your towers!',
  'Bees that dive! Find them with a lighthouse',
  'Guard a barge that won\'t sit still',
  'Plant a flag, and Captain Taffybeard fires at it!',
  'Pop the bubble subs. And mind the jellyfish: brrr!',
  'Sort the Kraken\'s mail. Three right is a BIG HUG!',
  'Something\'s up with Charybdis\'s tummy...',
  'Scylla\'s heads are the bridges. Tickle, tickle... ACHOO!',
  'Warm the shivery ones, right through a storm',
  'Whirlpool, dragons, and three docks. The big harbor!',
  'Climb the rocking shipwreck, and mind the barrels!',
  'Bounce about inside a sleepy whale. Who\'s that humming?',
  'Turn the valves, roll the pearls, and whoosh down the slides',
  'Hide in a barrel. What are those pirates up to?',
  'Rafts, jellyfish and sneezy noses, all the way up to the pier',
  'Wind-up mice! They stop dead when their key runs down',
  'Just an easy one on the kitchen table. ZAP!',
  'Build a robot\'s brain, out of three picture cards',
  'Blow them right off the end of a ruler',
  'Tiptoe! Loud towers wake up a VERY big kitten',
  'Stretch rubber bands between the cookie tins. TWANG!',
  'Toys like statues, till somebody winds them up',
  'Bees on coat-hangers. Each one guards one side',
  'Bonk a present, and BOING!',
  'Keep the shrink-ray cool, and mind the toy turrets',
  'A giant board game, with giant sugar dice!',
  'Ride the button lifts, and tiptoe past the teddy bears',
  'Swinging weights, big gears, and cuckoos. DUCK!',
  'Roll giant yarn into bridges. And don\'t wake HER!',
  'BOING on giant cards, all the way up to the red plug',
  'A market in a drop of syrup! Tiny ones left, big ones right',
  'Magnets pull each crystal to its own stall',
  'Splash the foam, and it swells into a wall!',
  'Split two-colour jellies with a prism, then sort them',
  'Round and round a giant sugar blob. Pull them off in time!',
  'Switch the gates like a railway. Which stall\'s open?',
  'Tiny tourists in bubble helmets, and all their suitcases',
  'Bounce everybody over the stuck booths, up the spout',
  'Something huge breathes in... Hold those gates!',
  'Keep a very tickly nose happy',
  'Warm, FIZZ, STEAM! The stalls keep sliding about',
  'So floaty! Cling to sticky walls, and TWANG off them',
  'Shrink to slip through the bars, puff up to press the buttons',
  'Fly through fizz rings, all the way up with a baby dragon',
  'Ants that are only outlines. Paint them in!',
  'Draw walls with a crayon, and send them the long way',
  'Paper cranes that fold up and fly at the dotted line',
  'Chalk dust turns your towers white. Get the ink!',
  'Your towers go sliding off on wet paint',
  'Tangled scribbles that want all three colours',
  'The oldest page: towers only see in straight lines',
  'A giant rubber badger! Draw walls in his way',
  'Fold the page, and towers reach both halves',
  'A dark smudge on the last page. Who can help?',
  'The whole page turns over, and ghosts show through',
  'Jump on paint jars to colour the platforms in',
  'Duck on a dotted line, and the paper town folds up',
  'RUN! A giant pink rubber is tidying up behind you',
  'The oldest page of all. Every jump swaps the blocks',
  'Bump the hair-dryers, and climb the wet paint',
  'Shhh! Don\'t pop the sleepwalkers. WAKE them up',
  'Sloths walk backwards, off with your candy',
  'Humming moflins! Bounce a sunbeam at them',
  'Pop the Zzz bubbles, and make some toast',
  'Every tower you build comes back as a dino',
  'Mama Dino\'s stomps wake everybody in her way',
  'Turn the mirrors, and light up the whole valley',
  'Your basket\'s empty! Get all ten candies back',
  'Every other wave runs backwards',
  'All your old friends, in pajamas. Ring the dawn bell!',
  'The biggest conga line ever, under a purple moon',
  'Un-squash the apples, and team up with your echo',
  'Tiptoe over Mama\'s tummy, and bounce on the socks',
  'Everybody asleep, or everybody awake? You choose',
  'Float down, sing to the acorn, and see who\'s home',
  'Hang up a wind chime, and steer a baby whale',
  'Catch the storm-sheep\'s lightning on a rod',
  'Build a feather duster on a whale\'s back',
  'Drag the flower, and lead the babies to mama',
  'Hide your chimes from moths, under dark clouds',
  'Bounce the pirate airships out of the way',
  'Grandpa Cumulus only hears three chimes at once',
  'High, middle and low: three skies in one',
  'Lasso the lightning, and clear the sky of fleas',
  'Untangle the clouds, and get everybody to the arch',
  'Build on the backs of three colossal whales',
  'Balloon baskets, big sails, and a pirate deck',
  'Bounce on a sheep, get frizzy, and ZAP!',
  'Ting a tuning fork, and the teacups move',
  'Four brass lenses, and one enormous secret',
  'Clacksworth\'s bouncing notes: net them as they land',
  'A drum keeps time, and playing on the beat counts double',
  'A honeycomb! Turn the beetles, and light up the notes',
  'Pick who plays: ants, bees or kazoo foxes',
  'What a lovely concert. What could go wrong?',
  'Two tuning forks make a string. TWANG!',
  'Thirsty sponges, and only two colours will pop them',
  'Keep the golden strings away from the scissors',
  'He\'s sorry! And he\'s lending you his claws',
  'All six acts, all at once, on a honeycomb',
  'Win back every instrument, and every colour',
  'Golden forks. Jump on the shimmer, and FLY',
  'Ride the puffs from do, re, mi to the top',
  'Clock hands, pendulums, and four bits of a song',
  'Not a sound, not a colour. Find the four bells',
  'Powder puffs, wigs, and a crab who needs a friend',
  'One tower from every adventure, in party hats',
  'The whistle blows, and all your towers move round',
  'Send runners to grab the sandwiches first',
  'Who\'s in the candyfloss? Shine a light on them',
  'Build on a giant wedding cake that spins',
  'A new team, and new towers, every two waves',
  'Tide in, tide out, and a crayon to scribble with',
  'Snap 24 silly poses before the picnic\'s over',
  'He\'s royal, he\'s never full, and he likes pickles',
  'Two trays of towers, till the dinner bell rings',
  'One hundred tables, two whales and a drawbridge',
  'A run over the sunny hills, with every toy you\'ve got',
  'Nine doors to nine old places, all in one dash',
  'A trail of pickle crumbs, and something mossy',
  'Everybody\'s here, and the sun\'s coming up',
];
const RAID_TIPS = {
  'Burglar\'s Confession': 'Now you\'re the critters! 💌 Tiptoe past the sleepy owls with letters. Pick a path, dig a tunnel, and go',
  'Your Turn, Ants!': 'Now you\'re the ants! 🐜 Tap an ant below to send it for the candy',
  'Pick a Path': 'Two paths! Tap a path to send your ants that way',
  'Dig Under': 'Tap Dig, then tap the path by the towers. Ants go under!',
  'Fire Ants Chew': 'Fire ants 🔥 chew up towers next to the path!',
  'Leafy Cover': 'Leaf ants 🍃 hide behind their leaf. It takes the first hits',
  'Flying Visit': 'Flying ants fly straight over the grass!',
  'Beetle Bash': 'Candy beetles: lollipops bounce off, and they carry 2!',
  'Which Way?': 'Three paths! The middle one is short… and busy',
  'Dig Dig Dig': 'Digger ants pop under the ground as they go',
  'Night Raid': 'Night time 🌙 Sneaky ants are hard to spot. Mind the lantern!',
  'Jawbreaker Road': 'Jawbreakers on the path bonk ants. Tiny ants use them up!',
  'Burrow Town': 'A long, long path. Dig three tunnels!',
  'Jelly Rush': 'Jelly ants split into two jelly beans when bonked!',
  'Sugar Fort': 'A big fort! Pick your ants, your path and your tunnels',
  'The Great Raid': 'Every insect! The great raid. Go go go!',
};
const INSECT_SHORT = { possum: 'Opossum', skunk: 'Skunk', tiny: 'Tiny', worker: 'Worker', runner: 'Speedy', soldier: 'Big', leaf: 'Leaf', fire: 'Fire', digger: 'Digger', flyer: 'Flying', beetle: 'Beetle', sneaky: 'Sneaky', jelly: 'Jelly' };
/** One level on the list: its number, its name, and your stars. */
function levelCard(L, i) {
  const b = document.createElement('button');
  b.className = 'lv';
  b.type = 'button';
  b.disabled = !unlocked(i);
  const best = progress.best[i] ?? 0;
  const tag = R.tagOf(i); // (so you can spot the hordes, and the ones inside the anthill)
  b.innerHTML = `<b>${R.labelOf(i)}. ${L.name}</b>${tag ? `<em class="${tag.kind}">${tag.icon} ${tag.text}</em>` : ''}<span>${b.disabled ? (L.extra || L.empire || L.show ? `🔒 Beat level ${R.labelOf(L.after)}` : '🔒 Beat the one before') : `${L.blurb ?? BLURBS[i] ?? ''}${recordLine(i)}`}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
  b.onclick = () => start(i);
  return b;
}
/** The Emperor's 500 (twenty lands of twenty-five) and The Deep Down (eight more), each land folded away under its own heading till you tap it. */
let landOpen = -1, landHeads = [];
function empireCards(L, i) {
  const land = R.landOf(i), first = R.landOf(i - 1) !== land, out = [];
  if (first && !land) {
    const h = document.createElement('div'); h.className = 'lvhead';
    h.innerHTML = 'The Emperor\'s 500 👑<small>Twenty lands, and 25 levels in every one. Start in any land you like!</small>';
    out.push(h); landHeads = [];
  }
  if (first && land === OLD_LANDS) {
    const h = document.createElement('div'); h.className = 'lvhead';
    h.innerHTML = 'The Deep Down 🔦<small>Eight more lands, all the way to level 1,000! Look for 🔦: down the hole you go</small>';
    out.push(h);
  }
  if (first) {
    let size = 1; while (R.landOf(i + size) === land) size += 1;
    const P = LANDS[land], got = Array.from({ length: size }, (_, k) => progress.best[i + k] ?? 0).reduce((a, b) => a + b, 0), h = document.createElement('button');
    const count = (kind) => Array.from({ length: size }, (_, k) => R.tagOf(i + k)?.kind).filter((q) => q === kind).length, dens = count('den'), hordes = count('horde');
    h.className = 'lvhead land'; h.type = 'button'; h.ariaExpanded = String(landOpen === land);
    h.innerHTML = `${P.icon} ${P.name}<small>${P.say} · Levels ${R.labelOf(i)} to ${R.labelOf(i + size - 1)} · ${got} of ${size * 3} ★${hordes ? ` · 🐜 ${hordes} horde${hordes > 1 ? 's' : ''}` : ''}${dens ? ` · 🔦 ${dens} under the anthill` : ''}</small>`;
    h.onclick = () => openLand(landOpen === land ? -1 : land);
    landHeads.push({ h, cards: [] }); out.push(h);
  }
  const b = levelCard(L, i); b.hidden = landOpen !== land; landHeads[land].cards.push(b); out.push(b);
  return out;
}
function openLand(land) {
  landOpen = land;
  landHeads.forEach(({ h, cards }, k) => { h.ariaExpanded = String(k === land); for (const b of cards) b.hidden = k !== land; });
  landHeads[land]?.h.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
}
/** The way in, at the top of the list: to the land you were last in. */
function empireDoor() {
  const b = document.createElement('button'), at = Math.max(0, R.landOf(level));
  b.className = 'lv'; b.type = 'button'; b.innerHTML = '<b>👑 All the way to 1,000!</b><span>28 lands! Wasps, the Emperor, and lots more anthills to sneak into</span>';
  b.onclick = () => openLand(at);
  return b;
}
/** The places after level 1,000: a heading each, and six sneaking levels. The secret one only says how to wake it up. */
function showCards(i) {
  const out = [], first = R.showOf(i - 1) !== R.showOf(i), P = PLACES[placeOf(R.nestOf(i))], h = document.createElement('div'); h.className = 'lvhead';
  if (first && P.babies && !unlocked(i)) { const more = P.babies - progress.nestExtra.babies.length; h.innerHTML = `??? 🤫<small>Shhh! It's a secret place. Find ${more} more baby ant${more === 1 ? '' : 's'} to wake it up. They hide in secret rooms</small>`; return [h]; }
  if (P.babies && !unlocked(R.NESTS[P.from])) return [];
  if (P.hole && !unlocked(i)) return []; // (what's under it is a secret too)
  if (first) { h.innerHTML = `${{ dino: '🦕', tent: '🎪', rocket: '🌙', blocks: '🍼', burrow: '🌍' }[P.art]} ${P.name}<small>${{ dino: 'Past level 1,000! Ride on friendly dinosaurs', tent: 'Trapezes, cannons and clowns', rocket: 'One hop goes up, up, up', blocks: 'You woke up the secret place! BOING', burrow: 'The biggest secret of all, under everywhere' }[P.art]}</small>`; out.push(h); }
  out.push(levelCard({ name: nameOf(i), ...R.cardOf(i) }, i));
  return out;
}
/** The Dragon Castles. They're not on the list at all till he's been asked, and then only as far as he's got. */
function castleCards(i) {
  if (!unlocked(i)) return [];
  const out = [], k = R.castleOf(i), C = CASTLES[Math.floor(k / PER)];
  if (!k) { const b = document.createElement('button'); b.className = 'lv world'; b.type = 'button'; b.innerHTML = '<b>🐉 Dragon Mountain</b><span>Seven castles, and a baby dragon in every one</span>'; b.onclick = () => openMountain(); out.push(b); }
  if (k % PER === 0) { const h = document.createElement('div'); h.className = 'lvhead'; h.innerHTML = `${C.icon} ${C.name}<small>Find ${C.baby}, the baby dragon</small>`; out.push(h); }
  out.push(levelCard(R.cardOf(i), i)); return out;
}
/** And the way in to the map of everywhere the farmer sneaks about. */
function worldDoor() {
  const b = document.createElement('button');
  b.className = 'lv world'; b.type = 'button'; b.innerHTML = `<b>🌍 World map</b><span>Walk to all ${NEST_COUNT} sneaking levels, in ${PLACES.length} places. ${SECRETS.length} of them are SECRET 🤫</span>`;
  b.onclick = () => openWorld();
  return b;
}
function showLevels() {
  paused = playing && !endAt && $('end').hidden;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = playing ? 'Back to the ants' : `Let's go! (${nameOf(level)})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = !paused;
  $('startBtn').textContent = 'Keep going';
  // (The Christmas level's at the very end of the list, but it's open to everybody: so there's a way in at the top as well.)
  const treat = R.ORDER.filter((i) => i && R.alwaysOpen(i) && i < R.EMPIRE_AT).map((i) => { const b = document.createElement('button'), L = R.LEVELS[R.levelOf(i)]; b.className = 'lv'; b.type = 'button'; b.innerHTML = `<b>🎄 ${L.name}</b><span>${L.blurb}</span>`; b.onclick = () => start(i); return b; });
  $('levels').replaceChildren(worldDoor(), ...treat, empireDoor(), ...R.ORDER.flatMap((i) => {
    if (R.isEmpire(i)) return empireCards(R.cardOf(i), i);
    if (R.castleOf(i) >= 0) return castleCards(i);
    if (R.showOf(i) >= 0) return showCards(i);
    const L = R.LEVELS[R.levelOf(i)] ?? { name: nameOf(i), sneak: true }, out = [];
    if (L.extra) return [levelCard(L, i)]; // (in between: it's still the same adventure, so no heading)
    if (i === R.NESTS[1]) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Under the anthill 🔦<small>There\'s a trapdoor in the Queen\'s Hall, and it goes down and down</small>';
      out.push(h);
      if (unlocked(NEST) && !embedded) {
        const m = document.createElement('button');
        m.className = 'lv'; m.type = 'button';
        m.innerHTML = '<b>🗺️ Walk around the anthill</b><span>A door to every place down there</span>';
        m.onclick = () => openPlace(0);
        out.push(m);
      }
    }
    if (i === NEST) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Down the hole 🕳️<small>You\'re the farmer now! Run, jump, hide and sneak the candy back</small>';
      out.push(h);
    }
    if (L.raid && !R.LEVELS[i - 1]?.raid) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Ant Raid: now you\'re the ants! 🐜<small>Pick your insects, pick the path, dig tunnels, and carry the candy home</small>';
      out.push(h);
    }
    if ((L.open || L.tip) && !L.hive && !(R.LEVELS[i - 1]?.open || R.LEVELS[i - 1]?.tip)) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Underneath 🫖<small>There\'s another world under the picnic, and it has no paths</small>';
      out.push(h);
    }
    if (L.globe === 'ball' && i < NEST) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Candy space 🪐<small>Whole worlds to spin around</small>';
      out.push(h);
    }
    if (L.river && !R.LEVELS.slice(0, i).some((o) => o.river)) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The big boards 🏰<small>More room, cleverer ants, and all sorts of ways to trick them</small>';
      out.push(h);
    }
    if (i === NEST + 1) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'More hordes! 🐜🐜🐜<small>New kinds of ants, new places, and one horde that never ends</small>';
      out.push(h);
    }
    if (i === R.NESTS[N.HOMES]) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Up to the Queen Bee\'s vault 🌱<small>You\'re the farmer again! Climb, glide and sneak to find out who emptied it</small>';
      out.push(h);
    }
    if (i === R.NESTS[N.HOMES + 8]) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Under the sea 🤿<small>You\'re the farmer again! Bounce, slide and swim, all the way up to the pier</small>';
      out.push(h);
    }
    if (i === R.NESTS[N.HOMES + 4]) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'Creep through the night 🧦<small>You\'re the farmer again! Sneak after the Night Shift, all the way up to the Burglar\'s attic</small>';
      out.push(h);
    }
    if (L.hive && !R.LEVELS[R.levelOf(i) - 1]?.hive) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Wax Tax 🐝<small>Those big yellow eyes were a tiny bee in giant goggles! Team up with the ants</small>';
      out.push(h);
    }
    if (L.moon && !R.LEVELS[R.levelOf(i) - 1]?.moon) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Midnight Tailors 🌙<small>Somebody\'s sneaking about with sacks of golden wax. But why?</small>';
      out.push(h);
    }
    if (L.toy && !R.LEVELS[R.levelOf(i) - 1]?.toy) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Toybox Coup 🧸<small>Every toy in the loft has woken up, and they\'ve built something brass...</small>';
      out.push(h);
    }
    if (L.feast && !R.LEVELS[R.levelOf(i) - 1]?.feast) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Forever Picnic 🧺<small>One hundred picnics later, everybody you ever met has come for lunch</small>';
      out.push(h);
    }
    if (L.song && !R.LEVELS[R.levelOf(i) - 1]?.song) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Grand Orchestra of the Cracked Moon 🎻<small>It was Clacksworth all along! And all he ever wanted was a band</small>';
      out.push(h);
    }
    if (L.pod && !R.LEVELS[R.levelOf(i) - 1]?.pod) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Cloud-Whale Observatory 🐋<small>Nobody\'s a baddie up here. Hang up wind chimes, and steer the Sky Whales home!</small>';
      out.push(h);
    }
    if (L.dream && !R.LEVELS[R.levelOf(i) - 1]?.dream) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Backwards Harvest 🌙<small>Everybody\'s sleepwalking, and all the rules are inside out. Wake them. Don\'t pop them!</small>';
      out.push(h);
    }
    if (L.paper && !R.LEVELS[R.levelOf(i) - 1]?.paper) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Unfinished Margins ✏️<small>Half-drawn ants in the edge of a sketchbook. Nobody ever coloured them in!</small>';
      out.push(h);
    }
    if (L.drop && !R.LEVELS[R.levelOf(i) - 1]?.drop) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Sugar-Microbe Bazaar 🫧<small>A whole market inside one drop of syrup. Don\'t pop the shoppers, SORT them!</small>';
      out.push(h);
    }
    if (L.sea && !R.LEVELS[R.levelOf(i) - 1]?.sea) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The Saltwater Postal Service 📮<small>Somebody keeps stealing the mail boats. It must be the pirates... right?</small>';
      out.push(h);
    }
    if (L.rocket) {
      const h = document.createElement('div');
      h.className = 'lvhead';
      h.innerHTML = 'The way to space 🚀<small>The ants have been building something behind the barn</small>';
      out.push(h);
    }
    out.push(levelCard(L, i));
    return out;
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
/** The party goes on: same towers, same candy, and more guests, till it's all been eaten. */
$('partyBtn').onclick = () => { if (!R.keepPartying(round)) return; endAt = 0; result = null; $('end').hidden = true; flush(); hud(); };
$('nextBtn').onclick = () => { const next = R.nextPage(level); if (next >= 0) start(next); };
$('restartBtn').onclick = () => { if (side()) side().goBack(); else start(level); $('restartBtn').blur(); };

// ---- HUD ----------------------------------------------------------------------------------------------------

let statusTimer = 0;
/** A little picture of an ant, the way it looks on this level. */
const pics = {};
function antPic(kind) {
  const up = Boolean(round.open), key = `${kind}${up}`;
  if (!pics[key]) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 72;
    const r = Math.min(17, 9 + R.ANTS[kind].r * 0.5);
    if (kind === 'snail') { g.translate(36, 58); snail(g, 0.85, 1, 1, {}); } else if (kind === 'ram' || kind === 'catapult') { g.translate(36, 52); g.scale(0.82, 0.82); (kind === 'ram' ? ram : catapult)(g, 1, { hx: 1 }); } else if (up) { g.translate(36, 66); standingAnt(g, r * 0.88, kind, 1, { hx: 0.4 }); } else drawAnt(g, 34, 40, 0, r, kind, 1, {});
    pics[key] = c.toDataURL();
  }
  const img = new Image();
  img.src = pics[key]; img.alt = ''; img.className = 'antpic';
  return img;
}
function status(text, ms = 2200, kind = null) {
  $('status').replaceChildren(...(kind ? [antPic(kind)] : []), text);
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

const SHORT = { guard10: 'Guards', net10: 'Pollen Net', lamp10: 'Spotlight', buoy10: 'Buoy', bot10: 'Bot', sieve10: 'Sieve', paint10: 'Paint', rooster10: 'Rooster', chime10: 'Chime', drum10: 'Drum', oven: 'Oven', pickle: 'Pickle', camera: 'Camera', crew: 'Net Crew', drum: 'Drum', lens: 'Prism Lens', band: 'Bandstand', clapper: 'Bell-Clapper', fork: 'Tuning Fork', chime: 'Wind Chime', rod: 'Woolly Rod', cushion: 'Cushion', rooster: 'Rooster', pillow: 'Pillows', sunmirror: 'Mirror', toast: 'Toast Fan', pedestal: 'Echo', paint: 'Paint', foldfan: 'Fold-Fan', wheel: 'Colours', inkwell: 'Inkwell', sieve: 'Sieve Gate', magpost: 'Magnet', prism: 'Prism', amoeba: 'Amoeba', sponge: 'Sponge', blower: 'Tissues',  progbot: 'Program-Bot', rubber: 'Rubber Band', bell: 'Sleepy Bell', domino: 'Dominoes', drone: 'Drone', salt: 'Salt', magnet: 'Magnet', buoy: 'Buoy', clam: 'Clam', swirl: 'Swirly Straw', anchor: 'Kraken Hug', octo: 'Octopus', horn: 'Foghorn', bubble: 'Bubbles', postcannon: 'Post-Cannon', lighthouse: 'Lighthouse', cocoa: 'Cocoa', yarn: 'Yarn', popcorn: 'Popcorn', scarecrow: 'Scarecrow', firefly: 'Fireflies', thread: 'Thread', spot: 'Spotlight', vent: 'Fan-Vent', curtain: 'Curtain', decoybox: 'Decoy', button: 'Buttons', fizzer: 'Fizzer', caramel: 'Caramel', guard: 'Guardhouse', net: 'Pollen Net', boombox: 'Boombox', lamp: 'Sun-Lamp', snipper: 'Snippers', shield: 'Shield', fan: 'Mint Fan', cannon: 'Cannon', spinner: 'Spinner', licorice: 'Licorice', lantern: 'Lantern', honey: 'Honey', wafer: 'Wafer', umbrella: 'Umbrella', gate: 'Gate', cookie: 'Crumbs', sign: 'Silly Sign' };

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
function buildInsects() {
  $('insects').replaceChildren(...R.insectKinds(round).map((kind) => {
    const b = document.createElement('button');
    b.className = 'tw';
    b.type = 'button';
    b.dataset.kind = kind;
    b.title = `${R.ANTS[kind].name}: ${R.RAID[kind].say}`;
    const c = document.createElement('canvas');
    c.width = 88; c.height = 88;
    const name = document.createElement('span');
    name.textContent = INSECT_SHORT[kind] ?? R.ANTS[kind].name;
    const cost = document.createElement('em');
    cost.textContent = `${R.RAID[kind].cost} 🍪`;
    b.append(c, name, cost);
    b.onclick = () => { send(kind); b.blur(); };
    return b;
  }));
}
const seenInsect = {};
function send(kind) {
  if (!playing || round.phase === 'won') return;
  if (R.sendAnt(round, kind)) {
    if (!seenInsect[kind]) { seenInsect[kind] = true; status(`${R.ANTS[kind].name}: ${R.RAID[kind].say}`, 1800); }
    flush();
  } else status('Not enough crumbs yet. Wait for your ants to come home!', 1800);
  hud();
}
function toggleDig() {
  if (!R.isRaid(round) || round.phase === 'won') return;
  if (!round.tunnelsLeft) { status('No tunnels left!', 1600); return; }
  scene.digging = !scene.digging;
  if (scene.digging) status('Tap the path where you want a tunnel', 2400);
  sound.play('tick');
  hud();
}
$('digBtn').onclick = () => { toggleDig(); $('digBtn').blur(); };

function pick(kind) {
  scene.moving = false;
  scene.picked = scene.picked === kind ? null : kind;
  closePop();
  if (scene.picked) status(`${R.TOWERS[kind].name}: ${sayOf(round, kind)}. Tap the ${kind === 'jawbreaker' ? 'path' : round.level.sea ? (FLOATS.has(kind) ? 'water' : 'land') : round.level.fall ? 'furniture' : round.open ? 'ground' : 'grass'}!`, 2400);
  sound.play('tick');
  hud();
}

const DICE_SAY = ['🎲 The table tips: they walk uphill!', '🎲 A ruler moved: one path is shut!', '🎲 Bonus dominoes: TAP them!', '🎲 The kitten rolls over: fur tornado!', '🎲 Marbles everywhere!', '🎲 Sugar! +18'];
const clock = (secs) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
function hud() {
  if (side()) return; // (it does its own)
  const s = round;
  if (R.isRaid(s)) { $('spinL').hidden = $('spinR').hidden = true; return raidHud(s); }
  $('candies').textContent = s.candies;
  $('sugar').textContent = s.sugar;
  $('capStat').hidden = !s.level.most;
  for (const id of ['spinL', 'spinR']) { $(id).hidden = !s.globe && !s.rings; $(id).style.bottom = `${$('dock').offsetHeight + 24}px`; }
  for (const [id, q, plain, name] of [['spinL', 0, '◀', 'Inner'], ['spinR', 1, '▶', 'Outer']]) {
    const say = s.rings ? `${s.rings[q].speed > 0 ? '↻' : '↺'}<small>${name}</small>` : plain;
    if ($(id).dataset.say !== say) { $(id).dataset.say = say; $(id).innerHTML = say; $(id).className = s.rings ? `spin flip ring${q}` : 'spin'; $(id).setAttribute('aria-label', s.rings ? `Turn the ${name.toLowerCase()} ring the other way` : q ? 'Spin right' : 'Spin left'); }
  }
  if (s.level.most) $('towersLeft').textContent = R.towersLeft(s);
  $('lvlName').textContent = `${R.labelOf(R.pageOf(s.levelIndex))}. ${s.level.name}`;
  const best = s.level.endless && records()[level];
  $('waveLine').textContent = s.xmas && s.wave + (s.phase === 'wave' ? 0 : 1) <= s.waves ? `Day ${s.wave + (s.phase === 'wave' ? 0 : 1)} of ${s.waves}${s.phase === 'wave' ? '' : ' next'}` : s.encore ? `Encore ${s.wave - s.encore.after + (s.phase === 'wave' ? 0 : 1)}: ${s.encore.name}` : s.level.rocket ? `Countdown: ${s.waves - Math.max(0, s.wave - (s.phase === 'wave' ? 1 : 0))}` : s.phase === 'wave' ? `${s.waves > 1 ? `Wave ${s.wave} of ${s.waves}` : 'Go!'}${R.holdLeft(s) != null ? ` · hold out ${clock(Math.ceil(R.holdLeft(s)))} more!` : R.isEndless(s) ? ` · ${clock(s.endT)} · ${R.tallied(s)} ${s.level.tally ?? 'squashed'}${best ? ` · 🏆 ${clock(best.secs)}` : ''}` : R.isHorde(s) ? ` · ${s.ants.length + s.queue.length} ants left` : ''}` : s.wave < s.waves ? s.waves > 1 ? `Wave ${s.wave + 1} of ${s.waves} next` : 'One wave. It never ends!' : `Wave ${s.wave} of ${s.waves}`;
  if (s.level.feast) feastHud(s);
  $('trayBtn').hidden = !s.level.trays || s.level.trays === 'all';
  if (s.level.trays === 'all') trayHud(s);
  const coming = s.phase === 'build' ? R.nextWave(s) : [], next = s.xmas ? coming.slice(0, 3) : coming; // (the song gets very long)
  if (s.xmas) { $('ringBtn').disabled = !canRing(s); $('ringBtn').textContent = `💍 Ring! ×${s.xmas.rings}`; }
  const line = next.map((g) => `${g.count} ${antWord(g.kind)}`).join(' · ') + (next.length ? windWord(s) : '') + (s.phase === 'build' && s.wave === s.waves - 1 && s.level.endless ? s.level.tally ? 'The BIG one! How long can you hold out?' : 'EVERY ant there is. How long can you hold out?' : s.phase === 'build' && s.wave === s.waves - 1 && s.level.hold ? `The BIG one! Hold out for ${clock(s.level.hold)}` : '');
  if ($('nextLine').dataset.line !== `${s.open}${line}`) {
    $('nextLine').dataset.line = `${s.open}${line}`;
    $('nextLine').replaceChildren(...next.flatMap((g, i) => [i ? ' · ' : '', antPic(g.kind), `${g.count} ${antWord(g.kind)}`]), next.length ? windWord(s) : line);
  }
  $('waveBtn').disabled = !R.canSendWave(s) || scene.tipping;
  $('waveBtn').textContent = scene.tipping ? (scene.folding ? 'Home!' : 'Whoaaa!') : s.phase === 'wave' ? 'Here they come!' : s.xmas ? `Day ${s.wave + 1}!` : s.wave === 0 ? (s.level.escort ? 'Set off!' : s.level.foes ? 'Ready!' : s.level.hive ? 'Send the bees!' : 'Send the ants!') : 'Next wave!';
  const docked = inDock(s);
  for (const b of $('towers').children) {
    b.classList.toggle('on', scene.picked === b.dataset.kind);
    b.classList.toggle('poor', s.sugar < R.TOWERS[b.dataset.kind].cost || R.towersLeft(s) < 1);
    b.hidden = !docked.includes(b.dataset.kind);
  }
  if (scene.selected) placePop();
}

/** The Long Fall: which way the next wave's wind blows. */
function windWord(s) {
  if (!s.level.winds) return '';
  const w = R.windOf(s);
  if (w.turns) return ' · wind ↔ keeps changing';
  return w.force ? ` · ${Math.abs(w.force) > 1 ? 'strong ' : ''}wind ${w.force > 0 ? '→' : '←'}` : ' · no wind';
}

function raidHud(s) {
  $('candies').textContent = `${s.stolen}/${s.goal}`;
  $('sugar').textContent = s.crumbs;
  $('capStat').hidden = true;
  $('lvlName').textContent = `${R.labelOf(R.pageOf(s.levelIndex))}. ${s.level.name}`;
  $('waveLine').textContent = s.phase === 'plan' ? 'Plan your raid!' : `${clock(s.raidT)}  ·  ★★★ by ${clock(s.level.par)}`;
  const ways = R.raidRoutes(s).length;
  delete $('nextLine').dataset.line;
  $('nextLine').textContent = s.phase === 'plan' ? [ways > 1 ? 'Tap a path to pick it' : '', s.tunnelsLeft ? 'Dig tunnels' : '', s.level.letters ? 'Send critters' : s.swap ? `Send ${foes()}` : 'Send ants'].filter(Boolean).join(' · ') : listLine(s);
  if (s.level.trick) { const on = trickOn(s), b = $('trickBtn'); b.disabled = !canTrick(s); b.classList.toggle('on', Boolean(on)); b.textContent = !on && s.swap.rest > 0 && s.phase === 'raid' ? `${s.level.trick.label} ${Math.ceil(s.swap.rest)}` : s.level.trick.label; }
  for (const b of $('insects').children) b.classList.toggle('poor', !R.canSend(s, b.dataset.kind));
  $('digBtn').textContent = `⛏️ Dig ${s.tunnelsLeft}`;
  $('digBtn').disabled = !s.tunnelsLeft || s.phase === 'won';
  $('digBtn').classList.toggle('on', scene.digging);
}

/** The Shopping List: what's still to get. */
const listLine = (s) => (s.level.list ?? []).map((q, i) => `${q.icon} ${Math.min(q.need, s.swap.got[i])}/${q.need}`).join(' · ');
/** The one big button, when you're playing the other side. */
function doTrick() { if (!playing || !round.swap || !tryTrick(round)) return; status(round.level.trick.say, 1600); flush(); hud(); }
/** The Twelve Days of Christmas: over the top with a gold ring. */
function throwRing() { if (!playing || paused || !dropRing(round)) return false; closePop(); flush(); hud(); return true; }
$('ringBtn').onclick = () => { throwRing(); $('ringBtn').blur(); };
/** Did they tap the star? */
function onStar(e) { const v = scene.tiltView; if (!round.xmas || !v?.tree) return false; const p = v.middle(v.tip); return Math.hypot(e.clientX - p.x, e.clientY - p.y) < 34 * Math.max(0.8, v.k); }
// The song itself (an old folk tune): [note, beats]. "On the first day of Christmas...", "FIVE GOLD RINGS!", "...in a pear tree".
const SONG = { day: [[262, 1], [262, 1], [262, 2], [349, 1], [349, 1], [349, 2], [330, 1], [349, 1], [392, 1], [440, 1], [466, 1], [392, 1], [440, 3]], gold: [[523, 3], [587, 2], [494, 2], [523, 4]], pear: [[440, 1], [466, 1], [523, 2], [587, 1], [466, 1], [440, 2], [349, 1], [392, 1], [349, 4]] };
let singing = 0;
function sing(...parts) {
  const me = ++singing, notes = parts.flatMap((p) => SONG[p]), was = round;
  const next = (i) => { if (i >= notes.length || me !== singing || round !== was || !playing || paused) return; const [f, beats] = notes[i]; sound.note(f, { dur: beats * 0.2 + 0.1, type: 'triangle', vol: 0.12 }); sound.note(f * 2, { dur: beats * 0.16, type: 'sine', vol: 0.04 }); setTimeout(() => next(i + 1), beats * 190); };
  next(0);
}
$('trickBtn').onclick = () => { doTrick(); $('trickBtn').blur(); };

/** What each picture in the dock last showed: the ones that are keeping still don't need painting again. */
const shownIn = new WeakMap();
function drawIcons(t) {
  if (R.isRaid(round)) {
    for (const b of $('insects').children) {
      const c = b.querySelector('canvas');
      const g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      const k = b.dataset.kind;
      drawAnt(g, 44, 50, -Math.PI / 2, Math.min(26, R.ANTS[k].r * 1.9), k, b.classList.contains('poor') ? 0 : t, round.level.plain ? plainOpts(round, { kind: k, id: 0 }) : {});
    }
    return;
  }
  for (const b of $('towers').children) {
    const c = b.querySelector('canvas'), on = b.classList.contains('on');
    if (!on && shownIn.get(c) === b.dataset.kind) continue;
    shownIn.set(c, on ? null : b.dataset.kind);
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const tallOne = b.dataset.kind === 'umbrella';
    drawTower(g, b.dataset.kind, 44, tallOne ? 58 : 44, tallOne ? 58 : 68, on ? t : 0);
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
  const row = $('cardRow'), bot = t.kind === 'progbot' && !round.level.plain, pins = t.kind === 'rubber' && !round.level.plain;
  const kit = !round.level.plain && { band: 'band', drum: 'drum', fork: 'fork', chime: 'chime', sunmirror: 'sunmirror', paint: 'paint', sieve: !t.points && 'sieve', magpost: 'magpost', blower: round.nose && 'blower' }[t.kind];
  row.hidden = !bot && !pins && !kit;
  if (kit) kitRow(row, t, kit);
  if (t.points) $('sellBtn').textContent = 'Always here';
  if (bot && row.dataset.cards !== t.cards.join()) {
    row.dataset.cards = t.cards.join();
    row.replaceChildren(...t.cards.map((card, i) => cardButton(card, () => { const now = setCard(round, t, i); status(`${CARDS[now].icon} ${CARD_SAY[now]}`, 2600); flush(); hud(); })));
  } else if (pins && row.dataset.cards !== 'pin') { row.dataset.cards = 'pin'; const b = document.createElement('button'); b.type = 'button'; b.className = 'card'; b.textContent = '📌 Move the pin'; b.onclick = () => { pinning = scene.selected; closePop(); status('Tap where the other pin goes', 2600); }; row.replaceChildren(b); }
  $('sellBtn').disabled = Boolean(t.points);
  if (!t.points) $('sellBtn').textContent = `${round.open && round.phase === 'build' ? 'Pack up' : 'Sell'} +${R.sellValue(t, round)}`;
}
const FUSS_SAY = { clump: 'CRASH! A bubble clump knocked a pearl away. Pop them sooner!', bumped: 'Ow! Splashes bump the shoppers too', closed: 'That stall was shut! Switch the gates when you see NEXT', plop: 'Plop! Round and round, and into the blob', flat: 'It got stuck behind a booth and went flat. It needs an amoeba!', helmet: 'Wild foam popped a helmet! Sponges soak it up', whole: 'That jelly needed splitting first' };
const CARD_SAY = { shoot: 'Shoot! One big bonk', spin: 'Spin! Bonks everybody close', push: 'Shove! Boots them back', boost: 'Boost! The next card is much stronger', rest: 'Wind up! Keeps it quick' };
const INK_NAME = { r: 'Red', y: 'Yellow', b: 'Blue' };
/** The Bazaar's towers: one big button that changes what it does. */
function kitRow(row, t, kit) {
  const now = `${kit}${t.flip}${t.hue}${t.at}${t.lay}${t.way}${t.star}`;
  if (row.dataset.cards === now) return;
  row.dataset.cards = now;
  const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.className = 'card';
  c.width = c.height = 68; const g = c.getContext?.('2d');
  if (g) { if (kit === 'magpost' || kit === 'paint') mark(g, t.hue, 34, 34, 22); else if (kit === 'sieve') { mark(g, 'small', 18, 34, 15); mark(g, 'big', 50, 34, 15); } }
  const say = { band: `${STARS[t.star]?.name} ▸`, drum: '🥁 On the beat!', fork: '🔗 Next fork', chime: '🔄 Turn', sunmirror: '🔄 Turn', paint: `${INK_NAME[t.hue]} ▸`, sieve: '🔁 Swap', magpost: `${HUE_NAME[t.hue]} ▸`, blower: t.at === 'nose' ? '🤧 Nose' : '➡️ Path' }[kit];
  if (['blower', 'chime', 'band', 'drum', 'fork'].includes(kit)) b.append(say); else b.append(c, say);
  b.setAttribute('aria-label', { band: `${STARS[t.star]?.name} are on. Tap for the next act`, drum: 'Tap this right on the beat', fork: 'Tie the string to another fork', chime: 'Turn the arrow', sunmirror: 'Turn the mirror', paint: `${INK_NAME[t.hue]} paint. Tap for the next colour`, sieve: 'Swap who goes which way', magpost: `${HUE_NAME[t.hue]} magnet. Tap for the next colour`, blower: `Points at the ${t.at}. Tap to turn it` }[kit]);
  b.onclick = () => { if (kit === 'band') status(`${STARS[nextStar(round, t)].name}: ${STARS[t.star].say}`, 2600); else if (kit === 'drum') tapDrum(round, t); else if (kit === 'fork') { if (!nextFork(round, t)) status('Build another fork nearby first', 1800); } else if (kit === 'chime') turnChime(round, t); else if (kit === 'sunmirror') turnMirror(round, t); else if (kit === 'paint') nextInk(round, t); else if (kit === 'sieve') flipGate(round, t); else if (kit === 'magpost') nextHue(round, t); else turnBlower(round, t); flush(); hud(); };
  if (kit === 'chime' && round.level.tiers) { // (three altitudes: up a cloud, or down one)
    const up = document.createElement('button'); up.type = 'button'; up.className = 'card'; up.textContent = `☁️ ${['High', 'Middle', 'Low'][t.lay ?? 0]} ▸`; up.setAttribute('aria-label', 'Move it to the next cloud down'); up.onclick = () => { liftChime(round, t); flush(); hud(); }; row.replaceChildren(b, up); return;
  }
  row.replaceChildren(b);
}
function cardButton(card, go) {
  const b = document.createElement('button'), c = document.createElement('canvas');
  b.type = 'button'; b.className = 'card'; b.setAttribute('aria-label', `${CARDS[card].name}. Tap for the next card (${CARD_KINDS.length} to pick from)`);
  c.width = c.height = 68; const g = c.getContext?.('2d'); if (g) icon(g, card, 34, 34, 4.6);
  b.append(c, CARDS[card].name); b.onclick = go;
  return b;
}
function closePop() {
  scene.selected = null;
  $('towerPop').hidden = true;
}
$('upBtn').onclick = () => { if (scene.selected && R.upgrade(round, scene.selected)) { flush(); hud(); } };
$('sellBtn').onclick = () => { if (scene.selected) { R.sell(round, scene.selected); closePop(); flush(); hud(); } };

// ---- Events ----------------------------------------------------------------------------------------------------

const panelsHome = () => (round.level.panels ? Math.min(round.run.home, round.level.panels) : 0);
// The Grand Orchestra's own little tune: a bit more of it for everybody on stage. (And nothing at all in the silence.)
const TUNE = [523, 659, 784, 659, 587, 698, 880, 698, 494, 587, 784, 587, 523, 659, 784, 1047], BASS = [131, 131, 175, 175, 196, 196, 131, 131], LOUD = new Set(['bong', 'build', 'upgrade', 'win', 'lose', 'hush', 'waveDone']);
let hushNow = false;
function bandPlays(e) {
  hushNow = e.quiet; if (e.quiet || !playing || paused) return; const on = new Set(round.towers.map((t) => t.star ?? t.kind)), i = e.n % 16, all = !round.level.sounds || round.phase === 'won', has = (n) => all || e.layers >= n;
  if (has(1) && i % 2 === 0) sound.note(BASS[i / 2], { dur: 0.32, type: 'triangle', vol: 0.13 });
  if (on.has('drum') && has(2)) sound.note(i % 2 ? 210 : 95, { dur: 0.09, type: 'sine', vol: 0.2, slide: 0.5 });
  if (on.has('foxes') && has(3)) sound.note(TUNE[i] / 2, { dur: 0.16, type: 'sawtooth', vol: 0.03 });
  if (on.has('bees') && has(4) && i % 2 === 0) sound.note(TUNE[i], { dur: 0.3, type: 'square', vol: 0.028 });
  if (on.has('ants') && has(5)) sound.note(TUNE[i], { dur: 0.22, type: 'triangle', vol: 0.08 });
  if (on.has('pirates')) sound.note(TUNE[(i + 2) % 16], { dur: 0.14, type: 'sine', vol: 0.07 });
  if (on.has('tardis') && i % 4 === 3) sound.note(2093, { dur: 0.4, type: 'sine', vol: 0.05 });
}
/** A tip, but only the first time this game. */
const first = (key, text, ms = 3000) => { if (!seen[key]) { seen[key] = true; status(text, ms); } };
function handle(e) {
  scene.onEvent(e, round);
  const name = SOUND_FOR[e.type];
  if (e.type === 'beat9') { bandPlays(e); return; }
  if (name && !(hushNow && !LOUD.has(e.type))) sound.play(name);
  if (R.isRaid(round)) return raidEvent(e);
  if (e.type === 'spawn' && e.kind !== calling && performance.now() - hordeAt > 2000) { // every group gets called out as it comes out
    const say = callOut(round, e.kind, !seen[`ant-${e.kind}`]);
    calling = e.kind; seen[`ant-${e.kind}`] = true;
    if (e.kind === 'ring12') sing('gold'); else if (e.kind === 'partridge12') sing('pear');
    status(say.text, say.ms, e.kind);
  }
  if (e.type === 'wave') calling = null;
  if (e.type === 'wave' && round.xmas) { const [kind, words] = GIFTS[e.wave - 1]; status(`${dayLine(e.wave)} ${words}`, 5000, kind); calling = kind; sing('day', ...(e.wave === 1 ? ['pear'] : e.wave === 5 ? ['gold'] : [])); }
  if (e.type === 'ringWon') first('ringWon', 'You won a gold ring! 💍 Throw it when they get near the top', 3600);
  if (e.type === 'ringDrop') status('Wheee! Everybody slides back down! 💍', 2200);
  if (e.type === 'wave' && R.isEndless(round)) { status(round.level.tally ? `Here they ALL come! ${round.level.hold ? `Hold out for ${clock(round.level.hold)}!` : 'How long can you hold out?'}` : round.level.hold ? (R.isNight(round) ? 'They\'re ALL coming! Hold out till the sun comes up! 🌅' : `They're ALL coming! Hold out for ${clock(round.level.hold)}! 🐜`) : 'They\'re ALL coming! It never stops! How long can you hold out? 🐜', 4600); calling = null; hordeAt = performance.now() + 2400; return; }
  if (e.type === 'wave' && e.horde) { status('A HORDE! 🐜🐜🐜 Here they all come!', 2600); calling = 'horde'; hordeAt = performance.now(); return; }
  if (e.type === 'raise') status(e.n > 0 ? 'Splash! They climb out further down, all sticky' : 'The bridge is up! They have to wait', 2200);
  if (e.type === 'ford') { status('Uh oh! They found a shallow spot. Some will wade across there now! 🍪', 5000); return; }
  if (e.type === 'plank' && !seen.plank) { seen.plank = true; status('Builders are laying crackers! Pop them before it\'s finished!', 3200); }
  if (e.type === 'planks') status('They built their own bridge! That one doesn\'t go up...', 4200);
  if (e.type === 'scouted') status('The scout found a better way! They\'re all going there', 3200);
  if (e.type === 'scoutPopped') status('You popped the scout! They\'ll go the old way', 2800);
  if (e.type === 'gateStuck') status('The gate\'s stuck! It\'ll swing again next wave', 2400);
  if (e.type === 'fooled' && !seen.fooled) { seen.fooled = true; status('Ha! They believed the silly sign', 2400); }
  if (e.type === 'signRead') status('One of them read the sign properly! It works again next wave', 2800);
  if (e.type === 'lobbed' && !seen.lobbed) { seen.lobbed = true; status(e.dazed ? 'Bonk! That tower\'s seeing stars. It\'ll be fine in a bit' : 'Bonk! That tower lost a level. Pop the catapult!', 3200); }
  if (e.type === 'smash') status('CRASH! The ram went straight through!', 2200);
  if (e.type === 'waveDone' && R.scoutNext(round)) { status('They\'ve been thinking... 🐾 The red footprints show where a scout wants to go!', 5000); return; }
  if (e.type === 'wave' && !round.xmas) status(e.wave === e.of ? 'Last wave!' : `Wave ${e.wave}! Here they come`, 1800);
  if (e.type === 'wave' && round.level.dew && e.wave === round.level.dew + 1) { status('The sun dried their wings! ☀️ Now they fly in. But bees with candy still have to walk', 5000); calling = 'bee'; return; }
  if (e.type === 'net' && !seen.net) { seen.net = true; status('Gotcha! Now it has to walk for a bit. Quick, pop it!', 3000); }
  if (e.type === 'snip' && e.string) status('Snip! ✂️ The strings are cut, so the big chest is gone', 2200);
  if (e.type === 'wobble' && !seen.wobble) { seen.wobble = true; status('Now it has the whole chest on its own. Wobble, wobble... so slow!', 2800); }
  if (e.type === 'boing' && !seen.boing) { seen.boing = true; status(round.level.noFly ? 'Boing! Back down the steps it goes' : 'Boing! Back it goes, the way it came', 2200); }
  if (e.type === 'waxOff' && !seen.waxOff) { seen.waxOff = true; status('Crack! The wax is off. Now it can fly, but it\'s easy to pop', 2800); }
  if (e.type === 'bumpedMail') status('A bee bumped your courier! It\'ll try again. Clear the way! 📬', 2400);
  if (e.type === 'posted' && round.level.stamps) { status(e.posted >= round.level.stamps ? 'That\'s all FIVE stamps! 🎉 Now keep your candy safe!' : `STAMP! 🔨 ${e.posted} of ${round.level.stamps} in the gavel box!`, 2600); return; }
  if (e.type === 'bottle') { status(`BURP! A letter in a bottle! 💌 "We are COLD! Please, our eggs!" They're not raiders at all! Warm them up with COCOA. Your old towers were sold back: +${e.sugar}`, 11000); hud(); return; }
  if (e.type === 'tide') { status(e.low ? 'The tide\'s out! They can walk across the mud' : 'The tide\'s in! Towers on the mud are under water', 2800); return; }
  if (e.type === 'returned') first('returned', 'Three stamps! RETURN TO SENDER! 📮');
  if (e.type === 'plop' && e.down) first('plop', 'Plop! It dived. Most towers can\'t see it down there');
  if (e.type === 'squawk') first('squawk', 'SQUAWK! Loud noises make gulls drop everything');
  if (e.type === 'iced') first('iced', 'Brrr! A jellyfish froze that tower. It\'ll thaw in a moment');
  if (e.type === 'weighed') first('weighed', 'A barnacle\'s hanging on, and slowing the barge down!');
  if (e.type === 'thawed') first('thawed', 'Cosy! It hopped on a raft with its eggs 💛 Keep them warm!', 3400);
  if (e.type === 'tube') first('tube', 'Nobody about, so the Post-Cannon posts some mail. Free sugar!');
  if (e.type === 'flagged') first('flagged', 'Aye aye! The Captain fires there when somebody\'s close', 2600);
  if (e.type === 'bigHug') status('BIG HUG! 🐙 Everybody\'s stuck for a moment!', 2400);
  if (e.type === 'wrongDock') first('wrongDock', 'Wrong dock! Match the colour of the big letter', 2400);
  if (e.type === 'flash') first('flash', 'Lightning! ⚡ It lights up everybody under the water', 2600);
  if (e.type === 'bag') status('The brass mailbag! 👜 Quick, tap it to pull it out!', 3000);
  if (e.type === 'bagHome') status(`HEAVE! Got the mailbag! +${e.sugar} sugar`, 2600);
  if (e.type === 'shrunk') { status(`ZAP! You're button-sized! 🔎 Pencils block the short way, and there are new things to build. +${e.sugar} sugar. Dominoes on the path are drawbridges: TAP!`, 9000); hud(); return; }
  if (e.type === 'dice') { status(e.dice.map((d) => DICE_SAY[d]).join('  ·  '), 6000); return; }
  if (e.type === 'fuss') { if (e.lost) status(FUSS_SAY[e.why] ?? 'Two mix-ups! That cost a pearl', 2400); else first('fuss', 'Oops! Two mix-ups cost a pearl', 2600); }
  if (e.type === 'swelled') first('swelled', 'FWOOMP! A wall of foam! TAP it three times, or use a sponge', 3400);
  if (e.type === 'clung') first('clung', 'A static mite! Now that crystal runs AWAY from magnets. Pop it, or use a different magnet', 3600);
  if (e.type === 'dribble') first('dribble', 'That jelly\'s dribbling! Split it sooner, with a prism early on', 3000);
  if (e.type === 'gulped') first('gulped', 'GULP! It swallowed one. Pop the big bubble to let them out', 3000);
  if (e.type === 'wobble') first('wobble', 'WOBBLE! Magnets can\'t reach as far for a moment', 2800);
  if (e.type === 'nextUp') first('nextUp', 'See NEXT? That stall opens in a moment. TAP the gates to point that way!', 3600);
  if (e.type === 'breathIn') first('breathIn', 'It\'s breathing IN! TAP a gate to hold it shut. (An upgraded gate holds on by itself)', 4200);
  if (e.type === 'achoo' && round.level.drop) status('ACHOO! 🤧 Everybody flew backwards! More Tissue Blowers by its nose', 3400);
  if (e.type === 'puffUp') first('puffUp', 'Steam! It lifts everybody up the spout', 2400);
  if (e.type === 'drifting') first('drifting', 'Wild foam! It pops their helmets. Sponges soak it up, blowers puff it away', 3400);
  if (e.type === 'boil' && round.phase === 'wave') status(e.heat === 'warm' ? '🍯 Warm syrup: slow and sticky. The stalls slid back!' : e.heat === 'fizz' ? '🫧 ROLLING FIZZ! TINY and BIG swapped places. TAP the gate!' : '💨 STEAM! The magnets\' stalls swapped, and plain gates float open', 4200);
  if (round.level.song) songTips(e);
  if (round.level.feast) feastTips(e);
  if (e.type === 'build' && e.kind === 'chime') first('chime', 'The dotted line is where they\'ll swim. Tap the chime, then 🔄 Turn, to change it', 4200);
  if (e.type === 'crumbs') first(`crumbs${e.why}`, { bump: 'Bump! It squashed a garden, and that\'s a candy gone. Steer them round!', stray: 'That whale wandered off! Turn your chimes, so the dots go through the arch', bonk: 'An airship bonked a whale! Put a cushion in its way', bored: 'It swam round and round, and gave up', baby: 'That baby never found its mama! Drag the flower to it next time' }[e.why], 3800);
  if (e.type === 'hopOnBack') first('hopOnBack', round.level.docks ? 'A Spark-Flea! TAP the whale to put a duster on its back' : 'A Spark-Flea! It\'ll make the whale sneeze', 3400);
  if (e.type === 'docked') first(`docked${e.n}`, e.n > 1 ? 'A little chime! Now it swims straight again after a sneeze' : 'A feather duster! It sweeps the fleas off', 2800);
  if (e.type === 'frizzed') first('frizzed', 'Lightning! That chime\'s gone frizzy. TAP it, or build a rod nearby', 3400);
  if (e.type === 'grounded') first('grounded', 'The rod caught it! Chimes near it make whales go ZOOM', 3200);
  if (e.type === 'mothOn') first('mothOn', 'A moth\'s sitting on that chime, so it can\'t ring. Drag the flower near it!', 3600);
  if (e.type === 'anchored') first('anchored', 'A tangle-cloud\'s in the way! TAP it three times', 3000);
  if (e.type === 'speakUp') first('speakUp', 'He can\'t hear one little chime. He needs THREE, close together', 3600);
  if (e.type === 'foundMama') first('foundMama', 'It found its mama! Now it\'ll follow her home', 2800);
  if (e.type === 'yeehaw') status('YEE-HAW! Every flea in the sky, gone! 🤠', 3000);
  if (e.type === 'archOpen') status('The Sunset Arch is OPEN! 🌅', 3000);
  if (e.type === 'awake') first('awake', 'Good morning! Everybody you wake goes safely home', 3000);
  if (e.type === 'fiveMore') first('fiveMore', '"Five more minutes..." Foxes need waking TWICE', 3000);
  if (e.type === 'slipped') first('slipped', 'It tiptoed right under! The next pillow will get it', 2800);
  if (e.type === 'nodded') first('nodded', 'A moflin hummed it back to sleep! Sunbeams and toast stop that', 3400);
  if (e.type === 'snore') first('snore', 'A Zzz bubble! TAP it before it gets to your tower', 3400);
  if (e.type === 'lulled') first('lulled', 'That tower\'s nodded off! TAP it to wake it', 3200);
  if (e.type === 'unpicked') first('unpicked', 'It un-picked a candy! Wake it before it gets home, and the candy comes back', 3600);
  if (e.type === 'rumble') first('rumble', 'Rumble, rumble... Here comes MAMA DINO!', 2600);
  if (e.type === 'bellReady') status('The DAWN BELL is ready! TAP it when it\'s busy 🔔', 3400);
  if (e.type === 'eclipse') first('eclipse', 'The moon\'s in front of the sun! No sunbeam for a bit', 3000);
  if (e.type === 'rewind') status('⏪ This wave starts at the BASKET, and goes home backwards!', 3600);
  if (e.type === 'echoes') status(`${e.n === 1 ? 'An Echo Dino is' : `${e.n} Echo Dinos are`} coming, from the towers you built before! 🦕`, 3600);
  if (e.type === 'legs') first('legs', 'It\'s drawing on more legs! Paint it sooner', 2800);
  if (e.type === 'wrongInk') first('wrongInk', `Wrong colour! Tap a Paint Cannon to change it${round.level.only?.includes('wheel') ? ', or build a Colour Wheel' : ''}`, 3600);
  if (e.type === 'scribbled' && e.left) first('scribbled', 'One colour done! It needs all three before it falls apart', 3200);
  if (e.type === 'popUp') first('popUp', 'Up it folds! A Fold-Fan can knock it flat again', 3000);
  if (e.type === 'whited') first('whited', e.badger ? 'He rubbed the paint right off! It\'ll come back in a bit' : 'Chalk dust! That tower\'s all white. An Inkwell colours it back in', 3400);
  if (e.type === 'slipping') first('slipping', 'Whoa! Wet paint! That tower\'s sliding. Mint Fans dry the puddles', 3400);
  if (e.type === 'twist') status('Wait... he\'s not rubbing out YOUR towers. He\'s after the SMUDGE! 🦡 TAP a smudge to send him', 5200);
  if (e.type === 'blot') first('blot', 'A smudge! Towers in it fall asleep, and it sucks the paint out of ants. TAP it!', 4200);
  if (e.type === 'foldUp') first('foldUp', e.all ? 'The page folds in half for this whole wave! Every tower reaches both sides' : 'CLAP! For a few seconds, every tower reaches both sides', 3800);
  if (e.type === 'pageTurn') status('The page turns over! 📖 Build ON a ghost, and that tower\'s stronger', 4600);
  if (e.type === 'cameAlive') first('cameAlive', 'It only wanted some colour! Now it\'s on your side', 3000);
  if (e.type === 'giggle') first('giggle', 'Tee hee! Keep tickling. A happy sneeze blows the clumps away', 2800);
  if (e.type === 'rundown') first('rundown', 'Click... It ran down! It\'s hard to hurt while it\'s still. Another mouse can wind it up');
  if (e.type === 'spilled') first('spilled', 'Sprinkles! Toys go faster if they eat them. TAP to sweep them up');
  if (e.type === 'sprang') first('sprang', 'BOING! It jumped three tiles ahead!');
  if (e.type === 'cork') first('cork', 'A toy turret! Its corks make your towers see stars');
  if (e.type === 'flat') first('flat', 'Cardboard folds flat in the wind. Now it\'s easy to pop!');
  if (e.type === 'spark') first('spark', 'Honey-lightning! It wound up every mouse at once');
  if (e.type === 'woke') status('She\'s awake! 🐾 Here comes a BIG paw', 2600);
  if (e.type === 'zapped') status('ZAP! Your towers are tiny, and can\'t reach far for a bit', 2800);
  if (e.type === 'fuseLit') status(`A brass fuse is fizzing! TAP it ${FUSE_TURNS} times to unscrew it!`, 4000);
  if (e.type === 'fuseOut') status(e.left ? `Got it! ${e.left} brass fuse${e.left > 1 ? 's' : ''} to go` : 'All four fuses are out! The shrink-ray\'s switched off!', 3200);
  if (e.type === 'toppled' && e.chain) first('chain', 'CHAIN! Dominoes knock over other rows they touch, even harder');
  if (e.type === 'bagSank') status('Down it went! Charybdis will burp it up again', 2600);
  if (e.type === 'dash' && !seen.dash) { seen.dash = true; status('Zip! Foxes dash away from lollipops, and hop to another path!', 3000); }
  if (e.type === 'pinch' && !seen.pinch) { seen.pinch = true; status('Yoink! It pocketed some sugar. Pop it to get it back, or spend it first!', 3400); }
  if (e.type === 'stink' && !seen.stink) { seen.stink = true; status('Pfffft! Towers in the stink stop and hold their noses', 2800); }
  if (e.type === 'faint' && !seen.faint) { seen.faint = true; status('Is it...? No! It\'s only acting. Splash it, or get ready for TA-DA!', 3200); }
  if (e.type === 'hoot' && !seen.hoot) { seen.hoot = true; status('Hoo-HOO! Every bat hurries when an owl hoots', 2600); }
  if (e.type === 'decoyed' && !seen.decoyed) { seen.decoyed = true; status('Ha! It opened the decoy basket. Confetti! 🎉', 2600); }
  if (e.type === 'fakeSack' && !seen.fakeSack) { seen.fakeSack = true; status('It grabbed a sack of socks! 🧦 That wasn\'t the real one', 2600); }
  if (e.type === 'poke' && !seen.poke) { seen.poke = true; status('A hole in the parachute! One more poke and they\'ll lose the parcel', 3000); }
  if (e.type === 'snatch') status(e.left ? 'They snatched a parcel! They have to walk now, so pop them!' : 'All the parcels are gone! Get them back!', 2200);
  if (e.type === 'delivered') status(panelsHome() ? `${panelsHome()} of ${round.level.panels} panels on the roof!` : `Safe in the barn! +${e.sugar} sugar`, 1500);
  if (e.type === 'unplug') status('A crow pulled the plug! 🔌 Towers can\'t see far until the lights come back', 3200);
  if (e.type === 'truth') { status('Wait! A raccoon dropped a sewing plan. Parachutes? MEDICINE bags? They\'re HELPING somebody! 💛', 9000); return; }
  if (e.type === 'dadJoke') status(`🧔 ${e.joke}`, 4600);
  if (e.type === 'trumpet') status('Toot-toot-TOOOT! 🎺 The Emperor says HURRY UP!', 2400);
  if (e.type === 'waspBuzz') status('BZZZZ! The Wasp Queen says ZIP! 👑', 1800);
  if (e.type === 'lateFee') status('A Late Fee! 🧾 The bees are in a hurry now! Lanterns help you spot moths', 2800);
  if (e.type === 'queenJoins') status('Syrup is bubbling up! 🫧 The Queen Bee is on YOUR side now! 👑', 4000);
  if (e.type === 'royalBuzz' && !seen.royal) { seen.royal = true; status('The Queen Bee buzzes, and all her bees hurry! 👑', 2400); }
  if (e.type === 'posted') status(`Stamp posted! CANCELLED! 📮 +${e.sugar} sugar`, 2200);
  if (e.type === 'swept' && !seen.swept) { seen.swept = true; status('Whoosh! The fan blew the pollen away', 2200); }
  if (e.type === 'nap' && !seen.nap) { seen.nap = true; status('Shhh... one fell asleep! 😴 Pop it while it naps', 2800); }
  if (e.type === 'stamp') status(seen.stamp ? 'STAMP! Another bit of grass you can\'t use' : 'STAMP! You can\'t build there now. Pop the Judge to rub it off!', 3000), seen.stamp = true;
  if (e.type === 'pardon') status('The stamps all rubbed off! You can build there again', 2400);
  if (e.type === 'candyMoved') { status('Hey! Judge Hornet moved the candy! 😠 The path goes a new way. Move your towers!', 7000); return; }
  if (e.type === 'clash' && !seen.clash) { seen.clash = true; status('Your ant knights stopped one! 🛡️', 2400); }
  if (e.type === 'waveDone' && round.level.tip && !round.open) { status(e.wave === 1 ? `Wave done! +${e.sugar} sugar. Rumble... what was that?` : `+${e.sugar} sugar. The ants are digging a LOT of holes...`, 3400); return; }
  if (e.type === 'tip' && !e.sugar) { closePop(); status('Whoaaa! One hole too many!', 0); tipTalk = setTimeout(() => { hud(); status('There\'s no path down here! Move your towers for free: tap one, then Pack up', 8000); }, 5200); sound.play('plow'); }
  if (e.type === 'chew' && e.wall && !seen.wall) { seen.wall = true; status('No way round! So they\'re chewing through. Leave a gap!', 4000); }
  if (e.type === 'eaten' && round.open) { status(`They chewed right through your ${R.TOWERS[e.kind].name}!`, 2000); return; }
  if (e.type === 'chomp' && round.open) { status(`They nibbled your ${R.TOWERS[e.kind].name} down a level!`, 2000); return; }
  if (e.type === 'shower' && e.on) {
    const out = round.towers.some((t) => t.kind === 'lollipop' && !R.dry(round, t));
    status(out ? 'Rain! 🌧️ Your lollipops are melting! Pop up an umbrella' : 'Rain! 🌧️ Everything\'s nice and dry', 2200);
  }
  if (e.type === 'build' && round.grow) {
    const z = R.sizeAt(round, ...R.cellAt(e.x, e.y));
    if (z && e.kind !== 'wafer') status(z > 0 ? 'A BIG tower! It reaches further and hits harder' : 'A tiny tower! It can\'t reach far, but it\'s super quick', 2600);
  }
  if (e.type === 'size' && !seen[`size${e.size}`]) { seen[`size${e.size}`] = true; status(e.size > 0 ? 'Whoa, that ant got BIG! Big ants are slow and tough' : 'That ant went tiny! Tiny ants are quick, but pop easily', 3000); }
  if (e.type === 'merge') { status(e.left > 1 ? 'Two black holes merged! Now it\'s hungrier!' : 'They\'re all one big black hole now!', 3200); return; }
  if (e.type === 'whee' && !seen.whee) { seen.whee = true; status('Wheee! Some ants slingshot right around it!', 2600); }
  if (e.type === 'gulp' && !seen.gulp) { seen.gulp = true; status('Slurp! Tap its tummy when the arrow points far from the candy', 3600); }
  if (e.type === 'holeHop' && !seen.hop) { seen.hop = true; status('The pink swirl hopped! Want to move your blue one too?', 3000); }
  if (e.type === 'puff' && !seen.puff) { seen.puff = true; status('Whoosh! A test-fire! It hurries all the ants along', 2800); }
  if (e.type === 'gravity' && !seen[`gravity${e.on}`]) { seen[`gravity${e.on}`] = true; status(e.on ? 'Gravity\'s back! Down they come' : 'No gravity! They float right over your towers. Keep hitting them!', 3000); }
  if (e.type === 'melted' && e.gone) status('A lollipop washed away and left a gap!', 2000);
  if (e.type === 'waveDone' && round.level.winds) { const w = R.windOf(round); status(w.turns ? 'Next, the wind keeps changing its mind!' : w.force ? `Next, the wind blows ${w.force > 0 ? 'right →' : 'left ←'}. Move your towers for free!` : 'Wave done!', 4000); return; }
  if (e.type === 'waveDone' && round.open && e.wave === 1 && !round.level.tip) { status('Wave done! Put wafer walls near your towers, so ants stay close for longer', 4500); return; }
  if (e.type === 'waveDone') status(`Wave done! +${e.sugar} sugar. Build more, then send the next`, 3000);
  if (e.type === 'grab') status(e.left ? `They grabbed a ${goods() === 'parcels' ? 'parcel' : 'candy'}! Pop them before they get home` : goods() === 'parcels' ? 'The parcels are all gone! Get them back!' : 'The basket is empty! Get the candies back!', 2000);
  if (e.type === 'loose' && !seen.loose) { seen.loose = true; status(goods() === 'parcels' ? 'It dropped the parcel! 📦 It\'s safe again if nobody picks it up' : 'It dropped the candy! 🍬 Don\'t let the next one pick it up!', 3200); }
  if (e.type === 'relay' && !seen.relay) { seen.relay = true; status(`The next ${foe()} picked it up! Now it carries on home`, 3000); }
  if (e.type === 'saved') status(goods() === 'parcels' ? 'Parcel saved!' : 'Candy saved!', 1200);
  if (e.type === 'stolen') status(`They got ${e.stolen} home…`, 1600);
  if (e.type === 'split' && e.kind === 'coat') { if (!seen.coats) { seen.coats = true; status('Ha! It was three ants in a coat all along!', 3000); } return; }
  if (e.type === 'balloonPop' && !seen.balloons) { seen.balloons = true; status('Pop! Down it comes. Now it has to walk', 2600); }
  if (e.type === 'rolled' && !seen.rolled) { seen.rolled = true; status('It rolled up another ant! Burst it before it gets HUGE!', 3000); }
  if (e.type === 'emptied' && e.left) { status('That basket\'s empty! They\'re off to the next one!', 3000); return; }
  if (e.type === 'split' && !seen.split) { seen.split = true; status('Jelly ants split into two jelly beans! Pop them too!', 3000); }
  if (e.type === 'newHill') status('Uh oh! A new anthill popped up! Towers in the way were sold back', 4200);
  if (e.type === 'eaten') status(`A fire ant ate your ${R.TOWERS[e.kind].name}!`, 2000);
  if (e.type === 'chomp') status(`A fire ant nibbled your ${R.TOWERS[e.kind].name} down a level!`, 2000);
  if (e.type === 'rain' && !seen.rain) { seen.rain = true; status('Whoosh! Rain washes the ants back! 🌧️', 2600); }
  if (e.type === 'swap') status('Switcheroo! The anthill and the basket swapped places!', 4000);
  if (e.type === 'wave' && round.level.panels && e.wave === e.of) status('Last wave! It goes on till all twelve panels are home', 3000);
  if (e.type === 'wave' && R.isNight(round)) status('Night time! 🌙 Towers can\'t see as far', 2400);
  if (e.type === 'dig') status('The ants dug a tunnel! They can\'t be hit underground. Guard the far hole!', 4000);
  if (e.type === 'win' || e.type === 'lose') finish(e);
}
function raidEvent(e) {
  const s = round;
  if (s.level.letters) { // (Burglar's Confession: post, not candy)
    if (e.type === 'go') status('Shhh... tiptoe! 🤫', 1600);
    if (e.type === 'home') { bonks = 0; status(e.home >= e.goal ? 'All the letters are on the doorstep!' : `${e.home} of ${e.goal} letters posted! +1 crumb`, 1600); }
    if (e.type === 'dizzy') { bonks += 1; if (bonks === 4) status('Spotted! It scampers home. Your critters get braver each time 💪', 2600); if (bonks === 8) status('Try a tunnel, or send a skunk first. Stink stops the towers!', 3000); }
    if (e.type === 'tunnel') status(e.left ? `Tunnel dug! ${e.left} more to go` : 'Tunnel dug! Nobody can see you down there', 2200);
    if (e.type === 'win') finish(e);
    return;
  }
  if (s.swap) { swapEvent(e, s); return; }
  if (e.type === 'go') status('Go, ants, go! 🐜', 1400);
  if (e.type === 'grab') status('Got a candy! Carry it home!', 1400);
  if (e.type === 'home') { bonks = 0; status(e.home >= e.goal ? 'All the candy is home!' : `${e.home} of ${e.goal} candies home! +1 crumb`, 1600); }
  if (e.type === 'dizzy') {
    bonks += 1;
    if (bonks === 8 && (R.raidRoutes(s).length > 1 || s.tunnelsLeft)) status(`Lots of bonks! Try ${R.raidRoutes(s).length > 1 ? 'another path' : 'a tunnel'}${R.raidRoutes(s).length > 1 && s.tunnelsLeft ? ', or a tunnel' : ''}`, 3000);
    else if (bonks === 4) status('Bonk! A dizzy ant rolls home. Your ants get braver each time 💪', 2600);
  }
  if (e.type === 'eaten') status(`Your fire ants ate a ${R.TOWERS[e.kind].name}! +${e.crumbs} crumbs`, 2200);
  if (e.type === 'chomp') status(`Your fire ants nibbled a ${R.TOWERS[e.kind].name} down a level!`, 2000);
  if (e.type === 'tunnel') status(e.left ? `Tunnel dug! ${e.left} more to go` : 'Tunnel dug! Ants go under the towers there', 2200);
  if (e.type === 'win') finish(e);
}
/** Playing the other side (swap.js): what to say. */
const SNAG_SAY = { hollow: 'Rubbed out! Hold still when the Badger comes past', tangle: 'Stuck in a tangle-cloud! Puff it out of the way' };
function swapEvent(e, s) {
  const L = s.level;
  if (e.type === 'go') status('Off you go!', 1400);
  if (e.type === 'home') { bonks = 0; status(e.home >= e.goal ? `All ${e.goal} ${goods()} ${L.done}!` : `${e.home} of ${e.goal} ${goods()} ${L.done}! +1 crumb`, 1600); }
  if (e.type === 'dizzy') { bonks += 1; if (bonks === 4) status('Bonk! Home for a rest. Everybody gets braver each time 💪', 2600); if (bonks === 8) status(`Tricky! Press ${L.trick.label} just before the towers${R.raidRoutes(s).length > 1 ? ', or try another path' : ''}`, 3000); }
  if (e.type === 'rubbed') first('rubbed', SNAG_SAY.hollow, 3000);
  if (e.type === 'snagged') first('snagged', SNAG_SAY.tangle, 3000);
  if (e.type === 'ranDown') first('ranDown', L.keys.slow ? 'Brrr! It got cold. Go past a cocoa pot to warm up' : 'Click. It\'s run down! Wind them up', 3000);
  if (e.type === 'topUp') first('topUp', 'Ahh, lovely and warm!', 2000);
  if (e.type === 'splosh') first('splosh', 'SPLOSH! Now it\'s got colour. It can carry candy, but towers can see it', 3400);
  if (e.type === 'noColour') first('noColour', 'No colour, no candy! Go through some paint first', 3000);
  if (e.type === 'breeze') status('The wind\'s changed! Look which way it\'s blowing', 2400);
  if (e.type === 'crowAll') first('crowAll', 'COCK-A-DOODLE-DOO! Tiptoe just before the next one', 3000);
  if (e.type === 'soldOut') first(`sold-${e.name}`, `That's plenty of ${e.name}! Pick another stall`, 3000);
  if (e.type === 'shushed') status(`Shhh! ${e.n} of ${e.of} ${goods()} ${L.done}`, 1800);
  if (e.type === 'win') finish(e);
}
function flush() { for (const e of R.takeEvents(round)) handle(e); }

function finish(e) {
  const sum = R.summary(round);
  result = { won: sum.won, why: e.why, stars: sum.stars, kept: sum.kept, level };
  if (sum.won && !embedded) {
    progress.best[level] = Math.max(progress.best[level] ?? 0, sum.stars);
    saveProgress();
  }
  if (sum.held != null) { // (kept from the farm too: a record's a record)
    sum.best = R.bestOf(records()[level], sum);
    progress.records = { ...records(), [level]: { secs: sum.best.secs, popped: sum.best.popped } };
    saveProgress();
  }
  scene.picked = null;
  closePop();
  if (sum.raid) {
    scene.digging = false;
    $('endTitle').textContent = sum.stars === 3 ? 'Super raid!' : 'Candy home!';
    $('endLine').textContent = `Your ants carried ${sum.home} candies home in ${clock(sum.time)}.${sum.stars < 3 ? ` For 3 stars, do it in ${clock(sum.par)}!` : ''}${sum.eaten ? ` They ate ${sum.eaten} tower${sum.eaten > 1 ? 's' : ''} too!` : ''}`;
    if (round.level.letters) { $('endTitle').textContent = 'Knock knock!'; $('endLine').textContent = `${round.level.outro} You did it in ${clock(sum.time)}.${sum.stars < 3 ? ` For 3 stars, do it in ${clock(sum.par)}!` : ''}`; }
    if (round.swap) { $('endTitle').textContent = sum.stars === 3 ? 'Super job!' : 'You did it!'; $('endLine').textContent = `${round.level.outro} You did it in ${clock(sum.time)}.${sum.stars < 3 ? ` For 3 stars, do it in ${clock(sum.par)}!` : ''}`; }
    if (embedded) $('endLine').textContent += ' Your farm gets a reward!';
    $('endStars').innerHTML = `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>`;
    $('mapBtn').hidden = $('partyBtn').hidden = true;
    $('nextBtn').hidden = embedded || R.nextPage(level) < 0;
    $('againBtn').textContent = 'Play again';
    endAt = performance.now() + 1800;
    status('You did it!', 1800);
    return;
  }
  $('endTitle').textContent = sum.won && round.xmas ? 'Merry Christmas! 🎄' : sum.won && round.level.look === 'river' ? 'River saved!' : sum.won && round.level.look === 'clever' ? 'You outsmarted them!' : sum.won && round.level.look === 'siege' ? 'The fort held!' : sum.best && !sum.best.first && (sum.best.longer || sum.best.more) ? 'NEW RECORD! 🏆' : round.level.tally && e.why === 'held' ? 'You held out!' : round.level.tally ? 'What a horde!' : sum.held != null ? 'They took ALL the candy!' : sum.won && R.isNight(round) && round.level.hold ? 'Good morning!' : sum.won && round.level.hold ? 'You held out!' : sum.won && round.level.finale ? 'Home again!' : sum.won && round.level.rocket ? '3, 2, 1...' : sum.won && round.level.lift ? 'You\'re in space!' : sum.won && round.globe === 'ball' ? 'Moon saved!' : sum.won && round.globe ? 'Donut saved!' : sum.won && round.rings ? 'Rings saved!' : sum.won && round.holes ? 'Swirls saved!' : sum.won && round.craters ? 'One giant leap!' : sum.won && round.level.waltz ? 'What a waltz!' : sum.won && round.gulps ? 'Burp! You did it!' : sum.won ? (sum.stolen ? 'Saved!' : 'Every candy saved!') : 'They got the lot!';
  $('endLine').textContent = sum.won
    ? round.level.tally ? `${round.level.outro} ${e.why === 'held' ? 'You held out the whole time' : `You held out for ${clock(sum.held)}`}, and ${sum.popped} got ${round.level.tally}!${sum.stars < 3 ? ` For 3 stars, hold out for ${clock(sum.par)}.` : ''}${e.why === 'held' || !sum.best ? '' : ` Your record is ${clock(sum.best.secs)}.`}`
    : sum.held != null && round.level.pour ? `You held out for ${clock(sum.held)} and squashed ${sum.popped} ants, of ${sum.met} different kinds! ${sum.best.longer || sum.best.more ? '' : 'So close! '}The record is ${clock(sum.best.secs)} and ${sum.best.popped} ants. Who can beat it?`
    : round.level.hold ? `${R.isNight(round) ? 'The sun came up' : 'Time\'s up'}, and all the ants went home to bed! You kept ${sum.kept} of ${R.CANDIES} candies and squashed ${sum.popped} ants.`
    : sum.held != null ? `Wow! You held out for ${clock(sum.held)} and popped ${sum.popped} ants!${sum.stars < 3 ? ` For 3 stars, hold out for ${clock(sum.par)}.` : ''} But the candy is somewhere deep inside that giant anthill now. Somebody will have to go in and get it back...`
    : round.level.finale ? `The world folded flat again, and you're home! You kept ${sum.kept} of ${R.CANDIES} candies, and finished the Underneath!`
    : round.level.rocket ? `You kept ${sum.kept} of ${R.CANDIES} candies! But the rocket had just enough fuel. It took off, and it took your picnic with it!`
    : round.level.lift ? `All 100 levels! You kept ${sum.kept} of ${R.CANDIES} candies, and that pink thing is getting very close...`
    : round.level.outro ? `${round.level.outro} You kept ${sum.kept} of ${R.CANDIES} ${goods()}.`
    : `The ants gave up and went home. You kept ${sum.kept} of ${R.CANDIES} candies and popped ${sum.popped} ants.`
    : round.level.feast ? 'The cousins ate the lot! Next time, build where the path bends, and upgrade the towers that are busiest.'
    : round.level.song ? 'The candy danced away! Put a drum in the middle of your towers, so everybody plays on the beat.'
    : round.level.pod ? 'Too many bumps! Follow the dotted line, and turn your chimes till it goes round the gardens and through the arch.'
    : round.level.dream ? 'They sleepwalked off with all the candy! Put your roosters where the path bends, so they reach it twice.'
    : round.level.paper ? 'They walked off with all the candy! Paint the outlines early on, near where they come in.'
    : round.level.drop ? 'All the pearls rolled away in the muddle! Look at where each fork goes, and build your sorting towers first.'
    : round.level.escort ? `The ${foes()} got every parcel. Try more towers by the start of the path, where your friends set out!` : `The ${foes()} carried every ${goods() === 'parcels' ? 'parcel' : 'candy'} home. Try more towers near the ${round.level.barn ? 'barn' : 'basket'}, and upgrade them!`;
  const best = progress.encores?.[level] ?? 0;
  if (sum.encores != null) {
    if (sum.encores > best) { progress.encores = { ...progress.encores, [level]: sum.encores }; saveProgress(); }
    $('endTitle').textContent = sum.encores > best && best ? 'NEW RECORD! 🏆' : 'What a party!';
    $('endLine').textContent = `The candy's all gone, everybody's full, and nobody wants to go home. You did ${sum.encores} ${sum.encores === 1 ? 'encore' : 'encores'}! ${sum.encores > best ? '' : `The record is ${best}.`}`;
  } else if (sum.won && round.level.encore && !embedded) $('endLine').textContent += ` The band wants to play on! ${best ? `Your record is ${best} ${best === 1 ? 'encore' : 'encores'}.` : 'How many encores can you do?'}`;
  $('partyBtn').hidden = embedded || !sum.won || !round.level.encore || sum.encores != null;
  if (embedded) $('endLine').textContent += sum.won ? ' Your farm gets a reward!' : ' Nothing is lost on the farm.';
  $('endStars').innerHTML = sum.won ? `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>` : '';
  $('mapBtn').hidden = true;
  $('nextBtn').hidden = embedded || !sum.won || R.nextPage(level) < 0;
  $('againBtn').textContent = sum.won ? 'Play again' : 'Try again';
  const folds = sum.won && round.level.finale; // (there's something to watch first)
  const flies = sum.won && round.level.rocket;
  endAt = performance.now() + (flies ? 3600 : folds ? FOLD_SECS * 1000 + 1500 : 1800);
  status(sum.held != null && round.level.tally ? 'What a horde!' : sum.held != null ? (round.level.pour ? 'All the candy is gone! What a horde!' : 'All the candy is gone! Down, down, down into the anthill...') : flies ? 'You did it! But... is it taking off?' : folds ? 'You did it! And now everything is folding flat...' : sum.won ? 'You did it!' : 'Oh no!', folds ? 4500 : 1800);
}

// ---- Input ---------------------------------------------------------------------------------------------------------

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const [c, r] = scene.toCell(e.clientX, e.clientY);
  scene.hover = { c, r };
});
canvas.addEventListener('pointerleave', () => { scene.hover = null; });
// Round worlds: drag to turn them; a tap that doesn't move is still a tap.
let held = null;
const canDrag = () => Boolean(scene.look(round, W, H)); // (a big board on a phone: drag it about)
canvas.addEventListener('pointerdown', (e) => {
  if (!round.globe && !canDrag()) { tap(e); return; }
  if (held) return;
  held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), far: 0, v: 0 };
  scene.spin = 0;
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (held?.id !== e.pointerId) return;
  const dx = e.clientX - held.x, dy = e.clientY - held.y, now = performance.now();
  if (!held.moved && Math.hypot(dx, dy) < 9) return;
  if (!held.moved) { held.moved = true; closePop(); scene.hover = null; }
  if (round.globe) scene.drag(dx, dy); else { scene.pan.x += dx; scene.pan.y += dy; }
  held.v = -dx / Math.max(8, now - held.at) * 4;
  held.x = e.clientX; held.y = e.clientY; held.at = now;
});
const letGo = (e) => {
  if (held?.id !== e.pointerId) return;
  const was = held;
  held = null;
  if (!was.moved) { if (e.type === 'pointerup') tap(e); } else if (performance.now() - was.at < 80) scene.spin = Math.max(-4, Math.min(4, was.v));
};
canvas.addEventListener('pointerup', letGo);
canvas.addEventListener('pointercancel', letGo);
for (const [id, way] of [['spinL', -1], ['spinR', 1]]) {
  $(id).addEventListener('pointerdown', () => { if (round.globe) scene.turning = way; closePop(); });
  $(id).addEventListener('click', () => { if (playing && R.flipRing(round, way < 0 ? 0 : 1)) { flush(); hud(); } $(id).blur(); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(ev, () => { scene.turning = 0; });
}
window.addEventListener('keyup', (e) => { side()?.key(e, false); if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') scene.turning = 0; });

let pinning = null; // (a rubber band that's waiting for its other pin)
function tap(e) {
  if (side()) return;
  if (!playing || scene.tipping || round.phase === 'won' || round.phase === 'lost') return;
  if (onStar(e) && throwRing()) return;
  const [c, r] = scene.toCell(e.clientX, e.clientY);
  scene.hover = { c, r };
  if (R.isRaid(round)) { raidTap(c, r); return; }
  if (round.level.sea && seaTap(e)) return;
  if (round.level.toy && toyTap(e, c, r)) return;
  if (round.level.drop && dropTap(e, c, r)) return;
  if (round.level.paper && pageTap(e, c, r)) return;
  if (round.level.dream && nightTap(e)) return;
  if (round.level.pod && podTap(e)) return;
  if (round.level.song && songTap(e)) return;
  if (round.level.feast && feastTap(e, c, r)) return;
  for (const g of round.gulps ?? []) {
    // (its tummy is taller than its tiles, and it may be hanging over a tower)
    const p = scene.toScreen(g.x, g.y), f = (p.f ?? 1) * g.reach / R.GULP_REACH;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y + 26 * f) > 50 * f) continue;
    if (R.tickle(round, g)) { flush(); return; }
    if (round.level.waltz) continue; // (nobody in there: build under it if you like)
    status(round.phase === 'wave' ? 'Nobody in its tummy yet!' : 'Shhh, it\'s asleep! 😴', 1500);
    return;
  }
  if (round.holes) {
    const mine = round.holes[1].a.join() === `${c},${r}`;
    if (scene.moving) {
      if (mine) scene.moving = false;
      else if (R.moveHole(round, c, r)) { scene.moving = false; flush(); } else status('It can go on any glowing spot', 1600);
      hud();
      return;
    }
    if (mine) {
      if (round.phase === 'build') { scene.moving = true; scene.picked = null; closePop(); status('Tap where the blue swirl should go', 2400); hud(); } else status('You can move it when this wave is over', 1800);
      return;
    }
  }
  if (round.level.decoys && !scene.picked && round.baskets.some((b) => Math.hypot(b.x - (c + 0.5) * R.TILE, b.y - (r + 0.5) * R.TILE) < R.TILE * 1.2) && !R.towerOn(round, c, r)) {
    closePop();
    if (sendDecoy(round)) flush();
    else status(round.phase !== 'wave' ? 'Tap your basket when bees are coming!' : round.sugar < DECOY_COST ? 'Not enough sugar for a decoy yet!' : 'Three decoys are out already!', 1800);
    hud();
    return;
  }
  if (round.level.stamps && !R.towerOn(round, c, r)) {
    const pushed = pushStamper(round, (c + 0.5) * R.TILE, (r + 0.5) * R.TILE);
    if (pushed) { if (pushed === 'tired') status('Phew! Let that stamper get its breath back', 1500); else flush(); return; }
  }
  if (round.bridge?.keys.has(`${c},${r}`)) {
    closePop();
    if (R.raiseBridge(round)) flush();
    else status(round.phase !== 'wave' ? 'Tap the bridge when ants are on it!' : round.bridge.up ? 'It\'s up already!' : 'The bridge needs a rest first', 1800);
    return;
  }
  const t = R.towerOn(round, c, r);
  if (t?.kind === 'gate' && !scene.picked) { R.swingGate(round, t); flush(); } // (one tap: shut or open, and its panel)
  if (t) {
    scene.selected = scene.selected === t ? null : t;
    if (scene.selected) { scene.picked = null; placePop(); } else closePop();
    hud();
    return;
  }
  closePop();
  if (round.rings && c < 0) { if (scene.picked) status('Tap a glowing spot on a ring', 1600); return; }
  if (!scene.picked) {
    if (c >= 0 && r >= 0 && c < round.cols && r < round.rows) status('Pick a tower below first', 1600);
    return;
  }
  const kind = scene.picked;
  if (R.build(round, kind, c, r)) {
    flush();
    if (round.flats && isFlat(round, c, r) && !FLOATS.has(kind) && !seen.mud) { seen.mud = true; status('Built on the mud! It\'ll be under water when the tide comes in', 3200); }
    if (kind === 'rubber') { pinning = round.towers.at(-1); scene.picked = null; status('📌 Now tap where the OTHER pin goes. Stretch it right across the path!', 4000); hud(); return; }
    if (kind === 'progbot' && !seen.cards) { seen.cards = true; status('🤖 Tap your Program-Bot to pick its three cards!', 3600); }
    // Keep the tower picked while you can afford another.
    if (round.sugar < R.TOWERS[kind].cost) scene.picked = null;
  } else if (kind === 'jawbreaker' && !round.path.keys.has(`${c},${r}`)) {
    status('Jawbreakers go on the path!', 1800);
  } else if (kind === 'jawbreaker' && !R.onPathSpot(round, c, r)) {
    status('Not right at the start of the path, or by the basket', 1800);
  } else if (round.nobuild?.has(`${c},${r}`)) {
    status(round.whirl ? 'That\'s Charybdis! Build on a raft' : round.galleon ? 'That\'s where the ship sails!' : 'Somebody\'s using that bit!', 1800);
  } else if (round.land && kind !== 'jawbreaker' && !round.path.keys.has(`${c},${r}`) && !R.isRock(round, c, r) && !R.towerOn(round, c, r) && R.inZone(round, c, r) && isFlat(round, c, r) && !FLOATS.has(kind) && !lowTide(round)) {
    status('That\'s under water just now! Only floating towers go there', 2200);
  } else if (round.feast?.chairs && !round.feast.chairs.some((q) => q[0] === c && q[1] === r)) {
    status('No chair there! Towers only sit on chairs', 1800);
  } else if (round.level.cake) {
    status('Build on the round seats on the cake', 1800);
  } else if (round.feast?.laneKeys?.has(`${c},${r}`)) {
    status('That\'s your runners\' way home!', 1600);
  } else if (round.land && kind !== 'jawbreaker' && !round.path.keys.has(`${c},${r}`) && !isFlat(round, c, r) && isLand(round, c, r) === FLOATS.has(kind)) {
    status(FLOATS.has(kind) ? 'That one floats! Put it on the water' : 'Splash! That one can\'t swim. Build on land', 2000);
  } else if (kind !== 'jawbreaker' && round.path.keys.has(`${c},${r}`)) {
    status('Not on the path! Build on the grass beside it', 1800);
  } else if (round.level.noBuild) {
    status('No building here! Tap a tower to upgrade it', 2000);
  } else if (R.inRiver(round, c, r)) {
    status('That\'s the river! Build on the ground', 1800);
  } else if (round.planks?.site.join() === `${c},${r}`) {
    status('The builders need that spot! Build beside it', 1800);
  } else if (R.tooNear(round, c, r)) {
    status('Too crumbly here! Build further from the anthill', 2000);
  } else if (round.wash?.join() === `${c},${r}`) {
    status('That\'s where they climb out! Build beside it', 1800);
  } else if (round.ride && c >= R.RIDE) {
    status(kind === 'wafer' ? 'A wall won\'t stay on a snail!' : `Not enough sugar yet. Pop some ${foes()}!`, 1800);
  } else if (round.laneKeys?.has(`${c},${r}`)) {
    status('That\'s the giant snail\'s lane! Build on its back instead', 2200);
  } else if (round.stairs?.has(`${c},${r}`)) {
    status('Not on the stairs! Build beside them', 1800);
  } else if (round.floatKeys && !round.floatKeys.has(`${c},${r}`)) {
    status('Nothing to stand on there! Build on the furniture', 1800);
  } else if (R.towersLeft(round) < 1 && R.canBuildHere(round, c, r, kind)) {
    status('No more towers on this level! Upgrade or sell one', 2200);
  } else if (!R.inZone(round, c, r)) {
    status('Build on the bright side only!', 1800);
  } else if (R.isCrater(round, c, r) && !R.towerOn(round, c, r)) {
    status('Leave the ants one way through!', 1800);
  } else if (round.gulps?.[0].spots.some((p) => p[0] === c && p[1] === r)) {
    status('That\'s where the burps land! Build beside it', 1800);
  } else if (round.mail?.keys.has(`${c},${r}`)) {
    status('That\'s the mail trail! Leave it clear for your couriers', 1800);
  } else if (round.stamps?.some((p) => p[0] === c && p[1] === r)) {
    status('The Judge stamped that! Pop him to rub it off', 1800);
  } else if (round.wall?.some((p) => p[0] === c && p[1] === r)) {
    status('That\'s the garden wall! Build beside it', 1800);
  } else if (R.isRock(round, c, r)) {
    status(round.level.isles && round.voids.has(`${c},${r}`) ? 'That\'s empty space! Build on an island' : round.open ? 'Something odd is in the way! Build somewhere else' : 'A rock is in the way! Build somewhere else', 1800);
  } else if (round.sugar < R.TOWERS[kind].cost) {
    status(`Not enough sugar yet. Pop some ${foes()}!`, 1800);
  }
  hud();
}

const POKES = { fuseCold: 'Tap it when it\'s fizzing!', lensCold: 'It\'s cold just now. It heats up when toys come', puffed: 'Get your breath back!', drawIdle: 'Tap it when toys are on it!', drawRest: 'That domino needs a rest', dominoIdle: 'Tap them when toys are coming!', kitten: 'Shhh. Don\'t wake her!' };
/** Things on the table to tap: the other pin, dominoes, drawbridges, sprinkles, the lens and the fuses. */
function toyTap(e, c, r) {
  const p = scene.toBoard(e.clientX, e.clientY), done = () => { flush(); hud(); return true; };
  const loose = pinning && round.towers.includes(pinning) ? pinning : null;
  if (loose) {
    if (setPin(round, loose, c, r)) { pinning = null; closePop(); return done(); }
    if (R.towerOn(round, c, r) === loose) { pinning = null; return false; }
    status('The other pin goes on a free spot, not too far away', 2000); return true;
  }
  const t = R.towerOn(round, c, r);
  if (t?.kind === 'domino' && t.ready && round.phase === 'wave' && !scene.picked && round.ants.length) { tip(round, t); closePop(); return done(); }
  const got = t || scene.picked ? false : poke(round, p.x, p.y) || (scene.picked ? false : null);
  if (!got) return false;
  closePop();
  if (POKES[got]) { status(POKES[got], 1600); return true; }
  return done();
}
/** At the picnic: your blanket, the captain, the crayon, the drawbridge, somebody posing. Or whisk a tower off to another spot. */
const FEAST_SAYS = { wait: 'Wait till they set off!', full: 'Three runners at a time! Let one get home first', poor: 'A runner needs 2 sugar', resting: 'The captain\'s getting their puff back', crayonRest: 'The crayon needs a moment', bridgeRest: 'The bridge isn\'t ready yet' };
function feastTap(e, c, r) {
  const t = scene.selected; if (t && !scene.picked && round.level.hops && round.feast.hop > 0 && !R.towerOn(round, c, r) && hop(round, t, c, r)) { closePop(); flush(); hud(); return true; }
  if (scene.picked && R.canBuildHere(round, c, r, scene.picked)) return false;
  const p = scene.toBoard(e.clientX, e.clientY), did = tapFeast(round, p.x, p.y); if (!did) return false;
  closePop(); if (FEAST_SAYS[did]) status(FEAST_SAYS[did], 1600); flush(); hud(); return true;
}
$('trayBtn').onclick = () => { turnTray(round); scene.picked = null; sound.play('tick'); hud(); $('trayBtn').blur(); };
/** What's going on at the picnic, on the wave line. */
function feastHud(s) {
  const L = s.level, F = s.feast, on = s.phase === 'wave', say = [];
  if (L.photos) say.push(`📸 ${Math.min(F.photos, L.photos)} of ${L.photos}`);
  if (L.relay) say.push(`${TEAMS[teamOf(s)].name}' turn`);
  if (L.whistle && on) say.push(`🎺 ${Math.max(0, Math.ceil(L.whistle - F.whistleT))}`);
  if (L.bell && on && s.waveT < L.bell && s.ants.some((a) => a.kind === 'platypus')) say.push(`🔔 ${Math.ceil(L.bell - s.waveT)}`);
  if (L.tug && on) say.push(`🥪 ${F.home} safe`);
  if (say.length) $('waveLine').textContent += ` · ${say.join(' · ')}`;
  $('trayBtn').textContent = F.tray ? '🍭 Towers' : '🧺 More';
}
function feastTips(e) {
  if (e.type === 'build') { const say = { oven: 'Every few guests it sees fed, it bakes a RAINBOW CUPCAKE for a tower nearby', pickle: 'Everybody stops to admire a pickle. Somebody admires them most of all', camera: 'FLASH! It dazzles everybody close by', drum10: 'Everybody inside the ring works quicker', lamp10: 'It lights them up, so every other tower helps more', paint10: 'Three colours of paint. The more they\'ve got on, the quicker they fill up', chime10: 'Whoosh! It blows them back down the path', net10: 'Sticky pollen: it slows them all down' }[e.kind]; if (say) first(e.kind, say, 3600); if (round.level.hops && round.towers.length > 1) first('hops', 'Your BLANKET can whisk one tower a wave: tap a tower, then tap an empty spot', 4200); }
  if (e.type === 'ready10') first('ready10', `Here comes the whistle! Everybody moves one chair round, the way the arrows point`, WARN * 1000 + 800);
  if (e.type === 'cupcake') first('cupcake', 'A RAINBOW CUPCAKE! That tower works much harder till it\'s finished it', 3000);
  if (e.type === 'barrel10') first('barrel10', 'Barrel\'s empty! Now it runs, but it fills up quicker', 2800);
  if (e.type === 'honk') first('honk', 'PARP! That bee\'s asleep, and it still made your tower jump', 2800);
  if (e.type === 'crease') first('crease', 'Fold! Origami krakens hop along the path', 2600);
  if (e.type === 'photo' && round.level.photos) first('photo', 'CLICK! Cameras catch poses, and so can your finger', 3000);
  if (e.type === 'strike') first('strike', 'He strikes a pose. He\'s holding very, very still', 3000);
  if (e.type === 'admire') first('admire', 'He\'s found a pickle! He\'ll look at that for ages', 3000);
  if (e.type === 'nibble') status('He took two, very politely. Then he came back for more', 3000);
  if (e.type === 'restock') first('restock', 'No hungry towers? Then the oven fills the basket up again! +1', 3200);
  if (e.type === 'dinner') status('DING DING! Dinner! He tips his goggles, and off he goes 🥽', 3600);
  if (e.type === 'home10') first('home10', 'One sandwich safe on your blanket! You get it back after the wave', 3200);
  if (e.type === 'shared' && e.n) status(`Your team saved ${e.n}! Back on the pile 🥪`, 2800);
  if (e.type === 'captain') status(TEAMS[e.who].say, 2600);
  if (e.type === 'team') { if (e.who) status(`Go, ${TEAMS[e.who].name}! New towers in the dock. The old ones stay`, 3800); if (scene.picked && !R.towerKinds(round).includes(scene.picked)) scene.picked = null; }
  if (e.type === 'tide10') first(`tide10${e.up}`, e.up ? 'TIDE\'S IN! Paddling\'s slow. Only buoys work down there' : 'Tide\'s out! Everything on the sand works again', 3200);
  if (e.type === 'doodle') status('Scribble scribble! Everybody goes the long way round', 2400);
  if (e.type === 'lift10') status('Up goes the bridge! Everybody queues, very nicely', 2400);
  if (e.type === 'encore') status(`Encore ${e.n}: ${e.name}! 🎉`, 3800);
  if (e.type === 'oneMore') status(`${e.left} more photos to go! Somebody else has turned up 📸`, 3800);
}
/** On stage: a claw, a prism beetle, a snipped string, or the maestro himself. */
function songTap(e) {
  if (scene.picked) { const [c, r] = scene.toCell(e.clientX, e.clientY); if (R.canBuildHere(round, c, r, scene.picked)) return false; }
  const p = scene.toBoard(e.clientX, e.clientY), did = tapSong(round, p.x, p.y); if (!did) return false; closePop(); if (did === 'resting') status('That claw needs a little rest', 1400); flush(); hud(); return true;
}
/** The first time anything new happens. */
function songTips(e) {
  if (e.type === 'build') { const say = { drum: 'See the ring? Every tower inside it plays on the beat, for DOUBLE. Tap the drum, and tap along!', band: 'Tap the bandstand to choose who plays', fork: round.towers.filter((t) => t.kind === 'fork').length > 1 ? 'A string! Anybody who walks into it gets plucked back' : 'Now build another fork, across the path', clapper: 'BONG! It rings the colour back into grey tiles', lens: 'Four notes in four colours, for four different players' }[e.kind]; if (say) first(`${e.kind}${e.kind === 'fork' ? round.towers.filter((t) => t.kind === 'fork').length > 1 : ''}`, say, 3800); }
  if (e.type === 'perfect') first('perfect', 'PERFECT! Everybody plays better for two beats', 2600);
  if (e.type === 'mood') first(`mood${e.mood}`, e.mood === 'forte' ? 'LOUD! He\'s waving his claws about, and everybody hurries' : 'Softly... everybody tiptoes. Now\'s your chance!', 3000);
  if (e.type === 'soak') first('soak', 'It soaked that up! It needs TWO different colours at once', 3400);
  if (e.type === 'plucked') first('plucked', 'TWANG! Back two tiles. (After four goes, they learn to duck)', 3200);
  if (e.type === 'snipped9') first('snipped9', 'Snip! TAP the broken string to tie it up again', 3400);
  if (e.type === 'startled') first('startled', 'CRASH! The spider got such a fright, it dropped its scissors', 3000);
  if (e.type === 'hush') status('Everything\'s gone grey, and SILENT. Build BELL-CLAPPERS, and ring the colour back!', 6000);
  if (e.type === 'clap' && e.both) first('both', 'BOTH claws at once! The whole moon heard that', 2800);
  if (e.type === 'beetle' && e.more) first('beetle', 'Yes! That block\'s playing now', 2200);
  if (e.type === 'layer') status(`${e.name}! You can hear it again${e.n < e.of ? ', and some colour\'s come back' : '. All of it!'} 🎶`, 3400);
}
const POD_SAYS = { dockFull: 'There\'s no more room on its back', dockPoor: 'Not enough sugar to build on a whale just now' };
/** Up in the clouds: a tangle, a frizzy chime, or a whale's back. Or take hold of the flower. */
function podTap(e) {
  const p = scene.toBoard(e.clientX, e.clientY); if (round.flower && Math.hypot(p.x - round.flower.x, p.y - round.flower.y) < 40) { closePop(); scene.picked = null; pulling = e.pointerId; canvas.setPointerCapture?.(e.pointerId); return true; }
  const did = tapSky(round, p.x, p.y); if (!did) return false; closePop(); if (POD_SAYS[did]) status(POD_SAYS[did], 1800); else { flush(); hud(); } return true;
}
let pulling = null;
canvas.addEventListener('pointermove', (e) => { if (pulling !== e.pointerId || !round.flower) return; const p = scene.toBoard(e.clientX, e.clientY); pullFlower(round, p.x, p.y); });
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, (e) => { if (pulling === e.pointerId) pulling = null; });
const NIGHT_SAYS = { bellSoon: 'The bell isn\'t ready. Wake some more friends first', bellLater: 'Save the bell for when they\'re all here!' };
/** Things in the dark to tap: a Zzz bubble, a hedge's mirror, a tower that's nodded off, the dawn bell. */
function nightTap(e) {
  const p = scene.toBoard(e.clientX, e.clientY), did = tapNight(round, p.x, p.y); if (!did) return false;
  closePop(); if (NIGHT_SAYS[did]) status(NIGHT_SAYS[did], 1800); else { flush(); hud(); }
  return true;
}
const PAGE_SAYS = { later: 'Draw your walls BEFORE the wave starts', noCrayon: 'No crayon left just now!', foldLater: 'Fold it in the middle of a wave, when it\'s busy', foldRest: 'The page needs a rest before it folds again', foldOn: 'It\'s folded already!' };
/** Things on the page to tap: a square to draw a wall on, the fold, a smudge, a badger. */
function pageTap(e, c, r) {
  if (R.towerOn(round, c, r)) return false;
  const p = scene.toBoard(e.clientX, e.clientY), can = scene.picked && R.canBuildHere(round, c, r, scene.picked);
  const did = tapPage(round, p.x, p.y) || (can ? false : drawWall(round, c, r));
  if (!did) return false;
  closePop();
  if (PAGE_SAYS[did]) status(PAGE_SAYS[did], 1800); else { flush(); hud(); }
  return true;
}
const PRODS = { dragonNap: 'Shhh. It\'s having a nap till the wave starts', laughing: 'Let it get its breath back!', nose: 'Tissue Blowers near its nose keep the tickle down' };
/** Things in the drop to tap: a wall of foam, a gate (to switch it, or hold it shut), the dragon. */
function dropTap(e, c, r) {
  const p = scene.toBoard(e.clientX, e.clientY), t = R.towerOn(round, c, r);
  const did = t ? tapTower(round, t) : scene.picked && !round.path.keys.has(`${c},${r}`) ? false : prod(round, p.x, p.y);
  if (!did) return false;
  closePop();
  if (PRODS[did]) status(PRODS[did], 1800); else { flush(); hud(); }
  return true;
}
/** Things on the water to tap: the mailbag, a head's nose, the Kraken's docks, a flag for the Captain. */
function seaTap(e) {
  const p = scene.toBoard(e.clientX, e.clientY), near = (q, far) => Math.hypot(q.x - p.x, q.y - p.y) < far;
  const done = () => { closePop(); flush(); hud(); return true; };
  if (round.bag && near(round.bag, 48)) { pullBag(round); return done(); }
  for (const h of round.heads ?? []) {
    if (!near({ x: h.x + 26, y: h.y }, 44) && !near(h, 30)) continue;
    if (sneeze(round, h.i)) return done();
    status(round.phase !== 'wave' ? 'Zzz. Tickle it when they\'re coming!' : h.away > 0 ? 'It\'s gone to blow its nose!' : 'Its nose needs a rest first', 1600);
    return true;
  }
  for (const d of round.sort?.docks ?? []) {
    if (!near(d, 40)) continue;
    if (postTo(round, d)) return done();
    status(round.phase === 'wave' ? 'No letters just now!' : 'Letters come when a wave does!', 1600);
    return true;
  }
  const [c, r] = scene.toCell(e.clientX, e.clientY);
  if (round.galleon && !scene.picked && !R.towerOn(round, c, r) && c >= 0 && r >= 0 && c < round.cols && r < round.rows) { placeFlag(round, p.x, p.y); return done(); }
  return false;
}

/** Ant Raid taps: dig (in dig mode), pick a path, or say what a tower does. */
function raidTap(c, r) {
  const s = round;
  if (scene.digging) {
    if (R.digTunnel(s, c, r)) { scene.digging = false; flush(); }
    else if (!s.path.keys.has(`${c},${r}`)) status('Tunnels go on the path!', 1600);
    else status('Not right by the anthill or the basket, or on a tunnel', 1800);
    hud();
    return;
  }
  const on = R.routesOnCell(s, c, r);
  if (on.length) {
    // (where paths share a tile, each tap picks the next one)
    const next = on.includes(s.pick) ? on[(on.indexOf(s.pick) + 1) % on.length] : on[0];
    if (R.pickPath(s, next)) { flush(); status(R.raidRoutes(s).length > 1 ? `Your ${s.level.letters ? 'critters' : s.swap ? foes() : 'ants'} go this way now!` : 'This way!', 1400); }
    hud();
    return;
  }
  const t = R.towerOn(s, c, r);
  if (t) status(`${R.TOWERS[t.kind].name}: ${sayOf(s, t.kind)}`, 2000);
}

$('waveBtn').onclick = () => { if (!scene.tipping && R.sendWave(round)) { scene.moving = false; flush(); hud(); } $('waveBtn').blur(); };
$('fastBtn').onclick = () => { fast = !fast; $('fastBtn').classList.toggle('on', fast); $('fastBtn').setAttribute('aria-pressed', String(fast)); $('fastBtn').blur(); };

window.addEventListener('keydown', (e) => {
  if (!playing || !$('intro').hidden) return;
  if (side()) { if ($('end').hidden && !e.metaKey && !e.ctrlKey && side().key(e, true)) e.preventDefault(); return; }
  if (R.isRaid(round)) {
    const kinds = R.insectKinds(round);
    if (e.key >= '1' && e.key <= '9' && kinds[Number(e.key) - 1]) send(kinds[Number(e.key) - 1]);
    else if (e.key === 't' || e.key === 'd') toggleDig();
    else if (e.key === 'f') $('fastBtn').click();
    else if (e.key === ' ' && round.swap) doTrick();
    else if (e.key === 'Escape') { scene.digging = false; hud(); }
    else return;
    e.preventDefault();
    return;
  }
  const shown = inDock(round);
  if (e.key >= '1' && e.key <= '9' && shown[Number(e.key) - 1]) pick(shown[Number(e.key) - 1]);
  else if (e.key === ' ' || e.key === 'Enter') $('waveBtn').click();
  else if (round.globe && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { scene.turning = e.key === 'ArrowLeft' ? -1 : 1; closePop(); }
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
  if (side()) {
    requestAnimationFrame(frame); // (first, so one bad frame can never freeze the game)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    side().frame(ctx, W, H, now, dt, paused || document.visibilityState !== 'visible');
    if (endAt && now >= endAt) { endAt = 0; $('end').hidden = false; }
    return;
  }
  if (playing && !paused && document.visibilityState === 'visible') {
    if (round.rings && scene.selected && round.phase === 'wave') placePop(); // (it's riding along)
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
setMode();
hud();
showLevels();
if (params.has('play') && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// For screenshots and trying things out.
window.ants = { get round() { return round; }, start, R, scene, flush, hud, nest, keep, nestWon, castleWon, openMountain, best: (i, n) => { progress.best[i] = n; } };
installTouchText();
