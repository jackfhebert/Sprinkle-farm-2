// The Cloud-Whale Observatory's rules (js/antlab/pod.js, arc8.js, podart.js): steer them, don't pop them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as P from '../js/antlab/pod.js';
import { ARC8 } from '../js/antlab/arc8.js';
import { createScene, drawAnt, drawTower } from '../js/antlab/scene.js';
import { callOut } from '../js/antlab/names.js';
import { fakeCtx } from './fake-ctx.js';

const FIRST = R.LEVELS.findIndex((L) => L.pod), KINDS = ['skywhale', 'mamawhale', 'babywhale', 'cumulus', 'stormsheep', 'sparkflea', 'cometmoth', 'tanglecloud', 'skyship'];
/** A wave with nobody in it but who we put there. */
const quiet = (n, opts = { flipX: false, flipY: false }) => { const s = R.newRound(FIRST + n - 1, opts); s.sugar = 500; R.sendWave(s); s.queue = [{ kind: 'skywhale', at: 1e9, route: 0 }]; s.events = []; return s; };
const add = (s, kind, door = 0, at = {}) => { s.spare(s, kind, door); return Object.assign(s.ants.at(-1), at); };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 60 && !until(s); i++) { R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); } return ev; };
const types = (ev) => ev.map((e) => e.type);
const put = (s, kind, x, y, more = {}) => { let best = null, near = Infinity; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (R.canBuildHere(s, c, r, kind)) { const d = Math.hypot((c + 0.5) * R.TILE - x, (r + 0.5) * R.TILE - y); if (d < near) { near = d; best = [c, r]; } } const only = s.level.only; if (!only.includes(kind)) s.level = { ...s.level, only: [...only, kind] }; const t = R.build(s, kind, ...best); assert.ok(t, kind); return Object.assign(t, more); };

