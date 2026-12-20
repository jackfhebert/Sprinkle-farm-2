// Lolly Match: the rules (no DOM). A match-three game for the Lollipop
// Lightning Storm: the storm has scattered lollipops all over the sky. Swap
// two lollies side by side to make a row of three or more the same, and
// they pop. Lollies fall into the gaps (whichever way the level's gravity
// pulls) and new ones drop in.
//
// - A row of 4 makes a lightning lolly: when it pops, it zaps its whole
//   row (or column, for an up-and-down row).
// - A row of 5 makes a rainbow swirl: swap it with any lolly and every
//   lolly of that colour pops.
// - Goals: pop so many lollies of a colour, clear the sleepy storm clouds
//   (pop a lolly on a cloud's square; some clouds need two), and bring the
//   golden sun drops down to the bottom (they can't be matched; pop what's
//   under them, or right next to them, which shakes them down a square).
// - No losing: there's no move limit. Fewer moves, more stars. A swap that
//   makes no match just swaps back and costs nothing. If no swap would make
//   a match, the board shuffles itself.
//
// The board is in cell units: column c, row r (row 0 at the top). Each
// tile keeps a float position (x, y) that slides toward its cell, so the
// drawing only has to draw tiles where they are.

export const KINDS = 6;          // lolly colours (a level uses the first few)
export const SLIDE = 10;         // cells per second a tile slides
export const POP_TIME = 0.24;    // seconds a popped lolly takes to vanish
export const DROP = 'drop';      // a golden sun drop

