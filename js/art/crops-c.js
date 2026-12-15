// Crops, tiers 18–26: the fanciest, tallest ones. Same conventions as crops-a.js.
import { CANDY, EARTH } from './palette.js';
import { ball, oval, stem, leaf, sparkle, gloss, shade, mix, ease, range, hash, rrect, paint, poly } from './kit.js';
import { early, readySparkles } from './crop-kit.js';
import { bush, dripCap } from './crops-a.js';

/** A tree trunk with a lit canopy of balls; returns the canopy centre y. */
function tree(ctx, h, R, trunkW, trunkColor, leafColor, dark = mix(leafColor, EARTH.leafDark, 0.45)) {
  stem(ctx, 0, 0, h + R * 0.3, trunkW, trunkColor);
  const cy = -h - R * 0.5;
  ball(ctx, -R * 0.62, cy + R * 0.18, R * 0.72, dark, { glossy: false });
  ball(ctx, R * 0.62, cy + R * 0.18, R * 0.72, dark, { glossy: false });
  ball(ctx, 0, cy - R * 0.22, R * 0.88, leafColor, { glossy: false });
  return cy;
}

// 18 ── Sorbet Shrub ─────────────────────────────────────────────────────────
function scoop(ctx, x, y, r, color) {
  if (r <= 0.6) return;
  ball(ctx, x, y, r, color);
  // Melty rim of drips.
  ctx.fillStyle = shade(color, 0.08);
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    ctx.ellipse(x - r * 0.75 + k * r * 0.375, y + r * 0.72 + (k % 2) * r * 0.12, r * 0.22, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  gloss(ctx, x, y, r);
}

export function sorbetShrub(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 0.8);
  if (g <= 0) return;
  const R = 5 + 11 * ease.out(g);
  bush(ctx, R, mix(EARTH.leaf, CANDY.pistachio, 0.3));
  const s = ease.back(range(p, 0.55, 1));
  const tint = range(p, 0.6, 1);
  scoop(ctx, -R * 0.6, -R * 1.4, 6.5 * s, mix(CANDY.cream, CANDY.mint, tint));
  scoop(ctx, R * 0.6, -R * 1.45, 6.5 * s, mix(CANDY.cream, CANDY.lemon, tint));
  scoop(ctx, 0, -R * 1.9, 7 * s, mix(CANDY.cream, CANDY.strawberry, tint));
  if (s > 0.5) leaf(ctx, 2, -R * 1.9 - 6 * s, 7, -1.1, CANDY.mint);
  if (o.ready) readySparkles(ctx, t, -R * 2.2, R * 1.3);
}

// 19 ── Truffle Tree ─────────────────────────────────────────────────────────
function truffle(ctx, x, y, r, i) {
  if (r <= 0.6) return;
  ctx.strokeStyle = EARTH.leafDark;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y - r - 4);
  ctx.lineTo(x, y - r);
  ctx.stroke();
  // A frilly gold foil cup.
  ctx.beginPath();
  ctx.moveTo(x - r * 1.15, y);
  for (let k = 0; k <= 6; k++) ctx.lineTo(x - r * 1.15 + k * r * 0.383, y + r * (k % 2 ? 0.95 : 0.75));
  ctx.lineTo(x + r * 1.15, y);
  ctx.closePath();
  paint(ctx, CANDY.gold, x, y + r * 0.4, r, 0.8);
  i %= 3;
  ball(ctx, x, y, r, i === 0 ? CANDY.darkChocolate : i === 1 ? CANDY.chocolate : mix(CANDY.chocolate, CANDY.strawberry, 0.35), { glossy: i !== 1 });
  if (i === 1) {
    // Cocoa-dusted.
    ctx.fillStyle = CANDY.chocolate;
    for (let k = 0; k < 8; k++) ctx.fillRect(x - r * 0.6 + hash(k, 1) * r * 1.2, y - r * 0.6 + hash(k, 2) * r * 1.2, 1, 1);
  }
  if (i === 2) {
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let k = 0; k <= 4; k++) ctx.lineTo(x - r * 0.7 + k * r * 0.35, y + (k % 2 ? r * 0.15 : -r * 0.2));
    ctx.stroke();
  }
  if (i === 0) poly(ctx, [[x - 1, y - r * 0.5], [x + 2.5, y - r * 0.7], [x + 2, y - r * 0.2]], CANDY.gold, 0.6);
}

