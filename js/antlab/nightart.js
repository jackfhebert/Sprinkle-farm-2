// Sugar Ants, The Midnight Tailors: drawing the Night Shift critters, the
// swoopers, their towers, parcels, stink, fog and the barn (PRD §8.0: palette
// colours only, light from the top-left, darker outlines, soft shadows).
import { TILE, antAt, pointAt, towerStats } from './round.js';
import { CANDY, CHARACTER, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, hash, shadow, gloss, sparkle, tube, rrect, poly } from '../art/kit.js';
import { drawFox } from '../art/characters.js';
import { drawPossum, drawSkunk } from '../art/critters.js';
import { BEAM, FAINT_SECS, STINK_WIDE, runnerAt, stitches } from './night.js';

const TAU = Math.PI * 2;
const GREY = EARTH.stone, DARK = CHARACTER.shadowBand, INK = CHARACTER.shadowMan;
const label = (ctx, text, x, y, size, color) => {
  ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.strokeStyle = CANDY.licorice; ctx.fillStyle = color; ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
};
const curve = (ctx, color, w, build) => { ctx.beginPath(); build(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };

// ---- Critters ------------------------------------------------------------------------------------------
/** A raccoon with a mask, a stripy tail and a little sewing bag. */
export function drawRaccoon(ctx, x, y, s, t, { dir = 1, walk = 0 } = {}) {
  const w = walk * 8, coat = mix(GREY, DARK, 0.35);
  shadow(ctx, x, y, 18 * s, 4.5 * s);
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ctx.translate(0, -Math.abs(Math.sin(w)) * 1.2);
  // The tail: fat, with dark rings.
  ctx.save(); ctx.translate(-12, -11); ctx.rotate(-0.5 + Math.sin(t * 3) * 0.1);
  oval(ctx, -11, 0, 13, 6.5, coat, { line: 1.3 });
  for (const dx of [-4, -11, -18]) curve(ctx, DARK, 3.4, () => { ctx.moveTo(dx, -5); ctx.quadraticCurveTo(dx - 2, 0, dx, 5); });
  ctx.restore();
  for (const [i, dx] of [-9, -3, 6, 11].entries()) tube(ctx, () => { ctx.beginPath(); ctx.moveTo(dx, -8); ctx.lineTo(dx + Math.sin(w + i * 2.2) * 3.5, 0); }, DARK, 3.4);
  oval(ctx, 0, -12, 14, 8, coat, { line: 1.4 });
  rrect(ctx, -9, -17, 11, 10, 3); ctx.fillStyle = CANDY.strawberry; ctx.fill(); outline(ctx, CANDY.strawberry, 1.1); // (sewing things)
  curve(ctx, CANDY.cream, 1.4, () => { ctx.moveTo(-6, -14); ctx.lineTo(-1, -10); ctx.moveTo(-1, -14); ctx.lineTo(-6, -10); });
  ctx.translate(14, -17);
  for (const ex of [-5, 4]) { ball(ctx, ex, -7, 3.4, coat, { glossy: false, line: 1 }); ball(ctx, ex, -7, 1.6, DARK, { glossy: false, line: 0 }); }
  ball(ctx, 0, 0, 8, coat, { line: 1.3 });
  oval(ctx, 5, 3, 5.5, 3.6, CANDY.cream, { glossy: false, line: 0.8 });
  oval(ctx, 2, -1.5, 7.2, 3.2, INK, { glossy: false, line: 0 }); // the mask
  for (const ex of [-0.5, 4.5]) { ball(ctx, ex, -1.6, 1.9, '#ffffff', { glossy: false, line: 0 }); ball(ctx, ex + 0.6, -1.4, 1, INK, { glossy: false, line: 0 }); }
  ball(ctx, 10, 2, 1.7, INK, { glossy: false, line: 0 });
  ctx.restore();
}
/** A round owl in a night watchman's cap, with big sleepy eyes and a little lamp. up: how far it's flapping. */
export function owl(ctx, t, up) {
  const flap = Math.sin(t * 9) * 0.55 * up, col = mix(EARTH.bark, CANDY.peanut, 0.3);
  for (const side of [-1, 1]) { ctx.save(); ctx.translate(side * 9, -3); ctx.rotate(side * (0.25 + flap)); oval(ctx, side * 7 * (0.4 + up * 0.6), 3, 6 + up * 6, 6.5, shade(col, 0.15), { line: 1.2 }); ctx.restore(); }
  oval(ctx, 0, 0, 11.5, 13, col, { line: 1.4 });
  oval(ctx, 0, 5, 7.5, 7, CANDY.peanut, { glossy: false, line: 0.6 });
  for (let i = 0; i < 5; i++) curve(ctx, rgba(EARTH.bark, 0.7), 1.1, () => { const x = -4 + (i % 3) * 4 + (i > 2 ? 2 : 0), y = 3 + (i > 2 ? 4 : 0); ctx.arc(x, y, 1.7, 0.2, Math.PI - 0.2); });
  for (const side of [-1, 1]) { poly(ctx, [[side * 4, -11], [side * 10, -17], [side * 10, -8]], col, 1); ball(ctx, side * 4.6, -5, 5, CANDY.vanilla, { glossy: false, line: 0.9 }); ball(ctx, side * 4.6, -4.6, 2.5, INK, { glossy: false, line: 0 }); ball(ctx, side * 4.6 - 0.9, -5.6, 0.9, '#ffffff', { glossy: false, line: 0 }); }
  poly(ctx, [[-2, -2.5], [2, -2.5], [0, 1.6]], CANDY.tangerine, 0.8);
  rrect(ctx, -7, -17, 14, 5, 2.5); ctx.fillStyle = CANDY.blueberry; ctx.fill(); outline(ctx, CANDY.blueberry, 1);
  ball(ctx, 0, 14, 3, CANDY.lemon, { line: 0.8 }); // its lamp
}
export function crow(ctx, t, up) {
  const flap = Math.sin(t * 12) * 0.7 * up;
  poly(ctx, [[-9, 3], [-19, 0], [-19, 8]], DARK, 1.1);
  oval(ctx, 0, 1, 11, 8, DARK, { line: 1.3 });
  ctx.save(); ctx.translate(-2, -2); ctx.rotate(flap); oval(ctx, -3, -3 * up, 9, 5 + up * 2, mix(DARK, CANDY.blueberry, 0.3), { line: 1.1 }); ctx.restore();
  ball(ctx, 9, -6, 7, DARK, { line: 1.2 });
  poly(ctx, [[14, -8], [23, -5], [14, -2]], CANDY.lemon, 1);
  ball(ctx, 10.5, -7.5, 2.6, '#ffffff', { glossy: false, line: 0.6 }); ball(ctx, 11.4, -7.3, 1.3, INK, { glossy: false, line: 0 });
  curve(ctx, DARK, 1.6, () => { ctx.moveTo(6, -12); ctx.lineTo(4, -17); ctx.moveTo(9, -13); ctx.lineTo(9, -18); });
  ball(ctx, 0, 6, 2.4, CANDY.gold, { line: 0.7 }); // a tattle-tale whistle
}
function bat(ctx, t, up) {
  const flap = Math.sin(t * 16) * 5 * (0.3 + up), col = mix(CANDY.grape, CANDY.sky, 0.35);
  for (const side of [-1, 1]) poly(ctx, [[side * 4, -4], [side * 13, -9 - flap], [side * 19, -1 - flap * 0.6], [side * 13, 1], [side * 9, 5], [side * 5, 4]], shade(col, 0.18), 1.1);
  for (const side of [-1, 1]) poly(ctx, [[side * 2, -7], [side * 6, -14], [side * 7, -5]], col, 0.9);
  ball(ctx, 0, 0, 8, col, { line: 1.2 });
  for (const ex of [-3, 3]) { ball(ctx, ex, -1.5, 2.6, '#ffffff', { glossy: false, line: 0.5 }); ball(ctx, ex + 0.4, -1.2, 1.3, INK, { glossy: false, line: 0 }); }
  curve(ctx, INK, 1, () => ctx.arc(0, 2.6, 2.6, 0.2, Math.PI - 0.2));
}
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
/** Little stars going round a head. */
function stars(ctx, x, y, t) { for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3; sparkle(ctx, x + Math.cos(a) * 13, y + Math.sin(a) * 4, 4, t * 2, CANDY.lemon); } }

