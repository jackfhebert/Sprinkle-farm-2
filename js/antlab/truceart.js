// Sugar Ants, The Wax Tax: drawing the bees, the ant knights, their
// guardhouse, the pollen net and the garden wall (PRD §8.0: palette colours
// only, light from the top-left, darker outlines, soft shadows).
import { TILE } from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, oval, outline, shade, mix, hash, shadow, gloss, tube, rrect } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2;

/** A gummy worker bee with a tax collector's cap and satchel. lift: 0 on foot, 1 flying. Returns how high it is (px). */
export function drawBee(ctx, x, y, a, r, t, { lift = 0, hit = 0, judge = false, stamping = false, nap = 0 } = {}) {
  const k = r / 11, up = lift * (18 + Math.sin(t * 6) * 2) * k;
  shadow(ctx, x + 2 * k, y + (4 + lift * 10) * k, (15 - lift * 4) * k, (8 - lift * 3) * k, 0.22 - lift * 0.07);
  ctx.save();
  ctx.translate(x, y - up); ctx.rotate(a); ctx.scale(k, k);
  if (lift < 0.5) { // six stompy legs
    ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo((i - 1) * 4, 0); ctx.lineTo((i - 1) * 6 + Math.sin(t * 14 + i * 2.1) * 3 * side, side * 11); ctx.stroke();
    }
  }
  // Wings: a blur in the air, folded back on foot.
  const flap = lift > 0.3 ? 0.6 + Math.abs(Math.sin(t * 34)) * 0.5 : 0.45;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(-5, side * (5 + 7 * flap), 6, 10 * flap, side * (lift > 0.3 ? 0.35 : 0.9), 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(); ctx.strokeStyle = CANDY.sky; ctx.lineWidth = 1; ctx.stroke();
  }
  // A round stripy tummy and a round head.
  const coat = judge ? CANDY.tangerine : CANDY.lemon;
  oval(ctx, -5, 0, 11, 8.5, coat, { line: 1.3 });
  ctx.save(); ctx.beginPath(); ctx.ellipse(-5, 0, 10.4, 7.9, 0, 0, TAU); ctx.clip();
  ctx.fillStyle = CANDY.chocolate; for (const sx of [-13, -7.5, -2]) ctx.fillRect(sx, -9, 2.8, 18);
  ctx.restore();
  gloss(ctx, -8, -3.5, 5, 0.5);
  ball(ctx, 7.5, 0, 6.4, coat, { line: 1.3 });
  ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 1.3;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(11, side * 2.5); ctx.lineTo(16.5, side * 6); ctx.stroke(); ball(ctx, 16.5, side * 6, 1.4, CANDY.tangerine, { glossy: false, line: 0.6 }); }
  // A satchel of forms.
  rrect(ctx, -8, 3.5, 7, 5.5, 1.4); ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, 0.8);
  rrect(ctx, -6.5, 2, 4, 2.5, 0.5); ctx.fillStyle = CANDY.cream; ctx.fill();
  // The face and cap look up at you, whichever way it goes.
  ctx.translate(8, 0); ctx.rotate(-a);
  if (nap > 0) { // fast asleep
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 0.9;
    for (const dx of [-2.3, 2.3]) { ctx.beginPath(); ctx.arc(dx, -0.4, 1.4, 0.2, Math.PI - 0.2); ctx.stroke(); }
  } else if (hit > 0) {
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 0.9;
    for (const dx of [-2.2, 2.2]) { ctx.beginPath(); ctx.arc(dx, 0, 1.3, 0, 4.6); ctx.stroke(); }
  } else eyes(ctx, 0, 0, 2.3, 1.7, t + x * 0.01);
  if (judge) { // a curly wig, a stern pair of eyebrows, and a honey gavel
    for (const [dx, dy, q] of [[-6, 1, 2.4], [6, 1, 2.4], [-6, -2.6, 2.6], [6, -2.6, 2.6], [-3.6, -5.4, 2.8], [3.6, -5.4, 2.8], [0, -6.4, 3]]) ball(ctx, dx, dy, q, CANDY.cream, { glossy: false, line: 0.8 });
    ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(-1, -2); ctx.moveTo(4, -3); ctx.lineTo(1, -2); ctx.stroke();
    ctx.translate(9, 4); ctx.rotate(stamping ? -0.5 + Math.abs(Math.sin(t * 9)) * 1.5 : -0.2);
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -9); }, CANDY.caramel, 1.8);
    rrect(ctx, -4, -13, 8, 5, 1.5); ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, 0.9);
    ctx.restore();
    return up;
  }
  rrect(ctx, -5, -7.5, 10, 4, 1.8); ctx.fillStyle = CANDY.blueberry; ctx.fill(); outline(ctx, CANDY.blueberry, 0.9);
  rrect(ctx, -6, -4.6, 12, 1.8, 0.9); ctx.fillStyle = shade(CANDY.blueberry, 0.3); ctx.fill();
  ctx.restore();
  return up;
}

