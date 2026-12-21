// Donut Defense: the rules (no DOM). A candy take on a missile-defence
// game: giant donuts drop out of the sky toward the farm's crop patches.
// Tap the sky and a sprinkle tower fires a sprinkle rocket there; it bursts
// into a puff of sprinkles that pops any donut it touches (and a popped
// donut bursts too, so one good tap can pop a few: a combo). A donut that
// lands goes thud and squashes a patch for a little while (it grows back).
// There's no losing: once every donut of the wave has popped or landed the
// level is done; stars count the thuds.
//
// The world is W wide (800 or narrower for an upright phone) and H = 480
// tall, y down; the ground is at GROUND. Times are in seconds.

export const W = 800;
export const H = 480;
export const GROUND = 440;
/** How fast a sprinkle rocket flies (px/s). */
export const SHOT_V = 560;
/** The puff of a sprinkle rocket: its biggest radius and how long it lasts. */
export const BURST_R = 52;
export const BURST_T = 0.9;
/** A popped donut's own little puff (this is what makes combos). */
export const POP_R = 30;
export const POP_T = 0.55;
/** At most this many rockets in the air from one tower. */
export const MAX_SHOTS = 3;
/** A squashed patch grows back after this long. */
export const REGROW = 7;

const D = { count: 8, speed: 30, every: 2.6, towers: 1, size: 1, two: 0, split: 0, zig: 0, bomber: false, wind: 0, giant: 0, ghost: false, dark: false, holes: 0 };
const L = (name, blurb, say, o) => Object.freeze({ name, blurb, say, ...D, ...o });

/**
 * The levels. count: donuts in the wave; speed: how fast they fall (px/s);
 * every: seconds between donuts; towers: 1 or 3 sprinkle towers; two: the
 * chance two come at once; holes: the chance a donut is a small quick donut
 * hole; split: the chance a donut splits into two holes on the way down;
 * zig: how far donuts wobble side to side; bomber: a rolling pin flies over
 * dropping the donuts; wind: blows the donuts sideways; giant: the chance of
 * a giant donut (takes 3 puffs, shrinking each time); ghost: donuts fade in
 * and out; dark: night, only lit round the donuts and puffs.
 */
export const LEVELS = Object.freeze([
  L('First Donuts', 'A few slow donuts.', 'Tap the sky to pop the donuts!', { count: 6, speed: 28, every: 2.8 }),
  L('More Donuts', 'A few more.', 'Pop them before they go thud!', { count: 9, speed: 32, every: 2.4 }),
  L('Two at Once', 'Sometimes two fall together.', 'Two at once! One puff can pop both', { count: 12, speed: 34, every: 2.3, two: 0.4 }),
  L('Three Towers', 'More towers, more donuts.', 'Three sprinkle towers now!', { count: 14, speed: 38, every: 2, towers: 3, two: 0.3 }),
  L('Faster Donuts', 'They drop quicker.', 'Quick donuts! Tap a little ahead of them', { count: 14, speed: 52, every: 2.1, towers: 3, two: 0.25 }),
  L('Donut Holes', 'Little quick donut holes.', 'Tiny donut holes! They are quick', { count: 16, speed: 40, every: 1.7, towers: 3, holes: 0.6 }),
  L('Splitting Donuts', 'Some split in two.', 'Some donuts split in two! Pop them high', { count: 12, speed: 36, every: 2.3, towers: 3, split: 0.6 }),
  L('Wobbly Donuts', 'They wobble as they fall.', 'Wobbly donuts! Wait for the wobble', { count: 14, speed: 36, every: 2, towers: 3, zig: 60 }),
  L('Rolling Pin', 'A rolling pin drops them.', 'A rolling pin is dropping donuts!', { count: 16, speed: 38, every: 1.6, towers: 3, bomber: true }),
  L('Windy Day', 'The wind blows them about.', 'Windy! The donuts blow sideways', { count: 14, speed: 36, every: 2, towers: 3, wind: 45 }),
  L('Giant Donuts', 'Big ones take three puffs.', 'Giant donuts! Puff them three times', { count: 12, speed: 30, every: 2.4, towers: 3, giant: 0.5 }),
  L('Sneaky Donuts', 'They fade in and out.', 'Sneaky donuts fade in and out!', { count: 14, speed: 36, every: 2, towers: 3, ghost: true, two: 0.2 }),
  L('Night Bakery', 'Donuts in the dark.', 'Night time! Look for the glow', { count: 14, speed: 36, every: 2, towers: 3, dark: true, two: 0.2 }),
  L('Donut Storm', 'Lots and lots of donuts!', 'A donut storm!', { count: 26, speed: 44, every: 1.25, towers: 3, two: 0.3, holes: 0.3 }),
  L('Donut Party', 'A bit of everything!', 'Donut party! Everything at once', { count: 22, speed: 40, every: 1.5, towers: 3, two: 0.2, split: 0.3, zig: 40, giant: 0.25, wind: 25, holes: 0.2 }),
]);

