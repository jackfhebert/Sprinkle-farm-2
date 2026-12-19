// Toasty Space: the rules (no DOM). The Marshmallow Meteors, out in space,
// before they reach the farm. You fly a little graham-cracker rocket: it
// turns to face the pointer and floats after it (or steer with the arrow
// keys), and a click (or Space) puffs a toasty flame. A big marshmallow
// meteor, toasted, splits into two smaller ones; those into two tiny ones;
// and a toasted tiny one pops into a s'more, yours to keep. Everything
// floats off one edge of space and back in at the other.
//
// No losing: a meteor that bumps the rocket just makes it sticky for a
// moment (it can still puff) and counts as a bump; stars by bumps (up to
// 1: 3 stars, up to 4: 2, more: 1). The level ends when every meteor (in
// every wave) is toasted.
//
// Levels add meteors, speed, waves, tiny swarms, extra-toasty ones that
// take two puffs, comets that whizz straight across (dodge them: they
// can't be toasted), and a space breeze that pushes you about.
//
// The last five bend what this game even is:
//   mug     Cocoa Mug: a giant mug of cocoa in the middle pulls everything
//           in, even your flames, which curve round it. A meteor that falls
//           in is dunked (gone); you'd rather not be.
//   stick   Sticky Space: two meteors of a size that touch stick together
//           into one bigger one. Toast them before they clump.
//   twin    Twin Rockets: a mirror rocket on the other side of space does
//           everything you do, the other way round. It puffs too (and can
//           be bumped).
//   recoil  Puff Power: no engines! Each puff pushes you the other way:
//           puffing is how you get about.
//   meteor  You're the Meteor: you're a marshmallow, floating about
//           grabbing chocolate and graham crackers to make s'mores, and
//           little campfire stars puff flames at you. Dodge them.
//
// Units: space is W x H; x right, y down.

export const W = 16;
export const H = 10;
export const SHIP_R = 0.42;
export const ACC = 16;            // thrust (units/s^2)
export const MAX_V = 6.5;
export const DRAG = 1.6;          // per second
export const FOLLOW_GAP = 2.2;    // the rocket floats after the pointer, stopping this far off
export const PUFF_V = 11;
export const PUFF_LIFE = 0.55;
export const PUFF_R = 0.2;
export const COOL = 0.18;         // seconds between puffs
export const MAX_PUFFS = 5;
export const STICKY = 0.9;        // stuck after a bump...
export const GRACE = 2;           // ...and can't be bumped again for this long
export const RADIUS = [0, 0.42, 0.7, 1.05, 1.4];
export const COMET_V = 8;
export const COMET_R = 0.35;
export const COMET_WARN = 1.4;    // seconds of warning before a comet whizzes through
export const MUG = { x: W / 2, y: H / 2, r: 1.2 };
export const RECOIL = 2.3;        // Puff Power: each puff's push
export const PIECES = 12;         // You're the Meteor: pieces to grab

