// The Dragon Castles (docs/sugar-ants-dragons-plan.md): the rules (pure, no DOM). castlemaps.js makes the levels, castleart.js
// draws them, castlepage.js is the page. A level is flown on a dragon's back, or run and jumped, or both: zones say where it changes.
//
// Everything's in tiles; y goes down. The farmer's (x, y) is the middle of his feet. g: which way is down (-1: he's on the ceiling).
// What the tiles are: # solid, = a shelf (you can jump up through it), B a brick (bump it, or puff it), ? a block with candy in,
// P a block with a dragon hat in, U one that's been bumped, S a sugar wall (the dragon melts it), i ice, j jelly (BOING),
// x a cookie that crumbles, > < a belt, D a door that wants the key, X a gate that opens when whoever's guarding it gives up,
// u and d: pads that swap which way is down.
//
// A bonk takes his hat. Without a hat he floats back to the last flag. Nothing he's found is ever lost, and there's no losing.

export const WALK = 5.2, RUN = 8, JUMP = 14.5, BOING = 19;
const UP = 26, DOWN = 42, CUT = 75, FALL = 17, HALF = 0.34, TALL = 1.4, LATE = 0.1, EARLY = 0.13, RUSH = 1.1;
export const BEAM = 6.5; // (BEAM: how far a pad's light shines, so there's no jumping over it)
export const FLY = 4.2, WING = 0.75, BODY = 1.1;  // how fast the dragon flies by itself, and how big it is
export const CRUMBLE = 0.55, MEND = 3, SAFE = 1.8, FLOAT = 1.3, CHEER = 2.6;
/** What each castle's baby dragon teaches him. He can do them all while he's got a dragon hat on. */
export const TRICKS = ['puff', 'bounce', 'flap', 'spin', 'glow', 'feet', 'big'];
const SOLID = new Set('#B?PUSijx><DX'), at = (m, c, r) => r * m.cols + c;

/** which: the level, 0 to 27. found: which golden crumpets he's got already (one bit each). */
export function newCastle(map, which = 0, found = 0) {
  const fly = map.zones[0]?.to === 'run' || map.fly, [x, y] = map.start;
  return {
    map, which, phase: 'play', clock: 0, t: 0, tiles: [...map.tiles], candy: 0, found, got: map.crumpets.map((_, i) => Boolean(found >> i & 1)), sweets: map.sweets.map(() => false), key: false, flag: 0, backs: 0, outT: 0,
    me: { x, y, vx: 0, vy: 0, g: 1, dir: 1, mode: fly ? 'fly' : 'run', ground: !fly, on: null, since: 0, want: 9, rush: 0, gait: 0, hat: which >= 4, flapped: false, spin: 0, safe: 1, oof: 0, back: null, was: {} },
    foes: map.foes.map((f, id) => ({ ...f, id, x0: f.x, y0: f.y, vx: 0, vy: 0, st: 'up', t: 0 })), boss: map.boss ? { ...map.boss, vy: 0, t: 0, st: 'up', dir: -1, left: map.boss.hp } : null, balls: [], puffs: [], crumbs: {}, zone: 0, events: [],
  };
}
export const knows = (s, trick) => s.me.hat && TRICKS.indexOf(trick) < Math.floor(s.which / 4);
export const takeEvents = (s) => s.events.splice(0);
export const crumpets = (s) => s.got.filter(Boolean).length;
export const starsFor = (n) => 1 + (n >= 2 ? 1 : 0) + (n >= 3 ? 1 : 0);
export const mask = (s) => s.got.reduce((a, q, i) => a | (q ? 1 << i : 0), 0);
export const tileAt = (s, c, r) => { const m = s.map; return c < 0 || c >= m.cols ? '#' : r < 0 || r >= m.rows ? ' ' : s.tiles[at(m, c, r)]; };
const gone = (s, c, r) => (s.crumbs[at(s.map, c, r)] ?? 0) > CRUMBLE;
const solid = (s, c, r) => { const q = tileAt(s, c, r < 0 && 'DX'.includes(tileAt(s, c, 0)) ? 0 : r); /* (no climbing over a door) */ return SOLID.has(q) && !(q === 'D' && s.key) && !(q === 'X' && s.open) && !(q === 'x' && gone(s, c, r)); };
/** Where a moving platform is: { x, y } in the middle of its top. */
export function moverAt(q, clock) {
  const a = (clock / q.period + (q.phase ?? 0)) * Math.PI * 2;
  if (q.ring) return { x: q.ring[0] + Math.cos(a) * q.ring[2], y: q.ring[1] + Math.sin(a) * q.ring[3] };
  const k = (1 - Math.cos(a)) / 2; return { x: q.from[0] + (q.to[0] - q.from[0]) * k, y: q.from[1] + (q.to[1] - q.from[1]) * k };
}
const say = (s, type, more = {}) => s.events.push({ type, x: s.me.x, y: s.me.y, ...more });

