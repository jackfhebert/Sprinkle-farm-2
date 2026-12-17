// Dino Dash: the paintings (levels 11-15). Each world borrows from a
// modern painting, in candy colours: soft melting clocks on a golden
// shore (Dali), a dark mirror room full of glowing dots and spotted
// pumpkins (Kusama), a day sky over a night street with rocks floating in
// it, bowler hats and green apples (Magritte), and a cream canvas of black
// lines and red, yellow and blue blocks that keep time (Mondrian).
// Everything here is drawing only: the rules are in round.js.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as D from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, outline, shade, mix, sparkle, hash, shadow, gloss, rrect, leaf } from '../art/kit.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const wrap = (v, m) => ((v % m) + m) % m;

/** Colours for each painting's world (the scene's theme slots). */
export const PAINT_THEMES = {
  melt: { sky: [CANDY.tangerine, CANDY.vanilla], grass: CANDY.peanut, soil: CANDY.caramel },
  mirror: { sky: [CANDY.blackberry, CANDY.grape], grass: CANDY.cherry, soil: CANDY.berryRed },
  float: { sky: [CANDY.sky, CANDY.blackberry], grass: EARTH.grassDark, soil: EARTH.stone },
  beat: { sky: [CANDY.cream, CANDY.cream], grass: CANDY.lemon, soil: CANDY.vanilla },
};
/** Mondrian's three colours. */
const PRIMARY = [CANDY.cherry, CANDY.blueberry, CANDY.lemon];

// ---- Backdrops (screen px) ------------------------------------------------------------------

/**
 * Everything behind the track for a painting. v: { W, H, ground, k, x (the
 * dino's distance), t, ceil (screen y of the mirror ceiling) }.
 */
export function drawBackdrop(ctx, art, s, v) {
  if (art === 'melt') meltBackdrop(ctx, s, v);
  else if (art === 'mirror') mirrorBackdrop(ctx, v);
  else if (art === 'float') floatBackdrop(ctx, v);
  else if (art === 'beat') beatBackdrop(ctx, v);
}

