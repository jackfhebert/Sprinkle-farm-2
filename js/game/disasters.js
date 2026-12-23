// Disasters (the Disasters menu). Split out of rules.js, which re-exports
// everything here; it uses rules.js's helpers only inside functions (the two
// modules import each other).
import {
  TILE, GROW_MS, key, hasCrop, isBramble, isReady, blocked, chestValue, harvestValue, activeCrop,
  shownIsland, ISLAND_OF, ISLAND_BOUNDS, makeHelper,
} from './rules.js';
import { WAVE3, WAVE3_KINDS, start3, tick3, targets3, tap3 } from './disasters3.js';
export { WAVE3, WAVE3_KINDS, WAVE3_MESSES, hopAt, HOP_EVERY } from './disasters3.js';

const MIN = 600; // ticks in a minute of play
const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const cropsOn = (tiles, i) => Object.values(tiles).filter((t) => hasCrop(t) && ISLAND_OF.get(key(t.x, t.y)) === i);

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

export const DISASTERS = Object.freeze(['ufo', 'quake', 'monster', 'tornado', 'flood', 'meteor', 'snail', 'volcano', 'blob', 'robot', 'blizzard', 'storm', 'dino', ...WAVE3_KINDS]);
export const DISASTER_NAMES = Object.freeze({
  ufo: 'Gumdrop UFO', quake: 'Sugarquake', monster: 'Gummy Monster',
  tornado: 'Cotton Candy Tornado', flood: 'Chocolate Flood', meteor: 'Marshmallow Meteors',
  snail: 'Giant Hungry Snail', volcano: 'Soda Volcano', blob: 'Bubblegum Blob',
  robot: 'Gingerbread Robot', blizzard: 'Sprinkle Blizzard', storm: 'Lollipop Lightning Storm',
  dino: 'Dino Egg',
  ...Object.fromEntries(WAVE3_KINDS.map((k) => [k, WAVE3[k].name])),
});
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
  return { random, wait: DISASTER_EVERY_TICKS[0], beaten: Object.fromEntries(DISASTERS.map((k) => [k, 0])) };
}

export const toggleRandomDisasters = (s) => ({ ...s, disasters: { ...s.disasters, random: !s.disasters.random } });
/** Gummy statues (not Big Table props, which stand on tiles the same way). */
export const statueCount = (s) => Object.values(s.tiles).filter((t) => t.statue && !t.prop).length;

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

/** Set off a disaster (any of DISASTERS); one at a time. */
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
  } else if (kind !== 'monster') {
    const made = (START[kind] ?? ((o) => start3(kind, o)))({ s, tiles, island, b, rng, now, events });
    tiles = made.tiles ?? tiles;
    disaster = { kind, island, t: 0, ...made.disaster };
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
  // The Candy Pirates come with an offer: fire back from the candy cannon
  // (Candy Cannons, cannon-lab.html, in a frame over the farm).
  let cannons = s.cannons;
  if (kind === 'pirates') {
    cannons = { ...(s.cannons ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'cannons', island });
  }
  // The Gumdrop UFO comes with its whole fleet: pop them from the field
  // (Gumdrop Invaders, invaders-lab.html, in a frame over the farm).
  let invaders = s.invaders;
  if (kind === 'ufo') {
    invaders = { ...(s.invaders ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'invaders', island });
  }
  // The Sugar Ants: build towers to stop them (Sugar Ants, ants-lab.html).
  let ants = s.ants;
  if (kind === 'ants') {
    ants = { ...(s.ants ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'ants', island });
  }
  // The Gingerbread Robot: program it home instead (Robot Rescue, robot-lab.html).
  let rescue = s.rescue;
  if (kind === 'robot') {
    rescue = { ...(s.rescue ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'rescue', island });
  }
  // The Dino Egg: race the baby dino instead (Dino Dash, dino-lab.html).
  let dash = s.dash;
  if (kind === 'dino') {
    dash = { ...(s.dash ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'dash', island });
  }
  // The Bubblegum Blob: roll it up into a sticky ball instead (Gum Roll, gum-lab.html).
  let gum = s.gum;
  if (kind === 'blob') {
    gum = { ...(s.gum ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'gum', island });
  }
  // The Chocolate Flood: catch it in candy moulds instead (Choc Drop, choc-lab.html).
  let choc = s.choc;
  if (kind === 'flood') {
    choc = { ...(s.choc ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'choc', island });
  }
  // Hungry Caterpillars: steer one to the leaves instead (Caterpillar Crawl, crawl-lab.html).
  let crawl = s.crawl;
  if (kind === 'caterpillars') {
    crawl = { ...(s.crawl ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'crawl', island });
  }
  // Jawbreaker Hail: bounce a jawbreaker at candy bricks instead (Jawbreaker Bounce, bounce-lab.html).
  let bounce = s.bounce;
  if (kind === 'hail') {
    bounce = { ...(s.bounce ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'bounce', island });
  }
  // The Sugarquake: mend it with falling candy blocks instead (Sugar Blocks, blocks-lab.html).
  let blocks = s.blocks;
  if (kind === 'quake') {
    blocks = { ...(s.blocks ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'blocks', island });
  }
  // The Giant Hungry Snail: hop it across to a veggie garden instead (Snail Crossing, cross-lab.html).
  let cross = s.cross;
  if (kind === 'snail') {
    cross = { ...(s.cross ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'cross', island });
  }
  // The Soda Volcano: pop its fizzy bubbles instead (Fizz Pop, soda-lab.html).
  let soda = s.soda;
  if (kind === 'volcano') {
    soda = { ...(s.soda ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'soda', island });
  }
  // The Candy Mice: one mouse runs a cupboard maze for crumbs instead (Mouse Maze, maze-lab.html).
  let maze = s.maze;
  if (kind === 'mice') {
    maze = { ...(s.maze ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'maze', island });
  }
  // The Sprinkle Blizzard: pipe warm cocoa to the frozen crops instead (Cocoa Pipes, pipe-lab.html).
  let pipes = s.pipes;
  if (kind === 'blizzard') {
    pipes = { ...(s.pipes ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'pipes', island });
  }
  // The Sneezy Sugar Dragon: fly it home through the candy sky instead (Achoo Flight, dragon-lab.html).
  let dragon = s.dragon;
  if (kind === 'sneezer') {
    dragon = { ...(s.dragon ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'dragon', island });
  }
  // The Giant Gumball: climb its machine's tower and switch it off instead (Gumball Tower, tower-lab.html).
  let tower = s.tower;
  if (kind === 'gumball') {
    tower = { ...(s.tower ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'tower', island });
  }
  // The Runaway Piñata: bop the little piñatas popping up instead (Piñata Bop, whack-lab.html).
  let whack = s.whack;
  if (kind === 'pinata') {
    whack = { ...(s.whack ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'whack', island });
  }
  // The Lollipop Lightning Storm: sing its song back instead (Storm Song, song-lab.html).
  let song = s.song;
  if (kind === 'storm') {
    song = { ...(s.song ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'song', island });
  }
  // The Giant Jelly Bunny: pat it to sleep instead (Lullaby Hop, lull-lab.html).
  let lull = s.lull;
  if (kind === 'bunny') {
    lull = { ...(s.lull ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'lull', island });
  }
  // The Marshmallow Meteors: toast them in space instead (Toasty Space, toast-lab.html).
  let toast = s.toast;
  if (kind === 'meteor') {
    toast = { ...(s.toast ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'toastOffer', island });
  }
  // The Gummy Monster: fill its tummy instead (Snack Toss, snack-lab.html).
  let snack = s.snack;
  if (kind === 'monster') {
    snack = { ...(s.snack ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'snack', island });
  }
  // The Cotton Candy Tornado: catch the crops in a glider instead (Gust Glider, glide-lab.html).
  let glide = s.glide;
  if (kind === 'tornado') {
    glide = { ...(s.glide ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'glide', island });
  }
  // The Sky Whale: hop up the clouds to it instead (Cloud Hop, cloud-lab.html).
  let cloud = s.cloud;
  if (kind === 'whale') {
    cloud = { ...(s.cloud ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'cloud', island });
  }
  // The Popcorn Storm: play pinball with it instead (Popcorn Pinball, pinball-lab.html).
  let pinball = s.pinball;
  if (kind === 'popcorn') {
    pinball = { ...(s.pinball ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'pinball', island });
  }
  // The Runaway Balloons: pop them instead (Balloon Pop, balloon-lab.html).
  let balloon = s.balloon;
  if (kind === 'balloons') {
    balloon = { ...(s.balloon ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'balloon', island });
  }
  // The Shooting Star Shower: fly out and fetch the stars (Star Lander, lander-lab.html).
  let lander = s.lander;
  if (kind === 'stars') {
    lander = { ...(s.lander ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'lander', island });
  }
  // The Grape Jelly Ooze: clear it out of the jar (Jelly Jar, jar-lab.html).
  let jar = s.jar;
  if (kind === 'jelly') {
    jar = { ...(s.jar ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'jar', island });
  }
  // The Donut Drop: Donut Defense (donut-lab.html).
  let donut = s.donut;
  if (kind === 'donuts') {
    donut = { ...(s.donut ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'donut', island });
  }
  // The Cupcake Rain: Cupcake Rally (rally-lab.html).
  let rally = s.rally;
  if (kind === 'cupcakes') {
    rally = { ...(s.rally ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'rally', island });
  }
  // The Lemonade Leak: Monster Lemonade (lemon-lab.html).
  let lemon = s.lemon;
  if (kind === 'lemonade') {
    lemon = { ...(s.lemon ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'lemon', island });
  }
  // The Syrup Spill: Syrup Shove (shove-lab.html).
  let shove = s.shove;
  if (kind === 'syrup') {
    shove = { ...(s.shove ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'shove', island });
  }
  // The Whipped Cream Wave: Cream Surf (surf-lab.html).
  let surf = s.surf;
  if (kind === 'cream') {
    surf = { ...(s.surf ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'surf', island });
  }
  // The Cotton Candy Fog: Lighthouse Steer (fog-lab.html).
  let fog = s.fog;
  if (kind === 'fog') {
    fog = { ...(s.fog ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'fog', island });
  }
  // The Gummy Bees: Hive Herd (hive-lab.html).
  let hive = s.hive;
  if (kind === 'bees') {
    hive = { ...(s.hive ?? { played: 0, level: 0 }), offer: { island } };
    events.push({ type: 'hive', island });
  }
  return { ...s, tiles, events, disasters, disaster, cannons, invaders, ants, rescue, dash, gum, choc, crawl, bounce, blocks, cross, soda, maze, pipes, dragon, tower, whack, song, lull, toast, snack, glide, cloud, pinball, balloon, lander, jar, donut, rally, lemon, shove, surf, fog, hive };
}

