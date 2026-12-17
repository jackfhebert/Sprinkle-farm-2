// Caterpillar Crawl: the rules (no DOM). A snake game. The hungry
// caterpillar crawls round a garden on a grid; steer it to the leaves. Each
// leaf makes it a segment longer. Eat enough and it curls up into a cocoon
// and out comes a butterfly.
//
// Bumping a hedge, a rock or the garden's edge just stops it (turn and it
// goes again). Crawling into its own tail, or a ladybug, costs one of its
// three lives: it pops back to the start, short again, with the leaves it
// has eaten still counted. Out of lives, the try is over (nothing is lost:
// try again). Stars for lives left.
//
// The garden is a map of characters:
//   .  grass          #  hedge          o  rock
//   S  start (heading right, the body trailing left)
//   A, B  tunnels: two holes with the same letter, in one and out the other
//   L  a ladybug walking side to side     V  one walking up and down
// The last five levels break the garden's rules: a ghost of the
// caterpillar retracing its own path a little behind (touch it and it
// costs a life), a twisted garden (off the right edge, back on the left
// upside down, the other way up: its belly shows), leaves that only grow
// from seeds dropped along its own trail, a mirror twin behind a hedge that
// goes right when you go left (either one eating grows both), and a
// metamorphosis halfway: a cocoon, then a butterfly that flies over
// everything while the wind blows the leaves about.
//
// Units: cells; time in seconds.

export const LIVES = 3;
export const START_LEN = 3;
export const OUCH_SECS = 1.2;
export const WIND_SECS = 5;        // the wind turns this often (butterfly time)

const g = (...rows) => rows;

/**
 * The levels. speed: cells a second. goal: leaves to eat. onBoard: leaves
 * out at once. wrap: off one edge and back on the other. bugSpeed: the
 * ladybugs' cells a second. The strange ones: ghost { delay, len } (the
 * caterpillar's own path, retraced delay steps behind); twist (the side
 * edges join upside down); sprout { every, secs, max } (a seed dropped
 * every so many steps grows into a leaf; no leaves come otherwise); twin
 * (a mirror twin on the far side of the middle hedge); morph { at, secs,
 * drift, speed } (after `at` leaves, a cocoon for secs, then a butterfly;
 * the leaves drift a cell every `drift` seconds).
 */
