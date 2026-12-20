import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/cannonlab/round.js';
import { createScene, drawAmmo } from '../js/cannonlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Step until the phase changes away from `from` (or give up). */
function runWhile(s, from, rng, max = 30) {
  const ev = [];
  for (let t = 0; t < max && from.includes(s.phase); t += 1 / 60) { R.step(s, 1 / 60, rng); ev.push(...R.takeEvents(s)); }
  return ev;
}
/** Fire, then step until the shot (and the pirates' reply) is done and it's your turn again, or the round ends. */
function fullTurn(s, rng) {
  R.fire(s);
  return runWhile(s, ['flight', 'settle', 'pirate', 'sail'], rng);
}
/** The aim power that lands a shot closest to world x (no wind), by trying them all. */
function powerFor(s, angle, x) {
  let best = null;
  for (let p = 0.2; p <= 1; p += 0.005) {
    R.setAim(s, angle, p);
    const pts = R.previewPath(s, 6, 600);
    const hit = pts.find((q, i) => i > 3 && q.y <= Math.max(R.SEA, R.groundAt(s, q.x)));
    if (hit && (!best || Math.abs(hit.x - x) < best.d)) best = { p, d: Math.abs(hit.x - x) };
  }
  return best.p;
}
const calm = (rng = seeded(4)) => { const s = R.newRound(rng, 0); s.wind = 0; return s; };

test('a new round: an island on the left, open sea, the galleon out on the right', () => {
  const s = R.newRound(seeded(1), 0);
  assert.equal(s.phase, 'aim');
  assert.ok(R.groundAt(s, R.FARMER_X) > R.SEA + 150, 'the farmer is up on a hill');
  assert.ok(R.groundAt(s, R.BEACH - 30) > R.SEA, 'land down to the beach');
  assert.ok(R.isWater(s, R.BEACH + 200) && R.isWater(s, 1300), 'sea out past the beach');
  assert.ok(s.ship.x > 1200);
  assert.equal(s.ship.hp, R.LEVELS[0].hp);
  assert.equal(s.farmer.cheer, R.START_CHEER);
  assert.ok(s.crops.length >= 5);
  assert.equal(s.ammo.gumball, Infinity);
  assert.ok(Math.abs(s.wind) <= R.LEVELS[0].wind);
});

test('ammo runs out, and you can only pick what you have', () => {
  const s = calm();
  assert.ok(R.pickAmmo(s, 'jawbreaker'));
  R.setAim(s, 1.2, 0.3);
  const n = s.ammo.jawbreaker;
  assert.ok(R.fire(s));
  assert.equal(s.ammo.jawbreaker, n - 1);
  assert.equal(R.fire(s), false, 'one shot per turn');
  s.ammo.mine = 0;
  assert.equal(R.pickAmmo(s, 'mine'), false);
  assert.equal(R.pickAmmo(s, 'pirate'), false, "you can't load the pirates' ammo");
});

test('a shot on the galleon damages it; a shot in the sea crystallizes instead of exploding', () => {
  const rng = seeded(5);
  const s = calm(rng);
  R.setAim(s, 0.8, powerFor(s, 0.8, s.ship.x));
  R.fire(s);
  const ev = runWhile(s, ['flight'], rng);
  assert.ok(ev.some((e) => e.type === 'shipHit'), 'hit the ship');
  assert.ok(s.ship.hp < s.ship.max);

  const t = calm(rng);
  const x = 1000;
  R.setAim(t, 0.8, powerFor(t, 0.8, x));
  R.fire(t);
  const ev2 = runWhile(t, ['flight'], rng);
  assert.ok(ev2.some((e) => e.type === 'splash'));
  assert.ok(!ev2.some((e) => e.type === 'boom'), 'water never explodes');
  assert.ok(t.stats.crystal > 0);
  const i = Math.floor(ev2.find((e) => e.type === 'splash').x / R.COL);
  assert.ok(t.crystal[i] > 0, 'rock candy grew where it splashed');
});

test('one gumball splash makes a shoal; two in the same spot break the surface', () => {
  const s = calm();
  R.crystallize(s, 1000, R.AMMO.gumball.iceR, R.AMMO.gumball.ice, true);
  assert.ok(R.groundAt(s, 1000) < R.SEA - R.DRAFT, 'still under water');
  R.crystallize(s, 1000, R.AMMO.gumball.iceR, R.AMMO.gumball.ice, true);
  assert.ok(R.groundAt(s, 1000) >= R.SEA - R.DRAFT, 'now a reef');
});

