// Cocoa Pipes: the rules (no DOM). A pipe-connecting game. The Sprinkle
// Blizzard froze the crops solid: pipe warm cocoa from the kettle to every
// frozen crop to thaw it.
//
// The board is a grid. A kettle pours out of its spout once a countdown
// runs out (or straight away, with "Pour now!"). Cocoa runs through a pipe
// piece in `cellTime` seconds and out of each of its other ends. A crossing
// piece lets two streams cross: cocoa goes straight over. Reaching a frozen
// crop thaws it. Thaw them all to win.
//
// There's no losing. Cocoa that reaches an open end waits there a moment,
// then spills (a puddle, and one star fewer). Fix the pipe and it runs on.
// If it can never run on (a rock, the edge, a wet pipe facing the wrong
// way), the cocoa drains back to the kettle and pours again a few seconds
// later; thawed crops stay thawed. Stars: no spills 3, one spill 2, else 1.
//
// How you lay pipes changes with the level (`mode`):
//   turn   the board starts full of pieces; click one to turn it.
//   queue  the next few pieces wait in a line: click a square to put the
//          first one there. Putting one on a dry piece swaps it (a moment).
//   ice    pieces are flicked in from an edge and slide until they bump
//          into something. Click a dry piece to melt it away.
//   rain   pieces fall from the top like blocks: steer and turn them as they
//          drop. Click a dry piece to melt it away.
// And the last levels get strange: red and blue cocoa that mix to purple in
// a mixing pot, a board that turns a quarter every so often (`spin`), and a
// round snow globe with both.
//
// Directions are 0 up (N), 1 right (E), 2 down (S), 3 left (W). A piece is a
// bit mask of its open ends: N 1, E 2, S 4, W 8 (15 is the crossing piece).
//
// The spinning board: the rules keep everything in the board's own frame
// (`c, r`). `turns` says how far it has turned (clockwise quarters); clicks
// come in screen squares and the queue shows pieces as they look on screen,
// so `toBoard`, `toScreen` and `shapeToBoard` turn between the two.

export const QUEUE_LEN = 4;
export const GRACE = 2.2;         // cocoa waits this long at an open end before it spills
export const POOL = 3;            // then a spill that can't be fixed drains back after this long
export const DRAIN_WAIT = 5;      // and the kettle pours again after this long
export const REPLACE_SECS = 0.5;  // swapping a dry piece for another
export const ZAP_SECS = 0.4;      // melting a dry piece away (ice and rain)
export const SPIN_SECS = 1;       // a quarter turn of the board takes this long
export const BOT_GAP = 0.3;       // the robot player's thinking time

export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];
export const opp = (d) => (d + 2) % 4;
export const bit = (d) => 1 << d;
export const cw = (o) => ((o << 1) | (o >> 3)) & 15;
export const ccw = (o) => ((o >> 1) | (o << 3)) & 15;
export const sidesOf = (o) => [0, 1, 2, 3].filter((d) => o & bit(d));
const count = (o) => sidesOf(o).length;
/** A piece's family: straight, bend, tee or cross (what a turn can't change). */
export const classOf = (o) => (o === 15 ? 'x' : count(o) === 3 ? 't' : o === 5 || o === 10 ? 's' : 'b');
const turnN = (o, n, f = cw) => { for (let i = 0; i < ((n % 4) + 4) % 4; i++) o = f(o); return o; };

// Map letters. Kettles: ^ > v < (cocoa, or red cocoa on rainbow levels) and
// n } u { (blue cocoa), pointing their spout. Crops: F (any cocoa), r b p
// (red, blue, purple). # candy rock. Bolted pieces that can't be moved:
// - | + and the bends 1 (└) 2 (┌) 3 (┐) 4 (┘). M the mixing pot (open left,
// right and down: red and blue go in the sides, purple comes out the bottom).
const KETTLE = { '^': [0, 'red'], '>': [1, 'red'], v: [2, 'red'], '<': [3, 'red'], n: [0, 'blue'], '}': [1, 'blue'], u: [2, 'blue'], '{': [3, 'blue'] };
const BOLT = { '-': 10, '|': 5, '+': 15, 1: 3, 2: 6, 3: 12, 4: 9 };
const CROP = { F: 'cocoa', r: 'red', b: 'blue', p: 'purple' };

