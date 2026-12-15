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
  // A wide, soft shadow, nudged down-right (the light is top-left)...
  const g = ctx.createRadialGradient(x + rx * 0.08, y, 0, x + rx * 0.08, y, rx);
  g.addColorStop(0, `rgba(40,20,30,${alpha})`);
  g.addColorStop(0.6, `rgba(40,20,30,${alpha * 0.45})`);
  g.addColorStop(1, 'rgba(40,20,30,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.08, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // ...and a tighter, darker contact shadow right underneath.
  const c = ctx.createRadialGradient(x, y, 0, x, y, rx * 0.5);
  c.addColorStop(0, `rgba(40,20,30,${alpha * 0.8})`);
  c.addColorStop(1, 'rgba(40,20,30,0)');
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.5, ry * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Lit fill: lighter at top-left, base in the middle, darker bottom-right. */
export function litFill(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.46, r * 0.04, x - r * 0.1, y - r * 0.12, r * 1.32);
  g.addColorStop(0, shade(color, -0.42));
  g.addColorStop(0.22, shade(color, -0.16));
  g.addColorStop(0.55, color);
  g.addColorStop(0.82, shade(color, 0.26));
  // Reflected light just inside the shadowed edge makes it read as round.
  g.addColorStop(1, mix(shade(color, 0.18), '#fff3d6', 0.22));
  return g;
}

/** Outline the current path with the sticker style. */
export function outline(ctx, color, w = 1.6) {
  ctx.lineWidth = w * 0.85;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = shade(color, 0.44);
  ctx.globalAlpha *= 0.92;
  ctx.stroke();
  ctx.globalAlpha /= 0.92;
}

/** Glossy highlight spot. */
export function gloss(ctx, x, y, r, alpha = 0.75) {
  ctx.save();
  const hx = x - r * 0.36, hy = y - r * 0.4;
  ctx.translate(hx, hy);
  ctx.rotate(-0.6);
  ctx.scale(1, 0.62);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.42);
  g.addColorStop(0, `rgba(255,255,255,${alpha * 0.8})`);
  g.addColorStop(0.45, `rgba(255,255,255,${alpha * 0.35})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The glint.
  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, alpha * 1.15)})`;
  ctx.beginPath();
  ctx.ellipse(hx - r * 0.04, hy - r * 0.03, r * 0.11, r * 0.07, -0.6, 0, Math.PI * 2);
  ctx.fill();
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
  if (w >= 2.5) {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.22, y - h * 0.08);
    ctx.quadraticCurveTo(x - w * 0.22 + bend * 0.6, y - h * 0.55, tx - w * 0.12, ty + h * 0.08);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(0.6, w * 0.16);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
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
  const g = ctx.createLinearGradient(len * 0.2, -len * 0.4, len * 0.6, len * 0.4);
  g.addColorStop(0, shade(color, -0.32));
  g.addColorStop(0.5, color);
  g.addColorStop(1, shade(color, 0.22));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, color, 1.1);
  // Midrib and side veins.
  ctx.beginPath();
  ctx.moveTo(len * 0.06, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.05, len * 0.86, 0);
  for (const k of [0.3, 0.5, 0.7]) {
    ctx.moveTo(len * k, -len * 0.02);
    ctx.lineTo(len * (k + 0.12), -len * 0.15 * (1 - k * 0.6));
    ctx.moveTo(len * k, len * 0.0);
    ctx.lineTo(len * (k + 0.12), len * 0.15 * (1 - k * 0.6));
  }
  ctx.strokeStyle = shade(color, 0.28);
  ctx.globalAlpha *= 0.7;
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.globalAlpha /= 0.7;
  // A soft shine on the upper half.
  ctx.beginPath();
  ctx.ellipse(len * 0.42, -len * 0.12, len * 0.2, len * 0.05, -0.12, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fill();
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
  volume(ctx, cx, cy, r);
  outline(ctx, color, line);
}

/**
 * Soft shading inside the current path: a lit top edge and a shaded
 * underside, so flat shapes read as rounded, pillowy solids. Keeps the path.
 */
export function volume(ctx, cx, cy, r) {
  if (r < 2) return;
  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(cx - r * 0.3, cy - r, cx + r * 0.3, cy + r);
  g.addColorStop(0, 'rgba(255,255,255,0.3)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.06)');
  g.addColorStop(0.62, 'rgba(42,16,32,0)');
  g.addColorStop(1, 'rgba(42,16,32,0.2)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4);
  ctx.restore();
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

/**
 * Light over a whole scene: a soft warm wash of sunlight from the top-left
 * and a gentle darkening toward the far corner, so everything sits in one light.
 */
export function sunlight(ctx, w, h) {
  ctx.save();
  const g = ctx.createRadialGradient(w * 0.12, -h * 0.1, 0, w * 0.12, -h * 0.1, Math.max(w, h) * 0.9);
  g.addColorStop(0, 'rgba(255,243,214,0.22)');
  g.addColorStop(0.5, 'rgba(255,243,214,0.06)');
  g.addColorStop(1, 'rgba(255,243,214,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const d = ctx.createLinearGradient(w * 0.3, h * 0.3, w, h);
  d.addColorStop(0, 'rgba(40,20,60,0)');
  d.addColorStop(1, 'rgba(40,20,60,0.08)');
  ctx.fillStyle = d;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
