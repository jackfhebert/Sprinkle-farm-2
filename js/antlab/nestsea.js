// Drawing for the Saltwater Postal Service's adventure levels (seamaps.js):
// the wreck, the whale, the pearl room, the pirates' surprise and the
// whirlpool. T units to a tile, like nestnight.js.
import * as N from './nest.js';
import * as W from './nestwet.js';
import * as Y from './nesttoy.js';
import * as Z from './nestfizz.js';
import * as I from './nestpaper.js';
import * as U from './nestdream.js';
import * as O from './nestcloud.js';
import * as M from './nestsong.js';
import { swimmerBody } from './tideart.js';
import { CANDY, CHARACTER, EARTH, SPRINKLES } from '../art/palette.js';
import { SEA } from '../art/sea.js';
import { ball, gloss, hash, litFill, mix, outline, oval, poly, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';
import { drawFarmer } from '../art/characters.js';

const TAU = Math.PI * 2, T = 48, WHITE = '#ffffff', HEADS = [CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.bubblegum, CANDY.lemon, CANDY.lime];
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const box = (ctx, x, y, w, h, r, c, edge = 1.5) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const arc = (ctx, x, y, r, a, b, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r, a, b); ctx.stroke(); };
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const words = (ctx, text, x, y, n, c, edge) => { ctx.font = `800 ${n}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = n * 0.2; ctx.strokeText(text, x, y); } ctx.fillStyle = c; ctx.fillText(text, x, y); };
const foam = (ctx, x, y, w, h, a) => { ctx.fillStyle = rgba(WHITE, a); ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, TAU); ctx.fill(); };
const DEEP = mix(SEA.deep, CANDY.blackberry, 0.45), PLANK = mix(EARTH.bark, CANDY.licorice, 0.2), PINK = mix(CANDY.strawberry, CANDY.berryRed, 0.45), KELP = mix(EARTH.leafDark, CANDY.mint, 0.35);

export const WALLS = { wreck: mix(EARTH.bark, DEEP, 0.3), whale: mix(PINK, CANDY.blackberry, 0.35), pearl: mix(SEA.mid, CANDY.blueberry, 0.35), brig: mix(EARTH.bark, CANDY.licorice, 0.38), whirl: mix(SEA.deep, CANDY.blueberry, 0.3) };
export const OUTSIDE = {
  wreck: [SEA.mid, DEEP, CANDY.sky], whale: [mix(SEA.mid, CANDY.blueberry, 0.4), DEEP, CANDY.sky], pearl: [mix(SEA.mid, SEA.shallow, 0.4), SEA.deep, WHITE],
  brig: [mix(EARTH.bark, CANDY.toffee, 0.15), mix(EARTH.bark, CANDY.licorice, 0.45), CANDY.caramel], whirl: [mix(CANDY.tangerine, SEA.mid, 0.55), DEEP, CANDY.sky],
};
/** What you hide in, in each place. */
export const HIDE = { wreck: 'an old sea chest', whale: 'a big clam', pearl: 'a mailbag', brig: 'a pile of presents', whirl: 'some seaweed' };

// ---- Whoever's about ---------------------------------------------------------------------------------
/** A candy pirate (he runs the post, really). In the brig they've got party hats on. */
export function pirate(ctx, t, { gait = 0, still = false, guard = false, party = false, dir = 1, id = 0, shush = false } = {}) {
  const shirt = [CANDY.cherry, CANDY.blueberry, CANDY.grape][id % 3], bob = still ? 0 : Math.abs(Math.sin(gait * 0.7)) * 3, step = still ? 0 : Math.sin(gait * 0.7) * 7, skin = CHARACTER.skin ?? CANDY.peanut;
  ctx.save(); ctx.scale(dir, 1);
  for (const d of [-1, 1]) { line(ctx, [[d * 7, -24], [d * 8 + d * step, -5]], CANDY.licorice, 9); oval(ctx, d * 8 + d * step + 3, -4, 9, 5, CANDY.darkChocolate, { line: 1.3 }); }
  ctx.translate(0, -bob);
  box(ctx, -16, -52, 32, 32, 11, WHITE, 1.8); ctx.save(); rrect(ctx, -16, -52, 32, 32, 11); ctx.clip(); ctx.fillStyle = shirt; for (const y of [-48, -38, -28]) ctx.fillRect(-18, y, 36, 5); ctx.restore(); outline(ctx, shirt, 1.4);
  box(ctx, -16, -28, 32, 6, 2, CANDY.darkChocolate, 1); box(ctx, -4, -29, 9, 8, 2, CANDY.gold, 1);
  line(ctx, [[-14, -46], [-22, -34 + Math.sin(t * 3 + id) * 2]], shirt, 8); ball(ctx, -23, -31 + Math.sin(t * 3 + id) * 2, 5, skin, { line: 1.1 });
  const hand = shush ? [14, -62] : [24, -40]; line(ctx, [[14, -46], [21, shush ? -52 : -43], hand], shirt, 8);
  ball(ctx, 1, -66, 17, skin, { line: 1.8 });
  // A toffee beard, a patch, and a big smile.
  for (let i = 0; i < 6; i++) ball(ctx, -12 + i * 5.2, -56 + Math.sin(i / 5 * Math.PI) * 6, 6, CANDY.toffee, { line: 1 });
  arc(ctx, 4, -62, 6, 0.2, Math.PI - 0.3, CANDY.berryRed, 2.6);
  line(ctx, [[-14, -76], [16, -66]], CANDY.licorice, 2); ball(ctx, 11, -69, 5, CANDY.licorice, { glossy: false, line: 0.6 });
  if (still && !shush) arc(ctx, -1, -70, 3.4, 0.2, Math.PI - 0.2, CANDY.licorice, 2.2); else { ball(ctx, -1, -69, 4.6, WHITE, { glossy: false, line: 0.9 }); ball(ctx, 0.5, -69, 2.1, CANDY.licorice, { glossy: false, line: 0.1 }); }
  if (guard) { poly(ctx, [[-25, -76], [-12, -98], [2, -90], [16, -98], [27, -76], [1, -82]], CANDY.licorice, 2); ball(ctx, 1, -86, 5, CANDY.gold, { line: 1 }); } else if (party) { const c = SPRINKLES[id % SPRINKLES.length]; poly(ctx, [[-12, -79], [14, -79], [3, -108]], c, 1.8); line(ctx, [[-7, -88], [9, -84]], CANDY.lemon, 3.5); ball(ctx, 3, -109, 5, WHITE, { line: 1 }); } else { ctx.beginPath(); ctx.arc(1, -71, 17.5, Math.PI, 0); ctx.closePath(); ctx.fillStyle = shirt; ctx.fill(); outline(ctx, shirt, 1.6); for (const d of [-8, 2, 11]) ball(ctx, d, -79 + Math.abs(d - 1) * 0.35, 2, WHITE, { glossy: false, line: 0.3 }); }
  if (shush) ball(ctx, ...hand, 5, skin, { line: 1.1 });
  ctx.restore();
}
/** A gull in a postman's cap (he isn't one). */
function gull(ctx, a, t, still, guard) {
  ctx.scale(a.dir, 1); for (const d of [-1, 1]) line(ctx, [[d * 6 - 2, 14], [d * 7 - 2 + (still ? 0 : Math.sin(a.gait + d) * 5), 33]], CANDY.tangerine, 4);
  poly(ctx, [[-24, -4], [-48, -10], [-44, 4], [-22, 8]], EARTH.stone, 1.8); oval(ctx, -4, 2, 27, 18, WHITE, { line: 2 }); ball(ctx, 17, -20, 15, WHITE, { line: 2 }); ctx.fillStyle = WHITE; ctx.fillRect(4, -16, 14, 14);
  ctx.save(); ctx.translate(-8, 0); ctx.rotate(0.15 + (a.st === 'chase' ? Math.sin(t * 20) * 0.4 : 0)); oval(ctx, -4, 1, 21, 10, mix(EARTH.stone, WHITE, 0.45), { line: 1.8 }); ctx.restore();
  poly(ctx, [[29, -24], [48, -17], [29, -13]], CANDY.tangerine, 1.8); ball(ctx, 22, -24, 4.4, WHITE, { glossy: false, line: 1 }); ball(ctx, 23.5, -24, 2.2, CANDY.licorice, { glossy: false, line: 0.1 });
  if (guard) { poly(ctx, [[-3, -31], [37, -31], [32, -47], [17, -41], [2, -47]], CANDY.licorice, 1.8); ball(ctx, 17, -36, 4, CANDY.gold, { line: 0.8 }); } else { box(ctx, 4, -44, 26, 12, 4, CANDY.blueberry, 1.6); box(ctx, 14, -34, 24, 4, 2, CANDY.licorice, 0.8); }
}
/** Crabs in the wreck, barnacles in the whale, pirates, and gulls. Guards have hats on. */
export function watcher(ctx, a, t, look) {
  const asleep = a.st === 'sleep', still = asleep || ['dizzy', 'gummed'].includes(a.st) || a.kind === 'perch', dance = a.st === 'dance', guard = a.kind === 'guard';
  shadow(ctx, 0, -1, 26, 6, 0.3);
  ctx.save();
  if (dance) { ctx.translate(Math.sin(t * 7 + a.id) * 9, -Math.abs(Math.sin(t * 7 + a.id)) * 12); ctx.rotate(Math.sin(t * 7 + a.id) * 0.2); }
  if (look === 'pearl' || look === 'brig') { pirate(ctx, t, { gait: a.gait, still: still || dance, guard, party: look === 'brig', dir: a.dir, id: a.id, shush: a.st === 'chase' }); ctx.restore(); return; }
  if (a.kind === 'perch') box(ctx, -25, -12, 50, 12, 4, EARTH.bark, 1.6);
  const kind = look === 'wreck' ? 'crab' : look === 'whale' ? 'barnacle' : 'gull', bob = still ? 0 : Math.abs(Math.sin(a.gait * 0.7)) * 4;
  ctx.translate(0, (kind === 'gull' ? -34 : -30) - bob - (a.kind === 'perch' ? 8 : 0));
  if (kind === 'gull') { gull(ctx, a, t, still, guard); ctx.restore(); return; }
  ctx.scale(2.5 * a.dir, 2.5); swimmerBody(ctx, kind, still && !dance ? 0.4 : t, {});
  if (guard) { poly(ctx, [[-9, -15], [11, -15], [8, -22], [1, -20], [-6, -22]], CANDY.licorice, 0.9); ball(ctx, 1, -17, 1.8, CANDY.gold, { line: 0.4 }); }
  ctx.restore();
}

// ---- Things in the way, and things to hide in ------------------------------------------------------------
export function hideout(ctx, look, x, y, i, front) {
  if (!front) shadow(ctx, x, y - 1, 38, 7, 0.3);
  if (look === 'wreck') { box(ctx, x - 38, y - 38, 76, 38, 5, EARTH.bark, 2); ctx.beginPath(); ctx.moveTo(x - 40, y - 38); ctx.quadraticCurveTo(x, y - 78, x + 40, y - 38); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 10, y - 54, 44, mix(EARTH.bark, CANDY.toffee, 0.4)); ctx.fill(); outline(ctx, EARTH.bark, 2); for (const d of [-26, 0, 26]) line(ctx, [[x + d, y - 50 + Math.abs(d) * 0.35], [x + d, y - 2]], CANDY.gold, 4); box(ctx, x - 8, y - 42, 16, 14, 3, CANDY.gold, 1.2); } else if (look === 'whale') {
    const c = mix(CANDY.grape, CANDY.bubblegum, 0.5); for (const [dy, k] of [[-30, -1], [-22, 1]]) { ctx.beginPath(); ctx.moveTo(x - 40, y + dy); for (let j = 0; j <= 8; j++) ctx.lineTo(x - 40 + j * 10, y + dy + k * (j % 2 ? 6 : 0)); ctx.quadraticCurveTo(x + 36, y + (k < 0 ? -78 : 2), x, y + (k < 0 ? -76 : 0)); ctx.quadraticCurveTo(x - 36, y + (k < 0 ? -78 : 2), x - 40, y + dy); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 10, y - 50, 44, c); ctx.fill(); outline(ctx, c, 2); }
    for (const d of [-20, 0, 20]) line(ctx, [[x + d * 0.4, y - 70], [x + d, y - 38]], shade(c, 0.25), 2.4);
  } else if (look === 'pearl') { ctx.beginPath(); ctx.moveTo(x - 20, y - 62); ctx.bezierCurveTo(x - 50, y - 40, x - 46, y, x - 30, y); ctx.lineTo(x + 30, y); ctx.bezierCurveTo(x + 46, y, x + 50, y - 40, x + 20, y - 62); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 10, y - 40, 50, CANDY.caramel); ctx.fill(); outline(ctx, CANDY.caramel, 2); line(ctx, [[x - 20, y - 60], [x + 20, y - 60]], CANDY.cherry, 6); box(ctx, x - 17, y - 40, 34, 24, 3, CANDY.cream, 1.4); line(ctx, [[x - 15, y - 38], [x, y - 26], [x + 15, y - 38]], shade(CANDY.cream, 0.4), 2); for (const d of [-10, 5]) box(ctx, x + d - 6, y - 76 + Math.abs(d), 15, 14, 2, d < 0 ? CANDY.sky : CANDY.strawberry, 1.1); } else if (look === 'brig') { for (const [dx, dy, w, h, c, r] of [[-38, -34, 40, 34, CANDY.strawberry, CANDY.lemon], [0, -40, 40, 40, CANDY.sky, WHITE], [-20, -68, 38, 32, CANDY.lime, CANDY.cherry]]) { box(ctx, x + dx, y + dy, w, h, 4, c, 1.8); ctx.fillStyle = r; ctx.fillRect(x + dx + w / 2 - 4, y + dy, 8, h); ctx.fillRect(x + dx, y + dy + h / 2 - 4, w, 8); } for (const d of [-1, 1]) oval(ctx, x - 1 + d * 9, y - 74, 9, 6, CANDY.cherry, { line: 1.3 }); } else for (let j = 0; j < 9; j++) { const px = x - 34 + j * 8.5, h = 58 + hash(i, j) * 26; tube(ctx, () => { ctx.beginPath(); ctx.moveTo(px, y); ctx.quadraticCurveTo(px + (j % 2 ? 9 : -9), y - h * 0.5, px + Math.sin(j) * 7, y - h); }, j % 2 ? KELP : mix(KELP, CANDY.lime, 0.4), 9); }
}
/** Shelves to stand on: planks, ribs, or shells. */
export function shelf(ctx, look, x, y, w, i) {
  const px = x * T, py = y * T, wide = w * T;
  if (look === 'whale') { ctx.beginPath(); ctx.moveTo(px, py - 2); ctx.lineTo(px + wide, py - 2); ctx.quadraticCurveTo(px + wide + 5, py + 8, px + wide - 8, py + 14); ctx.quadraticCurveTo(px + wide / 2, py + 25, px + 8, py + 14); ctx.quadraticCurveTo(px - 5, py + 8, px, py - 2); ctx.closePath(); ctx.fillStyle = litFill(ctx, px + wide * 0.3, py, wide * 0.7, CANDY.cream); ctx.fill(); outline(ctx, CANDY.cream, 2); return; }
  if (look === 'pearl') { box(ctx, px + 1, py - 2, wide - 2, 14, 7, mix(CANDY.sky, WHITE, 0.5), 1.8); for (let j = 0; j < w; j++) ball(ctx, px + (j + 0.5) * T, py + 9, 6, WHITE, { line: 1 }); return; }
  const c = look === 'brig' ? mix(EARTH.bark, CANDY.toffee, 0.5) : look === 'whirl' ? mix(EARTH.bark, CANDY.peanut, 0.45) : mix(EARTH.bark, CANDY.peanut, 0.25);
  box(ctx, px + 1, py - 2, wide - 2, 15, 4, c, 1.8); for (let j = 1; j < w; j++) line(ctx, [[px + j * T, py], [px + j * T, py + 11]], shade(c, 0.3), 1.6);
  for (let j = 0; j < w; j++) ball(ctx, px + j * T + 10, py + 5, 1.8, shade(c, 0.4), { glossy: false, line: 0.2 });
  if (look !== 'brig') for (let j = 0; j < w; j += 2) if (hash(j, i, 4) > 0.45) line(ctx, [[px + j * T + 26, py + 12], [px + j * T + 23, py + 25], [px + j * T + 28, py + 34]], KELP, 4);
}
/** A ladder, dripping wet. */
export function ladder(ctx, x, top, bottom, t) {
  const c = mix(EARTH.bark, CANDY.caramel, 0.45), mx = (x + 0.5) * T;
  for (const d of [-15, 15]) line(ctx, [[mx + d, top * T - 16], [mx + d, bottom * T - 2]], shade(c, 0.35), 8); for (const d of [-15, 15]) line(ctx, [[mx + d, top * T - 16], [mx + d, bottom * T - 2]], c, 5);
  for (let y = top * T + 8; y < bottom * T; y += 21) line(ctx, [[mx - 14, y], [mx + 14, y + (Math.round(y) % 2) * 3]], shade(c, 0.12), 5.5);
  for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3 + x * 0.1) % 1; ball(ctx, mx - 13 + i * 13, (top + (bottom - top) * k) * T, 2.6, CANDY.sky, { line: 0.5 }); }
}

// ---- Barrels, mail, slides, tubes and pearls ----------------------------------------------------------------
export const rollersOf = W.rollers;
export function rolling(ctx, s, t, sees) {
  for (const b of W.rollers(s)) {
    if (!sees(b.x, b.y)) continue;
    if (s.map.music) { M.roller(ctx, b, t); continue; }
    if (s.map.air) { O.roller(ctx, b, t); continue; }
    if (s.map.nap) { U.roller(ctx, b, t); continue; }
    if (b.kind === 'shaving' || b.kind === 'blob') { I.shaving(ctx, b, t); continue; }
    if (b.kind === 'foam') { Z.foam(ctx, b, t); continue; }
    if (b.kind === 'wool') { Y.rollingWool(ctx, b); continue; }
    const x = b.x * T, y = b.y * T - 22;
    if (b.kind === 'mail') { // junk mail, going round and round
      for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3 + b.n; ctx.save(); ctx.translate(x + Math.cos(a) * 13, y + Math.sin(a) * 11); ctx.rotate(Math.sin(t * 5 + i + b.n) * 0.5); box(ctx, -17, -11, 34, 22, 3, [CANDY.cream, CANDY.lemon, CANDY.bubblegum][i], 1.6); line(ctx, [[-15, -9], [0, 3], [15, -9]], shade(CANDY.cream, 0.4), 1.8); if (!i) words(ctx, 'WOW', 0, 10, 9, CANDY.cherry); ctx.restore(); }
      continue;
    }
    shadow(ctx, x, b.y * T, 20, 5, 0.25); ctx.save(); ctx.translate(x, y + 1); ctx.rotate(b.d * 1.9 * (Math.sign(b.dx) || 1));
    ball(ctx, 0, 0, 22, CANDY.caramel, { line: 2.2 }); for (const d of [-12, 0, 12]) line(ctx, [[d, -Math.sqrt(420 - d * d)], [d, Math.sqrt(420 - d * d)]], shade(CANDY.caramel, 0.3), 2); arc(ctx, 0, 0, 17, 0, TAU, EARTH.stone, 3.4); ball(ctx, 0, 0, 7, CANDY.cherry, { line: 1.3 });
    ctx.restore();
  }
}
export function slides(ctx, s, t) {
  for (const pts of s.map.slides ?? []) {
    const p = pts.map(([x, y]) => [x * T, y * T + 9]);
    line(ctx, p, shade(CANDY.sky, 0.4), 30); line(ctx, p, mix(CANDY.sky, WHITE, 0.35), 25); line(ctx, p, CANDY.sky, 15);
    ctx.save(); ctx.setLineDash([16, 30]); ctx.lineDashOffset = -t * 210; line(ctx, p.map(([x, y]) => [x, y - 3]), rgba(WHITE, 0.85), 5); ctx.restore();
    const [ex, ey] = p.at(-1); for (let i = 0; i < 6; i++) { const k = (t * 1.4 + i / 6) % 1, d = Math.sign(p.at(-1)[0] - p.at(-2)[0]); ctx.globalAlpha = 1 - k; ball(ctx, ex + d * k * 60, ey - 8 - Math.sin(k * 3) * 26 + i, 4, mix(CANDY.sky, WHITE, 0.4), { line: 0.8 }); } ctx.globalAlpha = 1;
  }
}
const VALVES = { gold: CANDY.gold, green: CANDY.lime, white: WHITE, pink: CANDY.bubblegum };
/** Glass tubes. The one that's switched on has bubbles in it. */
export function glass(ctx, s, t) {
  (s.map.tubes ?? []).forEach((q) => q.ways.forEach((pts, k) => {
    const on = s.levers[q.lever] === k, c = VALVES[q.lever], way = (col, w) => line(ctx, pts.map(([x, y]) => [x * T, y * T]), col, w);
    way(rgba(shade(CANDY.sky, 0.45), on ? 0.9 : 0.45), 36); way(rgba(mix(CANDY.sky, WHITE, 0.55), on ? 0.95 : 0.5), 31); way(rgba(SEA.shallow, on ? 0.8 : 0.35), 21);
    if (on) { ctx.save(); ctx.setLineDash([2, 30]); ctx.lineDashOffset = -t * 90; way(WHITE, 9); ctx.restore(); }
    for (const [i, [x, y]] of [pts[0], pts.at(-1)].entries()) if (i || on) {
      box(ctx, x * T - 28, y * T - 9, 56, 15, 6, c, 2); oval(ctx, x * T, y * T - 8, 21, 5, on ? SEA.deep : EARTH.stone, { glossy: false, line: 1.2 });
      if (on) { const b = Math.sin(t * 4) * 4; poly(ctx, [[x * T - 8, y * T - 90 + b], [x * T + 8, y * T - 90 + b], [x * T, y * T - 79 + b]], CANDY.lemon, 1.4); }
    }
  }));
  for (const q of s.map.pearls ?? []) { const p = q.pts.map(([x, y]) => [x * T, y * T]), c = VALVES[q.lever]; line(ctx, p, rgba(shade(c, 0.45), 0.8), 24); line(ctx, p, rgba(mix(c, WHITE, 0.5), 0.75), 19); if (s.rolling[q.door] != null) { const o = N.alongTrack(q.pts, s.rolling[q.door]); pearl(ctx, o.x * T, o.y * T, 15, c, t); } else if (!s.doors.find((d) => d.kind === q.door).open) pearl(ctx, ...p[0], 13, c, t); }
}
export function pearl(ctx, x, y, r, c, t) { glow(ctx, x, y, r * 2.4, c === WHITE ? CANDY.sky : c, 0.5); ball(ctx, x, y, r, mix(c, WHITE, 0.4), { line: 1.5 }); sparkle(ctx, x + r * 0.5, y - r * 0.5, r * 0.6, (t * 0.7) % 1, WHITE); }
/** A valve: a wheel on a pipe. It turns when you touch it. */
export function valveWheel(ctx, l, on, t) {
  const x = l.x * T, y = l.y * T, c = VALVES[l.kind];
  line(ctx, [[x, y], [x, y - 34]], shade(EARTH.stone, 0.3), 13); line(ctx, [[x, y], [x, y - 34]], EARTH.stone, 8); box(ctx, x - 17, y - 7, 34, 8, 3, EARTH.stone, 1.4);
  ctx.save(); ctx.translate(x, y - 46); ctx.rotate(on * 0.8 + Math.sin(t * 2) * 0.04); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; line(ctx, [[Math.cos(a) * -16, Math.sin(a) * -16], [Math.cos(a) * 16, Math.sin(a) * 16]], shade(c, 0.35), 5); } arc(ctx, 0, 0, 17, 0, TAU, shade(c, 0.45), 9); arc(ctx, 0, 0, 17, 0, TAU, c, 5.5); ball(ctx, 0, 0, 5, c, { line: 1.2 }); ctx.restore();
}
/** A door made out of a shell: a pearl opens it. */
export function shellDoor(ctx, x, y, h, kind, open) {
  const c = kind === 'pearl' ? mix(CANDY.sky, WHITE, 0.6) : CANDY.bubblegum;
  ctx.save(); if (open) { ctx.globalAlpha = 0.9; ctx.translate(0, -h + 14); }
  box(ctx, x + 4, y, T - 8, h, 12, c, 2.4); for (const d of [0.3, 0.5, 0.7]) line(ctx, [[x + T * d, y + 14], [x + T * (0.5 + (d - 0.5) * 1.5), y + h - 14]], shade(c, 0.2), 2.6);
  if (!open) { ball(ctx, x + T / 2, y + h * 0.5, 15, shade(c, 0.4), { glossy: false, line: 1.6 }); words(ctx, '?', x + T / 2, y + h * 0.5 + 8, 22, WHITE); }
  ctx.restore();
}

// ---- Noses, jellyfish, rafts and balloons ----------------------------------------------------------------------
/** One of Scylla's heads, fast asleep. Stand on her nose, and she'll sneeze. */
export function nose(ctx, x, y, w, i, t, tickle) {
  const c = HEADS[i % 6], k = Math.min(1, tickle / W.TICKLE), snore = Math.sin(t * 1.6 + i), wob = k ? Math.sin(t * 40) * k * 3 : 0;
  ctx.save(); ctx.translate(x + wob, y + 2 + snore * 1.5);
  const g = ctx.createLinearGradient(0, 40, 0, 220); g.addColorStop(0, c); g.addColorStop(1, rgba(c, 0));
  ctx.strokeStyle = g; ctx.lineWidth = 34; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(-34, 34); ctx.bezierCurveTo(-60, 90, 10, 130, -20, 220); ctx.stroke(); // (her neck goes down into the dark)
  oval(ctx, -26, 22, 40, 32, c, { line: 2.4 }); // her head, then a long flat snout
  ctx.beginPath(); ctx.moveTo(-w / 2, 2); ctx.quadraticCurveTo(0, -5 - k * 6, w / 2 - 8, 0); ctx.quadraticCurveTo(w / 2 + 14, 8, w / 2 + 6, 28); ctx.quadraticCurveTo(w / 2 - 10, 44, -10, 42); ctx.lineTo(-w / 2, 34); ctx.closePath(); ctx.fillStyle = litFill(ctx, 0, 6, w * 0.6, mix(c, WHITE, 0.18)); ctx.fill(); outline(ctx, c, 2.4);
  for (const d of [0, 17]) oval(ctx, w / 2 - 20 + d, 11, 5 + k * 4, 4 + k * 4, shade(c, 0.5), { glossy: false, line: 0.8 });
  if (k > 0.35) { ball(ctx, -26, 16, 8, WHITE, { glossy: false, line: 1.3 }); ball(ctx, -24, 16, 3.6, CANDY.licorice, { glossy: false, line: 0.2 }); } else arc(ctx, -26, 13, 8, 0.25, Math.PI - 0.25, shade(c, 0.6), 3.4);
  for (const d of [-54, -44, -32]) ball(ctx, d, -4 - (d + 54) * 0.2, 6, mix(c, CANDY.lemon, 0.5), { line: 1.2 });
  arc(ctx, 14, 22, 15, 0.4, 2, shade(c, 0.5), 2.8); ball(ctx, -8, 28, 5, mix(c, CANDY.strawberry, 0.5), { glossy: false, line: 0.1 });
  if (!k) { const r = 6 + (snore + 1) * 7; ctx.globalAlpha = 0.7; ball(ctx, w / 2 + 4 + r, 8 - r * 0.6, r, CANDY.sky, { line: 1.2 }); ctx.globalAlpha = 1; } else words(ctx, k < 0.6 ? 'Ah...' : 'Ah... AH...', 6, -112, 21, CANDY.lemon, CANDY.licorice);
  ctx.restore();
}
export function jelly(ctx, x, y, t, squash) { ctx.save(); ctx.translate(x, y - 25); ctx.scale(2.9 * (1 + squash * 0.25), 2.6 * (1 - squash * 0.4)); swimmerBody(ctx, 'jellyfish', t, {}); ctx.restore(); }
/** A barnacle that thinks it's a trampoline. */
export function trampoline(ctx, x, y, t, squash) {
  const h = 42 * (1 - squash * 0.45), c = mix(CANDY.bubblegum, CANDY.tangerine, 0.25); shadow(ctx, x, y - 1, 40, 7, 0.3);
  poly(ctx, [[x - 39, y], [x - 29, y - h], [x + 29, y - h], [x + 39, y]], c, 2.2); for (const d of [-20, -7, 7, 20]) line(ctx, [[x + d * 1.4, y - 4], [x + d, y - h + 6]], shade(c, 0.22), 3);
  oval(ctx, x, y - h, 31, 9 + Math.sin(t * 3) * 1, CANDY.lemon, { line: 2 }); for (const d of [-1, 1]) { ball(ctx, x + d * 10, y - h * 0.5, 5.5, WHITE, { glossy: false, line: 1 }); ball(ctx, x + d * 10, y - h * 0.5, 2.5, CANDY.licorice, { glossy: false, line: 0.1 }); } arc(ctx, x, y - h * 0.4, 5, 0.3, Math.PI - 0.3, shade(c, 0.55), 2.4);
}
export function mover(ctx, m, x, y, w, t, i, tickle) {
  if (m.nose) { nose(ctx, x, y, w, m.i, t, tickle); return; }
  if (m.look === 'raft') { for (let k = -2; k <= 2; k++) box(ctx, x + k * w / 5 - w / 10, y - 1 + Math.abs(k) * 0.8, w / 5 - 1, 17, 5, k % 2 ? EARTH.bark : mix(EARTH.bark, CANDY.peanut, 0.4), 1.7); line(ctx, [[x - w / 2 + 6, y + 8], [x + w / 2 - 6, y + 8]], CANDY.cream, 3); for (let k = 0; k < 4; k++) ball(ctx, x - w * 0.4 + k * w * 0.27, y + 21 + Math.sin(t * 5 + k) * 2, 6, WHITE, { line: 0.8 }); return; }
  for (let k = 0; k < 5; k++) { const bx = x + (k - 2) * w * 0.2 + Math.sin(t * 1.5 + k) * 3, by = y - 128 - (k % 2) * 28; line(ctx, [[x + (k - 2) * w * 0.17, y], [bx, by + 24]], CANDY.cream, 1.8); oval(ctx, bx, by, 19, 24, SPRINKLES[(k + i) % SPRINKLES.length], { line: 1.8 }); gloss(ctx, bx - 6, by - 9, 8, 0.7); }
  box(ctx, x - w / 2, y - 1, w, 14, 4, CANDY.caramel, 1.8); line(ctx, [[x - w / 2 + 6, y + 6], [x + w / 2 - 6, y + 6]], shade(CANDY.caramel, 0.3), 2);
}

// ---- The lost clerk and his gramophone ----------------------------------------------------------------------------
export function gramophone(ctx, x, y, t, playing) {
  const w = playing ? Math.sin(t * 9) * 0.06 : 0; shadow(ctx, x, y - 1, 26, 6, 0.3); box(ctx, x - 25, y - 26, 50, 26, 4, EARTH.bark, 2); oval(ctx, x, y - 28, 20, 5, CANDY.licorice, { glossy: false, line: 1.2 });
  ctx.save(); ctx.translate(x + 8, y - 34); ctx.rotate(w); ctx.beginPath(); ctx.moveTo(0, 2); ctx.bezierCurveTo(2, -20, -10, -30, -34, -50); ctx.quadraticCurveTo(-6, -74, 22, -56); ctx.bezierCurveTo(8, -34, 12, -16, 7, 2); ctx.closePath(); ctx.fillStyle = litFill(ctx, -8, -46, 40, CANDY.gold); ctx.fill(); outline(ctx, CANDY.gold, 2.2); ctx.save(); ctx.translate(-6, -57); ctx.rotate(-0.12); oval(ctx, 0, 0, 29, 9, CANDY.tangerine, { glossy: false, line: 1.6 }); ctx.restore(); ctx.restore();
  if (playing) for (let i = 0; i < 4; i++) { const k = (t * 0.6 + i / 4) % 1; ctx.globalAlpha = 1 - k; words(ctx, i % 2 ? '♪' : '♫', x - 10 + Math.sin(k * 7 + i) * 26, y - 100 - k * 70, 26, SPRINKLES[i], CANDY.licorice); ctx.globalAlpha = 1; }
}
/** A tiny hermit crab in a postman's cap, humming. */
export function clerk(ctx, x, y, t, met) {
  const hum = Math.sin(t * 3); ctx.save(); ctx.translate(x, y - 26 + Math.abs(hum) * -2); ctx.rotate(hum * 0.05); ctx.scale(-2, 2); swimmerBody(ctx, 'crab', t * 0.4, {});
  box(ctx, -8, -20, 16, 6, 2, CANDY.blueberry, 1); box(ctx, -2, -16, 13, 3, 1.5, CANDY.licorice, 0.6); box(ctx, -9, 1, 14, 9, 2, CANDY.caramel, 0.9); ctx.restore();
  words(ctx, met ? 'Is it Tuesday?' : 'Hmm hm hmmm', x, y - 88 + hum * 2, 17, CANDY.cream, CANDY.licorice);
}
export function bicorne(ctx) { poly(ctx, [[-4, -50], [70, -44], [62, -66], [36, -88], [8, -70]], CANDY.licorice, 2.4); line(ctx, [[2, -54], [66, -49]], CANDY.gold, 4); ball(ctx, 36, -68, 8, CANDY.cherry, { line: 1.4 }); }
export function snorkel(ctx) { tube(ctx, () => { ctx.beginPath(); ctx.moveTo(8, -42); ctx.lineTo(20, -44); ctx.lineTo(20, -88); ctx.lineTo(29, -92); }, CANDY.cherry, 5); ctx.save(); ctx.setLineDash([5, 6]); line(ctx, [[20, -46], [20, -86]], WHITE, 4); ctx.restore(); }
/** You, in a barrel. (He's only a hat and two boots.) */
export function inBarrel(ctx, p) {
  const c = CANDY.caramel, still = Math.abs(p.vx) < 0.3, h = still ? 62 : 50, y = still ? 0 : -9; ctx.beginPath(); ctx.moveTo(-21, y); ctx.quadraticCurveTo(-32, y - h / 2, -21, y - h); ctx.lineTo(21, y - h); ctx.quadraticCurveTo(32, y - h / 2, 21, y); ctx.closePath(); ctx.fillStyle = litFill(ctx, -8, y - h * 0.6, 44, c); ctx.fill(); outline(ctx, c, 2.4);
  for (const d of [-13, 0, 13]) line(ctx, [[d, y - 3], [d * 1.25, y - h / 2], [d, y - h + 3]], shade(c, 0.25), 2); for (const k of [0.2, 0.8]) line(ctx, [[-25, y - h * k], [25, y - h * k]], EARTH.stone, 5); words(ctx, 'FISH', 0, y - h / 2 + 6, 15, CANDY.berryRed);
}
export function barrelPeg(ctx, x, y, t, gone) { if (gone) return; ctx.save(); ctx.translate(x, y); inBarrel(ctx, { vx: 0 }); ctx.restore(); const b = Math.sin(t * 4) * 4; poly(ctx, [[x - 9, y - 94 + b], [x + 9, y - 94 + b], [x, y - 81 + b]], CANDY.lemon, 1.5); }

// ---- What's on the walls -------------------------------------------------------------------------------------------
const planks = (ctx, x0, y0, x1, y1, seesX, c = CANDY.licorice) => { for (let y = y0; y < y1; y += 1) line(ctx, [[x0 * T, y * T], [x1 * T, y * T]], rgba(c, 0.28), 2.5); for (let y = y0; y < y1; y += 1) for (let x = x0 + (y % 2 ? 1.5 : 3); x < x1; x += 3.5) if (seesX(x)) line(ctx, [[x * T, y * T], [x * T, (y + 1) * T]], rgba(c, 0.22), 2.5); };
function port(ctx, x, y, r, t) { ball(ctx, x, y, r + 8, CANDY.gold, { line: 2 }); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); const g = ctx.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, SEA.shallow); g.addColorStop(1, SEA.deep); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); const fx = x + ((t * 14 + x) % (r * 4)) - r * 2; oval(ctx, fx, y + 6, 10, 6, CANDY.tangerine, { line: 1 }); poly(ctx, [[fx - 9, y + 6], [fx - 17, y], [fx - 17, y + 12]], CANDY.tangerine, 0.8); ctx.restore(); arc(ctx, x, y, r, 0, TAU, shade(CANDY.gold, 0.35), 2.4); gloss(ctx, x - r * 0.4, y - r * 0.5, r * 0.5, 0.6); }
function wreckWalls(ctx, t, seesX) {
  for (const [x, y, w, h] of [[2, 22, 20, 8], [22, 26, 4, 4], [26, 5, 24, 25], [50, 17, 4, 4], [54, 14, 21, 18], [50, 7, 4, 4], [54, 4, 20, 7]]) planks(ctx, x, y, x + w, y + h, seesX);
  for (const x of [30, 38, 46]) if (seesX(x)) { ctx.strokeStyle = rgba(EARTH.bark, 0.7); ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(x * T, 5 * T); ctx.quadraticCurveTo((x - 2.5) * T, 18 * T, x * T, 30 * T); ctx.stroke(); }
  for (const [x, y] of [[7, 25], [15.6, 26.6], [34, 13.4], [42, 18.4], [36, 23.4], [46, 13.4], [57, 7], [68.5, 7]]) if (seesX(x)) port(ctx, x * T, y * T, 26, t);
  for (const [x, y, k] of [[20, 24, 1], [32, 28, 1], [47, 8, 1], [56, 16.4, 1]]) if (seesX(x)) for (let i = 0; i < 6; i++) ball(ctx, x * T + Math.cos(i * 1.05) * 26 * k, y * T + Math.sin(i * 1.05) * 26 * k, 6, i % 2 ? CANDY.cherry : WHITE, { line: 1.1 }); // life rings
  if (seesX(60)) { ctx.save(); ctx.translate(64 * T, 9 * T); poly(ctx, [[-58, 40], [58, 40], [50, 4], [-50, 4]], EARTH.bark, 2.2); words(ctx, 'S.S. LICORICE', 0, 30, 18, CANDY.cream); ctx.restore(); }
  for (const [x, y, w, h] of [[2, 22, 20, 8], [26, 5, 24, 25], [54, 14, 21, 18]]) bubbles(ctx, x, y, w, h, t, seesX, 7);
}
function bubbles(ctx, x, y, w, h, t, seesX, n) { for (let i = 0; i < n; i++) { const px = x + hash(i, x) * w, k = (t * (0.06 + hash(i, y) * 0.06) + hash(i, 3)) % 1; if (seesX(px)) { ctx.globalAlpha = Math.sin(k * Math.PI) * 0.6; ball(ctx, px * T + Math.sin(t * 2 + i) * 6, (y + h - k * h) * T, 4 + hash(i, 5) * 6, CANDY.sky, { line: 1 }); ctx.globalAlpha = 1; } } }
function whaleWalls(ctx, t, seesX) {
  const puff = Math.sin(t / 8 * TAU);
  for (const [x, y, r] of [[10, 27, 260], [39, 20, 620], [67, 30, 420], [67, 11, 380]]) if (seesX(x) || seesX(x - 8) || seesX(x + 8)) glow(ctx, x * T, y * T, r * (1 + puff * 0.05), CANDY.tangerine, 0.42);
  for (let i = 0; i < 6; i++) { const x = 26.4 + i * 5, c = rgba(CANDY.cream, 0.55); if (seesX(x)) { ctx.strokeStyle = c; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(39 * T, 7.4 * T); ctx.bezierCurveTo((x + (x - 39) * 0.35) * T, 8 * T, (x + (x - 39) * 0.25 + puff * 0.2 * Math.sign(x - 39)) * T, 22 * T, x * T, 29 * T); ctx.stroke(); } }
  for (let i = 0; i < 7; i++) { const x = 2.8 + i * 2.2; if (seesX(x)) { poly(ctx, [[x * T - 22, 21 * T], [x * T + 22, 21 * T], [x * T, 22.4 * T]], CANDY.cream, 2); } } // teeth
  if (seesX(10)) { ctx.beginPath(); ctx.moveTo(4 * T, 29 * T); ctx.quadraticCurveTo(9 * T, 27.2 * T, 17.5 * T, 29 * T); ctx.closePath(); ctx.fillStyle = CANDY.strawberry; ctx.fill(); outline(ctx, CANDY.strawberry, 2); }
  for (const [x, y] of [[33, 26], [43.6, 17], [58.6, 21], [77, 21], [74.6, 8.6], [27, 14]]) if (seesX(x)) { const b = Math.sin(t * 1.4 + x) * 4; ball(ctx, x * T, y * T + b, 12, CANDY.lemon, { line: 1.4 }); glow(ctx, x * T, y * T + b, 80, CANDY.lemon, 0.4); line(ctx, [[x * T, y * T - 70], [x * T, y * T - 12 + b]], CANDY.cream, 2); }
  if (seesX(39)) { arc(ctx, 39.6 * T, 3.2 * T, 74, 0, Math.PI, CANDY.sky, 9); for (let i = 0; i < 9; i++) { const k = (t * 0.7 + i / 9) % 1; ctx.globalAlpha = 1 - k; ball(ctx, (39.6 + Math.sin(i * 2) * k * 1.6) * T, (5.4 - k * 2.2) * T, 6, CANDY.sky, { line: 1 }); } ctx.globalAlpha = 1; }
  for (const [x, y] of [[60.6, 9.6], [75.5, 8]]) if (seesX(x)) { box(ctx, x * T - 40, y * T, 80, 8, 3, EARTH.bark, 1.5); for (let i = 0; i < 5; i++) box(ctx, x * T - 36 + i * 15, y * T - 20 - (i % 2) * 5, 12, 20 + (i % 2) * 5, 2, SPRINKLES[(i + x) % SPRINKLES.length | 0], 1.1); } // letters, all sorted
}
function pearlWalls(ctx, t, seesX) {
  for (const [x, y, w, h] of [[2, 6, 14, 8], [20, 3, 27, 11], [51, 3, 27, 11], [2, 23, 24, 12], [30, 20, 24, 15], [58, 20, 21, 15]]) {
    for (let i = 0; i < w / 5; i++) { const px = x + 2.5 + i * 5; if (!seesX(px)) continue; ctx.save(); ctx.globalAlpha = 0.5; oval(ctx, px * T, (y + 3) * T, 62, 78, SEA.shallow, { glossy: false, line: 3 }); ctx.restore(); gloss(ctx, px * T - 22, (y + 2) * T, 24, 0.35); }
    bubbles(ctx, x, y, w, h, t, seesX, 9);
  }
  for (const [x, y] of [[13.6, 14], [25, 14], [57, 14], [75.8, 14]]) if (seesX(x)) { box(ctx, x * T - 34, y * T - 70, 68, 70, 5, EARTH.bark, 2); for (let i = 0; i < 9; i++) { const px = x * T - 22 + (i % 3) * 22, py = y * T - 57 + Math.floor(i / 3) * 21; box(ctx, px - 9, py - 8, 18, 16, 2, shade(EARTH.bark, 0.35), 0.8); if (hash(i, x) > 0.35) ball(ctx, px, py + 1, 5.5, [WHITE, CANDY.bubblegum, CANDY.sky][i % 3], { line: 0.8 }); } }
  for (const [x, y, c] of [[7, 35, CANDY.bubblegum], [19, 35, CANDY.grape], [15, 35, CANDY.sky], [44, 35, CANDY.tangerine], [72.6, 35, CANDY.lime]]) if (seesX(x)) { const o = 14 + Math.sin(t * 1.3 + x) * 8; for (const d of [1, -1]) { ctx.beginPath(); ctx.ellipse(x * T, y * T - 16 - (d > 0 ? 0 : o * 0.6), 34, 15, d < 0 ? -0.12 : 0, d < 0 ? Math.PI : 0, d < 0 ? TAU : Math.PI); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 2); } ball(ctx, x * T, y * T - 21, 8, WHITE, { line: 1 }); }
}
function bunting(ctx, x0, y, x1, t, seesX) { for (let x = x0, i = 0; x < x1; x += 1, i++) if (seesX(x)) { const sag = (k) => Math.sin(((k - x0) % 6) / 6 * Math.PI) * 24, c = SPRINKLES[i % SPRINKLES.length]; line(ctx, [[x * T, y * T + sag(x)], [(x + 1) * T, y * T + sag(x + 0.999)]], CANDY.cream, 2.4); poly(ctx, [[(x + 0.24) * T, y * T + sag(x + 0.5)], [(x + 0.76) * T, y * T + sag(x + 0.5)], [(x + 0.5) * T + Math.sin(t * 2 + i) * 2, y * T + 28 + sag(x + 0.5)]], c, 1.4); } }
function brigWalls(ctx, t, seesX) {
  for (const [x, y, w, h] of [[2, 8, 20, 8], [22, 12, 4, 4], [26, 5, 27, 11], [53, 12, 4, 4], [57, 3, 20, 13], [70, 16, 6, 5], [54, 21, 23, 7], [50, 24, 4, 4], [20, 19, 30, 9], [16, 24, 4, 4], [2, 20, 14, 8]]) planks(ctx, x, y, x + w, y + h, seesX);
  for (const [x, y] of [[8, 11], [18, 13.6], [32, 7.6], [49, 8.6]]) if (seesX(x)) port(ctx, x * T, y * T, 24, t);
  for (const [x, y] of [[31, 11.6], [38, 14.4], [46, 14.6]]) if (seesX(x)) { // hammocks, with a pillow in each
    const px = x * T, py = y * T; for (const d of [-1, 1]) line(ctx, [[px + d * 104, py - 78], [px + d * 66, py - 34]], CANDY.cream, 4);
    oval(ctx, px - 40, py - 30, 19, 11, WHITE, { line: 1.4 }); ctx.beginPath(); ctx.moveTo(px - 70, py - 38); ctx.quadraticCurveTo(px, py - 8, px + 70, py - 38); ctx.quadraticCurveTo(px + 46, py + 14, px, py + 14); ctx.quadraticCurveTo(px - 46, py + 14, px - 70, py - 38); ctx.closePath(); ctx.fillStyle = litFill(ctx, px - 20, py - 14, 80, CANDY.mint); ctx.fill(); outline(ctx, CANDY.mint, 2); for (const d of [-30, 0, 30]) line(ctx, [[px + d * 1.2, py - 20 + Math.abs(d) * -0.2], [px + d * 0.8, py + 9]], WHITE, 4);
  }
  for (let i = 0; i < 24; i++) { const x = 58.4 + (i * 5.3) % 17.4, y = 4.4 + hash(i, 2) * 6, b = Math.sin(t * 1.2 + i) * 5; if (seesX(x)) { line(ctx, [[x * T, y * T + 26 + b], [x * T + 5, y * T + 74 + b]], CANDY.cream, 1.6); oval(ctx, x * T, y * T + b, 22, 27, SPRINKLES[i % SPRINKLES.length], { line: 1.8 }); gloss(ctx, x * T - 7, y * T - 10 + b, 9, 0.7); } }
  // The kitchen: a very tall cake that isn't a cake at all, no.
  if (seesX(68)) { const x = 69.5 * T, y = 28 * T; for (const [k, w, c] of [[0, 128, CANDY.strawberry], [1, 98, CANDY.vanilla], [2, 66, CANDY.sky]]) { box(ctx, x - w / 2, y - 42 - k * 40, w, 42, 7, c, 2.2); for (let j = 0; j < w / 17; j++) ball(ctx, x - w / 2 + 10 + j * 16, y - 42 - k * 40, 8, WHITE, { line: 1 }); } words(ctx, 'NOT CAKE', x, y - 14, 19, CANDY.berryRed); }
  bunting(ctx, 20, 19.5, 50, t, seesX); bunting(ctx, 3, 20.4, 15, t, seesX);
  if (seesX(35)) { box(ctx, 31 * T, 21 * T, 9 * T, 74, 6, CANDY.cream, 2.2); words(ctx, 'HAPPY BIRTHDAY', 35.5 * T, 21 * T + 33, 34, CANDY.strawberry); words(ctx, 'CAPTAIN TAFFYBEARD', 35.5 * T, 21 * T + 61, 25, CANDY.blueberry); }
  for (const x of [5.6, 12.4]) if (seesX(x)) { box(ctx, x * T - 44, 28 * T - 18, 88, 18, 6, CANDY.bubblegum, 1.8); oval(ctx, x * T - 28, 28 * T - 23, 16, 8, WHITE, { line: 1.2 }); } // the cells have cushions
  if (seesX(33)) { box(ctx, 32.4 * T, 28 * T - 44, 130, 12, 4, CANDY.cherry, 1.8); for (const d of [12, 118]) line(ctx, [[32.4 * T + d, 28 * T - 32], [32.4 * T + d, 28 * T]], EARTH.bark, 8); for (let i = 0; i < 5; i++) ball(ctx, 32.4 * T + 16 + i * 25, 28 * T - 53, 9, SPRINKLES[i], { line: 1.2 }); }
}
function whirlWalls(ctx, t) {
  const g = ctx.createLinearGradient(0, 5 * T, 0, 78 * T); g.addColorStop(0, CANDY.vanilla); g.addColorStop(0.1, mix(CANDY.tangerine, CANDY.bubblegum, 0.4)); g.addColorStop(0.24, SEA.mid); g.addColorStop(1, DEEP); ctx.fillStyle = g; ctx.fillRect(3 * T, 5 * T, 30 * T, 73 * T);
  for (let i = 0; i < 26; i++) { const y = (15 + i * 2.5) * T, w = (0.62 + 0.38 * Math.abs(Math.sin(i * 0.9 + 1))) * 14 * T, a = t * 0.9 + i * 0.7; for (const k of [0, Math.PI]) { ctx.strokeStyle = rgba(WHITE, 0.14 + (i % 3) * 0.05); ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(18 * T, y, w, 36, 0, a + k, a + k + 1.9); ctx.stroke(); } } // round and round
  // (daylight, and the top of the water)
  glow(ctx, 18 * T, 8 * T, 560, CANDY.lemon, 0.6); for (let i = 0; i < 9; i++) foam(ctx, (4.6 + i * 3.3) * T, 14.4 * T + Math.sin(t * 2 + i) * 5, 86, 11, 0.55);
  const c = mix(CANDY.blueberry, CANDY.grape, 0.35); for (const d of [-1, 1]) { ball(ctx, (18 + d * 4) * T, 71 * T, 30, WHITE, { glossy: false, line: 2 }); ball(ctx, (18 + d * 4 + Math.sin(t * 0.7) * 0.2) * T, 71 * T, 14, CANDY.licorice, { glossy: false, line: 1 }); } arc(ctx, 18 * T, 72.6 * T, 60, 0.3, Math.PI - 0.3, c, 10); // (Charybdis says hello)
}
export const DECO = { wreck: wreckWalls, whale: whaleWalls, pearl: pearlWalls, brig: brigWalls, whirl: whirlWalls };

// ---- How they end ---------------------------------------------------------------------------------------------------
const confetti = (ctx, wide, high, t, n) => { for (let i = 0; i < n; i++) { const y = ((hash(i, 1) + t * (0.12 + hash(i, 2) * 0.12)) % 1) * high; ctx.save(); ctx.translate(hash(i, 3) * wide + Math.sin(t * 2 + i) * 14, y); ctx.rotate(t * 2 + i); ctx.fillStyle = SPRINKLES[i % SPRINKLES.length]; ctx.fillRect(-4, -7, 8, 14); ctx.restore(); } };
/** SURPRISE! Everybody was hiding, and the Captain had no idea. */
function party(ctx, wide, high, secs, t) {
  ctx.fillStyle = mix(EARTH.bark, CANDY.licorice, 0.3); ctx.fillRect(0, 0, wide, high);
  const k = Math.min(wide / 640, high / 520), x = wide / 2, y = high * 0.82, on = secs > 1.8;
  ctx.fillStyle = EARTH.bark; ctx.fillRect(0, y, wide, high - y); glow(ctx, x, y - 160 * k, 420 * k, CANDY.lemon, on ? 0.6 : 0.15);
  for (let i = 0; i < 11; i++) { const px = (i + 0.5) * wide / 11; poly(ctx, [[px - 22 * k, 0], [px + 22 * k, 0], [px, 42 * k]], SPRINKLES[i % SPRINKLES.length], 1.6); }
  const at = (dx, fn, jump = 0, up = 0, z = 1.25) => { ctx.save(); ctx.translate(x + dx * k, y - (on ? Math.abs(Math.sin(t * 5 + dx)) * jump * k : -14 * k) - up * k); ctx.scale(k * z, k * z); fn(); ctx.restore(); };
  [-262, -176, 176, 262].forEach((dx, i) => at(dx, () => pirate(ctx, t, { gait: 0, party: true, id: i, dir: dx < 0 ? 1 : -1, shush: !on }), 22));
  at(-78, () => pirate(ctx, t, { guard: true, id: 0, dir: 1, still: !on }), 12, 0, 1.6); // Captain Taffybeard himself
  at(92, () => drawFarmer(ctx, 0, 0, 1.15, t, { dir: -1, action: on ? 0.6 : 0 }), 16);
  for (const [j, w, c] of [[0, 128, CANDY.strawberry], [1, 92, CANDY.vanilla], [2, 56, CANDY.sky]]) { box(ctx, x - w / 2 * k + 6 * k, y - (34 + j * 30 - 26) * k, w * k, 32 * k, 6, c, 2); for (let i = 0; i < w / 15; i++) ball(ctx, x + (-w / 2 + 14 + i * 14) * k, y - (34 + j * 30 - 26) * k, 6 * k, WHITE, { line: 1 }); }
  if (on) { confetti(ctx, wide, high, t, 80); words(ctx, 'SURPRISE!', x, high * 0.24, Math.min(84 * k, wide / 6.5) * (1 + Math.sin(t * 6) * 0.03), CANDY.lemon, CANDY.berryRed); if (secs > 4) words(ctx, 'For ME? Shiver me toffees!', x, high * 0.33, Math.min(30 * k, wide / 15), WHITE, CANDY.licorice); } else words(ctx, 'Shhh! Here he comes...', x, high * 0.24, Math.min(38 * k, wide / 13), WHITE, CANDY.licorice);
}
/** The pier at dawn, and what's in the mailbag: blueprints, with a very odd address. */
function dawn(ctx, wide, high, secs, t) {
  const g = ctx.createLinearGradient(0, 0, 0, high * 0.6); g.addColorStop(0, CANDY.sky); g.addColorStop(0.6, CANDY.bubblegum); g.addColorStop(1, CANDY.vanilla); ctx.fillStyle = g; ctx.fillRect(0, 0, wide, high);
  const k = Math.min(wide / 640, high / 520), x = wide / 2, sea = high * 0.56, y = high * 0.86; glow(ctx, x, sea, 330 * k, CANDY.lemon, 0.8); ball(ctx, x, sea - Math.min(1, secs / 5) * 40 * k, 52 * k, CANDY.lemon, { line: 2 });
  ctx.fillStyle = SEA.mid; ctx.fillRect(0, sea, wide, high - sea); for (let i = 0; i < 12; i++) foam(ctx, (hash(i, 1) * wide + t * 10) % wide, sea + 14 + hash(i, 2) * (y - sea - 20), 34 * k, 3, 0.6);
  for (let i = 0; i < 6; i++) { const px = x + (i - 2.5) * 102 * k, py = sea + 26 * k + Math.sin(t * 1.6 + i) * 6 * k; line(ctx, [[px, py + 60 * k], [px, py]], HEADS[i], 15 * k); oval(ctx, px + 7 * k, py - 7 * k, 19 * k, 13 * k, HEADS[i], { line: 1.8 }); arc(ctx, px + 4 * k, py - 10 * k, 4 * k, Math.PI + 0.2, TAU - 0.2, CANDY.licorice, 2); }
  ctx.fillStyle = shade(EARTH.bark, 0.2); ctx.fillRect(0, y, wide, high - y); for (let px = 0; px < wide; px += 62 * k) box(ctx, px + 1, y - 9 * k, 60 * k, 20 * k, 4, mix(EARTH.bark, CANDY.peanut, 0.35), 1.8);
  ctx.save(); ctx.translate(x - 215 * k, y - 8 * k); ctx.scale(k * 1.7, k * 1.7); drawFarmer(ctx, 0, 0, 1.1, t, { dir: 1, action: 0.4 }); ctx.restore();
  ctx.save(); ctx.translate(x + 225 * k, y - 8 * k); ctx.scale(k * 1.5, k * 1.5); pirate(ctx, t, { guard: true, dir: -1 }); ctx.restore();
  const open = Math.max(0, Math.min(1, (secs - 1.6) / 0.8)); if (open) { // the blueprint: a barn, a loft, and a tiny house with a red ring round it
    const w = 270 * k * open, h = 210 * k, by = high * 0.13; box(ctx, x - w / 2, by, w, h, 6, CANDY.blueberry, 2.4); ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2, by, w, h); ctx.clip(); ctx.translate(x, by); ctx.scale(k, k);
    for (let i = -6; i <= 6; i++) line(ctx, [[i * 22, 0], [i * 22, 210]], rgba(WHITE, 0.14), 1); for (let i = 1; i < 9; i++) line(ctx, [[-140, i * 23], [140, i * 23]], rgba(WHITE, 0.14), 1);
    line(ctx, [[-88, 190], [-88, 84], [-52, 34], [0, 14], [52, 34], [88, 84], [88, 190], [-88, 190]], CANDY.cream, 4.5); line(ctx, [[-88, 104], [88, 104]], CANDY.cream, 3); line(ctx, [[-28, 190], [-28, 128], [28, 128], [28, 190]], CANDY.cream, 3.4); line(ctx, [[-28, 128], [28, 190]], CANDY.cream, 2.4); line(ctx, [[28, 128], [-28, 190]], CANDY.cream, 2.4);
    line(ctx, [[-14, 100], [-14, 74], [0, 60], [14, 74], [14, 100]], CANDY.lemon, 3.4); if (secs > 3.6) arc(ctx, 0, 80, 33 + Math.sin(t * 5) * 2, 0, TAU, CANDY.cherry, 6); ctx.restore();
  }
  const say = secs < 1.8 ? 'You did it! The pier!' : secs < 4.4 ? 'What\'s this in the mailbag?' : 'It came from OUR BARN?!'; words(ctx, say, x, high * 0.96, Math.min(40 * k, wide / 14), CANDY.lemon, CANDY.licorice);
}
export function ending(ctx, s, wide, high, t) { const secs = s.outT ?? W.ENDING; ctx.save(); ctx.globalAlpha = Math.min(1, secs * 2.5); (s.map.ending === 'party' ? party : dawn)(ctx, wide, high, secs, t); ctx.restore(); }
