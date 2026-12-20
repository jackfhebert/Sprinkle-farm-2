// Lolly Match: drawing. A stormy candy sky that clears and grows a rainbow as
// you go, with the board on a soft cream tray. Each colour of lolly has its
// own shape too (round swirl, star, clover, drop, heart, flower), so you
// can tell them apart without the colours. Lightning lollies carry a white
// bolt; rainbow swirls are striped in every colour; sun drops are little
// smiling suns. Sleepy storm clouds sit on some squares, under the lollies.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes: zaps are a soft beam that fades.
import { CANDY, SPRINKLES } from '../art/palette.js';
import { ball, outline, mix, shade, sparkle, litFill, gloss, rrect, shadow } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { DROP, POP_TIME } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Each lolly colour, by kind. */
export const LOLLY_COLORS = [CANDY.cherry, CANDY.lemon, CANDY.lime, CANDY.blueberry, CANDY.bubblegum, CANDY.grape];
export const LOLLY_NAMES = ['red', 'yellow', 'green', 'blue', 'pink', 'purple'];

// ---- Lollies --------------------------------------------------------------------------------------------------

function shapePath(ctx, kind, r) {
  ctx.beginPath();
  if (kind === 1) { // star
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.5 : r * 1.05;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
  } else if (kind === 2) { // clover (four round leaves)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      ctx.moveTo(Math.cos(a) * r * 0.45 + r * 0.5, Math.sin(a) * r * 0.45);
      ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.5, 0, TAU);
    }
  } else if (kind === 3) { // drop
    ctx.moveTo(0, -r * 1.05);
    ctx.bezierCurveTo(r * 0.5, -r * 0.45, r * 0.9, r * 0.05, r * 0.85, r * 0.35);
    ctx.arc(0, r * 0.3, r * 0.85, 0.05, Math.PI - 0.05);
    ctx.bezierCurveTo(-r * 0.9, r * 0.05, -r * 0.5, -r * 0.45, 0, -r * 1.05);
    ctx.closePath();
  } else if (kind === 4) { // heart
    ctx.moveTo(0, r * 0.95);
    ctx.bezierCurveTo(-r * 1.25, r * 0.1, -r * 0.85, -r * 1.05, 0, -r * 0.45);
    ctx.bezierCurveTo(r * 0.85, -r * 1.05, r * 1.25, r * 0.1, 0, r * 0.95);
    ctx.closePath();
  } else if (kind === 5) { // flower
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 - Math.PI / 2;
      const cx = Math.cos(a) * r * 0.55, cy = Math.sin(a) * r * 0.55;
      ctx.moveTo(cx + r * 0.42, cy);
      ctx.arc(cx, cy, r * 0.42, 0, TAU);
    }
    ctx.moveTo(r * 0.5, 0);
    ctx.arc(0, 0, r * 0.5, 0, TAU);
  } else { // round swirl
    ctx.arc(0, 0, r, 0, TAU);
  }
}

/**
 * One lolly, middle at (x, y), about 2r across. kind 0..5, or DROP.
 * opts: { special: null | 'zapH' | 'zapV' | 'rainbow', t, glow }
 */
