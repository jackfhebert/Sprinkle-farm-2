// Sprinkle Farm v2 rules (docs/PRD-v2.md).
//
// Changes from the v1 port (js/v1/rules.js):
// - One farm that never resets: an archipelago of shaped islands
//   (js/farmgrowth.js) grown with "Grow Farm" instead of levels (M3).
// - Crops grow by wall-clock timestamps, so they keep growing while the tab
//   is hidden or closed. Helpers, raiders and bramble spreading only move
//   while the game runs (M2).
// - No Helper Revolution. Each helper costs more than the last, with a cap
//   that grows with the farm (M2).
// - Helpers walk over land and bridges (shortest path) to the nearest job,
//   and run to candy-blast foxes and burglars (M3, M5 §6.1).
// - Raiders target one island, arriving from its sky edge. Spawn rates scale
//   with tiles owned; fox groups are capped at 8 (M3).
// - Blackberry brambles creep over the farm, even over crops (M5 §6.5).
// - Crop picker, golden crops and the Candy Collection book (M5 §6.4).
//
// Pure functions: state in, new state out. `now` (ms) and `rng` are passed
// in so tests can control time and chance. Things the UI should react to
// (sounds, effects) are queued in `state.events`.
import { ISLANDS, newFarm, grow, currentIsland, progressOf, setLayout, CLASSIC_ISLANDS } from '../farmgrowth.js';
import { disasterTick, newDisasters, shooPirates, shooUfo, shooAnts, shooRobot, friendlyRobot, shooDino, shooBlob, shooFlood, shooCaterpillars, shooHail, shooQuake, shooSnail, shooVolcano, shooMice, shooBlizzard, shooSneezer, shooGumball, shooPinata, shooStorm, shooBunny, shooMeteor, shooMonster, shooTornado, shooWhale, shooPopcorn, shooBalloons, shooStars, shooJelly, shooDonuts, shooCupcakes, shooLemonade, shooSyrup, shooCream, shooFog, shooBees } from './disasters.js';
import { moflinNear, moveMoflins, MOFLIN_MULT } from './moflins.js';
export * from './moflins.js';
import { newFactory, offerHarvest, factoryTick } from './factory.js';
// Disasters live in disasters.js; the game reaches them through this module too.
export * from './disasters.js';
import { HAT_COST, FOREMAN_PAY, BREAK_LOSS, SHACK_COST, WILDS, ASKS, INCOME } from '../strikelab/haggle.js';

export const TILE = Object.freeze({ GRASS: 'GRASS', PLOWED: 'PLOWED', PLANTED: 'PLANTED', BRAMBLE: 'BRAMBLE' });

export const TICK_MS = 100;
export const GROW_MS = 20000;

export const PLOW_BASE = 10;
export const SPEED_BASE = 200;
export const HELPER_BASE = 500;
export const HELPER_GROWTH = 1.6;
/**
 * But never more than this share of a Grow Farm chunk: past a few hundred
 * tiles the 1.6x climb outruns the land (a helper cost quadrillions while
 * land cost about one), so big farms couldn't staff their fields.
 */
export const HELPER_LAND_SHARE = 0.5;
/** (The first this many helpers always cost the plain 1.6x price, as before.) */
export const HELPER_PLAIN = 10;
export const TILES_PER_HELPER = 20;
/** A Grow Farm chunk costs about this many whole-farm harvests "at par". */
export const LAND_CYCLES = 0.5;
/**
 * Past the classic islands land is priced at this share of the Candy
 * Castle's, in chunks that stop growing, so a new island takes minutes
 * rather than hours.
 */
export const NEW_ISLAND_PRICE = 0.15;
/**
 * The newer crops (after Ganache Grove) spread over this many tiles past the
 * classic islands: par climbs through them, then levels off.
 */
export const NEW_CROP_TILES = 2400;
/**
 * The last island of the crop ladder (the Candy Castle on the candy farm) is
 * the biggest and sits at the top of the price curve, so it took hours. Its
 * land costs this share of the curve.
 */
export const CASTLE_PRICE = 0.4;
/** Shape of the par crop ladder over the farm: < 1 front-loads it. */
export const PAR_CURVE = 0.6;
/** Finishing a classic island pays this many chunks; a new island pays one, so it never pays for the next. */
export const ISLAND_BONUS_CHUNKS = 3;
export const MAX_FOX_GROUP = 8;

export const FOX_BOUNTY = 50;
export const BABY_FOX_BOUNTY = 20;
export const BURGLAR_BOUNTY = 100;
/** A helper candy-blasts a raider within this many tiles. */
export const BLAST_RANGE = 0.6;

export const GOLDEN_CHANCE = 0.05;
export const GOLDEN_MULTIPLIER = 5;

// Brambles (§6.5). Times in ticks of TICK_MS.
export const BRAMBLE_MIN_TILES = 12;
export const BRAMBLE_ARRIVAL_TICKS = [1200, 1800];   // 2–3 minutes
export const BRAMBLE_SPREAD_TICKS = 100;             // every 10 s…
export const BRAMBLE_SPREAD_CHANCE = 0.5;            // …a 50% chance…
export const BRAMBLE_SPREAD_AT = 0.6;                // …once 60% grown
export const BRAMBLE_BERRY_VALUE = 5;                // × Plow level, when ripe

export const CROP_VALUES = Object.freeze({
  SPRINKLE_TREE: 10, DONUT_BUSH: 25, CAKE_VINE: 60, LOLLIPOP_SUNFLOWER: 150, BROWNIE_TREE: 400,
  MACARON_MUSHROOM: 1e3, COOKIE_CACTUS: 2500, GUMDROP_FLOWER: 6e3, COTTON_CANDY_CLOUD: 15e3,
  JELLY_BEAN_STALK: 4e4, PRETZEL_PALM: 1e5, MARSHMALLOW_MOUND: 25e4, LICORICE_LADDER: 6e5,
  TAFFY_TULIP: 15e5, CARAMEL_CANE: 4e6, PEPPERMINT_PILLAR: 1e7, FUDGE_FERN: 25e6, SORBET_SHRUB: 6e7,
  TRUFFLE_TREE: 15e7, NOUGAT_NETTLE: 4e8, PRALINE_POPLAR: 1e9, SHERBET_SHELF: 25e8,
  MARZIPAN_MAPLE: 6e9, TOFFEE_THISTLE: 15e9, BRITTLE_BUSH: 4e10, GANACHE_GROVE: 1e11,
  // After Ganache Grove, for farms past the classic islands: Plow 101 to 149.
  GUMMY_BEAR_BUSH: 25e10, ROCK_CANDY_CRYSTAL: 6e11, ICE_CREAM_CONE_TREE: 15e11, BUBBLEGUM_BALLOON: 4e12,
  CANDY_CORN_STALK: 1e13, CUPCAKE_CLOVER: 25e12, CHOCOLATE_BAMBOO: 6e13, SWIRL_POP_PALM: 15e13,
  GUMBALL_GLOBE: 4e14, RAINBOW_CAKE_TOWER: 1e15,
});
export const CROP_ORDER = Object.freeze(Object.keys(CROP_VALUES));
/** The v1 crops (Sprinkle Tree to Ganache Grove): the classic islands' price ladder. */
export const CLASSIC_CROPS = 26;
export const cropName = (id) => id.replace(/_/g, ' ').toLowerCase();

export function isPrime(n) {
  if (n <= 1) return false;
  for (let i = 2, r = Math.sqrt(n); i <= r; i++) if (n % i === 0) return false;
  return true;
}

/** One crop per prime ≤ plowLevel, after the Sprinkle Tree (as in v1). */
export function unlockedCrops(plowLevel) {
  const out = [CROP_ORDER[0]];
  let tier = 0;
  for (let n = 2; n <= plowLevel; n++) if (isPrime(n) && CROP_ORDER[++tier]) out.push(CROP_ORDER[tier]);
  return out;
}
export const bestCrop = (plowLevel) => unlockedCrops(plowLevel).at(-1);
/** Plow level at which each crop unlocks: 1, 2, 3, 5, 7, 11 … 97. */
export const UNLOCK_PLOW = Object.freeze(CROP_ORDER.map((id) => {
  for (let p = 1; ; p++) if (bestCrop(p) === id) return p;
}));
export const harvestValue = (cropId, plowLevel, golden = false) =>
  (CROP_VALUES[cropId] ?? 10) * plowLevel * (golden ? GOLDEN_MULTIPLIER : 1);

// ---- Map -------------------------------------------------------------------

export const key = (x, y) => `${x},${y}`;
export let TOTAL_TILES = 0;
/** Tiles in the first (classic) islands: land prices climb the crop ladder over these, then stay at the top. */
export let LADDER_TILES = 0;
/** Tiles owned when the last ladder island (the castle) starts. */
export let CASTLE_TILES = 0;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Which island each land tile belongs to. */
export const ISLAND_OF = new Map();
/** Bounding box of each island, for raider entry and exit. */
export let ISLAND_BOUNDS = [];

/**
 * Use a farm layout ('candy', or 'coffee' for a few grown-ups' farms; see
 * farmgrowth.js LAYOUTS). Call it once a farmer is picked, before loading
 * their farm.
 */
export function useLayout(id) {
  setLayout(id);
  TOTAL_TILES = ISLANDS.reduce((n, isl) => n + isl.tiles.length, 0);
  LADDER_TILES = ISLANDS.slice(0, CLASSIC_ISLANDS).reduce((n, isl) => n + isl.tiles.length, 0);
  // (coffee farms have fewer, bigger islands than the ladder: no castle discount there)
  CASTLE_TILES = ISLANDS.length >= CLASSIC_ISLANDS ? LADDER_TILES - ISLANDS[CLASSIC_ISLANDS - 1].tiles.length : Infinity;
  ISLAND_OF.clear();
  ISLANDS.forEach((isl, i) => isl.tiles.forEach(([x, y]) => ISLAND_OF.set(key(x, y), i)));
  ISLAND_BOUNDS = ISLANDS.map((isl) => {
    const xs = isl.tiles.map((t) => t[0]);
    const ys = isl.tiles.map((t) => t[1]);
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  });
}
useLayout('candy');

// ---- State -----------------------------------------------------------------

let nextId = 1;
export const newId = () => `e${Date.now().toString(36)}${(nextId++).toString(36)}`;

function tileFromLand(k) {
  const [x, y] = k.split(',').map(Number);
  return { x, y, type: TILE.GRASS };
}

export function newGame() {
  const farm = newFarm();
  const tiles = {};
  for (const k of farm.land) tiles[k] = tileFromLand(k);
  return {
    gold: 0,
    plowLevel: 1,
    helperSpeedLevel: 1,
    farm,              // { land: Set<key>, bridges: Set<key> } from farmgrowth
    tiles,             // key -> tile (see TILE); crops: cropType, plantedAt, golden
    helpers: [],
    foxes: [],
    burglars: [],
    harvested: 0,
    collection: {},    // cropId -> times harvested (the Candy Collection book)
    selectedCrop: null, // null: always plant the best unlocked crop
    sound: true,
    brambleTimer: BRAMBLE_ARRIVAL_TICKS[0], // ticks until a bramble may sprout
    roundup: newRoundup(), // Fox Round-Up offers (see "Fox Round-Up" below)
    lightson: newLightsOn(), // Lights On! offers (see "Lights On!" below)
    race: newRace(), // the Farm Fair's kart race, Fair Race (see "The Farm Fair" below)
    cannons: newCannons(), // Candy Cannons, offered by the Candy Pirates (see "Candy Cannons" below)
    invaders: newInvaders(), // Gumdrop Invaders, offered by the Gumdrop UFO (see "Gumdrop Invaders" below)
    ants: newAnts(), // Sugar Ants (tower defense), offered by the Sugar Ants (see "Sugar Ants" below)
    dash: newDash(), // Dino Dash (a runner), offered by the Dino Egg (see "Dino Dash" below)
    gum: newGum(), // Gum Roll (roll up a planet), offered by the Bubblegum Blob (see "Gum Roll" below)
    bounce: newBounce(), // Jawbreaker Bounce (breakout), offered by the Jawbreaker Hail (see "Jawbreaker Bounce" below)
    blocks: newBlocks(), // Sugar Blocks (falling blocks), offered by the Sugarquake (see "Sugar Blocks" below)
    cross: newCross(), // Snail Crossing (road crossing), offered by the Giant Hungry Snail (see "Snail Crossing" below)
    soda: newSoda(), // Fizz Pop (bubble shooter), offered by the Soda Volcano (see "Fizz Pop" below)
    maze: newMaze(), // Mouse Maze (maze chase), offered by the Candy Mice (see "Mouse Maze" below)
    pipes: newPipes(), // Cocoa Pipes (pipe connecting), offered by the Sprinkle Blizzard (see "Cocoa Pipes" below)
    dragon: newDragon(), // Achoo Flight (a side-scrolling flyer), offered by the Sneezy Sugar Dragon (see "Achoo Flight" below)
    tower: newTower(), // Gumball Tower (a ladder climber), offered by the Giant Gumball (see "Gumball Tower" below)
    cloud: newCloud(), // Cloud Hop (a bouncing game), offered by the Sky Whale (see "Cloud Hop" below)
    pinball: newPinball(), // Popcorn Pinball (a pinball game), offered by the Popcorn Storm (see "Popcorn Pinball" below)
    glide: newGlide(), // Gust Glider (a flying game), offered by the Cotton Candy Tornado (see "Gust Glider" below)
    snack: newSnack(), // Snack Toss (a throwing game), offered by the Gummy Monster (see "Snack Toss" below)
    toast: newToast(), // Toasty Space (a space game), offered by the Marshmallow Meteors (see "Toasty Space" below)
    lull: newLull(), // Lullaby Hop (a timing game), offered by the Giant Jelly Bunny (see "Lullaby Hop" below)
    balloon: newBalloon(), // Balloon Pop (a balloon-popping game), offered by the Runaway Balloons (see "Balloon Pop" below)
    lander: newLander(), // Star Lander (a lander game), offered by the Shooting Star Shower (see "Star Lander" below)
    jar: newJar(), // Jelly Jar (a falling-capsule puzzle), offered by the Grape Jelly Ooze (see "Jelly Jar" below)
    lemon: newLemon(), // Monster Lemonade (a colour-mixing game), offered by the Lemonade Leak (see "Monster Lemonade" below)
    shove: newShove(), // Syrup Shove, offered by the Syrup Spill (see "Syrup Shove" below)
    surf: newSurf(), // Cream Surf, offered by the Whipped Cream Wave (see "Cream Surf" below)
    fog: newFog(), // Lighthouse Steer, offered by the Cotton Candy Fog (see "Lighthouse Steer" below)
    hive: newHive(), // Hive Herd, offered by the Gummy Bees (see "Hive Herd" below)
    rally: newRally(), // Cupcake Rally (a bat-and-ball game), offered by the Cupcake Rain (see "Cupcake Rally" below)
    donut: newDonut(), // Donut Defense (a missile-defence game), offered by the Donut Drop (see "Donut Defense" below)
    match: newMatch(), // Lolly Match (a match-three game), the storm's other choice (see "Lolly Match" below)
    song: newSong(), // Storm Song (copy the tune), offered by the Lollipop Lightning Storm (see "Storm Song" below)
    whack: newWhack(), // Piñata Bop (whack-a-mole), offered by the Runaway Piñata (see "Piñata Bop" below)
    crawl: newCrawl(), // Caterpillar Crawl (a snake game), offered by the Hungry Caterpillars (see "Caterpillar Crawl" below)
    choc: newChoc(), // Choc Drop (catch the chocolate), offered by the Chocolate Flood (see "Choc Drop" below)
    rescue: newRescue(), // Robot Rescue (card programming), offered by the Gingerbread Robot (see "Robot Rescue" below)
    strikes: newStrikes(), // helper strikes (see "Helper strikes" below)
    disasters: newDisasters(), // the Disasters menu (see disasters.js)
    pets: 0,           // baby dinos caught after a Dino Egg (they follow the farmer)
    moflins: [],       // fluffy moflins wandering the farm (see moflins.js)
    factory: newFactory(), // the Candy Factory beside the farm (see factory.js)
    disaster: null,    // the disaster happening now, if any (not saved)
    clock: 0,          // ticks the game has run (drives spreading)
    events: [],        // for the UI: sounds and effects
  };
}

