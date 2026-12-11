// Art for the second wave of candy disasters: the Cotton Candy Tornado, the
// Chocolate Flood, Marshmallow Meteors, the Giant Hungry Snail (and its
// lettuce), the Soda Volcano and its bubbles, the Bubblegum Blob, the
// Gingerbread Robot (also a friendly helper for a day), the Sprinkle
// Blizzard's snow, Lollipop Lightning clouds, and the Dino Egg and the baby
// dino that hatches out of it (and follows the farmer around as a pet).
//
// Friendly faces only: nothing scary. Sizes are in art units (a tile is 64
// wide); callers pass the scale s. Tile messes take the tile's screen rect.
import { ball, oval, outline, gloss, shadow, shade, sparkle, mix, rrect, sprinkle, leaf } from './kit.js';
import { CANDY, EARTH, SPRINKLES } from './palette.js';
import { eyes, smile, meter } from './disasters.js';

const TAU = Math.PI * 2;

/**
 * Where to tap each kind of thing, in art units above its ground point:
 * up (how high its middle is) and r (how far from there still counts).
 * Falling meteors and flying bubbles add their height (see heightOf).
 */
/**
 * How big each disaster is drawn, times its plain size. These are meant to
 * be huge, towering over the farm like a proper movie monster.
 */
export const SIZE = Object.freeze({
  tornado: 2.6, meteor: 3.2, snail: 3, volcano: 3.2, bubble: 2.2, robot: 3.6, cloud: 2.4, egg: 3.6, dino: 3.4,
});
const CLOUD_UP = 190;
const tap = (kind, up, r) => ({ up: up * (SIZE[kind] ?? 1), r: r * (SIZE[kind] ?? 1) });
export const TAPS = Object.freeze({
  tornado: tap('tornado', 60, 44),
  robot: tap('robot', 50, 31),
  dino: tap('dino', 23, 28),
  meteor: tap('meteor', 0, 21),
  bubble: tap('bubble', 0, 22),
  cloud: { up: CLOUD_UP, r: 46 * SIZE.cloud },
});
export const METEOR_SKY = 240;     // how high a meteor starts, in art units
export const BUBBLE_ARC = 130;     // how high a soda bubble flies

/** How high a target is drawn above its ground spot (art units). */
export function heightOf(target) {
  if (target.kind === 'meteor') return 14 + (target.fall ?? 0) * METEOR_SKY;
  if (target.kind === 'bubble') return 18 + (target.arc ?? 0) * BUBBLE_ARC;
  return TAPS[target.kind]?.up ?? 30;
}

// ---- Cotton Candy Tornado --------------------------------------------------------------

/** A swirly pink-and-blue cotton candy twister with a happy face. held: crops spinning in it. */
export function drawTornado(ctx, x, y, s0, t, opts = {}) {
  const s = s0 * SIZE.tornado;
  const hits = opts.hits ?? 0;
  const need = opts.need ?? 10;
  const slow = 1 - (hits / need) * 0.6;
  shadow(ctx, x, y, 26 * s, 8 * s, 0.28);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const layers = 9;
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1);
    const yy = -6 - k * 100;
    const r = 6 + k * k * 34;
    const sway = Math.sin(t * 3 * slow + k * 3) * (4 + k * 10);
    const color = i % 2 ? CANDY.bubblegum : CANDY.sky;
    oval(ctx, sway, yy, r, 5 + r * 0.25, mix(color, '#ffffff', 0.25), { glossy: false, line: 1 });
    // Fluffy puffs around the edge, spinning.
    for (let j = 0; j < 3; j++) {
      const a = t * 6 * slow + j * 2.1 + i;
      ball(ctx, sway + Math.cos(a) * r, yy + Math.sin(a) * r * 0.25, 3 + k * 4, mix(color, '#ffffff', 0.45), { glossy: false, line: 0.6 });
    }
  }
  // Crops whirling around inside.
  const held = opts.held ?? 0;
  for (let i = 0; i < Math.min(held, 6); i++) {
    const a = t * 5 * slow + (i / 6) * TAU;
    const yy = -30 - i * 11;
    ball(ctx, Math.cos(a) * (10 + i * 3), yy + Math.sin(a) * 4, 4, SPRINKLES[i % SPRINKLES.length], { glossy: true, line: 0.8 });
  }
  const fy = -70 + Math.sin(t * 2) * 2;
  const fx = Math.sin(t * 3 * slow + 2) * 10;
  eyes(ctx, fx, fy, 7, 4, t, hits >= need - 2);
  smile(ctx, fx, fy + 12, 6, true);
  ctx.restore();
  meter(ctx, x, y - 122 * s, s0, hits, need, CANDY.bubblegum);
}

