// Fizz Pop: drawing. A fizzy soda sky full of flavoured bubbles, a dashed
// fizz line near the bottom, and a little candy volcano that shoots them
// (the bubble it's holding sits in the crater, the next one waits beside
// it). Aiming dots show where the shot goes (shorter on later levels).
// Pops burst into droplets; dropped bubbles tumble away. The weird levels
// add rainbow bubbles, swirly mood bubbles, a wind sock and glowing magic
// side walls.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH } from '../art/palette.js';
import { ball, outline, shade, shadow, sparkle, rrect, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { COLS, RH, DEAD, SHOOT, HEIGHT, ROCK, BOMB, RAINBOW, OUCH_SECS, cellXY, trace } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
/** Bubble colours by flavour: cherry, lemon, lime, blueberry, grape, orange. */
export const FLAVOUR_COLOURS = [CANDY.cherry, CANDY.lemon, CANDY.lime, CANDY.blueberry, CANDY.grape, CANDY.tangerine];
/** The colour a bubble's pop splashes. */
const splash = (k) => (k >= 0 && k < 6 ? FLAVOUR_COLOURS[k] : k === RAINBOW ? CANDY.bubblegum : EARTH.stone);

/** Where the board sits on a W x H screen (a bubble is u px across). */
export function fit(W, H, pad = {}) {
  const top = pad.top ?? 0, bottom = pad.bottom ?? 0, side = pad.side ?? 0;
  const aw = Math.max(40, W - side * 2), ah = Math.max(40, H - top - bottom);
  const u = Math.max(6, Math.min(aw / (COLS + 0.8), ah / (HEIGHT + 0.3)));
  return { u, ox: (W - COLS * u) / 2, oy: top + (ah - HEIGHT * u) / 2 };
}

/** A flavoured soda bubble at (x, y), radius r. Each flavour has its own little mark too. */
export function drawBubble(ctx, x, y, r, k, t = 0, opts = {}) {
  if (k === ROCK) return drawRockBubble(ctx, x, y, r);
  if (k === BOMB) return drawBomb(ctx, x, y, r, t);
  if (k === RAINBOW) return drawRainbow(ctx, x, y, r, t);
  if (opts.mood) drawMoodSwirl(ctx, x, y, r, t);
  const c = FLAVOUR_COLOURS[k % FLAVOUR_COLOURS.length];
  ball(ctx, x, y, r, c, { line: Math.max(1, r * 0.08) });
  // The flavour's mark, in a soft cream.
  ctx.save();
  ctx.fillStyle = rgba(CANDY.cream, 0.75);
  ctx.strokeStyle = rgba(CANDY.cream, 0.75);
  ctx.lineWidth = Math.max(1, r * 0.13);
  ctx.lineCap = 'round';
  const m = r * 0.32;
  ctx.beginPath();
  switch (k % 6) {
    case 0: ctx.arc(x + r * 0.1, y + r * 0.15, m * 0.55, 0, TAU); ctx.fill(); break;                        // dot
    case 1: ctx.arc(x + r * 0.1, y + r * 0.15, m * 0.7, 0, TAU); ctx.stroke(); break;                       // ring
    case 2: ctx.moveTo(x - m * 0.6, y + r * 0.35); ctx.lineTo(x + m * 0.9, y - r * 0.05); ctx.stroke(); break; // dash
    case 3: for (const [dx, dy] of [[-0.5, 0.45], [0.5, 0.45], [0, -0.15]]) { ctx.moveTo(x + r * 0.1 + dx * m + m * 0.25, y + r * 0.15 + dy * m); ctx.arc(x + r * 0.1 + dx * m, y + r * 0.15 + dy * m, m * 0.25, 0, TAU); } ctx.fill(); break; // three dots
    case 4: ctx.moveTo(x + r * 0.1, y - m * 0.6); ctx.lineTo(x + r * 0.1 + m * 0.6, y + r * 0.15); ctx.lineTo(x + r * 0.1, y + r * 0.15 + m * 0.75); ctx.lineTo(x + r * 0.1 - m * 0.6, y + r * 0.15); ctx.closePath(); ctx.fill(); break; // diamond
    default: ctx.moveTo(x - m * 0.7, y + r * 0.05); ctx.lineTo(x + m * 0.9, y + r * 0.05); ctx.moveTo(x - m * 0.5, y + r * 0.38); ctx.lineTo(x + m * 0.8, y + r * 0.38); ctx.stroke(); // stripes
  }
  ctx.restore();
  // Tiny fizz inside.
  ctx.fillStyle = rgba('#ffffff', 0.55);
  for (let i = 0; i < 2; i++) {
    const a = t * 0.8 + i * 2.6 + x;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.35 + r * 0.15, r * 0.07, 0, TAU); ctx.fill();
  }
}

