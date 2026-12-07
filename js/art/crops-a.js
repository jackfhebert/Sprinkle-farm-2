// Crops, tiers 1–9. Art units: tile is 64 wide, origin at the planting spot,
// up is -y. Each draw(ctx, p, t, o) grows from p=0 to p=1; o.ready, o.phase.
import { CANDY, EARTH, SPRINKLES } from './palette.js';
import { ball, oval, stem, leaf, sparkle, sprinkle, outline, litFill, gloss, shade, mix, ease, range, hash, rrect, paint, tube } from './kit.js';
import { early, readySparkles, vinePath, vinePoint } from './crop-kit.js';

// 1 ── Sprinkle Tree ─────────────────────────────────────────────────────────
export function sprinkleTree(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 1);
  if (g <= 0) return;
  const h = 8 + 26 * ease.out(range(p, 0.25, 0.8));
  const R = 5 + 14 * ease.out(range(p, 0.3, 0.9));
  stem(ctx, 0, 0, h + R * 0.4, 6 + 3 * g, EARTH.bark);
  const cy = -h - R * 0.55;
  const green = mix(EARTH.leaf, EARTH.leafDark, 0.15);
  ball(ctx, -R * 0.62, cy + R * 0.2, R * 0.72, green, { glossy: false });
  ball(ctx, R * 0.62, cy + R * 0.2, R * 0.72, green, { glossy: false });
  ball(ctx, 0, cy - R * 0.2, R * 0.9, EARTH.leaf, { glossy: false });
  const f = ease.back(range(p, 0.62, 1));
  if (f > 0) {
    const fr = R * 1.05 * f, top = cy - R * 0.25;
    const pink = mix(CANDY.cream, CANDY.bubblegum, range(p, 0.62, 1));
    dripCap(ctx, 0, top, fr, pink, [0.42, 0.18, 0.5, 0.15, 0.38]);
    const sp = range(p, 0.9, 1);
    for (let i = 0; i < 14 && sp > 0; i++) {
      if (hash(i, 5) > sp) continue;
      const a = Math.PI + 0.25 + hash(i, 1) * (Math.PI - 0.5);
      const rr = fr * (0.25 + 0.65 * hash(i, 2));
      sprinkle(ctx, Math.cos(a) * rr, top + Math.sin(a) * rr * 0.9, 3.6, hash(i, 3) * 6, SPRINKLES[i % SPRINKLES.length]);
    }
  }
  if (o.ready) readySparkles(ctx, t, cy - R, R * 1.3);
}

/** A dome of frosting/ganache with drips along its bottom edge. */
export function dripCap(ctx, x, top, fr, color, drips) {
  ctx.beginPath();
  ctx.moveTo(x - fr, top);
  ctx.arc(x, top, fr, Math.PI, 0);
  const n = drips.length;
  for (let i = 0; i < n; i++) {
    const x0 = x + fr - (i / n) * 2 * fr, x1 = x + fr - ((i + 1) / n) * 2 * fr;
    const d = drips[i] * fr;
    ctx.bezierCurveTo(x0, top + d * 1.5, x1, top + d * 1.5, x1, top);
  }
  ctx.closePath();
  paint(ctx, color, x, top - fr * 0.3, fr, 1.5);
  gloss(ctx, x, top - fr * 0.35, fr * 0.9);
}

// 2 ── Donut Bush ────────────────────────────────────────────────────────────
export function donut(ctx, x, y, r, icing, i) {
  if (r <= 0.5) return;
  ball(ctx, x, y, r, '#f0b46a', { glossy: false, line: 1.2 });
  ctx.beginPath();
  for (let k = 0; k <= 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const w = r * (0.8 + 0.07 * Math.sin(a * 5 + i));
    k ? ctx.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w) : ctx.moveTo(x + Math.cos(a) * w, y + Math.sin(a) * w);
  }
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, x, y, r, icing);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = shade(EARTH.leafDark, 0.2);
  ctx.fill();
  outline(ctx, '#f0b46a', 1);
  for (let k = 0; k < 6; k++) {
    const a = hash(i, k) * Math.PI * 2, d = r * (0.45 + 0.25 * hash(k, i));
    sprinkle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.32, a * 3, SPRINKLES[(k + i) % SPRINKLES.length]);
  }
  gloss(ctx, x, y, r, 0.6);
}

