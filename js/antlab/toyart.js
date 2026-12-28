// Sugar Ants, The Toybox Coup: drawing the loft and Grandmother's table, all the wind-up
// toys, their towers, the kitten and the shrink-ray (PRD §8.0: palette colours only, light
// from the top-left, darker outlines, soft shadows).
import { TILE, antAt, pointAt } from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball as litBall, oval as litOval, outline, shade, mix, hash, shadow, sparkle, tube, rrect, poly, litFill } from '../art/kit.js';
import { drawFarmer } from '../art/characters.js';
import { DICE, FORT_LIFE, FUSE_TURNS, HOT, PAW_WARN, WAKE, beeOut, laneOf, still } from './toys.js';

const TAU = Math.PI * 2, WHITE = '#ffffff', INK = CANDY.licorice, BRASS = mix(CANDY.gold, CANDY.toffee, 0.25), GINGER = mix(CANDY.cookie, CANDY.caramel, 0.55), CARD = mix(CANDY.peanut, CANDY.cookie, 0.45), STEEL = mix(EARTH.stone, CANDY.sky, 0.3);
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const label = (ctx, text, x, y, size, color) => { ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = color; ctx.strokeText(text, x, y); ctx.fillText(text, x, y); };
const curve = (ctx, color, w, build) => { ctx.beginPath(); build(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
const line = (ctx, pts, color, w) => curve(ctx, color, w, () => pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))));
const dot = (ctx, x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill(); };
const ball = (ctx, x, y, r, color, w = 1.2) => litBall(ctx, x, y, r, color, { line: w });
const oval = (ctx, x, y, rx, ry, color, w = 1.2, rot = 0) => litOval(ctx, x, y, rx, ry, color, { line: w, rot });
const box = (ctx, x, y, w, h, r, color, edge = 1.3) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h), color); ctx.fill(); if (edge) outline(ctx, color, edge); };
const eyes = (ctx, x, y, k = 1, shut = false) => { for (const d of [-3, 3]) shut ? curve(ctx, INK, 1.3 * k, () => ctx.arc(x + d * k, y, 1.8 * k, 0.2, Math.PI - 0.2)) : (dot(ctx, x + d * k, y, 2.5 * k, WHITE), dot(ctx, x + d * k + 0.6 * k, y + 0.2, 1.3 * k, INK)); };
const smile = (ctx, x, y, r = 3) => curve(ctx, INK, 1.2, () => ctx.arc(x, y, r, 0.25, Math.PI - 0.25));
/** A brass key in somebody's back, turning (or not). */
export const key = (ctx, x, y, a, k = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(k * Math.max(0.25, Math.abs(Math.cos(a))), k); line(ctx, [[0, 6], [0, -2]], shade(BRASS, 0.35), 4); line(ctx, [[0, 6], [0, -2]], BRASS, 2.4); for (const d of [-4.5, 4.5]) { ctx.beginPath(); ctx.arc(d, -6, 4, 0, TAU); ctx.strokeStyle = shade(BRASS, 0.35); ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = BRASS; ctx.lineWidth = 2.4; ctx.stroke(); } ctx.restore(); };
export const gear = (ctx, x, y, r, a, color) => { ctx.beginPath(); for (let i = 0; i <= 32; i++) { const q = a + i / 32 * TAU, R = i % 4 < 2 ? r : r * 0.8; ctx.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } ctx.closePath(); ctx.fillStyle = color; ctx.fill(); outline(ctx, color, 1.4); dot(ctx, x, y, r * 0.3, shade(color, 0.4)); };
/** A domino, standing (lean 0) or lying down (lean 1). */
const domino = (ctx, x, y, lean, n, color = WHITE, k = 1) => { ctx.save(); ctx.translate(x, y); ctx.rotate(lean * 1.35); ctx.scale(k, k); box(ctx, -6, -25, 12, 25, 2.5, color, 1.2); line(ctx, [[-4, -12.5], [4, -12.5]], rgba(INK, 0.5), 1.1); for (const [i, yy] of [[n % 3, -19], [(n + 1) % 3, -6]]) for (let q = 0; q <= i; q++) dot(ctx, (q - i / 2) * 3.4, yy, 1.4, INK); ctx.restore(); };

