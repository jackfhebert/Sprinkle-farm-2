// Farmers: one farm per player (PRD v2: shared family computer). Each player
// has a name and a favourite candy (their picture on the "Who's farming?"
// screen), and their own save under their own storage key. Pure apart from
// the injected storage, so it's unit-tested.
//
// A save from before players existed becomes the first player's farm,
// named "My farm" until someone renames it. Its save stays exactly where it
// was (the first player's farm simply uses the old key).

import { SAVE_KEY } from './save.js';

export const PLAYERS_KEY = 'sprinkle-farm-v2-players';
export const NAME_MAX = 16;
export const DEFAULT_NAME = 'My farm';
/** Candies to choose a picture from (the first few crops, all bright and easy to tell apart). */
export const CANDY_CHOICES = ['LOLLIPOP_SUNFLOWER', 'DONUT_BUSH', 'GUMDROP_FLOWER', 'COTTON_CANDY_CLOUD', 'SPRINKLE_TREE', 'MACARON_MUSHROOM', 'JELLY_BEAN_STALK', 'CAKE_VINE'];

/** The player adopted from a save made before players existed. */
export const LEGACY_ID = 'first';

/** Where a player's farm is saved (the adopted first farm keeps the old key). */
export const saveKeyFor = (id) => (id === LEGACY_ID ? SAVE_KEY : `${SAVE_KEY}:${id}`);

/** A farmer's card on the "Who's farming?" screen: its smallest width, and the gap between cards. */
export const CARD_MIN = 150;
export const CARD_GAP = 14;
/** The box's padding, both sides, plus the modal's margin. */
const PICKER_EDGE = 64 + 32;

/**
 * How many columns the "Who's farming?" screen uses for this many cards
 * (every farmer, plus "Add a farmer") on a screen this wide: more farmers,
 * more columns (about as wide as it's tall), but never more than fit.
 */
export function pickerColumns(cards, screenWidth) {
  const n = Math.max(1, Math.floor(cards) || 1);
  const want = n <= 3 ? n : Math.ceil(Math.sqrt(n * 1.5));
  const fit = Math.floor((screenWidth - PICKER_EDGE + CARD_GAP) / (CARD_MIN + CARD_GAP));
  return Math.max(1, Math.min(want, fit));
}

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
  // Adopt it in place: this player's farm *is* the old save, under the same
  // key, so nothing is copied or deleted and nothing can be lost on the way.
  const p = { id: LEGACY_ID, name: DEFAULT_NAME, candy: CANDY_CHOICES[0], created: now };
  write(storage, [p]);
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
