// Drawing for The Deep Down's sneaking levels (denmaps.js): roots and worms, crystals, ice, clockwork, dreams, and the
// Emperor's cellar. Every map's made from a number, so nothing here has a place of its own: it all goes by the rooms.
import { CANDY, EARTH } from '../art/palette.js';
import { THINGS as SHOW } from './showart.js';
import { THINGS as HOT } from './hotart.js';
import { GIANT_LOOKS } from './showmaps.js';
import { ball, hash, litFill, mix, outline, oval, poly, rrect, shade, sparkle } from '../art/kit.js';

const TAU = Math.PI * 2, T = 48, WHITE = '#ffffff', INK = CANDY.licorice, NIGHT = mix(CANDY.blueberry, CANDY.blackberry, 0.55), ICE = mix(CANDY.sky, WHITE, 0.6), BRASS = mix(CANDY.gold, CANDY.toffee, 0.25), WOOD = mix(EARTH.bark, CANDY.caramel, 0.35);
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, edge = 1.6) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const curve = (ctx, a, b, c, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(...b, ...c); ctx.stroke(); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };

export const WALLS = { garden: mix(EARTH.soilDark, CANDY.caramel, 0.22), crystal: mix(CANDY.grape, CANDY.blackberry, 0.62), frost: mix(CANDY.sky, CANDY.blueberry, 0.35), cogs: mix(mix(EARTH.bark, CANDY.tangerine, 0.18), CANDY.licorice, 0.35), moon: NIGHT, royal: mix(CANDY.berryRed, CANDY.blackberry, 0.45), dino: mix(CANDY.caramel, EARTH.soilDark, 0.55), circus: mix(CANDY.berryRed, CANDY.grape, 0.45), base: mix(CANDY.blueberry, EARTH.stone, 0.3), nursery: mix(CANDY.grape, CANDY.sky, 0.45), giant: mix(EARTH.soilDark, CANDY.caramel, 0.3),
  toasty: mix(CANDY.caramel, CANDY.chocolate, 0.45), popcorn: mix(CANDY.toffee, CANDY.berryRed, 0.35), bubbly: mix(CANDY.berryRed, CANDY.darkChocolate, 0.35), dragon: mix(CANDY.cherry, CANDY.berryRed, 0.65) };