// ---- The board ------------------------------------------------------------------------------------------
const LOOKS = { // two tiles, the track, its edge
  loft: [EARTH.bark, mix(EARTH.bark, CANDY.peanut, 0.18), CANDY.lemon], table: [mix(CANDY.cherry, WHITE, 0.55), mix(CANDY.cherry, WHITE, 0.82), CANDY.peanut], rug: [mix(CANDY.grape, CANDY.blueberry, 0.35), mix(CANDY.grape, WHITE, 0.12), CANDY.lemon],
  ruler: [mix(CANDY.mint, EARTH.leafDark, 0.35), mix(CANDY.mint, EARTH.leafDark, 0.25), CANDY.lemon], tins: [mix(CANDY.sky, WHITE, 0.35), mix(CANDY.sky, WHITE, 0.5), CANDY.peanut], check: [mix(EARTH.bark, CANDY.darkChocolate, 0.35), CANDY.vanilla, CANDY.cherry],
  gift: [mix(CANDY.bubblegum, WHITE, 0.25), mix(CANDY.bubblegum, WHITE, 0.4), CANDY.lemon], brass: [mix(CANDY.chocolate, EARTH.bark, 0.4), mix(CANDY.chocolate, EARTH.bark, 0.6), BRASS], game: [mix(CANDY.mint, WHITE, 0.55), mix(CANDY.mint, WHITE, 0.72), CANDY.cream],
};
export const toyRound = (look) => (look === 'loft' || look === 'brass' || look === 'check' ? [EARTH.soilDark, CANDY.darkChocolate] : look === 'ruler' || look === 'rug' ? [mix(CANDY.grape, CANDY.blackberry, 0.45), CANDY.blackberry] : [CANDY.peanut, EARTH.bark]);
export function drawToyBoard(ctx, s, t) {
  const T = TILE, look = s.level.look, [a, b, track] = LOOKS[look] ?? LOOKS.loft;
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    const x = c * T, y = r * T;
    ctx.fillStyle = look === 'loft' || look === 'brass' ? ((r * 2 + (c >> 2)) % 2 ? a : b) : look === 'table' ? (c % 2 && r % 2 ? a : c % 2 || r % 2 ? mix(a, b, 0.5) : b) : (c + r) % 2 ? a : b;
    ctx.fillRect(x, y, T + 0.5, T + 0.5);
    if (look === 'loft' || look === 'brass') { line(ctx, [[x, y + T], [x + T, y + T]], rgba(CANDY.darkChocolate, 0.45), 2); if ((c + r * 3) % 4 === 0) { line(ctx, [[x, y + 2], [x, y + T - 2]], rgba(CANDY.darkChocolate, 0.45), 2); dot(ctx, x + 6, y + 9, 1.6, CANDY.darkChocolate); } if (hash(c, r) < 0.25) curve(ctx, rgba(CANDY.darkChocolate, 0.22), 1.6, () => { ctx.moveTo(x + 8, y + 22); ctx.quadraticCurveTo(x + 28, y + 14, x + 48, y + 24); }); }
    if (look === 'rug' && (c + r) % 2) { ctx.beginPath(); for (let i = 0; i < 4; i++) ctx.lineTo(x + T / 2 + Math.cos(i * TAU / 4) * 13, y + T / 2 + Math.sin(i * TAU / 4) * 13); ctx.closePath(); ctx.fillStyle = rgba(CANDY.bubblegum, 0.35); ctx.fill(); }
    if (look === 'ruler' && hash(c, r) < 0.5) curve(ctx, rgba(WHITE, 0.25), 2, () => { ctx.arc(x + 20 + hash(r, c) * 20, y + 20, 5, 0.4, 3.6); });
    if (look === 'gift') { ctx.save(); ctx.translate(x + T / 2, y + T / 2); ctx.rotate(0.3); if ((c + r) % 2) sparkle(ctx, 0, 0, 8, 1, WHITE); else dot(ctx, 0, 0, 5, rgba(CANDY.strawberry, 0.6)); ctx.restore(); }
    if (look === 'game' && hash(c, r, 5) < 0.12) label(ctx, ['★', '?', '♥', '🎲'][Math.floor(hash(r, c) * 3)], x + T / 2, y + T * 0.68, 24, mix(CANDY.mint, CANDY.lemon, hash(c, 3)));
  }
  if (s.tins) for (const [k, tin] of s.tins) { const [c, r] = k.split(',').map(Number), n = (dc, dr) => s.tins.has(`${c + dc},${r + dr}`), x = c * T, y = r * T, col = [CANDY.strawberry, CANDY.mint, CANDY.lemon, CANDY.grape][tin % 4]; // cookie tins, seen from on top
    if (!n(0, 1)) { ctx.fillStyle = shade(col, 0.35); ctx.fillRect(x + (n(-1, 0) ? 0 : 3), y + T - 8, T - (n(-1, 0) ? 0 : 3) - (n(1, 0) ? 0 : 3), 14); }
    const R0 = 15, q = (p, o) => (n(p, 0) || n(0, o) ? 0 : R0); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, T, T, [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)]) : ctx.rect(x, y, T, T); ctx.fillStyle = col; ctx.fill();
    ball(ctx, x + T / 2, y + T / 2, 14, mix(col, WHITE, 0.35), 1); for (let i = 0; i < 4; i++) dot(ctx, x + T / 2 + Math.cos(i * 1.6) * 7, y + T / 2 + Math.sin(i * 1.6) * 7, 1.8, CANDY.chocolate); }
  const routes = s.path.routes.map((rt, i) => [rt, i]).filter(([rt, i]) => !rt.air && !(s.level.zap && i !== (s.small ? 1 : 0)));
  // (rulers end to end, painted with a dotted line)
  const way = () => { ctx.beginPath(); for (const [rt] of routes) rt.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.save(); ctx.translate(0, 5); way(); ctx.strokeStyle = rgba(INK, 0.28); ctx.lineWidth = T * 0.78; ctx.stroke(); ctx.restore();
  way(); ctx.strokeStyle = shade(track, 0.35); ctx.lineWidth = T * 0.76; ctx.stroke();
  way(); ctx.strokeStyle = track; ctx.lineWidth = T * 0.68; ctx.stroke();
  for (const [rt, ri] of routes) for (let d = 8, n = 0; d < rt.length - 8; d += 11.2, n++) { const p = pointAt(s, d, ri), w = T * 0.34, l = n % 5 ? 6 : 12; line(ctx, [[p.x - p.dy * w, p.y + p.dx * w], [p.x - p.dy * (w - l), p.y + p.dx * (w - l)]], rgba(INK, 0.4), n % 5 ? 1 : 1.8); }
  if (look === 'game') for (const [rt, ri] of routes) for (let d = T, n = 0; d < rt.length - T; d += T, n++) { const p = pointAt(s, d, ri); ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, TAU); ctx.fillStyle = [CANDY.strawberry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape][n % 5]; ctx.fill(); outline(ctx, CANDY.cream, 1.4); }
  ctx.fillStyle = rgba(INK, 0.3); for (const [rt, ri] of routes) for (let d = 50; d < rt.length - 40; d += 112) { const p = pointAt(s, d + ((t * 26) % 112), ri); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.dy, p.dx)); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore(); }
  for (const p of s.cliffs ?? []) for (let i = 0; i < 4; i++) { const q = i * TAU / 4, x = p.x + Math.cos(q) * 27, y = p.y + Math.sin(q) * 27; if (s.path.keys.has(`${p.c + Math.round(Math.cos(q))},${p.r + Math.round(Math.sin(q))}`)) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(q); const o = (t * 1.4) % 1 * 5; poly(ctx, [[o, -7], [o + 8, 0], [o, 7]], CANDY.cherry, 1.2); ctx.restore(); }
  for (const [c, r] of s.rockList) { const x = (c + 0.5) * T, y = (r + 0.5) * T, q = hash(c, r); shadow(ctx, x, y + 15, 22, 8, 0.25); // jellybean boulders, buttons and building blocks
    if (q < 0.45) oval(ctx, x, y, 22, 15, SPRINKLES[Math.floor(q * 11)], 1.6, q * 3); else if (q < 0.72) { box(ctx, x - 17, y - 18, 34, 34, 5, SPRINKLES[Math.floor(q * 7)], 1.6); label(ctx, 'ABC'[Math.floor(q * 40) % 3], x, y + 8, 22, WHITE); } else { ball(ctx, x, y, 20, SPRINKLES[Math.floor(q * 5)], 1.6); for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) dot(ctx, x + dx, y + dy, 2.6, rgba(INK, 0.6)); } }
  ctx.strokeStyle = shade(a, 0.45); ctx.lineWidth = 4; ctx.strokeRect(2, 2, s.W - 4, s.H - 4);
}
/** Where the toys come from: the wind-up box. */
export function drawToybox(ctx, x, y, t) {
  shadow(ctx, x, y + 20, 38, 12, 0.3); const open = 0.5 + Math.sin(t * 2) * 0.06;
  poly(ctx, [[x - 30, y - 8], [x + 30, y - 8], [x + 34, y - 8 - 30 * open], [x - 26, y - 8 - 34 * open]], CANDY.strawberry, 1.8);
  for (let i = 0; i < 4; i++) ball(ctx, x - 19 + i * 13, y - 10 - Math.abs(Math.sin(t * 3 + i)) * 5, 7, SPRINKLES[i], 1);
  box(ctx, x - 32, y - 9, 64, 30, 5, CANDY.blueberry, 2); box(ctx, x - 32, y - 1, 64, 7, 1, CANDY.lemon, 1); for (const d of [-22, 0, 22]) sparkle(ctx, x + d, y + 13, 4, 1, CANDY.lemon);
  key(ctx, x + 38, y + 4, t * 3, 1.3);
}

