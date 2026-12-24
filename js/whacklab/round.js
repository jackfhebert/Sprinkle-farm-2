// Piñata Bop: the rules (no DOM). A whack-a-mole game. The Runaway Piñata
// has gone underground in the candy garden, and little piñatas keep popping
// up out of the holes. Click one while it's up to bop it: out comes candy.
//
// No losing: the piñatas come in a set parade (count) and the level ends
// when it's over. Stars go by how many you missed (ones that ducked back
// down unbopped, plus friends you bopped by mistake): miss hardly any
// 3 stars, most of them 2, else 1.
//
// The board is a grid of holes HOLE apart (x right, y down). Levels add
// friends not to bop (a helper pops up too), two at once, tough piñatas
// that take three bops, peekaboo ones that duck and come back, golden ones
// that are quick and worth five, and a dirt trail that shows where the
// next one is tunnelling.
//
// The last five levels bend what whack-a-mole is:
//   you    you're the piñata: click a hole to pop up there and grab the
//          candy by it, and duck before the giant mallet lands.
//   shh    the piñatas are asleep in every hole. Noisy drums pop up in
//          between: bop them quiet, and don't bop a sleeper.
//   belt   the holes ride along on candy conveyor belts.
//   grow   your mallet grows with every bop, till it bops everything
//          round it (friends too).
//   whole  one giant piñata under the whole garden: its nose, paws and
//          tail pop up out of different holes. Bop the nose!

export const HOLE = 1.4;             // holes this far apart
export const HIT = 0.55;             // a click this near a piñata bops it
export const RISE = 0.18;            // seconds to pop up...
export const SINK = 0.2;             // ...and to duck back down
export const TOUGH_HP = 3;
export const GOLD_CANDY = 5;
export const MALLET = { every: 2.3, warn: 1.25, slam: 0.25 };   // You're the Piñata

