// Drawing for the places after level 1,000 (showmaps.js): what you ride on, the clown costume, the cannon, and the balls.
// (What's on the walls is in nestden.js, with The Deep Down's.)
import { CANDY, EARTH } from '../art/palette.js';
import { ball, hash, litFill, mix, outline, oval, poly, rrect, shade } from '../art/kit.js';

const TAU = Math.PI * 2, T = 48, WHITE = '#ffffff', INK = CANDY.licorice, DINO = mix(CANDY.mint, EARTH.grass, 0.35);
const box = (ctx, x, y, w, h, r, c, edge = 1.6) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const eye = (ctx, x, y, r, look = 1) => { ball(ctx, x, y, r, WHITE, { glossy: false, line: 1 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + look * r * 0.3, y, r * 0.5, 0, TAU); ctx.fill(); };
const smile = (ctx, x, y, r) => { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r, 0.3, Math.PI - 0.3); ctx.stroke(); };

/** Something to ride on. (x, y): the middle of its top. way: which way it's going. */
export function ride(ctx, m, x, y, w, t, way = 1) {
  if (m.look === 'trapeze') {
    const px = m.swing[0] * T, py = m.swing[1] * T; for (const d of [-1, 1]) line(ctx, [[px + d * w * 0.3, py], [x + d * w * 0.42, y + 4]], CANDY.cream, 3);
    box(ctx, px - w * 0.45, py - 8, w * 0.9, 9, 4, EARTH.bark, 1.5); box(ctx, x - w / 2, y, w, 12, 6, CANDY.cherry, 1.8); for (const d of [-0.3, 0, 0.3]) box(ctx, x + d * w - 5, y + 1, 10, 10, 2, WHITE, 0);
  } else if (m.look === 'neck') { // a long-neck: its body on the floor, and its flat head is what you stand on
    const fy = m.floor * T, bx = x + 64;
    oval(ctx, bx + 10, fy - 34, 54, 30, DINO, { line: 2.2 }); for (const d of [-22, 30]) box(ctx, bx + d, fy - 24, 17, 24, 6, DINO, 1.8); poly(ctx, [[bx + 56, fy - 44], [bx + 104, fy - 14], [bx + 52, fy - 20]], DINO, 1.8);
    const neck = () => { ctx.beginPath(); ctx.moveTo(bx - 26, fy - 40); ctx.quadraticCurveTo(x - 4, (fy + y) / 2 + 10, x + 8, y + 22); }; ctx.lineCap = 'round'; neck(); ctx.strokeStyle = shade(DINO, 0.4); ctx.lineWidth = 29; ctx.stroke(); neck(); ctx.strokeStyle = DINO; ctx.lineWidth = 24; ctx.stroke();
    for (let i = 0; i < 4; i++) ball(ctx, bx - 20 + i * 20, fy - 56 + Math.abs(i - 1.5) * 3, 5, CANDY.lemon, { glossy: false, line: 1 });
    box(ctx, x - w / 2, y, w, 30, 13, DINO, 2.2); eye(ctx, x - w * 0.18, y + 11, 6.5, -1); smile(ctx, x - w * 0.24, y + 15, 9); for (const d of [0, 7]) ball(ctx, x - w * 0.43 + d, y + 9, 1.3, INK, { line: 0 });
  } else if (m.look === 'ptero') { // a pterosaur, with its back to you to sit on
    const f = Math.sin(t * 6) * 12, c = CANDY.tangerine; ctx.save(); ctx.translate(x, y); ctx.scale(way, 1);
    for (const d of [-1, 1]) poly(ctx, [[d * 16, 8], [d * 82, 2 - f], [d * 58, 20 - f * 0.4], [d * 36, 20], [d * 18, 26]], mix(c, CANDY.cream, 0.25), 2);
    oval(ctx, 0, 15, w * 0.4, 15, c, { line: 2 }); poly(ctx, [[w * 0.3, 8], [w * 0.5, -8], [w * 0.95, 6], [w * 0.5, 12]], c, 2); poly(ctx, [[w * 0.5, -6], [w * 0.28, -22], [w * 0.4, -2]], CANDY.cherry, 1.6); eye(ctx, w * 0.52, 0, 5); ctx.restore();
    box(ctx, x - w / 2, y, w, 9, 4, CANDY.cherry, 1.6);
  } else { // a satellite
    for (const d of [-1, 1]) { box(ctx, x + d * w * 0.42 - 17, y + 12, 34, 20, 3, CANDY.blueberry, 1.8); for (const q of [-6, 5]) line(ctx, [[x + d * w * 0.42 + q, y + 13], [x + d * w * 0.42 + q, y + 31]], CANDY.sky, 1.6); }
    box(ctx, x - 22, y + 5, 44, 32, 7, CANDY.cream, 2); box(ctx, x - w / 2, y, w, 10, 5, EARTH.stone, 1.8); eye(ctx, x - 8, y + 20, 5.5, way); eye(ctx, x + 8, y + 20, 5.5, way); smile(ctx, x, y + 25, 6);
    line(ctx, [[x, y + 37], [x, y + 48]], EARTH.stone, 3); ball(ctx, x, y + 51, 5, Math.sin(t * 5) > 0 ? CANDY.cherry : shade(CANDY.cherry, 0.3), { line: 1 });
  }
}
/** A cannon to hop into: it puffs you up to the shelf. (x, y): the floor. */
export function cannon(ctx, x, y, t) {
  for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i / 6) % 1; ctx.globalAlpha = (1 - k) * 0.55; ball(ctx, x + Math.sin(i * 9 + t) * 12 * (1 + k), y - 50 - k * 190, 7 + k * 9, WHITE, { glossy: false, line: 0 }); } ctx.globalAlpha = 1;
  poly(ctx, [[x - 24, y - 52], [x + 24, y - 52], [x + 18, y - 4], [x - 18, y - 4]], CANDY.blueberry, 2.2); for (const q of [-38, -22]) line(ctx, [[x - 20, y + q], [x + 20, y + q]], CANDY.lemon, 5); box(ctx, x - 28, y - 58, 56, 11, 5, CANDY.cherry, 2);
  for (const d of [-20, 20]) { ball(ctx, x + d, y - 10, 11, CANDY.tangerine, { glossy: false, line: 2 }); ball(ctx, x + d, y - 10, 4, CANDY.cream, { glossy: false, line: 1 }); }
}
/** A big bouncy ball. squash: 1 just after a bounce. */
export function bigBall(ctx, x, y, t, squash, i) {
  const c = [CANDY.cherry, CANDY.sky, CANDY.lemon][i % 3]; ctx.save(); ctx.translate(x, y); ctx.scale(1 + squash * 0.22, 1 - squash * 0.3);
  ball(ctx, 0, -23, 23, c, { line: 2.2 }); ctx.beginPath(); ctx.ellipse(0, -23, 9, 22, 0.5, 0, TAU); ctx.fillStyle = WHITE; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1; ball(ctx, 7, -41, 4, WHITE, { line: 1 }); ctx.restore();
}

