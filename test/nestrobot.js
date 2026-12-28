// A robot for the anthill's sneaking levels: it tries every kind of move from
// everywhere it can get to, on foot, in costume and in mine carts, to find out
// what the farmer can reach on his own feet. (Nobody else is about.)
import * as N from '../js/antlab/nest.js';
import * as M from '../js/antlab/nestmusic.js';

const H = 1 / 60;
const MOVES = [{}, { left: 1 }, { right: 1 }, { up: 1 }, { up: 1, left: 1 }, { up: 1, right: 1 }, { down: 1 }, { down: 1, left: 1 }, { down: 1, right: 1 }, { pogo: 1 }];
const RIDING = [{}, { down: 1 }, { up: 1 }, { up: 1, left: 1 }, { up: 1, right: 1 }];
const WANT = ['candy', 'key', 'piece', 'shard', 'baby', 'cube', 'lantern', 'locked', 'notYet', 'out'];

/** Things that go by the clock (sliding biscuits, the tide) only matter close by: which moment is it there? */
const BINS = 6;
function moment(s, p) {
  for (const m of (s.map.movers ?? [])) {
    if (m.swing) { const [x, y, long, far] = m.swing, w = Math.sin(far) * long; if (Math.abs(p.x - x) < w + 3 && p.y > y + long * Math.cos(far) - 5 && p.y < y + long + 3) return { period: m.period, bin: Math.floor(s.clock % m.period / m.period * 12) }; }
    if (m.rise && Math.abs(p.x - m.rise[0]) < 5 && p.y < m.rise[1] + 2 && p.y > m.rise[2] - 4) return { period: m.period, bin: Math.floor(s.clock % m.period / m.period * 12) };
    if (m.chime != null && Math.abs(p.x - m.from[0]) < 4.5 && Math.abs(p.y - m.from[1]) < 5.5) return { period: 8, bin: Math.floor(s.clock % 8) };
  }
  for (const [x, y] of s.map.prongs ?? []) if (p.x > x - 1.5 && p.x < x + 4.5 && Math.abs(p.y - y) < 3) return { period: M.BAR, bin: Math.floor(s.clock % M.BAR / M.BAR * BINS) };
  for (const [x, y] of s.map.pipes ?? []) if (p.x > x - 1 && p.x < x + 3 && Math.abs(p.y - y) < 3) return { period: M.STEP * M.STEPS, bin: Math.floor(s.clock % (M.STEP * M.STEPS) / M.STEP) };
  for (const m of s.map.movers ?? []) if (m.tick && Math.abs(Math.hypot(p.x - m.tick[0], p.y - m.tick[1]) - m.tick[2]) < 3.4) return { period: 12, bin: Math.floor(s.clock % 12) };
  const { movers = [], jellies = [], vents = [], syrup } = s.map;
  for (const m of movers) if (m.ring) { const [x, y, w, h] = m.ring; if (Math.abs(p.x - x) < w + 4 && Math.abs(p.y - y) < h + 3) return { period: m.period, bin: Math.floor(s.clock % m.period / m.period * 12) }; }
  for (const v of vents) if (v[3] && Math.abs(p.x - v[0]) < 3 && p.y <= v[1] && p.y > v[1] - v[2]) return { period: v[3], bin: Math.floor(s.clock % v[3] / v[3] * BINS) };
  for (const m of [...movers.filter((q) => q.to && !q.ring && !q.nose), ...jellies]) if (p.x > Math.min(m.from[0], m.to[0]) - 4 && p.x < Math.max(m.from[0], m.to[0]) + 4 && p.y > Math.min(m.from[1], m.to[1]) - 3 && p.y < Math.max(m.from[1], m.to[1]) + 3) return { period: m.period, bin: Math.floor(s.clock % m.period / m.period * BINS) };
  if (syrup && syrup.high !== syrup.low && syrup.pools.some(([x, y, w, h]) => p.x > x - 2 && p.x < x + w + 2 && p.y > y - 1 && p.y <= y + h + 0.1)) return { period: syrup.period, bin: Math.floor(s.clock % syrup.period / syrup.period * BINS) };
  return null;
}

