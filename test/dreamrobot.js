// A robot that plays The Backwards Harvest's tower levels: it builds like the others do, pops Zzz bubbles,
// pats sleepy towers awake, and rings the dawn bell when it's busy.
import * as R from '../js/antlab/round.js';
import * as D from '../js/antlab/dream.js';

export function play(index, seed = 1, tall = false, { idle = false, tap = true } = {}) {
  const s = R.newRound(index, { seed, tall }); let k = 0; const seen = {};
  for (let go = 0; go < 60 * 60 * 14 && s.phase !== 'won' && s.phase !== 'lost'; go++) {
    if (s.phase === 'build') { if (!idle) R.autoBuild(s); R.sendWave(s); }
    R.step(s, 1 / 60); for (const e of R.takeEvents(s)) seen[e.type] = (seen[e.type] ?? 0) + 1;
    if (!tap || idle || ++k % 50) continue;
    if (s.zzz[0]) D.tapNight(s, s.zzz[0].x, s.zzz[0].y);
    const t = s.towers.find((q) => q.lull > 0); if (t) D.tapNight(s, t.x, t.y);
    if (s.bell && s.ants.length > 6) D.tapNight(s, s.bell.x, s.bell.y);
  }
  return { s, seen };
}