export const LEVELS = [
  {
    name: 'First Thaw', mode: 'turn', cellTime: 3.2, pourIn: 30, pathLen: [6, 8],
    say: 'Click a pipe to turn it. Make a way to the frozen crop!',
    map: ['v....', '.....', '.....', '....F'],
  },
  {
    name: 'Twisty Turns', mode: 'turn', cellTime: 3, pourIn: 35, pathLen: [10, 14],
    say: 'A twisty way this time!',
    map: ['......', '>.....', '......', '......', '.....F'],
  },
  {
    name: 'Next in Line', mode: 'queue', cellTime: 3, pourIn: 25, bag: { s: 3, b: 4 },
    say: 'Now you pick where pipes go! The first one in the line is next.',
    map: ['......', '>.....', '......', '....F.', '......'],
  },
  {
    name: 'Two Crops', mode: 'queue', cellTime: 2.8, pourIn: 30, bag: { s: 3, b: 4, t: 2 },
    say: 'Two frozen crops! A T pipe splits the cocoa.',
    map: ['......F', '.......', '>......', '.......', '......F'],
  },
  {
    name: 'Candy Rocks', mode: 'queue', cellTime: 2.7, pourIn: 30, bag: { s: 3, b: 4, t: 1 },
    say: 'Pipe round the candy rocks.',
    map: ['..#....', '..#..#F', '>.#..#.', '....##.', '..#....', '..#..F.'],
  },
  {
    name: 'Criss Cross', mode: 'queue', cellTime: 2.8, pourIn: 30, bag: { s: 4, b: 2, x: 2 },
    say: 'Two kettles! The + pipe lets cocoa cross over.',
    map: ['..#v#..', '..#.#..', '###.###', '>.....F', '###.###', '..#.#..', '..#F#..'],
  },
  {
    name: 'Bolted Down', mode: 'queue', cellTime: 2.6, pourIn: 30, bag: { s: 3, b: 4, t: 2 },
    say: 'Some pipes are bolted down. Use them!',
    map: ['F.....F', '###|###', '###....', '>..3...', '...1...'],
  },
  {
    name: 'Long Way Round', mode: 'queue', cellTime: 2, pourIn: 35, bag: { s: 5, b: 4 },
    say: 'A long, winding way. Lay pipes fast!',
    map: ['v.....#.', '......#.', '#####.#.', '......#.', '.######.', '........', '######.F'],
  },
  {
    name: 'Three Crops', mode: 'queue', cellTime: 1.8, pourIn: 30, bag: { s: 3, b: 4, t: 2 },
    say: 'Three frozen crops, and the cocoa runs faster!',
    map: ['F......F', '........', '...#....', '>..#....', '........', 'F.......'],
  },
  {
    name: 'Big Freeze', mode: 'queue', cellTime: 1.9, pourIn: 40, bag: { s: 3, b: 4, t: 2, x: 1 },
    say: 'Everything at once! Two kettles, four crops.',
    map: ['F..#v...', '...#...F', '......#.', '>...+...', '...#....', '##.#..#.', 'F.....#F'],
  },
  // ---- The strange ones ----
  {
    name: 'Rainbow Cocoa', mode: 'queue', rainbow: true, cellTime: 2.6, pourIn: 35, bag: { s: 4, b: 3, t: 2 },
    say: 'Red cocoa, blue cocoa! Mix them in the pot for purple.',
    map: ['v......u', '........', '....M...', '........', '........', 'r...p..b'],
  },
  {
    name: 'Slippery Ice', mode: 'ice', cellTime: 3, pourIn: 45, bag: { s: 6, b: 2 },
    say: 'Everything slides on ice! Flick pipes in from the edge.',
    map: ['.......', '..#.#..', '>.....F', '.#.#.#.', '.......', '.......'],
  },
  {
    name: 'Pipe Rain', mode: 'rain', cellTime: 3, pourIn: 50, fallSpeed: 0.9, bag: { s: 3, b: 4 },
    say: 'Pipes are falling from the sky! Steer them and turn them.',
    map: ['........', '........', '........', '........', '........', '>..#...F'],
    route: [[1, 5], [2, 5], [2, 4], [3, 4], [4, 4], [4, 5], [5, 5], [6, 5]],
  },
  {
    name: 'Spin Cycle', mode: 'queue', spin: 15, cellTime: 2.8, pourIn: 30, bag: { s: 3, b: 4, t: 2 },
    say: 'Whee! The whole farm turns round now and then.',
    map: ['.......', '.F.....', '.......', '...^...', '.......', '.....F.', '.......'],
  },
  {
    name: 'Snow Globe', mode: 'queue', spin: 18, round: true, rainbow: true, cellTime: 2.6, pourIn: 40, bag: { s: 4, b: 4, t: 2 },
    say: 'Inside a snow globe! Red, blue and purple, round and round.',
    map: ['.........', '..v...u..', '.........', '.........', '....M....', '.r.....b.', '.........', '....p....', '.........'],
  },
];

/** A small seeded random number maker (0..1), so a round can be played again. */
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

// ---- Making a round -------------------------------------------------------------------------------

