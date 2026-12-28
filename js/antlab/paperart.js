// Sugar Ants, The Unfinished Margins: drawing the sketchbook, its doodles, the paint towers and the
// Eraser Badger (PRD §8.0: palette colours only, light from the top-left, darker outlines, soft shadows).
import { TILE, antAt, pointAt } from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball as litBall, oval as litOval, outline, shade, mix, hash, shadow, sparkle, rrect, poly, litFill } from '../art/kit.js';
import { HUE, mark } from './dropart.js';
import { TANK, folded, hollow, mirror } from './paper.js';

const TAU = Math.PI * 2, WHITE = '#ffffff', INK = CANDY.licorice, PAPER = mix(CANDY.cream, WHITE, 0.72), PENCIL = mix(INK, CANDY.blueberry, 0.35), RUBBER = CANDY.bubblegum, CARD = mix(CANDY.cream, WHITE, 0.35), BRASS = mix(CANDY.gold, CANDY.toffee, 0.25);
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
/** A splodge of wet paint. */
const splodge = (ctx, x, y, r, color, seed = 1, a = 0.85) => { ctx.beginPath(); for (let i = 0; i <= 48; i++) { const w = i / 48 * TAU, q = r * (0.86 + 0.09 * Math.sin(w * 5 + seed) + 0.07 * Math.sin(w * 3 + seed * 2)); ctx.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q * 0.86); } ctx.closePath(); ctx.fillStyle = rgba(color, a); ctx.fill(); ctx.strokeStyle = rgba(shade(color, 0.2), a); ctx.lineWidth = 1.6; ctx.stroke(); };
/** A wobbly pencil ring (it's drawn again a few times a second, like a flick-book). */
const sketchy = (ctx, x, y, rx, ry, t, seed = 0, w = 1.7, color = PENCIL) => { const f = Math.floor(t * 5); for (const q of [0, 1]) curve(ctx, rgba(color, q ? 0.45 : 0.95), w * (q ? 0.7 : 1), () => { for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, j = (hash(i % 14, seed, f + q * 3) - 0.5) * 1.6; ctx.lineTo(x + Math.cos(a) * (rx + j), y + Math.sin(a) * (ry + j)); } }); };

