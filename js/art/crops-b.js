// Crops, tiers 10–17. Same conventions as crops-a.js.
import { CANDY, EARTH } from './palette.js';
import { ball, oval, stem, leaf, sparkle, gloss, shade, mix, ease, range, hash, rrect, paint, tube } from './kit.js';
import { early, readySparkles, vinePath, vinePoint } from './crop-kit.js';

const BEANS = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.grape, CANDY.bubblegum, CANDY.sky];

// 10 ── Jelly Bean Stalk ─────────────────────────────────────────────────────
export function jellyBeanStalk(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 0.85);
  if (g <= 0) return;
  const h = 10 + 50 * ease.out(g);
  tube(ctx, () => vinePath(ctx, h, 6, 7, 0), EARTH.leafDark, 3);
  tube(ctx, () => vinePath(ctx, h * 0.92, 6, 7, Math.PI), EARTH.leaf, 2.6);
  for (let i = 1; i <= 5; i++) {
    const k = i / 6;
    const [x, y] = vinePoint(k, h, 6, 7, i % 2 ? 0 : Math.PI);
    leaf(ctx, x, y, 8 * ease.out(range(g, k - 0.15, k + 0.15)), i % 2 ? -0.5 : -2.6, EARTH.leaf);
  }
  const b = ease.back(range(p, 0.55, 1));
  for (let i = 0; i < 6; i++) {
    const k = 0.25 + i * 0.13;
    const [x, y] = vinePoint(k, h, 6, 7, i % 2 ? 0 : Math.PI);
    const side = i % 2 ? 6 : -6;
    oval(ctx, x + side, y + 2, 4.2 * b, 2.6 * b, BEANS[i], { rot: 0.6 * Math.sign(side), line: 1.1 });
  }
  if (o.ready) readySparkles(ctx, t, -h, 16);
}

// 11 ── Pretzel Palm ─────────────────────────────────────────────────────────
function pretzel(ctx, x, y, r) {
  if (r <= 0.6) return;
  ctx.save();
  ctx.translate(x, y);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.55);
    ctx.bezierCurveTo(-r * 1.4, -r * 0.9, -r * 0.1, -r * 1.1, 0, -r * 0.15);
    ctx.bezierCurveTo(r * 0.1, -r * 1.1, r * 1.4, -r * 0.9, r * 0.85, r * 0.55);
    ctx.moveTo(-r * 0.85, r * 0.55);
    ctx.lineTo(r * 0.45, -r * 0.3);
    ctx.moveTo(r * 0.85, r * 0.55);
    ctx.lineTo(-r * 0.45, -r * 0.3);
  };
  tube(ctx, path, '#b8692c', r * 0.32);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) ctx.fillRect(-r * 0.9 + i * r * 0.42, -r * (0.55 + 0.25 * (i % 2)), 1.2, 1.2);
  ctx.restore();
}

export function pretzelPalm(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 1);
  if (g <= 0) return;
  const h = 10 + 44 * ease.out(range(p, 0.2, 0.8));
  const bend = 6 * g;
  // Segmented trunk.
  const segs = Math.max(2, Math.round(h / 7));
  for (let i = 0; i < segs; i++) {
    const k0 = i / segs, k1 = (i + 1) / segs;
    const x0 = bend * k0 * k0, x1 = bend * k1 * k1;
    const w0 = 8 - 3 * k0, w1 = 8 - 3 * k1;
    ctx.beginPath();
    ctx.moveTo(x0 - w0 / 2, -h * k0);
    ctx.lineTo(x1 - w1 / 2 - 0.6, -h * k1);
    ctx.lineTo(x1 + w1 / 2 + 0.6, -h * k1);
    ctx.lineTo(x0 + w0 / 2, -h * k0);
    ctx.closePath();
    paint(ctx, i % 2 ? EARTH.bark : shade(EARTH.bark, -0.12), x0, -h * (k0 + k1) / 2, 6, 1.1);
  }
  const top = [bend, -h];
  const f = ease.back(range(p, 0.35, 0.85));
  [-2.9, -2.3, -1.6, -0.9, -0.25].forEach((a, i) => {
    leaf(ctx, top[0], top[1], (20 + (i % 2) * 4) * f, a + Math.sin(t * 1.4 + i) * 0.05, i % 2 ? EARTH.leafDark : EARTH.leaf);
  });
  const pr = ease.back(range(p, 0.6, 1));
  pretzel(ctx, top[0] - 7, top[1] + 6, 6 * pr);
  pretzel(ctx, top[0] + 7, top[1] + 7, 6 * pr);
  pretzel(ctx, top[0], top[1] + 10, 5 * pr);
  if (o.ready) readySparkles(ctx, t, top[1] - 6, 20);
}

