// Drawing for the Midnight Tailors' adventure levels (nightmaps.js): owls and
// crow stagehands, washing lines, chandeliers, barn lamps, places to hide, and
// what's out past the round window. T units to a tile, like nestsky.js.
import * as N from './nest.js';
import { crow, owl } from './nightart.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, gloss, hash, litFill, mix, outline, oval, poly, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';
import { drawBurglar } from '../art/characters.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2, T = 48, FONT = (n) => `800 ${n}px "Baloo 2",system-ui,sans-serif`;
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, edge = 1.5) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const words = (ctx, text, x, y, n, c, edge) => { ctx.font = FONT(n); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = n * 0.2; ctx.strokeText(text, x, y); } ctx.fillStyle = c; ctx.fillText(text, x, y); };
const NAVY = mix(CANDY.blackberry, CANDY.blueberry, 0.35), DEEP = mix(NAVY, CANDY.licorice, 0.45);

export const WALLS = { hedge: mix(NAVY, CANDY.sky, 0.12), line: mix(NAVY, CANDY.sky, 0.2), stage: mix(CANDY.berryRed, CANDY.licorice, 0.55), attic: mix(EARTH.bark, CANDY.licorice, 0.45) };
export const OUTSIDE = {
  hedge: [mix(EARTH.leafDark, CANDY.licorice, 0.35), mix(EARTH.soilDark, CANDY.licorice, 0.2), CANDY.lime], line: [mix(NAVY, CANDY.licorice, 0.25), DEEP, CANDY.sky],
  stage: [mix(EARTH.bark, CANDY.licorice, 0.2), mix(EARTH.bark, CANDY.licorice, 0.5), CANDY.caramel], attic: [mix(EARTH.bark, CANDY.toffee, 0.2), mix(EARTH.bark, CANDY.licorice, 0.35), CANDY.caramel],
};
/** What you hide in, in each place. */
export const HIDE = { hedge: 'some hay', line: 'a washing basket', stage: 'a cardboard tree', attic: 'a pile of socks' };

// ---- The night watch ------------------------------------------------------------------------------
/** An owl as big as the farmer (or a crow, in the theater). Guards wear buckets. */
export function watcher(ctx, a, t, look) {
  const asleep = a.st === 'sleep', still = asleep || a.st === 'dizzy' || a.st === 'gummed' || a.kind === 'perch', k = 2.5, up = still ? 0.05 : 0.22, bob = still ? 0 : Math.abs(Math.sin(a.gait * 0.7)) * 5;
  shadow(ctx, 0, -1, 26, 6, 0.3);
  if (a.kind === 'perch') box(ctx, -24, -12, 48, 12, 4, EARTH.bark, 1.6);
  for (const d of [-1, 1]) line(ctx, [[d * 8, -14], [d * 9 + (still ? 0 : Math.sin(a.gait + d) * 5), -2]], CANDY.tangerine, 4.5);
  ctx.save(); ctx.translate(0, (a.kind === 'perch' ? -50 : -42) - bob); ctx.scale(k * (look === 'stage' ? a.dir * 1.05 : 1), k);
  (look === 'stage' ? crow : owl)(ctx, still ? 0 : t, up);
  if (a.kind === 'guard') { const y = look === 'stage' ? -12 : -14, x = look === 'stage' ? 8 : 0; poly(ctx, [[x - 8, y], [x + 8, y], [x + 6, y - 9], [x - 6, y - 9]], EARTH.stone, 0.9); line(ctx, [[x - 9, y], [x + 9, y]], shade(EARTH.stone, 0.3), 1.6); }
  if (asleep) { if (look === 'stage') oval(ctx, 10.5, -7.5, 2.9, 2.9, CANDY.grape, { glossy: false, line: 0.5 }); else for (const d of [-1, 1]) { oval(ctx, d * 4.6, -5, 5.2, 5.2, mix(EARTH.bark, CANDY.peanut, 0.45), { glossy: false, line: 0.8 }); line(ctx, [[d * 4.6 - 3, -4], [d * 4.6 + 3, -4]], EARTH.bark, 1); } }
  ctx.restore();
  if (!asleep && look !== 'stage') ball(ctx, a.dir * 24, -40 - bob, 6, CANDY.lemon, { line: 1.3 }); // the lamp, on the side it's looking
}

