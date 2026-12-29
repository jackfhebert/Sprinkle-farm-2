// Sugar Ants, The Saltwater Postal Service: everything that happens on the water
// (pure, no DOM). round.js calls in here; the levels are in arc3.js.
//
//   Water and land: only floating towers go on the water, and only the others on land.
//   Tide: mud flats are dry on odd waves and under water on even ones. A tower that
//     can't float sits out a flood, and a buoy becomes a sandbag when it's dry.
//   Barge: the candy sails up and down, and everybody swims after it.
//   Galleon: Captain Taffybeard sails up and down the middle. Tap to put a flag down
//     and he fires at that.
//   Kraken's mail: letters in three colours. Tap the dock that matches; three right in
//     a row and the Kraken hugs everybody.
//   Heads: Scylla's heads are the bridges. Tap one: tickle, tickle, ACHOO!
//   Whirl: Charybdis goes round, and so do the rafts with your towers on.
//   Cold: some of them aren't raiders at all, only freezing. Towers leave them alone;
//     cocoa warms them up, and then they hop on a raft.
import { ANTS, TILE, TOWERS, antAt, gap, hurtAnt, pointAt, reach, routeLength, towerStats } from './round.js';

export const DIVE_EVERY = 4.4, DIVE_SECS = 1.9, SHOWN = 2.6, PAD_WIDE = 45;
export const BOB = 0.26, BOB_FAST = 1.1, BAG_SLOW = 1.25;                 // a buoy's reach goes up and down by this much; a sandbag is this much slower
export const STAMPS = 3, RETURNED = 170;                                  // this many stamps, and back it goes, this far
export const ICED = 3, SOAK = 0.25, HUG_HURT = 1.6;                       // a frozen tower; how much splashes do to a barnacle; how much more a hug lets in
export const BARGE_SPEED = 17, WEIGHED = 0.35, WEIGH_SECS = 6, CATCH = 30; // the barge; with a barnacle hanging on; close enough to grab
export const SHIP_SPEED = 20, SHIP_REACH = 270, SHIP_DMG = 7, SHIP_WIDE = 62, SHIP_EVERY = 1.9, SHIP_LAZY = 4.2;
export const LETTER_EVERY = 4, LETTERS_MOST = 4, LETTER_PAYS = 2, DOCKS_MOVE = 11, HUG_ALL = 2.6;
export const SNEEZE_SECS = 4.5, SNEEZE_REST = 11, SNEEZE_BACK = 130, HEAD_WIDE = 44;
export const RAFT = 200, RAFTS = 4, RAFT_OUT = 60, WHIRL_TURN = 0.32;     // towers on a raft are at tile (RAFT + i, 0)
export const BAG_PULLS = 6, BAG_SECS = 16, BAG_PAYS = 25;
export const COSY = 0.6, COLD_PACE = 0.72, WARM_PAYS = 2;
export const TUBES = 5, TUBE_EVERY = 3.5, TUBE_PAYS = 2;
/** Towers that this file does the work for. */
export const SEA_HELPERS = new Set(['octo', 'clam', 'horn', 'bubble', 'swirl', 'postcannon', 'anchor', 'lighthouse', 'cocoa']);
/** Towers that go on the water. */
export const FLOATS = new Set(['buoy', 'clam', 'swirl', 'anchor']);

const say = (s, type, a, more = {}) => { const p = antAt(s, a); s.events.push({ type, x: p.x, y: p.y, ...more }); };
const spot = ([c, r]) => ({ c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });

// ---- Setting up -----------------------------------------------------------------------------------------
const tilesOf = (rects, turned) => {
  const out = new Set();
  for (const [c0, r0, c1 = c0, r1 = r0] of rects ?? []) for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) out.add(turned([c, r]).join());
  return out;
};
export function setSail(s, turned) {
  const L = s.level;
  s.land = tilesOf(L.land, turned);
  s.flats = tilesOf(L.flats, turned);
  s.nobuild = new Set();
  const block = (c, r) => s.nobuild.add(`${c},${r}`);
  if (L.pads) s.pads = L.pads.map((p) => spot(turned(p)));
  if (L.barge) {
    s.barge = { d: 0, dir: 1, weigh: 0, c: -9, r: -9 };
    const n = s.path.routes[0].length;
    s.barge.from = n * L.barge[0]; s.barge.to = n * L.barge[1]; s.barge.d = s.barge.from;
    Object.assign(s.barge, pointAt(s, s.barge.d, 0));
    s.basket = s.barge; s.baskets = [s.barge];
  }
  if (L.galleon) {
    const [a, b] = L.galleon.map((p) => spot(turned(p)));
    s.galleon = { a, b, d: 0, dir: 1, x: a.x, y: a.y, cool: 1, flag: null };
    s.shells = [];
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) block(c, r);
  }
  if (L.sort) {
    s.sort = { ...spot(turned(L.sort.kraken)), docks: L.sort.docks.map((p, color) => ({ ...spot(turned(p)), color, slot: color })), held: [], t: 0, moveT: 0, streak: 0, posted: 0 };
    s.sort.slots = s.sort.docks.map(({ x, y, c, r }) => ({ x, y, c, r }));
    block(s.sort.c, s.sort.r); for (const d of s.sort.docks) block(d.c, d.r);
  }
  if (L.heads) s.heads = L.heads.map((p, i) => ({ ...spot(turned(p)), i, away: 0, rest: 0 }));
  if (L.whirl) {
    s.whirl = { ...spot(turned(L.whirl)), a: 0 };
    for (let c = -1; c <= 1; c++) for (let r = -1; r <= 1; r++) block(s.whirl.c + c, s.whirl.r + r);
  }
  if (L.bottle) { s.belly = spot(turned(L.bottle.belly)); for (const d of [-1, 0, 1]) block(s.belly.c + d, s.belly.r); }
  s.rafts = []; s.tubes = [];
  for (const k of [...s.nobuild]) s.rocks.delete(k);
  s.rockList = s.rockList.filter(([c, r]) => s.rocks.has(`${c},${r}`));
}

// ---- Water and land -----------------------------------------------------------------------------------------
/** Is the tide out (for this wave, or the next one while you're building)? */
export const lowTide = (s) => ((s.phase === 'wave' ? s.wave : s.wave + 1) + turnsOf(s)) % 2 === 1;
/** A horde that never ends: the tide keeps on turning (every level.tides seconds). */
const turnsOf = (s) => (s.level.tides && s.endT != null ? Math.floor(s.endT / s.level.tides) : 0);
export const isLand = (s, c, r) => Boolean(s.land?.has(`${c},${r}`));
export const isFlat = (s, c, r) => Boolean(s.flats?.has(`${c},${r}`));
/** Can this kind of tower stand here? (No kind: could any?) */
export function footed(s, c, r, kind) {
  if (s.nobuild.has(`${c},${r}`)) return false;
  if (!kind) return true;
  if (isFlat(s, c, r)) return FLOATS.has(kind) || lowTide(s);
  return isLand(s, c, r) !== FLOATS.has(kind);
}
/** Under water till the tide goes out again? */
export const soggy = (s, t) => isFlat(s, t.c, t.r) && !FLOATS.has(t.kind) && !lowTide(s);
/** A buoy that's been left on the mud. */
export const sandbag = (s, t) => t.kind === 'buoy' && isFlat(s, t.c, t.r) && lowTide(s);
/** Resting (wet through, or frozen)? */
export const idle = (s, t) => soggy(s, t) || t.dazed > 0;
export const bob = (s, t) => (t.kind !== 'buoy' || sandbag(s, t) ? 1 : 1 + Math.sin(s.time * BOB_FAST + t.id) * BOB);
/** Where the i-th raft is. */
export const raftPoint = (s, i) => { const a = s.whirl.a + (i / RAFTS) * Math.PI * 2; return { x: s.whirl.x + Math.cos(a) * RAFT_OUT, y: s.whirl.y + Math.sin(a) * RAFT_OUT }; };
/** Which raft is at this spot on the board (or -1)? */
export const raftAt = (s, x, y) => { if (!s.whirl) return -1; for (let i = 0; i < RAFTS; i++) { const p = raftPoint(s, i); if (Math.hypot(p.x - x, p.y - y) < 28) return i; } return -1; };