/** A round leafy bush of radius R sitting on the ground. */
export function bush(ctx, R, color = EARTH.leaf) {
  const dark = mix(color, EARTH.leafDark, 0.5);
  ball(ctx, -R * 0.8, -R * 0.7, R * 0.72, dark, { glossy: false });
  ball(ctx, R * 0.8, -R * 0.7, R * 0.72, dark, { glossy: false });
  ball(ctx, 0, -R * 1.25, R * 0.85, color, { glossy: false });
  ball(ctx, 0, -R * 0.55, R * 0.75, mix(color, EARTH.leafDark, 0.25), { glossy: false });
  for (let i = 0; i < 4; i++) leaf(ctx, (i - 1.5) * R * 0.5, -R * (1.5 + 0.2 * (i % 2)), R * 0.45, -1.57 + (i - 1.5) * 0.5, color);
}

export function donutBush(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.28, 0.85);
  if (g <= 0) return;
  const R = 5 + 13 * ease.out(g);
  bush(ctx, R);
  const d = ease.back(range(p, 0.55, 1));
  const icings = [CANDY.strawberry, CANDY.chocolate, CANDY.bubblegum];
  [[-0.75, -0.85], [0.7, -0.95], [0, -1.55]].forEach(([sx, sy], i) => {
    donut(ctx, sx * R, sy * R, 6.2 * d, mix(CANDY.cream, icings[i], range(p, 0.7, 1)), i);
  });
  if (o.ready) readySparkles(ctx, t, -R * 1.6, R * 1.2);
}

// 3 ── Cake Vine ─────────────────────────────────────────────────────────────
function cakeSlice(ctx, x, y, k, i) {
  if (k <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate((i - 1) * 0.15);
  ctx.strokeStyle = EARTH.leafDark;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(0, -5);
  ctx.stroke();
  // A wedge: sponge layers with cream between, frosting and a cherry on top.
  rrect(ctx, -7, -5, 14, 11, 2);
  paint(ctx, CANDY.vanilla, 0, 0, 9);
  ctx.fillStyle = CANDY.strawberry;
  ctx.fillRect(-6.4, -0.5, 12.8, 2.2);
  ctx.fillStyle = shade(CANDY.vanilla, 0.12);
  ctx.fillRect(-6.4, 3.6, 12.8, 1);
  rrect(ctx, -7.5, -6.5, 15, 3.5, 1.8);
  paint(ctx, '#ffffff', 0, -5, 8, 1);
  ball(ctx, 0, -8.5, 2.6, CANDY.cherry, { line: 1 });
  ctx.restore();
}

export function cakeVine(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 0.85);
  if (g <= 0) return;
  const h = 8 + 40 * ease.out(g), amp = 7;
  tube(ctx, () => vinePath(ctx, h, amp, 6, 0.5), EARTH.leafDark, 3.2);
  // Curly tendrils and leaves along the vine.
  for (let i = 1; i <= 4; i++) {
    const k = i / 5;
    if (k > g + 0.1) continue;
    const [x, y] = vinePoint(k, h, amp, 6, 0.5);
    leaf(ctx, x, y, 9 * ease.out(range(g, k - 0.1, k + 0.2)), i % 2 ? -0.4 : -2.7, EARTH.leaf);
  }
  const d = ease.back(range(p, 0.55, 1));
  [0.42, 0.68, 0.94].forEach((k, i) => {
    const [x, y] = vinePoint(k, h, amp, 6, 0.5);
    cakeSlice(ctx, x + (i % 2 ? -8 : 8), y + 9, d * (0.85 + 0.1 * i), i);
  });
  if (o.ready) readySparkles(ctx, t, -h, 16);
}

// 4 ── Lollipop Sunflower ────────────────────────────────────────────────────
export function lollipopSunflower(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 1);
  if (g <= 0) return;
  const h = 8 + 42 * ease.out(range(p, 0.22, 0.8));
  stem(ctx, 0, 0, h, 4, EARTH.leafDark);
  const lk = ease.back(range(p, 0.3, 0.7));
  leaf(ctx, 0, -h * 0.3, 15 * lk, -2.7, EARTH.leaf);
  leaf(ctx, 0, -h * 0.45, 14 * lk, -0.45, EARTH.leaf);
  const open = ease.back(range(p, 0.55, 0.95));
  const bud = range(p, 0.35, 0.55) * (1 - range(p, 0.58, 0.7));
  if (bud > 0) ball(ctx, 0, -h, 5 * bud + 1, EARTH.leaf, { glossy: false });
  if (open <= 0) return;
  const R = 10 * open;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.15;
    oval(ctx, Math.cos(a) * R * 1.25, -h + Math.sin(a) * R * 1.25, R * 0.55, R * 0.25, CANDY.lemon, { rot: a, glossy: false, line: 1 });
  }
  // The lollipop face: white disc with a strawberry swirl.
  ball(ctx, 0, -h, R, '#ffffff', { glossy: false });
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 5; a += 0.2) {
    const r = (a / (Math.PI * 5)) * R * 0.92;
    ctx.lineTo(Math.cos(a + t * 0.4) * r, -h + Math.sin(a + t * 0.4) * r);
  }
  ctx.strokeStyle = mix(CANDY.cream, CANDY.strawberry, range(p, 0.7, 1));
  ctx.lineWidth = R * 0.22;
  ctx.lineCap = 'round';
  ctx.stroke();
  gloss(ctx, 0, -h, R);
  if (o.ready) readySparkles(ctx, t, -h - R, R * 1.6);
}