/** within: [top, bottom], for a tall map: only try things between those rows (going out of the top or bottom isn't being stuck).
 * across: [left, right], for a very wide one: stay between those (`over` says which ends you could get out of; there still
 * has to be a way back from everywhere).
 * from: where to start ({ x, y } and so on). open: the doors that are. carts: false to leave them out. */
export function explore(from, open, { which = 0, carts: rolling = true, levers = {}, within = null, across = null } = {}) {
  const s = N.newNest(null, which);
  s.ants = []; s.me.safe = 0; Object.assign(s.levers, levers);
  for (const d of s.doors) d.open = open.includes(d.kind);
  for (const k of open) s.made[k] = true; const made = { ...s.made }, balls = [...s.balls], flips = new Set();
  if (s.queen) s.queen.x = -99;
  Object.assign(s.me, from, { was: {}, cart: null, off: null });
  // What makes two moments the same: where you are and how you're moving. Carts only
  // count when you're in one, or in the air next to one that rolls alongside.
  const half = (n) => Math.round(n * 2);
  const key = (p, carts) => {
    const c = p.cart != null ? carts[p.cart] : null;
    const flags = (p.ground ? 1 : 0) + (p.low ? 2 : 0) + (p.rope ? 4 : 0) + (p.pogo ? 8 : 0) + (p.was.up && (p.ground || p.cart != null) ? 16 : 0) + (p.was.down && s.map.tubes ? 512 : 0) + (p.dressed ? 32 : 0) + (p.tickle ? 1024 * Math.ceil(p.tickle * 3) : 0) + (p.push > 0 ? 64 : 0) + (p.push < 0 ? 128 : 0) + (p.swim ? 256 : 0) + (p.size ? 1e5 * (p.size + 2) : 0) + (p.cling ? 1e6 * (p.cling + 2) : 0) + (p.hoop != null ? 1e7 * (p.hoop + 1) : 0) + (p.odd ? 1e9 : 0) + (p.fuzz ? 2e9 : 0) + (p.note ? 3e9 * p.note : 0) + (p.sink ? 1e10 * (Math.floor(p.sink.d * (across ? 1 : 4)) + 2) : 0);
    if (p.tube) return `t${p.tube.i},${p.tube.dir},${Math.round(p.tube.d)}`;
    if (p.zap) return `z${p.zap.i},${p.zap.dir},${Math.round(p.zap.d)}`;
    if (p.lift) return `e${p.lift.i},${p.lift.to},${Math.round(p.lift.y)}`;
    if (p.slide) return `l${p.slide.i},${Math.round(p.slide.d * 2)},${p.was.up ? 1 : 0}`;
    if (p.hang) return `h${p.hang.x},${p.hang.y},${Math.floor(p.hang.t * 4)}`;
    const when = moment(s, p)?.bin ?? '';
    if (p.swim) return `s${Math.round(p.x)},${Math.round(p.y)},${Math.sign(Math.round(p.vx / 3))},${Math.sign(Math.round(p.vy / 3))},${when}`;
    if (c) return `c${p.cart},${c.way},${Math.round(c.d)},${c.st === 'idle' ? Math.floor(c.t * 9) : 'go'},${flags}`;
    const beside = p.push ? carts.map((o, i) => (s.map.tracks[i].pace && o.st === 'go' ? Math.round(o.d) : '')).join('/') : '';
    return `${Math.round(p.x * (p.low ? 4 : 2))},${half(p.y)},${Math.round(p.vx / 3)},${Math.round(p.vy / 5)},${flags},${p.off ?? ''},${beside},${when}`;
  };
  const parked = () => s.map.tracks?.map((tr) => {
    // On foot, every cart has had time to come: it's at whichever stop you're nearer.
    if (tr.crash || tr.pace) return { way: 0, d: 0, v: 0, dir: 0, st: 'idle', t: 0 };
    const far = ([x, y]) => Math.hypot(s.me.x - x, s.me.y - y), ends = tr.ways.map((w) => far(w[w.length - 1])), near = Math.min(...ends), way = ends.indexOf(near);
    return { way, d: near < far(tr.ways[0][0]) ? N.trackLong(tr.ways[way]) : 0, v: 0, dir: 0, st: 'idle', t: 0 };
  }) ?? [];
  const copy = (carts) => carts.map((c) => ({ ...c }));
  s.carts = rolling ? parked() : [];
  let down = false; // (did it ever drop out of the bottom?)
  const over = new Set(), fell = new Set(), seen = new Map([[key(s.me, s.carts), 0]]), back = [[]], q = [{ me: { ...s.me }, carts: s.carts, clock: 0 }], spots = new Set(), got = new Map(), bumps = new Set();
  for (let i = 0; i < q.length; i++) {
    // (levers can be either way, so a cart about to set off tries every track)
    const c = q[i].carts[q[i].me.cart];
    if (c?.st === 'idle' && !c.d && !c.way) for (let way = 1; way < s.map.tracks[q[i].me.cart].ways.length; way++) {
      const carts = copy(q[i].carts); carts[q[i].me.cart].way = way;
      const id = key(q[i].me, carts), was = seen.get(id);
      if (was != null) { back[was].push(i); continue; }
      seen.set(id, q.length); back.push([i]); q.push({ me: { ...q[i].me }, carts, clock: q[i].clock });
    }
    for (const keys of c ? RIDING : MOVES) {
      s.me = { ...q[i].me }; s.carts = copy(q[i].carts); s.clock = q[i].clock; s.crumbs = {}; // (a crumbly biscuit always lasts long enough to jump off)
      if (s.me.cart != null) for (const l of s.map.levers ?? []) if (s.map.tracks[s.me.cart].lever === l.kind) s.levers[l.kind] = s.carts[s.me.cart].way;
      for (let k = 0; k < 9 && !s.me.bubble; k++) { s.clock += H; if (s.me.cart != null || s.me.push) N.moveCarts(s, H); if (!s.me.bubble) N.moveMe(s, keys, H); }
      for (const e of s.events) if (e.type === 'caught') bumps.add(e.by); else if (e.type === 'made' && (['card', 'plate', 'jar', 'crease', 'dryer', 'bell'].includes(e.how))) flips.add(e.kind);
      s.made = { ...made }; s.balls = [...balls];
      // Standing (or floating) about by something that moves: wait and see.
      const now = keys === MOVES[0] && (s.me.ground || s.me.swim) && moment(s, s.me);
      if (now) for (let k = 0; k < 400 && (s.me.ground || s.me.swim) && moment(s, s.me)?.bin === now.bin; k++) { s.clock += H; N.moveMe(s, keys, H); }
      s.events.length = 0;
      if (s.me.bubble) continue;
      if (within && (s.me.y > within[1] || s.me.y < within[0])) { fell.add(i); if (s.me.y > within[1]) down = true; continue; }
      if (across && (s.me.x < across[0] || s.me.x > across[1])) { over.add(s.me.x < across[0] ? 'left' : 'right'); continue; }
      if (!moment(s, s.me)) s.clock = 0;
      if (rolling && s.me.ground && s.me.cart == null) s.carts = parked();
      const id = key(s.me, s.carts), was = seen.get(id);
      if (was != null) { back[was].push(i); continue; }
      seen.set(id, q.length); back.push([i]); q.push({ me: { ...s.me }, carts: s.carts, clock: s.clock });
      spots.add(`${Math.floor(s.me.x)},${Math.round(s.me.y)}`);
      s.nagged = { locked: -9, notYet: -9, gate: -9 }; s.keys.forEach((k) => { k.got = false; }); if (s.baby) s.baby.got = false;
      N.pickUp(s);
      for (const e of s.events) if (WANT.includes(e.type)) { const k = e.type === 'candy' ? `candy${e.id}` : e.type === 'key' || e.type === 'piece' || e.type === 'shard' ? e.kind : e.type === 'lantern' ? `lantern${s.lantern}` : e.type; if (!got.has(k)) got.set(k, { ...s.me }); }
      s.events.length = 0;
    }
  }
  // Two buttons for you and your Echo Twin (you'd have to be quick), and stones that sing: you only have to get to them all.
  const stood = ([x, y]) => [-1, 0].some((d) => spots.has(`${Math.floor(x + 0.25) + d},${y}`)); for (const q of s.map.twins ?? []) if (stood(q.a) && stood(q.b)) flips.add(q.kind); for (const q of s.map.tunes ?? []) if (q.stones.every(stood)) flips.add(q.kind); if (s.map.duet?.keys.every(stood)) flips.add(s.map.duet.kind); for (const q of s.map.lenses ?? []) if (stood([q.x + 0.5, q.y])) flips.add(q.kind);
  // Where could you stand and never get back to where you began?
  const home = new Uint8Array(q.length), todo = [0];
  home[0] = 1; for (const i of fell) if (!home[i]) { home[i] = 1; todo.push(i); }
  while (todo.length) for (const j of back[todo.pop()]) if (!home[j]) { home[j] = 1; todo.push(j); }
  const stuck = [...new Set(q.filter((o, i) => !home[i] && o.me.ground).map((o) => `${Math.floor(o.me.x)},${Math.round(o.me.y)}`))];
  return { got, flips, down, over, spots, bumps, stuck, states: q.length, cubes: s.cubes.filter((c) => !c.got) };
}
/** Explore from the first lantern, make what can be made (and pick up the keys), and explore again, till there's
 * nothing new. Everything's got to be reachable by then, with no dead ends at any point. */