/** A swirly ring round a mood bubble (it changes flavour every shot). */
function drawMoodSwirl(ctx, x, y, r, t) {
  ctx.save();
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.lineCap = 'round';
  const cols = [CANDY.bubblegum, CANDY.lemon, CANDY.sky];
  for (let i = 0; i < 3; i++) {
    const a = t * 2.5 + i * TAU / 3;
    ctx.strokeStyle = cols[i];
    ctx.beginPath(); ctx.arc(x, y, r * 1.12, a, a + 1.4); ctx.stroke();
  }
  ctx.restore();
}

/** A rainbow bubble: stripes of every flavour, shimmering. */
function drawRainbow(ctx, x, y, r, t) {
  ctx.fillStyle = rgba(CANDY.cream, 0.4 + 0.2 * Math.sin(t * 6));
  ctx.beginPath(); ctx.arc(x, y, r * 1.2, 0, TAU); ctx.fill();
  ball(ctx, x, y, r, CANDY.cream, { line: Math.max(1, r * 0.08) });
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r * 0.9, 0, TAU); ctx.clip();
  const band = (r * 1.8) / 6;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = rgba(FLAVOUR_COLOURS[(i + Math.floor(t * 3)) % 6], 0.85);
    ctx.fillRect(x - r, y - r * 0.9 + i * band, r * 2, band + 0.5);
  }
  ctx.restore();
  ctx.fillStyle = rgba('#ffffff', 0.6);
  ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.15, -0.6, 0, TAU); ctx.fill();
  sparkle(ctx, x + r * 0.55, y - r * 0.6, r * 0.35, t * 5, CANDY.lemon);
}

/** The wind sock at the top of the glass: which way the wind blows, and how hard. */
function drawWind(ctx, x, y, u, wind, max, t) {
  const k = Math.min(1, Math.abs(wind) / max), dir = Math.sign(wind) || 1;
  ctx.strokeStyle = CANDY.chocolate;
  ctx.lineWidth = Math.max(2, u * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + u * 0.9); ctx.lineTo(x, y - u * 0.3); ctx.stroke();
  const len = u * (0.9 + k * 0.9);
  for (let i = 0; i < 3; i++) {
    const a = x + dir * (len * i / 3), b = x + dir * (len * (i + 1) / 3);
    const flap = Math.sin(t * 8 + i) * u * 0.05 * (i + 1);
    ctx.fillStyle = i % 2 ? CANDY.cream : CANDY.strawberry;
    ctx.beginPath();
    ctx.moveTo(a, y - u * (0.3 - i * 0.04) + flap);
    ctx.lineTo(b, y - u * (0.26 - i * 0.04) + flap);
    ctx.lineTo(b, y + u * (0.06 - i * 0.04) + flap);
    ctx.lineTo(a, y + u * (0.1 - i * 0.04) + flap);
    ctx.closePath();
    ctx.fill();
    outline(ctx, CANDY.berryRed, 1);
  }
  // Little gusts.
  ctx.strokeStyle = rgba('#ffffff', 0.7);
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  for (let i = 0; i < 3; i++) {
    const gx = x + dir * (((t * 3 + i * 0.7) % 2.2) * u * 1.4 + u * 0.4), gy = y + u * (0.5 + i * 0.25);
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + dir * u * 0.4 * (0.5 + k), gy); ctx.stroke();
  }
}

function drawRockBubble(ctx, x, y, r) {
  ball(ctx, x, y, r * 0.96, EARTH.stone, { line: Math.max(1, r * 0.08), glossy: false });
  ctx.strokeStyle = shade(EARTH.stone, 0.3);
  ctx.lineWidth = Math.max(1, r * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y - r * 0.1); ctx.lineTo(x - r * 0.05, y + r * 0.1); ctx.lineTo(x + r * 0.1, y + r * 0.45);
  ctx.moveTo(x - r * 0.05, y + r * 0.1); ctx.lineTo(x + r * 0.4, y - r * 0.05);
  ctx.stroke();
}