export function truffleTree(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 1);
  if (g <= 0) return;
  const h = 12 + 34 * ease.out(range(p, 0.25, 0.8));
  const R = 5 + 17 * ease.out(range(p, 0.3, 0.85));
  const cy = tree(ctx, h, R, 7 + 4 * g, shade(EARTH.bark, 0.2), mix(EARTH.leaf, EARTH.leafDark, 0.35));
  const k = ease.back(range(p, 0.6, 1));
  [[-0.62, 0.55], [0.05, 0.72], [0.68, 0.5], [-0.3, -0.1], [0.38, -0.25]].forEach(([dx, dy], i) => truffle(ctx, dx * R, cy + dy * R, 5.8 * k, i));
  if (o.ready) readySparkles(ctx, t, cy - R, R * 1.3, 3, CANDY.gold);
}

// 20 ── Nougat Nettle ────────────────────────────────────────────────────────
function nougat(ctx, x, y, k, rot) {
  if (k <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const w = 10 * k, h = 15 * k;
  rrect(ctx, -w / 2, -h, w, h, 1.6);
  paint(ctx, CANDY.cream, 0, -h / 2, h);
  // Chocolate-dipped bottom.
  rrect(ctx, -w / 2, -h * 0.4, w, h * 0.4, [0, 0, 1.6, 1.6]);
  paint(ctx, CANDY.chocolate, 0, -h * 0.2, w, 1);
  ctx.fillStyle = CANDY.caramel;
  for (let i = 0; i < 4; i++) ball(ctx, -w * 0.25 + hash(i, 4) * w * 0.5, -h * 0.9 + i * h * 0.12, 1.2, CANDY.caramel, { glossy: false, line: 0 });
  for (let i = 0; i < 3; i++) ball(ctx, -w * 0.2 + hash(i, 7) * w * 0.45, -h * 0.82 + i * h * 0.14, 1.1, CANDY.pistachio, { glossy: false, line: 0 });
  ball(ctx, w * 0.18, -h * 0.95, 1, CANDY.cherry, { glossy: false, line: 0 });
  ctx.restore();
}

export function nougatNettle(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 0.85);
  if (g <= 0) return;
  const stalks = [[-0.25, 36], [0.05, 46], [0.32, 32]];
  stalks.forEach(([a, len], i) => {
    const L = len * ease.out(g);
    ctx.save();
    ctx.rotate(a + Math.sin(t * 1.4 + i) * 0.03);
    stem(ctx, 0, 0, L, 3.2, EARTH.leafDark);
    // Little nettle spikes.
    ctx.strokeStyle = EARTH.leafDark;
    ctx.lineWidth = 0.9;
    for (let y = 6; y < L - 4; y += 5) {
      const s = (y / 5) % 2 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(0, -y);
      ctx.lineTo(s * 3.5, -y - 2.5);
      ctx.stroke();
    }
    const lk = ease.back(range(p, 0.35 + i * 0.05, 0.7));
    leaf(ctx, 0, -L * 0.4, 9 * lk, -0.6, EARTH.leaf);
    leaf(ctx, 0, -L * 0.55, 8 * lk, -2.6, EARTH.leaf);
    nougat(ctx, 0, -L, ease.back(range(p, 0.6 + i * 0.05, 1)), 0);
    ctx.restore();
  });
  if (o.ready) readySparkles(ctx, t, -52, 16);
}