const DIRS = {
  down: { dx: 0, dy: 1 },
  up: { dx: 0, dy: -1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};
const TURN_ORDER = ['down', 'left', 'up', 'right'];

// Boards: '.' no square, 'o' a square, 'c' a square under a cloud, 'C' a
// square under a big cloud (two pops).
const full = (w, h, rows = {}) => Array.from({ length: h }, (_, r) => rows[r] ?? 'o'.repeat(w));
const BOARDS = {
  heart: [
    '.oo.oo.',
    'ocoooco',
    'occccco',
    'occccco',
    '.ocooo.',
    '..ooo..',
    '...o...',
  ],
  ring: [
    '.oooooo.',
    'oocooooo',
    'oo....co',
    'oc....oo',
    'oo....oo',
    'oo....co',
    'oocoocoo',
    '.oooooo.',
  ],
  diamond: [
    '...oo...',
    '..occo..',
    '.occcco.',
    'occCCcco',
    'occCCcco',
    '.occcco.',
    '..occo..',
    '...oo...',
  ],
  twins: [
    'ooo.ooo',
    'ooo.ooo',
    'ocooooc',
    'ocooooc',
    'ooo.ooo',
    'ooo.ooo',
    'ooo.ooo',
  ],
  star: [
    '...oo...',
    '...cc...',
    'oooccooo',
    'occCCcco',
    '.ocCCco.',
    '.oocooo.',
    'ooo..ooo',
    'oo....oo',
  ],
};

/**
 * The levels. kinds: how many colours. board: rows (see above). gravity:
 * down / up / left / right / turns (turns a quarter after every move).
 * goal: { collect: [[kind, n], ...], clouds: true, drops: n }. par: moves
 * for 3 stars (half as many again for 2). rain: chance a new lolly comes
 * in already special. say: the first tip. blurb: the level list's line.
 */
export const LEVELS = Object.freeze([
  { name: 'Sunny Start', kinds: 4, board: full(6, 6), gravity: 'down', goal: { collect: [[0, 12]] }, par: 8, say: 'Swap two lollies to make a row of 3!', blurb: 'Pop 12 red lollies.' },
  { name: 'Two Colours', kinds: 5, board: full(6, 6), gravity: 'down', goal: { collect: [[1, 12], [2, 12]] }, par: 14, say: 'Pop yellow and green!', blurb: 'Yellow and green.' },
  { name: 'Lightning Lolly', kinds: 5, board: full(7, 7), gravity: 'down', goal: { collect: [[3, 24]] }, par: 14, say: 'Match 4 for a lightning lolly!', blurb: 'Match 4 to make lightning.' },
  { name: 'Sleepy Clouds', kinds: 5, board: full(7, 7, { 2: 'occccco', 3: 'occccco', 4: 'occccco' }), gravity: 'down', goal: { clouds: true }, par: 12, say: 'Pop lollies on the clouds!', blurb: 'Wake up the clouds.' },
  { name: 'Sun Drops', kinds: 5, board: full(7, 7), gravity: 'down', goal: { drops: 2 }, par: 16, say: 'Bring the sun drops to the bottom!', blurb: 'Bring the sun drops down.' },
  { name: 'Rainbow Swirl', kinds: 5, board: full(7, 7), gravity: 'down', goal: { collect: [[0, 20], [4, 20]] }, par: 18, say: 'Match 5 for a rainbow swirl!', blurb: 'Match 5 for a rainbow.' },
  { name: 'Big Sky', kinds: 6, board: full(8, 8), gravity: 'down', goal: { collect: [[1, 20], [3, 20], [5, 20]] }, par: 26, say: 'Six colours on a big board!', blurb: 'A big board, six colours.' },
  { name: 'Grumpy Clouds', kinds: 5, board: full(7, 7, { 1: 'ooCCCoo', 2: 'occccco', 4: 'occccco', 5: 'ooCCCoo' }), gravity: 'down', goal: { clouds: true }, par: 16, say: 'Big clouds need two pops!', blurb: 'Big clouds need two pops.' },
  { name: 'Heart Board', kinds: 5, board: BOARDS.heart, gravity: 'down', goal: { clouds: true }, par: 14, say: 'A heart full of clouds!', blurb: 'A heart-shaped board.' },
  { name: 'The Big Storm', kinds: 6, board: full(8, 8, { 3: 'occcccco', 4: 'occcccco' }), gravity: 'down', goal: { clouds: true, drops: 2, collect: [[2, 15]] }, par: 26, say: 'Clouds, drops and green!', blurb: 'The whole storm!' },
  // ---- Strange skies ----
  { name: 'Floaty Lollies', kinds: 5, board: full(7, 7), gravity: 'up', goal: { collect: [[4, 24]], drops: 2 }, par: 20, say: 'Everything floats up!', blurb: 'Lollies float up!' },
  { name: 'Sideways Wind', kinds: 5, board: full(7, 7), gravity: 'left', goal: { collect: [[1, 24]], drops: 2 }, par: 18, say: 'The wind blows lollies left!', blurb: 'The wind blows sideways.' },
  { name: 'Ring Around', kinds: 5, board: BOARDS.ring, gravity: 'down', goal: { clouds: true }, par: 32, say: 'A hole in the middle!', blurb: 'A ring-shaped board.' },
  { name: 'Topsy Turvy', kinds: 5, board: full(7, 7), gravity: 'turns', goal: { collect: [[0, 24], [2, 24]] }, par: 20, say: 'Gravity turns after every move!', blurb: 'Gravity turns every move.' },
  { name: 'Diamond Sky', kinds: 5, board: BOARDS.diamond, gravity: 'down', goal: { clouds: true }, par: 20, say: 'Big clouds in the middle!', blurb: 'A diamond of clouds.' },
  { name: 'Rainbow Rain', kinds: 6, board: full(8, 8), gravity: 'down', rain: 0.06, goal: { collect: [[0, 30], [3, 30], [5, 30]] }, par: 24, say: 'Special lollies rain down!', blurb: 'Special lollies rain down.' },
  { name: 'Only Three', kinds: 3, board: full(7, 7), gravity: 'down', goal: { collect: [[0, 90], [1, 90], [2, 90]] }, par: 12, say: 'Only three colours. Whee!', blurb: 'Just three colours!' },
  { name: 'Twin Skies', kinds: 5, board: BOARDS.twins, gravity: 'down', goal: { clouds: true, drops: 2 }, par: 24, say: 'Two boards side by side!', blurb: 'Two little boards.' },
  { name: 'Spinning Storm', kinds: 5, board: full(7, 7, { 3: 'occccco' }), gravity: 'turns', goal: { clouds: true, drops: 2 }, par: 16, say: 'Gravity turns, drops go any way!', blurb: 'Drops fall every way.' },
  { name: 'The Rainbow Storm', kinds: 6, board: BOARDS.star, gravity: 'down', rain: 0.03, goal: { clouds: true, drops: 2, collect: [[1, 20]] }, par: 28, say: 'The biggest storm of all!', blurb: 'Clouds, drops and stars!' },
]);

// ---- Little helpers --------------------------------------------------------------------------------------

function rand(s) {
  // mulberry32, so a round plays the same for the same seed
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, n) => Math.floor(rand(s) * n);
export const playable = (s, r, c) => r >= 0 && c >= 0 && r < s.rows && c < s.cols && s.mask[r][c];
const at = (s, r, c) => (playable(s, r, c) ? s.cells[r][c] : null);
/** The colour a match looks at: lollies (special or not) match by colour; swirls and drops don't. */
const colourOf = (t) => (t && t.kind !== DROP && t.special !== 'rainbow' ? t.kind : -1);

let nextId = 1;
function tile(s, kind, r, c, special = null) {
  return { id: nextId++, kind, special, x: c, y: r };
}

// ---- A new round -------------------------------------------------------------------------------------------

export function newRound(levelIndex = 0, seed = 1) {
  const index = Math.max(0, Math.min(LEVELS.length - 1, levelIndex | 0));
  const level = LEVELS[index];
  const rows = level.board.length, cols = Math.max(...level.board.map((r) => r.length));
  const mask = [], clouds = [];
  for (let r = 0; r < rows; r++) {
    mask.push([]); clouds.push([]);
    for (let c = 0; c < cols; c++) {
      const ch = level.board[r][c] ?? '.';
      mask[r].push(ch !== '.');
      clouds[r].push(ch === 'c' ? 1 : ch === 'C' ? 2 : 0);
    }
  }
  const s = {
    index, level, rows, cols, mask, clouds,
    cells: Array.from({ length: rows }, () => Array(cols).fill(null)),
    seed: (seed * 9301 + index * 49297 + 7) | 0,
    gravity: level.gravity === 'turns' ? 'down' : level.gravity,
    phase: 'idle', t: 0, wait: 0,
    moves: 0, combo: 0, pending: null, cascades: 0,
    collected: Array(KINDS).fill(0),
    drops: 0, dropsMade: 0,
    cloudsLeft: clouds.flat().reduce((a, b) => a + b, 0),
    cloudsAll: 0,
    events: [],
    stars: 0,
  };
  s.cloudsAll = s.cloudsLeft;
  fillBoard(s);
  return s;
}

function fillBoard(s) {
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    if (s.mask[r][c]) s.cells[r][c] = tile(s, pick(s, s.level.kinds), r, c);
  }
  calm(s);
  // the first sun drop starts at the far edge
  if (s.level.goal.drops) placeDrop(s);
  if (!hasMove(s)) shuffle(s, true);
}

