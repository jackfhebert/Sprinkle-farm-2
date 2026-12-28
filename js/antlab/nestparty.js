// The Forever Picnic's adventure levels, drawn: the sunny meadow, the first barn (and what's under it), the tea party, and
// everybody who's come. Everything else in them is drawn by the arc it's from (nestscene.js asks this file first).
// (PRD §8.0: palette colours only, light from the top-left, darker outlines, soft shadows.)
import { standingAnt } from './under.js';
import { bigBee } from './nestsky.js';
import { pirate } from './nestsea.js';
import { grandpa } from './nestdream.js';
import { drawRaccoon } from './nightart.js';
import { badger } from './paperart.js';
import { dragon } from './dropart.js';
import { ginger } from './toyart.js';
import { drawWhale } from './podart.js';
import { maestro } from './songart.js';
import { drawCousin, platypus } from './picnicart.js';
import { drawFarmer, drawFox } from '../art/characters.js';
import { drawPossum, drawSkunk } from '../art/critters.js';
import { drawMoflin } from '../art/moflin.js';
import { drawDino } from '../art/disasters2.js';
import { dragonHead } from '../art/sea.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball as litBall, hash, litFill, mix, outline, oval as litOval, poly, rrect, shade, shadow, sparkle } from '../art/kit.js';

const T = 48, TAU = Math.PI * 2, WHITE = '#ffffff', INK = CANDY.licorice, WOOD = mix(EARTH.bark, CANDY.caramel, 0.4), BRASS = mix(CANDY.gold, CANDY.toffee, 0.25), GRASS = mix(CANDY.lime, EARTH.grassLight, 0.5), PICKLE = mix(CANDY.lime, EARTH.grassDark, 0.35), RED = mix(CANDY.cherry, CANDY.berryRed, 0.4);
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const ball = (ctx, x, y, r, c, w = 1.4) => litBall(ctx, x, y, r, c, { line: w }), oval = (ctx, x, y, rx, ry, c, w = 1.4, rot = 0) => litOval(ctx, x, y, rx, ry, c, { line: w, rot });
const dot = (ctx, x, y, r, c) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c; ctx.fill(); };
const box = (ctx, x, y, w, h, r, c, edge = 1.6) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h), c); ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
const arc = (ctx, x, y, r, a, b, c, w) => { ctx.beginPath(); ctx.arc(x, y, r, a, b); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const words = (ctx, text, x, y, size, c, edge = INK) => { ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = edge; ctx.strokeText(text, x, y); ctx.fillStyle = c; ctx.fillText(text, x, y); };
const ease = (k) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };
const near = (s, x, y, far = 3.2) => Math.abs(s.me.x - x) < far && Math.abs(s.me.y - y) < 4.5;

export const WALLS = { meadow: mix(CANDY.sky, WHITE, 0.55), barn: mix(EARTH.soilDark, CANDY.grape, 0.25), tea: mix(CANDY.blueberry, CANDY.grape, 0.4) };
export const OUTSIDE = { meadow: [GRASS, mix(EARTH.grassDark, CANDY.mint, 0.25), CANDY.lemon], barn: [mix(EARTH.soil, CANDY.grape, 0.15), mix(EARTH.soilDark, CANDY.blackberry, 0.35), CANDY.lime], tea: [GRASS, mix(EARTH.grassDark, CANDY.mint, 0.3), CANDY.bubblegum] };
export const TURF = GRASS;
export const HIDE = { meadow: 'a bush', doors: 'something big', barn: 'a hay bale', tea: 'a rose bush' };
/** Out of doors: the ground's grass, and the hills are ours to draw. */
export const outdoors = (m) => ['meadow', 'barn', 'tea'].includes(m.deco);

