// Mouse Maze: the rules (no DOM). A maze-chase game. One of the Candy Mice
// scampers round a kitchen-cupboard maze nibbling up the sprinkle crumbs,
// while sleepy kittens plod after it (they only want a cuddle). Grab a
// cheese wheel and the kittens go dizzy for a few seconds: boop one and it
// trots back to its basket. Eat every crumb to win.
//
// Mouse holes (a pair of the same digit) pop you out at the other one
// (kittens are too big to follow).
// One-way doors (arrows) only let anyone through in their direction.
//
// Caught by a kitten: that costs one of 3 tries; everyone goes back to the
// start (the crumbs eaten stay eaten) and the mouse waits for a key. Out
// of tries, try again (nothing is lost). Stars for tries left.
//
// Maps: '#' wall, '.' a crumb, 'o' a cheese wheel, ' ' an empty path, 'M'
// the mouse's start, 'K' a kitten in its basket, '-' the basket door (only
// kittens), '1'..'9' mouse holes (two of each), '<' '>' '^' 'v' one-way
// doors, 'A' 'B' jelly doors (A open while B is shut, swapping every few
// seconds, on levels with blink), '~' a butter patch (the mouse slides
// across it and can't turn until it's off). x across, y down; time in
// seconds; speeds in cells a second.
//
// Levels 11 to 15 bend the rules: jelly doors; runaway cheese (it rolls
// away from the mouse: corner it); messy kittens (they spill new crumbs
// behind them, up to a limit); butter floors; and all of them at once.

export const LIVES = 3;
export const MOUSE_SPEED = 5;
export const OUCH_SECS = 1.3;
export const CATCH = 0.62;          // closer than this (in cells): caught (or booped)
export const HOME_WAIT = 3;          // a booped kitten's rest in the basket
export const ROLL_SPEED = 2.6;       // runaway cheese (the mouse is faster)
export const ROLL_SEES = 6;          // runaway cheese runs when the mouse is this close

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const ARROW = { '>': 'right', '<': 'left', '^': 'up', v: 'down' };

/**
 * The levels. speed: the kittens' (the mouse does 5); smart: how often a
 * kitten heads the clever way (otherwise it wanders); dizzy: seconds the
 * cheese lasts; release: seconds between kittens leaving the basket.
 * Rule benders: blink (jelly doors swap every this many seconds), runaway
 * (cheese rolls away), messy (kittens spill up to this many crumbs).
 */
