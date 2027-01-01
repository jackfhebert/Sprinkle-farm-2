// The sneaking levels (Into the Anthill and the ones under it), drawn: the anthill cut open so you see inside,
// the ants with their little headlamps, the sleeping Queen, and the farmer.
import * as N from './nest.js';
import * as A from './nestart.js';
import * as D from './nestdeep.js';
import * as G from './nestnight.js';
import * as K from './nestsky.js';
import * as V from './nestsea.js';
import * as Wet from './nestwet.js';
import * as Y from './nesttoy.js';
import * as Z from './nestfizz.js';
import * as I from './nestpaper.js';
import * as U from './nestdream.js';
import * as O from './nestcloud.js';
import * as M from './nestsong.js';
import * as P from './nestparty.js';
import * as Den from './nestden.js';
import * as Show from './showart.js';
import * as Hot from './hotart.js';
import { standingAnt } from './under.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, gloss, hash, litFill, mix, outline, oval, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';
import { drawFarmer } from '../art/characters.js';

const TAU = Math.PI * 2;
const COLORS = [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.lime, CANDY.bubblegum, CANDY.blueberry, CANDY.strawberry];
const HOLE = /* what you hide in */ (ctx, m, x, y, i, front) => (P.outdoors(m) ? P.hideout(ctx, m, x, y, i) : m.music ? M.hideout(ctx, m.look, x, y, i) : m.air ? O.hideout(ctx, m.look, x, y, i, front) : m.nap ? U.hideout(ctx, m.look, x, y, i, front) : m.ink ? I.hideout(ctx, m.look, x, y, i, front) : m.drop ? Z.hideout(ctx, m.look, x, y, i, front) : m.toy ? Y.hideout(ctx, m.look, x, y, i, front) : m.wet ? V.hideout(ctx, m.look, x, y, i, front) : m.night ? G.hideout(ctx, m.look, x, y, i, front) : mushroom(ctx, x, y, i, front));
const DOOR = { pink: CANDY.strawberry, blue: CANDY.blueberry, amber: CANDY.tangerine, gold: CANDY.gold };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const T = 48; // drawing units to a tile; the camera scales them to the screen

/** One of the ten big candies: every one's a different sweet colour, wrapped. */
export function bigCandy(ctx, x, y, r, i, t = 0) {
  const c = COLORS[i % COLORS.length];
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + i) * 0.12);
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * r * 0.8, 0); ctx.lineTo(d * r * 1.75, -r * 0.62); ctx.lineTo(d * r * 1.5, 0); ctx.lineTo(d * r * 1.75, r * 0.62); ctx.closePath(); ctx.fillStyle = shade(c, -0.25); ctx.fill(); outline(ctx, c, 1.3); }
  ball(ctx, 0, 0, r, c, { line: 1.6 });
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, TAU); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = r * 0.24;
  for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(k * r * 0.85 - r * 0.5, 0, r * 1.2, -0.9, 0.9); ctx.stroke(); }
  ctx.restore(); gloss(ctx, -r * 0.3, -r * 0.35, r * 0.5, 0.8);
  ctx.restore();
}
export function bigKey(ctx, x, y, kind, k = 1) {
  const c = DOOR[kind];
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineCap = 'round';
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(15, 0); ctx.moveTo(10, 0); ctx.lineTo(10, 6); ctx.moveTo(15, 0); ctx.lineTo(15, 7); }, c, 4);
  tube(ctx, () => { ctx.beginPath(); ctx.arc(-9, 0, 6.5, 0, TAU); }, c, 4);
  ctx.restore();
}

function mushroom(ctx, x, y, i, front) {
  const c = [CANDY.cherry, CANDY.blueberry, CANDY.tangerine, CANDY.grape][i % 4];
  if (!front) shadow(ctx, x, y - 1, 34, 7, 0.3);
  // (a wide stalk, so there's room behind it)
  ctx.beginPath(); ctx.moveTo(x - 17, y); ctx.quadraticCurveTo(x - 13, y - 26, x - 15, y - 42); ctx.lineTo(x + 15, y - 42); ctx.quadraticCurveTo(x + 13, y - 26, x + 17, y); ctx.closePath();
  ctx.fillStyle = litFill(ctx, x - 4, y - 24, 26, CANDY.cream); ctx.fill(); outline(ctx, CANDY.cream, 1.6);
  ctx.beginPath(); ctx.moveTo(x - 38, y - 36); ctx.bezierCurveTo(x - 34, y - 84, x + 34, y - 84, x + 38, y - 36); ctx.quadraticCurveTo(x, y - 26, x - 38, y - 36); ctx.closePath();
  ctx.fillStyle = litFill(ctx, x - 8, y - 58, 40, c); ctx.fill(); outline(ctx, c, 1.8);
  for (const [dx, dy, r] of [[-18, -48, 5.5], [2, -60, 6.5], [20, -46, 4.5], [-4, -42, 3.6]]) ball(ctx, x + dx, y + dy, r, '#ffffff', { glossy: false, line: 0.6 });
}
function lantern(ctx, x, y, t, lit) {
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.quadraticCurveTo(x, y - 60, x + 12, y - 58); }, CANDY.cherry, 5);
  ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.stroke(); ctx.restore();
  const gx = x + 13, gy = y - 47 + Math.sin(t * 2 + x) * 1;
  if (lit) { const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 90); g.addColorStop(0, rgba(CANDY.lemon, 0.55)); g.addColorStop(1, rgba(CANDY.lemon, 0)); ctx.fillStyle = g; ctx.fillRect(gx - 90, gy - 90, 180, 180); }
  ball(ctx, gx, gy, 9, lit ? CANDY.lemon : EARTH.stone, { line: 1.3 });
  if (lit) { ctx.fillStyle = CANDY.licorice; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(gx + d * 3, gy - 1, 1.1, 0, TAU); ctx.fill(); } ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(gx, gy + 1.4, 2.4, 0.3, Math.PI - 0.3); ctx.stroke(); }
}
/** Bubbles going up a fizz vent (or the way out). */
function fizz(ctx, x, y, high, t, color, busy = 1) {
  const g = ctx.createLinearGradient(0, y - high, 0, y); g.addColorStop(0, rgba(color, 0)); g.addColorStop(1, rgba(color, 0.42));
  ctx.fillStyle = g; ctx.fillRect(x - 20, y - high, 40, high);
  for (let i = 0; i < 14 * busy; i++) { const k = (hash(i, 3) + t * (0.35 + hash(i, 4) * 0.3)) % 1; ctx.globalAlpha = Math.min(1, (1 - k) * 2) * 0.85; ball(ctx, x + Math.sin(t * 3 + i * 2) * 12 + (hash(i, 5) - 0.5) * 12, y - k * high, 2.5 + hash(i, 6) * 4, color, { line: 0.8 }); }
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.ellipse(x, y, 25, 7, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = EARTH.soilLight; ctx.fill(); outline(ctx, EARTH.soilLight, 1.5);
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y - 4, 16, 3.4, 0, 0, TAU); ctx.fill();
}

