// The third wave of disasters: twenty more silly candy ones for the Disasters
// menu. disasters.js plugs them in (they share its menu, random timer, beaten
// counts and minute-long cap). Like rules.js's helpers, the ones imported here
// are only used inside functions (the modules import each other).
//
// Rather than twenty one-offs, each is one of four kinds of game, set up
// with its own numbers, name and art:
//
//   giant  one huge thing wanders the island taking crops (up to `most`). Tap it `hits`
//          times and it gives them all back as candy (gold), plus a bonus.
//   drop   things fall out of the sky. Tap each before it lands for a
//          little gold; catch `win` of them for a bonus. Ones that land
//          leave a mess to tidy (and some squash a crop).
//   spill  a mess spreads over (or drifts onto) the island's tiles. Tap
//          every bit to clean it (helpers help) for a bonus.
//   swarm  little critters scurry in, grab a crop each and run off with it.
//          Tap one to shoo it: it drops its crop back, ripe and golden.
//          Shoo `win` of them for a bonus.
//   pirates  a jolly candy pirate ship sails up and down off the island,
//          firing gumball cannonballs at it (`count` of them). Catch one in
//          the air for a little gold; one that lands squashes a crop and
//          leaves gumballs to tidy. Tap the ship `hits` times and it sails
//          off for good (a bonus); or catch `win` gumballs for the bonus.
//
// Land, helpers and gold are never lost: only some crops, at most.
import {
  TILE, GROW_MS, key, hasCrop, isBramble, blocked, chestValue, harvestValue, activeCrop,
  ISLAND_OF, ISLAND_BOUNDS,
} from './rules.js';

const giant = (o) => ({ engine: 'giant', speed: 0.08, most: 10, stay: 460, eat: 14, ...o });
const drop = (o) => ({ engine: 'drop', count: 12, every: 22, fall: 45, work: 1, squash: false, ...o });
const spill = (o) => ({ engine: 'spill', mode: 'spread', every: 16, max: 26, work: 1, stay: 520, ...o });
const swarm = (o) => ({ engine: 'swarm', count: 8, every: 34, speed: 0.08, stay: 380, ...o });
const pirates = (o) => ({ engine: 'pirates', count: 12, every: 30, fall: 26, work: 1, squash: true, speed: 0.045, stay: 560, ...o });

/**
 * Every third-wave disaster. name and icon are for the menu; say is the
 * banner when it starts; tap/take/land are the little words that pop up.
 */