const MAZES = [
  {
    name: 'Little Cupboard', say: 'Arrow keys to run. Eat all the crumbs!', speed: 2.3, smart: 0.4, dizzy: 8, release: 5,
    map: [
      '#############',
      '#o....#....o#',
      '#.###.#.###.#',
      '#...........#',
      '#.#.##-##.#.#',
      '#.#.#K  #.#.#',
      '#...#####...#',
      '#o....M....o#',
      '#############',
    ],
  },
  {
    name: 'The Pantry', say: 'Grab the cheese, then boop a kitten!', speed: 2.5, smart: 0.45, dizzy: 8, release: 4,
    map: [
      '###############',
      '#o.....#.....o#',
      '#.###..#..###.#',
      '#.............#',
      '#.##.##-##.##.#',
      '#.#..#K K#..#.#',
      '#.#.#######.#.#',
      '#.............#',
      '#.###.###.###.#',
      '#o.....M.....o#',
      '###############',
    ],
  },
  {
    name: 'Mouse Holes', say: 'Pop in a mouse hole, out the other side!', speed: 2.7, smart: 0.5, dizzy: 7, release: 4,
    map: [
      '###############',
      '#o...........o#',
      '#.##.##.##.##.#',
      '#.............#',
      '#.##.##-##.##.#',
      '1....#K K#....1',
      '#.##.#####.##.#',
      '#.............#',
      '#.###.###.###.#',
      '#o.....M.....o#',
      '###############',
    ],
  },
  {
    name: 'Busy Kitchen', say: 'Three kittens now!', speed: 2.8, smart: 0.5, dizzy: 7, release: 4,
    map: [
      '#################',
      '#o......#......o#',
      '#.##.##.#.##.##.#',
      '#...............#',
      '#.#.####-####.#.#',
      '#.#...#KKK#...#.#',
      '#.#.#.#####.#.#.#',
      '#...#.......#...#',
      '#.#...##.##...#.#',
      '#o..#...M...#..o#',
      '#################',
    ],
  },
  {
    name: 'One-Way Doors', say: 'Arrow doors only go one way!', speed: 2.9, smart: 0.55, dizzy: 7, release: 4,
    map: [
      '#################',
      '#o......#......o#',
      '#.##.##.#.##.##.#',
      '#....>.....<....#',
      '#.#.####-####.#.#',
      '#.#...#KKK#...#.#',
      '#.#.#v#####^#.#.#',
      '#...#.......#...#',
      '#.#...##.##...#.#',
      '#o..#...M...#..o#',
      '#################',
    ],
  },
  {
    name: 'Big Kitchen', say: 'A big kitchen to explore!', speed: 3.0, smart: 0.55, dizzy: 6, release: 4,
    map: [
      '###################',
      '#o.......#.......o#',
      '#.##.###.#.###.##.#',
      '#.................#',
      '#.##.#.##-##.#.##.#',
      '#....#.#KKK#.#....#',
      '##.#.#.#####.#.#.##',
      '#..#...........#..#',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#o...............o#',
      '###################',
    ],
  },
  {
    name: 'Hole Hopping', say: 'Two pairs of mouse holes!', speed: 3.1, smart: 0.6, dizzy: 6, release: 3.5,
    map: [
      '###################',
      '#o.......#.......o#',
      '#.##.###.#.###.##.#',
      '2.................2',
      '#.##.#.##-##.#.##.#',
      '#....#.#KKK#.#....#',
      '##.#.#.#####.#.#.##',
      '1..#...........#..1',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#o...............o#',
      '###################',
    ],
  },
  {
    name: 'Four Kittens', say: 'Four sleepy kittens!', speed: 3.1, smart: 0.6, dizzy: 6, release: 3.5,
    map: [
      '###################',
      '#o.......#.......o#',
      '#.##.###.#.###.##.#',
      '#.................#',
      '#.##.#.##-##.#.##.#',
      '#....#.KKKK#.#....#',
      '##.#.#.#####.#.#.##',
      '1..#...........#..1',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#o...............o#',
      '###################',
    ],
  },
  {
    name: 'Twisty Cupboard', say: 'Doors and holes everywhere!', speed: 3.2, smart: 0.6, dizzy: 5.5, release: 3.5,
    map: [
      '###################',
      '#o.......#.......o#',
      '#.##.###.#.###.##.#',
      '2....>.......<....2',
      '#.##.#.##-##.#.##.#',
      '#....#.#KKK#.#....#',
      '##.#v#.#####.#^#.##',
      '1..#...........#..1',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#o...............o#',
      '###################',
    ],
  },
  {
    name: 'The Big Pantry', say: 'Everything! Good luck, little mouse!', speed: 3.3, smart: 0.65, dizzy: 5, release: 3,
    map: [
      '###################',
      '#o.......#.......o#',
      '#.##.###.#.###.##.#',
      '2....>.......<....2',
      '#.##.#.##-##.#.##.#',
      '#....#.KKKK#.#....#',
      '##.#v#.#####.#^#.##',
      '1..#...........#..1',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#o...............o#',
      '###################',
    ],
  },
  {
    name: 'Jelly Doors', say: 'Jelly doors open and shut. Watch the colours!', speed: 3.0, smart: 0.6, dizzy: 6, release: 3.5, blink: 4,
    map: [
      '###################',
      '#o.......#.......o#',
      '#.##.###.#.###.##.#',
      '#....A.......B....#',
      '#.##.#.##-##.#.##.#',
      '#....#.#KKK#.#....#',
      '##.#.#.#####.#.#.##',
      '#..#.B.......A.#..#',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#o...............o#',
      '###################',
    ],
  },
  {
    name: 'Runaway Cheese', say: 'The cheese runs away! Chase it into a corner.', speed: 3.0, smart: 0.6, dizzy: 6, release: 3.5, runaway: true,
    map: [
      '###################',
      '#........#........#',
      '#.##.###.#.###.##.#',
      '#.......o.o.......#',
      '#.##.#.##-##.#.##.#',
      '#....#.#KKK#.#....#',
      '####.#.#####.#.####',
      '#....#.......#....#',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#.......o.o.......#',
      '###################',
    ],
  },
  {
    name: 'Messy Kittens', say: 'The kittens spill crumbs! Tidy them up.', speed: 3.0, smart: 0.55, dizzy: 6, release: 3.5, messy: 16,
    map: [
      '###################',
      '#o.......#.......o#',
      '#.##.###.#.###.##.#',
      '#.................#',
      '#.##.#.##-##.#.##.#',
      '#....#.KKKK#.#....#',
      '##.#.#.#####.#.#.##',
      '1..#...........#..1',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#o...............o#',
      '###################',
    ],
  },
  {
    name: 'Butter Floor', say: 'Slippery butter! You can\'t turn on it.', speed: 3.1, smart: 0.6, dizzy: 6, release: 3.5,
    map: [
      '###################',
      '#o..~~~~.#.~~~~..o#',
      '#.##.###.#.###.##.#',
      '#...~~~~~~~~~~~...#',
      '#.##.#.##-##.#.##.#',
      '#....#.#KKK#.#....#',
      '##~#.#.#####.#.#~##',
      '1.~#...........#~.1',
      '#.##.##.###.##.##.#',
      '#.....#..M..#.....#',
      '#.###.#.###.#.###.#',
      '#o..~~~~~.~~~~~..o#',
      '###################',
    ],
  },
  {
    name: 'Off the Shelf', say: 'Everything goes wobbly! Good luck!', speed: 3.0, smart: 0.6, dizzy: 6, release: 3.5, blink: 5, runaway: true, messy: 10,
    map: [
      '###################',
      '#........#........#',
      '#.##.###.#.###.##.#',
      '2..~~A...o...B~~..2',
      '#.##.#.##-##.#.##.#',
      '#....#.KKKK#.#....#',
      '##.#.#.#####.#.#.##',
      '1..#...........#..1',
      '#.##.##.###.##.##.#',
      '#..~~.#..M..#.~~..#',
      '#.###.#.###.#.###.#',
      '#....B.o...o.A....#',
      '###################',
    ],
  },
];

