// Jelly Jar: the rules (no DOM). A falling-capsule puzzle for the Grape
// Jelly Ooze: wobbly jelly blobs have oozed into the candy jar. Jelly beans
// drop in two at a time, each half its own flavour. Line up 4 or more of
// one flavour (beans and blobs, across or down) and they clear. Clear every
// blob to win. Loose bean halves fall; a clear that makes another is a
// combo.
//
// - No losing: if the beans pile up to the top, the jar gets a shake and
//   all the loose beans pour out (the blobs stay). Stars count spills:
//   none for 3, one for 2, more for 1.
// - Later levels: three and four flavours, bigger jars, faster beans; then
//   strange jars: rainbow beans (match any flavour), tough blobs (two
//   clears each), sprinkle bombs (clear all round them), wiggly blobs that
//   hop about, a skinny jar, an upside-down jar (drawn turned over: the
//   rules are the same) and the Jelly Party.
//
// The grid: cols wide, rows high, row 0 at the top (where beans come in).
// A cell is null or { c: flavour (0..3, or WILD), kind: 'blob' | 'bean',
// link: 'l' | 'r' | 'u' | 'd' | null (where its other half is),
// tough (blobs: clears still needed after this one), bomb (beans) }.

export const WILD = 9;
export const FLAVOURS = 4;
const SETTLE = 0.11;     // a loose bean falls one row this often
const CLEAR = 0.32;      // a clear shows this long

/**
 * cols, rows: the jar. blobs: how many. colours: flavours in play. speed:
 * seconds per row. wild / bomb: chance a bean half is a rainbow bean or a
 * sprinkle bomb. tough: blobs need this many extra clears. wiggle: blobs
 * hop every this many seconds. flip: drawn upside down.
 */
export const LEVELS = Object.freeze([
  { name: 'First Jar', cols: 6, rows: 12, blobs: 3, colours: 2, speed: 0.9, say: 'Make 4 in a row to clear the jelly!', blurb: 'Two flavours.' },
  { name: 'Three Flavours', cols: 6, rows: 12, blobs: 4, colours: 3, speed: 0.85, say: 'Now there are three flavours!', blurb: 'Three flavours.' },
  { name: 'Bigger Jar', cols: 8, rows: 14, blobs: 5, colours: 3, speed: 0.8, say: 'A bigger jar!', blurb: 'A bigger jar.' },
  { name: 'Busy Jar', cols: 8, rows: 14, blobs: 7, colours: 3, speed: 0.8, say: 'Lots of jelly blobs!', blurb: 'Seven blobs.' },
  { name: 'Faster Beans', cols: 8, rows: 14, blobs: 6, colours: 3, speed: 0.6, say: 'The beans fall faster!', blurb: 'Quicker beans.' },
  { name: 'Tall Jar', cols: 8, rows: 16, blobs: 8, colours: 3, speed: 0.7, say: 'A tall jar full of jelly!', blurb: 'Eight blobs.' },
  { name: 'Four Flavours', cols: 8, rows: 16, blobs: 6, colours: 4, speed: 0.75, say: 'Four flavours now!', blurb: 'Four flavours.' },
  { name: 'Big Party', cols: 8, rows: 16, blobs: 10, colours: 3, speed: 0.6, say: 'Ten blobs! You can do it!', blurb: 'Ten blobs.' },
  // ---- Strange jars ----
  { name: 'Rainbow Beans', cols: 8, rows: 16, blobs: 8, colours: 4, speed: 0.7, wild: 0.14, say: 'Rainbow beans match any flavour!', blurb: 'Beans that match all.' },
  { name: 'Tough Blobs', cols: 8, rows: 16, blobs: 5, colours: 3, speed: 0.75, tough: 1, say: 'Tough blobs need two clears!', blurb: 'Two clears each.' },
  { name: 'Sprinkle Bombs', cols: 8, rows: 16, blobs: 10, colours: 4, speed: 0.7, bomb: 0.1, say: 'Sprinkle bombs clear all round them!', blurb: 'Bombs go boom.' },
  { name: 'Wiggle Jar', cols: 8, rows: 16, blobs: 7, colours: 3, speed: 0.75, wiggle: 5, say: 'These blobs wiggle about!', blurb: 'Blobs that hop.' },
  { name: 'Skinny Jar', cols: 5, rows: 16, blobs: 5, colours: 3, speed: 0.75, say: 'A skinny jar!', blurb: 'A thin, tall jar.' },
  { name: 'Upside-Down Jar', cols: 8, rows: 16, blobs: 7, colours: 3, speed: 0.75, flip: true, say: 'The jar is upside down!', blurb: 'Beans float up.' },
  { name: 'Jelly Party', cols: 8, rows: 16, blobs: 9, colours: 4, speed: 0.65, wild: 0.08, bomb: 0.06, wiggle: 7, say: 'The great jelly party!', blurb: 'Everything at once!' },
]);