export const LEVELS = [
  { name: 'First Bops', cols: 3, rows: 1, count: 12, every: 1.6, up: 2.2, say: 'Click a piñata when it pops up!' },
  { name: 'Garden Holes', cols: 3, rows: 2, count: 15, every: 1.3, up: 1.8, say: 'More holes to watch!' },
  { name: 'Quick Ones', cols: 3, rows: 3, count: 18, every: 1, up: 1.3, at: 2, say: 'These ones are quick!' },
  { name: 'Don\'t Bop Helpers', cols: 3, rows: 3, count: 18, every: 1.1, up: 1.5, at: 2, friends: 0.3, say: 'Bop the piñatas, not the helpers!' },
  { name: 'Two at Once', cols: 3, rows: 3, count: 20, every: 1.5, up: 1.6, pairs: true, at: 3, say: 'They pop up two at a time!' },
  { name: 'Tough Piñatas', cols: 3, rows: 3, count: 16, every: 1.3, up: 2.2, at: 2, tough: 0.4, say: 'Stripy ones take three bops!' },
  { name: 'Peekaboo', cols: 3, rows: 3, count: 18, every: 1.2, up: 1.8, at: 2, peek: 0.5, say: 'Peekaboo! Some duck and come back.' },
  { name: 'Golden Piñata', cols: 4, rows: 3, count: 20, every: 1.1, up: 1.5, at: 2, gold: 0.15, say: 'Golden ones are quick, and worth five!' },
  { name: 'Tunnel Trail', cols: 4, rows: 3, count: 20, every: 1.1, up: 1, at: 2, trail: true, say: 'Watch the dirt trail: that\'s where it pops up!' },
  { name: 'Piñata Party', cols: 4, rows: 4, count: 28, every: 0.95, up: 1.4, at: 3, friends: 0.2, tough: 0.2, gold: 0.1, peek: 0.2, say: 'Everybody to the party!' },
  // ---- The strange ones ----
  { name: 'You\'re the Piñata', cols: 3, rows: 3, you: true, goal: 12, say: 'You\'re the piñata! Grab candy, dodge the mallet.' },
  { name: 'Shh!', cols: 3, rows: 3, shh: true, count: 20, every: 1.1, up: 1.6, at: 2, say: 'Shh! Bop the drums. Don\'t wake the piñatas!' },
  { name: 'Conveyor Belt', cols: 5, rows: 2, belt: 1.1, count: 22, every: 1, up: 1.6, at: 2, friends: 0.2, say: 'The holes ride on a conveyor belt!' },
  { name: 'Giant Mallet', cols: 4, rows: 4, grow: true, count: 26, every: 1, up: 1.6, at: 3, friends: 0.3, say: 'Your mallet grows with every bop!' },
  { name: 'The Whole Piñata', cols: 4, rows: 3, whole: true, noses: 12, say: 'One giant piñata under everything. Bop its nose!' },
  // ---- Peekaboo Team (16 to 30): now you're the piñatas! ----
  // team: tap a hole to pop that piñata up (tap again to duck). Up piñatas
  // collect candy (rate a second each; gold holes three times as fast).
  // A farmer with a foam mallet (boppers of them) walks about: it sees up
  // piñatas in front of it (sees: how far; cone: how wide), walks over and
  // swings (wind: seconds to duck); a bonk just makes that one dizzy.
  // look: seconds between looking round; drum: a drum to tap that calls the
  // farmers over; nap: how often a farmer naps; ok: bonks for 3 stars.
  ...[
    { name: 'Peekaboo Team', cols: 3, rows: 1, goal: 9, walk: 1.1, sees: 2.6, wind: 0.75, look: 3.2, say: 'Now you\'re the piñatas! Tap to pop up for candy, tap to hide' },
    { name: 'Hide and Seek', cols: 3, rows: 2, goal: 30, walk: 1.2, sees: 2.8, wind: 0.7, look: 3, say: 'Pop up where the farmer isn\'t looking!' },
    { name: 'Golden Hole', cols: 3, rows: 2, goal: 40, walk: 1.25, sees: 3, wind: 0.65, look: 2.8, gold: 1, say: 'The golden hole gets three times the candy!' },
    { name: 'Big Garden', cols: 3, rows: 3, goal: 50, walk: 1.35, sees: 3, wind: 0.6, look: 2.6, say: 'Nine piñatas! Keep an eye on the farmer' },
    { name: 'Bang the Drum', cols: 3, rows: 3, goal: 50, walk: 1.4, sees: 3.2, wind: 0.55, look: 2.4, drum: true, say: 'Tap the drum and the farmer goes to look!' },
    { name: 'Sleepy Farmer', cols: 4, rows: 2, goal: 45, walk: 1.4, sees: 3.2, wind: 0.55, look: 2.4, nap: 0.12, say: 'The farmer naps sometimes. Zzz! Pop up!' },
    { name: 'Two Farmers', cols: 4, rows: 2, goal: 38, boppers: 2, walk: 1.1, sees: 2.6, wind: 0.65, look: 2.8, say: 'Two farmers now!' },
    { name: 'Look Around', cols: 3, rows: 3, goal: 50, walk: 1.3, sees: 3.4, wind: 0.55, look: 1.2, say: 'This farmer keeps looking round!' },
    { name: 'Wide Eyes', cols: 4, rows: 3, goal: 70, walk: 1.4, sees: 3.6, cone: 1.4, wind: 0.55, look: 2.2, gold: 1, say: 'Big wide eyes! It sees more' },
    { name: 'Speedy Farmer', cols: 4, rows: 3, goal: 65, walk: 2, sees: 3.2, wind: 0.5, look: 2.2, drum: true, say: 'A speedy farmer! Use the drum' },
    { name: 'Gold Rush', cols: 4, rows: 3, goal: 90, ok: 3, boppers: 2, walk: 1.25, sees: 2.8, wind: 0.6, look: 2.4, gold: 3, say: 'Lots of golden holes!' },
    { name: 'Quick Swing', cols: 4, rows: 3, goal: 65, boppers: 2, walk: 1.3, sees: 3, wind: 0.4, look: 2.4, drum: true, say: 'Quick swings! Hide fast' },
    { name: 'Nap Time', cols: 4, rows: 4, goal: 85, ok: 4, boppers: 2, walk: 1.4, sees: 3.2, wind: 0.5, look: 2, nap: 0.15, say: 'Two sleepy farmers' },
    { name: 'Three Farmers', cols: 4, rows: 4, goal: 85, boppers: 3, walk: 1.2, sees: 2.8, wind: 0.5, look: 2.2, drum: true, say: 'Three farmers!' },
    { name: 'Big Party', cols: 5, rows: 4, goal: 120, boppers: 3, walk: 1.5, sees: 3.2, cone: 1.2, wind: 0.45, look: 1.8, gold: 2, drum: true, nap: 0.08, say: 'The big party! Everything at once' },
  ].map((o) => ({ team: true, rate: 0.2, cone: 1, boppers: 1, ok: 2, ...o })),
];
/** Is this level played as the piñatas? */
export const isTeam = (s) => Boolean(s?.level?.team);
export const DIZZY = 2.2;            // a bonked piñata can't pop up for this long
export const DRUM_WAIT = 4;          // seconds before the drum can bang again

/** A small seeded random number maker (0..1), so a level can be made again. */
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

// ---- Making a level ------------------------------------------------------------------------------------

