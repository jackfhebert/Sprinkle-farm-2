import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/towerlab/round.js';

const ROLL = [...T.LEVELS.entries()].filter(([, L]) => L.roll);
const run = (s, move, secs = 400) => { const out = []; for (let t = 0; t < secs && s.phase !== 'done'; t += 1 / 60) { move?.(s); T.step(s, 1 / 60); out.push(...T.takeEvents(s)); } return out; };

test('fifteen Gumball Roller levels, each with its own name, a goal and gumballs to roll', () => {
  assert.equal(ROLL.length, 15);
  assert.equal(new Set(T.LEVELS.map((L) => L.name)).size, T.LEVELS.length);
  for (const [, L] of ROLL) {
    assert.ok(L.goal >= 3 && L.ammo >= 1 && L.kinds.length >= 1 && L.say.length < 70, L.name);
    for (const k of L.kinds) assert.ok(T.KINDS[k], `${L.name}: ${k}`);
  }
});

test('the machine only rolls when you say; ammo comes back; you pick the kind', () => {
  const [i] = ROLL.find(([, L]) => L.kinds.length > 2);
  const s = T.newRound(i);
  run(s, null, 5);
  assert.equal(s.balls.length, 0, 'no gumballs by themselves');
  const n = s.ammo;
  assert.ok(T.pickKind(s, 2));
  assert.ok(T.rollBall(s));
  assert.equal(s.ammo, n - 1);
  assert.equal(s.balls[0].kind, s.level.kinds[2]);
  assert.equal(T.pickKind(s, 9), false);
  run(s, null, s.level.every + 0.1);
  assert.equal(s.ammo, n);
});

test('a tap on a ladder makes it a chute (only so many), and gumballs always roll down chutes', () => {
  const [i, L] = ROLL.find(([, Lv]) => Lv.chutes === 1);
  const s = T.newRound(i);
  const [a, b] = s.ladders.filter((l) => !l.broken);
  const top = (l) => T.segY(s.segs[l.top], l.x);
  assert.ok(T.tapRoll(s, a.x, top(a) - 0.5));
  assert.ok(a.chute);
  T.toggleChute(s, b.id);
  assert.ok(b.chute && !a.chute, `only ${L.chutes}`);
  // A gumball rolling over the top of the chute goes down it.
  const p = s.segs[b.top];
  s.balls.push({ id: 999, kind: 'ball', r: 0.34, x: b.x - 0.2 * Math.sign(-(p.y1 - p.y0)) , y: top(b), vx: 0, vy: 0, state: 'roll', on: b.top, dir: 1, seen: [], hopT: 9, hopped: false, lad: -1 });
  let went = false;
  for (let k = 0; k < 120 && !went; k++) { T.step(s, 1 / 60); went = s.balls.some((g) => g.id === 999 && g.state === 'lad'); }
  assert.ok(went);
});

test('a bonk sends the climber down a floor; enough bonks wins', () => {
  const [i, L] = ROLL[1];
  const s = T.newRound(i);
  // Let it climb to the second floor or higher (and stand there).
  for (let t = 0; t < 60 && !(s.me.state === 'stand' && s.segs[s.me.on.id].floor >= 2); t += 1 / 60) { T.step(s, 1 / 60); T.takeEvents(s); }
  const f = s.segs[s.me.on.id].floor;
  s.me.cp.on = s.me.on.id;
  assert.ok(f >= 1);
  s.me.safe = 0; s.me.dizzy = 0;
  s.balls.push({ id: 998, kind: 'ball', r: 0.34, x: s.me.x, y: s.me.y + 0.2, vx: 0, vy: 0, state: 'air', on: -1, dir: 1, seen: [], hopT: 9, hopped: false, lad: -1 });
  const ev = run(s, null, 1 / 60);
  assert.ok(ev.some((e) => e.type === 'bonk'));
  assert.equal(s.segs[s.me.on.id].floor, f - 1);
  s.bonks = L.goal - 1; s.me.safe = 0; s.me.dizzy = 0;
  s.balls.push({ id: 997, kind: 'ball', r: 0.34, x: s.me.x, y: s.me.y + 0.2, vx: 0, vy: 0, state: 'air', on: -1, dir: 1, seen: [], hopT: 9, hopped: false, lad: -1 });
  run(s, null, 1 / 60);
  assert.equal(s.phase, 'done');
});

test('reaching the crank sends the climber back down, tired; it never ends the game', () => {
  const [i] = ROLL[0];
  const s = T.newRound(i);
  const d = T.dodgeNow(s);
  const ev = run(s, null, 200);
  assert.ok(ev.some((e) => e.type === 'climbed'));
  assert.notEqual(s.phase, 'done');
  assert.ok(T.dodgeNow(s) < d);
});

test('the robot roller wins every level; just tapping Roll wins too (no getting stuck)', () => {
  for (const [i, L] of ROLL) {
    const s = T.newRound(i);
    run(s, T.autoRoll);
    assert.equal(s.phase, 'done', L.name);
    assert.ok(T.starsNow(s) >= 2, `${L.name}: got up ${s.ups}`);
    const k = T.newRound(i, 2);
    run(k, T.rollBall, 600);
    assert.equal(k.phase, 'done', `${L.name}: tapping`);
  }
});

test('drawing a roller level', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene } = await import('../js/towerlab/scene.js');
  const ctx = fakeCtx();
  for (const [i] of ROLL) {
    const scene = createScene();
    const s = T.newRound(i);
    for (const e of run(s, T.autoRoll, 10)) scene.onEvent(e, s);
    scene.update(0.1);
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84, bottom: 90 });
    scene.draw(ctx, s, 390, 844, 2000, { top: 76, bottom: 90 });
  }
  assert.deepEqual(ctx.__bad, []);
});
