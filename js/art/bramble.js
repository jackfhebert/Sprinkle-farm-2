// Blackberry Bramble: a wild plant, not a crop. It appears on its own,
// spreads onto empty neighbouring tiles, and is worth only a little gold.
// Same art conventions as the crops (tile 64 wide, origin at the planting
// spot, up is -y), plus opts.links: neighbour directions [dx, dy] that the
// bramble reaches toward, so a patch of brambles looks tangled together.
import { CANDY, EARTH } from './palette.js';
import { ball, leaf, sparkle, shade, mix, ease, range, tube } from './kit.js';
import { sprout } from './crop-kit.js';
import { DEPTH } from './tiles.js';

const BERRY_SPOTS = [[0, 0], [-1.6, -1], [1.6, -1], [-1.6, 1], [1.6, 1], [0, -2], [0, 2]];

/** A blackberry: a cluster of little drupelets, green → red → purple-black. */
function berry(ctx, x, y, k, ripe) {
  if (k <= 0.05) return;
  const color = ripe < 0.5 ? mix(CANDY.lime, CANDY.berryRed, ripe * 2) : mix(CANDY.berryRed, CANDY.blackberry, (ripe - 0.5) * 2);
  const r = 1.55 * k;
  for (const [dx, dy] of BERRY_SPOTS) ball(ctx, x + dx * r, y + dy * r, r * 1.05, color, { glossy: false, line: 0.6 });
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [dx, dy] of BERRY_SPOTS.slice(0, 4)) ctx.fillRect(x + dx * r - r * 0.4, y + dy * r - r * 0.45, Math.max(0.6, r * 0.35), Math.max(0.6, r * 0.35));
}

function flower(ctx, x, y, k) {
  if (k <= 0.05) return;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 2 * k, y + Math.sin(a) * 2 * k, 1.5 * k, 0, Math.PI * 2);
    ctx.fill();
  }
  ball(ctx, x, y, 1 * k, CANDY.lemon, { glossy: false, line: 0.4 });
}

/** One arching thorny cane from (0,0) to (ex, ey) peaking at height lift. */
function cane(ctx, ex, ey, lift, w) {
  const cx = ex * 0.5, cy = Math.min(0, ey) * 0.5 - lift;
  tube(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
  }, EARTH.cane, w);
  // Thorns along the cane.
  ctx.strokeStyle = shade(EARTH.cane, 0.35);
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 5; i++) {
    const u = i / 5;
    const x = 2 * (1 - u) * u * cx + u * u * ex;
    const y = 2 * (1 - u) * u * cy + u * u * ey;
    const s = i % 2 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + s * 2.2, y - 2);
    ctx.stroke();
  }
  // Point along the curve, for hanging leaves and fruit.
  return (u) => [2 * (1 - u) * u * cx + u * u * ex, 2 * (1 - u) * u * cy + u * u * ey];
}

/** Three-leaflet bramble leaf. */
function trefoil(ctx, x, y, k, a) {
  if (k <= 0.05) return;
  for (const da of [-0.6, 0, 0.6]) leaf(ctx, x, y, 6 * k, a + da, EARTH.bramble);
}

export function blackberryBramble(ctx, p, t, o) {
  sprout(ctx, p, EARTH.bramble, 0.3);
  const g = ease.out(range(p, 0.12, 0.7));
  if (g <= 0) return;
  const flowers = range(p, 0.4, 0.55) * (1 - range(p, 0.6, 0.72));
  const fruit = ease.back(range(p, 0.6, 0.85));
  const ripe = range(p, 0.6, 1);
  const tips = [];
  // Canes reaching toward neighbouring brambles, so patches look tangled.
  for (const [dx, dy] of o.links || []) {
    const along = cane(ctx, dx * 32 * g, dy * 32 * DEPTH * g, 10 * g, 2.4);
    trefoil(ctx, ...along(0.45), g, -1.57 + dx * 0.6);
    tips.push(along(0.8));
  }
  // The bush's own arching canes, back ones first.
  const own = [[-15, -4, 18], [14, -5, 20], [-8, 2, 24], [9, 2, 22], [0, -2, 28]];
  for (const [ex, ey, lift] of own) {
    const along = cane(ctx, ex * g, ey * g, lift * g, 2.6);
    trefoil(ctx, ...along(0.5), g, ex < 0 ? -2.4 : -0.7);
    tips.push(along(0.95));
  }
  tips.forEach(([x, y], i) => {
    flower(ctx, x, y - 1, flowers);
    berry(ctx, x, y + 1.5, fruit * (0.85 + 0.15 * (i % 2)), ripe);
  });
  if (o.ready) sparkle(ctx, tips[0][0] + 3, tips[0][1] - 4, 2.6, t * 2.5);
}

export const BRAMBLE = {
  id: 'BLACKBERRY_BRAMBLE',
  name: 'Blackberry Bramble',
  value: 5,
  color: CANDY.blackberry,
  wild: true,
  draw: blackberryBramble,
};
