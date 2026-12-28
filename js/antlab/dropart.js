// Sugar Ants, The Sugar-Microbe Bazaar: drawing the market inside a drop of syrup, its
// shoppers and stalls, the sorting towers, the baby dragon and the teapot (PRD §8.0: palette
// colours only, light from the top-left, darker outlines, soft shadows).
import { TILE, antAt, pointAt } from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball as litBall, oval as litOval, outline, shade, mix, hash, shadow, sparkle, rrect, poly, litFill } from '../art/kit.js';
import { SNEEZE, WALL_SECS, WALL_TAPS, WALL_WIDE, WHOLE, gateOn, magReach } from './bazaar.js';

const TAU = Math.PI * 2, WHITE = '#ffffff', INK = CANDY.licorice, STEEL = mix(EARTH.stone, CANDY.sky, 0.3), BRASS = mix(CANDY.gold, CANDY.toffee, 0.25), BEAR = mix(CANDY.peanut, CANDY.bubblegum, 0.25);
/** What colour each letter is. Each has a shape of its own too, so nobody needs to see the colours. */
export const HUE = Object.freeze({ r: CANDY.cherry, b: CANDY.blueberry, g: CANDY.mint, y: CANDY.lemon, p: CANDY.bubblegum, w: mix(WHITE, CANDY.sky, 0.12) });
export const HUE_NAME = Object.freeze({ r: 'Ruby', b: 'Blue', g: 'Mint', y: 'Lemon', p: 'Pink', w: 'White' });
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const label = (ctx, text, x, y, size, color) => { ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = color; ctx.strokeText(text, x, y); ctx.fillText(text, x, y); };
const curve = (ctx, color, w, build) => { ctx.beginPath(); build(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
const line = (ctx, pts, color, w) => curve(ctx, color, w, () => pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))));
const dot = (ctx, x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill(); };
const ball = (ctx, x, y, r, color, w = 1.2) => litBall(ctx, x, y, r, color, { line: w });
const oval = (ctx, x, y, rx, ry, color, w = 1.2, rot = 0) => litOval(ctx, x, y, rx, ry, color, { line: w, rot });
const box = (ctx, x, y, w, h, r, color, edge = 1.3) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h), color); ctx.fill(); if (edge) outline(ctx, color, edge); };
const eyes = (ctx, x, y, k = 1, shut = false, gap = 3) => { for (const d of [-gap, gap]) shut ? curve(ctx, INK, 1.3 * k, () => ctx.arc(x + d * k, y, 1.8 * k, 0.2, Math.PI - 0.2)) : (dot(ctx, x + d * k, y, 2.5 * k, WHITE), dot(ctx, x + d * k + 0.6 * k, y + 0.2, 1.3 * k, INK)); };
const smile = (ctx, x, y, r = 3) => curve(ctx, INK, 1.2, () => ctx.arc(x, y, r, 0.25, Math.PI - 0.25));
/** Something see-through and shiny. */
const film = (ctx, x, y, r, color, a = 0.3) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = rgba(color, a); ctx.fill(); ctx.strokeStyle = rgba(mix(color, WHITE, 0.45), 0.9); ctx.lineWidth = Math.max(1, r * 0.09); ctx.stroke(); curve(ctx, rgba(WHITE, 0.85), Math.max(1.2, r * 0.12), () => ctx.arc(x, y, r * 0.72, Math.PI + 0.25, Math.PI + 1.05)); dot(ctx, x + r * 0.42, y + r * 0.42, Math.max(0.8, r * 0.08), rgba(WHITE, 0.7)); };
const glow = (ctx, x, y, r, color, a = 0.35) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