// ---- The page -------------------------------------------------------------------------------------------------
const LOOKS = { margin: [CANDY.bubblegum, CANDY.mint], squares: [CANDY.tangerine, CANDY.lemon], fold: [CANDY.sky, CANDY.mint], chalk: [CANDY.grape, CANDY.bubblegum], wash: [CANDY.blueberry, CANDY.sky], ink: [CANDY.cherry, CANDY.sky], retro: [CANDY.lime, CANDY.pistachio], rubber: [CANDY.strawberry, CANDY.peanut], crease: [CANDY.mint, CANDY.sky], last: [CANDY.grape, CANDY.sky], spread: [CANDY.gold, CANDY.bubblegum], back: [CANDY.mint, CANDY.blueberry] };
const tint = (s) => LOOKS[s.side ? 'back' : s.level.look] ?? LOOKS.margin;
/** Round the page: the desk it's lying on. */
export const pageRound = (look) => (look === 'retro' ? [EARTH.grassLight, EARTH.grassLight] : [mix(CANDY.caramel, CANDY.peanut, 0.4), shade(CANDY.caramel, 0.32)]);
const lanes = (ctx, s) => { ctx.beginPath(); for (const rt of s.path.routes) if (!rt.air) rt.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
export function drawPageBoard(ctx, s, t) {
  const T = TILE, L = s.level, [a, b] = tint(s);
  if (L.look === 'retro') return retroBoard(ctx, s);
  for (let i = 3; i > 0; i--) { ctx.fillStyle = shade(PAPER, 0.06 * i); ctx.fillRect(i * 3, i * 3, s.W, s.H); } // (the pages under this one)
  const g = ctx.createLinearGradient(0, 0, s.W, s.H); g.addColorStop(0, WHITE); g.addColorStop(1, mix(PAPER, a, 0.1)); ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  // Crayoned-in, except where it's still bare.
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if (s.bare?.has(`${c},${r}`)) continue;
    ctx.fillStyle = rgba((c + r) % 2 ? a : b, L.margin != null ? 0.38 : 0.2); ctx.fillRect(c * T, r * T, T, T);
    if (hash(c, r, 7) > 0.5) for (let i = 0; i < 4; i++) line(ctx, [[c * T + 6 + i * 11, r * T + 46], [c * T + 16 + i * 11, r * T + 10]], rgba(b, 0.16), 5);
  }
  ctx.strokeStyle = rgba(CANDY.sky, 0.55); ctx.lineWidth = 1; ctx.beginPath(); for (let x = 0; x <= s.W; x += T / 2) { ctx.moveTo(x, 0); ctx.lineTo(x, s.H); } for (let y = 0; y <= s.H; y += T / 2) { ctx.moveTo(0, y); ctx.lineTo(s.W, y); } ctx.stroke();
  for (let i = 0; i < 9; i++) doodle(ctx, (hash(i, 1) * (s.cols - 1) + 0.5) * T, (hash(i, 2) * (s.rows - 1) + 0.5) * T, i, s);
  // The road: a thick felt-tip line, or only its pencil outline on bare paper.
  ctx.lineJoin = ctx.lineCap = 'round'; lanes(ctx, s); ctx.strokeStyle = rgba(INK, 0.18); ctx.lineWidth = T * 0.86; ctx.save(); ctx.translate(2, 4); ctx.stroke(); ctx.restore();
  lanes(ctx, s); ctx.strokeStyle = shade(mix(a, CANDY.caramel, 0.45), 0.25); ctx.lineWidth = T * 0.8; ctx.stroke(); lanes(ctx, s); ctx.strokeStyle = mix(mix(a, CANDY.peanut, 0.6), WHITE, 0.45); ctx.lineWidth = T * 0.71; ctx.stroke();
  if (s.bare) { ctx.save(); ctx.beginPath(); for (const k of s.bare) { const [c, r] = k.split(',').map(Number); ctx.rect(c * T, r * T, T + 0.5, T + 0.5); } ctx.clip(); lanes(ctx, s); ctx.strokeStyle = PENCIL; ctx.lineWidth = T * 0.8; ctx.stroke(); lanes(ctx, s); ctx.strokeStyle = PAPER; ctx.lineWidth = T * 0.75; ctx.stroke(); ctx.restore(); }
  const seen = new Set(); s.path.routes.forEach((rt, ri) => { if (!rt.air) for (let d = 34; d < rt.length - 24; d += 58) { const q = pointAt(s, d, ri), k = `${Math.round(q.x / 9)},${Math.round(q.y / 9)}`; if (seen.has(k)) continue; seen.add(k); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.dy, q.dx)); line(ctx, [[-4, -6], [4, 0], [-4, 6]], rgba(PENCIL, 0.4), 2); ctx.restore(); } });
  if (s.bare) { const at = s.tall ? [[0, L.margin * T], [s.W, L.margin * T]] : [[(s.flipX ? s.cols - L.margin : L.margin) * T, 0], [(s.flipX ? s.cols - L.margin : L.margin) * T, s.H]]; const my = s.tall && s.flipX ? s.H - at[0][1] : at[0][1], q = s.tall ? [[0, my], [s.W, my]] : at; line(ctx, q, CANDY.cherry, 4); line(ctx, q.map(([x, y]) => (s.tall ? [x, y + 6] : [x + 6, y])), rgba(CANDY.cherry, 0.5), 1.6); }
  if (s.burrow != null) { const p = s.path.routes[s.burrow].points; ctx.setLineDash([3, 13]); line(ctx, p.map((q) => [q.x, q.y]), rgba(RUBBER, 0.75), 9); ctx.setLineDash([]); label(ctx, 'BADGER THIS WAY', Math.max(82, Math.min(s.W - 82, p[0].x + 40)), Math.max(58, p[0].y - 16), 12, RUBBER); }
  for (const q of s.creases ?? []) { ctx.setLineDash([7, 6]); ctx.strokeStyle = CANDY.blueberry; ctx.lineWidth = 3; ctx.beginPath(); if (s.tall) { ctx.moveTo(q.x, q.y - T / 2); ctx.lineTo(q.x, q.y + T / 2); } else { ctx.moveTo(q.x - T / 2, q.y); ctx.lineTo(q.x + T / 2, q.y); } ctx.stroke(); ctx.setLineDash([]); }
  if (s.fold) { const ready = s.phase === 'wave' && !folded(s) && !s.fold.rest, m = s.tall ? [[s.W / 2, 0], [s.W / 2, s.H]] : [[0, s.H / 2], [s.W, s.H / 2]]; line(ctx, m, rgba(INK, 0.12), 12); ctx.setLineDash([12, 9]); ctx.lineDashOffset = ready ? -t * 20 : 0; line(ctx, m, ready ? CANDY.cherry : rgba(PENCIL, 0.6), ready ? 4 : 3); ctx.setLineDash([]); ctx.lineDashOffset = 0; }
  for (const h of s.ghosts ?? []) { if (s.path.keys.has(`${h.c},${h.r}`)) continue; const x = h.x, y = h.y; ctx.save(); ctx.globalAlpha = 0.38; box(ctx, x - 20, y - 20, 40, 40, 9, mix(EARTH.stone, WHITE, 0.3), 1.6); sketchy(ctx, x, y - 3, 11, 11, 0, h.c, 2, INK); line(ctx, [[x, y + 8], [x, y + 17]], INK, 2.5); ctx.restore(); }
  for (const [c, r] of s.rockList) bit(ctx, (c + 0.5) * T, (r + 0.5) * T, hash(c, r), c + r);
  // The spiral binding.
  for (let i = 0; i < (s.tall ? s.cols : s.rows) * 2; i++) { const q = (i + 0.5) * T / 2, [x, y] = s.tall ? [q, 0] : [0, q]; dot(ctx, x + (s.tall ? 0 : 9), y + (s.tall ? 9 : 0), 4, rgba(INK, 0.55)); curve(ctx, shade(EARTH.stone, 0.35), 4.6, () => ctx.ellipse(x, y, s.tall ? 4 : 11, s.tall ? 11 : 4, 0, 0, TAU)); curve(ctx, mix(EARTH.stone, WHITE, 0.4), 2.6, () => ctx.ellipse(x, y, s.tall ? 4 : 11, s.tall ? 11 : 4, 0, 0, TAU)); }
}
/** Little drawings in the margins. */
function doodle(ctx, x, y, i, s) {
  const k = `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`; if (s.path.keys.has(k)) return; ctx.save(); ctx.globalAlpha = 0.3;
  if (i % 4 === 0) { sketchy(ctx, x, y - 9, 7, 7, 0, i); line(ctx, [[x, y - 2], [x, y + 12]], PENCIL, 1.8); line(ctx, [[x - 9, y + 3], [x + 9, y + 3]], PENCIL, 1.8); line(ctx, [[x - 7, y + 22], [x, y + 12], [x + 7, y + 22]], PENCIL, 1.8); } else if (i % 4 === 1) { for (let q = 0; q < 5; q++) sketchy(ctx, x + Math.cos(q * TAU / 5) * 9, y + Math.sin(q * TAU / 5) * 9, 5, 5, 0, i + q, 1.3); sketchy(ctx, x, y, 4, 4, 0, i); } else if (i % 4 === 2) { line(ctx, [[x - 13, y + 12], [x - 13, y - 4], [x, y - 16], [x + 13, y - 4], [x + 13, y + 12], [x - 13, y + 12]], PENCIL, 1.8); line(ctx, [[x - 4, y + 12], [x - 4, y + 2], [x + 4, y + 2], [x + 4, y + 12]], PENCIL, 1.6); } else curve(ctx, PENCIL, 1.8, () => { for (let q = 0; q < 26; q++) ctx.lineTo(x + Math.cos(q * 0.6) * q * 0.7, y + Math.sin(q * 0.6) * q * 0.7); });
  ctx.restore();
}
/** Things left lying on the page: a crumpled ball, a rubber, a paperclip. */
function bit(ctx, x, y, q, n) {
  shadow(ctx, x, y + 14, 20, 7, 0.24);
  if (q < 0.34) { poly(ctx, [[x - 17, y + 4], [x - 13, y - 11], [x, y - 17], [x + 14, y - 10], [x + 17, y + 5], [x + 7, y + 15], [x - 9, y + 14]], PAPER, 1.8); for (const [a, b, c, d] of [[-13, -11, 2, -2], [2, -2, 14, -10], [2, -2, -9, 14], [2, -2, 17, 5]]) line(ctx, [[x + a, y + b], [x + c, y + d]], rgba(PENCIL, 0.4), 1.3); } else if (q < 0.67) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.3); box(ctx, -19, -10, 38, 22, 5, CANDY.sky, 1.7); box(ctx, 2, -10, 17, 22, 5, CANDY.cherry, 1.3); ctx.restore(); } else { const c = [CANDY.cherry, CANDY.blueberry, CANDY.mint][n % 3]; for (const [w, k] of [[5, shade(c, 0.4)], [3, c]]) line(ctx, [[x - 8, y + 9], [x - 8, y - 11], [x + 8, y - 11], [x + 8, y + 13], [x - 3, y + 13], [x - 3, y - 4], [x + 3, y - 4], [x + 3, y + 7]], k, w); }
}
/** The oldest page: flat colours, square corners, and no shadows at all. */
function retroBoard(ctx, s) {
  const T = TILE; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const on = s.path.keys.has(`${c},${r}`); ctx.fillStyle = on ? ((c + r) % 2 ? CANDY.peanut : mix(CANDY.peanut, CANDY.cream, 0.35)) : (c + r) % 2 ? EARTH.grassLight : mix(EARTH.grassLight, EARTH.grassDark, 0.3); ctx.fillRect(c * T, r * T, T, T); if (on) { ctx.fillStyle = rgba(CANDY.caramel, 0.5); ctx.fillRect(c * T + 7, r * T + 7, 7, 7); ctx.fillRect(c * T + 35, r * T + 28, 7, 7); } else if (hash(c, r, 3) > 0.75) { const x = c * T + 28, y = r * T + 28; ctx.fillStyle = [CANDY.bubblegum, WHITE, CANDY.lemon][(c + r) % 3]; for (const [dx, dy] of [[-7, 0], [7, 0], [0, -7], [0, 7]]) ctx.fillRect(x + dx - 3.5, y + dy - 3.5, 7, 7); ctx.fillStyle = CANDY.tangerine; ctx.fillRect(x - 3.5, y - 3.5, 7, 7); } }
  for (const [c, r] of s.rockList) { ctx.fillStyle = EARTH.stone; ctx.fillRect(c * T + 10, r * T + 17, 35, 28); ctx.fillStyle = mix(EARTH.stone, WHITE, 0.4); ctx.fillRect(c * T + 17, r * T + 10, 21, 14); }
}
/** Where they come from: a hole poked in the paper by a pencil. */
export function drawHole(ctx, x, y, t) {
  shadow(ctx, x, y + 14, 30, 9, 0.2); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; poly(ctx, [[x + Math.cos(a - 0.3) * 17, y + Math.sin(a - 0.3) * 13], [x + Math.cos(a) * 29, y + Math.sin(a) * 22], [x + Math.cos(a + 0.3) * 17, y + Math.sin(a + 0.3) * 13]], WHITE, 1.3); } oval(ctx, x, y, 18, 14, shade(CANDY.blueberry, 0.5), 1.6);
  ctx.save(); ctx.translate(x + 11, y - 12); ctx.rotate(0.55 + Math.sin(t * 2) * 0.05); poly(ctx, [[-5, 14], [0, 25], [5, 14]], CANDY.peanut, 1.2); poly(ctx, [[-1.8, 21], [0, 25], [1.8, 21]], INK, 0); box(ctx, -5, -22, 10, 36, 1.5, CANDY.lemon, 1.5); box(ctx, -5, -28, 10, 7, 2, RUBBER, 1.2); ctx.restore();
}

