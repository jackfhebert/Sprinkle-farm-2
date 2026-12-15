// Art for the third wave of candy disasters (js/game/disasters3.js): five
// giants (a Sky Whale, a Runaway Piñata, a Giant Jelly Bunny, a Sneezy Sugar
// Dragon and a Giant Gumball), five things that fall from the sky (cupcakes,
// jawbreakers, popcorn, donuts, shooting stars), five spills (syrup, whipped
// cream, grape jelly, lemonade, cotton candy fog) and five swarms (gummy bees,
// sugar ants, caterpillars, runaway balloons, candy mice), and the Candy
// Pirates (their ship, gumball cannonballs and the gumballs left behind).
//
// Friendly faces only: nothing scary. Sizes are in art units (a tile is 64
// wide); callers pass the scale s. Tile messes take the tile's screen rect.
import { ball, oval, outline, shadow, shade, sparkle, mix, rrect, sprinkle, poly } from './kit.js';
import { CANDY, EARTH, SPRINKLES } from './palette.js';
import { eyes, smile, meter } from './disasters.js';
import { drawVisitor } from './sea.js';

const TAU = Math.PI * 2;

/** How big each is drawn, times its plain size. Giants tower over the farm. */
export const SIZE3 = Object.freeze({
  whale: 5.5, pinata: 5.5, bunny: 5.5, sneezer: 5.5, gumball: 5,
  cupcakes: 3.6, hail: 3.4, popcorn: 3.4, donuts: 3.8, stars: 3.6,
  bees: 2.4, ants: 2.4, caterpillars: 2.4, balloons: 2.4, mice: 2.4,
  pirates: 1.25, cannonball: 2.4,
});
/** How high the Sky Whale floats (art units, like the UFO). */
export const WHALE_HOVER = 190;
export const DROP_SKY = 420;
/** Bees and balloons fly a little way up. */
export const FLY_UP = { bees: 60, balloons: 110 };
const tap = (kind, up, r) => ({ up: up * SIZE3[kind], r: r * SIZE3[kind] });
/** Where to tap each: up (art units above its ground point) and r (how far still counts). */
export const TAPS3 = Object.freeze({
  whale: { up: WHALE_HOVER + 14 * SIZE3.whale, r: 34 * SIZE3.whale },
  pinata: tap('pinata', 30, 30),
  bunny: tap('bunny', 28, 28),
  sneezer: tap('sneezer', 28, 30),
  gumball: tap('gumball', 24, 26),
  cupcakes: tap('cupcakes', 0, 22), hail: tap('hail', 0, 22), popcorn: tap('popcorn', 0, 22),
  donuts: tap('donuts', 0, 22), stars: tap('stars', 0, 22),
  bees: { up: FLY_UP.bees + 10 * SIZE3.bees, r: 26 * SIZE3.bees },
  ants: tap('ants', 8, 22), caterpillars: tap('caterpillars', 8, 24), mice: tap('mice', 10, 22),
  balloons: { up: FLY_UP.balloons + 28 * SIZE3.balloons, r: 24 * SIZE3.balloons },
  pirates: { up: 45 * SIZE3.pirates, r: 62 * SIZE3.pirates },
  cannonball: { up: 0, r: 20 * SIZE3.cannonball },
});

/** How high a target is drawn above its ground spot (art units). */
export function heightOf3(tg) {
  if (tg.arc !== undefined) return tg.arc;
  if (tg.fall !== undefined) return 14 + tg.fall * DROP_SKY;
  return (TAPS3[tg.kind]?.up ?? 30) + (tg.hop ?? 0) * 30 * (SIZE3[tg.kind] ?? 1);
}

// ---- Candy pirates ---------------------------------------------------------------------

/**
 * The Candy Pirates' ship on ground point (x, y) (out on the sea): the
 * jolly pirate ship from the sea (peppermint sails, a heart on the flag),
 * with a smiling captain in a cherry bandana and a licorice cannon that
 * puffs pink smoke as it fires. opts: dir, hits/need (tap meter), hit
 * (0..1, just tapped: it rocks), fire (0..1, just fired).
 */
