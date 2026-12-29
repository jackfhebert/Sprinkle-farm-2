// Sugar Ants, The Midnight Tailors: the Night Shift critters, the swoopers who
// come after them, and getting parcels to the barn (pure, no DOM). round.js
// calls in here; the levels are in arc2.js.
//
//   Cheeky Fox: now and then it dashes. Lollipops already on their way miss, and
//   if there's another path close by, it hops over to that.
//   Masked Raccoon: pockets any sugar you haven't spent. Pop it to get it back.
//   Skunk Sprayer: leaves clouds of stink. Towers in one hold their noses and
//   stop. Fans blow it away, and a Fan-Vent blows it back at them.
//   Drama Opossum: one hit and it flops. Towers forget about it (all but the ones that
//   splash), and then: "Ta-da!" and off it sprints.
//   Fog-Owl Lookout: hoots, and every bat hurries. Snitch Crow: everybody
//   else goes faster while there's one about. Fog-Bat: small and quick.
//   Parcels: friendly critters walk to the barn. A swooper who catches one
//   takes its parcel (the same as a candy from the basket) and heads home;
//   pop it, and the parcel is saved.
import { ANTS, TILE, TOWERS, antAt, gap, hurtAnt, pointAt, routeLength, towerStats } from './round.js';
import { nearestOn } from './truce.js';

export const DASH_EVERY = 4.2, DASH_SECS = 0.4, DASH_FAST = 3, HOP_REACH = 175, SLIDE = 0.35;
export const PINCH_EVERY = 3.5, PINCH = 2, PINCH_MOST = 6;
export const STINK_EVERY = 4.4, STINK_SECS = 7, STINK_WIDE = 58;
export const FAINT_SECS = 4, TADA_SECS = 3, TADA_FAST = 1.9;
export const HOOT_EVERY = 6, HOOT_SECS = 2.4, HOOT_FAST = 1.5, SNITCH_FAST = 1.35;
export const FOG_SEES = 90, FOG_WIDE = 105, FOG_DRIFT = 13;
export const RUN_SPEED = 60, RUN_GAP = 3.5, SNATCH = 26, PAID = 5, STITCH_SPEED = 95;
export const DARK_SECS = 9, LADEN = 0.55, SWEEP = 0.85, BEAM = 0.32;
/** Towers that don't throw anything: this file does their work. */
export const HELPERS = new Set(['spot', 'vent', 'curtain', 'decoybox', 'button', 'yarn', 'popcorn', 'scarecrow', 'firefly', 'thread']);
export const YARN_FAR = 460, YARN_FAST = 210, YARN_WIDE = 24;    // a ball of wool: how far it rolls, how fast, how close it bonks
export const BOO = 100, BOO_REST = 7;                            // a fright sends them this far back; then they're brave for a bit
export const FLY_FAST = 150, FLY_LIGHT = 0.6;                    // a firefly; how long its glow stays on somebody
export const KNOT_SECS = 5, KNOT_SHARE = 0.6;                    // tied together this long; this much of a bonk goes to each of the others

