// Shared drawing helpers. These encode the style guide: light from the
// top-left, darker-shade "sticker" outlines, glossy highlights, soft shadows.
// All sizes are in local art units; callers scale the context.

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r, g, b) =>
  '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

/** Mix two hex colours; t=0 → a, t=1 → b. */
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
/** Darken (amt>0) or lighten (amt<0) a colour. Used for outlines and shading. */
export const shade = (hex, amt) => (amt >= 0 ? mix(hex, '#2a1020', amt) : mix(hex, '#ffffff', -amt));

export const ease = {
  out: (t) => 1 - (1 - clamp01(t)) ** 3,
  inOut: (t) => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; },
  /** Overshooting "pop" for things appearing. */
  back: (t) => { t = clamp01(t); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
};
/** Map p from [a,b] to [0,1], clamped. */
export const range = (p, a, b) => clamp01((p - a) / (b - a));

/** Deterministic pseudo-random in [0,1) from integers — for stable decoration. */
export function hash(...n) {
  let h = 2166136261;
  for (const v of n) { h ^= v | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return ((h >>> 0) % 100000) / 100000;
}

/** Soft oval ground shadow. */
export function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(40,20,30,${alpha})`);
  g.addColorStop(1, 'rgba(40,20,30,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Lit fill: lighter at top-left, base in the middle, darker bottom-right. */
export function litFill(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.25);
  g.addColorStop(0, shade(color, -0.35));
  g.addColorStop(0.55, color);
  g.addColorStop(1, shade(color, 0.28));
  return g;
}

/** Outline the current path with the sticker style. */
export function outline(ctx, color, w = 1.6) {
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = shade(color, 0.45);
  ctx.stroke();
}

/** Glossy highlight spot. */
export function gloss(ctx, x, y, r, alpha = 0.75) {
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.42, r * 0.28, r * 0.17, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A round, lit, outlined ball — the basic candy/leaf blob. */
export function ball(ctx, x, y, r, color, { glossy = true, line = 1.6 } = {}) {
  if (r <= 0.2) return;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = litFill(ctx, x, y, r, color);
  ctx.fill();
  outline(ctx, color, line);
  if (glossy) gloss(ctx, x, y, r);
}

/** An ellipse version of ball. */
export function oval(ctx, x, y, rx, ry, color, { glossy = true, rot = 0, line = 1.6 } = {}) {
  if (rx <= 0.2 || ry <= 0.2) return;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = litFill(ctx, x, y, Math.max(rx, ry), color);
  ctx.fill();
  outline(ctx, color, line);
  if (glossy) gloss(ctx, x, y, Math.min(rx, ry) * 1.1);
}

/** A tapered, slightly curved stem from (x,y) upward by h, bending by bend. */
export function stem(ctx, x, y, h, w, color, bend = 0) {
  if (h <= 0.5) return;
  const tx = x + bend, ty = y - h;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w / 2 + bend * 0.6, y - h * 0.55, tx - w * 0.32, ty);
  ctx.lineTo(tx + w * 0.32, ty);
  ctx.quadraticCurveTo(x + w / 2 + bend * 0.6, y - h * 0.55, x + w / 2, y);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
  g.addColorStop(0, shade(color, -0.25));
  g.addColorStop(1, shade(color, 0.2));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, color, 1.3);
}

/** A leaf at (x,y) pointing at angle a (radians, 0 = right), length len. */
export function leaf(ctx, x, y, len, a, color) {
  if (len <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0);
  const g = ctx.createLinearGradient(0, -len * 0.4, 0, len * 0.4);
  g.addColorStop(0, shade(color, -0.25));
  g.addColorStop(1, shade(color, 0.15));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, color, 1.2);
  ctx.beginPath();
  ctx.moveTo(len * 0.1, 0);
  ctx.lineTo(len * 0.8, 0);
  ctx.strokeStyle = shade(color, 0.25);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
}

/** A four-point twinkle. t drives the pulse. */
export function sparkle(ctx, x, y, size, t, color = '#ffffff') {
  const s = size * (0.55 + 0.45 * Math.sin(t));
  if (s <= 0.3) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(0, 0, s, 0);
  ctx.quadraticCurveTo(0, 0, 0, s);
  ctx.quadraticCurveTo(0, 0, -s, 0);
  ctx.quadraticCurveTo(0, 0, 0, -s);
  ctx.fill();
  ctx.restore();
}

/** Rounded rectangle path. */
export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A tiny rotated sprinkle (rounded stick). */
export function sprinkle(ctx, x, y, len, a, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  rrect(ctx, -len / 2, -len * 0.2, len, len * 0.4, len * 0.2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Fill the current path with the lit style and outline it. */
export function paint(ctx, color, cx, cy, r, line = 1.4) {
  ctx.fillStyle = litFill(ctx, cx, cy, r, color);
  ctx.fill();
  outline(ctx, color, line);
}

/** Closed polygon from [x,y] points, painted with the lit style. */
export function poly(ctx, pts, color, line = 1.4) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  let cx = 0, cy = 0, r = 0;
  pts.forEach(([x, y]) => { cx += x / pts.length; cy += y / pts.length; });
  pts.forEach(([x, y]) => { r = Math.max(r, Math.hypot(x - cx, y - cy)); });
  paint(ctx, color, cx, cy, r || 1, line);
}

/** Stroke a path twice (dark outline, then colour) — for vines, canes, pretzels. */
export function tube(ctx, buildPath, color, w) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  buildPath();
  ctx.strokeStyle = shade(color, 0.45);
  ctx.lineWidth = w + 2.4;
  ctx.stroke();
  buildPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
  buildPath();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(0.8, w * 0.25);
  ctx.save();
  ctx.translate(-w * 0.18, -w * 0.18);
  ctx.stroke();
  ctx.restore();
}