export function newRound(index, tries = 1, opts = {}) {
  const L = opts.level ?? LEVELS[index];   // (tests can pass a level of their own)
  const seed = opts.seed ?? (index + 1) * 1009 + tries * 7;
  const rows = L.map.length;
  const cols = L.map[0].length;
  const s = {
    index, level: L, mode: L.mode, cols, rows, seed,
    cells: new Array(cols * rows).fill(null),
    kettles: [], crops: [], mixer: null,
    t: 0, phase: 'ready', pourIn: L.pourIn,
    fronts: [], spills: 0, drains: 0, events: [],
    rand: rng(seed), queue: [],
    turns: 0, spinAt: L.spin ?? 0, spinStart: -99,
    fall: null, nextFallAt: 0.6,
    plan: null, botAt: 0, botZap: null,
  };
  const mid = (cols - 1) / 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = L.map[r][c];
      const k = r * cols + c;
      if (L.round && (c - mid) ** 2 + (r - mid) ** 2 > (cols / 2) ** 2) { s.cells[k] = { t: 'void' }; continue; }
      if (ch === '#') s.cells[k] = { t: 'rock' };
      else if (KETTLE[ch]) {
        const [dir, col] = KETTLE[ch];
        const kettle = { t: 'kettle', c, r, dir, color: L.rainbow ? col : 'cocoa' };
        s.cells[k] = kettle;
        s.kettles.push(kettle);
      } else if (CROP[ch]) {
        const crop = { t: 'crop', c, r, color: CROP[ch], thawed: false, at: 0 };
        s.cells[k] = crop;
        s.crops.push(crop);
      } else if (BOLT[ch] != null) s.cells[k] = pipe(BOLT[ch], true);
      else if (ch === 'M') {
        s.cells[k] = { ...pipe(14, true), mix: { ins: [3, 1], out: 2, got: [], done: false } };
        s.mixer = { c, r, out: 2, ins: [{ side: 3, color: 'red' }, { side: 1, color: 'blue' }] };
      }
    }
  }
  if (L.mode === 'turn') makeTurnBoard(s);
  else {
    for (let i = 0; i < QUEUE_LEN; i++) s.queue.push(drawPiece(s));
    s.plan = planFor(s);
  }
  return s;
}

function pipe(o, bolted = false) {
  return { t: 'pipe', o, bolted, wet: 0, color: null, flows: [] };
}

function drawPiece(s) {
  const bag = s.level.bag;
  const total = Object.values(bag).reduce((a, b) => a + b, 0);
  let roll = s.rand() * total;
  let kind = 's';
  for (const [k, w] of Object.entries(bag)) { kind = k; roll -= w; if (roll < 0) break; }
  const pick = (list) => list[Math.floor(s.rand() * list.length)];
  const o = kind === 's' ? pick([5, 10]) : kind === 'b' ? pick([3, 6, 12, 9]) : kind === 't' ? pick([14, 13, 11, 7]) : 15;
  return { o };
}

// Turn levels: a random winding way from the kettle to the crop, laid with
// the right pieces turned the wrong way, and every other square filled with
// odd pieces. The robot keeps the way (`plan`) so it knows what to turn.
function makeTurnBoard(s) {
  const L = s.level;
  const [lo, hi] = L.pathLen;
  const k = s.kettles[0];
  const crop = s.crops[0];
  const start = { c: k.c + DX[k.dir], r: k.r + DY[k.dir], side: opp(k.dir) };
  let best = null;
  for (let attempt = 0; attempt < 400 && !best; attempt++) {
    const path = [];
    const used = new Set();
    let budget = 3000;
    const walk = (c, r, side) => {
      if (path.length >= hi || --budget < 0) return false;
      for (const d of shuffle(s, [0, 1, 2, 3])) {
        if (d === side) continue;
        const nc = c + DX[d], nr = r + DY[d];
        if (nc === crop.c && nr === crop.r) {
          if (path.length + 1 < lo) continue;
          path.push({ c, r, in: side, out: d });
          return true;
        }
      }
      for (const d of shuffle(s, [0, 1, 2, 3])) {
        if (d === side) continue;
        const nc = c + DX[d], nr = r + DY[d];
        if (!inside(s, nc, nr) || s.cells[nr * s.cols + nc] || used.has(nr * s.cols + nc)) continue;
        used.add(nr * s.cols + nc);
        path.push({ c, r, in: side, out: d });
        if (walk(nc, nr, opp(d))) return true;
        path.pop();
        used.delete(nr * s.cols + nc);
      }
      return false;
    };
    used.add(start.r * s.cols + start.c);
    if (walk(start.c, start.r, start.side) && path.length >= lo) best = path;
  }
  if (!best) throw new Error(`no way found for ${L.name}`);
  const cells = new Map();
  best.forEach((p, d) => cells.set(p.r * s.cols + p.c, { o: bit(p.in) | bit(p.out), d, color: 'cocoa' }));
  s.plan = { cells, dump: [] };
  for (let i = 0; i < s.cells.length; i++) {
    if (s.cells[i]) continue;
    const want = cells.get(i);
    if (want) {
      // the right piece, turned wrong
      let o = want.o;
      const n = 1 + Math.floor(s.rand() * 3);
      o = turnN(o, n);
      if (o === want.o) o = cw(o);
      s.cells[i] = pipe(o);
    } else {
      const bends = [3, 6, 12, 9];
      s.cells[i] = pipe(s.rand() < 0.65 ? bends[Math.floor(s.rand() * 4)] : s.rand() < 0.5 ? 5 : 10);
    }
  }
}

