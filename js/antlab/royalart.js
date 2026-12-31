// Sugar Ants, The Emperor's 500: drawing the wasps, and what the King Ant's family wear (PRD §8.0: palette colours only,
// light from the top-left, darker outlines, soft shadows).
import { CANDY } from '../art/palette.js';
import { ball, oval, outline, shade, mix, shadow, gloss, tube, poly } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2;

/** A crown, sitting on (0, 0). tall: how many points (3 to 5). */
function crown(ctx, w, h, points = 3) {
  const pts = [[-w, 0]];
  for (let i = 0; i < points; i++) { const x = -w + (2 * w * i) / (points - 1); pts.push([x, -h - (i % 2 ? h * 0.35 : 0)]); if (i < points - 1) pts.push([x + w / (points - 1), -h * 0.45]); }
  pts.push([w, 0]);
  poly(ctx, pts, CANDY.gold, 1);
  for (let i = 0; i < points; i++) ball(ctx, -w + (2 * w * i) / (points - 1), -h - (i % 2 ? h * 0.35 : 0), h * 0.16, [CANDY.cherry, CANDY.sky, CANDY.lime][i % 3], { glossy: false, line: 0.5 });
}

/** A zippy little wasp in flying goggles, or the Wasp Queen. lift: 0 on foot, 1 flying. zip: it's off! Returns how high it is (px). */
export function drawWasp(ctx, x, y, a, r, t, { lift = 0, hit = 0, nap = 0, zip = false, kind = 'wasp' } = {}) {
  const queen = kind === 'waspqueen', k = r / 11, up = lift * (18 + Math.sin(t * 8) * 2.5) * k, coat = queen ? CANDY.gold : CANDY.tangerine;
  shadow(ctx, x + 2 * k, y + (4 + lift * 10) * k, (15 - lift * 4) * k, (7 - lift * 3) * k, 0.22 - lift * 0.07);
  ctx.save(); ctx.translate(x, y - up); ctx.rotate(a); ctx.scale(k, k);
  if (zip) { // whoosh!
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const [dy, len] of [[-6, 11], [0, 16], [6, 11]]) { ctx.beginPath(); ctx.moveTo(-22, dy); ctx.lineTo(-22 - len, dy); ctx.stroke(); }
  }
  if (lift < 0.5) {
    ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo((i - 1) * 3, 0); ctx.lineTo((i - 1) * 6 + Math.sin(t * 16 + i * 2.1) * 3 * side, side * 10.5); ctx.stroke(); }
  }
  // Two thin pairs of wings, swept back.
  const flap = lift > 0.3 ? 0.6 + Math.abs(Math.sin(t * 40)) * 0.5 : 0.4;
  for (const side of [-1, 1]) for (const [dx, len] of [[-2, 12], [-6, 9]]) {
    ctx.beginPath(); ctx.ellipse(dx - 3, side * (4 + len * 0.5 * flap), 3.6, len * 0.8 * flap, side * 0.75, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(); ctx.strokeStyle = CANDY.sky; ctx.lineWidth = 0.9; ctx.stroke();
  }
  // A long pointy stripy tail, a pinched-in waist, and a round head.
  ctx.beginPath(); ctx.moveTo(-3, 0); ctx.bezierCurveTo(-6, -9, -15, -8, -21, 0); ctx.bezierCurveTo(-15, 8, -6, 9, -3, 0); ctx.closePath();
  ctx.fillStyle = coat; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = CANDY.darkChocolate; for (const sx of [-18, -13, -8]) ctx.fillRect(sx, -9, 2.5, 18); ctx.restore();
  outline(ctx, coat, 1.3); gloss(ctx, -9, -3, 4.5, 0.5);
  oval(ctx, 0.5, 0, 4.4, 4, coat, { line: 1.1 });
  ball(ctx, 7.5, 0, 6.1, coat, { line: 1.3 });
  ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 1.2;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(11, side * 2.5); ctx.quadraticCurveTo(16, side * 3, 18, side * 7); ctx.stroke(); ball(ctx, 18, side * 7, 1.3, CANDY.cherry, { glossy: false, line: 0.5 }); }
  // Its face looks up at you, whichever way it goes.
  ctx.translate(8, 0); ctx.rotate(-a);
  if (nap > 0 || hit > 0) {
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 0.9;
    for (const dx of [-2.3, 2.3]) { ctx.beginPath(); ctx.arc(dx, -0.3, 1.3, nap > 0 ? 0.2 : 0, nap > 0 ? Math.PI - 0.2 : 4.6); ctx.stroke(); }
  } else {
    if (!queen) for (const dx of [-2.6, 2.6]) ball(ctx, dx, -0.3, 2.9, mix(CANDY.sky, CANDY.cream, 0.5), { glossy: false, line: 1.1 }); // (goggles)
    eyes(ctx, 0, -0.2, 2.5, 1.6, t + x * 0.01);
  }
  ctx.strokeStyle = shade(coat, 0.55); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 2.4, 1.7, 0.2, Math.PI - 0.2); ctx.stroke();
  if (queen) { ctx.translate(0, -4.6); crown(ctx, 4.6, 5, 3); }
  ctx.restore();
  return up;
}

