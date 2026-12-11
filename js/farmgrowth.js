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
const minus = (a, ...bs) => (x, y) => a(x, y) && !bs.some((b) => b(x, y));
const tri = (a, b, c) => poly([a, b, c]);
const half = (f, top = true, cy) => (x, y) => (top ? y <= cy : y >= cy) && f(x, y);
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

/** The first islands: land prices follow the crop ladder over these (see rules.js parValue). */
export const CLASSIC_ISLANDS = SHAPES.length;

/**
 * After the Candy Castle, 88 more islands, up to the 100th (shaped like a
 * giant "100"). Each is [id, name, aspect, inside]: aspect is the visual
 * height over the width, and inside(x, y) gets x in [0, 1], y in [0, aspect].
 * Widths grow slowly from 13 to 26 tiles along the way.
 */
const MORE = [
  ['moon', 'Moon', 1, minus(circle(0.5, 0.5, 0.48), circle(0.8, 0.42, 0.36))],
  ['cloud', 'Cloud', 0.6, any(circle(0.25, 0.38, 0.2), circle(0.5, 0.28, 0.27), circle(0.75, 0.38, 0.2), rect(0.1, 0.38, 0.9, 0.56))],
  ['mushroom', 'Mushroom', 1, any(half(ellipse(0.5, 0.5, 0.5, 0.45), true, 0.52), rect(0.36, 0.5, 0.64, 0.98))],
  ['cane', 'Candy Cane', 1.3, any(half(ring(0.4, 0.4, 0.4, 0.1), true, 0.4), rect(0.5, 0.38, 0.8, 1.3))],
  ['cat', 'Cat', 0.95, any(circle(0.5, 0.55, 0.38), tri([0.14, 0.42], [0.2, 0.02], [0.44, 0.24]), tri([0.86, 0.42], [0.8, 0.02], [0.56, 0.24]))],
  ['bunny', 'Bunny', 1.4, any(circle(0.5, 1.0, 0.36), ellipse(0.34, 0.38, 0.11, 0.38), ellipse(0.66, 0.38, 0.11, 0.38))],
  ['whale', 'Whale', 0.55, any(ellipse(0.42, 0.32, 0.38, 0.2), tri([0.74, 0.3], [0.99, 0.06], [0.95, 0.24]), tri([0.74, 0.3], [0.99, 0.5], [0.94, 0.34]), circle(0.3, 0.1, 0.05))],
  ['turtle', 'Turtle', 0.7, any(ellipse(0.48, 0.38, 0.32, 0.25), circle(0.86, 0.36, 0.1), ellipse(0.24, 0.62, 0.08, 0.06), ellipse(0.7, 0.62, 0.08, 0.06), ellipse(0.24, 0.14, 0.08, 0.06), ellipse(0.7, 0.14, 0.08, 0.06))],
  ['crown', 'Crown', 0.7, poly([[0.04, 0.66], [0.04, 0.12], [0.26, 0.38], [0.5, 0.04], [0.74, 0.38], [0.96, 0.12], [0.96, 0.66]])],
  ['rainbow', 'Rainbow', 0.55, half(ring(0.5, 0.52, 0.5, 0.26), true, 0.52)],
  ['apple', 'Apple', 1.05, any(circle(0.36, 0.6, 0.32), circle(0.64, 0.6, 0.32), rect(0.47, 0.08, 0.53, 0.3), ellipse(0.66, 0.16, 0.13, 0.06))],
  ['pear', 'Pear', 1.3, any(circle(0.5, 0.95, 0.34), circle(0.5, 0.5, 0.22), rect(0.47, 0.1, 0.53, 0.3))],
  ['bone', 'Bone', 0.4, any(rect(0.15, 0.13, 0.85, 0.27), circle(0.1, 0.1, 0.1), circle(0.1, 0.3, 0.1), circle(0.9, 0.1, 0.1), circle(0.9, 0.3, 0.1))],
  ['snowman', 'Snowman', 1.7, any(circle(0.5, 1.34, 0.36), circle(0.5, 0.78, 0.26), circle(0.5, 0.36, 0.18), rect(0.36, 0.0, 0.64, 0.2))],
  ['umbrella', 'Umbrella', 1.1, any(half(ellipse(0.5, 0.5, 0.5, 0.42), true, 0.5), rect(0.47, 0.5, 0.53, 1.0), (x, y) => y > 0.9 && ring(0.38, 0.96, 0.15, 0.07)(x, y))],
  ['house', 'House', 1, any(rect(0.15, 0.48, 0.85, 0.98), tri([0.02, 0.5], [0.5, 0.04], [0.98, 0.5]), rect(0.66, 0.1, 0.76, 0.35))],
  ['pine', 'Pine Tree', 1.5, any(tri([0.5, 0.0], [0.2, 0.5], [0.8, 0.5]), tri([0.5, 0.3], [0.1, 0.9], [0.9, 0.9]), tri([0.5, 0.6], [0.02, 1.28], [0.98, 1.28]), rect(0.42, 1.26, 0.58, 1.48))],
  ['sailboat', 'Sailboat', 1, any(tri([0.52, 0.02], [0.52, 0.66], [0.9, 0.66]), tri([0.46, 0.12], [0.46, 0.66], [0.14, 0.66]), rect(0.14, 0.6, 0.9, 0.72), poly([[0.02, 0.68], [0.98, 0.68], [0.82, 0.96], [0.18, 0.96]]))],
  ['guitar', 'Guitar', 1.8, any(circle(0.5, 1.4, 0.38), circle(0.5, 0.9, 0.27), rect(0.44, 0.08, 0.56, 0.8), rect(0.36, 0.0, 0.64, 0.14))],
  ['key', 'Key', 0.45, any(ring(0.18, 0.22, 0.17, 0.08), rect(0.32, 0.17, 0.98, 0.27), rect(0.72, 0.25, 0.8, 0.4), rect(0.86, 0.25, 0.94, 0.36))],
  ['gem', 'Gem', 0.8, poly([[0.2, 0.04], [0.8, 0.04], [0.98, 0.28], [0.5, 0.78], [0.02, 0.28]])],
  ['flower', 'Flower', 1, any(circle(0.5, 0.5, 0.18), ...[0, 1, 2, 3, 4].map((i) => circle(0.5 + Math.cos(i * 1.2566 - 1.5708) * 0.3, 0.5 + Math.sin(i * 1.2566 - 1.5708) * 0.3, 0.19)))],
  ['teddy', 'Teddy Bear', 0.95, any(circle(0.5, 0.56, 0.38), circle(0.18, 0.2, 0.15), circle(0.82, 0.2, 0.15))],
  ['octopus', 'Octopus', 1.1, any(ellipse(0.5, 0.36, 0.36, 0.33), rect(0.12, 0.5, 0.88, 0.66), ...[0, 1, 2, 3, 4].map((i) => rect(0.12 + i * 0.17, 0.55, 0.2 + i * 0.17, 1.06)))],
  ['ghost', 'Friendly Ghost', 1.2, any(circle(0.5, 0.42, 0.4), rect(0.1, 0.42, 0.9, 1.0), ...[0, 1, 2].map((i) => circle(0.23 + i * 0.27, 1.02, 0.14)))],
  ['banana', 'Banana', 0.7, (x, y) => y > 0.18 && ring(0.5, 0.0, 0.66, 0.42)(x, y) && x > 0.06 && x < 0.94],
  ['pumpkin', 'Pumpkin', 0.85, any(ellipse(0.3, 0.52, 0.26, 0.32), ellipse(0.7, 0.52, 0.26, 0.32), ellipse(0.5, 0.52, 0.28, 0.34), rect(0.46, 0.06, 0.56, 0.24))],
  ['teapot', 'Teapot', 0.75, any(ellipse(0.5, 0.44, 0.3, 0.26), poly([[0.74, 0.4], [0.98, 0.14], [0.98, 0.22], [0.78, 0.56]]), (x, y) => x < 0.24 && ring(0.2, 0.42, 0.16, 0.08)(x, y), ellipse(0.5, 0.17, 0.14, 0.06), circle(0.5, 0.08, 0.05))],
  ['bell', 'Bell', 1.05, any(poly([[0.3, 0.2], [0.7, 0.2], [0.8, 0.6], [0.96, 0.84], [0.04, 0.84], [0.2, 0.6]]), circle(0.5, 0.2, 0.18), circle(0.5, 0.92, 0.1), circle(0.5, 0.04, 0.05))],
  ['anchor', 'Anchor', 1.2, any(rect(0.45, 0.2, 0.55, 1.05), rect(0.2, 0.3, 0.8, 0.38), ring(0.5, 0.12, 0.13, 0.05), (x, y) => y > 0.72 && ring(0.5, 0.72, 0.44, 0.33)(x, y))],
  ['hourglass', 'Hourglass', 1.3, any(rect(0.05, 0.0, 0.95, 0.1), rect(0.05, 1.2, 0.95, 1.3), tri([0.12, 0.1], [0.88, 0.1], [0.5, 0.68]), tri([0.12, 1.2], [0.88, 1.2], [0.5, 0.62]))],
  ['sun', 'Sun', 1, star(0.5, 0.5, 0.5, 0.36, 12)],
  ['snowflake', 'Snowflake', 1, any(star(0.5, 0.5, 0.5, 0.16, 6), circle(0.5, 0.5, 0.2))],
  ['owl', 'Owl', 1.15, any(ellipse(0.5, 0.65, 0.4, 0.48), tri([0.12, 0.3], [0.2, 0.02], [0.42, 0.22]), tri([0.88, 0.3], [0.8, 0.02], [0.58, 0.22]))],
  ['penguin', 'Penguin', 1.5, any(ellipse(0.5, 0.82, 0.36, 0.6), circle(0.5, 0.26, 0.24), ellipse(0.34, 1.42, 0.14, 0.06), ellipse(0.66, 1.42, 0.14, 0.06), ellipse(0.13, 0.82, 0.07, 0.3), ellipse(0.87, 0.82, 0.07, 0.3))],
  ['strawberry', 'Strawberry', 1.1, any(poly([[0.06, 0.3], [0.94, 0.3], [0.8, 0.7], [0.5, 1.08], [0.2, 0.7]]), circle(0.27, 0.34, 0.22), circle(0.73, 0.34, 0.22), tri([0.3, 0.2], [0.5, 0.0], [0.7, 0.2]))],
  ['cherries', 'Cherries', 1, any(circle(0.27, 0.74, 0.22), circle(0.73, 0.74, 0.22), poly([[0.2, 0.56], [0.46, 0.02], [0.6, 0.06], [0.36, 0.58]]), poly([[0.8, 0.56], [0.54, 0.02], [0.4, 0.06], [0.64, 0.58]]), ellipse(0.62, 0.08, 0.14, 0.06))],
  ['icepop', 'Ice Pop', 1.9, any(circle(0.5, 0.36, 0.34), rect(0.16, 0.36, 0.84, 1.36), rect(0.42, 1.3, 0.58, 1.88))],
  ['cookie', 'Bitten Cookie', 1, minus(circle(0.5, 0.5, 0.48), circle(0.92, 0.18, 0.16), circle(0.98, 0.42, 0.12))],
  ['pizza', 'Pizza Slice', 1, any(tri([0.08, 0.1], [0.92, 0.1], [0.5, 0.98]), ellipse(0.5, 0.1, 0.46, 0.08))],
  ['watermelon', 'Watermelon', 0.5, half(circle(0.5, 0.02, 0.48), false, 0.02)],
  ['football', 'Football', 0.6, ellipse(0.5, 0.3, 0.48, 0.28)],
  ['train', 'Train', 0.6, any(rect(0.04, 0.2, 0.6, 0.48), rect(0.5, 0.04, 0.8, 0.48), rect(0.12, 0.04, 0.22, 0.2), poly([[0.8, 0.3], [0.98, 0.48], [0.8, 0.48]]), circle(0.16, 0.5, 0.09), circle(0.4, 0.5, 0.09), circle(0.66, 0.5, 0.09))],
  ['car', 'Car', 0.5, any(rect(0.04, 0.2, 0.96, 0.38), poly([[0.24, 0.2], [0.34, 0.04], [0.66, 0.04], [0.78, 0.2]]), circle(0.24, 0.4, 0.09), circle(0.76, 0.4, 0.09))],
  ['airplane', 'Airplane', 0.75, any(ellipse(0.5, 0.36, 0.48, 0.08), poly([[0.4, 0.36], [0.6, 0.36], [0.5, 0.72], [0.36, 0.72]]), poly([[0.4, 0.36], [0.6, 0.36], [0.5, 0.02], [0.36, 0.02]]), poly([[0.04, 0.36], [0.12, 0.36], [0.06, 0.18], [0.02, 0.18]]))],
  ['balloon', 'Hot Air Balloon', 1.4, any(circle(0.5, 0.46, 0.44), poly([[0.18, 0.7], [0.82, 0.7], [0.6, 1.08], [0.4, 1.08]]), rect(0.36, 1.08, 0.64, 1.36))],
  ['lighthouse', 'Lighthouse', 2, any(poly([[0.3, 0.5], [0.7, 0.5], [0.8, 1.86], [0.2, 1.86]]), rect(0.32, 0.22, 0.68, 0.5), tri([0.24, 0.24], [0.76, 0.24], [0.5, 0.0]), rect(0.06, 1.84, 0.94, 1.98))],
  ['ufo', 'UFO', 0.55, any(ellipse(0.5, 0.36, 0.48, 0.12), half(circle(0.5, 0.32, 0.22), true, 0.34), circle(0.24, 0.5, 0.05), circle(0.5, 0.52, 0.05), circle(0.76, 0.5, 0.05))],
  ['robot', 'Robot', 1.4, any(rect(0.28, 0.1, 0.72, 0.46), rect(0.18, 0.5, 0.82, 1.06), rect(0.04, 0.54, 0.2, 0.9), rect(0.8, 0.54, 0.96, 0.9), rect(0.26, 1.04, 0.4, 1.38), rect(0.6, 1.04, 0.74, 1.38), rect(0.47, 0.0, 0.53, 0.12), rect(0.45, 0.44, 0.55, 0.52))],
  ['duck', 'Duck', 0.8, any(ellipse(0.46, 0.56, 0.38, 0.22), circle(0.72, 0.26, 0.18), tri([0.86, 0.22], [0.99, 0.3], [0.86, 0.36]), tri([0.08, 0.5], [0.02, 0.3], [0.2, 0.44]))],
  ['elephant', 'Elephant', 0.85, any(ellipse(0.42, 0.48, 0.32, 0.26), circle(0.76, 0.34, 0.18), ellipse(0.62, 0.32, 0.12, 0.2), rect(0.86, 0.34, 0.94, 0.78), rect(0.18, 0.62, 0.28, 0.84), rect(0.52, 0.62, 0.62, 0.84))],
  ['giraffe', 'Giraffe', 1.6, any(ellipse(0.4, 1.06, 0.3, 0.2), poly([[0.56, 1.0], [0.72, 0.24], [0.84, 0.26], [0.7, 1.06]]), ellipse(0.82, 0.2, 0.14, 0.09), rect(0.16, 1.16, 0.24, 1.58), rect(0.52, 1.16, 0.6, 1.58))],
  ['snail', 'Snail', 0.75, any(circle(0.42, 0.36, 0.3), poly([[0.04, 0.62], [0.96, 0.62], [0.96, 0.5], [0.8, 0.42], [0.1, 0.5]]), rect(0.86, 0.22, 0.9, 0.5))],
  ['crab', 'Crab', 0.65, any(ellipse(0.5, 0.4, 0.3, 0.2), circle(0.12, 0.16, 0.11), circle(0.88, 0.16, 0.11), poly([[0.18, 0.28], [0.12, 0.22], [0.26, 0.34]]), poly([[0.82, 0.28], [0.88, 0.22], [0.74, 0.34]]), rect(0.18, 0.5, 0.82, 0.6), rect(0.06, 0.2, 0.94, 0.32))],
  ['starfish', 'Starfish', 1, star(0.5, 0.53, 0.5, 0.28)],
  ['bow', 'Bow', 0.6, any(tri([0.02, 0.04], [0.02, 0.56], [0.5, 0.3]), tri([0.98, 0.04], [0.98, 0.56], [0.5, 0.3]), circle(0.5, 0.3, 0.1))],
  ['note', 'Music Note', 1.3, any(ellipse(0.3, 1.08, 0.24, 0.18), rect(0.46, 0.06, 0.56, 1.06), poly([[0.5, 0.04], [0.92, 0.3], [0.88, 0.5], [0.52, 0.3]]))],
  ['bolt', 'Lightning Bolt', 1.5, poly([[0.6, 0.0], [0.1, 0.86], [0.46, 0.86], [0.3, 1.5], [0.92, 0.56], [0.54, 0.56], [0.82, 0.0]])],
  ['shield', 'Shield', 1.1, poly([[0.04, 0.04], [0.5, 0.0], [0.96, 0.04], [0.92, 0.6], [0.5, 1.08], [0.08, 0.6]])],
  ['trophy', 'Trophy', 1.1, any(poly([[0.2, 0.04], [0.8, 0.04], [0.68, 0.56], [0.32, 0.56]]), (x, y) => y < 0.5 && ring(0.18, 0.24, 0.16, 0.08)(x, y), (x, y) => y < 0.5 && ring(0.82, 0.24, 0.16, 0.08)(x, y), rect(0.44, 0.54, 0.56, 0.84), rect(0.24, 0.84, 0.76, 1.06))],
  ['mitten', 'Mitten', 1.25, any(ellipse(0.54, 0.6, 0.34, 0.48), ellipse(0.18, 0.66, 0.13, 0.22), rect(0.22, 1.0, 0.86, 1.22))],
  ['boot', 'Rain Boot', 1.1, any(rect(0.2, 0.0, 0.6, 0.8), poly([[0.2, 0.7], [0.94, 0.78], [0.98, 1.06], [0.2, 1.06]]))],
  ['tophat', 'Top Hat', 0.85, any(rect(0.24, 0.0, 0.76, 0.7), ellipse(0.5, 0.74, 0.48, 0.1))],
  ['cactus', 'Cactus', 1.3, any(rect(0.38, 0.04, 0.62, 1.26), rect(0.06, 0.28, 0.2, 0.7), rect(0.06, 0.6, 0.4, 0.74), rect(0.8, 0.12, 0.94, 0.56), rect(0.6, 0.46, 0.94, 0.6), circle(0.5, 0.06, 0.12))],
  ['palm', 'Palm Tree', 1.3, any(poly([[0.44, 0.3], [0.56, 0.3], [0.62, 1.28], [0.46, 1.28]]), ellipse(0.26, 0.22, 0.26, 0.08, 0), ellipse(0.74, 0.22, 0.26, 0.08), ellipse(0.32, 0.12, 0.2, 0.08), ellipse(0.68, 0.12, 0.2, 0.08), circle(0.5, 0.26, 0.09))],
  ['volcano', 'Volcano', 0.8, any(poly([[0.02, 0.78], [0.36, 0.16], [0.64, 0.16], [0.98, 0.78]]), circle(0.44, 0.1, 0.08), circle(0.58, 0.06, 0.07))],
  ['igloo', 'Igloo', 0.6, any(half(ellipse(0.46, 0.58, 0.44, 0.54), true, 0.58), rect(0.76, 0.34, 0.98, 0.58))],
  ['tent', 'Tent', 0.75, any(tri([0.5, 0.02], [0.02, 0.72], [0.98, 0.72]), rect(0.47, 0.0, 0.53, 0.1))],
  ['kite', 'Kite', 1.5, any(poly([[0.5, 0.0], [0.94, 0.44], [0.5, 1.08], [0.06, 0.44]]), rect(0.47, 1.0, 0.53, 1.48), circle(0.44, 1.3, 0.06), circle(0.56, 1.42, 0.06))],
  ['jellyfish', 'Jellyfish', 1.2, any(half(ellipse(0.5, 0.5, 0.46, 0.46), true, 0.5), ...[0, 1, 2, 3].map((i) => rect(0.18 + i * 0.2, 0.48, 0.26 + i * 0.2, 1.16)))],
  ['pig', 'Pig', 0.9, any(circle(0.5, 0.5, 0.4), tri([0.12, 0.32], [0.14, 0.02], [0.36, 0.14]), tri([0.88, 0.32], [0.86, 0.02], [0.64, 0.14]), ellipse(0.5, 0.62, 0.2, 0.14))],
  ['frog', 'Frog', 0.75, any(ellipse(0.5, 0.48, 0.42, 0.26), circle(0.28, 0.2, 0.14), circle(0.72, 0.2, 0.14), ellipse(0.14, 0.7, 0.14, 0.06), ellipse(0.86, 0.7, 0.14, 0.06))],
  ['mouse', 'Mouse', 0.9, any(circle(0.5, 0.58, 0.3), circle(0.2, 0.24, 0.2), circle(0.8, 0.24, 0.2))],
  ['foxhead', 'Fox', 0.85, any(tri([0.04, 0.24], [0.96, 0.24], [0.5, 0.84]), tri([0.06, 0.3], [0.12, 0.0], [0.38, 0.24]), tri([0.94, 0.3], [0.88, 0.0], [0.62, 0.24]))],
  ['lion', 'Lion', 1, any(star(0.5, 0.5, 0.5, 0.4, 10), circle(0.5, 0.5, 0.4))],
  ['scallop', 'Seashell', 0.8, any(poly([[0.5, 0.78], [0.02, 0.3], [0.2, 0.08], [0.5, 0.02], [0.8, 0.08], [0.98, 0.3]]), rect(0.4, 0.68, 0.6, 0.8))],
  ['egg', 'Dino Egg', 1.25, ellipse(0.5, 0.64, 0.46, 0.6)],
  ['gingerbread', 'Gingerbread Man', 1.4, any(circle(0.5, 0.22, 0.2), ellipse(0.5, 0.72, 0.24, 0.32), rect(0.06, 0.48, 0.94, 0.62), poly([[0.3, 0.9], [0.44, 0.92], [0.34, 1.38], [0.16, 1.36]]), poly([[0.7, 0.9], [0.56, 0.92], [0.66, 1.38], [0.84, 1.36]]))],
  ['wrapped', 'Wrapped Candy', 0.5, any(ellipse(0.5, 0.25, 0.26, 0.2), tri([0.3, 0.25], [0.02, 0.04], [0.02, 0.46]), tri([0.7, 0.25], [0.98, 0.04], [0.98, 0.46]))],
  ['donut', 'Donut', 1, ring(0.5, 0.5, 0.5, 0.2)],
  ['milkshake', 'Milkshake', 1.5, any(poly([[0.14, 0.4], [0.86, 0.4], [0.72, 1.46], [0.28, 1.46]]), half(circle(0.5, 0.42, 0.32), true, 0.42), poly([[0.56, 0.2], [0.78, 0.0], [0.84, 0.04], [0.62, 0.24]]))],
  ['cake', 'Birthday Cake', 0.95, any(rect(0.06, 0.56, 0.94, 0.94), rect(0.16, 0.3, 0.84, 0.58), ...[0, 1, 2].map((i) => rect(0.27 + i * 0.21, 0.08, 0.33 + i * 0.21, 0.32)))],
  ['gumball', 'Gumball Machine', 1.6, any(circle(0.5, 0.46, 0.44), rect(0.22, 0.84, 0.78, 1.5), rect(0.1, 1.46, 0.9, 1.58))],
  ['chest', 'Treasure Chest', 0.75, any(rect(0.04, 0.32, 0.96, 0.74), half(ellipse(0.5, 0.34, 0.46, 0.3), true, 0.34))],
  ['pirateship', 'Pirate Ship', 1, any(poly([[0.02, 0.66], [0.98, 0.66], [0.84, 0.96], [0.16, 0.96]]), rect(0.47, 0.04, 0.53, 0.68), poly([[0.2, 0.1], [0.46, 0.1], [0.46, 0.56], [0.24, 0.56], [0.28, 0.32]]), poly([[0.54, 0.16], [0.82, 0.16], [0.78, 0.36], [0.82, 0.56], [0.54, 0.56]]))],
  ['hedgehog', 'Hedgehog', 0.6, any(half(ellipse(0.46, 0.5, 0.4, 0.4), true, 0.5), star(0.46, 0.38, 0.32, 0.22, 14), ellipse(0.84, 0.44, 0.14, 0.08))],
  ['unicorn', 'Unicorn', 1.1, any(ellipse(0.46, 0.66, 0.3, 0.38), ellipse(0.7, 0.86, 0.22, 0.16), tri([0.4, 0.34], [0.52, 0.32], [0.5, 0.0]), tri([0.26, 0.4], [0.22, 0.12], [0.38, 0.32]))],
  ['hundred', '100', 0.5, any(rect(0.04, 0.04, 0.14, 0.46), tri([0.04, 0.04], [0.14, 0.04], [0.0, 0.14]), rect(0.0, 0.4, 0.2, 0.48), ring(0.43, 0.25, 0.22, 0.12), ring(0.77, 0.25, 0.22, 0.12), rect(0.0, 0.42, 0.99, 0.5))],
];