/** One of them, at (x, y), going angle a. Returns where to put what it's carrying: { x, y }. */
export function drawCritter(ctx, x, y, a, r, kind, t, o = {}) {
  const k = r / 14, dir = Math.cos(a) < -0.15 ? -1 : 1, still = o.busy > 0;
  if (still) x += Math.sin(t * 30) * 0.8;
  if (o.hit) y -= 2 * k;
  if (kind === 'owl' || kind === 'crow' || kind === 'bat') {
    const up = o.lift ?? 1, h = (6 + up * 18 + Math.sin(t * 5) * 2 * up) * k;
    shadow(ctx, x, y + 8 * k, 11 * k, 4 * k, 0.2);
    ctx.save(); ctx.translate(x, y - h); ctx.scale(k * 1.05 * (kind === 'owl' ? 1 : dir), k * 1.05);
    (kind === 'owl' ? owl : kind === 'crow' ? crow : bat)(ctx, still ? 0 : t, up);
    ctx.restore();
    if (o.clapping) label(ctx, 'clap clap', x, y - h - 22 * k, 11, CANDY.cream);
    return { x, y: y - h + 14 * k };
  }
  const s = k * 1.05, walk = still ? 0 : t, opts = { dir, walk };
  y += 8 * k;
  if (o.dash) for (let i = 1; i < 4; i++) { ctx.save(); ctx.globalAlpha *= 0.35 - i * 0.08; oval(ctx, x - dir * i * 9, y - 12 * k, 12 * k, 6 * k, CHARACTER.fox, { glossy: false, line: 0 }); ctx.restore(); }
  if (kind === 'fox') drawFox(ctx, x, y, s, t, opts);
  else if (kind === 'raccoon') drawRaccoon(ctx, x, y, s, t, opts);
  else if (kind === 'skunk') drawSkunk(ctx, x, y, s, t, { ...opts, spray: o.spray });
  else drawPossum(ctx, x, y, s, t, { ...opts, flop: o.faint > 0 ? Math.min(1, (FAINT_SECS - o.faint) * 5, o.faint * 5) : 0 });
  if (o.faint > 0) stars(ctx, x + dir * 12 * k, y - 26 * k, t);
  if (o.clapping) label(ctx, 'clap clap', x, y - 34 * k, 11, CANDY.cream);
  return { x: x - dir * 4 * k, y: y - 22 * k };
}

