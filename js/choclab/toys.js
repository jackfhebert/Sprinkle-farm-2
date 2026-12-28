// Choc Drop: the toys in levels 16 to 30 (pure, no DOM). round.js calls in here.
//
//   seesaws { x, y, len, start }: a wafer on a peg. Chocolate landing on one end tips it (as far as TIP either way).
//   wheels { x, y, r, n }: n paddles on a peg. The chocolate turns it round.
//   gates { x0, y0, x1, y1, cup: { x, y, w, h }, need }: a door that slides away once `need` drops are in its little cup.
//   moulds with ride: { far, period, at }: a cup on a train, that far to and fro (starting `at` seconds in).
//   jellies [x0, y0, x1, y1]: BOING. Nothing can sit still on one.
//   biscuits { x0, y0, x1, y1, hp }: holds that much chocolate (drops x seconds), and then it crumbles.
//   showers { x0, y0, x1, y1, c }: whatever goes through comes out that colour.
//   flips { x, y, len, a: [one way, the other] }: a flipper: tap while it pours to swap it over.
//   fizz: a fan that blows up (fans with up: true).
//   moulds with want: only that many count, so everybody gets some.
//   mix: milk and white chocolate that touch turn into swirl.
//   moons { x, y, r, pull }: a little moon with a pull of its own.
//   frosts { x0, y0, x1, y1, max }: the first `max` drops to touch something in here freeze solid.
//   tilts: hold left or right while it pours, and the whole table leans.
import { DT, DROP_R, GRAVITY } from './round.js';
import { afloat, fizzPull, fizzStep, fizzWalls, pop, setUpFizz } from './fizz.js';
import { setUpSnap, snapStep, snapTouch, snapWalls, snip } from './snap.js';
import { drip, kitPull, panShift, setUpTricks, trickStep, trickWalls } from './tricks.js';

export const TIP = 0.42, JELLY = 0.9, HOP = 640, LEAN = 0.62, FLIP_SECS = 0.14;
const TAU = Math.PI * 2;
/** Everything that can turn: seesaws first, then wheels. */
const turners = (L) => [...(L.seesaws ?? []), ...(L.wheels ?? [])];

/** Before a pour: every toy back how it began. */
export function setUp(s) {
  const L = s.level;
  s.turn = turners(L).map((q) => ({ a: q.r ? 0 : q.start ?? TIP, om: 0 }));
  s.open = (L.gates ?? []).map(() => 0);
  s.hp = (L.biscuits ?? []).map((b) => b.hp);
  s.iced = (L.frosts ?? []).map(() => 0);
  s.way = 0; s.wayT = 1; s.tip = 0; s.lean = 0; s.cue = 0;
  setUpTricks(s); setUpFizz(s); setUpSnap(s);
}

// ---- Playing while it pours --------------------------------------------------------------------------------------------
/** Swap the flippers over. */
export function flip(s) {
  if (s.phase !== 'pour' || !(s.level.flips || s.level.belts?.some((b) => b.flip)) || s.wayT < 1) return false;
  s.way = 1 - s.way; s.wayT = 0; s.events.push({ type: 'flip' });
  return true;
}
/** Lean the table: -1 (left), 0 or 1 (right). */
export function tipTo(s, dir) { if (s.level.tilts) s.tip = Math.sign(dir); }
/** "Show me" plays along by itself, till you join in. */
export function takeOver(s) { s.auto = null; }
function playAlong(s) {
  for (; s.auto && s.cue < s.auto.length && s.t >= s.auto[s.cue][0]; s.cue++) { const [, what, dir] = s.auto[s.cue]; if (what === 'flip') flip(s); else if (what === 'pop') pop(s); else if (what === 'snip') snip(s, null, null, dir ?? 0); else tipTo(s, dir); }
}

