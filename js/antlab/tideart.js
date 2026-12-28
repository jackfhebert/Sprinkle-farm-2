// Sugar Ants, The Saltwater Postal Service: drawing the sea, the docks, everybody
// who swims, their towers, the ships and the sea legends (PRD §8.0: palette
// colours only, light from the top-left, darker outlines, soft shadows).
import { TILE, antAt, pointAt, towerStats } from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball as litBall, oval as litOval, outline, shade, mix, hash, shadow, gloss, sparkle, tube, rrect, poly } from '../art/kit.js';
import { SEA, dragonHead, drawVisitor } from '../art/sea.js';
import { BAG_PULLS, RAFTS, isFlat, isLand, lowTide, raftPoint, sandbag, soggy, sunk } from './tide.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const label = (ctx, text, x, y, size, color) => {
  ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.strokeStyle = CANDY.licorice; ctx.fillStyle = color; ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
};
const curve = (ctx, color, w, build) => { ctx.beginPath(); build(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
// (dots without an outline are just filled: a canvas can't draw a line 0 wide)
const ball = (ctx, x, y, r, color, o = {}) => { if (o.line !== 0) return litBall(ctx, x, y, r, color, o); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill(); };
const oval = (ctx, x, y, rx, ry, color, o = {}) => { if (o.line !== 0) return litOval(ctx, x, y, rx, ry, color, o); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, o.rot ?? 0, 0, TAU); ctx.fillStyle = color; ctx.fill(); };
const box = (ctx, x, y, w, h, r, color, line = 1.4) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = color; ctx.fill(); if (line) outline(ctx, color, line); };
const face = (ctx, x, y, k = 1, asleep = false) => {
  for (const d of [-4, 4]) asleep ? curve(ctx, CANDY.licorice, 1.3 * k, () => ctx.arc(x + d * k, y, 2 * k, 0.2, Math.PI - 0.2)) : ball(ctx, x + d * k, y, 1.7 * k, CANDY.licorice, { glossy: false, line: 0 });
  curve(ctx, CANDY.licorice, 1.2 * k, () => ctx.arc(x, y + 2 * k, 2.6 * k, 0.3, Math.PI - 0.3));
};
/** Rings of water round something floating. */
const ripple = (ctx, x, y, r, t) => { for (const q of [(t * 0.4) % 1, (t * 0.4 + 0.5) % 1]) curve(ctx, rgba('#ffffff', 0.5 * (1 - q)), 1.6, () => ctx.ellipse(x, y, r * (0.75 + q * 0.5), r * 0.42 * (0.75 + q * 0.5), 0, 0, TAU)); };
const bubble = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = rgba(CANDY.sky, 0.28); ctx.fill(); curve(ctx, rgba('#ffffff', 0.85), 1.5, () => ctx.arc(x, y, r, 0, TAU)); curve(ctx, '#ffffff', 2, () => ctx.arc(x, y, r * 0.7, Math.PI * 1.1, Math.PI * 1.45)); };

export const KRAKEN = mix(CANDY.cherry, CANDY.strawberry, 0.4), MAIL = [CANDY.strawberry, CANDY.lemon, CANDY.blueberry];
const HEAD_COLORS = [CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.bubblegum, CANDY.lemon, CANDY.lime];
const KELP = mix(EARTH.leafDark, CANDY.mint, 0.35);