function shuffle(s, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(s.rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// ---- Board helpers ------------------------------------------------------------------------------------

export const inside = (s, c, r) => c >= 0 && r >= 0 && c < s.cols && r < s.rows;
export const cellAt = (s, c, r) => (inside(s, c, r) ? s.cells[r * s.cols + c] : undefined);
const fits = (want, got) => want === 'cocoa' || want === got;

/** Is the board in the middle of a quarter turn? (Nothing can be placed then.) */
export const spinning = (s) => s.t - s.spinStart < SPIN_SECS;

/** A screen square (as the player sees it) to the board's own square. */
export function toBoard(s, x, y) {
  let c = x, r = y;
  for (let i = 0; i < s.turns; i++) [c, r] = [r, s.cols - 1 - c];
  return { c, r };
}
/** A board square to where it shows on screen. */
export function toScreen(s, c, r) {
  let x = c, y = r;
  for (let i = 0; i < s.turns; i++) [x, y] = [s.rows - 1 - y, x];
  return { x, y };
}
/** A piece as it shows on screen to how it sits on the board. */
export const shapeToBoard = (s, o) => turnN(o, s.turns, ccw);
export const shapeToScreen = (s, o) => turnN(o, s.turns, cw);

const ev = (s, e) => s.events.push(e);
export function takeEvents(s) {
  const out = s.events;
  s.events = [];
  return out;
}

const canAct = (s) => s.phase !== 'done' && !spinning(s);
const dryPipe = (cell) => cell && cell.t === 'pipe' && !cell.bolted && !cell.wet;

// ---- Player moves ----------------------------------------------------------------------------------------

/** Start the cocoa now instead of waiting for the countdown. */
export function pour(s) {
  if (s.phase !== 'ready') return false;
  s.pourIn = 0;
  startPour(s);
  return true;
}

/** Turn levels: turn the piece at screen square x, y (way 1 clockwise, -1 back). */
export function turn(s, x, y, way = 1) {
  if (!canAct(s) || s.mode !== 'turn') return false;
  const { c, r } = toBoard(s, x, y);
  const cell = cellAt(s, c, r);
  if (!dryPipe(cell)) return false;
  cell.o = way > 0 ? cw(cell.o) : ccw(cell.o);
  ev(s, { type: 'turn', c, r, way });
  return true;
}

/** Queue levels: put the first piece in line at screen square x, y. */
export function place(s, x, y) {
  if (!canAct(s) || s.mode !== 'queue') return false;
  const { c, r } = toBoard(s, x, y);
  if (!inside(s, c, r)) return false;
  const k = r * s.cols + c;
  const cell = s.cells[k];
  const piece = pipe(shapeToBoard(s, s.queue[0].o));
  if (!cell) s.cells[k] = piece;
  else if (dryPipe(cell)) s.cells[k] = { t: 'busy', until: s.t + REPLACE_SECS, next: piece, old: cell };
  else return false;
  s.queue.shift();
  s.queue.push(drawPiece(s));
  ev(s, { type: cell ? 'swap' : 'place', c, r });
  return true;
}

/** Ice and rain: melt away the dry piece at screen square x, y. */
export function zap(s, x, y) {
  if (!canAct(s) || (s.mode !== 'ice' && s.mode !== 'rain')) return false;
  const { c, r } = toBoard(s, x, y);
  const cell = cellAt(s, c, r);
  if (!dryPipe(cell)) return false;
  s.cells[r * s.cols + c] = { t: 'busy', until: s.t + ZAP_SECS, next: null, old: cell };
  ev(s, { type: 'zap', c, r });
  return true;
}

/** Ice: where a piece flicked in moving `dir` along row/column `line` stops, or null. */
export function landingOf(s, dir, line) {
  let c = dir === 1 ? 0 : dir === 3 ? s.cols - 1 : line;
  let r = dir === 2 ? 0 : dir === 0 ? s.rows - 1 : line;
  if (!inside(s, c, r) || s.cells[r * s.cols + c]) return null;
  while (inside(s, c + DX[dir], r + DY[dir]) && !s.cells[(r + DY[dir]) * s.cols + c + DX[dir]]) {
    c += DX[dir];
    r += DY[dir];
  }
  return { c, r };
}

/** Ice: flick the first piece in line in from the edge, moving `dir`. */
export function flick(s, dir, line) {
  if (!canAct(s) || s.mode !== 'ice') return false;
  const to = landingOf(s, dir, line);
  if (!to) return false;
  s.cells[to.r * s.cols + to.c] = pipe(s.queue[0].o);
  s.queue.shift();
  s.queue.push(drawPiece(s));
  const from = { c: dir === 1 ? -1 : dir === 3 ? s.cols : line, r: dir === 2 ? -1 : dir === 0 ? s.rows : line };
  ev(s, { type: 'slide', dir, from, to });
  return to;
}

/** Rain: which row a piece dropped down column c lands in (-1: the column is full). */
export function landRow(s, c) {
  let r = -1;
  while (r + 1 < s.rows && !s.cells[(r + 1) * s.cols + c]) r++;
  return r;
}

const freeAt = (s, c, r) => c >= 0 && c < s.cols && r < s.rows && (r < 0 || !s.cells[r * s.cols + c]);

/** Rain: move the falling piece a column left (-1) or right (1). */
export function steer(s, dc) {
  const f = s.fall;
  if (!f || s.phase === 'done' || !freeAt(s, f.c + dc, f.r)) return false;
  f.c += dc;
  return true;
}
/** Rain: turn the falling piece. */
export function turnFall(s, way = 1) {
  const f = s.fall;
  if (!f || s.phase === 'done') return false;
  f.o = way > 0 ? cw(f.o) : ccw(f.o);
  ev(s, { type: 'turn', falling: true });
  return true;
}
/** Rain: let the falling piece drop fast. */
export function drop(s) {
  if (!s.fall || s.phase === 'done') return false;
  s.fall.fast = true;
  return true;
}

// ---- Time ---------------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase === 'done') return;
  s.t += dt;
  const L = s.level;
  if (L.spin && s.t >= s.spinAt) {
    s.turns = (s.turns + 1) % 4;
    s.spinStart = s.t;
    s.spinAt = s.t + L.spin;
    ev(s, { type: 'spin', turns: s.turns });
  }
  for (let i = 0; i < s.cells.length; i++) {
    const cell = s.cells[i];
    if (cell && cell.t === 'busy' && s.t >= cell.until) s.cells[i] = cell.next;
  }
  if (s.mode === 'rain') stepFall(s, dt);
  if (s.phase === 'ready') {
    s.pourIn -= dt;
    if (s.pourIn <= 0) startPour(s);
  } else stepFlow(s);
}

function stepFall(s, dt) {
  if (!s.fall) {
    if (s.t >= s.nextFallAt) {
      const q = s.queue.shift();
      s.queue.push(drawPiece(s));
      s.fall = { c: Math.floor(s.cols / 2), r: -1, t: 0, o: q.o, fast: false };
    }
    return;
  }
  const f = s.fall;
  f.t += dt * (f.fast ? 14 : s.level.fallSpeed);
  while (f.t >= 1) {
    f.t -= 1;
    if (freeAt(s, f.c, f.r + 1)) f.r++;
    else {
      if (f.r < 0) ev(s, { type: 'poof', c: f.c });
      else {
        s.cells[f.r * s.cols + f.c] = pipe(f.o);
        ev(s, { type: 'land', c: f.c, r: f.r });
      }
      s.fall = null;
      s.nextFallAt = s.t + 0.35;
      return;
    }
  }
}

function startPour(s) {
  s.phase = 'flow';
  for (const k of s.kettles) {
    s.fronts.push({ state: 'door', c: k.c + DX[k.dir], r: k.r + DY[k.dir], side: opp(k.dir), color: k.color, at: s.t, spilled: false });
  }
  ev(s, { type: 'pour' });
}

// One front at a door: 'enter' (it starts filling the square), 'end' (it
// joined cocoa already there, or thawed a crop), 'wait' (an open end the
// player can fix) or 'stuck' (an open end nobody can fix).
function tryEnter(s, f) {
  const { c, r, side } = f;
  if (!inside(s, c, r)) return 'stuck';
  const cell = s.cells[r * s.cols + c];
  if (!cell) return 'wait';
  if (cell.t === 'busy') return 'wait';
  if (cell.t === 'crop') {
    if (cell.thawed) return 'end';
    if (!fits(cell.color, f.color)) return 'stuck';
    cell.thawed = true;
    cell.at = s.t;
    ev(s, { type: 'thaw', c, r, color: f.color, left: s.crops.filter((x) => !x.thawed).length });
    return 'end';
  }
  if (cell.t !== 'pipe') return 'stuck';
  if (!(cell.o & bit(side))) return cell.wet || cell.bolted ? 'stuck' : 'wait';
  const dur = s.level.cellTime;
  if (cell.mix) {
    const m = cell.mix;
    if (side === m.out || m.got.includes(f.color)) return 'end';
    m.got.push(f.color);
    cell.wet = 1;
    cell.flows.push({ in: side, outs: [], start: s.t, dur: dur / 2, color: f.color });
    if (!m.done && m.got.includes('red') && m.got.includes('blue')) {
      m.done = true;
      cell.flows.push({ in: -1, outs: [m.out], start: s.t + dur / 2, dur: dur / 2, color: 'purple' });
      s.fronts.push({ state: 'fill', c, r, exits: [m.out], color: 'purple', until: s.t + dur });
      ev(s, { type: 'mix', c, r });
    }
    return 'end';
  }
  if (cell.o === 15) {
    const axis = bit(side % 2);
    if (cell.wet & axis) return 'end';
    cell.wet |= axis;
    f.exits = [opp(side)];
  } else {
    if (cell.wet) return 'end';
    cell.wet = 1;
    cell.color = f.color;
    f.exits = sidesOf(cell.o & ~bit(side));
  }
  cell.flows.push({ in: side, outs: f.exits, start: s.t, dur, color: f.color });
  f.state = 'fill';
  f.until = s.t + dur;
  return 'enter';
}

function stepFlow(s) {
  for (const f of [...s.fronts]) {
    if (s.phase !== 'flow') return;
    if (f.state === 'fill') {
      if (s.t < f.until) continue;
      s.fronts.splice(s.fronts.indexOf(f), 1);
      for (const e of f.exits) {
        s.fronts.push({ state: 'door', c: f.c + DX[e], r: f.r + DY[e], side: opp(e), color: f.color, at: s.t, spilled: false });
      }
      continue;
    }
    const res = tryEnter(s, f);
    if (res === 'end') { s.fronts.splice(s.fronts.indexOf(f), 1); continue; }
    if (res === 'enter') continue;
    f.stuck = res === 'stuck';
    if (!f.spilled && s.t - f.at >= GRACE) {
      f.spilled = true;
      s.spills++;
      ev(s, { type: 'spill', c: f.c, r: f.r, side: f.side, color: f.color, stuck: f.stuck });
    }
    if (f.stuck && s.t - f.at >= GRACE + POOL) { drain(s, 'stuck'); return; }
  }
  if (s.crops.every((x) => x.thawed)) {
    s.phase = 'done';
    const stars = s.spills === 0 ? 3 : s.spills === 1 ? 2 : 1;
    ev(s, { type: 'done', won: true, stars, spills: s.spills, t: s.t });
    return;
  }
  if (s.phase === 'flow' && s.fronts.length === 0) drain(s, 'loop');
}

function drain(s, why) {
  for (const cell of s.cells) {
    if (cell && cell.t === 'pipe') {
      cell.wet = 0;
      cell.color = null;
      cell.flows = [];
      if (cell.mix) { cell.mix.got = []; cell.mix.done = false; }
    }
  }
  s.fronts = [];
  s.phase = 'ready';
  s.pourIn = DRAIN_WAIT;
  s.drains++;
  ev(s, { type: 'drain', why });
}

/** Stars for spills so far (for the HUD). */
export const starsNow = (s) => (s.spills === 0 ? 3 : s.spills === 1 ? 2 : 1);

// ---- The robot player --------------------------------------------------------------------------------------
//
// It works out a way at the start (`plan`: which piece each square needs,
// in the board's own frame), then lays it: the nearest-to-the-kettle square
// a piece fits first. Pieces it can't use go somewhere out of the way (or
// get melted). It pours once the whole way is laid. Used for ?demo and to
// prove every level can be won.

function sourcesOf(s) {
  const out = s.kettles.map((k) => ({ c: k.c + DX[k.dir], r: k.r + DY[k.dir], side: opp(k.dir), color: k.color, d: 0 }));
  if (s.mixer) {
    const m = s.mixer;
    out.push({ c: m.c + DX[m.out], r: m.r + DY[m.out], side: opp(m.out), color: 'purple', d: 0 });
  }
  return out;
}

function targetsOf(s) {
  const out = s.crops.map((x) => ({ c: x.c, r: x.r, color: x.color, side: -1 }));
  if (s.mixer) for (const i of s.mixer.ins) out.push({ c: s.mixer.c, r: s.mixer.r, color: i.color, side: i.side });
  return out;
}

// Breadth-first search from doors (`starts`) to a door `goal` says yes to.
function route(s, starts, goal, plan) {
  const q = starts.map((st) => ({ ...st, prev: null }));
  const seen = new Set(q.map((n) => (n.r * s.cols + n.c) * 4 + n.side));
  for (let head = 0; head < q.length; head++) {
    const n = q[head];
    const g = goal(n);
    if (g != null) {
      const path = [];
      for (let m = n; m; m = m.prev) path.unshift(m);
      return { goal: g, path };
    }
    if (!inside(s, n.c, n.r)) continue;
    const k = n.r * s.cols + n.c;
    const cell = s.cells[k];
    const p = plan.get(k);
    let exits;
    if (p) {
      // crossing another way that runs straight across
      if (p.bolted || p.o === 15 || !(p.o === 5 || p.o === 10) || p.o & bit(n.side)) continue;
      exits = [opp(n.side)];
    } else if (!cell || (cell.t === 'pipe' && !cell.bolted)) exits = [0, 1, 2, 3].filter((d) => d !== n.side);
    else if (cell.t === 'pipe' && !cell.mix && cell.o & bit(n.side)) {
      exits = cell.o === 15 ? [opp(n.side)] : sidesOf(cell.o & ~bit(n.side));
      if (exits.length !== 1) continue;
    } else continue;
    for (const e of exits) {
      const nc = n.c + DX[e], nr = n.r + DY[e], side = opp(e);
      const sk = (nr * s.cols + nc) * 4 + side;
      if (!inside(s, nc, nr) || seen.has(sk)) continue;
      seen.add(sk);
      q.push({ c: nc, r: nr, side, d: n.d + 1, color: n.color, branch: n.branch, prev: n, exit: e });
    }
  }
  return null;
}

function commit(s, plan, found) {
  const { path } = found;
  const keys = path.slice(0, -1).map((n) => n.r * s.cols + n.c);
  if (new Set(keys).size !== keys.length) return false;
  for (let i = 0; i < path.length - 1; i++) {
    const n = path[i];
    const out = path[i + 1].exit;
    const k = keys[i];
    const had = plan.get(k);
    const cell = s.cells[k];
    if (had) plan.set(k, { ...had, o: 15 });
    else if (cell && cell.t === 'pipe' && cell.bolted) plan.set(k, { o: cell.o, d: n.d, color: n.color, bolted: true });
    else plan.set(k, { o: bit(n.side) | bit(out), d: n.d, color: n.color });
  }
  const b = path[0].branch;
  if (b) {
    const p = plan.get(b.k);
    plan.set(b.k, { ...p, o: p.o | bit(b.side) });
  }
  return true;
}

function branchStarts(s, plan, color) {
  const out = [];
  for (const [k, p] of plan) {
    if (p.bolted || p.o === 15 || count(p.o) !== 2 || p.color !== color) continue;
    const c = k % s.cols, r = Math.floor(k / s.cols);
    for (const e of [0, 1, 2, 3]) {
      if (p.o & bit(e)) continue;
      out.push({ c: c + DX[e], r: r + DY[e], side: opp(e), d: p.d + 1, color, branch: { k, side: e } });
    }
  }
  return out;
}

const targetGoal = (targets, reached, only) => (n) => {
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    if (reached.has(i) || (only != null && i !== only)) continue;
    if (t.c === n.c && t.r === n.r && (t.side < 0 || t.side === n.side) && (t.side < 0 ? fits(t.color, n.color) : t.color === n.color)) return i;
  }
  return null;
};

