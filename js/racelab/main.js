// Fair Race page: the kart goes by itself. Hold or drag where you want to go
// (or the arrow keys), let go and it follows the road; Use it! (or Space)
// uses a prize. The shared shell does the rest.
import * as R from './round.js';
import { createScene } from './scene.js';
import { startLab } from '../minilab/shell.js';

const scene = createScene();
const held = new Set();
const LEFT = new Set(['ArrowLeft', 'a']), RIGHT = new Set(['ArrowRight', 'd']), USE = new Set([' ', 'ArrowUp', 'w', 'Enter']);
const ITEM_WORD = { boost: 'a sprinkle boost', gumball: 'a gumball', syrup: 'a syrup puddle', bubble: 'a bubble', rocket: 'a rocket' };
const $ = (id) => document.getElementById(id);

function showUse(s) {
  const b = $('useBtn');
  if (!b) return;
  const item = s.me.item;
  b.hidden = !item || s.phase === 'done';
  if (item) b.textContent = `Use it! ${R.itemIcon(item)}`;
}

startLab({
  key: 'race',
  saveKey: 'sprinkle-race-lab',
  R,
  scene,
  embedTitle: () => 'Fair Race: the Farm Fair is here!',
  hud(s) {
    showUse(s);
    return {
      stats: [R.placeWord(s.place), `${R.lapOf(s)}/${s.laps}`],
      sub: s.phase === 'count' ? 'Get ready...' : s.me.item ? 'Press Use it!' : 'Steer, or let go to follow the road',
      k: R.progress(s),
      stars: s.phase === 'count' ? 3 : R.starsFor(s.place),
    };
  },
  sounds: { beep: 'tick', go: 'whistle', boost: 'golden', item: 'ready', shoot: 'blast', drop: 'splash', bonk: 'pop', boing: 'pop', jump: 'yip', splash: 'splash', lap: 'ready', bubble: 'ready', bubblepop: 'pop', rocket: 'blast', cannon: 'blast', land: 'pop', cake: 'golden', train: 'whistle' },
  onEvent(e, game) {
    if (e.type === 'item') { game.status(`You got ${ITEM_WORD[e.item] ?? 'a prize'}!`, 1600); game.hud(); }
    if (e.type === 'lap') game.status(e.lap === e.of ? 'Last lap!' : `Lap ${e.lap} of ${e.of}`, 1600);
    if (e.type === 'go') game.status('Go go go!', 1000);
    if (e.type === 'bonk' && e.me) game.status('Spinny! Hee hee', 1000);
    if (e.type === 'cake') game.status('You\'re HUGE!', 1400);
    if (e.type === 'coffee') game.status('The Ant King stops for coffee. Go!', 1600);
    if (e.type === 'cannon') game.status('Ka-boom! Wheeee!', 1000);
    if (e.type === 'bubblepop') game.status('Pop! The bubble saved you', 1200);
    if (['shoot', 'drop', 'boost', 'bubble', 'rocket'].includes(e.type)) game.hud();
  },
  endText(e) {
    return {
      title: e.place === 1 ? 'You won the race!' : e.place === 2 ? 'Second place!' : 'You finished the race!',
      line: `You came ${R.placeWord(e.place)} of ${e.of}.` + (e.place > 1 ? ' Can you win it next time?' : ''),
    };
  },
  beforeStep(game) {
    if (game.demo) return;
    let v = 0;
    for (const k of held) v += LEFT.has(k) ? -1 : RIGHT.has(k) ? 1 : 0;
    if (held.size) R.steer(game.round, v);
    else if (game.round.steer != null) R.steer(game.round, null);
  },
  keys(e, game) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (LEFT.has(k) || RIGHT.has(k)) { held.add(k); return true; }
    if (USE.has(k)) { if (game.canPlay()) R.useItem(game.round); return true; }
    return false;
  },
  setup(game) {
    window.addEventListener('keyup', (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
    window.addEventListener('blur', () => held.clear());
    let down = false;
    const aim = (e) => { const p = scene.toField(e.clientX, e.clientY); R.aimAt(game.round, p.x, p.y); };
    game.canvas.addEventListener('pointerdown', (e) => {
      if (!game.canPlay()) return;
      e.preventDefault();
      down = true;
      aim(e);
    });
    game.canvas.addEventListener('pointermove', (e) => { if (down && game.canPlay()) aim(e); });
    for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { down = false; R.aimAt(game.round, null); });
    $('useBtn').onclick = () => { if (game.canPlay()) { R.useItem(game.round); game.flush(); game.hud(); } $('useBtn').blur(); };
  },
});