// ---- The toys -------------------------------------------------------------------------------------------------
const wheel = (ctx, x, y, r, a, c = CANDY.cherry) => { ball(ctx, x, y, r, c, 1.1); line(ctx, [[x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7], [x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7]], WHITE, 1.4); };
function mouse(ctx, t, o) {
  curve(ctx, shade(CANDY.bubblegum, 0.15), 2.6, () => { ctx.moveTo(-15, 5); ctx.quadraticCurveTo(-25, 2 + Math.sin(t * 6) * 4, -28, -6); });
  ctx.beginPath(); ctx.moveTo(-15, 9); ctx.quadraticCurveTo(-18, -13, 1, -12); ctx.quadraticCurveTo(13, -9, 19, 5); ctx.quadraticCurveTo(18, 9, 12, 9); ctx.closePath(); const c = o.tools ? CANDY.mint : o.still ? mix(CANDY.sky, EARTH.stone, 0.6) : CANDY.sky; ctx.fillStyle = litFill(ctx, -4, -5, 20, c); ctx.fill(); outline(ctx, c, 1.5);
  for (const d of [-9, 9]) wheel(ctx, d, 9, 4.2, t * 12);
  ball(ctx, 4, -12, 6, CANDY.bubblegum, 1.2); ball(ctx, 19, 4, 2.5, CANDY.strawberry, 0.8); eyes(ctx, 11, -2, 0.85, o.still); key(ctx, -7, -15, o.still ? 0.3 : t * 9);
  if (o.tools) { box(ctx, 2, -19, 15, 5, 2.5, CANDY.lemon, 1); line(ctx, [[-2, 2], [-12, -4]], EARTH.stone, 3.4); }
}
function tank(ctx, t, o) {
  if (o.flat) { ctx.scale(1.15, 0.35); ctx.translate(0, 18); }
  for (const d of [-11, -4, 4, 11]) line(ctx, [[d, 4], [d + Math.sin(t * 8 + d) * 4, 13]], shade(CARD, 0.35), 4);
  box(ctx, -17, -7, 34, 15, 2, CANDY.cherry, 1.5); box(ctx, -13, -4, 26, 9, 1, CANDY.cream, 0.8); for (const d of [-7, 0, 7]) dot(ctx, d, 0.5, 2, CANDY.cherry); // (a matchbox)
  poly(ctx, [[-12, -7], [-9, -20], [9, -20], [12, -7]], CARD, 1.4); line(ctx, [[8, -14], [23, -16]], shade(CARD, 0.35), 6); line(ctx, [[8, -14], [22, -16]], CARD, 3.6);
  eyes(ctx, 0, -13); for (const d of [-1, 1]) curve(ctx, shade(CARD, 0.3), 2, () => { ctx.moveTo(d * 4, -20); ctx.quadraticCurveTo(d * 6, -28, d * 10, -29); });
}
export function ginger(ctx, t, o) {
  const st = Math.sin(t * 7); for (const d of [-5, 5]) box(ctx, d - 4, 4 + (d * st > 0 ? -3 : 0), 8, 10, 3, shade(GINGER, 0.12), 1.2);
  box(ctx, -11, -8, 22, 17, 4, GINGER, 1.5); curve(ctx, WHITE, 1.8, () => { for (let i = 0; i <= 10; i++) ctx.lineTo(-8 + i * 1.6, 5 + (i % 2) * 2); }); for (const y of [-4, 0]) dot(ctx, 0, y, 2, CANDY.cherry);
  for (const d of [-1, 1]) line(ctx, [[d * 11, -4], [d * 15, 2 + d * st * 4]], shade(GINGER, 0.3), 5.5), line(ctx, [[d * 11, -4], [d * 15, 2 + d * st * 4]], GINGER, 3.6);
  box(ctx, -10, -24, 20, 16, 5, GINGER, 1.5); eyes(ctx, 1, -17); smile(ctx, 1, -14, 3); line(ctx, [[0, -24], [0, -29]], EARTH.stone, 1.8); ball(ctx, 0, -31, 3, CANDY.cherry, 0.9);
  if (o.plans) { poly(ctx, [[-12, -23], [12, -23], [8, -31], [-8, -31]], CANDY.lemon, 1.3); box(ctx, 12, -8, 16, 11, 1.5, CANDY.blueberry, 1.1); line(ctx, [[15, -3], [20, -6], [25, -3], [15, -3]], WHITE, 1.1); }
  if (o.captain) { poly(ctx, [[-14, -23], [14, -23], [11, -30], [16, -34], [0, -38], [-16, -34], [-11, -30]], CANDY.berryRed, 1.4); ball(ctx, 0, -30, 3, CANDY.gold, 0.8); for (const d of [-9, 9]) dot(ctx, d, -8, 3, CANDY.gold); }
}
function cart(ctx, t) { box(ctx, -15, 0, 30, 9, 2, EARTH.bark, 1.4); for (const d of [-9, 9]) wheel(ctx, d, 10, 4.4, t * 6, CANDY.lemon); }
function tinBee(ctx, t) {
  for (const d of [-1, 1]) { ctx.save(); ctx.translate(-2, -8); ctx.rotate(d * 0.5 + Math.sin(t * 22) * 0.3); oval(ctx, 0, -8, 5, 10, mix(CANDY.sky, WHITE, 0.6), 1); ctx.restore(); }
  oval(ctx, 0, 0, 14, 10, CANDY.lemon, 1.5); for (const d of [-7, 0]) curve(ctx, CANDY.berryRed, 3.6, () => { ctx.moveTo(d, -8); ctx.quadraticCurveTo(d + 2, 0, d, 8); });
  eyes(ctx, 8, -2); box(ctx, 1, -21, 13, 13, 3, CANDY.berryRed, 1.3); box(ctx, 0, -11, 16, 3, 1.5, INK, 0); dot(ctx, 8, -16, 2, CANDY.gold);
}
function gift(ctx, t, o) {
  if (!o.sprung) { const w = Math.sin(t * 5) * 0.06; ctx.rotate(w); box(ctx, -14, -13, 28, 25, 3, CANDY.grape, 1.6); box(ctx, -3.5, -13, 7, 25, 1, CANDY.lemon, 1); box(ctx, -14, -4, 28, 6, 1, CANDY.lemon, 1); for (const d of [-1, 1]) oval(ctx, d * 6, -17, 6.5, 4, CANDY.lemon, 1.2, d * 0.5); eyes(ctx, 6, 7, 0.6); return; }
  box(ctx, -13, -2, 26, 15, 3, CANDY.grape, 1.5); box(ctx, -3, -2, 6, 15, 1, CANDY.lemon, 0.9); const h = 15 + Math.sin(t * 8) * 4;
  curve(ctx, shade(EARTH.stone, 0.3), 3, () => { for (let i = 0; i <= 12; i++) ctx.lineTo((i % 2 ? 6 : -6), -2 - i / 12 * h); }); const y = -h - 9; ball(ctx, 0, y, 10, CANDY.lime, 1.4); eyes(ctx, 1, y - 1, 1.1); smile(ctx, 1, y + 3); for (const d of [-1, 1]) { curve(ctx, CANDY.strawberry, 4, () => { ctx.moveTo(d * 5, y - 8); ctx.quadraticCurveTo(d * 12, y - 18, d * 16, y - 9); }); ball(ctx, d * 16, y - 8, 2.6, CANDY.lemon, 0.7); }
}
function fort(ctx, t, o) { // a toy turret, out of building blocks
  box(ctx, -15, -2, 30, 14, 2, CANDY.cherry, 1.5); box(ctx, -12, -15, 24, 14, 2, CANDY.blueberry, 1.4); for (const d of [-9, 0, 9]) box(ctx, d - 3.5, -21, 7, 7, 1, CANDY.lemon, 1.1); eyes(ctx, 0, -8);
  ctx.save(); ctx.translate(0, 4); ctx.rotate(o.aim ?? 0); box(ctx, 4, -4, 16, 8, 2, EARTH.stone, 1.2); ball(ctx, 21, 0, 4.4, CANDY.peanut, 1); ctx.restore();
}
const BODY = { mouse, mechanic: (ctx, t, o) => mouse(ctx, t, { ...o, tools: true }), tank, marcher: ginger, architect: (ctx, t, o) => ginger(ctx, t, { ...o, plans: true }), bigbot: (ctx, t, o) => ginger(ctx, t, { ...o, captain: true }), gift, toyturret: fort };
/** Just the toy, where the pen is. */
export const toyBody = (ctx, kind, t, o = {}) => (kind === 'tinbee' ? (cart(ctx, t), line(ctx, [[0, 0], [0, -14]], EARTH.stone, 2.2), ctx.save(), ctx.translate(0, -22), tinBee(ctx, t), ctx.restore()) : BODY[kind](ctx, t, o));
export function drawToy(ctx, x, y, a, r, kind, t, o = {}) {
  const k = r / (kind === 'bigbot' ? 14 : 13), dir = kind !== 'toyturret' && Math.cos(a) < -0.15 ? -1 : 1, rest = o.still || o.busy > 0; if (o.hit) y -= 2 * k;
  shadow(ctx, x + 2, y + 13 * k, 16 * k, 6 * k, 0.26);
  if (kind === 'tinbee') { // the cart on the path, the bee out on its wire
    const q = o.out ?? 0, nx = -Math.sin(a) * (o.dir ?? 1), ny = Math.cos(a) * (o.dir ?? 1), bx = x + nx * q * 36, by = y + ny * q * 36 - 24 + Math.sin(t * 4) * 2;
    ctx.save(); ctx.translate(x, y); ctx.scale(k * dir, k); cart(ctx, rest ? 0 : t); ctx.restore(); curve(ctx, shade(EARTH.stone, 0.45), 3.4, () => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x, y - 26, bx, by); }); curve(ctx, EARTH.stone, 1.8, () => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x, y - 26, bx, by); });
    shadow(ctx, bx, by + 32, 11, 4, 0.2); ctx.save(); ctx.translate(bx, by); ctx.scale(k * dir * 0.95, k * 0.95); tinBee(ctx, t); ctx.restore(); return { x: x - dir * 10, y: y - 6 };
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(k * dir, k); BODY[kind](ctx, rest ? 0 : t, kind === 'toyturret' ? o : { ...o, still: o.still }); ctx.restore();
  if (o.still) label(ctx, 'click...', x, y - 24 * k, 11, CANDY.cream);
  if (o.peppy) for (let i = 0; i < 3; i++) dot(ctx, x - dir * (14 + i * 6), y + Math.sin(t * 9 + i) * 6, 2, SPRINKLES[i]);
  return { x: x - dir * 6 * k, y: y - 16 * k };
}

