// Sugar Ants, The Wax Tax: sneezy pollen, wax armour and the ant couriers
// (pure, no DOM). round.js calls in here; the levels are in arc1.js.
//
//   Pollen-Bomber Bee: shakes out clouds of sneezy dust as it flies. A tower in
//   a cloud works at half speed. The wind blows clouds sideways, and a Mint
//   Fan blows them away.
//   Wax-Armor Drone: too heavy to fly until its wax comes off. Wax soaks up
//   nearly everything, but fizz cracks it and a Sun-Lamp melts it.
//   Ant Couriers: they carry CANCEL stamps from their door to the mailbox. A
//   bee that bumps into one sends it back to the door to try again. Each
//   stamp posted cancels the few bees who are nearest to getting candy home.
import { TILE, antAt, gap, hurtAnt, isUnder, routeLength, towerStats } from './round.js';
import { allStamped, PUSH_FAST } from './tribunal.js';
import { takeWing } from './truce.js';

export const DUST_EVERY = 3.2, DUST_SECS = 13, DUST_WIDE = 62, DUST_SLOW = 0.5, DUST_MOST = 14;
export const WAX_SOFT = 0.2, WAX_FIZZ = 2; // how much a hit does to wax: any old hit, and fizz
export const COURIER_SPEED = 56, BUMP = 30, CANCELS = 3, POSTED_SUGAR = 6;

// ---- Sneezy dust -----------------------------------------------------------------------------------
/** Which way the wind's blowing (px/s): it turns round every so often. */
export const breeze = (s) => { const g = s.level.gusts; return g ? g.force * (Math.floor(s.waveT / g.every) % 2 ? -1 : 1) : 0; };
export function dusty(s, h) {
  s.dust ??= [];
  for (const a of s.ants) {
    if (a.kind !== 'bomber' || a.nap || a.held) continue;
    a.shake = (a.shake ?? DUST_EVERY * 0.4) + h;
    if (a.shake < DUST_EVERY || s.dust.length >= DUST_MOST) continue;
    a.shake = 0;
    const p = antAt(s, a);
    s.dust.push({ x: p.x, y: p.y, t: DUST_SECS, seed: a.id % 9 });
    s.events.push({ type: 'dust', x: p.x, y: p.y });
  }
  const v = breeze(s);
  // (turned on its side on a phone, "sideways" is still across the way the board runs)
  for (const d of s.dust) { d.t -= h; if (s.tall) d.x += v * h; else d.y += v * h; }
  s.dust = s.dust.filter((d) => d.t > 0 && d.x > -DUST_WIDE && d.y > -DUST_WIDE && d.x < s.W + DUST_WIDE && d.y < s.H + DUST_WIDE);
}
/** Is this tower sneezing? */
export const sneezing = (s, t) => t.kind !== 'fan' && Boolean(s.dust?.some((d) => Math.hypot(d.x - t.x, d.y - t.y) <= DUST_WIDE));
/** A fan blows away every cloud it can reach. How many that was. */
export function sweep(s, t, range) {
  const near = (s.dust ?? []).filter((d) => Math.hypot(d.x - t.x, d.y - t.y) <= range + DUST_WIDE * 0.6);
  if (near.length) { s.dust = s.dust.filter((d) => !near.includes(d)); s.events.push({ type: 'swept', x: t.x, y: t.y, n: near.length }); }
  return near.length;
}

// ---- Wax ---------------------------------------------------------------------------------------------
/** Something hits (or warms) the wax. */
export function chip(s, a, much) {
  a.wax = Math.max(0, a.wax - much);
  if (a.wax) return;
  const p = antAt(s, a);
  s.events.push({ type: 'waxOff', x: p.x, y: p.y });
  if (!(a.carry && s.level.dew)) takeWing(s, a);
}
/** A Sun-Lamp's beam: on whoever still has wax on and is closest to it. Without any, it rests. */
export function shine(s, t, h) {
  const st = towerStats('lamp', t.level);
  let to = null, near = Infinity;
  for (const a of s.ants) {
    if (!(a.wax > 0) || isUnder(s, a)) continue;
    const p = antAt(s, a), d = gap(s, t, p);
    if (d <= st.range && d < near) { near = d; to = { a, p }; }
  }
  t.beam = to ? { x: to.p.x, y: to.p.y } : null;
  if (!to) return;
  t.aim = Math.atan2(to.p.y - t.y, to.p.x - t.x);
  chip(s, to.a, st.warm * h * (sneezing(s, t) ? DUST_SLOW : 1));
}

// ---- Ant couriers --------------------------------------------------------------------------------------
/** The couriers for a new wave. */
export function postRound(s) {
  if (!s.mail) return;
  s.mail.out = Array.from({ length: Math.min(s.level.couriers, (s.level.stamps ?? Infinity) - s.mail.posted) }, (_, i) => ({ id: i, d: 0, dir: 1, wait: 2 + i * 6 }));
}
/** Where a courier is on its way to the mailbox. */
export function courierAt(s, c) {
  const { points, seg, length } = s.mail.route, d = Math.max(0, Math.min(length, c.d));
  let i = 1;
  while (i < seg.length - 1 && seg[i] < d) i++;
  const a = points[i - 1], b = points[i], k = (d - seg[i - 1]) / (seg[i] - seg[i - 1] || 1);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: Math.sign(b.x - a.x), dy: Math.sign(b.y - a.y) };
}
export function couriers(s, h) {
  if (!s.mail) return;
  // (the very last wave goes on till the last stamp is in)
  if (s.wave >= s.waves && !s.mail.out.length && !allStamped(s)) postRound(s);
  for (const c of [...s.mail.out]) {
    c.push = Math.max(0, (c.push ?? 0) - h); c.tired = Math.max(0, (c.tired ?? 0) - h);
    if (c.wait > 0) { c.wait -= h; continue; }
    c.d += c.dir * COURIER_SPEED * (c.dir < 0 ? 2.2 : c.push ? PUSH_FAST : 1) * h;
    const p = courierAt(s, c);
    if (c.dir < 0) { if (c.d <= 0) { c.d = 0; c.dir = 1; c.wait = 1.5; } continue; }
    if (c.d > TILE && !c.push && s.ants.some((a) => !a.nap && !isUnder(s, a) && gap(s, antAt(s, a), p) < BUMP)) {
      c.dir = -1;
      s.events.push({ type: 'bumpedMail', x: p.x, y: p.y });
      continue;
    }
    if (c.d < s.mail.route.length) continue;
    s.mail.out = s.mail.out.filter((o) => o !== c);
    s.mail.posted += 1;
    s.sugar += POSTED_SUGAR;
    s.events.push({ type: 'posted', x: p.x, y: p.y, sugar: POSTED_SUGAR, posted: s.mail.posted });
    const home = (a) => (a.dir > 0 ? a.d : 2 * routeLength(s, a) - a.d) / routeLength(s, a);
    for (const a of [...s.ants].filter((o) => o.kind !== 'judge').sort((q, r) => home(r) - home(q)).slice(0, CANCELS)) {
      const q = antAt(s, a);
      s.events.push({ type: 'cancelled', x: q.x, y: q.y });
      a.wax = 0; hurtAnt(s, a, 1e6);
    }
  }
}
export const onMailway = (s, c, r) => Boolean(s.mail?.keys.has(`${c},${r}`));