/** One of your ant knights: a little mint ant in a gumdrop helmet, with a candy-cane sword. */
export function drawKnight(ctx, k, t) {
  const { x, y } = k, right = Math.cos(k.face ?? 0) >= 0 ? 1 : -1, busy = k.foe != null, puffed = k.rest > 0.4;
  shadow(ctx, x + 2, y + 7, 10, 4, 0.22);
  ctx.save(); ctx.translate(x, y - (busy ? Math.abs(Math.sin(t * 12)) * 3 : 0)); ctx.scale(right, 1);
  ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (const dx of [-4, 0, 4]) { const sw = puffed ? 0 : Math.sin(t * 10 + dx) * 1.5; ctx.beginPath(); ctx.moveTo(dx - 1, 3); ctx.lineTo(dx - 1 + sw, 8); ctx.stroke(); }
  oval(ctx, -5, 1, 6, 5, CANDY.chocolate, { line: 1.1 });
  ball(ctx, 4, -3, 5.6, CANDY.chocolate, { line: 1.1 });
  if (puffed) { // phew!
    ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.1;
    for (const dx of [2.2, 6.4]) { ctx.beginPath(); ctx.arc(dx, -3, 1.4, 0.2, Math.PI - 0.2); ctx.stroke(); }
  } else eyes(ctx, 4.4, -3, 2.1, 1.6, t);
  ctx.beginPath(); ctx.arc(4, -5, 5.8, Math.PI, 0); ctx.closePath(); ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 1);
  ball(ctx, 4, -11.5, 1.9, CANDY.cherry, { glossy: false, line: 0.6 });
  ctx.translate(9, 1); ctx.rotate(puffed ? 1.5 : busy ? -0.2 + Math.sin(t * 18) * 0.8 : 0.3);
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); }, CANDY.cream, 2.6);
  ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 1.2;
  for (const dy of [-3, -6.5, -10]) { ctx.beginPath(); ctx.moveTo(-1.3, dy + 1); ctx.lineTo(1.3, dy - 1); ctx.stroke(); }
  ctx.restore();
}