/** Its walls, top to bottom. */
export function manyWalls(ctx, m) { const g = ctx.createLinearGradient(0, 0, 0, m.rows * T), n = GIANT_LOOKS.length; GIANT_LOOKS.forEach((look, i) => { const y = (q) => Math.max(0, Math.min(1, (9 + i * 11 + q) / m.rows)); g.addColorStop(i ? y(-8.4) : 0, WALLS[look]); g.addColorStop(i < n - 1 ? y(1) : 1, WALLS[look]); }); return g; }
export const OUTSIDE = {
  garden: [mix(EARTH.soilLight, EARTH.grassDark, 0.2), mix(EARTH.soilDark, CANDY.chocolate, 0.3), EARTH.soilDark], crystal: [mix(EARTH.stone, CANDY.grape, 0.4), mix(CANDY.grape, CANDY.blackberry, 0.75), CANDY.bubblegum], frost: [WHITE, mix(CANDY.sky, WHITE, 0.35), CANDY.sky],
  cogs: [mix(EARTH.stone, CANDY.toffee, 0.4), mix(EARTH.bark, CANDY.licorice, 0.5), BRASS], moon: [mix(CANDY.grape, CANDY.sky, 0.35), mix(CANDY.blueberry, CANDY.blackberry, 0.7), CANDY.lemon], royal: [mix(CANDY.cherry, CANDY.toffee, 0.35), mix(CANDY.berryRed, CANDY.blackberry, 0.7), CANDY.gold],
  dino: [mix(CANDY.peanut, CANDY.caramel, 0.4), mix(EARTH.soil, CANDY.chocolate, 0.3), CANDY.cream], circus: [mix(CANDY.cherry, CANDY.tangerine, 0.3), mix(CANDY.berryRed, CANDY.blackberry, 0.6), CANDY.lemon], base: [mix(EARTH.stone, WHITE, 0.45), mix(EARTH.stone, CANDY.blueberry, 0.55), WHITE], giant: [mix(EARTH.soilLight, CANDY.caramel, 0.4), mix(EARTH.soilDark, CANDY.chocolate, 0.4), CANDY.lemon], nursery: [mix(CANDY.bubblegum, WHITE, 0.3), mix(CANDY.grape, CANDY.bubblegum, 0.35), CANDY.lemon],
  toasty: [mix(EARTH.soil, CANDY.tangerine, 0.25), mix(EARTH.soilDark, CANDY.tangerine, 0.25), CANDY.tangerine], popcorn: [mix(EARTH.soilDark, CANDY.tangerine, 0.35), mix(EARTH.soilDark, CANDY.cherry, 0.3), CANDY.lemon], bubbly: [mix(CANDY.darkChocolate, CANDY.cherry, 0.25), mix(CANDY.darkChocolate, CANDY.cherry, 0.45), CANDY.tangerine], dragon: [mix(CANDY.darkChocolate, CANDY.cherry, 0.4), mix(CANDY.darkChocolate, CANDY.tangerine, 0.5), CANDY.lemon],
};
/** What the shelves are made of. */
const SHELF = { garden: WOOD, crystal: mix(CANDY.grape, WHITE, 0.45), frost: ICE, cogs: BRASS, moon: mix(CANDY.lemon, CANDY.cream, 0.5), royal: CANDY.gold, dino: mix(CANDY.cream, CANDY.caramel, 0.25), circus: CANDY.lemon, base: mix(EARTH.stone, WHITE, 0.55), nursery: CANDY.mint, toasty: CANDY.cookie, popcorn: CANDY.vanilla, bubbly: mix(CANDY.chocolate, CANDY.cherry, 0.2), dragon: CANDY.gold };
const FLOOR = { garden: EARTH.grassDark, crystal: mix(CANDY.grape, WHITE, 0.3), frost: WHITE, cogs: BRASS, moon: mix(CANDY.blueberry, WHITE, 0.45), royal: CANDY.cherry, dino: CANDY.caramel, circus: CANDY.peanut, base: mix(EARTH.stone, WHITE, 0.4), nursery: CANDY.bubblegum, giant: CANDY.caramel, toasty: CANDY.caramel, popcorn: CANDY.toffee, bubbly: CANDY.cherry, dragon: CANDY.tangerine };
/** The Giant Burrow has seven floors, each like a different place: which is this row in? */
const lookAt = (y) => GIANT_LOOKS[Math.max(0, Math.min(6, Math.floor((y + 1) / 11)))];
/** The edge of the floor. */
export const floorOf = (look) => FLOOR[look];

