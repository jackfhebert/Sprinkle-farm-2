// Drawing for the levels under the anthill: what's on the walls of the Ant
// School and the Mine Carts, the cardboard ant costume, and the carts, rails,
// levers and beams. In drawing units: T to a tile.
import * as N from './nest.js';
import { WALLS as DEEP, coat, poster } from './nestdeep.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, gloss, hash, litFill, mix, outline, oval, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';

const TAU = Math.PI * 2, T = 48;
const COLORS = [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.lime, CANDY.bubblegum];
const LEVER = { red: CANDY.cherry, green: CANDY.lime, gold: CANDY.gold };
const FONT = (n) => `800 ${n}px "Baloo 2",system-ui,sans-serif`;
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, line = 1.5) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); outline(ctx, c, line); };
const poly = (ctx, pts, c, line = 1.5) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); if (line) outline(ctx, c, line); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
function words(ctx, text, x, y, size, fill, edge) { ctx.font = FONT(size); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = size * 0.2; ctx.strokeText(text, x, y); } ctx.fillStyle = fill; ctx.fillText(text, x, y); }

/** The wall behind the rooms, for each place. */
export const WALLS = { ...DEEP, hill: mix(EARTH.soilDark, CANDY.blackberry, 0.45), school: mix(mix(EARTH.soilDark, CANDY.blueberry, 0.3), CANDY.blackberry, 0.3), mine: mix(EARTH.soilDark, CANDY.licorice, 0.5) };

// ---- The Ant School ----------------------------------------------------------------------------

