// Camera maths and the v2 flat renderer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Cam from '../js/game/camera.js';
import * as G from '../js/game/rules.js';
import { drawWorld, burstConfetti } from '../js/game/render.js';
import { ISLANDS, DEPTH } from '../js/farmgrowth.js';
import { fakeCtx } from './fake-ctx.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('toScreen and toWorld invert each other; ground is foreshortened', () => {
  const cam = { cx: 3.5, cy: -2, b: 30 };
  const p = Cam.toScreen(cam, 800, 600, 10, 7);
  const q = Cam.toWorld(cam, 800, 600, p.sx, p.sy);
  near(q.x, 10); near(q.y, 7);
  const a = Cam.toScreen(cam, 800, 600, 0, 0), b = Cam.toScreen(cam, 800, 600, 1, 1);
  near(b.sx - a.sx, 30);
  near(b.sy - a.sy, 30 * DEPTH);
  assert.deepEqual(Cam.cellAt(cam, 800, 600, p.sx + 1, p.sy + 1), { x: 10, y: 7 });
});

test('zoomAt keeps the point under the cursor still and respects limits', () => {
  const cam = { cx: 0, cy: 0, b: 20 };
  const before = Cam.toWorld(cam, 800, 600, 600, 150);
  const z = Cam.zoomAt(cam, 800, 600, 600, 150, 1.5);
  near(z.b, 30);
  const after = Cam.toWorld(z, 800, 600, 600, 150);
  near(after.x, before.x); near(after.y, before.y);
  assert.equal(Cam.zoomAt(cam, 800, 600, 0, 0, 100).b, Cam.MAX_TILE);
  assert.equal(Cam.zoomAt(cam, 800, 600, 0, 0, 0.001).b, Cam.MIN_TILE);
});

test('pan moves the world with the drag', () => {
  const cam = { cx: 0, cy: 0, b: 20 };
  const p = Cam.pan(cam, 40, 20);
  const s = Cam.toScreen(p, 800, 600, 0, 0);
  near(s.sx, 400 + 40); near(s.sy, 300 + 20);
});

test('framing an island fits it on screen at a playable size', () => {
  for (const isl of ISLANDS) {
    const box = Cam.boxOf(isl.tiles);
    const cam = Cam.frame(box, 1280, 720);
    assert.ok(cam.b >= Cam.MIN_PLAY_TILE, `${isl.shape.id} tile ${cam.b}`);
    const tl = Cam.toScreen(cam, 1280, 720, box.minX, box.minY);
    const br = Cam.toScreen(cam, 1280, 720, box.maxX + 1, box.maxY + 1);
    if (cam.b > Cam.MIN_PLAY_TILE) {
      assert.ok(tl.sx >= 0 && tl.sy >= 0 && br.sx <= 1280 && br.sy <= 720, `${isl.shape.id} fits`);
    }
  }
});

test('glide converges on its target', () => {
  let cam = { cx: 0, cy: 0, b: 10 };
  const target = { cx: 50, cy: -20, b: 40 };
  for (let i = 0; i < 300; i++) cam = Cam.glide(cam, target, 1 / 60);
  assert.ok(Cam.near(cam, target));
});

test('the whole farm draws cleanly, zoomed in and out, with every crop and character', () => {
  let s = { ...G.newGame(), gold: 1e300, plowLevel: 97 };
  while (!G.farmComplete(s)) s = G.buyLand(s);
  const now = 10_000_000;
  const tiles = { ...s.tiles };
  Object.values(tiles).forEach((t, i) => {
    const kind = i % 4;
    if (kind === 1) tiles[G.key(t.x, t.y)] = { ...t, type: G.TILE.PLOWED };
    if (kind >= 2) tiles[G.key(t.x, t.y)] = { ...t, type: G.TILE.PLANTED, cropType: G.CROP_ORDER[i % 26], plantedAt: now - (kind === 3 ? 1e9 : 7000) };
  });
  s = { ...s, tiles, helpers: [{ ...G.makeHelper(0, 0), workTimer: 3 }, G.makeHelper(1.5, 0.5)],
    foxes: [{ id: 'f', x: -3, y: 0 }, { id: 'g', x: 0.5, y: 0.2, isBaby: true }], burglars: [{ id: 'b', x: 2, y: 1 }] };
  const ui = { hover: { x: 0, y: 0 }, blast: { x: 10, y: 10, time: now - 100 }, pops: new Map([['0,0', now - 200], ['1,0', now - 9999]]), confetti: [] };
  burstConfetti(ui.confetti, 1024, 768, now - 500, 20);
  for (const b of [4, 9, 14, 48, 72]) {
    const ctx = fakeCtx();
    drawWorld(ctx, s, { cx: 0, cy: 0, b }, 1024, 768, now, ui);
    assert.deepEqual(ctx.__bad, [], `tile ${b}px`);
  }
  assert.equal(ui.pops.has('1,0'), false, 'finished pop animations are cleared');
});

test('a brand-new farm draws the dotted outline of the next island', () => {
  const calls = [];
  const ctx = new Proxy(fakeCtx(), { get(t, p) { const v = t[p]; return typeof v === 'function' ? (...a) => { calls.push(p); return v(...a); } : v; } });
  drawWorld(ctx, G.newGame(), { cx: -3, cy: 4, b: 20 }, 800, 600, 0, { pops: new Map(), confetti: [] });
  assert.ok(calls.filter((c) => c === 'arc').length >= 30, 'heart outline dots drawn');
});
