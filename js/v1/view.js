// Screen layout for the v1 flat farm: tile size, where the farm sits on the
// canvas, and what is under the pointer. Pure, so it can be tested.

/** v1 tile size in CSS pixels, by grid size. */
export function tileSize(farmSize) {
  if (farmSize > 50) return 12;
  if (farmSize > 30) return 16;
  if (farmSize > 15) return 24;
  return 48;
}

/** The farm is centred on the canvas. */
export function layout(farmSize, width, height) {
  const b = tileSize(farmSize);
  const span = farmSize * b;
  return { b, ox: (width - span) / 2, oy: (height - span) / 2, farmSize };
}

/** Grid cell under a canvas point, or null outside the farm's square. */
export function cellAt(v, px, py) {
  const x = Math.floor((px - v.ox) / v.b);
  const y = Math.floor((py - v.oy) / v.b);
  return x >= 0 && x < v.farmSize && y >= 0 && y < v.farmSize ? { x, y } : null;
}

/** Centre of grid position (x, y) on the canvas. Works for fractional x/y. */
export function centerOf(v, x, y) {
  return { cx: v.ox + x * v.b + v.b / 2, cy: v.oy + y * v.b + v.b / 2 };
}

export const FOX_HIT = 30;
export const BABY_FOX_HIT = 20;
export const BURGLAR_HIT = 30;

/**
 * The raider under a canvas point, checked as v1 does: foxes first, then
 * burglars. Returns { kind: 'fox' | 'burglar', id, cx, cy } or null.
 */
export function raiderAt(state, v, px, py) {
  for (const f of state.foxes) {
    const { cx, cy } = centerOf(v, f.x, f.y);
    if (Math.hypot(px - cx, py - cy) < (f.isBaby ? BABY_FOX_HIT : FOX_HIT)) return { kind: 'fox', id: f.id, cx, cy };
  }
  for (const r of state.burglars) {
    const { cx, cy } = centerOf(v, r.x, r.y);
    if (Math.hypot(px - cx, py - cy) < BURGLAR_HIT) return { kind: 'burglar', id: r.id, cx, cy };
  }
  return null;
}
