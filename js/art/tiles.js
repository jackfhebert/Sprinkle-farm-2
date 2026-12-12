// Ground tiles in the angled ¾ top-down view. Each tile is a raised block:
// a foreshortened top face plus a soil front face where the farm edge is
// exposed. Coordinates go through a "view" so the game and the art lab share
// one projection.
import { EARTH, CANDY } from './palette.js';
import { hash, shade } from './kit.js';
import { drawFoam } from './sea.js';

/** Ground foreshortening (tile depth ÷ width) and block height ÷ width. */
export const DEPTH = 0.62;
export const BLOCK = 0.26;

/** A view maps tile coordinates to screen pixels. */
export function makeView(T, ox, oy) {
  const D = T * DEPTH;
  return {
    T, D, H: T * BLOCK, ox, oy,
    /** Screen rect of a tile's top face. */
    rect: (x, y) => ({ x: ox + x * T, y: oy + y * D, w: T, h: D }),
    /** Screen point at the centre of a tile's top face (where things stand). */
    center: (x, y) => ({ x: ox + (x + 0.5) * T, y: oy + (y + 0.5) * D }),
    /** Tile under a screen point (may be outside the farm). */
    pick: (sx, sy) => ({ x: Math.floor((sx - ox) / T), y: Math.floor((sy - oy) / D) }),
    /** Art scale: art is authored for a 64-unit-wide tile. */
    s: T / 64,
  };
}

/**
 * Draw one tile. `has(x,y)` says whether a neighbour exists, used to round
 * exposed corners and to draw the soil front face at the farm's edge.
 */
/** Below this many pixels a tile, tiles are drawn as plain flat blocks (fast: whole-farm view). */
export const FLAT_T = 8;
const FLAT = {
  grass: [EARTH.grass, EARTH.grassLight],
  bramble: [EARTH.grassDark, EARTH.grassDark],
  soil: [EARTH.soilLight, EARTH.soilLight],
};

export function drawTile(ctx, view, tile, has) {
  const { x, y } = tile;
  const r = view.rect(x, y);
  if (view.T < FLAT_T) {
    // Tiny: a flat top and, at the farm's edge, a strip of soil.
    const pair = FLAT[tile.type] ?? FLAT.soil;
    ctx.fillStyle = pair[(x + y) & 1];
    ctx.fillRect(r.x, r.y, r.w + 0.5, r.h + 0.5);
    if (!has(x, y + 1)) {
      ctx.fillStyle = EARTH.soil;
      ctx.fillRect(r.x, r.y + r.h, r.w + 0.5, Math.max(1, view.H));
    }
    return;
  }
  const rad = Math.min(view.T * 0.22, 12);
  const up = has(x, y - 1), down = has(x, y + 1), left = has(x - 1, y), right = has(x + 1, y);
  const corners = [!up && !left ? rad : 0, !up && !right ? rad : 0, !down && !right ? rad : 0, !down && !left ? rad : 0];

  // Front (soil) face, only where nothing sits in front of this tile.
  if (!down) {
    const fy = r.y + r.h - rad;
    ctx.beginPath();
    ctx.roundRect(r.x, fy, r.w, rad + view.H, [0, 0, corners[2], corners[3]]);
    const g = ctx.createLinearGradient(0, fy, 0, fy + rad + view.H);
    g.addColorStop(0, EARTH.soilLight);
    g.addColorStop(0.55, EARTH.soil);
    g.addColorStop(1, EARTH.soilDark);
    ctx.fillStyle = g;
    ctx.fill();
    // Pebbles in the soil face.
    const n = 2 + Math.floor(hash(x, y, 7) * 3);
    for (let i = 0; i < n; i++) {
      const px = r.x + r.w * (0.12 + 0.76 * hash(x, y, i, 1));
      const py = r.y + r.h + view.H * (0.25 + 0.5 * hash(x, y, i, 2));
      ctx.fillStyle = shade(EARTH.stone, 0.2 * hash(x, y, i, 3));
      ctx.beginPath();
      ctx.ellipse(px, py, view.T * 0.025 + 0.6, view.T * 0.018 + 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Where the island meets the sea: a line of foam.
    drawFoam(ctx, view, r);
  }

  // Top face.
  const checker = (x + y) % 2 === 0;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, corners);
  if (tile.type === 'grass') {
    const base = checker ? EARTH.grass : EARTH.grassLight;
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, shade(base, -0.12));
    g.addColorStop(1, base);
    ctx.fillStyle = g;
  } else if (tile.type === 'bramble') {
    // Overgrown ground: dark, tangled grass.
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, shade(EARTH.grassDark, 0.1));
    g.addColorStop(1, shade(EARTH.grassDark, 0.28));
    ctx.fillStyle = g;
  } else {
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, EARTH.soilLight);
    g.addColorStop(1, EARTH.soil);
    ctx.fillStyle = g;
  }
  ctx.fill();
  // Grass lip over the soil face.
  if (!down) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = tile.type === 'grass' ? EARTH.grassDark : EARTH.soilDark;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(r.x, r.y + r.h - view.T * 0.04, r.w, view.T * 0.04);
    ctx.restore();
  }

  if (tile.type === 'grass') drawGrassDetail(ctx, view, x, y, r);
  else if (tile.type === 'bramble') drawBrambleGround(ctx, view, x, y, r);
  else drawSoilDetail(ctx, view, tile, r);
}

