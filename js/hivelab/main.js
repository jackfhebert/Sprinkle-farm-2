// Hive Herd page: hold or drag on the meadow and the flower goes there
// (the bees follow it); or the arrow keys / WASD. The shared shell does the rest.
import * as R from './round.js';
import { createScene } from './scene.js';
import { startLab } from '../minilab/shell.js';

const scene = createScene();
const WAYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
const held = new Set();
const COLOUR_WORD = { pink: 'pink', blue: 'blue', lemon: 'orange' };

startLab({
  key: 'hive',
  saveKey: 'sprinkle-hive-lab',
  R,
  scene,
  embedTitle: (island) => `Hive Herd: gummy bees are buzzing round ${island} island!`,
  hud(s) {
    return {
      stats: [`${s.home}/${s.total}`, `${Math.floor(s.time)}s`],
      sub: s.phase === 'done' ? 'Everyone is home!' : `Best: ${R.par(s)}s`,
      k: R.progress(s),
      stars: R.starsFor(s.time, R.par(s)),
    };
  },
  sounds: { home: 'giggle', wake: 'tick', wrong: 'pop', puff: 'rustle', join: 'tick', lured: 'yip', hole: 'pop', paint: 'splash', nap: 'step' },
  onEvent(e, game) {
    if (e.type === 'home') game.hud();
    if (e.type === 'lured') game.status('A butterfly took a bee! Bring the flower close', 1800);
    if (e.type === 'nap') game.status('One nodded off! Go close to wake it', 1600);
    if (e.type === 'home' && game.round.bees.find((b) => b.id === e.id)?.queen) game.status('The Queen is home! Here come the rest', 2200);
    if (e.type === 'wrong') game.status(`That's not its hive! It wants the ${COLOUR_WORD[e.colour] ?? e.colour} one`, 1800);
  },
  endText(e) {
    return {
      title: e.stars === 3 ? 'Buzzing brilliant!' : 'All the bees are home!',
      line: `Everyone home in ${Math.round(e.time)} seconds.` + (e.stars < 3 ? ` Can you do it in ${e.par}?` : ''),
    };
  },
  beforeStep(game, dt) {
    if (!held.size || game.demo) return;
    let dx = 0, dy = 0;
    for (const k of held) { dx += WAYS[k][0]; dy += WAYS[k][1]; }
    const f = game.round.flower;
    R.aim(game.round, f.x + dx * R.FLOWER_SPEED * dt * 1.5, f.y + dy * R.FLOWER_SPEED * dt * 1.5);
  },
  keys(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!WAYS[k]) return false;
    held.add(k);
    return true;
  },
  setup(game) {
    window.addEventListener('keyup', (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
    window.addEventListener('blur', () => held.clear());
    let down = false;
    const aim = (e) => { const p = scene.toField(e.clientX, e.clientY); R.aim(game.round, p.x, p.y); };
    game.canvas.addEventListener('pointerdown', (e) => {
      if (!game.canPlay()) return;
      e.preventDefault();
      down = true;
      aim(e);
    });
    game.canvas.addEventListener('pointermove', (e) => { if ((down || e.pointerType === 'mouse') && game.canPlay()) aim(e); });
    for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { down = false; });
  },
});