// ---- Towers ------------------------------------------------------------------------------------------------------
export function toyTower(ctx, kind, t, { level = 1, aim = 0, recoil = 0, tw = null } = {}) {
  const pick = (...c) => c[level - 1];
  if (kind === 'progbot') {
    const c = pick(CANDY.mint, CANDY.sky, CANDY.grape), cards = tw?.cards ?? ['shoot', 'spin', 'rest'], spin = tw?.now === 'spin' && recoil > 0;
    for (const d of [-9, 9]) box(ctx, d - 6, 8, 12, 9, 4, shade(c, 0.25), 1.3); ctx.save(); if (spin) ctx.scale(Math.cos(recoil * 9), 1);
    box(ctx, -15, -12, 30, 22, 6, c, 1.7); box(ctx, -9, -6, 18, 9, 3, INK, 0); eyes(ctx, 0, -2, 1); ctx.restore();
    ctx.save(); ctx.translate(0, 5); ctx.rotate(aim); box(ctx, 6 - recoil * 6, -4, 17, 8, 3, EARTH.stone, 1.3); ctx.restore();
    for (let i = 0; i < 3; i++) { const on = tw?.now && (tw.at + 2) % 3 === i; box(ctx, -20 + i * 13.5, -30 - (on ? 4 : 0), 13, 16, 2, on ? CANDY.lemon : CANDY.cream, 1.2); icon(ctx, cards[i], -13.5 + i * 13.5, -22 - (on ? 4 : 0)); }
    key(ctx, 20, -4, (tw?.key ?? 1) > 0.15 ? t * 4 * (tw?.key ?? 1) : 0, 0.9); return true;
  }
  if (kind === 'rubber') { pin(ctx, 0, 0, pick(CANDY.cherry, CANDY.blueberry, CANDY.grape), 1.25); if (!tw) { pin(ctx, 18, 9, CANDY.lemon, 0.8); band(ctx, { x: 0, y: -6 }, { x: 18, y: 4 }, t, null, CANDY.tangerine); } return true; }
  if (kind === 'bell') { const w = Math.sin(t * 2 + (recoil ? t * 20 : 0)) * (0.06 + recoil * 0.25); line(ctx, [[-19, 14], [-19, -26], [19, -26], [19, 14]], shade(EARTH.bark, 0.3), 7); line(ctx, [[-19, 14], [-19, -26], [19, -26], [19, 14]], EARTH.bark, 4.4); ctx.save(); ctx.translate(0, -25); ctx.rotate(w); const c = pick(BRASS, CANDY.bubblegum, CANDY.sky); ball(ctx, 0, 30, 4, shade(c, 0.3), 1); ctx.beginPath(); ctx.moveTo(-5, 2); ctx.quadraticCurveTo(-9, 18, -15, 27); ctx.lineTo(15, 27); ctx.quadraticCurveTo(9, 18, 5, 2); ctx.closePath(); ctx.fillStyle = litFill(ctx, -4, 10, 22, c); ctx.fill(); outline(ctx, c, 1.7); eyes(ctx, 0, 17, 0.9, true); smile(ctx, 0, 19, 2.6); ctx.restore(); return true; }
  if (kind === 'domino') { const down = tw ? !tw.ready : false; for (let i = 0; i < 4; i++) domino(ctx, -16 + i * 10.5, 12, down ? 0.9 : i === 3 && !tw ? 0.25 : 0, i + level, pick(WHITE, CANDY.lemon, CANDY.bubblegum), 1); return true; }
  if (kind === 'drone') {
    const o = tw?.over && tw.cool > 1.6 ? 1 : 0, dx = o ? (tw.over.x - tw.x) * 0.9 : 0, dy = o ? (tw.over.y - tw.y) * 0.9 - 26 : 0; oval(ctx, 0, 12, 17, 7, EARTH.bark, 1.3); line(ctx, [[-8, 12], [8, 12]], CANDY.lemon, 3);
    ctx.save(); ctx.translate(dx, dy - 16 + Math.sin(t * 5) * 3); const c = pick(CANDY.tangerine, CANDY.lime, CANDY.strawberry); line(ctx, [[0, -8], [0, -15]], EARTH.stone, 2.4); oval(ctx, 0, -16, 17 * Math.abs(Math.cos(t * 24)) + 3, 2.6, mix(CANDY.sky, WHITE, 0.5), 0.9); ball(ctx, 0, 0, 11, c, 1.6); eyes(ctx, 0, -1, 1.1); smile(ctx, 0, 3, 2.6); key(ctx, 0, 17, t * 7, 0.8); ctx.restore(); return true;
  }
  if (kind === 'salt') { const sh = recoil > 0 ? Math.sin(t * 40) * 0.2 : 0; ctx.save(); ctx.rotate(sh); poly(ctx, [[-13, 15], [-10, -12], [10, -12], [13, 15]], mix(CANDY.sky, WHITE, 0.72), 1.7); poly(ctx, [[-12, 14], [-10.8, 0], [10.8, 0], [12, 14]], WHITE, 0.5); const c = pick(STEEL, CANDY.gold, CANDY.bubblegum); ctx.beginPath(); ctx.arc(0, -12, 11.5, Math.PI, 0); ctx.closePath(); ctx.fillStyle = litFill(ctx, -4, -18, 12, c); ctx.fill(); outline(ctx, c, 1.6); for (const [x, y] of [[-5, -16], [0, -19], [5, -16]]) dot(ctx, x, y, 1.4, INK); eyes(ctx, 0, 4); smile(ctx, 0, 7); ctx.restore(); return true; }
  if (kind === 'magnet') { const c = pick(CANDY.cherry, CANDY.blueberry, CANDY.grape), q = recoil * 0.2; ctx.save(); ctx.translate(0, 2); ctx.scale(1 + q, 1 - q); const arc = () => { ctx.moveTo(-13, -20); ctx.lineTo(-13, 0); ctx.arc(0, 0, 13, Math.PI, 0, true); ctx.lineTo(13, -20); }; curve(ctx, shade(c, 0.4), 14, arc); curve(ctx, c, 11, arc); for (const d of [-13, 13]) box(ctx, d - 5.5, -28, 11, 10, 1.5, STEEL, 1.3); eyes(ctx, 0, 12, 1); ctx.restore(); if (recoil > 0) for (const r of [24, 32]) curve(ctx, rgba(CANDY.lemon, 0.8), 2.4, () => ctx.arc(0, -22, r - recoil * 12, Math.PI + 0.7, TAU - 0.7)); return true; }
  return false;
}
/** A picture card's picture, small. */
export function icon(ctx, card, x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (card === 'shoot') { ball(ctx, 0, 0, 4.4, CANDY.cherry, 0.9); dot(ctx, 0, 0, 2.6, WHITE); dot(ctx, 0, 0, 1.2, CANDY.cherry); } else if (card === 'spin') curve(ctx, CANDY.blueberry, 1.8, () => { for (let i = 0; i < 14; i++) ctx.lineTo(Math.cos(i * 0.7) * i * 0.36, Math.sin(i * 0.7) * i * 0.36); });
  else if (card === 'push') poly(ctx, [[-3, -5], [1, -5], [1, 1], [5, 2], [5, 5], [-3, 5]], EARTH.bark, 0.9); else if (card === 'boost') poly(ctx, [[1, -6], [-4, 1], [-0.5, 1], [-1.5, 6], [4, -1.5], [0.8, -1.5]], CANDY.tangerine, 0.8); else key(ctx, 0, 1, 0, 0.6);
  ctx.restore();
}
const pin = (ctx, x, y, c, k = 1) => { shadow(ctx, x + 3, y + 12 * k, 11 * k, 4 * k, 0.28); line(ctx, [[x, y + 13 * k], [x, y - 4 * k]], shade(EARTH.stone, 0.4), 3.6 * k); line(ctx, [[x, y + 13 * k], [x, y - 4 * k]], WHITE, 1.8 * k); oval(ctx, x, y - 2 * k, 10 * k, 4.5 * k, c, 1.3); box(ctx, x - 5 * k, y - 15 * k, 10 * k, 13 * k, 3, c, 1.2); oval(ctx, x, y - 16 * k, 10 * k, 4.6 * k, mix(c, WHITE, 0.2), 1.3); };
/** The rubber band: two strands from pin to pin (and out where somebody ran into it). */
function band(ctx, a, b, t, hit, color, slack = 0) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, n = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = -(b.y - a.y) / n, uy = (b.x - a.x) / n, w = Math.sin(t * 45) * 16 * Math.max(0, 1 - (hit ?? 1) / 0.5) + slack * 10;
  for (const d of [-3, 3]) for (const [c, q] of [[shade(color, 0.35), 4], [color, 2.4]]) curve(ctx, c, q, () => { ctx.moveTo(a.x + ux * d, a.y + uy * d); ctx.quadraticCurveTo(mx + ux * (d + w), my + uy * (d + w), b.x + ux * d, b.y + uy * d); });
}