// ---- The market floor ----------------------------------------------------------------------------------------------
const LOOKS = {
  plaza: [CANDY.grape, CANDY.blackberry, CANDY.vanilla], neon: [CANDY.blueberry, CANDY.blackberry, mix(CANDY.sky, WHITE, 0.4)], suds: [CANDY.sky, CANDY.blueberry, CANDY.cream], orbit: [CANDY.blackberry, INK, CANDY.vanilla],
  dusk: [CANDY.strawberry, CANDY.blackberry, CANDY.peanut], spout: [CANDY.caramel, CANDY.chocolate, CANDY.cream], glass: [CANDY.mint, CANDY.blueberry, CANDY.cream], boil: [CANDY.tangerine, CANDY.berryRed, CANDY.cream],
};
const floor = (look) => { const [a, b, c] = LOOKS[look] ?? LOOKS.plaza; return [mix(a, CANDY.blackberry, 0.42), mix(b, CANDY.blackberry, 0.55), c]; };
/** Round the board: the drop's own colours. */
export const dropRound = (look) => { const [a, b] = floor(look); return [shade(a, 0.12), shade(b, 0.3)]; };
export function drawDropBoard(ctx, s, t) {
  const look = s.level.look, [a, b, lane] = floor(look), T = TILE;
  const g = ctx.createRadialGradient(s.W * 0.34, s.H * 0.26, 20, s.W * 0.5, s.H * 0.5, s.W * 0.75); g.addColorStop(0, mix(a, WHITE, 0.12)); g.addColorStop(0.55, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { // round glass cobbles, where you can build
    const x = (c + 0.5) * T, y = (r + 0.5) * T; if (s.path.keys.has(`${c},${r}`) || s.shut.has(`${c},${r}`)) continue;
    const q = hash(c, r, 4); ctx.beginPath(); ctx.arc(x, y, 23, 0, TAU); ctx.fillStyle = rgba(q < 0.5 ? WHITE : INK, 0.05 + q * 0.04); ctx.fill(); ctx.strokeStyle = rgba(WHITE, 0.1); ctx.lineWidth = 1.2; ctx.stroke();
    if (q > 0.86) { const u = (t * 0.12 + q * 9) % 1; film(ctx, x + Math.sin(t + c) * 5, y + 20 - u * 40, 3 + q * 3, CANDY.sky, 0.12); }
  }
  if (s.steam) { const z = s.steam, w = z.x1 - z.x0, h = z.y1 - z.y0; ctx.fillStyle = rgba(CANDY.cream, 0.1 + z.puff * 0.2); ctx.fillRect(z.x0, z.y0, w, h); for (let i = 0; i < 12; i++) { const u = (t * (0.16 + z.puff * 0.5) + i * 0.37) % 1; film(ctx, z.x0 + hash(i, 2) * w, z.y1 - u * h, 6 + hash(i, 8) * 9, WHITE, 0.1); } }
  if (s.planet) planet(ctx, s.planet, t);
  // The lanes: runny glowing syrup in a glass tube.
  const way = () => { ctx.beginPath(); for (const rt of s.path.routes) rt.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.save(); ctx.translate(0, 5); way(); ctx.strokeStyle = rgba(INK, 0.35); ctx.lineWidth = T * 0.86; ctx.stroke(); ctx.restore();
  way(); ctx.strokeStyle = shade(mix(lane, a, 0.3), 0.35); ctx.lineWidth = T * 0.8; ctx.stroke();
  const hot = s.heatIs === 'steam' ? CANDY.cream : s.heatIs === 'fizz' ? CANDY.bubblegum : lane; way(); ctx.strokeStyle = mix(hot, a, 0.16); ctx.lineWidth = T * 0.7; ctx.stroke();
  way(); ctx.strokeStyle = rgba(WHITE, 0.24); ctx.lineWidth = T * 0.4; ctx.stroke();
  ctx.fillStyle = rgba(shade(a, 0.35), 0.4); const seen = new Set(); s.path.routes.forEach((rt, ri) => { for (let d = 40; d < rt.length - 34; d += 84) { const q = pointAt(s, d + ((t * 24) % 84), ri), k = `${Math.round(q.x / 9)},${Math.round(q.y / 9)}`; if (seen.has(k)) continue; seen.add(k); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.dy, q.dx)); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -6); ctx.lineTo(-1, 0); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore(); } });
  for (const f of s.forks) fork(ctx, s, f, t);
  for (const q of s.goo) { const u = Math.min(1, q.t); ctx.globalAlpha = 0.7 * u; oval(ctx, q.x, q.y, 24, 17, CANDY.grape, 0); ctx.globalAlpha = 1; dot(ctx, q.x - 8, q.y - 5, 3, rgba(WHITE, 0.5)); }
  for (const [c, r] of s.rockList) { const x = (c + 0.5) * T, y = (r + 0.5) * T, q = hash(c, r); shadow(ctx, x, y + 15, 22, 8, 0.3); // sugar crystals, and lamps in jars
    if (q < 0.6) { const col = [CANDY.sky, CANDY.bubblegum, CANDY.mint][Math.floor(q * 5) % 3]; for (const [dx, h, w] of [[-10, 22, 9], [9, 26, 10], [0, 38, 11]]) poly(ctx, [[x + dx - w, y + 14], [x + dx - w, y + 14 - h * 0.6], [x + dx, y + 14 - h], [x + dx + w, y + 14 - h * 0.6], [x + dx + w, y + 14]], mix(col, WHITE, dx ? 0.1 : 0.3), 1.4); } else { glow(ctx, x, y - 4, 40, CANDY.lemon, 0.35); box(ctx, x - 13, y - 20, 26, 34, 9, mix(CANDY.lemon, WHITE, 0.35), 1.6); box(ctx, x - 9, y - 26, 18, 8, 3, BRASS, 1.2); dot(ctx, x, y - 2, 5, WHITE); } }
  ctx.strokeStyle = rgba(WHITE, 0.35); ctx.lineWidth = 3; ctx.strokeRect(3, 3, s.W - 6, s.H - 6);
}
function planet(ctx, p, t) {
  const wob = p.weak > 0 ? Math.sin(t * 22) * 4 : Math.sin(t * 1.4) * 1.5; glow(ctx, p.x, p.y, p.r * 2.2, CANDY.gold, 0.4);
  for (let i = 0; i < 3; i++) { const u = (t * 0.3 + i / 3) % 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.9 - u * 0.9), 0, TAU); ctx.strokeStyle = rgba(CANDY.lemon, 0.3 * u); ctx.lineWidth = 2; ctx.stroke(); }
  shadow(ctx, p.x + 4, p.y + p.r * 0.86, p.r * 0.9, 14, 0.35); oval(ctx, p.x, p.y, p.r + wob, p.r - wob, CANDY.gold, 2.4);
  for (const [x, y, r] of [[-0.35, -0.2, 0.18], [0.3, 0.28, 0.22], [0.36, -0.36, 0.12], [-0.22, 0.44, 0.13]]) oval(ctx, p.x + x * p.r, p.y + y * p.r, r * p.r, r * p.r * 0.75, shade(CANDY.gold, 0.16), 0);
  eyes(ctx, p.x, p.y - 4, 2.6, !(p.weak > 0), 4); smile(ctx, p.x, p.y + 8, 7);
  if (p.weak > 0) label(ctx, 'WOBBLE!', p.x, p.y - p.r - 6, 22, CANDY.lemon);
}
/** A fork: a round plate, and a ring that glows till there's something on it. */
function fork(ctx, s, f, t) {
  const gate = gateOn(s, f), alone = !gate && !s.towers.some((q) => q.kind === 'magpost' && Math.hypot(q.x - f.x, q.y - f.y) <= magReach(s, q));
  dot(ctx, f.x, f.y, 23, rgba(INK, 0.16)); ctx.beginPath(); ctx.arc(f.x, f.y, 23, 0, TAU); ctx.setLineDash([7, 5]); ctx.lineDashOffset = -t * 14; ctx.strokeStyle = rgba(alone ? CANDY.lemon : WHITE, alone ? 0.95 : 0.4); ctx.lineWidth = alone ? 3.4 : 2; ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
  if (gate) return;
  const o = f.outs[0], a = Math.atan2(o.y - f.y, o.x - f.x); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(a); poly(ctx, [[15, 0], [2, -10], [2, -4], [-13, -4], [-13, 4], [2, 4], [2, 10]], CANDY.cream, 1.4); ctx.restore();
}
/** Where everybody comes from: the end of a straw. */
export function drawStraw(ctx, x, y, t) {
  shadow(ctx, x, y + 16, 34, 11, 0.3); glow(ctx, x, y, 46, CANDY.bubblegum, 0.4); ball(ctx, x, y, 27, CANDY.cream, 2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0.2; ctx.beginPath(); ctx.arc(x, y, 26, a, a + TAU / 12); ctx.arc(x, y, 17, a + TAU / 12, a, true); ctx.closePath(); ctx.fillStyle = CANDY.cherry; ctx.fill(); }
  dot(ctx, x, y, 16, shade(CANDY.grape, 0.5)); for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; film(ctx, x + Math.sin(i * 3 + t) * 7, y + 6 - u * 12, 2 + u * 3, CANDY.sky, 0.3); }
}

