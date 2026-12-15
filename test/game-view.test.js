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
  // Big Table props on a few tiles, statue-style.
  G.PROP_IDS.forEach((prop, i) => { const t = Object.values(tiles)[i * 7]; tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.GRASS, statue: true, prop, text: 'Pip' }; });
  s = { ...s, tiles, helpers: [{ ...G.makeHelper(0, 0), workTimer: 3, sing: true }, G.makeHelper(1.5, 0.5)],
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

test('2.5D world: brambles, smothered and golden crops, every effect, ground cache', async () => {
  const { spawnEffects, viewFor } = await import('../js/game/render.js');
  const now = 50_000_000;
  let s = { ...G.newGame(), gold: 1e300, plowLevel: 40 };
  for (let i = 0; i < 20; i++) s = G.buyLand(s);
  const tiles = { ...s.tiles };
  const ks = Object.keys(tiles);
  ks.forEach((k, i) => {
    const t = tiles[k];
    if (i % 5 === 0) tiles[k] = { x: t.x, y: t.y, type: G.TILE.BRAMBLE, plantedAt: now - i * 900, under: i % 10 === 0 ? { cropType: 'DONUT_BUSH', grown: 9000, golden: false } : null };
    else if (i % 5 === 1) tiles[k] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: G.CROP_ORDER[i % 26], plantedAt: now - 30000, golden: true };
    else if (i % 5 === 2) tiles[k] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: G.CROP_ORDER[i % 26], plantedAt: now - (i * 700) % 25000 };
    else if (i % 5 === 3) tiles[k] = { x: t.x, y: t.y, type: G.TILE.PLOWED };
  });
  s = { ...s, tiles,
    helpers: [{ ...G.makeHelper(0, 0), dir: -1 }],
    foxes: [{ id: 'f', x: 0.4, y: 0.2, dir: 1 }, { id: 'g', x: -2, y: 1, isBaby: true, isLeaving: true }],
    burglars: [{ id: 'b', x: 1.6, y: -0.5, dir: -1 }] };
  const ui = { hover: { x: 0, y: 0 }, farmer: { x: 0, y: 0, fromX: 1, fromY: 0, moveAt: now - 90, actAt: now - 100, dir: -1 },
    pops: new Map([[ks[3], now - 100]]), effects: [], confetti: [], tumbles: [], shakeUntil: now + 100, reduced: false, ground: null };
  const events = [
    { type: 'plow', x: 0, y: 0 }, { type: 'plant', x: 1, y: 0, golden: true },
    { type: 'harvest', x: 0, y: 1, gold: 1234, goldText: '1.2K', golden: true }, { type: 'harvest', x: 0, y: 1, gold: 5 },
    { type: 'rip', x: 1, y: 1, gold: 20 }, { type: 'sprout', x: -1, y: -1 },
    { type: 'blast', kind: 'fox', baby: true, x: 0, y: 0, gold: 20, by: 'helper', hx: 1, hy: 1 },
    { type: 'blast', kind: 'burglar', x: 1, y: 0, gold: 100, by: 'player' }, { type: 'buy', what: 'land' },
    { type: 'harvest', x: 1, y: 1, gold: 40, moflin: 'pink' },
  ];
  for (const e of events) spawnEffects(ui, e, now - 50);
  assert.ok(ui.effects.length > 50);
  assert.equal(ui.tumbles.length, 2);
  for (const b of [10, 20, 48, 90]) {
    const ctx = fakeCtx();
    drawWorld(ctx, s, { cx: 0, cy: 0, b }, 1280, 720, now, ui);
    assert.deepEqual(ctx.__bad, [], `tile ${b}px`);
    // A whole herd of pet dinos parading behind the farmer.
    for (const pets of [1, 3, 4, 25, 120]) drawWorld(ctx, { ...s, pets }, { cx: 0, cy: 0, b }, 1280, 720, now, ui);
    assert.deepEqual(ctx.__bad, [], `tile ${b}px with pets`);
    // Moflins, sitting and mid-shuffle.
    const moflins = G.MOFLIN_COLORS.map((color, i) => ({ color, x: i % 2, y: 0, px: 0, py: 1, movedAt: now - i * 200, next: 0 }));
    drawWorld(ctx, { ...s, moflins }, { cx: 0, cy: 0, b }, 1280, 720, now, ui);
    assert.deepEqual(ctx.__bad, [], `tile ${b}px with moflins`);
  }
  // Ground cache: drawn once, reused until tiles or camera change.
  const gctx = fakeCtx();
  const ground = { canvas: { width: 0, height: 0 }, ctx: gctx, dpr: 2 };
  const ui2 = { ...ui, pops: new Map(), ground };
  const calls = [];
  const main = new Proxy(fakeCtx(), { get(t, p) { const v = t[p]; return typeof v === 'function' ? (...a) => { calls.push(p); return v(...a); } : v; } });
  drawWorld(main, s, { cx: 0, cy: 0, b: 40 }, 800, 600, now, ui2);
  const sig = ground.sig;
  assert.equal(ground.canvas.width, 1600);
  drawWorld(main, s, { cx: 0, cy: 0, b: 40 }, 800, 600, now + 16, ui2);
  assert.equal(ground.sig, sig, 'reused');
  assert.ok(calls.includes('drawImage'));
  drawWorld(main, s, { cx: 1, cy: 0, b: 40 }, 800, 600, now + 32, ui2);
  assert.notEqual(ground.sig, sig, 'redrawn when the camera moves');
  assert.deepEqual(gctx.__bad, []);
  // The art view and the camera agree on where tiles are.
  const cam = { cx: 3.2, cy: -1.5, b: 37 };
  const v = viewFor(cam, 800, 600);
  const r = v.rect(5, 7);
  const sc = Cam.toScreen(cam, 800, 600, 5, 7);
  near(r.x, sc.sx); near(r.y, sc.sy);
});