export const LEVELS = [
  { name: 'First Toast', say: 'Click to puff a toasty flame!', waves: [2, 2], speed: 0.8 },
  { name: 'Three Big Ones', say: 'Toast them: they split in two!', waves: [3, 3], speed: 1 },
  { name: 'Speedy Fluff', say: 'Speedy marshmallows!', waves: [3, 4], speed: 1.4 },
  { name: 'Two Waves', say: 'More are coming!', waves: [3, 3], speed: 1.1 },
  { name: 'Mini Swarm', say: 'A swarm of tiny ones!', waves: [[1, 10], [1, 14]], speed: 1.5 },
  { name: 'Extra Toasty', say: 'Big ones take two puffs!', waves: [4, 4], speed: 1.1, tough: true },
  { name: 'Comet Tails', say: 'Comets! Dodge them, they whizz past.', waves: [3, 3], speed: 1.1, comets: 6 },
  { name: 'Space Breeze', say: 'A space breeze pushes you about!', waves: [4, 4], speed: 1.1, breeze: 1.6 },
  { name: 'Meteor Shower', say: 'A big meteor shower!', waves: [3, 4, 4], speed: 1.3 },
  { name: 'The Big Bag', say: 'The whole bag of marshmallows!', waves: [3, 4, [2, 6]], speed: 1.3, tough: true, comets: 7 },
  // ---- The weird ones ----
  { name: 'Cocoa Mug', say: 'A giant cocoa mug pulls everything in!', waves: [4, 4], speed: 1, mug: true },
  { name: 'Sticky Space', say: 'They stick together! Toast them quick.', waves: [[2, 8], [1, 16]], speed: 1.2, stick: true },
  { name: 'Twin Rockets', say: 'A mirror rocket copies you!', waves: [4, 4], speed: 1.1, twin: true },
  { name: 'Puff Power', say: 'No engines! Puff to whoosh about.', waves: [4], speed: 0.9, recoil: true },
  { name: 'You\'re the Meteor', say: 'You\'re a marshmallow! Grab the s\'more bits.', waves: [], speed: 1, meteor: true },
];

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

const wrap = (v, n) => ((v % n) + n) % n;
/** The shortest way from a to b, across the edges of space. */
export function delta(ax, ay, bx, by) {
  let dx = bx - ax, dy = by - ay;
  if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
  if (dy > H / 2) dy -= H; else if (dy < -H / 2) dy += H;
  return { dx, dy, d: Math.hypot(dx, dy) };
}

// ---- Making a level ------------------------------------------------------------------------------------

export function newRound(index, tries = 1, opts = {}) {
  const L = opts.level ?? LEVELS[index];
  const s = {
    index, tries, level: L, t: 0, phase: 'play',
    ship: { x: W / 2, y: H * 0.72, vx: 0, vy: 0, a: -Math.PI / 2, stuck: 0, grace: 1 },
    ctl: { aim: null, move: null },
    meteors: [], puffs: [], comets: [], flames: [], pieces: [], camps: [],
    wave: 0, waveIn: 0.6, nextId: 1, cool: 0,
    bumps: 0, smores: 0, toasted: 0, got: 0,
    cometIn: L.comets ?? 0, warn: null,
    events: [],
    rand: rng((opts.seed ?? 4100 + index * 53) + tries * 7919),
  };
  if (L.mug) s.ship.y = H * 0.85;
  if (L.meteor) {
    // the campfire stars, round the edges, and the first pieces
    for (const [x, y] of [[2, 2], [14, 2], [2, 8], [14, 8], [8, 1.2]]) s.camps.push({ x, y, in: 1.5 + s.camps.length * 0.7 });
    s.ship.y = H / 2;
    for (let i = 0; i < 3; i++) addPiece(s);
  }
  return s;
}

const ev = (s, e) => s.events.push(e);
export function takeEvents(s) {
  const out = s.events;
  s.events = [];
  return out;
}

function addMeteor(s, size, x, y, vx, vy) {
  const m = { id: s.nextId++, size, r: RADIUS[size], x: wrap(x, W), y: wrap(y, H), vx, vy, heat: 0, fresh: 0, spin: s.rand() * 6, roll: (s.rand() - 0.5) * 2 };
  s.meteors.push(m);
  return m;
}

/** A wave floats in from the edges, away from the rocket. */
function sendWave(s) {
  const L = s.level;
  const w = L.waves[s.wave];
  const [size, n] = Array.isArray(w) ? w : [3, w];
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0;
    for (let k = 0; k < 30; k++) {
      // somewhere along an edge
      if (s.rand() < 0.5) { x = s.rand() * W; y = s.rand() < 0.5 ? 0.3 : H - 0.3; } else { x = s.rand() < 0.5 ? 0.3 : W - 0.3; y = s.rand() * H; }
      const far = delta(x, y, s.ship.x, s.ship.y).d > 4.5;
      const offMug = !L.mug || Math.hypot(x - MUG.x, y - MUG.y) > 4;
      if (far && offMug) break;
    }
    const a = s.rand() * Math.PI * 2;
    const v = L.speed * (0.8 + s.rand() * 0.5) * (size === 1 ? 1.3 : 1);
    addMeteor(s, size, x, y, Math.cos(a) * v, Math.sin(a) * v);
  }
  s.wave++;
  ev(s, { type: 'wave', wave: s.wave, of: L.waves.length });
}

