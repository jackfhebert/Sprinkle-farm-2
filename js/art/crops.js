// Crop art. Each crop is drawn from a growth value p (0 → 1). Art units: the
// tile is 64 wide, the origin is the centre of the tile top (where the crop is
// planted), and up is negative y.
//
// Growth stages shared by all crops:
//   seed     p < 0.10   seed + twinkle on the mound
//   sprout   0.10–0.40  leaves unfurl
//   growing  0.40–1.00  body rises, candy forms small and pale
//   ready    p = 1      full colour, pop, sway, sparkles
import { CANDY, EARTH, SPRINKLES } from './palette.js';
import { ball, oval, stem, leaf, sparkle, sprinkle, shadow, outline, litFill, gloss, shade, mix, ease, range, hash } from './kit.js';

function seed(ctx, p, t) {
  const k = 1 - range(p, 0.07, 0.12);
  if (k <= 0) return;
  oval(ctx, 0, -2, 3.2 * k, 2.4 * k, CANDY.caramel, { line: 1 });
  sparkle(ctx, 4, -7, 3 * k, t * 4);
}

function sprout(ctx, p, color = EARTH.leaf) {
  const k = ease.back(range(p, 0.08, 0.3));
  const fade = 1 - range(p, 0.38, 0.48);
  if (k <= 0 || fade <= 0) return;
  ctx.globalAlpha = fade;
  stem(ctx, 0, 0, 7 * k, 2.4, color);
  leaf(ctx, 0, -6 * k, 8 * k, -2.5, color);
  leaf(ctx, 0, -6 * k, 8 * k, -0.6, color);
  ctx.globalAlpha = 1;
}

function readySparkles(ctx, t, top, w, n = 3) {
  for (let i = 0; i < n; i++) {
    const ph = t * 2.2 + i * 2.1;
    const x = Math.sin(i * 7.3 + Math.floor(ph / Math.PI) * 1.7) * w;
    const y = top + Math.cos(i * 3.1 + Math.floor(ph / Math.PI)) * w * 0.5;
    sparkle(ctx, x, y, 4, ph);
  }
}

// ── Sprinkle Tree ───────────────────────────────────────────────────────────
function sprinkleTree(ctx, p, t, o) {
  seed(ctx, p, t);
  sprout(ctx, p);
  const g = range(p, 0.25, 1);
  if (g <= 0) return;
  const h = 8 + 26 * ease.out(range(p, 0.25, 0.8));
  const R = 5 + 14 * ease.out(range(p, 0.3, 0.9));
  stem(ctx, 0, 0, h + R * 0.4, 6 + 3 * g, EARTH.bark);
  const cy = -h - R * 0.55;
  const green = mix(EARTH.leaf, EARTH.leafDark, 0.15);
  ball(ctx, -R * 0.62, cy + R * 0.2, R * 0.72, green, { glossy: false });
  ball(ctx, R * 0.62, cy + R * 0.2, R * 0.72, green, { glossy: false });
  ball(ctx, 0, cy - R * 0.2, R * 0.9, EARTH.leaf, { glossy: false });

  // Frosting cap drips over the leaves as the tree matures.
  const f = ease.back(range(p, 0.62, 1));
  if (f > 0) {
    const fr = R * 1.05 * f, top = cy - R * 0.25;
    const pink = mix(CANDY.cream, CANDY.bubblegum, range(p, 0.62, 1));
    ctx.beginPath();
    ctx.moveTo(-fr, top);
    ctx.arc(0, top, fr, Math.PI, 0);
    const drips = [0.42, 0.18, 0.5, 0.15, 0.38];
    for (let i = 0; i < 5; i++) {
      const x0 = fr - (i / 5) * 2 * fr, x1 = fr - ((i + 1) / 5) * 2 * fr;
      const d = drips[i] * fr;
      ctx.bezierCurveTo(x0, top + d * 1.5, x1, top + d * 1.5, x1, top);
    }
    ctx.closePath();
    ctx.fillStyle = litFill(ctx, 0, top - fr * 0.3, fr, pink);
    ctx.fill();
    outline(ctx, pink, 1.5);
    gloss(ctx, 0, top - fr * 0.35, fr * 0.9);
    // Sprinkles pop on at the end.
    const sp = range(p, 0.9, 1);
    for (let i = 0; i < 14 && sp > 0; i++) {
      if (hash(i, 5) > sp) continue;
      const a = Math.PI + 0.25 + hash(i, 1) * (Math.PI - 0.5);
      const rr = fr * (0.25 + 0.65 * hash(i, 2));
      sprinkle(ctx, Math.cos(a) * rr, top + Math.sin(a) * rr * 0.9, 3.6, hash(i, 3) * 6, SPRINKLES[i % SPRINKLES.length]);
    }
  }
  if (o.ready) readySparkles(ctx, t, cy - R, R * 1.3);
}