export function shelf(ctx, look, x, y, w, i) {
  if (look === 'giant') look = lookAt(y);
  const c = SHELF[look], px = x * T, py = y * T, wide = w * T;
  if (look === 'frost') { box(ctx, px + 1, py - 1, wide - 2, 14, 6, c); for (let k = 0; k < w * 2; k++) poly(ctx, [[px + 6 + k * 24, py + 12], [px + 18 + k * 24, py + 12], [px + 12 + k * 24, py + 20 + hash(i, k) * 12]], c, 1.2); return; }
  if (look === 'moon') { for (let k = 0; k < w * 2; k++) ball(ctx, px + 13 + k * ((wide - 26) / (w * 2 - 1)), py + 10, 12, mix(CANDY.cream, WHITE, 0.5), { glossy: false, line: 1.4 }); box(ctx, px + 1, py - 1, wide - 2, 13, 6, mix(CANDY.cream, WHITE, 0.6), 0); return; }
  box(ctx, px + 1, py - 1, wide - 2, 14, look === 'garden' ? 7 : 4, c, 1.8);
  if (look === 'garden') { for (let k = 0; k < w; k++) curve(ctx, [px + 14 + k * T, py + 12], [px + 8 + k * T, py + 24], [px + 18 + k * T, py + 30 + hash(i, k) * 8], WOOD, 3); line(ctx, [[px + 10, py + 5], [px + wide - 12, py + 5]], shade(c, 0.25), 1.6); }
  if (look === 'crystal') for (let k = 0; k < w; k++) poly(ctx, [[px + 12 + k * T, py + 12], [px + 34 + k * T, py + 12], [px + 23 + k * T, py + 30]], [CANDY.bubblegum, CANDY.sky, CANDY.mint][(i + k) % 3], 1.4);
  if (look === 'cogs') for (let k = 0; k <= w; k++) ball(ctx, px + 8 + k * ((wide - 16) / w), py + 6, 3.4, mix(EARTH.stone, WHITE, 0.4), { line: 1 });
  if (look === 'circus') for (let k = 0; k < w * 2; k++) poly(ctx, [[px + 2 + k * 24, py + 13], [px + 24 + k * 24, py + 13], [px + 13 + k * 24, py + 25]], k % 2 ? CANDY.cherry : WHITE, 1.2);
  if (look === 'dino') for (const d of [0, 1]) for (const q of [-4, 5]) ball(ctx, px + (d ? wide - 5 : 5), py + 6 + q, 7, c, { glossy: false, line: 1.5 }); // (a great big bone)
  if (HOT[look]) for (let k = 0; k < w; k++) { ctx.beginPath(); ctx.moveTo(px + 10 + k * T, py + 12); ctx.quadraticCurveTo(px + 20 + k * T, py + 30 + hash(i, k) * 14, px + 30 + k * T, py + 12); ctx.closePath(); ctx.fillStyle = k % 2 ? CANDY.tangerine : CANDY.lemon; ctx.fill(); outline(ctx, CANDY.tangerine, 1.3); } // (something's melting off it)
  if (look === 'base') for (let k = 0; k <= w; k++) ball(ctx, px + 8 + k * ((wide - 16) / w), py + 6, 3.4, k % 2 ? CANDY.cherry : CANDY.mint, { line: 1 });
  if (look === 'nursery') for (let k = 0; k < w; k++) ball(ctx, px + 24 + k * T, py + 6, 4.5, PAL[(i + k) % 6], { line: 1 });
  if (look === 'royal') { for (let k = 0; k < w * 2; k++) { ctx.beginPath(); ctx.arc(px + 12 + k * 24, py + 13, 11, 0, Math.PI); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.2); } }
}

// ---- What's on the walls ------------------------------------------------------------------------------------------------
function cog(ctx, x, y, r, a, c) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); for (let i = 0; i < 9; i++) { ctx.save(); ctx.rotate((i / 9) * TAU); box(ctx, -r * 0.17, -r * 1.16, r * 0.34, r * 0.4, 2, c, 1.3); ctx.restore(); } ball(ctx, 0, 0, r * 0.9, c, { glossy: false, line: 1.8 }); ball(ctx, 0, 0, r * 0.3, shade(c, 0.35), { glossy: false, line: 1.2 }); ctx.restore(); }
function carrot(ctx, x, y, k, c) { for (const d of [-1, 0, 1]) curve(ctx, [x, y], [x + d * 6, y - 12 * k], [x + d * 13 * k, y - 20 * k], EARTH.leafDark ?? EARTH.grassDark, 4); poly(ctx, [[x - 13 * k, y], [x + 13 * k, y], [x + 3 * k, y + 50 * k], [x - 1 * k, y + 58 * k]], c, 1.8); for (const q of [14, 26]) line(ctx, [[x - 8 * k, y + q * k], [x, y + (q + 2) * k]], shade(c, 0.25), 1.8); }
function gem(ctx, x, y, h, c, lean = 0) { const w = h * 0.24; poly(ctx, [[x - w, y], [x - w + lean, y - h * 0.72], [x + lean * 1.3, y - h], [x + w + lean, y - h * 0.72], [x + w, y]], c, 2); poly(ctx, [[x - w, y], [x - w + lean, y - h * 0.72], [x + lean * 1.3, y - h], [x + lean * 0.6, y - h * 0.66], [x - w * 0.2, y]], mix(c, WHITE, 0.45), 0); }
const PAL = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape];