// ---- Kitten Chase (levels 16 to 30): now you're the kittens! ---------------------------------
// Each uses one of the mazes above (base). You steer one kitten (tap another to
// swap); the others help by themselves. A clever mouse eats crumbs and runs from
// you: cuddle it `cuddles` times to win. If it eats every crumb they come back
// (nothing is lost); stars for how many crumbs you saved. mouse: its speed; sees:
// how far off it notices a kitten (cells); paw: your kitten's speed; speed and
// smart: the helper kittens'.
export const CHASE_SAFE = 1.6;       // after a cuddle the mouse is back at its spot, and can't be cuddled for this long
const chase = (base, o) => ({ ...MAZES[base], chase: true, base, runaway: false, messy: 0, cuddles: 3, release: 1, dizzy: 5, ...o });
const CHASES = [
  chase(0, { name: 'Kitty\'s Turn', say: 'You\'re the kitten now! Catch the mouse for a cuddle', mouse: 2.6, sees: 2.5, paw: 4.2, speed: 2.3, smart: 0.4, cuddles: 2 }),
  chase(1, { name: 'Two Kittens', say: 'Tap a kitten to steer it. Corner the mouse!', mouse: 3.2, sees: 3.5, paw: 4.2, speed: 2.5, smart: 0.5 }),
  chase(2, { name: 'Hole Trouble', say: 'The mouse hops through holes. Kittens can\'t!', mouse: 3.0, sees: 3.5, paw: 4.3, speed: 2.6, smart: 0.5 }),
  chase(3, { name: 'Team Kittens', say: 'Three kittens! Trap it between you', mouse: 3.4, sees: 4, paw: 4.3, speed: 2.7, smart: 0.55 }),
  chase(4, { name: 'Door Dash', say: 'One-way doors! Use them to cut it off', mouse: 3.5, sees: 4, paw: 4.4, speed: 2.8, smart: 0.55 }),
  chase(5, { name: 'Big Chase', say: 'A big kitchen to hunt in', mouse: 3.6, sees: 4.5, paw: 4.4, speed: 2.8, smart: 0.6 }),
  chase(6, { name: 'Hop and Pop', say: 'Lots of holes! Watch where it pops out', mouse: 3.6, sees: 4.5, paw: 4.5, speed: 2.9, smart: 0.6 }),
  chase(7, { name: 'Four Paws', say: 'Four kittens to steer!', mouse: 3.7, sees: 5, paw: 4.5, speed: 2.9, smart: 0.6 }),
  chase(8, { name: 'Twisty Chase', say: 'A twisty cupboard. Cheese makes you dizzy!', mouse: 3.7, sees: 5, paw: 4.5, speed: 3, smart: 0.6 }),
  chase(9, { name: 'Pantry Chase', say: 'The big pantry. Go go go!', mouse: 3.8, sees: 5.5, paw: 4.6, speed: 3, smart: 0.65 }),
  chase(10, { name: 'Jelly Chase', say: 'Jelly doors open and shut!', mouse: 3.8, sees: 5.5, paw: 4.6, speed: 3, smart: 0.65 }),
  chase(11, { name: 'Cheesy Mouse', say: 'Lots of cheese. Keep it off the cheese!', mouse: 3.8, sees: 5.5, paw: 4.6, speed: 3, smart: 0.65, runaway: false }),
  chase(12, { name: 'Crumb Patrol', say: 'Four kittens, lots of crumbs', mouse: 3.9, sees: 6, paw: 4.7, speed: 3.1, smart: 0.65 }),
  chase(13, { name: 'Slippy Chase', say: 'Butter! Everyone slides', mouse: 3.9, sees: 6, paw: 4.7, speed: 3.1, smart: 0.65 }),
  chase(14, { name: 'Wobbly Chase', say: 'Everything at once. The great chase!', mouse: 4.0, sees: 6, paw: 4.8, speed: 3.1, smart: 0.7 }),
];
export const LEVELS = Object.freeze([...MAZES, ...CHASES]);
/** Is this level played as the kittens? */
export const isChase = (s) => Boolean(s?.level?.chase);

/** A seeded random (kittens wander the same way each time you play a level). */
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

/** Read a level's map: { w, h, grid (chars, crumbs and cheese taken out), food, start, kittens, door, holes }. */
export function parseMap(L) {
  const h = L.map.length, w = L.map[0].length;
  const grid = [];
  const food = new Map();          // y * w + x -> 'crumb' | 'cheese'
  let start = null, door = null;
  const kittens = [], holes = new Map(), rollers = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ch = L.map[y][x];
      if (ch === '.') { food.set(y * w + x, 'crumb'); ch = ' '; }
      else if (ch === 'o' && L.runaway) { rollers.push({ x, y, dir: null, k: 0 }); ch = ' '; }
      else if (ch === 'o') { food.set(y * w + x, 'cheese'); ch = ' '; }
      else if (ch === 'M') { start = { x, y }; ch = ' '; }
      else if (ch === 'K') { kittens.push({ x, y }); ch = ' '; }
      else if (ch === '-') door = { x, y };
      else if (/[1-9]/.test(ch)) holes.set(ch, [...(holes.get(ch) ?? []), { x, y }]);
      grid.push(ch);
    }
  }
  return { w, h, grid, food, start, kittens, door, holes, rollers };
}

