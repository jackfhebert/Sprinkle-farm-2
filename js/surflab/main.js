// Cream Surf page: hold anywhere (or Space / ↓) to press down; let go to
// fly. The shared shell does the rest.
import * as R from './round.js';
import { createScene } from './scene.js';
import { startLab } from '../minilab/shell.js';

const scene = createScene();
const HOLD_KEYS = new Set([' ', 'ArrowDown', 's', 'S', 'Enter']);

startLab({
  key: 'surf',
  saveKey: 'sprinkle-surf-lab',
  R,
  scene,
  embedTitle: (island) => `Cream Surf: whipped cream is rolling over ${island} island!`,
  hud(s) {
    return {
      stats: [`${s.got}/${s.total}`],
      sub: s.phase === 'done' ? 'You made it!' : s.me.hold ? 'Diving!' : s.me.ground ? 'Hold to dive' : 'Flying!',
      k: R.progress(s),
      stars: R.starsFor(s.got + s.cherries.filter((c) => !c.got && c.x > s.me.x).length, s.total),
    };
  },
  sounds: { cherry: 'pop', jump: 'whistle', smooth: 'crystal', bumpy: 'splash', bounce: 'pop' },
  onEvent(e, game) {
    if (e.type === 'smooth') game.status('Smooth landing!', 900);
    if (e.type === 'cherry') game.hud();
  },
  endText(e) {
    return {
      title: e.stars === 3 ? 'Cherry champion!' : 'Surf\'s up!',
      line: `You grabbed ${e.got} of ${e.total} cherries.` + (e.stars < 3 ? ' Dive down the hills to fly higher!' : ''),
    };
  },
  keys(e, game) {
    if (HOLD_KEYS.has(e.key)) { if (game.canPlay()) R.hold(game.round, true); return true; }
    return false;
  },
  setup(game) {
    window.addEventListener('keyup', (e) => { if (HOLD_KEYS.has(e.key)) R.hold(game.round, false); });
    game.canvas.addEventListener('pointerdown', (e) => {
      if (!game.canPlay()) return;
      e.preventDefault();
      R.hold(game.round, true);
    });
    for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, () => R.hold(game.round, false));
  },
});