export function newRound(index, tries = 1, opts = {}) {
  const L = opts.level ?? LEVELS[index];
  const s = {
    index, tries, level: L, t: 0, phase: 'play',
    holes: [], ups: [], trails: [], candies: [],
    spawned: 0, targets: 0, misses: 0, bopped: 0, candy: 0, bonks: 0, noses: 0,
    next: 1.2, nextId: 1, last: -1, events: [], botT: 0,
    width: L.cols * HOLE, height: L.rows * HOLE,
    rand: rng((opts.seed ?? 9000 + index * 37) + tries * 7919),
  };
  for (let r = 0; r < L.rows; r++) {
    for (let c = 0; c < L.cols; c++) {
      // Conveyor belt: each row slides its own way, the holes spaced round it.
      s.holes.push({ id: s.holes.length, bx: (c + 0.5) * HOLE, x: (c + 0.5) * HOLE, y: (r + 0.5) * HOLE, row: r, v: L.belt ? (r % 2 ? -1 : 1) * L.belt : 0 });
    }
  }
  if (L.shh) {
    // A sleeping piñata in every hole; drums pop up in the grass between.
    s.sleepers = s.holes.map((h) => ({ x: h.x, y: h.y, wake: 0 }));
    s.spots = [];
    for (let r = 0; r <= L.rows; r++) for (let c = 0; c <= L.cols; c++) {
      const x = c * HOLE, y = r * HOLE;
      if (x > 0.3 && x < s.width - 0.3 && y > 0.3 && y < s.height - 0.3) s.spots.push({ id: s.spots.length, x, y });
    }
    // and halfway along the outer rows, so there are enough
    for (let c = 0; c < L.cols; c++) s.spots.push({ id: s.spots.length, x: (c + 0.5) * HOLE, y: s.height + 0.35 });
  }
  if (L.you) {
    s.you = { hole: -1, k: 0, going: -1, dizzy: 0 };
    s.mallet = { hole: -1, t: 0, phase: 'wait', wait: 1.8 };
    s.nextCandy = 0.6;
  }
  if (L.team) newTeam(s);
  s.malletR = HIT;
  return s;
}

// ---- Input -----------------------------------------------------------------------------------------------------

const ev = (s, e) => s.events.push(e);
export function takeEvents(s) {
  const out = s.events;
  s.events = [];
  return out;
}

/** Where a pop-up is now (it rides its hole, or sits on its spot). */
export function upPos(s, u) {
  if (u.spot != null) return s.spots[u.spot];
  return s.holes[u.hole];
}

