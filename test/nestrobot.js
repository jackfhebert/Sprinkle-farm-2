// A robot for the anthill's sneaking levels: it tries every kind of move from
// everywhere it can get to, on foot, in costume and in mine carts, to find out
// what the farmer can reach on his own feet. (Nobody else is about.)
import * as N from '../js/antlab/nest.js';
import * as M from '../js/antlab/nestmusic.js';
import * as W from '../js/antlab/nestwind.js';
import { hotFoot } from '../js/antlab/nesthot.js';

const H = 1 / 60;
const hold = (...names) => ({ left: names.includes('left'), right: names.includes('right'), up: names.includes('up'), down: names.includes('down'), pogo: names.includes('pogo') }); // (all with the same parts: it's a good deal quicker)
const MOVES = [hold(), hold('left'), hold('right'), hold('up'), hold('up', 'left'), hold('up', 'right'), hold('down'), hold('down', 'left'), hold('down', 'right'), hold('pogo')];
const RIDING = [hold(), hold('down'), hold('up'), hold('up', 'left'), hold('up', 'right')];
const WANT = ['candy', 'key', 'piece', 'shard', 'baby', 'cube', 'lantern', 'locked', 'notYet', 'out'];

/** Things that go by the clock (sliding biscuits, the tide) only matter close by: which moment is it there? */
const BINS = 6;
/** Every way from one place to another, for finding the way back: millions of them, so they're kept as plain numbers. */
function ways() {
  let from = new Int32Array(1 << 16), next = new Int32Array(1 << 16), n = 0; const last = [];
  const more = (a) => { const b = new Int32Array(a.length * 2); b.set(a); return b; };
  return {
    add(to, i) { const e = last[to] ?? -1; if (e >= 0 && from[e] === i) return; if (n === from.length) { from = more(from); next = more(next); } from[n] = i; next[n] = e; last[to] = n++; },
    last: (to) => last[to] ?? -1, next: (e) => next[e], from: (e) => from[e],
  };
}
const PLACES = new Map(); // (each map's moving things, worked out once: a search asks about them millions of times)
function placesOf(map) {
  const out = [], { movers = [], jellies = [], vents = [], syrup } = map;
  // x0..y1: a box it's certainly inside. hit: is it really there? period, bins: which moment (bins 0: a second each).
  const add = (x0, x1, y0, y1, period, bins, hit = null) => out.push({ x0: x0 - 0.01, x1: x1 + 0.01, y0: y0 - 0.01, y1: y1 + 0.01, period, bins, hit });
  for (const m of movers) {
    if (m.swing) { const [x, y, long, far] = m.swing, w = Math.sin(far) * long + 3, top = y + long * Math.cos(far) - 5, low = y + long + 3; add(x - w, x + w, top, low, m.period, 12, (p) => Math.abs(p.x - x) < w && p.y > top && p.y < low); }
    if (m.rise) { const [x, y, up] = m.rise; add(x - 5, x + 5, up - 4, y + 2, m.period, 12, (p) => Math.abs(p.x - x) < 5 && p.y < y + 2 && p.y > up - 4); }
    if (m.chime != null) { const [x, y] = m.from; add(x - 4.5, x + 4.5, y - 5.5, y + 5.5, 8, 8, (p) => Math.abs(p.x - x) < 4.5 && Math.abs(p.y - y) < 5.5); }
  }
  for (const [x, y] of map.prongs ?? []) add(x - 1.5, x + 4.5, y - 3, y + 3, M.BAR, BINS, (p) => p.x > x - 1.5 && p.x < x + 4.5 && Math.abs(p.y - y) < 3);
  for (const [x, y] of map.pipes ?? []) add(x - 1, x + 3, y - 3, y + 3, M.STEP * M.STEPS, M.STEPS, (p) => p.x > x - 1 && p.x < x + 3 && Math.abs(p.y - y) < 3);
  for (const m of movers) if (m.tick) { const [x, y, r] = m.tick, far = r + 3.4; add(x - far, x + far, y - far, y + far, 12, 0, (p) => Math.abs(Math.hypot(p.x - x, p.y - y) - r) < 3.4); }
  for (const m of movers) if (m.ring) { const [x, y, w, h] = m.ring; add(x - w - 4, x + w + 4, y - h - 3, y + h + 3, m.period, 12, (p) => Math.abs(p.x - x) < w + 4 && Math.abs(p.y - y) < h + 3); }
  for (const [x, y, n, period] of vents) if (period) add(x - 3, x + 3, y - n, y, period, BINS, (p) => Math.abs(p.x - x) < 3 && p.y <= y && p.y > y - n);
  for (const m of [...movers.filter((q) => q.to && !q.ring && !q.nose), ...jellies]) { const x0 = Math.min(m.from[0], m.to[0]) - 4, x1 = Math.max(m.from[0], m.to[0]) + 4, y0 = Math.min(m.from[1], m.to[1]) - 3, y1 = Math.max(m.from[1], m.to[1]) + 3; add(x0, x1, y0, y1, m.period, BINS, (p) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1); }
  if (syrup && syrup.high !== syrup.low) for (const [x, y, w, h] of syrup.pools) add(x - 2, x + w + 2, y - 1, y + h + 0.1, syrup.period, BINS, (p) => p.x > x - 2 && p.x < x + w + 2 && p.y > y - 1 && p.y <= y + h + 0.1);
  return out;
}
/** Which moment is it, for whoever's near something that moves? -1: there's nothing near. */
function moment(s, p) {
  let list = PLACES.get(s.map); if (!list) PLACES.set(s.map, list = placesOf(s.map));
  for (const q of list) if (p.x > q.x0 && p.x < q.x1 && p.y > q.y0 && p.y < q.y1 && q.hit(p)) {
    const n = Math.floor(q.bins ? s.clock % q.period / q.period * q.bins : s.clock % q.period);
    return n < 0 ? 15 - n : n; // (below 0: a gear that turns backwards)
  }
  return -1;
}