function planFor(s) {
  const L = s.level;
  let cells = null;
  if (L.route) {
    cells = new Map();
    const src = sourcesOf(s)[0];
    const crop = s.crops[0];
    const pts = [...L.route, [crop.c, crop.r]];
    let side = src.side;
    for (let i = 0; i < L.route.length; i++) {
      const [c, r] = pts[i], [nc, nr] = pts[i + 1];
      const out = [0, 1, 2, 3].find((d) => c + DX[d] === nc && r + DY[d] === nr);
      cells.set(r * s.cols + c, { o: bit(side) | bit(out), d: i, color: src.color });
      side = opp(out);
    }
  } else {
    const sources = sourcesOf(s);
    const targets = targetsOf(s);
    const base = new Map();
    if (s.mixer) base.set(s.mixer.r * s.cols + s.mixer.c, { o: 14, d: 0, color: 'purple', bolted: true });
    let best = null;
    const finish = (plan, reached) => {
      plan = new Map(plan);
      reached = new Set(reached);
      while (reached.size < targets.length) {
        const starts = [];
        for (const color of new Set(sources.map((x) => x.color))) starts.push(...branchStarts(s, plan, color));
        const found = route(s, starts, targetGoal(targets, reached), plan);
        if (!found || !commit(s, plan, found)) return;
        reached.add(found.goal);
      }
      if (!best || plan.size < best.size) best = plan;
    };
    const assign = (left, plan, reached) => {
      if (!left.length) return finish(plan, reached);
      for (let si = 0; si < left.length; si++) {
        const src = left[si];
        for (let ti = 0; ti < targets.length; ti++) {
          if (reached.has(ti)) continue;
          const found = route(s, [src], targetGoal(targets, reached, ti), plan);
          if (!found) continue;
          const next = new Map(plan);
          if (!commit(s, next, found)) continue;
          assign(left.filter((_, i) => i !== si), next, new Set([...reached, ti]));
        }
      }
    };
    assign(sources, base, new Set());
    cells = best;
  }
  if (!cells) return null;
  // spare squares to put unwanted pieces, far from the way first
  const dump = [];
  for (let k = 0; k < s.cells.length; k++) {
    const cell = s.cells[k];
    if (cells.has(k) || (cell && !(cell.t === 'pipe' && !cell.bolted))) continue;
    const c = k % s.cols, r = Math.floor(k / s.cols);
    let near = 99;
    for (const pk of cells.keys()) near = Math.min(near, Math.abs(pk % s.cols - c) + Math.abs(Math.floor(pk / s.cols) - r));
    dump.push({ k, near });
  }
  dump.sort((a, b) => b.near - a.near || a.k - b.k);
  return { cells, dump: dump.map((d) => d.k) };
}

