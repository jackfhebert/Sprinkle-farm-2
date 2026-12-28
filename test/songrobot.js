// A robot that plays The Grand Orchestra: it aims the beetles, builds what the level's plan says, claps the
// claws, ties up snipped strings, and (tap) drums along on the beat.
import * as R from '../js/antlab/round.js';
import { clap, phase, strings, tapDrum, tapSong } from '../js/antlab/song.js';

export function play(index, seed = 1, tall = false, { idle = false, tap = false } = {}) {
  const s = R.newRound(index, { seed, tall }), seen = {};
  for (let go = 0; go < 60 * 1800 && s.phase !== 'won' && s.phase !== 'lost'; go++) {
    if (s.phase === 'build') { if (!idle) R.autoBuild(s); R.sendWave(s); } else if (!idle && go % 120 === 0) R.autoBuild(s);
    R.step(s, 1 / 60); for (const e of R.takeEvents(s)) seen[e.type] = (seen[e.type] ?? 0) + 1;
    if (idle) continue;
    if (tap && go % 6 === 0 && phase(s) < 0.12) tapDrum(s, s.towers.find((t) => t.kind === 'drum') ?? null);
    if (go % 60 === 0) { for (const c of s.song.claws) if (!c.rest) clap(s, c); for (const g of strings(s)) if (g.cut) tapSong(s, (g.a.x + g.b.x) / 2, (g.a.y + g.b.y) / 2); }
  }
  return { s, seen };
}
