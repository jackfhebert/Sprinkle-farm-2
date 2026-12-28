// Sugar Ants, Arc 3: The Saltwater Postal Service (js/antlab/arc3.js, tide.js, tideart.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as T from '../js/antlab/tide.js';
import { ARC3 } from '../js/antlab/arc3.js';
import { callOut } from '../js/antlab/names.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const level = (name) => R.LEVELS.findIndex((L) => L.name === name);
const FIRST = level('Harbor of Stamps');
const round = (name, more = {}) => { const s = R.newRound(level(name), { flipX: false, flipY: false }); s.level = { ...s.level, ...more }; return s; };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && s.phase === 'wave' && !until(ev); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
const has = (type) => (ev) => ev.some((e) => e.type === type);
/** Send a wave with only these in it (and no trouble from towers). */
const send = (s, kinds, wave = 1, route = 0) => { s.wave = wave - 1; R.sendWave(s); s.queue = kinds.map((kind, i) => ({ kind, at: i * 0.1, route })); R.step(s, 1 / 30); R.takeEvents(s); return s.ants[0]; };
const put = (s, kind, x, y, lvl = 1) => { const t = { id: 900 + s.towers.length, kind, c: -1, r: -1, x, y, level: lvl, cool: 0, aim: 0, spent: 0 }; s.towers.push(t); return t; };
const beside = (s, kind, d, off = 45) => { const p = R.pointAt(s, d, 0); return put(s, kind, p.x - p.dy * off, p.y + p.dx * off); };
const TOUGH = { tough: 100 };

test('the arc comes straight after The Burglar\'s Attic, in the story\'s order', () => {
  assert.deepEqual(ARC3.map((L) => L.name), ['Harbor of Stamps', 'Low Tide, High Mail', 'The Giggling Reef', 'Express Delivery', 'Taffybeard\'s Detour', 'Bubble-Sub Blockade', 'Kraken Mail Sorting', 'Cold Snap Message', 'Scylla\'s Six Docks', 'The Soggy Blueprint', 'The Six-Headed Harbor']);
  assert.deepEqual(ARC3.map((_, i) => R.pageOf(FIRST + i) + 1), ARC3.map((_, i) => 153 + i));
  assert.ok(ARC3.every((L) => L.sea && L.foes && L.start && L.outro));
});

test('every level has its own towers, none is in more than half of them, and all ten new ones turn up', () => {
  const only = ARC3.map((L) => [...L.only, ...(L.bottle?.kinds ?? [])]), count = {};
  for (const k of only.flatMap((o) => [...new Set(o)])) count[k] = (count[k] ?? 0) + 1;
  for (const [k, n] of Object.entries(count)) assert.ok(n <= only.length / 2, `${k}: ${n}`);
  assert.equal(new Set(ARC3.map((L) => [...L.only].sort().join())).size, ARC3.length);
  for (const k of R.TOWER_KINDS.filter(T.isSeaTower)) assert.ok(count[k], k);
  assert.equal(R.TOWER_KINDS.filter(T.isSeaTower).length, 10);
});

test('floating towers go on the water, everything else on land, and there\'s room for both', () => {
  for (const [i, L] of ARC3.entries()) for (const tall of [false, true]) {
    const s = R.newRound(FIRST + i, { tall, seed: 5 });
    let wet = 0, dry = 0;
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
      if (T.isFlat(s, c, r)) continue;
      const floats = R.canBuildHere(s, c, r, 'buoy'), stands = R.canBuildHere(s, c, r, 'octo');
      assert.ok(!(floats && stands), L.name); wet += floats; dry += stands;
      if (stands) assert.ok(T.isLand(s, c, r));
    }
    assert.ok(wet >= 20 && dry >= 8, `${L.name}: ${wet} ${dry}`);
  }
});

test('the tide: mud is dry on odd waves; when it floods, only floating towers work', () => {
  const s = round('Low Tide, High Mail', TOUGH), [c, r] = [...s.flats][0].split(',').map(Number);
  assert.ok(T.lowTide(s) && R.canBuildHere(s, c, r, 'spinner') && R.canBuildHere(s, c, r, 'buoy'));
  s.sugar = 200;
  const dry = R.build(s, 'spinner', c, r), wet = R.build(s, 'buoy', c, r + 1);
  assert.ok(dry && wet && !T.soggy(s, dry) && T.sandbag(s, wet)); assert.equal(T.bob(s, wet), 1);
  s.wave = 1; // (the next one's a flood)
  assert.ok(!T.lowTide(s) && T.soggy(s, dry) && !T.soggy(s, wet) && !T.sandbag(s, wet));
  assert.ok(!R.canBuildHere(s, c + 1, r, 'spinner') && R.canBuildHere(s, c + 1, r, 'buoy'));
  assert.ok(ARC3[1].waves.every((w, i) => w.every((g) => g[3] === (i % 2 ? 0 : 1))), 'they only walk on the mud when it\'s dry');
});

