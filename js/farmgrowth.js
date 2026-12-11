// Continuous farm growth (PRD v2 §7): an archipelago of shaped islands.
// The farm starts as a 3×3 square island. Each "Grow Farm" purchase adds a
// few tiles to the current island; when it's complete, a candy-cane bridge
// reaches out to the next island and that one starts growing. Shapes run from
// a heart to a candy castle. Tiles are never removed, every island keeps its
// crisp shape, and the whole farm stays one connected piece.
//
// Pure module: no DOM and no randomness (layout and jitter are deterministic),
// so the game and the art lab share it and it can be unit-tested.
//
// Coordinates: integer tile (x, y) in one world grid, (0, 0) at the start
// island's middle. Shapes are designed in "visual" units where 1 = one tile
// width. The ground is foreshortened on screen (a tile is DEPTH times as deep
// as it is wide), so a shape gets 1/DEPTH as many rows as its visual height,
// and a heart still looks like a heart from the angled camera.

export const DEPTH = 0.62;

// ── Geometry helpers (x across, y down, both in units of the shape's width) ─
const circle = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const ellipse = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const poly = (pts) => (x, y) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const any = (...fs) => (x, y) => fs.some((f) => f(x, y));
const ring = (cx, cy, ro, ri) => (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= ro && d >= ri; };
const star = (cx, cy, ro, ri, n = 5) => {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const r = i % 2 ? ri : ro;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return poly(pts);
};

/**
 * The shape sequence. w = width in tiles, h = visual height in tile widths.
 * inside(x, y) gets x in [0,1] and y in [0, h/w].
 */
export const SHAPES = [
  { id: 'square', name: 'Square', w: 3, h: 3 * DEPTH, inside: () => true },
  { id: 'heart', name: 'Heart', w: 7, h: 6.5, inside: any(circle(0.29, 0.3, 0.25), circle(0.71, 0.3, 0.25), poly([[0.05, 0.38], [0.95, 0.38], [0.5, 0.92]])) },
  { id: 'star', name: 'Star', w: 10, h: 10, inside: star(0.5, 0.53, 0.5, 0.22) },
  { id: 'icecream', name: 'Ice Cream Cone', w: 9, h: 12.5, inside: any(circle(0.5, 0.4, 0.36), circle(0.5, 0.07, 0.09), poly([[0.15, 0.56], [0.85, 0.56], [0.5, 1.38]])) },
  { id: 'cupcake', name: 'Cupcake', w: 12, h: 10.4, inside: any(poly([[0.14, 0.46], [0.86, 0.46], [0.76, 0.86], [0.24, 0.86]]), circle(0.3, 0.44, 0.2), circle(0.7, 0.44, 0.2), circle(0.5, 0.3, 0.25), circle(0.5, 0.07, 0.08)) },
  { id: 'fish', name: 'Fish', w: 16, h: 9.2, inside: any(ellipse(0.42, 0.285, 0.37, 0.25), poly([[0.68, 0.285], [0.99, 0.03], [0.99, 0.54]]), poly([[0.3, 0.08], [0.45, 0.0], [0.52, 0.1]])) },
  { id: 'lollipop', name: 'Lollipop', w: 11, h: 16, inside: any(circle(0.5, 0.5, 0.48), rect(0.43, 0.9, 0.57, 1.46)) },
  { id: 'butterfly', name: 'Butterfly', w: 16, h: 11.5, inside: any(ellipse(0.26, 0.26, 0.25, 0.23), ellipse(0.74, 0.26, 0.25, 0.23), ellipse(0.31, 0.53, 0.18, 0.17), ellipse(0.69, 0.53, 0.18, 0.17), ellipse(0.5, 0.38, 0.06, 0.32)) },
  {
    id: 'rocket', name: 'Rocket', w: 12, h: 20,
    inside: any(rect(0.3, 0.35, 0.7, 1.3), poly([[0.3, 0.36], [0.7, 0.36], [0.5, 0.02]]),
      poly([[0.31, 0.9], [0.31, 1.3], [0.04, 1.46], [0.08, 1.1]]), poly([[0.69, 0.9], [0.69, 1.3], [0.96, 1.46], [0.92, 1.1]]),
      poly([[0.38, 1.29], [0.62, 1.29], [0.5, 1.63]])),
  },
  {
    id: 'dinosaur', name: 'Dinosaur', w: 24, h: 17,
    inside: any(ellipse(0.45, 0.42, 0.26, 0.18), poly([[0.58, 0.36], [0.72, 0.1], [0.8, 0.13], [0.7, 0.43]]), ellipse(0.8, 0.11, 0.1, 0.07),
      poly([[0.24, 0.34], [0.0, 0.62], [0.27, 0.5]]), rect(0.3, 0.5, 0.38, 0.7), rect(0.52, 0.5, 0.6, 0.7),
      poly([[0.29, 0.29], [0.34, 0.17], [0.4, 0.26]]), poly([[0.41, 0.25], [0.47, 0.13], [0.53, 0.25]]), poly([[0.54, 0.27], [0.59, 0.18], [0.63, 0.31]])),
  },
  {
    id: 'usa', name: 'USA', w: 25, h: 13.75,
    inside: poly([[0.02, 0.04], [0.35, 0.06], [0.55, 0.08], [0.62, 0.13], [0.72, 0.1], [0.8, 0.15], [0.88, 0.08], [0.98, 0.03], [0.97, 0.12],
      [0.88, 0.22], [0.86, 0.3], [0.83, 0.38], [0.79, 0.43], [0.81, 0.54], [0.77, 0.47], [0.74, 0.44], [0.6, 0.44], [0.52, 0.51],
      [0.46, 0.44], [0.38, 0.4], [0.26, 0.38], [0.16, 0.34], [0.08, 0.25], [0.03, 0.15]]),
  },
  {
    id: 'castle', name: 'Candy Castle', w: 24, h: 18.5,
    inside: any(rect(0.15, 0.42, 0.85, 0.77), rect(0.38, 0.2, 0.62, 0.77), poly([[0.35, 0.21], [0.65, 0.21], [0.5, 0.0]]),
      rect(0.07, 0.26, 0.23, 0.77), rect(0.77, 0.26, 0.93, 0.77), poly([[0.05, 0.27], [0.25, 0.27], [0.15, 0.07]]), poly([[0.75, 0.27], [0.95, 0.27], [0.85, 0.07]]),
      rect(0.25, 0.37, 0.31, 0.42), rect(0.69, 0.37, 0.75, 0.42)),
  },
];