export const tileCount = (s) => s.farm.land.size;
export const islandIndex = (s) => currentIsland(s.farm);
export const farmComplete = (s) => islandIndex(s) >= ISLANDS.length;
/** The island being grown, or the last one once the farm is complete. */
export const shownIsland = (s) => Math.min(islandIndex(s), ISLANDS.length - 1);
export const islandProgress = (s) => progressOf(s.farm, shownIsland(s));

export const hasCrop = (t) => t.type === TILE.PLANTED;
export const isBramble = (t) => t.type === TILE.BRAMBLE;
/** Growth 0..1 of a crop or bramble. */
export const growth = (t, now) =>
  (hasCrop(t) || isBramble(t) ? Math.min(1, Math.max(0, (now - t.plantedAt) / GROW_MS)) : 0);
export const isReady = (t, now) => hasCrop(t) && now - t.plantedAt >= GROW_MS;
export const walkable = (s, x, y) => s.farm.land.has(key(x, y)) || s.farm.bridges.has(key(x, y));
export const brambleCount = (s) => Object.values(s.tiles).filter(isBramble).length;

/** The crop that clicks and helpers plant: the picked one, or the best. */
export function activeCrop(s) {
  const unlocked = unlockedCrops(s.plowLevel);
  return s.selectedCrop && unlocked.includes(s.selectedCrop) ? s.selectedCrop : unlocked.at(-1);
}

export function pickCrop(s, id) {
  if (id !== null && !unlockedCrops(s.plowLevel).includes(id)) return s;
  return { ...s, selectedCrop: id };
}

export const toggleSound = (s) => ({ ...s, sound: !s.sound });

// ---- Costs -----------------------------------------------------------------

/**
 * The Plow: ×1.5 a level (as in v1) while that's cheap, but never more than
 * (level + PLOW_CAP_EXTRA) harvests of the best crop at this level. Without
 * the cap it ran away late on (about 1,700 harvests a level at Plow 80, and
 * 80,000 by Plow 97), far faster than income.
 */
export const PLOW_CAP_EXTRA = 2;
export const plowCost = (s) => Math.floor(Math.min(
  PLOW_BASE * Math.pow(1.5, s.plowLevel - 1),
  harvestValue(bestCrop(s.plowLevel), s.plowLevel) * (s.plowLevel + PLOW_CAP_EXTRA),
));
export const speedCost = (s) => Math.floor(SPEED_BASE * Math.pow(2, s.helperSpeedLevel - 1));
export const helperCost = (s) => Math.floor(Math.min(
  HELPER_BASE * Math.pow(HELPER_GROWTH, s.helpers.filter((h) => !h.robot).length),
  Math.max(HELPER_BASE * Math.pow(HELPER_GROWTH, HELPER_PLAIN), HELPER_LAND_SHARE * landCost(s)),
));
export const helperCap = (s) => Math.max(1, Math.floor(tileCount(s) / TILES_PER_HELPER));
/** Tiles per Grow Farm purchase: 3, rising slowly with the farm. */
export const landChunk = (s) => 3 + Math.floor(Math.min(tileCount(s), LADDER_TILES) / 100);

/**
 * Land is priced against "par": the crop and Plow level a player would
 * usually have at this farm size, with the crop ladder front-loaded (the
 * Plow climbs fast early, as in v1) and reaching the last crop near the end.
 * A chunk costs LAND_CYCLES harvests of the whole farm at par. So land stays
 * cheap early, steep later, and keeps pace with income however fast crops
 * and Plow upgrades compound.
 */
export function parValue(tiles) {
  const start = ISLANDS[0].tiles.length;
  const last = CROP_ORDER.length - 1;
  let tier;
  if (tiles <= LADDER_TILES) {
    const u = Math.max(0, (tiles - start) / (LADDER_TILES - start));
    tier = Math.min(CLASSIC_CROPS - 1, u ** PAR_CURVE * CLASSIC_CROPS);
  } else {
    // Past the classic islands, par climbs on through the newer crops.
    tier = Math.min(last, CLASSIC_CROPS - 1 + ((tiles - LADDER_TILES) / NEW_CROP_TILES) * (last - CLASSIC_CROPS + 1));
  }
  const i = Math.floor(tier), f = tier - i;
  const j = Math.min(last, i + 1);
  const geo = (a, b) => a ** (1 - f) * b ** f;
  return geo(CROP_VALUES[CROP_ORDER[i]], CROP_VALUES[CROP_ORDER[j]]) * geo(UNLOCK_PLOW[i], UNLOCK_PLOW[j]);
}
export function landCost(s) {
  const tiles = tileCount(s);
  const cost = LAND_CYCLES * Math.min(tiles, LADDER_TILES) * parValue(tiles);
  if (tiles >= LADDER_TILES && LADDER_TILES < TOTAL_TILES) return Math.floor(cost * NEW_ISLAND_PRICE);
  return Math.floor(tiles >= CASTLE_TILES ? cost * CASTLE_PRICE : cost);
}

// ---- Working a tile ----------------------------------------------------------

/**
 * What working a tile does (a player click, or a helper finishing a job).
 * Returns { tile, gold, event } where event describes it for the UI, or
 * tile === input when nothing happens.
 */
export function workTile(tile, s, now, rng) {
  const { x, y } = tile;
  // A gummy statue (from a Gummy Monster) just sits there looking proud.
  if (tile.statue) return { tile, gold: 0, event: null };
  // A disaster's mess over a tile (chocolate, goo, sticky soda, bubblegum,
  // snow): each bit of work clears some; the tile underneath is untouched.
  if (tile.mess) {
    const left = (tile.messLeft || 1) - 1;
    const t = { ...tile };
    if (left > 0) t.messLeft = left;
    else { delete t.mess; delete t.messLeft; }
    const gold = left === 0 ? messGold(tile.mess, s) : 0;
    return { tile: t, gold, event: { type: 'clean', mess: tile.mess, x, y, left, gold } };
  }
  // A Sugarquake crack: each bit of work mends it a little.
  if (tile.crack > 0) {
    const left = tile.crack - 1;
    const t = { x, y, type: TILE.GRASS };
    if (left > 0) { t.crack = left; if (tile.chest) t.chest = true; }
    const gold = left === 0 && tile.chest ? chestValue(s) : 0;
    return { tile: t, gold, event: { type: 'mend', x, y, left, chest: gold > 0, gold } };
  }
  switch (tile.type) {
    case TILE.GRASS:
      return { tile: { x, y, type: TILE.PLOWED }, gold: 0, event: { type: 'plow', x, y } };
    case TILE.PLOWED: {
      const golden = rng() < GOLDEN_CHANCE;
      const t = { x, y, type: TILE.PLANTED, cropType: activeCrop(s), plantedAt: now };
      if (golden) t.golden = true;
      return { tile: t, gold: 0, event: { type: 'plant', x, y, golden } };
    }
    case TILE.PLANTED: {
      if (!isReady(tile, now)) return { tile, gold: 0, event: null };
      // A moflin nearby makes it worth more.
      const mof = moflinNear(s.moflins, x, y);
      const gold = harvestValue(tile.cropType, s.plowLevel, tile.golden) * (mof ? MOFLIN_MULT : 1);
      return {
        tile: { x, y, type: TILE.PLOWED },
        gold,
        event: { type: 'harvest', x, y, gold, crop: tile.cropType, golden: Boolean(tile.golden), moflin: mof ? mof.color : null },
      };
    }
    case TILE.BRAMBLE: {
      // Ripping out: always allowed. A smothered crop comes back where it
      // stopped; otherwise the tile is left plowed. Ripe berries pay a little.
      const ripe = now - tile.plantedAt >= GROW_MS;
      const gold = ripe ? BRAMBLE_BERRY_VALUE * s.plowLevel : 0;
      let t = { x, y, type: TILE.PLOWED };
      if (tile.under) {
        t = { x, y, type: TILE.PLANTED, cropType: tile.under.cropType, plantedAt: now - tile.under.grown };
        if (tile.under.golden) t.golden = true;
      }
      return { tile: t, gold, event: { type: 'rip', x, y, gold } };
    }
    default:
      return { tile, gold: 0, event: null };
  }
}

/** Apply working tile k to the state (shared by clicks and helpers). */
function applyWork(s, k, now, rng, by) {
  const t = s.tiles[k];
  if (!t) return s;
  const r = workTile(t, s, now, rng);
  if (r.tile === t) return s;
  let factory = s.factory;
  if (r.event.type === 'harvest') {
    // Every few candies, one goes down the Candy Factory's chute instead of
    // straight to the shop (only while the factory can take it).
    const offer = offerHarvest(s.factory, r.event.crop, r.gold, r.event.golden);
    factory = offer.f;
    if (offer.took) {
      r.event = { ...r.event, gold: 0, factory: true, worth: r.gold };
      r.gold = 0;
    }
  }
  const next = { ...s, factory, tiles: { ...s.tiles, [k]: r.tile }, gold: s.gold + r.gold, events: [...s.events, { ...r.event, by }] };
  if (r.event.type === 'harvest') {
    next.harvested = s.harvested + 1;
    const first = !s.collection[r.event.crop];
    next.collection = { ...s.collection, [r.event.crop]: (s.collection[r.event.crop] || 0) + 1 };
    if (first) next.events.push({ type: 'collected', crop: r.event.crop });
  }
  return next;
}

export function clickTile(s, x, y, now, rng = Math.random) {
  const t = s.tiles[key(x, y)];
  // Tapping a statue makes it wobble.
  if (t?.statue) return { ...s, events: [...s.events, { type: 'boing', x, y }] };
  return applyWork(s, key(x, y), now, rng, 'player');
}

/** What a Sugarquake treasure chest holds: some of your best harvests. */
export const CHEST_HARVESTS = 6;
export const chestValue = (s) => CHEST_HARVESTS * harvestValue(activeCrop(s), s.plowLevel);
/** A tile nothing can grow on right now (a statue, a crack still to mend, or a mess). */
export const blocked = (t) => Boolean(t?.statue || t?.crack > 0 || t?.mess);
/** Clearing snow makes a snow-candy (one harvest); other messes just get cleaned up. */
export const messGold = (mess, s) => (mess === 'snow' ? harvestValue(activeCrop(s), s.plowLevel) : 0);

// ---- Shop --------------------------------------------------------------------

const bought = (s, what) => ({ ...s, events: [...s.events, { type: 'buy', what }] });

export function buyPlow(s) {
  const c = plowCost(s);
  if (s.gold < c) return s;
  const next = bought({ ...s, gold: s.gold - c, plowLevel: s.plowLevel + 1 }, 'plow');
  const fresh = bestCrop(next.plowLevel);
  if (fresh !== bestCrop(s.plowLevel)) next.events.push({ type: 'unlock', crop: fresh });
  return next;
}

export function buySpeed(s) {
  const c = speedCost(s);
  return s.gold >= c ? bought({ ...s, gold: s.gold - c, helperSpeedLevel: s.helperSpeedLevel + 1 }, 'speed') : s;
}

/** Helpers you hired (a visiting robot doesn't count). */
const hired = (s) => s.helpers.filter((h) => !h.robot).length;
export const canHire = (s) => hired(s) < helperCap(s) && s.gold >= helperCost(s);

export function buyHelper(s) {
  if (!canHire(s)) return s;
  return bought({ ...s, gold: s.gold - helperCost(s), helpers: [...s.helpers, makeHelper(0, 0)] }, 'helper');
}

export function makeHelper(x, y) {
  return { id: newId(), x, y, path: [], target: null, chase: null, workTimer: 0, dir: 1 };
}

export const canGrow = (s) => !farmComplete(s) && s.gold >= landCost(s);

/**
 * Grow Farm: add the next few tiles to the current island (laying its bridge
 * first if it's new). Finishing an island pays a bonus. Adds events:
 * { type: 'bridge', island }, { type: 'island', island, bonus }, { type: 'land', keys }.
 */
export function buyLand(s) {
  if (!canGrow(s)) return s;
  const cost = landCost(s);
  const before = islandIndex(s);
  const farm = { land: new Set(s.farm.land), bridges: new Set(s.farm.bridges) };
  const added = grow(farm, landChunk(s));
  const tiles = { ...s.tiles };
  const events = [...s.events, { type: 'buy', what: 'land' }];
  for (const a of added) {
    if (a.kind === 'land') tiles[a.key] = tileFromLand(a.key);
  }
  const bridge = added.find((a) => a.kind === 'bridge');
  if (bridge) events.push({ type: 'bridge', island: bridge.island });
  let gold = s.gold - cost;
  const next = { ...s, farm, tiles, gold, events };
  const after = islandIndex(next);
  for (let i = before; i < after; i++) {
    const bonus = (i < CLASSIC_ISLANDS ? ISLAND_BONUS_CHUNKS : 1) * cost;
    gold += bonus;
    events.push({ type: 'island', island: i, bonus });
  }
  events.push({ type: 'land', keys: added.map((a) => a.key) });
  return { ...next, gold, events };
}

// ---- Candy Blast -------------------------------------------------------------

/** Candy-blast a fox or burglar by id (player click or helper). */
export function blast(s, id, by = 'player') {
  const f = s.foxes.find((x) => x.id === id);
  if (f) {
    const bounty = f.isBaby ? BABY_FOX_BOUNTY : FOX_BOUNTY;
    return {
      ...s,
      foxes: s.foxes.filter((x) => x !== f),
      gold: s.gold + bounty,
      events: [...s.events, { type: 'blast', kind: 'fox', baby: Boolean(f.isBaby), x: f.x, y: f.y, gold: bounty, by }],
    };
  }
  const b = s.burglars.find((x) => x.id === id);
  if (b) {
    return {
      ...s,
      burglars: s.burglars.filter((x) => x !== b),
      gold: s.gold + BURGLAR_BOUNTY,
      events: [...s.events, { type: 'blast', kind: 'burglar', x: b.x, y: b.y, gold: BURGLAR_BOUNTY, by }],
    };
  }
  return s;
}
export const scareFox = (s, id) => blast(s, id);
export const catchBurglar = (s, id) => blast(s, id);

export const takeEvents = (s) => [s.events, s.events.length ? { ...s, events: [] } : s];

// ---- Pathfinding -------------------------------------------------------------

/**
 * Breadth-first search over land and bridges from (sx, sy). Visits tiles
 * nearest first and calls visit(key, x, y) on each; stop by returning true.
 * Returns the path to the stopping tile as [[x, y], …] (excluding the start),
 * or null.
 */
export function search(s, sx, sy, visit) {
  const start = key(sx, sy);
  if (!walkable(s, sx, sy)) return null;
  const prev = new Map([[start, null]]);
  const queue = [[sx, sy]];
  for (let qi = 0; qi < queue.length; qi++) {
    const [x, y] = queue[qi];
    const k = key(x, y);
    if (visit(k, x, y)) {
      const path = [];
      for (let c = k; c !== start; c = prev.get(c)) path.push(c.split(',').map(Number));
      return path.reverse();
    }
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, nk = key(nx, ny);
      if (!prev.has(nk) && walkable(s, nx, ny)) {
        prev.set(nk, k);
        queue.push([nx, ny]);
      }
    }
  }
  return null;
}

/** The walkable tile nearest a (possibly fractional) position. */
function nearestWalkable(s, x, y) {
  const rx = Math.round(x), ry = Math.round(y);
  if (walkable(s, rx, ry)) return [rx, ry];
  let best = null, bd = Infinity;
  for (const k of [...s.farm.land, ...s.farm.bridges]) {
    const [tx, ty] = k.split(',').map(Number);
    const d = (tx - x) ** 2 + (ty - y) ** 2;
    if (d < bd) { bd = d; best = [tx, ty]; }
  }
  return best;
}

/**
 * Job priority (§6.5): quake cracks, ripe crops, then brambles, then grass, then plowed
 * tiles to plant. The helper goes to the nearest tile of the most important
 * kind that exists anywhere, skipping tiles other helpers are heading for.
 */
