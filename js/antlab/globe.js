// Sugar Ants in space: worlds that go all the way round (pure, no DOM).
// The rules stay on a grid of tiles, but its edges join up: the left edge
// meets the right one, and on a donut the top meets the bottom too. This says
// how far apart things really are on the surface, and turns a grid point into
// a point on the screen (and a tap back into a grid point).
//
// 'ball': a globe. Rows are bands around it, with a frosty cap at each end.
// 'donut': rows go around the tube. The middle row is the outside edge, and
// the first and last rows meet inside the hole.
// 'tree': a giant Christmas tree. The bottom row is the widest, and it gets
// narrower all the way up.

const TAU = Math.PI * 2;
const mod = (v, n) => ((v % n) + n) % n;

/** Its size in board px. big: from the middle to the ground (to the middle of the tube, on a donut); tube: how fat the tube is. */
const TOP = 0.42; // how wide the tree's top row is, next to the bottom
export const sizeOf = (s) => ({ big: s.W / TAU, tube: s.globe === 'donut' ? s.H / TAU : 0 });

/** How wide a tile really is at this height on the grid (1: full size). */
export function widthAt(s, y) {
  if (!s.globe) return 1;
  if (s.globe === 'tree') return TOP + (1 - TOP) * y / s.H;
  const { big, tube } = sizeOf(s);
  return tube ? 1 + (tube / big) * Math.cos((s.H / 2 - y) / tube) : Math.cos((s.H / 2 - y) / big);
}
/** The shortest way from a to b, in grid px. */
export function delta(s, a, b) {
  let dx = b.x - a.x, dy = b.y - a.y;
  if (s.globe) dx = mod(dx + s.W / 2, s.W) - s.W / 2;
  if (s.globe === 'donut') dy = mod(dy + s.H / 2, s.H) - s.H / 2;
  return { dx, dy };
}
/** How far apart two points really are, along the ground. */
export function gap(s, a, b) {
  if (!s.globe) return Math.hypot(b.x - a.x, b.y - a.y);
  const { dx, dy } = delta(s, a, b);
  return Math.hypot(dx * (widthAt(s, a.y) + widthAt(s, b.y)) / 2, dy);
}
/** Back onto the grid, after going off an edge that joins up. */
export const wrapX = (s, x) => (s.globe ? mod(x, s.W) : x);
export const wrapY = (s, y) => (s.globe === 'donut' ? mod(y, s.H) : y);
/** The tile there, going round: null if there isn't one. */
export function tileAt(s, c, r) {
  if (s.globe) c = mod(c, s.cols);
  if (s.globe === 'donut') r = mod(r, s.rows);
  return c < 0 || r < 0 || c >= s.cols || r >= s.rows ? null : [c, r];
}

export const PITCH_MAX = { ball: 0.95, donut: 1.35, tree: 0.6 }; // how far you can tip it either way
export const PITCH_MIN = { ball: -0.95, donut: -1.35, tree: 0 }; // (nobody looks up under the tree)