function addPiece(s) {
  let x = 0, y = 0;
  for (let k = 0; k < 30; k++) {
    x = 1.5 + s.rand() * (W - 3); y = 1.5 + s.rand() * (H - 3);
    if (delta(x, y, s.ship.x, s.ship.y).d > 3 && s.camps.every((c) => Math.hypot(c.x - x, c.y - y) > 2)) break;
  }
  s.pieces.push({ id: s.nextId++, x, y, kind: s.rand() < 0.5 ? 'choc' : 'graham', bob: s.rand() * 6 });
}

/** Everything a level has, to toast (counting what each big one splits into). */
export function totalToast(L) {
  if (L.meteor) return PIECES;
  let n = 0;
  for (const w of L.waves) { const [size, k] = Array.isArray(w) ? w : [3, w]; n += k * (2 ** size - 1); }
  return n;
}

// ---- Input ---------------------------------------------------------------------------------------------------

/** Where the pointer is (world units), or null. The rocket faces it and floats after it. */
export function setAim(s, x, y) { s.ctl.aim = x == null ? null : { x, y }; }
/** Arrow keys: a direction to fly (or null). */
export function setMove(s, dx, dy) { s.ctl.move = dx || dy ? { x: dx, y: dy } : null; }

/** The rocket's twin (Twin Rockets): mirrored through the middle of space. */
export function twinOf(s) {
  const p = s.ship;
  return { x: W - p.x, y: H - p.y, a: p.a + Math.PI };
}

/** Puff a toasty flame (Puff Power: and whoosh the other way). */
export function fire(s) {
  const L = s.level;
  if (s.phase !== 'play' || s.cool > 0 || L.meteor) return false;
  if (s.puffs.length >= MAX_PUFFS * (L.twin ? 2 : 1)) return false;
  const p = s.ship;
  s.cool = L.recoil ? COOL * 1.4 : COOL;
  const from = [{ x: p.x, y: p.y, a: p.a }];
  if (L.twin) from.push(twinOf(s));
  for (const f of from) {
    s.puffs.push({
      x: f.x + Math.cos(f.a) * 0.5, y: f.y + Math.sin(f.a) * 0.5,
      vx: Math.cos(f.a) * PUFF_V + (L.recoil ? 0 : p.vx * 0.3), vy: Math.sin(f.a) * PUFF_V + (L.recoil ? 0 : p.vy * 0.3), life: PUFF_LIFE,
    });
  }
  if (L.recoil && p.stuck <= 0) { p.vx -= Math.cos(p.a) * RECOIL; p.vy -= Math.sin(p.a) * RECOIL; }
  ev(s, { type: 'puff', x: p.x, y: p.y });
  return true;
}

// ---- Each tick ---------------------------------------------------------------------------------------------

/** The cocoa mug's pull at (x, y), times strength g. */
function mugPull(x, y, g) {
  const dx = MUG.x - x, dy = MUG.y - y;
  const d = Math.max(MUG.r, Math.hypot(dx, dy));
  const a = g / (d * d);
  return { ax: (dx / d) * a, ay: (dy / d) * a };
}

