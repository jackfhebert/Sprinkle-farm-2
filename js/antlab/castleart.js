// Drawing for the Dragon Castles (castle.js). Every castle's made of something to eat, and nobody in it is scary.
import * as C from './castle.js';
import { CASTLES, CASTLE_MAPS, PER } from './castlemaps.js';
import { CANDY, EARTH } from '../art/palette.js';
import { drawFarmer } from '../art/characters.js';
import { ball, hash, litFill, mix, outline, oval, poly, rrect, shade, shadow, sparkle } from '../art/kit.js';

const TAU = Math.PI * 2, T = 48, WHITE = '#ffffff', INK = CANDY.licorice, STEEL = mix(EARTH.stone, CANDY.sky, 0.35), FIRE = [CANDY.cherry, CANDY.tangerine, CANDY.lemon];
const SWEETS = [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape, CANDY.tangerine];
/** wall: the blocks. trim: the top of them. sky: top and bottom. far: the hills. hall: the wall behind you, inside. tunic: what the knights wear. */
const LOOKS = {
  keep: { wall: CANDY.caramel, trim: CANDY.lemon, sky: [CANDY.sky, CANDY.cream], far: EARTH.grass, hall: CANDY.chocolate, tunic: CANDY.cherry, roof: CANDY.cherry, baby: CANDY.mint },
  jelly: { wall: CANDY.strawberry, trim: CANDY.bubblegum, sky: [CANDY.bubblegum, CANDY.cream], far: CANDY.mint, hall: CANDY.berryRed, tunic: CANDY.grape, roof: CANDY.lemon, baby: CANDY.strawberry },
  ginger: { wall: CANDY.cookie, trim: WHITE, sky: [CANDY.tangerine, CANDY.cream], far: CANDY.peanut, hall: CANDY.chocolate, tunic: CANDY.mint, roof: CANDY.strawberry, baby: CANDY.tangerine },
  upside: { wall: CANDY.grape, trim: CANDY.mint, sky: [CANDY.mint, CANDY.cream], far: CANDY.bubblegum, hall: CANDY.blackberry, tunic: CANDY.tangerine, roof: CANDY.sky, baby: CANDY.grape },
  clock: { wall: mix(CANDY.toffee, EARTH.stone, 0.35), trim: CANDY.gold, sky: [CANDY.peanut, CANDY.cream], far: CANDY.caramel, hall: CANDY.darkChocolate, tunic: CANDY.blueberry, roof: CANDY.gold, baby: CANDY.gold },
  ice: { wall: mix(CANDY.sky, WHITE, 0.45), trim: WHITE, sky: [CANDY.blueberry, WHITE], far: mix(CANDY.sky, WHITE, 0.6), hall: CANDY.blueberry, tunic: CANDY.bubblegum, roof: CANDY.strawberry, baby: CANDY.sky },
  king: { wall: mix(EARTH.stone, CANDY.grape, 0.25), trim: CANDY.gold, sky: [CANDY.grape, CANDY.vanilla], far: CANDY.blueberry, hall: CANDY.blackberry, tunic: CANDY.berryRed, roof: CANDY.berryRed, baby: CANDY.cherry },
};
const rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const box = (ctx, x, y, w, h, r, c, edge = 1.6) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const eye = (ctx, x, y, r, look = 1) => { ball(ctx, x, y, r, WHITE, { glossy: false, line: 1 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + look * r * 0.3, y, r * 0.5, 0, TAU); ctx.fill(); };
const smile = (ctx, x, y, r, up = false) => { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); if (up) ctx.arc(x, y + r, r, Math.PI + 0.5, -0.5); else ctx.arc(x, y, r, 0.3, Math.PI - 0.3); ctx.stroke(); };
const swirl = (ctx, x, y, r) => { ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); for (let a = 0; a < 9; a += 0.5) ctx.lineTo(x + Math.cos(a) * a * r / 9, y + Math.sin(a) * a * r / 9); ctx.stroke(); };

// ---- Dragons -----------------------------------------------------------------------------------------------------------------
/** The big dragon he rides, flying to the right. (x, y): the middle of it. */
export function dragon(ctx, x, y, t, c = CANDY.cherry, { rider = true, puff = false, tilt = 0, k = 1 } = {}) {
  const flap = Math.sin(t * 8), wing = mix(CANDY.grape, WHITE, 0.25), belly = mix(c, CANDY.cream, 0.55);
  ctx.save(); ctx.translate(x, y + Math.sin(t * 4) * 2); ctx.rotate(tilt); ctx.scale(k, k);
  poly(ctx, [[-6, -8], [-34, -40 - flap * 22], [-58, -26 - flap * 26], [-44, -8 - flap * 10], [-22, 2]], shade(wing, 0.15), 2); // (the wing behind)
  poly(ctx, [[-26, -8], [-62, 2], [-84, -12], [-78, 8], [-56, 18], [-20, 16]], c, 2.2); poly(ctx, [[-82, -12], [-98, -18], [-92, -2], [-80, 4]], CANDY.lemon, 1.6);
  oval(ctx, 0, 2, 40, 23, c, { line: 2.4 }); oval(ctx, 4, 11, 28, 12, belly, { glossy: false, line: 0 });
  for (const d of [-18, 14]) oval(ctx, d, 23, 9, 6, c, { glossy: false, line: 1.6 });
  for (let i = 0; i < 3; i++) poly(ctx, [[-32 + i * 9, -14 - i * 3], [-22 + i * 9, -16 - i * 2], [-30 + i * 9, -28 - i * 2]], CANDY.lemon, 1.3);
  if (rider) drawFarmer(ctx, 4, -10, 0.82, t, { dir: 1, action: 0.4 });
  poly(ctx, [[24, -10], [42, -38], [60, -28], [36, 10]], c, 0); line(ctx, [[25, -11], [42, -37]], shade(c, 0.44), 2); line(ctx, [[37, 9], [58, -18]], shade(c, 0.44), 2);
  for (const d of [40, 50]) poly(ctx, [[d, -50], [d + 8, -50], [d - 3, -68]], CANDY.lemon, 1.4);
  ball(ctx, 52, -36, 19, c, { line: 2.2 }); oval(ctx, 69, -30, 14, 10, belly, { line: 1.7 }); ball(ctx, 77, -34, 1.9, INK, { line: 0 }); eye(ctx, 55, -42, 6.5); smile(ctx, 67, -30, 7); oval(ctx, 50, -28, 5, 3, CANDY.strawberry, { glossy: false, line: 0 });
  if (puff) for (let i = 0; i < 3; i++) ball(ctx, 88 + i * 8, -30 + Math.sin(t * 30 + i) * 3, 7 - i, FIRE[i], { glossy: false, line: 0 });
  poly(ctx, [[-10, -6], [-26, -46 - flap * 30], [-4, -38 - flap * 34], [18, -44 - flap * 26], [16, -4]], wing, 2.2); ctx.restore();
}
/** A baby dragon, sitting down. */
export function baby(ctx, x, y, t, c, { crumpet = true, hop = 0, k = 1 } = {}) {
  ctx.save(); ctx.translate(x, y - hop); ctx.scale(k, k); const f = Math.sin(t * 6) * 6;
  for (const d of [-1, 1]) poly(ctx, [[d * 10, -22], [d * 30, -36 - f], [d * 36, -20 - f], [d * 14, -10]], mix(CANDY.grape, WHITE, 0.3), 1.6);
  poly(ctx, [[10, -6], [34, -8], [40, -20], [42, -2], [12, 0]], c, 1.6); oval(ctx, 0, -14, 16, 15, c, { line: 2 }); oval(ctx, 0, -11, 10, 10, mix(c, CANDY.cream, 0.6), { glossy: false, line: 0 }); for (const d of [-9, 9]) oval(ctx, d, -2, 7, 4, c, { glossy: false, line: 1.4 });
  for (const d of [-1, 1]) poly(ctx, [[d * 5, -48], [d * 11, -46], [d * 11, -59]], CANDY.lemon, 1.2);
  ball(ctx, 0, -36, 16, c, { line: 2 }); oval(ctx, 0, -30, 11, 7, mix(c, WHITE, 0.3), { glossy: false, line: 1.2 }); for (const d of [-1, 1]) { eye(ctx, d * 6, -40, 5, 0.4); ball(ctx, d * 3, -33, 1.2, INK, { line: 0 }); oval(ctx, d * 12, -33, 3, 2, CANDY.strawberry, { glossy: false, line: 0 }); } smile(ctx, 0, -31, 5);
  if (crumpet) { line(ctx, [[14, -16], [34, -34]], EARTH.bark, 2.6); goldCrumpet(ctx, 36, -38, 0.55, 0); } ctx.restore();
}
/** The mother dragon's head, looking in. */
export function mother(ctx, x, y, t, k = 1) {
  const c = mix(CANDY.cherry, CANDY.grape, 0.3), belly = mix(c, CANDY.cream, 0.55); ctx.save(); ctx.translate(x, y + Math.sin(t * 1.5) * 2); ctx.scale(k, k);
  for (const d of [-1, 1]) poly(ctx, [[d * 18, -38], [d * 34, -30], [d * 42, -68]], CANDY.lemon, 2);
  ball(ctx, 0, 0, 46, c, { line: 2.6 }); oval(ctx, 0, 22, 36, 22, belly, { line: 2 }); for (const d of [-1, 1]) { ball(ctx, d * 11, 14, 3, shade(c, 0.55), { line: 0 }); eye(ctx, d * 17, -10, 11, 0.5); oval(ctx, d * 34, 8, 8, 5, CANDY.strawberry, { glossy: false, line: 0 }); line(ctx, [[d * 9, -27], [d * 25, -25]], shade(c, 0.5), 3); } smile(ctx, 0, 21, 12); ctx.restore();
}