/** Little seeded random numbers, so a round can be replayed. */
function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stars for a finish: no thuds 3, up to 2 thuds 2, more 1. */
export const starsFor = (thuds) => (thuds === 0 ? 3 : thuds <= 2 ? 2 : 1);

/**
 * Along the ground: 9 slots. Towers sit at the middle (one tower) or the
 * middle and both ends (three); 6 crop patches fill slots 1-3 and 5-7.
 */
function layout(width, towers) {
  const slot = (i) => (width * (i + 0.5)) / 9;
  const t = towers >= 3 ? [0, 4, 8] : [4];
  return {
    towers: t.map((i, n) => ({ id: n, x: slot(i), y: GROUND - 34, cool: 0, shots: 0 })),
    patches: [1, 2, 3, 5, 6, 7].map((i, n) => ({ id: n, x: slot(i), squashed: 0, crop: n })),
  };
}

export function newRound(index = 0, seed = 1, width = W) {
  const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
  const r = rng(seed * 7919 + index * 104729 + 3);
  const { towers, patches } = layout(width, level.towers);
  return {
    index, level, rand: r, W: width, H,
    towers, patches,
    donuts: [], shots: [], bursts: [],
    bomber: level.bomber ? { x: -60, dir: 1 } : null,
    spawned: 0, // donuts sent so far (a split's halves aren't counted again)
    total: level.count,
    popped: 0, thuds: 0, combo: 0, best: 0,
    next: 1.2, t: 0, nextId: 1,
    phase: 'play', doneAt: 0, stars: 0,
    events: [],
  };
}

/** How far along the wave is: 0..1. */
export const progress = (s) => {
  const out = s.donuts.reduce((n, d) => n + (d.part ? 0.5 : 1), 0);
  return s.total ? Math.max(0, Math.min(1, (s.spawned - out) / s.total)) : 1;
};

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Where a donut aims: a patch that's still growing if there is one. */
function aimAt(s) {
  const up = s.patches.filter((p) => !p.squashed);
  const from = up.length ? up : s.patches;
  return from[Math.floor(s.rand() * from.length)];
}

function makeDonut(s, x, y, o = {}) {
  const L0 = s.level;
  const hole = o.hole ?? (s.rand() < L0.holes);
  const giant = !hole && !o.part && s.rand() < L0.giant;
  const target = o.target ?? aimAt(s);
  const speed = L0.speed * (hole ? 1.35 : giant ? 0.8 : 1) * (0.9 + s.rand() * 0.2);
  const tx = target.x + (s.rand() - 0.5) * 30;
  const dx = tx - x, dy = GROUND - y;
  const len = Math.hypot(dx, dy) || 1;
  const d = {
    id: s.nextId++, x, y, bx: x, vx: (dx / len) * speed, vy: (dy / len) * speed,
    r: hole ? 13 : giant ? 38 : 23 * L0.size,
    hp: giant ? 3 : 1, giant, hole, part: !!o.part,
    split: !hole && !giant && !o.part && s.rand() < L0.split ? 0.25 + s.rand() * 0.2 : 0,
    zig: L0.zig * (0.7 + s.rand() * 0.6), phase: s.rand() * 6.3,
    safe: 0, t: 0, colour: Math.floor(s.rand() * 4),
  };
  s.donuts.push(d);
  return d;
}

function spawn(s) {
  const L0 = s.level;
  const n = Math.min(s.total - s.spawned, s.rand() < L0.two ? 2 : 1);
  for (let i = 0; i < n; i++) {
    const x = s.bomber ? Math.max(30, Math.min(s.W - 30, s.bomber.x)) : 40 + s.rand() * (s.W - 80);
    makeDonut(s, x + i * 40, s.bomber ? 110 : -30);
    s.spawned++;
  }
  s.events.push({ type: 'drop', n });
}

