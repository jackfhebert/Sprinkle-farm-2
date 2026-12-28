// Drawing for the Toybox Coup's adventure levels (windmaps.js): the dollhouse,
// the cuckoo clock, the kitten's yarn and the workbench. T units to a tile, like nestsea.js.
import * as N from './nest.js';
import * as W from './nestwind.js';
import { gear, key, toyBody } from './toyart.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, gloss, hash, litFill, mix, outline, oval, poly, rrect, shade, shadow, sparkle } from '../art/kit.js';
import { drawFarmer } from '../art/characters.js';

const TAU = Math.PI * 2, T = 48, WHITE = '#ffffff', INK = CANDY.licorice, BRASS = mix(CANDY.gold, CANDY.toffee, 0.25), WOOD = mix(EARTH.bark, CANDY.peanut, 0.4), FUR = mix(CANDY.caramel, CANDY.peanut, 0.4);
const YARN = { red: CANDY.cherry, blue: CANDY.blueberry, green: CANDY.mint };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, edge = 1.5) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const arc = (ctx, x, y, r, a, b, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r, a, b); ctx.stroke(); };
const dot = (ctx, x, y, r, c) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c; ctx.fill(); };
const words = (ctx, text, x, y, n, c, edge) => { ctx.font = `800 ${n}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = n * 0.2; ctx.strokeText(text, x, y); } ctx.fillStyle = c; ctx.fillText(text, x, y); };
const button = (ctx, x, y, r, c, flat = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, flat); ball(ctx, 0, 0, r, c, { line: 2 }); arc(ctx, 0, 0, r * 0.74, 0, TAU, shade(c, 0.22), r * 0.09); for (const a of [0.8, 2.4, 3.9, 5.5]) dot(ctx, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, r * 0.12, shade(c, 0.5)); ctx.restore(); };

export const WALLS = { doll: mix(CANDY.bubblegum, CANDY.blackberry, 0.42), clock: mix(EARTH.bark, CANDY.licorice, 0.42), yarn: mix(CANDY.grape, CANDY.blackberry, 0.45), bench: mix(EARTH.bark, CANDY.blackberry, 0.3) };
export const OUTSIDE = {
  doll: [mix(CANDY.mint, CANDY.sky, 0.4), mix(CANDY.mint, CANDY.blackberry, 0.45), WHITE], clock: [mix(EARTH.bark, CANDY.caramel, 0.4), mix(EARTH.bark, CANDY.licorice, 0.35), BRASS],
  yarn: [mix(CANDY.strawberry, CANDY.grape, 0.35), mix(CANDY.grape, CANDY.blackberry, 0.4), CANDY.bubblegum], bench: [mix(EARTH.bark, CANDY.peanut, 0.4), mix(EARTH.bark, CANDY.licorice, 0.3), CANDY.caramel],
};
/** What you hide in, in each place. */
export const HIDE = { doll: 'a big button', clock: 'a bell', yarn: 'a ball of wool', bench: 'a thimble' };

// ---- Whoever's about ---------------------------------------------------------------------------------
function teddy(ctx, t, awake) {
  const c = FUR, breathe = Math.sin(t * 1.6) * 1.2;
  for (const d of [-1, 1]) { oval(ctx, d * 17, -8, 13, 10, c, { line: 1.8 }); oval(ctx, d * 19, -8, 6, 6, CANDY.vanilla, { glossy: false, line: 0.8 }); }
  oval(ctx, 0, -20, 22, 21 + breathe, c, { line: 2 }); oval(ctx, 0, -17, 13, 13 + breathe, CANDY.vanilla, { glossy: false, line: 0.9 });
  for (const d of [-1, 1]) { ball(ctx, d * 14, -59, 7, c, { line: 1.7 }); ball(ctx, d * 14, -59, 3.4, CANDY.bubblegum, { glossy: false, line: 0.5 }); }
  ball(ctx, 0, -47, 19, c, { line: 2 }); oval(ctx, 1, -41, 9, 7, CANDY.vanilla, { glossy: false, line: 0.9 }); oval(ctx, 1, -45, 4, 3, INK, { line: 0.4 }); arc(ctx, 1, -41, 3.5, 0.3, Math.PI - 0.3, INK, 1.8);
  for (const d of [-7, 8]) if (awake) dot(ctx, d, -51, 2.8, INK); else arc(ctx, d, -52, 3.4, 0.2, Math.PI - 0.2, INK, 2);
  for (const d of [-1, 1]) oval(ctx, d * 18, -28, 7, 11, c, { rot: d * -0.5, line: 1.6 });
  poly(ctx, [[-2, -30], [-13, -36], [-13, -24]], CANDY.cherry, 1.2); poly(ctx, [[2, -30], [13, -36], [13, -24]], CANDY.cherry, 1.2); ball(ctx, 0, -30, 3.4, CANDY.cherry, { line: 0.9 });
}
/** Marching toys that run down, guards that don't, and bears fast asleep. */
export function watcher(ctx, a, t, look) {
  const still = a.st === 'sleep' || ['dizzy', 'gummed', 'dance'].includes(a.st) || a.still;
  shadow(ctx, 0, -1, 28, 6, 0.3);
  if (a.kind === 'sleeper') { ctx.save(); ctx.scale(a.dir, 1); teddy(ctx, t + a.id, a.st !== 'sleep'); ctx.restore(); return; }
  const kind = a.kind === 'guard' ? (look === 'clock' || look === 'bench' ? 'tinbee' : 'tank') : look === 'doll' ? 'marcher' : look === 'bench' ? 'architect' : 'mouse', k = kind === 'mouse' ? 2.3 : 1.95, bob = still ? 0 : Math.abs(Math.sin(a.gait * 0.7)) * 3;
  ctx.save(); ctx.translate(0, -14 * k - bob); ctx.scale(k * a.dir, k);
  if (kind === 'marcher' || kind === 'architect') key(ctx, -13, -1, a.still ? 0.5 : a.gait * 1.5 + t, 1.3);
  toyBody(ctx, kind, still ? 0 : a.gait * 0.35 + t * 0.2, { still: a.still }); ctx.restore();
  if (a.still) { words(ctx, 'click...', 0, -80, 17, CANDY.cream, INK); }
}
/** The kitten, on her cushion. She only wants to play. */
export function kitten(ctx, s, t) {
  const q = s.queen, x = q.x * T, y = q.y * T, open = q.awake > 0, looks = open && q.awake < N.QUEEN_LOOK, c = WHITE, puff = Math.sin(t * 1.4) * 3, wag = Math.sin(t * (open ? 5 : 1.3)) * 18;
  shadow(ctx, x, y - 2, 175, 14, 0.35); oval(ctx, x, y - 20, 176, 26, CANDY.strawberry, { line: 2.4 }); for (const d of [-150, 150]) ball(ctx, x + d, y - 24, 8, CANDY.gold, { line: 1.3 });
  line(ctx, [[x + 100, y - 50], [x + 158, y - 64], [x + 172, y - 100 + wag * 0.4], [x + 158, y - 124 + wag]], shade(c, 0.35), 25); line(ctx, [[x + 100, y - 50], [x + 158, y - 64], [x + 172, y - 100 + wag * 0.4], [x + 158, y - 124 + wag]], c, 20); dot(ctx, x + 158, y - 124 + wag, 10, CANDY.bubblegum);
  oval(ctx, x + 34, y - 72 - puff, 98, 54 + puff, c, { line: 2.6 });
  for (const [dx, dy, col] of [[20, -98, CANDY.sky], [72, -80, CANDY.strawberry], [44, -58, CANDY.sky], [92, -56, CANDY.lemon]]) { for (let i = 0; i < 5; i++) dot(ctx, x + dx + Math.cos(i * TAU / 5) * 8, y + dy + Math.sin(i * TAU / 5) * 8, 6, col); dot(ctx, x + dx, y + dy, 4.5, CANDY.gold); }
  const hx = x - 78, hy = y - (open ? 104 : 72);
  for (const d of [-1, 1]) { poly(ctx, [[hx + d * 14, hy - 36], [hx + d * 40, hy - 68], [hx + d * 47, hy - 14]], c, 2.4); poly(ctx, [[hx + d * 23, hy - 36], [hx + d * 37, hy - 54], [hx + d * 40, hy - 24]], CANDY.bubblegum, 0.8); }
  oval(ctx, hx, hy, 50, 43, c, { line: 2.6 });
  for (const d of [-1, 1]) {
    const ex = hx + d * 20, ey = hy - 2;
    if (open) { oval(ctx, ex, ey, 11, looks ? 13 : 6, CANDY.mint, { line: 1.4 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex + Math.max(-4, Math.min(4, s.me.x - q.x)), ey, 4.4, looks ? 10 : 4, 0, 0, TAU); ctx.fill(); } else arc(ctx, ex, ey - 3, 9, 0.25, Math.PI - 0.25, INK, 3.2);
    dot(ctx, hx + d * 33, hy + 14, 7, rgba(CANDY.bubblegum, 0.7)); for (const k of [-4, 4]) line(ctx, [[hx + d * 30, hy + 9 + k * 0.6], [hx + d * 60, hy + 6 + k * 2]], shade(c, 0.4), 1.8);
  }
  poly(ctx, [[hx - 5, hy + 9], [hx + 5, hy + 9], [hx, hy + 15]], CANDY.strawberry, 1); for (const d of [-1, 1]) arc(ctx, hx + d * 6, hy + 15, 6, d > 0 ? 0.4 : 0.1, Math.PI - (d > 0 ? 0.1 : 0.4), INK, 2.2);
  for (const d of [-32, 14]) oval(ctx, x - 78 + d, y - 24, 21, 13, c, { line: 2 });
  if (!open) for (let i = 0; i < 3; i++) { const z = (t * 0.32 + i / 3) % 1; ctx.globalAlpha = Math.sin(z * Math.PI); words(ctx, i % 2 ? 'purr' : 'z', hx - 30 + Math.sin(z * 6) * 10, hy - 60 - z * 70, 20 + z * 14, CANDY.cream, INK); ctx.globalAlpha = 1; }
  if (!open && q.stir > 0.02) { box(ctx, hx - 42, hy - 98, 84, 14, 7, INK, 1); rrect(ctx, hx - 39, hy - 95, 78 * q.stir, 8, 4); ctx.fillStyle = q.stir > 0.6 ? CANDY.cherry : CANDY.lemon; ctx.fill(); }
  if (open) words(ctx, looks ? 'PLAY WITH ME?' : 'Mew?', hx, hy - 82, 27, CANDY.cream, INK);
}

// ---- Things to hide in and stand on ---------------------------------------------------------------------
export function hideout(ctx, look, x, y, i, front) {
  if (!front) shadow(ctx, x, y - 1, 38, 7, 0.3);
  if (look === 'doll') { button(ctx, x, y - 35, 36, [CANDY.mint, CANDY.grape, CANDY.tangerine][i % 3]); return; }
  if (look === 'clock') { ctx.beginPath(); ctx.moveTo(x - 40, y); ctx.quadraticCurveTo(x - 28, y - 14, x - 26, y - 42); ctx.quadraticCurveTo(x - 22, y - 70, x, y - 70); ctx.quadraticCurveTo(x + 22, y - 70, x + 26, y - 42); ctx.quadraticCurveTo(x + 28, y - 14, x + 40, y); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 10, y - 46, 44, BRASS); ctx.fill(); outline(ctx, BRASS, 2.2); line(ctx, [[x - 30, y - 12], [x + 30, y - 12]], shade(BRASS, 0.3), 3); ball(ctx, x, y - 75, 6, BRASS, { line: 1.4 }); gloss(ctx, x - 12, y - 48, 15, 0.7); return; }
  if (look === 'yarn') { wool(ctx, x, y - 35, 36, [CANDY.tangerine, CANDY.sky, CANDY.lime][i % 3], i); return; }
  const c = EARTH.stone; poly(ctx, [[x - 36, y], [x - 25, y - 62], [x + 25, y - 62], [x + 36, y]], c, 2.2); oval(ctx, x, y - 62, 25, 9, c, { line: 2 }); for (let r = 0; r < 4; r++) for (let k = -2 - (r > 1 ? 1 : 0); k <= 2; k++) dot(ctx, x + k * 10 + (r % 2) * 5, y - 50 + r * 12, 2.8, shade(c, 0.28)); box(ctx, x - 39, y - 8, 78, 8, 4, c, 1.6);
}
/** A ball of yarn. */
export function wool(ctx, x, y, r, c, a = 0) {
  ball(ctx, x, y, r, c, { line: 2 }); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * 0.95, 0, TAU); ctx.clip(); ctx.translate(x, y); ctx.rotate(a);
  for (const [q, k] of [[0.2, 1], [1.3, 0.9], [2.4, 1.05]]) { ctx.save(); ctx.rotate(q); for (let i = -2; i <= 2; i++) { ctx.strokeStyle = i % 2 ? shade(c, 0.22) : shade(c, -0.25); ctx.lineWidth = r * 0.09; ctx.beginPath(); ctx.arc(i * r * 0.22, -r * 1.2 * k, r * 1.35, 0.9, Math.PI - 0.9); ctx.stroke(); } ctx.restore(); } ctx.restore();
}
export function shelf(ctx, look, x, y, w, i) {
  const px = x * T, py = y * T, wide = w * T;
  if (look === 'yarn') { const c = [CANDY.sky, CANDY.lemon, CANDY.bubblegum][i % 3]; line(ctx, [[px + 5, py + 5], [px + wide - 6, py + 5]], shade(c, 0.45), 14); line(ctx, [[px + 5, py + 5], [px + wide - 6, py + 5]], c, 10); line(ctx, [[px + 9, py + 2], [px + wide - 12, py + 2]], rgba(WHITE, 0.6), 2.4); ball(ctx, px + wide - 5, py + 6, 10, c, { line: 1.6 }); return; } // (a knitting needle)
  if (look === 'bench') { box(ctx, px + 1, py - 2, wide - 2, 15, 2, CANDY.lemon, 1.8); for (let k = 1; k < w * 4; k++) line(ctx, [[px + k * 12, py - 1], [px + k * 12, py + (k % 4 ? 4 : 8)]], INK, 1.3); return; }
  if (look === 'clock') { box(ctx, px + 1, py - 2, wide - 2, 14, 3, WOOD, 1.8); line(ctx, [[px + 6, py + 5], [px + wide - 6, py + 5]], BRASS, 3); for (let k = 0; k <= w; k++) ball(ctx, Math.max(px + 7, Math.min(px + wide - 7, px + k * T)), py + 5, 3.8, BRASS, { line: 0.9 }); return; }
  box(ctx, px + 1, py - 2, wide - 2, 13, 5, CANDY.vanilla, 1.8); for (let k = 0; k < w * 3; k++) { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(px + 9 + k * 16, py + 11, 7, 0, Math.PI); ctx.fill(); arc(ctx, px + 9 + k * 16, py + 11, 7, 0, Math.PI, shade(CANDY.bubblegum, 0.1), 1.5); } // (a doily)
  if (i % 3 === 0) for (const d of [-1, 1]) line(ctx, [[px + wide / 2 + d * (wide / 2 - 9), py + 12], [px + wide / 2 + d * (wide / 2 - 9), py + 40]], shade(CANDY.vanilla, 0.2), 6);
}
/** Ways up: a tiny spiral staircase, a strand of wool, a pencil, or the pips on a playing card. */
export function ladder(ctx, look, x, top, bottom, t, kind = '') {
  const mx = (x + 0.5) * T, y0 = top * T, y1 = bottom * T;
  if (look === 'yarn') { const c = SPRINKLES[x % SPRINKLES.length], sway = (y) => mx + Math.sin(y * 0.03 + t) * 3; for (const [col, w] of [[shade(c, 0.4), 12], [c, 8]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); for (let y = y0; y <= y1 - 8; y += 12) ctx.lineTo(sway(y), y); ctx.stroke(); } for (let y = y0 + 6; y < y1 - 12; y += 13) line(ctx, [[sway(y) - 4, y + 4], [sway(y) + 4, y - 3]], shade(c, 0.25), 2); return; }
  if (kind === 'queen' || kind === 'jack') { // (a giant card, standing up)
    const c = kind === 'queen' ? CANDY.cherry : INK; box(ctx, mx - 44, y0 - 4, 88, y1 - y0 + 4, 12, CANDY.cream, 2.6); rrect(ctx, mx - 36, y0 + 6, 72, y1 - y0 - 18, 8); ctx.strokeStyle = rgba(c, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
    for (let y = y0 + 46, i = 0; y < y1 - 20; y += 60, i++) kind === 'queen' ? heart(ctx, mx + (i % 2 ? 12 : -12), y, 17, c) : spade(ctx, mx + (i % 2 ? 12 : -12), y, 17, c); words(ctx, kind === 'queen' ? 'Q' : 'J', mx - 25, y0 + 32, 25, c); return;
  }
  if (look === 'bench') { box(ctx, mx - 15, y0 + 4, 30, y1 - y0 - 46, 3, CANDY.lemon, 2.2); for (const d of [-5, 5]) line(ctx, [[mx + d, y0 + 10], [mx + d, y1 - 46]], shade(CANDY.lemon, 0.2), 2); poly(ctx, [[mx - 15, y1 - 43], [mx + 15, y1 - 43], [mx, y1 - 3]], CANDY.vanilla, 2); poly(ctx, [[mx - 5, y1 - 16], [mx + 5, y1 - 16], [mx, y1 - 3]], INK, 1); box(ctx, mx - 16, y0 - 8, 32, 14, 4, CANDY.bubblegum, 1.8); for (let y = y0 + 26; y < y1 - 50; y += 26) line(ctx, [[mx - 19, y], [mx + 19, y]], CANDY.cherry, 5); return; }
  // Little steps, round and round a pole.
  line(ctx, [[mx, y0 - 30], [mx, y1]], shade(CANDY.bubblegum, 0.4), 11); line(ctx, [[mx, y0 - 30], [mx, y1]], CANDY.bubblegum, 7);
  for (let y = y1 - 8, i = 0; y > y0; y -= 15, i++) { const w = Math.cos(i * 0.62) * 36; box(ctx, Math.min(mx, mx + w), y - 4, Math.max(7, Math.abs(w)), 7, 3, Math.sin(i * 0.62) > 0 ? CANDY.vanilla : shade(CANDY.vanilla, 0.28), 1.3); }
  ball(ctx, mx, y0 - 32, 8, CANDY.gold, { line: 1.4 }); box(ctx, x * T + 1, y0 - 2, T - 2, 9, 4, CANDY.vanilla, 1.4);
}
const heart = (ctx, x, y, r, c) => { ctx.beginPath(); ctx.moveTo(x, y + r); ctx.bezierCurveTo(x - r * 1.7, y - r * 0.3, x - r * 0.8, y - r * 1.4, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.7, y - r * 0.3, x, y + r); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
const spade = (ctx, x, y, r, c) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, -1); heart(ctx, 0, 0, r, c); ctx.restore(); poly(ctx, [[x, y + r * 0.2], [x - r * 0.5, y + r * 1.2], [x + r * 0.5, y + r * 1.2]], c, 0.5); };

// ---- Cranks, cards, yarn, belts and birds -----------------------------------------------------------------
/** Everything behind the farmer: what you can make, what you've made, belts, and the big gears. */
export function things(ctx, s, t, sees) {
  const m = s.map;
  for (const [x, y, w, v] of m.belts ?? []) {
    const x0 = x * T, x1 = (x + w) * T, yy = y * T; box(ctx, x0 - 4, yy - 3, x1 - x0 + 8, 17, 8, shade(EARTH.stone, 0.35), 2); ctx.save(); ctx.setLineDash([14, 14]); ctx.lineDashOffset = -v * T * s.clock; line(ctx, [[x0 + 4, yy], [x1 - 4, yy]], CANDY.lemon, 4); ctx.restore();
    for (let k = x0 + 20; k < x1; k += 62) { gear(ctx, k, yy + 11, 11, s.clock * v * 1.6, BRASS); const d = Math.sign(v), a = ((s.clock * v * T) % 62 + 62) % 62; if (k + a < x1 - 10) poly(ctx, [[k + a - d * 7, yy - 15], [k + a - d * 7, yy - 5], [k + a + d * 5, yy - 10]], CANDY.lemon, 1.2); }
  }
  for (const [x, y, w] of m.wool ?? []) for (let i = 0; i < w * 2; i++) { const c = [CANDY.bubblegum, CANDY.sky, CANDY.lemon][Math.floor(i / 2) % 3]; ball(ctx, x * T + 12 + i * 24, y * T + 7, 14, c, { line: 1.7 }); arc(ctx, x * T + 12 + i * 24, y * T + 9, 8, Math.PI * 1.1, Math.PI * 1.9, shade(c, 0.25), 2); }
  for (const q of m.spans ?? []) {
    const on = s.made[q.kind], k = on ? Math.min(1, (s.t - (s.madeAt[q.kind] ?? -9)) * 1.6) : 0;
    if (q.shelf) {
      const [x, y, w] = q.shelf, c = YARN[q.kind] ?? CANDY.gold, from = m.balls?.find((b) => b.kind === q.kind), back = from && from.to < from.x;
      if (on) { const n = Math.round(w * 2 * k); for (let i = 0; i < n; i++) { const j = back ? w * 2 - 1 - i : i; oval(ctx, x * T + 12 + j * 24, y * T + 7 + Math.sin(j / (w * 2) * Math.PI) * 4, 14, 9, j % 2 ? c : shade(c, -0.2), { line: 1.6 }); } } else { ctx.save(); ctx.setLineDash([6, 12]); line(ctx, [[x * T + 10, y * T + 6], [(x + w) * T - 10, y * T + 6]], rgba(c, 0.6), 4); ctx.restore(); }
    } else { const [x, top, bottom] = q.rope; if (on) { ctx.save(); if (k < 1) { ctx.beginPath(); ctx.rect((x - 2) * T, bottom * T - (bottom - top + 1) * T * k, 5 * T, (bottom - top + 1) * T * k); ctx.clip(); } ladder(ctx, m.look === 'doll' ? 'doll' : 'bench', x, top, bottom, t, q.kind); ctx.restore(); } else if (sees(x, bottom)) { ctx.save(); ctx.setLineDash([5, 12]); line(ctx, [[(x + 0.5) * T, top * T + 12], [(x + 0.5) * T, bottom * T - 12]], rgba(CANDY.cream, 0.4), 4); ctx.restore(); } }
  }
  for (const c of m.cranks ?? []) if (sees(c.x, c.y)) {
    const x = c.x * T, y = c.y * T, on = s.made[c.kind], got = s.keys.find((q) => q.kind === c.key).got; box(ctx, x - 24, y - 44, 48, 44, 7, CANDY.berryRed, 2.2); gear(ctx, x, y - 22, 14, on ? t * 2 : 0.2, BRASS);
    if (on || got) key(ctx, x, y - 50, on ? t * 5 : 0.4, 2.2); else { dot(ctx, x, y - 48, 6, INK); words(ctx, '?', x, y - 62 + Math.sin(t * 4) * 3, 26, CANDY.lemon, INK); }
  }
  for (const c of m.cards ?? []) if (!s.made[c.kind] && sees(c.x + 2, c.y)) { const x = c.x * T, y = c.y * T, w = c.w * T; poly(ctx, [[x + 4, y + 1], [x + 18, y - 11], [x + w - 4, y - 11], [x + w - 18, y + 1]], CANDY.cream, 2.2); (c.kind === 'queen' ? heart : spade)(ctx, x + w / 2, y - 5, 6, c.kind === 'queen' ? CANDY.cherry : INK); words(ctx, 'BOING HERE', x + w / 2, y - 40 + Math.sin(t * 4) * 4, 17, CANDY.lemon, INK); }
  (m.balls ?? []).forEach((b, i) => { if (s.made[b.kind]) return; const x = s.balls[i] * T, y = b.y * T; shadow(ctx, x, y - 1, 40, 7, 0.3); wool(ctx, x, y - 42, 42, YARN[b.kind], (s.balls[i] - b.x) / W.BALL); const d = Math.sign(b.to - b.x), q = Math.sin(t * 5) * 4; if (Math.abs(s.me.x - s.balls[i]) < 7) poly(ctx, [[x + d * (56 + q), y - 54], [x + d * (56 + q), y - 30], [x + d * (74 + q), y - 42]], CANDY.lemon, 1.8); });
  for (const q of m.birds ?? []) {
    const [bx, by, dir] = q; if (!sees(bx, by)) continue; const x = bx * T, y = by * T - 58, k = W.birdOut(s, q), soon = (s.clock + (q[3] ?? 0)) % W.CHIME > W.CHIME - 0.8;
    box(ctx, x - 25, y - 32, 50, 58, 6, WOOD, 2.2); poly(ctx, [[x - 33, y - 28], [x, y - 60], [x + 33, y - 28]], CANDY.cherry, 2); ball(ctx, x, y, 17, INK, { glossy: false, line: 1.4 });
    if (soon) words(ctx, 'DUCK!', x + dir * 30, y - 62, 22, CANDY.lemon, INK);
    if (k > 0) { const ex = x + dir * W.BEAK * T * k; line(ctx, Array.from({ length: 13 }, (_, i) => [x + (ex - x) * i / 12, y + 5 + (i % 2 ? 6 : -6)]), EARTH.stone, 4); ctx.save(); ctx.translate(ex, y); ctx.scale(dir, 1); oval(ctx, 0, 0, 19, 15, CANDY.sky, { line: 2 }); poly(ctx, [[15, -7], [34, 0], [15, 6]], CANDY.tangerine, 1.6); dot(ctx, 7, -5, 4, WHITE); dot(ctx, 8.5, -5, 2.2, INK); poly(ctx, [[-4, -13], [-12, -26], [6, -16]], CANDY.cherry, 1.3); ctx.restore(); words(ctx, 'CUCKOO!', ex, y - 34, 20, CANDY.cream, INK); }
  }
}
/** Something soft to bounce on: a pincushion (its pins are round the back). */
export function cushion(ctx, x, y, t, squash) { const h = 40 * (1 - squash * 0.4), c = CANDY.cherry; shadow(ctx, x, y - 1, 40, 7, 0.3); for (const [d, k] of [[-22, CANDY.sky], [-8, CANDY.lemon], [9, CANDY.mint], [23, CANDY.grape]]) { line(ctx, [[x + d * 0.8, y - h * 0.7], [x + d * 1.25, y - h - 13]], EARTH.stone, 2.4); ball(ctx, x + d * 1.25, y - h - 15, 4.5, k, { line: 1 }); } oval(ctx, x, y - h / 2, 40, h / 2, c, { line: 2.4 }); for (const d of [-0.6, 0, 0.6]) { ctx.strokeStyle = shade(c, 0.28); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - h / 2, Math.abs(d) * 40 + 1, h / 2 - 2, 0, d < 0 ? Math.PI / 2 : -Math.PI / 2, d < 0 ? Math.PI * 1.5 : Math.PI / 2); ctx.stroke(); } }
export function rollingWool(ctx, b) { shadow(ctx, b.x * T, b.y * T, 20, 5, 0.25); wool(ctx, b.x * T, b.y * T - 22, 22, SPRINKLES[Math.abs(b.n) % SPRINKLES.length], b.d * 2 * (Math.sign(b.dx) || 1)); }
export function mover(ctx, s, m, x, y, w, t, i) {
  if (m.lift) { // a button, on two threads
    const top = m.lift[0] * T - 100; for (const d of [-0.3, 0.3]) line(ctx, [[m.x * T + d * w, top], [m.x * T + d * w, y]], rgba(CANDY.cream, 0.7), 2.4);
    ctx.save(); ctx.translate(x, y + 7); oval(ctx, 0, 0, w / 2, 11, CANDY.sky, { line: 2.4 }); oval(ctx, 0, -2, w * 0.33, 6, mix(CANDY.sky, WHITE, 0.3), { glossy: false, line: 1.2 }); for (const d of [-8, 8]) oval(ctx, d, -2, 3, 1.8, shade(CANDY.sky, 0.5), { glossy: false, line: 0.3 }); ctx.restore();
    if (s.me.on === i && !s.me.lift) { const at = m.lift.findIndex((q) => Math.abs(q - s.me.y) < 0.3), b = Math.sin(t * 5) * 4; if (at > 0) poly(ctx, [[x + 38, y - 60 + b], [x + 62, y - 60 + b], [x + 50, y - 78 + b]], CANDY.lemon, 1.8); if (at >= 0 && at < m.lift.length - 1) poly(ctx, [[x + 38, y - 44 - b], [x + 62, y - 44 - b], [x + 50, y - 26 - b]], CANDY.lemon, 1.8); }
    return;
  }
  if (m.swing) {
    const [px, py] = m.swing, X = px * T, Y = py * T; line(ctx, [[X, Y], [x, y]], shade(BRASS, 0.4), 10); line(ctx, [[X, Y], [x, y]], BRASS, 6); ball(ctx, X, Y, 13, BRASS, { line: 2 });
    if (m.look === 'lamp') { poly(ctx, [[x - w / 2, y + 44], [x - w * 0.34, y], [x + w * 0.34, y], [x + w / 2, y + 44]], CANDY.mint, 2.4); ball(ctx, x, y + 50, 15, CANDY.lemon, { line: 1.6 }); box(ctx, x - w / 2, y - 3, w, 10, 5, CANDY.mint, 1.8); return; }
    ball(ctx, x, y + 38, 36, BRASS, { line: 2.6 }); arc(ctx, x, y + 38, 26, 0, TAU, shade(BRASS, 0.25), 3); sparkle(ctx, x - 12, y + 24, 12, (t * 0.6) % 1, WHITE); box(ctx, x - w / 2, y - 2, w, 12, 5, WOOD, 2); return;
  }
  if (m.look === 'tooth') { if ((m.phase ?? 0) < 0.25) { const [gx, gy, r] = m.ring; gear(ctx, gx * T, gy * T, r * T * 0.95, s.clock / m.period * TAU, mix(BRASS, WOOD, 0.45)); arc(ctx, gx * T, gy * T, r * T * 0.55, 0, TAU, shade(BRASS, 0.35), 7); } box(ctx, x - w / 2, y - 2, w, 15, 4, BRASS, 2.2); for (const d of [-0.35, 0.35]) ball(ctx, x + d * w, y + 5, 3.4, shade(BRASS, 0.2), { line: 0.8 }); return; }
  if (m.look === 'cuckoo') {
    const on = W.isOut(m, s.clock), left = W.CHIME - s.clock % W.CHIME, shake = on && left < 0.9 ? Math.sin(t * 50) * 2 : 0, c = [CANDY.cherry, CANDY.blueberry][Math.floor(m.chime) % 2];
    box(ctx, x - 26, y + 14, 52, 50, 6, WOOD, 2); poly(ctx, [[x - 32, y + 20], [x, y - 6], [x + 32, y + 20]], shade(c, on ? 0 : 0.4), 1.8); ball(ctx, x, y + 42, 13, INK, { glossy: false, line: 1.2 });
    if (on) { box(ctx, x - w / 2 + shake, y - 2, w, 14, 6, c, 2.2); line(ctx, [[x - w * 0.36 + shake, y + 4], [x + w * 0.36 + shake, y + 4]], shade(c, -0.4), 3); } else { ctx.save(); ctx.setLineDash([6, 9]); rrect(ctx, x - w / 2, y - 2, w, 14, 6); ctx.strokeStyle = rgba(c, left < 0.9 ? 1 : 0.55); ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore(); }
    return;
  }
  // A wind-up car, back and forth along the shelf.
  box(ctx, x - w / 2, y + 8, w, 24, 8, CANDY.cherry, 2.4); box(ctx, x - w / 2 + 4, y - 2, w - 8, 14, 5, CANDY.sky, 2); for (const d of [-0.3, 0.3]) { ball(ctx, x + d * w, y + 34, 12, INK, { line: 1.8 }); ball(ctx, x + d * w, y + 34, 5, CANDY.lemon, { line: 1 }); } key(ctx, x, y + 18, t * 8, 1.6);
}

// ---- What's on the walls -------------------------------------------------------------------------------------------
const flower = (ctx, x, y, r, c) => { for (let i = 0; i < 5; i++) dot(ctx, x + Math.cos(i * TAU / 5) * r, y + Math.sin(i * TAU / 5) * r, r * 0.72, c); dot(ctx, x, y, r * 0.6, CANDY.gold); };
function pane(ctx, x, y, w, h) { box(ctx, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 6, CANDY.vanilla, 2.2); const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, CANDY.sky); g.addColorStop(1, mix(CANDY.lemon, WHITE, 0.4)); ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h / 2, w, h); line(ctx, [[x, y - h / 2], [x, y + h / 2]], CANDY.vanilla, 5); line(ctx, [[x - w / 2, y], [x + w / 2, y]], CANDY.vanilla, 5); for (const d of [-1, 1]) poly(ctx, [[x + d * (w / 2 + 14), y - h / 2 - 10], [x + d * w * 0.16, y - h / 2 - 10], [x + d * (w / 2 + 4), y + h / 2 + 12], [x + d * (w / 2 + 14), y + h / 2 + 12]], CANDY.strawberry, 1.8); }
function dollWalls(ctx, t, seesX) {
  const rooms = [[2, 32, 16, 7, CANDY.sky], [18, 35, 26, 4, CANDY.lemon], [22, 32, 22, 3, CANDY.lemon], [44, 35, 24, 4, CANDY.mint], [48, 32, 20, 3, CANDY.mint], [2, 22, 20, 7, CANDY.bubblegum], [22, 25, 28, 4, CANDY.sky], [26, 22, 20, 3, CANDY.sky], [50, 22, 12, 7, CANDY.gold], [2, 12, 30, 7, CANDY.tangerine], [36, 12, 32, 7, CANDY.grape], [28, 3, 34, 6, CANDY.blueberry]];
  for (const [x, y, w, h, c] of rooms) { ctx.fillStyle = rgba(c, 0.26); ctx.fillRect(x * T, y * T, w * T, h * T); for (let i = 0; i < w; i++) if (seesX(x + i)) { if (i % 2) { ctx.fillStyle = rgba(WHITE, 0.07); ctx.fillRect((x + i) * T, y * T, T, h * T); } else for (let r = 1; r < h; r += 2) { ctx.globalAlpha = 0.4; flower(ctx, (x + i + 0.5) * T, (y + r - (i % 4 ? 0.4 : 0)) * T, 6, c); ctx.globalAlpha = 1; } } }
  for (const [x, y] of [[13, 34.2], [38, 33.8], [64, 34], [8, 24.2], [21, 24], [40, 24.2], [60, 24], [6.5, 14.2], [20, 13.6], [45, 14.2], [63, 14.2]]) if (seesX(x)) pane(ctx, x * T, y * T, 62, 62);
  if (seesX(27)) { box(ctx, 23.4 * T, 37.2 * T, 84, 86, 7, CANDY.cherry, 2.4); for (const d of [0, 1, 2]) dot(ctx, (23.9 + d * 0.5) * T, 37.6 * T, 5, INK); box(ctx, 23.7 * T, 38 * T, 56, 32, 5, INK, 1.6); } // the oven
  if (seesX(30)) { box(ctx, 28.3 * T, 28 * T, 200, 46, 22, WHITE, 2.6); for (let i = 0; i < 9; i++) ball(ctx, (28.6 + i * 0.44) * T, (27.9 + (i % 2) * 0.12) * T, 13, mix(CANDY.sky, WHITE, 0.7), { line: 1.1 }); line(ctx, [[32.2 * T, 28 * T], [32.2 * T, 27 * T], [31.7 * T, 27 * T]], BRASS, 7); } // the bath
  if (seesX(18)) { box(ctx, 16.4 * T, 28.1 * T, 170, 40, 9, CANDY.bubblegum, 2.2); oval(ctx, 17 * T, 28 * T, 24, 11, WHITE, { line: 1.6 }); box(ctx, 19.7 * T, 27.3 * T, 12, 78, 4, WOOD, 1.8); } // a bed
  if (seesX(56)) { ctx.save(); ctx.translate(56 * T, 22 * T); line(ctx, [[0, 0], [0, 34]], BRASS, 4); for (const d of [-44, -15, 15, 44]) { line(ctx, [[0, 34], [d, 48]], BRASS, 4); ball(ctx, d, 54, 8, CANDY.lemon, { line: 1.4 }); poly(ctx, [[d - 5, 64], [d + 5, 64], [d, 76]], CANDY.sky, 1); } ctx.restore(); }
  for (const x of [32, 40, 48, 56]) if (seesX(x)) { ctx.fillStyle = CANDY.lemon; sparkle(ctx, x * T, (4 + (x % 3) * 0.6) * T, 10, 0.5 + Math.sin(t * 2 + x) * 0.4, CANDY.cream); }
  if (seesX(58)) { ball(ctx, 58.5 * T, 5 * T, 30, CANDY.cream, { line: 2 }); for (const [a, b, r] of [[-8, -6, 6], [9, 4, 8], [-5, 12, 4]]) dot(ctx, 58.5 * T + a, 5 * T + b, r, shade(CANDY.cream, 0.14)); } // a paper moon
}
function clockWalls(ctx, t, seesX) {
  for (let y = 5; y < 80; y += 2) line(ctx, [[3 * T, y * T], [33 * T, y * T]], rgba(INK, 0.26), 2.5);
  for (const [x, y, r, v] of [[27, 75, 96, 0.3], [7, 67, 80, -0.35], [29, 55, 70, 0.4], [26, 40, 105, -0.25], [6, 33, 84, 0.3], [18, 24, 120, 0.2], [30, 15, 70, -0.4]]) if (seesX(x)) { ctx.globalAlpha = 0.3; gear(ctx, x * T, y * T, r, t * v, WOOD); ctx.globalAlpha = 1; }
  if (seesX(17)) { // the face, from the back
    const x = 17.5 * T, y = 8 * T; ctx.globalAlpha = 0.85; ball(ctx, x, y, 118, CANDY.cream, { glossy: false, line: 5 }); ctx.globalAlpha = 1; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(ctx, [[x + Math.cos(a) * 96, y + Math.sin(a) * 96], [x + Math.cos(a) * 108, y + Math.sin(a) * 108]], shade(CANDY.cream, 0.5), i % 3 ? 4 : 8); }
    for (const [a, n] of [[t * 0.35, 86], [t * 0.06 + 2, 56]]) { line(ctx, [[x, y], [x + Math.sin(a) * n, y - Math.cos(a) * n]], CANDY.berryRed, 8); } ball(ctx, x, y, 9, BRASS, { line: 1.6 });
  }
}
function yarnWalls(ctx, t, seesX) {
  for (const [x, y, w, h, c] of [[2, 22, 18, 8, CANDY.bubblegum], [20, 22, 12, 15, CANDY.sky], [32, 22, 16, 8, CANDY.tangerine], [48, 22, 12, 15, CANDY.sky], [60, 22, 20, 8, CANDY.grape], [43, 13, 5, 9, CANDY.lemon], [38, 5, 26, 8, CANDY.mint], [26, 5, 12, 15, CANDY.bubblegum], [2, 5, 24, 8, CANDY.strawberry], [64, 5, 16, 8, CANDY.gold]]) {
    for (let r = 0; r < h * 2; r++) for (let i = 0; i < w * 2; i++) if (seesX(x + i / 2)) { const q = (x + i / 2 + 0.25) * T, v = (y + r / 2 + 0.2) * T; line(ctx, [[q - 9, v - 5], [q, v + 6], [q + 9, v - 5]], rgba((r >> 1) % 3 ? c : WHITE, 0.17), 5); } // (knitted)
  }
  for (const [x, y, c] of [[14, 24.6, CANDY.sky], [37, 24.4, CANDY.lime], [77, 26, CANDY.strawberry], [59, 6.6, CANDY.sky], [22.5, 7.4, CANDY.lemon]]) if (seesX(x)) { for (const d of [-1, 1]) { line(ctx, [[x * T, y * T], [x * T + d * 52, y * T - 62]], shade(c, 0.4), 9); line(ctx, [[x * T, y * T], [x * T + d * 52, y * T - 62]], c, 6); ball(ctx, x * T + d * 52, y * T - 64, 9, c, { line: 1.5 }); } wool(ctx, x * T, y * T, 30, c, x); }
  if (seesX(73)) for (const [x, c] of [[70, CANDY.cherry], [72.4, CANDY.sky], [75, CANDY.lime], [77.4, CANDY.grape]]) { ctx.globalAlpha = 0.8; button(ctx, x * T, 6.6 * T + (x % 2) * 20, 24, c); ctx.globalAlpha = 1; }
}
function ray(ctx, x, y, t) {
  for (const d of [-1, 1]) line(ctx, [[x + d * 20, y], [x + d * 82, y + 150]], shade(BRASS, 0.25), 15); ctx.save(); ctx.translate(x, y); ctx.rotate(-0.32); box(ctx, -120, -40, 176, 80, 26, BRASS, 3); for (const d of [-78, -38, 2]) box(ctx, d, -45, 15, 90, 5, CANDY.cherry, 2); poly(ctx, [[54, -34], [104, -60], [104, 60], [54, 34]], BRASS, 2.6); oval(ctx, 106, 0, 17, 60, CANDY.bubblegum, { line: 2.6 }); gear(ctx, -120, 0, 34, t, WOOD); ctx.restore(); ball(ctx, x - 20, y - 60, 20, CANDY.sky, { line: 2 });
}
function benchWalls(ctx, t, seesX) {
  for (let y = 13; y < 68; y++) for (let x = 3; x < 42; x += 2) if (seesX(x)) dot(ctx, x * T + (y % 2) * T, y * T, 4, rgba(INK, 0.3)); // (a pegboard)
  for (const [x, y, k] of [[7, 60, 0], [17, 59.6, 1], [35, 59.8, 2], [9, 46.4, 1], [36, 45.8, 0], [15, 32, 2], [36, 31.8, 1], [8, 15, 2]]) if (seesX(x)) {
    ctx.save(); ctx.translate(x * T, y * T); ctx.globalAlpha = 0.9; if (k === 0) { box(ctx, -6, -6, 12, 74, 4, CANDY.cherry, 2); box(ctx, -31, -24, 62, 24, 5, EARTH.stone, 2.2); } else if (k === 1) { box(ctx, -8, -30, 16, 46, 7, CANDY.mint, 2.2); line(ctx, [[0, 18], [0, 66]], EARTH.stone, 6); } else { line(ctx, [[-4, -28], [20, 58]], EARTH.stone, 9); line(ctx, [[4, -28], [-20, 58]], EARTH.stone, 9); for (const d of [-1, 1]) arc(ctx, d * 21, 66, 13, 0, TAU, CANDY.tangerine, 7); } ctx.restore();
  }
  for (const [x, y] of [[23, 68], [36, 54], [20, 40], [36.5, 40]]) if (seesX(x)) { ctx.globalAlpha = 0.85; box(ctx, x * T - 34, y * T - 84, 68, 84, 11, mix(CANDY.sky, WHITE, 0.5), 2.2); for (let i = 0; i < 14; i++) button(ctx, x * T - 22 + (i % 4) * 15, y * T - 10 - Math.floor(i / 4) * 15, 7, SPRINKLES[i % SPRINKLES.length]); box(ctx, x * T - 37, y * T - 94, 74, 15, 4, CANDY.berryRed, 2); ctx.globalAlpha = 1; }
  if (seesX(24)) ray(ctx, 24 * T, 20.5 * T, t);
  for (const x of [21, 27]) if (seesX(x)) { line(ctx, [[x * T, 53 * T], [x * T + 30, 53 * T + 26]], CANDY.toffee, 11); arc(ctx, x * T - 20, 52.4 * T, 32, 0, TAU, BRASS, 8); dot(ctx, x * T - 20, 52.4 * T, 28, rgba(CANDY.sky, 0.35)); } // magnifying glasses
}
export const DECO = { doll: dollWalls, clock: clockWalls, yarn: yarnWalls, bench: benchWalls };
/** The big red plug: that's the way out. */
export function plug(ctx, x, y, t, ready) { const b = ready ? Math.sin(t * 6) * 3 : 0; line(ctx, [[x, y - 12], [x + 40, y - 8], [x + 70, y + 4]], shade(EARTH.stone, 0.4), 10); box(ctx, x - 30, y - 52 + b, 60, 42, 11, CANDY.cherry, 2.6); for (const d of [-12, 12]) box(ctx, x + d - 5, y - 13, 10, 14, 2, BRASS, 1.5); arc(ctx, x, y - 54 + b, 15, Math.PI, 0, CANDY.cherry, 8); if (ready) sparkle(ctx, x + 32, y - 60, 13, (t * 0.8) % 1, CANDY.lemon); }

// ---- The end: the plug comes out... and it doesn't put you back ---------------------------------------------------
export function ending(ctx, s, wide, high, t) {
  const secs = s.outT ?? W.FLASH, k = Math.max(0.5, Math.min(wide / 900, high / 620)), cx = wide / 2;
  ctx.save(); ctx.globalAlpha = Math.min(1, secs * 2.5);
  if (secs < 1.8) { ctx.fillStyle = WALLS.bench; ctx.fillRect(0, 0, wide, high); ctx.save(); ctx.translate(cx, high * 0.62); ctx.scale(k * 2, k * 2); plug(ctx, 30, -secs * 12, t, true); drawFarmer(ctx, -26, 0, 1.4, t, { dir: 1, action: 0.6 }); ctx.restore(); words(ctx, 'POP!', cx, high * 0.24, 62 * k, CANDY.lemon, INK); } else {
    const fall = Math.min(1, (secs - 2.4) / 3.6), g = ctx.createLinearGradient(0, 0, 0, high); g.addColorStop(0, mix(CANDY.strawberry, CANDY.grape, 0.45)); g.addColorStop(1, mix(CANDY.gold, CANDY.tangerine, 0.3)); ctx.fillStyle = g; ctx.fillRect(0, 0, wide, high);
    for (let i = 0; i < 26; i++) { const z = (hash(i, 2) + Math.max(0, fall) * (1.2 + hash(i, 3))) % 1, r = (14 + z * 90) * k, x = cx + (hash(i, 1) - 0.5) * wide * (0.4 + z * 1.4), y = high * (1.25 - z * 1.6); if (Math.abs(x - cx) < 60 * k + r * 0.7) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(i + secs * 0.4); ctx.globalAlpha *= 0.85; box(ctx, -r / 2, -r / 2, r, r, r * 0.16, i % 5 ? WHITE : CANDY.bubblegum, 2.2); ctx.restore(); } // sugar grains, bigger and bigger
    const dy = high * (1.5 - 0.72 * Math.max(0, fall)); ball(ctx, cx, dy + 130 * k, 240 * k, CANDY.gold, { line: 5 }); gloss(ctx, cx - 80 * k, dy + 10 * k, 90 * k, 0.8); for (let i = 0; i < 7; i++) ball(ctx, cx + (hash(i, 7) - 0.5) * 300 * k, dy + (60 + hash(i, 8) * 170) * k, (6 + hash(i, 9) * 11) * k, mix(CANDY.gold, WHITE, 0.5), { line: 1.5 }); // a drop of syrup
    const f = Math.max(0, fall), size = (2.8 - f * 2.1) * k, fy = high * (0.34 + f * 0.36) + (secs > 6 ? (secs - 6) * 22 * k : 0); ctx.save(); ctx.translate(cx, fy); ctx.rotate(Math.sin(secs * 4) * 0.35 * (1 - f * 0.6)); drawFarmer(ctx, 0, 30 * size, size, t, { dir: Math.sin(secs * 2) > 0 ? 1 : -1, action: 0.8 }); ctx.restore();
    words(ctx, secs < 4.2 ? 'It\'s going the WRONG WAY!' : secs < 6 ? 'Smaller... and smaller...' : 'Plip!', cx, high * 0.14, Math.min(46 * k, wide / 15), CANDY.cream, INK);
    if (secs < 3) { ctx.globalAlpha = Math.max(0, Math.min(1, 3 - secs)); ctx.fillStyle = mix(CANDY.bubblegum, WHITE, 0.45); ctx.fillRect(0, 0, wide, high); }
  }
  ctx.restore();
}
