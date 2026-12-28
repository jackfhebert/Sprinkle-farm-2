// Drawing for The Wax Tax's adventure levels (skymaps.js): the bees, their
// honeycomb walls, bee writing, honey-tubes, gliding wings, dewdrops, bubbles
// and the Buzz-Mask. T units to a tile, like nestdeep.js.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, gloss, hash, litFill, mix, outline, oval, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2, T = 48;
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, edge = 1.5) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); outline(ctx, c, edge); };
const poly = (ctx, pts, c, edge = 1.5) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const hex = (x, y, r) => Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * TAU / 6 + TAU / 12) * r, y + Math.sin(i * TAU / 6 + TAU / 12) * r]);
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };

/** The wall behind the rooms, and what's outside them: [top, bottom], and the crust. */
export const WALLS = { sky: mix(CANDY.sky, '#ffffff', 0.35), post: mix(CANDY.caramel, CANDY.chocolate, 0.45), choir: mix(CANDY.grape, CANDY.blackberry, 0.5), vault: mix(CANDY.gold, CANDY.chocolate, 0.6) };
export const OUTSIDE = {
  sky: [mix(EARTH.leafDark, CANDY.mint, 0.25), EARTH.leafDark, CANDY.lime], post: [CANDY.gold, CANDY.caramel, CANDY.lemon],
  choir: [mix(CANDY.gold, CANDY.tangerine, 0.4), mix(CANDY.caramel, CANDY.grape, 0.35), CANDY.vanilla], vault: [CANDY.gold, mix(CANDY.caramel, CANDY.chocolate, 0.35), CANDY.lemon],
};

// ---- Bee writing -------------------------------------------------------------------------------

/** One letter of bee writing: a honeycomb cell, with drops of honey in its corners (its number, counted in twos). */
export function hexGlyph(ctx, ch, x, y, k, c) {
  const n = ch.charCodeAt(0) - 64, cx = x + k / 2, cy = y + k / 2;
  if (n < 1 || n > 26) return;
  ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = Math.max(1.2, k * 0.08); ctx.lineJoin = 'round';
  ctx.beginPath(); hex(cx, cy, k * 0.52).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.stroke();
  for (let i = 0; i < 5; i++) if (n & (1 << i)) { const a = i * TAU / 5 - TAU / 4; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * k * 0.25, cy + Math.sin(a) * k * 0.25, k * 0.1, 0, TAU); ctx.fill(); }
}

// ---- The bees ----------------------------------------------------------------------------------