/** The tower to fire from: the nearest one with room for another rocket. */
function towerFor(s, x) {
  let best = null;
  for (const t of s.towers) {
    if (t.shots >= MAX_SHOTS || t.cool > 0) continue;
    if (!best || Math.abs(t.x - x) < Math.abs(best.x - x)) best = t;
  }
  return best;
}

/**
 * A tap on the sky at (x, y): the nearest ready tower fires a sprinkle
 * rocket there. Returns true if one fired.
 */
export function fire(s, x, y) {
  if (s.phase !== 'play') return false;
  y = Math.max(20, Math.min(GROUND - 60, y));
  x = Math.max(10, Math.min(s.W - 10, x));
  const t = towerFor(s, x);
  if (!t) return false;
  const sx = t.x, sy = t.y - 18;
  const dx = x - sx, dy = y - sy;
  const len = Math.hypot(dx, dy) || 1;
  s.shots.push({ x: sx, y: sy, tx: x, ty: y, vx: (dx / len) * SHOT_V, vy: (dy / len) * SHOT_V, left: len / SHOT_V, tower: t.id });
  t.shots++;
  t.cool = 0.12;
  s.events.push({ type: 'fire', tower: t.id, x, y });
  return true;
}

function burst(s, x, y, big, chain) {
  s.bursts.push({ x, y, r: 0, max: big ? BURST_R : POP_R, life: big ? BURST_T : POP_T, t: 0, chain });
}

/** A burst's radius at its age: it puffs out quickly, holds, then fades smaller. */
export const burstRadius = (b) => {
  const k = b.t / b.life;
  if (k < 0.3) return b.max * Math.sin((k / 0.3) * (Math.PI / 2));
  if (k < 0.7) return b.max;
  return b.max * Math.max(0, 1 - (k - 0.7) / 0.3);
};

function hitDonut(s, d, b) {
  if (d.safe > 0) return false;
  d.hp--;
  if (d.hp > 0) {
    d.safe = 0.6;
    d.r *= 0.78;
    s.events.push({ type: 'squish', id: d.id, hp: d.hp, x: d.x, y: d.y });
    return false;
  }
  s.donuts.splice(s.donuts.indexOf(d), 1);
  s.popped++;
  b.chain.n++;
  if (b.chain.n > s.combo) s.combo = b.chain.n;
  if (b.chain.n > s.best) s.best = b.chain.n;
  burst(s, d.x, d.y, false, b.chain);
  s.events.push({ type: 'pop', id: d.id, x: d.x, y: d.y, combo: b.chain.n, hole: d.hole, giant: d.giant });
  return true;
}