/** Click at (x, y): bop what's there (You're the Piñata: pop up there). */
export function bop(s, x, y) {
  if (s.phase === 'done') return false;
  const L = s.level;
  if (L.you) return youGo(s, x, y);
  if (L.team) return teamTap(s, x, y);
  ev(s, { type: 'swing', x, y, r: s.malletR });
  const near = s.ups.filter((u) => u.k > 0.3 && u.state !== 'bopped' && u.state !== 'sink' && dist(upPos(s, u), { x, y }) < s.malletR);
  if (L.shh) {
    // bopping a sleeper wakes it
    const sl = s.sleepers.find((q) => q.wake <= 0 && dist(q, { x, y }) < HIT * 0.8);
    if (sl && !near.length) { wakeUp(s, sl, 'bop'); return true; }
  }
  if (!near.length) { ev(s, { type: 'whiff', x, y }); return false; }
  near.sort((a, b) => dist(upPos(s, a), { x, y }) - dist(upPos(s, b), { x, y }));
  for (const u of L.grow ? near : near.slice(0, 1)) hitUp(s, u);
  return true;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function hitUp(s, u) {
  const p = upPos(s, u);
  const L = s.level;
  if (u.kind === 'friend') {
    s.misses++;
    u.state = 'sink';
    ev(s, { type: 'oops', x: p.x, y: p.y });
    return;
  }
  if (u.kind === 'paw' || u.kind === 'tail') {
    u.state = 'sink';
    ev(s, { type: 'giggle', x: p.x, y: p.y, kind: u.kind });
    return;
  }
  if (u.hp > 1) {
    u.hp--;
    u.left += 0.3;
    ev(s, { type: 'crack', x: p.x, y: p.y, hp: u.hp });
    return;
  }
  u.state = 'bopped';
  u.wasBopped = true;
  u.left = 0.25;
  s.bopped++;
  if (u.kind === 'nose') {
    s.noses++;
    for (const o of s.ups) if (o !== u && o.state !== 'sink') o.state = 'sink';
    ev(s, { type: 'nose', x: p.x, y: p.y, noses: s.noses });
    if (s.noses >= L.noses) finish(s);
    return;
  }
  const n = u.kind === 'gold' ? GOLD_CANDY : 1;
  s.candy += n;
  if (L.grow) s.malletR = Math.min(2.4, s.malletR + 0.12);
  ev(s, { type: 'bop', x: p.x, y: p.y, kind: u.kind, candy: n });
}

function wakeUp(s, sl, why) {
  sl.wake = 1.6;
  s.misses++;
  ev(s, { type: 'wake', x: sl.x, y: sl.y, why });
}

// ---- Each tick ---------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase === 'done') return;
  if (s.t === 0) ev(s, { type: 'go' });
  s.t += dt;
  const L = s.level;
  for (const h of s.holes) {
    if (!h.v) continue;
    h.x = (((h.bx + h.v * s.t) % s.width) + s.width) % s.width;
  }
  if (L.you) return stepYou(s, dt);
  if (L.team) return stepTeam(s, dt);
  if (L.shh) for (const sl of s.sleepers) sl.wake = Math.max(0, sl.wake - dt);
  // New ones: in the parade (or the whole piñata's next pop).
  s.next -= dt;
  const busy = s.ups.filter((u) => u.kind !== 'friend').length + s.trails.length;
  if (L.whole) {
    if (!s.ups.length && s.next <= 0) popWhole(s);
  } else if (s.spawned < L.count && s.next <= 0 && busy < (L.at ?? 1)) {
    spawn(s);
    if (L.pairs && s.spawned < L.count) spawn(s);
    s.next = L.every * (0.75 + 0.5 * s.rand());
  }
  for (const tr of s.trails) {
    tr.t += dt;
    if (tr.t >= tr.len) { tr.done = true; popUp(s, tr.kind, tr.to, null); }
  }
  s.trails = s.trails.filter((tr) => !tr.done);
  // Up, wait, down.
  for (const u of s.ups) {
    if (u.state === 'rise') {
      u.k = Math.min(1, u.k + dt / RISE);
      if (u.k >= 1) u.state = 'up';
    } else if (u.state === 'up') {
      u.left -= dt;
      u.upT += dt;
      if (u.peek && !u.peeked && u.upT > u.peekAt) { u.state = 'peek'; u.peeked = true; u.pk = 0; }
      if (u.left <= 0) u.state = 'sink';
    } else if (u.state === 'peek') {
      // duck down, wait a moment, then back up
      u.pk += dt;
      u.k = u.pk < 0.15 ? 1 - u.pk / 0.15 * 0.85 : u.pk < 0.65 ? 0.15 : Math.min(1, 0.15 + (u.pk - 0.65) / RISE);
      if (u.pk > 0.65 + RISE) u.state = 'up';
    } else if (u.state === 'bopped') {
      u.left -= dt;
      if (u.left <= 0) { u.state = 'sink'; u.k = Math.min(u.k, 0.8); }
    } else if (u.state === 'sink') {
      u.k = Math.max(0, u.k - dt / SINK);
      if (u.k <= 0) u.gone = true;
    }
    // Conveyor: riding off the end of the belt, it ducks.
    if (L.belt && u.hole != null && u.state !== 'sink') {
      const h = s.holes[u.hole];
      if (h.x < 0.25 || h.x > s.width - 0.25) u.state = 'sink';
    }
  }
  for (const u of s.ups) {
    if (!u.gone || u.counted) continue;
    u.counted = true;
    const missed = !u.wasBopped && (u.kind === 'pinata' || u.kind === 'tough' || u.kind === 'drum' || u.kind === 'nose');
    if (missed) {
      const p = upPos(s, u);
      if (u.kind === 'drum') {
        // an unbopped drum bangs and wakes the nearest sleeper
        const sl = [...s.sleepers].sort((a, b) => dist(a, p) - dist(b, p))[0];
        if (sl) wakeUp(s, sl, 'drum'); else s.misses++;
      } else {
        s.misses++;
        ev(s, { type: 'miss', x: p.x, y: p.y, kind: u.kind });
      }
    }
  }
  s.ups = s.ups.filter((u) => !u.gone);
  if (!L.whole && s.spawned >= L.count && !s.ups.length && !s.trails.length) finish(s);
}

function freeHoles(s) {
  const L = s.level;
  const used = new Set([...s.ups.map((u) => (u.spot != null ? `s${u.spot}` : `h${u.hole}`)), ...s.trails.map((t) => `h${t.to}`)]);
  if (L.shh) return s.spots.filter((p) => !used.has(`s${p.id}`)).map((p) => ({ spot: p.id }));
  return s.holes.filter((h) => !used.has(`h${h.id}`) && h.id !== s.last && (!L.belt || (h.x > 1 && h.x < s.width - 1.6 * Math.abs(h.v)))).map((h) => ({ hole: h.id }));
}

