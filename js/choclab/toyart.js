// Choc Drop: drawing the toys in levels 16 to 30 (rules in toys.js). Board px. PRD §8.0: palette colours only,
// light from the top-left, darker outlines, soft shadows.
import * as T from './toys.js';
import * as K from './tricks.js';
import * as F from './fizz.js';
import * as S from './snap.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, gloss, hash, mix, outline, rrect, shade, shadow, sparkle } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const label = (ctx, text, x, y, size, color) => { ctx.font = `800 ${size}px "Baloo 2", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(text, x, y); };
const line = (ctx, pts, color, w) => { ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const tube = (ctx, pts, color, w) => { line(ctx, pts, shade(color, 0.4), w + 3); line(ctx, pts, color, w); };

/** Behind everything: rails, showers, the frosty air, and up-draughts. */
export function drawToysBehind(ctx, s, t) {
  const L = s.level;
  if (L.soda) drawSoda(ctx, s, t);
  for (const q of L.candles ?? []) drawCandle(ctx, q, t);
  for (const m of L.moulds) if (m.ride) {
    const y = m.y + m.h + 14, x0 = m.x - 10, x1 = m.x + m.w + m.ride.far + 10;
    for (let x = x0; x < x1; x += 34) { ctx.fillStyle = CANDY.cookie; ctx.fillRect(x, y - 3, 14, 10); }
    line(ctx, [[x0, y], [x1, y]], shade(EARTH.stone, 0.35), 5);
  }
  for (const f of L.fans ?? []) if (f.up) drawFizz(ctx, f, t);
  for (const q of L.scales ?? []) drawRope(ctx, s, q);
  for (const p of s.planks) if (p.kind === 'fan') breeze(ctx, p, t); else if (p.kind === 'magnet') hum(ctx, p, t); else if (p.kind === 'ice') { ctx.fillStyle = rgba(CANDY.sky, 0.3); ctx.beginPath(); ctx.arc(p.x, p.y, F.ICE, 0, TAU); ctx.fill(); for (let i = 0; i < 5; i++) { const a = i * 1.3 + t * 0.4; flake(ctx, p.x + Math.cos(a) * 58, p.y + Math.sin(a) * 58, 8, t + i); } }
  for (const q of L.frosts ?? []) {
    const cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2;
    ctx.fillStyle = rgba(CANDY.sky, 0.45); rrect(ctx, q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0, 26); ctx.fill();
    ctx.setLineDash([3, 12]); ctx.lineCap = 'round'; ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) flake(ctx, q.x0 + hash(i, 4) * (q.x1 - q.x0), q.y0 + ((hash(i, 9) + t * 0.12) % 1) * (q.y1 - q.y0), 9 + hash(i, 2) * 6, t + i);
    if (!s.iced?.some(Boolean)) flake(ctx, cx, cy, 24, t * 0.4);
  }
}
function flake(ctx, x, y, r, a) {
  for (let i = 0; i < 3; i++) { const q = a + i * TAU / 6, dx = Math.cos(q) * r, dy = Math.sin(q) * r; line(ctx, [[x - dx, y - dy], [x + dx, y + dy]], '#ffffff', Math.max(2, r * 0.18)); }
}
/** A shaken-up soda bottle: bubbles all the way up. */
function drawFizz(ctx, f, t) {
  const w = f.x1 - f.x0, h = f.y1 - f.y0, cx = (f.x0 + f.x1) / 2;
  const g = ctx.createLinearGradient(0, f.y1, 0, f.y0); g.addColorStop(0, rgba(CANDY.mint, 0.6)); g.addColorStop(1, rgba(CANDY.mint, 0));
  ctx.fillStyle = g; ctx.fillRect(f.x0, f.y0, w, h);
  for (let i = 0; i < 22; i++) {
    const k = (hash(i, 5) + t * (0.35 + hash(i, 8) * 0.3)) % 1, r = 4 + hash(i, 3) * 8;
    ctx.globalAlpha = 1 - k * 0.8; ctx.fillStyle = rgba('#ffffff', 0.6); ctx.beginPath(); ctx.arc(f.x0 + 10 + hash(i, 1) * (w - 20) + Math.sin(t * 4 + i) * 5, f.y1 - k * h, r, 0, TAU); ctx.fill(); ctx.strokeStyle = CANDY.mint; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // The top of the bottle, poking up from the ground.
  shadow(ctx, cx + 5, f.y1 + 34, w * 0.5, 8, 0.2);
  ctx.fillStyle = CANDY.sky; rrect(ctx, cx - w * 0.32, f.y1 + 2, w * 0.64, 36, 9); ctx.fill(); outline(ctx, shade(CANDY.sky, 0.4), 2.5);
  ctx.fillStyle = CANDY.cream; ctx.fillRect(cx - w * 0.32 + 2, f.y1 + 14, w * 0.64 - 4, 12); label(ctx, 'FIZZ', cx, f.y1 + 21, 13, shade(CANDY.berryRed, 0.1));
}

/** The moulds' trimmings: train wheels, and hungry moflins behind a cup of their own. */
export function drawCup(ctx, m, got, t) {
  if (m.ride) {
    for (const k of [0.2, 0.8]) { const x = m.x + m.w * k, y = m.y + m.h + 6; ball(ctx, x, y, 14, CANDY.berryRed, { glossy: false, line: 2 }); const a = m.x / 14; line(ctx, [[x - Math.cos(a) * 9, y - Math.sin(a) * 9], [x + Math.cos(a) * 9, y + Math.sin(a) * 9]], CANDY.cream, 3); }
    const x = m.x + m.w + 16, y = m.y + 34; // (a chimney, going puff)
    ctx.fillStyle = CANDY.berryRed; rrect(ctx, x - 9, y, 20, 60, 5); ctx.fill(); outline(ctx, shade(CANDY.berryRed, 0.4), 2); ctx.fillStyle = CANDY.lemon; rrect(ctx, x - 13, y - 8, 28, 12, 5); ctx.fill(); outline(ctx, shade(CANDY.lemon, 0.4), 2);
    for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ctx.fillStyle = rgba('#ffffff', 0.7 * (1 - k)); ctx.beginPath(); ctx.arc(x + Math.sin(k * 5 + i) * 6, y - 14 - k * 50, 6 + k * 10, 0, TAU); ctx.fill(); }
  }
  if (m.want) {
    const col = { pink: CANDY.bubblegum, gold: CANDY.lemon, blue: CANDY.sky }[m.face] ?? CANDY.mint, full = got >= m.want, cx = m.x + m.w / 2, y = m.y + m.h * 0.62 - (full ? Math.abs(Math.sin(t * 7)) * 5 : 0);
    ball(ctx, cx, y, 40, col, { line: 2 }); eyes(ctx, cx, y - 6, 16, 5, t);
    if (full) { smile(ctx, cx, y + 10, 12); sparkle(ctx, cx + 44, y - 40, 11, t * 5, CANDY.lemon); } else { ctx.fillStyle = CANDY.darkChocolate; ctx.beginPath(); ctx.ellipse(cx, y + 14, 9, 7 + Math.sin(t * 5) * 2, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = CANDY.cream; rrect(ctx, cx - 40, m.y + m.h - 4, 80, 26, 12); ctx.fill(); outline(ctx, shade(col, 0.4), 2); label(ctx, full ? 'YUM!' : `${got}/${m.want}`, cx, m.y + m.h + 10, 17, CANDY.darkChocolate);
  }
}

// ---- Levels 31 to 40 ----------------------------------------------------------------------------------------------------
const ROPE = CANDY.berryRed;
/** The scales: a rope over two wheels, with a cup on each end. */
function drawRope(ctx, s, q) {
  const pans = T.mouldsNow(s).filter((m) => m.pan), y = q.y;
  ctx.fillStyle = CANDY.cookie; rrect(ctx, q.x - 30, 0, 60, y - 6, 8); ctx.fill(); outline(ctx, shade(CANDY.cookie, 0.4), 2);
  for (const m of pans) { const cx = m.x + m.w / 2; tube(ctx, [[q.x, y], [cx, y], [cx, m.y - 60]], ROPE, 5); tube(ctx, [[m.x, m.y], [cx, m.y - 60], [m.x + m.w, m.y]], ROPE, 4); ball(ctx, cx, y, 17, CANDY.lemon, { line: 2 }); }
  ball(ctx, q.x, y, 22, CANDY.lemon, { line: 2 });
}
function breeze(ctx, p, t) {
  const { long, wide } = K.BREEZE; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
  const g = ctx.createLinearGradient(0, 0, long, 0); g.addColorStop(0, rgba('#ffffff', 0.35)); g.addColorStop(1, rgba('#ffffff', 0)); ctx.fillStyle = g; ctx.fillRect(0, -wide / 2, long, wide);
  for (let i = 0; i < 7; i++) { const k = (t * 1.1 + hash(i, 7)) % 1, y = wide * ((i + 0.5) / 7 - 0.5), x = 20 + k * (long - 50); line(ctx, [[x, y], [x + 16, y - 4], [x + 34, y]], rgba('#ffffff', 0.75 * (1 - k)), 3); }
  ctx.restore();
}
function hum(ctx, p, t) {
  for (let i = 0; i < 3; i++) { const k = 1 - ((t * 0.5 + i / 3) % 1); ctx.strokeStyle = rgba(CANDY.grape, 0.4 * (1 - k)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 30 + k * 130, 0, TAU); ctx.stroke(); }
}
const drawJelly = (ctx, x0, y0, x1, y1, t) => {
  const wob = Math.sin(t * 6 + x0) * 2.5; shadow(ctx, (x0 + x1) / 2 + 6, Math.max(y0, y1) + 24, Math.abs(x1 - x0) / 2 + 12, 7, 0.18);
  tube(ctx, [[x0, y0 + wob * 0.4], [(x0 + x1) / 2, (y0 + y1) / 2 - wob * 0.6], [x1, y1 + wob * 0.4]], CANDY.lime, 25);
  line(ctx, [[x0, y0 - 6], [x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6 - 6]], rgba('#ffffff', 0.55), 5);
  eyes(ctx, (x0 + x1) / 2, (y0 + y1) / 2 - 3, 14, 4, t);
};
/** A toy you've put down (planks are the scene's own). */
export function drawPlaced(ctx, p, ends, t, glow) {
  const [x0, y0, x1, y1] = ends;
  if (glow) { if (p.kind === 'jelly') line(ctx, [[x0, y0], [x1, y1]], rgba(CANDY.lemon, 0.6), 42); else { ctx.fillStyle = rgba(CANDY.lemon, 0.55); ctx.beginPath(); ctx.arc(p.x, p.y, 50, 0, TAU); ctx.fill(); } }
  if (p.kind === 'jelly') return drawJelly(ctx, x0, y0, x1, y1, t);
  shadow(ctx, p.x + 5, p.y + 42, 30, 7, 0.18);
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.kind === 'ice') {
    ctx.fillStyle = mix(CANDY.sky, '#ffffff', 0.5); rrect(ctx, -30, -28, 60, 58, 12); ctx.fill(); outline(ctx, shade(CANDY.sky, 0.35), 2.5);
    ctx.fillStyle = rgba('#ffffff', 0.7); rrect(ctx, -23, -21, 20, 12, 5); ctx.fill(); eyes(ctx, 0, 0, 20, 5, t); smile(ctx, 0, 12, 8); ctx.restore(); return;
  }
  if (p.kind === 'fan') {
    ctx.rotate(p.a); ctx.fillStyle = CANDY.sky; rrect(ctx, -34, -38, 34, 76, 14); ctx.fill(); outline(ctx, shade(CANDY.sky, 0.4), 2.5);
    ctx.fillStyle = CANDY.cream; ctx.beginPath(); ctx.ellipse(2, 0, 13, 36, 0, 0, TAU); ctx.fill(); outline(ctx, shade(CANDY.sky, 0.4), 2.5);
    for (let i = 0; i < 4; i++) { const a = t * 13 + i * TAU / 4; ctx.fillStyle = i % 2 ? CANDY.mint : CANDY.lemon; ctx.beginPath(); ctx.ellipse(2 + Math.cos(a) * 4, Math.sin(a) * 18, 5, 14 * Math.abs(Math.sin(a)) + 3, 0, 0, TAU); ctx.fill(); }
    ball(ctx, 3, 0, 6, CANDY.cherry, { glossy: false, line: 1.4 });
  } else { // (a magnet: a red horseshoe with two silver feet)
    const shoe = (c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(-20, 28); ctx.lineTo(-20, -4); ctx.arc(0, -4, 20, Math.PI, 0); ctx.lineTo(20, 28); ctx.stroke(); };
    shoe(shade(CANDY.cherry, 0.4), 21); shoe(CANDY.cherry, 16);
    for (const d of [-20, 20]) { ctx.fillStyle = CANDY.cream; ctx.fillRect(d - 8, 18, 16, 13); outline(ctx, shade(EARTH.stone, 0.4), 2); }
    gloss(ctx, -6, -18, 12, 0.6); eyes(ctx, 0, -12, 12, 3.5, t);
  }
  ctx.restore();
}
/** A moflin, napping. Drip on them and they roll over (and don't mind a bit). */
function drawSleeper(ctx, q, nap, t) {
  const p = K.sleeperNow(q, nap), up = p.turn > 0, puff = up ? 0 : Math.sin(t * 2) * 1.5; shadow(ctx, p.x + 6, p.y + q.r, q.r * 0.85, 8, 0.18);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.turn * TAU);
  for (const d of [-1, 1]) ball(ctx, d * q.r * 0.6, -q.r * 0.72, q.r * 0.26, CANDY.grape, { line: 2 });
  ball(ctx, 0, 0, q.r + puff * 0.4, CANDY.grape, { line: 2.5 }); ctx.fillStyle = rgba(CANDY.cream, 0.6); ctx.beginPath(); ctx.ellipse(0, q.r * 0.38, q.r * 0.5, q.r * 0.38, 0, 0, TAU); ctx.fill();
  if (up) { eyes(ctx, 0, -q.r * 0.15, q.r * 0.36, q.r * 0.1, t); smile(ctx, 0, q.r * 0.12, q.r * 0.3); }
  else { for (const d of [-1, 1]) { ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(d * q.r * 0.34, -q.r * 0.16, q.r * 0.13, 0.2, Math.PI - 0.2); ctx.stroke(); } smile(ctx, 0, q.r * 0.08, q.r * 0.14); }
  ctx.restore();
  if (!up) for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; ctx.globalAlpha = 1 - k; label(ctx, 'z', p.x + q.r * 0.7 + k * 30, p.y - q.r - k * 46, 18 + k * 14, CANDY.cream); ctx.globalAlpha = 1; }
}
// ---- Levels 41 to 50 ----------------------------------------------------------------------------------------------------
function drawSoda(ctx, s, t) {
  const q = s.level.soda, y = F.surface(s), w = q.x1 - q.x0, floor = B_FLOOR;
  ctx.fillStyle = rgba(CANDY.strawberry, 0.5); ctx.beginPath(); ctx.moveTo(q.x0, floor + 8); ctx.lineTo(q.x0, y);
  for (let i = 0; i <= 24; i++) ctx.lineTo(q.x0 + w * i / 24, y + Math.sin(t * 2.4 + i * 0.9) * 3);
  ctx.lineTo(q.x1, floor + 8); ctx.closePath(); ctx.fill();
  line(ctx, Array.from({ length: 25 }, (_, i) => [q.x0 + 6 + (w - 12) * i / 24, y + Math.sin(t * 2.4 + i * 0.9) * 3]), rgba('#ffffff', 0.8), 4);
  for (let i = 0; i < Math.round(w / 32); i++) { const k = (hash(i, 5) + t * (0.12 + hash(i, 8) * 0.12)) % 1; ctx.fillStyle = rgba('#ffffff', 0.55); ctx.beginPath(); ctx.arc(q.x0 + 14 + hash(i, 1) * (w - 28), floor - k * (floor - y - 8), 3 + hash(i, 3) * 4, 0, TAU); ctx.fill(); }
  const top = q.y - 20 - q.rise; for (const x of [q.x0, q.x1]) { tube(ctx, [[x, top], [x, floor + 6]], mix(CANDY.sky, '#ffffff', 0.5), 12); line(ctx, [[x - 3, top + 8], [x - 3, floor - 20]], rgba('#ffffff', 0.7), 3); }
}
const B_FLOOR = 676;
/** A candle on a cupcake case, with its warm patch. */
function drawCandle(ctx, q, t) {
  const cx = (q.x0 + q.x1) / 2, y = q.y1 - 8, r = Math.min(q.x1 - q.x0, q.y1 - q.y0);
  const g = ctx.createRadialGradient(cx, (q.y0 + q.y1) / 2, 6, cx, (q.y0 + q.y1) / 2, r * 0.8); g.addColorStop(0, rgba(CANDY.lemon, 0.6)); g.addColorStop(1, rgba(CANDY.tangerine, 0.12)); ctx.fillStyle = g; rrect(ctx, q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0, 26); ctx.fill();
  ctx.setLineDash([3, 12]); ctx.lineCap = 'round'; ctx.strokeStyle = rgba(CANDY.tangerine, 0.8); ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = CANDY.bubblegum; rrect(ctx, cx - 12, y - 62, 24, 62, 6); ctx.fill(); outline(ctx, shade(CANDY.bubblegum, 0.4), 2); for (const d of [14, 32, 50]) line(ctx, [[cx - 11, y - d], [cx + 11, y - d - 8]], CANDY.cream, 4);
  const f = Math.sin(t * 9) * 3; for (const [c, k] of [[CANDY.tangerine, 1], [CANDY.lemon, 0.55]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(cx - 13 * k, y - 78); ctx.quadraticCurveTo(cx - 12 * k, y - 98 * 1, cx + f * k, y - 78 - 44 * k); ctx.quadraticCurveTo(cx + 13 * k, y - 96, cx + 13 * k, y - 78); ctx.arc(cx, y - 78, 13 * k, 0, Math.PI); ctx.fill(); }
}
function drawFizzToys(ctx, s, t, wafer) {
  const L = s.level;
  for (const r of L.rafts ?? []) { const q = F.raftNow(s, r); wafer(ctx, q.x0, q.y0, q.x1, q.y1, 14, CANDY.cookie); for (const k of [0.15, 0.85]) ball(ctx, q.x0 + (q.x1 - q.x0) * k, q.y0 + (q.y1 - q.y0) * k + 16, 13, CANDY.cherry, { line: 2 }); }
  for (const b of L.belts ?? []) {
    const dir = F.beltDir(s, b), n = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), ux = (b.x1 - b.x0) / n, uy = (b.y1 - b.y0) / n, on = s.phase === 'pour' ? s.t : s.phase === 'build' ? t * 0.4 : 0;
    line(ctx, [[b.x0, b.y0], [b.x1, b.y1]], shade(CANDY.grape, 0.45), 26); line(ctx, [[b.x0, b.y0], [b.x1, b.y1]], CANDY.grape, 21);
    for (let d = ((on * b.speed * dir * 0.5) % 44 + 44) % 44; d < n; d += 44) { const x = b.x0 + ux * d, y = b.y0 + uy * d, k = dir * 7; line(ctx, [[x - ux * k - uy * 7, y - uy * k + ux * 7], [x + ux * k, y + uy * k], [x - ux * k + uy * 7, y - uy * k - ux * 7]], CANDY.cream, 4); }
    for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y1]]) ball(ctx, x, y, 15, CANDY.lemon, { line: 2 });
    if (b.flip) { const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2 + 40; ball(ctx, x, y, 24, CANDY.berryRed, { line: 2 }); label(ctx, 'TAP', x, y + 1, 14, CANDY.cream); }
  }
  for (const q of L.bubbles ?? []) { ctx.fillStyle = CANDY.mint; rrect(ctx, q.x - 26, q.y + 20, 52, B_FLOOR - q.y - 16, 8); ctx.fill(); outline(ctx, shade(CANDY.mint, 0.4), 2.5); ctx.fillStyle = CANDY.lemon; rrect(ctx, q.x - 34, q.y + 14, 68, 14, 7); ctx.fill(); outline(ctx, shade(CANDY.lemon, 0.4), 2); }
}
function drawBubbles(ctx, s, t) {
  for (const b of s.bubbles ?? []) {
    const wob = Math.sin(t * 5 + b.id) * 2; ctx.fillStyle = rgba(CANDY.sky, 0.25); ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r + wob, b.r - wob, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(CANDY.blueberry, 0.7); ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = rgba('#ffffff', 0.9); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.74, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
  }
}
// ---- Levels 51 to 60 ----------------------------------------------------------------------------------------------------
const DOTS = [CANDY.bubblegum, CANDY.mint, CANDY.lemon, CANDY.sky, CANDY.grape, CANDY.tangerine];
function drawSnapToys(ctx, s, t, wafer) {
  const L = s.level;
  (L.dominoes ?? []).forEach((q, i) => {
    const k = s.toppled?.[i] ?? 0, d = S.doorNow(q, k), open = S.doorOpen(q, k);
    const last = S.dominoNow(q, 0, q.n - 1); ctx.setLineDash([5, 11]); line(ctx, [[last[2], last[3]], [(q.door.x0 + q.door.x1) / 2, (q.door.y0 + q.door.y1) / 2]], rgba(CANDY.lemon, 0.7), 4); ctx.setLineDash([]);
    if (open < 1) wafer(ctx, d.x0, d.y0, d.x1, d.y1, 16, CANDY.grape);
    for (let j = q.n - 1; j >= 0; j--) { const [x0, y0, x1, y1] = S.dominoNow(q, k, j), c = DOTS[j % DOTS.length]; line(ctx, [[x0, y0], [x1, y1]], shade(c, 0.4), 17); line(ctx, [[x0, y0], [x1, y1]], c, 13); for (const u of [0.25, 0.75]) { ctx.fillStyle = CANDY.cream; ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 3.6, 0, TAU); ctx.fill(); } }
  });
  (L.bridges ?? []).forEach((q, i) => {
    const st = s.sagging?.[i] ?? { load: 0, at: 0.5, off: 0 }, p = S.bridgeNow(q, st), hot = q.max ? st.load / q.max : 0, sh = hot > 0.75 && !st.off ? Math.sin(t * 50) * 2 : 0, pts = p.map(([x, y]) => [x, y + sh]);
    tube(ctx, pts, CANDY.licorice, 11); ctx.setLineDash([6, 12]); line(ctx, pts, CANDY.cherry, 5); ctx.setLineDash([]);
    for (const [x, y] of [[q.x0, q.y0], [q.x1, q.y1]]) { ctx.fillStyle = CANDY.cookie; rrect(ctx, x - 9, y - 8, 18, 46, 6); ctx.fill(); outline(ctx, shade(CANDY.cookie, 0.4), 2); ball(ctx, x, y, 9, hot > 0.75 && !st.off ? CANDY.cherry : CANDY.lemon, { line: 2 }); }
  });
  (L.hung ?? []).forEach((q, i) => { const [x0, y0, x1, y1] = S.hungNow(q, s.hang?.[i] ?? { side: 0, k: 0 }), cut = s.hang?.[i]?.side; if (cut) { const side = -cut, x = side < 0 ? x0 : x1, y = side < 0 ? y0 : y1; tube(ctx, [[x, 0], [x, y]], ROPE, 5); } wafer(ctx, x0, y0, x1, y1, 14, CANDY.cookie); });
  if (s.hang?.length || L.spouts.some((sp) => sp.bag)) S.strings(s).map((q) => { tube(ctx, [[q.x0, q.y0], [q.x1, q.y1]], ROPE, 5); return q; }).forEach((q, i) => {
    const x = q.x0 + (q.x1 - q.x0) * 0.5, y = q.y0 + (q.y1 - q.y0) * 0.5;
    ball(ctx, x, y, 21, CANDY.cream, { glossy: false, line: 2 }); if (q.bag == null) label(ctx, String(i + 1), x, y + 1, 22, CANDY.berryRed); else { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = CANDY.berryRed; ctx.lineWidth = 3; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-d * 7, -11); ctx.lineTo(d * 5, 6); ctx.stroke(); ctx.beginPath(); ctx.arc(d * 6, 9, 4, 0, TAU); ctx.stroke(); } ctx.restore(); }
  });
  L.spouts.forEach((sp, i) => { if (!sp.bag || s.cut?.[i]) return; const b = S.bagNow(sp, s.phase === 'build' ? 0 : s.t); ball(ctx, b.x, b.y, 74, CANDY.chocolate, { line: 3 }); ctx.fillStyle = CANDY.bubblegum; rrect(ctx, b.x - 26, b.y - 88, 52, 24, 9); ctx.fill(); outline(ctx, shade(CANDY.bubblegum, 0.4), 2.5); eyes(ctx, b.x, b.y - 8, 28, 7, t); smile(ctx, b.x, b.y + 16, 16); });
}
/** Popping candy fizzes before it goes. */
function drawPoppers(ctx, s, t) { for (const d of s.drops) if (d.pops) { const hot = d.fuse > 0 ? 1 - d.fuse / S.BANG.fuse : 0; ball(ctx, d.x, d.y, 9 + hot * 4 * Math.abs(Math.sin(t * 30)), hot > 0.5 ? CANDY.cherry : CANDY.grape, { line: 1.6 }); sparkle(ctx, d.x + 7, d.y - 9, 7, t * 9 + d.x, CANDY.lemon); } }
function drawTricks(ctx, s, t, wafer) {
  const L = s.level;
  drawSnapToys(ctx, s, t, wafer);
  drawFizzToys(ctx, s, t, wafer);
  (L.sleepers ?? []).forEach((q, i) => drawSleeper(ctx, q, s.naps?.[i], t));
  (L.lifts ?? []).forEach((q, i) => {
    const k = s.lifted?.[i] ?? 0, c = K.liftCup(q, k), g = K.liftGate(q, k), top = Math.min(q.gate.y0, q.cup.y) - 150, cx = c.x + c.w / 2;
    tube(ctx, [[cx, c.y - 34], [cx, top], [g.x0, top], [g.x0, g.y0]], ROPE, 5); tube(ctx, [[c.x, c.y], [cx, c.y - 34], [c.x + c.w, c.y]], ROPE, 4);
    for (const x of [cx, g.x0]) ball(ctx, x, top, 15, CANDY.lemon, { line: 2 });
    wafer(ctx, g.x0, g.y0, g.x1, g.y1, 16, CANDY.grape);
    ctx.fillStyle = rgba(CANDY.lemon, 0.45); ctx.fillRect(c.x, c.y, c.w, c.h); for (const [x0, y0, x1, y1] of T.cupWalls(c)) tube(ctx, [[x0, y0], [x1, y1]], CANDY.lemon, 9);
  });
  (L.spoons ?? []).forEach((q, i) => {
    const st = s.spoon?.[i], go = Math.max(0, (st?.away ?? 0) / K.SPOON.away), dir = Math.sign(q.vx), b = K.bowlOf(q), px = q.x + dir * (b.w / 2 + 34);
    ctx.fillStyle = CANDY.berryRed; ctx.beginPath(); ctx.moveTo(px, q.y - 16); ctx.lineTo(px + 24, q.y + 44); ctx.lineTo(px - 24, q.y + 44); ctx.closePath(); ctx.fill(); outline(ctx, shade(CANDY.berryRed, 0.4), 2.5);
    ctx.save(); ctx.translate(px, q.y - 10); ctx.rotate(dir * go * 1.1); ctx.translate(-px, -(q.y - 10));
    tube(ctx, [[px + dir * 26, q.y - 14], [b.x + (dir > 0 ? b.w : 0), q.y]], CANDY.tangerine, 11); ctx.fillStyle = rgba(CANDY.tangerine, 0.35); ctx.fillRect(b.x, b.y, b.w, b.h);
    for (const [x0, y0, x1, y1] of T.cupWalls(b)) tube(ctx, [[x0, y0], [x1, y1]], CANDY.tangerine, 10); ctx.restore(); ball(ctx, px, q.y - 10, 9, CANDY.lemon, { line: 2 });
  });
}

