import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/game/movefarms.js';
import * as P from '../js/game/players.js';
import * as Save from '../js/game/save.js';
import * as G from '../js/game/rules.js';
import { newFarm, grow } from '../js/farmgrowth.js';

function memory(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

/** A grown farm: bigger land, gold, upgrades, helpers, levels, some collection. */
function bigFarm() {
  G.useLayout('candy');
  const s = G.newGame();
  const farm = newFarm();
  grow(farm, 140);
  s.farm = farm;
  s.tiles = {};
  for (const k of farm.land) { const [x, y] = k.split(',').map(Number); s.tiles[k] = { x, y, type: G.TILE.GRASS }; }
  return {
    ...s, gold: 98765, plowLevel: 13, helperSpeedLevel: 4, harvested: 4321,
    helpers: [G.makeHelper(0, 0), G.makeHelper(1, 1), G.makeHelper(2, 2)],
    collection: { [G.CROP_ORDER[0]]: 12, [G.CROP_ORDER[3]]: 2 },
    gum: { ...s.gum, level: 4 }, cross: { ...s.cross, level: 2 }, cannons: { ...s.cannons, level: 1 },
  };
}

function homeComputer() {
  const st = memory();
  const a = P.addPlayer(st, 'Étienne', P.CANDY_CHOICES[2], 1000);
  Save.save(bigFarm(), 2000, st, P.saveKeyFor(a.id));
  const b = P.addPlayer(st, 'Jack', P.CANDY_CHOICES[5], 1001);
  Save.save({ ...G.newGame(), gold: 50 }, 2000, st, P.saveKeyFor(b.id));
  P.addPlayer(st, 'Not started', P.CANDY_CHOICES[1], 1002);
  return st;
}

test('one short code carries every farm across', () => {
  const code = M.exportCode(homeComputer());
  assert.ok(code.startsWith(M.PREFIX));
  assert.ok(code.length < 400, `short enough to copy: ${code.length}`);
  assert.match(code, /^[A-Za-z0-9_-]+$/, 'safe in a link or a chat message');

  const there = memory();
  const names = M.importCode(there, code, 5000);
  assert.deepEqual(names, ['Étienne', 'Jack', 'Not started']);
  const players = P.listPlayers(there);
  assert.deepEqual(players.map((p) => [p.name, p.candy]), [['Étienne', P.CANDY_CHOICES[2]], ['Jack', P.CANDY_CHOICES[5]], ['Not started', P.CANDY_CHOICES[1]]]);

  const e = Save.load(there, P.saveKeyFor(players[0].id));
  const was = bigFarm();
  assert.equal(e.farm.land.size, was.farm.land.size, 'same size farm');
  assert.equal(e.gold, 98765);
  assert.equal(e.plowLevel, 13);
  assert.equal(e.helperSpeedLevel, 4);
  assert.equal(e.helpers.length, 3);
  assert.equal(e.harvested, 4321);
  assert.deepEqual(e.collection, was.collection);
  assert.deepEqual([e.gum.level, e.cross.level, e.cannons.level, e.dash.level], [4, 2, 1, 0]);
  assert.equal(Save.load(there, P.saveKeyFor(players[1].id)).gold, 50);
  assert.equal(Save.load(there, P.saveKeyFor(players[2].id)), null, 'a farmer who never started still has a fresh farm to start');
});

test('pasting with spaces, line breaks or extra words around it still works', () => {
  const code = M.exportCode(homeComputer());
  const messy = `Here you go:\n ${code.slice(0, 30)}\n${code.slice(30)}  \n`;
  assert.equal(M.readCode(messy).length, 3);
});

test('a farmer with the same name gets the farm from the code (asked first); others are added', () => {
  const code = M.exportCode(homeComputer());
  const there = memory();
  const jack = P.addPlayer(there, 'jack', P.CANDY_CHOICES[0], 10);
  P.addPlayer(there, 'Someone else', P.CANDY_CHOICES[0], 11);
  assert.deepEqual(M.clashes(there, code), ['Jack']);
  M.importCode(there, code, 20);
  const list = P.listPlayers(there);
  assert.equal(list.length, 4, 'jack replaced, two added, the other kept');
  assert.equal(Save.load(there, P.saveKeyFor(jack.id)).gold, 50);
  // Importing twice doesn't double everyone up.
  M.importCode(there, code, 30);
  assert.equal(P.listPlayers(there).length, 4);
});

test('nonsense is turned away, and nothing changes', () => {
  const st = memory();
  for (const bad of ['', 'hello', `${M.PREFIX}!!!`, `${M.PREFIX}e30`, M.PREFIX]) {
    assert.equal(M.readCode(bad), null, bad);
    assert.equal(M.importCode(st, bad), null, bad);
  }
  assert.deepEqual(P.listPlayers(st), []);
});

test('silly numbers in a code are kept within bounds', () => {
  const rows = [['Kid', 99, -5, -100, 0, 1e9, 1e6, 'x', 1, [999, -3], [-1, 5]]];
  const code = M.PREFIX + Buffer.from(JSON.stringify(rows)).toString('base64url');
  const [f] = M.readCode(code);
  assert.equal(f.candy, P.CANDY_CHOICES.at(-1));
  assert.ok(f.farm.land >= 1 && f.farm.gold === 0 && f.farm.plow === 1 && f.farm.speed <= 1000 && f.farm.helpers <= 200);
  assert.equal(f.farm.levels.cannons, G.CANNONS_LEVELS - 1);
  assert.equal(f.farm.levels.invaders, 0);
  assert.deepEqual(Object.values(f.farm.collection), [5]);
  const s = M.buildFarm(f.farm, f.name);
  assert.ok(s.farm.land.size >= 1);
});
