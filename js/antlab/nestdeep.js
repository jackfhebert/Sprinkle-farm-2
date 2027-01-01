// Drawing for the deepest levels under the anthill (the Syrup Caves, the Horde
// Factory, the Ant King's Throne), and the things that turn up all over:
// hidden rooms, ant writing, baby ants, sliding biscuits. T units to a tile.
import * as N from './nest.js';
import * as V from './nestsea.js';
import * as Y from './nesttoy.js';
import * as Z from './nestfizz.js';
import * as I from './nestpaper.js';
import * as U from './nestdream.js';
import * as O from './nestcloud.js';
import * as M from './nestsong.js';
import { ANT_COLOR } from './scene.js';
import { standingAnt } from './under.js';
import { bubble, hexGlyph } from './nestsky.js';
import { bigPeg } from './nestnight.js';
import * as P from './nestparty.js';
import { ride } from './showart.js';
import { ride as hotRide } from './hotart.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, gloss, hash, litFill, mix, outline, oval, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';

const TAU = Math.PI * 2, T = 48;
const COLORS = [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.lime, CANDY.bubblegum];
const FONT = (n) => `800 ${n}px "Baloo 2",system-ui,sans-serif`;
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, edge = 1.5) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); outline(ctx, c, edge); };
const poly = (ctx, pts, c, edge = 1.5) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
function words(ctx, text, x, y, size, fill, edge) { ctx.font = FONT(size); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = size * 0.2; ctx.strokeText(text, x, y); } ctx.fillStyle = fill; ctx.fillText(text, x, y); }
const sign = (ctx, text, x, y, c, size = 20) => { ctx.font = FONT(size); const w = ctx.measureText(text).width + 26; box(ctx, x - w / 2, y, w, size + 16, 8, c, 2); words(ctx, text, x, y + size + 3, size, '#ffffff', shade(c, 0.5)); };

export const WALLS = { caves: mix(EARTH.soilDark, CANDY.blueberry, 0.28), factory: mix(mix(EARTH.soilDark, CANDY.grape, 0.35), CANDY.licorice, 0.25), palace: mix(mix(EARTH.soilDark, CANDY.berryRed, 0.35), CANDY.blackberry, 0.45) };

// ---- Ant writing -------------------------------------------------------------------------------

// Each letter on a 4 by 4 square: o x y r is a ring, d x y a dot, l x y x y a line.
const GLYPHS = {
  A: 'o 2 2.6 1.2 l 1.4 1.5 0.8 0.3 l 2.6 1.5 3.2 0.3', B: 'o 1.2 2 0.9 o 2.9 2 0.9', C: 'l 3.2 0.6 1 0.6 1 3.4 3.2 3.4 d 2.6 2', D: 'o 2 2 1.6 d 2 2', E: 'l 0.6 0.8 3.4 0.8 l 0.6 2 3.4 2 l 0.6 3.2 3.4 3.2',
  F: 'l 2 0.4 2 3.6 l 2 0.8 3.6 1.8 l 2 2 3.6 3', G: 'l 0.5 2 2 0.5 3.5 2 2 3.5 0.5 2', H: 'l 0.8 0.4 0.8 3.6 l 3.2 0.4 3.2 3.6 d 2 2', I: 'l 2 0.4 2 3.6 d 0.8 2 d 3.2 2', J: 'l 0.6 3.2 2 0.6 3.4 3.2',
  K: 'l 0.6 0.6 2 2 0.6 3.4 l 2.6 2 3.6 2', L: 'l 0.8 0.6 0.8 3.4 3.4 3.4', M: 'l 0.4 3.2 1.3 0.8 2 2.6 2.7 0.8 3.6 3.2', N: 'l 0.6 0.6 3.4 0.6 3.4 3.4', O: 'o 2 2 1.5', P: 'o 2 1.2 0.9 l 2 2.2 2 3.7',
  Q: 'o 2 2.8 0.9 l 2 1.8 2 0.3', R: 'l 0.6 0.8 3.4 0.8 2 3.4 0.6 0.8', S: 'l 3.2 0.5 0.9 1.5 3.1 2.5 0.8 3.5', T: 'l 2 0.5 2 3.5 l 0.5 2 3.5 2', U: 'l 0.6 0.8 2 3.4 3.4 0.8', V: 'l 0.7 0.7 3.3 3.3 l 3.3 0.7 0.7 3.3',
  W: 'd 0.8 2 d 2 2 d 3.2 2', X: 'd 1 1 d 3 1 d 1 3 d 3 3', Y: 'l 0.8 0.5 0.8 3.5 3.2 3.5 3.2 0.5', Z: 'l 0.6 3.4 0.6 0.6 3.4 0.6 3.4 3.4 0.6 3.4',
};
export const LETTERS = Object.keys(GLYPHS);
/** One letter of ant writing, `k` units wide, from its top left corner. */
export function glyph(ctx, ch, x, y, k, c) {
  const u = k / 4, bits = (GLYPHS[ch] ?? '').split(/(?=[old] )/);
  ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = Math.max(1.4, k * 0.11); ctx.lineCap = ctx.lineJoin = 'round';
  for (const b of bits) {
    const [kind, ...v] = b.trim().split(' '), n = v.map(Number);
    ctx.beginPath();
    if (kind === 'o') { ctx.arc(x + n[0] * u, y + n[1] * u, n[2] * u, 0, TAU); ctx.stroke(); } else if (kind === 'd') { ctx.arc(x + n[0] * u, y + n[1] * u, u * 0.55, 0, TAU); ctx.fill(); } else if (kind === 'l') { for (let i = 0; i < n.length; i += 2) if (i) ctx.lineTo(x + n[i] * u, y + n[i + 1] * u); else ctx.moveTo(x + n[0] * u, y + n[1] * u); ctx.stroke(); }
  }
}
function writing(ctx, text, cx, y, k, c, bees) { const w = text.length * k * 1.25; [...text].forEach((ch, i) => (bees ? hexGlyph : glyph)(ctx, ch, cx - w / 2 + i * k * 1.25 + k * 0.12, y, k, c)); return w; }
/** A plank with ant writing on it (or bee writing). */
export function plank(ctx, x, y, text, bees) {
  const w = text.length * 20 + 22;
  for (const d of [-0.32, 0.32]) line(ctx, [[x + w * d, y - 17], [x + w * d, y - 30]], CANDY.cream, 2);
  box(ctx, x - w / 2, y - 18, w, 34, 6, EARTH.bark, 2); writing(ctx, text, x, y - 9, 16, CANDY.cream, bees);
}
/** Every letter, and what it means: the poster in the school library. */
function letters(ctx, cx, y, k, fill, soft, bees) {
  const cols = 9, cw = k * 2.55, ch = k * 2.1;
  LETTERS.forEach((l, i) => { const gx = cx + (i % cols - (cols - 1) / 2) * cw - k * 0.95, gy = y + Math.floor(i / cols) * ch; (bees ? hexGlyph : glyph)(ctx, l, gx, gy, k, fill); words(ctx, l, gx + k * 1.6, gy + k * 0.86, k * 0.95, soft); });
}
export function poster(ctx, x, y, bees) {
  box(ctx, x - 158, y - 72, 316, 142, 8, EARTH.bark, 2); rrect(ctx, x - 151, y - 65, 302, 128, 5); ctx.fillStyle = CANDY.cream; ctx.fill();
  words(ctx, bees ? 'BEE HEX-SCRIPT' : 'ANT WRITING', x, y - 44, 18, CANDY.berryRed); letters(ctx, x, y - 30, 13, EARTH.soilDark, CANDY.berryRed, bees);
}
/** Next to a sign, it's shown big; once you've seen the poster, with the letters to work it out. */
export function readSign(ctx, W, y, text, known, bees) {
  const small = W < 560, k = Math.min(small ? 20 : 30, (W - 60) / (text.length * 1.25)), w = Math.min(W - 16, known ? (small ? 366 : 470) : Math.max(300, text.length * k * 1.25 + 50)), lk = small ? 14.5 : 18.5, h = k + 40 + (known ? lk * 1.55 * 3 + 14 : 18);
  ctx.save(); ctx.globalAlpha = 0.96; box(ctx, (W - w) / 2, y, w, h, 14, CANDY.cream, 2.5); ctx.globalAlpha = 1;
  writing(ctx, text, W / 2, y + 16, k, CANDY.berryRed, bees);
  if (known) letters(ctx, W / 2, y + k + 36, lk, EARTH.soilDark, EARTH.soilLight, bees); else words(ctx, bees ? 'Bee writing! The letters are in the Post Office' : 'Ant writing! The letters are in the school library', W / 2, y + k + 40, small ? 13 : 15, EARTH.soilDark);
  ctx.restore();
}