// ---- Everything else on the table ---------------------------------------------------------------------------------
function kitten(ctx, x, y, k, t, { awake = 0 } = {}) { // fast asleep, nose under her tail (porcelain, with painted flowers)
  const breathe = Math.sin(t * 1.6) * 1.5, c = WHITE; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); shadow(ctx, 0, 34, 58, 16, 0.28);
  oval(ctx, 0, 26, 60, 21, CANDY.strawberry, 2); oval(ctx, 0, 22, 50, 15, mix(CANDY.strawberry, WHITE, 0.35), 1.2);
  oval(ctx, 8, 2, 42, 27 + breathe, c, 2); for (const [dx, dy, q] of [[20, -10, CANDY.sky], [34, 4, CANDY.sky], [8, -14, CANDY.bubblegum]]) for (let i = 0; i < 5; i++) dot(ctx, dx + Math.cos(i * TAU / 5) * 4, dy + Math.sin(i * TAU / 5) * 4, 2.6, i ? q : CANDY.lemon);
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(44, 12); ctx.quadraticCurveTo(38, 36, 2, 30); ctx.quadraticCurveTo(-18, 27, -30 + Math.sin(t * (awake ? 9 : 2)) * 4, 22); }, c, 11);
  for (const d of [-1, 1]) poly(ctx, [[-26 + d * 18, -14], [-26 + d * 20, -34], [-26 + d * 5, -23]], c, 1.8); ball(ctx, -26, -4, 23, c, 2); for (const d of [-1, 1]) poly(ctx, [[-26 + d * 16.5, -17], [-26 + d * 18, -28], [-26 + d * 8, -22]], CANDY.bubblegum, 0.6);
  if (awake) { for (const d of [-9, 9]) { ball(ctx, -26 + d, -4, 5.5, CANDY.mint, 1.2); dot(ctx, -26 + d, -4, 2.4, INK); } } else for (const d of [-9, 9]) curve(ctx, INK, 2.2, () => ctx.arc(-26 + d, -4, 4.4, 0.2, Math.PI - 0.2));
  dot(ctx, -26, 3, 2.6, CANDY.strawberry); for (const d of [-1, 1]) { curve(ctx, INK, 1.5, () => ctx.arc(-26 + d * 3, 5, 3, 0.2, Math.PI - 0.2)); for (const q of [0, 5]) line(ctx, [[-26 + d * 12, 4 + q], [-26 + d * 28, 2 + q * 1.6]], rgba(INK, 0.45), 1.1); dot(ctx, -26 + d * 15, 5, 3.4, rgba(CANDY.bubblegum, 0.6)); }
  ctx.restore(); if (!awake) for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1; ctx.globalAlpha = 1 - q; label(ctx, 'z', x - 44 * k - q * 14, y - 24 * k - q * 26, 12 + i * 3, WHITE); ctx.globalAlpha = 1; }
}
function lens(ctx, l, t, zap) {
  const { x, y } = l, q = Math.min(1, l.heat / HOT), shake = q > 0.75 ? Math.sin(t * 40) * 1.5 : 0; shadow(ctx, x, y + 24, 60, 14, 0.3); gear(ctx, x - 48, y + 8, 17, t * (0.4 + q * 2), BRASS); gear(ctx, x + 50, y + 4, 14, -t * (0.5 + q * 2), CANDY.toffee);
  ctx.save(); ctx.translate(x + shake, y); poly(ctx, [[-26, 24], [-16, -4], [16, -4], [26, 24]], shade(BRASS, 0.15), 2); ball(ctx, 0, -16, 29, BRASS, 2.4); ball(ctx, 0, -16, 21, mix(CANDY.sky, CANDY.cherry, q), 1.6); if (q > 0.5) { ctx.beginPath(); ctx.arc(0, -16, 21, 0, TAU); ctx.fillStyle = rgba(CANDY.lemon, (q - 0.5) * (0.7 + Math.sin(t * 12) * 0.3)); ctx.fill(); }
  curve(ctx, rgba(WHITE, 0.9), 3.4, () => ctx.arc(0, -16, 14, Math.PI + 0.3, Math.PI + 1.2)); ctx.restore();
  box(ctx, x - 32, y + 28, 64, 9, 4.5, INK, 0); box(ctx, x - 30, y + 30, Math.max(4, 60 * q), 5, 2.5, q > 0.7 ? CANDY.cherry : q > 0.4 ? CANDY.tangerine : CANDY.mint, 0);
  if (q > 0.55 && !zap) label(ctx, l.rest > 0 ? 'fffff!' : 'TAP to blow!', x, y - 54 - Math.abs(Math.sin(t * 4)) * 5, 15, CANDY.lemon);
}
/** Dice made of sugar. */
const die = (ctx, x, y, k, face, a = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k); shadow(ctx, 4, 22, 20, 6, 0.25); box(ctx, -18, -18, 36, 36, 7, WHITE, 2); const d = DICE[face]; ctx.scale(2.4, 2.4);
  if (d === 'tilt') { line(ctx, [[-5, 3], [5, -3]], CANDY.blueberry, 2); ball(ctx, 0, -4, 2.2, CANDY.cherry, 0.7); } else if (d === 'ruler') { ctx.rotate(-0.5); box(ctx, -6, -2, 12, 4, 0.6, CANDY.lemon, 0.7); for (let i = -4; i < 6; i += 2) line(ctx, [[i, -2], [i, 0]], INK, 0.5); } else if (d === 'dominoes') { for (const q of [-4, 0, 4]) domino(ctx, q, 5, 0.12 * q, 1, CANDY.mint, 0.38); } else if (d === 'kitten') { ball(ctx, 0, 1, 4.6, CANDY.bubblegum, 0.8); for (const q of [-1, 1]) { poly(ctx, [[q * 4.2, -1], [q * 4.6, -6], [q * 1, -3.2]], CANDY.bubblegum, 0.7); dot(ctx, q * 1.7, 0.6, 0.7, INK); } } else if (d === 'marbles') { ball(ctx, -2, 1.5, 3.2, CANDY.sky, 0.7); ball(ctx, 3, -1.5, 2.6, CANDY.grape, 0.7); } else { box(ctx, -4, -4, 8, 8, 1.4, mix(CANDY.sky, WHITE, 0.6), 0.8); sparkle(ctx, 3, -4, 3, 1, CANDY.lemon); }
  ctx.restore(); };