// ---- Things in the way, and things to hide in ------------------------------------------------------
export function hideout(ctx, look, x, y, i, front) {
  if (!front) shadow(ctx, x, y - 1, 38, 7, 0.3);
  if (look === 'hedge') { box(ctx, x - 40, y - 58, 80, 58, 12, CANDY.gold, 2); for (let k = 0; k < 9; k++) line(ctx, [[x - 32 + (k * 29) % 64, y - 12 - (k * 17) % 40], [x - 20 + (k * 29) % 60, y - 16 - (k * 17) % 40]], shade(CANDY.gold, 0.25), 2); for (const d of [-18, 18]) line(ctx, [[x + d, y - 57], [x + d, y - 2]], CANDY.berryRed, 3); return; }
  if (look === 'line') {
    for (const [k, c] of [CANDY.strawberry, CANDY.sky, CANDY.lemon].entries()) oval(ctx, x - 20 + k * 20, y - 46 - (k % 2) * 6, 17, 12, c, { line: 1.5 });
    poly(ctx, [[x - 40, y - 44], [x + 40, y - 44], [x + 31, y], [x - 31, y]], CANDY.caramel, 2); for (let k = 0; k < 3; k++) line(ctx, [[x - 37 + k * 2.4, y - 34 + k * 12], [x + 37 - k * 2.4, y - 34 + k * 12]], shade(CANDY.caramel, 0.25), 2.4); return;
  }
  if (look === 'stage') { box(ctx, x - 9, y - 34, 18, 34, 2, EARTH.bark, 1.8); for (const [dx, dy, r] of [[-20, -42, 19], [20, -42, 19], [0, -62, 23]]) ball(ctx, x + dx, y + dy, r, CANDY.mint, { glossy: false, line: 2 }); line(ctx, [[x + 14, y - 30], [x + 32, y - 1]], CANDY.caramel, 4); return; } // (cardboard, with a prop at the back)
  for (let k = 0; k < 9; k++) { const row = k < 4 ? 0 : k < 7 ? 1 : 2, n = [4, 3, 2][row], j = k - [0, 4, 7][row]; sock(ctx, x - (n - 1) * 11 + j * 22, y - 10 - row * 17, SPRINKLES[(k + i) % SPRINKLES.length], 1.25, (hash(k, i) - 0.5) * 0.9); }
}
function sock(ctx, x, y, c, k = 1, a = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k);
  ctx.beginPath(); ctx.moveTo(-5, -13); ctx.lineTo(5, -13); ctx.lineTo(5, 0); ctx.quadraticCurveTo(15, 2, 14, 8); ctx.quadraticCurveTo(4, 12, -3, 8); ctx.quadraticCurveTo(-6, 4, -5, -13); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.3);
  line(ctx, [[-5, -8], [5, -8]], CANDY.cream, 2.6); ctx.restore();
}
/** Signs you can just read. */
export function placard(ctx, x, y, text) {
  const w = text.length * 14 + 30;
  for (const d of [-0.32, 0.32]) line(ctx, [[x + w * d, y - 17], [x + w * d, y - 32]], CANDY.cream, 2);
  box(ctx, x - w / 2, y - 19, w, 36, 7, CANDY.cream, 2); words(ctx, text, x, y + 7, 20, CANDY.berryRed);
}