/** Tiles a shape gets at width w. */
const countAt = (inside, aspect, w) => {
  const rows = Math.max(1, Math.round((w * aspect) / DEPTH));
  let n = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < w; i++) if (inside((i + 0.5) / w, ((j + 0.5) / rows) * aspect)) n++;
  return n;
};
// Each island is sized to a target tile count, growing from about 80 to 240,
// so the whole farm stays a size the game can draw smoothly.
const MORE_SHAPES = MORE.map(([id, name, aspect, inside], i) => {
  const target = 80 + (160 * i) / (MORE.length - 1);
  let w = 8;
  while (w < 40 && countAt(inside, aspect, w + 1) <= target) w++;
  return { id, name, w, h: w * aspect, inside };
});
SHAPES.push(...MORE_SHAPES);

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
      // Closest pair of tiles between the new island and existing land. Only
      // land near the island can be closest, so look there first (widening
      // until something's found); the order is kept, so ties break the same.
      let bestD = Infinity, from = null, to = null;
      const xs = tiles.map((t) => t[0]), ys = tiles.map((t) => t[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      for (let R = 8; bestD > R; R *= 2) {
        const near = land.filter(([bx, by]) => bx >= x0 - R && bx <= x1 + R && by >= y0 - R && by <= y1 + R);
        bestD = Infinity;
        for (const [ax, ay] of tiles)
          for (const [bx, by] of near) {
            const d = Math.abs(ax - bx) + Math.abs(ay - by);
            if (d < bestD) { bestD = d; from = [bx, by]; to = [ax, ay]; }
          }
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

// Land is never taken away, so islands found complete stay complete: remember
// how far each farm has got (per farm object and layout) so checking is quick
// even with 100 islands.
const doneUpTo = new WeakMap();

/** Index of the island currently growing (ISLANDS.length when all done). */
export function currentIsland(farm) {
  const memo = doneUpTo.get(farm);
  let i = memo && memo.layout === ISLANDS ? memo.i : 0;
  for (; i < ISLANDS.length; i++) if (ISLANDS[i].tiles.some(([x, y]) => !farm.land.has(key(x, y)))) break;
  doneUpTo.set(farm, { layout: ISLANDS, i });
  return i;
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

/** Every step from the 3×3 start to the last island (for previews and tests). */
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