/** A parcel done up with thread. real: with a golden glow. */
export function drawParcel(ctx, x, y, k = 1, glow = 0) {
  if (glow) { ctx.fillStyle = rgba(CANDY.gold, 0.3); ctx.beginPath(); ctx.arc(x, y, 12 * k + glow * 2, 0, TAU); ctx.fill(); }
  rrect(ctx, x - 7 * k, y - 6 * k, 14 * k, 11 * k, 3 * k); ctx.fillStyle = CANDY.peanut; ctx.fill(); outline(ctx, CANDY.peanut, 1.1 * k);
  curve(ctx, CANDY.strawberry, 1.7 * k, () => { ctx.moveTo(x, y - 6 * k); ctx.lineTo(x, y + 5 * k); ctx.moveTo(x - 7 * k, y); ctx.lineTo(x + 7 * k, y); });
  ball(ctx, x, y - 6 * k, 2 * k, CANDY.strawberry, { glossy: false, line: 0.6 * k });
}
function drawLetter(ctx, x, y, k = 1) {
  rrect(ctx, x - 8 * k, y - 6 * k, 16 * k, 11 * k, 2 * k); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, 1.1 * k);
  curve(ctx, shade(CANDY.cream, 0.4), 1.2 * k, () => { ctx.moveTo(x - 7 * k, y - 5 * k); ctx.lineTo(x, y + k); ctx.lineTo(x + 7 * k, y - 5 * k); });
  ball(ctx, x, y + k, 2.2 * k, CANDY.cherry, { glossy: false, line: 0.6 * k });
}
export const drawGoods = (ctx, x, y, k, o = {}) => (o.letters ? drawLetter(ctx, x, y, k) : drawParcel(ctx, x, y, k));

/** A friend on the way to the barn (floating down on a parachute, on some levels). */
export function drawRunner(ctx, s, c, t) {
  const p = runnerAt(s, c), ang = Math.atan2(p.dy, p.dx);
  let { x, y } = p;
  if (c.hop) y -= Math.sin(Math.min(1, c.hop.t / c.hop.secs) * Math.PI) * 14;
  if (s.level.lift) {
    x += Math.sin(t * 1.7 + c.id) * 4;
    const top = y - 58, sway = Math.sin(t * 1.7 + c.id) * 0.1;
    shadow(ctx, p.x, p.y + 12, 15, 5, 0.2);
    ctx.save(); ctx.translate(x, top); ctx.rotate(sway);
    for (const dx of [-22, -8, 8, 22]) curve(ctx, CANDY.cream, 1.2, () => { ctx.moveTo(dx, 2); ctx.lineTo(0, 36); });
    for (let i = 0; i < 5; i++) { // a patchwork canopy
      const a0 = Math.PI + i * Math.PI / 5, a1 = a0 + Math.PI / 5, col = [CANDY.strawberry, CANDY.lemon, CANDY.sky, CANDY.mint, CANDY.grape][(i + c.id) % 5];
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.arc(0, 3, 25, a0, a1); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1);
    }
    gloss(ctx, -9, -13, 8, 0.5);
    if (c.holes) { ball(ctx, 7, -10, 5, mix(EARTH.grass, CANDY.blackberry, 0.4), { glossy: false, line: 1.2 }); curve(ctx, CANDY.cream, 1.2, () => { ctx.moveTo(2, -16); ctx.lineTo(5, -13); ctx.moveTo(12, -15); ctx.lineTo(10, -12); }); }
    ctx.restore();
    y -= 14;
  }
  const at = drawCritter(ctx, x, y, ang, 13, c.kind, t + c.id, {});
  if (c.parcel) drawParcel(ctx, at.x, at.y, 0.95, 1 + Math.sin(t * 4));
  else if (s.level.sacks && !c.found && c.d > 0) drawParcel(ctx, at.x, at.y, 0.95); // (you'd never know it's empty)
  else label(ctx, 'Oh no!', x, y - 34, 12, CANDY.cream);
}

