import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/songlab/round.js';

const run = (s, secs, robot = false, opts) => {
  const seen = [];
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) {
    if (robot) S.autoplay(s, 1 / 60, opts);
    S.step(s, 1 / 60);
    seen.push(...S.takeEvents(s));
  }
  return seen;
};
/** Run till it's your turn to play. */
const untilListen = (s) => {
  const seen = [];
  for (let n = 0; n < 60 * 60 && s.phase !== 'listen' && s.phase !== 'done'; n++) { S.step(s, 1 / 60); seen.push(...S.takeEvents(s)); }
  return seen;
};
/** Play back what's wanted, right. */
const playBack = (s) => { for (const st of S.wanted(s)) for (const c of st) S.tap(s, c); };

test('fifteen levels: ten plain, then five strange ones', () => {
  assert.equal(S.LEVELS.length, 15);
  const odd = S.LEVELS.slice(10);
  assert.ok(odd[0].back && odd[1].duet && odd[2].mirror && odd[3].draw && odd[4].chord);
  assert.ok(S.LEVELS.slice(0, 10).every((L) => !L.back && !L.duet && !L.mirror && !L.draw && !L.chord));
  for (const L of S.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot sings every level through, with or without slips', () => {
  for (let i = 0; i < S.LEVELS.length; i++) {
    for (const [tries, slip] of [[1, 0], [2, 0.15], [3, 0.3]]) {
      const s = S.newRound(i, tries);
      const done = run(s, 600, true, { slip }).find((e) => e.type === 'done');
      assert.ok(done?.won, `${S.LEVELS[i].name} try ${tries}`);
      assert.ok(done.stars >= 1 && done.stars <= 3);
      if (!slip) assert.equal(done.stars, 3);
      assert.ok(s.tune.length >= S.LEVELS[i].len);
    }
  }
});

test('the storm sings its tune, then it is your turn; right grows it by one', () => {
  const s = S.newRound(0);
  const seen = untilListen(s);
  const sung = seen.filter((e) => e.type === 'note' && e.by === 'storm');
  assert.equal(sung.length, 1);
  assert.equal(sung[0].cloud, s.tune[0][0]);
  playBack(s);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'good'));
  untilListen(s);
  assert.equal(s.tune.length, 2);
  assert.equal(s.mistakes, 0);
});

test('a wrong note is no harm: the storm sings the same tune again; it costs a star after three', () => {
  const s = S.newRound(2);
  untilListen(s);
  const tune = JSON.stringify(s.tune);
  const wrong = (s.tune[0][0] + 1) % s.level.clouds;
  S.tap(s, wrong);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'oops'));
  assert.equal(s.phase, 'oops');
  const seen = untilListen(s);
  assert.equal(JSON.stringify(s.tune), tune);
  assert.ok(seen.some((e) => e.type === 'note' && e.by === 'storm'));
  assert.equal(S.starsNow(s), 2);
  s.mistakes = 3;
  assert.equal(S.starsNow(s), 1);
});

test('clicks only count on your turn; cloudAt finds the cloud under a click', () => {
  const s = S.newRound(1);
  assert.equal(S.tap(s, 0), false);
  const c = s.clouds[2];
  assert.equal(S.cloudAt(s, c.x + 0.2, c.y - 0.2), 2);
  assert.equal(S.cloudAt(s, c.x, c.y + 3), -1);
});

test('never the same cloud three times running', () => {
  for (let k = 1; k < 30; k++) {
    const s = S.newRound(0, k, { level: { ...S.LEVELS[0], start: 8, len: 9 } });
    const ids = s.tune.map((st) => st[0]);
    for (let i = 2; i < ids.length; i++) assert.ok(!(ids[i] === ids[i - 1] && ids[i] === ids[i - 2]));
  }
});

test('Quiet Storm: the storm\'s notes are marked quiet (lights only)', () => {
  const s = S.newRound(6);
  const notes = untilListen(s).filter((e) => e.type === 'note');
  assert.ok(notes.length && notes.every((e) => e.quiet));
});

test('Moving Clouds: the clouds drift', () => {
  const s = S.newRound(5);
  const x0 = s.clouds.map((c) => c.x);
  run(s, 2);
  assert.ok(s.clouds.some((c, i) => Math.abs(c.x - x0[i]) > 0.05));
});

test('Backwards: play it last note first', () => {
  const s = S.newRound(10);
  untilListen(s);
  assert.deepEqual(S.wanted(s), [...s.tune].reverse());
  if (s.tune[0][0] !== s.tune[1][0]) {
    S.tap(s, s.tune[0][0]);
    assert.equal(s.mistakes, 1);
  }
});

test('Duet: you start, your extra note joins the song, then the storm adds one', () => {
  const s = S.newRound(11);
  const seen = untilListen(s);
  assert.ok(seen.some((e) => e.type === 'listen' && e.first));
  assert.equal(s.tune.length, 0);
  S.tap(s, 3);
  assert.deepEqual(s.tune, [[3]]);
  untilListen(s);
  assert.equal(s.tune.length, 2);
  assert.deepEqual(s.tune[0], [3]);
  playBack(s);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'yourNote'));
  S.tap(s, 1);
  assert.equal(s.tune.length, 3);
});

test('Mirror Sky: click the cloud across the mirror', () => {
  const s = S.newRound(12);
  untilListen(s);
  const n = s.level.clouds;
  assert.deepEqual(S.wanted(s), s.tune.map((st) => st.map((c) => n - 1 - c)));
  const first = s.tune[0][0];
  if (first !== n - 1 - first) {
    S.tap(s, first);
    assert.equal(s.mistakes, 1);
  }
});

test('Sky Drawing: the tune draws a star round a ring, two lines more each time', () => {
  const s = S.newRound(13);
  untilListen(s);
  assert.deepEqual(s.tune.map((st) => st[0]), [0, 3, 6]);
  playBack(s);
  untilListen(s);
  assert.deepEqual(s.tune.map((st) => st[0]), [0, 3, 6, 1, 4]);
  assert.deepEqual(s.heard, []);
});

test('Two at Once: each step is two clouds; click both, either order', () => {
  const s = S.newRound(14);
  untilListen(s);
  const [a, b] = s.tune[0];
  assert.notEqual(a, b);
  S.tap(s, b);
  assert.equal(s.step, 0);
  S.tap(s, b);
  assert.equal(s.mistakes, 1, 'the same one twice is wrong');
  untilListen(s);
  S.tap(s, b);
  S.tap(s, a);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'good'));
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawSingCloud, NOTE_COLORS } = await import('../js/songlab/scene.js');
  const ctx = fakeCtx();
  for (let i = 0; i < S.LEVELS.length; i++) {
    const s = S.newRound(i);
    const scene = createScene();
    scene.pointer.x = 400; scene.pointer.y = 300; scene.pointer.on = true;
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84 });
    for (let n = 0; n < 60 * 300 && s.phase !== 'done'; n++) {
      S.autoplay(s, 1 / 60, { slip: 0.1 });
      S.step(s, 1 / 60);
      for (const e of S.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (n % 45 === 0) scene.draw(ctx, s, n % 90 ? 390 : 1280, 800, 1000 + n * 16, { top: 76, bottom: 8 });
    }
    for (let k = 0; k < 5; k++) { scene.update(0.5); scene.draw(ctx, s, 1280, 800, 99000 + k * 500, {}); }
  }
  NOTE_COLORS.forEach((c, i) => drawSingCloud(ctx, 50, 50, 40, c, { glow: i / 8, rain: i % 2 === 1, wobble: 0.3, t: 1 }));
  assert.deepEqual(ctx.__bad, []);
});
