// Drawing for the Unfinished Margins' adventure levels (inkmaps.js): the sketchbook from the inside.
// T units to a tile, like nestfizz.js.
import { badger, drawDoodle } from './paperart.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, gloss, hash, litFill, mix, outline, oval, poly, rrect, shade, shadow, sparkle } from '../art/kit.js';
import { drawFarmer } from '../art/characters.js';

const TAU = Math.PI * 2, T = 48, WHITE = '#ffffff', INK = CANDY.licorice, PAPER = mix(CANDY.cream, WHITE, 0.6), PENCIL = mix(INK, CANDY.blueberry, 0.35), RUBBER = CANDY.bubblegum, STEEL = mix(EARTH.stone, CANDY.sky, 0.25), WOOD = mix(CANDY.peanut, CANDY.caramel, 0.25);
export const DAB = { cherry: CANDY.cherry, sky: CANDY.sky, lemon: CANDY.lemon };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, edge = 1.5) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const arc = (ctx, x, y, r, a, b, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r, a, b); ctx.stroke(); };
const dot = (ctx, x, y, r, c) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c; ctx.fill(); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const words = (ctx, text, x, y, n, c, edge) => { ctx.font = `800 ${n}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = n * 0.2; ctx.strokeText(text, x, y); } ctx.fillStyle = c; ctx.fillText(text, x, y); };
const ease = (k) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };

export const WALLS = { margin: PAPER, roofs: mix(CANDY.sky, WHITE, 0.62), canyon: mix(CANDY.strawberry, WHITE, 0.68), ruins: mix(EARTH.grassLight, WHITE, 0.3), stairs: mix(CANDY.grape, WHITE, 0.68) };
export const OUTSIDE = {
  margin: [mix(CANDY.sky, WHITE, 0.35), mix(CANDY.blueberry, CANDY.sky, 0.45), WHITE], roofs: [mix(CANDY.tangerine, WHITE, 0.35), mix(CANDY.strawberry, CANDY.tangerine, 0.4), CANDY.lemon],
  canyon: [mix(CANDY.strawberry, CANDY.peanut, 0.4), mix(CANDY.strawberry, CANDY.caramel, 0.5), WHITE], ruins: [EARTH.grass, EARTH.grassDark, EARTH.grassLight], stairs: [mix(CANDY.grape, WHITE, 0.2), mix(CANDY.grape, CANDY.blackberry, 0.4), CANDY.bubblegum],
};
/** What you hide in, in each place. */
export const HIDE = { margin: 'a crumpled page', roofs: 'a paper hat', canyon: 'a crumpled page', ruins: 'an old bush', stairs: 'a paint tin' };

// ---- Whoever's about -----------------------------------------------------------------------------------------
/** Sketch ants (bop one and it gets some colour), chalk hedgehogs (prickly!) and crayon bees having a nap. */
export function watcher(ctx, a, t) {
  const still = a.st === 'sleep' || ['dizzy', 'gummed', 'dance'].includes(a.st), kind = a.kind === 'guard' ? 'hedge' : a.kind === 'sleeper' ? ['crayr', 'crayy', 'crayb'][a.id % 3] : 'sketch', k = a.kind === 'guard' ? 2.1 : 2.3, up = still ? 0 : Math.abs(Math.sin(a.gait * 0.6)) * 3;
  ctx.save(); ctx.translate(0, -25 - up); ctx.scale(k, k); drawDoodle(ctx, 0, 0, a.dir < 0 ? Math.PI : 0, 12, kind, still ? 0 : t, { id: a.id, legs: 2, painted: a.st === 'dizzy' ? ['r', 'y', 'b'][a.id % 3] : a.kind === 'sleeper' ? kind.slice(-1) : null }); ctx.restore();
}
export function hideout(ctx, look, x, y, i, front) {
  if (!front) shadow(ctx, x, y - 1, 38, 7, 0.25);
  if (look === 'ruins') { ctx.fillStyle = EARTH.grassDark; ctx.fillRect(x - 40, y - 40, 80, 40); ctx.fillRect(x - 26, y - 62, 52, 24); ctx.fillStyle = EARTH.grass; ctx.fillRect(x - 32, y - 40, 32, 16); ctx.fillStyle = [CANDY.cherry, CANDY.lemon][i % 2]; for (const [dx, dy] of [[-20, -30], [14, -46], [20, -18]]) ctx.fillRect(x + dx, y + dy, 8, 8); return; }
  if (look === 'stairs') { const c = [CANDY.mint, CANDY.sky, CANDY.tangerine][i % 3]; box(ctx, x - 33, y - 66, 66, 66, 7, STEEL, 2.4); box(ctx, x - 33, y - 46, 66, 30, 0, c, 1.4); oval(ctx, x, y - 66, 33, 9, shade(c, 0.1), { line: 2 }); for (const [d, h] of [[-22, 20], [-6, 32], [17, 14]]) line(ctx, [[x + d, y - 62], [x + d, y - 62 + h]], c, 9); return; }
  if (look === 'roofs') { const c = [CANDY.lemon, CANDY.mint, CANDY.bubblegum][i % 3]; poly(ctx, [[x - 44, y], [x - 30, y - 24], [x, y - 82], [x + 30, y - 24], [x + 44, y]], c, 2.2); poly(ctx, [[x, y - 82], [x + 30, y - 24], [x + 44, y], [x, y]], shade(c, 0.13), 0); poly(ctx, [[x - 48, y], [x - 38, y - 24], [x + 38, y - 24], [x + 48, y]], mix(c, WHITE, 0.4), 2); return; }
  poly(ctx, [[x - 40, y], [x - 44, y - 26], [x - 24, y - 58], [x + 4, y - 70], [x + 34, y - 52], [x + 44, y - 20], [x + 38, y]], WHITE, 2.2); for (const q of [[[-44, -26], [-10, -34], [4, -70]], [[-10, -34], [14, -14], [44, -20]], [[14, -14], [6, 0]], [[-10, -34], [-24, 0]], [[14, -14], [34, -52]]]) line(ctx, q.map(([a, b]) => [x + a, y + b]), rgba(PENCIL, 0.35), 2);
}

// ---- Things to stand on ---------------------------------------------------------------------------------------
export function shelf(ctx, look, x, y, w, i) {
  const px = x * T, py = y * T, wide = w * T;
  if (look === 'ruins') { for (let k = 0; k < w; k++) { ctx.fillStyle = k % 2 ? WOOD : mix(WOOD, WHITE, 0.25); ctx.fillRect(px + k * T, py, T, 16); ctx.fillStyle = shade(WOOD, 0.3); ctx.fillRect(px + k * T, py + 12, T, 4); } return; }
  if (look === 'roofs') { const c = [CANDY.cherry, CANDY.mint, CANDY.sky, CANDY.lemon][i % 4]; for (let k = 0; k < w * 2; k++) poly(ctx, [[px + k * T / 2, py + 4], [px + (k + 1) * T / 2, py + 4], [px + (k + 0.5) * T / 2, py + 19]], k % 2 ? WHITE : c, 1.1); box(ctx, px, py - 2, wide, 9, 2, mix(c, WHITE, 0.55), 1.7); return; }
  if (look === 'stairs' && w > 6) { box(ctx, px, py - 2, wide, 16, 3, WOOD, 2); for (let k = 1; k < w; k += 3) line(ctx, [[px + k * T, py + 1], [px + k * T, py + 11]], shade(WOOD, 0.25), 2); return; }
  // A pencil, lying on its side.
  const c = [CANDY.lemon, CANDY.mint, CANDY.tangerine, CANDY.sky][i % 4]; box(ctx, px + 9, py - 2, wide - 33, 14, 1.5, c, 1.8); line(ctx, [[px + 12, py + 3], [px + wide - 26, py + 3]], rgba(WHITE, 0.55), 2.4); line(ctx, [[px + 12, py + 8], [px + wide - 26, py + 8]], shade(c, 0.18), 1.6);
  box(ctx, px + 1, py - 2, 10, 14, 4, RUBBER, 1.6); poly(ctx, [[px + wide - 24, py - 2], [px + wide - 2, py + 5], [px + wide - 24, py + 12]], mix(WOOD, WHITE, 0.4), 1.6); poly(ctx, [[px + wide - 9, py + 2.8], [px + wide - 2, py + 5], [px + wide - 9, py + 7.2]], INK, 0);
}
/** A paper crane, going to and fro. */
export function mover(ctx, x, y, w, i, t, dir) {
  const f = Math.sin(t * 5 + i) * 26, c = i % 2 ? CANDY.sky : CANDY.bubblegum; ctx.save(); ctx.translate(x, y + 8); ctx.scale(dir, 1);
  poly(ctx, [[-20, 4], [-78, -22], [-44, 20]], shade(c, 0.12), 2); poly(ctx, [[-24, 6], [-14, -22 - f], [26, 8]], shade(c, 0.05), 2); poly(ctx, [[-w / 2, -7], [-10, 26], [30, 26], [w / 2, -7]], mix(c, WHITE, 0.4), 2.2); line(ctx, [[-w / 2, -7], [w / 2, -7]], WHITE, 4); poly(ctx, [[22, 12], [68, -40], [46, 14]], c, 2); poly(ctx, [[68, -40], [96, -28], [64, -24]], CANDY.lemon, 1.8); dot(ctx, 71, -32, 3.2, INK); ctx.restore();
}
/** The end of a spiral binding: BOING. */
export function spiral(ctx, x, y, t, squash) {
  const s = squash * 0.5; shadow(ctx, x, y - 1, 30, 6, 0.3); ctx.save(); ctx.translate(x, y); ctx.scale(1 + s * 0.4, 1 - s); for (const [w, c] of [[11, shade(STEEL, 0.45)], [7, mix(STEEL, WHITE, 0.35)]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 50; i++) { const a = i / 50 * TAU * 3; ctx.lineTo(Math.cos(a) * 24, -6 - i * 0.62 + Math.sin(a) * 6); } ctx.stroke(); } box(ctx, -27, -48, 54, 10, 5, CANDY.cherry, 1.8); ctx.restore();
}
/** A paint jar, full to the top. Or it was. */
export function jar(ctx, q, made, t, squash) {
  const x = q.x * T, y = q.y * T, c = DAB[q.kind], s = squash * 0.35; shadow(ctx, x, y - 1, 32, 6, 0.3); if (!made) glow(ctx, x, y - 26, 84, c, 0.45); ctx.save(); ctx.translate(x, y); ctx.scale(1 + s, 1 - s);
  rrect(ctx, -26, -44, 52, 44, 9); ctx.fillStyle = rgba(WHITE, 0.85); ctx.fill(); rrect(ctx, -22, made ? -10 : -38, 44, made ? 7 : 35, 6); ctx.fillStyle = litFill(ctx, -8, -30, 36, c); ctx.fill(); rrect(ctx, -26, -44, 52, 44, 9); outline(ctx, STEEL, 2.4); box(ctx, -28, -52, 56, 11, 4, made ? STEEL : c, 2); gloss(ctx, -13, -28, 9, 0.85); for (const d of [-7, 7]) dot(ctx, d, -21, 2.8, INK); arc(ctx, 0, -17, 5, 0.3, Math.PI - 0.3, INK, 2.2); ctx.restore();
  if (!made) { const b = Math.abs(Math.sin(t * 4)) * 7; poly(ctx, [[x - 11, y - 82 - b], [x + 11, y - 82 - b], [x, y - 66 - b]], c, 1.8); }
}
export function shaving(ctx, b, t) { // (a curl off a pencil sharpener, or a blob of paint)
  const x = b.x * T, y = b.y * T, a = b.d * 1.6 * Math.sign(b.dx || 1); shadow(ctx, x, y - 1, 24, 5, 0.25);
  if (b.kind === 'blob') { const c = [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.mint][((b.n % 4) + 4) % 4], q = Math.sin(t * 7 + b.n) * 3; ctx.beginPath(); ctx.ellipse(x, y - 20, 25 + q, 21 - q, 0, 0, TAU); ctx.fillStyle = litFill(ctx, x - 6, y - 26, 28, c); ctx.fill(); outline(ctx, c, 2); gloss(ctx, x - 9, y - 28, 8, 0.9); for (const d of [-6, 6]) dot(ctx, x + d, y - 20, 2.8, INK); arc(ctx, x, y - 16, 5, 0.3, Math.PI - 0.3, INK, 2); return; }
  ctx.save(); ctx.translate(x, y - 22); ctx.rotate(a); for (const [w, c] of [[13, shade(WOOD, 0.35)], [9, mix(WOOD, WHITE, 0.3)]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 26; i++) { const k = i / 26 * TAU * 1.4; ctx.lineTo(Math.cos(k) * (6 + i * 0.55), Math.sin(k) * (6 + i * 0.55)); } ctx.stroke(); } for (let i = 0; i < 7; i++) { const k = i / 7 * TAU; dot(ctx, Math.cos(k) * 22, Math.sin(k) * 22, 4, [CANDY.cherry, CANDY.lemon][i % 2]); } ctx.restore();
}

// ---- What's in each map -------------------------------------------------------------------------------------------
/** A platform that's only an outline, till it's painted. */
function blank(ctx, [x, y, w], c, k, t) {
  const px = x * T, py = y * T, wide = w * T; if (k <= 0) { rrect(ctx, px + 2, py - 2, wide - 4, 16, 6); ctx.fillStyle = rgba(WHITE, 0.6); ctx.fill(); ctx.setLineDash([9, 7]); ctx.strokeStyle = rgba(mix(c, PENCIL, 0.35), 0.95); ctx.lineWidth = 2.6; ctx.stroke(); ctx.setLineDash([]); return; }
  box(ctx, px + 2, py - 2, (wide - 4) * k, 16, 6, c, 2); line(ctx, [[px + 10, py + 3], [px + 6 + (wide - 18) * k, py + 3]], rgba(WHITE, 0.6), 3); if (k > 0.9) for (let i = 0; i < w; i++) { const h = 7 + hash(x + i, y) * 13; line(ctx, [[px + (i + 0.35) * T, py + 13], [px + (i + 0.35) * T, py + 13 + h]], c, 7); }
}
/** A wall of paper, standing up, on its way over, or lying down flat. */
function paperWall(ctx, [x, y, , h], k) {
  const hx = (x + 1) * T, hy = (y + h) * T, c = CANDY.mint; ctx.save(); ctx.translate(hx, hy); ctx.rotate(ease(k * 1.3) * Math.PI / 2); const long = h * T; poly(ctx, [[-T * 0.8, 0], [-T * 0.8, -long], [0, -long + 6], [0, 0]], mix(c, WHITE, 0.45), 2.4); poly(ctx, [[-T * 0.8, 0], [-T * 0.35, 0], [-T * 0.35, -long + 3], [-T * 0.8, -long]], mix(c, WHITE, 0.7), 0); for (let i = 1; i < h; i++) line(ctx, [[-T * 0.76, -i * T], [-3, -i * T + 3]], rgba(CANDY.sky, 0.6), 2); ctx.restore();
}
function paperStep(ctx, [x, y, w], k, i) { const px = x * T, py = y * T, wide = w * T, c = [CANDY.bubblegum, CANDY.lemon, CANDY.sky][i % 3], q = ease(k * 2); if (q <= 0) { poly(ctx, [[px + 8, py + 6], [px + wide - 8, py + 6], [px + wide / 2, py + 14]], mix(c, WHITE, 0.6), 1.4); return; } poly(ctx, [[px, py - 1], [px + wide, py - 1], [px + wide * 0.75, py + 34 * q], [px + wide * 0.25, py + 34 * q]], mix(c, WHITE, 0.25), 2); poly(ctx, [[px, py - 1], [px + wide / 2, py - 1], [px + wide * 0.25, py + 34 * q]], mix(c, WHITE, 0.5), 0); line(ctx, [[px + 2, py - 1], [px + wide - 2, py - 1]], WHITE, 4); }
function crease(ctx, q, made, t) { const x = q.x * T, y = q.y * T, w = q.w * T; ctx.setLineDash([9, 7]); ctx.lineDashOffset = made ? 0 : -t * 16; line(ctx, [[x, y - 4], [x + w, y - 4]], made ? rgba(PENCIL, 0.5) : CANDY.cherry, 6); ctx.setLineDash([]); ctx.lineDashOffset = 0; if (made) return; glow(ctx, x + w / 2, y - 12, 74, CANDY.cherry, 0.35); const b = Math.abs(Math.sin(t * 4)) * 8; poly(ctx, [[x + w / 2 - 14, y - 44 + b], [x + w / 2 + 14, y - 44 + b], [x + w / 2, y - 26 + b]], CANDY.cherry, 1.8); words(ctx, 'FOLD', x + w / 2, y - 50 + b, 17, WHITE, INK); }
function ruler(ctx, [x, y, w, side], here) {
  const px = x * T, py = y * T, wide = w * T, bend = here ? 10 : 0; ctx.save(); if (side < 0) { ctx.translate(px * 2 + wide, 0); ctx.scale(-1, 1); } ctx.beginPath(); ctx.moveTo(px - 4, py - 3); ctx.quadraticCurveTo(px + wide * 0.6, py - 3, px + wide, py - 3 + bend); ctx.lineTo(px + wide, py + 17 + bend); ctx.quadraticCurveTo(px + wide * 0.6, py + 17, px - 4, py + 17); ctx.closePath(); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 2.4);
  for (let i = 1; i < w * 4; i++) { const k = i / (w * 4); line(ctx, [[px + k * wide, py - 1 + bend * k * k], [px + k * wide, py + (i % 4 ? 5 : 10) + bend * k * k]], INK, 1.8); } box(ctx, px - 8, py - 13, 20, 40, 4, STEEL, 2); ctx.restore(); if (here) { const tip = side > 0 ? px + wide - 12 : px + 12; sparkle(ctx, tip, py - 18, 10, 0.5, WHITE); }
}
/** The giant rubber, and all it leaves behind: clean white paper. */
function rubber(ctx, c, q, t) {
  const dir = Math.sign(c.to - c.from), out = q.end / 1.4, x = (q.x - dir * out * 5) * T, top = c.top * T, floor = c.floor * T, high = floor - top, back = (c.from - dir * 6) * T; ctx.save(); ctx.globalAlpha = (1 - out) * 0.85; ctx.fillStyle = WHITE; ctx.fillRect(Math.min(back, x), top, Math.abs(x - back), high); ctx.restore();
  ctx.save(); ctx.globalAlpha = Math.min(1, (1 - out) * 2); ctx.translate(x, floor); ctx.scale(dir, 1); const w = Math.sin(t * 13) * 6; ctx.translate(-150, 0); box(ctx, -170, -high * 0.9 + w * 0.5, 320, high * 0.9, 46, RUBBER, 4); box(ctx, -170, -high * 0.9 + w * 0.5, 170, high * 0.9, 30, CANDY.blueberry, 3); for (const d of [0.24, 0.36]) ctx.fillStyle = WHITE, ctx.fillRect(-168, -high * d * 2 + w * 0.5, 166, 15); ctx.save(); ctx.translate(-86, -high * 0.24); ctx.scale(dir, 1); words(ctx, 'OOPS', 0, 0, 44, WHITE, INK); ctx.restore();
  for (const d of [52, 108]) { ball(ctx, d, -high * 0.56 + w, 23, WHITE, { glossy: false, line: 2.4 }); dot(ctx, d + 7, -high * 0.55 + w, 10, INK); dot(ctx, d + 4, -high * 0.58 + w, 3.4, WHITE); } ctx.beginPath(); ctx.arc(80, -high * 0.36 + w, 19, 0.1, Math.PI - 0.1); ctx.closePath(); ctx.fillStyle = CANDY.berryRed; ctx.fill(); outline(ctx, RUBBER, 2.6); for (const d of [26, 132]) dot(ctx, d, -high * 0.4 + w, 10, rgba(CANDY.cherry, 0.35));
  for (let i = 0; i < 16; i++) { const k = (t * 1.8 + i / 16) % 1, up = Math.sin(k * Math.PI) * (40 + hash(i, 3) * 90); oval(ctx, 150 - k * 220 * hash(i, 4), -up, 10, 5, shade(RUBBER, 0.12), { line: 1.4, rot: i + t * 5 }); } ctx.restore();
}
function swap(ctx, [x, y, w, odd], on, t) {
  for (let k = 0; k < w; k++) { const px = (x + k) * T, py = y * T, c = odd ? CANDY.cherry : CANDY.blueberry; if (on) { if (odd) { ctx.fillStyle = c; ctx.fillRect(px, py, T, 24); ctx.fillStyle = mix(c, WHITE, 0.45); ctx.fillRect(px, py, T, 6); ctx.fillStyle = shade(c, 0.35); ctx.fillRect(px, py + 18, T, 6); ctx.fillRect(px + T - 5, py, 5, 24); } else box(ctx, px + 1, py - 1, T - 2, 24, 8, c, 2), gloss(ctx, px + 14, py + 6, 8, 0.8); } else { ctx.setLineDash([6, 6]); ctx.strokeStyle = rgba(c, 0.75); ctx.lineWidth = 2.6; ctx.strokeRect(px + 3, py + 2, T - 6, 19); ctx.setLineDash([]); } }
}
function dryer(ctx, q, made, t) {
  const x = q.x * T, y = q.y * T, c = DAB[q.kind], j = made ? Math.sin(t * 40) * 1.5 : Math.sin(t * 2.4) * 3; line(ctx, [[x, y - 54], [x + 20, y - 92], [x - 8, y - 130], [x + 6, y - 190]], shade(c, 0.35), 5); glow(ctx, x, y - 26, 80, c, made ? 0.5 : 0.35); ctx.save(); ctx.translate(x + j, y - 28); box(ctx, -9, -34, 18, 24, 5, shade(c, 0.15), 2); oval(ctx, 0, 0, 30, 25, c, { line: 2.4 }); box(ctx, 22, -13, 22, 26, 5, STEEL, 2); for (const d of [-9, 5]) dot(ctx, d, -3, 3.2, INK); arc(ctx, -2, 3, 6, 0.2, Math.PI - 0.2, INK, 2.4); ctx.restore();
  if (made) for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i / 4) % 1; line(ctx, [[x + 48 + k * 60, y - 38 + i * 7], [x + 66 + k * 60, y - 38 + i * 7]], rgba(WHITE, 1 - k), 4); } else { const b = Math.abs(Math.sin(t * 4)) * 7; poly(ctx, [[x - 12, y + 24 + b], [x + 12, y + 24 + b], [x, y + 8 + b]], c, 1.8); }
}
/** Paint pouring down a wall: runny and shining, or dry and still. */
function fall(ctx, [x, y, w, h, kind], k, t) {
  const px = x * T, py = y * T, wide = w * T, high = h * T, cs = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape, CANDY.bubblegum], go = k > 0 ? 0 : t, n = w * 2; ctx.save(); ctx.globalAlpha = k > 0 ? 0.42 : 0.78;
  for (let i = 0; i < n; i++) { const c = cs[(i + Math.floor(x)) % 7]; ctx.beginPath(); ctx.moveTo(px + i * wide / n, py); for (let q = 0; q <= 12; q++) ctx.lineTo(px + i * wide / n + Math.sin(q * 0.8 + i - go * 3) * 4, py + q * high / 12); for (let q = 12; q >= 0; q--) ctx.lineTo(px + (i + 1) * wide / n + Math.sin(q * 0.8 + i + 1 - go * 3) * 4, py + q * high / 12); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
  if (k <= 0) for (let i = 0; i < 26; i++) { const q = (hash(i, 1) + t * (0.35 + hash(i, 2) * 0.3)) % 1; line(ctx, [[px + hash(i, 3) * wide, py + q * high * 0.93], [px + hash(i, 3) * wide, py + q * high * 0.93 + 34]], rgba(WHITE, 0.65), 4); } ctx.restore(); if (k <= 0) for (let i = 0; i < 7; i++) dot(ctx, px + (i + 0.5) * wide / 7, py + high - 4 - Math.abs(Math.sin(t * 5 + i)) * 8, 9, cs[i]); return kind;
}
/** Mumbles, on a yellow sticky-note, drawn by somebody very small. */
function note(ctx, [nx, ny], t, near) {
  const x = nx * T, y = ny * T; ctx.save(); ctx.translate(x, y - 70); ctx.rotate(-0.06 + (near ? Math.sin(t * 5) * 0.03 : 0)); shadow(ctx, 4, 82, 78, 8, 0.2); ctx.fillStyle = CANDY.lemon; ctx.fillRect(-80, -76, 160, 152); ctx.fillStyle = shade(CANDY.lemon, 0.12); ctx.fillRect(-80, -76, 160, 24); outline(ctx, CANDY.lemon, 0); const P = 10, c = CANDY.grape, px = (a, b, w, h, k) => { ctx.fillStyle = k; ctx.fillRect(a * P, b * P, w * P, h * P); }; px(-4, -3, 8, 7, c); px(-5, -2, 10, 5, c); px(-7, -2, 2, 2, c); px(-7, 2, 2, 2, c); px(-3, -2, 2, 2, WHITE); px(1, -2, 2, 2, WHITE); px(near ? -2 : -3, -1, 1, 1, INK); px(near ? 2 : 1, -1, 1, 1, INK); px(-3, 1, 1, 1, INK); px(-2, 2, 4, 1, INK); px(2, 1, 1, 1, INK); px(-4, 4, 1, 1, c); px(3, 4, 1, 1, c); ctx.restore(); if (near) words(ctx, 'I\'M VERSION ONE!', x, y - 158, 22, CANDY.cream, INK);
}
/** Something solid, standing in the room: a paper house, a pad of sticky-notes, or a wall of old bricks. */
function post(ctx, look, [x, y, w, h], i) {
  const px = x * T, py = y * T, wide = w * T, high = h * T;
  if (look === 'ruins') { for (let r = 0; r < h * 2; r++) for (let c = 0; c < w; c++) { ctx.fillStyle = (r + c) % 2 ? CANDY.tangerine : shade(CANDY.tangerine, 0.12); ctx.fillRect(px + c * T, py + r * T / 2, T, T / 2); ctx.fillStyle = shade(CANDY.tangerine, 0.35); ctx.fillRect(px + c * T, py + r * T / 2 + T / 2 - 4, T, 4); } return; }
  if (look === 'canyon') { const c = [CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.tangerine][i % 4]; for (let q = h * 4 - 1; q >= 0; q--) box(ctx, px + (hash(q, i) - 0.5) * 3, py + q * T / 4, wide, T / 4, 1.5, q % 2 ? c : mix(c, WHITE, 0.35), 1.4); for (const d of [-6, 6]) dot(ctx, px + wide / 2 + d, py + 8, 2.6, INK); return; }
  const c = [CANDY.bubblegum, CANDY.lemon, CANDY.mint, CANDY.tangerine, CANDY.grape][i % 5]; ctx.fillStyle = mix(c, WHITE, 0.5); ctx.fillRect(px, py, wide, high); ctx.fillStyle = mix(c, WHITE, 0.32); ctx.fillRect(px + wide * 0.62, py, wide * 0.38, high); line(ctx, [[px + wide * 0.62, py], [px + wide * 0.62, py + high]], shade(c, 0.12), 2); ctx.strokeStyle = shade(c, 0.35); ctx.lineWidth = 2.6; ctx.strokeRect(px, py, wide, high);
  for (let r = 1; r < h - 1; r += 2) for (let q = 1; q < w - 1; q += 2) { const lit = hash(q + x, r, 3) > 0.4; box(ctx, (x + q) * T, (y + r) * T, T, T * 1.1, 3, lit ? CANDY.lemon : CANDY.sky, 1.8); line(ctx, [[(x + q + 0.5) * T, (y + r) * T], [(x + q + 0.5) * T, (y + r + 1.1) * T]], WHITE, 3); }
  for (let q = 0; q < w; q++) { ctx.beginPath(); ctx.arc((x + q + 0.5) * T, py + 9, T / 2, 0, Math.PI); ctx.closePath(); ctx.fillStyle = q % 2 ? WHITE : c; ctx.fill(); outline(ctx, c, 1.4); } box(ctx, px - 4, py - 3, wide + 8, 14, 3, c, 2.2);
}
export function things(ctx, s, t, sees) {
  const m = s.map, p = s.me, since = (kind) => (s.made[kind] ? Math.max(0.001, s.t - (s.madeAt[kind] ?? -9)) : 0), near = ([x, y, w = 1]) => sees(x, y) || sees(x + w, y) || sees(x + w / 2, y);
  (m.posts ?? []).forEach((q, i) => { if (sees(q[0], p.y) || sees(q[0] + q[2], p.y) || sees(q[0] + q[2] / 2, p.y)) post(ctx, m.look, q, i); });
  for (const q of m.falls ?? []) if (sees(q[0], p.y) || sees(q[0] + q[2], p.y)) fall(ctx, q, since(q[4]), t);
  for (const [x, y, w] of m.slick ?? []) for (let c = x; c < x + w; c++) if (sees(c, y)) { const k = [CANDY.cherry, CANDY.lemon, CANDY.sky, CANDY.mint, CANDY.bubblegum][Math.floor(hash(c >> 1, y) * 5)]; ctx.fillStyle = rgba(k, 0.9); ctx.beginPath(); ctx.ellipse((c + 0.5) * T, y * T, T * 0.72, 5.5, 0, 0, TAU); ctx.fill(); line(ctx, [[c * T + 8, y * T - 2], [c * T + 24, y * T - 2]], rgba(WHITE, 0.7), 2.4); if (hash(c, y, 2) > 0.6) line(ctx, [[c * T + 22, y * T + 10], [c * T + 22, y * T + 18 + hash(c, y) * 20]], k, 6); }
  (m.spans ?? []).forEach((q, i) => { const k = since(q.kind); if (q.shelf && near(q.shelf)) { if (m.look === 'roofs') { if (!['bridge', 'hat'].includes(q.kind)) paperStep(ctx, q.shelf, k, i); } else blank(ctx, q.shelf, DAB[q.kind], Math.min(1, k * 1.6), t); } if (q.block && (sees(q.block[0], p.y) || sees(q.block[0] + 3, p.y))) paperWall(ctx, q.block, k); });
  for (const q of m.creases ?? []) if (sees(q.x, q.y)) crease(ctx, q, s.made[q.kind], t);
  for (const q of m.rulers ?? []) if (near(q)) ruler(ctx, q, p.ground && p.y === q[1] && p.x > q[0] && p.x < q[0] + q[2]);
  for (const q of m.swaps ?? []) if (near(q)) swap(ctx, q, Boolean(q[3]) === Boolean(p.odd), t);
  for (const q of m.dryers ?? []) if (sees(q.x, q.y)) dryer(ctx, q, s.made[q.kind], t);
  if (m.note && sees(...m.note)) note(ctx, m.note, t, Math.hypot(p.x - m.note[0], p.y - m.note[1]) < 5);
  (m.chases ?? []).forEach((c, i) => { if (s.rubbers?.[i]) rubber(ctx, c, s.rubbers[i], t); else if (sees(c.from, c.floor)) { ctx.setLineDash([10, 9]); line(ctx, [[c.from * T, (c.floor - 4) * T], [c.from * T, c.floor * T]], rgba(RUBBER, 0.8), 5); ctx.setLineDash([]); } });
}

// ---- On the walls ------------------------------------------------------------------------------------------------------
const grid = (ctx, cols, rows, seesX, c = CANDY.sky, a = 0.4) => { ctx.strokeStyle = rgba(c, a); ctx.lineWidth = 1.6; ctx.beginPath(); for (let x = 0; x <= cols * 2; x++) if (seesX(x / 2)) { ctx.moveTo(x * T / 2, 0); ctx.lineTo(x * T / 2, rows * T); } for (let y = 0; y <= rows * 2; y++) { ctx.moveTo(0, y * T / 2); ctx.lineTo(cols * T, y * T / 2); } ctx.stroke(); };
const sketch = (ctx, i, x, y, k = 1) => { // little drawings somebody never finished
  ctx.save(); ctx.translate(x * T, y * T); ctx.scale(k, k); ctx.globalAlpha = 0.34; const c = PENCIL, w = 3.4;
  if (i % 6 === 0) { line(ctx, [[-50, 0], [-50, -50], [0, -92], [50, -50], [50, 0], [-50, 0]], c, w); line(ctx, [[-14, 0], [-14, -30], [14, -30], [14, 0]], c, w); arc(ctx, 32, -66, 9, 0, TAU, c, w); } else if (i % 6 === 1) { arc(ctx, 0, -70, 30, 0, TAU, c, w); for (let q = 0; q < 10; q++) line(ctx, [[Math.cos(q * 0.63) * 38, -70 + Math.sin(q * 0.63) * 38], [Math.cos(q * 0.63) * 54, -70 + Math.sin(q * 0.63) * 54]], c, w); arc(ctx, 0, -66, 13, 0.3, 2.84, c, w); } else if (i % 6 === 2) { arc(ctx, 0, -88, 17, 0, TAU, c, w); line(ctx, [[0, -70], [0, -28]], c, w); line(ctx, [[-28, -46], [0, -60], [28, -72]], c, w); line(ctx, [[-18, 0], [0, -28], [18, 0]], c, w); } else if (i % 6 === 3) { for (let q = 0; q < 6; q++) arc(ctx, Math.cos(q * 1.047) * 24, -76 + Math.sin(q * 1.047) * 24, 13, 0, TAU, c, w); arc(ctx, 0, -76, 11, 0, TAU, c, w); line(ctx, [[0, -40], [0, 0]], c, w); } else if (i % 6 === 4) { line(ctx, [[-60, -14], [40, -14], [56, -44], [-60, -44], [-60, -14]], c, w); arc(ctx, -34, -8, 13, 0, TAU, c, w); arc(ctx, 24, -8, 13, 0, TAU, c, w); line(ctx, [[-14, -44], [-14, -76], [26, -76], [36, -44]], c, w); } else { ctx.beginPath(); for (let q = 0; q < 60; q++) ctx.lineTo(Math.cos(q * 0.5) * q * 0.75, -48 + Math.sin(q * 0.5) * q * 0.75); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); } ctx.restore();
};
function marginWalls(ctx, t, seesX) {
  grid(ctx, 62, 36, seesX); if (seesX(16.4)) { line(ctx, [[16.4 * T, 8 * T], [16.4 * T, 34 * T]], rgba(CANDY.cherry, 0.7), 5); line(ctx, [[16.7 * T, 8 * T], [16.7 * T, 34 * T]], rgba(CANDY.cherry, 0.4), 2.5); } for (const [i, [x, y]] of [[6, 27], [13, 15], [27, 24], [34, 31.6], [39, 19], [51, 31.8], [57, 16], [21, 19.5], [30, 14]].entries()) if (seesX(x)) sketch(ctx, i, x, y, 1.1);
  for (let r = 9; r < 34; r += 1.4) if (seesX(2.2)) { dot(ctx, 2.75 * T, r * T, 9, rgba(INK, 0.5)); for (const [w, c] of [[9, shade(STEEL, 0.4)], [5.5, mix(STEEL, WHITE, 0.5)]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(2.1 * T, r * T, 32, 11, 0, -0.2, Math.PI + 0.6); ctx.stroke(); } }
  // Paperclips, hanging in a chain.
  for (const x of [45, 48.5, 56]) if (seesX(x)) for (let i = 0; i < 3; i++) { const px = x * T + Math.sin(t * 1.2 + i * 0.6 + x) * (i + 1) * 3, py = 25 * T + i * 40, c = [CANDY.cherry, CANDY.blueberry, CANDY.mint][(i + Math.floor(x)) % 3]; line(ctx, [[px - 9, py + 36], [px - 9, py + 2], [px + 9, py + 2], [px + 9, py + 44], [px - 3, py + 44], [px - 3, py + 14]], c, 4.5); }
}
function roofWalls(ctx, t, seesX) {
  grid(ctx, 80, 34, seesX, WHITE, 0.4); if (seesX(66) || seesX(58)) { dot(ctx, 60 * T, 9 * T, 92, rgba(CANDY.lemon, 0.8)); arc(ctx, 60 * T, 9 * T, 92, 0, TAU, shade(CANDY.lemon, 0.25), 3); }
  for (let i = 0; i < 9; i++) { const x = (hash(i, 1) * 80 + t * 0.12) % 80, y = 5.5 + hash(i, 2) * 9; if (seesX(x)) { poly(ctx, [[x * T - 74, y * T + 20], [x * T - 44, y * T - 16], [x * T - 8, y * T - 4], [x * T + 20, y * T - 32], [x * T + 52, y * T - 2], [x * T + 82, y * T + 20]], WHITE, 1.6); } }
  // Folded hills, and a town of paper far away.
  for (let i = 0; i < 16; i++) { const x = i * 5.4, h = 5 + hash(i, 4) * 5, c = [CANDY.mint, CANDY.sky, CANDY.grape][i % 3]; if (!seesX(x) && !seesX(x + 4) && !seesX(x - 4)) continue; ctx.globalAlpha = 0.55; poly(ctx, [[(x - 4) * T, 30 * T], [x * T, (30 - h * 1.6) * T], [(x + 4) * T, 30 * T]], mix(c, WHITE, 0.5), 1.6); poly(ctx, [[x * T, (30 - h * 1.6) * T], [(x + 4) * T, 30 * T], [(x + 0.7) * T, 30 * T]], mix(c, WHITE, 0.3), 0); ctx.globalAlpha = 1; }
  for (let i = 0; i < 22; i++) { const x = 1.5 + i * 3.7, h = 2.6 + hash(i, 9) * 4; if (!seesX(x) && !seesX(x + 2)) continue; ctx.globalAlpha = 0.6; const c = [CANDY.bubblegum, CANDY.lemon, CANDY.tangerine, CANDY.mint][i % 4]; ctx.fillStyle = mix(c, WHITE, 0.45); ctx.fillRect(x * T, (30 - h) * T, 2.3 * T, h * T); poly(ctx, [[(x - 0.3) * T, (30 - h) * T], [(x + 1.15) * T, (28.8 - h) * T], [(x + 2.6) * T, (30 - h) * T]], c, 1.6); for (let r = 0; r < h - 1; r++) for (const d of [0.4, 1.4]) { ctx.fillStyle = CANDY.lemon; ctx.fillRect((x + d) * T, (30.4 - h + r) * T, 22, 24); } ctx.globalAlpha = 1; }
}
function canyonWalls(ctx, t, seesX) {
  grid(ctx, 84, 44, seesX, CANDY.strawberry, 0.35); for (let i = 0; i < 30; i++) { const x = 4 + hash(i, 1) * 76, y = [12, 26, 40][i % 3] - 0.1; if (seesX(x)) sketch(ctx, i, x, y, 1.15); }
  for (let i = 0; i < 40; i++) { const x = hash(i, 5) * 82, y = [4.4, 18.4, 32.4][i % 3] + hash(i, 6) * 6; if (!seesX(x)) continue; line(ctx, [[x * T, y * T], [x * T + 80 + hash(i, 7) * 90, y * T + 8]], rgba(WHITE, 0.75), 14 + hash(i, 8) * 16); }
}
function ruinWalls(ctx, t, seesX) {
  for (let c = 0; c < 30; c++) if (seesX(c * 2)) for (let r = 0; r < 20; r++) if ((c + r) % 2) { ctx.fillStyle = rgba(EARTH.grass, 0.14); ctx.fillRect(c * 2 * T, r * 2 * T, 2 * T, 2 * T); }
  // The first farm of all: flat colours, square corners. Each one's in a gold frame.
  const frame = (x, y, w, h, sky, draw) => { if (!seesX(x) && !seesX(x + w)) return; const px = x * T, py = y * T; box(ctx, px - 12, py - 12, w * T + 24, h * T + 24, 4, CANDY.gold, 3); ctx.fillStyle = sky; ctx.fillRect(px, py, w * T, h * T); ctx.fillStyle = EARTH.grassLight; ctx.fillRect(px, py + h * T * 0.62, w * T, h * T * 0.38); ctx.save(); ctx.translate(px, py); draw((a, b, c, d, k) => { ctx.fillStyle = k; ctx.fillRect(a * 8, b * 8, c * 8, d * 8); }); ctx.restore(); };
  const barn = (q) => { q(4, 5, 8, 8, CANDY.cherry); q(5, 3, 6, 2, CANDY.berryRed); q(7, 9, 2, 4, WHITE); q(14, 11, 3, 2, CANDY.lemon); q(14, 9, 1, 2, CANDY.lemon); }, crop = (q) => { for (let i = 0; i < 4; i++) { q(2 + i * 4, 11, 3, 2, EARTH.soil); q(3 + i * 4, 8, 1, 3, EARTH.grassDark); q(2 + i * 4, 6, 3, 2, [CANDY.cherry, CANDY.lemon, CANDY.sky, CANDY.bubblegum][i]); } }, dino = (q) => { q(5, 6, 8, 5, CANDY.mint); q(11, 3, 4, 4, CANDY.mint); q(13, 4, 1, 1, INK); q(6, 11, 2, 2, CANDY.mint); q(10, 11, 2, 2, CANDY.mint); q(3, 8, 2, 2, CANDY.mint); };
  frame(4, 29.6, 3.2, 2.6, mix(CANDY.sky, WHITE, 0.4), barn); frame(22, 9.6, 3.2, 2.6, mix(CANDY.sky, WHITE, 0.4), crop); frame(36, 13, 3.2, 2.6, CANDY.sky, dino); frame(28.6, 22.4, 3, 2.6, mix(CANDY.sky, WHITE, 0.2), barn); frame(20, 19, 3.2, 2.6, CANDY.sky, dino); frame(3.4, 14, 3.2, 2.6, mix(CANDY.sky, WHITE, 0.4), crop); frame(53, 14.6, 3.2, 2.6, CANDY.sky, barn); frame(35, 29.6, 3.2, 2.6, CANDY.sky, crop); void t;
}
function stairWalls(ctx, t, seesX) {
  grid(ctx, 33, 84, seesX, WHITE, 0.35); const cs = [CANDY.bubblegum, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.tangerine]; for (let i = 0; i < 34; i++) { const x = 4 + hash(i, 1) * 25, y = 5 + hash(i, 2) * 74, r = 24 + hash(i, 3) * 60, c = cs[i % 5]; if (!seesX(x)) continue; ctx.globalAlpha = 0.24; ctx.beginPath(); for (let q = 0; q <= 40; q++) { const a = q / 40 * TAU, z = r * (0.84 + 0.12 * Math.sin(a * 5 + i) + 0.08 * Math.sin(a * 3 + i * 2)); ctx.lineTo(x * T + Math.cos(a) * z, y * T + Math.sin(a) * z); } ctx.closePath(); ctx.fillStyle = c; ctx.fill(); for (const d of [-0.4, 0.2]) line(ctx, [[x * T + d * r, y * T], [x * T + d * r, y * T + r * 1.5]], c, 9); ctx.globalAlpha = 1; }
  // The smudge, up in the last corner, going round and round the wrong way.
  if (seesX(27)) { ctx.save(); ctx.translate(26.5 * T, 9 * T); smudge(ctx, 100, t); ctx.restore(); }
}
export const DECO = { margin: marginWalls, roofs: roofWalls, canyon: canyonWalls, ruins: ruinWalls, stairs: stairWalls };

// ---- The end: something's coming out of the smudge -----------------------------------------------------------------------
function smudge(ctx, r, t) {
  for (const [k, c, a] of [[1, INK, 0.75], [0.76, mix(INK, CANDY.grape, 0.5), 0.9]]) { ctx.beginPath(); for (let i = 0; i <= 60; i++) { const w = i / 60 * TAU, q = r * k * (0.9 + 0.07 * Math.sin(w * 5 - t) + 0.05 * Math.sin(w * 3 + t * 0.7)); ctx.lineTo(Math.cos(w) * q, Math.sin(w) * q); } ctx.closePath(); ctx.fillStyle = rgba(c, a); ctx.fill(); }
  ctx.strokeStyle = rgba(CANDY.sky, 0.6); ctx.lineWidth = r * 0.03; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 70; i++) { const a = -i * 0.28 - t * 1.4, q = r * 0.66 * i / 70; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.stroke();
}
/** A clock hand with little legs. It's only shy, really. */
function hand(ctx, x, y, a, k, t, i) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k); for (let q = 0; q < 3; q++) for (const d of [-1, 1]) line(ctx, [[-22 + q * 20, 0], [-26 + q * 20 + Math.sin(t * 12 + q + i) * 5, d * 17]], INK, 3); const c = mix(INK, CANDY.blueberry, 0.25); poly(ctx, [[-44, -5], [18, -6], [18, -16], [58, 0], [18, 16], [18, 6], [-44, 5]], c, 2); ball(ctx, -44, 0, 11, c, { line: 2 }); for (const d of [-4.5, 4.5]) { dot(ctx, 27, d, 4, WHITE); dot(ctx, 28.5, d, 1.9, INK); } ctx.restore();
}
export function ending(ctx, s, wide, high, t) {
  const secs = s.outT ?? 9, k = Math.max(0.5, Math.min(wide / 900, high / 620)), cx = wide / 2, cy = high * 0.47, go = (a, b) => ease((secs - a) / (b - a)); ctx.save(); ctx.globalAlpha = Math.min(1, secs * 2.5);
  const g = ctx.createLinearGradient(0, 0, wide, high); g.addColorStop(0, WHITE); g.addColorStop(1, PAPER); ctx.fillStyle = g; ctx.fillRect(0, 0, wide, high); ctx.strokeStyle = rgba(CANDY.sky, 0.45); ctx.lineWidth = 1.4; ctx.beginPath(); for (let x = 0; x < wide; x += 28 * k) { ctx.moveTo(x, 0); ctx.lineTo(x, high); } for (let y = 0; y < high; y += 28 * k) { ctx.moveTo(0, y); ctx.lineTo(wide, y); } ctx.stroke();
  const r = (64 + go(1.4, 5) * 92) * k; ctx.save(); ctx.translate(cx, cy); smudge(ctx, r, t); // A clock face in the middle of it, going backwards.
  const face = go(2, 3.4); if (face > 0) { ctx.globalAlpha *= face; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(ctx, [[Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62], [Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72]], CANDY.cream, 5 * k); } line(ctx, [[0, 0], [Math.cos(-secs * 2.6) * r * 0.5, Math.sin(-secs * 2.6) * r * 0.5]], CANDY.cream, 6 * k); line(ctx, [[0, 0], [Math.cos(-secs * 0.5) * r * 0.34, Math.sin(-secs * 0.5) * r * 0.34]], CANDY.lemon, 8 * k); dot(ctx, 0, 0, 7 * k, CANDY.lemon); } ctx.restore();
  for (let i = 0; i < 8; i++) { const out = go(3.2 + i * 0.3, 7 + i * 0.3); if (out <= 0) continue; const a = i / 8 * TAU - secs * 0.35, d = r * 0.7 + out * 190 * k; hand(ctx, cx + Math.cos(a) * d * 1.35, cy + Math.sin(a) * d * 0.95, a + Math.PI, k * (0.55 + out * 0.35), t, i); } // (backwards, all of them: they're facing the way they came)
  const back = go(3.4, 4.4) * 46 * k; badger(ctx, cx - 280 * k - back, high * 0.8, 46 * k, t, { pal: true, scrub: secs < 3 }); drawFarmer(ctx, cx + 280 * k + back, high * 0.87, 1.9 * k, t, { dir: -1, action: secs > 3.2 ? 0.9 : 0 });
  words(ctx, secs < 2.2 ? 'The very last corner...' : secs < 4.6 ? 'Tick. Tock. TOCK. TICK.' : secs < 7 ? 'They\'re going BACKWARDS!' : 'Hold on to the farmer\'s hat...', cx, high * 0.93, Math.min(42 * k, wide / 15), CANDY.lemon, INK);
  if (secs > 7.8) { ctx.globalAlpha = Math.min(1, (secs - 7.8) * 1.1); ctx.save(); ctx.translate(cx, cy); smudge(ctx, r + (secs - 7.8) * wide * 0.9, t); ctx.restore(); } ctx.restore();
}