// ---- Critters ------------------------------------------------------------------------------------------
const say = (s, type, a, more = {}) => { const p = antAt(s, a); s.events.push({ type, x: p.x, y: p.y, ...more }); };
/** Where a critter is: two abreast, and sliding across when it changes path. */
export function critterAt(s, a) {
  const p = pointAt(s, a.d, a.route ?? 0), side = a.id % 2 ? 7 : -7, k = a.slide ? a.slide.t / SLIDE : 0;
  return { ...p, x: p.x - p.dy * side + (a.slide?.dx ?? 0) * k, y: p.y + p.dx * side + (a.slide?.dy ?? 0) * k };
}
/** Is it standing still just now? */
export const stopped = (a) => a.busy > 0 || a.faint > 0;
/** How fast it's going. */
export function hustle(s, a) {
  let k = 1;
  if (a.dash > 0) k *= DASH_FAST;
  if (a.sprint > 0) k *= TADA_FAST;
  if (a.friend) k *= 2;
  if (a.carry && ANTS[a.kind].wings) k *= LADEN; // (a parcel's a lot for a bird)
  if (a.kind === 'bat' && s.hoot > 0) k *= HOOT_FAST;
  if (a.kind !== 'crow' && s.snitch) k *= SNITCH_FAST;
  return k;
}
/** Something hit it. True if it flopped. */
export function flop(s, a) {
  if (!ANTS[a.kind].faints || a.fainted || a.friend) return false;
  a.fainted = true; a.faint = FAINT_SECS; a.hp = Math.max(1, a.hp);
  say(s, 'faint', a);
  return true;
}
function dash(s, a) {
  a.dash = DASH_SECS;
  s.shots = s.shots.filter((sh) => sh.target !== a.id);
  say(s, 'dash', a);
  const from = antAt(s, a);
  if (a.d < TILE || a.d > routeLength(s, a) - TILE * 2) return;
  let to = null;
  s.path.routes.forEach((rt, route) => {
    if (route === (a.route ?? 0) || rt.air || rt.under) return;
    const q = nearestOn(rt, from);
    if (q.off > 12 && q.off <= HOP_REACH && (!to || q.off < to.off)) to = { route, ...q };
  });
  if (!to) return;
  a.route = to.route; a.d = to.d; a.slide = null;
  const at = antAt(s, a);
  a.slide = { dx: from.x - at.x, dy: from.y - at.y, t: SLIDE };
}
function critters(s, h) {
  s.hoot = Math.max(0, (s.hoot ?? 0) - h);
  s.snitch = s.ants.some((a) => a.kind === 'crow' && !stopped(a));
  for (const a of s.ants) {
    if (!ANTS[a.kind].crew) continue;
    if (a.slide) { a.slide.t -= h; if (a.slide.t <= 0) a.slide = null; }
    a.shy = Math.max(0, (a.shy ?? 0) - h); a.dash = Math.max(0, (a.dash ?? 0) - h); a.sprint = Math.max(0, (a.sprint ?? 0) - h);
    a.busy = Math.max(0, (a.busy ?? 0) - h);
    a.knot = Math.max(0, (a.knot ?? 0) - h); a.glow = Math.max(0, (a.glow ?? 0) - h); a.brave = Math.max(0, (a.brave ?? 0) - h);
    if (a.faint > 0) { a.faint -= h; if (a.faint <= 0) { a.faint = 0; a.sprint = TADA_SECS; say(s, 'tadaaa', a); } continue; }
    if (a.busy || a.friend) continue;
    const was = a.trick ?? (a.id % 5) * 0.5, now = a.trick = was + h, turn = (every) => Math.floor(now / every) > Math.floor(was / every);
    if (a.kind === 'fox' && turn(DASH_EVERY)) dash(s, a);
    if (a.kind === 'owl' && turn(HOOT_EVERY)) { s.hoot = HOOT_SECS; say(s, 'hoot', a); }
    if (a.kind === 'raccoon' && turn(PINCH_EVERY) && !s.level.raid) {
      const n = Math.min(PINCH, s.sugar, PINCH_MOST - (a.pocket ?? 0));
      if (n > 0) { s.sugar -= n; a.pocket = (a.pocket ?? 0) + n; say(s, 'pinch', a, { n }); }
    }
    if (a.kind === 'skunk' && turn(STINK_EVERY)) { const p = antAt(s, a); (s.dust ??= []).push({ x: p.x, y: p.y, t: STINK_SECS, seed: a.id % 9, stink: true }); say(s, 'stink', a); }
  }
}
/** Popped: whatever it pocketed comes back. */
export function emptyPockets(s, a) { if (a.pocket) { s.sugar += a.pocket; say(s, 'pocket', a, { n: a.pocket }); } }
/** Holding its nose? */
export const stunk = (s, t) => t.kind !== 'vent' && t.kind !== 'fan' && Boolean(s.dust?.some((d) => d.stink && Math.hypot(d.x - t.x, d.y - t.y) <= STINK_WIDE));

// ---- What towers can see ---------------------------------------------------------------------------------
/** Can this tower pick this one out? (Not if it's flopped, off your list, or deep in the fog.) */
export function spots(s, t, a) {
  if (a.friend || (a.faint > 0 && t.kind !== 'fizzer' && t.kind !== 'spinner')) return false;
  if (!s.fog?.length || a.shy > 0 || a.glow > 0) return true;
  const p = antAt(s, a);
  return !s.fog.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < f.r) || gap(s, t, p) <= FOG_SEES;
}
export function fogUp(s) {
  s.fog = Array.from({ length: s.level.fog ?? 0 }, (_, i) => ({ x: ((i + 0.5) / s.level.fog) * s.W, y: (i % 2 ? 0.72 : 0.28) * s.H, r: FOG_WIDE * (0.85 + (i % 3) * 0.15), v: FOG_DRIFT * (i % 2 ? -1 : 1) }));
}
function drift(s, h) { for (const f of s.fog ?? []) { f.x += f.v * h; if (f.x < -f.r) f.x = s.W + f.r; if (f.x > s.W + f.r) f.x = -f.r; } }

