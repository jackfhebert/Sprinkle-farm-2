// Sugar Ants, drawing for everybody together: the levels where you play the other side, and The Everything Horde.
// Style (PRD §8.0): palette colours only, light from the top-left, darker outlines, soft shadows.
import { ANTS, TILE, antAt, pointAt } from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, hash, mix, outline, oval, rrect, shade, shadow, sparkle, sprinkle, tube } from '../art/kit.js';
import { SEA } from '../art/sea.js';
import { crowIn, trickOn, windPath } from './swap.js';
import { drawBoat, drawReefGate } from './tideart.js';
import { drawToybox } from './toyart.js';
import { drawStraw } from './dropart.js';
import { drawHole } from './paperart.js';
import { drawGate } from './dreamart.js';
import { drawStageDoor } from './songart.js';
import { drawTent } from './picnicart.js';

const TAU = Math.PI * 2, WHITE = '#ffffff';
const HUES = { r: CANDY.cherry, y: CANDY.lemon, b: CANDY.blueberry };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
function label(ctx, words, x, y, size, color) {
  ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4;
  ctx.strokeStyle = CANDY.licorice; ctx.strokeText(words, x, y); ctx.fillStyle = color; ctx.fillText(words, x, y);
}
function cloud(ctx, x, y, k, color = WHITE) {
  shadow(ctx, x + 4 * k, y + 20 * k, 32 * k, 9 * k, 0.18);
  for (const [a, b, r] of [[-20, 6, 13], [20, 6, 13], [-8, -5, 16], [10, -3, 14], [0, 8, 15]]) ball(ctx, x + a * k, y + b * k, r * k, color, { glossy: false, line: 1.2 });
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y + 5 * k, 24 * k, 11 * k, 0, 0, TAU); ctx.fill();
}

/** The new places' colours: two for the tiles, and the edge. */
export const PLACES = {
  harbor: [mix(SEA.shallow ?? CANDY.sky, WHITE, 0.1), mix(CANDY.sky, WHITE, 0.35), shade(CANDY.sky, 0.3)],
  tabletop: [CANDY.peanut, mix(CANDY.caramel, CANDY.cream, 0.55), shade(CANDY.caramel, 0.25)],
  bazaar: [mix(CANDY.bubblegum, WHITE, 0.45), mix(CANDY.mint, WHITE, 0.55), CANDY.strawberry],
  page: [WHITE, mix(CANDY.cream, WHITE, 0.5), mix(CANDY.sky, WHITE, 0.3)],
  sky: [mix(CANDY.sky, WHITE, 0.25), mix(CANDY.sky, CANDY.grape, 0.25), mix(CANDY.sky, WHITE, 0.6)],
  stage: [mix(CANDY.grape, CANDY.blackberry, 0.3), mix(CANDY.grape, CANDY.blackberry, 0.42), CANDY.gold],
  hive: [CANDY.gold, mix(CANDY.gold, CANDY.cream, 0.4), shade(CANDY.gold, 0.3)],
};
/** A little something on a tile, for each place. */
export function placeBit(ctx, place, c, r, t) {
  const T = TILE, h = hash(c, r, 11), x = c * T + 12 + hash(c, r, 12) * (T - 24), y = r * T + 12 + hash(c, r, 13) * (T - 24);
  if (place === 'harbor') { ctx.strokeStyle = rgba(WHITE, 0.55); ctx.lineWidth = 2; ctx.lineCap = 'round'; const q = Math.sin(t * 1.5 + c + r) * 3; ctx.beginPath(); ctx.arc(x + q, y, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); if (h < 0.1) ball(ctx, x, y + 12, 4, CANDY.tangerine, { line: 1 }); } else if (place === 'tabletop') {
    ctx.strokeStyle = rgba(CANDY.chocolate, 0.14); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c * T, r * T + 14); ctx.quadraticCurveTo(c * T + T / 2, r * T + 10 + h * 10, c * T + T, r * T + 14); ctx.stroke(); if (h < 0.09) { rrect(ctx, x - 7, y - 7, 14, 14, 3); ctx.fillStyle = [CANDY.cherry, CANDY.mint, CANDY.lemon][c % 3]; ctx.fill(); outline(ctx, CANDY.cherry, 1.2); }
  } else if (place === 'bazaar') { if (h < 0.3) { ctx.strokeStyle = rgba(WHITE, 0.8); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 3 + h * 14, 0, TAU); ctx.stroke(); } } else if (place === 'page') {
    ctx.strokeStyle = rgba(CANDY.sky, 0.45); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(c * T, r * T + T * 0.5); ctx.lineTo(c * T + T, r * T + T * 0.5); ctx.moveTo(c * T, r * T + T); ctx.lineTo(c * T + T, r * T + T); ctx.stroke(); if (h < 0.08) { ctx.strokeStyle = rgba(EARTH.stone, 0.9); ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU * 0.86); ctx.stroke(); }
  } else if (place === 'sky') { if (h < 0.16) { ctx.globalAlpha *= 0.75; cloud(ctx, x, y, 0.4); ctx.globalAlpha /= 0.75; } } else if (place === 'stage') { if (h < 0.22) sparkle(ctx, x, y, 3 + h * 8, t + h * 9, CANDY.lemon); } else if (place === 'hive') {
    ctx.strokeStyle = rgba(CANDY.caramel, 0.5); ctx.lineWidth = 1.8; ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6, px = c * T + T / 2 + Math.cos(a) * 17, py = r * T + T / 2 + Math.sin(a) * 17; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); if (h < 0.12) sprinkle(ctx, x, y, 7, h * 40, CANDY.cream);
  }
}