test('a buoy\'s reach goes up and down with the waves', () => {
  const s = round('Harbor of Stamps'), t = put(s, 'buoy', 100, 100), seen = [];
  for (let i = 0; i < 80; i++) { s.time = i / 10; seen.push(R.reach(s, t)); }
  assert.ok(Math.max(...seen) > R.TOWERS.buoy.range * 1.2 && Math.min(...seen) < R.TOWERS.buoy.range * 0.8);
});

test('three stamps and it\'s returned to sender, once', () => {
  const s = round('Harbor of Stamps', TOUGH), a = send(s, ['crab']), t = beside(s, 'octo', 260);
  let far = 0; const ev = run(s, 20, (e) => { far = Math.max(far, a.d); return has('returned')(e); });
  assert.ok(has('returned')(ev)); assert.equal(a.stamps, 3); assert.ok(a.d < far - 100);
  t.cool = 0; assert.ok(!has('returned')(run(s, 12)));
});

test('barnacles shrug off splashes, till a Kraken hugs the shell off; and nobody\'s hugged for ever', () => {
  const s = round('Kraken Mail Sorting', { ...TOUGH, sort: null }); s.sort = null; const a = send(s, ['barnacle']);
  assert.ok(T.soak(a, 10, 'fizz') < 3 && T.soak(a, 10) === 10);
  for (let i = 0; i < 4; i++) beside(s, 'anchor', 120 + i * 10);
  assert.ok(has('hugged')(run(s, 12, has('hugged')))); assert.ok(a.bare && a.hugged > 0 && T.soak(a, 10, 'fizz') === 10 * T.HUG_HURT);
  const d = a.d; run(s, 9); assert.ok(a.d > d + 60);
});

test('bees dive under the lily pads, and only a lighthouse finds them there', () => {
  const s = round('The Giggling Reef', TOUGH), a = send(s, ['kelpbee']);
  run(s, 12, () => T.sunk(a)); assert.ok(T.sunk(a) && R.isUnder(s, a));
  const p = R.antAt(s, a); assert.ok(s.pads.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < T.PAD_WIDE));
  const hp = a.hp; put(s, 'lollipop', p.x + 40, p.y); R.step(s, 1 / 30); assert.ok(!s.shots.length && a.hp === hp);
  put(s, 'lighthouse', p.x + 30, p.y); a.busy = 9;
  assert.ok(has('spotted')(run(s, 6, has('spotted')))); assert.ok(!T.sunk(a));
});

test('gulls fly straight at the candy, and a loud noise makes them drop it', () => {
  const s = round('Express Delivery', TOUGH); send(s, ['gull', 'gull']); const a = s.ants[0];
  assert.ok(s.path.routes[a.route].air);
  const ev = run(s, 30, () => a.carry > 0); assert.ok(has('grab')(ev)); const had = s.candies, p = R.antAt(s, a);
  put(s, 'horn', p.x, p.y); R.step(s, 1 / 30);
  assert.ok(!a.carry && a.scared && a.dir < 0); assert.ok(s.candies > had);
  for (const rt of s.path.routes.filter((q) => q.air)) assert.ok(rt.length > 300, 'nobody starts on top of the candy');
});

test('the barge sails up and down, whoever reaches it gets a candy, and barnacles slow it down', () => {
  const s = round('Express Delivery', TOUGH); send(s, ['barnacle']);
  assert.equal(s.basket, s.barge); const xs = []; let ev = [];
  for (let i = 0; i < 60; i++) { ev.push(...run(s, 1)); xs.push(s.barge.d); }
  assert.ok(Math.max(...xs) <= s.barge.to && Math.min(...xs) >= s.barge.from && Math.max(...xs) - Math.min(...xs) > 60);
  assert.ok(has('grab')(ev) && has('weighed')(ev));
});

test('Captain Taffybeard fires at your flag, and keeps to his lane', () => {
  const s = round('Taffybeard\'s Detour', TOUGH), a = send(s, ['barnacle', 'barnacle']);
  run(s, 6); const p = R.antAt(s, a), hp = a.hp; a.busy = 60;
  assert.ok(T.placeFlag(s, p.x, p.y)); assert.ok(has('shellPop')(run(s, 40, has('shellPop')))); assert.ok(a.hp < hp);
  assert.ok(!R.canBuildHere(s, 5, 5, 'buoy')); assert.ok(s.galleon.x >= s.galleon.a.x && s.galleon.x <= s.galleon.b.x);
});