/**
 * The coffee farm (a few grown-ups' farms, see strikefarm.js): the same 3×3
 * start, then one big Coffee Cup island (mug, handle and saucer) and a Donut.
 */
export const COFFEE_SHAPES = [
  SHAPES[0],
  {
    id: 'coffee', name: 'Coffee Cup', w: 40, h: 30,
    inside: any(
      poly([[0.1, 0.14], [0.7, 0.14], [0.64, 0.62], [0.16, 0.62]]), // the mug
      ellipse(0.4, 0.14, 0.3, 0.07),                                // its rim
      (x, y) => x > 0.66 && ring(0.71, 0.36, 0.19, 0.1)(x, y),      // the handle
      ellipse(0.4, 0.66, 0.4, 0.09),                                // the saucer
    ),
  },
  { id: 'donut', name: 'Donut', w: 22, h: 22, inside: ring(0.5, 0.5, 0.5, 0.2) },
];

const key = (x, y) => `${x},${y}`;
const parse = (k) => k.split(',').map(Number);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Rows a shape gets on the grid, compensating for ground foreshortening. */
export const rowsOf = (shape) => Math.max(1, Math.round(shape.h / DEPTH));

/** All tiles inside a shape, in its own grid centred on (0, 0), as [x, y] pairs. */
export function rasterize(shape) {
  const cols = shape.w, rows = rowsOf(shape);
  const aspect = shape.h / shape.w;
  const out = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) / cols;
      const y = ((j + 0.5) / rows) * aspect;
      if (shape.inside(x, y)) out.push([i - Math.floor(cols / 2), j - Math.floor(rows / 2)]);
    }
  return keepLargestPiece(out);
}

/** Drop any stray bits of a shape not connected to its main body. */
function keepLargestPiece(pts) {
  const all = new Set(pts.map(([x, y]) => key(x, y)));
  let best = [];
  const seen = new Set();
  for (const k of all) {
    if (seen.has(k)) continue;
    const piece = [k];
    seen.add(k);
    for (let i = 0; i < piece.length; i++) {
      const [x, y] = parse(piece[i]);
      for (const [dx, dy] of DIRS) {
        const n = key(x + dx, y + dy);
        if (all.has(n) && !seen.has(n)) { seen.add(n); piece.push(n); }
      }
    }
    if (piece.length > best.length) best = piece;
  }
  return best.map(parse);
}

// Deterministic jitter so islands fill in a little organically, not in rings.
function jitter(x, y) {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 15;
  return ((h >>> 0) % 1000) / 1000;
}

const GAP = 3; // empty tiles between islands, crossed by a bridge

/**
 * Place every island. Islands go out along a golden-angle spiral, each pushed
 * outward until it clears the others by GAP tiles, then joined to the closest
 * existing island by a straight (or L-shaped) bridge.
 * Returns [{ shape, tiles: [[x,y]], center: [x,y], bridge: [{x,y,dir}], landing: [x,y] }].
 */