/** In the middle of a jump or a fall, up and down mostly do nothing at all, so there's no need to try them. Is it like that
 * right now? 1: down makes no difference, 2: up doesn't, 3: neither does. (Every use of them in moveMe has to be in here.) */
const ROPE = '|T';
function idle(s) {
  const p = s.me, m = s.map;
  if (p.ground || p.rope || p.low || p.swim || p.hang || p.cling || p.bubble || p.faint || p.tube || p.slide || p.lift || p.zap || p.on != null || p.cart != null) return 0;
  if (m.tubes || m.membranes) return 0;
  if (ROPE.includes(N.tileAt(s, p.x, p.y - 0.05)) || ROPE.includes(N.tileAt(s, p.x, p.y - 0.9)) || ROPE.includes(N.tileAt(s, p.x, p.y + 0.05))) return 0;
  for (const [x, y, n] of m.vents) if (Math.abs(p.x - x - 0.5) < 1.2 && p.y < y + 1 && p.y > y - n - 1) return 0;
  if (p.pogo) return m.glider || (p.since < 0.2 && p.vy < 0) ? 0 : 2; // (a tap is only saved for the next bounce, and there was no bounce)
  return m.glider || !(p.cut || p.vy >= -4) ? 1 : 3; // (letting go of up early makes a little hop)
}
// (Everything you only get now and then, there from the start: when everyone's got the same parts it's a lot quicker.)
const EVERY = Object.fromEntries(['tickle', 'sink', 'odd', 'size', 'note', 'hoop', 'cling', 'slide', 'lift', 'zap', 'fuzz', 'pushing', 'crunch', 'oof'].map((k) => [k, undefined]));
// (The busiest bits of the search are little functions of their own: they get quick much sooner like that.)
const copy = (carts) => (carts.length ? carts.map((c) => ({ ...c })) : []);
function backTo(s, q) { s.me = { ...q.me }; s.carts = copy(q.carts); s.clock = q.clock; }
/** Hold those buttons for a moment. still: what idle has said so far; gives what's left of that. */
function hop(s, keys, still) {
  for (let k = 0; k < 9 && !s.me.bubble; k++) {
    if (still) still &= still === 4 ? (idle(s) ? 4 : 0) : idle(s);
    const vy = s.me.vy; s.clock += H;
    if (s.me.cart != null || s.me.push) N.moveCarts(s, H);
    if (!s.me.bubble) { N.moveMe(s, keys, H); if (s.map.pools) hotFoot(s); }
    if (s.me.vy < vy) still = 0; // (bounced)
  }
  return still;
}
function waitHere(s, keys, now) { for (let k = 0; k < 400 && (s.me.ground || s.me.swim) && moment(s, s.me) === now; k++) { s.clock += H; N.moveMe(s, keys, H); if (s.map.pools) hotFoot(s); } }
/** within: [top, bottom], for a tall map: only try things between those rows (going out of the top or bottom isn't being stuck).
 * across: [left, right], for a very wide one: stay between those (`over` says which ends you could get out of; there still
 * has to be a way back from everywhere).
 * until: stop as soon as this says so, given what it's got so far (a Map) and what it's flipped; there's no `stuck` then.
 * from: where to start ({ x, y } and so on). open: the doors that are. carts: false to leave them out. */
