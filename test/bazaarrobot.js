// A robot that plays The Sugar-Microbe Bazaar's tower levels: it sorts, and taps what there is to tap.
import * as R from '../js/antlab/round.js';
import { mind } from '../js/antlab/bazaar.js';

/** Play one through: { phase, wave, left, why: { what went wrong: how often }, ev, s }. */
export function play(i, { seed = 1, tall = false, idle = false, taps = true, only = null } = {}) {
  const s = R.newRound(i, { seed, tall }), ev = {}, why = {};
  if (only) s.level = { ...s.level, only };
  while (s.phase === 'build') {
    if (!idle) R.autoBuild(s);
    R.sendWave(s);
    let t = 0, n = 0;
    for (; t < 300 && s.phase === 'wave'; t += 1 / 30) { R.step(s, 1 / 30); if (taps && !idle && ++n % 8 === 0) mind(s); for (const e of R.takeEvents(s)) { ev[e.type] = (ev[e.type] ?? 0) + 1; if (e.type === 'fuss') why[e.why] = (why[e.why] ?? 0) + 1; } }
    if (t >= 300) return { phase: 'STUCK', wave: s.wave, s, ev, why };
  }
  return { phase: s.phase, wave: s.wave, left: s.candies, why, ev, s };
}
