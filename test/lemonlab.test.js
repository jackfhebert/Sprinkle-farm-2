import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/lemonlab/round.js';

const run = (s, secs, each = () => {}) => {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase !== 'done'; i++) { each(s); M.step(s, 1 / 60); ev.push(...M.takeEvents(s)); }
  return ev;
};
const cup = (o) => ({ ...M.emptyCup(), ...o });

test('a drink matches by its colour mix (any size) and just the right sugar and ice', () => {
  const green = cup({ lemon: 1, blue: 1 });
  assert.ok(M.matches(cup({ lemon: 2, blue: 2 }), green));
  assert.ok(!M.matches(cup({ lemon: 2, blue: 1 }), green));
  assert.ok(!M.matches(cup({ lemon: 1 }), green));
  assert.ok(!M.matches(cup({ lemon: 1, blue: 1, sugar: 1 }), green), 'too sweet');
  assert.ok(M.matches(cup({ lemon: 1, blue: 1, sugar: 2, ice: 1 }), cup({ lemon: 1, blue: 1, sugar: 2, ice: 1 })));
  assert.ok(!M.matches(M.emptyCup(), green));
  assert.deepEqual(M.simplest(cup({ lemon: 4, berry: 2, sugar: 1 })), cup({ lemon: 2, berry: 1, sugar: 1 }));
});

test('a monster says what to fix', () => {
  const want = cup({ lemon: 2, blue: 1, sugar: 1 });
  assert.deepEqual(M.hint(cup({ lemon: 1, berry: 1 }), want), { word: 'none', what: 'berry' });
  assert.deepEqual(M.hint(cup({ lemon: 1 }), want), { word: 'more', what: 'blue' });
  assert.deepEqual(M.hint(cup({ lemon: 1, blue: 1 }), want), { word: 'more', what: 'lemon' });
  assert.deepEqual(M.hint(cup({ lemon: 2, blue: 1 }), want), { word: 'more', what: 'sugar' });
  assert.deepEqual(M.hint(cup({ lemon: 2, blue: 1, sugar: 3 }), want), { word: 'less', what: 'sugar' });
  assert.equal(M.hint(M.emptyCup(), want).word, 'empty');
});

test('monsters come to the stand; a right drink makes one happy and it leaves', () => {
  const s = M.newRound(0, 1);
  run(s, 1);
  const m = M.current(s);
  assert.ok(m);
  for (const k of M.ALL) for (let i = 0; i < (m.want[k] || 0); i++) assert.ok(M.add(s, k));
  assert.ok(M.serve(s));
  let ev = M.takeEvents(s);
  assert.ok(ev.some((e) => e.type === 'yum' && e.id === m.id));
  assert.equal(s.served, 1);
  assert.equal(M.colourScoops(s.cup), 0, 'the cup is handed over');
  ev = run(s, 2);
  assert.ok(ev.some((e) => e.type === 'leave' && e.id === m.id));
});

test('a wrong drink is spat out with a hint, and the monster waits for another', () => {
  const s = M.newRound(1, 1);
  run(s, 1);
  const m = M.current(s);
  const wrong = M.COLOURS.find((k) => !m.want[k] && s.level.have.includes(k));
  M.add(s, wrong);
  M.serve(s);
  const ev = M.takeEvents(s);
  const oops = ev.find((e) => e.type === 'oops');
  assert.ok(oops);
  assert.deepEqual(oops.hint, { word: 'none', what: wrong });
  assert.equal(s.oops, 1);
  assert.equal(m.mood, 'yuck');
  run(s, 2);
  assert.equal(m.mood, 'wait');
  assert.equal(M.current(s), m, 'still there');
  assert.equal(M.starsFor(0), 3);
  assert.equal(M.starsFor(2), 2);
  assert.equal(M.starsFor(3), 1);
});

test('the cup only holds so much, and tipping it out empties it', () => {
  const s = M.newRound(0, 1);
  run(s, 1);
  assert.ok(M.add(s, 'lemon'));
  assert.ok(M.add(s, 'berry'));
  assert.ok(!M.add(s, 'lemon'), 'full at 2 on the first level');
  assert.ok(!M.add(s, 'blue'), 'no blueberry jar on the first level');
  assert.ok(M.tip(s));
  assert.equal(M.colourScoops(s.cup), 0);
  assert.ok(!M.tip(s), 'already empty');
});

