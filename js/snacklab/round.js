// Snack Toss: rules. The Gummy Monster is hungry. Pull back (drag away
// from where you want it to go) and let go to lob a snack in an arc; land
// it in the monster's open mouth. Its tummy is see-through: the snacks pile
// up inside and it gets rounder, until it's full, pats its tummy, yawns and
// curls up asleep. Every snack does something: a chilli gives it hiccups
// (it hops), fizzy candy makes it burp, and a sour lemon or pickle gets
// spat right back out ("Yuck!"). Pick which snack to throw from the tray of
// three. Sometimes it has a craving (a thought bubble): that snack fills it
// twice as fast, and it does a happy dance.
//
// No losing: a miss just lands on the grass. Stars count misses (snacks
// that didn't get eaten, and spat-out ones): up to two 3, up to five 2,
// more 1.
//
// Levels 1–10 add more snacks, a hopping monster, cravings, a far-off
// monster with a small mouth, a jelly wall to lob over, a picky eater (only
// what it craves!), wind, two monsters to share between and a walking
// monster at a big dinner. Then five strange ones:
//   Upside Down     gravity pulls up: the monster stands on the ceiling.
//   Snack Rain      no throwing: snacks fall from the sky, so move the
//                   monster to catch them (and dodge the sour ones).
//   Bubble Burps    every bite, it burps a big bubble; a snack that touches
//                   one floats off inside it. Click a bubble to pop it.
//   You're the Snack you're the gummy! Fling yourself in (click in the air
//                   for a wiggle-hop); it giggles and spits you back out.
//   Bounce House    everything's bouncy: bounce snacks off the floor, the
//                   ceiling and the walls.
//
// A pure module (no DOM). Units are "spots": the field is W x H, y down,
// grass at GROUND. Events (s.events): go, pick, throw, eat {kind, craved},
// crave, hot, burp, yuck, nope, giggle, full, miss, bonk, bubble, trap, pop,
// wiggle, done.

export const W = 16;
export const H = 10;
export const GROUND = 8.6;
export const LAUNCH = { x: 2.4, y: 7.1 };
export const TRAY = [{ x: 1.0, y: 9.35 }, { x: 2.25, y: 9.35 }, { x: 3.5, y: 9.35 }];
export const TRAY_R = 0.55;
export const GRAV = 9;
export const RAIN_GRAV = 2.6;
export const MAX_PULL = 2.6;
export const POWER = 5;
export const FOOD_R = 0.36;
export const COOL = 0.35;
export const MAX_FLY = 2;
export const BUBBLE_R = 0.6;
export const FULL_WAIT = 1.8;

/** The snacks: what each one does in the tummy. */
export const FOODS = Object.freeze({
  bear: { name: 'gummy bear', sweet: true },
  worm: { name: 'jelly worm', sweet: true },
  lolly: { name: 'lollipop', sweet: true },
  cupcake: { name: 'cupcake', sweet: true },
  donut: { name: 'donut', sweet: true },
  chilli: { name: 'chilli', hot: true },
  fizz: { name: 'fizzy candy', fizz: true },
  lemon: { name: 'lemon', sour: true },
  pickle: { name: 'pickle', sour: true },
  me: { name: 'you' },
});
const SWEET = ['bear', 'worm', 'lolly', 'cupcake', 'donut'];
const ALL = [...SWEET, 'chilli', 'fizz'];

