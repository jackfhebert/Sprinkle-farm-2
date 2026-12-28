// Sugar Ants, The Backwards Harvest: drawing the moonlit orchard, everybody in pajamas, and the
// waking-up towers (PRD §8.0: palette colours only, light from the top-left, darker outlines, soft shadows).
import { TILE, antAt, pointAt } from './round.js';
import { CANDY, CHARACTER, EARTH, SPRINKLES } from '../art/palette.js';
import { ball as litBall, oval as litOval, outline, shade, mix, hash, shadow, sparkle, rrect, poly, litFill } from '../art/kit.js';
import { drawMoflin } from '../art/moflin.js';
import { drawDino } from '../art/disasters2.js';
import { asleep, backwards, eclipsed, mamaAt, rayOf } from './dream.js';

const TAU = Math.PI * 2, WHITE = '#ffffff', INK = CANDY.licorice, SUNNY = CANDY.lemon, BRASS = mix(CANDY.gold, CANDY.toffee, 0.25), WOOD = mix(EARTH.bark, CANDY.caramel, 0.4);
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const label = (ctx, text, x, y, size, color) => { ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = color; ctx.strokeText(text, x, y); ctx.fillText(text, x, y); };
const curve = (ctx, color, w, build) => { ctx.beginPath(); build(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
const line = (ctx, pts, color, w) => curve(ctx, color, w, () => pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))));
const dot = (ctx, x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill(); };
const ball = (ctx, x, y, r, color, w = 1.2) => litBall(ctx, x, y, r, color, { line: w });
const oval = (ctx, x, y, rx, ry, color, w = 1.2, rot = 0) => litOval(ctx, x, y, rx, ry, color, { line: w, rot });
const box = (ctx, x, y, w, h, r, color, edge = 1.3) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h), color); ctx.fill(); if (edge) outline(ctx, color, edge); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
/** Shut eyes, or wide awake ones. */
const eyes = (ctx, x, y, k, shut, gap = 3) => { for (const d of [-gap, gap]) shut ? curve(ctx, INK, 1.4 * k, () => ctx.arc(x + d * k, y, 1.9 * k, 0.2, Math.PI - 0.2)) : (dot(ctx, x + d * k, y, 2.6 * k, WHITE), dot(ctx, x + d * k + 0.5 * k, y, 1.4 * k, INK)); };