function spawn(s) {
  const L = s.level;
  const free = freeHoles(s);
  if (!free.length) return;
  const at = free[Math.floor(s.rand() * free.length)];
  s.spawned++;
  let kind = L.shh ? 'drum' : 'pinata';
  const r = s.rand();
  if (!L.shh) {
    if (L.friends && r < L.friends) kind = 'friend';
    else if (L.gold && r < (L.friends ?? 0) + L.gold) kind = 'gold';
    else if (L.tough && s.rand() < L.tough) kind = 'tough';
  }
  if (kind !== 'friend' && kind !== 'gold') s.targets++;
  if (L.trail && at.hole != null && kind !== 'friend') {
    const from = s.last >= 0 ? s.last : at.hole;
    s.trails.push({ from, to: at.hole, t: 0, len: 1, kind });
    s.last = at.hole;
    return;
  }
  if (at.hole != null) s.last = at.hole;
  popUp(s, kind, at.hole ?? null, at.spot ?? null);
}

function popUp(s, kind, hole, spot) {
  const L = s.level;
  const up = kind === 'gold' ? Math.min(0.9, L.up) : kind === 'tough' ? L.up + 1 : kind === 'friend' ? L.up * 1.1 : L.up;
  const peek = kind === 'pinata' && L.peek && s.rand() < L.peek;
  const u = { id: s.nextId++, kind, hole, spot, k: 0, state: 'rise', left: up + (peek ? 0.8 : 0), upT: 0, hp: kind === 'tough' ? TOUGH_HP : 1, peek, peekAt: up * 0.35 };
  s.ups.push(u);
  const p = upPos(s, u);
  ev(s, { type: 'pop', x: p.x, y: p.y, kind });
}

/** The Whole Piñata: the nose pops out of one hole, a paw and the tail out of others. */
function popWhole(s) {
  const L = s.level;
  const holes = [...s.holes].sort(() => s.rand() - 0.5);
  const up = Math.max(0.9, 1.8 - s.noses * 0.1);
  const parts = ['nose', 'paw', 'tail'];
  if (s.noses >= 5) parts.push('paw');
  parts.forEach((kind, i) => {
    const h = holes[i];
    if (h.id === s.last && kind === 'nose') return;
    s.ups.push({ id: s.nextId++, kind, hole: h.id, spot: null, k: 0, state: 'rise', left: up + (kind === 'nose' ? 0 : 0.4), upT: 0, hp: 1 });
  });
  if (!s.ups.some((u) => u.kind === 'nose')) {
    const h = holes[3];
    s.ups.push({ id: s.nextId++, kind: 'nose', hole: h.id, spot: null, k: 0, state: 'rise', left: up, upT: 0, hp: 1 });
  }
  s.last = s.ups.find((u) => u.kind === 'nose').hole;
  s.spawned++;
  s.next = 0.5 + s.rand() * 0.5;
  ev(s, { type: 'pop', kind: 'whole' });
  void L;
}

// ---- You're the Piñata ---------------------------------------------------------------------------------------

/** Click a hole: pop up there (click the one you're in to duck down). */
function youGo(s, x, y) {
  const me = s.you;
  if (me.dizzy > 0) return false;
  const h = s.holes.find((q) => dist(q, { x, y }) < HOLE * 0.5);
  if (!h) return false;
  if (h.id === me.hole && me.going < 0) { me.going = -2; ev(s, { type: 'duck' }); return true; } // duck
  me.going = h.id;
  return true;
}

function stepYou(s, dt) {
  const me = s.you, m = s.mallet;
  if (me.dizzy > 0) me.dizzy -= dt;
  // Moving: duck down where you are, then pop up at the new hole.
  // going: -1 staying put, -2 ducking down, or the hole you're off to.
  if (me.going !== -1) {
    me.k = Math.max(0, me.k - dt / 0.12);
    if (me.k <= 0) {
      if (me.going >= 0) { me.hole = me.going; ev(s, { type: 'pop', x: s.holes[me.hole].x, y: s.holes[me.hole].y, kind: 'you' }); }
      else me.hole = -1;
      me.going = -1;
    }
  } else if (me.hole >= 0 && me.dizzy <= 0) me.k = Math.min(1, me.k + dt / RISE);
  // Candy turns up by holes now and then; grab it by popping up there.
  s.nextCandy -= dt;
  if (s.nextCandy <= 0 && s.candies.length < 3) {
    const free = s.holes.filter((h) => !s.candies.some((c) => c.hole === h.id) && h.id !== me.hole);
    const h = free[Math.floor(s.rand() * free.length)];
    if (h) s.candies.push({ hole: h.id, left: 4 + s.rand() * 1.5, kind: Math.floor(s.rand() * 5) });
    s.nextCandy = 1.2 + s.rand() * 0.8;
  }
  for (const c of s.candies) {
    c.left -= dt;
    if (me.hole === c.hole && me.k > 0.6 && me.going === -1) {
      c.got = true;
      s.candy++;
      ev(s, { type: 'bop', x: s.holes[c.hole].x, y: s.holes[c.hole].y, kind: 'candy', candy: 1 });
    }
  }
  s.candies = s.candies.filter((c) => !c.got && c.left > 0);
  // The giant mallet: picks a hole (yours, mostly), its shadow grows, then BONK.
  m.t += dt;
  if (m.phase === 'wait' && m.t >= m.wait) {
    m.phase = 'aim';
    m.t = 0;
    m.hole = me.hole >= 0 && s.rand() < 0.75 ? me.hole : s.holes[Math.floor(s.rand() * s.holes.length)].id;
    ev(s, { type: 'aim', hole: m.hole });
  } else if (m.phase === 'aim' && m.t >= MALLET.warn) {
    m.phase = 'slam';
    m.t = 0;
    const h = s.holes[m.hole];
    ev(s, { type: 'slam', x: h.x, y: h.y });
    if (me.hole === m.hole && me.k > 0.3 && me.going === -1) {
      s.bonks++;
      me.dizzy = 0.9;
      me.going = -2;
      ev(s, { type: 'bonk', x: h.x, y: h.y, bonks: s.bonks });
    }
  } else if (m.phase === 'slam' && m.t >= MALLET.slam + 0.3) {
    m.phase = 'wait';
    m.t = 0;
    m.wait = MALLET.every - MALLET.warn - 0.55 + s.rand() * 0.6;
  }
  if (s.candy >= s.level.goal) finish(s);
}