const M1 = [{ x: 12.2 }];
export const LEVELS = Object.freeze([
  { name: 'First Bite', say: 'Pull back and let go to throw!', foods: ['bear', 'lolly'], need: 4, preview: 1.6, mouth: 1.3, monsters: M1 },
  { name: 'Yum Yum', say: 'Lots of yummy snacks!', foods: ['bear', 'worm', 'lolly', 'cupcake', 'fizz'], need: 6, preview: 1.4, monsters: M1 },
  { name: 'Hiccups', say: 'It hops! Chillies give it hiccups.', foods: ['bear', 'worm', 'cupcake', 'donut', 'chilli'], need: 6, preview: 1.3, bob: 0.9, monsters: M1 },
  { name: 'Cravings', say: 'Throw the snack in its bubble!', foods: SWEET, need: 10, preview: 1.2, crave: true, monsters: M1 },
  { name: 'Far Away', say: 'A long throw, and a little mouth!', foods: ['bear', 'worm', 'lolly', 'fizz', 'chilli'], need: 6, preview: 1.0, monsters: [{ x: 13.9, size: 0.8 }] },
  { name: 'Jelly Wall', say: 'Lob it over the jelly wall!', foods: ALL, need: 6, preview: 1.1, wall: { x: 7.4, w: 0.9, top: 4.4 }, monsters: [{ x: 12.6 }] },
  { name: 'Picky Eater', say: 'Only what it wants! No sour ones.', foods: [...SWEET, 'lemon', 'pickle'], need: 8, preview: 1.0, crave: true, picky: true, monsters: M1 },
  { name: 'Windy Day', say: 'Windy! Watch the flag.', foods: ALL, need: 7, preview: 1.0, wind: 2.2, monsters: [{ x: 12.6 }] },
  { name: 'Two Monsters', say: 'Two hungry monsters!', foods: [...SWEET, 'chilli'], need: 6, preview: 0.9, crave: true, monsters: [{ x: 10.3, size: 0.85 }, { x: 14, size: 0.85, y: 5.4 }] },
  { name: 'Big Dinner', say: 'It walks about. Feed it lots!', foods: [...ALL, 'lemon'], need: 14, preview: 0.8, crave: true, bob: 0.5, walk: 1.5, monsters: [{ x: 12.2 }] },
  // The strange ones.
  { name: 'Upside Down', say: 'Upside down! Things fall up.', foods: ALL, need: 6, preview: 1.0, flip: true, bob: 0.6, monsters: M1 },
  { name: 'Snack Rain', say: 'Snacks from the sky! Move it to catch.', foods: [...SWEET, 'chilli', 'lemon', 'pickle'], need: 8, rain: 1.15, monsters: [{ x: 8 }] },
  { name: 'Bubble Burps', say: 'Big burp bubbles! Click to pop them.', foods: ['bear', 'worm', 'lolly', 'cupcake', 'fizz'], need: 6, preview: 1.1, bubbles: true, bob: 0.4, monsters: M1 },
  { name: 'You\'re the Snack', say: 'You\'re the gummy! Fling yourself in.', foods: ['me'], need: 5, preview: 1.0, snack: true, walk: 1.1, monsters: [{ x: 12.2, y: 6.6 }] },
  { name: 'Bounce House', say: 'Everything bounces!', foods: ALL, need: 6, preview: 1.6, bouncy: true, ceiling: true, wall: { x: 7.6, w: 0.8, top: 3.4 }, monsters: [{ x: 12.6 }] },
]);

// ---- Helpers -------------------------------------------------------------------------------------------------

/** A small seeded random (mulberry32), so a level plays the same each try. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const emit = (s, e) => { s.events.push(e); };
export function takeEvents(s) { const e = s.events; s.events = []; return e; }
const pickOf = (list, r) => list[Math.floor(r() * list.length) % list.length];

// ---- A round -------------------------------------------------------------------------------------------------

export function newRound(index, tries = 1) {
  const L = LEVELS[index];
  const s = {
    index, level: L, t: 0, phase: 'play',
    rnd: rng(9001 + index * 97 + tries * 13),
    foods: [], bubbles: [], tray: [], pick: 0, cool: 0,
    monsters: L.monsters.map((m, i) => ({
      id: i, x: m.x, y: m.y ?? GROUND, size: m.size ?? 1,
      fill: 0, need: L.need, tummy: [], crave: null, full: false,
      hic: 0, happy: 0, yuck: 0, chew: 0, fullAt: 0,
    })),
    misses: 0, thrown: 0, eaten: 0,
    ctl: { pull: null, aim: null },
    rainAt: 0.8, burpAt: 3, doneAt: 0,
    events: [], nextId: 1,
  };
  if (L.crave) for (const m of s.monsters) m.crave = newCrave(s, null);
  if (L.bubbles) {
    for (const [x, y, age] of [[6, 5.5, 2], [9.5, 3.6, 5], [4.5, 2.6, 8]]) s.bubbles.push(bubble(s, x, y, -0.7, age));
  }
  if (!L.rain) for (let k = 0; k < (L.snack ? 1 : 3); k++) s.tray[k] = trayFood(s);
  fixTray(s);
  emit(s, { type: 'go', level: index });
  return s;
}

function newCrave(s, old) {
  const L = s.level;
  const list = L.foods.filter((k) => FOODS[k].sweet && k !== old);
  return pickOf(list.length ? list : SWEET, s.rnd);
}
function trayFood(s) {
  const L = s.level;
  if (L.snack) return 'me';
  // sour ones turn up a bit less often
  for (;;) {
    const k = pickOf(L.foods, s.rnd);
    if (!FOODS[k].sour || s.rnd() < 0.6) return k;
  }
}
/** A craving always has its snack somewhere in the tray. */
function fixTray(s) {
  if (!s.level.crave || !s.tray.length) return;
  for (const m of s.monsters) {
    if (m.full || !m.crave || s.tray.includes(m.crave)) continue;
    // swap out the first slot that nobody wants
    const wanted = new Set(s.monsters.filter((q) => !q.full).map((q) => q.crave));
    let k = s.tray.findIndex((f) => !wanted.has(f) && FOODS[f].sour);
    if (k < 0) k = s.tray.findIndex((f) => !wanted.has(f));
    if (k < 0) k = 0;
    s.tray[k] = m.crave;
  }
}