export function drawLolly(ctx, kind, x, y, r, opts = {}) {
  const t = opts.t ?? 0;
  ctx.save();
  ctx.translate(x, y);
  if (kind === DROP) { drawSunDrop(ctx, r, t); ctx.restore(); return; }
  const special = opts.special;
  const color = special === 'rainbow' ? CANDY.cream : LOLLY_COLORS[kind] ?? CANDY.cherry;
  // the stick, behind, down and to the right
  ctx.save();
  ctx.rotate(-0.5);
  ctx.beginPath();
  rrect(ctx, -r * 0.09, r * 0.4, r * 0.18, r * 0.75, r * 0.09);
  ctx.fillStyle = CANDY.cream;
  ctx.fill();
  outline(ctx, CANDY.vanilla, Math.max(1, r * 0.06));
  ctx.restore();
  // a soft glow behind a special lolly
  if (special) {
    const g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.5);
    g.addColorStop(0, rgba(special === 'rainbow' ? CANDY.lemon : CANDY.cream, 0.75));
    g.addColorStop(1, rgba(CANDY.cream, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
  }
  if (special === 'rainbow') {
    // a swirl striped in every colour, turning slowly
    ctx.save();
    ctx.rotate(t * 0.8);
    const n = SPRINKLES.length;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, (i * TAU) / n, ((i + 1) * TAU) / n);
      ctx.closePath();
      ctx.fillStyle = SPRINKLES[i];
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    outline(ctx, CANDY.grape, Math.max(1.2, r * 0.08));
    ball(ctx, 0, 0, r * 0.32, CANDY.cream, { line: Math.max(1, r * 0.05) });
    gloss(ctx, 0, 0, r, 0.7);
    sparkle(ctx, r * 0.7, -r * 0.7, r * 0.28, t, '#ffffff');
    ctx.restore();
    return;
  }
  shapePath(ctx, kind, r);
  ctx.fillStyle = litFill(ctx, 0, 0, r, color);
  ctx.fill('nonzero');
  outline(ctx, color, Math.max(1.2, r * 0.08));
  // a candy swirl on the round lolly, a centre on the flower
  if (kind === 0) {
    ctx.beginPath();
    for (let a = 0; a < TAU * 2.2; a += 0.2) {
      const rr = (a / (TAU * 2.2)) * r * 0.8;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.strokeStyle = rgba(CANDY.cream, 0.85);
    ctx.lineWidth = r * 0.14;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else if (kind === 5) {
    ball(ctx, 0, 0, r * 0.3, CANDY.lemon, { glossy: false, line: Math.max(1, r * 0.05) });
  }
  gloss(ctx, 0, 0, r * 0.95, 0.65);
  if (special === 'zapH' || special === 'zapV') {
    ctx.save();
    if (special === 'zapV') ctx.rotate(Math.PI / 2);
    // a white bolt right across
    ctx.beginPath();
    ctx.moveTo(-r * 1.05, -r * 0.1);
    ctx.lineTo(-r * 0.3, -r * 0.28);
    ctx.lineTo(-r * 0.05, r * 0.08);
    ctx.lineTo(r * 0.35, -r * 0.18);
    ctx.lineTo(r * 1.05, r * 0.05);
    ctx.strokeStyle = shade(CANDY.lemon, 0.3);
    ctx.lineWidth = r * 0.34;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.2;
    ctx.stroke();
    ctx.restore();
    sparkle(ctx, r * 0.75, -r * 0.75, r * 0.25, t + kind, '#ffffff');
  }
  ctx.restore();
}

function drawSunDrop(ctx, r, t) {
  // little rays, turning slowly
  ctx.save();
  ctx.rotate(t * 0.6);
  ctx.fillStyle = shade(CANDY.lemon, 0.08);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(TAU / 8);
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.8);
    ctx.lineTo(0, -r * 1.15);
    ctx.lineTo(r * 0.18, -r * 0.8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ball(ctx, 0, 0, r * 0.82, CANDY.gold, { line: Math.max(1.2, r * 0.07) });
  eyes(ctx, 0, -r * 0.08, r * 0.26, r * 0.09, t, false);
  smile(ctx, 0, r * 0.28, r * 0.2);
  ctx.fillStyle = rgba(CANDY.strawberry, 0.35);
  for (const dx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(dx * r * 0.45, r * 0.18, r * 0.12, r * 0.08, 0, 0, TAU); ctx.fill(); }
}

/** A sleepy storm cloud on a square (big = needs two pops). */
export function drawSquareCloud(ctx, x, y, u, big, t) {
  const c = big ? mix(CANDY.grape, CANDY.blueberry, 0.45) : mix(CANDY.grape, CANDY.cream, 0.45);
  const k = u / 60;
  const bob = Math.sin(t * 1.4 + x * 0.05 + y * 0.03) * 1.2 * k;
  for (const [dx, dy, r] of [[-14, 6, 15], [0, -4, 19], [15, 5, 15], [0, 10, 16]]) {
    ball(ctx, x + dx * k, y + dy * k + bob, r * k, c, { glossy: false, line: 1.2 });
  }
  eyes(ctx, x, y + 6 * k + bob, 8 * k, 2.6 * k, t, true);
}

// ---- The scene ------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let pops = [];
  let beams = [];
  const S = {
    view: { u: 60, ox: 0, oy: 0, W: 0, H: 0 },
    sel: null,       // {r, c}: the lolly picked first
    cursor: null,    // {r, c}: keyboard cursor
    hint: null,      // [a, b]: a swap to wiggle after a while
    clear: 0,        // how clear the sky is, 0..1 (eases toward progress)

    reset() { fx = []; pops = []; beams = []; S.sel = null; S.hint = null; S.clear = 0; },

    layout(s, W, H, pad = { top: 90, bottom: 16 }) {
      const side = s.level.gravity === 'down' ? 0 : 40; // room for the gravity arrow
      const top = pad.top, bottom = pad.bottom;
      const u = Math.max(20, Math.min(84, (W - 28 - side) / s.cols, (H - top - bottom - 20) / s.rows));
      const ox = (W - u * s.cols + side * 0.5) / 2;
      const oy = top + Math.max(0, (H - top - bottom - u * s.rows) / 2);
      S.view = { u, ox, oy, W, H };
      return S.view;
    },

    /** Which square is under a point on screen, or null. */
    toCell(px, py) {
      const { u, ox, oy } = S.view;
      const c = Math.floor((px - ox) / u), r = Math.floor((py - oy) / u);
      return { r, c, fx: (px - ox) / u - c, fy: (py - oy) / u - r };
    },

    onEvent(e, s) {
      const { u, ox, oy } = S.view;
      const cx = (c) => ox + (c + 0.5) * u, cy = (r) => oy + (r + 0.5) * u;
      if (e.type === 'pop') {
        for (const p of e.cells) {
          const col = p.kind === DROP ? CANDY.lemon : LOLLY_COLORS[p.kind] ?? CANDY.cream;
          for (let i = 0; i < 6; i++) {
            const a = Math.random() * TAU, v = (60 + Math.random() * 120) * (u / 60);
            fx.push({ type: 'bit', x: cx(p.c), y: cy(p.r), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, a, age: 0, life: 0.7, c: i % 2 ? col : SPRINKLES[(p.r + p.c + i) % SPRINKLES.length] });
          }
        }
        if (e.combo >= 2 && e.cells.length) {
          const mid = e.cells[Math.floor(e.cells.length / 2)];
          say(cx(mid.c), cy(mid.r), ['Sweet!', 'Yummy!', 'Wow!', 'Amazing!', 'Lolly-licious!'][Math.min(4, e.combo - 2)], CANDY.strawberry);
        }
      } else if (e.type === 'zap') {
        beams.push({ r: e.r, c: e.c, dir: e.dir, age: 0, life: 0.5 });
      } else if (e.type === 'made') {
        say(cx(e.c), cy(e.r), e.special === 'rainbow' ? 'Rainbow!' : 'Lightning!', e.special === 'rainbow' ? CANDY.grape : CANDY.tangerine);
        for (let i = 0; i < 10; i++) fx.push({ type: 'glint', x: cx(e.c) + (Math.random() - 0.5) * u, y: cy(e.r) + (Math.random() - 0.5) * u, age: -Math.random() * 0.3, life: 0.8 });
      } else if (e.type === 'rainbow') {
        fx.push({ type: 'ring', x: cx(e.c), y: cy(e.r), age: 0, life: 0.8 });
      } else if (e.type === 'cloud') {
        fx.push({ type: 'puff', x: cx(e.c), y: cy(e.r), vx: (Math.random() - 0.5) * 40, vy: -50, age: 0, life: 1.1 });
      } else if (e.type === 'drop') {
        say(cx(e.c), cy(e.r), 'Sun drop!', CANDY.tangerine);
        for (let i = 0; i < 12; i++) fx.push({ type: 'glint', x: cx(e.c) + (Math.random() - 0.5) * u, y: cy(e.r) + (Math.random() - 0.5) * u, age: -Math.random() * 0.3, life: 0.9 });
      } else if (e.type === 'shuffle') {
        say(ox + (s.cols * u) / 2, oy + (s.rows * u) / 2, 'Mix it up!', CANDY.grape);
      } else if (e.type === 'done') {
        for (let i = 0; i < 60; i++) fx.push({ type: 'confetti', x: Math.random() * S.view.W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 140, a: Math.random() * TAU, va: (Math.random() - 0.5) * 8, age: 0, life: 4, c: SPRINKLES[i % SPRINKLES.length] });
      }
    },

    update(dt) {
      for (const p of fx) {
        p.age += dt;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.type === 'bit') p.vy += 420 * dt;
        if (p.va) p.a += p.va * dt;
      }
      fx = fx.filter((p) => p.age < p.life);
      for (const p of pops) p.age += dt;
      pops = pops.filter((p) => p.age < 1.2);
      for (const b of beams) b.age += dt;
      beams = beams.filter((b) => b.age < b.life);
    },

    draw(ctx, s, W, H, now, pad, progress = 0) {
      const t = now / 1000;
      const v = S.layout(s, W, H, pad);
      const { u, ox, oy } = v;
      S.clear += (clamp01(progress) - S.clear) * 0.05;
      sky(ctx, W, H, t, S.clear);
      // the tray
      ctx.save();
      shadow(ctx, ox + (s.cols * u) / 2, oy + s.rows * u + 6, (s.cols * u) / 2 + 10, 14, 0.18);
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
        if (!s.mask[r][c]) continue;
        ctx.beginPath();
        rrect(ctx, ox + c * u - 3, oy + r * u - 3, u + 6, u + 6, u * 0.2);
        ctx.fillStyle = rgba(CANDY.cream, 0.92);
        ctx.fill();
      }
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
        if (!s.mask[r][c]) continue;
        ctx.beginPath();
        rrect(ctx, ox + c * u + 2, oy + r * u + 2, u - 4, u - 4, u * 0.16);
        ctx.fillStyle = (r + c) % 2 ? mix(CANDY.vanilla, CANDY.cream, 0.5) : CANDY.cream;
        ctx.fill();
        if (s.clouds[r][c] > 0) drawSquareCloud(ctx, ox + (c + 0.5) * u, oy + (r + 0.5) * u, u, s.clouds[r][c] > 1, t);
      }
      ctx.restore();
      // where things fall to (on levels where it isn't down)
      if (s.level.gravity !== 'down') gravityArrow(ctx, s, v, t);
      // the selection and the keyboard cursor
      for (const [p, col] of [[S.sel, CANDY.strawberry], [S.cursor, CANDY.blueberry]]) {
        if (!p || !s.mask[p.r]?.[p.c]) continue;
        ctx.beginPath();
        rrect(ctx, ox + p.c * u + 2, oy + p.r * u + 2, u - 4, u - 4, u * 0.16);
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(2, u * 0.06);
        ctx.setLineDash(p === S.cursor ? [u * 0.12, u * 0.08] : []);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // the lollies (clipped to the board, so new ones slide in from its edge)
      ctx.save();
      ctx.beginPath();
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (s.mask[r][c]) ctx.rect(ox + c * u - 4, oy + r * u - 4, u + 8, u + 8);
      ctx.clip();
      const popK = s.phase === 'pop' ? 1 - clamp01(s.wait / POP_TIME) : 0;
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
        const tl = s.cells[r][c];
        if (!tl) continue;
        let k = 1, alpha = 1;
        if (tl.pop) { k = 1 + popK * 0.4; alpha = 1 - popK; }
        const hinted = S.hint && S.hint.some((p) => p.r === r && p.c === c);
        const wig = hinted ? Math.sin(t * 9) * 0.08 : 0;
        const sel = S.sel && S.sel.r === r && S.sel.c === c ? 1.08 + Math.sin(t * 6) * 0.03 : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        const x = ox + (tl.x + 0.5) * u, y = oy + (tl.y + 0.5) * u;
        ctx.translate(x, y);
        ctx.rotate(wig);
        drawLolly(ctx, tl.kind, 0, 0, u * 0.34 * k * sel, { special: tl.special, t });
        ctx.restore();
      }
      ctx.restore();
      // lightning beams: a soft band of light along the row or column, fading
      for (const b of beams) {
        const a = 1 - b.age / b.life;
        ctx.save();
        ctx.globalAlpha = a * 0.8;
        const g = b.dir === 'h'
          ? ctx.createLinearGradient(0, oy + b.r * u, 0, oy + (b.r + 1) * u)
          : ctx.createLinearGradient(ox + b.c * u, 0, ox + (b.c + 1) * u, 0);
        g.addColorStop(0, rgba(CANDY.lemon, 0));
        g.addColorStop(0.5, rgba(CANDY.cream, 0.95));
        g.addColorStop(1, rgba(CANDY.lemon, 0));
        ctx.fillStyle = g;
        if (b.dir === 'h') ctx.fillRect(ox, oy + b.r * u, s.cols * u, u);
        else ctx.fillRect(ox + b.c * u, oy, u, s.rows * u);
        ctx.restore();
      }
      // bits and pieces
      for (const p of fx) {
        if (p.age < 0) continue;
        const a = 1 - p.age / p.life;
        if (p.type === 'bit') {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.a);
          ctx.fillStyle = p.c;
          ctx.beginPath();
          rrect(ctx, -u * 0.07, -u * 0.025, u * 0.14, u * 0.05, u * 0.025);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'glint') {
          ctx.save();
          ctx.globalAlpha = a;
          sparkle(ctx, p.x, p.y, u * 0.16, t, '#ffffff');
          ctx.restore();
        } else if (p.type === 'ring') {
          ctx.save();
          ctx.globalAlpha = a * 0.8;
          ctx.strokeStyle = SPRINKLES[Math.floor(p.age * 20) % SPRINKLES.length];
          ctx.lineWidth = u * 0.12;
          ctx.beginPath();
          ctx.arc(p.x, p.y, u * (0.5 + p.age * 8), 0, TAU);
          ctx.stroke();
          ctx.restore();
        } else if (p.type === 'puff') {
          ctx.save();
          ctx.globalAlpha = a * 0.8;
          for (const [dx, dy, r] of [[-10, 4, 10], [0, -4, 13], [10, 4, 10]]) ball(ctx, p.x + dx * u / 60, p.y + dy * u / 60, r * u / 60 * (1 + p.age * 0.6), CANDY.cream, { glossy: false, line: 0 });
          ctx.restore();
        } else if (p.type === 'confetti') {
          ctx.save();
          ctx.globalAlpha = Math.min(1, a * 2);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.a);
          ctx.fillStyle = p.c;
          ctx.fillRect(-5, -2.5, 10, 5);
          ctx.restore();
        }
      }
      // words
      for (const p of pops) {
        const a = p.age < 0.15 ? p.age / 0.15 : 1 - clamp01((p.age - 0.7) / 0.5);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `800 ${Math.round(Math.max(16, u * 0.42))}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const y = p.y - p.age * 40;
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(p.text, p.x, y);
        ctx.fillStyle = shade(p.c, 0.25);
        ctx.fillText(p.text, p.x, y);
        ctx.restore();
      }
    },
  };

  function say(x, y, text, c) {
    // step up out of the way of a word still showing nearby
    for (let i = 0; i < 4 && pops.some((p) => p.age < 0.8 && Math.abs(p.x - x) < 120 && Math.abs(p.y - p.age * 40 - y) < 30); i++) y -= 34;
    pops.push({ x, y, text, c, age: 0 });
  }
  return S;
}

// ---- Backdrop ------------------------------------------------------------------------------------------------

function sky(ctx, W, H, t, clear) {
  // a dusky storm sky that turns blue as the storm clears
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(mix(CANDY.grape, CANDY.blueberry, 0.5), CANDY.sky, clear));
  g.addColorStop(0.6, mix(mix(CANDY.grape, CANDY.bubblegum, 0.35), mix(CANDY.sky, '#ffffff', 0.4), clear));
  g.addColorStop(1, mix(CANDY.bubblegum, CANDY.vanilla, 0.4 + clear * 0.4));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // a rainbow grows in as you go
  if (clear > 0.05) {
    ctx.save();
    ctx.globalAlpha = clamp01(clear) * 0.55;
    const cx = W / 2, cy = H * 1.05, R = Math.max(W, H) * 0.75;
    const bands = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.sky, CANDY.grape];
    bands.forEach((c, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, R - i * 16, Math.PI, Math.PI + Math.PI * clamp01(clear * 1.2));
      ctx.strokeStyle = c;
      ctx.lineWidth = 16;
      ctx.stroke();
    });
    ctx.restore();
  }
  // drifting clouds, greyer while it's stormy
  const cc = mix(mix(CANDY.grape, CANDY.cream, 0.55), '#ffffff', clear);
  for (let i = 0; i < 6; i++) {
    const x = ((i * 0.23 * W + t * (8 + i * 3)) % (W + 300)) - 150;
    const y = 40 + ((i * 97) % 5) * H * 0.13;
    const k = 0.8 + (i % 3) * 0.3;
    ctx.save();
    ctx.globalAlpha = 0.8;
    for (const [dx, dy, r] of [[-38, 6, 22], [-12, -8, 30], [20, -2, 26], [44, 8, 18]]) ball(ctx, x + dx * k, y + dy * k, r * k, cc, { glossy: false, line: 0 });
    ctx.restore();
  }
}

function gravityArrow(ctx, s, v, t) {
  const { u, ox, oy } = v;
  const dir = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[s.gravity];
  // beside the board, on the left, pointing the way things fall
  const bx = ox - Math.min(u * 0.5, 24) - 2;
  const by = oy + (s.rows * u) / 2;
  ctx.save();
  ctx.translate(bx + dir[0] * Math.sin(t * 3) * 3, by + dir[1] * Math.sin(t * 3) * 3);
  ctx.rotate(Math.atan2(dir[1], dir[0]));
  const k = Math.min(u, 48) / 60;
  ctx.beginPath();
  ctx.moveTo(-14 * k, -7 * k);
  ctx.lineTo(4 * k, -7 * k);
  ctx.lineTo(4 * k, -14 * k);
  ctx.lineTo(18 * k, 0);
  ctx.lineTo(4 * k, 14 * k);
  ctx.lineTo(4 * k, 7 * k);
  ctx.lineTo(-14 * k, 7 * k);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, 0, 18 * k, CANDY.lemon);
  ctx.fill();
  outline(ctx, CANDY.lemon, 1.4);
  ctx.restore();
}
