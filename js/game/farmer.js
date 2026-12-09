// The farmer's walk (render-side only; he isn't part of the saved game).
// He follows the cursor or your taps, walking tile to tile over land and
// bridges, so going to another island means crossing its bridge rather than
// floating over the sky. Long walks speed up so he never lags far behind.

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