export function step(s, dt) {
  if (s.phase !== 'play') return;
  if (s.t === 0) ev(s, { type: 'go' });
  s.t += dt;
  const L = s.level;
  const p = s.ship;
  s.cool = Math.max(0, s.cool - dt);
  p.grace = Math.max(0, p.grace - dt);

  // The rocket: face the pointer (or where it's going), thrust after it.
  const aim = s.ctl.aim, move = s.ctl.move;
  let tx = 0, ty = 0, brake = false;
  if (aim) {
    // (the pointer is on the screen, not across an edge: aim straight at it)
    const dx = aim.x - p.x, dy = aim.y - p.y, dd = Math.hypot(dx, dy);
    if (dd > 0.05) p.a = Math.atan2(dy, dx);
    const gap = L.meteor ? 0.3 : FOLLOW_GAP;
    if (!move && dd > gap) { const k = Math.min(1, (dd - gap) / 1.5); tx = (dx / dd) * k; ty = (dy / dd) * k; }
    else if (!move) brake = true;   // close enough: ease to a stop
  }
  if (move) {
    const m = Math.hypot(move.x, move.y);
    tx = move.x / m; ty = move.y / m;
    if (!aim) p.a = Math.atan2(ty, tx);
  }
  if (p.stuck > 0) {
    p.stuck -= dt;
    p.vx *= Math.exp(-8 * dt); p.vy *= Math.exp(-8 * dt);
  } else {
    if (!L.recoil) { p.vx += tx * ACC * dt; p.vy += ty * ACC * dt; }
    if (brake && !L.recoil) { p.vx *= Math.exp(-4 * dt); p.vy *= Math.exp(-4 * dt); }
    if (L.breeze) {
      const a = s.t * 0.25;
      p.vx += Math.cos(a) * L.breeze * dt; p.vy += Math.sin(a) * L.breeze * dt * 0.6;
    }
    if (L.mug) { const g = mugPull(p.x, p.y, 7); p.vx += g.ax * dt; p.vy += g.ay * dt; }
    const drag = L.recoil ? 0.45 : DRAG;
    p.vx *= Math.exp(-drag * dt); p.vy *= Math.exp(-drag * dt);
    const v = Math.hypot(p.vx, p.vy);
    if (v > MAX_V) { p.vx *= MAX_V / v; p.vy *= MAX_V / v; }
  }
  p.x = wrap(p.x + p.vx * dt, W);
  p.y = wrap(p.y + p.vy * dt, H);
  if (L.mug && Math.hypot(p.x - MUG.x, p.y - MUG.y) < MUG.r + SHIP_R) {
    // Splash! Out you bob, a bump down.
    const a = Math.atan2(p.y - MUG.y, p.x - MUG.x);
    p.x = MUG.x + Math.cos(a) * (MUG.r + SHIP_R + 0.6); p.y = MUG.y + Math.sin(a) * (MUG.r + SHIP_R + 0.6);
    p.vx = Math.cos(a) * 4; p.vy = Math.sin(a) * 4;
    bump(s, 'mug');
  }

  // Puffs.
  for (const f of s.puffs) {
    if (L.mug) { const g = mugPull(f.x, f.y, 26); f.vx += g.ax * dt; f.vy += g.ay * dt; }
    f.x = wrap(f.x + f.vx * dt, W); f.y = wrap(f.y + f.vy * dt, H);
    f.life -= dt;
    if (L.mug && Math.hypot(f.x - MUG.x, f.y - MUG.y) < MUG.r) f.life = 0;
  }
  // Meteors drift (and the mug pulls them).
  for (const m of s.meteors) {
    if (L.mug) { const g = mugPull(m.x, m.y, 3); m.vx += g.ax * dt; m.vy += g.ay * dt; const v = Math.hypot(m.vx, m.vy), top = L.speed * 2.6; if (v > top) { m.vx *= top / v; m.vy *= top / v; } }
    m.x = wrap(m.x + m.vx * dt, W); m.y = wrap(m.y + m.vy * dt, H);
    m.spin += m.roll * dt;
    m.fresh = Math.max(0, m.fresh - dt);
    if (L.mug && Math.hypot(m.x - MUG.x, m.y - MUG.y) < MUG.r) {
      m.gone = true;
      s.toasted += 2 ** m.size - 1;
      ev(s, { type: 'dunk', x: m.x, y: m.y, size: m.size });
    }
  }
  // Puffs toast meteors.
  for (const f of s.puffs) {
    if (f.life <= 0) continue;
    for (const m of s.meteors) {
      if (m.gone || delta(f.x, f.y, m.x, m.y).d > m.r + PUFF_R) continue;
      f.life = 0;
      m.heat++;
      if (L.tough && m.size >= 3 && m.heat < 2) { ev(s, { type: 'warm', id: m.id, x: m.x, y: m.y }); break; }
      toast(s, m, f);
      break;
    }
  }
  // Sticky Space: two of a size that touch clump into one bigger one.
  if (L.stick) {
    for (const a of s.meteors) {
      if (a.gone || a.size >= 4 || a.fresh > 0) continue;
      for (const b of s.meteors) {
        if (b === a || b.gone || b.size !== a.size || b.fresh > 0) continue;
        const d = delta(a.x, a.y, b.x, b.y);
        if (d.d > a.r + b.r) continue;
        a.gone = b.gone = true;
        const c = addMeteor(s, a.size + 1, a.x + d.dx / 2, a.y + d.dy / 2, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2);
        ev(s, { type: 'clump', id: c.id, x: c.x, y: c.y, size: c.size });
        break;
      }
    }
  }
  // Bumps into the rocket (and its twin).
  const ships = [p];
  if (L.twin) ships.push(twinOf(s));
  for (const m of s.meteors) {
    if (m.gone) continue;
    for (const q of ships) {
      const d = delta(q.x, q.y, m.x, m.y);
      if (d.d > m.r + SHIP_R) continue;
      // it bounces off, away from the rocket
      const nx = d.dx / (d.d || 1), ny = d.dy / (d.d || 1);
      const v = Math.max(1, Math.hypot(m.vx, m.vy));
      m.vx = nx * v; m.vy = ny * v;
      m.x = wrap(q.x + nx * (m.r + SHIP_R + 0.05), W); m.y = wrap(q.y + ny * (m.r + SHIP_R + 0.05), H);
      bump(s, 'meteor', q !== p);
    }
  }
  s.meteors = s.meteors.filter((m) => !m.gone);
  s.puffs = s.puffs.filter((f) => f.life > 0);

  // Comets: a warning, then one whizzes straight across.
  if (L.comets) stepComets(s, dt, ships);
  if (L.meteor) stepMeteorMode(s, dt);

  // The next wave, or done.
  if (!L.meteor && !s.meteors.length) {
    if (s.wave < L.waves.length) {
      s.waveIn -= dt;
      if (s.waveIn <= 0) { sendWave(s); s.waveIn = 1.5; }
    } else if (!s.comets.length) finish(s);
  }
}