export function explore(from, open, { which = 0, carts: rolling = true, levers = {}, within = null, across = null, until = null } = {}) {
  const s = N.newNest(null, which);
  s.ants = []; s.me.safe = 0; Object.assign(s.levers, levers);
  for (const d of s.doors) d.open = open.includes(d.kind);
  for (const k of open) s.made[k] = true; const made = { ...s.made }, balls = [...s.balls], flips = new Set();
  if (s.queen) s.queen.x = -99;
  s.me = { ...EVERY, ...s.me, ...from, was: { up: false, pogo: false, down: false }, cart: null, off: null };
  // What makes two moments the same: where you are and how you're moving. Carts only
  // count when you're in one, or in the air next to one that rolls alongside.
  const half = (n) => Math.round(n * 2);
  const key = (p, carts, at = moment(s, p)) => {
    const c = p.cart != null ? carts[p.cart] : null;
    const flags = (p.ground ? 1 : 0) + (p.low ? 2 : 0) + (p.rope ? 4 : 0) + (p.pogo ? 8 : 0) + (p.was.up && (p.ground || p.cart != null) ? 16 : 0) + (p.was.down && s.map.tubes ? 512 : 0) + (p.dressed ? 32 : 0) + (p.tickle ? 1024 * Math.ceil(p.tickle * 3) : 0) + (p.push > 0 ? 64 : 0) + (p.push < 0 ? 128 : 0) + (p.swim ? 256 : 0) + (p.size ? 1e5 * (p.size + 2) : 0) + (p.cling ? 1e6 * (p.cling + 2) : 0) + (p.hoop != null ? 1e7 * (p.hoop + 1) : 0) + (p.odd ? 1e9 : 0) + (p.fuzz ? 2e9 : 0) + (p.note ? 3e9 * p.note : 0) + (p.sink ? 1e10 * (Math.floor(p.sink.d * (across ? 1 : 4)) + 2) : 0);
    if (p.tube) return `t${p.tube.i},${p.tube.dir},${Math.round(p.tube.d)}`;
    if (p.zap) return `z${p.zap.i},${p.zap.dir},${Math.round(p.zap.d)}`;
    if (p.lift) return `e${p.lift.i},${p.lift.to},${Math.round(p.lift.y)}`;
    if (p.slide) return `l${p.slide.i},${Math.round(p.slide.d * 2)},${p.was.up ? 1 : 0}`;
    if (p.hang) return `h${p.hang.x},${p.hang.y},${Math.floor(p.hang.t * 4)}`;
    const when = at < 0 ? '' : at;
    if (p.swim) return `s${Math.round(p.x)},${Math.round(p.y)},${Math.sign(Math.round(p.vx / 3))},${Math.sign(Math.round(p.vy / 3))},${when}`;
    if (c) return `c${p.cart},${c.way},${Math.round(c.d)},${c.st === 'idle' ? Math.floor(c.t * 9) : 'go'},${flags}`;
    const beside = p.push ? carts.map((o, i) => (s.map.tracks[i].pace && o.st === 'go' ? Math.round(o.d) : '')).join('/') : '';
    // (nearly always it all fits in one number, which is a lot quicker to look up than some words)
    const x = Math.round(p.x * (p.low ? 4 : 2)), y = half(p.y), vx = Math.round(p.vx / 3) + 16, vy = Math.round(p.vy / 5) + 16;
    if (flags < 1024 && p.off == null && !beside && x >= 0 && x < 8192 && y >= 0 && y < 4096 && vx >= 0 && vx < 32 && vy >= 0 && vy < 32 && at < 31) return ((((x * 4096 + y) * 32 + vx) * 32 + vy) * 1024 + flags) * 32 + at + 1;
    return `${Math.round(p.x * (p.low ? 4 : 2))},${half(p.y)},${Math.round(p.vx / 3)},${Math.round(p.vy / 5)},${flags},${p.off ?? ''},${beside},${when}`;
  };
  const parked = () => s.map.tracks?.map((tr) => {
    // On foot, every cart has had time to come: it's at whichever stop you're nearer.
    if (tr.crash || tr.pace) return { way: 0, d: 0, v: 0, dir: 0, st: 'idle', t: 0 };
    const far = ([x, y]) => Math.hypot(s.me.x - x, s.me.y - y), ends = tr.ways.map((w) => far(w[w.length - 1])), near = Math.min(...ends), way = ends.indexOf(near);
    return { way, d: near < far(tr.ways[0][0]) ? N.trackLong(tr.ways[way]) : 0, v: 0, dir: 0, st: 'idle', t: 0 };
  }) ?? [];
  s.carts = rolling ? parked() : [];
  let down = false; // (did it ever drop out of the bottom?)
  const over = new Set(), fell = new Set(), seen = new Map([[key(s.me, s.carts), 0]]), back = ways(), q = [{ me: { ...s.me }, carts: s.carts, clock: 0 }], spots = new Set(), got = new Map(), bumps = new Set();
  let done = false;
  for (let i = 0; i < q.length && !done; i++) {
    // (levers can be either way, so a cart about to set off tries every track)
    const c = q[i].carts[q[i].me.cart];
    if (c?.st === 'idle' && !c.d && !c.way) for (let way = 1; way < s.map.tracks[q[i].me.cart].ways.length; way++) {
      const carts = copy(q[i].carts); carts[q[i].me.cart].way = way;
      const id = key(q[i].me, carts), was = seen.get(id);
      if (was != null) { back.add(was, i); continue; }
      seen.set(id, q.length); back.add(q.length, i); q.push({ me: { ...q[i].me }, carts, clock: q[i].clock });
    }
    let noDown = 0, noUp = 0, away = false; // (which ways, left, right or neither, down or up turned out to make no difference)
    for (const keys of c ? RIDING : MOVES) {
      const way = keys.left ? 1 : keys.right ? 2 : 4, plain = !c && !keys.up && !keys.down && !keys.pogo; let still = plain ? 3 : keys === MOVES[6] && q[i].me.pogo && !q[i].me.was.pogo ? 4 : 0;
      if (keys.pogo && away) continue; // (off the pogo in mid-air: down did that already)
      if ((keys.down && noDown & way) || (keys.up && noUp & way)) continue; // (it'd be just the same as without)
      backTo(s, q[i]); s.crumbs = {}; // (a crumbly biscuit always lasts long enough to jump off)
      if (s.me.cart != null) for (const l of s.map.levers ?? []) if (s.map.tracks[s.me.cart].lever === l.kind) s.levers[l.kind] = s.carts[s.me.cart].way;
      still = hop(s, keys, still);
      if (still && !s.me.ground && !s.me.swim) { if (still & 1) noDown |= way; if (still & 2) noUp |= way; if (still & 4) away = true; }
      for (const e of s.events) if (e.type === 'caught') bumps.add(e.by); else if (e.type === 'made' && (['card', 'plate', 'jar', 'crease', 'dryer', 'bell'].includes(e.how))) flips.add(e.kind);
      if (s.map.balls || made !== s.made) { s.made = { ...made }; s.balls = [...balls]; }
      // Standing (or floating) about by something that moves: wait and see.
      const now = keys === MOVES[0] && (s.me.ground || s.me.swim) ? moment(s, s.me) : -1;
      if (now >= 0) waitHere(s, keys, now);
      s.events.length = 0;
      if (s.me.bubble) continue;
      if (within && (s.me.y > within[1] || s.me.y < within[0])) { fell.add(i); if (s.me.y > within[1]) down = true; continue; }
      if (across && (s.me.x < across[0] || s.me.x > across[1])) { over.add(s.me.x < across[0] ? 'left' : 'right'); continue; }
      const at = moment(s, s.me); if (at < 0) s.clock = 0;
      if (rolling && s.me.ground && s.me.cart == null) s.carts = parked();
      const id = key(s.me, s.carts, at), was = seen.get(id);
      if (was != null) { back.add(was, i); continue; }
      seen.set(id, q.length); back.add(q.length, i); q.push({ me: { ...s.me }, carts: s.carts, clock: s.clock });
      spots.add(`${Math.floor(s.me.x)},${Math.round(s.me.y)}`);
      s.nagged = { locked: -9, notYet: -9, gate: -9 }; s.keys.forEach((k) => { k.got = false; }); if (s.baby) s.baby.got = false;
      N.pickUp(s);
      for (const e of s.events) if (WANT.includes(e.type)) { const k = e.type === 'candy' ? `candy${e.id}` : e.type === 'key' || e.type === 'piece' || e.type === 'shard' ? e.kind : e.type === 'lantern' ? `lantern${s.lantern}` : e.type; if (!got.has(k)) got.set(k, { ...s.me }); }
      s.events.length = 0;
      if (until?.(got, flips)) { done = { ...s.me }; break; }
    }
  }
  if (done) return { got, flips, found: done };
  // Two buttons for you and your Echo Twin (you'd have to be quick), and stones that sing: you only have to get to them all.
  const stood = ([x, y]) => [-1, 0].some((d) => spots.has(`${Math.floor(x + 0.25) + d},${y}`)); for (const q of s.map.twins ?? []) if (stood(q.a) && stood(q.b)) flips.add(q.kind); for (const q of s.map.tunes ?? []) if (q.stones.every(stood)) flips.add(q.kind); if (s.map.duet?.keys.every(stood)) flips.add(s.map.duet.kind); for (const q of s.map.lenses ?? []) if (stood([q.x + 0.5, q.y])) flips.add(q.kind);
  // Where could you stand and never get back to where you began?
  const home = new Uint8Array(q.length), todo = [0];
  home[0] = 1; for (const i of fell) if (!home[i]) { home[i] = 1; todo.push(i); }
  while (todo.length) for (let e = back.last(todo.pop()); e >= 0; e = back.next(e)) { const j = back.from(e); if (!home[j]) { home[j] = 1; todo.push(j); } }
  const stuck = [...new Set(q.filter((o, i) => !home[i] && o.me.ground).map((o) => `${Math.floor(o.me.x)},${Math.round(o.me.y)}`))];
  return { got, flips, down, over, spots, bumps, stuck, states: q.length, cubes: s.cubes.filter((c) => !c.got) };
}
/** Explore, opening whatever there's a way to open, till there's nothing new: { all, open }. all is a whole search from the
 * start, with everything in open open (and nothing else to find).
 * On the way it saves going over the same ground: as soon as it finds how to open something, it opens it and carries on
 * from that very spot. here([x, y]): which part of the map to look for more in, while it's doing that. */