test('craters dig out crystal first, then land, but the island stays above the sea', () => {
  const s = calm();
  const x = 300, h0 = R.groundAt(s, x);
  R.crater(s, x, h0, 30);
  assert.ok(R.groundAt(s, x) < h0 - 20);
  assert.ok(s.scorch[Math.floor(x / R.COL)] > 0, 'blasted land turns gloomy');
  for (let k = 0; k < 40; k++) R.crater(s, x, R.groundAt(s, x), 40);
  assert.ok(R.groundAt(s, x) > R.SEA, 'never dug into the sea');

  R.crystallize(s, 1100, 40, 80, true);
  const c = s.crystal[Math.floor(1100 / R.COL)], l = s.land[Math.floor(1100 / R.COL)];
  R.crater(s, 1100, R.groundAt(s, 1100), 20);
  assert.ok(s.crystal[Math.floor(1100 / R.COL)] < c);
  assert.equal(s.land[Math.floor(1100 / R.COL)], l, 'the sea floor under it is untouched');
});

test('a rock candy reef stops the galleon, and the pirates turn their guns on it', () => {
  const rng = seeded(8);
  const s = calm(rng);
  R.crystallize(s, s.ship.x - R.BOW - 60, 50, 95, true);
  R.setAim(s, 1.4, 0.05); // a dud shot near home
  const ev = fullTurn(s, rng);
  assert.ok(ev.some((e) => e.type === 'aground'), 'ran aground');
  assert.equal(s.ship.aground, true);
  const before = s.ship.x;
  R.setAim(s, 1.4, 0.05);
  const ev2 = fullTurn(s, rng);
  assert.equal(ev2.find((e) => e.type === 'turn' && e.who === 'pirates').target, 'reef');
  assert.ok(s.ship.x >= before - 1, 'still stuck behind it (or freed a little)');
});

test('with a clear sea the galleon sails in and the pirates land: you lose (and nothing else happens)', () => {
  const rng = seeded(9);
  const s = calm(rng);
  s.farmer.cheer = 1e9; // so the pirates' aim can't end it first
  let ev = [];
  for (let k = 0; k < 20 && s.phase === 'aim'; k++) { R.setAim(s, 1.5, 0); ev = ev.concat(fullTurn(s, rng)); }
  assert.equal(s.phase, 'lost');
  assert.equal(s.why, 'landed');
  assert.equal(R.summary(s).stars, 0);
  assert.ok(ev.some((e) => e.type === 'lose'));
});

test('the pirates find their range: with no error their shot lands on the farmer', () => {
  const rng = seeded(10);
  const s = calm(rng);
  const m = R.pirateMuzzle(s);
  const v = R.solveSpeed(s, m, 0.8, s.farmer.x, R.groundAt(s, s.farmer.x) + 20);
  assert.ok(v > 300 && v < 1400, `speed ${v}`);
  s.pirateErr = 0;
  s.level = { ...s.level, err: 0, minErr: 0 };
  R.setAim(s, 1.5, 0);
  const ev = fullTurn(s, rng);
  assert.ok(ev.some((e) => e.type === 'farmerHit'), 'direct hit');
  assert.ok(s.farmer.cheer < R.START_CHEER);
});

test('sink the galleon to win, with stars', () => {
  const rng = seeded(11);
  const s = calm(rng);
  s.ship.hp = 5;
  R.setAim(s, 0.8, powerFor(s, 0.8, s.ship.x));
  const ev = fullTurn(s, rng);
  assert.equal(s.phase, 'won');
  assert.equal(s.why, 'sunk');
  assert.ok(ev.some((e) => e.type === 'win'));
  assert.ok(R.summary(s).stars >= 2);
});

test('hold them off until the tide turns to win', () => {
  const rng = seeded(12);
  const s = calm(rng);
  s.holdLeft = 1;
  R.setAim(s, 1.5, 0);
  fullTurn(s, rng);
  assert.equal(s.phase, 'won');
  assert.equal(s.why, 'tide');
});

test('a popping candy mine floats until the galleon sails into it', () => {
  const rng = seeded(13);
  const s = calm(rng);
  R.pickAmmo(s, 'mine');
  const target = s.ship.x - R.BOW - 40;
  R.setAim(s, 0.8, powerFor(s, 0.8, target));
  R.fire(s);
  const ev = runWhile(s, ['flight'], rng);
  assert.ok(ev.some((e) => e.type === 'mine'));
  assert.equal(s.mines.length, 1);
  const hp = s.ship.hp;
  const ev2 = runWhile(s, ['settle', 'pirate', 'flight', 'sail'], rng);
  assert.equal(s.mines.length, 0, 'it went off');
  assert.ok(ev2.some((e) => e.type === 'boom' && e.kind === 'mine'));
  assert.ok(s.ship.hp < hp);
});