// ---- Clowns ---------------------------------------------------------------------------------------------------------------
const curls = (ctx, x, y, k) => { for (const d of [-1, 1]) for (const [a, b] of [[16, -4], [20, 4], [14, 9]]) ball(ctx, x + d * a * k, y + b * k, 6.5 * k, CANDY.tangerine, { line: 1.1 }); };
const ruff = (ctx, x, y) => { for (let i = 0; i < 6; i++) ball(ctx, x - 18 + i * 7.2, y + (i % 2) * 2, 5.5, [CANDY.sky, CANDY.lemon][i % 2], { glossy: false, line: 1 }); };
/** On the farmer, at his feet. */
export function clown(ctx, p, t) {
  const d = p.dir; ruff(ctx, d * 2, -37); curls(ctx, d * 2, -62, 1); ball(ctx, d * 9, -56, 5.5, CANDY.cherry, { line: 1.3 });
  poly(ctx, [[d * 2 - 9, -78], [d * 2 + 9, -78], [d * 5 + Math.sin(t * 6) * 2, -102]], CANDY.grape, 1.6); ball(ctx, d * 5 + Math.sin(t * 6) * 2, -103, 4.5, CANDY.lemon, { line: 1 });
}
/** One hanging up, ready to wear. */
export function clownPeg(ctx, x, y, t, worn) {
  box(ctx, x - 26, y - 96, 52, 9, 4, EARTH.bark, 1.4); ball(ctx, x, y - 90, 4.5, CANDY.gold, { line: 1 }); if (worn) return;
  const j = Math.sin(t * 1.6 + x) * 2; poly(ctx, [[x + j - 9, y - 62], [x + j + 9, y - 62], [x + j, y - 84]], CANDY.grape, 1.6); ball(ctx, x + j, y - 85, 4, CANDY.lemon, { line: 1 }); curls(ctx, x + j, y - 50, 1); ball(ctx, x + j, y - 46, 7, CANDY.cherry, { line: 1.4 }); ruff(ctx, x + j, y - 28);
}

