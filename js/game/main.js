// Sprinkle Farm v2 page: game loop, autosave, camera, input, sound and HUD.
import * as G from './rules.js';
import * as Save from './save.js';
import * as Cam from './camera.js';
import { drawWorld, burstConfetti, spawnEffects } from './render.js';
import { createSound, soundFor } from './sound.js';
import { UFO_TAP, MONSTER_TAP } from '../art/disasters.js';
import { TAPS, heightOf } from '../art/disasters2.js';
import { TAPS3, heightOf3, drawGalleon } from '../art/disasters3.js';
import { drawSaucer } from '../invaderslab/scene.js';
import { drawAnt, drawTower as drawAntTower } from '../antlab/scene.js';
import { drawRobot as drawLabRobot, drawCardIcon } from '../robotlab/scene.js';
import { drawRunner, drawSweet } from '../dinolab/scene.js';
import { drawGumBall, drawThing } from '../gumlab/scene.js';
import { drawMould, drawWafer, drawSpout, drawDrops } from '../choclab/scene.js';
import { drawSegment, drawLeaf, drawButterfly } from '../crawllab/scene.js';
import { drawBrick, drawPaddle, drawJawbreaker } from '../bouncelab/scene.js';
import { drawBlock } from '../blockslab/scene.js';
import { drawCrossSnail, drawVeg } from '../crosslab/scene.js';
import { drawBubble, drawVolcano } from '../sodalab/scene.js';
import { drawMouse, drawKitten, drawCheese } from '../mazelab/scene.js';
import { drawKettle, drawPipe, drawFrozen } from '../pipelab/scene.js';
import { drawDragon } from '../dragonlab/scene.js';
import { drawMachine, drawGumball, drawMallet, GUM } from '../towerlab/scene.js';
import { drawWhale, drawBear, drawHopCloud } from '../cloudlab/scene.js';
import { drawBucket, drawCornPot, drawPopcornBall } from '../pinlab/scene.js';
import { drawBalloon, BALLOON_COLORS } from '../balloonlab/scene.js';
import { drawLander, drawStar } from '../landerlab/scene.js';
import { drawBlob, drawBean } from '../jarlab/scene.js';
import { drawMonster, drawCup, colourOf } from '../lemonlab/scene.js';
import { drawChef, drawCrate, drawPuddle } from '../shovelab/scene.js';
import { CANDY } from '../art/palette.js';
import { drawSurfer, drawCherry } from '../surflab/scene.js';
import { drawBoat, drawLighthouse } from '../foglab/scene.js';
import { drawBee, drawFlower, drawHive } from '../hivelab/scene.js';
import { drawKart } from '../racelab/scene.js';
import { drawCupcake, drawBear as drawRallyBear, drawTray, TRAYS } from '../rallylab/scene.js';
import { drawDonut, drawTower, ICINGS } from '../donutlab/scene.js';
import { drawGlider, drawTwister, drawCrop as drawGlideCrop } from '../glidelab/scene.js';
import { drawGummyMonster, drawFood } from '../snacklab/scene.js';
import { drawRocket, drawMallow } from '../toastlab/scene.js';
import { drawJellyBunny } from '../lulllab/scene.js';
import { drawSingCloud, NOTE_COLORS } from '../songlab/scene.js';
import { drawPinata } from '../whacklab/scene.js';
import { walkTo } from './farmer.js';
import { fmt } from './format.js';
import { ISLANDS, DEPTH } from '../farmgrowth.js';
import { CROPS, CROP_BY_ID, drawCrop, setCropSkin } from '../art/crops.js';
import { drawFox, drawHelper, drawBurglar } from '../art/characters.js';
import { PROP_NAMES } from '../art/bigtable.js';
import { APP_VERSION } from '../version.js';
import { saveKeyFor } from './players.js';
import { track, countDevice } from '../analytics.js';
import { choosePlayer, candyIcon } from './picker.js';
import { hasFactory, layoutFor } from './strikefarm.js';
import { createFactoryPanel } from './factoryui.js';

const $ = (id) => document.getElementById(id);
let factoryPanel = null; // the Candy Factory side panel (made once the game is loaded)
const canvas = $('farm');

// A two-finger click on a trackpad (or Ctrl-click, or a long press) would
// open the browser's "Save image as" menu over the game. The click itself
// still counts as a normal tap; only the menu (and dragging the picture
// away) is stopped.
for (const ev of ['contextmenu', 'dragstart']) {
  document.addEventListener(ev, (e) => { if (e.target?.tagName === 'CANVAS') e.preventDefault(); });
}
const ctx = canvas.getContext('2d');
const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// Counting plays (no names or saves; see analytics.js): this device, today.
countDevice();
/** The bonus game open over the farm (for counting starts and results), or null. */
let openGame = null;
function gameOpened(name) { openGame = name; track(`game/${name}/start`); }

// Whose farm? Every visit starts on the "Who's farming?" screen.
const player = await choosePlayer();
const saveKey = saveKeyFor(player.id);
// The Easter egg: a few farms are a big coffee cup, growing coffee, tea and biscotti.
const coffee = layoutFor(player.name) === 'coffee';
G.useLayout(coffee ? 'coffee' : 'candy');
setCropSkin(coffee ? 'coffee' : 'candy');
const loaded = Save.load(localStorage, saveKey);
/** The save text this tab last read or wrote (see Save.saveFarm). */
let mySave = null;
try { mySave = localStorage.getItem(saveKey); } catch { /* blocked */ }
/** A brand-new farm: helper strikes (the Big Table) are part of it from the start. */
const freshGame = () => ({ ...G.newGame(), strikes: G.newStrikes(true, true) });
let game = loaded ?? freshGame();
// Helper strikes (the Big Table): on for every farm, old saves too. When
// helpers stop work the farm invites you to talk; "Not now" sends them back.
game = { ...game, strikes: { ...(game.strikes ?? G.newStrikes()), on: true, byDefault: true } };
// The Candy Factory: one farmer's (see strikefarm.js).
game = { ...game, factory: { ...game.factory, on: hasFactory(player.name) } };
let W = 800, H = 600;

const groundCanvas = document.createElement('canvas');
const ui = {
  hover: null, farmer: null, pops: new Map(), effects: [], confetti: [], tumbles: [], shakeUntil: 0, reduced,
  ground: groundCanvas.getContext ? { canvas: groundCanvas, ctx: groundCanvas.getContext('2d'), dpr: 1 } : null,
};

const sound = createSound();
sound.setEnabled(game.sound);
const unlockAudio = () => sound.unlock();
// Browsers only allow sound to start inside certain gestures, and which
// ones differ (iOS Safari ignores pointerdown, for example), so try on all
// of them, every time: cheap once audio is running, and it brings sound
// back after iOS interrupts it.
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'click', 'keydown']) {
  window.addEventListener(ev, unlockAudio, { capture: true, passive: true });
}

// ---- Camera ----------------------------------------------------------------

const AUTOSAVE_MS = 5000;
let cam = { cx: 0, cy: 0, b: 48 };
let camTarget = null; // glide here, unless the player takes over

function islandBox(i) {
  const box = Cam.boxOf(ISLANDS[i].tiles);
  // Include the bridge so you can see where it joins.
  for (const p of ISLANDS[i].bridge) {
    box.minX = Math.min(box.minX, p.x); box.maxX = Math.max(box.maxX, p.x);
    box.minY = Math.min(box.minY, p.y); box.maxY = Math.max(box.maxY, p.y);
  }
  box.maxY += 1; // room for the soil cliff and tall crops
  return box;
}

const hudPad = () => (W < 900 ? 30 : 70);
/**
 * Frame a box of tiles. On a narrow screen the HUD stacks over the top half,
 * so the box is fitted into the open space between the HUD and the Planting
 * bar instead of the middle of the screen.
 */
function frameBox(box, opts = {}) {
  if (W >= 900) return Cam.frame(box, W, H - 160, { pad: hudPad(), ...opts });
  const hud = document.querySelector('.hud')?.getBoundingClientRect();
  const pick = document.querySelector('.pickbar')?.getBoundingClientRect();
  const top = hud ? hud.bottom : 0;
  const bottom = pick && pick.height ? pick.top : H - 130;
  const room = Math.max(160, bottom - top);
  const cam = Cam.frame(box, W, room, { pad: hudPad(), ...opts });
  // Move the view so the box sits in the middle of that space.
  const shift = (top + room / 2) - H / 2;
  return { ...cam, cy: cam.cy - shift / (cam.b * DEPTH) };
}
const frameIsland = () => {
  const i = G.shownIsland(game);
  const started = G.islandProgress(game) > 0 || game.farm.bridges.size > 0 || i === 0;
  // Before the next island has started, frame the one just finished.
  return frameBox(islandBox(started ? i : Math.max(0, i - 1)));
};
const frameWhole = () => {
  const pts = [...game.farm.land, ...game.farm.bridges].map((k) => k.split(',').map(Number));
  if (!G.farmComplete(game)) pts.push(...ISLANDS[G.shownIsland(game)].tiles);
  return frameBox(Cam.boxOf(pts), { minTile: Cam.MIN_TILE });
};

// ---- Canvas sizing ---------------------------------------------------------

function resize() {
  const r = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = r.width || 800;
  H = r.height || 600;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (ui.ground) ui.ground.dpr = dpr;
}
new ResizeObserver(resize).observe(canvas);
resize();
cam = frameIsland();

// ---- Loops -----------------------------------------------------------------