/** The towers (drawn at 0, 0 on their cookie pad, like the rest in scene.js). */
export function truceTower(ctx, kind, t, { level = 1, aim = 0, recoil = 0, playing = false } = {}) {
  if (kind === 'boombox') { // a toffee boombox with two humming speakers
    const beat = playing ? Math.abs(Math.sin(t * 4)) : 0;
    ctx.translate(0, -beat * 2);
    ctx.beginPath(); ctx.moveTo(-11, -13); ctx.quadraticCurveTo(0, -27, 11, -13); ctx.strokeStyle = shade(CANDY.grape, 0.3); ctx.lineWidth = 3; ctx.stroke();
    const col = [CANDY.grape, CANDY.sky, CANDY.strawberry][level - 1];
    rrect(ctx, -19, -14, 38, 23, 5); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.5);
    gloss(ctx, -10, -10, 9, 0.5);
    for (const dx of [-10, 10]) { ball(ctx, dx, 0, 6.5, CANDY.cream, { glossy: false, line: 1.1 }); ball(ctx, dx, 0, 3 + beat * 1.2, CANDY.chocolate, { glossy: false, line: 0.7 }); }
    ball(ctx, 0, -7, 2, CANDY.lemon, { glossy: false, line: 0.6 });
    if (playing) for (let i = 0; i < 3; i++) { // notes, floating off the way it faces
      const q = (t * 0.6 + i / 3) % 1, x = Math.cos(aim) * (18 + q * 46), y = Math.sin(aim) * (12 + q * 46) - 10 - Math.sin(q * 9) * 4;
      ctx.save(); ctx.globalAlpha *= 1 - q;
      ball(ctx, x, y, 2.8, CANDY.bubblegum, { glossy: false, line: 0.7 });
      ctx.strokeStyle = shade(CANDY.bubblegum, 0.35); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x + 2.5, y); ctx.lineTo(x + 2.5, y - 9); ctx.lineTo(x + 6, y - 6); ctx.stroke();
      ctx.restore();
    }
    return;
  }
  if (kind === 'guard') { // an anthill cottage with a wafer door and a flag
    ctx.beginPath(); ctx.moveTo(-18, 10); ctx.quadraticCurveTo(-15, -16, 0, -20); ctx.quadraticCurveTo(15, -16, 18, 10); ctx.closePath();
    const g = ctx.createLinearGradient(-16, -20, 16, 10); g.addColorStop(0, EARTH.soilLight); g.addColorStop(1, EARTH.soil);
    ctx.fillStyle = g; ctx.fill(); outline(ctx, EARTH.soil, 1.5);
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(-6, 0); ctx.arc(0, 0, 6, Math.PI, 0); ctx.lineTo(6, 10); ctx.closePath(); ctx.fillStyle = CANDY.peanut; ctx.fill(); outline(ctx, CANDY.peanut, 1);
    ball(ctx, 3, 4, 1.2, CANDY.cherry, { glossy: false, line: 0.4 });
    for (const dx of [-11, 11]) ball(ctx, dx, -3, 2.6, CANDY.lemon, { glossy: false, line: 0.8 });
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(0, -36); }, CANDY.cream, 2);
    const col = [CANDY.mint, CANDY.sky, CANDY.grape][level - 1];
    ctx.beginPath(); ctx.moveTo(1, -36); ctx.lineTo(15, -31 + Math.sin(t * 4) * 1.5); ctx.lineTo(1, -26); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1);
    return;
  }
  // The net: a big flower, with a net on a stick that swings when it's thrown.
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(-7, 10); ctx.quadraticCurveTo(-10, 0, -7, -9); }, EARTH.leaf, 3.4);
  const petal = [CANDY.bubblegum, CANDY.grape, CANDY.tangerine][level - 1];
  for (let i = 0; i < 6; i++) ball(ctx, -7 + Math.cos(i * TAU / 6 + 0.3) * 7, -11 + Math.sin(i * TAU / 6 + 0.3) * 7, 4.4, petal, { glossy: false, line: 1 });
  ball(ctx, -7, -11, 5, CANDY.lemon, { line: 1 });
  ctx.save(); ctx.translate(4, 8); ctx.rotate(0.35 + Math.cos(aim) * 0.2 + recoil * 2.5);
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); }, CANDY.peanut, 2.8);
  mesh(ctx, 0, -31, 9);
  ctx.restore();
}
function mesh(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = 'rgba(255,243,214,0.5)'; ctx.fill();
  ctx.clip(); ctx.strokeStyle = CANDY.gold; ctx.lineWidth = Math.max(0.9, r / 26);
  const gap = r / 2.6;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * gap - r, y - r); ctx.lineTo(x + i * gap + r, y + r); ctx.moveTo(x + i * gap + r, y - r); ctx.lineTo(x + i * gap - r, y + r); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = shade(CANDY.gold, 0.25); ctx.lineWidth = 1.8; ctx.stroke();
}
/** A net landing on some bees: p.life of p.max, opening out to p.r. */
export function drawNetFx(ctx, p) {
  const k = Math.min(1, p.life / p.max), out = Math.min(1, k * 2.5);
  ctx.save(); ctx.globalAlpha *= 1 - k * k;
  mesh(ctx, p.x, p.y - 14 * (1 - out), Math.max(4, p.r * out));
  ctx.restore();
}