// ---- Who's coming ---------------------------------------------------------------------------------------------
/** Out of sight under the water? */
export const sunk = (a) => a.dive > 0 && !(a.shown > 0);
export const cold = (a) => Boolean(a.cold);
/** Do towers leave this one alone? */
export const spared = (a) => Boolean(a.cold || a.friend);
/** Everything a new one needs. */
export function wetFeet(s, a) {
  const q = s.level.cold;
  if (q && s.wave >= q.from && (!q.kinds || q.kinds.includes(a.kind)) && (!q.share || s.spawned % q.share[1] < q.share[0])) { a.cold = true; a.heat = 0; }
  if (a.kind === 'kelpdigger') a.dive = 1;
}
export function seaAt(s, a) {
  if (ANTS[a.kind].fly) { // a gull: straight at the candy, wherever that is now
    const rt = s.path.routes[a.route], from = rt.points[0], to = a.dir < 0 && a.turned ? a.turned : { x: s.basket.x, y: s.basket.y, d: rt.length };
    const k = Math.min(1, a.d / Math.max(1, to.d)), dx = to.x - from.x, dy = to.y - from.y, n = Math.hypot(dx, dy) || 1;
    return { x: from.x + dx * k, y: from.y + dy * k, dx: dx / n, dy: dy / n };
  }
  const p = pointAt(s, a.d, a.route ?? 0), side = a.id % 2 ? 7 : -7, k = a.slide ? a.slide.t / a.slide.of : 0;
  let x = p.x - p.dy * side + (a.slide?.dx ?? 0) * k, y = p.y + p.dx * side + (a.slide?.dy ?? 0) * k - (a.slide?.up ? Math.sin(k * Math.PI) * 26 : 0);
  if (a.whirl > 0) { x += Math.cos(a.whirl * 9) * 15; y += Math.sin(a.whirl * 9) * 11; }
  return { ...p, x, y };
}
export const swim = (a) => (a.cold ? COLD_PACE : 1) * (a.dive > 0 && a.kind === 'kelpbee' ? 1.2 : 1);
/** How much of a hit gets through. */
export function soak(a, dmg, how) {
  if (a.kind === 'barnacle' && !a.bare && how === 'fizz') dmg *= SOAK;
  return a.hugged > 0 ? dmg * HUG_HURT : dmg;
}
/** Send one back along its way, in one smooth slide (up: it floats). */
export function sendBack(s, a, far, secs = 0.4, up = false) {
  const from = antAt(s, a);
  a.d = Math.max(TILE * 0.4, Math.min(routeLength(s, a) - TILE * 0.4, a.d - (a.dir < 0 ? -1 : 1) * far));
  a.slide = null;
  const to = antAt(s, a);
  a.slide = { dx: from.x - to.x, dy: from.y - to.y, t: secs, of: secs, up };
  a.busy = Math.max(a.busy ?? 0, secs);
}
/** A loud noise: gulls drop everything and go home. */
export function startle(s, a) {
  if (a.kind !== 'gull' || a.dir < 0 && !a.carry) return false;
  const p = antAt(s, a);
  if (a.carry) { s.candies += a.carry; s.events.push({ type: 'saved', n: a.carry, x: p.x, y: p.y, left: s.candies }); a.carry = 0; }
  a.turned = a.turned && a.dir < 0 ? a.turned : { x: p.x, y: p.y, d: Math.max(1, a.d) };
  a.dir = -1; a.scared = true;
  say(s, 'squawk', a);
  return true;
}
/** Somebody's got to the candy. */
export function boarded(s, a) {
  if (a.kind === 'gull') { const p = antAt(s, a); a.turned = { x: p.x, y: p.y, d: Math.max(1, a.d) }; }
  if (s.barge && a.kind === 'barnacle') { s.barge.weigh = WEIGH_SECS; s.events.push({ type: 'weighed', x: s.barge.x, y: s.barge.y }); }
}
export const atBarge = (s, a) => Boolean(s.barge) && a.dir > 0 && !ANTS[a.kind].fly && Math.hypot(antAt(s, a).x - s.barge.x, antAt(s, a).y - s.barge.y) < CATCH;
/** Waiting for a bridge to come back? */
export function waits(s, a) {
  if (!s.heads || ['kelpbee', 'gull', 'jellyfish'].includes(a.kind)) return false;
  const p = pointAt(s, a.d, a.route ?? 0), q = pointAt(s, a.d + a.dir * HEAD_WIDE, a.route ?? 0);
  return s.heads.some((h) => h.away > 0 && Math.hypot(h.x - p.x, h.y - p.y) > TILE * 0.5 && Math.hypot(h.x - q.x, h.y - q.y) < TILE * 0.5);
}