// ---- Where things are now ----------------------------------------------------------------------------------------------
/** The moulds, wherever the train's got to. */
export function mouldsNow(s, t = s.t) { return s.level.moulds.map((m, i) => (m.float ? afloat(s, m, i, t) : m.ride ? { ...m, x: m.x + rideAt(m, t) } : m.pan ? { ...m, y: m.y + panShift(s, m) } : m)); }
export const rideAt = (m, t) => m.ride.far * (0.5 - 0.5 * Math.cos((t + (m.ride.at ?? 0)) * TAU / m.ride.period));
export const flipAngle = (s, f) => { const k = Math.min(1, s.wayT ?? 1), [a, b] = s.way ? f.a : [f.a[1], f.a[0]]; return a + (b - a) * k; };
const bar = (x, y, len, a, more) => { const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2; return { x0: x - dx, y0: y - dy, x1: x + dx, y1: y + dy, w: 14, ...more }; };
/** A gate slides back into its first end as it opens. */
export const gateNow = (g, open) => ({ x0: g.x0, y0: g.y0, x1: g.x1 + (g.x0 - g.x1) * open, y1: g.y1 + (g.y0 - g.y1) * open });
export const cupWalls = ({ x, y, w, h }) => [[x, y, x, y + h], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h]];
export const jellyWall = (x0, y0, x1, y1) => ({ x0, y0, x1, y1, w: 26, bounce: JELLY, hop: HOP });
/** All the toys' solid bits. */
export function toyWalls(s) {
  const L = s.level, out = [], turn = s.turn ?? turners(L).map((q) => ({ a: q.r ? 0 : q.start ?? TIP, om: 0 })), n = L.seesaws?.length ?? 0;
  (L.seesaws ?? []).forEach((q, i) => out.push(bar(q.x, q.y, q.len, turn[i].a, { rotor: turn[i], q })));
  (L.wheels ?? []).forEach((q, i) => { const st = turn[n + i]; for (let k = 0; k < q.n; k++) { const a = st.a + k * TAU / q.n; out.push({ x0: q.x, y0: q.y, x1: q.x + Math.cos(a) * q.r, y1: q.y + Math.sin(a) * q.r, w: 12, rotor: st, q }); } });
  (L.gates ?? []).forEach((g, i) => { const k = s.open?.[i] ?? 0; if (k < 1) out.push({ ...gateNow(g, k), w: 16 }); for (const [x0, y0, x1, y1] of cupWalls(g.cup)) out.push({ x0, y0, x1, y1, w: 10 }); });
  for (const [x0, y0, x1, y1] of L.jellies ?? []) out.push(jellyWall(x0, y0, x1, y1));
  (L.biscuits ?? []).forEach((b, i) => { if ((s.hp?.[i] ?? 1) > 0) out.push({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, w: 14, biscuit: i }); });
  for (const f of L.flips ?? []) out.push(bar(f.x, f.y, f.len, flipAngle(s, f)));
  for (const m of L.moons ?? []) out.push({ x0: m.x, y0: m.y, x1: m.x, y1: m.y, w: m.r * 2 });
  out.push(...trickWalls(s), ...fizzWalls(s), ...snapWalls(s));
  return out;
}

