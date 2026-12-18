import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_LIST, starsFrom } from '../js/gamelist.js';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');

test('the picker lists every game page, each once, and every page it lists exists', () => {
  const files = GAME_LIST.map((g) => g.file);
  assert.equal(new Set(files).size, files.length);
  for (const f of files) assert.ok(fs.existsSync(new URL(f, root)), f);
  const pages = fs.readdirSync(root).filter((f) => /-lab\.html$/.test(f) && f !== 'art-lab.html');
  for (const p of pages) assert.ok(files.includes(p), `${p} is missing from the picker`);
  assert.ok(files.includes('lights-on.html'));
});

test('level counts and save keys match the games', async () => {
  for (const g of GAME_LIST.filter((q) => q.levels)) {
    const page = read(g.file);
    const dir = page.match(/src="js\/([a-z]+)\/main\.js"/)[1];
    const { LEVELS } = await import(`../js/${dir}/round.js`);
    assert.equal(g.levels, LEVELS.length, g.name);
    assert.ok(read(`js/${dir}/main.js`).includes(`'${g.save}'`), `${g.name} saves under ${g.save}`);
  }
});

test('the homepage links to the picker', () => {
  assert.ok(read('index.html').includes('href="games.html"'));
});

test('stars from saved progress: summed, clamped, and safe on junk', () => {
  assert.equal(starsFrom(JSON.stringify({ best: [3, 2, 0, 1] }), 15), 6);
  assert.equal(starsFrom(JSON.stringify({ best: [9, -1, 'x', 2.7] }), 15), 5);
  assert.equal(starsFrom(JSON.stringify({ best: [3, 3, 3] }), 2), 6);
  assert.equal(starsFrom(null, 15), 0);
  assert.equal(starsFrom('not json', 15), 0);
  assert.equal(starsFrom('{"best":5}', 15), 0);
});
