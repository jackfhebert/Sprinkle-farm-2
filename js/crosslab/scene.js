// Snail Crossing: drawing. The board seen from above (rows of grass,
// candy-cart roads and the syrup river, the veggie garden at the top),
// scaled to fit. The snail is drawn side on, so you can see his lollipop
// shell: he hops cell to cell, hides in his shell when bumped, nibbles any
// candy next to him when he's been still a while, and munches each
// vegetable he reaches.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH } from '../art/palette.js';
import { ball, oval, outline, shade, shadow, leaf, sparkle, rrect, gloss, hash } from '../art/kit.js';
import { smile } from '../art/disasters.js';
import { drawHedge } from '../crawllab/scene.js';
import { W as COLS, HOP_SECS, MUNCH_AFTER, objectsAt, treatNear, homeX } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const CARTS = [CANDY.bubblegum, CANDY.sky, CANDY.lemon, CANDY.grape, CANDY.mint, CANDY.tangerine];
const TREATS = [CANDY.strawberry, CANDY.grape, CANDY.lemon, CANDY.mint];

/** Where the w x h board sits on a W x H screen (cells are u px). */
export function fit(W, H, w, h, pad = {}) {
  const top = pad.top ?? 0, bottom = pad.bottom ?? 0, side = pad.side ?? 0;
  const aw = Math.max(40, W - side * 2), ah = Math.max(40, H - top - bottom);
  const u = Math.max(4, Math.floor(Math.min(aw / (w + 0.6), ah / (h + 0.4))));
  return { u, ox: Math.round((W - w * u) / 2), oy: Math.round(top + (ah - h * u) / 2) };
}

// ---- Pieces (drawn at a cell centre, u = cell size) ------------------------------------------

/** A vegetable growing in the garden. bite 0..1: how much of it is eaten. */
export function drawVeg(ctx, x, y, u, veg, t, bite = 0) {
  const k = 1 - bite * 0.85;
  if (k <= 0.16) return;
  const sway = Math.sin(t * 2 + x * 0.1) * 0.06;
  shadow(ctx, x + u * 0.04, y + u * 0.32, u * 0.3 * k, u * 0.08, 0.2);
  ctx.save();
  ctx.translate(x, y + u * 0.3);
  ctx.scale(k, k);
  ctx.translate(0, -u * 0.3);
  if (veg === 'carrot') {
    for (const a of [-2.0, -1.57, -1.15]) leaf(ctx, 0, -u * 0.12, u * 0.32, a + sway, EARTH.leaf);
    ctx.beginPath();
    ctx.moveTo(-u * 0.2, -u * 0.12);
    ctx.quadraticCurveTo(0, -u * 0.2, u * 0.2, -u * 0.12);
    ctx.quadraticCurveTo(u * 0.08, u * 0.2, 0, u * 0.36);
    ctx.quadraticCurveTo(-u * 0.08, u * 0.2, -u * 0.2, -u * 0.12);
    ctx.fillStyle = CANDY.tangerine;
    ctx.fill();
    outline(ctx, CANDY.tangerine, 1.3);
    ctx.strokeStyle = shade(CANDY.tangerine, 0.3);
    ctx.lineWidth = 1;
    for (const yy of [0, 0.12, 0.22]) { ctx.beginPath(); ctx.moveTo(-u * 0.1 * (1 - yy * 2), yy * u); ctx.lineTo(u * 0.04, yy * u + u * 0.02); ctx.stroke(); }
  } else if (veg === 'lettuce') {
    for (const [dx, dy, r, c] of [[-0.18, 0.06, 0.2, EARTH.leafDark], [0.18, 0.06, 0.2, EARTH.leafDark], [0, -0.08, 0.24, EARTH.leaf], [-0.1, 0.12, 0.17, CANDY.lime], [0.1, 0.12, 0.17, CANDY.lime]]) {
      ball(ctx, dx * u, dy * u, r * u, c, { line: 1.1, glossy: c === CANDY.lime });
    }
    ctx.strokeStyle = shade(CANDY.lime, 0.2);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, u * 0.24); ctx.lineTo(0, -u * 0.05); ctx.stroke();
  } else if (veg === 'broccoli') {
    ctx.fillStyle = CANDY.pistachio;
    rrect(ctx, -u * 0.08, -u * 0.02, u * 0.16, u * 0.34, u * 0.05);
    ctx.fill();
    outline(ctx, CANDY.pistachio, 1.1);
    for (const [dx, dy, r] of [[-0.18, -0.06, 0.15], [0.18, -0.06, 0.15], [-0.08, -0.2, 0.16], [0.1, -0.2, 0.15], [0, -0.06, 0.15]]) {
      ball(ctx, dx * u, dy * u, r * u, EARTH.leafDark, { line: 1, glossy: false });
    }
    ctx.fillStyle = rgba(CANDY.lime, 0.6);
    for (const [dx, dy] of [[-0.12, -0.26], [0.04, -0.28], [-0.2, -0.1]]) { ctx.beginPath(); ctx.arc(dx * u, dy * u, u * 0.035, 0, TAU); ctx.fill(); }
  } else if (veg === 'tomato') {
    ball(ctx, 0, u * 0.06, u * 0.26, CANDY.cherry, { line: 1.3 });
    for (let i = 0; i < 5; i++) leaf(ctx, 0, -u * 0.18, u * 0.14, -Math.PI / 2 + (i - 2) * 0.75, EARTH.leaf);
    ctx.strokeStyle = EARTH.leafDark;
    ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -u * 0.18); ctx.lineTo(u * 0.03, -u * 0.28); ctx.stroke();
  } else {
    // A pea pod, split open.
    oval(ctx, 0, u * 0.04, u * 0.36, u * 0.16, EARTH.leaf, { rot: -0.25, line: 1.2 });
    ctx.save();
    ctx.rotate(-0.25);
    ctx.fillStyle = shade(EARTH.leaf, 0.25);
    ctx.beginPath(); ctx.ellipse(0, u * 0.04, u * 0.3, u * 0.08, 0, 0, TAU); ctx.fill();
    for (const dx of [-0.2, -0.07, 0.07, 0.2]) ball(ctx, dx * u, u * 0.03, u * 0.075, CANDY.lime, { line: 0.8 });
    ctx.restore();
    leaf(ctx, u * 0.3, -u * 0.08, u * 0.14, -0.9 + sway, EARTH.leafDark);
  }
  ctx.restore();
}

