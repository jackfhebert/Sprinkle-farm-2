// Sugar Ants, The Emperor's 500: draws the paths (pure, no DOM). The game never loads this: drawing that many paths takes a while,
// so what it draws is kept in empiredata.js, and test/antempire.test.js checks the two still match.
import { LANDS, SLOTS, firstOf, plan, sizeOf } from './empire.js';

/** A small seeded random number maker (0..1). */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]], key = (c, r) => `${c},${r}`;
/** Only the corners (and the two ends) of a walk from tile to tile. */
const corners = (cells) => cells.filter(([c, r], i) => !i || i === cells.length - 1 || (cells[i - 1][0] === c) !== (cells[i + 1][0] === c));
/** A path that wanders about, never touching itself, from the left-hand edge to somewhere in the middle of things. */
function wander(rand, cols, rows, want) {
  let best = null;
  for (let go = 0; go < 300; go++) {
    const cells = [[0, 1 + Math.floor(rand() * (rows - 2))]], taken = new Set([cells[0].join()]);
    let dir = 0;
    for (let n = 0; n < 40 && cells.length < want; n++) {
      const run = 2 + Math.floor(rand() * 5), [dc, dr] = STEPS[dir]; let k = 0;
      for (; k < run; k++) {
        const [c, r] = cells.at(-1), x = c + dc, y = r + dr;
        if (x < 1 || y < 1 || x > cols - 2 || y > rows - 2 || taken.has(key(x, y)) || STEPS.some(([a, b]) => (x + a !== c || y + b !== r) && taken.has(key(x + a, y + b)))) break;
        cells.push([x, y]); taken.add(key(x, y));
      }
      if (k < 2) break;
      dir = (dir + (rand() < 0.5 ? 1 : 3)) % 4;
    }
    const [c, r] = cells.at(-1), far = Math.abs(c - cells[0][0]) + Math.abs(r - cells[0][1]);
    if (cells.length >= want && far >= 7) return cells;
    if (far >= 6 && (!best || cells.length > best.length)) best = cells;
  }
  return best;
}
/** The straightest way from one tile to another, round about a bit, keeping off a path (but for the ends). */
function link(rand, cols, rows, from, to, path) {
  const taken = new Set(path.map(String)), ends = new Set([from.join(), to.join()]);
  const bad = (c, r) => !ends.has(key(c, r)) && (taken.has(key(c, r)) || STEPS.some(([a, b]) => taken.has(key(c + a, r + b)) && !ends.has(key(c + a, r + b))));
  const hills = Array.from({ length: cols * rows }, () => 1 + rand() * 2.5), done = new Map(), open = [{ c: from[0], r: from[1], dir: -1, cost: 0, back: null }];
  while (open.length) {
    let i = 0; for (let k = 1; k < open.length; k++) if (open[k].cost < open[i].cost) i = k;
    const at = open.splice(i, 1)[0], id = `${at.c},${at.r},${at.dir}`;
    if (done.has(id)) continue; done.set(id, true);
    if (at.c === to[0] && at.r === to[1]) { const out = []; for (let p = at; p; p = p.back) out.unshift([p.c, p.r]); return out; }
    STEPS.forEach(([dc, dr], dir) => {
      const c = at.c + dc, r = at.r + dr;
      if (c < 0 || r < 1 || c >= cols || r > rows - 2 || (at.dir >= 0 && dir === (at.dir + 2) % 4) || bad(c, r)) return;
      open.push({ c, r, dir, cost: at.cost + hills[r * cols + c] + (at.dir >= 0 && dir !== at.dir ? 5 : 0), back: at });
    });
  }
  return null;
}
/** Every path for a level: [first, second]. */
function roads(rand, kind, cols, rows, want) {
  for (let go = 0; go < 60; go++) {
    const one = wander(rand, cols, rows, want);
    if (!one) continue;
    if (kind === 'one') return [one];
    const n = one.length, edge = () => { const r = 1 + Math.floor(rand() * (rows - 2)); return rand() < 0.5 ? [cols - 1, r] : [0, r]; };
    let two = null;
    if (kind === 'fork') {
      const i = 3 + Math.floor(rand() * 3), j = Math.min(n - 2, i + 8 + Math.floor(rand() * (n - i - 9)));
      const mid = j > i + 5 && link(rand, cols, rows, one[i], one[j], one);
      if (mid && mid.length > 4) two = [...one.slice(0, i), ...mid, ...one.slice(j + 1)];
    } else if (kind === 'apart') {
      const from = edge(), to = [2 + Math.floor(rand() * (cols - 4)), 1 + Math.floor(rand() * (rows - 2))];
      const near = (p) => one.some(([c, r]) => Math.abs(c - p[0]) + Math.abs(r - p[1]) < 3);
      if (!near(from) && !near(to)) two = link(rand, cols, rows, from, to, one);
    } else {
      const from = edge(), j = Math.floor(n * (0.4 + rand() * 0.35));
      if (one.some(([c, r]) => Math.abs(c - from[0]) + Math.abs(r - from[1]) < 3)) continue;
      const way = link(rand, cols, rows, from, one[j], one);
      if (way) two = [...way, ...one.slice(j + 1)];
    }
    if (two && two.length >= 14 && new Set(two.map(String)).size === two.length) return [one, two];
  }
  return null;
}

/** Level n's paths (counting the tower ones only), packed up as letters: a pair for each corner. */
export function drawPaths(n) {
  const land = LANDS.findIndex((_, k) => n < firstOf(k) + sizeOf(k)), K = SLOTS[plan(land)[n - firstOf(land)]], [cols, rows] = K.large ? [20, 12] : [16, 10];
  for (let go = 0; ; go++) {
    const rand = rng(5e5 + n * 101 + go * 7), lines = roads(rand, K.roads, cols, rows, (K.large ? 34 : 22) + Math.floor(rand() * 10));
    if (lines) return lines.map((cells) => corners(cells).flat().map((x) => String.fromCharCode(97 + x)).join('')).join(' ');
  }
}