// 12 ── Marshmallow Mound ────────────────────────────────────────────────────
function marshmallow(ctx, x, y, k, color, toasted = 0) {
  if (k <= 0.05) return;
  const w = 11 * k, h = 9 * k;
  rrect(ctx, x - w / 2, y - h, w, h, w * 0.3);
  paint(ctx, color, x, y - h / 2, w);
  oval(ctx, x, y - h + 1.5 * k, w / 2 - 0.5, 2.6 * k, toasted ? mix(color, CANDY.caramel, toasted) : shade(color, -0.15), { glossy: false, line: 1 });
}

export function marshmallowMound(ctx, p, t, o) {
  early(ctx, p, t);
  if (p < 0.2) return;
  const colors = ['#ffffff', mix('#ffffff', CANDY.bubblegum, 0.35), mix('#ffffff', CANDY.mint, 0.35)];
  const layout = [[-11, 0], [0, 0], [11, 0], [-5.5, -9], [5.5, -9], [0, -18]];
  layout.forEach(([x, y], i) => {
    const k = ease.back(range(p, 0.2 + i * 0.11, 0.38 + i * 0.11));
    marshmallow(ctx, x, y, k, colors[i % 3], i === 5 ? range(p, 0.9, 1) : 0);
  });
  if (o.ready) {
    // A wisp of toasty steam from the top marshmallow.
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.5 + i / 2) % 1;
      ctx.fillStyle = `rgba(255,255,255,${(1 - ph) * 0.6})`;
      ctx.beginPath();
      ctx.arc(Math.sin(ph * 5 + i) * 3, -30 - ph * 14, 1.5 + ph * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    readySparkles(ctx, t, -30, 16);
  }
}

// 13 ── Licorice Ladder ──────────────────────────────────────────────────────
export function licoriceLadder(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 0.9);
  if (g <= 0) return;
  const h = 12 + 56 * ease.out(g), lean = 0.08;
  ctx.save();
  ctx.rotate(lean);
  // Twisted red rails.
  for (const x of [-8, 8]) {
    rrect(ctx, x - 2.5, -h, 5, h, 2.5);
    paint(ctx, CANDY.cherry, x, -h / 2, 8, 1.2);
    ctx.save();
    rrect(ctx, x - 2.5, -h, 5, h, 2.5);
    ctx.clip();
    ctx.strokeStyle = shade(CANDY.cherry, 0.3);
    ctx.lineWidth = 1;
    for (let y = -h; y < 0; y += 4) {
      ctx.beginPath();
      ctx.moveTo(x - 3, y + 3);
      ctx.lineTo(x + 3, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Black licorice rungs appear bottom-up.
  const rungs = Math.floor(h / 11);
  for (let i = 0; i < rungs; i++) {
    rrect(ctx, -6, -8 - i * 11, 12, 3.2, 1.6);
    paint(ctx, CANDY.licorice, 0, -6 - i * 11, 6, 1);
  }
  // A green vine climbing the ladder.
  ctx.save();
  ctx.translate(0, 0);
  tube(ctx, () => vinePath(ctx, h * 0.85, 8, 9, 0, range(p, 0.35, 0.9)), EARTH.leaf, 2);
  ctx.restore();
  const wheel = ease.back(range(p, 0.7, 1));
  if (wheel > 0) {
    ball(ctx, 0, -h - 6 * wheel, 7 * wheel, CANDY.licorice, { line: 1.2 });
    ctx.strokeStyle = shade(CANDY.licorice, -0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 6; a += 0.25) {
      const r = (a / (Math.PI * 6)) * 6 * wheel;
      ctx.lineTo(Math.cos(a) * r, -h - 6 * wheel + Math.sin(a) * r);
    }
    ctx.stroke();
    ball(ctx, 0, -h - 6 * wheel, 1.8 * wheel, CANDY.bubblegum, { glossy: false, line: 0.6 });
  }
  ctx.restore();
  if (o.ready) readySparkles(ctx, t, -h - 8, 16);
}

// 14 ── Taffy Tulip ──────────────────────────────────────────────────────────
function taffyPetal(ctx, x, y, w, h, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-w, -h * 0.2, -w * 0.8, -h, 0, -h);
    ctx.bezierCurveTo(w * 0.8, -h, w, -h * 0.2, 0, 0);
  };
  path();
  paint(ctx, color, 0, -h * 0.5, h * 0.6, 1.2);
  ctx.save();
  path();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  for (let k = -h; k < h; k += 4) {
    ctx.beginPath();
    ctx.moveTo(-w, k);
    ctx.lineTo(w, k - w * 1.2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

export function taffyTulip(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 1);
  if (g <= 0) return;
  const h = 8 + 36 * ease.out(range(p, 0.22, 0.75));
  stem(ctx, 0, 0, h, 3.2, EARTH.leafDark);
  const lk = ease.back(range(p, 0.3, 0.65));
  leaf(ctx, 0, -2, 22 * lk, -1.95, EARTH.leaf);
  leaf(ctx, 0, -3, 20 * lk, -1.2, EARTH.leaf);
  const open = ease.back(range(p, 0.45, 0.95));
  if (open <= 0) return;
  const color = mix(EARTH.leaf, mix(CANDY.bubblegum, CANDY.grape, 0.25), range(p, 0.5, 0.9));
  const sway = Math.sin(t * 2 + (o.phase || 0)) * 0.06 * open;
  taffyPetal(ctx, 0, -h + 2, 6 * open, 15 * open, -0.35 + sway, color);
  taffyPetal(ctx, 0, -h + 2, 6 * open, 15 * open, 0.35 + sway, color);
  taffyPetal(ctx, 0, -h + 2, 6.5 * open, 16 * open, sway, shade(color, -0.1));
  if (o.ready) {
    // Wax-paper twists, like a wrapped taffy.
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 7, -h - 6);
      ctx.lineTo(s * 13, -h - 10);
      ctx.lineTo(s * 13, -h - 2);
      ctx.closePath();
      paint(ctx, '#f4f0ff', s * 10, -h - 6, 5, 1);
    }
    readySparkles(ctx, t, -h - 16, 16);
  }
}

