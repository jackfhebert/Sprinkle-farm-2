import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../js/whacklab/round.js';

const TEAM = [...W.LEVELS.entries()].filter(([, L]) => L.team);
const run = (s, move, secs = 300) => { const out = []; for (let t = 0; t < secs && s.phase !== 'done'; t += 1 / 60) { move?.(s); W.step(s, 1 / 60); out.push(...W.takeEvents(s)); } return out; };

test('fifteen Peekaboo Team levels, each with its own name, a goal and farmers', () => {
  assert.equal(TEAM.length, 15);
  assert.equal(new Set(W.LEVELS.map((L) => L.name)).size, W.LEVELS.length);
  for (const [, L] of TEAM) assert.ok(L.goal > 0 && L.boppers >= 1 && L.wind >= 0.4 && L.say.length < 70, L.name);
});

test('tap a hole to pop up, tap again to hide; up piñatas collect candy', () => {
  const s = W.newRound(TEAM[0][0]);
  s.boppers = []; // (nobody about)
  const h = s.holes[1];
  assert.ok(W.bop(s, h.x, h.y));
  assert.ok(s.team[1].up);
  run(s, null, 6);
  assert.ok(s.candy >= 1);
  W.bop(s, h.x, h.y);
  assert.equal(s.team[1].up, false);
  const c = s.candy;
  run(s, null, 3);
  assert.equal(s.candy, c, 'no candy while hidden');
});

test('a farmer sees an up piñata in front, walks over and bonks it dizzy; hiding in time is safe', () => {
  const s = W.newRound(TEAM[0][0]);
  const b = s.boppers[0];
  Object.assign(b, { x: s.holes[0].x, y: s.holes[0].y + 1, face: -Math.PI / 2, lookT: 99 });
  W.togglePinata(s, 0, true);
  const ev = run(s, null, 3);
  assert.ok(ev.some((e) => e.type === 'spotted'));
  assert.ok(ev.some((e) => e.type === 'bonk'));
  assert.equal(s.bonks, 1);
  assert.ok(s.team[0].dizzy > 0 && !s.team[0].up);
  assert.equal(W.togglePinata(s, 0, true), false, 'still dizzy');
  // Now hide as soon as it starts to swing.
  const s2 = W.newRound(TEAM[0][0]);
  Object.assign(s2.boppers[0], { x: s2.holes[0].x, y: s2.holes[0].y + 1, face: -Math.PI / 2, lookT: 99 });
  W.togglePinata(s2, 0, true);
  run(s2, (o) => { if (o.boppers[0].phase === 'swing') W.togglePinata(o, 0, false); }, 3);
  assert.equal(s2.bonks, 0);
});

test('a farmer does not see piñatas behind it', () => {
  const s = W.newRound(TEAM[0][0]);
  const b = s.boppers[0];
  Object.assign(b, { x: s.holes[0].x, y: s.holes[0].y + 1.5, face: Math.PI / 2 });
  assert.equal(W.sees(s, b, { hole: 0, k: 1, dizzy: 0 }), false);
  b.face = -Math.PI / 2;
  assert.equal(W.sees(s, b, { hole: 0, k: 1, dizzy: 0 }), true);
});

test('the drum calls the farmers over, then needs a rest', () => {
  const [i] = TEAM.find(([, L]) => L.drum);
  const s = W.newRound(i);
  assert.ok(W.bangDrum(s));
  assert.ok(s.boppers.every((b) => b.goal?.drum));
  assert.equal(W.bangDrum(s), false);
  run(s, null, W.DRUM_WAIT + 0.1);
  assert.ok(W.bangDrum(s));
});

test('the robot finishes every team level with stars; a kid who never hides still finishes', () => {
  for (const [i, L] of TEAM) {
    const s = W.newRound(i);
    run(s, (o) => W.autoplay(o, 1 / 60), 300);
    assert.equal(s.phase, 'done', L.name);
    assert.ok(W.starsNow(s) >= 2, `${L.name}: ${s.bonks} bonks`);
    const g = W.newRound(i);
    run(g, (o) => { for (const p of o.team) if (!p.up && p.dizzy <= 0) W.togglePinata(o, p.hole, true); }, 300);
    assert.equal(g.phase, 'done', `${L.name}: greedy`);
  }
});

test('drawing a team level', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene } = await import('../js/whacklab/scene.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (const [i] of TEAM) {
    const s = W.newRound(i);
    for (const e of run(s, (o) => W.autoplay(o, 1 / 60), 8)) scene.onEvent(e);
    scene.update(0.1);
    scene.draw(ctx, s, 1280, 800, 1000, { top: 70 });
    s.boppers[0].phase = 'nap';
    scene.draw(ctx, s, 390, 844, 2000, { top: 90 });
  }
  assert.deepEqual(ctx.__bad, []);
});