/** Re-roll lollies until no rows of three are sitting there already. */
function calm(s) {
  for (let tries = 0; tries < 400; tries++) {
    const runs = findRuns(s);
    if (!runs.length) return;
    for (const run of runs) {
      const { r, c } = run.cells[Math.floor(run.cells.length / 2)];
      const t = s.cells[r][c];
      if (t && !t.special) t.kind = pick(s, s.level.kinds);
    }
  }
}

/** Put a sun drop at the far end of a line (away from gravity), on a plain lolly. */
function placeDrop(s) {
  const lines = linesFor(s);
  const order = lines.map((_, i) => i).sort(() => rand(s) - 0.5);
  for (const i of order) {
    const line = lines[i];
    if (line.length < 3) continue;
    const { r, c } = line[line.length - 1];
    const t = s.cells[r][c];
    if (t && t.kind !== DROP && !t.special) {
      t.kind = DROP;
      s.dropsMade++;
      return true;
    }
  }
  return false;
}

// ---- Finding matches ------------------------------------------------------------------------------------

/** Every run of 3+ the same colour: { cells: [{r, c}], dir: 'h' | 'v' }. kindAt lets the robot try swaps. */
export function findRuns(s, kindAt = (r, c) => colourOf(at(s, r, c))) {
  const runs = [];
  for (const dir of ['h', 'v']) {
    const outer = dir === 'h' ? s.rows : s.cols, inner = dir === 'h' ? s.cols : s.rows;
    for (let o = 0; o < outer; o++) {
      let start = 0;
      for (let i = 1; i <= inner; i++) {
        const k0 = dir === 'h' ? kindAt(o, start) : kindAt(start, o);
        const k1 = i < inner ? (dir === 'h' ? kindAt(o, i) : kindAt(i, o)) : -2;
        if (k1 === k0 && k0 >= 0) continue;
        if (k0 >= 0 && i - start >= 3) {
          const cells = [];
          for (let j = start; j < i; j++) cells.push(dir === 'h' ? { r: o, c: j } : { r: j, c: o });
          runs.push({ cells, dir, kind: k0 });
        }
        start = i;
      }
    }
  }
  return runs;
}