/** The view. yaw: which way round it's turned; pitch: how much you look down on it. */
export function makeGlobe(s, W, H, pad, yaw = 0, pitch = 0.4) {
  if (s.globe === 'tree') return makeTree(s, W, H, pad, yaw, pitch);
  const { big, tube } = sizeOf(s), all = big + tube;
  const room = 34; // (for things standing up at the edge)
  const k = Math.min((W - 12) / 2 / (all + room * 0.5), (H - pad.top - pad.bottom) / 2 / (all + room));
  const cx = W / 2, cy = pad.top + (H - pad.top - pad.bottom) / 2 + room * 0.3 * k;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  /** Turned to face you: x right, y up, z towards you. */
  const turn = (X, Y, Z) => ({ x: X, y: Y * cp - Z * sp, z: Z * cp + Y * sp });
  const place = (x, y, h = 0) => {
    const u = x / big - yaw, v = (s.H / 2 - y) / (tube || big);
    const cv = Math.cos(v), sv = Math.sin(v), su = Math.sin(u), cu = Math.cos(u);
    const n = turn(cv * su, sv, cv * cu);
    const flat = tube ? big + (tube + h) * cv : (big + h) * cv;
    return { ...turn(flat * su, (tube ? tube + h : big + h) * sv, flat * cu), n };
  };
  /** Off the surface (below 0: inside it), for a point facing you. */
  const outside = (x, y, z) => {
    const Y = y * cp + z * sp, Z = z * cp - y * sp;
    return tube ? Math.hypot(Math.hypot(x, Z) - big, Y) - tube : Math.hypot(x, y, z) - big;
  };
  /** How near you the ground is at this spot (null: only sky). */
  const front = (x, y) => {
    if (!tube) { const q = big * big - x * x - y * y; return q < 0 ? null : Math.sqrt(q); }
    let z = all + 1;
    for (let i = 0; i < 90 && z > -all; i++) { const d = outside(x, y, z); if (d < 0.4) return z; z -= Math.max(0.4, d); }
    return null;
  };
  const view = {
    k, cx, cy, yaw, pitch, amount: 1, cos: 1, big, tube, all,
    /** Grid point, h px off the ground → screen. n: which way is up there; z: how near you. */
    project(x, y, h = 0) {
      const p = place(x, y, h);
      return { x: cx + p.x * k, y: cy - p.y * k, z: p.z, n: p.n, f: k * (0.88 + 0.12 * p.z / all) };
    },
    /** The same, for drawing on the ground: on a ball, what's round the back stops at the edge. */
    skin(x, y) {
      const p = place(x, y);
      if (!tube && p.z < 0) { const m = big / (Math.hypot(p.x, p.y) || 1); p.x *= m; p.y *= m; }
      return { x: cx + p.x * k, y: cy - p.y * k, z: p.z, n: p.n };
    },
    /** Can you see the ground here, or is it round the back? */
    seen(x, y) {
      const p = place(x, y);
      if (p.n.z < 0.02) return false;
      return !tube || (front(p.x, p.y) ?? -all) - p.z < 9;
    },
    /** Which way things lean here, so they stick out from the world (never upside down). */
    lean(x, y) { const { n } = place(x, y); return Math.atan2(n.x, n.y + 1.25); },
    /** Screen → the grid point there, or null for the sky. */
    unproject(sx, sy) {
      const x = (sx - cx) / k, y = (cy - sy) / k, z = front(x, y);
      if (z == null) return null;
      const Y = y * cp + z * sp, Z = z * cp - y * sp, u = Math.atan2(x, Z) + yaw;
      const v = tube ? Math.atan2(Y, Math.hypot(x, Z) - big) : Math.asin(Math.max(-1, Math.min(1, Y / big)));
      return { x: wrapX(s, u * big), y: wrapY(s, s.H / 2 - v * (tube || big)) };
    },
  };
  return view;
}

/** The same view, for the Christmas tree. (tip: how much more tree there is above the top row, px.) */
function makeTree(s, W, H, pad, yaw, pitch) {
  const { big } = sizeOf(s), sa = (big * (1 - TOP)) / s.H, ca = Math.sqrt(1 - sa * sa), half = s.H / 2, tip = big * 0.62;
  const cp = Math.cos(pitch), sp = Math.sin(pitch), up = half * ca + tip + 34, down = half * ca + 46;
  const k = Math.min((W - 12) / 2 / (big + 14), (H - pad.top - pad.bottom) / (up + down));
  const cx = W / 2, cy = pad.top + (H - pad.top - pad.bottom - (up + down) * k) / 2 + up * k;
  const wide = (y) => widthAt(s, y), turn = (X, Y, Z) => ({ x: X, y: Y * cp - Z * sp, z: Z * cp + Y * sp });
  const place = (x, y, h = 0) => {
    const u = x / big - yaw, su = Math.sin(u), cu = Math.cos(u), r = big * wide(y) + h * ca;
    return { ...turn(r * su, (half - y) * ca + h * sa, r * cu), n: turn(ca * su, sa, ca * cu) };
  };
  return {
    k, cx, cy, yaw, pitch, amount: 1, cos: 1, big, tube: 0, all: big, tip, tall: s.H * ca + 26, tree: true,
    project(x, y, h = 0) { const p = place(x, y, h); return { x: cx + p.x * k, y: cy - p.y * k, z: p.z, n: p.n, f: k * (0.52 + 0.48 * wide(y)) }; },
    skin(x, y, h = 0) { const p = place(x, y, h); return { x: cx + p.x * k, y: cy - p.y * k, z: p.z, n: p.n }; },
    /** Straight up the middle of the tree, Y px above the top row. */
    middle(Y) { const p = turn(0, half * ca + Y, 0); return { x: cx, y: cy - p.y * k }; },
    seen: (x, y) => place(x, y).n.z > 0.02,
    lean(x, y) { const { n } = place(x, y); return Math.atan2(n.x, n.y + 2.2); },
    unproject(sx, sy) {
      const x = (sx - cx) / k, y = (cy - sy) / k; let z = big * 2;
      for (let i = 0; i < 160 && z > -big * 2; i++) {
        const Y = y * cp + z * sp, Z = z * cp - y * sp, at = half - Y / ca, d = (Math.hypot(x, Z) - big * wide(at)) * ca;
        if (d < 0.3) return at < 0 || at >= s.H ? null : { x: wrapX(s, (Math.atan2(x, Z) + yaw) * big), y: at };
        z -= Math.max(0.3, d);
      }
      return null;
    },
  };
}