/**
 * Put crops a disaster took (d.taken: [{ cropType, golden }]) back on empty
 * spots near (d.x, d.y): ripe, and golden when it was beaten.
 */
function giveBack(s, d, now, golden) {
  const tiles = { ...s.tiles };
  const spots = onIsland(tiles, d.island)
    .filter((t) => (t.type === TILE.PLOWED || t.type === TILE.GRASS) && !blocked(t))
    .sort((a, b2) => (a.type === TILE.PLOWED ? 0 : 1) - (b2.type === TILE.PLOWED ? 0 : 1)
      || Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b2.x - d.x, b2.y - d.y));
  let back = 0;
  for (const c of d.taken) {
    const t = spots[back];
    if (!t) break;
    tiles[key(t.x, t.y)] = golden
      ? ripeGolden(t.x, t.y, c.cropType, now)
      : { x: t.x, y: t.y, type: TILE.PLANTED, cropType: c.cropType, plantedAt: now - GROW_MS, ...(c.golden ? { golden: true } : {}) };
    back++;
  }
  return { tiles, back };
}

/**
 * Yes, pop the fleet: the UFO zooms up to join its fleet (no banner, no
 * bonus here: Gumdrop Invaders pays its own), dropping any crops it took.
 */
export function shooUfo(s, now) {
  const d = s.disaster;
  if (d?.kind !== 'ufo') return s;
  const { tiles } = giveBack(s, d, now, false);
  return { ...s, tiles, disaster: null };
}

/**
 * Yes, build the towers: the Sugar Ants march off the farm to meet you (no
 * banner, no bonus here: Sugar Ants pays its own), dropping the crops they
 * were carrying.
 */
export function shooAnts(s, now) {
  return shooSwarm(s, now, 'ants');
}

/**
 * Yes, crawl: the Hungry Caterpillars wiggle off the farm to the garden (no
 * banner, no bonus here: Caterpillar Crawl pays its own), dropping the
 * crops they were carrying.
 */
export function shooCaterpillars(s, now) {
  return shooSwarm(s, now, 'caterpillars');
}

/**
 * Yes, find crumbs: the Candy Mice scamper off to the cupboard (no banner,
 * no bonus here: Mouse Maze pays its own), dropping the crops they grabbed.
 */
export function shooMice(s, now) {
  return shooSwarm(s, now, 'mice');
}

/**
 * Yes, pop them: the Runaway Balloons float off (no banner, no bonus here:
 * Balloon Pop pays its own), dropping the crops they were carrying.
 */
export function shooBalloons(s, now) {
  return shooSwarm(s, now, 'balloons');
}

/**
 * Yes, smash: the Jawbreaker Hail stops and its crumbs are swept away (no
 * banner, no bonus here: Jawbreaker Bounce pays its own).
 */
/**
 * Yes, pop them: the Donut Drop stops and its glaze is swept up (no
 * banner, no bonus here: Donut Defense pays its own).
 */
export function shooDonuts(s) {
  const d = s.disaster;
  if (d?.kind !== 'donuts') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'glaze')), disaster: null };
}

/**
 * Yes, play: the Cupcake Rain stops and its frosting is wiped up (no
 * banner, no bonus here: Cupcake Rally pays its own).
 */
export function shooCupcakes(s) {
  const d = s.disaster;
  if (d?.kind !== 'cupcakes') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'frosting')), disaster: null };
}

/**
 * Yes, open a stand: the Lemonade Leak stops and its lemonade is mopped up
 * (no banner, no bonus here: Monster Lemonade pays its own).
 */
export function shooLemonade(s) {
  const d = s.disaster;
  if (d?.kind !== 'lemonade') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'lemonade')), disaster: null };
}

