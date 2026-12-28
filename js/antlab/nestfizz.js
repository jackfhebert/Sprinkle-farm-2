// Drawing for the Sugar-Microbe Bazaar's adventure levels (dropmaps.js): the floaty globules,
// the crystal vault and the inside of a teapot spout. T units to a tile, like nesttoy.js.
import * as N from './nest.js';
import { bear, dragon, drawMicrobe } from './dropart.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, gloss, hash, litFill, mix, outline, oval, poly, rrect, shade, shadow, sparkle } from '../art/kit.js';
import { drawFarmer } from '../art/characters.js';

const TAU = Math.PI * 2, T = 48, WHITE = '#ffffff', INK = CANDY.licorice, BRASS = mix(CANDY.gold, CANDY.toffee, 0.25), TEAL = mix(CANDY.mint, CANDY.sky, 0.5);
const ORANGE = mix(CANDY.tangerine, CANDY.cherry, 0.35), CHINA = mix(CANDY.cream, WHITE, 0.4), CRYSTAL = mix(CANDY.sky, WHITE, 0.35);
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, edge = 1.5) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const arc = (ctx, x, y, r, a, b, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r, a, b); ctx.stroke(); };
const dot = (ctx, x, y, r, c) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c; ctx.fill(); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const words = (ctx, text, x, y, n, c, edge) => { ctx.font = `800 ${n}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = n * 0.2; ctx.strokeText(text, x, y); } ctx.fillStyle = c; ctx.fillText(text, x, y); };
/** A pointy crystal, standing up. */
const shard = (ctx, x, y, w, h, c, lean = 0) => { poly(ctx, [[x - w / 2, y], [x - w / 2 + lean, y - h * 0.72], [x + lean * 1.4, y - h], [x + w / 2 + lean, y - h * 0.72], [x + w / 2, y]], c, 1.8); poly(ctx, [[x - w * 0.12 + lean, y - h * 0.68], [x + lean * 1.4, y - h], [x + w / 2 + lean, y - h * 0.72], [x + w * 0.4, y]], shade(c, 0.14), 0); line(ctx, [[x - w * 0.3, y - h * 0.15], [x - w * 0.3 + lean * 0.9, y - h * 0.62]], rgba(WHITE, 0.7), 2); };

export const WALLS = { globs: mix(TEAL, CANDY.blackberry, 0.5), lattice: mix(CANDY.grape, CANDY.blackberry, 0.62), spout: mix(CANDY.caramel, CANDY.blackberry, 0.5) };
export const OUTSIDE = {
  globs: [mix(TEAL, CANDY.blueberry, 0.25), mix(CANDY.blueberry, CANDY.blackberry, 0.5), WHITE], lattice: [mix(CANDY.grape, CANDY.sky, 0.3), mix(CANDY.grape, CANDY.blackberry, 0.5), CRYSTAL],
  spout: [mix(CHINA, CANDY.sky, 0.25), mix(CHINA, CANDY.caramel, 0.45), CANDY.sky],
};
/** What you hide in, in each place. */
export const HIDE = { globs: 'a jelly blob', lattice: 'a crystal egg', spout: 'a tea leaf' };

// ---- Whoever's about ---------------------------------------------------------------------------------
/** Grumpy clumps, prickly mites (don't bop those) and Water Bears having a nap. */
export function watcher(ctx, a, t) {
  const still = a.st === 'sleep' || ['dizzy', 'gummed', 'dance'].includes(a.st);
  shadow(ctx, 0, -1, 28, 6, 0.3);
  if (a.kind === 'sleeper') { ctx.save(); ctx.translate(0, -30 + Math.sin(t * 1.6) * 1.2); bear(ctx, 0, 0, 33, still ? 0 : t, { face: a.dir, apron: [CANDY.bubblegum, CANDY.sky, CANDY.lemon][a.id % 3] }); if (a.st === 'sleep') for (const d of [8.9, 15.1]) { dot(ctx, d * 33 / 16 * a.dir, -10.5, 5.6, mix(CANDY.caramel, CANDY.cream, 0.55)); arc(ctx, d * 33 / 16 * a.dir, -12, 4, 0.2, Math.PI - 0.2, INK, 2.2); } ctx.restore(); return; }
  const up = still ? 0 : Math.abs(Math.sin(a.gait * 0.6)) * 5;
  ctx.save(); ctx.translate(0, -29 - up);
  if (a.kind === 'guard') for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + t * 0.4; line(ctx, [[Math.cos(w) * 18, Math.sin(w) * 18], [Math.cos(w) * 33, Math.sin(w) * 33]], CANDY.lemon, 4); }
  drawMicrobe(ctx, 0, 0, a.kind === 'guard' ? 25 : 27, a.kind === 'guard' ? 'mite' : 'clump', t, { id: a.id, face: a.dir }); ctx.restore();
}

// ---- Things to hide in and stand on ---------------------------------------------------------------------
export function hideout(ctx, look, x, y, i, front) {
  if (!front) shadow(ctx, x, y - 1, 38, 7, 0.3);
  if (look === 'lattice') { const c = [CANDY.bubblegum, CANDY.sky, CANDY.mint][i % 3]; for (const [d, h, l] of [[-24, 48, -9], [24, 50, 9], [0, 78, 0]]) shard(ctx, x + d, y, 34, h, c, l); return; }
  if (look === 'spout') { const c = CANDY.pistachio; ctx.beginPath(); ctx.moveTo(x - 34, y); ctx.bezierCurveTo(x - 56, y - 52, x - 10, y - 80, x + 32, y - 78); ctx.bezierCurveTo(x + 50, y - 40, x + 34, y - 8, x + 26, y); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 12, y - 52, 58, c); ctx.fill(); outline(ctx, c, 2.2); line(ctx, [[x - 24, y - 4], [x - 4, y - 38], [x + 28, y - 72]], shade(c, 0.3), 2.6); for (const [a, b, d, e] of [[-14, -22, 10, -20], [-4, -38, 24, -40], [-14, -24, -28, -42]]) line(ctx, [[x + a, y + b], [x + d, y + e]], shade(c, 0.25), 2); return; }
  const c = [CANDY.lime, CANDY.bubblegum, CANDY.sky][i % 3]; ctx.beginPath(); ctx.moveTo(x - 38, y); ctx.bezierCurveTo(x - 46, y - 82, x + 46, y - 82, x + 38, y); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 12, y - 42, 50, c); ctx.fill(); outline(ctx, c, 2.2); gloss(ctx, x - 16, y - 46, 15, 0.9); for (const [d, e, r] of [[12, -20, 5], [-8, -16, 3.5], [20, -36, 3]]) ball(ctx, x + d, y + e, r, mix(c, WHITE, 0.5), { line: 0.8 });
}
export function shelf(ctx, look, x, y, w, i) {
  const px = x * T, py = y * T, wide = w * T;
  if (look === 'lattice') { for (let k = 0; k < w; k++) poly(ctx, [[px + k * T + 8, py + 6], [px + k * T + T - 8, py + 6], [px + k * T + T / 2 + hash(i, k) * 12 - 6, py + 20 + hash(k, i) * 12]], shade(CRYSTAL, 0.16), 1.4); box(ctx, px + 1, py - 2, wide - 2, 12, 3, CRYSTAL, 1.9); line(ctx, [[px + 8, py + 1.5], [px + wide * 0.5, py + 1.5]], rgba(WHITE, 0.85), 2); return; }
  if (look === 'spout') { box(ctx, px + 1, py - 2, wide - 2, 13, 6, CHINA, 2); line(ctx, [[px + 9, py + 7], [px + wide - 9, py + 7]], CANDY.sky, 2.6); return; }
  const c = [CANDY.mint, CANDY.sky, CANDY.lime][i % 3]; box(ctx, px + 1, py - 2, wide - 2, 15, 7.5, c, 2); line(ctx, [[px + 9, py + 2], [px + wide * 0.55, py + 2]], rgba(WHITE, 0.75), 3); for (let k = 0; k < w; k++) if (hash(i, k) > 0.4) { const h = 6 + hash(k, i) * 9; line(ctx, [[px + (k + 0.5) * T, py + 11], [px + (k + 0.5) * T, py + 11 + h]], c, 5); dot(ctx, px + (k + 0.5) * T, py + 12 + h, 4, c); }
}
/** A bubble on its way up. */
export function mover(ctx, m, x, y, w, clock, t) {
  const k = (((clock / m.period + (m.phase ?? 0)) % 1) + 1) % 1, swell = Math.min(1, k * 14) * (k > 0.95 ? 1 + (k - 0.95) * 4 : 1), r = w * 0.52 * swell; if (k > 0.97) return;
  ctx.save(); ctx.translate(x, y + r * 0.72); ctx.scale(1 + Math.sin(t * 3 + x) * 0.03, 0.76); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = rgba(CANDY.sky, 0.32); ctx.fill(); ctx.strokeStyle = rgba(WHITE, 0.95); ctx.lineWidth = 3; ctx.stroke(); arc(ctx, 0, 0, r * 0.78, 2.3, 3.6, rgba(CANDY.bubblegum, 0.9), 5); gloss(ctx, -r * 0.35, -r * 0.42, r * 0.3, 0.9); ctx.restore();
}
/** A blood-orange globule: BOING. */
export function globule(ctx, x, y, t, squash) {
  const s = squash * 0.35; ctx.save(); ctx.translate(x, y - 24); ctx.scale(1 + s, 1 - s); glow(ctx, 0, 0, 62, CANDY.tangerine, 0.5); ball(ctx, 0, 0, 27 + Math.sin(t * 2.4 + x) * 1.2, ORANGE, { line: 2.4 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; line(ctx, [[Math.cos(a) * 8, Math.sin(a) * 8], [Math.cos(a) * 20, Math.sin(a) * 20]], rgba(CANDY.lemon, 0.6), 3); }
  gloss(ctx, -10, -12, 10, 0.95); for (const d of [-6, 6]) dot(ctx, d, -2, 2.6, INK); arc(ctx, 0, 2, 4.5, 0.3, Math.PI - 0.3, INK, 2); ctx.restore();
}
/** A cloud of fizz-foam, sparkling along. */
export function foam(ctx, b, t) {
  const x = b.x * T, y = b.y * T - 24; ctx.save(); ctx.translate(x, y); glow(ctx, 0, 0, 46, WHITE, 0.35);
  for (const [i, [dx, dy, r]] of [[-17, 4, 13], [16, 5, 13], [0, 9, 14], [-9, -9, 14], [10, -8, 13], [0, 0, 15]].entries()) ball(ctx, dx + Math.sin(t * 2 + i + b.n) * 1.6, dy + Math.cos(t * 2.4 + i) * 1.4, r, i % 3 ? WHITE : mix(CANDY.sky, WHITE, 0.6), { line: 1.1 });
  for (const d of [-6, 6]) dot(ctx, d, -1, 2.6, INK); ctx.beginPath(); ctx.arc(0, 6, 3, 0, TAU); ctx.fillStyle = INK; ctx.fill(); sparkle(ctx, 20, -18, 9, (t + b.n * 0.3) % 1, CANDY.lemon); ctx.restore();
}

// ---- What's in each map ----------------------------------------------------------------------------------
function membrane(ctx, x, y, h, t, right) {
  const px = x * T, py = y * T, high = h * T, edge = right ? px : px + T, d = right ? -1 : 1; ctx.save(); glow(ctx, edge, py + high / 2, Math.min(170, high * 0.6), CANDY.bubblegum, 0.22);
  ctx.beginPath(); ctx.moveTo(edge - d * 14, py); ctx.lineTo(edge, py); for (let i = 0; i <= h * 2; i++) { const yy = py + i * T / 2; ctx.quadraticCurveTo(edge + d * (12 + Math.sin(t * 2 + i) * 3), yy - T / 4, edge + d * 3, yy); } ctx.lineTo(edge - d * 14, py + high); ctx.closePath(); ctx.fillStyle = rgba(CANDY.bubblegum, 0.88); ctx.fill(); outline(ctx, CANDY.bubblegum, 2.2);
  for (let i = 0; i < h * 2; i++) { dot(ctx, edge + d * 3, py + (i + 0.5) * T / 2 - 5, 3, rgba(WHITE, 0.85)); if (i % 3 === 1) { const k = (t * 0.25 + i * 0.37) % 1; line(ctx, [[edge + d * 6, py + (i + 0.5) * T / 2], [edge + d * 6, py + (i + 0.5) * T / 2 + k * 20]], CANDY.bubblegum, 5); } } ctx.restore();
}
function dewdrop(ctx, kind, x, y, t) {
  const c = kind === 'blue' ? CANDY.blueberry : CANDY.bubblegum, b = Math.sin(t * 2.6 + x) * 3; shadow(ctx, x, y - 1, 16, 4, 0.3); glow(ctx, x, y - 30 + b, 44, c, 0.6);
  ctx.save(); ctx.translate(x, y - 26 + b); ctx.beginPath(); ctx.moveTo(0, -26); ctx.bezierCurveTo(6, -12, 17, -4, 17, 7); ctx.arc(0, 7, 17, 0, Math.PI); ctx.bezierCurveTo(-17, -4, -6, -12, 0, -26); ctx.closePath(); ctx.fillStyle = litFill(ctx, -5, 0, 24, c); ctx.fill(); outline(ctx, c, 2); gloss(ctx, -6, 0, 6, 0.95);
  const s = kind === 'blue' ? -1 : 1; for (const d of [-1, 1]) poly(ctx, [[d * (7 + s * 3), 9], [d * (7 - s * 3), 4], [d * (7 - s * 3), 14]], WHITE, 0.9); ctx.restore(); // (arrows: in for tiny, out for big)
}
function crystalBars(ctx, x, y, h, t) { const px = x * T, py = y * T, high = h * T; box(ctx, px - 1, py - 3, T + 2, 9, 3, CRYSTAL, 1.6); box(ctx, px - 1, py + high - 7, T + 2, 8, 3, CRYSTAL, 1.6); for (const d of [0.2, 0.5, 0.8]) { line(ctx, [[px + d * T, py + 5], [px + d * T, py + high - 6]], shade(CRYSTAL, 0.4), 9); line(ctx, [[px + d * T, py + 5], [px + d * T, py + high - 6]], CRYSTAL, 6); line(ctx, [[px + d * T - 1.5, py + 12], [px + d * T - 1.5, py + high * 0.6]], rgba(WHITE, 0.9), 1.6); } sparkle(ctx, px + T * 0.5, py + high * 0.3, 8, (t * 0.5 + x * 0.3) % 1); }
const GATE = { ruby: CANDY.cherry, mint: CANDY.mint, gold: CANDY.gold };
function crystalGate(ctx, [x, y, w, h], c, gone) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - gone * 1.6); if (gone < 0.7) { const px = x * T, py = y * T; glow(ctx, px + T / 2, py + h * T / 2, 90, c, 0.4); for (let i = 0; i < h; i++) { poly(ctx, [[px + 3, py + i * T + 12], [px + T * w / 2, py + i * T - 2], [px + T * w - 3, py + i * T + 12], [px + T * w - 3, py + (i + 1) * T - 4], [px + T * w / 2, py + (i + 1) * T + 6], [px + 3, py + (i + 1) * T - 4]], c, 2); poly(ctx, [[px + 8, py + i * T + 15], [px + T * w / 2, py + i * T + 4], [px + T * w / 2, py + (i + 1) * T - 10]], mix(c, WHITE, 0.45), 0); } } ctx.restore(); }
function plate(ctx, q, down, t) { const x = q.x * T, y = q.y * T, w = q.w * T, c = GATE[q.kind]; box(ctx, x - 5, y - 5, w + 10, 9, 4, BRASS, 1.8); box(ctx, x + 5, y - (down ? 7 : 16), w - 10, down ? 5 : 13, 5, c, 2); if (!down) { glow(ctx, x + w / 2, y - 12, 80, c, 0.35 + Math.sin(t * 4) * 0.12); const b = Math.sin(t * 4) * 4; for (const d of [-1, 1]) poly(ctx, [[x + w / 2 + d * 22 - 9, y - 46 + b], [x + w / 2 + d * 22 + 9, y - 46 + b], [x + w / 2 + d * 22, y - 32 + b]], c, 1.6); } }
function ring(ctx, [hx, hy, vx, vy], i, t, used) {
  const x = hx * T, y = hy * T, a = Math.atan2(vy, vx), pop = used ? 1.2 : 1; ctx.save(); ctx.translate(x, y); glow(ctx, 0, 0, 70, CANDY.mint, 0.4); ctx.rotate(a); ctx.scale(0.42 * pop, pop); ctx.beginPath(); ctx.arc(0, 0, 38, 0, TAU); ctx.strokeStyle = shade(CANDY.mint, 0.4); ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = [CANDY.mint, CANDY.bubblegum, CANDY.lemon][i % 3]; ctx.lineWidth = 10; ctx.stroke(); ctx.setLineDash([12, 14]); ctx.lineDashOffset = -t * 60; ctx.strokeStyle = WHITE; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); for (let k = 0; k < 3; k++) { const z = (t * 1.2 + k / 3) % 1; ctx.globalAlpha = Math.sin(z * Math.PI); const d = 20 + z * 74; line(ctx, [[d - 9, -10], [d, 0], [d - 9, 10]], WHITE, 5); } ctx.restore();
}
/** Mumbles, in a round drop of water, in a pair of round spectacles. */
function fishbowl(ctx, [fx, fy], t, near) {
  const x = fx * T, y = fy * T - 56 + Math.sin(t * 1.3) * 5, c = CANDY.grape; ctx.save(); ctx.translate(x, y); dot(ctx, 0, 0, 74, rgba(CANDY.sky, 0.4));
  ctx.save(); ctx.rotate(Math.sin(t * 0.9) * 0.07); poly(ctx, [[-30, 4], [-62, -18 + Math.sin(t * 4) * 5], [-56, 6], [-62, 30 - Math.sin(t * 4) * 5]], shade(c, 0.12), 2); oval(ctx, 4, 4, 45, 34, c, { line: 2.4 }); for (const d of [-1, 1]) for (const q of [0, 9]) line(ctx, [[8 + d * 24, 16 + q * 0.6], [8 + d * 48, 12 + q + Math.sin(t * 2 + q) * 4]], shade(c, 0.35), 2.4);
  for (const d of [-14, 16]) { ball(ctx, 6 + d, -8, 11, WHITE, { glossy: false, line: 1.2 }); dot(ctx, 6 + d + (near ? 3 : Math.sin(t * 0.7) * 4), -7, 5, INK); arc(ctx, 6 + d, -8, 15, 0, TAU, BRASS, 4); line(ctx, [[6 + d - 9, -15], [6 + d - 5, -19]], WHITE, 2.4); } line(ctx, [[6.5, -9], [8, -9]], BRASS, 4); arc(ctx, 7, 13, 12, 0.25, Math.PI - 0.25, INK, 3); ctx.restore();
  arc(ctx, 0, 0, 74, 0, TAU, rgba(WHITE, 0.95), 3.5); arc(ctx, 0, 0, 64, 2.4, 3.6, rgba(WHITE, 0.8), 6); gloss(ctx, -34, -40, 16, 0.9); for (let i = 0; i < 4; i++) { const k = (t * 0.4 + i / 4) % 1; arc(ctx, 38 + Math.sin(k * 9 + i) * 5, 10 - k * 58, 3 + i % 2, 0, TAU, rgba(WHITE, 0.8), 1.5); } if (near) words(ctx, 'Have we met?', 0, -90, 23, CANDY.cream, INK); ctx.restore();
}
/** Everything that only these places have. */
export function things(ctx, s, t, sees) {
  const m = s.map, p = s.me;
  if (m.look === 'spout') { const y = Math.max(9, Math.min(88, (Math.round(p.y / 9) * 9))), dy = Math.max(9, Math.min(87, p.y - 1.5)), x = 18 + Math.sin(t * 0.5) * 9; if (y) { ctx.save(); ctx.globalAlpha = 0.9; dragon(ctx, x * T, (dy - 1.8 + Math.sin(t * 1.7) * 0.5) * T, 1.55, t, { laugh: s.gleeful > s.t ? 1 : 0 }); ctx.restore(); } }
  for (const [x, y, w, h] of m.posts ?? []) if (sees(x, p.y)) box(ctx, x * T - 3, y * T - 2, w * T + 6, h * T + 6, 12, CANDY.bubblegum, 2.2);
  for (const [x, y, h] of m.membranes ?? []) if (sees(x, p.y) && y * T < (p.y + 16) * T && (y + h) * T > (p.y - 16) * T) membrane(ctx, x, y, h, t, s.tiles[(y + 1) * m.cols + x + 1] === '#' || s.tiles[(y + 1) * m.cols + x + 1] === ',');
  for (const { kind, block } of m.spans ?? []) if (block && sees(block[0], block[1] + 1)) crystalGate(ctx, block, GATE[kind], s.made[kind] ? Math.min(1, s.t - (s.madeAt[kind] ?? -9)) : 0);
  for (const [x, y, h] of m.bars ?? []) if (sees(x, y + 1)) crystalBars(ctx, x, y, h, t);
  for (const q of m.plates ?? []) if (sees(q.x + 1, q.y)) plate(ctx, q, s.made[q.kind], t);
  for (const [kind, x, y] of m.dew ?? []) if (sees(x, y)) dewdrop(ctx, kind, (x + 0.5) * T, y * T, t);
  (m.hoops ?? []).forEach((q, i) => { if (sees(q[0], q[1])) ring(ctx, q, i, t, p.hoop === i); });
  if (m.fishbowl && sees(...m.fishbowl)) fishbowl(ctx, m.fishbowl, t, Math.hypot(p.x - m.fishbowl[0], p.y - m.fishbowl[1]) < 6);
}
/** How big to draw you. */
export const sizeOf = (p) => (p.size > 0 ? 1.32 : p.size < 0 ? 0.52 : 1);

// ---- On the walls ----------------------------------------------------------------------------------------
const bubbles = (ctx, cols, rows, n, c, t, seesX) => { for (let i = 0; i < n; i++) { const x = hash(i, 1) * cols, y = (((hash(i, 2) - t * (0.006 + hash(i, 4) * 0.012)) % 1) + 1) % 1 * rows; if (!seesX(x)) continue; const r = 4 + hash(i, 3) * 17; arc(ctx, x * T, y * T, r, 0, TAU, rgba(c, 0.32), 1.8); arc(ctx, x * T, y * T, r * 0.7, 3.5, 4.5, rgba(WHITE, 0.4), 1.8); } };
function globWalls(ctx, t, seesX) {
  for (const [x, y, r, c] of [[26, 10, 170, CANDY.tangerine], [43, 18, 210, CANDY.bubblegum], [9, 24, 130, CANDY.lime], [59, 24, 150, CANDY.sky], [60, 9, 120, CANDY.lemon], [9, 10, 120, CANDY.mint]]) if (seesX(x) || seesX(x - 4) || seesX(x + 4)) { glow(ctx, x * T, y * T, r, c, 0.3); dot(ctx, x * T, y * T, r * 0.36, rgba(c, 0.2)); }
  bubbles(ctx, 68, 34, 70, WHITE, t, seesX);
  // Lights strung over the deep.
  for (let i = 0; i < 15; i++) { const x = 20.6 + i * 2.05, y = 5.3 + Math.sin(i / 14 * Math.PI * 3) ** 2 * 0.9; if (!seesX(x)) continue; if (i) { const q = 20.6 + (i - 1) * 2.05; line(ctx, [[q * T, (5.3 + Math.sin((i - 1) / 14 * Math.PI * 3) ** 2 * 0.9) * T], [x * T, y * T]], rgba(INK, 0.5), 2); } glow(ctx, x * T, y * T + 8, 40, SPRINKLES[i % SPRINKLES.length], 0.5); ball(ctx, x * T, y * T + 8, 7, SPRINKLES[i % SPRINKLES.length], { line: 1.1 }); }
}
function latticeWalls(ctx, t, seesX) {
  ctx.strokeStyle = rgba(CRYSTAL, 0.13); ctx.lineWidth = 3; ctx.beginPath(); for (let i = -14; i < 26; i++) { ctx.moveTo(i * 3 * T, 6 * T); ctx.lineTo((i * 3 + 34) * T, 40 * T); ctx.moveTo((i * 3 + 34) * T, 6 * T); ctx.lineTo(i * 3 * T, 40 * T); } ctx.stroke();
  for (const [y, xs] of [[40, [5, 13, 25, 33, 41, 51]], [30, [4, 10, 17, 29, 37]], [16, [3, 14, 24, 36, 46, 55]]]) for (const [i, x] of xs.entries()) if (seesX(x)) { const c = [CANDY.bubblegum, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape][(i + y) % 5]; ctx.save(); ctx.globalAlpha = 0.42; glow(ctx, x * T, (y - 1) * T, 100, c, 0.5); shard(ctx, x * T - 26, y * T, 28, 62, c, -9); shard(ctx, x * T + 26, y * T, 30, 74, c, 10); shard(ctx, x * T, y * T, 34, 118, c, 0); ctx.restore(); }
  // The Biggest Crystal, with everybody's names scratched on it.
  if (seesX(51) || seesX(57)) { ctx.save(); ctx.globalAlpha = 0.6; glow(ctx, 56.5 * T, 11 * T, 260, CANDY.gold, 0.5); shard(ctx, 56.7 * T, 16 * T, 170, 400, CANDY.gold, 0); ctx.restore(); }
  for (let i = 0; i < 26; i++) { const x = hash(i, 1) * 62, y = 8 + hash(i, 2) * 31; if (seesX(x)) sparkle(ctx, x * T, y * T, 6 + hash(i, 4) * 6, (t * 0.3 + hash(i, 3)) % 1, CRYSTAL); }
}
function spoutWalls(ctx, t, seesX) {
  // Painted china, and a great column of fizz up the middle.
  for (let r = 0; r < 12; r++) for (const x of [6, 30]) { const y = 11 + r * 7.4 + (x > 9 ? 3 : 0); if (!seesX(x)) continue; ctx.save(); ctx.translate(x * T, y * T); ctx.globalAlpha = 0.34; for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(i / 5 * TAU + r); oval(ctx, 0, -20, 11, 17, r % 2 ? CANDY.sky : CANDY.bubblegum, { glossy: false, line: 1.4 }); ctx.restore(); } ball(ctx, 0, 0, 10, CANDY.lemon, { line: 1.2 }); ctx.restore(); }
  const g = ctx.createLinearGradient(9 * T, 0, 27 * T, 0); g.addColorStop(0, rgba(CANDY.bubblegum, 0)); g.addColorStop(0.5, rgba(CANDY.bubblegum, 0.34)); g.addColorStop(1, rgba(CANDY.bubblegum, 0)); ctx.fillStyle = g; ctx.fillRect(9 * T, 4 * T, 18 * T, 88 * T);
  for (let i = 0; i < 90; i++) { const k = (hash(i, 1) + t * (0.05 + hash(i, 2) * 0.05)) % 1, x = 18 + (hash(i, 3) - 0.5) * 15 + Math.sin(t + i) * 0.4; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ball(ctx, x * T, (91 - k * 86) * T, 4 + hash(i, 4) * 12, mix(CANDY.bubblegum, WHITE, 0.45), { line: 1 }); } ctx.globalAlpha = 1;
}
export const DECO = { globs: globWalls, lattice: latticeWalls, spout: spoutWalls };

// ---- The end: out of the spout, and sideways through the sky ---------------------------------------------------
export function ending(ctx, s, wide, high, t) {
  const secs = s.outT ?? 9, k = Math.max(0.5, Math.min(wide / 900, high / 620)), cx = wide / 2, ease = (a, b) => { const q = Math.max(0, Math.min(1, (secs - a) / (b - a))); return q * q * (3 - 2 * q); };
  ctx.save(); ctx.globalAlpha = Math.min(1, secs * 2.5);
  const g = ctx.createLinearGradient(0, 0, 0, high); g.addColorStop(0, CANDY.sky); g.addColorStop(1, CANDY.cream); ctx.fillStyle = g; ctx.fillRect(0, 0, wide, high);
  for (let i = 0; i < 6; i++) { const x = (hash(i, 1) + 0.03 * secs) % 1 * wide, y = high * (0.1 + hash(i, 2) * 0.4); for (const [d, r] of [[-26, 18], [0, 26], [27, 17]]) dot(ctx, x + d * k, y, r * k, rgba(WHITE, 0.85)); }
  // The kitchen: a table, and the teapot on it.
  ctx.fillStyle = mix(CANDY.caramel, CANDY.peanut, 0.4); ctx.fillRect(0, high * 0.86, wide, high * 0.14); ctx.fillStyle = shade(CANDY.caramel, 0.25); ctx.fillRect(0, high * 0.86, wide, 4 * k);
  const px = cx - 220 * k, py = high * 0.86; ctx.save(); ctx.translate(px, py); ctx.scale(k * 1.15, k * 1.15); ctx.rotate(Math.sin(secs * 22) * 0.015 * (secs < 4 ? 1 : 0)); shadow(ctx, 0, 0, 120, 14, 0.3); arc(ctx, -112, -84, 40, 1.2, 5, shade(CHINA, 0.3), 19); arc(ctx, -112, -84, 40, 1.2, 5, CHINA, 14); poly(ctx, [[84, -62], [150, -154], [178, -150], [112, -28]], CHINA, 2.6); oval(ctx, 0, -82, 112, 82, CHINA, { line: 3 }); for (const [dx, dy] of [[-44, -86], [6, -66], [52, -92]]) { for (let i = 0; i < 5; i++) dot(ctx, dx + Math.cos(i * TAU / 5) * 11, dy + Math.sin(i * TAU / 5) * 11, 8, CANDY.sky); dot(ctx, dx, dy, 6, CANDY.lemon); } oval(ctx, 0, -158 - (secs > 0.8 ? 6 + Math.abs(Math.sin(secs * 11)) * 12 : 0), 52, 13, CHINA, { line: 2.4 }); ctx.restore();
  const sx = px + 188 * k, sy = py - 178 * k, up = ease(0.6, 3.2), side = ease(4.4, 7.2), x1 = cx + 40 * k, y1 = high * 0.3, tx = cx + 300 * k, ty = high * 0.32;
  if (secs > 0.5 && secs < 6) for (let i = 0; i < 40; i++) { const q = (hash(i, 1) + secs * 0.9) % 1; ctx.globalAlpha = (1 - q) * Math.min(1, 6 - secs); ball(ctx, sx + (x1 - sx) * q + (hash(i, 2) - 0.5) * 60 * k * q, sy + (y1 - sy) * q + q * q * 60 * k, (6 + hash(i, 3) * 14) * k, i % 3 ? WHITE : CANDY.bubblegum, { line: 1.3 }); } ctx.globalAlpha = Math.min(1, secs * 2.5);
  // A tear in the sky, with squared paper behind it.
  const open = ease(3.4, 4.6); if (open > 0) { ctx.save(); ctx.translate(tx, ty); ctx.scale(open * k, k); const edge = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, r = i % 2 ? 1 : 0.86; edge.push([Math.cos(a) * 92 * r, Math.sin(a) * 172 * r]); } poly(ctx, edge.map(([a, b]) => [a * 1.12, b * 1.07]), WHITE, 2); ctx.beginPath(); edge.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fillStyle = CANDY.cream; ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = rgba(CANDY.sky, 0.6); ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = -8; i < 9; i++) { ctx.moveTo(i * 22, -190); ctx.lineTo(i * 22, 190); ctx.moveTo(-190, i * 22); ctx.lineTo(190, i * 22); } ctx.stroke(); ctx.strokeStyle = rgba(INK, 0.7); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-10, 60, 22, 0, TAU); ctx.moveTo(-10, 82); ctx.lineTo(-10, 122); ctx.moveTo(-34, 90); ctx.lineTo(-10, 98); ctx.lineTo(16, 84); ctx.moveTo(-28, 152); ctx.lineTo(-10, 122); ctx.lineTo(8, 152); ctx.moveTo(-18, 56); ctx.lineTo(-18, 58); ctx.moveTo(-3, 56); ctx.lineTo(-3, 58); ctx.moveTo(-20, 68); ctx.quadraticCurveTo(-10, 76, 0, 68); ctx.stroke(); ctx.restore(); ctx.restore(); }
  // Up go the farmer and the dragon... and then sideways.
  const fx = sx + (x1 - sx) * up + (tx - x1) * side, fy = sy + (y1 - sy) * up + (ty - y1) * side + Math.sin(secs * 3) * 6 * k, thin = 1 - side * 0.82;
  if (secs > 0.6) { dragon(ctx, x1 - 130 * k - (1 - up) * 160 * k, y1 + 34 * k + (1 - up) * 210 * k + Math.sin(secs * 2) * 8 * k, 1.5 * k * Math.max(0.2, up), t, { laugh: secs < 4.4 ? 1 : 0 }); if (secs < 7.4) { ctx.save(); ctx.translate(fx, fy); ctx.rotate(side * 1.5 + (1 - up) * Math.sin(secs * 9) * 0.5); ctx.scale(thin, 1); drawFarmer(ctx, 0, 40 * k, 1.7 * k * (1 - side * 0.3), t, { dir: 1, action: 0.8 }); ctx.restore(); } }
  words(ctx, secs < 3.2 ? 'WHOOOOSH!' : secs < 4.8 ? 'Rrrrrrip!' : secs < 7 ? 'Wait... SIDEWAYS?' : 'Everything\'s gone... flat', cx, high * 0.13, Math.min(46 * k, wide / 14), CANDY.lemon, INK);
  if (secs > 8.2) { ctx.globalAlpha = Math.min(1, (secs - 8.2) * 1.4); ctx.fillStyle = CANDY.cream; ctx.fillRect(0, 0, wide, high); }
  ctx.restore();
}
