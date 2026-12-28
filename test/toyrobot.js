// A robot that plays The Toybox Coup's tower levels: it builds like the others do, and taps what there is to tap.
import * as R from '../js/antlab/round.js';
import * as T from '../js/antlab/toys.js';

/** Taps, one every so often, like somebody small would. */
export function tapAbout(s) {
  if (s.waveT % 0.5 > 0.034) return;
  const near = (p, far) => s.ants.filter((a) => Math.hypot(R.antAt(s, a).x - p.x, R.antAt(s, a).y - p.y) < far).length;
  const f = s.fuses?.find((q) => q.lit > 0); if (f) return T.poke(s, f.x, f.y);
  if (s.lens?.heat > 55 && !s.lens.rest) return T.poke(s, s.lens.x, s.lens.y);
  for (const b of s.draws ?? []) if (!b.up && !b.rest && near(b, 60) > 1) return T.poke(s, b.x, b.y);
  for (const t of [...s.towers, ...(s.bonus ?? [])]) if (t.kind === 'domino' && t.ready) {
    const lane = T.laneOf(s, t); let n = 0;
    for (const a of s.ants) if ((a.route ?? 0) === lane.route && a.d < lane.d + 20 && a.d > lane.d - T.rowLong(t) * R.TILE) n++;
    if (n >= 3 || (n && s.queue.length === 0)) return T.tip(s, t);
  }
  const q = s.sprinkles?.[0]; if (q) return T.poke(s, q.x, q.y);
}
/** Play one through: { phase, wave, kept: candies left after each wave, ev }. */
export function play(i, { seed = 1, tall = false, tough = 1, only = null, idle = false, taps = true, cards = null } = {}) {
  const s = R.newRound(i, { seed, tall }), L = s.level, ev = {}, kept = [];
  s.level = { ...L, tough: L.tough * tough, only: only ?? L.only };
  let secs = 0;
  while (s.phase === 'build') {
    if (!idle) R.autoBuild(s);
    if (cards) for (const t of s.towers) if (t.kind === 'progbot') t.cards = [...cards];
    R.sendWave(s);
    let t = 0;
    for (; t < 300 && s.phase === 'wave'; t += 1 / 30) { R.step(s, 1 / 30); if (taps && !idle) tapAbout(s); for (const e of R.takeEvents(s)) ev[e.type] = (ev[e.type] ?? 0) + 1; }
    secs += t; kept.push(R.CANDIES - s.stolen); if (t >= 300) return { phase: 'STUCK', s, ev, kept, secs, wave: s.wave };
  }
  return { phase: s.phase, wave: s.wave, kept, ev, secs, s };
}
