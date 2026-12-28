// Sugar Ants, Arc 2: The Midnight Tailors (js/antlab/arc2.js, night.js, nightart.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as N from '../js/antlab/night.js';
import { ARC2 } from '../js/antlab/arc2.js';
import { callOut } from '../js/antlab/names.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const level = (name) => R.LEVELS.findIndex((L) => L.name === name);
const FIRST = level('Rustles in the Rye');
const round = (name, more = {}) => { const s = R.newRound(level(name), { flipX: false, flipY: false }); s.level = { ...s.level, ...more }; return s; };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && (s.phase === 'wave' || s.phase === 'raid') && !until(ev); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
/** Send a wave with only these in it (and no trouble from towers). */
const send = (s, kinds, wave = 1) => { s.wave = wave - 1; R.sendWave(s); s.queue = kinds.map((kind, i) => ({ kind, at: i * 0.1, route: 0 })); R.step(s, 1 / 30); R.takeEvents(s); return s.ants[0]; };
const put = (s, kind, x, y, lvl = 1) => { const t = { id: s.nextId++, kind, c: -1, r: -1, x, y, level: lvl, cool: 0, aim: 0, spent: 0 }; s.towers.push(t); return t; };
const beside = (s, kind, d, route = 0, off = 45) => { const p = R.pointAt(s, d, route); return put(s, kind, p.x - p.dy * off, p.y + p.dx * off); };

test('the arc comes straight after The Empty Vault, in the story\'s order', () => {
  assert.deepEqual(ARC2.map((L) => L.name), ['Rustles in the Rye', 'Stink-Bomb Alley', 'Ta-Da! Just Kidding', 'The Laundry-Line Heist', 'Change of Heart', 'Three Decoys, One Sack', 'Stitch the Gap', 'Burglar\'s Confession', 'Parachute Test Flight', 'Midnight Workshop', 'The Foggy Barn Siege']);
  assert.deepEqual(ARC2.map((_, i) => R.pageOf(FIRST + i) + 1), ARC2.map((_, i) => 138 + i));
  assert.ok(ARC2.every((L) => L.moon && L.foes && L.outro));
});

test('a fox dashes: shots at it miss, and it hops to a path close by', () => {
  const s = round('The Laundry-Line Heist');
  const a = send(s, ['fox']);
  a.trick = 0; let hopped = false, zips = 0;
  s.shots = [{ target: a.id, x: 0, y: 0, kind: 'lollipop', v: 1, dmg: 1 }];
  for (let i = 0; i < 600 && s.ants.includes(a) && a.dir > 0; i++) {
    const was = R.antAt(s, a), route = a.route; R.step(s, 1 / 30);
    const now = R.antAt(s, a);
    assert.ok(Math.hypot(now.x - was.x, now.y - was.y) < 30, 'it slides over, it doesn\'t jump');
    hopped ||= a.route !== route;
    const z = R.takeEvents(s).filter((e) => e.type === 'dash').length; if (z && !zips) assert.equal(s.shots.length, 0); zips += z;
  }
  assert.ok(zips >= 2 && hopped);
});

test('a raccoon pockets sugar you haven\'t spent; popping it gives it all back', () => {
  const s = round('Rustles in the Rye', { tough: 100 });
  const a = send(s, ['raccoon']); s.sugar = 50;
  run(s, 16, () => a.pocket >= N.PINCH_MOST);
  assert.equal(a.pocket, N.PINCH_MOST); assert.equal(s.sugar, 50 - N.PINCH_MOST);
  R.hurtAnt(s, a, 1e6);
  assert.equal(s.sugar, 50 + R.ANTS.raccoon.sugar);
  const b = round('Rustles in the Rye'), c = send(b, ['raccoon']); b.sugar = 0; run(b, 8);
  assert.equal(b.sugar, 0); assert.ok(!c.pocket);
});

