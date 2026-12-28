// Sugar Ants, The Forever Picnic: a different picnic game on every level (pure, no DOM).
// round.js calls in here; the levels are in arc10.js.
//
//   Everybody's cousins have come, and they're hungry. Fill one up, and it sits down on the grass for a nap.
//   The ALL-STARS: a favourite tower from every arc before, all in one dock. (Each has a rule of its own here.)
//   Gadgets: a Bake-Off Oven (every third guest it sees fed makes a Rainbow Cupcake, and a tower that eats one works
//   much harder), a Pickle Decoy (cousins stop to admire it; the Platypus stops for much longer), and a Camera.
//   chairs: towers only go on chairs, and when the whistle blows everybody moves round one.
//   cake: [radius, seats, seconds] for each tier: the seats go round and round.
//   whales: [col, row, how far, seconds]: two seats on the back of each, drifting to and fro.
//   tug: your own team's path. Tap your blanket to send a runner: what they carry home, nobody else can have.
//   fog: nobody knows who's coming till a Spotlight or a Camera sees them. They're hard to hit till then.
//   relay: another team's turn every two waves: { who, only }. Tap the captain for that team's special move.
//   flats: [c0, r0, c1, r1]: when the tide's in, walkers there paddle, and only buoys work.
//   doodle: a crayon. Tap it, and for a while everybody takes the long way round (path 1).
//   photos: how many pictures of silly poses you need. Not enough at the end? Then there's another wave.
//   bell: seconds. The Platypus never gets full. He goes when everybody else has been fed, and the bell's gone.
//   bridge: how far along the path (0..1) the drawbridge is. Tap it: up it goes, and everybody waits.
//   patches: [col, row, 'big' or 'small']: towers there hit harder, or quicker.
//   trays: two docks. Turn over from one to the other.
import { CANDIES, TILE, TOWERS, antAt, canBuildHere, gap, hurtAnt, pointAt, reach, routeLength, towerStats } from './round.js';
import { mid as spot } from './layout.js';

const TAU = Math.PI * 2;
export const PAD = 300;                                          // towers on moving seats are at tile (PAD + n, 0)
export const ALL_STARS = ['guard10', 'net10', 'lamp10', 'buoy10', 'bot10', 'sieve10', 'paint10', 'rooster10', 'chime10', 'drum10'];
export const FEAST_HELPERS = new Set([...ALL_STARS, 'oven', 'pickle', 'camera']);
export const PAINTS = ['cherry', 'lemon', 'sky'];
export const WHISTLE = 20, WARN = 3;                              // seconds from one whistle to the next, and how long it warns you
export const DIM = 0.35, SEEN = 8;                                // how much gets through to somebody nobody's seen; how long you remember them
export const BAKE = 3, CUPCAKE = 8, SWEET = 1.7;                  // guests to a cupcake; how long it lasts; how much it helps
export const RUN_COST = 2, RUNNERS = 3, RUN_SPEED = 74;
export const TIDE = 9, PADDLE = 0.5;
export const DOODLE = 9, DOODLE_REST = 9, LIFT = 5, LIFT_REST = 11;
export const POSE_EVERY = 5.2, POSE = 1.7, CAPTAIN_REST = 10;
export const FOND = 4.5, LOOK = 1.3;                              // how long the Platypus, and anybody else, looks at a pickle
export const TEAMS = {
  bees: { name: 'BEES', say: 'Bzzz! A cloud of pollen: everybody slows right down' },
  ants: { name: 'ANTS', say: 'CHARGE! Your ants race up the path and tickle everybody' },
  whales: { name: 'WHALES', say: 'WHOOOSH! Everybody\'s blown back' },
  tardis: { name: 'TARDIGRADES', say: 'Sorted! The biggest ones get half as hungry' },
  sketch: { name: 'SKETCH ANTS', say: 'Splat! Everybody gets another colour' },
};

const tell = (s, type, p, more = {}) => s.events.push({ type, x: p.x, y: p.y, ...more });
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const ahead = (s, a) => (a.dir > 0 ? 2 * routeLength(s, a) - a.d : a.d);
const within = (s, t, r) => s.ants.filter((a) => a.kind !== 'platypus' && gap(s, antAt(s, a), t) <= r);
const first = (s, all) => all.sort((a, b) => ahead(s, a) - ahead(s, b))[0];
export const royal = (s) => s.ants.find((a) => a.kind === 'platypus');