/** A candy cart (or a long candy truck) w px long, heading right if v > 0. */
export function drawCart(ctx, x, y, w, u, v, kind, color) {
  const face = v >= 0 ? 1 : -1;
  const h = u * 0.62;
  shadow(ctx, x + u * 0.06, y + u * 0.36, w * 0.5, u * 0.1, 0.22);
  const left = x - w / 2 + u * 0.06, wide = w - u * 0.12;
  // Wheels.
  for (const k of kind === 'truck' ? [0.15, 0.45, 0.85] : [0.22, 0.78]) {
    ball(ctx, left + wide * k, y + u * 0.26, u * 0.12, CANDY.licorice, { glossy: false, line: 1 });
    ball(ctx, left + wide * k, y + u * 0.26, u * 0.045, CANDY.cream, { glossy: false, line: 0 });
  }
  if (kind === 'truck') {
    // A big box of sweets with a little cab at the front.
    const cabW = u * 0.8;
    const boxL = face > 0 ? left : left + cabW, boxW = wide - cabW;
    ctx.fillStyle = color;
    rrect(ctx, boxL, y - h / 2 - u * 0.04, boxW, h, u * 0.12);
    ctx.fill();
    outline(ctx, color, 1.4);
    ctx.fillStyle = rgba(CANDY.cream, 0.9);
    for (let i = 0; i < Math.floor(boxW / (u * 0.45)); i++) {
      ctx.beginPath(); ctx.arc(boxL + u * 0.3 + i * u * 0.45, y - u * 0.04, u * 0.09, 0, TAU); ctx.fill();
    }
    const cabL = face > 0 ? left + wide - cabW : left;
    ctx.fillStyle = CANDY.cherry;
    rrect(ctx, cabL + u * 0.04, y - h / 2 + u * 0.08, cabW - u * 0.08, h - u * 0.12, u * 0.14);
    ctx.fill();
    outline(ctx, CANDY.cherry, 1.3);
    ctx.fillStyle = CANDY.sky;
    rrect(ctx, cabL + (face > 0 ? cabW * 0.45 : cabW * 0.12), y - h / 2 + u * 0.16, cabW * 0.4, h * 0.36, u * 0.06);
    ctx.fill();
  } else {
    // A little ice-cream style cart with a striped awning.
    ctx.fillStyle = color;
    rrect(ctx, left, y - h / 2 + u * 0.08, wide, h - u * 0.08, u * 0.14);
    ctx.fill();
    outline(ctx, color, 1.4);
    const aw = wide + u * 0.1;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? CANDY.cream : CANDY.strawberry;
      rrect(ctx, x - aw / 2 + (aw / 4) * i, y - h / 2 - u * 0.06, aw / 4, u * 0.16, i === 0 || i === 3 ? u * 0.06 : 0);
      ctx.fill();
    }
    ctx.strokeStyle = shade(CANDY.strawberry, 0.3);
    ctx.lineWidth = 1;
    ctx.strokeRect(x - aw / 2, y - h / 2 - u * 0.06, aw, u * 0.16);
    ball(ctx, x, y + u * 0.04, u * 0.11, CANDY.cream, { line: 0.9 });
  }
  // A headlamp at the front.
  ball(ctx, face > 0 ? left + wide - u * 0.04 : left + u * 0.04, y + u * 0.06, u * 0.06, CANDY.lemon, { glossy: false, line: 0.6 });
}

