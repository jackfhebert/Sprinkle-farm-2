// Robot Rescue: the rules (pure, no DOM), a programming puzzle.
//
// The Gingerbread Robot has wandered off. Lay picture cards in a row (step,
// turn left, turn right, jump, and "repeat" that runs the cards inside it
// a few times), press Go, and the robot follows them exactly: collect every
// cookie, then roll onto the charger. Bump into a candy rock and it gets
// dizzy; step in a chocolate puddle and it gets sticky; either way, fix the
// cards and try again. Nothing is ever lost. Fewer cards earn more stars.
//
// Board: rows of characters.
//   .  floor        #  candy rock (blocks; too tall to jump)
//   ~  chocolate puddle (jump over it)     c  cookie     C  charger
//   > v < ^  the robot, facing right / down / left / up
// Directions: 0 right, 1 down, 2 left, 3 up (y grows down).

export const DIRS = Object.freeze([[1, 0], [0, 1], [-1, 0], [0, -1]]);
export const OPS = Object.freeze(['step', 'left', 'right', 'jump', 'repeat']);
export const REPEAT_MIN = 2;
export const REPEAT_MAX = 6;
export const MAX_ACTIONS = 400;

/**
 * The levels. tools: the cards you can use; max: how many cards fit; par:
 * the fewest cards it can be done in (3 stars). solution: one way to do it
 * in par cards (for the tests; never shown).
 */
const S = { op: 'step' }, L = { op: 'left' }, R = { op: 'right' }, J = { op: 'jump' };
const rep = (n, ...body) => ({ op: 'repeat', n, body });
export const LEVELS = Object.freeze([
  {
    name: 'First Steps', say: 'Drive the robot to its charger!',
    map: ['.....', '>..C.', '.....'],
    tools: ['step'], max: 6, par: 3, solution: [S, S, S],
  },
  {
    name: 'Round the Corner', say: 'Turn to get round the rocks.',
    map: ['>.##', '#.##', '#..C'],
    tools: ['step', 'left', 'right'], max: 10, par: 7, solution: [S, R, S, S, L, S, S],
  },
  {
    name: 'Cookie Stop', say: 'Pick up every cookie first!',
    map: ['>c.#', '##.#', 'C..#'],
    tools: ['step', 'left', 'right'], max: 11, par: 8, solution: [S, S, R, S, S, R, S, S],
  },
  {
    name: 'Hop It', say: 'Puddles are sticky. Jump over them!',
    map: ['#####', '>.~.C', '#####'],
    tools: ['step', 'left', 'right', 'jump'], max: 8, par: 3, solution: [S, J, S],
  },
  {
    name: 'Again and Again', say: 'Only 3 cards fit. Try the repeat card!',
    map: ['#######', '>.....C', '#######'],
    tools: ['step', 'left', 'right', 'jump', 'repeat'], max: 3, par: 2, solution: [rep(6, S)],
  },
  {
    name: 'Staircase', say: 'Find the pattern, then repeat it.',
    map: ['>.###', '#..##', '##..#', '###.C'],
    tools: ['step', 'left', 'right', 'jump', 'repeat'], max: 8, par: 5, solution: [rep(4, S, R, S, L)],
  },
  {
    name: 'Cookie Corners', say: 'Round the square, cookie by cookie.',
    map: ['>..c', '.##.', '.##.', 'C..c'],
    tools: ['step', 'left', 'right', 'jump', 'repeat'], max: 9, par: 4, solution: [rep(3, S, J, R)],
  },
  {
    name: 'Puddle Hopper', say: 'So many puddles!',
    map: ['########', '>.~.~.~C', '########'],
    tools: ['step', 'left', 'right', 'jump', 'repeat'], max: 5, par: 3, solution: [S, rep(3, J)],
  },
  {
    name: 'Choc Chip Steps', say: 'Steps, a cookie and a puddle.',
    map: ['>.~.##', '###.##', '###c~C'],
    tools: ['step', 'left', 'right', 'jump', 'repeat'], max: 9, par: 6, solution: [S, J, R, J, L, J],
  },
  {
    name: 'The Big Bake', say: 'A long way home. Use repeats!',
    map: ['>...c', '####.', 'c....', '.####', '....C'],
    tools: ['step', 'left', 'right', 'jump', 'repeat'], max: 16, par: 8,
    solution: [J, rep(3, J, R), rep(3, L, J), J],
  },
]);

// ---- Boards ------------------------------------------------------------------------------------------

export const key = (x, y) => `${x},${y}`;

