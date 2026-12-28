// A robot that plays The Unfinished Margins' tower levels: it builds like the others do, claps the page
// shut when it's busy, draws walls in front of the Badger, and sends him after smudges once he's a friend.
import * as R from '../js/antlab/round.js';
import * as P from '../js/antlab/paper.js';

export function play(index, seed = 1, tall = false, { idle = false, tap = true } = {}) {
  const s = R.newRound(index, { seed, tall }); let k = 0; const seen = {};
  for (let go = 0; go < 60 * 60 * 14 && s.phase !== 'won' && s.phase !== 'lost'; go++) {
    if (s.phase === 'build') { if (!idle) R.autoBuild(s); R.sendWave(s); }
    R.step(s, 1 / 60); for (const e of R.takeEvents(s)) seen[e.type] = (seen[e.type] ?? 0) + 1;
    if (!tap || ++k % 30) continue;
    if (s.pal && !s.pal.to && s.blots.length) { const b = [...s.blots].sort((p, q) => q.r - p.r)[0]; P.tapPage(s, b.x, b.y); }
    if (s.fold && s.ants.length > 5) P.tapPage(s, s.tall ? s.W / 2 : 20, s.tall ? 20 : s.H / 2);
    const a = s.level.draw?.live && s.ants.find((o) => o.kind === 'badger');
    if (a && s.pencil.left >= 1 && !P.wallAhead(s, a)) { const p = R.pointAt(s, a.d + 40, a.route); P.drawWall(s, Math.floor(p.x / R.TILE), Math.floor(p.y / R.TILE)); }
  }
  return { s, seen };
}