// ---- On the walls ---------------------------------------------------------------------------------------------------------
const PAL = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape], BONE = mix(CANDY.cream, WHITE, 0.4);
export const THINGS = {
  dino: [
    (ctx, x, y, top, t, i) => { const wy = y - 88; oval(ctx, x, wy, 27, 19, BONE, { glossy: false, line: 2 }); box(ctx, x + 8, wy + 4, 34, 13, 5, BONE, 2); oval(ctx, x - 5, wy - 3, 6, 7, shade(BONE, 0.55), { glossy: false, line: 0 }); for (let k = 0; k < 4; k++) poly(ctx, [[x + 13 + k * 7, wy + 16], [x + 19 + k * 7, wy + 16], [x + 16 + k * 7, wy + 23]], WHITE, 1); },
    (ctx, x, y, top, t, i) => { for (let k = 0; k < 3; k++) { const ex = x - 26 + k * 26, c = PAL[(i + k) % 6]; oval(ctx, ex, y - 19, 12, 17, mix(c, WHITE, 0.4), { line: 1.7 }); for (const [a, b] of [[-4, -26], [4, -18], [-3, -11]]) ball(ctx, ex + a, y + b, 2.6, c, { line: 0 }); } },
    (ctx, x, y, top) => { for (let k = 0; k < 4; k++) { const fx = x - 42 + k * 28, fy = y - 64 - (k % 2) * 26; oval(ctx, fx, fy, 9, 7, shade(CANDY.caramel, 0.35), { glossy: false, line: 0 }); for (const d of [-7, 0, 7]) oval(ctx, fx + d, fy - 11 + Math.abs(d) * 0.3, 3, 5, shade(CANDY.caramel, 0.35), { glossy: false, line: 0 }); } },
    (ctx, x, y, top, t, i) => { for (let k = -2; k <= 2; k++) { ctx.strokeStyle = EARTH.grass; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + k * 10, y - 46, x + k * 24 + Math.sin(t + i + k) * 2, y - 46 + Math.abs(k) * 11); ctx.stroke(); } },
  ],
  circus: [
    (ctx, x, y, top, t, i) => { line(ctx, [[x - 88, top + 4], [x, top + 26], [x + 88, top + 4]], CANDY.cream, 2); for (let k = 0; k < 7; k++) { const q = k / 6, fx = x - 78 + q * 156, fy = top + 7 + Math.sin(q * Math.PI) * 15; poly(ctx, [[fx - 9, fy], [fx + 9, fy], [fx, fy + 20]], PAL[(k + i) % 6], 1.3); } },
    (ctx, x, y, top, t, i) => { const c = PAL[i % 6]; poly(ctx, [[x - 32, y], [x - 26, y - 34], [x + 26, y - 34], [x + 32, y]], c, 2); oval(ctx, x, y - 34, 26, 6, CANDY.cream, { glossy: false, line: 1.6 }); for (const d of [-16, 0, 16]) poly(ctx, [[x + d, y - 25], [x + d + 6, y - 16], [x + d, y - 7], [x + d - 6, y - 16]], CANDY.cream, 1); },
    (ctx, x, y, top, t, i) => { for (let k = 0; k < 3; k++) { const q = t * 1.3 + (k * TAU) / 3 + i; ball(ctx, x + Math.cos(q) * 26, y - 92 + Math.sin(q) * 24, 8, PAL[(k * 2 + i) % 6], { line: 1.4 }); } },
    (ctx, x, y, top, t, i) => { box(ctx, x - 22, y - 46, 44, 46, 4, CANDY.cherry, 2); for (const d of [-11, 11]) box(ctx, x + d - 4, y - 45, 8, 44, 1, WHITE, 0); for (let k = 0; k < 7; k++) ball(ctx, x - 20 + k * 6.7, y - 50 - hash(i, k) * 10, 7, mix(CANDY.lemon, WHITE, 0.55), { glossy: false, line: 1.1 }); },
  ],
  base: [
    (ctx, x, y, top, t, i) => { const wy = y - 88; ball(ctx, x, wy, 29, EARTH.stone, { glossy: false, line: 2.2 }); ball(ctx, x, wy, 22, CANDY.blackberry, { glossy: false, line: 1.5 }); ball(ctx, x + 6, wy - 5, 9, [CANDY.sky, CANDY.tangerine, CANDY.mint][i % 3], { line: 1.2 }); for (const [a, b] of [[-12, -9], [-9, 9], [13, 10]]) ball(ctx, x + a, wy + b, 1.7, WHITE, { line: 0 }); },
    (ctx, x, y, top, t, i) => { box(ctx, x - 38, y - 52, 76, 52, 6, mix(EARTH.stone, WHITE, 0.4), 2); box(ctx, x - 30, y - 45, 60, 20, 3, CANDY.blueberry, 1.3); line(ctx, Array.from({ length: 9 }, (_, k) => [x - 26 + k * 6.5, y - 35 + Math.sin(t * 3 + k + i) * 5]), CANDY.mint, 2); for (let k = 0; k < 5; k++) ball(ctx, x - 24 + k * 12, y - 13, 4, Math.sin(t * 2.5 + k * 2 + i) > 0 ? PAL[k] : shade(PAL[k], 0.35), { line: 1 }); },
    (ctx, x, y, top, t, i) => { const c = PAL[(i * 2) % 6]; poly(ctx, [[x - 15, y - 14], [x - 28, y], [x + 28, y], [x + 15, y - 14]], c, 2); ctx.beginPath(); ctx.moveTo(x - 16, y - 12); ctx.bezierCurveTo(x - 20, y - 56, x - 8, y - 74, x, y - 84); ctx.bezierCurveTo(x + 8, y - 74, x + 20, y - 56, x + 16, y - 12); ctx.closePath(); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, 2); ball(ctx, x, y - 48, 8, CANDY.sky, { line: 1.6 }); },
    (ctx, x, y) => { oval(ctx, x, y - 22, 20, 21, WHITE, { line: 2 }); ball(ctx, x, y - 52, 18, WHITE, { line: 2 }); oval(ctx, x + 2, y - 52, 12, 10, CANDY.blueberry, { line: 1.4 }); box(ctx, x - 9, y - 30, 18, 12, 3, EARTH.stone, 1.2); for (const d of [-4, 4]) ball(ctx, x + d, y - 24, 2.3, d < 0 ? CANDY.cherry : CANDY.mint, { line: 0 }); },
  ],
  nursery: [
    (ctx, x, y, top, t, i) => { for (const [a, b, k] of [[-20, 0, 0], [14, 0, 1], [-4, -32, 2]]) { const c = PAL[(i + k * 2) % 6]; box(ctx, x + a - 16, y - 32 + b, 32, 32, 5, c, 1.8); ctx.font = '800 20px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = WHITE; ctx.fillText('ABC'[k], x + a, y - 9 + b); } },
    (ctx, x, y, top, t, i) => { line(ctx, [[x, top], [x, top + 22]], CANDY.cream, 2); line(ctx, [[x - 34, top + 22], [x + 34, top + 22]], EARTH.bark, 4); for (let k = 0; k < 3; k++) { const mx = x - 32 + k * 32, l = 16 + (k % 2) * 12; line(ctx, [[mx, top + 22], [mx + Math.sin(t + k) * 3, top + 22 + l]], CANDY.cream, 1.6); ball(ctx, mx + Math.sin(t + k) * 3, top + 30 + l, 9, PAL[(i + k * 2) % 6], { line: 1.5 }); } },
    (ctx, x, y, top, t, i) => { const c = CANDY.lemon, r = Math.sin(t * 1.5 + i) * 2; oval(ctx, x - 4, y - 17 + r * 0.2, 25, 16, c, { line: 2 }); ball(ctx, x + 14, y - 40 + r, 14, c, { line: 2 }); poly(ctx, [[x + 25, y - 43 + r], [x + 39, y - 38 + r], [x + 25, y - 34 + r]], CANDY.tangerine, 1.4); ball(ctx, x + 17, y - 44 + r, 2.4, INK, { line: 0 }); },
    (ctx, x, y, top, t, i) => { const wy = y - 84, c = PAL[(i + 3) % 6]; for (let k = 0; k < 9; k++) { const q = (k / 9) * TAU; ball(ctx, x + Math.cos(q) * 22, wy + Math.sin(q) * 22, 8, mix(c, WHITE, 0.3), { glossy: false, line: 1.3 }); } ball(ctx, x, wy, 17, CANDY.cream, { glossy: false, line: 1.5 }); for (const d of [-5, 5]) ball(ctx, x + d, wy - 3, 2, INK, { line: 0 }); smile(ctx, x, wy, 6); },
  ],
};