// ---- Bonks, and floating back ------------------------------------------------------------------------------------------------
export function floatBack(s, why) { const p = s.me; if (p.back) return; p.back = { x: p.x, y: p.y, t: 0, why }; s.backs++; p.vx = p.vy = 0; p.on = null; say(s, 'back', { why }); }
function bonk(s, from) {
  const p = s.me; if (p.safe > 0 || p.back || p.spin > 0 || s.phase !== 'play') return;
  if (p.mode === 'fly') { p.safe = SAFE; p.oof = 0.5; p.vx = -6; say(s, 'oof'); return; }
  if (!p.hat) { floatBack(s, 'bonk'); return; }
  p.hat = false; p.safe = SAFE; p.vx = (Math.sign(p.x - from) || 1) * 6; p.vy = -7 * p.g; p.ground = false; p.on = null; say(s, 'hatOff');
}

// ---- Blocks ------------------------------------------------------------------------------------------------------------------
function melt(s, c, r, type = 'brick') { s.tiles[at(s.map, c, r)] = ' '; s.events.push({ type, x: c + 0.5, y: r + 0.5 }); }
function bump(s, c, r) {
  const q = tileAt(s, c, r), put = (x, y) => s.events.push({ type: q === 'P' ? 'hat' : 'block', x, y });
  if (q === 'B') melt(s, c, r);
  else if (q === '?' || q === 'P') { s.tiles[at(s.map, c, r)] = 'U'; if (q === 'P') s.me.hat = true; else s.candy += 5; put(c + 0.5, r); } else if (q !== ' ') s.events.push({ type: 'thud', x: c + 0.5, y: r + 1 });
  for (const f of s.foes) if (f.st === 'up' && Math.abs(f.x - c - 0.5) < 1 && Math.abs(f.y - r) < 0.2) dizzy(s, f);
}
function dizzy(s, f) { f.st = 'dizzy'; f.t = 0; f.vy = -5; s.events.push({ type: 'dizzy', x: f.x, y: f.y }); }

