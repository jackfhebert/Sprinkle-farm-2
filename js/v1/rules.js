// Sprinkle Farm v1 rules, ported faithfully from the original game.
//
// Pure functions only: no DOM, no canvas, no clock. Every function takes a
// game state and returns a new one; randomness comes from an injected `rng`
// (defaults to Math.random) so tests can drive it. The numbers and quirks
// here match docs/PRD-v1.md; v2 changes (docs/PRD-v2.md §5–7) come later
// and should change these rules on purpose, with tests.

export const TILE = Object.freeze({
  GRASS: 'GRASS',
  PLOWED: 'PLOWED',
  PLANTED: 'PLANTED',
  GROWING: 'GROWING',
  READY: 'READY',
});

export const SHAPES = Object.freeze(['SQUARE', 'CIRCLE', 'STAR', 'TRIANGLE', 'USA', 'GLOBE']);

export const START_SIZE = 3;
export const TICK_MS = 100;
/** Growth per tick, in percent: 100% takes 200 ticks (20 s). */
export const GROWTH_PER_TICK = 0.5;

export const PLOW_BASE = 10;
export const LEVEL_BASE = 50;
export const HELPER_COST = 500;
export const SPEED_BASE = 200;

export const FOX_BOUNTY = 50;
export const BABY_FOX_BOUNTY = 20;
export const BURGLAR_BOUNTY = 100;

export const REVOLT_HELPERS = 10; // more than this many…
export const REVOLT_GOLD = 1e6;   // …while holding more than this much gold
export const REVOLT_MESSAGE =
  "THE HELPERS HAVE REVOLTED! They've taken your gold, your crops, and left for a better life!";

/** The 26 crops in unlock order, with v1 base values. */
export const CROP_VALUES = Object.freeze({
  SPRINKLE_TREE: 10,
  DONUT_BUSH: 25,
  CAKE_VINE: 60,
  LOLLIPOP_SUNFLOWER: 150,
  BROWNIE_TREE: 400,
  MACARON_MUSHROOM: 1e3,
  COOKIE_CACTUS: 2500,
  GUMDROP_FLOWER: 6e3,
  COTTON_CANDY_CLOUD: 15e3,
  JELLY_BEAN_STALK: 4e4,
  PRETZEL_PALM: 1e5,
  MARSHMALLOW_MOUND: 25e4,
  LICORICE_LADDER: 6e5,
  TAFFY_TULIP: 15e5,
  CARAMEL_CANE: 4e6,
  PEPPERMINT_PILLAR: 1e7,
  FUDGE_FERN: 25e6,
  SORBET_SHRUB: 6e7,
  TRUFFLE_TREE: 15e7,
  NOUGAT_NETTLE: 4e8,
  PRALINE_POPLAR: 1e9,
  SHERBET_SHELF: 25e8,
  MARZIPAN_MAPLE: 6e9,
  TOFFEE_THISTLE: 15e9,
  BRITTLE_BUSH: 4e10,
  GANACHE_GROVE: 1e11,
});
export const CROP_ORDER = Object.freeze(Object.keys(CROP_VALUES));

export function cropName(id) {
  return id.replace(/_/g, ' ').toLowerCase();
}

export function isPrime(n) {
  if (n <= 1) return false;
  for (let i = 2, r = Math.sqrt(n); i <= r; i++) if (n % i === 0) return false;
  return true;
}

/** Crops unlocked at a Plow level: one more for every prime ≤ plowLevel. */
export function unlockedCrops(plowLevel) {
  const out = [CROP_ORDER[0]];
  let tier = 0;
  for (let n = 2; n <= plowLevel; n++) {
    if (isPrime(n)) {
      tier++;
      if (CROP_ORDER[tier]) out.push(CROP_ORDER[tier]);
    }
  }
  return out;
}

/** v1 always plants the newest unlocked crop. */
export function activeCrop(plowLevel) {
  const list = unlockedCrops(plowLevel);
  return list[list.length - 1];
}

export function harvestValue(cropId, plowLevel) {
  return (cropId ? CROP_VALUES[cropId] : 10) * plowLevel;
}

// ---- Costs -------------------------------------------------------------

export const plowCost = (s) => Math.floor(PLOW_BASE * Math.pow(1.5, s.plowLevel - 1));
export const levelCost = (s) => Math.floor(LEVEL_BASE * Math.pow(2, s.unlockedLevel - 1));
export const helperCost = () => HELPER_COST;
export const speedCost = (s) => Math.floor(SPEED_BASE * Math.pow(2, s.helperSpeedLevel - 1));