const adjacent = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;

/** Would swapping these two make a match (or set off a rainbow swirl)? */
export function swapWorks(s, a, b) {
  const ta = at(s, a.r, a.c), tb = at(s, b.r, b.c);
  if (!ta || !tb || !adjacent(a, b)) return false;
  if (ta.special === 'rainbow' || tb.special === 'rainbow') return (ta.kind !== DROP && tb.kind !== DROP) || (ta.special === 'rainbow' && tb.special === 'rainbow');
  const kindAt = (r, c) => {
    if (r === a.r && c === a.c) return colourOf(tb);
    if (r === b.r && c === b.c) return colourOf(ta);
    return colourOf(at(s, r, c));
  };
  return findRuns(s, kindAt).some((run) => run.cells.some((p) => (p.r === a.r && p.c === a.c) || (p.r === b.r && p.c === b.c)));
}

/** Every swap that works. */
export function goodSwaps(s) {
  const out = [];
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const a = { r, c }, b = { r: r + dr, c: c + dc };
      if (swapWorks(s, a, b)) out.push([a, b]);
    }
  }
  return out;
}
export const hasMove = (s) => goodSwaps(s).length > 0;

/** Mix the plain lollies up until there's a move and nothing matches by itself. */
function shuffle(s, quiet = false) {
  const spots = [];
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    const t = at(s, r, c);
    if (t && t.kind !== DROP && !t.special) spots.push(t);
  }
  for (let tries = 0; tries < 60; tries++) {
    const kinds = spots.map((t) => t.kind);
    for (let i = kinds.length - 1; i > 0; i--) { const j = pick(s, i + 1); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    if (tries > 30) for (let i = 0; i < kinds.length; i++) kinds[i] = pick(s, s.level.kinds);
    spots.forEach((t, i) => { t.kind = kinds[i]; });
    calm(s);
    if (hasMove(s)) break;
  }
  if (!quiet) s.events.push({ type: 'shuffle' });
}

// ---- Gravity ------------------------------------------------------------------------------------------------

/** The lines tiles fall along: each a list of cells from the gravity side to the far side. */
function linesFor(s, g = s.gravity) {
  const lines = [];
  if (g === 'down' || g === 'up') {
    for (let c = 0; c < s.cols; c++) {
      const line = [];
      for (let r = 0; r < s.rows; r++) if (s.mask[r][c]) line.push({ r, c });
      if (g === 'down') line.reverse();
      if (line.length) lines.push(line);
    }
  } else {
    for (let r = 0; r < s.rows; r++) {
      const line = [];
      for (let c = 0; c < s.cols; c++) if (s.mask[r][c]) line.push({ r, c });
      if (g === 'right') line.reverse();
      if (line.length) lines.push(line);
    }
  }
  return lines;
}

/** Slide every tile toward gravity, and bring new lollies in from the far side. */
function fall(s) {
  const d = DIRS[s.gravity];
  for (const line of linesFor(s)) {
    const tiles = line.map(({ r, c }) => s.cells[r][c]).filter(Boolean);
    const far = line[line.length - 1];
    let fresh = 0;
    line.forEach(({ r, c }, i) => {
      let t = tiles[i];
      if (!t) {
        fresh++;
        t = newLolly(s, r, c);
        // start just past the far end, stacked up
        t.x = far.c - d.dx * fresh;
        t.y = far.r - d.dy * fresh;
      }
      s.cells[r][c] = t;
    });
  }
}

/** A sun drop that had a lolly pop right beside it slips one square toward the edge. */
function slipDrops(s) {
  for (const line of linesFor(s)) {
    for (let i = 1; i < line.length; i++) {
      const t = s.cells[line[i].r][line[i].c];
      if (!t || t.kind !== DROP || !t.nudge) continue;
      t.nudge = false;
      const below = line[i - 1], u = s.cells[below.r][below.c];
      if (!u || u.kind === DROP) continue;
      s.cells[below.r][below.c] = t;
      s.cells[line[i].r][line[i].c] = u;
    }
  }
  for (const row of s.cells) for (const t of row) if (t) t.nudge = false;
}

