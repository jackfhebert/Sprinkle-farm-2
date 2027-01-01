// Drawing for the hot burrows (nesthot.js): warm syrup, fire, marshmallows, popcorn, and dragons. Hot like a campfire, never scary.
import { flameAt } from './nesthot.js';
import { rollers } from './nestwet.js';
import * as N from './nest.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, hash, litFill, mix, outline, oval, poly, rrect, shade, shadow } from '../art/kit.js';

const TAU = Math.PI * 2, T = 48, WHITE = '#ffffff', INK = CANDY.licorice, TOAST = mix(CANDY.cream, CANDY.caramel, 0.3), FIRE = [CANDY.cherry, CANDY.tangerine, CANDY.lemon];
const rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const box = (ctx, x, y, w, h, r, c, edge = 1.6) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const eye = (ctx, x, y, r, look = 1) => { ball(ctx, x, y, r, WHITE, { glossy: false, line: 1 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + look * r * 0.3, y, r * 0.5, 0, TAU); ctx.fill(); };
const smile = (ctx, x, y, r) => { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r, 0.3, Math.PI - 0.3); ctx.stroke(); };
/** A tongue of fire, this high. (x, y): the bottom of it. */
function fire(ctx, x, y, w, h, t, i = 0) {
  if (h < 2) return;
  FIRE.forEach((c, k) => { const q = 1 - k * 0.28, lean = Math.sin(t * 9 + i * 2 + k) * w * 0.16, a = w * 0.5 * q, b = h * q; ctx.beginPath(); ctx.moveTo(x - a, y); ctx.bezierCurveTo(x - a * 1.5, y - b * 0.45, x - a * 0.2, y - b * 0.55, x + lean, y - b); ctx.bezierCurveTo(x + a * 0.3, y - b * 0.55, x + a * 1.5, y - b * 0.45, x + a, y); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); if (!k) outline(ctx, c, 1.6); });
}