/** An ant as big as the farmer. */
function giantAnt(ctx, s, a, t) {
  const x = a.x * T, y = a.y * T, asleep = a.st === 'sleep', dizzy = a.st === 'dizzy', kind = a.kind === 'guard' ? 'soldier' : a.kind === 'sleeper' ? 'jelly' : a.kind === 'teacher' ? 'worker' : a.kind;
  const moving = a.st === 'walk' || a.st === 'seek' || a.st === 'chase';
  ctx.save(); ctx.translate(x, y);
  if (asleep) ctx.scale(1.04, 0.95 + Math.sin(t * 1.6 + a.id) * 0.025);
  if (s.map.music) M.watcher(ctx, a, t, s); else if (s.map.air) O.watcher(ctx, a, t); else if (s.map.nap) U.watcher(ctx, a, t); else if (s.map.ink) I.watcher(ctx, a, t); else if (s.map.drop) Z.watcher(ctx, a, t); else if (s.map.toy) Y.watcher(ctx, a, t, s.map.look); else if (s.map.wet) V.watcher(ctx, a, t, s.map.look); else if (s.map.night) G.watcher(ctx, a, t, s.map.look); else if (s.map.bees) K.bigBee(ctx, a, t, s.map.choir && N.loud(s)); else standingAnt(ctx, 17.5, kind, moving ? a.gait / 14 * 2.6 : asleep ? 0.02 * Math.sin(t + a.id) : t * 0.12 + a.id, { hx: a.dir * 0.95, hy: 0, hit: dizzy || a.st === 'gummed', id: a.id });
  const k = 17.5 / 11, ex = a.dir * 0.95 * 3.4 * k, ey = -29.5 * k;
  if (asleep) {
    const c = s.map.bees ? CANDY.lemon : CANDY.lime;
    if (!s.map.night && !s.map.wet) for (const d of [-1, 1]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ex + d * 2.8 * k, ey, 3.1 * k, 0, TAU); ctx.fill(); ctx.strokeStyle = shade(c, 0.65); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(ex + d * 2.8 * k, ey - 1, 2.2 * k, 0.35, Math.PI - 0.35); ctx.stroke(); }
    // A stripy nightcap.
    if (s.map.drop) ctx.translate(a.dir * 24, 2);
    if (s.map.ink) ctx.translate(a.dir * 23, 12); if (s.map.nap || s.map.air) { ctx.translate(a.dir * 15, s.map.air ? 6 : 13); ctx.scale(0.8, 0.8); }
    ctx.beginPath(); ctx.moveTo(-12, -53); ctx.quadraticCurveTo(0, -78, 24 * -a.dir, -52); ctx.quadraticCurveTo(4, -60, 13, -53); ctx.quadraticCurveTo(0, -58, -12, -53); ctx.closePath(); ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, CANDY.sky, 1.3); ball(ctx, -24 * a.dir, -50, 4, '#ffffff', { line: 0.9 });
    ctx.fillStyle = CANDY.cream; ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 3; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const z = (t * 0.45 + i / 3 + a.id * 0.21) % 1; ctx.globalAlpha = Math.sin(z * Math.PI); ctx.font = `800 ${10 + z * 12}px "Baloo 2",system-ui,sans-serif`; ctx.strokeText('z', a.dir * 22 + Math.sin(z * 6) * 5, -58 - z * 34); ctx.fillText('z', a.dir * 22 + Math.sin(z * 6) * 5, -58 - z * 34); }
    ctx.globalAlpha = 1;
  } else if (a.kind === 'worker' && !s.map.night && !s.map.wet) { // a miner's lamp on a strap
    ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(a.dir * 1.4 * k, -29 * k, 7.6 * k, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ball(ctx, a.dir * 7 * k, -34 * k, 3.6, CANDY.lemon, { line: 1 });
  }
  if (a.kind === 'teacher') A.teacherKit(ctx, k, a.dir, t);
  if (a.st === 'gummed') D.gummed(ctx, a.t, t);
  if (dizzy) for (let i = 0; i < 4; i++) { const w = t * 4 + i * TAU / 4; sparkle(ctx, Math.cos(w) * 24, -66 + Math.sin(w) * 6, 6, 0.5, SPRINKLES[i]); }
  const mark = a.st === 'chase' ? '!' : a.st === 'huh' || a.st === 'seek' ? '?' : a.see > 0.05 ? '…' : '';
  if (mark) {
    const by = -92 + Math.sin(t * 9) * 2, c = mark === '!' ? CANDY.cherry : mark === '?' ? CANDY.sky : CANDY.lemon;
    ball(ctx, 0, by, 13, '#ffffff', { glossy: false, line: 1.4 }); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-4, by + 11); ctx.lineTo(4, by + 11); ctx.lineTo(0, by + 20); ctx.fill();
    if (mark === '…') { ctx.strokeStyle = CANDY.tangerine; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, by, 9, -Math.PI / 2, -Math.PI / 2 + TAU * a.see); ctx.stroke(); } else { ctx.font = '800 20px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = shade(c, 0.15); ctx.fillText(mark, 0, by + 7); }
  }
  ctx.restore();
}
/** What it can see: the light of its lamp. */
function beam(ctx, s, a) {
  if (a.still || a.st === 'sleep' || ['dizzy', 'gummed', 'dance'].includes(a.st)) return;
  const far = N.sightline(s, a) * T, x = a.x * T + a.dir * 10, y = (a.y - 1.1) * T, hot = a.st === 'chase';
  const c = hot ? CANDY.cherry : a.kind === 'teacher' ? CANDY.grape : CANDY.lemon, g = ctx.createLinearGradient(x, 0, x + a.dir * far, 0);
  g.addColorStop(0, rgba(c, 0.5)); g.addColorStop(1, rgba(c, far < N.sight(s) * T ? 0.16 : 0.03));
  const wide = far / (N.sight(s) * T);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + a.dir * far, y - 5 - 30 * wide); ctx.lineTo(x + a.dir * far, Math.min(a.y * T, y + 5 + 50 * wide)); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill();
}

function queen(ctx, s, t) {
  const q = s.queen, x = q.x * T, y = q.y * T, c = CANDY.grape, open = q.awake > 0, looks = q.awake > 0 && q.awake < N.QUEEN_LOOK, puff = 1 + Math.sin(t * 1.3) * 0.02;
  shadow(ctx, x, y - 2, 170, 14, 0.35);
  // The cushion, the big stripy tummy, the middle, and her head on a pillow.
  ctx.beginPath(); ctx.moveTo(x - 168, y); ctx.bezierCurveTo(x - 190, y - 46, x - 130, y - 34, x, y - 36); ctx.bezierCurveTo(x + 130, y - 34, x + 190, y - 46, x + 168, y); ctx.closePath(); ctx.fillStyle = litFill(ctx, x - 30, y - 30, 150, CANDY.strawberry); ctx.fill(); outline(ctx, CANDY.strawberry, 2);
  ctx.setLineDash([7, 7]); ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x - 150, y - 12); ctx.quadraticCurveTo(x, y - 24, x + 150, y - 12); ctx.stroke(); ctx.setLineDash([]);
  for (const d of [-1, 1]) ball(ctx, x + d * 170, y - 24, 7, CANDY.gold, { line: 1.2 });
  ctx.save(); ctx.translate(x + 58, y - 34); ctx.scale(puff, puff);
  oval(ctx, 0, -46, 92, 50, c, { line: 2.2 });
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, -46, 91, 49, 0, 0, TAU); ctx.clip(); ctx.strokeStyle = rgba(CANDY.lemon, 0.75); ctx.lineWidth = 11; for (const dx of [-40, 0, 40]) { ctx.beginPath(); ctx.ellipse(dx, -46, 14, 60, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); } ctx.restore();
  ctx.restore();
  ball(ctx, x - 44, y - 66, 28, c, { line: 2 });
  const hy = y - (open ? 104 : 78) , hx = x - 96;
  ctx.strokeStyle = shade(c, 0.35); ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const d of [0, 1]) { ctx.beginPath(); ctx.moveTo(x - 54 + d * 22, y - 52); ctx.quadraticCurveTo(x - 70 + d * 30, y - 34, x - 84 + d * 34, y - 34); ctx.stroke(); }
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + d * 12, hy - 34); ctx.quadraticCurveTo(hx + d * 18, hy - 66, hx + d * 34 + Math.sin(t * 2 + d) * 4, hy - 66); ctx.stroke(); ball(ctx, hx + d * 34 + Math.sin(t * 2 + d) * 4, hy - 66, 5.5, CANDY.lemon, { line: 1 }); }
  ball(ctx, hx, hy, 40, c, { line: 2.2 });
  ctx.beginPath(); ctx.moveTo(hx - 24, hy - 30); for (const [dx, dy] of [[-28, -58], [-13, -44], [0, -64], [13, -44], [28, -58], [24, -30]]) ctx.lineTo(hx + dx, hy + dy); ctx.quadraticCurveTo(hx, hy - 38, hx - 24, hy - 30); ctx.closePath(); ctx.fillStyle = litFill(ctx, hx - 6, hy - 48, 26, CANDY.gold); ctx.fill(); outline(ctx, CANDY.gold, 1.6); ball(ctx, hx, hy - 42, 4.5, CANDY.cherry, { line: 0.9 });
  for (const d of [-1, 1]) {
    const ex = hx + d * 15, ey = hy + 2;
    if (open) { const wide = looks ? 11 : 6; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, ey, 10, wide, 0, 0, TAU); ctx.fill(); outline(ctx, '#ffffff', 1.2); const dx = Math.max(-4, Math.min(4, (s.me.x - q.x) * 1.4)); ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.arc(ex + dx, ey, Math.min(5, wide * 0.7), 0, TAU); ctx.fill(); } else { ctx.strokeStyle = shade(c, 0.65); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex, ey - 3, 8, 0.3, Math.PI - 0.3); ctx.stroke(); for (const l of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.moveTo(ex + Math.sin(l) * 8, ey - 3 + Math.cos(l) * 8); ctx.lineTo(ex + Math.sin(l) * 12, ey - 3 + Math.cos(l) * 12); ctx.stroke(); } }
    ctx.fillStyle = rgba(CANDY.strawberry, 0.45); ctx.beginPath(); ctx.ellipse(hx + d * 25, hy + 14, 7, 4.5, 0, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = shade(c, 0.65); ctx.lineWidth = 3; ctx.beginPath(); if (open) ctx.ellipse(hx, hy + 19, 5, 6, 0, 0, TAU); else ctx.arc(hx, hy + 14, 6, 0.3, Math.PI - 0.3); ctx.stroke();
  // Zzz, or how close she is to waking.
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  if (!open) for (let i = 0; i < 3; i++) { const z = (t * 0.32 + i / 3) % 1; ctx.globalAlpha = Math.sin(z * Math.PI); ctx.font = `800 ${20 + z * 26}px "Baloo 2",system-ui,sans-serif`; ctx.fillStyle = CANDY.cream; ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 5; const zx = hx - 34 + Math.sin(z * 6) * 10, zy = hy - 60 - z * 80; ctx.strokeText('Z', zx, zy); ctx.fillText('Z', zx, zy); }
  ctx.globalAlpha = 1;
  if (!open && q.stir > 0.02) { rrect(ctx, hx - 42, hy - 98, 84, 14, 7); ctx.fillStyle = rgba(CANDY.licorice, 0.75); ctx.fill(); rrect(ctx, hx - 39, hy - 95, 78 * q.stir, 8, 4); ctx.fillStyle = q.stir > 0.6 ? CANDY.cherry : CANDY.lemon; ctx.fill(); }
  if (open) { const words = looks ? 'WHO\'S THERE?' : 'Hmm?'; ctx.font = '800 26px "Baloo 2",system-ui,sans-serif'; const w = ctx.measureText(words).width + 26; rrect(ctx, hx - w / 2, hy - 122, w, 38, 18); ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.grape, 1.6); ctx.fillStyle = looks ? CANDY.berryRed : EARTH.soilDark; ctx.fillText(words, hx, hy - 94); }
}