// ---- The orchard at night -------------------------------------------------------------------------------------------
const LOOKS = { moon: [CANDY.grape, CANDY.sky], orchard: [CANDY.grape, CANDY.mint], fluff: [CANDY.bubblegum, CANDY.grape], clouds: [CANDY.blueberry, CANDY.sky], echo: [CANDY.mint, CANDY.sky], mama: [CANDY.grape, CANDY.tangerine], dawn: [CANDY.strawberry, CANDY.tangerine], backwards: [CANDY.blueberry, CANDY.bubblegum], switch: [CANDY.grape, CANDY.blueberry], rim: [CANDY.blueberry, CANDY.grape], eclipse: [CANDY.grape, CANDY.strawberry] };
const tints = (look) => (LOOKS[look] ?? LOOKS.moon).map((c) => mix(mix(c, CANDY.grape, 0.35), WHITE, 0.2));
export const nightRound = (look) => { const [a, b] = tints(look); return [mix(a, CANDY.blackberry, 0.38), mix(b, CANDY.blackberry, 0.6)]; };
const lanes = (ctx, s) => { ctx.beginPath(); for (const rt of s.path.routes) rt.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
export function drawNightBoard(ctx, s, t) {
  const T = TILE, [a, b] = tints(s.level.look), g = ctx.createLinearGradient(0, 0, s.W, s.H); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if ((c + r) % 2) { ctx.fillStyle = rgba(WHITE, 0.09); ctx.fillRect(c * T, r * T, T, T); } if (s.path.keys.has(`${c},${r}`)) continue; const h = hash(c, r, 4), x = (c + 0.2 + h * 0.6) * T, y = (r + 0.3 + hash(c, r, 5) * 0.5) * T;
    if (h < 0.35) for (const d of [-4, 0, 4]) line(ctx, [[x + d, y], [x + d * 1.7, y - 8]], rgba(shade(a, 0.3), 0.5), 2); else if (h > 0.8) { const q = [CANDY.sky, CANDY.lemon, WHITE][c % 3]; for (let i = 0; i < 5; i++) dot(ctx, x + Math.cos(i * TAU / 5) * 4, y + Math.sin(i * TAU / 5) * 4, 2.6, rgba(q, 0.75)); dot(ctx, x, y, 2, CANDY.gold); }
  }
  // Moonlight, falling slantwise.
  for (const x of [0.14, 0.52, 0.84]) { ctx.beginPath(); ctx.moveTo(s.W * x, 0); ctx.lineTo(s.W * (x + 0.09), 0); ctx.lineTo(s.W * (x - 0.05), s.H); ctx.lineTo(s.W * (x - 0.2), s.H); ctx.closePath(); ctx.fillStyle = rgba(WHITE, 0.07); ctx.fill(); }
  ctx.lineJoin = ctx.lineCap = 'round'; lanes(ctx, s); ctx.strokeStyle = mix(b, CANDY.blackberry, 0.42); ctx.lineWidth = T * 0.84; ctx.stroke(); lanes(ctx, s); ctx.strokeStyle = mix(mix(CANDY.cream, a, 0.25), WHITE, 0.25); ctx.lineWidth = T * 0.73; ctx.stroke();
  const back = backwards(s) || (s.phase === 'build' && s.level.flip && s.wave % 2 === 1);
  s.path.routes.forEach((rt, ri) => { for (let d = 30, i = 0; d < rt.length - 20; d += 26, i++) { const q = pointAt(s, d, ri), side = i % 2 ? 7 : -7; ctx.save(); ctx.translate(q.x - q.dy * side, q.y + q.dx * side); ctx.rotate(Math.atan2(q.dy, q.dx) + (back ? Math.PI : 0)); ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.8, 0, 0, TAU); ctx.fillStyle = rgba(a, 0.75); ctx.fill(); dot(ctx, 6.4, 0, 1.4, rgba(a, 0.75)); ctx.restore(); } }); // (sleepy footprints)
  if (s.mama) lane(ctx, s, t);
  for (const [c, r] of s.rockList) tree(ctx, (c + 0.5) * T, (r + 0.5) * T, hash(c, r), t);
}
/** Mama's lane: big footprints, all along it. */
function lane(ctx, s, t) {
  const { from: p, to: q, long } = s.mama, soon = s.phase === 'wave' && s.mama.d == null && s.mama.t < 3, n = Math.floor(long / 44); line(ctx, [[p.x, p.y], [q.x, q.y]], rgba(CANDY.tangerine, soon ? 0.5 + 0.2 * Math.sin(t * 12) : 0.28), TILE * 0.8);
  for (let i = 0; i <= n; i++) { const k = i / n, x = p.x + (q.x - p.x) * k, y = p.y + (q.y - p.y) * k, d = i % 2 ? 9 : -9, up = Math.abs(q.y - p.y) > 1; ctx.save(); ctx.translate(x + (up ? d : 0), y + (up ? 0 : d)); ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x)); const c = rgba(CANDY.toffee, 0.62); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 9, 7, 0, 0, TAU); ctx.fill(); for (const z of [-6, 0, 6]) dot(ctx, 11, z, 3, c); ctx.restore(); }
  if (soon) label(ctx, 'RUMBLE...', Math.max(60, Math.min(s.W - 60, p.x + 56)), Math.max(30, p.y - 22), 18, CANDY.tangerine);
}
/** A backwards apple tree: the apples float UP. Or a hay bale, or a pumpkin with a nightlight in. */
function tree(ctx, x, y, h, t) {
  shadow(ctx, x, y + 18, 23, 7, 0.32);
  if (h < 0.55) { box(ctx, x - 5, y, 10, 19, 3, WOOD, 1.6); for (const [dx, dy, r] of [[-11, -5, 13], [11, -5, 13], [0, -14, 15]]) ball(ctx, x + dx, y + dy, r, mix(CANDY.grape, CANDY.blueberry, 0.45), 1.6); for (let i = 0; i < 3; i++) { const k = (t * 0.16 + i / 3 + h) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); ball(ctx, x - 12 + i * 12, y - 2 - k * 34, 4, CANDY.cherry, 1); ctx.globalAlpha = 1; } } else if (h < 0.8) { box(ctx, x - 22, y - 13, 44, 31, 7, CANDY.gold, 2); for (const d of [-9, 9]) line(ctx, [[x + d, y - 12], [x + d, y + 17]], CANDY.cherry, 3); for (let i = 0; i < 5; i++) line(ctx, [[x - 19 + i * 8, y - 6 + (i % 2) * 10], [x - 12 + i * 8, y - 5 + (i % 2) * 10]], rgba(CANDY.toffee, 0.6), 1.6); } else { glow(ctx, x, y, 44, CANDY.tangerine, 0.35 + 0.08 * Math.sin(t * 5 + h * 9)); for (const d of [-12, 12, 0]) oval(ctx, x + d, y + 3, 12, 15, CANDY.tangerine, 1.5); box(ctx, x - 3, y - 18, 6, 9, 2, EARTH.leafDark, 1.2); eyes(ctx, x, y + 1, 1.5, true, 4); curve(ctx, INK, 1.6, () => ctx.arc(x, y + 7, 4, 0.3, Math.PI - 0.3)); }
}
/** Where they come in: the orchard gate, with a sleepy lantern each side. */
export function drawGate(ctx, x, y, t) {
  shadow(ctx, x, y + 22, 32, 9, 0.3); for (const d of [-22, 22]) { box(ctx, x + d - 5, y - 26, 10, 48, 3, WOOD, 1.8); glow(ctx, x + d, y - 32, 26, SUNNY, 0.5 + Math.sin(t * 3 + d) * 0.08); ball(ctx, x + d, y - 32, 6, CANDY.lemon, 1.3); } curve(ctx, shade(WOOD, 0.4), 9, () => ctx.arc(x, y - 14, 22, Math.PI, 0)); curve(ctx, WOOD, 6, () => ctx.arc(x, y - 14, 22, Math.PI, 0)); for (const d of [-13, 0, 13]) box(ctx, x + d - 4, y - 14, 8, 34, 2.5, mix(WOOD, WHITE, 0.18), 1.3); poly(ctx, [[x - 6, y - 40], [x + 6, y - 40], [x, y - 32]], CANDY.grape, 1);
}