/** The warm syrup, and the grates: behind everybody. */
export function floors(ctx, s, t, sees) {
  for (const [x, y, w] of s.map.pools) {
    if (!sees(x + w / 2, y) && !sees(x, y) && !sees(x + w, y)) continue;
    const px = x * T, py = y * T, wide = w * T, g = ctx.createLinearGradient(0, py - 110, 0, py); g.addColorStop(0, rgba(CANDY.tangerine, 0)); g.addColorStop(1, rgba(CANDY.lemon, 0.42)); ctx.fillStyle = g; ctx.fillRect(px, py - 110, wide, 110);
    const top = (d, col, h) => { ctx.beginPath(); ctx.moveTo(px, py + h); for (let q = 0; q <= wide; q += 12) ctx.lineTo(px + q, py + d + Math.sin(q / 26 + t * 2 + d) * 2.5); ctx.lineTo(px + wide, py + h); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    top(-3, CANDY.cherry, 34); outline(ctx, CANDY.cherry, 2); top(4, CANDY.tangerine, 26); top(11, CANDY.lemon, 18);
    for (let i = 0; i < w; i++) { const k = (t * 0.55 + hash(i, 3)) % 1, bx = px + 14 + hash(i, 5) * (wide - 28); if (k < 0.8) ball(ctx, bx, py + 4 - k * 9, 3 + k * 7, i % 2 ? CANDY.tangerine : CANDY.lemon, { line: 1.2 }); else { ctx.strokeStyle = CANDY.lemon; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bx, py - 4, 9 + (k - 0.8) * 50, 4, 0, 0, TAU); ctx.stroke(); } }
  }
  (s.map.flames ?? []).forEach((f, i) => {
    if (!sees(f[0], f[1])) return; const x = (f[0] + 0.5) * T, y = f[1] * T, { glow: warm, lit } = flameAt(s, f);
    if (warm) glow(ctx, x, y, 40 + warm * 30, CANDY.tangerine, warm * 0.55);
    box(ctx, x - 24, y - 5, 48, 9, 4, mix(EARTH.stone, INK, 0.45), 1.8); for (const d of [-15, -5, 5, 15]) box(ctx, x + d - 3, y - 3, 6, 5, 2, mix(INK, CANDY.tangerine, warm), 0);
    fire(ctx, x, y - 4, 36, warm < 1 ? warm * 12 : 12 + lit * 92, t, i);
  });
}
/** What's rolling along. */
export function rolls(ctx, s, t, sees) {
  for (const b of rollers(s)) {
    if (!sees(b.x, b.y)) continue; const x = b.x * T, y = b.y * T - 21, way = Math.sign(b.dx) || 1;
    shadow(ctx, x, b.y * T, 20, 5, 0.25);
    if (b.kind === 'popcorn') { const hop = Math.abs(Math.sin(b.d * 2)) * 7; popped(ctx, x, y - hop, 1, b.d * way); continue; }
    for (let i = 3; i; i--) ball(ctx, x - way * i * 11, y - 2 - Math.sin(t * 9 + i) * 4, 15 - i * 3, FIRE[i - 1], { glossy: false, line: 0 });
    ball(ctx, x, y, 20, CANDY.cherry, { line: 2 }); ctx.save(); ctx.translate(x, y); ctx.rotate(b.d * 1.9 * way); ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 3.5; ctx.beginPath(); for (let a = 0; a < 10; a += 0.4) ctx.lineTo(Math.cos(a) * a * 1.5, Math.sin(a) * a * 1.5); ctx.stroke(); ctx.restore();
  }
}
/** Sparks floating up, all over the place. (x0, y0, w, h: what you can see.) */
export function sparks(ctx, s, t, x0, y0, w, h) {
  const n = 8 + s.map.hot * 9;
  for (let i = 0; i < n; i++) { const k = (t * (0.05 + hash(i, 1) * 0.07) + hash(i, 2)) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8; ctx.fillStyle = FIRE[i % 3]; ctx.beginPath(); ctx.arc(x0 + hash(i, 4) * w + Math.sin(t + i) * 14, y0 + h * (1 - k), 1.8 + hash(i, 6) * 2.2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
}
/** One big piece of popcorn. */
function popped(ctx, x, y, k, a = 0) { const c = mix(CANDY.vanilla, WHITE, 0.45); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(a); for (const [p, q, r] of [[-11, 4, 12], [11, 5, 12], [-6, -9, 13], [8, -8, 12], [0, 2, 12]]) ball(ctx, p, q, r, c, { glossy: false, line: 1.7 }); oval(ctx, 2, 5, 6, 4, CANDY.caramel, { glossy: false, line: 0 }); ctx.restore(); }
/** A popcorn to bounce on. squash: 1 just after. */
export function bouncer(ctx, x, y, squash) { ctx.save(); ctx.translate(x, y); ctx.scale(1 + squash * 0.22, 1 - squash * 0.3); popped(ctx, 0, -24, 1.35); eye(ctx, -7, -30, 5); eye(ctx, 7, -30, 5); smile(ctx, 0, -25, 6); ctx.restore(); }
/** The popcorn popper: hop in, and up you go. */
export function popper(ctx, x, y, t) {
  for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i / 6) % 1; ctx.globalAlpha = 1 - k; popped(ctx, x + Math.sin(i * 9) * 20 * k, y - 46 - Math.sin(k * 2.2) * 190, 0.42, t * 3 + i); } ctx.globalAlpha = 1;
  poly(ctx, [[x - 27, y - 48], [x + 27, y - 48], [x + 20, y], [x - 20, y]], CANDY.cherry, 2.2); for (const d of [-12, 12]) poly(ctx, [[x + d - 5, y - 47], [x + d + 5, y - 47], [x + d * 0.75 + 4, y - 2], [x + d * 0.75 - 4, y - 2]], WHITE, 0); box(ctx, x - 30, y - 54, 60, 10, 5, CANDY.lemon, 2);
}
/** Something to ride on. (x, y): the middle of its top. */
export function ride(ctx, m, x, y, w, t, way) {
  if (m.look === 'dragon') { // a baby dragon, pleased to see you
    const c = CANDY.mint, f = Math.sin(t * 7) * 13; ctx.save(); ctx.translate(x, y); ctx.scale(way, 1);
    for (const d of [-1, 1]) poly(ctx, [[d * 12, 10], [d * 52, -16 - f], [d * 74, 10 - f], [d * 52, 14 - f * 0.5], [d * 36, 26], [d * 14, 24]], mix(CANDY.grape, WHITE, 0.25), 2);
    poly(ctx, [[-w * 0.34, 10], [-w * 0.8, 20], [-w * 0.92, 10], [-w * 0.86, 30], [-w * 0.3, 30]], c, 2); oval(ctx, 0, 21, w * 0.42, 19, c, { line: 2.2 }); oval(ctx, 2, 28, w * 0.28, 10, CANDY.cream, { glossy: false, line: 0 });
    const hx = w * 0.56; for (const d of [-4, 8]) poly(ctx, [[hx + d, -10], [hx + d + 7, -10], [hx + d - 2, -26]], CANDY.lemon, 1.4); ball(ctx, hx, 6, 20, c, { line: 2.2 }); oval(ctx, hx + 17, 11, 13, 9, mix(c, WHITE, 0.25), { line: 1.6 }); ball(ctx, hx + 23, 8, 1.8, INK, { line: 0 }); eye(ctx, hx + 5, 0, 6.5); smile(ctx, hx + 14, 12, 7);
    const puff = (t * 0.5) % 1; if (puff < 0.4) { ctx.globalAlpha = 1 - puff * 2.5; fire(ctx, hx + 36 + puff * 30, 16, 13, 18, t); ctx.globalAlpha = 1; } ctx.restore();
    box(ctx, x - w / 2, y, w, 9, 4, CANDY.cherry, 1.6); return;
  }
  if (m.look === 'spout') { const fy = m.floor * T; for (let k = 0; k < 2; k++) { const r = k ? 15 : 25; ctx.beginPath(); ctx.moveTo(x - r - 6, fy); for (let q = fy; q > y + 20; q -= 14) ctx.lineTo(x - r + Math.sin(q / 17 + t * 8) * 4, q); for (let q = y + 20; q < fy; q += 14) ctx.lineTo(x + r + Math.sin(q / 17 + t * 8 + 2) * 4, q); ctx.lineTo(x + r + 6, fy); ctx.closePath(); ctx.fillStyle = k ? CANDY.lemon : CANDY.tangerine; ctx.fill(); if (!k) outline(ctx, CANDY.tangerine, 1.8); } }
  box(ctx, x - w / 2, y, w, 34, 13, TOAST, 2.2); box(ctx, x - w / 2 + 5, y + 3, w - 10, 8, 4, CANDY.caramel, 0); for (const d of [-13, 13]) eye(ctx, x + d, y + 18, 5.5, way); smile(ctx, x, y + 19, 7); for (const d of [-25, 25]) oval(ctx, x + d, y + 25, 5, 3, CANDY.strawberry, { glossy: false, line: 0 });
}

