import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/pipelab/round.js';

const play = (s, secs, robot = true) => {
  const seen = [];
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) {
    if (robot) P.autoplay(s);
    P.step(s, 1 / 60);
    seen.push(...P.takeEvents(s));
  }
  return seen;
};
/** A round on a board of our own (queue mode unless said). */
const board = (map, extra = {}) => P.newRound(0, 1, { level: { name: 'Test', mode: 'queue', cellTime: 1, pourIn: 99, bag: { s: 1 }, map, ...extra } });
const put = (s, c, r, o) => { s.cells[r * s.cols + c] = { t: 'pipe', o, bolted: false, wet: 0, color: null, flows: [] }; };
const H = 10, V = 5, X = 15;

test('fifteen levels: two turning, eight with a queue, five strange ones', () => {
  assert.equal(P.LEVELS.length, 15);
  assert.deepEqual(P.LEVELS.slice(0, 2).map((L) => L.mode), ['turn', 'turn']);
  assert.ok(P.LEVELS.slice(2, 10).every((L) => L.mode === 'queue' && !L.spin && !L.rainbow));
  const odd = P.LEVELS.slice(10);
  assert.ok(odd[0].rainbow && odd[1].mode === 'ice' && odd[2].mode === 'rain' && odd[3].spin && odd[4].spin && odd[4].rainbow && odd[4].round);
  for (const L of P.LEVELS) {
    assert.ok(L.map.every((row) => row.length === L.map[0].length), L.name);
    assert.ok(L.say && L.say.length < 70, L.name);
  }
});

test('the robot thaws every crop on every level, with no spills', () => {
  for (let i = 0; i < P.LEVELS.length; i++) {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = P.newRound(i, 1, { seed });
      assert.ok(s.plan, `${P.LEVELS[i].name} has a way`);
      const seen = play(s, 300);
      const done = seen.find((e) => e.type === 'done');
      assert.ok(done?.won, `${P.LEVELS[i].name} seed ${seed}`);
      assert.equal(done.stars, 3, `${P.LEVELS[i].name} seed ${seed}`);
      assert.ok(s.crops.every((c) => c.thawed));
    }
  }
});

test('turn levels start full of pieces, with the way turned wrong', () => {
  for (const i of [0, 1]) {
    const s = P.newRound(i);
    const empty = s.cells.filter((c) => c === null).length;
    assert.equal(empty, 0);
    const [lo, hi] = P.LEVELS[i].pathLen;
    assert.ok(s.plan.cells.size >= lo && s.plan.cells.size <= hi);
    for (const [k, p] of s.plan.cells) assert.notEqual(s.cells[k].o, p.o);
  }
});

test('a click turns a dry piece, but not a wet one', () => {
  const s = P.newRound(0);
  const k = [...s.plan.cells.keys()][0];
  const c = k % s.cols, r = Math.floor(k / s.cols);
  const before = s.cells[k].o;
  assert.ok(P.turn(s, c, r));
  assert.equal(s.cells[k].o, P.cw(before));
  assert.ok(P.turn(s, c, r, -1));
  assert.equal(s.cells[k].o, before);
  s.cells[k].wet = 1;
  assert.equal(P.turn(s, c, r), false);
});

test('cocoa runs along pipes and thaws the crop', () => {
  const s = board(['>..F']);
  put(s, 1, 0, H); put(s, 2, 0, H);
  P.pour(s);
  const seen = play(s, 5, false);
  assert.ok(seen.some((e) => e.type === 'thaw'));
  assert.equal(seen.find((e) => e.type === 'done').stars, 3);
});

test('an open end waits, spills once, and runs on when fixed', () => {
  const s = board(['>..F']);
  put(s, 1, 0, H);
  P.pour(s);
  const seen = play(s, 1 + P.GRACE + 2, false);
  assert.equal(s.spills, 1);
  assert.equal(seen.filter((e) => e.type === 'spill').length, 1);
  assert.equal(s.phase, 'flow');
  assert.equal(s.drains, 0, 'a gap you can fill does not drain');
  assert.ok(P.place(s, 2, 0));
  const more = play(s, 4, false);
  const done = more.find((e) => e.type === 'done');
  assert.equal(done.stars, 2);
});

