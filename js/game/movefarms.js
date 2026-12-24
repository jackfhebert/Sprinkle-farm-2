// Moving farms to another computer or web address. Saves live in the
// browser (localStorage), which belongs to one address on one computer, so
// moving means carrying the farms across by hand: a short code to copy here
// and paste there.
//
// The code doesn't carry the whole farm, just what matters to a child: each
// farmer's name and picture, how big the farm is, gold, the Plow and helper
// upgrades, helpers, the Candy Collection and the bonus-game levels. The
// land comes back as fresh grass (crops, moflins and the like start over),
// exactly as when a farm moves islands.
//
// Pure apart from the injected storage, so it's unit-tested.

import * as P from './players.js';
import * as Save from './save.js';
import * as G from './rules.js';
import { newFarm, grow } from '../farmgrowth.js';
import { layoutFor } from './strikefarm.js';

/** Every code starts with this (and the format's number). */
export const PREFIX = 'FARMS1-';
/** The bonus games with levels, in a fixed order (add new ones at the end). */
export const GAMES = ['cannons', 'invaders', 'ants', 'rescue', 'dash', 'gum', 'choc', 'crawl', 'bounce', 'blocks', 'cross', 'soda', 'maze', 'pipes', 'dragon', 'tower', 'whack', 'song', 'lull', 'toast', 'snack', 'glide', 'cloud', 'pinball', 'match', 'balloon', 'lander', 'jar', 'donut', 'rally', 'lemon', 'shove', 'surf', 'fog', 'hive', 'race'];
const LEVELS_OF = {
  cannons: G.CANNONS_LEVELS, invaders: G.INVADERS_LEVELS, ants: G.ANTS_LEVELS, rescue: G.RESCUE_LEVELS, dash: G.DASH_LEVELS,
  gum: G.GUM_LEVELS, choc: G.CHOC_LEVELS, crawl: G.CRAWL_LEVELS, bounce: G.BOUNCE_LEVELS, blocks: G.BLOCKS_LEVELS, cross: G.CROSS_LEVELS, soda: G.SODA_LEVELS, maze: G.MAZE_LEVELS, pipes: G.PIPES_LEVELS, dragon: G.DRAGON_LEVELS, tower: G.TOWER_LEVELS, whack: G.WHACK_LEVELS, song: G.SONG_LEVELS, lull: G.LULL_LEVELS, toast: G.TOAST_LEVELS, snack: G.SNACK_LEVELS, glide: G.GLIDE_LEVELS, cloud: G.CLOUD_LEVELS, pinball: G.PINBALL_LEVELS, match: G.MATCH_LEVELS, balloon: G.BALLOON_LEVELS, lander: G.LANDER_LEVELS, jar: G.JAR_LEVELS, donut: G.DONUT_LEVELS, rally: G.RALLY_LEVELS, lemon: G.LEMON_LEVELS, shove: G.SHOVE_LEVELS, surf: G.SURF_LEVELS, fog: G.FOG_LEVELS, hive: G.HIVE_LEVELS, race: G.RACE_LEVELS,
};

const int = (v, min = 0, max = Infinity) => (Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : min);
const trim = (a) => { while (a.length && !a.at(-1)) a.pop(); return a; };

/** One farmer, packed small: [name, picture, land, gold, plow, speed, helpers, harvested, strikes, levels, collection]. */
export function packFarm(player, s) {
  const candy = Math.max(0, P.CANDY_CHOICES.indexOf(player.candy));
  if (!s) return [player.name, candy];
  return [
    player.name, candy,
    s.farm.land.size, Math.floor(s.gold), s.plowLevel, s.helperSpeedLevel, s.helpers.length, s.harvested,
    s.strikes?.byDefault ? 1 : 0,
    trim(GAMES.map((k) => s[k]?.level ?? 0)),
    trim(G.CROP_ORDER.map((id) => s.collection?.[id] ?? 0)),
  ];
}