function newLolly(s, r, c) {
  const g = s.level.goal;
  const onBoard = countDrops(s);
  if (g.drops && s.drops + onBoard < g.drops && onBoard === 0 && rand(s) < 0.5) {
    s.dropsMade++;
    return tile(s, DROP, r, c);
  }
  // After a long run of cascades, new lollies come in calm, so it always stops.
  let kind = pick(s, s.level.kinds);
  if (s.cascades > 12) {
    for (let k = 0; k < s.level.kinds; k++) {
      const try1 = (kind + k) % s.level.kinds;
      if (!wouldMatch(s, r, c, try1)) { kind = try1; break; }
    }
  }
  const special = s.level.rain && rand(s) < s.level.rain ? (rand(s) < 0.7 ? (rand(s) < 0.5 ? 'zapH' : 'zapV') : 'rainbow') : null;
  return tile(s, kind, r, c, special);
}

function wouldMatch(s, r, c, kind) {
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    let n = 1;
    for (const sg of [1, -1]) for (let i = 1; i < 3; i++) {
      if (colourOf(at(s, r + dr * i * sg, c + dc * i * sg)) === kind) n++; else break;
    }
    if (n >= 3) return true;
  }
  return false;
}

const countDrops = (s) => s.cells.flat().filter((t) => t && t.kind === DROP).length;

/** A sun drop sitting on the gravity edge is collected. Returns how many. */
function collectDrops(s) {
  let n = 0;
  for (const line of linesFor(s)) {
    const { r, c } = line[0];
    const t = s.cells[r][c];
    if (t && t.kind === DROP) {
      s.cells[r][c] = null;
      s.drops++;
      n++;
      s.events.push({ type: 'drop', r, c, left: Math.max(0, (s.level.goal.drops ?? 0) - s.drops) });
    }
  }
  return n;
}

// ---- Playing ---------------------------------------------------------------------------------------------------

/** Try to swap two side-by-side lollies. Returns true if the swap started. */
export function swap(s, a, b) {
  if (s.phase !== 'idle' || !adjacent(a, b)) return false;
  const ta = at(s, a.r, a.c), tb = at(s, b.r, b.c);
  if (!ta || !tb) return false;
  s.cells[a.r][a.c] = tb;
  s.cells[b.r][b.c] = ta;
  s.pending = { a, b };
  s.phase = 'swap';
  s.events.push({ type: 'swap', a, b });
  return true;
}

const settled = (s) => s.cells.every((row, r) => row.every((t, c) => !t || (t.x === c && t.y === r)));

export function step(s, dt) {
  dt = Math.max(0, dt || 0);
  if (s.phase === 'done') { s.t += dt; return; }
  s.t += dt;
  // slide tiles toward their squares
  const v = SLIDE * dt;
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    const t = s.cells[r][c];
    if (!t) continue;
    const dx = c - t.x, dy = r - t.y, d = Math.hypot(dx, dy);
    if (d <= v || d === 0) { t.x = c; t.y = r; } else { t.x += (dx / d) * v; t.y += (dy / d) * v; }
  }
  if (s.phase === 'pop') {
    s.wait -= dt;
    if (s.wait <= 0) {
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (s.cells[r][c]?.pop) s.cells[r][c] = null;
      fall(s);
      slipDrops(s);
      s.phase = 'fall';
    }
    return;
  }
  if (!settled(s)) return;
  if (s.phase === 'swap') {
    const { a, b } = s.pending;
    const ta = s.cells[a.r][a.c], tb = s.cells[b.r][b.c];
    // a rainbow swirl swapped with a lolly pops every lolly of that colour
    if (ta.special === 'rainbow' || tb.special === 'rainbow') {
      const other = ta.special === 'rainbow' ? tb : ta;
      const swirl = ta.special === 'rainbow' ? ta : tb;
      if (other.kind === DROP && other.special !== 'rainbow') return swapBack(s);
      s.moves++;
      s.combo = 0;
      s.cascades = 0;
      const set = new Map();
      const all = other.special === 'rainbow';
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
        const t = at(s, r, c);
        if (t && t.kind !== DROP && (all || t === swirl || colourOf(t) === other.kind)) set.set(`${r},${c}`, { r, c });
      }
      s.events.push({ type: 'rainbow', kind: all ? -1 : other.kind, r: s.cells[a.r][a.c] === swirl ? a.r : b.r, c: s.cells[a.r][a.c] === swirl ? a.c : b.c });
      popCells(s, set, new Map());
      return;
    }
    const runs = findRuns(s);
    if (!runs.length) return swapBack(s);
    s.moves++;
    s.combo = 0;
    s.cascades = 0;
    resolve(s, runs);
    return;
  }
  if (s.phase === 'back') { s.phase = 'idle'; s.pending = null; return; }
  if (s.phase === 'fall') {
    if (collectDrops(s)) { fall(s); return; }
    const runs = findRuns(s);
    if (runs.length) { s.cascades++; resolve(s, runs); return; }
    s.pending = null;
    if (won(s)) return finish(s);
    // Topsy Turvy: gravity turns a quarter after each move, then things slide.
    if (s.level.gravity === 'turns' && !s.turned) {
      s.turned = true;
      s.gravity = TURN_ORDER[(TURN_ORDER.indexOf(s.gravity) + 1) % 4];
      s.events.push({ type: 'gravity', dir: s.gravity });
      settleTo(s);
      s.phase = 'fall';
      return;
    }
    s.turned = false;
    if (!hasMove(s)) shuffle(s);
    s.phase = 'idle';
  }
}