let last = performance.now();
function frame(t) {
  const dt = Math.max(0, Math.min(0.1, (t - last) / 1000));
  last = t;
  if (camTarget) {
    cam = Cam.glide(cam, camTarget, dt);
    if (Cam.near(cam, camTarget)) camTarget = null;
  }
  ctx.clearRect(0, 0, W, H);
  drawWorld(ctx, game, cam, W, H, Date.now(), ui);
  factoryPanel?.draw(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The Candy Factory panel at the side.
factoryPanel = createFactoryPanel({
  els: {
    box: $('factory'), canvas: $('factoryCanvas'), toggle: $('factoryToggle'), hint: $('factoryHint'),
    tools: [...document.querySelectorAll('#factory .ftools button')],
    costs: { glaze: $('costGlaze'), wrap: $('costWrap'), split: $('costSplit') },
    order: {
      title: $('orderTitle'), clock: $('orderClock'), ask: $('orderAsk'), bar: $('orderBar'),
      start: $('orderStart'), hintBtn: $('orderHint'), hintText: $('orderHintText'),
    },
    help: { btn: $('factoryHelpBtn'), box: $('factoryHelp'), close: $('factoryHelpClose') },
  },
  get: () => game,
  set: (next) => set(next),
  fmt,
  sound,
  banner: (title, sub) => showBanner(title, sub),
});
factoryPanel.refresh();

// Helpers, raiders and brambles only move while the game is on screen;
// crops grow by the clock either way.
let readyCount = 0;
let tickN = 0;
setInterval(() => {
  if (document.hidden || roundupOpen || strikeOpen || lightsOpen || cannonsOpen || invadersOpen || antsOpen || rescueOpen || dashOpen || gumOpen || chocOpen || crawlOpen || bounceOpen || blocksOpen || crossOpen || sodaOpen || mazeOpen || pipesOpen || dragonOpen || towerOpen || whackOpen || songOpen || matchOpen || lullOpen || toastOpen || snackOpen || glideOpen || cloudOpen || pinballOpen || balloonOpen || landerOpen || jarOpen || donutOpen || rallyOpen || lemonOpen || shoveOpen || surfOpen || fogOpen || hiveOpen || raceOpen) return; // the farm waits while a bonus game is open over it
  set(G.tick(game, Date.now()));
  factoryPanel.ticked();
  // A tiny twinkle when crops become ready (rate-limited in the sound module).
  if (++tickN % 5 === 0) {
    const now = Date.now();
    const n = Object.values(game.tiles).reduce((c, t) => c + (G.isReady(t, now) ? 1 : 0), 0);
    if (n > readyCount) sound.play('ready');
    readyCount = n;
  }
}, G.TICK_MS);

// Saving. Progress never goes backwards: if this farm is open in another
// tab too, the tab being played keeps whatever is further along in either,
// and a tab in the background catches up when it's looked at again.
let saveWarned = false;
function persist() {
  const r = Save.saveFarm(game, Date.now(), mySave, { hidden: document.hidden }, localStorage, saveKey);
  mySave = r.text;
  if (r.state !== game) adopt(r.state);
  if (!r.ok && !document.hidden && !saveWarned) {
    saveWarned = true;
    $('saveTrouble').hidden = false;
  } else if (r.ok && saveWarned) {
    saveWarned = false;
    $('saveTrouble').hidden = true;
  }
  return r.ok;
}
/** Play on from a farm brought in from another tab's save. */
function adopt(next) {
  game = next;
  sound.setEnabled(game.sound);
  renderHud();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const r = Save.catchUp(game, mySave, localStorage, saveKey);
  mySave = r.text;
  if (r.state !== game) adopt(r.state);
});
setInterval(persist, AUTOSAVE_MS);
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
window.addEventListener('pagehide', persist);

// ---- State changes and events ----------------------------------------------

function set(next) {
  if (next === game) return;
  let events;
  [events, game] = G.takeEvents(next);
  for (const e of events) handleEvent(e);
  renderHud();
}

/** "You grew an Octopus island!" (and something special for the very last one). */
function grewTitle(i) {
  const name = ISLANDS[i].shape.name;
  if (i === ISLANDS.length - 1 && ISLANDS.length >= 100) return `Island ${ISLANDS.length}! You grew them all!`;
  return `You grew ${/^[AEIOU]/i.test(name) ? 'an' : 'a'} ${name} island!`;
}

let bannerTimer = 0;
/** Banner lines for the end of a third-wave disaster (see disasters3.js). */
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function beaten3(e) {
  const engine = G.WAVE3[e.kind]?.engine;
  const gold = `+${fmt(e.gold)} gold`;
  if (engine === 'giant') return e.back ? `It gave back ${plural(e.back, 'crop', 'crops')} as candy · ${gold}` : `It went off happy · ${gold}`;
  if (engine === 'drop') return `You caught ${e.caught}! · ${gold}`;
  if (engine === 'swarm') return `You shooed ${e.shooed}! · ${gold}`;
  if (engine === 'pirates') return e.chased ? `They sailed away! · ${gold}` : `You caught ${e.caught}! · ${gold}`;
  return `All cleaned up · ${gold}`;
}
function left3(e) {
  const engine = G.WAVE3[e.kind]?.engine;
  if (!engine) return null;
  if (engine === 'giant') return e.lost ? `It went off with ${plural(e.lost, 'crop', 'crops')}. Tap it faster next time!` : 'It went off home';
  if (engine === 'drop') return `You caught ${e.caught}. Tap the mess to tidy it up!`;
  if (engine === 'swarm') return e.lost ? `They ran off with ${plural(e.lost, 'crop', 'crops')}. Shoo them faster next time!` : 'They all ran home';
  if (engine === 'pirates') return `They sailed off. You caught ${e.caught}. Tap the gumballs to tidy up!`;
  return 'It all dried up by itself';
}

function handleEvent(e) {
  const now = Date.now();
  if (e.gold !== undefined) e.goldText = fmt(e.gold);
  const name = soundFor(e);
  if (name) sound.play(name);
  spawnEffects(ui, e, now, reduced);
  factoryPanel?.onEvent(e);
  switch (e.type) {
    case 'land':
      e.keys.forEach((k, i) => ui.pops.set(k, now + i * 60));
      e.keys.slice(0, 6).forEach((_, i) => setTimeout(() => sound.play('pop'), i * 60));
      break;
    case 'bridge':
      camTarget = frameBox(islandBox(e.island));
      break;
    case 'island':
      showBanner(grewTitle(e.island), `Bonus +${fmt(e.bonus)} gold`);
      burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
      persist();
      break;
    case 'unlock':
      showBanner(`${coffee ? 'New crop' : 'New candy'}: ${CROP_BY_ID[e.crop].name}!`, 'Pick it in the Planting bar');
      break;
    case 'collected':
      $('bookNew').hidden = false;
      break;
    case 'moflin': {
      // One (or, on a farm that's already big, several at once) joined the farm.
      const n = e.colors.length;
      showBanner(n === 1 ? `A ${e.colors[0]} moflin joined your farm!` : `${n} moflins joined your farm!`, `Crops near ${n === 1 ? 'it' : 'them'} are worth ×${G.MOFLIN_MULT}`);
      break;
    }
    case 'roundup':
      showOffer(e.island);
      break;
    case 'lightson':
      showLightsOffer(e.island);
      break;
    case 'cannons':
      showCannonsOffer(e.island);
      break;
    case 'invaders':
      showInvadersOffer(e.island);
      break;
    case 'ants':
      showAntsOffer(e.island);
      break;
    case 'rescue':
      showRescueOffer(e.island);
      break;
    case 'dash':
      showDashOffer(e.island);
      break;
    case 'gum':
      showGumOffer(e.island);
      break;
    case 'choc':
      showChocOffer(e.island);
      break;
    case 'crawl':
      showCrawlOffer(e.island);
      break;
    case 'bounce':
      showBounceOffer(e.island);
      break;
    case 'bounceReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'All smashed!' : 'The bricks are smashed!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The jawbreaker bounced away', 'Nothing lost. Try again next time it hails!');
      }
      persist();
      break;
    case 'blocks':
      showBlocksOffer(e.island);
      break;
    case 'blocksReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Perfectly mended!' : 'The quake is mended!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The ground settled down', 'Nothing lost. Try again next quake!');
      }
      persist();
      break;
    case 'cross':
      showCrossOffer(e.island);
      break;
    case 'crossReward':
      if (e.won) {
        showBanner(e.stars === 3 ? "He's full of veggies!" : 'The snail ate his veggies!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The snail slid off home', 'Nothing lost. Try again next time he comes!');
      }
      persist();
      break;
    case 'soda':
      showSodaOffer(e.island);
      break;
    case 'maze':
      showMazeOffer(e.island);
      break;
    case 'pipes':
      showPipesOffer(e.island);
      break;
    case 'dragon':
      showDragonOffer(e.island);
      break;
    case 'tower':
      showTowerOffer(e.island);
      break;
    case 'cloud':
      showCloudOffer(e.island);
      break;
    case 'pinball':
      showPinballOffer(e.island);
      break;
    case 'balloon':
      showBalloonOffer(e.island);
      break;
    case 'lander':
      showLanderOffer(e.island);
      break;
    case 'donut':
      showDonutOffer(e.island);
      break;
    case 'donutReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one thud!' : 'The donuts are all popped!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The donuts rolled away on their own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'rally':
      showRallyOffer(e.island);
      break;
    case 'rallyReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Hardly a miss!' : 'You won the cupcake rally!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The cupcakes rolled away on their own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'shove':
      showShoveOffer(e.island);
      break;
    case 'shoveReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Spotless!' : 'The syrup is plugged!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The syrup dried up on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'surf':
      showSurfOffer(e.island);
      break;
    case 'surfReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Cherry champion!' : 'What a ride!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The cream melted away on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'fog':
      showFogOffer(e.island);
      break;
    case 'fogReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not a single bonk!' : 'Safe at the dock!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The fog blew away on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'hive':
      showHiveOffer(e.island);
      break;
    case 'hiveReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Buzzing brilliant!' : 'All the bees are home!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The bees buzzed off on their own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'fair':
      showRaceOffer();
      break;
    case 'raceReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'You won the race!' : 'What a race!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The fair packed up for now', 'Nothing lost. It comes back soon!');
      }
      break;
    case 'lemon':
      showLemonOffer(e.island);
      break;
    case 'lemonReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Every drink just right!' : 'The monsters loved the lemonade!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The lemonade dried up on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'jar':
      showJarOffer(e.island);
      break;
    case 'jarReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one spill!' : 'The jelly is all cleared!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The jelly wobbled off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'landerReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one bonk!' : 'Every star fetched!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The stars twinkled off on their own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'balloonReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one bump!' : 'All the balloons popped!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The balloons floated off on their own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'pinballReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one roll-out!' : 'The bucket is full!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The popcorn blew away on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'cloudReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one fall!' : 'The whale got a pat!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The whale floated off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'glide':
      showGlideOffer(e.island);
      break;
    case 'glideReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one oops!' : 'All the crops are safe!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The tornado whirled off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'snack':
      showSnackOffer(e.island);
      break;
    case 'snackReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one miss!' : 'Its tummy is full!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The monster wandered off for a nap', 'Nothing lost. Try again next time!');
      }
      break;
    case 'toastOffer':
      showToastOffer(e.island);
      break;
    case 'toastReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one bump!' : 'Space is full of s\'mores!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The meteors floated off on their own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'lull':
      showLullOffer(e.island);
      break;
    case 'lullReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one miss!' : 'The bunny is fast asleep!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The bunny hopped off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'song':
      showSongOffer(e.island);
      break;
    case 'matchReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Lolly-licious!' : 'The storm turned into a rainbow!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The storm floated off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'songReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one wrong note!' : 'The storm sang happily!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The storm floated off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'whack':
      showWhackOffer(e.island);
      break;
    case 'whackReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Not one piñata missed!' : 'All the piñatas bopped!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The piñata ran off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'towerReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Up the tower without a bonk!' : 'The gumball machine is off!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The gumball rolled off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'dragonReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Home without a bump!' : 'The dragon got home!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The dragon flew off on its own', 'Nothing lost. Try again next time!');
      }
      break;
    case 'pipesReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Warm crops, not one spill!' : 'Every crop is thawed!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The snow melted on its own', 'Nothing lost. Try again next blizzard!');
      }
      persist();
      break;
    case 'mazeReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Every crumb, perfect!' : 'The mouse is full of crumbs!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The mice scampered home', 'Nothing lost. Try again next time they come!');
      }
      persist();
      break;
    case 'sodaReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'Every bubble popped!' : 'The fizz is all popped!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The volcano fizzled out', 'Nothing lost. Try again next eruption!');
      }
      persist();
      break;
    case 'crawlReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'A beautiful butterfly!' : 'It turned into a butterfly!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The caterpillar crawled away', 'Nothing lost. Try again next time they come!');
      }
      persist();
      break;
    case 'chocReward':
      if (e.won) {
        showBanner(e.stars === 3 ? 'A perfect pour!' : 'Chocolate caught!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The chocolate drained away', 'Nothing lost. Try again next time it floods!');
      }
      persist();
      break;
    case 'gumReward':
      if (e.won) {
        showBanner(e.galaxy ? 'You rolled up a galaxy!' : e.planet ? 'You rolled up a planet!' : 'What a big gum ball!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The gum ball rolled away', 'Nothing lost. Roll again next time the blob comes!');
      }
      persist();
      break;
    case 'dashReward':
      if (e.won) {
        showBanner('The dino made it!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold · a new pet dino!`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The dino needed a nap', 'Nothing lost. Race again next time an egg comes!');
      }
      persist();
      break;
    case 'rescueReward':
      if (e.won) {
        showBanner('Robot rescued!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold · it helps for a day`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The robot rolled away', 'Nothing lost. Try again next time it comes!');
      }
      persist();
      break;
    case 'antsReward':
      if (e.won) {
        showBanner('The ants gave up!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The ants went home', 'Nothing lost. Try again next time they come!');
      }
      persist();
      break;
    case 'invadersReward':
      if (e.won) {
        showBanner('All popped!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The fleet flew off', 'Nothing lost. Try again next time they come!');
      }
      persist();
      break;
    case 'cannonsReward':
      if (e.won) {
        showBanner(e.why === 'sunk' ? 'Sunk!' : 'They gave up!', `${'★'.repeat(e.stars)} · +${fmt(e.gold)} gold`);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
        sound.play('fanfare');
      } else {
        showBanner('The pirates sailed off', 'Nothing lost. Try again next time they come!');
      }
      persist();
      break;
    case 'lightsonReward':
      showBanner('Lights On!', e.caught
        ? `${e.caught} ${e.caught === 1 ? 'sack' : 'sacks'} of candy back · +${fmt(e.gold)} gold`
        : `Thanks for helping · +${fmt(e.gold)} gold`);
      if (e.caught) burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
      sound.play('fanfare');
      persist();
      break;
    case 'strike':
      sound.play('sneak');
      showStrike();
      persist();
      break;
    case 'strikeOver': {
      const fired = e.moods.filter((m) => m === 'delighted').length;
      if (e.kind === 'deal' && e.skipped) {
        showBanner('Back to work!', `Everyone got a raise of ${e.raise}. Try the Big Table next time for a better deal!`);
        sound.play('buy');
      } else if (e.kind === 'deal') {
        // What the deal brought: a new thing on the farm, a strike-free spell, or the bill.
        const built = (e.props ?? []).map((p) => PROP_NAMES[p]).filter(Boolean).map((n, i) => (i ? n[0].toLowerCase() + n.slice(1) : n));
        const sub = built.length ? `${built.join(' and ')} on the farm!${e.cost ? ` −${fmt(e.cost)} gold` : ''}`
          : e.noStrike ? `No strikes for a while.${e.cost ? ` −${fmt(e.cost)} gold` : ''}`
            : e.cost ? `Up-front costs: −${fmt(e.cost)} gold` : 'The crew is back at work';
        showBanner(fired >= 2 ? 'Deal! The crew is fired up!' : 'Deal! Back to work', sub);
        if (fired) burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 100);
        sound.play('fanfare');
      } else if (e.kind === 'noDeal') {
        showBanner('No deal...', `${e.quit} ${e.quit === 1 ? 'helper quit' : 'helpers quit'}. The rest work slowly.`);
      } else {
        showBanner('They walked out!', `${e.quit} helpers left the farm`);
      }
      persist();
      break;
    }
    case 'disaster': {
      const say = {
        ufo: ['Gumdrop UFO!', 'It\'s beaming up your candy! Tap it to bonk it away'],
        quake: ['Sugarquake!', 'Tap the cracks to mend them. One hides a treasure!'],
        monster: ['Gummy Monster!', 'It\'s hungry! Tap it to feed it gummies'],
        tornado: ['Cotton Candy Tornado!', 'It\'s sucking up your crops! Tap it to puff it away'],
        flood: ['Chocolate Flood!', 'Chocolate is rising! Tap it to slurp it up'],
        meteor: ['Marshmallow Meteors!', 'Tap them before they land to toast them'],
        snail: ['Giant Hungry Snail!', 'Tap the farm to put down lettuce. Fill it up!'],
        volcano: ['Soda Volcano!', 'Pop the fizzy bubbles before they land'],
        blob: ['Bubblegum Blob!', 'It\'s spreading! Tap it to pop every bit'],
        robot: ['Gingerbread Robot!', 'Tap it when a button glows to switch it off'],
        blizzard: ['Sprinkle Blizzard!', 'Tap the snow to shovel it (it\'s snow candy!)'],
        storm: ['Lollipop Lightning!', 'Tap the clouds to turn them into rain clouds'],
        dino: ['A giant Dino Egg!', 'Something is hatching... catch the baby dino!'],
      }[e.kind] ?? G.WAVE3[e.kind].say;
      showBanner(...say);
      // Leave headroom above the island: these disasters are giants.
      const box = islandBox(e.island);
      box.minY -= 8;
      camTarget = frameBox(box);
      break;
    }
    case 'disasterOver': {
      if (e.kind === 'pirates') hideCannonsOffer(); // gone before anyone answered
      if (e.kind === 'ufo') hideInvadersOffer();
      if (e.kind === 'ants') hideAntsOffer();
      if (e.kind === 'robot') hideRescueOffer();
      if (e.kind === 'dino') hideDashOffer();
      if (e.kind === 'blob') hideGumOffer();
      if (e.kind === 'flood') hideChocOffer();
      if (e.kind === 'caterpillars') hideCrawlOffer();
      if (e.kind === 'hail') hideBounceOffer();
      if (e.kind === 'quake') hideBlocksOffer();
      if (e.kind === 'snail') hideCrossOffer();
      if (e.kind === 'volcano') hideSodaOffer();
      if (e.kind === 'mice') hideMazeOffer();
      if (e.kind === 'blizzard') hidePipesOffer();
      if (e.kind === 'sneezer') hideDragonOffer();
      if (e.kind === 'gumball') hideTowerOffer();
      if (e.kind === 'whale') hideCloudOffer();
      if (e.kind === 'popcorn') hidePinballOffer();
      if (e.kind === 'balloons') hideBalloonOffer();
      if (e.kind === 'stars') hideLanderOffer();
      if (e.kind === 'jelly') hideJarOffer();
      if (e.kind === 'lemonade') hideLemonOffer();
      if (e.kind === 'syrup') hideShoveOffer();
      if (e.kind === 'cream') hideSurfOffer();
      if (e.kind === 'fog') hideFogOffer();
      if (e.kind === 'bees') hideHiveOffer();
      if (e.kind === 'cupcakes') hideRallyOffer();
      if (e.kind === 'donuts') hideDonutOffer();
      if (e.kind === 'tornado') hideGlideOffer();
      if (e.kind === 'monster') hideSnackOffer();
      if (e.kind === 'meteor') hideToastOffer();
      if (e.kind === 'bunny') hideLullOffer();
      if (e.kind === 'storm') hideSongOffer();
      if (e.kind === 'pinata') hideWhackOffer();
      const name = G.DISASTER_NAMES[e.kind];
      if (e.beaten) {
        const sub = {
          ufo: e.back ? `It gave back ${e.back} golden ${e.back === 1 ? 'candy' : 'candies'} · +${fmt(e.gold)} gold` : `It zoomed off empty-handed · +${fmt(e.gold)} gold`,
          quake: 'All the cracks are mended!',
          monster: `It curled up for a nap${e.statue ? ' (and left a statue!)' : ''} · +${fmt(e.gold)} gold`,
          tornado: `It rained back ${e.back} ${e.back === 1 ? 'crop' : 'crops'} as candy · +${fmt(e.gold)} gold`,
          flood: e.dipped ? `${e.dipped} chocolate-dipped golden ${e.dipped === 1 ? 'crop' : 'crops'}!` : 'All slurped up!',
          meteor: `${e.toasted} toasted marshmallows · +${fmt(e.gold)} gold`,
          snail: `It's full and happy · +${fmt(e.gold)} gold`,
          volcano: `${e.popped} bubbles popped · +${fmt(e.gold)} gold`,
          blob: `Every bit popped · +${fmt(e.gold)} gold`,
          robot: 'It\'s friendly now, and it will help on the farm for a day!',
          blizzard: `All shovelled · +${fmt(e.gold)} gold`,
          storm: `Rain clouds! · +${fmt(e.gold)} gold`,
          dino: e.pet ? 'The baby dino is your pet now! It follows you around' : `The baby dino says thanks · +${fmt(e.gold)} gold`,
        }[e.kind] ?? beaten3(e);
        showBanner(`You beat the ${name}!`, sub);
        burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
      } else {
        const sub = {
          ufo: e.lost ? `It flew off with ${e.lost} ${e.lost === 1 ? 'candy' : 'candies'}. Bonk it faster next time!` : 'It flew off home',
          quake: 'The cracks closed up by themselves',
          monster: e.lost ? `It stomped off after squishing ${e.lost}. Feed it next time!` : 'It wandered off',
          tornado: e.lost ? `It blew away with ${e.lost}. Tap it faster next time!` : 'It blew away',
          flood: 'The chocolate drained away',
          meteor: `${e.toasted} toasted. Clean up the marshmallow goo!`,
          snail: e.lost ? `It munched ${e.lost} and crawled off. Try lettuce!` : 'It crawled off',
          volcano: `${e.popped} popped. Wipe up the sticky soda!`,
          blob: 'The bubblegum went pop all by itself',
          robot: e.lost ? `It stomped off after squishing ${e.lost}` : 'It stomped off',
          blizzard: 'The snow melted away',
          storm: 'The storm drifted away',
          dino: 'The baby dino ran home to its mama',
        }[e.kind] ?? left3(e) ?? 'All over';
        showBanner(`The ${name} left`, sub);
      }
      renderDisasters();
      persist();
      break;
    }
    case 'moved':
      showBanner(`Welcome to ${e.island} island!`, 'Your farm moved here. Same size, same gold and helpers');
      camTarget = frameIsland();
      break;
    case 'robotBye':
      softBanner('Bye, robot!', 'The gingerbread robot\'s day of helping is over');
      break;
    case 'helpersSleep':
      softBanner('Goodnight, helpers!', 'They sleep from 8 pm to 6 am. You can still farm!');
      break;
    case 'helpersWake':
      softBanner('Good morning!', 'The helpers are up and back at work');
      break;
    case 'roundupReward':
      showBanner('Fox Round-Up!', e.caught
        ? `${e.caught} ${e.caught === 1 ? 'fox' : 'foxes'} found · +${fmt(e.gold)} gold`
        : `Thanks for helping · +${fmt(e.gold)} gold`);
      if (e.caught) burstConfetti(ui.confetti, W, H, now, reduced ? 40 : 120);
      sound.play('fanfare');
      persist();
      break;
    default:
      break;
  }
}