// 21 ── Praline Poplar ───────────────────────────────────────────────────────
function praline(ctx, x, y, r, glaze) {
  if (r <= 0.5) return;
  oval(ctx, x, y, r, r * 0.62, mix('#b5733a', CANDY.caramel, glaze), { glossy: glaze > 0.5, line: 1 });
  ctx.strokeStyle = shade('#b5733a', 0.35);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.7, y);
  ctx.quadraticCurveTo(x, y - r * 0.3, x + r * 0.7, y);
  ctx.stroke();
}

export function pralinePoplar(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 1);
  if (g <= 0) return;
  const H = 18 + 60 * ease.out(range(p, 0.22, 0.85));
  const W = 4 + 10 * ease.out(range(p, 0.3, 0.85));
  stem(ctx, 0, 0, 12, 5, EARTH.bark);
  // Tall, narrow canopy built from stacked ovals.
  const n = 5;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const w = W * (1 - Math.abs(k - 0.4) * 0.9);
    oval(ctx, (i % 2 ? 1 : -1) * 1.2, -10 - k * (H - 10), w + 2, (H - 10) / n * 0.75 + 2, i % 2 ? EARTH.leaf : mix(EARTH.leaf, EARTH.leafDark, 0.35), { glossy: false });
  }
  const pr = ease.back(range(p, 0.6, 1));
  const glaze = range(p, 0.85, 1);
  for (let i = 0; i < 7; i++) {
    const k = 0.12 + (i / 7) * 0.8;
    const w = W * (1 - Math.abs(k - 0.4) * 0.9);
    praline(ctx, (i % 2 ? 0.55 : -0.55) * w, -10 - k * (H - 10), 3.6 * pr, glaze);
  }
  if (o.ready) readySparkles(ctx, t, -H, W + 6);
}

// 22 ── Sherbet Shelf ────────────────────────────────────────────────────────
function shelf(ctx, x, y, r, dir, k) {
  if (k <= 0.05) return;
  const R = r * k;
  const bands = [CANDY.tangerine, CANDY.bubblegum, CANDY.lime];
  bands.forEach((c, i) => {
    const rr = R * (1 - i * 0.28);
    ctx.beginPath();
    ctx.ellipse(x, y, rr, rr * 0.45, 0, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5);
    ctx.closePath();
    paint(ctx, c, x + dir * rr * 0.4, y, rr, i ? 0.8 : 1.2);
  });
  gloss(ctx, x + dir * R * 0.5, y, R * 0.6, 0.55);
}

export function sherbetShelf(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.2, 0.8);
  if (g <= 0) return;
  const h = 8 + 34 * ease.out(g), w = 14;
  rrect(ctx, -w / 2, -h, w, h, [3, 3, 1, 1]);
  paint(ctx, EARTH.bark, 0, -h / 2, h * 0.6);
  // Bark lines and the stump's ringed top.
  ctx.strokeStyle = shade(EARTH.bark, 0.25);
  ctx.lineWidth = 0.8;
  for (const x of [-3, 2]) {
    ctx.beginPath();
    ctx.moveTo(x, -h + 4);
    ctx.lineTo(x + 1, -2);
    ctx.stroke();
  }
  oval(ctx, 0, -h, w / 2, 2.6, shade(EARTH.bark, -0.3), { glossy: false, line: 1 });
  ctx.beginPath();
  ctx.ellipse(0, -h, w / 4, 1.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  const shelves = [[w / 2, -h * 0.25, 15, 1], [-w / 2, -h * 0.45, 14, -1], [w / 2, -h * 0.68, 12, 1], [-w / 2, -h * 0.88, 10, -1]];
  shelves.forEach(([x, y, r, dir], i) => shelf(ctx, x, y, r, dir, ease.back(range(p, 0.45 + i * 0.1, 0.7 + i * 0.1))));
  // A rainbow-sherbet scoop on top once it's ripe.
  const top = ease.back(range(p, 0.8, 1));
  scoop(ctx, 0, -h - 6 * top, 8 * top, CANDY.tangerine);
  if (top > 0.3) {
    // Rainbow ripples through the scoop.
    ctx.strokeStyle = CANDY.bubblegum;
    ctx.lineWidth = 1.6 * top;
    ctx.beginPath();
    ctx.moveTo(-6 * top, -h - 5 * top);
    ctx.quadraticCurveTo(0, -h - 10 * top, 6 * top, -h - 6 * top);
    ctx.stroke();
    ctx.strokeStyle = CANDY.lime;
    ctx.beginPath();
    ctx.moveTo(-5 * top, -h - 9 * top);
    ctx.quadraticCurveTo(0, -h - 13 * top, 5 * top, -h - 10 * top);
    ctx.stroke();
  }
  if (o.ready) readySparkles(ctx, t, -h - 14, 20);
}