function swimmers(s, h) {
  const flash = s.level.storm && s.waveT % s.level.storm < 1.4;
  if (flash && !s.flash) s.events.push({ type: 'flash', x: s.W / 2, y: s.H / 2 });
  s.flash = Boolean(flash);
  for (const a of [...s.ants]) {
    for (const k of ['busy', 'shown', 'hugged', 'whirl', 'bubbled', 'spun', 'shaken', 'cuddled', 'snapped']) if (a[k] > 0) a[k] = Math.max(0, a[k] - h);
    if (a.slide) { a.slide.t -= h; if (a.slide.t <= 0) a.slide = null; }
    if (!ANTS[a.kind].sea) continue;
    if (flash && a.dive > 0) a.shown = Math.max(a.shown ?? 0, 0.5);
    if (a.kind === 'kelpbee') {
      const was = a.dive > 0;
      if (s.pads) { const p = antAt(s, a); a.dive = s.pads.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < PAD_WIDE) ? 1 : 0; } else a.dive = ((a.age ?? 0) + (a.id % 5) * 0.6) % DIVE_EVERY > DIVE_EVERY - DIVE_SECS ? 1 : 0;
      if (was !== a.dive > 0) say(s, 'plop', a, { down: a.dive > 0 });
    }
    if (a.kind === 'jellyfish') {
      const p = antAt(s, a);
      for (const t of s.towers) if (!(a.met ??= new Set()).has(t.id) && Math.hypot(t.x - p.x, t.y - p.y) < TILE * 1.15) { a.met.add(t.id); t.dazed = t.iced = ICED; s.events.push({ type: 'iced', x: t.x, y: t.y }); break; }
      a.met ??= new Set();
      for (const o of s.ants) if (o !== a && o.kind !== 'jellyfish' && !a.met.has(o.id) && Math.hypot(antAt(s, o).x - p.x, antAt(s, o).y - p.y) < 30) { a.met.add(o.id); o.busy = Math.max(o.busy ?? 0, 1.4); o.iced = s.time + 1.4; }
    }
  }
}
/** Warm right through: onto a raft and away. */
function thaw(s, a) {
  const p = antAt(s, a), n = ANTS[a.kind].sugar + WARM_PAYS;
  s.ants = s.ants.filter((o) => o !== a);
  s.candies += a.carry; s.sugar += n; s.welcomed = (s.welcomed ?? 0) + 1; s.stats.popped += 1;
  s.rafts.push({ x: p.x, y: p.y, kind: a.kind, t: 0, way: p.x < s.W / 2 ? -1 : 1 });
  s.events.push({ type: 'thawed', x: p.x, y: p.y, sugar: n, n: s.welcomed });
}

