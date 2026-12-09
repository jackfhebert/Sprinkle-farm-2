// Sprinkle Farm v2 rules (docs/PRD-v2.md, milestones M2 + M3).
//
// Changes from the v1 port (js/v1/rules.js):
// - One farm that never resets: an archipelago of shaped islands
//   (js/farmgrowth.js) grown with "Grow Farm" instead of levels.
// - Crops grow by wall-clock timestamps, so they keep growing while the tab
//   is hidden or closed. Helpers and raiders only move while the game runs.
// - No Helper Revolution. Each helper costs more than the last, with a cap
//   that grows with the farm.
// - Helpers walk over land and bridges (shortest path) to the nearest job.
// - Raiders target one island, arriving from its sky edge. Spawn rates scale
//   with tiles owned; fox groups are capped at 8.
//
// Pure functions: state in, new state out. `now` (ms) and `rng` are passed
// in so tests can control time and chance.
import { ISLANDS, newFarm, grow, currentIsland, progressOf } from '../farmgrowth.js';

export const TILE = Object.freeze({ GRASS: 'GRASS', PLOWED: 'PLOWED', PLANTED: 'PLANTED' });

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
export const activeCrop = (plowLevel) => unlockedCrops(plowLevel).at(-1);
/** Plow level at which each crop unlocks: 1, 2, 3, 5, 7, 11 … 97. */
export const UNLOCK_PLOW = Object.freeze(CROP_ORDER.map((id) => {
  for (let p = 1; ; p++) if (activeCrop(p) === id) return p;
}));
export const harvestValue = (cropId, plowLevel) => (CROP_VALUES[cropId] ?? 10) * plowLevel;

// ---- Map -------------------------------------------------------------------

export const key = (x, y) => `${x},${y}`;
export const TOTAL_TILES = ISLANDS.reduce((n, isl) => n + isl.tiles.length, 0);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Which island each land tile belongs to. */
export const ISLAND_OF = new Map();
ISLANDS.forEach((isl, i) => isl.tiles.forEach(([x, y]) => ISLAND_OF.set(key(x, y), i)));

/** Bounding box of each island, for raider entry and exit. */
export const ISLAND_BOUNDS = ISLANDS.map((isl) => {
  const xs = isl.tiles.map((t) => t[0]);
  const ys = isl.tiles.map((t) => t[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
});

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
    tiles,             // key -> { x, y, type, cropType?, plantedAt? }
    helpers: [],
    foxes: [],
    burglars: [],
    harvested: 0,
    events: [],        // for the UI: island complete, bridge laid…
  };
}

export const tileCount = (s) => s.farm.land.size;
export const islandIndex = (s) => currentIsland(s.farm);
export const farmComplete = (s) => islandIndex(s) >= ISLANDS.length;
/** The island being grown, or the last one once the farm is complete. */
export const shownIsland = (s) => Math.min(islandIndex(s), ISLANDS.length - 1);
export const islandProgress = (s) => progressOf(s.farm, shownIsland(s));

export const hasCrop = (t) => t.type === TILE.PLANTED;
export const growth = (t, now) => (hasCrop(t) ? Math.min(1, Math.max(0, (now - t.plantedAt) / GROW_MS)) : 0);
export const isReady = (t, now) => hasCrop(t) && now - t.plantedAt >= GROW_MS;
export const walkable = (s, x, y) => s.farm.land.has(key(x, y)) || s.farm.bridges.has(key(x, y));

// ---- Costs -----------------------------------------------------------------

export const plowCost = (s) => Math.floor(PLOW_BASE * Math.pow(1.5, s.plowLevel - 1));
export const speedCost = (s) => Math.floor(SPEED_BASE * Math.pow(2, s.helperSpeedLevel - 1));
export const helperCost = (s) => Math.floor(HELPER_BASE * Math.pow(HELPER_GROWTH, s.helpers.length));
export const helperCap = (s) => Math.max(1, Math.floor(tileCount(s) / TILES_PER_HELPER));
/** Tiles per Grow Farm purchase: 3, rising slowly with the farm. */
export const landChunk = (s) => 3 + Math.floor(tileCount(s) / 100);