/** Total tummy filling so far, 0..1. */
export function progress(s) {
  const need = s.monsters.reduce((a, m) => a + m.need, 0);
  return Math.min(1, s.monsters.reduce((a, m) => a + Math.min(m.need, m.fill), 0) / need);
}
export function starsNow(s) { return s.misses <= 2 ? 3 : s.misses <= 5 ? 2 : 1; }

// ---- The monster -------------------------------------------------------------------------------------------

/**
 * Where a monster is at time t: its feet, its round gummy body and its open
 * mouth (up top, a bit towards you; straight up in Snack Rain).
 */
export function pose(s, m, t = s.t) {
  const L = s.level;
  const x = m.x + (L.walk && !m.full ? L.walk * Math.sin(t * 0.7 + m.id * 2) : 0);
  let lift = L.bob && !m.full ? L.bob * (0.5 + 0.5 * Math.sin(t * 1.7 + m.id * 2.3)) : 0;
  if (t < m.hic) lift += 0.75 * Math.abs(Math.sin((m.hic - t) * 8));
  const grow = 1 + 0.3 * Math.min(1, m.fill / m.need);
  const r = 1.45 * m.size * grow;
  const bx = x, by = m.y - lift - r * 0.95 - 0.25 * m.size;
  const up = !!L.rain;
  const mr = (up ? 1.0 : 0.78) * m.size * (L.mouth ?? 1);
  return {
    x, y: m.y - lift, lift, bx, by, r, mr,
    mx: up ? bx : bx - r * 0.28, my: up ? by - r * 0.7 : by - r * 0.6,
  };
}

// ---- Bubbles -------------------------------------------------------------------------------------------------

function bubble(s, x, y, vx, age = 0) {
  return { id: s.nextId++, x0: x, y0: y, vx, vy: -0.5, age, r: BUBBLE_R, food: null };
}
/** A bubble drifts up and along, wobbling a little. Where it is at age a. */
export function bubbleAt(b, a = b.age) {
  return { x: b.x0 + b.vx * a + 0.35 * Math.sin(a * 1.7 + b.id), y: b.y0 + b.vy * a };
}

// ---- Throwing ----------------------------------------------------------------------------------------------

/** Pull back by (px, py) from where you started: the snack goes the other way. */
export function velocityFor(px, py) {
  const d = Math.hypot(px, py);
  const k = d > MAX_PULL ? MAX_PULL / d : 1;
  return { vx: -px * k * POWER, vy: -py * k * POWER };
}
/** Show the pull while dragging (null: not dragging). */
export function setPull(s, px, py) { s.ctl.pull = px == null ? null : { x: px, y: py }; }
export function setAim(s, x) { s.ctl.aim = x == null ? null : x; }

export function canThrow(s) {
  const L = s.level;
  return s.phase === 'play' && !L.rain && s.cool <= 0 && s.foods.filter((f) => !f.bubble && !f.spat).length < MAX_FLY;
}
export function pickSlot(s, k) {
  if (k < 0 || k >= s.tray.length || k === s.pick) return false;
  s.pick = k;
  emit(s, { type: 'pick', slot: k, kind: s.tray[k] });
  return true;
}
/** Which tray slot is at (x, y), or -1. */
export function slotAt(s, x, y) {
  return s.tray.findIndex((_, k) => Math.hypot(TRAY[k].x - x, TRAY[k].y - y) < TRAY_R + 0.1);
}

