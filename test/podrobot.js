// A robot that plays The Cloud-Whale Observatory: it hangs up chimes, builds on whales' backs, untangles
// clouds, smooths frizzy chimes, and drags the flower from lost baby to mama.
import * as R from '../js/antlab/round.js';
import * as P from '../js/antlab/pod.js';

export function play(index, seed = 1, tall = false, { idle = false, tap = true, log = null } = {}) {
  const s = R.newRound(index, { seed, tall }); let k = 0; const seen = {}, why = {}; const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  for (let go = 0; go < 60 * 60 * 16 && s.phase !== 'won' && s.phase !== 'lost'; go++) {
    if (s.phase === 'build') { if (!idle) R.autoBuild(s); log?.(s); R.sendWave(s); }
    R.step(s, 1 / 60); for (const e of R.takeEvents(s)) { seen[e.type] = (seen[e.type] ?? 0) + 1; if (e.type === 'crumbs') why[e.why] = (why[e.why] ?? 0) + 1; }
    if (!tap || idle || ++k % 40) continue;
    const t = s.ants.find((a) => a.kind === 'tanglecloud' && a.anchor); if (t) P.tapSky(s, t.x, t.y);
    const z = s.towers.find((q) => q.frizz > 0); if (z && k % 80 === 0) P.tapSky(s, z.x, z.y);
    const w = s.level.docks && s.ants.find((a) => P.SWIMMERS.has(a.kind) && (a.fleas ? a.docks < 2 : !a.docks && s.ants.some((o) => o.kind === 'sparkflea'))); if (w) P.dock(s, w);
    if (s.flower) {
      const lost = s.ants.filter((a) => a.kind === 'babywhale' && !a.pal), mamas = s.ants.filter((a) => P.SWIMMERS.has(a.kind)), moth = s.ants.find((a) => a.kind === 'cometmoth' && !a.off);
      if (lost.length && mamas.length) { const b = lost.sort((p, q) => far(p, s.flower) - far(q, s.flower))[0], m = mamas.sort((p, q) => far(p, b) - far(q, b))[0]; if (far(b, s.flower) > 60) P.pullFlower(s, b.x, b.y); else P.pullFlower(s, m.x, m.y); } else if (lost.length) P.pullFlower(s, lost[0].x, lost[0].y); else if (moth) P.pullFlower(s, moth.x, moth.y);
    }
  }
  return { s, seen, why };
}