export function drawPirates3(ctx, x, y, s0, t, opts = {}) {
  const s = s0 * SIZE3.pirates;
  const dir = opts.dir || 1;
  const hit = opts.hit ?? 0;
  const fire = opts.fire ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(hit * 14) * hit * 0.12);
  drawVisitor(ctx, 'ship', 0, 0, s, t, dir);
  ctx.scale(s * dir, s);
  // The captain, waving from the stern.
  const wave = Math.sin(t * 5) * 0.5;
  ctx.save();
  ctx.translate(-40, -36);
  ctx.strokeStyle = shade(CANDY.vanilla, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -2);
  ctx.lineTo(13 + Math.cos(wave) * 4, -12 - Math.sin(wave + 1) * 4);
  ctx.stroke();
  ball(ctx, 0, -6, 10, CANDY.vanilla, { line: 1.2 });
  // A cherry bandana with a knot.
  ctx.beginPath();
  ctx.arc(0, -8, 10.4, Math.PI * 1.05, Math.PI * 1.95);
  ctx.closePath();
  ctx.fillStyle = CANDY.cherry;
  ctx.fill();
  outline(ctx, CANDY.cherry, 1.1);
  ball(ctx, -10, -12, 2.6, CANDY.cherry, { glossy: false, line: 0.8 });
  for (const [dx, dy] of [[-4, -13], [3, -15]]) ball(ctx, dx, dy, 1.2, '#ffffff', { glossy: false, line: 0 });
  eyes(ctx, 0, -5, 3.6, 1.6, t);
  smile(ctx, 0, 0, 3.2, hit > 0.2);
  ctx.restore();
  // The cannon, pointing up at the island, on a little caramel cart.
  ctx.save();
  ctx.translate(30, -34);
  rrect(ctx, -9, -2, 18, 7, 3);
  ctx.fillStyle = CANDY.caramel;
  ctx.fill();
  outline(ctx, CANDY.caramel, 1.1);
  ctx.rotate(-1.05 - fire * 0.25);
  const kick = fire * 4;
  rrect(ctx, -6 - kick, -5, 26, 10, 5);
  ctx.fillStyle = mix(CANDY.licorice, CANDY.grape, 0.25);
  ctx.fill();
  outline(ctx, CANDY.licorice, 1.2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-3 - kick, -3.5, 18, 2);
  ball(ctx, 20 - kick, 0, 4, CANDY.licorice, { glossy: false, line: 0 });
  // Pink smoke puffs out as it fires.
  if (fire > 0) {
    ctx.globalAlpha = fire;
    for (const [px, r, c] of [[26, 7, CANDY.bubblegum], [36, 9, '#ffffff'], [46, 6, CANDY.bubblegum]]) {
      ball(ctx, px + (1 - fire) * 16, Math.sin(px) * 3, r * (1.6 - fire * 0.6), c, { glossy: false, line: 0 });
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.restore();
  meter(ctx, x, y + 22 * s0, s0, opts.hits ?? 0, opts.need ?? 8, CANDY.cherry);
}

/** A gumball cannonball on ground point (x, y), arc art units up, with a puffy trail. */
export function drawCannonball3(ctx, x, y, s0, t, arc, spin = 0) {
  const s = s0 * SIZE3.cannonball;
  ctx.save();
  // Its shadow on the ground, sharper as it comes down.
  ctx.globalAlpha = Math.max(0.08, 0.3 - arc / 900);
  ctx.fillStyle = CANDY.licorice;
  ctx.beginPath();
  ctx.ellipse(x, y, 9 * s, 3.5 * s, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.translate(x, y - arc * s0);
  ctx.scale(s, s);
  for (let i = 1; i <= 3; i++) {
    ctx.globalAlpha = 0.5 - i * 0.12;
    ball(ctx, -i * 7, i * 6, 6 - i, i % 2 ? '#ffffff' : CANDY.bubblegum, { glossy: false, line: 0 });
  }
  ctx.globalAlpha = 1;
  const color = SPRINKLES[Math.floor(spin * SPRINKLES.length) % SPRINKLES.length];
  ball(ctx, 0, 0, 8, color, { line: 1.3 });
  ctx.rotate(t * 6 + spin * TAU);
  ball(ctx, 3, -2, 1.4, '#ffffff', { glossy: false, line: 0 });
  ctx.restore();
}

/** Where a gumball will land: a dashed ring on its tile, tightening as it comes. */
export function drawTarget3(ctx, x, y, s0, p) {
  ctx.save();
  ctx.globalAlpha = 0.35 + p * 0.4;
  ctx.beginPath();
  ctx.ellipse(x, y, 30 * s0 * (1.3 - p * 0.5), 12 * s0 * (1.3 - p * 0.5), 0, 0, TAU);
  ctx.strokeStyle = CANDY.cherry;
  ctx.lineWidth = Math.max(1.5, 2.5 * s0);
  ctx.setLineDash([5 * s0, 5 * s0]);
  ctx.stroke();
  ctx.restore();
}

// ---- Giants ------------------------------------------------------------------------------

/**
 * A giant on ground point (x, y). opts: hits/need (tap meter), held (crops
 * it has), hop (0..1, how high in a hop), dir (1 right, -1 left), hit
 * (0..1, just tapped).
 */
export function drawGiant3(ctx, x, y, s0, t, kind, opts = {}) {
  const s = s0 * SIZE3[kind];
  const dir = opts.dir || 1;
  const hop = (opts.hop ?? 0) * 30;
  const hit = opts.hit ?? 0;
  const fly = kind === 'whale' ? WHALE_HOVER * s0 / s : 0;
  shadow(ctx, x, y, 26 * s * (1 - (opts.hop ?? 0) * 0.3), 8 * s, kind === 'whale' ? 0.18 : 0.26);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  ctx.translate(0, -hop - fly);
  // A wobble when tapped.
  ctx.rotate(Math.sin(t * 40) * hit * 0.08);
  GIANTS[kind](ctx, t, opts);
  ctx.restore();
  const colour = { whale: CANDY.sky, pinata: CANDY.strawberry, bunny: CANDY.strawberry, sneezer: CANDY.mint, gumball: CANDY.cherry }[kind];
  meter(ctx, x, y + 16 * s0, s0, opts.hits ?? 0, opts.need ?? 10, colour);
}

/** A few crops peeking out (from a mouth, a pocket...). */
function heldCrops(ctx, n, x, y, t) {
  for (let i = 0; i < Math.min(n, 5); i++) {
    ball(ctx, x + (i - 2) * 5, y - Math.abs(Math.sin(t * 3 + i)) * 2, 3.2, SPRINKLES[i % SPRINKLES.length], { glossy: true, line: 0.7 });
  }
}

const GIANTS = {
  whale(ctx, t, o) {
    const bob = Math.sin(t * 1.4) * 4;
    ctx.translate(0, bob);
    // Tail flicking up behind.
    const flick = Math.sin(t * 2) * 0.2;
    ctx.save();
    ctx.translate(-30, -14);
    ctx.rotate(-0.4 + flick);
    poly(ctx, [[0, 0], [-16, -14], [-10, 0], [-16, 12]], CANDY.blueberry, 1.2);
    ctx.restore();
    oval(ctx, 0, -14, 34, 20, CANDY.sky);
    // Cream belly.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -14, 34, 20, 0, 0, TAU);
    ctx.clip();
    oval(ctx, 4, 2, 30, 12, CANDY.cream, { glossy: false, line: 1 });
    ctx.restore();
    oval(ctx, -4, -6, 9, 4, CANDY.blueberry, { glossy: false, rot: 0.5, line: 1 });
    eyes(ctx, 18, -18, 4, 2.6, t);
    smile(ctx, 22, -9, 4, true);
    ball(ctx, 14, -11, 2, CANDY.bubblegum, { glossy: false, line: 0 });
    heldCrops(ctx, o.held ?? 0, 4, -36, t);
    // A sparkly spout.
    for (let i = 0; i < 5; i++) {
      const k = (t * 1.3 + i / 5) % 1;
      ctx.globalAlpha = 1 - k;
      ball(ctx, Math.sin(i * 2.3) * 10 * k, -36 - k * 26, 2.4 * (1 - k * 0.4), i % 2 ? CANDY.sky : '#ffffff', { glossy: false, line: 0 });
    }
    ctx.globalAlpha = 1;
  },

  pinata(ctx, t, o) {
    // A striped paper donkey with frilly stripes.
    const stripes = [CANDY.strawberry, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape];
    for (const lx of [-14, -6, 8, 16]) {
      rrect(ctx, lx - 3, -16, 6, 16, 2);
      ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 1);
    }
    rrect(ctx, -22, -34, 44, 20, 8);
    ctx.save();
    ctx.clip();
    stripes.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-22, -34 + i * 4, 44, 4); });
    ctx.restore();
    rrect(ctx, -22, -34, 44, 20, 8);
    outline(ctx, CANDY.strawberry, 1.4);
    // Fringe along the stripes.
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      for (let j = 0; j < 11; j++) ctx.lineTo(-20 + j * 4, -30 + i * 4 + (j % 2) * 1.5);
      ctx.stroke();
    }
    // Neck and head.
    rrect(ctx, 12, -50, 10, 20, 4);
    ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 1.2);
    oval(ctx, 22, -50, 12, 8, CANDY.strawberry);
    poly(ctx, [[14, -56], [12, -68], [19, -57]], CANDY.lemon, 1);
    poly(ctx, [[20, -57], [22, -69], [26, -57]], CANDY.lemon, 1);
    eyes(ctx, 24, -52, 3, 2.2, t);
    smile(ctx, 29, -46, 2.5);
    // A swishy paper tail.
    ctx.save();
    ctx.translate(-22, -28);
    ctx.rotate(Math.sin(t * 5) * 0.3);
    stripes.forEach((c, i) => { rrect(ctx, -12, -4 + i * 2, 12, 2, 1); ctx.fillStyle = c; ctx.fill(); });
    ctx.restore();
    heldCrops(ctx, Math.min(o.held ?? 0, 3), -2, -38, t);
  },

  bunny(ctx, t, o) {
    // Wobbly see-through strawberry jelly.
    const wob = Math.sin(t * 6) * 1.5;
    const jelly = mix(CANDY.strawberry, '#ffffff', 0.2);
    ctx.globalAlpha = 0.92;
    for (const [ex, a] of [[-4, -0.2], [6, 0.15]]) {
      ctx.save();
      ctx.translate(ex, -40);
      ctx.rotate(a + Math.sin(t * 3 + ex) * 0.08);
      oval(ctx, 0, -14, 5, 15, jelly, { glossy: false, line: 1.2 });
      oval(ctx, 0, -14, 2.5, 10, CANDY.bubblegum, { glossy: false, line: 0 });
      ctx.restore();
    }
    oval(ctx, 0, -18, 22 + wob, 18 - wob, jelly);
    ball(ctx, 0, -38, 13, jelly);
    ctx.globalAlpha = 1;
    ball(ctx, -22, -14, 6, '#ffffff', { glossy: false, line: 1 });
    oval(ctx, 3, -20, 10, 9, mix(CANDY.bubblegum, '#ffffff', 0.4), { glossy: false, line: 0 });
    eyes(ctx, 3, -40, 4, 2.6, t);
    ball(ctx, 3, -34, 2, CANDY.cherry, { glossy: false, line: 0 });
    smile(ctx, 3, -30, 3);
    ball(ctx, -5, -34, 2, CANDY.bubblegum, { glossy: false, line: 0 });
    ball(ctx, 11, -34, 2, CANDY.bubblegum, { glossy: false, line: 0 });
    heldCrops(ctx, o.held ?? 0, 2, -6, t);
  },

  sneezer(ctx, t, o) {
    // Round and minty with little wings; now and then a big sugary sneeze.
    const k = (t % 3) / 3;
    const sneeze = k > 0.85 ? Math.sin(((k - 0.85) / 0.15) * Math.PI) : 0;
    const c = CANDY.mint;
    ctx.beginPath();
    ctx.moveTo(-14, -10); ctx.quadraticCurveTo(-32, -10, -34, 2); ctx.quadraticCurveTo(-24, -4, -12, -2); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.2);
    for (const wx of [-8, 0]) {
      ctx.save();
      ctx.translate(wx, -30);
      ctx.rotate(-0.6 + Math.sin(t * 7 + wx) * 0.25);
      poly(ctx, [[0, 0], [-6, -18], [4, -14], [10, -18], [10, 0]], CANDY.grape, 1);
      ctx.restore();
    }
    oval(ctx, -6, -3, 5, 4, shade(c, 0.12), { glossy: false, line: 1 });
    oval(ctx, 8, -3, 5, 4, shade(c, 0.12), { glossy: false, line: 1 });
    oval(ctx, 0, -18, 18, 15, c);
    oval(ctx, 4, -14, 10, 9, CANDY.vanilla, { glossy: false, line: 0.8 });
    ball(ctx, 14, -36, 13, c);
    for (let i = 0; i < 3; i++) ball(ctx, 4 + i * 6, -50 + Math.abs(i - 1) * 2, 2.6, CANDY.lemon, { glossy: false, line: 0.6 });
    eyes(ctx, 16, -40, 3.4, 2.4, t, sneeze > 0.2);
    oval(ctx, 26, -32, 5, 4, shade(c, -0.15), { glossy: false, line: 1 });
    smile(ctx, 18, -28, 3, sneeze > 0.2);
    heldCrops(ctx, o.held ?? 0, 0, -6, t);
    if (sneeze > 0) {
      for (let i = 0; i < 8; i++) {
        ctx.globalAlpha = sneeze;
        ball(ctx, 32 + sneeze * (10 + i * 3), -32 + Math.sin(i * 2.1) * 8 * sneeze, 2 + (i % 3), i % 2 ? '#ffffff' : CANDY.cream, { glossy: false, line: 0 });
      }
      ctx.globalAlpha = 1;
    }
  },

  gumball(ctx, t, o) {
    // A big rolling gumball: the swirl turns as it rolls.
    const roll = t * 2.4;
    ball(ctx, 0, -24, 24, CANDY.cherry);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -24, 24, 0, TAU);
    ctx.clip();
    for (let i = 0; i < 3; i++) {
      const a = roll + (i * TAU) / 3;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 14, -24 + Math.sin(a) * 6, 6, 18, a, 0, TAU);
      ctx.fillStyle = mix(CANDY.cherry, '#ffffff', 0.35);
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, -24, 24, 0, TAU);
    outline(ctx, CANDY.cherry, 1.6);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(-9, -36, 7, 4, -0.6, 0, TAU); ctx.fill();
    eyes(ctx, 4, -26, 5, 3, t);
    smile(ctx, 4, -16, 4, true);
    heldCrops(ctx, o.held ?? 0, 0, -50, t);
  },
};