// 23 ── Marzipan Maple ───────────────────────────────────────────────────────
function mapleLeaf(ctx, x, y, r, rot, color) {
  if (r <= 0.6) return;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? r * 0.5 : r * (i === 4 || i === 6 ? 0.75 : 1);
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  poly(ctx, pts, color, 1.1);
}

function marzipanFruit(ctx, x, y, r, kind) {
  if (r <= 0.6) return;
  if (kind === 0) { // apple
    ball(ctx, x, y, r, CANDY.cherry, { line: 1 });
    leaf(ctx, x, y - r, r * 0.9, -1.2, EARTH.leaf);
  } else if (kind === 1) { // orange
    ball(ctx, x, y, r, CANDY.tangerine, { line: 1 });
    ctx.fillStyle = shade(CANDY.tangerine, 0.15);
    for (let k = 0; k < 4; k++) ctx.fillRect(x - r * 0.4 + k * r * 0.25, y + (k % 2) * r * 0.3, 0.9, 0.9);
  } else if (kind === 2) { // strawberry
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.2);
    ctx.bezierCurveTo(x - r * 1.3, y, x - r, y - r, x, y - r * 0.7);
    ctx.bezierCurveTo(x + r, y - r, x + r * 1.3, y, x, y + r * 1.2);
    paint(ctx, CANDY.strawberry, x, y, r, 1);
    ctx.fillStyle = CANDY.lemon;
    for (let k = 0; k < 5; k++) ctx.fillRect(x - r * 0.5 + hash(k, 3) * r, y - r * 0.3 + hash(k, 4) * r, 0.9, 0.9);
    leaf(ctx, x - r * 0.6, y - r * 0.8, r * 0.7, -0.3, EARTH.leaf);
  } else { // pear
    ball(ctx, x, y + r * 0.2, r, CANDY.lime, { line: 1 });
    ball(ctx, x, y - r * 0.6, r * 0.62, CANDY.lime, { glossy: false, line: 1 });
  }
}

export function marzipanMaple(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 1);
  if (g <= 0) return;
  const h = 12 + 34 * ease.out(range(p, 0.25, 0.8));
  const R = 5 + 18 * ease.out(range(p, 0.3, 0.85));
  const autumn = range(p, 0.75, 1);
  // A round canopy that warms from green to tangerine...
  const cy = tree(ctx, h, R, 7 + 3 * g, EARTH.bark, mix(EARTH.leaf, mix(CANDY.tangerine, CANDY.lemon, 0.3), autumn), mix(mix(EARTH.leaf, EARTH.leafDark, 0.45), CANDY.toffee, autumn));
  // ...dotted with little maple leaves in candy autumn colours.
  const leaves = [[-0.6, -0.1, -0.3], [0.55, -0.2, 0.4], [-0.1, -0.7, 0.1], [0.3, 0.35, -0.2], [-0.45, 0.45, 0.3], [0.75, 0.3, 0.2], [0.05, 0.05, -0.4]];
  const fall = [CANDY.cherry, CANDY.lemon, CANDY.strawberry, CANDY.cherry, CANDY.lemon, CANDY.strawberry, CANDY.cherry];
  leaves.forEach(([dx, dy, rot], i) => {
    const color = mix(mix(EARTH.leaf, EARTH.leafDark, 0.25), fall[i], autumn * 0.9);
    mapleLeaf(ctx, dx * R, cy + dy * R, R * 0.32, rot + Math.sin(t * 1.3 + i) * 0.05, color);
  });
  const f = ease.back(range(p, 0.6, 1));
  [[-0.55, 0.65], [0.15, 0.8], [0.7, 0.55], [-0.15, 0.35]].forEach(([dx, dy], i) => marzipanFruit(ctx, dx * R, cy + dy * R, 4.6 * f, i));
  if (o.ready) readySparkles(ctx, t, cy - R, R * 1.3);
}