/** Bunting along the top of a room. */
function flags(ctx, x0, x1, y) {
  const n = Math.round((x1 - x0) / 30);
  ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + 34, x1, y); ctx.stroke();
  for (let i = 1; i < n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, fy = y + 68 * k * (1 - k); poly(ctx, [[x - 9, fy], [x + 9, fy], [x, fy + 17]], COLORS[i % 8], 1); }
}
function blackboard(ctx, x, y, w, h, draw) {
  box(ctx, x - w / 2 - 6, y - 6, w + 12, h + 12, 5, EARTH.bark, 2);
  rrect(ctx, x - w / 2, y, w, h, 3); ctx.fillStyle = shade(EARTH.leafDark, 0.55); ctx.fill();
  ctx.save(); ctx.strokeStyle = ctx.fillStyle = rgba(CANDY.cream, 0.9); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; draw(ctx, x, y); ctx.restore();
}
/** A chalk ant, marching. */
function chalkAnt(ctx, x, y, k = 1) {
  for (const [dx, r] of [[-11, 7], [0, 4.5], [9, 6]]) { ctx.beginPath(); ctx.arc(x + dx * k, y, r * k, 0, TAU); ctx.stroke(); }
  for (const dx of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(x + dx * k, y + 4 * k); ctx.lineTo(x + dx * 1.8 * k, y + 13 * k); ctx.stroke(); }
  for (const dx of [8, 12]) { ctx.beginPath(); ctx.moveTo(x + dx * k, y - 5 * k); ctx.lineTo(x + (dx + 3) * k, y - 13 * k); ctx.stroke(); }
}
export function schoolWalls(ctx, t, seesX) {
  const F = (r) => r * T;
  // The gate, a clock and a welcome.
  if (seesX(3.5)) { box(ctx, 2.2 * T, 3.4 * T, 2.6 * T, 40, 8, CANDY.tangerine, 2); words(ctx, 'ANT SCHOOL', 3.5 * T, 3.4 * T + 27, 19, '#ffffff', shade(CANDY.tangerine, 0.5)); }
  if (seesX(7.5)) { ball(ctx, 7.5 * T, 4.6 * T, 24, CANDY.cream, { glossy: false, line: 2.4 }); for (let i = 0; i < 12; i++) { const w = i * TAU / 12; line(ctx, [[7.5 * T + Math.cos(w) * 18, 4.6 * T + Math.sin(w) * 18], [7.5 * T + Math.cos(w) * 20, 4.6 * T + Math.sin(w) * 20]], EARTH.soilDark, 2); } line(ctx, [[7.5 * T + 9, 4.6 * T - 6], [7.5 * T, 4.6 * T], [7.5 * T + Math.cos(t * 0.6) * 15, 4.6 * T + Math.sin(t * 0.6) * 15]], CANDY.berryRed, 2.6); }
  // Lockers by the pegs.
  for (let i = 0; i < 5; i++) { const x = 19.9 + i * 0.86; if (!seesX(x)) continue; box(ctx, x * T, F(8) - 84, 38, 84, 4, COLORS[(i * 3 + 1) % 8], 1.6); for (const y of [-72, -65, -58]) line(ctx, [[x * T + 11, F(8) + y], [x * T + 27, F(8) + y]], rgba(CANDY.licorice, 0.35), 2.4); ball(ctx, x * T + 30, F(8) - 42, 2.6, CANDY.gold, { line: 0.7 }); }
  if (seesX(30) || seesX(40)) flags(ctx, 27 * T, 42 * T, F(2) + 12);
  if (seesX(36.5)) blackboard(ctx, 36.6 * T, F(5) + 2, 118, 66, (c, x, y) => { for (const [i, dx] of [-38, 0, 38].entries()) { chalkAnt(c, x + dx, y + 26, 0.95); words(c, String(i + 1), x + dx, y + 60, 15, rgba(CANDY.cream, 0.9)); } });
  // The canteen: long tables, trays and a soup pot.
  if (seesX(57) || seesX(64)) flags(ctx, 50 * T, 68 * T, F(3) + 14);
  for (const x of [57.5, 64]) if (seesX(x)) {
    box(ctx, x * T - 80, F(12) - 32, 160, 11, 4, EARTH.bark); for (const d of [-64, 64]) line(ctx, [[x * T + d, F(12) - 22], [x * T + d, F(12)]], EARTH.bark, 6);
    for (let i = 0; i < 3; i++) { const px = x * T - 50 + i * 50; oval(ctx, px, F(12) - 34, 15, 4, CANDY.cream, { line: 1 }); ball(ctx, px, F(12) - 41, 7, COLORS[(i * 2 + Math.floor(x)) % 8], { line: 1 }); }
  }
  // The playground: a painted sky, a swing and a slide.
  if (seesX(20) || seesX(31) || seesX(42)) { const g = ctx.createLinearGradient(0, F(12), 0, F(18)); g.addColorStop(0, rgba(CANDY.sky, 0.4)); g.addColorStop(1, rgba(CANDY.sky, 0)); ctx.fillStyle = g; ctx.fillRect(18 * T, F(12), 26 * T, 6 * T); for (const [x, y] of [[22, 13.6], [30, 13], [40, 13.8]]) { ctx.globalAlpha = 0.5; for (const d of [-20, 0, 20]) ball(ctx, x * T + d, y * T - (d ? 0 : 8), 15, CANDY.cream, { glossy: false, line: 0 }); ctx.globalAlpha = 1; } }
  if (seesX(24)) { const x = 24 * T, w = Math.sin(t * 1.3) * 0.25; line(ctx, [[x - 46, F(20)], [x - 26, F(17) - 6], [x + 26, F(17) - 6], [x + 46, F(20)]], CANDY.cherry, 6); const sx = x + Math.sin(w) * 90, sy = F(17) - 6 + Math.cos(w) * 90; for (const d of [-9, 9]) line(ctx, [[x + d, F(17) - 6], [sx + d, sy]], CANDY.cream, 2); box(ctx, sx - 16, sy, 32, 7, 3, CANDY.lemon); }
  if (seesX(37)) { const x = 37 * T; line(ctx, [[x + 40, F(20)], [x + 40, F(18) - 8]], EARTH.bark, 6); line(ctx, [[x + 58, F(20)], [x + 58, F(18) - 8]], EARTH.bark, 6); for (let i = 1; i < 5; i++) line(ctx, [[x + 40, F(20) - i * 20], [x + 58, F(20) - i * 20]], EARTH.bark, 4); ctx.strokeStyle = CANDY.sky; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x + 40, F(18) - 6); ctx.quadraticCurveTo(x, F(19), x - 46, F(20) - 8); ctx.stroke(); }
  // The tuck shop: jars and an awning.
  if (seesX(8)) { for (let i = 0; i < 8; i++) poly(ctx, [[(4 + i) * T, F(14)], [(5 + i) * T, F(14)], [(5 + i) * T, F(14) + 30], [(4.5 + i) * T, F(14) + 40], [(4 + i) * T, F(14) + 30]], i % 2 ? CANDY.cream : CANDY.strawberry, 1.2); for (let i = 0; i < 5; i++) { const x = (6.2 + i * 0.75) * T; box(ctx, x - 13, F(20) - 32, 26, 32, 6, mix(COLORS[i], CANDY.cream, 0.45), 1.2); box(ctx, x - 11, F(20) - 38, 22, 7, 3, EARTH.bark, 1); } }
  // The gym: wall bars, balls and a target.
  for (const x of [54.2, 58.4, 64.6]) if (seesX(x)) { for (const d of [-26, 26]) line(ctx, [[x * T + d, F(15) + 26], [x * T + d, F(19)]], EARTH.bark, 5); for (let i = 0; i < 7; i++) line(ctx, [[x * T - 26, F(15) + 36 + i * 22], [x * T + 26, F(15) + 36 + i * 22]], CANDY.cookie, 4); }
  for (const [x, i] of [[56.2, 0], [57, 2], [63.8, 5]]) if (seesX(x)) { ball(ctx, x * T, F(22) - 13, 13, COLORS[i], { line: 1.4 }); ctx.strokeStyle = rgba('#ffffff', 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x * T, F(22) - 13, 5, 12, 0.4, 0, TAU); ctx.stroke(); }
  // The library: shelves and shelves of books.
  for (let c = 42; c < 68; c += 3.2) for (const [r, h] of [[30.9, 1], [32, 0]]) {
    if (!seesX(c + 1)) continue;
    const x = c * T, y = r * T; ctx.globalAlpha = 0.8;
    for (let i = 0; i < 9; i++) { const bh = 24 + hash(c, i, h) * 14; ctx.fillStyle = mix(COLORS[Math.floor(hash(i, c, h + 3) * 8)], EARTH.soilDark, 0.25); rrect(ctx, x + 6 + i * 13, y - 5 - bh, 11, bh, 2); ctx.fill(); ctx.fillStyle = rgba(CANDY.cream, 0.6); ctx.fillRect(x + 8 + i * 13, y - bh + 1, 7, 3); }
    ctx.globalAlpha = 1; box(ctx, x, y - 6, 128, 6, 2, EARTH.bark, 1);
  }
  if (seesX(59)) poster(ctx, 59.2 * T, 27 * T);
  if (seesX(53)) { box(ctx, 53.4 * T - 46, F(25) + 14, 92, 34, 7, CANDY.sky, 2); words(ctx, 'SHHH!', 53.4 * T, F(25) + 40, 24, '#ffffff', shade(CANDY.sky, 0.5)); }
  // The assembly hall: a stage with curtains and gold stars.
  if (seesX(20) || seesX(10) || seesX(30)) flags(ctx, 6 * T, 33 * T, F(23) + 50);
  for (let i = 0; i < 28; i++) if (seesX(5.5 + i)) { const x = (5.5 + i) * T; ctx.fillStyle = i % 2 ? CANDY.berryRed : shade(CANDY.berryRed, 0.18); ctx.beginPath(); ctx.moveTo(x - 25, F(23)); ctx.lineTo(x + 25, F(23)); ctx.lineTo(x + 25, F(23) + 32); ctx.quadraticCurveTo(x, F(23) + 52, x - 25, F(23) + 32); ctx.closePath(); ctx.fill(); }
  if (seesX(18.5)) { box(ctx, 18.5 * T - 105, F(25) + 14, 210, 44, 10, CANDY.gold, 2.4); words(ctx, 'WELL MARCHED!', 18.5 * T, F(25) + 46, 25, '#ffffff', shade(CANDY.gold, 0.55)); }
}

