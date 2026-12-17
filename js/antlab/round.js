// Sugar Ants: the rules (pure, no DOM), a tower defense game.
//
// The ants march out of their anthill along a crumb path to the farmer's
// candy basket, grab a candy each, and carry it back home along the same
// path. You build candy towers on the grass beside the path, so every ant
// has to get past them twice. Pop an ant that's carrying a candy and the
// candy rolls back into the basket.
//
//   Towers: lollipop launcher (one ant, hard), soda fizzer (a splash on a
//   group), caramel pot (sticky: slows ants near it), peppermint fan (blows
//   ants back along the path). Each upgrades twice; sell for most of it back.
//   Sugar cubes: from each ant you pop, and a bonus for each wave.
//
// You win when every wave is done. You lose if the ants carry off every
// candy in the basket. Losing a round costs nothing on the farm.
//
// Some levels have more than one route: the path forks, or there's a second
// anthill. Each ant picks one at random (unless a wave says which), so
// some waves lean one way and some the other; there and back.
//
// Levels 10 to 14 bend the rules, one new trick a level. Fire ants stop beside a tower and
// chew it: each bite knocks it down a level, and a level 1 tower gets eaten
// up (pop them first, or blow them away with a fan). And clever colonies
// learn: ants pick the route where the fewest of them have been popped, and
// when lots get popped in one spot they dig a tunnel under it. Ants in a
// tunnel can't be hit until they pop out of the other hole. Flying ants
// ignore the path and fly straight over the grass to the basket (caramel
// can't catch them). Jelly ants split into two speedy jelly beans when
// popped. And on the last level a new anthill pops up partway through.
//
// Every game the layout changes a little: the level may be mirrored (left
// to right, top to bottom), and candy rocks land on some of the grass, where
// nothing can be built. Rocks like the inside corners of the path (the best
// tower spots), but never take all of them.
//
// World: a grid of COLS x ROWS tiles (TILE px each), x right, y down. On a
// phone held upright the level is turned on its side (tall: ROWS x COLS).

export const TILE = 56;
export const COLS = 16;
export const ROWS = 10;
export const CANDIES = 10;          // in the basket at the start
export const CARRY_SLOW = 0.8;      // ants carrying a candy walk this much slower
export const SELL_BACK = 0.7;       // of everything spent on a tower
export const WAVE_BONUS = 4;        // sugar for finishing a wave (+ the wave number)
export const MAX_LEVEL = 3;
export const BLOWN_SECS = 4;        // after a gust, an ant can't be blown back again for this long
export const WAVE_TOUGHER = 0.15;   // each wave's ants have this much more hp than the last
export const ROCKS = Object.freeze([2, 2, 3, 3, 4, 4, 5, 5, 6, 3, 3, 3, 4, 4]); // rocks per level
export const CORNER_SHARE = 0.35;   // at most this share of the inside corners get a rock
export const CHEW_SECS = 3.5;       // a fire ant's bite takes this long
export const CHEW_REST = 1.5;       // and then it walks on for a bit
export const CHEW_REACH = TILE * 1.05; // towers right beside the path (not diagonal)
export const DIG_AFTER = 10;        // pops this close together on one route and the ants dig round them
export const DIG_SPOT = TILE * 2;   // "close together": within this far along the route
export const DIG_HALF = 3;          // the tunnel starts and ends this many tiles either side of the spot
export const PICKY = 2;             // ants leave their turn's route if another has this many fewer pops

/** The ants. hp, speed (px/s), sugar for popping it, candies it can carry, size. */
export const ANTS = Object.freeze({
  worker: { name: 'Worker ant', hp: 7, speed: 46, sugar: 2, carry: 1, r: 11 },
  runner: { name: 'Speedy ant', hp: 5, speed: 82, sugar: 2, carry: 1, r: 10 },
  soldier: { name: 'Big ant', hp: 26, speed: 32, sugar: 5, carry: 1, r: 15 },
  queen: { name: 'Queen Ant', hp: 220, speed: 28, sugar: 40, carry: 3, r: 24 },
  fire: { name: 'Fire ant', hp: 10, speed: 40, sugar: 4, carry: 1, r: 12, bites: 1 },
  flyer: { name: 'Flying ant', hp: 6, speed: 56, sugar: 3, carry: 1, r: 10, fly: true },
  jelly: { name: 'Jelly ant', hp: 16, speed: 36, sugar: 2, carry: 1, r: 14, split: 2 },
  bean: { name: 'Jelly bean', hp: 4, speed: 66, sugar: 1, carry: 1, r: 8 },
});

/**
 * The towers, at level 1. cost; range (px); every (seconds between shots);
 * dmg. Each upgrade costs cost x the level it goes to, and makes it better.
 */
export const TOWERS = Object.freeze({
  lollipop: { name: 'Lollipop', say: 'Hits one ant hard', cost: 10, range: 112, every: 0.75, dmg: 4 },
  fizzer: { name: 'Soda Fizzer', say: 'Splashes a group', cost: 16, range: 92, every: 1.5, dmg: 3, splash: 52 },
  caramel: { name: 'Caramel Pot', say: 'Sticky! Slows ants', cost: 9, range: 76, slow: 0.5 },
  fan: { name: 'Mint Fan', say: 'Blows ants back', cost: 14, range: 80, every: 2.4, dmg: 1, push: 46 },
});
export const TOWER_KINDS = Object.freeze(Object.keys(TOWERS));

