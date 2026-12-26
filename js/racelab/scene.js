// Fair Race: the drawing. A fairground seen from above: a caramel road with
// candy-cane kerbs, striped tents and balloons on the grass, sprinkle pads,
// prize boxes, syrup, gumdrops and jelly ramps; little candy karts driven
// by friendly animals. The camera follows your kart; a mini map shows the
// whole track.
import * as R from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, oval, shade, mix, rrect, shadow, sparkle, hash } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2;
export const KART_COLOURS = { pink: CANDY.strawberry, mint: CANDY.mint, lemon: CANDY.lemon, blue: CANDY.blueberry, grape: CANDY.grape, cocoa: CANDY.chocolate };
/** Other places to race: what the ground, its speckles and the road look like. */
const THEMES = {
  moon: { ground: mix(CANDY.grape, '#ffffff', 0.62), speck: mix(CANDY.grape, '#ffffff', 0.78), road: mix(CANDY.cream, CANDY.grape, 0.22) },
  beach: { ground: mix(CANDY.lemon, '#ffffff', 0.45), speck: mix(CANDY.caramel, '#ffffff', 0.35), road: CANDY.peanut },
  floss: { ground: mix(CANDY.bubblegum, '#ffffff', 0.4), speck: mix(CANDY.bubblegum, '#ffffff', 0.7), road: CANDY.peanut },
};
const FUR = { bear: CANDY.caramel, bunny: CANDY.cream, frog: CANDY.lime, pig: CANDY.bubblegum, cat: CANDY.tangerine, antking: CANDY.berryRed };