/** A long floating cookie, w px long. */
export function drawCookie(ctx, x, y, w, u, seed = 0) {
  const h = u * 0.7;
  ctx.fillStyle = rgba(shade(CANDY.toffee, 0.25), 0.55);
  rrect(ctx, x - w / 2 + u * 0.06, y - h / 2 + u * 0.08, w - u * 0.06, h, h / 2);
  ctx.fill();
  ctx.fillStyle = CANDY.cookie;
  rrect(ctx, x - w / 2 + u * 0.04, y - h / 2, w - u * 0.08, h, h / 2);
  ctx.fill();
  outline(ctx, CANDY.cookie, 1.4);
  ctx.fillStyle = rgba(CANDY.cream, 0.35);
  rrect(ctx, x - w / 2 + u * 0.2, y - h / 2 + u * 0.08, w - u * 0.5, h * 0.22, h * 0.11);
  ctx.fill();
  const n = Math.max(2, Math.round(w / u * 2.2));
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + u * 0.25 + (w - u * 0.5) * (i + hash(seed, i) * 0.6) / n;
    const cy = y + (hash(seed, i, 7) - 0.5) * h * 0.55;
    ctx.fillStyle = CANDY.chocolate;
    ctx.beginPath(); ctx.ellipse(cx, cy, u * 0.06, u * 0.05, 0, 0, TAU); ctx.fill();
  }
}

/** A gummy turtle. sink 0..1: how far he's dipped under. */
export function drawTurtle(ctx, x, y, u, t, face = 1, sink = 0) {
  if (sink >= 1) {
    // Just bubbles where he's gone under.
    ctx.strokeStyle = rgba(CANDY.cream, 0.8);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const r = u * (0.05 + ((t * 0.8 + i / 3) % 1) * 0.08);
      ctx.beginPath(); ctx.arc(x + (i - 1) * u * 0.18, y - ((t + i * 0.3) % 1) * u * 0.1, r, 0, TAU); ctx.stroke();
    }
    return;
  }
  const s = 1 - sink * 0.35;
  ctx.save();
  ctx.globalAlpha *= 1 - sink * 0.45;
  const paddle = Math.sin(t * 6 + x) * u * 0.04;
  for (const [dx, dy] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]]) {
    ball(ctx, x + dx * u * s + (dy < 0 ? paddle : -paddle), y + dy * u * s, u * 0.09 * s, CANDY.lime, { glossy: false, line: 0.8 });
  }
  ball(ctx, x + face * u * 0.36 * s, y, u * 0.13 * s, CANDY.lime, { glossy: false, line: 1 });
  ctx.fillStyle = CANDY.licorice;
  ctx.beginPath(); ctx.arc(x + face * u * 0.41 * s, y - u * 0.05 * s, u * 0.03, 0, TAU); ctx.fill();
  ball(ctx, x, y, u * 0.3 * s, CANDY.mint, { line: 1.3 });
  ctx.strokeStyle = shade(CANDY.mint, 0.25);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.moveTo(x + Math.cos(a) * u * 0.1 * s, y + Math.sin(a) * u * 0.1 * s); ctx.lineTo(x + Math.cos(a) * u * 0.26 * s, y + Math.sin(a) * u * 0.26 * s); }
  ctx.stroke();
  ctx.restore();
  if (sink > 0) {
    ctx.fillStyle = rgba(CANDY.cream, 0.8);
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(x + (i ? 0.3 : -0.32) * u, y - u * 0.3 - ((t * 2 + i * 0.5) % 1) * u * 0.15, u * 0.045, 0, TAU); ctx.fill(); }
  }
}