// ---- Setting up ----------------------------------------------------------------------------------------
export function openFeast(s, turned, lane) {
  const L = s.level, F = s.feast = { t: 0, guests: [], fx: [], slime: [], chairs: null, seats: null, whistleT: 0, moved: 0, tray: 0, hop: 1, home: 0, runs: [], fogT: 0, captain: null, tide: 0, doodle: null, bridge: null, photos: 0, album: [], cloud: 0, crumbs: 0, flip: (s.flipX ? 1 : 0) + (s.flipY ? 1 : 0) + (s.tall ? 1 : 0) };
  const keep = (cell) => { const k = cell.join(); s.rocks.add(k); s.rockList = s.rockList.filter((q) => q.join() !== k); return { c: cell[0], r: cell[1], ...spot(s, ...cell) }; };
  if (L.chairs) { F.chairs = L.chairs.map(turned); for (const c of F.chairs) { s.rocks.delete(c.join()); s.rockList = s.rockList.filter((q) => q.join() !== c.join()); } if (F.flip % 2) F.chairs.reverse(); }
  if (L.cake) { const mid = { x: s.W / 2, y: s.H / 2 }; F.mid = mid; F.seats = L.cake.flatMap(([r, n, secs], tier) => Array.from({ length: n }, (_, i) => ({ tier, r: r * TILE, at: i / n * TAU, secs: secs * (F.flip % 2 ? -1 : 1) }))); s.rockList = []; }
  if (L.whales) F.seats = L.whales.flatMap(([c, r, reachOf, secs], whale) => { const p = turned([c, r]), end = turned([c + 1, r]), way = [end[0] - p[0], end[1] - p[1]]; return [-0.55, 0.55].map((d) => ({ whale, d, x: (p[0] + 0.5) * TILE, y: (p[1] + 0.5) * TILE, way, far: reachOf * TILE, secs })); });
  if (F.seats) for (const [i, q] of F.seats.entries()) q.i = i;
  if (L.tug) { F.lane = lane(L.tug); F.laneKeys = new Set(F.lane.cells.map((c) => c.join())); F.team = F.lane.points[0]; }
  if (L.captain) F.captain = { ...keep(turned(L.captain)), rest: 0, at: -9 };
  if (L.flats) { const [a, b] = [turned(L.flats.slice(0, 2)), turned(L.flats.slice(2))]; F.flats = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
  if (L.doodle) { F.doodle = { ...keep(turned(L.doodle)), on: 0, rest: 0 }; F.fork = forkAt(s); }
  if (L.bridge) { const d = L.bridge * s.path.routes[0].length; F.bridge = { ...pointAt(s, d, 0), d, up: 0, rest: 0 }; }
  if (L.patches) F.patches = L.patches.map(([c, r, how]) => { const p = turned([c, r]); return { c: p[0], r: p[1], ...spot(s, ...p), how }; });
}
/** How far the first two paths go together. */
function forkAt(s) { let d = 0; while (d < s.path.routes[0].length && far(pointAt(s, d, 0), pointAt(s, d, 1)) < 3) d += 6; return Math.max(0, d - 6); }
/** What's in the dock just now? */
export function feastKinds(s) { const L = s.level; if (!L.feast) return null; if (L.trays) return L.trays[s.feast?.tray ?? 0]; if (L.relay) return L.relay[turnOf(s)].only; return null; }
/** Whose turn is it? (Two waves each.) */
export const turnOf = (s) => Math.min(s.level.relay.length - 1, Math.floor(Math.max(0, s.phase === 'build' ? s.wave : s.wave - 1) / 2));
export const teamOf = (s) => (s.level.relay ? s.level.relay[turnOf(s)].who : null);
export const turnTray = (s) => { if (!s.level.trays) return false; s.feast.tray = 1 - s.feast.tray; return true; };

// ---- Seats that move -------------------------------------------------------------------------------------
/** Where seat i is now. */
export function seatAt(s, i) {
  const q = s.feast.seats[i], t = s.feast.t;
  if (q.whale != null) { const k = Math.sin(t / q.secs * TAU) * q.far + q.d * TILE; return { x: q.x + q.way[0] * k, y: q.y + q.way[1] * k }; }
  const a = q.at + t / q.secs * TAU; return { x: s.feast.mid.x + Math.cos(a) * q.r, y: s.feast.mid.y + Math.sin(a) * q.r };
}
export const seatNear = (s, x, y) => { if (!s.feast?.seats) return -1; let best = -1, d = TILE * 0.62; s.feast.seats.forEach((q, i) => { const p = seatAt(s, i), n = Math.hypot(p.x - x, p.y - y); if (n < d) { d = n; best = i; } }); return best; };
/** (canBuildHere asks: yes, no, or (null) it's an ordinary tile.) */
export function feastSpot(s, c, r) {
  const F = s.feast; if (!F) return null;
  if (c >= PAD) return Boolean(F.seats) && r === 0 && c - PAD < F.seats.length && !s.towers.some((t) => t.c === c && t.r === r);
  if (F.laneKeys?.has(`${c},${r}`)) return false;
  if (F.chairs && !F.chairs.some((q) => q[0] === c && q[1] === r)) return false;
  if (s.level.cake) return false;
  return null;
}
/** The whistle: everybody moves round one chair, clockwise. */
function musical(s, h) {
  const F = s.feast; if (!F.chairs || !s.level.whistle) return; const was = F.whistleT; F.whistleT += h;
  if (was < s.level.whistle - WARN && F.whistleT >= s.level.whistle - WARN) tell(s, 'ready10', mid(s));
  if (F.whistleT < s.level.whistle) return; F.whistleT = 0; F.moved += 1;
  for (const t of s.towers) { const i = F.chairs.findIndex((q) => q[0] === t.c && q[1] === t.r); if (i < 0) continue; seat(s, t, ...F.chairs[(i + 1) % F.chairs.length]); }
  tell(s, 'whistle10', mid(s));
}
const mid = (s) => ({ x: s.W / 2, y: s.H / 2 });
function seat(s, t, c, r) { t.from = { x: t.x, y: t.y, at: s.time }; Object.assign(t, { c, r, ...spot(s, c, r) }); }
/** The Picnic Blanket: once a wave, whisk one tower to an empty spot. */
export function hop(s, t, c, r) {
  const F = s.feast; if (!s.level.hops || F.hop < 1 || !s.towers.includes(t) || c >= PAD || !canBuildHere(s, c, r, t.kind)) return false;
  F.hop -= 1; seat(s, t, c, r); tell(s, 'hop10', t); return true;
}

// ---- Feeding somebody --------------------------------------------------------------------------------------
/** (round.js asks: how much of that gets through?) */
export function feastHit(s, a, dmg) {
  if (a.kind === 'platypus') { a.hit = 0.1; return 0; } // (utterly unbothered)
  if (s.level.fog && !(a.seen > 0)) dmg *= DIM;
  if (a.lit > 0) dmg *= 1.35; if (a.paint) dmg *= 1 + 0.2 * a.paint.length;
  if (a.barrel > 0) { a.barrel -= 1; if (a.barrel <= 0) { a.barrel = 0; tell(s, 'barrel10', antAt(s, a)); } return dmg * 0.3; }
  return dmg;
}
const feed = (s, a, dmg) => hurtAnt(s, a, dmg);
/** Full up! Down it sits. And an oven that saw it gets a crumb. */
export function sitDown(s, a, p) {
  const F = s.feast; F.guests.push({ kind: a.kind, id: a.id, x: p.x, y: p.y, t: 0 }); if (F.guests.length > 26) F.guests.shift();
  for (const t of s.towers) if (t.kind === 'oven' && gap(s, t, p) <= reach(s, t)) { t.crumbs = (t.crumbs ?? 0) + 1; if (t.crumbs >= BAKE - (t.level - 1) * 0.5) { t.crumbs = 0; bake(s, t); } }
}
function bake(s, t) {
  const all = s.towers.filter((q) => q !== t && !['oven', 'pickle'].includes(q.kind) && !(q.sweet > 2) && gap(s, q, t) <= reach(s, t) * 1.25).sort((a, b) => b.level - a.level || far(a, t) - far(b, t)); t.rang = s.time;
  if (all[0]) { all[0].sweet = CUPCAKE; s.feast.fx.push({ kind: 'cupcake', x: t.x, y: t.y - 14, tx: all[0].x, ty: all[0].y, t: 0, of: 0.5 }); tell(s, 'cupcake', all[0]); }
  else if (s.level.stock && s.candies + s.stolen < CANDIES + 99 && s.stolen > 0) { s.stolen -= 1; s.candies += 1; tell(s, 'restock', s.basket, { left: s.candies }); }
}

// ---- The All-Stars ------------------------------------------------------------------------------------------------
const shot = (s, t, a, kind, hue) => { const p = antAt(s, a); t.aim = Math.atan2(p.y - t.y, p.x - t.x); t.rang = s.time; s.feast.fx.push({ kind, hue, x: t.x, y: t.y - 12, tx: p.x, ty: p.y, to: a.id, t: 0, of: 0.26 }); return p; };
const back = (s, a, px) => { if (a.shoved > 0) return; a.shoved = 1.2; const p = antAt(s, a); a.d = Math.max(0, Math.min(routeLength(s, a), a.d - a.dir * px)); const q = antAt(s, a); a.boing = { dx: p.x - q.x, dy: p.y - q.y, t: 0.4 }; };
const TRICKS = {
  guard10(s, t, st, all) { const a = first(s, all.filter((q) => !(q.held > 0)).length ? all.filter((q) => !(q.stun > 0)) : all) ?? first(s, all); shot(s, t, a, 'knight'); a.stun = Math.max(a.stun ?? 0, 1.1); feed(s, a, st.dmg); },
  net10(s, t, st, all) { const p = shot(s, t, first(s, all), 'net'); for (const a of within(s, p, 58)) { a.stuck = 2.2; feed(s, a, st.dmg); } },
  buoy10(s, t, st, all) { const p = shot(s, t, first(s, all), 'splash'); for (const a of within(s, p, 50)) { if (a.barrel) a.barrel = 1; feed(s, a, st.dmg * (highTide(s) ? 1.8 : 1)); } tell(s, 'splash10', p); },
  bot10(s, t, st, all) { const a = first(s, all), n = t.n = ((t.n ?? -1) + 1) % 3; shot(s, t, a, n === 2 ? 'shove' : 'zap'); if (n === 2) back(s, a, 46); feed(s, a, st.dmg); },
  sieve10(s, t, st, all) { const a = [...all].sort((x, y) => y.hp - x.hp)[0]; shot(s, t, a, 'sieve'); feed(s, a, st.dmg + a.max * 0.09); },
  paint10(s, t, st, all) { const n = t.n = ((t.n ?? t.id) + 1) % 3, hue = PAINTS[n], a = first(s, all.filter((q) => !q.paint?.includes(hue))) ?? first(s, all); shot(s, t, a, 'paint', hue); a.paint = [...new Set([...(a.paint ?? []), hue])]; feed(s, a, st.dmg); },
  rooster10(s, t, st, all) { t.rang = s.time; s.feast.fx.push({ kind: 'crow', x: t.x, y: t.y, r: reach(s, t), t: 0, of: 0.5 }); tell(s, 'crow10', t); for (const a of [...all]) { a.stun = Math.max(a.stun ?? 0, 0.3); if (a.kind === 'bee10') a.woken = true; feed(s, a, st.dmg * (a.kind === 'bee10' || a.kind === 'bear10' ? 3 : 1)); } },
  chime10(s, t, st, all) { t.rang = s.time; s.feast.fx.push({ kind: 'chime', x: t.x, y: t.y, r: reach(s, t), t: 0, of: 0.5 }); for (const a of [...all]) { back(s, a, 34); feed(s, a, st.dmg); } },
  camera(s, t, st, all) {
    const who = first(s, all.filter((a) => a.pose > 0)) ?? first(s, all), p = antAt(s, who); t.rang = s.time; s.feast.fx.push({ kind: 'flash', x: p.x, y: p.y, t: 0, of: 0.35 }); snap(s, who);
    for (const a of within(s, p, 62)) { a.stun = Math.max(a.stun ?? 0, 0.9 + t.level * 0.15); a.seen = SEEN; feed(s, a, st.dmg); }
  },
};
/** A photo! It only counts if they're posing. */
function snap(s, a) {
  const F = s.feast; if (!(a.pose > 0)) return false; a.pose = 0; a.shy = POSE_EVERY; F.photos += 1; const p = antAt(s, a); F.album.push({ kind: a.kind, id: a.id, at: s.time }); if (F.album.length > 8) F.album.shift(); tell(s, 'photo', p, { n: F.photos, of: s.level.photos, kind: a.kind }); return true;
}
export const highTide = (s) => Boolean(s.feast.flats) && s.phase === 'wave' && s.feast.tide % (TIDE * 2) > TIDE;
export const wetAt = (s, c, r) => { const f = s.feast.flats; return Boolean(f) && c >= f[0] && r >= f[1] && c <= f[2] && r <= f[3]; };
const patchAt = (s, t) => s.feast.patches?.find((q) => q.c === t.c && q.r === t.r)?.how;
/** How fast a tower works, and how hard. */
export function verve(s, t) {
  let quick = 1, hard = t.sweet > 0 ? SWEET : 1; const how = patchAt(s, t); if (how === 'big') hard *= 1.5; if (how === 'small') quick *= 1.4;
  if (t.kind !== 'drum10' && s.towers.some((d) => d.kind === 'drum10' && gap(s, d, t) <= reach(s, d))) quick *= 1.35;
  if (s.feast.slime.some((q) => far(q, t) < 62)) quick *= 1.25;
  return { quick, hard };
}
export const resting = (s, t) => t.honked > 0 || (highTide(s) && t.kind !== 'buoy10' && wetAt(s, t.c, t.r));
function servers(s, h) {
  for (const t of [...s.towers]) {
    if (t.sweet > 0) t.sweet = Math.max(0, t.sweet - h); if (t.honked > 0) t.honked = Math.max(0, t.honked - h);
    if (!FEAST_HELPERS.has(t.kind) || resting(s, t)) continue; const st = towerStats(t.kind, t.level), v = verve(s, t);
    if (t.kind === 'lamp10') { const a = first(s, within(s, t, reach(s, t))); t.on = a?.id ?? null; if (a) { const p = antAt(s, a); t.aim = Math.atan2(p.y - t.y, p.x - t.x); for (const b of within(s, p, 40)) { b.lit = 0.5; b.seen = SEEN; } feed(s, a, st.dmg * v.hard * v.quick * h); } continue; }
    if (t.kind === 'pickle') { t.cool = Math.max(0, t.cool - h); if (t.cool > 0) continue; for (const a of s.ants) { if ((a.fond ??= []).includes(t.id) || gap(s, antAt(s, a), t) > reach(s, t)) continue; a.fond.push(t.id); const king = a.kind === 'platypus'; a.stun = Math.max(a.stun ?? 0, (king ? FOND : LOOK) + t.level * (king ? 0.9 : 0.25)); a.gaze = { x: t.x, y: t.y, t: a.stun }; if (king) { t.cool = st.every; tell(s, 'admire', antAt(s, a)); } } continue; }
    if (!st.every || t.kind === 'oven') continue; t.cool -= h * v.quick; if (t.cool > 0) continue;
    if (t.kind === 'drum10') { t.rang = s.time; for (const a of within(s, t, reach(s, t))) feed(s, a, st.dmg * v.hard); t.cool = st.every; continue; }
    const all = within(s, t, reach(s, t)), boss = t.kind === 'camera' && royal(s); if (boss && gap(s, antAt(s, boss), t) <= reach(s, t) && !(boss.flashed > 0)) { boss.flashed = 5; boss.stun = Math.max(boss.stun ?? 0, 1.6); t.rang = s.time; const p = antAt(s, boss); s.feast.fx.push({ kind: 'flash', x: p.x, y: p.y, t: 0, of: 0.35 }); t.cool = st.every; tell(s, 'strike', p); continue; }
    if (!all.length) continue; TRICKS[t.kind](s, t, { ...st, dmg: st.dmg * v.hard }, all); t.cool = st.every;
  }
}

// ---- The cousins -------------------------------------------------------------------------------------------------------
export const feastStop = (s, a) => a.stun > 0 || a.pose > 0 || (s.feast.bridge?.up > 0 && a.route === 0 && a.dir > 0 && a.d < s.feast.bridge.d && a.d > s.feast.bridge.d - 34) || (s.feast.bridge?.up > 0 && a.dir < 0 && a.d > s.feast.bridge.d && a.d < s.feast.bridge.d + 34);
export function feastPace(s, a) {
  const F = s.feast; let k = a.stuck > 0 ? 0.5 : 1; if (F.cloud > 0) k *= 0.5;
  if (a.kind === 'tardi10' && !a.barrel) k *= 1.45;
  if (a.kind === 'bear10') k *= a.age % 4.2 > 3.3 ? -0.8 : 1.12; // (moonwalking: a bit forwards, a bit back)
  if (a.kind !== 'snail10' && F.slime.length) { const p = antAt(s, a); if (F.slime.some((q) => far(q, p) < 30)) k *= 1.4; }
  if (highTide(s)) { const p = antAt(s, a); if (wetAt(s, Math.floor(p.x / TILE), Math.floor(p.y / TILE))) k *= PADDLE; }
  return a.kind === 'platypus' ? Math.max(0.5, k) : k;
}
function cousins(s, h) {
  const F = s.feast;
  for (const a of [...s.ants]) {
    for (const k of ['stun', 'stuck', 'pose', 'lit', 'seen', 'shoved', 'flashed', 'shy']) if (a[k] > 0) a[k] = Math.max(0, a[k] - h); if (a.boing) { a.boing.t -= h; if (a.boing.t <= 0) a.boing = null; } if (a.gaze && (a.gaze.t -= h) <= 0) a.gaze = null;
    if (a.barrel == null) a.barrel = a.kind === 'tardi10' ? 4 : 0;
    if (F.doodle?.on > 0 && a.route === 0 && a.dir > 0 && a.d < F.fork) { a.route = 1; }
    if (a.stun > 0) continue;
    if (a.kind === 'kraken10') { a.fold = (a.fold ?? 2.4) - h; if (a.fold <= 0) { a.fold = 4.6; const p = antAt(s, a), L = routeLength(s, a), to = Math.max(0, Math.min(L - 40, a.d + a.dir * 96)); if ((to - a.d) * a.dir > 20 && !(F.bridge?.up > 0)) { a.d = to; const q = antAt(s, a); a.boing = { dx: p.x - q.x, dy: p.y - q.y, t: 0.4 }; tell(s, 'crease', p, { tx: q.x, ty: q.y }); } } }
    if (a.kind === 'snail10') { const p = antAt(s, a); if (!F.slime.some((q) => far(q, p) < 22)) F.slime.push({ x: p.x, y: p.y, t: 7 }); }
    if (a.kind === 'bee10') { a.honk = (a.honk ?? 2.5) - h; if (a.honk <= 0 && !a.woken) { const p = antAt(s, a), t = s.towers.filter((q) => gap(s, q, p) < 92 && !(q.honked > 0)).sort((q, w) => far(q, p) - far(w, p))[0]; a.honk = 5; if (t) { t.honked = 1.5; tell(s, 'honk', p, { tx: t.x, ty: t.y }); } } }
    if (s.level.photos && a.kind !== 'platypus') { a.shy ??= 1.5 + (a.id * 0.37 % 1) * 3; if (!(a.shy > 0) && !(a.pose > 0) && a.d > 60) { a.pose = POSE; a.shy = POSE_EVERY + POSE; } }
  }
  for (const q of F.slime) q.t -= h; F.slime = F.slime.filter((q) => q.t > 0);
}
/** He's got to the cake: he helps himself to two, thank you very much, and strolls off. Then he comes back. (True: all seen to.) */
export function feastThere(s, a) {
  if (a.kind !== 'platypus') return false; if (a.dir < 0) { a.dir = 1; a.fond = []; return true; }
  const n = Math.min(2, s.candies), p = antAt(s, a); s.candies -= n; s.stolen += n; a.dir = -1; tell(s, 'nibble', p, { n, left: s.candies }); return true;
}
/** Dinner! He tips his goggles, very politely, and off he goes. */
function bell(s) {
  const a = royal(s); if (!a || s.queue.length || s.ants.length > 1 || s.waveT < (s.level.bell ?? 0)) return;
  const p = antAt(s, a); s.ants = []; s.feast.guests.push({ kind: 'platypus', id: a.id, x: p.x, y: p.y, t: 0 }); tell(s, 'dinner', p);
}

// ---- Your own team ---------------------------------------------------------------------------------------------------------
/** Off you go! Fetch a sandwich. */
export function sendRunner(s) {
  const F = s.feast; if (!F.lane || s.phase !== 'wave') return 'wait'; if (F.runs.length >= RUNNERS) return 'full'; if (s.sugar < RUN_COST) return 'poor';
  s.sugar -= RUN_COST; F.runs.push({ d: 0, dir: 1, carry: 0, id: (F.ran = (F.ran ?? 0) + 1) }); tell(s, 'runner', F.team); return 'go';
}
export const alongLane = (s, d) => { const rt = s.feast.lane; let i = 0; while (i < rt.seg.length - 1 && rt.seg[i + 1] <= d) i += 1; const a = rt.points[i], b = rt.points[Math.min(i + 1, rt.points.length - 1)], w = Math.hypot(b.x - a.x, b.y - a.y) || 1, k = Math.min(1, (d - rt.seg[i]) / w); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: Math.sign(b.x - a.x) }; };
function runners(s, h) {
  const F = s.feast; if (!F.lane) return;
  for (const q of [...F.runs]) {
    const p = alongLane(s, q.d), quick = F.slime.some((o) => far(o, p) < 40) ? 1.4 : 1; q.d += q.dir * RUN_SPEED * quick * (q.carry ? 0.8 : 1) * h;
    if (q.dir > 0 && q.d >= F.lane.length) { q.d = F.lane.length; q.dir = -1; if (s.candies > 0) { q.carry = 1; s.candies -= 1; tell(s, 'grab10', p, { left: s.candies }); } }
    else if (q.dir < 0 && q.d <= 0) { F.runs = F.runs.filter((o) => o !== q); if (q.carry) { F.home += 1; s.sugar += 5; tell(s, 'home10', F.team, { n: F.home, sugar: 5 }); } }
  }
}
/** The captain's special move: a different one for every team. */
export function captain(s) {
  const F = s.feast, C = F.captain; if (!C) return false; if (C.rest > 0 || s.phase !== 'wave') return 'resting'; const who = teamOf(s) ?? s.level.cheer ?? 'bees'; C.rest = CAPTAIN_REST; C.at = s.time;
  const all = s.ants.filter((a) => a.kind !== 'platypus');
  if (who === 'bees') F.cloud = 4.5;
  else if (who === 'ants') for (const a of all.sort((x, y) => ahead(s, x) - ahead(s, y)).slice(0, 6)) { const p = antAt(s, a); F.fx.push({ kind: 'charge', x: s.basket.x, y: s.basket.y, tx: p.x, ty: p.y, t: 0, of: 0.6 }); a.stun = 0.8; feed(s, a, 9 * s.level.tough); }
  else if (who === 'whales') { for (const a of all) { a.shoved = 0; back(s, a, 84); } F.fx.push({ kind: 'whoosh', x: C.x, y: C.y, t: 0, of: 0.9 }); }
  else if (who === 'tardis') for (const a of [...all].sort((x, y) => y.hp - x.hp).slice(0, 5)) { const p = antAt(s, a); F.fx.push({ kind: 'sieve', x: C.x, y: C.y, tx: p.x, ty: p.y, t: 0, of: 0.4 }); a.shrunk = true; feed(s, a, a.hp * 0.5); }
  else for (const a of all) { const hue = PAINTS.find((k) => !a.paint?.includes(k)); if (hue) a.paint = [...(a.paint ?? []), hue]; feed(s, a, 4 * s.level.tough); }
  tell(s, 'captain', C, { who }); return 'go';
}
/** Something to tap. Says what happened, or false. */
export function tapFeast(s, x, y) {
  const F = s.feast, p = { x, y };
  if (F.captain && far(F.captain, p) < TILE * 0.8) return captain(s);
  if (F.team && far(F.team, p) < TILE * 1.1) return sendRunner(s);
  if (F.doodle && far(F.doodle, p) < TILE * 0.8) { if (F.doodle.on > 0 || F.doodle.rest > 0) return 'crayonRest'; F.doodle.on = DOODLE; tell(s, 'doodle', F.doodle); return 'doodle'; }
  if (F.bridge && far(F.bridge, p) < TILE) { if (F.bridge.up > 0 || F.bridge.rest > 0) return 'bridgeRest'; F.bridge.up = LIFT; tell(s, 'lift10', F.bridge); return 'lift'; }
  if (s.level.photos) { const a = s.ants.filter((q) => q.pose > 0).sort((q, w) => far(antAt(s, q), p) - far(antAt(s, w), p))[0]; if (a && far(antAt(s, a), p) < 40) { F.fx.push({ kind: 'flash', ...antAt(s, a), t: 0, of: 0.35 }); snap(s, a); return 'photo'; } }
  return false;
}