export function newRound(index, tries = 1) {
  const level = LEVELS[index];
  const m = parseMap(level);
  const s = {
    index, level, ...m,
    total: m.food.size + m.rollers.length,
    spilled: 0,
    rand: rng(4099 * (index + 1) + tries * 7919),
    mouse: null, cats: [], want: null,
    lives: LIVES, phase: 'ready', ouchT: 0, t: 0, dizzy: 0, boops: 0, eaten: 0,
    events: [], result: null,
  };
  if (level.chase) {
    s.pick = 0;          // the kitten you steer
    s.cuddles = 0;
    s.safe = 0;
    s.crumbs0 = [...m.food].filter(([, f]) => f === 'crumb').map(([k]) => k);
    s.refills = 0;
  }
  reset(s);
  return s;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Everyone back to the start: the mouse at M, kittens in the basket leaving one by one. */
function reset(s) {
  s.mouse = { x: s.start.x, y: s.start.y, dir: null, k: 0, face: 'left' };
  s.want = null;
  s.dizzy = 0;
  s.clock = 0;   // play time since this reset (kittens leave by it)
  s.cats = s.kittens.map((p, i) => ({
    x: p.x, y: p.y, dir: null, k: 0, home: { ...p }, i,
    state: 'wait', leaveAt: 1 + i * s.level.release, booped: false,
  }));
}

const cell = (s, x, y) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? '#' : s.grid[y * s.w + x]);

/** Can someone at (x, y) step dir? kitten: the kitten, if it's one (only they use the door, and only to leave or go home). */
export function canGo(s, x, y, dir, kitten = null) {
  const [dx, dy] = DIRS[dir];
  const c = cell(s, x + dx, y + dy);
  if (c === '#') return false;
  if (c === '-') return !!kitten && (kitten.state === 'leave');
  if (kitten && /[1-9]/.test(c)) return false; // kittens don't fit in mouse holes
  if ((c === 'A' || c === 'B') && !doorOpen(s, c)) return false;
  if (ARROW[c]) return ARROW[c] === dir;
  // Leaving an arrow door is only its way, too.
  const here = cell(s, x, y);
  if (ARROW[here] && ARROW[here] !== dir) return false;
  return true;
}

/** Is this jelly door open now? (A and B take turns; with no blink, always.) */
export function doorOpen(s, c) {
  const b = s.level?.blink;
  if (!b) return true;
  if (s.assume) return s.assume === 'open'; // the robot planning for the worst
  return (Math.floor((s.clock ?? 0) / b) % 2 === 0) === (c === 'A');
}

/** Seconds until the jelly doors next swap (for the drawing to flash). */
export const doorSwapIn = (s) => (s.level?.blink ? s.level.blink - ((s.clock ?? 0) % s.level.blink) : Infinity);

/** Crumbs and cheeses still to eat. */
export const foodLeft = (s) => s.food.size + s.rollers.length;

/** Where someone is right now (between cells while moving). */
export const posOf = (e) => (e.dir ? { x: e.x + DIRS[e.dir][0] * e.k, y: e.y + DIRS[e.dir][1] * e.k } : { x: e.x, y: e.y });

// ---- The mouse --------------------------------------------------------------------------------

/** Steer: the mouse turns as soon as it can (straight away to turn round). */
export function steer(s, dir) {
  if (!DIRS[dir] || s.phase === 'done' || s.phase === 'ouch') return false;
  if (s.phase === 'ready') {
    s.phase = 'play';
    s.events.push({ type: 'go' });
  }
  s.want = dir;
  const m = s.mouse;
  if (m.dir && dir === OPP[m.dir] && cell(s, m.x, m.y) !== '~' && cell(s, m.x + DIRS[m.dir][0], m.y + DIRS[m.dir][1]) !== '~') {
    // Turn round on the spot.
    const [dx, dy] = DIRS[m.dir];
    m.x += dx; m.y += dy;
    m.k = 1 - m.k;
    m.dir = dir;
  }
  if (dir === 'left' || dir === 'right') m.face = dir;
  return true;
}

/** Arrive in a cell: eat, and hop through a mouse hole. */
function arrive(s, e, isMouse) {
  const c = cell(s, e.x, e.y);
  if (/[1-9]/.test(c)) {
    const other = s.holes.get(c).find((p) => p.x !== e.x || p.y !== e.y);
    if (other) {
      e.x = other.x; e.y = other.y;
      if (isMouse) s.events.push({ type: 'hole', x: e.x, y: e.y });
    }
  }
  if (!isMouse) return;
  const key = e.y * s.w + e.x;
  const f = s.food.get(key);
  if (f) {
    s.food.delete(key);
    s.eaten++;
    if (f === 'cheese') cheese(s, e.x, e.y);
    else s.events.push({ type: 'crumb', x: e.x, y: e.y, left: foodLeft(s) });
  }
}

