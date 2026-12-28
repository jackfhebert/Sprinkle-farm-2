// Choc Drop: the toys that arrive in levels 31 to 40 (pure, no DOM). toys.js calls in here.
//
//   kit: { jelly: 1, fan: 1, ... }: toys you place yourself. They're kept with the planks ({ x, y, a, kind }).
//   sleepers { x, y, r, to: { x, y }, need }: a napping moflin. Drip on them (need: drops x seconds) and they roll over.
//   scales { x, y, travel, give }: moulds with pan: -1 or 1 hang from one rope; the heavier sinks, the other rises.
//   lifts { cup, gate: { x, y0, y1 }, need, drop }: a cup on a rope: its weight pulls the gate up, bit by bit.
//   spoons { x, y, need, vx, vy, w }: fills up, and then: TWANG!
import { DT, GRAVITY } from './round.js';

/** What you can place: how long it is (px). */
export const KIT = {
  plank: { name: 'Plank', icon: '🧇', len: 320 },
  jelly: { name: 'Jelly', icon: '🟢', len: 240 },
  fan: { name: 'Fan', icon: '🌀', len: 110 },
  magnet: { name: 'Magnet', icon: '🧲', len: 84 },
  ice: { name: 'Ice', icon: '🧊', len: 84 },
};
export const kindOf = (p) => p.kind ?? 'plank';
export const kitOf = (L) => L.kit ?? { plank: L.planks ?? 0 };
/** How many more of these you may put down. */
export const kitLeft = (s, kind) => Math.min((kitOf(s.level)[kind] ?? 0) - s.planks.filter((p) => kindOf(p) === kind).length, s.level.planks - s.planks.length);

export const BREEZE = { long: 340, wide: 140, push: 3000 }, MAGNET = { far: 300, near: 110, r: 26, pull: 1.25 };
export const ROLL_SECS = 0.9, SPOON = { w: 150, h: 64, away: 0.18, wait: 0.45 };

export function setUpTricks(s) {
  const L = s.level;
  s.naps = (L.sleepers ?? []).map(() => ({ drips: 0, roll: 0 }));
  s.sway = (L.scales ?? []).map(() => 0);
  s.lifted = (L.lifts ?? []).map(() => 0);
  s.spoon = (L.spoons ?? []).map(() => ({ away: 0, n: 0, still: 0, shots: 0 }));
}

// ---- Where things are now ----------------------------------------------------------------------------------------------
const ease = (k) => k * k * (3 - 2 * k);
export function sleeperNow(q, nap) { const k = ease(nap?.roll ?? 0); return { x: q.x + (q.to.x - q.x) * k, y: q.y + (q.to.y - q.y) * k, turn: k }; }
export const panShift = (s, m) => (m.pan ? (s.sway?.[m.scale ?? 0] ?? 0) * m.pan * s.level.scales[m.scale ?? 0].travel : 0);
export const liftCup = (q, k) => ({ ...q.cup, y: q.cup.y + q.drop * k });
/** The rope's slack to begin with: a few stray drops won't budge the gate. */
export const liftGate = (q, k) => { const up = (q.gate.y1 - q.gate.y0) * Math.max(0, (k - 0.5) * 2); return { x0: q.gate.x, y0: q.gate.y0 - up, x1: q.gate.x, y1: q.gate.y1 - up }; };
export const bowlOf = (q) => ({ x: q.x - (q.w ?? SPOON.w) / 2, y: q.y - SPOON.h, w: q.w ?? SPOON.w, h: SPOON.h });
const sides = ({ x, y, w, h }) => [[x, y, x, y + h], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h]];
export function trickWalls(s) {
  const L = s.level, out = [], thin = (c) => { for (const [x0, y0, x1, y1] of sides(c)) out.push({ x0, y0, x1, y1, w: 10 }); };
  (L.sleepers ?? []).forEach((q, i) => { const p = sleeperNow(q, s.naps?.[i]); out.push({ x0: p.x, y0: p.y, x1: p.x, y1: p.y, w: q.r * 2, sleeper: i }); });
  (L.lifts ?? []).forEach((q, i) => { const k = s.lifted?.[i] ?? 0; out.push({ ...liftGate(q, k), w: 16 }); thin(liftCup(q, k)); });
  (L.spoons ?? []).forEach((q, i) => { if (!(s.spoon?.[i].away > 0)) thin(bowlOf(q)); });
  return out;
}