// ── Donut Bush ─────────────────────────────────────────────────────────────
function donut(ctx, x, y, r, icing, i) {
  if (r <= 0.5) return;
  ball(ctx, x, y, r, '#f0b46a', { glossy: false, line: 1.2 });
  // Icing with a wavy edge.
  ctx.beginPath();
  for (let k = 0; k <= 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const w = r * (0.8 + 0.07 * Math.sin(a * 5 + i));
    k ? ctx.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w) : ctx.moveTo(x + Math.cos(a) * w, y + Math.sin(a) * w);
  }
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, x, y, r, icing);
  ctx.fill();
  // Hole.
  ctx.beginPath();
  ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = shade(EARTH.leafDark, 0.2);
  ctx.fill();
  outline(ctx, '#f0b46a', 1);
  for (let k = 0; k < 6; k++) {
    const a = hash(i, k) * Math.PI * 2, d = r * (0.45 + 0.25 * hash(k, i));
    sprinkle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.32, a * 3, SPRINKLES[(k + i) % SPRINKLES.length]);
  }
  gloss(ctx, x, y, r, 0.6);
}

function donutBush(ctx, p, t, o) {
  seed(ctx, p, t);
  sprout(ctx, p);
  const g = range(p, 0.28, 0.85);
  if (g <= 0) return;
  const R = 5 + 13 * ease.out(g);
  const dark = mix(EARTH.leaf, EARTH.leafDark, 0.5);
  ball(ctx, -R * 0.8, -R * 0.7, R * 0.72, dark, { glossy: false });
  ball(ctx, R * 0.8, -R * 0.7, R * 0.72, dark, { glossy: false });
  ball(ctx, 0, -R * 1.25, R * 0.85, EARTH.leaf, { glossy: false });
  ball(ctx, 0, -R * 0.55, R * 0.75, mix(EARTH.leaf, EARTH.leafDark, 0.25), { glossy: false });
  // Little leaf points so it reads as a bush, not balls.
  for (let i = 0; i < 4; i++) leaf(ctx, (i - 1.5) * R * 0.5, -R * (1.5 + 0.2 * (i % 2)), R * 0.45, -1.57 + (i - 1.5) * 0.5, EARTH.leaf);

  const d = ease.back(range(p, 0.55, 1));
  const icings = [CANDY.strawberry, CANDY.chocolate, CANDY.bubblegum];
  const spots = [[-0.75, -0.85], [0.7, -0.95], [0, -1.55]];
  spots.forEach(([sx, sy], i) => {
    const icing = mix(CANDY.cream, icings[i], range(p, 0.7, 1));
    donut(ctx, sx * R, sy * R, 6.2 * d, icing, i);
  });
  if (o.ready) readySparkles(ctx, t, -R * 1.6, R * 1.2);
}

// ── Gumdrop Flower ─────────────────────────────────────────────────────────
function gumdrop(ctx, w, h, color) {
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.bezierCurveTo(-w / 2, -h * 1.25, w / 2, -h * 1.25, w / 2, 0);
  ctx.quadraticCurveTo(0, h * 0.22, -w / 2, 0);
  ctx.fillStyle = litFill(ctx, 0, -h * 0.4, w * 0.6, color);
  ctx.fill();
  outline(ctx, color, 1.3);
  // Sugar crystals.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let k = 0; k < 4; k++) ctx.fillRect(-w * 0.3 + k * w * 0.18, -h * (0.35 + 0.3 * (k % 2)), 1.1, 1.1);
  gloss(ctx, 0, -h * 0.45, w * 0.5, 0.65);
}