/** Read one packed farmer back: { name, candy, farm } (farm null for a farmer who hadn't started). */
export function unpackFarm(row) {
  if (!Array.isArray(row) || typeof row[0] !== 'string') return null;
  const name = P.cleanName(row[0]) || P.DEFAULT_NAME;
  const candy = P.CANDY_CHOICES[int(row[1], 0, P.CANDY_CHOICES.length - 1)];
  if (row.length <= 2) return { name, candy, farm: null };
  const levels = Array.isArray(row[9]) ? row[9] : [];
  const coll = Array.isArray(row[10]) ? row[10] : [];
  return {
    name, candy,
    farm: {
      land: int(row[2], 1), gold: int(row[3]), plow: int(row[4], 1, 1000), speed: int(row[5], 1, 1000),
      helpers: int(row[6], 0, 200), harvested: int(row[7]), strikes: row[8] === 1,
      levels: Object.fromEntries(GAMES.map((k, i) => [k, int(levels[i], 0, LEVELS_OF[k] - 1)])),
      collection: Object.fromEntries(G.CROP_ORDER.map((id, i) => [id, int(coll[i])]).filter(([, n]) => n > 0)),
    },
  };
}

// Text <-> code: JSON, as UTF-8 (names can have accents), in URL-safe base64.
function toBase64(text) {
  let bin = '';
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64(code) {
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** The code for every farm on this computer ('' if there are none). */
export function exportCode(storage = globalThis.localStorage) {
  const players = P.listPlayers(storage);
  if (!players.length) return '';
  const rows = players.map((p) => {
    G.useLayout(layoutFor(p.name));
    return packFarm(p, Save.load(storage, P.saveKeyFor(p.id)));
  });
  return PREFIX + toBase64(JSON.stringify(rows));
}

/** The farmers in a code: [{ name, candy, farm }], or null if it isn't one. Spaces and line breaks are fine. */
export function readCode(text) {
  const raw = String(text ?? '').replace(/\s+/g, '');
  const at = raw.indexOf(PREFIX);
  if (at < 0) return null;
  try {
    const rows = JSON.parse(fromBase64(raw.slice(at + PREFIX.length)));
    if (!Array.isArray(rows)) return null;
    const farms = rows.map(unpackFarm).filter(Boolean);
    return farms.length ? farms : null;
  } catch {
    return null;
  }
}

/** A fresh game state from an unpacked farm. */
export function buildFarm(f, name) {
  G.useLayout(layoutFor(name));
  const s = { ...G.newGame(), strikes: G.newStrikes(f.strikes, f.strikes) };
  const farm = newFarm();
  grow(farm, Math.max(0, f.land - farm.land.size));
  s.farm = farm;
  s.tiles = {};
  for (const k of farm.land) {
    const [x, y] = k.split(',').map(Number);
    s.tiles[k] = { x, y, type: G.TILE.GRASS };
  }
  s.gold = f.gold;
  s.plowLevel = f.plow;
  s.helperSpeedLevel = f.speed;
  s.harvested = f.harvested;
  s.collection = { ...f.collection };
  s.helpers = Array.from({ length: f.helpers }, () => G.makeHelper(0, 0));
  for (const k of GAMES) if (s[k]) s[k] = { ...s[k], level: f.levels[k] };
  return s;
}

/**
 * Bring the farms in a code onto this computer. A farmer with the same name
 * here gets the farm from the code (their old one here is replaced);
 * everyone else is added. Returns the names brought in, or null for a bad code.
 */
export function importCode(storage, text, now = Date.now()) {
  const farms = readCode(text);
  if (!farms) return null;
  const names = [];
  for (const f of farms) {
    const same = P.listPlayers(storage, now).find((p) => p.name.toLowerCase() === f.name.toLowerCase());
    const p = same ? P.updatePlayer(storage, same.id, { candy: f.candy }) : P.addPlayer(storage, f.name, f.candy, now);
    if (f.farm) Save.save(buildFarm(f.farm, f.name), now, storage, P.saveKeyFor(p.id));
    else Save.clear(storage, P.saveKeyFor(p.id));
    names.push(p.name);
  }
  return names;
}

/** Names in a code that are already farmers here (their farm here would be replaced). */
export function clashes(storage, text) {
  const here = new Set(P.listPlayers(storage).map((p) => p.name.toLowerCase()));
  return (readCode(text) ?? []).map((f) => f.name).filter((n) => here.has(n.toLowerCase()));
}