/** things[look]: a few sorts each. (x, y): the middle of the wall and the floor; top: the ceiling. */
const THINGS = { ...SHOW, ...HOT,
  garden: [
    (ctx, x, y, top, t, i) => carrot(ctx, x, top, 0.8 + hash(i, 2) * 0.35, i % 3 ? CANDY.tangerine : mix(CANDY.strawberry, WHITE, 0.2)),
    (ctx, x, y, top) => { for (const d of [-1, 0, 1]) { curve(ctx, [x + d * 16, top], [x + d * 34, top + 26], [x + d * 12, top + 48 + d * 9], WOOD, 6 - Math.abs(d)); curve(ctx, [x + d * 24, top + 24], [x + d * 40, top + 30], [x + d * 44, top + 44], WOOD, 3); } },
    (ctx, x, y, top, t, i) => { const w = Math.sin(t * 1.4 + i), wy = y - 84; ball(ctx, x, wy, 23, shade(WALLS.garden, 0.3), { glossy: false, line: 2 }); for (let k = 0; k < 4; k++) ball(ctx, x + 6 - k * 7, wy + 6 - k * k * 1.2 + w * k * 0.8, 9.5, CANDY.bubblegum, { glossy: k === 3, line: 1.4 }); for (const d of [-3.5, 3.5]) ball(ctx, x - 17 + d, wy - 7 + w * 2.4, 1.9, INK, { line: 0 }); },
    (ctx, x, y, top, t, i) => { box(ctx, x - 40, y - 42, 80, 42, 5, WOOD, 2); for (const q of [14, 28]) line(ctx, [[x - 37, y - q], [x + 37, y - q]], shade(WOOD, 0.3), 2); for (let k = 0; k < 4; k++) ball(ctx, x - 26 + k * 17, y - 46 - (k % 2) * 5, 11, [CANDY.cherry, CANDY.caramel, EARTH.leaf ?? CANDY.lime, CANDY.tangerine][(k + i) % 4], { line: 1.4 }); },
  ],
  crystal: [
    (ctx, x, y, top, t, i) => { glow(ctx, x, y - 34, 74, PAL[(i * 2 + 3) % 6], 0.28); gem(ctx, x - 21, y, 44, PAL[(i + 3) % 6], -9); gem(ctx, x + 20, y, 52, PAL[(i + 5) % 6], 9); gem(ctx, x, y, 78, PAL[(i * 2 + 3) % 6]); sparkle(ctx, x - 8, y - 58, 8, t + i, WHITE); },
    (ctx, x, y, top, t, i) => { ctx.save(); ctx.translate(x, top); ctx.scale(1, -1); gem(ctx, -15, 0, 34, PAL[(i + 4) % 6]); gem(ctx, 14, 0, 26, PAL[(i + 1) % 6]); gem(ctx, 0, 0, 50, PAL[(i + 3) % 6]); ctx.restore(); },
    (ctx, x, y, top, t, i) => { for (let k = 0; k < 6; k++) sparkle(ctx, x - 44 + k * 17, y - 74 - hash(i, k) * 34, 4 + hash(k, i) * 5, t * 1.2 + k * 1.7, [WHITE, CANDY.bubblegum, CANDY.sky][k % 3]); },
  ],
  frost: [
    (ctx, x, y, top, t, i) => { for (let k = 0; k < 5; k++) { const h = 24 + hash(i, k) * 38, px = x - 38 + k * 19; poly(ctx, [[px - 8, top - 2], [px + 8, top - 2], [px, top + h]], ICE, 1.6); line(ctx, [[px - 3, top + 4], [px - 1, top + h * 0.6]], WHITE, 2); } },
    (ctx, x, y) => { ball(ctx, x, y - 20, 22, WHITE, { line: 1.8 }); ball(ctx, x, y - 50, 16, WHITE, { line: 1.8 }); for (const d of [-5, 5]) ball(ctx, x + d, y - 53, 2.2, INK, { line: 0 }); poly(ctx, [[x, y - 50], [x + 14, y - 46], [x, y - 45]], CANDY.tangerine, 1); line(ctx, [[x - 13, y - 38], [x + 13, y - 38]], CANDY.cherry, 6); line(ctx, [[x + 9, y - 37], [x + 13, y - 22]], CANDY.cherry, 6); },
    (ctx, x, y, top, t, i) => { const c = [CANDY.bubblegum, CANDY.mint, CANDY.lemon][i % 3]; poly(ctx, [[x - 17, y - 44], [x + 17, y - 44], [x, y - 2]], CANDY.caramel, 1.8); for (const d of [-7, 3]) line(ctx, [[x + d - 4, y - 42], [x + d + 5, y - 20]], shade(CANDY.caramel, 0.22), 1.6); ball(ctx, x, y - 56, 20, c, { line: 1.8 }); ball(ctx, x + 2, y - 78, 6, CANDY.cherry, { line: 1.3 }); },
    (ctx, x, y, top, t, i) => { const fy = y - 92, a = t * 0.25 + i; for (let k = 0; k < 6; k++) { const q = a + (k * TAU) / 6, dx = Math.cos(q), dy = Math.sin(q); line(ctx, [[x, fy], [x + dx * 24, fy + dy * 24]], WHITE, 3.4); for (const s of [-0.5, 0.5]) line(ctx, [[x + dx * 14, fy + dy * 14], [x + dx * 14 + Math.cos(q + s) * 9, fy + dy * 14 + Math.sin(q + s) * 9]], WHITE, 2.6); } },
  ],
  cogs: [
    (ctx, x, y, top, t, i) => { const wy = y - 78; cog(ctx, x - 17, wy, 24, t * 0.6 + i, mix(BRASS, CANDY.cream, 0.15)); cog(ctx, x + 23, wy + 18, 16, -t * 0.9 - i, mix(CANDY.tangerine, CANDY.toffee, 0.4)); },
    (ctx, x, y, top) => { const c = mix(CANDY.tangerine, CANDY.toffee, 0.5); for (const d of [-12, 12]) { line(ctx, [[x + d, top], [x + d, y]], shade(c, 0.35), 13); line(ctx, [[x + d, top], [x + d, y]], c, 9.5); line(ctx, [[x + d - 2.4, top], [x + d - 2.4, y]], mix(c, WHITE, 0.45), 2.2); } for (const q of [0.3, 0.72]) box(ctx, x - 22, top + (y - top) * q, 44, 11, 4, BRASS, 1.6); },
    (ctx, x, y, top, t, i) => { const wy = y - 82; ball(ctx, x, wy, 27, BRASS, { line: 2 }); ball(ctx, x, wy, 21, CANDY.cream, { glossy: false, line: 1.4 }); for (let k = 0; k < 12; k++) line(ctx, [[x + Math.cos((k * TAU) / 12) * 16, wy + Math.sin((k * TAU) / 12) * 16], [x + Math.cos((k * TAU) / 12) * 18, wy + Math.sin((k * TAU) / 12) * 18]], INK, 2); const a = Math.floor(t + i) * 0.524; line(ctx, [[x, wy], [x + Math.cos(a) * 14, wy + Math.sin(a) * 14]], CANDY.cherry, 3); line(ctx, [[x, wy], [x + Math.cos(a / 12) * 9, wy + Math.sin(a / 12) * 9]], INK, 3.6); },
    (ctx, x, y, top, t, i) => { box(ctx, x - 34, y - 36, 68, 36, 5, [CANDY.cherry, CANDY.sky, CANDY.mint][i % 3], 2); line(ctx, [[x - 14, y - 38], [x - 14, y - 48], [x + 14, y - 48], [x + 14, y - 38]], INK, 4); box(ctx, x - 6, y - 30, 12, 9, 2, BRASS, 1.3); line(ctx, [[x - 33, y - 21], [x + 33, y - 21]], rgba(INK, 0.35), 2); },
  ],
  moon: [
    (ctx, x, y, top, t, i) => { const wy = y - 96; glow(ctx, x, wy, 74, CANDY.lemon, 0.3); const c = mix(CANDY.lemon, CANDY.cream, 0.5); ctx.beginPath(); ctx.arc(x, wy, 26, -1.25, 1.25, true); ctx.quadraticCurveTo(x - 12, wy, x + 26 * Math.cos(1.25), wy - 26 * Math.sin(1.25)); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 14, wy - 10, 40, c); ctx.fill(); outline(ctx, c, 2); curve(ctx, [x - 20, wy + 1], [x - 16, wy + 5], [x - 11, wy + 2], INK, 2); sparkle(ctx, x + 26, wy - 16, 7, t + i, WHITE); },
    (ctx, x, y, top, t, i) => { for (let k = 0; k < 4; k++) { const px = x - 39 + k * 26, h = 22 + hash(i, k) * 34 + Math.sin(t + k) * 2; line(ctx, [[px, top], [px, top + h]], rgba(WHITE, 0.55), 1.8); star(ctx, px, top + h + 9, 10, [CANDY.lemon, CANDY.bubblegum, CANDY.sky, CANDY.mint][(k + i) % 4]); } },
    (ctx, x, y, top, t, i) => { const c = [CANDY.strawberry, CANDY.sky, CANDY.mint][i % 3]; for (const d of [-46, 42]) box(ctx, x + d, y - 46, 7, 46, 3, WOOD, 1.6); box(ctx, x - 40, y - 24, 82, 19, 6, WHITE, 1.6); box(ctx, x - 16, y - 27, 58, 22, 7, c, 1.8); for (let k = 0; k < 3; k++) star(ctx, x + 1 + k * 16, y - 16, 5, CANDY.cream, 0); oval(ctx, x - 28, y - 29, 13, 7, WHITE, { glossy: false, line: 1.4 }); },
    (ctx, x, y, top, t, i) => { const c = mix(CANDY.caramel, CANDY.cream, 0.25); for (const d of [-1, 1]) { ball(ctx, x + d * 11, y - 56, 7, c, { line: 1.5 }); oval(ctx, x + d * 13, y - 6, 9, 7, c, { line: 1.5 }); } oval(ctx, x, y - 20, 17, 19, c, { line: 1.7 }); ball(ctx, x, y - 45, 15, c, { line: 1.7 }); for (const d of [-5, 5]) curve(ctx, [x + d - 3, y - 47], [x + d, y - 44], [x + d + 3, y - 47], INK, 1.8); ball(ctx, x, y - 41, 2.4, INK, { line: 0 }); box(ctx, x - 9, y - 33, 18, 6, 3, PAL[i % 6], 1.2); },
  ],
  royal: [
    (ctx, x, y, top, t, i) => { const c = [CANDY.grape, CANDY.blueberry, CANDY.cherry][i % 3]; poly(ctx, [[x - 21, top], [x + 21, top], [x + 21, top + 58], [x, top + 46], [x - 21, top + 58]], c, 2); line(ctx, [[x - 24, top + 3], [x + 24, top + 3]], CANDY.gold, 5); crown(ctx, x, top + 32, 0.62); },
    (ctx, x, y, top, t, i) => { const wy = y - 92; box(ctx, x - 27, wy - 30, 54, 62, 6, CANDY.gold, 2.2); box(ctx, x - 20, wy - 23, 40, 48, 3, mix([CANDY.sky, CANDY.mint, CANDY.bubblegum][i % 3], WHITE, 0.35), 1.2); const c = [CANDY.cherry, CANDY.chocolate, CANDY.grape][i % 3]; oval(ctx, x, wy + 19, 15, 9, c, { line: 1.3 }); ball(ctx, x, wy + 3, 11, c, { line: 1.5 }); for (const d of [-4, 4]) { ball(ctx, x + d, wy + 2, 2.6, WHITE, { glossy: false, line: 0 }); ball(ctx, x + d, wy + 2.4, 1.4, INK, { glossy: false, line: 0 }); } crown(ctx, x, wy - 8, 0.5); },
    (ctx, x, y, top, t, i) => { line(ctx, [[x, y - 3], [x, y - 58]], CANDY.gold, 5); curve(ctx, [x - 21, y - 58], [x, y - 36], [x + 21, y - 58], CANDY.gold, 5); oval(ctx, x, y - 3, 17, 5, CANDY.gold, { line: 1.6 }); for (const d of [-21, 0, 21]) { box(ctx, x + d - 4, y - 78, 8, 20, 2, CANDY.cream, 1.2); const f = Math.sin(t * 7 + d + i) * 1.4; glow(ctx, x + d, y - 86, 34, CANDY.lemon, 0.3); poly(ctx, [[x + d - 4.5, y - 82], [x + d + f, y - 98], [x + d + 4.5, y - 82]], CANDY.tangerine, 1); } },
    (ctx, x, y, top, t, i) => { box(ctx, x - 38, y - 34, 76, 34, 5, WOOD, 2); box(ctx, x - 40, y - 54, 80, 23, 10, WOOD, 2); for (const d of [-26, 20]) box(ctx, x + d, y - 54, 7, 54, 2, CANDY.gold, 1.3); box(ctx, x - 9, y - 37, 16, 15, 4, CANDY.gold, 1.6); if (i % 2) crown(ctx, x, y - 66, 0.7); },
  ],
};
function star(ctx, x, y, r, c, edge = 1.3) { poly(ctx, Array.from({ length: 10 }, (_, i) => { const q = -Math.PI / 2 + (i * TAU) / 10, d = i % 2 ? r * 0.48 : r; return [x + Math.cos(q) * d, y + Math.sin(q) * d]; }), c, edge); }
function crown(ctx, x, y, k) { poly(ctx, [[-22, 10], [-26, -14], [-11, -2], [0, -20], [11, -2], [26, -14], [22, 10]].map(([a, b]) => [x + a * k, y + b * k]), CANDY.gold, 1.6); for (const [a, b, c] of [[-26, -15, CANDY.cherry], [0, -21, CANDY.sky], [26, -15, CANDY.mint]]) ball(ctx, x + a * k, y + b * k, 4.5 * k, c, { line: 1 }); }