test('sound: safe no-ops without Web Audio; every event maps to a known sound', async () => {
  const { createSound, soundFor } = await import('../js/game/sound.js');
  const snd = createSound();
  snd.unlock();
  assert.equal(snd.play('harvest'), false, 'no audio context: nothing plays, nothing throws');
  snd.setEnabled(false);
  assert.equal(snd.enabled, false);
  const evs = [{ type: 'plow' }, { type: 'plant' }, { type: 'harvest' }, { type: 'harvest', golden: true }, { type: 'rip' },
    { type: 'blast' }, { type: 'buy' }, { type: 'unlock' }, { type: 'island' }, { type: 'arrive', kind: 'fox' }, { type: 'arrive', kind: 'burglar' }];
  for (const e of evs) assert.ok(snd.names.includes(soundFor(e)), JSON.stringify(e));
  assert.equal(soundFor({ type: 'land' }), null);
});

test('sound plays through a Web Audio context once unlocked', async () => {
  const { createSound } = await import('../js/game/sound.js');
  const node = () => ({ connect: (n) => n ?? node(), gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
    frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: { value: 0 }, start() {}, stop() {}, set onended(f) { f(); } }); // notes end at once
  let made = 0;
  globalThis.AudioContext = class {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); }
    createGain() { made++; return node(); }
    createOscillator() { made++; return node(); }
    createBiquadFilter() { made++; return node(); }
    createBufferSource() { made++; return node(); }
    createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) }; }
    resume() {}
  };
  try {
    const snd = createSound();
    snd.unlock();
    for (const n of snd.names) assert.equal(snd.play(n), true, n);
    assert.ok(made > 20);
    // (A fresh one, so the time it took to play every sound above can't
    // run past the throttle on a slow machine.)
    const fresh = createSound();
    fresh.unlock();
    assert.equal(fresh.play('harvest'), true);
    assert.equal(fresh.play('harvest'), false, 'throttled right after');
    snd.setEnabled(false);
    assert.equal(snd.play('golden'), false, 'muted');
  } finally {
    delete globalThis.AudioContext;
  }
});

test('recorded sounds: fetched once unlocked, played in place of the made-in-code one, and looped with a fade', async () => {
  const { createSound } = await import('../js/game/sound.js');
  const started = [], stopped = [];
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ connect: (n) => n ?? node(), gain: param(), frequency: param(), Q: { value: 0 },
    start() { started.push(this.buffer?.name ?? 'synth'); }, stop() { stopped.push(this.buffer?.name); }, set onended(f) { f(); } });
  globalThis.AudioContext = class {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); }
    createGain() { return node(); }
    createOscillator() { return node(); }
    createBiquadFilter() { return node(); }
    createBufferSource() { return node(); }
    createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) }; }
    decodeAudioData(b, ok) { ok({ name: b.name, duration: 20 }); }
    resume() {}
  };
  const realFetch = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (url) => { asked.push(url); return { arrayBuffer: async () => ({ name: url }) }; };
  try {
    const snd = createSound();
    snd.useRecorded({ rain: { urls: ['r.mp3'], vol: 0.4 }, thunder: { urls: ['t.mp3'], vol: 0.6 } });
    assert.deepEqual(asked, [], 'nothing fetched before the first tap');
    assert.equal(snd.loop('rain', true), false, 'no context yet: no rain');
    snd.unlock();
    assert.deepEqual(asked.sort(), ['r.mp3', 't.mp3']);
    assert.equal(snd.play('thunder'), true);
    assert.equal(started.at(-1), 'synth', 'made in code until the recording has loaded');
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(snd.play('thunder'), false, 'throttled');
    started.length = 0;
    const later = createSound();
    later.useRecorded({ thunder: { urls: ['t.mp3'], vol: 0.6 }, rain: { urls: ['r.mp3'], vol: 0.4 } });
    later.unlock();
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(later.play('thunder'), true);
    assert.deepEqual(started, ['t.mp3'], 'the recording, once loaded');
    assert.equal(later.loop('rain', true), true);
    assert.equal(later.loop('rain', true), true, 'keeps going (not started twice)');
    assert.equal(started.filter((n) => n === 'r.mp3').length, 1);
    assert.equal(later.loop('rain', false), false);
    assert.deepEqual(stopped, ['r.mp3']);
    later.loop('rain', true);
    later.setEnabled(false);
    assert.equal(later.loop('rain', true), false, 'sound off: the rain stops');
    // Two rain recordings loop together (heavy and light, drifting).
    started.length = 0;
    const two = createSound();
    two.useRecorded({ rain: { urls: ['heavy.mp3', 'light.mp3'], vol: 0.4 } });
    two.unlock();
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(two.loop('rain', true), true);
    assert.deepEqual(started.sort(), ['heavy.mp3', 'light.mp3']);
  } finally {
    delete globalThis.AudioContext;
    globalThis.fetch = realFetch;
  }
});