// ---- Everybody's asleep -------------------------------------------------------------------------------------------------
const FUR = ['silver', 'gold', 'pink', 'blue'], STRIPE = [CANDY.sky, CANDY.bubblegum, CANDY.mint, CANDY.tangerine];
/** Old friends, one of each: what a Sleepy Friend really is. */
export const PALS = ['worker', 'runner', 'bee', 'soldier', 'crab', 'tinbee', 'tourant', 'crayr'];
export const DREAM_COLORS = { jamfox: CHARACTER.fox, pal: CANDY.sky, moflin: mix(EARTH.stone, WHITE, 0.4), sloth: CANDY.caramel, snorebee: CANDY.lemon, echodino: CANDY.mint };
/** How to draw one. (Sleepy Friends are drawn by scene.js: they're somebody we know.) */
export function drawSleeper(ctx, x, y, ang, r, kind, t, o = {}) {
  const face = Math.cos(ang) < -0.1 ? -1 : 1, shut = !o.awake, sway = Math.sin(t * 2.4 + (o.id ?? 0)) * 0.09, id = o.id ?? 0;
  if (kind === 'moflin') { drawMoflin(ctx, x, y + r * 0.8, r / 17, t, { color: FUR[id % 4], dir: face, phase: id, hop: o.still ? 0 : (t * 0.8 + id * 0.3) % 1 }); return; }
  if (kind === 'echodino') { ctx.save(); ctx.globalAlpha = 0.72; drawDino(ctx, x, y + r * 0.8, 0.24, t * 0.5, { color: mix(CANDY.mint, CANDY.sky, 0.5), dir: face, pet: false }); ctx.restore(); return; }
  if (kind === 'snorebee') { shadow(ctx, x, y + 14, 14, 4, 0.18); const by = y - 9 + Math.sin(t * 3 + id) * 5; ctx.save(); ctx.translate(x, by); ctx.scale(face, 1); ctx.rotate(sway * 2); for (const d of [-5, 3]) { ctx.save(); ctx.translate(d, -9); ctx.rotate(-0.3 + d * 0.06 + Math.sin(t * 16 + id) * 0.25); oval(ctx, 0, -7, 5, 9, mix(CANDY.sky, WHITE, 0.7), 1.1); ctx.restore(); } oval(ctx, 0, 0, 16, 12, CANDY.lemon, 1.7); for (const d of [-9, -2]) line(ctx, [[d, -9], [d - 1, 9]], INK, 3.4); ball(ctx, 12, -3, 8, CANDY.lemon, 1.5); eyes(ctx, 13, -4, 0.95, shut, 2.8); const b = 3 + (Math.sin(t * 2 + id) + 1) * 3.2; if (shut) { dot(ctx, 20, 2, b, rgba(CANDY.sky, 0.5)); curve(ctx, rgba(WHITE, 0.9), 1, () => ctx.arc(20, 2, b, 0, TAU)); } ctx.restore(); return; }
  shadow(ctx, x, y + r * 0.95, r * 0.95, 4.5, 0.28); ctx.save(); ctx.translate(x, y); ctx.scale(face * r / 14, r / 14); ctx.rotate(sway);
  const step = o.still ? 0 : Math.sin(t * 6 + id) * 2.6;
  if (kind === 'sloth') {
    const c = mix(CANDY.caramel, CANDY.cookie, 0.5); for (const d of [-6, 6]) oval(ctx, d, 12 + step * Math.sign(d) * 0.4, 5, 3.2, shade(c, 0.25), 1); oval(ctx, 0, 1, 12, 13, c, 1.6); for (const d of [-1, 1]) { line(ctx, [[d * 10, -2], [d * 14, 6 + step * d]], shade(c, 0.45), 6.5); line(ctx, [[d * 10, -2], [d * 14, 6 + step * d]], c, 4.4); for (const q of [-1.6, 1.6]) line(ctx, [[d * 14 + q, 7 + step * d], [d * 14 + q, 11 + step * d]], CANDY.cream, 1.4); } oval(ctx, 0, 5, 7, 7, mix(c, WHITE, 0.45), 0); ball(ctx, 1, -9, 9.5, mix(CANDY.cream, CANDY.peanut, 0.4), 1.5); for (const d of [-4, 5]) oval(ctx, d + 0.5, -9, 3.6, 2.6, shade(c, 0.35), 0, d * 0.09); eyes(ctx, 1, -9, 0.95, shut, 4.4); oval(ctx, 1.4, -5.4, 2.2, 1.5, INK, 0); curve(ctx, INK, 1.1, () => ctx.arc(1.4, -4.6, 3, 0.3, Math.PI - 0.3));
  } else { // a Pajama Fox: stripy pajamas, a big tail and a teddy
    const c = CHARACTER.fox, pj = STRIPE[id % 4]; ctx.save(); ctx.translate(-10, 2); ctx.rotate(-0.5 + sway * 2); oval(ctx, -7, 0, 10, 5.5, c, 1.4); oval(ctx, -13, 0, 4.4, 4, WHITE, 1); ctx.restore(); for (const d of [-4, 4]) oval(ctx, d, 12 + step * Math.sign(d) * 0.4, 4.4, 2.8, shade(c, 0.35), 1); box(ctx, -8, -2, 16, 14, 6, pj, 1.6); for (const d of [-4.5, 0, 4.5]) line(ctx, [[d, -1], [d, 11]], rgba(WHITE, 0.75), 1.8); ball(ctx, 1, -9, 9, c, 1.5); for (const d of [-1, 1]) { poly(ctx, [[1 + d * 8, -12], [1 + d * 8.5, -22], [1 + d * 2.5, -16]], c, 1.4); } poly(ctx, [[-3, -7], [13, -5], [4, -1]], CHARACTER.foxLight, 1); dot(ctx, 13, -5.4, 1.9, INK); eyes(ctx, 2, -10, 1, shut, 3.4);
    ctx.save(); ctx.translate(9, 5 + step * 0.4); ball(ctx, 0, 0, 4.4, CANDY.toffee, 1); ball(ctx, 0.5, -5.4, 3.6, CANDY.toffee, 1); for (const d of [-2.6, 3.4]) dot(ctx, d, -8.4, 1.5, shade(CANDY.toffee, 0.2)); eyes(ctx, 0.5, -5.8, 0.4, false, 3.4); ctx.restore();
  }
  ctx.restore();
}
const CAP = { jamfox: [2, -17], sloth: [1, -18], moflin: [9, -15], snorebee: [12, -20], echodino: [5, -26], pal: [9, -12] };
/** On top of everybody: a nightcap, some Zs, a pillow, a stretch. */
export function sleepOver(ctx, s, a, p, r, t) {
  const face = (a.rewind ? -1 : 1) * p.dx * a.dir < -0.1 ? -1 : 1, up = !asleep(a), [cx, cy] = CAP[a.kind] ?? CAP.pal, x = p.x, y = p.y, c = STRIPE[(a.id + 1) % 4];
  if (a.hug > 0) { oval(ctx, x, y + r * 0.85, 25, 10, mix(CANDY.bubblegum, WHITE, 0.55), 1.7); for (const d of [-23, 23]) ball(ctx, x + d, y + r * 0.85, 3, CANDY.lemon, 0.9); }
  if (a.sunny && !up) glow(ctx, x, y, 34, SUNNY, 0.4);
  if (!up) {
    ctx.save(); ctx.translate(x + cx * face, y + cy); ctx.scale(face, 1); ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(-3, -17, -16, -9 + Math.sin(t * 3 + a.id) * 2); ctx.quadraticCurveTo(1, -24, 8, 2); ctx.closePath(); ctx.fillStyle = litFill(ctx, -4, -8, 16, c); ctx.fill(); outline(ctx, c, 1.4); line(ctx, [[-4, -5], [5, -5]], WHITE, 2.2); box(ctx, -9.5, 0, 19, 5, 2.5, WHITE, 1.1); ball(ctx, -16, -8 + Math.sin(t * 3 + a.id) * 2, 3.4, WHITE, 1); ctx.restore();
    const n = a.hp / a.max > 0.66 ? 3 : a.hp / a.max > 0.33 ? 2 : 1; for (let i = 0; i < n; i++) { const k = (t * 0.5 + i / 3 + a.id * 0.23) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); label(ctx, 'z', x + cx * face + 9 + k * 11, y + cy - 9 - k * 19, 9 + k * 8, CANDY.sky); ctx.globalAlpha = 1; }
  } else { // up and stretching
    glow(ctx, x, y - 4, 36, SUNNY, 0.5); const k = Math.sin(Math.min(1, a.woke) * Math.PI / 2); for (const d of [-1, 1]) line(ctx, [[x + d * r * 0.7, y - 3], [x + d * r * (0.9 + k * 0.4), y - 8 - k * 14]], INK, 2.6); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU + t; line(ctx, [[x + Math.cos(q) * r * 1.5, y - 6 + Math.sin(q) * r * 1.5], [x + Math.cos(q) * r * 1.8, y - 6 + Math.sin(q) * r * 1.8]], SUNNY, 2.6); } label(ctx, 'Yaaawn!', x, y - r - 14, 12, CANDY.lemon);
  }
  if (a.five > 0) label(ctx, 'Five more minutes...', x, y - r - 20, 12, CANDY.bubblegum);
  if (a.echo) { ctx.save(); ctx.translate(x - 5 * face, y - r * 1.55); ctx.scale(0.42, 0.42); ctx.globalAlpha = 0.75; dreamTower(ctx, a.echo, t, { level: 1, tw: {} }); ctx.restore(); }
  if (a.humming) for (const d of [-1, 1]) note(ctx, x + d * 15, y - 14 - ((t * 14 + a.id * 7) % 16), CANDY.grape, 0.9);
}
const note = (ctx, x, y, c, k = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); line(ctx, [[2.6, 0], [2.6, -11], [7, -9]], shade(c, 0.35), 2); oval(ctx, 0, 0.6, 3.6, 2.8, c, 1, -0.4); ctx.restore(); };