function toast(s, m, f) {
  m.gone = true;
  s.toasted++;
  if (m.size > 1) {
    // two smaller ones, flying apart
    const v = Math.max(0.8, Math.hypot(m.vx, m.vy)) * 1.25;
    const base = Math.atan2(f.vy, f.vx);
    for (const side of [-1, 1]) {
      const a = base + side * 0.9;
      // (just split: not sticky for a moment, or they'd clump straight back)
      addMeteor(s, m.size - 1, m.x + Math.cos(a) * m.r * 0.5, m.y + Math.sin(a) * m.r * 0.5, Math.cos(a) * v, Math.sin(a) * v).fresh = 1.5;
    }
    ev(s, { type: 'split', x: m.x, y: m.y, size: m.size });
  } else {
    s.smores++;
    ev(s, { type: 'smore', x: m.x, y: m.y, smores: s.smores });
  }
}

function bump(s, what, twin = false) {
  const p = s.ship;
  if (p.grace > 0) return;
  p.stuck = STICKY;
  p.grace = GRACE;
  s.bumps++;
  ev(s, { type: 'bump', what, twin, x: p.x, y: p.y, bumps: s.bumps });
}

function stepComets(s, dt, ships) {
  const L = s.level;
  if (!s.warn && !s.comets.length && s.meteors.length) {
    s.cometIn -= dt;
    if (s.cometIn <= 0) {
      // straight across, side to side or top to bottom, along a lane
      const across = s.rand() < 0.6;
      const lane = across ? 1 + s.rand() * (H - 2) : 1 + s.rand() * (W - 2);
      const dir = s.rand() < 0.5 ? 1 : -1;
      s.warn = { across, lane, dir, t: COMET_WARN };
      ev(s, { type: 'cometSoon', across, lane });
    }
  }
  if (s.warn) {
    s.warn.t -= dt;
    if (s.warn.t <= 0) {
      const w = s.warn;
      s.comets.push(w.across
        ? { x: w.dir > 0 ? -1 : W + 1, y: w.lane, vx: w.dir * COMET_V, vy: 0 }
        : { x: w.lane, y: w.dir > 0 ? -1 : H + 1, vx: 0, vy: w.dir * COMET_V });
      s.warn = null;
      s.cometIn = L.comets;
      ev(s, { type: 'comet' });
    }
  }
  for (const c of s.comets) {
    c.x += c.vx * dt; c.y += c.vy * dt;
    for (const q of ships) if (Math.hypot(q.x - c.x, q.y - c.y) < COMET_R + SHIP_R) bump(s, 'comet', q !== s.ship);
  }
  s.comets = s.comets.filter((c) => c.x > -2 && c.x < W + 2 && c.y > -2 && c.y < H + 2);
}