// ---- Tile messes -----------------------------------------------------------------------

/**
 * The flat part of a mess, drawn on the ground over a tile (screen rect r):
 * a chocolate flood, sticky soda, and the slimy patch under goo.
 */
export function drawMessGround(ctx, r, mess, left, t) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  ctx.save();
  if (mess === 'flood') {
    // A flat pool of melted chocolate filling the tile top.
    rrect(ctx, r.x + r.w * 0.02, r.y + r.h * 0.04, r.w * 0.96, r.h * 0.92, Math.min(r.w, r.h) * 0.18);
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, CANDY.chocolate);
    g.addColorStop(1, CANDY.darkChocolate);
    ctx.fillStyle = g;
    ctx.fill();
    // Ripples.
    ctx.strokeStyle = mix(CANDY.chocolate, '#ffffff', 0.35);
    ctx.lineWidth = Math.max(1, r.w * 0.025);
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.6 + i * 0.5 + (r.x % 7) * 0.1) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.ellipse(cx + r.w * 0.1, cy, r.w * 0.14 * (1 + k * 1.6), r.h * 0.1 * (1 + k * 1.6), 0, 0, TAU);
      ctx.stroke();
    }
  } else if (mess === 'sticky') {
    ctx.beginPath();
    ctx.ellipse(cx, cy + r.h * 0.05, r.w * 0.4, r.h * 0.36, 0, 0, TAU);
    ctx.fillStyle = mix(CANDY.tangerine, CANDY.caramel, 0.4);
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.9 + i * 0.25) % 1;
      const bx = cx + Math.sin(i * 2.4) * r.w * 0.22;
      const by = cy + Math.cos(i * 1.7) * r.h * 0.15 - k * r.h * 0.1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1, r.w * 0.035 * (0.6 + k)), 0, TAU);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  } else if (mess === 'goo') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, r.w * 0.36, r.h * 0.3, 0, 0, TAU);
    ctx.fillStyle = mix(CANDY.cream, '#ffffff', 0.4);
    ctx.globalAlpha = 0.8;
    ctx.fill();
  } else if (mess === 'trail') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, r.w * 0.18, r.h * 0.12, 0, 0, TAU);
    ctx.fillStyle = mix(CANDY.mint, '#ffffff', 0.5);
    ctx.globalAlpha = 0.45;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The upright part of a mess, standing on ground point (x, y): a snow heap,
 * a blob of bubblegum, a squashed marshmallow. left: work still to do.
 */
export function drawMessPile(ctx, x, y, s, mess, left, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (mess === 'snow') {
    const k = left >= 2 ? 1 : 0.65;
    oval(ctx, 0, -6 * k, 24 * k, 12 * k, '#ffffff', { glossy: false, line: 1 });
    ball(ctx, -8 * k, -14 * k, 10 * k, '#ffffff', { glossy: false, line: 1 });
    ball(ctx, 7 * k, -16 * k, 12 * k, '#ffffff', { glossy: false, line: 1 });
    // Sprinkles all over the snow.
    for (let i = 0; i < 8; i++) sprinkle(ctx, Math.sin(i * 3.1) * 16 * k, -8 * k - Math.abs(Math.cos(i * 1.9)) * 16 * k, 4, i * 1.3, SPRINKLES[i % SPRINKLES.length]);
  } else if (mess === 'blob') {
    const wob = Math.sin(t * 4 + x * 0.1) * 2;
    oval(ctx, 0, -10, 22 + wob, 14 - wob * 0.5, CANDY.bubblegum);
    ball(ctx, 14, -18 - wob, 6, CANDY.bubblegum, { glossy: false, line: 1 });
    eyes(ctx, -2, -14, 5, 3, t + x);
    smile(ctx, -2, -6, 4);
  } else if (mess === 'goo') {
    oval(ctx, 0, -5, 16, 7, mix(CANDY.cream, '#ffffff', 0.5), { glossy: false, line: 1 });
    oval(ctx, 2, -9, 9, 6, mix(CANDY.cream, CANDY.caramel, 0.2), { glossy: true, line: 1 });
    if (left >= 2) ball(ctx, -8, -8, 4, '#ffffff', { glossy: false, line: 0.8 });
  }
  ctx.restore();
}