function cheese(s, x, y) {
  s.dizzy = s.level.dizzy;
  for (const c2 of s.cats) c2.booped = false;
  s.events.push({ type: 'cheese', x, y });
}

// ---- Runaway cheese --------------------------------------------------------------------------

/** Did the mouse catch a rolling cheese? */
function catchCheese(s) {
  if (!s.rollers.length) return;
  const mp = posOf(s.mouse);
  for (const r of [...s.rollers]) {
    const p = posOf(r);
    if (d2(mp.x, mp.y, p.x, p.y) > CATCH * CATCH) continue;
    s.rollers = s.rollers.filter((o) => o !== r);
    s.eaten++;
    cheese(s, Math.round(p.x), Math.round(p.y));
  }
}

/** Where a rolling cheese can go: not into walls, holes, the basket or a shut door. */
const canRoll = (s, x, y, d) => {
  const c = cell(s, x + DIRS[d][0], y + DIRS[d][1]);
  return !/[1-9]/.test(c) && canGo(s, x, y, d);
};

function roll(s, r, dt) {
  let go = ROLL_SPEED * dt;
  for (let n = 0; n < 3 && go > 0; n++) {
    if (!r.dir) { r.dir = rollWay(s, r); if (!r.dir) return; }
    const room = 1 - r.k;
    if (go < room) { r.k += go; return; }
    go -= room;
    r.x += DIRS[r.dir][0]; r.y += DIRS[r.dir][1];
    r.k = 0;
    r.dir = rollWay(s, r);
  }
}

/** A rolling cheese's way at a cell: away from the mouse if it's near, else a gentle wander. */
function rollWay(s, r) {
  const opts = Object.keys(DIRS).filter((d) => canRoll(s, r.x, r.y, d));
  if (!opts.length) return null;
  const m = posOf(s.mouse);
  if (d2(r.x, r.y, m.x, m.y) <= ROLL_SEES * ROLL_SEES) {
    let best = opts[0], bs = -1;
    for (const d of opts) { const v = d2(r.x + DIRS[d][0], r.y + DIRS[d][1], m.x, m.y); if (v > bs) { bs = v; best = d; } }
    // Cornered (the best way is towards the mouse): stay put and wobble.
    return bs > d2(r.x, r.y, m.x, m.y) ? best : null;
  }
  const fwd = r.dir ? opts.filter((d) => d !== OPP[r.dir]) : opts;
  const pick = fwd.length ? fwd : opts;
  if (s.rand() < 0.4) return null; // a little rest
  return pick[Math.floor(s.rand() * pick.length)];
}

const mouseSpeed = (s) => s.level.mouse ?? MOUSE_SPEED;
function moveMouse(s, dt) {
  const m = s.mouse;
  let go = mouseSpeed(s) * dt;
  for (let n = 0; n < 4 && go > 0; n++) {
    if (!m.dir) {
      // Standing in a cell: start off the way wanted, if it's open.
      if (s.want && canGo(s, m.x, m.y, s.want)) m.dir = s.want;
      else return;
    }
    const left = 1 - m.k;
    if (go < left) { m.k += go; return; }
    go -= left;
    m.x += DIRS[m.dir][0]; m.y += DIRS[m.dir][1];
    m.k = 0;
    arrive(s, m, true);
    if (foodLeft(s) === 0) return;
    // At a cell: turn the way wanted if we can, else keep going, else stop.
    // On butter you slide straight on while you can.
    const sliding = cell(s, m.x, m.y) === '~' && canGo(s, m.x, m.y, m.dir);
    if (!sliding && s.want && canGo(s, m.x, m.y, s.want)) m.dir = s.want;
    else if (!canGo(s, m.x, m.y, m.dir)) { m.dir = null; return; }
  }
}

// ---- The kittens ------------------------------------------------------------------------------

const d2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

/** Pick a kitten's way at a cell. */
function choose(s, c) {
  if (s.level.chase && c.i === s.pick && c.state === 'chase') return mine(s, c);
  const opts = Object.keys(DIRS).filter((d) => canGo(s, c.x, c.y, d, c));
  if (!opts.length) return null;
  const fwd = c.dir && c.state !== 'leave' ? opts.filter((d) => d !== OPP[c.dir]) : opts;
  const pick = fwd.length ? fwd : opts;
  const m = s.mouse;
  let tx, ty, away = false;
  if (c.state === 'leave') { tx = s.door.x; ty = s.door.y - 1; }
  else {
    if (s.dizzy > 0 && !c.booped) away = true;
    else if (s.rand() > s.level.smart) return pick[Math.floor(s.rand() * pick.length)];
    // Each kitten has its own idea of where the mouse is going.
    const md = DIRS[m.dir ?? m.face] ?? [0, 0];
    const ahead = [0, 3, -2, 5][c.i % 4];
    tx = m.x + md[0] * ahead; ty = m.y + md[1] * ahead;
    if (c.i % 4 === 2 && d2(c.x, c.y, m.x, m.y) < 16) { tx = 1; ty = s.h - 2; } // the shy one
  }
  let best = pick[0], bs = away ? -Infinity : Infinity;
  for (const d of pick) {
    const [dx, dy] = DIRS[d];
    const v = d2(c.x + dx, c.y + dy, tx, ty);
    if (away ? v > bs : v < bs) { bs = v; best = d; }
  }
  return best;
}