function openUp(from, which, more = {}, here = () => true) {
  const m = N.MAPS[which], keys = m.keys.map((k) => k[0]), open = [], news = (got, flips) => [...flips, ...keys.filter((k) => got.has(k))].filter((k) => !open.includes(k));
  const local = [...m.keys.filter((k) => here([k[1], k[2]])).map((k) => k[0]), ...W.makings(m).filter((q) => here([q.x ?? q.b?.[0] ?? q.a?.[0] ?? 0])).map((q) => q.kind)];
  const look = (at) => { const all = explore(at, open, { which, ...more, until: (got, flips) => news(got, flips).length > 0 }), found = news(all.got, all.flips); open.push(...found); return { all, found: found.length > 0 }; };
  for (;;) {
    let { all, found } = look(from); if (!found) return { all, open };
    while (all.found && local.some((k) => !open.includes(k))) { ({ all, found } = look(all.found)); if (!found) break; }
  }
}
/** Explore from the first lantern, make what can be made (and pick up the keys), and explore again, till there's
 * nothing new. Everything's got to be reachable by then, with no dead ends at any point. */
export function wholeWay(which, assert) {
  const m = N.MAPS[which], [x, y] = m.lanterns[0], from = { ...N.newNest(null, which).me, x: x + 0.5, y }, { all, open } = openUp(from, which);
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), k);
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
  return open;
}
/** Can you get to all of these from there? (It stops as soon as it has.) */
export function canGet(want, from, open, more = {}) {
  const some = explore(from, open, { ...more, until: (got) => want.every((k) => got.has(k)) });
  return want.every((k) => some.got.has(k));
}
/** The whole way, for one part of a map that's made of parts (feastmaps.js): everything in it from its first lantern, back again
 * from anywhere, and out of both ends. */
