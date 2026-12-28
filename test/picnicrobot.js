// A robot that plays The Forever Picnic: it builds what the level's plan says, sends runners, taps the captain, the
// crayon and the drawbridge, and (snap) photographs silly poses.
import * as R from '../js/antlab/round.js';
import { captain, sendRunner, tapFeast } from '../js/antlab/picnic.js';

export function play(index, seed = 1, tall = false, { idle = false, snap = true } = {}) {
  const s = R.newRound(index, { seed, tall }), seen = {};
  for (let go = 0; go < 60 * 2400 && s.phase !== 'won' && s.phase !== 'lost'; go++) {
    if (s.phase === 'build') { if (!idle) R.autoBuild(s); R.sendWave(s); } else if (!idle && go % 120 === 0) R.autoBuild(s);
    R.step(s, 1 / 60); for (const e of R.takeEvents(s)) seen[e.type] = (seen[e.type] ?? 0) + 1;
    if (idle || go % 60) continue; const F = s.feast, front = Math.max(0, ...s.ants.map((a) => a.d));
    if (F.captain && s.ants.length > 3) captain(s); if (F.lane && s.sugar >= 2 && go % 240 === 0) sendRunner(s);
    if (F.doodle && s.ants.length) tapFeast(s, F.doodle.x, F.doodle.y); if (F.bridge && front > F.bridge.d - 200) tapFeast(s, F.bridge.x, F.bridge.y);
    if (snap && go % 240 === 0) for (const a of s.ants) if (a.pose > 0) { const p = R.antAt(s, a); tapFeast(s, p.x, p.y); break; }
  }
  return { s, seen };
}