/** One tile of the garden wall: wafer bricks with a hedge and flowers along the top. */
export function drawWall(ctx, c, r) {
  const x = c * TILE, y = r * TILE;
  shadow(ctx, x + TILE / 2 + 5, y + TILE - 3, TILE * 0.5, 8, 0.25);
  rrect(ctx, x + 6, y + 8, TILE - 12, TILE - 10, 4); ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, 1.5);
  ctx.strokeStyle = CANDY.caramel; ctx.lineWidth = 1.2;
  for (const dy of [22, 34, 45]) { ctx.beginPath(); ctx.moveTo(x + 7, y + dy); ctx.lineTo(x + TILE - 7, y + dy); ctx.stroke(); }
  for (const [dx, dy] of [[22, 34], [36, 22], [36, 45]]) { ctx.beginPath(); ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx, y + dy + 9); ctx.stroke(); }
  for (let i = 0; i < 4; i++) ball(ctx, x + 10 + i * 12, y + 11 + (i % 2) * 3, 9, i % 2 ? EARTH.leaf : mix(EARTH.leaf, EARTH.grassLight, 0.4), { glossy: false, line: 1.1 });
  const n = Math.floor(hash(c, r) * 5);
  ball(ctx, x + 14 + n * 5, y + 9, 3.2, [CANDY.bubblegum, CANDY.lemon, CANDY.sky, CANDY.strawberry, CANDY.cream][n], { glossy: false, line: 0.8 });
}

/** The wax bridges: a see-through honeycomb walkway on candy-cane posts, up over everything. */
export function drawBridges(ctx, s) {
  for (const rt of s.path.routes) {
    if (!rt.comb) continue;
    const line = (up) => { ctx.beginPath(); rt.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y - up) : ctx.moveTo(p.x, p.y - up))); };
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    line(-7); ctx.strokeStyle = 'rgba(46,34,48,0.13)'; ctx.lineWidth = 30; ctx.stroke();
    rt.points.forEach((p, i) => { if (i && i < rt.points.length - 1) for (const dx of [-13, 13]) tube(ctx, () => { ctx.beginPath(); ctx.moveTo(p.x + dx, p.y + 12); ctx.lineTo(p.x + dx, p.y - 8); }, CANDY.cream, 3); });
    ctx.globalAlpha = 0.55;
    line(12); ctx.strokeStyle = shade(CANDY.gold, 0.25); ctx.lineWidth = 34; ctx.stroke();
    line(12); ctx.strokeStyle = CANDY.vanilla; ctx.lineWidth = 29; ctx.stroke();
    ctx.globalAlpha = 0.7; ctx.strokeStyle = CANDY.gold; ctx.lineWidth = 1.5;
    rt.cells.forEach(([c, r]) => {
      const x = (c + 0.5) * TILE, y = (r + 0.5) * TILE - 12;
      ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(x + Math.cos(i * TAU / 6) * 9, y + Math.sin(i * TAU / 6) * 9); ctx.stroke();
    });
    ctx.restore();
  }
}
/** Stamped by the judge: nothing can be built here for now. */
export function drawStamp(ctx, c, r) {
  ctx.save(); ctx.translate((c + 0.5) * TILE, (r + 0.5) * TILE); ctx.rotate(-0.2);
  ctx.strokeStyle = CANDY.berryRed; ctx.lineWidth = 3;
  rrect(ctx, -22, -14, 44, 28, 5); ctx.fillStyle = 'rgba(255,243,214,0.75)'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = CANDY.berryRed; ctx.font = '800 17px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('NO!', 0, 1);
  ctx.restore();
}
/** Zzz over a napper. */
export function drawZs(ctx, x, y, t) {
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = CANDY.blueberry; ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const q = (t * 0.5 + i / 3) % 1;
    ctx.globalAlpha = 1 - q; ctx.font = `800 ${Math.round(9 + q * 8)}px "Baloo 2",system-ui,sans-serif`;
    ctx.strokeText('z', x + 6 + q * 14, y - q * 24); ctx.fillText('z', x + 6 + q * 14, y - q * 24);
  }
  ctx.restore();
}
