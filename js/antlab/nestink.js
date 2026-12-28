// The Unfinished Margins' adventure levels (inkmaps.js): the things only they have.
// Pure rules, no DOM; nest.js calls these. In a map:
//
// ink: we're inside a sketchbook.
// jars: { kind, x, y, hue }: jump on a paint jar. SPLOSH! Every blank platform of its kind (a span with a shelf)
//   gets painted in, and then it'll hold you.
// rulers: [x, y, w, side]: a ruler stuck in a wall. The nearer the end (side 1: the right one), the higher you jump.
// creases: { kind, x, y, w }: a dotted line. Duck on it and the page folds: paper walls (a span with a block) fall
//   down flat into bridges, and paper stairs pop up.
// chases: { from, to, top, floor, speed }: run past `from`, and a giant rubber comes after you, all the way to `to`.
// swaps: [x, y, w, odd]: platforms out of the old game, or the new one. Every time you jump, they swap over.
// dryers: { kind, x, y }: hair-dryers. Bump one from underneath and it blows: the wet paint dries into steps.
// slick: [x, y, w]: wet paint on the floor. You slide about.
import { make } from './nestwind.js';

export const RULER = 0.55;                   // how much better you jump right at the end of a ruler
export const BEHIND = 4.2, OFF = 1.4;        // how far behind you the rubber starts; how long it takes to roll away after
export const SLIDY = 7;                      // how well your boots grip on wet paint (dry floor: 40)
const HEAD = 1.45;

/** The tops of the paint jars, for bouncing on. */
export const jarTops = (map) => (map.jars ?? []).map((q) => [q.x, q.y]);
/** Bounced on one? */
export function splosh(s, x, y) { const q = s.map.jars.find((o) => o.x === x && o.y === y); if (q && !s.made[q.kind]) make(s, q.kind, 'jar'); }
/** How well you jump from here. */
export function springy(s) {
  const p = s.me, q = (s.map.rulers ?? []).find(([x, y, w]) => p.y === y && p.x > x - 0.3 && p.x < x + w + 0.3); if (!q) return 1;
  const k = (p.x - q[0]) / q[2]; return 1 + RULER * Math.max(0, Math.min(1, q[3] > 0 ? k : 1 - k));
}
/** Ducking on a dotted line? */
export function foldHere(s) { const p = s.me, q = s.map.creases.find((o) => !s.made[o.kind] && p.y === o.y && p.x > o.x - 0.2 && p.x < o.x + o.w + 0.2); if (q) make(s, q.kind, 'crease'); }
/** Bumped your head on a hair-dryer? */
export function bonkDryer(s) {
  const p = s.me; if (p.vy >= 0) return;
  const q = s.map.dryers.find((o) => Math.abs(p.x - o.x) < 0.85 && p.y - HEAD < o.y && p.y - HEAD > o.y - 0.7); if (!q) return;
  p.vy = 1; p.cut = true; if (!s.made[q.kind]) make(s, q.kind, 'dryer'); else s.events.push({ type: 'pfft', x: q.x, y: q.y });
}
export const slippy = (s) => { const p = s.me; return (s.map.slick ?? []).some(([x, y, w]) => p.y === y && p.x > x && p.x < x + w); };
/** Is this one of the platforms that swap, and is it there just now? */
export const swapped = (k, p) => (k === 'a' ? !p.odd : k === 'b' ? Boolean(p.odd) : false);

/** Where a rubber is now (its front edge), or null. */
export const rubberAt = (s, i) => s.rubbers?.[i]?.x ?? null;
/** The giant rubber. It never gets quicker, and it never gets cross: it's only tidying up. */
export function chase(s, h) {
  const p = s.me; s.rubbers ??= s.map.chases.map(() => null);
  for (const [i, c] of s.map.chases.entries()) {
    const dir = Math.sign(c.to - c.from), q = s.rubbers[i], on = p.y > c.top && p.y <= c.floor + 0.6, k = (p.x - c.from) * dir;
    if (!q) {
      const was = s.chased?.[i]; (s.chased ??= [])[i] = on ? k : null;
      if (!p.bubble && on && was != null && was <= 0 && k > 0) { s.rubbers[i] = { x: c.from - dir * BEHIND, end: 0 }; s.events.push({ type: 'rubber', dir }); }
      continue;
    }
    const last = (q.x - c.to) * dir >= 0;
    if (last) { q.end += h; if (q.end > OFF) { s.rubbers[i] = null; s.chased[i] = null; s.events.push({ type: 'phew' }); } continue; }
    if (p.bubble || !on) { if (p.bubble || p.y > c.floor + 1 || p.y < c.top - 1) { s.rubbers[i] = null; s.chased[i] = null; } continue; }
    q.x += dir * c.speed * h;
    if ((p.x - q.x) * dir < 0.35 && k > -BEHIND) return 'rubber';
  }
  return null;
}