// ---- The board ------------------------------------------------------------------------------------------
const LANDS = {
  dock: [EARTH.bark, mix(EARTH.bark, CANDY.peanut, 0.25)], sand: [CANDY.peanut, mix(CANDY.peanut, CANDY.vanilla, 0.5)], lily: [EARTH.leaf, mix(EARTH.leaf, CANDY.lime, 0.4)],
  rock: [CANDY.bubblegum, mix(CANDY.bubblegum, '#ffffff', 0.35)], reef: [CANDY.tangerine, mix(CANDY.tangerine, CANDY.vanilla, 0.4)], snow: ['#ffffff', mix(CANDY.sky, '#ffffff', 0.75)],
};
function landTile(ctx, s, c, r, look) {
  const T = TILE, x = c * T, y = r * T, [a, b] = LANDS[look] ?? LANDS.dock, near = (dc, dr) => isLand(s, c + dc, r + dr);
  // A little cliff into the water on the near side, and one shape for tiles that touch.
  if (!near(0, 1)) { ctx.fillStyle = shade(a, 0.4); ctx.fillRect(x + (near(-1, 0) ? 0 : 5), y + T - 9, T - (near(-1, 0) ? 0 : 5) - (near(1, 0) ? 0 : 5), 13); }
  const R0 = 13, corner = (p, q) => (near(p, 0) || near(0, q) ? 0 : R0);
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, T, T - 2, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]) : ctx.rect(x, y, T, T - 2);
  ctx.fillStyle = (c + r) % 2 ? a : b; ctx.fill();
  if (look === 'dock') {
    for (let i = 1; i < 4; i++) curve(ctx, rgba(EARTH.soilDark, 0.45), 1.6, () => { ctx.moveTo(x + 1, y + i * T / 4); ctx.lineTo(x + T - 1, y + i * T / 4); });
    for (const [dx, dy] of [[7, 7], [T - 7, T - 9]]) ball(ctx, x + dx, y + dy, 1.7, EARTH.soilDark, { glossy: false, line: 0 });
  } else if (look === 'sand') for (let i = 0; i < 5; i++) ball(ctx, x + hash(c, r, i) * (T - 12) + 6, y + hash(r, c, i) * (T - 12) + 6, 1.5, CANDY.caramel, { glossy: false, line: 0 });
  else if (look === 'lily') curve(ctx, rgba(EARTH.leafDark, 0.5), 2, () => { for (const d of [-16, 0, 16]) { ctx.moveTo(x + T / 2, y + T / 2); ctx.lineTo(x + T / 2 + d, y + 8); } });
  else if (look === 'rock') for (let i = 0; i < 3; i++) poly(ctx, [[x + 10 + i * 15, y + 16 + (i % 2) * 18], [x + 16 + i * 15, y + 8 + (i % 2) * 18], [x + 20 + i * 15, y + 18 + (i % 2) * 18]], mix(CANDY.grape, '#ffffff', 0.4), 0.8);
  else if (look === 'reef') for (let i = 0; i < 3; i++) ball(ctx, x + 10 + hash(c, i, r) * 36, y + 10 + hash(i, r, c) * 32, 3.4, [CANDY.strawberry, CANDY.lemon, CANDY.bubblegum][i], { line: 0.7 });
  else for (let i = 0; i < 2; i++) sparkle(ctx, x + 12 + hash(c, r, i) * 30, y + 12 + hash(i, r, c) * 30, 3, i, CANDY.sky);
}
function water(ctx, s, t) {
  const T = TILE, g = ctx.createLinearGradient(0, 0, s.W * 0.4, s.H);
  const ice = s.level.look === 'snow' ? 0.35 : 0;
  g.addColorStop(0, mix(SEA.mid, '#ffffff', ice)); g.addColorStop(1, mix(SEA.shallow, '#ffffff', ice));
  ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  ctx.fillStyle = rgba('#ffffff', 0.08);
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if ((c + r) % 2) ctx.fillRect(c * T, r * T, T, T);
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if (hash(c, r, 7) > 0.45 || isLand(s, c, r)) continue;
    const x = (c + 0.2 + hash(c, r, 1) * 0.4) * T + Math.sin(t * 0.8 + c) * 5, y = (r + 0.2 + hash(c, r, 2) * 0.6) * T;
    curve(ctx, rgba('#ffffff', 0.35), 2, () => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 5, y - 4, x + 10, y); ctx.quadraticCurveTo(x + 15, y + 4, x + 20, y); });
  }
}
export function drawSeaBoard(ctx, s, t) {
  const T = TILE, low = lowTide(s), look = s.level.look;
  water(ctx, s, t);
  // Mud flats: dry sand, or sand you can just see through the water.
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if (!isFlat(s, c, r)) continue;
    ctx.fillStyle = low ? ((c + r) % 2 ? CANDY.peanut : mix(CANDY.peanut, CANDY.caramel, 0.25)) : rgba(CANDY.peanut, 0.32 + Math.sin(t * 1.4 + c * 0.7 + r) * 0.06);
    ctx.fillRect(c * T, r * T, T, T);
    if (low && hash(c, r, 3) < 0.4) oval(ctx, (c + 0.5) * T, (r + 0.6) * T, 12, 5, SEA.shallow, { glossy: false, line: 0.6 });
    if (low && hash(c, r, 5) < 0.2) ball(ctx, (c + 0.3) * T, (r + 0.3) * T, 4, CANDY.bubblegum, { line: 0.8 }); // a shell
  }
  // The way in: a deep channel with a foamy edge.
  const routes = s.path.routes.filter((rt) => !rt.air);
  const line = (rts) => { ctx.beginPath(); for (const rt of rts) rt.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
  ctx.lineJoin = ctx.lineCap = 'round';
  line(routes); ctx.strokeStyle = rgba('#ffffff', 0.75); ctx.lineWidth = T * 0.8; ctx.stroke();
  line(routes); ctx.strokeStyle = mix(SEA.deep, SEA.mid, 0.25); ctx.lineWidth = T * 0.7; ctx.stroke();
  line(routes); ctx.strokeStyle = rgba(SEA.deep, 0.55); ctx.lineWidth = T * 0.34; ctx.stroke();
  if (s.flats.size && low) for (const rt of routes) for (const [c, r] of rt.cells) if (isFlat(s, c, r)) { ctx.fillStyle = mix(CANDY.caramel, CANDY.peanut, 0.4); ctx.fillRect(c * T, r * T + 8, T, T - 16); for (let i = 0; i < 3; i++) ball(ctx, (c + 0.2 + i * 0.3) * T, (r + 0.4 + (i % 2) * 0.2) * T, 2.4, EARTH.soil, { glossy: false, line: 0 }); }
  ctx.fillStyle = rgba('#ffffff', 0.4);
  routes.forEach((rt) => { const ri = s.path.routes.indexOf(rt); for (let d = 60; d < rt.length - 40; d += 120) { const p = pointAt(s, d + ((t * 34) % 120), ri); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.dy, p.dx)); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill(); ctx.restore(); } });
  for (const rt of s.path.routes) if (rt.air && !s.barge) for (let d = 30; d < rt.length - 40; d += 26) { const p = pointAt(s, (d + t * 40) % rt.length, s.path.routes.indexOf(rt)); ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, TAU); ctx.fill(); }
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (isLand(s, c, r)) landTile(ctx, s, c, r, look);
  // Rock candy sticking out of the water.
  for (const [c, r] of s.rockList) { const x = (c + 0.5) * T, y = (r + 0.5) * T; ripple(ctx, x, y + 14, 24, t); for (const [dx, h, col] of [[-9, 20, CANDY.grape], [8, 24, CANDY.bubblegum], [0, 34, CANDY.mint]]) poly(ctx, [[x + dx - 8, y + 14], [x + dx - 6, y + 14 - h * 0.7], [x + dx, y + 14 - h], [x + dx + 7, y + 14 - h * 0.65], [x + dx + 8, y + 14]], col, 1.3); }
  ctx.strokeStyle = shade(SEA.deep, 0.2); ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, s.W - 3, s.H - 3);
  if (s.whirl) drawWhirl(ctx, s, t);
}
/** Where they all come from: a coral arch with seaweed (or a hole in the ice). */
export function drawReefGate(ctx, x, y, t) {
  ripple(ctx, x, y + 12, 36, t);
  for (const side of [-1, 1]) for (let i = 0; i < 2; i++) tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x + side * (24 + i * 7), y + 16); ctx.quadraticCurveTo(x + side * (28 + i * 7) + Math.sin(t * 2 + i) * 5, y, x + side * (22 + i * 8) + Math.sin(t * 2 + i) * 7, y - 16); }, KELP, 4);
  tube(ctx, () => { ctx.beginPath(); ctx.arc(x, y + 14, 23, Math.PI, 0); }, CANDY.tangerine, 11);
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5; ball(ctx, x + Math.cos(a) * 23, y + 14 + Math.sin(a) * 23, 4.6, [CANDY.strawberry, CANDY.lemon, CANDY.bubblegum][i % 3], { line: 0.9 }); }
}
/** The candy's boat. */
export function drawBoat(ctx, x, y, t, { weigh = 0, look = '' } = {}) {
  y += Math.sin(t * 1.8) * 1.5 + (weigh ? 5 : 0); ripple(ctx, x, y + 26, 46, t);
  ctx.beginPath(); ctx.moveTo(x - 46, y + 8); ctx.quadraticCurveTo(x - 38, y + 34, x - 18, y + 34); ctx.lineTo(x + 20, y + 34); ctx.quadraticCurveTo(x + 40, y + 34, x + 50, y + 6); ctx.closePath();
  ctx.fillStyle = CANDY.berryRed; ctx.fill(); outline(ctx, CANDY.berryRed, 1.8);
  curve(ctx, CANDY.cream, 3, () => { ctx.moveTo(x - 43, y + 15); ctx.quadraticCurveTo(x, y + 21, x + 45, y + 13); });
  box(ctx, x - 9, y + 21, 18, 11, 2, CANDY.cream, 1.1); curve(ctx, shade(CANDY.cream, 0.4), 1.2, () => { ctx.moveTo(x - 8, y + 22); ctx.lineTo(x, y + 28); ctx.lineTo(x + 8, y + 22); });
  if (weigh) for (const d of [-32, 34]) ball(ctx, x + d, y + 22, 6, CANDY.vanilla, { line: 1 });
  return look;
}
function drawWhirl(ctx, s, t) {
  const { x, y } = s.whirl;
  for (const [r, c] of [[88, SEA.deep], [68, mix(SEA.deep, CANDY.blueberry, 0.4)], [48, mix(CANDY.blueberry, CANDY.grape, 0.3)], [28, mix(CANDY.grape, CANDY.blueberry, 0.4)]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c; ctx.fill(); }
  for (let arm = 0; arm < 3; arm++) curve(ctx, rgba('#ffffff', 0.7), 3.5, () => { for (let k = 0; k <= 26; k++) { const q = k / 26, a = s.whirl.a * 2 + t * 0.8 + arm * TAU / 3 + q * 4.2, r = 84 - q * 56; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } });
  for (const d of [-9, 9]) curve(ctx, CANDY.licorice, 2.2, () => ctx.arc(x + d, y - 7, 4, Math.PI + 0.3, TAU - 0.3));
  for (const d of [-16, 16]) ball(ctx, x + d, y, 3.4, CANDY.bubblegum, { glossy: false, line: 0 });
  oval(ctx, x, y + 3, 5 + Math.sin(t * 3), 4, CANDY.blackberry, { glossy: false, line: 0 });
  for (let i = 0; i < RAFTS; i++) { const p = raftPoint(s, i); ctx.save(); ctx.translate(p.x, p.y + 6); for (let k = -2; k <= 2; k++) box(ctx, -24, k * 7 - 4, 48, 7, 3.5, k % 2 ? EARTH.bark : mix(EARTH.bark, CANDY.peanut, 0.3), 1.1); curve(ctx, CANDY.cream, 2.4, () => { ctx.moveTo(-15, -18); ctx.lineTo(-15, 18); ctx.moveTo(15, -18); ctx.lineTo(15, 18); }); ctx.restore(); }
}

// ---- Everybody who swims -----------------------------------------------------------------------------------
const ringFloat = (ctx, k) => { for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(0, 3 * k, 13 * k, 7 * k, 0, i * TAU / 6, (i + 1) * TAU / 6); ctx.strokeStyle = i % 2 ? '#ffffff' : CANDY.cherry; ctx.lineWidth = 4.5 * k; ctx.stroke(); } };
/** A rubber ring, for ants who can't swim. */
export const drawRubberRing = (ctx, x, y, r) => { ctx.save(); ctx.translate(x, y); ringFloat(ctx, r / 11); ctx.restore(); };
function sailor(ctx, t, o) { // an ant in a big barnacle with a sailor hat
  for (const d of [-9, 0, 9]) curve(ctx, shade(CANDY.chocolate, 0.2), 2.6, () => { ctx.moveTo(d, 4); ctx.lineTo(d + Math.sin(t * 9 + d) * 3, 11); });
  const c = o.bare ? CANDY.chocolate : mix(EARTH.stone, CANDY.vanilla, 0.4);
  if (o.bare) ball(ctx, -5, -1, 9, c, { line: 1.3 }); else {
    poly(ctx, [[-18, 7], [-13, -11], [-4, -15], [5, -9], [7, 7]], c, 1.5);
    for (const d of [-11, -5, 1]) curve(ctx, shade(c, 0.35), 1.6, () => { ctx.moveTo(d, 5); ctx.lineTo(d * 0.6 - 2, -10); });
    oval(ctx, -5, -13, 5, 2.4, CANDY.darkChocolate, { glossy: false, line: 0.8 });
  }
  ball(ctx, 11, -5, 7.5, CANDY.chocolate, { line: 1.2 }); eyes(ctx, 13, -6);
  poly(ctx, [[5, -11], [18, -11], [16, -16], [7, -16]], '#ffffff', 1); box(ctx, 4, -12.5, 15, 3, 1.5, CANDY.blueberry, 0.7);
}
const eyes = (ctx, x, y, k = 1) => { for (const d of [-2.6, 2.6]) { ball(ctx, x + d * k, y, 2.3 * k, '#ffffff', { glossy: false, line: 0.5 }); ball(ctx, x + d * k + 0.6, y + 0.2, 1.2 * k, CANDY.licorice, { glossy: false, line: 0 }); } };
function bee(ctx, t) {
  const c = mix(KELP, CANDY.lime, 0.4);
  for (const side of [-1, 1]) { ctx.save(); ctx.translate(-2, -7); ctx.rotate(side * 0.5 + Math.sin(t * 26) * 0.35); oval(ctx, side * 5, -8, 5.5, 10, mix(CANDY.lime, '#ffffff', 0.5), { line: 0.9 }); ctx.restore(); }
  oval(ctx, -3, 0, 12, 8.5, c, { line: 1.3 });
  for (const d of [-9, -3]) curve(ctx, shade(KELP, 0.4), 3, () => { ctx.moveTo(d, -6); ctx.quadraticCurveTo(d + 2, 0, d, 6); });
  curve(ctx, KELP, 3, () => { ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-20, Math.sin(t * 6) * 6, -24, Math.sin(t * 6 + 1) * 5); });
  ball(ctx, 9, -2, 7, c, { line: 1.2 }); eyes(ctx, 11, -3); curve(ctx, CANDY.sky, 1.8, () => ctx.arc(11, -3, 6.2, -2.6, 0.4)); // (a diving mask)
}
function gull(ctx, t, o) {
  const f = Math.sin(t * 9) * 0.6;
  for (const side of [-1, 1]) { ctx.save(); ctx.translate(-1, -3); ctx.rotate(side * 0.2 + f * side); oval(ctx, -2, side * 12, 6, 13, mix(EARTH.stone, '#ffffff', 0.35), { line: 1.2 }); ctx.restore(); }
  oval(ctx, -1, 0, 13, 7.5, '#ffffff', { line: 1.3 }); ball(ctx, 11, -4, 6.8, '#ffffff', { line: 1.2 });
  ball(ctx, 13, -5, 1.6, CANDY.licorice, { glossy: false, line: 0 }); poly(ctx, [[16, -5], [25, -2], [16, 0]], CANDY.tangerine, 1);
  box(ctx, 5, -13, 12, 4, 2, CANDY.blueberry, 0.9); if (o.scared) label(ctx, '!', 12, -18, 15, CANDY.cherry);
}
function sub(ctx, t) {
  for (const d of [-4, 5]) { ball(ctx, d, 2, 5, CANDY.caramel, { line: 1 }); eyes(ctx, d + 1, 1, 0.7); }
  bubble(ctx, 0, 0, 16); curve(ctx, CANDY.lemon, 3, () => { ctx.moveTo(2, -15); ctx.lineTo(2, -22); ctx.lineTo(8, -22); });
  curve(ctx, KELP, 2.4, () => { ctx.ellipse(0, 6, 16, 4, 0, 0.1, Math.PI - 0.1); }); poly(ctx, [[-15, 0], [-22, -5 + Math.sin(t * 20) * 2], [-22, 5 + Math.sin(t * 20) * 2]], CANDY.lemon, 1);
}
function jelly(ctx, t) {
  const c = mix(CANDY.sky, CANDY.grape, 0.25);
  for (let i = 0; i < 5; i++) curve(ctx, mix(c, '#ffffff', 0.3), 2.4, () => { const x = -8 + i * 4; ctx.moveTo(x, 2); ctx.quadraticCurveTo(x + Math.sin(t * 3 + i) * 5, 10, x + Math.sin(t * 3 + i + 1) * 4, 17); });
  ctx.beginPath(); ctx.arc(0, 1, 13 + Math.sin(t * 3), Math.PI, 0); ctx.quadraticCurveTo(6, 6, 0, 3); ctx.quadraticCurveTo(-6, 6, -13, 1); ctx.closePath(); ctx.fillStyle = rgba(c, 0.9); ctx.fill(); outline(ctx, c, 1.4); gloss(ctx, -3, -5, 8, 0.6);
  face(ctx, 0, -5, 0.9); box(ctx, -9, -14, 18, 4, 2, CANDY.berryRed, 0.8); ball(ctx, 0, -17, 3, '#ffffff', { line: 0.6 }); // (a woolly hat)
}
function digger(ctx, t) {
  for (const d of [-8, 0, 8]) curve(ctx, shade(KELP, 0.3), 2.4, () => { ctx.moveTo(d, 3); ctx.lineTo(d + Math.sin(t * 9 + d) * 4, 10); });
  oval(ctx, -7, 0, 9, 7.5, EARTH.soil, { line: 1.2 }); ball(ctx, 8, -2, 7.5, EARTH.soil, { line: 1.2 }); eyes(ctx, 10, -3);
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(3, -6); ctx.lineTo(1, -20); ctx.lineTo(6, -20); }, CANDY.cherry, 3); // a snorkel straw
  curve(ctx, KELP, 3.4, () => { ctx.moveTo(-14, -4); ctx.quadraticCurveTo(-8, -11, -1, -5); });
}
function crab(ctx, t) {
  const c = CANDY.cherry;
  for (const side of [-1, 1]) { for (let i = 0; i < 3; i++) curve(ctx, shade(c, 0.25), 2.2, () => { ctx.moveTo(side * 7, 2 + i * 2); ctx.lineTo(side * (13 + i), 5 + i * 3 + Math.sin(t * 12 + i * 2) * 2); }); ball(ctx, side * 13, -7 + Math.sin(t * 6 + side) * 2, 5, c, { line: 1.1 }); poly(ctx, [[side * 13, -8], [side * 10, -14], [side * 16, -14]], SEA.deep, 0.6); }
  oval(ctx, 0, 1, 11, 7.5, c, { line: 1.3 }); for (const d of [-4, 4]) { curve(ctx, c, 2, () => { ctx.moveTo(d, -5); ctx.lineTo(d, -10); }); ball(ctx, d, -11, 2.8, '#ffffff', { glossy: false, line: 0.7 }); ball(ctx, d, -10.6, 1.4, CANDY.licorice, { glossy: false, line: 0 }); }
}
function admiral(ctx, t) {
  for (const d of [-9, 0, 9]) for (const side of [1]) curve(ctx, CANDY.licorice, 2.8, () => { ctx.moveTo(d, 5); ctx.lineTo(d + Math.sin(t * 6 + d) * 3, 13 * side); });
  oval(ctx, -3, -2, 16, 12, CANDY.blueberry, { line: 1.5 }); curve(ctx, shade(CANDY.blueberry, 0.4), 1.8, () => { ctx.moveTo(-3, -14); ctx.lineTo(-3, 9); });
  for (const [x, y, c] of [[-13, -8, CANDY.tangerine], [-8, 3, CANDY.bubblegum], [3, -10, CANDY.lemon], [-1, 1, CANDY.strawberry]]) ball(ctx, x, y, 3.4, c, { line: 0.8 });
  ball(ctx, 13, -3, 8, CANDY.blueberry, { line: 1.3 }); for (let i = 0; i < 4; i++) ball(ctx, 8 + i * 3.4, 4 + (i % 2) * 2, 3, CANDY.vanilla, { line: 0.6 }); // his beard
  eyes(ctx, 14, -4); poly(ctx, [[4, -9], [22, -9], [18, -17], [13, -20], [8, -17]], CANDY.licorice, 1.1); ball(ctx, 13, -13, 2.6, CANDY.gold, { line: 0.6 });
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(29, -4); }, CANDY.gold, 4);
}
const BODY = { barnacle: sailor, kelpbee: bee, gull, bubblesub: sub, jellyfish: jelly, kelpdigger: digger, crab, admiral };
/** Just the creature, where the pen is. */
export const swimmerBody = (ctx, kind, t, o = {}) => BODY[kind](ctx, t, o);
export function drawSwimmer(ctx, x, y, a, r, kind, t, o = {}) {
  const k = r / (kind === 'admiral' ? 17 : 13), dir = Math.cos(a) < -0.15 ? -1 : 1, still = o.busy > 0;
  if (o.cold) x += Math.sin(t * 34) * 1.3;
  if (o.hit) y -= 2 * k;
  const up = kind === 'gull' ? 20 * k : 0;
  if (up) shadow(ctx, x, y + 6, 12 * k, 5 * k, 0.2); else ripple(ctx, x, y + 9 * k, 17 * k, t);
  ctx.save(); ctx.translate(x, y - up + Math.sin(t * 3 + x * 0.05) * 1.5); ctx.scale(k * dir, k);
  if (o.dim) ctx.globalAlpha *= 0.38;
  BODY[kind](ctx, still ? 0 : t, o);
  if (o.cold) { // a scarf, and chattering teeth
    curve(ctx, CANDY.sky, 1.4, () => { ctx.moveTo(-18, -14); ctx.lineTo(-22, -18); ctx.moveTo(-16, -18); ctx.lineTo(-17, -23); });
  }
  ctx.restore();
  if (o.bubbled) bubble(ctx, x, y - 2, 21 * k);
  if (o.cold && o.heat > 0) { curve(ctx, rgba(CANDY.licorice, 0.5), 6, () => { ctx.moveTo(x - 14, y - 26 * k); ctx.lineTo(x + 14, y - 26 * k); }); curve(ctx, CANDY.tangerine, 4, () => { ctx.moveTo(x - 14, y - 26 * k); ctx.lineTo(x - 14 + 28 * Math.min(1, o.heat), y - 26 * k); }); } else if (o.cold) label(ctx, 'brrr', x, y - 24 * k + Math.sin(t * 5) * 1.5, 12, CANDY.sky);
  if (o.stamps) for (let i = 0; i < Math.min(3, o.stamps); i++) box(ctx, x - 9 + i * 7, y + 8 * k, 5, 5, 1, [CANDY.cherry, CANDY.lemon, CANDY.mint][i], 0.7);
  return { x: x - dir * 5 * k, y: y - up + (up ? 12 : -13) * k };
}
/** Only a shadow and some bubbles: it's down there somewhere. */
export function drawSunk(ctx, x, y, r, kind, t) {
  oval(ctx, x, y + 4, r * 1.1, r * 0.6, mix(SEA.deep, CANDY.blueberry, 0.6), { glossy: false, line: 0 });
  for (let i = 0; i < 3; i++) { const q = (t * 0.9 + i / 3) % 1; bubble(ctx, x + (i - 1) * 7, y - q * 16, 2 + q * 2.4); }
  if (kind === 'kelpdigger') tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x, y + 1); ctx.lineTo(x, y - 8); ctx.lineTo(x + 5, y - 8); }, CANDY.cherry, 2.6);
}

