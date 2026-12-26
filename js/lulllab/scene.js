// Lullaby Hop: drawing. A starry candy night over the farm, a smiling moon,
// and jelly trampolines with the Giant Jelly Bunny (and, on some levels,
// baby bunnies) bouncing on them. A bunny squishes as it lands and stretches
// as it shoots up; its eyes get heavier as the bounces get lower, and once
// asleep it curls up with little Zs. The cue for a pat: a soft ring that
// closes in on the trampoline as the bunny comes down (Backwards Bounce: the
// ring is up at the top of the bounce). The Giant Bunny's shadow on the
// grass shows where it will land.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, sparkle, shadow, rrect } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { W as WW, MOON_H, HIC, bunnyPos, targetAt } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** Each bunny's jelly: the big one is strawberry, the babies all sorts. */
export const BUNNY_COLORS = [CANDY.strawberry, CANDY.grape, CANDY.lime, CANDY.sky, CANDY.lemon, CANDY.tangerine, CANDY.mint, CANDY.bubblegum];

// ---- Little drawings ------------------------------------------------------------------------------------------

/**
 * A jelly bunny standing on ground point (x, y), about 1.7u tall at size 1.
 * opts: { size, color, squash (-1..1: + flattens, - stretches), open (0..1,
 * how open its eyes are), asleep, giggle (0..1), t, alpha }
 */