const satisfied = (s, k, p) => {
  if (p.bolted) return true;
  const cell = s.cells[k];
  return !!cell && cell.t === 'pipe' && cell.o === p.o;
};

/** Squares of the robot's way still to lay, nearest the kettle first. */
export function needs(s) {
  if (!s.plan) return [];
  const out = [];
  for (const [k, p] of s.plan.cells) if (!satisfied(s, k, p)) out.push({ k, c: k % s.cols, r: Math.floor(k / s.cols), ...p });
  return out.sort((a, b) => a.d - b.d || a.k - b.k);
}

const scr = (s, c, r) => toScreen(s, c, r);

export function autoplay(s) {
  if (s.phase === 'done' || !s.plan || s.t < s.botAt || spinning(s)) return;
  const todo = needs(s);
  const did = s.mode === 'turn' ? botTurn(s, todo) : s.mode === 'ice' ? botIce(s, todo) : s.mode === 'rain' ? botRain(s, todo) : botQueue(s, todo);
  if (did) s.botAt = s.t + (did === 'quick' ? 0.08 : BOT_GAP);
  if (s.phase === 'ready' && !needs(s).length) pour(s);
}

function botTurn(s, todo) {
  for (const n of todo) {
    const cell = s.cells[n.k];
    if (!dryPipe(cell)) continue;
    const p = scr(s, n.c, n.r);
    return turn(s, p.x, p.y, ccw(cell.o) === n.o ? -1 : 1);
  }
  return false;
}