export const WAVE3 = Object.freeze({
  // ---- Giants ----
  whale: giant({
    name: 'Sky Whale', icon: '🐋', hits: 10, speed: 0.07, flies: true,
    say: ['A Sky Whale!', 'It\'s slurping up crops! Tap it to tickle it'], tap: 'tickle!', take: 'slurp!',
  }),
  pinata: giant({
    name: 'Runaway Piñata', icon: '🪅', hits: 8, speed: 0.11, hop: true, most: 8,
    say: ['Runaway Piñata!', 'It\'s bumping into crops! Tap it, there\'s candy inside'], tap: 'whack!', take: 'bump!',
  }),
  bunny: giant({
    name: 'Giant Jelly Bunny', icon: '🐰', hits: 8, speed: 0.12, hop: true,
    say: ['Giant Jelly Bunny!', 'It\'s nibbling crops! Tap to pat it to sleep'], tap: 'pat pat', take: 'nibble!',
  }),
  sneezer: giant({
    name: 'Sneezy Sugar Dragon', icon: '🐉', hits: 10, speed: 0.06, most: 8,
    say: ['Sneezy Sugar Dragon!', 'Its sneezes blow crops away! Tap to give it tissues'], tap: 'tissue!', take: 'ah-CHOO!',
  }),
  gumball: giant({
    name: 'Giant Gumball', icon: '🔴', hits: 10, speed: 0.09, most: 12, eat: 4,
    say: ['Giant Gumball!', 'It\'s rolling over crops! Tap it to slow it down'], tap: 'boing!', take: 'squash!',
  }),
  // ---- Drops ----
  cupcakes: drop({
    name: 'Cupcake Rain', icon: '🧁', mess: 'frosting', win: 9,
    say: ['Cupcake Rain!', 'Catch the cupcakes before they splat!'], tap: 'yum!', land: 'splat!',
  }),
  hail: drop({
    name: 'Jawbreaker Hail', icon: '🌨️', mess: 'crumbs', count: 14, every: 18, fall: 40, win: 10, squash: true,
    say: ['Jawbreaker Hail!', 'Tap the jawbreakers before they land!'], tap: 'catch!', land: 'clonk!',
  }),
  popcorn: drop({
    name: 'Popcorn Storm', icon: '🍿', mess: 'butter', count: 16, every: 15, fall: 40, win: 11,
    say: ['Popcorn Storm!', 'Tap the popcorn before it lands!'], tap: 'pop!', land: 'plop!',
  }),
  donuts: drop({
    name: 'Donut Drop', icon: '🍩', mess: 'glaze', count: 10, every: 26, fall: 50, win: 7, squash: true,
    say: ['Donut Drop!', 'Giant donuts! Tap them before they land!'], tap: 'got it!', land: 'thud!',
  }),
  stars: drop({
    name: 'Shooting Star Shower', icon: '🌠', mess: 'stardust', count: 12, every: 20, fall: 35, win: 8,
    say: ['Shooting Stars!', 'Catch the falling stars! Tap them quick'], tap: 'twinkle!', land: 'fizzle',
  }),
  // ---- Spills ----
  syrup: spill({
    name: 'Syrup Spill', icon: '🥞', mess: 'syrup',
    say: ['Syrup Spill!', 'Sticky syrup is spreading! Tap it to mop it up'], tap: 'mop!',
  }),
  cream: spill({
    name: 'Whipped Cream Wave', icon: '🍦', mess: 'cream', mode: 'drift', every: 8, max: 24, work: 2,
    say: ['Whipped Cream Wave!', 'Tap the cream piles to scoop them up'], tap: 'scoop!',
  }),
  jelly: spill({
    name: 'Grape Jelly Ooze', icon: '🍇', mess: 'jelly', every: 20, max: 22,
    say: ['Grape Jelly Ooze!', 'Wobbly jelly is oozing! Tap it to scoop it'], tap: 'wobble!',
  }),
  lemonade: spill({
    name: 'Lemonade Leak', icon: '🍋', mess: 'lemonade', every: 13, max: 30,
    say: ['Lemonade Leak!', 'Lemonade everywhere! Tap it to sponge it up'], tap: 'sponge!',
  }),
  fog: spill({
    name: 'Cotton Candy Fog', icon: '🌫️', mess: 'fog', mode: 'drift', every: 6, max: 30,
    say: ['Cotton Candy Fog!', 'Fluffy fog is rolling in! Tap it to blow it away'], tap: 'whoosh!',
  }),
  // ---- Swarms ----
  bees: swarm({
    name: 'Gummy Bees', icon: '🐝', count: 8, speed: 0.09, win: 6, flies: true,
    say: ['Gummy Bees!', 'They\'re buzzing off with crops! Tap them to shoo'], tap: 'bzz bye!', take: 'buzz!',
  }),
  ants: swarm({
    name: 'Sugar Ants', icon: '🐜', count: 10, every: 26, speed: 0.07, win: 7,
    say: ['Sugar Ants!', 'They\'re marching off with crops! Tap them to shoo'], tap: 'shoo!', take: 'heave-ho!',
  }),
  caterpillars: swarm({
    name: 'Hungry Caterpillars', icon: '🐛', count: 6, every: 40, speed: 0.055, win: 4,
    say: ['Hungry Caterpillars!', 'They\'re munching crops! Tap them to shoo'], tap: 'wiggle!', take: 'munch!',
  }),
  balloons: swarm({
    name: 'Runaway Balloons', icon: '🎈', count: 8, speed: 0.06, win: 6, flies: true,
    say: ['Runaway Balloons!', 'Crops are floating away! Tap the balloons to pop them'], tap: 'POP!', take: 'whee!',
  }),
  mice: swarm({
    name: 'Candy Mice', icon: '🐭', count: 8, every: 30, speed: 0.1, win: 6,
    say: ['Candy Mice!', 'Squeak! They\'re grabbing crops! Tap them to shoo'], tap: 'squeak!', take: 'grab!',
  }),
  // ---- From the sea ----
  pirates: pirates({
    name: 'Candy Pirates', icon: '⛵', mess: 'gumballs', hits: 8, win: 7,
    say: ['Candy Pirates!', 'They\'re firing gumballs! Catch them, or tap the ship'], tap: 'catch!', land: 'boing!', hit: 'yo ho!',
  }),
});
export const WAVE3_KINDS = Object.freeze(Object.keys(WAVE3));
/** The messes the third wave leaves (all cleaned like any other mess). */
export const WAVE3_MESSES = Object.freeze(Object.fromEntries(
  Object.entries(WAVE3).filter(([, c]) => c.mess).map(([k, c]) => [c.mess, k]),
));