export function drawJellyBunny(ctx, x, y, u, opts = {}) {
  const t = opts.t ?? 0;
  const size = opts.size ?? 1;
  const color = opts.color ?? CANDY.strawberry;
  const jelly = mix(color, '#ffffff', 0.2);
  const k = (u * size) / 34;
  const sq = Math.max(-1, Math.min(1, opts.squash ?? 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * (1 + sq * 0.28), k * (1 - sq * 0.3));
  ctx.globalAlpha = opts.alpha ?? 1;
  const a0 = ctx.globalAlpha;
  if (opts.asleep) {
    // curled up in a round jelly ball, ears laid back, breathing slowly
    const br = Math.sin(t * 1.6) * 0.8;
    ctx.globalAlpha = a0 * 0.92;
    oval(ctx, -14, -12, 13, 4.5, jelly, { glossy: false, line: 1.2, rot: 0.25 });
    oval(ctx, 0, -12, 19 + br, 12 + br * 0.6, jelly);
    ball(ctx, 10, -15, 10.5, jelly);
    ctx.globalAlpha = a0;
    ball(ctx, -19, -9, 5, '#ffffff', { glossy: false, line: 1 });
    eyes(ctx, 11, -16, 3.6, 2.4, t, true);
    ball(ctx, 6, -11, 1.8, CANDY.bubblegum, { glossy: false, line: 0 });
    ball(ctx, 16, -11, 1.8, CANDY.bubblegum, { glossy: false, line: 0 });
    ball(ctx, 11, -11.5, 1.4, CANDY.cherry, { glossy: false, line: 0 });
    ctx.restore();
    return;
  }
  const wob = Math.sin(t * 7) * 1.2;
  ctx.globalAlpha = a0 * 0.92;
  // ears, drooping a little as it gets sleepy
  const open = clamp01(opts.open ?? 1);
  for (const [ex, a] of [[-6, -0.22], [6, 0.22]]) {
    ctx.save();
    ctx.translate(ex, -40);
    ctx.rotate(a * (1 + (1 - open) * 2.2) + Math.sin(t * 3 + ex) * 0.06);
    oval(ctx, 0, -12, 4.5, 13, jelly, { glossy: false, line: 1.2 });
    oval(ctx, 0, -12, 2.2, 9, CANDY.bubblegum, { glossy: false, line: 0 });
    ctx.restore();
  }
  oval(ctx, -8, -2.5, 6.5, 3.5, jelly, { glossy: false, line: 1.1 });
  oval(ctx, 8, -2.5, 6.5, 3.5, jelly, { glossy: false, line: 1.1 });
  oval(ctx, 0, -15, 15 + wob * 0.5, 13 - wob * 0.4, jelly);
  ball(ctx, 0, -33, 12, jelly);
  ctx.globalAlpha = a0;
  oval(ctx, 0, -14, 8, 8, mix(CANDY.bubblegum, '#ffffff', 0.45), { glossy: false, line: 0 });
  // eyes: wide open when bouncy, heavy lids when sleepy
  const ey = -35;
  for (const dx of [-4.6, 4.6]) {
    if (open < 0.12) {
      ctx.beginPath();
      ctx.arc(dx, ey, 2.6, 0.15, Math.PI - 0.15);
      ctx.strokeStyle = CANDY.licorice;
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      continue;
    }
    const r = 2.8, ry = r * (0.25 + 0.75 * open);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(dx, ey + (r - ry) * 0.5, r, ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = CANDY.licorice;
    ctx.beginPath(); ctx.ellipse(dx + 0.3, ey + (r - ry) * 0.5 + 0.3, r * 0.56, Math.min(ry, r * 0.56), 0, 0, TAU); ctx.fill();
    // the lid
    if (open < 0.95) {
      ctx.beginPath();
      ctx.moveTo(dx - r - 0.4, ey - r * (1 - open) * 0.4);
      ctx.lineTo(dx + r + 0.4, ey - r * (1 - open) * 0.4);
      ctx.strokeStyle = shade(jelly, 0.45);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ball(ctx, -9, -29, 2.2, CANDY.bubblegum, { glossy: false, line: 0 });
  ball(ctx, 9, -29, 2.2, CANDY.bubblegum, { glossy: false, line: 0 });
  ball(ctx, 0, -30.5, 1.7, CANDY.cherry, { glossy: false, line: 0 });
  if (opts.giggle > 0.05) {
    // a big giggly grin
    ctx.beginPath();
    ctx.ellipse(0, -26.5, 3.6, 2.4 + opts.giggle * 1.2, 0, 0, Math.PI);
    ctx.fillStyle = CANDY.berryRed;
    ctx.fill();
    outline(ctx, CANDY.berryRed, 0.8);
  } else if (open < 0.45) {
    // a little yawny "o"
    ctx.beginPath();
    ctx.ellipse(0, -26, 1.6, 1.4 + (0.45 - open) * 2, 0, 0, TAU);
    ctx.fillStyle = CANDY.berryRed;
    ctx.fill();
  } else smile(ctx, 0, -25.5, 3);
  ctx.restore();
}

/** A jelly trampoline: middle at (x, y), dip 0..1 when something lands on it. */
function drawTrampoline(ctx, x, y, u, w, color, dip = 0) {
  const hw = w * u / 2;
  // legs
  ctx.strokeStyle = EARTH.cane;
  ctx.lineWidth = Math.max(2, u * 0.07);
  ctx.lineCap = 'round';
  for (const s of [-0.75, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(x + hw * s, y);
    ctx.lineTo(x + hw * s * 1.05, y + u * 0.32);
    ctx.stroke();
  }
  shadow(ctx, x, y + u * 0.34, hw * 1.05, u * 0.08, 0.25);
  // the rim
  oval(ctx, x, y, hw, u * 0.17, shade(color, 0.12), { glossy: false, line: 1.4 });
  // the jelly top, dipping in the middle
  ctx.beginPath();
  ctx.moveTo(x - hw * 0.92, y - u * 0.02);
  ctx.quadraticCurveTo(x, y + u * (0.1 + dip * 0.35), x + hw * 0.92, y - u * 0.02);
  ctx.quadraticCurveTo(x, y - u * 0.14, x - hw * 0.92, y - u * 0.02);
  ctx.fillStyle = mix(color, '#ffffff', 0.35);
  ctx.fill();
  outline(ctx, color, 1);
}

/** A candy star to catch at the top of a bounce. */
function drawStar(ctx, x, y, r, t, color = CANDY.lemon) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.5) * 0.2);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  outline(ctx, color, Math.max(1, r * 0.1));
  ctx.restore();
}

/** The alarm clock (ticking: it wobbles; ringing: it hops and shakes). */
function drawClock(ctx, x, y, u, t, phase, k) {
  const r = u * 0.32;
  ctx.save();
  const shake = phase === 'ring' ? Math.sin(t * 40) * 0.18 : Math.sin(t * 8) * 0.06;
  const hop = phase === 'ring' ? Math.abs(Math.sin(t * 14)) * u * 0.08 : 0;
  ctx.translate(x, y - r - u * 0.05 - hop);
  ctx.rotate(shake);
  ctx.globalAlpha = phase === 'off' ? clamp01(1 - k) : 1;
  shadow(ctx, 0, r + u * 0.06 + hop, r, u * 0.06, 0.25);
  for (const s of [-1, 1]) ball(ctx, s * r * 0.7, -r * 0.85, r * 0.32, CANDY.lemon, { glossy: false, line: 1 });
  ball(ctx, 0, 0, r, CANDY.cherry);
  ball(ctx, 0, 0, r * 0.76, CANDY.cream, { glossy: false, line: 1 });
  // hands
  const a = phase === 'tick' ? t * 3 : 0;
  ctx.strokeStyle = CANDY.licorice;
  ctx.lineWidth = Math.max(1, u * 0.035);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * r * 0.55, -Math.cos(a) * r * 0.55); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.35, r * 0.1); ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * r * 0.5, r * 0.8); ctx.lineTo(s * r * 0.7, r * 1.1); ctx.stroke();
  }
  ctx.restore();
}

