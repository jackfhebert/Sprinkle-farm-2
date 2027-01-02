import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_LIST, starsFrom, starsByLevel, levelHref, linkName, linkedGame } from '../js/gamelist.js';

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
    const { LEVELS, NESTS = [], PAGES, CASTLE_AT, PAGE_NAMES = LEVELS.map((L) => L.name) } = await import(`../js/${dir}/round.js`);
    // (Sugar Ants has some without towers too: js/antlab/nest.js and castle.js)
    assert.equal(g.levels, LEVELS.length + NESTS.length + (CASTLE_AT ? PAGES - CASTLE_AT : 0), g.name);
    // Every level has a name under "Pick a level", right to the last one.
    assert.equal(PAGE_NAMES.length, g.levels, g.name);
    if (g.file === 'ants-lab.html') for (const [i, n] of PAGE_NAMES.entries()) assert.ok(n, `${g.name} level ${i + 1} has a name`);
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

test('search text: every game page has a title, description and canonical link from the list', async () => {
  const { seoTitle, seoDescription } = await import('../js/gamelist.js');
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  for (const g of GAME_LIST) {
    const page = read(g.file);
    assert.ok(page.includes(`<title>${esc(seoTitle(g))}</title>`), `${g.name} title`);
    assert.ok(page.includes(`<meta name="description" content="${esc(seoDescription(g))}">`), `${g.name} description`);
    assert.ok(page.includes(`<link rel="canonical" href="https://sprinkle.farm/${g.file}">`), `${g.name} canonical`);
    assert.ok(seoDescription(g).includes('free') && seoDescription(g).includes('no ads'), g.name);
    if (g.like) assert.ok(seoTitle(g).includes(g.like), `${g.name} names its classic`);
  }
});

test('search text: games.html has every card written in, and the sitemap lists every page', async () => {
  const { cardHtml } = await import('../js/gamelist.js');
  const page = read('games.html');
  const block = page.slice(page.indexOf('<!-- cards:start -->'), page.indexOf('<!-- cards:end -->'));
  for (const g of GAME_LIST) assert.ok(block.includes(cardHtml(g)), `${g.name} card is in games.html`);
  const map = read('sitemap.xml');
  for (const f of ['', 'play.html', 'games.html', ...GAME_LIST.map((g) => g.file)]) {
    assert.ok(map.includes(`<loc>https://sprinkle.farm/${f}</loc>`), `sitemap: ${f || 'home'}`);
  }
});

test('stars per level: one entry a level, clamped, and safe on junk', () => {
  assert.deepEqual(starsByLevel(JSON.stringify({ best: [3, 2, null, 9, -1] }), 6), [3, 2, 0, 3, 0, 0]);
  assert.deepEqual(starsByLevel(null, 3), [0, 0, 0]);
  assert.deepEqual(starsByLevel('not json', 2), [0, 0]);
  assert.deepEqual(starsByLevel('{"best":5}', 2), [0, 0]);
});

test('a level link opens that level, with every level open', () => {
  const g = GAME_LIST.find((q) => q.levels);
  assert.equal(levelHref(g, 4), `${g.file}?level=4&play&all`);
  assert.equal(levelHref(g, -2), `${g.file}?level=0&play&all`);
});

test('every game with levels starts at ?level=, plays straight away with ?play, and opens every level with ?all', () => {
  for (const g of GAME_LIST.filter((q) => q.levels)) {
    const dir = read(g.file).match(/src="js\/([a-z]+)\/main\.js"/)[1];
    let src = read(`js/${dir}/main.js`);
    if (src.includes("from '../minilab/shell.js'")) src = read('js/minilab/shell.js');
    for (const bit of ["get('level')", "has('play')", "has('all')"]) assert.ok(src.includes(bit), `${g.name}: ${bit}`);
  }
});

test('games.html offers a level picker for every game with levels', () => {
  const page = read('games.html');
  assert.ok(page.includes('levelPicker(g)') && page.includes('levelHref'));
});