// ---- The people in the castle --------------------------------------------------------------------------------------------------
/** A knight: a saucepan for a hat, and a wooden spoon. dizzy: sitting down, seeing stars. */
export function knight(ctx, x, y, t, tunic, { dir = 1, dizzy = false, hop = false, k = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const s = dizzy ? 0 : Math.sin(t * 9) * 5, d = dizzy ? 9 : 0;
  for (const q of [-1, 1]) oval(ctx, q * 7 + (dizzy ? q * 6 : q * s), -4, 7, 5, INK, { glossy: false, line: 1 });
  rrect(ctx, -13, -36 + d, 26, 30, 10); ctx.fillStyle = litFill(ctx, -3, -26 + d, 24, tunic); ctx.fill(); outline(ctx, tunic, 1.8); ball(ctx, 0, -20 + d, 5, CANDY.lemon, { glossy: false, line: 1 });
  line(ctx, [[13, -20 + d], [24, dizzy ? -4 : -40]], EARTH.bark, 3.5); oval(ctx, 25, dizzy ? -2 : -45, 6, 8, EARTH.bark, { line: 1.4, glossy: false });
  ball(ctx, 0, -43 + d, 13, CANDY.peanut, { line: 1.8 }); if (dizzy) { swirl(ctx, 1, -42 + d, 4); swirl(ctx, 9, -42 + d, 4); smile(ctx, 5, -38 + d, 4, true); } else { eye(ctx, 2, -42, 3.6); eye(ctx, 9, -42, 3.6); smile(ctx, 6, -37, 4); }
  box(ctx, -15, -63 + d, 30, 16, 5, STEEL, 1.8); box(ctx, -18, -50 + d, 36, 5, 2.5, STEEL, 1.4); box(ctx, -36, -58 + d, 21, 6, 3, INK, 1.2); if (hop) { line(ctx, [[0, -63], [0, -74]], STEEL, 3); ball(ctx, 0, -77, 5, CANDY.cherry, { line: 1.2 }); }
  ctx.restore(); if (dizzy) for (let i = 0; i < 3; i++) sparkle(ctx, x + Math.cos(t * 4 + i * 2.1) * 20, y - 58 + Math.sin(t * 4 + i * 2.1) * 6, 5, t + i);
}
/** Somebody big, guarding the tower. look: which castle. */
function big(ctx, b, x, y, t, look) {
  const daze = b.st === 'daze' || b.left <= 0, air = b.y < b.y0 - 0.1, L = LOOKS[look], sq = daze ? 0.82 + Math.sin(t * 14) * 0.03 : air ? 1.08 : 1 + Math.sin(t * 5) * 0.02;
  shadow(ctx, x, b.y0 * T, 50, 9, 0.3); ctx.save(); ctx.translate(x, y); ctx.scale(b.dir * (2 - sq), sq); const face = (c, fy, fx = 8) => { if (daze) { swirl(ctx, fx - 9, fy, 8); swirl(ctx, fx + 11, fy, 8); smile(ctx, fx, fy + 14, 9, true); } else { eye(ctx, fx - 9, fy, 8); eye(ctx, fx + 11, fy, 8); smile(ctx, fx, fy + 11, 9); } for (const d of [-22, 24]) oval(ctx, fx + d, fy + 11, 6, 4, CANDY.strawberry, { glossy: false, line: 0 }); };
  const feet = (c) => { for (const d of [-20, 20]) oval(ctx, d, -6, 14, 8, c, { glossy: false, line: 1.8 }); };
  if (look === 'keep') { feet(INK); box(ctx, -40, -84, 80, 78, 14, CANDY.lemon, 2.6); box(ctx, -44, -104, 88, 24, 10, STEEL, 2.2); ball(ctx, 0, -108, 7, CANDY.cherry); face(0, -58); poly(ctx, [[46, -20], [58, -20], [60, -96], [50, -104], [42, -92]], STEEL, 2); box(ctx, 44, -24, 15, 18, 5, CANDY.chocolate, 1.6); } // Sir Butterknife: he's a pat of butter
  else if (look === 'jelly') { const w = Math.sin(t * 9) * 4; for (const [r, h, yy, c] of [[50, 30, -18, CANDY.strawberry], [40, 28, -46, mix(CANDY.strawberry, WHITE, 0.35)], [28, 26, -72, CANDY.strawberry]]) { ctx.beginPath(); ctx.moveTo(-r, yy + h / 2); ctx.quadraticCurveTo(-r + w, yy - h, 0 + w, yy - h * 0.7); ctx.quadraticCurveTo(r + w, yy - h, r, yy + h / 2); ctx.closePath(); ctx.fillStyle = litFill(ctx, -10, yy, r, c); ctx.fill(); outline(ctx, c, 2.2); } ball(ctx, w, -104, 9, CANDY.cherry); face(0, -46, 4); line(ctx, [[-50, -30], [-64, -48]], CANDY.grape, 4); oval(ctx, -68, -58, 14, 11, CANDY.grape); }
  else if (look === 'ginger') { feet(CANDY.cookie); box(ctx, -30, -62, 60, 58, 20, CANDY.cookie, 2.4); ball(ctx, 0, -84, 33, CANDY.cookie, { line: 2.4, glossy: false }); for (let i = 0; i < 3; i++) ball(ctx, 0, -48 + i * 15, 5, SWEETS[i]); face(0, -88, 6); line(ctx, [[-28, -50], [-46, -34]], CANDY.cookie, 15); line(ctx, [[28, -50], [46, -62]], CANDY.cookie, 15); poly(ctx, [[-28, -106], [0, -136], [30, -106]], CANDY.mint, 2); for (let i = 0; i < 5; i++) ball(ctx, -24 + i * 12, -108, 5, WHITE, { glossy: false, line: 1 }); }
  else if (look === 'upside') { ctx.save(); ctx.translate(0, -96); ctx.scale(1, -1); for (const d of [-12, 12]) { line(ctx, [[d, -6], [d * 1.5, 16]], CANDY.grape, 9); oval(ctx, d * 1.7, 19, 11, 7, INK, { glossy: false }); } oval(ctx, 0, -38, 34, 36, CANDY.tangerine, { line: 2.4 }); ctx.restore(); ball(ctx, 0, -28, 28, CANDY.peanut, { line: 2.2 }); face(0, -32, 5); box(ctx, -34, -10, 68, 8, 4, INK); box(ctx, -20, -6, 40, 6, 2, INK); for (const d of [-1, 1]) line(ctx, [[d * 30, -62], [d * 44, -12]], CANDY.tangerine, 11); }
  else if (look === 'clock') { feet(CANDY.toffee); box(ctx, -38, -88, 76, 82, 12, STEEL, 2.6); ball(ctx, 0, -32, 17, CANDY.cream, { line: 2, glossy: false }); line(ctx, [[0, -32], [Math.cos(t * 3) * 12, -32 + Math.sin(t * 3) * 12]], INK, 3); line(ctx, [[0, -32], [0, -40]], INK, 3); face(0, -72, 6); box(ctx, -22, -112, 44, 26, 4, INK, 1.8); box(ctx, -32, -90, 64, 6, 3, INK); ctx.save(); ctx.translate(-42, -50); ctx.scale(1, Math.cos(t * 5)); box(ctx, -16, -12, 14, 24, 6, CANDY.gold); ctx.restore(); }
  else if (look === 'ice') { poly(ctx, [[-32, -40], [32, -40], [6, 0], [-6, 0]], CANDY.cookie, 2.2); for (const d of [-18, 0, 18]) line(ctx, [[d, -38], [d * 0.3, -6]], CANDY.caramel, 2); ball(ctx, 0, -62, 38, CANDY.bubblegum, { line: 2.4 }); ball(ctx, 0, -98, 27, CANDY.mint, { line: 2.2 }); ball(ctx, 0, -126, 9, CANDY.cherry); face(0, -66, 6); }
  else { // King Crumpet: a big crumpet in a dressing gown, a scarf and a crown
    feet(CANDY.berryRed); oval(ctx, 0, -38, 46, 36, CANDY.berryRed, { line: 2.6 }); oval(ctx, 0, -86, 42, 34, CANDY.cookie, { line: 2.4 }); oval(ctx, 0, -90, 35, 26, CANDY.peanut, { glossy: false, line: 0 }); for (let i = 0; i < 9; i++) ball(ctx, Math.cos(i * 2.4) * 27, -90 + Math.sin(i * 2.4) * 19, 2.6, CANDY.caramel, { glossy: false, line: 0 }); face(0, -88, 6);
    box(ctx, -38, -60, 76, 13, 6, CANDY.sky, 2); box(ctx, -32, -52, 13, 32, 5, CANDY.sky, 1.8); poly(ctx, [[-26, -114], [-32, -142], [-13, -126], [0, -148], [13, -126], [32, -142], [26, -114]], CANDY.gold, 2.2); for (const d of [-16, 0, 16]) ball(ctx, d, -119, 3.5, CANDY.cherry);
  }
  ctx.restore(); if (daze) for (let i = 0; i < 4; i++) sparkle(ctx, x + Math.cos(t * 4 + i * 1.6) * 42, y - 126 + Math.sin(t * 4 + i * 1.6) * 10, 8, t + i);
}

// ---- Things to find ------------------------------------------------------------------------------------------------------------
export function goldCrumpet(ctx, x, y, k, t, ghost = false) { ctx.save(); ctx.translate(x, y); ctx.scale(k * (t ? 0.55 + 0.45 * Math.abs(Math.cos(t * 1.8)) : 1), k); if (ghost) ctx.globalAlpha *= 0.35; ball(ctx, 0, 0, 20, CANDY.gold, { line: 2.2 }); ball(ctx, 0, -1, 14, CANDY.vanilla, { glossy: false, line: 1 }); for (const [a, b] of [[-6, -5], [3, -8], [7, 0], [-1, 1], [-8, 4], [4, 7]]) ball(ctx, a, b, 2, CANDY.caramel, { glossy: false, line: 0 }); ctx.restore(); }
function candy(ctx, x, y, i, t) { const c = SWEETS[i % SWEETS.length], yy = y + Math.sin(t * 3 + i) * 2.5; for (const d of [-1, 1]) poly(ctx, [[x + d * 7, yy], [x + d * 15, yy - 6], [x + d * 15, yy + 6]], c, 1.2); ball(ctx, x, yy, 8.5, c, { line: 1.4 }); }
/** A dragon hat: horns and all. (x, y): the top of his head. */
function hat(ctx, x, y, k = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.beginPath(); ctx.arc(0, 0, 15, Math.PI, 0); ctx.closePath(); ctx.fillStyle = litFill(ctx, -2, -6, 17, CANDY.mint); ctx.fill(); outline(ctx, CANDY.mint, 1.8); for (const d of [-1, 1]) { poly(ctx, [[d * 6, -12], [d * 12, -8], [d * 15, -24]], CANDY.lemon, 1.3); } for (const d of [3, 10]) ball(ctx, d, -5, 2.6, INK, { line: 0 }); box(ctx, -3, -2, 22, 5, 2.5, CANDY.mint, 1.2); ctx.restore(); }
function flag(ctx, x, y, t, on, i) { line(ctx, [[x, y], [x, y - 92]], CANDY.cream, 5); ball(ctx, x, y - 95, 6, CANDY.gold, { line: 1.3 }); const w = Math.sin(t * 5 + i) * 5, c = on ? CANDY.mint : EARTH.stone; poly(ctx, [[x + 3, y - 89], [x + 44, y - 82 + w], [x + 34, y - 70 + w], [x + 44, y - 58 + w], [x + 3, y - 60]], c, 1.8); if (on) { ball(ctx, x + 18, y - 73 + w * 0.5, 7, CANDY.lemon, { line: 1 }); ctx.fillStyle = INK; for (const d of [-2, 3]) ctx.fillRect(x + 17 + d, y - 76 + w * 0.5, 1.8, 3); } }

// ---- The blocks ------------------------------------------------------------------------------------------------------------------
function tile(ctx, s, q, c, r, L, t) {
  const x = c * T, y = r * T, top = !'#'.includes(C.tileAt(s, c, r - 1));
  if (q === '#') {
    const v = hash(c, r); ctx.fillStyle = mix(L.wall, INK, 0.1 + v * 0.07); ctx.fillRect(x, y, T + 0.5, T + 0.5); ctx.strokeStyle = rgba(INK, 0.16); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + T / 2); ctx.lineTo(x + T, y + T / 2); ctx.moveTo(x + (r % 2 ? 12 : 30), y); ctx.lineTo(x + (r % 2 ? 12 : 30), y + T / 2); ctx.moveTo(x + (r % 2 ? 34 : 8), y + T / 2); ctx.lineTo(x + (r % 2 ? 34 : 8), y + T); ctx.stroke();
    ctx.fillStyle = rgba(WHITE, 0.16); ctx.fillRect(x + 3, y + 3, T - 8, 3); for (const [d, k] of [[-1, 0], [1, T]]) if (C.tileAt(s, c + d, r) !== '#') { ctx.fillStyle = rgba(INK, d > 0 ? 0.4 : 0.25); ctx.fillRect(x + k - (d > 0 ? 4 : 0), y, 4, T); }
    if (top) { const drip = 12 + v * 8; ctx.beginPath(); ctx.moveTo(x - 0.5, y); ctx.lineTo(x + T + 0.5, y); ctx.lineTo(x + T + 0.5, y + 10); ctx.quadraticCurveTo(x + 40, y + 10 + drip, x + 32, y + 11); ctx.quadraticCurveTo(x + 22, y + 9 + drip * 0.6, x + 14, y + 11); ctx.quadraticCurveTo(x + 6, y + 14, x - 0.5, y + 10); ctx.closePath(); ctx.fillStyle = L.trim; ctx.fill(); ctx.strokeStyle = shade(L.trim, 0.35); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + T, y); ctx.stroke(); ctx.fillStyle = rgba(WHITE, 0.5); ctx.fillRect(x, y + 2, T + 0.5, 3); }
  } else if (q === '=') { ctx.fillStyle = rgba(INK, 0.16); ctx.fillRect(x, y + 13, T, 5); box(ctx, x - 0.5, y, T + 1, 13, 4, CANDY.peanut, 1.6); } else if (q === 'B') { box(ctx, x + 1, y + 1, T - 2, T - 2, 7, CANDY.cookie, 2); line(ctx, [[x + 6, y + 24], [x + 42, y + 24]], CANDY.caramel, 2); line(ctx, [[x + 24, y + 7], [x + 24, y + 22]], CANDY.caramel, 2); } else if (q === '?' || q === 'P' || q === 'U') {
    const c2 = q === 'U' ? EARTH.stone : q === 'P' ? CANDY.mint : CANDY.lemon; box(ctx, x + 1, y + 1, T - 2, T - 2, 9, c2, 2.2); for (const [a, b] of [[8, 8], [40, 8], [8, 40], [40, 40]]) ball(ctx, x + a, y + b, 2.4, shade(c2, 0.3), { glossy: false, line: 0 }); if (q === 'P') hat(ctx, x + 23, y + 32 + Math.sin(t * 4) * 1.5, 0.85); else if (q === '?') candy(ctx, x + 24, y + 24, c, t);
  } else if (q === 'S') { box(ctx, x + 1, y + 1, T - 2, T - 2, 6, mix(CANDY.cream, WHITE, 0.6), 1.8); for (let i = 0; i < 5; i++) ball(ctx, x + 8 + hash(c, r, i) * 32, y + 8 + hash(r, c, i) * 32, 2, SWEETS[i], { glossy: false, line: 0 }); } else if (q === 'i') { ctx.fillStyle = mix(CANDY.sky, WHITE, 0.55); ctx.fillRect(x, y, T + 0.5, T); ctx.fillStyle = WHITE; ctx.fillRect(x, y, T + 0.5, 5); line(ctx, [[x + 10, y + 34], [x + 26, y + 16]], WHITE, 3); line(ctx, [[x + 24, y + 36], [x + 34, y + 25]], WHITE, 2); } else if (q === 'j') {
    const near = Math.abs(s.me.x - c - 0.5) < 1.5 && Math.abs(s.me.y - r) < 2 ? Math.sin(t * 20) * 4 : Math.sin(t * 3 + c) * 1.5; ctx.beginPath(); ctx.moveTo(x, y + T); ctx.lineTo(x + 1, y + 10); ctx.quadraticCurveTo(x + 24, y - 7 - near, x + T - 1, y + 10); ctx.lineTo(x + T, y + T); ctx.closePath(); ctx.fillStyle = litFill(ctx, x + 18, y + 18, 34, CANDY.strawberry); ctx.globalAlpha *= 0.9; ctx.fill(); ctx.globalAlpha /= 0.9; outline(ctx, CANDY.strawberry, 2); oval(ctx, x + 15, y + 13, 7, 3, WHITE, { glossy: false, line: 0 });
  } else if (q === 'x') { const k = s.crumbs[r * s.map.cols + c] ?? 0; if (k > C.CRUMBLE) { ctx.globalAlpha *= 0.25; ball(ctx, x + 24, y + 24, 9, CANDY.cookie, { glossy: false }); ctx.globalAlpha /= 0.25; return; } const j = k ? Math.sin(t * 50) * 2 : 0; box(ctx, x + 1 + j, y, T - 2, 22, 10, CANDY.cookie, 2); for (let i = 0; i < 4; i++) ball(ctx, x + 9 + i * 10 + j, y + 8 + (i % 2) * 6, 3, CANDY.chocolate, { glossy: false, line: 0 }); } else if (q === '>' || q === '<') { box(ctx, x - 0.5, y, T + 1, 22, 2, INK, 1.4); const d = q === '>' ? 1 : -1, o = ((t * 2.4 * T * d) % 24 + 24) % 24; for (let i = 0; i < 2; i++) { const ax = x + (o + i * 24) % T; line(ctx, [[ax - 4 * d, y + 5], [ax + 3 * d, y + 10], [ax - 4 * d, y + 15]], CANDY.lemon, 3); } ctx.fillStyle = mix(L.wall, INK, 0.2); ctx.fillRect(x, y + 22, T + 0.5, T - 22); } else if (q === 'D' || q === 'X') {
    if (q === 'D' ? s.key : s.open) return; const c2 = q === 'D' ? EARTH.bark : STEEL; if (q === 'D') { box(ctx, x + 4, y - 0.5, T - 8, T + 1, 1, c2, 1.5); if (!'#'.includes(C.tileAt(s, c, r)) && C.tileAt(s, c, r + 2) !== 'D' && C.tileAt(s, c, r + 1) === 'D') { ball(ctx, x + 24, y + 30, 15, CANDY.gold); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + 24, y + 27, 4, 0, TAU); ctx.fill(); ctx.fillRect(x + 22, y + 27, 4, 11); } } else if (s.boss?.gate) { box(ctx, x - 0.5, y - 0.5, T + 1, T + 1, 1, EARTH.bark, 0); line(ctx, [[x + 24, y], [x + 24, y + T]], shade(EARTH.bark, 0.3), 2); } else { for (const d of [12, 34]) box(ctx, x + d - 4, y - 1, 8, T + 2, 1, c2, 1.2); box(ctx, x, y + 20, T, 7, 2, c2, 1); } }
}
/** The gate with a face. */
function gateFace(ctx, s, t) { const b = s.boss; if (!b?.gate || b.left <= 0) return; const x = b.x * T, y = b.y * T, k = b.hp - b.left, j = b.t < 0.2 && k ? Math.sin(t * 60) * 4 : 0; for (const d of [-1, 1]) { ball(ctx, x + d * 32 + j, y - 46, 21, WHITE, { line: 2.4 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + d * 32 - 7 + j, y - 44, 9, 0, TAU); ctx.fill(); } if (k < 5) smile(ctx, x + j, y + 2, 24); else ball(ctx, x + j, y + 20, 14, INK, { line: 0 }); ball(ctx, x + j, y + 72, 20, CANDY.gold, { line: 2.4 }); ball(ctx, x + j, y + 72, 11, EARTH.bark, { glossy: false }); for (let i = 0; i < k; i++) oval(ctx, x - 50 + hash(i, 4) * 100, y - 110 + hash(i, 9) * 240, 13, 10, CANDY.chocolate, { glossy: false, line: 0 }); b.t += 0.016; }

// ---- Behind it all ---------------------------------------------------------------------------------------------------------------
function tower(ctx, x, y, w, h, c, roof) { box(ctx, x - w / 2, y - h, w, h, 4, c, 2); poly(ctx, [[x - w * 0.68, y - h], [x, y - h - w * 1.1], [x + w * 0.68, y - h]], roof, 2); for (let i = 0; i < 2; i++) { rrect(ctx, x - w * 0.13, y - h * (0.8 - i * 0.35), w * 0.26, w * 0.4, w * 0.13); ctx.fillStyle = CANDY.lemon; ctx.fill(); } }
/** A whole castle, on a hill. (x, y): the middle of the bottom. */
export function castle(ctx, x, y, k, look, t, won = false) {
  const L = LOOKS[look], w = L.wall; ctx.save(); ctx.translate(x, y); ctx.scale(k, look === 'upside' ? -k : k); if (look === 'upside') ctx.translate(0, 118); if (look === 'jelly') ctx.transform(1, 0, Math.sin(t * 3) * 0.05, 1, 0, 0);
  tower(ctx, 0, 0, 30, 84, shade(w, 0.08), L.roof); tower(ctx, -42, 0, 25, 58, w, L.roof); tower(ctx, 42, 0, 25, 58, w, L.roof); box(ctx, -40, -36, 80, 36, 3, w, 2); for (let i = 0; i < 5; i++) box(ctx, -38 + i * 16, -44, 10, 11, 2, w, 1.5); rrect(ctx, -11, -24, 22, 24, 11); ctx.fillStyle = won ? CANDY.lemon : CANDY.chocolate; ctx.fill(); outline(ctx, CANDY.chocolate, 1.5);
  if (look === 'ice') ball(ctx, 0, -118, 9, CANDY.cherry); if (look === 'clock') { ball(ctx, 0, -58, 11, CANDY.cream, { glossy: false }); line(ctx, [[0, -58], [Math.cos(t) * 7, -58 + Math.sin(t) * 7]], INK, 2); } ctx.restore();
  if (won) { ctx.save(); ctx.translate(x, y - 112 * k); ctx.scale(k * 0.62, k * 0.62); flag(ctx, 0, 0, t, true, 1); ctx.restore(); }
}
function behind(ctx, s, W, H, cx, cy, k, t) {
  const m = s.map, L = LOOKS[m.look], g = ctx.createLinearGradient(0, 0, 0, H);
  const inside = (m.inside || (!m.fly && m.n > 0) || m.tall) && !(s.me.mode === 'fly');
  if (inside) {
    g.addColorStop(0, mix(L.hall, INK, 0.3)); g.addColorStop(1, mix(L.hall, L.wall, 0.25)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); const S = 250 * k, ox = -cx * 0.55 * k * T, oy = m.tall ? -cy * 0.55 * k * T : H * 0.04;
    for (let c = Math.floor(-ox / S) - 1; c * S + ox < W + S; c++) for (let r = Math.floor(-oy / S) - 1; r * S + oy < H + S; r++) { const x = c * S + ox, y = r * S + oy, v = Math.floor(hash(c, r, 7) * 4); ctx.save(); ctx.translate(x + S / 2, y + S / 2); ctx.scale(k, k); ctx.globalAlpha = 0.5; if (v === 0) { rrect(ctx, -28, -62, 56, 96, 28); ctx.fillStyle = L.sky[0]; ctx.fill(); outline(ctx, L.hall, 4); line(ctx, [[0, -62], [0, 34]], L.hall, 4); } else if (v === 1) { poly(ctx, [[-26, -66], [26, -66], [26, 22], [0, 6], [-26, 22]], L.tunic, 2); goldCrumpet(ctx, 0, -28, 0.9, 0); } else if (v === 2) { poly(ctx, [[-9, 0], [9, 0], [4, 28], [-4, 28]], EARTH.bark, 2); for (let i = 0; i < 3; i++) ball(ctx, Math.sin(t * 7 + i) * 2, -6 - i * 9, 11 - i * 3, FIRE[i], { glossy: false, line: 0 }); } else { box(ctx, -40, 0, 80, 9, 3, EARTH.bark); [0, 1, 2].forEach((i) => box(ctx, -32 + i * 24, -24, 18, 24, 5, SWEETS[(c + i + 60) % 6], 1.6)); } ctx.restore(); } ctx.globalAlpha = 1; return;
  }
  g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ball(ctx, W * 0.14, H * 0.2, 34 * k + 8, CANDY.lemon, { line: 0 });
  for (let i = 0; i < 7; i++) { const span = W + 320, x = ((hash(i, 2) * span - cx * 9 - t * 5) % span + span) % span - 160, y = H * (0.08 + hash(i, 5) * 0.4); ctx.globalAlpha = 0.8; for (const [a, b, r] of [[-26, 4, 17], [0, -5, 24], [27, 4, 18]]) ball(ctx, x + a, y + b, r, WHITE, { glossy: false, line: 0 }); ctx.globalAlpha = 1; }
  for (const [far, high, c] of [[6, 0.56, mix(L.far, L.sky[1], 0.55)], [14, 0.7, mix(L.far, L.sky[1], 0.25)]]) { ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) { const q = (x + cx * far) / 130; ctx.lineTo(x, H * high + (Math.sin(q) + Math.sin(q * 0.53 + far)) * H * 0.045); } ctx.lineTo(W + 20, H); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); if (far === 6) { const go = Math.min(1, s.me.x / m.cols); castle(ctx, W * (0.95 - go * 0.25), H * 0.62, (0.9 + go * 0.9) * k * 1.3, m.look, t); } }
}

