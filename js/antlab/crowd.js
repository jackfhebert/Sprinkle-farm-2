// Sugar Ants: drawing the ants made for crowds (a balloon ant, three ants in a
// trench coat, a marching band and a snowball), and the horde's night sky.
// Each stands at (0, 0), about 45 units high, like the ants in under.js.
import * as R from './round.js';
import { CANDY } from '../art/palette.js';
import { ball, gloss, hash, mix, oval, outline, poly, rrect, shade, shadow, tube } from '../art/kit.js';
import { eyes } from '../art/disasters.js';
import { ground } from './under.js';
import { ANT_COLOR, CANDY_COLORS, gumdrop, rgba } from './scene.js';

const TAU = Math.PI * 2;
const clamp = (v) => Math.max(0, Math.min(1, v));

/** How high a balloon ant is off the ground (it drops quickly when the balloon pops). */
export function balloonLift(s, a, t) {
  if (R.upHigh(a)) return 48 + Math.sin(t * 2.2 + a.id) * 6;
  return a.fell == null ? 0 : 48 * (1 - clamp((s.time - a.fell) / 0.35)) ** 1.6;
}

/** A big shiny balloon on a string, held in its top hand. */
export function balloon(ctx, id, t) {
  const col = CANDY_COLORS[id % CANDY_COLORS.length], sway = Math.sin(t * 1.8 + id) * 4, y = -76;
  ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(8, -24); ctx.quadraticCurveTo(11, -46, 5 + sway, y + 17); ctx.stroke();
  poly(ctx, [[1 + sway, y + 20], [9 + sway, y + 20], [5 + sway, y + 14]], shade(col, 0.15), 0.8);
  oval(ctx, 5 + sway, y, 14.5, 17, col, { line: 1.4 });
  gloss(ctx, sway - 1, y - 7, 9, 0.75);
}

/** Three ants, one on top of another, in one long coat and a hat. Nobody suspects a thing. */
export function coatAnt(ctx, t, o) {
  const hx = o.hx ?? 0, c = ANT_COLOR.worker, dark = shade(c, 0.35), coat = CANDY.peanut, wob = Math.sin(t * 5) * 2.2, step = Math.sin(t * 12);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const side of [-1, 1]) { // the bottom one's feet
    const up = Math.max(0, side * step) * 3;
    ctx.strokeStyle = dark; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(side * 4, -7); ctx.lineTo(side * 5, -1 - up); ctx.stroke();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(side * 5 + hx, -0.8 - up, 3.2, 1.8, 0, 0, TAU); ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-12, -4); ctx.quadraticCurveTo(-13 + wob * 0.4, -28, -8 + wob, -46); ctx.lineTo(8 + wob, -46); ctx.quadraticCurveTo(13 + wob * 0.4, -28, 12, -4); ctx.closePath();
  ctx.fillStyle = coat; ctx.fill(); outline(ctx, coat, 1.4);
  ctx.strokeStyle = shade(coat, 0.35); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx * 3 + wob, -45); ctx.quadraticCurveTo(hx * 4, -24, hx * 4, -4); ctx.stroke();
  // The other two, peeping out between the buttons.
  [[-14, 0.6], [-29, 2.4]].forEach(([y, n], i) => {
    const x = hx * 4 + wob * (i ? 0.6 : 0.3), blink = Math.sin(t * 1.7 + n) > 0.93;
    ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.ellipse(x, y, 6.2, 4.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    if (!blink) for (const dx of [-2.4, 2.4]) { ctx.beginPath(); ctx.arc(x + dx, y, 1.9, 0, TAU); ctx.fill(); }
    ctx.fillStyle = CANDY.licorice;
    if (!blink) for (const dx of [-2.4, 2.4]) { ctx.beginPath(); ctx.arc(x + dx + hx * 0.7, y + 0.3, 0.9, 0, TAU); ctx.fill(); }
  });
  ctx.strokeStyle = shade(CANDY.toffee, 0.2); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12 + wob * 0.4, -21.5); ctx.lineTo(12 + wob * 0.4, -21.5); ctx.stroke();
  ball(ctx, hx * 4 + wob * 0.4, -21.5, 2, CANDY.gold, { glossy: false, line: 0.6 });
  for (const side of [-1, 1]) { // sleeves, waving about
    const x = side * 9 + wob * 0.8, w = Math.sin(t * 7 + side) * 3;
    ctx.strokeStyle = shade(coat, 0.35); ctx.lineWidth = 6.4; ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x + side * 7, -30 + w); ctx.stroke();
    ctx.strokeStyle = coat; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x + side * 7, -30 + w); ctx.stroke();
  }
  // The top one, being very grown-up.
  const x = hx * 1.5 + wob, y = -54;
  ball(ctx, x, y, 7.6, c, { line: 1.3 });
  poly(ctx, [[x - 10, y + 5], [x - 2, y + 9], [x + 2, y + 9], [x + 10, y + 5], [x + 7, y + 12], [x - 7, y + 12]], shade(coat, 0.12), 1.1);
  if ((o.hy ?? 0) >= -0.55) {
    eyes(ctx, x + hx * 2, y - 0.5, 2.8, 2, t);
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x + hx * 2 - 4.5, y + 4.2); ctx.quadraticCurveTo(x + hx * 2 - 2, y + 2.2, x + hx * 2, y + 3.4); ctx.quadraticCurveTo(x + hx * 2 + 2, y + 2.2, x + hx * 2 + 4.5, y + 4.2); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(x, y - 5, 12.5, 3, 0, 0, TAU); ctx.fillStyle = CANDY.toffee; ctx.fill(); outline(ctx, CANDY.toffee, 1.1);
  rrect(ctx, x - 7, y - 14, 14, 9.5, 3); ctx.fillStyle = CANDY.toffee; ctx.fill(); outline(ctx, CANDY.toffee, 1.1);
  ctx.fillStyle = CANDY.cherry; ctx.fillRect(x - 6.8, y - 7.6, 13.6, 2.4);
  for (let i = 0; i < Math.min(3, o.carry ?? 0); i++) gumdrop(ctx, x + (i - (Math.min(3, o.carry) - 1) / 2) * 10, y - 20, 6.5, CANDY_COLORS[((o.id ?? 0) + i) % CANDY_COLORS.length]);
}

