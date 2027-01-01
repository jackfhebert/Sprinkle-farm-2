// The hot burrows under The Giant Burrow (pure, no DOM): what only they have. In a map:
//
// flames: [x, y, period, start]: a grate in the floor. It glows, and then warm fire puffs up out of it. It only knocks you over.
// pools: [x, y, wide]: hot syrup, level with the floor. You can't stand in it, it makes you HOP. So hop across, or ride over it.
// (And cinnamon balls and popcorn, rolling along: they're rollers, in nestwet.js.)
import { knockOver } from './nestwet.js';

const GLOW = 0.45, LIT = 0.7, HOP = -11; // (how far round its time a grate starts to glow, and then to puff)

/** How a grate is just now: { glow: 0 to 1, lit: 0 to 1 }. */
export function flameAt(s, [, , period, start]) {
  const k = ((s.clock + start) % period) / period;
  return { glow: k < GLOW ? 0 : Math.min(1, (k - GLOW) / (LIT - GLOW)), lit: k < LIT ? 0 : Math.sin(((k - LIT) / (1 - LIT)) * Math.PI) };
}
/** Standing in hot syrup? Hop! (test/nestrobot.js does this too, so what it can get to is right.) */
export function hotFoot(s) {
  const p = s.me;
  if (!s.map.pools || !p.ground || p.bubble || !s.map.pools.some(([x, y, w]) => p.x > x && p.x < x + w && Math.abs(p.y - y) < 0.05)) return false;
  Object.assign(p, { vy: HOP, cut: true, ground: false, low: false }); s.events.push({ type: 'hotfoot', x: p.x, y: p.y });
  return true;
}
export function hotStep(s) {
  const p = s.me; if (p.bubble) return;
  hotFoot(s);
  for (const f of s.map.flames ?? []) if (Math.abs(p.x - f[0] - 0.5) < 0.7 && p.y < f[1] + 0.1 && p.y > f[1] - 2 && flameAt(s, f).lit > 0.35) { knockOver(s, Math.sign(p.x - f[0] - 0.5) || 1, 'fire'); return; }
}