// ---- Who's in the drop ----------------------------------------------------------------------------------------------------
/** The mark for a colour, or for a size: the same one on the stall, the magnet and the crystal. */
export function mark(ctx, want, x, y, r, flat = false) {
  const col = HUE[want];
  if (want === 'small') { for (const [dx, dy] of [[-0.45, 0.1], [0.4, -0.3], [0.2, 0.55]]) ball(ctx, x + dx * r, y + dy * r, r * 0.3, CANDY.lime, 0.8); return; }
  if (want === 'big') { film(ctx, x, y, r * 0.95, CANDY.sky, 0.55); return; }
  if (want === 'exit') { poly(ctx, [[x + r, y], [x, y - r * 0.8], [x, y - r * 0.32], [x - r, y - r * 0.32], [x - r, y + r * 0.32], [x, y + r * 0.32], [x, y + r * 0.8]], CANDY.lime, 1.2); return; }
  if (want === 'any') { box(ctx, x - r * 0.8, y - r * 0.6, r * 1.6, r * 1.3, r * 0.2, CANDY.peanut, 1); line(ctx, [[x, y - r * 0.6], [x, y + r * 0.7]], CANDY.cherry, r * 0.24); return; }
  if (!col) return;
  const w = flat ? 0 : 1.3;
  if (want === 'r') poly(ctx, Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r * 0.94]), col, w);
  if (want === 'b') { ctx.beginPath(); ctx.moveTo(x, y - r * 1.1); ctx.bezierCurveTo(x + r * 0.5, y - r * 0.4, x + r * 0.95, y, x + r * 0.8, y + r * 0.45); ctx.arc(x, y + r * 0.3, r * 0.82, 0.15, Math.PI - 0.15); ctx.bezierCurveTo(x - r * 0.95, y, x - r * 0.5, y - r * 0.4, x, y - r * 1.1); ctx.closePath(); ctx.fillStyle = litFill(ctx, x, y, r, col); ctx.fill(); if (w) outline(ctx, col, w); }
  if (want === 'g') poly(ctx, [[x, y - r], [x + r * 0.86, y], [x, y + r], [x - r * 0.86, y]], col, w);
  if (want === 'y') poly(ctx, Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - Math.PI / 2, q = i % 2 ? r * 0.55 : r * 1.06; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), col, w);
  if (want === 'p') { ball(ctx, x, y, r * 0.92, col, w); curve(ctx, rgba(WHITE, 0.9), r * 0.2, () => ctx.arc(x, y, r * 0.5, 0, Math.PI * 1.4)); }
  if (want === 'w') { ball(ctx, x, y, r * 0.92, col, w); for (const d of [-0.3, 0.3]) line(ctx, [[x + d * r - r * 0.24, y + r * 0.3], [x + d * r + r * 0.24, y - r * 0.3]], rgba(CANDY.blueberry, 0.55), r * 0.16); }
}
/** A Water Bear: plump, eight little legs, tiny brass spectacles. */
export function bear(ctx, x, y, r, t, { dizzy = false, apron = null, wave = 0, face = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 16 * face, r / 16);
  for (let i = 0; i < 4; i++) { const q = Math.sin(t * 6 + i * 1.7) * 2.2; oval(ctx, -11 + i * 7, 11 + q * 0.5, 3.4, 4.6, shade(BEAR, 0.12), 0.9); for (const d of [-1.4, 1.4]) line(ctx, [[-11 + i * 7 + d, 14.5 + q * 0.5], [-11 + i * 7 + d * 1.4, 16.8 + q * 0.5]], INK, 0.8); }
  oval(ctx, -1, 0, 18, 12.5, BEAR, 1.5); for (const q of [-9, -2, 5]) curve(ctx, rgba(shade(BEAR, 0.35), 0.5), 1.2, () => ctx.ellipse(q, 0, 3, 11, 0, -1.2, 1.2));
  if (apron) { rrect(ctx, -8, 1, 15, 11, 4); ctx.fillStyle = apron; ctx.fill(); outline(ctx, apron, 1); }
  oval(ctx, 12, -3, 9.5, 9, mix(BEAR, WHITE, 0.15), 1.4); oval(ctx, 18, 0, 3.6, 3, shade(BEAR, 0.18), 0.9);
  if (dizzy) for (const d of [9, 15]) curve(ctx, INK, 1.1, () => { for (let i = 0; i < 12; i++) { const a = i * 0.9 + t * 5, q = i * 0.26; ctx.lineTo(d + Math.cos(a) * q, -5 + Math.sin(a) * q); } }); else eyes(ctx, 12, -5, 0.85, false, 3.6);
  for (const d of [8.9, 15.1]) { ctx.beginPath(); ctx.arc(d, -5, 3.3, 0, TAU); ctx.strokeStyle = BRASS; ctx.lineWidth = 1.1; ctx.stroke(); } line(ctx, [[11.8, -5.4], [12.3, -5.4]], BRASS, 1.1);
  smile(ctx, 13.5, 0.4, 2.4); dot(ctx, 7.4, -0.4, 1.7, rgba(CANDY.strawberry, 0.55));
  if (wave) line(ctx, [[4, -9], [7 + Math.sin(t * 9) * 3, -18]], shade(BEAR, 0.05), 4.4);
  ctx.restore();
}
/** Something with faces: a crystal, a drop or a pearl. */
const gem = (ctx, x, y, r, hue, t) => { glow(ctx, x, y, r * 2, HUE[hue], 0.35); mark(ctx, hue, x, y, r); oval(ctx, x - r * 0.3, y - r * 0.42, r * 0.24, r * 0.13, WHITE, 0, -0.5); eyes(ctx, x, y + r * 0.14, r * 0.085); sparkle(ctx, x + r * 0.7, y - r * 0.7, 3.4, t, WHITE); };
export function drawMicrobe(ctx, x, y, r, kind, t, o = {}) {
  const bob = Math.sin(t * 4) * 1.6; shadow(ctx, x, y + r * 0.85, r * 0.9, r * 0.32, 0.26); y += bob - 2;
  const face = o.face ?? 1, hue = kind.slice(-1);
  if (kind === 'dot') { ball(ctx, x, y, r, CANDY.lime, 1.2); eyes(ctx, x, y - 1, 0.75); smile(ctx, x, y + 2, 2); line(ctx, [[x, y - r], [x + Math.sin(t * 7) * 3, y - r - 5]], CANDY.pistachio, 1.6); } else if (kind === 'bub') { film(ctx, x, y, r + Math.sin(t * 5) * 0.8, CANDY.sky, 0.55); eyes(ctx, x, y - 1, 1.15); smile(ctx, x, y + 4, 3.4); for (const d of [-8, 8]) dot(ctx, x + d, y + 4, 2, rgba(CANDY.strawberry, 0.6)); } else if (kind === 'bear') bear(ctx, x, y, r, t, { dizzy: o.woozy, face });
  else if (kind === 'parcel') { box(ctx, x - 12, y - 10, 24, 21, 3, CANDY.peanut, 1.5); line(ctx, [[x, y - 10], [x, y + 11]], CANDY.cherry, 4); line(ctx, [[x - 12, y - 1], [x + 12, y - 1]], CANDY.cherry, 3); for (const d of [-1, 1]) oval(ctx, x + d * 5, y - 13, 5, 3, CANDY.cherry, 0.8, d * 0.4); } else if (kind.startsWith('gem') || kind.startsWith('pearl')) gem(ctx, x, y, r, hue, t);
  else if (kind.startsWith('half')) { ctx.save(); ctx.translate(x, y); ctx.scale(1 + Math.sin(t * 6) * 0.07, 1 - Math.sin(t * 6) * 0.07); gem(ctx, 0, 0, r, hue, t); ctx.restore(); } else if (kind.startsWith('macro')) macro(ctx, x, y, r, kind.slice(-2), t, o.whole ?? 0);
  else if (kind === 'tourant' || kind === 'tourbee') tourist(ctx, x, y, kind, t, o); else if (kind === 'bag') { const c = [CANDY.tangerine, CANDY.grape, CANDY.mint][(o.id ?? 0) % 3]; curve(ctx, shade(c, 0.4), 3, () => ctx.arc(x, y - 11, 5, Math.PI, 0)); box(ctx, x - 14, y - 11, 28, 22, 4, c, 1.6); for (const d of [-7, 7]) line(ctx, [[x + d, y - 11], [x + d, y + 11]], shade(c, 0.35), 2.4); ball(ctx, x, y - 1, 4, CANDY.lemon, 0.8); for (const d of [-8, 8]) ball(ctx, x + d, y + 12, 2.6, INK, 0.6); } else if (kind === 'clump') clump(ctx, x, y, r, t);
  else if (kind === 'mite') mite(ctx, x, y, r, t); else if (kind === 'spore') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0.5; film(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.55, r * 0.42, WHITE, 0.55); } film(ctx, x, y, r * 0.62, WHITE, 0.75); eyes(ctx, x, y, 0.8, Math.sin(t * 0.9) > 0.8); } else if (kind === 'hiccup') hiccup(ctx, x, y, r, t, o);
  if (o.mite) { mite(ctx, x + r * 0.7, y - r * 0.8, 7, t * 2); curve(ctx, rgba(CANDY.lemon, 0.95), 1.6, () => { for (let i = 0; i < 6; i++) ctx.lineTo(x - r + i * r * 0.4, y - r - 4 + (i % 2 ? 4 : -2) + Math.sin(t * 20) * 1.5); }); }
  if (o.woozy && kind !== 'bear') for (let i = 0; i < 3; i++) sparkle(ctx, x + Math.cos(t * 4 + i * 2.1) * r, y - r - 6 + Math.sin(t * 4 + i * 2.1) * 4, 4, t, CANDY.lemon);
  return { x, y: y - r - 8 };
}
/** Two colours stuck together. The longer it's left, the more it bulges. */
function macro(ctx, x, y, r, pair, t, whole) {
  const late = Math.max(0, Math.min(1, (whole - WHOLE + 8) / 8)), q = r * (1 + Math.sin(t * (4 + late * 8)) * (0.04 + late * 0.07));
  for (const [i, d] of [[0, -1], [1, 1]]) { ctx.save(); ctx.beginPath(); ctx.rect(d < 0 ? x - q * 2 : x, y - q * 2, q * 2, q * 4); ctx.clip(); oval(ctx, x, y, q * 1.12, q * 0.95, HUE[pair[i]], 1.8); ctx.restore(); mark(ctx, pair[i], x + d * q * 0.56, y + q * 0.42, 5); }
  curve(ctx, rgba(WHITE, 0.8), 2, () => { for (let i = -4; i <= 4; i++) ctx.lineTo(x + (i % 2 ? 2 : -2), y + i * q * 0.22); });
  eyes(ctx, x, y - 4, 1.5, false, 4); late > 0.5 ? ball(ctx, x, y + 6, 3, INK, 0) : smile(ctx, x, y + 3, 4);
}
function clump(ctx, x, y, r, t) { // cross little bubbles, all stuck together
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + Math.sin(t * 2) * 0.3; film(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.55, r * (0.42 + hash(i, 3) * 0.16), CANDY.grape, 0.75); }
  film(ctx, x, y, r * 0.66, CANDY.strawberry, 0.8); eyes(ctx, x, y, 1.1); for (const d of [-1, 1]) line(ctx, [[x + d * 6.6, y - 6], [x + d * 1.6, y - 3.6]], INK, 1.8); curve(ctx, INK, 1.4, () => ctx.arc(x, y + 8, 3, Math.PI + 0.3, -0.3));
}
function mite(ctx, x, y, r, t) {
  for (let i = 0; i < 3; i++) for (const d of [-1, 1]) line(ctx, [[x, y], [x + d * (r + 3), y - 4 + i * 5 + Math.sin(t * 14 + i) * 1.6]], INK, 1.5);
  curve(ctx, shade(CANDY.cherry, 0.35), r * 0.85, () => ctx.arc(x, y, r * 0.58, Math.PI, 0)); curve(ctx, CANDY.cherry, r * 0.65, () => ctx.arc(x, y, r * 0.58, Math.PI, 0)); for (const d of [-1, 1]) box(ctx, x + d * r * 0.58 - r * 0.33, y - 1, r * 0.66, r * 0.7, 1, STEEL, 0.9); eyes(ctx, x, y - r * 0.5, 0.75);
}
/** A little ant or bee on holiday, in a bubble for a helmet. */
function tourist(ctx, x, y, kind, t, o) {
  const bee = kind === 'tourbee', c = bee ? CANDY.lemon : CANDY.chocolate; if (bee) for (const d of [-1, 1]) oval(ctx, x + d * 8, y - 2 + Math.sin(t * 26) * 2, 6, 4, rgba(WHITE, 0.8), 0.7, d * 0.5);
  oval(ctx, x, y + 6, 6.5, 7, c, 1.2); if (bee) for (const q of [4, 8]) line(ctx, [[x - 5.4, y + q], [x + 5.4, y + q]], INK, 1.8); else for (const d of [-1, 1]) { line(ctx, [[x, y + 5], [x + d * 9, y + 9 + Math.sin(t * 9 * d) * 2]], c, 1.6); }
  box(ctx, x - 5, y + 2.5, 10, 7, 1.6, CANDY.sky, 0.9); ball(ctx, x + 0.5, y + 6, 2, INK, 0.5); // (a camera)
  ball(ctx, x, y - 5, 6.6, c, 1.2); eyes(ctx, x, y - 5.5, 0.85); smile(ctx, x, y - 3, 2.2); for (const d of [-1, 1]) line(ctx, [[x + d * 2, y - 11], [x + d * 4, y - 15 + Math.sin(t * 5) * 1.2]], INK, 1.2);
  box(ctx, x - 6.5, y - 13, 13, 3, 1.4, CANDY.tangerine, 0.8); if (!o.woozy) film(ctx, x, y - 5, 12.5, CANDY.sky, 0.24); else film(ctx, x, y - 5, 12.5 * (1 - Math.min(1, o.woozy / 3)), CANDY.sky, 0.24);
}
function hiccup(ctx, x, y, r, t, o) {
  const q = r * (1 + Math.sin(t * 3) * 0.05); glow(ctx, x, y, q * 1.7, CANDY.bubblegum, 0.3);
  const g = ctx.createRadialGradient(x - q * 0.4, y - q * 0.4, q * 0.1, x, y, q); g.addColorStop(0, rgba(WHITE, 0.5)); g.addColorStop(0.5, rgba(CANDY.sky, 0.32)); g.addColorStop(0.8, rgba(CANDY.bubblegum, 0.4)); g.addColorStop(1, rgba(CANDY.lemon, 0.5)); ctx.beginPath(); ctx.arc(x, y, q, 0, TAU); ctx.fillStyle = g; ctx.fill();
  (o.inside ?? []).forEach((b, i) => drawMicrobe(ctx, x + Math.cos(t + i * TAU / 5) * q * 0.45, y + Math.sin(t + i * TAU / 5) * q * 0.4, 6, b.kind, t + i));
  film(ctx, x, y, q, CANDY.sky, 0.06); eyes(ctx, x, y - 4, 2.1, Math.sin(t * 1.3) > 0.85); Math.sin(t * 2.6) > 0.7 ? ball(ctx, x, y + 9, 4, INK, 0) : smile(ctx, x, y + 6, 5);
}
export const microbeOpts = (s, a) => ({ mite: a.mite, woozy: a.woozy, whole: a.whole, inside: a.inside, id: a.id, face: pointAt(s, a.d, a.route).dx < 0 ? -1 : 1 });
export const DROP_COLORS = { dot: CANDY.lime, bub: CANDY.sky, bear: BEAR, clump: CANDY.grape, mite: CANDY.cherry, spore: WHITE, hiccup: CANDY.bubblegum, parcel: CANDY.peanut, bag: CANDY.tangerine, tourant: CANDY.chocolate, tourbee: CANDY.lemon };