// ---- Fox Round-Up ------------------------------------------------------------------
// Every 2nd or 3rd fox group (after the second island, with a rest between)
// comes with an offer. Yes opens the Round-Up over the farm (the farm waits);
// "Not now" leaves the foxes to the helpers. The offer waits until someone
// answers it (the farm keeps going meanwhile), and calls again every so often.

const NUDGE_MS = 15000; // wiggle (and yip) this often while the offer waits
const NUDGE_YIPS = 4;   // after this many yips, just wiggle
let roundupOpen = false;
let offerTimer = 0;
const rFrame = $('roundupFrame');

function showOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('offerSub').textContent = `Cheeky foxes are sneaking onto ${name} island!`;
  $('roundupOffer').hidden = false;
  $('roundupOffer').dataset.island = name;
  const fox = $('offerFox').getContext('2d');
  if (fox) {
    fox.clearRect(0, 0, 168, 120);
    drawFox(fox, 70, 96, 2.2, 0.6, { dir: 1 });
    drawFox(fox, 132, 104, 1.6, 1.4, { dir: -1, baby: true });
  }
  let nudges = 0;
  clearInterval(offerTimer);
  offerTimer = setInterval(() => {
    const card = $('roundupOffer');
    if (card.hidden) return clearInterval(offerTimer);
    card.classList.remove('nudge');
    void card.offsetWidth; // restart the wiggle
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('yip');
  }, NUDGE_MS);
}

function answerOffer(yes) {
  clearInterval(offerTimer);
  const offer = $('roundupOffer');
  if (offer.hidden) return;
  offer.hidden = true;
  if (!yes) return set(G.declineRoundup(game, Date.now()));
  set(G.acceptRoundup(game, Date.now()));
  persist();
  roundupOpen = true;
  const foxes = G.roundupFoxes(game);
  rFrame.title = 'Fox Round-Up';
  rFrame.style.background = '';
  rFrame.src = `fox-lab.html?embed=1&island=${encodeURIComponent(offer.dataset.island)}${foxes ? `&foxes=${foxes}` : ''}`;
  gameOpened('fox');
  rFrame.hidden = false;
  rFrame.focus();
}
$('offerYes').onclick = () => answerOffer(true);
$('offerNo').onclick = () => answerOffer(false);

// ---- Lights On! ------------------------------------------------------------------------
// Every 2nd or 3rd burglar (after the second island, with a rest between)
// comes with an offer to play Lights On! (3D, in a frame over the farm,
// which waits). "Not now" leaves him to the helpers.

let lightsOpen = false;
let lightsTimer = 0;

function showLightsOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('lightsSub').textContent = `One is sneaking onto ${name} island with a sack of candy. Catch him?`;
  $('lightsOffer').hidden = false;
  $('lightsOffer').dataset.island = name;
  const art = $('lightsArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawBurglar(art, 84, 108, 1.7, 0.6, { dir: 1 });
  }
  let nudges = 0;
  clearInterval(lightsTimer);
  lightsTimer = setInterval(() => {
    const card = $('lightsOffer');
    if (card.hidden) return clearInterval(lightsTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('sneak');
  }, NUDGE_MS);
}

function answerLights(yes) {
  clearInterval(lightsTimer);
  const card = $('lightsOffer');
  if (card.hidden) return;
  card.hidden = true;
  if (!yes) return set(G.declineLightsOn(game, Date.now()));
  set(G.acceptLightsOn(game, Date.now()));
  persist();
  lightsOpen = true;
  const sacks = G.lightsOnSacks(game);
  rFrame.title = 'Lights On!';
  rFrame.style.background = '#1d1433';
  const nights = game.lightson?.played ?? 0; // first nights are gentler, with a guide
  const gentle = nights === 0 ? '&first=1&easy=1' : nights < 3 ? '&easy=1' : '';
  const level = G.lightsOnLevel(game) === 2 ? '&level=2' : ''; // the big farm, once a night ended with every sack back
  rFrame.src = `lights-on.html?embed=1&island=${encodeURIComponent(card.dataset.island)}${sacks ? `&sacks=${sacks}` : ''}${gentle}${level}`;
  gameOpened('lights-on');
  rFrame.hidden = false;
  rFrame.focus();
}
$('lightsYes').onclick = () => answerLights(true);
$('lightsNo').onclick = () => answerLights(false);

// ---- Candy Cannons -----------------------------------------------------------------------
// When the Candy Pirates turn up, a card offers to fire back with Candy
// Cannons (in a frame over the farm, which waits). "Not now" leaves the
// disaster to play out as usual; the card goes if the pirates leave first.

let cannonsOpen = false;
let cannonsTimer = 0;

function showCannonsOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('cannonsSub').textContent = `They're firing gumballs at ${name} island! Fire back from your candy cannon?`;
  $('cannonsOffer').hidden = false;
  $('cannonsOffer').dataset.island = name;
  const art = $('cannonsArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    art.save();
    art.translate(90, 104);
    art.scale(-0.62, 0.62); // facing left, at the island
    drawGalleon(art, 0.6);
    art.restore();
  }
  let nudges = 0;
  clearInterval(cannonsTimer);
  cannonsTimer = setInterval(() => {
    const card = $('cannonsOffer');
    if (card.hidden) return clearInterval(cannonsTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('blast');
  }, NUDGE_MS);
}

function hideCannonsOffer() {
  clearInterval(cannonsTimer);
  $('cannonsOffer').hidden = true;
}

