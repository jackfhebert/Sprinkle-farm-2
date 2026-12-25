// Sugar Ants, the Underneath: the tilted view of the board (pure, no DOM).
// The rules stay on the same flat grid; this turns a board point (and how
// high above the ground it is) into a point on the screen, and a tap on the
// screen back into a board point. amount 0 is the flat view from above, 1 is
// tipped right back, with the far side smaller.

export const LEAN = 0.86, LEAN_TALL = 0.72; // radians, tipped right back (less on an upright phone, so tiles stay tappable)
const FAR = 1500;                           // how far away the eye is (board px)
const HEAD = 70, SLAB = 46;                 // room above the far side for tall things, and the ground's thick front edge

/** s: the round (its size); W, H: the screen; pad: room for the HUD and the dock. look: closer in (zoom), and moved over (x, y: screen px). */
export function makeTilt(s, W, H, pad, amount = 1, look = null) {
  const lean = (s.tall || s.heights ? LEAN_TALL : LEAN) * amount; // (and less for the cake, to see over its layers)
  const sin = Math.sin(lean), cos = Math.cos(lean);
  const grow = (v) => FAR / (FAR - v * sin);
  const half = s.H / 2;
  const top = -half * cos * grow(-half) - HEAD * amount, bottom = half * cos * grow(half) + SLAB * amount * grow(half);
  const fit = Math.min((W - 16) / (s.W * grow(half)), (H - pad.top - pad.bottom) / (bottom - top));
  const k = fit * (look?.zoom ?? 1);
  const cx = W / 2 + (look?.x ?? 0);
  const cy = pad.top + (H - pad.top - pad.bottom - (bottom - top) * k) / 2 - top * k + (look?.y ?? 0);
  return {
    k, cx, cy, amount, cos,
    /** Board point, h px above the ground → screen. f: how big things are drawn there. */
    project(x, y, h = 0) {
      const v = y - half, f = grow(v) * k;
      return { x: cx + (x - s.W / 2) * f, y: cy + (v * cos - h * amount) * f, f };
    },
    /** Screen → the board point there (h px above the ground). */
    unproject(sx, sy, h = 0) {
      const a = (sy - cy) / k;
      const v = ((a + h * amount) * FAR) / (cos * FAR + a * sin);
      return { x: s.W / 2 + (sx - cx) / (grow(v) * k), y: v + half };
    },
  };
}
