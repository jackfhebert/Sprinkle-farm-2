// Sugar Ants, The Grand Orchestra of the Cracked Moon: drawing the sheet-music path, the band, and the
// colour coming back (PRD §8.0: palette colours only, light from the top-left, darker outlines, soft shadows).
import { TILE, antAt, pointAt, reach } from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball as litBall, oval as litOval, outline, shade, mix, hash, shadow, sparkle, rrect, poly, litFill } from '../art/kit.js';
import { mid } from './layout.js';
import { HUES, STARS, channels, hopping, hushed, layersOf, phase, raysOf, strings } from './song.js';

const TAU = Math.PI * 2, WHITE = '#ffffff', INK = CANDY.licorice, BRASS = mix(CANDY.gold, CANDY.toffee, 0.25), WOOD = mix(EARTH.bark, CANDY.caramel, 0.4);
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const label = (ctx, text, x, y, size, color) => { ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = color; ctx.strokeText(text, x, y); ctx.fillText(text, x, y); };
const curve = (ctx, color, w, build) => { ctx.beginPath(); build(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
const line = (ctx, pts, color, w) => curve(ctx, color, w, () => pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))));
const dot = (ctx, x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill(); };
const ball = (ctx, x, y, r, color, w = 1.2) => litBall(ctx, x, y, r, color, { line: w });
const oval = (ctx, x, y, rx, ry, color, w = 1.2, rot = 0) => litOval(ctx, x, y, rx, ry, color, { line: w, rot });
const box = (ctx, x, y, w, h, r, color, edge = 1.3) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h), color); ctx.fill(); if (edge) outline(ctx, color, edge); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const eyes = (ctx, x, y, k, gap = 3, shut = false) => { for (const d of [-gap, gap]) shut ? curve(ctx, INK, 1.4 * k, () => ctx.arc(x + d * k, y, 1.9 * k, 0.2, Math.PI - 0.2)) : (dot(ctx, x + d * k, y, 2.7 * k, WHITE), dot(ctx, x + d * k + 0.5 * k, y, 1.5 * k, INK)); };
const smile = (ctx, x, y, r) => curve(ctx, INK, 1.5, () => ctx.arc(x, y, r, 0.3, Math.PI - 0.3));
export const HUE = { cherry: CANDY.cherry, lemon: CANDY.lemon, sky: CANDY.sky, grape: CANDY.grape };
const hueOf = (h) => HUE[h] ?? CANDY.cream;
export const SONG_COLORS = { note: CANDY.gold, crabfiddle: CANDY.tangerine, staticcrab: CANDY.blueberry, mutemoth: mix(EARTH.stone, WHITE, 0.4), gobbler: CANDY.lemon, spider9: CANDY.grape, echo9: mix(CANDY.blackberry, EARTH.stone, 0.35) };

/** A quaver: its middle's the round bit. */
export const quaver = (ctx, x, y, k, color) => { line(ctx, [[x + 3.4 * k, y], [x + 3.4 * k, y - 13 * k]], shade(color, 0.45), 2.2 * k); curve(ctx, shade(color, 0.45), 2.4 * k, () => { ctx.moveTo(x + 3.4 * k, y - 13 * k); ctx.quadraticCurveTo(x + 10 * k, y - 10 * k, x + 8 * k, y - 5 * k); }); oval(ctx, x, y, 4.6 * k, 3.6 * k, color, 1, -0.35); };

