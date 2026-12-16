// Sugar Blocks: the rules (no DOM). A falling-blocks game. The Sugarquake
// cracked the ground into rubble. Candy blocks fall in fours; slide and
// turn them so they fill whole rows. A full row mends and melts away.
// Mend enough rows to fix the quake. Some levels start with cracked rubble
// at the bottom, and later ones have aftershocks that push up a new row of
// rubble now and then.
//
// If the blocks pile up to the top, the ground shakes them all off and it
// costs one of 3 tries (the rows you've mended still count). Out of tries,
// try again (nothing is lost). Stars for tries left.
//
// The well is COLS x ROWS cells (row 0 at the top). The top HIDDEN rows
// are above the screen, where new blocks appear. Time in seconds.

export const COLS = 10, ROWS = 22, HIDDEN = 2;
export const LIVES = 3;
export const LOCK_SECS = 0.5;
const MAX_RESETS = 12;
export const SOFT_SPEED = 20; // rows a second while holding down
export const OUCH_SECS = 1.2;

/**
 * The levels. speed: rows a second the blocks fall. lines: rows to mend.
 * rubble: cracked rows at the start. shake: seconds between aftershocks.
 */
export const LEVELS = Object.freeze([
  { name: 'Little Shake', say: 'Fill a whole row to mend it!', speed: 1.0, lines: 6, rubble: 0 },
  { name: 'Crumbly Ground', say: 'Mend the cracked rows too.', speed: 1.2, lines: 8, rubble: 2 },
  { name: 'Steady Hands', say: 'Up arrow turns the blocks.', speed: 1.5, lines: 10, rubble: 3 },
  { name: 'Big Crack', say: 'A big crack! Fill the gaps.', speed: 1.6, lines: 12, rubble: 6 },
  { name: 'Aftershock', say: 'Rumble! Aftershocks push up rubble.', speed: 1.7, lines: 14, rubble: 2, shake: 20 },
  { name: 'Speedy Sweets', say: 'Faster blocks!', speed: 2.5, lines: 15, rubble: 0 },
  { name: 'Deep Cracks', say: 'Lots of rubble to mend.', speed: 2.0, lines: 16, rubble: 8 },
  { name: 'Rumble Rumble', say: 'More aftershocks!', speed: 2.2, lines: 18, rubble: 3, shake: 14 },
  { name: 'Zoom Blocks', say: 'Really fast now!', speed: 3.2, lines: 20, rubble: 2 },
  { name: 'The Big Quake', say: 'The big one! Mend it all!', speed: 3.0, lines: 25, rubble: 6, shake: 15 },
]);

/** The seven pieces, as cells in their box (y down), and a colour each. */
export const PIECES = Object.freeze({
  I: { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]], c: 0 },
  O: { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]], c: 1 },
  T: { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]], c: 2 },
  S: { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]], c: 3 },
  Z: { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]], c: 4 },
  J: { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]], c: 5 },
  L: { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]], c: 6 },
});
const KINDS = Object.keys(PIECES);

/** The cells of a piece kind turned r quarter-turns clockwise. */
export function shape(kind, r) {
  const p = PIECES[kind];
  let cells = p.cells;
  for (let i = 0; i < ((r % 4) + 4) % 4; i++) cells = cells.map(([x, y]) => [p.size - 1 - y, x]);
  return cells;
}

/** A seeded random, so a level deals the same blocks every time. */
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

