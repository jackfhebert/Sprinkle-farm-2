// Pieces shared by many crops: the seed and sprout stages, ready sparkles,
// and a vine path helper.
import { CANDY, EARTH } from './palette.js';
import { oval, stem, leaf, sparkle, ease, range } from './kit.js';

/** Seed on the mound with a twinkle, fading out as the sprout appears. */
export function seed(ctx, p, t) {
  const k = 1 - range(p, 0.07, 0.12);
  if (k <= 0) return;
  oval(ctx, 0, -2, 3.2 * k, 2.4 * k, CANDY.caramel, { line: 1 });
  sparkle(ctx, 4, -7, 3 * k, t * 4);
}

/** Two-leaf sprout, fading out once the crop's own body takes over. */
export function sprout(ctx, p, color = EARTH.leaf, until = 0.42) {
  const k = ease.back(range(p, 0.08, 0.3));
  const fade = 1 - range(p, until - 0.04, until + 0.06);
  if (k <= 0 || fade <= 0) return;
  ctx.globalAlpha = fade;
  stem(ctx, 0, 0, 7 * k, 2.4, color);
  leaf(ctx, 0, -6 * k, 8 * k, -2.5, color);
  leaf(ctx, 0, -6 * k, 8 * k, -0.6, color);
  ctx.globalAlpha = 1;
}

/** Seed + sprout together: the shared start of every crop. */
export function early(ctx, p, t, color, until) {
  seed(ctx, p, t);
  sprout(ctx, p, color, until);
}

/**
 * Now-and-then twinkles round a ripe crop: each one flashes briefly and then
 * rests, so a whole field of ripe crops shimmers instead of glittering nonstop.
 */
export function readySparkles(ctx, t, top, w, n = 3, color = '#ffffff') {
  for (let i = 0; i < Math.min(n, 2); i++) {
    const ph = t * 1.6 + i * 2.9 + top * 0.37;
    const cyc = Math.floor(ph / (Math.PI * 2));
    const k = Math.max(0, Math.sin(ph)) ** 4;
    if (k < 0.05) continue;
    const x = Math.sin(i * 7.3 + cyc * 1.7) * w;
    const y = top + Math.cos(i * 3.1 + cyc) * w * 0.5;
    // sparkle() pulses with sin(t); pass π/2 so its size is just k.
    sparkle(ctx, x, y, 4.2 * k, Math.PI / 2, color);
  }
}

/** Point k (0 base → 1 tip) along a wavy vine of height h. */
export const vinePoint = (k, h, amp, freq, phase = 0) => [Math.sin(k * freq + phase) * amp * Math.min(1, k * 3), -k * h];

/** Build a vine path from base to `upto` (0..1) of its length. */
export function vinePath(ctx, h, amp, freq, phase = 0, upto = 1) {
  ctx.beginPath();
  const n = 24;
  for (let i = 0; i <= n * upto; i++) {
    const [x, y] = vinePoint(i / n, h, amp, freq, phase);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
}