function botQueue(s, todo) {
  if (!todo.length) return false;
  const o = shapeToBoard(s, s.queue[0].o);
  const ok = (k) => !s.cells[k] || dryPipe(s.cells[k]);
  const fit = todo.find((n) => n.o === o && ok(n.k));
  let k = fit?.k;
  if (k == null) k = s.plan.dump.find((d) => !s.cells[d]);
  if (k == null) k = s.plan.dump.find((d) => dryPipe(s.cells[d]));
  if (k == null) return false;
  const p = scr(s, k % s.cols, Math.floor(k / s.cols));
  return place(s, p.x, p.y);
}

function zapWrong(s, todo) {
  for (const n of todo) if (dryPipe(s.cells[n.k])) return zap(s, n.c, n.r);
  return false;
}

function botIce(s, todo) {
  if (s.botZap) {
    const z = s.botZap;
    s.botZap = null;
    if (zap(s, z.c, z.r)) return true;
  }
  if (!todo.length) return false;
  if (zapWrong(s, todo)) return true;
  const o = s.queue[0].o;
  const launches = [];
  for (const dir of [0, 1, 2, 3]) {
    const lines = dir % 2 ? s.rows : s.cols;
    for (let line = 0; line < lines; line++) {
      const to = landingOf(s, dir, line);
      if (to) launches.push({ dir, line, k: to.r * s.cols + to.c, to });
    }
  }
  const want = new Map(todo.map((n) => [n.k, n]));
  let best = null;
  for (const l of launches) {
    const n = want.get(l.k);
    if (n && n.o === o && (!best || n.d < best.d)) best = { ...l, d: n.d };
  }
  if (best) return !!flick(s, best.dir, best.line);
  const dumpAt = launches.find((l) => !s.plan.cells.has(l.k)) ?? launches.find((l) => want.has(l.k));
  if (!dumpAt) return false;
  flick(s, dumpAt.dir, dumpAt.line);
  s.botZap = dumpAt.to;
  return true;
}