// ---- Behind everything -----------------------------------------------------------------------------------------------
function sky(ctx, m, bands, high) { const g = ctx.createLinearGradient(0, 0, 0, high * T); bands.forEach((c, i) => g.addColorStop(i / (bands.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(-T, 0, (m.cols + 2) * T, high * T); }
function cloud(ctx, x, y, k, c = WHITE) { for (const [dx, dy, r] of [[-34, 4, 20], [-10, -8, 27], [20, -3, 23], [40, 7, 15]]) dot(ctx, x + dx * k, y + dy * k + 5 * k, r * k, mix(c, CANDY.sky, 0.28)); for (const [dx, dy, r] of [[-34, 4, 20], [-10, -8, 27], [20, -3, 23], [40, 7, 15]]) dot(ctx, x + dx * k, y + dy * k, r * k, c); }
function sun(ctx, x, y, r, t) { glow(ctx, x, y, r * 4.5, CANDY.lemon, 0.7); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 0.12; line(ctx, [[x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3], [x + Math.cos(a) * r * 1.65, y + Math.sin(a) * r * 1.65]], CANDY.lemon, r * 0.16); } ball(ctx, x, y, r, CANDY.lemon, 2.4); for (const d of [-1, 1]) dot(ctx, x + d * r * 0.3, y - r * 0.1, r * 0.09, INK); arc(ctx, x, y + r * 0.08, r * 0.35, 0.3, Math.PI - 0.3, INK, r * 0.07); }
function flower(ctx, x, y, k, c, t, i) { const w = Math.sin(t * 1.6 + i) * 3; line(ctx, [[x, y], [x + w, y - 17 * k]], EARTH.grassDark, 2.6); for (let j = 0; j < 5; j++) dot(ctx, x + w + Math.cos(j * TAU / 5) * 5 * k, y - 17 * k + Math.sin(j * TAU / 5) * 5 * k, 4 * k, c); dot(ctx, x + w, y - 17 * k, 3 * k, c === CANDY.lemon ? CANDY.tangerine : CANDY.lemon); }
function farHills(ctx, m, seesX, floor, cs, tall) { cs.forEach((c, j) => { for (let i = -1; i < m.cols / 9 + 1; i++) { const x = (i * 9 + j * 4.5) * T; if (!seesX(i * 9 + j * 4.5) && !seesX(i * 9 + j * 4.5 + 6) && !seesX(i * 9 + j * 4.5 - 6)) continue; ctx.beginPath(); ctx.ellipse(x, floor * T, 6.4 * T, (tall - j * 1.6 + hash(i, j) * 1.4) * T, 0, Math.PI, 0); ctx.fillStyle = c; ctx.fill(); } }); }
function meadowSky(ctx, t, seesX, loud, s) {
  const m = s.map; sky(ctx, m, [CANDY.sky, mix(CANDY.sky, WHITE, 0.6), mix(CANDY.lemon, WHITE, 0.65)], 24);
  for (let i = 0; i < m.cols / 40 + 1; i++) if (seesX(i * 46 + 12) || seesX(i * 46 + 9) || seesX(i * 46 + 15)) sun(ctx, (i * 46 + 12) * T, 6.2 * T, 44, t);
  farHills(ctx, m, seesX, 24, [mix(GRASS, CANDY.sky, 0.55), mix(GRASS, CANDY.sky, 0.3)], 7);
  for (let i = 0; i < m.cols / 5; i++) { const x = i * 5 + Math.sin(t * 0.12 + i) * 1.4; if (seesX(x) || seesX(x + 2) || seesX(x - 2)) cloud(ctx, x * T, (4 + hash(i, 2) * 7) * T, 0.8 + hash(i, 3) * 0.7); }
  // Picnic flags, far off, and butterflies.
  for (let i = 0; i < m.cols / 3; i++) { const x = i * 3.1 + 1; if (seesX(x)) { const y = 15 + Math.sin(t * 1.1 + i * 2) * 2.2, f = Math.abs(Math.sin(t * 11 + i)) * 6 + 2, X = (x + Math.sin(t * 0.7 + i)) * T; for (const d of [-1, 1]) oval(ctx, X + d * f, y * T, f, 7, SPRINKLES[i % SPRINKLES.length], 1); } }
}
/** Dusk behind the barn, and then all the way down. */
function barnWalls(ctx, t, seesX, loud, s) {
  const m = s.map; sky(ctx, m, [mix(CANDY.grape, CANDY.blueberry, 0.35), mix(CANDY.bubblegum, CANDY.grape, 0.3), CANDY.peanut], 12);
  for (let i = 0; i < 26; i++) { const x = 2 + hash(i, 1) * 48; if (seesX(x)) sparkle(ctx, x * T, (2.3 + hash(i, 2) * 4) * T, 5, (t * 0.2 + hash(i, 3)) % 1); }
  if (seesX(38)) { const x = 38 * T, y = 4.6 * T; glow(ctx, x, y, 170, CANDY.lemon, 0.45); ball(ctx, x, y, 34, mix(CANDY.lemon, WHITE, 0.5), 2); for (const [a, b, r] of [[-10, -8, 6], [12, 5, 8], [-4, 14, 4]]) dot(ctx, x + a, y + b, r, rgba(CANDY.lemon, 0.6)); }
  for (let i = 0; i < 7; i++) if (seesX(i * 8 + 2) || seesX(i * 8 + 6)) { ctx.beginPath(); ctx.ellipse((i * 8 + 4) * T, 12 * T, 5.4 * T, (2 + hash(i, 5) * 1.4) * T, 0, Math.PI, 0); ctx.fillStyle = mix(EARTH.grassDark, CANDY.grape, 0.4); ctx.fill(); }
  if (seesX(8) || seesX(13) || seesX(18)) barn(ctx, 13.5 * T, 12 * T);
  if (seesX(43) || seesX(49) || seesX(46)) { box(ctx, 45 * T - 6, 5.4 * T, 60, 6.6 * T, 12, WOOD, 3); for (const [dx, dy, r] of [[-1.7, 5.6, 1.5], [0.6, 4.2, 1.9], [2.9, 5.4, 1.6]]) ball(ctx, (45.6 + dx) * T, dy * T, r * T, mix(EARTH.leafDark, CANDY.grape, 0.2), 3); for (let i = 0; i < 7; i++) ball(ctx, (43 + hash(i, 8) * 5.6) * T, (3.6 + hash(i, 9) * 2.6) * T, 7, CANDY.cherry, 1.4); }
  for (let i = 0; i < 18; i++) { const x = 2.5 + i * 2.8; if (seesX(x) && (x < 7 || x > 19.5)) { box(ctx, x * T, 10.7 * T, 12, 1.3 * T, 3, mix(WOOD, CANDY.cream, 0.4), 1.6); box(ctx, x * T, 11 * T, 2.8 * T, 8, 3, mix(WOOD, CANDY.cream, 0.4), 1.4); } }
  // The cellar: jar after jar after jar of pickles.
  for (let i = 0; i < 11; i++) { const x = 15 + i * 2.1; if (!seesX(x) || Math.abs(x - 29.4) < 1.2) continue; box(ctx, x * T, 17.6 * T, 1.9 * T, 8, 3, WOOD, 1.6); for (let j = 0; j < 2; j++) jar(ctx, (x + 0.5 + j * 0.9) * T, 17.6 * T, (i * 2 + j) % 5); }
  // Mossy bricks, and roots.
  for (let r = 22; r < 40; r++) for (let c = 1; c < 50; c += 2) if (seesX(c) && hash(c, r) > 0.62) { rrect(ctx, (c + (r % 2)) * T + 3, r * T + 3, T * 1.7, T - 7, 9); ctx.fillStyle = rgba(hash(r, c) > 0.5 ? mix(EARTH.stone, CANDY.grape, 0.3) : mix(EARTH.stone, EARTH.leafDark, 0.45), 0.5); ctx.fill(); }
  for (let i = 0; i < 22; i++) { const x = 4 + i * 2.1, top = x < 24 ? 23 : 25; if (!seesX(x)) continue; const y = (x > 31 ? 23 : top) * T, long = 24 + hash(i, 4) * 44; line(ctx, [[x * T, y], [x * T + Math.sin(t + i) * 4, y + long * 0.6], [x * T + Math.sin(t + i) * 7, y + long]], EARTH.leafDark, 4.5); dot(ctx, x * T + Math.sin(t + i) * 7, y + long, 5, rgba(CANDY.lime, 0.7 + Math.sin(t * 2 + i) * 0.25)); }
  // Glow-worms, in the quiet room.
  for (let i = 0; i < 16; i++) { const x = 7 + hash(i, 6) * 18; if (seesX(x)) { const X = (x + Math.sin(t * 0.5 + i) * 0.6) * T, Y = (33 + hash(i, 7) * 4 + Math.sin(t * 0.8 + i * 2) * 0.4) * T; glow(ctx, X, Y, 22, CANDY.lemon, 0.5 + 0.35 * Math.sin(t * 1.6 + i)); dot(ctx, X, Y, 2.6, CANDY.lemon); } }
}
function jar(ctx, x, y, n) { box(ctx, x - 13, y - 34, 26, 34, 6, mix(CANDY.mint, WHITE, 0.45), 1.6); for (const d of [-6, 0, 6]) box(ctx, x + d - 3.4, y - 27 + (n + d) % 3, 7, 22, 3.5, PICKLE, 0.8); box(ctx, x - 14, y - 40, 28, 8, 3, SPRINKLES[n % SPRINKLES.length], 1.3); }
/** The barn from the very first level. */
function barn(ctx, x, y) {
  box(ctx, x - 200, y - 196, 400, 200, 4, RED, 3.4); poly(ctx, [[x - 226, y - 190], [x - 150, y - 300], [x, y - 360], [x + 150, y - 300], [x + 226, y - 190]], mix(EARTH.stone, CANDY.blackberry, 0.35), 3.6); poly(ctx, [[x - 180, y - 194], [x - 124, y - 280], [x, y - 328], [x + 124, y - 280], [x + 180, y - 194]], RED, 2.6);
  for (let i = -7; i < 8; i++) line(ctx, [[x + i * 26, y - 186], [x + i * 26, y - 4]], rgba(shade(RED, 0.4), 0.4), 2); for (const [a, b, w, h] of [[-62, -128, 124, 132], [-34, -272, 68, 58]]) { box(ctx, x + a, y + b, w, h, 4, shade(RED, 0.22), 2.4); line(ctx, [[x + a, y + b], [x + a + w, y + b + h]], WHITE, 7); line(ctx, [[x + a + w, y + b], [x + a, y + b + h]], WHITE, 7); rrect(ctx, x + a, y + b, w, h, 4); ctx.strokeStyle = WHITE; ctx.lineWidth = 7; ctx.stroke(); }
}
/** The tea party's sky: every candy you find brings the sunrise nearer. */
const dawnOf = (s) => ease(s.phase === 'play' ? s.candies.filter((c) => c.got).length / 11 : 1);
function teaSky(ctx, t, seesX, loud, s) {
  const m = s.map, own = s.whole ?? s, k = own.dawn = (own.dawn ?? dawnOf(s)) + (dawnOf(s) - (own.dawn ?? dawnOf(s))) * 0.03, c = (a, b) => mix(a, b, k);
  sky(ctx, m, [c(mix(CANDY.blueberry, CANDY.blackberry, 0.5), CANDY.sky), c(mix(CANDY.grape, CANDY.blueberry, 0.4), mix(CANDY.bubblegum, WHITE, 0.3)), c(CANDY.strawberry, mix(CANDY.lemon, WHITE, 0.35))], 18);
  if (k < 0.85) for (let i = 0; i < m.cols; i++) if (seesX(i)) { ctx.globalAlpha = 1 - k; sparkle(ctx, (i + hash(i, 1)) * T, (1.4 + hash(i, 2) * 8) * T, 5 + hash(i, 3) * 3, (t * 0.25 + hash(i, 4)) % 1); ctx.globalAlpha = 1; }
  const at = s.me.x; glow(ctx, at * T, 18 * T, 760, CANDY.lemon, 0.25 + k * 0.45); ball(ctx, at * T, (18.6 - k * 7.5) * T, 60, mix(CANDY.tangerine, CANDY.lemon, k), 2.4); // (always just ahead of you)
  farHills(ctx, m, seesX, 18, [c(mix(EARTH.grassDark, CANDY.blueberry, 0.6), mix(GRASS, CANDY.sky, 0.45)), c(mix(EARTH.grassDark, CANDY.blueberry, 0.4), mix(GRASS, CANDY.lemon, 0.15))], 5.4);
  // Lanterns on strings, all the way along.
  for (let i = 0; i < m.cols / 7 + 1; i++) if (seesX(i * 7) || seesX(i * 7 + 7) || seesX(i * 7 + 3)) { const x = i * 7 * T, w = 7 * T; ctx.beginPath(); ctx.moveTo(x, 6.4 * T); ctx.quadraticCurveTo(x + w / 2, 8.2 * T, x + w, 6.4 * T); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); box(ctx, x - 5, 6.3 * T, 10, 11.7 * T, 4, WOOD, 1.6); for (let j = 1; j < 6; j++) { const q = j / 6, y = 6.4 * T + 2 * q * (1 - q) * 1.8 * T, lc = SPRINKLES[(i + j) % SPRINKLES.length]; glow(ctx, x + w * q, y + 15, 40, lc, 0.5 - k * 0.3); ball(ctx, x + w * q, y + 14, 11, lc, 1.4); } }
}
export const DECO = { meadow: meadowSky, barn: barnWalls, tea: teaSky };

// ---- Solid things -------------------------------------------------------------------------------------------------------
/** Hills (or a cake, or a stage, or just a wall), with holes in for any secret rooms you've found. */
export function hills(ctx, s, c = null) {
  const m = s.map;
  for (const [i, [x, y, w, h]] of (m.hills ?? []).entries()) {
    const X = x * T, Y = y * T, W = w * T, H = h * T + 4; ctx.save(); ctx.beginPath(); ctx.rect(X - 30, Y - 60, W + 60, H + 60); m.secrets.forEach(({ wall, room }, j) => { if (s.secrets[j]) for (const [a, b, q, r] of [wall, room]) ctx.rect(a * T - 1, b * T, q * T + 2, r * T); }); ctx.clip('evenodd');
    if (c) box(ctx, X - 2, Y, W + 4, H, 5, c, 3);
    else if (m.hill === 'cake') { const icing = [CANDY.strawberry, CANDY.vanilla, CANDY.sky][i % 3]; box(ctx, X - 1, Y, W + 2, H, 8, mix(CANDY.cookie, CANDY.cream, 0.45), 3); ctx.fillStyle = rgba(CANDY.strawberry, 0.8); ctx.fillRect(X + 2, Y + H * 0.55, W - 4, 12); box(ctx, X - 3, Y - 2, W + 6, 26, 11, icing, 2.4); for (let j = 0; j < w * 2; j++) { box(ctx, X + j * 24 + 2, Y + 14, 19, 16 + hash(j, i) * 26, 9, icing, 0); dot(ctx, X + j * 24 + 12, Y + 58 + hash(i, j) * 50, 4.4, SPRINKLES[(j * 3 + i) % SPRINKLES.length]); } }
    else if (m.hill === 'stage') { box(ctx, X, Y, W, H, 5, mix(WOOD, CANDY.toffee, 0.3), 3); for (let j = 0; j < w; j++) { poly(ctx, [[X + j * T, Y + 12], [X + (j + 1) * T, Y + 12], [X + (j + 0.5) * T, Y + 46]], SPRINKLES[j % SPRINKLES.length], 1.6); } box(ctx, X - 5, Y - 1, W + 10, 14, 5, CANDY.gold, 2); }
    else { // grass, with a wavy hem
      const soil = mix(EARTH.soil, CANDY.cookie, 0.3); box(ctx, X, Y + 4, W, H, 12, soil, 3); for (let j = 0; j < w * h; j++) dot(ctx, X + 14 + hash(i, j) * (W - 28), Y + 44 + hash(j, i) * (H - 50), 3 + hash(j, 3) * 4, j % 3 ? shade(soil, 0.12) : mix(soil, WHITE, 0.25));
      ctx.beginPath(); ctx.moveTo(X - 4, Y + 24); ctx.lineTo(X - 4, Y + 9); ctx.quadraticCurveTo(X - 3, Y - 1, X + 10, Y - 1); ctx.lineTo(X + W - 10, Y - 1); ctx.quadraticCurveTo(X + W + 3, Y - 1, X + W + 4, Y + 9); ctx.lineTo(X + W + 4, Y + 24); for (let j = Math.round(w * 2); j > 0; j--) ctx.quadraticCurveTo(X + (j - 0.5) * W / (w * 2), Y + 34 + (j % 2) * 9, X + (j - 1) * W / (w * 2) - (j === 1 ? 4 : 0), Y + 22); ctx.closePath(); ctx.fillStyle = litFill(ctx, X + W * 0.3, Y, W, GRASS); ctx.fill(); outline(ctx, GRASS, 2.4);
      for (let j = 0; j < w; j++) if (hash(x + j, y) > 0.45) flower(ctx, X + (j + 0.5) * T, Y, 0.85, SPRINKLES[(x + j) % SPRINKLES.length], 0, j);
    }
    ctx.restore();
  }
}
/** Something to stand on, out of doors. */
export function shelf(ctx, m, x, y, w, i) {
  const px = x * T, py = y * T, wide = w * T;
  if (m.deco === 'barn') { if (y > 13) { box(ctx, px + 1, py - 1, wide - 2, 17, 5, mix(EARTH.stone, CANDY.grape, 0.2), 2); for (let k = 0; k < w * 2; k++) ball(ctx, px + 12 + k * 24, py + 1, 8 + (k % 2) * 3, mix(EARTH.leafDark, CANDY.lime, 0.35), 1); } else { box(ctx, px + 1, py - 1, wide - 2, 13, 4, WOOD, 2); for (let k = 1; k < w; k++) line(ctx, [[px + k * T, py + 2], [px + k * T, py + 9]], shade(WOOD, 0.3), 2); } return; }
  if (m.deco === 'tea' && y === 16) { // a long table, with a cloth, and cups
    const c = [CANDY.cherry, CANDY.sky, CANDY.mint][(x + i) % 3]; for (const d of [0.4, w - 0.4]) box(ctx, px + d * T - 6, py, 12, 2 * T, 3, WOOD, 1.8); box(ctx, px - 4, py - 1, wide + 8, 44, 6, WHITE, 2.2); ctx.save(); rrect(ctx, px - 4, py - 1, wide + 8, 44, 6); ctx.clip(); ctx.fillStyle = rgba(c, 0.55); for (let k = 0; k < w * 2 + 1; k++) ctx.fillRect(px + k * 24, py, 12, 44); ctx.fillRect(px - 4, py + 14, wide + 8, 12); ctx.restore();
    for (let k = 0; k < w; k++) { const X = px + (k + 0.5) * T; if (k % 3 === 0) cup(ctx, X, py, 0.62, SPRINKLES[(k + x) % SPRINKLES.length]); else if (k % 3 === 1) { box(ctx, X - 13, py - 10, 26, 10, 4, CANDY.cookie, 1.3); ball(ctx, X, py - 14, 6, CANDY.cherry, 1); } } return;
  }
  cloudShelf(ctx, px, py, wide, w);
}
function cloudShelf(ctx, px, py, wide, w) { for (let k = 0; k <= w * 2; k++) dot(ctx, px + k * 24, py + 12, k % 2 ? 15 : 12, mix(WHITE, CANDY.sky, 0.35)); for (let k = 0; k <= w * 2; k++) dot(ctx, px + k * 24, py + 9, k % 2 ? 13 : 10, WHITE); line(ctx, [[px + 4, py + 1], [px + wide - 4, py + 1]], WHITE, 6); }
function cup(ctx, x, y, k, c) { ctx.beginPath(); ctx.arc(x + 19 * k, y - 18 * k, 8 * k, -1.4, 1.6); ctx.strokeStyle = shade(c, 0.2); ctx.lineWidth = 5 * k; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 20 * k, y - 32 * k); ctx.quadraticCurveTo(x - 17 * k, y, x - 7 * k, y); ctx.lineTo(x + 7 * k, y); ctx.quadraticCurveTo(x + 17 * k, y, x + 20 * k, y - 32 * k); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 6 * k, y - 22 * k, 40 * k, c); ctx.fill(); outline(ctx, c, 1.8); oval(ctx, x, y - 32 * k, 20 * k, 5 * k, mix(CANDY.chocolate, CANDY.caramel, 0.4), 1.2); }
/** A teacup going round and round. You ride on the tea. */
export function teacup(ctx, x, y, w, i, t) { const k = w / 40; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.4 + i) * 0.03); ctx.translate(0, 32 * k); cup(ctx, 0, 0, k, [CANDY.bubblegum, CANDY.sky, CANDY.lemon, CANDY.mint][i % 4]); for (const d of [-22, 0, 22]) ball(ctx, d, -14 * k, 5, WHITE, 1); ctx.restore(); }
export function hideout(ctx, m, x, y, i) {
  if (m.deco === 'barn' && y < 13 * T) { shadow(ctx, x, y, 44, 8, 0.3); box(ctx, x - 42, y - 62, 84, 62, 10, CANDY.gold, 2.4); for (let k = 0; k < 9; k++) line(ctx, [[x - 34 + k * 8, y - 52 + (k % 3) * 14], [x - 26 + k * 8, y - 46 + (k % 3) * 14]], shade(CANDY.gold, 0.25), 2.2); for (const d of [-20, 20]) line(ctx, [[x + d, y - 61], [x + d, y - 2]], CANDY.cherry, 4); return; }
  const c = m.deco === 'barn' ? mix(EARTH.leafDark, CANDY.lime, 0.3) : EARTH.leaf; shadow(ctx, x, y, 44, 8, 0.3); for (const [dx, dy, r] of [[-26, -20, 22], [26, -20, 22], [0, -42, 26], [0, -16, 24]]) ball(ctx, x + dx, y + dy, r, c, 2); for (let k = 0; k < 6; k++) ball(ctx, x - 30 + hash(k, i) * 60, y - 50 + hash(i, k + 3) * 40, 5.5, m.deco === 'tea' ? CANDY.strawberry : m.deco === 'barn' ? CANDY.lime : SPRINKLES[k], 1);
}