/**
 * Land is priced against "par": the crop and Plow level a player would
 * usually have at this farm size, with the crop ladder front-loaded (the Plow
 * climbs fast early, as in v1), reaching the last crop near the end. A chunk costs LAND_CYCLES harvests of the whole
 * farm at par. So land stays cheap early, steep later, and it keeps pace
 * with income however fast crops and Plow upgrades compound.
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

// ---- Player actions ----------------------------------------------------------

/** What working a tile does (a click, or a helper finishing a job). */
export function workTile(tile, plowLevel, now) {
  if (tile.type === TILE.GRASS) return { tile: { ...tile, type: TILE.PLOWED }, gold: 0, harvested: null };
  if (tile.type === TILE.PLOWED) {
    return { tile: { ...tile, type: TILE.PLANTED, cropType: activeCrop(plowLevel), plantedAt: now }, gold: 0, harvested: null };
  }
  if (isReady(tile, now)) {
    return {
      tile: { x: tile.x, y: tile.y, type: TILE.PLOWED },
      gold: harvestValue(tile.cropType, plowLevel),
      harvested: tile.cropType,
    };
  }
  return { tile, gold: 0, harvested: null }; // still growing
}

function applyWork(s, k, now) {
  const t = s.tiles[k];
  if (!t) return s;
  const r = workTile(t, s.plowLevel, now);
  if (r.tile === t) return s;
  return {
    ...s,
    tiles: { ...s.tiles, [k]: r.tile },
    gold: s.gold + r.gold,
    harvested: s.harvested + (r.harvested ? 1 : 0),
  };
}

export const clickTile = (s, x, y, now) => applyWork(s, key(x, y), now);

export function buyPlow(s) {
  const c = plowCost(s);
  return s.gold >= c ? { ...s, gold: s.gold - c, plowLevel: s.plowLevel + 1 } : s;
}

export function buySpeed(s) {
  const c = speedCost(s);
  return s.gold >= c ? { ...s, gold: s.gold - c, helperSpeedLevel: s.helperSpeedLevel + 1 } : s;
}

export const canHire = (s) => s.helpers.length < helperCap(s) && s.gold >= helperCost(s);

export function buyHelper(s) {
  if (!canHire(s)) return s;
  return { ...s, gold: s.gold - helperCost(s), helpers: [...s.helpers, makeHelper(0, 0)] };
}

export function makeHelper(x, y) {
  return { id: newId(), x, y, path: [], target: null, workTimer: 0 };
}

export const canGrow = (s) => !farmComplete(s) && s.gold >= landCost(s);

/**
 * Grow Farm: add the next few tiles to the current island (laying its bridge
 * first if it's new). Finishing an island pays a bonus. Adds events:
 * { type: 'bridge', island }, { type: 'island', island, bonus }.
 */