/** A puffy pillow. */
function drawPillow(ctx, x, y, w, h, color) {
  rrect(ctx, x - w / 2, y - h / 2, w, h, h * 0.45);
  ctx.fillStyle = color;
  ctx.fill();
  outline(ctx, color, 1.2);
  ctx.fillStyle = rgba('#ffffff', 0.35);
  ctx.beginPath(); ctx.ellipse(x - w * 0.15, y - h * 0.18, w * 0.25, h * 0.15, 0, 0, TAU); ctx.fill();
}

/** A smiling moon (sleepy-eyed once everyone's asleep). */
function drawMoon(ctx, x, y, r, t, sleepy) {
  const grd = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.2);
  grd.addColorStop(0, rgba(CANDY.vanilla, 0.35));
  grd.addColorStop(1, rgba(CANDY.vanilla, 0));
  ctx.fillStyle = grd;
  ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, TAU); ctx.fill();
  ball(ctx, x, y, r, CANDY.vanilla, { glossy: false, line: 1.4 });
  for (const [dx, dy, rr] of [[-0.35, 0.3, 0.16], [0.4, -0.35, 0.12], [0.2, 0.45, 0.09]]) {
    ctx.fillStyle = rgba(CANDY.caramel, 0.25);
    ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, TAU); ctx.fill();
  }
  eyes(ctx, x, y - r * 0.1, r * 0.28, r * 0.11, t, sleepy);
  smile(ctx, x, y + r * 0.35, r * 0.22);
}

