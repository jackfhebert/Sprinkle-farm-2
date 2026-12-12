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
    for (const lx of [-17, -6, 6, 17]) {
      ctx.fillStyle = CANDY.licorice;
      ctx.fillRect(lx - 1, -12, 2, 12);
    }
    const bounce = Math.abs(Math.sin(t * 3));
    const sag = (1 - bounce) ** 6 * 3;
    oval(ctx, 0, -13, 22, 6, CANDY.sky, { glossy: false, line: 1.2 });
    oval(ctx, 0, -13 + sag * 0.3, 17, 4 + sag * 0.3, CANDY.bubblegum, { glossy: false, line: 1 });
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
    ctx.restore();
  },

  /** Rocket boots on a little stand, flames flickering. */
  boots(ctx, t) {
    box(ctx, -18, -7, 36, 7, 2, EARTH.stone, 1.1);
    for (const bx of [-8, 8]) {
      // Flames under each boot.
      const f = 0.8 + Math.sin(t * 18 + bx) * 0.2;
      poly(ctx, [[bx - 4, -12], [bx, -12 + 9 * f], [bx + 4, -12]], CANDY.tangerine, 0.8);
      poly(ctx, [[bx - 2, -12], [bx, -12 + 5 * f], [bx + 2, -12]], CANDY.lemon, 0.6);
      // Boot: leg, foot, a red rocket fin and a silver nozzle.
      box(ctx, bx - 4.5, -33, 9, 17, 2.5, C.boot, 1.1);
      oval(ctx, bx + 3, -15, 7, 3.6, C.boot, { line: 1.1 });
      ctx.fillStyle = EARTH.stone;
      ctx.fillRect(bx - 3, -13.5, 6, 2);
      poly(ctx, [[bx - 4.5, -30], [bx - 9, -22], [bx - 4.5, -22]], CANDY.cherry, 0.8);
      ctx.fillStyle = CANDY.gold;
      ctx.fillRect(bx - 4.5, -29, 9, 2.2);
    }
    sparkle(ctx, 0, -36, 2.4, t, CANDY.cream);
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
