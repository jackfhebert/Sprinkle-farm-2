// Art for the silly candy disasters: the Gumdrop UFO (and its tractor beam),
// Sugarquake cracks (and the treasure chest under one), the Gummy Monster
// and the gummy statue it leaves behind. Friendly faces only: nothing scary.
// Sizes are in art units (a tile is 64 wide); callers pass the scale s.
import { ball, oval, outline, gloss, shadow, shade, sparkle } from './kit.js';
import { CANDY, EARTH } from './palette.js';

/** How big the UFO and the monster are drawn, and where to tap them (art units above the ground point). */
export const UFO_SIZE = 8;
export const MONSTER_SIZE = 7;
/** How high the UFO hovers over the ground, in art units (it's huge, but stays on screen). */
export const UFO_HOVER = 250;
export const UFO_TAP = { up: UFO_HOVER, r: 34 * UFO_SIZE };
export const MONSTER_TAP = { up: 42 * MONSTER_SIZE, r: 36 * MONSTER_SIZE };

export function eyes(ctx, x, y, gap, r, t, sleepy = false) {
  for (const dx of [-gap, gap]) {
    if (sleepy) {
      ctx.beginPath();
      ctx.arc(x + dx, y, r, 0.15, Math.PI - 0.15);
      ctx.strokeStyle = CANDY.licorice;
      ctx.lineWidth = r * 0.45;
      ctx.lineCap = 'round';
      ctx.stroke();
      continue;
    }
    const blink = Math.sin(t * 1.7 + dx) > 0.97 ? 0.15 : 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x + dx, y, r, r * blink, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CANDY.licorice;
    ctx.beginPath(); ctx.ellipse(x + dx + r * 0.15, y + r * 0.1, r * 0.55, r * 0.55 * blink, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function smile(ctx, x, y, w, open = false) {
  ctx.beginPath();
  ctx.arc(x, y - w * 0.6, w, 0.25 * Math.PI, 0.75 * Math.PI);
  if (open) { ctx.closePath(); ctx.fillStyle = CANDY.berryRed; ctx.fill(); }
  ctx.strokeStyle = CANDY.licorice;
  ctx.lineWidth = Math.max(1, w * 0.3);
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * The Gumdrop UFO hovering over ground point (x, y). opts: beam (0..1, how
 * far through beaming up a crop), hit (0..1 just bonked), hits/need for the
 * little bonk meter.
 */
export function drawUfo(ctx, x, y, s0, t, opts = {}) {
  const s = s0 * UFO_SIZE;
  const hover = (UFO_HOVER + Math.sin(t * 3) * 8) / UFO_SIZE;
  shadow(ctx, x, y, 22 * s, 7 * s, 0.25);
  if (opts.beam > 0) {
    // A soft lemon tractor beam with rising sparkles.
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.12 * Math.sin(t * 12);
    const g = ctx.createLinearGradient(0, y - hover * s, 0, y);
    g.addColorStop(0, CANDY.lemon);
    g.addColorStop(1, CANDY.cream);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y - (hover - 4) * s);
    ctx.lineTo(x + 9 * s, y - (hover - 4) * s);
    ctx.lineTo(x + 24 * s, y);
    ctx.lineTo(x - 24 * s, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      const k = (t * 1.6 + i / 4) % 1;
      sparkle(ctx, x + Math.sin(i * 2.3 + t * 3) * 10 * s * (1 - k), y - k * (hover - 8) * s, 3 * s, t * 5 + i, '#ffffff');
    }
  }
  ctx.save();
  ctx.translate(x, y - hover * s);
  const wob = opts.hit > 0 ? Math.sin(opts.hit * Math.PI * 6) * 0.25 * opts.hit : Math.sin(t * 2) * 0.05;
  ctx.rotate(wob);
  ctx.scale(s, s);
  // Glass dome with a little gumdrop pilot inside.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ball(ctx, 0, -8, 13, CANDY.sky, { glossy: false });
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-8, -2); ctx.quadraticCurveTo(-7, -15, 0, -16); ctx.quadraticCurveTo(7, -15, 8, -2); ctx.closePath();
  ctx.fillStyle = CANDY.lime;
  ctx.fill();
  outline(ctx, CANDY.lime, 1.2);
  eyes(ctx, 0, -9, 3, 2, t);
  gloss(ctx, -2, -12, 12, 0.6);
  // The saucer: a big strawberry gumdrop rim with sugar dots and lights.
  oval(ctx, 0, 0, 30, 9, CANDY.strawberry, { glossy: false });
  oval(ctx, 0, -2, 24, 5, CANDY.bubblegum, { glossy: false, line: 1 });
  const lights = [CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape, CANDY.tangerine];
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.1 + (i / 6) * 0.8);
    const on = Math.floor(t * 6 + i) % 2 === 0;
    ball(ctx, Math.cos(a) * -26, 2 + Math.sin(a) * 4, 2.3, on ? lights[i % lights.length] : CANDY.cream, { glossy: false, line: 0.8 });
  }
  ctx.restore();
  meter(ctx, x, y + 16 * s0, s0, opts.hits ?? 0, opts.need ?? 10, CANDY.strawberry);
}