/** A tower's numbers at its level (1..3). */
export function towerStats(kind, level = 1) {
  const b = TOWERS[kind];
  const up = level - 1;
  return {
    range: b.range * (1 + 0.12 * up),
    every: b.every ? b.every * (1 - 0.15 * up) : 0,
    dmg: b.dmg ? b.dmg * (1 + 0.65 * up) : 0,
    splash: b.splash ? b.splash * (1 + 0.1 * up) : 0,
    slow: b.slow ? b.slow - 0.1 * up : 1,          // speed kept: 0.5, 0.4, 0.3
    push: b.push ? b.push * (1 + 0.3 * up) : 0,
  };
}
export const upgradeCost = (t) => (t.level >= MAX_LEVEL ? null : TOWERS[t.kind].cost * (t.level + 1));
export const sellValue = (t) => Math.floor(t.spent * SELL_BACK);

// ---- Levels -------------------------------------------------------------------------------------
// path: waypoints (col, row), the anthill at the first, the basket at the
// last; straight runs between them. Or paths: several routes like that,
// all ending at the same basket (they can share stretches, start at the
// same anthill or another one). waves: groups of [kind, count, gap s] (and
// a route number, to send them all one way). smart: ants pick the route
// with the fewest pops; dig: how many tunnels they may dig (smart too).
// surprise: { wave, path }: a new anthill and its path turn up when that
// wave (1 = the first) is sent; towers in its way are sold back in full.

