// The crops of a coffee farm (the grown-ups' Easter egg): coffee beans, tea
// plants and biscotti, one for each tier of the candy crops. Same ids, values
// and unlock levels as the candy crops (crops.js swaps them in), drawn from
// three families: a coffee bush, a tea plant and a biscotti tree.
// Art units as in crops-a.js: tile is 64 wide, origin at the planting spot.
import { CANDY, EARTH } from './palette.js';
import { ball, oval, stem, leaf, sparkle, outline, litFill, gloss, shade, mix, ease, range, hash, rrect } from './kit.js';
import { early, readySparkles } from './crop-kit.js';

const BEAN_GREEN = mix(CANDY.lime, EARTH.leafDark, 0.35);

/** One coffee bean (an oval with its crease), at angle a. */
function bean(ctx, x, y, r, a, color) {
  if (r <= 0.4) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  oval(ctx, 0, 0, r, r * 0.72, color, { line: 1 });
  ctx.beginPath();
  ctx.moveTo(-r * 0.7, 0);
  ctx.quadraticCurveTo(0, r * 0.25, r * 0.7, 0);
  ctx.strokeStyle = shade(color, 0.5);
  ctx.lineWidth = Math.max(0.6, r * 0.18);
  ctx.stroke();
  ctx.restore();
}

/**
 * A coffee bush: glossy dark leaves with clusters of beans (or round red
 * coffee cherries). look: { color, cherry, drizzle }
 */
export function coffeeBush(look) {
  return (ctx, p, t, o) => {
    early(ctx, p, t, EARTH.leafDark);
    const g = range(p, 0.28, 0.9);
    if (g <= 0) return;
    const R = 6 + 11 * ease.out(g);
    const h = 4 + 14 * ease.out(range(p, 0.3, 0.85));
    stem(ctx, 0, 0, h + R * 0.6, 4 + 2 * g, EARTH.bark);
    const cy = -h - R * 0.7;
    const dark = mix(EARTH.leafDark, CANDY.licorice, 0.15);
    ball(ctx, -R * 0.7, cy + R * 0.25, R * 0.7, dark, { glossy: false });
    ball(ctx, R * 0.7, cy + R * 0.25, R * 0.7, dark, { glossy: false });
    ball(ctx, 0, cy - R * 0.25, R * 0.85, EARTH.leafDark);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.55;
      leaf(ctx, Math.cos(a) * R * 0.75, cy + Math.sin(a) * R * 0.75, R * 0.55, a, i % 2 ? EARTH.leaf : dark);
    }
    // Beans ripen from green to their colour.
    const f = ease.back(range(p, 0.55, 1));
    if (f <= 0) return;
    const col = mix(BEAN_GREEN, look.color, range(p, 0.7, 1));
    const spots = [[-0.55, 0.1], [0.5, 0.15], [0, -0.35], [-0.2, 0.45], [0.3, 0.5], [0.65, -0.3], [-0.6, -0.4]];
    spots.forEach(([sx, sy], i) => {
      const x = sx * R, y = cy + sy * R, r = R * 0.22 * f;
      if (look.cherry) ball(ctx, x, y, r * 1.05, col, { line: 1 });
      else {
        bean(ctx, x - r * 0.5, y, r, 0.4 + hash(i, 2), col);
        bean(ctx, x + r * 0.55, y + r * 0.2, r, -0.5 + hash(i, 3), col);
      }
    });
    if (look.drizzle && f > 0.9) {
      // Caramel or chocolate drizzled over the top.
      ctx.beginPath();
      for (let k = 0; k <= 8; k++) {
        const x = -R * 0.8 + (k / 8) * R * 1.6;
        const y = cy - R * 0.55 + Math.sin(k * 1.9) * R * 0.18;
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = look.drizzle;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (o.ready) readySparkles(ctx, t, cy - R, R * 1.3);
  };
}

/** A small five-petal flower. */
function flower(ctx, x, y, r, petal, centre) {
  if (r <= 0.4) return;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    ball(ctx, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.55, petal, { glossy: false, line: 0.8 });
  }
  ball(ctx, x, y, r * 0.45, centre, { glossy: false, line: 0.8 });
}