// ---- Washing lines ---------------------------------------------------------------------------------
const HIGH = 1.78; // how far over your feet the line is
function wash(ctx, x, y, i, t) { // a shirt, a sheet, trousers or a spotty hanky
  const c = SPRINKLES[i % SPRINKLES.length], sway = Math.sin(t * 2 + i) * 4;
  if (i % 4 === 0) { poly(ctx, [[x - 12, y], [x + 12, y], [x + 24, y + 12], [x + 15, y + 19], [x + 12 + sway, y + 40], [x - 12 + sway, y + 40], [x - 15, y + 19], [x - 24, y + 12]], c, 1.6); } else if (i % 4 === 1) sock(ctx, x, y + 14, c, 1.1, sway * 0.03); else if (i % 4 === 2) poly(ctx, [[x - 13, y], [x + 13, y], [x + 16 + sway, y + 42], [x + 4 + sway, y + 42], [x, y + 16], [x - 4 + sway, y + 42], [x - 16 + sway, y + 42]], c, 1.6); else { poly(ctx, [[x - 16, y], [x + 16, y], [x + 15 + sway, y + 30], [x - 16 + sway, y + 30]], c, 1.6); for (const [dx, dy] of [[-7, 9], [6, 12], [-2, 21]]) ball(ctx, x + dx + sway * 0.5, y + dy, 3, '#ffffff', { glossy: false, line: 0 }); }
  for (const d of [-8, 8]) box(ctx, x + d - 2, y - 6, 4, 11, 1.5, CANDY.caramel, 0.8);
}
export function lines(ctx, s, t) {
  s.map.tracks.forEach((tr, i) => {
    const pts = tr.ways[0], up = pts.map(([x, y]) => [x * T, (y - HIGH) * T]), L = N.trackLong(pts);
    for (const [x, y] of [pts[0], pts.at(-1)]) { tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x * T, y * T); ctx.lineTo(x * T, (y - HIGH - 0.35) * T); }, EARTH.bark, 8); ball(ctx, x * T, (y - HIGH) * T, 9, CANDY.gold, { line: 1.6 }); }
    line(ctx, up, DEEP, 6); line(ctx, up, CANDY.cream, 3.2);
    const c = s.carts[i];
    for (let d = 2.4, k = 0; d < L - 1.5; d += 2.3, k++) { const q = N.alongTrack(pts, d); if (Math.abs(d - c.d) < 1.7 || (s.map.beams ?? []).some(([j, x]) => j === i && Math.abs(x - q.x) < 1.3)) continue; ctx.save(); ctx.globalAlpha *= 0.85; wash(ctx, q.x * T, (q.y - HIGH) * T, k + i * 3, t); ctx.restore(); }
  });
}
/** A coat hanger with a wheel: hold on! */
export function hanger(ctx, s, i, t) {
  const c = s.carts[i], q = N.cartAt(s, i), x = q.x * T, y = (q.y - HIGH) * T;
  if (c.st === 'gone') return;
  ball(ctx, x, y, 8, CANDY.cherry, { line: 1.5 });
  line(ctx, [[x, y + 6], [x, y + 16], [x - 20, y + 27], [x + 20, y + 27], [x, y + 16]], shade(CANDY.tangerine, 0.4), 6); line(ctx, [[x, y + 6], [x, y + 16], [x - 20, y + 27], [x + 20, y + 27], [x, y + 16]], CANDY.tangerine, 3.4);
  if (c.st === 'idle' && s.me.cart !== i) { const b = Math.sin(t * 4) * 4; poly(ctx, [[x - 10, y - 32 + b], [x + 10, y - 32 + b], [x, y - 18 + b]], CANDY.lemon, 1.8); }
}
/** Flapping aprons, right across the line: tuck up! */
export function aprons(ctx, s, t) {
  for (const [i, x] of s.map.beams ?? []) {
    const pts = s.map.tracks[i].ways[0], k = pts.findIndex(([px], j) => j && x <= px), [x0, y0] = pts[k - 1], [x1, y1] = pts[k], y = (y0 + (y1 - y0) * (x - x0) / (x1 - x0) - HIGH) * T, px = x * T, f = Math.sin(t * 7 + x) * 7;
    poly(ctx, [[px - 25, y], [px + 25, y], [px + 30 + f, y + 44], [px + f, y + 52], [px - 30 + f, y + 44]], CANDY.lemon, 2.2);
    for (const d of [-14, 0, 14]) line(ctx, [[px + d, y + 3], [px + d * 1.2 + f, y + 45]], CANDY.cherry, 5);
    for (const d of [-20, 20]) box(ctx, px + d - 3, y - 8, 6, 15, 2, CANDY.caramel, 1);
  }
}
/** A clothespin as big as a bench, swinging along. */
export function bigPeg(ctx, x, y, w, t) {
  for (const d of [-0.38, 0.38]) line(ctx, [[x + w * d, y + 4], [x + w * d * 0.6, y - 74]], CANDY.cream, 2);
  box(ctx, x - w / 2, y, w, 9, 4, CANDY.caramel, 1.8); box(ctx, x - w / 2 + 5, y + 10, w - 5, 9, 4, CANDY.caramel, 1.8);
  for (const d of [-6, 0, 6]) { ctx.beginPath(); ctx.arc(x + d, y + 9, 7, 0, TAU); ctx.strokeStyle = EARTH.stone; ctx.lineWidth = 2.4; ctx.stroke(); }
}
/** A patchwork parachute, for floating down. */
export function canopy(ctx, t, dir) {
  ctx.save(); ctx.translate(0, -96 + Math.sin(t * 4) * 2); ctx.rotate(dir * 0.05);
  for (const d of [-1, -0.4, 0.4, 1]) line(ctx, [[d * 48, 8], [d * 9, 44]], CANDY.cream, 1.8);
  for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 5, b = a + Math.PI / 5; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(Math.cos(a) * 52, 8 + Math.sin(a) * 38); ctx.arc(0, 8, 44, a, b); ctx.lineTo(Math.cos(b) * 52, 8 + Math.sin(b) * 38); ctx.closePath(); const c = SPRINKLES[i % SPRINKLES.length]; ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.6); }
  ctx.restore();
}