// ---- All together ------------------------------------------------------------------------------------------------------------------
export function createCastleScene() {
  const cam = { x: null, y: 0 }; let bits = [], shake = 0, now = 0;
  const burst = (x, y, n, cols, up = 5) => { for (let i = 0; i < n && bits.length < 160; i++) bits.push({ x: x * T, y: y * T, vx: (Math.random() - 0.5) * 320, vy: -Math.random() * up * 60, r: 3 + Math.random() * 5, c: cols[i % cols.length], t: 0 }); };
  return {
    cam, reset() { cam.x = null; bits = []; },
    show(s, e) {
      const L = LOOKS[s.map.look]; if (e.type === 'brick') burst(e.x, e.y, 9, [CANDY.cookie, CANDY.caramel]); if (e.type === 'melt') burst(e.x, e.y, 10, [WHITE, CANDY.cream, CANDY.lemon]); if (e.type === 'block' || e.type === 'hat') burst(e.x, e.y, 8, SWEETS); if (['dizzy', 'bop', 'flip'].includes(e.type)) burst(e.x, e.y - 0.5, 6, [CANDY.lemon, WHITE]); if (e.type === 'splat') burst(e.x, e.y, 8, [CANDY.lemon, CANDY.vanilla], 3);
      if (e.type === 'candy') burst(e.x, e.y, 3, [WHITE, CANDY.lemon], 2); if (e.type === 'crumpet' || e.type === 'key' || e.type === 'flag') burst(e.x, e.y, 16, [CANDY.gold, WHITE, CANDY.mint]); if (['thump', 'stomp', 'gateHit', 'bossBop'].includes(e.type)) { shake = 0.25; burst(e.x, e.y, 8, [L.trim, WHITE], 3); } if (e.type === 'gateDown' || e.type === 'bossDown') { shake = 0.5; burst(e.x, e.y - 1, 50, SWEETS, 9); } if (e.type === 'hatOff') burst(e.x, e.y - 1, 8, [CANDY.mint, CANDY.lemon]); if (e.type === 'land') burst(e.x, e.y, 3, [WHITE], 1); if (e.type === 'out') burst(e.x, e.y - 1, 40, SWEETS, 9);
    },
    draw(ctx, s, W, H, t, dt, pad = { top: 60, bottom: 10 }) {
      const m = s.map, p = s.me, L = LOOKS[m.look], room = H - pad.bottom * 0.55, k = Math.min(Math.max(room / (T * (W < H ? 15 : 13.5)), W / (T * 24)), W / (T * 8.6)); now = t; // (so you can always see what's coming)
      const seeW = W / T / k, seeH = H / T / k, ahead = p.mode === 'fly' ? seeW * 0.2 : Math.max(-1, Math.min(1, p.vx / 7)) * Math.min(3, seeW * 0.16), wantX = Math.max(0, Math.min(Math.max(0, m.cols - seeW), p.x + ahead - seeW / 2)), low = m.rows + pad.bottom / T / k * 0.8 - seeH, wantY = Math.max(Math.min(-pad.top / T / k, low), Math.min(low, p.y - 1 - seeH * (m.tall ? 0.58 : 0.5)));
      if (cam.x == null) { cam.x = wantX; cam.y = wantY; } const e = 1 - Math.exp(-dt * 5); cam.x += (wantX - cam.x) * e; cam.y += (wantY - cam.y) * (1 - Math.exp(-dt * 4));
      behind(ctx, s, W, H, cam.x, cam.y, k, t); shake = Math.max(0, shake - dt); ctx.save(); ctx.scale(k, k); ctx.translate(-cam.x * T + (shake ? Math.sin(t * 70) * shake * 12 : 0), -cam.y * T);
      const c0 = Math.floor(cam.x) - 1, c1 = Math.ceil(cam.x + seeW) + 1, r0 = Math.max(0, Math.floor(cam.y) - 1), r1 = Math.min(m.rows - 1, Math.ceil(cam.y + seeH)), sees = (x, y, w = 2) => x > c0 - w && x < c1 + w && y > r0 - 4 && y < r1 + 5;
      // (under the bottom of the map it goes on and on)
      ctx.fillStyle = mix(L.wall, INK, 0.35); for (let c = Math.max(0, c0); c <= Math.min(m.cols - 1, c1); c++) if (C.tileAt(s, c, m.rows - 1) === '#') ctx.fillRect(c * T, m.rows * T, T + 0.5, 400);
      for (const q of m.movers) if (q.ring && sees(q.ring[0], q.ring[1], 7) && !(q.phase > 0.01)) { const [x, y, rx, ry] = q.ring.map((v) => v * T); ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.globalAlpha = 0.5; ctx.rotate((s.clock / q.period) * TAU); for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.fillStyle = CANDY.toffee; ctx.fillRect(rx * 0.72, -16, rx * 0.2, 32); } ball(ctx, 0, 0, rx * 0.78, CANDY.gold, { glossy: false, line: 3 }); ball(ctx, 0, 0, rx * 0.25, CANDY.toffee); ctx.restore(); ctx.globalAlpha = 1; }
      for (let r = r0; r <= r1; r++) for (let c = Math.max(0, c0); c <= Math.min(m.cols - 1, c1); c++) { const q = C.tileAt(s, c, r); if (q !== ' ') tile(ctx, s, q, c, r, L, t); }
      gateFace(ctx, s, t);
      for (const [x, y, to] of m.pads) if (sees(x, y)) { const px = (x + 0.5) * T, py = y * T; ctx.save(); ctx.translate(px, py); ctx.scale(1, to < 0 ? 1 : -1); const up = C.BEAM * T, g = ctx.createLinearGradient(0, 0, 0, -up); g.addColorStop(0, rgba(CANDY.bubblegum, 0.5)); g.addColorStop(1, rgba(CANDY.bubblegum, 0)); ctx.fillStyle = g; ctx.fillRect(-25, -up, 50, up); box(ctx, -25, -9, 50, 10, 4, CANDY.grape, 2); for (let i = 0; i < 5; i++) { const q = (t * 0.4 + i / 5) % 1; ctx.globalAlpha = 1 - q; line(ctx, [[-13, -18 - q * 240], [0, -31 - q * 240], [13, -18 - q * 240]], i % 2 ? CANDY.mint : CANDY.bubblegum, 5); } ctx.restore(); }
      for (const q of m.movers) { const a = C.moverAt(q, s.clock); if (!sees(a.x, a.y)) continue; const x = a.x * T, y = a.y * T, w = q.wide * T; if (q.look === 'tooth') box(ctx, x - w / 2, y, w, 18, 5, CANDY.gold, 2.2); else { box(ctx, x - w / 2, y, w, 18, 8, CANDY.chocolate, 2.2); for (const d of [-1, 1]) ball(ctx, x + d * (w / 2 - 12), y + 9, 5, CANDY.gold, { line: 1 }); } }
      m.flags.forEach(([x, y], i) => { if (i && sees(x, y) && y > 7.5) flag(ctx, x * T, y * T, t, s.flag >= i, i); });
      for (const q of m.cannons) if (sees(q.x, q.y)) { const x = (q.x + 0.5) * T, y = q.y * T; ctx.save(); ctx.translate(x, y - 20); ctx.scale(q.dir, 1); ctx.rotate(q.lob ? -0.9 : 0); box(ctx, -18, -13, 46, 26, 8, INK, 2); box(ctx, 22, -16, 10, 32, 4, CANDY.gold, 1.6); ctx.restore(); ball(ctx, x - 4, y - 8, 12, EARTH.bark, { glossy: false, line: 2 }); ball(ctx, x - 4, y - 8, 4, CANDY.gold, { line: 1 }); }
      m.sweets.forEach(([x, y], i) => { if (!s.sweets[i] && sees(x, y)) candy(ctx, x * T, y * T, i, t); });
      m.crumpets.forEach(([x, y], i) => { if (!sees(x, y) || (s.got[i] && !(s.found >> i & 1))) return; const o = s.got[i]; if (!o) { ctx.globalAlpha = 0.35 + Math.sin(t * 4) * 0.12; ball(ctx, x * T, y * T, 32, CANDY.lemon, { glossy: false, line: 0 }); ctx.globalAlpha = 1; } goldCrumpet(ctx, x * T, y * T, 1, t, o); });
      if (m.key && !s.key) { const [x, y] = m.key, px = x * T, py = y * T + Math.sin(t * 3) * 4; ball(ctx, px - 12, py, 11, CANDY.gold, { line: 2 }); ball(ctx, px - 12, py, 4.5, L.hall, { glossy: false, line: 1 }); box(ctx, px - 3, py - 3.5, 30, 7, 2, CANDY.gold, 1.4); for (const d of [14, 21]) box(ctx, px + d, py + 2, 5, 9, 1, CANDY.gold, 1); }
      if (m.baby && sees(...m.baby)) baby(ctx, m.baby[0] * T, m.baby[1] * T, t, L.baby, { hop: s.open ? Math.abs(Math.sin(t * 6)) * 14 : 0, k: 1.25 });
      for (const f of s.foes) { if (!sees(f.x, f.y) || (f.kind === 'vane' && f.st === 'off')) continue; const x = f.x * T, y = f.y * T; if (f.kind === 'vane') { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + f.id) * 0.15); oval(ctx, 0, -14, 24, 18, CANDY.tangerine, { line: 2 }); poly(ctx, [[18, -22], [42, -46], [46, -14], [20, -8]], CANDY.cherry, 1.8); ball(ctx, -20, -34, 13, CANDY.tangerine, { line: 1.8 }); eye(ctx, -24, -36, 4.5, -1); poly(ctx, [[-32, -33], [-44, -28], [-31, -26]], CANDY.lemon, 1.3); for (let i = 0; i < 3; i++) ball(ctx, -26 + i * 7, -48, 5, CANDY.cherry, { glossy: false, line: 1 }); for (const d of [-1, 1]) poly(ctx, [[0, -16], [d * 8, -40 - Math.sin(t * 14) * 12], [14, -14]], CANDY.lemon, 1.4); ctx.restore(); } else { shadow(ctx, x, y, 18, 5, 0.25); knight(ctx, x, y, t + f.id, L.tunic, { dir: f.dir, dizzy: f.st !== 'up', hop: f.kind === 'hopper' }); } }
      if (s.boss && !s.boss.gate && sees(s.boss.x, s.boss.y)) { big(ctx, s.boss, s.boss.x * T, s.boss.y * T, t, m.look); if (s.boss.met && s.boss.left > 0) for (let i = 0; i < s.boss.hp; i++) ball(ctx, s.boss.x * T - 26 + i * 26, s.boss.y * T - 166, 8, i < s.boss.left ? CANDY.cherry : EARTH.stone, { line: 1.6 }); }
      for (const b of s.balls) if (sees(b.x, b.y)) { shadow(ctx, b.x * T, b.y * T + 4, 12, 4, 0.15); ball(ctx, b.x * T, b.y * T - 14, 15, m.look === 'ice' ? WHITE : CANDY.lemon, { line: 2 }); if (m.look !== 'ice') oval(ctx, b.x * T, b.y * T - 24, 10, 5, CANDY.caramel, { glossy: false, line: 0 }); }
      for (const q of s.puffs) { const a = q.big ? 1.5 : 0.9; for (let i = 0; i < 3; i++) ball(ctx, q.x * T - Math.sign(q.vx) * i * 9 * a, q.y * T + Math.sin(t * 30 + i * 2) * 3, (12 - i * 3) * a, FIRE[2 - i], { glossy: false, line: 0 }); }
      // Him.
      const blink = p.safe > 0 && !p.back && s.phase === 'play' && Math.sin(t * 24) > 0.3; ctx.save(); if (blink) ctx.globalAlpha = 0.5;
      if (p.mode === 'fly') dragon(ctx, p.x * T, (p.y - 0.5) * T, t, CANDY.cherry, { puff: p.cool > 0.14, tilt: p.vy * 0.03, k: 0.92 }); else {
        const cheer = s.phase !== 'play'; ctx.translate(p.x * T, p.y * T); ctx.scale(1, p.g); if (p.spin > 0) { ctx.translate(0, -32); ctx.rotate(t * 24); ctx.translate(0, 32); } const run = p.ground && Math.abs(p.vx) > 0.4; if (p.back) { const q = CANDY.sky; drawFarmer(ctx, 0, -4, 1, t, { dir: p.dir }); ctx.globalAlpha = 0.35; ball(ctx, 0, -32, 46, q, { line: 2 }); ctx.globalAlpha = 1; } else { drawFarmer(ctx, 0, 0, 1.08, t, { dir: cheer ? 1 : p.dir, hop: cheer ? Math.abs(Math.sin(t * 6)) : 0, action: cheer ? 0.6 : p.ground ? 0 : 0.5, step: run ? p.gait : p.ground ? null : 1.1 }); if (p.hat) { ctx.scale(p.dir, 1); hat(ctx, 0, -58 - (cheer ? Math.abs(Math.sin(t * 6)) * 11 : 0) + Math.sin(t * 3) * 0.8, 1.05); } }
      } ctx.restore();
      bits = bits.filter((b) => { b.t += dt; b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > 0.9) return false; ctx.globalAlpha = 1 - b.t / 0.9; ball(ctx, b.x, b.y, b.r, b.c, { glossy: false, line: 0 }); ctx.globalAlpha = 1; return true; });
      ctx.restore();
      // Lights out: you can see a bit round him (and a lot more when he glows).
      if (m.dark && !p.back) { const x = (p.x - cam.x) * T * k, y = (p.y - 0.8 - cam.y) * T * k, r = (C.knows(s, 'glow') ? 9 : 5) * T * k, g = ctx.createRadialGradient(x, y, r * 0.35, x, y, r); g.addColorStop(0, rgba(INK, 0)); g.addColorStop(1, rgba(INK, 0.86)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    },
  };
}

