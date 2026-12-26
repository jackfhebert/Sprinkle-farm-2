import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSound } from '../js/game/sound.js';
import { fakeCtx } from './fake-ctx.js';

const root = new URL('../js/', import.meta.url).pathname;
const files = fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js') && f !== 'game/sound.js').map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]);
const names = new Set(createSound().names);

test('every sound a game asks for exists', () => {
  for (const [f, src] of files) {
    for (const [, name] of src.matchAll(/\bsound\??\.play\('([^']+)'\)/g)) assert.ok(names.has(name), `${f}: ${name}`);
    for (const [, map] of src.matchAll(/(?:\bsounds: |const SOUNDS? = )\{([^}]*)\}/g)) for (const [, name] of map.matchAll(/: '([^']+)'/g)) assert.ok(names.has(name), `${f}: ${name}`);
    assert.ok(!/\bsound\[/.test(src), `${f}: play sounds with sound.play(name)`);
  }
});

test('Into the Anthill keeps going when you light a lantern, and plays its sound', async () => {
  const el = () => new Proxy({ classList: { add() {}, remove() {}, toggle() {} }, dataset: {}, hidden: false, textContent: '' }, { get: (o, k) => o[k] });
  const old = { window: globalThis.window, document: globalThis.document, matchMedia: globalThis.matchMedia };
  Object.assign(globalThis, { window: { addEventListener() {} }, document: { querySelectorAll: () => [], body: el() }, matchMedia: () => ({ matches: false }) });
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const els = {}, real = createSound(), played = [];
    const sound = Object.create(real, { play: { value: (n) => { assert.ok(names.has(n), n); played.push(n); } } });
    const page = createNestPage({ $: (id) => (els[id] ??= el()), status() {}, sound, onWin() {}, save() {} });
    page.start(null, 112);
    Object.assign(page.state.me, { x: 30, y: 12 });
    page.key({ key: 'ArrowRight', code: 'ArrowRight' }, true);
    for (let i = 0; i < 30; i++) page.frame(fakeCtx(), 1200, 800, i * 16, 1 / 60, false);
    assert.equal(page.state.lantern, 1);
    assert.ok(played.includes('ready'));
    assert.ok(page.state.me.x > 31, 'still going');
  } finally { Object.assign(globalThis, old); }
});