// ---- Towers ------------------------------------------------------------------------------------------------------
const TRICKS = {
  octo(s, t, st, near) { // everybody close gets a stamp, up to one for each arm
    if (t.cool > 0) return;
    const who = near(st.range).slice(0, st.catch);
    if (!who.length) return;
    t.cool = st.every; t.thump = s.time;
    for (const a of who) {
      a.stamps = (a.stamps ?? 0) + 1;
      const back = a.stamps === STAMPS && !ANTS[a.kind].boss && !ANTS[a.kind].fly;
      if (back) { sendBack(s, a, RETURNED, 0.5); say(s, 'returned', a); }
      hurtAnt(s, a, st.dmg);
    }
    s.events.push({ type: 'stamped', x: t.x, y: t.y, n: who.length });
  },
  clam(s, t, st, near) {
    if (t.cool > 0) return;
    const a = near(st.range).filter((o) => !ANTS[o.kind].fly && !(o.snapped > 0)).sort((p, q) => q.hp - p.hp)[0];
    if (!a) return;
    t.cool = st.every; a.snapped = 6; a.busy = Math.max(a.busy ?? 0, st.nap); a.shown = Math.max(a.shown ?? 0, st.nap);
    s.sugar += 1 + t.level;
    s.events.push({ type: 'pearl', x: t.x, y: t.y, sugar: 1 + t.level });
    hurtAnt(s, a, st.dmg);
  },
  horn(s, t, st, near) {
    if (t.cool > 0) return;
    const who = near(st.range);
    if (!who.length) return;
    t.cool = st.every;
    s.events.push({ type: 'toot', x: t.x, y: t.y, range: st.range });
    for (const a of who) {
      if (startle(s, a)) { hurtAnt(s, a, st.dmg); continue; }
      if (!(a.shaken > 0)) { a.shaken = 6; if (!ANTS[a.kind].boss) sendBack(s, a, st.push, 0.35); }
      hurtAnt(s, a, st.dmg);
    }
  },
  bubble(s, t, st, near) {
    if (t.cool > 0) return;
    const who = near(st.range).filter((a) => !(a.bubbled > 0) && !ANTS[a.kind].boss && !ANTS[a.kind].fly && a.d > TILE).slice(0, st.catch);
    if (!who.length) return;
    t.cool = st.every;
    for (const a of who) { a.bubbled = 7; sendBack(s, a, st.push, 1.3, true); a.inBubble = s.time + 1.3; hurtAnt(s, a, st.dmg); }
    s.events.push({ type: 'blown', x: t.x, y: t.y });
  },
  swirl(s, t, st, near) { // (it turns all the time; each one goes round once, then it's dizzy for a while)
    for (const a of near(st.range, true)) {
      if (a.spun > 0 || ANTS[a.kind].fly) continue;
      a.spun = st.nap + 6; a.whirl = st.nap * (ANTS[a.kind].boss ? 0.5 : 1); a.busy = Math.max(a.busy ?? 0, a.whirl); a.shown = Math.max(a.shown ?? 0, st.nap);
      say(s, 'whirled', a);
      hurtAnt(s, a, st.dmg);
    }
  },
  postcannon(s, t, st, near, h) {
    t.left ??= TUBES;
    const who = near(st.range), first = who.sort((p, q) => (['gull', 'kelpbee'].includes(q.kind) ? 1 : 0) - (['gull', 'kelpbee'].includes(p.kind) ? 1 : 0) || q.d - p.d)[0];
    if (first) {
      if (t.cool > 0) return;
      const p = antAt(s, first);
      t.cool = st.every; t.aim = Math.atan2(p.y - t.y, p.x - t.x); t.quiet = 0;
      s.shots.push({ id: 1e7 + (s.tubeN = (s.tubeN ?? 0) + 1), kind: 'lollipop', tube: true, x: t.x, y: t.y - 16, target: first.id, dmg: st.dmg, speed: 470 });
      s.events.push({ type: 'shoot', kind: 'postcannon', x: t.x, y: t.y, id: t.id });
      return;
    }
    t.quiet = (t.quiet ?? 0) + h; // nobody about: post something to a friend instead
    if (t.quiet < TUBE_EVERY || !t.left) return;
    t.quiet = 0; t.left -= 1; s.sugar += TUBE_PAYS + t.level - 1;
    s.tubes.push({ x: t.x, y: t.y - 16, tx: t.x < s.W / 2 ? -40 : s.W + 40, ty: -30, t: 0 });
    s.events.push({ type: 'tube', x: t.x, y: t.y, sugar: TUBE_PAYS + t.level - 1 });
  },
  anchor(s, t, st, near) {
    if (t.cool > 0) return;
    const a = near(st.range, true).filter((o) => !ANTS[o.kind].fly && !(o.cuddled > 0)).sort((p, q) => q.hp - p.hp)[0];
    if (!a) return;
    t.cool = st.every; t.hugs = a.id; a.cuddled = st.nap + 7; // (one hug's enough for a while)
    a.hugged = st.nap * (ANTS[a.kind].boss ? 0.6 : 1); a.busy = Math.max(a.busy ?? 0, a.hugged); a.shown = Math.max(a.shown ?? 0, a.hugged); a.bare = true;
    say(s, 'hugged', a);
    hurtAnt(s, a, st.dmg);
  },
  lighthouse(s, t, st, near) {
    t.shining = true;
    t.aim = (s.time * 1.5 + t.id) % (Math.PI * 2);
    for (const a of near(st.range, true)) {
      const p = antAt(s, a);
      if (Math.cos(Math.atan2(p.y - t.y, p.x - t.x) - t.aim) < Math.cos(0.3)) { if (a.beam === t.id) a.beam = 0; continue; }
      if (a.beam === t.id) continue;
      a.beam = t.id;
      if (a.dive > 0 && !(a.shown > 0)) say(s, 'spotted', a);
      a.shown = SHOWN;
      hurtAnt(s, a, st.dmg);
    }
  },
  cocoa(s, t, st, near, h) {
    const who = s.ants.filter((a) => a.cold && gap(s, antAt(s, a), t) <= st.range);
    t.pouring = who.length > 0;
    for (const a of who) { a.heat += st.warm * h; if (a.heat >= a.max * COSY) thaw(s, a); }
  },
};
function helpers(s, h) {
  for (const t of s.towers) {
    if (t.iced > 0) t.iced = Math.max(0, t.iced - h);
    if (!SEA_HELPERS.has(t.kind)) continue;
    if (t.dazed > 0) t.dazed = Math.max(0, t.dazed - h);
    if (idle(s, t)) { t.shining = t.pouring = false; continue; }
    t.cool -= h;
    const deep = ['octo', 'clam', 'swirl', 'anchor', 'lighthouse'].includes(t.kind);
    TRICKS[t.kind](s, t, towerStats(t.kind, t.level), (range, chilly = false) => s.ants.filter((a) => (chilly || !spared(a)) && (deep || !sunk(a)) && gap(s, antAt(s, a), t) <= reach(s, t, range)), h);
  }
}