// 5 ── Brownie Tree ──────────────────────────────────────────────────────────
function brownie(ctx, x, y, w, i, drizzle) {
  if (w <= 0.6) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((hash(i, 9) - 0.5) * 0.5);
  rrect(ctx, -w / 2, -w / 2, w, w, w * 0.18);
  paint(ctx, CANDY.darkChocolate, 0, 0, w * 0.7);
  // Crackly top.
  ctx.strokeStyle = shade(CANDY.chocolate, -0.25);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -w * 0.15);
  ctx.lineTo(0, -w * 0.25);
  ctx.lineTo(w * 0.25, -w * 0.05);
  ctx.stroke();
  if (drizzle > 0) {
    ctx.globalAlpha = drizzle;
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k <= 4; k++) ctx.lineTo(-w * 0.38 + k * w * 0.19, k % 2 ? w * 0.1 : -w * 0.15);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function brownieTree(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 1);
  if (g <= 0) return;
  const h = 10 + 30 * ease.out(range(p, 0.25, 0.8));
  const R = 5 + 15 * ease.out(range(p, 0.3, 0.85));
  stem(ctx, 0, 0, h + R * 0.3, 7 + 4 * g, shade(EARTH.bark, 0.25));
  const cy = -h - R * 0.5;
  ball(ctx, -R * 0.6, cy + R * 0.2, R * 0.7, EARTH.leafDark, { glossy: false });
  ball(ctx, R * 0.6, cy + R * 0.2, R * 0.7, EARTH.leafDark, { glossy: false });
  ball(ctx, 0, cy - R * 0.25, R * 0.85, mix(EARTH.leaf, EARTH.leafDark, 0.4), { glossy: false });
  const b = ease.back(range(p, 0.55, 1));
  const drizzle = range(p, 0.9, 1);
  [[-0.7, 0.1], [0.65, 0.05], [0, -0.55], [-0.25, 0.45], [0.35, -0.1]].forEach(([dx, dy], i) => brownie(ctx, dx * R, cy + dy * R, 9 * b, i, drizzle));
  if (o.ready) {
    // Crumbs orbiting, like v1.
    for (let i = 0; i < 4; i++) {
      const a = t * 1.5 + i * 1.6;
      ball(ctx, Math.cos(a) * R * 1.3, cy + Math.sin(a) * R * 0.5, 1.4, CANDY.chocolate, { glossy: false, line: 0.6 });
    }
    readySparkles(ctx, t, cy - R, R * 1.3);
  }
}

// 6 ── Macaron Mushroom ──────────────────────────────────────────────────────
function macaron(ctx, x, y, r, color) {
  if (r <= 0.5) return;
  const filling = CANDY.cream;
  oval(ctx, x, y + r * 0.32, r, r * 0.38, color, { glossy: false, line: 1.2 });
  rrect(ctx, x - r * 0.92, y - r * 0.1, r * 1.84, r * 0.34, r * 0.15);
  paint(ctx, filling, x, y, r, 1);
  // Ruffled "feet" under the top shell.
  ctx.fillStyle = shade(color, 0.12);
  for (let k = 0; k < 7; k++) {
    ctx.beginPath();
    ctx.arc(x - r * 0.8 + k * r * 0.27, y - r * 0.12, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.16, r, r * 0.62, 0, Math.PI, 0);
  ctx.closePath();
  paint(ctx, color, x, y - r * 0.4, r, 1.3);
  gloss(ctx, x, y - r * 0.38, r * 0.9, 0.7);
}

export function macaronMushroom(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 1);
  if (g <= 0) return;
  const h = 4 + 16 * ease.out(range(p, 0.2, 0.75));
  rrect(ctx, -5, -h, 10, h, [3, 3, 4, 4]);
  paint(ctx, CANDY.cream, 0, -h / 2, 8);
  const cap = ease.back(range(p, 0.3, 0.95));
  macaron(ctx, 0, -h - 2, 15 * cap, mix(CANDY.cream, CANDY.bubblegum, range(p, 0.45, 1)));
  const babies = ease.back(range(p, 0.65, 1));
  if (babies > 0) {
    rrect(ctx, -17, -6, 4, 6, 1.5);
    paint(ctx, CANDY.cream, -15, -3, 4, 1);
    macaron(ctx, -15, -8, 6 * babies, CANDY.mint);
    rrect(ctx, 13, -5, 4, 5, 1.5);
    paint(ctx, CANDY.cream, 15, -2.5, 4, 1);
    macaron(ctx, 15, -7, 5 * babies, CANDY.lemon);
  }
  if (o.ready) readySparkles(ctx, t, -h - 14, 18);
}