/** Somebody looking out of a bus window: all sorts, so you can see it's not only ants on board. */
function passenger(ctx, who, x, y) {
  const dot = (dx, dy, r, color, line = 0) => ball(ctx, x + dx, y + dy, r, color, { glossy: false, line });
  if (who === 'badger') { // white, with a black stripe over each eye
    for (const d of [-1, 1]) dot(d * 5, -5, 2.4, EARTH.stone, 0.8);
    dot(0, 0, 7, WHITE, 1);
    ctx.fillStyle = CANDY.licorice; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + d * 3.4, y - 1, 1.9, 5, d * 0.15, 0, TAU); ctx.fill(); }
    for (const d of [-1, 1]) dot(d * 3.4, -0.5, 1, WHITE);
    dot(0, 4, 1.7, CANDY.licorice); return;
  }
  const bear = who === 'bear', color = bear ? CANDY.caramel : CANDY.chocolate;
  if (bear) { for (const d of [-1, 1]) { dot(d * 5.4, -5, 3, color, 0.9); dot(d * 5.4, -5, 1.3, CANDY.cream); } } else {
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + d * 2, y - 5); ctx.lineTo(x + d * 5, y - 10); ctx.stroke(); }
  }
  dot(0, 0, 6.8, color, 1); if (bear) dot(0, 3, 3.2, CANDY.cream);
  for (const d of [-1, 1]) { dot(d * 2.8, -1.4, 1.8, WHITE); dot(d * 2.8, -1.2, 0.9, CANDY.licorice); }
  if (bear) dot(0, 2, 1.2, CANDY.licorice);
}
/** The Everything Horde: they aren't all ants, so they don't come out of an anthill. They all come on the party bus. */
function partyBus(ctx, x, y, t) {
  const W = 52, top = y - 44, foot = y + 16;
  shadow(ctx, x + 4, y + 22, W + 6, 11, 0.3);
  for (const d of [-33, 33]) { ball(ctx, x + d, foot + 2, 9, CANDY.licorice, { line: 1.2 }); ball(ctx, x + d, foot + 2, 4, CANDY.cream, { glossy: false, line: 0.8 }); }
  // Balloons, tied on at the back.
  [[-10, -20, CANDY.cherry], [4, -26, CANDY.sky], [15, -17, CANDY.lime]].forEach(([dx, dy, color], i) => {
    const bx = x - 34 + dx + Math.sin(t * 1.6 + i) * 2, by = top + dy;
    ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x - 34, top + 3); ctx.lineTo(bx, by + 8); ctx.stroke(); ball(ctx, bx, by, 8, color, { line: 1.1 });
  });
  rrect(ctx, x - W, top, W * 2, foot - top, 11); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 2);
  rrect(ctx, x - W + 1.5, y - 7, W * 2 - 3, 6, 1); ctx.fillStyle = CANDY.cherry; ctx.fill();
  // Two windows, with friends in.
  [[-32, 'badger'], [32, 'bear']].forEach(([dx, who], i) => {
    rrect(ctx, x + dx - 13, top + 9, 26, 24, 5); ctx.fillStyle = mix(CANDY.sky, WHITE, 0.45); ctx.fill();
    ctx.save(); ctx.clip(); passenger(ctx, who, x + dx, top + 24 + Math.sin(t * 3 + i * 2) * 1.5); ctx.restore();
    rrect(ctx, x + dx - 13, top + 9, 26, 24, 5); outline(ctx, CANDY.lemon, 1.6);
  });
  // The door's wide open: that's where they get off.
  rrect(ctx, x - 15, top + 9, 30, foot - top - 6, 6); ctx.fillStyle = shade(CANDY.grape, 0.5); ctx.fill(); outline(ctx, CANDY.cherry, 2.2);
  passenger(ctx, 'ant', x, top + 24);
  rrect(ctx, x - 19, foot, 38, 7, 3); ctx.fillStyle = CANDY.bubblegum; ctx.fill(); outline(ctx, CANDY.bubblegum, 1.3);
  for (const d of [-1, 1]) ball(ctx, x + d * (W - 5), y + 7, 3.4, CANDY.cream, { line: 1 }); // (lights)
  rrect(ctx, x - 25, top - 9, 50, 16, 5); ctx.fillStyle = CANDY.licorice; ctx.fill();
  ctx.font = '800 12px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = CANDY.lemon; ctx.fillText('LUNCH!', x, top + 3.5);
}
/** The toys' way in: an arch made of building blocks. */
function blockArch(ctx, x, y) {
  shadow(ctx, x + 4, y + 20, 38, 11, 0.3);
  ctx.fillStyle = shade(CANDY.grape, 0.5); ctx.fillRect(x - 17, y - 22, 34, 42);
  const block = (bx, by, w, h, color) => { rrect(ctx, bx, by, w, h, 3); ctx.fillStyle = color; ctx.fill(); outline(ctx, color, 1.6); ctx.fillStyle = rgba(WHITE, 0.35); ctx.fillRect(bx + 3, by + 3, w - 8, 2.5); };
  [[CANDY.sky, CANDY.lemon, CANDY.lime], [CANDY.lime, CANDY.bubblegum, CANDY.sky]].forEach((side, i) => side.forEach((color, j) => block(x + (i ? 15 : -33), y + 6 - j * 15, 18, 15, color)));
  block(x - 36, y - 38, 72, 14, CANDY.cherry);
  ctx.beginPath(); ctx.moveTo(x - 16, y - 38); ctx.lineTo(x, y - 56); ctx.lineTo(x + 16, y - 38); ctx.closePath(); ctx.fillStyle = CANDY.tangerine; ctx.fill(); outline(ctx, CANDY.tangerine, 1.6);
}