/** Your kitten: the way you asked if it's open, else straight on, else stop. */
function mine(s, c) {
  if (s.kWant && canGo(s, c.x, c.y, s.kWant, c)) return s.kWant;
  if (c.dir && canGo(s, c.x, c.y, c.dir, c)) return c.dir;
  return null;
}

/** A messy kitten drops a crumb now and then (up to the level's limit). */
function spill(s, c) {
  if (!s.level.messy || s.spilled >= s.level.messy || c.state !== 'chase') return;
  const key = c.y * s.w + c.x;
  if (cell(s, c.x, c.y) !== ' ' || s.food.has(key) || (s.mouse.x === c.x && s.mouse.y === c.y)) return;
  if (s.rand() > 0.3) return;
  s.food.set(key, 'crumb');
  s.spilled++;
  s.total++;
  s.events.push({ type: 'spill', x: c.x, y: c.y });
}

function moveCat(s, c, dt) {
  if (c.state === 'wait') {
    if (s.clock >= c.leaveAt) c.state = 'leave';
    else return;
  }
  const mineNow = s.level.chase && c.i === s.pick && c.state === 'chase';
  const speed = (mineNow ? s.level.paw : s.level.speed) * (s.dizzy > 0 && !c.booped ? 0.6 : 1) * (c.state === 'leave' ? 0.7 : 1);
  let go = speed * dt;
  for (let n = 0; n < 4 && go > 0; n++) {
    if (!c.dir) {
      c.dir = choose(s, c);
      if (!c.dir) return;
    }
    const left = 1 - c.k;
    if (go < left) { c.k += go; return; }
    go -= left;
    c.x += DIRS[c.dir][0]; c.y += DIRS[c.dir][1];
    c.k = 0;
    arrive(s, c, false);
    if (c.state === 'leave' && c.x === s.door.x && c.y === s.door.y - 1) c.state = 'chase';
    spill(s, c);
    c.dir = choose(s, c);
  }
}

// ---- The clock --------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase === 'done' || s.phase === 'ready') return;
  if (s.level.chase) return chaseStep(s, dt);
  s.t += dt;
  if (s.phase === 'ouch') {
    s.ouchT -= dt;
    if (s.ouchT <= 0) { reset(s); s.phase = 'ready'; }
    return;
  }
  s.clock += dt;
  if (s.dizzy > 0) {
    s.dizzy = Math.max(0, s.dizzy - dt);
    if (s.dizzy === 0) s.events.push({ type: 'dizzyEnd' });
  }
  moveMouse(s, dt);
  catchCheese(s);
  if (foodLeft(s) === 0) return finish(s, true);
  for (const c of s.cats) moveCat(s, c, dt);
  for (const r of s.rollers) roll(s, r, dt);
  catchCheese(s);
  if (foodLeft(s) === 0) return finish(s, true);
  // Bumping into kittens.
  const mp = posOf(s.mouse);
  for (const c of s.cats) {
    if (c.state === 'wait') continue;
    const cp = posOf(c);
    if (d2(mp.x, mp.y, cp.x, cp.y) > CATCH * CATCH) continue;
    if (s.dizzy > 0 && !c.booped) {
      // Boop! Back to the basket for a rest.
      s.boops++;
      s.events.push({ type: 'boop', x: cp.x, y: cp.y, n: s.boops });
      Object.assign(c, { x: c.home.x, y: c.home.y, dir: null, k: 0, state: 'wait', leaveAt: s.clock + HOME_WAIT, booped: true });
    } else {
      s.lives--;
      s.events.push({ type: 'ouch', x: mp.x, y: mp.y, lives: s.lives });
      if (s.lives <= 0) return finish(s, false);
      s.phase = 'ouch';
      s.ouchT = OUCH_SECS;
      return;
    }
  }
}

export const starsFor = (lives) => Math.max(0, Math.min(3, lives));

function finish(s, won) {
  s.phase = 'done';
  s.result = { won, lives: s.lives, stars: won ? starsFor(s.lives) : 0, eaten: s.eaten, total: s.total, boops: s.boops, secs: s.t };
  s.events.push({ type: 'done', ...s.result });
}

// ---- A robot player (for the tests and the demo) ---------------------------------------------

