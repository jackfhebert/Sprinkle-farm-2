// Crops, tiers 27–36: the ones after Ganache Grove (Plow 101 to 149), for
// farms that have everything else. Same conventions as crops-a.js: the tile
// is 64 wide, the origin is the planting spot, p is growth 0..1.
import { CANDY, EARTH } from './palette.js';
import { ball, oval, stem, leaf, sparkle, gloss, shade, mix, ease, range, paint, poly, tube } from './kit.js';
import { early, readySparkles } from './crop-kit.js';
import { bush } from './crops-a.js';

/** Pale while growing, full colour as it ripens. */
const ripen = (p, color, a = 0.6) => mix(CANDY.cream, color, range(p, a, 1));

/** A soft round glow behind a grand crop (ready only). */
function glow(ctx, x, y, r, rgb = '255,220,120', a = 0.35) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// 27 ── Gummy Bear Bush ──────────────────────────────────────────────────────
function gummyBear(ctx, x, y, k, color, rot) {
  if (k <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = 0.92;
  ball(ctx, -2.6 * k, -6.4 * k, 1.8 * k, color, { glossy: false, line: 1 });
  ball(ctx, 2.6 * k, -6.4 * k, 1.8 * k, color, { glossy: false, line: 1 });
  ball(ctx, -3.6 * k, 3.8 * k, 1.9 * k, color, { glossy: false, line: 1 });
  ball(ctx, 3.6 * k, 3.8 * k, 1.9 * k, color, { glossy: false, line: 1 });
  oval(ctx, 0, 1.2 * k, 4.2 * k, 5 * k, color, { line: 1.1 });
  ball(ctx, 0, -4.2 * k, 3.6 * k, color, { line: 1.1 });
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade(color, 0.55);
  ctx.beginPath();
  ctx.arc(-1.2 * k, -4.6 * k, 0.55 * k, 0, Math.PI * 2);
  ctx.arc(1.2 * k, -4.6 * k, 0.55 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function gummyBearBush(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 0.8);
  if (g <= 0) return;
  const R = 5 + 14 * ease.out(g);
  bush(ctx, R, mix(EARTH.leaf, CANDY.lime, 0.2));
  const k = ease.back(range(p, 0.55, 1));
  const colors = [CANDY.cherry, CANDY.lemon, CANDY.lime, CANDY.tangerine, CANDY.grape];
  [[-0.9, -0.9, -0.3], [0.85, -1, 0.3], [0, -1.7, 0], [-0.35, -0.45, -0.15], [0.45, -0.5, 0.2]].forEach(([dx, dy, r], i) => {
    gummyBear(ctx, dx * R, dy * R, k * (i > 2 ? 0.8 : 1), ripen(p, colors[i]), r + Math.sin(t * 2 + i) * 0.08);
  });
  if (o.ready) readySparkles(ctx, t, -R * 2, R * 1.4);
}

// 28 ── Rock Candy Crystal ───────────────────────────────────────────────────
function crystalStick(ctx, x, h, k, color, lean, i) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(lean);
  stem(ctx, 0, 0, h + 4, 1.6, CANDY.peanut);
  const n = 5;
  for (let j = 0; j < n; j++) {
    const y = -h * 0.3 - (j / (n - 1)) * h * 0.7;
    const s = (5.5 - j * 0.5) * k;
    if (s <= 0.3) continue;
    const a = (i + j) * 0.9;
    poly(ctx, [[-s, y], [-s * 0.4, y - s * 1.1], [s * 0.6, y - s * 0.9], [s, y + s * 0.2], [s * 0.2, y + s]].map(([px, py]) => {
      const dx = px, dy = py - y;
      return [dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)];
    }), mix(color, '#ffffff', (j % 2) * 0.25), 1);
  }
  ctx.restore();
}

export function rockCandyCrystal(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 0.85);
  if (g <= 0) return;
  const h = 12 + 34 * ease.out(g);
  const k = ease.back(range(p, 0.45, 1));
  ctx.globalAlpha = 0.95;
  crystalStick(ctx, -9, h * 0.75, k * 0.85, ripen(p, CANDY.sky), -0.25, 1);
  crystalStick(ctx, 9, h * 0.8, k * 0.85, ripen(p, CANDY.bubblegum), 0.25, 2);
  crystalStick(ctx, 0, h, k, ripen(p, CANDY.grape), 0, 0);
  ctx.globalAlpha = 1;
  if (o.ready) {
    sparkle(ctx, -6, -h * 0.9, 3, t * 3);
    readySparkles(ctx, t, -h - 6, 16, 3);
  }
}

