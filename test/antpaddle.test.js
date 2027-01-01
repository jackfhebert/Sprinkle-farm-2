// Sugar Ants: Paddle Ants, the game on the farmer's watch (js/antlab/paddle.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/antlab/paddle.js';
import { drawWatch, courtAt } from '../js/antlab/paddleart.js';
import { fakeCtx } from './fake-ctx.js';

const rng = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
const run = (s, hold, secs, each = () => {}) => { const ev = []; for (let t = 0; t < secs; t += 1 / 120) { P.step(s, typeof hold === 'function' ? hold(s) : hold, 1 / 120); const e = P.takeEvents(s); ev.push(...e); each(s, e); if (e.some((q) => q.type === 'round')) break; } return ev; };
/** Somebody who follows the lowest gumball about, a bit late and a bit off, like a person does. */
const player = (wobble, every = 0.12) => { let x = P.W / 2, next = 0; return (s) => { if (s.t >= next) { next = s.t + every; const b = s.balls.filter((q) => q.vy > 0 || q.held).sort((a, c) => c.y - a.y)[0]; if (b) x = b.x + Math.sin(s.t * 5) * wobble; } return { x, up: false }; }; };

test('every round has a wall to smash, something to say, and something in it', () => {
  P.TRICKS.forEach((T, i) => { const s = P.newPaddle(i, rng(5)); assert.ok(T.say.length < 60); assert.ok(T.wall.every((r) => r.length === P.COLS)); assert.ok(P.left(s) > 8 && T.wall.join('').includes('?')); assert.ok(P.brickAt(s.bricks.at(-1)).y + P.BH < 200, 'there\'s room to play'); });
  assert.equal(new Set(P.TRICKS.map((T) => T.name)).size, 5); assert.equal(P.newPaddle(7).trick, P.TRICKS[2]); assert.equal(P.newPaddle(undefined).round, 0);
});
test('somebody playing so-so wins every round before long, and nothing ever flies off or gets stuck', () => {
  for (let i = 0; i < 5; i++) {
    let won = 0, secs = 0;
    for (let n = 1; n <= 6; n++) {
      const s = P.newPaddle(i, rng(n * 77)), play = player(17);
      for (let go = 0; go < 6; go++) { const ev = run(s, play, 240, (q) => { for (const b of q.balls) assert.ok(b.x >= P.R - 1e-6 && b.x <= P.W - P.R + 1e-6 && Number.isFinite(b.y)); }); assert.ok(ev.some((e) => e.type === 'won' || e.type === 'lost'), `${P.TRICKS[i].name} goes on for ever`); if (ev.some((e) => e.type === 'won')) { won += 1; break; } }
      secs += s.t;
    }
    assert.equal(won, 6, P.TRICKS[i].name); assert.ok(secs / 6 < 200, `${P.TRICKS[i].name}: ${Math.round(secs / 6)} seconds`);
  }
});
test('doing nothing loses a round, which only makes Mumbles sleepier, and it\'s the same round again', () => {
  const s = P.newPaddle(1, rng(3)), ev = run(s, {}, 300); assert.ok(ev.some((e) => e.type === 'lost')); assert.equal(s.round, 1); assert.equal(s.soft, 1); assert.equal(s.you + s.him, 0); assert.equal(s.phase, 'ready');
});
test('winning one goes on to his next trick', () => {
  const s = P.newPaddle(0, rng(4)); s.you = 2; s.wait = 0; s.phase = 'play'; s.balls = [{ x: 200, y: 20, vx: 0, vy: -150, speed: 150, last: 'you' }]; s.his[0].x = 30;
  const ev = run(s, {}, 20); assert.ok(ev.some((e) => e.type === 'won')); assert.equal(s.round, 1); assert.equal(s.trick.name, 'The Wobbly Wig');
});
/** One gumball, and nothing else about. */
const bare = (round = 0) => { const s = P.newPaddle(round, rng(9)); s.wait = 0; s.phase = 'play'; s.bricks.forEach((b) => { b.hits = 0; }); s.antIn = s.bubbleIn = 999; s.balls = [{ x: 120, y: 260, vx: 0, vy: 120, speed: 120, last: 'him' }]; return s; };
test('the surprises: a giant bat, three gumballs, honey, and fizz', () => {
  const give = (kind) => { const s = bare(); s.gifts = [{ x: 120, y: P.YOU - 8, kind }]; const ev = run(s, {}, 0.1); assert.ok(ev.some((e) => e.type === 'gift' && e.kind === kind)); return s; };
  const big = give('big'); run(big, {}, 0.6); assert.ok(big.bat.wide > 100); run(big, {}, 12.5); assert.ok(big.bat.wide < 60);
  assert.equal(give('three').balls.length, 3);
  const honey = give('honey'); run(honey, {}, 0.5); assert.ok(honey.balls[0].held); run(honey, { up: true }, 0.05); assert.ok(!honey.balls[0].held && honey.balls[0].vy < 0);
  const lazy = give('honey'); run(lazy, {}, 2.4); assert.ok(!lazy.balls[0].held, 'it lets go by itself');
  const fizz = give('fizz'); fizz.bricks.forEach((b) => { b.hits = 2; }); fizz.balls = [{ x: 105, y: 200, vx: 0, vy: -120, speed: 120, last: 'you' }]; run(fizz, {}, 0.9); assert.ok(P.left(fizz) <= 14); assert.ok(fizz.balls[0].vy < 0, 'straight through');
});
test('bricks: hard ones take two, and a surprise drops out of a wrapped one', () => {
  const s = bare(2), hard = s.bricks.find((b) => b.kind === 'o'), gift = s.bricks.find((b) => b.kind === '?');
  for (const [b, hits] of [[hard, 2], [gift, 1]]) { s.bricks.forEach((q) => { q.hits = 0; }); b.hits = hits; for (let k = hits; k > 0; k--) { assert.equal(b.hits, k); const at = P.brickAt(b); s.balls = [{ x: at.x + 15, y: at.y + 24, vx: 0, vy: -120, speed: 120, last: 'you' }]; run(s, {}, 0.1); } assert.equal(b.hits, 0); }
  assert.equal(s.gifts.length, 1);
});
test('ants build the wall back up, unless you bop them, and a bopped one drops a surprise', () => {
  const s = bare(); s.balls[0].vy = 0; s.balls[0].speed = 0; s.balls[0].y = 260; s.antIn = 0; run(s, {}, 14); assert.ok(P.left(s) >= 1);
  const q = bare(); q.ants = [{ x: 120, y: 240, dir: 1, gap: q.bricks[0], candy: true, dizzy: 0, gait: 0 }]; q.balls = [{ x: 122, y: 262, vx: 0, vy: -120, speed: 120, last: 'you' }]; const ev = run(q, {}, 0.3); assert.ok(ev.some((e) => e.type === 'bop')); assert.equal(q.gifts.length, 1); assert.ok(q.ants[0].dizzy > 0);
});
test('Mumbles: the wig falls down, the bubbles pop, his cousin comes, and the bathtub shrinks', () => {
  assert.ok(run(bare(1), {}, 5).some((e) => e.type === 'wig')); assert.equal(bare(3).his.length, 2);
  const b = bare(2); b.bubbleIn = 0; assert.ok(run(b, {}, 0.1).some((e) => e.type === 'blow')); b.balls = [{ x: b.bubbles[0].x, y: b.bubbles[0].y + 30, vx: 0, vy: -140, speed: 140, last: 'you' }]; assert.ok(run(b, {}, 0.4).some((e) => e.type === 'pop')); assert.equal(b.bubbles.length, 0);
  const t = bare(4), wide = t.his[0].wide; t.balls = [{ x: 120, y: 60, vx: 0, vy: -140, speed: 140, last: 'you' }]; run(t, {}, 0.4); assert.ok(t.his[0].wide < wide);
});
test('the watch can be drawn on any screen, whatever\'s going on', () => {
  for (let i = 0; i < 5; i++) for (const [W, H] of [[1200, 750], [740, 340], [390, 800]]) {
    const s = P.newPaddle(i, rng(i + 2)), play = player(10), ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) }), c = courtAt(W, H, { top: 60, bottom: 40 }); assert.ok(c.x >= 0 && c.y >= 0 && c.x + P.W * c.k <= W && c.y + P.H * c.k <= H && c.k > 0.5, `${W}`);
    for (const k of P.GIFTS) s.gifts.push({ x: 50, y: 50, kind: k }); s.ants.push({ x: 50, y: 100, dir: 1, gap: s.bricks[0], candy: true, dizzy: 0, gait: 0 }, { x: 90, y: 100, dir: -1, gap: null, candy: false, dizzy: 2, gait: 0 }); s.big = s.honey = s.fizz = 5; s.nap = 1;
    for (let k = 0; k < 6; k++) { drawWatch(ctx, s, W, H, k, { top: 60, bottom: 40 }, 3); run(s, play, 3); } s.phase = 'over'; for (const won of [true, false]) { s.won = won; drawWatch(ctx, s, W, H, 1, { top: 60, bottom: 40 }, 0); }
    assert.deepEqual(ctx.__bad, []);
  }
});