// ---- The theater and the attic -----------------------------------------------------------------------
export function chandeliers(ctx, s, t) {
  (s.map.chandeliers ?? []).forEach((c, i) => {
    const d = s.drops[i], rest = c.top + 1.5, low = c.y - 0.35, back = N.DROP + N.STARS;
    const k = !d ? 0 : d < N.DROP ? (d / N.DROP) ** 2 : d < back ? 1 : Math.max(0, 1 - (d - back)), x = c.x * T + (d ? 0 : Math.sin(t * 1.3) * 5), y = (rest + (low - rest) * k) * T;
    line(ctx, [[c.x * T, c.top * T], [x, y - 26]], CANDY.gold, 4);
    glow(ctx, x, y - 8, 110, CANDY.lemon, 0.4);
    poly(ctx, [[x - 12, y - 28], [x + 12, y - 28], [x + 52, y - 4], [x + 40, y + 12], [x - 40, y + 12], [x - 52, y - 4]], CANDY.vanilla, 2); // (sponge cake and icing)
    for (let j = 0; j < 7; j++) { const px = x - 45 + j * 15; ball(ctx, px, y + 6 + (j % 2) * 5, 7, CANDY.bubblegum, { line: 1 }); if (j % 2 === 0) { box(ctx, px - 3, y - 24, 6, 15, 2, SPRINKLES[j % SPRINKLES.length], 1); oval(ctx, px, y - 30 + Math.sin(t * 9 + j), 3, 5, CANDY.lemon, { line: 0.8 }); } }
  });
}
export function lamps(ctx, s, t) {
  for (const l of s.map.lamps ?? []) {
    const on = N.lit(s, l), x = (l.x0 + l.x1) / 2 * T, top = (l.y - l.high) * T, y = l.y * T;
    if (on) { const g = ctx.createLinearGradient(0, top, 0, y); g.addColorStop(0, rgba(CANDY.lemon, 0.62)); g.addColorStop(1, rgba(CANDY.lemon, 0.26 + Math.sin(t * 6) * 0.02)); ctx.beginPath(); ctx.moveTo(x - 16, top + 12); ctx.lineTo(x + 16, top + 12); ctx.lineTo(l.x1 * T, y); ctx.lineTo(l.x0 * T, y); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); }
    line(ctx, [[x, top - 30], [x, top]], CANDY.licorice, 4);
    const c = { red: CANDY.cherry, green: CANDY.lime, gold: CANDY.gold }[l.kind];
    poly(ctx, [[x - 10, top - 6], [x + 10, top - 6], [x + 27, top + 14], [x - 27, top + 14]], c, 2); oval(ctx, x, top + 15, 18, 5, on ? CANDY.lemon : EARTH.stone, { glossy: false, line: 1.2 });
  }
}
/** Getting found by the light: a ring that fills up. */
export function glare(ctx, p) { if (p.glare > 0.02) { ctx.beginPath(); ctx.arc(p.x * T, (p.y - 2.2) * T, 13, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, p.glare)); ctx.strokeStyle = CANDY.lemon; ctx.lineWidth = 6; ctx.stroke(); } }
/** Stars round your head, when you're only pretending. */
export function deadStars(ctx, x, y, t) { for (let i = 0; i < 4; i++) { const w = t * 3 + i * TAU / 4; sparkle(ctx, x + Math.cos(w) * 26, y + Math.sin(w) * 7, 7, 0.5, SPRINKLES[i]); } }