test('sound unlock resumes a suspended context and asks iOS for playback audio', async () => {
  const { createSound } = await import('../js/game/sound.js');
  const node = () => ({ connect: (n) => n ?? node(), gain: { value: 0 }, start() { blips++; } });
  let blips = 0, resumes = 0;
  const session = { type: 'auto' };
  const hadNav = 'navigator' in globalThis;
  const oldNav = globalThis.navigator;
  Object.defineProperty(globalThis, 'navigator', { value: { audioSession: session }, configurable: true });
  globalThis.AudioContext = class {
    constructor() { this.state = 'suspended'; this.sampleRate = 8000; this.destination = node(); }
    createGain() { return node(); }
    createBufferSource() { return node(); }
    createBuffer() { return {}; }
    resume() { resumes++; }
  };
  try {
    const snd = createSound();
    snd.unlock();
    assert.equal(session.type, 'playback');
    assert.equal(resumes, 1);
    assert.equal(blips, 1, 'a silent blip inside the gesture (older Safari)');
    assert.equal(snd.ready, false);
    assert.equal(snd.play('buy'), false, 'nothing plays until the browser allows it');
    snd.unlock();
    assert.equal(resumes, 2, 'keeps trying on later gestures');
  } finally {
    delete globalThis.AudioContext;
    if (hadNav) Object.defineProperty(globalThis, 'navigator', { value: oldNav, configurable: true });
    else delete globalThis.navigator;
  }
});

test('zoomed out, brambles get a marker that stays a readable size; up close they do not', () => {
  const now = 5e6;
  const base = G.newGame();
  const [k0] = Object.keys(base.tiles);
  const t0 = base.tiles[k0];
  const s = { ...base, tiles: { ...base.tiles, [k0]: { x: t0.x, y: t0.y, type: G.TILE.BRAMBLE, plantedAt: now - G.GROW_MS, under: null } } };
  const radii = (b) => {
    const arcs = [];
    const inner = fakeCtx();
    const ctx = new Proxy(inner, { get(t, p) { const v = t[p]; return p === 'arc' ? (...a) => { arcs.push(a[2]); return v(...a); } : v; } });
    drawWorld(ctx, s, { cx: t0.x, cy: t0.y, b }, 1024, 768, now, { pops: new Map(), confetti: [], effects: [], tumbles: [], reduced: true });
    assert.deepEqual(inner.__bad, []);
    return arcs;
  };
  for (const b of [4, 8, 14]) assert.ok(radii(b).some((r) => r >= 9), `marker at tile ${b}`);
  assert.ok(!radii(60).some((r) => r >= 9 && r < 12), 'no marker up close');
});

test('the sea is drawn under the islands, and a passing visitor draws cleanly over it', () => {
  const s = G.newGame();
  const cam = { cx: 1, cy: 1, b: 48 };
  const now = 5e6;
  for (const kind of ['ship', 'whale', 'octopus', 'kraken', 'scylla', 'charybdis']) {
    const ui = { pops: new Map(), confetti: [], sea: { next: 0, visitor: { kind, dir: -1, x0: 20, x1: -20, y: 0, start: now - 5000, dur: 20000 } } };
    const ctx = fakeCtx();
    drawWorld(ctx, s, cam, 1280, 720, now, ui);
    assert.deepEqual(ctx.__bad, [], kind);
    assert.equal(ui.sea.visitor.kind, kind, 'still crossing');
  }
  // Without a schedule, one is made.
  const ui = { pops: new Map(), confetti: [] };
  drawWorld(fakeCtx(), s, cam, 1280, 720, now, ui);
  assert.ok(ui.sea && ui.sea.next > now);
});