// ---- Little helpers ----------------------------------------------------------------------

let nextId = 1;
const id = (p) => `${p}${nextId++}`;
const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (list, from) => list.reduce((a, c) => (a && dist(a, from) <= dist(c, from) ? a : c), null);
const onIsland = (tiles, i) => Object.values(tiles).filter((t) => ISLAND_OF.get(key(t.x, t.y)) === i);
const cropsOn = (tiles, i) => onIsland(tiles, i).filter((t) => hasCrop(t) && !blocked(t));
const free = (t) => t && !blocked(t) && !isBramble(t) && !t.prop;
const plowed = (t) => ({ x: t.x, y: t.y, type: TILE.PLOWED });
const withTile = (tiles, t) => ({ ...tiles, [key(t.x, t.y)]: t });
const ev = (s, ...events) => ({ ...s, events: [...s.events, ...events] });
const small = (s) => harvestValue(activeCrop(s), s.plowLevel);
const messesOn = (tiles, i, mess) => onIsland(tiles, i).filter((t) => t.mess === mess);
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
  const dx = tx - d.x;
  const dy = ty - d.y;
  const len = Math.hypot(dx, dy);
  if (len <= step) { d.x = tx; d.y = ty; return true; }
  d.x += (dx / len) * step;
  d.y += (dy / len) * step;
  return false;
}
/** Put a crop back, ripe and golden, on the nearest empty tile of the island. */
function giveBack(tiles, island, from, cropType, now) {
  const spot = nearest(onIsland(tiles, island).filter((t) => (t.type === TILE.PLOWED || t.type === TILE.GRASS) && free(t)), from);
  if (!spot) return null;
  return withTile(tiles, { x: spot.x, y: spot.y, type: TILE.PLANTED, cropType, plantedAt: now - GROW_MS, golden: true });
}

/** How far off the island's bottom shore the pirate ship sails (tiles). */
export const SHIP_OFF = 2.6;
/** A cannonball's flight: how high it arcs (art units), from the ship's deck. */
export const BALL_ARC = 220, DECK = 60;
/** Where a cannonball is, p (0..1) of the way from the ship to its tile. */
export function ballAt(q, c) {
  const p = 1 - q.fall / c.fall;
  return { x: q.fx + (q.x - q.fx) * p, y: q.fy + (q.y - q.fy) * p, arc: DECK * (1 - p) + 4 * p * (1 - p) * BALL_ARC, p };
}

/** A giant hopping: is it in the air (not moving) at tick t? 0..1 how high. */
export const HOP_EVERY = 30;
export const hopAt = (t) => ((t % HOP_EVERY) < 18 ? Math.sin(((t % HOP_EVERY) / 18) * Math.PI) : 0);