/** A driver's head: a round face with ears, seen from a little above. */
function drawDriver(ctx, x, y, u, animal, t) {
  const fur = FUR[animal] ?? CANDY.caramel;
  if (animal === 'bunny') {
    oval(ctx, x - u * 0.3, y - u * 0.75, u * 0.17, u * 0.42, fur, { rot: -0.2 });
    oval(ctx, x + u * 0.3, y - u * 0.75, u * 0.17, u * 0.42, fur, { rot: 0.2 });
    oval(ctx, x - u * 0.3, y - u * 0.75, u * 0.08, u * 0.28, CANDY.bubblegum, { rot: -0.2, line: false });
    oval(ctx, x + u * 0.3, y - u * 0.75, u * 0.08, u * 0.28, CANDY.bubblegum, { rot: 0.2, line: false });
  } else if (animal === 'cat') {
    for (const sx of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.strokeStyle = shade(fur, -0.3);
      ctx.lineWidth = Math.max(1, u * 0.06);
      ctx.beginPath();
      ctx.moveTo(x + sx * u * 0.48, y - u * 0.15);
      ctx.lineTo(x + sx * u * 0.38, y - u * 0.7);
      ctx.lineTo(x + sx * u * 0.08, y - u * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (animal === 'frog') {
    ball(ctx, x - u * 0.3, y - u * 0.42, u * 0.24, fur);
    ball(ctx, x + u * 0.3, y - u * 0.42, u * 0.24, fur);
  } else if (animal === 'antking') {
    ctx.strokeStyle = shade(fur, -0.35);
    ctx.lineWidth = Math.max(1.5, u * 0.09);
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + sx * u * 0.38, y - u * 0.3);
      ctx.quadraticCurveTo(x + sx * u * 0.7, y - u * 0.5, x + sx * u * 0.75, y - u * 0.9);
      ctx.stroke();
      ball(ctx, x + sx * u * 0.75, y - u * 0.92, u * 0.1, fur);
    }
  } else {
    const ear = animal === 'pig' ? shade(fur, -0.1) : fur;
    ball(ctx, x - u * 0.4, y - u * 0.38, u * 0.2, ear);
    ball(ctx, x + u * 0.4, y - u * 0.38, u * 0.2, ear);
  }
  ball(ctx, x, y, u * 0.52, fur, { glossy: true });
  if (animal === 'pig') oval(ctx, x, y + u * 0.16, u * 0.2, u * 0.13, shade(fur, -0.12));
  else if (animal !== 'frog' && animal !== 'antking') oval(ctx, x, y + u * 0.18, u * 0.2, u * 0.13, CANDY.cream, { line: false });
  if (animal === 'frog') eyes(ctx, x, y - u * 0.42, u * 0.6, u * 0.11, t);
  else eyes(ctx, x, y - u * 0.06, u * 0.36, u * 0.1, t);
  ctx.fillStyle = shade(fur, -0.55);
  ctx.beginPath();
  ctx.arc(x, y + (animal === 'pig' ? u * 0.16 : u * 0.12), u * 0.05, 0, TAU);
  ctx.fill();
  if (animal === 'antking') {
    ctx.beginPath();
    const w = u * 0.36, by = y - u * 0.4;
    ctx.moveTo(x - w, by);
    for (const [dx, dy] of [[-1.1, -0.5], [-0.5, -0.2], [0, -0.62], [0.5, -0.2], [1.1, -0.5], [1, 0]]) ctx.lineTo(x + dx * w, by + dy * u);
    ctx.closePath();
    ctx.fillStyle = CANDY.gold;
    ctx.fill();
    ctx.strokeStyle = shade(CANDY.gold, -0.35);
    ctx.lineWidth = Math.max(1, u * 0.07);
    ctx.lineJoin = 'round';
    ctx.stroke();
    ball(ctx, x, by - u * 0.18, u * 0.08, CANDY.cherry);
  }
}

/** A little candy kart, pointing along a (radians), with its driver. u is about the kart's half-width. */
export function drawKart(ctx, x, y, u, a, colour, animal, t, { air = 0, spin = 0, boost = 0, airMax = R.AIR_S, high = 1, bubble = 0, sip = 0 } = {}) {
  const c = KART_COLOURS[colour] ?? CANDY.strawberry;
  const lift = air > 0 ? Math.sin((1 - air / airMax) * Math.PI) * high : 0;
  const k = 1 + lift * 0.25;
  shadow(ctx, x + u * 0.3 + lift * u * 0.8, y + u * 0.5 + lift * u * 1.2, u * 1.35, u * 0.9, 0.2);
  ctx.save();
  ctx.translate(x, y - lift * u * 0.6);
  ctx.scale(k, k);
  ctx.rotate(a + spin);
  // Boost puff.
  if (boost > 0) {
    for (let i = 0; i < 3; i++) {
      const f = (t * 6 + i / 3) % 1;
      ctx.globalAlpha = (1 - f) * 0.7;
      ball(ctx, -u * (1.5 + f * 1.4), (i - 1) * u * 0.35, u * (0.3 + f * 0.25), [CANDY.strawberry, CANDY.lemon, CANDY.mint][i], { line: false });
    }
    ctx.globalAlpha = 1;
  }
  // Wheels.
  for (const [wx, wy] of [[-0.7, -0.78], [-0.7, 0.78], [0.72, -0.72], [0.72, 0.72]]) {
    rrect(ctx, wx * u - u * 0.3, wy * u - u * 0.2, u * 0.6, u * 0.4, u * 0.14);
    ctx.fillStyle = CANDY.licorice;
    ctx.fill();
  }
  // Body: a rounded candy shell with a stripe.
  rrect(ctx, -u * 1.15, -u * 0.68, u * 2.3, u * 1.36, u * 0.5);
  ctx.fillStyle = c;
  ctx.fill();
  ctx.strokeStyle = shade(c, -0.32);
  ctx.lineWidth = Math.max(1, u * 0.1);
  ctx.stroke();
  rrect(ctx, -u * 1.0, -u * 0.18, u * 2.05, u * 0.36, u * 0.18);
  ctx.fillStyle = CANDY.cream;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Nose bumper.
  ball(ctx, u * 1.1, 0, u * 0.3, shade(c, 0.25), { glossy: true });
  ctx.restore();
  // The driver stays upright.
  drawDriver(ctx, x, y - lift * u * 0.6 - u * 0.15 * k, u * 0.72 * k, animal, t);
  if (sip > 0) {
    // A coffee break: a mug by the mouth, and steam.
    const mx = x + u * 0.72, my = y + u * 0.3 + Math.sin(t * 5) * u * 0.05;
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = u * 0.1;
    ctx.beginPath(); ctx.arc(mx + u * 0.3, my, u * 0.14, 0, TAU); ctx.stroke();
    rrect(ctx, mx - u * 0.26, my - u * 0.28, u * 0.52, u * 0.56, u * 0.1);
    ctx.fillStyle = CANDY.cream; ctx.fill();
    ctx.strokeStyle = shade(CANDY.cream, -0.3); ctx.lineWidth = Math.max(1, u * 0.05); ctx.stroke();
    oval(ctx, mx, my - u * 0.24, u * 0.22, u * 0.08, CANDY.chocolate, { glossy: false, line: false });
    for (let i = 0; i < 3; i++) {
      const f = (t * 0.7 + i / 3) % 1;
      ctx.globalAlpha = (1 - f) * 0.7;
      ball(ctx, mx + Math.sin(t * 3 + i * 2) * u * 0.1, my - u * (0.4 + f * 0.8), u * (0.08 + f * 0.1), '#ffffff', { line: false });
    }
    ctx.globalAlpha = 1;
  }
  if (bubble > 0) {
    const by = y - lift * u * 0.6 - u * 0.1, r = u * 1.75 * k;
    ctx.globalAlpha = bubble < 1.5 ? 0.45 + 0.4 * Math.sin(t * 16) ** 2 : 0.85;
    ctx.beginPath(); ctx.arc(x, by, r, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
    ctx.strokeStyle = CANDY.sky; ctx.lineWidth = Math.max(1.5, u * 0.12); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x - r * 0.5, by - r * 0.52, r * 0.24, r * 0.1, -0.7, 0, TAU);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawBox(ctx, x, y, u, t, i) {
  const bob = Math.sin(t * 3 + i) * u * 0.12;
  shadow(ctx, x + u * 0.2, y + u * 0.8, u * 0.8, u * 0.3, 0.18);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(t * 1.5 + i) * 0.18);
  const c = [CANDY.grape, CANDY.sky, CANDY.tangerine][i % 3];
  rrect(ctx, -u * 0.75, -u * 0.75, u * 1.5, u * 1.5, u * 0.28);
  ctx.fillStyle = c;
  ctx.fill();
  ctx.strokeStyle = shade(c, -0.32);
  ctx.lineWidth = Math.max(1, u * 0.1);
  ctx.stroke();
  ctx.fillStyle = CANDY.cream;
  ctx.fillRect(-u * 0.12, -u * 0.75, u * 0.24, u * 1.5);
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${Math.round(u * 1.05)}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = shade(c, -0.4);
  ctx.lineWidth = u * 0.14;
  ctx.strokeText('?', 0, u * 0.06);
  ctx.fillText('?', 0, u * 0.06);
  ctx.restore();
}

function drawPad(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.a);
  rrect(ctx, -34, -24, 68, 48, 14);
  ctx.fillStyle = shade(CANDY.mint, -0.15);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const on = (Math.floor(t * 6) % 3) === i;
    ctx.strokeStyle = on ? '#fff' : CANDY.cream;
    ctx.globalAlpha = on ? 1 : 0.6;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18 + i * 14, -12);
    ctx.lineTo(-8 + i * 14, 0);
    ctx.lineTo(-18 + i * 14, 12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPuddle(ctx, p) {
  const r = p.r;
  oval(ctx, p.x, p.y, r * 1.1, r * 0.85, CANDY.toffee, { glossy: false, line: false });
  oval(ctx, p.x, p.y, r, r * 0.75, shade(CANDY.toffee, -0.1), { glossy: false });
  oval(ctx, p.x - r * 0.35, p.y - r * 0.3, r * 0.34, r * 0.08, mix(CANDY.toffee, '#ffffff', 0.45), { glossy: false, line: false, rot: -0.35 });
}

function drawBumper(ctx, b, i) {
  const c = [CANDY.cherry, CANDY.lime, CANDY.grape, CANDY.tangerine][i % 4];
  shadow(ctx, b.x + 6, b.y + 10, b.r, b.r * 0.4, 0.2);
  ball(ctx, b.x, b.y, b.r, c, { glossy: true });
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let k = 0; k < 7; k++) {
    const a = hash(i, k) * TAU, d = hash(k, i) * b.r * 0.7;
    ctx.fillRect(b.x + Math.cos(a) * d - 1.5, b.y + Math.sin(a) * d - 1.5, 3, 3);
  }
}

function drawJump(ctx, j, half) {
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.rotate(j.a);
  rrect(ctx, -22, -half, 44, half * 2, 10);
  ctx.fillStyle = CANDY.grape;
  ctx.fill();
  ctx.strokeStyle = shade(CANDY.grape, -0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let y = -half + 8; y < half - 8; y += 22) ctx.fillRect(-14, y, 28, 9);
  ctx.restore();
}

/** A stretch of road with moving arrows: one side whizzes on, the other drags back. */
function drawBelt(ctx, tr, b, t) {
  const { half } = tr;
  for (const side of [-1, 1]) {
    const on = side * b.fast > 0;
    const c = on ? CANDY.mint : CANDY.tangerine;
    ctx.beginPath();
    for (let i = b.from; i <= b.to; i++) {
      const p = tr.pts[i % tr.N], o = side * half * 0.5;
      const x = p.x - Math.sin(p.a) * o, y = p.y + Math.cos(p.a) * o;
      if (i === b.from) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineCap = 'butt';
    ctx.lineWidth = half * 0.92;
    ctx.strokeStyle = shade(c, -0.3);
    ctx.stroke();
    ctx.lineWidth = half * 0.92 - 8;
    ctx.strokeStyle = shade(c, -0.08);
    ctx.stroke();
    const slide = (t * 11) % 9;
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = CANDY.cream;
    for (let i = b.from; i < b.to - 9; i += 9) {
      const p = tr.pts[Math.floor(i + (on ? slide : 9 - slide)) % tr.N], o = side * half * 0.5, d = on ? 1 : -1;
      ctx.save();
      ctx.translate(p.x - Math.sin(p.a) * o, p.y + Math.cos(p.a) * o);
      ctx.rotate(p.a);
      ctx.beginPath(); ctx.moveTo(-6 * d, -13); ctx.lineTo(7 * d, 0); ctx.lineTo(-6 * d, 13); ctx.stroke();
      ctx.restore();
    }
  }
}

/** A spinning teacup set in the road, seen from above. */
function drawCup(ctx, c, t, i) {
  const col = [CANDY.strawberry, CANDY.sky, CANDY.grape, CANDY.mint][i % 4];
  oval(ctx, c.x, c.y, c.r, c.r, mix(col, '#ffffff', 0.45), { glossy: false });
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(t * 2.6 * c.dir);
  for (let k = 0; k < 6; k++) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, c.r * 0.82, (k / 6) * TAU, ((k + 0.5) / 6) * TAU); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
  }
  ctx.strokeStyle = shade(col, -0.25);
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(c.r * 0.98, 0, 11, -1.4, 1.4); ctx.stroke();
  ctx.restore();
  ball(ctx, c.x, c.y, c.r * 0.2, CANDY.cream, { glossy: true });
}