// ---- Farm shapes ---------------------------------------------------------

const USA = [
  '      XXXXXXX      ',
  '    XXXXXXXXXXX    ',
  '  XXXXXXXXXXXXX    ',
  ' XXXXXXXXXXXXX     ',
  '   XXXX   XX       ',
];

// Three balloons.
const GLOBE = [
  '   XXXXX           XXXXX           XXXXX    ',
  '  XXXXXXX         XXXXXXX         XXXXXXX   ',
  ' XXXXXXXXX       XXXXXXXXX       XXXXXXXXX  ',
  'XXXXXXXXXXX     XXXXXXXXXXX     XXXXXXXXXXX ',
  ' XXXXXXXXX       XXXXXXXXX       XXXXXXXXX  ',
  '  XXXXXXX         XXXXXXX         XXXXXXX   ',
  '   XXXXX           XXXXX           XXXXX    ',
  '     X               X               X      ',
  '    XX              XX              XX      ',
  '   XXX             XXX             XXX      ',
  '   XX              XX              XX       ',
];

const wobble = (x, y) => (Math.sin(x * 0.8) + Math.cos(y * 0.8)) * 0.4;

function inBitmap(rows, x, y, size) {
  const r = y - Math.floor((size - rows.length) / 2);
  const c = x - Math.floor((size - rows[0].length) / 2);
  if (r < 0 || r >= rows.length || c < 0 || c >= rows[0].length) return false;
  return rows[r][c] === 'X';
}

/** Is grid cell (x, y) part of a `size`-square farm of the given shape? */
export function inShape(x, y, size, shape) {
  const mid = (size - 1) / 2;
  const dx = x - mid;
  const dy = y - mid;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const w = wobble(x, y);
  switch (shape) {
    case 'SQUARE':
      return Math.abs(dx) <= size / 2 + w && Math.abs(dy) <= size / 2 + w;
    case 'CIRCLE':
      return dist <= size / 2 + w;
    case 'TRIANGLE':
      return dy <= size / 2 + w && dy >= -size / 2 + Math.abs(dx) * 1.8 + w;
    case 'STAR': {
      const spike = Math.abs(Math.cos(Math.atan2(dy, dx) * 5)) * (size / 4);
      return dist <= size / 4 + spike + w;
    }
    case 'USA':
      return inBitmap(USA, x, y, size);
    case 'GLOBE':
      return inBitmap(GLOBE, x, y, size);
    default:
      return true;
  }
}

/** Shape and grid size for a level. Shapes cycle every six levels. */
export function levelLayout(level) {
  const shapeIndex = (level - 1) % SHAPES.length;
  const shape = SHAPES[shapeIndex];
  let size = START_SIZE + (level - 1);
  if (shape === 'USA') size = 15;
  else if (shape === 'GLOBE') size = 45;
  return { shapeIndex, shape, size };
}

export function makeTiles(size, shape) {
  const tiles = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inShape(x, y, size, shape)) {
        tiles.push({ id: `${x}-${y}`, x, y, type: TILE.GRASS, growthProgress: 0 });
      }
    }
  }
  return tiles;
}

// ---- State ---------------------------------------------------------------

let nextId = 1;
const newId = () => `e${nextId++}`;

export function newGame() {
  return {
    gold: 0,
    level: 1,
    unlockedLevel: 1,
    farmSize: START_SIZE,
    shapeIndex: 0,
    plowLevel: 1,
    helperSpeedLevel: 1,
    tiles: makeTiles(START_SIZE, 'SQUARE'),
    foxes: [],
    burglars: [],
    helpers: [],
    /** Set when the helpers revolt; the UI shows it and clears it. */
    message: null,
  };
}

export const shapeOf = (s) => SHAPES[s.shapeIndex];
export const tileAt = (tiles, x, y) => tiles.find((t) => t.x === x && t.y === y);
const hasCrop = (t) => t.type === TILE.PLANTED || t.type === TILE.GROWING || t.type === TILE.READY;

/**
 * What a click (or a helper finishing work) does to one tile.
 * Returns { tile, gold } where gold is what the action earned.
 */
export function workTile(tile, plowLevel) {
  if (tile.type === TILE.GRASS) return { tile: { ...tile, type: TILE.PLOWED }, gold: 0 };
  if (tile.type === TILE.PLOWED) {
    return {
      tile: { ...tile, type: TILE.PLANTED, cropType: activeCrop(plowLevel), growthProgress: 0 },
      gold: 0,
    };
  }
  if (tile.type === TILE.READY) {
    return {
      tile: { ...tile, type: TILE.PLOWED, growthProgress: 0 },
      gold: harvestValue(tile.cropType, plowLevel),
    };
  }
  return { tile, gold: 0 }; // planted / growing: nothing to do yet
}

