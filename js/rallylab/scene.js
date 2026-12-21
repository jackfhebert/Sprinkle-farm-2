// Cupcake Rally: drawing. A long picnic table seen from above, with a
// strawberry gingham cloth, on a sunny lawn. A friendly gummy bear holds a
// wafer tray at the far end; your tray (mint, with a cherry on each end) is
// at the near end. The cupcake has a face and a cherry on top and leaves a
// soft trail. Gumdrop bumpers smile; sprinkle bricks are fat sprinkles; the
// gate is a wafer wall; the jelly strip wobbles. Little picnic critters
// cheer at the sides (they only watch).
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, sparkle, rrect, shadow, gloss, litFill, sprinkle, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { W as WW, H as HH, YOU_Y, BEAR_Y, TRAY_T, BALL_R, GATE_Y, JELLY, gateGap } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const PAPERS = [CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape];
const FROSTING = [CANDY.bubblegum, CANDY.vanilla, CANDY.grape, CANDY.strawberry];
/** The trays' colours: the bear's wafer and your mint one. */
export const TRAYS = Object.freeze({ bear: CANDY.cookie, you: CANDY.mint });

/** A cupcake with a face, middle (x, y), radius r px. */
export function drawCupcake(ctx, x, y, r, t = 0, opts = {}) {
  const i = opts.i ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.spin ?? Math.sin(t * 3) * 0.12);
  const s = r / 16;
  ctx.scale(s, s);
  const paper = PAPERS[i % PAPERS.length], top = FROSTING[i % FROSTING.length];
  // the paper case
  ctx.beginPath();
  ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(9, 15); ctx.lineTo(-9, 15); ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, 7, 14, paper);
  ctx.fill();
  outline(ctx, paper, 1.3);
  ctx.strokeStyle = shade(paper, 0.2);
  ctx.lineWidth = 0.9;
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 4.6, 1); ctx.lineTo(k * 3.5, 14); ctx.stroke(); }
  // the frosting swirl
  oval(ctx, 0, -2, 15, 8, top, { line: 1.3 });
  oval(ctx, 0, -8, 10, 6, top, { line: 1.2 });
  ball(ctx, 1, -16, 4, CANDY.cherry, { line: 1 });
  for (let k = 0; k < 5; k++) sprinkle(ctx, -9 + k * 4.5, -4 + (k % 2) * 3, 3.4, k * 1.1, SPRINKLES[k % SPRINKLES.length]);
  eyes(ctx, 0, 6, 3.6, 2, t + i);
  smile(ctx, 0, 11.5, 2.4);
  ctx.restore();
}

/** A gummy bear holding up a tray, standing on (x, y) (the middle of its tray). */
export function drawBear(ctx, x, y, u, trayW, t = 0, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  const c = CANDY.tangerine;
  // head and ears behind the tray (the bear stands at the far end)
  ball(ctx, -15, -36, 8, c, { line: 1.3 });
  ball(ctx, 15, -36, 8, c, { line: 1.3 });
  ball(ctx, 0, -24, 22, c, { line: 1.5 });
  oval(ctx, 0, -17, 9, 6.5, mix(c, CANDY.cream, 0.5), { glossy: false, line: 1 });
  eyes(ctx, 0, -28, 7, 3, t, opts.sleepy);
  ball(ctx, 0, -20, 2.6, CANDY.licorice, { glossy: false, line: 0.6 });
  smile(ctx, 0, -12, 3.6, !!opts.cheer);
  // paws on the tray
  ball(ctx, -trayW / u + 8, 2, 7, c, { line: 1.2 });
  ball(ctx, trayW / u - 8, 2, 7, c, { line: 1.2 });
  ctx.restore();
}

/** A wafer tray, middle (x, y), half width w and half thickness h px. */
export function drawTray(ctx, x, y, w, h, color = CANDY.cookie, cherries = false) {
  shadow(ctx, x + 4, y + h + 3, w * 1.05, h * 0.9, 0.2);
  ctx.beginPath();
  rrect(ctx, x - w, y - h, w * 2, h * 2, h);
  ctx.fillStyle = litFill(ctx, x, y, w, color);
  ctx.fill();
  outline(ctx, color, 1.6);
  // wafer lines
  ctx.save();
  ctx.beginPath();
  rrect(ctx, x - w, y - h, w * 2, h * 2, h);
  ctx.clip();
  ctx.strokeStyle = rgba(shade(color, 0.25), 0.5);
  ctx.lineWidth = 1;
  for (let k = -w; k < w; k += 9) { ctx.beginPath(); ctx.moveTo(x + k, y - h); ctx.lineTo(x + k + 6, y + h); ctx.stroke(); }
  ctx.restore();
  gloss(ctx, x - w * 0.4, y - h * 0.3, h * 1.4, 0.45);
  if (cherries) for (const sx of [-1, 1]) ball(ctx, x + sx * (w - h * 0.2), y, h * 1.05, CANDY.cherry, { line: 1 });
}