export function newRound(index, seed = 1) {
  const level = LEVELS[index];
  const s = {
    index, level,
    grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    bag: [], next: [], piece: null, pieces: 0,
    lines: 0, lives: LIVES,
    acc: 0, lockT: 0, resets: 0, soft: false, shakeT: 0,
    phase: 'play', ouchT: 0, t: 0,
    rand: rng(6151 * (index + 1) + seed),
    events: [], result: null,
  };
  for (let i = 0; i < level.rubble; i++) pushRubble(s, false);
  for (let i = 0; i < 3; i++) s.next.push(deal(s));
  spawn(s);
  return s;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** The next piece from a shuffled bag of all seven (so no long waits for a long one). */
function deal(s) {
  if (!s.bag.length) {
    s.bag = [...KINDS];
    for (let i = s.bag.length - 1; i > 0; i--) { const j = Math.floor(s.rand() * (i + 1)); [s.bag[i], s.bag[j]] = [s.bag[j], s.bag[i]]; }
  }
  return s.bag.pop();
}

/** A row of cracked rubble with one gap, pushed in at the bottom. Returns false if it spilled over the top. */
function pushRubble(s, live = true) {
  const spilled = s.grid[0].some(Boolean);
  s.grid.shift();
  const gap = Math.floor(s.rand() * COLS);
  s.grid.push(Array.from({ length: COLS }, (_, x) => (x === gap ? null : { c: 7, rubble: true })));
  if (live && s.piece && !fits(s, s.piece.kind, s.piece.r, s.piece.x, s.piece.y)) s.piece.y--;
  return !spilled;
}

export const cellsOf = (kind, r, x, y) => shape(kind, r).map(([cx, cy]) => [x + cx, y + cy]);
export function fits(s, kind, r, x, y) {
  return cellsOf(kind, r, x, y).every(([cx, cy]) => cx >= 0 && cx < COLS && cy >= 0 && cy < ROWS && !s.grid[cy][cx]);
}

function spawn(s) {
  const kind = s.next.shift();
  s.next.push(deal(s));
  const x = Math.floor((COLS - PIECES[kind].size) / 2);
  s.piece = { kind, r: 0, x, y: 0, id: ++s.pieces };
  s.acc = 0;
  s.lockT = 0;
  s.resets = 0;
  if (!fits(s, kind, 0, x, 0)) topOut(s);
}

const resetLock = (s) => { if (s.resets < MAX_RESETS) { s.lockT = 0; s.resets++; } };

/** Slide left (-1) or right (1). */
export function move(s, dx) {
  const p = s.piece;
  if (s.phase !== 'play' || !p || !fits(s, p.kind, p.r, p.x + dx, p.y)) return false;
  p.x += dx;
  resetLock(s);
  return true;
}

/** Turn clockwise (dir 1) or back (-1), nudging off walls and other blocks if it has to. */
export function rotate(s, dir = 1) {
  const p = s.piece;
  if (s.phase !== 'play' || !p || p.kind === 'O') return false;
  const r = p.r + dir;
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]]) {
    if (fits(s, p.kind, r, p.x + dx, p.y + dy)) {
      p.r = ((r % 4) + 4) % 4;
      p.x += dx;
      p.y += dy;
      resetLock(s);
      s.events.push({ type: 'turn' });
      return true;
    }
  }
  return false;
}

/** Hold down to drop faster. */
export function setSoft(s, on) { s.soft = !!on; }

/** Where the piece would land (the see-through ghost). */
export function ghostY(s) {
  const p = s.piece;
  if (!p) return 0;
  let y = p.y;
  while (fits(s, p.kind, p.r, p.x, y + 1)) y++;
  return y;
}

/** Straight down, and it sticks. */
export function hardDrop(s) {
  if (s.phase !== 'play' || !s.piece) return false;
  const y = ghostY(s);
  s.events.push({ type: 'drop', rows: y - s.piece.y });
  s.piece.y = y;
  lock(s);
  return true;
}

export function step(s, dt) {
  if (s.phase === 'ouch') {
    s.ouchT -= dt;
    if (s.ouchT <= 0) { s.phase = 'play'; spawn(s); }
    return;
  }
  if (s.phase !== 'play') return;
  s.t += dt;
  if (s.level.shake) {
    s.shakeT += dt;
    if (s.shakeT >= s.level.shake) {
      s.shakeT = 0;
      s.events.push({ type: 'shake' });
      if (!pushRubble(s)) return topOut(s);
    }
  }
  const p = s.piece;
  if (!p) return;
  if (fits(s, p.kind, p.r, p.x, p.y + 1)) {
    s.acc += dt * (s.soft ? Math.max(SOFT_SPEED, s.level.speed) : s.level.speed);
    while (s.acc >= 1 && fits(s, p.kind, p.r, p.x, p.y + 1)) { s.acc -= 1; p.y++; s.lockT = 0; }
    if (!fits(s, p.kind, p.r, p.x, p.y + 1)) s.acc = 0;
  } else {
    s.lockT += dt * (s.soft ? 3 : 1);
    if (s.lockT >= LOCK_SECS) lock(s);
  }
}