// 7 ── Cookie Cactus ─────────────────────────────────────────────────────────
function chips(ctx, x0, y0, w, h, seedN, n) {
  for (let i = 0; i < n; i++) {
    const x = x0 + w * (0.2 + 0.6 * hash(seedN, i, 1));
    const y = y0 + h * (0.1 + 0.8 * hash(seedN, i, 2));
    ball(ctx, x, y, 1.4, CANDY.darkChocolate, { glossy: false, line: 0.5 });
  }
}

export function cookieCactus(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 1);
  if (g <= 0) return;
  const h = 8 + 32 * ease.out(range(p, 0.22, 0.8)), w = 8 + 6 * g;
  const color = mix(EARTH.leaf, CANDY.cookie, range(p, 0.4, 0.9));
  const arm = ease.back(range(p, 0.45, 0.85));
  if (arm > 0) {
    // Left arm (lower) and right arm (higher), each an L of two rounded bars.
    const L = 10 * arm;
    rrect(ctx, -w / 2 - L, -h * 0.45, L + 2, 6, 3);
    paint(ctx, color, -w / 2 - L / 2, -h * 0.42, L);
    rrect(ctx, -w / 2 - L, -h * 0.45 - 9 * arm, 6, 9 * arm + 6, 3);
    paint(ctx, color, -w / 2 - L + 3, -h * 0.5, 8);
    rrect(ctx, w / 2 - 2, -h * 0.65, L, 6, 3);
    paint(ctx, color, w / 2 + L / 2, -h * 0.62, L);
    rrect(ctx, w / 2 + L - 6, -h * 0.65 - 8 * arm, 6, 8 * arm + 6, 3);
    paint(ctx, color, w / 2 + L - 3, -h * 0.7, 8);
  }
  rrect(ctx, -w / 2, -h, w, h, [w / 2, w / 2, 2, 2]);
  paint(ctx, color, 0, -h / 2, h * 0.6);
  // Ribs.
  ctx.strokeStyle = shade(color, 0.18);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-w * 0.18, -h + 3);
  ctx.lineTo(-w * 0.18, -2);
  ctx.moveTo(w * 0.18, -h + 3);
  ctx.lineTo(w * 0.18, -2);
  ctx.stroke();
  const c = range(p, 0.6, 1);
  if (c > 0) chips(ctx, -w / 2, -h, w, h, 7, Math.round(7 * c));
  const fl = ease.back(range(p, 0.85, 1));
  if (fl > 0) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ball(ctx, Math.cos(a) * 3.5 * fl, -h - 1 + Math.sin(a) * 3.5 * fl, 2.6 * fl, CANDY.bubblegum, { glossy: false, line: 0.8 });
    }
    ball(ctx, 0, -h - 1, 2 * fl, CANDY.lemon, { glossy: false, line: 0.8 });
  }
  if (o.ready) readySparkles(ctx, t, -h - 6, 16);
}

// 8 ── Gumdrop Flower ────────────────────────────────────────────────────────
function gumdrop(ctx, w, h, color) {
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.bezierCurveTo(-w / 2, -h * 1.25, w / 2, -h * 1.25, w / 2, 0);
  ctx.quadraticCurveTo(0, h * 0.22, -w / 2, 0);
  paint(ctx, color, 0, -h * 0.4, w * 0.6, 1.3);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let k = 0; k < 4; k++) ctx.fillRect(-w * 0.3 + k * w * 0.18, -h * (0.35 + 0.3 * (k % 2)), 1.1, 1.1);
  gloss(ctx, 0, -h * 0.45, w * 0.5, 0.65);
}