export const LEVELS = Object.freeze([
  {
    name: 'Leafy Lawn', say: 'Eat the leaves! Arrow keys to steer.', speed: 4.5, goal: 10,
    map: g(
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '.....S................',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................'),
  },
  {
    name: 'Garden Rocks', say: 'Rocks are in the way. Go round!', speed: 5, goal: 12,
    map: g(
      '......................',
      '......................',
      '...o..........o.......',
      '..........o...........',
      '......................',
      '.................o....',
      '.....S......o.........',
      '......................',
      '...o..................',
      '..........o.......o...',
      '......................',
      '.....o.........o......',
      '......................',
      '......................'),
  },
  {
    name: 'Hedge Rows', say: 'Find the gaps in the hedges.', speed: 5, goal: 14,
    map: g(
      '......................',
      '......................',
      '..########..########..',
      '......................',
      '......................',
      '..########..########..',
      '......................',
      '...S..................',
      '......................',
      '..########..########..',
      '......................',
      '......................',
      '..########..########..',
      '......................'),
  },
  {
    name: 'Round and Round', say: 'Off one side, back on the other!', speed: 5.5, goal: 15, wrap: true,
    map: g(
      '......................',
      '......................',
      '......................',
      '.......####..####.....',
      '.......#........#.....',
      '.......#........#.....',
      '...S..................',
      '......................',
      '.......#........#.....',
      '.......#........#.....',
      '.......####..####.....',
      '......................',
      '......................',
      '......................'),
  },
  {
    name: 'Two Leaves', say: 'Two leaves at once. Yum!', speed: 5.5, goal: 16, onBoard: 2,
    map: g(
      '......................',
      '..o...........o.......',
      '......................',
      '.........##...........',
      '.........##.......o...',
      '......................',
      '.....S................',
      '...............##.....',
      '...............##.....',
      '..o...................',
      '.........o............',
      '..................o...',
      '......o...............',
      '......................'),
  },
  {
    name: 'Tunnel Garden', say: 'Crawl into a hole, out of the other!', speed: 6, goal: 16,
    map: g(
      '..........#...........',
      '..A.......#.......B...',
      '..........#...........',
      '..........#...........',
      '..........#...........',
      '......................',
      '...S..................',
      '......................',
      '..........#...........',
      '..........#...........',
      '..........#...........',
      '..........#...........',
      '..B.......#.......A...',
      '..........#...........'),
  },
  {
    name: 'Ladybug Lane', say: 'Don\'t bump the ladybugs!', speed: 6, goal: 18, bugSpeed: 2.5,
    map: g(
      '......................',
      '......................',
      '...L..................',
      '......................',
      '......................',
      '..............V.......',
      '.....S................',
      '......................',
      '......................',
      '.......V..............',
      '......................',
      '.............L........',
      '......................',
      '......................'),
  },
  {
    name: 'The Maze', say: 'A hedge maze! Find the way.', speed: 6, goal: 18,
    map: g(
      '......................',
      '.####.#####..#####.##.',
      '.#........#..#......#.',
      '.#.####...#..#..###.#.',
      '.#.#..........#.....#.',
      '...#..######..#.###...',
      '.S....#............#..',
      '......#....##......#..',
      '.#.##.#.##.......#.#..',
      '.#..........####.#....',
      '.#.####.#........###..',
      '.#......#..####.......',
      '.###.####........####.',
      '......................'),
  },
  {
    name: 'Speedy Spring', say: 'Zoom! It\'s faster now.', speed: 7.5, goal: 20, onBoard: 2,
    map: g(
      '......................',
      '......................',
      '....o.........o.......',
      '......................',
      '..........##..........',
      '..........##..........',
      '....S.................',
      '......................',
      '..........##..........',
      '..........##.......o..',
      '......................',
      '....o.........o.......',
      '......................',
      '......................'),
  },
  {
    name: 'The Big Garden', say: 'Everything! Turn into a butterfly!', speed: 7, goal: 24, onBoard: 2, bugSpeed: 2.5,
    map: g(
      '..........#...........',
      '..A.......#.......o...',
      '..........#...........',
      '....L.....#...........',
      '......................',
      '..o...........V.......',
      '...S..................',
      '......................',
      '...........####.......',
      '......o...............',
      '..........#.....L.....',
      '..........#...........',
      '..o.......#.......A...',
      '..........#...........'),
  },
  // ---- Off the rails: each one breaks a rule of the garden. ----
  {
    name: "Yesterday's Path", say: 'Your past self follows you. Keep away!', speed: 5.5, goal: 14, ghost: { delay: 22, len: 6 },
    map: g(
      '......................',
      '......................',
      '....o..........o......',
      '......................',
      '..........##..........',
      '......................',
      '..S...................',
      '......................',
      '..........##..........',
      '......................',
      '....o..........o......',
      '......................',
      '......................',
      '......................'),
  },
  {
    name: 'Twisty Garden', say: 'Off one side, back on the other, upside down!', speed: 5.5, goal: 15, twist: true,
    map: g(
      '......................',
      '......o...............',
      '...............o......',
      '......................',
      '.........####.........',
      '......................',
      '...S..................',
      '......................',
      '......................',
      '.........####.........',
      '......................',
      '......o...............',
      '...............o......',
      '......................'),
  },
  {
    name: 'Leafy Trail', say: 'Where you crawl, new leaves grow!', speed: 5.5, goal: 16, sprout: { every: 5, secs: 4, max: 3 },
    map: g(
      '......................',
      '......................',
      '...#######............',
      '......................',
      '..............o.......',
      '......................',
      '...S......o...........',
      '......................',
      '.......o..............',
      '......................',
      '............#######...',
      '......................',
      '......................',
      '......................'),
  },
  {
    name: 'Two Hearts', say: 'A mirror twin! Left makes it go right.', speed: 5, goal: 16, twin: true, onBoard: 2,
    map: g(
      '..........##..........',
      '..........##..........',
      '...o......##......o...',
      '..........##..........',
      '......o...##...o......',
      '..........##..........',
      '..S.......##..........',
      '..........##..........',
      '.....o....##....o.....',
      '..........##..........',
      '..o.......##.......o..',
      '..........##..........',
      '.......o..##..o.......',
      '..........##..........'),
  },
  {
    name: 'Metamorphosis', say: 'Halfway, you get wings!', speed: 6, goal: 18, onBoard: 2, twist: true, ghost: { delay: 22, len: 6 },
    morph: { at: 8, secs: 1.8, drift: 0.8, speed: 7 },
    map: g(
      '......................',
      '......................',
      '....##........##......',
      '....#..........#......',
      '..........o...........',
      '......................',
      '...S..................',
      '......................',
      '...........o..........',
      '....#..........#......',
      '....##........##......',
      '......................',
      '......................',
      '......................'),
  },
]);

export const DIRS = Object.freeze({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] });
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const DIR_OF = (dx, dy) => (dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up');

/** A seeded random, so a level plays the same way every time you play it the same way. */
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

/** Read a level's map. */
export function parseMap(L) {
  const rows = L.map, h = rows.length, w = rows[0].length;
  const solid = new Uint8Array(w * h); // 1 hedge, 2 rock
  const holes = {};
  const tunnels = new Map();
  const bugs = [];
  let start = { x: 3, y: Math.floor(h / 2) };
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const c = y * w + x;
    if (ch === '#') solid[c] = 1;
    else if (ch === 'o') solid[c] = 2;
    else if (ch === 'S') start = { x, y };
    else if (ch === 'L') bugs.push({ x, y, dx: 1, dy: 0 });
    else if (ch === 'V') bugs.push({ x, y, dx: 0, dy: 1 });
    else if (/[A-Z]/.test(ch)) (holes[ch] ??= []).push(c);
  }));
  for (const [a, b] of Object.values(holes)) if (b != null) { tunnels.set(a, b); tunnels.set(b, a); }
  return { w, h, solid, tunnels, bugs, start };
}