// ---- Each step ---------------------------------------------------------------------------------------------------------
/** Before the chocolate moves. */
export function toyStep(s) {
  const L = s.level, ds = s.drops;
  playAlong(s);
  trickStep(s); fizzStep(s, mouldsNow); snapStep(s);
  s.wayT = Math.min(1, s.wayT + DT / FLIP_SECS);
  s.lean += Math.max(-DT * 3, Math.min(DT * 3, s.tip - s.lean));
  s.turn.forEach((st, i) => {
    const q = turners(L)[i]; st.om *= 1 - (q.r ? 0.5 : 1.6) * DT; st.a += st.om * DT;
    if (!q.r && Math.abs(st.a) > TIP) { st.a = Math.sign(st.a) * TIP; if (st.om * st.a > 0) st.om = 0; }
  });
  (L.gates ?? []).forEach((g, i) => {
    if (s.open[i] > 0) { s.open[i] = Math.min(1, s.open[i] + DT / 0.5); return; }
    if (ds.filter((d) => inCup(g.cup, d)).length >= g.need) { s.open[i] = 1e-6; s.events.push({ type: 'gate', x: g.x0, y: g.y0 }); }
  });
  for (const m of L.moulds) if (m.ride) { // (whatever's in the cup goes along with it)
    const was = m.x + rideAt(m, s.t - DT), now = m.x + rideAt(m, s.t), dx = now - was;
    for (const d of ds) if (d.x > was && d.x < was + m.w && d.y > m.y && d.y < m.y + m.h) d.x += dx;
  }
}
export const inCup = (c, d) => d.x > c.x && d.x < c.x + c.w && d.y > c.y - DROP_R && d.y < c.y + c.h;
/** A moon's pull on a drop, and the lean of the table (both added to its speed). */
export function pullOn(s, d) {
  const L = s.level;
  fizzPull(s, d);
  if (L.kit) kitPull(s, d);
  if (L.tilts) d.vx += GRAVITY * Math.sin(s.lean * LEAN) * DT;
  for (const m of L.moons ?? []) {
    const dx = m.x - d.x, dy = m.y - d.y, n = Math.hypot(dx, dy) || 1, k = m.pull * Math.min(1, (m.r * 2 / n) ** 2) * DT;
    d.vx += dx / n * k; d.vy += dy / n * k;
  }
  for (const q of L.showers ?? []) if (d.c !== q.c && d.x > q.x0 && d.x < q.x1 && d.y > q.y0 && d.y < q.y1) d.c = q.c;
}
/** Chocolate's landed on something that turns: push it round. nx, ny: which way the wall pushed back; hard: how fast it hit. */
export function push(w, px, py, nx, ny, hard) {
  const { q, rotor } = w, long = q.r ?? q.len / 2, rx = px - q.x, ry = py - q.y;
  rotor.om += (rx * -ny - ry * -nx) * hard / (long * long * (q.heavy ?? 26));
  const top = q.r ? 7 : 3; rotor.om = Math.max(-top, Math.min(top, rotor.om));
}
/** After everything's bumped into everything: crumbling and freezing. touching: [drop, wall] pairs. */
export function afterBumps(s, touching) {
  const L = s.level;
  if (L.sleepers) drip(s, touching);
  snapTouch(s, touching);
  if (L.biscuits) for (const [d, w] of touching) if (w.biscuit != null && s.hp[w.biscuit] > 0 && (s.hp[w.biscuit] -= DT) <= 0) { const b = L.biscuits[w.biscuit]; s.events.push({ type: 'crumble', i: w.biscuit, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }); }
  (L.frosts ?? []).forEach((f, i) => {
    if (s.iced[i] >= f.max) return; const near = DROP_R * 2 + 0.6, ice = s.drops.filter((d) => d.ice), hit = new Set(touching.map(([d]) => d));
    for (const d of s.drops) {
      if (d.ice || d.x < f.x0 || d.x > f.x1 || d.y < f.y0 || d.y > f.y1 || s.iced[i] >= f.max) continue;
      if (hit.has(d) || ice.some((o) => (o.x - d.x) ** 2 + (o.y - d.y) ** 2 < near * near)) { d.ice = true; d.vx = d.vy = 0; s.iced[i]++; ice.push(d); s.events.push({ type: 'freeze', x: d.x, y: d.y }); }
    }
  });
}
/** Milk and white that touch turn into swirl, and swirl's catching. */
export function stir(a, b) { if (a.c !== b.c) a.c = b.c = 'swirl'; }
/** Which colour drop number i is, and how many should be out by now, for a spout that takes turns: batches [c, n, when]. */
export const batchOf = (sp, i) => { for (const [c, n] of sp.batches) { if (i < n) return c; i -= n; } return sp.c; };
/** The colour that's about to come out (so there's time to flip). */
export const nextOut = (sp, t) => sp.batches.findLast(([, , when]) => when <= t + 0.7)[0];
export const pouredBy = (sp, t, rate) => sp.batches.reduce((sum, [, n, when]) => sum + Math.max(0, Math.min(n, Math.floor((t - when) * rate))), 0);