// ---- Everybody ------------------------------------------------------------------------------------------------------------
const cone = (ctx, x, y, k, c, tilt = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(k, k); poly(ctx, [[-11, 3], [0, -26], [11, 3]], c, 1.6); line(ctx, [[-6, -8], [6, -4]], WHITE, 3); ball(ctx, 0, -27, 5, WHITE, 1); ctx.restore(); };
const HEADS = [CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.bubblegum, CANDY.sky, CANDY.lime];
// who: [how tall (for hats and what they say), how to draw them with their feet at 0, 0]
const CAST = {
  fox: [62, (ctx, t) => drawFox(ctx, 0, 0, 1.6, t, { dir: -1, walk: 0 })], raccoon: [60, (ctx, t) => drawRaccoon(ctx, 0, 0, 1.6, t, { dir: -1 })],
  skunk: [66, (ctx, t) => drawSkunk(ctx, 0, 0, 1.6, t, { dir: -1 })], possum: [58, (ctx, t) => drawPossum(ctx, 0, 0, 1.6, t, { dir: -1 })],
  moflin: [42, (ctx, t, i) => drawMoflin(ctx, 0, 0, 1.25, t, { color: ['silver', 'gold', 'pink', 'blue'][i % 4], phase: i })], dino: [78, (ctx, t) => drawDino(ctx, 0, 0, 2.9, t, { pet: true, still: true, dir: -1 })],
  dragon: [76, (ctx, t) => dragon(ctx, 0, -36, 1, t, { laugh: 0.4 })], badger: [66, (ctx, t) => badger(ctx, 0, -30, 30, t, { pal: true, face: -1 })],
  tardi: [62, (ctx, t, i) => { ctx.scale(1.6, 1.6); drawCousin(ctx, 0, -16, Math.PI, 14, 'tardi10', t, { id: i }); }], platypus: [82, (ctx, t) => { ctx.translate(0, -36); platypus(ctx, 1.7, t); }],
  maestro: [72, (ctx, t) => { ctx.translate(0, -34); maestro(ctx, 1.7, t); }], taffy: [104, (ctx, t) => pirate(ctx, t, { guard: true, dir: -1, id: 0 })],
  architect: [66, (ctx, t) => { ctx.scale(2, 2); ctx.translate(0, -14); ginger(ctx, t, {}); }], band: [70, (ctx, t) => standingAnt(ctx, 17, 'band', t, { hx: -0.8, hy: 0 })],
  king: [104, (ctx, t) => { standingAnt(ctx, 24, 'king', t * 0.5, { hx: 0.8, hy: 0 }); poly(ctx, [[-10, -78], [-13, -98], [-2, -88], [7, -101], [15, -88], [27, -97], [23, -77]], CANDY.gold, 2); cup(ctx, 44, -26 + Math.sin(t * 5) * 2, 0.8, CANDY.cherry); for (const d of [-5, 5]) line(ctx, [0, 1, 2, 3].map((j) => [44 + d + Math.sin(t * 3 + j + d) * 4, -58 - j * 9]), rgba(WHITE, 0.8), 3); }],
  queenbee: [104, (ctx, t) => { ctx.scale(1.35, 1.35); bigBee(ctx, { dir: 1, st: 'pause', gait: 0, id: 1, kind: 'worker' }, t, true); poly(ctx, [[-9, -59], [-11, -74], [-3, -66], [3, -77], [9, -66], [17, -74], [15, -59]], CANDY.gold, 1.6); }],
  beekeeper: [120, (ctx, t) => grandpa(ctx, 0, 0, 1, t, true)],
  cumulus: [92, (ctx, t) => { ctx.scale(-1, 1); ctx.translate(0, Math.sin(t * 0.9) * 8 - 40); const c = mix(EARTH.stone, CANDY.sky, 0.5); drawWhale(ctx, 96, c, t * 0.5, {}); arc(ctx, 70, -11, 17, 0, TAU, CANDY.gold, 4); for (const d of [-1, 1]) oval(ctx, 88 + d * 13, 12, 17, 7, WHITE, 1.6, d * 0.35); box(ctx, 4, -74, 78, 9, 4, INK, 2); box(ctx, 16, -112, 54, 42, 6, INK, 2); box(ctx, 16, -84, 54, 9, 2, CANDY.cherry, 1); }],
  scylla: [150, (ctx, t) => { shadow(ctx, 0, 0, 118, 12, 0.3); [[-84, -58], [-36, -104], [30, -98], [82, -60], [-58, -24], [44, -28]].forEach(([x, y], i) => { ctx.save(); ctx.beginPath(); ctx.rect(-190, -240, 380, 236); ctx.clip(); dragonHead(ctx, x, y, t, HEADS[i], i); ctx.restore(); cone(ctx, x + 2 + Math.sin(t * 1.6 + i * 1.3) * 8, y - 17, 0.72, SPRINKLES[(i + 2) % SPRINKLES.length], 0.12); }); oval(ctx, 0, -3, 118, 11, CANDY.sky, 2); }],
  mumbles: [104, (ctx, t) => { const c = CANDY.grape; shadow(ctx, 0, 0, 46, 8, 0.3); for (const d of [-1, 1]) oval(ctx, d * 44, -34 + Math.sin(t * 6) * 5, 15, 8, shade(c, 0.1), 2, d * 0.5); oval(ctx, 0, -42, 44, 42, c, 2.6); for (const d of [-1, 1]) { dot(ctx, d * 14, -56, 12, WHITE); dot(ctx, d * 14 - 2, -55, 6.4, INK); dot(ctx, d * 14 - 4, -58, 2.2, WHITE); for (const q of [0, 1]) line(ctx, [[d * 20, -30 + q * 5], [d * 44, -34 + q * 12 + Math.sin(t * 3 + q) * 3]], shade(c, 0.35), 2.6); } oval(ctx, 0, -28, 10, 9 + Math.sin(t * 9) * 3, CANDY.berryRed, 1.8); }],
};
// where a party hat goes, when it isn't on top of the middle: [x, y, how big]
const HAT = { fox: [-27, -44, 0.62], raccoon: [-22, -44, 0.62], skunk: [-25, -37, 0.62], possum: [-25, -31, 0.6], moflin: [4, -34, 0.6], dino: [-15, -61, 0.7], badger: [0, -60, 0.8], tardi: [0, -66, 0.6], maestro: [0, -68, 0.7], architect: [0, -84, 0.7], band: [-8, -80, 0.6], mumbles: [0, -82, 1.1], dragon: [0, -72, 0.9], beekeeper: [0, -128, 0.8] };
const BARE = new Set(['scylla', 'cumulus', 'king', 'queenbee', 'platypus', 'taffy']); // (they've got something on their heads already)
export function guest(ctx, who, x, y, t, { i = 0, hat = false, hop = 0, k = 1 } = {}) {
  const [tall, draw] = CAST[who]; ctx.save(); ctx.translate(x, y - Math.abs(Math.sin(t * 6 + i)) * hop); ctx.scale(k, k); ctx.save(); draw(ctx, t, i); ctx.restore(); if (hat && !BARE.has(who)) { const [hx, hy, big] = HAT[who] ?? [0, 6 - tall, 0.9]; cone(ctx, hx, hy, big, SPRINKLES[i % SPRINKLES.length], -0.12); } ctx.restore();
}
export const tallOf = (who) => CAST[who][0];
/** Friends about the place. They jump up and down when you come by. */
export function cameos(ctx, s, t, sees) { s.map.cameos.forEach(([who, x, y], i) => { if (sees(x, y) || sees(x - 3, y) || sees(x + 3, y)) guest(ctx, who, x * T, y * T, t + i, { i: i + Math.floor(x), hat: s.map.deco === 'tea', hop: near(s, x, y) ? 9 : 0 }); }); }
/** What the nearest one says: [x, y, words], or null. */
export function saying(s) {
  let best = null, far = 3.4; const p = s.me; if (s.phase !== 'play' || p.bubble) return null;
  for (const [who, x, y, text, up] of s.map.cameos ?? []) { const d = Math.abs(p.x - x); if (d < far && p.y - y < (up ? 14 : 4.5) && y - p.y < 5) { far = d; best = [x, y - (tallOf(who) + (s.map.deco === 'tea' ? 40 : 22)) / T, text]; } }
  return best;
}