// ---- The mountain ------------------------------------------------------------------------------------------------------------------
/** Where each level is, all the way up. */
export function spotsFor(W, H) {
  const tall = H > W, top = H * (tall ? 0.2 : 0.24), low = H * 0.86, rows = tall ? 7 : 4;
  return CASTLE_MAPS.map((_, i) => { const c = Math.floor(i / PER), n = i % PER, r = tall ? c : Math.floor(c / 2), y = low - (r / (rows - 1)) * (low - top), alone = !tall && c === 6, half = tall ? W * 0.5 : W * 0.25, x0 = tall || alone ? W * 0.5 : (c % 2 === r % 2 ? W * 0.27 : W * 0.73), step = Math.min(tall ? W * 0.15 : W * 0.085, 92), way = tall ? (c % 2 ? -1 : 1) : (r % 2 ? -1 : 1); return { x: x0 + way * (n - 1.5) * step + half * 0, y, c, n }; });
}
/** doors: [{ open, stars, label, name }], at: which he's by, from/k: on his way from there. */
export function drawMountain(ctx, { doors, x, y, walking, dir }, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, CANDY.sky); g.addColorStop(1, CANDY.cream); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); const spots = spotsFor(W, H), K = Math.min(1, W / 900, H / 620), tall = H > W, small = tall ? Math.min(0.62, W / 620) : Math.max(0.5, K);
  for (let i = 0; i < 5; i++) { const cx = ((hash(i, 3) * (W + 200) + t * 6) % (W + 200)) - 100; for (const [a, b, r] of [[-20, 3, 13], [0, -4, 18], [20, 3, 14]]) ball(ctx, cx + a, H * (0.08 + i * 0.05) + b, r, WHITE, { glossy: false, line: 0 }); }
  poly(ctx, [[-W * 0.1, H + 10], [W * 0.16, H * 0.5], [W * 0.34, H * 0.28], [W * 0.5, H * 0.06], [W * 0.66, H * 0.28], [W * 0.84, H * 0.5], [W * 1.1, H + 10]], mix(EARTH.stone, CANDY.grape, 0.25), 3); poly(ctx, [[W * 0.4, H * 0.18], [W * 0.5, H * 0.06], [W * 0.6, H * 0.18], [W * 0.55, H * 0.165], [W * 0.5, H * 0.2], [W * 0.45, H * 0.165]], WHITE, 2);
  ctx.beginPath(); ctx.moveTo(-10, H + 10); ctx.quadraticCurveTo(W * 0.1, H * 0.62, W * 0.5, H * 0.58); ctx.quadraticCurveTo(W * 0.9, H * 0.62, W + 10, H + 10); ctx.closePath(); ctx.fillStyle = mix(EARTH.grass, CANDY.mint, 0.3); ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
  const last = doors.findLastIndex((d) => d.open); // (castles he hasn't got to yet are in the clouds: who knows what's up there?)
  line(ctx, spots.slice(0, last + 1).map((q) => [q.x, q.y]), CANDY.cream, 13 * small + 4); ctx.setLineDash([10, 9]); line(ctx, spots.slice(0, last + 1).map((q) => [q.x, q.y]), CANDY.caramel, 4); ctx.setLineDash([]);
  for (let c = 6; c >= 0; c--) { const a = spots[c * PER], b = spots[c * PER + 3], cx = (a.x + b.x) / 2, cy = a.y - 13 * small; if (c * PER <= last) castle(ctx, cx, cy, small * (tall ? 0.86 : 0.8), CASTLES[c].look, t, doors[c * PER + 3].stars > 0); else for (const [d, e, r] of [[-38, 0, 22], [-8, -12, 30], [26, 0, 25]]) ball(ctx, cx + d * small * 1.3, cy - 22 * small + e, r * small * 1.2, WHITE, { glossy: false, line: 1 }); }
  spots.forEach((q, i) => { const d = doors[i]; if (i > last) return; const r = 15 * small + 5; ball(ctx, q.x, q.y, r, d.stars ? CANDY.mint : CANDY.lemon, { line: 2.2 }); ctx.fillStyle = INK; ctx.font = `800 ${Math.round(r * 1.05)}px "Baloo 2", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(q.n + 1), q.x, q.y + 1); for (let n = 0; n < 3; n++) goldCrumpet(ctx, q.x + (n - 1) * r * 0.85, q.y + r + 7 * small, 0.25 * small + 0.06, 0, n >= d.stars); });
  drawFarmer(ctx, x, y - 6, 0.62 * small + 0.3, t, { dir, step: walking ? t * 14 : null });
}
/** Somebody saying something. who: mother, baby (c: which castle), boss. */
export function drawTalk(ctx, { who, c, text, k }, W, H, t) {
  ctx.fillStyle = rgba(INK, 0.5); ctx.fillRect(0, 0, W, H); const narrow = W < 620, w = Math.min(W - 28, 620), size = narrow ? 19 : 24, x = W / 2 - w / 2; ctx.font = `800 ${size}px "Baloo 2", system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const pic = narrow ? 92 : 150, lines = []; let at = ''; for (const word of text.split(' ')) { const next = at ? `${at} ${word}` : word; if (ctx.measureText(next).width > w - pic - 44 && at) { lines.push(at); at = word; } else at = next; } lines.push(at);
  const h = Math.max(pic + 20, lines.length * size * 1.3 + 66), y = H * 0.46 - h / 2 + (1 - Math.min(1, k * 5)) * 30; box(ctx, x, y, w, h, 24, CANDY.cream, 3); const px = x + pic / 2 + 12, py = y + h / 2, z = narrow ? 0.72 : 1.1;
  if (who === 'mother') mother(ctx, px, py + 8, t, z * 0.95); else if (who === 'baby') baby(ctx, px, py + 44 * z, t, LOOKS[CASTLES[c].look].baby, { k: z * 1.45, hop: Math.abs(Math.sin(t * 4)) * 8 }); else big(ctx, { st: 'up', left: 1, y: 0, y0: 0, dir: 1 }, px, py + 60 * z, t, CASTLES[c].look);
  ctx.font = `800 ${size}px "Baloo 2", system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = CANDY.darkChocolate; const show = Math.floor(k * 45); let n = 0; lines.forEach((l, i) => { ctx.fillText(l.slice(0, Math.max(0, show - n)), x + pic + 26, y + 42 + i * size * 1.3); n += l.length; });
  if (show > n) { const bx = x + w - 40, by = y + h - 26 + Math.sin(t * 6) * 3; poly(ctx, [[bx - 11, by - 9], [bx + 11, by], [bx - 11, by + 9]], CANDY.strawberry, 1.8); }
}