// ---- Each step ---------------------------------------------------------------------------------------------------------
const within = (c, d) => d.x > c.x && d.x < c.x + c.w && d.y > c.y - 6 && d.y < c.y + c.h;
const toward = (v, to, by) => v + Math.max(-by, Math.min(by, to - v));
export function trickStep(s) {
  const L = s.level, ds = s.drops;
  s.naps.forEach((nap) => { if (nap.roll > 0) nap.roll = Math.min(1, nap.roll + DT / ROLL_SECS); });
  (L.scales ?? []).forEach((q, i) => {
    const pans = L.moulds.filter((m) => m.pan && (m.scale ?? 0) === i), was = s.sway[i];
    const inPan = (m) => { const c = { ...m, y: m.y + was * m.pan * q.travel }; return ds.filter((d) => within(c, d)); };
    const held = pans.map(inPan), load = pans.reduce((n, m, k) => n + m.pan * held[k].length, 0);
    s.sway[i] = toward(was, Math.max(-1, Math.min(1, load / q.give)), DT * 1.2);
    pans.forEach((m, k) => { for (const d of held[k]) d.y += (s.sway[i] - was) * m.pan * q.travel; });
  });
  (L.lifts ?? []).forEach((q, i) => {
    const was = s.lifted[i], held = ds.filter((d) => within(liftCup(q, was), d));
    s.lifted[i] = toward(was, Math.min(1, held.length / q.need), DT * 1.4);
    for (const d of held) d.y += (s.lifted[i] - was) * q.drop;
    if (was <= 0.5 && s.lifted[i] > 0.5) s.events.push({ type: 'lift', x: q.gate.x, y: q.gate.y0 });
  });
  (L.spoons ?? []).forEach((q, i) => {
    const st = s.spoon[i]; if (st.away > 0) { st.away -= DT; return; }
    const held = ds.filter((d) => within(bowlOf(q), d)); st.still = held.length > st.n ? 0 : st.still + DT; st.n = held.length;
    if (held.length < q.need && !(held.length && st.still > SPOON.wait)) return;
    for (const d of held) { d.vx = q.vx + (s.rand() - 0.5) * 24; d.vy = q.vy + (s.rand() - 0.5) * 24; d.air = 1; }
    Object.assign(st, { away: SPOON.away, n: 0, still: 0 }); st.shots += 1; s.events.push({ type: 'twang', x: q.x, y: q.y, i });
  });
}
/** Placed fans and magnets, on a drop. */
export function kitPull(s, d) {
  for (const p of s.planks) {
    if (p.kind === 'fan') {
      const c = Math.cos(p.a), n = Math.sin(p.a), along = (d.x - p.x) * c + (d.y - p.y) * n, off = Math.abs((d.y - p.y) * c - (d.x - p.x) * n);
      if (along > 0 && along < BREEZE.long && off < BREEZE.wide / 2) { d.vx += c * BREEZE.push * DT; d.vy += n * BREEZE.push * DT; }
    } else if (p.kind === 'magnet') {
      const dx = p.x - d.x, dy = p.y - d.y, n = Math.hypot(dx, dy) || 1; if (n > MAGNET.far) continue;
      const k = (s.level.gravity ?? GRAVITY) * MAGNET.pull * Math.min(1, (MAGNET.far - n) / (MAGNET.far - MAGNET.near)) * Math.min(1, 0.6 + 0.4 * n / MAGNET.near) * DT; // (gentle close up, so nothing sticks)
       d.vx += dx / n * k; d.vy += dy / n * k;
    }
  }
}
/** Drip, drip: has a sleeper been dripped on enough to roll over? */
export function drip(s, touching) {
  for (const [, w] of touching) {
    if (w.sleeper == null) continue; const nap = s.naps[w.sleeper], q = s.level.sleepers[w.sleeper];
    if (nap.roll === 0 && (nap.drips += DT) >= q.need) { nap.roll = 1e-6; s.events.push({ type: 'rollover', x: q.x, y: q.y }); }
  }
}
