// The sneaking levels (Into the Anthill and the ones under it) on the page: their keys and buttons, HUD
// lines and sounds, and remembering what you've found.
import * as N from './nest.js';
import { createNestScene } from './nestscene.js';

const KEYS = {
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'up', w: 'up', W: 'up', ' ': 'up', z: 'up', Z: 'up',
  ArrowDown: 'down', s: 'down', S: 'down', x: 'pogo', X: 'pogo', p: 'pogo', P: 'pogo', Shift: 'pogo',
};
export const SOUND = {
  jump: 'step', boing: 'whistle', thump: 'crunch', crunch: 'crunch', candy: 'harvest', key: 'unlock', cube: 'tick', door: 'plow', locked: 'rustle', lantern: 'ready',
  dressed: 'giggle', undressed: 'rip', antsOnly: 'rustle', hello: 'yip', hmm: 'tick', aboard: 'plow', roll: 'cannon', arrive: 'ready', lever: 'unlock', smash: 'boom',
  spotted: 'yip', lost: 'rustle', bonk: 'pop', clonk: 'crystal', woke: 'yip', hide: 'rustle', caught: 'splash', queen: 'yip', queenLooks: 'whistle', out: 'splash', win: 'fanfare', notYet: 'rustle',
};

/** What a pulled lever means: [as it was, the other way]. */
const LEVERS = {
  red: ['Clunk! The red cart goes to the Pump Room now', 'Clunk! The red cart goes to the Gem Room now'],
  green: ['Clunk! The green cart goes to Crystal Corner now', 'Clunk! The green cart goes to the Secret Seam now'],
};
/** First-time tips in each place. say(touch, keys): the one that fits what you're playing with. */
const TIPS = {
  hill(p, once, say, s) {
  if (p.x > 7 && p.y === 8) once('mush', say('See its light? Don\'t get in it! Hold the down button at a mushroom to hide', 'See its light? Don\'t get in it! Hold ↓ at a mushroom to hide'), 5000);
  if (p.x > 18.5 && p.x < 23 && p.y === 8) once('sleep', say('Shhh! It\'s asleep. Hold the down button and tiptoe past', 'Shhh! It\'s asleep. Hold ↓ and tiptoe past'), 4500);
  if (p.x > 28 && p.x < 40 && p.y <= 12) once('pogo', say('Too high? Tap the pogo, then hold the pink button for BIG bounces. But it\'s noisy!', 'Too high? Press X for your pogo, then hold Space for BIG bounces. But it\'s noisy!'), 6500);
  if (Math.abs(p.x - 33.5) < 1.2 && p.y === 12) once('rope', say('A liquorice rope! Hold the down button to climb down', 'A liquorice rope! Hold ↓ to climb down'), 4000);
  if (p.x > 18 && p.x < 20 && p.y === 20) once('crawl', 'A tiny tunnel! Ants don\'t fit, but you do if you duck', 4000);
  if (p.x > 49 && p.y === 22) once('vent', 'Hop into the fizz! It blows you up, up, up', 3600);
  if (N.roomAt(s, p.x, p.y)?.[4] === 'The Queen\'s Hall') once('queenRoom', 'The Queen is asleep! Crackers crunch, so tiptoe', 5000);
  },
  school(p, once, say) {
    if (p.x > 5.5 && p.x < 9 && p.y === 8 && !p.dressed) once('peg', 'An ant costume! Walk up to the peg to put it on', 4500);
    if (p.x > 15.5 && p.x < 18 && p.y === 8 && !p.dressed) once('gate', 'Only ants may come in here. Good thing there\'s a costume on a peg!', 4500);
    if (p.x > 36 && p.x < 38 && p.y === 8) once('ropeS', say('A liquorice rope! Hold the down button to climb down', 'A liquorice rope! Hold ↓ to climb down'), 4000);
    if (p.x > 18 && p.x < 20.5 && p.y === 20) once('crawl', 'A tiny tunnel! Duck to crawl in. The costume won\'t fit', 4000);
    if (p.x > 41 && p.y === 32) once('shh', 'It\'s the library. Shhh! Crackers crunch, so tiptoe', 4000);
    if (p.x < 34 && p.y > 24 && p.y <= 32) once('hall', 'Assembly! March past the teacher and don\'t stop', 4000);
  },
  mine(p, once, say) {
    if (p.x > 11 && p.x < 15 && p.y === 9) once('cart', 'A mine cart! Walk up to it and hop in', 4000);
    if (p.x > 41 && p.x < 50 && p.y <= 9) once('lever', 'See the lever up there? It sends the red cart somewhere else', 4500);
    if (p.x > 33 && p.x < 38 && p.y === 20) once('lever2', 'This lever changes where the green cart goes!', 4000);
    if (p.x > 53 && p.x < 59 && p.y === 28) once('bridge', 'The bridge is broken! Ride the cart, then jump to the other one', 4500);
    if (p.x > 64 && p.x < 72 && p.y === 28) once('ventM', 'Hop into the fizz! It blows you up, up, up', 3600);
  },
};