/** Messes that stand up (so they're depth-sorted with crops). */
export const PILE_MESSES = new Set(['snow', 'blob', 'goo']);

// ---- Marshmallow Meteors ---------------------------------------------------------------

/** A marshmallow falling on ground point (x, y); fall: 1 just appeared … 0 landing. */
export function drawMeteor(ctx, x, y, s0, t, fall) {
  const s = s0 * SIZE.meteor;
  // A growing target ring on the ground shows where it'll land.
  ctx.save();
  ctx.globalAlpha = 0.35 + (1 - fall) * 0.4;
  ctx.beginPath();
  ctx.ellipse(x, y, 18 * s * (1.4 - fall * 0.6), 7 * s * (1.4 - fall * 0.6), 0, 0, TAU);
  ctx.strokeStyle = CANDY.strawberry;
  ctx.lineWidth = Math.max(1.5, 2.5 * s);
  ctx.setLineDash([4 * s, 4 * s]);
  ctx.stroke();
  ctx.restore();
  const h = 14 + fall * METEOR_SKY;
  ctx.save();
  ctx.translate(x + fall * 40 * s0, y - h * s0);
  ctx.scale(s, s);
  // A toasty sparkly tail.
  for (let i = 1; i <= 5; i++) {
    ctx.globalAlpha = 0.5 - i * 0.08;
    ball(ctx, i * 6, -i * 9, 9 - i, i % 2 ? CANDY.tangerine : CANDY.lemon, { glossy: false, line: 0 });
  }
  ctx.globalAlpha = 1;
  ctx.rotate(Math.sin(t * 6) * 0.15);
  rrect(ctx, -12, -10, 24, 20, 8);
  ctx.fillStyle = mix(CANDY.cream, '#ffffff', 0.6);
  ctx.fill();
  outline(ctx, CANDY.cream, 1.4);
  ctx.beginPath();
  ctx.ellipse(0, -10, 12, 4, 0, 0, TAU);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  outline(ctx, CANDY.cream, 1);
  eyes(ctx, 0, -1, 4, 2.5, t);
  smile(ctx, 0, 5, 3);
  ctx.restore();
}

// ---- Giant Hungry Snail ----------------------------------------------------------------