function meltBackdrop(ctx, s, { W, ground, k, x, t }) {
  // A calm sea far off, and golden cliffs drifting by very slowly.
  ctx.fillStyle = mix(CANDY.sky, CANDY.vanilla, 0.35);
  ctx.fillRect(0, ground - 70 * k, W, 30 * k);
  const cx = W * 1.1 - wrap(x * 0.03 * k, W * 1.8);
  ctx.beginPath();
  ctx.moveTo(cx - 160 * k, ground - 40 * k);
  ctx.lineTo(cx - 90 * k, ground - 150 * k);
  ctx.quadraticCurveTo(cx, ground - 210 * k, cx + 90 * k, ground - 170 * k);
  ctx.lineTo(cx + 260 * k, ground - 40 * k);
  ctx.closePath();
  ctx.fillStyle = mix(CANDY.caramel, CANDY.tangerine, 0.3); ctx.fill();
  outline(ctx, shade(CANDY.caramel, 0.2), 1.4);
  // The flat golden shore.
  ctx.fillStyle = mix(CANDY.peanut, CANDY.caramel, 0.35);
  ctx.fillRect(0, ground - 40 * k, W, 40 * k);
  // A big soft clock in the sky: its hands keep the dino's time (slow, then fast).
  const clx = W * 0.72, cly = ground - 270 * k, r = 46 * k;
  ctx.save();
  ctx.translate(clx, cly);
  const droop = 0.25 + 0.1 * Math.sin(t * 0.7);
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.bezierCurveTo(-r, -r * 1.3, r, -r * 1.3, r, 0);
  ctx.bezierCurveTo(r, r * 0.6, r * 0.4, r * (0.9 + droop), r * 0.1, r * (1.5 + droop));
  ctx.bezierCurveTo(-r * 0.1, r * (1.7 + droop), -r * 0.3, r * 0.9, -r * 0.6, r * 0.7);
  ctx.quadraticCurveTo(-r, r * 0.5, -r, 0);
  ctx.closePath();
  ctx.fillStyle = CANDY.cream; ctx.fill();
  outline(ctx, CANDY.gold, 3 * k);
  ctx.strokeStyle = CANDY.chocolate; ctx.lineWidth = 3 * k; ctx.lineCap = 'round';
  const a = s.t * 2.5;
  ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(Math.cos(a) * r * 0.55, -r * 0.1 + Math.sin(a) * r * 0.55); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(Math.cos(a / 12) * r * 0.35, -r * 0.1 + Math.sin(a / 12) * r * 0.35); ctx.stroke();
  ctx.fillStyle = CANDY.chocolate;
  for (let i = 0; i < 12; i++) { const b = (i * TAU) / 12; ctx.beginPath(); ctx.arc(Math.cos(b) * r * 0.78, -r * 0.1 + Math.sin(b) * r * 0.62 * (b > 0 && b < Math.PI ? 1.4 : 1), 2 * k, 0, TAU); ctx.fill(); }
  ctx.restore();
  // Bare branches in the middle distance, each with a soft clock draped over it.
  const step = 430 * k, off = x * 0.5 * k;
  for (let i = Math.floor(off / step) - 1; i < Math.floor(off / step) + 4 + 2; i++) {
    const bx = i * step - off + hash(i, 31) * 140 * k, h = (110 + hash(i, 32) * 50) * k;
    ctx.strokeStyle = EARTH.bark; ctx.lineWidth = 7 * k; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, ground - 38 * k); ctx.lineTo(bx + 6 * k, ground - h); ctx.lineTo(bx + 60 * k, ground - h - 14 * k); ctx.stroke();
    ctx.lineWidth = 4 * k;
    ctx.beginPath(); ctx.moveTo(bx + 4 * k, ground - h * 0.7); ctx.lineTo(bx - 26 * k, ground - h * 0.8); ctx.stroke();
    softClock(ctx, bx + 46 * k, ground - h - 12 * k, 22 * k, hash(i, 33) * 6 + t * 0.4);
  }
}

/** A soft clock hanging over something at (x, y): a face that sags into a drip. */
function softClock(ctx, x, y, r, a) {
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.quadraticCurveTo(x - r, y - r * 0.5, x, y - r * 0.5);
  ctx.quadraticCurveTo(x + r, y - r * 0.5, x + r, y);
  ctx.bezierCurveTo(x + r, y + r * 0.9, x + r * 0.5, y + r * 1.5, x + r * 0.3, y + r * 2.1);
  ctx.quadraticCurveTo(x + r * 0.1, y + r * 2.3, x - r * 0.05, y + r * 1.9);
  ctx.bezierCurveTo(x - r * 0.3, y + r * 1.2, x - r, y + r * 0.8, x - r, y);
  ctx.closePath();
  ctx.fillStyle = CANDY.cream; ctx.fill();
  outline(ctx, CANDY.gold, Math.max(1.4, r * 0.12));
  ctx.strokeStyle = CANDY.chocolate; ctx.lineWidth = Math.max(1.2, r * 0.09); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.1); ctx.lineTo(x + Math.cos(a) * r * 0.5, y + r * 0.1 + Math.sin(a) * r * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.1); ctx.lineTo(x + r * 0.15, y + r * 0.75); ctx.stroke();
}