/** Let go: throw the picked snack. Returns true if it went. */
export function throwFood(s, px, py) {
  if (!canThrow(s) || Math.hypot(px, py) < 0.25) return false;
  const { vx, vy } = velocityFor(px, py);
  const kind = s.tray[s.pick];
  s.foods.push({ id: s.nextId++, kind, x: LAUNCH.x, y: LAUNCH.y, vx, vy, spin: 0, bounces: 0, rest: 0, age: 0, bubble: null, free: 0, wiggled: false });
  s.tray[s.pick] = trayFood(s);
  fixTray(s);
  s.cool = COOL;
  s.thrown++;
  emit(s, { type: 'throw', kind, vx, vy });
  return true;
}

/** You're the Snack: click while flying for one wiggle-hop. */
export function wiggle(s) {
  const f = s.foods.find((q) => q.kind === 'me' && !q.wiggled && !q.spat && q.bounces === 0);
  if (!f) return false;
  f.wiggled = true;
  f.vy = Math.min(f.vy, 0) - 4.5;
  f.vx += 0.6;
  emit(s, { type: 'wiggle', x: f.x, y: f.y });
  return true;
}

/** Click a bubble to pop it (whatever was inside drops out). */
export function popAt(s, x, y) {
  let best = null, bd = Infinity;
  for (const b of s.bubbles) {
    const p = bubbleAt(b);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < b.r + 0.3 && d < bd) { best = b; bd = d; }
  }
  if (!best) return false;
  pop(s, best);
  return true;
}
function pop(s, b) {
  const p = bubbleAt(b);
  s.bubbles = s.bubbles.filter((q) => q !== b);
  const f = s.foods.find((q) => q.bubble === b.id);
  if (f) { f.bubble = null; f.x = p.x; f.y = p.y; f.vx = b.vx; f.vy = 0; f.free = 0.5; }
  emit(s, { type: 'pop', x: p.x, y: p.y, had: !!f });
}

// ---- Flight -------------------------------------------------------------------------------------------------

function walls(s) {
  const L = s.level;
  const out = L.wall ? [L.wall] : [];
  // the candy pillar under a monster up high
  for (const m of s.monsters) if (m.y < GROUND - 0.1 && !L.walk) out.push({ x: m.x - 0.45 * m.size, w: 0.9 * m.size, top: m.y });
  return out;
}

/**
 * Move one snack along by dt, at time t (for where the monsters are).
 * Returns { eat: monster } when a mouth gets it, { gone: true } when it's
 * landed and stopped (or gone off the side), { bonk: monster } when it
 * bounced off a monster, or null. Pure apart from the snack itself, so
 * the robot can use it to look ahead.
 */