export function newRound(index, seed = 1) {
  const level = LEVELS[index];
  const m = parseMap(level);
  const s = {
    index, level, ...m,
    wrap: !!level.wrap,
    bugs: m.bugs.map((b) => ({ ...b })),
    body: [], prev: [], dir: 'right', queue: [], grow: 0, acc: 0, bugAcc: 0,
    lives: LIVES, eaten: 0, leaves: [],
    twist: !!level.twist, trail: [], seeds: [], form: 'cat', cocoonT: 0,
    wind: 'right', windT: WIND_SECS, driftAcc: 0,
    phase: 'ready', t: 0, ouchT: 0, stopped: false, steps: 0,
    rand: rng(7919 * (index + 1) + seed),
    events: [], result: null,
  };
  spawn(s);
  topUp(s);
  return s;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

const at = (s, x, y) => y * s.w + x;
/** Lay the caterpillar out at the start, short. */
function spawn(s) {
  const { x, y } = s.start;
  s.body = [];
  const len = s.form === 'fly' ? 1 : START_LEN;
  for (let i = 0; i < len; i++) s.body.push({ x: Math.max(0, x - i), y });
  s.prev = s.body.map((b) => ({ ...b }));
  // The path so far, oldest first (the ghost walks it).
  s.trail = s.body.map((b) => ({ x: b.x, y: b.y })).reverse();
  s.dir = 'right';
  s.queue = [];
  s.grow = 0;
  s.acc = 0;
  s.stopped = false;
  s.phase = 'ready';
}

/**
 * The cell one step from (x, y), or null off a garden with edges. In a
 * twisted garden the side edges join upside down: { flip: true }.
 */
function next(s, x, y, d) {
  const [dx, dy] = DIRS[d];
  let nx = x + dx, ny = y + dy;
  if (s.twist && ny >= 0 && ny < s.h && (nx < 0 || nx >= s.w)) return { x: (nx + s.w) % s.w, y: s.h - 1 - y, flip: true };
  if (s.wrap) { nx = (nx + s.w) % s.w; ny = (ny + s.h) % s.h; } else if (nx < 0 || ny < 0 || nx >= s.w || ny >= s.h) return null;
  return { x: nx, y: ny };
}
export const step1 = next;

/** The twin's cell for a cell (the mirror image across the middle). */
export const mirrorX = (s, x) => s.w - 1 - x;
/** The twin's body (the caterpillar's, mirrored), or none. */
export const twinBody = (s) => (s.level.twin ? s.body.map((b) => ({ ...b, x: mirrorX(s, b.x) })) : []);

/** The ghost: the cells of the path it's on now, head first (none until it has caught up). */
export function ghostCells(s, ahead = 0) {
  const G = s.level.ghost;
  if (!G || s.form !== 'cat') return [];
  const head = s.trail.length - 1 - G.delay + ahead;
  if (head < 0) return [];
  const out = [];
  for (let i = Math.min(head, s.trail.length - 1); i >= Math.max(0, head - G.len + 1); i--) out.push(s.trail[i]);
  return out;
}
const ghostAt = (s, x, y) => ghostCells(s).some((g) => g.x === x && g.y === y);

const onBody = (s, x, y) => s.body.some((b) => b.x === x && b.y === y);
const bugAt = (s, x, y) => s.bugs.some((b) => b.x === x && b.y === y);
const leafAt = (s, x, y) => s.leaves.findIndex((l) => l.x === x && l.y === y);

/** Cells the caterpillar's head can reach (ignoring its own body). */
function reachable(s) {
  const seen = new Uint8Array(s.w * s.h);
  const h = s.body[0];
  const todo = [at(s, h.x, h.y)];
  seen[todo[0]] = 1;
  while (todo.length) {
    const c = todo.pop();
    const x = c % s.w, y = (c - x) / s.w;
    for (const d of Object.keys(DIRS)) {
      let n = next(s, x, y, d);
      if (!n) continue;
      let nc = at(s, n.x, n.y);
      if (s.solid[nc] && s.form !== 'fly') continue;
      if (s.tunnels.has(nc) && !seen[nc]) { seen[nc] = 1; nc = s.tunnels.get(nc); }
      if (!seen[nc]) { seen[nc] = 1; todo.push(nc); }
    }
  }
  return seen;
}

/** Keep the right number of leaves out: on free grass the caterpillar can reach, not too close. */
function topUp(s) {
  // On a seedy level leaves only grow from seeds (one to start with, or if none are coming).
  if (s.level.sprout && (s.leaves.length || s.seeds.length)) return;
  const want = Math.min(s.level.onBoard ?? 1, s.level.goal - s.eaten);
  if (s.leaves.length >= want) return;
  const ok = reachable(s);
  const h = s.body[0];
  const spots = [];
  for (let c = 0; c < s.w * s.h; c++) {
    const x = c % s.w, y = (c - x) / s.w;
    // (The twin can reach the mirror of anywhere the caterpillar can.)
    const reach = ok[c] || (s.level.twin && ok[y * s.w + mirrorX(s, x)]);
    if (!reach || s.solid[c] || s.tunnels.has(c) || onBody(s, x, y) || bugAt(s, x, y) || leafAt(s, x, y) >= 0) continue;
    if (s.level.twin && onBody(s, mirrorX(s, x), y)) continue;
    if (Math.abs(x - h.x) + Math.abs(y - h.y) < 4) continue;
    if (s.level.twin && Math.abs(x - mirrorX(s, h.x)) + Math.abs(y - h.y) < 4) continue;
    // Not on a ladybug's lane.
    if (s.bugs.some((b) => (b.dy === 0 && b.y === y) || (b.dx === 0 && b.x === x))) continue;
    spots.push({ x, y });
  }
  while (s.leaves.length < want && spots.length) {
    const i = Math.floor(s.rand() * spots.length);
    s.leaves.push(spots.splice(i, 1)[0]);
  }
}

/** Steer. In 'ready' the first press sets it off. */
export function setDir(s, d) {
  if (!DIRS[d]) return false;
  if (s.phase === 'ready') {
    if (d === OPP[s.dir]) return false;
    s.dir = d;
    s.phase = 'run';
    s.acc = 1 / s.level.speed; // go straight away
    s.events.push({ type: 'go' });
    return true;
  }
  if (s.phase !== 'run') return false;
  const last = s.queue[s.queue.length - 1] ?? s.dir;
  if (d === last) return false;
  if (d === OPP[last]) {
    // Stuck nose-first in a corner: turn round (the tail end leads).
    if (s.stopped && !s.queue.length) return turnRound(s, d);
    return false;
  }
  if (s.queue.length < 3) s.queue.push(d);
  return true;
}

function turnRound(s, d) {
  if (s.body.length < 2) return false;
  s.body.reverse();
  s.prev = s.body.map((b) => ({ ...b }));
  const [a, b] = s.body;
  let dx = a.x - b.x, dy = a.y - b.y;
  if (Math.abs(dx) > 1) dx = -Math.sign(dx);
  if (Math.abs(dy) > 1) dy = -Math.sign(dy);
  s.dir = dx || dy ? DIR_OF(dx, dy) : d;
  s.stopped = false;
  return true;
}

/** Move the world on by dt seconds. */
export function step(s, dt) {
  if (s.phase === 'ouch') {
    s.ouchT -= dt;
    if (s.ouchT <= 0) spawn(s);
    return;
  }
  if (s.phase !== 'run') return;
  s.t += dt;
  if (s.form === 'cocoon') {
    s.cocoonT -= dt;
    if (s.cocoonT <= 0) hatch(s);
    return;
  }
  if (s.form === 'fly') blow(s, dt);
  if (s.seeds.length) sprout(s);
  const every = 1 / (s.form === 'fly' ? s.level.morph.speed : s.level.speed);
  s.acc += dt;
  while (s.acc >= every && s.phase === 'run') {
    s.acc -= every;
    crawl(s);
  }
  if (s.bugs.length && s.phase === 'run') {
    const be = 1 / (s.level.bugSpeed ?? 2);
    s.bugAcc += dt;
    while (s.bugAcc >= be) { s.bugAcc -= be; bugsMove(s); }
  }
}

function crawl(s) {
  while (s.queue.length) {
    const d = s.queue.shift();
    if (d !== OPP[s.dir]) { s.dir = d; break; }
  }
  s.prev = s.body.map((b) => ({ ...b }));
  const h = s.body[0];
  const n = next(s, h.x, h.y, s.dir);
  const c = n && at(s, n.x, n.y);
  const fly = s.form === 'fly';
  if (!n || (s.solid[c] && !fly)) {
    if (!s.stopped) s.events.push({ type: 'stop', stuck: trapped(s) });
    s.stopped = true;
    return;
  }
  let { x, y } = n;
  const under = n.flip ? !h.under : !!h.under;
  if (n.flip) s.events.push({ type: 'twist', x, y, under });
  if (s.tunnels.has(c) && !fly) {
    const o = s.tunnels.get(c);
    x = o % s.w;
    y = (o - x) / s.w;
    s.events.push({ type: 'tunnel', x, y });
  }
  const li = leafAt(s, x, y);
  // The twin, mirrored, might be on a leaf too.
  const lj = s.level.twin ? leafAt(s, mirrorX(s, x), y) : -1;
  // Its own tail (the very end moves out of the way, unless it's growing). A butterfly flies over.
  const tailFree = s.grow === 0 && li < 0 && lj < 0;
  const hit = fly ? -1 : s.body.findIndex((b, i) => b.x === x && b.y === y && !(tailFree && i === s.body.length - 1));
  if (hit >= 0) return ouch(s, 'tail', x, y);
  if (bugAt(s, x, y)) return ouch(s, 'bug', x, y);
  s.stopped = false;
  s.steps++;
  s.trail.push({ x, y });
  if (s.trail.length > 400) s.trail.splice(0, 100);
  // Bumped into yesterday?
  if (ghostAt(s, x, y)) return ouch(s, 'ghost', x, y);
  s.body.unshift(under ? { x, y, under } : { x, y });
  for (const [k, ex, ey] of [[li, x, y], [lj, mirrorX(s, x), y]]) {
    if (k < 0) continue;
    s.leaves.splice(leafAt(s, ex, ey), 1);
    s.eaten++;
    if (!fly) s.grow++;
    s.events.push({ type: 'leaf', x: ex, y: ey, eaten: s.eaten, twin: ex !== x });
  }
  if (s.grow > 0) s.grow--;
  else {
    const tail = s.body.pop();
    // On a seedy level, now and then a seed drops where it was.
    const S = s.level.sprout;
    if (S && s.steps % S.every === 0 && !fly) { s.seeds.push({ x: tail.x, y: tail.y, t: s.t }); s.events.push({ type: 'seed', x: tail.x, y: tail.y }); }
  }
  if (s.eaten >= s.level.goal) return finish(s, true);
  if (s.level.morph && s.form === 'cat' && s.eaten >= s.level.morph.at) return cocoon(s);
  topUp(s);
}

/** Seeds that have waited long enough grow into leaves (on free grass, a few at a time). */
function sprout(s) {
  const S = s.level.sprout;
  for (let i = 0; i < s.seeds.length; i++) {
    const sd = s.seeds[i];
    if (s.t - sd.t < S.secs || s.leaves.length >= S.max || s.leaves.length + s.eaten >= s.level.goal) continue;
    if (onBody(s, sd.x, sd.y) || leafAt(s, sd.x, sd.y) >= 0) continue;
    s.seeds.splice(i--, 1);
    s.leaves.push({ x: sd.x, y: sd.y });
    s.events.push({ type: 'sprout', x: sd.x, y: sd.y });
  }
}

/** Curl up: a cocoon for a moment. */
function cocoon(s) {
  s.form = 'cocoon';
  s.cocoonT = s.level.morph.secs;
  s.queue = [];
  const h = s.body[0];
  s.events.push({ type: 'cocoon', x: h.x, y: h.y });
}

/** Out comes a butterfly: just a head now, flying over everything. */
function hatch(s) {
  s.form = 'fly';
  const h = s.body[0];
  s.body = [{ x: h.x, y: h.y }];
  s.prev = s.body.map((b) => ({ ...b }));
  s.grow = 0;
  s.acc = 0;
  s.stopped = false;
  s.windT = WIND_SECS;
  s.events.push({ type: 'hatch', x: h.x, y: h.y });
  topUp(s);
}

/** The wind (butterfly time): it turns now and then, and blows the leaves along. */
function blow(s, dt) {
  s.windT -= dt;
  if (s.windT <= 0) {
    s.windT = WIND_SECS;
    const ds = Object.keys(DIRS).filter((d) => d !== s.wind);
    s.wind = ds[Math.floor(s.rand() * ds.length)];
    s.events.push({ type: 'wind', dir: s.wind });
  }
  s.driftAcc += dt;
  while (s.driftAcc >= s.level.morph.drift) {
    s.driftAcc -= s.level.morph.drift;
    for (const l of s.leaves) {
      const [dx, dy] = DIRS[s.wind];
      const x = l.x + dx, y = l.y + dy;
      // A leaf stops at the edge of the garden (and doesn't drift onto the butterfly).
      if (x < 0 || y < 0 || x >= s.w || y >= s.h || onBody(s, x, y) || leafAt(s, x, y) >= 0) continue;
      l.x = x; l.y = y;
    }
  }
}

/** Nose in a corner with nowhere to go but back? */
export function trapped(s) {
  const h = s.body[0];
  return Object.keys(DIRS).every((d) => {
    if (d === OPP[s.dir]) return true;
    const n = next(s, h.x, h.y, d);
    if (!n) return true;
    const c = at(s, n.x, n.y);
    if (s.form === 'fly') return false;
    return !!s.solid[c] || s.body.slice(0, -1).some((b) => b.x === n.x && b.y === n.y);
  });
}

function bugsMove(s) {
  for (const b of s.bugs) {
    let nx = b.x + b.dx, ny = b.y + b.dy;
    const blocked = (x, y) => x < 0 || y < 0 || x >= s.w || y >= s.h || s.solid[at(s, x, y)] || s.tunnels.has(at(s, x, y)) || onBody(s, x, y) || s.bugs.some((o) => o !== b && o.x === x && o.y === y);
    if (blocked(nx, ny)) {
      b.dx = -b.dx || 0; b.dy = -b.dy || 0;
      nx = b.x + b.dx; ny = b.y + b.dy;
      if (blocked(nx, ny)) continue;
    }
    b.x = nx; b.y = ny;
  }
}

function ouch(s, why, x, y) {
  s.lives--;
  s.events.push({ type: 'ouch', why, x, y, lives: s.lives });
  if (s.lives <= 0) return finish(s, false);
  s.phase = 'ouch';
  s.ouchT = OUCH_SECS;
}

export const starsFor = (lives) => Math.max(0, Math.min(3, lives));

function finish(s, won) {
  s.phase = 'done';
  s.result = { won, lives: s.lives, stars: won ? starsFor(s.lives) : 0, eaten: s.eaten, goal: s.level.goal, secs: s.t, flying: s.form === 'fly' };
  s.events.push({ type: 'done', ...s.result });
}

// ---- A robot player (for the tests, and ?demo) ------------------------------------------------

/** Free cells it can get to from (x, y) without crossing the body or bugs (how roomy a move is). */
function room(s, x, y, cap) {
  const block = new Uint8Array(s.w * s.h);
  for (const b of s.body.slice(0, -1)) block[at(s, b.x, b.y)] = 1;
  for (const b of s.bugs) block[at(s, b.x, b.y)] = 1;
  for (const g of ghostCells(s)) block[at(s, g.x, g.y)] = 1;
  const seen = new Uint8Array(s.w * s.h);
  const todo = [at(s, x, y)];
  seen[todo[0]] = 1;
  let n = 0;
  while (todo.length && n < cap) {
    const c = todo.pop();
    n++;
    const cx = c % s.w, cy = (c - cx) / s.w;
    for (const d of Object.keys(DIRS)) {
      const m = next(s, cx, cy, d);
      if (!m) continue;
      let nc = at(s, m.x, m.y);
      if ((s.solid[nc] && s.form !== 'fly') || block[nc] || seen[nc]) continue;
      seen[nc] = 1;
      if (s.tunnels.has(nc)) { nc = s.tunnels.get(nc); if (seen[nc]) continue; seen[nc] = 1; }
      todo.push(nc);
    }
  }
  return n;
}

/** Pick a way to go: the shortest safe path to a leaf, else the roomiest move. */
export function autoplay(s) {
  if (s.phase === 'ready') return setDir(s, 'right') || setDir(s, 'up') || setDir(s, 'down');
  if (s.phase !== 'run' || s.queue.length || s.form === 'cocoon') return false;
  const W = s.w, H = s.h;
  const fly = s.form === 'fly';
  const block = new Uint8Array(W * H);
  s.body.forEach((b, i) => { if (i < s.body.length - 1) block[at(s, b.x, b.y)] = 1; });
  // Keep clear of the ghost, and of where it's about to walk.
  for (let k = 0; k <= 3; k++) for (const g of ghostCells(s, k)) block[at(s, g.x, g.y)] = 1;
  const isLeaf = (x, y) => leafAt(s, x, y) >= 0 || (s.level.twin && leafAt(s, mirrorX(s, x), y) >= 0);
  for (const b of s.bugs) {
    block[at(s, b.x, b.y)] = 1;
    for (const k of [1, 2]) {
      const x = b.x + b.dx * k, y = b.y + b.dy * k;
      if (x >= 0 && y >= 0 && x < W && y < H) block[at(s, x, y)] = 1;
      const x2 = b.x - b.dx * k, y2 = b.y - b.dy * k;
      if (x2 >= 0 && y2 >= 0 && x2 < W && y2 < H) block[at(s, x2, y2)] = 1;
    }
  }
  const h = s.body[0];
  const start = at(s, h.x, h.y);
  const from = new Int32Array(W * H).fill(-1);
  const how = new Array(W * H);
  from[start] = start;
  const q = [start];
  let goal = -1;
  for (let qi = 0; qi < q.length && goal < 0; qi++) {
    const c = q[qi], x = c % W, y = (c - x) / W;
    for (const d of Object.keys(DIRS)) {
      if (c === start && d === OPP[s.dir]) continue;
      const m = next(s, x, y, d);
      if (!m) continue;
      let nc = at(s, m.x, m.y);
      if ((s.solid[nc] && !fly) || block[nc]) continue;
      if (s.tunnels.has(nc)) nc = s.tunnels.get(nc);
      if (from[nc] >= 0) continue;
      from[nc] = c;
      how[nc] = d;
      q.push(nc);
      const nx = nc % W, ny = (nc - nx) / W;
      if (isLeaf(nx, ny)) { goal = nc; break; }
    }
  }
  const need = s.body.length + 2;
  let pick = null;
  if (goal >= 0) {
    let c = goal;
    while (from[c] !== start) c = from[c];
    const d = how[c];
    const m = next(s, h.x, h.y, d);
    let mc = at(s, m.x, m.y);
    if (s.tunnels.has(mc)) mc = s.tunnels.get(mc);
    if (room(s, mc % W, (mc - (mc % W)) / W, need) >= need) pick = d;
  }
  if (!pick) {
    let best = -1;
    for (const d of Object.keys(DIRS)) {
      if (d === OPP[s.dir]) continue;
      const m = next(s, h.x, h.y, d);
      if (!m) continue;
      let mc = at(s, m.x, m.y);
      if ((s.solid[mc] && !fly) || block[mc]) continue;
      if (s.tunnels.has(mc)) mc = s.tunnels.get(mc);
      const r = room(s, mc % W, (mc - (mc % W)) / W, 400);
      if (r > best) { best = r; pick = d; }
    }
  }
  if (!pick && ghostCells(s).length) {
    // Hemmed in by where the ghost is going? It only matters where it is on the very next step.
    const soon = [...ghostCells(s), ...ghostCells(s, 1)];
    for (const d of Object.keys(DIRS)) {
      if (d === OPP[s.dir]) continue;
      const m = next(s, h.x, h.y, d);
      if (!m) continue;
      const mc = at(s, m.x, m.y);
      if (s.solid[mc] && !fly) continue;
      if (soon.some((g) => g.x === m.x && g.y === m.y) || s.body.slice(0, -1).some((b) => b.x === m.x && b.y === m.y)) continue;
      pick = d;
      break;
    }
  }
  if (pick && pick !== s.dir) return setDir(s, pick);
  if (!pick && s.stopped) return setDir(s, OPP[s.dir]); // boxed in: turn round
  return false;
}