// ---- Things falling from the sky -------------------------------------------------------------

/** One falling thing on ground point (x, y); fall: 1 just appeared … 0 landing. */
export function drawDrop3(ctx, x, y, s0, t, kind, fall, spin = 0) {
  const s = s0 * SIZE3[kind];
  // A growing ring on the ground shows where it'll land.
  ctx.save();
  ctx.globalAlpha = 0.35 + (1 - fall) * 0.4;
  ctx.beginPath();
  ctx.ellipse(x, y, 18 * s * (1.4 - fall * 0.6), 7 * s * (1.4 - fall * 0.6), 0, 0, TAU);
  ctx.strokeStyle = CANDY.blueberry;
  ctx.lineWidth = Math.max(1.5, 2.5 * s);
  ctx.setLineDash([4 * s, 4 * s]);
  ctx.stroke();
  ctx.restore();
  const h = 14 + fall * DROP_SKY;
  ctx.save();
  ctx.translate(x - (kind === 'stars' ? fall * 25 * s0 : 0), y - h * s0);
  ctx.scale(s, s);
  if (kind === 'stars') {
    for (let i = 1; i <= 5; i++) {
      ctx.globalAlpha = 0.55 - i * 0.09;
      ball(ctx, i * 7, -i * 7, 7 - i, i % 2 ? CANDY.lemon : '#ffffff', { glossy: false, line: 0 });
    }
    ctx.globalAlpha = 1;
  }
  ctx.rotate(Math.sin(t * 5 + spin * TAU) * 0.2);
  DROPS[kind](ctx, t, spin);
  ctx.restore();
}