/** $: get an element. status, sound, onWin: the page's. saved/save: what to carry on with, and how to keep it. */
export function createNestPage({ $, status, sound, onWin, save }) {
  const scene = createNestScene();
  const held = new Map(); // who's holding what: a key, or a finger
  let s = null, told = {}, touch = matchMedia('(pointer: coarse)').matches, hudAt = 0;
  const keys = () => Object.fromEntries([...held.values()].map((k) => [k, true]));
  const once = (id, text, ms = 3600) => { if (told[id]) return; told[id] = true; status(text, ms); };

  function showTouch() { $('nestPad').hidden = !s || !touch; }
  for (const b of document.querySelectorAll('#nestPad button')) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); held.set(`f${e.pointerId}`, b.dataset.key); b.classList.add('on'); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, (e) => { held.delete(`f${e.pointerId}`); b.classList.remove('on'); });
    // Slide from one arrow to the other without lifting your thumb.
    b.addEventListener('pointermove', (e) => {
      if (!held.has(`f${e.pointerId}`) || !['left', 'right'].includes(held.get(`f${e.pointerId}`))) return;
      const o = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#nestPad button');
      if (o && ['left', 'right'].includes(o.dataset.key) && o.dataset.key !== held.get(`f${e.pointerId}`)) { for (const q of document.querySelectorAll('#nestPad .walk button')) q.classList.toggle('on', q === o); held.set(`f${e.pointerId}`, o.dataset.key); }
    });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  window.addEventListener('pointerdown', (e) => { if (s && e.pointerType === 'touch' && !touch) { touch = true; showTouch(); } }, { passive: true });
  window.addEventListener('blur', () => held.clear());

  function handle(e) {
    if (SOUND[e.type]) sound.play(SOUND[e.type]);
    scene.show(e, s);
    const left = N.CANDIES - N.found(s);
    if (e.type === 'candy') status(left ? `Got one! ${left} more to find` : `That's ALL the candy! Now get OUT by the ${s.map.queen ? 'Queen\'s ' : ''}fizz chute!`, left ? 2000 : 6000);
    if (e.type === 'key') status(`A ${e.kind} key! It opens the ${e.kind} door`, 3000);
    if (e.type === 'door') status(`The ${e.kind} door is open!`, 2000);
    if (e.type === 'locked') status(`This door needs the ${e.kind} key 🗝️`, 2600);
    if (e.type === 'notYet') status(`This is the way out! ${e.left} more ${e.left === 1 ? 'candy' : 'candies'} to find first`, 3000);
    if (e.type === 'lantern') status('Lantern lit! You\'re safe in its glow', 2200);
    if (e.type === 'caught') status(e.by === 'queen' ? 'The Queen saw you! Back you float. You keep all your candy' : e.by === 'beam' ? 'Bonk! Duck under the stripy beams (hold down)' : e.by === 'crash' ? 'Crash! Jump into the other cart before the rails run out' : 'Caught! Back you float. You keep all your candy', 2600);
    if (e.type === 'spotted') once('spotted', 'It saw you! Run away, or hide behind a mushroom!');
    if (e.type === 'woke') once('woke', 'You woke it up! Tiptoe past sleepers (hold down)');
    if (e.type === 'clonk') once('clonk', 'Clonk! Helmets are too hard to bop. Sneak past!');
    if (e.type === 'bonk') once('bonk', 'Bop! That one\'s dizzy for a bit', 2000);
    if (e.type === 'hide') once('hide', 'Nobody can see you here!', 2000);
    if (e.type === 'stir') once('stir', 'Shhh! Crackers crunch. Tiptoe! (hold down)');
    if (e.type === 'queen') status('She\'s waking up! HIDE!', 2200);
    if (e.type === 'queenSleeps') status('Phew. She\'s asleep again', 1800);
    if (e.type === 'dressed') once('dressed', 'You\'re an ant now! March slowly right past them. Jump, and it falls off', 5000);
    if (e.type === 'undressed') once('undressed', 'Oops, the costume fell off! There are more on the pegs', 3000);
    if (e.type === 'antsOnly') status('Ants only! Find a costume to get in 🐜', 2800);
    if (e.type === 'hmm') once('hmm', 'Teachers are clever! Keep marching while they look at you', 4000);
    if (e.type === 'lever') status(LEVERS[e.kind][e.on], 3200);
    if (e.type === 'aboard') { if (s.map.tracks[e.track].crash) status('These rails are broken! When the other cart comes, JUMP ahead into it!', 4500); else once('aboard', 'Hold on! Duck under stripy beams, and jump for candy', 4000); }
    if (e.type === 'out') status('Wheeeeee!', 2600);
    if (['candy', 'key', 'door', 'lantern', 'caught', 'cube', 'lever'].includes(e.type)) save(N.saveOf(s));
    if (e.type === 'win') { save(null); onWin(N.summary(s)); }
  }
  /** First-time tips, when you get to the thing they're about. */
  function tips() {
    const p = s.me, say = (t, m) => (touch ? t : m);
    if (s.t > 0.6) once('start', s.map.start ?? 'Ants steal, farmers sneak! Find all 10 candies 🍬', 3600);
    if (s.t > 4.6 && N.found(s) === 0) once('move', say('Tap the arrows to walk, and the pink button to jump', 'Arrow keys to walk, Space to jump'), 3400);
    TIPS[s.map.look](p, once, say, s);
  }
  function hud() {
    $('candies').textContent = N.found(s); $('candyWord').textContent = `OF ${N.CANDIES}`;
    $('sugar').textContent = s.cubes.filter((c) => c.got).length; $('sugarWord').textContent = 'SUGAR';
    $('capStat').hidden = $('spinL').hidden = $('spinR').hidden = true;
    const have = s.keys.filter((k) => k.got && !s.doors.find((d) => d.kind === k.kind).open).map((k) => `${k.kind} key`);
    const room = s.me.bubble ? null : N.roomAt(s, s.me.x, s.me.y);
    if (room) $('waveLine').textContent = room[4];
    $('nextLine').dataset.line = 'nest'; $('nextLine').textContent = have.length ? `You have the ${have.join(' and the ')} 🗝️` : s.me.dressed ? 'You\'re dressed as an ant 🐜' : 'Find all the candy, then get out';
  }

  return {
    scene,
    get on() { return Boolean(s); },
    get state() { return s; },
    /** which: the map. number: its level, for the top of the page. */
    start(saved, number, which = 0) {
      s = N.newNest(saved, which); told = {}; held.clear();
      scene.reset(); showTouch();
      document.body.classList.add('nest'); $('dock').hidden = true;
      $('lvlName').textContent = `${number}. ${s.map.name}`;
      hud();
      if (N.found(s)) { told.start = told.move = true; status(`Welcome back! ${N.CANDIES - N.found(s)} more to find`, 3000); }
    },
    stop() { s = null; held.clear(); showTouch(); document.body.classList.remove('nest'); $('dock').hidden = false; },
    /** Back to the last lantern, any time you like. */
    goBack() { if (s?.phase === 'play' && !s.me.bubble) { N.goBack(s); status('Back to the last lantern!', 1600); } },
    key(e, down) {
      if (!down) return held.delete(e.code); // (by where the key is: its letter can change while it's held)
      const k = KEYS[e.key];
      if (!k) return false;
      if (!e.repeat) held.set(e.code, k);
      return true;
    },
    frame(ctx, W, H, now, dt, paused) {
      if (!paused && s.phase !== 'won') {
        const n = Math.max(1, Math.round(dt / (1 / 120)));
        for (let i = 0; i < n; i++) N.step(s, keys(), dt / n);
        for (const e of N.takeEvents(s)) handle(e);
        tips();
        if (now - hudAt > 120) { hudAt = now; hud(); }
      }
      scene.draw(ctx, s, W, H, now / 1000, paused ? 0 : dt, { top: W <= 560 ? 110 : 60, bottom: touch ? (W < H ? 170 : 40) : 10 });
    },
  };
}