// ---- Starting one -------------------------------------------------------------------------

/** The new disaster's own state (disasters.js adds kind, island and t). */
export function start3(kind, { tiles, island, b, rng }) {
  const c = WAVE3[kind];
  const midY = Math.round((b.minY + b.maxY) / 2);
  switch (c.engine) {
    case 'giant': return { disaster: { x: b.minX - 2, y: midY, hits: 0, held: [], target: null, chew: 0 } };
    case 'drop': return { disaster: { items: [], spawned: 0, caught: 0, landed: 0 } };
    case 'swarm': return { disaster: { bugs: [], spawned: 0, shooed: 0, lost: 0 } };
    // The ship sails in from the left, just off the island's near (bottom) shore.
    case 'pirates': return { disaster: { x: b.minX - 6, y: b.maxY + SHIP_OFF, dir: 1, hits: 0, balls: [], fired: 0, caught: 0, landed: 0 } };
    default: {
      // A spill: 'spread' starts from one spot (on a crop if it can) and
      // creeps outwards; 'drift' lands bit by bit all over.
      if (c.mode !== 'spread') return { disaster: { made: 0 } };
      const spots = onIsland(tiles, island).filter(free);
      const crops = spots.filter(hasCrop);
      const seed = pick(crops.length ? crops : spots, rng);
      if (!seed) return { disaster: { made: 0 } };
      return { tiles: withTile(tiles, { ...seed, mess: c.mess, messLeft: c.work }), disaster: { made: 1, x: seed.x, y: seed.y } };
    }
  }
}

// ---- Each tick ------------------------------------------------------------------------------

/** One tick of a third-wave disaster. end(s, beaten, extra) finishes it. */
export function tick3(s, now, rng, end) {
  const c = WAVE3[s.disaster.kind];
  return ENGINES[c.engine](s, c, now, rng, end);
}