// ---- Helpers ---------------------------------------------------------------------------------------

function rand(s) {
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const inside = (g, x, y) => y >= 0 && y < g.length && x >= 0 && x < g[0].length;
const at = (g, x, y) => (inside(g, x, y) ? g[y][x] : undefined);
const copy = (g) => g.map((row) => row.map((c) => (c ? { ...c } : null)));
const STEP = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
const BACK = { l: 'r', r: 'l', u: 'd', d: 'u' };

/** The two cells of a piece: [x, y, which half ('a' | 'b')], by turn. */
export function pieceCells(p) {
  switch (p.rot & 3) {
    case 0: return [[p.x, p.y, 'a'], [p.x + 1, p.y, 'b']];
    case 1: return [[p.x, p.y + 1, 'a'], [p.x, p.y, 'b']];
    case 2: return [[p.x, p.y, 'b'], [p.x + 1, p.y, 'a']];
    default: return [[p.x, p.y + 1, 'b'], [p.x, p.y, 'a']];
  }
}
function fits(g, p) {
  return pieceCells(p).every(([x, y]) => inside(g, x, y) && !g[y][x]);
}

export const blobsLeft = (g) => g.reduce((n, row) => n + row.filter((c) => c?.kind === 'blob').length, 0);

// ---- A new round ------------------------------------------------------------------------------------

export function newRound(levelIndex = 0, seed = 1) {
  const index = clamp(levelIndex | 0, 0, LEVELS.length - 1);
  const level = LEVELS[index];
  const s = {
    index, level, cols: level.cols, rows: level.rows,
    seed: (seed * 7919 + index * 104729 + 3) | 0,
    phase: 'fall', t: 0, wait: 0, fallT: 0, wiggleT: 0,
    grid: [], piece: null, next: null,
    input: { down: false },
    spills: 0, cleared: 0, total: 0, combo: 0, best: 0, pieces: 0,
    stars: 0, events: [],
  };
  s.grid = Array.from({ length: s.rows }, () => Array(s.cols).fill(null));
  placeBlobs(s);
  s.total = blobsLeft(s.grid);
  s.next = makePiece(s);
  spawn(s);
  return s;
}

/** Blobs piled up from the bottom of the jar (no gaps under them), never three of a flavour in a line. */
function placeBlobs(s) {
  const top = Math.floor(s.rows * 0.42);
  const want = s.level.blobs;
  let n = 0;
  for (let tries = 0; n < want && tries < 4000; tries++) {
    const x = Math.floor(rand(s) * s.cols);
    let y = s.rows - 1;
    while (y >= top && s.grid[y][x]) y--;
    if (y < top) continue;
    const c = (n + Math.floor(rand(s) * 2)) % s.level.colours; // spread the flavours out
    const line = (dx, dy) => [1, 2].every((k) => at(s.grid, x + dx * k, y + dy * k)?.c === c)
      || (at(s.grid, x - dx, y - dy)?.c === c && at(s.grid, x + dx, y + dy)?.c === c);
    if (line(1, 0) || line(-1, 0) || line(0, 1)) continue;
    s.grid[y][x] = { c, kind: 'blob', link: null, tough: s.level.tough ?? 0 };
    n++;
  }
}

/** A kind helping hand: this often, a bean half takes the flavour of a blob still in the jar. */
const HELP = 0.4;

function half(s) {
  const r = rand(s);
  if (r < (s.level.wild ?? 0)) return { c: WILD };
  let c = Math.floor(rand(s) * s.level.colours);
  if (rand(s) < HELP) {
    const left = [];
    for (const row of s.grid) for (const cell of row) if (cell?.kind === 'blob') left.push(cell.c);
    if (left.length) c = left[Math.floor(rand(s) * left.length)];
  }
  if (rand(s) < (s.level.bomb ?? 0)) return { c, bomb: true };
  return { c };
}
function makePiece(s) {
  return { a: half(s), b: half(s) };
}

function spawn(s) {
  const p = { x: Math.floor(s.cols / 2) - 1, y: 0, rot: 0, a: s.next.a, b: s.next.b };
  s.next = makePiece(s);
  if (!fits(s.grid, p)) {
    // piled up to the top: shake the jar and pour the beans out
    spill(s);
  }
  s.piece = p;
  s.fallT = 0;
  s.pieces++;
  s.phase = 'fall';
}

function spill(s) {
  s.spills++;
  const gone = [];
  for (let y = 0; y < s.rows; y++) {
    for (let x = 0; x < s.cols; x++) {
      const c = s.grid[y][x];
      if (c?.kind !== 'bean') continue;
      gone.push({ x, y, c: c.c });
      unlinkPartner(s.grid, x, y);
      s.grid[y][x] = null;
    }
  }
  s.events.push({ type: 'spill', spills: s.spills, beans: gone });
}

export const progress = (s) => (s.total ? (s.total - blobsLeft(s.grid)) / s.total : 1);
export const starsFor = (spills) => (spills === 0 ? 3 : spills === 1 ? 2 : 1);

// ---- Moving the piece ---------------------------------------------------------------------------------

export function move(s, dx) {
  if (s.phase !== 'fall' || !s.piece) return false;
  const p = { ...s.piece, x: s.piece.x + dx };
  if (!fits(s.grid, p)) return false;
  s.piece = p;
  s.events.push({ type: 'move' });
  return true;
}

/** Turn the bean a quarter (with a little nudge left if it's against a wall or bean). */
export function rotate(s) {
  if (s.phase !== 'fall' || !s.piece) return false;
  for (const dx of [0, -1, 1]) {
    const p = { ...s.piece, rot: (s.piece.rot + 1) & 3, x: s.piece.x + dx };
    if (fits(s.grid, p)) {
      s.piece = p;
      s.events.push({ type: 'rotate' });
      return true;
    }
  }
  return false;
}

/** Drop straight down and land. */
export function drop(s) {
  if (s.phase !== 'fall' || !s.piece) return false;
  while (fits(s.grid, { ...s.piece, y: s.piece.y + 1 })) s.piece = { ...s.piece, y: s.piece.y + 1 };
  land(s);
  return true;
}

/** Where the piece would land (for the faint guide under it). */
export function ghost(s) {
  if (!s.piece) return null;
  let p = s.piece;
  while (fits(s.grid, { ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 };
  return p;
}

function land(s) {
  const p = s.piece;
  const cells = pieceCells(p);
  const [[ax, ay], [bx, by]] = cells[0][2] === 'a' ? cells : [cells[1], cells[0]];
  const dirAB = ax < bx ? 'r' : ax > bx ? 'l' : ay < by ? 'd' : 'u';
  s.grid[ay][ax] = { c: p.a.c, kind: 'bean', link: dirAB, bomb: !!p.a.bomb };
  s.grid[by][bx] = { c: p.b.c, kind: 'bean', link: BACK[dirAB], bomb: !!p.b.bomb };
  s.piece = null;
  s.combo = 0;
  s.events.push({ type: 'land', cells: cells.map(([x, y]) => ({ x, y })) });
  afterSettle(s);
}

// ---- Clearing and settling ------------------------------------------------------------------------------

/** Do two flavours go together (a rainbow bean goes with anything)? */
const goes = (run, c) => run === WILD || c === WILD || run === c;

/** Every cell that's part of a line of 4 or more. */
export function findLines(g) {
  const hit = new Set();
  const rows = g.length, cols = g[0].length;
  const scan = (len, cell) => {
    for (let i = 0; i < len; i++) {
      let run = null; // the line's flavour (rainbow beans fit any)
      let j = i;
      for (; j < len; j++) {
        const c = cell(j);
        if (!c) break;
        if (c.c === WILD) continue;
        if (run === null) run = c.c;
        else if (c.c !== run) break;
      }
      if (j - i >= 4) for (let k = i; k < j; k++) hit.add(cell.key(k));
    }
  };
  for (let y = 0; y < rows; y++) {
    const f = (x) => g[y][x];
    f.key = (x) => `${x},${y}`;
    scan(cols, f);
  }
  for (let x = 0; x < cols; x++) {
    const f = (y) => g[y][x];
    f.key = (y) => `${x},${y}`;
    scan(rows, f);
  }
  return [...hit].map((k) => k.split(',').map(Number));
}

function unlinkPartner(g, x, y) {
  const c = g[y][x];
  if (!c?.link) return;
  const [dx, dy] = STEP[c.link];
  const o = at(g, x + dx, y + dy);
  if (o) o.link = null;
}

/**
 * Clear the lines in g (sprinkle bombs take the cells round them too).
 * Returns what went: { cells: [{x, y, c, kind}], blobs, bombs }.
 */
export function clearLines(g, lines) {
  const hits = new Map(lines.map(([x, y]) => [`${x},${y}`, [x, y]]));
  let bombs = 0;
  for (const [x, y] of lines) {
    if (!g[y][x]?.bomb) continue;
    bombs++;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(g, x + dx, y + dy)) hits.set(`${x + dx},${y + dy}`, [x + dx, y + dy]);
  }
  const cells = [];
  let blobs = 0;
  for (const [x, y] of hits.values()) {
    const c = g[y][x];
    if (!c) continue;
    if (c.kind === 'blob' && c.tough > 0) { c.tough--; cells.push({ x, y, c: c.c, kind: 'tough' }); continue; }
    if (c.kind === 'blob') blobs++;
    cells.push({ x, y, c: c.c, kind: c.kind });
    unlinkPartner(g, x, y);
    g[y][x] = null;
  }
  return { cells, blobs, bombs };
}

/** Let every loose bean fall one row. Returns true if any moved. */
export function settleStep(g) {
  let moved = false;
  const rows = g.length, cols = g[0].length;
  for (let y = rows - 2; y >= 0; y--) {
    for (let x = 0; x < cols; x++) {
      const c = g[y][x];
      if (c?.kind !== 'bean' || c.moved) continue;
      if (c.link === 'r' || c.link === 'l') {
        const ox = x + (c.link === 'r' ? 1 : -1);
        const o = g[y][ox];
        if (!g[y + 1][x] && !g[y + 1][ox]) {
          g[y + 1][x] = c; g[y + 1][ox] = o; g[y][x] = null; g[y][ox] = null;
          c.moved = o.moved = true;
          moved = true;
        }
      } else if (c.link === 'u') {
        // the bottom half of an upright pair carries the top half with it
        if (!g[y + 1][x]) {
          const o = g[y - 1][x];
          g[y + 1][x] = c; g[y][x] = o; g[y - 1][x] = null;
          c.moved = o.moved = true;
          moved = true;
        }
      } else if (c.link === 'd') {
        continue; // moved by its bottom half
      } else if (!g[y + 1][x]) {
        g[y + 1][x] = c; g[y][x] = null;
        c.moved = true;
        moved = true;
      }
    }
  }
  for (const row of g) for (const c of row) if (c) delete c.moved;
  return moved;
}

/** After a landing or a fall: clear lines, or let beans fall, or bring the next piece. */
function afterSettle(s) {
  const lines = findLines(s.grid);
  if (lines.length) {
    const got = clearLines(s.grid, lines);
    s.combo++;
    s.best = Math.max(s.best, s.combo);
    s.cleared += got.blobs;
    s.events.push({ type: 'clear', cells: got.cells, blobs: got.blobs, bombs: got.bombs, combo: s.combo });
    if (!blobsLeft(s.grid)) return finish(s);
    s.phase = 'clear';
    s.wait = CLEAR;
    return;
  }
  if (settleStep(s.grid)) {
    s.phase = 'settle';
    s.wait = SETTLE;
    return;
  }
  spawn(s);
}

// ---- The clock ------------------------------------------------------------------------------------------

export function step(s, dt) {
  dt = clamp(dt || 0, 0, 0.05);
  s.t += dt;
  if (s.phase === 'done') return;
  if (s.phase === 'clear' || s.phase === 'settle') {
    s.wait -= dt;
    if (s.wait > 0) return;
    if (s.phase === 'clear') {
      // after a clear, let things fall (or bring the next piece)
      if (settleStep(s.grid)) { s.phase = 'settle'; s.wait = SETTLE; } else afterSettle(s);
    } else if (settleStep(s.grid)) s.wait = SETTLE;
    else afterSettle(s);
    return;
  }
  // falling
  const every = s.input.down ? Math.min(0.05, s.level.speed) : s.level.speed;
  s.fallT += dt;
  if (s.fallT >= every) {
    s.fallT = 0;
    const p = { ...s.piece, y: s.piece.y + 1 };
    if (fits(s.grid, p)) s.piece = p;
    else land(s);
  }
  if (s.level.wiggle && s.phase === 'fall') {
    s.wiggleT += dt;
    if (s.wiggleT >= s.level.wiggle) { s.wiggleT = 0; wiggle(s); }
  }
}

/** Wiggly blobs each hop to an empty spot beside them (never up near the top). */
function wiggle(s) {
  const g = s.grid, hops = [];
  const low = Math.floor(s.rows * 0.35);
  const busy = new Set(s.piece ? pieceCells(s.piece).map(([x, y]) => `${x},${y}`) : []);
  for (let y = 0; y < s.rows; y++) {
    for (let x = 0; x < s.cols; x++) {
      const c = g[y][x];
      if (c?.kind !== 'blob' || c.hopped) continue;
      const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => inside(g, x + dx, y + dy) && !g[y + dy][x + dx] && y + dy >= low && !busy.has(`${x + dx},${y + dy}`));
      if (!ways.length || rand(s) < 0.4) continue;
      const [dx, dy] = ways[Math.floor(rand(s) * ways.length)];
      g[y + dy][x + dx] = c; g[y][x] = null;
      c.hopped = true;
      hops.push({ from: { x, y }, to: { x: x + dx, y: y + dy } });
    }
  }
  for (const row of g) for (const c of row) if (c) delete c.hopped;
  if (hops.length) s.events.push({ type: 'wiggle', hops });
  // (a hop that makes a line clears when the next bean lands)
}

function finish(s) {
  s.phase = 'done';
  s.piece = null;
  s.stars = starsFor(s.spills);
  s.events.push({ type: 'done', won: true, stars: s.stars, spills: s.spills, pieces: s.pieces, best: s.best });
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

// ---- A robot player (tests and ?demo) ---------------------------------------------------------------

/** Clear and settle a grid all the way (for the robot to look ahead). */
function resolveAll(g) {
  let blobs = 0, beans = 0, toughs = 0;
  for (let guard = 0; guard < 40; guard++) {
    const lines = findLines(g);
    if (lines.length) {
      const got = clearLines(g, lines);
      blobs += got.blobs;
      for (const c of got.cells) { if (c.kind === 'bean') beans++; if (c.kind === 'tough') toughs++; }
    }
    let fell = false;
    while (settleStep(g)) fell = true;
    if (!lines.length && !fell) break;
  }
  return { blobs, beans, toughs };
}

/** Put a piece into a copy of g where it lands; null if it can't go there. */
function placed(g, p) {
  if (!fits(g, p)) return null;
  const h = copy(g);
  while (fits(h, { ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 };
  const cells = pieceCells(p);
  for (const [x, y, k] of cells) h[y][x] = { c: p[k].c, kind: 'bean', link: null, bomb: !!p[k].bomb };
  const [[x1, y1], [x2, y2]] = cells;
  const d = x1 < x2 ? 'r' : x1 > x2 ? 'l' : y1 < y2 ? 'd' : 'u';
  h[y1][x1].link = d; h[y2][x2].link = BACK[d];
  return h;
}

/** How many of a flavour run through (x, y), across or down (the longer). */
function runThrough(g, x, y, c) {
  let best = 1;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    let n = 1;
    for (const sgn of [1, -1]) for (let k = 1; k < 4; k++) {
      const o = at(g, x + dx * k * sgn, y + dy * k * sgn);
      if (!o || !goes(c, o.c)) break;
      n++;
    }
    // room to finish the line: count the empty cells it could grow into
    let room = n;
    for (const sgn of [1, -1]) for (let k = 1; k < 4; k++) {
      const o = at(g, x + dx * k * sgn, y + dy * k * sgn);
      if (o === undefined || (o && !goes(c, o.c))) break;
      room++;
    }
    if (room >= 4) best = Math.max(best, n);
  }
  return best;
}

/** How good a jar looks: blobs close to a line, beans in lines, low and open at the top. */
function judge(g) {
  let sc = 0;
  const rows = g.length, cols = g[0].length;
  let top = rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = g[y][x];
      if (!c) continue;
      if (top === rows) top = y;
      const n = runThrough(g, x, y, c.c);
      if (c.kind === 'blob') {
        sc -= 60 + (c.tough ?? 0) * 40 - [0, 0, 18, 42][n];
        // other flavours piled on top bury it
        let buried = 0;
        for (let k = y - 1; k >= 0 && g[k][x]; k--) if (!goes(c.c, g[k][x].c)) buried++;
        sc -= Math.min(6, buried) * 12;
      } else sc += [0, 0, 2, 6][n] - 3;
    }
  }
  sc -= Math.max(0, 7 - top) ** 2 * 6;
  // holes: empty cells with something over them can't be filled (worse next to a blob)
  for (let x = 0; x < cols; x++) {
    let roof = false;
    for (let y = 0; y < rows; y++) {
      if (g[y][x]) { roof = true; continue; }
      if (!roof) continue;
      const nearBlob = [[0, 1], [1, 0], [-1, 0]].some(([dx, dy]) => at(g, x + dx, y + dy)?.kind === 'blob');
      sc -= nearBlob ? 40 : 18;
    }
  }
  const mid = Math.floor(cols / 2) - 1;
  for (let y = 0; y < 3; y++) if (g[y][mid] || g[y][mid + 1]) sc -= 200;
  return sc;
}

/** Every spot (turn and column) a piece could be steered to from where it is. */
function spots(g, piece) {
  const out = [];
  for (let rot = 0; rot < 4; rot++) {
    for (let x = 0; x < g[0].length; x++) {
      const p = { ...piece, rot, x };
      if (fits(g, p) && reachable(g, piece, rot, x)) out.push(p);
    }
  }
  return out;
}

function lookAt(g, p) {
  const h = placed(g, p);
  if (!h) return null;
  const got = resolveAll(h);
  return { g: h, sc: judge(h) + got.blobs * 30 + got.toughs * 20 };
}

/** Can the piece get from where it is to x (turned to rot), along the top? */
function reachable(g, piece, rot, x) {
  let p = { ...piece };
  for (let i = 0; i < ((rot - p.rot) & 3); i++) {
    let ok = false;
    for (const dx of [0, -1, 1]) {
      const q = { ...p, rot: (p.rot + 1) & 3, x: p.x + dx };
      if (fits(g, q)) { p = q; ok = true; break; }
    }
    if (!ok) return false;
  }
  while (p.x !== x) {
    const q = { ...p, x: p.x + Math.sign(x - p.x) };
    if (!fits(g, q)) return false;
    p = q;
  }
  return true;
}

/** Pick the best spot for this bean, steer it there and drop it. */
export function autoplay(s) {
  if (s.phase !== 'fall' || !s.piece) return;
  // look one bean ahead: this one, then the next one, at their best
  // look one bean ahead: the best few spots for this one, each with the next one at its best
  const nextAt = { x: Math.floor(s.cols / 2) - 1, y: 0, rot: 0, a: s.next.a, b: s.next.b };
  const firsts = spots(s.grid, s.piece).map((p) => ({ p, r: lookAt(s.grid, p) })).filter((o) => o.r).sort((m, n) => n.r.sc - m.r.sc).slice(0, 6);
  let best = null, bestScore = -Infinity;
  for (const { p, r: one } of firsts) {
    let two = -Infinity;
    if (blobsLeft(one.g) === 0) two = 1e6;
    else for (const q of spots(one.g, nextAt)) { const r = lookAt(one.g, q); if (r && r.sc > two) two = r.sc; }
    const sc = two === -Infinity ? one.sc - 300 : Math.max(one.sc, two);
    if (sc > bestScore) { bestScore = sc; best = p; }
  }
  if (!best) return drop(s);
  for (let i = 0; i < ((best.rot - s.piece.rot) & 3); i++) rotate(s);
  for (let i = 0; i < 20 && s.piece.x !== best.x; i++) if (!move(s, Math.sign(best.x - s.piece.x))) break;
  drop(s);
}
