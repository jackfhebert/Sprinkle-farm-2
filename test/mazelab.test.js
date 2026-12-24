import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/mazelab/round.js';

const run = (s, secs, robot = false) => {
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) {
    if (robot) M.autoplay(s);
    M.step(s, 1 / 60);
  }
};
/** Everywhere the mouse can get to from (x, y), mouse holes included. */
const reach = (s, sx, sy) => {
  const seen = new Set([sy * s.w + sx]);
  const q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const d of Object.keys(M.DIRS)) {
      if (!M.canGo(s, x, y, d)) continue;
      let nx = x + M.DIRS[d][0], ny = y + M.DIRS[d][1];
      const c = s.grid[ny * s.w + nx];
      if (/[1-9]/.test(c)) { const o = s.holes.get(c).find((h) => h.x !== nx || h.y !== ny); nx = o.x; ny = o.y; }
      const k = ny * s.w + nx;
      if (!seen.has(k)) { seen.add(k); q.push([nx, ny]); }
    }
  }
  return seen;
};
/** A little open room with no kittens, for poking at. */
const room = (rows, extra = {}) => {
  const s = M.newRound(0);
  s.level = { ...s.level, map: rows, ...extra };
  Object.assign(s, M.parseMap(s.level));
  s.total = s.food.size;
  s.cats = [];
  s.mouse = { x: s.start.x, y: s.start.y, dir: null, k: 0, face: 'left' };
  return s;
};