export function fly(s, f, dt, t, opts = {}) {
  const L = s.level;
  f.age += dt;
  if (f.free > 0) f.free -= dt;
  const g = L.rain ? RAIN_GRAV : GRAV;
  if (L.wind) f.vx += L.wind * Math.sin(t * 0.45) * dt;
  f.vy += g * dt;
  f.x += f.vx * dt; f.y += f.vy * dt;
  f.spin += f.vx * dt * 1.5;
  if (f.spat) {
    if (f.y > GROUND + 1 || f.x < -1 || f.x > W + 1) return { gone: true };
    return null;
  }
  const bounce = L.bouncy ? 0.82 : 0.55;
  // Mouths first (asleep ones don't eat).
  let res = null;
  for (const m of s.monsters) {
    const p = pose(s, m, t);
    if (!m.full && Math.hypot(f.x - p.mx, f.y - p.my) < p.mr + FOOD_R) {
      // a mouth up top only eats things coming down into it
      if (!L.rain || f.vy > 0) return { eat: m };
    }
    const dx = f.x - p.bx, dy = f.y - p.by, d = Math.hypot(dx, dy);
    if (d < p.r + FOOD_R && d > 0) {
      const nx = dx / d, ny = dy / d;
      const vn = f.vx * nx + f.vy * ny;
      if (vn < 0) { f.vx -= (1 + bounce) * vn * nx; f.vy -= (1 + bounce) * vn * ny; res = { bonk: m }; }
      f.x = p.bx + nx * (p.r + FOOD_R); f.y = p.by + ny * (p.r + FOOD_R);
    }
  }
  // Bubbles catch snacks.
  if (L.bubbles && f.free <= 0 && !opts.noBubbles) {
    for (const b of s.bubbles) {
      if (b.food != null) continue;
      const p = bubbleAt(b, b.age + (t - s.t));
      if (Math.hypot(f.x - p.x, f.y - p.y) < b.r + FOOD_R * 0.5) return { trap: b };
    }
  }
  // Jelly walls and pillars.
  for (const w of walls(s)) {
    if (f.x + FOOD_R < w.x || f.x - FOOD_R > w.x + w.w || f.y + FOOD_R < w.top) continue;
    const pl = f.x + FOOD_R - w.x, pr = w.x + w.w - (f.x - FOOD_R), pt = f.y + FOOD_R - w.top;
    if (pt < pl && pt < pr) { f.y = w.top - FOOD_R; if (f.vy > 0) f.vy = -f.vy * bounce; f.vx *= 0.9; }
    else if (pl < pr) { f.x = w.x - FOOD_R; if (f.vx > 0) f.vx = -f.vx * bounce; }
    else { f.x = w.x + w.w + FOOD_R; if (f.vx < 0) f.vx = -f.vx * bounce; }
    res = res ?? { wall: true };
  }
  if (L.ceiling && f.y < FOOD_R) { f.y = FOOD_R; if (f.vy < 0) f.vy = -f.vy * bounce; }
  if (L.bouncy) {
    if (f.x < FOOD_R) { f.x = FOOD_R; f.vx = Math.abs(f.vx) * bounce; }
    if (f.x > W - FOOD_R) { f.x = W - FOOD_R; f.vx = -Math.abs(f.vx) * bounce; }
  } else if (f.x < -1 || f.x > W + 1) return { gone: true };
  // The grass.
  if (f.y > GROUND - FOOD_R) {
    f.y = GROUND - FOOD_R;
    if (f.vy > 0) {
      f.vy = -f.vy * (L.bouncy ? 0.8 : 0.3);
      f.vx *= L.bouncy ? 0.92 : 0.6;
      f.bounces++;
    }
    if (Math.abs(f.vy) < 1.2) { f.vy = 0; f.rest += dt; f.vx *= Math.exp(-6 * dt); }
    if (L.rain || f.rest > 0.5 || f.bounces > (L.bouncy ? 7 : 3)) return { gone: true };
  }
  if (f.age > 9) return { gone: true };
  return res;
}

// ---- Eating -------------------------------------------------------------------------------------------------

function eat(s, m, f) {
  const L = s.level;
  const info = FOODS[f.kind];
  const p = pose(s, m);
  const spit = (why) => {
    s.misses++;
    m.yuck = s.t + 1;
    emit(s, { type: why, kind: f.kind, x: p.mx, y: p.my, monster: m.id });
    // it comes flying back out
    s.foods.push({ ...f, id: s.nextId++, x: p.mx - 0.4, y: p.my, vx: -4 - s.rnd() * 2, vy: -4, spat: true, bubble: null });
  };
  if (info.sour) return spit('yuck');
  if (L.picky && f.kind !== m.crave) return spit('nope');
  const craved = !!m.crave && f.kind === m.crave;
  m.fill += craved ? 2 : 1;
  m.chew = s.t + 0.6;
  s.eaten++;
  if (f.kind !== 'me') m.tummy.push(f.kind);
  emit(s, { type: 'eat', kind: f.kind, craved, x: p.mx, y: p.my, monster: m.id, fill: m.fill });
  if (craved) {
    m.happy = s.t + 1.3;
    m.crave = newCrave(s, m.crave);
    emit(s, { type: 'crave', monster: m.id, kind: m.crave });
  }
  if (info.hot) { m.hic = s.t + 2.2; emit(s, { type: 'hot', x: p.mx, y: p.my, monster: m.id }); }
  if (info.fizz || L.bubbles) {
    emit(s, { type: 'burp', x: p.mx, y: p.my, monster: m.id });
    if (L.bubbles) { s.bubbles.push(bubble(s, p.mx - 0.6, p.my - 0.4, -0.6 - s.rnd() * 0.4)); s.burpAt = s.t + 3.5; }
  }
  if (f.kind === 'me') {
    emit(s, { type: 'giggle', x: p.mx, y: p.my, monster: m.id });
    s.foods.push({ ...f, id: s.nextId++, x: p.mx - 0.3, y: p.my - 0.2, vx: -5.5, vy: -5, spat: true });
  }
  if (m.fill >= m.need && !m.full) {
    m.full = true;
    m.fullAt = s.t;
    m.crave = null;
    emit(s, { type: 'full', monster: m.id, x: p.bx, y: p.by });
    fixTray(s);
  }
  fixTray(s);
}