/** A bee as big as the farmer, standing up. sing: the choir's singing. */
export function bigBee(ctx, a, t, sing) {
  const d = a.dir, moving = a.st === 'walk' || a.st === 'seek' || a.st === 'chase', asleep = a.st === 'sleep', step = moving ? Math.sin(a.gait) : 0;
  shadow(ctx, 0, 0, 24, 6, 0.3);
  for (const s of [-1, 1]) line(ctx, [[s * 6, -14], [s * 7 + step * s * 6, -2]], CANDY.darkChocolate, 4.5);
  const flap = asleep ? 0.1 : Math.sin(t * (moving ? 40 : 9) + a.id) * 0.25;
  for (const s of [0, 1]) { ctx.save(); ctx.translate(-d * 10, -32); ctx.rotate(-d * (0.7 + s * 0.5 + flap)); ctx.beginPath(); ctx.ellipse(-d * 17, 0, 18, 8, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill(); ctx.strokeStyle = CANDY.sky; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); }
  const coat = a.kind === 'guard' ? CANDY.tangerine : a.kind === 'teacher' ? CANDY.vanilla : CANDY.lemon;
  oval(ctx, -d * 3, -22, 17, 16, coat, { line: 1.8 });
  ctx.save(); ctx.beginPath(); ctx.ellipse(-d * 3, -22, 16, 15, 0, 0, TAU); ctx.clip(); ctx.fillStyle = CANDY.chocolate; for (const dy of [-29, -20, -11]) ctx.fillRect(-26, dy, 52, 4.6); ctx.restore();
  gloss(ctx, -9, -31, 8, 0.5);
  for (const s of [-1, 1]) line(ctx, [[s * 14, -26], [s * 20, -19 + step * s * 3]], CANDY.darkChocolate, 3.4);
  ball(ctx, d * 3, -48, 14, coat, { line: 1.8 });
  for (const s of [-1, 1]) { line(ctx, [[d * 3 + s * 5, -60], [d * 3 + s * 9, -70 + Math.sin(t * 5 + s) * 2]], CANDY.darkChocolate, 2.2); ball(ctx, d * 3 + s * 9, -71 + Math.sin(t * 5 + s) * 2, 2.8, CANDY.chocolate, { line: 0.7 }); }
  if (a.kind === 'guard') { ctx.beginPath(); ctx.arc(d * 3, -51, 14.5, Math.PI, 0); ctx.closePath(); ctx.fillStyle = litFill(ctx, 0, -60, 20, CANDY.gold); ctx.fill(); outline(ctx, CANDY.gold, 1.8); box(ctx, -15 + d * 3, -53, 30, 5, 2, CANDY.gold, 1.2); }
  if (asleep) return;
  eyes(ctx, d * 5.5, -47, 5, 3.9, t);
  if (!sing) return;
  oval(ctx, d * 8, -39, 3.4, 4 + Math.sin(t * 8) * 1.4, CANDY.berryRed, { glossy: false, line: 1 });
  const q = (t * 0.8 + a.id * 0.3) % 1, nx = d * (20 + q * 12), ny = -62 - q * 34; ctx.globalAlpha = 1 - q; line(ctx, [[nx + 4, ny], [nx + 4, ny - 15], [nx + 11, ny - 12]], CANDY.cream, 2.4); oval(ctx, nx, ny, 5, 3.8, CANDY.bubblegum, { line: 1 }); ctx.globalAlpha = 1;
}

/** Wings of honeyed leaf, for gliding. */
export function gliderWings(ctx, t, dir) {
  ctx.save(); ctx.translate(0, -66);
  for (const s of [-1, 1]) { const tip = Math.sin(t * 5 + s) * 3; poly(ctx, [[0, 0], [s * 24, -15 + tip], [s * 52, -4 + tip], [s * 40, 5 + tip], [s * 22, 3], [0, 9]], s * dir > 0 ? CANDY.lime : shade(CANDY.lime, 0.12), 1.8); line(ctx, [[s * 4, 3], [s * 42, -2 + tip]], CANDY.gold, 2.4); }
  for (const s of [-1, 1]) line(ctx, [[s * 14, 2], [s * 7, 26]], CANDY.cream, 2);
  ctx.restore();
}

/** The Buzz-Mask: goggle eyes, feelers and paper wings. */
export function mask(ctx, p, t) {
  const d = p.dir, hum = Math.sin(t * 20) * 2;
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(-d * 8, -40); ctx.rotate(s * 0.35 - d * 0.5); oval(ctx, -d * 18, hum * s * 0.5, 17, 9, '#ffffff', { glossy: false, line: 1.4 }); line(ctx, [[-d * 26, 0], [-d * 10, 0]], CANDY.sky, 1.5); ctx.restore(); }
  for (const dy of [-34, -26]) { rrect(ctx, -13, dy, 26, 4.5, 2); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 0.9); }
  ball(ctx, d * 3, -56, 13, CANDY.lemon, { line: 1.8 });
  eyes(ctx, d * 5, -56, 5, 4.2, t);
  for (const s of [-1, 1]) { line(ctx, [[d * 3 + s * 5, -67], [d * 3 + s * 10, -78 + hum]], CANDY.chocolate, 2.4); ball(ctx, d * 3 + s * 10, -79 + hum, 3.6, CANDY.cherry, { line: 0.8 }); }
}
export function maskPeg(ctx, x, y, t, worn) {
  box(ctx, x - 26, y - 96, 52, 9, 4, EARTH.bark, 1.4); ball(ctx, x, y - 90, 4.5, CANDY.gold, { line: 1 });
  if (worn) return;
  glow(ctx, x, y - 52, 48, CANDY.lemon, 0.4);
  line(ctx, [[x, y - 88], [x, y - 66]], CANDY.cream, 2);
  ctx.save(); ctx.translate(x - 3, y + 8); mask(ctx, { dir: 1 }, 0); ctx.restore();
}