function botRain(s, todo) {
  if (s.botZap) {
    const z = s.botZap;
    const cell = cellAt(s, z.c, z.r);
    if (cell && cell.t === 'pipe') { s.botZap = null; return zap(s, z.c, z.r); }
    if (!s.fall) s.botZap = null;
    return false;
  }
  if (zapWrong(s, todo)) return true;
  const f = s.fall;
  if (!f) return false;
  if (!f.aim || landRow(s, f.aim.c) !== f.aim.r) {
    const fit = todo.find((n) => classOf(n.o) === classOf(f.o) && !s.cells[n.k] && landRow(s, n.c) === n.r);
    if (fit) f.aim = { c: fit.c, r: fit.r, o: fit.o };
    else {
      const byNear = [...Array(s.cols).keys()].sort((a, b) => Math.abs(a - f.c) - Math.abs(b - f.c));
      let col = byNear.find((c) => landRow(s, c) >= 0 && !s.plan.cells.has(landRow(s, c) * s.cols + c));
      col ??= byNear.find((c) => landRow(s, c) >= 0) ?? -1;
      if (col < 0) return false;
      f.aim = { c: col, r: landRow(s, col), dump: true };
    }
  }
  const a = f.aim;
  if (f.c !== a.c) return steer(s, Math.sign(a.c - f.c)) ? 'quick' : false;
  if (!a.dump && f.o !== a.o) return turnFall(s) ? 'quick' : false;
  drop(s);
  if (a.dump && a.r >= 0) s.botZap = { c: a.c, r: a.r };
  return true;
}