// ---- Step ---------------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase !== 'play') return;
  const L = s.level;
  s.t += dt;
  if (s.cool > 0) s.cool -= dt;
  // Snack Rain: the monster follows the pointer along the grass; snacks fall.
  if (L.rain) {
    const m = s.monsters[0];
    if (s.ctl.aim != null && !m.full) {
      const tx = Math.max(1.3, Math.min(W - 1.3, s.ctl.aim));
      const d = tx - m.x, mv = 9 * dt;
      m.x += Math.abs(d) < mv ? d : Math.sign(d) * mv;
    }
    if (s.t >= s.rainAt && !m.full) {
      s.rainAt = s.t + L.rain;
      let kind = pickOf(L.foods, s.rnd);
      if (FOODS[kind].sour && s.rnd() < 0.4) kind = pickOf(SWEET, s.rnd);
      s.foods.push({ id: s.nextId++, kind, x: 1.2 + s.rnd() * (W - 2.4), y: -0.4, vx: 0, vy: 0.4, spin: 0, bounces: 0, rest: 0, age: 0, bubble: null, free: 0 });
    }
  }
  // Bubbles drift up; the monster burps a fresh one now and then.
  if (L.bubbles) {
    if (s.t >= s.burpAt && s.bubbles.length < 6) {
      const m = s.monsters[0], p = pose(s, m);
      s.bubbles.push(bubble(s, p.mx - 0.6, p.my - 0.5, -0.6 - s.rnd() * 0.4));
      s.burpAt = s.t + 3.5;
      emit(s, { type: 'bubble', x: p.mx, y: p.my });
    }
    for (const b of s.bubbles) b.age += dt;
    for (const b of [...s.bubbles]) if (bubbleAt(b).y < -b.r) pop(s, b);
  }
  // The snacks.
  for (const f of [...s.foods]) {
    if (f.bubble != null) {
      const b = s.bubbles.find((q) => q.id === f.bubble);
      if (b) { const p = bubbleAt(b); f.x = p.x; f.y = p.y; f.spin += dt; continue; }
      f.bubble = null;
    }
    const r = fly(s, f, dt, s.t);
    if (!r) continue;
    if (r.eat) { s.foods = s.foods.filter((q) => q !== f); eat(s, r.eat, f); }
    else if (r.trap) { f.bubble = r.trap.id; r.trap.food = f.id; emit(s, { type: 'trap', x: f.x, y: f.y, kind: f.kind }); }
    else if (r.gone) {
      s.foods = s.foods.filter((q) => q !== f);
      const counts = !f.spat && !(L.rain && FOODS[f.kind].sour);
      if (counts) s.misses++;
      if (!f.spat) emit(s, { type: 'miss', x: f.x, y: f.y, kind: f.kind, counts });
    } else if (r.bonk) emit(s, { type: 'bonk', x: f.x, y: f.y, monster: r.bonk.id });
  }
  // Everyone full: a big yawn, then done.
  if (s.monsters.every((m) => m.full)) {
    if (!s.doneAt) s.doneAt = s.t + FULL_WAIT;
    if (s.t >= s.doneAt) {
      s.phase = 'done';
      emit(s, { type: 'done', won: true, stars: starsNow(s), misses: s.misses, level: s.index });
    }
  }
}

// ---- The robot ------------------------------------------------------------------------------------------------

/**
 * Follow a throw ahead of time (no bubbles caught by already-trapped ones):
 * which monster eats it, if any.
 */
export function lookAhead(s, kind, vx, vy, from = LAUNCH, maxT = 4) {
  const f = { kind, x: from.x, y: from.y, vx, vy, spin: 0, bounces: 0, rest: 0, age: 0, bubble: null, free: 0 };
  const dt = 1 / 60;
  for (let t = 0; t < maxT; t += dt) {
    const r = fly(s, f, dt, s.t + t + dt);
    if (r?.eat) return { eat: r.eat, t };
    if (r?.gone || r?.trap) return null;
  }
  return null;
}