// ---- What's only here ---------------------------------------------------------------------------------------------------
/** The very picnic basket. */
export function basket(ctx, x, y, t, full) { shadow(ctx, x, y - 1, 66, 9, 0.35); if (full) glow(ctx, x, y - 40, 150, CANDY.lemon, 0.6); ctx.beginPath(); ctx.arc(x, y - 52, 46, Math.PI, 0); ctx.strokeStyle = shade(BRASS, 0.35); ctx.lineWidth = 13; ctx.stroke(); ctx.strokeStyle = BRASS; ctx.lineWidth = 9; ctx.stroke(); box(ctx, x - 58, y - 58, 116, 58, 12, BRASS, 3); for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) box(ctx, x - 54 + k * 12 + (r % 2) * 5, y - 50 + r * 16, 9, 9, 3, r % 2 ? shade(BRASS, 0.14) : mix(BRASS, WHITE, 0.2), 0); for (let k = 0; k < 5; k++) poly(ctx, [[x - 60 + k * 24, y - 62], [x - 36 + k * 24, y - 62], [x - 48 + k * 24, y - 38]], k % 2 ? WHITE : CANDY.cherry, 1.8); if (full) for (let k = 0; k < 4; k++) sparkle(ctx, x - 50 + k * 34, y - 80 - (k % 2) * 16, 9, (t * 0.6 + k * 0.25) % 1); }
const SCRIPT = { ant: CANDY.cherry, bee: CANDY.lemon, flag: CANDY.sky, tune: CANDY.bubblegum };
/** One of the four stones: ant writing, a bee's hexes, a pirate's flags, and a tune. */
export function stone(ctx, kind, x, y, t, k = 1, lit = true) {
  const c = SCRIPT[kind]; if (lit) glow(ctx, x, y, 60 * k, c, 0.55); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); box(ctx, -21, -23, 42, 46, 13, lit ? mix(EARTH.stone, WHITE, 0.2) : mix(EARTH.stone, CANDY.grape, 0.4), 2.4); const q = lit ? c : shade(EARTH.stone, 0.25);
  if (kind === 'ant') { line(ctx, [[-9, 11], [-9, -9], [9, -9]], q, 5); line(ctx, [[2, 11], [2, 1]], q, 5); dot(ctx, 9, 8, 4, q); } else if (kind === 'bee') { ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(Math.cos(i * TAU / 6) * 13, Math.sin(i * TAU / 6) * 13); ctx.closePath(); ctx.strokeStyle = q; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); dot(ctx, 0, 0, 4.4, q); } else if (kind === 'flag') { line(ctx, [[-9, 13], [-9, -13]], q, 4.5); poly(ctx, [[-8, -13], [12, -7], [-8, 1]], q, 1); } else { line(ctx, [[-6, 9], [-6, -11], [10, -14], [10, 5]], q, 4); dot(ctx, -9, 9, 5.4, q); dot(ctx, 7, 5, 5.4, q); }
  ctx.restore();
}
/** The mossy brass hatch. */
export function hatch(ctx, s, x, y, t) {
  const got = s.keys.filter((q) => q.got).map((q) => q.kind), all = got.length === 4; glow(ctx, x, y - 60, 210, all ? CANDY.lemon : CANDY.lime, all ? 0.6 + Math.sin(t * 3) * 0.12 : 0.25);
  drawHatch(ctx, x, y, 1, t, 0); ['ant', 'bee', 'flag', 'tune'].forEach((k, i) => stone(ctx, k, x + (i - 1.5) * 50, y - 168 - (i % 3 ? 12 : 0), t, 0.86, got.includes(k)));
}
function drawHatch(ctx, x, y, k, t, open) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ball(ctx, 0, -62, 62, mix(BRASS, EARTH.leafDark, 0.3), 4); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; ball(ctx, Math.cos(a) * 53, -62 + Math.sin(a) * 53, 5, CANDY.gold, 1.4); }
  if (open) { ctx.save(); ctx.beginPath(); ctx.arc(0, -62, 43, 0, TAU); ctx.clip(); const g = ctx.createRadialGradient(0, -62, 2, 0, -62, 46); g.addColorStop(0, WHITE); g.addColorStop(0.5, CANDY.lemon); g.addColorStop(1, CANDY.bubblegum); ctx.fillStyle = g; ctx.fillRect(-50, -120, 100, 110); ctx.restore(); }
  ctx.save(); ctx.translate(-43, -62); ctx.scale(1 - open * 0.78, 1); ctx.translate(43, 0); ball(ctx, 0, 0, 43, BRASS, 3); words(ctx, '101', 0, 12, 36, CANDY.cream, shade(CANDY.cherry, 0.35)); line(ctx, [[24, 24], [34, 14]], shade(BRASS, 0.4), 6); ctx.restore();
  for (let i = 0; i < 13; i++) { const a = 2.3 + i * 0.32; ball(ctx, Math.cos(a) * (57 + (i % 3) * 5), -62 + Math.sin(a) * (57 + (i % 3) * 5), 8 + (i % 3) * 2, mix(EARTH.leafDark, CANDY.lime, 0.2 + (i % 4) * 0.12), 1); } ctx.restore();
}
/** A pickle crumb. Follow them! */
export function crumb(ctx, x, y, t, i) { glow(ctx, x, y, 20, CANDY.lime, 0.4 + Math.sin(t * 3 - i * 0.7) * 0.25); ctx.save(); ctx.translate(x, y); ctx.rotate(i * 1.7); poly(ctx, [[-7, -4], [1, -8], [8, -2], [5, 6], [-5, 6]], PICKLE, 1.5); dot(ctx, -1, -1, 1.7, shade(PICKLE, 0.3)); ctx.restore(); }
/** Moss that lights up where you've trodden, and stays lit. */
export function moss(ctx, s, t, sees) {
  const p = s.me, lit = (s.whole ?? s).lit ??= new Set(); if (p.ground && p.y > 13) for (const d of [-1, 0, 1]) lit.add(`${Math.floor(p.x) + d},${Math.round(p.y)}`);
  for (const [x, y, w, h] of s.map.rooms) if (y > 13) for (let c = x; c < x + w; c++) { const b = y + h; if (!sees(c, b) || s.tiles[b * s.map.cols + c] !== '#') continue; const on = lit.has(`${c},${b}`), g = mix(EARTH.leafDark, CANDY.lime, on ? 0.75 : 0.15); if (on) glow(ctx, (c + 0.5) * T, b * T - 4, 34, CANDY.lime, 0.4 + Math.sin(t * 2 + c) * 0.12); for (let i = 0; i < 3; i++) dot(ctx, (c + 0.2 + i * 0.3) * T, b * T - 1, 6 + hash(c, i) * 4, i % 2 ? g : mix(g, WHITE, 0.12)); }
}
/** The big doors, one arc to the next. */
export function doors(ctx, s, t, sees) {
  for (const [i, x] of (s.map.doors9 ?? []).entries()) {
    const floor = i === 3 ? 12 : 18; if (!sees(x, floor)) continue; const X = x * T, Y = floor * T, c = SPRINKLES[(i * 2 + 1) % SPRINKLES.length], h = 3 * T;
    glow(ctx, X, Y - h / 2, 130, c, 0.35 + Math.sin(t * 2 + i) * 0.08); for (const d of [-1, 1]) { box(ctx, X + d * T - (d > 0 ? 0 : 20), Y - h - 4, 20, h + 4, 5, c, 2.6); for (let j = 0; j < 4; j++) ball(ctx, X + d * (T + 10), Y - 20 - j * 36, 5, j % 2 ? WHITE : CANDY.gold, 1); } box(ctx, X - T - 28, Y - h - 34, T * 2 + 56, 36, 14, c, 2.8); ball(ctx, X, Y - h - 34, 23, CANDY.gold, 2.6); words(ctx, String(i + 2), X, Y - h - 24, 30, WHITE, shade(c, 0.45));
  }
}