/** The Emperor's cape: under him, streaming out behind. (Facing along +x.) */
export function drawCape(ctx, t) {
  const f = Math.sin(t * 4) * 1.4;
  ctx.beginPath(); ctx.moveTo(4, -5); ctx.quadraticCurveTo(-10, -13, -23, -11 + f); ctx.quadraticCurveTo(-20, -4, -24, f * 0.6); ctx.quadraticCurveTo(-20, 5, -23, 11 + f); ctx.quadraticCurveTo(-10, 13, 4, 5); ctx.closePath();
  ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.2);
  // A fluffy white hem.
  for (let i = 0; i <= 5; i++) ball(ctx, -22.5 + Math.sin(i * 2.4) * 0.8, -11 + i * 4.4 + f, 2.2, CANDY.cream, { glossy: false, line: 0.6 });
}
/** The Emperor's best things: a tall crown and a gold medal. (The face is at (0, 0), the right way up.) */
export function drawEmperorFinery(ctx, t, blowing) {
  ctx.save(); ctx.translate(0, -4.4); crown(ctx, 6, 5.6, 5); ctx.restore();
  // A curly mustache.
  ctx.strokeStyle = CANDY.darkChocolate; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(side * 3, 3.6, side * 4.6, 1.6); ctx.stroke(); }
  if (!blowing) return;
  const puff = 1 + Math.abs(Math.sin(t * 12)) * 0.12; // (toot toot!)
  ctx.save(); ctx.translate(2, 3); ctx.rotate(0.35); ctx.scale(puff, puff);
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, 0); }, CANDY.gold, 1.6);
  poly(ctx, [[7, -1], [12, -3.6], [12, 3.6], [7, 1]], CANDY.gold, 0.8);
  ctx.restore();
}
/** The King Ant's Dad: a crown gone a bit wonky, bushy eyebrows, little glasses and a great big beard. */
export function drawDadFinery(ctx, t, joking) {
  const j = joking ? Math.sin(t * 16) * 0.7 : 0;
  ctx.beginPath(); ctx.moveTo(-5.4, 1); ctx.quadraticCurveTo(-6, 8 + j, 0, 12.5 + j); ctx.quadraticCurveTo(6, 8 + j, 5.4, 1); ctx.quadraticCurveTo(0, 4.4, -5.4, 1); ctx.closePath();
  ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, 0.9);
  ctx.strokeStyle = shade(CANDY.cream, 0.25); ctx.lineWidth = 0.6;
  for (const dx of [-2, 0, 2]) { ctx.beginPath(); ctx.moveTo(dx, 5); ctx.lineTo(dx * 0.7, 9.5 + j); ctx.stroke(); }
  if (joking) { ctx.beginPath(); ctx.ellipse(0, 3.6 + j * 0.4, 1.7, 1.3, 0, 0, TAU); ctx.fillStyle = CANDY.berryRed; ctx.fill(); }
  ctx.strokeStyle = CANDY.gold; ctx.lineWidth = 0.7;
  for (const dx of [-2.3, 2.3]) { ctx.beginPath(); ctx.arc(dx, -0.8, 2.3, 0, TAU); ctx.stroke(); }
  for (const side of [-1, 1]) oval(ctx, side * 2.6, -3.9 + j * 0.4, 2.1, 0.9, CANDY.cream, { line: 0.5 });
  ctx.save(); ctx.translate(1.2, -4.8); ctx.rotate(0.18); crown(ctx, 5, 4.6, 3); ctx.restore();
}
/** His candy cane, to lean on. (By his front feet, facing along +x.) */
export function drawCane(ctx, t) {
  const tip = Math.sin(t * 5) * 1.5;
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(4 + tip, 13); ctx.lineTo(15, 9); ctx.quadraticCurveTo(18.5, 7.6, 17.5, 11); }, CANDY.cherry, 1.9);
  ctx.save(); ctx.setLineDash([2, 2.4]); ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(4 + tip, 13); ctx.lineTo(15, 9); ctx.stroke(); ctx.restore();
}
/** Ha ha! Little laughing lines over somebody who's just heard a joke. */
export function drawHaHa(ctx, x, y, t) {
  ctx.save(); ctx.fillStyle = CANDY.cream; ctx.strokeStyle = shade(CANDY.grape, 0.35); ctx.lineWidth = 3; ctx.font = '800 13px "Baloo 2", sans-serif'; ctx.textAlign = 'center';
  const up = Math.abs(Math.sin(t * 7)) * 3; ctx.strokeText('HA!', x, y - up); ctx.fillText('HA!', x, y - up); ctx.restore();
}
