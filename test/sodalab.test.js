import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/sodalab/round.js';

const play = (s, secs, robot = true) => {
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) { if (robot) S.autoplay(s); S.step(s, 1 / 60); }
};
const flyOut = (s) => { for (let n = 0; n < 600 && s.shot; n++) S.step(s, 1 / 60); };
/** A round with a custom board: rows of the map format. */
function board(map, extra = {}) {
  const s = S.newRound(0);
  s.cells = new Map();
  map.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '#') s.cells.set(S.cellKey(c, r), S.ROCK);
    else if (ch !== '.') s.cells.set(S.cellKey(c, r), ch.charCodeAt(0) - 97);
  }));
  return Object.assign(s, extra);
}

test('ten levels, every row the right length, with something to pop', () => {
  assert.equal(S.LEVELS.length, 10);
  for (const L of S.LEVELS) {
    L.map.forEach((row, r) => assert.equal(row.length, r % 2 ? S.COLS - 1 : S.COLS, `${L.name} row ${r}`));
    assert.ok(L.map.length < S.DEAD - 3, `${L.name}: room to play`);
    assert.match(L.map.join(''), /^[a-f#.]+$/, L.name);
  }
});

test('a robot player pops every level, keeping all its tries', () => {
  for (let i = 0; i < S.LEVELS.length; i++) {
    for (const tries of [1, 2]) {
      const s = S.newRound(i, tries);
      play(s, 600);
      assert.ok(s.result?.won, `${S.LEVELS[i].name}: ${s.cells.size} left`);
      assert.equal(s.result.stars, 3, S.LEVELS[i].name);
      assert.equal(s.cells.size, 0);
    }
  }
});

test('the honeycomb: shifted rows hold one fewer, and neighbours touch', () => {
  const s = S.newRound(0);
  assert.equal(S.rowLen(s, 0), S.COLS);
  assert.equal(S.rowLen(s, 1), S.COLS - 1);
  for (const [c, r] of [[0, 0], [4, 1], [9, 2], [3, 3]]) {
    const p = S.cellXY(s, c, r);
    for (const [nc, nr] of S.around(s, c, r)) {
      const q = S.cellXY(s, nc, nr);
      assert.ok(Math.abs(Math.hypot(q.x - p.x, q.y - p.y) - 1) < 1e-9, `${c},${r} touches ${nc},${nr}`);
    }
  }
});

test('a straight-up shot sticks to the top; aim stays pointing up', () => {
  const s = board(['..........']);
  s.ammo = 0;
  s.aim = Math.PI / 2;
  S.shoot(s);
  flyOut(s);
  assert.ok(s.cells.get(S.cellKey(4, 0)) === 0 || s.cells.get(S.cellKey(5, 0)) === 0, 'stuck in the top row, above the volcano');
  S.aimAt(s, -5, S.SHOOT.y);
  assert.equal(s.aim, S.AIM_MAX, 'not sideways or down');
});

test('shots bounce off the walls', () => {
  const s = board(['a.........']);
  const { path, cell } = S.trace(s, S.AIM_MIN + 0.05);
  assert.ok(path.length >= 3, 'at least one bounce');
  assert.ok(cell);
  for (const p of path) assert.ok(p.x >= 0.5 - 1e-9 && p.x <= S.COLS - 0.5 + 1e-9);
});

test('three of a flavour pop, and what hung from them drops', () => {
  // Two cherries at the top hold a lemon; a third cherry pops them and the lemon falls.
  const s = board(['aa........', 'b........', 'b.........']);
  const o = S.outcome(s, { c: 2, r: 0 }, 0);
  assert.equal(o.pops.length, 3);
  assert.equal(o.drops.length, 2, 'the two lemons hanging below drop');
  const t = board(['aa........']);
  assert.equal(S.outcome(t, { c: 5, r: 0 }, 0).pops.length, 0, 'apart: nothing pops');
});

test('rocks never pop but do drop; popping every flavour wins even with rocks stuck at the top', () => {
  const s = board(['#a........', 'a........']);
  s.ammo = 0;
  const { pops, drops } = S.outcome(s, { c: 2, r: 0 }, 0);
  assert.equal(pops.length, 3);
  assert.equal(drops.length, 0, 'the rock is still held by the top');
  // Shoot it for real: the cherries go, and the stuck rock tumbles away at the win.
  for (let i = 0; i < 97 && s.phase === 'play'; i++) {
    const { cell } = S.trace(s, S.AIM_MIN + (S.AIM_MAX - S.AIM_MIN) * i / 96);
    if (cell?.c === 2 && cell.r === 0) { s.aim = S.AIM_MIN + (S.AIM_MAX - S.AIM_MIN) * i / 96; S.shoot(s); flyOut(s); }
  }
  assert.equal(s.result?.won, true);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'drop'));
});