// ---- The colour coming back ----------------------------------------------------------------------------------------
const BAND = { [CANDY.cherry]: 1, [CANDY.strawberry]: 1, [CANDY.bubblegum]: 1, [CANDY.tangerine]: 1, [CANDY.lemon]: 2, [CANDY.gold]: 2, [CANDY.lime]: 2, [CANDY.sky]: 3, [CANDY.mint]: 3, [CANDY.blueberry]: 3, [CANDY.grape]: 4 };
const bright = (hex) => { const n = parseInt(hex.slice(1), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
/** A colour the way this board can show it just now: brown, till its band's been won back. */
const lit = (s, c) => ((BAND[c] ?? 4) <= channels(s) ? c : mix(EARTH.soilDark, CANDY.vanilla, bright(c) * 0.95));

// ---- The board --------------------------------------------------------------------------------------------------------
const LOOKS = { reveal: [CANDY.grape, CANDY.tangerine], beat: [CANDY.cherry, CANDY.lemon], prism: [CANDY.sky, CANDY.grape], brass: [CANDY.lemon, CANDY.tangerine], mutes: [CANDY.bubblegum, CANDY.sky], arches: [CANDY.mint, CANDY.blueberry], sponge: [CANDY.mint, CANDY.lemon], wires: [CANDY.gold, CANDY.grape], claws: [CANDY.strawberry, CANDY.sky], planet: [CANDY.blueberry, CANDY.mint], finale: [CANDY.cherry, CANDY.sky] };
const soft = (c) => mix(c, WHITE, 0.5);
const looks = (s) => (LOOKS[s.level.look] ?? LOOKS.reveal).map((c) => soft(lit(s, c)));
export const songRound = (look) => { const [a, b] = LOOKS[look] ?? LOOKS.reveal; return [mix(a, CANDY.blackberry, 0.6), mix(b, CANDY.blackberry, 0.75)]; };
/** Trace a tile: a square, or a comb. */
function tile(ctx, s, c, r, grow = 0) {
  const { x, y } = mid(s, c, r);
  if (!s.comb) { const q = TILE / 2 + grow; ctx.rect(x - q, y - q, q * 2, q * 2); return; }
  const R = TILE / Math.sqrt(3) + grow, a0 = s.comb.tall ? 0 : Math.PI / 6; for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3; i ? ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R) : ctx.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } ctx.closePath();
}
const lanes = (ctx, s) => { ctx.beginPath(); for (const rt of s.path.routes) if (!rt.air) rt.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
export function drawSongBoard(ctx, s, t) {
  const T = TILE, [a, b] = looks(s), g = ctx.createLinearGradient(0, 0, s.W, s.H); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  const beat = s.song.t ? 1 - phase(s) : 0;
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    const three = s.comb ? (s.comb.tall ? (((c % 2) + 2) % 2) + r : (r % 2) + c) % 3 : (c + r) % 2; ctx.beginPath(); tile(ctx, s, c, r, s.comb ? -1.6 : 0); if (three || s.comb) { ctx.fillStyle = rgba(WHITE, s.comb ? 0.1 + three * 0.09 : 0.13); ctx.fill(); }
    if (s.path.keys.has(`${c},${r}`)) continue; const h = hash(c, r, 4), p = mid(s, c, r), x = p.x + (h - 0.5) * 22, y = p.y + (hash(c, r, 5) - 0.5) * 18;
    if (h < 0.16) { ctx.save(); ctx.globalAlpha = 0.5; quaver(ctx, x, y + 5, 0.9, lit(s, SPRINKLES[(c * 3 + r) % 5])); ctx.restore(); } else if (h > 0.86) { oval(ctx, x, y, 9, 6, shade(a, 0.13), 0); oval(ctx, x + 1.4, y + 1.2, 6.4, 4, shade(a, 0.06), 0); }
  }
  // A big crack or two in the moon.
  for (let i = 0; i < 2; i++) { let x = s.W * (0.2 + i * 0.5), y = i ? s.H : 0; const pts = [[x, y]]; for (let n = 0; n < 5; n++) { x += (hash(i, n) - 0.35) * 46; y += (i ? -1 : 1) * 20; pts.push([x, y]); } line(ctx, pts, rgba(shade(b, 0.45), 0.4), 4); line(ctx, pts.map(([q, z]) => [q + 1.6, z + 1.6]), rgba(WHITE, 0.4), 1.6); }
  // The path's a long, long piece of music.
  ctx.lineJoin = ctx.lineCap = 'round'; ctx.save(); ctx.translate(3, 5); lanes(ctx, s); ctx.strokeStyle = rgba(INK, 0.16); ctx.lineWidth = T * 0.84; ctx.stroke(); ctx.restore();
  lanes(ctx, s); ctx.strokeStyle = shade(lit(s, CANDY.grape), 0.42); ctx.lineWidth = T * 0.84; ctx.stroke(); lanes(ctx, s); ctx.strokeStyle = mix(CANDY.cream, WHITE, 0.35); ctx.lineWidth = T * 0.74; ctx.stroke();
  s.path.routes.forEach((rt, ri) => {
    if (rt.air) return;
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); for (let d = 0; d <= rt.length; d += 8) { const q = pointAt(s, d, ri), n = pointAt(s, Math.min(rt.length, d + 14), ri), o = pointAt(s, Math.max(0, d - 14), ri), w = n.x - o.x, h = n.y - o.y, l = Math.hypot(w, h) || 1; const X = q.x - h / l * k * 6.4, Y = q.y + w / l * k * 6.4; d ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.strokeStyle = rgba(shade(lit(s, CANDY.grape), 0.2), 0.42); ctx.lineWidth = 1.2; ctx.stroke(); }
    for (let d = 46, i = 0; d < rt.length - 30; d += 62, i++) { const q = pointAt(s, d, ri), k = (hash(i, ri, 3) * 5 | 0) - 2; quaver(ctx, q.x - q.dy * k * 6.4, q.y + q.dx * k * 6.4, 0.62 + beat * 0.1, lit(s, [CANDY.cherry, CANDY.lemon, CANDY.sky, CANDY.grape][i % 4])); }
    ctx.fillStyle = rgba(CANDY.chocolate, 0.28); for (let d = 70; d < rt.length - 40; d += 140) { const p = pointAt(s, d + ((t * 30) % 140), ri); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.dy, p.dx)); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore(); }
  });
  for (const [c, r] of s.level.arches ? [...s.rockList, ...[...s.rocks].map((k) => k.split(',').map(Number)).filter(([c, r]) => !s.rockList.some((q) => q[0] === c && q[1] === r))] : s.rockList) { const p = mid(s, c, r); prop(ctx, s, p.x, p.y, hash(c, r), t); }
  if (s.song.washed.size) { ctx.beginPath(); for (const k of s.song.washed.keys()) { const [c, r] = k.split(',').map(Number); tile(ctx, s, c, r, 0.7); } ctx.fillStyle = rgba(mix(EARTH.stone, WHITE, 0.55), 0.5); ctx.fill(); }
}
/** Things standing about on the moon: a music stand, a big speaker, a drum kit, a moon arch. */
function prop(ctx, s, x, y, h, t) {
  shadow(ctx, x + 3, y + 19, 23, 7, 0.28); const beat = 1 - phase(s), q = (c) => lit(s, c);
  if (s.level.arches) { curve(ctx, shade(EARTH.stone, 0.42), 15, () => ctx.arc(x, y + 12, 19, Math.PI, 0)); curve(ctx, mix(EARTH.stone, WHITE, 0.4), 11, () => ctx.arc(x, y + 12, 19, Math.PI, 0)); curve(ctx, rgba(WHITE, 0.7), 2.4, () => ctx.arc(x, y + 12, 22, Math.PI * 1.1, Math.PI * 1.5)); for (const [dx, dy] of [[-15, 2], [12, -3]]) dot(ctx, x + dx, y + dy, 2.2, shade(EARTH.stone, 0.12)); return; }
  if (h < 0.3) { line(ctx, [[x, y + 18], [x, y - 4]], shade(BRASS, 0.3), 3.4); for (const d of [-9, 9]) line(ctx, [[x, y + 12], [x + d, y + 20]], shade(BRASS, 0.3), 3); poly(ctx, [[x - 19, y - 17], [x + 19, y - 20], [x + 17, y + 3], [x - 17, y + 6]], CANDY.cream, 1.6); for (let i = 0; i < 3; i++) line(ctx, [[x - 14, y - 11 + i * 5], [x + 13, y - 13 + i * 5]], rgba(CANDY.grape, 0.5), 1.2); quaver(ctx, x - 6, y - 3, 0.6, q(CANDY.cherry)); quaver(ctx, x + 5, y - 6, 0.6, q(CANDY.sky)); }
  else if (h < 0.65) { const c = q([CANDY.blueberry, CANDY.strawberry, CANDY.mint][h * 97 % 3 | 0]); box(ctx, x - 17, y - 24, 34, 43, 6, c, 1.8); for (const [dy, r] of [[-13, 6], [6, 10]]) { ball(ctx, x, y + dy, r + beat * 1.4, shade(c, 0.45), 1.4); ball(ctx, x, y + dy, r * 0.42, CANDY.cream, 0.8); } }
  else { oval(ctx, x, y + 9, 22, 13, mix(EARTH.stone, WHITE, 0.35), 1.7); oval(ctx, x - 5, y + 3, 13, 10, mix(EARTH.stone, WHITE, 0.5), 1.4); for (const [dx, dy, r] of [[8, 8, 3.4], [-9, 11, 2.6], [-4, 1, 2.4]]) oval(ctx, x + dx, y + dy, r, r * 0.7, shade(EARTH.stone, 0.1), 0); }
}
/** Where they come in: a stage door, with a curtain. */
export function drawStageDoor(ctx, x, y, t, s) {
  const c = lit(s, CANDY.cherry), sw = Math.sin(t * 2) * 1.5; shadow(ctx, x, y + 23, 31, 8, 0.3); box(ctx, x - 27, y - 32, 54, 54, 8, shade(BRASS, 0.1), 2); box(ctx, x - 21, y - 26, 42, 48, 5, mix(CANDY.blackberry, INK, 0.3), 0);
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + d * 22, y - 27); ctx.lineTo(x + d * 2, y - 27); ctx.quadraticCurveTo(x + d * (8 + sw), y - 4, x + d * 17, y + 22); ctx.lineTo(x + d * 22, y + 22); ctx.closePath(); ctx.fillStyle = litFill(ctx, x + d * 14, y - 12, 34, c); ctx.fill(); outline(ctx, c, 1.4); } for (let i = 0; i < 5; i++) dot(ctx, x - 22 + i * 11, y - 33, 3, (i + Math.floor(t * 3)) % 2 ? CANDY.lemon : CANDY.cream);
}

