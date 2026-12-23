// Syrup Shove: the rules (no DOM). A push-the-crates puzzle for the Syrup
// Spill. Syrup puddles are too sticky to walk through; push a candy crate
// into one and it sinks in and plugs it, and the spot is dry floor again.
// Plug every puddle to clean up the spill. Moves can always be undone, and
// there's no losing: stars only count how few steps it took.
//
// Map characters:
//   #  wall (a wafer fence)          .  floor
//   @  the pancake chef (start)      b  a candy crate
//   o  a syrup puddle                ~  butter: a crate pushed onto it slides
//   > < ^ v  toffee arrows: you (and crates) can only cross them that way
// A level with strong: true lets the chef push a whole row of crates.

export const DIRS = Object.freeze({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] });
const ARROW = { '>': 'right', '<': 'left', '^': 'up', v: 'down' };

export const LEVELS = Object.freeze([
  {
    name: 'First Push', say: 'Push the crate into the syrup!', blurb: 'One crate, one puddle.',
    map: ['#######',
          '#@.b.o#',
          '#######'],
  },
  {
    name: 'Two Puddles', say: 'Plug both puddles!', blurb: 'Two crates to push.',
    map: ['#######',
          '#.....#',
          '#@b..o#',
          '#.....#',
          '#..b..#',
          '#..o..#',
          '#######'],
  },
  {
    name: 'Round the Corner', say: 'Walk round to push the other way.', blurb: 'Push it down, then along.',
    map: ['#######',
          '#@....#',
          '#..b..#',
          '#.....#',
          '##...o#',
          '#######'],
  },
  {
    name: 'Syrup Bridge', say: 'Too sticky to walk through! Plug it to cross.', blurb: 'Plug a puddle to get past.',
    map: ['########',
          '#@b.o..#',
          '######.#',
          '#o..b..#',
          '#......#',
          '########'],
  },
  {
    name: 'Three Crates', say: 'Three crates, three puddles!', blurb: 'Think before you push.',
    map: ['########',
          '#..o...#',
          '#.b..b.#',
          '#@.#...#',
          '#..b..o#',
          '#..o...#',
          '########'],
  },
  {
    name: 'One Too Many', say: 'One crate is spare. Which ones?', blurb: 'More crates than puddles.',
    map: ['########',
          '#@.....#',
          '#.b.b..#',
          '#..b.#.#',
          '#.....o#',
          '#o.....#',
          '########'],
  },
  {
    name: 'Butter Floor', say: 'Butter! Crates slide all the way.', blurb: 'Crates slide on butter.',
    map: ['#########',
          '#@......#',
          '#.b~~~~o#',
          '#.......#',
          '#########'],
  },
  {
    name: 'Slippy Kitchen', say: 'Slide them where they need to go.', blurb: 'Lots of butter.',
    map: ['#########',
          '#@..~~~.#',
          '#.b.~~~.#',
          '#...~~~o#',
          '#.b.~~~.#',
          '#...~~~o#',
          '#########'],
  },
  {
    name: 'Toffee Arrows', say: 'Toffee arrows only go one way!', blurb: 'One-way toffee.',
    map: ['########',
          '#@.....#',
          '#.b>>.o#',
          '#....<.#',
          '#.b....#',
          '#....o.#',
          '########'],
  },
  {
    name: 'Round and Round', say: 'Follow the toffee round.', blurb: 'A one-way loop.',
    map: ['#########',
          '#@......#',
          '#.b.>>v.#',
          '#.....v.#',
          '#.^<<<<.#',
          '#.^..b..#',
          '#o.....o#',
          '#########'],
  },
  {
    name: 'Strong Arms', say: 'Strong arms! Push a whole row of crates.', blurb: 'Push crates in a row.',
    strong: true,
    map: ['##########',
          '#@bb...oo#',
          '##########'],
  },
  {
    name: 'Crate Train', say: 'Push the train into the syrup lake.', blurb: 'A crate train.',
    strong: true,
    map: ['##########',
          '#@.......#',
          '#.bbb.ooo#',
          '#........#',
          '##########'],
  },
  {
    name: 'Syrup Lake', say: 'Build a path across the syrup!', blurb: 'Plug your way across.',
    map: ['#########',
          '#@b..ooo#',
          '#.b.....#',
          '#.b.....#',
          '#.......#',
          '#########'],
  },
  {
    name: 'Butter and Toffee', say: 'Butter, toffee, and syrup!', blurb: 'Slides and arrows.',
    map: ['#########',
          '#@......#',
          '#.b~~~v.#',
          '#.....v.#',
          '#.b..>~o#',
          '#.....o.#',
          '#########'],
  },
  {
    name: 'The Big Spill', say: 'The biggest spill of all!', blurb: 'Everything at once.',
    strong: true,
    map: ['##########',
          '#@.......#',
          '#.bb~~~~o#',
          '#........#',
          '#.b.>>..o#',
          '#........#',
          '#..o.....#',
          '##########'],
  },
]);