function mirrorBackdrop(ctx, { W, H, ground, k, x, t, ceil }) {
  // An infinity room: little glowing dots going back and back (three depths).
  for (const [depth, n, size] of [[0.08, 70, 2.2], [0.2, 45, 3.6], [0.45, 26, 5.5]]) {
    for (let i = 0; i < n; i++) {
      const dx = wrap(hash(i, depth * 100) * (W + 100) - x * depth * k, W + 100) - 50;
      const dy = ceil + hash(i, depth * 100 + 1) * (ground - ceil);
      const tw = 0.55 + 0.45 * Math.sin(t * 2 + i * 1.3);
      const c = [CANDY.lemon, CANDY.bubblegum, CANDY.sky, CANDY.cream][i % 4];
      ctx.fillStyle = rgba(c, 0.25 * tw);
      ctx.beginPath(); ctx.arc(dx, dy, size * 2.2 * k, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(c, 0.9 * tw);
      ctx.beginPath(); ctx.arc(dx, dy, size * k, 0, TAU); ctx.fill();
    }
  }
  // The mirror ceiling: shiny, with the room's dots in it too.
  const g = ctx.createLinearGradient(0, 0, 0, ceil);
  g.addColorStop(0, CANDY.blackberry); g.addColorStop(1, mix(CANDY.grape, CANDY.cream, 0.25));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, ceil);
  ctx.fillStyle = rgba(CANDY.cream, 0.5);
  for (let i = 0; i < 30; i++) {
    const dx = wrap(hash(i, 77) * (W + 60) - x * 0.3 * k, W + 60) - 30;
    ctx.beginPath(); ctx.arc(dx, hash(i, 78) * ceil, (2 + hash(i, 79) * 3) * k, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = CANDY.cream; ctx.fillRect(0, ceil - 3 * k, W, 3 * k);
  ctx.fillStyle = rgba('#ffffff', 0.35); ctx.fillRect(0, ceil - 10 * k, W, 5 * k);
  void H;
}

function floatBackdrop(ctx, { W, ground, k, x, t }) {
  // Day up top, with fluffy clouds; night down by the street, with lamps.
  for (let i = 0; i < 6; i++) {
    const cx = wrap(hash(i, 51) * (W + 300) - x * 0.06 * k - t * 6, W + 300) - 150, cy = (40 + hash(i, 52) * 120) * k;
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy, r] of [[0, 0, 24], [26, -10, 30], [56, 0, 26], [28, 10, 22]]) { ctx.beginPath(); ctx.arc(cx + dx * k, cy + dy * k, r * k, 0, TAU); ctx.fill(); }
  }
  // A great rock floats in the sky, a little castle on top.
  const rx = W * 1.05 - wrap(x * 0.04 * k, W * 1.9), ry = ground - 260 * k + Math.sin(t * 0.8) * 5 * k;
  ctx.beginPath();
  ctx.moveTo(rx - 80 * k, ry);
  ctx.quadraticCurveTo(rx - 70 * k, ry - 30 * k, rx - 20 * k, ry - 34 * k);
  ctx.quadraticCurveTo(rx + 50 * k, ry - 40 * k, rx + 80 * k, ry - 8 * k);
  ctx.quadraticCurveTo(rx + 60 * k, ry + 40 * k, rx + 10 * k, ry + 90 * k);
  ctx.quadraticCurveTo(rx - 40 * k, ry + 50 * k, rx - 80 * k, ry);
  ctx.closePath();
  const rg = ctx.createLinearGradient(rx - 80 * k, ry - 40 * k, rx + 60 * k, ry + 90 * k);
  rg.addColorStop(0, mix(EARTH.stone, '#ffffff', 0.35)); rg.addColorStop(1, shade(EARTH.stone, 0.3));
  ctx.fillStyle = rg; ctx.fill(); outline(ctx, shade(EARTH.stone, 0.4), 1.6);
  ctx.fillStyle = mix(EARTH.stone, CANDY.cream, 0.4);
  ctx.fillRect(rx - 10 * k, ry - 66 * k, 26 * k, 34 * k);
  ctx.fillRect(rx - 18 * k, ry - 80 * k, 10 * k, 46 * k);
  ctx.fillRect(rx + 14 * k, ry - 76 * k, 9 * k, 42 * k);
  ctx.fillStyle = CANDY.berryRed;
  for (const [tx, ty] of [[-13, -80], [18.5, -76]]) { ctx.beginPath(); ctx.moveTo(rx + (tx - 7) * k, ry + ty * k); ctx.lineTo(rx + tx * k, ry + (ty - 14) * k); ctx.lineTo(rx + (tx + 7) * k, ry + ty * k); ctx.fill(); }
  // Street lamps glowing in the dusk, and dark trees.
  const step = 360 * k, off = x * 0.55 * k;
  for (let i = Math.floor(off / step) - 1; i < Math.floor(off / step) + W / step + 2; i++) {
    const lx = i * step - off + hash(i, 53) * 90 * k;
    ctx.fillStyle = shade(CANDY.blackberry, 0.2);
    for (const [dx, dy, r] of [[-60, -70, 34], [-36, -96, 30], [-84, -88, 26]]) { ctx.beginPath(); ctx.arc(lx + dx * k, ground + dy * k, r * k, 0, TAU); ctx.fill(); }
    ctx.fillRect(lx - 62 * k, ground - 60 * k, 6 * k, 60 * k);
    const glow = ctx.createRadialGradient(lx, ground - 120 * k, 2, lx, ground - 120 * k, 60 * k);
    glow.addColorStop(0, rgba(CANDY.lemon, 0.7)); glow.addColorStop(1, rgba(CANDY.lemon, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ground - 120 * k, 60 * k, 0, TAU); ctx.fill();
    ctx.fillStyle = CANDY.licorice; ctx.fillRect(lx - 2.5 * k, ground - 116 * k, 5 * k, 116 * k);
    ball(ctx, lx, ground - 122 * k, 8 * k, CANDY.lemon, { line: 1 });
  }
}

function beatBackdrop(ctx, { W, ground, k, x, t }) {
  // A cream canvas: black lines, and red, blue and yellow blocks between them.
  const step = 230 * k, off = x * 0.25 * k;
  for (let i = Math.floor(off / step) - 1; i < Math.floor(off / step) + W / step + 2; i++) {
    const lx = i * step - off;
    const top = (30 + hash(i, 61) * 80) * k;
    if (hash(i, 62) < 0.7) {
      ctx.fillStyle = PRIMARY[((i % 3) + 3) % 3];
      ctx.fillRect(lx + 6 * k, top + 6 * k, step * (0.35 + hash(i, 63) * 0.3), (60 + hash(i, 64) * 90) * k);
    }
    ctx.fillStyle = CANDY.licorice;
    ctx.fillRect(lx, 0, 8 * k, ground);
    ctx.fillRect(lx, top, step, 8 * k);
    if (hash(i, 65) < 0.5) ctx.fillRect(lx + step * 0.5, top, 6 * k, ground - top);
  }
  // A boogie-woogie line just above the ground: little squares hopping along to the beat.
  const by = ground - 60 * k;
  ctx.fillStyle = CANDY.lemon; ctx.fillRect(0, by, W, 12 * k);
  const pulse = Math.max(0, Math.sin((t / D.BEAT) * TAU * 2));
  for (let i = 0; i < W / (24 * k) + 2; i++) {
    const sx = i * 24 * k - wrap(x * 0.6 * k, 24 * k);
    const c = [CANDY.cherry, CANDY.blueberry, EARTH.stone, CANDY.cherry, CANDY.lemon][wrap(i + Math.floor(x * 0.6 * k / (24 * k)), 5)];
    if (c === CANDY.lemon) continue;
    const hop = (i % 2 ? pulse : 1 - pulse) * 3 * k;
    ctx.fillStyle = c; ctx.fillRect(sx, by + 2 * k - hop, 8 * k, 8 * k);
  }
}

/** The ground's own pattern for a painting (drawn clipped to the ground). */
export function drawSoil(ctx, art, { W, H, ground, k, x }) {
  const so = x * k;
  if (art === 'mirror') {
    // Kusama's red floor, covered in white dots.
    ctx.fillStyle = rgba(CANDY.cream, 0.85);
    for (let i = 0; i < W / 30 + 2; i++) {
      for (let j = 0; j < 6; j++) {
        const dx = i * 30 - wrap(so, 30) + (j % 2) * 15, dy = ground + 14 * k + j * 22 * k;
        ctx.beginPath(); ctx.arc(dx, dy, (4 + hash(i + Math.floor(so / 30), j) * 4) * k, 0, TAU); ctx.fill();
      }
    }
  } else if (art === 'beat') {
    ctx.fillStyle = CANDY.licorice;
    for (let i = 0; i < W / (120 * k) + 2; i++) ctx.fillRect(i * 120 * k - wrap(so, 120 * k), ground, 6 * k, H - ground);
    ctx.fillRect(0, ground + 40 * k, W, 6 * k);
  } else if (art === 'melt') {
    ctx.fillStyle = rgba(CANDY.cream, 0.35);
    for (let i = 0; i < W / 60 + 2; i++) { ctx.beginPath(); ctx.ellipse(i * 60 - wrap(so, 60), ground + 30 * k + hash(i, 5) * 20 * k, 18 * k, 3 * k, 0, 0, TAU); ctx.fill(); }
  } else if (art === 'float') {
    ctx.strokeStyle = rgba(shade(EARTH.stone, 0.35), 0.7); ctx.lineWidth = 2 * k;
    for (let i = 0; i < W / 70 + 2; i++) {
      const cx = i * 70 - wrap(so, 70);
      ctx.beginPath(); ctx.moveTo(cx, ground + 20 * k); ctx.lineTo(cx + 12 * k, ground + 44 * k); ctx.lineTo(cx + 4 * k, ground + 70 * k); ctx.stroke();
    }
  }
}

/** How far a floating rock's underside hangs below its top (it narrows to a point at each end). */
export const rockDepth = (k, i) => (80 + hash(i, 71) * 40) * k;

/** Under a gap among the floating rocks: open sky, with soft clouds far below. */
export function drawSkyGap(ctx, x0, x1, top, H, k, t) {
  ctx.fillStyle = rgba(CANDY.cream, 0.7);
  for (let i = 0; i < 4; i++) {
    const cx = x0 + ((x1 - x0) * (i + 0.5)) / 4, cy = top + (70 + hash(i, 72) * 30) * k + Math.sin(t + i) * 3 * k;
    if (cy > H + 30) continue;
    ctx.beginPath(); ctx.arc(cx, cy, 26 * k, 0, TAU); ctx.fill();
  }
}

/**
 * A boogie block over a gap (screen px): solid in its colour while it's
 * there, a dashed ghost while it's gone; it flickers just before it changes.
 */
export function drawBeatBlock(ctx, s, f, x0, x1, top, k, i) {
  const ph = wrap(s.t / D.BEAT + f.off, 1);
  const open = ph < 0.5;
  const toChange = open ? 0.5 - ph : 1 - ph; // in beats
  const flick = toChange < 0.12 && Math.floor(s.t * 20) % 2 === 0;
  const c = PRIMARY[i % 3];
  const h = 70 * k;
  if (!open) {
    ctx.fillStyle = flick ? mix(c, '#ffffff', 0.5) : c;
    ctx.fillRect(x0, top, x1 - x0, h);
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 5 * k;
    ctx.strokeRect(x0, top, x1 - x0, h);
    ctx.fillStyle = rgba('#ffffff', 0.3); ctx.fillRect(x0 + 6 * k, top + 6 * k, (x1 - x0) * 0.4, 6 * k);
  } else {
    ctx.setLineDash([8 * k, 8 * k]);
    ctx.strokeStyle = flick ? c : rgba(CANDY.licorice, 0.6); ctx.lineWidth = 3 * k;
    ctx.strokeRect(x0, top, x1 - x0, h);
    ctx.setLineDash([]);
  }
}

/** A gilded picture frame between two rooms of the gallery, standing at screen x on the ground. */
export function drawFrame(ctx, x, y, k, t) {
  const w = 140 * k, h = 300 * k, bar = 16 * k;
  ctx.save();
  ctx.fillStyle = rgba(CANDY.darkChocolate, 0.15);
  ctx.fillRect(x - w / 2 + 6 * k, y - h + 6 * k, w, bar);
  for (const [fx, fy, fw, fh] of [[x - w / 2, y - h, bar, h], [x + w / 2 - bar, y - h, bar, h], [x - w / 2, y - h, w, bar]]) {
    const g = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    g.addColorStop(0, mix(CANDY.gold, '#ffffff', 0.4)); g.addColorStop(0.5, CANDY.gold); g.addColorStop(1, shade(CANDY.gold, 0.25));
    ctx.fillStyle = g; ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = shade(CANDY.gold, 0.4); ctx.lineWidth = 1.6; ctx.strokeRect(fx, fy, fw, fh);
  }
  // Curly corners.
  for (const d of [-1, 1]) {
    ctx.strokeStyle = shade(CANDY.gold, 0.3); ctx.lineWidth = 3 * k;
    ctx.beginPath(); ctx.arc(x + d * (w / 2 - bar / 2), y - h + bar / 2, 12 * k, 0, TAU * 0.75); ctx.stroke();
  }
  sparkle(ctx, x - w / 2 + 10 * k, y - h + 8 * k, 8 * k, t * 3, CANDY.cream);
  ctx.restore();
}

// ---- Things in the way (board px, (x, y) = left end, on the ground) --------------------------

/** Draw a thing in a painting's style. Returns false for a kind it doesn't restyle. */
export function drawArtThing(ctx, o, art, x, y, t) {
  const seed = Math.floor(o.x);
  const cx = x + o.w / 2;
  if (art === 'melt') {
    if (o.kind === 'gumdrop') {
      shadow(ctx, cx + 3, y + 2, o.w * 0.65, 5, 0.25);
      rrect(ctx, x + 4, y - 18, o.w - 8, 18, 6); ctx.fillStyle = EARTH.stone; ctx.fill(); outline(ctx, shade(EARTH.stone, 0.4));
      softClock(ctx, cx, y - 26, 18, seed + t * 0.5);
      return true;
    }
    if (o.kind === 'tall') {
      shadow(ctx, cx + 3, y + 2, o.w * 0.6, 5, 0.25);
      ctx.fillStyle = EARTH.bark; rrect(ctx, cx - 8, y - o.top + 12, 16, o.top - 12, 5); ctx.fill(); outline(ctx, shade(EARTH.bark, 0.4));
      softClock(ctx, cx, y - o.top + 12, 20, seed);
      return true;
    }
    if (o.kind === 'lolly') {
      // A pocket watch flying along on little wings, its face sagging.
      const wy = y - (o.bottom + o.top) / 2 + Math.sin(t * 5 + seed) * 3;
      shadow(ctx, cx, y + 2, 16, 4, 0.18);
      const flap = Math.sin(t * 20 + seed) * 0.6;
      for (const d of [-1, 1]) {
        ctx.save(); ctx.translate(cx, wy - 6); ctx.rotate(d * (0.5 + flap * 0.5)); ctx.scale(d, 1);
        ctx.beginPath(); ctx.ellipse(16, -6, 13, 6, -0.4, 0, TAU);
        ctx.fillStyle = rgba('#ffffff', 0.85); ctx.fill(); outline(ctx, CANDY.sky, 1);
        ctx.restore();
      }
      ball(ctx, cx, wy - 20, 4, CANDY.gold, { line: 1 });
      softClock(ctx, cx, wy - 6, 16, seed + t);
      return true;
    }
    if (o.kind === 'puddle') {
      // A clock melted flat into a puddle.
      ctx.beginPath(); ctx.ellipse(cx, y + 1, o.w / 2 + 4, 8, 0, 0, TAU);
      ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.gold, 2);
      ctx.fillStyle = CANDY.chocolate;
      for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * o.w * 0.38, y + 1 + Math.sin(a) * 5, 1.5, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = CANDY.chocolate; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, y + 1); ctx.lineTo(cx + 22, y - 1); ctx.moveTo(cx, y + 1); ctx.lineTo(cx - 8, y + 4); ctx.stroke();
      return true;
    }
  }
  if (art === 'mirror') {
    if (o.kind === 'gumdrop' || o.kind === 'tall') {
      shadow(ctx, cx + 3, y + 2, o.w * 0.65, 5, 0.25);
      if (o.kind === 'tall') { pumpkin(ctx, cx, y, o.w + 6, o.top * 0.5, seed); pumpkin(ctx, cx, y - o.top * 0.48, o.w - 4, o.top * 0.52, seed + 3); } else pumpkin(ctx, cx, y, o.w + 6, o.top, seed);
      return true;
    }
    if (o.kind === 'lolly') {
      const by = y - (o.bottom + o.top) / 2 + Math.sin(t * 4 + seed) * 4;
      shadow(ctx, cx, y + 2, 14, 4, 0.16);
      ball(ctx, cx, by, 20, CANDY.cherry);
      ctx.fillStyle = CANDY.cream;
      for (let i = 0; i < 7; i++) { const a = i * 2.4 + seed, d = (i ? 6 + hash(seed, i) * 8 : 0); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, by + Math.sin(a) * d, 3 + hash(i, seed) * 1.5, 0, TAU); ctx.fill(); }
      gloss(ctx, cx - 7, by - 8, 6);
      return true;
    }
  }
  if (art === 'float') {
    if (o.kind === 'gumdrop') {
      // A bowler hat, sitting on the rock.
      shadow(ctx, cx + 3, y + 2, o.w * 0.7, 5, 0.25);
      ctx.beginPath(); ctx.ellipse(cx, y - 4, o.w / 2 + 6, 6, 0, 0, TAU); ctx.fillStyle = CANDY.licorice; ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - o.w * 0.36, y - 6); ctx.bezierCurveTo(cx - o.w * 0.38, y - o.top - 4, cx + o.w * 0.38, y - o.top - 4, cx + o.w * 0.36, y - 6); ctx.closePath();
      const g = ctx.createLinearGradient(cx - o.w / 2, y - o.top, cx + o.w / 2, y);
      g.addColorStop(0, mix(CANDY.licorice, '#ffffff', 0.3)); g.addColorStop(1, CANDY.licorice);
      ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.licorice, 1.4);
      ctx.fillStyle = CANDY.berryRed; ctx.fillRect(cx - o.w * 0.36, y - 14, o.w * 0.72, 5);
      gloss(ctx, cx - 8, y - o.top * 0.65, 6, 0.5);
      return true;
    }
    if (o.kind === 'lolly' || o.kind === 'marsh') {
      // A green apple, floating.
      const lift = o.kind === 'marsh' ? o.bottom : 0;
      const r = o.kind === 'marsh' ? (o.top - o.bottom) / 2 + 2 : 19;
      const ay = o.kind === 'marsh' ? y - lift - r : y - (o.bottom + o.top) / 2 + Math.sin(t * 3 + seed) * 4;
      shadow(ctx, cx + 3, y + 2, 18 * Math.max(0.4, 1 - lift / 160), 5, 0.2);
      apple(ctx, cx, ay, r);
      return true;
    }
  }
  if (art === 'beat') {
    const block = (bx, by, w, h, c) => {
      ctx.fillStyle = c; ctx.fillRect(bx, by, w, h);
      ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 4; ctx.strokeRect(bx, by, w, h);
      ctx.fillStyle = rgba('#ffffff', 0.3); ctx.fillRect(bx + 4, by + 4, w * 0.4, 4);
    };
    const c = PRIMARY[seed % 3];
    if (o.kind === 'gumdrop') { shadow(ctx, cx + 3, y + 2, o.w * 0.6, 5, 0.25); block(x, y - o.top, o.w, o.top, c); return true; }
    if (o.kind === 'tall') { shadow(ctx, cx + 3, y + 2, o.w * 0.6, 5, 0.25); block(x, y - o.top * 0.5, o.w, o.top * 0.5, CANDY.blueberry); block(x + 4, y - o.top, o.w - 8, o.top * 0.5, CANDY.lemon); return true; }
    if (o.kind === 'lolly') { shadow(ctx, cx, y + 2, 14, 4, 0.16); const by = y - o.top + Math.sin(t * 5 + seed) * 2; block(x, by, o.w, o.top - o.bottom, CANDY.lemon); return true; }
    if (o.kind === 'marsh') { shadow(ctx, cx + 3, y + 2, 18 * Math.max(0.4, 1 - o.bottom / 160), 5, 0.2); block(x, y - o.top, o.w, o.top - o.bottom, CANDY.cherry); return true; }
  }
  return false;
}

