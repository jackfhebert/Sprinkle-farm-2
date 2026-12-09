// Flat renderer for the v2 island farm (M3). It keeps the v1 drawings for
// crops and characters but lays the ground out foreshortened (tiles DEPTH
// times as deep as wide), floating in the sky, with candy-cane bridges and
// a dotted outline of the island being grown. M4 replaces it with 2.5D art.
import { ISLANDS, DEPTH } from '../farmgrowth.js';
import { TILE, growth, isReady, key, shownIsland, farmComplete } from './rules.js';
import { toScreen } from './camera.js';
import { drawV1Crop } from '../v1/crop-art.js';
import { drawFox, drawBurglar, drawHelper, drawHoverFarmer, drawBlast } from '../v1/render.js';

const SOIL = { GRASS: '#86efac', PLOWED: '#78350f', PLANTED: '#451a03' };
const ART_TILE = 48; // the v1 drawings were made for 48 px tiles
const POP_MS = 450;
const BLAST_MS = 500;

const backOut = (t) => {
  const c = 1.70158;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

/**
 * @param ui { hover: {x,y}|null, blast: {x,y,time}|null, pops: Map<key, bornAt>, confetti: [] }
 */
export function drawWorld(ctx, game, cam, w, h, now, ui) {
  const b = cam.b;
  const d = b * DEPTH;
  const k = b / ART_TILE;
  const at = (x, y) => toScreen(cam, w, h, x, y);
  const visible = (sx, sy) => sx > -b * 2 && sx < w + b && sy > -b * 3 && sy < h + b * 2;

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#bfe6ff');
  sky.addColorStop(1, '#fde7f3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Dotted outline of the island still to grow.
  if (!farmComplete(game)) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (const [x, y] of ISLANDS[shownIsland(game)].tiles) {
      if (game.farm.land.has(key(x, y))) continue;
      const { sx, sy } = at(x + 0.5, y + 0.5);
      if (!visible(sx, sy)) continue;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1, b * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bridges.
  for (const bk of game.farm.bridges) {
    const [x, y] = bk.split(',').map(Number);
    const { sx, sy } = at(x, y);
    if (!visible(sx, sy)) continue;
    drawBridgeTile(ctx, sx, sy, b, d, x + y);
  }

  // Ground, back to front so a tile's cliff edge overlaps the one behind.
  const tiles = Object.values(game.tiles).sort((p, q) => p.y - q.y || p.x - q.x);
  const drawn = [];
  for (const t of tiles) {
    let { sx, sy } = at(t.x, t.y);
    if (!visible(sx, sy)) continue;
    const born = ui.pops?.get(key(t.x, t.y));
    let s = 1;
    if (born !== undefined) {
      const p = (now - born) / POP_MS;
      if (p >= 1) ui.pops.delete(key(t.x, t.y));
      else s = Math.max(0.01, backOut(Math.max(0, p)));
    }
    const cx = sx + b / 2, cy = sy + d / 2;
    const tw = b * s, th = d * s;
    // A thin earth edge under each tile gives the islands some thickness.
    ctx.fillStyle = '#a16207';
    roundRect(ctx, cx - tw / 2 + 0.5, cy - th / 2 + th * 0.35, tw - 1, th * 0.75, Math.min(6, b * 0.15));
    ctx.fillStyle = SOIL[t.type];
    roundRect(ctx, cx - tw / 2 + 0.5, cy - th / 2 + 0.5, tw - 1, th - 1, Math.min(8, b * 0.18));
    drawn.push([t, sx, sy]);
  }

  // Crops on top, in the same back-to-front order.
  for (const [t, sx, sy] of drawn) {
    if (t.type !== TILE.PLANTED) continue;
    const ready = isReady(t, now);
    if (k < 0.3) {
      // Too small for the drawings: a dot.
      ctx.fillStyle = ready ? '#fbbf24' : '#22c55e';
      ctx.beginPath();
      ctx.arc(sx + b / 2, sy + d / 2, Math.max(1, b * 0.25 * (0.4 + growth(t, now) * 0.6)), 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.save();
    ctx.translate(sx + b / 2, sy + d * 0.8);
    ctx.scale(k, k);
    drawV1Crop(ctx, t.cropType, growth(t, now), ready, now);
    ctx.restore();
  }

  // The farmer on the hovered tile.
  if (ui.hover && game.tiles[key(ui.hover.x, ui.hover.y)]) {
    const { sx, sy } = at(ui.hover.x, ui.hover.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 2, sy + 2, b - 4, d - 4);
    ctx.save();
    ctx.translate(sx + b / 2, sy + d / 2);
    ctx.scale(k, k);
    drawHoverFarmer(ctx, 0, 0);
    ctx.restore();
  }

  const scaled = (x, y, fn) => {
    const { sx, sy } = at(x + 0.5, y + 0.5);
    if (!visible(sx, sy)) return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(k, k);
    fn();
    ctx.restore();
  };
  for (const hp of game.helpers) scaled(hp.x, hp.y, () => drawHelper(ctx, 0, 0, hp.workTimer > 0, now));
  for (const f of game.foxes) scaled(f.x, f.y, () => drawFox(ctx, 0, 0, f.isBaby));
  for (const r of game.burglars) scaled(r.x, r.y, () => drawBurglar(ctx, 0, 0));

  if (ui.blast && now - ui.blast.time < BLAST_MS) drawBlast(ctx, ui.blast, now - ui.blast.time);
  drawConfetti(ctx, ui.confetti, now);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.max(0, Math.min(r, w / 2, h / 2)));
  ctx.fill();
}

/** A candy-cane deck: white planks with red stripes, on a darker rail. */
function drawBridgeTile(ctx, sx, sy, b, d, parity) {
  ctx.fillStyle = '#9f1239';
  ctx.fillRect(sx + b * 0.08, sy + d * 0.3, b * 0.84, d * 0.8);
  ctx.fillStyle = '#fff7fb';
  ctx.fillRect(sx + b * 0.08, sy + d * 0.15, b * 0.84, d * 0.7);
  ctx.fillStyle = '#f43f5e';
  const n = 3;
  for (let i = 0; i < n; i++) {
    if ((i + parity) % 2) continue;
    ctx.fillRect(sx + b * 0.08 + (b * 0.84 * i) / n, sy + d * 0.15, (b * 0.84) / n, d * 0.7);
  }
}

const CONFETTI = ['#f472b6', '#60a5fa', '#34d399', '#fbbf24', '#a78bfa'];

/** Confetti pieces: { x, y, vx, vy, born, color, spin } in screen px. */
export function burstConfetti(list, w, h, now, n = 120) {
  for (let i = 0; i < n; i++) {
    list.push({
      x: w / 2 + (Math.random() - 0.5) * w * 0.3,
      y: h * 0.35,
      vx: (Math.random() - 0.5) * 700,
      vy: -Math.random() * 600 - 200,
      born: now,
      color: CONFETTI[i % CONFETTI.length],
      spin: Math.random() * 6,
    });
  }
}

const CONFETTI_MS = 2600;

function drawConfetti(ctx, list, now) {
  if (!list?.length) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    const t = (now - p.born) / 1000;
    if (t * 1000 > CONFETTI_MS) {
      list.splice(i, 1);
      continue;
    }
    const x = p.x + p.vx * t;
    const y = p.y + p.vy * t + 500 * t * t;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - (t * 1000) / CONFETTI_MS);
    ctx.translate(x, y);
    ctx.rotate(p.spin * t * 3);
    ctx.fillStyle = p.color;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}