// ---- Running and jumping -----------------------------------------------------------------------------------------------------
function slideX(s, p, dx) {
  const top = p.g > 0 ? p.y - TALL : p.y, r0 = Math.floor(top + 0.06), r1 = Math.floor(top + TALL - 0.06), way = Math.sign(dx), x = p.x + dx, c = Math.floor(x + way * HALF);
  if (way) for (let r = r0; r <= r1; r++) if (solid(s, c, r)) { p.x = way > 0 ? c - HALF - 0.001 : c + 1 + HALF + 0.001; p.vx = 0; return; }
  p.x = Math.max(s.left ?? 0.4, x); // (once he's hopped off the dragon, there's no going back out of the window)
}
/** dy: how far. Lands him, or bumps his head. */
function slideY(s, p, dy) {
  const way = Math.sign(dy), down = way === p.g, lead = down ? p.y : p.y - p.g * TALL, next = lead + dy, r = way > 0 ? Math.floor(next) : Math.ceil(next) - 1, c0 = Math.floor(p.x - HALF + 0.05), c1 = Math.floor(p.x + HALF - 0.05), edge = way > 0 ? r : r + 1;
  p.ground = false; let hit = null;
  for (let c = c0; c <= c1; c++) if (solid(s, c, r) || (down && p.g > 0 && tileAt(s, c, r) === '=' && lead <= r + 0.001)) if (hit == null || Math.abs(c + 0.5 - p.x) < Math.abs(hit + 0.5 - p.x)) hit = c;
  if (hit == null) { p.y += dy; return; }
  p.y = down ? edge : edge + p.g * TALL;
  if (!down) { p.vy = 0; p.cut = true; if (p.g > 0) bump(s, hit, r); return; }
  const fell = Math.abs(p.vy), q = tileAt(s, hit, r);
  if (p.spin > 0) { p.spin = 0; for (let c = c0; c <= c1; c++) if ('Bx'.includes(tileAt(s, c, r))) melt(s, c, r); say(s, 'stomp'); for (const f of s.foes) if (f.st === 'up' && Math.hypot(f.x - p.x, f.y - p.y) < 2.5) dizzy(s, f); }
  if (q === 'j') { p.vy = -BOING * p.g; p.cut = false; p.long = true; p.flapped = false; say(s, 'boing'); return; }
  p.vy = 0; p.ground = true; p.floor = q; p.flapped = false; p.long = false; if (fell > 9) say(s, 'land');
  if (q === 'x') for (let c = c0; c <= c1; c++) if (tileAt(s, c, r) === 'x') s.crumbs[at(s.map, c, r)] ??= 0;
}
export function runMe(s, keys, h) {
  const p = s.me, m = s.map, way = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), fresh = keys.up && !p.was.up, slip = p.ground && p.floor === 'i' && !knows(s, 'feet');
  p.want = fresh ? 0 : p.want + h; p.since = p.ground || p.on != null ? 0 : p.since + h;
  // Faster and faster, the longer he runs.
  if (way && (way === Math.sign(p.vx) || !p.vx)) { if (p.ground || p.on != null) p.rush = Math.min(RUSH, p.rush + h); } else p.rush = 0;
  const top = way * (WALK + (RUN - WALK) * (p.rush / RUSH)), pull = slip ? (way ? 9 : 3) : p.ground || p.on != null ? (way ? (way === Math.sign(p.vx) ? 24 : 48) : 34) : way ? 24 : 8;
  p.vx += Math.max(-pull * h, Math.min(pull * h, top - p.vx)); if (way) p.dir = way; p.gait += Math.abs(p.vx) * h * 2.6;
  // Riding along on a platform.
  if (p.on != null) { const q = m.movers[p.on], a = moverAt(q, s.clock - h), b = moverAt(q, s.clock); slideX(s, p, b.x - a.x); p.y = b.y; if (Math.abs(p.x - b.x) > q.wide / 2 + HALF * 0.7) { p.on = null; p.since = 0; } else p.ground = true; }
  if (p.ground && '><'.includes(p.floor ?? ' ') && p.on == null) slideX(s, p, (p.floor === '>' ? 2.4 : -2.4) * h);
  if (p.want < EARLY && p.since < LATE && !(p.vy * p.g < 0)) { p.vy = -JUMP * p.g; p.cut = false; p.long = false; p.want = 9; p.since = 9; p.ground = false; p.on = null; say(s, 'jump'); } else if (fresh && p.since >= LATE && !p.flapped && knows(s, 'flap')) { p.flapped = true; p.vy = -12 * p.g; p.cut = false; p.want = 9; say(s, 'flap'); }
  if (!keys.up && !p.long) p.cut = true;
  if (keys.down && !p.was.down && !p.ground && p.on == null && !p.spin && knows(s, 'spin')) { p.spin = 0.9; p.vy = 15 * p.g; say(s, 'spin'); } p.spin = Math.max(0, p.spin - h);
  slideX(s, p, p.vx * h);
  if (p.on == null) {
    const rising = p.vy * p.g < 0, was = p.y; p.vy += p.g * (rising ? (p.cut ? CUT : UP) : DOWN) * h; if (p.vy * p.g > FALL) p.vy = FALL * p.g;
    slideY(s, p, p.vy * h);
    if (p.g > 0 && p.vy >= 0 && !p.ground) for (let i = 0; i < m.movers.length; i++) { const q = m.movers[i], b = moverAt(q, s.clock), a = moverAt(q, s.clock - h); if (Math.abs(p.x - b.x) < q.wide / 2 + HALF * 0.7 && was <= a.y + 0.05 && p.y >= b.y - 0.02) { p.on = i; p.y = b.y; p.vy = 0; p.ground = true; p.floor = '='; p.flapped = false; p.long = false; p.spin = 0; break; } }
  } else p.vy = 0;
  for (const [x, y, to] of m.pads) if (p.g !== to && Math.abs(p.x - x - 0.5) < 0.7 && (p.y - y) * to > -1 && (p.y - y) * to < BEAM) { p.g = to; p.y += to * TALL; p.vy = to * 2; p.ground = false; p.on = null; p.cut = true; say(s, 'flip', { to }); }
  if (p.y > m.rows + 1.5 || p.y < -3) floatBack(s, 'fell');
  p.was = { up: keys.up, down: keys.down, pogo: keys.pogo };
}

