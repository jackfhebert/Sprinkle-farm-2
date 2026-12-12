import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/game/players.js';
import * as Save from '../js/game/save.js';
import * as G from '../js/game/rules.js';

function memory(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

test('no players yet: an empty list (the picker asks for a name)', () => {
  assert.deepEqual(P.listPlayers(memory()), []);
});

test('a farm from before players becomes "My farm" without moving a byte', () => {
  const g = { ...G.newGame(), gold: 1234 };
  const st = memory();
  Save.save(g, 1000, st);
  const before = st.getItem(Save.SAVE_KEY);
  const [p] = P.listPlayers(st, 5000);
  assert.equal(p.name, P.DEFAULT_NAME);
  assert.equal(P.saveKeyFor(p.id), Save.SAVE_KEY, 'same save slot as before');
  assert.equal(st.getItem(Save.SAVE_KEY), before, 'untouched');
  assert.equal(Save.load(st, P.saveKeyFor(p.id)).gold, 1234);
  assert.deepEqual(P.listPlayers(st), [p], 'adopted once, then stable');
  // Renamed and joined by a sibling, it still reads and writes the same save.
  P.updatePlayer(st, p.id, { name: 'Kid one' });
  const b = P.addPlayer(st, 'Kid two', null, 6000);
  assert.notEqual(P.saveKeyFor(b.id), Save.SAVE_KEY);
  Save.save({ ...g, gold: 2000 }, 7000, st, P.saveKeyFor(p.id));
  assert.equal(Save.load(st).gold, 2000, 'an old open tab would see the same farm');
  assert.equal(Save.load(st, P.saveKeyFor(b.id)), null, "the sibling's farm is separate");
});

test('if the player list itself is ever lost, the first farm is found again', () => {
  const st = memory();
  Save.save({ ...G.newGame(), gold: 77 }, 1, st);
  P.listPlayers(st);
  st.removeItem(P.PLAYERS_KEY);
  const [p] = P.listPlayers(st);
  assert.equal(Save.load(st, P.saveKeyFor(p.id)).gold, 77);
});

test('each farmer has their own farm; starting one over leaves the others', () => {
  const st = memory();
  const a = P.addPlayer(st, '  Ava  ', 'DONUT_BUSH', 1);
  const b = P.addPlayer(st, 'Ben', 'GUMDROP_FLOWER', 2);
  assert.notEqual(a.id, b.id);
  assert.deepEqual(P.listPlayers(st).map((p) => [p.name, p.candy]), [['Ava', 'DONUT_BUSH'], ['Ben', 'GUMDROP_FLOWER']]);
  Save.save({ ...G.newGame(), gold: 10 }, 1, st, P.saveKeyFor(a.id));
  Save.save({ ...G.newGame(), gold: 99 }, 1, st, P.saveKeyFor(b.id));
  Save.clear(st, P.saveKeyFor(a.id));
  assert.equal(Save.load(st, P.saveKeyFor(a.id)), null);
  assert.equal(Save.load(st, P.saveKeyFor(b.id)).gold, 99);
});

test('names are tidied; blank names and unknown candies get sensible defaults', () => {
  const st = memory();
  const a = P.addPlayer(st, '', 'NOPE', 1);
  assert.equal(a.name, 'Farmer 1');
  assert.ok(P.CANDY_CHOICES.includes(a.candy));
  const b = P.addPlayer(st, 'A really very long name indeed', undefined, 2);
  assert.equal(b.name.length, P.NAME_MAX);
  assert.equal(P.cleanName(' Mia \n  Rose '), 'Mia Rose');
});

test('rename or re-pick a candy; a blank rename keeps the old name', () => {
  const st = memory();
  const a = P.addPlayer(st, 'Ava', 'DONUT_BUSH', 1);
  assert.equal(P.updatePlayer(st, a.id, { name: 'Ava B', candy: 'CAKE_VINE' }).name, 'Ava B');
  assert.equal(P.updatePlayer(st, a.id, { name: '   ' }).name, 'Ava B');
  assert.equal(P.listPlayers(st)[0].candy, 'CAKE_VINE');
});

test('removing a farmer removes their farm too', () => {
  const st = memory();
  const a = P.addPlayer(st, 'Ava', null, 1);
  const b = P.addPlayer(st, 'Ben', null, 2);
  Save.save(G.newGame(), 1, st, P.saveKeyFor(a.id));
  P.removePlayer(st, a.id);
  assert.deepEqual(P.listPlayers(st).map((p) => p.id), [b.id]);
  assert.equal(st.getItem(P.saveKeyFor(a.id)), null);
});

test('broken player lists and blocked storage never crash', () => {
  assert.deepEqual(P.listPlayers(memory({ [P.PLAYERS_KEY]: 'not json' })), []);
  assert.deepEqual(P.listPlayers(memory({ [P.PLAYERS_KEY]: '[{"id":1},null,{"id":"x","name":"Zoe","candy":"??"}]' })).map((p) => [p.id, p.name, p.candy]), [['x', 'Zoe', P.CANDY_CHOICES[0]]]);
  const blocked = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } };
  assert.deepEqual(P.listPlayers(blocked), []);
  assert.equal(P.addPlayer(blocked, 'Ava', null, 1).name, 'Ava');
  assert.deepEqual(P.listPlayers(undefined), [], "no storage at all");
});

test('the "Who\'s farming?" screen adds columns as farmers are added, but never more than fit', () => {
  const wide = 2560;
  assert.equal(P.pickerColumns(1, wide), 1, 'just "Add a farmer"');
  assert.equal(P.pickerColumns(3, wide), 3);
  let last = 0;
  for (let n = 1; n <= 60; n++) {
    const cols = P.pickerColumns(n, wide);
    assert.ok(cols >= last, `never fewer columns for more farmers (${n})`);
    assert.ok(Math.ceil(n / cols) <= cols + 1, `${n} cards: about as wide as it is tall (${cols} columns)`);
    last = cols;
  }
  assert.ok(P.pickerColumns(30, wide) >= 6, 'no cap at three');
  // A phone: only as many as fit, always at least one.
  for (const w of [320, 390, 768, 1280]) {
    const cols = P.pickerColumns(40, w);
    assert.ok(cols >= 1);
    assert.ok(cols * P.CARD_MIN + (cols - 1) * P.CARD_GAP + 96 <= Math.max(w, P.CARD_MIN + 96), `${w}px: ${cols} columns fit`);
  }
  assert.equal(P.pickerColumns(40, 100), 1);
  assert.equal(P.pickerColumns(NaN, 1280), 1);
});