// ---- Faces -----------------------------------------------------------------------------------------------------------------
/** One of the old gang. who: one of the six acts (or 'king', 'bot', 'badger'). */
export function face(ctx, who, x, y, k, t, i = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (who === 'ants' || who === 'king') { for (const d of [-1, 1]) curve(ctx, INK, 1.5, () => { ctx.moveTo(d * 3, -7); ctx.quadraticCurveTo(d * 5, -13, d * 9, -13); }); ball(ctx, 0, 0, 9, who === 'king' ? CANDY.cherry : CANDY.chocolate, 1.4); if (who === 'king') poly(ctx, [[-7, -7], [-8, -15], [-3, -11], [0, -17], [3, -11], [8, -15], [7, -7]], CANDY.gold, 1.1); }
  else if (who === 'bees') { for (const d of [-1, 1]) { curve(ctx, INK, 1.4, () => { ctx.moveTo(d * 3, -7); ctx.lineTo(d * 5, -13); }); dot(ctx, d * 5, -13, 1.9, INK); } ball(ctx, 0, 0, 9, CANDY.lemon, 1.4); curve(ctx, INK, 2.6, () => ctx.arc(0, 3, 9, Math.PI * 1.2, Math.PI * 1.8)); }
  else if (who === 'foxes') { for (const d of [-1, 1]) poly(ctx, [[d * 9, -3], [d * 9, -15], [d * 2, -7]], CANDY.tangerine, 1.2); ball(ctx, 0, 0, 9, CANDY.tangerine, 1.4); poly(ctx, [[-8, 2], [0, 9], [8, 2], [0, 4]], CANDY.cream, 0); }
  else if (who === 'pirates') { ball(ctx, 0, 0, 9, CANDY.peanut, 1.4); poly(ctx, [[-13, -4], [0, -17], [13, -4], [0, -8]], INK, 1.2); dot(ctx, 0, -10, 2, WHITE); }
  else if (who === 'tardis') { oval(ctx, 0, 1, 11, 9, mix(CANDY.bubblegum, CANDY.grape, 0.3), 1.4); ball(ctx, 0, 5, 4.2, mix(CANDY.bubblegum, WHITE, 0.4), 1); }
  else if (who === 'bot') { box(ctx, -9, -9, 18, 17, 4, CANDY.sky, 1.4); line(ctx, [[0, -9], [0, -14]], INK, 1.5); dot(ctx, 0, -15, 2.4, CANDY.cherry); }
  else if (who === 'badger') { ball(ctx, 0, 0, 9, EARTH.stone, 1.4); box(ctx, -3, -9, 6, 14, 3, WHITE, 0); }
  else { for (let n = -1; n <= 1; n++) poly(ctx, [[n * 5 - 3, -7], [n * 5, -14], [n * 5 + 3, -7]], CANDY.lemon, 1); ball(ctx, 0, 0, 9.4, CANDY.lime, 1.4); }
  eyes(ctx, 0, -0.5, 1.05, 3.3, Math.sin(t * 0.9 + i * 3) > 0.97); if (who !== 'tardis') smile(ctx, 0, 3, 3); ctx.restore();
}
/** What each act plays. */
function plays(ctx, who, x, y, k, t, go) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const j = go ? Math.sin(t * 34) * 2 : 0;
  if (who === 'ants') { oval(ctx, 0, 0, 5, 7, CANDY.toffee, 1.2, 0.5); line(ctx, [[3, -6], [7, -12]], INK, 2); line(ctx, [[-9 + j * 2, 3], [9 + j * 2, -3]], CANDY.cream, 1.6); }
  else if (who === 'bees') { line(ctx, [[-7, 0], [6, 0]], BRASS, 4); poly(ctx, [[4, -3], [13 + j, -7], [13 + j, 7], [4, 3]], CANDY.gold, 1.2); }
  else if (who === 'foxes') { box(ctx, -8, -3, 16 + j, 6, 3, CANDY.bubblegum, 1.1); dot(ctx, 1, -3, 2.4, CANDY.mint); }
  else if (who === 'pirates') { oval(ctx, 0, 2, 11, 5, EARTH.stone, 1.4); oval(ctx, 0, 0, 9, 3.4, CANDY.sky, 1); line(ctx, [[5, -2 + j], [10, -10 + j]], WOOD, 2); }
  else if (who === 'tardis') { curve(ctx, shade(EARTH.stone, 0.3), 2.4, () => { ctx.moveTo(0, -8); ctx.lineTo(7, 5); ctx.lineTo(-7, 5); ctx.closePath(); }); if (go) sparkle(ctx, 5, -5, 5, 0.5, WHITE); }
  else for (const d of [-1, 1]) oval(ctx, d * (go ? 3 : 7), 0, 3, 8, CANDY.gold, 1.2, d * 0.2);
  ctx.restore();
}
export function crab(ctx, k, c, t, { lift = 0, id = 0, claw = c, walk = 9 } = {}) {
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) line(ctx, [[d * 7 * k, 3 * k], [d * (13 + i * 2) * k, (5 + i * 3 + Math.sin(t * walk + i * 2 + d) * 2) * k + lift * 0.3]], shade(c, 0.35), 2 * k);
  for (const d of [-1, 1]) { line(ctx, [[d * 8 * k, -2 * k], [d * 14 * k, -7 * k]], shade(c, 0.25), 3 * k); const up = Math.sin(t * 5 + id + d) * 1.5 * k; ball(ctx, d * 15 * k, -10 * k + up, 4.8 * k, claw, 1.2); poly(ctx, [[d * 14 * k, -11 * k + up], [d * 13 * k, -19 * k + up], [d * 17 * k, -13 * k + up]], claw, 1); poly(ctx, [[d * 16 * k, -11 * k + up], [d * 21 * k, -16 * k + up], [d * 19 * k, -9 * k + up]], claw, 1); }
  oval(ctx, 0, 0, 12 * k, 9 * k, c, 1.5); for (const d of [-1, 1]) line(ctx, [[d * 4 * k, -7 * k], [d * 4 * k, -12 * k]], shade(c, 0.3), 2 * k); eyes(ctx, 0, -13 * k, 1.15 * k, 4);
}
/** Everybody out of tune (sad: 0..1, how much music they still need). They're greyer, the more they need. */
export function drawPlayer(ctx, x, y, ang, r, kind, t, o = {}) {
  const id = o.id ?? 0, sad = o.sad ?? 0, col = (c) => mix(c, mix(EARTH.stone, WHITE, 0.2), sad * 0.6), face1 = Math.cos(ang) < -0.01 ? -1 : 1, ph = o.phase ?? (t * 1.25) % 1, hop = kind === 'staticcrab' ? (o.jump ? Math.sin(ph * Math.PI) * 26 : 0) : kind === 'note' ? Math.sin(ph * Math.PI) * 15 : kind === 'mutemoth' ? 9 + Math.sin(t * 4 + id) * 3 : 0;
  shadow(ctx, x + 2, y + r * 0.85, r * (1.05 - hop * 0.012), r * 0.42, 0.24); ctx.save(); ctx.translate(x, y - hop);
  if (kind === 'note') { const c = col([CANDY.gold, CANDY.tangerine, CANDY.strawberry, CANDY.mint][id % 4]), sq = 1 - (hop < 3 ? 0.14 : 0); ctx.scale(face1, sq); for (const d of [-4, 4]) line(ctx, [[d, 6], [d * 1.4, 12]], shade(c, 0.45), 2.4); line(ctx, [[8, 0], [8, -25]], shade(c, 0.4), 3.6); curve(ctx, shade(c, 0.4), 4.4, () => { ctx.moveTo(8, -25); ctx.quadraticCurveTo(19, -20, 16, -10); }); oval(ctx, 0, 0, 11.5, 9.4, c, 1.7, -0.3); eyes(ctx, 0, -2, 1.2); smile(ctx, 0, 2.4, 3); }
  else if (kind === 'crabfiddle') { crab(ctx, 1.05, col(CANDY.tangerine), t, { id }); oval(ctx, 0, 3, 6, 7.4, CANDY.toffee, 1.3, 0.6); line(ctx, [[4, -3], [9, -10]], INK, 2); const j = Math.sin(t * 14 + id) * 5; line(ctx, [[-10 + j, 6], [10 + j, -1]], CANDY.cream, 1.7); }
  else if (kind === 'staticcrab') { const c = col(CANDY.blueberry); crab(ctx, 0.98, c, t, { id, claw: col(CANDY.lemon), walk: o.jump ? 26 : 5 }); for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3, X = Math.cos(a) * 17, Y = Math.sin(a) * 11 - 3; line(ctx, [[X - 4, Y - 4], [X + 1, Y - 1], [X - 1, Y + 2], [X + 4, Y + 5]], CANDY.lemon, 1.8); } }
  else if (kind === 'mutemoth') { const c = mix(EARTH.stone, WHITE, 0.55), p = col(mix(c, [CANDY.bubblegum, CANDY.sky, CANDY.lemon][id % 3], (1 - sad) * 0.8)), f = 0.35 + 0.65 * Math.abs(Math.sin(t * 9 + id)); for (const d of [-1, 1]) { oval(ctx, d * 11 * f, -4, 11 * f, 12, p, 1.5, d * 0.4); oval(ctx, d * 8 * f, 8, 7 * f, 7, p, 1.3, d * -0.3); dot(ctx, d * 12 * f, -5, 3 * f, shade(c, 0.14)); } oval(ctx, 0, 1, 5, 10, mix(c, WHITE, 0.3), 1.4); for (const d of [-1, 1]) curve(ctx, shade(c, 0.4), 1.4, () => { ctx.moveTo(d * 2, -8); ctx.quadraticCurveTo(d * 5, -15, d * 9, -14); }); eyes(ctx, 0, -4, 1, 2.6); line(ctx, [[-2.4, 2], [2.4, 2]], INK, 1.3); for (const d of [-1.4, 0, 1.4]) line(ctx, [[d, 0.8], [d, 3.2]], INK, 0.9); }
  else if (kind === 'gobbler') { const k = 1 + (o.swell ?? 0) * 0.55, c = col(mix(CANDY.lemon, CANDY.tangerine, (o.swell ?? 0) * 0.4)), w = Math.sin(t * 5 + id) * 1.5; ctx.scale(k, k); for (const d of [-7, 7]) line(ctx, [[d, 11], [d + w * 0.5, 17]], shade(c, 0.45), 3); for (const d of [-1, 1]) { poly(ctx, [[d * 14, -2], [d * 25, -10], [d * 25, 7]], col(CANDY.sky), 1.3); } box(ctx, -16, -15 + w * 0.4, 32, 28 - w * 0.4, 8, c, 1.8); for (const [dx, dy, q] of [[-10, -9, 2.6], [9, -10, 2], [-11, 6, 2], [11, 4, 2.8], [2, -11, 1.6]]) oval(ctx, dx, dy, q, q * 0.8, shade(c, 0.2), 0); eyes(ctx, 0, -4, 1.3, 4); oval(ctx, 0, 5, 5, 3.4 + Math.abs(w), CANDY.berryRed, 1.1); }
  else if (kind === 'spider9') { const c = col(CANDY.grape); for (const d of [-1, 1]) for (let i = 0; i < 4; i++) curve(ctx, shade(c, 0.45), 2, () => { ctx.moveTo(d * 6, i * 2 - 2); ctx.quadraticCurveTo(d * (15 + i), -9 + i * 4, d * (17 + i), 4 + i * 3 + Math.sin(t * 11 + i * 2 + d) * 2); }); ball(ctx, 0, 0, 10.5, c, 1.6); eyes(ctx, 0, -2, 1.25, 3.4); eyes(ctx, 0, -8, 0.65, 3.4); if (o.brave) { for (const d of [-6, 6]) dot(ctx, d, 2.6, 2, rgba(CANDY.strawberry, 0.8)); smile(ctx, 0, 3, 3); } else { const a = o.snip ? Math.abs(Math.sin(t * 16)) * 0.7 : 0.35; ctx.translate(13 * face1, 2); ctx.scale(face1, 1); for (const d of [-1, 1]) { ctx.save(); ctx.rotate(d * a); line(ctx, [[0, 0], [15, 0]], mix(EARTH.stone, WHITE, 0.4), 3.4); curve(ctx, CANDY.cherry, 2.4, () => ctx.arc(-4, d * -2, 3, 0, TAU)); ctx.restore(); } } }
  else if (kind === 'echo9') { const c = mix(CANDY.blackberry, EARTH.stone, 0.3 + (1 - sad) * 0.2); glow(ctx, 0, -6, 74, CANDY.blackberry, 0.4); ctx.globalAlpha *= 0.9; const sw = Math.sin(t * 2) * 5; ctx.beginPath(); ctx.moveTo(-17, -4); ctx.quadraticCurveTo(-36 + sw, 18, -30 + sw, 32); ctx.lineTo(-12, 25); ctx.lineTo(0, 33); ctx.lineTo(13, 25); ctx.lineTo(30 + sw, 32); ctx.quadraticCurveTo(34 + sw, 18, 17, -4); ctx.closePath(); ctx.fillStyle = shade(c, 0.35); ctx.fill(); outline(ctx, c, 1.6); maestro(ctx, 1.5, t, c, mix(c, EARTH.stone, 0.45), true); label(ctx, 'shhh...', 0, 46 + Math.sin(t * 3) * 2, 12, EARTH.stone); }
  ctx.restore(); return { x, y: y - hop - r };
}
/** Clacksworth, the Cosmic Crab Maestro: tuning-fork claws, a big moustache, a bow tie. */
export function maestro(ctx, k, t, c = CANDY.cherry, claw = CANDY.gold, gloomy = false) {
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) line(ctx, [[d * 8 * k, 6 * k], [d * (14 + i * 3) * k, (13 + i * 2) * k]], shade(c, 0.35), 2.6 * k);
  for (const d of [-1, 1]) { const a = Math.sin(t * 3.9 + (d > 0 ? 0 : Math.PI)) * 0.5; ctx.save(); ctx.translate(d * 13 * k, -3 * k); ctx.rotate(d * 0.5 + a); line(ctx, [[0, 0], [0, -14 * k]], shade(c, 0.25), 4 * k); for (const q of [-4, 4]) line(ctx, [[0, -14 * k], [q * k, -18 * k], [q * k, -31 * k]], shade(claw, 0.35), 4.6 * k); for (const q of [-4, 4]) line(ctx, [[0, -14 * k], [q * k, -18 * k], [q * k, -31 * k]], claw, 2.8 * k); ctx.restore(); }
  oval(ctx, 0, 2 * k, 15 * k, 12 * k, c, 1.8); poly(ctx, [[-5 * k, 14 * k], [0, 4 * k], [5 * k, 14 * k]], mix(CANDY.cream, c, gloomy ? 0.5 : 0), 0); for (const d of [-1, 1]) { line(ctx, [[d * 5 * k, -8 * k], [d * 5 * k, -15 * k]], shade(c, 0.3), 2.6 * k); } eyes(ctx, 0, -16 * k, 1.5 * k, 3.6);
  for (const d of [-1, 1]) curve(ctx, gloomy ? shade(c, 0.5) : CANDY.chocolate, 3 * k, () => { ctx.moveTo(0, -1 * k); ctx.quadraticCurveTo(d * 7 * k, 4 * k, d * 12 * k, -3 * k); }); for (const d of [-1, 1]) poly(ctx, [[0, 8 * k], [d * 7 * k, 4 * k], [d * 7 * k, 12 * k]], gloomy ? shade(c, 0.4) : CANDY.sky, 1); 
}