// ---- The clock ---------------------------------------------------------------------------------------------------------------
function drift(s, h) {
  const F = s.feast; F.t += h; if (F.seats) for (const t of s.towers) if (t.c >= PAD) Object.assign(t, seatAt(s, t.c - PAD));
  for (const q of F.fx) q.t += h; F.fx = F.fx.filter((q) => q.t < q.of); for (const q of F.guests) q.t += h; F.guests = F.guests.filter((q) => q.t < 9);
}
export function feastRest(s, h) { drift(s, h); }
export function feastTime(s, h) {
  const F = s.feast; drift(s, h); F.tide += h; F.cloud = Math.max(0, F.cloud - h); if (F.captain) F.captain.rest = Math.max(0, F.captain.rest - h);
  if (F.flats) { const now = highTide(s); if (now !== F.high) { F.high = now; tell(s, 'tide10', mid(s), { up: now }); } }
  for (const [q, rest] of [[F.doodle, DOODLE_REST], [F.bridge, LIFT_REST]]) if (q) { const k = q === F.bridge ? 'up' : 'on'; if (q[k] > 0) { q[k] = Math.max(0, q[k] - h); if (!q[k]) q.rest = rest; } else q.rest = Math.max(0, q.rest - h); }
  musical(s, h); cousins(s, h); servers(s, h); runners(s, h); bell(s);
}
export function newCourse(s) { const F = s.feast; F.hop = s.level.hops ?? 0; F.whistleT = 0; F.tide = 0; F.high = false; if (F.captain) F.captain.rest = 0; if (s.level.relay && s.wave % 2 === 1) tell(s, 'team', mid(s), { who: teamOf(s) }); }
/** A wave's over: your team's sandwiches go back on the pile, and everybody has a rest. */
export function clearCourse(s) {
  const F = s.feast; for (const q of F.runs) if (q.carry) F.home += 1; F.runs = []; if (F.home) { s.candies += F.home; tell(s, 'shared', F.team, { n: F.home, left: s.candies }); F.home = 0; }
  F.slime = []; F.cloud = 0; for (const t of s.towers) { t.honked = 0; t.sweet = 0; } for (const q of [F.doodle, F.bridge]) if (q) Object.assign(q, { on: 0, up: 0, rest: 0 });
}
/** Not enough photos yet? Then somebody else turns up. */
export function oneMore(s) {
  if (!s.level.photos || s.feast.photos >= s.level.photos || s.waves > 11) return false; s.level = { ...s.level, waves: [...s.level.waves, s.level.waves.at(-1)] }; s.waves += 1; tell(s, 'oneMore', mid(s), { left: s.level.photos - s.feast.photos }); return true;
}