// 29 ── Ice Cream Cone Tree ──────────────────────────────────────────────────
function cone(ctx, x, y, k, scoop, i) {
  if (k <= 0.05) return;
  const w = 4.6 * k, h = 10 * k;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  paint(ctx, CANDY.cookie, x, y + h * 0.4, w, 1);
  ctx.strokeStyle = shade(CANDY.cookie, 0.3);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let j = 1; j < 3; j++) {
    ctx.moveTo(x - w + j * w * 0.6, y);
    ctx.lineTo(x + (j - 1.5) * w * 0.2, y + h * 0.8);
  }
  ctx.stroke();
  ball(ctx, x, y - 2.6 * k, 5 * k, scoop);
  if (i % 2 === 0) ball(ctx, x + 1 * k, y - 7.4 * k, 1.5 * k, CANDY.cherry, { line: 0.8 });
}

export function iceCreamConeTree(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 0.85);
  if (g <= 0) return;
  const h = 10 + 22 * ease.out(g);
  const R = 5 + 13 * ease.out(range(p, 0.3, 0.85));
  stem(ctx, 0, 0, h + R * 0.3, 5, EARTH.bark);
  const cy = -h - R * 0.4;
  ball(ctx, -R * 0.7, cy + R * 0.2, R * 0.72, EARTH.leafDark, { glossy: false });
  ball(ctx, R * 0.7, cy + R * 0.2, R * 0.72, EARTH.leafDark, { glossy: false });
  ball(ctx, 0, cy - R * 0.25, R * 0.9, EARTH.leaf, { glossy: false });
  const k = ease.back(range(p, 0.55, 1));
  const flavours = [CANDY.strawberry, CANDY.mint, CANDY.vanilla, CANDY.chocolate];
  [[-0.75, 0.1], [0.75, 0.15], [0, -0.7], [-0.1, 0.55]].forEach(([dx, dy], i) => {
    cone(ctx, dx * R, cy + dy * R, k * (i === 3 ? 0.8 : 1), ripen(p, flavours[i]), i);
  });
  if (o.ready) readySparkles(ctx, t, cy - R * 1.2, R * 1.3);
}

// 30 ── Bubblegum Balloon ────────────────────────────────────────────────────
export function bubblegumBalloon(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 0.8);
  if (g <= 0) return;
  // Low leaves, then three thin strings up to floating bubbles.
  const lk = ease.back(range(p, 0.25, 0.6));
  leaf(ctx, 0, -2, 11 * lk, -2.8, EARTH.leaf);
  leaf(ctx, 0, -2, 11 * lk, -0.35, EARTH.leaf);
  const k = ease.back(range(p, 0.5, 1));
  const tones = [CANDY.bubblegum, CANDY.strawberry, mix(CANDY.bubblegum, CANDY.grape, 0.4)];
  [[-11, 30, 7.5], [10, 34, 8], [0, 46, 9.5]].forEach(([bx, bh, r], i) => {
    const h = bh * ease.out(g);
    const x = bx * ease.out(g) + Math.sin(t * 1.4 + i * 2) * 1.6;
    const y = -h + Math.sin(t * 1.8 + i) * 1.2;
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(x * 0.3, -h * 0.5, x, y + r * k); }, EARTH.leafDark, 1.2);
    if (k <= 0.05) return;
    ctx.globalAlpha = 0.9;
    ball(ctx, x, y, r * k, ripen(p, tones[i], 0.5));
    ctx.globalAlpha = 1;
    // The little knot at the bottom.
    ball(ctx, x, y + r * k, 1.4 * k, ripen(p, tones[i], 0.5), { glossy: false, line: 0.8 });
  });
  if (o.ready) readySparkles(ctx, t, -48, 18);
}