/**
 * A tea plant: a low, wide bush of pointed leaves with the famous "two
 * leaves and a bud" on top, and flowers for the flowery teas.
 * look: { leaf, flower, centre, spice }
 */
export function teaPlant(look) {
  return (ctx, p, t, o) => {
    early(ctx, p, t, look.leaf);
    const g = range(p, 0.28, 0.9);
    if (g <= 0) return;
    const W = 8 + 12 * ease.out(g), H = 6 + 16 * ease.out(g);
    const base = mix(look.leaf, EARTH.leafDark, 0.35);
    oval(ctx, 0, -H * 0.45, W, H * 0.5, base, { glossy: false });
    // Rows of pointed leaves, back to front.
    for (let row = 0; row < 3; row++) {
      const y = -H * (0.85 - row * 0.25);
      const n = 4 + row;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * (W * 1.6) / n;
        const a = -Math.PI / 2 + (x / W) * 0.9;
        leaf(ctx, x, y + H * 0.15, H * 0.42, a, row === 1 ? look.leaf : mix(look.leaf, EARTH.leafDark, 0.2 * row));
      }
    }
    // Two leaves and a bud on top.
    const tip = -H * 1.05;
    leaf(ctx, 0, tip + 4, H * 0.32, -2.2, mix(look.leaf, CANDY.lime, 0.3));
    leaf(ctx, 0, tip + 4, H * 0.32, -0.9, mix(look.leaf, CANDY.lime, 0.3));
    oval(ctx, 0, tip - 1, 2.2 * g + 0.5, 3.6 * g + 0.5, mix(look.leaf, CANDY.lime, 0.5), { glossy: false, line: 0.8 });
    const f = ease.back(range(p, 0.6, 1));
    if (f > 0 && look.flower) {
      [[-0.6, -0.75], [0.55, -0.85], [0.1, -0.55], [-0.25, -1.0], [0.8, -0.5]].forEach(([fx, fy], i) => {
        if (i > 2 && !o.ready && p < 0.9) return;
        flower(ctx, fx * W, fy * H, 4.2 * f, look.flower, look.centre ?? CANDY.lemon);
      });
    }
    if (f > 0 && look.spice) {
      // Chai: little cinnamon sticks and star anise tucked in.
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * W * 0.55, y = -H * (0.6 + 0.12 * (i % 2));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.6 - i * 0.5);
        rrect(ctx, -1.6 * f, -6 * f, 3.2 * f, 12 * f, 1.4 * f);
        ctx.fillStyle = litFill(ctx, 0, 0, 6, CANDY.toffee);
        ctx.fill();
        outline(ctx, CANDY.toffee, 0.8);
        ctx.restore();
      }
    }
    if (o.ready) readySparkles(ctx, t, -H * 1.1, W);
  };
}

/** One biscotto slice, tipped at angle a; dip covers its lower part. */
function biscotto(ctx, x, y, w, a, look, i) {
  if (w <= 1) return;
  const h = w * 0.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  rrect(ctx, -w / 2, -h / 2, w, h, h * 0.45);
  ctx.fillStyle = litFill(ctx, 0, 0, w * 0.6, look.color);
  ctx.fill();
  outline(ctx, look.color, 1);
  if (look.dip) {
    ctx.save();
    rrect(ctx, -w / 2, -h / 2, w, h, h * 0.45);
    ctx.clip();
    ctx.fillStyle = litFill(ctx, 0, h * 0.2, w * 0.6, look.dip);
    ctx.fillRect(-w / 2, h * 0.05, w, h);
    ctx.restore();
  }
  // Nuts or fruit bits baked in.
  for (let k = 0; k < 4; k++) {
    ball(ctx, (hash(i, k) - 0.5) * w * 0.75, (hash(k, i) - 0.6) * h * 0.5, Math.max(0.6, w * 0.07), look.bits, { glossy: false, line: 0.6 });
  }
  gloss(ctx, 0, 0, h * 0.8, 0.45);
  ctx.restore();
}