// ---- The Night Shift's own towers --------------------------------------------------------------------------
/** Which way a spotlight points when it's in the middle of its sweep: at the closest bit of path. */
function facing(s, t) {
  let best = null;
  for (const rt of s.path.routes) { if (rt.under) continue; const q = nearestOn(rt, t); if (!best || q.off < best.off) best = { ...q, rt }; }
  const p = pointAt(s, best.d, s.path.routes.indexOf(best.rt));
  return Math.atan2(p.y - t.y, p.x - t.x);
}
/** What each of the odder ones does. near(range): everybody it can reach. */
const TRICKS = {
  yarn(s, t, st, near) { // (off it goes, back up the path the first one came along)
    if (t.cool > 0) return;
    const a = near(st.range).sort((p, q) => q.d - p.d)[0];
    if (!a) return;
    t.cool = st.every;
    const route = a.route ?? 0, q = nearestOn(s.path.routes[route], t);
    (s.yarn ??= []).push({ route, d: Math.min(routeLength(s, a), q.d + 30), left: YARN_FAR, dmg: st.dmg, met: new Set(), level: t.level });
    s.events.push({ type: 'yarn', x: t.x, y: t.y });
  },
  popcorn(s, t, st) { // (one more piece of corn every so often; it goes off when it's full enough)
    const full = st.uses;
    t.corn ??= full;
    if (t.cool <= 0 && t.corn < full) { t.corn += 1; t.cool = st.every; }
    if (t.corn < Math.min(6, full)) return;
    const who = s.ants.filter((a) => !a.friend && !(a.faint > 0 && a.faint > FAINT_SECS - 0.3) && gap(s, antAt(s, a), t) <= st.range); // (it finds the ones playing dead, too)
    if (!who.length) return;
    (s.pops ??= []).push(...Array.from({ length: t.corn }, (_, i) => { const p = antAt(s, who[i % who.length]); return { x0: t.x, y0: t.y - 20, x: p.x + ((i * 7) % 5 - 2) * 4, y: p.y + ((i * 3) % 5 - 2) * 4, t: -i * 0.03 }; }));
    for (let i = 0; i < t.corn; i++) hurtAnt(s, who[i % who.length], st.dmg);
    t.corn = 0; t.cool = st.every;
    s.events.push({ type: 'popcorn', x: t.x, y: t.y });
  },
  scarecrow(s, t, st, near) {
    if (t.cool > 0) return;
    const who = near(st.range).filter((a) => !a.brave && !a.slide && a.d > TILE).slice(0, st.catch);
    if (!who.length) return;
    t.cool = st.every;
    for (const a of who) {
      const from = antAt(s, a);
      a.brave = BOO_REST; a.d = Math.max(TILE * 0.5, Math.min(routeLength(s, a) - TILE * 0.5, a.d - (a.dir < 0 ? -1 : 1) * BOO));
      const to = antAt(s, a);
      a.slide = { dx: from.x - to.x, dy: from.y - to.y, t: SLIDE };
      hurtAnt(s, a, st.dmg);
    }
    s.events.push({ type: 'boo', x: t.x, y: t.y });
  },
  firefly(s, t, st, near, h) { // (each one picks its own, the closest nobody else is after)
    t.flies ??= Array.from({ length: st.uses }, () => ({ x: t.x, y: t.y - 14, on: null }));
    while (t.flies.length < st.uses) t.flies.push({ x: t.x, y: t.y - 14, on: null });
    const who = near(st.range);
    for (const f of t.flies) {
      let a = who.find((q) => q.id === f.on && s.ants.includes(q));
      if (!a) { const free = who.filter((q) => s.ants.includes(q) && !t.flies.some((o) => o !== f && o.on === q.id)); a = (free.length ? free : who.filter((q) => s.ants.includes(q))).sort((p, q) => { const g = (o) => { const z = antAt(s, o); return Math.hypot(z.x - f.x, z.y - f.y); }; return g(p) - g(q); })[0]; f.on = a?.id ?? null; }
      const to = a ? antAt(s, a) : { x: t.x, y: t.y - 14 }, dx = to.x - f.x, dy = to.y - f.y, n = Math.hypot(dx, dy), go = Math.min(n, FLY_FAST * h);
      if (n > 0) { f.x += dx / n * go; f.y += dy / n * go; }
      if (!a || n > 14) continue;
      a.glow = FLY_LIGHT;
      f.sting = (f.sting ?? 0) + h;
      if (f.sting >= 0.5) { f.sting = 0; hurtAnt(s, a, st.dmg * 0.5); }
    }
  },
  thread(s, t, st, near) {
    if (t.cool > 0) return;
    const who = near(st.range).filter((a) => !a.knot).slice(0, st.catch);
    if (who.length < 2) return;
    t.cool = st.every; s.knots = (s.knots ?? 0) + 1;
    for (const a of who) { a.knot = KNOT_SECS; a.knotted = s.knots; hurtAnt(s, a, st.dmg); }
    s.events.push({ type: 'tied', x: t.x, y: t.y, n: who.length });
  },
};
/** Bonk one of them, and everybody tied to it feels it. */
export function tug(s, a, dmg) {
  if (s.tugging) return;
  s.tugging = true;
  for (const o of [...s.ants]) if (o !== a && o.knot > 0 && o.knotted === a.knotted && !(o.faint > 0)) hurtAnt(s, o, dmg * KNOT_SHARE);
  s.tugging = false;
}
/** Balls of wool, rolling. */
function rollYarn(s, h) {
  if (!s.yarn?.length) return;
  for (const b of s.yarn) {
    b.d -= YARN_FAST * h; b.left -= YARN_FAST * h;
    const p = pointAt(s, Math.max(0, b.d), b.route);
    for (const a of [...s.ants]) {
      if (a.friend || a.faint > 0 || b.met.has(a.id) || gap(s, antAt(s, a), p) > YARN_WIDE) continue;
      b.met.add(a.id); hurtAnt(s, a, b.dmg);
      s.events.push({ type: 'wool', x: p.x, y: p.y });
    }
  }
  s.yarn = s.yarn.filter((b) => b.left > 0 && b.d > 0);
}
function helpers(s, h) {
  for (const t of s.towers) {
    if (!HELPERS.has(t.kind)) continue;
    const st = towerStats(t.kind, t.level);
    if (t.kind === 'button') continue;
    t.cool -= h;
    const near = (range) => s.ants.filter((a) => !a.friend && !(a.faint > 0) && ANTS[a.kind].crew && gap(s, antAt(s, a), t) <= range);
    if (t.kind === 'spot') {
      if (stunk(s, t)) { t.shining = false; continue; }
      t.shining = true;
      t.face ??= facing(s, t);
      t.aim = t.face + Math.sin(s.time * 1.25 + t.id) * SWEEP;
      for (const a of near(st.range)) {
        const p = antAt(s, a);
        if (a.shy > 0 || Math.cos(Math.atan2(p.y - t.y, p.x - t.x) - t.aim) < Math.cos(BEAM)) continue;
        a.busy = Math.max(a.busy, st.nap); a.shy = st.nap + 3; a.lit = st.nap;
        say(s, 'freeze', a);
      }
    } else if (t.kind === 'vent') {
      if (t.cool > 0) continue;
      const all = s.dust?.length ?? 0, reach = st.range + STINK_WIDE * 0.7;
      if (all) s.dust = s.dust.filter((d) => Math.hypot(d.x - t.x, d.y - t.y) > reach);
      const blown = all > (s.dust?.length ?? 0), who = near(st.range);
      if (!blown && !who.length) continue;
      t.cool = st.every;
      s.events.push({ type: 'ventPuff', x: t.x, y: t.y, range: st.range, stink: blown });
      for (const a of who) { if (blown) { a.busy = Math.max(a.busy, 1.6); say(s, 'peeyew', a); } hurtAnt(s, a, st.dmg * (blown ? 2 : 1)); }
    } else if (t.kind === 'curtain') {
      if (t.cool > 0) continue;
      const who = near(st.range).filter((a) => a.clapped !== a.dir);
      if (!who.length) continue;
      t.cool = st.every;
      for (const a of who.slice(0, st.catch)) { a.clapped = a.dir; a.busy = Math.max(a.busy, st.nap); a.clapping = st.nap; }
      s.events.push({ type: 'curtain', x: t.x, y: t.y, n: who.length });
    } else if (TRICKS[t.kind]) { if (!stunk(s, t)) TRICKS[t.kind](s, t, st, near, h); } else if (t.kind === 'decoybox') {
      t.left ??= st.uses;
      for (const a of near(st.range)) {
        if (!t.left) break;
        if (a.dir < 0 || a.carry || a.busy || (a.fooledBy ??= []).includes(t.id)) continue;
        a.fooledBy.push(t.id); a.busy = st.nap; t.left -= 1;
        s.sugar += 1;
        s.events.push({ type: 'decoyed', x: t.x, y: t.y, left: t.left, id: t.id });
      }
    }
  }
}

