// The Grand Orchestra of the Cracked Moon: the beat, the four colours, the strings and the silence (js/antlab/song.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as M from '../js/antlab/song.js';
import { mid } from '../js/antlab/layout.js';
import { ARC9 } from '../js/antlab/arc9.js';
import { fakeCtx } from './fake-ctx.js';
import { createScene } from '../js/antlab/scene.js';

const at = (name) => R.LEVELS.findIndex((L) => L.name === name), H = 1 / 60;
const open = (name, o = {}) => { const s = R.newRound(at(name), { flipX: false, flipY: false, ...o }); s.sugar = 1e4; return s; };
/** A quiet wave: nobody comes unless we say so. */
const quiet = (s, wave = 1) => { s.wave = wave - 1; R.sendWave(s); s.queue = [{ kind: 'note', at: 1e9, route: 0 }]; R.takeEvents(s); return s; };
const send = (s, kind, d = 200) => { const a = s.spare(s, kind, 0, d) ?? s.ants.at(-1); return s.ants.at(-1) ?? a; };
const run = (s, secs) => { const out = []; for (let t = 0; t < secs; t += H) { R.step(s, H); out.push(...R.takeEvents(s)); } return out; };
const types = (es) => es.map((e) => e.type);
/** Somewhere to build this near a point on the path. */
const by = (s, kind, d, least = 0, most = 90) => { const p = R.pointAt(s, d); for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const m = mid(s, c, r), g = Math.hypot(m.x - p.x, m.y - p.y); if (g >= least && g <= most && R.canBuildHere(s, c, r, kind)) return R.build(s, kind, c, r); } throw new Error('nowhere'); };