/**
 * Yes, plug it: the Syrup Spill stops and its syrup is mopped up (no banner, no bonus here: Syrup Shove pays its own).
 */
export function shooSyrup(s) {
  const d = s.disaster;
  if (d?.kind !== 'syrup') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'syrup')), disaster: null };
}

/**
 * Yes, surf it: the Whipped Cream Wave stops and its cream piles are scooped up (no banner, no bonus here: Cream Surf pays its own).
 */
export function shooCream(s) {
  const d = s.disaster;
  if (d?.kind !== 'cream') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'cream')), disaster: null };
}

/**
 * Yes, steer through it: the Cotton Candy Fog lifts (no banner, no bonus here: Lighthouse Steer pays its own).
 */
export function shooFog(s) {
  const d = s.disaster;
  if (d?.kind !== 'fog') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'fog')), disaster: null };
}

/**
 * Yes, herd them: the Gummy Bees buzz off home (no banner, no bonus here: Hive Herd pays its own), dropping the crops they were carrying.
 */
export function shooBees(s, now) {
  return shooSwarm(s, now, 'bees');
}

/**
 * Yes, clear the jar: the Grape Jelly Ooze is scooped up (no banner, no
 * bonus here: Jelly Jar pays its own).
 */
export function shooJelly(s) {
  const d = s.disaster;
  if (d?.kind !== 'jelly') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'jelly')), disaster: null };
}

/**
 * Yes, fly: the Shooting Star Shower stops and its stardust is swept up (no
 * banner, no bonus here: Star Lander pays its own).
 */
export function shooStars(s) {
  const d = s.disaster;
  if (d?.kind !== 'stars') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'stardust')), disaster: null };
}

export function shooHail(s) {
  const d = s.disaster;
  if (d?.kind !== 'hail') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'crumbs')), disaster: null };
}

/**
 * Yes, play pinball: the Popcorn Storm stops and its butter is wiped up
 * (no banner, no bonus here: Popcorn Pinball pays its own).
 */
export function shooPopcorn(s) {
  const d = s.disaster;
  if (d?.kind !== 'popcorn') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'butter')), disaster: null };
}

/**
 * Yes, mend it: the Sugarquake's cracks close up (no banner, no bonus
 * here: Sugar Blocks pays its own; the treasure chest goes with them).
 */
export function shooQuake(s) {
  const d = s.disaster;
  if (d?.kind !== 'quake') return s;
  const tiles = { ...s.tiles };
  for (const k of d.cracks) if (tiles[k]?.crack) tiles[k] = { x: tiles[k].x, y: tiles[k].y, type: TILE.GRASS };
  return { ...s, tiles, disaster: null };
}

/**
 * Yes, help him across: the Giant Hungry Snail goes off to eat veggies
 * instead (no banner, no bonus here: Snail Crossing pays its own).
 */
export function shooSnail(s) {
  if (s.disaster?.kind !== 'snail') return s;
  return { ...s, disaster: null };
}

/**
 * Yes, warm them up: the Sprinkle Blizzard stops and its snow melts away
 * (no banner, no bonus here: Cocoa Pipes pays its own).
 */
export function shooBlizzard(s) {
  const d = s.disaster;
  if (d?.kind !== 'blizzard') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'snow')), disaster: null };
}

/**
 * Yes, fly it home: the Sneezy Sugar Dragon flies off (no banner, no bonus
 * here: Achoo Flight pays its own), and the crops it sneezed away come back.
 */
export function shooSneezer(s, now) {
  return shooGiant(s, now, 'sneezer');
}

/**
 * Yes, climb the tower: the Giant Gumball rolls off (no banner, no bonus
 * here: Gumball Tower pays its own), and the crops it squashed come back.
 */
export function shooGumball(s, now) {
  return shooGiant(s, now, 'gumball');
}

/**
 * Yes, bop them: the Runaway Piñata runs off (no banner, no bonus here:
 * Piñata Bop pays its own), and the crops it bumped come back.
 */
export function shooPinata(s, now) {
  return shooGiant(s, now, 'pinata');
}

/**
 * Yes, sing with it: the Lollipop Lightning Storm floats off (no banner, no
 * bonus here: Storm Song pays its own). It held nothing, so nothing comes
 * back; it just stops zapping.
 */
export function shooStorm(s) {
  if (s.disaster?.kind !== 'storm') return s;
  return { ...s, disaster: null };
}

/**
 * Yes, pat it to sleep: the Giant Jelly Bunny hops off to bed (no banner,
 * no bonus here: Lullaby Hop pays its own), and the crops it took come back.
 */
export function shooBunny(s, now) {
  return shooGiant(s, now, 'bunny');
}

/**
 * Yes, fly up and toast them: the Marshmallow Meteors stop falling (no
 * banner, no bonus here: Toasty Space pays its own). They held nothing, so
 * nothing comes back.
 */
export function shooMeteor(s) {
  if (s.disaster?.kind !== 'meteor') return s;
  return { ...s, disaster: null };
}

/**
 * Yes, feed it a picnic: the Gummy Monster stops stomping and wanders off
 * for a nap (no banner, no bonus here: Snack Toss pays its own). It held
 * nothing, so nothing comes back.
 */
export function shooMonster(s) {
  if (s.disaster?.kind !== 'monster') return s;
  return { ...s, disaster: null };
}

/**
 * Yes, fly up and catch them: the Cotton Candy Tornado whirls off (no
 * banner, no bonus here: Gust Glider pays its own), and the crops it took
 * come back.
 */
export function shooTornado(s, now) {
  return shooGiant(s, now, 'tornado');
}

/**
 * Yes, hop up and pat it: the Sky Whale floats off (no banner, no bonus
 * here: Cloud Hop pays its own), and the crops it slurped come back.
 */
export function shooWhale(s, now) {
  return shooGiant(s, now, 'whale');
}

function shooGiant(s, now, kind) {
  const d = s.disaster;
  if (d?.kind !== kind) return s;
  const { tiles } = giveBack(s, { ...d, taken: (d.held ?? []).map((cropType) => ({ cropType, golden: false })) }, now, false);
  return { ...s, tiles, disaster: null };
}

/**
 * Yes, pop them: the Soda Volcano fizzles out and its sticky splashes are
 * cleaned up (no banner, no bonus here: Fizz Pop pays its own).
 */
export function shooVolcano(s) {
  const d = s.disaster;
  if (d?.kind !== 'volcano') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'sticky')), disaster: null };
}

function shooSwarm(s, now, kind) {
  const d = s.disaster;
  if (d?.kind !== kind) return s;
  const carried = d.bugs.filter((g) => g.carry);
  const b = ISLAND_BOUNDS[d.island];
  const { tiles } = giveBack(s, {
    island: d.island,
    x: carried[0]?.x ?? (b.minX + b.maxX) / 2,
    y: carried[0]?.y ?? (b.minY + b.maxY) / 2,
    taken: carried.map((g) => ({ cropType: g.carry, golden: false })),
  }, now, false);
  return { ...s, tiles, disaster: null };
}

/**
 * Yes, program the robot: it stops stomping and rolls off the farm to be
 * reprogrammed (no banner, no bonus here: Robot Rescue pays its own).
 */
