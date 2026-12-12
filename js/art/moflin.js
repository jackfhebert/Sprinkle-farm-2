// Moflins: palm-sized balls of soft fur with two little shiny eyes peeking
// out, no legs to be seen. They breathe, wiggle, tilt their heads and hop
// when they shuffle along. Four colours.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH } from './palette.js';
import { shadow, litFill, shade, mix, hash, sparkle } from './kit.js';

const TAU = Math.PI * 2;

/** Fur colour for each moflin. */
export const MOFLIN_FUR = Object.freeze({
  silver: mix(EARTH.stone, '#ffffff', 0.4),
  gold: mix(CANDY.vanilla, CANDY.caramel, 0.35),
  pink: mix(CANDY.bubblegum, '#ffffff', 0.3),
  blue: mix(CANDY.sky, '#ffffff', 0.3),
});

/**
 * A moflin sitting at (x, y) (its ground point) at scale s. opts: { color
 * (silver, gold, pink or blue), hop 0..1 (mid-shuffle), dir (1 right, -1 left),
 * phase (so a few don't all breathe together) }.
 */
export function drawMoflin(ctx, x, y, s, t, opts = {}) {
  const fur = MOFLIN_FUR[opts.color] ?? MOFLIN_FUR.silver;
  const ph = opts.phase ?? 0;
  const hop = opts.hop ?? 0;
  const dir = opts.dir ?? 1;
  const lift = Math.sin(hop * Math.PI) * 7;
  shadow(ctx, x, y, 17 * s * (1 - hop * 0.2), 5 * s, 0.24);
  ctx.save();
  ctx.translate(x, y - lift * s);
  ctx.scale(s * dir, s);
  // Breathing (a slow squash), and now and then a curious head tilt.
  const breath = Math.sin(t * 2.2 + ph) * 0.04;
  const tq = ((t + ph * 3) % 6) / 6;
  const tilt = tq < 0.12 ? Math.sin((tq / 0.12) * Math.PI) * 0.22 : 0;
  ctx.rotate(tilt);
  ctx.scale(1 + breath, 1 - breath);
  const rx = 19, ry = 15, cy = -14;
  // Fur: a soft cloud of fluff, a darker rim first (the outline), then the
  // fur itself, so the edge is bumpy and soft rather than spiky.
  const puffs = [];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const wob = Math.sin(t * 2.4 + i * 1.7 + ph) * 0.5;
    const r = 4.2 + hash(i, 3) * 1.6;
    let py = cy + Math.sin(a) * (ry - 2.5);
    py = Math.min(py, -r * 0.55); // the bottom sits flat on the ground
    puffs.push([Math.cos(a) * (rx - 2.5) + wob, py, r]);
  }
  const blob = (grow) => {
    ctx.beginPath();
    ctx.ellipse(0, cy, rx - 2, ry - 2 + grow * 0.5, 0, 0, TAU);
    for (const [px, py, r] of puffs) { ctx.moveTo(px + r + grow, py); ctx.arc(px, py, r + grow, 0, TAU); }
  };
  blob(1.4);
  ctx.fillStyle = shade(fur, 0.32);
  ctx.fill();
  blob(0);
  ctx.fillStyle = litFill(ctx, -2, cy - 2, rx + 2, fur);
  ctx.fill();
  // Long silky strands, parted at the crown and draping down the sides.
  ctx.lineCap = 'round';
  const crownX = 1, crownY = cy - ry + 3;
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const k = (Math.floor(i / 2) + 0.5) / 8; // 0 (front) .. 1 (round the side)
    const sway = Math.sin(t * 1.8 + i + ph) * 0.8;
    const ex = side * (4 + k * (rx - 2)) + sway;
    const ey = -2 - (1 - k) * 4;
    const mx = side * (3 + k * rx * 1.05);
    const my = cy - ry * 0.3 + k * 4;
    const lit = side < 0;
    ctx.strokeStyle = lit ? shade(fur, -0.3) : shade(fur, 0.16 + 0.08 * hash(i, 5));
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.6 + hash(i, 7) * 0.8;
    ctx.beginPath();
    ctx.moveTo(crownX + side * 0.5, crownY);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // A soft sheen on the top-left of the fur.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-7, cy - 6, 6.5, 3.2, -0.6, 0, TAU);
  ctx.fill();
  // A little tuft on the crown.
  ctx.strokeStyle = shade(fur, -0.2);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(crownX, crownY + 1);
  ctx.quadraticCurveTo(crownX - 1 + Math.sin(t * 2 + ph), crownY - 6, crownX + 4, crownY - 5);
  ctx.stroke();
  // Two little shiny eyes, peeking out (they blink now and then).
  const blink = ((t + ph * 2) % 4.5) > 4.35;
  for (const ex of [0, 9]) {
    if (blink) {
      ctx.strokeStyle = CANDY.licorice;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - 2.4, cy - 1);
      ctx.lineTo(ex + 2.4, cy - 1);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = CANDY.licorice;
    ctx.beginPath();
    ctx.ellipse(ex, cy - 1, 2.6, 3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 0.8, cy - 2.2, 1, 0, TAU);
    ctx.fill();
  }
  // Rosy cheeks.
  ctx.fillStyle = 'rgba(255,111,156,0.25)';
  ctx.beginPath();
  ctx.ellipse(13, cy + 3, 3.5, 2, 0, 0, TAU);
  ctx.ellipse(-4, cy + 3, 3.5, 2, 0, 0, TAU);
  ctx.fill();
  // A few wisps of fringe falling over the eyes.
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.4;
  for (const [fx, d] of [[-3, -1], [4.5, 1], [11, 1]]) {
    ctx.strokeStyle = shade(fur, 0.12);
    ctx.beginPath();
    ctx.moveTo(fx - d, cy - 10);
    ctx.quadraticCurveTo(fx + d * 2, cy - 6, fx + d, cy - 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // A happy sparkle now and then.
  if (((t * 0.7 + ph) % 3) < 0.35) sparkle(ctx, x + 14 * s, y - 32 * s, 5 * s, t * 6, CANDY.cream);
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