function farmer(ctx, s, t) {
  const p = s.me, x = p.x * T, y = p.y * T, out = s.phase !== 'play';
  if (s.map.rods) O.frizz(ctx, p, t);
  ctx.save(); ctx.translate(x, y);
  if (p.size) { const k = Z.sizeOf(p); ctx.scale(k, k); }
  if (p.slide) { ctx.translate(0, -4); ctx.rotate(p.dir * 0.35 + Math.sin(t * 9) * 0.06); ctx.scale(1, 0.86); drawFarmer(ctx, 0, 0, 1.16, t, { dir: p.dir, action: 0.6 }); ctx.restore(); return; }
  if (p.tube) { ctx.scale(0.5, 0.5); drawFarmer(ctx, 0, 34, 1.16, t, { dir: p.dir, action: 0.5 }); ctx.restore(); return; }
  if (p.glide) (s.map.zips || s.map.nap ? G.canopy : K.gliderWings)(ctx, t, p.dir);
  if (p.safe > 0 && !p.bubble && Math.sin(t * 22) > 0.4) ctx.globalAlpha = 0.55;
  const running = p.ground && Math.abs(p.vx) > 0.5, S = 1.16;
  if (out && s.map.pieces) drawFarmer(ctx, 0, 0, S, t, { dir: 1, hop: s.outT > 4.6 ? Math.abs(Math.sin(t * 5)) : 0, action: s.outT > 4.6 ? 0.6 : 0.3 });
  else if (p.bubble || out) {
    if (out) { for (let i = 0; i < 12; i++) ball(ctx, Math.sin(i * 7 + t * 5) * 18, 10 + i * 14, 6 + hash(i, 1) * 6, CANDY.mint, { line: 1 }); }
    drawFarmer(ctx, 0, p.bubble ? -4 : 0, S * (p.bubble ? 0.9 : 1), t, { dir: p.dir, hop: 0, action: out ? 0.5 : 0 });
    if (p.bubble) { ctx.fillStyle = rgba(CANDY.bubblegum, 0.32); ctx.beginPath(); ctx.arc(0, -34, 50, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(CANDY.strawberry, 0.8); ctx.lineWidth = 2.5; ctx.stroke(); gloss(ctx, -18, -56, 20, 0.7); }
  } else if (p.cling) { ctx.translate(p.cling * 4, 0); ctx.rotate(p.cling * 0.1); drawFarmer(ctx, 0, 0, S, t, { dir: p.cling, action: 0.6, step: 1.1 }); } else if (p.faint) { ctx.translate(p.dir * -30, -9); ctx.rotate(p.dir * Math.PI / 2); drawFarmer(ctx, 0, 0, S, t * 0.2, { dir: p.dir }); } else if (p.cart != null) { if (p.low) ctx.scale(1.05, 0.62); drawFarmer(ctx, 0, 0, S, t, { dir: p.dir, action: 0.4 }); } else if (p.hang) { ctx.translate(p.hang.side * 5, 0); ctx.rotate(p.hang.t ? p.hang.side * 0.12 : Math.sin(t * 5) * 0.05); drawFarmer(ctx, 0, 0, S, t, { dir: p.hang.side, action: 0.7, step: p.hang.t ? t * 14 : null });
  } else if (p.swim) { ctx.translate(0, -32); ctx.rotate(p.dir * Math.max(-0.5, Math.min(1.5, 0.35 + Math.abs(p.vx) * 0.24 + p.vy * 0.16))); ctx.translate(0, 32); drawFarmer(ctx, 0, 0, S * 0.96, t, { dir: p.dir, step: p.gait * 1.4, action: 0.45 }); if (s.map.wet) { ctx.scale(p.dir, 1); V.snorkel(ctx); }
  } else if (p.low) { ctx.scale(1.1, 0.56); drawFarmer(ctx, 0, 0, S, t, { dir: p.dir, step: running ? p.gait * 1.6 : null }); } else if (p.pogo) {
    const sq = p.vy < -9 ? 6 : 0;
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(p.dir * 6, 0); ctx.lineTo(p.dir * 6, -56); ctx.quadraticCurveTo(p.dir * 6, -66, p.dir * 16, -64); }, CANDY.cherry, 5.5);
    ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(p.dir * 6, -4); ctx.lineTo(p.dir * 6, -56); ctx.stroke(); ctx.restore();
    if (s.map.cards) { ctx.save(); ctx.translate(p.dir * 6, 0); ctx.scale(1, 0.4); ball(ctx, 0, 0, 17, CANDY.gold, { line: 2.4 }); ctx.restore(); } // (a brass button for a foot)
    ctx.strokeStyle = EARTH.stone; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 5; i++) ctx.lineTo(p.dir * 6 + (i % 2 ? 6 : -6), -2 - i * (2.4 + sq / 5)); ctx.stroke();
    drawFarmer(ctx, 0, -11 - sq, S * 0.96, t, { dir: p.dir, action: 0.5 });
  } else if (p.rope) drawFarmer(ctx, 0, 0, S, t * 0.2, { dir: Math.sin(p.gait) > 0 ? 1 : -1, action: 0.6, step: p.gait });
  else if (!p.ground) drawFarmer(ctx, 0, 0, S, t, { dir: p.dir, step: 1.1, action: p.vy < 0 ? 0.5 : 0.2 });
  else drawFarmer(ctx, 0, 0, S, t, { dir: p.dir, step: running ? p.gait : null });
  if (p.dressed && s.map.costume === 'star') M.starry(ctx, p);
  else if (p.dressed && s.map.costume === 'mask') K.mask(ctx, p, t);
  else if (p.dressed && s.map.costume === 'clown') Show.clown(ctx, p, t);
  else if (p.dressed && s.map.costume === 'barrel') V.inBarrel(ctx, p);
  else if (p.dressed) A.costume(ctx, p, t, s.map.costume); // (squashed with him when he ducks)
  ctx.restore();
}

/** The cut-open earth: every room as one joined-up hollow. */
function caves(ctx, m, grow, found = []) {
  ctx.beginPath();
  for (const [x, y, w, h] of m.rooms) { const side = h <= 3 ? 14 : 0; rrectAdd(ctx, x * T - grow - side, y * T - grow, w * T + grow * 2 + side * 2, h * T + grow * 2, h < 2 ? 8 : 20 + grow); }
  (m.secrets ?? []).forEach(({ wall, room }, i) => { if (found[i]) for (const [x, y, w, h] of [wall, room]) ctx.rect(x * T - grow - 4, y * T - grow, w * T + grow * 2 + 8, h * T + grow * 2); });
  for (const [x, top, bottom] of m.ropes) ctx.rect(x * T - grow, (top - 0.4) * T, T + grow * 2, (bottom - top) * T);
}
function rrectAdd(ctx, x, y, w, h, r) { ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - 6); ctx.quadraticCurveTo(x + w, y + h, x + w - 6, y + h); ctx.lineTo(x + 6, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - 6); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }

/** Things on the walls and floors that make Into the Anthill a home. */
function hillWalls(ctx, t, seesX) {
  ctx.textAlign = 'center';
  // Daylight at the front door.
  const g = ctx.createLinearGradient(2 * T, 0, 8 * T, 0); g.addColorStop(0, rgba(CANDY.lemon, 0.5)); g.addColorStop(1, rgba(CANDY.lemon, 0)); ctx.fillStyle = g; ctx.fillRect(2 * T, 3 * T, 6 * T, 5 * T);
  const arch = (x, y, c, w = 34, h = 74) => { ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w, y - h + w); ctx.arc(x, y - h + w, w, Math.PI, 0); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); outline(ctx, EARTH.soilLight, 3); };
  arch(3.1 * T, 8 * T, CANDY.sky, 30, 92); ctx.fillStyle = EARTH.grass; ctx.fillRect(2.52 * T, 7.7 * T, 1.16 * T, 0.3 * T);
  // Picture frames: Mum, Dad, the Queen.
  for (const [x, y, k] of [[21.5, 6, 'worker'], [31.5, 5, 'queen'], [36, 16.3, 'jelly'], [60, 26.4, 'soldier'], [48, 26.4, 'worker'], [6.8, 18.2, 'runner']]) {
    if (!seesX(x)) continue;
    rrect(ctx, x * T - 21, y * T - 24, 42, 48, 5); ctx.fillStyle = CANDY.vanilla; ctx.fill(); outline(ctx, CANDY.gold, 3.5);
    ctx.save(); ctx.beginPath(); ctx.rect(x * T - 18, y * T - 21, 36, 42); ctx.clip(); ctx.translate(x * T, y * T + 26); standingAnt(ctx, 10.5, k, 0, { hx: 0.4, hy: 0 }); ctx.restore();
  }
  // Bunk beds in the nursery, jars in the pantry, a workbench of helmets in the guard room.
  for (const x of [21, 26, 37]) if (seesX(x)) { rrect(ctx, x * T - 46, 20 * T - 15, 92, 15, 6); ctx.fillStyle = CANDY.bubblegum; ctx.fill(); outline(ctx, CANDY.bubblegum, 1.5); oval(ctx, x * T - 34, 20 * T - 19, 15, 7, '#ffffff', { glossy: false, line: 1.1 }); }
  if (seesX(23)) { rrect(ctx, 23 * T - 46, 8 * T - 13, 92, 13, 6); ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 1.5); }
  for (let i = 0; i < 9; i++) { const x = 48 + i * 1.9, h = 26 + hash(i, 8) * 18; if (!seesX(x)) continue; const c = COLORS[(i * 3) % 10]; ctx.globalAlpha = 0.75; rrect(ctx, x * T - 15, 12 * T - h, 30, h, 6); ctx.fillStyle = rgba('#ffffff', 0.25); ctx.fill(); for (let j = 0; j < 6; j++) ball(ctx, x * T - 8 + (j % 3) * 8, 12 * T - 7 - Math.floor(j / 3) * 9, 4.4, c, { glossy: false, line: 0.6 }); outline(ctx, EARTH.stone, 1.2); rrect(ctx, x * T - 13, 12 * T - h - 6, 26, 7, 3); ctx.fillStyle = EARTH.bark; ctx.fill(); ctx.globalAlpha = 1; }
  for (let i = 0; i < 9; i++) { const x = 48.7 + i * 2.1, h = 12 + hash(i, 9) * 14; if (seesX(x)) { tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x * T, 22 * T); ctx.lineTo(x * T, 22 * T - h); }, CANDY.cream, 5); oval(ctx, x * T, 22 * T - h, 10, 6, COLORS[(i * 7) % 10], { line: 1 }); } }
  // Banners in the Queen's Hall.
  for (const x of [11, 16.5, 23.5, 32]) if (seesX(x)) { ctx.beginPath(); ctx.moveTo(x * T - 20, 24 * T); ctx.lineTo(x * T + 20, 24 * T); ctx.lineTo(x * T + 20, 26 * T); ctx.lineTo(x * T, 25.6 * T); ctx.lineTo(x * T - 20, 26 * T); ctx.closePath(); ctx.fillStyle = CANDY.grape; ctx.fill(); outline(ctx, CANDY.grape, 1.6); ball(ctx, x * T, 24.8 * T, 8, CANDY.gold, { line: 1.1 }); }
}
const DECO = { hill: hillWalls, school: A.schoolWalls, mine: A.mineWalls, caves: D.caveWalls, factory: D.factoryWalls, palace: D.palaceWalls, ...K.DECO, ...G.DECO, ...V.DECO, ...Y.DECO, ...Z.DECO, ...I.DECO, ...U.DECO, ...O.DECO, ...M.DECO, ...P.DECO, ...Den.DECO };
const WALLS = { ...A.WALLS, ...K.WALLS, ...G.WALLS, ...V.WALLS, ...Y.WALLS, ...Z.WALLS, ...I.WALLS, ...U.WALLS, ...O.WALLS, ...M.WALLS, ...P.WALLS, ...Den.WALLS };
/** Is this in a hidden room you haven't found yet? */
const hidden = (s, x, y) => N.tileAt(s, x, y) === ',' && s.map.secrets.some(({ wall, room }, i) => !s.secrets[i] && [wall, room].some(([rx, ry, w, h]) => x >= rx && x < rx + w && y >= ry && y < ry + h));
function outSign(ctx, m) {
  ctx.textAlign = 'center';
  // A sign by the way out.
  const cx = (m.chute.x + 0.5) * T, cy = m.chute.y * T; rrect(ctx, cx - 30, cy - 128, 60, 28, 7); ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 1.6); ctx.font = '800 20px "Baloo 2",system-ui,sans-serif'; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = shade(CANDY.mint, 0.5); ctx.lineWidth = 3; ctx.strokeText('OUT', cx, cy - 107); ctx.fillText('OUT', cx, cy - 107);
}

const HELLO = ['Hi, new ant!', 'Hello!', 'Nice feelers!', 'Left, right!', 'Six legs?', 'Hi hi!'];