test('a sprinkle bomb bursts into little ones; a jelly bounces first', () => {
  const rng = seeded(14);
  const s = calm(rng);
  R.pickAmmo(s, 'sprinkle');
  R.setAim(s, 0.9, powerFor(s, 0.9, 420));
  R.fire(s);
  const ev = runWhile(s, ['flight'], rng);
  assert.ok(ev.some((e) => e.type === 'burst'));
  assert.ok(ev.filter((e) => e.type === 'boom' || e.type === 'splash').length >= 4);

  const t = calm(rng);
  R.pickAmmo(t, 'jelly');
  R.setAim(t, 0.6, powerFor(t, 0.6, 800));
  R.fire(t);
  const ev2 = runWhile(t, ['flight'], rng);
  assert.ok(ev2.filter((e) => e.type === 'bounce' || e.type === 'skip').length >= 1);
});

test('the wind pushes shots: the same aim lands further with the wind behind it', () => {
  const where = (wind) => {
    const s = calm(seeded(15));
    s.wind = wind;
    R.setAim(s, 0.9, 0.55);
    R.fire(s);
    const ev = runWhile(s, ['flight'], seeded(1));
    return ev.find((e) => e.type === 'boom' || e.type === 'splash' || e.type === 'shipHit').x;
  };
  assert.ok(where(1.2) > where(0) + 40);
  assert.ok(where(-1.2) < where(0) - 40);
});

test('every level can be set up', () => {
  R.LEVELS.forEach((L, i) => {
    const s = R.newRound(seeded(i + 2), i);
    assert.equal(s.level.name, L.name);
    assert.equal(s.holdLeft, L.hold);
  });
});

test('the scene draws every phase cleanly', () => {
  const rng = seeded(21);
  const scene = createScene();
  const ctx = fakeCtx();
  const s = calm(rng);
  R.crystallize(s, 1000, 50, 95, true);
  R.crater(s, 300, R.groundAt(s, 300), 30);
  s.mines.push({ x: 900, id: 1 });
  for (const [W, H] of [[1280, 760], [390, 844], [2400, 900]]) scene.draw(ctx, s, W, H, 1000);
  R.setAim(s, 0.8, powerFor(s, 0.8, s.ship.x));
  R.fire(s);
  for (let k = 0; k < 400 && s.phase !== 'aim'; k++) {
    R.step(s, 1 / 60, rng);
    for (const e of R.takeEvents(s)) scene.onEvent(e, s);
    scene.update(1 / 60);
    scene.draw(ctx, s, 1280, 760, k * 16);
  }
  for (const why of ['sunk', 'tide']) {
    s.phase = 'won'; s.why = why; s.timer = 1.5;
    scene.draw(ctx, s, 1280, 760, 5000);
  }
  s.phase = 'lost'; s.why = 'landed';
  scene.draw(ctx, s, 1280, 760, 5000);
  for (const kind of [...R.LOADOUT_KINDS, 'pirate', 'bit']) drawAmmo(ctx, kind, 20, 20, 10, 1);
  assert.deepEqual(ctx.__bad, []);
});

test('fifty levels, harder then stranger; a robot player wins every one, even aiming a little off', () => {
  assert.equal(R.LEVELS.length, 50);
  for (const L of R.LEVELS) assert.ok(L.blurb && L.blurb.length < 60, L.name);
  assert.equal(new Set(R.LEVELS.map((L) => L.name)).size, 50);
  for (const [i, L] of R.LEVELS.entries()) {
    for (const off of [0, 0.06]) {
      for (const k of [1, 2, 3]) {
        const rng = seeded(k * 77);
        const s = R.newRound(rng, i);
        for (let n = 0; n < 60 * 600 && s.phase !== 'won' && s.phase !== 'lost'; n++) {
          R.autoplay(s, off ? (rng() * 2 - 1) * off : 0);
          R.step(s, 1 / 60, rng);
          R.takeEvents(s);
        }
        assert.equal(s.phase, 'won', `${L.name} (off ${off}, seed ${k}): ${s.why}`);
      }
    }
  }
  // Bigger hulls and more shots later on; extra jawbreakers where the hull is toughest.
  const last = R.LEVELS[R.LEVELS.length - 1];
  assert.ok(last.hp > R.LEVELS[3].hp && last.shots === 2 && last.boss);
  assert.equal(R.newRound(seeded(), R.LEVELS.findIndex((L) => L.name === 'Iron Hull')).ammo.jawbreaker, 6);
  assert.equal(R.newRound(seeded(), 0).ammo.jawbreaker, 3);
});