test('a jellyfish freezes a tower for a moment, once; a bubble-sub spills two tiny ants', () => {
  const s = round('Bubble-Sub Blockade', TOUGH), a = send(s, ['jellyfish']), t = beside(s, 'cannon', 100);
  const ev = run(s, 20); assert.equal(ev.filter((e) => e.type === 'iced').length, 1); assert.ok(!t.dazed && a.met.has(t.id));
  const q = round('Bubble-Sub Blockade'), b = send(q, ['bubblesub']); run(q, 3); R.hurtAnt(q, b, 1e6);
  assert.deepEqual(q.ants.map((o) => o.kind), ['tiny', 'tiny']);
});

test('the Kraken\'s mail: the right dock pays, a wrong one sends it round again, three right is a hug', () => {
  const s = round('Kraken Mail Sorting', TOUGH), a = send(s, ['barnacle']), q = s.sort, dock = (c) => q.docks.find((d) => d.color === c);
  assert.equal(T.postTo(s, dock(0)), false, 'no letters yet');
  run(s, T.LETTER_EVERY + 0.5); assert.equal(q.held.length, 1);
  q.held = [0, 1, 2, 0]; const had = s.sugar;
  assert.equal(T.postTo(s, dock(2)), 'wrong'); assert.deepEqual(q.held, [1, 2, 0, 0]); assert.equal(s.sugar, had);
  for (const c of [1, 2, 0]) assert.equal(T.postTo(s, dock(c)), 'right');
  assert.equal(s.sugar, had + 3 * T.LETTER_PAYS); assert.ok(a.hugged > 0 && a.busy > 0 && has('bigHug')(R.takeEvents(s)));
  const was = q.docks.map((d) => d.slot); run(s, T.DOCKS_MOVE + 1); assert.notDeepEqual(q.docks.map((d) => d.slot), was);
  assert.equal(new Set(q.docks.map((d) => d.slot)).size, 3);
});

test('the bottle: old towers are sold back in full, and now you warm them up instead', () => {
  const s = round('Cold Snap Message'); s.sugar = 200;
  assert.ok(!R.towerKinds(s).includes('cocoa'));
  R.autoBuild(s); const all = s.sugar + s.towers.reduce((n, t) => n + t.spent, 0); s.wave = 2; R.sendWave(s); s.queue = [];
  const got = s.sugar, ev = run(s, 2); assert.ok(has('bottle')(ev) && s.told);
  assert.equal(s.towers.length, 0); assert.ok(s.sugar >= all - got + got + s.level.bottle.gift);
  assert.deepEqual(R.towerKinds(s), s.level.bottle.kinds);
  const a = send(s, ['barnacle'], 4); assert.ok(a.cold);
  const hp = a.hp; R.hurtAnt(s, a, 1e6); assert.equal(a.hp, hp, 'nobody can pop it');
  const b = s.sugar; for (const d of [150, 200, 250]) beside(s, 'cocoa', d); assert.ok(has('thawed')(run(s, 40, has('thawed')))); assert.ok(s.sugar > b); assert.equal(s.stolen, 0);
  assert.match(callOut(s, 'barnacle', true).text, /cocoa/);
});

test('a head sneezes when it\'s tickled: whoever is on it flies back, and the others wait', () => {
  const s = round('Scylla\'s Six Docks', TOUGH), a = send(s, ['crab', 'crab']), h = s.heads[0];
  run(s, 30, () => Math.hypot(R.antAt(s, a).x - h.x, R.antAt(s, a).y - h.y) < 24);
  const d = a.d; assert.ok(T.sneeze(s, 0)); assert.ok(!T.sneeze(s, 0), 'its nose needs a rest'); assert.ok(a.d < d - 80);
  run(s, T.SNEEZE_SECS - 0.4); assert.ok(a.d < d - 20, 'waiting at the edge'); run(s, 4); assert.ok(a.d > d);
});

test('Charybdis turns the rafts, towers on them too, and burps the mailbag up till you pull it out', () => {
  const s = round('The Six-Headed Harbor', TOUGH); s.sugar = 300;
  assert.ok(!R.canBuildHere(s, s.whirl.c, s.whirl.r, 'buoy')); const t = R.build(s, 'octo', T.RAFT, 0); assert.ok(t); assert.ok(!R.build(s, 'octo', T.RAFT + T.RAFTS, 0));
  assert.equal(T.raftAt(s, t.x, t.y), 0); const at = { x: t.x, y: t.y };
  send(s, ['barnacle'], 4); s.ants[0].busy = 90;
  assert.ok(has('bag')(run(s, 8))); assert.ok(Math.hypot(t.x - at.x, t.y - at.y) > 20); assert.ok(Math.abs(Math.hypot(t.x - s.whirl.x, t.y - s.whirl.y) - T.RAFT_OUT) < 1);
  assert.ok(has('bagSank')(run(s, T.BAG_SECS + 1))); s.bagWave = 0; run(s, 1); assert.ok(s.bag);
  const had = s.sugar; for (let i = 0; i < T.BAG_PULLS; i++) assert.ok(T.pullBag(s)); assert.equal(s.sugar, had + T.BAG_PAYS); assert.ok(!T.pullBag(s));
  assert.equal(s.baskets.length, 3); assert.equal(s.piles.reduce((n, q) => n + q), R.CANDIES);
});