function drawZ(ctx, x, y, size, a) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `800 ${Math.round(size)}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = Math.max(2, size * 0.18);
  ctx.strokeStyle = shade(CANDY.grape, 0.5);
  ctx.strokeText('z', x, y);
  ctx.fillStyle = CANDY.cream;
  ctx.fillText('z', x, y);
  ctx.restore();
}

/** The night sky (dream: soft colour bubbles drift in it). */
function drawSky(ctx, W, H, t, sleepK, dream) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mix(mix(CANDY.blueberry, CANDY.blackberry, 0.55), CANDY.blackberry, sleepK * 0.4));
  sky.addColorStop(0.65, mix(CANDY.grape, CANDY.blackberry, 0.35 + sleepK * 0.2));
  sky.addColorStop(1, mix(CANDY.bubblegum, CANDY.grape, 0.5));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (dream) {
    for (let i = 0; i < 9; i++) {
      const c = SPRINKLES[i % SPRINKLES.length];
      const x = ((i * 0.31 + Math.sin(t * 0.1 + i) * 0.08) % 1) * W;
      const y = H * (0.15 + ((i * 0.43 + t * 0.01) % 0.6));
      const r = Math.min(W, H) * (0.06 + (i % 3) * 0.03);
      const grd = ctx.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, rgba(c, 0.2));
      grd.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = ((i * 0.618) % 1) * W, y = ((i * 0.377) % 0.7) * H;
    ctx.fillStyle = rgba(CANDY.cream, 0.35 + 0.25 * Math.sin(t * 0.7 + i * 1.7));
    ctx.beginPath(); ctx.arc(x, y, i % 5 ? 1.3 : 2, 0, TAU); ctx.fill();
  }
}

function drawGround(ctx, W, H, gy, u, moon) {
  ctx.fillStyle = moon ? mix(CANDY.grape, CANDY.vanilla, 0.35) : mix(EARTH.grassDark, CANDY.blackberry, 0.35);
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, gy - u * 0.5 - Math.sin(x / W * 5 + 1) * u * 0.25);
  ctx.lineTo(W, H);
  ctx.fill();
  ctx.fillStyle = moon ? mix(CANDY.vanilla, CANDY.grape, 0.25) : mix(EARTH.grass, CANDY.blackberry, 0.25);
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, gy + u * 0.25 + Math.sin(x / W * 7) * u * 0.08);
  ctx.lineTo(W, H);
  ctx.fill();
  // little sleepy flowers along the front
  const n = Math.max(5, Math.floor(W / (u * 1.1)));
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (W / n) + Math.sin(i * 3.1) * u * 0.2;
    const y = gy + u * 0.55 + Math.sin(x / W * 7) * u * 0.08;
    ball(ctx, x, y, u * 0.07, SPRINKLES[i % SPRINKLES.length], { glossy: false, line: 1 });
  }
}

/** A woolly sheep in a nightcap, feet at (x, y). */
function drawSheep(ctx, x, y, u, { size = 1, asleep = false, t = 0, alpha = 1, way = 1, giggle = 0 }) {
  ctx.save(); ctx.translate(x, y); ctx.scale(u * size * way, u * size); ctx.globalAlpha = alpha;
  if (giggle > 0) ctx.rotate(Math.sin(t * 30) * 0.08 * giggle);
  const wool = mix(CANDY.cream, '#ffffff', 0.4), face = CANDY.chocolate, legs = asleep ? 0.06 : 0.24;
  if (!asleep) for (const d of [-0.32, -0.14, 0.14, 0.32]) { ctx.save(); ctx.translate(d, -legs); ctx.rotate(Math.sin(t * 8 + d * 9) * 0.3); rrect(ctx, -0.05, 0, 0.1, legs, 0.04); ctx.fillStyle = face; ctx.fill(); ctx.restore(); }
  for (const [dx, dy, r] of [[-0.4, -0.44, 0.24], [0.36, -0.44, 0.24], [-0.2, -0.66, 0.27], [0.18, -0.68, 0.27], [-0.14, -0.32, 0.26], [0.18, -0.32, 0.26]]) ball(ctx, dx, dy + 0.24 - legs, r, wool, { glossy: false, line: 0.035 });
  ctx.beginPath(); ctx.ellipse(0, -0.26 - legs, 0.42, 0.28, 0, 0, TAU); ctx.fillStyle = wool; ctx.fill();
  const hy = -0.5 - legs + (asleep ? 0.16 : 0);
  const dot = (dx, dy, rx, ry, c) => { ctx.beginPath(); ctx.ellipse(dx, dy, rx, ry, 0, 0, TAU); ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 0.025); };
  dot(0.34, hy + 0.02, 0.12, 0.06, face); dot(0.56, hy, 0.21, 0.18, face); dot(0.64, hy + 0.05, 0.12, 0.09, CANDY.cookie);
  for (const dx of [0.52, 0.67]) {
    ctx.beginPath(); ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 0.03;
    if (asleep) { ctx.arc(dx, hy - 0.07, 0.035, 0.2, Math.PI - 0.2); ctx.stroke(); } else { ctx.arc(dx, hy - 0.07, 0.042, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.beginPath(); ctx.arc(dx + 0.01, hy - 0.07, 0.022, 0, TAU); ctx.fillStyle = CANDY.licorice; ctx.fill(); }
  }
  ctx.beginPath(); ctx.moveTo(0.4, hy - 0.11); ctx.quadraticCurveTo(0.5, hy - 0.5, 0.22, hy - 0.36); ctx.quadraticCurveTo(0.5, hy - 0.42, 0.7, hy - 0.11); ctx.closePath();
  ctx.fillStyle = CANDY.strawberry; ctx.fill(); outline(ctx, CANDY.strawberry, 0.03); ball(ctx, 0.22, hy - 0.35, 0.06, '#ffffff', { glossy: false, line: 0.02 });
  ctx.restore();
}
/** The candy-cane fence the sheep jump. */
function drawFence(ctx, x, y, u) {
  for (const h of [0.35, 0.75]) { rrect(ctx, x - u * 0.75, y - u * h, u * 1.5, u * 0.14, u * 0.05); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.caramel, 1.4); }
  for (const d of [-0.55, 0, 0.55]) { rrect(ctx, x + d * u - u * 0.09, y - u, u * 0.18, u * 1.05, u * 0.08); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.4); ctx.fillStyle = CANDY.cream; for (let i = 0; i < 3; i++) ctx.fillRect(x + d * u - u * 0.08, y - u * (0.25 + i * 0.28), u * 0.16, u * 0.09); }
}
/** The Ceiling Bunny's trampoline hangs this high. */
const CEIL_H = 5.9;

// ---- The scene ---------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let time = 0;
  let squash = {};
  let dip = {};
  let giggle = {};
  let doneAt = -1;
  let view = { u: 60, ox: 0, gy: 0 };
  /** Where a bunny looks to be (the ceiling one is upside down). */
  const at = (s, b) => { const p = bunnyPos(s, b); return s.level.ceil?.includes(b.lane) ? { ...p, h: CEIL_H - p.h - 1.6 * b.size } : p; };
  const scene = {
    get view() { return view; },
    /** Screen to world: x along the farm, h up from the trampolines. */
    toWorld(px, py) { return { x: (px - view.ox) / view.u, h: (view.gy - py) / view.u }; },
    reset() { fx = []; squash = {}; dip = {}; giggle = {}; doneAt = -1; },
    onEvent(e, s) {
      const add = (o) => fx.push({ life: 1, max: 1, ...o });
      const b = s.bunnies.find((q) => q.id === e.id);
      if (e.type === 'land') { squash[e.id] = 1; dip[s.level.giant ? 'g' : s.level.path ? s.level.path.indexOf(e.x) : b?.lane] = 1; }
      if (e.type === 'hic' && b) { const p = at(s, b); add({ kind: 'text', x: p.x, h: p.h + 2.3 * b.size, text: 'Hic!', life: 0.7, max: 0.7 }); }
      if (e.type === 'pat' && b) {
        const p = at(s, b);
        for (let i = 0; i < 2 + (e.perfect ? 2 : 0); i++) add({ kind: 'heart', x: p.x + (i % 2 ? 1 : -1) * (0.75 + (i >> 1) * 0.3) * b.size, h: p.h + (0.7 + (i >> 1) * 0.4) * b.size, dx: (Math.random() - 0.5) * 0.4, life: 1, max: 1 });
        if (e.perfect) add({ kind: 'text', x: p.x, h: p.h + 2.5 * b.size, text: 'Pat!', life: 0.8, max: 0.8 });
      }
      if (e.type === 'giggle' && b) {
        giggle[e.id] = 1;
        const p = at(s, b);
        add({ kind: 'text', x: p.x, h: p.h + 2.5 * b.size, text: 'Hee hee!', life: 1.1, max: 1.1 });
      }
      if (e.type === 'asleep') for (let i = 0; i < 4; i++) add({ kind: 'spark', x: e.x + (i - 1.5) * 0.35, h: 0.9 - (i % 2) * 0.3, life: 0.9, max: 0.9 });
      if (e.type === 'star' && b) {
        const p = at(s, b);
        add({ kind: 'star', x: p.x, h: p.h + 1.9 * b.size, life: 1, max: 1 });
      }
      if (e.type === 'pillow' && b) add({ kind: 'pillow', x: b.x, n: e.pillows, life: 0.5, max: 0.5 });
      if (e.type === 'whiff' && e.pillow) add({ kind: 'text', x: s.bunnies.find((q) => !q.asleep && !q.gone)?.x ?? WW / 2, h: 0.9, text: 'Not now!', life: 0.9, max: 0.9 });
      if (e.type === 'clockOff') for (let i = 0; i < 4; i++) add({ kind: 'spark', x: e.x + (i - 1.5) * 0.25, h: 0.8, life: 0.7, max: 0.7 });
      if (e.type === 'ring') add({ kind: 'text', x: e.x, h: 1.4, text: 'Ring ring!', life: 1.2, max: 1.2 });
      if (e.type === 'done') doneAt = time;
    },
    update(dt) {
      time += dt;
      for (const p of fx) p.life -= dt;
      fx = fx.filter((p) => p.life > 0);
      for (const o of [squash, dip, giggle]) for (const k in o) o[k] = Math.max(0, o[k] - dt * (o === giggle ? 1 : 4));
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const avail = Math.max(60, H - top - bottom);
      const sky = L.awake ? MOON_H * 4 + 2 : 6.6; // world units of sky above the trampolines
      const u = Math.max(16, Math.min((W - 16) / (WW + 0.6), avail / (sky + 1.4)));
      const ox = (W - WW * u) / 2;
      const gy = top + (avail + sky * u - 1.4 * u) / 2 + 0.2 * u;
      view = { u, ox, gy };
      const X = (x) => ox + x * u, Y = (h) => gy - h * u;
      const done = s.phase === 'done';
      const live = s.bunnies.filter((b) => !b.gone);
      const asleep = live.length ? live.filter((b) => b.asleep).length / live.length : 0;
      const dk = done && doneAt >= 0 ? clamp01((time - doneAt) / 2) : done ? 1 : 0;
      drawSky(ctx, W, H, t, L.awake ? 0 : Math.max(asleep * 0.6, dk), L.dream);
      // the moon (You're the Bunny: right up at the top, to bounce to)
      if (L.awake) drawMoon(ctx, X(WW / 2), Y(MOON_H * 4 + 0.6), u * 0.75, t, false);
      else drawMoon(ctx, X(WW - 1.4), Y(5.2), u * 0.6, t, done || asleep > 0.99);
      if (L.ceil) { ctx.fillStyle = mix(CANDY.grape, CANDY.blackberry, 0.5); ctx.fillRect(0, 0, W, Y(CEIL_H + 0.28)); ctx.fillStyle = mix(CANDY.grape, CANDY.bubblegum, 0.35); ctx.fillRect(0, Y(CEIL_H + 0.28) - u * 0.1, W, u * 0.1); }
      drawGround(ctx, W, H, gy, u, L.moon);
      /** Draw a lane's things (the ceiling one's upside down). */
      const flipFor = (lane, f) => { if (!L.ceil?.includes(lane)) return f(); ctx.save(); ctx.translate(0, Y(0) + Y(CEIL_H)); ctx.scale(1, -1); f(); ctx.restore(); return undefined; };
      const spots = L.path ? [...new Set(L.path)] : L.lanes;

      // Trampolines (not for the Giant Bunny: it bounces on the farm itself).
      const colorOf = (b) => BUNNY_COLORS[L.queue ? (b.id - 1) % BUNNY_COLORS.length : b.lane % BUNNY_COLORS.length];
      if (L.sheep) drawFence(ctx, X(6), Y(-0.1), u);
      else if (!L.giant) {
        for (let i = 0; i < spots.length; i++) {
          const x = spots[i];
          flipFor(i, () => drawTrampoline(ctx, X(x), Y(0), u, 2.5, [CANDY.lime, CANDY.grape, CANDY.sky][i % 3], dip[i] ?? 0));
        }
        // Pillow Fort: the pile of pillows on the trampoline
        if (L.pillow) {
          const n = Math.min(8, s.pillows);
          for (let i = 0; i < n; i++) drawPillow(ctx, X(L.lanes[0] + ((i % 2) - 0.5) * 0.3), Y(0.08 + i * 0.12) , u * 1.1, u * 0.2, SPRINKLES[i % SPRINKLES.length]);
        }
      }

      // The alarm clock.
      if (s.clock) drawClock(ctx, X(s.clock.x), Y(-0.15), u, t, s.clock.phase, s.clock.t);

      // Cues, shadows, then bunnies.
      for (const b of s.bunnies) {
        const p = bunnyPos(s, b);
        if (b.gone || b.asleep) continue;
        const gx = L.apex && L.path ? (b.fromX + b.landX) / 2 : L.giant || L.path ? b.landX : b.x;
        flipFor(b.lane, () => {
        const lift = L.pillow ? Math.min(8, s.pillows) * 0.12 : 0;
        // shadow: darker as it comes down
        const peak = Math.max(0.5, 4 * b.H);
        shadow(ctx, X(L.giant || L.path ? p.x : gx), Y(-0.05), u * 0.55 * b.size * (1 - 0.4 * clamp01(p.h / peak)), u * 0.1 * b.size, 0.28);
        if (L.giant) shadow(ctx, X(gx), Y(-0.05), u * 0.7 * b.size, u * 0.16 * b.size, 0.22 + 0.2 * clamp01(1 - p.h / peak));
        // the ring that closes in on the moment to tap
        if (L.pillow) return;
        const due = targetAt(s, b);
        const left = due - s.t;
        if (left > -0.1 && left < (L.hide ? 0.3 : 0.8) && !b.patted) {
          const q = clamp01(left / 0.8);
          const ch = L.apex ? 4 * b.H + 0.85 * b.size : lift + 0.1;
          ctx.save();
          ctx.globalAlpha = 0.85 * (1 - q * 0.6);
          ctx.strokeStyle = L.apex ? CANDY.lemon : CANDY.cream;
          ctx.lineWidth = Math.max(2, u * 0.06);
          ctx.beginPath();
          if (L.apex) ctx.arc(X(gx), Y(ch), u * (0.7 + q * 1.1) * b.size, 0, TAU);
          else ctx.ellipse(X(gx), Y(ch), u * (0.6 + q * 1.4) * b.size, u * (0.16 + q * 0.4) * b.size, 0, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
        });
      }
      // a star waiting at the top of a bounce
      for (const b of s.bunnies) {
        if (!b.star || b.gone || b.asleep) continue;
        const sx = L.path || L.giant ? (b.fromX + b.landX) / 2 : b.x;
        flipFor(b.lane, () => {
          drawStar(ctx, X(sx), Y(4 * b.H + 1.95 * b.size), u * 0.3, t + b.id);
          sparkle(ctx, X(sx + 0.32), Y(4 * b.H + 2.2 * b.size), u * 0.1, t * 2, '#ffffff');
        });
      }
      for (const b of s.bunnies) {
        const p = bunnyPos(s, b);
        const color = colorOf(b);
        const body = (x, y, o) => (L.sheep ? drawSheep(ctx, x, y, u, { ...o, way: b.landX >= b.fromX ? 1 : -1 }) : flipFor(b.lane, () => drawJellyBunny(ctx, x, y, u, o)));
        const lift = L.pillow ? Math.min(8, s.pillows) * 0.12 : 0;
        if (b.asleep) {
          // hopping off to bed (queue levels): it slides away and fades
          const off = b.gone ? clamp01((s.t - b.sleepAt - 1.4) / 1.6) : 0;
          body(X(b.x + off * (b.x < WW / 2 ? -3 : 3)), Y(lift + 0.02), { size: b.size, color, asleep: true, t: t + b.id, alpha: 1 - off });
          if (!b.gone) {
            for (let i = 0; i < 3; i++) {
              const q = (t * 0.35 + i / 3) % 1;
              drawZ(ctx, X(b.x + 0.55 * b.size + q * 0.6), Y(L.ceil?.includes(b.lane) ? CEIL_H - 1.6 * b.size + q * 0.8 : 0.95 * b.size + q * 1.1), u * (0.22 + q * 0.2) * Math.sqrt(b.size), 1 - q);
            }
          }
          continue;
        }
        if (b.gone) continue;
        // squish on landing, stretch while fast
        const speed = s.t >= b.at ? Math.abs(1 - 2 * p.k) : 0;
        const sqz = (squash[b.id] ?? 0) * 0.8 - (p.h > 0.05 ? speed * 0.25 : 0);
        const open = L.awake ? 1 : clamp01((b.H - 0.12) / 0.7);
        // (Lights Out: it fades away on the way up, and comes back just as it lands)
        const alpha = L.hide ? Math.max(0.1, 1 - clamp01((p.k - 0.15) / 0.25), clamp01((p.k - 0.93) / 0.07)) : 1;
        const wob = b.hic > 0 && b.hic < HIC ? Math.sin(t * 34) * 0.06 : 0;
        body(X(p.x + wob), Y(p.h + lift), { size: b.size, color, squash: sqz, open, giggle: giggle[b.id] ?? 0, t: t + b.id, alpha });
      }

      // Effects.
      for (const p of fx) {
        const q = 1 - p.life / p.max;
        if (p.kind === 'heart') {
          ctx.save();
          ctx.globalAlpha = 1 - q;
          const x = X(p.x + p.dx * q), y = Y(p.h + q * 0.8), r = u * 0.12;
          ctx.beginPath();
          ctx.moveTo(x, y + r);
          ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4);
          ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r);
          ctx.fillStyle = CANDY.bubblegum;
          ctx.fill();
          outline(ctx, CANDY.bubblegum, 1);
          ctx.restore();
        }
        if (p.kind === 'spark') sparkle(ctx, X(p.x), Y(p.h + q * 0.5), u * 0.16 * (1 - q * 0.5), t * 3, CANDY.lemon);
        if (p.kind === 'star') { ctx.save(); ctx.globalAlpha = 1 - q; drawStar(ctx, X(p.x), Y(p.h + q * 1.2), u * 0.28 * (1 + q * 0.4), t); ctx.restore(); }
        if (p.kind === 'pillow') {
          const n = Math.min(8, p.n) - 1;
          ctx.save();
          ctx.globalAlpha = 0.9;
          drawPillow(ctx, X(L.lanes[0]), Y(0.08 + n * 0.12 + (1 - q) * 3), u * 1.1, u * 0.2, SPRINKLES[n % SPRINKLES.length]);
          ctx.restore();
        }
        if (p.kind === 'text') {
          ctx.save();
          ctx.globalAlpha = 1 - q * q;
          ctx.font = `800 ${Math.round(u * 0.32)}px "Baloo 2", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = Math.max(2, u * 0.07);
          ctx.strokeStyle = shade(CANDY.grape, 0.5);
          ctx.strokeText(p.text, X(p.x), Y(p.h + q * 0.4));
          ctx.fillStyle = CANDY.cream;
          ctx.fillText(p.text, X(p.x), Y(p.h + q * 0.4));
          ctx.restore();
        }
      }
      // the end: a soft blanket of sparkles over the sleeping farm
      if (dk > 0) for (let i = 0; i < 10; i++) sparkle(ctx, X(((i * 0.37) % 1) * WW), Y(1.5 + ((i * 0.61) % 1) * 3.5), u * 0.12 * dk, t * 1.5 + i, CANDY.vanilla);
    },
  };
  return scene;
}