/** You're the Meteor: grab the bits; the campfire stars puff flames at you. */
function stepMeteorMode(s, dt) {
  const p = s.ship;
  for (const q of s.pieces) {
    if (delta(p.x, p.y, q.x, q.y).d < SHIP_R + 0.45) {
      q.got = true;
      s.got++;
      ev(s, { type: 'grab', x: q.x, y: q.y, kind: q.kind, got: s.got });
    }
  }
  s.pieces = s.pieces.filter((q) => !q.got);
  while (s.pieces.length < 3 && s.got + s.pieces.length < PIECES) addPiece(s);
  for (const c of s.camps) {
    c.in -= dt;
    if (c.in <= 0) {
      // a puff of flame, slowly, right at you
      const d = delta(c.x, c.y, p.x, p.y);
      const v = 3.2;
      s.flames.push({ x: c.x, y: c.y, vx: (d.dx / d.d) * v, vy: (d.dy / d.d) * v, life: 3.2 });
      c.in = 2.6 + s.rand() * 1.4;
      ev(s, { type: 'campPuff', x: c.x, y: c.y });
    }
  }
  for (const f of s.flames) {
    f.x = wrap(f.x + f.vx * dt, W); f.y = wrap(f.y + f.vy * dt, H);
    f.life -= dt;
    if (f.life > 0 && delta(f.x, f.y, p.x, p.y).d < SHIP_R + PUFF_R + 0.05) { f.life = 0; bump(s, 'flame'); }
  }
  s.flames = s.flames.filter((f) => f.life > 0);
  if (s.got >= PIECES) finish(s);
}

// ---- The end -------------------------------------------------------------------------------------------------

function finish(s) {
  s.phase = 'done';
  ev(s, { type: 'done', won: true, stars: starsNow(s), bumps: s.bumps, smores: s.smores, got: s.got, t: s.t });
}

/** Stars: by bumps. */
export function starsNow(s) {
  return s.bumps <= 1 ? 3 : s.bumps <= 4 ? 2 : 1;
}

/** How far through (0..1), for the HUD. */
export function progress(s) {
  if (s.phase === 'done') return 1;
  if (s.level.meteor) return s.got / PIECES;
  return Math.min(1, s.toasted / totalToast(s.level));
}