// ---- The end -------------------------------------------------------------------------------------------------

function finish(s) {
  if (s.phase === 'done') return;
  s.phase = 'done';
  ev(s, { type: 'done', won: true, stars: starsNow(s), misses: s.misses, bonks: s.bonks, candy: s.candy, t: s.t });
}

/** Stars: by misses (or bonks, in You're the Piñata). */
export function starsNow(s) {
  const L = s.level;
  if (L.you) return s.bonks === 0 ? 3 : s.bonks <= 2 ? 2 : 1;
  if (L.team) return s.bonks <= L.ok ? 3 : s.bonks <= L.ok * 2 + 3 ? 2 : 1;
  if (L.whole) return s.misses <= 1 ? 3 : s.misses <= 4 ? 2 : 1;
  const n = Math.max(1, L.shh ? L.count : s.targets || L.count);
  const k = (n - s.misses) / n;
  return k >= 0.85 ? 3 : k >= 0.6 ? 2 : 1;
}

/** How far along (0..1), for the HUD. */
export function progress(s) {
  const L = s.level;
  if (s.phase === 'done') return 1;
  if (L.you || L.team) return Math.min(1, s.candy / L.goal);
  if (L.whole) return Math.min(1, s.noses / L.noses);
  return Math.min(1, s.spawned / L.count);
}

// ---- The robot player -----------------------------------------------------------------------------------------
// Bops what's up after a moment to notice it (never a friend or a sleeper,
// and with the giant mallet only when no friend is in reach); as the
// piñata, goes for candy away from the mallet.

export function autoplay(s, dt = 1 / 60) {
  if (s.phase === 'done') return;
  const L = s.level;
  s.botT -= dt;
  if (s.botT > 0) return;
  if (L.team) return autoTeam(s);
  if (L.you) {
    const me = s.you, m = s.mallet;
    const danger = m.phase === 'aim' ? m.hole : -1;
    if (me.going !== -1 || me.dizzy > 0) return;
    if (me.hole >= 0 && me.hole === danger && m.t > MALLET.warn - 0.6) {
      const safe = s.candies.filter((c) => c.hole !== danger)[0];
      bop(s, ...(safe ? [s.holes[safe.hole].x, s.holes[safe.hole].y] : [s.holes[me.hole].x, s.holes[me.hole].y]));
      s.botT = 0.3;
      return;
    }
    const want = s.candies.filter((c) => c.hole !== danger && c.hole !== me.hole).sort((a, b) => a.left - b.left)[0];
    if (want && !(me.hole >= 0 && s.candies.some((c) => c.hole === me.hole))) {
      bop(s, s.holes[want.hole].x, s.holes[want.hole].y);
      s.botT = 0.35;
    }
    return;
  }
  const good = s.ups.filter((u) => (u.state === 'up' || (u.state === 'rise' && u.k > 0.9)) && u.upT >= 0.2
    && (u.kind === 'pinata' || u.kind === 'tough' || u.kind === 'gold' || u.kind === 'drum' || u.kind === 'nose'));
  for (const u of good) {
    const p = upPos(s, u);
    if (L.grow && s.ups.some((o) => o.kind === 'friend' && o.k > 0.3 && o.state !== 'sink' && dist(upPos(s, o), p) < s.malletR + 0.1)) continue;
    if (L.belt && (p.x < 0.5 || p.x > s.width - 0.5)) continue;
    bop(s, p.x, p.y);
    s.botT = 0.22;
    return;
  }
}