/** A biscotti tree: a slim trunk with biscotti hanging like fruit. look: { color, bits, dip } */
export function biscottiTree(look) {
  return (ctx, p, t, o) => {
    early(ctx, p, t);
    const g = range(p, 0.25, 0.9);
    if (g <= 0) return;
    const h = 10 + 28 * ease.out(g);
    const R = 5 + 12 * ease.out(range(p, 0.3, 0.9));
    stem(ctx, 0, 0, h + R * 0.3, 5 + 2 * g, EARTH.bark);
    const cy = -h - R * 0.4;
    const green = mix(EARTH.leaf, CANDY.pistachio, 0.3);
    ball(ctx, -R * 0.75, cy + R * 0.15, R * 0.7, mix(green, EARTH.leafDark, 0.3), { glossy: false });
    ball(ctx, R * 0.75, cy + R * 0.15, R * 0.7, mix(green, EARTH.leafDark, 0.3), { glossy: false });
    ball(ctx, 0, cy - R * 0.3, R * 0.9, green, { glossy: false });
    const f = ease.back(range(p, 0.55, 1));
    if (f <= 0) return;
    const ripe = { ...look, color: mix(CANDY.cream, look.color, range(p, 0.6, 1)) };
    [[-0.75, 0.6, 0.5], [0.75, 0.65, -0.45], [0, 0.45, 0.1], [-0.4, -0.25, -0.6], [0.45, -0.3, 0.6]].forEach(([bx, by, a], i) => {
      biscotto(ctx, bx * R, cy + by * R, R * 0.92 * f, a, ripe, i);
    });
    if (o.ready) readySparkles(ctx, t, cy - R, R * 1.3);
  };
}

const B = (name, look) => ({ name, draw: coffeeBush(look), color: look.color });
const T = (name, look) => ({ name, draw: teaPlant(look), color: look.flower ?? look.leaf });
const S = (name, look) => ({ name, draw: biscottiTree(look), color: look.color });