// ---- Flying ------------------------------------------------------------------------------------------------------------------
const roomy = (s, x, y) => { for (let c = Math.floor(x - WING); c <= Math.floor(x + WING); c++) for (let r = Math.floor(y - BODY); r <= Math.floor(y - 0.01); r++) if (solid(s, c, r)) return false; return true; };
export function flyMe(s, keys, h) {
  const p = s.me, ax = p.oof > 0 ? 0 : keys.left ? -3.4 : keys.right ? FLY + 3.2 : FLY, ay = ((keys.down ? 1 : 0) - (keys.up ? 1 : 0)) * 6.4, ease = (v, to, by) => v + Math.max(-by * h, Math.min(by * h, to - v));
  p.oof = Math.max(0, p.oof - h); p.vx = ease(p.vx, ax, 20); p.vy = ease(p.vy, ay, 34); p.dir = 1; p.ground = false; p.gait += h * 8;
  const x = Math.max(1, p.x + p.vx * h); if (roomy(s, x, p.y)) p.x = x; else p.vx = 0;
  const y = Math.max(BODY + 0.2, Math.min(s.map.sky ?? 15, p.y + p.vy * h)); if (roomy(s, p.x, y)) p.y = y; else p.vy = 0;
  p.was = { up: keys.up, down: keys.down, pogo: keys.pogo };
}
function change(s) {
  const p = s.me, z = s.map.zones[s.zone]; if (!z || p.x < z.x || (z.y != null && p.y > z.y)) return;
  s.zone++; p.mode = z.to; p.on = null; p.vx = Math.min(p.vx, 4); p.was.up = true; if (z.to === 'run') { p.vy = -5; p.cut = true; p.rush = 0; s.left = z.x; } else s.left = null; s.flag = Math.max(s.flag, z.flag ?? 0); say(s, z.to === 'run' ? 'hopOff' : 'bigDragon');
}