test('a dead end nobody can fix drains back; thawed crops stay thawed', () => {
  const s = board(['>.F', '.#.', 'F..']);
  put(s, 1, 0, 8 | 2 | 4);         // a T: right to a crop, down into a rock
  P.pour(s);
  const seen = play(s, 1 + 1 + P.GRACE + P.POOL + 0.5, false);
  assert.ok(seen.some((e) => e.type === 'thaw'));
  assert.ok(seen.some((e) => e.type === 'drain' && e.why === 'stuck'));
  assert.equal(s.phase, 'ready');
  assert.equal(s.cells[1].wet, 0, 'the pipe is dry again');
  assert.equal(s.crops.filter((c) => c.thawed).length, 1);
  assert.equal(s.spills, 1);
});

test('a loop with nowhere to go drains back too', () => {
  // down from the kettle into a T, round a little ring and back into the T
  const t = board(['v...', '....', '...F']);
  put(t, 0, 1, 1 | 2 | 4); put(t, 1, 1, 8 | 4); put(t, 1, 2, 1 | 8); put(t, 0, 2, 2 | 1);
  P.pour(t);
  const seen = play(t, 8, false);
  assert.ok(seen.some((e) => e.type === 'drain' && e.why === 'loop'));
  assert.equal(t.spills, 0);
});

test('two streams go straight over a crossing piece', () => {
  const s = board(['.v.', '>.F', '.F.']);
  put(s, 1, 1, X);
  P.pour(s);
  const seen = play(s, 5, false);
  assert.equal(seen.filter((e) => e.type === 'thaw').length, 2);
  assert.equal(s.cells[4].wet, 3, 'both ways through are wet');
  assert.ok(s.plan === null || s.plan.cells.get(4)?.o === X);
});

test('the robot plans a crossing on Criss Cross', () => {
  const s = P.newRound(5);
  assert.ok([...s.plan.cells.values()].some((p) => p.o === X));
});

test('red and blue mix to purple in the pot; one colour alone does not', () => {
  const lvl = { rainbow: true, map: ['v.u', '.M.', '.p.'] };
  const s = board(lvl.map, lvl);
  put(s, 0, 1, 1 | 2); put(s, 2, 1, 1 | 8);
  P.pour(s);
  const seen = play(s, 6, false);
  assert.ok(seen.some((e) => e.type === 'mix'));
  assert.ok(s.crops[0].thawed);

  const t = board(lvl.map, lvl);
  put(t, 0, 1, 1 | 2);               // only the red way
  P.pour(t);
  const seen2 = play(t, 2 + P.GRACE, false);
  assert.ok(!seen2.some((e) => e.type === 'mix'));
  assert.equal(t.crops[0].thawed, false);
});

test('a crop only thaws with its own colour', () => {
  const s = board(['>.b'], { rainbow: true });
  put(s, 1, 0, H);
  P.pour(s);
  const seen = play(s, 2 + P.GRACE + P.POOL, false);
  assert.equal(s.crops[0].thawed, false);
  assert.ok(seen.some((e) => e.type === 'drain'));
});

test('placing takes the first piece in line; placing on a dry piece swaps it after a moment', () => {
  const s = board(['>..F']);
  const first = s.queue[0].o, second = s.queue[1].o;
  assert.ok(P.place(s, 1, 0));
  assert.equal(s.cells[1].o, first);
  assert.equal(s.queue[0].o, second);
  assert.equal(s.queue.length, P.QUEUE_LEN);
  assert.ok(P.place(s, 1, 0));
  assert.equal(s.cells[1].t, 'busy');
  play(s, P.REPLACE_SECS + 0.1, false);
  assert.equal(s.cells[1].o, second);
  assert.equal(P.place(s, 3, 0), false, 'not on a crop');
});