// ---- Stalls, booths, walls of foam, the dragon ------------------------------------------------------------------------------------------
const NAMES = { small: 'TINY', big: 'BIG', exit: 'OUT', any: '' };
function stall(ctx, s, q, t) {
  const shut = q.want === 'any' && !q.open && !(q.late > 0), col = HUE[q.want] ?? (q.want === 'small' ? CANDY.lime : q.want === 'big' ? CANDY.sky : q.want === 'exit' ? CANDY.mint : [CANDY.cherry, CANDY.blueberry, CANDY.lemon, CANDY.mint][q.i % 4]);
  if (q.want === 'plop') { for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; ctx.beginPath(); ctx.ellipse(q.x, q.y, 26 * (1 - u), 18 * (1 - u), 0, 0, TAU); ctx.strokeStyle = rgba(CANDY.toffee, 0.8 * u); ctx.lineWidth = 2.6; ctx.stroke(); } return; }
  let { x, y } = q; const slid = q.slid != null ? Math.max(0, 1 - (s.time - q.slid) / 0.9) : 0, happy = q.happy != null && s.time - q.happy < 0.6; if (slid) y += Math.sin(slid * Math.PI) * -26;
  if (q.want === 'exit') { glow(ctx, x, y, 54, CANDY.mint, 0.5); ctx.beginPath(); ctx.ellipse(x, y, 16 + Math.sin(t * 3) * 2, 34, 0, 0, TAU); ctx.fillStyle = rgba(CANDY.mint, 0.5); ctx.fill(); ctx.strokeStyle = WHITE; ctx.lineWidth = 3; ctx.stroke(); mark(ctx, 'exit', x, y + 2, 11); sign(ctx, 'OUT', x, y - 40, CANDY.mint); return; }
  shadow(ctx, x, y + 24, 36, 11, 0.32); if (!shut) glow(ctx, x, y - 6, 60, col, happy ? 0.6 : 0.32);
  bear(ctx, x, y - 6 - (happy ? Math.abs(Math.sin(t * 12)) * 6 : 0), 15, t + q.i, { apron: col, wave: happy ? 1 : 0, face: x > s.W / 2 ? -1 : 1 });
  for (const d of [-26, 26]) line(ctx, [[x + d, y + 16], [x + d, y - 24]], EARTH.bark, 4);
  box(ctx, x - 31, y + 6, 62, 18, 4, mix(col, CANDY.peanut, 0.35), 1.8); mark(ctx, q.want, x, y + 15, q.want === 'any' ? 8 : 7.5);
  for (let i = 0; i < 6; i++) { const w = 66 / 6, x0 = x - 33 + i * w; ctx.beginPath(); ctx.moveTo(x0, y - 34); ctx.lineTo(x0 + w, y - 34); ctx.lineTo(x0 + w, y - 22); ctx.arc(x0 + w / 2, y - 22, w / 2, 0, Math.PI); ctx.closePath(); ctx.fillStyle = i % 2 ? CANDY.cream : shut ? EARTH.stone : col; ctx.fill(); outline(ctx, col, 0.9); }
  if (shut) { rrect(ctx, x - 25, y - 20, 50, 26, 3); ctx.fillStyle = rgba(STEEL, 0.92); ctx.fill(); outline(ctx, STEEL, 1.2); for (let i = 0; i < 4; i++) line(ctx, [[x - 24, y - 16 + i * 6], [x + 24, y - 16 + i * 6]], rgba(INK, 0.3), 1.2); }
  const say = q.want === 'any' ? (q.next ? 'NEXT!' : q.open ? 'OPEN' : 'SHUT') : NAMES[q.want] ?? HUE_NAME[q.want].toUpperCase();
  sign(ctx, say, x, y < 60 ? y + 39 : y - 44 - (q.next || slid ? Math.abs(Math.sin(t * 6)) * 5 : 0), q.next ? CANDY.lemon : shut ? EARTH.stone : col, q.want === 'big' || HUE[q.want] || q.want === 'small' ? q.want : null);
}
/** A neon sign, kept on the board. */
function sign(ctx, text, x, y, color, icon = null) {
  y = Math.max(13, y); ctx.font = '800 14px "Baloo 2",system-ui,sans-serif'; const w = ctx.measureText(text).width + (icon ? 34 : 16);
  rrect(ctx, x - w / 2, y - 11, w, 21, 7); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); if (icon) mark(ctx, icon, x - w / 2 + 14, y, 6.5); ctx.textAlign = 'center'; ctx.fillStyle = mix(color, WHITE, 0.35); ctx.fillText(text, x + (icon ? 9 : 0), y + 5);
}
/** The Baby Sneezy Dragon: all head, two tiny wings, pink cheeks. */
export function dragon(ctx, x, y, k, t, { sniff = 0, boom = 0, laugh = 0 } = {}) {
  const j = sniff > 0.7 ? Math.sin(t * 40) * 1.6 : 0; ctx.save(); ctx.translate(x + j, y); ctx.scale(k, k); shadow(ctx, 0, 34, 36, 9, 0.3); if (laugh) ctx.rotate(Math.sin(t * 24) * 0.07);
  for (const d of [-1, 1]) { ctx.save(); ctx.scale(d, 1); ctx.rotate(Math.sin(t * 5) * 0.12); poly(ctx, [[24, 4], [48, -14], [44, 2], [50, 10], [40, 12], [30, 18]], CANDY.bubblegum, 1.6); poly(ctx, [[15, -26], [22, -44], [27, -22]], CANDY.cream, 1.5); ctx.restore(); }
  oval(ctx, 0, 4, 34, 31, CANDY.mint, 2.2); for (let i = -1; i < 2; i++) poly(ctx, [[i * 11 - 6, -24 + Math.abs(i) * 3], [i * 11, -36 + Math.abs(i) * 4], [i * 11 + 6, -24 + Math.abs(i) * 3]], CANDY.lime, 1.4);
  oval(ctx, 0, 16, 21 + sniff * 3, 14 + sniff * 2, mix(CANDY.mint, WHITE, 0.45), 1.5); for (const d of [-7, 7]) oval(ctx, d, 11, 3.2 + sniff * 2.6, 2.6 + sniff * 2.2, sniff > 0.4 ? CANDY.strawberry : shade(CANDY.mint, 0.45), 0.6);
  eyes(ctx, 0, -7, 2.7, laugh > 0 || boom > 0 || sniff > 0.85, 4.6); for (const d of [-24, 24]) dot(ctx, d, 6, 5.5, rgba(CANDY.strawberry, 0.5 + sniff * 0.3));
  boom ? ball(ctx, 0, 22, 8, INK, 0) : laugh ? (ctx.beginPath(), ctx.arc(0, 19, 7, 0, Math.PI), ctx.closePath(), ctx.fillStyle = CANDY.berryRed, ctx.fill()) : smile(ctx, 0, 19, 5); ctx.restore();
}
const blob = (ctx, w, t) => { const u = Math.min(1, w.t / 1.5, (WALL_SECS - w.t) * 5 + 0.3), k = u * (1 - w.taps / WALL_TAPS * 0.45); shadow(ctx, w.x, w.y + 20, WALL_WIDE * k, 10, 0.25); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; film(ctx, w.x + Math.cos(a) * 19 * k, w.y + Math.sin(a) * 17 * k + Math.sin(t * 2 + i) * 1.5, (11 + hash(i, 4) * 6) * k, WHITE, 0.7); } film(ctx, w.x, w.y, 19 * k, CANDY.sky, 0.4); };
export function dropThings(ctx, s, t) {
  const out = [], add = (y, draw) => out.push({ y, draw });
  for (const q of s.stalls) add(q.want === 'plop' ? -99 : q.y - 2, () => stall(ctx, s, q, t));
  for (const w of s.foam) add(w.y + 18, () => blob(ctx, w, t));
  for (const b of s.booths ?? []) add(b.y + 2, () => { shadow(ctx, b.x, b.y + 20, 28, 9, 0.3); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(b.c * 3) * 0.12); box(ctx, -24, -6, 48, 26, 4, CANDY.peanut, 1.8); for (const d of [-18, 18]) line(ctx, [[d, -4], [d, -24]], EARTH.bark, 3.4); for (let i = 0; i < 5; i++) box(ctx, -26 + i * 10.4, -32, 10.4, 13, 2, i % 2 ? CANDY.cream : CANDY.tangerine, 0.8); label(ctx, 'STUCK', 0, 13, 13, CANDY.cream); ctx.restore(); });
  if (s.nose) add(s.nose.y + 40, () => { teapot(ctx, s.nose.x, s.nose.y); dragon(ctx, s.nose.x, s.nose.y - 4, 1.12, t, { sniff: s.nose.tickle / SNEEZE, boom: s.nose.boom }); });
  if (s.dragon) add(s.dragon.y + 40, () => { teapot(ctx, s.dragon.x, s.dragon.y); dragon(ctx, s.dragon.x, s.dragon.y - 6, 1.05, t, { laugh: s.dragon.laugh }); });
  return out;
}
const teapot = (ctx, x, y) => { oval(ctx, x, y + 34, 52, 22, mix(CANDY.sky, WHITE, 0.5), 2); curve(ctx, rgba(WHITE, 0.7), 3, () => ctx.ellipse(x, y + 34, 43, 15, 0, Math.PI + 0.3, Math.PI + 1.1)); };
export function drawDropOver(ctx, s, t) {
  for (const w of s.wild) { drawMicrobe(ctx, w.x, w.y, 13, 'spore', t + w.id); }
  for (const f of s.foam) if (f.t < WALL_SECS - 0.4) label(ctx, 'TAP!', f.x, f.y - 30 - Math.abs(Math.sin(t * 5)) * 4, 13, CANDY.lemon);
  if (s.breathing > 0) { ctx.save(); for (let i = 0; i < 22; i++) { const u = (t * 1.6 + hash(i, 1)) % 1, x = hash(i, 5) * s.W; line(ctx, [[x, s.H * (1 - u)], [x, s.H * (1 - u) - 40]], rgba(WHITE, 0.5 * (1 - u)), 3); } ctx.restore(); label(ctx, 'Aaaaah...', s.W / 2, 40, 32, CANDY.cream); for (const f of s.forks) { const g = gateOn(s, f); if (g && !(g.held > 0) && g.level < 2) label(ctx, 'TAP to hold!', f.x, f.y - 30 - Math.abs(Math.sin(t * 6)) * 4, 15, CANDY.lemon); } }
  if (s.nose) meter(ctx, s, s.nose.x, s.nose.y - 62, s.nose.tickle / SNEEZE, s.nose.tickle > 75 ? 'Aah... AAAH...' : s.nose.tickle > 40 ? 'Ah... ah...' : 'Tickly nose', t);
  if (s.nose?.boom > 0) { label(ctx, 'ACHOO!', s.W / 2, s.H / 2, 64 * Math.min(1, s.nose.boom), CANDY.lemon); }
  if (s.heatIs) gauge(ctx, s, t);
  if (s.dragon && s.phase === 'wave' && !s.dragon.laugh) label(ctx, 'TAP to tickle!', s.dragon.x, s.dragon.y - 52 - Math.abs(Math.sin(t * 3)) * 4, 13, CANDY.lemon);
  for (const a of s.ants) if (a.stuck > 1) { const p = antAt(s, a); label(ctx, '?', p.x, p.y - 20, 18, CANDY.lemon); }
}
const meter = (ctx, s, x, y, q, say, t) => { const w = 116; x = Math.max(w / 2 + 6, Math.min(s.W - w / 2 - 6, x)); box(ctx, x - w / 2, y, w, 16, 8, INK, 0); if (q > 0.04) box(ctx, x - w / 2 + 2.5, y + 2.5, Math.max(11, (w - 5) * Math.min(1, q)), 11, 5.5, q > 0.75 ? CANDY.cherry : q > 0.4 ? CANDY.tangerine : CANDY.mint, 0); label(ctx, say, x + (q > 0.75 ? Math.sin(t * 40) * 2 : 0), y - 5, 15, CANDY.cream); };
/** The teapot's three heats, and which one it is. */
function gauge(ctx, s, t) {
  const now = ['warm', 'fizz', 'steam'].indexOf(s.heatIs), x = s.W / 2, y = s.tall ? 26 : s.H / 2 - 4; box(ctx, x - 104, y - 17, 208, 34, 17, INK, 0);
  for (const [i, [say, c]] of [['WARM', CANDY.tangerine], ['FIZZ', CANDY.bubblegum], ['STEAM', CANDY.cream]].entries()) { const X = x - 68 + i * 68, on = i === now; box(ctx, X - 32, y - 13, 64, 26, 13, on ? c : mix(c, INK, 0.7), 0); ctx.font = '800 15px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = on ? INK : mix(c, INK, 0.2); ctx.fillText(say, X, y + 5.5 + (on ? Math.sin(t * 5) : 0)); }
  if (s.phase === 'wave') { const q = 1 - (s.waveT % s.level.boil) / s.level.boil; box(ctx, x - 96, y + 20, Math.max(6, 192 * q), 6, 3, CANDY.lemon, 0); }
}

// ---- The towers ---------------------------------------------------------------------------------------------------------------------------------
/** Draws one of these towers (0,0 is its tile's middle), or says false. */
export function dropTower(ctx, kind, t, o = {}) {
  const tw = o.tw ?? {}, lv = o.level ?? 1;
  if (kind === 'sieve') {
    const held = tw.held > 0, col = held ? CANDY.cherry : tw.points ? CANDY.lemon : lv > 1 ? CANDY.gold : CANDY.cream; dot(ctx, 0, 3, 23, rgba(INK, 0.35)); ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.fillStyle = rgba(col, 0.28); ctx.fill(); ctx.strokeStyle = shade(col, 0.4); ctx.lineWidth = 6.5; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
    if (!tw.points) { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.clip(); for (let i = -2; i <= 2; i++) { line(ctx, [[i * 7, -20], [i * 7, 20]], rgba(WHITE, 0.5), 1.2); line(ctx, [[-20, i * 7], [20, i * 7]], rgba(WHITE, 0.5), 1.2); } ctx.restore(); }
    if (lv > 1) for (let i = 0; i < lv - 1; i++) ball(ctx, -6 + i * 12, 20, 4, CANDY.cherry, 0.8);
    if (held) label(ctx, 'HOLD', 0, 5, 14, WHITE);
    return true;
  }
  if (kind === 'amoeba') { const q = tw.boing != null && o.now != null ? Math.max(0, 1 - (o.now - tw.boing) / 0.4) : 0, w = Math.sin(t * 3) * 1.5; shadow(ctx, 0, 14, 24, 8, 0.25); ctx.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = 21 + Math.sin(a * 5 + t * 2) * 2.2 + (lv - 1) * 1.5; ctx.lineTo(Math.cos(a) * (r + w + q * 7), 3 + Math.sin(a) * (r * 0.72 - w - q * 6)); } ctx.closePath(); ctx.fillStyle = litFill(ctx, 0, 0, 24, CANDY.lime); ctx.fill(); outline(ctx, CANDY.lime, 1.8); ball(ctx, 9, 6, 4.5, CANDY.mint, 0.8); eyes(ctx, -3, 0, 1.2); smile(ctx, -3, 6, 3.4); for (let i = 1; i < lv; i++) sparkle(ctx, -14 + i * 9, -11, 4, t, WHITE); return true; }
  if (!['magpost', 'prism', 'sponge', 'blower'].includes(kind)) return false;
  shadow(ctx, 0, 19, 20, 7, 0.28);
  if (kind === 'magpost') { const col = HUE[tw.hue ?? 'r'], y = -14; box(ctx, -9, 8, 18, 12, 3, STEEL, 1.4); line(ctx, [[0, 10], [0, -2]], shade(STEEL, 0.25), 6); line(ctx, [[0, 10], [0, -2]], STEEL, 4); curve(ctx, shade(col, 0.4), 12.5, () => ctx.arc(0, y + 1, 11, Math.PI, 0, true)); curve(ctx, col, 10, () => ctx.arc(0, y + 1, 11, Math.PI, 0, true)); for (const d of [-11, 11]) box(ctx, d - 5, y - 9, 10, 9, 1.5, WHITE, 1); if (tw.hue) { ball(ctx, 0, 9, 8.5, INK, 0.6); mark(ctx, tw.hue, 0, 9, 5.6); } eyes(ctx, 0, y + 11, 0.7); for (let i = 1; i < lv; i++) ball(ctx, -5 + i * 5 - 2.5, 22, 2.6, CANDY.gold, 0.7); for (let i = 0; i < 2; i++) { const u = (t * 0.8 + i / 2) % 1; curve(ctx, rgba(col, 0.6 * (1 - u)), 2, () => ctx.arc(0, y - 8, 8 + u * 14, Math.PI + 0.7, -0.7)); } return true; }
  if (kind === 'prism') { const hot = tw.lit != null && o.now != null && o.now - tw.lit < 0.35; box(ctx, -12, 10, 24, 10, 3, BRASS, 1.5); if (hot) glow(ctx, 0, -8, 40, CANDY.lemon, 0.7); poly(ctx, [[0, -30], [19, 10], [-19, 10]], mix(CANDY.sky, WHITE, 0.45), 1.8); poly(ctx, [[0, -30], [6, 10], [-19, 10]], mix(CANDY.sky, WHITE, 0.72), 0); for (const [i, c] of [CANDY.cherry, CANDY.lemon, CANDY.mint, CANDY.blueberry].entries()) line(ctx, [[4, -8], [17, -5 + i * 4]], c, 2); eyes(ctx, -3, 0, 1); for (let i = 1; i < lv; i++) sparkle(ctx, -8 + i * 8, -34, 5, t, CANDY.lemon); return true; }
  if (kind === 'sponge') { const q = tw.wiped != null && o.now != null ? Math.max(0, 1 - (o.now - tw.wiped) / 0.35) : 0; ctx.save(); ctx.translate(Math.cos(o.aim ?? 0) * q * 10, Math.sin(o.aim ?? 0) * q * 10); ctx.scale(1 + q * 0.12, 1 - q * 0.2); box(ctx, -18, 5, 36, 14, 5, CANDY.mint, 1.6); box(ctx, -18, -19, 36, 28, 6, CANDY.lemon, 1.8); for (const [x, y, r] of [[-11, -12, 2.6], [10, -10, 3], [12, 3, 2], [-12, 3, 2.2], [1, -15, 1.8]]) dot(ctx, x, y, r, shade(CANDY.lemon, 0.2)); eyes(ctx, 0, -6, 1.3); smile(ctx, 0, 0, 4); for (let i = 0; i < 1 + lv; i++) film(ctx, -14 + i * 11, -21 + Math.sin(t * 2 + i) * 2, 4 + (i % 2) * 2, CANDY.sky, 0.4); ctx.restore(); return true; }
  const puff = tw.puffed != null && o.now != null && o.now - tw.puffed < 0.4; box(ctx, -18, -4, 36, 24, 4, CANDY.sky, 1.8); for (const x of [-11, 0, 11]) ball(ctx, x, 11, 3.2, CANDY.bubblegum, 0.7); oval(ctx, 0, -4, 11, 3.6, shade(CANDY.sky, 0.45), 1);
  poly(ctx, [[-9, -5], [-13, -22 - (puff ? 6 : 0)], [-3, -17], [3, -27 - (puff ? 6 : 0) + Math.sin(t * 3) * 1.5], [8, -17], [14, -20], [9, -5]], WHITE, 1.4); eyes(ctx, 0, 3, 1); for (let i = 1; i < lv; i++) ball(ctx, -5 + i * 5 - 2.5, 22, 2.6, CANDY.gold, 0.7);
  if (puff) for (let i = 1; i < 4; i++) { const a = o.aim ?? 0; film(ctx, Math.cos(a) * i * 13, -8 + Math.sin(a) * i * 13, 4 + i * 2, CANDY.mint, 0.3); }
  if (tw.at) { const n = tw.at === 'nose'; ball(ctx, 15, -20, 8, INK, 0.6); n ? oval(ctx, 15, -20, 4.6, 3.4, CANDY.mint, 0.6) : poly(ctx, [[20, -20], [13, -24.5], [13, -15.5]], CANDY.lemon, 0.6); }
  return true;
}
/** On top of a gate: who goes which way. */
export function drawWays(ctx, s, t) {
  for (const f of s.forks) {
    const g = gateOn(s, f); if (!g) continue; const n = f.outs.length - 1, limp = s.heatIs === 'steam' && g.level < 2;
    for (const i of [0, n]) {
      const o = f.outs[i], a = Math.atan2(o.y - f.y, o.x - f.x), first = i === 0, open = !g.points || first !== Boolean(g.flip), x = f.x + Math.cos(a) * 34, y = f.y + Math.sin(a) * 34; ctx.save(); ctx.globalAlpha = open && !limp ? 1 : 0.35;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); poly(ctx, [[17, 0], [6, -13], [6, -11], [-13, -11], [-13, 11], [6, 11], [6, 13]], open ? (g.points ? CANDY.lime : CANDY.cream) : EARTH.stone, 1.6); ctx.restore();
      if (!g.points) mark(ctx, first !== Boolean(g.flip) ? 'small' : 'big', x - Math.cos(a) * 3, y - Math.sin(a) * 3, 8); else if (!open) for (const d of [-1, 1]) line(ctx, [[x - 5, y - 5 * d], [x + 5, y + 5 * d]], CANDY.cherry, 3); ctx.restore();
    }
    if (limp) label(ctx, 'floaty!', f.x, f.y - 26, 12, CANDY.cream); if (g.points && s.phase === 'wave' && s.wave === 1) label(ctx, 'TAP', f.x, f.y + 5, 14, WHITE);
  }
}