function drawBomb(ctx, x, y, r, t) {
  // A glowing fizz bomb: a dark bottle-cap sweet with a sparkly fuse.
  ctx.fillStyle = rgba(CANDY.mint, 0.35 + 0.2 * Math.sin(t * 8));
  ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, TAU); ctx.fill();
  ball(ctx, x, y, r, CANDY.licorice, { line: Math.max(1, r * 0.08) });
  ctx.strokeStyle = CANDY.mint;
  ctx.lineWidth = Math.max(1, r * 0.1);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + t;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45); ctx.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); ctx.stroke();
  }
  ctx.strokeStyle = CANDY.cookie;
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.beginPath(); ctx.moveTo(x + r * 0.5, y - r * 0.8); ctx.quadraticCurveTo(x + r * 0.9, y - r * 1.2, x + r * 0.7, y - r * 1.45); ctx.stroke();
  sparkle(ctx, x + r * 0.7, y - r * 1.5, r * 0.5, t * 10, CANDY.lemon);
}

/** The little candy volcano that shoots, sitting with its crater at (x, y), u px a bubble. */
export function drawVolcano(ctx, x, y, u, t, opts = {}) {
  const w = u * 1.6, h = u * 1.05;
  shadow(ctx, x + u * 0.05, y + h * 0.95, w * 0.9, u * 0.14, 0.22);
  ctx.beginPath();
  ctx.moveTo(x - w, y + h);
  ctx.quadraticCurveTo(x - w * 0.55, y + h * 0.55, x - u * 0.45, y + u * 0.08);
  ctx.lineTo(x + u * 0.45, y + u * 0.08);
  ctx.quadraticCurveTo(x + w * 0.55, y + h * 0.55, x + w, y + h);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - w, y, x + w, y + h);
  g.addColorStop(0, CANDY.cookie);
  g.addColorStop(1, CANDY.chocolate);
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, CANDY.chocolate, 1.6);
  // Fizzy drips down the sides.
  ctx.fillStyle = CANDY.mint;
  for (const [dx, len] of [[-0.35, 0.45], [0.05, 0.3], [0.32, 0.55]]) {
    rrect(ctx, x + dx * u - u * 0.08, y + u * 0.02, u * 0.16, len * u, u * 0.08);
    ctx.fill();
  }
  ctx.fillStyle = CANDY.mint;
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.08, u * 0.5, u * 0.14, 0, 0, TAU); ctx.fill();
  outline(ctx, CANDY.mint, 1.2);
  // A happy face.
  eyes(ctx, x, y + h * 0.5, u * 0.22, u * 0.08, t, opts.ouch);
  smile(ctx, x, y + h * 0.72, u * 0.12, opts.happy);
}