/** A face on cardboard: the front of the costume. */
function antBox(ctx, x, y, w, h) {
  box(ctx, x - w / 2, y, w, h, 4, CANDY.cookie, 1.7);
  ctx.save(); ctx.setLineDash([3, 3]); line(ctx, [[x - w / 2 + 4, y + h - 5], [x + w / 2 - 4, y + h - 5]], rgba(EARTH.soilDark, 0.4), 1.2); ctx.restore();
  oval(ctx, x, y + h * 0.5, w * 0.36, h * 0.34, CANDY.chocolate, { glossy: false, line: 1 });
  for (const d of [-1, 1]) { ball(ctx, x + d * w * 0.14, y + h * 0.44, 3.8, '#ffffff', { glossy: false, line: 0.7 }); ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.arc(x + d * w * 0.14, y + h * 0.44, 1.6, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y + h * 0.56, 3.5, 0.3, Math.PI - 0.3); ctx.stroke();
}
/** The costume on the farmer (at his feet, facing right or left). */
export function costume(ctx, p, t, look) {
  const d = p.dir, sway = Math.sin(p.gait) * 3;
  if (look === 'coat') { coat(ctx, d, sway); return; }
  // A paper-bag bottom, spare legs on strings, the box, and feelers on a headband.
  oval(ctx, -d * 23, -23, 14, 11, CANDY.cookie, { line: 1.5 });
  for (const s of [-1, 1]) for (const i of [0, 1]) line(ctx, [[s * 15, -31 + i * 8], [s * 24, -28 + i * 9 + s * sway], [s * 26, -20 + i * 9 + s * sway]], CANDY.chocolate, 3.4);
  antBox(ctx, d * 2, -42, 34, 27);
  for (const s of [-1, 1]) { const wig = Math.sin(t * 7 + s) * 2; line(ctx, [[d * 2 + s * 6, -74], [d * 3 + s * 11 + wig, -90]], CANDY.chocolate, 2.6); ball(ctx, d * 3 + s * 11 + wig, -92, 4.4, CANDY.lemon, { line: 0.9 }); }
}
/** One hanging up, ready to wear. */
export function peg(ctx, x, y, t, worn, look) {
  box(ctx, x - 26, y - 96, 52, 9, 4, EARTH.bark, 1.4); ball(ctx, x, y - 90, 4.5, CANDY.gold, { line: 1 });
  if (worn) return;
  const w = Math.sin(t * 1.6 + x) * 0.05;
  ctx.save(); ctx.translate(x, y - 88); ctx.rotate(w);
  const g = ctx.createRadialGradient(0, 34, 6, 0, 34, 50); g.addColorStop(0, rgba(CANDY.lemon, 0.35)); g.addColorStop(1, rgba(CANDY.lemon, 0)); ctx.fillStyle = g; ctx.fillRect(-50, -16, 100, 100);
  if (look === 'coat') { line(ctx, [[-12, 24], [0, 0], [12, 24]], CANDY.cream, 2); ctx.translate(0, 66); ctx.scale(0.92, 0.92); coat(ctx, 1); ctx.restore(); return; }
  line(ctx, [[-9, 22], [0, 0], [9, 22]], CANDY.cream, 2);
  for (const s of [-1, 1]) for (const i of [0, 1]) line(ctx, [[s * 15, 32 + i * 9], [s * 23, 38 + i * 9], [s * 23, 47 + i * 9]], CANDY.chocolate, 3.2);
  antBox(ctx, 0, 21, 34, 30);
  for (const s of [-1, 1]) { line(ctx, [[s * 4, 12], [s * 13, 3]], CANDY.chocolate, 2.4); ball(ctx, s * 13, 2, 3.8, CANDY.lemon, { line: 0.8 }); }
  ctx.restore();
}
/** Ants only: a striped arch with a sign. */
export function gate(ctx, g, t, ok, who = 'ANTS') {
  const x = (g.side > 0 ? g.x : g.x + 1) * T, y = (g.y + g.high) * T, top = g.y * T, c = ok ? CANDY.mint : CANDY.strawberry;
  line(ctx, [[x, y], [x, top]], CANDY.cream, 9);
  ctx.save(); ctx.setLineDash([12, 12]); line(ctx, [[x, y - 6], [x, top]], c, 9); ctx.restore();
  for (let i = 0; i < 4; i++) { const by = y - 24 - i * 24; ctx.globalAlpha = 0.6 + Math.sin(t * 5 + i) * 0.3; ball(ctx, x, by, 5.5, ok ? CANDY.lime : CANDY.lemon, { line: 1 }); ctx.globalAlpha = 1; }
  box(ctx, x - 40, top + 8, 80, 40, 7, c, 2);
  words(ctx, who, x, top + 25, 15, '#ffffff', shade(c, 0.5)); words(ctx, 'ONLY', x, top + 41, 15, '#ffffff', shade(c, 0.5));
}
/** What a teacher wears over being an ant: glasses, a square hat, and a pointer. (k: how big, d: facing) */
export function teacherKit(ctx, k, d, t) {
  const ex = d * 0.95 * 3.4 * k, ey = -29.5 * k, hx = d * 1.4 * k;
  for (const s of [-1, 1]) { ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(ex + s * 2.9 * k, ey, 3.3 * k, 0, TAU); ctx.stroke(); }
  poly(ctx, [[hx - 6 * k, -36 * k], [hx + 6 * k, -36 * k], [hx + 5.4 * k, -33 * k], [hx - 5.4 * k, -33 * k]], CANDY.grape);
  poly(ctx, [[hx - 11 * k, -37 * k], [hx, -40.5 * k], [hx + 11 * k, -37 * k], [hx, -33.8 * k]], CANDY.grape, 1.6);
  line(ctx, [[hx, -37 * k], [hx - d * 9 * k, -35.5 * k], [hx - d * 9 * k + Math.sin(t * 5) * 2, -30 * k]], CANDY.gold, 2.2); ball(ctx, hx - d * 9 * k + Math.sin(t * 5) * 2, -29 * k, 3.4, CANDY.gold, { line: 0.8 });
  line(ctx, [[d * 9 * k, -15 * k], [d * 17 * k, -27 * k + Math.sin(t * 3) * 3]], EARTH.bark, 3.4);
}

// ---- The Mine Carts ----------------------------------------------------------------------------

function crystals(ctx, x, y, i, t, k = 1) {
  const c = [CANDY.sky, CANDY.grape, CANDY.mint, CANDY.bubblegum][i % 4];
  const g = ctx.createRadialGradient(x, y - 22 * k, 4, x, y - 22 * k, 62 * k); g.addColorStop(0, rgba(c, 0.32 + Math.sin(t * 1.5 + i) * 0.08)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - 62 * k, y - 84 * k, 124 * k, 84 * k);
  for (const [dx, h, lean] of [[-15, 30, -10], [14, 34, 9], [0, 52, 2]]) {
    const a = x + dx * k, w = 9 * k, top = y - h * k, tip = a + lean * k;
    poly(ctx, [[a - w, y], [tip - w, top], [tip, top - 12 * k], [tip + w, top], [a + w, y]], c, 1.6);
    poly(ctx, [[a - w * 0.2, y], [tip - w * 0.2, top], [tip, top - 12 * k], [tip + w, top], [a + w, y]], shade(c, 0.22), 0);
    line(ctx, [[a - w * 0.6, y - 5], [tip - w * 0.6, top + 5]], rgba('#ffffff', 0.7), 2);
  }
}
const crystal2 = (ctx, x, y, i, t) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, -1); crystals(ctx, 0, 0, i, t, 0.8); ctx.restore(); };
/** A wooden frame holding the roof up. */
function prop(ctx, x, top, bottom, w = 120) {
  for (const d of [0, w]) box(ctx, x + d - 7, top + 8, 14, bottom - top - 8, 3, mix(EARTH.bark, EARTH.soilDark, 0.35), 1.6);
  box(ctx, x - 18, top, w + 36, 15, 4, mix(EARTH.bark, EARTH.soilDark, 0.25), 1.6);
}
function lamp(ctx, x, y, t) {
  line(ctx, [[x, y], [x, y + 26]], EARTH.stone, 2.4);
  const g = ctx.createRadialGradient(x, y + 36, 4, x, y + 36, 110); g.addColorStop(0, rgba(CANDY.tangerine, 0.42)); g.addColorStop(1, rgba(CANDY.tangerine, 0)); ctx.fillStyle = g; ctx.fillRect(x - 110, y - 74, 220, 220);
  poly(ctx, [[x - 12, y + 30], [x - 6, y + 22], [x + 6, y + 22], [x + 12, y + 30]], CANDY.cherry); ball(ctx, x, y + 36, 8 + Math.sin(t * 3 + x) * 0.4, CANDY.lemon, { line: 1.1 });
}
function wheel(ctx, x, y, r, a, c) {
  ctx.strokeStyle = shade(c, 0.4); ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.stroke();
  for (let i = 0; i < 6; i++) { const w = a + i * TAU / 6; line(ctx, [[x, y], [x + Math.cos(w) * r, y + Math.sin(w) * r]], c, 5); }
  ball(ctx, x, y, 9, CANDY.gold, { line: 1.4 });
}
export function mineWalls(ctx, t, seesX) {
  const F = (r) => r * T;
  for (const [x, top, bottom] of [[5, 4, 9], [11.6, 4, 9], [18, 14.5, 20], [30, 14.5, 20], [42, 4, 9], [57.6, 12.4, 17], [65.6, 12.4, 17], [74, 10, 15], [62.4, 21, 28], [73.4, 21, 28], [8.4, 21, 25], [27, 27.6, 33], [40, 27.6, 33], [6.6, 28, 33], [14.4, 28, 33]]) if (seesX(x + 1)) prop(ctx, x * T, F(top) + 2, F(bottom));
  for (const [x, y] of [[8, 4], [24, 3], [34, 3], [45.4, 4], [58, 2], [68, 2], [78, 3], [79, 10], [66, 20], [78, 20], [32, 21], [44, 21], [16, 21], [12, 28]]) if (seesX(x)) lamp(ctx, x * T, F(y), t);
  for (const [x, y, i] of [[26, 20, 0], [38.6, 20, 1], [41, 14, 2], [49.6, 14, 3], [43.2, 9, 1], [50.6, 9, 0], [53.6, 17, 3], [61, 17, 0], [71, 17, 2], [74, 7, 1], [79, 7, 3], [59.4, 28, 2], [68, 28, 0], [30, 33, 1], [42, 33, 2], [3, 33, 0], [8, 33, 1], [11.4, 33, 2], [18, 33, 3], [14, 25, 0]]) if (seesX(x)) crystals(ctx, x * T, F(y), i, t, 0.8 + hash(x, y) * 0.35);
  for (const [x, y, i] of [[27.5, 3, 2], [37, 3, 0], [54.5, 2, 1], [64, 2, 3], [75.5, 3, 0], [47, 11, 1], [60.4, 20, 0], [81, 20, 2], [26, 21, 3], [37.6, 21, 0], [48.4, 21, 1], [4, 28, 3], [9.4, 28, 0], [18, 28, 1]]) if (seesX(x)) crystal2(ctx, x * T, F(y), i, t);
  // The foreman's desk and sign.
  if (seesX(5)) { box(ctx, 5.2 * T, F(9) - 34, 74, 9, 3, EARTH.bark); for (const d of [8, 66]) line(ctx, [[5.2 * T + d, F(9) - 25], [5.2 * T + d, F(9)]], EARTH.bark, 6); box(ctx, 5.4 * T, F(9) - 50, 22, 16, 2, CANDY.cream, 1); ball(ctx, 6.4 * T, F(9) - 40, 6, CANDY.cherry, { line: 1 }); }
  if (seesX(13.6)) { box(ctx, 13.3 * T - 54, F(5) + 4, 108, 34, 7, CANDY.tangerine, 2); words(ctx, 'CARTS  ➜', 13.3 * T, F(5) + 29, 20, '#ffffff', shade(CANDY.tangerine, 0.5)); }
  // The pump: a big wheel that never stops.
  if (seesX(77)) { wheel(ctx, 77 * T, F(12), 42, t * 0.8, CANDY.sky); box(ctx, 77 * T - 24, F(15) - 62, 48, 62, 6, EARTH.stone, 2); line(ctx, [[77 * T, F(12)], [77 * T + Math.cos(t * 0.8) * 24, F(15) - 58]], CANDY.cherry, 5); }
  // Spare wheels in the shed.
  for (const [x, r, i] of [[8, 20, 0], [17.4, 24, 1]]) if (seesX(x)) wheel(ctx, x * T, F(25) - r - 5, r, i, EARTH.stone);
  if (seesX(8)) { ctx.globalAlpha = 0.85; for (let i = 0; i < 9; i++) sparkle(ctx, (3 + i * 1.9) * T, F(29.4 + (i % 3) * 0.9), 9, (t * 0.5 + i * 0.37) % 1); ctx.globalAlpha = 1; }
}