/** A big, slow, smiley snail with a swirly lollipop shell. fed/need: lettuces eaten. */
export function drawSnail(ctx, x, y, s0, t, opts = {}) {
  const s = s0 * SIZE.snail / 1.3;
  const dir = opts.dir ?? 1;
  const full = (opts.fed ?? 0) >= (opts.need ?? 4);
  shadow(ctx, x, y, 30 * s, 8 * s, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * 1.3 * dir, s * 1.3);
  const creep = Math.sin(t * 2.5) * 2;
  // Body.
  ctx.beginPath();
  ctx.moveTo(-28, -2);
  ctx.quadraticCurveTo(-30, -12, -16, -12);
  ctx.lineTo(18 + creep, -14);
  ctx.quadraticCurveTo(30 + creep, -16, 30 + creep, -4);
  ctx.quadraticCurveTo(30 + creep, 0, 20, 0);
  ctx.lineTo(-24, 0);
  ctx.closePath();
  ctx.fillStyle = CANDY.lime;
  ctx.fill();
  outline(ctx, CANDY.lime, 1.4);
  // Head and stalk eyes.
  ball(ctx, 24 + creep, -22, 9, CANDY.lime, { glossy: false, line: 1.2 });
  for (const dx of [-3, 5]) {
    ctx.beginPath();
    ctx.moveTo(24 + creep + dx * 0.6, -28);
    ctx.lineTo(24 + creep + dx, -40 + Math.sin(t * 3 + dx) * 2);
    ctx.strokeStyle = shade(CANDY.lime, 0.2);
    ctx.lineWidth = 2;
    ctx.stroke();
    ball(ctx, 24 + creep + dx, -41 + Math.sin(t * 3 + dx) * 2, 3.5, '#ffffff', { glossy: false, line: 0.8 });
    ball(ctx, 25 + creep + dx, -41 + Math.sin(t * 3 + dx) * 2, 1.6, CANDY.licorice, { glossy: false, line: 0 });
  }
  smile(ctx, 28 + creep, -18, 3.5, !full);
  // The shell: a swirly lollipop.
  ball(ctx, -4, -30, 20, CANDY.strawberry, { glossy: false });
  ctx.beginPath();
  for (let a = 0; a < TAU * 2.6; a += 0.2) {
    const rr = 1.5 + a * 1.05;
    const px = -4 + Math.cos(a + t * 0.5) * rr;
    const py = -30 + Math.sin(a + t * 0.5) * rr;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  gloss(ctx, -10, -38, 12);
  ctx.restore();
  meter(ctx, x, y - 70 * s * 1.3, s0, opts.fed ?? 0, opts.need ?? 4, CANDY.lime);
}

/** A crunchy lettuce laid out for the snail. */
export function drawLettuce(ctx, x, y, s, t) {
  shadow(ctx, x, y, 12 * s, 4 * s, 0.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (let i = 0; i < 6; i++) leaf(ctx, 0, -4, 14, -Math.PI / 2 + (i - 2.5) * 0.5 + Math.sin(t * 2 + i) * 0.05, i % 2 ? EARTH.leaf : CANDY.lime);
  ball(ctx, 0, -6, 6, CANDY.pistachio, { glossy: false, line: 1 });
  ctx.restore();
}

// ---- Soda Volcano ----------------------------------------------------------------------

/** A little fizzy soda volcano with a bottle-cap rim. */
export function drawVolcano(ctx, x, y, s0, t, opts = {}) {
  const s = s0 * SIZE.volcano;
  shadow(ctx, x, y, 34 * s, 10 * s, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-20, -18, -12, -40);
  ctx.lineTo(12, -40);
  ctx.quadraticCurveTo(20, -18, 34, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -40, 0, 0);
  g.addColorStop(0, CANDY.caramel);
  g.addColorStop(1, CANDY.chocolate);
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, CANDY.chocolate, 1.4);
  // Fizz running down the sides.
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 10, -40);
    ctx.quadraticCurveTo(sx * 14, -28, sx * 12, -20 + Math.sin(t * 3 + sx) * 3);
    ctx.strokeStyle = mix(CANDY.tangerine, '#ffffff', 0.3);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  oval(ctx, 0, -40, 13, 4, CANDY.cherry, { glossy: false, line: 1.2 });
  // A fountain of foam and bubbles on top.
  for (let i = 0; i < 6; i++) {
    const k = (t * 1.5 + i / 6) % 1;
    ctx.globalAlpha = 1 - k;
    ball(ctx, Math.sin(i * 2.2 + t) * 8 * k, -44 - k * 36, 3 + (1 - k) * 3, '#ffffff', { glossy: false, line: 0.6 });
  }
  ctx.globalAlpha = 1;
  eyes(ctx, 0, -24, 6, 3.5, t);
  smile(ctx, 0, -14, 5, true);
  ctx.restore();
  if (opts.need) meter(ctx, x, y - 96 * s0 * SIZE.volcano / 1.4 * 1.1, s0, opts.popped ?? 0, opts.need, CANDY.tangerine);
}

