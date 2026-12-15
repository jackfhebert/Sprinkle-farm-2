// Things a Big Table deal leaves on the farm: the Snack Shack, and the silly
// demands the crew talked you into (a solid gold tractor, a pet dragon...).
// Each stands on one tile, like a gummy statue, and wobbles when tapped.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH, CHARACTER as C } from './palette.js';
import { ball, oval, shadow, outline, litFill, shade, rrect, gloss, sparkle, poly } from './kit.js';

/** Every prop, for the art lab and tests. */
export const PROPS = ['shack', 'tractor', 'dragon', 'river', 'rename', 'trampoline', 'boots'];
/** What to call each one, out loud. */
export const PROP_NAMES = { shack: 'A Snack Shack', tractor: 'A gold tractor', dragon: 'A pet dragon', river: 'A chocolate river', rename: 'A new farm name', trampoline: 'A trampoline', boots: 'Rocket boots' };

/**
 * Draw a prop standing at (x, y) (the middle of its tile's ground), at
 * scale s. opts: { wobble 0-1 (just tapped), text (for the rename sign) }.
 */
export function drawProp(ctx, x, y, s, t, prop, opts = {}) {
  const draw = DRAW[prop];
  if (!draw) return;
  const wobble = opts.wobble ?? 0;
  shadow(ctx, x, y, 24 * s, 7 * s, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(Math.sin(wobble * Math.PI * 5) * 0.15 * wobble);
  draw(ctx, t, opts);
  ctx.restore();
}

/** A filled, lit, outlined rounded box. */
function box(ctx, x, y, w, h, r, color, line = 1.3) {
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = litFill(ctx, x + w / 2, y + h / 2, Math.max(w, h) / 2, color);
  ctx.fill();
  outline(ctx, color, line);
}

/** Two shiny eyes and a smile (for the dragon). */
function cuteFace(ctx, x, y, t) {
  const blink = (t * 0.4) % 1 > 0.96 ? 0.25 : 1;
  for (const dx of [-3.6, 3.6]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y, 1.8, 2.3 * blink, 0, 0, Math.PI * 2);
    ctx.fillStyle = CANDY.licorice;
    ctx.fill();
    if (blink === 1) ball(ctx, x + dx - 0.6, y - 0.8, 0.6, CANDY.cream, { glossy: false, line: 0 });
  }
  ctx.beginPath();
  ctx.arc(x, y + 2.5, 2.4, 0.2, Math.PI - 0.2);
  ctx.strokeStyle = CANDY.licorice;
  ctx.lineWidth = 1;
  ctx.stroke();
}