// 15 ── Caramel Cane ─────────────────────────────────────────────────────────
export function caramelCane(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 0.95);
  if (g <= 0) return;
  const H = 52;
  // Path: straight up, then a hook to the right. Grows along its length.
  const pts = [];
  for (let i = 0; i <= 20; i++) pts.push([0, -H * 0.8 * (i / 20)]);
  for (let i = 1; i <= 14; i++) {
    const a = Math.PI - (i / 14) * Math.PI * 1.05;
    pts.push([8 + Math.cos(a) * 8, -H * 0.8 - Math.sin(a) * 8]);
  }
  const n = Math.max(2, Math.round(pts.length * ease.out(g)));
  const path = () => {
    ctx.beginPath();
    pts.slice(0, n).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  tube(ctx, path, CANDY.caramel, 8);
  ctx.save();
  path();
  ctx.setLineDash([3.5, 5]);
  ctx.strokeStyle = CANDY.cream;
  ctx.lineWidth = 8;
  ctx.lineCap = 'butt';
  ctx.globalAlpha = range(p, 0.5, 0.9);
  ctx.stroke();
  ctx.restore();
  const lk = ease.back(range(p, 0.25, 0.6));
  leaf(ctx, 0, -2, 12 * lk, -2.5, EARTH.leaf);
  leaf(ctx, 0, -3, 11 * lk, -0.6, EARTH.leaf);
  const drip = range(p, 0.8, 1);
  if (drip > 0) {
    const [ex, ey] = pts[pts.length - 1];
    const len = 4 + 4 * Math.sin(t * 1.5) * 0.5 + 3 * drip;
    rrect(ctx, ex - 1.8, ey, 3.6, len * drip, 1.8);
    paint(ctx, CANDY.toffee, ex, ey + len / 2, 3, 0.8);
    ball(ctx, ex, ey + len * drip + 1, 2.4 * drip, CANDY.toffee, { line: 0.8 });
  }
  if (o.ready) readySparkles(ctx, t, -H, 16);
}