test('stink stops towers, but not a Fan-Vent, which clears it and stuns skunks', () => {
  const s = round('Stink-Bomb Alley', { tough: 100 });
  const a = send(s, ['skunk']);
  run(s, 12, () => s.dust.length > 0);
  const d = s.dust[0], lolly = put(s, 'lollipop', d.x + 10, d.y);
  assert.ok(d.stink && N.stunk(s, lolly));
  assert.ok(!run(s, 1).some((e) => e.type === 'shoot'));
  const vent = put(s, 'vent', d.x + 20, d.y);
  assert.ok(!N.stunk(s, vent));
  const ev = run(s, 1);
  assert.ok(ev.some((e) => e.type === 'ventPuff' && e.stink) && ev.some((e) => e.type === 'peeyew'));
  assert.equal(s.dust.length, 0); assert.ok(a.hp < a.max);
});

test('an opossum flops at the first hit: only splashes find it, then ta-da!', () => {
  const s = round('Ta-Da! Just Kidding');
  const a = send(s, ['possum']);
  R.hurtAnt(s, a, 1e6);
  assert.ok(s.ants.includes(a) && a.faint > 0, 'even a huge hit only makes it faint');
  assert.ok(!N.spots(s, { kind: 'lollipop', x: 0, y: 0 }, a) && N.spots(s, { kind: 'fizzer', x: 0, y: 0 }, a));
  const at = a.d; run(s, N.FAINT_SECS - 0.5); assert.equal(a.d, at);
  assert.ok(run(s, 1).some((e) => e.type === 'tadaaa')); assert.ok(a.sprint > 0);
  R.hurtAnt(s, a, 1e6); assert.ok(!s.ants.includes(a), 'only once');
});

test('spotlights freeze, curtains get a clap (once each way), and decoys run out until the next wave', () => {
  const s = round('Rustles in the Rye', { tough: 100 });
  const a = send(s, ['raccoon']); beside(s, 'spot', 150);
  const ev = run(s, 10, (e) => e.some((q) => q.type === 'freeze'));
  assert.ok(ev.some((e) => e.type === 'freeze')); const at = a.d; run(s, 0.8); assert.equal(a.d, at);
  const c = round('Ta-Da! Just Kidding', { tough: 100 }), b = send(c, ['raccoon', 'raccoon', 'raccoon']); beside(c, 'curtain', 150);
  assert.ok(run(c, 20, () => b.dir < 0 || b.d > 400).filter((e) => e.type === 'curtain').length >= 1);
  assert.equal(b.clapped, 1);
  const k = round('Three Decoys, One Sack', { tough: 100, escort: null }); send(k, Array(9).fill('crow'));
  const box = beside(k, 'decoybox', 150);
  assert.equal(run(k, 12).filter((e) => e.type === 'decoyed').length, R.towerStats('decoybox', 1).uses); assert.equal(box.left, 0);
  k.phase = 'build'; R.sendWave(k); assert.equal(box.left, R.towerStats('decoybox', 1).uses);
});

test('no tower turns up in more than half of the arc, and each level has its own mix', () => {
  const only = ARC2.filter((L) => L.only).map((L) => L.only), count = {};
  for (const k of only.flat()) count[k] = (count[k] ?? 0) + 1;
  for (const [k, n] of Object.entries(count)) assert.ok(n <= only.length / 2, `${k}: ${n}`);
  assert.equal(new Set(only.map((o) => [...o].sort().join())).size, only.length);
});

test('a Yarn Roller\'s ball rolls back down the path and bonks everybody once', () => {
  const s = round('Rustles in the Rye', { tough: 100 }), a = send(s, ['raccoon', 'raccoon']); beside(s, 'yarn', 160);
  const hp = a.hp; s.towers[0].cool = 0;
  const ev = run(s, 20, (e) => e.some((q) => q.type === 'yarn')); assert.ok(ev.some((e) => e.type === 'yarn'));
  const d = s.yarn[0].d; s.towers = []; run(s, 0.3); assert.ok(s.yarn[0]?.d < d || !s.yarn.length);
  run(s, 3); assert.equal(s.yarn.length, 0); for (const q of s.ants) assert.ok(Math.abs(hp - q.hp - R.TOWERS.yarn.dmg) < 1e-6);
});