export function shooRobot(s) {
  if (s.disaster?.kind !== 'robot') return s;
  return { ...s, disaster: null };
}

/**
 * Yes, race it: the egg hatches and the baby dino runs off the farm for
 * the race (no banner, no bonus here: Dino Dash pays its own).
 */
export function shooDino(s) {
  if (s.disaster?.kind !== 'dino') return s;
  return { ...s, disaster: null };
}

/**
 * Yes, roll it up: the Bubblegum Blob rolls itself into a ball and rolls
 * off the farm, taking every bit of gum with it (no banner, no bonus here:
 * Gum Roll pays its own).
 */
export function shooBlob(s) {
  const d = s.disaster;
  if (d?.kind !== 'blob') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'blob')), disaster: null };
}

/**
 * Yes, catch it: the Chocolate Flood drains off the farm into the candy
 * moulds, every bit of chocolate with it (no banner, no bonus here: Choc
 * Drop pays its own).
 */
export function shooFlood(s) {
  const d = s.disaster;
  if (d?.kind !== 'flood') return s;
  return { ...s, tiles: clearMess(s.tiles, messesOn(s.tiles, d.island, 'flood')), disaster: null };
}

/** The Gingerbread Robot, friendly now, comes to help on an island for a day. */
export function friendlyRobot(s, island, now) {
  const b = ISLAND_BOUNDS[island] ?? ISLAND_BOUNDS[0];
  const h = { ...makeHelper(Math.round((b.minX + b.maxX) / 2), Math.round((b.minY + b.maxY) / 2)), robot: true, until: now + ROBOT_DAY_MS };
  return { ...s, helpers: [...s.helpers, h] };
}

/**
 * Yes, fire the cannons: the pirates sail off the farm to meet you at sea
 * (no banner, no bonus here: Candy Cannons pays its own), and their
 * gumballs are tidied away.
 */
export function shooPirates(s) {
  const d = s.disaster;
  if (d?.kind !== 'pirates') return s;
  const left = Object.values(s.tiles).filter((t) => t.mess && ISLAND_OF.get(key(t.x, t.y)) === d.island);
  return { ...s, tiles: clearMess(s.tiles, left), disaster: null };
}

function endDisaster(s, beaten, extra = {}) {
  const d = s.disaster;
  const beatenCounts = beaten ? { ...s.disasters.beaten, [d.kind]: (s.disasters.beaten[d.kind] || 0) + 1 } : s.disasters.beaten;
  return {
    ...s,
    disaster: null,
    // Pirates gone before anyone answered: the Candy Cannons offer goes with them.
    cannons: d.kind === 'pirates' && s.cannons?.offer ? { ...s.cannons, offer: null } : s.cannons,
    invaders: d.kind === 'ufo' && s.invaders?.offer ? { ...s.invaders, offer: null } : s.invaders,
    ants: d.kind === 'ants' && s.ants?.offer ? { ...s.ants, offer: null } : s.ants,
    rescue: d.kind === 'robot' && s.rescue?.offer ? { ...s.rescue, offer: null } : s.rescue,
    dash: d.kind === 'dino' && s.dash?.offer ? { ...s.dash, offer: null } : s.dash,
    gum: d.kind === 'blob' && s.gum?.offer ? { ...s.gum, offer: null } : s.gum,
    choc: d.kind === 'flood' && s.choc?.offer ? { ...s.choc, offer: null } : s.choc,
    crawl: d.kind === 'caterpillars' && s.crawl?.offer ? { ...s.crawl, offer: null } : s.crawl,
    bounce: d.kind === 'hail' && s.bounce?.offer ? { ...s.bounce, offer: null } : s.bounce,
    blocks: d.kind === 'quake' && s.blocks?.offer ? { ...s.blocks, offer: null } : s.blocks,
    cross: d.kind === 'snail' && s.cross?.offer ? { ...s.cross, offer: null } : s.cross,
    soda: d.kind === 'volcano' && s.soda?.offer ? { ...s.soda, offer: null } : s.soda,
    maze: d.kind === 'mice' && s.maze?.offer ? { ...s.maze, offer: null } : s.maze,
    pipes: d.kind === 'blizzard' && s.pipes?.offer ? { ...s.pipes, offer: null } : s.pipes,
    dragon: d.kind === 'sneezer' && s.dragon?.offer ? { ...s.dragon, offer: null } : s.dragon,
    tower: d.kind === 'gumball' && s.tower?.offer ? { ...s.tower, offer: null } : s.tower,
    cloud: d.kind === 'whale' && s.cloud?.offer ? { ...s.cloud, offer: null } : s.cloud,
    pinball: d.kind === 'popcorn' && s.pinball?.offer ? { ...s.pinball, offer: null } : s.pinball,
    balloon: d.kind === 'balloons' && s.balloon?.offer ? { ...s.balloon, offer: null } : s.balloon,
    lander: d.kind === 'stars' && s.lander?.offer ? { ...s.lander, offer: null } : s.lander,
    lemon: d.kind === 'lemonade' && s.lemon?.offer ? { ...s.lemon, offer: null } : s.lemon,
    shove: d.kind === 'syrup' && s.shove?.offer ? { ...s.shove, offer: null } : s.shove,
    surf: d.kind === 'cream' && s.surf?.offer ? { ...s.surf, offer: null } : s.surf,
    fog: d.kind === 'fog' && s.fog?.offer ? { ...s.fog, offer: null } : s.fog,
    hive: d.kind === 'bees' && s.hive?.offer ? { ...s.hive, offer: null } : s.hive,
    rally: d.kind === 'cupcakes' && s.rally?.offer ? { ...s.rally, offer: null } : s.rally,
    donut: d.kind === 'donuts' && s.donut?.offer ? { ...s.donut, offer: null } : s.donut,
    jar: d.kind === 'jelly' && s.jar?.offer ? { ...s.jar, offer: null } : s.jar,
    glide: d.kind === 'tornado' && s.glide?.offer ? { ...s.glide, offer: null } : s.glide,
    snack: d.kind === 'monster' && s.snack?.offer ? { ...s.snack, offer: null } : s.snack,
    toast: d.kind === 'meteor' && s.toast?.offer ? { ...s.toast, offer: null } : s.toast,
    lull: d.kind === 'bunny' && s.lull?.offer ? { ...s.lull, offer: null } : s.lull,
    song: d.kind === 'storm' && s.song?.offer ? { ...s.song, offer: null } : s.song,
    whack: d.kind === 'pinata' && s.whack?.offer ? { ...s.whack, offer: null } : s.whack,
    disasters: { ...s.disasters, beaten: beatenCounts },
    events: [...s.events, { type: 'disasterOver', kind: d.kind, beaten, ...spotOf(d), ...extra }],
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
  const { tiles, back } = giveBack(s, d, now, true);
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
    if (s.disaster.kind === 'monster') return monsterTick(s);
    // Never longer than a minute: anything still around then packs up and goes.
    const age = (s.disaster.age || 0) + 1;
    if (age > DISASTER_MAX) {
      const left = Object.values(s.tiles).filter((t) => t.mess && ISLAND_OF.get(key(t.x, t.y)) === s.disaster.island);
      return endDisaster({ ...s, tiles: clearMess(s.tiles, left) }, false, {});
    }
    const s2 = { ...s, disaster: { ...s.disaster, age } };
    return TICK[s.disaster.kind] ? TICK[s.disaster.kind](s2, now, rng) : tick3(s2, now, rng, endDisaster);
  }
  if (!s.disasters.random) return s;
  // Random ones only come when there are crops to fuss over.
  if (!Object.values(s.tiles).some(hasCrop)) return s;
  if (s.disasters.wait > 1) return { ...s, disasters: { ...s.disasters, wait: s.disasters.wait - 1 } };
  return startDisaster(s, pick(DISASTERS, rng), now, rng);
}