function rails(ctx, pts, crash, dim) {
  ctx.save(); if (dim) ctx.globalAlpha = 0.38;
  const L = N.trackLong(pts), at = (d) => N.alongTrack(pts, d);
  // Posts, sleepers, then two liquorice rails.
  for (let d = 2; d < L - 1; d += 3.2) { const q = at(d); line(ctx, [[q.x * T, q.y * T + 6], [q.x * T, q.y * T + 40]], mix(EARTH.bark, EARTH.soilDark, 0.3), 7); }
  for (let d = 0.2; d < L; d += 0.42) { const q = at(d); line(ctx, [[(q.x - q.dx * 0.1) * T, (q.y - q.dy * 0.1) * T + 7], [(q.x + q.dx * 0.1) * T, (q.y + q.dy * 0.1) * T + 7]], EARTH.bark, 7); }
  const way = pts.map(([x, y]) => [x * T, y * T + 1]);
  line(ctx, way, shade(CANDY.cherry, 0.5), 7); line(ctx, way, CANDY.cherry, 4); line(ctx, way.map(([x, y]) => [x, y - 1]), rgba('#ffffff', 0.4), 1.4);
  if (crash) { const [x, y] = way[way.length - 1]; line(ctx, [[x, y], [x - 12, y + 14]], CANDY.cherry, 5); poly(ctx, [[x + 20, y - 74], [x + 46, y - 28], [x - 6, y - 28]], CANDY.lemon, 2.4); words(ctx, '!', x + 20, y - 34, 32, CANDY.berryRed); line(ctx, [[x + 20, y - 28], [x + 20, y]], EARTH.bark, 5); }
  ctx.restore();
}
/** The way a cart is going, or would go: where its lever points. */
const liveWay = (s, i) => { const c = s.carts[i], { lever: l } = s.map.tracks[i]; return c.d || c.st !== 'idle' ? c.way : l ? s.levers[l] : 0; };
/** Rails, with the way the lever points drawn bright. */
export function tracks(ctx, s) {
  s.map.tracks?.forEach((tr, i) => {
    const live = liveWay(s, i);
    tr.ways.forEach((w, k) => { if (k !== live) rails(ctx, w, false, true); });
    rails(ctx, tr.ways[live], tr.crash, false);
  });
}
/** Low beams, over the rails in use: duck! */
export function beams(ctx, s, t) {
  for (const [i, x] of s.map.beams ?? []) {
    const pts = s.map.tracks[i].ways[liveWay(s, i)];
    let y = null;
    for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k]; if ((x - x0) * (x - x1) <= 0) y = y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
    if (y == null) continue;
    const bx = x * T, by = (y - 1.72) * T;
    for (const d of [-20, 20]) line(ctx, [[bx + d, by], [bx + d, by - 46]], CANDY.cream, 2.4);
    box(ctx, bx - 34, by, 68, 24, 5, CANDY.lemon, 2.2);
    ctx.save(); rrect(ctx, bx - 33, by + 1, 66, 22, 5); ctx.clip(); for (let k = -3; k < 5; k++) line(ctx, [[bx + k * 18 - 8, by + 28], [bx + k * 18 + 8, by - 4]], CANDY.licorice, 7); ctx.restore();
    const a = Math.sin(t * 6) * 3; poly(ctx, [[bx - 9, by + 32 + a], [bx + 9, by + 32 + a], [bx, by + 42 + a]], CANDY.cherry, 1.4);
  }
}
/** A cart: `front` is the side that hides your boots. */
export function cart(ctx, s, i, t, front) {
  const c = s.carts[i];
  if (c.st === 'gone') return;
  const q = N.cartAt(s, i), col = LEVER[s.map.tracks[i].lever] ?? [CANDY.sky, CANDY.tangerine][i % 2], rattle = c.st === 'go' || c.st === 'fetch' ? Math.sin(t * 40) * 1 : 0;
  ctx.save(); ctx.translate(q.x * T, q.y * T + rattle); ctx.rotate(Math.atan2(q.dy, q.dx) + (q.dx < 0 ? Math.PI : 0));
  if (!front) { poly(ctx, [[-31, -40], [31, -40], [27, -14], [-27, -14]], shade(col, 0.45), 1.6); ctx.restore(); return; }
  for (const d of [-16, 16]) { ball(ctx, d, -6, 8.5, EARTH.stone, { line: 1.5 }); const w = q.x * 5.6; line(ctx, [[d - Math.cos(w) * 5, -6 - Math.sin(w) * 5], [d + Math.cos(w) * 5, -6 + Math.sin(w) * 5]], CANDY.licorice, 2); }
  poly(ctx, [[-33, -36], [33, -36], [27, -10], [-27, -10]], litFill(ctx, -8, -30, 44, col), 0); ctx.beginPath(); ctx.moveTo(-33, -36); ctx.lineTo(33, -36); ctx.lineTo(27, -10); ctx.lineTo(-27, -10); ctx.closePath(); outline(ctx, col, 2);
  box(ctx, -36, -41, 72, 9, 4, col, 1.6);
  for (const d of [-20, 0, 20]) ball(ctx, d, -23, 3, CANDY.gold, { line: 0.8 });
  gloss(ctx, -20, -31, 9, 0.5);
  if (c.st === 'idle' && s.me.cart !== i) { const b = Math.sin(t * 4) * 4; poly(ctx, [[-10, -78 + b], [10, -78 + b], [0, -64 + b]], CANDY.lemon, 1.8); }
  ctx.restore();
}
export function lever(ctx, l, on, t) {
  const x = l.x * T, y = l.y * T, c = LEVER[l.kind], a = on ? 0.6 : -0.6;
  shadow(ctx, x, y - 1, 22, 5, 0.3);
  line(ctx, [[x, y - 8], [x + Math.sin(a) * 42, y - 8 - Math.cos(a) * 42]], EARTH.stone, 6);
  ball(ctx, x + Math.sin(a) * 45, y - 8 - Math.cos(a) * 45, 9, c, { line: 1.6 });
  box(ctx, x - 19, y - 14, 38, 14, 5, c, 1.8);
  const g = ctx.createRadialGradient(x, y - 28, 4, x, y - 28, 52); g.addColorStop(0, rgba(c, 0.22 + Math.sin(t * 3) * 0.08)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - 52, y - 80, 104, 80);
}
/** An ant says something. */
export function talk(ctx, x, y, text, k) {
  ctx.globalAlpha = Math.min(1, k * 4, (1 - k) * 5); ctx.font = FONT(19);
  const w = ctx.measureText(text).width + 22; rrect(ctx, x - w / 2, y - 24, w, 30, 13); ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.sky, 1.6); poly(ctx, [[x - 5, y + 5], [x + 5, y + 5], [x, y + 14]], '#ffffff', 0); words(ctx, text, x, y - 2, 19, EARTH.soilDark); ctx.globalAlpha = 1;
}
