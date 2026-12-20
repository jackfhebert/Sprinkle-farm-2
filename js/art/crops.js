// Crop registry and the shared crop renderer. Art lives in crops-a/b/c/d.js.
//
// Growth stages shared by all crops:
//   seed     p < 0.10   seed + twinkle on the mound
//   sprout   0.10–0.40  leaves unfurl
//   growing  0.40–1.00  body rises, candy forms small and pale
//   ready    p = 1      full colour, pop, sway, sparkles
import { CANDY } from './palette.js';
import { shadow, range } from './kit.js';
import * as A from './crops-a.js';
import * as B from './crops-b.js';
import * as C from './crops-c.js';
import * as D from './crops-d.js';
import { BRAMBLE } from './bramble.js';
import { COFFEE_CROPS } from './crops-coffee.js';

// [id, name, base value, accent colour, draw]. The first 26 match v1.
const TABLE = [
  ['SPRINKLE_TREE', 'Sprinkle Tree', 10, CANDY.bubblegum, A.sprinkleTree],
  ['DONUT_BUSH', 'Donut Bush', 25, CANDY.strawberry, A.donutBush],
  ['CAKE_VINE', 'Cake Vine', 60, CANDY.vanilla, A.cakeVine],
  ['LOLLIPOP_SUNFLOWER', 'Lollipop Sunflower', 150, CANDY.lemon, A.lollipopSunflower],
  ['BROWNIE_TREE', 'Brownie Tree', 400, CANDY.darkChocolate, A.brownieTree],
  ['MACARON_MUSHROOM', 'Macaron Mushroom', 1e3, CANDY.bubblegum, A.macaronMushroom],
  ['COOKIE_CACTUS', 'Cookie Cactus', 2500, CANDY.cookie, A.cookieCactus],
  ['GUMDROP_FLOWER', 'Gumdrop Flower', 6e3, CANDY.tangerine, A.gumdropFlower],
  ['COTTON_CANDY_CLOUD', 'Cotton Candy Cloud', 15e3, CANDY.sky, A.cottonCandyCloud],
  ['JELLY_BEAN_STALK', 'Jelly Bean Stalk', 4e4, CANDY.grape, B.jellyBeanStalk],
  ['PRETZEL_PALM', 'Pretzel Palm', 1e5, CANDY.caramel, B.pretzelPalm],
  ['MARSHMALLOW_MOUND', 'Marshmallow Mound', 25e4, CANDY.cream, B.marshmallowMound],
  ['LICORICE_LADDER', 'Licorice Ladder', 6e5, CANDY.cherry, B.licoriceLadder],
  ['TAFFY_TULIP', 'Taffy Tulip', 15e5, CANDY.bubblegum, B.taffyTulip],
  ['CARAMEL_CANE', 'Caramel Cane', 4e6, CANDY.caramel, B.caramelCane],
  ['PEPPERMINT_PILLAR', 'Peppermint Pillar', 1e7, CANDY.cherry, B.peppermintPillar],
  ['FUDGE_FERN', 'Fudge Fern', 25e6, CANDY.chocolate, B.fudgeFern],
  ['SORBET_SHRUB', 'Sorbet Shrub', 6e7, CANDY.mint, C.sorbetShrub],
  ['TRUFFLE_TREE', 'Truffle Tree', 15e7, CANDY.darkChocolate, C.truffleTree],
  ['NOUGAT_NETTLE', 'Nougat Nettle', 4e8, CANDY.cream, C.nougatNettle],
  ['PRALINE_POPLAR', 'Praline Poplar', 1e9, CANDY.caramel, C.pralinePoplar],
  ['SHERBET_SHELF', 'Sherbet Shelf', 25e8, CANDY.tangerine, C.sherbetShelf],
  ['MARZIPAN_MAPLE', 'Marzipan Maple', 6e9, CANDY.cherry, C.marzipanMaple],
  ['TOFFEE_THISTLE', 'Toffee Thistle', 15e9, CANDY.toffee, C.toffeeThistle],
  ['BRITTLE_BUSH', 'Brittle Bush', 4e10, CANDY.peanut, C.brittleBush],
  ['GANACHE_GROVE', 'Ganache Grove', 1e11, CANDY.gold, C.ganacheGrove],
  // After Ganache Grove: Plow 101 to 149.
  ['GUMMY_BEAR_BUSH', 'Gummy Bear Bush', 25e10, CANDY.cherry, D.gummyBearBush],
  ['ROCK_CANDY_CRYSTAL', 'Rock Candy Crystal', 6e11, CANDY.sky, D.rockCandyCrystal],
  ['ICE_CREAM_CONE_TREE', 'Ice Cream Cone Tree', 15e11, CANDY.strawberry, D.iceCreamConeTree],
  ['BUBBLEGUM_BALLOON', 'Bubblegum Balloon', 4e12, CANDY.bubblegum, D.bubblegumBalloon],
  ['CANDY_CORN_STALK', 'Candy Corn Stalk', 1e13, CANDY.tangerine, D.candyCornStalk],
  ['CUPCAKE_CLOVER', 'Cupcake Clover', 25e12, CANDY.grape, D.cupcakeClover],
  ['CHOCOLATE_BAMBOO', 'Chocolate Bamboo', 6e13, CANDY.chocolate, D.chocolateBamboo],
  ['SWIRL_POP_PALM', 'Swirl Pop Palm', 15e13, CANDY.mint, D.swirlPopPalm],
  ['GUMBALL_GLOBE', 'Gumball Globe', 4e14, CANDY.blueberry, D.gumballGlobe],
  ['RAINBOW_CAKE_TOWER', 'Rainbow Cake Tower', 1e15, CANDY.gold, D.rainbowCakeTower],
];

