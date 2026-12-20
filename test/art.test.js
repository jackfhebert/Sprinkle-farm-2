// Smoke tests for the art code: run every drawing at many growth values and
// times against a fake 2D context, and fail on exceptions or non-finite
// coordinates (the usual symptom of a maths slip in draw code).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CROPS, PLANTS, BRAMBLE, drawCrop } from '../js/art/crops.js';
import { drawFarmer, drawBurglar, drawFox, drawHelper } from '../js/art/characters.js';
import { makeView, drawTile, drawHover } from '../js/art/tiles.js';
import { mix, shade, hash } from '../js/art/kit.js';

function fakeCtx() {
  const bad = [];
  const check = (name, args) => {
    args.forEach((a, i) => {
      if (typeof a === 'number' && !Number.isFinite(a)) bad.push(`${name} arg ${i} = ${a}`);
    });
    // Browsers throw on negative radii; catch that here too.
    if (name === 'arc' && args[2] < 0) bad.push(`arc radius ${args[2]}`);
    if (name === 'ellipse' && (args[2] < 0 || args[3] < 0)) bad.push(`ellipse radii ${args[2]},${args[3]}`);
    if (name === 'roundRect') [].concat(args[4] ?? 0).forEach((r) => r < 0 && bad.push(`roundRect radius ${r}`));
  };
  const gradient = () => ({ addColorStop(o, c) { check('addColorStop', [o]); if (!/^(#[0-9a-f]{6}|rgba?\()/i.test(c)) bad.push(`bad colour ${c}`); } });
  const ctx = new Proxy({}, {
    get(target, prop) {
      if (prop === '__bad') return bad;
      if (prop in target) return target[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient')
        return (...a) => { check(prop, a); return gradient(); };
      return (...a) => check(String(prop), a);
    },
    set(target, prop, v) { target[prop] = v; return true; },
  });
  return ctx;
}

test('colour helpers produce valid hex', () => {
  assert.match(mix('#000000', '#ffffff', 0.5), /^#[0-9a-f]{6}$/);
  assert.equal(mix('#102030', '#405060', 0), '#102030');
  assert.match(shade('#ff9fd2', 0.4), /^#[0-9a-f]{6}$/);
  assert.match(shade('#ff9fd2', -0.4), /^#[0-9a-f]{6}$/);
  const h = hash(3, 4);
  assert.ok(h >= 0 && h < 1);
  assert.equal(hash(3, 4), h, 'hash is deterministic');
});

test('crop table matches v1: the first 26 crops, values and prime unlock levels', () => {
  assert.equal(CROPS.length, 36);
  assert.equal(CROPS[0].id, 'SPRINKLE_TREE');
  assert.equal(CROPS[25].id, 'GANACHE_GROVE');
  assert.equal(CROPS[25].value, 1e11);
  assert.deepEqual(CROPS.slice(0, 6).map((c) => c.unlockPlow), [1, 2, 3, 5, 7, 11]);
  assert.equal(CROPS[25].unlockPlow, 97);
  for (let i = 1; i < CROPS.length; i++) assert.ok(CROPS[i].value > CROPS[i - 1].value, 'values increase');
  assert.equal(new Set(CROPS.map((c) => c.id)).size, 36, 'ids unique');
});

test('ten newer crops after Ganache Grove: Plow 101 to 149, up to 1Q gold', () => {
  const late = CROPS.slice(26);
  assert.equal(late.length, 10);
  assert.deepEqual(late.map((c) => c.unlockPlow), [101, 103, 107, 109, 113, 127, 131, 137, 139, 149]);
  assert.equal(late.at(-1).id, 'RAINBOW_CAKE_TOWER');
  assert.equal(late.at(-1).value, 1e15);
});

test('bramble is a wild plant worth little, not part of the crop ladder', () => {
  assert.equal(BRAMBLE.wild, true);
  assert.ok(BRAMBLE.value < CROPS[0].value);
  assert.ok(!CROPS.includes(BRAMBLE));
  assert.ok(PLANTS.includes(BRAMBLE));
});

test('every crop draws cleanly at every growth value', () => {
  for (const crop of PLANTS) {
    for (let i = 0; i <= 40; i++) {
      const p = i / 40;
      for (const t of [0, 1.3, 7.7, 123.4]) {
        const ctx = fakeCtx();
        drawCrop(ctx, crop, 100, 100, 1, p, t, { phase: i, readyAge: p >= 1 ? t % 2 : null });
        drawCrop(ctx, crop, 100, 100, 0.25, p, t, {});
        drawCrop(ctx, crop, 100, 100, 1, p, t, { links: [[1, 0], [0, -1], [-1, 0], [0, 1]] });
        assert.deepEqual(ctx.__bad, [], `${crop.id} p=${p} t=${t}`);
      }
    }
  }
});

test('characters draw cleanly', () => {
  for (const t of [0, 0.5, 3.3, 99.9]) {
    const ctx = fakeCtx();
    drawFarmer(ctx, 50, 50, 1, t, { hop: 0.5, dir: -1, action: 0.4 });
    drawHelper(ctx, 50, 50, 1, t, { dir: 1 });
    drawFox(ctx, 50, 50, 1, t, {});
    drawFox(ctx, 50, 50, 1, t, { baby: true, dir: -1 });
    drawBurglar(ctx, 50, 50, 1, t, { dir: -1 });
    assert.deepEqual(ctx.__bad, [], `t=${t}`);
  }
});

test('tiles draw for every type and edge case, and picking inverts centre', () => {
  const v = makeView(64, 10, 20);
  for (const type of ['grass', 'plowed', 'planted', 'bramble']) {
    for (const hasAll of [true, false]) {
      const ctx = fakeCtx();
      drawTile(ctx, v, { x: 2, y: 3, type }, () => hasAll);
      drawHover(ctx, v, 2, 3);
      assert.deepEqual(ctx.__bad, [], `${type} ${hasAll}`);
    }
  }
  for (const [x, y] of [[0, 0], [3, 5], [8, 2]]) {
    const c = v.center(x, y);
    assert.deepEqual(v.pick(c.x, c.y), { x, y });
  }
});

test('Big Table props and music notes draw cleanly, tapped or not', async () => {
  const { PROPS, drawProp, drawNote } = await import('../js/art/bigtable.js');
  assert.equal(PROPS.length, 7);
  for (const prop of PROPS) {
    for (const t of [0, 0.5, 3.3, 99.9]) {
      for (const wobble of [0, 0.4, 1]) {
        const ctx = fakeCtx();
        drawProp(ctx, 50, 50, 1, t, prop, { wobble, text: prop === 'rename' ? 'Biscuit' : undefined });
        drawProp(ctx, 50, 50, 0.2, t, prop, {});
        assert.deepEqual(ctx.__bad, [], `${prop} t=${t}`);
      }
    }
  }
  const ctx = fakeCtx();
  for (const t of [0, 0.4, 1.7, 50]) drawNote(ctx, 10, 10, 1, t);
  drawProp(ctx, 0, 0, 1, 0, 'nope');
  assert.deepEqual(ctx.__bad, []);
});

test('the sea and its visitors (ship, whale, octopus) draw cleanly, either way round', async () => {
  const { drawSea, drawVisitor, drawFoam, VISITOR_KINDS, VISITOR_NAMES } = await import('../js/art/sea.js');
  const S = await import('../js/game/seavisitors.js');
  assert.deepEqual([...VISITOR_KINDS], [...S.VISITOR_KINDS], 'the art and the schedule know the same visitors');
  for (const t of [0, 0.7, 1.9, 3.3, 99.9]) {
    const ctx = fakeCtx();
    drawSea(ctx, 800, 500, t, -123, 45, 48);
    drawSea(ctx, 800, 500, t, 0, 0, 6);
    for (const kind of VISITOR_KINDS) {
      assert.ok(VISITOR_NAMES[kind]);
      for (const dir of [1, -1]) drawVisitor(ctx, kind, 300, 200, 1.2, t, dir);
      drawVisitor(ctx, kind, 300, 200, 0.2, t, 1);
    }
    drawVisitor(ctx, 'submarine', 0, 0, 1, t);
    assert.deepEqual(ctx.__bad, [], `t=${t}`);
  }
  const ctx = fakeCtx();
  const { makeView } = await import('../js/art/tiles.js');
  const v = makeView(48, 0, 0);
  drawFoam(ctx, v, v.rect(2, 3));
  assert.deepEqual(ctx.__bad, []);
});

test('moflins draw cleanly in every colour, sitting or mid-hop, with their glow', async () => {
  const { drawMoflin, drawMoflinGlow, MOFLIN_FUR } = await import('../js/art/moflin.js');
  const { MOFLIN_COLORS } = await import('../js/game/moflins.js');
  assert.deepEqual(Object.keys(MOFLIN_FUR), [...MOFLIN_COLORS], 'the art knows every colour');
  for (const t of [0, 0.4, 1.7, 2.9, 77.3]) {
    const ctx = fakeCtx();
    for (const color of [...MOFLIN_COLORS, 'nope']) {
      drawMoflinGlow(ctx, 100, 100, 60, 30, color, t);
      for (const hop of [0, 0.5, 1]) for (const dir of [1, -1]) drawMoflin(ctx, 100, 100, 1.3, t, { color, hop, dir, phase: 2 });
      drawMoflin(ctx, 100, 100, 0.2, t, { color });
    }
    drawMoflin(ctx, 0, 0, 1, t);
    assert.deepEqual(ctx.__bad, [], `t=${t}`);
  }
});

test('the newer crops draw cleanly at every stage, candy and coffee', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { setCropSkin, CROP_BY_ID } = await import('../js/art/crops.js');
  for (const skin of ['candy', 'coffee']) {
    setCropSkin(skin);
    for (const c of CROPS.slice(26)) {
      const crop = CROP_BY_ID[c.id];
      if (skin === 'coffee') assert.equal(crop.coffee, true, `${c.id} has a coffee twin`);
      for (const p of [0, 0.05, 0.2, 0.4, 0.6, 0.8, 1]) {
        const ctx = fakeCtx();
        drawCrop(ctx, crop, 0, 0, 1, p, 1.2, { readyAge: 0.3 });
        assert.deepEqual(ctx.__bad, [], `${skin} ${c.id} at ${p}`);
      }
    }
  }
  setCropSkin('candy');
});