function star(ctx, r, color) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.48 : r;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  poly(ctx, pts, color, 1.3);
}

const DROPS = {
  cupcakes(ctx, t) {
    poly(ctx, [[-10, -2], [10, -2], [7, 12], [-7, 12]], CANDY.sky, 1.2);
    ctx.strokeStyle = shade(CANDY.sky, 0.2);
    ctx.lineWidth = 0.8;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 4, -1); ctx.lineTo(i * 3, 11); ctx.stroke(); }
    oval(ctx, 0, -4, 12, 6, CANDY.bubblegum);
    oval(ctx, 0, -9, 8, 5, CANDY.bubblegum);
    ball(ctx, 0, -15, 3.5, CANDY.cherry);
    for (let i = 0; i < 5; i++) sprinkle(ctx, -7 + i * 3.5, -6 + (i % 2) * 2, 3, i, SPRINKLES[i]);
    eyes(ctx, 0, 4, 3, 1.8, t);
  },
  hail(ctx, t, spin) {
    ball(ctx, 0, 0, 11, CANDY.grape);
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.clip();
    ctx.strokeStyle = CANDY.lemon;
    ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(i * 7 + spin * 3, 0, 3, 12, 0.3, 0, TAU); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(-4, -5, 3, 2, -0.6, 0, TAU); ctx.fill();
    eyes(ctx, 0, 1, 3, 1.8, t);
  },
  popcorn(ctx, t) {
    const butter = mix(CANDY.cream, CANDY.lemon, 0.25);
    for (const [px, py, r] of [[-6, 2, 6], [6, 2, 6], [0, -5, 7], [-5, -8, 5], [6, -8, 5]]) ball(ctx, px, py, r, butter, { glossy: false, line: 1 });
    ball(ctx, 0, 5, 3, CANDY.caramel, { glossy: false, line: 0.6 });
    eyes(ctx, 0, -3, 3, 1.8, t);
    smile(ctx, 0, 3, 2);
  },
  donuts(ctx, t) {
    oval(ctx, 0, 0, 14, 10, CANDY.cookie);
    oval(ctx, 0, -2, 12, 8, CANDY.strawberry, { glossy: true, line: 1 });
    for (let i = 0; i < 8; i++) sprinkle(ctx, Math.cos(i * 0.8) * 9, -2 + Math.sin(i * 0.8) * 5, 3, i * 0.9, SPRINKLES[i % SPRINKLES.length]);
    oval(ctx, 0, -1, 4, 2.5, CANDY.chocolate, { glossy: false, line: 1 });
    eyes(ctx, 0, -6, 3, 1.6, t);
  },
  stars(ctx, t) {
    star(ctx, 13, CANDY.lemon);
    sparkle(ctx, 8, -10, 5, t * 6);
    eyes(ctx, 0, -1, 3, 1.8, t);
    smile(ctx, 0, 4, 2.2);
  },
};