export function wholeWay(which, assert) {
  const m = N.MAPS[which], [x, y] = m.lanterns[0]; let open = [];
  for (;;) {
    const all = explore({ ...N.newNest(null, which).me, x: x + 0.5, y }, open, { which });
    const more = [...all.flips, ...m.keys.map((k) => k[0]).filter((k) => all.got.has(k))].filter((k) => !open.includes(k));
    if (more.length) { open = [...open, ...more]; continue; }
    for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), k);
    assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
    return open;
  }
}
/** The same, for one part of a map that's made of parts (feastmaps.js): everything in it from its first lantern, back again
 * from anywhere, and out of both ends. */
export function partWay(which, i, assert) {
  const m = N.MAPS[which], { x0, x1 } = m.parts[i], here = ([x]) => x >= x0 && x < x1, [x, y] = m.lanterns.find(here), last = i === m.parts.length - 1; let open = [];
  for (;;) {
    const all = explore({ ...N.newNest(null, which).me, x: x + 0.5, y }, open, { which, across: [Math.max(0, x0), Math.min(m.cols, x1)] });
    const more = [...all.flips, ...m.keys.map((k) => k[0]).filter((k) => all.got.has(k))].filter((k) => !open.includes(k));
    if (more.length) { open = [...open, ...more]; continue; }
    const want = [...m.candies.flatMap((q, n) => (here(q) ? [`candy${n}`] : [])), ...m.lanterns.flatMap((q, n) => (here(q) && n && q[0] !== x ? [`lantern${n}`] : [])), ...(here(m.baby) ? ['baby'] : [])];
    assert.deepEqual(want.filter((k) => !all.got.has(k)), [], 'can\'t get'); assert.deepEqual(all.cubes.filter((c) => here([c.x])).map((c) => [c.x, c.y]), [], 'sugar'); assert.deepEqual(all.stuck.filter((q) => { const at = Number(q.split(',')[0]); return at > x0 + 1 && at < x1 - 2; }), [], 'stuck'); // (right at the end, you may only just be able to run on out)
    if (i) assert.ok(all.over.has('left'), 'back to the part before'); if (last) assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); else assert.ok(all.over.has('right'), 'on to the next part');
    return { open, states: all.states };
  }
}