/** Steps for each level's best solve (kept in step with solve() by the tests). */
export const PAR = Object.freeze([3, 6, 8, 11, 19, 13, 2, 12, 17, 26, 6, 7, 27, 22, 17]);

/** Stars for finishing in this many steps (par: the fewest possible). */
export const starsFor = (moves, par) => (moves <= par + 2 ? 3 : moves <= Math.round(par * 1.5) + 4 ? 2 : 1);

// ---- A board -------------------------------------------------------------------------------------

const k = (x, y) => `${x},${y}`;

/** The level's fixed parts (walls, butter, arrows) and its starting things. */
export function parse(level) {
  const rows = level.map;
  const H = rows.length, W = Math.max(...rows.map((r) => r.length));
  const floor = []; // per cell: '#', '.', '~' or an arrow
  let me = null;
  const crates = [], puddles = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = rows[y][x] ?? '#';
      if (c === '@') me = [x, y];
      if (c === 'b') crates.push([x, y, crates.length]); // [x, y, id]
      if (c === 'o') puddles.push([x, y]);
      floor.push(c === '#' ? '#' : c === '~' || ARROW[c] ? c : '.');
    }
  }
  return { W, H, floor, me, crates, puddles };
}

const cellAt = (b, x, y) => (x < 0 || y < 0 || x >= b.W || y >= b.H ? '#' : b.floor[y * b.W + x]);
/** Can something come onto (x, y) going dir? (toffee arrows only one way) */
const enters = (b, x, y, dir) => {
  const c = cellAt(b, x, y);
  return c !== '#' && (!ARROW[c] || ARROW[c] === dir);
};

/**
 * One step of the chef, on a plain state { me, crates: [[x,y]], wet: Set of
 * unplugged puddle keys }. Returns the new state and what happened, or null
 * when the step can't be taken. (Pure: the solver uses it too.)
 */
export function move(b, st, dir, strong = false) {
  const [dx, dy] = DIRS[dir];
  const [x, y] = st.me;
  const nx = x + dx, ny = y + dy;
  if (!enters(b, nx, ny, dir)) return null;
  const crateAt = (cx, cy) => st.crates.findIndex(([a, c]) => a === cx && c === cy);
  // The row of crates in front (just one unless strong).
  const row = [];
  let cx = nx, cy = ny;
  while (crateAt(cx, cy) >= 0) {
    row.push(crateAt(cx, cy));
    cx += dx; cy += dy;
  }
  if (!row.length) {
    if (st.wet.has(k(nx, ny))) return null; // too sticky to walk in
    return { st: { ...st, me: [nx, ny] }, pushed: null };
  }
  if (row.length > 1 && !strong) return null;
  // The crate furthest ahead must have somewhere to go.
  if (!enters(b, cx, cy, dir)) return null;
  const crates = st.crates.map((c) => [...c]);
  const wet = new Set(st.wet);
  const plugs = [], slides = [];
  // Move the row, front crate first.
  for (let i = row.length - 1; i >= 0; i--) {
    const c = crates[row[i]];
    c[0] += dx; c[1] += dy;
    // Butter: the crate keeps sliding until something stops it.
    if (i === row.length - 1) {
      let slid = 0;
      while (cellAt(b, c[0], c[1]) === '~' && !wet.has(k(c[0], c[1]))) {
        const tx = c[0] + dx, ty = c[1] + dy;
        if (!enters(b, tx, ty, dir) || crates.some((o, j) => j !== row[i] && o[0] === tx && o[1] === ty)) break;
        c[0] = tx; c[1] = ty; slid++;
      }
      if (slid) slides.push(row[i]);
    }
  }
  // Crates that land in syrup sink and plug it.
  const keep = [];
  crates.forEach((c) => {
    if (wet.has(k(c[0], c[1]))) { wet.delete(k(c[0], c[1])); plugs.push([...c]); } else keep.push(c);
  });
  return { st: { me: [nx, ny], crates: keep, wet }, pushed: row, plugs, slides };
}

