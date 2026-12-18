import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/dragonlab/round.js';

const fly = (s, secs, robot = true) => {
  const seen = [];
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) {
    if (robot) D.autoplay(s);
    D.step(s, 1 / 60);
    seen.push(...D.takeEvents(s));
  }
  return seen;
};
/** A level of our own: an empty sky unless said. */
const sky = (extra = {}) => D.newRound(0, 1, { level: { name: 'Test', length: 40, speed: 3, ...extra } });

test('fifteen levels: ten plain, then five strange ones', () => {
  assert.equal(D.LEVELS.length, 15);
  const odd = D.LEVELS.slice(10);
  assert.ok(odd[0].flapTime && odd[1].planet && odd[2].wind && odd[3].twin && odd[4].sneeze);
  assert.ok(D.LEVELS.slice(0, 10).every((L) => !L.flapTime && !L.planet && !L.wind && !L.twin && !L.sneeze));
  for (const L of D.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot flies every level to the end, nearly without a bump', () => {
  for (let i = 0; i < D.LEVELS.length; i++) {
    for (const tries of [1, 2, 3]) {
      const s = D.newRound(i, tries, { seed: 100 * tries + i });
      const done = fly(s, 240).find((e) => e.type === 'done');
      assert.ok(done?.won, `${D.LEVELS[i].name} seed ${tries}`);
      assert.ok(done.stars >= 2, `${D.LEVELS[i].name} seed ${tries}: ${done.bumps} bumps`);
    }
  }
});

test('the same level comes out the same every try', () => {
  const a = D.newRound(3, 1), b = D.newRound(3, 5);
  assert.deepEqual(a.path, b.path);
  assert.deepEqual(a.worlds, b.worlds);
});

test('holding flaps up; letting go glides down; nothing starts till the first flap', () => {
  const s = sky();
  fly(s, 1, false);
  assert.equal(s.phase, 'ready');
  assert.equal(s.x, 0);
  const y0 = s.y;
  D.setHold(s, true);
  fly(s, 0.5, false);
  assert.equal(s.phase, 'fly');
  assert.ok(s.y < y0 - 1);
  const y1 = s.y;
  D.setHold(s, false);
  fly(s, 0.5, false);
  assert.ok(s.y > y1 + 0.5);
  assert.ok(s.x > 2);
});

test('a bump is an oof, not an end; stars go by bumps', () => {
  const s = sky();
  s.worlds[0].push({ kind: 'cloud', x: 3, y: s.y, r: 0.8, bob: 0 });
  D.setHold(s, true);
  D.setHold(s, false);
  s.vy = 0;
  // hover level by hand into the cloud
  const seen = [];
  for (let n = 0; n < 90; n++) { s.vy = 0; s.hold = false; D.step(s, 1 / 60); s.y = s.worlds[0][0].y; seen.push(...D.takeEvents(s)); }
  assert.equal(seen.filter((e) => e.type === 'bump').length, 1, 'one bump, then a moment to get past');
  assert.equal(s.bumps, 1);
  assert.equal(D.starsNow(s), 2);
  s.bumps = 3;
  assert.equal(D.starsNow(s), 1);
  assert.equal(s.phase, 'fly');
});

test('a pepper flower gives a sneeze that smashes a rock ahead', () => {
  const s = sky();
  s.pickups.push({ kind: 'pepper', x: 1, y: s.y });
  s.worlds[0].push({ kind: 'rock', x: 4, y: s.y, r: 0.55 });
  s.nextSneeze = 99;
  D.setHold(s, true);
  const seen = [];
  for (let n = 0; n < 120 && !seen.some((e) => e.type === 'smash'); n++) {
    s.vy = 0; s.y = s.worlds[0][0].y;
    if (s.charges && s.worlds[0][0].x - s.x < 2) D.sneeze(s);
    D.step(s, 1 / 60);
    seen.push(...D.takeEvents(s));
  }
  assert.ok(seen.some((e) => e.type === 'pepper'));
  assert.ok(seen.some((e) => e.type === 'sneeze' && !e.auto));
  assert.ok(seen.some((e) => e.type === 'smash'));
  assert.equal(s.bumps, 0);
  assert.equal(D.sneeze(s), false, 'no sneezes left');
});

test('Flap Time: nothing moves while you let go', () => {
  const s = D.newRound(10);
  D.setHold(s, true);
  fly(s, 1, false);
  const { x, y, t } = s;
  D.setHold(s, false);
  D.aim(s, 1);
  fly(s, 2, false);
  assert.deepEqual([s.x, s.y, s.t], [x, y, t]);
  D.setHold(s, true);
  fly(s, 0.5, false);
  assert.ok(s.x > x && s.y < y, 'flies on, toward where you point');
});

test('Tiny Planet: round and round, and the end is every flower in bloom', () => {
  const s = D.newRound(11);
  const L = D.LEVELS[11];
  assert.equal(D.pathAt(s, 3), D.pathAt(s, 3 + L.length), 'the way round joins up');
  const seen = fly(s, 200);
  assert.ok(s.pickups.filter((p) => p.kind === 'flower').every((p) => p.got));
  assert.ok(seen.some((e) => e.type === 'done'));
});

test('You Are the Wind: the dragon flies itself, and puffs push it away', () => {
  const s = D.newRound(12);
  D.setHold(s, true);
  assert.equal(s.phase, 'ready', 'holding does nothing');
  assert.ok(D.puff(s, s.x, s.y - 1));
  const y = s.y;
  fly(s, 0.6, false);
  assert.ok(s.y > y + 0.3, 'a puff above pushes it down');
  for (let i = 0; i < 5; i++) D.puff(s, s.x, s.y + 1);
  assert.equal(s.puffs.length, D.PUFF_MAX);
});

test('Two Skies: a thing in the second sky bumps the dragon too', () => {
  const s = sky({ twin: true });
  assert.equal(s.worlds.length, 2);
  D.setHold(s, true);
  s.worlds[1].push({ kind: 'cloud', x: s.x + 1, y: s.y, r: 0.8, bob: 0 });
  const seen = [];
  for (let n = 0; n < 40; n++) { s.vy = 0; s.y = s.worlds[1][0].y; D.step(s, 1 / 60); seen.push(...D.takeEvents(s)); }
  assert.ok(seen.some((e) => e.type === 'bump' && e.world === 1));
});

test('The Big Sneeze: at the end of the nose you are blown back to the start', () => {
  const s = D.newRound(14);
  const seen = fly(s, 300);
  assert.ok(seen.some((e) => e.type === 'bigSneeze'));
  assert.ok(seen.some((e) => e.type === 'done'));
  assert.ok(s.x < 1 && s.dir === -1);
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawDragon } = await import('../js/dragonlab/scene.js');
  const ctx = fakeCtx();
  for (let i = 0; i < D.LEVELS.length; i++) {
    const s = D.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84 });
    for (let n = 0; n < 60 * 120 && s.phase !== 'done'; n++) {
      D.autoplay(s);
      if (s.level.flapTime && n % 200 > 180) D.setHold(s, false);
      D.step(s, 1 / 60);
      for (const e of D.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (n % 45 === 0) scene.draw(ctx, s, n % 90 ? 390 : 1280, 800, 1000 + n * 16, { top: 76 });
    }
    scene.draw(ctx, s, 1280, 800, 99000, {});
  }
  drawDragon(ctx, 50, 50, 40, 1, { dir: -1, oof: true, sneezy: true, flapping: true });
  assert.deepEqual(ctx.__bad, []);
});