// ---- Who's on it --------------------------------------------------------------------------------------------------
/** The Eraser Badger: a pink rubber with stripes, big paws and a worried look. */
export function badger(ctx, x, y, r, t, { scrub = false, pal = false, face = 1 } = {}) {
  ctx.save(); ctx.translate(x + (scrub ? Math.sin(t * 30) * 4 : 0), y); ctx.scale(r / 24 * face, r / 24); shadow(ctx, 0, 22, 28, 8, 0.3);
  for (const d of [-1, 1]) { const q = Math.sin(t * 9) * d * 4; oval(ctx, d * 11, 19 + q * 0.3, 8, 5, shade(RUBBER, 0.35), 1.2); oval(ctx, d * 23, 6 + (scrub ? Math.sin(t * 30) * 6 : q), 7, 8, RUBBER, 1.5); for (const c of [-3, 0, 3]) line(ctx, [[d * 23 + c, 11], [d * 23 + c * 1.2, 15]], CANDY.cream, 1.8); }
  box(ctx, -21, -20, 42, 40, 13, RUBBER, 2.2); box(ctx, -21, 4, 42, 12, 3, CANDY.blueberry, 1.5); line(ctx, [[-19, 10], [19, 10]], WHITE, 2); // (the cardboard sleeve)
  for (const d of [-1, 1]) { ball(ctx, d * 16, -20, 6, shade(RUBBER, 0.3), 1.2); rrect(ctx, d * 9 - 4.5, -19, 9, 20, 4); ctx.fillStyle = INK; ctx.fill(); } box(ctx, -4, -20, 8, 21, 3, WHITE, 0);
  eyes(ctx, 0, -8, 1.35, false, 6.7); for (const d of [-1, 1]) line(ctx, [[d * 13, -14 + (pal ? -3 : -2)], [d * 5, -14 + (pal ? -4 : 2)]], INK, 2.2); oval(ctx, 0, -1, 4, 3, INK, 0); pal ? smile(ctx, 0, 0, 4.5) : line(ctx, [[-5, 4], [0, 2], [5, 4]], INK, 1.5);
  if (scrub) for (let i = 0; i < 5; i++) { const q = (t * 2 + i / 5) % 1; oval(ctx, (i - 2) * 11 * (1 + q), 20 - q * 22, 3, 1.8, shade(RUBBER, 0.1), 0.6, i); }
  ctx.restore();
}
const scribble = (ctx, x, y, r, t, had) => { const cs = [CANDY.grape, CANDY.tangerine, CANDY.mint].map((c, i) => (had.length > i ? HUE[had[i]] : mix(c, INK, 0.25))); shadow(ctx, x, y + r, r, 5, 0.25); for (let k = 0; k < 3; k++) curve(ctx, cs[k] ?? INK, 2.6, () => { for (let i = 0; i < 44; i++) { const a = i * 0.72 + t * (k % 2 ? 2 : -2) + k * 2, q = r * (0.45 + 0.6 * Math.abs(Math.sin(i * 0.37 + k * 1.3))); ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a * 1.13) * q * 0.9); } }); eyes(ctx, x, y - 3, 2, false, 3); oval(ctx, x, y + 6, 5, 3.4, CANDY.strawberry, 1.4); dot(ctx, x, y + 7.4, 2, CANDY.bubblegum); };
export function drawDoodle(ctx, x, y, ang, r, kind, t, o = {}) {
  const face = Math.cos(ang) < -0.1 ? -1 : 1, bob = Math.sin(t * 8) * 1.2, col = o.painted ? HUE[o.painted] : null;
  if (kind === 'badger') { badger(ctx, x, y - 4, r, t, { face }); return; }
  if (kind === 'scrib') { scribble(ctx, x, y - 2, r, t, o.had ?? ''); for (const [i, h] of ['r', 'y', 'b'].entries()) { ctx.globalAlpha = (o.had ?? '').includes(h) ? 0.25 : 1; mark(ctx, h, x - 14 + i * 14, y - r - 13, 5.5); ctx.globalAlpha = 1; } return; }
  if (kind === 'shape') { const q = (o.id ?? 0) % 3, c = [CANDY.cherry, CANDY.lemon, CANDY.blueberry][q]; shadow(ctx, x, y + r, r, 4, 0.25); ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(t * 6) * 0.2); if (q === 0) box(ctx, -r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 2, c, 1.6); else if (q === 1) poly(ctx, [[0, -r * 1.1], [r, r * 0.8], [-r, r * 0.8]], c, 1.6); else ball(ctx, 0, 0, r * 0.95, c, 1.6); eyes(ctx, 0, 1, 0.9); ctx.restore(); return; }
  if (kind === 'crane') { crane(ctx, x, y, t, o, face); return; }
  if (kind === 'hedge') { shadow(ctx, x, y + 11, 18, 5, 0.25); for (let i = 0; i < 6; i++) { const q = (t * 0.7 + i / 6) % 1; dot(ctx, x - face * (12 + q * 26), y + 4 - q * 10 + hash(i, 3) * 8, 3 + q * 6, rgba([CANDY.bubblegum, CANDY.sky, CANDY.lemon][i % 3], 0.45 * (1 - q))); } ctx.save(); ctx.translate(x, y + bob * 0.5); ctx.scale(face, 1); for (let i = 0; i < 9; i++) { const a = Math.PI + i * 0.33 + 0.1, c = mix([CANDY.bubblegum, CANDY.sky, CANDY.lemon, CANDY.mint][i % 4], WHITE, 0.4); ctx.save(); ctx.rotate(a); box(ctx, 7, -3, 13, 6, 2, c, 1.1); ctx.restore(); } oval(ctx, 0, 2, 14, 11, mix(CANDY.cream, WHITE, 0.6), 1.5); poly(ctx, [[9, -2], [21, 4], [10, 8]], mix(CANDY.cream, WHITE, 0.6), 1.3); dot(ctx, 21, 4, 2.2, INK); eyes(ctx, 9, 0, 0.8); for (const d of [-7, 5]) oval(ctx, d, 12 + Math.sin(t * 9 + d), 3.4, 2.2, shade(CANDY.cream, 0.2), 0.8); ctx.restore(); return; }
  if (kind === 'inksnail') { shadow(ctx, x, y + 10, 20, 5, 0.25); ctx.save(); ctx.translate(x, y); ctx.scale(face, 1); const h = ['r', 'y', 'b'][(o.id ?? 0) % 3], c = HUE[h]; ctx.beginPath(); ctx.moveTo(-20, 10); ctx.quadraticCurveTo(0, 2, 13, 5); ctx.quadraticCurveTo(15, -9, 21, -7); ctx.quadraticCurveTo(27, -2, 22, 10); ctx.closePath(); ctx.fillStyle = litFill(ctx, 0, 0, 24, mix(c, WHITE, 0.55)); ctx.fill(); outline(ctx, c, 1.5); for (const d of [17, 23]) { line(ctx, [[d, -6], [d + 2, -14]], shade(c, 0.2), 1.6); ball(ctx, d + 2, -15, 2.6, WHITE, 0.8); dot(ctx, d + 2.7, -15, 1.2, INK); } smile(ctx, 20, 0, 2.6); ball(ctx, -3, -5, 13, c, 1.8); curve(ctx, rgba(WHITE, 0.75), 2.4, () => { for (let i = 0; i < 20; i++) { const a = i * 0.55; ctx.lineTo(-3 + Math.cos(a) * i * 0.52, -5 + Math.sin(a) * i * 0.52); } }); for (const [i, d] of [-12, 0].entries()) { const q = (t * 0.8 + i * 0.5) % 1; oval(ctx, d, 10 + q * 7, 2.4, 3.4, c, 0); } ctx.restore(); return; }
  // Sketch Ants and Crayon Bees: a wobbly outline, till there's some colour in them.
  const bee = kind.startsWith('cray'), lock = bee ? HUE[{ crayr: 'r', crayy: 'y', crayb: 'b' }[kind]] : null, body = col ?? null; shadow(ctx, x, y + r * 0.95, r, 4, body ? 0.28 : 0.12); ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const parts = bee ? [[-6, 1, 9, 8], [8, -2, 6.5, 6.5]] : [[-9, 1, 7, 6], [0, 0, 4.6, 4.6], [9, -2, 6.6, 6.2]], ink = body ? shade(body, 0.4) : PENCIL, legs = bee ? 0 : 2 + (o.legs ?? 0);
  for (let i = 0; i < legs; i++) { const X = -8 + i * 15 / Math.max(1, legs - 1), q = Math.sin(t * 11 + i * 2) * 3; line(ctx, [[X, 4], [X + q, 11]], ink, 1.7); }
  if (bee) for (const d of [-5, 1]) { ctx.save(); ctx.translate(d, -8); ctx.rotate(d * 0.1 + Math.sin(t * 28) * 0.25); body ? oval(ctx, 0, -5, 4, 7, WHITE, 1) : sketchy(ctx, 0, -5, 4, 7, t, d, 1.2); ctx.restore(); }
  for (const [i, [X, Y, rx, ry]] of parts.entries()) body ? oval(ctx, X, Y, rx, ry, body, 1.5) : (ctx.beginPath(), ctx.ellipse(X, Y, rx, ry, 0, 0, TAU), ctx.fillStyle = rgba(WHITE, 0.72), ctx.fill(), sketchy(ctx, X, Y, rx, ry, t, i + (o.id ?? 0), 1.8, lock ? shade(lock, 0.15) : PENCIL));
  if (bee) { for (const d of [-9, -4]) line(ctx, [[d, -5], [d - 0.6, 7]], body ? INK : shade(lock, 0.15), 2); if (!body) { ctx.save(); ctx.scale(face, 1); mark(ctx, kind.slice(-1), face * -6, 1, 5); ctx.restore(); } }
  for (const d of [8, 12]) line(ctx, [[d, -8], [d + 3, -14 + Math.sin(t * 6 + d) * 1.4]], ink, 1.4); eyes(ctx, 10, -3, 0.85, false, 2.6); body ? smile(ctx, 10.5, 0, 2.4) : line(ctx, [[8.6, 1.5], [12.4, 1.5]], INK, 1.1);
  if (o.sketching) { ctx.save(); ctx.translate(-4 + Math.sin(t * 16) * 5, 8); ctx.rotate(0.6); poly(ctx, [[-2, 0], [0, 5], [2, 0]], CANDY.peanut, 0.6); box(ctx, -2, -15, 4, 15, 0.6, CANDY.lemon, 0.8); ctx.restore(); }
  ctx.restore();
  if (o.shrug > 0) label(ctx, 'Nuh-uh!', x, y - r - 12, 13, lock ?? CANDY.lemon);
}
/** Flat on the page, a folded square with feet. Up in the air, a proper paper crane. */
function crane(ctx, x, y, t, o, face) {
  const k = o.folding > 0 ? 1 - o.folding / 0.8 : o.up ? 1 : 0, lift = k * 26, c = [CANDY.bubblegum, CANDY.sky, CANDY.mint][(o.id ?? 0) % 3]; shadow(ctx, x, y + 9, 16 + k * 3, 5, 0.26 - k * 0.1); ctx.save(); ctx.translate(x, y - lift); ctx.scale(face, 1);
  if (k < 0.3) { for (const d of [-7, 7]) line(ctx, [[d, 8], [d + Math.sin(t * 9 + d) * 3, 13]], INK, 1.7); poly(ctx, [[-15, 7], [-9, -9], [15, -9], [10, 7]], mix(c, WHITE, 0.35), 1.6); line(ctx, [[-15, 7], [15, -9]], rgba(shade(c, 0.4), 0.7), 1.3); line(ctx, [[-9, -9], [10, 7]], rgba(shade(c, 0.4), 0.7), 1.3); for (const d of [-4, 2]) line(ctx, [[d, -9], [d - 3, 7]], rgba(INK, 0.5), 2); eyes(ctx, 6, -3, 0.85); } else { const f = Math.sin(t * 9) * 12 * k; poly(ctx, [[-4, 2], [-24, -4], [-9, 7]], shade(c, 0.12), 1.4); poly(ctx, [[-7, 2], [-3, -20 - f], [8, 3]], mix(c, WHITE, 0.2), 1.5); poly(ctx, [[-10, 3], [0, 11], [11, 3], [0, -3]], mix(c, WHITE, 0.45), 1.5); poly(ctx, [[7, 3], [20, -13], [14, 5]], c, 1.4); poly(ctx, [[20, -13], [29, -9], [19, -7]], CANDY.lemon, 1.2); poly(ctx, [[-4, 3], [-11, -17 - f * 0.8], [6, 4]], c, 1.5); dot(ctx, 21, -10.4, 1.6, INK); for (const d of [-4, 2]) line(ctx, [[d, 0], [d + 2, 8]], rgba(INK, 0.55), 2); }
  ctx.restore();
}
export const paperOpts = (s, a) => ({ painted: a.painted, had: a.had, legs: a.legs, up: a.up, folding: a.folding, sketching: a.sketching > 0, shrug: a.shrug, id: a.id, hollow: hollow(a) });
export const PAPER_COLORS = { sketch: PENCIL, crane: CANDY.sky, hedge: mix(CANDY.bubblegum, WHITE, 0.4), inksnail: CANDY.blueberry, scrib: INK, shape: CANDY.lemon, crayr: CANDY.cherry, crayy: CANDY.lemon, crayb: CANDY.blueberry, badger: RUBBER };