const DRAW = {
  /** A little snack stand: cookie counter, striped awning, lollipops for sale. */
  shack(ctx, t) {
    box(ctx, -19, -22, 38, 22, 3, CANDY.cookie);
    // Planks.
    ctx.strokeStyle = shade(CANDY.cookie, 0.3);
    ctx.lineWidth = 0.8;
    for (const py of [-15, -8]) { ctx.beginPath(); ctx.moveTo(-17, py); ctx.lineTo(17, py); ctx.stroke(); }
    // Posts and awning.
    ctx.fillStyle = CANDY.chocolate;
    ctx.fillRect(-18, -46, 3, 24);
    ctx.fillRect(15, -46, 3, 24);
    ctx.beginPath();
    ctx.moveTo(-23, -40);
    ctx.lineTo(-19, -54);
    ctx.lineTo(19, -54);
    ctx.lineTo(23, -40);
    ctx.closePath();
    ctx.fillStyle = CANDY.cream;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let k = -3; k < 4; k += 2) {
      ctx.beginPath();
      ctx.rect(k * 6.6 - 3.3, -56, 6.6, 18);
      ctx.fillStyle = CANDY.strawberry;
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-23, -40); ctx.lineTo(-19, -54); ctx.lineTo(19, -54); ctx.lineTo(23, -40); ctx.closePath();
    outline(ctx, CANDY.strawberry, 1.2);
    // Scalloped edge.
    for (let k = 0; k < 6; k++) ball(ctx, -19.2 + k * 7.7, -40, 3.8, k % 2 ? CANDY.cream : CANDY.strawberry, { glossy: false, line: 1 });
    // Lollipops and a jar of sweets on the counter.
    for (const [lx, c] of [[-11, CANDY.lime], [-5, CANDY.grape]]) {
      ctx.fillStyle = CANDY.cream;
      ctx.fillRect(lx - 0.6, -30, 1.2, 8);
      ball(ctx, lx, -32, 3.4, c, { line: 1 });
    }
    box(ctx, 4, -32, 10, 10, 3, CANDY.sky, 1);
    for (const [jx, jy, c] of [[7, -26, CANDY.cherry], [11, -26, CANDY.lemon], [9, -29, CANDY.mint]]) ball(ctx, jx, jy, 1.6, c, { glossy: false, line: 0.5 });
    gloss(ctx, 7, -29, 4, 0.5);
    // The sign.
    ctx.fillStyle = CANDY.darkChocolate;
    ctx.font = '800 6.6px "Baloo 2", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SNACKS', 0, -10.5);
    sparkle(ctx, 18, -58, 2.6, t, CANDY.cream);
  },

  /** A solid gold tractor: shiny, sparkly and completely silly. */
  tractor(ctx, t) {
    // Body and cab.
    box(ctx, -20, -25, 30, 14, 4, CANDY.gold);
    box(ctx, 2, -42, 14, 19, 3, CANDY.gold);
    ctx.beginPath();
    ctx.rect(5, -39, 8, 8);
    ctx.fillStyle = litFill(ctx, 9, -35, 6, CANDY.sky);
    ctx.fill();
    outline(ctx, CANDY.sky, 0.9);
    // Exhaust pipe with a puff.
    ctx.fillStyle = CANDY.licorice;
    ctx.fillRect(-15, -36, 3, 11);
    const p = (t * 0.8) % 1;
    ctx.globalAlpha = 1 - p;
    ball(ctx, -13.5 - p * 4, -40 - p * 10, 2.5 + p * 3, CANDY.cream, { glossy: false, line: 0.6 });
    ctx.globalAlpha = 1;
    // Wheels: a big one at the back, a little one at the front.
    for (const [wx, r] of [[10, 11], [-15, 7]]) {
      ball(ctx, wx, -r, r, CANDY.licorice, { glossy: false, line: 1.3 });
      ball(ctx, wx, -r, r * 0.45, CANDY.gold, { line: 1 });
      ctx.strokeStyle = shade(CANDY.licorice, -0.4);
      ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) {
        const a = k * (Math.PI / 3) + t * 0.6;
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(a) * r * 0.62, -r + Math.sin(a) * r * 0.62);
        ctx.lineTo(wx + Math.cos(a) * r * 0.95, -r + Math.sin(a) * r * 0.95);
        ctx.stroke();
      }
    }
    gloss(ctx, -8, -20, 9, 0.7);
    sparkle(ctx, -18, -30, 3.2, t, CANDY.cream);
    sparkle(ctx, 16, -46, 2.6, t + 0.5, CANDY.cream);
  },

  /** A small, friendly pet dragon, puffing little smoke rings. */
  dragon(ctx, t) {
    const breathe = Math.sin(t * 2) * 0.8;
    // Tail curled round the front.
    ctx.beginPath();
    ctx.moveTo(10, -6);
    ctx.quadraticCurveTo(22, -4, 20, -14);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = shade(CANDY.mint, 0.45);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = CANDY.mint;
    ctx.stroke();
    poly(ctx, [[18, -15], [23, -19], [22, -12]], CANDY.grape, 0.8);
    // Wings.
    for (const dir of [-1, 1]) poly(ctx, [[dir * 5, -26], [dir * 19, -40 - breathe], [dir * 15, -28], [dir * 18, -24]], CANDY.grape, 1);
    // Body, tummy and head.
    oval(ctx, 0, -16, 12, 14 + breathe * 0.3, CANDY.mint);
    oval(ctx, 0, -12, 7, 8, CANDY.vanilla, { glossy: false, line: 0.9 });
    ball(ctx, 0, -36, 10, CANDY.mint);
    // Spikes and little horns.
    for (const hx of [-5, 5]) poly(ctx, [[hx - 1.6, -44], [hx * 1.25, -50], [hx + 1.6, -44]], CANDY.lemon, 0.8);
    cuteFace(ctx, 0, -37, t);
    // Feet.
    for (const fx of [-6, 6]) oval(ctx, fx, -2, 4, 2.4, CANDY.mint, { glossy: false, line: 1 });
    // A smoke ring floating up.
    const p = (t * 0.5) % 1;
    ctx.globalAlpha = 0.9 * (1 - p);
    ctx.beginPath();
    ctx.ellipse(8 + p * 6, -44 - p * 16, 3 + p * 3, 2 + p * 2, 0, 0, Math.PI * 2);
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  /** A chocolate river (well, a chocolate pond with a fountain) right on the farm. */
  river(ctx, t) {
    oval(ctx, 0, -5, 23, 9, CANDY.cookie, { glossy: false, line: 1.3 });
    oval(ctx, 0, -6, 19, 6.5, CANDY.chocolate, { glossy: false, line: 1 });
    // Ripples.
    for (let k = 0; k < 2; k++) {
      const p = (t * 0.5 + k * 0.5) % 1;
      ctx.globalAlpha = 1 - p;
      ctx.beginPath();
      ctx.ellipse(0, -6, 4 + p * 13, 1.5 + p * 4.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = shade(CANDY.chocolate, -0.35);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The fountain: a wafer column with chocolate pouring over its top.
    box(ctx, -3, -30, 6, 24, 2, CANDY.peanut, 1);
    oval(ctx, 0, -31, 7, 3, CANDY.chocolate, { line: 1 });
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 5, -31);
      ctx.quadraticCurveTo(dir * 11, -28, dir * 10, -8);
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = CANDY.chocolate;
      ctx.stroke();
    }
    // Splashes and a marshmallow bobbing about.
    const bob = Math.sin(t * 2.2) * 0.8;
    ball(ctx, -11, -7 + bob, 2.6, CANDY.cream, { line: 0.8 });
    const d = (t * 1.6) % 1;
    for (const dir of [-1, 1]) ball(ctx, dir * (10 + d * 3), -9 - Math.sin(d * Math.PI) * 4, 1, CANDY.chocolate, { glossy: false, line: 0 });
  },

  /** A signpost: the farm, renamed after the spokes-helper. */
  rename(ctx, t, opts) {
    const name = String(opts.text || 'Helper').slice(0, 12);
    ctx.fillStyle = litFill(ctx, 0, -20, 20, CANDY.chocolate);
    rrect(ctx, -2, -40, 4, 40, 1.5);
    ctx.fill();
    outline(ctx, CANDY.chocolate, 1);
    const w = Math.max(34, 5.2 * (name.length + 5));
    poly(ctx, [[-w / 2, -48], [w / 2 - 4, -48], [w / 2 + 2, -41], [w / 2 - 4, -34], [-w / 2, -34]], CANDY.cookie, 1.2);
    ctx.fillStyle = CANDY.darkChocolate;
    ctx.font = '800 7.4px "Baloo 2", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${name}-ville`, -1, -41);
    // A bunch of balloons tied on, for the grand renaming.
    const sway = Math.sin(t * 1.5) * 1.5;
    for (const [bx, by, c] of [[-8, -64, CANDY.strawberry], [0, -68, CANDY.lemon], [8, -63, CANDY.sky]]) {
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(bx + sway, by + 5);
      ctx.strokeStyle = shade(CANDY.cream, 0.3);
      ctx.lineWidth = 0.6;
      ctx.stroke();
      oval(ctx, bx + sway, by, 4, 5, c, { line: 0.9 });
    }
  },

  /** A trampoline, with a gumdrop bouncing on it. */
  trampoline(ctx, t) {
    // Splayed licorice legs.
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const lx of [-17, -6, 6, 17]) {
      ctx.moveTo(lx * 0.92, -12);
      ctx.lineTo(lx * 1.08, 0);
    }
    ctx.stroke();
    const bounce = Math.abs(Math.sin(t * 3));
    const sag = (1 - bounce) ** 6 * 3;
    // The rim: peppermint-striped padding.
    oval(ctx, 0, -13, 22, 6.4, CANDY.cream, { glossy: false, line: 1.2 });
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -13, 22, 6.4, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = CANDY.cherry;
    for (let k = 0; k < 12; k += 2) {
      const a0 = (k / 12) * Math.PI * 2, a1 = ((k + 1) / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(Math.cos(a0) * 30, -13 + Math.sin(a0) * 9);
      ctx.lineTo(Math.cos(a1) * 30, -13 + Math.sin(a1) * 9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // The bed, and little springs round its edge.
    oval(ctx, 0, -13 + sag * 0.3, 17, 4 + sag * 0.3, CANDY.sky, { glossy: false, line: 1 });
    ctx.strokeStyle = shade(CANDY.cream, 0.35);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * 17, -13 + Math.sin(a) * (4 + sag * 0.3));
      ctx.lineTo(Math.cos(a) * 20.5, -13 + Math.sin(a) * 5.8);
    }
    ctx.stroke();
    gloss(ctx, -7, -14, 6, 0.35);
    // The gumdrop: up and down, squashing a bit when it lands.
    const y = -16 - bounce * 26;
    const squash = 1 + (1 - bounce) ** 6 * 0.3;
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(squash, 1 / squash);
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-6, -11, 0, -11);
    ctx.quadraticCurveTo(6, -11, 6, 0);
    ctx.closePath();
    ctx.fillStyle = litFill(ctx, 0, -5, 7, CANDY.lime);
    ctx.fill();
    outline(ctx, CANDY.lime, 1);
    gloss(ctx, -1, -6, 5, 0.6);
    // Sugar crystals and a happy face.
    ctx.fillStyle = '#ffffff';
    for (const [sx, sy] of [[-3, -8], [2, -9], [3.5, -4]]) ctx.fillRect(sx, sy, 0.9, 0.9);
    ctx.fillStyle = CANDY.licorice;
    for (const ex of [-2, 2]) ctx.fillRect(ex - 0.5, -5, 1, 1.4);
    ctx.restore();
  },

  /** Rocket boots hovering over a launch pad, flames flickering. */
  boots(ctx, t) {
    // A caramel launch pad with a lemon target ring.
    oval(ctx, 0, -3, 20, 5.5, CANDY.caramel, { glossy: false, line: 1.1 });
    oval(ctx, 0, -3.5, 13, 3.4, CANDY.lemon, { glossy: false, line: 0.8 });
    oval(ctx, 0, -3.6, 6, 1.6, CANDY.cherry, { glossy: false, line: 0.6 });
    const hover = Math.sin(t * 3) * 1.6;
    for (const bx of [-8, 8]) {
      const y0 = hover + (bx > 0 ? 0.8 : 0);
      // Flames pouring down from the nozzle.
      // Soft flickering flames (no outlines, so they glow).
      const f = 0.8 + Math.sin(t * 18 + bx) * 0.2;
      const fy = -12 + y0;
      for (const [c, w, len] of [[CANDY.cherry, 4.2, 11], [CANDY.tangerine, 3.2, 8.5], [CANDY.lemon, 1.9, 5.5]]) {
        ctx.beginPath();
        ctx.moveTo(bx - w, fy);
        ctx.quadraticCurveTo(bx - w * 0.9, fy + len * f * 0.6, bx, fy + len * f);
        ctx.quadraticCurveTo(bx + w * 0.9, fy + len * f * 0.6, bx + w, fy);
        ctx.closePath();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = c;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Boot: candy-red, with white stripes, a gold nozzle and a little fin.
      poly(ctx, [[bx - 4.5, -31 + y0], [bx - 9.5, -21 + y0], [bx - 4.5, -22 + y0]], CANDY.lemon, 0.8);
      box(ctx, bx - 4.5, -35 + y0, 9, 19, 3, CANDY.cherry, 1.1);
      oval(ctx, bx + 3, -16.5 + y0, 7.5, 3.8, CANDY.cherry, { line: 1.1 });
      ctx.fillStyle = '#ffffff';
      for (const sy of [-31, -25]) ctx.fillRect(bx - 4.4, sy + y0, 8.8, 2);
      rrect(ctx, bx - 5.2, -36.5 + y0, 10.4, 3.4, 1.6);
      ctx.fillStyle = CANDY.cream;
      ctx.fill();
      outline(ctx, CANDY.cream, 0.8);
      box(ctx, bx - 3, -14.5 + y0, 6, 2.6, 1, CANDY.gold, 0.8);
    }
    sparkle(ctx, 0, -40, 2.4, t, CANDY.cream);
    sparkle(ctx, 14, -30, 1.8, t + 0.5, CANDY.lemon);
  },
};

/** A music note floating up from a singing helper: (x, y) is where it starts, at scale s. */
export function drawNote(ctx, x, y, s, t, color = CANDY.grape) {
  const p = (t * 0.6) % 1;
  ctx.save();
  ctx.globalAlpha = Math.sin(p * Math.PI);
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(Math.sin(p * 6) * 3, -p * 16);
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.6, 2, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillRect(1.8, -9, 1.1, 9);
  ctx.beginPath();
  ctx.moveTo(2.9, -9);
  ctx.quadraticCurveTo(7, -7, 5.5, -3.5);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}