function layout(shapes) {
  const islands = [];
  const taken = new Set(); // land tiles plus a GAP-wide margin
  const land = [];
  const mark = (x, y) => {
    for (let dy = -GAP; dy <= GAP; dy++) for (let dx = -GAP; dx <= GAP; dx++) taken.add(key(x + dx, y + dy));
  };
  shapes.forEach((shape, i) => {
    const local = rasterize(shape);
    let ox = 0, oy = 0;
    if (i > 0) {
      const a = i * 2.39996; // golden angle
      const ux = Math.cos(a), uy = Math.sin(a) / DEPTH;
      for (let r = 1; ; r += 0.5) {
        ox = Math.round(ux * r); oy = Math.round(uy * r);
        if (local.every(([x, y]) => !taken.has(key(x + ox, y + oy)))) break;
      }
    }
    const tiles = local.map(([x, y]) => [x + ox, y + oy]);
    let bridge = [], landing = tiles[0];
    if (i > 0) {
      // Closest pair of tiles between the new island and existing land.
      let bestD = Infinity, from = null, to = null;
      for (const [ax, ay] of tiles)
        for (const [bx, by] of land) {
          const d = Math.abs(ax - bx) + Math.abs(ay - by);
          if (d < bestD) { bestD = d; from = [bx, by]; to = [ax, ay]; }
        }
      landing = to;
      // Walk from existing land to the new island: across first, then down/up.
      let [x, y] = from;
      while (x !== to[0] || y !== to[1]) {
        const dir = x !== to[0] ? 'h' : 'v';
        if (dir === 'h') x += Math.sign(to[0] - x); else y += Math.sign(to[1] - y);
        if (x === to[0] && y === to[1]) break;
        bridge.push({ x, y, dir });
      }
    }
    tiles.forEach(([x, y]) => { mark(x, y); land.push([x, y]); });
    bridge.forEach(({ x, y }) => taken.add(key(x, y)));
    islands.push({ shape, tiles, center: [ox, oy], bridge, landing });
  });
  return islands;
}

/** Every farm layout: the usual candy islands, and the coffee farm. */
export const LAYOUTS = { candy: layout(SHAPES), coffee: layout(COFFEE_SHAPES) };

/**
 * The islands of the farm being played (a live binding: setLayout switches
 * it, once a farmer is picked). Defaults to the candy islands.
 */
export let ISLANDS = LAYOUTS.candy;
export let LAYOUT = 'candy';
export function setLayout(id) {
  LAYOUT = LAYOUTS[id] ? id : 'candy';
  ISLANDS = LAYOUTS[LAYOUT];
}

/** The starting farm: the 3×3 square island. */
export function newFarm() {
  return { land: new Set(ISLANDS[0].tiles.map(([x, y]) => key(x, y))), bridges: new Set() };
}

/** Index of the island currently growing (ISLANDS.length when all done). */
export function currentIsland(farm) {
  for (let i = 0; i < ISLANDS.length; i++) if (ISLANDS[i].tiles.some(([x, y]) => !farm.land.has(key(x, y)))) return i;
  return ISLANDS.length;
}

/** 0..1 progress of island i. */
export function progressOf(farm, i) {
  const t = ISLANDS[i].tiles;
  return t.filter(([x, y]) => farm.land.has(key(x, y))).length / t.length;
}

/**
 * Grow the farm by up to n land tiles (mutates farm). Starting a new island
 * first lays its whole bridge. Within an island, picks among tiles touching
 * what's already grown the one closest to the island's centre, so it fills in
 * from the bridge outward and stays connected.
 * Returns what was added: [{ key, x, y, island, kind: 'land' | 'bridge' }].
 */
export function grow(farm, n) {
  const added = [];
  while (added.filter((a) => a.kind === 'land').length < n) {
    const i = currentIsland(farm);
    if (i >= ISLANDS.length) break;
    const isl = ISLANDS[i];
    if (isl.bridge.length && !farm.bridges.has(key(isl.bridge[0].x, isl.bridge[0].y))) {
      for (const b of isl.bridge) {
        farm.bridges.add(key(b.x, b.y));
        added.push({ key: key(b.x, b.y), x: b.x, y: b.y, island: i, kind: 'bridge', dir: b.dir });
      }
    }
    const target = new Set(isl.tiles.map(([x, y]) => key(x, y)));
    // Frontier: island tiles next to grown land of this island (or the landing).
    let best = null, bp = Infinity;
    const [cx, cy] = isl.center;
    const lk = key(...isl.landing);
    const candidates = farm.land.has(lk) ? [] : [lk];
    for (const k of target) {
      if (farm.land.has(k)) continue;
      const [x, y] = parse(k);
      if (DIRS.some(([dx, dy]) => farm.land.has(key(x + dx, y + dy)) && target.has(key(x + dx, y + dy)))) candidates.push(k);
    }
    for (const k of candidates) {
      const [x, y] = parse(k);
      const p = Math.hypot(x - cx, (y - cy) * DEPTH) + jitter(x, y) * 0.6;
      if (p < bp || (p === bp && k < best)) { bp = p; best = k; }
    }
    if (!best) break;
    farm.land.add(best);
    const [x, y] = parse(best);
    added.push({ key: best, x, y, island: i, kind: 'land' });
  }
  return added;
}

/** Every step from the 3×3 start to the finished castle (for previews and tests). */
export function fullGrowthOrder() {
  const farm = newFarm();
  const order = [...farm.land].map((k) => ({ key: k, x: parse(k)[0], y: parse(k)[1], island: 0, kind: 'land' }));
  for (;;) {
    const step = grow(farm, 1);
    if (!step.length) break;
    order.push(...step);
  }
  return order;
}