/** A giant cupcake to eat. */
function drawCake(ctx, c, t) {
  const y = c.y + Math.sin(t * 3) * 2;
  shadow(ctx, c.x + 6, c.y + 20, 24, 8, 0.2);
  ctx.beginPath(); ctx.moveTo(c.x - 20, y); ctx.lineTo(c.x + 20, y); ctx.lineTo(c.x + 14, y + 22); ctx.lineTo(c.x - 14, y + 22); ctx.closePath();
  ctx.fillStyle = CANDY.sky; ctx.fill();
  ctx.strokeStyle = shade(CANDY.sky, -0.32); ctx.lineWidth = 2; ctx.stroke();
  oval(ctx, c.x, y - 2, 25, 13, CANDY.strawberry);
  oval(ctx, c.x, y - 13, 17, 11, CANDY.strawberry);
  ball(ctx, c.x, y - 25, 7, CANDY.cherry, { glossy: true });
}

/** A candy cannon, pointing at where it will send you. */
function drawCannon(ctx, c, to, t) {
  const a = Math.atan2(to.y - c.y, to.x - c.x), kick = c.puff > 0 ? -c.puff * 14 : 0;
  shadow(ctx, c.x + 6, c.y + 12, 34, 16, 0.22);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(a);
  for (const wy of [-24, 24]) ball(ctx, -4, wy, 11, CANDY.chocolate);
  rrect(ctx, -30 + kick, -22, 72, 44, 18);
  ctx.fillStyle = CANDY.grape; ctx.fill();
  ctx.strokeStyle = shade(CANDY.grape, -0.32); ctx.lineWidth = 3; ctx.stroke();
  for (let x = -14; x < 30; x += 18) { ctx.fillStyle = CANDY.lemon; ctx.fillRect(x + kick, -21, 7, 42); }
  oval(ctx, 40 + kick, 0, 9, 20, CANDY.licorice, { glossy: false });
  ctx.restore();
  if (c.puff > 0) for (let i = 0; i < 6; i++) {
    const f = 1 - c.puff / 0.6, b = a + (i - 2.5) * 0.35;
    ctx.globalAlpha = 1 - f;
    ball(ctx, c.x + Math.cos(b) * (50 + f * 50), c.y + Math.sin(b) * (50 + f * 50), 9 + f * 10, CANDY.cream, { line: false });
    ctx.globalAlpha = 1;
  }
}