test('a Popcorn Kettle goes off when it\'s full, finds the ones playing dead, and then has to fill up again', () => {
  const s = round('Stink-Bomb Alley', { tough: 100 }), a = send(s, ['possum']), k = beside(s, 'popcorn', 160); k.corn = 8;
  const ev = run(s, 30, (e) => e.some((q) => q.type === 'popcorn')); assert.ok(ev.length && k.corn === 0 && a.faint > 0);
  const hp = a.hp; a.faint = 2; k.corn = 8; a.d = 160; R.step(s, 1 / 30); assert.ok(a.hp < hp, 'even flat on its back');
  R.step(s, 1 / 30); const now = a.hp; run(s, 1); assert.equal(a.hp, now, 'nothing in the pan');
});

test('a Scarecrow sends them back the way they came, and nobody falls for it twice in a row', () => {
  const s = round('Change of Heart', { tough: 100 }), a = send(s, ['owl']), t = beside(s, 'scarecrow', 200);
  s.run.out = []; let far = 0; run(s, 20, (e) => { far = Math.max(far, a.d); return e.some((q) => q.type === 'boo'); });
  assert.ok(a.d < far - 60); t.cool = 0; const d = a.d; run(s, 1); assert.ok(a.d > d);
  const c = round('Change of Heart', { tough: 100 }), b = send(c, ['owl']); c.run.out = []; Object.assign(b, { d: 260, dir: -1, carry: 1 }); beside(c, 'scarecrow', 250);
  R.step(c, 1 / 30); assert.ok(b.d > 300, 'one with a parcel gets chased back towards the barn');
});

test('fireflies chase one each, sting, and light them up in the fog', () => {
  const s = round('Three Decoys, One Sack', { tough: 100 }), a = send(s, ['owl', 'owl']), hp = a.hp; s.run.out = [];
  run(s, 0.3); a.d = 150; s.ants[1].d = 130; const jar = beside(s, 'firefly', 150); run(s, 2);
  assert.equal(jar.flies.length, 3); assert.ok(a.hp < hp && a.glow > 0); assert.equal(new Set(jar.flies.map((f) => f.on)).size, 2);
  const p = R.antAt(s, a); s.fog = [{ x: p.x, y: p.y, r: 100, v: 0 }]; assert.ok(N.spots(s, { x: p.x + 130, y: p.y, kind: 'cannon' }, a)); a.glow = 0; assert.ok(!N.spots(s, { x: p.x + 130, y: p.y, kind: 'cannon' }, a));
});

test('tied together: bonk one and the others feel it, until the knot comes undone', () => {
  const s = round('The Laundry-Line Heist', { tough: 100 }), a = send(s, ['raccoon', 'raccoon']); run(s, 0.4); const b = s.ants[1];
  a.d = 150; b.d = 140; const t = beside(s, 'thread', 150); run(s, 0.1); assert.ok(a.knot > 0 && a.knotted === b.knotted); s.towers = []; t.cool = 99;
  const hp = b.hp; R.hurtAnt(s, a, 10); assert.ok(Math.abs(hp - b.hp - 10 * N.KNOT_SHARE) < 1e-6);
  run(s, N.KNOT_SECS + 0.1); const now = b.hp; R.hurtAnt(s, a, 10); assert.equal(b.hp, now);
});

test('owls hurry bats, and a crow hurries everyone but crows', () => {
  const s = round('Midnight Workshop'), bat = send(s, ['bat']);
  assert.equal(N.hustle(s, bat), 1);
  s.hoot = 1; assert.equal(N.hustle(s, bat), N.HOOT_FAST); s.snitch = true;
  assert.equal(N.hustle(s, bat), N.HOOT_FAST * N.SNITCH_FAST); assert.equal(N.hustle(s, { kind: 'crow' }), 1);
});

test('halfway through wave 5 the truth comes out: nobody pops, and every candy comes back', () => {
  const s = round('The Laundry-Line Heist', { tough: 100 });
  s.wave = 4; R.sendWave(s);
  const ev = run(s, 9.2);
  assert.equal(ev.filter((e) => e.type === 'truth').length, 1);
  assert.ok(s.ants.length && s.ants.every((a) => a.friend && !a.carry && a.dir < 0)); assert.equal(s.queue.length, 0); assert.equal(s.candies, 10);
  const hp = s.ants[0].hp; R.hurtAnt(s, s.ants[0], 50); assert.equal(s.ants[0].hp, hp, 'you can\'t hurt a friend');
  run(s, 90); assert.equal(s.phase, 'won'); assert.equal(R.summary(s).stars, 3);
});