// ---- Swarms ------------------------------------------------------------------------------------

/** One little critter on ground point (x, y). opts: dir, carry (a crop it's running off with), seed. */
export function drawBug3(ctx, x, y, s0, t, kind, opts = {}) {
  const s = s0 * SIZE3[kind];
  const dir = opts.dir || 1;
  const up = (FLY_UP[kind] ?? 0) * s0 / s;
  shadow(ctx, x, y, 12 * s, 4 * s, kind === 'balloons' ? 0.12 : 0.22);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  ctx.translate(0, -up + (up ? Math.sin(t * 3 + (opts.seed ?? 0)) * 4 : 0));
  BUGS[kind](ctx, t + (opts.seed ?? 0), opts);
  ctx.restore();
}

/** A crop being carried: a little candy ball. */
const carried = (ctx, x, y, on) => { if (on) ball(ctx, x, y, 5, CANDY.lemon, { glossy: true, line: 1 }); };

const BUGS = {
  bees(ctx, t, o) {
    const flap = Math.sin(t * 30) * 0.5;
    for (const wx of [-3, 3]) {
      ctx.save();
      ctx.translate(wx, -14);
      ctx.rotate((wx < 0 ? -0.5 : 0.5) + flap * (wx < 0 ? -1 : 1));
      ctx.globalAlpha = 0.8;
      oval(ctx, 0, -6, 4, 7, '#ffffff', { glossy: false, line: 0.8 });
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    oval(ctx, 0, -8, 10, 7, CANDY.lemon);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, -8, 10, 7, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = CANDY.licorice;
    for (const sx of [-4, 2]) ctx.fillRect(sx, -16, 2.5, 16);
    ctx.restore();
    eyes(ctx, 7, -10, 1.8, 1.4, t);
    smile(ctx, 8, -6, 1.5);
    carried(ctx, 0, 2, o.carry);
  },
  ants(ctx, t, o) {
    const step = Math.sin(t * 16) * 2;
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    for (const lx of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(lx, -5); ctx.lineTo(lx + step, 0); ctx.stroke(); }
    ball(ctx, -8, -6, 5, CANDY.berryRed, { glossy: true, line: 1 });
    ball(ctx, 0, -6, 4, CANDY.berryRed, { glossy: false, line: 1 });
    ball(ctx, 8, -8, 5, CANDY.berryRed, { glossy: true, line: 1 });
    ctx.beginPath(); ctx.moveTo(10, -12); ctx.quadraticCurveTo(12, -18, 15, -18); ctx.moveTo(8, -12); ctx.quadraticCurveTo(8, -19, 11, -20); ctx.stroke();
    eyes(ctx, 9, -9, 1.6, 1.3, t);
    carried(ctx, 0, -16, o.carry);
  },
  caterpillars(ctx, t, o) {
    for (let i = 0; i < 5; i++) {
      const hump = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 3;
      ball(ctx, -14 + i * 6, -5 - hump, 5, i % 2 ? CANDY.lime : CANDY.pistachio, { glossy: false, line: 1 });
    }
    ball(ctx, 14, -9, 6.5, CANDY.lime);
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(13, -15); ctx.lineTo(11, -20); ctx.moveTo(16, -15); ctx.lineTo(18, -20); ctx.stroke();
    ball(ctx, 11, -20, 1.4, CANDY.bubblegum, { glossy: false, line: 0 });
    ball(ctx, 18, -20, 1.4, CANDY.bubblegum, { glossy: false, line: 0 });
    eyes(ctx, 15, -10, 1.8, 1.4, t);
    smile(ctx, 16, -6, 1.6);
    carried(ctx, 0, -14, o.carry);
  },
  balloons(ctx, t, o) {
    const c = SPRINKLES[Math.floor((o.seed ?? 0) * 5) % 5];
    ctx.strokeStyle = shade(EARTH.bark, 0.1);
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(Math.sin(t * 2) * 4, -6, 0, 4); ctx.stroke();
    oval(ctx, 0, -28, 11, 13, c);
    poly(ctx, [[-2, -14], [2, -14], [0, -12]], c, 0.8);
    eyes(ctx, 0, -29, 3, 1.8, t);
    smile(ctx, 0, -24, 2);
    carried(ctx, 0, 6, o.carry);
  },
  mice(ctx, t, o) {
    const c = CANDY.peanut;
    ctx.strokeStyle = CANDY.bubblegum;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.quadraticCurveTo(-18, -2, -18, -10 + Math.sin(t * 8) * 2); ctx.stroke();
    oval(ctx, -1, -7, 11, 7, c);
    ball(ctx, 3, -15, 4.5, c, { glossy: false, line: 1 });
    ball(ctx, 3, -15, 2.4, CANDY.bubblegum, { glossy: false, line: 0 });
    ball(ctx, 9, -9, 5.5, c);
    ball(ctx, 14, -8, 1.6, CANDY.strawberry, { glossy: false, line: 0 });
    eyes(ctx, 10, -10, 1.6, 1.3, t);
    carried(ctx, -2, -16, o.carry);
  },
};

// ---- Messes ------------------------------------------------------------------------------------

const PUDDLE = {
  frosting: mix(CANDY.bubblegum, '#ffffff', 0.4),
  crumbs: null,
  butter: mix(CANDY.lemon, CANDY.cream, 0.5),
  glaze: mix(CANDY.strawberry, '#ffffff', 0.25),
  stardust: null,
  gumballs: null,
  syrup: CANDY.caramel,
  cream: mix(CANDY.cream, '#ffffff', 0.5),
  jelly: mix(CANDY.grape, '#ffffff', 0.15),
  lemonade: mix(CANDY.lemon, '#ffffff', 0.3),
  fog: null,
};

/** The flat part of a third-wave mess, drawn over a tile (screen rect r). */
export function drawMess3Ground(ctx, r, mess, left, t) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const c = PUDDLE[mess];
  ctx.save();
  if (c) {
    ctx.beginPath();
    // A lumpy puddle: a few overlapping ovals.
    for (const [dx, dy, k] of [[0, 0.04, 0.4], [-0.16, -0.06, 0.24], [0.18, 0.08, 0.22]]) {
      ctx.moveTo(cx + dx * r.w + r.w * k, cy + dy * r.h);
      ctx.ellipse(cx + dx * r.w, cy + dy * r.h, r.w * k, r.h * k * 0.9, 0, 0, TAU);
    }
    ctx.globalAlpha = mess === 'lemonade' || mess === 'syrup' ? 0.85 : 0.9;
    ctx.fillStyle = c;
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - r.w * 0.14, cy - r.h * 0.1, r.w * 0.08, r.h * 0.04, -0.3, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (mess === 'lemonade') {
    // Ripples and a bubble or two.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, r.w * 0.02);
    const k = (t * 0.7 + (r.x % 5) * 0.2) % 1;
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r.w * 0.1 * (1 + k * 2), r.h * 0.07 * (1 + k * 2), 0, 0, TAU);
    ctx.stroke();
  } else if (mess === 'glaze') {
    for (let i = 0; i < 6; i++) sprinkle(ctx, cx + Math.sin(i * 2.7) * r.w * 0.25, cy + Math.cos(i * 1.9) * r.h * 0.2, Math.max(2, r.w * 0.06), i, SPRINKLES[i % SPRINKLES.length]);
  } else if (mess === 'crumbs') {
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.3) * r.w * 0.3, cy + Math.cos(i * 1.7) * r.h * 0.25, Math.max(1.2, r.w * 0.04), 0, TAU);
      ctx.fillStyle = i % 2 ? CANDY.grape : CANDY.lemon;
      ctx.fill();
    }
  } else if (mess === 'gumballs') {
    // Gumballs bounced all over.
    for (let i = 0; i < 6; i++) {
      ball(ctx, cx + Math.sin(i * 2.4 + 0.5) * r.w * 0.27, cy + Math.cos(i * 1.8) * r.h * 0.22, Math.max(2, r.w * 0.075), SPRINKLES[i % SPRINKLES.length], { line: Math.max(0.6, r.w * 0.012) });
    }
  } else if (mess === 'stardust') {
    for (let i = 0; i < 6; i++) {
      sparkle(ctx, cx + Math.sin(i * 2.1) * r.w * 0.28, cy + Math.cos(i * 1.3) * r.h * 0.24, Math.max(2, r.w * 0.08), t * 4 + i, i % 2 ? CANDY.lemon : '#ffffff');
    }
  } else if (mess === 'syrup') {
    // A slow drip shine.
    ctx.globalAlpha = 0.5 + Math.sin(t * 2 + r.x) * 0.2;
    ctx.fillStyle = mix(CANDY.caramel, '#ffffff', 0.5);
    ctx.beginPath();
    ctx.ellipse(cx + r.w * 0.1, cy + r.h * 0.05, r.w * 0.12, r.h * 0.05, 0.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** The upright part of a third-wave mess, standing on ground point (x, y). */
export function drawMess3Pile(ctx, x, y, s, mess, left, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (mess === 'frosting') {
    oval(ctx, 0, -5, 15, 7, CANDY.bubblegum, { glossy: false, line: 1 });
    oval(ctx, 1, -11, 10, 6, CANDY.bubblegum, { glossy: true, line: 1 });
    ball(ctx, 2, -17, 3, CANDY.cherry, { glossy: true, line: 0.8 });
  } else if (mess === 'butter') {
    const b = mix(CANDY.cream, CANDY.lemon, 0.25);
    for (const [px, py] of [[-8, -5], [6, -4], [-1, -10]]) ball(ctx, px, py, 5, b, { glossy: false, line: 1 });
  } else if (mess === 'cream') {
    const k = left >= 2 ? 1 : 0.7;
    oval(ctx, 0, -6 * k, 22 * k, 10 * k, '#ffffff', { glossy: false, line: 1 });
    oval(ctx, 0, -14 * k, 15 * k, 8 * k, '#ffffff', { glossy: false, line: 1 });
    oval(ctx, 0, -21 * k, 8 * k, 6 * k, '#ffffff', { glossy: true, line: 1 });
    ball(ctx, 2 * k, -28 * k, 3 * k, CANDY.cherry, { glossy: true, line: 0.8 });
  } else if (mess === 'jelly') {
    const wob = Math.sin(t * 6 + x * 0.1) * 1.5;
    ctx.globalAlpha = 0.9;
    rrect(ctx, -14 - wob, -20 + wob, 28 + wob * 2, 18 - wob, 6);
    ctx.fillStyle = mix(CANDY.grape, '#ffffff', 0.1);
    ctx.fill();
    outline(ctx, CANDY.grape, 1.2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.ellipse(-7, -15, 4, 2, -0.4, 0, TAU); ctx.fill();
    eyes(ctx, 0, -12, 4, 2.2, t + x);
  } else if (mess === 'fog') {
    ctx.globalAlpha = 0.85;
    const drift = Math.sin(t * 1.5 + x * 0.05) * 3;
    for (const [px, py, r, c] of [[-14, -12, 12, CANDY.bubblegum], [10, -14, 13, CANDY.sky], [-2, -22, 14, '#ffffff'], [2, -8, 15, mix(CANDY.bubblegum, '#ffffff', 0.5)]]) {
      ball(ctx, px + drift, py, r, c, { glossy: false, line: 0 });
    }
  }
  ctx.restore();
}

/** Third-wave messes that stand up (so they're depth-sorted with crops). */
export const PILE3 = new Set(['frosting', 'butter', 'cream', 'jelly', 'fog']);
/** Colours for the bits that fly when a mess is cleaned, and the word that pops up. */
export const MESS3_FX = Object.freeze({
  frosting: [[CANDY.bubblegum, '#ffffff'], 'lick!'],
  crumbs: [[CANDY.grape, CANDY.lemon], 'sweep!'],
  butter: [[CANDY.cream, CANDY.lemon], 'munch!'],
  glaze: [[CANDY.strawberry, ...SPRINKLES], 'wipe!'],
  stardust: [[CANDY.lemon, '#ffffff'], 'twinkle!'],
  syrup: [[CANDY.caramel, CANDY.toffee], 'mop!'],
  cream: [['#ffffff', CANDY.cream], 'scoop!'],
  jelly: [[CANDY.grape, '#ffffff'], 'wobble!'],
  lemonade: [[CANDY.lemon, '#ffffff'], 'sponge!'],
  fog: [[CANDY.bubblegum, CANDY.sky, '#ffffff'], 'whoosh!'],
  gumballs: [SPRINKLES, 'pick up!'],
});
/** Colours for each disaster's pops and bursts. */
export const FX3 = Object.freeze({
  whale: [CANDY.sky, '#ffffff', CANDY.blueberry], pinata: SPRINKLES, bunny: [CANDY.strawberry, CANDY.bubblegum, '#ffffff'],
  sneezer: [CANDY.mint, '#ffffff', CANDY.cream], gumball: [CANDY.cherry, '#ffffff'],
  cupcakes: [CANDY.bubblegum, CANDY.cherry, '#ffffff'], hail: [CANDY.grape, CANDY.lemon], popcorn: [CANDY.cream, CANDY.lemon],
  donuts: [CANDY.strawberry, CANDY.cookie, ...SPRINKLES], stars: [CANDY.lemon, '#ffffff', CANDY.gold],
  syrup: [CANDY.caramel], cream: ['#ffffff'], jelly: [CANDY.grape], lemonade: [CANDY.lemon], fog: [CANDY.bubblegum, '#ffffff'],
  bees: [CANDY.lemon, CANDY.licorice], ants: [CANDY.berryRed], caterpillars: [CANDY.lime, CANDY.pistachio],
  balloons: SPRINKLES, mice: [CANDY.peanut, CANDY.bubblegum],
  pirates: [CANDY.cherry, '#ffffff', ...SPRINKLES],
});