// ---- Towers -------------------------------------------------------------------------------------------------
export function seaTower(ctx, kind, t, { level = 1, aim = 0, recoil = 0, playing = false, bag = false } = {}) {
  const pick = (...c) => c[level - 1];
  if (kind === 'buoy') {
    const y = bag ? 6 : Math.sin(t * 2) * 3;
    if (bag) { for (const d of [-14, 0, 14]) oval(ctx, d, 12, 10, 6, CANDY.peanut, { line: 1.1 }); } else ripple(ctx, 0, 12, 26, t);
    ctx.save(); ctx.translate(0, y); if (!bag) ctx.rotate(Math.sin(t * 1.6) * 0.08);
    poly(ctx, [[-17, 10], [-10, -10], [10, -10], [17, 10]], pick(CANDY.cherry, CANDY.tangerine, CANDY.grape), 1.6); poly(ctx, [[-14.5, 3], [-12, -4], [12, -4], [14.5, 3]], '#ffffff', 0.8);
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -20); }, CANDY.cream, 4);
    ctx.save(); ctx.translate(0, -24); ctx.rotate(aim); ball(ctx, 0, 0, 9, pick(CANDY.sky, CANDY.mint, CANDY.lemon), { line: 1.4 }); box(ctx, 5 - recoil * 8, -4, 13, 8, 3, CANDY.lemon, 1.2); ctx.restore();
    ctx.restore(); return true;
  }
  if (kind === 'clam') {
    const open = recoil > 0 ? 0.05 : 0.45 + Math.sin(t * 2) * 0.08, c = pick(CANDY.bubblegum, CANDY.sky, CANDY.grape);
    ripple(ctx, 0, 12, 27, t); oval(ctx, 0, 7, 21, 9, c, { line: 1.6 }); oval(ctx, 0, 3, 16, 5, CANDY.strawberry, { glossy: false, line: 0.8 }); ball(ctx, 0, 0, 5.5, '#ffffff', { line: 0.8 });
    ctx.save(); ctx.translate(0, 0); ctx.scale(1, 0.55 + open); ctx.beginPath(); ctx.moveTo(-21, 2); for (let i = 0; i <= 6; i++) { const a = Math.PI + i * Math.PI / 6; ctx.quadraticCurveTo(Math.cos(a - 0.26) * 24, 2 + Math.sin(a - 0.26) * 26, Math.cos(a) * 21, 2 + Math.sin(a) * 22); } ctx.quadraticCurveTo(0, -10, -21, 2); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.6);
    for (let i = 1; i < 6; i++) curve(ctx, shade(c, 0.25), 1.5, () => { const a = Math.PI + i * Math.PI / 6; ctx.moveTo(Math.cos(a) * 12, -4 + Math.sin(a) * 8); ctx.lineTo(Math.cos(a) * 19, 2 + Math.sin(a) * 19); }); ctx.restore();
    for (const d of [-7, 7]) { ball(ctx, d, -9, 3.4, '#ffffff', { glossy: false, line: 0.8 }); ball(ctx, d + 0.6, -8.6, 1.7, CANDY.licorice, { glossy: false, line: 0 }); }
    return true;
  }
  if (kind === 'swirl') {
    for (let r = 26; r > 4; r -= 7) { ctx.beginPath(); ctx.ellipse(0, 8, r, r * 0.5, 0, 0, TAU); ctx.fillStyle = mix(SEA.deep, CANDY.grape, 0.5 - r / 60); ctx.fill(); }
    for (let k = 0; k < 2; k++) curve(ctx, '#ffffff', 2, () => { for (let i = 0; i < 14; i++) { const a = t * 5 + k * Math.PI + i * 0.35, r = 24 - i * 1.5; ctx.lineTo(Math.cos(a) * r, 8 + Math.sin(a) * r * 0.5); } });
    const c = pick(CANDY.cherry, CANDY.grape, CANDY.mint); tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(Math.sin(t * 5) * 3, -20); ctx.lineTo(10 + Math.sin(t * 5) * 3, -27); }, '#ffffff', 6);
    for (let i = 0; i < 4; i++) curve(ctx, c, 3, () => { ctx.moveTo(-3 + Math.sin(t * 5) * i * 0.7, 2 - i * 7); ctx.lineTo(3 + Math.sin(t * 5) * i * 0.7, -1 - i * 7); }); return true;
  }
  if (kind === 'anchor') {
    ripple(ctx, 0, 12, 25, t);
    for (const [d, h, ph] of [[-13, 24, 0], [13, 24, 2], [0, 36, 1]]) { const w = Math.sin(t * 2 + ph) * 5 * (1 + recoil * 3); tube(ctx, () => { ctx.beginPath(); ctx.moveTo(d, 12); ctx.quadraticCurveTo(d - w, 12 - h * 0.5, d + w, 12 - h); ctx.quadraticCurveTo(d + w + 7, 6 - h, d + w + 5, 14 - h); }, KRAKEN, 7 - Math.abs(d) * 0.1); for (let i = 1; i < 4; i++) ball(ctx, d - w * 0.5 * (i / 3), 12 - h * i * 0.22, 1.8, CANDY.bubblegum, { glossy: false, line: 0 }); }
    const c = pick(CANDY.gold, CANDY.sky, CANDY.lime); curve(ctx, shade(c, 0.4), 6, () => { ctx.moveTo(0, -8); ctx.lineTo(0, 12); ctx.moveTo(-11, 4); ctx.quadraticCurveTo(-8, 14, 0, 14); ctx.quadraticCurveTo(8, 14, 11, 4); }); curve(ctx, c, 3.6, () => { ctx.moveTo(0, -8); ctx.lineTo(0, 12); ctx.moveTo(-11, 4); ctx.quadraticCurveTo(-8, 14, 0, 14); ctx.quadraticCurveTo(8, 14, 11, 4); ctx.moveTo(4, -11); ctx.arc(0, -11, 4, 0, TAU); }); return true;
  }
  if (kind === 'octo') {
    const c = pick(CANDY.grape, CANDY.strawberry, CANDY.mint), hit = recoil > 0 ? 1 : 0;
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.05 + i * 0.18), x = Math.cos(a) * 23, y = 10 - Math.sin(a) * 4 + (i % 2) * 3, up = (Math.sin(t * 3 + i) + 1) * 3 * (1 - hit); tube(ctx, () => { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 8, -2); ctx.quadraticCurveTo(x * 1.1, -8 - up, x, y - up); }, c, 5); if (i % 2 === 0) { box(ctx, x - 5, y - up - 1, 10, 6, 2, CANDY.toffee, 0.9); } }
    oval(ctx, 0, -14, 16, 17, c, { line: 1.6 }); for (const d of [-5.5, 5.5]) { ball(ctx, d, -13, 4.2, '#ffffff', { glossy: false, line: 0.8 }); ball(ctx, d + 0.6, -12.4, 2, CANDY.licorice, { glossy: false, line: 0 }); } curve(ctx, CANDY.licorice, 1.5, () => ctx.arc(0, -8, 3.4, 0.3, Math.PI - 0.3));
    box(ctx, -12, -34, 24, 7, 3, CANDY.blueberry, 1.2); box(ctx, -14, -28.5, 28, 3, 1.5, CANDY.licorice, 0.6); ball(ctx, 0, -30.5, 2.6, CANDY.gold, { line: 0.6 }); return true;
  }
  if (kind === 'horn') {
    const c = pick(CANDY.cherry, CANDY.blueberry, CANDY.lime), p = 1 + recoil * 0.4; box(ctx, -12, -2, 24, 15, 4, EARTH.bark, 1.4); tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); }, CANDY.gold, 6);
    ctx.save(); ctx.translate(0, -18); ctx.scale(p, p); poly(ctx, [[-13, -4], [6, -13], [6, 13], [-13, 4]], c, 1.5); oval(ctx, 7, 0, 5, 14, CANDY.gold, { line: 1.4 }); oval(ctx, 8, 0, 2.6, 9, CANDY.blackberry, { glossy: false, line: 0 }); ball(ctx, -15, 0, 4.5, CANDY.bubblegum, { line: 1 }); ctx.restore();
    if (recoil) for (const r of [22, 30]) curve(ctx, '#ffffff', 2.4, () => ctx.arc(0, -18, r, -0.5, 0.5)); return true;
  }
  if (kind === 'bubble') {
    box(ctx, -11, -8, 22, 21, 6, pick(CANDY.sky, CANDY.bubblegum, CANDY.lemon), 1.5); face(ctx, 0, 1); ctx.save(); ctx.translate(4, -10); ctx.rotate(0.3 + Math.sin(t * 2) * 0.12); tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -12); }, CANDY.strawberry, 3.4); bubble(ctx, 0, -21, 8); curve(ctx, CANDY.strawberry, 3, () => ctx.arc(0, -21, 9, 0, TAU)); ctx.restore();
    for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; bubble(ctx, 8 + Math.sin(t * 2 + i) * 6 + q * 10, -32 - q * 16, 2.5 + i); } return true;
  }
  if (kind === 'postcannon') {
    const c = pick(CANDY.berryRed, CANDY.blueberry, CANDY.grape); for (const d of [-11, 11]) { ball(ctx, d, 9, 6.5, EARTH.bark, { line: 1.3 }); ball(ctx, d, 9, 2, CANDY.gold, { glossy: false, line: 0 }); }
    box(ctx, -13, -9, 26, 17, 6, c, 1.5); box(ctx, -7, -3, 14, 9, 2, CANDY.cream, 0.9); curve(ctx, shade(CANDY.cream, 0.4), 1.1, () => { ctx.moveTo(-6, -2); ctx.lineTo(0, 3); ctx.lineTo(6, -2); });
    ctx.save(); ctx.translate(0, -13); ctx.rotate(aim); const b = -recoil * 10; box(ctx, -8 + b, -7, 27, 14, 5, c, 1.5); box(ctx, 15 + b, -8.5, 6, 17, 2.5, CANDY.gold, 1.1); ctx.restore(); return true;
  }
  if (kind === 'lighthouse') {
    poly(ctx, [[-13, 13], [-8, -24], [8, -24], [13, 13]], '#ffffff', 1.6); const c = pick(CANDY.cherry, CANDY.blueberry, CANDY.mint);
    for (const [y0, y1] of [[8, -1], [-9, -17]]) { const w = (y) => 8 + (y + 24) / 37 * 5 - 0.8; poly(ctx, [[-w(y0), y0], [-w(y1), y1], [w(y1), y1], [w(y0), y0]], c, 0.7); }
    box(ctx, -9, -34, 18, 10, 3, CANDY.lemon, 1.3); poly(ctx, [[-12, -34], [0, -44], [12, -34]], c, 1.4); ball(ctx, Math.cos(aim) * 5, -29, 3.4, '#ffffff', { glossy: false, line: 0 }); return true;
  }
  if (kind === 'cocoa') {
    const c = pick(CANDY.strawberry, CANDY.mint, CANDY.gold); for (const d of [-8, 0, 8]) { const f = 5 + Math.sin(t * 12 + d) * 1.5; poly(ctx, [[d - 4, 14], [d, 14 - f * 1.6], [d + 4, 14]], d ? CANDY.tangerine : CANDY.lemon, 0.7); }
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(12, -2); ctx.quadraticCurveTo(22, -4, 23, -15); }, c, 6); curve(ctx, shade(c, 0.35), 4, () => ctx.arc(0, -12, 15, Math.PI * 1.1, Math.PI * 1.9)); oval(ctx, 0, -5, 17, 13, c, { line: 1.7 }); oval(ctx, 0, -16, 11, 3.6, CANDY.darkChocolate, { glossy: false, line: 1 }); for (const d of [-4, 4]) ball(ctx, d, -17, 3, '#ffffff', { line: 0.6 }); face(ctx, 0, -5);
    for (let i = 0; i < 3; i++) { const q = (t * 0.6 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= (1 - q) * (playing ? 0.9 : 0.5); ball(ctx, 23 * (i === 0) + (i - 1) * 6, -20 - q * 22, 3 + q * 4, '#ffffff', { glossy: false, line: 0 }); ctx.restore(); } return true;
  }
  return false;
}