function swapBack(s) {
  const { a, b } = s.pending;
  const t = s.cells[a.r][a.c];
  s.cells[a.r][a.c] = s.cells[b.r][b.c];
  s.cells[b.r][b.c] = t;
  s.phase = 'back';
  s.events.push({ type: 'nope', a, b });
}

/** Re-pack every line toward the new gravity (no new lollies: the board is full). */
function settleTo(s) {
  for (const line of linesFor(s)) {
    const tiles = line.map(({ r, c }) => s.cells[r][c]).filter(Boolean);
    line.forEach(({ r, c }, i) => { s.cells[r][c] = tiles[i] ?? null; });
  }
  if (s.cells.some((row, r) => row.some((t, c) => s.mask[r][c] && !t))) fall(s);
}

/** Pop the runs: make lightning and rainbow lollies from long ones. */
function resolve(s, runs) {
  const set = new Map();
  const made = new Map();
  const swapped = s.pending ? [s.pending.a, s.pending.b] : [];
  for (const run of runs) {
    for (const p of run.cells) set.set(`${p.r},${p.c}`, p);
    if (run.cells.length >= 4) {
      // the new special goes where you swapped, if that's in the run; else the middle
      const where = run.cells.find((p) => swapped.some((q) => q.r === p.r && q.c === p.c)) ?? run.cells[Math.floor(run.cells.length / 2)];
      const key = `${where.r},${where.c}`;
      const special = run.cells.length >= 5 ? 'rainbow' : run.dir === 'h' ? 'zapH' : 'zapV';
      if (!made.has(key) || special === 'rainbow') made.set(key, { ...where, special, kind: run.kind });
    }
  }
  popCells(s, set, made);
}

/** Pop a set of squares (and whatever lightning they set off). */
function popCells(s, set, made) {
  // Lightning lollies zap their row or column; those can set off more.
  const queue = [...set.values()];
  const zapped = new Set();
  while (queue.length) {
    const { r, c } = queue.pop();
    const t = at(s, r, c);
    const key = `${r},${c}`;
    if (!t || zapped.has(key) || (made.has(key) && !t.special)) continue;
    if (t.special === 'zapH' || t.special === 'zapV') {
      zapped.add(key);
      s.events.push({ type: 'zap', r, c, dir: t.special === 'zapH' ? 'h' : 'v' });
      const n = t.special === 'zapH' ? s.cols : s.rows;
      for (let i = 0; i < n; i++) {
        const p = t.special === 'zapH' ? { r, c: i } : { r: i, c };
        const pt = at(s, p.r, p.c);
        if (!pt || pt.kind === DROP) continue;
        const k = `${p.r},${p.c}`;
        if (!set.has(k)) { set.set(k, p); queue.push(p); }
      }
    }
  }
  const popped = [];
  for (const [key, { r, c }] of set) {
    const t = at(s, r, c);
    if (!t || t.kind === DROP) continue;
    if (s.clouds[r][c] > 0) {
      s.clouds[r][c]--;
      s.cloudsLeft--;
      s.events.push({ type: 'cloud', r, c, left: s.clouds[r][c] });
    }
    const m = made.get(key);
    if (m) {
      t.special = m.special;
      if (m.special !== 'rainbow') t.kind = m.kind;
      s.events.push({ type: 'made', r, c, special: m.special });
      continue;
    }
    if (t.kind >= 0 && t.kind < KINDS) s.collected[t.kind]++;
    t.pop = true;
    popped.push({ r, c, kind: t.kind, special: t.special });
  }
  // sun drops beside a pop get a shake
  for (const { r, c } of popped) {
    for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const n = at(s, r + dr, c + dc);
      if (n && n.kind === DROP) n.nudge = true;
    }
  }
  s.combo++;
  s.events.push({ type: 'pop', cells: popped, combo: s.combo });
  s.phase = 'pop';
  s.wait = POP_TIME;
}