// ---- Things on the board ----------------------------------------------------------------------------------------------------
let dance = () => {};
/** (scene.js knows how to draw everybody: it lends us that.) */
export const lendPlayers = (draw) => { dance = draw; };
export function songThings(ctx, s, t) {
  const out = [], add = (y, draw) => out.push({ y, draw }), L = s.song, ph = phase(s);
  add(-300, () => { for (const d of s.towers) if (d.kind === 'drum' && !hushed(s, d)) { const r = reach(s, d); curve(ctx, rgba(CANDY.lemon, 0.35), 2, () => ctx.arc(d.x, d.y, r, 0, TAU)); curve(ctx, rgba(CANDY.lemon, 0.5 * (1 - ph)), 4, () => ctx.arc(d.x, d.y, r * (0.2 + ph * 0.8), 0, TAU)); } });
  add(-250, () => rays(ctx, s, t)); add(-200, () => wires(ctx, s, t));
  if (L.moon) add(L.moon.y + 16, () => lamp(ctx, L.moon, t, s));
  for (const b of L.beetles) add(b.y + 14, () => { shadow(ctx, b.x, b.y + 17, 23, 7, 0.3); beetle(ctx, b.x, b.y, 1.15, t, s, b); curve(ctx, rgba(WHITE, 0.45 + 0.35 * Math.sin(t * 4)), 2.4, () => ctx.arc(b.x, b.y, 27, t, t + 4.4)); });
  for (const q of L.blocks) add(q.y + 14, () => { const c = hueOf(q.hue), k = Math.max(0, 1 - (s.time - q.at) * 3), y = q.y - k * 5; shadow(ctx, q.x, q.y + 19, 21, 6, 0.3); if (q.on) glow(ctx, q.x, q.y, 48, c, 0.7); box(ctx, q.x - 18, y - 18, 36, 36, 8, q.on ? c : mix(c, EARTH.stone, 0.5), 2); quaver(ctx, q.x - 3, y + 7, 1.15, WHITE); });
  if (L.podium) add(L.podium.y + 14, () => { const p = L.podium; shadow(ctx, p.x, p.y + 22, 29, 8, 0.32); box(ctx, p.x - 23, p.y + 5, 46, 17, 5, WOOD, 1.8); ctx.save(); ctx.translate(p.x, p.y - 7); maestro(ctx, 1.05, t * (L.mood === 'forte' ? 2.4 : L.mood === 'piano' ? 0.6 : 1.3)); ctx.restore(); if (L.mood) label(ctx, L.mood === 'forte' ? 'LOUD!' : 'shhh...', p.x, p.y - 48, 16, L.mood === 'forte' ? CANDY.tangerine : CANDY.sky); });
  L.claws.forEach((q, i) => add(q.y + 16, () => bigClaw(ctx, q, i, t, s)));
  for (const q of L.encore) add(q.y + 8, () => { const k = q.t / 1.5, x = q.x + Math.sin(q.t * 9) * 9, y = q.y - k * 34; ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 2.2); dance(ctx, x, y, q.id % 2 ? 0 : Math.PI, 13, q.kind, t * 2, { id: q.id, sad: 0, brave: true }); quaver(ctx, x + 17, y - 18, 0.9, hueOf(HUES[q.id % 4])); ctx.restore(); });
  if (s.phase === 'won' && s.level.look === 'finale') add(5000, () => present(ctx, s, t));
  return out;
}
function lamp(ctx, m, t, s) { shadow(ctx, m.x, m.y + 22, 27, 8, 0.32); glow(ctx, m.x, m.y - 4, 62, CANDY.lemon, channels(s) ? 0.55 : 0.2); const c = mix(CANDY.vanilla, WHITE, 0.4); ball(ctx, m.x, m.y - 4, 24, c, 2); for (const [dx, dy, r] of [[-9, -9, 4], [9, 3, 5], [-6, 8, 3]]) dot(ctx, m.x + dx, m.y - 4 + dy, r, shade(c, 0.1)); line(ctx, [[m.x + 3, m.y - 28], [m.x - 2, m.y - 17], [m.x + 5, m.y - 10], [m.x, m.y - 2]], shade(c, 0.45), 2.4); eyes(ctx, m.x, m.y + 1, 1.2, 4, true); smile(ctx, m.x, m.y + 6, 4); }
function beetle(ctx, x, y, k, t, s, b) {
  const pop = b.at != null && s ? Math.max(0, 1 - (s.time - b.at) * 4) : 0; ctx.save(); ctx.translate(x, y); ctx.scale(k * (1 + pop * 0.15), k * (1 + pop * 0.15)); for (const d of [-1, 1]) for (let i = -1; i < 2; i++) line(ctx, [[d * 9, 4 + i * 4], [d * 18, 7 + i * 6]], INK, 2.4); ball(ctx, 0, 12, 7.4, mix(CANDY.blueberry, CANDY.grape, 0.5), 1.5); eyes(ctx, 0, 14, 0.95);
  const pts = [[-12, 8], [-15, -4], [-6, -16], [6, -16], [15, -4], [12, 8]], mids = [0, -4]; HUES.forEach((h, i) => { const q = [[0, 1], [1, 2, 3], [3, 4], [4, 5]][i]; poly(ctx, [mids, ...q.map((n) => pts[n])], mix(hueOf(h), WHITE, 0.25), 1); }); poly(ctx, [mids, pts[5], pts[0]], mix(CANDY.sky, WHITE, 0.6), 1); curve(ctx, INK, 1.6, () => { pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); }); line(ctx, [[-9, -5], [-4, -12]], WHITE, 2); ctx.restore();
}
function rays(ctx, s, t) {
  const L = s.song; if (!L.beetles.length) return;
  for (const b of L.beetles) { if (L.moon) for (const [w, a] of [[16, 0.3], [6, 0.8]]) line(ctx, [[L.moon.x, L.moon.y], [b.x, b.y]], rgba(CANDY.cream, a), w); for (const q of raysOf(s, b)) { const c = hueOf(q.hue), good = q.block?.hue === q.hue; line(ctx, [[q.from.x, q.from.y], [q.to.x, q.to.y]], rgba(c, good ? 0.45 : 0.25), good ? 16 : 11); line(ctx, [[q.from.x, q.from.y], [q.to.x, q.to.y]], rgba(mix(c, WHITE, 0.25), good ? 0.95 : 0.7), good ? 6 : 4); const long = Math.hypot(q.to.x - q.from.x, q.to.y - q.from.y); for (let d = (t * 60) % 40; d < long; d += 40) dot(ctx, q.from.x + (q.to.x - q.from.x) * d / long, q.from.y + (q.to.y - q.from.y) * d / long, 2, WHITE); } }
}
function wires(ctx, s, t) {
  for (const g of strings(s)) {
    const { a, b, cut } = g, w = b.x - a.x, h = b.y - a.y, l = Math.hypot(w, h) || 1, since = s.time - Math.max(a.twang ?? -9, b.twang ?? -9), am = (since < 0.8 ? 12 * (1 - since / 0.8) : 2) * Math.sin(t * 46), X = a.x + w / 2, Y = a.y - 20 + h / 2;
    if (cut) { for (const [p, d] of [[a, 1], [b, -1]]) curve(ctx, BRASS, 2.4, () => { ctx.moveTo(p.x, p.y - 20); ctx.quadraticCurveTo(p.x + d * w * 0.15, p.y - 12 + h * d * 0.15, p.x + d * w * 0.2, p.y + 6 + h * d * 0.2 + Math.sin(t * 5) * 4); }); label(ctx, 'TAP! ✂️', X, Y + 24 - Math.abs(Math.sin(t * 5)) * 5, 14, CANDY.lemon); continue; }
    const bow = () => { ctx.moveTo(a.x, a.y - 20); ctx.quadraticCurveTo(X - h / l * am, Y + w / l * am, b.x, b.y - 20); }; curve(ctx, rgba(CANDY.lemon, 0.35), 9, bow); curve(ctx, shade(BRASS, 0.3), 3.8, bow); curve(ctx, mix(CANDY.gold, WHITE, 0.35), 2, bow); if (since < 0.8) quaver(ctx, X, Y - 14 - since * 30, 1.1, CANDY.lemon);
  }
}
function bigClaw(ctx, q, i, t, s) {
  const side = q.x < s.W / 2 === !s.tall || (s.tall && q.y < s.H / 2) ? 1 : -1, since = s.time - q.at, snap = since < 0.35 ? 0 : 1, c = q.rest > 0 ? mix(CANDY.cherry, EARTH.stone, 0.45) : CANDY.cherry; shadow(ctx, q.x, q.y + 22, 31, 9, 0.32); if (!q.rest) glow(ctx, q.x, q.y, 54, CANDY.lemon, 0.4 + Math.sin(t * 5) * 0.15);
  ctx.save(); ctx.translate(q.x, q.y); ctx.scale(side, 1); line(ctx, [[-20, 18], [-7, 8]], shade(c, 0.35), 15); line(ctx, [[-20, 18], [-7, 8]], c, 11); oval(ctx, 0, 0, 17, 15, c, 2); for (const d of [-1, 1]) { ctx.save(); ctx.rotate(d * (0.14 + snap * 0.42)); poly(ctx, [[2, d * 2], [14, d * 13], [30, d * 7], [31, d * 1], [14, d * 1]], CANDY.gold, 1.9); line(ctx, [[12, d * 9], [25, d * 6]], mix(CANDY.gold, WHITE, 0.6), 2); ctx.restore(); } ctx.restore();
  if (q.rest > 0) { box(ctx, q.x - 21, q.y + 25, 42, 7, 3.5, INK, 0); box(ctx, q.x - 19.5, q.y + 26.5, 39 * (1 - q.rest / 6), 4, 2, CANDY.lemon, 0); } else if (s.phase === 'wave') label(ctx, 'TAP!', q.x, q.y - 26 - Math.abs(Math.sin(t * 5)) * 6, 17, CANDY.lemon);
}
/** Island 100 pops open like an enormous birthday present. */
let opened = 0;
function present(ctx, s, t) {
  if (!(t - opened < 60 && t >= opened)) opened = t; const k = Math.min(1, (t - opened) / 1.4), x = s.W / 2, y = s.H / 2 + 14, up = Math.sin(Math.min(1, k * 1.3) * Math.PI / 2) * 74; glow(ctx, x, y - 40, 240, CANDY.lemon, 0.75 * k);
  for (let i = 0; i < 18; i++) { const a = -Math.PI / 2 + (i - 8.5) * 0.17, d = 60 + ((t * 46 + i * 23) % 150); ctx.save(); ctx.globalAlpha = k * (1 - d / 220); quaver(ctx, x + Math.cos(a) * d, y - 24 + Math.sin(a) * d, 1.4, hueOf(HUES[i % 4])); ctx.restore(); }
  shadow(ctx, x, y + 54, 84, 17, 0.35); box(ctx, x - 62, y - 22, 124, 76, 9, CANDY.strawberry, 2.6); box(ctx, x - 11, y - 22, 22, 76, 0, CANDY.lemon, 1.8); oval(ctx, x, y - 24, 58, 14 * k + 1, CANDY.lemon, 1.6); if (k > 0.4) { ctx.save(); ctx.translate(x, y - 34 - k * 14); ball(ctx, 0, 0, 25, EARTH.grass, 2); oval(ctx, 0, 11, 29, 9, CANDY.sky, 1.6); for (const d of [-11, 9]) { line(ctx, [[d, -14], [d, -28]], WOOD, 3); ball(ctx, d, -32, 8, CANDY.bubblegum, 1.4); } ctx.restore(); }
  ctx.save(); ctx.translate(x + 26 * k, y - 32 - up); ctx.rotate(k * 0.55); box(ctx, -69, -13, 138, 26, 7, CANDY.cherry, 2.4); box(ctx, -11, -13, 22, 26, 0, CANDY.lemon, 1.6); for (const d of [-1, 1]) oval(ctx, d * 17, -21, 16, 9, CANDY.lemon, 1.9, d * -0.4); ball(ctx, 0, -17, 7, CANDY.gold, 1.6); ctx.restore();
}