function gumdropFlower(ctx, p, t, o) {
  seed(ctx, p, t);
  sprout(ctx, p, EARTH.leaf);
  const g = range(p, 0.25, 1);
  if (g <= 0) return;
  const h = 6 + 30 * ease.out(range(p, 0.25, 0.75));
  const nod = Math.sin(t * 1.3 + (o.phase || 0)) * 2 * g;
  stem(ctx, 0, 0, h, 3.4, EARTH.leafDark, nod);
  const lk = ease.back(range(p, 0.35, 0.7));
  leaf(ctx, 0, -h * 0.35, 12 * lk, -2.6, EARTH.leaf);
  leaf(ctx, 0, -h * 0.5, 11 * lk, -0.5, EARTH.leaf);

  const hx = nod, hy = -h;
  // Bud closes over the flower until it opens.
  const open = ease.back(range(p, 0.6, 0.95));
  const bud = range(p, 0.35, 0.6) * (1 - range(p, 0.62, 0.75));
  if (bud > 0) oval(ctx, hx, hy - 3, 4.5 * bud + 1, 6 * bud + 1, EARTH.leaf, { glossy: false });
  if (open > 0) {
    const colors = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.grape];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      ctx.save();
      ctx.translate(hx + Math.cos(a - Math.PI / 2) * 6 * open, hy + Math.sin(a - Math.PI / 2) * 6 * open);
      ctx.rotate(a);
      gumdrop(ctx, 9 * open, 8 * open, colors[i]);
      ctx.restore();
    }
    ball(ctx, hx, hy, 6 * open, CANDY.cream);
    if (o.ready) {
      // A happy face, with a blink every few seconds.
      const blink = (t + (o.phase || 0)) % 3.7 < 0.12 ? 0.15 : 1;
      ctx.fillStyle = '#4a2a1e';
      ctx.beginPath();
      ctx.ellipse(hx - 2.1, hy - 0.8, 0.9, 1.3 * blink, 0, 0, Math.PI * 2);
      ctx.ellipse(hx + 2.1, hy - 0.8, 0.9, 1.3 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy + 1, 2, 0.2, Math.PI - 0.2);
      ctx.strokeStyle = '#4a2a1e';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,140,0.5)';
      ctx.beginPath();
      ctx.arc(hx - 3.6, hy + 1.2, 1.2, 0, Math.PI * 2);
      ctx.arc(hx + 3.6, hy + 1.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (o.ready) readySparkles(ctx, t, hy - 8, 16);
}

export const CROPS = [
  { id: 'SPRINKLE_TREE', name: 'Sprinkle Tree', value: 10, color: CANDY.bubblegum, height: 74, draw: sprinkleTree },
  { id: 'DONUT_BUSH', name: 'Donut Bush', value: 25, color: CANDY.strawberry, height: 46, draw: donutBush },
  { id: 'GUMDROP_FLOWER', name: 'Gumdrop Flower', value: 6000, color: CANDY.tangerine, height: 52, draw: gumdropFlower },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/**
 * Draw a crop standing at screen point (x, y) at art scale s.
 * opts: { phase: per-tile sway offset, readyAge: seconds since it became
 * ready (drives the pop), sway: 0..1 }.
 */
export function drawCrop(ctx, crop, x, y, s, p, t, opts = {}) {
  const ready = p >= 1;
  const phase = opts.phase || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const size = Math.max(0.2, range(p, 0.05, 1));
  shadow(ctx, 0, 1, 6 + 12 * size, 3 + 4 * size, 0.25);
  // Gentle sway, stronger the taller the plant has grown.
  const sway = (opts.sway ?? 1) * Math.sin(t * 1.6 + phase) * 0.045 * size;
  ctx.rotate(sway);
  // Squash-and-stretch pop when it ripens.
  if (ready && opts.readyAge != null && opts.readyAge < 1.2) {
    const a = opts.readyAge;
    const k = Math.sin(a * 16) * Math.exp(-a * 5) * 0.22;
    ctx.scale(1 - k, 1 + k);
  }
  crop.draw(ctx, Math.min(1, p), t, { ready, phase });
  ctx.restore();
}