// ---- Hidden rooms and baby ants ----------------------------------------------------------------

/** A crack in a wall you can walk through. */
export function crack(ctx, { wall: [x, y, w, h], room }, t) {
  const open = room[0] < x ? x + w : x, d = room[0] < x ? -1 : 1, ex = open * T + d * 5, top = y * T;
  line(ctx, [[ex, top + 8], [ex + d * 9, top + h * T * 0.3], [ex + d * 2, top + h * T * 0.45], [ex + d * 13, top + h * T * 0.7], [ex + d * 5, top + h * T - 4]], rgba(EARTH.soilDark, 0.85), 3.4);
  line(ctx, [[ex + d * 9, top + h * T * 0.3], [ex + d * 20, top + h * T * 0.24]], rgba(EARTH.soilDark, 0.7), 2.4); line(ctx, [[ex + d * 13, top + h * T * 0.7], [ex + d * 24, top + h * T * 0.78]], rgba(EARTH.soilDark, 0.7), 2.4);
  sparkle(ctx, ex + d * 8, top + h * T * 0.5, 7, (t * 0.35) % 1);
}
/** A baby ant, with a bib and a dummy. */
export function baby(ctx, x, y, t, dir = 1, moving = false) {
  ctx.save(); ctx.translate(x, y - (moving ? Math.abs(Math.sin(t * 9)) * 5 : 0));
  standingAnt(ctx, 9.5, 'worker', moving ? t * 1.4 : t * 0.2, { hx: dir * 0.7, hy: 0 });
  const k = 9.5 / 11; poly(ctx, [[-5 * k, -23 * k], [5 * k, -23 * k], [4 * k, -15 * k], [-4 * k, -15 * k]], '#ffffff', 1); ball(ctx, dir * 2.4 * k, -25.4 * k, 2.6, CANDY.bubblegum, { line: 0.8 });
  ctx.restore();
}

// ---- Things that move --------------------------------------------------------------------------