const JOBS = [
  (t) => t.crack > 0 || Boolean(t.mess), // after a disaster, everyone rushes to clean up
  (t, now) => isReady(t, now),
  (t) => isBramble(t),
  (t) => t.type === TILE.GRASS && !t.statue,
  (t) => t.type === TILE.PLOWED,
];

/** A helper's next job: { target: key, path } or null. */
export function findJob(s, h, now, claimed) {
  const [sx, sy] = nearestWalkable(s, h.x, h.y) ?? [0, 0];
  const free = Object.values(s.tiles).filter((t) => !claimed.has(key(t.x, t.y)));
  const job = JOBS.find((want) => free.some((t) => want(t, now)));
  if (!job) return null;
  const path = search(s, sx, sy, (k) => {
    const t = s.tiles[k];
    return Boolean(t && !claimed.has(k) && job(t, now));
  });
  if (!path) return null;
  const end = path.length ? path.at(-1) : [sx, sy];
  // Start the walk from where the helper actually stands.
  return { target: key(end[0], end[1]), path: fromHere(h, [[sx, sy], ...path]) };
}

/** Path toward the walkable tile nearest a raider (it may be off the island, out at sea). */
function chasePath(s, h, r) {
  const [sx, sy] = nearestWalkable(s, h.x, h.y) ?? [0, 0];
  const goal = nearestWalkable(s, r.x, r.y);
  if (!goal) return [];
  const gk = key(goal[0], goal[1]);
  const path = search(s, sx, sy, (k) => k === gk) ?? [];
  return fromHere(h, [[sx, sy], ...path]);
}

/**
 * A new route starts at the tile the helper is nearest. If it's already part
 * way to the route's next tile, skip that first tile rather than turning
 * back to it (otherwise re-routing every second makes a helper between two
 * tiles bounce back and forth instead of arriving).
 */
function fromHere(h, path) {
  if (path.length < 2) return path;
  const [[ax, ay], [bx, by]] = path;
  const along = Math.hypot(bx - h.x, by - h.y) < Math.hypot(bx - ax, by - ay);
  return along ? path.slice(1) : path;
}

// ---- Simulation tick (every 100 ms while the game is visible) ---------------------

export const threatLevel = (s) => 1 + Math.floor(tileCount(s) / 40);
export const foxChance = (s) => 0.005 + threatLevel(s) * 5e-4;
export const burglarChance = (s) => 0.0016 + threatLevel(s) * 2e-4;
/**
 * How fast helpers go compared with v1 (1 = v1). Slowed by 30% so they don't
 * outpace the player: they walk, chase and work at 70% of v1's speed. The
 * Speed upgrade still multiplies on top.
 */
export const HELPER_PACE = 0.7;
export const workTicks = (speedLevel) => Math.max(7, Math.round(20 / speedLevel / HELPER_PACE));
export const helperStep = (s) => 0.1 * s.helperSpeedLevel * HELPER_PACE;

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const xy = (t) => [t.x, t.y];

function foxGroupSize(s, family) {
  const tl = threatLevel(s);
  let n = family ? 6 : 1;
  if (tl > 5) n += (tl - 5) * (family ? 3 : 1);
  return Math.min(MAX_FOX_GROUP, n);
}

/** Crop tiles on island i. */
const cropsOn = (tiles, i) => Object.values(tiles).filter((t) => hasCrop(t) && ISLAND_OF.get(key(t.x, t.y)) === i);

function spawnRaiders(s, tiles, rng, events) {
  const foxes = s.foxes.map((f) => ({ ...f }));
  const burglars = s.burglars.map((b) => ({ ...b }));
  const crops = Object.values(tiles).filter(hasCrop);

  if (foxes.length === 0 && rng() < foxChance(s)) {
    const family = rng() < 0.2;
    const n = foxGroupSize(s, family);
    if (crops.length) {
      const island = ISLAND_OF.get(key(...xy(pick(crops, rng))));
      const b = ISLAND_BOUNDS[island];
      for (let i = 0; i < n; i++) {
        foxes.push({
          id: newId(), island,
          x: b.minX - 1 - i * 0.8,
          y: b.minY + Math.floor(rng() * (b.maxY - b.minY + 1)),
          exitX: b.minX - 2,
          targetX: null, targetY: null,
          eaten: 0, isLeaving: false,
          speed: 0.15 + rng() * 0.05,
          isBaby: family && i > 0,
        });
      }
      events.push({ type: 'arrive', kind: 'fox', count: n });
    }
  }
  if (burglars.length === 0 && rng() < burglarChance(s) && crops.length) {
    const island = ISLAND_OF.get(key(...xy(pick(crops, rng))));
    const b = ISLAND_BOUNDS[island];
    burglars.push({
      id: newId(), island,
      x: b.maxX + 1,
      y: b.minY + Math.floor(rng() * (b.maxY - b.minY + 1)),
      exitX: b.maxX + 2,
      targetX: null, targetY: null,
      cropsTrampled: 0, isLeaving: false,
      speed: 0.1,
    });
    events.push({ type: 'arrive', kind: 'burglar', count: 1 });
  }
  return { foxes, burglars };
}

/** Move one raider; returns { keep, tiles }. Raiders eat crops on their own island. */
function moveRaider(r, tiles, limit, countKey, dir, rng) {
  if (r.isLeaving) {
    r.x += dir * r.speed;
    return { keep: dir < 0 ? r.x > r.exitX : r.x < r.exitX, tiles };
  }
  if (r.targetX === null) {
    const crops = cropsOn(tiles, r.island);
    if (crops.length) {
      const t = pick(crops, rng);
      r.targetX = t.x;
      r.targetY = t.y;
    } else {
      r.isLeaving = true;
    }
  }
  if (r.targetX !== null) {
    const dx = r.targetX - r.x, dy = r.targetY - r.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.1) {
      const k = key(r.targetX, r.targetY);
      const t = tiles[k];
      if (t && hasCrop(t)) {
        // A disaster's mess on the tile stays put (a fox doesn't tidy up).
        const mess = t.mess ? { mess: t.mess, messLeft: t.messLeft } : {};
        tiles = { ...tiles, [k]: { x: t.x, y: t.y, type: TILE.PLOWED, ...mess } };
        r[countKey] += 1;
      }
      r.targetX = null;
      r.targetY = null;
      if (r[countKey] >= limit) r.isLeaving = true;
    } else {
      r.x += (dx / d) * r.speed;
      r.y += (dy / d) * r.speed;
      r.dir = dx < 0 ? -1 : 1;
    }
  }
  return { keep: true, tiles };
}

/** Walk along h.path by up to `step` tiles. */
function walk(h, step) {
  while (step > 0 && h.path.length) {
    const [wx, wy] = h.path[0];
    const dx = wx - h.x, dy = wy - h.y;
    const d = Math.hypot(dx, dy);
    if (Math.abs(dx) > 1e-6) h.dir = dx < 0 ? -1 : 1;
    if (d <= step) {
      h.x = wx; h.y = wy;
      step -= d;
      h.path = h.path.slice(1);
    } else {
      h.x += (dx / d) * step;
      h.y += (dy / d) * step;
      step = 0;
    }
  }
}

// ---- Brambles ------------------------------------------------------------------

/** Land tiles at an island's edge (a side open to the sea). */
const isEdge = (s, t) => DIRS.some(([dx, dy]) => !s.farm.land.has(key(t.x + dx, t.y + dy)));

/** Smother whatever is on tile t with a fresh bramble. */
function overgrow(t, now) {
  const b = { x: t.x, y: t.y, type: TILE.BRAMBLE, plantedAt: now, under: null };
  if (hasCrop(t)) {
    b.under = { cropType: t.cropType, grown: Math.min(GROW_MS, Math.max(0, now - t.plantedAt)), golden: Boolean(t.golden) };
  }
  return b;
}

function brambles(s, tiles, now, rng, events) {
  let timer = s.brambleTimer;
  const all = Object.values(tiles);
  const patch = all.filter(isBramble);

  // Arrival: a new one only when there are none, on a big enough farm.
  if (patch.length === 0 && tileCount(s) >= BRAMBLE_MIN_TILES) {
    timer -= 1;
    if (timer <= 0) {
      const spots = all.filter((t) => (t.type === TILE.GRASS || t.type === TILE.PLOWED) && !blocked(t) && isEdge(s, t));
      if (spots.length) {
        const t = pick(spots, rng);
        tiles = { ...tiles, [key(t.x, t.y)]: overgrow(t, now) };
        events.push({ type: 'sprout', x: t.x, y: t.y });
      }
      const [lo, hi] = BRAMBLE_ARRIVAL_TICKS;
      timer = lo + Math.floor(rng() * (hi - lo + 1));
    }
  }

  // Spreading, every BRAMBLE_SPREAD_TICKS.
  if (patch.length && (s.clock + 1) % BRAMBLE_SPREAD_TICKS === 0) {
    for (const b of patch) {
      if (growth(b, now) < BRAMBLE_SPREAD_AT || rng() >= BRAMBLE_SPREAD_CHANCE) continue;
      const near = DIRS.map(([dx, dy]) => tiles[key(b.x + dx, b.y + dy)]).filter((t) => t && !isBramble(t) && !blocked(t));
      if (!near.length) continue;
      const t = pick(near, rng);
      tiles = { ...tiles, [key(t.x, t.y)]: overgrow(t, now) };
    }
  }
  return { tiles, timer };
}

// ---- Bedtime ---------------------------------------------------------------------
// Helpers sleep from 8 in the evening until 6 in the morning, by the player's
// own clock: they nap where they stand (no farm work, no chasing raiders, no
// wages and no strikes), and get back to work in the morning. The farmer's
// own taps still work.

export const SLEEP_FROM = 20; // hour (local)
export const WAKE_AT = 6;     // hour (local)
export function helpersAsleep(now) {
  const h = new Date(now).getHours();
  return h >= SLEEP_FROM || h < WAKE_AT;
}

// ---- Tick ------------------------------------------------------------------------

export function tick(s, now, rng = Math.random) {
  const events = [...s.events];
  let tiles = s.tiles;
  let gold = s.gold;
  let harvested = s.harvested;
  let collection = s.collection;
  let factory = s.factory;

  const br = brambles(s, tiles, now, rng, events);
  tiles = br.tiles;

  const spawned = spawnRaiders(s, tiles, rng, events);
  let foxes = spawned.foxes;
  const roundup = countSwarm(s, spawned, now, rng, events);
  let burglars = spawned.burglars;
  const lightson = countBurglar(s, spawned, now, rng, events, roundup);
  const race = fairTick({ ...s, roundup, lightson }, now, events);
  const raiders = () => [...foxes, ...burglars];
  const blasted = new Set();
  const asleep = helpersAsleep(now);
  if (s.helpers.length && asleep !== Boolean(s.asleep)) events.push({ type: asleep ? 'helpersSleep' : 'helpersWake' });

  // A Gingerbread Robot helps for a day, then clanks off home.
  const robotsGone = s.helpers.filter((h) => h.robot && h.until <= now);
  for (const r of robotsGone) events.push({ type: 'robotBye', x: r.x, y: r.y });
  const helpersNow = robotsGone.length ? s.helpers.filter((h) => !robotsGone.includes(h)) : s.helpers;

  // Helpers.
  const claimed = new Set(helpersNow.map((h) => h.target).filter(Boolean));
  const helpers = [];
  for (const h0 of helpersNow) {
    const h = { ...h0 };
    if (h.striking) {
      // On strike: tools down, picket sign up, standing still.
      if (h.target) { claimed.delete(h.target); h.target = null; }
      h.workTimer = 0; h.path = []; h.chase = null;
      helpers.push(h);
      continue;
    }
    if (asleep && !h.robot) {
      // Bedtime: a nap right where they are (robots don't need sleep).
      if (h.target) { claimed.delete(h.target); h.target = null; }
      h.workTimer = 0; h.path = []; h.chase = null; h.asleep = true;
      helpers.push(h);
      continue;
    }
    delete h.asleep;
    if (h.workTimer > 0) {
      // Midway through a job: finish it first.
      h.workTimer -= 1;
      if (h.workTimer === 0) {
        const cur = { ...s, tiles, gold, harvested, collection, factory, events: [] };
        const done = applyWork(cur, h.target, now, rng, 'helper');
        tiles = done.tiles;
        gold = done.gold;
        harvested = done.harvested;
        collection = done.collection;
        factory = done.factory;
        events.push(...done.events);
        claimed.delete(h.target);
        h.target = null;
      }
      helpers.push(h);
      continue;
    }

    // Raiders about? Drop the farm job and go candy-blast the nearest.
    const live = raiders().filter((r) => !blasted.has(r.id));
    if (live.length) {
      const r = live.reduce((a, b) => (Math.hypot(a.x - h.x, a.y - h.y) <= Math.hypot(b.x - h.x, b.y - h.y) ? a : b));
      if (h.target) { claimed.delete(h.target); h.target = null; }
      if (h.chase !== r.id || s.clock % 10 === 0) {
        h.chase = r.id;
        h.path = chasePath({ ...s, tiles }, h, r);
      }
      walk(h, helperStep(s) * paceOf(h));
      if (Math.hypot(r.x - h.x, r.y - h.y) <= BLAST_RANGE) {
        blasted.add(r.id);
        const bounty = r.isBaby ? BABY_FOX_BOUNTY : r.cropsTrampled !== undefined ? BURGLAR_BOUNTY : FOX_BOUNTY;
        gold += bounty;
        const kind = r.cropsTrampled !== undefined ? 'burglar' : 'fox';
        events.push({ type: 'blast', kind, baby: Boolean(r.isBaby), x: r.x, y: r.y, gold: bounty, by: 'helper', hx: h.x, hy: h.y });
        h.chase = null;
        h.path = [];
      }
      helpers.push(h);
      continue;
    }
    h.chase = null;

    if (!h.target) {
      const job = findJob({ ...s, tiles }, h, now, claimed);
      if (job) {
        h.target = job.target;
        h.path = job.path;
        claimed.add(job.target);
      }
    }
    if (h.target) {
      walk(h, helperStep(s) * paceOf(h));
      if (!h.path.length) h.workTimer = Math.max(1, Math.round(workTicks(s.helperSpeedLevel) / paceOf(h)));
    }
    helpers.push(h);
  }
  foxes = foxes.filter((f) => !blasted.has(f.id));
  burglars = burglars.filter((b) => !blasted.has(b.id));

  const foxesOut = [];
  for (const f of foxes) {
    const r = moveRaider(f, tiles, f.isBaby ? 1 : 2, 'eaten', -1, rng);
    tiles = r.tiles;
    if (r.keep) foxesOut.push(f);
  }
  const burglarsOut = [];
  for (const b of burglars) {
    const r = moveRaider(b, tiles, 5, 'cropsTrampled', 1, rng);
    tiles = r.tiles;
    if (r.keep) burglarsOut.push(b);
  }

  // Nobody's paid (or goes on strike) while they sleep.
  const st = asleep ? { strikes: s.strikes, helpers, gold } : strikeTick(s, helpers, gold, rng, events);

  // The Candy Factory runs.
  const fac = factoryTick(factory, TICK_MS / 1000, events);

  // Moflins shuffle about (and new ones turn up as islands are reached).
  const mf = moveMoflins(s.moflins, s.farm.land, islandIndex(s), s.clock, now, rng);
  if (mf.arrived.length) events.push({ type: 'moflin', colors: mf.arrived });

  return disasterTick({
    ...s, tiles, gold: st.gold + fac.gold, harvested, collection, helpers: st.helpers, factory: fac.f, moflins: mf.moflins,
    foxes: foxesOut, burglars: burglarsOut,
    brambleTimer: br.timer, clock: s.clock + 1, events, roundup, lightson, race, strikes: st.strikes, asleep,
  }, now, rng);
}