// ---- How they end ----------------------------------------------------------------------------------------------------------
/** The hatch opens a crack. Something's down there... and that's another story. */
function hatchEnd(ctx, wide, high, secs, t) {
  const k = Math.max(0.6, Math.min(wide / 760, high / 560)), x = wide / 2, y = high * 0.78, open = ease((secs - 1.8) / 1.6) * (secs > 7 ? 1 - ease((secs - 7) / 0.7) : 1);
  ctx.fillStyle = mix(EARTH.soilDark, CANDY.blackberry, 0.45); ctx.fillRect(0, 0, wide, high); for (let i = 0; i < 40; i++) dot(ctx, hash(i, 1) * wide, hash(i, 2) * high, 8 + hash(i, 3) * 22, rgba(i % 3 ? EARTH.leafDark : CANDY.grape, 0.25));
  ctx.fillStyle = mix(EARTH.soilDark, EARTH.leafDark, 0.35); ctx.fillRect(0, y, wide, high - y); for (let i = 0; i < wide / 18; i++) ball(ctx, i * 18, y + 3, 9 + hash(i, 5) * 7, mix(EARTH.leafDark, CANDY.lime, hash(i, 6) * 0.6), 1);
  glow(ctx, x, y - 130 * k, (170 + open * 330) * k, CANDY.lemon, 0.3 + open * 0.5); if (open > 0.05) for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.33 + Math.sin(t * 0.6) * 0.05; ctx.beginPath(); ctx.moveTo(x, y - 130 * k); ctx.lineTo(x + Math.cos(a - 0.06) * 900 * k, y - 130 * k + Math.sin(a - 0.06) * 900 * k); ctx.lineTo(x + Math.cos(a + 0.06) * 900 * k, y - 130 * k + Math.sin(a + 0.06) * 900 * k); ctx.closePath(); ctx.fillStyle = rgba(CANDY.lemon, 0.16 * open); ctx.fill(); }
  drawHatch(ctx, x, y, 2.1 * k, t, open); ['ant', 'bee', 'flag', 'tune'].forEach((q, i) => stone(ctx, q, x + (i - 1.5) * 90 * k, y - 330 * k, t, 1.3 * k, secs > i * 0.35)); ctx.save(); ctx.translate(x - 230 * k, y); ctx.scale(k * 1.7, k * 1.7); drawFarmer(ctx, 0, 0, 1.15, t, { dir: 1, action: open * 0.5 }); ctx.restore();
  if (open > 0.6) { for (let i = 0; i < 8; i++) sparkle(ctx, x + Math.sin(i * 2.4 + t) * 190 * k, y - (60 + hash(i, 4) * 260) * k, 12 * k, (t * 0.5 + i * 0.13) % 1); }
  words(ctx, secs < 1.8 ? 'Click. Click. Click. CLICK.' : secs < 4.4 ? 'What\'s all that LIGHT?' : secs < 7.1 ? 'One hundred and... ONE?' : 'Clonk! That\'s for another day 🥒', x, high * 0.93, Math.min(40 * k, wide / 15), CANDY.lemon, INK);
}
/** The sun comes up on everybody, dancing. */
const ROWS = [['cumulus', 'scylla', 'dino', 'beekeeper'], ['queenbee', 'taffy', 'king', 'architect', 'badger', 'dragon'], ['fox', 'raccoon', 'skunk', 'possum', 'tardi', 'maestro', 'platypus', 'moflin']];
function sunrise(ctx, wide, high, secs, t) {
  const up = ease(secs / 6), k = Math.min(wide / 1050, high / 640), kk = Math.max(k, 0.42), x = wide / 2; const g = ctx.createLinearGradient(0, 0, 0, high * 0.7); g.addColorStop(0, mix(CANDY.blueberry, CANDY.sky, up)); g.addColorStop(0.6, mix(CANDY.grape, CANDY.bubblegum, up)); g.addColorStop(1, mix(CANDY.strawberry, CANDY.lemon, up)); ctx.fillStyle = g; ctx.fillRect(0, 0, wide, high);
  const sy = high * (0.62 - up * 0.34); for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + t * 0.08; ctx.beginPath(); ctx.moveTo(x, sy); ctx.lineTo(x + Math.cos(a - 0.09) * wide, sy + Math.sin(a - 0.09) * wide); ctx.lineTo(x + Math.cos(a + 0.09) * wide, sy + Math.sin(a + 0.09) * wide); ctx.closePath(); ctx.fillStyle = rgba(CANDY.lemon, 0.2 * up); ctx.fill(); } sun(ctx, x, sy, 74 * kk, t);
  const rowY = [0.6, 0.76, 0.93]; ROWS.forEach((row, r) => { ctx.beginPath(); ctx.ellipse(x, high * rowY[r] + 260 * kk, wide * 0.95, 270 * kk, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = mix(GRASS, r ? EARTH.grassDark : CANDY.lemon, r ? r * 0.15 : 0.25); ctx.fill(); ctx.fillRect(0, high * rowY[r] + 255 * kk, wide, high);
    row.forEach((who, i) => { const q = (i + 0.5) / row.length, gx = wide * (r === 2 ? (i < 4 ? 0.06 + i * 0.095 : 0.655 + (i - 4) * 0.095) : 0.03 + q * 0.94), come = ease((secs - 0.2 - i * 0.12 - r * 0.3) / 0.8); ctx.save(); ctx.translate(gx, high * rowY[r] + (1 - come) * high * 0.5 + Math.abs(q - 0.5) * 20 * kk); ctx.rotate(Math.sin(t * 3.4 + i) * 0.09); guest(ctx, who, 0, 0, t + i, { i: i + r, hat: true, hop: 13, k: kk * (r === 0 ? 0.92 : 1.1) }); ctx.restore(); }); });
  // You and Mumbles, right in the middle at the front.
  for (const [who, d] of [['farmer', -1], ['mumbles', 1]]) { ctx.save(); ctx.translate(x + d * 58 * kk, high * 0.99 - Math.abs(Math.sin(t * 5 + d)) * 10 * kk); if (who === 'farmer') { ctx.scale(kk * 1.8, kk * 1.8); drawFarmer(ctx, 0, 0, 1.15, t, { dir: 1, action: 0.6 }); } else guest(ctx, who, 0, 0, t, { hat: true, k: kk * 1.25 }); ctx.restore(); }
  for (let i = 0; i < 60; i++) { const f = (hash(i, 1) + t * (0.09 + hash(i, 2) * 0.08)) % 1; ctx.save(); ctx.translate(hash(i, 3) * wide + Math.sin(t * 2 + i) * 14, f * high); ctx.rotate(t * 2 + i); ctx.fillStyle = SPRINKLES[i % SPRINKLES.length]; ctx.fillRect(-4, -6, 7, 12); ctx.restore(); }
  const big = Math.min(58 * k + 10, wide / 17), say = secs < 3 ? 'The sun\'s coming up!' : secs < 7 ? 'OH! I remember your name!!' : secs < 9.6 ? 'It\'s FRIEND.' : 'Thank you for playing! 💛'; words(ctx, say, x, high * 0.14, big * (1 + Math.sin(t * 4) * 0.02), CANDY.lemon, CANDY.berryRed); if (secs > 3 && secs < 9.6) words(ctx, '(says Mumbles)', x, high * 0.14 + big * 0.75, big * 0.42, WHITE, CANDY.grape);
}
export function ending(ctx, s, wide, high, t) { const secs = s.outT ?? 9; ctx.save(); ctx.globalAlpha = Math.min(1, secs * 2.5); (s.map.ending === 'hatch' ? hatchEnd : sunrise)(ctx, wide, high, secs, t); ctx.restore(); }