// ---- Things in the dark -----------------------------------------------------------------------------------------------------
export function dreamThings(ctx, s, t) {
  const out = [], add = (y, draw) => out.push({ y, draw });
  add(-200, () => conga(ctx, s, t)); add(-150, () => sunbeam(ctx, s, t));
  for (const a of s.ants) if (a.kind === 'moflin' && asleep(a) && !a.sunny) add(-100, () => { const p = antAt(s, a), q = (t * 0.7 + a.id * 0.3) % 1; for (const k of [q, (q + 0.5) % 1]) curve(ctx, rgba(CANDY.grape, 0.55 * (1 - k)), 3, () => ctx.arc(p.x, p.y, 18 + k * 66, 0, TAU)); });
  for (const h of s.hedges) add(h.y + 12, () => hedge(ctx, h, t, s));
  if (s.bell) add(s.bell.y + 20, () => dawnBell(ctx, s.bell, t, s));
  for (const q of s.home) add(q.y + 10, () => { const k = q.t / 2.4, x = q.x + q.dir * k * 74, y = q.y - Math.sin(Math.min(1, k * 3) * Math.PI) * 14 + k * 8; ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 2.4); waver(ctx, q, x, y, t); ctx.restore(); });
  const m = mamaAt(s); if (m && s.phase === 'wave') { const hop = Math.abs(Math.sin(t * 7)); add(m.y + 24, () => { shadow(ctx, m.x, m.y + 22, 36, 10, 0.32); drawDino(ctx, m.x, m.y + 22 - hop * 5, 0.46, t * 0.6, { dir: m.dir, color: CANDY.tangerine }); label(ctx, 'STOMP!', m.x - m.dir * 40, m.y - 38 - hop * 6, 15, CANDY.tangerine); }); const b = mamaAt(s, s.mama.d + 84); if (b) add(b.y + 14, () => { drawDino(ctx, b.x, b.y + 14, 0.22, t * 0.5, { dir: m.dir, color: CANDY.lime }); label(ctx, 'z', b.x + 14, b.y - 24, 13, CANDY.sky); }); }
  return out;
}
let waver = () => {};
/** (scene.js knows how to draw everybody: it lends us that.) */
export const lendAnts = (draw) => { waver = (ctx, q, x, y, t) => { draw(ctx, x, y, q.dir < 0 ? Math.PI : 0, 13, q.kind, t * 1.4, { id: q.id, awake: true }); label(ctx, '👋', x, y - 24, 13, WHITE); }; };
/** Holding hands, with a bit of bunting swinging between them. */
function conga(ctx, s, t) {
  const list = s.ants.filter((a) => a.links && asleep(a)).map((a) => ({ a, p: antAt(s, a) })); list.forEach(({ a, p }, i) => { for (const { a: b, p: q } of list.slice(i + 1)) { if ((a.route ?? 0) !== (b.route ?? 0) && Math.hypot(p.x - q.x, p.y - q.y) > 30) continue; const g = Math.hypot(p.x - q.x, p.y - q.y); if (g > 44 || g < 6) continue; curve(ctx, rgba(CANDY.strawberry, 0.8), 3.4, () => { ctx.moveTo(p.x, p.y + 4); ctx.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 + 12 + Math.sin(t * 5 + a.id) * 5, q.x, q.y + 4); }); } });
  if (list.length > 4) for (let i = 0; i < Math.min(4, list.length / 3); i++) { const { p } = list[(i * 3) % list.length]; note(ctx, p.x - 8, p.y - 30 - ((t * 20 + i * 11) % 20), SPRINKLES[i], 1); }
}
/** The ray of dawn, and the sun peeping in where it starts. */
function sunbeam(ctx, s, t) {
  if (!s.sun) return; const ray = rayOf(s), out = eclipsed(s), p = ray.points[0], [dx, dy] = s.sun.dir, sx = p.x + dx * 24, sy = p.y + dy * 24;
  if (!out) { for (const [w, a] of [[46, 0.2], [30, 0.3], [12, 0.55]]) { ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.strokeStyle = rgba(w < 20 ? mix(SUNNY, WHITE, 0.6) : SUNNY, a + Math.sin(t * 3) * 0.02); ctx.lineWidth = w; ctx.beginPath(); ray.points.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke(); }
    let i = 0; for (let k = 1; k < ray.points.length; k++) { const a = ray.points[k - 1], b = ray.points[k], long = Math.hypot(b.x - a.x, b.y - a.y); for (let d = (t * 34) % 46; d < long; d += 46) { const h = hash(++i, 3) * 24 - 12, u = d / long; dot(ctx, a.x + (b.x - a.x) * u + (b.y !== a.y ? h : 0), a.y + (b.y - a.y) * u + (b.x !== a.x ? h : 0), 1.8, rgba(WHITE, 0.95)); } } }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.4; line(ctx, [[sx + Math.cos(a) * 22, sy + Math.sin(a) * 22], [sx + Math.cos(a) * 29, sy + Math.sin(a) * 29]], CANDY.tangerine, 3.4); } ball(ctx, sx, sy, 18, CANDY.lemon, 2); eyes(ctx, sx, sy - 1, 1.3, out); curve(ctx, INK, 1.6, () => ctx.arc(sx, sy + 4, 5, 0.3, Math.PI - 0.3)); if (out) { ball(ctx, sx + 7, sy - 3, 17, mix(CANDY.grape, WHITE, 0.35), 2); eyes(ctx, sx + 7, sy - 4, 1.2, true); }
}
const glass = (ctx, turn, k = 1, spin = 1) => { ctx.save(); ctx.rotate((turn ? 1 : -1) * Math.PI / 4 * spin); box(ctx, -22 * k, -6 * k, 44 * k, 12 * k, 5 * k, BRASS, 1.8); box(ctx, -19 * k, -3.4 * k, 38 * k, 6.8 * k, 3 * k, mix(CANDY.sky, WHITE, 0.6), 0); line(ctx, [[-14 * k, -0.8], [2 * k, -0.8]], WHITE, 2); ctx.restore(); };
function hedge(ctx, h, t, s) {
  shadow(ctx, h.x, h.y + 20, 27, 8, 0.32); const c = mix(EARTH.leafDark, CANDY.blueberry, 0.25); for (const [dx, dy, r] of [[-14, 6, 13], [14, 6, 13], [-10, -9, 13], [11, -9, 13], [0, 2, 16]]) ball(ctx, h.x + dx, h.y + dy, r, c, 1.4); const k = Math.min(1, (s.time - (h.turnedAt ?? -9)) * 5); ctx.save(); ctx.translate(h.x, h.y); glass(ctx, h.turn, 1.1, k < 1 ? k * 2 - 1 : 1); ctx.restore(); curve(ctx, rgba(WHITE, 0.45 + 0.35 * Math.sin(t * 4)), 2.4, () => ctx.arc(h.x, h.y, 28, t, t + 4.4));
}
function dawnBell(ctx, b, t, s) {
  const full = b.n >= b.need, ring = s.time - b.at < 1.6 ? Math.sin(t * 22) * 0.3 : full ? Math.sin(t * 5) * 0.09 : 0, x = b.x, y = b.y; shadow(ctx, x, y + 24, 30, 8, 0.32); if (full) glow(ctx, x, y, 66, SUNNY, 0.65); for (const d of [-24, 24]) box(ctx, x + d - 4, y - 28, 8, 52, 3, WOOD, 1.6); box(ctx, x - 30, y - 34, 60, 9, 4, WOOD, 1.7);
  ctx.save(); ctx.translate(x, y - 26); ctx.rotate(ring); ball(ctx, 0, 36, 5.5, shade(BRASS, 0.25), 1.3); ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(-10, 22, -20, 32); ctx.lineTo(20, 32); ctx.quadraticCurveTo(10, 22, 8, 2); ctx.closePath(); ctx.fillStyle = litFill(ctx, -6, 12, 30, full ? CANDY.gold : mix(BRASS, EARTH.stone, 0.5)); ctx.fill(); outline(ctx, BRASS, 2); eyes(ctx, 0, 18, 1.1, !full); ctx.restore();
  const w = 50; box(ctx, x - w / 2, y + 26, w, 8, 4, INK, 0); if (b.n) box(ctx, x - w / 2 + 1.5, y + 27.5, (w - 3) * b.n / b.need, 5, 2.5, CANDY.lemon, 0); if (full && s.phase === 'wave') label(ctx, 'TAP!', x, y - 42 - Math.abs(Math.sin(t * 5)) * 7, 19, CANDY.lemon);
}
export function drawNightOver(ctx, s, t) {
  for (const q of s.ripples) { const k = q.r / q.far, a = 0.85 * (1 - k * k); curve(ctx, rgba(q.echo ? CANDY.sky : SUNNY, a), q.big ? 13 : 7, () => ctx.arc(q.x, q.y, q.r, 0, TAU)); if (q.r > 14) curve(ctx, rgba(WHITE, a * 0.8), 3, () => ctx.arc(q.x, q.y, q.r - 9, 0, TAU)); }
  for (const q of s.thrown) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.t * 7); if (q.echo) ctx.globalAlpha = 0.6; box(ctx, -14, -9, 28, 18, 7, mix(CANDY.bubblegum, WHITE, 0.5), 1.7); for (const [dx, dy] of [[-14, -9], [14, 9], [-14, 9], [14, -9]]) dot(ctx, dx, dy, 2.6, CANDY.lemon); ctx.restore(); }
  for (const tw of s.towers) if (tw.lull > 0) { ctx.save(); ctx.globalAlpha = 0.45; oval(ctx, tw.x, tw.y - 4, 28, 27, CANDY.sky, 1.4); ctx.restore(); label(ctx, 'Zzz', tw.x, tw.y - 32 - Math.sin(t * 3) * 3, 16, CANDY.sky); label(ctx, 'TAP!', tw.x, tw.y + 8 - Math.abs(Math.sin(t * 5)) * 5, 16, CANDY.lemon); }
  for (const z of s.zzz) { const r = 19 + Math.sin(t * 4 + z.id) * 2; dot(ctx, z.x, z.y, r, rgba(CANDY.grape, 0.42)); curve(ctx, rgba(WHITE, 0.95), 2.2, () => ctx.arc(z.x, z.y, r, 0, TAU)); curve(ctx, WHITE, 3, () => ctx.arc(z.x, z.y, r - 5, 3.5, 4.5)); label(ctx, 'Zzz', z.x, z.y + 5, 14, WHITE); }
  if (eclipsed(s)) { ctx.fillStyle = rgba(CANDY.blackberry, 0.34); ctx.fillRect(0, 0, s.W, s.H); label(ctx, 'ECLIPSE! No sunbeam just now', s.W / 2, 26, 17, CANDY.grape); }
  if (backwards(s) && s.phase === 'wave') label(ctx, '◀◀ BACKWARDS! ◀◀', s.W / 2, 24 + Math.sin(t * 3) * 2, 19, CANDY.bubblegum);
  if (s.held) label(ctx, `The sloths have got ${s.held} more`, s.W / 2, s.H - 10, 14, CANDY.lemon);
}

