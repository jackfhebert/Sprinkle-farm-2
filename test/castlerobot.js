// A robot for the Dragon Castles: it tries every kind of run and jump from everywhere it can get to, with no hat on and nobody else
// about, to find out what the farmer can reach, and whether there's anywhere he could get stuck.
import * as C from '../js/antlab/castle.js';

const H = 1 / 60, hold = (...n) => ({ left: n.includes('left'), right: n.includes('right'), up: n.includes('up'), down: n.includes('down'), pogo: false });
const MOVES = [hold(), hold('left'), hold('right'), hold('up'), hold('up', 'left'), hold('up', 'right')], WINGS = [hold(), hold('left'), hold('right'), hold('up'), hold('down'), hold('left', 'up'), hold('left', 'down')];
/** Everywhere you can get to from there. key, open: is the door (and the gate) open? */
function explore(map, which, from, { key = false } = {}) {
  const s = C.newCastle(map, which); s.foes = []; s.boss = null; s.open = true; s.key = key; s.me.hat = false; s.tiles = s.tiles.map((q) => ({ S: ' ', B: '=', P: 'U', '?': 'U' })[q] ?? q); Object.assign(s.me, from);
  const near = (p) => map.movers.findIndex((q) => (q.ring ? Math.abs(p.x - q.ring[0]) < q.ring[2] + 3 : p.x > Math.min(q.from[0], q.to[0]) - 4 && p.x < Math.max(q.from[0], q.to[0]) + 4) && Math.abs(p.y - (q.ring ? q.ring[1] : (q.from[1] + q.to[1]) / 2)) < 9);
  const id = (p) => { const i = near(p), q = map.movers[i], n = q ? 1 + Math.floor((s.clock % q.period) / q.period * 8) : 0; if (!q) s.clock = 0; return p.mode === 'fly' ? `f${Math.round(p.x)},${Math.round(p.y)},${Math.round(p.vx / 4)},${Math.round(p.vy / 4)}` : (((((Math.round(p.x * 2) * 256 + Math.round(p.y * 2) + 16) * 16 + Math.round(p.vx / 4) + 8) * 16 + Math.round(p.vy / 6) + 8) * 16 + n) * 32) + (p.ground ? 1 : 0) + (p.g < 0 ? 2 : 0) + (p.was.up && p.ground ? 4 : 0) + (p.rush > 0.6 ? 8 : 0) + (p.cut ? 16 : 0); };
  const seen = new Map([[id(s.me), 0]]), q = [{ me: { ...s.me }, clock: 0, zone: s.zone }], back = [[]], home = new Set([0]), got = new Set(), fell = new Set(), ends = new Set(); s.zone = from.zone ?? 0; q[0].zone = s.zone;
  for (let i = 0; i < q.length; i++) {
    if (q[i].end) continue;
    for (const keys of q[i].me.mode === 'fly' ? WINGS : MOVES) {
      s.me = { ...q[i].me, was: q[i].me.was }; s.clock = q[i].clock; s.zone = q[i].zone; s.phase = 'play'; s.crumbs = {}; s.left = q[i].left;
      const fly = s.me.mode === 'fly', frames = fly ? 15 : keys === MOVES[0] && s.me.ground ? 20 : 8;
      for (let k = 0; k < frames && !s.me.back && s.phase === 'play'; k++) {
        s.clock += H; if (s.me.mode === 'fly') C.flyMe(s, keys, H); else C.runMe(s, keys, H);
        const z = map.zones[s.zone]; if (z && s.me.x >= z.x && !(z.y != null && s.me.y > z.y)) { s.zone++; s.me.mode = z.to; s.me.on = null; s.me.vx = Math.min(s.me.vx, 4); if (z.to === 'run') { s.me.vy = -5; s.me.cut = true; s.me.rush = 0; s.left = z.x; } else s.left = null; s.me.was = { up: true }; }
        s.got.fill(false); s.sweets.fill(true); s.flag = 0; if (!key) s.key = false; C.pickUp(s); s.got.forEach((g, n) => { if (g) got.add(`crumpet${n}`); }); if (s.key && !key) { got.add('key'); got.at ??= { ...s.me }; s.key = false; }
      }
      s.events.length = 0; if (s.me.back) { fell.add(i); continue; }
      const end = s.phase === 'out', k = id(s.me), was = seen.get(k); if (end) { got.add('end'); ends.add(i); continue; }
      if (was != null) { back[was].push(i); continue; }
      seen.set(k, q.length); back.push([i]); q.push({ me: { ...s.me }, clock: s.clock, zone: s.zone, left: s.left });
    }
  }
  // Could he get to the end (or the key) from everywhere he can stand?
  const good = new Uint8Array(q.length), todo = [...ends]; for (const i of todo) good[i] = 1; while (todo.length) for (const j of back[todo.pop()]) if (!good[j]) { good[j] = 1; todo.push(j); }
  const fine = new Set(), stand = new Map(), where = (o) => `${Math.floor(o.me.x)},${Math.round(o.me.y)}`; q.forEach((o, i) => { if (good[i]) { const c = Math.floor(o.me.x), r = Math.round(o.me.y); for (const d of [-1, 0, 1]) fine.add(`${c + d},${r}`); } else if (o.me.ground && o.me.mode === 'run') stand.set(where(o), i); });
  const stuck = [...stand.keys()].filter((k) => !fine.has(k)); // (by place, give or take a step: he can always walk a step and try again)
  return { got, stuck, states: q.length };
}
/** The whole level, to the end, with every golden crumpet, from the start. */
export function wholeCastle(map, which, assert) {
  const s = C.newCastle(map, which), from = { ...s.me }; let all = { got: new Set() }, states = 0;
  if (map.key) { all = explore(map, which, from); states += all.states; assert.ok(all.got.has('key'), 'the key'); assert.ok(!all.got.has('end'), 'not without the key'); }
  const rest = explore(map, which, from, { key: true }); states += rest.states; assert.ok(rest.got.has('end'), 'the end');
  for (let i = 0; i < 3; i++) assert.ok(rest.got.has(`crumpet${i}`) || all.got.has(`crumpet${i}`), `crumpet ${i}`);
  // (somewhere you can only get out of by falling off is all right: you float back to a flag)
  assert.deepEqual(rest.stuck, [], 'stuck'); return states;
}
