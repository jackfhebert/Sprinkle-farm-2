import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/shovelab/round.js';
import { createScene, drawChef, drawCrate, drawPuddle } from '../js/shovelab/scene.js';
import { fakeCtx } from './fake-ctx.js';

test('fifteen levels, each can be solved, and its par is the fewest steps', () => {
  assert.equal(S.LEVELS.length, 15);
  assert.equal(S.PAR.length, 15);
  S.LEVELS.forEach((L, i) => {
    const s = S.newRound(i);
    const path = S.solve(s.board, s.st, !!L.strong);
    assert.ok(path, `${L.name} can be solved`);
    assert.equal(path.length, S.PAR[i], `${L.name} par`);
    assert.ok(L.say.length < 50 && L.blurb.length < 30, L.name);
    for (const d of path) assert.ok(S.step1(s, d));
    assert.equal(s.phase, 'done');
    assert.equal(s.stars, 3);
  });
});

test('a crate pushed into syrup sinks in and plugs it, and you can walk there after', () => {
  const s = S.newRound(0); // #@.b.o#
  assert.ok(S.step1(s, 'right'));
  assert.ok(S.step1(s, 'right'));
  assert.deepEqual(s.st.crates.map((c) => c.slice(0, 2)), [[4, 1]]);
  assert.ok(S.step1(s, 'right'));
  const ev = S.takeEvents(s);
  assert.ok(ev.some((e) => e.type === 'plug' && e.x === 5));
  assert.equal(s.st.crates.length, 0);
  assert.equal(s.phase, 'done');
});

test('syrup is too sticky to walk into, walls stop you, and two crates need strong arms', () => {
  const b = S.parse({ map: ['#####', '#@.o#', '#####'] });
  const st = { me: b.me, crates: [], wet: new Set(['3,1']) };
  const r = S.move(b, st, 'right');
  assert.ok(r);
  assert.equal(S.move(b, r.st, 'right'), null, 'too sticky');
  assert.equal(S.move(b, st, 'up'), null, 'a wall');
  const two = S.parse({ map: ['#######', '#@bb..#', '#######'] });
  const st2 = { me: two.me, crates: two.crates, wet: new Set() };
  assert.equal(S.move(two, st2, 'right'), null);
  assert.ok(S.move(two, st2, 'right', true), 'strong arms push the row');
});

test('butter slides a crate, and toffee arrows only go one way', () => {
  const b = S.parse({ map: ['########', '#@b~~~.#', '########'] });
  const r = S.move(b, { me: b.me, crates: b.crates, wet: new Set() }, 'right');
  assert.deepEqual(r.st.crates[0].slice(0, 2), [6, 1], 'slid to the end of the butter');
  const a = S.parse({ map: ['#####', '#.<@#', '#####'] });
  const st = { me: a.me, crates: [], wet: new Set() };
  assert.ok(S.move(a, st, 'left'), 'with the arrow');
  const a2 = S.parse({ map: ['#####', '#@>.#', '#####'] });
  assert.ok(S.move(a2, { me: a2.me, crates: [], wet: new Set() }, 'right'));
  const a3 = S.parse({ map: ['#####', '#@<.#', '#####'] });
  assert.equal(S.move(a3, { me: a3.me, crates: [], wet: new Set() }, 'right'), null, 'against the arrow');
});

test('undo and start over always work, and more steps mean fewer stars (never none)', () => {
  const s = S.newRound(1);
  S.step1(s, 'down'); S.step1(s, 'up');
  assert.equal(s.moves, 2);
  assert.ok(S.undo(s));
  assert.equal(s.moves, 1);
  assert.ok(S.restart(s));
  assert.equal(s.moves, 0);
  assert.deepEqual(s.st.me, s.board.me);
  assert.equal(S.starsFor(10, 10), 3);
  assert.equal(S.starsFor(15, 10), 2);
  assert.equal(S.starsFor(200, 10), 1);
});

test('the robot solves a level on its own', () => {
  const s = S.newRound(4);
  for (let i = 0; i < 2000 && s.phase === 'play'; i++) { S.autoplay(s); S.step(s, 1 / 30); S.takeEvents(s); }
  assert.equal(s.phase, 'done');
});

test('drawing every level is clean', () => {
  for (let i = 0; i < S.LEVELS.length; i++) {
    const ctx = fakeCtx();
    const scene = createScene();
    const s = S.newRound(i);
    const path = S.solve(s.board, s.st, !!s.level.strong);
    for (const d of path) {
      S.step1(s, d);
      for (const e of S.takeEvents(s)) scene.onEvent(e, s);
      scene.update(0.05);
      scene.draw(ctx, s, 800, 600, 0, { top: 84, bottom: 90 });
    }
    scene.draw(ctx, s, 360, 640, 0, { top: 96, bottom: 84 });
    assert.deepEqual(ctx.__bad, [], S.LEVELS[i].name);
  }
  const ctx = fakeCtx();
  drawChef(ctx, 50, 50, 40, 'left', 1, true);
  drawCrate(ctx, 50, 50, 40, '#ff6f9c', 0.5);
  drawPuddle(ctx, 50, 50, 40, 2);
  assert.deepEqual(ctx.__bad, []);
});