test('a big pop earns a fizz bomb, and the bomb pops everything round it', () => {
  const s = board(['aaaaaa..dd', 'bbbbbb...', 'cc........']);
  s.ammo = 0;
  s.aim = Math.PI / 2;
  for (let i = 0; i < 97; i++) {
    const a = S.AIM_MIN + (S.AIM_MAX - S.AIM_MIN) * i / 96;
    const { cell } = S.trace(s, a);
    if (cell && S.outcome(s, cell, 0).pops.length >= 3) { s.aim = a; break; }
  }
  S.shoot(s);
  flyOut(s);
  assert.equal(s.ammo, S.BOMB, '7 cherries + 8 hanging: a bomb is loaded');
  const b = board(['aabbccddee', 'abcdeabcd']);
  const o = S.outcome(b, { c: 4, r: 2 }, S.BOMB);
  assert.ok(o.pops.length >= 4);
  assert.ok(o.pops.every((key) => b.cells.get(key) !== undefined));
});

test('you can swap the next bubble in', () => {
  const s = S.newRound(2);
  s.ammo = 1; s.next = 2;
  assert.ok(S.swap(s));
  assert.deepEqual([s.ammo, s.next], [2, 1]);
});

test('the fizz rises after missed shots; too low costs a try (and the bottom fizzes away); out of tries is a loss with nothing lost', () => {
  const s = S.newRound(5);
  let rises = 0, ouches = 0;
  // A robot that just shoots straight up, popping nothing much.
  for (let n = 0; n < 60 * 600 && s.phase !== 'done'; n++) {
    if (!s.shot && s.phase === 'play') { s.aim = Math.PI / 2 + ((n % 7) - 3) * 0.02; S.shoot(s); }
    S.step(s, 1 / 60);
    for (const e of S.takeEvents(s)) { if (e.type === 'rise') rises++; if (e.type === 'ouch') ouches++; }
  }
  assert.ok(rises > 0, 'it rose');
  assert.ok(rises <= S.LEVELS[5].extra);
  assert.ok(ouches > 0, 'it got too low');
  assert.ok(s.phase === 'done');
  if (!s.result.won) assert.equal(s.result.stars, 0);
  for (const [key] of s.cells) assert.ok(Math.floor(key / 16) < S.DEAD, 'nothing left below the line');
});

test('nothing changes while the bubble is flying, and shooting waits for it', () => {
  const s = S.newRound(0);
  S.shoot(s);
  assert.equal(S.shoot(s), false);
  assert.equal(S.swap(s), false);
});

test('the drawing copes with every level, aiming, popping, a bomb and a win', async () => {
  const { createScene, drawBubble, drawVolcano } = await import('../js/sodalab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  for (let i = 0; i < S.LEVELS.length; i++) {
    const s = S.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 70, bottom: 16 });
    for (let n = 0; n < 600 && s.phase !== 'done'; n++) {
      S.autoplay(s);
      S.step(s, 1 / 60);
      for (const e of S.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (n % 25 === 0) scene.draw(ctx, s, n % 50 ? 390 : 1280, 800, 1000 + n * 16, { top: 64, bottom: 80 });
    }
    s.phase = 'ouch'; s.ouchT = 0.5;
    scene.onEvent({ type: 'ouch', lives: 2, at: [{ x: 3, y: 9, k: 1 }] }, s);
    scene.draw(ctx, s, 1280, 800, 9000, {});
  }
  for (const k of [0, 1, 2, 3, 4, 5, S.ROCK, S.BOMB]) drawBubble(ctx, 50, 50, 20, k, 1);
  drawVolcano(ctx, 80, 80, 40, 1, { happy: true });
  assert.deepEqual(ctx.__bad, []);
});