function answerCannons(yes) {
  const card = $('cannonsOffer');
  if (card.hidden) return;
  hideCannonsOffer();
  if (!yes || !game.cannons?.offer) return set(G.declineCannons(game));
  set(G.acceptCannons(game, Date.now()));
  persist();
  cannonsOpen = true;
  rFrame.title = 'Candy Cannons';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `cannon-lab.html?embed=1&level=${G.cannonsLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('cannon');
  rFrame.hidden = false;
  rFrame.focus();
}
$('cannonsYes').onclick = () => answerCannons(true);
$('cannonsNo').onclick = () => answerCannons(false);

// ---- Gumdrop Invaders ---------------------------------------------------------------------
// When the Gumdrop UFO turns up, a card offers to pop its whole fleet with
// Gumdrop Invaders (in a frame over the farm, which waits). "Not now" leaves
// the disaster to play out as usual; the card goes if the UFO leaves first.

let invadersOpen = false;
let invadersTimer = 0;

function showInvadersOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('invadersSub').textContent = `A whole fleet is coming for ${name} island! Pop them with your sprinkle blaster?`;
  $('invadersOffer').hidden = false;
  $('invadersOffer').dataset.island = name;
  const art = $('invadersArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    const kinds = ['grape', 'lime', 'strawberry'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) drawSaucer(art, 40 + c * 44, 26 + r * 34, 15, kinds[r], 0.3 + c, c % 2);
  }
  let nudges = 0;
  clearInterval(invadersTimer);
  invadersTimer = setInterval(() => {
    const card = $('invadersOffer');
    if (card.hidden) return clearInterval(invadersTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('ufo');
  }, NUDGE_MS);
}

function hideInvadersOffer() {
  clearInterval(invadersTimer);
  $('invadersOffer').hidden = true;
}

function answerInvaders(yes) {
  const card = $('invadersOffer');
  if (card.hidden) return;
  hideInvadersOffer();
  if (!yes || !game.invaders?.offer) return set(G.declineInvaders(game));
  set(G.acceptInvaders(game, Date.now()));
  persist();
  invadersOpen = true;
  rFrame.title = 'Gumdrop Invaders';
  rFrame.style.background = '#3a1d4f';
  rFrame.src = `invaders-lab.html?embed=1&level=${G.invadersLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('invaders');
  rFrame.hidden = false;
  rFrame.focus();
}
$('invadersYes').onclick = () => answerInvaders(true);
$('invadersNo').onclick = () => answerInvaders(false);

// ---- Sugar Ants ---------------------------------------------------------------------------
// When the Sugar Ants turn up, a card offers to stop them with candy towers
// (Sugar Ants, in a frame over the farm, which waits). "Not now" leaves the
// disaster to play out as usual; the card goes if the ants leave first.

let antsOpen = false;
let antsTimer = 0;

function showAntsOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  // (its last level has no towers: the farmer goes in after them)
  const sneak = G.antsLevel(game) === G.ANTS_LEVELS - 1;
  $('antsSub').textContent = sneak ? `They took candy from ${name} island down their giant anthill! Sneak in and get it back?` : `They're marching off with crops from ${name} island! Build candy towers to stop them?`;
  $('antsYes').textContent = sneak ? 'Sneak in!' : 'Build towers!';
  $('antsOffer').hidden = false;
  $('antsOffer').dataset.island = name;
  const art = $('antsArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawAntTower(art, 'lollipop', 40, 52, 64, 0.4);
    for (let i = 0; i < 3; i++) drawAnt(art, 76 + i * 30, 92 - i * 4, -0.1, 11, i === 1 ? 'soldier' : 'worker', i, { carry: i === 2 ? 1 : 0, id: i });
  }
  let nudges = 0;
  clearInterval(antsTimer);
  antsTimer = setInterval(() => {
    const card = $('antsOffer');
    if (card.hidden) return clearInterval(antsTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('yip');
  }, NUDGE_MS);
}

function hideAntsOffer() {
  clearInterval(antsTimer);
  $('antsOffer').hidden = true;
}

function answerAnts(yes) {
  const card = $('antsOffer');
  if (card.hidden) return;
  hideAntsOffer();
  if (!yes || !game.ants?.offer) return set(G.declineAnts(game));
  set(G.acceptAnts(game, Date.now()));
  persist();
  antsOpen = true;
  rFrame.title = 'Sugar Ants';
  rFrame.style.background = '#8fd46a';
  rFrame.src = `ants-lab.html?embed=1&level=${G.antsLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('ants');
  rFrame.hidden = false;
  rFrame.focus();
}
$('antsYes').onclick = () => answerAnts(true);
$('antsNo').onclick = () => answerAnts(false);

// ---- Robot Rescue ---------------------------------------------------------------------------
// When the Gingerbread Robot starts stomping, a card offers to program it
// home instead (Robot Rescue, in a frame over the farm, which waits). "Not
// now" leaves the disaster to play out as usual; the card goes if it leaves.

let rescueOpen = false;
let rescueTimer = 0;

function showRescueOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('rescueSub').textContent = `It's stomping on ${name} island! Program it to go home?`;
  $('rescueOffer').hidden = false;
  $('rescueOffer').dataset.island = name;
  const art = $('rescueArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawLabRobot(art, 58, 108, 1.25, 1, 0.3, {});
    ['step', 'right', 'jump'].forEach((op, i) => {
      art.fillStyle = '#ffffff';
      art.beginPath(); art.roundRect?.(104 + (i % 2) * 30, 18 + i * 30, 28, 28, 6); art.fill();
      drawCardIcon(art, op, 118 + (i % 2) * 30, 32 + i * 30, 0.75);
    });
  }
  let nudges = 0;
  clearInterval(rescueTimer);
  rescueTimer = setInterval(() => {
    const card = $('rescueOffer');
    if (card.hidden) return clearInterval(rescueTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('yip');
  }, NUDGE_MS);
}

function hideRescueOffer() {
  clearInterval(rescueTimer);
  $('rescueOffer').hidden = true;
}

function answerRescue(yes) {
  const card = $('rescueOffer');
  if (card.hidden) return;
  hideRescueOffer();
  if (!yes || !game.rescue?.offer) return set(G.declineRescue(game));
  set(G.acceptRescue(game, Date.now()));
  persist();
  rescueOpen = true;
  rFrame.title = 'Robot Rescue';
  rFrame.style.background = '#8fd46a';
  rFrame.src = `robot-lab.html?embed=1&level=${G.rescueLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('robot');
  rFrame.hidden = false;
  rFrame.focus();
}
$('rescueYes').onclick = () => answerRescue(true);
$('rescueNo').onclick = () => answerRescue(false);

// ---- Dino Dash ----------------------------------------------------------------------------------
// When a Dino Egg turns up, a card offers a race with the baby dino (Dino
// Dash, in a frame over the farm, which waits). "Not now" leaves the
// disaster to play out as usual; the card goes if the dino leaves.

let dashOpen = false;
let dashTimer = 0;

function showDashOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('dashSub').textContent = `A Dino Egg on ${name} island is hatching! Race the baby dino to the flag?`;
  $('dashOffer').hidden = false;
  $('dashOffer').dataset.island = name;
  const art = $('dashArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawRunner(art, 62, 104, 1.05, 0.4, { run: 1.2, air: false });
    drawSweet(art, 120, 50, 0, false, 2);
    drawSweet(art, 146, 72, 0, true);
  }
  let nudges = 0;
  clearInterval(dashTimer);
  dashTimer = setInterval(() => {
    const card = $('dashOffer');
    if (card.hidden) return clearInterval(dashTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('yip');
  }, NUDGE_MS);
}

function hideDashOffer() {
  clearInterval(dashTimer);
  $('dashOffer').hidden = true;
}

function answerDash(yes) {
  const card = $('dashOffer');
  if (card.hidden) return;
  hideDashOffer();
  if (!yes || !game.dash?.offer) return set(G.declineDash(game));
  set(G.acceptDash(game, Date.now()));
  persist();
  dashOpen = true;
  rFrame.title = 'Dino Dash';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `dino-lab.html?embed=1&level=${G.dashLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('dino');
  rFrame.hidden = false;
  rFrame.focus();
}
$('dashYes').onclick = () => answerDash(true);
$('dashNo').onclick = () => answerDash(false);

// ---- Gum Roll ------------------------------------------------------------------------------------
// When a Bubblegum Blob turns up, a card offers to roll it up into a
// sticky ball (Gum Roll, in a frame over the farm, which waits). "Not now"
// leaves the disaster to play out as usual; the card goes when the blob does.

let gumOpen = false;
let gumTimer = 0;

function showGumOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('gumSub').textContent = `A Bubblegum Blob on ${name} island! Roll it up into a sticky ball and grow it big?`;
  $('gumOffer').hidden = false;
  $('gumOffer').dataset.island = name;
  const art = $('gumArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawThing(art, 'cupcake', 132, 104, 14, 0.1);
    drawThing(art, 'gumdrop', 30, 106, 9, 0.5);
    drawGumBall(art, 78, 108, 34, 0.4);
  }
  let nudges = 0;
  clearInterval(gumTimer);
  gumTimer = setInterval(() => {
    const card = $('gumOffer');
    if (card.hidden) return clearInterval(gumTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('pop');
  }, NUDGE_MS);
}

function hideGumOffer() {
  clearInterval(gumTimer);
  $('gumOffer').hidden = true;
}

function answerGum(yes) {
  const card = $('gumOffer');
  if (card.hidden) return;
  hideGumOffer();
  if (!yes || !game.gum?.offer) return set(G.declineGum(game));
  set(G.acceptGum(game, Date.now()));
  persist();
  gumOpen = true;
  rFrame.title = 'Gum Roll';
  rFrame.style.background = '#8fd46a';
  rFrame.src = `gum-lab.html?embed=1&level=${G.gumLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('gum');
  rFrame.hidden = false;
  rFrame.focus();
}
$('gumYes').onclick = () => answerGum(true);
$('gumNo').onclick = () => answerGum(false);

// ---- Choc Drop ------------------------------------------------------------------------------------
// When a Chocolate Flood turns up, a card offers to catch the chocolate in
// candy moulds (Choc Drop, in a frame over the farm, which waits). "Not now"
// leaves the disaster to play out as usual; the card goes when the flood does.

let chocOpen = false;
let chocTimer = 0;

function showChocOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('chocSub').textContent = `A Chocolate Flood on ${name} island! Catch the chocolate in the candy moulds?`;
  $('chocOffer').hidden = false;
  $('chocOffer').dataset.island = name;
  const art = $('chocArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    art.save();
    art.scale(0.4, 0.4);
    drawSpout(art, { x: 90, y: 60, c: 'milk' }, 0, false);
    drawWafer(art, 50, 120, 250, 190, 14);
    drawMould(art, { x: 230, y: 200, w: 160, h: 80 });
    const drops = [];
    for (let i = 0; i < 14; i++) drops.push({ x: 80 + i * 12, y: 100 + i * 4.2, c: 'milk' });
    for (let i = 0; i < 10; i++) drops.push({ x: 250 + (i % 5) * 26, y: 258 - Math.floor(i / 5) * 12, c: 'milk' });
    drawDrops(art, drops);
    art.restore();
  }
  let nudges = 0;
  clearInterval(chocTimer);
  chocTimer = setInterval(() => {
    const card = $('chocOffer');
    if (card.hidden) return clearInterval(chocTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('pop');
  }, NUDGE_MS);
}

function hideChocOffer() {
  clearInterval(chocTimer);
  $('chocOffer').hidden = true;
}

function answerChoc(yes) {
  const card = $('chocOffer');
  if (card.hidden) return;
  hideChocOffer();
  if (!yes || !game.choc?.offer) return set(G.declineChoc(game));
  set(G.acceptChoc(game, Date.now()));
  persist();
  chocOpen = true;
  rFrame.title = 'Choc Drop';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `choc-lab.html?embed=1&level=${G.chocLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('choc');
  rFrame.hidden = false;
  rFrame.focus();
}
$('chocYes').onclick = () => answerChoc(true);
$('chocNo').onclick = () => answerChoc(false);

// ---- Jawbreaker Bounce ---------------------------------------------------------------------------
// When the Jawbreaker Hail turns up, a card offers Jawbreaker Bounce (in a frame over the
// farm, which waits). "Not now" leaves the disaster to play out as usual;
// the card goes when the disaster does.

let bounceOpen = false;
let bounceTimer = 0;

function showBounceOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('bounceSub').textContent = `Jawbreaker Hail on ${name} island! Bounce a big jawbreaker and smash the candy bricks?`;
  $('bounceOffer').hidden = false;
  $('bounceOffer').dataset.island = name;
  const art = $('bounceArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    art.save();
    art.scale(0.17, 0.17);
    for (let i = 0; i < 6; i++) drawBrick(art, { id: i, r: i % 3, c: i, kind: i === 2 ? '*' : i === 4 ? '2' : '1', x: 60 + (i % 3) * 300, y: 40 + Math.floor(i / 3) * 110, w: 280, h: 90, hp: 1, max: 1 }, 0);
    art.restore();
    art.save();
    art.translate(-14, -495);
    drawPaddle(art, 98, 90);
    art.restore();
    drawJawbreaker(art, 70, 82, 13, 0.5);
  }
  let nudges = 0;
  clearInterval(bounceTimer);
  bounceTimer = setInterval(() => {
    const card = $('bounceOffer');
    if (card.hidden) return clearInterval(bounceTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('pop');
  }, NUDGE_MS);
}

function hideBounceOffer() {
  clearInterval(bounceTimer);
  $('bounceOffer').hidden = true;
}

function answerBounce(yes) {
  const card = $('bounceOffer');
  if (card.hidden) return;
  hideBounceOffer();
  if (!yes || !game.bounce?.offer) return set(G.declineBounce(game));
  set(G.acceptBounce(game, Date.now()));
  persist();
  bounceOpen = true;
  rFrame.title = 'Jawbreaker Bounce';
  rFrame.style.background = '#a9b9f0';
  rFrame.src = `bounce-lab.html?embed=1&level=${G.bounceLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('bounce');
  rFrame.hidden = false;
  rFrame.focus();
}
$('bounceYes').onclick = () => answerBounce(true);
$('bounceNo').onclick = () => answerBounce(false);

// ---- Sugar Blocks --------------------------------------------------------------------------------
// When the Sugarquake turns up, a card offers Sugar Blocks (in a frame over the
// farm, which waits). "Not now" leaves the disaster to play out as usual;
// the card goes when the disaster does.

let blocksOpen = false;
let blocksTimer = 0;

function showBlocksOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('blocksSub').textContent = `A Sugarquake on ${name} island! Mend the cracks with falling candy blocks?`;
  $('blocksOffer').hidden = false;
  $('blocksOffer').dataset.island = name;
  const art = $('blocksArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    const u = 18;
    const cells = [[0, 5, 7], [1, 5, 7], [3, 5, 7], [4, 5, 7], [5, 5, 7], [6, 5, 7], [7, 5, 7], [8, 5, 7], [0, 4, 3], [1, 4, 3], [5, 4, 5], [6, 4, 5], [7, 4, 5], [7, 3, 5], [2, 1, 2], [2, 2, 2], [2, 3, 2], [2, 4, 2]];
    for (const [x, y, c] of cells) drawBlock(art, 3 + x * u, 12 + y * u, u, c, 1, x * 7 + y);
  }
  let nudges = 0;
  clearInterval(blocksTimer);
  blocksTimer = setInterval(() => {
    const card = $('blocksOffer');
    if (card.hidden) return clearInterval(blocksTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('pop');
  }, NUDGE_MS);
}

function hideBlocksOffer() {
  clearInterval(blocksTimer);
  $('blocksOffer').hidden = true;
}

function answerBlocks(yes) {
  const card = $('blocksOffer');
  if (card.hidden) return;
  hideBlocksOffer();
  if (!yes || !game.blocks?.offer) return set(G.declineBlocks(game));
  set(G.acceptBlocks(game, Date.now()));
  persist();
  blocksOpen = true;
  rFrame.title = 'Sugar Blocks';
  rFrame.style.background = '#8a5530';
  rFrame.src = `blocks-lab.html?embed=1&level=${G.blocksLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('blocks');
  rFrame.hidden = false;
  rFrame.focus();
}
$('blocksYes').onclick = () => answerBlocks(true);
$('blocksNo').onclick = () => answerBlocks(false);

// ---- Snail Crossing -----------------------------------------------------------------------------
// When the Giant Hungry Snail turns up, a card offers to hop him across to a
// veggie garden (Snail Crossing, in a frame over the farm, which waits), so
// he leaves our candy alone. "Not now" leaves the disaster to play out as
// usual; the card goes when the disaster does.

let crossOpen = false;
let crossTimer = 0;

function showCrossOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('crossSub').textContent = `A giant snail on ${name} island! Help him across to the veggie garden, so he leaves our candy alone?`;
  $('crossOffer').hidden = false;
  $('crossOffer').dataset.island = name;
  const art = $('crossArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawVeg(art, 128, 58, 54, 'carrot', 0);
    drawVeg(art, 140, 92, 34, 'lettuce', 0);
    drawCrossSnail(art, 62, 56, 90, 0, { face: 1, happy: true });
  }
  let nudges = 0;
  clearInterval(crossTimer);
  crossTimer = setInterval(() => {
    const card = $('crossOffer');
    if (card.hidden) return clearInterval(crossTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('pop');
  }, NUDGE_MS);
}

function hideCrossOffer() {
  clearInterval(crossTimer);
  $('crossOffer').hidden = true;
}

function answerCross(yes) {
  const card = $('crossOffer');
  if (card.hidden) return;
  hideCrossOffer();
  if (!yes || !game.cross?.offer) return set(G.declineCross(game));
  set(G.acceptCross(game, Date.now()));
  persist();
  crossOpen = true;
  rFrame.title = 'Snail Crossing';
  rFrame.style.background = '#6cb64d';
  rFrame.src = `cross-lab.html?embed=1&level=${G.crossLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('cross');
  rFrame.hidden = false;
  rFrame.focus();
}
$('crossYes').onclick = () => answerCross(true);
$('crossNo').onclick = () => answerCross(false);

// ---- Fizz Pop ---------------------------------------------------------------------------------
// When the Soda Volcano erupts, a card offers to pop its bubbles (Fizz Pop,
// in a frame over the farm, which waits). "Not now" leaves the disaster to
// play out as usual; the card goes when the disaster does.

let sodaOpen = false;
let sodaTimer = 0;

function showSodaOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('sodaSub').textContent = `A Soda Volcano on ${name} island! Pop its fizzy bubbles before they make the crops sticky?`;
  $('sodaOffer').hidden = false;
  $('sodaOffer').dataset.island = name;
  const art = $('sodaArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawVolcano(art, 84, 78, 44, 0, { happy: true });
    [[30, 30, 0], [52, 22, 1], [74, 30, 3], [96, 22, 4], [118, 30, 2], [140, 22, 5], [41, 48, 1], [130, 48, 0]]
      .forEach(([x, y, k]) => drawBubble(art, x, y, 11, k, 0));
  }
  let nudges = 0;
  clearInterval(sodaTimer);
  sodaTimer = setInterval(() => {
    const card = $('sodaOffer');
    if (card.hidden) return clearInterval(sodaTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('pop');
  }, NUDGE_MS);
}

function hideSodaOffer() {
  clearInterval(sodaTimer);
  $('sodaOffer').hidden = true;
}

function answerSoda(yes) {
  const card = $('sodaOffer');
  if (card.hidden) return;
  hideSodaOffer();
  if (!yes || !game.soda?.offer) return set(G.declineSoda(game));
  set(G.acceptSoda(game, Date.now()));
  persist();
  sodaOpen = true;
  rFrame.title = 'Fizz Pop';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `soda-lab.html?embed=1&level=${G.sodaLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('soda');
  rFrame.hidden = false;
  rFrame.focus();
}
$('sodaYes').onclick = () => answerSoda(true);
$('sodaNo').onclick = () => answerSoda(false);

// ---- Mouse Maze ---------------------------------------------------------------------------------
// When the Candy Mice come, a card offers a cupboard maze full of crumbs
// for one of them (Mouse Maze, in a frame over the farm, which waits).
// "Not now" leaves the mice to shoo by hand; the card goes when they do.

let mazeOpen = false;
let mazeTimer = 0;

function showMazeOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('mazeSub').textContent = `Candy Mice on ${name} island! Help one find crumbs in the cupboard instead of our crops?`;
  $('mazeOffer').hidden = false;
  $('mazeOffer').dataset.island = name;
  const art = $('mazeArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawCheese(art, 140, 40, 40, 0);
    drawKitten(art, 128, 86, 48, 0, 0, {});
    drawMouse(art, 56, 66, 70, Math.PI, 0, { moving: true });
  }
  let nudges = 0;
  clearInterval(mazeTimer);
  mazeTimer = setInterval(() => {
    const card = $('mazeOffer');
    if (card.hidden) return clearInterval(mazeTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideMazeOffer() {
  clearInterval(mazeTimer);
  $('mazeOffer').hidden = true;
}

function answerMaze(yes) {
  const card = $('mazeOffer');
  if (card.hidden) return;
  hideMazeOffer();
  if (!yes || !game.maze?.offer) return set(G.declineMaze(game));
  set(G.acceptMaze(game, Date.now()));
  persist();
  mazeOpen = true;
  rFrame.title = 'Mouse Maze';
  rFrame.style.background = '#7a4528';
  rFrame.src = `maze-lab.html?embed=1&level=${G.mazeLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('maze');
  rFrame.hidden = false;
  rFrame.focus();
}
$('mazeYes').onclick = () => answerMaze(true);
$('mazeNo').onclick = () => answerMaze(false);

// ---- Cocoa Pipes --------------------------------------------------------------------------------
// When the Sprinkle Blizzard blows in, a card offers to pipe warm cocoa to
// the frozen crops (Cocoa Pipes, in a frame over the farm, which waits).
// "Not now" leaves the snow to shovel by hand; the card goes when it does.

let pipesOpen = false;
let pipesTimer = 0;

function showPipesOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('pipesSub').textContent = `A Sprinkle Blizzard on ${name} island! Pipe warm cocoa to thaw the frozen crops?`;
  $('pipesOffer').hidden = false;
  $('pipesOffer').dataset.island = name;
  const art = $('pipesArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    const u = 40;
    drawPipe(art, 44, 60, u, 10, { wet: [{ in: 3, outs: [1], k: 0.7, color: 'cocoa' }] });
    drawPipe(art, 84, 60, u, 9);
    drawKettle(art, 24, 80, u, 1, 'cocoa', 0, { pouring: true });
    drawFrozen(art, 84, 18, u, 0, CROPS[3], 0);
    drawFrozen(art, 124, 60, u, 0, CROPS[1], 0);
  }
  let nudges = 0;
  clearInterval(pipesTimer);
  pipesTimer = setInterval(() => {
    const card = $('pipesOffer');
    if (card.hidden) return clearInterval(pipesTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hidePipesOffer() {
  clearInterval(pipesTimer);
  $('pipesOffer').hidden = true;
}

function answerPipes(yes) {
  const card = $('pipesOffer');
  if (card.hidden) return;
  hidePipesOffer();
  if (!yes || !game.pipes?.offer) return set(G.declinePipes(game));
  set(G.acceptPipes(game, Date.now()));
  persist();
  pipesOpen = true;
  rFrame.title = 'Cocoa Pipes';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `pipe-lab.html?embed=1&level=${G.pipesLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('pipes');
  rFrame.hidden = false;
  rFrame.focus();
}
$('pipesYes').onclick = () => answerPipes(true);
$('pipesNo').onclick = () => answerPipes(false);

// ---- Achoo Flight -------------------------------------------------------------------------------
// When the Sneezy Sugar Dragon stomps in, a card offers to fly it home
// (Achoo Flight, in a frame over the farm, which waits). "Not now" leaves
// it to tap with tissues; the card goes when it does.

let dragonOpen = false;
let dragonTimer = 0;

function showDragonOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('dragonSub').textContent = `A Sneezy Sugar Dragon on ${name} island! Fly it home through the candy sky?`;
  $('dragonOffer').hidden = false;
  $('dragonOffer').dataset.island = name;
  const art = $('dragonArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawDragon(art, 88, 64, 40, 0.3, { flapping: true, sneezy: true });
  }
  let nudges = 0;
  clearInterval(dragonTimer);
  dragonTimer = setInterval(() => {
    const card = $('dragonOffer');
    if (card.hidden) return clearInterval(dragonTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideDragonOffer() {
  clearInterval(dragonTimer);
  $('dragonOffer').hidden = true;
}

function answerDragon(yes) {
  const card = $('dragonOffer');
  if (card.hidden) return;
  hideDragonOffer();
  if (!yes || !game.dragon?.offer) return set(G.declineDragon(game));
  set(G.acceptDragon(game, Date.now()));
  persist();
  dragonOpen = true;
  rFrame.title = 'Achoo Flight';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `dragon-lab.html?embed=1&level=${G.dragonLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('dragon');
  rFrame.hidden = false;
  rFrame.focus();
}
$('dragonYes').onclick = () => answerDragon(true);
$('dragonNo').onclick = () => answerDragon(false);

// ---- Gumball Tower ------------------------------------------------------------------------------
// When the Giant Gumball rolls in, a card offers to climb its machine's
// tower and switch it off (Gumball Tower, in a frame over the farm, which
// waits). "Not now" leaves it to tap; the card goes when it does.

let towerOpen = false;
let towerTimer = 0;

function showTowerOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('towerSub').textContent = `A Giant Gumball on ${name} island! Climb its tower and switch the machine off?`;
  $('towerOffer').hidden = false;
  $('towerOffer').dataset.island = name;
  const art = $('towerArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawMachine(art, 64, 112, 34, 0, { dir: 1 });
    drawGumball(art, 112, 100, 11, GUM[0]);
    drawGumball(art, 140, 104, 9, GUM[2]);
  }
  let nudges = 0;
  clearInterval(towerTimer);
  towerTimer = setInterval(() => {
    const card = $('towerOffer');
    if (card.hidden) return clearInterval(towerTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideTowerOffer() {
  clearInterval(towerTimer);
  $('towerOffer').hidden = true;
}

function answerTower(yes) {
  const card = $('towerOffer');
  if (card.hidden) return;
  hideTowerOffer();
  if (!yes || !game.tower?.offer) return set(G.declineTower(game));
  set(G.acceptTower(game, Date.now()));
  persist();
  towerOpen = true;
  rFrame.title = 'Gumball Tower';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `tower-lab.html?embed=1&level=${G.towerLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('tower');
  rFrame.hidden = false;
  rFrame.focus();
}
$('towerYes').onclick = () => answerTower(true);
$('towerNo').onclick = () => answerTower(false);

// ---- Cloud Hop ----------------------------------------------------------------------------------
// When the Sky Whale floats in, a card offers to hop up the clouds and
// pat it (Cloud Hop, in a frame over the farm, which waits).
// "Not now" leaves it to tap; the card goes when it does.

let cloudOpen = false;
let cloudTimer = 0;

function showCloudOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('cloudSub').textContent = `A Sky Whale over ${name} island! It slurped up some crops. Hop up the clouds and pat its nose?`;
  $('cloudOffer').hidden = false;
  $('cloudOffer').dataset.island = name;
  const art = $('cloudArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawWhale(art, 106, 40, 96, 0, {});
    drawHopCloud(art, 46, 96, 62, 24, 'puff', 0);
    drawBear(art, 46, 92, 26, 0, 0, { armsUp: true });
  }
  let nudges = 0;
  clearInterval(cloudTimer);
  cloudTimer = setInterval(() => {
    const card = $('cloudOffer');
    if (card.hidden) return clearInterval(cloudTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideCloudOffer() {
  clearInterval(cloudTimer);
  $('cloudOffer').hidden = true;
}

function answerCloud(yes) {
  const card = $('cloudOffer');
  if (card.hidden) return;
  hideCloudOffer();
  if (!yes || !game.cloud?.offer) return set(G.declineCloud(game));
  set(G.acceptCloud(game, Date.now()));
  persist();
  cloudOpen = true;
  rFrame.title = 'Cloud Hop';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `cloud-lab.html?embed=1&level=${G.cloudLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('cloud');
  rFrame.hidden = false;
  rFrame.focus();
}
$('cloudYes').onclick = () => answerCloud(true);
$('cloudNo').onclick = () => answerCloud(false);

// ---- Popcorn Pinball ----------------------------------------------------------------------------
// When the Popcorn Storm blows in, a card offers to play pinball with it
// (Popcorn Pinball, in a frame over the farm, which waits). "Not now"
// leaves it to tap; the card goes when it does.

let pinballOpen = false;
let pinballTimer = 0;

function showPinballOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('pinballSub').textContent = `Popcorn is popping all over ${name} island! Play pinball with it and fill the bucket?`;
  $('pinballOffer').hidden = false;
  $('pinballOffer').dataset.island = name;
  const art = $('pinballArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawCornPot(art, 52, 50, 28, 0.6, 0);
    drawBucket(art, 124, 74, 56, 0.9, 0);
    drawPopcornBall(art, 78, 92, 14, 0);
  }
  let nudges = 0;
  clearInterval(pinballTimer);
  pinballTimer = setInterval(() => {
    const card = $('pinballOffer');
    if (card.hidden) return clearInterval(pinballTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hidePinballOffer() {
  clearInterval(pinballTimer);
  $('pinballOffer').hidden = true;
}

function answerPinball(yes) {
  const card = $('pinballOffer');
  if (card.hidden) return;
  hidePinballOffer();
  if (!yes || !game.pinball?.offer) return set(G.declinePinball(game));
  set(G.acceptPinball(game, Date.now()));
  persist();
  pinballOpen = true;
  rFrame.title = 'Popcorn Pinball';
  rFrame.style.background = '#fff6e0';
  rFrame.src = `pinball-lab.html?embed=1&level=${G.pinballLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('pinball');
  rFrame.hidden = false;
  rFrame.focus();
}
$('pinballYes').onclick = () => answerPinball(true);
$('pinballNo').onclick = () => answerPinball(false);

// ---- Balloon Pop ----------------------------------------------------------------------------------
// When the Runaway Balloons float in, a card offers to pop them (Balloon
// Pop, in a frame over the farm, which waits). "Not now" leaves them to
// tap; the card goes when they do.

let balloonOpen = false;
let balloonTimer = 0;

function showBalloonOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('balloonSub').textContent = `Balloons are floating off with crops from ${name} island! Pop them and get the candy back?`;
  $('balloonOffer').hidden = false;
  $('balloonOffer').dataset.island = name;
  const art = $('balloonArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawBalloon(art, 50, 44, 26, { color: BALLOON_COLORS[3], candy: 0, t: 0 });
    drawBalloon(art, 112, 34, 19, { color: BALLOON_COLORS[2], candy: 3, t: 1 });
    drawBalloon(art, 136, 72, 13, { color: BALLOON_COLORS[1], candy: 1, t: 2 });
  }
  let nudges = 0;
  clearInterval(balloonTimer);
  balloonTimer = setInterval(() => {
    const card = $('balloonOffer');
    if (card.hidden) return clearInterval(balloonTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideBalloonOffer() {
  clearInterval(balloonTimer);
  $('balloonOffer').hidden = true;
}

function answerBalloon(yes) {
  const card = $('balloonOffer');
  if (card.hidden) return;
  hideBalloonOffer();
  if (!yes || !game.balloon?.offer) return set(G.declineBalloon(game));
  set(G.acceptBalloon(game, Date.now()));
  persist();
  balloonOpen = true;
  rFrame.title = 'Balloon Pop';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `balloon-lab.html?embed=1&level=${G.balloonLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('balloon');
  rFrame.hidden = false;
  rFrame.focus();
}
$('balloonYes').onclick = () => answerBalloon(true);
$('balloonNo').onclick = () => answerBalloon(false);

// ---- Star Lander ----------------------------------------------------------------------------------
// When the Shooting Star Shower comes, a card offers to fly out and fetch
// the stars (Star Lander, in a frame over the farm, which waits). "Not now"
// leaves them to tap; the card goes when the shower does.

let landerOpen = false;
let landerTimer = 0;

function showLanderOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('landerSub').textContent = `Stars are falling on ${name} island! Fly the rocket out and fetch them?`;
  $('landerOffer').hidden = false;
  $('landerOffer').dataset.island = name;
  const art = $('landerArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawStar(art, 30, 30, 13, 0);
    drawStar(art, 140, 46, 10, 1);
    drawLander(art, 86, 62, 1.6, { puff: true, t: 0, soft: true });
  }
  let nudges = 0;
  clearInterval(landerTimer);
  landerTimer = setInterval(() => {
    const card = $('landerOffer');
    if (card.hidden) return clearInterval(landerTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideLanderOffer() {
  clearInterval(landerTimer);
  $('landerOffer').hidden = true;
}

function answerLander(yes) {
  const card = $('landerOffer');
  if (card.hidden) return;
  hideLanderOffer();
  if (!yes || !game.lander?.offer) return set(G.declineLander(game));
  set(G.acceptLander(game, Date.now()));
  persist();
  landerOpen = true;
  rFrame.title = 'Star Lander';
  rFrame.style.background = '#4a3b7a';
  rFrame.src = `lander-lab.html?embed=1&level=${G.landerLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('lander');
  rFrame.hidden = false;
  rFrame.focus();
}
$('landerYes').onclick = () => answerLander(true);
$('landerNo').onclick = () => answerLander(false);

// ---- Jelly Jar ----------------------------------------------------------------------------------
// When the Grape Jelly Ooze comes, a card offers to clear it out of the
// jar (Jelly Jar, in a frame over the farm, which waits). "Not now" leaves
// it to tap; the card goes when the ooze does.

let jarOpen = false;
let jarTimer = 0;

function showJarOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('jarSub').textContent = `Grape jelly is oozing over ${name} island! Clear it out of the jar?`;
  $('jarOffer').hidden = false;
  $('jarOffer').dataset.island = name;
  const art = $('jarArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawBlob(art, 8, 56, 56, 0, 0);
    drawBlob(art, 62, 56, 56, 2, 1);
    drawBean(art, 96, 14, 36, { c: 1, link: 'r' }, 0);
    drawBean(art, 132, 14, 36, { c: 0, link: 'l' }, 0);
  }
  let nudges = 0;
  clearInterval(jarTimer);
  jarTimer = setInterval(() => {
    const card = $('jarOffer');
    if (card.hidden) return clearInterval(jarTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideJarOffer() {
  clearInterval(jarTimer);
  $('jarOffer').hidden = true;
}

function answerJar(yes) {
  const card = $('jarOffer');
  if (card.hidden) return;
  hideJarOffer();
  if (!yes || !game.jar?.offer) return set(G.declineJar(game));
  set(G.acceptJar(game, Date.now()));
  persist();
  jarOpen = true;
  rFrame.title = 'Jelly Jar';
  rFrame.style.background = '#d9c4f0';
  rFrame.src = `jar-lab.html?embed=1&level=${G.jarLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('jar');
  rFrame.hidden = false;
  rFrame.focus();
}
$('jarYes').onclick = () => answerJar(true);
$('jarNo').onclick = () => answerJar(false);

// ---- Donut Defense ---------------------------------------------------------------------------------
// When the Donut Drop comes, a card offers Donut Defense (in a frame over the
// farm, which waits). "Not now" leaves it to tap; the card goes when the
// Donut Drop does.

let donutOpen = false;
let donutTimer = 0;

function showDonutOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('donutSub').textContent = `Giant donuts are dropping on ${name} island! Pop them before they land?`;
  $('donutOffer').hidden = false;
  $('donutOffer').dataset.island = name;
  const art = $('donutArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawDonut(art, 40, 40, 26, ICINGS[0], 0, { seed: 1 });
    drawDonut(art, 100, 26, 20, ICINGS[2], 0, { seed: 2 });
    drawTower(art, 128, 78, 0.9, -2.2, 0);
  }
  let nudges = 0;
  clearInterval(donutTimer);
  donutTimer = setInterval(() => {
    const card = $('donutOffer');
    if (card.hidden) return clearInterval(donutTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideDonutOffer() {
  clearInterval(donutTimer);
  $('donutOffer').hidden = true;
}

function answerDonut(yes) {
  const card = $('donutOffer');
  if (card.hidden) return;
  hideDonutOffer();
  if (!yes || !game.donut?.offer) return set(G.declineDonut(game));
  set(G.acceptDonut(game, Date.now()));
  persist();
  donutOpen = true;
  rFrame.title = 'Donut Defense';
  rFrame.style.background = '#bfe3ff';
  rFrame.src = `donut-lab.html?embed=1&level=${G.donutLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('donut');
  rFrame.hidden = false;
  rFrame.focus();
}
$('donutYes').onclick = () => answerDonut(true);
$('donutNo').onclick = () => answerDonut(false);

// ---- Cupcake Rally ---------------------------------------------------------------------------------
// When the Cupcake Rain comes, a card offers Cupcake Rally (in a frame over the
// farm, which waits). "Not now" leaves it to tap; the card goes when the
// Cupcake Rain does.

let rallyOpen = false;
let rallyTimer = 0;

function showRallyOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('rallySub').textContent = `Cupcakes are raining on ${name} island! Bat one back and forth with the gummy bear?`;
  $('rallyOffer').hidden = false;
  $('rallyOffer').dataset.island = name;
  const art = $('rallyArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawRallyBear(art, 84, 46, 0.9, 40, 0);
    drawTray(art, 84, 46, 40, 7, TRAYS.bear);
    drawCupcake(art, 60, 82, 16, 0, { i: 0 });
    drawTray(art, 84, 108, 44, 7, TRAYS.you, true);
  }
  let nudges = 0;
  clearInterval(rallyTimer);
  rallyTimer = setInterval(() => {
    const card = $('rallyOffer');
    if (card.hidden) return clearInterval(rallyTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideRallyOffer() {
  clearInterval(rallyTimer);
  $('rallyOffer').hidden = true;
}

function answerRally(yes) {
  const card = $('rallyOffer');
  if (card.hidden) return;
  hideRallyOffer();
  if (!yes || !game.rally?.offer) return set(G.declineRally(game));
  set(G.acceptRally(game, Date.now()));
  persist();
  rallyOpen = true;
  rFrame.title = 'Cupcake Rally';
  rFrame.style.background = '#a6e07e';
  rFrame.src = `rally-lab.html?embed=1&level=${G.rallyLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('rally');
  rFrame.hidden = false;
  rFrame.focus();
}
$('rallyYes').onclick = () => answerRally(true);
$('rallyNo').onclick = () => answerRally(false);

// ---- Monster Lemonade ------------------------------------------------------------------------------
// When the Lemonade Leak comes, a card offers Monster Lemonade (in a frame over the
// farm, which waits). "Not now" leaves it to tap; the card goes when the
// Lemonade Leak does.

let lemonOpen = false;
let lemonTimer = 0;

function showLemonOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('lemonSub').textContent = `Lemonade is leaking on ${name} island! Open a lemonade stand for the thirsty monsters?`;
  $('lemonOffer').hidden = false;
  $('lemonOffer').dataset.island = name;
  const art = $('lemonArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawMonster(art, 52, 112, 0.62, colourOf({ lemon: 1, blue: 1 }), 4, 0);
    drawMonster(art, 112, 112, 0.5, colourOf({ berry: 1, blue: 1 }), 7, 0, 'happy');
    drawCup(art, 146, 112, 52, { lemon: 1, berry: 0, blue: 0, cream: 0, sugar: 1, ice: 1 }, 2, 0);
  }
  let nudges = 0;
  clearInterval(lemonTimer);
  lemonTimer = setInterval(() => {
    const card = $('lemonOffer');
    if (card.hidden) return clearInterval(lemonTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideLemonOffer() {
  clearInterval(lemonTimer);
  $('lemonOffer').hidden = true;
}

function answerLemon(yes) {
  const card = $('lemonOffer');
  if (card.hidden) return;
  hideLemonOffer();
  if (!yes || !game.lemon?.offer) return set(G.declineLemon(game));
  set(G.acceptLemon(game, Date.now()));
  persist();
  lemonOpen = true;
  rFrame.title = 'Monster Lemonade';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `lemon-lab.html?embed=1&level=${G.lemonLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('lemon');
  rFrame.hidden = false;
  rFrame.focus();
}
$('lemonYes').onclick = () => answerLemon(true);
$('lemonNo').onclick = () => answerLemon(false);

// ---- Syrup Shove -----------------------------------------------------------------------------------------
// When the Syrup Spill comes, a card offers Syrup Shove (in a frame over the
// farm, which waits). "Not now" leaves the disaster as usual; the card goes
// when the Syrup Spill does.

let shoveOpen = false;
let shoveTimer = 0;

function showShoveOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('shoveSub').textContent = `Syrup is spilling on ${name} island! Plug the sticky puddles with candy crates?`;
  $('shoveOffer').hidden = false;
  $('shoveOffer').dataset.island = name;
  const art = $('shoveArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawPuddle(art, 116, 92, 56, 0);
    drawCrate(art, 66, 86, 46, CANDY.strawberry);
    drawChef(art, 28, 84, 50, 'right', 0, true);
  }
  let nudges = 0;
  clearInterval(shoveTimer);
  shoveTimer = setInterval(() => {
    const card = $('shoveOffer');
    if (card.hidden) return clearInterval(shoveTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideShoveOffer() {
  clearInterval(shoveTimer);
  $('shoveOffer').hidden = true;
}

function answerShove(yes) {
  const card = $('shoveOffer');
  if (card.hidden) return;
  hideShoveOffer();
  if (!yes || !game.shove?.offer) return set(G.declineShove(game));
  set(G.acceptShove(game, Date.now()));
  persist();
  shoveOpen = true;
  rFrame.title = 'Syrup Shove';
  rFrame.style.background = '#ffe6a8';
  rFrame.src = `shove-lab.html?embed=1&level=${G.shoveLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('shove');
  rFrame.hidden = false;
  rFrame.focus();
}
$('shoveYes').onclick = () => answerShove(true);
$('shoveNo').onclick = () => answerShove(false);

// ---- Cream Surf ------------------------------------------------------------------------------------------
// When the Whipped Cream Wave comes, a card offers Cream Surf (in a frame over the
// farm, which waits). "Not now" leaves the disaster as usual; the card goes
// when the Whipped Cream Wave does.

let surfOpen = false;
let surfTimer = 0;

function showSurfOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('surfSub').textContent = `Whipped cream is rolling over ${name} island! Grab a wafer board and surf it?`;
  $('surfOffer').hidden = false;
  $('surfOffer').dataset.island = name;
  const art = $('surfArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawCherry(art, 130, 34, 11, 0);
    drawCherry(art, 152, 52, 9, 0);
    drawSurfer(art, 76, 92, 30, -0.25, 0, 0, true);
  }
  let nudges = 0;
  clearInterval(surfTimer);
  surfTimer = setInterval(() => {
    const card = $('surfOffer');
    if (card.hidden) return clearInterval(surfTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideSurfOffer() {
  clearInterval(surfTimer);
  $('surfOffer').hidden = true;
}

function answerSurf(yes) {
  const card = $('surfOffer');
  if (card.hidden) return;
  hideSurfOffer();
  if (!yes || !game.surf?.offer) return set(G.declineSurf(game));
  set(G.acceptSurf(game, Date.now()));
  persist();
  surfOpen = true;
  rFrame.title = 'Cream Surf';
  rFrame.style.background = '#9fd6ff';
  rFrame.src = `surf-lab.html?embed=1&level=${G.surfLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('surf');
  rFrame.hidden = false;
  rFrame.focus();
}
$('surfYes').onclick = () => answerSurf(true);
$('surfNo').onclick = () => answerSurf(false);

// ---- Lighthouse Steer ------------------------------------------------------------------------------------
// When the Cotton Candy Fog comes, a card offers Lighthouse Steer (in a frame over the
// farm, which waits). "Not now" leaves the disaster as usual; the card goes
// when the Cotton Candy Fog does.

let fogOpen = false;
let fogTimer = 0;

function showFogOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('fogSub').textContent = `Cotton candy fog is rolling over ${name} island! Steer the little boat home through it?`;
  $('fogOffer').hidden = false;
  $('fogOffer').dataset.island = name;
  const art = $('fogArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawLighthouse(art, 126, 86, 26, true, 0);
    drawBoat(art, 54, 80, 22, -0.4, 0);
  }
  let nudges = 0;
  clearInterval(fogTimer);
  fogTimer = setInterval(() => {
    const card = $('fogOffer');
    if (card.hidden) return clearInterval(fogTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideFogOffer() {
  clearInterval(fogTimer);
  $('fogOffer').hidden = true;
}

function answerFog(yes) {
  const card = $('fogOffer');
  if (card.hidden) return;
  hideFogOffer();
  if (!yes || !game.fog?.offer) return set(G.declineFog(game));
  set(G.acceptFog(game, Date.now()));
  persist();
  fogOpen = true;
  rFrame.title = 'Lighthouse Steer';
  rFrame.style.background = '#7cc6ff';
  rFrame.src = `fog-lab.html?embed=1&level=${G.fogLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('fog');
  rFrame.hidden = false;
  rFrame.focus();
}
$('fogYes').onclick = () => answerFog(true);
$('fogNo').onclick = () => answerFog(false);

// ---- Hive Herd -------------------------------------------------------------------------------------------
// When the Gummy Bees comes, a card offers Hive Herd (in a frame over the
// farm, which waits). "Not now" leaves the disaster as usual; the card goes
// when the Gummy Bees does.

let hiveOpen = false;
let hiveTimer = 0;

function showHiveOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('hiveSub').textContent = `Gummy bees are buzzing round ${name} island! Lead them home to their hive with a flower?`;
  $('hiveOffer').hidden = false;
  $('hiveOffer').dataset.island = name;
  const art = $('hiveArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawHive(art, 128, 74, 34, 'pink', 0, 0);
    drawFlower(art, 52, 60, 18, 0);
    drawBee(art, 30, 96, 11, 0, 'pink', 0);
    drawBee(art, 80, 100, 11, 0, 'pink', 1);
  }
  let nudges = 0;
  clearInterval(hiveTimer);
  hiveTimer = setInterval(() => {
    const card = $('hiveOffer');
    if (card.hidden) return clearInterval(hiveTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideHiveOffer() {
  clearInterval(hiveTimer);
  $('hiveOffer').hidden = true;
}

function answerHive(yes) {
  const card = $('hiveOffer');
  if (card.hidden) return;
  hideHiveOffer();
  if (!yes || !game.hive?.offer) return set(G.declineHive(game));
  set(G.acceptHive(game, Date.now()));
  persist();
  hiveOpen = true;
  rFrame.title = 'Hive Herd';
  rFrame.style.background = '#8fd46a';
  rFrame.src = `hive-lab.html?embed=1&level=${G.hiveLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('hive');
  rFrame.hidden = false;
  rFrame.focus();
}
$('hiveYes').onclick = () => answerHive(true);
$('hiveNo').onclick = () => answerHive(false);

// ---- The Farm Fair (Fair Race) ------------------------------------------------------------------------
// Every so often (not a disaster) the Farm Fair comes and a card offers Fair
// Race, a candy kart race (in a frame over the farm, which waits). "Not now"
// just means the fair comes back later.

let raceOpen = false;
let raceTimer = 0;

function showRaceOffer() {
  $('raceSub').textContent = 'There\'s a candy kart race at the fair. Want to join in?';
  $('raceOffer').hidden = false;
  const art = $('raceArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawKart(art, 122, 42, 21, 0.15, 'mint', 'bunny', 1);
    drawKart(art, 66, 84, 24, 0.15, 'pink', 'bear', 0, { boost: 1 });
  }
  let nudges = 0;
  clearInterval(raceTimer);
  raceTimer = setInterval(() => {
    const card = $('raceOffer');
    if (card.hidden) return clearInterval(raceTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideRaceOffer() {
  clearInterval(raceTimer);
  $('raceOffer').hidden = true;
}

function answerRace(yes) {
  const card = $('raceOffer');
  if (card.hidden) return;
  hideRaceOffer();
  if (!yes || !game.race?.offer) return set(G.declineRace(game, Date.now()));
  set(G.acceptRace(game, Date.now()));
  persist();
  raceOpen = true;
  rFrame.title = 'Fair Race';
  rFrame.style.background = '#8fd46a';
  rFrame.src = `race-lab.html?embed=1&level=${G.raceLevel(game)}`;
  gameOpened('race');
  rFrame.hidden = false;
  rFrame.focus();
}
$('raceYes').onclick = () => answerRace(true);
$('raceNo').onclick = () => answerRace(false);

// ---- Gust Glider --------------------------------------------------------------------------------
// When the Cotton Candy Tornado whirls in, a card offers to fly up and
// catch the crops (Gust Glider, in a frame over the farm, which waits).
// "Not now" leaves it to tap; the card goes when it does.

let glideOpen = false;
let glideTimer = 0;

function showGlideOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('glideSub').textContent = `A Cotton Candy Tornado on ${name} island! It's tossing the crops about. Fly up and catch them?`;
  $('glideOffer').hidden = false;
  $('glideOffer').dataset.island = name;
  const art = $('glideArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawTwister(art, (x) => 104 + (x - 8) * 14, (y) => 118 + (y - 9) * 12, 8, 14, 0, { top: 1 });
    drawGlideCrop(art, 46, 30, 11, 'berry', 0);
    drawGlider(art, 50, 66, -0.35, 30, { t: 0 });
  }
  let nudges = 0;
  clearInterval(glideTimer);
  glideTimer = setInterval(() => {
    const card = $('glideOffer');
    if (card.hidden) return clearInterval(glideTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideGlideOffer() {
  clearInterval(glideTimer);
  $('glideOffer').hidden = true;
}

function answerGlide(yes) {
  const card = $('glideOffer');
  if (card.hidden) return;
  hideGlideOffer();
  if (!yes || !game.glide?.offer) return set(G.declineGlide(game));
  set(G.acceptGlide(game, Date.now()));
  persist();
  glideOpen = true;
  rFrame.title = 'Gust Glider';
  rFrame.style.background = '#b48cff';
  rFrame.src = `glide-lab.html?embed=1&level=${G.glideLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('glide');
  rFrame.hidden = false;
  rFrame.focus();
}
$('glideYes').onclick = () => answerGlide(true);
$('glideNo').onclick = () => answerGlide(false);

// ---- Snack Toss ---------------------------------------------------------------------------------
// When the Gummy Monster stomps in, a card offers to feed it snacks
// (Snack Toss, in a frame over the farm, which waits).
// "Not now" leaves it to tap; the card goes when it does.

let snackOpen = false;
let snackTimer = 0;

function showSnackOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('snackSub').textContent = `A hungry Gummy Monster on ${name} island! Throw it snacks till it's full?`;
  $('snackOffer').hidden = false;
  $('snackOffer').dataset.island = name;
  const art = $('snackArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawGummyMonster(art, { bx: 106, by: 66, r: 38, mx: 95, my: 43, mr: 20, tummy: ['bear', 'lolly', 'worm'], t: 0 });
    drawFood(art, 38, 44, 14, 'cupcake', -0.3);
  }
  let nudges = 0;
  clearInterval(snackTimer);
  snackTimer = setInterval(() => {
    const card = $('snackOffer');
    if (card.hidden) return clearInterval(snackTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideSnackOffer() {
  clearInterval(snackTimer);
  $('snackOffer').hidden = true;
}

function answerSnack(yes) {
  const card = $('snackOffer');
  if (card.hidden) return;
  hideSnackOffer();
  if (!yes || !game.snack?.offer) return set(G.declineSnack(game));
  set(G.acceptSnack(game, Date.now()));
  persist();
  snackOpen = true;
  rFrame.title = 'Snack Toss';
  rFrame.style.background = '#8fd46a';
  rFrame.src = `snack-lab.html?embed=1&level=${G.snackLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('snack');
  rFrame.hidden = false;
  rFrame.focus();
}
$('snackYes').onclick = () => answerSnack(true);
$('snackNo').onclick = () => answerSnack(false);

// ---- Toasty Space -------------------------------------------------------------------------------
// When the Marshmallow Meteors start falling, a card offers to fly up and
// toast them (Toasty Space, in a frame over the farm, which waits).
// "Not now" leaves them to tap; the card goes when they do.

let toastOpen = false;
let toastTimer = 0;

function showToastOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('toastSub').textContent = `Marshmallow Meteors over ${name} island! Fly up and toast them?`;
  $('toastOffer').hidden = false;
  $('toastOffer').dataset.island = name;
  const art = $('toastArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawMallow(art, 128, 50, 26, 0.4, 0, { toast: 0.4 });
    drawMallow(art, 40, 60, 18, 1.2, 0, { toast: 0.1 });
    drawRocket(art, 78, 104, 34, -0.9, { thrust: 1, t: 0 });
  }
  let nudges = 0;
  clearInterval(toastTimer);
  toastTimer = setInterval(() => {
    const card = $('toastOffer');
    if (card.hidden) return clearInterval(toastTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideToastOffer() {
  clearInterval(toastTimer);
  $('toastOffer').hidden = true;
}

function answerToast(yes) {
  const card = $('toastOffer');
  if (card.hidden) return;
  hideToastOffer();
  if (!yes || !game.toast?.offer) return set(G.declineToast(game));
  set(G.acceptToast(game, Date.now()));
  persist();
  toastOpen = true;
  rFrame.title = 'Toasty Space';
  rFrame.style.background = '#3a1d4f';
  rFrame.src = `toast-lab.html?embed=1&level=${G.toastLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('toast');
  rFrame.hidden = false;
  rFrame.focus();
}
$('toastYes').onclick = () => answerToast(true);
$('toastNo').onclick = () => answerToast(false);

// ---- Lullaby Hop --------------------------------------------------------------------------------
// When the Giant Jelly Bunny bounces in, a card offers to pat it to
// sleep (Lullaby Hop, in a frame over the farm, which waits).
// "Not now" leaves it to tap; the card goes when it does.

let lullOpen = false;
let lullTimer = 0;

function showLullOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('lullSub').textContent = `A Giant Jelly Bunny on ${name} island! It won't stop bouncing. Pat it to sleep?`;
  $('lullOffer').hidden = false;
  $('lullOffer').dataset.island = name;
  const art = $('lullArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawJellyBunny(art, 84, 98, 46, { t: 0, squash: 0.2 });
  }
  let nudges = 0;
  clearInterval(lullTimer);
  lullTimer = setInterval(() => {
    const card = $('lullOffer');
    if (card.hidden) return clearInterval(lullTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideLullOffer() {
  clearInterval(lullTimer);
  $('lullOffer').hidden = true;
}

function answerLull(yes) {
  const card = $('lullOffer');
  if (card.hidden) return;
  hideLullOffer();
  if (!yes || !game.lull?.offer) return set(G.declineLull(game));
  set(G.acceptLull(game, Date.now()));
  persist();
  lullOpen = true;
  rFrame.title = 'Lullaby Hop';
  rFrame.style.background = '#6a5aa8';
  rFrame.src = `lull-lab.html?embed=1&level=${G.lullLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('lull');
  rFrame.hidden = false;
  rFrame.focus();
}
$('lullYes').onclick = () => answerLull(true);
$('lullNo').onclick = () => answerLull(false);

// ---- Storm Song ---------------------------------------------------------------------------------
// When the Lollipop Lightning Storm rolls in, a card offers to sing
// along with its clouds (Storm Song, in a frame over the farm, which
// waits). "Not now" leaves it to tap; the card goes when it does.

let songOpen = false;
let matchOpen = false; // Lolly Match, the storm's other choice
let songTimer = 0;

function showSongOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('songSub').textContent = `A Lollipop Lightning Storm on ${name} island! Its clouds want to sing. Sing their song back, or match its lollies?`;
  $('songOffer').hidden = false;
  $('songOffer').dataset.island = name;
  const art = $('songArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawSingCloud(art, 40, 78, 34, NOTE_COLORS[0], { t: 0 });
    drawSingCloud(art, 128, 72, 34, NOTE_COLORS[5], { t: 1 });
    drawSingCloud(art, 84, 54, 38, NOTE_COLORS[2], { glow: 0.8, t: 2 });
  }
  let nudges = 0;
  clearInterval(songTimer);
  songTimer = setInterval(() => {
    const card = $('songOffer');
    if (card.hidden) return clearInterval(songTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideSongOffer() {
  clearInterval(songTimer);
  $('songOffer').hidden = true;
}

function answerSong(yes) {
  const card = $('songOffer');
  if (card.hidden) return;
  hideSongOffer();
  if (!yes || !game.song?.offer) return set(G.declineSong(game));
  set(G.acceptSong(game, Date.now()));
  persist();
  songOpen = true;
  rFrame.title = 'Storm Song';
  rFrame.style.background = '#b48cff';
  rFrame.src = `song-lab.html?embed=1&level=${G.songLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('song');
  rFrame.hidden = false;
  rFrame.focus();
}
$('songYes').onclick = () => answerSong(true);
$('songNo').onclick = () => answerSong(false);

// Or match the storm's lollies instead (Lolly Match).
function answerMatch() {
  const card = $('songOffer');
  if (card.hidden) return;
  hideSongOffer();
  if (!game.song?.offer) return;
  set(G.acceptMatch(game, Date.now()));
  persist();
  matchOpen = true;
  rFrame.title = 'Lolly Match';
  rFrame.style.background = '#9a7fe0';
  rFrame.src = `match-lab.html?embed=1&level=${G.matchLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('match');
  rFrame.hidden = false;
  rFrame.focus();
}
$('songMatch').onclick = answerMatch;

// ---- Piñata Bop ---------------------------------------------------------------------------------
// When the Runaway Piñata hops in, a card offers to bop the little
// piñatas popping up out of the garden (Piñata Bop, in a frame over the
// farm, which waits). "Not now" leaves it to tap; the card goes when it does.

let whackOpen = false;
let whackTimer = 0;

function showWhackOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('whackSub').textContent = `A Runaway Piñata on ${name} island! Little piñatas are popping up everywhere. Bop them?`;
  $('whackOffer').hidden = false;
  $('whackOffer').dataset.island = name;
  const art = $('whackArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawPinata(art, 66, 92, 64, { kind: 'pinata', t: 0 });
    drawMallet(art, 128, 70, 46, -0.7);
  }
  let nudges = 0;
  clearInterval(whackTimer);
  whackTimer = setInterval(() => {
    const card = $('whackOffer');
    if (card.hidden) return clearInterval(whackTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('tick');
  }, NUDGE_MS);
}

function hideWhackOffer() {
  clearInterval(whackTimer);
  $('whackOffer').hidden = true;
}

function answerWhack(yes) {
  const card = $('whackOffer');
  if (card.hidden) return;
  hideWhackOffer();
  if (!yes || !game.whack?.offer) return set(G.declineWhack(game));
  set(G.acceptWhack(game, Date.now()));
  persist();
  whackOpen = true;
  rFrame.title = 'Piñata Bop';
  rFrame.style.background = '#9bd77a';
  rFrame.src = `whack-lab.html?embed=1&level=${G.whackLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('whack');
  rFrame.hidden = false;
  rFrame.focus();
}
$('whackYes').onclick = () => answerWhack(true);
$('whackNo').onclick = () => answerWhack(false);

// ---- Caterpillar Crawl --------------------------------------------------------------------------
// When Hungry Caterpillars turn up, a card offers to steer one to the
// leaves (Caterpillar Crawl, in a frame over the farm, which waits). "Not
// now" leaves the disaster to play out as usual; the card goes when they do.

let crawlOpen = false;
let crawlTimer = 0;

function showCrawlOffer(island) {
  const name = ISLANDS[island]?.shape.name ?? 'your';
  $('crawlSub').textContent = `Hungry Caterpillars on ${name} island! Help one eat its fill of leaves and turn into a butterfly?`;
  $('crawlOffer').hidden = false;
  $('crawlOffer').dataset.island = name;
  const art = $('crawlArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawLeaf(art, 140, 92, 30, 0);
    for (let i = 4; i >= 1; i--) drawSegment(art, 104 - i * 22, 88 + Math.sin(i) * 4, 30, i, 0);
    drawSegment(art, 104, 86, 30, 0, 0, { dx: 1, dy: 0 });
    drawButterfly(art, 128, 34, 26, 0.1);
  }
  let nudges = 0;
  clearInterval(crawlTimer);
  crawlTimer = setInterval(() => {
    const card = $('crawlOffer');
    if (card.hidden) return clearInterval(crawlTimer);
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
    if (nudges++ < NUDGE_YIPS) sound.play('pop');
  }, NUDGE_MS);
}

function hideCrawlOffer() {
  clearInterval(crawlTimer);
  $('crawlOffer').hidden = true;
}

function answerCrawl(yes) {
  const card = $('crawlOffer');
  if (card.hidden) return;
  hideCrawlOffer();
  if (!yes || !game.crawl?.offer) return set(G.declineCrawl(game));
  set(G.acceptCrawl(game, Date.now()));
  persist();
  crawlOpen = true;
  rFrame.title = 'Caterpillar Crawl';
  rFrame.style.background = '#6cb64d';
  rFrame.src = `crawl-lab.html?embed=1&level=${G.crawlLevel(game)}&island=${encodeURIComponent(card.dataset.island)}`;
  gameOpened('crawl');
  rFrame.hidden = false;
  rFrame.focus();
}
$('crawlYes').onclick = () => answerCrawl(true);
$('crawlNo').onclick = () => answerCrawl(false);

// ---- Helper strikes (the Big Table) ---------------------------------------------------
// On a strike farm, a crew of helpers sometimes stops work. A card offers the
// Big Table (strike-lab) over the farm: an invitation. "Not now" sends the
// helpers back to work with a fair raise; if another card is up, a badge waits.

let strikeOpen = false;

function showStrike() {
  const n = G.striking(game).length;
  if (!$('roundupOffer').hidden || !$('lightsOffer').hidden || !$('cannonsOffer').hidden || !$('invadersOffer').hidden || !$('antsOffer').hidden || !$('rescueOffer').hidden || !$('dashOffer').hidden || !$('gumOffer').hidden || !$('chocOffer').hidden || !$('crawlOffer').hidden || !$('bounceOffer').hidden || !$('blocksOffer').hidden || !$('crossOffer').hidden || !$('sodaOffer').hidden || !$('mazeOffer').hidden || !$('pipesOffer').hidden || !$('dragonOffer').hidden || !$('towerOffer').hidden || !$('whackOffer').hidden || !$('songOffer').hidden || !$('lullOffer').hidden || !$('toastOffer').hidden || !$('snackOffer').hidden || !$('glideOffer').hidden || !$('cloudOffer').hidden || !$('pinballOffer').hidden || !$('balloonOffer').hidden || !$('landerOffer').hidden || !$('jarOffer').hidden || !$('donutOffer').hidden || !$('rallyOffer').hidden || !$('lemonOffer').hidden || !$('shoveOffer').hidden || !$('surfOffer').hidden || !$('fogOffer').hidden || !$('hiveOffer').hidden || !$('raceOffer').hidden || strikeOpen || roundupOpen || lightsOpen || cannonsOpen || invadersOpen || antsOpen || rescueOpen || dashOpen || gumOpen || chocOpen || crawlOpen || bounceOpen || blocksOpen || crossOpen || sodaOpen || mazeOpen || pipesOpen || dragonOpen || towerOpen || whackOpen || songOpen || matchOpen || lullOpen || toastOpen || snackOpen || glideOpen || cloudOpen || pinballOpen || balloonOpen || landerOpen || jarOpen || donutOpen || rallyOpen || lemonOpen || shoveOpen || surfOpen || fogOpen || hiveOpen || raceOpen) return; // the badge will do
  $('strikeSub').textContent = `${n} helpers stopped work. Come and make a deal at the Big Table?`;
  $('strikeOffer').hidden = false;
  const art = $('strikeArt').getContext('2d');
  if (art) {
    art.clearRect(0, 0, 168, 120);
    drawHelper(art, 56, 110, 1.4, 0.3, { dir: 1, sign: true });
    drawHelper(art, 118, 112, 1.4, 1.1, { dir: -1, sign: true });
  }
}

function openTable() {
  $('strikeOffer').hidden = true;
  renderHud();
  if (!G.striking(game).length || roundupOpen || strikeOpen || lightsOpen || cannonsOpen || invadersOpen || antsOpen || rescueOpen || dashOpen || gumOpen || chocOpen || crawlOpen || bounceOpen || blocksOpen || crossOpen || sodaOpen || mazeOpen || pipesOpen || dragonOpen || towerOpen || whackOpen || songOpen || matchOpen || lullOpen || toastOpen || snackOpen || glideOpen || cloudOpen || pinballOpen || balloonOpen || landerOpen || jarOpen || donutOpen || rallyOpen || lemonOpen || shoveOpen || surfOpen || fogOpen || hiveOpen || raceOpen) return;
  persist();
  strikeOpen = true;
  rFrame.title = 'The Big Table';
  rFrame.style.background = '';
  // The Big Table needs to know what the farm has already (one Snack Shack; no silly thing twice).
  const has = `&shack=${G.hasProp(game, 'shack') ? 1 : 0}&owned=${G.ownedWilds(game).join(',')}`;
  rFrame.src = `strike-lab.html?embed=1&level=${G.strikeLevel(game)}&crew=${G.STRIKE_CREW}${has}`;
  gameOpened('strike');
  rFrame.hidden = false;
  rFrame.focus();
}
function closeFrame() {
  rFrame.hidden = true;
  rFrame.src = 'about:blank';
}
$('strikeYes').onclick = openTable;
// The badge brings the invitation back.
$('strikeAlert').onclick = () => { showStrike(); renderHud(); };
// Not now: a fair raise, and everyone back to work at normal speed.
$('strikeNo').onclick = () => {
  $('strikeOffer').hidden = true;
  if (G.striking(game).length) set(G.skipStrike(game));
  renderHud();
};

window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== rFrame.contentWindow) return;
  if (openGame && /-done$/.test(e.data?.type ?? '')) {
    track(`game/${openGame}/${e.data.won === true ? 'won' : e.data.won === false ? 'lost' : 'done'}`);
    openGame = null;
  }
  if (strikeOpen && (e.data?.type === 'strike-done' || e.data?.type === 'strike-later')) {
    strikeOpen = false;
    closeFrame();
    if (e.data.type === 'strike-done') set(G.settleStrike(game, e.data));
    else renderHud(game);
    return;
  }
  if (bounceOpen && e.data?.type === 'bounce-done') {
    bounceOpen = false;
    closeFrame();
    set(G.finishBounce(game, e.data));
    return;
  }
  if (whackOpen && e.data?.type === 'whack-done') {
    whackOpen = false;
    closeFrame();
    set(G.finishWhack(game, e.data));
    return;
  }
  if (matchOpen && e.data?.type === 'match-done') {
    matchOpen = false;
    closeFrame();
    set(G.finishMatch(game, e.data));
    return;
  }
  if (songOpen && e.data?.type === 'song-done') {
    songOpen = false;
    closeFrame();
    set(G.finishSong(game, e.data));
    return;
  }
  if (lullOpen && e.data?.type === 'lull-done') {
    lullOpen = false;
    closeFrame();
    set(G.finishLull(game, e.data));
    return;
  }
  if (toastOpen && e.data?.type === 'toast-done') {
    toastOpen = false;
    closeFrame();
    set(G.finishToast(game, e.data));
    return;
  }
  if (snackOpen && e.data?.type === 'snack-done') {
    snackOpen = false;
    closeFrame();
    set(G.finishSnack(game, e.data));
    return;
  }
  if (glideOpen && e.data?.type === 'glide-done') {
    glideOpen = false;
    closeFrame();
    set(G.finishGlide(game, e.data));
    return;
  }
  if (donutOpen && e.data?.type === 'donut-done') {
    donutOpen = false;
    closeFrame();
    set(G.finishDonut(game, e.data));
    return;
  }
  if (rallyOpen && e.data?.type === 'rally-done') {
    rallyOpen = false;
    closeFrame();
    set(G.finishRally(game, e.data));
    return;
  }
  if (shoveOpen && e.data?.type === 'shove-done') {
    shoveOpen = false;
    closeFrame();
    set(G.finishShove(game, e.data));
    return;
  }
  if (surfOpen && e.data?.type === 'surf-done') {
    surfOpen = false;
    closeFrame();
    set(G.finishSurf(game, e.data));
    return;
  }
  if (fogOpen && e.data?.type === 'fog-done') {
    fogOpen = false;
    closeFrame();
    set(G.finishFog(game, e.data));
    return;
  }
  if (raceOpen && e.data?.type === 'race-done') {
    raceOpen = false;
    closeFrame();
    set(G.finishRace(game, e.data, Date.now()));
    return;
  }
  if (hiveOpen && e.data?.type === 'hive-done') {
    hiveOpen = false;
    closeFrame();
    set(G.finishHive(game, e.data));
    return;
  }
  if (lemonOpen && e.data?.type === 'lemon-done') {
    lemonOpen = false;
    closeFrame();
    set(G.finishLemon(game, e.data));
    return;
  }
  if (jarOpen && e.data?.type === 'jar-done') {
    jarOpen = false;
    closeFrame();
    set(G.finishJar(game, e.data));
    return;
  }
  if (landerOpen && e.data?.type === 'lander-done') {
    landerOpen = false;
    closeFrame();
    set(G.finishLander(game, e.data));
    return;
  }
  if (balloonOpen && e.data?.type === 'balloon-done') {
    balloonOpen = false;
    closeFrame();
    set(G.finishBalloon(game, e.data));
    return;
  }
  if (pinballOpen && e.data?.type === 'pinball-done') {
    pinballOpen = false;
    closeFrame();
    set(G.finishPinball(game, e.data));
    return;
  }
  if (cloudOpen && e.data?.type === 'cloud-done') {
    cloudOpen = false;
    closeFrame();
    set(G.finishCloud(game, e.data));
    return;
  }
  if (towerOpen && e.data?.type === 'tower-done') {
    towerOpen = false;
    closeFrame();
    set(G.finishTower(game, e.data));
    return;
  }
  if (dragonOpen && e.data?.type === 'dragon-done') {
    dragonOpen = false;
    closeFrame();
    set(G.finishDragon(game, e.data));
    return;
  }
  if (pipesOpen && e.data?.type === 'pipes-done') {
    pipesOpen = false;
    closeFrame();
    set(G.finishPipes(game, e.data));
    return;
  }
  if (mazeOpen && e.data?.type === 'maze-done') {
    mazeOpen = false;
    closeFrame();
    set(G.finishMaze(game, e.data));
    return;
  }
  if (sodaOpen && e.data?.type === 'soda-done') {
    sodaOpen = false;
    closeFrame();
    set(G.finishSoda(game, e.data));
    return;
  }
  if (crossOpen && e.data?.type === 'cross-done') {
    crossOpen = false;
    closeFrame();
    set(G.finishCross(game, e.data));
    return;
  }
  if (blocksOpen && e.data?.type === 'blocks-done') {
    blocksOpen = false;
    closeFrame();
    set(G.finishBlocks(game, e.data));
    return;
  }
  if (crawlOpen && e.data?.type === 'crawl-done') {
    crawlOpen = false;
    closeFrame();
    set(G.finishCrawl(game, e.data));
    return;
  }
  if (chocOpen && e.data?.type === 'choc-done') {
    chocOpen = false;
    closeFrame();
    set(G.finishChoc(game, e.data));
    return;
  }
  if (gumOpen && e.data?.type === 'gum-done') {
    gumOpen = false;
    closeFrame();
    set(G.finishGum(game, e.data));
    return;
  }
  if (dashOpen && e.data?.type === 'dino-done') {
    dashOpen = false;
    closeFrame();
    set(G.finishDash(game, e.data));
    return;
  }
  if (rescueOpen && e.data?.type === 'robot-done') {
    rescueOpen = false;
    closeFrame();
    set(G.finishRescue(game, e.data, Date.now()));
    return;
  }
  if (antsOpen && e.data?.type === 'ants-done') {
    antsOpen = false;
    closeFrame();
    set(G.finishAnts(game, e.data));
    return;
  }
  if (invadersOpen && e.data?.type === 'invaders-done') {
    invadersOpen = false;
    closeFrame();
    set(G.finishInvaders(game, e.data));
    return;
  }
  if (cannonsOpen && e.data?.type === 'cannons-done') {
    cannonsOpen = false;
    closeFrame();
    set(G.finishCannons(game, e.data, Date.now()));
    return;
  }
  if (lightsOpen && e.data?.type === 'lightson-done') {
    lightsOpen = false;
    closeFrame();
    set(G.finishLightsOn(game, e.data, Date.now()));
    return;
  }
  if (e.data?.type !== 'roundup-done' || !roundupOpen) return;
  roundupOpen = false;
  rFrame.hidden = true;
  rFrame.src = 'about:blank';
  set(G.finishRoundup(game, e.data, Date.now()));
});

function showBanner(title, sub) {
  $('bannerTitle').textContent = title;
  $('bannerSub').textContent = sub;
  $('banner').hidden = false;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { $('banner').hidden = true; }, 3500);
}

/** A banner that can wait its turn (it never covers a more important one). */
function softBanner(title, sub) {
  if ($('banner').hidden) showBanner(title, sub);
  else setTimeout(() => softBanner(title, sub), 1000);
}

// ---- Input: one path for mouse, pen and touch (Pointer Events) --------------

const DRAG_PX = 8;
const pointers = new Map();
let drag = null;   // { x, y, moved }
let pinch = null;  // { dist, cam, mx, my }

const local = (e) => {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

/** Walk the farmer to a tile, over land and bridges. */
function farmerTo(x, y) {
  ui.farmer = walkTo(game, ui.farmer, x, y, Date.now());
}

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture?.(e.pointerId);
  const p = local(e);
  pointers.set(e.pointerId, p);
  if (pointers.size === 1) drag = { x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false };
  else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, cam, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    drag = null;
  }
});

canvas.addEventListener('pointermove', (e) => {
  const p = local(e);
  if (e.pointerType === 'mouse') {
    const c = Cam.cellAt(cam, W, H, p.x, p.y);
    ui.hover = game.tiles[G.key(c.x, c.y)] ? c : null;
    if (ui.hover) farmerTo(c.x, c.y);
  }
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, p);
  if (pinch && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    cam = Cam.zoomAt(pinch.cam, W, H, pinch.mx, pinch.my, dist / pinch.dist);
    camTarget = null;
    return;
  }
  if (drag) {
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > DRAG_PX) drag.moved = true;
    if (drag.moved) {
      cam = Cam.pan(cam, p.x - drag.x, p.y - drag.y);
      camTarget = null;
      canvas.classList.add('grabbing');
    }
    drag.x = p.x;
    drag.y = p.y;
  }
});

function endPointer(e, act) {
  const p = local(e);
  const wasDrag = drag?.moved;
  pointers.delete(e.pointerId);
  canvas.classList.remove('grabbing');
  if (pointers.size < 2) pinch = null;
  if (act && drag && !wasDrag && pointers.size === 0) tap(p.x, p.y);
  if (pointers.size === 0) drag = null;
}
canvas.addEventListener('pointerup', (e) => endPointer(e, true));
canvas.addEventListener('pointercancel', (e) => endPointer(e, false));
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ui.hover = null; });

function tap(px, py) {
  const k = cam.b / 64;
  const hitR = (r) => Math.max(16, r * k);
  // Raiders are drawn standing on their spot; aim a little above the feet.
  const centre = (x, y) => {
    const s = Cam.toScreen(cam, W, H, x + 0.5, y + 0.5);
    return { sx: s.sx, sy: s.sy - 14 * k };
  };
  // Disasters first: the UFO floats high up, the Gummy Monster is big.
  const d = game.disaster;
  if (d?.kind === 'ufo' || d?.kind === 'monster') {
    const ufo = d.kind === 'ufo';
    const s = Cam.toScreen(cam, W, H, d.x + 0.5, d.y + 0.5);
    const spot = ufo ? UFO_TAP : MONSTER_TAP;
    if (Math.hypot(px - s.sx, py - (s.sy - spot.up * k)) < hitR(spot.r)) return set(ufo ? G.bonkUfo(game, Date.now()) : G.feedMonster(game));
  } else if (d) {
    // The nearest tappable thing (a tornado, a falling marshmallow, a cloud...).
    let best = null;
    for (const tg of G.disasterTargets(game)) {
      const s = Cam.toScreen(cam, W, H, tg.x + 0.5, tg.y + 0.5);
      const third = Boolean(G.WAVE3[d.kind]);
      const dist = Math.hypot(px - s.sx, py - (s.sy - (third ? heightOf3(tg) : heightOf(tg)) * k));
      if (dist < hitR((third ? TAPS3 : TAPS)[tg.kind].r) && (!best || dist < best.dist)) best = { tg, dist };
    }
    if (best) return set(G.tapDisaster(game, best.tg.id, Date.now()));
  }
  const raiders = [...game.foxes.map((r) => [r, r.isBaby ? 26 : 38]), ...game.burglars.map((r) => [r, 38])];
  for (const [r, radius] of raiders) {
    const { sx, sy } = centre(r.x, r.y);
    if (Math.hypot(px - sx, py - sy) < hitR(radius)) return set(G.blast(game, r.id));
  }
  const c = Cam.cellAt(cam, W, H, px, py);
  if (!game.tiles[G.key(c.x, c.y)]) return;
  // During the snail, tapping the farm lays lettuce instead.
  const lettuce = G.tapDisasterTile(game, c.x, c.y);
  if (lettuce) return set(lettuce);
  farmerTo(c.x, c.y);
  ui.farmer.actAt = Date.now();
  set(G.clickTile(game, c.x, c.y, Date.now()));
}

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const p = local(e);
  cam = Cam.zoomAt(cam, W, H, p.x, p.y, Math.exp(-e.deltaY * 0.0015));
  camTarget = null;
}, { passive: false });

const zoomCentre = (f) => { cam = Cam.zoomAt(cam, W, H, W / 2, H / 2, f); camTarget = null; };

// ---- HUD controls ------------------------------------------------------------

const actions = {
  plow: () => set(G.buyPlow(game)),
  land: () => set(G.buyLand(game)),
  helper: () => set(G.buyHelper(game)),
  speed: () => set(G.buySpeed(game)),
};
$('buyPlow').onclick = actions.plow;
$('buyLand').onclick = actions.land;
$('buyHelper').onclick = actions.helper;
$('buySpeed').onclick = actions.speed;
$('zoomIn').onclick = () => zoomCentre(1.25);
$('zoomOut').onclick = () => zoomCentre(0.8);
$('whole').onclick = () => { camTarget = frameWhole(); };
$('mine').onclick = () => { camTarget = frameIsland(); };
$('soundBtn').onclick = () => {
  set(G.toggleSound(game));
  sound.setEnabled(game.sound);
  sound.unlock();
  // A clear chime so you know it's on (audio may take a moment to start).
  setTimeout(() => sound.play('buy'), 80);
  persist();
};
$('newFarm').onclick = () => {
  if (!window.confirm(`Start ${player.name}'s farm over? ${player.name}'s gold, land, helpers and Candy Collection will be gone. Other farmers' farms stay as they are.`)) return;
  Save.clear(localStorage, saveKey);
  mySave = null;
  const keepSound = game.sound;
  game = { ...freshGame(), sound: keepSound };
  ui.pops.clear();
  ui.effects.length = 0;
  camTarget = frameIsland();
  $('menu').open = false;
  renderHud();
  persist();
};
// Disasters: anyone can set one off, and random ones can be switched on.
const DISASTER_ICONS = {
  ufo: '🛸', quake: '💥', monster: '🐻', tornado: '🌪️', flood: '🍫', meteor: '☄️', snail: '🐌', volcano: '🌋', blob: '🫧', robot: '🤖', blizzard: '❄️', storm: '⚡', dino: '🥚',
  ...Object.fromEntries(G.WAVE3_KINDS.map((k) => [k, G.WAVE3[k].icon])),
};
// Grouped under short headings: the first thirteen, then the third wave by kind.
const DISASTER_GROUPS = [
  ['Classics', G.DISASTERS.filter((k) => !G.WAVE3[k])],
  ['Giants', G.WAVE3_KINDS.filter((k) => G.WAVE3[k].engine === 'giant')],
  ['From the sky', G.WAVE3_KINDS.filter((k) => G.WAVE3[k].engine === 'drop')],
  ['Spills', G.WAVE3_KINDS.filter((k) => G.WAVE3[k].engine === 'spill')],
  ['Swarms', G.WAVE3_KINDS.filter((k) => G.WAVE3[k].engine === 'swarm')],
  ['From the sea', G.WAVE3_KINDS.filter((k) => G.WAVE3[k].engine === 'pirates')],
];
function disasterButton(kind) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.kind = kind;
  const name = document.createElement('span');
  name.textContent = `${DISASTER_ICONS[kind]} ${G.DISASTER_NAMES[kind]}`;
  const beaten = document.createElement('span');
  beaten.className = 'beaten';
  b.append(name, beaten);
  return b;
}
$('disasterBtns').replaceChildren(...DISASTER_GROUPS.flatMap(([title, kinds]) => {
  const h = document.createElement('h4');
  h.textContent = title;
  const grid = document.createElement('div');
  grid.className = 'dgroup';
  grid.append(...kinds.map(disasterButton));
  return [h, grid];
}));
function renderDisasters() {
  const ds = game.disasters;
  $('disasterRandom').checked = ds.random;
  for (const b of document.querySelectorAll('#disasterBtns button[data-kind]')) {
    b.disabled = Boolean(game.disaster);
    const n = ds.beaten[b.dataset.kind] || 0;
    b.querySelector('.beaten').textContent = n ? `×${n}` : '';
  }
}
$('disasterBtns').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-kind]');
  if (!b || game.disaster) return;
  $('menu').open = false;
  sound.unlock();
  set(G.startDisaster(game, b.dataset.kind, Date.now()));
  renderDisasters();
});
$('disasterRandom').onchange = () => {
  set(G.toggleRandomDisasters(game));
  renderDisasters();
  persist();
};
$('menu').addEventListener('toggle', renderDisasters);
renderDisasters();

// Whose farm this is: on the menu button, with a way to switch.
$('menuName').textContent = player.name;
$('menuIcon').replaceWith(Object.assign(candyIcon(player.candy, 30), { id: 'menuIcon' }));
$('farmerNow').textContent = player.name;
$('newFarm').textContent = `Start ${player.name}'s farm over…`;
$('switchFarmer').onclick = () => {
  persist();
  location.reload(); // back to "Who's farming?"
};
if (!loaded) $('introTitle').textContent = `Hi, ${player.name}!`;

$('start').onclick = () => { sound.unlock(); $('intro').hidden = true; persist(); };
if (loaded) $('intro').hidden = true;
$('ver').textContent = APP_VERSION;

// Crop picker.
$('picker').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-crop]');
  if (!b) return;
  set(G.pickCrop(game, b.dataset.crop === 'best' ? null : b.dataset.crop));
  sound.play('tick');
  persist();
});

// Candy Collection book.
$('bookBtn').onclick = () => { renderBook(); $('book').hidden = false; $('bookNew').hidden = true; $('bookClose').focus(); };
$('bookClose').onclick = () => { $('book').hidden = true; $('bookBtn').focus(); };
$('book').addEventListener('click', (e) => { if (e.target === $('book')) $('book').hidden = true; });

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select')) return;
  if (e.key === 'Escape') { $('book').hidden = true; return; }
  const map = { p: actions.plow, g: actions.land, h: actions.helper, s: actions.speed,
    '+': () => zoomCentre(1.25), '=': () => zoomCentre(1.25), '-': () => zoomCentre(0.8),
    '0': () => { camTarget = frameWhole(); }, f: () => { camTarget = frameIsland(); }, b: () => $('bookBtn').click() };
  const fn = map[e.key.toLowerCase()];
  if (fn) { fn(); e.preventDefault(); }
});

// ---- Crop icons ------------------------------------------------------------------

/** Draw a crop, fully grown, into a small canvas. Silhouette for the unknown. */
function cropIcon(id, size, silhouette = false) {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = c.height = Math.round(size * dpr);
  c.style.width = c.style.height = `${size}px`;
  const g = c.getContext?.('2d');
  if (!g) return c;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawCrop(g, CROP_BY_ID[id], size / 2, size * 0.86, size / 110, 1, 0, { sway: 0, readyAge: 9 });
  if (silhouette) {
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#6b5a7a';
    g.fillRect(0, 0, size, size);
  }
  c.setAttribute('aria-hidden', 'true');
  return c;
}

let pickerKey = '';
function renderPicker() {
  const unlocked = G.unlockedCrops(game.plowLevel);
  const keyNow = `${unlocked.length}:${game.selectedCrop}`;
  if (keyNow === pickerKey) return;
  pickerKey = keyNow;
  const active = G.activeCrop(game);
  const best = document.createElement('button');
  best.type = 'button';
  best.dataset.crop = 'best';
  best.className = `pick best${game.selectedCrop === null ? ' on' : ''}`;
  best.setAttribute('aria-pressed', String(game.selectedCrop === null));
  best.title = coffee ? 'Always plant the newest crop' : 'Always plant the newest candy';
  best.textContent = 'Newest';
  const buttons = unlocked.slice().reverse().map((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.crop = id;
    const on = game.selectedCrop === id;
    b.className = `pick${on ? ' on' : ''}${!game.selectedCrop && id === active ? ' auto' : ''}`;
    b.setAttribute('aria-pressed', String(on));
    b.title = CROP_BY_ID[id].name;
    b.setAttribute('aria-label', `Plant ${CROP_BY_ID[id].name}`);
    b.append(cropIcon(id, 40));
    return b;
  });
  $('picker').replaceChildren(best, ...buttons);
}

function renderBook() {
  const found = G.CROP_ORDER.filter((id) => game.collection[id]).length;
  $('bookCount').textContent = `${found} of ${G.CROP_ORDER.length} candies found`;
  $('bookGrid').replaceChildren(...G.CROP_ORDER.map((id) => {
    const n = game.collection[id] || 0;
    const cell = document.createElement('li');
    cell.className = n ? 'got' : 'missing';
    cell.append(cropIcon(id, 72, !n));
    const name = document.createElement('b');
    name.textContent = n ? CROP_BY_ID[id].name : '???';
    const count = document.createElement('span');
    count.textContent = n ? `Harvested ${n.toLocaleString()}` : `Unlocks at Plow ${G.UNLOCK_PLOW[G.CROP_ORDER.indexOf(id)]}`;
    cell.append(name, count);
    return cell;
  }));
}

// ---- HUD rendering -------------------------------------------------------------

const text = (id, v) => {
  const el = $(id), s = String(v);
  if (el.textContent !== s) el.textContent = s;
};

function shop(id, label, cost, enabled) {
  text(`${id}Label`, label);
  text(`${id}Cost`, cost);
  $(id).disabled = !enabled;
}

let alertKey = '';
function renderHud() {
  const s = game;
  factoryPanel?.refresh();
  text('gold', fmt(s.gold));
  const bill = s.strikes?.on ? G.wageBill(s.helpers) * G.wageUnit(s) : 0;
  $('wages').hidden = bill <= 0;
  if (bill > 0) text('wages', `Wages: −${fmt(Math.round(bill))} a minute`);
  const strikers = s.strikes?.on ? G.striking(s).length : 0;
  $('strikeAlert').hidden = strikers === 0 || !$('strikeOffer').hidden || strikeOpen;
  if (strikers) text('strikeCount', `${strikers} helpers`);
  $('gold').title = Math.floor(s.gold).toLocaleString();
  text('tiles', G.tileCount(s).toLocaleString());

  const i = G.shownIsland(s);
  const pct = Math.floor(G.islandProgress(s) * 100);
  text('islandName', G.farmComplete(s) ? 'All islands grown!' : `${ISLANDS[i].shape.name} island`);
  text('islandPct', `${G.farmComplete(s) ? 100 : pct}%`);
  text('islandNum', G.farmComplete(s) ? `All ${ISLANDS.length} islands!` : `Island ${i + 1} of ${ISLANDS.length}`);
  $('islandBar').style.width = `${G.farmComplete(s) ? 100 : pct}%`;

  shop('buyPlow', `Plow (Lv.${s.plowLevel})`, `Cost: ${fmt(G.plowCost(s))}`, s.gold >= G.plowCost(s));
  if (G.farmComplete(s)) shop('buyLand', 'Farm complete!', 'Every island grown', false);
  else shop('buyLand', `Grow Farm (+${G.landChunk(s)} tiles)`, `Cost: ${fmt(G.landCost(s))}`, G.canGrow(s));
  const full = s.helpers.length >= G.helperCap(s);
  shop('buyHelper', `Helper (${s.helpers.length}/${G.helperCap(s)})`,
    full ? 'Grow the farm for more' : `Cost: ${fmt(G.helperCost(s))}`, G.canHire(s));
  shop('buySpeed', `Speed (Lv.${s.helperSpeedLevel})`, `Cost: ${fmt(G.speedCost(s))}`, s.gold >= G.speedCost(s));

  const brambles = G.brambleCount(s);
  const key = `${s.foxes.length}:${s.burglars.length}:${brambles}`;
  if (key !== alertKey) {
    alertKey = key;
    $('foxAlert').hidden = s.foxes.length === 0;
    text('foxCount', s.foxes.length === 1 ? '1 Fox!' : `${s.foxes.length} Foxes!`);
    $('burglarAlert').hidden = s.burglars.length === 0;
    $('brambleAlert').hidden = brambles === 0;
    text('brambleCount', brambles === 1 ? '1 bramble' : `${brambles} brambles`);
  }

  $('soundBtn').setAttribute('aria-pressed', String(s.sound));
  $('soundBtn').classList.toggle('off', !s.sound);
  $('soundBtn').title = s.sound ? 'Sound on (click to mute)' : 'Sound off (click to unmute)';
  renderPicker();
}

renderHud();

if (coffee) {
  $('bookTitle').textContent = 'Coffee Collection';
  $('bookBtn').title = 'Coffee Collection book (B)';
  document.querySelector('.pickbar')?.setAttribute('aria-label', 'Choose what to plant');
}