// ---- The second wave of disasters ---------------------------------------------------
//
//   tornado  a Cotton Candy Tornado whirls about sucking up crops. Tap it
//            TORNADO_HITS times (each tap slows it) and everything it took
//            rains back down as candy (gold).
//   flood    a Chocolate Flood rises up the island, row by row. Tap the
//            chocolate (helpers help) to slurp it up; clear it all and the
//            crops it covered come back chocolate-dipped and golden.
//   meteor   Marshmallow Meteors fall from the sky. Tap each one before it
//            lands to toast it (gold); one that lands squishes a crop and
//            leaves goo to clean up.
//   snail    a Giant Hungry Snail slimes along eating crops. Tap tiles to lay
//            lettuce: it goes for lettuce first, and SNAIL_FULL lettuces fill
//            it up so it crawls happily away.
//   volcano  a Soda Volcano erupts, flinging fizzy bubbles. Pop them in the
//            air; any that land make a crop sticky (tap to clean).
//   blob     a Bubblegum Blob spreads over tiles. Pop every bit of it.
//   robot    a giant Gingerbread Robot stomps along a row. Tap it when the
//            next button on its back glows, ROBOT_BUTTONS times, and it
//            switches off and turns friendly: it helps on the farm for a day.
//   blizzard a Sprinkle Blizzard snows on crops. Shovel it all (tap, or
//            helpers) for snow-candy gold.
//   storm    Lollipop Lightning clouds zap crops (sometimes turning them
//            golden). Tap a cloud to turn it into a rain cloud, which ripens
//            the crops under it.
//   dino     a giant candy Dino Egg wobbles and hatches; the baby dino runs
//            around nibbling. Catch it DINO_CATCHES times and it becomes the
//            farm's pet, following the farmer around.

export const TORNADO_HITS = 10;
export const TORNADO_SPEED = 0.08;
export const TORNADO_SUCK = 12;     // ticks between crops sucked up
export const TORNADO_TAKE = 12;
export const TORNADO_STAY = 450;
export const FLOOD_RISE = 30;       // ticks per row of chocolate
export const FLOOD_ROWS = 4;
export const FLOOD_STAY = 600;
export const METEOR_COUNT = 12;
export const METEOR_EVERY = 22;
export const METEOR_FALL = 45;      // ticks from the sky to the ground
export const METEOR_WIN = 9;        // toasted to beat it
export const SNAIL_SPEED = 0.035;
export const SNAIL_FULL = 4;
export const SNAIL_EAT = 10;
export const SNAIL_STAY = 440;
export const MAX_LETTUCE = 3;
export const VOLCANO_SHOTS = 12;
export const VOLCANO_EVERY = 20;
export const VOLCANO_FLIGHT = 36;
export const VOLCANO_WIN = 8;
export const BLOB_GROW = 18;
export const BLOB_MAX = 30;
export const BLOB_STAY = 500;
export const ROBOT_BUTTONS = 4;
export const ROBOT_STEP = 0.04;
export const ROBOT_SQUISH = 10;
export const ROBOT_BLINK = 10;      // the glowing button: on 6 ticks of every 10
export const ROBOT_DAY_MS = 24 * 60 * 60 * 1000;
export const BLIZZARD_TICKS = 240;
export const BLIZZARD_EVERY = 8;
export const SNOW_WORK = 2;
export const BLIZZARD_STAY = 600;
export const STORM_CLOUDS = 3;
export const STORM_ZAP = 45;
export const STORM_GOLDEN = 0.35;   // chance a zap turns a crop golden instead
export const STORM_STAY = 420;
export const DINO_HATCH = 50;
export const DINO_SPEED = 0.1;
export const DINO_CATCHES = 3;
export const DINO_NIBBLE = 8;
export const DINO_STAY = 380;
export const DISASTER_MAX = 600;   // a minute, tops

let nextId = 1;
const id = (p) => `${p}${nextId++}`;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (list, from) => list.reduce((a, c) => (a && dist(a, from) <= dist(c, from) ? a : c), null);
const free = (t) => t && !blocked(t) && !isBramble(t);
const centreOf = (b) => ({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });
/** Where to show effects for a disaster's end. */
function spotOf(d) {
  if (Number.isFinite(d.x) && Number.isFinite(d.y)) return { x: d.x, y: d.y };
  return centreOf(ISLAND_BOUNDS[d.island]);
}
const withTile = (tiles, t) => ({ ...tiles, [key(t.x, t.y)]: t });
const plowed = (t) => ({ x: t.x, y: t.y, type: TILE.PLOWED });
const messy = (t, mess, left = 1) => ({ ...t, mess, messLeft: left });
const messesOn = (tiles, i, mess) => Object.values(tiles).filter((t) => t.mess === mess && ISLAND_OF.get(key(t.x, t.y)) === i);
const ev = (s, ...events) => ({ ...s, events: [...s.events, ...events] });
const small = (s) => harvestValue(activeCrop(s), s.plowLevel);

function clearMess(tiles, list) {
  const out = { ...tiles };
  for (const t of list) {
    const n = { ...out[key(t.x, t.y)] };
    delete n.mess; delete n.messLeft;
    out[key(t.x, t.y)] = n;
  }
  return out;
}

function moveTo(d, tx, ty, step) {
  const m = moveToward(d, tx, ty, step);
  d.x = m.x; d.y = m.y;
  return m.there;
}