// 31 ── Candy Corn Stalk ─────────────────────────────────────────────────────
function candyCorn(ctx, x, y, k, rot, p) {
  if (k <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const w = 4.2 * k, h = 9 * k;
  const band = (a, b, color) => {
    const wa = w * (1 - a), wb = w * (1 - b);
    ctx.beginPath();
    ctx.moveTo(-wa, h * 0.5 - a * h);
    ctx.lineTo(-wb, h * 0.5 - b * h);
    ctx.lineTo(wb, h * 0.5 - b * h);
    ctx.lineTo(wa, h * 0.5 - a * h);
    ctx.closePath();
    paint(ctx, color, 0, h * 0.5 - (a + b) * h * 0.5, w, 0.9);
  };
  band(0, 0.4, ripen(p, CANDY.lemon));
  band(0.4, 0.75, ripen(p, CANDY.tangerine));
  band(0.75, 1, '#ffffff');
  ctx.restore();
}

export function candyCornStalk(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 0.85);
  if (g <= 0) return;
  const h = 12 + 42 * ease.out(g);
  stem(ctx, 0, 0, h, 4.4, mix(EARTH.leaf, CANDY.lime, 0.3));
  const lk = ease.out(range(p, 0.25, 0.75));
  for (const [y, a, len] of [[-h * 0.2, -2.6, 16], [-h * 0.35, -0.5, 17], [-h * 0.6, -2.4, 14], [-h * 0.75, -0.7, 13]]) {
    leaf(ctx, 0, y, len * lk, a, mix(EARTH.leaf, CANDY.lime, 0.3));
  }
  // A cob of candy corn on each side, in the husk.
  const k = ease.back(range(p, 0.55, 1));
  for (const [s, y] of [[-1, -h * 0.5], [1, -h * 0.65]]) {
    ctx.save();
    ctx.translate(s * 3, y);
    ctx.rotate(s * 0.45);
    leaf(ctx, 0, 6, 15 * k, -1.57 - s * 0.25, mix(EARTH.leaf, CANDY.vanilla, 0.4));
    for (let j = 0; j < 3; j++) candyCorn(ctx, 0, -j * 8 * k, k * 1.05, 0, p);
    ctx.restore();
  }
  candyCorn(ctx, 0, -h - 4 * k, k, 0, p);
  if (o.ready) readySparkles(ctx, t, -h - 8, 16);
}

// 32 ── Cupcake Clover ───────────────────────────────────────────────────────
function cupcake(ctx, x, y, k, frosting, i) {
  if (k <= 0.05) return;
  const w = 5.5 * k, h = 6 * k;
  ctx.beginPath();
  ctx.moveTo(x - w, y - h);
  ctx.lineTo(x + w, y - h);
  ctx.lineTo(x + w * 0.75, y);
  ctx.lineTo(x - w * 0.75, y);
  ctx.closePath();
  const paper = [CANDY.sky, CANDY.lemon, CANDY.mint][i % 3];
  paint(ctx, paper, x, y - h * 0.5, w, 1);
  ctx.strokeStyle = shade(paper, 0.3);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let j = -2; j <= 2; j++) { ctx.moveTo(x + j * w * 0.36, y - h); ctx.lineTo(x + j * w * 0.28, y); }
  ctx.stroke();
  // A swirl of frosting, three puffs high, and a cherry.
  ball(ctx, x, y - h - 1.5 * k, 5.6 * k, frosting, { glossy: false, line: 1.1 });
  ball(ctx, x, y - h - 5.2 * k, 4 * k, frosting, { glossy: false, line: 1.1 });
  ball(ctx, x, y - h - 8.2 * k, 2.4 * k, frosting, { line: 1 });
  ball(ctx, x + 0.6 * k, y - h - 11 * k, 1.6 * k, CANDY.cherry, { line: 0.8 });
}

export function cupcakeClover(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 0.8);
  if (g <= 0) return;
  // Three-leaf clovers fanned out low.
  const lk = ease.out(g);
  for (const [a, len] of [[-2.9, 14], [-2.2, 12], [-0.95, 12], [-0.25, 14]]) leaf(ctx, 0, -2, len * lk, a, EARTH.leaf);
  for (const [x, y] of [[-8, -10], [8, -11]]) {
    for (let j = 0; j < 3; j++) ball(ctx, x * lk + Math.cos(j * 2.1) * 3 * lk, y * lk + Math.sin(j * 2.1) * 3 * lk, 3 * lk, EARTH.leafDark, { glossy: false, line: 1 });
  }
  const k = ease.back(range(p, 0.55, 1));
  const tops = [CANDY.bubblegum, CANDY.vanilla, CANDY.grape];
  [[-10, -6, 0.85], [10, -7, 0.85], [0, -14, 1.05]].forEach(([x, y, s], i) => cupcake(ctx, x, y, k * s, ripen(p, tops[i]), i));
  if (o.ready) readySparkles(ctx, t, -34, 16);
}