/** Rails across the road with a cookie tunnel at each end. */
function drawRails(ctx, tr, end) {
  ctx.save();
  ctx.translate(tr.x, tr.y);
  ctx.rotate(tr.a + Math.PI / 2);
  for (let x = -end; x < end; x += 18) { rrect(ctx, x, -26, 9, 52, 3); ctx.fillStyle = CANDY.cookie; ctx.fill(); }
  ctx.fillStyle = CANDY.licorice;
  ctx.fillRect(-end, -17, end * 2, 4);
  ctx.fillRect(-end, 13, end * 2, 4);
  ctx.restore();
}
function drawTrain(ctx, tr, end, t) {
  ctx.save();
  ctx.translate(tr.x, tr.y);
  ctx.rotate(tr.a + Math.PI / 2);
  if (tr.on) {
    ctx.save();
    ctx.beginPath(); ctx.rect(-end, -70, end * 2, 140); ctx.clip();
    const cars = 5, w = R.TRAIN.len / cars;
    for (let i = cars - 1; i >= 0; i--) {
      const x = tr.head - (i + 1) * w, c = [CANDY.cherry, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape][i];
      shadow(ctx, x + w / 2 + 5, 16, w * 0.5, 26, 0.18);
      rrect(ctx, x + 3, -26, w - 6, 52, 12);
      ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = shade(c, -0.32); ctx.lineWidth = 3; ctx.stroke();
      if (i) for (let k = 0; k < 4; k++) ball(ctx, x + 18 + (k % 2) * 24, -10 + Math.floor(k / 2) * 20, 9, [CANDY.strawberry, CANDY.lime, CANDY.tangerine, CANDY.sky][(k + i) % 4]);
      else { ball(ctx, x + w * 0.7, 0, 9, CANDY.licorice); ball(ctx, x + w * 0.3, 0, 12, CANDY.gold, { glossy: true }); }
    }
    ctx.restore();
  }
  for (const d of [-1, 1]) {
    rrect(ctx, d * end - 26, -42, 52, 84, 20);
    ctx.fillStyle = CANDY.cookie; ctx.fill();
    ctx.strokeStyle = shade(CANDY.cookie, -0.32); ctx.lineWidth = 4; ctx.stroke();
    // Warning lights: they blink as the train comes.
    const soon = tr.on || tr.head > -end - 1.2 * R.TRAIN.speed && tr.head < end;
    for (const s2 of [-1, 1]) ball(ctx, d * (end - 40), s2 * 44, 8, soon && Math.floor(t * 5) % 2 === (s2 > 0 ? 1 : 0) ? CANDY.cherry : CANDY.cream, { glossy: true });
  }
  ctx.restore();
}