export function clickTile(s, x, y) {
  const i = s.tiles.findIndex((t) => t.x === x && t.y === y);
  if (i === -1) return s;
  const { tile, gold } = workTile(s.tiles[i], s.plowLevel);
  if (tile === s.tiles[i]) return s;
  const tiles = s.tiles.slice();
  tiles[i] = tile;
  return { ...s, tiles, gold: s.gold + gold };
}

// ---- Shop ----------------------------------------------------------------

export function buyPlow(s) {
  const cost = plowCost(s);
  return s.gold >= cost ? { ...s, gold: s.gold - cost, plowLevel: s.plowLevel + 1 } : s;
}

/** Unlocks the next level. It does not switch to it. */
export function buyLevel(s) {
  const cost = levelCost(s);
  return s.gold >= cost ? { ...s, gold: s.gold - cost, unlockedLevel: s.unlockedLevel + 1 } : s;
}

export function buyHelper(s) {
  if (s.gold < HELPER_COST) return s;
  const mid = Math.floor(s.farmSize / 2);
  const helper = { id: newId(), x: mid, y: mid, targetX: null, targetY: null, speed: 0.1, workTimer: 0 };
  return { ...s, gold: s.gold - HELPER_COST, helpers: [...s.helpers, helper] };
}

export function buySpeed(s) {
  const cost = speedCost(s);
  return s.gold >= cost ? { ...s, gold: s.gold - cost, helperSpeedLevel: s.helperSpeedLevel + 1 } : s;
}

/**
 * Start (or restart) a level: a fresh all-grass farm of the level's shape.
 * As in v1, this also removes every fox, burglar and helper.
 */
export function startLevel(s, level) {
  const { shapeIndex, shape, size } = levelLayout(level);
  return {
    ...s,
    level,
    farmSize: size,
    shapeIndex,
    tiles: makeTiles(size, shape),
    foxes: [],
    burglars: [],
    helpers: [],
  };
}

export function scareFox(s, id) {
  const fox = s.foxes.find((f) => f.id === id);
  if (!fox) return s;
  return {
    ...s,
    foxes: s.foxes.filter((f) => f.id !== id),
    gold: s.gold + (fox.isBaby ? BABY_FOX_BOUNTY : FOX_BOUNTY),
  };
}

export function catchBurglar(s, id) {
  if (!s.burglars.some((b) => b.id === id)) return s;
  return { ...s, burglars: s.burglars.filter((b) => b.id !== id), gold: s.gold + BURGLAR_BOUNTY };
}

export const dismissMessage = (s) => ({ ...s, message: null });

// ---- Simulation tick (every 100 ms) ----------------------------------------

export const foxChance = (level) => 0.005 + level * 5e-4;
export const burglarChance = (level) => 0.0016 + level * 2e-4;
export const workTicks = (speedLevel) => Math.max(5, Math.floor(20 / speedLevel));

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

function stepToward(c, dist, step) {
  c.x += ((c.targetX - c.x) / dist) * step;
  c.y += ((c.targetY - c.y) / dist) * step;
}

/** Raiders (foxes and burglars) share one behaviour; only the limits differ. */
function moveRaider(r, tiles, { limit, countKey, exitDir, exitAt }, rng) {
  if (r.isLeaving) {
    r.x += exitDir * r.speed;
    return { keep: exitDir < 0 ? r.x > exitAt : r.x < exitAt, tiles };
  }
  if (r.targetX === null) {
    const crops = tiles.filter(hasCrop);
    if (crops.length > 0) {
      const t = pick(crops, rng);
      r.targetX = t.x;
      r.targetY = t.y;
    } else {
      r.isLeaving = true;
    }
  }
  if (r.targetX !== null) {
    const dx = r.targetX - r.x;
    const dy = r.targetY - r.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.1) {
      const i = tiles.findIndex((t) => t.x === r.targetX && t.y === r.targetY);
      if (i !== -1) {
        // v1 quirk: the raider "eats" its target even if someone else got
        // there first and it is already plowed.
        tiles = tiles.slice();
        tiles[i] = { ...tiles[i], type: TILE.PLOWED, growthProgress: 0 };
        r[countKey] += 1;
        r.targetX = null;
        r.targetY = null;
        if (r[countKey] >= limit) r.isLeaving = true;
      }
    } else {
      stepToward(r, dist, r.speed);
    }
  }
  return { keep: true, tiles };
}