// ---- Helper strikes (the Big Table) ----------------------------------------------
// Only on farms where strikes are switched on (the page turns them on for every farm).
// With STRIKE_CREW or more helpers, every so often a crew of them goes on
// strike: they stop working until the player sits down at the Big Table
// (strike-lab) with them. The deal sets each one's pace (how hard they work),
// wage (paid every payday), and maybe a fancy hat or a Foreman's star.
// Things the farm asked for: a no-strike promise puts the next strike off by
// NO_STRIKE_TICKS, Festival Saturdays and singing make them work a bit harder
// (singers get music notes). A Snack Shack, or a silly thing they talked you
// into (a gold tractor...), stands on a tile like a statue. With no deal some
// quit; if the candle burns out, the whole crew leaves.
//
// The Big Table counts in its own gold (INCOME 100 for a crew of 4). On the
// farm one Big Table gold is WAGE_UNIT harvests of your current crop, so
// wages grow with the farm.

export const STRIKE_CREW = 4;
const MIN = 600; // ticks in a minute of play
export const FIRST_STRIKE_TICKS = 5 * MIN;
export const STRIKE_EVERY_TICKS = [6 * MIN, 10 * MIN];
export const PAYDAY_TICKS = MIN;
export const WAGE_UNIT = 0.2;
/** A promise of no strikes for 10 paydays. */
export const NO_STRIKE_TICKS = 10 * PAYDAY_TICKS;

/** Things a Big Table deal can leave standing on the farm: the Snack Shack and the silly demands. */
export const PROP_IDS = ['shack', ...Object.keys(WILDS)];
/** The farm has this one already. */
export const hasProp = (s, prop) => Object.values(s.tiles).some((t) => t.prop === prop);
/** Silly things the farm has already (the crew demands something else). */
export const ownedWilds = (s) => Object.values(s.tiles).map((t) => t.prop).filter((p) => p && p !== 'shack');

/**
 * Put a prop on the farm, statue-style: on a free tile near the start,
 * grass first, then plowed, then over a crop. Returns the new tiles.
 */
function placeProp(tiles, prop, text) {
  const [cx, cy] = ISLANDS[0].tiles.reduce(([a, b], [x, y], _, l) => [a + x / l.length, b + y / l.length], [0, 0]);
  const rank = (t) => (t.type === TILE.GRASS ? 0 : t.type === TILE.PLOWED ? 1 : 2);
  const spot = Object.values(tiles).filter((t) => !blocked(t) && !isBramble(t))
    .sort((a, b) => rank(a) - rank(b) || Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy) || a.x - b.x || a.y - b.y)[0];
  if (!spot) return tiles;
  const t = { x: spot.x, y: spot.y, type: TILE.GRASS, statue: true, prop };
  if (text) t.text = text;
  return { ...tiles, [key(spot.x, spot.y)]: t };
}
/** A helper's name for a sign: letters only, short. */
const signName = (v) => String(v ?? '').replace(/[^A-Za-z]/g, '').slice(0, 12);

/**
 * on: strikes happen on this farm. byDefault: they're part of the farm from
 * the start (farms begun from 0.13.0 on); older farms only have them for
 * the named farmer (see strikefarm.js).
 */
export function newStrikes(on = false, byDefault = false) {
  return { on, byDefault, wait: FIRST_STRIKE_TICKS, payIn: PAYDAY_TICKS, crew: null };
}

/** Skipping the Big Table: everyone back to work at normal speed, with this raise. */
export const SKIP_RAISE = 4;
export function skipStrike(s, rng = Math.random) {
  const n = s.strikes?.crew?.length ?? 0;
  if (!n) return s;
  return settleStrike(s, {
    kind: 'deal', skipped: true,
    offer: { raise: SKIP_RAISE, breaks: 0, hats: false, foreman: null, bonus: 0 },
    crew: Array.from({ length: n }, () => ({ speed: 1, stays: true, mood: 'okay' })),
  }, rng);
}

const paceOf = (h) => (h.pace > 0 ? h.pace : 1);
/** Gold for one Big Table gold, on this farm now. */
export const wageUnit = (s) => harvestValue(activeCrop(s), s.plowLevel) * WAGE_UNIT;
/** Wages the farm pays each payday (Big Table gold, before wageUnit). */
export const wageBill = (helpers) => helpers.reduce((a, h) => a + (h.striking ? 0 : h.wage || 0), 0);
export const striking = (s) => s.helpers.filter((h) => h.striking);

function strikeTick(s, helpers0, gold, rng, events) {
  const st = s.strikes ?? newStrikes();
  if (!st.on) return { strikes: st, helpers: helpers0, gold };
  let helpers = helpers0;
  const strikes = { ...st, payIn: st.payIn - 1 };
  // Payday.
  if (strikes.payIn <= 0) {
    strikes.payIn = PAYDAY_TICKS;
    const bill = wageBill(helpers) * wageUnit(s);
    if (bill > 0) {
      const paid = Math.min(gold, Math.round(bill));
      gold -= paid;
      events.push({ type: 'payday', gold: paid });
    }
  }
  // The next strike (one crew at a time).
  if (!strikes.crew && helpers.filter((h) => !h.robot).length >= STRIKE_CREW) {
    strikes.wait -= 1;
    if (strikes.wait <= 0) {
      // Helpers without a deal yet (or with the oldest one) go first.
      const order = helpers.map((h, i) => [i, (h.robot ? 1e9 : 0) + (h.dealAt ?? -1) + rng() * 0.5]).sort((a, b) => a[1] - b[1]);
      const pick = new Set(order.slice(0, STRIKE_CREW).map(([i]) => i));
      helpers = helpers.map((h, i) => (pick.has(i) ? { ...h, striking: true, target: null, path: [], workTimer: 0, chase: null } : h));
      strikes.crew = helpers.filter((_, i) => pick.has(i)).map((h) => h.id);
      events.push({ type: 'strike', ids: strikes.crew });
    }
  }
  return { strikes, helpers, gold };
}

const clampNum = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);

/**
 * Back from the Big Table. result: { kind: 'deal'|'noDeal'|'walkout',
 * crew: [{ speed, stays, mood }] (one per seat, in strikes.crew order),
 * offer: { raise, breaks, hats, foreman (seat or null), bonus, shack,
 * noStrike, festival, sing, wild (a WILDS id or null) }, repName (for a
 * renamed-farm sign) }.
 * Adds { type: 'strikeOver', kind, quit, cost, moods, skipped, raise, props, noStrike }.
 */
/** How tough the Big Table is: a bigger farm (more land) means a tougher crew (2 to 5). */
export const STRIKE_LEVEL_TILES = [80, 250, 600];
export function strikeLevel(s) {
  const owned = Object.keys(s.tiles ?? {}).length;
  return 2 + STRIKE_LEVEL_TILES.filter((n) => owned >= n).length;
}

export function settleStrike(s, result, rng = Math.random) {
  const st = s.strikes;
  if (!st?.crew || !result) return s;
  const kind = ['deal', 'noDeal', 'walkout'].includes(result.kind) ? result.kind : 'noDeal';
  const o = result.offer ?? {};
  const offer = {
    raise: clampNum(o.raise, 0, 10, 0), breaks: clampNum(o.breaks, 0, 2, 0), hats: Boolean(o.hats),
    foreman: Number.isInteger(o.foreman) && o.foreman >= 0 && o.foreman < st.crew.length ? o.foreman : null,
    bonus: clampNum(o.bonus, 0, 100, 0),
    shack: o.shack === true && !hasProp(s, 'shack'),
    noStrike: o.noStrike === true, festival: o.festival === true, sing: o.sing === true,
    wild: typeof o.wild === 'string' && Object.hasOwn(WILDS, o.wild) ? o.wild : null,
  };
  const deal = kind === 'deal';
  // Asks the crew agreed to: a bit more work (worth this much of INCOME).
  const extra = deal ? 1 + ((offer.festival ? ASKS.festival.gain : 0) + (offer.sing ? ASKS.sing.gain : 0)) / INCOME : 1;
  const seats = Array.isArray(result.crew) ? result.crew : [];
  // Breaks cost less work in some weeks (a rainy week): the Big Table says how much.
  const breakLoss = clampNum(result.breakLoss, 0, BREAK_LOSS, BREAK_LOSS);
  const unit = wageUnit(s);
  let quit = 0;
  const moods = [];
  const helpers = [];
  for (const h of s.helpers) {
    const seat = st.crew.indexOf(h.id);
    if (seat < 0) { helpers.push(h); continue; }
    const c = seats[seat] ?? {};
    const stays = kind !== 'walkout' && c.stays !== false;
    if (!stays) { quit++; continue; }
    const speed = clampNum(c.speed, 0.4, 1.6, 1);
    moods.push(String(c.mood ?? 'okay'));
    const nh = {
      ...h,
      striking: false,
      pace: deal ? speed * (1 - breakLoss * offer.breaks) * extra : speed,
      wage: deal ? offer.raise + (offer.foreman === seat ? FOREMAN_PAY : 0) : 0,
      hat: h.hat || (kind === 'deal' && offer.hats),
      boss: kind === 'deal' && offer.foreman === seat,
      mood: String(c.mood ?? 'okay'),
      dealAt: s.clock,
    };
    // Singing comes with the deal: a new deal without it, and they stop.
    if (deal && offer.sing) nh.sing = true;
    else delete nh.sing;
    helpers.push(nh);
  }
  const once = deal ? (offer.hats ? HAT_COST : 0) + (offer.shack ? SHACK_COST : 0) + (offer.wild ? WILDS[offer.wild].cost : 0) + offer.bonus * st.crew.length : 0;
  const cost = Math.round(once * unit);
  // The Snack Shack and any silly thing go up on the farm.
  let tiles = s.tiles;
  const props = [];
  const put = (prop, text) => {
    const next = placeProp(tiles, prop, text);
    if (next !== tiles) { tiles = next; props.push(prop); } // (no free tile: nowhere to put it)
  };
  if (deal && offer.shack) put('shack');
  if (deal && offer.wild && !hasProp(s, offer.wild)) put(offer.wild, offer.wild === 'rename' ? signName(result.repName) || 'Helper' : null);
  const [lo, hi] = STRIKE_EVERY_TICKS;
  const calm = deal && offer.noStrike ? NO_STRIKE_TICKS : 0;
  return {
    ...s,
    tiles,
    helpers,
    gold: Math.max(0, s.gold - cost),
    strikes: { ...st, crew: null, wait: calm + Math.round(lo + (hi - lo) * rng()) },
    events: [...s.events, { type: 'strikeOver', kind, quit, cost, moods, skipped: result.skipped === true, raise: offer.raise, props, noStrike: calm > 0 }],
  };
}

// ---- Fox Round-Up --------------------------------------------------------------
// Once a farm has reached its second island, every 2nd or 3rd fox group to
// arrive comes with an offer to play the Fox Round-Up (fox-lab) for bonus
// gold, with at least ROUNDUP_REST_MS between Round-Ups. Saying no (or not
// answering) leaves that group to the helpers as usual.

export const ROUNDUP_EVERY = [2, 3];
export const ROUNDUP_REST_MS = 3 * 60 * 1000;
/** Reward: this many harvests of your current crop per fox found... */
export const ROUNDUP_PER_FOX = 12;
/** ...plus this many per % of crops saved. */
export const ROUNDUP_PER_SAVED = 0.3;
/** Foxes in a farm's first Round-Up (later ones have the full 9). */
export const FIRST_ROUNDUP_FOXES = 6;

export function newRoundup() {
  return { groups: 0, every: ROUNDUP_EVERY[0], restUntil: 0, played: 0, offer: null };
}

/** Round-Ups start once the farm has reached its second island. */
export const roundupUnlocked = (s) => s.farm.bridges.size > 0;

function countSwarm(s, spawned, now, rng, events) {
  const r = s.roundup ?? newRoundup();
  const arrived = spawned.foxes.filter((f) => !s.foxes.some((o) => o.id === f.id));
  if (!arrived.length || !roundupUnlocked(s)) return r;
  const groups = r.groups + 1;
  if (r.offer || groups < r.every || now < r.restUntil) return { ...r, groups };
  const island = arrived[0].island;
  events.push({ type: 'roundup', island, count: arrived.length });
  return {
    ...r,
    groups: 0,
    every: ROUNDUP_EVERY[rng() < 0.5 ? 0 : 1],
    restUntil: r.restUntil,
    offer: { at: now, island, foxIds: arrived.map((f) => f.id) },
  };
}

/** Yes, round them up: that group leaves the farm for the Round-Up. */
export function acceptRoundup(s, now) {
  const offer = s.roundup?.offer;
  if (!offer) return s;
  const ids = new Set(offer.foxIds);
  return {
    ...s,
    foxes: s.foxes.filter((f) => !ids.has(f.id)),
    roundup: { ...s.roundup, offer: null, playing: { island: offer.island, at: now }, restUntil: now + ROUNDUP_REST_MS },
  };
}

/** Not now: the helpers deal with that group, and the next offer waits. */
export function declineRoundup(s, now) {
  if (!s.roundup?.offer) return s;
  return { ...s, roundup: { ...s.roundup, offer: null, restUntil: now + ROUNDUP_REST_MS } };
}

/** How many foxes this farm's next Round-Up has (null: the usual number). */
export const roundupFoxes = (s) => ((s.roundup?.played ?? 0) === 0 ? FIRST_ROUNDUP_FOXES : null);

/** Gold for a Round-Up: scales with the farm (your current crop and Plow). */
export function roundupReward(s, { caught = 0, saved = 0 } = {}) {
  const per = harvestValue(activeCrop(s), s.plowLevel);
  const n = Math.max(0, caught) * ROUNDUP_PER_FOX + Math.max(0, Math.min(100, saved)) * ROUNDUP_PER_SAVED;
  return Math.round(per * n);
}

/** Back from the Round-Up: pay the reward; the rest starts now. */
export function finishRoundup(s, result, now) {
  const gold = roundupReward(s, result);
  return {
    ...s,
    gold: s.gold + gold,
    roundup: { ...s.roundup, offer: null, playing: null, played: (s.roundup?.played ?? 0) + 1, restUntil: now + ROUNDUP_REST_MS },
    events: [...s.events, { type: 'roundupReward', gold, caught: result?.caught ?? 0, total: result?.total ?? 0, saved: result?.saved ?? 0 }],
  };
}

// ---- Lights On! ------------------------------------------------------------------
// The burglars' bonus game (lights-on.html), offered like the Fox Round-Up:
// once a farm has reached its second island, every 2nd or 3rd burglar to
// sneak in asks "Catch him?", with at least LIGHTSON_REST_MS between nights,
// and never while a Round-Up offer is waiting. Saying no leaves that burglar
// to the helpers as usual.

export const LIGHTSON_EVERY = [2, 3];
export const LIGHTSON_REST_MS = 3 * 60 * 1000;
/** Reward: this many harvests of your current crop per sack of candy got back. */
export const LIGHTSON_PER_SACK = 15;
/** Sacks (burglars) in a farm's first Lights On! (later ones have the full 4). */
export const FIRST_LIGHTSON_SACKS = 3;

export function newLightsOn() {
  return { burglars: 0, every: LIGHTSON_EVERY[0], restUntil: 0, played: 0, cleared: false, offer: null };
}

/** Which Lights On! level a farm plays: the big farm (2) once a night ended with every sack back. */
export const lightsOnLevel = (s) => (s.lightson?.cleared ? 2 : 1);

/** Lights On! starts once the farm has reached its second island (like Round-Ups). */
export const lightsOnUnlocked = (s) => roundupUnlocked(s);

function countBurglar(s, spawned, now, rng, events, roundup) {
  const r = s.lightson ?? newLightsOn();
  const arrived = spawned.burglars.filter((b) => !s.burglars.some((o) => o.id === b.id));
  if (!arrived.length || !lightsOnUnlocked(s)) return r;
  const n = r.burglars + 1;
  if (r.offer || roundup?.offer || n < r.every || now < r.restUntil) return { ...r, burglars: n };
  const island = arrived[0].island;
  events.push({ type: 'lightson', island });
  return {
    ...r,
    burglars: 0,
    every: LIGHTSON_EVERY[rng() < 0.5 ? 0 : 1],
    offer: { at: now, island, burglarIds: arrived.map((b) => b.id) },
  };
}