/** Daylight where you come in, and things on every wall. */
function walls(look) {
  return (ctx, t, seesX, loud, s) => {
    const m = s.map, [dx, dy] = m.lanterns[0], way = dx < m.cols / 2 ? 1 : -1, ex = (way > 0 ? dx - 1 : dx + 2) * T, g = ctx.createLinearGradient(ex, 0, ex + way * 5 * T, 0);
    g.addColorStop(0, rgba(CANDY.lemon, 0.42)); g.addColorStop(1, rgba(CANDY.lemon, 0)); ctx.fillStyle = g; ctx.fillRect(Math.min(ex, ex + way * 5 * T), (dy - 9) * T, 5 * T, 9 * T);
    m.rooms.forEach(([x, y, w, h], r) => {
      if (h < 5) return; // (the necks are too low to hang things in)
      const n = Math.max(1, Math.floor(w / 4)), floor = y + h, kinds = THINGS[look === 'giant' ? lookAt(floor - 1) : look];
      for (let i = 0; i < n; i++) {
        const px = x + ((i + 0.5) * w) / n + (hash(r, i, 3) - 0.5) * 0.8, kind = (r * 3 + i + (hash(r, i) > 0.6 ? 1 : 0)) % kinds.length; if (!seesX(px)) continue;
        if (m.queen && Math.abs(px - m.queen.x) < 5 && floor === m.queen.y) continue;
        ctx.save(); ctx.globalAlpha = 0.72; kinds[kind](ctx, px * T, floor * T, y * T, t, r * 7 + i); ctx.restore(); // (a bit faint: it's behind everything)
      }
    });
  };
}
export const DECO = Object.fromEntries([...Object.keys(THINGS), 'giant'].map((look) => [look, walls(look)]));