/** A yellow pumpkin covered in black spots. */
function pumpkin(ctx, x, y, w, h, seed) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2, h / 2, 0, 0, TAU);
  const g = ctx.createLinearGradient(x - w / 2, y - h, x + w / 2, y);
  g.addColorStop(0, mix(CANDY.lemon, '#ffffff', 0.35)); g.addColorStop(1, shade(CANDY.lemon, 0.12));
  ctx.fillStyle = g; ctx.fill(); outline(ctx, shade(CANDY.lemon, 0.45), 1.6);
  ctx.clip();
  // Ribs, and rows of spots that get smaller towards the edges.
  ctx.strokeStyle = rgba(shade(CANDY.lemon, 0.35), 0.8); ctx.lineWidth = 1.4;
  for (const d of [-0.5, -0.17, 0.17, 0.5]) { ctx.beginPath(); ctx.ellipse(x + d * w * 0.5, y - h / 2, w * 0.12, h / 2, 0, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = CANDY.licorice;
  for (let col = -3; col <= 3; col++) {
    for (let row = 0; row < 4; row++) {
      const px = x + col * w * 0.14, py = y - h * (0.15 + row * 0.22) + (col % 2) * h * 0.08;
      const r = Math.max(0.8, (w * 0.06) * (1 - Math.abs(col) / 4.2));
      ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle = EARTH.leafDark; rrect(ctx, x - 3, y - h - 6, 6, 9, 2); ctx.fill();
  void seed;
}

/** A green apple with a leaf (Magritte's). */
function apple(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.75);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.15, x + r * 1.15, y - r * 0.6, x + r, y + r * 0.1);
  ctx.bezierCurveTo(x + r * 0.9, y + r * 0.85, x + r * 0.35, y + r * 1.05, x, y + r * 0.85);
  ctx.bezierCurveTo(x - r * 0.35, y + r * 1.05, x - r * 0.9, y + r * 0.85, x - r, y + r * 0.1);
  ctx.bezierCurveTo(x - r * 1.15, y - r * 0.6, x - r * 0.6, y - r * 1.15, x, y - r * 0.75);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, mix(CANDY.lime, '#ffffff', 0.3)); g.addColorStop(1, shade(CANDY.lime, 0.2));
  ctx.fillStyle = g; ctx.fill(); outline(ctx, shade(CANDY.lime, 0.45), 1.6);
  ctx.strokeStyle = EARTH.bark; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - r * 0.7); ctx.lineTo(x + r * 0.1, y - r * 1.1); ctx.stroke();
  leaf(ctx, x + r * 0.1, y - r * 1.05, r * 0.6, -0.5, EARTH.leaf);
  gloss(ctx, x - r * 0.4, y - r * 0.35, r * 0.25, 0.6);
}