// ---- What's on the walls -------------------------------------------------------------------------------
function stars(ctx, m, t, seesX, y1) { for (let i = 0; i < 90; i++) { const x = hash(i, 1) * 86, y = 2 + hash(i, 2) * y1; if (seesX(x)) sparkle(ctx, x * T, y * T, 2 + hash(i, 3) * 3, (t * 0.2 + hash(i, 4)) % 1, '#ffffff'); } }
function moon(ctx, x, y, t) { glow(ctx, x * T, y * T, 210, CANDY.vanilla, 0.5); ball(ctx, x * T, y * T, 46, CANDY.vanilla, { line: 2 }); for (const [dx, dy, r] of [[-14, -8, 8], [12, 10, 10], [10, -18, 5]]) oval(ctx, x * T + dx, y * T + dy, r, r * 0.8, shade(CANDY.vanilla, 0.1), { glossy: false, line: 0 }); }
function hedgeWalls(ctx, t, seesX) {
  stars(ctx, null, t, seesX, 11); if (seesX(60)) moon(ctx, 61, 10.6, t); if (seesX(30)) moon(ctx, 30, 7.6, t);
  for (const [x0, x1, y, high] of [[3, 20, 18, 6], [24, 47, 18, 10], [52, 70, 18, 8], [9, 36, 28, 5], [41, 68, 28, 6]]) for (let x = x0, i = 0; x < x1; x += 2.6, i++) if (seesX(x)) { // corn as tall as trees
    const h = (high - hash(i, x0) * 1.6) * T, px = x * T, py = y * T, c = mix(EARTH.leafDark, NAVY, 0.35), w = Math.sin(t * 0.9 + x) * 7;
    line(ctx, [[px, py], [px + w * 0.4, py - h * 0.5], [px + w, py - h]], c, 12);
    for (let k = 1; k < 5; k++) { const d = k % 2 ? 1 : -1, ly = py - h * k / 5; poly(ctx, [[px, ly], [px + d * 38, ly - 34], [px + d * 74, ly - 8], [px + d * 36, ly - 14]], c, 1.4); }
    if (i % 2) { oval(ctx, px + 13, py - h * 0.55, 11, 27, mix(CANDY.gold, NAVY, 0.2), { line: 1.8 }); poly(ctx, [[px + 2, py - h * 0.55 + 28], [px + 25, py - h * 0.55 + 28], [px + 21, py - h * 0.55]], c, 1.4); }
  }
  if (seesX(52)) { const x = 55 * T, y = 28 * T; line(ctx, [[x, y], [x, y - 190]], EARTH.bark, 10); line(ctx, [[x - 82, y - 140], [x + 82, y - 140]], CANDY.tangerine, 26); box(ctx, x - 30, y - 158, 60, 88, 8, CANDY.tangerine, 2); ball(ctx, x, y - 186, 28, CANDY.peanut, { line: 2 }); eyes(ctx, x, y - 190, 9, 6, t); oval(ctx, x, y - 208, 46, 9, CANDY.gold, { line: 2 }); poly(ctx, [[x - 24, y - 210], [x + 24, y - 210], [x + 8, y - 256], [x - 14, y - 250]], CANDY.gold, 2); }
}
function lineWalls(ctx, t, seesX) {
  const g = ctx.createLinearGradient(0, 4 * T, 0, 32 * T); g.addColorStop(0, DEEP); g.addColorStop(1, mix(NAVY, CANDY.sky, 0.45)); ctx.fillStyle = g; ctx.fillRect(0, 0, 85 * T, 35 * T);
  stars(ctx, null, t, seesX, 24); if (seesX(50)) moon(ctx, 51, 7.4, t);
  for (const [x0, y, x1] of [[3, 20.4, 17], [19, 23.6, 57], [19, 7, 57], [59, 6, 75], [63, 20.4, 75]]) { // a line of sheets, blowing about
    line(ctx, [[x0 * T, y * T], [x1 * T, y * T]], rgba(CANDY.cream, 0.6), 3);
    for (let x = x0 + 1.5, i = 0; x < x1 - 2.6; x += 4.4, i++) if (seesX(x + 1)) { const f = Math.sin(t * 1.6 + x) * 16, c = mix(SPRINKLES[(i + Math.round(x0)) % SPRINKLES.length], NAVY, 0.45), px = x * T, py = y * T; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 116, py); ctx.quadraticCurveTo(px + 112 + f, py + 60, px + 118 + f, py + 122); ctx.quadraticCurveTo(px + 60, py + 108 + f, px + f, py + 124); ctx.quadraticCurveTo(px - 6 + f, py + 60, px, py); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.8); for (let k = 0; k < 4; k++) { const qx = px + 16 + (k % 2) * 48 + f * 0.4, qy = py + 16 + Math.floor(k / 2) * 48; rrect(ctx, qx, qy, 34, 34, 4); ctx.fillStyle = rgba('#ffffff', 0.14); ctx.fill(); } }
  }
  for (const [x, y] of [[33, 31], [57, 18], [74, 31]]) if (seesX(x)) { const px = x * T, py = y * T; line(ctx, [[px - 70, py], [px + 60, py], [px + 74, py - 22], [px + 60, py - 42], [px - 66, py - 42]], EARTH.stone, 7); ball(ctx, px + 72, py - 22, 17, CANDY.sky, { line: 2 }); poly(ctx, [[px - 66, py - 48], [px - 100, py - 52], [px - 100, py + 8], [px - 66, py + 4]], CANDY.sky, 2); } // safety pins
}
function drape(ctx, x, y, h, w, c, d) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d * w, y); ctx.quadraticCurveTo(x + d * w * 0.9, y + h * 0.55, x + d * w * 0.24, y + h * 0.72); ctx.lineTo(x + d * w * 0.3, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 2); for (const k of [0.25, 0.5]) line(ctx, [[x + d * w * k, y + 4], [x + d * w * k * 0.5, y + h * 0.7]], shade(c, 0.22), 2.5); }
function stageWalls(ctx, t, seesX) {
  for (const [x, y, w, h] of [[16, 6, 22, 12], [42, 4, 28, 14], [2, 11, 14, 7], [6, 22, 26, 6], [36, 21, 34, 7]]) {
    if (h > 8) { const g = ctx.createLinearGradient(0, y * T, 0, (y + h) * T); g.addColorStop(0, mix(NAVY, CANDY.sky, 0.25)); g.addColorStop(1, mix(CANDY.grape, CANDY.sky, 0.35)); ctx.fillStyle = g; ctx.fillRect(x * T, y * T, w * T, h * T); }
    for (const d of [-1, 1]) if (seesX(d < 0 ? x : x + w) || seesX(x + w / 2)) drape(ctx, (d < 0 ? x : x + w) * T, y * T, h * T, Math.min(150, w * 9), mix(CANDY.berryRed, CANDY.licorice, 0.15), -d);
    for (let i = 0; i < w / 2; i++) if (seesX(x + i * 2 + 1)) oval(ctx, (x + i * 2 + 1) * T, y * T + 2, 50, 24, CANDY.berryRed, { line: 2 });
  }
  for (const [x, y, k] of [[21, 9.4, 1], [31, 8.6, 1.2], [49, 6.7, 1.1], [60, 7, 1.3], [67, 6.6, 0.9]]) if (seesX(x)) { const b = Math.sin(t + x) * 6; line(ctx, [[x * T, (y - 3) * T], [x * T, y * T + b]], CANDY.cream, 2); const pts = Array.from({ length: 10 }, (_, i) => { const r = (i % 2 ? 13 : 30) * k, a = i * TAU / 10 - Math.PI / 2; return [x * T + Math.cos(a) * r, y * T + b + Math.sin(a) * r]; }); poly(ctx, pts, CANDY.gold, 2); } // cardboard stars, on strings
  for (const [x, y, c] of [[42.4, 18, CANDY.lime], [28, 18, CANDY.mint]]) if (seesX(x + 5)) for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc((x + 2 + i * 2.6) * T, (y + 0.6) * T, 82, Math.PI, 0); ctx.closePath(); ctx.fillStyle = mix(c, NAVY, 0.45); ctx.fill(); outline(ctx, mix(c, NAVY, 0.45), 2); }
  for (const [x, y] of [[41, 28], [49, 28], [58, 28], [21, 28]]) if (seesX(x)) { box(ctx, x * T - 44, y * T - 150, 88, 96, 8, CANDY.gold, 2.4); box(ctx, x * T - 34, y * T - 140, 68, 76, 5, mix(CANDY.sky, NAVY, 0.4), 1.4); for (let i = 0; i < 6; i++) ball(ctx, x * T + (i < 3 ? -39 : 39), y * T - 134 + (i % 3) * 32, 5.5, CANDY.lemon, { line: 1 }); } // dressing-room mirrors
  if (seesX(6)) { box(ctx, 5 * T - 60, 18 * T - 100, 120, 100, 8, CANDY.grape, 2.2); box(ctx, 5 * T - 44, 18 * T - 86, 88, 44, 6, DEEP, 1.6); words(ctx, 'TICKETS', 5 * T, 18 * T - 16, 21, CANDY.lemon); }
}
function jar(ctx, x, y, c, t) { glow(ctx, x, y - 22, 46, c, 0.42 + Math.sin(t * 2 + x) * 0.08); box(ctx, x - 14, y - 36, 28, 36, 8, c, 1.8); box(ctx, x - 12, y - 43, 24, 8, 3, CANDY.caramel, 1.3); gloss(ctx, x - 7, y - 27, 7, 0.7); }
function atticWalls(ctx, t, seesX) {
  for (const [x0, x1, y0, y1] of [[2, 22, 22, 30], [22, 44, 20, 30], [48, 68, 18, 30], [6, 30, 6, 16], [34, 60, 4, 16]]) {
    for (let x = x0; x < x1; x += 1.5) if (seesX(x)) line(ctx, [[x * T, y0 * T], [x * T, y1 * T]], rgba(CANDY.licorice, 0.25), 2.5);
    for (let x = x0 + 3; x < x1; x += 7) if (seesX(x)) { line(ctx, [[x * T, y1 * T], [x * T, y0 * T]], shade(EARTH.bark, 0.25), 18); line(ctx, [[x * T, (y0 + 2.6) * T], [(x + 2) * T, y0 * T]], shade(EARTH.bark, 0.25), 11); line(ctx, [[x * T, (y0 + 2.6) * T], [(x - 2) * T, y0 * T]], shade(EARTH.bark, 0.25), 11); }
  }
  for (const [x0, x1, y] of [[24, 42, 22.4], [7, 29, 8], [37, 50, 5.8]]) { line(ctx, [[x0 * T, y * T], [x1 * T, y * T]], CANDY.cream, 2); for (let x = x0 + 1, i = 0; x < x1; x += 1.7, i++) if (seesX(x)) sock(ctx, x * T, y * T + 15, mix(SPRINKLES[i % SPRINKLES.length], CANDY.licorice, 0.2), 1.2, Math.sin(t * 1.5 + i) * 0.12); } // every odd sock there ever was
  for (const [x, y] of [[50.4, 22.4], [57, 27], [64.6, 21.6], [40, 27.4], [13, 25]]) if (seesX(x)) { box(ctx, x * T - 66, y * T, 132, 9, 3, EARTH.bark, 1.6); for (let i = 0; i < 4; i++) jar(ctx, x * T - 48 + i * 32, y * T, [CANDY.mint, CANDY.lemon, CANDY.bubblegum, CANDY.sky][(i + Math.round(x)) % 4], t); }
  if (seesX(56)) porthole(ctx, 57.4 * T, 9.4 * T, 88, t, 0.35);
}
export const DECO = { hedge: hedgeWalls, line: lineWalls, stage: stageWalls, attic: atticWalls };