function drawTent(ctx, x, y, u, c) {
  shadow(ctx, x + u * 0.3, y + u * 0.4, u * 1.1, u * 0.5, 0.2);
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? CANDY.cream : c;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, u, (i / 8) * TAU, ((i + 1) / 8) * TAU);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = shade(c, -0.3);
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.beginPath();
  ctx.arc(0, 0, u, 0, TAU);
  ctx.stroke();
  ball(ctx, 0, 0, u * 0.14, CANDY.gold, { glossy: true });
  ctx.restore();
}

/** Things on the grass (tents, balloons, lamps), placed once per track, away from the road. */
function scenery(s) {
  const tr = s.track;
  if (tr.scenery) return tr.scenery;
  const out = [];
  const { minX, minY, maxX, maxY } = tr.box;
  let n = 0;
  for (let x = minX - 500; x < maxX + 500; x += 150) {
    for (let y = minY - 500; y < maxY + 500; y += 150) {
      n++;
      const px = x + (hash(n, 1) - 0.5) * 120, py = y + (hash(n, 2) - 0.5) * 120;
      let d = Infinity;
      for (let i = 0; i < tr.N; i += 3) d = Math.min(d, Math.hypot(tr.pts[i].x - px, tr.pts[i].y - py));
      if (s.bridge) d = Math.min(d, Math.hypot((s.bridge.a.x + s.bridge.b.x) / 2 - px, (s.bridge.a.y + s.bridge.b.y) / 2 - py) - 120);
      if (d < tr.half + 70) continue;
      const r = hash(n, 3);
      out.push({ x: px, y: py, kind: r < 0.18 ? 'tent' : r < 0.32 ? 'balloon' : r < 0.42 ? 'lamp' : 'flower', c: [CANDY.strawberry, CANDY.sky, CANDY.lemon, CANDY.grape, CANDY.mint][n % 5], n });
    }
  }
  // Lamps along the road for the night race.
  for (let i = 0; i < tr.N; i += 22) {
    const p = tr.pts[i];
    const side = i % 44 ? 1 : -1;
    out.push({ x: p.x - Math.sin(p.a) * side * (tr.half + 26), y: p.y + Math.cos(p.a) * side * (tr.half + 26), kind: 'lamp', c: CANDY.gold, n: i });
  }
  tr.scenery = out;
  return out;
}