// ---- Things to ride and bounce on ----------------------------------------------------------------

/** Brass honey-tubes, with honey running along them and a bell at each end. */
export function tubes(ctx, s, t) {
  for (const pts of s.map.tubes ?? []) {
    const way = (c, w) => line(ctx, pts.map(([x, y]) => [x * T, y * T]), c, w);
    way(shade(CANDY.gold, 0.45), 32); way(CANDY.gold, 27); way(rgba(CANDY.tangerine, 0.85), 15);
    ctx.save(); ctx.setLineDash([5, 26]); ctx.lineDashOffset = -t * 60; way(rgba('#ffffff', 0.75), 6); ctx.restore();
    for (const [x, y] of pts.slice(1, -1)) ball(ctx, x * T, y * T, 18, CANDY.gold, { line: 1.8 });
    for (const [x, y] of [pts[0], pts[pts.length - 1]]) {
      box(ctx, x * T - 27, y * T - 9, 54, 15, 6, CANDY.gold, 2); oval(ctx, x * T, y * T - 8, 20, 5, CANDY.darkChocolate, { glossy: false, line: 1.2 });
      const b = Math.sin(t * 4) * 4; poly(ctx, [[x * T - 8, y * T - 90 + b], [x * T + 8, y * T - 90 + b], [x * T, y * T - 79 + b]], CANDY.lemon, 1.4);
    }
  }
}
/** A fat dewdrop on a leaf: boing! */
export function dew(ctx, x, y, t, squash) {
  const h = 46 * (1 - squash * 0.45) + Math.sin(t * 3) * 1.4, w = 36 * (1 + squash * 0.25), c = mix(CANDY.sky, '#ffffff', 0.25);
  poly(ctx, [[x - 58, y - 5], [x - 20, y - 11], [x + 30, y - 9], [x + 58, y - 4], [x + 20, y], [x - 24, y]], CANDY.lime, 1.6);
  ctx.beginPath(); ctx.moveTo(x - w, y - 7); ctx.bezierCurveTo(x - w, y - h * 1.35, x + w, y - h * 1.35, x + w, y - 7); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 12, y - 30, 50, c); ctx.globalAlpha *= 0.88; ctx.fill(); ctx.globalAlpha = 1; outline(ctx, c, 2); gloss(ctx, x - 13, y - h * 0.75, 17, 0.9);
  if (!squash) { const b = Math.sin(t * 4) * 4; poly(ctx, [[x - 9, y - 72 + b], [x + 9, y - 72 + b], [x, y - 84 + b]], CANDY.lemon, 1.6); }
}
/** A big fizzy bubble with a bit of wax on top, to stand on. */
export function bubble(ctx, x, y, w, t) {
  glow(ctx, x, y + 34, 62, CANDY.bubblegum, 0.45);
  ctx.globalAlpha = 0.72; ball(ctx, x + Math.sin(t * 2), y + 36, 34, CANDY.bubblegum, { line: 2 }); ctx.globalAlpha = 1; gloss(ctx, x - 12, y + 20, 15, 0.9);
  box(ctx, x - w / 2, y, w, 9, 4, CANDY.gold, 1.6);
}
/** A door of amber, and the Wax-Melt Lantern that softens it. open: melted. */
export function amberDoor(ctx, x, y, h, open, t) {
  if (open) { for (const [dx, r] of [[8, 9], [24, 13], [40, 8]]) oval(ctx, x + dx, y + h - 3, r, 5, CANDY.tangerine, { line: 1.3 }); return; }
  ctx.globalAlpha = 0.88; box(ctx, x + 4, y, T - 8, h, 8, CANDY.tangerine, 2.2); ctx.globalAlpha = 1;
  for (let i = 0; i * 44 + 30 < h; i++) poly(ctx, hex(x + T / 2, y + 26 + i * 44, 14), mix(CANDY.tangerine, '#ffffff', 0.3 + Math.sin(t * 2 + i) * 0.1), 1.3);
}
export function waxLantern(ctx, x, y, t, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); glow(ctx, 0, 0, 40, CANDY.tangerine, 0.7);
  ctx.beginPath(); ctx.arc(0, -11, 7, Math.PI, 0); ctx.strokeStyle = CANDY.gold; ctx.lineWidth = 2.6; ctx.stroke();
  box(ctx, -9, -10, 18, 5, 2, CANDY.gold, 1.2); box(ctx, -8, -5, 16, 15, 3, CANDY.vanilla, 1.4); box(ctx, -10, 10, 20, 5, 2, CANDY.gold, 1.2);
  ctx.beginPath(); ctx.moveTo(0, -5 + Math.sin(t * 9)); ctx.quadraticCurveTo(6, 4, 0, 8); ctx.quadraticCurveTo(-6, 4, 0, -5 + Math.sin(t * 9)); ctx.fillStyle = CANDY.tangerine; ctx.fill(); outline(ctx, CANDY.tangerine, 0.9);
  ctx.restore();
}