/** Read a level's map: size, rocks, puddles, cookies, charger and the robot. */
export function parse(level) {
  const rows = level.map;
  const b = { w: Math.max(...rows.map((r) => r.length)), h: rows.length, rocks: new Set(), puddles: new Set(), cookies: [], charger: null, start: null };
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '#') b.rocks.add(key(x, y));
    else if (ch === '~') b.puddles.add(key(x, y));
    else if (ch === 'c') b.cookies.push(key(x, y));
    else if (ch === 'C') b.charger = { x, y };
    else if ('>v<^'.includes(ch)) b.start = { x, y, dir: '>v<^'.indexOf(ch) };
  }));
  return b;
}

/** What's on a tile: 'out' (off the board), 'rock', 'puddle' or 'floor'. */
export function tileAt(b, x, y) {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return 'out';
  if (b.rocks.has(key(x, y))) return 'rock';
  if (b.puddles.has(key(x, y))) return 'puddle';
  return 'floor';
}

// ---- Programs -----------------------------------------------------------------------------------------
// A program is a list of cards: { op } or { op: 'repeat', n, body: [cards] }
// (one level deep: no repeats inside repeats).

/** How many cards a program uses (a repeat is one card, plus what's in it). */
export const cardCount = (prog) => prog.reduce((n, c) => n + (c.op === 'repeat' ? 1 + cardCount(c.body ?? []) : 1), 0);

/** The program as a flat list of moves, each with where its card is: { op, at: [i] or [i, j] }. */
export function compile(prog) {
  const out = [];
  prog.forEach((c, i) => {
    if (c.op === 'repeat') {
      for (let k = 0; k < c.n; k++) (c.body ?? []).forEach((b, j) => out.push({ op: b.op, at: [i, j], lap: k }));
    } else {
      out.push({ op: c.op, at: [i] });
    }
  });
  return out.slice(0, MAX_ACTIONS);
}

/** Can this card go in? (the level has it, there's room, no repeat in a repeat) */
export function canAdd(level, prog, op, into = null) {
  if (!level.tools.includes(op)) return false;
  if (cardCount(prog) + 1 > level.max) return false;
  if (into != null && (op === 'repeat' || prog[into]?.op !== 'repeat')) return false;
  return true;
}

/** Add a card (to the end, or into the repeat at index `into`). Returns a new program, or the same one if it can't. */
export function addCard(level, prog, op, into = null) {
  if (!canAdd(level, prog, op, into)) return prog;
  const card = op === 'repeat' ? { op, n: 2, body: [] } : { op };
  if (into == null) return [...prog, card];
  return prog.map((c, i) => (i === into ? { ...c, body: [...c.body, card] } : c));
}

/** Take out the card at [i] or [i, j] (taking a repeat takes what's in it too). */
export function removeCard(prog, at) {
  const [i, j] = at;
  if (j == null) return prog.filter((_, k) => k !== i);
  return prog.map((c, k) => (k === i ? { ...c, body: c.body.filter((_, m) => m !== j) } : c));
}

/** Change how many times a repeat goes round (cycles REPEAT_MIN..REPEAT_MAX). */
export function cycleRepeat(prog, i) {
  return prog.map((c, k) => (k === i && c.op === 'repeat' ? { ...c, n: c.n >= REPEAT_MAX ? REPEAT_MIN : c.n + 1 } : c));
}

// ---- Running -------------------------------------------------------------------------------------------

/**
 * Run a program on a level. Returns the trace (one frame per move: where the
 * robot is after it, and what happened) and how it ended:
 *   home     on the charger with every cookie: solved!
 *   bump     drove into a rock or off the board (it stays where it was)
 *   splash   stepped (or landed) in a chocolate puddle
 *   cookies  reached the charger, but cookies are left (it ended there)
 *   short    the cards ran out somewhere else
 */