export function movers(ctx, s, t) {
  (s.map.movers ?? []).forEach((m, i) => {
    const q = N.moverAt(s, i), x = q.x * T, y = q.y * T, w = m.wide * T;
    if (m.from?.[0] < -900) return; // (in some other part of the map)
    if (s.map.den) (s.map.hot ? hotRide : ride)(ctx, m, x, y, w, t, N.moverAt(s, i, s.clock + 0.05).x >= q.x ? 1 : -1);
    else if (m.look === 'teacup') P.teacup(ctx, x, y, w, i, t);
    else if (s.map.music) M.mover(ctx, s, m, i, x, y, w, t);
    else if (s.map.air) O.mover(ctx, s, m, i, x, y, w, t);
    else if (s.map.nap) U.mover(ctx, s, m, i, x, y, w, t);
    else if (m.rise) Z.mover(ctx, m, x, y, w, s.clock, t);
    else if (m.look === 'crane') I.mover(ctx, x, y, w, i, t, N.moverAt(s, i, s.clock + 0.05).x >= q.x ? 1 : -1);
    else if (s.map.toy) Y.mover(ctx, s, m, x, y, w, t, i);
    else if (m.look === 'balloon') {
      const c = COLORS[(i * 3 + 1) % 8];
      line(ctx, [[x, y + 84], [x + Math.sin(t * 2) * 4, y + 118]], CANDY.cream, 2); ctx.save(); ctx.translate(x + Math.sin(t * 2) * 5, y + 158); standingAnt(ctx, 11, 'worker', t * 0.4, { hx: 0.5, hy: 0 }); ctx.restore();
      oval(ctx, x, y + 44, w * 0.42, 42, c, { line: 2 }); gloss(ctx, x - 16, y + 26, 16, 0.7); box(ctx, x - w / 2, y, w, 9, 4, EARTH.bark, 1.6);
    } else if (m.look === 'snowball') {
      const r = 43; shadow(ctx, x, y + 86, 40, 8, 0.3); ball(ctx, x, y + r, r, '#ffffff', { line: 2.2 });
      for (let k = 0; k < 6; k++) { const a = x / r + k * TAU / 6, rr = r * (0.45 + 0.3 * (k % 2)); ball(ctx, x + Math.cos(a) * rr, y + r + Math.sin(a) * rr, 4.5, SPRINKLES[k % SPRINKLES.length], { line: 0.8 }); }
    } else if (m.nose || m.look === 'raft' || m.look === 'party') V.mover(ctx, m, x, y, w, t, i, s.me.on === i ? s.me.tickle ?? 0 : 0);
    else if (m.look === 'bubble') bubble(ctx, x, y, w, t);
    else if (m.look === 'peg') bigPeg(ctx, x, y, w, t);
    else if (m.look === 'cloud') { // a cardboard one, on strings
      for (const d of [-1, 1]) line(ctx, [[x + d * w * 0.3, y], [x + d * w * 0.3, y - 260]], CANDY.cream, 1.8);
      for (const [dx, r] of [[-0.34, 17], [0, 23], [0.34, 17]]) ball(ctx, x + dx * w, y + 17, r, CANDY.cream, { glossy: false, line: 1.8 });
      box(ctx, x - w / 2, y - 1, w, 12, 6, '#ffffff', 1.8);
    }
    else {
      const from = m.from, to = m.to; ctx.save(); ctx.setLineDash([3, 10]); line(ctx, [[from[0] * T, from[1] * T + 7], [to[0] * T, to[1] * T + 7]], rgba(CANDY.cream, 0.4), 3); ctx.restore();
      box(ctx, x - w / 2, y - 1, w, 16, 8, CANDY.cookie, 1.8); for (let k = 0; k < 6; k++) ball(ctx, x - w * 0.4 + k * w * 0.16, y + 5 + (k % 2) * 4, 3, COLORS[k], { line: 0.6 });
      for (const d of [-1, 1]) poly(ctx, [[x + d * (w / 2 + 5), y + 2], [x + d * (w / 2 + 5), y + 12], [x + d * (w / 2 + 13), y + 7]], CANDY.lemon, 1);
    }
  });
}
export function crumblies(ctx, s, t) {
  for (const [x, y, w] of s.map.crumbly ?? []) for (let c = x; c < x + w; c++) {
    const left = s.crumbs[y * s.map.cols + c] ?? null;
    if (left != null && left < 0) { if (left < -N.MEND + 0.5) { ctx.globalAlpha = (-left - N.MEND + 0.5) * 2; } else continue; }
    const dx = left > 0 ? Math.sin(t * 60) * 2 : 0, bx = c * T + dx;
    rrect(ctx, bx + 1, y * T - 1, T - 2, 13, 5); ctx.fillStyle = litFill(ctx, bx + 16, y * T, 36, CANDY.peanut); ctx.fill(); outline(ctx, CANDY.peanut, 1.5);
    line(ctx, [[bx + 12, y * T], [bx + 17, y * T + 6], [bx + 13, y * T + 11]], EARTH.soil, 1.6); line(ctx, [[bx + 31, y * T], [bx + 28, y * T + 5], [bx + 35, y * T + 11]], EARTH.soil, 1.6);
    ctx.globalAlpha = 1;
  }
}
/** A jelly beetle: his back's a trampoline. squash: 1 just after a bounce. */
export function beetle(ctx, x, y, t, squash) {
  const h = 44 * (1 - squash * 0.45) + Math.sin(t * 3) * 1.2, w = 42 * (1 + squash * 0.2), c = CANDY.lime;
  shadow(ctx, x, y - 1, 42, 8, 0.3);
  for (const d of [-26, -9, 9, 26]) line(ctx, [[x + d, y - 10], [x + d * 1.12, y - 1]], shade(c, 0.45), 5);
  ball(ctx, x - 38, y - 15, 11, shade(c, 0.12), { line: 1.6 }); for (const d of [-4, 4]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - 41 + d, y - 18, 4, 0, TAU); ctx.fill(); ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.arc(x - 42 + d, y - 18, 1.8, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(x - w, y - 7); ctx.bezierCurveTo(x - w, y - h * 1.35, x + w, y - h * 1.35, x + w, y - 7); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 12, y - 30, 50, c); ctx.globalAlpha = 0.93; ctx.fill(); ctx.globalAlpha = 1; outline(ctx, c, 2.2);
  for (const [dx, dy] of [[-18, 0.45], [2, 0.7], [20, 0.42]]) ball(ctx, x + dx, y - 6 - h * dy, 5, CANDY.mint, { line: 0.9 }); gloss(ctx, x - 14, y - h * 0.82, 18, 0.8);
  if (!squash) { const b = Math.sin(t * 4) * 4; poly(ctx, [[x - 9, y - 72 + b], [x + 9, y - 72 + b], [x, y - 84 + b]], CANDY.lemon, 1.6); }
}
export function blaster(ctx, x, y, t, k = 1) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.4) * 4 * (k > 0.8 ? 1 : 0)); ctx.scale(k, k); if (k > 0.8) glow(ctx, 0, 0, 46, CANDY.bubblegum, 0.55);
  box(ctx, -7, 2, 11, 18, 4, CANDY.sky, 1.6); box(ctx, -16, -8, 34, 13, 5, CANDY.sky, 1.8); poly(ctx, [[18, -9], [27, -13], [27, 9], [18, 5]], CANDY.lemon, 1.6); ball(ctx, -3, -14, 9, CANDY.bubblegum, { line: 1.5 }); gloss(ctx, -6, -17, 5, 0.8); ctx.restore();
}
export function gumShots(ctx, s, t) { for (const b of s.shots) { ball(ctx, b.x * T, b.y * T, 9 + Math.sin(t * 30) * 1.5, CANDY.bubblegum, { line: 1.5 }); gloss(ctx, b.x * T - 3, b.y * T - 3, 5, 0.8); } }
export function gummed(ctx, left, t) {
  const shake = left < 2 ? Math.sin(t * 30) * 2 : 0; ctx.fillStyle = rgba(CANDY.bubblegum, 0.5); ctx.beginPath(); ctx.ellipse(shake, -34, 38, 40, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = CANDY.strawberry; ctx.lineWidth = 3; ctx.stroke(); gloss(ctx, -14, -54, 20, 0.8); oval(ctx, 0, 0, 36, 7, CANDY.bubblegum, { line: 1.4 });
}

// ---- Syrup, the dark, and who lives there -------------------------------------------------------

export function syrup(ctx, s, t) {
  const m = s.map.syrup; if (!m) return;
  const y = N.tide(s) * T, bath = m.bath, c = m.milk ? '#ffffff' : m.deep ? mix(CANDY.mint, CANDY.sky, 0.5) : m.sea ? CANDY.blueberry : bath ? CANDY.sky : m.fizzy ? CANDY.bubblegum : CANDY.toffee;
  for (const [rx, ry, w, h] of m.pools) {
    const top = Math.max(ry * T, y), bottom = (ry + h) * T; if (top >= bottom) continue;
    const g = ctx.createLinearGradient(0, top, 0, bottom); g.addColorStop(0, rgba(c, 0.5)); g.addColorStop(1, rgba(shade(c, 0.45), 0.68)); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(rx * T, bottom); for (let x = rx * T; x <= (rx + w) * T; x += 16) ctx.lineTo(x, top + (y > ry * T ? Math.sin(x * 0.03 + t * 1.6) * 3 : 0)); ctx.lineTo((rx + w) * T, bottom); ctx.closePath(); ctx.fill();
    if (y > ry * T) { ctx.strokeStyle = rgba(bath || m.sea ? '#ffffff' : CANDY.lemon, 0.85); ctx.lineWidth = 4; ctx.beginPath(); for (let x = rx * T; x <= (rx + w) * T; x += 16) ctx.lineTo(x, top + Math.sin(x * 0.03 + t * 1.6) * 3); ctx.stroke(); if (bath) for (let i = 0; i < w * 3; i++) ball(ctx, (rx + (i + 0.5) / 3) * T, top - 3 + Math.sin(t * 2 + i) * 2, 8 + hash(i, 4) * 8, '#ffffff', { glossy: false, line: 0.7 }); }
    for (let i = 0; i < w; i++) { const k = (hash(i, 2) + t * 0.12) % 1, bx = (rx + hash(i, 1) * w) * T, by = bottom - k * (bottom - top); ctx.globalAlpha = 0.45 * (1 - k); ball(ctx, bx + Math.sin(t + i) * 5, by, 3 + hash(i, 3) * 5, bath ? '#ffffff' : CANDY.lemon, { line: 0.6 }); ctx.globalAlpha = 1; }
  }
}
/** Mumbles: an enormous, very forgetful catfish. */
export function monster(ctx, s, t) {
  const m = s.monster; if (!m) return;
  const c = CANDY.grape, chase = m.st === 'chase', open = chase ? 0.75 + Math.sin(t * 9) * 0.25 : m.st === 'huh' ? 0.15 : 0.05, tail = Math.sin(t * (chase ? 9 : 3)) * 14;
  ctx.save(); ctx.translate(m.x * T, m.y * T); ctx.scale(m.dir, 1); ctx.rotate(Math.max(-0.4, Math.min(0.4, m.vy * 0.12)));
  poly(ctx, [[-70, 0], [-118, -34 + tail], [-104, tail * 0.6], [-118, 34 + tail]], shade(c, 0.12), 2.2); poly(ctx, [[-28, -44], [-6, -74], [22, -44]], shade(c, 0.12), 2);
  oval(ctx, 0, 0, 84, 52, c, { line: 2.6 }); ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 82, 50, 0, 0, TAU); ctx.clip(); oval(ctx, 4, 38, 76, 28, CANDY.cream, { glossy: false, line: 0 }); for (const x of [-58, -34, -10]) { ctx.strokeStyle = rgba(CANDY.mint, 0.6); ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x - 30, -10, 46, -0.9, 0.6); ctx.stroke(); } ctx.restore();
  ctx.save(); ctx.translate(-10, 18); ctx.rotate(0.5 + Math.sin(t * 5) * 0.25); oval(ctx, -16, 8, 22, 9, shade(c, 0.12), { line: 1.8 }); ctx.restore();
  ctx.beginPath(); ctx.ellipse(66, 14, 17, 5 + open * 25, 0, 0, TAU); ctx.fillStyle = CANDY.berryRed; ctx.fill(); outline(ctx, c, 5);
  for (const [dx, dy, r] of [[34, -28, 17], [62, -26, 14]]) { ball(ctx, dx, dy, r, '#ffffff', { glossy: false, line: 1.8 }); ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.arc(dx + 4, dy + (chase ? 1 : 5), r * 0.36, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx, dy, r + 0.5, Math.PI + (chase ? 0.75 : 0.05), -(chase ? 0.75 : 0.05)); ctx.closePath(); ctx.fill(); }
  for (const d of [0, 1]) line(ctx, [[60, 4 + d * 26], [88, -4 + d * 30 + Math.sin(t * 4 + d) * 5], [104, 14 + d * 24 + Math.sin(t * 4 + d) * 8]], CANDY.licorice, 4);
  if (m.hat) V.bicorne(ctx);
  ctx.restore();
  if (m.st === 'huh') { const y = m.y * T - 92; ball(ctx, m.x * T, y, 19, '#ffffff', { glossy: false, line: 1.6 }); words(ctx, '?', m.x * T, y + 10, 28, CANDY.grape); }
}
let night = null;
/** The dark, with holes in it where there's light. Drawn small and stretched: it's soft anyway. */
export function dark(ctx, s, W, H, k, x0, y0, t) {
  if (typeof document === 'undefined' || !document.createElement) return;
  night ??= document.createElement('canvas'); const f = 0.25, w = Math.ceil(W * f), h = Math.ceil(H * f);
  if (night.width !== w || night.height !== h) { night.width = w; night.height = h; }
  const c = night.getContext('2d'); if (!c) return;
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.fillStyle = rgba(CANDY.licorice, 0.9); c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => { const px = (x * T - x0) * k * f, py = (y * T - y0) * k * f, pr = r * T * k * f; if (px < -pr || py < -pr || px > w + pr || py > h + pr) return; const g = c.createRadialGradient(px, py, pr * 0.15, px, py, pr); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.75})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(px - pr, py - pr, pr * 2, pr * 2); };
  const p = s.me; hole(p.x, p.y - 0.8, (p.low ? 2.4 : 6.6) + Math.sin(t * 3) * 0.1);
  s.map.lanterns.forEach(([x, y], i) => hole(x + 0.7, y - 1, i === s.lantern ? 4.2 : 2, 0.95));
  for (const a of s.ants) if (a.st !== 'sleep') { hole(a.x, a.y - 0.8, 1.7, 0.85); for (const d of [1.6, 3.2, 4.8]) if (d < N.sightline(s, a)) hole(a.x + a.dir * d, a.y - 0.9, 1.5, 0.5); } else hole(a.x, a.y - 0.6, 1.2, 0.5);
  for (const q of s.candies) if (!q.got) hole(q.x, q.y - 0.6, 1.5, 0.75);
  for (const q of s.keys) if (!q.got) hole(q.x, q.y - 0.6, 1.5, 0.75);
  if (s.monster) hole(s.monster.x + s.monster.dir, s.monster.y, 2.8, 0.7);
  for (const [x, y, w] of s.map.pools ?? []) for (let q = 1; q < w; q += 2.4) hole(x + q, y - 0.3, 3.1 + Math.sin(t * 2 + q) * 0.15, 0.9); for (const [x, y] of s.map.flames ?? []) hole(x + 0.5, y - 0.6, 2.1, 0.8);
  for (const b of s.map.hot ? V.rollersOf(s) : []) hole(b.x, b.y - 0.5, 2, 0.9);
  hole(s.map.chute.x + 0.5, s.map.chute.y - 1.5, 2.6, 0.8); for (const [x, y] of s.map.beetles ?? []) hole(x, y - 0.6, 1.9, 0.7);
  ctx.save(); ctx.setTransform(ctx.getTransform().a / k, 0, 0, ctx.getTransform().d / k, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(night, 0, 0, W, H); ctx.restore();
}