/** The solid toys. wafer: the scene's own wafer drawing. */
export function drawToys(ctx, s, t, wafer) {
  const L = s.level, turn = s.turn ?? [], n = L.seesaws?.length ?? 0;
  (L.wheels ?? []).forEach((q, i) => {
    const a0 = turn[n + i]?.a ?? 0; ctx.strokeStyle = shade(CANDY.caramel, 0.3); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.6, 0, TAU); ctx.stroke();
    for (let k = 0; k < q.n; k++) { const a = a0 + k * TAU / q.n; wafer(ctx, q.x, q.y, q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r, 12, k % 2 ? CANDY.bubblegum : CANDY.cookie); }
    ball(ctx, q.x, q.y, 20, CANDY.lemon, { line: 2 });
  });
  (L.seesaws ?? []).forEach((q, i) => {
    const a = turn[i]?.a ?? q.start, dx = Math.cos(a) * q.len / 2, dy = Math.sin(a) * q.len / 2;
    ctx.fillStyle = CANDY.berryRed; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + 34, q.y + 62); ctx.lineTo(q.x - 34, q.y + 62); ctx.closePath(); ctx.fill(); outline(ctx, shade(CANDY.berryRed, 0.4), 2.5);
    wafer(ctx, q.x - dx, q.y - dy, q.x + dx, q.y + dy, 14, CANDY.cookie); ball(ctx, q.x, q.y, 11, CANDY.lemon, { line: 2 });
  });
  (L.gates ?? []).forEach((g, i) => {
    const open = s.open?.[i] ?? 0, d = T.gateNow(g, open), c = g.cup, got = s.phase === 'build' ? 0 : s.drops.filter((q) => T.inCup(c, q)).length;
    ctx.setLineDash([5, 11]); line(ctx, [[c.x + c.w / 2, c.y + 10], [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2]], rgba(CANDY.lemon, 0.8), 4); ctx.setLineDash([]);
    if (open < 1) { wafer(ctx, d.x0, d.y0, d.x1, d.y1, 16, CANDY.grape); if (!open) { const x = (g.x0 + g.x1) / 2, y = (g.y0 + g.y1) / 2; ball(ctx, x, y, 17, CANDY.lemon, { line: 2 }); ctx.fillStyle = CANDY.darkChocolate; ctx.beginPath(); ctx.arc(x, y - 3, 4.5, 0, TAU); ctx.fill(); ctx.fillRect(x - 2, y - 2, 4, 10); } }
    ctx.fillStyle = rgba(CANDY.lemon, 0.45); ctx.fillRect(c.x, c.y, c.w, c.h);
    for (const [x0, y0, x1, y1] of T.cupWalls(c)) tube(ctx, [[x0, y0], [x1, y1]], CANDY.lemon, 9);
    label(ctx, open ? 'OPEN!' : `${Math.max(0, g.need - got)}`, c.x + c.w / 2, c.y + c.h + 19, 20, CANDY.darkChocolate);
  });
  for (const [x0, y0, x1, y1] of L.jellies ?? []) drawJelly(ctx, x0, y0, x1, y1, t);
  drawTricks(ctx, s, t, wafer);
  (L.biscuits ?? []).forEach((b, i) => {
    const hp = s.hp?.[i] ?? b.hp; if (hp <= 0) return; const worn = 1 - hp / b.hp, shake = worn > 0.6 ? Math.sin(t * 50 + i) * 1.6 : 0;
    wafer(ctx, b.x0, b.y0 + shake, b.x1, b.y1 + shake, 14, CANDY.caramel);
    for (let k = 1; k <= Math.ceil(worn * 6); k++) { const q = k / 7, x = b.x0 + (b.x1 - b.x0) * q, y = b.y0 + (b.y1 - b.y0) * q + shake; line(ctx, [[x - 4, y - 7], [x + 3, y - 1], [x - 3, y + 7]], CANDY.darkChocolate, 2.5); }
  });
  for (const f of L.flips ?? []) {
    const a = T.flipAngle(s, f), dx = Math.cos(a) * f.len / 2, dy = Math.sin(a) * f.len / 2;
    ctx.fillStyle = rgba(CANDY.lemon, 0.25 + 0.15 * Math.sin(t * 5)); ctx.beginPath(); ctx.arc(f.x, f.y, 52, 0, TAU); ctx.fill();
    wafer(ctx, f.x - dx, f.y - dy, f.x + dx, f.y + dy, 14, CANDY.bubblegum); ball(ctx, f.x, f.y, 24, CANDY.berryRed, { line: 2 }); label(ctx, 'TAP', f.x, f.y + 1, 14, CANDY.cream);
  }
  for (const m of L.moons ?? []) {
    for (let i = 1; i <= 3; i++) { ctx.setLineDash([4, 14]); ctx.lineDashOffset = t * 20; ctx.strokeStyle = rgba(CANDY.grape, 0.4 - i * 0.09); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(m.x, m.y, m.r + i * 26 - ((t * 10) % 26) + 13, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    ball(ctx, m.x, m.y, m.r, mix(CANDY.lemon, CANDY.cream, 0.45), { line: 2.5 });
    for (const [u, v, r] of [[-0.5, 0.45, 0.16], [0.52, -0.42, 0.13], [0.5, 0.5, 0.1], [-0.2, -0.62, 0.09]]) { ctx.fillStyle = rgba(CANDY.caramel, 0.4); ctx.beginPath(); ctx.arc(m.x + u * m.r, m.y + v * m.r, r * m.r, 0, TAU); ctx.fill(); }
    eyes(ctx, m.x, m.y - m.r * 0.08, m.r * 0.38, m.r * 0.09, t); smile(ctx, m.x, m.y + m.r * 0.2, m.r * 0.26);
  }
}

/** In front of the chocolate: showers, frozen shine, and the big leaning arrow. */
export function drawToysFront(ctx, s, t, B) {
  const L = s.level;
  for (const q of L.showers ?? []) {
    const cx = (q.x0 + q.x1) / 2, w = q.x1 - q.x0, col = q.c === 'pink' ? CANDY.strawberry : CANDY.cream;
    ctx.fillStyle = rgba(col, 0.22); ctx.fillRect(q.x0, q.y0, w, q.y1 - q.y0);
    for (let i = 0; i < 14; i++) { const k = (hash(i, 6) + t * 0.9) % 1, x = q.x0 + 8 + hash(i, 2) * (w - 16), y = q.y0 + k * (q.y1 - q.y0); line(ctx, [[x, y], [x, y + 13]], rgba(col, 0.85), 5); }
    ctx.fillStyle = CANDY.sky; rrect(ctx, q.x0 - 8, q.y0 - 22, w + 16, 24, 11); ctx.fill(); outline(ctx, shade(CANDY.sky, 0.4), 2.5); gloss(ctx, cx - w * 0.2, q.y0 - 12, 12, 0.6);
  }
  drawBubbles(ctx, s, t);
  drawPoppers(ctx, s, t);
  const cold = s.drops.filter((d) => d.cold); // (a frosty sheen on cold chocolate)
  if (cold.length) { ctx.fillStyle = rgba(CANDY.sky, 0.38); ctx.beginPath(); for (const d of cold) { ctx.moveTo(d.x + 8, d.y); ctx.arc(d.x, d.y, 8, 0, TAU); } ctx.fill(); for (const d of cold) if (d.src != null && hash(Math.round(d.y / 40), Math.round(d.x / 30)) > 0.85) sparkle(ctx, d.x, d.y - 3, 5, t * 4 + d.x, '#ffffff'); }
  const ice = s.drops.filter((d) => d.ice);
  if (ice.length) { ctx.fillStyle = rgba(CANDY.sky, 0.55); ctx.beginPath(); for (const d of ice) { ctx.moveTo(d.x + 9, d.y); ctx.arc(d.x, d.y, 9, 0, TAU); } ctx.fill(); for (const d of ice) if (hash(d.x, d.y) > 0.75) sparkle(ctx, d.x, d.y - 4, 6, t * 4 + d.x, '#ffffff'); }
  if (L.tilts) {
    const a = (s.lean ?? 0) * T.LEAN; ball(ctx, B.w - 60, 70, 34, CANDY.cream, { glossy: false, line: 2 });
    ctx.save(); ctx.translate(B.w - 60, 70); ctx.rotate(-a); line(ctx, [[0, -16], [0, 12]], CANDY.berryRed, 6); ctx.fillStyle = CANDY.berryRed; ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(10, 10); ctx.lineTo(0, 24); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