// 24 ── Toffee Thistle ───────────────────────────────────────────────────────
function thistleHead(ctx, x, y, k, t, i) {
  if (k <= 0.05) return;
  // Amber toffee shards fanning upward.
  for (let s = 0; s < 9; s++) {
    const a = -Math.PI / 2 + (s - 4) * 0.28;
    const len = (9 + (s % 2) * 3) * k;
    const w = 2.4 * k;
    const tip = [x + Math.cos(a) * len, y - 2 * k + Math.sin(a) * len];
    const nx = Math.cos(a + Math.PI / 2) * w, ny = Math.sin(a + Math.PI / 2) * w;
    ctx.globalAlpha = 0.92;
    poly(ctx, [[x - nx, y - 2 * k - ny], tip, [x + nx, y - 2 * k + ny]], s % 2 ? CANDY.toffee : mix(CANDY.toffee, CANDY.lemon, 0.35), 0.8);
    ctx.globalAlpha = 1;
  }
  // Green base with a criss-cross pattern.
  ball(ctx, x, y, 5 * k, EARTH.leafDark, { glossy: false, line: 1 });
  ctx.strokeStyle = shade(EARTH.leaf, -0.2);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(x - 3 * k, y - 2 * k); ctx.lineTo(x + 3 * k, y + 2.5 * k);
  ctx.moveTo(x + 3 * k, y - 2 * k); ctx.lineTo(x - 3 * k, y + 2.5 * k);
  ctx.stroke();
  sparkle(ctx, x + 3 * k, y - 10 * k, 2.5 * k, t * 3 + i, '#fff7d6');
}

export function toffeeThistle(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 0.85);
  if (g <= 0) return;
  const h = 10 + 38 * ease.out(g);
  stem(ctx, 0, 0, h, 4.2, EARTH.leafDark);
  for (const [rot, len, kk, i] of [[0.5, 0.62, 0.9, 1], [-0.55, 0.5, 0.8, 2]]) {
    ctx.save();
    ctx.rotate(rot);
    stem(ctx, 0, 0, h * len, 3, EARTH.leafDark);
    thistleHead(ctx, 0, -h * len, ease.back(range(p, 0.65, 1)) * kk, t, i);
    ctx.restore();
  }
  // Spiky leaves.
  const lk = ease.back(range(p, 0.3, 0.65));
  for (const [y, a] of [[-h * 0.25, -2.7], [-h * 0.4, -0.45]]) {
    leaf(ctx, 0, y, 13 * lk, a, EARTH.leaf);
    ctx.strokeStyle = EARTH.leafDark;
    ctx.lineWidth = 0.8;
    for (let k = 0.3; k < 1; k += 0.25) {
      const lx = Math.cos(a) * 13 * lk * k, ly = y + Math.sin(a) * 13 * lk * k;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + Math.cos(a - 0.9) * 3, ly + Math.sin(a - 0.9) * 3);
      ctx.stroke();
    }
  }
  thistleHead(ctx, 0, -h, ease.back(range(p, 0.55, 1)) * 1.3, t, 0);
  if (o.ready) readySparkles(ctx, t, -h - 16, 20, 3, '#fff7d6');
}