// ---- The robot player -----------------------------------------------------------------------------------------
// Aims ahead of the nearest meteor and puffs; keeps clear of anything close
// (and of the mug, and of comet lanes). opts.slip: now and then it puffs wide.

export function autoplay(s, dt = 1 / 60, opts = {}) {
  if (s.phase !== 'play') return;
  const L = s.level;
  const p = s.ship;
  let ax = 0, ay = 0; // keep-away push
  const away = (x, y, reach, k = 1) => {
    const d = delta(x, y, p.x, p.y);
    if (d.d < reach && d.d > 0.01) { ax += (d.dx / d.d) * k * (reach - d.d); ay += (d.dy / d.d) * k * (reach - d.d); }
  };
  if (L.meteor) {
    const q = s.pieces.reduce((b, c) => (!b || delta(p.x, p.y, c.x, c.y).d < delta(p.x, p.y, b.x, b.y).d ? c : b), null);
    for (const f of s.flames) {
      // dodge sideways off its path
      const d = delta(f.x, f.y, p.x, p.y);
      if (d.d < 2.6) { const sx = -f.vy, sy = f.vx, side = sx * d.dx + sy * d.dy > 0 ? 1 : -1; ax += sx * side; ay += sy * side; }
    }
    if (Math.hypot(ax, ay) > 0.1) { setAim(s, null); setMove(s, ax, ay); return; }
    setMove(s, 0, 0);
    if (q) {
      // aim straight across the shortest way (the aim point can sit past an edge)
      const d = delta(p.x, p.y, q.x, q.y);
      setAim(s, p.x + d.dx, p.y + d.dy);
    }
    return;
  }
  for (const m of s.meteors) away(m.x, m.y, m.r + 2.3, 1.4);
  for (const c of s.comets) away(c.x, c.y, 3, 2);
  if (s.warn) {
    // off the comet's lane
    const d = s.warn.across ? p.y - s.warn.lane : p.x - s.warn.lane;
    if (Math.abs(d) < 1.6) { if (s.warn.across) ay += (d >= 0 ? 1 : -1) * 2; else ax += (d >= 0 ? 1 : -1) * 2; }
  }
  if (L.mug) { const dm = Math.hypot(p.x - MUG.x, p.y - MUG.y); if (dm < 4.5) { ax += ((p.x - MUG.x) / dm) * 3; ay += ((p.y - MUG.y) / dm) * 3; } }
  if (L.twin) { const t = twinOf(s); for (const m of s.meteors) { const d = delta(t.x, t.y, m.x, m.y); if (d.d < m.r + 2) { ax += (d.dx / d.d) * 1.2; ay += (d.dy / d.d) * 1.2; } } }
  // The target: the nearest meteor, aimed ahead of where it's going.
  let best = null, bd = Infinity;
  for (const m of s.meteors) { const d = delta(p.x, p.y, m.x, m.y).d; if (d < bd) { bd = d; best = m; } }
  if (!best) { setAim(s, null); setMove(s, ax, ay); return; }
  const d0 = delta(p.x, p.y, best.x, best.y);
  const lead = d0.d / PUFF_V;
  const tx = p.x + d0.dx + best.vx * lead, ty = p.y + d0.dy + best.vy * lead;
  const wide = opts.slip && s.rand() < opts.slip ? 1.2 : 0;
  setAim(s, tx, ty + wide);
  if (L.recoil) {
    // no engines: a puff's push is the only way about (aim at a meteor in front, and away from danger behind)
    setMove(s, 0, 0);
  } else setMove(s, ax, ay);
  // puff when it's facing the target, and it's in reach
  const want = Math.atan2(ty - p.y, tx - p.x);
  const off = Math.abs(((want - p.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const reach = PUFF_V * PUFF_LIFE + best.r;
  if (off < 0.18 && Math.hypot(tx - p.x, ty - p.y) < reach) fire(s);
}
