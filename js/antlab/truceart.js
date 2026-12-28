// Sugar Ants, The Wax Tax: drawing the bees, the ant knights, their
// guardhouse, the pollen net and the garden wall (PRD §8.0: palette colours
// only, light from the top-left, darker outlines, soft shadows).
import { TILE } from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, oval, outline, shade, mix, hash, shadow, gloss, tube, rrect, poly } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2;

/** A gummy worker bee with a tax collector's cap and satchel. lift: 0 on foot, 1 flying. Returns how high it is (px). */
export function drawBee(ctx, x, y, a, r, t, { lift = 0, hit = 0, judge = false, stamping = false, nap = 0, kind = 'bee', wax = 0 } = {}) {
  if (kind === 'moth') return drawMoth(ctx, x, y, a, r, t, lift);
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
  const coat = judge ? CANDY.tangerine : kind === 'bomber' ? CANDY.bubblegum : CANDY.lemon;
  oval(ctx, -5, 0, 11, 8.5, coat, { line: 1.3 });
  ctx.save(); ctx.beginPath(); ctx.ellipse(-5, 0, 10.4, 7.9, 0, 0, TAU); ctx.clip();
  ctx.fillStyle = CANDY.chocolate; for (const sx of [-13, -7.5, -2]) ctx.fillRect(sx, -9, 2.8, 18);
  ctx.restore();
  gloss(ctx, -8, -3.5, 5, 0.5);
  if (kind === 'bomber') for (const [dx, dy] of [[-15, 0], [-12, -6], [-12, 6], [-18, -4], [-18, 4]]) ball(ctx, dx, dy, 3.2 + Math.sin(t * 9 + dx) * 0.4, CANDY.vanilla, { glossy: false, line: 0.7 }); // a fluffy, pollen-y back end
  if (kind === 'drone' && wax > 0) { // plates of golden wax, thinner as they melt
    ctx.save(); ctx.globalAlpha *= 0.55 + 0.4 * Math.min(1, wax);
    for (const [dx, q] of [[-12, 8], [-5, 10], [2, 8]]) oval(ctx, dx, 0, 5.4, q, CANDY.gold, { line: 1.2 });
    ctx.restore();
  }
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
  if (kind === 'lamp') { // a sunny magnifying glass on a stand
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -8); }, CANDY.caramel, 4);
    const glow = playing ? 0.6 + Math.sin(t * 8) * 0.2 : 0.25, r = 11 + level;
    ctx.fillStyle = `rgba(255,216,74,${glow * 0.5})`; ctx.beginPath(); ctx.arc(0, -19, r + 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = CANDY.lemon; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + t * 0.5; ctx.beginPath(); ctx.moveTo(Math.cos(q) * (r + 3), -19 + Math.sin(q) * (r + 3)); ctx.lineTo(Math.cos(q) * (r + 7), -19 + Math.sin(q) * (r + 7)); ctx.stroke(); }
    ball(ctx, 0, -19, r, CANDY.caramel, { glossy: false, line: 1.3 });
    ball(ctx, 0, -19, r - 3, mix(CANDY.sky, '#ffffff', 0.5), { line: 0.9 });
    return;
  }
  if (kind === 'snipper') { // garden shears growing out of a bramble
    for (const [dx, dy, q] of [[-11, 5, 7], [10, 6, 7], [0, 3, 9]]) ball(ctx, dx, dy, q, CANDY.lime, { line: 1.1 });
    for (const [dx, dy] of [[-13, 1], [12, 2], [3, 8]]) ball(ctx, dx, dy, 2.6, CANDY.berryRed, { line: 0.7 });
    ctx.save(); ctx.translate(0, -8); ctx.rotate(aim + Math.PI / 2);
    const open = recoil > 0 ? Math.abs(Math.sin(recoil * 20)) * 0.5 : 0.35 + Math.sin(t * 2.4) * 0.08;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.rotate(side * open);
      oval(ctx, side * -4, 9, 4.6, 6, [CANDY.cherry, CANDY.grape, CANDY.gold][level - 1], { line: 1.2 });
      poly(ctx, [[-2.6, 3], [2.6, 3], [side * -1.5, -21]], CANDY.sky, 1.2);
      ctx.restore();
    }
    ball(ctx, 0, 2, 2.6, CANDY.gold, { line: 0.8 });
    ctx.restore();
    return;
  }
  if (kind === 'shield') { // a big honeycomb shield, leaning back on a stick
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(10, 11); ctx.lineTo(3, -10); }, CANDY.caramel, 3.4);
    ctx.save(); ctx.translate(-1, -8); ctx.rotate(-0.22 + (recoil > 0 ? Math.sin(recoil * 40) * 0.18 : 0));
    const hex = (q, c, line) => poly(ctx, Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6 + 0.52) * q, Math.sin(i * TAU / 6 + 0.52) * q * 1.12]), c, line);
    const col = [CANDY.gold, CANDY.tangerine, CANDY.lemon][level - 1];
    hex(17, col, 1.8);
    hex(11, mix(col, '#ffffff', 0.4), 1);
    hex(4.5, col, 0.6);
    gloss(ctx, -6, -9, 8, 0.6);
    ctx.restore();
    return;
  }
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