// ---- Walls, spikes, puddles and blots -------------------------------------------------------------------------------------
function wall(ctx, w, t) {
  const k = 0.35 + 0.65 * w.left; ctx.save(); ctx.translate(w.x, w.y); shadow(ctx, 0, 20, 27, 7, 0.25); for (let i = 0; i < 7; i++) if (i / 7 < k) { const x = -21 + i * 7; line(ctx, [[x - 3, 17], [x + 3 + hash(i, w.c, w.r) * 4, -17]], i % 2 ? CANDY.tangerine : mix(CANDY.tangerine, CANDY.cherry, 0.45), 7.5); } line(ctx, [[-24, 17], [-24 + 48 * k, 17], [-24 + 48 * k, -17], [-24, -17], [-24, 17]], shade(CANDY.tangerine, 0.45), 2.4); ctx.restore();
}
export function pageThings(ctx, s, t) {
  const out = [], add = (y, draw) => out.push({ y, draw });
  for (const q of s.puddles6) add(-99, () => { const u = Math.min(1, q.t / 2); splodge(ctx, q.x, q.y, q.r, HUE[q.hue], q.x, 0.42 * u); splodge(ctx, q.x - 6, q.y - 5, q.r * 0.6, mix(HUE[q.hue], WHITE, 0.4), q.y, 0.4 * u); ctx.beginPath(); });
  for (const b of s.blots) add(-90, () => blot(ctx, b, t));
  for (const w of s.walls.values()) add(w.y + 14, () => wall(ctx, w, t));
  for (const q of s.spikes) add(q.y + 6, () => { const k = Math.min(1, (s.time - q.at) * 4) * Math.min(1, q.t); ctx.save(); ctx.translate(q.x, q.y); ctx.scale(k, k); shadow(ctx, 0, 10, 16, 5, 0.25); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; poly(ctx, [[Math.cos(a - 0.3) * 8, Math.sin(a - 0.3) * 7 + 1], [Math.cos(a) * 18, Math.sin(a) * 14 - 2], [Math.cos(a + 0.3) * 8, Math.sin(a + 0.3) * 7 + 1]], i % 2 ? CANDY.mint : CANDY.sky, 1.1); } box(ctx, -8, -9, 16, 15, 2, mix(CANDY.mint, WHITE, 0.5), 1.4); line(ctx, [[-8, -9], [8, 6]], rgba(INK, 0.35), 1); ctx.restore(); });
  if (s.pal) add(s.pal.y + 18, () => { badger(ctx, s.pal.x, s.pal.y - 2 - (s.pal.to && !s.pal.scrub ? Math.abs(Math.sin(t * 11)) * 6 : 0), 24, t, { pal: true, scrub: s.pal.scrub, face: s.pal.dir }); });
  return out;
}
/** A smudge: cold and grey and swirly. Nothing scary, only very untidy. */
function blot(ctx, b, t) {
  splodge(ctx, b.x, b.y, b.r + Math.sin(t * 2 + b.id) * 2, INK, b.id + Math.sin(t) * 0.3, 0.72); splodge(ctx, b.x, b.y, b.r * 0.72, mix(INK, CANDY.grape, 0.5), b.id * 2 - t * 0.4, 0.8);
  curve(ctx, rgba(CANDY.sky, 0.5), 2, () => { for (let i = 0; i < 26; i++) { const a = -i * 0.45 - t, q = b.r * 0.6 * i / 26; ctx.lineTo(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q * 0.85); } });
  for (let i = 0; i < 4; i++) { const a = -t * 0.6 + i * 1.7; dot(ctx, b.x + Math.cos(a) * b.r * 1.12, b.y + Math.sin(a) * b.r * 0.95, 3 + (i % 2) * 2, rgba(INK, 0.6)); }
}
export function drawPageOver(ctx, s, t) {
  for (const b of s.blobs) { ball(ctx, b.x, b.y, 7.5, HUE[b.hue], 1.4); dot(ctx, b.x - 2.4, b.y - 2.6, 2, rgba(WHITE, 0.9)); }
  for (const tw of s.towers) {
    if (tw.white > 0) label(ctx, 'All white!', tw.x, tw.y - 34, 12, WHITE); else if (tw.smudged) label(ctx, 'Z z z', tw.x, tw.y - 34 - Math.sin(t * 3) * 3, 14, CANDY.sky); else if (tw.unfinished) label(ctx, 'Paint me!', tw.x, tw.y - 34 - Math.abs(Math.sin(t * 3)) * 3, 12, CANDY.lemon); else if (tw.sliding) label(ctx, 'Whoa-oa!', tw.x + Math.sin(t * 8) * 2, tw.y - 34, 12, CANDY.sky);
    if (tw.sent && s.time - tw.sent.t < 0.5) { const k = (s.time - tw.sent.t) / 0.5; ctx.save(); ctx.translate(tw.x + (tw.sent.x - tw.x) * k, tw.y - 20 + (tw.sent.y - 26 - tw.y + 20) * k); poly(ctx, [[-9, 6], [12, 0], [-9, -6], [-4, 0]], CANDY.mint, 1.2); ctx.restore(); }
  }
  if (s.level.draw && s.phase !== 'won' && s.phase !== 'lost') { // the crayons you've got left
    const n = s.level.draw.tiles, x0 = s.W / 2 - n * 11, y = 14; box(ctx, x0 - 14, y - 12, n * 22 + 28, 26, 9, INK, 0); for (let i = 0; i < n; i++) { const full = Math.max(0, Math.min(1, s.pencil.left - i)), x = x0 + i * 22 + 11; ctx.globalAlpha = 0.25; box(ctx, x - 4, y - 8, 8, 17, 2, CANDY.tangerine, 0); ctx.globalAlpha = 1; if (full > 0.05) { box(ctx, x - 4, y + 9 - 17 * full, 8, 17 * full, 2, CANDY.tangerine, 0); if (full >= 1) poly(ctx, [[x - 4, y - 8], [x, y - 13], [x + 4, y - 8]], CANDY.tangerine, 0); } }
    if (s.phase === 'build' && s.pencil.left >= n) label(ctx, 'TAP the path to draw a wall', s.W / 2, y + 32, 16, CANDY.lemon);
  }
  if (s.blots.length && s.pal && !s.pal.to) for (const b of s.blots) label(ctx, 'TAP!', b.x, b.y + 5 - Math.abs(Math.sin(t * 4)) * 5, 17, CANDY.lemon);
  if (s.fold) foldOver(ctx, s, t);
  const turn = s.turnedAt == null ? 1 : (s.time - s.turnedAt) / 1.1; if (turn < 1 && turn >= 0) { const x = s.W * (1 - turn), w = Math.sin(turn * Math.PI) * s.W * 0.5; ctx.fillStyle = rgba(INK, 0.18 * (1 - turn)); ctx.fillRect(0, 0, x, s.H); const g = ctx.createLinearGradient(x - w, 0, x + 8, 0); g.addColorStop(0, WHITE); g.addColorStop(0.7, PAPER); g.addColorStop(1, shade(PAPER, 0.25)); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, Math.max(0, x - w), s.H); ctx.fillStyle = g; ctx.fillRect(Math.max(0, x - w), 0, Math.min(w, x) + 8, s.H); ctx.strokeStyle = rgba(CANDY.sky, 0.5); ctx.lineWidth = 1; ctx.beginPath(); for (let y = 28; y < s.H; y += 28) { ctx.moveTo(0, y); ctx.lineTo(x, y); } ctx.stroke(); }
}
/** Folded in half: everybody shows through on the other side as well. */
function foldOver(ctx, s, t) {
  if (folded(s)) {
    ctx.fillStyle = rgba(CANDY.sky, 0.14); s.tall ? ctx.fillRect(s.W / 2, 0, s.W / 2, s.H) : ctx.fillRect(0, s.H / 2, s.W, s.H / 2);
    ctx.save(); ctx.globalAlpha = 0.34; for (const a of s.ants) { const p = mirror(s, antAt(s, a)); sketchy(ctx, p.x, p.y, 11, 9, t, a.id, 2, CANDY.blueberry); } ctx.restore();
    label(ctx, s.fold.all ? 'FOLDED IN HALF! Towers reach both sides' : 'CLAP! Towers reach both sides', s.W / 2, s.H / 2 - 12, s.tall ? 15 : 19, CANDY.lemon);
  } else if (s.phase === 'wave' && !s.fold.rest) label(ctx, 'TAP to fold!', s.W / 2, s.H / 2 + 6 - Math.abs(Math.sin(t * 3)) * 3, 17, CANDY.lemon);
}