/** After the last wave of a party that goes on (encore): one more round, with a guest list of its own. Each lot's a bit bigger and tougher. */
export const PARTY = [
  ['The Big Bear Hug', [['bear10', 22, 0.35]]],
  ['Pyjama Parade', [['bee10', 14, 0.3], ['sheep10', 14, 0.3]]],
  ['Snail Stampede', [['snail10', 14, 0.6]]],
  ['Kraken Conga', [['kraken10', 18, 0.5]]],
  ['Tardi Party', [['tardi10', 26, 0.3]]],
  ['TWO Platypuses', [['platypus', 2, 5], ['bear10', 12, 0.5]]],
  ['EVERYBODY', [['bear10', 8, 0.4], ['tardi10', 8, 0.4], ['bee10', 8, 0.4], ['snail10', 5, 0.7], ['kraken10', 8, 0.5], ['sheep10', 8, 0.4], ['platypus', 1, 1]]],
];
export function moreParty(s) {
  const n = s.wave - s.encore.after, [name, guests] = PARTY[n % PARTY.length], more = 1 + n * 0.1;
  const wave = guests.map(([kind, count, gap]) => [kind, kind === 'platypus' ? count : Math.round(count * more), gap]);
  s.level = { ...s.level, tough: s.encore.tough * (1.15 + n * 0.18), waves: [...s.level.waves, wave] }; s.waves = s.level.waves.length;
  s.encore.name = name; tell(s, 'encore', mid(s), { n: n + 1, name });
}