// 16 ── Peppermint Pillar ────────────────────────────────────────────────────
function peppermintDisc(ctx, y, k, spin) {
  if (k <= 0.05) return;
  const rx = 12 * k, ry = 4.6 * k, th = 4 * k;
  rrect(ctx, -rx, y - th, rx * 2, th + ry * 0.2, [0, 0, rx * 0.3, rx * 0.3]);
  paint(ctx, '#ffffff', 0, y, rx, 1);
  ctx.beginPath();
  ctx.ellipse(0, y - th, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = CANDY.cherry;
  for (let i = 0; i < 6; i++) {
    const a = spin + (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, y - th);
    ctx.ellipse(0, y - th, rx, ry, 0, a, a + 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, y - th, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = shade(CANDY.cherry, 0.3);
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function peppermintPillar(ctx, p, t, o) {
  early(ctx, p, t);
  if (p < 0.2) return;
  const n = 6;
  for (let i = 0; i < n; i++) {
    const k = ease.back(range(p, 0.2 + i * 0.1, 0.36 + i * 0.1));
    const wob = Math.sin(i * 1.7) * 1.2;
    ctx.save();
    ctx.translate(wob, 0);
    peppermintDisc(ctx, -i * 6.5, k * (1 - i * 0.04), i * 0.6 + (o.ready ? t * 0.3 : 0));
    ctx.restore();
  }
  const star = ease.back(range(p, 0.85, 1));
  if (star > 0) sparkle(ctx, 0, -n * 6.5 - 8, 7 * star, Math.PI / 2 + Math.sin(t * 3) * 0.5, CANDY.cream);
  if (o.ready) readySparkles(ctx, t, -n * 6.5 - 6, 18);
}

// 17 ── Fudge Fern ───────────────────────────────────────────────────────────
function frond(ctx, len, angle, k, tip, t, i) {
  if (k <= 0.05) return;
  const L = len * k;
  ctx.save();
  ctx.rotate(angle + Math.sin(t * 1.5 + i) * 0.04);
  const pt = (u) => [Math.sin(u * 1.6) * L * 0.35, -u * L];
  ctx.beginPath();
  for (let u = 0; u <= 1.001; u += 0.1) {
    const [x, y] = pt(u);
    u ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.strokeStyle = EARTH.leafDark;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  for (let j = 1; j <= 7; j++) {
    const u = j / 8;
    const [x, y] = pt(u);
    const size = (1 - u * 0.6) * 5.5 * k;
    for (const s of [-1, 1]) {
      // Green fronds, dipped in chocolate at the tips once it's ripe.
      const green = mix(EARTH.leaf, EARTH.leafDark, 0.2 + u * 0.35);
      const color = u > 0.78 ? mix(green, CANDY.chocolate, tip * 0.75) : green;
      oval(ctx, x + s * size * 0.8, y, size, size * 0.42, color, { rot: s * 0.5, glossy: false, line: 0.8 });
    }
  }
  ctx.restore();
}

export function fudgeFern(ctx, p, t, o) {
  early(ctx, p, t, EARTH.leaf, 0.36);
  const g = ease.out(range(p, 0.28, 0.9));
  if (g <= 0) return;
  const tip = range(p, 0.85, 1);
  [-0.9, -0.45, 0, 0.45, 0.9].forEach((a, i) => frond(ctx, 34 + (i === 2 ? 8 : 0), a, g * (1 - Math.abs(a) * 0.15), tip, t, i));
  // Fudge squares nestled in the fronds: a cream swirl and a nut on top.
  const cube = ease.back(range(p, 0.75, 1));
  if (cube > 0) {
    for (const [x, s] of [[-9, 1], [10, 0.85], [0, 1.1]]) {
      const w = 10 * cube * s;
      const y = x === 0 ? -6 : 0;
      rrect(ctx, x - w / 2, y - w, w, w, 2);
      paint(ctx, CANDY.chocolate, x, y - w / 2, w);
      rrect(ctx, x - w / 2, y - w - w * 0.22, w, w * 0.42, 2);
      paint(ctx, mix(CANDY.chocolate, '#ffffff', 0.15), x, y - w, w * 0.5, 0.8);
      ctx.strokeStyle = CANDY.cream;
      ctx.lineWidth = 1.1 * cube;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.32, y - w * 0.98);
      ctx.quadraticCurveTo(x - w * 0.1, y - w * 1.25, x + w * 0.05, y - w * 0.98);
      ctx.quadraticCurveTo(x + w * 0.2, y - w * 0.75, x + w * 0.34, y - w * 1.02);
      ctx.stroke();
      oval(ctx, x + w * 0.1, y - w * 1.16, w * 0.16, w * 0.11, CANDY.caramel, { glossy: false, line: 0.6 });
    }
  }
  if (o.ready) readySparkles(ctx, t, -40, 18);
}