// ---- Over the top -----------------------------------------------------------------------------------------------------------------
export function drawSongOver(ctx, s, t) {
  const L = s.song, ph = phase(s);
  for (const q of L.fx) { if (q.t < 0) continue; const k = Math.min(1, q.t / q.of), c = hueOf(q.hue); if (q.kind === 'beam') { line(ctx, [[q.x, q.y], [q.tx, q.ty]], rgba(c, 0.5 * (1 - k)), 10); line(ctx, [[q.x, q.y], [q.tx, q.ty]], rgba(mix(c, WHITE, 0.4), 1 - k), 4); } else if (q.kind === 'toot') { const a = Math.atan2(q.ty - q.y, q.tx - q.x), l = Math.hypot(q.tx - q.x, q.ty - q.y); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(l, -27); ctx.lineTo(l, 27); ctx.lineTo(8, 6); ctx.closePath(); ctx.fillStyle = rgba(c, 0.4 * (1 - k)); ctx.fill(); for (let i = 0; i < 3; i++) { const d = l * ((k + i / 3) % 1); curve(ctx, rgba(WHITE, 0.8 * (1 - k)), 3, () => { ctx.moveTo(d, -6 - d / l * 20); ctx.quadraticCurveTo(d + 9, 0, d, 6 + d / l * 20); }); } ctx.restore(); } else if (q.kind === 'net') { const x = q.x + (q.tx - q.x) * k, y = q.y + (q.ty - q.y) * k; line(ctx, [[q.x, q.y], [x, y]], WOOD, 3); curve(ctx, CANDY.cream, 2.4, () => ctx.arc(x, y, 14, 0, TAU)); for (const d of [-6, 0, 6]) { line(ctx, [[x + d, y - 12], [x + d, y + 12]], rgba(WHITE, 0.7), 1); line(ctx, [[x - 12, y + d], [x + 12, y + d]], rgba(WHITE, 0.7), 1); } } else { const x = q.x + (q.tx - q.x) * k, y = q.y + (q.ty - q.y) * k - Math.sin(k * Math.PI) * 24; quaver(ctx, x, y, q.kind === 'ting' ? 1.5 : 1.15, c); if (q.kind === 'ting') sparkle(ctx, x + 8, y - 8, 7, 0.5, WHITE); } }
  for (const q of L.rings) { const k = q.r / q.far, c = hueOf(q.hue); curve(ctx, rgba(c, 0.8 * (1 - k * k)), q.big ? 13 : q.crash ? 9 : 5, () => ctx.arc(q.x, q.y, q.r, 0, TAU)); if (q.r > 14) curve(ctx, rgba(WHITE, 0.7 * (1 - k)), 2.4, () => ctx.arc(q.x, q.y, q.r - 8, 0, TAU)); }
  if (L.washed.size) { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.beginPath(); for (const k of L.washed.keys()) { const [c, r] = k.split(',').map(Number); tile(ctx, s, c, r, 0.7); } ctx.fillStyle = rgba(WHITE, 0.95); ctx.fill(); ctx.restore(); }
  for (const tw of s.towers) { if (hushed(s, tw)) label(ctx, '...', tw.x, tw.y - 32, 20, EARTH.stone); else if (tw.goldAt != null && s.time - tw.goldAt < 0.3) { const k = (s.time - tw.goldAt) / 0.3; curve(ctx, rgba(CANDY.gold, 1 - k), 5 * (1 - k) + 1, () => ctx.arc(tw.x, tw.y, 22 + k * 16, 0, TAU)); for (let i = 0; i < 3; i++) sparkle(ctx, tw.x + Math.cos(i * 2.1 + k) * 27, tw.y + Math.sin(i * 2.1 + k) * 24, 7 * (1 - k), 0.5, CANDY.lemon); } }
  // Four lamps along the top: the beat.
  const n = L.beat % 4, x = s.W / 2; box(ctx, x - 47, 3, 94, 20, 10, INK, 0); for (let i = 0; i < 4; i++) ball(ctx, x - 33 + i * 22, 13, i === n ? 6 + (1 - ph) * 2.4 : 5, i === n ? (L.groove > 0 ? CANDY.bubblegum : CANDY.lemon) : mix(CANDY.blackberry, EARTH.stone, 0.3), 1);
  if (L.groove > 0) label(ctx, 'GROOVE!', x, 42 + Math.sin(t * 9) * 2, 19, CANDY.bubblegum);
  if (s.level.sounds) { const got = layersOf(s); if (got.length) label(ctx, got.map((q) => `♪ ${q}`).join('  '), x, s.H - 9, 14, CANDY.lemon); }
  if (s.song.blocks.length) label(ctx, `♪ ${s.song.blocks.filter((q) => q.on).length} of ${s.song.blocks.length} blocks playing`, x, s.H - 9, 14, CANDY.cream);
  if (s.level.harmony) { const got = new Set(s.towers.map((q) => q.star).filter(Boolean)).size; label(ctx, `${got} of 6 acts on stage${got === 6 ? '! 🌟' : ''}`, x, s.H - 9, 14, got === 6 ? CANDY.lemon : CANDY.cream); }
  const boss = s.ants.find((a) => a.kind === 'echo9'); if (boss) { const w = 190, y = s.level.sounds ? 48 : 34; box(ctx, x - w / 2, y, w, 10, 5, INK, 0); box(ctx, x - w / 2 + 2, y + 2, Math.max(0, (w - 4) * boss.hp / boss.max), 6, 3, CANDY.grape, 0); label(ctx, 'The Silent Maestro', x, y - 3, 13, CANDY.grape); }
}
/** On top of somebody: giggles, stars, a pluck in the air. */
export function songOn(ctx, s, a, p, t) {
  const y = p.y - 24; if (a.giggle > 0) label(ctx, 'hee hee', p.x, y - 4 - Math.sin(t * 9 + a.id) * 3, 11, CANDY.grape); if (a.stun > 0) for (let i = 0; i < 3; i++) sparkle(ctx, p.x + Math.cos(t * 7 + i * 2.1) * 15, y + Math.sin(t * 7 + i * 2.1) * 5, 5, 0.5, CANDY.lemon);
}
export const songOpts = (s, a) => ({ sad: Math.max(0, a.hp / a.max), phase: phase(s), jump: hopping(s) && !(a.stun > 0), swell: a.swell ?? 0, brave: a.brave, snip: a.snip > 0 });
/** Where to draw somebody who's just been plucked: flying back through the air. */
export const flung = (a) => (a.boing ? { x: a.boing.dx * a.boing.t / 0.4, y: a.boing.dy * a.boing.t / 0.4 - Math.sin(a.boing.t / 0.4 * Math.PI) * 30 } : { x: 0, y: 0 });