// ---- What's on the walls -----------------------------------------------------------------------

export function caveWalls(ctx, t, seesX) {
  const F = (r) => r * T;
  // Drips from the roof, and glowing toadstools.
  for (const [x0, x1, y] of [[2, 18, 3], [18, 32, 5], [32, 46, 3], [54, 80, 3], [2, 16, 16], [16, 60, 17], [66, 82, 15], [62, 82, 27], [2, 16, 30]]) for (let x = x0 + 0.6; x < x1 - 0.4; x += 1.15) { if (!seesX(x)) continue; const h = 14 + hash(Math.round(x * 9), y) * 44, w = 9 + hash(Math.round(x * 7), y) * 8; poly(ctx, [[x * T - w, F(y) - 2], [x * T + w, F(y) - 2], [x * T + 2, F(y) + h], [x * T - 2, F(y) + h]], mix(CANDY.toffee, EARTH.soilDark, 0.35), 1.4); const k = (t * 0.4 + hash(Math.round(x * 5), 3)) % 1; ctx.globalAlpha = 1 - k; ball(ctx, x * T, F(y) + h + k * 40, 3.4, CANDY.toffee, { line: 0.7 }); ctx.globalAlpha = 1; }
  for (const [x, y, i] of [[7, 9, 0], [15.4, 9, 1], [27.4, 9, 2], [45, 13, 0], [55.6, 13, 1], [70, 13, 2], [3, 20, 1], [10, 20, 0], [19, 35, 2], [33, 35, 0], [43, 35, 1], [56, 35, 2], [12, 35, 1], [67, 23, 0], [77.4, 23, 1], [63, 35, 2], [80, 35, 0]]) if (seesX(x)) { const c = [CANDY.mint, CANDY.sky, CANDY.bubblegum][i]; glow(ctx, x * T, F(y) - 18, 66, c, 0.4 + Math.sin(t * 1.4 + x) * 0.08); for (const [dx, h] of [[-12, 17], [8, 28], [22, 13]]) { tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x * T + dx, F(y)); ctx.lineTo(x * T + dx, F(y) - h); }, CANDY.cream, 4.5); oval(ctx, x * T + dx, F(y) - h, 11, 6.5, c, { line: 1.2 }); } }
  // Syrup falls into the lake.
  for (const x of [22, 41, 55]) if (seesX(x)) { ctx.fillStyle = rgba(CANDY.toffee, 0.5); ctx.fillRect(x * T - 18, F(17), 36, F(18)); ctx.fillStyle = rgba(CANDY.lemon, 0.35); for (let i = 0; i < 9; i++) { const k = (i / 9 + t * 0.35) % 1; ctx.fillRect(x * T - 12 + (i % 3) * 9, F(17) + k * F(18), 4, 34); } }
  if (seesX(20)) sign(ctx, 'MIND THE STEP', 20.6 * T, F(5) + 16, CANDY.tangerine, 15);
  if (seesX(43)) sign(ctx, 'NO SWIMMING', 43 * T, F(4), CANDY.cherry, 17);
}
function gear(ctx, x, y, r, a, c) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); box(ctx, -r * 0.16, -r * 1.2, r * 0.32, r * 0.4, 3, c, 1.4); } ball(ctx, 0, 0, r, c, { line: 2 }); ball(ctx, 0, 0, r * 0.35, shade(c, 0.4), { glossy: false, line: 1.4 }); ctx.restore(); }
const pipe = (ctx, pts, c, w = 15) => tube(ctx, () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * T, y * T) : ctx.moveTo(x * T, y * T))); }, c, w);
export function factoryWalls(ctx, t, seesX) {
  const F = (r) => r * T;
  pipe(ctx, [[2, 4], [15, 4], [15, 3.4], [36, 3.4]], CANDY.grape); pipe(ctx, [[64, 4.2], [84, 4.2]], CANDY.mint); pipe(ctx, [[44, 29], [82, 29]], CANDY.tangerine); pipe(ctx, [[6, 23.4], [40, 23.4]], CANDY.sky, 20); pipe(ctx, [[14, 23.4], [14, 27]], CANDY.sky); pipe(ctx, [[34, 23.4], [34, 28]], CANDY.sky);
  for (const [x, y, r, d, i] of [[27, 6, 34, 1, 1], [28.9, 7.6, 24, -1, 5], [18, 26, 44, 1, 2], [20.4, 28.4, 30, -1, 3], [31, 27, 38, 1, 4], [60, 17.6, 26, 1, 0], [78, 31.6, 24, -1, 6]]) if (seesX(x)) { ctx.globalAlpha = 0.75; gear(ctx, x * T, F(y), r, t * d * 34 / r * 0.5, COLORS[i]); ctx.globalAlpha = 1; }
  if (seesX(5)) sign(ctx, 'HORDES MADE HERE', 6 * T, F(4.6), CANDY.cherry, 18);
  // Crates with an ant on, balloons on strings, snow, and the coats.
  for (const [x, y] of [[9.4, 9], [10.5, 9], [10, 8.05], [50, 34], [66, 34], [67.2, 34], [80, 34], [37, 34]]) if (seesX(x)) { box(ctx, x * T - 22, F(y) - 45, 44, 45, 4, EARTH.bark, 1.8); oval(ctx, x * T, F(y) - 22, 9, 7, CANDY.chocolate, { line: 1 }); for (const d of [-1, 1]) line(ctx, [[x * T + d * 3, F(y) - 28], [x * T + d * 8, F(y) - 35]], CANDY.chocolate, 2); }
  for (let i = 0; i < 9; i++) { const x = 17.4 + i * 2.1; if (!seesX(x)) continue; const y = 11 + hash(i, 6) * 4 + Math.sin(t + i) * 0.15; ctx.globalAlpha = 0.5; line(ctx, [[x * T, F(y)], [x * T + 5, F(18)]], CANDY.cream, 1.4); oval(ctx, x * T, F(y), 17, 21, COLORS[i % 8], { line: 1.4 }); ctx.globalAlpha = 1; }
  if (seesX(53)) { for (let i = 0; i < 40; i++) { const k = (hash(i, 1) + t * 0.08) % 1; ctx.fillStyle = rgba('#ffffff', 0.7); ctx.beginPath(); ctx.arc((42 + hash(i, 2) * 22) * T + Math.sin(t + i) * 12, (2 + k * 9) * T, 2.6, 0, TAU); ctx.fill(); } for (let x = 42.5; x < 64; x += 1) oval(ctx, x * T, F(11), 30, 7, '#ffffff', { glossy: false, line: 0 }); }
  for (let i = 0; i < 6; i++) if (seesX(45.4 + i)) { const x = (45.6 + i * 1.2) * T; line(ctx, [[x, F(15) + 20], [x, F(15) + 34]], EARTH.stone, 2); poly(ctx, [[x - 9, F(15) + 34], [x + 9, F(15) + 34], [x + 17, F(15) + 80], [x - 17, F(15) + 80]], [CANDY.caramel, CANDY.cookie, CANDY.peanut][i % 3], 1.5); }
  if (seesX(48)) line(ctx, [[44.8 * T, F(15) + 20], [53 * T, F(15) + 20]], EARTH.stone, 5);
  // The band's stage, the paint pots, the belt, and the Great Sweet Machine.
  if (seesX(77)) { box(ctx, 73.6 * T, F(11) - 9, 7 * T, 10, 3, CANDY.cherry, 1.6); for (const x of [74.2, 80]) for (const d of [0, 1]) { box(ctx, x * T - 20, F(11) - 50 - d * 42, 40, 41, 5, EARTH.soilDark, 1.8); ball(ctx, x * T, F(11) - 29 - d * 42, 13, CANDY.licorice, { line: 1.4 }); } }
  for (let i = 0; i < 6; i++) { const x = 70 + i * 2.3; if (seesX(x)) { box(ctx, x * T - 21, F(24) - 38, 42, 38, 5, EARTH.stone, 1.8); oval(ctx, x * T, F(24) - 38, 21, 6, COLORS[i], { line: 1.4 }); poly(ctx, [[x * T - 12, F(24) - 36], [x * T - 2, F(24) - 36], [x * T - 6, F(24) - 14]], COLORS[i], 0); } }
  if (seesX(56) || seesX(70)) for (let i = 0; i < 16; i++) { const x = 45 + (i * 2.4 + t * 0.9) % 36.5; if (seesX(x)) { ctx.globalAlpha = 0.65; line(ctx, [[x * T, F(29) + 8], [x * T, F(29) + 34]], EARTH.stone, 2.4); ball(ctx, x * T, F(29) + 46, 13, COLORS[i % 8], { line: 1.4 }); ctx.globalAlpha = 1; } }
  if (seesX(23)) { const x = 24.5 * T; box(ctx, x - 150, F(29.4), 300, F(34) - F(29.4), 14, CANDY.strawberry, 2.6); box(ctx, x - 118, F(30.1), 236, 74, 10, mix(CANDY.sky, CANDY.cream, 0.5), 2); for (let i = 0; i < 12; i++) ball(ctx, x - 104 + (i % 6) * 41 + Math.sin(t * 3 + i) * 5, F(30.5) + Math.floor(i / 6) * 32 + Math.cos(t * 4 + i) * 5, 11, COLORS[i % 8], { line: 1.2 }); for (let i = 0; i < 5; i++) ball(ctx, x - 90 + i * 45, F(33) + 6, 9, (Math.floor(t * 3) + i) % 3 ? COLORS[i] : '#ffffff', { line: 1.4 }); sign(ctx, 'HORDE-O-MATIC', x, F(28.4), CANDY.grape, 22); }
}
function column(ctx, x, top, bottom) { box(ctx, x - 13, top + 16, 26, bottom - top - 28, 4, mix(CANDY.cream, CANDY.strawberry, 0.25), 1.8); for (const d of [-5, 4]) line(ctx, [[x + d, top + 24], [x + d, bottom - 18]], rgba(CANDY.strawberry, 0.4), 2); box(ctx, x - 21, top + 3, 42, 14, 4, CANDY.gold, 1.6); box(ctx, x - 21, bottom - 13, 42, 13, 4, CANDY.gold, 1.6); }
function window(ctx, x, y, i) { ctx.beginPath(); ctx.moveTo(x - 26, y + 84); ctx.lineTo(x - 26, y + 26); ctx.arc(x, y + 26, 26, Math.PI, 0); ctx.lineTo(x + 26, y + 84); ctx.closePath(); ctx.fillStyle = rgba(COLORS[i % 8], 0.75); ctx.fill(); outline(ctx, CANDY.gold, 4); line(ctx, [[x, y], [x, y + 84]], CANDY.gold, 3); line(ctx, [[x - 26, y + 42], [x + 26, y + 42]], CANDY.gold, 3); oval(ctx, x - 13, y + 62, 6, 9, COLORS[(i + 3) % 8], { line: 1 }); ball(ctx, x + 13, y + 24, 6, COLORS[(i + 5) % 8], { line: 1 }); }
export function palaceWalls(ctx, t, seesX) {
  const F = (r) => r * T;
  for (const [x, a, b] of [[6.6, 3, 9], [16.6, 3, 9], [19.2, 3, 11], [27.5, 3, 11], [35, 3, 11], [45, 3, 13], [63, 3, 13], [84.8, 3, 13], [19, 15, 23], [41, 15, 23], [47, 17, 25], [67, 17, 25], [8, 27, 38], [19.6, 27, 38], [40, 27, 38], [49.4, 27, 38], [55.6, 27, 38]]) if (seesX(x)) column(ctx, x * T, F(a), F(b));
  for (const [x, y, i] of [[4.6, 3.9, 0], [14.6, 3.9, 3], [23.4, 4, 1], [32.6, 4, 5], [57.4, 17.6, 2], [64.4, 17.6, 6], [14, 28, 4], [24, 28, 1], [36.6, 28, 0], [52.6, 28, 2]]) if (seesX(x)) window(ctx, x * T, F(y), i);
  for (const [x0, x1, y] of [[3, 17, 9], [19, 35, 11], [12, 56, 38]]) for (let x = Math.ceil(x0); x < x1; x++) if (seesX(x)) { ctx.fillStyle = rgba(CANDY.berryRed, 0.9); ctx.fillRect(x * T - 0.5, F(y) - 6, T + 1, 6); ctx.fillStyle = CANDY.gold; ctx.fillRect(x * T - 0.5, F(y) - 7, T + 1, 2); }
  // The kitchen: a stove, and pots on hooks.
  if (seesX(49)) { box(ctx, 48 * T, F(13) - 74, 104, 74, 6, EARTH.stone, 2); box(ctx, 48 * T + 14, F(13) - 52, 52, 40, 5, CANDY.licorice, 1.6); ctx.globalAlpha = 0.75 + Math.sin(t * 9) * 0.15; oval(ctx, 48 * T + 40, F(13) - 26, 19, 12, CANDY.tangerine, { line: 0 }); ctx.globalAlpha = 1; box(ctx, 48 * T + 30, F(13) - 106, 58, 32, 7, CANDY.cherry, 1.8); for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; ctx.globalAlpha = 0.5 * (1 - k); ball(ctx, 49.2 * T + Math.sin(t + i * 2) * 8, F(13) - 112 - k * 50, 7 + k * 9, '#ffffff', { glossy: false, line: 0 }); ctx.globalAlpha = 1; } }
  if (seesX(55)) { line(ctx, [[50.6 * T, F(3) + 26], [57 * T, F(3) + 26]], EARTH.stone, 5); for (let i = 0; i < 6; i++) { const x = (51 + i * 1.1) * T, w = Math.sin(t * 1.5 + i) * 0.06; ctx.save(); ctx.translate(x, F(3) + 28); ctx.rotate(w); line(ctx, [[0, 0], [0, 24]], EARTH.stone, 3.4); box(ctx, -15, 22, 30, 21, 6, [CANDY.caramel, CANDY.cherry, CANDY.sky][i % 3], 1.5); ctx.restore(); } }
  if (seesX(67)) for (let i = 0; i < 3; i++) box(ctx, (64.5 + i * 1.8) * T, F(9) + 30, 46, 66, 5, COLORS[(i * 3 + 1) % 8], 1.6);
  // The bath: taps, tiles and an enormous rubber duck.
  if (seesX(78)) { for (let x = 71; x < 86; x++) for (const y of [11.6, 12.3]) if (seesX(x)) { rrect(ctx, x * T + 3, F(y) - 16, T - 6, 28, 4); ctx.fillStyle = rgba(CANDY.sky, 0.28); ctx.fill(); } tube(ctx, () => { ctx.beginPath(); ctx.moveTo(83.8 * T, F(13)); ctx.lineTo(83.8 * T, F(11.4)); ctx.lineTo(82.6 * T, F(11.4)); ctx.lineTo(82.6 * T, F(11.9)); }, CANDY.gold, 11); }
  if (seesX(78)) duck(ctx, (76.4 + Math.sin(t * 0.4) * 1.6) * T, F(13.5) + Math.sin(t * 1.7) * 4, Math.cos(t * 0.4) > 0 ? 1 : -1);
  // The treasure: heaps of gold and sweets.
  for (const [x, k] of [[22, 1.1], [29, 1.4], [36, 1.2]]) if (seesX(x)) { for (let i = 0; i < 26; i++) { const row = Math.floor(i / 9), dx = ((i % 9) - 4) * (15 - row * 3) * k; oval(ctx, x * T + dx + hash(i, 2) * 5, F(23) - 5 - row * 11 * k, 9, 6, i % 4 ? CANDY.gold : COLORS[i % 8], { line: 1 }); } sparkle(ctx, x * T, F(23) - 40, 10, (t * 0.4 + x) % 1); }
  // The bedroom: the King's bed (unslept in), a night light, and a lot of sheep to count.
  if (seesX(52)) { const x = 50.6 * T; box(ctx, x - 8, F(25) - 100, 16, 100, 6, CANDY.gold, 2); box(ctx, x, F(25) - 40, 168, 28, 8, '#ffffff', 2); box(ctx, x + 46, F(25) - 46, 128, 32, 9, CANDY.grape, 2); oval(ctx, x + 26, F(25) - 48, 27, 12, CANDY.cream, { line: 1.6 }); for (const d of [8, 164]) line(ctx, [[x + d, F(25) - 14], [x + d, F(25)]], CANDY.gold, 8); }
  if (seesX(61)) sign(ctx, 'ZZZ? NOPE.', 61 * T, F(17) + 118, CANDY.sky, 17);
  if (seesX(66)) sign(ctx, 'KING THIS WAY', 63.4 * T, F(30) + 16, CANDY.gold, 18);
}
function duck(ctx, x, y, d) { const c = CANDY.lemon; oval(ctx, x, y, 44, 26, c, { line: 2.2 }); poly(ctx, [[x - d * 34, y - 8], [x - d * 56, y - 30], [x - d * 26, y - 20]], c, 2); ball(ctx, x + d * 24, y - 34, 22, c, { line: 2.2 }); poly(ctx, [[x + d * 42, y - 38], [x + d * 62, y - 31], [x + d * 42, y - 25]], CANDY.tangerine, 1.8); ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.arc(x + d * 30, y - 40, 4, 0, TAU); ctx.fill(); }