/**
 * A robot player, for the tests and ?demo. It picks what the monster wants
 * (never a sour one), tries throws in its head and throws one that lands.
 * opts.slip (0..1) makes its throws wobble a bit.
 */
export function autoplay(s, dt, opts = {}) {
  if (s.phase !== 'play') return;
  const L = s.level;
  const slip = opts.slip ?? 0;
  const bot = s.bot ?? (s.bot = { wait: 0.4, r: rng(77 + s.index), aimErr: 0 });
  bot.wait -= dt;
  if (L.rain) return rainBot(s, bot, slip);
  // Bubble with a snack in it right over a mouth? Pop it.
  if (L.bubbles && bot.wait <= 0.2) {
    for (const b of s.bubbles) {
      const f = s.foods.find((q) => q.bubble === b.id);
      if (!f) continue;
      const p = bubbleAt(b);
      if (lookAhead(s, f.kind, b.vx, 0, p, 3)) { pop(s, b); break; }
    }
  }
  if (bot.wait > 0 || !canThrow(s) || s.foods.some((f) => !f.bubble && !f.spat)) return;
  const hungry = s.monsters.filter((m) => !m.full);
  if (!hungry.length) return;
  // What to throw: a craving if there is one, never a sour one.
  let slot = s.tray.findIndex((k) => hungry.some((m) => m.crave === k));
  if (slot < 0) slot = s.tray.findIndex((k) => !FOODS[k].sour);
  if (slot < 0) slot = 0;
  pickSlot(s, slot);
  const kind = s.tray[slot];
  const ok = (m) => !L.picky || m.crave === kind;
  // Try throws in its head: angles and pulls.
  let best = null;
  for (let a = 0.2; a < 1.45 && !best; a += 0.05) {
    for (let k = 0.35; k <= 1.001; k += 0.03) {
      const pull = MAX_PULL * k;
      const px = -Math.cos(a) * pull, py = Math.sin(a) * pull;
      const v = velocityFor(px, py);
      const r = lookAhead(s, kind, v.vx, v.vy);
      if (r && ok(r.eat)) { best = { px, py }; break; }
    }
  }
  if (!best) { bot.wait = 0.25; return; }
  let { px, py } = best;
  if (slip && bot.r() < slip) {
    const e = 1 + (bot.r() - 0.5) * 0.35;
    const da = (bot.r() - 0.5) * 0.3;
    const c = Math.cos(da), sn = Math.sin(da);
    [px, py] = [(px * c - py * sn) * e, (px * sn + py * c) * e];
  }
  throwFood(s, px, py);
  bot.wait = 0.3 + bot.r() * 0.3;
}

function rainBot(s, bot, slip) {
  const m = s.monsters[0];
  const p = pose(s, m);
  // The next sweet one to come down to mouth height, that we can get to.
  let goal = null, gt = Infinity;
  for (const f of s.foods) {
    if (f.spat || FOODS[f.kind].sour) continue;
    const h = p.my - f.y;
    if (h < -0.2) continue;
    const t = (-f.vy + Math.sqrt(f.vy * f.vy + 2 * RAIN_GRAV * Math.max(0, h))) / RAIN_GRAV;
    if (Math.abs(f.x - m.x) / 9 > t + 0.05) continue;
    if (t < gt) { gt = t; goal = f; }
  }
  if (bot.wait <= 0) { bot.wait = 0.5; bot.aimErr = slip && bot.r() < slip ? (bot.r() - 0.5) * 3 : 0; }
  let x = goal ? goal.x + bot.aimErr : m.x;
  // a sour one coming down right on us first? step aside
  for (const f of s.foods) {
    if (!FOODS[f.kind].sour || f.spat) continue;
    const h = p.my - f.y;
    if (h < 0 || h > 3.5) continue;
    const t = (-f.vy + Math.sqrt(f.vy * f.vy + 2 * RAIN_GRAV * h)) / RAIN_GRAV;
    if (t < gt && Math.abs(f.x - x) < p.mr + 0.5) x = f.x + (x > f.x ? 1 : -1) * (p.mr + 0.7);
  }
  setAim(s, x);
}