/** A dropped sweet on the grass. bite 0..1: how much has been nibbled. */
export function drawTreat(ctx, x, y, u, kind, bite = 0) {
  const k = 1 - bite * 0.8;
  if (k <= 0.2) return;
  const c = TREATS[kind % TREATS.length];
  shadow(ctx, x + u * 0.03, y + u * 0.14, u * 0.18 * k, u * 0.05, 0.18);
  if (kind === 1) {
    // A lollipop lying on the grass.
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = Math.max(1.5, u * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u * 0.26 * k, y + u * 0.1 * k); ctx.stroke();
    ball(ctx, x - u * 0.04, y - u * 0.02, u * 0.14 * k, c, { line: 1 });
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x - u * 0.04, y - u * 0.02, u * 0.07 * k, 0, TAU * 0.8); ctx.stroke();
  } else if (kind === 2) {
    // A gumdrop.
    ctx.beginPath();
    ctx.moveTo(x - u * 0.15 * k, y + u * 0.1 * k);
    ctx.quadraticCurveTo(x - u * 0.15 * k, y - u * 0.15 * k, x, y - u * 0.15 * k);
    ctx.quadraticCurveTo(x + u * 0.15 * k, y - u * 0.15 * k, x + u * 0.15 * k, y + u * 0.1 * k);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    outline(ctx, c, 1);
    ctx.fillStyle = rgba(CANDY.cream, 0.8);
    for (const [dx, dy] of [[-0.05, -0.04], [0.06, 0.02], [-0.02, 0.06]]) { ctx.beginPath(); ctx.arc(x + dx * u * k, y + dy * u * k, u * 0.018, 0, TAU); ctx.fill(); }
  } else {
    // A wrapped sweet (or a jellybean).
    if (kind === 0) {
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + sx * u * 0.1 * k, y);
        ctx.lineTo(x + sx * u * 0.24 * k, y - u * 0.08 * k);
        ctx.lineTo(x + sx * u * 0.24 * k, y + u * 0.08 * k);
        ctx.closePath();
        ctx.fillStyle = shade(c, 0.12);
        ctx.fill();
      }
    }
    oval(ctx, x, y, u * 0.14 * k, u * 0.1 * k, c, { line: 1, rot: kind === 3 ? -0.4 : 0 });
  }
  if (bite > 0.05) {
    // Bite marks: little grass-coloured scallops out of one side.
    ctx.fillStyle = EARTH.grass;
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(x + u * 0.16 * k, y + (i - 0.5) * u * 0.1, u * 0.06 * Math.min(1, bite * 3), 0, TAU); ctx.fill(); }
  }
}

/**
 * The snail, side on, standing on (x, y). opts: face (1 right, -1 left),
 * hide (tucked in his shell), chew (0..1 jaw), lift (px up, mid-hop),
 * happy.
 */
