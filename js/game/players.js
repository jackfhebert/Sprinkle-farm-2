// Farmers: one farm per player (PRD v2: shared family computer). Each player
// has a name and a favourite candy (their picture on the "Who's farming?"
// screen), and their own save under their own storage key. Pure apart from
// the injected storage, so it's unit-tested.
//
// A save from before players existed becomes the first player's farm,
// named "My farm" until someone renames it.

import { SAVE_KEY } from './save.js';

export const PLAYERS_KEY = 'sprinkle-farm-v2-players';
export const NAME_MAX = 16;
export const DEFAULT_NAME = 'My farm';
/** Candies to choose a picture from (the first few crops, all bright and easy to tell apart). */
export const CANDY_CHOICES = ['LOLLIPOP_SUNFLOWER', 'DONUT_BUSH', 'GUMDROP_FLOWER', 'COTTON_CANDY_CLOUD', 'SPRINKLE_TREE', 'MACARON_MUSHROOM', 'JELLY_BEAN_STALK', 'CAKE_VINE'];

/** Where a player's farm is saved. */
export const saveKeyFor = (id) => `${SAVE_KEY}:${id}`;

export const cleanName = (name) => String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

function read(storage) {
  try {
    const list = JSON.parse(storage?.getItem(PLAYERS_KEY) ?? 'null');
    if (!Array.isArray(list)) return null;
    return list.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
      .map((p) => ({ id: p.id, name: cleanName(p.name) || DEFAULT_NAME, candy: CANDY_CHOICES.includes(p.candy) ? p.candy : CANDY_CHOICES[0], created: p.created ?? 0 }));
  } catch {
    return null;
  }
}

function write(storage, list) {
  try { storage?.setItem(PLAYERS_KEY, JSON.stringify(list)); return true; } catch { return false; }
}

/**
 * All players, oldest first. The first call also adopts a save from before
 * players existed, so nobody's farm disappears.
 */
export function listPlayers(storage = globalThis.localStorage, now = Date.now()) {
  const list = read(storage);
  if (list) return list;
  let legacy = null;
  try { legacy = storage?.getItem(SAVE_KEY); } catch { /* blocked */ }
  if (!legacy) return [];
  const p = { id: newId(now), name: DEFAULT_NAME, candy: CANDY_CHOICES[0], created: now };
  try {
    storage.setItem(saveKeyFor(p.id), legacy);
    write(storage, [p]);
    storage.removeItem(SAVE_KEY);
  } catch {
    return [p]; // storage blocked: play on, nothing to tidy
  }
  return [p];
}

let counter = 0;
const newId = (now) => `p${now.toString(36)}${(counter++).toString(36)}`;

/** Add a player (blank names become "Farmer 2" and so on). Returns the player. */
export function addPlayer(storage, name, candy, now = Date.now()) {
  const list = listPlayers(storage, now);
  const p = {
    id: newId(now),
    name: cleanName(name) || `Farmer ${list.length + 1}`,
    candy: CANDY_CHOICES.includes(candy) ? candy : CANDY_CHOICES[list.length % CANDY_CHOICES.length],
    created: now,
  };
  write(storage, [...list, p]);
  return p;
}

/** Change a player's name and/or candy. */
export function updatePlayer(storage, id, { name, candy } = {}) {
  const list = listPlayers(storage).map((p) => (p.id !== id ? p : {
    ...p,
    name: name == null ? p.name : cleanName(name) || p.name,
    candy: CANDY_CHOICES.includes(candy) ? candy : p.candy,
  }));
  write(storage, list);
  return list.find((p) => p.id === id) ?? null;
}

/** Remove a player and their farm for good. */
export function removePlayer(storage, id) {
  write(storage, listPlayers(storage).filter((p) => p.id !== id));
  try { storage?.removeItem(saveKeyFor(id)); } catch { /* ignore */ }
}