export function createNestScene() {
  const cam = { x: 0, y: 0, ready: false }, bits = [];
  let rings = [], talks = [], said = 0;
  const squash = [], tail = [];
  let reading = 0, lastSign = null;
  const scene = {
    cam,
    babies: 0, // how many you've brought home, for the party
    letters: false, // you've seen the poster of ant writing
    hexes: false, // and the one of bee writing
    reset() { cam.ready = false; bits.length = 0; rings = []; talks = []; tail.length = 0; },
    /** Little bursts for what just happened. */
    show(e, s) {
      const burst = (x, y, n, colors) => { for (let i = 0; i < n; i++) bits.push({ x: x * T, y: (y - 0.6) * T, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, t: 0.8, c: colors[i % colors.length] }); };
      if (e.type === 'candy') burst(e.x, e.y, 22, [COLORS[e.id % 10], '#ffffff', CANDY.lemon]);
      if (e.type === 'key' || e.type === 'door') burst(e.x ?? s.me.x, e.y ?? s.me.y, 14, [DOOR[e.kind], '#ffffff']);
      if (e.type === 'cube') burst(e.x, e.y, 4, ['#ffffff']);
      if (e.type === 'dressed' || e.type === 'undressed') burst(s.me.x, s.me.y, 12, [CANDY.cookie, CANDY.peanut, CANDY.chocolate]);
      if (e.type === 'lever') burst(e.x, e.y - 0.6, 10, [e.kind === 'red' ? CANDY.cherry : CANDY.lime, '#ffffff']);
      if (e.type === 'chandelier') { burst(e.x, e.y, 26, SPRINKLES); talks.push({ x: e.x, y: e.y - 1, t: 0, text: 'Who did THAT?' }); }
      if (e.type === 'faint') talks.push({ x: s.me.x, y: s.me.y, t: 0, text: 'Bleurgh!' });
      if (e.type === 'getUp') talks.push({ x: s.me.x, y: s.me.y, t: 0, text: 'Ta-da!' });
      if (e.type === 'smash') burst(e.x, e.y, 26, [CANDY.tangerine, EARTH.stone, CANDY.gold]);
      if (e.type === 'hello') talks.push({ x: e.x, y: e.y, t: 0, text: s.map.costume === 'barrel' ? ['Was that barrel there?', 'Hmm. Fish.', 'Morning, barrel'][said++ % 3] : HELLO[said++ % HELLO.length] });
      if (e.type === 'size') { burst(e.x, e.y - 0.6, 14, [e.size < 0 ? CANDY.blueberry : e.size > 0 ? CANDY.bubblegum : CANDY.lemon, '#ffffff']); talks.push({ x: e.x, y: e.y, t: 0, text: e.size < 0 ? 'Eep!' : e.size > 0 ? 'Oof, heavy!' : 'Just right' }); }
      if (e.type === 'made' && s.map.ink) { const c = I.DAB[e.kind]; burst(e.x, e.y - 0.5, c ? 40 : 18, c ? [c, '#ffffff', c] : ['#ffffff', CANDY.mint, CANDY.sky]); talks.push({ x: e.x, y: e.y, t: 0, text: e.how === 'jar' ? 'SPLOSH!' : e.how === 'crease' ? 'Fwump!' : 'VRRRR!' }); }
      if (e.type === 'made' && s.map.nap) talks.push({ x: e.x, y: e.y, t: 0, text: e.how === 'jar' ? 'Un-SQUISH!' : e.how === 'twin' ? 'Click, CLICK!' : '♪ Laaaaa! ♪' });
      if (e.type === 'twang') { burst(e.x, e.y - 0.3, 22, [CANDY.lemon, CANDY.gold, '#ffffff']); talks.push({ x: e.x, y: e.y - 0.6, t: 0, text: 'TWANGGG!' }); }
      if (e.type === 'dull') talks.push({ x: e.x, y: e.y - 0.6, t: 0.3, text: 'tunk' });
      if (e.type === 'toot') talks.push({ x: e.x, y: e.y - 1.4, t: 0.1, text: `${M.DO[e.n].toUpperCase()}!` });
      if (e.type === 'shard') { burst(e.x, e.y - 0.6, 26, [CANDY.gold, CANDY.lemon, '#ffffff']); talks.push({ x: e.x, y: e.y - 0.4, t: 0, text: `${e.kind.toUpperCase()}!` }); }
      if (e.type === 'made' && e.how === 'bell') { burst(e.x, e.y - 1, 60, SPRINKLES); talks.push({ x: e.x, y: e.y - 0.6, t: -0.6, text: 'DONGGG!' }); }
      if (e.type === 'poof') burst(e.x, e.y - 0.5, 24, ['#ffffff', CANDY.bubblegum]);
      if (e.type === 'achoo') talks.push({ x: e.x, y: e.y, t: -0.4, text: 'ACHOO!' });
      if (e.type === 'his') s.his = { key: e.key, t: s.t };
      if (e.type === 'yours') burst(s.me.x, s.me.y - 1, 16, [CANDY.lemon, CANDY.bubblegum, CANDY.sky]);
      if (e.type === 'puff') { burst(e.x, e.y - 1.4, 18, ['#ffffff', CANDY.sky]); talks.push({ x: e.x, y: e.y - 1, t: 0, text: 'PUFF!' }); }
      if (e.type === 'zapJump') { burst(e.x, e.y - 0.4, 18, [CANDY.lemon, '#ffffff']); talks.push({ x: e.x, y: e.y, t: 0, text: 'ZZZAP!' }); }
      if (e.type === 'ting') { burst(e.x, e.y - 1.2, 16, [CANDY.sky, CANDY.lemon, CANDY.bubblegum]); talks.push({ x: e.x, y: e.y - 0.6, t: 0, text: ['Doooong!', 'Diiing!', 'Ting!'][e.n] }); }
      if (e.type === 'made' && s.map.lenses) { burst(e.x + 0.5, e.y - 1.2, 28, [CANDY.lemon, CANDY.sky, '#ffffff']); talks.push({ x: e.x, y: e.y - 0.5, t: 0, text: 'CLICK!' }); }
      if (e.type === 'lullaby' || e.type === 'alarm') { burst(e.x, e.y - 0.8, 26, e.type === 'alarm' ? [CANDY.lemon, CANDY.cherry, '#ffffff'] : [CANDY.grape, CANDY.sky, '#ffffff']); talks.push({ x: e.x, y: e.y, t: 0, text: e.type === 'alarm' ? 'BRRRRING!' : '♪ La, la... ♪' }); }
      if (e.type === 'note') { burst(e.x, e.y - 1, e.right ? 16 : 6, [CANDY.sky, CANDY.lemon, CANDY.bubblegum]); talks.push({ x: e.x, y: e.y - 1, t: 0, text: e.right ? ['Doooo!', 'Miiii!', 'Sooool!'][e.i] : 'Hmm? Not yet...' }); }
      if (e.type === 'phew') talks.push({ x: s.me.x, y: s.me.y, t: 0, text: 'Phew!' });
      if (e.type === 'hoop') { burst(s.me.x, s.me.y - 0.6, 12, [CANDY.mint, '#ffffff', CANDY.bubblegum]); s.gleeful = s.t + 1.4; }
      if (e.type === 'sling' || e.type === 'cling') burst(s.me.x, s.me.y - 0.6, 5, [CANDY.bubblegum]);
      if (e.type === 'popped') burst(s.me.x, s.me.y, 10, ['#ffffff', CANDY.sky]);
      if (e.type === 'made') burst(e.x, e.y, 24, [CANDY.lemon, '#ffffff', CANDY.bubblegum]);
      if (e.type === 'chime') talks.push({ x: s.me.x + s.me.dir * 3, y: s.me.y - 2.5, t: 0.2, text: s.clock % 8 < 4 ? 'DING!' : 'DONG!' });
      if (e.type === 'soft') burst(s.me.x, s.me.y, 5, [CANDY.bubblegum, CANDY.sky]);
      if (e.type === 'hotfoot') { burst(e.x, e.y, 6, [CANDY.lemon, CANDY.tangerine]); if (!talks.some((q) => q.hot && q.t < 1)) talks.push({ x: e.x, y: e.y, t: 0, hot: true, text: ['Hot!', 'Hot hot!', 'Ooh ooh!'][said++ % 3] }); }
      if (e.type === 'tumble') { burst(e.x, e.y, 9, e.kind === 'mail' ? [CANDY.cream, CANDY.lemon] : [CANDY.caramel, CANDY.cherry]); talks.push({ x: e.x, y: e.y, t: 0, text: e.kind === 'mail' ? 'No thank you!' : e.kind === 'cuckoo' ? 'Cuckoo yourself!' : 'Oof!' }); }
      if (e.type === 'whee' || e.type === 'slide') burst(s.me.x, s.me.y, 12, [CANDY.sky, '#ffffff']);
      if (e.type === 'achoo') { burst(e.x, e.y, 18, [CANDY.sky, '#ffffff', CANDY.lime]); talks.push({ x: e.x, y: e.y + 1, t: 0, text: 'ACHOO!' }); }
      if (e.type === 'pearlIn') burst(e.x, e.y, 20, ['#ffffff', CANDY.sky, CANDY.bubblegum]);
      if (e.type === 'clerk') talks.push({ x: e.x, y: e.y - 1, t: -0.5, text: 'A customer!' });
      if (e.type === 'spotted' && s.map.look === 'brig') talks.push({ x: e.x, y: e.y - 0.6, t: 0, text: 'SHHHHH!' });
      if (e.type === 'hmm') talks.push({ x: s.me.x, y: s.me.y - 0.6, t: 0, text: s.map.costume === 'barrel' ? 'Freeze!' : 'March!' });
      if (e.type === 'bounce') squash[e.i] = 1;
      if (e.type === 'secret' || e.type === 'piece') burst(e.x, e.y, 24, [CANDY.gold, '#ffffff', CANDY.lemon]);
      if (e.type === 'baby') { burst(e.x, e.y, 14, SPRINKLES); talks.push({ x: e.x, y: e.y + 0.8, t: -0.4, text: 'You found me!' }); }
      if (e.type === 'gummed' || e.type === 'splat') burst(e.x, e.y, 9, [CANDY.bubblegum, CANDY.strawberry]);
      if (e.type === 'crumble') burst(e.x, e.y + 0.6, 8, [CANDY.peanut, CANDY.cookie]);
      if (e.type === 'plop' || e.type === 'splash') burst(s.me.x, s.me.y - 0.6, 10, [s.map.syrup.bath || s.map.syrup.sea ? '#ffffff' : CANDY.toffee, CANDY.lemon]);
      if (e.type === 'monster') talks.push({ x: s.monster.x, y: s.monster.y + 0.3, t: 0, text: 'Mmm, farmer!' });
      if (e.type === 'forgot') talks.push({ x: e.x, y: e.y - 0.6, t: 0, text: 'What was I doing?' });
      if (e.type === 'bonk') burst(e.x, e.y - 1, 8, SPRINKLES);
      if (e.type === 'crunch') burst(e.x, e.y + 0.6, 5, [CANDY.cookie, CANDY.peanut]);
      if (e.type === 'boing' || e.type === 'crunch') rings.push({ x: s.me.x * T, y: s.me.y * T, t: 0, far: e.type === 'crunch' ? 5 : e.big ? 6.5 : 4 });
    },
    draw(ctx, s, W, H, t, dt, pad) {
      const m = s.map, p = s.me, show = s.phase !== 'play' && m.pieces ? Math.min(1, (s.outT ?? 9) / 1.6) : 0, // (stepping back, to get the whole party in)
        wide = (W < H ? 10.5 : Math.max(17, Math.min(23, W / 56))) * (1 - show) + (W < H ? 13 : 28) * show, k = Math.max(W / (wide * T), H / ((17 + show * 5) * T)), vw = W / k, vh = H / k;
      // (what's under your thumbs is out of the picture)
      const midY = (pad.top + (H - pad.top - pad.bottom) * 0.58) / k;
      const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
      const tx = s.phase !== 'play' && m.pieces ? (vw > 24 * T ? 20.5 : s.outT < 2.4 ? 11 : s.outT < 5 ? 29 : s.outT < 7.4 ? 16 : 21.8) * T - vw / 2 : clamp(p.x * T - vw / 2 + p.dir * vw * 0.07, 0, m.cols * T - vw), ty = clamp((s.phase === 'play' ? p.y : m.chute.y - 4) * T - midY, -pad.top / k, m.rows * T - vh + pad.bottom / k);
      if (!cam.ready) { cam.x = tx; cam.y = ty; cam.ready = true; }
      cam.x += (tx - cam.x) * Math.min(1, dt * 4.5); cam.y += (ty - cam.y) * Math.min(1, dt * 5);
      const x0 = cam.x, y0 = cam.y, seesX = (x) => x * T > x0 - 80 && x * T < x0 + vw + 80, sees = (x, y) => seesX(x) && y * T > y0 - 90 && y * T < y0 + vh + 130;
      ctx.save(); ctx.scale(k, k);
      if (m.tilt) { ctx.translate(vw / 2, vh / 2); ctx.rotate(Wet.lean(s) * 0.03); ctx.scale(1.05, 1.05); ctx.translate(-vw / 2, -vh / 2); } // (the whole ship rocks)
      ctx.translate(-x0, -y0);

      // (A map made of parts is drawn a part at a time, each by the arc it's from: feastmaps.js.)
      const whole = s, first = dt, m0 = m, sees0 = sees, seesX0 = seesX, views = m.parts ? m.parts.filter((v) => v.x1 * T > x0 && v.x0 * T < x0 + vw).map((v) => Object.assign(Object.create(s), { map: v, whole })) : [s];
      views.forEach((s, nth) => {
      const m = s.map, dt = nth ? 0 : first, seesX = m.x1 == null ? seesX0 : (x) => seesX0(x) && x > m.x0 - 3 && x < m.x1 + 3, sees = m.x1 == null ? sees0 : (x, y) => sees0(x, y) && x > m.x0 - 3 && x < m.x1 + 3, turf = P.outdoors(m);
      ctx.save(); if (m.x1 != null) { ctx.beginPath(); ctx.rect(Math.max(x0 - 9, m.x0 * T), y0 - 9, Math.min(x0 + vw + 9, m.x1 * T) - Math.max(x0 - 9, m.x0 * T), vh + 18); ctx.clip(); }
      // Earth, with things buried in it.
      const g = ctx.createLinearGradient(0, 0, 0, m.rows * T); const [light, deep, fleck] = P.OUTSIDE[m.deco] ?? K.OUTSIDE[m.look] ?? G.OUTSIDE[m.look] ?? V.OUTSIDE[m.look] ?? Y.OUTSIDE[m.look] ?? Z.OUTSIDE[m.look] ?? I.OUTSIDE[m.look] ?? U.OUTSIDE[m.look] ?? O.OUTSIDE[m.look] ?? M.OUTSIDE[m.look] ?? Den.OUTSIDE[m.look] ?? []; g.addColorStop(0, light ?? EARTH.soilLight); if (!light) g.addColorStop(0.35, EARTH.soil); g.addColorStop(1, deep ?? mix(EARTH.soilDark, CANDY.blackberry, 0.25)); ctx.fillStyle = g; ctx.fillRect(x0 - 2, y0 - 2, vw + 4, vh + 4);
      const c0 = Math.floor(x0 / T), c1 = Math.ceil((x0 + vw) / T), r0 = Math.floor(y0 / T), r1 = Math.ceil((y0 + vh) / T);
      for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
        const h = hash(c, r, 1), x = (c + hash(c, r, 2)) * T, y = (r + hash(c, r, 3)) * T;
        ctx.fillStyle = h < 0.5 ? rgba(fleck ?? EARTH.soilDark, 0.35) : rgba(CANDY.peanut, 0.22); ctx.beginPath(); ctx.ellipse(x, y, 3 + h * 7, 2 + h * 4, h * 3, 0, TAU); ctx.fill();
        if (h > 0.955) { ctx.globalAlpha = 0.6; ball(ctx, x, y, 7, COLORS[(c * 3 + r) % 10 < 0 ? 0 : (c * 3 + r) % 10] ?? CANDY.mint, { line: 1 }); ctx.globalAlpha = 1; }
      }
      // The rooms: a crust, a dark rim, then the wall behind.
      caves(ctx, m, 9, s.secrets); ctx.fillStyle = mix(EARTH.soilLight, CANDY.cookie, 0.5); ctx.fill();
      caves(ctx, m, 4, s.secrets); ctx.fillStyle = EARTH.soilDark; ctx.fill();
      caves(ctx, m, 0, s.secrets); ctx.fillStyle = m.look === 'giant' ? Den.manyWalls(ctx, m) : WALLS[m.deco ?? m.look]; ctx.fill();
      ctx.save(); caves(ctx, m, 0, s.secrets); ctx.clip();
      ctx.strokeStyle = rgba(EARTH.soil, 0.35); ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (!m.ink && !m.nap && !m.air && !m.music && m.look !== 'frost' && hash(c, r, 5) > 0.6) { const x = (c + hash(c, r, 6)) * T, y = (r + hash(c, r, 7)) * T; ctx.beginPath(); ctx.arc(x, y, 8 + hash(c, r, 8) * 9, 0.4, 2.2); ctx.stroke(); }
      if (m.left != null && !turf) { const [ax, ay] = m.peek ?? [3, 0], dx = m.left - ax; ctx.save(); ctx.translate(dx * T, -ay * T); DECO[m.look](ctx, t, (x) => seesX(x + dx), N.loud(s)); ctx.restore(); } else DECO[m.deco ?? m.look](ctx, t, seesX, N.loud(s), s);
      if (m.hills?.length) P.hills(ctx, s, turf ? null : mix(WALLS[m.look], EARTH.soilDark, 0.45));
      if (m.hexes) D.poster(ctx, m.alphabet[0] * T, m.alphabet[1] * T, true);
      if (!m.pieces) outSign(ctx, m);
      ctx.restore();

      // Floors: crumbs, or crackers that crunch.
      for (let r = Math.max(0, r0); r < Math.min(m.rows, r1 + 1); r++) for (let c = Math.max(0, c0); c < Math.min(m.cols, c1); c++) {
        const q = s.tiles[r * m.cols + c], x = c * T, y = r * T;
        if (q === '~') { rrect(ctx, x + 1, y - 2, T - 2, 20, 4); ctx.fillStyle = litFill(ctx, x + 16, y, 40, CANDY.peanut); ctx.fill(); outline(ctx, CANDY.cookie, 1.5); ctx.fillStyle = rgba(EARTH.soil, 0.6); for (const dx of [12, 24, 36]) for (const dy of [4, 11]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 1.5, 0, TAU); ctx.fill(); } } else if (q === '#' && r > 0 && !'#~'.includes(s.tiles[(r - 1) * m.cols + c]) && !hidden(s, c + 0.5, r - 0.5)) { ctx.fillStyle = turf ? P.TURF : m.den ? Den.floorOf(m.look) : CANDY.cookie; ctx.fillRect(x - 0.5, y - 1, T + 1, 6); ctx.fillStyle = rgba(CANDY.cream, 0.8); ctx.fillRect(x - 0.5, y - 1, T + 1, 2); }
      }
      for (const [n, [x, y, w]] of m.shelves.entries()) if (sees(x, y) || sees(x + w, y) || sees(x + w / 2, y)) {
        if (turf && !m.prongs?.some((q) => q[0] === x && q[1] === y) && !(w === 2 && m.pipes?.some((q) => q[0] === x && q[1] === y))) { P.shelf(ctx, m, x, y, w, n); continue; }
        if (m.den) { Den.shelf(ctx, m.look, x, y, w, n); continue; }
        if (m.music) { M.shelf(ctx, m, x, y, w, n); continue; }
        if (m.ink) { if (!(m.rulers ?? []).some((q) => q[0] === x && q[1] === y)) I.shelf(ctx, m.look, x, y, w, n); continue; }
        if (m.nap) { U.shelf(ctx, m.look, x, y, w, n); continue; }
        if (m.air) { O.shelf(ctx, m.look, x, y, w, n); continue; }
        if (m.drop) { Z.shelf(ctx, m.look, x, y, w, n); continue; }
        if (m.toy) { Y.shelf(ctx, m.look, x, y, w, n); continue; }
        if (m.wet) { V.shelf(ctx, m.look, x, y, w, n); continue; }
        for (let i = 0; i < w; i++) { rrect(ctx, (x + i) * T + 1, y * T - 1, T - 2, 13, 6); ctx.fillStyle = litFill(ctx, (x + i) * T + 16, y * T, 36, CANDY.cookie); ctx.fill(); outline(ctx, CANDY.cookie, 1.5); for (let j = 0; j < 3; j++) { ctx.fillStyle = CANDY.darkChocolate; ctx.beginPath(); ctx.arc((x + i) * T + 10 + j * 14, y * T + 4 + (j % 2) * 4, 2.2, 0, TAU); ctx.fill(); } }
      }
      D.crumblies(ctx, s, t);
      (m.secrets ?? []).forEach((q, i) => { if (!s.secrets[i] && sees(q.wall[0], q.wall[1] + 1)) D.crack(ctx, q, t); });
      for (const [x, y, text] of m.signs ?? []) if (sees(x, y)) if (m.night || m.wet || m.feast) G.placard(ctx, x * T, y * T, text); else D.plank(ctx, x * T, y * T, text, m.bees);
      if (m.posters) { /* (hidden behind the posters) */ } else if (m.wet) { V.slides(ctx, s, t); V.glass(ctx, s, t); } else K.tubes(ctx, s, t);
      for (const [x, top, bottom] of m.ropes) if (seesX(x)) {
        if (m.toy) { Y.ladder(ctx, m.look, x, top, bottom, t); continue; }
        if (m.soggy) { V.ladder(ctx, x, top, bottom, t); continue; }
        const mx = (x + 0.5) * T;
        tube(ctx, () => { ctx.beginPath(); ctx.moveTo(mx, top * T); for (let y = top * T; y <= bottom * T - 6; y += 16) ctx.lineTo(mx + Math.sin(y * 0.05 + t) * 1.5, y); }, m.bees ? CANDY.lime : CANDY.cherry, 7);
        ctx.fillStyle = rgba('#ffffff', 0.5); for (let y = top * T + 14; y < bottom * T - 10; y += 22) { ctx.beginPath(); ctx.ellipse(mx, y, 5, 2, 0.6, 0, TAU); ctx.fill(); }
        rrect(ctx, x * T + 1, top * T - 1, T - 2, 9, 4); ctx.fillStyle = EARTH.bark; ctx.fill(); outline(ctx, EARTH.bark, 1.4);
      }
      if (m.feast) { P.doors(ctx, s, t, sees); if (m.feast === 'barn') P.moss(ctx, s, t, sees); P.cameos(ctx, s, t, sees); }
      if (m.toy) Y.things(ctx, s, t, sees);
      if (m.drop) Z.things(ctx, s, t, sees);
      if (m.ink) I.things(ctx, s, t, sees);
      if (m.nap) U.things(ctx, s, t, sees);
      if (m.air) O.things(ctx, s, t, sees);
      if (m.music) M.things(ctx, s, t, sees);
      for (const [x, y, n, period] of m.vents) if (m.hot) { if (sees(x, y)) Hot.popper(ctx, (x + 0.5) * T, y * T, t); } else if (m.look === 'circus' || m.look === 'giant') { if (sees(x, y)) Show.cannon(ctx, (x + 0.5) * T, y * T, t); } else if (m.air) { if (seesX(x)) O.rising(ctx, (x + 0.5) * T, y * T, n * T, t); } else if (m.nap) { if (seesX(x)) U.rising(ctx, m.look, (x + 0.5) * T, y * T, n * T, t, !m.clocks || p.odd); } else if (sees(x, y)) fizz(ctx, (x + 0.5) * T, y * T, (m.choir && !N.loud(s)) || !Wet.blows(s, [x, y, n, period]) ? 20 : n * T, t, m.bees ? '#ffffff' : CANDY.sky);
      if (m.pieces) { if (sees(m.chute.x, m.chute.y)) D.musicBox(ctx, s, t); } else if (m.ending === 'shrunk') Y.plug(ctx, (m.chute.x + 0.5) * T, m.chute.y * T, t, N.ready(s)); else if (m.feast === 'barn') { if (sees(m.chute.x, m.chute.y)) P.hatch(ctx, s, (m.chute.x + 0.5) * T, m.chute.y * T, t); } else if (sees(m.chute.x, m.chute.y)) fizz(ctx, (m.chute.x + 0.5) * T, m.chute.y * T, N.ready(s) ? 9 * T : 90, t, CANDY.mint, N.ready(s) ? 2 : 1);
      if (m.feast === 'basket' && sees(m.chute.x, m.chute.y)) P.basket(ctx, (m.chute.x + 0.5) * T, m.chute.y * T, t, N.ready(s));
      m.lanterns.forEach(([x, y], i) => { if (sees(x, y)) lantern(ctx, (x + 0.5) * T, y * T, t, i === s.lantern); });
      for (const d of s.doors) if (sees(d.x, d.y + 1)) {
        const x = d.x * T, y = d.y * T, h = d.high * T, c = DOOR[d.kind];
        if (d.kind === 'pearl' || d.kind === 'rosy') { V.shellDoor(ctx, x, y, h, d.kind, d.open); continue; }
        if (d.kind === 'amber') { K.amberDoor(ctx, x, y, h, d.open, t); continue; }
        ctx.save(); if (d.open) { ctx.globalAlpha = 0.9; ctx.translate(0, -h + 14); }
        rrect(ctx, x + 6, y, T - 12, h, 6); ctx.fillStyle = litFill(ctx, x + 16, y + 40, 90, c); ctx.fill(); outline(ctx, c, 2.2);
        if (!d.open) { ctx.fillStyle = shade(c, 0.45); ctx.beginPath(); ctx.arc(x + T / 2, y + h * 0.52, 7, 0, TAU); ctx.fill(); ctx.fillRect(x + T / 2 - 3, y + h * 0.52, 6, 17); for (const q of [0.2, 0.84]) ball(ctx, x + T / 2, y + h * q, 5, CANDY.gold, { line: 1 }); }
        ctx.restore();
      }
      if (s.queen && (sees(s.queen.x, s.queen.y) || Math.abs(s.queen.x * T - x0 - vw / 2) < vw)) (m.queen.dragon ? Hot.mother : s.queen.kitten ? Y.kitten : s.queen.king ? D.king : queen)(ctx, s, t);
      for (const [x, y] of m.pegs ?? []) if (sees(x, y)) (m.costume === 'clown' ? Show.clownPeg : m.costume === 'star' ? M.starPeg : m.costume === 'barrel' ? V.barrelPeg : m.costume === 'mask' ? K.maskPeg : A.peg)(ctx, (x + 0.5) * T, y * T, t, p.dressed && Math.abs(p.x - x - 0.5) < 1.2 && Math.abs(p.y - y) < 1, m.costume);
      for (const g of m.gates ?? []) if (sees(g.x, g.y + 1)) A.gate(ctx, g, t, p.dressed, m.choir ? 'BEES' : m.costume === 'star' ? 'STARS' : m.costume === 'clown' ? 'CLOWNS' : 'ANTS');
      if (m.lamps) G.lamps(ctx, s, t);
      if (m.zips) G.lines(ctx, s, t); else if (m.tracks) A.tracks(ctx, s);
      for (const l of m.levers ?? []) if (sees(l.x, l.y)) (m.look === 'pearl' ? V.valveWheel : A.lever)(ctx, l, s.levers[l.kind], t);
      s.carts.forEach((_, i) => (m.zips ? G.hanger(ctx, s, i, t) : A.cart(ctx, s, i, t, false)));
      if (!p.hid) m.mushrooms.forEach(([x, y], i) => { if (sees(x, y)) HOLE(ctx, m, (x + 0.5) * T, y * T, i); });
      else m.mushrooms.forEach(([x, y], i) => { if (sees(x, y) && !(Math.abs(p.x - x - 0.5) < 0.75 && Math.abs(p.y - y) < 0.1)) HOLE(ctx, m, (x + 0.5) * T, y * T, i); });
      if (m.chandeliers) G.chandeliers(ctx, s, t);

      if (m.hot) Hot.floors(ctx, s, t, sees);
      D.movers(ctx, s, t);
      (m.gramophones ?? []).forEach(([x, y], i) => { if (sees(x, y)) V.gramophone(ctx, x * T, y * T, t, s.records[i] > 0); });
      if (m.clerk && sees(...m.clerk)) V.clerk(ctx, m.clerk[0] * T, m.clerk[1] * T, t, s.met);
      Wet.bouncers(s).forEach(([x, y], i) => { squash[i] = Math.max(0, (squash[i] ?? 0) - dt * 3.5); const pot = i - (m.beetles?.length ?? 0); if (m.hot) { if (sees(x, y)) Hot.bouncer(ctx, x * T, y * T, squash[i]); } else if (m.look === 'nursery' || m.look === 'giant') { if (sees(x, y)) Show.bigBall(ctx, x * T, y * T, t, squash[i], i); } else if (sees(x, y) && m.feast === 'tea') P.guest(ctx, 'moflin', x * T, y * T, t, { i, hat: true, k: 1.5 - squash[i] * 0.3 }); else if (sees(x, y) && m.air) O.sheep(ctx, x * T, y * T, t, squash[i], i, p.fuzz); else if (sees(x, y) && m.nap) { if (m.jars) U.apple(ctx, m.jars[pot], s.made[m.jars[pot].kind], t, squash[i]); else U.sock(ctx, x * T, y * T, t, squash[i], i); } else if (sees(x, y) && m.jars && pot >= 0) I.jar(ctx, m.jars[pot], s.made[m.jars[pot].kind], t, squash[i]); else if (sees(x, y)) (m.ink ? I.spiral : m.drop ? Z.globule : m.toy ? Y.cushion : m.look === 'whale' ? V.trampoline : m.jellies ? V.jelly : m.bees || m.zips ? K.dew : D.beetle)(ctx, x * T, y * T, t, squash[i]); });
      for (const g of s.blasters) if (!g.away && sees(g.x, g.y)) D.blaster(ctx, g.x * T, (g.y - 0.7) * T, t);
      if (s.baby && !s.baby.got && sees(s.baby.x, s.baby.y) && !hidden(s, s.baby.x, s.baby.y - 0.5)) D.baby(ctx, s.baby.x * T, s.baby.y * T, t);
      for (const c of s.cubes) if (!c.got && !(m.secrets && hidden(s, c.x, c.y - 0.5)) && sees(c.x, c.y)) { if (m.feast === 'barn') { P.crumb(ctx, c.x * T, (c.y - 0.3) * T, t, c.id); continue; } const x = c.x * T, y = (c.y - 0.42) * T + Math.sin(t * 2.4 + c.id) * 2.5; rrect(ctx, x - 7, y - 7, 14, 14, 3); ctx.fillStyle = litFill(ctx, x - 3, y - 3, 11, '#ffffff'); ctx.fill(); outline(ctx, CANDY.sky, 1.2); }
      for (const c of s.candies) if (!c.got && sees(c.x, c.y)) { const x = c.x * T, y = (c.y - 0.6) * T + Math.sin(t * 2 + c.id) * 4; const q = ctx.createRadialGradient(x, y, 4, x, y, 46); q.addColorStop(0, rgba(COLORS[c.id], 0.6)); q.addColorStop(1, rgba(COLORS[c.id], 0)); ctx.fillStyle = q; ctx.fillRect(x - 46, y - 46, 92, 92); bigCandy(ctx, x, y, 16, c.id, t); sparkle(ctx, x + 15, y - 15, 7, (t * 0.7 + c.id * 0.3) % 1); }
      for (const q of s.keys) if (!q.got && sees(q.x, q.y)) if (m.feast) P.stone(ctx, q.kind, q.x * T, (q.y - 0.8) * T + Math.sin(t * 2) * 4, t); else if (m.shards) M.shard(ctx, q.kind, q.x * T, (q.y - 0.7) * T + Math.sin(t * 2) * 4, t); else if (m.pieces?.includes(q.kind)) { D.piece(ctx, q.kind, q.x * T, (q.y - 0.6) * T + Math.sin(t * 2) * 4, 1.25); sparkle(ctx, q.x * T + 18, (q.y - 1) * T, 7, (t * 0.7) % 1); } else if (q.kind === 'amber') K.waxLantern(ctx, q.x * T, (q.y - 0.7) * T + Math.sin(t * 2) * 4, t, 1.6); else bigKey(ctx, q.x * T, (q.y - 0.6) * T + Math.sin(t * 2) * 4, q.kind, 1.5);

      for (const a of s.ants) if (sees(a.x, a.y) || sees(a.x + a.dir * 5, a.y)) beam(ctx, s, a);
      for (const a of s.ants) if (sees(a.x, a.y)) giantAnt(ctx, s, a, t);
      if (s.baby?.got && s.phase === 'play' && !p.bubble) { // the baby ant you found trots along behind
        if (!nth) tail.push([p.x, p.y, p.dir, p.ground]); if (tail.length > 26) tail.shift();
        const [bx, by, bd] = tail[0]; D.baby(ctx, (bx - (tail.length < 26 ? p.dir * 0.8 : 0)) * T, by * T, t, bd, Math.abs(bx - p.x) > 0.3 && dt > 0);
      } else tail.length = 0;
      farmer(ctx, s, t);
      if (s.gum && s.phase === 'play' && !p.hang && !p.swim && p.cart == null && !p.rope) { ctx.save(); ctx.translate(p.x * T + p.dir * 21, (p.y - (p.low ? 0.4 : 0.72)) * T); ctx.scale(p.dir, 1); D.blaster(ctx, 0, 0, t, 0.62); ctx.restore(); }
      if (m.hot) Hot.rolls(ctx, s, t, sees); else V.rolling(ctx, s, t, sees);
      D.gumShots(ctx, s, t);
      D.monster(ctx, s, t);
      if (m.syrup) D.syrup(ctx, s, t);
      if (m.look === 'vault') K.wiggedMumbles(ctx, (m.chute.x - 3) * T, m.chute.y * T, s.phase !== 'play' ? Math.min(1, s.outT * 1.6) : Math.abs(p.y - m.chute.y) < 3 ? Math.max(0, Math.min(0.45, (7 - Math.abs(p.x - m.chute.x)) / 6)) : 0, t);
      if (s.phase !== 'play' && m.pieces) D.party(ctx, s, t, scene.babies);
      if (!m.zips) s.carts.forEach((_, i) => A.cart(ctx, s, i, t, true));
      if (m.beams) (m.zips ? G.aprons : A.beams)(ctx, s, t);
      talks = talks.filter((q) => (q.t += dt / 1.6) < 1);
      for (const q of talks) A.talk(ctx, q.x * T, (q.y - 2.1) * T - q.t * 14, q.text, q.t);
      if (p.hid) m.mushrooms.forEach(([x, y], i) => { if (Math.abs(p.x - x - 0.5) < 0.75 && Math.abs(p.y - y) < 0.1) HOLE(ctx, m, (x + 0.5) * T, y * T, i, true); });
      if (p.faint) G.deadStars(ctx, (p.x + p.dir * 0.9) * T, (p.y - 0.9) * T, t);
      if (m.hot) Hot.sparks(ctx, s, t, x0, y0, vw, vh);
      if (m.lamps) G.glare(ctx, p);
      if (m.puffs) M.haze(ctx, s, t);
      if (m.hush) M.chalk(ctx, s, x0, y0, vw, vh);
      ctx.restore();
      });
      const tale = m0.cameos && P.saying(s); if (tale) A.talk(ctx, tale[0] * T, tale[1] * T, tale[2], 0.5);

      if (m.dark && s.phase === 'play') D.dark(ctx, s, W, H, k, x0, y0, t);

      // How far a noise carries, and bits flying about.
      rings = rings.filter((q) => (q.t += dt * 2.2) < 1);
      for (const q of rings) { ctx.strokeStyle = rgba(CANDY.cream, 0.5 * (1 - q.t)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y - 20, q.far * T * q.t, 0, TAU); ctx.stroke(); }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t -= dt; if (b.t <= 0) { bits.splice(i, 1); continue; } b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; ctx.globalAlpha = Math.min(1, b.t * 2.5); ctx.fillStyle = b.c; rrect(ctx, b.x - 3, b.y - 3, 6, 6, 2); ctx.fill(); }
      ctx.globalAlpha = 1;

      // Not found anything for a while? An arrow shows a way on.
      if (s.phase === 'play' && !p.bubble && (s.lost > 22 || N.ready(s))) {
        const way = N.hint(s);
        if (way) {
          const dx = way.x - p.x, dy = way.y - p.y, w = Math.atan2(dy, dx), far = 66 + Math.sin(t * 5) * 6;
          ctx.save(); ctx.translate(p.x * T + Math.cos(w) * far, (p.y - 0.8) * T + Math.sin(w) * far); ctx.rotate(w);
          ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(0, -15); ctx.lineTo(0, -6); ctx.lineTo(-16, -6); ctx.lineTo(-16, 6); ctx.lineTo(0, 6); ctx.lineTo(0, 15); ctx.closePath(); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 2.2); ctx.restore();
        }
      }
      ctx.restore();
      // A soft dark edge.
      const v = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.45, W / 2, H * 0.5, Math.max(W, H) * 0.72); v.addColorStop(0, 'rgba(46,34,48,0)'); v.addColorStop(1, 'rgba(46,34,48,0.5)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      // Ant writing, big enough to work out.
      const near = s.phase === 'play' && !p.bubble && !m.night && !m.wet ? (m.signs ?? []).find(([x, y]) => Math.abs(p.x - x) < 2.4 && p.y > y - 0.5 && N.roomAt(s, p.x, p.y)?.[1] <= y) : null;
      reading = Math.max(0, Math.min(1, (reading ?? 0) + (near ? dt * 5 : -dt * 7))); if (near) lastSign = near[2];
      if (reading > 0.02 && lastSign) { ctx.globalAlpha = reading; D.readSign(ctx, W, H - pad.bottom - (W < 560 ? 150 : 175) + (1 - reading) * 20, lastSign, m.bees ? scene.hexes : scene.letters, m.bees); ctx.globalAlpha = 1; }
      if (m.ending && s.phase !== 'play') (m.feast ? P : m.music ? M : m.air ? O : m.nap ? U : m.ink ? I : m.drop ? Z : m.toy ? Y : V).ending(ctx, s, W, H, t);
      if (m.window && s.phase !== 'play') G.lookOut(ctx, W, H, s.outT ?? N.LOOKOUT, t);
    },
  };
  return scene;
}