export function step(s, dt) {
  if (s.phase === 'done') return;
  s.t += dt;
  const L0 = s.level;
  // A squashed patch grows back.
  for (const p of s.patches) if (p.squashed) {
    p.squashed = Math.max(0, p.squashed - dt);
    if (!p.squashed) s.events.push({ type: 'regrow', patch: p.id });
  }
  for (const t of s.towers) t.cool = Math.max(0, t.cool - dt);
  // The rolling pin glides back and forth over the top.
  if (s.bomber) {
    s.bomber.x += s.bomber.dir * 110 * dt;
    if (s.bomber.x > s.W + 40) s.bomber.dir = -1;
    if (s.bomber.x < -40) s.bomber.dir = 1;
  }
  // More donuts.
  if (s.phase === 'play' && s.spawned < s.total) {
    s.next -= dt;
    const over = !s.bomber || (s.bomber.x > 30 && s.bomber.x < s.W - 30);
    if (s.next <= 0 && over) {
      spawn(s);
      s.next = L0.every * (0.8 + s.rand() * 0.4);
    }
  }
  // Rockets fly to where you tapped, then puff.
  for (let i = s.shots.length - 1; i >= 0; i--) {
    const sh = s.shots[i];
    sh.left -= dt;
    if (sh.left <= 0) {
      s.shots.splice(i, 1);
      const t = s.towers[sh.tower];
      if (t) t.shots = Math.max(0, t.shots - 1);
      burst(s, sh.tx, sh.ty, true, { n: 0 });
      s.events.push({ type: 'burst', x: sh.tx, y: sh.ty });
    } else {
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
    }
  }
  // Donuts fall (wobbling and blowing about on some levels).
  const wind = L0.wind * Math.sin(s.t * 0.35);
  for (let i = s.donuts.length - 1; i >= 0; i--) {
    const d = s.donuts[i];
    d.t += dt;
    d.safe = Math.max(0, d.safe - dt);
    d.bx += (d.vx + wind) * dt;
    d.y += d.vy * dt;
    d.x = d.bx + (d.zig ? Math.sin(d.t * 2.2 + d.phase) * d.zig * Math.min(1, d.t / 1.5) : 0);
    // Bounce softly off the sides.
    if (d.bx < d.r) { d.bx = d.r; d.vx = Math.abs(d.vx); }
    if (d.bx > s.W - d.r) { d.bx = s.W - d.r; d.vx = -Math.abs(d.vx); }
    // A splitter breaks into two donut holes part way down.
    if (d.split && d.y > GROUND * d.split && d.y > 20) {
      s.donuts.splice(i, 1);
      const a = makeDonut(s, d.x - 8, d.y, { hole: true, part: true });
      const b = makeDonut(s, d.x + 8, d.y, { hole: true, part: true });
      a.vx -= 25; b.vx += 25;
      s.events.push({ type: 'split', x: d.x, y: d.y });
      continue;
    }
    if (d.y + d.r * 0.4 >= GROUND) {
      s.donuts.splice(i, 1);
      let p = s.patches[0];
      for (const q of s.patches) if (Math.abs(q.x - d.x) < Math.abs(p.x - d.x)) p = q;
      const onIt = Math.abs(p.x - d.x) < s.W / 18 + d.r;
      if (onIt) p.squashed = REGROW;
      s.thuds++;
      s.events.push({ type: 'thud', x: d.x, patch: onIt ? p.id : -1, thuds: s.thuds, hole: d.hole });
    }
  }
  // Puffs pop the donuts they touch.
  for (let i = s.bursts.length - 1; i >= 0; i--) {
    const b = s.bursts[i];
    b.t += dt;
    if (b.t >= b.life) { s.bursts.splice(i, 1); continue; }
    const r = burstRadius(b);
    for (const d of [...s.donuts]) {
      if (Math.hypot(d.x - b.x, d.y - b.y) <= r + d.r * 0.8) hitDonut(s, d, b);
    }
  }
  if (!s.bursts.length) s.combo = 0;
  // All done?
  if (s.phase === 'play' && s.spawned >= s.total && !s.donuts.length) {
    s.phase = 'ending';
    s.doneAt = s.t + 1;
  }
  if (s.phase === 'ending' && s.t >= s.doneAt && !s.bursts.length) {
    s.phase = 'done';
    s.stars = starsFor(s.thuds);
    s.events.push({ type: 'done', won: true, stars: s.stars, thuds: s.thuds, popped: s.popped, best: s.best });
  }
}

/** Where a donut will be in t seconds (ignoring wobble and bounces: good enough to aim). */
function ahead(s, d, t) {
  const wind = s.level.wind * Math.sin((s.t + t / 2) * 0.35);
  return { x: d.bx + (d.vx + wind) * t, y: d.y + d.vy * t };
}

/**
 * The robot player (for the demo and tests): aims at the lowest donut that
 * no rocket is on its way to yet, leading it so the rocket meets it.
 */
export function autoplay(s) {
  if (s.phase !== 'play') return;
  s.aimed ??= new Map();
  for (const [id, until] of s.aimed) if (until < s.t || !s.donuts.some((d) => d.id === id)) s.aimed.delete(id);
  const free = s.donuts.filter((d) => !s.aimed.has(d.id) && d.y > 0).sort((a, b) => b.y - a.y);
  for (const d of free) {
    const t0 = towerFor(s, d.x);
    if (!t0) return;
    // Solve for when a rocket from the tower meets the donut (a few rounds).
    let t = 0.4;
    for (let k = 0; k < 6; k++) {
      const p = ahead(s, d, t);
      t = Math.hypot(p.x - t0.x, p.y - (t0.y - 18)) / SHOT_V + 0.08;
    }
    const p = ahead(s, d, t);
    if (p.y > GROUND - 30) continue; // too late for this one
    if (fire(s, p.x, p.y)) s.aimed.set(d.id, s.t + t + (d.giant ? 0.7 : 1.2));
    return;
  }
}
