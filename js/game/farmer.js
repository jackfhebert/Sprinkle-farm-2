// The farmer's walk (render-side only; he isn't part of the saved game).
// He follows the cursor or your taps, walking tile to tile over land and
// bridges, so going to another island means crossing its bridge rather than
// floating over the sea. Long walks speed up so he never lags far behind.

import { search } from './rules.js';

/** One-tile move (the old hop), and the most a long walk may take. */
export const ONE_STEP_MS = 180;
export const MAX_STEP_MS = 110;
export const MAX_WALK_MS = 1200;

const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

/**
 * Where the farmer is at time `now`: { x, y, dir, hop, moving }.
 * f is { x, y, pts, moveAt, stepMs, dir, actAt } as made by walkTo; pts is
 * the route [[x, y], …] starting at where he was when the walk began.
 */
export function farmerPos(f, now) {
  const pts = f.pts;
  if (!pts || pts.length < 2) return { x: f.x, y: f.y, dir: f.dir || 1, hop: 0, moving: false };
  const e = Math.max(0, (now - f.moveAt) / f.stepMs);
  const last = pts.length - 1;
  if (e >= last) return { x: pts[last][0], y: pts[last][1], dir: f.dir || 1, hop: 0, moving: false };
  const i = Math.floor(e), frac = e - i;
  const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
  // Face the way he's walking; on a straight up/down step keep the last facing.
  let dir = sign(bx - ax);
  for (let j = i; !dir && j > 0; j--) dir = sign(pts[j][0] - pts[j - 1][0]);
  return {
    x: ax + (bx - ax) * frac,
    y: ay + (by - ay) * frac,
    dir: dir || f.dir || 1,
    hop: Math.sin(frac * Math.PI),
    moving: true,
  };
}

/**
 * Send the farmer to tile (x, y), walking the shortest route over land and
 * bridges from wherever he is right now (even mid-walk). Returns the new
 * farmer object, or f itself if he's already heading there.
 */
export function walkTo(game, f, x, y, now) {
  if (!f) return { x, y, pts: null, moveAt: now, stepMs: ONE_STEP_MS, dir: 1, actAt: -1e9 };
  if (f.x === x && f.y === y) return f;
  const cur = farmerPos(f, now);
  const pts = [[cur.x, cur.y]];
  // Finish the step in progress to a whole tile, then route from there.
  let from = [f.x, f.y];
  if (cur.moving) {
    const i = Math.floor(Math.max(0, (now - f.moveAt) / f.stepMs));
    from = f.pts[i + 1];
  }
  if (from[0] !== cur.x || from[1] !== cur.y) pts.push(from);
  const route = search(game, from[0], from[1], (_, tx, ty) => tx === x && ty === y);
  if (route) pts.push(...route);
  else pts.push([x, y]); // no route (shouldn't happen): go straight there
  const n = pts.length - 1;
  const stepMs = n <= 1 ? ONE_STEP_MS : Math.min(MAX_STEP_MS, MAX_WALK_MS / n);
  const dir = sign(x - cur.x) || cur.dir;
  return { x, y, pts, moveAt: now, stepMs, dir, actAt: f.actAt };
}

/**
 * Where n pet dinos stand around the farmer at pos ({ x, y, dir }): in single
 * file for a few, or a herd that grows wider as it grows longer, trotting
 * behind him. onLand(x, y) says whether a spot is on land (or a bridge):
 * a dino whose place would be out in the sea (the farmer is near an edge)
 * moves to the nearest free spot on land near him instead, so none float.
 * Returns [{ x, y }] (n of them).
 */
export function herdSpots(pos, n, onLand) {
  const dir = pos.dir || 1;
  const abreast = n > 3 ? Math.max(3, Math.ceil(Math.sqrt(n / 1.5))) : 1;
  const spots = [];
  const taken = new Set();
  const slot = (x, y) => `${Math.round(x / 0.3)},${Math.round(y / 0.3)}`;
  let spare = null; // land spots near the farmer, nearest first (made when first needed)
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / abreast), col = i % abreast;
    const behind = (row + 1) * (abreast > 1 ? 0.45 : 0.55);
    let x = pos.x - dir * behind;
    let y = pos.y + (abreast > 1 ? (col - (abreast - 1) / 2) * 0.3 : 0.18 * (i % 2 ? -1 : 1));
    if (!onLand(x, y) || taken.has(slot(x, y))) {
      if (!spare) {
        spare = [];
        for (let dy = -3; dy <= 3.001; dy += 0.3) for (let dx = -3; dx <= 3.001; dx += 0.3) {
          const sx = pos.x + dx, sy = pos.y + dy;
          if ((Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) && onLand(sx, sy)) spare.push([sx, sy]);
        }
      }
      // The nearest free spot; on a crowded little island, the nearest
      // spot at all (they share rather than float); else by his feet.
      const nearest = (free) => {
        let best = null, bestD = Infinity;
        for (const [sx, sy] of spare) {
          if (free && taken.has(slot(sx, sy))) continue;
          const d = (sx - x) ** 2 + (sy - y) ** 2;
          if (d < bestD) { bestD = d; best = [sx, sy]; }
        }
        return best;
      };
      [x, y] = nearest(true) ?? nearest(false) ?? [pos.x, pos.y];
    }
    taken.add(slot(x, y));
    spots.push({ x, y });
  }
  return spots;
}

/**
 * onLand for herdSpots from a tile test walk(x, y) (integer tiles): a spot is
 * on land if its tile is, and it isn't hanging over the edge of that tile
 * where the next tile over is sky.
 */
export function landTest(walk, margin = 0.3) {
  return (x, y) => {
    const tx = Math.round(x), ty = Math.round(y);
    if (!walk(tx, ty)) return false;
    const fx = x - tx, fy = y - ty;
    if (fx > margin && !walk(tx + 1, ty)) return false;
    if (fx < -margin && !walk(tx - 1, ty)) return false;
    if (fy > margin && !walk(tx, ty + 1)) return false;
    if (fy < -margin && !walk(tx, ty - 1)) return false;
    return true;
  };
}