/** Yes, catch him: that burglar leaves the farm for Lights On!. */
export function acceptLightsOn(s, now) {
  const offer = s.lightson?.offer;
  if (!offer) return s;
  const ids = new Set(offer.burglarIds);
  return {
    ...s,
    burglars: s.burglars.filter((b) => !ids.has(b.id)),
    lightson: { ...s.lightson, offer: null, playing: { island: offer.island, at: now }, restUntil: now + LIGHTSON_REST_MS },
  };
}

/** Not now: the helpers deal with him, and the next offer waits. */
export function declineLightsOn(s, now) {
  if (!s.lightson?.offer) return s;
  return { ...s, lightson: { ...s.lightson, offer: null, restUntil: now + LIGHTSON_REST_MS } };
}

/** How many sacks this farm's next Lights On! has (null: the usual number). */
export const lightsOnSacks = (s) => ((s.lightson?.played ?? 0) === 0 ? FIRST_LIGHTSON_SACKS : null);

/** Gold for a night of Lights On!: scales with the farm (your current crop and Plow). */
export function lightsOnReward(s, { caught = 0 } = {}) {
  const per = harvestValue(activeCrop(s), s.plowLevel);
  return Math.round(per * Math.max(0, Math.min(6, caught)) * LIGHTSON_PER_SACK);
}

/** Back from Lights On!: pay the reward; the rest starts now. */
export function finishLightsOn(s, result, now) {
  const gold = lightsOnReward(s, result);
  return {
    ...s,
    gold: s.gold + gold,
    lightson: {
      ...(s.lightson ?? newLightsOn()), offer: null, playing: null, played: (s.lightson?.played ?? 0) + 1, restUntil: now + LIGHTSON_REST_MS,
      cleared: Boolean(s.lightson?.cleared) || ((result?.total ?? 0) > 0 && (result?.caught ?? 0) >= result.total),
    },
    events: [...s.events, { type: 'lightsonReward', gold, caught: result?.caught ?? 0, total: result?.total ?? 0 }],
  };
}

// ---- Candy Cannons ------------------------------------------------------------------
// When the Candy Pirates disaster starts, a card offers Candy Cannons
// (cannon-lab.html, in a frame over the farm, which waits): fire back at
// their galleon from the island. Yes sends the pirates off the farm; Not now
// leaves the disaster to play out as usual. Winning pays gold by stars and
// opens the next of its levels for this farm; losing costs nothing.

/** How many levels Candy Cannons has (js/cannonlab/round.js LEVELS). */
export const CANNONS_LEVELS = 50;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const CANNONS_PER_STAR = 15;

export function newCannons() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first one it hasn't beaten yet (the last, once all are). */
export const cannonsLevel = (s) => Math.max(0, Math.min(CANNONS_LEVELS - 1, s.cannons?.level ?? 0));

/** Yes, fire the cannons: the pirates leave the farm for the sea battle. */
export function acceptCannons(s, now) {
  const offer = s.cannons?.offer;
  if (!offer) return s;
  const s2 = shooPirates(s);
  return { ...s2, cannons: { ...s2.cannons, offer: null, playing: { island: offer.island, at: now } } };
}

/** Not now: the pirates stay, and it's tap-the-ship as usual. */
export function declineCannons(s) {
  if (!s.cannons?.offer) return s;
  return { ...s, cannons: { ...s.cannons, offer: null } };
}

/** Gold for a Candy Cannons win: scales with the farm (your current crop and Plow). */
export function cannonsReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * CANNONS_PER_STAR * n);
}

/**
 * Back from Candy Cannons. result: { won, why, stars, level }. A win pays,
 * counts as beating the pirates, and opens the next level.
 */