// ---- Goals and stars -------------------------------------------------------------------------------------

/** Each part of the goal: { what, have, need }. */
export function goals(s) {
  const g = s.level.goal, out = [];
  for (const [kind, n] of g.collect ?? []) out.push({ what: 'collect', kind, have: Math.min(n, s.collected[kind]), need: n });
  if (g.clouds) out.push({ what: 'clouds', have: s.cloudsAll - s.cloudsLeft, need: s.cloudsAll });
  if (g.drops) out.push({ what: 'drops', have: Math.min(g.drops, s.drops), need: g.drops });
  return out;
}
export const won = (s) => goals(s).every((g) => g.have >= g.need);
/** How far along, 0..1. */
export const progress = (s) => {
  const gs = goals(s);
  return gs.reduce((a, g) => a + (g.need ? g.have / g.need : 1), 0) / Math.max(1, gs.length);
};
/** Stars if it ended now: 3 up to par moves, 2 up to half as many again, else 1. */
export const starsFor = (s, moves = s.moves) => (moves <= s.level.par ? 3 : moves <= Math.ceil(s.level.par * 1.5) ? 2 : 1);

function finish(s) {
  s.phase = 'done';
  s.t = 0;
  s.stars = starsFor(s);
  s.events.push({ type: 'done', won: true, stars: s.stars, moves: s.moves });
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

// ---- A robot player (tests and ?demo) ---------------------------------------------------------------------

/** Score a swap by what it would pop right away, leaning toward the goal. */
function rate(s, a, b) {
  const ta = at(s, a.r, a.c), tb = at(s, b.r, b.c);
  const g = s.level.goal;
  const wantKind = new Set((g.collect ?? []).filter(([k, n]) => s.collected[k] < n).map(([k]) => k));
  if (ta.special === 'rainbow' || tb.special === 'rainbow') {
    const other = ta.special === 'rainbow' ? tb : ta;
    return 30 + (wantKind.has(other.kind) ? 20 : 0);
  }
  const kindAt = (r, c) => {
    if (r === a.r && c === a.c) return colourOf(tb);
    if (r === b.r && c === b.c) return colourOf(ta);
    return colourOf(at(s, r, c));
  };
  const runs = findRuns(s, kindAt);
  const cells = new Map();
  let score = 0;
  for (const run of runs) {
    for (const p of run.cells) cells.set(`${p.r},${p.c}`, p);
    if (run.cells.length >= 5) score += 12; else if (run.cells.length === 4) score += 6;
  }
  // sun drops: pop what's between them and the edge
  const below = new Set(), beside = new Set();
  if (g.drops) {
    for (const line of linesFor(s)) {
      const i = line.findIndex(({ r, c }) => s.cells[r][c]?.kind === DROP);
      for (let j = 0; j < i; j++) below.add(`${line[j].r},${line[j].c}`);
      if (i >= 0) for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) beside.add(`${line[i].r + dr},${line[i].c + dc}`);
    }
  }
  for (const [key, { r, c }] of cells) {
    const sw = (r === a.r && c === a.c) ? tb : (r === b.r && c === b.c) ? ta : at(s, r, c);
    score += 1;
    if (wantKind.has(colourOf(sw))) score += 2;
    if (s.clouds[r][c] > 0) score += 3;
    if (below.has(key)) score += 8;
    if (beside.has(key)) score += 6;
    if (sw?.special === 'zapH' || sw?.special === 'zapV') score += 5;
  }
  // a little preference for low swaps, which shake more loose
  return score;
}

/** Make the best swap there is, if it's our turn. Returns the swap made, or null. */
export function autoplay(s) {
  if (s.phase !== 'idle') return null;
  let best = null, bestScore = -1;
  for (const [a, b] of goodSwaps(s)) {
    const sc = rate(s, a, b) + rand(s) * 0.5;
    if (sc > bestScore) { bestScore = sc; best = [a, b]; }
  }
  if (!best) return null;
  swap(s, best[0], best[1]);
  return best;
}
