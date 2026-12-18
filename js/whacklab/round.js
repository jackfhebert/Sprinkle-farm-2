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
];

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
  if (L.whole) return s.misses <= 1 ? 3 : s.misses <= 4 ? 2 : 1;
  const n = Math.max(1, L.shh ? L.count : s.targets || L.count);
  const k = (n - s.misses) / n;
  return k >= 0.85 ? 3 : k >= 0.6 ? 2 : 1;
}

/** How far along (0..1), for the HUD. */
export function progress(s) {
  const L = s.level;
  if (s.phase === 'done') return 1;
  if (L.you) return Math.min(1, s.candy / L.goal);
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