/** Band ants: a tall hat with a feather, and a drum, a trumpet or cymbals. */
export function bandKit(ctx, id, hx, t) {
  const x = hx * 1.5, beat = Math.abs(Math.sin(t * 7));
  rrect(ctx, x - 6.5, -47, 13, 13, 2.5); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.2);
  ctx.fillStyle = CANDY.gold; ctx.fillRect(x - 6.3, -37.5, 12.6, 2.4);
  rrect(ctx, x - 8, -35.4, 16, 2.4, 1.2); ctx.fillStyle = CANDY.licorice; ctx.fill();
  oval(ctx, x, -52, 2.8, 6, CANDY.lemon, { glossy: false, line: 0.9 });
  const which = id % 3;
  if (which === 0) {
    rrect(ctx, hx * 5 - 9, -21, 18, 12, 2.5); ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, CANDY.sky, 1.2);
    oval(ctx, hx * 5, -21, 9, 3, CANDY.cream, { glossy: false, line: 1 });
    ctx.strokeStyle = CANDY.toffee; ctx.lineWidth = 1.8;
    for (const side of [-1, 1]) { const up = side > 0 ? beat : 1 - beat; ctx.beginPath(); ctx.moveTo(hx * 5 + side * 12, -25 - up * 5); ctx.lineTo(hx * 5 + side * 3, -22 - up * 5); ctx.stroke(); }
  } else if (which === 1) {
    const d = hx < 0 ? -1 : 1;
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x + d * 5, -26); ctx.lineTo(x + d * 17, -28); }, CANDY.gold, 3.2);
    poly(ctx, [[x + d * 16, -30], [x + d * 24, -34 - beat], [x + d * 24, -22 + beat], [x + d * 16, -26]], CANDY.gold, 1.2);
  } else {
    for (const side of [-1, 1]) oval(ctx, hx * 3 + side * (3 + beat * 8), -20, 2.6, 7.5, CANDY.gold, { line: 1.1 });
  }
  for (let i = 0; i < 2; i++) { // the tune
    const k = (t * 0.7 + i * 0.5 + hash(id, 3)) % 1, nx = (i ? 1 : -1) * (10 + k * 9) + Math.sin(k * 9) * 2, ny = -48 - k * 22;
    ctx.globalAlpha = Math.sin(k * Math.PI); ctx.fillStyle = ctx.strokeStyle = [CANDY.lemon, CANDY.bubblegum, CANDY.mint][(id + i) % 3]; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(nx, ny, 3.2, 2.4, -0.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(nx + 2.8, ny); ctx.lineTo(nx + 2.8, ny - 9); ctx.lineTo(nx + 7, ny - 6.5); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** How big a snowball is with this many ants in it. */
const ballSize = (n) => 12 + n * 2.6;
/** The snowball it pushes along (icing sugar), with whoever it rolled up sticking out. */
export function snowball(ctx, rolled, hx, t) {
  const n = rolled.length, r = ballSize(n), x = (hx < 0 ? -1 : 1) * (7 + r * 0.62), spin = t * 3 * (hx < 0 ? -1 : 1);
  shadow(ctx, x + 4, 2, r * 0.95, r * 0.35, 0.28);
  ctx.save(); ctx.translate(x, -r + 1);
  const bits = rolled.map((kind, i) => ({ kind, a: spin + (i / n) * TAU }));
  ctx.lineCap = 'round';
  for (const { kind, a } of bits) { // legs and feelers, all round the edge
    const c = ANT_COLOR[kind] ?? CANDY.chocolate;
    ctx.save(); ctx.rotate(a); ctx.strokeStyle = shade(c, 0.35); ctx.lineWidth = 2;
    for (const w of [-0.24, 0, 0.24]) { ctx.beginPath(); ctx.moveTo(Math.cos(w) * r * 0.9, Math.sin(w) * r * 0.9); ctx.lineTo(Math.cos(w) * (r + 6), Math.sin(w) * (r + 6) + Math.sin(t * 16 + w * 9) * 1.6); ctx.stroke(); }
    ctx.restore();
  }
  const snow = mix(CANDY.sky, '#ffffff', 0.86);
  ball(ctx, 0, 0, r, snow, { line: 1.4 });
  for (let i = 0; i < 6; i++) { const a = spin + i * 1.05, d = r * (0.3 + hash(i, 8) * 0.5); ctx.fillStyle = rgba(CANDY.sky, 0.45); ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.8, 0, TAU); ctx.fill(); }
  for (const { kind, a } of bits) { // and their faces
    const fx = Math.cos(a + 0.5) * r * 0.55, fy = Math.sin(a + 0.5) * r * 0.55;
    ball(ctx, fx, fy, 4.8, ANT_COLOR[kind] ?? CANDY.chocolate, { glossy: false, line: 0.9 });
    ctx.fillStyle = '#ffffff'; for (const dx of [-1.8, 1.8]) { ctx.beginPath(); ctx.arc(fx + dx, fy - 0.5, 1.5, 0, TAU); ctx.fill(); }
    ctx.fillStyle = CANDY.licorice; for (const dx of [-1.8, 1.8]) { ctx.beginPath(); ctx.arc(fx + dx, fy - 0.4, 0.7, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}
/** A woolly hat with a bobble, for the one doing the pushing. */
export function woollyHat(ctx, hx) {
  const x = hx * 1.5;
  ctx.beginPath(); ctx.arc(x, -32, 7.8, Math.PI, 0); ctx.closePath(); ctx.fillStyle = CANDY.strawberry; ctx.fill(); outline(ctx, CANDY.strawberry, 1.2);
  rrect(ctx, x - 8.8, -34, 17.6, 4, 2); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, 0.9);
  ball(ctx, x, -41, 3.2, CANDY.cream, { glossy: false, line: 0.8 });
}

/** Night Horde: how close it is to morning (0 night, 1 sun up). */
export const dawn = (s) => { const left = R.holdLeft(s); return s.phase === 'won' ? 1 : left == null ? 0 : clamp((1 - left / s.level.hold - 0.55) / 0.45); };
/** The sun, coming up behind the board. */
export function sunrise(ctx, s, W, H, t) {
  const k = dawn(s);
  if (!k) return;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, rgba(CANDY.tangerine, 0.75 * k)); g.addColorStop(0.5, rgba(CANDY.strawberry, 0.5 * k)); g.addColorStop(1, rgba(CANDY.lemon, 0.35 * k));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = Math.min(W, H) * 0.09, x = W * 0.86, y = H * (0.62 - 0.42 * k);
  ctx.fillStyle = rgba(CANDY.lemon, 0.35); ctx.beginPath(); ctx.arc(x, y, r * (1.5 + Math.sin(t * 2) * 0.06), 0, TAU); ctx.fill();
  ball(ctx, x, y, r, CANDY.lemon, { line: 2 });
  eyes(ctx, x, y - r * 0.05, r * 0.32, r * 0.17, t);
  ctx.strokeStyle = shade(CANDY.lemon, 0.5); ctx.lineWidth = r * 0.07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y + r * 0.2, r * 0.3, 0.3, Math.PI - 0.3); ctx.stroke();
}
/** Dark all over, with a pool of light round every tower and basket. */
export function nightfall(ctx, s, tilt, W, H) {
  const k = 1 - dawn(s);
  if (k <= 0) return;
  ctx.save();
  ctx.fillStyle = rgba(CANDY.blackberry, 0.44 * k); ctx.fillRect(-60, -60, W + 120, H + 120);
  ctx.globalCompositeOperation = 'lighter';
  const pool = (x, y, r, a) => {
    const p = tilt.project(x, y), w = r * p.f, g = ctx.createRadialGradient(0, 0, 0, 0, 0, w);
    g.addColorStop(0, rgba(CANDY.lemon, a * k)); g.addColorStop(1, rgba(CANDY.lemon, 0));
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, tilt.cos); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w, 0, TAU); ctx.fill(); ctx.restore();
  };
  for (const tw of s.towers) if (tw.kind === 'lantern') pool(tw.x, tw.y, R.towerStats('lantern', tw.level).range, 0.26); else if (R.TOWERS[tw.kind].dmg) pool(tw.x, tw.y, R.TILE * 1.3, 0.16);
  for (const b of s.baskets) pool(b.x, b.y, 110, 0.35);
  for (const h of s.hills) pool(h.x, h.y, 80, 0.2);
  ctx.restore();
}
/** Around a band: how far the tune carries. */
export function tune(ctx, s, tilt, t) {
  for (const a of s.ants) if (R.ANTS[a.kind].band) {
    const p = R.antAt(s, a), k = (t * 1.2 + a.wob) % 1;
    ground(ctx, tilt, p.x, p.y, R.TUNE * (0.25 + 0.75 * k));
    ctx.strokeStyle = rgba(CANDY.lemon, 0.55 * (1 - k)); ctx.lineWidth = 2.4; ctx.stroke();
  }
}