export function finishCannons(s, result, now) {
  const c = s.cannons ?? newCannons();
  const won = result?.won === true;
  const gold = cannonsReward(s, result ?? {});
  const level = cannonsLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(CANNONS_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, pirates: (s.disasters.beaten.pirates || 0) + 1 } : s.disasters.beaten;
  void now;
  return {
    ...s,
    gold: s.gold + gold,
    cannons: { ...c, offer: null, playing: null, played: (c.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'cannonsReward', gold, won, why: result?.why ?? null, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Gumdrop Invaders ---------------------------------------------------------------
// When the Gumdrop UFO disaster starts, a card offers Gumdrop Invaders
// (invaders-lab.html, in a frame over the farm, which waits): pop its whole
// fleet from the field. Yes sends the UFO off the farm (dropping any crops it
// took); Not now leaves the disaster to play out as usual. Winning pays gold
// by stars and opens the next of its levels for this farm; losing costs nothing.

/** How many levels Gumdrop Invaders has (js/invaderslab/round.js LEVELS). */
export const INVADERS_LEVELS = 30;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const INVADERS_PER_STAR = 15;

export function newInvaders() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first one it hasn't beaten yet (the last, once all are). */
export const invadersLevel = (s) => Math.max(0, Math.min(INVADERS_LEVELS - 1, s.invaders?.level ?? 0));

/** Yes, pop the fleet: the UFO leaves the farm for the battle in the sky. */
export function acceptInvaders(s, now) {
  const offer = s.invaders?.offer;
  if (!offer) return s;
  const s2 = shooUfo(s, now);
  return { ...s2, invaders: { ...s2.invaders, offer: null, playing: { island: offer.island, at: now } } };
}

/** Not now: the UFO stays, and it's tap-the-UFO as usual. */
export function declineInvaders(s) {
  if (!s.invaders?.offer) return s;
  return { ...s, invaders: { ...s.invaders, offer: null } };
}

/** Gold for a Gumdrop Invaders win: scales with the farm (your current crop and Plow). */
export function invadersReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * INVADERS_PER_STAR * n);
}

/**
 * Back from Gumdrop Invaders. result: { won, why, stars, score, level }. A
 * win pays, counts as beating the UFO, and opens the next level.
 */
export function finishInvaders(s, result) {
  const v = s.invaders ?? newInvaders();
  const won = result?.won === true;
  const gold = invadersReward(s, result ?? {});
  const level = invadersLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(INVADERS_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, ufo: (s.disasters.beaten.ufo || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    invaders: { ...v, offer: null, playing: null, played: (v.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'invadersReward', gold, won, why: result?.why ?? null, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Sugar Ants -----------------------------------------------------------------------
// When the Sugar Ants disaster starts, a card offers Sugar Ants (ants-lab.html,
// a tower defense game, in a frame over the farm, which waits). Yes sends the
// ants off the farm (dropping any crops they carry); Not now leaves the
// disaster to play out as usual. Winning pays gold by stars and opens the
// next of its levels for this farm; losing costs nothing.

/** How many levels Sugar Ants has (js/antlab/round.js LEVELS, then the one-off in js/antlab/nest.js). */
export const ANTS_LEVELS = 274;
export const ANTS_NESTS = [111, 117, 118, 119, 120, 121, 133, 134, 135, 136, 148, 149, 150, 151, 163, 164, 165, 166, 167, 179, 180, 181, 182, 194, 195, 196, 208, 209, 210, 211, 212, 224, 225, 226, 227, 239, 240, 241, 242, 254, 255, 256, 257, 258, 270, 271, 272, 273]; // (Into the Anthill and the ones under it: these have no towers)
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const ANTS_PER_STAR = 15;

export function newAnts() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first one it hasn't beaten yet (the last, once all are). */
export const antsLevel = (s) => Math.max(0, Math.min(ANTS_LEVELS - 1, s.ants?.level ?? 0));

/** Yes, build the towers: the ants leave the farm for the battle on the path. */
export function acceptAnts(s, now) {
  const offer = s.ants?.offer;
  if (!offer) return s;
  const s2 = shooAnts(s, now);
  return { ...s2, ants: { ...s2.ants, offer: null, playing: { island: offer.island, at: now } } };
}

/** Not now: the ants stay, and it's tap-to-shoo as usual. */
export function declineAnts(s) {
  if (!s.ants?.offer) return s;
  return { ...s, ants: { ...s.ants, offer: null } };
}

/** Gold for a Sugar Ants win: scales with the farm (your current crop and Plow). */
export function antsReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * ANTS_PER_STAR * n);
}

/**
 * Back from Sugar Ants. result: { won, why, stars, kept, level }. A win pays,
 * counts as beating the ants, and opens the next level.
 */
export function finishAnts(s, result) {
  const a = s.ants ?? newAnts();
  const won = result?.won === true;
  const gold = antsReward(s, result ?? {});
  const level = antsLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(ANTS_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, ants: (s.disasters.beaten.ants || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    ants: { ...a, offer: null, playing: null, played: (a.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'antsReward', gold, won, why: result?.why ?? null, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Robot Rescue -----------------------------------------------------------------------
// When the Gingerbread Robot starts stomping, a card offers Robot Rescue
// (robot-lab.html, a card programming puzzle, in a frame over the farm,
// which waits). Yes stops the robot and takes it off the farm; Not now
// leaves the disaster to play out as usual. Solving the puzzle pays gold by
// stars, sends the robot back friendly to help for a day, and opens the
// next puzzle for this farm; giving up costs nothing.

/** How many puzzles Robot Rescue has (js/robotlab/round.js LEVELS). */
export const RESCUE_LEVELS = 10;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const RESCUE_PER_STAR = 15;

export function newRescue() {
  return { played: 0, level: 0, offer: null };
}

/** The puzzle this farm plays next: the first one it hasn't solved yet (the last, once all are). */
export const rescueLevel = (s) => Math.max(0, Math.min(RESCUE_LEVELS - 1, s.rescue?.level ?? 0));

/** Yes, program it: the robot stops stomping and leaves the farm for the puzzle. */
export function acceptRescue(s, now) {
  const offer = s.rescue?.offer;
  if (!offer) return s;
  const s2 = shooRobot(s);
  return { ...s2, rescue: { ...s2.rescue, offer: null, playing: { island: offer.island, at: now } } };
}

/** Not now: the robot keeps stomping, and it's tap-the-buttons as usual. */
export function declineRescue(s) {
  if (!s.rescue?.offer) return s;
  return { ...s, rescue: { ...s.rescue, offer: null } };
}

/** Gold for solving Robot Rescue: scales with the farm (your current crop and Plow). */
export function rescueReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * RESCUE_PER_STAR * n);
}

/**
 * Back from Robot Rescue. result: { won, why, stars, level }. A win pays,
 * counts as beating the robot, brings it back as a helper for a day, and
 * opens the next puzzle.
 */
export function finishRescue(s, result, now = Date.now()) {
  const r = s.rescue ?? newRescue();
  const won = result?.won === true;
  const gold = rescueReward(s, result ?? {});
  const level = rescueLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(RESCUE_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, robot: (s.disasters.beaten.robot || 0) + 1 } : s.disasters.beaten;
  const s2 = won ? friendlyRobot(s, r.playing?.island ?? 0, now) : s;
  return {
    ...s2,
    gold: s.gold + gold,
    rescue: { ...r, offer: null, playing: null, played: (r.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'rescueReward', gold, won, why: result?.why ?? null, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Dino Dash -----------------------------------------------------------------------------
// When a Dino Egg turns up, a card offers Dino Dash (dino-lab.html, a runner
// game, in a frame over the farm, which waits). Yes hatches the egg and the
// baby dino runs off to race; Not now leaves the disaster to play out as
// usual. Reaching the flag pays gold by stars, makes the dino the farm's
// pet (like catching it), and opens the next level; a nap costs nothing.

/** How many levels Dino Dash has (js/dinolab/round.js LEVELS). */
export const DASH_LEVELS = 80;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const DASH_PER_STAR = 15;

export function newDash() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm runs next: the first it hasn't finished yet (the last, once all are). */
export const dashLevel = (s) => Math.max(0, Math.min(DASH_LEVELS - 1, s.dash?.level ?? 0));

/** Yes, race it: the egg hatches and the dino runs off the farm for the race. */
export function acceptDash(s, now) {
  const offer = s.dash?.offer;
  if (!offer) return s;
  const s2 = shooDino(s);
  return { ...s2, dash: { ...s2.dash, offer: null, playing: { island: offer.island, at: now } } };
}

/** Not now: the egg hatches on the farm as usual. */
export function declineDash(s) {
  if (!s.dash?.offer) return s;
  return { ...s, dash: { ...s.dash, offer: null } };
}

/** Gold for a Dino Dash win: scales with the farm (your current crop and Plow). */
export function dashReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * DASH_PER_STAR * n);
}

/**
 * Back from Dino Dash. result: { won, why, stars, level }. A win pays,
 * counts as beating the Dino Egg, adds a pet dino, and opens the next level.
 */
export function finishDash(s, result) {
  const d = s.dash ?? newDash();
  const won = result?.won === true;
  const gold = dashReward(s, result ?? {});
  const level = dashLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(DASH_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, dino: (s.disasters.beaten.dino || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    pets: (s.pets || 0) + (won ? 1 : 0),
    dash: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'dashReward', gold, won, why: result?.why ?? null, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Gum Roll ------------------------------------------------------------------------------
// When a Bubblegum Blob turns up, a card offers Gum Roll (gum-lab.html: roll
// the blob up into a sticky ball and grow it, in a frame over the farm,
// which waits). Yes rolls the blob off the farm, every bit of gum with it;
// Not now leaves the disaster to play out as usual. Reaching the level's
// size pays gold by stars, counts as beating the blob, and opens the next
// level; leaving early costs nothing.

/** How many levels Gum Roll has (js/gumlab/round.js LEVELS). */
export const GUM_LEVELS = 70;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const GUM_PER_STAR = 15;

export function newGum() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm rolls next: the first it hasn't finished yet (the last, once all are). */
export const gumLevel = (s) => Math.max(0, Math.min(GUM_LEVELS - 1, s.gum?.level ?? 0));

/** Yes, roll it up: the blob rolls into a ball and off the farm, taking its gum. */
export function acceptGum(s, now) {
  const offer = s.gum?.offer;
  if (!offer) return s;
  const s2 = shooBlob(s);
  return { ...s2, gum: { ...(s2.gum ?? newGum()), offer: null, playing: { island: offer.island, at: now } } };
}

/** Not now: the blob spreads on the farm as usual. */
export function declineGum(s) {
  if (!s.gum?.offer) return s;
  return { ...s, gum: { ...s.gum, offer: null } };
}

/** Gold for a Gum Roll win: scales with the farm (your current crop and Plow). */
export function gumReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * GUM_PER_STAR * n);
}

/**
 * Back from Gum Roll. result: { won, why, stars, level }. A win pays,
 * counts as beating the Bubblegum Blob, and opens the next level.
 */
export function finishGum(s, result) {
  const d = s.gum ?? newGum();
  const won = result?.won === true;
  const gold = gumReward(s, result ?? {});
  const level = gumLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(GUM_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, blob: (s.disasters.beaten.blob || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    gum: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'gumReward', gold, won, why: result?.why ?? null, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0, planet: result?.why === 'planet', galaxy: result?.why === 'galaxy' }],
  };
}

// ---- Choc Drop -----------------------------------------------------------------------------
// When a Chocolate Flood turns up, a card offers Choc Drop (choc-lab.html:
// put down wafer planks and candy-pen walls so the pouring chocolate runs
// into the moulds, in a frame over the farm, which waits). Yes drains the
// flood off the farm; Not now leaves the disaster to play out as usual. A
// pour with at least one star pays gold by stars, counts as beating the
// flood, and opens the next level; leaving costs nothing.

/** How many levels Choc Drop has (js/choclab/round.js LEVELS). */
export const CHOC_LEVELS = 60;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const CHOC_PER_STAR = 15;

export function newChoc() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const chocLevel = (s) => Math.max(0, Math.min(CHOC_LEVELS - 1, s.choc?.level ?? 0));

/** Yes, catch it: the flood drains off the farm, taking its chocolate. */
export function acceptChoc(s, now) {
  const offer = s.choc?.offer;
  if (!offer) return s;
  const s2 = shooFlood(s);
  return { ...s2, choc: { ...(s2.choc ?? newChoc()), offer: null, playing: { island: offer.island, at: now } } };
}

/** Not now: the flood rises on the farm as usual. */
export function declineChoc(s) {
  if (!s.choc?.offer) return s;
  return { ...s, choc: { ...s.choc, offer: null } };
}

/** Gold for a Choc Drop win: scales with the farm (your current crop and Plow). */
export function chocReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * CHOC_PER_STAR * n);
}

/**
 * Back from Choc Drop. result: { won, stars, share, level }. A win pays,
 * counts as beating the Chocolate Flood, and opens the next level.
 */
export function finishChoc(s, result) {
  const d = s.choc ?? newChoc();
  const won = result?.won === true;
  const gold = chocReward(s, result ?? {});
  const level = chocLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(CHOC_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, flood: (s.disasters.beaten.flood || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    choc: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'chocReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Caterpillar Crawl ---------------------------------------------------------------------
// When Hungry Caterpillars turn up, a card offers Caterpillar Crawl
// (crawl-lab.html: a snake game, steer the caterpillar to the leaves until
// it turns into a butterfly, in a frame over the farm, which waits). Yes
// sends the caterpillars off the farm, dropping the crops they carried;
// Not now leaves the disaster to play out as usual. A win pays gold by
// stars (lives left), counts as beating the caterpillars, and opens the
// next level; running out of lives or leaving costs nothing.

/** How many levels Caterpillar Crawl has (js/crawllab/round.js LEVELS). */
export const CRAWL_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const CRAWL_PER_STAR = 15;

export function newCrawl() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const crawlLevel = (s) => Math.max(0, Math.min(CRAWL_LEVELS - 1, s.crawl?.level ?? 0));

/** Yes, crawl: the caterpillars wiggle off the farm, dropping what they carried. */
export function acceptCrawl(s, now) {
  const offer = s.crawl?.offer;
  if (!offer) return s;
  const s2 = shooCaterpillars(s, now);
  return { ...s2, crawl: { ...(s2.crawl ?? newCrawl()), offer: null, playing: { island: offer.island, at: now } } };
}

/** Not now: the caterpillars munch on as usual. */
export function declineCrawl(s) {
  if (!s.crawl?.offer) return s;
  return { ...s, crawl: { ...s.crawl, offer: null } };
}

/** Gold for a Caterpillar Crawl win: scales with the farm (your current crop and Plow). */
export function crawlReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * CRAWL_PER_STAR * n);
}

/**
 * Back from Caterpillar Crawl. result: { won, stars, lives, level }. A win
 * pays, counts as beating the Hungry Caterpillars, and opens the next level.
 */
export function finishCrawl(s, result) {
  const d = s.crawl ?? newCrawl();
  const won = result?.won === true;
  const gold = crawlReward(s, result ?? {});
  const level = crawlLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(CRAWL_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, caterpillars: (s.disasters.beaten.caterpillars || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    crawl: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'crawlReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Jawbreaker Bounce -----------------------------------------------------------------------
// When the Jawbreaker Hail turns up, a card offers Jawbreaker Bounce (bounce-lab.html:
// a breakout game, smash the candy bricks with a bouncing jawbreaker, in a frame over the farm, which waits). Yes clears the hail off the farm, crumbs and all;
// Not now leaves the hail to play out as usual. A win pays gold by stars (tries left), counts as
// beating the Jawbreaker Hail, and opens the next level; running out of tries or
// leaving costs nothing.

/** How many levels Jawbreaker Bounce has. */
export const BOUNCE_LEVELS = 175;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const BOUNCE_PER_STAR = 15;

export function newBounce() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const bounceLevel = (s) => Math.max(0, Math.min(BOUNCE_LEVELS - 1, s.bounce?.level ?? 0));

export function acceptBounce(s, now) {
  const offer = s.bounce?.offer;
  if (!offer) return s;
  const s2 = shooHail(s);
  return { ...s2, bounce: { ...(s2.bounce ?? newBounce()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineBounce(s) {
  if (!s.bounce?.offer) return s;
  return { ...s, bounce: { ...s.bounce, offer: null } };
}

/** Gold for a Jawbreaker Bounce win: scales with the farm (your current crop and Plow). */
export function bounceReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * BOUNCE_PER_STAR * n);
}

/** Back from Jawbreaker Bounce. result: { won, stars, lives, level }. */
export function finishBounce(s, result) {
  const d = s.bounce ?? newBounce();
  const won = result?.won === true;
  const gold = bounceReward(s, result ?? {});
  const level = bounceLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(BOUNCE_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, hail: (s.disasters.beaten.hail || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    bounce: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'bounceReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Sugar Blocks ----------------------------------------------------------------------------
// When the Sugarquake turns up, a card offers Sugar Blocks (blocks-lab.html:
// a falling-blocks game, fill whole rows to mend the cracks, in a frame over the farm, which waits). Yes mends the cracks on the farm;
// Not now leaves the cracks to mend by hand as usual. A win pays gold by stars (tries left), counts as
// beating the Sugarquake, and opens the next level; running out of tries or
// leaving costs nothing.

/** How many levels Sugar Blocks has. */
export const BLOCKS_LEVELS = 10;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const BLOCKS_PER_STAR = 15;

export function newBlocks() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const blocksLevel = (s) => Math.max(0, Math.min(BLOCKS_LEVELS - 1, s.blocks?.level ?? 0));

export function acceptBlocks(s, now) {
  const offer = s.blocks?.offer;
  if (!offer) return s;
  const s2 = shooQuake(s);
  return { ...s2, blocks: { ...(s2.blocks ?? newBlocks()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineBlocks(s) {
  if (!s.blocks?.offer) return s;
  return { ...s, blocks: { ...s.blocks, offer: null } };
}

/** Gold for a Sugar Blocks win: scales with the farm (your current crop and Plow). */
export function blocksReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * BLOCKS_PER_STAR * n);
}

/** Back from Sugar Blocks. result: { won, stars, lives, level }. */
export function finishBlocks(s, result) {
  const d = s.blocks ?? newBlocks();
  const won = result?.won === true;
  const gold = blocksReward(s, result ?? {});
  const level = blocksLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(BLOCKS_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, quake: (s.disasters.beaten.quake || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    blocks: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'blocksReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Snail Crossing ----------------------------------------------------------------------------
// When the Giant Hungry Snail turns up, a card offers Snail Crossing
// (cross-lab.html: a road-crossing game, hop the snail over the candy-cart
// roads and the syrup river to a veggie garden, in a frame over the farm,
// which waits). Yes sends the snail off to eat veggies instead of our crops;
// Not now leaves it to feed with lettuce as usual. A win pays gold by stars
// (tries left), counts as beating the snail, and opens the next level;
// running out of tries or leaving costs nothing.

/** How many levels Snail Crossing has. */
export const CROSS_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const CROSS_PER_STAR = 15;

export function newCross() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const crossLevel = (s) => Math.max(0, Math.min(CROSS_LEVELS - 1, s.cross?.level ?? 0));

export function acceptCross(s, now) {
  const offer = s.cross?.offer;
  if (!offer) return s;
  const s2 = shooSnail(s);
  return { ...s2, cross: { ...(s2.cross ?? newCross()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineCross(s) {
  if (!s.cross?.offer) return s;
  return { ...s, cross: { ...s.cross, offer: null } };
}

/** Gold for a Snail Crossing win: scales with the farm (your current crop and Plow). */
export function crossReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * CROSS_PER_STAR * n);
}

/** Back from Snail Crossing. result: { won, stars, lives, level }. */
export function finishCross(s, result) {
  const d = s.cross ?? newCross();
  const won = result?.won === true;
  const gold = crossReward(s, result ?? {});
  const level = crossLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(CROSS_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, snail: (s.disasters.beaten.snail || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    cross: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'crossReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Fizz Pop --------------------------------------------------------------------------------
// When the Soda Volcano erupts, a card offers Fizz Pop (soda-lab.html: a
// bubble shooter, pop the volcano's fizzy bubbles three of a flavour at a
// time, in a frame over the farm, which waits). Yes fizzles the volcano out
// and cleans up its sticky splashes; Not now leaves it to pop by hand as
// usual. A win pays gold by stars (tries left), counts as beating the
// volcano, and opens the next level; running out of tries or leaving costs
// nothing.

/** How many levels Fizz Pop has. */
export const SODA_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const SODA_PER_STAR = 15;

export function newSoda() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const sodaLevel = (s) => Math.max(0, Math.min(SODA_LEVELS - 1, s.soda?.level ?? 0));

export function acceptSoda(s, now) {
  const offer = s.soda?.offer;
  if (!offer) return s;
  const s2 = shooVolcano(s);
  return { ...s2, soda: { ...(s2.soda ?? newSoda()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineSoda(s) {
  if (!s.soda?.offer) return s;
  return { ...s, soda: { ...s.soda, offer: null } };
}

/** Gold for a Fizz Pop win: scales with the farm (your current crop and Plow). */
export function sodaReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * SODA_PER_STAR * n);
}

/** Back from Fizz Pop. result: { won, stars, lives, level }. */
export function finishSoda(s, result) {
  const d = s.soda ?? newSoda();
  const won = result?.won === true;
  const gold = sodaReward(s, result ?? {});
  const level = sodaLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(SODA_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, volcano: (s.disasters.beaten.volcano || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    soda: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'sodaReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Mouse Maze --------------------------------------------------------------------------------
// When the Candy Mice come, a card offers Mouse Maze (maze-lab.html: steer
// one mouse round a cupboard maze to eat every crumb, dodging sleepy
// kittens, in a frame over the farm, which waits). Yes sends the mice off,
// dropping what they grabbed; Not now leaves them to shoo by hand as usual.
// A win pays gold by stars (tries left), counts as beating the mice, and
// opens the next level; running out of tries or leaving costs nothing.

/** How many levels Mouse Maze has. */
export const MAZE_LEVELS = 30;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const MAZE_PER_STAR = 15;

export function newMaze() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const mazeLevel = (s) => Math.max(0, Math.min(MAZE_LEVELS - 1, s.maze?.level ?? 0));

export function acceptMaze(s, now) {
  const offer = s.maze?.offer;
  if (!offer) return s;
  const s2 = shooMice(s, now);
  return { ...s2, maze: { ...(s2.maze ?? newMaze()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineMaze(s) {
  if (!s.maze?.offer) return s;
  return { ...s, maze: { ...s.maze, offer: null } };
}

/** Gold for a Mouse Maze win: scales with the farm (your current crop and Plow). */
export function mazeReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * MAZE_PER_STAR * n);
}

/** Back from Mouse Maze. result: { won, stars, lives, level }. */
export function finishMaze(s, result) {
  const d = s.maze ?? newMaze();
  const won = result?.won === true;
  const gold = mazeReward(s, result ?? {});
  const level = mazeLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(MAZE_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, mice: (s.disasters.beaten.mice || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    maze: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'mazeReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Cocoa Pipes --------------------------------------------------------------------------------
// When the Sprinkle Blizzard blows in, a card offers Cocoa Pipes
// (pipe-lab.html: lay candy pipes so warm cocoa runs from a kettle to every
// frozen crop, in a frame over the farm, which waits). Yes stops the
// blizzard and clears its snow; Not now leaves it to shovel by hand as
// usual. A win pays gold by stars (spills), counts as beating the blizzard,
// and opens the next level; leaving costs nothing.

/** How many levels Cocoa Pipes has. */
export const PIPES_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const PIPES_PER_STAR = 15;

export function newPipes() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const pipesLevel = (s) => Math.max(0, Math.min(PIPES_LEVELS - 1, s.pipes?.level ?? 0));

export function acceptPipes(s, now) {
  const offer = s.pipes?.offer;
  if (!offer) return s;
  const s2 = shooBlizzard(s);
  return { ...s2, pipes: { ...(s2.pipes ?? newPipes()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declinePipes(s) {
  if (!s.pipes?.offer) return s;
  return { ...s, pipes: { ...s.pipes, offer: null } };
}

/** Gold for a Cocoa Pipes win: scales with the farm (your current crop and Plow). */
export function pipesReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * PIPES_PER_STAR * n);
}

/** Back from Cocoa Pipes. result: { won, stars, spills, level }. */
export function finishPipes(s, result) {
  const d = s.pipes ?? newPipes();
  const won = result?.won === true;
  const gold = pipesReward(s, result ?? {});
  const level = pipesLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(PIPES_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, blizzard: (s.disasters.beaten.blizzard || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    pipes: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'pipesReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Achoo Flight --------------------------------------------------------------------------------
// When the Sneezy Sugar Dragon stomps in, a card offers Achoo Flight
// (dragon-lab.html: fly the sneezy dragon home through the candy sky, in a
// frame over the farm, which waits). Yes sends it off and gives back the
// crops it sneezed away; Not now leaves it to tap with tissues as usual. A
// win pays gold by stars (bumps), counts as beating the dragon, and opens
// the next level; leaving costs nothing.

/** How many levels Achoo Flight has. */
export const DRAGON_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const DRAGON_PER_STAR = 15;

export function newDragon() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const dragonLevel = (s) => Math.max(0, Math.min(DRAGON_LEVELS - 1, s.dragon?.level ?? 0));

export function acceptDragon(s, now) {
  const offer = s.dragon?.offer;
  if (!offer) return s;
  const s2 = shooSneezer(s, now);
  return { ...s2, dragon: { ...(s2.dragon ?? newDragon()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineDragon(s) {
  if (!s.dragon?.offer) return s;
  return { ...s, dragon: { ...s.dragon, offer: null } };
}

/** Gold for an Achoo Flight win: scales with the farm (your current crop and Plow). */
export function dragonReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * DRAGON_PER_STAR * n);
}

/** Back from Achoo Flight. result: { won, stars, bumps, level }. */
export function finishDragon(s, result) {
  const d = s.dragon ?? newDragon();
  const won = result?.won === true;
  const gold = dragonReward(s, result ?? {});
  const level = dragonLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(DRAGON_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, sneezer: (s.disasters.beaten.sneezer || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    dragon: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'dragonReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Gumball Tower --------------------------------------------------------------------------------
// When the Giant Gumball rolls in, a card offers Gumball Tower
// (tower-lab.html: climb a candy tower past rolling gumballs and turn the
// crank on the gumball machine, in a frame over the farm, which waits). Yes
// sends it rolling off and gives back the crops it squashed; Not now leaves
// it to tap as usual. A win pays gold by stars (bonks), counts as beating
// the gumball, and opens the next level; leaving costs nothing.

/** How many levels Gumball Tower has. */
export const TOWER_LEVELS = 30;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const TOWER_PER_STAR = 15;

export function newTower() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const towerLevel = (s) => Math.max(0, Math.min(TOWER_LEVELS - 1, s.tower?.level ?? 0));

export function acceptTower(s, now) {
  const offer = s.tower?.offer;
  if (!offer) return s;
  const s2 = shooGumball(s, now);
  return { ...s2, tower: { ...(s2.tower ?? newTower()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineTower(s) {
  if (!s.tower?.offer) return s;
  return { ...s, tower: { ...s.tower, offer: null } };
}

/** Gold for a Gumball Tower win: scales with the farm (your current crop and Plow). */
export function towerReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * TOWER_PER_STAR * n);
}

/** Back from Gumball Tower. result: { won, stars, bonks, level }. */
export function finishTower(s, result) {
  const d = s.tower ?? newTower();
  const won = result?.won === true;
  const gold = towerReward(s, result ?? {});
  const level = towerLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(TOWER_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, gumball: (s.disasters.beaten.gumball || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    tower: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'towerReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Piñata Bop -----------------------------------------------------------------------------------
// When the Runaway Piñata hops in, a card offers Piñata Bop
// (whack-lab.html: little piñatas pop up out of holes in the candy garden;
// bop them, in a frame over the farm, which waits). Yes sends the big one
// running off and gives back the crops it bumped; Not now leaves it to tap
// as usual. A win pays gold by stars (misses), counts as beating the
// piñata, and opens the next level; leaving costs nothing.

/** How many levels Piñata Bop has. */
export const WHACK_LEVELS = 30;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const WHACK_PER_STAR = 15;

export function newWhack() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const whackLevel = (s) => Math.max(0, Math.min(WHACK_LEVELS - 1, s.whack?.level ?? 0));

export function acceptWhack(s, now) {
  const offer = s.whack?.offer;
  if (!offer) return s;
  const s2 = shooPinata(s, now);
  return { ...s2, whack: { ...(s2.whack ?? newWhack()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineWhack(s) {
  if (!s.whack?.offer) return s;
  return { ...s, whack: { ...s.whack, offer: null } };
}

/** Gold for a Piñata Bop win: scales with the farm (your current crop and Plow). */
export function whackReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * WHACK_PER_STAR * n);
}

/** Back from Piñata Bop. result: { won, stars, misses, level }. */
export function finishWhack(s, result) {
  const d = s.whack ?? newWhack();
  const won = result?.won === true;
  const gold = whackReward(s, result ?? {});
  const level = whackLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(WHACK_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, pinata: (s.disasters.beaten.pinata || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    whack: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'whackReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Storm Song -----------------------------------------------------------------------------------
// When the Lollipop Lightning Storm rolls in, a card offers Storm Song
// (song-lab.html: the storm's clouds sing a tune; play it back, in a
// frame over the farm, which waits). Yes sends the storm floating off
// (no more zaps); Not now leaves it to tap as usual. A win pays gold by
// stars (wrong notes), counts as beating the storm, and opens the next
// level; leaving costs nothing.

/** How many levels Storm Song has. */
export const SONG_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const SONG_PER_STAR = 15;

export function newSong() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const songLevel = (s) => Math.max(0, Math.min(SONG_LEVELS - 1, s.song?.level ?? 0));

export function acceptSong(s, now) {
  const offer = s.song?.offer;
  if (!offer) return s;
  const s2 = shooStorm(s);
  return { ...s2, song: { ...(s2.song ?? newSong()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineSong(s) {
  if (!s.song?.offer) return s;
  return { ...s, song: { ...s.song, offer: null } };
}

/** Gold for a Storm Song win: scales with the farm (your current crop and Plow). */
export function songReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * SONG_PER_STAR * n);
}

/** Back from Storm Song. result: { won, stars, mistakes, level }. */
export function finishSong(s, result) {
  const d = s.song ?? newSong();
  const won = result?.won === true;
  const gold = songReward(s, result ?? {});
  const level = songLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(SONG_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, storm: (s.disasters.beaten.storm || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    song: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'songReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Balloon Pop ----------------------------------------------------------------------------------
// When the Runaway Balloons float in, a card offers Balloon Pop
// (balloon-lab.html: fire a licorice lace up at the bouncing balloons,
// which split into smaller ones, in a frame over the farm, which waits).
// Yes sends the balloons off and gives back the crops they carried; Not now
// leaves them to tap as usual. A finish pays gold by stars (bumps), counts
// as beating the balloons, and opens the next level; there's no losing,
// and leaving costs nothing.

/** How many levels Balloon Pop has. */
export const BALLOON_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const BALLOON_PER_STAR = 15;

export function newBalloon() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const balloonLevel = (s) => Math.max(0, Math.min(BALLOON_LEVELS - 1, s.balloon?.level ?? 0));

export function acceptBalloon(s, now) {
  const offer = s.balloon?.offer;
  if (!offer) return s;
  const s2 = shooBalloons(s, now);
  return { ...s2, balloon: { ...(s2.balloon ?? newBalloon()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineBalloon(s) {
  if (!s.balloon?.offer) return s;
  return { ...s, balloon: { ...s.balloon, offer: null } };
}

/** Gold for a Balloon Pop finish: scales with the farm (your current crop and Plow). */
export function balloonReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * BALLOON_PER_STAR * n);
}

/** Back from Balloon Pop. result: { won, stars, bumps, level }. */
export function finishBalloon(s, result) {
  const d = s.balloon ?? newBalloon();
  const won = result?.won === true;
  const gold = balloonReward(s, result ?? {});
  const level = balloonLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(BALLOON_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, balloons: (s.disasters.beaten.balloons || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    balloon: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'balloonReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Star Lander ----------------------------------------------------------------------------------
// When the Shooting Star Shower comes, a card offers Star Lander
// (lander-lab.html: fly a gumdrop rocket over the candy moon and land
// gently on the pads where the stars fell, in a frame over the farm, which
// waits). Yes stops the shower and sweeps up its stardust; Not now leaves
// the stars to tap as usual. A finish pays gold by stars (bonks), counts as
// beating the shower, and opens the next level; there's no losing, and
// leaving costs nothing.

/** How many levels Star Lander has. */
export const LANDER_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const LANDER_PER_STAR = 15;

export function newLander() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const landerLevel = (s) => Math.max(0, Math.min(LANDER_LEVELS - 1, s.lander?.level ?? 0));

export function acceptLander(s, now) {
  const offer = s.lander?.offer;
  if (!offer) return s;
  const s2 = shooStars(s);
  return { ...s2, lander: { ...(s2.lander ?? newLander()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineLander(s) {
  if (!s.lander?.offer) return s;
  return { ...s, lander: { ...s.lander, offer: null } };
}

/** Gold for a Star Lander finish: scales with the farm (your current crop and Plow). */
export function landerReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * LANDER_PER_STAR * n);
}

/** Back from Star Lander. result: { won, stars, bonks, level }. */
export function finishLander(s, result) {
  const d = s.lander ?? newLander();
  const won = result?.won === true;
  const gold = landerReward(s, result ?? {});
  const level = landerLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(LANDER_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, stars: (s.disasters.beaten.stars || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    lander: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'landerReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Jelly Jar ----------------------------------------------------------------------------------
// When the Grape Jelly Ooze comes, a card offers Jelly Jar (jar-lab.html:
// drop two-flavour jelly beans into the jar and line up 4 of a flavour to
// clear the jelly blobs, in a frame over the farm, which waits). Yes scoops
// up the ooze; Not now leaves it to tap as usual. A finish pays gold by
// stars (spills), counts as beating the ooze, and opens the next level;
// there's no losing, and leaving costs nothing.

/** How many levels Jelly Jar has. */
export const JAR_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const JAR_PER_STAR = 15;

export function newJar() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const jarLevel = (s) => Math.max(0, Math.min(JAR_LEVELS - 1, s.jar?.level ?? 0));

export function acceptJar(s, now) {
  const offer = s.jar?.offer;
  if (!offer) return s;
  const s2 = shooJelly(s);
  return { ...s2, jar: { ...(s2.jar ?? newJar()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineJar(s) {
  if (!s.jar?.offer) return s;
  return { ...s, jar: { ...s.jar, offer: null } };
}

/** Gold for a Jelly Jar finish: scales with the farm (your current crop and Plow). */
export function jarReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * JAR_PER_STAR * n);
}

/** Back from Jelly Jar. result: { won, stars, spills, level }. */
export function finishJar(s, result) {
  const d = s.jar ?? newJar();
  const won = result?.won === true;
  const gold = jarReward(s, result ?? {});
  const level = jarLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(JAR_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, jelly: (s.disasters.beaten.jelly || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    jar: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'jarReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- The Farm Fair (Fair Race) -----------------------------------------------------------------------
// Not a disaster: once the farm reaches its second island, every so often
// the Farm Fair comes to town and a card asks "Join the race?" (Fair Race,
// race-lab.html: a candy kart race, in a frame over the farm, which waits).
// It only turns up when nothing else is going on (no disaster, no other
// offer). A finish pays gold by stars (your place) and opens the next
// level; Not now just means the fair comes back later.

/** How many levels Fair Race has. */
export const RACE_LEVELS = 30;
/** Reward: this many harvests of your current crop per star (1 to 3). */
export const RACE_PER_STAR = 15;
/** The first fair comes this long after the farm can have one (or after the page opens). */
export const FAIR_FIRST_MS = 4 * 60 * 1000;
/** ...and then this long after each race (or Not now). */
export const FAIR_EVERY_MS = 20 * 60 * 1000;

export function newRace() {
  return { played: 0, level: 0, offer: null, nextAt: null };
}

/** The level this farm races next: the first it hasn't finished yet (the last, once all are). */
export const raceLevel = (s) => Math.max(0, Math.min(RACE_LEVELS - 1, s.race?.level ?? 0));

/** The fair comes once the farm has reached its second island (like Round-Ups). */
export const fairUnlocked = (s) => roundupUnlocked(s);

/** Is it time for the Farm Fair? Returns the race state (and adds a 'fair' event when it comes). */
export function fairTick(s, now, events) {
  const r = s.race ?? newRace();
  if (!fairUnlocked(s) || r.offer || r.playing) return r;
  if (r.nextAt == null) return { ...r, nextAt: now + FAIR_FIRST_MS };
  if (now < r.nextAt || s.disaster || s.roundup?.offer || s.lightson?.offer) return r;
  events.push({ type: 'fair' });
  return { ...r, offer: { at: now } };
}

export function acceptRace(s, now) {
  if (!s.race?.offer) return s;
  return { ...s, race: { ...s.race, offer: null, playing: { at: now } } };
}

export function declineRace(s, now) {
  if (!s.race?.offer) return s;
  return { ...s, race: { ...s.race, offer: null, nextAt: now + FAIR_EVERY_MS } };
}

/** Gold for a Fair Race finish: scales with the farm (your current crop and Plow). */
export function raceReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * RACE_PER_STAR * n);
}

/** Back from Fair Race. result: { won, stars, level }. */
export function finishRace(s, result, now) {
  const d = s.race ?? newRace();
  const won = result?.won === true;
  const gold = raceReward(s, result ?? {});
  const level = raceLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(RACE_LEVELS - 1, level + 1) : level;
  return {
    ...s,
    gold: s.gold + gold,
    race: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next, nextAt: now + FAIR_EVERY_MS },
    events: [...s.events, { type: 'raceReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Monster Lemonade ----------------------------------------------------------------------------------
// When the Lemonade Leak comes, a card offers Monster Lemonade
// (lemon-lab.html: mix lemonade the colour each friendly monster wants, in
// a frame over the farm, which waits). Yes mops up the leak; Not now leaves
// it to tap as usual. A finish pays gold by stars (drinks spat out), counts
// as beating the Lemonade Leak, and opens the next level; there's no
// losing, and leaving costs nothing.

/** How many levels Monster Lemonade has. */
export const LEMON_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const LEMON_PER_STAR = 15;

export function newLemon() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const lemonLevel = (s) => Math.max(0, Math.min(LEMON_LEVELS - 1, s.lemon?.level ?? 0));

export function acceptLemon(s, now) {
  const offer = s.lemon?.offer;
  if (!offer) return s;
  const s2 = shooLemonade(s);
  return { ...s2, lemon: { ...(s2.lemon ?? newLemon()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineLemon(s) {
  if (!s.lemon?.offer) return s;
  return { ...s, lemon: { ...s.lemon, offer: null } };
}

/** Gold for a Monster Lemonade finish: scales with the farm (your current crop and Plow). */
export function lemonReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * LEMON_PER_STAR * n);
}

/** Back from Monster Lemonade. result: { won, stars, oops, level }. */
export function finishLemon(s, result) {
  const d = s.lemon ?? newLemon();
  const won = result?.won === true;
  const gold = lemonReward(s, result ?? {});
  const level = lemonLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(LEMON_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, lemonade: (s.disasters.beaten.lemonade || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    lemon: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'lemonReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Syrup Shove -----------------------------------------------------------------------------------------
// When the Syrup Spill comes, a card offers Syrup Shove (shove-lab.html:
// push candy crates into the syrup puddles to plug them, in a frame over the farm, which waits). Yes ends the
// disaster; Not now leaves it as usual. A finish pays gold by stars
// (steps), counts as beating the Syrup Spill, and opens the next
// level; there's no losing, and leaving costs nothing.

/** How many levels Syrup Shove has. */
export const SHOVE_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const SHOVE_PER_STAR = 15;

export function newShove() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const shoveLevel = (s) => Math.max(0, Math.min(SHOVE_LEVELS - 1, s.shove?.level ?? 0));

export function acceptShove(s, now) {
  const offer = s.shove?.offer;
  if (!offer) return s;
  const s2 = shooSyrup(s);
  return { ...s2, shove: { ...(s2.shove ?? newShove()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineShove(s) {
  if (!s.shove?.offer) return s;
  return { ...s, shove: { ...s.shove, offer: null } };
}

/** Gold for a Syrup Shove finish: scales with the farm (your current crop and Plow). */
export function shoveReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * SHOVE_PER_STAR * n);
}

/** Back from Syrup Shove. result: { won, stars, level }. */
export function finishShove(s, result) {
  const d = s.shove ?? newShove();
  const won = result?.won === true;
  const gold = shoveReward(s, result ?? {});
  const level = shoveLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(SHOVE_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, syrup: (s.disasters.beaten.syrup || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    shove: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'shoveReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Cream Surf ------------------------------------------------------------------------------------------
// When the Whipped Cream Wave comes, a card offers Cream Surf (surf-lab.html:
// surf the cream wave and grab cherries, in a frame over the farm, which waits). Yes ends the
// disaster; Not now leaves it as usual. A finish pays gold by stars
// (cherries), counts as beating the Whipped Cream Wave, and opens the next
// level; there's no losing, and leaving costs nothing.

/** How many levels Cream Surf has. */
export const SURF_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const SURF_PER_STAR = 15;

export function newSurf() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const surfLevel = (s) => Math.max(0, Math.min(SURF_LEVELS - 1, s.surf?.level ?? 0));

export function acceptSurf(s, now) {
  const offer = s.surf?.offer;
  if (!offer) return s;
  const s2 = shooCream(s);
  return { ...s2, surf: { ...(s2.surf ?? newSurf()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineSurf(s) {
  if (!s.surf?.offer) return s;
  return { ...s, surf: { ...s.surf, offer: null } };
}

/** Gold for a Cream Surf finish: scales with the farm (your current crop and Plow). */
export function surfReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * SURF_PER_STAR * n);
}

/** Back from Cream Surf. result: { won, stars, level }. */
export function finishSurf(s, result) {
  const d = s.surf ?? newSurf();
  const won = result?.won === true;
  const gold = surfReward(s, result ?? {});
  const level = surfLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(SURF_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, cream: (s.disasters.beaten.cream || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    surf: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'surfReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Lighthouse Steer ------------------------------------------------------------------------------------
// When the Cotton Candy Fog comes, a card offers Lighthouse Steer (fog-lab.html:
// steer a boat through the fog to the dock, in a frame over the farm, which waits). Yes ends the
// disaster; Not now leaves it as usual. A finish pays gold by stars
// (bonks), counts as beating the Cotton Candy Fog, and opens the next
// level; there's no losing, and leaving costs nothing.

/** How many levels Lighthouse Steer has. */
export const FOG_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const FOG_PER_STAR = 15;

export function newFog() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const fogLevel = (s) => Math.max(0, Math.min(FOG_LEVELS - 1, s.fog?.level ?? 0));

export function acceptFog(s, now) {
  const offer = s.fog?.offer;
  if (!offer) return s;
  const s2 = shooFog(s);
  return { ...s2, fog: { ...(s2.fog ?? newFog()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineFog(s) {
  if (!s.fog?.offer) return s;
  return { ...s, fog: { ...s.fog, offer: null } };
}

/** Gold for a Lighthouse Steer finish: scales with the farm (your current crop and Plow). */
export function fogReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * FOG_PER_STAR * n);
}

/** Back from Lighthouse Steer. result: { won, stars, level }. */
export function finishFog(s, result) {
  const d = s.fog ?? newFog();
  const won = result?.won === true;
  const gold = fogReward(s, result ?? {});
  const level = fogLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(FOG_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, fog: (s.disasters.beaten.fog || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    fog: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'fogReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Hive Herd -------------------------------------------------------------------------------------------
// When the Gummy Bees comes, a card offers Hive Herd (hive-lab.html:
// lead the gummy bees home to their hive, in a frame over the farm, which waits). Yes ends the
// disaster; Not now leaves it as usual. A finish pays gold by stars
// (time), counts as beating the Gummy Bees, and opens the next
// level; there's no losing, and leaving costs nothing.

/** How many levels Hive Herd has. */
export const HIVE_LEVELS = 30;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const HIVE_PER_STAR = 15;

export function newHive() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const hiveLevel = (s) => Math.max(0, Math.min(HIVE_LEVELS - 1, s.hive?.level ?? 0));

export function acceptHive(s, now) {
  const offer = s.hive?.offer;
  if (!offer) return s;
  const s2 = shooBees(s, now);
  return { ...s2, hive: { ...(s2.hive ?? newHive()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineHive(s) {
  if (!s.hive?.offer) return s;
  return { ...s, hive: { ...s.hive, offer: null } };
}

/** Gold for a Hive Herd finish: scales with the farm (your current crop and Plow). */
export function hiveReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * HIVE_PER_STAR * n);
}

/** Back from Hive Herd. result: { won, stars, level }. */
export function finishHive(s, result) {
  const d = s.hive ?? newHive();
  const won = result?.won === true;
  const gold = hiveReward(s, result ?? {});
  const level = hiveLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(HIVE_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, bees: (s.disasters.beaten.bees || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    hive: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'hiveReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Cupcake Rally -------------------------------------------------------------------------------------
// When the Cupcake Rain comes, a card offers Cupcake Rally (rally-lab.html:
// bat a cupcake back and forth with a friendly gummy bear, in a frame over
// the farm, which waits). Yes stops the rain and wipes up the frosting;
// Not now leaves it to tap as usual. A finish pays gold by stars (misses),
// counts as beating the Cupcake Rain, and opens the next level; there's no
// losing, and leaving costs nothing.

/** How many levels Cupcake Rally has. */
export const RALLY_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const RALLY_PER_STAR = 15;

export function newRally() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const rallyLevel = (s) => Math.max(0, Math.min(RALLY_LEVELS - 1, s.rally?.level ?? 0));

export function acceptRally(s, now) {
  const offer = s.rally?.offer;
  if (!offer) return s;
  const s2 = shooCupcakes(s);
  return { ...s2, rally: { ...(s2.rally ?? newRally()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineRally(s) {
  if (!s.rally?.offer) return s;
  return { ...s, rally: { ...s.rally, offer: null } };
}

/** Gold for a Cupcake Rally finish: scales with the farm (your current crop and Plow). */
export function rallyReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * RALLY_PER_STAR * n);
}

/** Back from Cupcake Rally. result: { won, stars, misses, level }. */
export function finishRally(s, result) {
  const d = s.rally ?? newRally();
  const won = result?.won === true;
  const gold = rallyReward(s, result ?? {});
  const level = rallyLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(RALLY_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, cupcakes: (s.disasters.beaten.cupcakes || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    rally: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'rallyReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Donut Defense -------------------------------------------------------------------------------------
// When the Donut Drop comes, a card offers Donut Defense (donut-lab.html:
// tap the sky to fire sprinkle puffs that pop the falling donuts, in a frame
// over the farm, which waits). Yes stops the donuts and sweeps up the
// glaze; Not now leaves them to tap as usual. A finish pays gold by stars
// (thuds), counts as beating the Donut Drop, and opens the next level;
// there's no losing, and leaving costs nothing.

/** How many levels Donut Defense has. */
export const DONUT_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const DONUT_PER_STAR = 15;

export function newDonut() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const donutLevel = (s) => Math.max(0, Math.min(DONUT_LEVELS - 1, s.donut?.level ?? 0));

export function acceptDonut(s, now) {
  const offer = s.donut?.offer;
  if (!offer) return s;
  const s2 = shooDonuts(s);
  return { ...s2, donut: { ...(s2.donut ?? newDonut()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineDonut(s) {
  if (!s.donut?.offer) return s;
  return { ...s, donut: { ...s.donut, offer: null } };
}

/** Gold for a Donut Defense finish: scales with the farm (your current crop and Plow). */
export function donutReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * DONUT_PER_STAR * n);
}

/** Back from Donut Defense. result: { won, stars, thuds, level }. */
export function finishDonut(s, result) {
  const d = s.donut ?? newDonut();
  const won = result?.won === true;
  const gold = donutReward(s, result ?? {});
  const level = donutLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(DONUT_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, donuts: (s.disasters.beaten.donuts || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    donut: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'donutReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Lolly Match ----------------------------------------------------------------------------------
// The Lollipop Lightning Storm's card has a second choice: Lolly Match
// (match-lab.html: swap the storm's scattered lollies into rows of three
// until the sky clears, in a frame over the farm, which waits). It uses the
// storm's offer (s.song.offer), so taking either game sends the storm off.
// A finish pays gold by stars (fewer moves), counts as beating the storm,
// and opens the next level; there's no losing, and leaving costs nothing.

/** How many levels Lolly Match has. */
export const MATCH_LEVELS = 20;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const MATCH_PER_STAR = 15;

export function newMatch() {
  return { played: 0, level: 0 };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const matchLevel = (s) => Math.max(0, Math.min(MATCH_LEVELS - 1, s.match?.level ?? 0));

/** Take the storm's offer as Lolly Match instead of Storm Song. */
export function acceptMatch(s, now) {
  const offer = s.song?.offer;
  if (!offer) return s;
  const s2 = shooStorm(s);
  return {
    ...s2,
    song: { ...(s2.song ?? newSong()), offer: null },
    match: { ...(s2.match ?? newMatch()), playing: { island: offer.island, at: now } },
  };
}

/** Gold for a Lolly Match finish: scales with the farm (your current crop and Plow). */
export function matchReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * MATCH_PER_STAR * n);
}

/** Back from Lolly Match. result: { won, stars, moves, level }. */
export function finishMatch(s, result) {
  const d = s.match ?? newMatch();
  const won = result?.won === true;
  const gold = matchReward(s, result ?? {});
  const level = matchLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(MATCH_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, storm: (s.disasters.beaten.storm || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    match: { ...d, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'matchReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Lullaby Hop ----------------------------------------------------------------------------------
// When the Giant Jelly Bunny bounces in, a card offers Lullaby Hop
// (lull-lab.html: pat the bouncing bunny just as it lands, until it
// falls asleep, in a frame over the farm, which waits). Yes sends the
// big one hopping off to bed and gives back the crops it squashed;
// Not now leaves it to tap as usual. A win pays gold by stars (misses),
// counts as beating the bunny, and opens the next level; leaving
// costs nothing.

/** How many levels Lullaby Hop has. */
export const LULL_LEVELS = 30;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const LULL_PER_STAR = 15;

export function newLull() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const lullLevel = (s) => Math.max(0, Math.min(LULL_LEVELS - 1, s.lull?.level ?? 0));

export function acceptLull(s, now) {
  const offer = s.lull?.offer;
  if (!offer) return s;
  const s2 = shooBunny(s, now);
  return { ...s2, lull: { ...(s2.lull ?? newLull()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineLull(s) {
  if (!s.lull?.offer) return s;
  return { ...s, lull: { ...s.lull, offer: null } };
}

/** Gold for a Lullaby Hop win: scales with the farm (your current crop and Plow). */
export function lullReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * LULL_PER_STAR * n);
}

/** Back from Lullaby Hop. result: { won, stars, misses, level }. */
export function finishLull(s, result) {
  const d = s.lull ?? newLull();
  const won = result?.won === true;
  const gold = lullReward(s, result ?? {});
  const level = lullLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(LULL_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, bunny: (s.disasters.beaten.bunny || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    lull: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'lullReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Toasty Space ---------------------------------------------------------------------------------
// When the Marshmallow Meteors start falling, a card offers Toasty Space
// (toast-lab.html: fly a little rocket and puff warm air at floating
// marshmallows until they pop into s'mores, in a frame over the farm,
// which waits). Yes sends the meteors off to space; Not now leaves them
// to tap as usual. A win pays gold by stars (bumps), counts as beating
// the meteors, and opens the next level; leaving costs nothing.

/** How many levels Toasty Space has. */
export const TOAST_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const TOAST_PER_STAR = 15;

export function newToast() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const toastLevel = (s) => Math.max(0, Math.min(TOAST_LEVELS - 1, s.toast?.level ?? 0));

export function acceptToast(s, now) {
  const offer = s.toast?.offer;
  if (!offer) return s;
  const s2 = shooMeteor(s, now);
  return { ...s2, toast: { ...(s2.toast ?? newToast()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineToast(s) {
  if (!s.toast?.offer) return s;
  return { ...s, toast: { ...s.toast, offer: null } };
}

/** Gold for a Toasty Space win: scales with the farm (your current crop and Plow). */
export function toastReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * TOAST_PER_STAR * n);
}

/** Back from Toasty Space. result: { won, stars, bumps, level }. */
export function finishToast(s, result) {
  const d = s.toast ?? newToast();
  const won = result?.won === true;
  const gold = toastReward(s, result ?? {});
  const level = toastLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(TOAST_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, meteor: (s.disasters.beaten.meteor || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    toast: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'toastReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Snack Toss -----------------------------------------------------------------------------------
// When the Gummy Monster stomps in, a card offers Snack Toss
// (snack-lab.html: throw snacks into its mouth until its tummy is full,
// in a frame over the farm, which waits). Yes sends it off for a nap;
// Not now leaves it to feed by tapping as usual. A win pays gold by
// stars (misses), counts as beating the monster, and opens the next
// level; leaving costs nothing.

/** How many levels Snack Toss has. */
export const SNACK_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const SNACK_PER_STAR = 15;

export function newSnack() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const snackLevel = (s) => Math.max(0, Math.min(SNACK_LEVELS - 1, s.snack?.level ?? 0));

export function acceptSnack(s, now) {
  const offer = s.snack?.offer;
  if (!offer) return s;
  const s2 = shooMonster(s, now);
  return { ...s2, snack: { ...(s2.snack ?? newSnack()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineSnack(s) {
  if (!s.snack?.offer) return s;
  return { ...s, snack: { ...s.snack, offer: null } };
}

/** Gold for a Snack Toss win: scales with the farm (your current crop and Plow). */
export function snackReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * SNACK_PER_STAR * n);
}

/** Back from Snack Toss. result: { won, stars, misses, level }. */
export function finishSnack(s, result) {
  const d = s.snack ?? newSnack();
  const won = result?.won === true;
  const gold = snackReward(s, result ?? {});
  const level = snackLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(SNACK_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, monster: (s.disasters.beaten.monster || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    snack: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'snackReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Gust Glider ----------------------------------------------------------------------------------
// When the Cotton Candy Tornado whirls in, a card offers Gust Glider
// (glide-lab.html: fly a little glider on its gusts and catch the crops
// it tossed up, in a frame over the farm, which waits). Yes sends the
// tornado off and gives back the crops it took; Not now leaves it to tap
// as usual. A win pays gold by stars (misses), counts as beating the
// tornado, and opens the next level; leaving costs nothing.

/** How many levels Gust Glider has. */
export const GLIDE_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const GLIDE_PER_STAR = 15;

export function newGlide() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const glideLevel = (s) => Math.max(0, Math.min(GLIDE_LEVELS - 1, s.glide?.level ?? 0));

export function acceptGlide(s, now) {
  const offer = s.glide?.offer;
  if (!offer) return s;
  const s2 = shooTornado(s, now);
  return { ...s2, glide: { ...(s2.glide ?? newGlide()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineGlide(s) {
  if (!s.glide?.offer) return s;
  return { ...s, glide: { ...s.glide, offer: null } };
}

/** Gold for a Gust Glider win: scales with the farm (your current crop and Plow). */
export function glideReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * GLIDE_PER_STAR * n);
}

/** Back from Gust Glider. result: { won, stars, misses, level }. */
export function finishGlide(s, result) {
  const d = s.glide ?? newGlide();
  const won = result?.won === true;
  const gold = glideReward(s, result ?? {});
  const level = glideLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(GLIDE_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, tornado: (s.disasters.beaten.tornado || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    glide: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'glideReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Cloud Hop ------------------------------------------------------------------------------------
// When the Sky Whale floats in, a card offers Cloud Hop (cloud-lab.html:
// steer a bouncing gummy bear up through the clouds to pat the whale's
// nose, in a frame over the farm, which waits). Yes sends the whale
// floating off and gives back the crops it slurped; Not now leaves it to
// tap as usual. A win pays gold by stars (falls), counts as beating the
// whale, and opens the next level; leaving costs nothing.

/** How many levels Cloud Hop has. */
export const CLOUD_LEVELS = 30;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const CLOUD_PER_STAR = 15;

export function newCloud() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const cloudLevel = (s) => Math.max(0, Math.min(CLOUD_LEVELS - 1, s.cloud?.level ?? 0));

export function acceptCloud(s, now) {
  const offer = s.cloud?.offer;
  if (!offer) return s;
  const s2 = shooWhale(s, now);
  return { ...s2, cloud: { ...(s2.cloud ?? newCloud()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declineCloud(s) {
  if (!s.cloud?.offer) return s;
  return { ...s, cloud: { ...s.cloud, offer: null } };
}

/** Gold for a Cloud Hop win: scales with the farm (your current crop and Plow). */
export function cloudReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * CLOUD_PER_STAR * n);
}

/** Back from Cloud Hop. result: { won, stars, falls, level }. */
export function finishCloud(s, result) {
  const d = s.cloud ?? newCloud();
  const won = result?.won === true;
  const gold = cloudReward(s, result ?? {});
  const level = cloudLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(CLOUD_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, whale: (s.disasters.beaten.whale || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    cloud: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'cloudReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}

// ---- Popcorn Pinball ------------------------------------------------------------------------------
// When the Popcorn Storm blows in, a card offers Popcorn Pinball
// (pinball-lab.html: flip a popcorn ball into the corn-pot bumpers to fill
// the popcorn bucket, in a frame over the farm, which waits). Yes stops
// the storm and wipes up its butter; Not now leaves it to tap as usual. A
// win pays gold by stars (roll-outs), counts as beating the storm, and
// opens the next level; leaving costs nothing.

/** How many levels Popcorn Pinball has. */
export const PINBALL_LEVELS = 15;
/** Reward: this many harvests of your current crop per star (1 to 3 for a win). */
export const PINBALL_PER_STAR = 15;

export function newPinball() {
  return { played: 0, level: 0, offer: null };
}

/** The level this farm plays next: the first it hasn't finished yet (the last, once all are). */
export const pinballLevel = (s) => Math.max(0, Math.min(PINBALL_LEVELS - 1, s.pinball?.level ?? 0));

export function acceptPinball(s, now) {
  const offer = s.pinball?.offer;
  if (!offer) return s;
  const s2 = shooPopcorn(s, now);
  return { ...s2, pinball: { ...(s2.pinball ?? newPinball()), offer: null, playing: { island: offer.island, at: now } } };
}

export function declinePinball(s) {
  if (!s.pinball?.offer) return s;
  return { ...s, pinball: { ...s.pinball, offer: null } };
}

/** Gold for a Popcorn Pinball win: scales with the farm (your current crop and Plow). */
export function pinballReward(s, { won = false, stars = 0 } = {}) {
  if (!won) return 0;
  const n = Math.max(1, Math.min(3, Math.floor(stars) || 1));
  return Math.round(harvestValue(activeCrop(s), s.plowLevel) * PINBALL_PER_STAR * n);
}

/** Back from Popcorn Pinball. result: { won, stars, misses, level }. */
export function finishPinball(s, result) {
  const d = s.pinball ?? newPinball();
  const won = result?.won === true;
  const gold = pinballReward(s, result ?? {});
  const level = pinballLevel(s);
  const next = won && (result?.level ?? level) >= level ? Math.min(PINBALL_LEVELS - 1, level + 1) : level;
  const beaten = won ? { ...s.disasters.beaten, popcorn: (s.disasters.beaten.popcorn || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    gold: s.gold + gold,
    pinball: { ...d, offer: null, playing: null, played: (d.played ?? 0) + 1, level: next },
    disasters: { ...s.disasters, beaten },
    events: [...s.events, { type: 'pinballReward', gold, won, stars: won ? Math.max(1, Math.min(3, result?.stars || 1)) : 0 }],
  };
}
