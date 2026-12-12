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
  const rx = 18, ry = 14, cy = -13;
  // Fur: a lit body, then soft tufts all round the edge.
  ctx.beginPath();
  ctx.ellipse(0, cy, rx, ry, 0, 0, TAU);
  ctx.fillStyle = litFill(ctx, 0, cy, rx, fur);
  ctx.fill();
  const tufts = 26;
  for (let i = 0; i < tufts; i++) {
    const a = (i / tufts) * TAU;
    const wob = Math.sin(t * 3 + i + ph) * 0.6;
    const tx = Math.cos(a) * (rx - 1), ty = cy + Math.sin(a) * (ry - 1);
    const len = 4 + hash(i, 3) * 3;
    const light = Math.sin(a) < 0 && Math.cos(a) < 0.3; // top-left is lit
    ctx.strokeStyle = light ? shade(fur, -0.25) : shade(fur, 0.22 + 0.1 * hash(i, 4));
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx * 0.88, cy + (ty - cy) * 0.88);
    ctx.lineTo(tx + Math.cos(a) * len + wob, ty + Math.sin(a) * len * 0.8);
    ctx.stroke();
  }
  // A darker soft edge along the bottom, and a fluffy top-left highlight.
  ctx.strokeStyle = shade(fur, 0.35);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, cy, rx + 3, ry + 2.5, 0, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-7, cy - 7, 7, 3.5, -0.5, 0, TAU);
  ctx.fill();
  // Fringe tufts falling over the eyes.
  for (let i = 0; i < 5; i++) {
    const fx = -8 + i * 4 + 4;
    ctx.strokeStyle = shade(fur, i % 2 ? 0.12 : -0.15);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(fx - 1, cy - 9);
    ctx.quadraticCurveTo(fx + 1, cy - 5, fx, cy - 3 + (i % 2));
    ctx.stroke();
  }
  // Two little shiny eyes, peeking out (they blink now and then).
  const blink = ((t + ph * 2) % 4.5) > 4.35;
  for (const ex of [1, 9]) {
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
  ctx.ellipse(-3, cy + 3, 3.5, 2, 0, 0, TAU);
  ctx.fill();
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
