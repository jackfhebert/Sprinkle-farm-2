// Saving and loading (PRD v2 §5 #1). The save is versioned JSON in
// localStorage. Foxes and burglars aren't saved (they'd only be mid-raid);
// helpers keep their spot but start fresh. Crops keep their planting time,
// so they carry on growing while the game is closed. Version 1 saves from
// before M5 load fine: the newer fields (collection, crop pick, sound,
// brambles, golden crops) just take their defaults.
import { newGame, makeHelper, TILE, ISLAND_OF, CROP_ORDER, GROW_MS, DISASTERS, PROP_IDS, MOFLIN_COLORS, MOFLIN_PER_COLOR, MOFLIN_ISLANDS, CANNONS_LEVELS, INVADERS_LEVELS, ANTS_LEVELS, RESCUE_LEVELS, DASH_LEVELS, GUM_LEVELS, CHOC_LEVELS, CRAWL_LEVELS, BOUNCE_LEVELS, BLOCKS_LEVELS, CROSS_LEVELS, SODA_LEVELS, MAZE_LEVELS, PIPES_LEVELS, DRAGON_LEVELS, TOWER_LEVELS, WHACK_LEVELS, SONG_LEVELS, LULL_LEVELS, TOAST_LEVELS, SNACK_LEVELS, GLIDE_LEVELS, CLOUD_LEVELS, PINBALL_LEVELS, MATCH_LEVELS, BALLOON_LEVELS, LANDER_LEVELS, JAR_LEVELS, DONUT_LEVELS, RALLY_LEVELS, LEMON_LEVELS, SHOVE_LEVELS, SURF_LEVELS, FOG_LEVELS, HIVE_LEVELS, RACE_LEVELS, key } from './rules.js';
import { ISLANDS, LAYOUT, newFarm, grow } from '../farmgrowth.js';
import { readFactory } from './factory.js';

export const SAVE_KEY = 'sprinkle-farm-v2';
export const SAVE_VERSION = 1;

const bridgeKeys = () => new Set(ISLANDS.flatMap((isl) => isl.bridge.map((b) => key(b.x, b.y))));

/** Compact tile rows: [x, y, type, …details]. */
function tileRow(t) {
  if (t.type === TILE.PLANTED) return [t.x, t.y, t.type, t.cropType, t.plantedAt, t.golden ? 1 : 0];
  if (t.type === TILE.BRAMBLE) {
    return [t.x, t.y, t.type, t.plantedAt, t.under ? [t.under.cropType, t.under.grown, t.under.golden ? 1 : 0] : 0];
  }
  // A gummy statue (left by a Gummy Monster) stays. Quake cracks don't: they'd
  // have closed up by themselves anyway.
  // So do Big Table props (a Snack Shack, a gold tractor...), statue-style.
  if (t.statue && t.prop) return t.text ? [t.x, t.y, t.type, 'statue', t.prop, t.text] : [t.x, t.y, t.type, 'statue', t.prop];
  if (t.statue) return [t.x, t.y, t.type, 'statue'];
  return [t.x, t.y, t.type];
}