/** Where they come from: true if it's drawn. hive: the beehive (scene.js). */
export function drawWayIn(ctx, s, h, t, hive) {
  if (s.level.everything) { // (a bit smaller, and over a bit, so it isn't cut off where the board fills the screen)
    ctx.save(); ctx.translate(Math.max(38, Math.min(s.W - 38, h.x)), h.y); ctx.scale(0.84, 0.84); partyBus(ctx, 0, 0, t); ctx.restore(); return true;
  }
  switch (s.level.theme) {
    case 'hive': hive(h); return true;
    case 'harbor': drawReefGate(ctx, h.x, h.y, t); return true;
    case 'bazaar': drawStraw(ctx, h.x, h.y, t); return true;
    case 'page': drawHole(ctx, h.x, h.y, t); return true;
    case 'night': drawGate(ctx, h.x, h.y, t); return true;
    case 'stage': drawStageDoor(ctx, h.x, h.y, t, s); return true;
    case 'blanket': drawTent(ctx, h.x, h.y, t); return true;
    case 'sky': cloud(ctx, h.x, h.y, 1.1); return true;
    case 'tabletop': blockArch(ctx, h.x, h.y); return true;
    default: return false;
  }
}
/** Where they're going: true if it's drawn. */
export function drawWayOut(ctx, s, t) {
  const L = s.level, b = s.basket;
  if (L.list) { L.list.forEach((q, i) => { const p = s.path.routes[i].points.at(-1); stall(ctx, p.x, p.y, q, s.swap.got[i], t); }); return true; }
  if (L.quieten) { for (const p of s.baskets) cot(ctx, p.x, p.y, t, s.phase === 'won'); return true; }
  if (!L.deliver) return false;
  if (L.theme === 'harbor') { drawBoat(ctx, b.x, b.y, t); glow(ctx, b.x, b.y, 46, CANDY.tangerine, t); for (let i = 0; i < Math.min(8, s.stolen); i++) egg(ctx, b.x - 21 + (i % 4) * 14, b.y - 2 - Math.floor(i / 4) * 11, 6); label(ctx, 'Warm dock', b.x - 6, b.y - 34, 14, CANDY.lemon); } else if (L.theme === 'sky') {
    ctx.lineCap = 'round'; [CANDY.cherry, CANDY.lemon, CANDY.mint, CANDY.sky].forEach((col, i) => { ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(b.x, b.y + 16, 42 - i * 6, Math.PI, 0); ctx.stroke(); }); cloud(ctx, b.x - 34, b.y + 16, 0.45); cloud(ctx, b.x + 34, b.y + 16, 0.45); sparkle(ctx, b.x, b.y - 32, 7, t, CANDY.lemon);
  } else drawToybox(ctx, b.x, b.y, t);
  return true;
}
function stall(ctx, x, y, q, got, t) {
  shadow(ctx, x + 3, y + 22, 28, 8, 0.28); rrect(ctx, x - 24, y - 4, 48, 24, 5); ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, 1.6);
  for (let i = 0; i < 5; i++) { rrect(ctx, x - 28 + i * 11.2, y - 24, 11.2, 14, 3); ctx.fillStyle = i % 2 ? WHITE : CANDY.strawberry; ctx.fill(); outline(ctx, CANDY.strawberry, 1); }
  ctx.font = '20px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = CANDY.licorice; ctx.fillText(q.icon, x, y + 15);
  label(ctx, got >= q.need ? 'Done! ✓' : `${got}/${q.need}`, x, y - 32 - Math.abs(Math.sin(t * 2)) * (got >= q.need ? 0 : 3), 16, got >= q.need ? CANDY.lime : CANDY.lemon);
}
function cot(ctx, x, y, t, asleep) {
  shadow(ctx, x + 3, y + 16, 24, 7, 0.3); rrect(ctx, x - 22, y - 4, 44, 20, 8); ctx.fillStyle = CANDY.bubblegum; ctx.fill(); outline(ctx, CANDY.bubblegum, 1.6); ball(ctx, x - 9, y - 6, 8, CANDY.grape, { line: 1.2 });
  ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; for (const d of [-12, -6]) { ctx.beginPath(); if (asleep) ctx.arc(x + d, y - 6, 2, 0, Math.PI); else ctx.arc(x + d, y - 6, 0.9, 0, TAU); ctx.stroke(); }
  label(ctx, asleep ? 'Zzz' : '!', x + 12, y - 16 - Math.abs(Math.sin(t * 2)) * 4, 15, CANDY.lemon);
}
function egg(ctx, x, y, r) { oval(ctx, x, y, r * 0.8, r, CANDY.cream, { line: 1 }); }
function glow(ctx, x, y, r, color, t) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, 0.5 + 0.1 * Math.sin(t * 3))); g.addColorStop(1, rgba(color, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }

/** On the ground: paint, warm spots, the wind, and the roosters' rings. */
export function drawSwapUnder(ctx, s, t) {
  for (const [i, q] of s.swap.puddles.entries()) { oval(ctx, q.x, q.y, 25, 17, CANDY.cherry, { glossy: false, line: 1.4 }); ball(ctx, q.x - 9, q.y + 2, 9, CANDY.lemon, { line: 0 }); ball(ctx, q.x + 9, q.y - 2, 9, CANDY.blueberry, { line: 0 }); if (s.phase === 'plan') label(ctx, 'Paint!', q.x, q.y - 24 - Math.sin(t * 3 + i) * 3, 15, CANDY.lemon); }
  for (const q of s.swap.spots) { glow(ctx, q.x, q.y, 38, CANDY.tangerine, t); rrect(ctx, q.x - 9, q.y - 9, 18, 17, 4); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.4); ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x + 11, q.y, 5, -1.4, 1.4); ctx.stroke(); ctx.strokeStyle = rgba(WHITE, 0.8); ctx.lineWidth = 2; for (const d of [-4, 3]) { ctx.beginPath(); ctx.moveTo(q.x + d, q.y - 13); ctx.quadraticCurveTo(q.x + d + 4 * Math.sin(t * 3 + d), q.y - 19, q.x + d, q.y - 25); ctx.stroke(); } }
  if (s.level.breeze) { const i = windPath(s), rt = s.path.routes[i]; ctx.strokeStyle = rgba(WHITE, 0.9); ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let d = 0; d < rt.length; d += 90) { const at = (d + t * 130) % rt.length, p = pointAt(s, at, i), q = pointAt(s, Math.min(rt.length, at + 30), i); for (const o of [-13, 0, 13]) { ctx.beginPath(); ctx.moveTo(p.x - p.dy * o, p.y + p.dx * o); ctx.lineTo(q.x - q.dy * o, q.y + q.dx * o); ctx.stroke(); } } }
  const left = crowIn(s); if (left != null) for (const tw of s.towers) if (tw.kind === 'rooster') { const k = 1 - left / s.level.crow, r = 106 * (1 + 0.12 * (tw.level - 1)); ctx.beginPath(); ctx.arc(tw.x, tw.y, r * Math.max(0.05, k), 0, TAU); ctx.fillStyle = rgba(left < 1.2 ? CANDY.cherry : CANDY.lemon, 0.12); ctx.fill(); ctx.strokeStyle = rgba(left < 1.2 ? CANDY.cherry : CANDY.lemon, 0.8); ctx.lineWidth = left < 1.2 ? 4 : 2; ctx.stroke(); }
}
/** Whoever's on patrol, to be drawn in among everybody else. */
export const swapThings = (ctx, s, t, drawAnt) => s.swap.patrols.map((q) => {
  const p = pointAt(s, q.d, q.route ?? 0), r = ANTS[q.kind].r, off = q.stun > 0 ? 34 : 0, x = p.x - p.dy * off, y = p.y + p.dx * off - off * 0.3;
  return { y, draw: () => { drawAnt(ctx, x, y, Math.atan2(p.dy * q.dir, p.dx * q.dir), r, q.kind, t, { id: q.id }); if (q.stun > 0) label(ctx, q.does === 'hollow' ? 'Sweep, sweep' : 'Whoops!', x, y - r - 10, 14, CANDY.sky); } };
});
/** On top: keys, chills, shivers, and what the trick's doing. */
export function drawSwapOver(ctx, s, t) {
  const L = s.level, on = trickOn(s);
  for (const a of s.ants) {
    const p = antAt(s, a), r = ANTS[a.kind].r;
    if (a.key != null) { const k = a.key / L.keys.secs; if (L.keys.slow) { if (k < 0.5) label(ctx, a.key ? 'Brrr' : '🥶', p.x, p.y - r - 10, a.key ? 12 : 16, CANDY.sky); } else { ctx.save(); ctx.translate(p.x, p.y - r - 8); ctx.rotate(a.key ? t * 8 * k : 0.6); tube(ctx, () => { ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); }, k > 0.35 ? CANDY.gold : CANDY.cherry, 4); ctx.restore(); if (!a.key) label(ctx, 'Click.', p.x, p.y - r - 14, 12, CANDY.cherry); } }
    if (a.still > 0) label(ctx, 'Stuck!', p.x, p.y - r - 10, 12, CANDY.sky);
    if (on === 'hide') { ctx.strokeStyle = rgba(WHITE, 0.85); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y - 8, r + 7 + Math.sin(t * 8) * 2, 0, TAU); ctx.stroke(); } else if (on === 'tiptoe') label(ctx, 'shh', p.x, p.y - r - 8, 11, CANDY.cream);
    if (L.deliver && L.theme === 'harbor') egg(ctx, p.x, p.y - r * 0.6 - (on === 'hide' ? 8 : 0), 6);
  }
  for (const tw of s.towers) {
    if (tw.quiet) label(ctx, 'Zzz', tw.x + 8, tw.y - 30 - Math.abs(Math.sin(t * 1.5 + tw.id)) * 4, 15, CANDY.sky);
    else if (on === 'hush') label(ctx, L.theme === 'stage' ? '...' : 'Ooooh!', tw.x, tw.y - 32, 13, CANDY.cream);
    else if (L.quieten && tw.hushed > 0) { rrect(ctx, tw.x - 18, tw.y + 24, 36, 6, 3); ctx.fillStyle = rgba(CANDY.licorice, 0.5); ctx.fill(); rrect(ctx, tw.x - 17, tw.y + 25, 34 * Math.min(1, tw.hushed / L.quieten.need), 4, 2); ctx.fillStyle = CANDY.sky; ctx.fill(); }
  }
}
/** What drawAnt needs to know about somebody on one of these boards. */
export const plainOpts = (s, a) => ({ id: a.id, painted: a.blank ? undefined : a.painted ?? ['r', 'y', 'b'][a.id % 3], hollow: Boolean(a.blank), had: a.blank ? '' : 'ryb', lift: ANTS[a.kind].wings ? (trickOn(s) === 'hide' ? 1.6 : 0.8) : 0 });
export const tintOf = (tint) => CANDY[tint] ?? CANDY.strawberry;