// ---- Out past the window ---------------------------------------------------------------------------------
/** One of the six: a hump, a long neck and a glowing wink. */
function monster(ctx, x, y, k, i, t, show) {
  const c = [CANDY.mint, CANDY.sky, CANDY.bubblegum, CANDY.lemon, CANDY.lime, CANDY.grape][i], d = i % 2 ? -1 : 1, bob = Math.sin(t * 1.1 + i * 1.7) * 5, dark = mix(DEEP, c, 0.18);
  ctx.save(); ctx.globalAlpha *= show; ctx.translate(x, y + bob); ctx.scale(k * d, k); glow(ctx, 0, -40, 105, c, 0.5);
  for (const [dx, r] of [[-62, 20], [-28, 28]]) { ctx.beginPath(); ctx.arc(dx, 4, r, Math.PI, 0); ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.stroke(); }
  for (const [col, w] of [[c, 26], [dark, 21]]) { ctx.beginPath(); ctx.moveTo(14, 6); ctx.bezierCurveTo(8, -34, 34, -46, 26, -78); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }
  ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(34, -84, 27, 18, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(34, -84, 27, 18, 0, 0, TAU); ctx.stroke();
  const wink = Math.sin(t * 1.8 + i * 1.3) > 0.55;
  if (wink) { ctx.beginPath(); ctx.arc(38, -86, 7, 0.2, Math.PI - 0.2); ctx.strokeStyle = CANDY.lemon; ctx.lineWidth = 3.4; ctx.stroke(); } else for (const [ex, er, ec] of [[38, 7.5, CANDY.lemon], [40, 3.2, DEEP]]) { ctx.fillStyle = ec; ctx.beginPath(); ctx.arc(ex, -88, er, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.arc(44, -82, 9, 0.5, 2); ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.stroke(); // (smiling)
  ctx.restore();
}
/** The round window and the bay. seen: 0..1, how many of them have shown themselves. */
function porthole(ctx, x, y, r, t, seen) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  const g = ctx.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, DEEP); g.addColorStop(0.55, mix(NAVY, CANDY.sky, 0.4)); g.addColorStop(0.56, mix(NAVY, CANDY.blueberry, 0.4)); g.addColorStop(1, DEEP); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  for (let i = 0; i < 14; i++) sparkle(ctx, x + (hash(i, 7) - 0.5) * r * 1.8, y - hash(i, 8) * r * 0.9, r * 0.018, (t * 0.2 + i * 0.13) % 1, '#ffffff');
  if (seen > 0.4) for (let i = 0; i < 6; i++) { const [dx, dy, k] = [[-0.58, 0.18, 0.42], [0.1, 0.14, 0.36], [0.66, 0.2, 0.42], [-0.32, 0.46, 0.55], [0.36, 0.5, 0.58], [-0.02, 0.8, 0.66]][i]; const show = Math.max(0, Math.min(1, (seen - 0.4) * 10 - i * 0.8)); if (show) monster(ctx, x + dx * r, y + dy * r, k * r / 130, i, t, show); }
  for (let i = 0; i < 7; i++) { const fx = x + (((hash(i, 5) * 2.6 + t * 0.03 * (i % 2 ? 1 : -1)) % 2.6 + 2.6) % 2.6 - 1.3) * r, fy = y + (0.02 + hash(i, 6) * 0.75) * r, fr = r * 0.55, q = ctx.createRadialGradient(fx, fy, 1, fx, fy, fr); q.addColorStop(0, 'rgba(255,255,255,0.24)'); q.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = q; ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = shade(EARTH.bark, 0.3); ctx.lineWidth = r * 0.19; ctx.stroke(); ctx.strokeStyle = EARTH.bark; ctx.lineWidth = r * 0.14; ctx.stroke();
  for (let i = 0; i < 8; i++) ball(ctx, x + Math.cos(i * TAU / 8) * r, y + Math.sin(i * TAU / 8) * r, r * 0.034, CANDY.gold, { line: 1 });
}
/** The end of the arc: the Burglar's shaky flashlight, and six somethings winking in the fog. secs: how long you've been looking. */
export function lookOut(ctx, W, H, secs, t) {
  const k = Math.min(1, secs * 2.5), r = Math.min(W * 0.44, H * 0.36), x = W / 2, y = H * 0.42;
  ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = mix(EARTH.bark, CANDY.licorice, 0.6); ctx.fillRect(0, 0, W, H);
  porthole(ctx, x, y, r, t, Math.min(1, secs / N.LOOKOUT + 0.2));
  const bx = x - r * 0.98, by = Math.min(H - 14, y + r * 1.32), z = r / 95, sx = Math.sin(t * 17) * 1.5, aim = [x + Math.sin(t * 0.9) * r * 0.5, y + r * 0.28 + sx * 3];
  const hx = bx + 24 * z, hy = by - 24 * z, w = Math.atan2(aim[1] - hy, aim[0] - hx), far = Math.hypot(aim[0] - hx, aim[1] - hy) * 1.25;
  const g = ctx.createRadialGradient(hx, hy, 4, hx, hy, far); g.addColorStop(0, rgba(CANDY.lemon, 0.6)); g.addColorStop(1, rgba(CANDY.lemon, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.arc(hx, hy, far, w - 0.16, w + 0.16); ctx.closePath(); ctx.fill();
  drawBurglar(ctx, bx + sx, by, z * 1.1, t, { dir: 1, walk: 0 });
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(w); box(ctx, -16 * z, -4 * z, 18 * z, 8 * z, 2 * z, CANDY.cherry, 1.6); box(ctx, 0, -6 * z, 7 * z, 12 * z, 2 * z, CANDY.gold, 1.4); ctx.restore();
  const say = secs < 2.4 ? 'L-l-look! Out there!' : secs < 4.6 ? 'One... two... three...' : 'SIX of them!'; words(ctx, say, x, Math.min(H - 12, y + r * 1.32), Math.min(38, W / 13), CANDY.lemon, DEEP);
  ctx.restore();
}