// ---- A robot that builds (for the tests) -------------------------------------------------------------------------------------------
export function feastBuild(s, build, upgrade) {
  const L = s.level, lane = s.path.cells.map(([c, r]) => spot(s, c, r)), plan = L.relay ? L.relay[turnOf(s)].plan : L.plan; s.botN ??= 0;
  const spots = s.feast.seats ? s.feast.seats.map((_, i) => [PAD + i, 0]) : []; if (!L.cake) for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) spots.push([c, r]);
  for (let go = 0; go < 60 && s.towers.length < (L.crowd ?? 14); go++) {
    const kind = plan[s.botN % plan.length]; if (L.trays) s.feast.tray = L.trays[0].includes(kind) ? 0 : 1; if (s.sugar < TOWERS[kind].cost) break;
    const range = towerStats(kind, 1).range; let best = null, most = 0.4;
    for (const [c, r] of spots) {
      if (!canBuildHere(s, c, r, kind)) continue; const p = c >= PAD ? seatAt(s, c - PAD) : spot(s, c, r); let n = c >= PAD ? 6 - (s.feast.seats[c - PAD].tier ?? 1) * 0.5 : 0; for (const q of lane) if (far(q, p) <= range) n += 1; if (L.flats && kind !== 'buoy10' && wetAt(s, c, r)) n *= 0.55;
      for (const t of s.towers) { const d = far(t, p); if (t.kind === kind && d < 120) n *= 0.7; if ((kind === 'drum10' || kind === 'oven') && t.kind !== kind && d <= range) n *= 1.25; if (t.kind === 'drum10' && d <= towerStats('drum10', 1).range) n *= 1.4; }
      if (n > most) { most = n; best = [c, r]; }
    }
    if (!best || !build(s, kind, ...best)) { s.botN += 1; continue; } s.botN += 1;
  }
  for (let go = 0; go < 20; go++) { const t = s.towers.filter((q) => q.level < 3).sort((a, b) => a.level - b.level || (a.kind === 'pickle') - (b.kind === 'pickle') || a.id - b.id)[0]; if (!t || (s.towers.length < 6 && s.wave < 3) || !upgrade(s, t)) break; }
}