/** Coffee-farm crops, keyed by the candy crop they stand in for. */
export const COFFEE_CROPS = {
  SPRINKLE_TREE: B('Green Coffee Bean', { color: BEAN_GREEN }),
  DONUT_BUSH: T('Chamomile Tea', { leaf: EARTH.leaf, flower: CANDY.cream, centre: CANDY.lemon }),
  CAKE_VINE: S('Almond Biscotti', { color: CANDY.peanut, bits: CANDY.cream }),
  LOLLIPOP_SUNFLOWER: B('Coffee Cherry', { color: CANDY.berryRed, cherry: true }),
  BROWNIE_TREE: T('Green Tea', { leaf: mix(EARTH.leaf, CANDY.lime, 0.3) }),
  MACARON_MUSHROOM: B('Arabica Bean', { color: CANDY.chocolate }),
  COOKIE_CACTUS: S('Chocolate-Dipped Biscotti', { color: CANDY.cookie, bits: CANDY.cream, dip: CANDY.darkChocolate }),
  GUMDROP_FLOWER: T('Peppermint Tea', { leaf: mix(EARTH.leaf, CANDY.mint, 0.5) }),
  COTTON_CANDY_CLOUD: B('Robusta Bean', { color: mix(CANDY.chocolate, CANDY.darkChocolate, 0.5) }),
  JELLY_BEAN_STALK: T('Earl Grey Tea', { leaf: EARTH.leafDark, flower: CANDY.grape, centre: CANDY.cream }),
  PRETZEL_PALM: S('Pistachio Biscotti', { color: CANDY.peanut, bits: CANDY.pistachio }),
  MARSHMALLOW_MOUND: T('Jasmine Tea', { leaf: EARTH.leaf, flower: '#ffffff', centre: CANDY.vanilla }),
  LICORICE_LADDER: B('Espresso Bean', { color: CANDY.darkChocolate }),
  TAFFY_TULIP: T('Hibiscus Tea', { leaf: EARTH.leafDark, flower: CANDY.cherry, centre: CANDY.berryRed }),
  CARAMEL_CANE: S('Cranberry Biscotti', { color: CANDY.cookie, bits: CANDY.berryRed }),
  PEPPERMINT_PILLAR: T('Matcha', { leaf: mix(CANDY.lime, EARTH.leaf, 0.3) }),
  FUDGE_FERN: B('Mocha Bean', { color: CANDY.chocolate, drizzle: CANDY.darkChocolate }),
  SORBET_SHRUB: T('Rooibos', { leaf: mix(CANDY.berryRed, EARTH.leafDark, 0.45) }),
  TRUFFLE_TREE: S('Hazelnut Biscotti', { color: CANDY.caramel, bits: CANDY.chocolate }),
  NOUGAT_NETTLE: T('Chai', { leaf: EARTH.leafDark, spice: true }),
  PRALINE_POPLAR: B('Vanilla Latte Bean', { color: CANDY.vanilla, drizzle: CANDY.cream }),
  SHERBET_SHELF: T('Oolong', { leaf: mix(EARTH.leafDark, CANDY.toffee, 0.3), flower: CANDY.tangerine, centre: CANDY.lemon }),
  MARZIPAN_MAPLE: S('Gingerbread Biscotti', { color: CANDY.toffee, bits: CANDY.cream, dip: CANDY.cream }),
  TOFFEE_THISTLE: B('Caramel Macchiato Bean', { color: CANDY.caramel, drizzle: CANDY.toffee }),
  BRITTLE_BUSH: T('Golden Tea', { leaf: mix(CANDY.gold, EARTH.leaf, 0.4), flower: CANDY.gold, centre: CANDY.cream }),
  GANACHE_GROVE: S('Golden Biscotti', { color: CANDY.gold, bits: CANDY.cream, dip: CANDY.darkChocolate }),
  // After the Golden Biscotti (Plow 101 to 149).
  GUMMY_BEAR_BUSH: B('Cold Brew Bean', { color: mix(CANDY.darkChocolate, CANDY.licorice, 0.4) }),
  ROCK_CANDY_CRYSTAL: T('Lavender Tea', { leaf: mix(EARTH.leaf, CANDY.grape, 0.3), flower: CANDY.grape, centre: CANDY.cream }),
  ICE_CREAM_CONE_TREE: S('Almond Chocolate Biscotti', { color: CANDY.peanut, bits: CANDY.chocolate, dip: CANDY.chocolate }),
  BUBBLEGUM_BALLOON: B('Honey Latte Bean', { color: CANDY.vanilla, drizzle: CANDY.gold }),
  CANDY_CORN_STALK: T('Lemon Ginger Tea', { leaf: EARTH.leaf, flower: CANDY.lemon, centre: CANDY.tangerine }),
  CUPCAKE_CLOVER: S('Cherry Biscotti', { color: CANDY.cookie, bits: CANDY.cherry, dip: CANDY.cream }),
  CHOCOLATE_BAMBOO: B('Flat White Bean', { color: CANDY.cookie, drizzle: CANDY.cream }),
  SWIRL_POP_PALM: T('Rose Tea', { leaf: EARTH.leafDark, flower: CANDY.bubblegum, centre: CANDY.lemon }),
  GUMBALL_GLOBE: S('Toffee Biscotti', { color: CANDY.toffee, bits: CANDY.caramel, dip: CANDY.darkChocolate }),
  RAINBOW_CAKE_TOWER: B('Golden Espresso Bean', { color: CANDY.gold, drizzle: CANDY.darkChocolate }),
};
