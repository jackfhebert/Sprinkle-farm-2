// Moflins: palm-sized, guinea-pig-shaped balls of long soft fur with two
// little shiny eyes peeking out, no legs to be seen. They breathe, wiggle
// and hop when they shuffle along. Four colours.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH } from './palette.js';
import { shadow, shade, mix, hash, sparkle } from './kit.js';

const TAU = Math.PI * 2;

/** Fur colour for each moflin. */
export const MOFLIN_FUR = Object.freeze({
  silver: mix(EARTH.stone, '#ffffff', 0.4),
  gold: mix(CANDY.vanilla, CANDY.caramel, 0.35),
  pink: mix(CANDY.bubblegum, '#ffffff', 0.3),
  blue: mix(CANDY.sky, '#ffffff', 0.3),
});

/** Points along a quadratic curve. */
function curve(x0, y0, cx, cy, x1, y1, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = 1 - u;
    pts.push([v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1]);
  }
  return pts;
}

/** One silky strand: thick at the root, tapering to a fine tip. */
function strand(ctx, pts, w, color, taper = 0.9) {
  const n = pts.length - 1;
  const left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n, i + 1)];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    const half = (w / 2) * (1 - (i / n) * taper);
    const nx = -dy / len * half, ny = dx / len * half;
    left.push([pts[i][0] + nx, pts[i][1] + ny]);
    right.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (const [x, y] of left) ctx.lineTo(x, y);
  for (let i = n; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

// Fur strands, worked out once: where each sits on the body (as fractions of
// the body's size) and how it varies. Those far from the face come first, so
// the fur nearer the face lies over them, as real fur does.
const FUR = (() => {
  const out = [];
  const add = (i, a, rr, edge) => out.push({ i, a, rr, edge, j: hash(i, 7), k: hash(i, 9) });
  for (let i = 0; i < 230; i++) add(i, hash(i, 1) * TAU, Math.sqrt(hash(i, 2)) * 0.9, false);
  for (let i = 0; i < 70; i++) add(300 + i, (i / 70) * TAU + hash(i, 5) * 0.1, 0.9 + hash(i, 6) * 0.08, true);
  const face = [0.55, 0.1];
  const dist = (f) => Math.hypot(Math.cos(f.a) * f.rr - face[0], Math.sin(f.a) * f.rr - face[1]);
  return out.sort((p, q) => dist(q) - dist(p));
})();

/**
 * A moflin sitting at (x, y) (its ground point) at scale s, facing dir.
 * opts: { color (silver, gold, pink or blue), hop 0..1 (mid-shuffle),
 * dir (1 right, -1 left), phase (so a few don't all breathe together) }.
 * Drawn like the real thing: a low, guinea-pig-shaped ball of long frosted
 * fur (darker at the roots, pale at the tips) that swirls out from the face,
 * a paler tummy, and two tiny shiny bead eyes peeking out of the fluff.
 */
export function drawMoflin(ctx, x, y, s, t, opts = {}) {
  const fur = MOFLIN_FUR[opts.color] ?? MOFLIN_FUR.silver;
  const ph = opts.phase ?? 0;
  const hop = opts.hop ?? 0;
  const dir = opts.dir ?? 1;
  const lift = Math.sin(hop * Math.PI) * 7;
  shadow(ctx, x, y, 22 * s * (1 - hop * 0.25), 5.5 * s, 0.28 * (1 - hop * 0.4));
  ctx.save();
  ctx.translate(x, y - lift * s);
  ctx.scale(s * dir, s);
  // Breathing (a slow swell), and now and then a little wiggle.
  const breath = Math.sin(t * 2.2 + ph) * 0.03;
  const wq = ((t + ph * 3) % 7) / 7;
  const wiggle = wq < 0.1 ? Math.sin((wq / 0.1) * TAU * 2) * 0.05 : 0;
  ctx.rotate(wiggle);
  ctx.scale(1 + breath, 1 - breath * 1.2);
  const rx = 22, ry = 13.5, cy = -13;
  const root = shade(fur, 0.16), mid = shade(fur, -0.05), tip = shade(fur, -0.4);

  // A soft fuzzy halo, so the outline reads as fluff, not a hard edge.
  for (let k = 3; k >= 1; k--) {
    ctx.fillStyle = shade(fur, 0.05 * k);
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.ellipse(0, cy + 0.5, rx + k * 1.6, ry + k * 1.4, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The body under the fur: rounded, lit from the top-left, a paler tummy.
  const body = ctx.createRadialGradient(-6, cy - 7, 2, 0, cy, rx * 1.2);
  body.addColorStop(0, shade(fur, -0.2));
  body.addColorStop(0.6, shade(fur, 0.08));
  body.addColorStop(1, shade(fur, 0.32));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, cy, rx, ry, 0, 0, TAU);
  ctx.fill();

  // Long frosted fur, swirling out from the face and swaying a little.
  const fx = rx * 0.55, fy = cy + ry * 0.1; // the face
  const gust = hop * 2.5;
  for (const f of FUR) {
    const px = Math.cos(f.a) * f.rr * rx, py = cy + Math.sin(f.a) * f.rr * ry;
    // Fur lies back along the body: away from the face, bent round the curve
    // of the body (towards its outline's tangent) and drooping a little.
    let dx = px - fx, dy = py - fy;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    const nx = Math.cos(f.a) / rx, ny = Math.sin(f.a) / ry, nl = Math.hypot(nx, ny);
    const out = (dx * nx + dy * ny) / nl; // how much it points out of the body
    const flat = f.rr * f.rr * 0.8;
    dx -= (nx / nl) * out * flat; dy -= (ny / nl) * out * flat;
    const dl = Math.hypot(dx, dy) || 1;
    dx /= dl; dy /= dl;
    const len = Math.min(9, 2.5 + d * 0.3) * (0.8 + f.j * 0.4) * (f.edge ? 0.75 : 1);
    const sw = Math.sin(t * 1.7 + f.i * 0.37 + ph) * 0.5 * (d / rx);
    const tx = px + dx * len + sw, ty = py + dy * len + 1 + gust * (d / rx);
    const cxp = px + dx * len * 0.55, cyp = py + dy * len * 0.55 - 0.6;
    const pts = curve(px - dx * 1.5, py - dy * 1.5, cxp, cyp, tx, ty, 6);
    // Light from the top-left; the tummy is paler; soft streaks strand to strand.
    const lit = (-Math.cos(f.a) - Math.sin(f.a)) * 0.5 * f.rr; // -0.7 .. 0.7
    const belly = Math.sin(f.a) > 0.55 && f.rr > 0.6 ? -0.15 : 0;
    const streak = (f.k - 0.5) * 0.14;
    const w = (f.edge ? 1.5 : 1.9) + f.j * 0.9;
    strand(ctx, pts, w, shade(root, -lit * 0.25 + streak), 0.6);
    strand(ctx, pts.slice(2), w * 0.8, shade(mid, -lit * 0.3 + belly + streak), 0.6);
    ctx.globalAlpha = 0.85;
    strand(ctx, pts.slice(4), w * 0.6, shade(tip, -lit * 0.12 + belly * 0.5), 0.5);
    ctx.globalAlpha = 1;
  }

  // A soft sheen on the top-left.
  const sheen = ctx.createRadialGradient(-7, cy - 8, 0, -7, cy - 8, 13);
  sheen.addColorStop(0, 'rgba(255,255,255,0.32)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(-7, cy - 8, 13, 7, -0.3, 0, TAU);
  ctx.fill();

  // The face: a paler swirl of short fur round two tiny bead eyes.
  const halo = ctx.createRadialGradient(fx, fy - 1, 0, fx, fy - 1, 8);
  halo.addColorStop(0, shade(fur, -0.4));
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(fx, fy - 1, 8, 6.5, 0, 0, TAU);
  ctx.fill();
  const blink = ((t + ph * 2) % 4.5) > 4.35;
  // The far eye (smaller, a little hidden) then the near one.
  for (const [ex, ey, r] of [[fx + 7.5, fy - 2.5, 1.6], [fx, fy - 1, 2.4]]) {
    if (blink) {
      ctx.strokeStyle = CANDY.licorice;
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - r, ey);
      ctx.quadraticCurveTo(ex, ey + r * 0.5, ex + r, ey);
      ctx.stroke();
      continue;
    }
    const g = ctx.createRadialGradient(ex - r * 0.3, ey - r * 0.3, 0, ex, ey, r);
    g.addColorStop(0, mix(CANDY.licorice, '#ffffff', 0.18));
    g.addColorStop(1, CANDY.licorice);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - r * 0.35, ey - r * 0.4, r * 0.38, 0, TAU);
    ctx.fill();
  }
  // A faint blush.
  const c = ctx.createRadialGradient(fx + 2, fy + 3.5, 0, fx + 2, fy + 3.5, 4);
  c.addColorStop(0, 'rgba(255,111,156,0.28)');
  c.addColorStop(1, 'rgba(255,111,156,0)');
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.ellipse(fx + 2, fy + 3.5, 4, 2.5, 0, 0, TAU);
  ctx.fill();
  // A few wisps falling over the eyes.
  for (let k = 0; k < 4; k++) {
    const wx = fx - 4 + k * 3.5;
    const pts = curve(wx - 3, fy - 9, wx + 1, fy - 6, wx + 2 + Math.sin(t * 2 + k + ph) * 0.4, fy - 2.5 - (k % 2), 5);
    strand(ctx, pts, 1.8, shade(fur, -0.35 + (k % 2) * 0.15));
  }
  ctx.restore();
  // A happy sparkle now and then.
  if (((t * 0.7 + ph) % 3) < 0.35) sparkle(ctx, x + 16 * s * dir, y - 32 * s, 5 * s, t * 6, CANDY.cream);
}

/** The glow on the ground round a moflin: where crops are worth more. (r: radius in px.) */
export function drawMoflinGlow(ctx, x, y, rx, ry, color, t) {
  const fur = MOFLIN_FUR[color] ?? MOFLIN_FUR.silver;
  const pulse = 0.85 + 0.15 * Math.sin(t * 2);
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, 'rgba(255,255,255,0.16)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.08)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = shade(fur, 0.1);
  ctx.globalAlpha = 0.5 * pulse;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.lineDashOffset = -t * 8;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * pulse, ry * pulse, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}