/** A fizzy soda bubble flying through the air (ground point x, y; arc: 0..1 height). */
export function drawBubble(ctx, x, y, s0, t, arc) {
  const s = s0 * SIZE.bubble;
  shadow(ctx, x, y, 8 * s, 3 * s, 0.15);
  const h = 18 + arc * BUBBLE_ARC;
  ctx.save();
  ctx.translate(x, y - h * s0);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, TAU);
  const g = ctx.createRadialGradient(-3, -4, 1, 0, 0, 11);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, mix(CANDY.tangerine, '#ffffff', 0.5));
  g.addColorStop(1, CANDY.tangerine);
  ctx.fillStyle = g;
  ctx.globalAlpha = 0.9;
  ctx.fill();
  ctx.globalAlpha = 1;
  outline(ctx, CANDY.tangerine, 1.2);
  sparkle(ctx, -4, -4, 3, t * 6, '#ffffff');
  ctx.restore();
}

// ---- Gingerbread Robot -----------------------------------------------------------------

/**
 * A giant gingerbread robot with icing trim and ROBOT_BUTTONS gumdrop
 * buttons down its front. glow: which button glows now (-1 none);
 * pressed: how many are done. friendly: the small helper version.
 */
export function drawRobot(ctx, x, y, s0, t, opts = {}) {
  const friendly = Boolean(opts.friendly);
  const s = s0 * (friendly ? 0.7 : SIZE.robot);
  const step = Math.sin(t * (friendly ? 8 : 4));
  shadow(ctx, x, y, 22 * s, 7 * s, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (opts.dir || 1), s);
  if (opts.sleep) ctx.translate(0, 2);
  const body = CANDY.cookie;
  const icing = '#ffffff';
  // Legs (stomping), arms, body, head.
  rrect(ctx, -12, -16 + Math.max(0, step) * -3, 9, 16, 3); ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.2);
  rrect(ctx, 3, -16 + Math.max(0, -step) * -3, 9, 16, 3); ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.2);
  ctx.save(); ctx.translate(-16, -44); ctx.rotate(0.3 + step * 0.25); rrect(ctx, -4, 0, 8, 20, 4); ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.2); ctx.restore();
  ctx.save(); ctx.translate(16, -44); ctx.rotate(-0.3 - step * 0.25); rrect(ctx, -4, 0, 8, 20, 4); ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.2); ctx.restore();
  rrect(ctx, -16, -50, 32, 36, 7);
  ctx.fillStyle = body;
  ctx.fill();
  outline(ctx, body, 1.5);
  // Icing zigzag trim.
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) ctx.lineTo(-13 + i * 3.25, -46 + (i % 2) * 3);
  ctx.strokeStyle = icing;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The buttons.
  const need = opts.need ?? 4;
  for (let i = 0; i < need; i++) {
    const by = -38 + i * 6.5;
    const done = i < (opts.pressed ?? 0);
    const lit = i === opts.glow;
    const color = done ? CANDY.mint : lit ? CANDY.lemon : [CANDY.cherry, CANDY.sky, CANDY.grape, CANDY.tangerine][i % 4];
    if (lit) { ctx.save(); ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 20); ball(ctx, 0, by, 6, CANDY.lemon, { glossy: false, line: 0 }); ctx.restore(); }
    ball(ctx, 0, by, lit ? 3.6 : 2.8, color, { glossy: true, line: 0.8 });
  }
  // Head with antenna.
  rrect(ctx, -13, -72, 26, 22, 8);
  ctx.fillStyle = body;
  ctx.fill();
  outline(ctx, body, 1.5);
  ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(0, -80); ctx.strokeStyle = shade(body, 0.4); ctx.lineWidth = 1.5; ctx.stroke();
  ball(ctx, 0, -82, 3, friendly ? CANDY.mint : CANDY.cherry, { glossy: true, line: 0.8 });
  if (opts.sleep) eyes(ctx, 0, -64, 5, 2.5, t, true);
  else {
    // Icing-ring eyes.
    for (const dx of [-5, 5]) { ctx.beginPath(); ctx.arc(dx, -64, 3.2, 0, TAU); ctx.fillStyle = icing; ctx.fill(); ball(ctx, dx + 0.6, -63.6, 1.5, CANDY.licorice, { glossy: false, line: 0 }); }
  }
  ctx.beginPath();
  ctx.arc(0, -60, 5, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.strokeStyle = icing;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ball(ctx, -9, -59, 1.8, CANDY.bubblegum, { glossy: false, line: 0 });
  ball(ctx, 9, -59, 1.8, CANDY.bubblegum, { glossy: false, line: 0 });
  ctx.restore();
  if (!friendly) meter(ctx, x, y - 92 * s, s0, opts.pressed ?? 0, need, CANDY.mint);
}