test('friends carry parcels to the barn; a snatched one is saved by popping the swooper', () => {
  const s = round('Change of Heart', { tough: 1 });
  s.wave = 5; R.sendWave(s); assert.equal(s.run.out.length, 6);
  assert.ok(s.queue[0].at >= s.run.out.at(-1).wait - 2, 'the swoopers wait till the last ones are about to go');
  s.queue = [{ kind: 'crow', at: 0, route: 0 }];
  s.run.out = s.run.out.slice(0, 1); s.run.out[0].d = 80;
  const ev = run(s, 20, () => s.ants[0]?.carry);
  assert.ok(ev.some((e) => e.type === 'snatch')); assert.equal(s.candies, 9); assert.equal(s.ants[0].dir, -1); assert.equal(s.run.out[0].parcel, false);
  R.hurtAnt(s, s.ants[0], 1e6); run(s, 60, () => s.phase !== 'wave'); assert.equal(s.candies, 10, 'and it comes back');
  const t = round('Change of Heart'); R.sendWave(t); t.queue = [];
  assert.equal(run(t, 60).filter((e) => e.type === 'delivered').length, 2); assert.equal(t.phase, 'build');
  const u = round('Change of Heart'); R.sendWave(u); u.queue = [{ kind: 'owl', at: 0, route: 0 }]; u.run.out = [];
  run(u, 60); assert.equal(u.candies, 10, 'the barn itself is safe'); assert.equal(u.stolen, 0);
});

test('one real sack in four: a fake one sends them home with nothing', () => {
  const s = round('Three Decoys, One Sack'); R.sendWave(s);
  assert.equal(s.run.out.length, 4); assert.equal(s.run.out.filter((c) => c.parcel).length, 1); assert.equal(new Set(s.run.out.map((c) => c.route)).size, 4);
  const fake = s.run.out.find((c) => !c.parcel); fake.d = 100; fake.wait = 0;
  s.queue = [{ kind: 'crow', at: 0, route: fake.route }]; s.run.out = [fake];
  const ev = run(s, 20, (e) => e.some((q) => q.type === 'fakeSack'));
  assert.ok(ev.some((e) => e.type === 'fakeSack')); assert.equal(s.candies, 10); assert.equal(s.ants[0].dir, -1);
});

test('a Button Launcher sews a short cut that only friends take', () => {
  const s = round('Stitch the Gap');
  const [c, r] = [3, 3], t = put(s, 'button', (c + 0.5) * R.TILE, (r + 0.5) * R.TILE), cut = N.stitches(s)[0];
  assert.ok(cut && cut.b - cut.a > 400 && Math.hypot(cut.to.x - cut.from.x, cut.to.y - cut.from.y) < 2 * R.towerStats('button', 1).range);
  const time = (q) => { R.sendWave(q); q.queue = []; let n = 0; while (q.phase === 'wave' && n++ < 4000) R.step(q, 1 / 30); return n; };
  assert.ok(time(s) < time(round('Stitch the Gap')) * 0.8);
  R.sell(s, t); assert.equal(N.stitches(s).length, 0);
  assert.equal(R.canBuildHere(round('Stitch the Gap'), 4, 2), false, 'nothing stands up in mud');
});

test('one hole in a parachute is fine; the second costs the parcel', () => {
  const s = round('Parachute Test Flight', { tough: 100 }); R.sendWave(s);
  const c = s.run.out[0]; s.run.out = [c]; c.wait = 0; c.d = 120; s.queue = [{ kind: 'crow', at: 0, route: c.route }];
  let ev = run(s, 20, (e) => e.some((q) => q.type === 'poke'));
  assert.ok(ev.some((e) => e.type === 'poke') && c.parcel && c.holes === 1); assert.equal(s.candies, 10);
  c.d = 60; s.queue = [{ kind: 'crow', at: s.waveT, route: c.route }];
  ev = run(s, 20, (e) => e.some((q) => q.type === 'snatch')); assert.ok(ev.some((e) => e.type === 'snatch')); assert.equal(s.candies, 9);
});