test('with two in line you pick who to serve', () => {
  const s = M.newRound(4, 1);
  run(s, 3);
  assert.equal(s.queue.length, 2);
  const second = s.queue[1];
  M.choose(s, second.id);
  assert.equal(M.current(s), second);
});

test('a chameleon swaps between two drinks; serve the one it is now', () => {
  const s = M.newRound(9, 2);
  let m = null;
  for (let i = 0; i < 60 * 30 && !m; i++) { M.step(s, 1 / 60); m = s.queue.find((q) => q.other); if (!m) M.autoplay(s); }
  assert.ok(m, 'a chameleon came');
  const first = M.wantOf(m);
  run(s, 4.1);
  assert.notDeepEqual(M.wantOf(m), first, 'it changed');
  for (const k of M.ALL) for (let i = 0; i < (first[k] || 0); i++) M.add(s, k);
  M.choose(s, m.id);
  M.serve(s);
  assert.ok(M.takeEvents(s).some((e) => e.type === 'oops'), 'the old drink is wrong now');
});

test('the robot player serves every level with no wrong drinks', () => {
  for (let i = 0; i < M.LEVELS.length; i++) {
    for (const seed of [1, 2, 3]) {
      const s = M.newRound(i, seed);
      const ev = run(s, 300, M.autoplay);
      const done = ev.find((e) => e.type === 'done');
      assert.ok(done, `${M.LEVELS[i].name} (seed ${seed}) finished`);
      assert.equal(done.stars, 3);
      assert.equal(done.served, M.LEVELS[i].serve);
    }
  }
});

test('drawing every level, wide and on a phone, makes no bad canvas calls; every mix has a colour', async () => {
  const { createScene, colourOf, drawMonster, drawCup, drawIngredient, hintWords } = await import('../js/lemonlab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (let i = 0; i < M.LEVELS.length; i++) {
    const s = M.newRound(i, 3);
    scene.reset();
    for (let k = 0; k < 900 && s.phase !== 'done'; k++) {
      M.autoplay(s);
      if (k === 100) { M.tip(s); M.add(s, 'lemon'); M.serve(s); } // a wrong one, for the spit
      M.step(s, 1 / 30);
      for (const [W, H] of [[1280, 760], [390, 844]]) {
        if (k % 25 === 0) scene.draw(ctx, s, W, H, k * 33, { top: 90, bottom: 90 });
      }
      for (const e of M.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 30);
    }
    scene.onEvent({ type: 'done' }, s);
    scene.update(0.1);
    scene.draw(ctx, s, 800, 600, 1000, { top: 90, bottom: 90 });
    assert.ok(scene.hit(s, -100, -100) === null);
  }
  for (const look of [0, 5, 11, 23]) for (const mood of ['wait', 'happy', 'yuck']) drawMonster(ctx, 100, 200, 1, '#ff6f9c', look, 1, mood, 0.2);
  for (const what of M.ALL) drawIngredient(ctx, what, 20, 20, 14, 0);
  drawCup(ctx, 100, 200, 120, cup({ lemon: 1, berry: 1, ice: 2, sugar: 1 }), 3, 0);
  assert.deepEqual(ctx.__bad, []);
  assert.equal(colourOf(M.emptyCup()), null);
  for (const c of [cup({ lemon: 1 }), cup({ lemon: 1, blue: 1 }), cup({ berry: 2, blue: 1 }), cup({ cream: 1 }), cup({ berry: 1, cream: 1 }), cup({ lemon: 1, berry: 1, blue: 1 })]) assert.match(colourOf(c), /^#[0-9a-f]{6}$/);
  assert.notEqual(colourOf(cup({ lemon: 2, blue: 1 })), colourOf(cup({ lemon: 1, blue: 1 })), 'more lemon looks different');
  assert.equal(hintWords({ word: 'more', what: 'blue' }), 'More blueberry!');
  assert.equal(hintWords({ word: 'less', what: 'sugar' }), 'Too sweet!');
});
