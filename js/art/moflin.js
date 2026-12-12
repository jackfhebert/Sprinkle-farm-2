// Moflins: palm-sized balls of soft fur with two little shiny eyes peeking
// out, no legs to be seen. They breathe, wiggle, tilt their heads and hop
// when they shuffle along. Four colours.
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
function strand(ctx, pts, w, color) {
  const n = pts.length - 1;
  const left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n, i + 1)];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    const half = (w / 2) * (1 - (i / n) * 0.9);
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

/**
 * A moflin sitting at (x, y) (its ground point) at scale s. opts: { color
 * (silver, gold, pink or blue), hop 0..1 (mid-shuffle), dir (1 right, -1 left),
 * phase (so a few don't all breathe together) }.
 * Built up like real fur: a soft under-coat, then three layers of long silky
 * strands (darker at the back, lit at the front) parted round the face, a
 * sky-bounce rim light, and glassy eyes peeking out.
 */
export function drawMoflin(ctx, x, y, s, t, opts = {}) {
  const fur = MOFLIN_FUR[opts.color] ?? MOFLIN_FUR.silver;
  const ph = opts.phase ?? 0;
  const hop = opts.hop ?? 0;
  const dir = opts.dir ?? 1;
  const lift = Math.sin(hop * Math.PI) * 7;
  // A soft contact shadow, tinted by the fur, that shrinks as it hops.
  shadow(ctx, x, y, 19 * s * (1 - hop * 0.25), 5.5 * s, 0.28 * (1 - hop * 0.4));
  ctx.save();
  ctx.translate(x, y - lift * s);
  ctx.scale(s * dir, s);
  // Breathing (a slow squash), and now and then a curious head tilt.
  const breath = Math.sin(t * 2.2 + ph) * 0.035;
  const tq = ((t + ph * 3) % 6) / 6;
  const tilt = tq < 0.12 ? Math.sin((tq / 0.12) * Math.PI) * 0.18 : 0;
  ctx.rotate(tilt);
  ctx.scale(1 + breath, 1 - breath);
  const rx = 19, ry = 16, cy = -15;
  const sway = (i) => Math.sin(t * 1.6 + i * 0.9 + ph) * 0.7 + hop * 2.5;

  // Under-coat: a rounded mound, lit from the top-left, darker underneath.
  ctx.beginPath();
  ctx.moveTo(-rx - 1, -1);
  ctx.bezierCurveTo(-rx - 3, cy - ry * 0.9, -rx * 0.55, cy - ry - 2, 0, cy - ry - 1);
  ctx.bezierCurveTo(rx * 0.55, cy - ry - 2, rx + 3, cy - ry * 0.9, rx + 1, -1);
  ctx.quadraticCurveTo(0, 1.5, -rx - 1, -1);
  ctx.closePath();
  const body = ctx.createRadialGradient(-7, cy - 8, 2, 0, cy + 2, rx * 1.5);
  body.addColorStop(0, shade(fur, -0.35));
  body.addColorStop(0.45, fur);
  body.addColorStop(1, shade(fur, 0.38));
  ctx.fillStyle = body;
  ctx.fill();

  // Three layers of strands from the crown, falling round the body.
  const crownX = 1, crownY = cy - ry + 1;
  const LAYERS = [
    { n: 30, spread: 1.12, tone: 0.3, w: 3.2, skipFace: false },
    { n: 26, spread: 1.04, tone: 0.1, w: 2.8, skipFace: true },
    { n: 20, spread: 0.96, tone: -0.12, w: 2.3, skipFace: true },
  ];
  LAYERS.forEach((L, li) => {
    for (let i = 0; i < L.n; i++) {
      const j = hash(i + li * 40, 11);
      let u = -1 + (2 * (i + j * 0.8)) / L.n; // -1 (left) .. 1 (right)
      u = Math.max(-1, Math.min(1, u));
      // The face peeks out through a parting in the front layers.
      if (L.skipFace && u > -0.32 && u < 0.62) continue;
      const au = Math.abs(u);
      const rootX = crownX + u * 7;
      const rootY = crownY + au * au * 5 + j * 2;
      const tipX = u * (rx + 2) * L.spread + sway(i + li * 7) + (j - 0.5) * 2;
      const tipY = -0.5 - (1 - au) * (li === 0 ? 1 : 2.5) + (j - 0.5) * 1.5;
      const ctlX = u * (rx + 5) * L.spread;
      const ctlY = cy - ry * 0.35 + au * 5;
      const pts = curve(rootX, rootY, ctlX, ctlY, tipX, tipY, 9);
      // Light from the top-left: strands on the left and front are brighter.
      const lit = (1 - u) / 2; // 1 on the left
      const tone = L.tone + 0.28 * (0.5 - lit) + (j - 0.5) * 0.12;
      strand(ctx, pts, L.w + j * 0.9, shade(fur, tone));
    }
  });

  // Fine glossy hairs on top, catching the light.
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 14; i++) {
    const j = hash(i, 19);
    const u = -0.95 + (i / 13) * 0.8 + (j - 0.5) * 0.1; // the lit, left side
    ctx.strokeStyle = shade(fur, -0.55);
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(crownX + u * 5, crownY + 1 + Math.abs(u) * 3);
    ctx.quadraticCurveTo(u * (rx + 3), cy - ry * 0.4 + Math.abs(u) * 4, u * (rx - 2) + sway(i), cy + 4 + j * 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // A soft sheen on the top-left, and a cool rim of sky light on the right.
  const sheen = ctx.createRadialGradient(-6, cy - 9, 0, -6, cy - 9, 11);
  sheen.addColorStop(0, 'rgba(255,255,255,0.45)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(-6, cy - 9, 11, 7, -0.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(1, cy + 1, rx + 1, ry, 0, -0.5, 0.75);
  ctx.stroke();

  // The face, in the parting: a soft shadow under the fringe, then the eyes.
  const shy = ctx.createRadialGradient(5, cy - 3, 1, 5, cy - 1, 11);
  shy.addColorStop(0, shade(fur, 0.12));
  shy.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shy;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(5, cy - 1, 11, 7, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  const blink = ((t + ph * 2) % 4.5) > 4.35;
  const look = Math.sin(t * 0.7 + ph) * 0.6;
  for (const ex of [0.5, 9.5]) {
    const ey = cy;
    if (blink) {
      ctx.strokeStyle = CANDY.licorice;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 2.6, ey);
      ctx.quadraticCurveTo(ex, ey + 1.4, ex + 2.6, ey);
      ctx.stroke();
      continue;
    }
    // Glassy: dark on top, glowing up from below, with two catch-lights.
    const g = ctx.createLinearGradient(ex, ey - 3.6, ex, ey + 3.6);
    g.addColorStop(0, CANDY.licorice);
    g.addColorStop(0.6, CANDY.licorice);
    g.addColorStop(1, mix(CANDY.licorice, fur, 0.55));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(ex + look * 0.4, ey, 2.9, 3.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 0.9 + look * 0.4, ey - 1.4, 1.15, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(ex + 1.1 + look * 0.4, ey + 1.5, 0.55, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Rosy cheeks.
  for (const cx of [-4, 14]) {
    const c = ctx.createRadialGradient(cx, cy + 4, 0, cx, cy + 4, 4);
    c.addColorStop(0, 'rgba(255,111,156,0.4)');
    c.addColorStop(1, 'rgba(255,111,156,0)');
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 4, 2.6, 0, 0, TAU);
    ctx.fill();
  }
  // A few wisps of fringe falling over the eyes.
  for (const [fx, d, k] of [[-2.5, -1, 0], [5, 0.6, 1], [12, 1, 2]]) {
    const pts = curve(fx - d * 2, cy - 12, fx + d * 3, cy - 7, fx + d * 1.5 + sway(k) * 0.4, cy - 2.5, 7);
    strand(ctx, pts, 2.2, shade(fur, -0.15 + k * 0.06));
  }
  // A little curl on the crown.
  ctx.strokeStyle = shade(fur, -0.25);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(crownX, crownY + 1);
  ctx.quadraticCurveTo(crownX - 2 + Math.sin(t * 2 + ph), crownY - 7, crownX + 4, crownY - 6);
  ctx.stroke();
  ctx.restore();
  // A happy sparkle now and then.
  if (((t * 0.7 + ph) % 3) < 0.35) sparkle(ctx, x + 15 * s, y - 34 * s, 5 * s, t * 6, CANDY.cream);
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