// ---- What's on the walls -------------------------------------------------------------------------

/** Honeycomb behind everything. */
function comb(ctx, x0, x1, y0, y1, c, seesX) {
  for (let r = y0; r <= y1; r += 1.5) for (let q = x0; q <= x1; q += 1.74) { const x = q + (Math.round(r / 1.5) % 2 ? 0.87 : 0); if (seesX(x)) { ctx.beginPath(); hex(x * T, r * T, 44).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.stroke(); } }
}
function cloud(ctx, x, y, k) { ctx.globalAlpha = 0.85; for (const [dx, dy, r] of [[-34, 4, 20], [-10, -8, 28], [20, -4, 24], [42, 6, 16]]) { ctx.beginPath(); ctx.arc(x + dx * k, y + dy * k, r * k, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); } ctx.globalAlpha = 1; }
function flower(ctx, x, y, k, c, t) { line(ctx, [[x, y], [x + Math.sin(t + x) * 3, y - 46 * k]], EARTH.leafDark, 5 * k); const fx = x + Math.sin(t + x) * 3, fy = y - 50 * k; for (let i = 0; i < 6; i++) ball(ctx, fx + Math.cos(i * TAU / 6) * 13 * k, fy + Math.sin(i * TAU / 6) * 13 * k, 8.5 * k, c, { line: 1.1 }); ball(ctx, fx, fy, 8 * k, CANDY.lemon, { line: 1.1 }); }
function skyWalls(ctx, t, seesX) {
  const g = ctx.createLinearGradient(0, 3 * T, 0, 56 * T); g.addColorStop(0, CANDY.sky); g.addColorStop(0.6, mix(CANDY.sky, '#ffffff', 0.6)); g.addColorStop(1, mix(CANDY.lemon, '#ffffff', 0.55)); ctx.fillStyle = g; ctx.fillRect(0, 0, 54 * T, 59 * T);
  if (seesX(37)) { glow(ctx, 36 * T, 6 * T, 190, CANDY.lemon, 0.8); ball(ctx, 36 * T, 6 * T, 44, CANDY.lemon, { line: 2 }); }
  for (let i = 0; i < 16; i++) { const x = ((hash(i, 3) * 46 + t * 0.25) % 48), y = 5 + hash(i, 4) * 38; if (seesX(x)) cloud(ctx, x * T, y * T, 0.8 + hash(i, 5) * 0.9); }
  // The beanstalk itself, winding all the way up.
  if (seesX(22)) {
    const stalk = Array.from({ length: 56 }, (_, i) => [(22 + Math.sin(i * 0.32) * 3.2) * T, (58 - i) * T]);
    line(ctx, stalk, shade(CANDY.lime, 0.5), 46); line(ctx, stalk, mix(CANDY.lime, EARTH.leafDark, 0.35), 40); line(ctx, stalk.map(([x, y]) => [x - 9, y]), mix(CANDY.lime, '#ffffff', 0.25), 6);
    for (let i = 3; i < 55; i += 4) { const [x, y] = stalk[i], d = i % 8 < 4 ? 1 : -1; poly(ctx, [[x + d * 14, y], [x + d * 50, y - 32], [x + d * 98, y - 14], [x + d * 54, y + 10]], mix(CANDY.lime, EARTH.leafDark, 0.2), 1.8); }
  }
  for (const [x, i] of [[9, 0], [12, 1], [22, 2], [26, 3], [31, 0], [35, 1], [39, 2], [43, 3]]) if (seesX(x)) flower(ctx, x * T, 56 * T, 1 + (i % 2) * 0.35, [CANDY.strawberry, CANDY.bubblegum, CANDY.grape, CANDY.tangerine][i], t);
}
/** An envelope, with a wax seal. */
function letter(ctx, x, y, k, c, a = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k); box(ctx, -15, -10, 30, 20, 2, CANDY.cream, 1.3); line(ctx, [[-14, -9], [0, 3], [14, -9]], shade(CANDY.cream, 0.3), 1.4); ball(ctx, 0, 3, 4, c, { line: 0.8 }); ctx.restore(); }
function postWalls(ctx, t, seesX) {
  comb(ctx, 1, 71, 2, 33, rgba(CANDY.gold, 0.16), seesX);
  for (const [x, y] of [[6, 9], [27, 9], [15, 20], [35, 20], [61, 11], [63, 21], [21, 32], [44, 32]]) if (seesX(x)) { // pigeonholes, stuffed with letters
    box(ctx, x * T - 80, y * T - 112, 160, 92, 6, EARTH.bark, 2);
    for (let i = 0; i < 8; i++) { const px = x * T - 58 + (i % 4) * 39, py = y * T - 90 + Math.floor(i / 4) * 43; rrect(ctx, px - 16, py - 15, 33, 36, 3); ctx.fillStyle = CANDY.darkChocolate; ctx.fill(); if (hash(i, x) > 0.25) letter(ctx, px, py + 8, 0.82, SPRINKLES[(i + x) % SPRINKLES.length], (hash(i, x, 2) - 0.5) * 0.5); }
  }
  for (let i = 0; i < 9; i++) { const x = (hash(i, 9) * 70 + t * (0.7 + hash(i, 2))) % 71, y = 4 + hash(i, 6) * 26; if (seesX(x)) letter(ctx, x * T, y * T + Math.sin(t * 2 + i) * 9, 0.9, SPRINKLES[i % SPRINKLES.length], Math.sin(t * 1.4 + i) * 0.5); }
}
function choirWalls(ctx, t, seesX, sing) {
  comb(ctx, 1, 71, 2, 30, rgba(CANDY.lemon, 0.1), seesX);
  for (const [x, y, h] of [[4, 12, 6], [22, 12, 5], [45, 12, 5], [57, 12, 5], [28, 29, 8], [50, 29, 10]]) if (seesX(x)) for (let i = 0; i < 7; i++) { // golden organ pipes
    const px = x * T + (i - 3) * 25, high = (h - Math.abs(i - 3) * 0.6) * T; box(ctx, px - 10, y * T - high, 20, high, 9, mix(CANDY.gold, CANDY.caramel, 0.25), 1.8); oval(ctx, px, y * T - high * 0.45, 6, 9, CANDY.darkChocolate, { glossy: false, line: 1 });
    if (sing) { const q = (t * 0.7 + i * 0.37) % 1; ctx.globalAlpha = 1 - q; ball(ctx, px + Math.sin(q * 7) * 8, y * T - high - 12 - q * 50, 5, SPRINKLES[i % SPRINKLES.length], { line: 0.9 }); line(ctx, [[px + 5 + Math.sin(q * 7) * 8, y * T - high - 12 - q * 50], [px + 5 + Math.sin(q * 7) * 8, y * T - high - 30 - q * 50]], CANDY.cream, 2); ctx.globalAlpha = 1; }
  }
  if (seesX(52)) { ctx.save(); ctx.translate(52 * T, 13.4 * T); ctx.rotate(Math.sin(t * 1.6) * (sing ? 0.22 : 0.04)); poly(ctx, [[-14, 0], [14, 0], [24, 46], [40, 66], [-40, 66], [-24, 46]], CANDY.gold, 2.4); ball(ctx, 0, 70, 9, CANDY.caramel, { line: 1.5 }); ctx.restore(); }
}
function vaultWalls(ctx, t, seesX) {
  comb(ctx, 1, 67, 2, 44, rgba(CANDY.lemon, 0.14), seesX);
  for (const [x, y] of [[23, 15], [31, 15], [49, 15], [57, 15], [32, 28], [57, 28]]) if (seesX(x)) { // shelf after shelf, with only the dust left on them
    for (let r = 0; r < 3; r++) { box(ctx, x * T - 86, y * T - 40 - r * 46, 172, 8, 3, EARTH.bark, 1.5); oval(ctx, x * T - 40 + r * 34, y * T - 43 - r * 46, 15, 2.6, mix(CANDY.bubblegum, CANDY.toffee, 0.3), { line: 0.8 }); }
    line(ctx, [[x * T + 82, y * T - 140], [x * T + 52, y * T - 128], [x * T + 80, y * T - 106]], rgba('#ffffff', 0.4), 1.4);
  }
  if (seesX(10)) { ball(ctx, 14 * T, 6.4 * T, 78, CANDY.gold, { line: 3 }); ball(ctx, 14 * T, 6.4 * T, 56, mix(CANDY.gold, CANDY.caramel, 0.4), { line: 2 }); for (let i = 0; i < 6; i++) line(ctx, [[14 * T, 6.4 * T], [14 * T + Math.cos(i * TAU / 6 + 0.3) * 44, 6.4 * T + Math.sin(i * TAU / 6 + 0.3) * 44]], CANDY.lemon, 7); ball(ctx, 14 * T, 6.4 * T, 13, CANDY.cherry, { line: 1.6 }); }
  for (const [x0, x1, y] of [[2, 20, 20], [23, 44, 20], [48, 64, 20], [8, 60, 32]]) for (let x = x0 + 1; x < x1; x += 2.3) if (seesX(x)) { const k = (t * 0.45 + hash(Math.round(x * 7), 3)) % 1; ctx.globalAlpha = 1 - k; ball(ctx, x * T, y * T + 8 + k * 120, 4, CANDY.gold, { line: 0.8 }); ctx.globalAlpha = 1; }
  // The cracked pipe that all the fizzy pink syrup is coming out of.
  if (seesX(56)) { for (const [a, b] of [[[60, 41], [55.4, 41]], [[54.4, 41.3], [50, 42]]]) tube(ctx, () => { ctx.beginPath(); ctx.moveTo(a[0] * T, a[1] * T); ctx.lineTo(b[0] * T, b[1] * T); }, CANDY.mint, 34); for (let i = 0; i < 10; i++) { const q = (t * 0.4 + i / 10) % 1; ctx.globalAlpha = 1 - q * 0.8; ball(ctx, (54.9 + Math.sin(i * 2 + q * 6) * 1.1) * T, (41 - q * 5) * T, 5 + (i % 4) * 3, CANDY.bubblegum, { line: 1.2 }); } ctx.globalAlpha = 1; }
}
export const DECO = { sky: skyWalls, post: postWalls, choir: choirWalls, vault: vaultWalls };

/** Somebody pops up by the way out of the vault, in a tiny barrister's wig. up: 0..1. */
export function wiggedMumbles(ctx, x, y, up, t) {
  if (up <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 90, y - 160, 180, 160); ctx.clip(); ctx.translate(x, y + 92 * (1 - up) + Math.sin(t * 2) * 3);
  oval(ctx, 0, -30, 46, 48, CANDY.grape, { line: 2.4 });
  eyes(ctx, 0, -46, 12, 9, t);
  ctx.beginPath(); ctx.arc(0, -26, 15, 0.25, Math.PI - 0.25); ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
  for (const [dx, dy] of [[-30, -68], [-18, -78], [0, -82], [18, -78], [30, -68], [-36, -55], [36, -55], [-38, -42], [38, -42]]) ball(ctx, dx, dy, 10, CANDY.cream, { line: 1.4 });
  poly(ctx, [[-8, 8], [8, 8], [11, 30], [-11, 30]], '#ffffff', 1.4);
  ctx.restore();
}
