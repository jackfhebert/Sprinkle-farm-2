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
import { ISLANDS, newFarm, grow, currentIsland, progressOf, setLayout } from '../farmgrowth.js';
import { HAT_COST, FOREMAN_PAY, BREAK_LOSS } from '../strikelab/talk.js';

export const TILE = Object.freeze({ GRASS: 'GRASS', PLOWED: 'PLOWED', PLANTED: 'PLANTED', BRAMBLE: 'BRAMBLE' });

export const TICK_MS = 100;
export const GROW_MS = 20000;

export const PLOW_BASE = 10;
export const SPEED_BASE = 200;
export const HELPER_BASE = 500;
export const HELPER_GROWTH = 1.6;
export const TILES_PER_HELPER = 20;
/** A Grow Farm chunk costs about this many whole-farm harvests "at par". */
export const LAND_CYCLES = 3;
/** Shape of the par crop ladder over the farm: < 1 front-loads it. */
export const PAR_CURVE = 0.6;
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
});
export const CROP_ORDER = Object.freeze(Object.keys(CROP_VALUES));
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
    strikes: newStrikes(), // helper strikes, for some farmers (see "Helper strikes" below)
    disasters: newDisasters(), // the Disasters menu (see "Disasters" below)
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

export const plowCost = (s) => Math.floor(PLOW_BASE * Math.pow(1.5, s.plowLevel - 1));
export const speedCost = (s) => Math.floor(SPEED_BASE * Math.pow(2, s.helperSpeedLevel - 1));
export const helperCost = (s) => Math.floor(HELPER_BASE * Math.pow(HELPER_GROWTH, s.helpers.length));
export const helperCap = (s) => Math.max(1, Math.floor(tileCount(s) / TILES_PER_HELPER));
/** Tiles per Grow Farm purchase: 3, rising slowly with the farm. */
export const landChunk = (s) => 3 + Math.floor(tileCount(s) / 100);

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
  const u = Math.max(0, (tiles - start) / (TOTAL_TILES - start));
  const tier = Math.min(CROP_ORDER.length - 1, u ** PAR_CURVE * CROP_ORDER.length);
  const i = Math.floor(tier), f = tier - i;
  const j = Math.min(CROP_ORDER.length - 1, i + 1);
  const geo = (a, b) => a ** (1 - f) * b ** f;
  return geo(CROP_VALUES[CROP_ORDER[i]], CROP_VALUES[CROP_ORDER[j]]) * geo(UNLOCK_PLOW[i], UNLOCK_PLOW[j]);
}
export const landCost = (s) => Math.floor(LAND_CYCLES * tileCount(s) * parValue(tileCount(s)));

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
      const gold = harvestValue(tile.cropType, s.plowLevel, tile.golden);
      return {
        tile: { x, y, type: TILE.PLOWED },
        gold,
        event: { type: 'harvest', x, y, gold, crop: tile.cropType, golden: Boolean(tile.golden) },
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
  const next = { ...s, tiles: { ...s.tiles, [k]: r.tile }, gold: s.gold + r.gold, events: [...s.events, { ...r.event, by }] };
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
/** A tile nothing can grow on right now (a statue, or a crack still to mend). */
export const blocked = (t) => Boolean(t?.statue || t?.crack > 0);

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

export const canHire = (s) => s.helpers.length < helperCap(s) && s.gold >= helperCost(s);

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
    const bonus = ISLAND_BONUS_CHUNKS * landCost(next);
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
  (t) => t.crack > 0, // after a Sugarquake, everyone rushes to mend the cracks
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

/** Path toward the walkable tile nearest a raider (it may be over the sky). */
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
        tiles = { ...tiles, [k]: { x: t.x, y: t.y, type: TILE.PLOWED } };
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

/** Land tiles at an island's edge (a side open to the sky). */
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
// Helpers sleep from 7 in the evening until 6 in the morning, by the player's
// own clock: they nap where they stand (no farm work, no chasing raiders, no
// wages and no strikes), and get back to work in the morning. The farmer's
// own taps still work.

export const SLEEP_FROM = 19; // hour (local)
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

  const br = brambles(s, tiles, now, rng, events);
  tiles = br.tiles;

  const spawned = spawnRaiders(s, tiles, rng, events);
  let foxes = spawned.foxes;
  const roundup = countSwarm(s, spawned, now, rng, events);
  let burglars = spawned.burglars;
  const raiders = () => [...foxes, ...burglars];
  const blasted = new Set();
  const asleep = helpersAsleep(now);
  if (s.helpers.length && asleep !== Boolean(s.asleep)) events.push({ type: asleep ? 'helpersSleep' : 'helpersWake' });

  // Helpers.
  const claimed = new Set(s.helpers.map((h) => h.target).filter(Boolean));
  const helpers = [];
  for (const h0 of s.helpers) {
    const h = { ...h0 };
    if (h.striking) {
      // On strike: tools down, picket sign up, standing still.
      if (h.target) { claimed.delete(h.target); h.target = null; }
      h.workTimer = 0; h.path = []; h.chase = null;
      helpers.push(h);
      continue;
    }
    if (asleep) {
      // Bedtime: a nap right where they are.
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
        const cur = { ...s, tiles, gold, harvested, collection, events: [] };
        const done = applyWork(cur, h.target, now, rng, 'helper');
        tiles = done.tiles;
        gold = done.gold;
        harvested = done.harvested;
        collection = done.collection;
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

  return disasterTick({
    ...s, tiles, gold: st.gold, harvested, collection, helpers: st.helpers,
    foxes: foxesOut, burglars: burglarsOut,
    brambleTimer: br.timer, clock: s.clock + 1, events, roundup, strikes: st.strikes, asleep,
  }, now, rng);
}

// ---- Helper strikes (the Big Table) ----------------------------------------------
// Only on farms where strikes are switched on (the page decides, by name).
// With STRIKE_CREW or more helpers, every so often a crew of them goes on
// strike: they stop working until the player sits down at the Big Table
// (strike-lab) with them. The deal sets each one's pace (how hard they work),
// wage (paid every payday), and maybe a fancy hat or a Foreman's star. With
// no deal some quit; if the candle burns out, the whole crew leaves.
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
  if (!strikes.crew && helpers.length >= STRIKE_CREW) {
    strikes.wait -= 1;
    if (strikes.wait <= 0) {
      // Helpers without a deal yet (or with the oldest one) go first.
      const order = helpers.map((h, i) => [i, (h.dealAt ?? -1) + rng() * 0.5]).sort((a, b) => a[1] - b[1]);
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
 * offer: { raise, breaks, hats, foreman (seat or null), bonus } }.
 * Adds { type: 'strikeOver', kind, quit, cost, moods, skipped, raise }.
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
  };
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
    helpers.push({
      ...h,
      striking: false,
      pace: kind === 'deal' ? speed * (1 - breakLoss * offer.breaks) : speed,
      wage: kind === 'deal' ? offer.raise + (offer.foreman === seat ? FOREMAN_PAY : 0) : 0,
      hat: h.hat || (kind === 'deal' && offer.hats),
      boss: kind === 'deal' && offer.foreman === seat,
      mood: String(c.mood ?? 'okay'),
      dealAt: s.clock,
    });
  }
  const cost = kind === 'deal' ? Math.round(((offer.hats ? HAT_COST : 0) + offer.bonus * st.crew.length) * unit) : 0;
  const [lo, hi] = STRIKE_EVERY_TICKS;
  return {
    ...s,
    helpers,
    gold: Math.max(0, s.gold - cost),
    strikes: { ...st, crew: null, wait: Math.round(lo + (hi - lo) * rng()) },
    events: [...s.events, { type: 'strikeOver', kind, quit, cost, moods, skipped: result.skipped === true, raise: offer.raise }],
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

// ---- Disasters (the Disasters menu) ------------------------------------------------
// Silly candy disasters, in the spirit of the old city-builder ones. Anyone
// can set one off from the menu; with "random" switched on (off by default)
// one turns up every DISASTER_EVERY_TICKS. Each lasts under a minute and only
// touches some crops on one island: land, helpers and gold are never lost,
// and beating it pays a cleanup bonus.
//
//   ufo     a Gumdrop UFO beams up crops. Tap it UFO_HITS times and it drops
//           everything it took, ripe and golden.
//   quake   a Sugarquake cracks some tiles (crops tumble off). Mend each crack
//           (tap it, or helpers rush over); one hides a treasure chest.
//   monster a Gummy Monster stomps along one row squishing crops. Tap to feed
//           it MONSTER_FEED gummies and it curls up into a gummy statue.
//
// The disaster on now (s.disaster) isn't saved; the random switch, its timer,
// the beaten counts and statues are.

export const DISASTERS = Object.freeze(['ufo', 'quake', 'monster']);
export const DISASTER_NAMES = Object.freeze({ ufo: 'Gumdrop UFO', quake: 'Sugarquake', monster: 'Gummy Monster' });
export const DISASTER_EVERY_TICKS = [6 * MIN, 12 * MIN];
export const UFO_HITS = 10;
export const UFO_TAKE = 8;          // crops it can carry
export const UFO_STAY = 500;        // ticks before it heads home
export const UFO_SPEED = 0.15;      // tiles a tick
export const UFO_BEAM = 20;         // ticks to beam up one crop
export const QUAKE_CRACKS = 5;
export const CRACK_WORK = 3;        // taps (or helper jobs) to mend a crack
export const QUAKE_HEAL = 600;      // ticks before cracks close up by themselves
export const MONSTER_FEED = 12;
export const MONSTER_STEP = 0.05;   // tiles a tick
export const MONSTER_SQUISH = 12;   // most crops it squishes
export const MONSTER_WALK = 14;     // shortest walk, in tiles (about 28 s)
export const MAX_STATUES = 3;

const between = ([a, b], rng) => a + Math.floor(rng() * (b - a + 1));

export function newDisasters(random = false) {
  return { random, wait: DISASTER_EVERY_TICKS[0], beaten: { ufo: 0, quake: 0, monster: 0 } };
}

export const toggleRandomDisasters = (s) => ({ ...s, disasters: { ...s.disasters, random: !s.disasters.random } });
export const statueCount = (s) => Object.values(s.tiles).filter((t) => t.statue).length;

/** The island with the most crops (ties: the newest), else the newest one. */
function disasterIsland(s, tiles) {
  const last = shownIsland(s);
  let best = last;
  let most = 0;
  for (let i = last; i >= 0; i--) {
    const n = cropsOn(tiles, i).length;
    if (n > most) { most = n; best = i; }
  }
  return best;
}

const onIsland = (tiles, i) => Object.values(tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === i);
const ripeGolden = (x, y, cropType, now) => ({ x, y, type: TILE.PLANTED, cropType, plantedAt: now - GROW_MS, golden: true });

/** Set off a disaster (kind: 'ufo' | 'quake' | 'monster'); one at a time. */
export function startDisaster(s, kind, now, rng = Math.random) {
  if (s.disaster || !DISASTERS.includes(kind)) return s;
  const island = disasterIsland(s, s.tiles);
  const b = ISLAND_BOUNDS[island];
  const events = [...s.events, { type: 'disaster', kind, island }];
  const disasters = { ...s.disasters, wait: between(DISASTER_EVERY_TICKS, rng) };
  let tiles = s.tiles;
  let disaster;
  if (kind === 'ufo') {
    disaster = { kind, island, t: 0, x: b.minX - 3, y: b.minY - 3, phase: 'fly', target: null, beamT: 0, taken: [], hits: 0 };
  } else if (kind === 'quake') {
    const spots = onIsland(tiles, island).filter((t) => !blocked(t) && !isBramble(t));
    const crops = spots.filter(hasCrop).sort(() => rng() - 0.5);
    const rest = spots.filter((t) => !hasCrop(t)).sort(() => rng() - 0.5);
    const hit = [...crops, ...rest].slice(0, QUAKE_CRACKS);
    tiles = { ...tiles };
    const chestAt = Math.floor(rng() * hit.length);
    hit.forEach((t, i) => {
      if (hasCrop(t)) events.push({ type: 'tumble', x: t.x, y: t.y, crop: t.cropType });
      tiles[key(t.x, t.y)] = { x: t.x, y: t.y, type: TILE.GRASS, crack: CRACK_WORK, ...(i === chestAt ? { chest: true } : {}) };
    });
    events.push({ type: 'quake', island });
    disaster = { kind, island, t: 0, cracks: hit.map((t) => key(t.x, t.y)) };
  } else {
    // The row with the most crops on it.
    const rows = {};
    for (const t of onIsland(tiles, island)) rows[t.y] = (rows[t.y] || 0) + (hasCrop(t) ? 1 : 0);
    const ys = Object.keys(rows).map(Number);
    const y = ys.reduce((a, c) => (rows[c] > rows[a] ? c : a), ys[0] ?? b.minY);
    // It walks in from the left and out the right: at least MONSTER_WALK tiles, so there's time to feed it.
    const pad = Math.max(2, Math.ceil((MONSTER_WALK - (b.maxX - b.minX)) / 2));
    disaster = { kind, island, t: 0, x: b.minX - pad, y, toX: b.maxX + pad, fed: 0, squished: 0 };
  }
  return { ...s, tiles, events, disasters, disaster };
}

function endDisaster(s, beaten, extra = {}) {
  const d = s.disaster;
  const beatenCounts = beaten ? { ...s.disasters.beaten, [d.kind]: (s.disasters.beaten[d.kind] || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    disaster: null,
    disasters: { ...s.disasters, beaten: beatenCounts },
    events: [...s.events, { type: 'disasterOver', kind: d.kind, beaten, x: d.x, y: d.y, ...extra }],
  };
}

/** Tap the UFO: bonk! Enough bonks and it gives everything back. */
export function bonkUfo(s, now) {
  const d = s.disaster;
  if (d?.kind !== 'ufo' || d.phase === 'gone') return s;
  const hits = d.hits + 1;
  s = { ...s, disaster: { ...d, hits }, events: [...s.events, { type: 'bonk', x: d.x, y: d.y, left: UFO_HITS - hits }] };
  if (hits < UFO_HITS) return s;
  // Beaten: the crops come back, ripe and golden, onto empty spots nearby.
  const tiles = { ...s.tiles };
  const spots = onIsland(tiles, d.island)
    .filter((t) => (t.type === TILE.PLOWED || t.type === TILE.GRASS) && !blocked(t))
    .sort((a, b2) => (a.type === TILE.PLOWED ? 0 : 1) - (b2.type === TILE.PLOWED ? 0 : 1)
      || Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b2.x - d.x, b2.y - d.y));
  let back = 0;
  for (const c of d.taken) {
    const t = spots[back];
    if (!t) break;
    tiles[key(t.x, t.y)] = ripeGolden(t.x, t.y, c.cropType, now);
    back++;
  }
  const gold = chestValue(s);
  return endDisaster({ ...s, tiles, gold: s.gold + gold }, true, { gold, back });
}

/** Tap the Gummy Monster: feed it a gummy. Full up, it curls into a statue. */
export function feedMonster(s) {
  const d = s.disaster;
  if (d?.kind !== 'monster') return s;
  const fed = d.fed + 1;
  s = { ...s, disaster: { ...d, fed }, events: [...s.events, { type: 'munch', x: d.x, y: d.y, left: MONSTER_FEED - fed }] };
  if (fed < MONSTER_FEED) return s;
  const gold = chestValue(s);
  let tiles = s.tiles;
  let statue = null;
  if (statueCount(s) < MAX_STATUES) {
    const spot = onIsland(tiles, d.island)
      .filter((t) => !blocked(t) && !isBramble(t))
      .sort((a, b) => (hasCrop(a) - hasCrop(b)) || Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
    if (spot) {
      tiles = { ...tiles, [key(spot.x, spot.y)]: { x: spot.x, y: spot.y, type: TILE.GRASS, statue: true } };
      statue = { x: spot.x, y: spot.y };
    }
  }
  return endDisaster({ ...s, tiles, gold: s.gold + gold }, true, { gold, statue });
}

function moveToward(d, tx, ty, step) {
  const dx = tx - d.x;
  const dy = ty - d.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= step) return { x: tx, y: ty, there: true };
  return { x: d.x + (dx / dist) * step, y: d.y + (dy / dist) * step, there: false };
}

function ufoTick(s, now) {
  const d = { ...s.disaster, t: s.disaster.t + 1 };
  const b = ISLAND_BOUNDS[d.island];
  let tiles = s.tiles;
  const events = [];
  if (d.phase === 'beam') {
    const t = tiles[d.target];
    if (!t || !hasCrop(t)) { d.phase = 'fly'; d.target = null; }
    else if (--d.beamT <= 0) {
      tiles = { ...tiles, [d.target]: { x: t.x, y: t.y, type: TILE.PLOWED } };
      d.taken = [...d.taken, { cropType: t.cropType, golden: Boolean(t.golden) }];
      events.push({ type: 'beamed', x: t.x, y: t.y, crop: t.cropType });
      d.phase = 'fly'; d.target = null;
    }
  }
  if (d.phase === 'fly') {
    const full = d.taken.length >= UFO_TAKE || d.t >= UFO_STAY;
    if (!full && (!d.target || !hasCrop(tiles[d.target] ?? {}))) {
      const crops = cropsOn(tiles, d.island);
      const near = crops.sort((a, c) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(c.x - d.x, c.y - d.y))[0];
      d.target = near ? key(near.x, near.y) : null;
    }
    if (full || !d.target) { d.phase = 'leave'; d.target = null; }
    else {
      const t = tiles[d.target];
      const m = moveToward(d, t.x, t.y, UFO_SPEED);
      d.x = m.x; d.y = m.y;
      if (m.there) { d.phase = 'beam'; d.beamT = UFO_BEAM; events.push({ type: 'beam', x: t.x, y: t.y }); }
    }
  } else if (d.phase === 'leave') {
    const m = moveToward(d, b.maxX + 4, b.minY - 4, UFO_SPEED * 1.5);
    d.x = m.x; d.y = m.y;
    if (m.there) {
      const s2 = { ...s, tiles, disaster: d, events: [...s.events, ...events] };
      return endDisaster(s2, false, { lost: d.taken.length });
    }
  }
  return { ...s, tiles, disaster: d, events: [...s.events, ...events] };
}

function quakeTick(s) {
  const d = { ...s.disaster, t: s.disaster.t + 1 };
  const open = d.cracks.filter((k) => s.tiles[k]?.crack > 0);
  if (!open.length) return endDisaster({ ...s, disaster: d }, true, { gold: 0 });
  if (d.t < QUAKE_HEAL) return { ...s, disaster: d };
  // Time's up: the cracks close by themselves (the chest goes with them).
  const tiles = { ...s.tiles };
  for (const k of open) tiles[k] = { x: tiles[k].x, y: tiles[k].y, type: TILE.GRASS };
  return endDisaster({ ...s, tiles, disaster: d }, false, {});
}

function monsterTick(s) {
  const d = { ...s.disaster, t: s.disaster.t + 1, x: s.disaster.x + MONSTER_STEP };
  let tiles = s.tiles;
  const events = [];
  const k = key(Math.round(d.x), d.y);
  const t = tiles[k];
  if (t && hasCrop(t) && d.squished < MONSTER_SQUISH) {
    tiles = { ...tiles, [k]: { x: t.x, y: t.y, type: TILE.PLOWED } };
    d.squished += 1;
    events.push({ type: 'squish', x: t.x, y: t.y, crop: t.cropType });
  }
  const s2 = { ...s, tiles, disaster: d, events: [...s.events, ...events] };
  if (d.x >= d.toX) return endDisaster(s2, false, { lost: d.squished });
  return s2;
}

/** One tick of disasters: the one on now, or the random timer. */
export function disasterTick(s, now, rng = Math.random) {
  if (!s.disasters) return s;
  if (s.disaster) {
    if (s.disaster.kind === 'ufo') return ufoTick(s, now);
    if (s.disaster.kind === 'quake') return quakeTick(s);
    return monsterTick(s);
  }
  if (!s.disasters.random) return s;
  // Random ones only come when there are crops to fuss over.
  if (!Object.values(s.tiles).some(hasCrop)) return s;
  if (s.disasters.wait > 1) return { ...s, disasters: { ...s.disasters, wait: s.disasters.wait - 1 } };
  return startDisaster(s, pick(DISASTERS, rng), now, rng);
}
