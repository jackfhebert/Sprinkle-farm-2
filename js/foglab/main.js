// Lighthouse Steer page: hold (or drag) on the sea and the boat sails that
// way; or the arrow keys / WASD. The shared shell does the rest.
import * as R from './round.js';
import { createScene } from './scene.js';
import { startLab } from '../minilab/shell.js';

const scene = createScene();
const WAYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
const held = new Set();

function steerKeys(game) {
  let dx = 0, dy = 0;
  for (const k of held) { dx += WAYS[k][0]; dy += WAYS[k][1]; }
  R.steerWay(game.round, Math.sign(dx), Math.sign(dy));
}

startLab({
  key: 'fog',
  saveKey: 'sprinkle-fog-lab',
  R,
  scene,
  embedTitle: (island) => `Lighthouse Steer: fog is rolling over ${island} island!`,
  hud(s) {
    const lit = s.houses.filter((h) => h.lit).length;
    return {
      stats: [String(s.bonks), `${lit}/${s.houses.length}`],
      sub: s.phase === 'done' ? 'Home to the dock!' : 'Find the blinking light',
      k: R.progress(s),
      stars: R.starsFor(s.bonks),
    };
  },
  sounds: { bonk: 'crunch', lit: 'unlock' },
  onEvent(e, game) {
    if (e.type === 'lit') game.status('A lighthouse lights the way!', 1600);
    if (e.type === 'bonk') game.status(e.bonks === 1 ? 'Bonk! Careful of the rock candy' : 'Bonk!', 900);
    if (e.type === 'bonk' || e.type === 'lit') game.hud();
  },
  endText(e) {
    return {
      title: e.stars === 3 ? 'Not a single bonk!' : 'Safe at the dock!',
      line: e.bonks ? `You found the way with ${e.bonks} ${e.bonks === 1 ? 'bonk' : 'bonks'}.` : 'You found the way through the fog!',
    };
  },
  keys(e, game) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!WAYS[k]) return false;
    held.add(k);
    if (game.canPlay()) steerKeys(game);
    return true;
  },
  setup(game) {
    window.addEventListener('keyup', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!WAYS[k]) return;
      held.delete(k);
      steerKeys(game);
    });
    let down = false;
    const aim = (e) => R.steerTo(game.round, scene.toSea(e.clientX, e.clientY));
    game.canvas.addEventListener('pointerdown', (e) => {
      if (!game.canPlay()) return;
      e.preventDefault();
      down = true;
      aim(e);
    });
    game.canvas.addEventListener('pointermove', (e) => { if (down && game.canPlay()) aim(e); });
    for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, () => { if (down) { down = false; R.steerTo(game.round, null); } });
  },
});
