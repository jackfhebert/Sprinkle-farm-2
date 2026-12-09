// Pan/zoom camera over the island world (PRD v2 §7.5). Pure maths.
//
// World units are tiles; tile (x, y) covers [x, x+1) × [y, y+1). The ground
// is drawn foreshortened: a tile is b px wide and b·DEPTH px deep, the same
// proportions the 2.5D renderer (M4) will use, so island shapes look right.
import { DEPTH } from '../farmgrowth.js';

export const MIN_PLAY_TILE = 14;  // smallest tile width when framing an island
export const MAX_TILE = 72;
export const MIN_TILE = 4;        // "Whole farm" may go this small, just for looking

/** cam = { cx, cy, b }: world point at the screen centre and tile width in px. */
export function toScreen(cam, w, h, x, y) {
  return { sx: (x - cam.cx) * cam.b + w / 2, sy: (y - cam.cy) * cam.b * DEPTH + h / 2 };
}

export function toWorld(cam, w, h, sx, sy) {
  return { x: (sx - w / 2) / cam.b + cam.cx, y: (sy - h / 2) / (cam.b * DEPTH) + cam.cy };
}

/** The tile under a screen point. */
export function cellAt(cam, w, h, sx, sy) {
  const { x, y } = toWorld(cam, w, h, sx, sy);
  return { x: Math.floor(x), y: Math.floor(y) };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * A camera that frames a box of tiles {minX, maxX, minY, maxY} (inclusive)
 * with some margin. pad = px kept clear around it (for the HUD).
 */
export function frame(box, w, h, { pad = 40, minTile = MIN_PLAY_TILE, maxTile = 56 } = {}) {
  const tw = box.maxX - box.minX + 1;
  const th = (box.maxY - box.minY + 1) * DEPTH;
  const b = clamp(Math.min((w - pad * 2) / tw, (h - pad * 2) / th), minTile, maxTile);
  return { cx: (box.minX + box.maxX + 1) / 2, cy: (box.minY + box.maxY + 1) / 2, b };
}

/** Zoom by factor f keeping the world point under (sx, sy) fixed. */
export function zoomAt(cam, w, h, sx, sy, f, minTile = MIN_TILE) {
  const b = clamp(cam.b * f, minTile, MAX_TILE);
  const p = toWorld(cam, w, h, sx, sy);
  const next = { ...cam, b };
  const q = toWorld(next, w, h, sx, sy);
  return { cx: cam.cx + (p.x - q.x), cy: cam.cy + (p.y - q.y), b };
}

/** Pan by a screen-space drag of (dx, dy) px. */
export function pan(cam, dx, dy) {
  return { ...cam, cx: cam.cx - dx / cam.b, cy: cam.cy - dy / (cam.b * DEPTH) };
}

/** Ease cam toward target; k is the fraction to close per second-ish. */
export function glide(cam, target, dt, rate = 4) {
  const t = 1 - Math.exp(-rate * dt);
  // Zoom eases in log space so it feels even.
  const b = Math.exp(Math.log(cam.b) + (Math.log(target.b) - Math.log(cam.b)) * t);
  return { cx: cam.cx + (target.cx - cam.cx) * t, cy: cam.cy + (target.cy - cam.cy) * t, b };
}

export const near = (a, b) => Math.abs(a.cx - b.cx) < 0.01 && Math.abs(a.cy - b.cy) < 0.01 && Math.abs(a.b - b.b) < 0.01;

/** Bounding box of a list of [x, y] tiles. */
export function boxOf(tiles) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of tiles) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY };
}