test('the pickers mark the Sugar Ants hordes and the levels inside the anthill, and only those', async () => {
  const { PAGES, CASTLE_AT, NESTS, EMPIRE_AT, SHOW_AT, LEVELS, PAGE_NAMES, pageOf, tagOf } = await import('../js/antlab/round.js');
  for (let i = 0; i < PAGES; i++) assert.equal(tagOf(i)?.kind === 'den', NESTS.includes(i) || i >= CASTLE_AT, `page ${i}`);
  for (const i of [111, 117, 121, ...NESTS.filter((p) => p >= EMPIRE_AT && p < SHOW_AT)]) assert.equal(tagOf(i).text, 'Under the anthill');
  assert.equal(tagOf(133).text, 'Sneak inside'); // (up the beanstalk)
  LEVELS.forEach((L, i) => {
    const horde = tagOf(pageOf(i))?.kind === 'horde';
    assert.equal(horde, Boolean(L.horde || L.endless), L.name);
    if (/\b(Horde|Stampede|Hullabaloo|Uproar)$/.test(L.name)) assert.ok(horde, L.name);
  });
  assert.equal(tagOf(0), null);
  assert.equal(tagOf(PAGE_NAMES.indexOf('Ants Everywhere!')).kind, 'horde');
  assert.match(read('games.html'), /tagOf\?\.\(i\)/);
});

test('the picker names Sugar Ants\' sneaking levels as well, each in its own place', async () => {
  const { PAGE_NAMES, NESTS, LEVELS, pageOf } = await import('../js/antlab/round.js');
  const { MAPS } = await import('../js/antlab/nestmaps.js');
  NESTS.forEach((page, n) => assert.equal(PAGE_NAMES[page], MAPS[n].name));
  LEVELS.forEach((L, i) => assert.equal(PAGE_NAMES[pageOf(i)], L.name));
  assert.match(read('games.html'), /PAGE_NAMES \? PAGE_NAMES\[i\]/);
});

test('every level picker has its own link, and only real ones open anything', () => {
  const picked = GAME_LIST.filter((g) => g.levels), names = picked.map(linkName);
  assert.equal(new Set(names).size, names.length);
  for (const g of picked) { assert.match(linkName(g), /^[a-z-]+$/); assert.equal(linkedGame(`#${linkName(g)}`), g); }
  assert.equal(linkedGame('#ants').name, 'Sugar Ants');
  assert.equal(linkedGame('#ANTS').name, 'Sugar Ants');
  for (const junk of ['', '#', '#nope', '#games']) assert.equal(linkedGame(junk), undefined);
});

// The page's own script, on a make-believe page.
async function openPage(hash) {
  const made = [], seen = {};
  class El {
    constructor(tag) { this.tag = tag; this.kids = []; this.on = {}; this.style = {}; this.attrs = {}; made.push(this); }
    append(...k) { for (const q of k) { this.kids.push(q); q.parentElement = this; } }
    replaceChildren(...k) { this.kids = []; this.append(...k); }
    setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k]; }
    addEventListener(k, f) { (this.on[k] ??= []).push(f); }
    scrollIntoView() { seen.scrolled = this; }
    get open() { return Boolean(this.isOpen); }
    set open(v) { if (this.open === v) return; this.isOpen = v; for (const f of this.on.toggle ?? []) f(); }
  }
  const ids = {}, win = new El('window'), location = { pathname: '/games.html', search: '?x=1', hash };
  const history = { state: null, replaceState(_, __, url) { seen.url = url; location.hash = url.includes('#') ? url.slice(url.indexOf('#')) : ''; } };
  const list = await import('../js/gamelist.js'), js = read('games.html').match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm, '');
  const all = { ...list, APP_VERSION: '0', document: { createElement: (t) => new El(t), getElementById: (i) => (ids[i] ??= new El(i)) }, window: win, location, history, localStorage: { getItem: () => null }, fetch: async () => ({ text: async () => '' }) };
  new Function(...Object.keys(all), js)(...Object.values(all));
  const box = (name) => ids.games.kids.find((li) => li.kids[0].href === name).kids[1];
  return { box, seen, location, go: (h) => { location.hash = h; for (const f of win.on.hashchange) f(); } };
}

test('opening a level picker changes the address, and that address opens it again', async () => {
  const page = await openPage('');
  page.box('ants-lab.html').open = true;
  assert.equal(page.seen.url, '/games.html?x=1#ants');
  page.box('gum-lab.html').open = true;
  assert.equal(page.location.hash, '#gum');
  page.box('ants-lab.html').open = false; // (not the one in the address)
  assert.equal(page.location.hash, '#gum');
  page.box('gum-lab.html').open = false;
  assert.equal(page.seen.url, '/games.html?x=1');
  const again = await openPage('#ants');
  assert.ok(again.box('ants-lab.html').open); assert.ok(!again.box('gum-lab.html').open);
  assert.equal(again.seen.scrolled, again.box('ants-lab.html').parentElement);
  assert.equal(again.location.hash, '#ants');
  again.go('#gum'); assert.ok(again.box('gum-lab.html').open);
  assert.equal((await openPage('#nope')).seen.scrolled, undefined);
});