function lock(s) {
  const p = s.piece;
  const cells = cellsOf(p.kind, p.r, p.x, p.y);
  for (const [x, y] of cells) s.grid[y][x] = { c: PIECES[p.kind].c };
  s.piece = null;
  s.events.push({ type: 'land', kind: p.kind });
  // Piled up into the hidden rows: the ground shakes it all off.
  if (cells.every(([, y]) => y < HIDDEN)) return topOut(s);
  const full = [];
  s.grid.forEach((row, y) => { if (row.every(Boolean)) full.push(y); });
  if (full.length) {
    const rubble = full.filter((y) => s.grid[y].some((c) => c.rubble)).length;
    s.grid = s.grid.filter((_, y) => !full.includes(y));
    while (s.grid.length < ROWS) s.grid.unshift(Array(COLS).fill(null));
    s.lines += full.length;
    s.events.push({ type: 'lines', rows: full, n: full.length, rubble, lines: s.lines });
    if (s.lines >= s.level.lines) return finish(s, true);
  }
  spawn(s);
}

function topOut(s) {
  s.lives--;
  s.piece = null;
  s.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  s.events.push({ type: 'topout', lives: s.lives });
  if (s.lives <= 0) return finish(s, false);
  s.phase = 'ouch';
  s.ouchT = OUCH_SECS;
}

export const starsFor = (lives) => Math.max(0, Math.min(3, lives));

function finish(s, won) {
  s.phase = 'done';
  s.piece = null;
  s.result = { won, lives: s.lives, stars: won ? starsFor(s.lives) : 0, lines: s.lines, goal: s.level.lines, secs: s.t };
  s.events.push({ type: 'done', ...s.result });
}

// ---- A robot player (for the tests, and ?demo) ------------------------------------------------

/** How good a board is for the robot: few holes, low, flat, and rows cleared. */
function score(grid, cleared) {
  const heights = [];
  let holes = 0;
  for (let x = 0; x < COLS; x++) {
    let h = 0, seen = false;
    for (let y = 0; y < ROWS; y++) {
      if (grid[y][x]) { if (!seen) { h = ROWS - y; seen = true; } } else if (seen) holes++;
    }
    heights.push(h);
  }
  let bump = 0;
  for (let x = 1; x < COLS; x++) bump += Math.abs(heights[x] - heights[x - 1]);
  const agg = heights.reduce((a, b) => a + b, 0);
  const top = Math.max(...heights);
  return -0.51 * agg + 0.76 * cleared - 0.36 * holes * 2 - 0.18 * bump - (top > ROWS - 6 ? 4 * (top - ROWS + 6) : 0);
}

/** The best place for the current piece: { r, x }. */
export function bestMove(s) {
  const p = s.piece;
  let best = null;
  for (let r = 0; r < 4; r++) {
    for (let x = -3; x < COLS; x++) {
      if (!fits(s, p.kind, r, x, p.y) && !fits(s, p.kind, r, x, 0)) continue;
      let y = fits(s, p.kind, r, x, p.y) ? p.y : 0;
      if (!fits(s, p.kind, r, x, y)) continue;
      while (fits(s, p.kind, r, x, y + 1)) y++;
      const grid = s.grid.map((row) => row.slice());
      for (const [cx, cy] of cellsOf(p.kind, r, x, y)) grid[cy][cx] = { c: 0 };
      const kept = grid.filter((row) => !row.every(Boolean));
      const cleared = ROWS - kept.length;
      while (kept.length < ROWS) kept.unshift(Array(COLS).fill(null));
      const v = score(kept, cleared);
      if (!best || v > best.v) best = { r, x, v };
    }
  }
  return best;
}

/** One move towards the best place. slow: like a child, hold down rather than drop. */
export function autoplay(s, { slow = false } = {}) {
  const p = s.piece;
  if (s.phase !== 'play' || !p) return;
  if (s.plan?.id !== p.id) s.plan = { id: p.id, ...bestMove(s), tries: 0 };
  const plan = s.plan;
  if (++plan.tries > 40) return slow ? setSoft(s, true) : hardDrop(s);
  setSoft(s, false);
  if (p.r !== plan.r % 4 && rotate(s, 1)) return;
  if (p.x < plan.x && move(s, 1)) return;
  if (p.x > plan.x && move(s, -1)) return;
  if (slow) setSoft(s, true);
  else hardDrop(s);
}