// ---- Everybody else ----------------------------------------------------------------------------------------------------------
function foes(s, h) {
  const p = s.me, near = (f) => Math.abs(f.x - p.x) < 20 && Math.abs(f.y - p.y) < 16;
  for (const f of s.foes) {
    f.t += h; if (!near(f)) continue;
    if (f.kind === 'vane') { f.y = f.y0 + Math.sin(s.clock * 1.5 + f.id) * f.far; if (f.st === 'up' && Math.abs(f.x - p.x) < 1.2 && Math.abs(f.y - p.y + 0.5) < 1.1) bonk(s, f.x); continue; }
    f.vy = Math.min(FALL, f.vy + DOWN * h); const ny = f.y + f.vy * h, r = Math.floor(ny), c = Math.floor(f.x);
    if (f.vy > 0 && (solid(s, c, r) || tileAt(s, c, r) === '=') && f.y <= r + 0.01) { f.y = r; f.vy = f.kind === 'hopper' && f.st === 'up' && f.t > 1.5 ? (f.t = 0, -11) : 0; } else f.y = ny;
    if (f.st !== 'up') continue;
    const x = f.x + f.dir * (f.kind === 'hopper' ? 1.1 : 1.4) * h, cc = Math.floor(x + f.dir * 0.4);
    if (solid(s, cc, Math.floor(f.y - 0.5)) || (!f.vy && !solid(s, cc, Math.floor(f.y + 0.1)) && tileAt(s, cc, Math.floor(f.y + 0.1)) !== '=')) f.dir *= -1; else f.x = x;
    touch(s, f, 0.72, 1.3, () => dizzy(s, f));
  }
}
/** Did he land on it (then bop), or walk into it (then it's a bonk)? */
function touch(s, f, wide, high, bop) {
  const p = s.me; if (p.back || p.mode === 'fly' ? Math.abs(f.x - p.x) > wide + 0.5 || p.y < f.y - high || p.y - BODY > f.y : Math.abs(f.x - p.x) > wide || (p.g > 0 ? p.y < f.y - high || p.y - TALL > f.y : p.y > f.y || p.y + TALL < f.y - high)) return false;
  if (p.back) return false;
  if (p.mode === 'run' && (p.spin > 0 || (p.g > 0 && p.vy > 0.5 && p.y < f.y - high * 0.35))) { bop(); if (p.spin > 0 && p.vy > 0) p.spin = 0; p.vy = knows(s, 'bounce') && p.was.up ? -BOING : p.was.up ? -JUMP : -9; p.long = true; p.cut = false; p.ground = false; p.flapped = false; say(s, 'bop'); return true; }
  bonk(s, f.x); return true;
}
function cannons(s, h) {
  const p = s.me;
  for (const [i, q] of s.map.cannons.entries()) {
    const k = Math.floor((s.clock + i * 0.7) / q.every); if (q.k === k) continue; s.shots ??= {}; if (s.shots[i] === k) continue; const first = s.shots[i] == null; s.shots[i] = k; if (first || Math.abs(q.x - p.x) > 17 || Math.abs(q.y - p.y) > 10) continue;
    s.balls.push(q.lob ? { x: q.x + 0.5, y: q.y, vx: q.dir * 3.4, vy: -11, lob: true, t: 0 } : { x: q.x + 0.5 + q.dir * 0.8, y: q.y, vx: q.dir * 4.4, vy: 0, t: 0 }); s.events.push({ type: 'cannon', x: q.x, y: q.y });
  }
  s.balls = s.balls.filter((b) => {
    b.t += h; b.x += b.vx * h; if (b.lob) b.vy += 11 * h; b.y += b.vy * h; if (b.t > 5 || (b.t > 0.2 && solid(s, Math.floor(b.x), Math.floor(b.y - 0.4)))) { s.events.push({ type: 'splat', x: b.x, y: b.y }); return false; }
    let gone = false; touch(s, b, 0.62, 0.8, () => { gone = true; }); return !gone;
  });
}
function puffing(s, keys, h) {
  const p = s.me; p.cool = Math.max(0, (p.cool ?? 0) - h);
  if (keys.pogo && !p.cool && !p.back && (p.mode === 'fly' || (knows(s, 'puff') && !p.was2))) { p.cool = 0.27; s.puffs.push({ x: p.x + p.dir * 0.9, y: p.y - p.g * 0.7, vx: p.dir * 13 + (p.mode === 'fly' ? p.vx : 0), t: 0, big: p.mode === 'fly' }); say(s, 'puff'); } p.was2 = keys.pogo;
  s.puffs = s.puffs.filter((q) => {
    q.t += h; q.x += q.vx * h; if (q.t > (q.big ? 0.8 : 0.42)) return false;
    const c = Math.floor(q.x), r = Math.floor(q.y), k = tileAt(s, c, r);
    if (k === 'S') { for (const d of [-1, 0, 1]) if (tileAt(s, c, r + d) === 'S') melt(s, c, r + d, 'melt'); return false; } if (k === 'B') { melt(s, c, r); return false; }
    const b = s.boss; if (b?.gate && b.left > 0 && Math.abs(q.x - b.x) < 1.6) { b.left--; b.t = 0; s.events.push({ type: 'gateHit', x: q.x, y: q.y, left: b.left }); if (!b.left) { s.open = true; s.events.push({ type: 'gateDown', x: b.x, y: b.y }); } return false; }
    if (solid(s, c, r)) return false;
    for (const f of s.foes) if (f.st === 'up' && Math.abs(f.x - q.x) < 0.9 && Math.abs(f.y - 0.6 - q.y) < 1.1) { dizzy(s, f); if (f.kind === 'vane') f.st = 'off'; return false; }
    return true;
  });
}
/** Whoever's guarding the tower: big, silly, and three bops is plenty. */
function boss(s, h) {
  const b = s.boss, p = s.me; if (!b || b.gate || b.left <= 0) return; b.t += h;
  if (!b.met) { if (Math.abs(p.x - b.x) < 11 && Math.abs(p.y - b.y) < 6) { b.met = true; b.t = 0; s.events.push({ type: 'meet', x: b.x, y: b.y }); } return; }
  b.vy = Math.min(FALL, b.vy + 34 * h); b.y += b.vy * h; if (b.y >= b.y0) { if (b.vy > 6) s.events.push({ type: 'thump', x: b.x, y: b.y }); b.y = b.y0; b.vy = 0; }
  if (b.st === 'daze') { if (b.t > 2.2) { b.st = 'up'; b.t = 0; } return; }
  const cross = b.hp - b.left; b.dir = Math.sign(p.x - b.x) || 1; b.x = Math.max(b.x0, Math.min(b.x1, b.x + b.dir * (1.1 + cross * 0.45) * h)); const beat = 2.9 - cross * 0.35;
  if (b.t > beat) { b.t = 0; b.turn = (b.turn ?? 0) + 1; if (b.throws && b.turn % 2) { s.balls.push({ x: b.x + b.dir, y: b.y - 1, vx: b.dir * 4.6, vy: 0, t: 0 }); s.events.push({ type: 'cannon', x: b.x, y: b.y }); } else b.vy = -13; }
  touch(s, b, 1.15, 2.5, () => { b.left--; b.st = 'daze'; b.t = 0; s.events.push({ type: 'bossBop', x: b.x, y: b.y, left: b.left }); p.safe = Math.max(p.safe, 0.6); if (!b.left) { s.open = true; s.balls = []; s.events.push({ type: 'bossDown', x: b.x, y: b.y }); } });
}