// ---- Peekaboo Team: playing as the piñatas -------------------------------------------------------------------

function newTeam(s) {
  const L = s.level;
  s.team = s.holes.map((h) => ({ hole: h.id, k: 0, up: false, dizzy: 0, got: 0, gold: false }));
  // Golden holes: spread out.
  const order = [...s.holes].sort((a, b) => (a.id * 7) % 5 - (b.id * 7) % 5 || a.id - b.id);
  for (let i = 0; i < (L.gold ?? 0); i++) s.team[order[(i * 3 + 1) % order.length].id].gold = true;
  s.boppers = [];
  for (let i = 0; i < L.boppers; i++) {
    const x = s.width * (i + 0.5) / L.boppers, y = s.height + 0.15;
    s.boppers.push({ id: i, x, y, face: -Math.PI / 2, phase: 'walk', t: 0, target: -1, goal: null, lookT: L.look * (0.5 + i * 0.3), napT: 0 });
  }
  if (L.drum) s.drum = { x: s.width / 2, y: s.height + 0.55, wait: 0, bang: 0 };
  s.candy = 0;
}

/** Where a farmer stands to bop a hole: just in front (below) it. */
const standAt = (s, hole) => ({ x: s.holes[hole].x, y: s.holes[hole].y + 0.45 });
/** Can this farmer see that piñata? (it's up, near enough, and in front) */
export function sees(s, b, p) {
  const L = s.level;
  if (b.phase === 'nap' || p.k < 0.5 || p.dizzy > 0) return false;
  const h = s.holes[p.hole];
  const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy);
  if (d > L.sees) return false;
  if (d < 0.7) return true;
  let a = Math.atan2(dy, dx) - b.face;
  a = Math.atan2(Math.sin(a), Math.cos(a));
  return Math.abs(a) <= L.cone;
}

function teamTap(s, x, y) {
  if (s.drum && Math.hypot(x - s.drum.x, y - s.drum.y) < 0.55) return bangDrum(s);
  const h = s.holes.find((q) => dist(q, { x, y }) < HOLE * 0.5);
  if (!h) return false;
  return togglePinata(s, h.id);
}
/** Pop a piñata up (or duck it down). */
export function togglePinata(s, hole, up) {
  const p = s.team?.[hole];
  if (!p || s.phase === 'done') return false;
  const want = up ?? !p.up;
  if (want && p.dizzy > 0) { ev(s, { type: 'dizzy', hole }); return false; }
  if (want === p.up) return false;
  p.up = want;
  const h = s.holes[hole];
  ev(s, { type: want ? 'pop' : 'duck', x: h.x, y: h.y, kind: 'team', hole });
  return true;
}
/** Bang the drum: every farmer goes to look at it. */
export function bangDrum(s) {
  const d = s.drum;
  if (!d || d.wait > 0 || s.phase === 'done') return false;
  d.wait = DRUM_WAIT;
  d.bang = 0.6;
  for (const b of s.boppers) if (b.phase === 'walk' || b.phase === 'nap' || b.phase === 'look') { b.phase = 'walk'; b.target = -1; b.goal = { x: d.x + (b.id % 2 ? -0.6 : 0.6), y: d.y + 0.05, drum: true }; }
  ev(s, { type: 'drum', x: d.x, y: d.y });
  return true;
}

function stepTeam(s, dt) {
  const L = s.level;
  if (s.drum) { s.drum.wait = Math.max(0, s.drum.wait - dt); s.drum.bang = Math.max(0, s.drum.bang - dt); }
  for (const p of s.team) {
    p.dizzy = Math.max(0, p.dizzy - dt);
    p.k = p.up ? Math.min(1, p.k + dt / RISE) : Math.max(0, p.k - dt / SINK);
    if (p.k >= 1) {
      p.got += dt * L.rate * (p.gold ? 3 : 1);
      while (p.got >= 1) {
        p.got -= 1;
        s.candy++;
        const h = s.holes[p.hole];
        ev(s, { type: 'bop', x: h.x, y: h.y, kind: p.gold ? 'gold' : 'candy', candy: 1, quiet: true });
        if (s.candy >= L.goal) { finish(s); return; }
      }
    }
  }
  for (const b of s.boppers) stepBopper(s, b, dt);
}