// 25 ── Brittle Bush ─────────────────────────────────────────────────────────
function brittle(ctx, x, y, k, rot, i) {
  if (k <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = 8 * k;
  ctx.globalAlpha = 0.95;
  poly(ctx, [[-s, s * 0.3], [-s * 0.6, -s * 0.7], [s * 0.2, -s], [s, -s * 0.2], [s * 0.6, s * 0.6]], mix(CANDY.toffee, CANDY.caramel, (i % 2) * 0.4), 1);
  ctx.globalAlpha = 1;
  for (let k2 = 0; k2 < 4; k2++) oval(ctx, -s * 0.4 + hash(i, k2) * s * 0.9, -s * 0.5 + hash(k2, i) * s * 0.8, 1.8 * k, 1.2 * k, CANDY.peanut, { glossy: false, line: 0.5 });
  ctx.restore();
}

export function brittleBush(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.25, 0.8);
  if (g <= 0) return;
  const R = 5 + 14 * ease.out(g);
  bush(ctx, R, mix(EARTH.leaf, EARTH.leafDark, 0.2));
  const b = ease.back(range(p, 0.55, 1));
  [[-0.9, -1.1, -0.5], [0.85, -1.15, 0.5], [0, -1.8, 0.1], [-0.35, -0.6, -0.2], [0.45, -0.55, 0.3]].forEach(([dx, dy, rot], i) => brittle(ctx, dx * R, dy * R, b * (i > 2 ? 0.75 : 1), rot, i));
  if (o.ready) readySparkles(ctx, t, -R * 2, R * 1.4, 3, '#fff7d6');
}

// 26 ── Ganache Grove ────────────────────────────────────────────────────────
export function ganacheGrove(ctx, p, t, o) {
  early(ctx, p, t);
  const g = range(p, 0.22, 1);
  if (g <= 0) return;
  const h = 14 + 40 * ease.out(range(p, 0.22, 0.8));
  const R = 6 + 22 * ease.out(range(p, 0.28, 0.85));
  if (o.ready) {
    // A soft golden glow behind the grandest crop.
    const glow = ctx.createRadialGradient(0, -h - R * 0.5, R * 0.3, 0, -h - R * 0.5, R * 2);
    glow.addColorStop(0, 'rgba(255,220,120,0.35)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -h - R * 0.5, R * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Roots and a thick trunk.
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 3, -6);
    ctx.quadraticCurveTo(s * 9, -2, s * 12, 1);
    ctx.lineTo(s * 6, 0);
    ctx.closePath();
    paint(ctx, shade(EARTH.bark, 0.15), s * 7, -2, 6, 1);
  }
  const cy = tree(ctx, h, R, 9 + 5 * g, shade(EARTH.bark, 0.15), EARTH.leafDark);
  const c = ease.back(range(p, 0.55, 1));
  if (c > 0) {
    dripCap(ctx, 0, cy - R * 0.15, R * 1.08 * c, CANDY.darkChocolate, [0.5, 0.25, 0.6, 0.2, 0.55, 0.3]);
    // White chocolate curls and strawberries on top.
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc((i - 1) * R * 0.45 * c, cy - R * 0.55 * c, 2.5 * c, 0, Math.PI * 1.5);
      ctx.stroke();
    }
    const berries = ease.back(range(p, 0.8, 1));
    [[-0.45, -0.9], [0.1, -1.15], [0.55, -0.85]].forEach(([dx, dy]) => {
      if (berries <= 0) return;
      const x = dx * R * c, y = cy + dy * R * c, r = 4 * berries;
      ctx.beginPath();
      ctx.moveTo(x, y + r * 1.2);
      ctx.bezierCurveTo(x - r * 1.3, y, x - r, y - r, x, y - r * 0.7);
      ctx.bezierCurveTo(x + r, y - r, x + r * 1.3, y, x, y + r * 1.2);
      paint(ctx, CANDY.cherry, x, y, r, 1);
      leaf(ctx, x - r * 0.5, y - r * 0.8, r * 0.8, -0.4, EARTH.leaf);
    });
  }
  if (o.ready) readySparkles(ctx, t, cy - R * 1.2, R * 1.4, 5, CANDY.gold);
}