/** Steps to every cell, by maze path (mouse holes only for the mouse). ok(key, steps): may we go there? */
function distances(s, from, kitten, ok = () => true, first = null) {
  const dist = new Map();
  const q = [];
  for (const p of from) { const k = p.y * s.w + p.x; if (!dist.has(k)) { dist.set(k, p.d ?? 0); q.push(p); } }
  const fake = kitten ? { state: 'chase' } : null;
  while (q.length) {
    const p = q.shift();
    const pk = p.y * s.w + p.x;
    const d = dist.get(pk);
    // Sliding on butter: only straight on.
    const slide = !kitten && p.dir && cell(s, p.x, p.y) === '~' && canGo(s, p.x, p.y, p.dir) ? [p.dir] : null;
    for (const dir of slide ?? Object.keys(DIRS)) {
      if (!canGo(s, p.x, p.y, dir, fake)) continue;
      let nx = p.x + DIRS[dir][0], ny = p.y + DIRS[dir][1];
      const c = cell(s, nx, ny);
      if (!kitten && /[1-9]/.test(c)) { const o = s.holes.get(c).find((h) => h.x !== nx || h.y !== ny); if (o) { nx = o.x; ny = o.y; } }
      const nk = ny * s.w + nx;
      if (dist.has(nk) || !ok(nk, d + 1)) continue;
      dist.set(nk, d + 1);
      first?.set(nk, first.get(pk) ?? dir);
      q.push({ x: nx, y: ny, dir });
    }
  }
  return dist;
}

/**
 * Steer to the nearest food the mouse can get to (every step of the way)
 * well before any awake kitten could; if there's none, to the spot that's
 * safest.
 */
export function autoplay(s) {
  if (s.phase === 'done' || s.phase === 'ouch') return;
  const m = s.mouse;
  if (m.dir && m.k > 0.2 && m.k < 0.9) return; // decide near cells
  const ahead = m.dir && m.k >= 0.9;
  let here = ahead ? { x: m.x + DIRS[m.dir][0], y: m.y + DIRS[m.dir][1] } : { x: m.x, y: m.y };
  const hc = cell(s, here.x, here.y);
  if (ahead && /[1-9]/.test(hc)) here = s.holes.get(hc).find((h) => h.x !== here.x || h.y !== here.y) ?? here; // about to pop out the other side
  const awake = s.cats.filter((c) => c.state !== 'wait' && !(s.dizzy > 2 && !c.booped));
  // Jelly doors: kittens might find them open; the mouse might find them shut.
  s.assume = doorSwapIn(s) < 1.5 ? 'open' : null;
  const catDist = distances(s, awake.flatMap((c) => {
    const p = [{ x: c.x, y: c.y, d: c.k }];
    if (c.dir) p.push({ x: c.x + DIRS[c.dir][0], y: c.y + DIRS[c.dir][1], d: 0 });
    return p;
  }), true);
  const ratio = mouseSpeed(s) / (s.level.chase ? s.level.paw : s.level.speed);
  const room = (k, d) => (catDist.has(k) ? catDist.get(k) * ratio - d : 99);
  s.assume = doorSwapIn(s) < 1 ? 'shut' : null;
  const first = new Map();
  const safe = distances(s, [{ ...here, dir: m.dir }], false, (k, d) => room(k, d) > 2, first);
  s.assume = null;
  // Keep going for the same crumb while it's still there and safe (no dithering).
  const bot = (s.bot ??= { goal: null });
  const goals = new Set(s.food.keys());
  for (const r of s.rollers) goals.add(r.y * s.w + r.x);
  if (!(bot.goal != null && goals.has(bot.goal) && safe.has(bot.goal) && safe.get(bot.goal) > 0)) {
    bot.goal = null;
    let best = null;
    for (const [k, d] of safe) {
      if (!d) continue;
      const score = goals.has(k) ? 1000 - d : Math.min(room(k, d), 30) - d * 0.05;
      if (!best || score > best.score) best = { k, score };
    }
    if (best && goals.has(best.k)) bot.goal = best.k;
    else if (best) bot.hide = best.k;
  }
  const target = bot.goal ?? bot.hide;
  let dir = target != null && safe.has(target) ? first.get(target) : null;
  if (!dir) {
    // Nowhere safe: step to the neighbour furthest from the kittens.
    let bs = -Infinity;
    for (const dd of Object.keys(DIRS)) {
      if (!canGo(s, here.x, here.y, dd)) continue;
      const k = (here.y + DIRS[dd][1]) * s.w + here.x + DIRS[dd][0];
      const r = catDist.has(k) ? catDist.get(k) : 99;
      if (r > bs) { bs = r; dir = dd; }
    }
  }
  if (dir && (s.want !== dir || s.phase === 'ready')) steer(s, dir);
}

// ---- Kitten Chase: playing as the kittens ------------------------------------------------------

/** Steer your kitten (it turns as soon as it can; straight away to turn round). */
export function steerKitten(s, dir) {
  if (!DIRS[dir] || !s.level.chase || s.phase === 'done') return false;
  if (s.phase === 'ready') { s.phase = 'play'; s.events.push({ type: 'go' }); }
  s.kWant = dir;
  const c = s.cats[s.pick];
  if (c && c.state === 'chase') {
    if (c.dir && dir === OPP[c.dir]) {
      c.x += DIRS[c.dir][0]; c.y += DIRS[c.dir][1];
      c.k = 1 - c.k;
      c.dir = dir;
    } else if (!c.dir && canGo(s, c.x, c.y, dir, c)) c.dir = dir;
  }
  return true;
}