test('ice: a flicked piece slides until it bumps into something', () => {
  const s = P.newRound(11);
  // down column 1 from the top: stops on the rock at (1,3)
  assert.deepEqual(P.landingOf(s, 2, 1), { c: 1, r: 2 });
  // right along row 0: slides to the far wall
  assert.deepEqual(P.landingOf(s, 1, 0), { c: s.cols - 1, r: 0 });
  const o = s.queue[0].o;
  assert.deepEqual(P.flick(s, 2, 1), { c: 1, r: 2 });
  assert.equal(s.cells[2 * s.cols + 1].o, o);
  // a piece already there stops the next one above it
  assert.deepEqual(P.landingOf(s, 2, 1), { c: 1, r: 1 });
  assert.ok(P.zap(s, 1, 2));
  play(s, P.ZAP_SECS + 0.1, false);
  assert.equal(s.cells[2 * s.cols + 1], null);
});

test('rain: pieces fall, steer, turn and land on what is below', () => {
  const s = P.newRound(12);
  play(s, 1, false);
  const f = s.fall;
  assert.ok(f);
  const o = f.o;
  assert.ok(P.steer(s, -1));
  assert.ok(P.turnFall(s));
  assert.equal(f.o, P.cw(o));
  const c = f.c;
  assert.equal(P.landRow(s, c), s.rows - 2 + (c === 3 ? 0 : 1));
  P.drop(s);
  const seen = play(s, 1, false);
  const land = seen.find((e) => e.type === 'land');
  assert.equal(land.c, c);
  assert.equal(land.r, P.landRow(s, c) + 1);
});

test('spinning: the board turns a quarter now and then, and clicks follow it', () => {
  const s = P.newRound(13);
  const seen = play(s, P.LEVELS[13].spin + 0.1, false);
  assert.ok(seen.some((e) => e.type === 'spin'));
  assert.equal(s.turns, 1);
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    const p = P.toScreen(s, c, r);
    assert.deepEqual(P.toBoard(s, p.x, p.y), { c, r });
  }
  assert.ok(P.spinning(s));
  assert.equal(P.place(s, 0, 0), false, 'not while it turns');
  play(s, P.SPIN_SECS, false);
  // a piece that looks like ─ on screen lies │ on the board after a quarter turn
  s.queue[0] = { o: H };
  const at = P.toScreen(s, 0, 0);
  assert.ok(P.place(s, at.x, at.y));
  assert.equal(s.cells[0].o, V);
});

test('stars: no spills 3, one 2, more 1', () => {
  const s = board(['>F']);
  s.spills = 0; assert.equal(P.starsNow(s), 3);
  s.spills = 1; assert.equal(P.starsNow(s), 2);
  s.spills = 4; assert.equal(P.starsNow(s), 1);
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawKettle, drawFrozen, drawPipe } = await import('../js/pipelab/scene.js');
  const { CROPS } = await import('../js/art/crops.js');
  const ctx = fakeCtx();
  for (let i = 0; i < P.LEVELS.length; i++) {
    const s = P.newRound(i);
    const scene = createScene();
    scene.hover = { x: 1, y: 1 };
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84, bottom: 70, side: 12 });
    for (let n = 0; n < 60 * 90 && s.phase !== 'done'; n++) {
      P.autoplay(s);
      P.step(s, 1 / 60);
      for (const e of P.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (n % 40 === 0) scene.draw(ctx, s, n % 80 ? 390 : 1280, 800, 1000 + n * 16, { top: 76, bottom: 70, side: 12 });
    }
    assert.equal(s.phase, 'done', P.LEVELS[i].name);
    scene.draw(ctx, s, 1280, 800, 99000, {});
  }
  // spills, drips and pipes being swapped
  const s = board(['>..F']);
  put(s, 1, 0, H);
  const scene = createScene();
  P.pour(s);
  for (let n = 0; n < 60 * 5; n++) { P.step(s, 1 / 60); for (const e of P.takeEvents(s)) scene.onEvent(e, s); scene.update(1 / 60); }
  P.place(s, 1, 0);
  scene.draw(ctx, s, 800, 600, 5000, {});
  drawKettle(ctx, 50, 50, 40, 2, 'blue', 1, { pouring: true, eager: true });
  drawFrozen(ctx, 0, 0, 40, 1, CROPS[0], 0.5, 'purple');
  drawPipe(ctx, 0, 0, 40, 15, { bolted: true, wet: [{ in: 0, outs: [2], k: 0.7, color: 'red' }] });
  assert.deepEqual(ctx.__bad, []);
});
