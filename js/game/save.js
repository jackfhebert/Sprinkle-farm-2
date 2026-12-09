// Saving and loading (PRD v2 §5 #1). The save is versioned JSON in
// localStorage. Foxes and burglars aren't saved (they'd only be mid-raid);
// helpers keep their spot but start fresh. Crops keep their planting time,
// so they carry on growing while the game is closed.
import { newGame, TILE, ISLAND_OF, key } from './rules.js';
import { ISLANDS } from '../farmgrowth.js';

export const SAVE_KEY = 'sprinkle-farm-v2';
export const SAVE_VERSION = 1;

const BRIDGE_KEYS = new Set(ISLANDS.flatMap((isl) => isl.bridge.map((b) => key(b.x, b.y))));

export function serialize(s, now) {
  return JSON.stringify({
    v: SAVE_VERSION,
    savedAt: now,
    gold: s.gold,
    plowLevel: s.plowLevel,
    helperSpeedLevel: s.helperSpeedLevel,
    harvested: s.harvested,
    tiles: Object.values(s.tiles).map((t) =>
      t.type === TILE.PLANTED ? [t.x, t.y, t.type, t.cropType, t.plantedAt] : [t.x, t.y, t.type]),
    bridges: [...s.farm.bridges],
    helpers: s.helpers.map((h) => [Math.round(h.x), Math.round(h.y)]),
  });
}

/**
 * Upgrade an older save to the current format. Add a step here whenever
 * SAVE_VERSION goes up. Returns null for saves we can't read.
 */
export function migrate(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.v === SAVE_VERSION) return data;
  return null;
}

const num = (v, min, fallback) => (Number.isFinite(v) && v >= min ? v : fallback);

/** Build a game state from save text, or null if it's missing or broken. */
export function deserialize(text) {
  let data;
  try {
    data = migrate(JSON.parse(text));
  } catch {
    return null;
  }
  if (!data || !Array.isArray(data.tiles)) return null;

  const s = newGame();
  s.gold = num(data.gold, 0, 0);
  s.plowLevel = Math.floor(num(data.plowLevel, 1, 1));
  s.helperSpeedLevel = Math.floor(num(data.helperSpeedLevel, 1, 1));
  s.harvested = Math.floor(num(data.harvested, 0, 0));

  const tiles = {};
  for (const row of data.tiles) {
    if (!Array.isArray(row)) continue;
    const [x, y, type, cropType, plantedAt] = row;
    const k = key(x, y);
    if (!ISLAND_OF.has(k)) continue; // not part of any island: ignore
    if (type === TILE.PLANTED && typeof cropType === 'string' && Number.isFinite(plantedAt)) {
      tiles[k] = { x, y, type, cropType, plantedAt };
    } else if (type === TILE.PLOWED) {
      tiles[k] = { x, y, type };
    } else {
      tiles[k] = { x, y, type: TILE.GRASS };
    }
  }
  // The starting square is always there.
  for (const k of s.farm.land) if (!tiles[k]) tiles[k] = s.tiles[k];
  s.tiles = tiles;
  s.farm = {
    land: new Set(Object.keys(tiles)),
    bridges: new Set((data.bridges ?? []).filter((k) => BRIDGE_KEYS.has(k))),
  };
  s.helpers = (data.helpers ?? []).filter(Array.isArray).map(([x, y]) => ({
    id: `h${Math.random().toString(36).slice(2, 9)}`, x: num(x, -1e3, 0), y: num(y, -1e3, 0), path: [], target: null, workTimer: 0,
  }));
  return s;
}

/** localStorage wrapper; storage is injectable for tests. */
export function load(storage = globalThis.localStorage) {
  try {
    const text = storage?.getItem(SAVE_KEY);
    return text ? deserialize(text) : null;
  } catch {
    return null;
  }
}

export function save(s, now, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SAVE_KEY, serialize(s, now));
    return true;
  } catch {
    return false; // storage full or blocked: keep playing
  }
}

export function clear(storage = globalThis.localStorage) {
  try { storage?.removeItem(SAVE_KEY); } catch { /* ignore */ }
}