/** A Sun-Lamp's warm beam. */
export function drawBeam(ctx, tw, t) {
  const { x, y } = tw.beam;
  ctx.save(); ctx.lineCap = 'round';
  for (const [w, a] of [[14, 0.18], [7, 0.32], [2.5, 0.75]]) { ctx.strokeStyle = `rgba(255,216,74,${a + Math.sin(t * 14) * 0.05})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(tw.x, tw.y - 19); ctx.lineTo(x, y - 4); ctx.stroke(); }
  ctx.restore();
}
/** A cloud of sneezy pollen, thinning out at the end. */
export function drawDust(ctx, d, r, t) {
  ctx.save(); ctx.globalAlpha *= Math.min(1, d.t / 3) * 0.5;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + d.seed + t * 0.25, q = r * (i ? 0.52 : 0);
    ctx.beginPath(); ctx.arc(d.x + Math.cos(a) * q, d.y + Math.sin(a) * q * 0.8, r * 0.46, 0, TAU); ctx.fillStyle = i % 2 ? CANDY.vanilla : CANDY.lemon; ctx.fill();
  }
  ctx.globalAlpha = Math.min(1, d.t / 3); ctx.fillStyle = CANDY.toffee;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(d.x + (hash(i, d.seed) - 0.5) * r * 1.5 + Math.sin(t * 2 + i) * 4, d.y + (hash(i, d.seed, 2) - 0.5) * r * 1.2 + Math.cos(t * 1.7 + i) * 4, 1.9, 0, TAU); ctx.fill(); }
  ctx.restore();
}
/** The couriers' trail, from their door to the mailbox. */
export function drawMailway(ctx, s, t) {
  const pts = s.mail.route.points, door = pts[0], box = pts[pts.length - 1];
  const line = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  line(); ctx.strokeStyle = shade(CANDY.mint, 0.3); ctx.lineWidth = 22; ctx.stroke();
  line(); ctx.strokeStyle = mix(CANDY.mint, '#ffffff', 0.45); ctx.lineWidth = 18; ctx.stroke();
  ctx.setLineDash([2, 13]); ctx.lineDashOffset = -t * 16;
  line(); ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 6; ctx.stroke();
  ctx.restore();
  // The ants' little front door.
  shadow(ctx, door.x + 3, door.y + 14, 18, 6, 0.22);
  ball(ctx, door.x, door.y, 17, EARTH.soilLight, { glossy: false, line: 1.4 });
  rrect(ctx, door.x - 6, door.y - 4, 12, 18, 6); ctx.fillStyle = CANDY.peanut; ctx.fill(); outline(ctx, CANDY.peanut, 1);
  // The mailbox: its flag's up once something's been posted.
  shadow(ctx, box.x + 3, box.y + 18, 15, 5, 0.25);
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(box.x, box.y + 16); ctx.lineTo(box.x, box.y); }, CANDY.cream, 5);
  rrect(ctx, box.x - 15, box.y - 20, 30, 22, 9); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.6);
  rrect(ctx, box.x - 9, box.y - 12, 18, 3.6, 1.6); ctx.fillStyle = CANDY.licorice; ctx.fill();
  gloss(ctx, box.x - 7, box.y - 15, 8, 0.5);
  if (s.mail.posted) { rrect(ctx, box.x + 14, box.y - 31, 3, 18, 1); ctx.fillStyle = CANDY.gold; ctx.fill(); rrect(ctx, box.x + 14, box.y - 31, 11, 7, 1.5); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 0.9); }
}
/** An ant courier in a post cap, holding up its CANCEL stamp. */
export function drawCourier(ctx, p, c, t) {
  const way = (p.dx * c.dir || 1) >= 0 ? 1 : -1, hop = c.wait > 0 ? 0 : Math.abs(Math.sin(t * 9 + c.id)) * 2.5;
  shadow(ctx, p.x + 2, p.y + 8, 10, 4, 0.22);
  ctx.save(); ctx.translate(p.x, p.y - hop); ctx.scale(way, 1);
  ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (const dx of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(dx, 3); ctx.lineTo(dx + Math.sin(t * 16 + dx) * 2, 9); ctx.stroke(); }
  oval(ctx, -5, 1, 6.5, 5.4, CANDY.chocolate, { line: 1.1 });
  ball(ctx, 4.5, -3, 6, CANDY.chocolate, { line: 1.1 });
  eyes(ctx, 5, -3, 2.2, 1.7, t);
  rrect(ctx, -1.5, -11.5, 12, 4.4, 1.8); ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, CANDY.sky, 1);
  if (c.dir > 0) { rrect(ctx, -13, -14, 14, 9, 1.5); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, 1); ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(-3, -7); ctx.moveTo(-3, -12); ctx.lineTo(-9, -7); ctx.stroke(); }
  ctx.restore();
}

/** The wax chest between two tow bees, on its strings. */
export function drawChest(ctx, c, t) {
  const y = c.y + Math.sin(t * 5) * 1.5;
  ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const p of c.ants) { ctx.beginPath(); ctx.moveTo(p.x, p.y - 12); ctx.lineTo(c.x, y - 6); ctx.stroke(); }
  shadow(ctx, c.x + 3, c.y + 13, 12, 5, 0.18);
  if (c.full) for (const [dx, col] of [[-6, CANDY.strawberry], [0, CANDY.mint], [6, CANDY.sky]]) ball(ctx, c.x + dx, y - 7, 5, col, { line: 0.9 });
  rrect(ctx, c.x - 12, y - 5, 24, 14, 3); ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, 1.4);
  rrect(ctx, c.x - 12, y - 5, 24, 4, 2); ctx.fillStyle = shade(CANDY.gold, 0.18); ctx.fill();
  ball(ctx, c.x, y + 2, 2.6, CANDY.cherry, { glossy: false, line: 0.7 });
}

/** A Receipt Moth: soft grey-mauve wings, trailing a long paper receipt. */
function drawMoth(ctx, x, y, a, r, t, lift) {
  const k = r / 11, up = lift * (18 + Math.sin(t * 4) * 4) * k, flap = 0.55 + Math.abs(Math.sin(t * 11)) * 0.5, coat = mix(CANDY.grape, CANDY.cream, 0.55);
  shadow(ctx, x + 2 * k, y + 13 * k, 11 * k, 5 * k, 0.15);
  ctx.save(); ctx.translate(x, y - up); ctx.rotate(a); ctx.scale(k, k);
  poly(ctx, [[-8, -4], [-30, -4 + Math.sin(t * 6) * 3], [-30, 4 + Math.sin(t * 6) * 3], [-8, 4]], CANDY.cream, 1);
  ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 1.2; for (const dx of [-13, -18, -23]) { ctx.beginPath(); ctx.moveTo(dx, -2); ctx.lineTo(dx, 3); ctx.stroke(); }
  for (const side of [-1, 1]) { oval(ctx, -3, side * 10 * flap, 9, 10 * flap, coat, { line: 1.1 }); ball(ctx, -3, side * 11 * flap, 2.8, CANDY.vanilla, { glossy: false, line: 0.7 }); }
  oval(ctx, -2, 0, 8, 4.6, CANDY.vanilla, { line: 1.1 });
  ball(ctx, 8, 0, 5.4, coat, { line: 1.1 });
  ctx.translate(8.5, 0); ctx.rotate(-a); eyes(ctx, 0, -0.5, 2.2, 1.7, t);
  ctx.restore();
  return up;
}
/** A bee's little headlamp, on the way ahead (drawn over the dark). */
export function drawHeadlamp(ctx, x, y, a) {
  const g = ctx.createRadialGradient(x, y, 2, x + Math.cos(a) * 22, y + Math.sin(a) * 22, 52);
  g.addColorStop(0, 'rgba(255,216,74,0.5)'); g.addColorStop(1, 'rgba(255,216,74,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 62, a - 0.42, a + 0.42); ctx.closePath(); ctx.fill();
}
/** An ant in a big candy costume, legging it. */
export function drawDecoy(ctx, x, y, t, n) {
  const hop = Math.abs(Math.sin(t * 12)) * 3;
  shadow(ctx, x + 2, y + 10, 12, 4.5, 0.22);
  ctx.save(); ctx.translate(x, y - hop);
  ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const dx of [-5, 5]) { ctx.beginPath(); ctx.moveTo(dx, 5); ctx.lineTo(dx + Math.sin(t * 18 + dx) * 4, 12); ctx.stroke(); }
  for (const side of [-1, 1]) poly(ctx, [[side * 11, -3], [side * 21, -10], [side * 21, 5]], CANDY.lemon, 1.2);
  ball(ctx, 0, -3, 13, CANDY.cherry, { line: 1.4 });
  ball(ctx, 0, -2, 6.4, CANDY.chocolate, { glossy: false, line: 1 });
  eyes(ctx, 0, -3, 2.6, 2, t);
  for (let i = 0; i < n; i++) ball(ctx, (i - (n - 1) / 2) * 7, -22, 2.4, CANDY.mint, { line: 0.6 }); // (how many bees it can still fool)
  ctx.restore();
}
/** A blob of fizzy pink syrup, burbling along. */
export function drawBlob(ctx, x, y, r, t, hit = 0) {
  const k = r / 11, sq = 1 + Math.sin(t * 5) * 0.09;
  shadow(ctx, x + 2 * k, y + 8 * k, 13 * k, 5 * k, 0.22);
  ctx.save(); ctx.translate(x, y); ctx.scale(k * sq, k / sq);
  oval(ctx, 0, 0, 12.5, 10.5, CANDY.bubblegum, { line: 1.4 });
  for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1; ctx.globalAlpha = 1 - q; ball(ctx, (hash(i, 7) - 0.5) * 16, -4 - q * 18, 2.4, mix(CANDY.bubblegum, '#ffffff', 0.5), { line: 0.6 }); }
  ctx.globalAlpha = 1; eyes(ctx, 0, hit > 0 ? 0 : -2, 3.2, 2.5, t);
  ctx.restore();
}
/** The Queen Bee on her honeycomb throne, and Judge Hornet's bench at the other end. */
export function drawThrone(ctx, p, t, { buzz = false, ours = false } = {}) {
  shadow(ctx, p.x + 3, p.y + 24, 28, 9, 0.28);
  rrect(ctx, p.x - 24, p.y - 34, 48, 56, 12); ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, 1.8);
  rrect(ctx, p.x - 17, p.y - 27, 34, 42, 8); ctx.fillStyle = ours ? CANDY.mint : CANDY.strawberry; ctx.fill(); outline(ctx, ours ? CANDY.mint : CANDY.strawberry, 1.2);
  const y = p.y + 2 - (buzz ? Math.abs(Math.sin(t * 16)) * 4 : Math.sin(t * 2));
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(p.x + side * 15, y - 6, 11, 6, side * -0.5 + (buzz ? Math.sin(t * 30) * 0.3 : 0), 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill(); ctx.strokeStyle = CANDY.sky; ctx.lineWidth = 1.2; ctx.stroke(); }
  oval(ctx, p.x, y + 6, 12, 14, CANDY.lemon, { line: 1.4 });
  ctx.fillStyle = CANDY.chocolate; for (const dy of [3, 9, 15]) { rrect(ctx, p.x - 9.5, y + dy, 19, 2.8, 1.4); ctx.fill(); }
  ball(ctx, p.x, y - 11, 10, CANDY.lemon, { line: 1.4 });
  eyes(ctx, p.x, y - 11, 3.8, 3, t);
  poly(ctx, [[p.x - 9, y - 18], [p.x - 10, y - 29], [p.x - 4, y - 23], [p.x, y - 31], [p.x + 4, y - 23], [p.x + 10, y - 29], [p.x + 9, y - 18]], CANDY.gold, 1.3);
  ball(ctx, p.x, y - 22, 2, CANDY.cherry, { line: 0.6 });
}
export function drawBench(ctx, p, t, home) {
  if (home) drawBee(ctx, p.x, p.y - 12, Math.PI / 2, 14, t, { judge: true });
  shadow(ctx, p.x + 3, p.y + 24, 26, 8, 0.26);
  rrect(ctx, p.x - 24, p.y + 2, 48, 21, 4); ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, 1.6);
  rrect(ctx, p.x - 26, p.y - 2, 52, 6, 3); ctx.fillStyle = CANDY.toffee; ctx.fill(); outline(ctx, CANDY.toffee, 1.2);
  ball(ctx, p.x, p.y + 13, 4.5, CANDY.gold, { line: 1 });
}
/** How many stamps are on the contract: ticked off beside the gavel box. */
export function drawStampCount(ctx, p, n, of) {
  rrect(ctx, p.x + 26, p.y - 13, of * 13 + 8, 20, 6); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, 1.3);
  for (let i = 0; i < of; i++) ball(ctx, p.x + 36 + i * 13, p.y - 3, 4.8, i < n ? CANDY.cherry : mix(CANDY.cream, CANDY.caramel, 0.25), { glossy: i < n, line: 0.9 });
}