export function partWay(which, i, assert) {
  const m = N.MAPS[which], { x0, x1 } = m.parts[i], here = ([x]) => x >= x0 && x < x1, [x, y] = m.lanterns.find(here), last = i === m.parts.length - 1, from = { ...N.newNest(null, which).me, x: x + 0.5, y }, across = [Math.max(0, x0), Math.min(m.cols, x1)];
  const { all, open } = openUp(from, which, { across }, here);
  const want = [...m.candies.flatMap((q, n) => (here(q) ? [`candy${n}`] : [])), ...m.lanterns.flatMap((q, n) => (here(q) && n && q[0] !== x ? [`lantern${n}`] : [])), ...(here(m.baby) ? ['baby'] : [])];
  assert.deepEqual(want.filter((k) => !all.got.has(k)), [], 'can\'t get'); assert.deepEqual(all.cubes.filter((c) => here([c.x])).map((c) => [c.x, c.y]), [], 'sugar'); assert.deepEqual(all.stuck.filter((q) => { const at = Number(q.split(',')[0]); return at > x0 + 1 && at < x1 - 2; }), [], 'stuck'); // (right at the end, you may only just be able to run on out)
  if (i) assert.ok(all.over.has('left'), 'back to the part before'); if (last) assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); else assert.ok(all.over.has('right'), 'on to the next part');
  return { open, states: all.states };
}