const w = (...groups) => groups;
export const LEVELS = Object.freeze([
  {
    name: 'Picnic Path', sugar: 32, tough: 1.2,
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [14, 2], [14, 7]],
    waves: [
      w(['worker', 6, 1.4]),
      w(['worker', 8, 1.1]),
      w(['runner', 6, 0.9], ['worker', 4, 1]),
      w(['worker', 10, 0.8], ['runner', 4, 0.6]),
      w(['soldier', 2, 2.5], ['worker', 8, 0.8]),
    ],
  },
  {
    name: 'Garden Maze', sugar: 36, tough: 2.6,
    path: [[0, 8], [3, 8], [3, 1], [7, 1], [7, 6], [11, 6], [11, 1], [14, 1], [14, 8]],
    waves: [
      w(['worker', 8, 1.1]),
      w(['runner', 8, 0.8]),
      w(['soldier', 3, 2], ['worker', 6, 0.9]),
      w(['worker', 12, 0.7], ['runner', 6, 0.5]),
      w(['soldier', 5, 1.6], ['runner', 8, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 14, 0.5]),
    ],
  },
  {
    name: 'Short Cut', sugar: 44, tough: 2.7,
    path: [[0, 5], [6, 5], [6, 2], [10, 2], [10, 8], [14, 8], [14, 4]],
    waves: [
      w(['worker', 10, 0.9]),
      w(['runner', 10, 0.6]),
      w(['soldier', 4, 1.6], ['runner', 6, 0.5]),
      w(['worker', 16, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 10, 0.5]),
      w(['runner', 16, 0.35]),
      w(['soldier', 10, 1], ['runner', 10, 0.4]),
    ],
  },
  {
    name: 'The Queen', sugar: 48, tough: 3.6,
    path: [[0, 1], [12, 1], [12, 4], [2, 4], [2, 7], [14, 7], [14, 3]],
    waves: [
      w(['worker', 10, 0.9]),
      w(['runner', 12, 0.55]),
      w(['soldier', 5, 1.4], ['worker', 8, 0.6]),
      w(['worker', 18, 0.45]),
      w(['soldier', 8, 1], ['runner', 8, 0.4]),
      w(['runner', 20, 0.3]),
      w(['soldier', 12, 0.8]),
      w(['worker', 8, 0.6], ['queen', 1, 2], ['soldier', 6, 1.2]),
    ],
  },
  {
    name: 'The Fork', sugar: 50, tough: 4.6,
    paths: [
      [[0, 4], [4, 4], [4, 1], [11, 1], [11, 4], [14, 4]],
      [[0, 4], [4, 4], [4, 8], [11, 8], [11, 4], [14, 4]],
    ],
    waves: [
      w(['worker', 10, 0.8]),
      w(['runner', 12, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 8, 0.6]),
      w(['worker', 20, 0.4]),
      w(['soldier', 8, 0.9], ['runner', 10, 0.4]),
      w(['runner', 22, 0.28]),
      w(['soldier', 14, 0.7], ['worker', 10, 0.4]),
    ],
  },
  {
    name: 'Two Anthills', sugar: 52, tough: 3.0,
    paths: [
      [[0, 1], [7, 1], [7, 5], [14, 5]],
      [[0, 8], [10, 8], [10, 5], [14, 5]],
    ],
    waves: [
      w(['worker', 12, 0.7]),
      w(['runner', 14, 0.45]),
      w(['soldier', 8, 1], ['worker', 10, 0.5]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 12, 0.35]),
      w(['runner', 26, 0.25]),
      w(['soldier', 16, 0.6]),
      w(['worker', 10, 0.5], ['queen', 1, 2, 0], ['soldier', 10, 0.8]),
    ],
  },
  {
    name: 'Three Ways', sugar: 56, tough: 4.7,
    paths: [
      [[0, 5], [3, 5], [3, 1], [12, 1], [12, 5], [14, 5]],
      [[0, 5], [14, 5]],
      [[0, 5], [3, 5], [3, 8], [12, 8], [12, 5], [14, 5]],
    ],
    waves: [
      w(['worker', 12, 0.7]),
      w(['runner', 15, 0.45]),
      w(['soldier', 9, 0.9], ['worker', 12, 0.5]),
      w(['worker', 24, 0.32]),
      w(['soldier', 12, 0.7], ['runner', 12, 0.35]),
      w(['runner', 30, 0.22]),
      w(['soldier', 18, 0.55], ['worker', 12, 0.4]),
      w(['soldier', 12, 0.7], ['queen', 1, 2, 0], ['runner', 15, 0.3]),
    ],
  },
  {
    name: 'Both Sides', sugar: 58, tough: 3.2,
    paths: [
      [[0, 1], [13, 1], [13, 4], [8, 4]],
      [[15, 8], [2, 8], [2, 6], [8, 6], [8, 4]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 10, 0.8], ['worker', 12, 0.45]),
      w(['worker', 26, 0.3]),
      w(['soldier', 14, 0.6], ['runner', 14, 0.3]),
      w(['runner', 32, 0.2]),
      w(['soldier', 20, 0.5]),
      w(['worker', 14, 0.4], ['queen', 1, 2, 0], ['queen', 1, 2, 1], ['soldier', 10, 0.7]),
    ],
  },
  {
    name: 'Queen\'s Return', sugar: 62, tough: 3.0,
    paths: [
      [[0, 1], [7, 1], [7, 3], [11, 3], [11, 5], [14, 5]],
      [[0, 8], [7, 8], [7, 6], [11, 6], [11, 5], [14, 5]],
      [[0, 1], [3, 1], [3, 8], [7, 8], [7, 6], [11, 6], [11, 5], [14, 5]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 18, 0.38]),
      w(['soldier', 10, 0.8], ['worker', 14, 0.4]),
      w(['worker', 28, 0.28]),
      w(['soldier', 14, 0.6], ['runner', 16, 0.3]),
      w(['runner', 34, 0.2]),
      w(['soldier', 20, 0.45], ['worker', 14, 0.35]),
      w(['queen', 1, 3, 0], ['soldier', 10, 0.6], ['queen', 1, 3, 1]),
      w(['runner', 20, 0.25], ['queen', 1, 2, 2], ['soldier', 16, 0.5], ['queen', 1, 2, 0]),
    ],
  },
  {
    name: 'Fire Ants!', sugar: 56, tough: 3.0,
    path: [[0, 7], [4, 7], [4, 2], [9, 2], [9, 7], [13, 7], [13, 1], [15, 1]],
    waves: [
      w(['worker', 12, 0.7]),
      w(['fire', 3, 2.5], ['worker', 8, 0.6]),
      w(['runner', 14, 0.45], ['fire', 3, 1.8]),
      w(['soldier', 8, 1], ['fire', 4, 1.5]),
      w(['fire', 8, 1.2], ['worker', 14, 0.4]),
      w(['soldier', 10, 0.8], ['runner', 12, 0.35]),
      w(['fire', 12, 0.9], ['soldier', 8, 0.8]),
    ],
  },
  {
    name: 'Tunnel Trouble', sugar: 58, tough: 3.6, dig: 1,
    path: [[0, 2], [12, 2], [12, 5], [3, 5], [3, 8], [15, 8]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['worker', 12, 0.45]),
      w(['worker', 24, 0.3]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['fire', 6, 1.2], ['runner', 20, 0.25]),
      w(['soldier', 16, 0.55], ['worker', 14, 0.35]),
      w(['queen', 1, 2], ['soldier', 10, 0.6], ['fire', 6, 1]),
    ],
  },
  {
    name: 'Flying Ants', sugar: 60, tough: 4.0,
    path: [[0, 8], [3, 8], [3, 1], [8, 1], [8, 8], [12, 8], [12, 1], [15, 1]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['flyer', 6, 1.2], ['worker', 10, 0.5]),
      w(['runner', 16, 0.4], ['flyer', 6, 0.9]),
      w(['soldier', 10, 0.8], ['flyer', 8, 0.7]),
      w(['flyer', 16, 0.5]),
      w(['soldier', 12, 0.6], ['fire', 6, 1], ['flyer', 8, 0.6]),
      w(['runner', 24, 0.25], ['flyer', 14, 0.4]),
      w(['queen', 1, 2], ['flyer', 20, 0.35], ['soldier', 10, 0.6]),
    ],
  },
  {
    name: 'Jelly Jumble', sugar: 62, tough: 4.0, smart: true,
    paths: [
      [[0, 5], [3, 5], [3, 1], [9, 1], [9, 4], [15, 4]],
      [[0, 5], [3, 5], [3, 8], [9, 8], [9, 4], [15, 4]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['jelly', 6, 1.4], ['worker', 10, 0.5]),
      w(['runner', 18, 0.4], ['jelly', 6, 1]),
      w(['fire', 6, 1.2], ['jelly', 8, 0.9]),
      w(['soldier', 12, 0.7], ['runner', 14, 0.3]),
      w(['jelly', 18, 0.6]),
      w(['fire', 10, 0.8], ['jelly', 12, 0.6], ['runner', 12, 0.3]),
      w(['queen', 1, 2, 0], ['jelly', 16, 0.5], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Off the Rails', sugar: 66, tough: 1.8, dig: 1,
    paths: [
      [[0, 1], [5, 1], [5, 4], [15, 4]],
      [[0, 8], [9, 8], [9, 4], [15, 4]],
    ],
    surprise: { wave: 4, path: [[15, 9], [11, 9], [11, 6], [14, 6], [14, 4], [15, 4]] },
    waves: [
      w(['worker', 16, 0.5]),
      w(['flyer', 8, 0.9], ['runner', 14, 0.4]),
      w(['jelly', 8, 1], ['soldier', 8, 0.8]),
      w(['worker', 20, 0.35], ['fire', 6, 1]),
      w(['flyer', 14, 0.5], ['jelly', 10, 0.7]),
      w(['soldier', 14, 0.55], ['fire', 8, 0.8]),
      w(['runner', 30, 0.2], ['flyer', 12, 0.4]),
      w(['jelly', 16, 0.5], ['fire', 10, 0.6], ['soldier', 10, 0.5]),
      w(['queen', 1, 2, 0], ['flyer', 16, 0.35], ['queen', 1, 2, 1], ['jelly', 12, 0.5], ['queen', 1, 2, 2]),
    ],
  },
]);