export function buyLand(s) {
  if (!canGrow(s)) return s;
  const cost = landCost(s);
  const before = islandIndex(s);
  const farm = { land: new Set(s.farm.land), bridges: new Set(s.farm.bridges) };
  const added = grow(farm, landChunk(s));
  const tiles = { ...s.tiles };
  const events = [...s.events];
  for (const a of added) {
    if (a.kind === 'land') tiles[a.key] = tileFromLand(a.key);
  }
  if (added.some((a) => a.kind === 'bridge')) events.push({ type: 'bridge', island: added.find((a) => a.kind === 'bridge').island });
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

export function scareFox(s, id) {
  const f = s.foxes.find((x) => x.id === id);
  if (!f) return s;
  return { ...s, foxes: s.foxes.filter((x) => x.id !== id), gold: s.gold + (f.isBaby ? BABY_FOX_BOUNTY : FOX_BOUNTY) };
}

export function catchBurglar(s, id) {
  if (!s.burglars.some((b) => b.id === id)) return s;
  return { ...s, burglars: s.burglars.filter((b) => b.id !== id), gold: s.gold + BURGLAR_BOUNTY };
}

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
 * A helper's next job: the nearest ready crop; if there are none anywhere,
 * the nearest grass; then the nearest plowed tile to plant (v1's priority,
 * but nearest instead of random). Tiles other helpers are heading for are
 * skipped. Returns { target: key, path } or null.
 */
export function findJob(s, h, now, claimed) {
  const [sx, sy] = nearestWalkable(s, h.x, h.y) ?? [0, 0];
  const anyReady = Object.values(s.tiles).some((t) => isReady(t, now) && !claimed.has(key(t.x, t.y)));
  const anyGrass = Object.values(s.tiles).some((t) => t.type === TILE.GRASS && !claimed.has(key(t.x, t.y)));
  const wanted = (t) => (anyReady ? isReady(t, now) : anyGrass ? t.type === TILE.GRASS : t.type === TILE.PLOWED);
  const path = search(s, sx, sy, (k) => {
    const t = s.tiles[k];
    return Boolean(t && !claimed.has(k) && wanted(t));
  });
  if (!path) return null;
  const end = path.length ? path.at(-1) : [sx, sy];
  // Start the walk from where the helper actually stands.
  return { target: key(end[0], end[1]), path: [[sx, sy], ...path] };
}

// ---- Simulation tick (every 100 ms while the game is visible) ---------------------

export const threatLevel = (s) => 1 + Math.floor(tileCount(s) / 40);
export const foxChance = (s) => 0.005 + threatLevel(s) * 5e-4;
export const burglarChance = (s) => 0.0016 + threatLevel(s) * 2e-4;
export const workTicks = (speedLevel) => Math.max(5, Math.floor(20 / speedLevel));
export const helperStep = (s) => 0.1 * s.helperSpeedLevel;

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

function foxGroupSize(s, family) {
  const tl = threatLevel(s);
  let n = family ? 6 : 1;
  if (tl > 5) n += (tl - 5) * (family ? 3 : 1);
  return Math.min(MAX_FOX_GROUP, n);
}

/** Crop tiles on island i. */
const cropsOn = (tiles, i) => Object.values(tiles).filter((t) => hasCrop(t) && ISLAND_OF.get(key(t.x, t.y)) === i);

function spawnRaiders(s, tiles, rng) {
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
          id: newId(),
          island,
          x: b.minX - 1 - i * 0.8,
          y: b.minY + Math.floor(rng() * (b.maxY - b.minY + 1)),
          exitX: b.minX - 2,
          targetX: null,
          targetY: null,
          eaten: 0,
          isLeaving: false,
          speed: 0.15 + rng() * 0.05,
          isBaby: family && i > 0,
        });
      }
    }
  }
  if (burglars.length === 0 && rng() < burglarChance(s) && crops.length) {
    const island = ISLAND_OF.get(key(...xy(pick(crops, rng))));
    const b = ISLAND_BOUNDS[island];
    burglars.push({
      id: newId(),
      island,
      x: b.maxX + 1,
      y: b.minY + Math.floor(rng() * (b.maxY - b.minY + 1)),
      exitX: b.maxX + 2,
      targetX: null,
      targetY: null,
      cropsTrampled: 0,
      isLeaving: false,
      speed: 0.1,
    });
  }
  return { foxes, burglars };
}

const xy = (t) => [t.x, t.y];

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
    }
  }
  return { keep: true, tiles };
}

export function tick(s, now, rng = Math.random) {
  let tiles = s.tiles;
  let gold = s.gold;
  let harvested = s.harvested;

  const { foxes, burglars } = spawnRaiders(s, tiles, rng);

  // Helpers.
  const claimed = new Set(s.helpers.map((h) => h.target).filter(Boolean));
  const helpers = [];
  for (const h0 of s.helpers) {
    const h = { ...h0 };
    if (h.workTimer > 0) {
      h.workTimer -= 1;
      if (h.workTimer === 0) {
        const t = tiles[h.target];
        if (t) {
          const r = workTile(t, s.plowLevel, now);
          if (r.tile !== t) {
            tiles = { ...tiles, [h.target]: r.tile };
            gold += r.gold;
            if (r.harvested) harvested += 1;
          }
        }
        claimed.delete(h.target);
        h.target = null;
      }
    } else {
      if (!h.target) {
        const job = findJob({ ...s, tiles }, h, now, claimed);
        if (job) {
          h.target = job.target;
          h.path = job.path;
          claimed.add(job.target);
        }
      }
      if (h.target) {
        let step = helperStep(s);
        while (step > 0 && h.path.length) {
          const [wx, wy] = h.path[0];
          const dx = wx - h.x, dy = wy - h.y;
          const d = Math.hypot(dx, dy);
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
        if (!h.path.length) h.workTimer = workTicks(s.helperSpeedLevel);
      }
    }
    helpers.push(h);
  }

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

  return { ...s, tiles, gold, harvested, helpers, foxes: foxesOut, burglars: burglarsOut };
}