export function createScene() {
  let t = 0;
  let view = { k: 1, cx: 0, cy: 0, W: 0, H: 0 };
  let cam = null;
  let pops = [];
  return {
    reset() { cam = null; pops = []; },
    update(dt) {
      t += dt;
      for (const p of pops) p.t += dt;
      pops = pops.filter((p) => p.t < 0.9);
    },
    onEvent(e, s) {
      if (['boost', 'item', 'bonk', 'boing', 'jump', 'splash', 'cake', 'cannon', 'land', 'rocket', 'bubble', 'bubblepop'].includes(e.type)) pops.push({ x: s.me.x, y: s.me.y, t: 0, type: e.type });
    },
    /** A screen point on the fairground. */
    toField(x, y) {
      return { x: (x - view.W / 2) / view.k + view.cx, y: (y - view.H / 2) / view.k + view.cy };
    },
    draw(ctx, s, W, H, _now, pad = { top: 84, bottom: 24 }) {
      const night = !!s.level.night;
      const tr = s.track, half = tr.half;
      const me = s.me;
      // Camera: on your kart, looking a little ahead.
      const k = Math.max(0.62, Math.min(1.2, Math.min(W, H - pad.top) / 560));
      const want = { x: me.x + me.vx * 0.35, y: me.y + me.vy * 0.35 };
      if (!cam) cam = { ...want };
      cam.x += (want.x - cam.x) * 0.12;
      cam.y += (want.y - cam.y) * 0.12;
      const cy = cam.y - (pad.top - pad.bottom) / 2 / k;
      view = { k, cx: cam.x, cy, W, H };

      const look = THEMES[s.level.theme];
      const ground = look?.ground ?? (night ? EARTH.grassDark : EARTH.grass);
      ctx.fillStyle = night ? shade(ground, -0.45) : ground;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(k, k);
      ctx.translate(-cam.x, -cy);
      const vx0 = cam.x - W / 2 / k - 200, vx1 = cam.x + W / 2 / k + 200, vy0 = cy - H / 2 / k - 200, vy1 = cy + H / 2 / k + 200;
      const seen = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;

      // Grass speckles.
      ctx.fillStyle = look ? (night ? shade(look.speck, -0.45) : look.speck) : EARTH.grassLight;
      for (let gx = Math.floor(vx0 / 90) * 90; gx < vx1; gx += 90) {
        for (let gy = Math.floor(vy0 / 90) * 90; gy < vy1; gy += 90) {
          const h = hash(gx, gy);
          ctx.fillRect(gx + h * 60, gy + hash(gy, gx) * 60, 10, 4);
        }
      }
      // The chocolate stream under the shortcut bridge.
      if (s.bridge) {
        const b = s.bridge, mx = (b.a.x + b.b.x) / 2, my = (b.a.y + b.b.y) / 2;
        const ang = Math.atan2(b.b.y - b.a.y, b.b.x - b.a.x);
        const len = Math.hypot(b.b.x - b.a.x, b.b.y - b.a.y);
        oval(ctx, mx, my, len * 0.34, b.w * 1.7, CANDY.chocolate, { rot: ang });
        oval(ctx, mx - 20, my - 14, len * 0.2, b.w * 0.5, shade(CANDY.chocolate, 0.15), { rot: ang, line: false });
      }
      // The road: kerb, stripes, road, centre dashes.
      const path = () => {
        ctx.beginPath();
        tr.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
      };
      ctx.lineJoin = 'round';
      ctx.lineCap = 'butt';
      path();
      ctx.strokeStyle = 'rgba(60,40,20,0.12)';
      ctx.lineWidth = half * 2 + 30;
      ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = half * 2 + 22;
      ctx.stroke();
      ctx.setLineDash([28, 28]);
      ctx.strokeStyle = CANDY.cherry;
      ctx.stroke();
      ctx.setLineDash([]);
      const roadC = s.level.ice ? mix(CANDY.sky, '#ffffff', 0.55) : look?.road ?? CANDY.peanut;
      ctx.strokeStyle = roadC;
      ctx.lineWidth = half * 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 4;
      ctx.setLineDash([24, 30]);
      ctx.stroke();
      ctx.setLineDash([]);
      // The wafer bridge.
      if (s.bridge) {
        const b = s.bridge, ang = Math.atan2(b.b.y - b.a.y, b.b.x - b.a.x), len = Math.hypot(b.b.x - b.a.x, b.b.y - b.a.y);
        ctx.save();
        ctx.translate(b.a.x, b.a.y);
        ctx.rotate(ang);
        rrect(ctx, 0, -b.w / 2, len, b.w, 10);
        ctx.fillStyle = CANDY.cookie;
        ctx.fill();
        ctx.strokeStyle = shade(CANDY.cookie, -0.3);
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = shade(CANDY.cookie, -0.15);
        ctx.lineWidth = 2;
        for (let x = 16; x < len; x += 22) { ctx.beginPath(); ctx.moveTo(x, -b.w / 2 + 4); ctx.lineTo(x, b.w / 2 - 4); ctx.stroke(); }
        ctx.restore();
      }
      // Start line: a chequered strip.
      {
        const p = tr.pts[0];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        const sq = 12;
        for (let yy = -half; yy < half; yy += sq) {
          for (let xx = 0; xx < 2; xx++) {
            ctx.fillStyle = (Math.round((yy + half) / sq) + xx) % 2 ? CANDY.licorice : '#fff';
            ctx.fillRect(-sq + xx * sq, yy, sq, Math.min(sq, half - yy));
          }
        }
        ctx.restore();
      }
      for (const b of s.belts) drawBelt(ctx, tr, b, t);
      // Things on the road.
      s.cups.forEach((c, i) => { if (seen(c.x, c.y)) drawCup(ctx, c, t, i); });
      const end = R.railEnd(s);
      for (const r of s.trains) if (seen(r.x, r.y)) drawRails(ctx, r, end);
      for (const p of s.pads) if (seen(p.x, p.y)) drawPad(ctx, p, t);
      for (const j of s.jumps) if (seen(j.x, j.y)) drawJump(ctx, j, half);
      for (const p of s.puddles) if (seen(p.x, p.y)) drawPuddle(ctx, p);
      s.boxes.forEach((b, i) => { if (b.back <= 0 && seen(b.x, b.y)) drawBox(ctx, b.x, b.y, 16, t, i); });
      s.bumpers.forEach((b, i) => { if (seen(b.x, b.y)) drawBumper(ctx, b, i); });
      for (const c of s.cakes) if (c.back <= 0 && seen(c.x, c.y)) drawCake(ctx, c, t);
      for (const c of s.cannons) if (seen(c.x, c.y)) drawCannon(ctx, c, tr.pts[c.to], t);
      s.rollers.forEach((r, i) => {
        if (!seen(r.x, r.y)) return;
        const c = [CANDY.cherry, CANDY.sky, CANDY.lime, CANDY.tangerine][i % 4];
        shadow(ctx, r.x + 8, r.y + 14, r.r, r.r * 0.5, 0.22);
        ball(ctx, r.x, r.y, r.r, c, { glossy: true });
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.side * 3);
        for (let q = 0; q < 6; q++) ball(ctx, Math.cos(q * 1.047) * r.r * 0.6, Math.sin(q * 1.047) * r.r * 0.6, 3.5, CANDY.cream, { line: false });
        ctx.restore();
      });

      // Things on the grass.
      for (const o of scenery(s)) {
        if (!seen(o.x, o.y)) continue;
        if (o.kind === 'tent') drawTent(ctx, o.x, o.y, 48, o.c);
        else if (o.kind === 'balloon') {
          const bob = Math.sin(t * 2 + o.n) * 5;
          ctx.strokeStyle = 'rgba(80,50,40,0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(o.x, o.y + 30); ctx.lineTo(o.x, o.y + bob); ctx.stroke();
          shadow(ctx, o.x + 12, o.y + 32, 10, 4, 0.15);
          oval(ctx, o.x, o.y + bob - 8, 16, 19, o.c, { glossy: true });
        } else if (o.kind === 'lamp') {
          shadow(ctx, o.x + 4, o.y + 6, 9, 4, 0.2);
          ball(ctx, o.x, o.y, 8, night ? CANDY.lemon : CANDY.cream, { glossy: true });
        } else if (s.level.theme === 'moon') {
          const r = 14 + (o.n % 5) * 5;
          oval(ctx, o.x, o.y, r, r * 0.8, shade(ground, night ? -0.55 : -0.1), { glossy: false, line: false });
          oval(ctx, o.x + 2, o.y + 3, r * 0.8, r * 0.6, shade(ground, night ? -0.4 : 0.12), { glossy: false, line: false });
        } else {
          for (let i = 0; i < 5; i++) ball(ctx, o.x + Math.cos(i * 1.26) * 7, o.y + Math.sin(i * 1.26) * 7, 5, o.c, { line: false });
          ball(ctx, o.x, o.y, 4, CANDY.lemon, { line: false });
        }
      }

      // Gumballs and karts (back to front, so nearer karts sit on top).
      for (const g of s.shots) {
        shadow(ctx, g.x + 4, g.y + 8, 9, 3, 0.2);
        ball(ctx, g.x, g.y, 10, CANDY.cherry, { glossy: true });
      }
      const karts = [...s.karts].sort((a, b) => a.y - b.y);
      for (const kt of karts) {
        const u = R.KART_R * 1.2 * R.sizeOf(kt), f = kt.fly;
        drawKart(ctx, kt.x, kt.y, u, kt.a, kt.colour, kt.animal, t + kt.id, {
          air: f ? Math.max(0.001, 1 - f.t / f.d) : kt.air, airMax: f ? 1 : kt.airMax, high: f ? 2.4 : s.level.moon ? 1.7 : 1,
          spin: kt.spinA, boost: Math.max(kt.boost, kt.rocket), bubble: kt.bubble, sip: kt.sip,
        });
      }
      for (const r of s.trains) if (seen(r.x, r.y)) drawTrain(ctx, r, end, t);
      // "You" marker.
      {
        const y = me.y - 46 * R.sizeOf(me) + Math.sin(t * 4) * 3;
        ctx.fillStyle = CANDY.strawberry;
        ctx.beginPath();
        ctx.moveTo(me.x - 8, y);
        ctx.lineTo(me.x + 8, y);
        ctx.lineTo(me.x, y + 10);
        ctx.closePath();
        ctx.fill();
      }
      // Little pops where things happen.
      for (const p of pops) {
        const f = p.t / 0.9;
        ctx.globalAlpha = 1 - f;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + f;
          sparkle(ctx, p.x + Math.cos(a) * (20 + f * 40), p.y + Math.sin(a) * (20 + f * 40), 7, t, [CANDY.lemon, CANDY.strawberry, CANDY.mint][i % 3]);
        }
        ctx.globalAlpha = 1;
      }

      // Night: dark all round, with your headlights and the fair lamps aglow.
      if (night) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const o of scenery(s)) {
          if (o.kind !== 'lamp' || !seen(o.x, o.y)) continue;
          const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, 90);
          g.addColorStop(0, 'rgba(255,216,74,0.35)');
          g.addColorStop(1, 'rgba(255,216,74,0)');
          ctx.fillStyle = g;
          ctx.fillRect(o.x - 90, o.y - 90, 180, 180);
        }
        ctx.restore();
      }
      ctx.restore();
      if (night) {
        const sx = (me.x - cam.x) * k + W / 2, sy = (me.y - cy) * k + H / 2;
        const g = ctx.createRadialGradient(sx, sy, 60 * k, sx, sy, 380 * k);
        g.addColorStop(0, 'rgba(20,10,40,0)');
        g.addColorStop(1, 'rgba(20,10,40,0.6)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      // Wind: streaks blowing the way it pushes.
      if (s.gust.k > 0) {
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(s.gust.a);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.globalAlpha = s.gust.k * 0.8;
        const L = Math.hypot(W, H);
        for (let i = 0; i < 16; i++) {
          const x = ((hash(i, 5) * L + t * 520) % L) - L / 2, y = (hash(i, 9) - 0.5) * L;
          ctx.beginPath(); ctx.moveTo(x - 60, y); ctx.quadraticCurveTo(x - 20, y - 12, x + 40, y); ctx.stroke();
        }
        ctx.restore();
      }

      // The mini map (bottom left).
      {
        const { minX, minY, maxX, maxY } = tr.box;
        const size = Math.min(150, W * 0.3);
        const mk = size / Math.max(maxX - minX, maxY - minY);
        const mw = (maxX - minX) * mk, mh = (maxY - minY) * mk;
        const ox = 12, oy = H - pad.bottom - mh - 64;
        ctx.save();
        ctx.globalAlpha = 0.9;
        rrect(ctx, ox - 8, oy - 8, mw + 16, mh + 16, 14);
        ctx.fillStyle = 'rgba(255,248,236,0.85)';
        ctx.fill();
        ctx.beginPath();
        tr.pts.forEach((p, i) => { const x = ox + (p.x - minX) * mk, y = oy + (p.y - minY) * mk; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.closePath();
        ctx.strokeStyle = CANDY.caramel;
        ctx.lineWidth = 5;
        ctx.stroke();
        if (s.bridge) {
          ctx.beginPath();
          ctx.moveTo(ox + (s.bridge.a.x - minX) * mk, oy + (s.bridge.a.y - minY) * mk);
          ctx.lineTo(ox + (s.bridge.b.x - minX) * mk, oy + (s.bridge.b.y - minY) * mk);
          ctx.strokeStyle = CANDY.cookie;
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        for (const kt of s.karts) {
          ball(ctx, ox + (kt.x - minX) * mk, oy + (kt.y - minY) * mk, kt.me ? 6 : 4.5, KART_COLOURS[kt.colour], { line: kt.me });
        }
        ctx.restore();
      }

      // The countdown.
      if (s.phase === 'count' || (s.phase === 'play' && s.t < R.COUNT_S + 0.8)) {
        const word = s.phase === 'count' ? String(Math.ceil(s.count)) : 'GO!';
        const f = s.phase === 'count' ? s.count % 1 : 1 - (s.t - R.COUNT_S) / 0.8;
        ctx.save();
        ctx.font = `800 ${Math.round(Math.min(W, H) * 0.2)}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = Math.max(0, Math.min(1, f * 1.5));
        ctx.lineWidth = 10;
        ctx.strokeStyle = CANDY.chocolate;
        ctx.strokeText(word, W / 2, H * 0.42);
        ctx.fillStyle = word === 'GO!' ? CANDY.lime : CANDY.lemon;
        ctx.fillText(word, W / 2, H * 0.42);
        ctx.restore();
      }
    },
  };
}