const isPrime = (n) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};
/** Plow level that unlocks crop i (v1 rule: tier = number of primes ≤ plow level). */
const unlockLevels = (() => {
  const out = [1];
  for (let n = 2; out.length < TABLE.length; n++) if (isPrime(n)) out.push(n);
  return out;
})();

export const CROPS = TABLE.map(([id, name, value, color, draw], i) => ({ id, name, value, color, draw, tier: i + 1, unlockPlow: unlockLevels[i] }));
/** Every drawable plant: the crops plus wild plants that aren't planted on purpose. */
export const PLANTS = [...CROPS, BRAMBLE];
export const CROP_BY_ID = Object.fromEntries(PLANTS.map((c) => [c.id, c]));

const CANDY_BY_ID = { ...CROP_BY_ID };
/**
 * Which crops CROP_BY_ID holds: 'candy', or 'coffee' on a coffee farm (coffee
 * beans, tea and biscotti; same ids, values and unlocks). CROPS stays candy.
 */
export function setCropSkin(skin) {
  for (const c of CROPS) {
    const coffee = skin === 'coffee' ? COFFEE_CROPS[c.id] : null;
    CROP_BY_ID[c.id] = coffee ? { ...c, ...coffee, coffee: true } : CANDY_BY_ID[c.id];
  }
}
export { BRAMBLE };

/**
 * Draw a crop standing at screen point (x, y) at art scale s.
 * opts: { phase: per-tile sway offset, readyAge: seconds since it became
 * ready (drives the pop), sway: 0..1, links: neighbour directions for
 * plants that reach toward each other, like the bramble }.
 */
export function drawCrop(ctx, crop, x, y, s, p, t, opts = {}) {
  const ready = p >= 1;
  const phase = opts.phase || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const size = Math.max(0.2, range(p, 0.05, 1));
  shadow(ctx, 0, 1, 6 + 12 * size, 3 + 4 * size, 0.25);
  const sway = (opts.sway ?? 1) * Math.sin(t * 1.6 + phase) * 0.045 * size;
  ctx.rotate(sway);
  if (ready && opts.readyAge != null && opts.readyAge < 1.2) {
    const a = opts.readyAge;
    const k = Math.sin(a * 16) * Math.exp(-a * 5) * 0.22;
    ctx.scale(1 - k, 1 + k);
  }
  crop.draw(ctx, Math.min(1, p), t, { ready, phase, links: opts.links });
  ctx.restore();
}