test('straws spin them, clams pay pearls, bubbles float them back, and a quiet Post-Cannon posts mail', () => {
  const s = round('Express Delivery', { ...TOUGH, barge: null }), a = send(s, ['crab']); s.barge = null; beside(s, 'swirl', 150);
  assert.ok(has('whirled')(run(s, 10, has('whirled')))); assert.ok(a.whirl > 0 && a.busy > 0);
  const c = round('Taffybeard\'s Detour', TOUGH), b = send(c, ['crab']); beside(c, 'clam', 150); const had = c.sugar;
  assert.ok(has('pearl')(run(c, 10, has('pearl')))); assert.ok(c.sugar > had && b.hp < b.max);
  c.towers = []; beside(c, 'bubble', 300); let far = 0; run(c, 15, (e) => { far = Math.max(far, b.d); return has('blown')(e); }); assert.ok(b.d < far - 50);
  const q = round('Express Delivery', TOUGH), g = send(q, ['crab']); g.busy = 90; const gun = put(q, 'postcannon', 0, 540); const n = q.sugar;
  const ev = run(q, 40); assert.equal(ev.filter((e) => e.type === 'tube').length, T.TUBES); assert.equal(gun.left, 0); assert.ok(q.sugar > n);
});

test('lightning shows everybody under the water', () => {
  const s = round('The Soggy Blueprint', TOUGH), a = send(s, ['kelpdigger']);
  s.waveT = 2; R.step(s, 1 / 30); a.shown = 0; run(s, 0.2); assert.ok(T.sunk(a)); run(s, 6, () => s.flash); run(s, 0.1); assert.ok(!T.sunk(a));
});

test('every level can be won by the robot, but not by doing nothing', () => {
  for (const i of ARC3.keys()) {
    const play = (build) => { const s = R.newRound(FIRST + i, { seed: 3 }); while (s.phase === 'build') { if (build) R.autoBuild(s); R.sendWave(s); run(s, 400); if (s.phase === 'wave') break; } return s.phase; };
    assert.equal(play(false), 'lost', `${ARC3[i].name}: doing nothing`);
    assert.equal(play(true), 'won', ARC3[i].name);
  }
});

test('everything draws: every level, every swimmer, every tower, in every mood', () => {
  const kinds = Object.keys(R.ANTS).filter((k) => R.ANTS[k].sea); assert.equal(kinds.length, 8);
  for (const [i, L] of ARC3.entries()) {
    const s = R.newRound(FIRST + i, { seed: 2, tall: i % 2 === 1 }), scene = createScene(), ctx = fakeCtx(); s.level = { ...s.level, tough: 50 };
    s.sugar = 400; R.autoBuild(s); send(s, [...kinds, 'tiny'], L.cold?.from ?? 1); s.told = Boolean(L.bottle);
    if (s.galleon) T.placeFlag(s, 200, 200); if (s.sort) s.sort.held = [0, 1, 2]; if (s.whirl) s.bag = { x: s.whirl.x, y: s.whirl.y, pulls: 2, t: 9 };
    for (const [n, t] of s.towers.entries()) t.dazed = t.iced = n % 2 ? 1 : 0;
    s.rafts.push({ x: 90, y: 90, kind: 'crab', t: 1, way: 1 }); s.tubes.push({ x: 90, y: 90, tx: 0, ty: 0, t: 0.3 }); (s.shells ??= []).push({ x0: 0, y0: 0, x: 90, y: 90, t: 0.3 });
    for (let k = 0; k < 20; k++) { R.step(s, 0.4); if (s.heads && k === 9) T.sneeze(s, 0); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(0.1); scene.draw(ctx, s, 900, 620, k * 400); }
    for (const kind of L.only) { scene.picked = kind; scene.hover = { c: 5, r: 5 }; scene.draw(ctx, s, 900, 620, 9000); }
    if (s.whirl) { const p = scene.toScreen(T.raftPoint(s, 1).x, T.raftPoint(s, 1).y); assert.deepEqual(scene.toCell(p.x, p.y), [T.RAFT + 1, 0]); scene.hover = { c: T.RAFT + 1, r: 0 }; scene.draw(ctx, s, 900, 620, 9000); }
  }
});