// ---- The towers ----------------------------------------------------------------------------------------------------------------
/** Under a tower that's lost its colour: draw it all in white. */
export const faded = (tw) => Boolean(tw && (tw.white > 0 || tw.unfinished || tw.smudged));
export function pageTower(ctx, kind, t, o = {}) {
  const tw = o.tw ?? {}, lv = o.level ?? 1, since = (at) => (at != null && o.now != null ? o.now - at : 9);
  if (!['paint', 'foldfan', 'wheel', 'inkwell'].includes(kind)) return false;
  shadow(ctx, 0, 19, 21, 7, 0.28);
  if (kind === 'paint') {
    const c = HUE[tw.hue ?? 'r'], a = o.aim ?? -0.6, kick = (o.recoil ?? 0) * 5, full = Math.min(1, (tw.tank ?? TANK) / (TANK + 2 * (lv - 1))); box(ctx, -17, 5, 34, 15, 6, CANDY.peanut, 1.7); for (const d of [-10, 10]) ball(ctx, d, 19, 4.6, shade(CANDY.caramel, 0.2), 1.1);
    ctx.save(); ctx.translate(0, -4); ctx.rotate(a); box(ctx, -8 - kick, -8, 30 + lv * 2, 16, 5, mix(EARTH.stone, WHITE, 0.45), 1.7); box(ctx, 18 - kick + lv * 2, -10, 7, 20, 3, c, 1.4); ctx.restore();
    box(ctx, -11, -27, 22, 24, 6, mix(CANDY.sky, WHITE, 0.72), 1.5); rrect(ctx, -9, -5 - 20 * full, 18, 20 * full, 4); ctx.fillStyle = c; ctx.fill(); mark(ctx, tw.hue ?? 'r', 0, -14, 6.5); box(ctx, -7, -32, 14, 6, 2.5, BRASS, 1.1);
  } else if (kind === 'foldfan') {
    const q = Math.sin(t * 4) * 0.12, busy = since(tw.sent?.t) < 0.4; box(ctx, -14, 8, 28, 11, 4, CANDY.cherry, 1.6); for (let i = 0; i < 7; i++) { const a = -Math.PI * 0.93 + i * Math.PI * 0.143 + q * (busy ? 4 : 1), b = a + 0.45, c = i % 2 ? WHITE : [CANDY.mint, CANDY.sky, CANDY.gold][lv - 1]; poly(ctx, [[0, 9], [Math.cos(a) * 32, 9 + Math.sin(a) * 34], [Math.cos(b) * 32, 9 + Math.sin(b) * 34]], c, 1.3); } ball(ctx, 0, 9, 5, CANDY.gold, 1.2); eyes(ctx, 0, -6, 1.2);
  } else if (kind === 'wheel') {
    const spin = since(tw.spun) < 0.6 ? t * 14 : t * 0.8; line(ctx, [[0, 18], [0, -6]], shade(CANDY.caramel, 0.3), 8); line(ctx, [[0, 18], [0, -6]], CANDY.caramel, 5.5); const cs = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.blueberry, CANDY.grape]; ctx.save(); ctx.translate(0, -9); dot(ctx, 0, 0, 22, INK); ctx.rotate(spin); cs.forEach((c, i) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 20, i * TAU / 6, (i + 1) * TAU / 6); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }); ctx.restore(); dot(ctx, -7, -17, 4, rgba(WHITE, 0.55)); ball(ctx, 0, -9, 6.5, CANDY.cream, 1.4); eyes(ctx, 0, -10, 0.7); poly(ctx, [[-5, -35], [5, -35], [0, -26]], CANDY.gold, 1.2); for (let i = 1; i < lv; i++) ball(ctx, -10 + i * 8, 20, 3, CANDY.gold, 0.8);
  } else {
    const pour = since(tw.poured) < 0.5; box(ctx, -18, -8, 36, 28, 9, mix(CANDY.blueberry, CANDY.sky, 0.35), 1.8); box(ctx, -11, -18, 22, 12, 4, mix(CANDY.sky, WHITE, 0.3), 1.5); oval(ctx, 0, -18, 11, 4, shade(CANDY.blueberry, 0.4), 1.2); dot(ctx, -9, -1, 4, rgba(WHITE, 0.6)); eyes(ctx, 0, 4, 1.1); smile(ctx, 0, 8, 3); ctx.save(); ctx.translate(5, -20); ctx.rotate(0.5 + (pour ? Math.sin(t * 20) * 0.2 : Math.sin(t * 2) * 0.05)); poly(ctx, [[0, 4], [-6, -13], [0, -27 - lv * 2], [7, -13]], [WHITE, CANDY.bubblegum, CANDY.gold][lv - 1], 1.4); line(ctx, [[0, 5], [0, -20]], shade(CANDY.cream, 0.35), 1.4); ctx.restore(); if (pour) for (let i = 0; i < 4; i++) ball(ctx, Math.cos(i * 1.6) * 24, -14 + Math.sin(i * 1.6) * 16, 3, CANDY.blueberry, 0.6);
  }
  return true;
}
/** Straight lines out from a tower (the v1 ruins). */
export function drawRook(ctx, x, y, reach, color) { ctx.fillStyle = rgba(color, 0.2); ctx.fillRect(x - reach, y - TILE / 2, reach * 2, TILE); ctx.fillRect(x - TILE / 2, y - reach, TILE, reach * 2); }