const START = {
  tornado: ({ b }) => ({ disaster: { x: b.minX - 2, y: (b.minY + b.maxY) / 2, held: [], hits: 0, target: null } }),
  flood: () => ({ disaster: { rows: 0, soaked: [] } }),
  meteor: () => ({ disaster: { rocks: [], spawned: 0, toasted: 0, landed: 0 } }),
  snail: ({ b, tiles, island }) => {
    const c = cropsOn(tiles, island);
    const y = c.length ? c[0].y : b.minY;
    return { disaster: { x: b.minX - 1.5, y, lettuce: [], fed: 0, eaten: 0, trail: [], target: null } };
  },
  volcano: ({ tiles, island, b }) => {
    const c = centreOf(b);
    const spot = nearest(Object.values(tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === island), c) ?? c;
    return { disaster: { x: spot.x, y: spot.y, bubbles: [], fired: 0, popped: 0, landed: 0 } };
  },
  blob: ({ tiles, island, rng }) => {
    const spots = Object.values(tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === island && free(t));
    const c = spots.filter(hasCrop);
    const start = pick(c.length ? c : spots, rng);
    if (!start) return { tiles, disaster: { grown: 0 } };
    return { tiles: withTile(tiles, messy(start, 'blob')), disaster: { grown: 1, x: start.x, y: start.y } };
  },
  robot: ({ tiles, island, b }) => {
    const rows = {};
    for (const t of Object.values(tiles)) if (ISLAND_OF.get(key(t.x, t.y)) === island) rows[t.y] = (rows[t.y] || 0) + (hasCrop(t) ? 1 : 0);
    const ys = Object.keys(rows).map(Number);
    const y = ys.reduce((a, c) => (rows[c] > rows[a] ? c : a), ys[0] ?? b.minY);
    const pad = Math.max(2, Math.ceil((MONSTER_WALK - (b.maxX - b.minX)) / 2));
    return { disaster: { x: b.minX - pad, y, toX: b.maxX + pad, pressed: 0, squished: 0 } };
  },
  blizzard: () => ({ disaster: { snowed: 0 } }),
  storm: ({ b, rng }) => ({
    disaster: {
      clouds: Array.from({ length: STORM_CLOUDS }, (_, i) => ({
        id: id('c'), x: b.minX + ((i + 0.5) / STORM_CLOUDS) * (b.maxX - b.minX + 1), y: b.minY + 1 + rng() * Math.max(0, b.maxY - b.minY - 1),
        vx: (rng() < 0.5 ? -1 : 1) * 0.03, vy: (rng() - 0.5) * 0.03, rain: false, zapIn: STORM_ZAP * (0.4 + i * 0.3),
      })),
      zapped: 0,
    },
  }),
  dino: ({ tiles, island, b, rng }) => {
    const spots = Object.values(tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === island);
    const t = pick(spots, rng) ?? centreOf(b);
    return { disaster: { phase: 'egg', x: t.x, y: t.y, hatchIn: DINO_HATCH, catches: 0, nibbled: 0, target: null, hop: 0 } };
  },
};