// ---- The towers -----------------------------------------------------------------------------------------------------------------------
const CREWS = ['king', 'pirates', 'bot', 'bees', 'badger', 'foxes', 'tardis', 'dinos'];
export function songTower(ctx, kind, t, o = {}) {
  const tw = o.tw ?? {}, lv = o.level ?? 1, id = tw.id ?? 0, since = tw.rang != null && o.now != null ? o.now - tw.rang : 9, trim = [CANDY.cherry, CANDY.sky, CANDY.gold][lv - 1], ph = o.phase ?? (t * 1.25) % 1;
  if (kind === 'crew') { const go = since < 0.3, who = [CREWS[id % 8], CREWS[(id + 3) % 8]]; box(ctx, -21, 6, 42, 11, 5, trim, 1.7); face(ctx, who[0], -9, -4 - Math.sin(ph * Math.PI) * 3, 0.95, t, id); face(ctx, who[1], 10, -1 - Math.sin((ph + 0.5) % 1 * Math.PI) * 3, 0.9, t, id + 1); if (!go) { ctx.save(); ctx.translate(18, 2); ctx.rotate(0.35 + Math.sin(t * 3) * 0.1); line(ctx, [[0, 6], [0, -18]], WOOD, 2.8); curve(ctx, CANDY.cream, 2.4, () => ctx.arc(0, -25, 7.5, 0, TAU)); line(ctx, [[-5, -25], [5, -25]], rgba(WHITE, 0.8), 1); line(ctx, [[0, -30], [0, -20]], rgba(WHITE, 0.8), 1); ctx.restore(); } }
  else if (kind === 'drum') { const k = 1 - ph; oval(ctx, 0, 14, 20, 7, trim, 1.8); box(ctx, -20, 3, 40, 12, 3, trim, 0); for (let i = -2; i <= 2; i++) line(ctx, [[i * 8, 4], [i * 8 + 4, 14]], CANDY.cream, 1.5); oval(ctx, 0, 3, 20, 7 + k, CANDY.cream, 1.7); poly(ctx, [[-10, 2], [-5, -27], [5, -27], [10, 2]], WOOD, 1.8); poly(ctx, [[-7, 0], [-3.6, -23], [3.6, -23], [7, 0]], CANDY.vanilla, 0.8); const a = Math.cos(((o.beat ?? Math.floor(t * 1.25)) + ph) * Math.PI) * 0.55; ctx.save(); ctx.translate(0, -1); ctx.rotate(a); line(ctx, [[0, 0], [0, -30]], INK, 2); ball(ctx, 0, -19, 4.4, CANDY.gold, 1.2); ctx.restore(); }
  else if (kind === 'lens') { box(ctx, -18, 10, 36, 9, 4, trim, 1.6); if (since < 0.4) glow(ctx, 0, -6, 42, WHITE, 0.8 * (1 - since / 0.4)); beetle(ctx, 0, -5, 1.05, t, null, {}); }
  else if (kind === 'band') {
    const who = tw.star ?? 'ants', c = hueOf(STARS[who].hue), go = since < 0.45, b = Math.sin(ph * Math.PI) * 3; oval(ctx, 0, 14, 25, 9, mix(c, WHITE, 0.15), 1.9); oval(ctx, 0, 11, 25, 8, CANDY.cream, 1.6); for (const d of [-21, 21]) line(ctx, [[d, 10], [d, -18]], CANDY.cream, 3.4);
    face(ctx, who, -9, -1 - b, 0.92, t, id); face(ctx, who, 9, 0 - (3 - b), 0.92, t, id + 1); plays(ctx, who, -6, 10 - b * 0.6, 0.85, t, go); if (lv > 1) plays(ctx, who, 11, 11, 0.7, t, go);
    poly(ctx, [[-27, -16], [0, -33], [27, -16]], c, 1.8); for (const d of [-1, 1]) poly(ctx, [[d * 9, -16], [0, -33], [d * 18, -16]], CANDY.cream, 0); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-22.5 + i * 9, -16, 4.5, 0, Math.PI); ctx.fillStyle = i % 2 ? CANDY.cream : c; ctx.fill(); } ball(ctx, 0, -34, 3.6, trim, 1.1);
  } else if (kind === 'clapper') { const r = since < 0.9 ? Math.sin(t * 24) * 0.35 * (1 - since / 0.9) : 0; for (const d of [-18, 18]) line(ctx, [[d, 16], [d * 0.72, -24]], WOOD, 5); box(ctx, -19, -29, 38, 8, 4, trim, 1.7); ctx.save(); ctx.translate(0, -22); ctx.rotate(r); ball(ctx, r * 20, 33, 5, shade(BRASS, 0.3), 1.2); ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-8, 18, -15, 29); ctx.lineTo(15, 29); ctx.quadraticCurveTo(8, 18, 6, 0); ctx.closePath(); ctx.fillStyle = litFill(ctx, -5, 10, 28, CANDY.gold); ctx.fill(); outline(ctx, CANDY.gold, 1.9); eyes(ctx, 0, 16, 1); smile(ctx, 0, 20, 3); ctx.restore(); }
  else if (kind === 'fork') { const q = o.now != null && tw.twang != null && o.now - tw.twang < 0.8 ? Math.sin(t * 60) * 2.6 : 0; box(ctx, -14, 8, 28, 11, 5, trim, 1.7); for (const [c, w] of [[shade(CANDY.gold, 0.42), 7], [CANDY.gold, 4.4]]) { line(ctx, [[0, 9], [0, -8]], c, w); curve(ctx, c, w, () => { ctx.moveTo(-9 + q, -34); ctx.lineTo(-9, -15); ctx.quadraticCurveTo(0, -4, 9, -15); ctx.lineTo(9 - q, -34); }); } line(ctx, [[-10 + q, -32], [-10, -18]], mix(CANDY.gold, WHITE, 0.6), 1.4); eyes(ctx, 0, 13, 0.85, 3); }
  else return false; return true;
}