export function toyThings(ctx, s, t) {
  const out = [], add = (y, draw) => out.push({ y, draw });
  for (const b of s.small ? s.pencils : []) add(b.y, () => { const c = [CANDY.lemon, CANDY.cherry, CANDY.mint][b.c % 3]; shadow(ctx, b.x + 3, b.y + 12, 27, 8, 0.28); ctx.save(); ctx.translate(b.x, b.y); box(ctx, -25, -11, 40, 21, 3, c, 1.6); box(ctx, -25, -4, 40, 7, 1, mix(c, WHITE, 0.35), 0); poly(ctx, [[15, -11], [28, 0], [15, 10]], CANDY.peanut, 1.5); poly(ctx, [[23, -4], [29, 0], [23, 4]], INK, 0.8); ctx.restore(); });
  for (const b of s.level.zap && !s.small ? [] : s.draws ?? []) add(b.up > 0 ? b.y + 10 : b.y - 30, () => { const h = b.up > 0; ctx.save(); ctx.translate(b.x, b.y); if (h) { box(ctx, -23, 6, 46, 9, 2, INK, 0); box(ctx, -23, -48, 46, 56, 6, WHITE, 2); } else box(ctx, -23, -23, 46, 46, 6, WHITE, 2); const y0 = h ? -20 : 0; line(ctx, [[-18, y0], [18, y0]], rgba(INK, 0.5), 2); for (const [x, y] of [[-9, -11], [9, -11], [-9, 11], [0, 11], [9, 11]]) dot(ctx, x, y0 + y, 3.2, INK); ctx.restore(); if (s.phase === 'wave' && !h && !b.rest) label(ctx, 'TAP!', b.x, b.y - 28 - Math.abs(Math.sin(t * 4)) * 4, 14, CANDY.lemon); });
  if (s.kitten) add(s.kitten.y + 24, () => kitten(ctx, s.kitten.x, s.kitten.y, 0.95, t, { awake: s.kitten.paw && !s.kitten.paw.fur }));
  if (s.lens) add(s.lens.y + 20, () => lens(ctx, s.lens, t, s.tiny > 0));
  for (const f of s.fuses ?? []) add(f.y + 14, () => { shadow(ctx, f.x, f.y + 20, 20, 7, 0.25); box(ctx, f.x - 18, f.y + 6, 36, 13, 3, EARTH.bark, 1.5); if (f.out) { label(ctx, '✓', f.x, f.y + 2, 26, CANDY.lime); return; } ctx.save(); ctx.translate(f.x, f.y - f.turns * 4); ctx.rotate(f.turns * 0.6); box(ctx, -9, -18, 18, 26, 4, f.lit ? CANDY.cherry : BRASS, 1.6); box(ctx, -11, -21, 22, 7, 3, shade(BRASS, 0.1), 1.3); ctx.restore(); if (f.lit) { sparkle(ctx, f.x, f.y - 28, 12 + Math.sin(t * 20) * 3, t, CANDY.lemon); label(ctx, `TAP x${FUSE_TURNS - f.turns}  ${Math.ceil(f.lit)}s`, f.x, f.y - 40, 16, CANDY.lemon); } });
  for (const q of s.sprinkles ?? []) add(q.y - 60, () => { for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(q.x + (hash(i, 1) - 0.5) * 30, q.y + (hash(i, 2) - 0.5) * 22); ctx.rotate(i); box(ctx, -4, -1.6, 8, 3.2, 1.6, SPRINKLES[i % 6], 0.6); ctx.restore(); } });
  for (const q of s.heaps ?? []) add(q.y - 50, () => { for (const [x, y, r] of [[-10, 5, 10], [9, 5, 11], [0, -2, 12]]) { ctx.beginPath(); ctx.ellipse(q.x + x, q.y + y, r, r * 0.6, 0, 0, TAU); ctx.fillStyle = WHITE; ctx.fill(); outline(ctx, STEEL, 0.8); } for (let i = 0; i < 6; i++) dot(ctx, q.x + (hash(i, 4) - 0.5) * 32, q.y + (hash(i, 5) - 0.4) * 16, 1.3, mix(CANDY.sky, WHITE, 0.4)); });
  for (const m of s.marbles ?? []) if (m.wait <= 0) add(m.y, () => { shadow(ctx, m.x, m.y + 13, 15, 5, 0.28); ball(ctx, m.x, m.y, 15, [CANDY.sky, CANDY.grape, CANDY.mint][m.color % 3], 1.6); curve(ctx, rgba(WHITE, 0.8), 3, () => ctx.arc(m.x, m.y, 8, m.d * 0.06, m.d * 0.06 + 2)); });
  for (const b of s.bonus ?? []) if (b.ready) for (let i = 0; i < b.long * 2; i++) { const l = b.lane ??= laneOf(s, b), p = pointAt(s, l.d - i * TILE / 2, l.route); add(p.y + 1, () => domino(ctx, p.x, p.y + 10, 0, i, SPRINKLES[i % 6], 0.9)); }
  for (const f of s.falls ?? []) for (let i = 0; i < f.n; i++) { const d = f.d - i * TILE / 2; if (d < 20) break; const p = pointAt(s, d, f.route), q = Math.max(0, Math.min(1, (f.t - i * 0.06) * 5)); add(p.y + 1, () => { ctx.globalAlpha = Math.max(0, Math.min(1, 1.4 - (f.t - i * 0.06) * 1.6)); domino(ctx, p.x, p.y + 10, -q * Math.sign(p.dx || 1), i, i % 2 ? WHITE : CANDY.lemon); ctx.globalAlpha = 1; }); }
  for (const tw of s.towers) if (tw.pin) { add(tw.pin.y, () => pin(ctx, tw.pin.x, tw.pin.y, CANDY.lemon, 1.1)); add(Math.max(tw.y, tw.pin.y) + 0.5, () => band(ctx, { x: tw.x, y: tw.y - 6 }, { x: tw.pin.x, y: tw.pin.y - 6 }, t, tw.twang ? s.time - tw.twang : null, [CANDY.tangerine, CANDY.lime, CANDY.strawberry][tw.level - 1], tw.cool > 0 && s.phase === 'wave' ? 1 : 0)); }
  if (s.small) { const b = s.basket, side = b.x > s.W / 2 ? -1 : 1; add(b.y + 34, () => { // button-sized: the farmer, the Ant King and Queen Bee
    ctx.save(); ctx.translate(b.x + side * 6, b.y + 62); ctx.scale(0.3, 0.3); drawFarmer(ctx, 0, 0, 1, t); ctx.restore();
    const kx = b.x + side * 34, qx = b.x - side * 20, y = b.y + 50; ball(ctx, kx, y, 6.5, CANDY.chocolate, 1); ball(ctx, kx, y - 8, 5.5, CANDY.chocolate, 1); eyes(ctx, kx, y - 8, 0.55); poly(ctx, [[kx - 5, y - 12], [kx - 6, y - 18], [kx - 2, y - 15], [kx, y - 19], [kx + 2, y - 15], [kx + 6, y - 18], [kx + 5, y - 12]], CANDY.gold, 0.8);
    oval(ctx, qx, y, 8, 6, CANDY.lemon, 1); line(ctx, [[qx - 1, y - 5], [qx - 1, y + 5]], INK, 2); eyes(ctx, qx + 4, y - 1, 0.5); poly(ctx, [[qx, y - 6], [qx + 1, y - 11], [qx + 4, y - 8], [qx + 7, y - 11], [qx + 8, y - 6]], CANDY.gold, 0.7); }); }
  return out;
}
/** Over the top of everybody: the kitten's paw, the purr-o-meter, dice and dizzy towers. */
export function drawToyOver(ctx, s, t) {
  if (s.cliffs) label(ctx, 'Blow them off the END!', s.W / 2, s.H - 14, 15, CANDY.cream);
  for (const tw of s.towers) {
    if (tw.dazed > 0) { for (let i = 0; i < 3; i++) sparkle(ctx, tw.x + Math.cos(t * 4 + i * 2.1) * 17, tw.y - 30 + Math.sin(t * 4 + i * 2.1) * 6, 5, t, CANDY.lemon); }
    if (tw.kind === 'domino' && tw.ready && s.phase === 'wave' && s.ants.length) label(ctx, 'TAP!', tw.x, tw.y - 24 - Math.abs(Math.sin(t * 4 + tw.id)) * 4, 13, CANDY.lemon);
    if (tw.kind === 'rubber' && !tw.pin) label(ctx, 'Where\'s the other pin?', tw.x, tw.y - 28, 12, CANDY.lemon);
  }
  for (const b of s.bonus ?? []) if (b.ready) label(ctx, 'TAP the dominoes!', b.x, b.y - 32 - Math.abs(Math.sin(t * 4)) * 5, 16, CANDY.lemon);
  for (const a of s.ants) if (a.kind === 'toyturret') { const p = antAt(s, a), q = Math.max(0, (a.life ?? FORT_LIFE) / FORT_LIFE); curve(ctx, rgba(CANDY.lemon, 0.9), 3, () => ctx.arc(p.x, p.y + 2, 22, -Math.PI / 2, -Math.PI / 2 + TAU * q)); }
  const k = s.kitten;
  if (k && !s.level.dice) { const w = 96, x = Math.max(8, Math.min(s.W - w - 8, k.x - w / 2)), y = k.y - 62, q = k.g / WAKE; box(ctx, x, y, w, 15, 7.5, INK, 0); if (q > 0.03) box(ctx, x + 2.5, y + 2.5, Math.max(10, (w - 5) * Math.min(1, q)), 10, 5, q > 0.7 ? CANDY.cherry : q > 0.4 ? CANDY.tangerine : CANDY.mint, 0); label(ctx, q > 0.7 ? 'SHHH!!!' : 'purr-o-meter', x + w / 2, y + 12, 11, WHITE); }
  if (k?.paw) {
    const p = k.paw; ctx.fillStyle = rgba(p.fur ? CANDY.bubblegum : INK, p.t < PAW_WARN ? 0.12 + Math.abs(Math.sin(t * 8)) * 0.12 : 0.12); ctx.fillRect(0, p.y - 36, s.W, 72);
    if (p.t < PAW_WARN) label(ctx, p.fur ? 'Fur tornado!' : 'Uh-oh! Big paw!', s.W / 2, p.y + 6, 24, WHITE);
    else if (p.fur) for (let i = 0; i < 9; i++) { const q = i / 8; oval(ctx, p.x + Math.sin(t * 13 + i) * 9, p.y + 26 - q * 84, 9 + q * 24, 7 + q * 3, mix(WHITE, CANDY.bubblegum, (i % 3) * 0.2), 1); } else { const arm = () => { ctx.moveTo(k.x + 14, k.y + 6); ctx.quadraticCurveTo((k.x + p.x) / 2 + 60, p.y - 30, p.x + 8, p.y); }; curve(ctx, shade(WHITE, 0.45), 37, arm); curve(ctx, WHITE, 33, arm); curve(ctx, mix(CANDY.sky, WHITE, 0.7), 7, () => { ctx.save(); ctx.translate(0, 9); arm(); ctx.restore(); }); ball(ctx, p.x, p.y, 34, WHITE, 2.4); for (const d of [-0.9, -0.3, 0.3, 0.9]) ball(ctx, p.x - Math.cos(d) * 27, p.y + Math.sin(d) * 27, 9, WHITE, 1.6); oval(ctx, p.x + 2, p.y, 12, 14, CANDY.bubblegum, 1); for (const d of [-0.8, 0, 0.8]) dot(ctx, p.x - Math.cos(d) * 18, p.y + Math.sin(d) * 19, 4.4, CANDY.bubblegum); }
  }
  if (s.tiny > 0) { ctx.fillStyle = rgba(CANDY.bubblegum, 0.16 + Math.sin(t * 6) * 0.04); ctx.fillRect(0, 0, s.W, s.H); for (const tw of s.towers) label(ctx, 'tiny!', tw.x, tw.y - 26, 11, CANDY.bubblegum); }
  if (s.dice && s.phase === 'wave') { const roll = Math.max(0, 1.4 - s.waveT); s.dice.forEach((d, i) => { const big = roll > 0, x = big ? s.W / 2 + (i ? 44 : -44) : 30 + i * 46, y = big ? s.H / 2 - Math.abs(Math.sin(roll * 7)) * 60 : s.H - 30; die(ctx, x, y, big ? 1.7 : 0.95, roll > 0.35 ? Math.floor(t * 14 + i * 2) % 6 : d, big ? roll * 5 * (i ? 1 : -1) : 0); }); }
  if (s.closed != null && s.phase === 'wave') { const p = pointAt(s, TILE * 1.6, s.closed); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(1.2); box(ctx, -40, -9, 80, 18, 2, CANDY.lemon, 1.8); for (let i = -36; i < 38; i += 8) line(ctx, [[i, -9], [i, i % 16 ? -4 : 0]], INK, 1.3); ctx.restore(); }
}
export const toyOpts = (s, a) => ({ still: still(a), flat: a.flat > 0, sprung: a.sprung, out: a.kind === 'tinbee' ? beeOut(a) : 0, dir: a.dir, aim: a.aim, peppy: a.peppy > 0 });
export const TOY_COLORS = { mouse: CANDY.sky, mechanic: CANDY.mint, tank: CARD, marcher: GINGER, tinbee: CANDY.lemon, gift: CANDY.grape, architect: GINGER, toyturret: CANDY.cherry, bigbot: CANDY.berryRed };