const TICK = {
  tornado(s) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    const b = ISLAND_BOUNDS[d.island];
    let tiles = s.tiles;
    const events = [];
    const speed = TORNADO_SPEED * Math.max(0.3, 1 - d.hits * 0.07);
    if (d.t >= TORNADO_STAY || d.held.length >= TORNADO_TAKE) {
      if (moveTo(d, b.maxX + 4, d.y, speed * 1.5)) return endDisaster({ ...s, disaster: d }, false, { lost: d.held.length });
      return { ...s, disaster: d };
    }
    if (!d.target || !hasCrop(tiles[d.target] ?? {})) {
      const c = nearest(cropsOn(tiles, d.island), d);
      d.target = c ? key(c.x, c.y) : null;
    }
    if (d.target) {
      const t = tiles[d.target];
      moveTo(d, t.x, t.y, speed);
    } else moveTo(d, b.maxX + 4, d.y, speed);
    const under = tiles[key(Math.round(d.x), Math.round(d.y))];
    if (d.t % TORNADO_SUCK === 0 && under && hasCrop(under) && !blocked(under)) {
      tiles = withTile(tiles, plowed(under));
      d.held = [...d.held, under.cropType];
      events.push({ type: 'suck', x: under.x, y: under.y, crop: under.cropType });
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  flood(s) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    const b = ISLAND_BOUNDS[d.island];
    let tiles = s.tiles;
    const events = [];
    if (d.rows < FLOOD_ROWS && d.t % FLOOD_RISE === 1) {
      // The chocolate creeps up one more row from the bottom of the island.
      const y = b.maxY - d.rows;
      d.rows += 1;
      tiles = { ...tiles };
      for (const t of Object.values(s.tiles)) {
        if (t.y !== y || ISLAND_OF.get(key(t.x, t.y)) !== d.island || !free(t)) continue;
        tiles[key(t.x, t.y)] = messy(t, 'flood');
        if (hasCrop(t)) d.soaked = [...d.soaked, key(t.x, t.y)];
      }
      events.push({ type: 'floodRise', island: d.island, y });
    }
    const left = messesOn(tiles, d.island, 'flood');
    if (d.rows >= FLOOD_ROWS && !left.length) {
      // All slurped up: the soaked crops come back chocolate-dipped (golden).
      tiles = { ...tiles };
      let dipped = 0;
      for (const k of d.soaked) if (hasCrop(tiles[k]) && !tiles[k].golden) { tiles[k] = { ...tiles[k], golden: true }; dipped++; }
      return endDisaster({ ...s, tiles, disaster: d, events: [...s.events, ...events] }, true, { dipped, gold: 0 });
    }
    if (d.t >= FLOOD_STAY) return endDisaster({ ...s, tiles: clearMess(tiles, left), disaster: d, events: [...s.events, ...events] }, false, {});
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  meteor(s, now, rng) {
    const d = { ...s.disaster, t: s.disaster.t + 1, rocks: s.disaster.rocks.map((r) => ({ ...r, fall: r.fall - 1 })) };
    let tiles = s.tiles;
    const events = [];
    if (d.spawned < METEOR_COUNT && d.t % METEOR_EVERY === 1) {
      const spots = Object.values(tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === d.island);
      const crops = spots.filter(hasCrop);
      const t = pick(crops.length && rng() < 0.7 ? crops : spots, rng);
      if (t) d.rocks.push({ id: id('m'), x: t.x, y: t.y, fall: METEOR_FALL });
      d.spawned += 1;
    }
    for (const r of d.rocks.filter((q) => q.fall <= 0)) {
      const t = tiles[key(r.x, r.y)];
      if (t && !t.statue) {
        const base = hasCrop(t) ? plowed(t) : { ...t };
        tiles = withTile(tiles, messy(base, 'goo', 2));
      }
      d.landed += 1;
      events.push({ type: 'splat', x: r.x, y: r.y });
    }
    d.rocks = d.rocks.filter((q) => q.fall > 0);
    if (d.spawned >= METEOR_COUNT && !d.rocks.length) {
      const beaten = d.toasted >= METEOR_WIN;
      const gold = beaten ? chestValue(s) : 0;
      return endDisaster({ ...s, tiles, gold: s.gold + gold, disaster: d, events: [...s.events, ...events] }, beaten, { gold, toasted: d.toasted });
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  snail(s) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    const b = ISLAND_BOUNDS[d.island];
    let tiles = s.tiles;
    const events = [];
    if (d.t % 6 === 0) d.trail = [...d.trail.slice(-30), { x: d.x, y: d.y }];
    if (d.fed >= SNAIL_FULL || d.eaten >= SNAIL_EAT || d.t >= SNAIL_STAY) {
      // Off it goes (happily, if it's full).
      if (moveTo(d, b.minX - 3, d.y, SNAIL_SPEED * 2)) {
        const beaten = d.fed >= SNAIL_FULL;
        const gold = beaten ? chestValue(s) : 0;
        return endDisaster({ ...s, gold: s.gold + gold, disaster: d }, beaten, { gold, lost: d.eaten });
      }
      return { ...s, disaster: d };
    }
    // Lettuce first; otherwise the nearest crop.
    const lettuce = nearest(d.lettuce, d);
    if (lettuce) {
      if (moveTo(d, lettuce.x, lettuce.y, SNAIL_SPEED)) {
        d.lettuce = d.lettuce.filter((l) => l !== lettuce);
        d.fed += 1;
        events.push({ type: 'nibble', x: lettuce.x, y: lettuce.y, lettuce: true, left: SNAIL_FULL - d.fed });
      }
    } else {
      if (!d.target || !hasCrop(tiles[d.target] ?? {})) {
        const c = nearest(cropsOn(tiles, d.island).filter((t) => !blocked(t)), d);
        d.target = c ? key(c.x, c.y) : null;
      }
      if (d.target) {
        const t = tiles[d.target];
        if (moveTo(d, t.x, t.y, SNAIL_SPEED)) {
          tiles = withTile(tiles, plowed(t));
          d.eaten += 1;
          d.target = null;
          events.push({ type: 'nibble', x: t.x, y: t.y, crop: t.cropType });
        }
      }
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  volcano(s, now, rng) {
    const d = { ...s.disaster, t: s.disaster.t + 1, bubbles: s.disaster.bubbles.map((q) => ({ ...q, t: q.t + 1 })) };
    let tiles = s.tiles;
    const events = [];
    if (d.fired < VOLCANO_SHOTS && d.t % VOLCANO_EVERY === 1) {
      const spots = Object.values(tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === d.island && free(t));
      const t = pick(spots, rng);
      if (t) d.bubbles.push({ id: id('b'), x0: d.x, y0: d.y, x1: t.x, y1: t.y, t: 0 });
      d.fired += 1;
      events.push({ type: 'fizz', x: d.x, y: d.y });
    }
    for (const q of d.bubbles.filter((b2) => b2.t >= VOLCANO_FLIGHT)) {
      const t = tiles[key(q.x1, q.y1)];
      if (free(t)) tiles = withTile(tiles, messy(t, 'sticky'));
      d.landed += 1;
      events.push({ type: 'splash', x: q.x1, y: q.y1 });
    }
    d.bubbles = d.bubbles.filter((q) => q.t < VOLCANO_FLIGHT);
    if (d.fired >= VOLCANO_SHOTS && !d.bubbles.length) {
      const beaten = d.popped >= VOLCANO_WIN;
      const gold = beaten ? chestValue(s) : 0;
      return endDisaster({ ...s, tiles, gold: s.gold + gold, disaster: d, events: [...s.events, ...events] }, beaten, { gold, popped: d.popped });
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  blob(s, now, rng) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    let tiles = s.tiles;
    const events = [];
    const cells = messesOn(tiles, d.island, 'blob');
    if (!cells.length) {
      const gold = d.grown ? chestValue(s) : 0;
      return endDisaster({ ...s, gold: s.gold + gold, disaster: d }, d.grown > 0, { gold });
    }
    if (d.t >= BLOB_STAY) return endDisaster({ ...s, tiles: clearMess(tiles, cells), disaster: d }, false, {});
    if (d.grown < BLOB_MAX && d.t % BLOB_GROW === 0) {
      const from = pick(cells, rng);
      const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => tiles[key(from.x + dx, from.y + dy)])
        .filter((t) => free(t) && ISLAND_OF.get(key(t.x, t.y)) === d.island);
      const to = pick(next, rng);
      if (to) {
        tiles = withTile(tiles, messy(to, 'blob'));
        d.grown += 1;
        events.push({ type: 'blobGrow', x: to.x, y: to.y });
      }
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  robot(s) {
    const d = { ...s.disaster, t: s.disaster.t + 1, x: s.disaster.x + ROBOT_STEP };
    let tiles = s.tiles;
    const events = [];
    const t = tiles[key(Math.round(d.x), d.y)];
    if (t && hasCrop(t) && !blocked(t) && d.squished < ROBOT_SQUISH) {
      tiles = withTile(tiles, plowed(t));
      d.squished += 1;
      events.push({ type: 'stomp', x: t.x, y: t.y, crop: t.cropType });
    }
    const s2 = ev({ ...s, tiles, disaster: d }, ...events);
    if (d.x >= d.toX) return endDisaster(s2, false, { lost: d.squished });
    return s2;
  },

  blizzard(s, now, rng) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    let tiles = s.tiles;
    if (d.t < BLIZZARD_TICKS && d.t % BLIZZARD_EVERY === 1) {
      const spots = Object.values(tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === d.island && free(t));
      const crops = spots.filter(hasCrop);
      const t = pick(crops.length ? crops : spots, rng);
      if (t) { tiles = withTile(tiles, messy(t, 'snow', SNOW_WORK)); d.snowed += 1; }
    }
    const snow = messesOn(tiles, d.island, 'snow');
    if (d.t >= BLIZZARD_TICKS && !snow.length) {
      const gold = chestValue(s);
      return endDisaster({ ...s, tiles, gold: s.gold + gold, disaster: d }, true, { gold });
    }
    if (d.t >= BLIZZARD_STAY) return endDisaster({ ...s, tiles: clearMess(tiles, snow), disaster: d }, false, {});
    return { ...s, tiles, disaster: d };
  },

  storm(s, now, rng) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    const b = ISLAND_BOUNDS[d.island];
    let tiles = s.tiles;
    const events = [];
    const leaving = d.t >= STORM_STAY;
    d.clouds = d.clouds.map((c0) => {
      const c = { ...c0, x: c0.x + (leaving ? 0.08 : c0.vx), y: c0.y + (leaving ? 0 : c0.vy) };
      if (!leaving) {
        if (c.x < b.minX || c.x > b.maxX) c.vx = -c.vx;
        if (c.y < b.minY + 1 || c.y > b.maxY) c.vy = -c.vy;
      }
      if (c.rain || leaving) return c;
      c.zapIn -= 1;
      if (c.zapIn <= 0) {
        c.zapIn = STORM_ZAP;
        const near = cropsOn(tiles, d.island).filter((t) => !blocked(t) && dist(t, c) <= 2.5);
        const t = pick(near, rng);
        if (t) {
          const gold = rng() < STORM_GOLDEN;
          tiles = withTile(tiles, gold ? { ...t, golden: true } : plowed(t));
          d.zapped += 1;
          events.push({ type: 'zap', x: t.x, y: t.y, golden: gold, cx: c.x, cy: c.y });
        }
      }
      return c;
    });
    if (d.clouds.every((c) => c.rain)) {
      const gold = chestValue(s);
      return endDisaster(ev({ ...s, tiles, gold: s.gold + gold, disaster: d }, ...events), true, { gold });
    }
    if (leaving && d.clouds.every((c) => c.x > b.maxX + 4)) return endDisaster(ev({ ...s, tiles, disaster: d }, ...events), false, { lost: d.zapped });
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  dino(s, now, rng) {
    const d = { ...s.disaster, t: s.disaster.t + 1, hop: Math.max(0, s.disaster.hop - 1) };
    const b = ISLAND_BOUNDS[d.island];
    let tiles = s.tiles;
    const events = [];
    if (d.phase === 'egg') {
      d.hatchIn -= 1;
      if (d.hatchIn <= 0) { d.phase = 'run'; d.t = 0; events.push({ type: 'hatch', x: d.x, y: d.y }); }
      return ev({ ...s, disaster: d }, ...events);
    }
    if (d.t >= DINO_STAY || d.nibbled >= DINO_NIBBLE) {
      if (moveTo(d, b.maxX + 4, d.y, DINO_SPEED * 1.5)) return endDisaster(ev({ ...s, disaster: d }, ...events), false, { lost: d.nibbled });
      return ev({ ...s, disaster: d }, ...events);
    }
    if (d.hop > 0) return { ...s, disaster: d };
    if (!d.target || !hasCrop(tiles[d.target] ?? {})) {
      const c = pick(cropsOn(tiles, d.island).filter((t) => !blocked(t)), rng);
      d.target = c ? key(c.x, c.y) : null;
    }
    if (d.target) {
      const t = tiles[d.target];
      if (moveTo(d, t.x, t.y, DINO_SPEED)) {
        tiles = withTile(tiles, plowed(t));
        d.nibbled += 1;
        d.target = null;
        events.push({ type: 'nibble', x: t.x, y: t.y, crop: t.cropType, dino: true });
      }
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },
};

/**
 * What can be tapped in the disaster on now, in tile coordinates (the page
 * works out sizes on screen from kind): [{ id, kind, x, y }].
 */
export function disasterTargets(s) {
  const d = s.disaster;
  if (!d) return [];
  switch (d.kind) {
    case 'ufo': case 'monster': case 'tornado': case 'robot': case 'snail':
      return d.kind === 'snail' ? [] : [{ id: d.kind, kind: d.kind, x: d.x, y: d.y }];
    case 'dino': return d.phase === 'run' ? [{ id: 'dino', kind: 'dino', x: d.x, y: d.y }] : [];
    case 'meteor': {
      // A falling marshmallow: drawn high up, coming down over its spot.
      return d.rocks.map((r) => ({ id: r.id, kind: 'meteor', x: r.x, y: r.y, fall: r.fall / METEOR_FALL }));
    }
    case 'volcano': return d.bubbles.map((q) => {
      const k = q.t / VOLCANO_FLIGHT;
      return { id: q.id, kind: 'bubble', x: q.x0 + (q.x1 - q.x0) * k, y: q.y0 + (q.y1 - q.y0) * k, arc: Math.sin(k * Math.PI) };
    });
    case 'storm': return d.clouds.filter((c) => !c.rain).map((c) => ({ id: c.id, kind: 'cloud', x: c.x, y: c.y }));
    default: return targets3(s);
  }
}

/** Tap something in the disaster on now (id from disasterTargets). */
export function tapDisaster(s, tid, now, rng = Math.random) {
  const d = s.disaster;
  if (!d) return s;
  switch (d.kind) {
    case 'ufo': return bonkUfo(s, now);
    case 'monster': return feedMonster(s);
    case 'tornado': {
      const hits = d.hits + 1;
      s = ev({ ...s, disaster: { ...d, hits } }, { type: 'whirl', x: d.x, y: d.y, left: TORNADO_HITS - hits });
      if (hits < TORNADO_HITS) return s;
      // Beaten: everything it sucked up rains back down as candy.
      const gold = d.held.reduce((a, c) => a + harvestValue(c, s.plowLevel), 0) + chestValue(s);
      return endDisaster({ ...s, gold: s.gold + gold }, true, { gold, back: d.held.length });
    }
    case 'meteor': {
      const r = d.rocks.find((q) => q.id === tid);
      if (!r) return s;
      const gold = small(s) * 2;
      return ev({ ...s, gold: s.gold + gold, disaster: { ...d, rocks: d.rocks.filter((q) => q !== r), toasted: d.toasted + 1 } },
        { type: 'toast', x: r.x, y: r.y, gold });
    }
    case 'volcano': {
      const q = d.bubbles.find((b) => b.id === tid);
      if (!q) return s;
      const k = q.t / VOLCANO_FLIGHT;
      const gold = small(s);
      return ev({ ...s, gold: s.gold + gold, disaster: { ...d, bubbles: d.bubbles.filter((b) => b !== q), popped: d.popped + 1 } },
        { type: 'popBubble', x: q.x0 + (q.x1 - q.x0) * k, y: q.y0 + (q.y1 - q.y0) * k, gold });
    }
    case 'robot': {
      const glowing = d.t % ROBOT_BLINK < 6;
      if (!glowing) return ev(s, { type: 'bzzt', x: d.x, y: d.y });
      const pressed = d.pressed + 1;
      s = ev({ ...s, disaster: { ...d, pressed } }, { type: 'beep', x: d.x, y: d.y, left: ROBOT_BUTTONS - pressed });
      if (pressed < ROBOT_BUTTONS) return s;
      // Switched off, and friendly now: a helper for a day.
      const h = { ...makeHelper(Math.max(ISLAND_BOUNDS[d.island].minX, Math.min(ISLAND_BOUNDS[d.island].maxX, Math.round(d.x))), d.y), robot: true, until: now + ROBOT_DAY_MS };
      const gold = chestValue(s);
      return endDisaster({ ...s, gold: s.gold + gold, helpers: [...s.helpers, h] }, true, { gold });
    }
    case 'storm': {
      const c = d.clouds.find((q) => q.id === tid);
      if (!c || c.rain) return s;
      // A rain cloud: the crops under it drink up and ripen.
      const tiles = { ...s.tiles };
      let ripened = 0;
      for (const t of cropsOn(s.tiles, d.island)) {
        if (dist(t, c) > 1.6 || isReady(t, now)) continue;
        tiles[key(t.x, t.y)] = { ...t, plantedAt: now - GROW_MS };
        ripened++;
      }
      return ev({ ...s, tiles, disaster: { ...d, clouds: d.clouds.map((q) => (q === c ? { ...q, rain: true } : q)) } },
        { type: 'rain', x: c.x, y: c.y, ripened });
    }
    case 'dino': {
      if (d.phase !== 'run') return s;
      const catches = d.catches + 1;
      if (catches >= DINO_CATCHES) {
        const pets = (s.pets || 0) + 1;
        const gold = chestValue(s);
        return endDisaster({ ...s, pets, gold: s.gold + gold, disaster: { ...d, catches } }, true, { gold, pet: true });
      }
      // It giggles and hops away to another spot.
      const spots = Object.values(s.tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === d.island && dist(t, d) >= 2);
      const to = pick(spots, rng) ?? d;
      return ev({ ...s, disaster: { ...d, catches, x: to.x, y: to.y, hop: 8, target: null } }, { type: 'boop', x: d.x, y: d.y, tx: to.x, ty: to.y, left: DINO_CATCHES - catches });
    }
    default: return tap3(s, tid, now, rng, endDisaster);
  }
}

/**
 * A tap on a farm tile during a disaster that wants tile taps (the snail:
 * lay lettuce there). Returns the new state, or null to farm as usual.
 */
export function tapDisasterTile(s, x, y) {
  const d = s.disaster;
  if (d?.kind !== 'snail' || d.fed >= SNAIL_FULL || d.eaten >= SNAIL_EAT || d.t >= SNAIL_STAY) return null;
  if (!s.tiles[key(x, y)] || d.lettuce.length >= MAX_LETTUCE) return null;
  if (d.lettuce.some((l) => l.x === x && l.y === y)) return null;
  return ev({ ...s, disaster: { ...d, lettuce: [...d.lettuce, { x, y }] } }, { type: 'lettuce', x, y });
}