export function run(level, prog) {
  const b = parse(level);
  let { x, y, dir } = b.start;
  const got = new Set();
  const frames = [];
  const moves = compile(prog);
  const done = (why, extra = {}) => ({ why, won: why === 'home', frames, got: [...got], left: b.cookies.length - got.size, x, y, dir, ...extra });
  for (const [n, m] of moves.entries()) {
    const at = m.at;
    if (m.op === 'left' || m.op === 'right') {
      dir = (dir + (m.op === 'right' ? 1 : 3)) % 4;
      frames.push({ n, at, op: m.op, x, y, dir, event: 'turn' });
      continue;
    }
    const [dx, dy] = DIRS[dir];
    const dist = m.op === 'jump' ? 2 : 1;
    // A jump can't clear a rock (they're tall).
    if (dist === 2 && tileAt(b, x + dx, y + dy) === 'rock') {
      frames.push({ n, at, op: m.op, x, y, dir, event: 'bump', to: { x: x + dx, y: y + dy } });
      return done('bump');
    }
    const nx = x + dx * dist, ny = y + dy * dist;
    const tile = tileAt(b, nx, ny);
    if (tile === 'rock' || tile === 'out') {
      frames.push({ n, at, op: m.op, x, y, dir, event: 'bump', to: { x: nx, y: ny } });
      return done('bump');
    }
    x = nx; y = ny;
    if (tile === 'puddle') {
      frames.push({ n, at, op: m.op, x, y, dir, event: 'splash' });
      return done('splash');
    }
    const k = key(x, y);
    const cookie = b.cookies.includes(k) && !got.has(k);
    if (cookie) got.add(k);
    const home = b.charger.x === x && b.charger.y === y && got.size === b.cookies.length;
    frames.push({ n, at, op: m.op, x, y, dir, event: home ? 'home' : cookie ? 'cookie' : m.op === 'jump' ? 'jump' : 'move' });
    if (home) return done('home');
  }
  const onCharger = b.charger.x === x && b.charger.y === y;
  return done(onCharger ? 'cookies' : 'short');
}

/** Stars for a solved level: 3 at par or fewer cards, 2 within three more, else 1. */
export function stars(level, prog, result) {
  if (!result?.won) return 0;
  const n = cardCount(prog);
  return n <= level.par ? 3 : n <= level.par + 3 ? 2 : 1;
}

// ---- The fewest cards -------------------------------------------------------------------------------

/**
 * The fewest cards that solve a level (up to `limit`), and one program that
 * does it: { n, prog } or null. A search, card by card, running the robot
 * as it goes; it drops any start that crashes, and any spot already reached
 * with as many cards to spare. (Sets and checks each level's par.)
 */
export function fewestCards(level, limit = level.max) {
  const b = parse(level);
  const basic = level.tools.filter((t) => t !== 'repeat');
  const hasRep = level.tools.includes('repeat');
  const index = new Map(b.cookies.map((k, i) => [k, i]));
  const all = (1 << b.cookies.length) - 1;
  const act = (st, op) => {
    const { x, y, dir } = st;
    if (op === 'left' || op === 'right') return { ...st, dir: (dir + (op === 'right' ? 1 : 3)) % 4 };
    const [dx, dy] = DIRS[dir];
    if (op === 'jump' && tileAt(b, x + dx, y + dy) === 'rock') return null;
    const d = op === 'jump' ? 2 : 1;
    const nx = x + dx * d, ny = y + dy * d;
    if (tileAt(b, nx, ny) !== 'floor') return null;
    const k = key(nx, ny);
    const got = index.has(k) ? st.got | (1 << index.get(k)) : st.got;
    return { x: nx, y: ny, dir, got, home: got === all && b.charger.x === nx && b.charger.y === ny };
  };
  const lap = (st, ops) => { for (const op of ops) { st = act(st, op); if (!st || st.home) return st; } return st; };
  for (let n = 1; n <= limit; n++) {
    const seen = new Set();
    const dfs = (st, left) => {
      if (st.home) return [];
      if (left === 0) return null;
      const id = `${st.x},${st.y},${st.dir},${st.got},${left}`;
      if (seen.has(id)) return null;
      seen.add(id);
      for (const op of basic) {
        const s2 = act(st, op);
        const r = s2 && dfs(s2, left - 1);
        if (r) return [{ op }, ...r];
      }
      if (!hasRep) return null;
      const bodies = [];
      const gen = (body) => {
        if (body.length) bodies.push(body);
        if (body.length < left - 1) for (const op of basic) gen([...body, op]);
      };
      gen([]);
      for (const body of bodies) {
        for (let k = REPEAT_MIN; k <= REPEAT_MAX; k++) {
          let s2 = st;
          for (let i = 0; i < k && s2 && !s2.home; i++) s2 = lap(s2, body);
          const r = s2 && dfs(s2, left - 1 - body.length);
          if (r) return [{ op: 'repeat', n: k, body: body.map((op) => ({ op })) }, ...r];
        }
      }
      return null;
    };
    const prog = dfs({ ...b.start, got: 0, home: false }, n);
    if (prog) return { n, prog };
  }
  return null;
}