// ---- Ships and legends, back to front with everything else: [{ y, draw }] --------------------------------------------
const envelope = (ctx, x, y, k, color) => { box(ctx, x - 11 * k, y - 8 * k, 22 * k, 16 * k, 3 * k, color, 1.4 * k); curve(ctx, shade(color, 0.4), 1.6 * k, () => { ctx.moveTo(x - 10 * k, y - 6 * k); ctx.lineTo(x, y + 2 * k); ctx.lineTo(x + 10 * k, y - 6 * k); }); };
export function seaThings(ctx, s, t) {
  const out = [];
  if (s.galleon) {
    const g = s.galleon;
    out.push({ y: g.y + 14, draw: () => drawVisitor(ctx, 'ship', g.x, g.y + 18, 0.8, t, g.dir) });
    if (g.flag) out.push({ y: g.flag.y, draw: () => { const { x, y } = g.flag; ctx.setLineDash([5, 6]); curve(ctx, CANDY.cherry, 2.4, () => ctx.arc(x, y, 34 + Math.sin(t * 4) * 2, 0, TAU)); ctx.setLineDash([]); tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x, y - 30); }, CANDY.cream, 3); poly(ctx, [[x + 1, y - 31], [x + 24, y - 24 + Math.sin(t * 5) * 2], [x + 1, y - 16]], CANDY.licorice, 1); ball(ctx, x + 8, y - 24, 3.4, CANDY.bubblegum, { line: 0.6 }); } });
  }
  if (s.sort) {
    const q = s.sort;
    out.push({ y: q.y + 20, draw: () => { drawVisitor(ctx, 'kraken', q.x, q.y + 24, 0.62, t); q.held.forEach((c, i) => envelope(ctx, q.x + (i ? 24 + i * 20 : 0), q.y - 62 + Math.sin(t * 3 + i) * 2 + (i ? 10 : 0), i ? 0.7 : 1.35, MAIL[c])); } });
    for (const d of q.docks) out.push({ y: d.y, draw: () => { const y = d.y + Math.sin(t * 2 + d.color) * 2; ripple(ctx, d.x, y + 18, 30, t); ctx.beginPath(); ctx.moveTo(d.x - 28, y); ctx.lineTo(d.x + 28, y); ctx.lineTo(d.x + 20, y + 20); ctx.lineTo(d.x - 20, y + 20); ctx.closePath(); ctx.fillStyle = MAIL[d.color]; ctx.fill(); outline(ctx, MAIL[d.color], 1.8); box(ctx, d.x - 14, y - 18, 28, 19, 4, mix(MAIL[d.color], '#ffffff', 0.35), 1.4); box(ctx, d.x - 9, y - 13, 18, 3.4, 1.6, CANDY.licorice, 0); if (q.held[0] === d.color && s.phase === 'wave') curve(ctx, '#ffffff', 2.6, () => ctx.arc(d.x, y, 34 + Math.sin(t * 6) * 2, 0, TAU)); } });
  }
  if (s.level.bottle) { // Charybdis, with a tummy ache; and what was in it
    const { x, y } = s.belly;
    out.push({ y: y - 40, draw: () => { drawVisitor(ctx, 'charybdis', x, y, 0.72, t); if (!s.told) { label(ctx, 'ooh...', x, y - 34, 13, CANDY.cream); return; } ctx.save(); ctx.translate(x + 50, y - 20 + Math.sin(t * 2) * 3); ctx.rotate(0.35); box(ctx, -8, -14, 16, 28, 6, mix(CANDY.mint, '#ffffff', 0.4), 1.5); box(ctx, -4, -21, 8, 8, 2, EARTH.bark, 1.1); box(ctx, -4, -7, 8, 16, 2, CANDY.cream, 0.8); ctx.restore(); } });
  }
  for (const h of s.heads ?? []) {
    out.push({ y: h.y - 30, draw: () => {
      ripple(ctx, h.x, h.y + 8, 30, t);
      if (h.away > 0) { for (let i = 0; i < 4; i++) bubble(ctx, h.x + (i - 1.5) * 11, h.y + Math.sin(t * 4 + i) * 4, 4 + (i % 2) * 2); return; }
      const c = HEAD_COLORS[h.i % 6]; oval(ctx, h.x, h.y + 5, 34, 19, c, { line: 1.8 }); // (the flat of its head: you walk over it)
      for (const d of [-18, -6, 6, 18]) ball(ctx, h.x + d, h.y - 12, 4, mix(c, CANDY.lemon, 0.45), { glossy: false, line: 1 });
    } });
    out.push({ y: h.y + 20, draw: () => { if (h.away > 0) return; ctx.save(); ctx.translate(h.x + 30, h.y + 22 + Math.sin(t * 2 + h.i) * 2); ctx.scale(0.95, 0.95); dragonHead(ctx, 0, -22, h.rest > 0 ? 0 : t, HEAD_COLORS[h.i % 6], h.i); ctx.restore(); if (!(h.rest > 0) && s.phase === 'wave') { const y = h.y - 26 - Math.abs(Math.sin(t * 3 + h.i)) * 4; label(ctx, 'tickle!', h.x + 32, y, 12, CANDY.lemon); } } });
  }
  for (const q of s.rafts ?? []) { const x = q.x + q.way * q.t * 34, y = q.y - q.t * 5; out.push({ y: y + 400, draw: () => { ctx.save(); ctx.globalAlpha *= Math.min(1, 4 - q.t); ripple(ctx, x, y + 14, 30, t); for (let k = -1; k <= 1; k++) box(ctx, x - 24, y + 6 + k * 6, 48, 7, 3.5, EARTH.bark, 1.1); drawSwimmer(ctx, x, y - 4, q.way < 0 ? Math.PI : 0, 13, q.kind, t); label(ctx, '♥', x + 14, y - 26 - q.t * 3, 17, CANDY.strawberry); ctx.restore(); } }); }
  if (s.bag) out.push({ y: s.bag.y + 60, draw: () => { const { x, y, pulls } = s.bag, up = pulls * 5, k = 1 + Math.sin(t * 5) * 0.04; ctx.save(); ctx.translate(x, y - up); ctx.scale(k, k); ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.fillStyle = rgba(CANDY.gold, 0.35); ctx.fill(); box(ctx, -20, -15, 40, 30, 9, CANDY.gold, 1.8); curve(ctx, shade(CANDY.gold, 0.4), 4, () => ctx.arc(0, -15, 11, Math.PI, 0)); envelope(ctx, 0, 1, 0.8, CANDY.cream); ctx.restore(); label(ctx, `HEAVE! ${pulls}/${BAG_PULLS}`, x, y - up - 36, 17, CANDY.lemon); } });
  return out;
}
/** Over the top of everybody: lily pads, beams, bubbles, ice and the storm. */
export function drawSeaOver(ctx, s, t) {
  for (const [i, p] of (s.pads ?? []).entries()) {
    ctx.save(); ctx.translate(p.x, p.y + Math.sin(t * 1.5 + i) * 1.5); ctx.rotate(i + Math.sin(t * 0.7 + i) * 0.1);
    ctx.beginPath(); ctx.arc(0, 0, 27, 0.35, TAU - 0.05); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = rgba(mix(EARTH.leaf, CANDY.mint, 0.3), 0.93); ctx.fill(); outline(ctx, EARTH.leaf, 1.8);
    for (let k = 1; k < 7; k++) curve(ctx, rgba(EARTH.leafDark, 0.45), 1.5, () => { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(k * 0.85 + 0.3) * 21, Math.sin(k * 0.85 + 0.3) * 21); });
    if (i % 2 === 0) { for (let k = 0; k < 6; k++) { const a = k * TAU / 6; oval(ctx, -8 + Math.cos(a) * 5, 6 + Math.sin(a) * 5, 4.5, 3.4, CANDY.bubblegum, { line: 0.7, rot: a }); } ball(ctx, -8, 6, 3, CANDY.lemon, { line: 0.6 }); }
    ctx.restore();
    if (s.ants.some((a) => sunk(a) && Math.hypot(antAt(s, a).x - p.x, antAt(s, a).y - p.y) < 40)) label(ctx, 'hee hee!', p.x, p.y - 26, 12, CANDY.lime);
  }
  for (const tw of s.towers) {
    if (tw.kind === 'lighthouse' && tw.shining) {
      const r = towerStats('lighthouse', tw.level).range, g = ctx.createRadialGradient(tw.x, tw.y - 24, 4, tw.x, tw.y, r); g.addColorStop(0, rgba(CANDY.lemon, 0.6)); g.addColorStop(1, rgba(CANDY.lemon, 0.06));
      ctx.beginPath(); ctx.moveTo(tw.x, tw.y - 24); ctx.arc(tw.x, tw.y, r, tw.aim - 0.3, tw.aim + 0.3); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    }
    if (tw.kind === 'cocoa') { const r = towerStats('cocoa', tw.level).range, g = ctx.createRadialGradient(tw.x, tw.y, 10, tw.x, tw.y, r); g.addColorStop(0, rgba(CANDY.tangerine, tw.pouring ? 0.34 : 0.16)); g.addColorStop(1, rgba(CANDY.tangerine, 0.02)); ctx.beginPath(); ctx.arc(tw.x, tw.y, r, 0, TAU); ctx.fillStyle = g; ctx.fill(); }
    if (tw.iced > 0) { rrect(ctx, tw.x - 25, tw.y - 36, 50, 54, 9); ctx.fillStyle = rgba(mix(CANDY.sky, '#ffffff', 0.5), 0.6); ctx.fill(); outline(ctx, CANDY.sky, 1.6); curve(ctx, '#ffffff', 3, () => { ctx.moveTo(tw.x - 17, tw.y - 22); ctx.lineTo(tw.x - 9, tw.y - 30); }); label(ctx, 'brrr!', tw.x, tw.y - 42, 13, '#ffffff'); }
    if (s.phase !== 'won' && soggy(s, tw)) { ctx.fillStyle = rgba(SEA.mid, 0.55); ctx.fillRect(tw.x - 26, tw.y - 10, 52, 32); for (let i = 0; i < 3; i++) bubble(ctx, tw.x + (i - 1) * 12, tw.y - 14 - ((t * 0.7 + i / 3) % 1) * 20, 3); label(ctx, 'glub!', tw.x, tw.y - 38, 13, CANDY.sky); }
  }
  for (const a of s.ants) if (a.hugged > 0) { const p = antAt(s, a); for (const d of [-1, 1]) tube(ctx, () => { ctx.beginPath(); ctx.moveTo(p.x + d * 20, p.y + 18); ctx.quadraticCurveTo(p.x + d * 27, p.y - 12, p.x - d * 6, p.y - 5 + d * 6); }, KRAKEN, 6); label(ctx, '♥', p.x, p.y - 26 - Math.abs(Math.sin(t * 4)) * 4, 15, CANDY.strawberry); }
  for (const q of s.shells ?? []) { const k = Math.min(1, q.t / 0.7), x = q.x0 + (q.x - q.x0) * k, y = q.y0 + (q.y - q.y0) * k; shadow(ctx, x, y + 6, 8, 3, 0.2); ball(ctx, x, y - Math.sin(k * Math.PI) * 60, 9, CANDY.bubblegum, { line: 1.3 }); }
  for (const q of s.tubes ?? []) { const x = q.x + (q.tx - q.x) * q.t, y = q.y + (q.ty - q.y) * q.t - Math.sin(q.t * Math.PI) * 40; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(q.ty - q.y, q.tx - q.x)); box(ctx, -12, -5, 24, 10, 5, CANDY.berryRed, 1.2); box(ctx, -4, -5, 8, 10, 1, CANDY.cream, 0.7); ctx.restore(); }
  if (s.level.storm) {
    ctx.fillStyle = rgba(CANDY.blackberry, s.flash ? 0.05 : 0.3); ctx.fillRect(-s.W * 2, -s.H * 2, s.W * 5, s.H * 5);
    if (s.flash) { ctx.fillStyle = rgba(CANDY.lemon, 0.14); ctx.fillRect(-s.W * 2, -s.H * 2, s.W * 5, s.H * 5); }
    for (let i = 0; i < 40; i++) { const x = (hash(i, 1) * s.W + t * 60) % s.W, y = (hash(i, 2) * s.H + t * 420) % s.H; curve(ctx, rgba('#ffffff', 0.45), 1.5, () => { ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13); }); }
  }
  if (s.level.look === 'snow') for (let i = 0; i < 26; i++) ball(ctx, (hash(i, 3) * s.W + Math.sin(t + i) * 14 + s.W) % s.W, (hash(i, 4) * s.H + t * (18 + (i % 5) * 5)) % s.H, 2 + (i % 3), '#ffffff', { glossy: false, line: 0 });
}
export const isBag = (s, tw) => Boolean(s?.level?.sea) && sandbag(s, tw);