test('the eleven levels, in the plan\'s order, all have different boards and tricks', () => {
  assert.deepEqual(ARC9.map((L) => L.name), ['The Tuning-Fork Reveal', 'Keep the Beat!', 'Prism Quartet', 'The Brass Section Arrives', 'The Mutes Crash the Show', 'Pluck the String', 'Sponge-Swallow Symphony', 'Broken Strings', 'Clacksworth Joins the Band', 'Dress Rehearsal for a Planet', 'The Un-Silencing Finale']);
  assert.equal(ARC9.filter((L) => L.hex).length, 3); assert.equal(ARC9.filter((L) => L.curvy).length, 8);
  assert.equal(new Set(ARC9.map((L) => L.only.join() + (L.stars ?? '').toString())).size, 11);
  for (const L of ARC9) { assert.ok(L.start.length < 170, L.name); assert.ok(L.outro); }
});
test('a tower by a drum waits for the beat, and then it is worth double', () => {
  const s = quiet(open('Keep the Beat!')), t = by(s, 'lollipop', 300), a = send(s, 'crabfiddle', 300); a.max = a.hp = 1e4; a.stun = 1e9;
  R.step(s, H); assert.equal(M.beatHold(s, t), false); assert.equal(t.golden, 1);
  const c = by(s, 'drum', 300, 0, 110); assert.ok(M.onTheBeat(s, t)); s.song.hit = false; assert.equal(M.beatHold(s, t), true, 'it waits'); s.song.hit = true; assert.equal(M.beatHold(s, t), false); assert.equal(t.golden, M.GOLD); assert.ok(c);
  const beats = []; for (let i = 0; i < 60 * 8; i++) { const n = s.shots.length; R.step(s, H); if (s.shots.length > n) beats.push(M.phase(s)); } assert.ok(beats.length > 5); assert.ok(beats.every((k) => k < 0.05), 'always right on it');
});
test('tapping along: right on the beat is a groove, and anything else does no harm', () => {
  const s = quiet(open('Keep the Beat!')), d = by(s, 'drum', 300, 0, 110); s.song.t = 5 * M.tempoOf(s) + 0.05; s.song.beat = 5;
  assert.equal(M.tapDrum(s, d), 'perfect'); assert.ok(s.song.groove > 0); assert.equal(M.tapDrum(s, d), 'again'); s.song.groove = 0; s.song.t += M.tempoOf(s) / 2; assert.equal(M.tapDrum(s, d), 'nearly'); assert.equal(s.song.groove, 0);
  s.song.t = 7 * M.tempoOf(s) - 0.05; s.song.beat = 6; assert.equal(M.tapDrum(s, d), 'perfect', 'a tiny bit early is fine too');
});
test('prism beetles: turn them, and only the right colour lights a block', () => {
  for (const o of [{}, { flipX: true }, { flipY: true }, { tall: true }, { tall: true, flipY: true }]) {
    const s = open('Prism Quartet', o); assert.ok(M.aimed(s) < s.song.blocks.length, 'not done for you'); let best = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { s.song.beetles[0].turn = i; s.song.beetles[1].turn = j; best = Math.max(best, M.aimed(s)); }
    assert.equal(best, s.song.blocks.length, 'and every one can be lit at once');
  }
  const s = open('Prism Quartet'), b = s.song.beetles[0], was = b.turn; assert.equal(M.tapSong(s, b.x, b.y), 'beetle'); assert.equal(b.turn, (was + 1) % 6);
});
test('a sponge soaks up one colour, and two together burst it', () => {
  const s = quiet(open('Sponge-Swallow Symphony')), a = send(s, 'gobbler'); s.song.hue = 'sky'; assert.ok(M.songHit(s, a, 10) < 3); assert.ok(M.songHit(s, a, 10) < 3); assert.ok(a.swell > 0);
  s.song.hue = 'lemon'; assert.ok(M.songHit(s, a, 10) > 10); s.time += 3; assert.ok(M.songHit(s, a, 10) < 3, 'too far apart');
});
test('two forks make a string, and it plucks you back two tiles, four times at most', () => {
  const s = quiet(open('Pluck the String')), p = R.pointAt(s, 260), n = { x: -p.dy, y: p.dx }; const near = (k) => { let best = null, g = 1e9; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const m = mid(s, c, r), q = Math.hypot(m.x - p.x - n.x * k, m.y - p.y - n.y * k); if (q < g && R.canBuildHere(s, c, r, 'fork')) { g = q; best = [c, r]; } } return R.build(s, 'fork', ...best); };
  const f = near(70); assert.equal(M.strings(s).length, 0); near(-70); assert.equal(M.strings(s).length, 1);
  const a = send(s, 'note', 150); a.hp = a.max = 1e5; let far = 0, back = 0; for (let i = 0; i < 60 * 60 && a.dir > 0; i++) { const was = a.d; R.step(s, H); if (a.d < was - 50) { back += 1; assert.ok(Math.abs(was - a.d - M.PLUCK) < 4); } far = Math.max(far, a.d); } assert.equal(back, 4); assert.ok(far > 600, 'and then it ducks');
  R.sell(s, f); assert.equal(M.strings(s).length, 0);
});
test('spiders snip a string; a tap ties it; and cymbals make them drop their scissors', () => {
  const s = quiet(open('Broken Strings')); assert.ok(M.strings(s).length >= 3); const g = M.strings(s)[0]; let hit = 0; for (let d = 0; d < R.routeLength(s, { route: 0 }); d += 4) if (M.off(R.pointAt(s, d), g.a, g.b) < 6) { hit = d; break; } assert.ok(hit);
  const a = send(s, 'spider9', hit - 60); a.hp = a.max = 1e5; const seen = types(run(s, 4)); assert.ok(seen.includes('snipped9')); const cut = M.strings(s).find((q) => q.cut); assert.equal(M.tapSong(s, (cut.a.x + cut.b.x) / 2, (cut.a.y + cut.b.y) / 2), 'retied'); assert.ok(!M.strings(s).find((q) => q.key === cut.key).cut);
  const t = by(s, 'band', a.d, 0, 100); t.star = 'dinos'; assert.ok(types(run(s, 4)).includes('startled')); assert.ok(a.brave);
});
test('wave three goes silent, the clappers arrive, and they ring the colour back', () => {
  const s = open('The Mutes Crash the Show'); assert.ok(!R.towerKinds(s).includes('clapper')); const t = by(s, 'band', 300); s.wave = 2; s.phase = 'wave'; s.phase = 'build'; R.sendWave(s); s.queue = [{ kind: 'note', at: 1e9 }];
  assert.ok(types(R.takeEvents(s)).includes('hush')); assert.ok(M.hushed(s, t)); assert.equal(M.loudness(s, t), M.FAINT); assert.ok(R.towerKinds(s).includes('clapper'));
  by(s, 'clapper', 300, 0, 110); run(s, 3); assert.ok(!M.hushed(s, t));
});
test('a mute moth washes out the tiles it flutters over, but only for a while', () => {
  const s = quiet(open('Clacksworth Joins the Band')); const a = send(s, 'mutemoth', 200); run(s, 0.2); assert.ok(s.song.washed.size > 0); s.ants = s.ants.filter((o) => o !== a); run(s, M.WASHED + 1); assert.equal(s.song.washed.size, 0);
});
test('claws: one claps nearby, both together reach everybody, and then they rest', () => {
  const s = quiet(open('Clacksworth Joins the Band')), a = send(s, 'crabfiddle', 700); a.hp = a.max = 1e5; const [l, r] = s.song.claws; assert.equal(M.tapSong(s, l.x, l.y), 'clap'); assert.equal(M.clap(s, l), 'resting'); const hp = a.hp, d = a.d; assert.equal(M.clap(s, r), 'both'); assert.ok(a.hp < hp && a.d < d);
});
test('the finale wins its colours and instruments back one at a time', () => {
  const s = open('The Un-Silencing Finale'); assert.equal(M.channels(s), 0); assert.deepEqual(M.starsOf(s), ['pirates']); const got = []; for (let w = 1; w <= 6; w++) { s.wave = w; s.phase = 'build'; got.push(M.layersOf(s).length); } assert.deepEqual(got, [1, 2, 3, 4, 5, 6]); assert.equal(M.channels(s), 4); assert.equal(M.starsOf(s).length, 6);
});
test('all of it draws, both ways up', () => {
  for (const [i, L] of R.LEVELS.entries()) if (L.song) for (const tall of [false, true]) {
    const s = R.newRound(i, { seed: 5, tall }), scene = createScene(), ctx = fakeCtx(); s.sugar = 400; s.wave = s.waves - 1; R.autoBuild(s); R.sendWave(s);
    for (let k = 0; k < 40; k++) { R.step(s, 0.25); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(0.25); if (k % 10 === 0) scene.draw(ctx, s, tall ? 400 : 900, tall ? 800 : 560, k * 250, { top: 60, bottom: 90 }); }
    s.phase = 'won'; scene.draw(ctx, s, 900, 560, 20000, { top: 60, bottom: 90 });
  }
});