// ---- The towers -----------------------------------------------------------------------------------------------------------------
export function dreamTower(ctx, kind, t, o = {}) {
  const tw = o.tw ?? {}, lv = o.level ?? 1, since = tw.rang != null && o.now != null ? o.now - tw.rang : 9, trim = [CANDY.cherry, CANDY.sky, CANDY.gold][lv - 1];
  if (!['rooster', 'pillow', 'sunmirror', 'toast', 'pedestal'].includes(kind)) return false; shadow(ctx, 0, 19, 22, 7, 0.32);
  if (kind === 'rooster') { // a rooster sitting on an alarm clock
    const crow = since < 0.6, j = crow ? Math.sin(t * 50) * 1.6 : 0; for (const d of [-9, 9]) line(ctx, [[d, 14], [d * 1.4, 20]], shade(BRASS, 0.3), 4); for (const d of [-10, 10]) ball(ctx, d + j, -8, 5.5, BRASS, 1.3); ball(ctx, j, 5, 15, trim, 2); ball(ctx, j, 5, 11, CANDY.cream, 1); line(ctx, [[j, 5], [j + Math.cos(-t) * 7, 5 + Math.sin(-t) * 7]], INK, 1.8); line(ctx, [[j, 5], [j + Math.cos(-t * 0.2) * 5, 5 + Math.sin(-t * 0.2) * 5]], INK, 2.4);
    ctx.save(); ctx.translate(0, -14); ctx.rotate(crow ? -0.35 : Math.sin(t * 2) * 0.05); for (const [i, c] of [CANDY.mint, CANDY.sky, CANDY.grape].entries()) { ctx.save(); ctx.translate(-9, 0); ctx.rotate(-0.9 + i * 0.5); oval(ctx, -7, 0, 8, 3.4, c, 1); ctx.restore(); } oval(ctx, 0, 0, 11, 9, WHITE, 1.5); ball(ctx, 7, -10, 7, WHITE, 1.4); for (const [dx, r] of [[3, 3], [7, 3.8], [11, 3]]) ball(ctx, dx, -17, r, CANDY.cherry, 0.9); poly(ctx, crow ? [[12, -13], [22, -14], [13, -9]] : [[13, -12], [20, -9], [13, -8]], CANDY.tangerine, 1.1); if (crow) poly(ctx, [[12, -8], [20, -5], [12, -5]], CANDY.tangerine, 1); oval(ctx, 11, -4, 2.2, 3.4, CANDY.cherry, 0.8); eyes(ctx, 8, -11, 0.7, crow, 2.6); ctx.restore();
  } else if (kind === 'pillow') { // a stack of pillows, and a net on a bendy pole
    const a = o.aim ?? -0.8, k = since < 0.35 ? since / 0.35 : 1; [mix(CANDY.sky, WHITE, 0.35), mix(CANDY.bubblegum, WHITE, 0.4), trim].forEach((c, i) => { box(ctx, -20 + i * 2, 9 - i * 9, 40 - i * 4, 12, 6, c, 1.7); for (const d of [-1, 1]) dot(ctx, d * (20 - i * 2), 15 - i * 9, 2.6, CANDY.lemon); }); eyes(ctx, 0, 5, 1.1, false, 4); curve(ctx, INK, 1.4, () => ctx.arc(0, 8, 3.4, 0.3, Math.PI - 0.3)); ctx.save(); ctx.translate(0, -10); ctx.rotate(a * 0.25 + (1 - k) * 1.5); line(ctx, [[0, 0], [0, -18]], shade(WOOD, 0.35), 5); line(ctx, [[0, 0], [0, -18]], WOOD, 3); ctx.beginPath(); ctx.ellipse(0, -25, 11, 9, 0, 0, TAU); ctx.fillStyle = rgba(WHITE, 0.55); ctx.fill(); for (const d of [-5, 0, 5]) { line(ctx, [[d, -33], [d, -17]], rgba(shade(CANDY.sky, 0.2), 0.7), 1); line(ctx, [[-10, -25 + d], [10, -25 + d]], rgba(shade(CANDY.sky, 0.2), 0.7), 1); } curve(ctx, trim, 3.4, () => ctx.ellipse(0, -25, 11, 9, 0, 0, TAU)); ctx.restore();
  } else if (kind === 'sunmirror') { box(ctx, -10, 10, 20, 11, 4, WOOD, 1.6); ball(ctx, 0, 8, 6, BRASS, 1.3); const q = o.now != null ? Math.min(1, (o.now - (tw.turnedAt ?? -9)) * 5) : 1; glass(ctx, tw.turn ?? 1, 1 + lv * 0.06, q < 1 ? q * 2 - 1 : 1); for (let i = 1; i < lv; i++) sparkle(ctx, -14 + i * 14, -20, 6, (t * 0.7 + i * 0.3) % 1, trim);
  } else if (kind === 'toast') { // a toaster with a propeller, and two slices taking turns
    const pop = (d) => Math.max(0, Math.sin(t * 2.2 + d)) * 9; for (const [d, q] of [[-7, 0], [7, 2.4]]) { const y = -14 - pop(q); box(ctx, d - 7, y, 14, 18, 5, CANDY.toffee, 1.5); box(ctx, d - 4.6, y + 3, 9.2, 13, 3, CANDY.vanilla, 0); eyes(ctx, d, y + 7, 0.65, false, 3); } box(ctx, -20, -4, 40, 24, 9, mix(trim, WHITE, 0.25), 2); line(ctx, [[-13, 1], [8, 1]], rgba(WHITE, 0.8), 3); ctx.save(); ctx.translate(0, 9); dot(ctx, 0, 0, 9, shade(trim, 0.35)); ctx.rotate(t * 9); for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); oval(ctx, 0, -4.6, 2.6, 4.4, CANDY.cream, 0.7); } ctx.restore(); ball(ctx, 0, 9, 2.4, BRASS, 0.8);
    for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1; curve(ctx, rgba(CANDY.vanilla, 0.9 * (1 - k)), 2.6, () => { for (let j = 0; j <= 8; j++) ctx.lineTo(-12 + i * 12 + Math.sin(j * 0.9 + t * 3) * 3, -20 - k * 20 - j * 1.6); }); }
  } else { // a marble pedestal with a see-through ghost of whatever it heard last
    const busy = tw.busy > 0; box(ctx, -19, 12, 38, 9, 3, mix(EARTH.stone, WHITE, 0.4), 1.7); box(ctx, -12, -4, 24, 17, 2, mix(EARTH.stone, WHITE, 0.6), 1.5); for (const d of [-6, 0, 6]) line(ctx, [[d, -2], [d, 11]], rgba(EARTH.stone, 0.9), 2); box(ctx, -17, -10, 34, 8, 3, trim, 1.6); glow(ctx, 0, -20, 26, CANDY.sky, busy ? 0.75 : 0.35); ctx.save(); ctx.translate(0, -22); ctx.rotate(-t * 0.8); for (let i = 0; i < 3; i++) curve(ctx, rgba([CANDY.sky, CANDY.grape, WHITE][i], 0.9), 2.4, () => ctx.arc(0, 0, 5 + i * 4, i * 2, i * 2 + 4)); ctx.restore(); eyes(ctx, 0, 3, 0.95);
  }
  return true;
}