test('a crow at the workshop pulls the plug: it\'s dark for a while, then the lights come back', () => {
  const s = round('Midnight Workshop', { tough: 100 }); send(s, ['crow', 'owl']);
  const ev = run(s, 40, (e) => e.some((q) => q.type === 'unplug')); assert.ok(ev.some((e) => e.type === 'unplug')); assert.ok(R.isNight(s)); assert.equal(s.candies >= 9, true);
  assert.ok(run(s, N.DARK_SECS + 1).some((e) => e.type === 'plug') || s.phase !== 'wave'); assert.ok(!R.isNight(s) || s.phase !== 'wave');
});

test('fog hides them from far off, not from close by', () => {
  const s = round('The Foggy Barn Siege'), a = send(s, ['owl']); const p = R.antAt(s, a);
  s.fog = [{ x: p.x, y: p.y, r: 100, v: 0 }];
  assert.ok(!N.spots(s, { x: p.x + 130, y: p.y, kind: 'lollipop' }, a)); assert.ok(N.spots(s, { x: p.x + 60, y: p.y, kind: 'lollipop' }, a));
  s.fog = []; assert.ok(N.spots(s, { x: p.x + 130, y: p.y, kind: 'lollipop' }, a));
});

test('the siege goes on till twelve panels are home, however many get lost on the way', () => {
  const s = round('The Foggy Barn Siege'); s.wave = 6; s.run = { home: 7, sent: 0, out: [] }; R.sendWave(s); s.queue = [];
  run(s, 200, () => s.phase !== 'wave'); assert.equal(s.phase, 'won'); assert.ok(s.run.home >= 12);
});

test('Burglar\'s Confession: letters land at the door, and both the robot and a plain dash get there', () => {
  for (const move of [R.autoRaid, (s) => { while (R.sendAnt(s, 'possum')); }]) {
    const s = R.newRound(level('Burglar\'s Confession'), { seed: 3 }); let ev = [];
    for (let i = 0; i < 9000 && s.phase !== 'won'; i++) { move(s); R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
    assert.equal(s.phase, 'won'); assert.ok(R.summary(s).stars >= 1);
    assert.equal(ev.filter((e) => e.type === 'home').length, s.goal); assert.ok(!ev.some((e) => e.type === 'grab')); assert.equal(s.candies, 10);
  }
});

for (const [i, L] of ARC2.entries()) if (!L.raid) test(`${L.name}: the robot wins, and nobody wins by doing nothing`, () => {
  let won = 0;
  for (const seed of [1, 2, 3]) { const s = R.newRound(FIRST + i, { seed, tall: seed === 2 }); while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); run(s, 500); } assert.notEqual(s.phase, 'wave', 'every wave ends'); won += s.phase === 'won'; }
  assert.ok(won >= 2, `${won} of 3`);
  const s = R.newRound(FIRST + i, { seed: 1 }); while (s.phase === 'build') { R.sendWave(s); run(s, 500); } assert.equal(s.phase, 'lost');
});

test('everything draws, both ways up, and every newcomer gets called out by name', () => {
  for (const [i, L] of ARC2.entries()) for (const tall of [false, true]) {
    const s = R.newRound(FIRST + i, { seed: 4, tall }), scene = createScene(), ctx = fakeCtx();
    if (L.raid) R.autoRaid(s); else { s.sugar = 400; for (let k = 0; k < 3; k++) R.autoBuild(s); s.wave = s.waves - 2; R.sendWave(s); }
    for (let k = 0; k < 900; k++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); if (k % 45 === 0) { scene.update?.(1 / 30, s); scene.draw(ctx, s, 800, 600, k * 33); } }
    if (L.cord) { s.dark = 5; scene.draw(ctx, s, 390, 760, 5000); }
    assert.deepEqual(ctx.__bad, [], L.name);
  }
  for (const k of ['fox', 'raccoon', 'skunk', 'possum', 'owl', 'crow', 'bat']) assert.ok(callOut(round('Rustles in the Rye'), k, true).text.startsWith(R.ANTS[k].name), k);
});