export function createScene() {
  let fx = [];          // pops and droplets: { x, y, vx, vy, life, max, c, kind }
  let time = 0;
  let shake = 0;
  let recoil = 0;
  let winAt = -1;
  let view = { u: 40, ox: 0, oy: 0 };
  return {
    get view() { return view; },
    /** Screen point to board point. */
    toBoard(px, py) { return { x: (px - view.ox) / view.u, y: (py - view.oy) / view.u }; },
    reset() { fx = []; shake = 0; winAt = -1; },
    onEvent(e) {
      if (e.type === 'shoot') recoil = 0.15;
      if (e.type === 'pop' || e.type === 'ouch') {
        for (const b of e.at) {
          const c = splash(b.k);
          fx.push({ kind: 'ring', x: b.x, y: b.y, life: 0.35, max: 0.35, c });
          for (let i = 0; i < 5; i++) {
            const a = i * TAU / 5 + hash(Math.round(b.x * 10), Math.round(b.y * 10), i) * 1.2;
            fx.push({ kind: 'drop', x: b.x, y: b.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 - 1.5, life: 0.5, max: 0.5, c });
          }
        }
      }
      if (e.type === 'drop') {
        for (const b of e.at) fx.push({ kind: 'fall', x: b.x, y: b.y, vx: (hash(Math.round(b.x * 10), Math.round(b.y * 10)) - 0.5) * 2, vy: -2, life: 1.2, max: 1.2, k: b.k });
      }
      if (e.type === 'rainbow') {
        for (let i = 0; i < 6; i++) fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0.3 + i * 0.07, max: 0.3 + i * 0.07, c: FLAVOUR_COLOURS[i] });
      }
      if (e.type === 'mood') {
        for (const b of e.at) fx.push({ kind: 'ring', x: b.x, y: b.y, life: 0.3, max: 0.3, c: splash(b.k) });
      }
      if (e.type === 'wrap') fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0.35, max: 0.35, c: CANDY.grape });
      if (e.type === 'boom') {
        fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0.5, max: 0.5, c: CANDY.mint, big: true });
        shake = 0.3;
      }
      if (e.type === 'ouch' || e.type === 'rise') shake = Math.max(shake, 0.35);
      if (e.type === 'done' && e.won) winAt = time;
    },
    update(dt) {
      time += dt;
      shake = Math.max(0, shake - dt);
      recoil = Math.max(0, recoil - dt);
      for (const p of fx) {
        p.life -= dt;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.kind === 'fall' ? 18 : 9) * dt; }
      }
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      view = fit(W, H, pad);
      const { u } = view;
      const sx = shake > 0 ? Math.sin(time * 70) * u * 0.08 * (shake / 0.35) : 0;
      const ox = view.ox + sx, oy = view.oy;
      const X = (x) => ox + x * u, Y = (y) => oy + y * u;
      // Sky round the board.
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, CANDY.sky);
      sky.addColorStop(1, CANDY.mint);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // Fizz rising everywhere.
      ctx.fillStyle = rgba('#ffffff', 0.35);
      for (let i = 0; i < 40; i++) {
        const fxp = hash(i, 1) * W, sp = 20 + hash(i, 2) * 40;
        const fy = H - (((t * sp + hash(i, 3) * H) % (H + 20)));
        ctx.beginPath(); ctx.arc(fxp + Math.sin(t + i) * 6, fy, 2 + hash(i, 4) * 4, 0, TAU); ctx.fill();
      }
      // The board: a soda glass.
      ctx.fillStyle = rgba(CANDY.cream, 0.55);
      rrect(ctx, X(-0.2), Y(-0.2), (COLS + 0.4) * u, (HEIGHT + 0.25) * u, u * 0.5);
      ctx.fill();
      ctx.strokeStyle = rgba(shade(CANDY.sky, 0.3), 0.8);
      ctx.lineWidth = Math.max(2, u * 0.08);
      ctx.stroke();
      // The fizz line: bubbles mustn't reach it.
      const ly = Y(DEAD * RH + 0.05);
      ctx.strokeStyle = rgba(CANDY.strawberry, 0.7);
      ctx.lineWidth = Math.max(2, u * 0.06);
      ctx.setLineDash([u * 0.25, u * 0.2]);
      ctx.beginPath(); ctx.moveTo(X(0), ly); ctx.lineTo(X(COLS), ly); ctx.stroke();
      ctx.setLineDash([]);
      // Magic walls: glowing, so shots go through.
      if (s.level.wrap) {
        for (const wx of [X(-0.1), X(COLS + 0.1)]) {
          for (let i = 0; i < 9; i++) {
            const wy = Y(((i / 9 + t * 0.15) % 1) * HEIGHT);
            ctx.fillStyle = rgba([CANDY.grape, CANDY.bubblegum, CANDY.sky][i % 3], 0.75);
            ctx.beginPath(); ctx.arc(wx, wy, u * (0.12 + 0.05 * Math.sin(t * 4 + i)), 0, TAU); ctx.fill();
          }
          ctx.strokeStyle = rgba(CANDY.grape, 0.45 + 0.2 * Math.sin(t * 3));
          ctx.lineWidth = Math.max(3, u * 0.12);
          ctx.beginPath(); ctx.moveTo(wx, Y(0)); ctx.lineTo(wx, Y(HEIGHT - 0.2)); ctx.stroke();
        }
      }
      if (s.level.wind && s.phase !== 'done') drawWind(ctx, X(SHOOT.x - 2.8), Y(SHOOT.y - 0.1), u * 0.7, s.wind, s.level.wind, t);

      // Aiming dots, along the shot's path (as far as the level's guide reaches).
      const r = u * 0.48;
      if (s.phase === 'play' && !s.shot) {
        const { path } = trace(s);
        let left = s.level.guide;
        let walked = 0;
        ctx.fillStyle = rgba('#ffffff', 0.9);
        for (let i = 1; i < path.length && left > 0; i++) {
          const a = path[i - 1], b = path[i];
          if (b.jump) continue;     // through a magic wall: no dots across the board
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          for (let d = (0.6 - walked % 0.6); d < Math.min(len, left); d += 0.6) {
            const k = d / len;
            const dx = a.x + (b.x - a.x) * k, dy = a.y + (b.y - a.y) * k;
            if (Math.hypot(dx - SHOOT.x, dy - SHOOT.y) < 0.9) continue;
            ctx.beginPath(); ctx.arc(X(dx), Y(dy), Math.max(2, u * 0.07), 0, TAU); ctx.fill();
          }
          walked += len;
          left -= len;
        }
      }

      // The bubbles.
      for (const [key, k] of s.cells) {
        const p = cellXY(s, key % 16, Math.floor(key / 16));
        const near = Math.floor(key / 16) >= DEAD - 1;
        const wob = near ? Math.sin(t * 12 + key) * u * 0.03 : 0;
        drawBubble(ctx, X(p.x) + wob, Y(p.y), r, k, t, { mood: s.mood?.has(key) });
      }
      if (s.shot) drawBubble(ctx, X(s.shot.x), Y(s.shot.y), r, s.shot.k, t);

      // The volcano, with the bubble it's holding and the next one beside it.
      const vy = Y(SHOOT.y) + recoil * u * 0.6;
      drawVolcano(ctx, X(SHOOT.x), vy + r * 0.35, u, t, { ouch: s.phase === 'ouch', happy: winAt >= 0 });
      if (!s.shot && s.phase !== 'done') drawBubble(ctx, X(SHOOT.x), vy, r, s.ammo, t);
      if (s.phase !== 'done') {
        const nx = X(SHOOT.x + 2.4), ny = Y(SHOOT.y + 0.3);
        ctx.fillStyle = rgba(CANDY.cream, 0.8);
        ctx.beginPath(); ctx.arc(nx, ny, r * 0.95, 0, TAU); ctx.fill();
        drawBubble(ctx, nx, ny, r * 0.72, s.next, t);
        // The aim, as a little arrow from the crater.
        if (!s.shot && s.phase === 'play') {
          const ax = Math.cos(s.aim), ay = -Math.sin(s.aim);
          ctx.strokeStyle = CANDY.chocolate;
          ctx.lineWidth = Math.max(2, u * 0.09);
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(X(SHOOT.x) + ax * r * 1.2, vy + ay * r * 1.2); ctx.lineTo(X(SHOOT.x) + ax * r * 1.75, vy + ay * r * 1.75); ctx.stroke();
        }
      }

      // Pops, droplets and tumbling bubbles.
      for (const p of fx) {
        const k = p.life / p.max;
        ctx.globalAlpha = Math.min(1, k * 1.5);
        if (p.kind === 'ring') {
          ctx.strokeStyle = p.c;
          ctx.lineWidth = Math.max(2, u * 0.08);
          ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), r * (p.big ? 4.2 : 1.4) * (1 - k * 0.6), 0, TAU); ctx.stroke();
        } else if (p.kind === 'drop') {
          ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), u * 0.08, 0, TAU); ctx.fill();
        } else {
          drawBubble(ctx, X(p.x), Y(p.y), r, p.k, t);
        }
      }
      ctx.globalAlpha = 1;
      if (s.phase === 'ouch') {
        ctx.fillStyle = rgba(CANDY.strawberry, 0.18 * Math.min(1, s.ouchT / OUCH_SECS * 2));
        ctx.fillRect(X(0), Y(DEAD * RH - 3), COLS * u, (HEIGHT - DEAD * RH + 3) * u);
      }
      if (winAt >= 0) {
        for (let i = 0; i < 12; i++) sparkle(ctx, X(hash(i, 5) * COLS), Y(hash(i, 6) * DEAD * RH), u * 0.3, time * 4 + i, [CANDY.lemon, CANDY.bubblegum, CANDY.mint][i % 3]);
      }
    },
  };
}
