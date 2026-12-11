// Night critters for the Fox Round-Up: a skunk and an opossum, the same
// size and style as the foxes (art units; y is the ground, they face +x
// unless dir is -1). Silly, never scary.
import { CANDY, EARTH } from './palette.js';
import { ball, oval, shadow, outline, litFill, mix } from './kit.js';

const BLACK = CANDY.licorice;
const WHITE = '#ffffff';
const PINK = CANDY.bubblegum;
const GREY = mix(EARTH.stone, CANDY.licorice, 0.25);
const GREY_DARK = mix(EARTH.stone, CANDY.licorice, 0.5);
const EYE = '#2a1020';

function begin(ctx, x, y, s, dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
}

function legs(ctx, w, color, foot) {
  for (const [lx, off] of [[-8, 0], [8, Math.PI], [-4, Math.PI], [11, 0]]) {
    ctx.save();
    ctx.translate(lx, -7);
    ctx.rotate(Math.sin(w + off) * 0.45);
    ctx.beginPath();
    ctx.roundRect(-2, 0, 4, 7, 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = foot;
    ctx.fillRect(-2, 5, 4, 2);
    ctx.restore();
  }
}

function eye(ctx, x, y, r, t, closed = false) {
  if (closed) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.strokeStyle = EYE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    return;
  }
  const blink = t % 3.1 < 0.12 ? 0.2 : 1;
  ctx.fillStyle = EYE;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.75, r * blink, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.fillRect(x + 0.2, y - r * 0.6, r * 0.45, r * 0.45);
}

/**
 * A skunk: round and black with a white stripe and a huge fluffy striped
 * tail. opts: { dir, walk (phase), spray: tail up high and wiggling, a big
 * proud grin }.
 */
export function drawSkunk(ctx, x, y, s, t, opts = {}) {
  const w = (opts.walk ?? 0) * 8;
  shadow(ctx, x, y, 18 * s, 4.5 * s);
  begin(ctx, x, y, s, opts.dir || 1);
  ctx.translate(0, -Math.abs(Math.sin(w)) * 1.2);
  legs(ctx, w, BLACK, BLACK);
  // The tail: huge, fluffy, black with a white stripe. Straight up to spray.
  ctx.save();
  ctx.translate(-12, -12);
  const wig = opts.spray ? Math.sin(t * 18) * 0.12 : Math.sin(t * 3) * 0.08;
  ctx.rotate((opts.spray ? -1.35 : -0.75) + wig);
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.bezierCurveTo(-10, 12, -32, 8, -30, -6);
  ctx.bezierCurveTo(-28, -16, -8, -10, 0, -4);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -14, -2, 16, BLACK);
  ctx.fill();
  outline(ctx, BLACK, 1.3);
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.bezierCurveTo(-10, 3, -24, 2, -27, -5);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // Body with the white stripe along the back.
  oval(ctx, 0, -12, 14, 8, BLACK, { glossy: true });
  ctx.beginPath();
  ctx.moveTo(-12, -16);
  ctx.quadraticCurveTo(0, -23, 13, -17);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Head.
  ctx.save();
  ctx.translate(14, -17);
  for (const ex of [-4, 3]) ball(ctx, ex, -7, 3, BLACK, { glossy: false, line: 1 });
  ball(ctx, 0, 0, 7.5, BLACK);
  ctx.beginPath();
  ctx.moveTo(-1, -7);
  ctx.quadraticCurveTo(1, -2, 1, 2);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  oval(ctx, 7, 2, 5, 3.4, BLACK, { glossy: false, line: 1 });
  ball(ctx, 11.5, 1.6, 1.8, PINK, { glossy: false, line: 0.6 });
  eye(ctx, 3.5, -2, 1.9, t);
  if (opts.spray) {
    // A big cheeky grin.
    ctx.beginPath();
    ctx.arc(6, 3.5, 2.6, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/**
 * An opossum: grey and round, white face, pink nose, ears and a long bare
 * pink tail. opts: { dir, walk, flop: 0..1 fainted onto its back (feet up,
 * tongue out: very dramatic) }.
 */
export function drawPossum(ctx, x, y, s, t, opts = {}) {
  const w = (opts.walk ?? 0) * 8;
  const flop = Math.max(0, Math.min(1, opts.flop ?? 0));
  shadow(ctx, x, y, 18 * s, 4.5 * s);
  begin(ctx, x, y, s, opts.dir || 1);
  if (flop) {
    // Rolls over onto its back.
    ctx.translate(0, -10);
    ctx.rotate(Math.PI * flop);
    ctx.translate(0, 10 - 6 * flop);
  } else ctx.translate(0, -Math.abs(Math.sin(w)) * 1.2);
  legs(ctx, flop ? t * 0.3 : w, GREY_DARK, PINK);
  // Long bare pink tail with a curl.
  ctx.save();
  ctx.translate(-12, -10);
  ctx.rotate(Math.sin(t * 3) * 0.1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-10, 4, -22, 2, -24, -6);
  ctx.bezierCurveTo(-25, -12, -18, -13, -17, -8);
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  oval(ctx, 0, -12, 14, 8, GREY, { glossy: true });
  ctx.beginPath();
  ctx.ellipse(2, -8.5, 9, 3, 0, 0, Math.PI);
  ctx.fillStyle = mix(GREY, WHITE, 0.5);
  ctx.fill();
  // Head: white face, pink ears and a long pointy snout.
  ctx.save();
  ctx.translate(14, -17);
  for (const ex of [-4, 3]) { ball(ctx, ex, -7, 3.4, GREY_DARK, { glossy: false, line: 1 }); ball(ctx, ex, -7, 1.8, PINK, { glossy: false, line: 0 }); }
  ball(ctx, 0, 0, 7.5, CANDY.cream);
  ctx.beginPath();
  ctx.moveTo(2, -1);
  ctx.quadraticCurveTo(10, 0, 14, 3);
  ctx.quadraticCurveTo(9, 6, 2, 5);
  ctx.closePath();
  ctx.fillStyle = CANDY.cream;
  ctx.fill();
  outline(ctx, CANDY.cream, 1);
  ball(ctx, 14, 3, 1.9, PINK, { glossy: false, line: 0.6 });
  if (flop > 0.6) {
    // Playing possum: eyes squeezed shut, tongue out. So dramatic!
    for (const ex of [1.5, 5.5]) {
      ctx.beginPath();
      ctx.moveTo(ex - 1.4, -3.2); ctx.lineTo(ex + 1.4, -0.8);
      ctx.moveTo(ex + 1.4, -3.2); ctx.lineTo(ex - 1.4, -0.8);
      ctx.strokeStyle = EYE;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ball(ctx, 8, 6.5, 2, CANDY.strawberry, { glossy: false, line: 0.6 });
  } else {
    eye(ctx, 4, -2, 1.9, t + 0.7);
  }
  ctx.restore();
  ctx.restore();
}