/** A cute face (two eyes, smile, cheeks) with a periodic blink. */
export function cuteFace(ctx, x, y, t, phase = 0, size = 1) {
  const blink = (t + phase) % 3.7 < 0.12 ? 0.15 : 1;
  ctx.fillStyle = '#4a2a1e';
  ctx.beginPath();
  ctx.ellipse(x - 2.1 * size, y - 0.8 * size, 0.9 * size, 1.3 * blink * size, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 2.1 * size, y - 0.8 * size, 0.9 * size, 1.3 * blink * size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 1 * size, 2 * size, 0.2, Math.PI - 0.2);
  ctx.strokeStyle = '#4a2a1e';
  ctx.lineWidth = 0.9 * size;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,140,0.5)';
  ctx.beginPath();
  ctx.arc(x - 3.6 * size, y + 1.2 * size, 1.2 * size, 0, Math.PI * 2);
  ctx.arc(x + 3.6 * size, y + 1.2 * size, 1.2 * size, 0, Math.PI * 2);
  ctx.fill();
}

export function gumdropFlower(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 1);
  if (g <= 0) return;
  const h = 6 + 30 * ease.out(range(p, 0.25, 0.75));
  const nod = Math.sin(t * 1.3 + (o.phase || 0)) * 2 * g;
  stem(ctx, 0, 0, h, 3.4, EARTH.leafDark, nod);
  const lk = ease.back(range(p, 0.35, 0.7));
  leaf(ctx, 0, -h * 0.35, 12 * lk, -2.6, EARTH.leaf);
  leaf(ctx, 0, -h * 0.5, 11 * lk, -0.5, EARTH.leaf);
  const hx = nod, hy = -h;
  const open = ease.back(range(p, 0.6, 0.95));
  const bud = range(p, 0.35, 0.6) * (1 - range(p, 0.62, 0.75));
  if (bud > 0) oval(ctx, hx, hy - 3, 4.5 * bud + 1, 6 * bud + 1, EARTH.leaf, { glossy: false });
  if (open > 0) {
    const colors = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.grape];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      ctx.save();
      ctx.translate(hx + Math.cos(a - Math.PI / 2) * 6 * open, hy + Math.sin(a - Math.PI / 2) * 6 * open);
      ctx.rotate(a);
      gumdrop(ctx, 9 * open, 8 * open, colors[i]);
      ctx.restore();
    }
    ball(ctx, hx, hy, 6 * open, CANDY.cream);
    if (o.ready) cuteFace(ctx, hx, hy, t, o.phase || 0);
  }
  if (o.ready) readySparkles(ctx, t, hy - 8, 16);
}

// 9 ── Cotton Candy Cloud ────────────────────────────────────────────────────
export function cottonCandyCloud(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 1);
  if (g <= 0) return;
  const h = 8 + 30 * ease.out(range(p, 0.22, 0.75));
  // A paper stick with a candy stripe.
  rrect(ctx, -2, -h, 4, h, 2);
  paint(ctx, '#ffffff', 0, -h / 2, 6, 1);
  ctx.save();
  rrect(ctx, -2, -h, 4, h, 2);
  ctx.clip();
  ctx.strokeStyle = CANDY.strawberry;
  ctx.lineWidth = 1.4;
  for (let y = -h; y < 0; y += 5) {
    ctx.beginPath();
    ctx.moveTo(-3, y + 3);
    ctx.lineTo(3, y);
    ctx.stroke();
  }
  ctx.restore();
  const c = ease.back(range(p, 0.35, 0.95));
  if (c <= 0) return;
  const bob = Math.sin(t * 1.2 + (o.phase || 0)) * 2;
  const cy = -h - 8 * c + bob;
  const puffs = [[-9, 2, 7], [9, 2, 7], [-4, -4, 8], [5, -5, 8], [0, 3, 8], [0, -10, 6]];
  puffs.forEach(([dx, dy, r], i) => {
    const color = i % 2 ? mix(CANDY.cream, CANDY.sky, 0.55) : mix(CANDY.cream, CANDY.bubblegum, 0.65);
    ball(ctx, dx * c, cy + dy * c, r * c, mix(CANDY.cream, color, range(p, 0.5, 1)), { glossy: i === 5, line: 1 });
  });
  if (o.ready) {
    // Sugar drizzling down like rain.
    for (let i = 0; i < 4; i++) {
      const ph = (t * 0.7 + i / 4) % 1;
      sparkle(ctx, (i - 1.5) * 6, cy + 8 + ph * 18, 2.2, ph * 6, '#ffffff');
    }
    readySparkles(ctx, t, cy - 10, 18);
  }
}