// 33 ── Chocolate Bamboo ─────────────────────────────────────────────────────
function bambooCane(ctx, x, h, w, color, lean) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(lean);
  const n = Math.max(1, Math.round(h / 9));
  const seg = h / n;
  for (let j = 0; j < n; j++) {
    const y = -j * seg;
    ctx.beginPath();
    ctx.roundRect(-w / 2, y - seg + 0.6, w, seg - 1.2, 1.4);
    paint(ctx, color, 0, y - seg / 2, w, 1);
    // Little chocolate-bar squares on each segment.
    ctx.strokeStyle = shade(color, 0.3);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y - seg + 1.5);
    ctx.lineTo(0, y - 1.5);
    ctx.stroke();
  }
  ctx.restore();
  return -h;
}

export function chocolateBamboo(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 0.85);
  if (g <= 0) return;
  const h = 10 + 42 * ease.out(g);
  const milk = ripen(p, CANDY.chocolate, 0.5);
  bambooCane(ctx, -8, h * 0.7, 5, ripen(p, CANDY.darkChocolate, 0.5), -0.12);
  bambooCane(ctx, 8, h * 0.8, 5, ripen(p, mix(CANDY.chocolate, CANDY.cookie, 0.35), 0.5), 0.12);
  bambooCane(ctx, 0, h, 6, milk, 0);
  const lk = ease.back(range(p, 0.35, 0.75));
  for (const [x, y, a] of [[0, -h * 0.55, -0.4], [0, -h * 0.8, -2.7], [-8, -h * 0.55, -2.6], [8, -h * 0.7, -0.5]]) leaf(ctx, x, y, 11 * lk, a, EARTH.leaf);
  if (ease.back(range(p, 0.6, 1)) > 0.5) {
    // A white-chocolate drizzle on the top segment.
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(-3, -h + 2); ctx.quadraticCurveTo(0, -h + 6, 3, -h + 3); }, CANDY.cream, 1.2);
  }
  if (o.ready) readySparkles(ctx, t, -h - 6, 16);
}

// 34 ── Swirl Pop Palm ───────────────────────────────────────────────────────
function swirlPop(ctx, x, y, r, a, b, spin) {
  if (r <= 0.5) return;
  ball(ctx, x, y, r, a, { glossy: false });
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 0.6, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = b;
  ctx.lineWidth = r * 0.28;
  ctx.beginPath();
  for (let k = 0; k <= 40; k++) {
    const q = k / 40, ang = spin + q * Math.PI * 5, rr = q * r;
    const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr;
    k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  gloss(ctx, x, y, r);
}

export function swirlPopPalm(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 0.85);
  if (g <= 0) return;
  const h = 12 + 34 * ease.out(g);
  // A ringed palm trunk.
  stem(ctx, 0, 0, h, 5.5, EARTH.bark, 3);
  ctx.strokeStyle = shade(EARTH.bark, 0.3);
  ctx.lineWidth = 0.8;
  for (let y = -5; y > -h + 3; y -= 5) {
    ctx.beginPath();
    ctx.moveTo(-2.4 + 3 * (-y / h) ** 2 * 0.6, y);
    ctx.lineTo(2.4 + 3 * (-y / h) ** 2 * 0.6, y - 1);
    ctx.stroke();
  }
  const fk = ease.out(range(p, 0.3, 0.8));
  for (const a of [-2.9, -2.3, -1.6, -0.9, -0.25]) leaf(ctx, 3, -h, 20 * fk, a, EARTH.leaf);
  const k = ease.back(range(p, 0.55, 1));
  const spin = t * 0.8;
  const pops = [[-12, -h + 5, CANDY.grape, CANDY.cream], [14, -h + 6, CANDY.mint, CANDY.cream], [3, -h - 12, CANDY.cherry, '#ffffff']];
  pops.forEach(([x, y, a, b], i) => {
    if (k <= 0.05) return;
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(3, -h); ctx.lineTo(x, y); }, '#ffffff', 1.2);
    swirlPop(ctx, x, y, 6.5 * k * (i === 2 ? 1.2 : 1), ripen(p, a), ripen(p, b, 0.8), spin + i);
  });
  if (o.ready) readySparkles(ctx, t, -h - 18, 18);
}