test('fifteen levels (then fifteen of Kitten Chase), each a closed maze with one mouse, a basket, a door and holes in pairs', () => {
  assert.equal(M.LEVELS.filter((L) => !L.chase).length, 15);
  assert.equal(M.LEVELS.length, 30);
  for (const L of M.LEVELS) {
    const w = L.map[0].length;
    for (const row of L.map) assert.equal(row.length, w, `${L.name}: ${row}`);
    assert.equal(L.map.join('').split('M').length - 1, 1, L.name);
    const m = M.parseMap(L);
    assert.ok(m.kittens.length >= 1 && m.door, L.name);
    for (const [k, v] of m.holes) assert.equal(v.length, 2, `${L.name}: hole ${k}`);
    for (let x = 0; x < w; x++) for (const y of [0, m.h - 1]) assert.ok(/[#1-9]/.test(m.grid[y * w + x]), `${L.name}: edge`);
    for (let y = 0; y < m.h; y++) for (const x of [0, w - 1]) assert.ok(/[#1-9]/.test(m.grid[y * w + x]), `${L.name}: edge`);
    assert.ok([...m.food.values()].includes('cheese') || m.rollers.length, L.name);
  }
});

test('every crumb can be reached, and no one-way door traps the mouse', () => {
  for (let i = 0; i < M.LEVELS.length; i++) {
    const s = M.newRound(i);
    s.level = { ...s.level, blink: 0 }; // jelly doors open
    const from = reach(s, s.start.x, s.start.y);
    for (const r of s.rollers) assert.ok(from.has(r.y * s.w + r.x), `${s.level.name}: cheese`);
    for (const k of s.food.keys()) assert.ok(from.has(k), `${s.level.name}: food at ${k % s.w},${Math.floor(k / s.w)}`);
    const home = s.start.y * s.w + s.start.x;
    for (const k of from) assert.ok(reach(s, k % s.w, Math.floor(k / s.w)).has(home), `${s.level.name}: stuck at ${k % s.w},${Math.floor(k / s.w)}`);
  }
});

test('one-way doors sit in straight corridors that run their way', () => {
  for (const L of M.LEVELS) {
    const { w, grid } = M.parseMap(L);
    grid.forEach((c, k) => {
      if (!'<>^v'.includes(c)) return;
      const x = k % w, y = Math.floor(k / w);
      const open = (dx, dy) => grid[(y + dy) * w + x + dx] !== '#';
      const flat = c === '<' || c === '>';
      assert.ok(flat ? open(-1, 0) && open(1, 0) && !open(0, -1) && !open(0, 1) : open(0, -1) && open(0, 1) && !open(-1, 0) && !open(1, 0), `${L.name}: ${c} at ${x},${y}`);
    });
  }
});

test('a robot player clears every level, and most of its tries', () => {
  let wins = 0, runs = 0;
  for (let i = 0; i < 15; i++) {
    let won = false;
    for (const tries of [1, 2, 3, 4]) {
      const s = M.newRound(i, tries);
      run(s, 400, true);
      assert.equal(s.phase, 'done', `${M.LEVELS[i].name} (${tries}): still going`);
      runs++;
      if (s.result.won) { wins++; won = true; assert.equal(s.result.eaten, s.result.total); }
    }
    assert.ok(won, `${M.LEVELS[i].name}: never won`);
  }
  assert.ok(wins >= runs * 0.8, `${wins}/${runs}`);
});

test('the mouse waits for a key, goes, turns round at once, and stops at walls', () => {
  const s = room(['#######', '#M....#', '#######']);
  M.step(s, 1);
  assert.equal(s.phase, 'ready');
  assert.equal(s.mouse.x, 1);
  M.steer(s, 'right');
  assert.deepEqual(M.takeEvents(s).map((e) => e.type), ['go']);
  M.step(s, 0.1);
  assert.equal(s.mouse.dir, 'right');
  assert.ok(s.mouse.k > 0.4);
  const p = M.posOf(s.mouse).x;
  M.steer(s, 'left');
  assert.equal(s.mouse.dir, 'left');
  assert.ok(Math.abs(M.posOf(s.mouse).x - p) < 1e-9, 'turning round keeps its place');
  M.steer(s, 'right');
  M.step(s, 0.3);
  // Can't go up into a wall: keeps going right.
  M.steer(s, 'up');
  M.step(s, 2);
  assert.equal(s.phase, 'done', 'ate every crumb');
  assert.ok(s.result.won);
  assert.equal(s.result.stars, 3);
});

test('crumbs are eaten one by one; the last one wins', () => {
  const s = room(['######', '#M..o#', '######']);
  M.steer(s, 'right');
  M.step(s, 0.21);
  const ev = M.takeEvents(s).filter((e) => e.type === 'crumb');
  assert.equal(ev.length, 1);
  assert.equal(ev[0].left, 2);
  run(s, 2);
  assert.ok(s.result.won);
  assert.equal(s.result.eaten, 3);
});

test('cheese makes kittens dizzy; bumping a dizzy kitten boops it home', () => {
  const s = room(['########', '#Mo...K#', '########'], { dizzy: 5, speed: 1, smart: 1, release: 0 });
  s.cats = [{ x: 6, y: 1, dir: null, k: 0, home: { x: 6, y: 1 }, i: 0, state: 'chase', leaveAt: 0, booped: false }];
  M.steer(s, 'right');
  M.step(s, 0.21);
  assert.ok(s.dizzy > 0);
  assert.ok(M.takeEvents(s).some((e) => e.type === 'cheese'));
  for (let n = 0; n < 60 && !s.boops; n++) M.step(s, 1 / 60);
  assert.equal(s.boops, 1);
  assert.equal(s.lives, M.LIVES, 'no try lost');
  assert.equal(s.cats[0].state, 'wait');
  assert.ok(s.cats[0].booped);
});

test('a kitten catching the mouse costs a try; crumbs stay eaten; three catches end it with no stars', () => {
  const s = room(['#########', '#M.....K#', '#########'], { speed: 2, smart: 1, release: 0 });
  const cat = () => ({ x: 7, y: 1, dir: null, k: 0, home: { x: 7, y: 1 }, i: 0, state: 'chase', leaveAt: 0, booped: false });
  s.kittens = [{ x: 7, y: 1 }];
  s.cats = [cat()];
  M.steer(s, 'right');
  for (let n = 0; n < 200 && s.phase === 'play'; n++) M.step(s, 1 / 60);
  assert.equal(s.phase, 'ouch');
  assert.equal(s.lives, M.LIVES - 1);
  const left = s.food.size;
  assert.ok(left < 5);
  M.step(s, M.OUCH_SECS + 0.01);
  assert.equal(s.phase, 'ready');
  assert.equal(s.food.size, left, 'crumbs stay eaten');
  assert.equal(s.mouse.x, 1);
  for (let k = 0; k < 2; k++) {
    s.cats = [cat()];
    M.steer(s, 'right');
    for (let n = 0; n < 400 && s.phase === 'play'; n++) M.step(s, 1 / 60);
    if (s.phase === 'ouch') M.step(s, M.OUCH_SECS + 0.01);
  }
  assert.equal(s.phase, 'done');
  assert.equal(s.result.won, false);
  assert.equal(s.result.stars, 0);
});

test('mouse holes take the mouse across, but kittens do not fit', () => {
  const s = room(['#######', '1M...#1', '#######']);
  M.steer(s, 'left');
  M.step(s, 0.21);
  assert.ok(M.takeEvents(s).some((e) => e.type === 'hole'));
  assert.equal(s.mouse.x, 6);
  assert.equal(M.canGo(s, 2, 1, 'left', { state: 'chase' }), true);
  assert.equal(M.canGo(s, 1, 1, 'left', { state: 'chase' }), false);
});

test('one-way doors only let you through their way; the basket door only lets kittens out', () => {
  const s = room(['#######', '#M.>..#', '###-###', '#######']);
  assert.equal(M.canGo(s, 2, 1, 'right'), true);
  assert.equal(M.canGo(s, 4, 1, 'left'), false);
  assert.equal(M.canGo(s, 3, 1, 'left'), false);
  assert.equal(M.canGo(s, 3, 2, 'up'), false); // a wall-side check: nothing goes up into the door
  assert.equal(M.canGo(s, 3, 1, 'down'), false, 'the mouse cannot use the basket door');
  assert.equal(M.canGo(s, 3, 1, 'down', { state: 'chase' }), false);
  assert.equal(M.canGo(s, 3, 3, 'up', { state: 'leave' }), true);
});

test('jelly doors: A and B take turns being open; the robot copes', () => {
  const s = room(['#######', '#M.A.B#', '#######'], { blink: 2 });
  s.clock = 0.5;
  assert.equal(M.doorOpen(s, 'A'), true);
  assert.equal(M.doorOpen(s, 'B'), false);
  assert.equal(M.canGo(s, 2, 1, 'right'), true);
  assert.equal(M.canGo(s, 4, 1, 'right'), false, 'B is shut');
  s.clock = 2.5;
  assert.equal(M.doorOpen(s, 'A'), false);
  assert.equal(M.canGo(s, 2, 1, 'right'), false, 'A is shut now');
  assert.equal(M.canGo(s, 4, 1, 'right'), true);
  assert.ok(Math.abs(M.doorSwapIn(s) - 1.5) < 1e-9);
  // Kittens are stopped by shut doors too.
  assert.equal(M.canGo(s, 2, 1, 'right', { state: 'chase' }), false);
  // A level with no blink: always open.
  const n = room(['#####', '#MA.#', '#####']);
  n.clock = 3;
  assert.equal(M.doorOpen(n, 'A'), true);
});

test('runaway cheese rolls away from the mouse, and catching it makes the kittens dizzy', () => {
  const s = room(['#########', '#M.....o#', '#########'], { runaway: true, dizzy: 5 });
  assert.equal(s.rollers.length, 1);
  assert.equal(s.food.size, 5);
  assert.equal(M.foodLeft(s), 6);
  // Mouse far off: it wanders (or rests). Put the mouse near the middle with the cheese beside it.
  s.rollers[0] = { x: 4, y: 1, dir: null, k: 0 };
  s.mouse.x = 2;
  M.steer(s, 'right');
  M.step(s, 0.05);
  assert.equal(s.rollers[0].dir, 'right', 'away from the mouse');
  // Cornered at the end, the mouse catches it.
  const ev = [];
  for (let k = 0; k < 120 && s.rollers.length; k++) { M.step(s, 1 / 60); ev.push(...M.takeEvents(s)); }
  assert.equal(s.rollers.length, 0);
  assert.ok(ev.some((e) => e.type === 'cheese'));
  assert.ok(s.dizzy > 0);
  M.steer(s, 'right');
  run(s, 1.5);
  M.steer(s, 'left');
  run(s, 3);
  assert.ok(s.result?.won, 'and with every crumb eaten too, a win');
});

test('messy kittens spill crumbs behind them, up to the level\'s limit', () => {
  const i = M.LEVELS.findIndex((L) => L.messy && !L.blink);
  const s = M.newRound(i);
  const ev = [];
  for (let n = 0; n < 60 * 120 && s.phase !== 'done'; n++) {
    M.autoplay(s); M.step(s, 1 / 60);
    for (const e of M.takeEvents(s)) ev.push(e);
  }
  const spills = ev.filter((e) => e.type === 'spill');
  assert.ok(spills.length > 0, 'some spills');
  assert.ok(spills.length <= s.level.messy);
  assert.equal(s.total, M.parseMap(s.level).food.size + spills.length);
});

test('butter: the mouse slides straight across and can\'t turn or turn round on it', () => {
  const s = room(['#######', '#M~~~.#', '##.##.#', '#######']);
  M.steer(s, 'right');
  M.step(s, 0.21); // onto the butter at x=2
  assert.equal(s.mouse.x, 2);
  M.steer(s, 'left'); // no turning round on butter
  assert.equal(s.mouse.dir, 'right');
  M.steer(s, 'down'); // there's a gap below x=2, but it's slippery
  M.step(s, 0.21);
  assert.equal(s.mouse.y, 1, 'slid past the gap');
  assert.ok(s.mouse.x >= 3);
  // Off the butter (x=5) it can turn again.
  for (let k = 0; k < 60; k++) M.step(s, 1 / 60);
  assert.deepEqual([s.mouse.x, s.mouse.y], [5, 2], 'turned down at x=5');
});

test('stars: one per try left', () => {
  assert.equal(M.starsFor(3), 3);
  assert.equal(M.starsFor(1), 1);
  assert.equal(M.starsFor(0), 0);
});

test('the scene draws every level with palette colours and no bad calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawMouse, drawKitten, drawCheese } = await import('../js/mazelab/scene.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (let i = 0; i < M.LEVELS.length; i++) {
    const s = M.newRound(i);
    scene.reset();
    scene.draw(ctx, s, 800, 600, 0, { top: 60 });
    run(s, 6, true);
    for (const e of M.takeEvents(s)) scene.onEvent(e);
    scene.update(0.1);
    scene.draw(ctx, s, 800, 600, 1234, { top: 60 });
    s.dizzy = 1; s.phase = 'ouch';
    scene.draw(ctx, s, 800, 600, 2000);
  }
  drawMouse(ctx, 50, 50, 30, 0, 1, { happy: true, moving: true });
  drawKitten(ctx, 50, 50, 30, 2, 1, { dizzy: true });
  drawKitten(ctx, 50, 50, 30, 3, 1, { hug: true });
  drawCheese(ctx, 50, 50, 30, 1);
  assert.deepEqual(ctx.__bad, []);
});