// ---- Places ------------------------------------------------------------------------------------------------
/** Where they come from: a burrow under a hedge. */
export function drawBurrow(ctx, x, y, t) {
  shadow(ctx, x + 4, y + 18, 34, 11, 0.3);
  for (const [dx, dy, r] of [[-20, 4, 15], [20, 4, 15], [-9, -12, 16], [11, -11, 15], [0, 2, 18]]) ball(ctx, x + dx, y + dy, r, dx % 2 ? EARTH.leafDark : EARTH.leaf, { glossy: false, line: 1.3 });
  ctx.beginPath(); ctx.ellipse(x, y + 10, 16, 12, 0, 0, TAU); ctx.fillStyle = CANDY.licorice; ctx.fill(); outline(ctx, EARTH.soil, 2);
  if (Math.sin(t * 0.9 + x) > -0.6) for (const dx of [-5, 5]) ball(ctx, x + dx, y + 8, 2.4, CANDY.lemon, { glossy: false, line: 0 });
}
/** The barn: red boards, a hay door and warm windows. dark: somebody pulled the plug. */
export function drawBarn(ctx, x, y, t, { dark = false, n = 0, of = 0, letters = false } = {}) {
  const red = CANDY.berryRed, lit = dark ? DARK : CANDY.lemon;
  shadow(ctx, x + 5, y + 22, 40, 11, 0.3);
  if (!dark) { ctx.fillStyle = rgba(CANDY.lemon, 0.16 + Math.sin(t * 2) * 0.02); ctx.beginPath(); ctx.arc(x, y, 58, 0, TAU); ctx.fill(); }
  poly(ctx, [[x - 30, y + 22], [x - 30, y - 8], [x, y - 30], [x + 30, y - 8], [x + 30, y + 22]], red, 1.8);
  for (let i = -3; i <= 3; i++) curve(ctx, rgba(CANDY.licorice, 0.18), 1.2, () => { ctx.moveTo(x + i * 8, y - 18 + Math.abs(i) * 5); ctx.lineTo(x + i * 8, y + 21); });
  curve(ctx, CANDY.cream, 5, () => { ctx.moveTo(x - 34, y - 5); ctx.lineTo(x, y - 31); ctx.lineTo(x + 34, y - 5); });
  ball(ctx, x, y - 13, 6, lit, { glossy: !dark, line: 1.6 });
  rrect(ctx, x - 12, y + 1, 24, 21, 2); ctx.fillStyle = mix(lit, CANDY.tangerine, dark ? 0 : 0.25); ctx.fill(); outline(ctx, CANDY.cream, 2);
  curve(ctx, CANDY.cream, 2, () => { ctx.moveTo(x - 11, y + 2); ctx.lineTo(x + 11, y + 21); ctx.moveTo(x + 11, y + 2); ctx.lineTo(x - 11, y + 21); });
  if (letters) { rrect(ctx, x - 15, y + 20, 30, 6, 2); ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, 1); for (let i = 0; i < n; i++) drawLetter(ctx, x - 9 + (i % 4) * 6, y + 18 - Math.floor(i / 4) * 5, 0.5); }
  if (of) { // the panels, buttoned to the roof one by one
    for (let i = 0; i < of; i++) { const side = i < of / 2 ? -1 : 1, q = (i % (of / 2)) / (of / 2), px = x + side * (3 + q * 28), py = y - 34 + q * 24; ctx.save(); ctx.translate(px, py); ctx.rotate(side * 0.7); rrect(ctx, -3, -4, 6, 8, 1); ctx.fillStyle = i < n ? SPRINKLES[i % 5] : rgba(CANDY.cream, 0.25); ctx.fill(); if (i < n) outline(ctx, SPRINKLES[i % 5], 0.8); ctx.restore(); }
    label(ctx, `${n} of ${of}`, x, y - 44, 15, CANDY.lemon);
  }
}
/** The power cord, from the barn to a pole at the edge. */
export function drawCord(ctx, s, t) {
  const b = s.basket, y = b.y + 22, dark = s.dark > 0;
  curve(ctx, CANDY.licorice, 3.5, () => { ctx.moveTo(b.x + 26, y); ctx.bezierCurveTo(b.x + 44, y + 18, b.x + 50, y - 4, b.x + 62, y + 8); });
  rrect(ctx, b.x + 58, y + 2, 13, 11, 3); ctx.fillStyle = dark ? CANDY.cherry : CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 1.2);
  if (dark) sparkle(ctx, b.x + 66, y - 2, 5, t * 5, CANDY.lemon);
}
/** A tile of deep, squelchy mud. */
export function drawMud(ctx, c, r, t) {
  const x = (c + 0.5) * TILE, y = (r + 0.5) * TILE;
  oval(ctx, x, y, TILE * 0.49, TILE * 0.45, EARTH.soil, { glossy: false, line: 1.4 });
  oval(ctx, x - 5, y - 4, TILE * 0.3, TILE * 0.2, EARTH.soilLight, { glossy: false, line: 0 });
  for (let i = 0; i < 3; i++) { const q = (t * 0.35 + hash(c, r, i)) % 1; ctx.globalAlpha = 1 - q; ball(ctx, x + (hash(c, i, r) - 0.5) * 34, y + (hash(r, i, c) - 0.5) * 26, 2 + q * 4, EARTH.soilLight, { line: 0.8 }); }
  ctx.globalAlpha = 1;
}
/** Thread across a gap: glowing, with a button at each end. */
export function drawStitches(ctx, s, t) {
  for (const q of stitches(s)) {
    const { from: a, to: b } = q;
    curve(ctx, rgba(CANDY.lemon, 0.3), 16, () => { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); });
    curve(ctx, CANDY.cream, 7, () => { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); });
    ctx.setLineDash([9, 7]); ctx.lineDashOffset = -t * 20; curve(ctx, CANDY.strawberry, 3.5, () => { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }); ctx.setLineDash([]);
    for (const p of [a, b]) button(ctx, p.x, p.y, 9, CANDY.sky);
  }
}
function button(ctx, x, y, r, col) {
  ball(ctx, x, y, r, col, { line: 1.3 }); ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, TAU); ctx.strokeStyle = shade(col, 0.25); ctx.lineWidth = 1; ctx.stroke();
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ball(ctx, x + dx * r * 0.25, y + dy * r * 0.25, r * 0.13, CANDY.licorice, { glossy: false, line: 0 });
}
/** A cloud of stink, thinning out at the end. */
export function drawStink(ctx, d, t) {
  const r = STINK_WIDE * 0.9;
  ctx.save(); ctx.globalAlpha *= Math.min(1, d.t / 2) * 0.45;
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + d.seed + t * 0.3, q = i ? r * 0.52 : 0; ctx.beginPath(); ctx.arc(d.x + Math.cos(a) * q, d.y + Math.sin(a) * q * 0.8, r * 0.46, 0, TAU); ctx.fillStyle = i % 2 ? CANDY.pistachio : CANDY.lime; ctx.fill(); }
  ctx.globalAlpha = Math.min(1, d.t / 2) * 0.8;
  for (let i = 0; i < 3; i++) curve(ctx, EARTH.leafDark, 2, () => { const x = d.x + (i - 1) * 20, y = d.y + 14 - ((t * 14 + i * 9) % 26); for (let j = 0; j <= 8; j++) ctx.lineTo(x + Math.sin(j * 1.1 + t * 3) * 4, y - j * 3); });
  ctx.restore();
}
export function drawFog(ctx, f, t) {
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + t * 0.08, q = i ? f.r * 0.6 : 0, x = f.x + Math.cos(a) * q, y = f.y + Math.sin(a) * q * 0.7, r = f.r * 0.55;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(CANDY.cream, 0.34)); g.addColorStop(1, rgba(CANDY.cream, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
/** A Barn Spotlight's beam, as it sweeps. */
export function drawSpotBeam(ctx, tw) {
  const { range } = towerStats('spot', tw.level), g = ctx.createRadialGradient(tw.x, tw.y - 10, 0, tw.x, tw.y - 10, range);
  g.addColorStop(0, rgba(CANDY.lemon, 0.5)); g.addColorStop(1, rgba(CANDY.lemon, 0.14));
  ctx.beginPath(); ctx.moveTo(tw.x, tw.y - 10); ctx.arc(tw.x, tw.y, range, tw.aim - BEAM, tw.aim + BEAM); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
}
const wool = (ctx, x, y, r, color, turn) => {
  ball(ctx, x, y, r, color, { line: 1.4 });
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  for (const k of [-0.5, 0, 0.5]) curve(ctx, shade(color, 0.25), 1.2, () => { ctx.moveTo(-r * 0.8, k * r); ctx.quadraticCurveTo(0, k * r - r * 0.5, r * 0.8, k * r); });
  ctx.restore();
};
const fluff = (ctx, x, y, r) => { for (const [dx, dy] of [[-0.5, 0.1], [0.5, 0.1], [0, -0.5]]) ball(ctx, x + dx * r, y + dy * r, r * 0.65, CANDY.vanilla, { glossy: false, line: 0.8 }); };
const glowBug = (ctx, x, y, t) => {
  ctx.fillStyle = rgba(CANDY.lemon, 0.3 + Math.sin(t * 7) * 0.12); ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill();
  for (const d of [-1, 1]) oval(ctx, x + d * 3, y - 3 - Math.abs(Math.sin(t * 25)) * 1.5, 3.4, 2, '#ffffff', { line: 0.5 });
  oval(ctx, x, y, 3.2, 4.2, CANDY.lemon, { line: 0.9 }); ball(ctx, x, y - 4, 2.2, CANDY.licorice, { glossy: false, line: 0 });
};
const YARNS = [CANDY.strawberry, CANDY.sky, CANDY.grape];
/** What the Night Shift's towers have sent out: wool, popcorn, fireflies and thread. */
export function drawTricks(ctx, s, t) {
  const tied = new Map();
  for (const a of s.ants) if (a.knot > 0) { const p = antAt(s, a); if (!tied.has(a.knotted)) tied.set(a.knotted, []); tied.get(a.knotted).push(p); }
  for (const ps of tied.values()) for (let i = 1; i < ps.length; i++) { const p = ps[i - 1], q = ps[i]; for (const [c, w] of [[CANDY.berryRed, 3.4], [CANDY.bubblegum, 1.6]]) curve(ctx, c, w, () => { ctx.moveTo(p.x, p.y - 12); ctx.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 + 4 + Math.sin(t * 8) * 3, q.x, q.y - 12); }); }
  for (const b of s.yarn ?? []) {
    const p = pointAt(s, Math.max(0, b.d), b.route), end = pointAt(s, Math.min(b.d + 60, s.path.routes[b.route].length), b.route);
    curve(ctx, YARNS[b.level - 1], 2, () => { ctx.moveTo(end.x, end.y); ctx.quadraticCurveTo((p.x + end.x) / 2 + 5, (p.y + end.y) / 2 + 5, p.x, p.y); });
    shadow(ctx, p.x, p.y + 9, 13, 4); wool(ctx, p.x, p.y - 4, 13, YARNS[b.level - 1], b.d / 13);
  }
  for (const q of s.pops ?? []) if (q.t > 0) { const k = q.t / 0.35; fluff(ctx, q.x0 + (q.x - q.x0) * k, q.y0 + (q.y - 12 - q.y0) * k - Math.sin(k * Math.PI) * 34, 6); }
  if (s.phase === 'wave') for (const tw of s.towers) for (const [i, f] of (tw.flies ?? []).entries()) glowBug(ctx, f.x + Math.sin(t * 5 + i * 2) * 7, f.y - 14 + Math.cos(t * 6 + i * 2) * 5, t + i);
}
/** Moonlight over everything: blue, with a moon and stars. */
export function drawMoonlight(ctx, s, t) {
  ctx.fillStyle = rgba(mix(CANDY.blackberry, CANDY.blueberry, 0.35), 0.42); ctx.fillRect(-s.W * 2, -s.H * 2, s.W * 5, s.H * 5); // (all the way out to the edges of the screen)
  ball(ctx, s.W - 36, 32, 14, CANDY.vanilla, { line: 1 });
  for (let i = 0; i < 9; i++) sparkle(ctx, hash(i, 1, 5) * s.W, hash(i, 2, 5) * s.H * 0.4, 2.6, t * 2 + i, '#ffffff');
}
/** Burglar's Confession: a Barn Owl nodding off on top of a tower. */
export function drawPerch(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y - 40 + Math.sin(t * 1.6 + x) * 1.2); ctx.scale(0.72, 0.72); owl(ctx, 0, 0); ctx.restore();
}
/** Pinching its nose. */
export const drawPeeyew = (ctx, tw, t) => label(ctx, 'Pee-yew!', tw.x, tw.y - 38 - Math.abs(Math.sin(t * 3 + tw.id)) * 4, 13, CANDY.lime);