test('the robot aims true: knowing the wind, its shot lands on the galleon', () => {
  for (const wind of [-1.5, 0, 1.5]) {
    const s = R.newRound(seeded(3), 4);
    s.wind = wind;
    R.pickAmmo(s, 'gumball');
    const a = R.aimAt(s, 'gumball', s.ship.x, R.shipY(s) + 30);
    R.setAim(s, a.angle, a.power);
    R.fire(s);
    let hit = false;
    for (let n = 0; n < 600 && s.phase === 'flight'; n++) { R.step(s, 1 / 60, seeded()); if (R.takeEvents(s).some((e) => e.type === 'shipHit')) hit = true; }
    assert.ok(hit, `wind ${wind}`);
  }
});

test('strange seas: the new level knobs do what they say', () => {
  const at = (name) => R.LEVELS.findIndex((L) => L.name === name);
  // Fewer aiming dots, or none.
  const full = R.previewPath(R.newRound(seeded(), 0)).length;
  assert.ok(full > 0);
  assert.deepEqual(R.previewPath(R.newRound(seeded(), at('No Dots'))), []);
  // Moon gravity is weaker; ships come in sizes.
  assert.ok(R.grav(R.newRound(seeded(), at('Moon Cove'))) < R.grav(R.newRound(seeded(), 0)));
  assert.equal(R.shipSize(R.newRound(seeded(), at('Tiny Raft'))), 0.5);
  assert.ok(R.shipSize(R.newRound(seeded(), at('Giant Galleon'))) > 1);
  // One kind of ammo, as much as you like.
  const rock = R.newRound(seeded(), at('Rock Wall'));
  assert.equal(rock.ammo.rock, Infinity);
  assert.equal(rock.pick, 'rock');
  assert.equal(rock.ammo.gumball, 0);
  // Repairs each turn, never past full.
  const fix = R.newRound(seeded(), at('The Patch-Up Crew'));
  let rng = seeded(5), ev = [];
  fix.ship.hp = fix.ship.max - 30;
  R.setAim(fix, 0.3, 0.05);
  R.fire(fix);
  for (let n = 0; n < 60 * 40 && !ev.some((e) => e.type === 'repair'); n++) { R.step(fix, 1 / 60, rng); ev.push(...R.takeEvents(fix)); }
  assert.ok(ev.some((e) => e.type === 'repair'));
  assert.ok(fix.ship.hp <= fix.ship.max);
  // A bumper boat goes back out to sea when hit.
  const bump = R.newRound(seeded(), at('Bumper Boat'));
  bump.ship.x = 1100;
  const x0 = bump.ship.x;
  R.pickAmmo(bump, 'jawbreaker');
  const a = R.aimAt(bump, 'jawbreaker', bump.ship.x - 10, R.shipY(bump) + 30);
  R.setAim(bump, a.angle, a.power);
  R.fire(bump);
  rng = seeded(2); ev = [];
  for (let n = 0; n < 60 * 10 && !ev.some((e) => e.type === 'shipHit'); n++) { R.step(bump, 1 / 60, rng); ev.push(...R.takeEvents(bump)); }
  assert.ok(ev.some((e) => e.type === 'pushed'));
  assert.ok(bump.ship.x > x0);
  // A silent ship never fires back.
  const quiet = R.newRound(seeded(), at('Silent Ship'));
  R.setAim(quiet, 0.3, 0.05);
  R.fire(quiet);
  rng = seeded(3); ev = [];
  for (let n = 0; n < 60 * 20; n++) { R.step(quiet, 1 / 60, rng); ev.push(...R.takeEvents(quiet)); }
  assert.ok(!ev.some((e) => e.type === 'fire' && e.who === 'pirate'));
  // Night, fog and odd sizes draw cleanly.
  const ctx = fakeCtx();
  const scene = createScene();
  for (const name of ['Midnight Fog', 'Tiny Raft', 'The Pirate King']) {
    const s = R.newRound(seeded(), at(name));
    scene.onEvent({ type: 'repair', hp: 6 }, s);
    scene.onEvent({ type: 'pushed', dx: 20 }, s);
    scene.update(1 / 60);
    for (const [W, H] of [[1280, 760], [390, 844]]) scene.draw(ctx, s, W, H, 1000);
  }
  assert.deepEqual(ctx.__bad, []);
});