// 35 ── Gumball Globe ────────────────────────────────────────────────────────
export function gumballGlobe(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 0.85);
  if (g <= 0) return;
  const h = 8 + 16 * ease.out(g);
  const R = 5 + 14 * ease.out(range(p, 0.3, 0.85));
  // A red stand like a gumball machine's, with leaves at its foot.
  const lk = ease.back(range(p, 0.25, 0.6));
  leaf(ctx, -2, -2, 11 * lk, -2.8, EARTH.leaf);
  leaf(ctx, 2, -2, 11 * lk, -0.35, EARTH.leaf);
  stem(ctx, 0, 0, h, 7, CANDY.cherry);
  const cy = -h - R * 0.9;
  // Gumballs first, then the glass over them.
  const k = ease.back(range(p, 0.5, 1));
  const colors = [CANDY.cherry, CANDY.lemon, CANDY.sky, CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.bubblegum];
  for (let i = 0; i < 9; i++) {
    const row = i < 4 ? 0 : i < 7 ? 1 : 2;
    const inRow = row === 0 ? i : row === 1 ? i - 4 : i - 7;
    const across = row === 0 ? 4 : row === 1 ? 3 : 2;
    const x = (inRow - (across - 1) / 2) * R * 0.44;
    const y = cy + R * 0.55 - row * R * 0.4;
    ball(ctx, x, y, R * 0.24 * k, ripen(p, colors[i % colors.length]), { line: 1 });
  }
  ctx.globalAlpha = 0.25;
  ball(ctx, 0, cy, R, CANDY.sky, { glossy: false, line: 1.4 });
  ctx.globalAlpha = 1;
  gloss(ctx, 0, cy, R, 0.9);
  // The lid.
  oval(ctx, 0, cy - R * 0.95, R * 0.35, R * 0.18, CANDY.cherry, { line: 1 });
  if (o.ready) readySparkles(ctx, t, cy - R * 1.1, R * 1.2);
}

// 36 ── Rainbow Cake Tower ───────────────────────────────────────────────────
function star(ctx, x, y, r, color, spin) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = spin - Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  poly(ctx, pts, color, 1.1);
}

export function rainbowCakeTower(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 1);
  if (g <= 0) return;
  const lk = ease.back(range(p, 0.22, 0.6));
  for (const [a, len] of [[-2.9, 15], [-2.4, 12], [-0.75, 12], [-0.25, 15]]) leaf(ctx, 0, -2, len * lk, a, EARTH.leafDark);
  const layers = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape];
  const shown = range(p, 0.3, 0.9) * layers.length;
  const top = -6 - shown * 7;
  if (o.ready) glow(ctx, 0, top + 14, 40, '255,220,120', 0.3);
  let y = -4;
  layers.forEach((c, i) => {
    const k = Math.min(1, Math.max(0, shown - i));
    if (k <= 0) return;
    const w = (24 - i * 3) * ease.back(k), lh = 7 * ease.out(k);
    ctx.beginPath();
    ctx.roundRect(-w / 2, y - lh, w, lh, Math.min(2.5, lh / 2));
    paint(ctx, ripen(p, c, 0.5), 0, y - lh / 2, w / 2, 1.1);
    // A frosting drip line between the layers.
    ctx.fillStyle = CANDY.cream;
    ctx.beginPath();
    ctx.ellipse(0, y - lh, w / 2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    y -= lh;
  });
  const s = ease.back(range(p, 0.85, 1));
  if (s > 0) {
    stem(ctx, 0, y, 6 * s, 1.4, CANDY.cream);
    star(ctx, 0, y - 9 * s, 6 * s, CANDY.gold, Math.sin(t * 1.5) * 0.2);
  }
  if (o.ready) readySparkles(ctx, t, y - 14, 20, 5, CANDY.gold);
}
