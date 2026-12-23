// Syrup Shove page: arrow keys (or WASD), a swipe, or a tap beside the chef
// to step; Undo and Start over buttons (Z / R). The shared shell does the rest.
import * as S from './round.js';
import { createScene } from './scene.js';
import { startLab } from '../minilab/shell.js';

const $ = (id) => document.getElementById(id);
const scene = createScene();
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };

startLab({
  key: 'shove',
  saveKey: 'sprinkle-shove-lab',
  R: S,
  scene,
  embedTitle: (island) => `Syrup Shove: syrup is spilling on ${island} island!`,
  pad: (W) => ({ top: W < 560 ? 96 : 84, bottom: W < 560 ? 84 : 90 }),
  hud(s) {
    showButtons(s);
    return {
      stats: [`${S.plugged(s)}/${s.puddles}`, String(s.moves)],
      sub: s.phase === 'done' ? 'All plugged!' : `Best: ${S.par(s)} steps`,
      k: S.progress(s),
      stars: S.starsFor(Math.max(s.moves, 0), S.par(s)),
    };
  },
  sounds: { walk: 'step', push: 'crunch', slide: 'rustle', plug: 'splash', bump: 'tick', undo: 'pop', restart: 'whistle' },
  onEvent(e, game) {
    if (e.type === 'plug' && e.left) game.status(e.left === 1 ? 'One more puddle!' : `${e.left} puddles to go`, 1400);
    if (e.type === 'push' || e.type === 'walk' || e.type === 'undo' || e.type === 'restart') game.hud();
  },
  endText(e) {
    return {
      title: e.stars === 3 ? 'Spotless!' : 'All the syrup is plugged!',
      line: `You did it in ${e.moves} steps.` + (e.moves > e.par + 2 ? ` It can be done in ${e.par}!` : ''),
    };
  },
  keys(e, game) {
    const dir = KEYS[e.key];
    if (dir) { if (game.canPlay()) S.step1(game.round, dir); return true; }
    if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace' || e.key === 'u' || e.key === 'U') { if (game.canPlay()) S.undo(game.round); return true; }
    if (e.key === 'r' || e.key === 'R') { if (game.canPlay()) S.restart(game.round); return true; }
    return false;
  },
  setup(game) {
    $('undoBtn').onclick = () => { if (game.canPlay()) { S.undo(game.round); game.flush(); } $('undoBtn').blur(); };
    $('restartBtn').onclick = () => { if (game.canPlay()) { S.restart(game.round); game.flush(); } $('restartBtn').blur(); };
    // A swipe steps that way; a tap steps toward where you tapped.
    let down = null;
    game.canvas.addEventListener('pointerdown', (e) => {
      if (!game.canPlay()) return;
      e.preventDefault();
      down = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', (e) => {
      if (!down || !game.canPlay()) { down = null; return; }
      let dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) < 18) {
        const [mx, my] = scene.chefAt();
        dx = e.clientX - mx; dy = e.clientY - my;
        if (Math.hypot(dx, dy) < 12) { down = null; return; }
      }
      down = null;
      S.step1(game.round, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      game.flush();
    });
  },
});

function showButtons(s) {
  const any = s.history.length > 0 && s.phase === 'play';
  for (const id of ['undoBtn', 'restartBtn']) {
    $(id).disabled = !any;
    $(id).style.opacity = any ? 1 : 0.55;
  }
}