// ---- A new round -------------------------------------------------------------------------------

let nextId = 1;

/** Grid cells along the path, in order (each run walked one tile at a time). */
function walk(points) {
  const cells = [[...points[0]]];
  for (let i = 1; i < points.length; i++) {
    let [c, r] = cells[cells.length - 1];
    const [tc, tr] = points[i];
    while (c !== tc || r !== tr) {
      if (c !== tc) c += Math.sign(tc - c); else r += Math.sign(tr - r);
      cells.push([c, r]);
    }
  }
  return cells;
}

/** A route through these points (board pixels): its line, and how far along each corner is. */
function lineRoute(points, extra = {}) {
  const seg = [0];
  for (let i = 1; i < points.length; i++) seg.push(seg[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return { points, seg, length: seg[seg.length - 1], cells: [], ...extra };
}

/** A level's path ([col, row] corners) on the board as laid out (mirrored, turned), as a route. */
function makeRoute(path, { flipX, flipY, tall }) {
  const pts = path
    .map(([c, r]) => [flipX ? COLS - 1 - c : c, flipY ? ROWS - 1 - r : r])
    .map(([c, r]) => (tall ? [r, c] : [c, r]));
  return { ...lineRoute(pts.map(([c, r]) => ({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE }))), cells: walk(pts) };
}

/** A level's routes: [[col, row], ...] each. */
export const routesOf = (L) => L.paths ?? [L.path];

/** A small seeded random number maker (0..1), so a layout can be made again. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Grass tiles where rocks go: some inside corners of the path (never all of
 * them), then tiles beside the path. Returns [[c, r], ...].
 */
function placeRocks(levelIndex, routeCells, keys, cols, rows, rand) {
  const want = ROCKS[levelIndex] ?? ROCKS[ROCKS.length - 1];
  const grass = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !keys.has(`${c},${r}`);
  const corners = [], seen = new Set();
  for (const cells of routeCells) {
    for (let i = 1; i < cells.length - 1; i++) {
      const [pc, pr] = cells[i - 1], [c, r] = cells[i], [nc, nr] = cells[i + 1];
      if (pc === nc || pr === nr) continue; // not a turn
      const ic = pc + nc - c, ir = pr + nr - r;
      const k = `${ic},${ir}`;
      if (grass(ic, ir) && !seen.has(k)) { seen.add(k); corners.push([ic, ir]); }
    }
  }
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const maxCorners = Math.min(want, Math.floor(corners.length * CORNER_SHARE));
  const rocks = shuffle(corners).slice(0, maxCorners);
  const taken = new Set([...seen]); // the free corners stay free
  const beside = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    if (!grass(c, r) || taken.has(`${c},${r}`)) continue;
    let near = false;
    for (let dc = -1; dc <= 1 && !near; dc++) for (let dr = -1; dr <= 1; dr++) if (keys.has(`${c + dc},${r + dr}`)) { near = true; break; }
    if (near) beside.push([c, r]);
  }
  shuffle(beside);
  // Spread them out: no two rocks side by side.
  for (const p of beside) {
    if (rocks.length >= want) break;
    if (rocks.some(([c, r]) => Math.abs(c - p[0]) <= 1 && Math.abs(r - p[1]) <= 1)) continue;
    rocks.push(p);
  }
  return rocks;
}

/**
 * A new round of a level. opts: tall (phone upright: the level turned on its
 * side); seed (a number: picks the mirroring and where the rocks go; leave it
 * out for the level as drawn, with the same rocks every time).
 */
export function newRound(levelIndex = 0, opts = {}) {
  levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  const base = LEVELS[levelIndex];
  const tall = Boolean(opts.tall);
  const cols = tall ? ROWS : COLS, rows = tall ? COLS : ROWS;
  const seeded = opts.seed != null;
  const rand = rng(seeded ? opts.seed : 1 + levelIndex);
  const flipX = opts.flipX ?? (seeded && rand() < 0.5);
  const flipY = opts.flipY ?? (seeded && rand() < 0.5);
  const xf = { flipX, flipY, tall };
  const routes = routesOf(base).map((path) => makeRoute(path, xf));
  const cells = [], keys = new Set();
  for (const rt of routes) for (const [c, r] of rt.cells) if (!keys.has(`${c},${r}`)) { keys.add(`${c},${r}`); cells.push([c, r]); }
  const hills = [];
  for (const rt of routes) if (!hills.some((h) => h.x === rt.points[0].x && h.y === rt.points[0].y)) hills.push(rt.points[0]);
  const first = routes[0];
  const rockList = placeRocks(levelIndex, routes.map((rt) => rt.cells), keys, cols, rows, rand);
  // Flying ants: a straight line through the air from each anthill to the basket.
  const basketAt = first.points[first.points.length - 1];
  if (base.waves.some((g) => g.some(([kind]) => ANTS[kind]?.fly))) for (const h of hills) routes.push(lineRoute([h, basketAt], { air: true }));
  return {
    levelIndex, level: base, tall, cols, rows,
    W: cols * TILE, H: rows * TILE,
    seed: seeded ? opts.seed : null, flipX, flipY, xf,
    rocks: new Set(rockList.map(([c, r]) => `${c},${r}`)),
    rockList,
    // path: every route, plus the first one's line (and every tile on any route).
    path: { routes, points: first.points, seg: first.seg, length: first.length, cells, keys },
    hill: hills[0],
    hills,
    basket: first.points[first.points.length - 1],
    phase: 'build',            // build | wave | won | lost
    wave: 0,                   // waves started so far
    waves: base.waves.length,
    queue: [],                 // spawns left this wave: { kind, at, route }
    waveT: 0,
    time: 0,
    spawned: 0,
    walked: 0,                 // ants sent down the paths
    pickRoute: rng((seeded ? opts.seed : 1 + levelIndex) * 7919 + 13), // which way each ant goes (at random)
    flown: 0,                  // flying ants sent (they take turns too)
    sugar: base.sugar,
    candies: CANDIES,          // in the basket
    stolen: 0,                 // carried home by ants
    ants: [],
    towers: [],
    shots: [],                 // flying lollipops and soda bottles
    stats: { popped: 0, built: 0, eaten: 0, dug: 0 },
    danger: routes.map(() => 0), // pops on each route (fading after each wave): clever ants avoid them
    pops: [],                  // where ants got popped since the last tunnel: { route, d }
    tunnels: [],               // dug this game: { route (the new one), from, a, b } (a, b: the holes)
    why: null,
    events: [],
  };
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** A point d px along a route (the first, unless you say) from its anthill. */
export function pointAt(s, d, route = 0) {
  const rt = s.path.routes[route] ?? s.path.routes[0];
  const { points, seg } = rt;
  d = Math.max(0, Math.min(rt.length, d));
  let i = 1;
  while (i < seg.length - 1 && seg[i] < d) i++;
  const a = points[i - 1], b = points[i];
  const k = seg[i] === seg[i - 1] ? 0 : (d - seg[i - 1]) / (seg[i] - seg[i - 1]);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: Math.sign(b.x - a.x), dy: Math.sign(b.y - a.y) };
}
export const antAt = (s, a) => pointAt(s, a.d, a.route ?? 0);
/** How long the route an ant is on is. */
export const routeLength = (s, a) => (s.path.routes[a.route ?? 0] ?? s.path.routes[0]).length;

// ---- Building ----------------------------------------------------------------------------------

export const cellAt = (x, y) => [Math.floor(x / TILE), Math.floor(y / TILE)];
export const towerOn = (s, c, r) => s.towers.find((t) => t.c === c && t.r === r) ?? null;

export const isRock = (s, c, r) => Boolean(s.rocks?.has(`${c},${r}`));

/** Can a tower go on this tile? (grass, on the board, no rock, free.) */
export function canBuildHere(s, c, r) {
  if (c < 0 || r < 0 || c >= s.cols || r >= s.rows) return false;
  if (s.path.keys.has(`${c},${r}`)) return false;
  if (isRock(s, c, r)) return false;
  return !towerOn(s, c, r);
}

export function build(s, kind, c, r) {
  if (!TOWERS[kind] || s.phase === 'won' || s.phase === 'lost') return false;
  if (!canBuildHere(s, c, r) || s.sugar < TOWERS[kind].cost) return false;
  s.sugar -= TOWERS[kind].cost;
  const t = { id: nextId++, kind, c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, level: 1, spent: TOWERS[kind].cost, cool: 0.2, aim: 0 };
  s.towers.push(t);
  s.stats.built += 1;
  s.events.push({ type: 'build', kind, x: t.x, y: t.y });
  return t;
}

export function upgrade(s, t) {
  const cost = upgradeCost(t);
  if (cost == null || s.sugar < cost || s.phase === 'won' || s.phase === 'lost') return false;
  s.sugar -= cost;
  t.level += 1;
  t.spent += cost;
  s.events.push({ type: 'upgrade', kind: t.kind, level: t.level, x: t.x, y: t.y });
  return true;
}

export function sell(s, t) {
  if (!s.towers.includes(t) || s.phase === 'won' || s.phase === 'lost') return 0;
  const back = sellValue(t);
  s.sugar += back;
  s.towers = s.towers.filter((o) => o !== t);
  s.events.push({ type: 'sell', x: t.x, y: t.y, sugar: back });
  return back;
}

// ---- Waves ----------------------------------------------------------------------------------------

export const canSendWave = (s) => s.phase === 'build' && s.wave < s.waves;

/** Send the next wave of ants. */
export function sendWave(s) {
  if (!canSendWave(s)) return false;
  if (s.level.surprise?.wave === s.wave + 1) surpriseHill(s);
  const groups = s.level.waves[s.wave];
  let at = 0;
  s.queue = [];
  for (const [kind, count, gap, route] of groups) {
    for (let i = 0; i < count; i++) { s.queue.push({ kind, at, route }); at += gap; }
    at += 1;
  }
  s.wave += 1;
  s.waveT = 0;
  s.phase = 'wave';
  s.events.push({ type: 'wave', wave: s.wave, of: s.waves, ants: s.queue.length });
  return true;
}

/** What's coming next: [{ kind, count }] for the next wave (for the HUD). */
export function nextWave(s) {
  const groups = s.level.waves[s.wave];
  if (!groups) return [];
  const by = {};
  for (const [kind, count] of groups) by[kind] = (by[kind] ?? 0) + count;
  return Object.entries(by).map(([kind, count]) => ({ kind, count }));
}

// ---- The clock -------------------------------------------------------------------------------------

export function step(s, dt) {
  s.time += dt;
  let left = dt;
  while (left > 0 && s.phase === 'wave') {
    const h = Math.min(1 / 60, left);
    left -= h;
    tick(s, h);
  }
}

function newAnt(s, kind, route, d = 0) {
  const hp = antHp(s, kind);
  return { id: nextId++, kind, hp, max: hp, d, dir: 1, route, carry: 0, slow: 1, hit: 0, blown: 0, wob: (nextId * 0.37) % 1, bites: ANTS[kind].bites ?? 0, chew: null, rest: 0 };
}

/** An ant's hp on this level and wave: later waves and levels are tougher. */
export const antHp = (s, kind) => Math.round(ANTS[kind].hp * s.level.tough * (1 + WAVE_TOUGHER * Math.max(0, s.wave - 1)));

function tick(s, h) {
  s.waveT += h;
  // Out of the anthill.
  while (s.queue.length && s.queue[0].at <= s.waveT) {
    const { kind, route: given } = s.queue.shift();
    // Take turns down the routes (unless the wave says which); clever ants
    // pick a quieter route; flying ants take the air.
    const route = ANTS[kind].fly ? airRoute(s) : given ?? chooseRoute(s);
    s.spawned += 1;
    s.ants.push(newAnt(s, kind, route));
    s.events.push({ type: 'spawn', kind, route });
  }
  moveAnts(s, h);
  for (const t of s.towers) fireTower(s, t, h);
  moveShots(s, h);
  for (const a of s.ants) { a.hit = Math.max(0, a.hit - h); a.blown = Math.max(0, a.blown - h); }
  // Wave over?
  if (s.phase === 'wave' && !s.queue.length && !s.ants.length) {
    if (s.wave >= s.waves) {
      end(s, 'won', 'done');
    } else {
      const bonus = WAVE_BONUS + s.wave;
      s.sugar += bonus;
      s.shots = []; // nothing left to hit
      s.danger = s.danger.map((d) => d / 2); // the ants forget, a bit
      s.phase = 'build';
      s.events.push({ type: 'waveDone', wave: s.wave, sugar: bonus });
    }
  }
}

function moveAnts(s, h) {
  for (const a of [...s.ants]) {
    const L = routeLength(s, a);
    // Sticky caramel nearby slows it (the stickiest pot wins).
    const p = antAt(s, a);
    const under = isUnder(s, a);
    let slow = 1;
    for (const t of under || ANTS[a.kind].fly ? [] : s.towers) {
      if (t.kind !== 'caramel') continue;
      const st = towerStats('caramel', t.level);
      if (Math.hypot(t.x - p.x, t.y - p.y) <= st.range) slow = Math.min(slow, st.slow);
    }
    // The Queen is too grand to get very stuck.
    a.slow = a.kind === 'queen' ? Math.max(slow, 0.75) : slow;
    if (a.bites && chew(s, a, p, under, h)) continue;
    const v = ANTS[a.kind].speed * a.slow * (a.carry ? CARRY_SLOW : 1);
    a.d += a.dir * v * h;
    if (a.dir > 0 && a.d >= L) {
      // At the basket: grab what it can carry (if any are left), and head home.
      a.d = L;
      a.dir = -1;
      const n = Math.min(ANTS[a.kind].carry, s.candies);
      if (n > 0) {
        s.candies -= n;
        a.carry = n;
        s.events.push({ type: 'grab', id: a.id, n, left: s.candies });
      }
    } else if (a.dir < 0 && a.d <= 0) {
      // Home.
      s.ants = s.ants.filter((o) => o !== a);
      if (a.carry) {
        s.stolen += a.carry;
        s.events.push({ type: 'stolen', n: a.carry, stolen: s.stolen });
        if (s.stolen >= CANDIES) { end(s, 'lost', 'stolen'); return; }
      }
    }
  }
}

/** How close an ant is to getting home with a candy (carriers first). */
const progress = (s, a) => (a.dir > 0 ? a.d : 2 * routeLength(s, a) - a.d);

function inRange(s, t, range) {
  return s.ants.filter((a) => { if (isUnder(s, a)) return false; const p = antAt(s, a); return Math.hypot(p.x - t.x, p.y - t.y) <= range; });
}

function fireTower(s, t, h) {
  if (t.kind === 'caramel') return;
  t.cool -= h;
  if (t.cool > 0) return;
  const st = towerStats(t.kind, t.level);
  const near = inRange(s, t, st.range);
  if (!near.length) return;
  t.cool = st.every;
  // A fire ant chewing a tower comes first; then whoever is closest to getting home.
  const chewing = near.filter((a) => a.chew);
  const target = (chewing.length ? chewing : near).reduce((a, b) => (progress(s, b) > progress(s, a) ? b : a));
  const p = antAt(s, target);
  t.aim = Math.atan2(p.y - t.y, p.x - t.x);
  if (t.kind === 'lollipop') {
    s.shots.push({ id: nextId++, kind: 'lollipop', x: t.x, y: t.y - 10, target: target.id, dmg: st.dmg, speed: 430 });
    s.events.push({ type: 'shoot', kind: 'lollipop', x: t.x, y: t.y });
  } else if (t.kind === 'fizzer') {
    // A bottle lobbed at where it is now: it bursts when it lands.
    s.shots.push({ id: nextId++, kind: 'fizzer', x: t.x, y: t.y - 10, fx: t.x, fy: t.y - 10, tx: p.x, ty: p.y, t: 0, flight: 0.45, dmg: st.dmg, splash: st.splash });
    s.events.push({ type: 'shoot', kind: 'fizzer', x: t.x, y: t.y });
  } else if (t.kind === 'fan') {
    // A gust: everything in range is blown back the way it came, and dizzy.
    // (Sticky ants don't blow far, and each gets a breather before the next
    // gust can move it, so an ant always gets somewhere in the end.)
    for (const a of near) {
      if (!a.blown) {
        stopChew(s, a, true);
        a.d = Math.max(0, Math.min(routeLength(s, a), a.d - a.dir * st.push * a.slow * (a.kind === 'queen' ? 0.3 : 1)));
        a.blown = BLOWN_SECS;
      }
      hurt(s, a, st.dmg);
    }
    s.events.push({ type: 'gust', x: t.x, y: t.y, range: st.range, n: near.length });
  }
}

function moveShots(s, h) {
  for (const sh of [...s.shots]) {
    if (sh.kind === 'lollipop') {
      const a = s.ants.find((o) => o.id === sh.target);
      if (!a || isUnder(s, a)) { s.shots = s.shots.filter((o) => o !== sh); continue; }
      const p = antAt(s, a);
      const dx = p.x - sh.x, dy = p.y - sh.y, dist = Math.hypot(dx, dy);
      const stepLen = sh.speed * h;
      if (dist <= stepLen + ANTS[a.kind].r * 0.5) {
        s.shots = s.shots.filter((o) => o !== sh);
        hurt(s, a, sh.dmg);
        s.events.push({ type: 'bonk', x: p.x, y: p.y });
      } else {
        sh.x += (dx / dist) * stepLen;
        sh.y += (dy / dist) * stepLen;
        sh.spin = (sh.spin ?? 0) + h * 14;
      }
    } else {
      sh.t += h;
      const k = Math.min(1, sh.t / sh.flight);
      sh.x = sh.fx + (sh.tx - sh.fx) * k;
      sh.y = sh.fy + (sh.ty - sh.fy) * k - Math.sin(k * Math.PI) * 40;
      if (k >= 1) {
        s.shots = s.shots.filter((o) => o !== sh);
        const hit = s.ants.filter((a) => { if (isUnder(s, a)) return false; const p = antAt(s, a); return Math.hypot(p.x - sh.tx, p.y - sh.ty) <= sh.splash; });
        for (const a of hit) hurt(s, a, sh.dmg);
        s.events.push({ type: 'fizz', x: sh.tx, y: sh.ty, r: sh.splash, n: hit.length });
      }
    }
  }
}

function hurt(s, a, dmg) {
  if (!s.ants.includes(a) || dmg <= 0) return;
  a.hp -= dmg;
  a.hit = 0.15;
  if (a.hp > 0) return;
  const p = antAt(s, a);
  s.ants = s.ants.filter((o) => o !== a);
  stopChew(s, a);
  remember(s, a);
  const sugar = ANTS[a.kind].sugar;
  s.sugar += sugar;
  s.stats.popped += 1;
  s.events.push({ type: 'pop', kind: a.kind, x: p.x, y: p.y, sugar });
  if (a.carry) {
    // The candy rolls back into the basket.
    s.candies += a.carry;
    s.events.push({ type: 'saved', n: a.carry, x: p.x, y: p.y, left: s.candies });
  }
  // A jelly ant splits into jelly beans, which run for the basket.
  const n = ANTS[a.kind].split ?? 0;
  if (n) {
    const L = routeLength(s, a);
    for (let k = 0; k < n; k++) s.ants.push(newAnt(s, 'bean', a.route ?? 0, Math.max(0, Math.min(L - 1, a.d + (k - (n - 1) / 2) * 16))));
    s.events.push({ type: 'split', x: p.x, y: p.y, n });
  }
}

// ---- Fire ants ----------------------------------------------------------------------------------

/**
 * A fire ant's turn at chewing: true while it's busy (so it doesn't walk).
 * Beside a tower (and not carrying a candy), it stops and bites; a bite
 * knocks the tower down a level, or eats a level 1 tower up.
 */
function chew(s, a, p, under, h) {
  if (a.chew) {
    const t = s.towers.find((o) => o.id === a.chew.tower);
    if (!t) { a.chew = null; return false; }
    a.chew.t -= h;
    t.chewed = 1 - a.chew.t / CHEW_SECS;
    if (a.chew.t > 0) return true;
    stopChew(s, a, true);
    a.bites -= 1;
    bite(s, t);
    return false;
  }
  a.rest = Math.max(0, a.rest - h);
  if (a.rest > 0 || a.carry || under) return false;
  const t = s.towers.find((o) => !o.chewer && Math.hypot(o.x - p.x, o.y - p.y) <= CHEW_REACH);
  if (!t) return false;
  a.chew = { tower: t.id, t: CHEW_SECS };
  t.chewer = a.id;
  t.chewed = 0;
  s.events.push({ type: 'chew', x: t.x, y: t.y });
  return true;
}

/** Stop chewing (popped, blown away, or done). rest: walk on a while first. */
function stopChew(s, a, rest = false) {
  if (!a.chew) return;
  const t = s.towers.find((o) => o.id === a.chew.tower);
  if (t) { t.chewer = null; t.chewed = 0; }
  a.chew = null;
  if (rest) a.rest = CHEW_REST;
}

function bite(s, t) {
  if (t.level > 1) {
    t.spent -= TOWERS[t.kind].cost * t.level;
    t.level -= 1;
    s.events.push({ type: 'chomp', kind: t.kind, level: t.level, x: t.x, y: t.y });
  } else {
    s.towers = s.towers.filter((o) => o !== t);
    s.stats.eaten += 1;
    s.events.push({ type: 'eaten', kind: t.kind, x: t.x, y: t.y });
  }
}

// ---- Clever colonies -------------------------------------------------------------------------------

const clever = (s) => Boolean(s.level.smart || s.level.dig);

/** Is this ant in a tunnel (can't be hit)? */
export function isUnder(s, a) {
  const u = s.path.routes[a.route ?? 0]?.under;
  return Boolean(u) && a.d > u[0] + 2 && a.d < u[1] - 2;
}

/** Which way a new ant goes: any route at random, unless another has had clearly fewer pops. */
function chooseRoute(s) {
  const ground = s.path.routes.map((rt, i) => (rt.air ? -1 : i)).filter((i) => i >= 0);
  const n = ground.length;
  s.walked++;
  const turn = ground[Math.floor(s.pickRoute() * n)];
  if (!clever(s) || n < 2) return turn;
  let best = turn;
  for (const r of ground) if (s.danger[r] < s.danger[best]) best = r;
  return s.danger[turn] - s.danger[best] >= PICKY ? best : turn;
}

/** Flying ants take turns through the air (one way from each anthill). */
function airRoute(s) {
  const air = s.path.routes.map((rt, i) => (rt.air ? i : -1)).filter((i) => i >= 0);
  return air.length ? air[s.flown++ % air.length] : chooseRoute(s);
}

/** Is this route through the air? */
export const isAir = (s, a) => Boolean(s.path.routes[a.route ?? 0]?.air);

/**
 * A new anthill pops up, with its own path to the basket. Towers in the
 * way are sold back in full, and rocks in the way roll off.
 */
function surpriseHill(s) {
  const rt = makeRoute(s.level.surprise.path, s.xf);
  for (const [c, r] of rt.cells) {
    const k = `${c},${r}`;
    const t = towerOn(s, c, r);
    if (t) {
      s.sugar += t.spent;
      s.towers = s.towers.filter((o) => o !== t);
      s.events.push({ type: 'bumped', kind: t.kind, x: t.x, y: t.y, sugar: t.spent });
    }
    if (s.rocks.has(k)) { s.rocks.delete(k); s.rockList = s.rockList.filter(([rc, rr]) => rc !== c || rr !== r); }
    if (!s.path.keys.has(k)) { s.path.keys.add(k); s.path.cells.push([c, r]); }
  }
  s.path.routes.push(rt);
  s.danger.push(0);
  const h = rt.points[0];
  if (!s.hills.some((o) => o.x === h.x && o.y === h.y)) s.hills.push(h);
  s.events.push({ type: 'newHill', x: h.x, y: h.y, route: s.path.routes.length - 1 });
}

/** An ant got popped: the colony remembers where (and may dig round it). */
function remember(s, a) {
  const r = a.route ?? 0;
  if (!clever(s) || s.path.routes[r]?.air) return;
  s.danger[r] = (s.danger[r] ?? 0) + 1;
  if (s.tunnels.length >= (s.level.dig ?? 0) || s.path.routes[r].under) return;
  s.pops.push({ route: r, d: a.d });
  const here = s.pops.filter((q) => q.route === r && Math.abs(q.d - a.d) <= DIG_SPOT);
  if (here.length < DIG_AFTER) return;
  const mid = here.reduce((m, q) => m + q.d, 0) / here.length;
  if (dig(s, r, mid)) s.pops = s.pops.filter((q) => q.route !== r);
}

/**
 * Dig a tunnel on route r round the spot d along it: a new route that goes
 * underground from a hole a few tiles before the spot to one a few after.
 * Returns the new route's number, or null if there's no room.
 */
export function dig(s, r, d) {
  const rt = s.path.routes[r];
  if (!rt || rt.under || rt.dug) return null;
  const cells = rt.cells;
  const n = cells.length;
  const i = Math.round(d / TILE);
  const ia = Math.max(1, i - DIG_HALF), ib = Math.min(n - 2, i + DIG_HALF);
  if (ib - ia < 3) return null;
  const centre = ([c, rr]) => ({ x: (c + 0.5) * TILE, y: (rr + 0.5) * TILE });
  const points = [...cells.slice(0, ia + 1), ...cells.slice(ib)].map(centre);
  const seg = [0];
  for (let k = 1; k < points.length; k++) seg.push(seg[k - 1] + Math.hypot(points[k].x - points[k - 1].x, points[k].y - points[k - 1].y));
  const a = points[ia], b = points[ia + 1];
  const route = { points, seg, length: seg[seg.length - 1], cells: [...cells.slice(0, ia + 1), ...cells.slice(ib)], under: [seg[ia], seg[ia + 1]], from: r };
  rt.dug = true;
  s.path.routes.push(route);
  s.danger.push(0);
  const k = s.path.routes.length - 1;
  s.tunnels.push({ route: k, from: r, a, b });
  s.stats.dug += 1;
  s.events.push({ type: 'dig', route: k, a, b });
  return k;
}

function end(s, phase, why) {
  if (s.phase === 'won' || s.phase === 'lost') return;
  s.phase = phase;
  s.why = why;
  s.shots = [];
  s.events.push({ type: phase === 'won' ? 'win' : 'lose', why });
}

// ---- Summary ------------------------------------------------------------------------------------

export function summary(s) {
  const won = s.phase === 'won';
  return {
    won,
    why: s.why,
    stolen: s.stolen,
    kept: CANDIES - s.stolen,
    popped: s.stats.popped,
    waves: s.wave,
    level: s.levelIndex,
    // Stars: 3 for keeping every candy, 2 for losing 3 or fewer, else 1.
    stars: won ? (s.stolen === 0 ? 3 : s.stolen <= 3 ? 2 : 1) : 0,
  };
}