// ---- Picking things up, and the whole step ---------------------------------------------------------------------------------------
export function pickUp(s) {
  const p = s.me, m = s.map, far = p.mode === 'fly' ? 1.25 : 0.8, mid = p.y - p.g * 0.7, by = (x, y) => Math.abs(p.x - x) < far && Math.abs(mid - y) < far + 0.25;
  m.sweets.forEach(([x, y], i) => { if (!s.sweets[i] && by(x, y)) { s.sweets[i] = true; s.candy++; s.events.push({ type: 'candy', x, y }); } });
  m.crumpets.forEach(([x, y], i) => { if (!s.got[i] && by(x, y)) { s.got[i] = true; s.events.push({ type: 'crumpet', x, y, n: crumpets(s) }); } });
  if (m.key && !s.key && by(...m.key)) { s.key = true; say(s, 'key'); }
  m.flags.forEach(([x, y], i) => { if (i > s.flag && Math.abs(p.x - x) < 1.2 && Math.abs(p.y - y) < 3) { s.flag = i; say(s, 'flag'); } });
  if (!p.back && p.x > m.end[0] && Math.abs(p.y - m.end[1]) < (p.mode === 'fly' ? 20 : 4) && s.phase === 'play') { s.phase = 'out'; s.outT = 0; say(s, 'out'); }
}
export function step(s, keys, h) {
  const p = s.me; s.clock += h;
  if (s.phase === 'out') { s.outT += h; if (p.mode === 'run') runMe(s, {}, h); if (p.back) p.back = null; if (s.outT > CHEER) { s.phase = 'won'; say(s, 'win'); } return; }
  if (s.phase !== 'play') return;
  s.t += h; p.safe = Math.max(0, p.safe - h);
  for (const k of Object.keys(s.crumbs)) { s.crumbs[k] += h; if (s.crumbs[k] > CRUMBLE + MEND) delete s.crumbs[k]; }
  if (p.back) { // (floating back, in a bubble)
    const q = p.back; q.t += h; const [x, y] = s.map.flags[s.flag], k = Math.min(1, q.t / FLOAT), e = k * k * (3 - 2 * k); p.x = q.x + (x - q.x) * e; p.y = q.y + (y - q.y) * e - Math.sin(k * Math.PI) * 2;
    if (k >= 1) { Object.assign(p, { back: null, x, y, vx: 0, vy: 0, g: 1, safe: SAFE, rush: 0, ground: p.mode === 'run', was: { up: true } }); s.map.tiles.forEach((c, i) => { if (c === 'P') s.tiles[i] = 'P'; }); s.crumbs = {}; } // (and there's a new hat in every hat block)
    return;
  }
  puffing(s, keys, h);
  if (p.mode === 'fly') flyMe(s, keys, h); else runMe(s, keys, h);
  change(s); foes(s, h); cannons(s, h); boss(s, h); pickUp(s);
}
export const summary = (s) => ({ stars: starsFor(crumpets(s)), crumpets: crumpets(s), candy: s.candy, secs: s.t, backs: s.backs, mask: mask(s) });
