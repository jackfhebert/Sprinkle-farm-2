import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/towerlab/round.js';

const run = (s, secs, robot = false) => {
  const seen = [];
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) {
    if (robot) T.autoplay(s);
    T.step(s, 1 / 60);
    seen.push(...T.takeEvents(s));
  }
  return seen;
};
/** A level with no gumballs (unless said), to try things on. */
const quiet = (extra = {}) => T.newRound(0, 1, { level: { name: 'Test', floors: 4, every: 999, speed: 2, ...extra } });

test('fifteen levels: ten plain, then five strange ones (then fifteen of Gumball Roller)', () => {
  assert.equal(T.LEVELS.length, 30);
  assert.ok(T.LEVELS.slice(15).every((L) => L.roll) && T.LEVELS.slice(0, 15).every((L) => !L.roll));
  const odd = T.LEVELS.slice(10, 15);
  assert.ok(odd[0].build && odd[1].flip && odd[2].ball && odd[3].melt && odd[4].globe);
  assert.ok(T.LEVELS.slice(0, 10).every((L) => !L.build && !L.flip && !L.ball && !L.melt && !L.globe));
  for (const L of T.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot climbs every level to the crank', () => {
  for (let i = 0; i < 15; i++) {
    for (const tries of [1, 2, 3]) {
      const s = T.newRound(i, tries, { seed: 100 * tries + i });
      const done = run(s, 300, true).find((e) => e.type === 'done');
      assert.ok(done?.won, `${T.LEVELS[i].name} seed ${tries}`);
      assert.ok(done.stars >= 1 && done.stars <= 3);
    }
  }
});

test('the tower is the same every try; every plank has a way up', () => {
  for (let i = 0; i < 10; i++) {
    const a = T.newRound(i, 1), b = T.newRound(i, 4);
    assert.deepEqual(a.ladders, b.ladders);
    for (let k = 0; k < a.floors.length - 1; k++) {
      const up = a.ladders.some((l) => l.bot === a.floors[k].id && !l.broken) || a.lifts.some((l) => l.lo === a.floors[k].id);
      assert.ok(up, `${T.LEVELS[i].name} plank ${k}`);
    }
  }
});

test('walk to a ladder, climb it, and jump', () => {
  const s = quiet();
  const L = s.ladders.find((l) => l.bot === s.floors[0].id);
  T.setMove(s, Math.sign(L.x - s.me.x), 0);
  for (let n = 0; n < 600 && Math.abs(s.me.x - L.x) > 0.1; n++) T.step(s, 1 / 60);
  T.setMove(s, 0, 1);
  run(s, 2);
  assert.equal(s.me.state, 'stand');
  assert.equal(s.me.on.id, L.top);
  const y = s.me.y;
  T.setMove(s, 0, 0);
  T.jump(s);
  T.step(s, 1 / 60);
  assert.equal(s.me.state, 'air');
  let peak = y;
  for (let n = 0; n < 120; n++) { T.step(s, 1 / 60); peak = Math.max(peak, s.me.y); }
  assert.ok(peak - y > 1.3 && peak - y < 1.7, 'over a gumball with room to spare');
  assert.equal(s.me.state, 'stand');
});

test('a gumball bonks you back to where you got to, and costs a star; then a moment safe', () => {
  const s = quiet();
  s.balls.push({ id: 99, kind: 'ball', r: 0.34, x: s.me.x + 0.2, y: 0, vx: 0, vy: 0, state: 'roll', on: 0, dir: 1, seen: [], hopT: 9, lad: -1 });
  const seen = run(s, 0.1);
  assert.ok(seen.some((e) => e.type === 'bonk'));
  assert.equal(s.bonks, 1);
  assert.equal(T.starsNow(s), 2);
  assert.ok(s.me.dizzy > 0 && s.me.safe > 0);
  assert.equal(s.balls.length, 0, 'gumballs right by you go poof');
  assert.equal(s.phase, 'play');
});

test('jumping over a gumball earns a sprinkle', () => {
  const s = quiet();
  s.me.x = 6;
  s.balls.push({ id: 99, kind: 'ball', r: 0.34, x: 8, y: 0, vx: 0, vy: 0, state: 'roll', on: 0, dir: -1, seen: [], hopT: 9, lad: -1 });
  let seen = [];
  for (let n = 0; n < 90; n++) {
    if (s.balls[0] && s.balls[0].x - s.me.x < 1.15 && s.me.state === 'stand') T.jump(s); // straight up
    T.step(s, 1 / 60);
    seen = seen.concat(T.takeEvents(s));
  }
  assert.ok(seen.some((e) => e.type === 'hop'));
  assert.equal(s.bonks, 0);
  assert.equal(s.sprinkles, 1);
});

test('a lollipop mallet smashes gumballs, but you can\'t climb with it', () => {
  const s = quiet();
  s.mallets.push({ x: s.me.x, y: 0.75, got: false });
  run(s, 0.1);
  assert.ok(s.mallet > 0);
  s.balls.push({ id: 99, kind: 'ball', r: 0.34, x: s.me.x + 0.5, y: 0, vx: 0, vy: 0, state: 'roll', on: 0, dir: 1, seen: [], hopT: 9, lad: -1 });
  const seen = run(s, 0.1);
  assert.ok(seen.some((e) => e.type === 'smash'));
  assert.equal(s.bonks, 0);
  const L = s.ladders.find((l) => l.bot === s.floors[0].id);
  s.me.x = L.x;
  T.setMove(s, 0, 1);
  run(s, 0.5);
  assert.equal(s.me.state, 'stand', 'no climbing while holding it');
  run(s, T.MALLET_SECS + 2);
  assert.equal(s.mallet, 0);
  assert.notEqual(s.me.on.id, s.floors[0].id, 'up you go once it\'s gone');
});

test('a broken ladder won\'t go up', () => {
  const s = quiet();
  const L = s.ladders.find((l) => l.bot === s.floors[0].id);
  L.broken = true;
  s.me.x = L.x;
  T.setMove(s, 0, 1);
  run(s, 1);
  assert.equal(s.me.on.id, s.floors[0].id);
});

test('a lift carries you up to the next plank', () => {
  const s = T.newRound(5);
  const l = s.lifts[0];
  s.me = { ...s.me, x: l.x, y: T.segY(s.segs[l.lo], l.x), on: { kind: 'seg', id: l.lo } };
  run(s, 12);
  assert.equal(s.me.on.id, l.hi);
});

test('Ladder Maker: click between two planks for a ladder; there are only so many', () => {
  const s = T.newRound(10);
  assert.equal(s.ladders.length, 0);
  const kit = s.kit;
  assert.equal(T.placeLadder(s, 5, 1.5), true);
  assert.equal(s.ladders[0].bot, s.floors[0].id);
  assert.equal(s.ladders[0].top, s.floors[1].id);
  assert.equal(s.kit, kit - 1);
  assert.equal(T.placeLadder(s, 5.3, 1), false, 'not on top of another');
  assert.equal(T.placeLadder(s, 13.5, 1.5), false, 'no plank above there');
  s.kit = 0;
  assert.equal(T.placeLadder(s, 9, 1.5), false);
});

test('Upside Down: the star flips you onto the underside of the plank above', () => {
  const s = T.newRound(11);
  T.setMove(s, 1, 0);
  const seen = run(s, 1.5);
  assert.ok(seen.some((e) => e.type === 'flip'));
  T.setMove(s, 0, 0);
  run(s, 1);
  assert.equal(s.me.up, -1);
  assert.equal(s.me.state, 'stand');
  assert.equal(s.me.on.id, s.floors[1].id);
});

test('You Are the Gumball: three times into the jar; bonking a climber costs a star', () => {
  const s = T.newRound(12);
  assert.equal(s.me, null);
  assert.equal(s.climbers.length, 4);
  const c = s.climbers[0];
  s.you.x = c.x + 0.1; s.you.y = c.y; s.you.on = c.on.id;
  const seen = run(s, 0.05);
  assert.ok(seen.some((e) => e.type === 'bonk'));
  assert.ok(c.dizzy > 0);
  const all = run(s, 200, true);
  assert.equal(all.filter((e) => e.type === 'lap').length, 3);
  assert.ok(all.some((e) => e.type === 'done'));
});

test('Melting Tower: the planks melt from the bottom; the cloud puffs you up', () => {
  const s = T.newRound(13);
  const seen = run(s, 20);
  assert.ok(seen.some((e) => e.type === 'melt'));
  assert.ok(s.floors[0].gone);
  assert.ok(seen.some((e) => e.type === 'puff'), 'standing still, the cloud catches you');
  assert.ok(s.bonks >= 1);
  assert.ok(!s.segs[s.me.on.id].gone);
});

test('Inside the Machine: jump up through a ledge onto it; it sinks a little under you', () => {
  const s = T.newRound(14);
  const ledge = s.segs.find((p) => p.ledge && p.floor === 1);
  s.me.x = (Math.max(ledge.x0, s.segs[s.me.on.id].x0) + Math.min(ledge.x1, s.segs[s.me.on.id].x1)) / 2;
  T.jump(s);
  run(s, 1);
  assert.equal(s.me.on.id, ledge.id);
  assert.ok(ledge.off > 0);
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawGumball, drawMachine, drawMallet, drawCrank } = await import('../js/towerlab/scene.js');
  const ctx = fakeCtx();
  for (let i = 0; i < T.LEVELS.length; i++) {
    const s = T.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84 });
    for (let n = 0; n < 60 * 120 && s.phase !== 'done'; n++) {
      T.autoplay(s);
      T.step(s, 1 / 60);
      for (const e of T.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (n % 50 === 0) scene.draw(ctx, s, n % 100 ? 390 : 1280, 800, 1000 + n * 16, { top: 76, bottom: 86 });
    }
    for (let k = 0; k < 5; k++) { scene.update(0.5); scene.draw(ctx, s, 1280, 800, 99000 + k * 500, {}); }
  }
  drawGumball(ctx, 50, 50, 20, '#ff5a5f', { face: true, stripe: true });
  drawMachine(ctx, 80, 120, 40, 1, { dir: -1 });
  drawMallet(ctx, 50, 50, 30, 1);
  drawCrank(ctx, 50, 50, 30, 1, 2, true);
  assert.deepEqual(ctx.__bad, []);
});