export function serialize(s, now) {
  return JSON.stringify({
    v: SAVE_VERSION,
    savedAt: now,
    layout: LAYOUT,
    gold: s.gold,
    plowLevel: s.plowLevel,
    helperSpeedLevel: s.helperSpeedLevel,
    harvested: s.harvested,
    collection: s.collection,
    selectedCrop: s.selectedCrop,
    sound: s.sound,
    brambleTimer: s.brambleTimer,
    roundup: s.roundup ? { groups: s.roundup.groups, every: s.roundup.every, restUntil: s.roundup.restUntil, played: s.roundup.played } : undefined,
    lightson: s.lightson ? { burglars: s.lightson.burglars, every: s.lightson.every, restUntil: s.lightson.restUntil, played: s.lightson.played, cleared: s.lightson.cleared || undefined } : undefined,
    cannons: s.cannons?.played || s.cannons?.level ? { played: s.cannons.played, level: s.cannons.level } : undefined,
    invaders: s.invaders?.played || s.invaders?.level ? { played: s.invaders.played, level: s.invaders.level } : undefined,
    ants: s.ants?.played || s.ants?.level ? { played: s.ants.played, level: s.ants.level } : undefined,
    dash: s.dash?.played || s.dash?.level ? { played: s.dash.played, level: s.dash.level } : undefined,
    gum: s.gum?.played || s.gum?.level ? { played: s.gum.played, level: s.gum.level } : undefined,
    choc: s.choc?.played || s.choc?.level ? { played: s.choc.played, level: s.choc.level } : undefined,
    crawl: s.crawl?.played || s.crawl?.level ? { played: s.crawl.played, level: s.crawl.level } : undefined,
    bounce: s.bounce?.played || s.bounce?.level ? { played: s.bounce.played, level: s.bounce.level } : undefined,
    blocks: s.blocks?.played || s.blocks?.level ? { played: s.blocks.played, level: s.blocks.level } : undefined,
    cross: s.cross?.played || s.cross?.level ? { played: s.cross.played, level: s.cross.level } : undefined,
    soda: s.soda?.played || s.soda?.level ? { played: s.soda.played, level: s.soda.level } : undefined,
    maze: s.maze?.played || s.maze?.level ? { played: s.maze.played, level: s.maze.level } : undefined,
    pipes: s.pipes?.played || s.pipes?.level ? { played: s.pipes.played, level: s.pipes.level } : undefined,
    dragon: s.dragon?.played || s.dragon?.level ? { played: s.dragon.played, level: s.dragon.level } : undefined,
    tower: s.tower?.played || s.tower?.level ? { played: s.tower.played, level: s.tower.level } : undefined,
    whack: s.whack?.played || s.whack?.level ? { played: s.whack.played, level: s.whack.level } : undefined,
    song: s.song?.played || s.song?.level ? { played: s.song.played, level: s.song.level } : undefined,
    lull: s.lull?.played || s.lull?.level ? { played: s.lull.played, level: s.lull.level } : undefined,
    toast: s.toast?.played || s.toast?.level ? { played: s.toast.played, level: s.toast.level } : undefined,
    snack: s.snack?.played || s.snack?.level ? { played: s.snack.played, level: s.snack.level } : undefined,
    glide: s.glide?.played || s.glide?.level ? { played: s.glide.played, level: s.glide.level } : undefined,
    cloud: s.cloud?.played || s.cloud?.level ? { played: s.cloud.played, level: s.cloud.level } : undefined,
    pinball: s.pinball?.played || s.pinball?.level ? { played: s.pinball.played, level: s.pinball.level } : undefined,
    match: s.match?.played || s.match?.level ? { played: s.match.played, level: s.match.level } : undefined,
    balloon: s.balloon?.played || s.balloon?.level ? { played: s.balloon.played, level: s.balloon.level } : undefined,
    lander: s.lander?.played || s.lander?.level ? { played: s.lander.played, level: s.lander.level } : undefined,
    lemon: s.lemon?.played || s.lemon?.level ? { played: s.lemon.played, level: s.lemon.level } : undefined,
    shove: s.shove?.played || s.shove?.level ? { played: s.shove.played, level: s.shove.level } : undefined,
    surf: s.surf?.played || s.surf?.level ? { played: s.surf.played, level: s.surf.level } : undefined,
    fog: s.fog?.played || s.fog?.level ? { played: s.fog.played, level: s.fog.level } : undefined,
    hive: s.hive?.played || s.hive?.level ? { played: s.hive.played, level: s.hive.level } : undefined,
    race: s.race?.played || s.race?.level ? { played: s.race.played, level: s.race.level } : undefined,
    rally: s.rally?.played || s.rally?.level ? { played: s.rally.played, level: s.rally.level } : undefined,
    donut: s.donut?.played || s.donut?.level ? { played: s.donut.played, level: s.donut.level } : undefined,
    jar: s.jar?.played || s.jar?.level ? { played: s.jar.played, level: s.jar.level } : undefined,
    rescue: s.rescue?.played || s.rescue?.level ? { played: s.rescue.played, level: s.rescue.level } : undefined,
    pets: s.pets || undefined,
    moflins: s.moflins?.length ? s.moflins.map((m) => [m.color, m.x, m.y]) : undefined,
    factory: s.factory?.on || s.factory?.done ? { ...s.factory, order: undefined } : undefined,
    disasters: s.disasters ? { random: s.disasters.random === true, wait: s.disasters.wait, beaten: s.disasters.beaten } : undefined,
    tiles: Object.values(s.tiles).map(tileRow),
    bridges: [...s.farm.bridges],
    helpers: s.helpers.map((h) => {
      const row = [Math.round(h.x), Math.round(h.y)];
      // A Big Table deal (or a strike) goes along with the helper.
      const deal = {};
      if (h.striking) deal.striking = true;
      if (h.pace && h.pace !== 1) deal.pace = h.pace;
      if (h.wage) deal.wage = h.wage;
      if (h.hat) deal.hat = true;
      if (h.boss) deal.boss = true;
      if (h.sing) deal.sing = true;
      if (h.mood) deal.mood = h.mood;
      if (h.robot) { deal.robot = true; deal.until = h.until; }
      return Object.keys(deal).length ? [...row, deal] : row;
    }),
    // Helper ids are made fresh on load, so the striking crew is saved by place in the list.
    strikes: s.strikes ? {
      on: s.strikes.on, byDefault: s.strikes.byDefault === true, wait: s.strikes.wait, payIn: s.strikes.payIn,
      crew: s.strikes.crew ? s.strikes.crew.map((id) => s.helpers.findIndex((h) => h.id === id)).filter((i) => i >= 0) : null,
    } : undefined,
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
  s.sound = data.sound !== false;
  s.selectedCrop = CROP_ORDER.includes(data.selectedCrop) ? data.selectedCrop : null;
  s.brambleTimer = Math.floor(num(data.brambleTimer, 1, s.brambleTimer));
  if (data.lightson && typeof data.lightson === 'object') {
    s.lightson = {
      ...s.lightson,
      burglars: Math.floor(num(data.lightson.burglars, 0, 0)),
      every: [2, 3].includes(data.lightson.every) ? data.lightson.every : s.lightson.every,
      restUntil: num(data.lightson.restUntil, 0, 0),
      played: Math.floor(num(data.lightson.played, 0, 0)),
      cleared: data.lightson.cleared === true,
    };
  }
  if (data.cannons && typeof data.cannons === 'object') {
    s.cannons = {
      ...s.cannons,
      played: Math.floor(num(data.cannons.played, 0, 0)),
      level: Math.min(CANNONS_LEVELS - 1, Math.floor(num(data.cannons.level, 0, 0))),
    };
  }
  if (data.invaders && typeof data.invaders === 'object') {
    s.invaders = {
      ...s.invaders,
      played: Math.floor(num(data.invaders.played, 0, 0)),
      level: Math.min(INVADERS_LEVELS - 1, Math.floor(num(data.invaders.level, 0, 0))),
    };
  }
  if (data.ants && typeof data.ants === 'object') {
    s.ants = {
      ...s.ants,
      played: Math.floor(num(data.ants.played, 0, 0)),
      level: Math.min(ANTS_LEVELS - 1, Math.floor(num(data.ants.level, 0, 0))),
    };
  }
  if (data.dash && typeof data.dash === 'object') {
    s.dash = {
      ...s.dash,
      played: Math.floor(num(data.dash.played, 0, 0)),
      level: Math.min(DASH_LEVELS - 1, Math.floor(num(data.dash.level, 0, 0))),
    };
  }
  if (data.gum && typeof data.gum === 'object') {
    s.gum = {
      ...s.gum,
      played: Math.floor(num(data.gum.played, 0, 0)),
      level: Math.min(GUM_LEVELS - 1, Math.floor(num(data.gum.level, 0, 0))),
    };
  }
  if (data.choc && typeof data.choc === 'object') {
    s.choc = {
      ...s.choc,
      played: Math.floor(num(data.choc.played, 0, 0)),
      level: Math.min(CHOC_LEVELS - 1, Math.floor(num(data.choc.level, 0, 0))),
    };
  }
  if (data.crawl && typeof data.crawl === 'object') {
    s.crawl = {
      ...s.crawl,
      played: Math.floor(num(data.crawl.played, 0, 0)),
      level: Math.min(CRAWL_LEVELS - 1, Math.floor(num(data.crawl.level, 0, 0))),
    };
  }
  for (const [k, n] of [['bounce', BOUNCE_LEVELS], ['blocks', BLOCKS_LEVELS], ['cross', CROSS_LEVELS], ['soda', SODA_LEVELS], ['maze', MAZE_LEVELS], ['pipes', PIPES_LEVELS], ['dragon', DRAGON_LEVELS], ['tower', TOWER_LEVELS], ['whack', WHACK_LEVELS], ['song', SONG_LEVELS], ['lull', LULL_LEVELS], ['toast', TOAST_LEVELS], ['snack', SNACK_LEVELS], ['glide', GLIDE_LEVELS], ['cloud', CLOUD_LEVELS], ['pinball', PINBALL_LEVELS], ['match', MATCH_LEVELS], ['balloon', BALLOON_LEVELS], ['lander', LANDER_LEVELS], ['jar', JAR_LEVELS], ['donut', DONUT_LEVELS], ['rally', RALLY_LEVELS], ['lemon', LEMON_LEVELS], ['shove', SHOVE_LEVELS], ['surf', SURF_LEVELS], ['fog', FOG_LEVELS], ['hive', HIVE_LEVELS], ['race', RACE_LEVELS]]) {
    if (data[k] && typeof data[k] === 'object') {
      s[k] = { ...s[k], played: Math.floor(num(data[k].played, 0, 0)), level: Math.min(n - 1, Math.floor(num(data[k].level, 0, 0))) };
    }
  }
  if (data.rescue && typeof data.rescue === 'object') {
    s.rescue = {
      ...s.rescue,
      played: Math.floor(num(data.rescue.played, 0, 0)),
      level: Math.min(RESCUE_LEVELS - 1, Math.floor(num(data.rescue.level, 0, 0))),
    };
  }
  if (data.roundup && typeof data.roundup === 'object') {
    s.roundup = {
      ...s.roundup,
      groups: Math.floor(num(data.roundup.groups, 0, 0)),
      every: [2, 3].includes(data.roundup.every) ? data.roundup.every : s.roundup.every,
      restUntil: num(data.roundup.restUntil, 0, 0),
      played: Math.floor(num(data.roundup.played, 0, 0)),
    };
  }
  s.collection = {};
  if (data.collection && typeof data.collection === 'object') {
    for (const id of CROP_ORDER) {
      const n = data.collection[id];
      if (Number.isFinite(n) && n > 0) s.collection[id] = Math.floor(n);
    }
  }

  const tiles = {};
  for (const row of data.tiles) {
    if (!Array.isArray(row)) continue;
    const [x, y, type] = row;
    const k = key(x, y);
    if (!ISLAND_OF.has(k)) continue; // not part of any island: ignore
    if (type === TILE.PLANTED && CROP_ORDER.includes(row[3]) && Number.isFinite(row[4])) {
      tiles[k] = { x, y, type, cropType: row[3], plantedAt: row[4] };
      if (row[5]) tiles[k].golden = true;
    } else if (type === TILE.BRAMBLE && Number.isFinite(row[3])) {
      const u = row[4];
      const under = Array.isArray(u) && CROP_ORDER.includes(u[0]) && Number.isFinite(u[1])
        ? { cropType: u[0], grown: Math.min(GROW_MS, Math.max(0, u[1])), golden: Boolean(u[2]) }
        : null;
      tiles[k] = { x, y, type, plantedAt: row[3], under };
    } else if (type === TILE.PLOWED) {
      tiles[k] = { x, y, type };
    } else if (row[3] === 'statue') {
      tiles[k] = { x, y, type: TILE.GRASS, statue: true };
      if (PROP_IDS.includes(row[4])) {
        tiles[k].prop = row[4];
        if (typeof row[5] === 'string' && row[5]) tiles[k].text = row[5].replace(/[^A-Za-z]/g, '').slice(0, 12);
      }
    } else {
      tiles[k] = { x, y, type: TILE.GRASS };
    }
  }
  // The starting square is always there.
  for (const k of s.farm.land) if (!tiles[k]) tiles[k] = s.tiles[k];
  s.tiles = tiles;
  const BRIDGE_KEYS = bridgeKeys();
  s.farm = {
    land: new Set(Object.keys(tiles)),
    bridges: new Set((data.bridges ?? []).filter((k) => BRIDGE_KEYS.has(k))),
  };
  // A farm saved on other islands (the farm switched to the coffee islands,
  // or back): it keeps its size, regrown as fresh grass on these islands.
  // Gold, upgrades, helpers and the Candy Collection all stay.
  const moved = (data.layout ?? 'candy') !== LAYOUT;
  if (moved) {
    const farm = newFarm();
    grow(farm, Math.max(0, data.tiles.length - farm.land.size));
    s.farm = farm;
    s.tiles = {};
    for (const k of farm.land) {
      const [x, y] = k.split(',').map(Number);
      s.tiles[k] = { x, y, type: TILE.GRASS };
    }
    s.events = [{ type: 'moved', island: ISLANDS[Math.min(ISLANDS.length - 1, 1)].shape.name }];
  }
  const MOODS = ['delighted', 'happy', 'okay', 'grumbly', 'angry'];
  s.helpers = (data.helpers ?? []).filter(Array.isArray).map(([x, y, deal]) => {
    const h = moved ? makeHelper(0, 0) : makeHelper(num(x, -1e3, 0), num(y, -1e3, 0));
    if (deal && typeof deal === 'object') {
      if (deal.striking === true) h.striking = true;
      if (Number.isFinite(deal.pace)) h.pace = Math.max(0.3, Math.min(2, deal.pace));
      if (Number.isFinite(deal.wage)) h.wage = Math.max(0, Math.min(20, deal.wage));
      if (deal.hat === true) h.hat = true;
      if (deal.boss === true) h.boss = true;
      if (deal.sing === true) h.sing = true;
      if (MOODS.includes(deal.mood)) h.mood = deal.mood;
      if (deal.robot === true && Number.isFinite(deal.until)) { h.robot = true; h.until = deal.until; }
    }
    return h;
  });
  s.pets = Math.floor(num(data.pets, 0, 0));
  // Moflins: where each was (up to two of each colour, on land); any missing turn up again.
  s.moflins = [];
  if (Array.isArray(data.moflins)) {
    for (const row of data.moflins) {
      if (!Array.isArray(row)) continue;
      const [color, x, y] = row;
      if (!MOFLIN_COLORS.includes(color) || s.moflins.filter((m) => m.color === color).length >= MOFLIN_PER_COLOR) continue;
      if (s.moflins.length >= MOFLIN_ISLANDS.length) break;
      if (!Number.isInteger(x) || !Number.isInteger(y) || !s.farm.land.has(key(x, y))) continue;
      s.moflins.push({ color, x, y, px: x, py: y, movedAt: 0, next: 0 });
    }
  }
  s.factory = readFactory(data.factory, CROP_ORDER);
  const dz = data.disasters;
  if (dz && typeof dz === 'object') {
    const beaten = {};
    for (const kind of DISASTERS) beaten[kind] = Math.floor(num(dz.beaten?.[kind], 0, 0));
    s.disasters = { random: dz.random === true, wait: Math.floor(num(dz.wait, 1, s.disasters.wait)), beaten };
  }
  const st = data.strikes;
  if (st && typeof st === 'object') {
    const crew = Array.isArray(st.crew) ? st.crew.filter((i) => Number.isInteger(i) && s.helpers[i]?.striking).map((i) => s.helpers[i].id) : null;
    s.strikes = {
      ...s.strikes,
      on: st.on === true,
      byDefault: st.byDefault === true,
      wait: Math.floor(num(st.wait, 1, s.strikes.wait)),
      payIn: Math.floor(num(st.payIn, 1, s.strikes.payIn)),
      crew: crew?.length ? crew : null,
    };
  }
  // A strike with nobody left on it is over.
  if (!s.strikes.crew) s.helpers.forEach((h) => { delete h.striking; });
  return s;
}

/**
 * localStorage wrapper; storage is injectable for tests. key picks whose
 * farm (players.js saveKeyFor); it defaults to the single pre-players save.
 */
export function load(storage = globalThis.localStorage, key = SAVE_KEY) {
  try {
    const text = storage?.getItem(key);
    return text ? deserialize(text) : null;
  } catch {
    return null;
  }
}

export function save(s, now, storage = globalThis.localStorage, key = SAVE_KEY) {
  try {
    storage?.setItem(key, serialize(s, now));
    return true;
  } catch {
    return false; // storage full or blocked: keep playing
  }
}

/** Mini games whose progress is { played, level }: both only ever go up. */
export const MINI_GAMES = Object.freeze(['cannons', 'invaders', 'ants', 'dash', 'gum', 'choc', 'crawl', 'bounce', 'blocks', 'cross', 'soda',
  'maze', 'pipes', 'dragon', 'tower', 'whack', 'song', 'lull', 'toast', 'snack', 'glide', 'cloud', 'pinball', 'match', 'balloon',
  'lander', 'lemon', 'rally', 'donut', 'jar', 'rescue', 'shove', 'surf', 'fog', 'hive', 'race']);

const most = (a, b) => Math.max(Number(a) || 0, Number(b) || 0);
const mostOf = (a = {}, b = {}) => {
  const out = { ...a };
  for (const k of Object.keys(b)) out[k] = most(a[k], b[k]);
  return out;
};

/**
 * Progress never goes backwards. base is the farm to keep (its gold, crops
 * and helpers); anything in other that only ever goes up and is further
 * along there is kept too: mini game levels, disasters beaten, the Candy
 * Collection, Plow and helper speed, harvests, Candy Factory orders, and
 * land (a bigger farm brings its islands and tiles along).
 */
export function keepProgress(base, other) {
  if (!other) return base;
  const s = { ...base };
  for (const k of MINI_GAMES) {
    if (!other[k]) continue;
    s[k] = { ...(base[k] ?? other[k]), played: most(base[k]?.played, other[k].played), level: most(base[k]?.level, other[k].level) };
  }
  s.plowLevel = most(base.plowLevel, other.plowLevel) || 1;
  s.helperSpeedLevel = most(base.helperSpeedLevel, other.helperSpeedLevel) || 1;
  s.harvested = most(base.harvested, other.harvested);
  s.collection = mostOf(base.collection, other.collection);
  if (base.disasters && other.disasters) s.disasters = { ...base.disasters, beaten: mostOf(base.disasters.beaten, other.disasters.beaten) };
  if ((other.factory?.done ?? 0) > (base.factory?.done ?? 0)) s.factory = { ...other.factory, on: base.factory?.on ?? other.factory.on };
  if (other.farm && base.farm && other.farm.land.size > base.farm.land.size) {
    s.farm = other.farm;
    s.tiles = other.tiles;
  }
  return s;
}

/**
 * The same farm open in two tabs (or windows): a tab left open in the
 * background used to keep auto-saving its old farm over the new one, so the
 * farm kept going back to where that tab was. Each tab remembers the save
 * text it last read or wrote (mine); if the stored save is something else,
 * another tab has saved since.
 */
export function savedElsewhere(stored, mine) {
  return stored != null && mine != null && stored !== mine;
}

function readStored(storage, key) {
  let stored = null;
  try { stored = storage?.getItem(key) ?? null; } catch { /* blocked */ }
  let farm = null;
  try { farm = stored ? deserialize(stored) : null; } catch { /* unreadable */ }
  return { stored, farm };
}

/**
 * Save this tab's farm without losing anything another tab saved since
 * (mine: the text this tab last read or wrote). A tab in the background
 * leaves the other tab's save alone (it catches up when it's back, see
 * catchUp); the tab being played keeps its own farm and the other's
 * progress, whichever is further along. Returns { state, ok, text }: state
 * is the farm to play on, text the save as it now stands (the next mine).
 */
export function saveFarm(s, now, mine, { hidden = false } = {}, storage = globalThis.localStorage, key = SAVE_KEY) {
  const { stored, farm } = readStored(storage, key);
  let state = s;
  if (savedElsewhere(stored, mine)) {
    if (hidden) return { state, ok: false, text: mine };
    state = keepProgress(s, farm);
  }
  let text;
  try {
    text = serialize(state, now);
    storage?.setItem(key, text);
  } catch {
    return { state, ok: false, text: mine }; // storage full or blocked: keep playing
  }
  return { state, ok: true, text };
}

/**
 * Coming back to a tab: if another tab saved the farm meanwhile, carry on
 * from that farm, keeping any progress that's further along here. Returns
 * { state, text }.
 */
export function catchUp(s, mine, storage = globalThis.localStorage, key = SAVE_KEY) {
  const { stored, farm } = readStored(storage, key);
  if (!savedElsewhere(stored, mine) || !farm) return { state: s, text: mine };
  // This farmer's settings (sound, the Big Table, the Candy Factory) stay as this tab set them.
  const base = {
    ...farm, sound: s.sound, events: [],
    strikes: { ...farm.strikes, on: s.strikes?.on ?? farm.strikes?.on, byDefault: s.strikes?.byDefault ?? farm.strikes?.byDefault },
    factory: { ...farm.factory, on: s.factory?.on ?? farm.factory?.on },
  };
  return { state: keepProgress(base, s), text: stored };
}

export function clear(storage = globalThis.localStorage, key = SAVE_KEY) {
  try { storage?.removeItem(key); } catch { /* ignore */ }
}