test('the arc\'s eleven tower levels, in the story\'s order', () => {
  assert.deepEqual(ARC8.map((L) => L.name), ['First Fin Above the Barn', 'Woolly Sparks', 'All Aboard the Whale-Back!', 'The Flower Drag', 'Comet Moth Night', 'Airship Traffic Jam', 'The Grumpy Monocle', 'Three Altitudes', 'Static Rodeo', 'Horizon Gate', 'The Migration Over Sprinkle Valley']);
  assert.equal(R.LEVELS[FIRST - 1].name, 'The Eclipse Conga'); assert.equal(R.pageOf(FIRST), 228); for (const L of ARC8) { assert.ok(L.start && L.outro && L.gardens.length && L.doors.some((d) => !d.for)); for (const wave of L.waves) for (const g of wave) if (g[3] != null) assert.ok(L.doors[g[3]], L.name); }
});
test('whales swim straight on, and turn the way a chime sings', () => {
  const s = quiet(1), a = add(s, 'skywhale', 1); run(s, 4); assert.ok(Math.abs(a.h) < 0.01); const t = put(s, 'chime', a.x + 60, a.y, { way: 6 }); run(s, 3); assert.ok(a.h < -1, 'up it goes'); assert.equal(P.turnChime(s, t), 7);
});
test('the dotted line tells the truth', () => {
  for (const n of [1, 2, 6, 10]) for (const opts of [{ seed: 3 }, { seed: 2, tall: true }]) { const s = quiet(n, opts); s.sugar = 200; s.phase = 'build'; R.autoBuild(s); s.phase = 'wave'; s.towers = s.towers.filter((t) => t.kind === 'chime'); s.ants = []; const line = P.trail(s, 0), a = add(s, 'skywhale', 0); let k = 0, off = 0; run(s, 40, () => { if (!s.ants.includes(a)) return true; if (++k % 60 === 0) off = Math.max(off, Math.min(...line.points.map((p) => Math.hypot(p.x - a.x, p.y - a.y)))); return false; }); assert.ok(off < 14, `${n}: ${off}`); assert.equal(s.stats.popped === 1, line.home); assert.equal(s.stolen, line.bumps + (line.home ? 0 : 1)); }
});
test('a bump costs a candy, and so does getting lost. Home pays', () => {
  const s = quiet(1), g = s.gardens[0], a = add(s, 'skywhale', 0, { x: g.x - 90, y: g.y, h: 0 }); const ev = run(s, 4); assert.equal(ev.filter((e) => e.type === 'crumbs' && e.why === 'bump').length, 1); assert.equal(s.candies, 9); Object.assign(a, { x: s.W - 20, y: s.H - 60, h: 0, wait: 9 }); assert.ok(run(s, 4).some((e) => e.why === 'stray')); assert.equal(s.candies, 8);
  const was = s.sugar; add(s, 'skywhale', 0, { x: s.arch.x - 90, y: s.arch.y, h: 0 }); assert.ok(types(run(s, 4)).includes('whaleHome')); assert.ok(s.sugar > was); assert.equal(s.candies, 8);
});
test('lightning frizzes a chime, and a rod catches it', () => {
  const s = quiet(2), t = put(s, 'chime', 450, 280); const flock = () => { for (const d of [-40, 40]) add(s, 'stormsheep', 2, { x: 450 + d, y: 250, h: 0 }); }; flock(); assert.ok(types(run(s, 3)).includes('frizzed')); assert.equal(P.singing(t), false); assert.equal(P.tapSky(s, t.x, t.y), 'smoothed'); assert.ok(P.singing(t));
  s.ants = []; put(s, 'rod', 530, 300); flock(); const was = s.sugar, ev = types(run(s, 3)); assert.ok(ev.includes('grounded') && !ev.includes('frizzed')); assert.ok(s.sugar > was && t.loud > 0); const w = add(s, 'skywhale', 0, { x: t.x - 40, y: t.y, h: 0 }); assert.ok(types(run(s, 0.2)).includes('zoom') && w.zoomed);
});
test('fleas make whales sneeze, a duster sweeps them off, and a little chime sets them straight', () => {
  const s = quiet(3), a = add(s, 'skywhale', 0, { x: 200, y: 280, h: 0 }); add(s, 'sparkflea', 2, { x: 200, y: 330 }); assert.ok(types(run(s, 2)).includes('hopOnBack')); assert.equal(a.fleas, 1); assert.ok(types(run(s, 5)).includes('sneeze')); assert.ok(Math.abs(a.h) > 0.5);
  Object.assign(a, { x: 300, y: 280 }); const was = s.sugar; assert.equal(P.tapSky(s, a.x, a.y), 'dock'); assert.equal(s.sugar, was - P.DOCKS[0]); run(s, 1.5); assert.equal(a.fleas, 0); assert.equal(P.dock(s, a), 'dock'); assert.equal(P.dock(s, a), 'dockFull'); s.sugar = 0; assert.equal(P.dock(s, add(s, 'skywhale')), 'dockPoor');
  Object.assign(a, { h: 0, keep: null, fleas: 1, itch: P.SNEEZE - 0.01, dust: -9 }); run(s, 0.1); assert.ok(Math.abs(a.h) > 0.5); a.fleas = 0; run(s, 3); assert.ok(Math.abs(a.h) < 0.1, 'straight on again');
});
test('babies follow the flower, and then their mama', () => {
  const s = quiet(4), b = add(s, 'babywhale', 2, { x: 420, y: 200 }); P.pullFlower(s, 420, 240); run(s, 2); assert.ok(b.saw); P.pullFlower(s, 620, 400); run(s, 4.6); assert.ok(b.x > 540); const m = add(s, 'mamawhale', 0, { x: 600, y: 360, h: 0 }); assert.ok(types(run(s, 1)).includes('foundMama')); assert.equal(b.pal, m.id); Object.assign(m, { x: s.arch.x - 60, y: s.arch.y }); assert.equal(types(run(s, 3)).filter((k) => k === 'whaleHome').length, 2);
  const lone = quiet(4); add(lone, 'babywhale', 2); assert.ok(run(lone, 150, () => !lone.ants.length).some((e) => e.why === 'baby'));
});
test('moths sit on the brightest chime, but not under a dark cloud, and they like the flower best', () => {
  const s = quiet(5), dark = s.shades.values().next().value.split(',').map(Number), hid = R.build(s, 'chime', ...dark), seen = put(s, 'chime', 450, 60); s.flower.x = 20; s.flower.y = s.H - 20; const m = add(s, 'cometmoth', 3, { x: 300, y: 100 }); assert.ok(types(run(s, 6, () => seen.moth)).includes('mothOn')); assert.equal(seen.moth, m.id); assert.ok(!hid.moth && !P.singing(seen)); s.flower.x = seen.x; s.flower.y = seen.y + 40; assert.ok(types(run(s, 1)).includes('lured')); assert.ok(P.singing(seen)); assert.ok(types(run(s, 12)).includes('mothHappy'));
});
test('airships bonk whales, unless a cushion gets them first', () => {
  const go = (cushion) => { const s = quiet(6), d = s.doors[2]; if (cushion) put(s, 'cushion', d.x, d.y + 120); add(s, 'skyship', 2); add(s, 'skywhale', 0, { x: d.x, y: 300, h: 0.001, dash: 0, wait: -9 }); const a = s.ants.at(-1); return { s, ev: types(run(s, 9, () => { if (s.ants.includes(a)) Object.assign(a, { x: d.x, y: 300 }); return false; })) }; };
  const bad = go(false); assert.ok(bad.ev.includes('bonk')); const good = go(true); assert.ok(!good.ev.includes('bonk') && good.ev.includes('boingCloud') && good.ev.includes('parcel'));
});
test('Grandpa Cumulus only hears three at once', () => {
  const s = quiet(7), a = add(s, 'cumulus', 0, { x: 400, y: 280, h: 0 }); put(s, 'chime', 420, 220, { way: 2 }); put(s, 'chime', 460, 300, { way: 2 }); assert.ok(types(run(s, 1)).includes('speakUp')); assert.equal(a.h, 0); put(s, 'chime', 420, 340, { way: 2 }); assert.ok(types(run(s, 1.5)).includes('heardYou')); assert.ok(a.h > 0.4);
});
test('three altitudes: you only hear chimes on your own cloud', () => {
  const s = quiet(8), t = put(s, 'chime', 300, 330, { way: 2, lay: 0 }), a = add(s, 'skywhale', 1, { x: 290, y: 300, h: 0 }); run(s, 0.6); assert.equal(a.h, 0); P.liftChime(s, t); assert.equal(t.lay, 1); run(s, 0.6); assert.ok(a.h > 0.3);
});
test('static rodeo: four rods in a chain clear the sky of fleas', () => {
  const s = quiet(9); for (const x of [200, 340, 480, 620]) put(s, 'rod', x, 260); assert.equal(P.linkUp(s, s.towers[0]).length, 4); const a = add(s, 'skywhale', 0, { fleas: 3 }); for (const x of [320, 380, 440, 500]) add(s, 'stormsheep', 2, { x, y: 230, h: 0 }); const ev = run(s, 9, () => s.swept > 0); assert.ok(types(ev).includes('yeehaw')); assert.equal(a.fleas, 0);
});
test('tangle-clouds hold whales up, and three taps untangle one', () => {
  const s = quiet(10), c = add(s, 'tanglecloud', 2); run(s, 25, () => c.anchor); assert.ok(c.anchor); const a = add(s, 'skywhale', 0, { x: c.x - 30, y: c.y, h: 0 }); run(s, 0.2); assert.ok(a.snagged); assert.equal(P.tapSky(s, c.x, c.y), 'tug'); P.tapSky(s, c.x, c.y); assert.equal(P.tapSky(s, c.x, c.y), 'untangled'); run(s, 0.1); assert.ok(!a.snagged);
});
test('the migration: build on three backs that sway, and lightning opens the arch', () => {
  const s = quiet(11); assert.ok(R.canBuildHere(s, 3, 1, 'chime') && !R.canBuildHere(s, 3, 3, 'chime')); const t = R.build(s, 'chime', 3, 1), x = t.x; run(s, 2); assert.notEqual(t.x, x, 'it sways along'); const a = add(s, 'skywhale', 0, { x: s.arch.x - 60, y: s.arch.y, h: 0 }); run(s, 3); assert.ok(s.ants.includes(a), 'it waits'); s.arch.n = s.arch.need - 1; assert.ok(types(run(s, 6)).includes('archOpen')); run(s, 4); assert.ok(!s.ants.includes(a)); assert.equal(s.stolen, 0);
});
test('it all draws, and everybody\'s called by name', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) }); for (const k of KINDS) for (const a of [0, 1, 3, -2]) drawAnt(ctx, 50, 50, a, R.ANTS[k].r, k, 1.3, { id: 3 }); for (const k of ['chime', 'rod', 'cushion']) for (const level of [1, 2, 3]) drawTower(ctx, k, 40, 40, 56, 1, { level, now: 1, tw: { way: 3, frizz: level === 2 ? 1 : 0, loud: level === 3 ? 1 : 0, hum: 0.8, boing: 0.9, turnedAt: 0.9 } });
  for (let n = 1; n <= 11; n++) for (const tall of [false, true]) { const s = quiet(n, { seed: 2, tall }), scene = createScene(); s.sugar = 200; for (const k of ['chime', 'rod', 'cushion']) put(s, k, 300, 200); if (!s.snags.length) s.snags = [{ x: 200, y: 200 }]; for (const k of KINDS) add(s, k, 0, { fleas: k === 'skywhale' ? 2 : 0, docks: k === 'mamawhale' ? 2 : 0, zoom: 1, spun: 1 }); s.towers[0].frizz = 2; for (let i = 0; i < 90; i++) { R.step(s, 1 / 15); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(1 / 15); if (i % 6 === 0) scene.draw(ctx, s, tall ? 400 : 900, tall ? 800 : 600, i * 60, { top: 10, bottom: 10 }); } }
  assert.deepEqual(ctx.__bad.slice(0, 3), []); for (const k of KINDS) assert.ok(callOut(R.newRound(FIRST), k, true).text);
});