const ENGINES = {
  giant(s, c, now, rng, end) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    const b = ISLAND_BOUNDS[d.island];
    let tiles = s.tiles;
    const events = [];
    // Hoppers only move while they're up in the air.
    const moving = !c.hop || hopAt(d.t) > 0;
    if (d.t >= c.stay || d.held.length >= c.most) {
      if (moving && moveTo(d, b.maxX + 4, d.y, c.speed * 1.5)) return end({ ...s, disaster: d }, false, { lost: d.held.length });
      return { ...s, disaster: d };
    }
    if (d.chew > 0) { d.chew -= 1; return { ...s, disaster: d }; }
    if (!d.target || !hasCrop(tiles[d.target] ?? {}) || blocked(tiles[d.target])) {
      const n = nearest(cropsOn(tiles, d.island), d);
      d.target = n ? key(n.x, n.y) : null;
    }
    if (!d.target) {
      // Nothing left to take: it wanders off.
      if (moving && moveTo(d, b.maxX + 4, d.y, c.speed)) return end({ ...s, disaster: d }, false, { lost: d.held.length });
      return { ...s, disaster: d };
    }
    const t = tiles[d.target];
    if (moving && moveTo(d, t.x, t.y, c.speed)) {
      tiles = withTile(tiles, plowed(t));
      d.held = [...d.held, t.cropType];
      d.target = null;
      d.chew = c.eat;
      events.push({ type: 'take3', kind: d.kind, x: t.x, y: t.y, crop: t.cropType });
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  drop(s, c, now, rng, end) {
    const d = { ...s.disaster, t: s.disaster.t + 1, items: s.disaster.items.map((q) => ({ ...q, fall: q.fall - 1 })) };
    let tiles = s.tiles;
    const events = [];
    if (d.spawned < c.count && d.t % c.every === 1) {
      const spots = onIsland(tiles, d.island).filter((t) => !t.statue && !t.prop);
      const crops = spots.filter(hasCrop);
      const t = pick(crops.length && rng() < 0.7 ? crops : spots, rng);
      if (t) d.items.push({ id: id('d'), x: t.x, y: t.y, fall: c.fall, spin: rng() });
      d.spawned += 1;
    }
    for (const q of d.items.filter((q2) => q2.fall <= 0)) {
      const t = tiles[key(q.x, q.y)];
      if (t && !t.statue && !t.prop) {
        const base = c.squash && hasCrop(t) && !blocked(t) ? plowed(t) : { ...t };
        tiles = withTile(tiles, { ...base, mess: c.mess, messLeft: c.work });
      }
      d.landed += 1;
      events.push({ type: 'land3', kind: d.kind, x: q.x, y: q.y });
    }
    d.items = d.items.filter((q) => q.fall > 0);
    if (d.spawned >= c.count && !d.items.length) {
      const beaten = d.caught >= c.win;
      const gold = beaten ? chestValue(s) : 0;
      return end(ev({ ...s, tiles, gold: s.gold + gold, disaster: d }, ...events), beaten, { gold, caught: d.caught });
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  spill(s, c, now, rng, end) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    let tiles = s.tiles;
    const events = [];
    const bits = messesOn(tiles, d.island, c.mess);
    const doneMaking = c.mode === 'spread' ? true : d.made >= c.max;
    if (doneMaking && !bits.length) {
      const beaten = d.made > 0;
      const gold = beaten ? chestValue(s) : 0;
      return end({ ...s, gold: s.gold + gold, disaster: d }, beaten, { gold });
    }
    if (d.t >= c.stay) return end({ ...s, tiles: clearMess(tiles, bits), disaster: d }, false, {});
    if (d.made < c.max && d.t % c.every === 0) {
      let to = null;
      if (c.mode === 'spread') {
        const from = pick(bits, rng);
        const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => tiles[key(from.x + dx, from.y + dy)])
          .filter((t) => free(t) && ISLAND_OF.get(key(t.x, t.y)) === d.island);
        to = pick(next, rng);
      } else {
        const spots = onIsland(tiles, d.island).filter(free);
        const crops = spots.filter(hasCrop);
        to = pick(crops.length && rng() < 0.6 ? crops : spots, rng);
      }
      if (to) {
        tiles = withTile(tiles, { ...to, mess: c.mess, messLeft: c.work });
        events.push({ type: 'spread3', kind: d.kind, x: to.x, y: to.y });
      }
      // A drift keeps count even when there's nowhere to land, so it always ends.
      if (to || c.mode !== 'spread') d.made += 1;
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },

  swarm(s, c, now, rng, end) {
    const d = { ...s.disaster, t: s.disaster.t + 1 };
    const b = ISLAND_BOUNDS[d.island];
    let tiles = s.tiles;
    const events = [];
    const late = d.t >= c.stay;
    if (!late && d.spawned < c.count && d.t % c.every === 1) {
      // In from the left and right edges in turn.
      const left = d.spawned % 2 === 0;
      const y = b.minY + Math.floor(rng() * (b.maxY - b.minY + 1));
      d.bugs = [...d.bugs, { id: id('w'), x: left ? b.minX - 1.5 : b.maxX + 1.5, y, exitX: left ? b.minX - 3 : b.maxX + 3, carry: null, target: null, out: false }];
      d.spawned += 1;
    }
    const taken = new Set(d.bugs.map((g) => g.target).filter(Boolean));
    const bugs = [];
    for (const g0 of d.bugs) {
      const g = { ...g0 };
      if (late) g.out = true;
      if (g.carry || g.out) {
        if (moveTo(g, g.exitX, g.y, c.speed * (late ? 2.5 : 1.2))) { if (g.carry) d.lost += 1; continue; }
        bugs.push(g);
        continue;
      }
      if (!g.target || !hasCrop(tiles[g.target] ?? {}) || blocked(tiles[g.target])) {
        if (g.target) taken.delete(g.target);
        const n = nearest(cropsOn(tiles, d.island).filter((t) => !taken.has(key(t.x, t.y))), g);
        g.target = n ? key(n.x, n.y) : null;
        if (g.target) taken.add(g.target); else g.out = true;
      }
      if (g.target) {
        const t = tiles[g.target];
        if (moveTo(g, t.x, t.y, c.speed)) {
          tiles = withTile(tiles, plowed(t));
          g.carry = t.cropType;
          taken.delete(g.target);
          g.target = null;
          events.push({ type: 'take3', kind: d.kind, x: t.x, y: t.y, crop: t.cropType });
        }
      }
      bugs.push(g);
    }
    d.bugs = bugs;
    if ((d.spawned >= c.count || late) && !bugs.length) {
      const beaten = d.shooed >= c.win;
      const gold = beaten ? chestValue(s) : 0;
      return end(ev({ ...s, tiles, gold: s.gold + gold, disaster: d }, ...events), beaten, { gold, shooed: d.shooed, lost: d.lost });
    }
    return ev({ ...s, tiles, disaster: d }, ...events);
  },
};

// The pirates: sail up and down off the shore, firing gumballs at the island.
ENGINES.pirates = function pirates(s, c, now, rng, end) {
  const d = { ...s.disaster, t: s.disaster.t + 1, balls: s.disaster.balls.map((q) => ({ ...q, fall: q.fall - 1 })) };
  const b = ISLAND_BOUNDS[d.island];
  let tiles = s.tiles;
  const events = [];
  // Gumballs that land: a crop squashed, and gumballs everywhere to tidy.
  for (const q of d.balls.filter((q2) => q2.fall <= 0)) {
    const t = tiles[key(q.x, q.y)];
    if (t && !t.statue && !t.prop) {
      const base = c.squash && hasCrop(t) && !blocked(t) ? plowed(t) : { ...t };
      tiles = withTile(tiles, { ...base, mess: c.mess, messLeft: c.work });
    }
    d.landed += 1;
    events.push({ type: 'land3', kind: d.kind, x: q.x, y: q.y });
  }
  d.balls = d.balls.filter((q) => q.fall > 0);
  const done = d.t >= c.stay || (d.fired >= c.count && !d.balls.length);
  if (done) {
    // All out of gumballs (or out of time): off it sails.
    if (moveTo(d, b.maxX + 7, d.y, c.speed * 4)) {
      const beaten = d.caught >= c.win;
      const gold = beaten ? chestValue(s) : 0;
      return end(ev({ ...s, tiles, gold: s.gold + gold, disaster: d }, ...events), beaten, { gold, caught: d.caught });
    }
    d.dir = 1;
    return ev({ ...s, tiles, disaster: d }, ...events);
  }
  // Up and down the shore.
  if (moveTo(d, d.dir > 0 ? b.maxX : b.minX, d.y, c.speed)) d.dir = -d.dir;
  // Fire! (once it's in sight of the island)
  if (d.fired < c.count && d.t % c.every === 0 && d.x >= b.minX - 1) {
    const spots = onIsland(tiles, d.island).filter((t) => !t.statue && !t.prop);
    const crops = spots.filter(hasCrop);
    const t = pick(crops.length && rng() < 0.7 ? crops : spots, rng);
    if (t) {
      d.balls = [...d.balls, { id: id('c'), fx: d.x, fy: d.y, x: t.x, y: t.y, fall: c.fall, spin: rng() }];
      events.push({ type: 'fire3', kind: d.kind, x: d.x, y: d.y });
    }
    d.fired += 1;
  }
  return ev({ ...s, tiles, disaster: d }, ...events);
};

// ---- Tapping ----------------------------------------------------------------------------------

/** What can be tapped now: [{ id, kind, x, y, fall?, carry? }] (kind is the disaster's). */
export function targets3(s) {
  const d = s.disaster;
  const c = WAVE3[d?.kind];
  if (!c) return [];
  switch (c.engine) {
    case 'giant': return [{ id: d.kind, kind: d.kind, x: d.x, y: d.y, hop: c.hop ? hopAt(d.t) : 0 }];
    case 'drop': return d.items.map((q) => ({ id: q.id, kind: d.kind, x: q.x, y: q.y, fall: q.fall / c.fall, spin: q.spin }));
    case 'swarm': return d.bugs.map((g) => ({ id: g.id, kind: d.kind, x: g.x, y: g.y, carry: g.carry }));
    // The ship, and each gumball in the air (kind 'cannonball', with how high it is).
    case 'pirates': return [
      { id: 'ship', kind: d.kind, x: d.x, y: d.y },
      ...d.balls.map((q) => ({ id: q.id, kind: 'cannonball', ...ballAt(q, c), spin: q.spin, tx: q.x, ty: q.y })),
    ];
    default: return [];
  }
}

/** Tap something (an id from targets3). end(s, beaten, extra) finishes it. */
export function tap3(s, tid, now, rng, end) {
  const d = s.disaster;
  const c = WAVE3[d?.kind];
  if (!c) return s;
  if (c.engine === 'giant') {
    // Even on its way out it still counts: never too late to try.
    const hits = d.hits + 1;
    s = ev({ ...s, disaster: { ...d, hits } }, { type: 'hit3', kind: d.kind, x: d.x, y: d.y, left: c.hits - hits });
    if (hits < c.hits) return s;
    // Beaten: everything it took comes back as candy, and a bonus.
    const gold = d.held.reduce((a, crop) => a + harvestValue(crop, s.plowLevel), 0) + chestValue(s);
    return end({ ...s, gold: s.gold + gold }, true, { gold, back: d.held.length });
  }
  if (c.engine === 'pirates') {
    if (tid === 'ship') {
      const hits = d.hits + 1;
      s = ev({ ...s, disaster: { ...d, hits } }, { type: 'hit3', kind: d.kind, x: d.x, y: d.y, left: c.hits - hits });
      if (hits < c.hits) return s;
      // Chased off: they sail away for good, and leave a chest of candy.
      const gold = chestValue(s);
      return end({ ...s, gold: s.gold + gold }, true, { gold, chased: true, caught: d.caught });
    }
    const q = d.balls.find((i) => i.id === tid);
    if (!q) return s;
    const at = ballAt(q, c);
    const gold = small(s) * 2;
    return ev({ ...s, gold: s.gold + gold, disaster: { ...d, balls: d.balls.filter((i) => i !== q), caught: d.caught + 1 } },
      { type: 'catch3', kind: d.kind, x: at.x, y: at.y, gold, fall: 1 - at.p });
  }
  if (c.engine === 'drop') {
    const q = d.items.find((i) => i.id === tid);
    if (!q) return s;
    const gold = small(s) * 2;
    return ev({ ...s, gold: s.gold + gold, disaster: { ...d, items: d.items.filter((i) => i !== q), caught: d.caught + 1 } },
      { type: 'catch3', kind: d.kind, x: q.x, y: q.y, gold, fall: q.fall / c.fall });
  }
  if (c.engine === 'swarm') {
    const g = d.bugs.find((i) => i.id === tid);
    if (!g) return s;
    let tiles = s.tiles;
    let gold = 0;
    let back = false;
    if (g.carry) {
      const put = giveBack(tiles, d.island, g, g.carry, now);
      if (put) { tiles = put; back = true; } else gold = harvestValue(g.carry, s.plowLevel);
    } else gold = small(s);
    return ev({ ...s, tiles, gold: s.gold + gold, disaster: { ...d, bugs: d.bugs.filter((i) => i !== g), shooed: d.shooed + 1 } },
      { type: 'shoo3', kind: d.kind, x: g.x, y: g.y, back, gold });
  }
  return s;
}