// ---- Towers (drawn at the middle of the tile, like the others in scene.js) ---------------------------------
export function nightTower(ctx, kind, t, { level = 1, aim = 0, recoil = 0, playing = false } = {}) {
  const pick = (...c) => c[level - 1];
  if (kind === 'spot') { // a barn lamp on a post, turning
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(0, -10); }, EARTH.bark, 5);
    ctx.save(); ctx.translate(0, -17); ctx.rotate(aim);
    poly(ctx, [[-9, -6], [8, -11], [8, 11], [-9, 6]], pick(CANDY.berryRed, CANDY.blueberry, CANDY.grape), 1.5);
    oval(ctx, 9, 0, 4.5, 11, CANDY.lemon, { line: 1.3 });
    ctx.restore();
    return true;
  }
  if (kind === 'vent') { // a big fan with a skunk's stripe
    rrect(ctx, -17, -30, 34, 38, 9); const col = pick(CANDY.mint, CANDY.sky, CANDY.lime); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.6);
    ball(ctx, 0, -12, 14, CANDY.licorice, { glossy: false, line: 1.3 });
    ctx.save(); ctx.translate(0, -12); ctx.rotate(t * (playing ? 12 : 2));
    for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); oval(ctx, 6.5, 0, 6, 3.4, CANDY.cream, { line: 0.8 }); }
    ctx.restore();
    ball(ctx, 0, -12, 3, CANDY.gold, { line: 0.8 });
    gloss(ctx, -9, -25, 7, 0.5);
    return true;
  }
  if (kind === 'curtain') { // a little stage
    const col = pick(CANDY.berryRed, CANDY.grape, CANDY.blueberry), open = 7 + (recoil > 0 ? 5 : 0) + Math.sin(t * 2);
    rrect(ctx, -21, 3, 42, 8, 3); ctx.fillStyle = EARTH.bark; ctx.fill(); outline(ctx, EARTH.bark, 1.4);
    rrect(ctx, -18, -27, 36, 31, 3); ctx.fillStyle = CANDY.vanilla; ctx.fill(); outline(ctx, CANDY.vanilla, 1.2);
    sparkle(ctx, 0, -10, 6, t * 2, CANDY.gold);
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 19, -28); ctx.lineTo(side * 2, -28); ctx.quadraticCurveTo(side * open, -12, side * (open + 3), 4); ctx.lineTo(side * 19, 4); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.4);
      curve(ctx, shade(col, 0.25), 1.3, () => { ctx.moveTo(side * 14, -26); ctx.lineTo(side * 15, 3); });
    }
    for (let i = 0; i < 5; i++) ball(ctx, -16 + i * 8, -27, 5, col, { line: 1.1 });
    return true;
  }
  if (kind === 'decoybox') { // a glowing basket of nothing much
    ctx.fillStyle = rgba(CANDY.gold, 0.25 + Math.sin(t * 3) * 0.07); ctx.beginPath(); ctx.arc(0, -6, 24, 0, TAU); ctx.fill();
    for (const [i, dx] of [-8, 0, 8].entries()) ball(ctx, dx, -8 - (i % 2) * 4, 6, [CANDY.cherry, CANDY.lime, CANDY.sky][i], { line: 1 });
    poly(ctx, [[-17, -5], [17, -5], [13, 11], [-13, 11]], pick(CANDY.caramel, CANDY.gold, CANDY.bubblegum), 1.5);
    curve(ctx, CANDY.toffee, 3, () => ctx.arc(0, -6, 14, Math.PI * 1.08, Math.PI * 1.92));
    ctx.fillStyle = CANDY.licorice; ctx.font = '800 12px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', 0, 8);
    return true;
  }
  if (kind === 'button') { // a slingshot on a cotton reel, with a button ready to go
    const col = pick(CANDY.strawberry, CANDY.mint, CANDY.grape);
    oval(ctx, 0, 9, 14, 5, EARTH.bark, { line: 1.3 });
    rrect(ctx, -10, -8, 20, 17, 3); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.4);
    for (const y of [-4, 0, 4]) curve(ctx, shade(col, 0.2), 1.1, () => { ctx.moveTo(-9, y); ctx.lineTo(9, y + 2); });
    oval(ctx, 0, -9, 14, 5, EARTH.bark, { line: 1.3 });
    for (const side of [-1, 1]) tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(side * 10, -14, side * 11, -27); }, CANDY.caramel, 3.4);
    curve(ctx, CANDY.cream, 1.8, () => { ctx.moveTo(-11, -26); ctx.lineTo(0, -21 + Math.sin(t * 2)); ctx.lineTo(11, -26); });
    button(ctx, 0, -21 + Math.sin(t * 2), 6.5, CANDY.sky);
    return true;
  }
  if (kind === 'yarn') { // a basket of wool, with one ready to roll
    const col = pick(...YARNS);
    wool(ctx, -7, -10, 9, CANDY.mint, 1); wool(ctx, 8, -9, 8, CANDY.lemon, 2);
    poly(ctx, [[-18, -6], [18, -6], [13, 11], [-13, 11]], EARTH.bark, 1.5);
    for (const y of [-1, 5]) curve(ctx, shade(EARTH.bark, 0.25), 1.4, () => { ctx.moveTo(-15, y); ctx.lineTo(15, y); });
    if (!(recoil > 0)) wool(ctx, 0, -18 + Math.sin(t * 2), 11, col, t * 0.6);
    for (const d of [-1, 1]) { tube(ctx, () => { ctx.beginPath(); ctx.moveTo(d * 6, -4); ctx.lineTo(d * 17, -31); }, CANDY.cream, 2.2); ball(ctx, d * 17, -31, 3, CANDY.cherry, { line: 0.8 }); }
    return true;
  }
  if (kind === 'popcorn') { // a stripy kettle, rattling
    const col = pick(CANDY.cherry, CANDY.blueberry, CANDY.grape), hop = playing ? Math.sin(t * 30) * 0.8 : 0;
    for (const [i, dx] of [-10, -3, 4, 11].entries()) fluff(ctx, dx, -19 - (i % 2) * 5 + hop, 6);
    poly(ctx, [[-17, -17], [17, -17], [12, 11], [-12, 11]], CANDY.cream, 0);
    for (const k of [-0.75, -0.05, 0.6]) poly(ctx, [[k * 17, -17], [k * 17 + 7, -17], [k * 12 + 5, 11], [k * 12, 11]], col, 0);
    ctx.beginPath(); ctx.moveTo(-17, -17); ctx.lineTo(17, -17); ctx.lineTo(12, 11); ctx.lineTo(-12, 11); ctx.closePath(); outline(ctx, col, 1.6);
    if (recoil > 0) sparkle(ctx, 0, -32, 9, 0.5, CANDY.lemon);
    return true;
  }
  if (kind === 'scarecrow') { // straw arms, a patchwork coat and a big hat
    const col = pick(CANDY.tangerine, CANDY.mint, CANDY.grape), up = recoil > 0 ? -9 : Math.sin(t * 2) * 1.5;
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -10); }, EARTH.bark, 4);
    for (const d of [-1, 1]) { tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(d * 21, -11 + up); }, col, 6); for (const k of [-3, 0, 3]) curve(ctx, CANDY.gold, 1.6, () => { ctx.moveTo(d * 22, -11 + up); ctx.lineTo(d * 27, -11 + up + k); }); }
    poly(ctx, [[-8, -14], [8, -14], [11, 6], [-11, 6]], col, 1.4);
    rrect(ctx, -7, -6, 7, 7, 1.5); ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, CANDY.sky, 0.9);
    ball(ctx, 0, -21, 9, CANDY.peanut, { line: 1.3 });
    for (const d of [-1, 1]) ball(ctx, d * 3.3, -22, 1.6, CANDY.licorice, { glossy: false, line: 0 });
    curve(ctx, CANDY.berryRed, 1.4, () => ctx.arc(0, -20, 4, 0.3, Math.PI - 0.3));
    oval(ctx, 0, -28, 14, 3.6, CANDY.gold, { line: 1.2 }); poly(ctx, [[-7, -29], [7, -29], [2, -41], [-4, -39]], CANDY.gold, 1.2);
    return true;
  }
  if (kind === 'firefly') { // a jam jar, glowing
    const col = pick(CANDY.lemon, CANDY.lime, CANDY.tangerine);
    ctx.fillStyle = rgba(col, 0.28 + Math.sin(t * 2.5) * 0.08); ctx.beginPath(); ctx.arc(0, -9, 27, 0, TAU); ctx.fill();
    rrect(ctx, -14, -25, 28, 36, 8); ctx.fillStyle = rgba(CANDY.sky, 0.45); ctx.fill(); outline(ctx, CANDY.sky, 1.6);
    if (!playing) for (let i = 0; i < 3; i++) glowBug(ctx, Math.sin(t * 1.4 + i * 2) * 6, -7 + Math.cos(t * 1.7 + i * 2.4) * 9, t + i);
    rrect(ctx, -12, -31, 24, 7, 2.5); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.3); gloss(ctx, -7, -17, 6, 0.6);
    return true;
  }
  if (kind === 'thread') { // a cotton reel with a needle through it
    const col = pick(CANDY.bubblegum, CANDY.lime, CANDY.sky);
    oval(ctx, 0, 8, 17, 6, EARTH.bark, { line: 1.3 });
    rrect(ctx, -13, -20, 26, 28, 4); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.5);
    for (let y = -16; y < 7; y += 4) curve(ctx, shade(col, 0.22), 1.2, () => { ctx.moveTo(-12, y); ctx.lineTo(12, y + 2); });
    oval(ctx, 0, -21, 17, 6, EARTH.bark, { line: 1.3 });
    ctx.save(); ctx.translate(4, -22); ctx.rotate(0.45 + (recoil > 0 ? 0.6 : Math.sin(t * 2) * 0.06)); poly(ctx, [[-1.6, 8], [1.6, 8], [2.4, -18], [0, -23], [-2.4, -18]], EARTH.stone, 1); ball(ctx, 0, -17, 1.4, CANDY.licorice, { glossy: false, line: 0 }); ctx.restore();
    return true;
  }
  return false;
}
/** Paw prints along the path, for the Night Shift levels. */
export function drawPaws(ctx, s) {
  ctx.fillStyle = rgba(CANDY.chocolate, 0.28);
  s.path.routes.forEach((rt, i) => { for (let d = 50; d < rt.length - 50; d += 46) { const p = pointAt(s, d, i), side = Math.round(d / 46) % 2 ? 9 : -9, x = p.x - p.dy * side, y = p.y + p.dx * side; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, TAU); ctx.fill(); for (const q of [-0.7, 0, 0.7]) { const a = Math.atan2(p.dy, p.dx) + q; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5, 1.5, 0, TAU); ctx.fill(); } } });
}