// ---- The Ant King ------------------------------------------------------------------------------

/** One of the four bits of his music box. */
export function piece(ctx, kind, x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineCap = 'round';
  if (kind === 'drum') { box(ctx, -17, -9, 34, 18, 5, CANDY.gold, 1.8); for (let i = 0; i < 9; i++) ball(ctx, -12 + (i % 5) * 6, -4 + (i % 3) * 4, 1.7, shade(CANDY.gold, 0.5), { glossy: false, line: 0 }); } else if (kind === 'comb') { box(ctx, -16, -11, 32, 8, 3, EARTH.stone, 1.6); for (let i = 0; i < 7; i++) line(ctx, [[-13 + i * 4.4, -3], [-13 + i * 4.4, 12 - i * 1.6]], EARTH.stone, 2.6); } else if (kind === 'crank') { line(ctx, [[-14, 8], [2, 8], [2, -9], [13, -9]], CANDY.gold, 5); ball(ctx, 14, -9, 6, CANDY.cherry, { line: 1.4 }); } else { poly(ctx, [[-19, 7], [-13, -9], [13, -9], [19, 7]], CANDY.strawberry, 2); words(ctx, '♪', 0, 5, 16, '#ffffff'); }
  ctx.restore();
}
export function musicBox(ctx, s, t) {
  const x = (s.map.chute.x + 0.5) * T, y = s.map.chute.y * T, has = (k) => s.keys.find((q) => q.kind === k)?.got, on = s.phase !== 'play', ok = N.ready(s);
  if (ok) glow(ctx, x, y - 30, 120, CANDY.lemon, 0.5 + Math.sin(t * 4) * 0.15);
  shadow(ctx, x, y - 1, 46, 8, 0.3); box(ctx, x - 38, y - 38, 76, 38, 6, CANDY.sky, 2.2); for (const d of [-1, 1]) ball(ctx, x + d * 27, y - 19, 5, CANDY.gold, { line: 1 });
  ctx.globalAlpha = has('drum') ? 1 : 0.22; piece(ctx, 'drum', x, y - 24, 0.9); ctx.globalAlpha = has('comb') ? 1 : 0.22; piece(ctx, 'comb', x, y - 9, 0.6); ctx.globalAlpha = has('crank') ? 1 : 0.22; ctx.save(); ctx.translate(x + 40, y - 20); if (on) ctx.rotate(t * 5); piece(ctx, 'crank', 6, 0, 0.75); ctx.restore(); ctx.globalAlpha = has('lid') ? 1 : 0.22; piece(ctx, 'lid', x - (on || ok ? 16 : 0), y - (on || ok ? 58 : 44), 1.9); ctx.globalAlpha = 1;
  if (on) for (let i = 0; i < 9; i++) { const k = (t * 0.22 + i / 9) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); words(ctx, i % 2 ? '♪' : '♫', x + k * 560 + Math.sin(t * 2 + i) * 14, y - 70 - Math.sin(k * 3) * 170, 26 + (i % 3) * 7, COLORS[i % 8], '#ffffff'); ctx.globalAlpha = 1; }
}
/** The Ant King on his throne: enormous, and very tired. */
export function king(ctx, s, t) {
  const q = s.queen, x = q.x * T, y = q.y * T, out = s.phase !== 'play', asleep = out && (s.outT ?? 99) > 2.6, open = !out && q.awake > 0 || (out && !asleep && Math.sin(t * 2) > 0), looks = q.awake > 0 && q.awake < N.QUEEN_LOOK, d = out || s.me.x < q.x ? -1 : 1, k = 76 / 11;
  shadow(ctx, x, y - 2, 190, 16, 0.35);
  box(ctx, x - 112, y - 360, 224, 360, 34, CANDY.berryRed, 3); box(ctx, x - 88, y - 334, 176, 300, 24, shade(CANDY.berryRed, 0.2), 2); for (const e of [-1, 1]) { ball(ctx, x + e * 104, y - 362, 19, CANDY.gold, { line: 2.2 }); box(ctx, x + e * 122 - 26, y - 118, 52, 118, 12, CANDY.gold, 2.4); }
  box(ctx, x - 118, y - 44, 236, 44, 10, CANDY.gold, 2.6);
  ctx.save(); ctx.translate(x, y - 26); ctx.scale(1, 1 + Math.sin(t * (asleep ? 1.2 : 2)) * 0.012); standingAnt(ctx, 76, 'king', t * 0.05, { hx: d * 0.9, hy: 0 });
  const hx = d * 0.9, ex = hx * 3.4 * k, ey = -29.5 * k, c = ANT_COLOR.king ?? CANDY.cherry;
  ctx.rotate(hx * 0.1 + Math.sin(t * 0.4) * 0.05); // (leaning like the rest of him)
  poly(ctx, [[hx * 1.5 * k - 44, -35 * k], [hx * 1.5 * k - 50, -44 * k], [hx * 1.5 * k - 22, -39.5 * k], [hx * 1.5 * k, -46 * k], [hx * 1.5 * k + 22, -39.5 * k], [hx * 1.5 * k + 50, -44 * k], [hx * 1.5 * k + 44, -35 * k]], CANDY.gold, 3); for (const e of [-1, 0, 1]) ball(ctx, hx * 1.5 * k + e * 24, -37 * k, 6.5, COLORS[e + 1], { line: 1.4 });
  for (const e of [-1, 1]) { const px = ex + e * 2.8 * k; ctx.fillStyle = rgba(CANDY.grape, 0.55); ctx.beginPath(); ctx.ellipse(px, ey + 23, 17, 7, 0, 0, TAU); ctx.fill(); if (!open) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px, ey, 21, 0, TAU); ctx.fill(); ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(px, ey - 6, 14, 0.3, Math.PI - 0.3); ctx.stroke(); } }
  ctx.restore();
  const hy = y - 350, say = asleep ? null : out ? 'Ohhh… my music box…' : looks ? 'WHO\'S THERE?' : q.awake ? 'Hmm?' : Math.sin(t * 0.7) > 0.2 ? 'Can\'t… sleep…' : null;
  if (say) { ctx.font = FONT(26); const w = ctx.measureText(say).width + 30; rrect(ctx, x + d * 150 - w / 2, hy - 46, w, 42, 18); ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.grape, 1.8); words(ctx, say, x + d * 150, hy - 16, 26, looks ? CANDY.berryRed : EARTH.soilDark); }
  if (asleep) for (let i = 0; i < 4; i++) { const z = (t * 0.28 + i / 4) % 1; ctx.globalAlpha = Math.sin(z * Math.PI); words(ctx, 'Z', x + 40 + Math.sin(z * 6) * 16, hy + 20 - z * 100, 26 + z * 34, CANDY.cream, CANDY.licorice); ctx.globalAlpha = 1; }
  if (!out && !q.awake) { rrect(ctx, x - 62, hy - 78, 124, 17, 8); ctx.fillStyle = rgba(CANDY.licorice, 0.75); ctx.fill(); rrect(ctx, x - 58, hy - 74, Math.max(4, 116 * q.stir), 9, 4); ctx.fillStyle = q.stir > 0.65 ? CANDY.cherry : CANDY.lemon; ctx.fill(); }
}
/** The King's asleep: party! babies: how many you've brought home. */
export function party(ctx, s, t, babies) {
  const y = s.map.chute.y * T, on = s.outT ?? 99; if (on < 4.4) return;
  const come = Math.min(1, (on - 4.4) / 1.4), kinds = ['worker', 'band', 'soldier', 'jelly', 'balloon', 'worker', 'coat', 'band'];
  kinds.forEach((kind, i) => { const x = (11.6 + i * 1.75 + (1 - come) * 14) * T, hop = Math.abs(Math.sin(t * 5 + i)) * 15; ctx.save(); ctx.translate(x, y - hop); standingAnt(ctx, 17, kind, t * 0.9 + i, { hx: Math.sin(t * 3 + i) * 0.8, hy: 0, id: i }); if (kind !== 'coat' && kind !== 'soldier') poly(ctx, [[-9, -62], [9, -62], [0, -84]], COLORS[(i * 3) % 8], 1.6); ctx.restore(); });
  for (let i = 0; i < babies; i++) baby(ctx, (10.9 + i * 1.3 + (1 - come) * 14) * T, y + 2, t + i * 0.4, i % 2 ? 1 : -1, true);
  for (let i = 0; i < 60; i++) { const k = (hash(i, 1) + t * 0.16) % 1; ctx.save(); ctx.translate((6 + hash(i, 2) * 28) * T + Math.sin(t * 2 + i) * 14, (27 + k * 11) * T); ctx.rotate(t * 3 + i); ctx.fillStyle = SPRINKLES[i % SPRINKLES.length]; ctx.fillRect(-4, -2.4, 8, 5); ctx.restore(); }
  // …and up in the dark, somebody's watching.
  if (on > 7.4) { const a = Math.min(1, (on - 7.4) * 1.5), ex = 21.8 * T, ey = 28.9 * T, blink = Math.sin(t * 2.2) > 0.96 ? 0.1 : 1; ctx.globalAlpha = a; oval(ctx, ex, ey, 74, 46, CANDY.licorice, { glossy: false, line: 0 }); for (const d of [-1, 1]) { ctx.fillStyle = CANDY.lemon; ctx.beginPath(); ctx.ellipse(ex + d * 27, ey, 17, 21 * blink, 0, 0, TAU); ctx.fill(); ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.ellipse(ex + d * 27 - 4, ey + 4, 5, 10 * blink, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
}

/** The trench coat (the Horde Factory's costume), on the farmer or on its peg (y: feet). */
export function coat(ctx, d, sway = 0) {
  const c = CANDY.caramel;
  poly(ctx, [[-15, -45], [15, -45], [23 + sway, -5], [-23 + sway, -5]], c, 2); line(ctx, [[0, -43], [sway * 0.6, -6]], shade(c, 0.4), 2); poly(ctx, [[-13, -47], [0, -34], [13, -47], [16, -41], [2, -27], [-2, -27], [-16, -41]], shade(c, 0.15), 1.3); line(ctx, [[-18, -24], [18, -24]], shade(c, 0.45), 4);
  for (const y of [-33, -15]) for (const e of [-6, 6]) ball(ctx, e, y, 2.2, CANDY.gold, { line: 0.6 });
  for (const e of [-1, 1]) { const wig = Math.sin(sway + e); line(ctx, [[d * 2 + e * 6, -74], [d * 3 + e * 11 + wig, -90]], CANDY.chocolate, 2.6); ball(ctx, d * 3 + e * 11 + wig, -92, 4.4, CANDY.lemon, { line: 0.9 }); }
}