// ---- Lollipop Lightning Storm ----------------------------------------------------------

/** A cloud: grumpy-cute grey-grape storm cloud, or (rain) a happy sky-blue rain cloud. */
export function drawCloud(ctx, x, y, s0, t, opts = {}) {
  const rain = Boolean(opts.rain);
  const h = CLOUD_UP;
  const s = s0 * SIZE.cloud;
  shadow(ctx, x, y, 30 * s, 9 * s, rain ? 0.12 : 0.22);
  if (rain) {
    ctx.save();
    ctx.strokeStyle = CANDY.sky;
    ctx.lineWidth = Math.max(1, 1.8 * s);
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const k = (t * 2.2 + i * 0.37) % 1;
      const dx = (i / 9 - 0.5) * 50 * s;
      const yy = y - (h - 10) * s0 + k * (h - 10) * s0;
      ctx.globalAlpha = 0.8 - k * 0.5;
      ctx.beginPath();
      ctx.moveTo(x + dx, yy);
      ctx.lineTo(x + dx - 2 * s, yy + 8 * s);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y - (h + Math.sin(t * 1.5 + x) * 3) * s0);
  ctx.scale(s, s);
  const c = rain ? mix(CANDY.sky, '#ffffff', 0.45) : mix(CANDY.grape, EARTH.stone, 0.45);
  ball(ctx, -18, 4, 14, c, { glossy: false, line: 1.2 });
  ball(ctx, 18, 4, 14, c, { glossy: false, line: 1.2 });
  ball(ctx, -6, -6, 18, c, { glossy: false, line: 1.2 });
  ball(ctx, 10, -4, 15, c, { glossy: false, line: 1.2 });
  oval(ctx, 0, 8, 28, 9, c, { glossy: false, line: 0 });
  eyes(ctx, 0, 0, 7, 3.5, t, false);
  if (rain) smile(ctx, 0, 8, 5, true);
  else {
    // A little lollipop-striped lightning bolt peeking out underneath.
    ctx.beginPath();
    ctx.moveTo(-2, 14); ctx.lineTo(4, 14); ctx.lineTo(0, 22); ctx.lineTo(5, 22); ctx.lineTo(-4, 34); ctx.lineTo(-1, 25); ctx.lineTo(-5, 25); ctx.closePath();
    ctx.fillStyle = CANDY.lemon;
    ctx.fill();
    outline(ctx, CANDY.lemon, 1);
    ctx.beginPath();
    ctx.moveTo(-4, 9); ctx.quadraticCurveTo(0, 7, 4, 9);
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** A zigzag lollipop lightning bolt from (x, top) down to (x2, y), fading with k 0..1. */
export function drawBolt(ctx, x, top, x2, y, s, k) {
  ctx.save();
  ctx.globalAlpha = 1 - k;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const q = i / 6;
    pts.push([x + (x2 - x) * q + (i % 2 ? 8 : -8) * s * (i && i < 6 ? 1 : 0), top + (y - top) * q]);
  }
  for (const [w, c] of [[7 * s, CANDY.lemon], [3 * s, '#ffffff']]) {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.strokeStyle = c;
    ctx.lineWidth = Math.max(1, w);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- Dino Egg and baby dino --------------------------------------------------------------

/** The giant speckled candy egg, wobbling more as it gets ready to hatch (k 0..1). */
export function drawEgg(ctx, x, y, s0, t, k = 0) {
  const s = s0 * SIZE.egg / 1.2;
  shadow(ctx, x, y, 18 * s * 1.2, 6 * s * 1.2, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * 1.2, s * 1.2);
  ctx.rotate(Math.sin(t * (6 + k * 14)) * (0.05 + k * 0.2));
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.bezierCurveTo(16, -42, 20, -10, 18, -6);
  ctx.bezierCurveTo(16, 2, -16, 2, -18, -6);
  ctx.bezierCurveTo(-20, -10, -16, -42, 0, -42);
  ctx.fillStyle = mix(CANDY.mint, '#ffffff', 0.5);
  ctx.fill();
  outline(ctx, CANDY.mint, 1.5);
  const spots = [[-8, -28, 3.5, CANDY.grape], [6, -34, 3, CANDY.strawberry], [9, -16, 4, CANDY.lemon], [-9, -12, 3, CANDY.sky], [0, -22, 2.5, CANDY.tangerine]];
  for (const [sx, sy, r, c] of spots) ball(ctx, sx, sy, r, c, { glossy: false, line: 0.6 });
  gloss(ctx, -6, -32, 10);
  if (k > 0.5) {
    // A crack appears.
    ctx.beginPath();
    ctx.moveTo(-14, -22); ctx.lineTo(-7, -18); ctx.lineTo(-2, -24); ctx.lineTo(4, -18); ctx.lineTo(10, -23); ctx.lineTo(15, -19);
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();
}

/** A baby candy dino: round, green, spotty, with a half-shell hat. pet: smaller and calm. */
export function drawDino(ctx, x, y, s0, t, opts = {}) {
  const s = s0 * (opts.pet ? 0.65 : SIZE.dino);
  const dir = opts.dir || 1;
  const run = opts.still ? 0 : Math.abs(Math.sin(t * (opts.pet ? 8 : 12)));
  const hop = (opts.hop ?? 0) * 14;
  shadow(ctx, x, y, 16 * s, 5 * s, 0.25);
  ctx.save();
  ctx.translate(x, y - (run * 3 + hop) * s);
  ctx.scale(s * dir, s);
  const c = opts.color ?? CANDY.lime;
  // Tail, legs, body, head.
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.quadraticCurveTo(-24, -12, -28, -4 + Math.sin(t * 8) * 2); ctx.quadraticCurveTo(-20, -6, -8, -6); ctx.closePath();
  ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.2);
  oval(ctx, -6, -3, 4, 4, shade(c, 0.12), { glossy: false, line: 1 });
  oval(ctx, 6, -3, 4, 4, shade(c, 0.12), { glossy: false, line: 1 });
  oval(ctx, 0, -13, 13, 11, c);
  oval(ctx, 2, -11, 7, 6, CANDY.vanilla, { glossy: false, line: 0.8 });
  // Spikes down its back.
  for (let i = 0; i < 4; i++) ball(ctx, -10 + i * 5, -24 + Math.abs(i - 1.5) * 1.5, 2.5, CANDY.strawberry, { glossy: false, line: 0.6 });
  ball(ctx, 10, -28, 10, c);
  eyes(ctx, 12, -30, 3.2, 2.4, t);
  smile(ctx, 14, -24, 3, !opts.pet);
  ball(ctx, 6, -25, 1.6, CANDY.bubblegum, { glossy: false, line: 0 });
  // Bit of eggshell still on its head.
  ctx.beginPath();
  ctx.moveTo(2, -35); ctx.lineTo(5, -40); ctx.lineTo(8, -36); ctx.lineTo(11, -41); ctx.lineTo(14, -36); ctx.lineTo(17, -40); ctx.lineTo(19, -34);
  ctx.quadraticCurveTo(10, -31, 2, -35);
  ctx.fillStyle = mix(CANDY.mint, '#ffffff', 0.5);
  ctx.fill();
  outline(ctx, CANDY.mint, 1);
  ctx.restore();
  if (!opts.pet && opts.need) meter(ctx, x, y - 50 * s, s0, opts.catches ?? 0, opts.need, CANDY.lime);
}

/** Pet dino colours: each pet a different candy colour. */
export const PET_COLORS = [CANDY.lime, CANDY.grape, CANDY.sky];