// ---- Getting parcels to the barn -----------------------------------------------------------------------------
export const allHome = (s) => !s.level.panels || (s.run?.home ?? 0) >= s.level.panels;
const crowd = (s) => { const n = s.level.escort.n; return Array.isArray(n) ? n[Math.min(n.length, Math.max(1, s.wave)) - 1] : n; };
/** Everything a new wave needs. */
export function nightFall(s) {
  if (!s.level.moon) return;
  for (const t of s.towers) if (t.kind === 'decoybox') t.left = towerStats('decoybox', t.level).uses;
  for (const t of s.towers) { if (t.kind === 'popcorn') t.corn = towerStats('popcorn', t.level).uses; t.flies = null; } // (a full pan, every time)
  s.dark = 0; s.hoot = 0; s.yarn = []; s.pops = [];
  if (!s.fog) fogUp(s);
  if (!s.level.escort) return;
  setOut(s);
  const start = s.level.lead + s.run.out.at(-1).wait; // (not till the last one's on its way)
  for (const q of s.queue) q.at += Math.max(1, start);
}
function setOut(s) {
  const { kinds } = s.level.escort, n = crowd(s), routes = s.path.routes.length, real = s.level.sacks ? Math.floor(s.pickRoute() * n) : -1;
  s.run ??= { home: 0, sent: 0, out: [] };
  s.run.out = Array.from({ length: n }, (_, i) => {
    const id = s.run.sent++;
    return { id, kind: kinds[id % kinds.length], route: (s.level.sacks ? i : id) % routes, d: 0, wait: s.level.sacks ? 0.5 : 0.5 + i * RUN_GAP, parcel: real < 0 || real === i, holes: 0, met: new Set() };
  });
}
/** Where one is: on the path, or going across on the thread. */
export function runnerAt(s, c) {
  if (!c.hop) return pointAt(s, c.d, c.route);
  const { from, to, t, secs } = c.hop, k = Math.min(1, t / secs), len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, dx: (to.x - from.x) / len, dy: (to.y - from.y) / len };
}
/** How the wind's pushing the parachutes along. */
export const gusty = (s) => (s.level.lift ? 1 + Math.sin(s.time * 0.9) * 0.35 : 1);
/** The short cuts the Button Launchers have sewn: { route, a, b (how far along), from, to, id }. */
export function stitches(s) {
  const key = s.towers.filter((t) => t.kind === 'button').map((t) => `${t.id}:${t.level}`).join();
  if (s.sewn?.key === key) return s.sewn.list;
  const list = [];
  for (const t of s.towers) {
    if (t.kind !== 'button') continue;
    const { range } = towerStats('button', t.level);
    let best = null;
    s.path.routes.forEach((rt, route) => {
      if (rt.air || rt.under) return;
      const near = [];
      for (let d = TILE * 0.5; d < rt.length - TILE * 0.5; d += 14) { const p = pointAt(s, d, route); if (Math.hypot(p.x - t.x, p.y - t.y) <= range) near.push({ d, p }); }
      for (const a of near) for (const b of near) {
        const cut = b.d - a.d - Math.hypot(b.p.x - a.p.x, b.p.y - a.p.y) * 1.2;
        if (cut > TILE && (!best || cut > best.cut)) best = { cut, route, a: a.d, b: b.d, from: a.p, to: b.p, id: t.id };
      }
    });
    if (best) list.push(best);
  }
  s.sewn = { key, list };
  return list;
}
function runners(s, h) {
  if (!s.run) return;
  if (s.wave >= s.waves && !s.run.out.length && (!allHome(s) || (s.level.endless && s.candies > 0))) setOut(s); // (the last wave goes on till the last panel is in)
  const sewn = stitches(s);
  for (const c of [...s.run.out]) {
    if (c.wait > 0) { c.wait -= h; continue; }
    if (c.hop) { c.hop.t += h; if (c.hop.t >= c.hop.secs) { c.d = c.hop.b; c.hop = null; } } else {
      const was = c.d;
      c.d += RUN_SPEED * h * gusty(s) * (c.lost ? 1.5 : 1) * (c.holes ? 0.85 : 1);
      const cut = sewn.find((q) => q.route === c.route && was <= q.a && c.d > q.a);
      if (cut) { c.hop = { from: cut.from, to: cut.to, b: cut.b, t: 0, secs: Math.hypot(cut.to.x - cut.from.x, cut.to.y - cut.from.y) / STITCH_SPEED }; s.events.push({ type: 'hopped', ...cut.from }); }
    }
    const p = runnerAt(s, c);
    for (const a of s.ants) {
      if (a.dir < 0 || a.carry || stopped(a) || a.nap || a.friend || c.gone || c.met.has(a.id) || c.d < TILE || gap(s, antAt(s, a), p) > SNATCH) continue;
      if (!c.parcel) { // nothing in there
        if (!s.level.sacks || c.found) continue;
        c.found = c.lost = true; a.dir = -1; a.busy = 1.2;
        s.events.push({ type: 'fakeSack', x: p.x, y: p.y });
        continue;
      }
      if (s.level.lift && !c.holes) { c.holes = 1; c.met.add(a.id); a.busy = 1.5; a.dir = -1; s.events.push({ type: 'poke', x: p.x, y: p.y }); continue; }
      const n = Math.min(s.level.sacks ?? 1, s.candies);
      c.parcel = false; c.lost = true;
      if (!n) continue;
      s.candies -= n; a.carry = n; a.dir = -1; a.slide = null;
      s.events.push({ type: 'snatch', x: p.x, y: p.y, n, left: s.candies });
    }
    if (c.d < routeLength(s, c)) continue;
    s.run.out = s.run.out.filter((o) => o !== c);
    if (!c.parcel) continue;
    s.run.home += 1;
    s.sugar += PAID;
    s.events.push({ type: 'delivered', x: p.x, y: p.y, sugar: PAID, home: s.run.home });
  }
}