function stepBopper(s, b, dt) {
  const L = s.level;
  b.t += dt;
  if (b.phase === 'nap') { if (b.t >= 3) { b.phase = 'walk'; b.t = 0; ev(s, { type: 'wake', x: b.x, y: b.y, why: 'nap' }); } return; }
  if (b.phase === 'swing') {
    if (b.t < L.wind) return;
    const p = s.team[b.target], h = s.holes[b.target];
    ev(s, { type: 'slam', x: h.x, y: h.y });
    if (p.k > 0.3) {
      s.bonks++;
      p.up = false;
      p.dizzy = DIZZY;
      ev(s, { type: 'bonk', x: h.x, y: h.y, bonks: s.bonks, hole: b.target });
    } else ev(s, { type: 'huh', x: b.x, y: b.y - 1 });
    b.phase = 'look'; b.t = 0; b.target = -1; b.goal = null;
    return;
  }
  if (b.phase === 'look') {
    // A little pause, turning round.
    if (b.t > 0.2) b.face += dt * 3.5;
    if (b.t >= 0.9) { b.phase = 'walk'; b.t = 0; }
    if (!spot(s, b)) return;
  }
  // Walking: spot a piñata, or keep going where it was going.
  if (b.target >= 0 && !s.team[b.target].up && dist(b, standAt(s, b.target)) > 0.3) {
    // It hid! Walk on to where it was, then look round.
    b.goal = { ...standAt(s, b.target), lost: true };
    b.target = -1;
  }
  if (b.target < 0) spot(s, b);
  if (b.phase !== 'walk') return;
  if (!b.goal) {
    // Wander to a random hole, now and then stopping to nap or look round.
    const h = s.holes[Math.floor(s.rand() * s.holes.length)];
    b.goal = standAt(s, h.id);
  }
  if (L.nap && b.target < 0 && s.rand() < L.nap * dt) { b.phase = 'nap'; b.t = 0; b.goal = null; ev(s, { type: 'nap', x: b.x, y: b.y }); return; }
  b.lookT -= dt;
  if (b.lookT <= 0 && b.target < 0) { b.lookT = L.look * (0.7 + s.rand() * 0.6); b.phase = 'look'; b.t = 0; ev(s, { type: 'turn', x: b.x, y: b.y }); return; }
  const g = b.target >= 0 ? standAt(s, b.target) : b.goal;
  const dx = g.x - b.x, dy = g.y - b.y, d = Math.hypot(dx, dy);
  const v = L.walk * (b.target >= 0 ? 1.25 : 1);
  if (d <= v * dt + 0.02) {
    b.x = g.x; b.y = g.y;
    if (b.target >= 0) { b.phase = 'swing'; b.t = 0; b.face = -Math.PI / 2; ev(s, { type: 'aim', hole: b.target, x: s.holes[b.target].x, y: s.holes[b.target].y }); return; }
    if (b.goal?.lost) ev(s, { type: 'huh', x: b.x, y: b.y - 1 });
    if (b.goal?.drum || b.goal?.lost) { b.phase = 'look'; b.t = b.goal?.drum ? -0.8 : 0; }
    b.goal = null;
    return;
  }
  b.face = Math.atan2(dy, dx);
  b.x += (dx / d) * v * dt;
  b.y += (dy / d) * v * dt;
}

/** Look for an up piñata this farmer can see (that no other farmer is after). */
function spot(s, b) {
  if (b.goal?.drum) return false;
  const taken = new Set(s.boppers.filter((o) => o !== b).map((o) => o.target));
  let best = -1, bd = Infinity;
  for (const p of s.team) {
    if (taken.has(p.hole) || !sees(s, b, p)) continue;
    const d = dist(b, s.holes[p.hole]);
    if (d < bd) { bd = d; best = p.hole; }
  }
  if (best < 0) return false;
  b.target = best;
  b.goal = null;
  b.phase = 'walk';
  b.t = 0;
  ev(s, { type: 'spotted', x: b.x, y: b.y - 1, hole: best });
  return true;
}

/**
 * The robot piñata player (for the tests): keeps up the piñatas no farmer
 * can see, ducks any a farmer is after (or can see), and bangs the drum
 * when a farmer is chasing one.
 */
export function autoTeam(s) {
  const L = s.level;
  s.botT = 0.12;
  const chasing = new Set(s.boppers.map((b) => b.target).filter((t) => t >= 0));
  if (s.drum && chasing.size && s.drum.wait <= 0 && s.rand() < 0.5) { bangDrum(s); return; }
  for (const p of s.team) {
    const watched = s.boppers.some((b) => b.phase !== 'nap' && dist(b, s.holes[p.hole]) < L.sees + 0.3 && sees(s, b, { ...p, k: 1 }));
    const near = s.boppers.some((b) => b.phase !== 'nap' && dist(b, s.holes[p.hole]) < 1.1);
    if (p.up && (chasing.has(p.hole) || near)) { togglePinata(s, p.hole, false); return; }
    if (!p.up && !watched && !near && p.dizzy <= 0) { togglePinata(s, p.hole, true); return; }
  }
}