/** Swap to another kitten (by number), or the next one. */
export function pickKitten(s, i = (s.pick + 1) % s.cats.length) {
  if (!s.level.chase || !s.cats[i] || i === s.pick) return false;
  s.pick = i;
  s.kWant = s.cats[i].dir;
  s.events.push({ type: 'pick', i });
  return true;
}

/** Stars: how many crumbs you saved (refilled crumbs count as eaten again). */
export const chaseStars = (eaten, total) => (eaten <= total * 0.6 ? 3 : eaten <= total ? 2 : 1);

function chaseStep(s, dt) {
  s.t += dt;
  s.clock += dt;
  s.safe = Math.max(0, s.safe - dt);
  if (s.dizzy > 0) {
    s.dizzy = Math.max(0, s.dizzy - dt);
    if (s.dizzy === 0) s.events.push({ type: 'dizzyEnd' });
  }
  mouseThink(s);
  moveMouse(s, dt);
  if (foodLeft(s) === 0) {
    // All gone! The crumbs come back (the mouse keeps nibbling).
    for (const k of s.crumbs0) s.food.set(k, 'crumb');
    s.refills++;
    s.events.push({ type: 'refill' });
  }
  for (const c of s.cats) moveCat(s, c, dt);
  const mp = posOf(s.mouse);
  for (const c of s.cats) {
    if (c.state === 'wait') continue;
    const cp = posOf(c);
    if (d2(mp.x, mp.y, cp.x, cp.y) > CATCH * CATCH) continue;
    if (s.dizzy > 0 && !c.booped) {
      // The mouse had cheese: it boops the kitten back to the basket.
      s.boops++;
      s.events.push({ type: 'boop', x: cp.x, y: cp.y, n: s.boops, mine: c.i === s.pick });
      Object.assign(c, { x: c.home.x, y: c.home.y, dir: null, k: 0, state: 'wait', leaveAt: s.clock + HOME_WAIT, booped: true });
    } else if (!s.safe && s.dizzy <= 0) {
      s.cuddles++;
      s.events.push({ type: 'cuddle', x: mp.x, y: mp.y, n: s.cuddles, of: s.level.cuddles, mine: c.i === s.pick });
      if (s.cuddles >= s.level.cuddles) return chaseDone(s);
      s.mouse = { x: s.start.x, y: s.start.y, dir: null, k: 0, face: 'left' };
      s.want = null;
      s.bot = null;
      s.safe = CHASE_SAFE;
      return;
    }
  }
}

function chaseDone(s) {
  s.phase = 'done';
  const total = s.total;
  s.result = { won: true, chase: true, cuddles: s.cuddles, eaten: s.eaten, total, saved: Math.max(0, total - s.eaten), stars: chaseStars(s.eaten, total), boops: s.boops, secs: s.t };
  s.events.push({ type: 'done', ...s.result });
}

/** The mouse's brain: the robot mouse, but it only notices kittens within `sees` cells. */
function mouseThink(s) {
  const sees = s.level.sees ?? 99;
  const mp = posOf(s.mouse);
  const hidden = s.cats.filter((c) => c.state !== 'wait' && d2(c.x, c.y, mp.x, mp.y) > sees * sees);
  const keep = hidden.map((c) => [c, c.state]);
  for (const c of hidden) c.state = 'wait'; // (out of sight, out of mind)
  autoplay(s);
  for (const [c, st] of keep) c.state = st;
}

/**
 * A robot kitten player (for the tests): steer your kitten along the
 * shortest way to the mouse, and swap to whichever kitten is closest.
 */
export function autoKitten(s) {
  if (!s.level.chase || s.phase === 'done') return;
  const mp = s.mouse;
  const dist = distances(s, [{ x: mp.x, y: mp.y }, ...(mp.dir ? [{ x: mp.x + DIRS[mp.dir][0], y: mp.y + DIRS[mp.dir][1] }] : [])], true);
  const at = (c) => dist.get(c.y * s.w + c.x) ?? 999;
  const out = s.cats.filter((c) => c.state === 'chase');
  if (!out.length) { if (s.phase === 'ready') steerKitten(s, 'up'); return; }
  const best = out.reduce((a, b) => (at(b) < at(a) ? b : a));
  if (best.i !== s.pick && at(best) + 2 < at(s.cats[s.pick]) ) pickKitten(s, best.i);
  const c = s.cats[s.pick];
  if (c.state !== 'chase') return;
  const here = c.dir && c.k > 0.5 ? { x: c.x + DIRS[c.dir][0], y: c.y + DIRS[c.dir][1] } : { x: c.x, y: c.y };
  let dir = null, bd = Infinity;
  for (const d of Object.keys(DIRS)) {
    if (!canGo(s, here.x, here.y, d, c)) continue;
    const v = dist.get((here.y + DIRS[d][1]) * s.w + here.x + DIRS[d][0]) ?? 999;
    if (v < bd) { bd = v; dir = d; }
  }
  if (dir && (dir !== s.kWant || s.phase === 'ready')) steerKitten(s, dir);
}