// ---- Things that happen once -----------------------------------------------------------------------------------
/** The truth comes out: nobody was stealing candy at all. */
function truth(s) {
  const q = s.level.twist;
  if (!q || s.told || s.wave !== q.wave || s.waveT < q.at) return;
  s.told = true;
  s.queue = [];
  for (const a of s.ants) { s.candies += a.carry; emptyPockets(s, a); a.pocket = 0; a.carry = 0; a.dir = -1; a.friend = true; a.busy = 2.5; a.faint = 0; }
  for (const l of s.loose) s.candies += l.n;
  s.loose = []; s.shots = [];
  const a = s.ants[0], p = a ? antAt(s, a) : s.basket;
  s.events.push({ type: 'truth', x: p.x, y: p.y });
}
/** A Snitch Crow got to the barn: out goes the plug. */
export function unplug(s, a) {
  s.ants = s.ants.filter((o) => o !== a);
  s.dark = DARK_SECS;
  s.events.push({ type: 'unplug', x: s.basket.x, y: s.basket.y });
}
export function nightTime(s, h) {
  if (!s.level.moon) return;
  if (s.dark > 0) { s.dark = Math.max(0, s.dark - h); if (!s.dark) s.events.push({ type: 'plug', x: s.basket.x, y: s.basket.y }); }
  drift(s, h);
  critters(s, h);
  helpers(s, h);
  rollYarn(s, h);
  if (s.pops?.length) { for (const q of s.pops) q.t += h; s.pops = s.pops.filter((q) => q.t < 0.35); }
  runners(s, h);
  truth(s);
}
/** Is it still going? (Somebody's on their way to the barn.) */
export const stillOut = (s) => Boolean(s.run?.out.length) || (s.wave >= s.waves && !allHome(s));
/** Where the robot sews: the spot whose thread saves the most walking. */
export function sewSpot(s, spots) {
  const real = s.towers;
  let best = null, most = 0;
  for (const q of spots) {
    s.towers = [{ id: -1, kind: 'button', level: 1, x: (q.c + 0.5) * TILE, y: (q.r + 0.5) * TILE }];
    const cut = stitches(s)[0]?.cut ?? 0;
    if (cut > most) { most = cut; best = q; }
  }
  s.towers = real; s.sewn = null;
  return best;
}
export const isHelper = (kind) => HELPERS.has(kind) && Boolean(TOWERS[kind]);