export function drawCrossSnail(ctx, x, y, u, t, opts = {}) {
  const face = opts.face ?? 1;
  const lift = opts.lift ?? 0;
  const s = u / 60;
  shadow(ctx, x + u * 0.04, y + u * 0.36, u * 0.4 * (1 - Math.min(0.4, lift / u)), u * 0.1, 0.24);
  ctx.save();
  ctx.translate(x, y + u * 0.34 - lift);
  ctx.scale(s * face, s);
  if (!opts.hide) {
    const creep = Math.sin(t * 3) * 1.5;
    // Body: a long soft foot, the head end raised.
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-28, -9, -14, -10);
    ctx.lineTo(12 + creep, -12);
    ctx.quadraticCurveTo(24 + creep, -14, 25 + creep, -4);
    ctx.quadraticCurveTo(25 + creep, 0, 18, 0);
    ctx.closePath();
    ctx.fillStyle = CANDY.lime;
    ctx.fill();
    outline(ctx, CANDY.lime, 1.4);
    // Head, with stalk eyes.
    const hx = 20 + creep, hy = -20 + (opts.chew ? Math.sin(t * 14) * 1.2 : 0);
    ball(ctx, hx, hy, 9, CANDY.lime, { glossy: false, line: 1.2 });
    for (const dx of [-3, 4]) {
      const ey = -40 + Math.sin(t * 3 + dx) * 2;
      ctx.beginPath();
      ctx.moveTo(hx + dx * 0.5, hy - 6);
      ctx.lineTo(hx + dx, ey);
      ctx.strokeStyle = shade(CANDY.lime, 0.2);
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ball(ctx, hx + dx, ey, 4, '#ffffff', { glossy: false, line: 0.8 });
      ctx.fillStyle = CANDY.licorice;
      ctx.beginPath(); ctx.arc(hx + dx + 1.2, ey + 0.5, 1.9, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = rgba(CANDY.strawberry, 0.45);
    ctx.beginPath(); ctx.arc(hx + 1, hy + 2, 2.6, 0, TAU); ctx.fill();
    if (opts.chew) {
      // Munch munch: the mouth opens and shuts.
      const open = (Math.sin(t * 14) + 1) / 2;
      ctx.fillStyle = CANDY.berryRed;
      ctx.beginPath(); ctx.ellipse(hx + 6, hy + 3, 2.6, 0.6 + open * 2.4, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = CANDY.licorice;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else smile(ctx, hx + 5, hy + 4, 3.2, !!opts.happy);
  }
  // The shell: a swirly lollipop.
  const sy = opts.hide ? -16 : -22;
  ball(ctx, -4, sy, 17, CANDY.strawberry, { glossy: false, line: 1.5 });
  ctx.beginPath();
  for (let a = 0; a < TAU * 2.4; a += 0.2) {
    const rr = 1.2 + a * 0.95;
    const px = -4 + Math.cos(a) * rr, py = sy + Math.sin(a) * rr;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = CANDY.cream;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.stroke();
  gloss(ctx, -9, sy - 7, 10);
  ctx.restore();
}

// ---- The scene ---------------------------------------------------------------------------------

/** A jelly trampoline on the grass. squish 0..1: just bounced on. */
export function drawPad(ctx, x, y, u, t, squish = 0) {
  const k = 1 - squish * 0.35;
  const wob = 1 + Math.sin(t * 5 + x) * 0.03;
  ctx.fillStyle = rgba(EARTH.grassDark, 0.5);
  ctx.beginPath(); ctx.ellipse(x + u * 0.03, y + u * 0.2, u * 0.4, u * 0.13, 0, 0, TAU); ctx.fill();
  oval(ctx, x, y + u * 0.08 + squish * u * 0.06, u * 0.38 * wob, u * 0.22 * k, CANDY.bubblegum, { line: Math.max(1, u * 0.04) });
  oval(ctx, x, y + u * 0.02 + squish * u * 0.06, u * 0.26, u * 0.12 * k, CANDY.strawberry, { glossy: false, line: 0.6 });
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath(); ctx.ellipse(x - u * 0.12, y - u * 0.02, u * 0.08, u * 0.035, -0.3, 0, TAU); ctx.fill();
}

export function createScene() {
  let bits = [];        // crumbs, hearts and stars: { x, y, vx, vy, life, c, star, heart }
  let time = 0;
  let face = 1;
  let yum = null;       // { x, veg, at } the veggie being munched
  let ouch = null;      // { why, at }
  let winAt = -1;
  let crumbT = 0;
  let boings = {};      // "x,y" of a trampoline -> when it last went boing
  let view = { u: 20, ox: 0, oy: 0 };
  const burst = (x, y, n, c, opts = {}) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.3;
      bits.push({ x, y, vx: Math.cos(a) * (opts.speed ?? 2), vy: Math.sin(a) * (opts.speed ?? 2) - (opts.up ?? 1), life: opts.life ?? 0.6, c: Array.isArray(c) ? c[i % c.length] : c, star: opts.star, heart: opts.heart, g: opts.g ?? 6 });
    }
  };
  return {
    get view() { return view; },
    reset() { bits = []; face = 1; yum = null; ouch = null; winAt = -1; boings = {}; },
    onEvent(e, s) {
      if (e.type === 'hop' && (e.d === 'left' || e.d === 'right')) face = e.d === 'right' ? 1 : -1;
      if (e.type === 'home') {
        yum = { x: e.x, veg: e.veg, at: time };
        burst(e.x + 0.5, 0.5, 8, [EARTH.leaf, CANDY.lime], { life: 0.7 });
      }
      if (e.type === 'ouch') {
        ouch = { why: e.why, at: time, x: e.x, y: e.y };
        burst(e.x + 0.5, e.y + 0.2, 6, CANDY.lemon, { star: true, up: 2.5, life: 0.9 });
      }
      if (e.type === 'boing') {
        boings[`${Math.round(e.x)},${e.y}`] = time;
        burst(e.x + 0.5, e.y + 0.6, 8, [CANDY.bubblegum, CANDY.strawberry, '#ffffff'], { speed: 2.5, up: 1.5, life: 0.5 });
      }
      if (e.type === 'nibbled') burst(e.x + 0.5, e.y + 0.5, 6, CANDY.cream, { speed: 1.2, life: 0.5 });
      if (e.type === 'done' && e.won) {
        winAt = time;
        burst(s ? s.x + 0.5 : 6, 0.3, 10, CANDY.strawberry, { heart: true, up: 2, speed: 1.4, life: 1.6, g: -0.5 });
      }
    },
    update(dt, s) {
      time += dt;
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.life -= dt; }
      bits = bits.filter((b) => b.life > 0);
      // Nibbling: turn to the candy and drop crumbs now and then.
      const q = s && s.idle > MUNCH_AFTER ? treatNear(s) : null;
      if (q) {
        if (Math.abs(q.x - s.x) > 0.3) face = q.x > s.x ? 1 : -1;
        crumbT -= dt;
        if (crumbT <= 0) {
          crumbT = 0.35;
          bits.push({ x: q.x + 0.5 + (hash(Math.floor(time * 10)) - 0.5) * 0.3, y: q.y + 0.45, vx: (hash(Math.floor(time * 10), 2) - 0.5) * 1.5, vy: -1.5, life: 0.5, c: TREATS[q.kind % TREATS.length], g: 6 });
        }
      }
    },
    /** True while he's nibbling candy (for a munch sound). */
    munching(s) { return s.idle > MUNCH_AFTER && !!treatNear(s); },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      const rows = s.rows.length;
      view = fit(W, H, COLS, rows, pad);
      const { u, ox, oy } = view;
      const cx = (x) => ox + (x + 0.5) * u, cy = (y) => oy + (y + 0.5) * u;
      ctx.fillStyle = EARTH.grassDark;
      ctx.fillRect(0, 0, W, H);

      // The rows.
      s.rows.forEach((r, y) => {
        const top = oy + y * u;
        if (r.t === 'garden') {
          ctx.fillStyle = EARTH.soil;
          ctx.fillRect(ox, top, COLS * u, u);
          ctx.fillStyle = EARTH.soilLight;
          for (let x = 0; x < COLS; x++) { rrect(ctx, ox + x * u + u * 0.12, top + u * 0.55, u * 0.76, u * 0.3, u * 0.12); ctx.fill(); }
          if (!s.level.garden) for (let x = 0; x < COLS; x++) if (!s.homes.some((h) => h.x === x)) drawHedge(ctx, cx(x), cy(y), u, x + 3);
        } else if (r.t === 'grass') {
          for (let x = 0; x < COLS; x++) {
            ctx.fillStyle = (x + y) % 2 ? EARTH.grass : EARTH.grassLight;
            ctx.fillRect(ox + x * u, top, u, u);
          }
          for (const px of r.pads ?? []) drawPad(ctx, cx(px), cy(y), u, t, Math.max(0, 1 - (time - (boings[`${px},${y}`] ?? -9)) * 4));
          for (let i = 0; i < 4; i++) {
            const fx = ox + hash(y, i, s.index) * COLS * u, fy = top + u * (0.2 + hash(i, y) * 0.6);
            ctx.fillStyle = [CANDY.cream, CANDY.lemon, CANDY.bubblegum][i % 3];
            ctx.beginPath(); ctx.arc(fx, fy, u * 0.05, 0, TAU); ctx.fill();
          }
        } else if (r.t === 'road') {
          ctx.fillStyle = EARTH.stone;
          ctx.fillRect(ox, top, COLS * u, u);
          ctx.fillStyle = shade(EARTH.stone, 0.15);
          ctx.fillRect(ox, top, COLS * u, Math.max(1, u * 0.05));
          ctx.fillRect(ox, top + u - Math.max(1, u * 0.05), COLS * u, Math.max(1, u * 0.05));
          if (s.rows[y + 1]?.t === 'road') {
            ctx.fillStyle = CANDY.cream;
            for (let x = 0; x < COLS; x++) { rrect(ctx, ox + x * u + u * 0.25, top + u - u * 0.04, u * 0.5, u * 0.08, u * 0.04); ctx.fill(); }
          }
        } else {
          ctx.fillStyle = CANDY.caramel;
          ctx.fillRect(ox, top, COLS * u, u);
          // Slow ripples drifting with the stream.
          ctx.strokeStyle = rgba(CANDY.vanilla, 0.45);
          ctx.lineWidth = Math.max(1, u * 0.04);
          ctx.lineCap = 'round';
          for (let i = 0; i < 7; i++) {
            const span = COLS + 2;
            const rx = ((hash(i, y) * span + r.v * 0.5 * t) % span + span) % span - 1;
            const ry = top + u * (0.2 + hash(y, i, 2) * 0.6);
            ctx.beginPath(); ctx.moveTo(ox + rx * u, ry); ctx.quadraticCurveTo(ox + (rx + 0.25) * u, ry - u * 0.06, ox + (rx + 0.5) * u, ry); ctx.stroke();
          }
        }
      });

      // The veggies (eaten ones leave a little patch of crumbs).
      for (const h of s.homes) {
        // Dancing veggies slide along and wrap round (drawn on both sides as they go).
        const hx0 = homeX(s, h);
        const munch = yum && h.eaten && yum.x === h.ateAt && time - yum.at < 1;
        for (const hx of hx0 > COLS - 1 ? [hx0, hx0 - COLS] : [hx0]) {
          if (h.eaten && !munch) {
            ctx.fillStyle = EARTH.soilDark;
            ctx.beginPath(); ctx.ellipse(cx(hx), cy(0) + u * 0.25, u * 0.26, u * 0.08, 0, 0, TAU); ctx.fill();
            if (Math.floor(t * 1.5 + h.x) % 4 === 0) sparkle(ctx, cx(hx) + u * 0.2, cy(0) - u * 0.15, u * 0.12, t * 4, CANDY.lemon);
          } else {
            const bite = munch ? Math.min(1, (time - yum.at) / 0.9) : 0;
            const dance = s.level.garden ? Math.sin(t * 8 + h.x) * u * 0.05 : 0;
            drawVeg(ctx, cx(hx), cy(0) + dance, u, h.veg, t, bite);
          }
        }
      }

      // Candy on the grass.
      for (const q of s.treats) drawTreat(ctx, cx(q.x), cy(q.y), u, q.kind, q.bite ?? 0);

      // Carts, cookies and turtles.
      s.rows.forEach((r, y) => {
        if (r.t !== 'road' && r.t !== 'syrup') return;
        objectsAt(r, s.t).forEach((o, i) => {
          if (o.x > COLS + 0.5 || o.x + o.len < -0.5) return;
          const mid = ox + (o.x + o.len / 2) * u;
          if (r.t === 'road') drawCart(ctx, mid, cy(y), o.len * u, u, r.v, r.kind, CARTS[(i + y) % CARTS.length]);
          else if (r.kind === 'turtle') {
            for (let k = 0; k < o.len; k++) drawTurtle(ctx, ox + (o.x + k + 0.5) * u, cy(y), u, t + k * 0.2, r.v >= 0 ? 1 : -1, o.under ? 1 : o.sinking);
          } else drawCookie(ctx, mid, cy(y), o.len * u, u, i + y * 7);
        });
      });

      // Clip the board's edges so carts slide in and out neatly.
      ctx.fillStyle = EARTH.grassDark;
      ctx.fillRect(0, oy, ox, rows * u);
      ctx.fillRect(ox + COLS * u, oy, W - ox - COLS * u, rows * u);
      ctx.strokeStyle = shade(EARTH.grassDark, 0.25);
      ctx.lineWidth = 2;
      ctx.strokeRect(ox, oy, COLS * u, rows * u);

      // The snail.
      let sx = s.x, sy = s.y, lift = 0;
      if (s.from && s.hopT > 0) {
        const len = s.bounced ? HOP_SECS * 2 : HOP_SECS;
        const k = 1 - s.hopT / len;
        sx = s.from.x + (s.x - s.from.x) * k;
        sy = s.from.y + (s.y - s.from.y) * k;
        lift = Math.sin(k * Math.PI) * u * (s.bounced ? 0.9 : 0.3);
      }
      const won = winAt >= 0;
      if (s.phase === 'ouch' && ouch) {
        // Tucked in his shell (bobbing in the syrup, or spun by a cart).
        const k = time - ouch.at;
        const bob = ouch.why === 'syrup' || ouch.why === 'edge' ? Math.sin(k * 6) * u * 0.05 : 0;
        ctx.save();
        ctx.translate(cx(sx), cy(sy) + bob);
        if (ouch.why === 'cart') ctx.rotate(Math.sin(k * 10) * 0.25 * Math.max(0, 1 - k));
        drawCrossSnail(ctx, 0, 0, u, t, { face, hide: true });
        ctx.restore();
      } else {
        const chewing = s.phase === 'yum' || won || (s.phase === 'play' && s.idle > MUNCH_AFTER && !!treatNear(s));
        drawCrossSnail(ctx, cx(sx), cy(sy), u, t, { face, lift, chew: chewing, happy: s.idle > 1 });
      }
      if (s.phase === 'play' && s.hops === 0 && s.t < 30) {
        // A ring round him at the start: "this is you".
        ctx.strokeStyle = rgba('#ffffff', 0.85);
        ctx.lineWidth = Math.max(2, u * 0.06);
        ctx.beginPath(); ctx.arc(cx(sx), cy(sy), u * (0.62 + 0.06 * Math.sin(t * 5)), 0, TAU); ctx.stroke();
      }

      // Crumbs, stars and hearts.
      for (const b of bits) {
        ctx.globalAlpha = Math.min(1, b.life * 2);
        const bx = ox + b.x * u, by = oy + b.y * u;
        if (b.star) sparkle(ctx, bx, by, u * 0.22, time * 4, b.c);
        else if (b.heart) {
          const r = u * 0.12;
          ctx.fillStyle = b.c;
          ctx.beginPath();
          ctx.moveTo(bx, by + r);
          ctx.bezierCurveTo(bx - r * 2, by - r * 0.4, bx - r * 0.6, by - r * 1.8, bx, by - r * 0.5);
          ctx.bezierCurveTo(bx + r * 0.6, by - r * 1.8, bx + r * 2, by - r * 0.4, bx, by + r);
          ctx.fill();
        } else { ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(bx, by, u * 0.06, 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    },
  };
}