/** A short text key for a state (for the solver). */
const stateKey = (st) => `${st.me}|${st.crates.map((c) => `${c[0]},${c[1]}`).sort().join(';')}|${[...st.wet].sort().join(';')}`;

/**
 * The fewest steps from this state to every puddle plugged: a list of
 * directions (null if it can't be done). Breadth-first; the levels are small.
 */
export function solve(b, st, strong = false, limit = 400000) {
  if (!st.wet.size) return [];
  const seen = new Map([[stateKey(st), null]]);
  let frontier = [st];
  const back = new Map();
  while (frontier.length) {
    const next = [];
    for (const cur of frontier) {
      const ck = stateKey(cur);
      for (const dir of Object.keys(DIRS)) {
        const r = move(b, cur, dir, strong);
        if (!r) continue;
        const nk = stateKey(r.st);
        if (seen.has(nk)) continue;
        seen.set(nk, true);
        back.set(nk, [ck, dir]);
        if (!r.st.wet.size) {
          const path = [];
          let at = nk;
          while (back.has(at)) { const [p, d] = back.get(at); path.push(d); at = p; }
          return path.reverse();
        }
        next.push(r.st);
      }
      if (seen.size > limit) return null;
    }
    frontier = next;
  }
  return null;
}

// ---- A round -------------------------------------------------------------------------------------

export function newRound(index = 0, seed = 1) {
  const level = LEVELS[index];
  const b = parse(level);
  const st = { me: b.me, crates: b.crates.map((c) => [...c]), wet: new Set(b.puddles.map(([x, y]) => k(x, y))) };
  return {
    index, level, seed, board: b, st, start: st,
    puddles: b.puddles.length,
    moves: 0, history: [], phase: 'play', stars: 0, time: 0, face: 'down',
    events: [], robot: null, robotT: 0,
  };
}

export const plugged = (s) => s.puddles - s.st.wet.size;
export const progress = (s) => (s.puddles ? plugged(s) / s.puddles : 1);
export const par = (s) => PAR[s.index] ?? 1;

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Try a step. True if the chef moved. */
export function step1(s, dir) {
  if (s.phase !== 'play' || !DIRS[dir]) return false;
  s.face = dir;
  const r = move(s.board, s.st, dir, !!s.level.strong);
  if (!r) {
    s.events.push({ type: 'bump', dir });
    return false;
  }
  s.history.push(s.st);
  s.st = r.st;
  s.moves++;
  s.events.push({ type: r.pushed ? 'push' : 'walk', dir, me: r.st.me });
  for (const _ of r.slides ?? []) s.events.push({ type: 'slide' });
  for (const p of r.plugs ?? []) s.events.push({ type: 'plug', x: p[0], y: p[1], id: p[2], left: r.st.wet.size });
  if (!s.st.wet.size) {
    s.phase = 'done';
    s.stars = starsFor(s.moves, par(s));
    s.events.push({ type: 'done', stars: s.stars, moves: s.moves, par: par(s) });
  }
  return true;
}

/** Take back the last step. */
export function undo(s) {
  if (s.phase !== 'play' || !s.history.length) return false;
  s.st = s.history.pop();
  s.moves = Math.max(0, s.moves - 1);
  s.robot = null;
  s.events.push({ type: 'undo' });
  return true;
}

/** Back to the start of the level (keeps nothing). */
export function restart(s) {
  if (s.phase !== 'play') return false;
  s.st = s.start;
  s.moves = 0;
  s.history = [];
  s.robot = null;
  s.events.push({ type: 'restart' });
  return true;
}

export function step(s, dt) {
  s.time += dt;
  s.robotT = Math.max(0, s.robotT - dt);
}

/** The robot player: works out the best way from here and takes a step every so often. */
export function autoplay(s) {
  if (s.phase !== 'play' || s.robotT > 0) return;
  if (!s.robot?.length) s.robot = solve(s.board, s.st, !!s.level.strong) ?? [];
  const d = s.robot.shift();
  if (d) step1(s, d);
  s.robotT = 0.22;
}