/** The great big mother dragon, curled up asleep round her eggs. */
export function mother(ctx, s, t) {
  const q = s.queen, x = q.x * T, y = q.y * T, open = q.awake > 0, looks = open && q.awake < N.QUEEN_LOOK, c = mix(CANDY.cherry, CANDY.grape, 0.3), belly = mix(c, CANDY.cream, 0.55), puff = 1 + Math.sin(t * 1.3) * 0.025;
  glow(ctx, x, y - 60, 230, CANDY.tangerine, 0.35); shadow(ctx, x, y - 2, 190, 15, 0.35);
  ctx.save(); ctx.translate(x + 40, y); ctx.scale(1, puff);
  oval(ctx, 0, -62, 122, 64, c, { line: 2.6 }); oval(ctx, -8, -34, 92, 31, belly, { glossy: false, line: 0 }); for (let i = 0; i < 6; i++) { const a = -2.5 + i * 0.36, bx = Math.cos(a) * 122, by = -62 + Math.sin(a) * 64; poly(ctx, [[bx - 14, by + 5], [bx + 14, by + 5], [bx + 3, by - 23]], CANDY.lemon, 1.8); }
  poly(ctx, [[-10, -84], [50, -152], [66, -116], [100, -124], [92, -90], [44, -64]], mix(CANDY.grape, WHITE, 0.2), 2.4); ctx.restore();
  ctx.lineCap = 'round'; for (const [col, w] of [[shade(c, 0.4), 37], [c, 32]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + 146, y - 40); ctx.quadraticCurveTo(x + 190, y - 14, x + 60, y - 17); ctx.lineTo(x - 10, y - 17); ctx.stroke(); } poly(ctx, [[x - 20, y - 36], [x - 20, y + 1], [x - 52, y - 17]], CANDY.lemon, 2);
  for (const [d, col] of [[14, CANDY.mint], [44, CANDY.sky], [74, CANDY.lemon]]) { oval(ctx, x + d, y - 50, 14, 19, col, { line: 1.8 }); for (const [a, b] of [[-4, -56], [5, -48]]) ball(ctx, x + d + a, y + b, 2.6, WHITE, { line: 0 }); }
  const hx = x - 104, hy = y - (open ? 86 : 42); ctx.strokeStyle = shade(c, 0.4); ctx.lineWidth = 42; ctx.beginPath(); ctx.moveTo(x - 46, y - 60); ctx.quadraticCurveTo(x - 76, hy - 24, hx + 6, hy); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 37; ctx.stroke();
  for (const d of [8, 30]) poly(ctx, [[hx + d - 8, hy - 30], [hx + d + 9, hy - 28], [hx + d + 16, hy - 62]], CANDY.lemon, 2);
  ball(ctx, hx + 8, hy, 39, c, { line: 2.6 }); oval(ctx, hx - 30, hy + 12, 31, 21, belly, { line: 2.2 }); for (const d of [-12, 4]) ball(ctx, hx - 42 + d, hy + 5, 3, shade(c, 0.55), { line: 0 }); smile(ctx, hx - 28, hy + 14, 13);
  const ex = hx + 2, ey = hy - 9;
  if (open) { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.ellipse(ex, ey, 11, looks ? 12 : 6, 0, 0, TAU); ctx.fill(); outline(ctx, WHITE, 1.4); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + Math.max(-4, Math.min(4, (s.me.x - q.x) * 1.4)), ey, looks ? 5 : 4, 0, TAU); ctx.fill(); } else { ctx.strokeStyle = shade(c, 0.65); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(ex, ey - 4, 10, 0.3, Math.PI - 0.3); ctx.stroke(); }
  oval(ctx, hx + 16, hy + 12, 8, 5, CANDY.strawberry, { glossy: false, line: 0 });
  // She snores smoke rings, and Zs.
  if (!open) for (let i = 0; i < 3; i++) { const z = (t * 0.3 + i / 3) % 1, zx = hx - 60 - z * 22, zy = hy - z * 96; ctx.globalAlpha = Math.sin(z * Math.PI) * 0.85; ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(zx, zy, 8 + z * 13, 5 + z * 7, 0, 0, TAU); ctx.stroke(); ctx.font = `800 ${20 + z * 24}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.strokeText('Z', hx - 8, zy - 40); ctx.fillStyle = CANDY.cream; ctx.fillText('Z', hx - 8, zy - 40); } ctx.globalAlpha = 1;
  if (!open && q.stir > 0.02) { rrect(ctx, hx - 36, hy - 82, 84, 14, 7); ctx.fillStyle = rgba(INK, 0.75); ctx.fill(); rrect(ctx, hx - 33, hy - 79, 78 * q.stir, 8, 4); ctx.fillStyle = q.stir > 0.6 ? CANDY.cherry : CANDY.lemon; ctx.fill(); }
}

// ---- On the walls --------------------------------------------------------------------------------------------------------
const campfire = (ctx, x, y, top, t, i) => { glow(ctx, x, y - 26, 80, CANDY.tangerine, 0.4); for (const d of [-1, 1]) line(ctx, [[x - d * 24, y - 4], [x + d * 24, y - 13]], EARTH.bark, 9); fire(ctx, x, y - 10, 34, 44 + Math.sin(t * 6 + i) * 5, t, i); line(ctx, [[x + 54, y - 2], [x + 20, y - 52]], EARTH.bark, 3.5); box(ctx, x + 9, y - 66, 22, 20, 7, TOAST, 1.6); };
const torch = (ctx, x, y, top, t, i) => { const wy = y - 78; glow(ctx, x, wy - 16, 74, CANDY.lemon, 0.38); poly(ctx, [[x - 11, wy], [x + 11, wy], [x + 4, wy + 34], [x - 4, wy + 34]], EARTH.bark, 1.8); box(ctx, x - 14, wy - 5, 28, 9, 4, CANDY.gold, 1.6); fire(ctx, x, wy - 4, 24, 36 + Math.sin(t * 7 + i) * 4, t, i); };
const kettle = (ctx, x, y, top, t, i) => { const c = [CANDY.sky, CANDY.cherry, CANDY.mint][i % 3]; fire(ctx, x, y, 40, 20, t, i); oval(ctx, x, y - 36, 27, 22, c, { line: 2 }); poly(ctx, [[x + 20, y - 42], [x + 42, y - 56], [x + 38, y - 45], [x + 24, y - 28]], c, 1.8); box(ctx, x - 13, y - 62, 26, 8, 4, shade(c, 0.2), 1.5); ball(ctx, x, y - 66, 5, CANDY.gold, { line: 1.2 }); for (let k = 0; k < 3; k++) { const q = (t * 0.5 + k / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - q; ball(ctx, x + 44 + q * 9, y - 60 - q * 40, 5 + q * 8, WHITE, { glossy: false, line: 0 }); ctx.restore(); } };
const fan = (ctx, x, y, top, t, i) => { const wy = y - 86; ball(ctx, x, wy, 29, mix(EARTH.stone, WHITE, 0.3), { glossy: false, line: 2 }); for (let k = 0; k < 4; k++) { const a = t * 5 + i + (k * TAU) / 4; oval(ctx, x + Math.cos(a) * 13, wy + Math.sin(a) * 13, 9, 9, CANDY.sky, { glossy: false, line: 1.2 }); } ball(ctx, x, wy, 6, CANDY.cherry, { line: 1.3 }); };
const lolly = (ctx, x, y, top, t, i) => { box(ctx, x - 30, y - 50, 60, 50, 6, mix(CANDY.sky, WHITE, 0.4), 2); [CANDY.strawberry, CANDY.lime, CANDY.grape].forEach((c, k) => { const lx = x - 18 + k * 18; line(ctx, [[lx, y - 54], [lx, y - 44]], CANDY.peanut, 4); box(ctx, lx - 7, y - 78 + (k % 2) * 4, 14, 26, 6, c, 1.6); }); ctx.font = '800 17px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = CANDY.blueberry; ctx.fillText('COOL', x, y - 18); };
const cornBag = (ctx, x, y, top, t, i) => { box(ctx, x - 22, y - 46, 44, 46, 4, CANDY.cherry, 2); for (const d of [-11, 11]) box(ctx, x + d - 4, y - 45, 8, 44, 1, WHITE, 0); for (let k = 0; k < 4; k++) popped(ctx, x - 16 + k * 11, y - 50 - Math.max(0, Math.sin(t * 4 + k * 1.7 + i)) * 22, 0.5, k); };
const candyRock = (ctx, x, y, top, t, i) => { glow(ctx, x, y - 30, 78, CANDY.cherry, 0.45); poly(ctx, [[x - 46, y], [x - 30, y - 36], [x - 12, y - 30], [x, y - 64], [x + 20, y - 40], [x + 32, y - 44], [x + 46, y]], mix(CANDY.darkChocolate, CANDY.cherry, 0.25), 2.2); line(ctx, [[x - 24, y - 4], [x - 14, y - 20], [x - 2, y - 24], [x + 4, y - 46]], CANDY.tangerine, 4); line(ctx, [[x - 2, y - 24], [x + 16, y - 16], [x + 22, y - 3]], CANDY.lemon, 3); };
const eggNest = (ctx, x, y, top, t, i) => { for (let k = 0; k < 3; k++) { const wob = Math.sin(t * 3 + k + i) > 0.9 ? Math.sin(t * 40) * 2 : 0; oval(ctx, x - 20 + k * 20 + wob, y - 20 - (k === 1 ? 5 : 0), 13, 18, [CANDY.mint, CANDY.sky, CANDY.bubblegum][(k + i) % 3], { line: 1.8 }); ball(ctx, x - 23 + k * 20 + wob, y - 26, 3, WHITE, { line: 0 }); } box(ctx, x - 42, y - 13, 84, 13, 6, EARTH.bark, 2); };
export const THINGS = { toasty: [campfire, kettle, fan, torch], popcorn: [cornBag, torch, fan, lolly], bubbly: [candyRock, torch, lolly, kettle], dragon: [eggNest, torch, candyRock, lolly] };