export function tick(s, rng = Math.random) {
  // 1. Crops grow.
  let tiles = s.tiles.map((t) => {
    if (t.type !== TILE.PLANTED && t.type !== TILE.GROWING) return t;
    const growthProgress = Math.min(100, t.growthProgress + GROWTH_PER_TICK);
    return { ...t, growthProgress, type: growthProgress >= 100 ? TILE.READY : TILE.GROWING };
  });
  let gold = s.gold;

  // 2. The Helper Revolution.
  if (s.helpers.length > REVOLT_HELPERS && gold > REVOLT_GOLD) {
    return {
      ...s,
      gold: 0,
      helpers: [],
      foxes: [],
      burglars: [],
      tiles: s.tiles.map((t) => ({ ...t, type: TILE.GRASS, growthProgress: 0, cropType: undefined })),
      message: REVOLT_MESSAGE,
    };
  }

  // 3. Spawns: one fox group and one burglar at a time.
  const foxes = s.foxes.map((f) => ({ ...f }));
  const burglars = s.burglars.map((b) => ({ ...b }));
  if (foxes.length === 0 && rng() < foxChance(s.level)) {
    const family = rng() < 0.2;
    let count = family ? 6 : 1;
    if (s.level > 5) count += (s.level - 5) * (family ? 3 : 1);
    for (let i = 0; i < count; i++) {
      foxes.push({
        id: newId(),
        x: -1 - i * 0.8,
        y: Math.floor(rng() * s.farmSize),
        targetX: null,
        targetY: null,
        treesEaten: 0,
        isLeaving: false,
        speed: 0.15 + rng() * 0.05,
        isBaby: family && i > 0,
      });
    }
  }
  if (burglars.length === 0 && rng() < burglarChance(s.level)) {
    burglars.push({
      id: newId(),
      x: s.farmSize + 1,
      y: Math.floor(rng() * s.farmSize),
      targetX: null,
      targetY: null,
      goldStolen: 0, // v1 name; burglars destroy crops, they never take gold
      isLeaving: false,
      speed: 0.1,
    });
  }

  // 4. Helpers: harvest, else plow, else plant. They ignore raiders.
  const helpers = [];
  for (const h0 of s.helpers) {
    const h = { ...h0 };
    if (h.workTimer > 0) {
      h.workTimer -= 1;
      if (h.workTimer === 0) {
        const i = tiles.findIndex((t) => t.x === h.targetX && t.y === h.targetY);
        if (i !== -1) {
          const done = workTile(tiles[i], s.plowLevel);
          if (done.tile !== tiles[i]) {
            tiles = tiles.slice();
            tiles[i] = done.tile;
            gold += done.gold;
          }
        }
        h.targetX = null;
        h.targetY = null;
      }
    } else {
      if (h.targetX === null) {
        let choices = tiles.filter((t) => t.type === TILE.READY);
        if (choices.length === 0) choices = tiles.filter((t) => t.type === TILE.GRASS);
        if (choices.length === 0) choices = tiles.filter((t) => t.type === TILE.PLOWED);
        if (choices.length > 0) {
          const t = pick(choices, rng);
          h.targetX = t.x;
          h.targetY = t.y;
        }
      }
      if (h.targetX !== null) {
        const dx = h.targetX - h.x;
        const dy = h.targetY - h.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.1) h.workTimer = workTicks(s.helperSpeedLevel);
        else stepToward(h, dist, Math.min(dist, h.speed * s.helperSpeedLevel));
      }
    }
    helpers.push(h);
  }

  // 5. Foxes eat 2 crops (babies 1) and run off left.
  const foxesOut = [];
  for (const f of foxes) {
    const r = moveRaider(f, tiles, { limit: f.isBaby ? 1 : 2, countKey: 'treesEaten', exitDir: -1, exitAt: -2 }, rng);
    tiles = r.tiles;
    if (r.keep) foxesOut.push(f);
  }

  // 6. Burglars wreck 5 crops and run off right.
  const burglarsOut = [];
  for (const b of burglars) {
    const r = moveRaider(b, tiles, { limit: 5, countKey: 'goldStolen', exitDir: 1, exitAt: s.farmSize + 2 }, rng);
    tiles = r.tiles;
    if (r.keep) burglarsOut.push(b);
  }

  return { ...s, gold, tiles, foxes: foxesOut, burglars: burglarsOut, helpers };
}