function drawGrassDetail(ctx, view, x, y, r) {
  if (view.T < 22) return;
  const s = view.s;
  // Tufts.
  ctx.strokeStyle = EARTH.grassDark;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const px = r.x + r.w * (0.15 + 0.7 * hash(x, y, i, 11));
    const py = r.y + r.h * (0.3 + 0.55 * hash(x, y, i, 12));
    ctx.beginPath();
    ctx.moveTo(px - 3 * s, py - 4 * s);
    ctx.lineTo(px, py);
    ctx.lineTo(px + 1 * s, py - 6 * s);
    ctx.moveTo(px, py);
    ctx.lineTo(px + 4 * s, py - 3.5 * s);
    ctx.stroke();
  }
  // The occasional little flower.
  if (hash(x, y, 99) < 0.3) {
    const colors = [CANDY.bubblegum, CANDY.lemon, '#ffffff', CANDY.grape];
    const c = colors[Math.floor(hash(x, y, 98) * colors.length)];
    const px = r.x + r.w * (0.2 + 0.6 * hash(x, y, 97));
    const py = r.y + r.h * (0.35 + 0.4 * hash(x, y, 96));
    ctx.fillStyle = c;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * 2.3 * s, py + Math.sin(a) * 1.6 * s, 1.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = CANDY.lemon;
    ctx.beginPath();
    ctx.arc(px, py, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBrambleGround(ctx, view, x, y, r) {
  // Fallen leaves and a few dropped berries.
  const s = view.s;
  for (let i = 0; i < 5; i++) {
    const px = r.x + r.w * (0.12 + 0.76 * hash(x, y, i, 21));
    const py = r.y + r.h * (0.2 + 0.65 * hash(x, y, i, 22));
    ctx.fillStyle = i < 4 ? shade(EARTH.bramble, 0.15 + 0.2 * hash(x, y, i, 23)) : CANDY.blackberry;
    ctx.beginPath();
    ctx.ellipse(px, py, (i < 4 ? 3 : 1.6) * s, (i < 4 ? 1.6 : 1.6) * s, hash(x, y, i, 24) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSoilDetail(ctx, view, tile, r) {
  const s = view.s;
  // Furrows: three ridges across the tile, light on top, shadow below.
  for (let i = 0; i < 3; i++) {
    const fy = r.y + r.h * (0.24 + i * 0.27);
    const inset = r.w * 0.1;
    ctx.beginPath();
    ctx.roundRect(r.x + inset, fy - 2.2 * s, r.w - inset * 2, 4.4 * s, 2.2 * s);
    ctx.fillStyle = shade(EARTH.soilLight, -0.12);
    ctx.fill();
    ctx.fillStyle = EARTH.soilDark;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(r.x + inset + 2 * s, fy + 2.2 * s, r.w - inset * 2 - 4 * s, 1.4 * s);
    ctx.globalAlpha = 1;
  }
  // Planted tiles get a mound in the middle for the crop to stand on.
  if (tile.type === 'planted') {
    const c = view.center(tile.x, tile.y);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 14 * s, 6.5 * s, 0, 0, Math.PI * 2);
    const g = ctx.createLinearGradient(0, c.y - 6 * s, 0, c.y + 6 * s);
    g.addColorStop(0, shade(EARTH.soilLight, -0.18));
    g.addColorStop(1, EARTH.soilDark);
    ctx.fillStyle = g;
    ctx.fill();
  }
}

/** Highlight the hovered tile. */
export function drawHover(ctx, view, x, y) {
  const r = view.rect(x, y);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, Math.min(view.T * 0.18, 10));
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1.5, view.T * 0.035);
  ctx.setLineDash([view.T * 0.12, view.T * 0.07]);
  ctx.stroke();
  ctx.restore();
}

/**
 * A candy-cane bridge tile between islands. dir 'h' runs across the screen,
 * 'v' runs into it. The deck is narrower than a tile and sits at ground level.
 */
export function drawBridge(ctx, view, x, y, dir) {
  const r = view.rect(x, y);
  const s = view.s;
  const across = dir === 'h';
  const dx = across ? r.x - 1 : r.x + r.w * 0.28;
  const dy = across ? r.y + r.h * 0.25 : r.y - 1;
  const dw = across ? r.w + 2 : r.w * 0.44;
  const dh = across ? r.h * 0.5 : r.h + 2;
  // Shadow on the sea below.
  ctx.fillStyle = 'rgba(40,60,110,0.16)';
  ctx.fillRect(dx, dy + dh + view.H * 0.6, dw, view.H * 0.35);
  // Deck: cream planks with a peppermint-red edge.
  ctx.fillStyle = CANDY.cream;
  ctx.fillRect(dx, dy, dw, dh);
  ctx.fillStyle = shade(CANDY.cream, 0.15);
  const planks = 4;
  for (let i = 1; i < planks; i++) {
    if (across) ctx.fillRect(dx + (dw * i) / planks, dy, Math.max(1, s), dh);
    else ctx.fillRect(dx, dy + (dh * i) / planks, dw, Math.max(1, s));
  }
  ctx.fillStyle = CANDY.cherry;
  if (across) ctx.fillRect(dx, dy + dh, dw, Math.max(2, view.H * 0.25));
  else {
    ctx.fillRect(dx - Math.max(1.5, 2 * s), dy, Math.max(1.5, 2 * s), dh);
    ctx.fillRect(dx + dw, dy, Math.max(1.5, 2 * s), dh);
  }
  // Striped candy-cane posts.
  if (view.T >= 14) {
    const postH = 9 * s, postW = Math.max(1.5, 2.6 * s);
    const posts = across ? [[dx + dw * 0.5, dy], [dx + dw * 0.5, dy + dh]] : [[dx, dy + dh * 0.5], [dx + dw, dy + dh * 0.5]];
    for (const [px, py] of posts) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - postW / 2, py - postH, postW, postH);
      ctx.fillStyle = CANDY.cherry;
      for (let k = 0; k < 3; k++) ctx.fillRect(px - postW / 2, py - postH + k * postH / 3, postW, postH / 7);
    }
  }
}