// ---- Ships, letters, heads and the whirlpool ----------------------------------------------------------------------
function sail(s, h) {
  const b = s.barge;
  if (b) {
    b.weigh = Math.max(0, b.weigh - h);
    b.d += b.dir * BARGE_SPEED * h * (b.weigh > 0 ? WEIGHED : 1);
    if (b.d >= b.to) { b.d = b.to; b.dir = -1; } else if (b.d <= b.from) { b.d = b.from; b.dir = 1; }
    Object.assign(b, pointAt(s, b.d, 0));
  }
  const g = s.galleon;
  if (!g) return;
  const L = Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y);
  g.d += g.dir * SHIP_SPEED * h;
  if (g.d >= L) { g.d = L; g.dir = -1; } else if (g.d <= 0) { g.d = 0; g.dir = 1; }
  g.x = g.a.x + (g.b.x - g.a.x) * (g.d / L); g.y = g.a.y + (g.b.y - g.a.y) * (g.d / L);
  g.cool -= h;
  if (g.cool <= 0) {
    const seen = s.ants.filter((a) => !spared(a) && !sunk(a)).map((a) => antAt(s, a)).filter((p) => Math.hypot(p.x - g.x, p.y - g.y) <= SHIP_REACH);
    const at = g.flag && Math.hypot(g.flag.x - g.x, g.flag.y - g.y) <= SHIP_REACH && seen.some((p) => Math.hypot(p.x - g.flag.x, p.y - g.flag.y) < TILE * 2) ? g.flag : null;
    const to = at ?? (g.flag ? null : seen.sort((p, q) => Math.hypot(p.x - g.x, p.y - g.y) - Math.hypot(q.x - g.x, q.y - g.y))[0]);
    if (to) { g.cool = at ? SHIP_EVERY : SHIP_LAZY; s.shells.push({ x0: g.x, y0: g.y - 24, x: to.x, y: to.y, t: 0 }); s.events.push({ type: 'broadside', x: g.x, y: g.y }); }
  }
  for (const q of [...s.shells]) {
    q.t += h;
    if (q.t < 0.7) continue;
    s.shells = s.shells.filter((o) => o !== q);
    for (const a of [...s.ants]) if (!sunk(a) && Math.hypot(antAt(s, a).x - q.x, antAt(s, a).y - q.y) <= SHIP_WIDE) hurtAnt(s, a, SHIP_DMG * (1 + 0.12 * (s.wave - 1)));
    s.events.push({ type: 'shellPop', x: q.x, y: q.y, r: SHIP_WIDE });
  }
}
/** Put Taffybeard's flag here. */
export function placeFlag(s, x, y) {
  if (!s.galleon || s.phase === 'won' || s.phase === 'lost') return false;
  s.galleon.flag = { x, y };
  s.events.push({ type: 'flagged', x, y });
  return true;
}
function letters(s, h) {
  const q = s.sort;
  if (!q) return;
  q.t += h; q.moveT += h;
  if (q.t >= LETTER_EVERY) { q.t = 0; if (q.held.length < LETTERS_MOST) q.held.push(Math.floor(s.pickRoute() * 3)); }
  if (q.moveT >= DOCKS_MOVE) { q.moveT = 0; for (const d of q.docks) d.slot = (d.slot + 1) % 3; s.events.push({ type: 'juggled', x: q.x, y: q.y }); }
  for (const d of q.docks) { const to = q.slots[d.slot], k = Math.min(1, h * 3); d.x += (to.x - d.x) * k; d.y += (to.y - d.y) * k; d.c = to.c; d.r = to.r; }
}
/** Toss the letter on top to this dock: 'right', 'wrong', or false if there isn't one. */
export function postTo(s, dock) {
  const q = s.sort;
  if (!q?.held.length || s.phase !== 'wave') return false;
  const color = q.held.shift();
  if (color !== dock.color) { q.held.push(color); q.streak = 0; s.events.push({ type: 'wrongDock', x: dock.x, y: dock.y }); return 'wrong'; }
  q.posted += 1; q.streak += 1; s.sugar += LETTER_PAYS;
  s.events.push({ type: 'sorted', x: dock.x, y: dock.y, sugar: LETTER_PAYS, streak: q.streak % 3 });
  if (q.streak % 3 === 0) {
    for (const a of [...s.ants]) { if (spared(a) || ANTS[a.kind].fly) continue; a.hugged = Math.max(a.hugged ?? 0, HUG_ALL); a.busy = Math.max(a.busy ?? 0, HUG_ALL); a.bare = true; }
    s.events.push({ type: 'bigHug', x: q.x, y: q.y });
  }
  return 'right';
}
/** Tickle a head: ACHOO! True if it sneezed. */
export function sneeze(s, i) {
  const h = s.heads?.[i];
  if (!h || h.away > 0 || h.rest > 0 || s.phase !== 'wave') return false;
  h.away = SNEEZE_SECS; h.rest = SNEEZE_REST;
  for (const a of [...s.ants]) {
    if (sunk(a) || Math.hypot(antAt(s, a).x - h.x, antAt(s, a).y - h.y) > TILE * 1.1) continue;
    if (startle(s, a)) continue;
    if (!ANTS[a.kind].fly) sendBack(s, a, SNEEZE_BACK * (ANTS[a.kind].boss ? 0.4 : 1), 0.5, true);
    hurtAnt(s, a, 4);
  }
  s.events.push({ type: 'achoo', x: h.x, y: h.y, i });
  return true;
}
function bobbing(s, h) { for (const q of s.heads ?? []) { q.away = Math.max(0, q.away - h); q.rest = Math.max(0, q.rest - h); } }
function whirling(s, h) {
  if (!s.whirl) return;
  s.whirl.a += WHIRL_TURN * h;
  for (const t of s.towers) if (t.c >= RAFT) Object.assign(t, raftPoint(s, t.c - RAFT));
  if (s.bag) { s.bag.t -= h; if (s.bag.t <= 0) { s.events.push({ type: 'bagSank', x: s.bag.x, y: s.bag.y }); s.bag = null; } } else if (s.level.bag && s.wave >= s.level.bag && !s.bagHome && s.bagWave !== s.wave && s.waveT > 6) {
    s.bagWave = s.wave; s.bag = { x: s.whirl.x, y: s.whirl.y, pulls: 0, t: BAG_SECS };
    s.events.push({ type: 'bag', x: s.bag.x, y: s.bag.y });
  }
}
/** Heave! */
export function pullBag(s) {
  if (!s.bag) return false;
  s.bag.pulls += 1;
  s.events.push({ type: 'heave', x: s.bag.x, y: s.bag.y, left: BAG_PULLS - s.bag.pulls });
  if (s.bag.pulls < BAG_PULLS) return true;
  s.sugar += BAG_PAYS; s.bagHome = true;
  s.events.push({ type: 'bagHome', x: s.bag.x, y: s.bag.y, sugar: BAG_PAYS });
  s.bag = null;
  return true;
}