/** A row of little dots: how many bonks (or gummies) so far, out of need. */
export function meter(ctx, x, y, s, have, need, color) {
  if (!have) return;
  const r = Math.max(2.2, 3 * s);
  const gap = r * 2.6;
  const x0 = x - ((need - 1) * gap) / 2;
  for (let i = 0; i < need; i++) {
    ctx.beginPath();
    ctx.arc(x0 + i * gap, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i < have ? color : 'rgba(255,255,255,0.85)';
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.35);
    ctx.strokeStyle = shade(color, 0.45);
    ctx.stroke();
  }
}

/**
 * A Sugarquake crack on a tile top (screen rect r). left: how much mending is
 * still to do (1..3); fewer zigzags as it gets mended. chest: peeking out.
 */
export function drawCrack(ctx, r, left, need, t, chest = false) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const k = left / need;
  ctx.save();
  // Dark chocolate crevice with a caramel glint at the bottom.
  ctx.beginPath();
  const pts = [[-0.46, -0.12], [-0.24, 0.2], [-0.06, -0.2], [0.16, 0.16], [0.46, -0.08]];
  pts.forEach(([px, py], i) => {
    const X = cx + px * r.w;
    const Y = cy + py * r.h * k;
    if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
  });
  for (let i = pts.length - 1; i >= 0; i--) {
    const [px, py] = pts[i];
    ctx.lineTo(cx + px * r.w, cy + py * r.h * k + r.h * 0.26 * k * (1 - Math.abs(px) * 1.4));
  }
  ctx.closePath();
  ctx.fillStyle = CANDY.darkChocolate;
  ctx.fill();
  ctx.lineWidth = Math.max(1, r.w * 0.03);
  ctx.strokeStyle = EARTH.soilDark;
  ctx.stroke();
  if (chest) {
    // A little treasure chest lid peeking out, glinting.
    const w = r.w * 0.34;
    const h = r.h * 0.3;
    ctx.fillStyle = CANDY.caramel;
    ctx.fillRect(cx - w / 2, cy - h * 0.3, w, h);
    ctx.strokeStyle = CANDY.chocolate;
    ctx.lineWidth = Math.max(1, r.w * 0.025);
    ctx.strokeRect(cx - w / 2, cy - h * 0.3, w, h);
    ctx.fillStyle = CANDY.gold;
    ctx.fillRect(cx - w * 0.08, cy - h * 0.3, w * 0.16, h);
    sparkle(ctx, cx + w * 0.4, cy - h * 0.5, r.w * 0.07, t * 4, '#fff7c2');
  }
  // Pebbles of sugar tossed up round the edges.
  ctx.fillStyle = CANDY.cream;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(cx + (i - 1.5) * r.w * 0.22, cy + (i % 2 ? -1 : 1) * r.h * 0.3, Math.max(1, r.w * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  // Mending dots: one hollow ring per tap still needed.
  const rr = Math.max(2.5, r.w * 0.05);
  for (let i = 0; i < left; i++) {
    ctx.beginPath();
    ctx.arc(cx + (i - (left - 1) / 2) * rr * 2.8, r.y - rr * 1.2, rr, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(1, rr * 0.4);
    ctx.strokeStyle = CANDY.chocolate;
    ctx.stroke();
  }
  ctx.restore();
}

/** The Gummy Monster: a big, wobbly, grinning gummy bear-ish blob. */
export function drawMonster(ctx, x, y, s0, t, opts = {}) {
  const s = s0 * MONSTER_SIZE;
  const color = opts.color ?? CANDY.lime;
  const stomp = Math.abs(Math.sin(t * 4));
  const fed = opts.fed ?? 0;
  const need = opts.need ?? 12;
  const chub = 1 + (fed / need) * 0.18;
  shadow(ctx, x, y, 28 * s * chub, 8 * s, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (opts.dir || 1), s);
  ctx.translate(0, -stomp * 3);
  ctx.globalAlpha = 0.95;
  // Feet, body, arms, ears: translucent-looking gummy with a glossy top.
  oval(ctx, -12, -3, 9, 5, shade(color, 0.12), { glossy: false });
  oval(ctx, 12, -3, 9, 5, shade(color, 0.12), { glossy: false });
  oval(ctx, 0, -32, 25 * chub, 28, color);
  oval(ctx, -26 * chub, -36 + Math.sin(t * 4) * 3, 7, 11, color, { glossy: false, rot: 0.5 });
  oval(ctx, 26 * chub, -36 - Math.sin(t * 4) * 3, 7, 11, color, { glossy: false, rot: -0.5 });
  ball(ctx, -16, -66, 8, color, { glossy: false });
  ball(ctx, 16, -66, 8, color, { glossy: false });
  ball(ctx, 0, -58, 19, color);
  oval(ctx, 0, -28, 14 * chub, 13, shade(color, -0.25), { glossy: false, line: 0.8 });
  ctx.globalAlpha = 1;
  eyes(ctx, 0, -62, 7, 4, t);
  smile(ctx, 0, -48, 7, true);
  ball(ctx, -12, -52, 2.5, CANDY.bubblegum, { glossy: false, line: 0.3 });
  ball(ctx, 12, -52, 2.5, CANDY.bubblegum, { glossy: false, line: 0.3 });
  ctx.restore();
  meter(ctx, x, y + 16 * s0, s0, fed, need, CANDY.strawberry);
}

/** The gummy statue a fed-up Gummy Monster curls into, fast asleep. */
export function drawStatue(ctx, x, y, s, t, wobble = 0) {
  const color = CANDY.mint;
  shadow(ctx, x, y, 22 * s, 7 * s, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(Math.sin(wobble * Math.PI * 5) * 0.2 * wobble);
  // Stone-ish pedestal, then the curled-up gummy.
  ctx.beginPath();
  ctx.rect(-16, -9, 32, 9);
  ctx.fillStyle = EARTH.stone;
  ctx.fill();
  outline(ctx, EARTH.stone, 1.2);
  oval(ctx, 0, -22, 19, 14, color);
  ball(ctx, -10, -38, 5, color, { glossy: false });
  ball(ctx, 10, -38, 5, color, { glossy: false });
  ball(ctx, 0, -31, 12, color);
  eyes(ctx, 0, -33, 5, 3, t, true);
  smile(ctx, 0, -25, 4);
  // Zzz.
  ctx.fillStyle = CANDY.grape;
  ctx.font = '800 9px "Baloo 2", system-ui, sans-serif';
  const z = (t * 0.7) % 1;
  ctx.globalAlpha = 1 - z;
  ctx.fillText('z', 14 + z * 8, -42 - z * 14);
  ctx.restore();
}