function drawGumdrop(ctx, x, y, r, t, c) {
  shadow(ctx, x + 3, y + r * 0.8, r, r * 0.35, 0.2);
  ball(ctx, x, y, r, c, { line: 1.5 });
  for (let k = 0; k < 7; k++) {
    const a = hash(k, 9) * TAU, d = r * 0.65 * hash(k, 4);
    ctx.fillStyle = rgba('#ffffff', 0.6);
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.06, 0, TAU); ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 20, r / 20);
  eyes(ctx, 0, -3, 5, 2.4, t);
  smile(ctx, 0, 6, 3);
  ctx.restore();
}

export function createScene() {
  let fx = [];
  let words = [];
  const trails = new Map();
  let cheer = 0;
  const S = {
    view: { k: 1, ox: 0, top: 0, W: 0, H: 0 },

    reset() { fx = []; words = []; trails.clear(); cheer = 0; },

    layout(W, H, pad = { top: 90, bottom: 20 }) {
      const k = Math.min((W - 24) / WW, (H - pad.top - pad.bottom) / HH);
      const ox = (W - WW * k) / 2;
      const top = pad.top + (H - pad.top - pad.bottom - HH * k) / 2;
      S.view = { k, ox, top, W, H };
      return S.view;
    },

    toWorld(px, py) {
      const v = S.view;
      return { x: (px - v.ox) / v.k, y: (py - v.top) / v.k };
    },

    onEvent(e) {
      if (e.type === 'hit') {
        for (let i = 0; i < 5; i++) fx.push({ type: 'crumb', x: e.x + (Math.random() - 0.5) * 20, y: e.y, vx: (Math.random() - 0.5) * 120, vy: (e.who === 'you' ? 1 : -1) * (30 + Math.random() * 60), age: 0, life: 0.5 });
        if (e.who === 'you' && Math.abs(e.off) > 0.7) say(e.x, e.y - 40, 'Swish!', CANDY.sky, 0.8);
      } else if (e.type === 'score') {
        cheer = 1.2;
        say(Math.max(70, Math.min(WW - 70, e.x)), BEAR_Y + 70, ['Point!', 'Yum!', 'Got past!'][e.score % 3], CANDY.tangerine, 1);
        for (let i = 0; i < 16; i++) {
          const a = Math.random() * Math.PI, v = 80 + Math.random() * 120;
          fx.push({ type: 'bit', x: e.x, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, va: (Math.random() - 0.5) * 10, age: 0, life: 1, c: SPRINKLES[i % SPRINKLES.length] });
        }
      } else if (e.type === 'miss') {
        say(Math.max(70, Math.min(WW - 70, e.x)), YOU_Y - 70, ['Whoops!', 'It came back!', 'Missed one!'][e.misses % 3], CANDY.grape, 0.9);
      } else if (e.type === 'boing') {
        fx.push({ type: 'ring', x: e.x, y: e.y, age: 0, life: 0.4 });
      } else if (e.type === 'brick') {
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * TAU, v = 60 + Math.random() * 100;
          fx.push({ type: 'bit', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, va: (Math.random() - 0.5) * 10, age: 0, life: 0.7, c: SPRINKLES[e.c % SPRINKLES.length] });
        }
      } else if (e.type === 'done') {
        cheer = 4;
        for (let i = 0; i < 50; i++) fx.push({ type: 'bit', x: Math.random() * WW, y: -10, vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 80, a: 0, va: (Math.random() - 0.5) * 8, age: -Math.random(), life: 4, c: SPRINKLES[i % SPRINKLES.length], slow: true });
      }
    },

    update(dt) {
      cheer = Math.max(0, cheer - dt);
      for (const p of fx) {
        p.age += dt;
        if (p.age < 0) continue;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.slow) p.vy += 20 * dt;
        if (p.va) p.a += p.va * dt;
      }
      fx = fx.filter((p) => p.age < p.life);
      for (const w of words) w.age += dt;
      words = words.filter((w) => w.age < 1.3);
    },

    draw(ctx, s, W, H, now, pad) {
      const t = now / 1000;
      const v = S.layout(W, H, pad);
      const { k } = v;
      const X = (x) => v.ox + x * k;
      const Y = (y) => v.top + y * k;
      lawn(ctx, W, H, t);
      // the table and its gingham cloth
      const tx = X(0), ty = Y(0), tw = WW * k, th = HH * k;
      shadow(ctx, tx + tw / 2 + 10, ty + th + 6, tw * 0.6, 18, 0.25);
      ctx.beginPath();
      rrect(ctx, tx - 10 * k, ty - 10 * k, tw + 20 * k, th + 20 * k, 18 * k);
      ctx.fillStyle = litFill(ctx, tx + tw / 2, ty + th / 2, th, EARTH.bark);
      ctx.fill();
      outline(ctx, EARTH.bark, 2);
      ctx.save();
      ctx.beginPath();
      rrect(ctx, tx, ty, tw, th, 10 * k);
      ctx.clip();
      ctx.fillStyle = CANDY.cream;
      ctx.fillRect(tx, ty, tw, th);
      const cell = 35 * k;
      ctx.fillStyle = rgba(CANDY.strawberry, 0.28);
      for (let gx = 0; gx * cell < tw; gx += 2) ctx.fillRect(tx + gx * cell, ty, cell, th);
      for (let gy = 0; gy * cell < th; gy += 2) ctx.fillRect(tx, ty + gy * cell, tw, cell);
      // the middle line
      ctx.strokeStyle = rgba('#ffffff', 0.9);
      ctx.lineWidth = 4 * k;
      ctx.setLineDash([12 * k, 10 * k]);
      ctx.beginPath(); ctx.moveTo(tx, Y(HH / 2)); ctx.lineTo(tx + tw, Y(HH / 2)); ctx.stroke();
      ctx.setLineDash([]);
      // the jelly strip
      if (s.level.jelly) {
        ctx.fillStyle = rgba(CANDY.grape, 0.35);
        ctx.beginPath();
        ctx.moveTo(tx, Y(JELLY[0]));
        for (let x = 0; x <= WW; x += 20) ctx.lineTo(X(x), Y(JELLY[0] + Math.sin(t * 3 + x * 0.05) * 4));
        for (let x = WW; x >= 0; x -= 20) ctx.lineTo(X(x), Y(JELLY[1] + Math.sin(t * 3 + x * 0.05 + 1) * 4));
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = rgba('#ffffff', 0.35);
        for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(X(hash(i, 2) * WW), Y(JELLY[0] + hash(i, 5) * (JELLY[1] - JELLY[0])), 4 * k, 0, TAU); ctx.fill(); }
      }
      // wind lines
      if (s.level.wind) {
        const dir = Math.sin(s.t * 0.5);
        ctx.strokeStyle = rgba('#ffffff', 0.5 * Math.abs(dir));
        ctx.lineWidth = 3 * k;
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const y = Y(120 + i * 75);
          const x = X(((hash(i, 1) * WW + t * 120 * Math.sign(dir || 1)) % WW + WW) % WW);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20 * k * Math.sign(dir || 1), y - 6 * k, x + 40 * k * Math.sign(dir || 1), y); ctx.stroke();
        }
      }
      ctx.restore();
      // the gate
      if (s.level.gate) {
        const g = gateGap(s), half = s.level.gate / 2;
        for (const [a, b] of [[0, g - half], [g + half, WW]]) {
          if (b - a < 2) continue;
          ctx.beginPath();
          rrect(ctx, X(a), Y(GATE_Y) - 7 * k, (b - a) * k, 14 * k, 6 * k);
          ctx.fillStyle = litFill(ctx, X((a + b) / 2), Y(GATE_Y), (b - a) * k, CANDY.peanut);
          ctx.fill();
          outline(ctx, CANDY.caramel, 1.4);
        }
        for (const gx of [g - half, g + half]) ball(ctx, X(gx), Y(GATE_Y), 6 * k, CANDY.cherry, { line: 1 });
      }
      // sprinkle bricks
      for (const r of s.bricks) {
        const c = SPRINKLES[r.c % SPRINKLES.length];
        ctx.beginPath();
        rrect(ctx, X(r.x), Y(r.y), r.w * k, r.h * k, (r.h / 2) * k);
        ctx.fillStyle = litFill(ctx, X(r.x + r.w / 2), Y(r.y + r.h / 2), r.w * k, c);
        ctx.fill();
        outline(ctx, c === '#ffffff' ? CANDY.cream : c, 1.2);
      }
      // bumpers
      for (const q of s.bumpers) drawGumdrop(ctx, X(q.x), Y(q.y), q.r * k, t + q.id, [CANDY.lime, CANDY.grape, CANDY.sky][q.id % 3]);
      // the bear and its tray
      const bear = s.bear;
      drawBear(ctx, X(bear.x), Y(BEAR_Y), k, bear.w * k, t, { cheer: cheer > 0 && s.phase === 'done' });
      drawTray(ctx, X(bear.x), Y(BEAR_Y), bear.w * k, TRAY_T * k, TRAYS.bear);
      // your tray
      drawTray(ctx, X(s.you.x), Y(YOU_Y), s.you.w * k, TRAY_T * k, TRAYS.you, true);
      // cupcakes, with a soft trail
      for (const b of s.balls) {
        let tr = trails.get(b.id);
        if (!tr) trails.set(b.id, tr = []);
        if (b.wait > 0) { tr.length = 0; } else { tr.push([b.x, b.y]); if (tr.length > 8) tr.shift(); }
        const ghost = s.level.ghost ? 0.12 + 0.88 * clamp01(Math.abs(b.y - HH / 2) / (HH * 0.22) - 0.25) : 1;
        tr.forEach(([x, y], i) => {
          ctx.fillStyle = rgba(FROSTING[b.id % FROSTING.length], (0.25 * i / tr.length) * ghost);
          ctx.beginPath(); ctx.arc(X(x), Y(y), BALL_R * k * (0.4 + 0.5 * i / tr.length), 0, TAU); ctx.fill();
        });
        if (b.wait > 0) {
          // waiting to be served: it bobs and the dots count down
          const n = Math.ceil(b.wait / 0.4);
          for (let i = 0; i < Math.min(3, n); i++) ball(ctx, X(b.x) + (i - 1) * 14 * k, Y(b.y) + 30 * k, 3.5 * k, CANDY.strawberry, { glossy: false, line: 0.8 });
        }
        shadow(ctx, X(b.x) + 6 * k, Y(b.y) + 14 * k, BALL_R * k, BALL_R * 0.4 * k, 0.18 * ghost);
        ctx.save();
        ctx.globalAlpha = ghost;
        drawCupcake(ctx, X(b.x), Y(b.y) + (b.wait > 0 ? Math.sin(t * 6) * 3 * k : 0), BALL_R * 1.15 * k, t, { i: b.id });
        ctx.restore();
      }
      // bits
      for (const p of fx) {
        if (p.age < 0) continue;
        const a = 1 - p.age / p.life;
        if (p.type === 'bit') {
          ctx.save();
          ctx.globalAlpha = Math.min(1, a * 2);
          ctx.translate(X(p.x), Y(p.y));
          ctx.rotate(p.a);
          ctx.fillStyle = p.c;
          rrect(ctx, -5 * k, -1.6 * k, 10 * k, 3.2 * k, 1.6 * k);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'crumb') {
          ctx.save();
          ctx.globalAlpha = a;
          ball(ctx, X(p.x), Y(p.y), 2.5 * k, CANDY.cookie, { glossy: false, line: 0.6 });
          ctx.restore();
        } else if (p.type === 'ring') {
          ctx.save();
          ctx.globalAlpha = a * 0.7;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3 * k;
          ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), (24 + p.age * 60) * k, 0, TAU); ctx.stroke();
          ctx.restore();
        }
      }
      // pop-up words
      for (const w of words) {
        const a = w.age < 0.12 ? w.age / 0.12 : 1 - clamp01((w.age - 0.7) / 0.6);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `800 ${Math.round(Math.max(16, 30 * k * w.size))}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const x = Math.max(70, Math.min(W - 70, X(w.x)));
        const y = Y(w.y - w.age * 30);
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(w.text, x, y);
        ctx.fillStyle = shade(w.c, 0.25);
        ctx.fillText(w.text, x, y);
        ctx.restore();
      }
    },
  };

  function say(x, y, text, c, size = 1) {
    for (let i = 0; i < 3 && words.some((w) => w.age < 0.6 && Math.abs(w.x - x) < 90 && Math.abs(w.y - y) < 30); i++) y += 32;
    words.push({ x, y, text, c, size, age: 0 });
  }
  return S;
}

function lawn(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, EARTH.grassLight);
  g.addColorStop(1, EARTH.grass);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // little flowers and tufts dotted about
  for (let i = 0; i < 40; i++) {
    const x = hash(i, 11) * W, y = hash(i, 12) * H;
    if (i % 3 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.8;
      sparkle(ctx, x, y, 5, 1.5 + Math.sin(t + i) * 0.3, [CANDY.cream, CANDY.bubblegum, CANDY.lemon][i % 3]);
      ctx.restore();
    } else {
      ctx.strokeStyle = EARTH.grassDark;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 7); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 7); ctx.stroke();
    }
  }
}