// ---- The clock ----------------------------------------------------------------------------------------------------
export function seaTime(s, h) {
  if (!s.level.sea) return;
  if (s.level.tides) { const n = turnsOf(s); if (n !== (s.tideN ?? 0)) { s.tideN = n; if (n) s.events.push({ type: 'tide', low: lowTide(s), x: s.W / 2, y: s.H / 2 }); } }
  sail(s, h);
  swimmers(s, h);
  bobbing(s, h);
  whirling(s, h);
  letters(s, h);
  helpers(s, h);
  for (const q of s.rafts) q.t += h;
  if (s.rafts.length) s.rafts = s.rafts.filter((q) => q.t < 4);
  for (const q of s.tubes) q.t += h;
  if (s.tubes.length) s.tubes = s.tubes.filter((q) => q.t < 1);
}
/** Everything a new wave needs. */
export function newTide(s) {
  if (!s.level.sea) return;
  for (const t of s.towers) if (t.kind === 'postcannon') t.left = TUBES;
  if (s.flats.size) s.events.push({ type: 'tide', low: lowTide(s), x: s.W / 2, y: s.H / 2 });
}
/** A wave's over. (Cold Snap Message: the bottle turns up, and nobody's popped any more.) */
export function calm(s) {
  if (!s.level.sea) return;
  s.rafts = []; s.tubes = []; s.shells = s.shells ? [] : undefined; s.bag = null; s.flash = false;
  for (const t of s.towers) { t.dazed = 0; t.iced = 0; t.pouring = false; t.shining = false; }
  if (!s.level.bottle || s.told || s.wave !== s.level.bottle.after) return;
  s.told = true;
  let back = 0;
  for (const t of s.towers) if (!s.level.bottle.kinds.includes(t.kind)) back += t.spent;
  s.towers = s.towers.filter((t) => s.level.bottle.kinds.includes(t.kind));
  s.sugar += back + s.level.bottle.gift;
  s.events.push({ type: 'bottle', x: s.belly.x, y: s.belly.y, sugar: back + s.level.bottle.gift });
}
/** What you can build now (null: whatever the level says). */
export const seaKinds = (s) => (s.told && s.level.bottle ? s.level.bottle.kinds : null);
export const isSeaTower = (kind) => (SEA_HELPERS.has(kind) || kind === 'buoy') && Boolean(TOWERS[kind]);
