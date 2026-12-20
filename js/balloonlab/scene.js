// Balloon Pop: drawing. A sunny farm field seen side-on: soft hills, a
// grassy strip of ground, and the runaway balloons bouncing about, each with
// a wrapped candy tied under it. The farmer fires a red licorice lace
// straight up. Shelves are wafer biscuits. Floaty bubbles are see-through;
// the rainbow balloon is striped. Pops burst into sprinkles (no flash).
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, SPRINKLES } from '../art/palette.js';
import { ball, outline, mix, shade, sparkle, litFill, gloss, rrect, shadow } from '../art/kit.js';
import { drawFarmer } from '../art/characters.js';
import { W as WW, H as HH, RADIUS, FARMER } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Balloon colours by size (smallest first), and candy wrappers. */
export const BALLOON_COLORS = [CANDY.lime, CANDY.sky, CANDY.bubblegum, CANDY.cherry];
const CANDY_COLORS = [CANDY.strawberry, CANDY.lemon, CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.blueberry];

/** A wrapped candy, middle at (x, y), about 2r wide. */
export function drawCandy(ctx, kind, x, y, r, rot = 0) {
  const c = CANDY_COLORS[((kind % 6) + 6) % 6];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * r * 0.6, 0);
    ctx.lineTo(sx * r * 1.25, -r * 0.55);
    ctx.lineTo(sx * r * 1.25, r * 0.55);
    ctx.closePath();
    ctx.fillStyle = shade(c, 0.1);
    ctx.fill();
    outline(ctx, c, Math.max(1, r * 0.1));
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.72, r * 0.58, 0, 0, TAU);
  ctx.fillStyle = litFill(ctx, 0, 0, r * 0.7, c);
  ctx.fill();
  outline(ctx, c, Math.max(1, r * 0.1));
  ctx.strokeStyle = rgba(CANDY.cream, 0.8);
  ctx.lineWidth = r * 0.14;
  ctx.beginPath();
  ctx.moveTo(-r * 0.3, -r * 0.45);
  ctx.lineTo(r * 0.1, r * 0.5);
  ctx.stroke();
  gloss(ctx, 0, 0, r * 0.6, 0.6);
  ctx.restore();
}

/** One balloon, middle at (x, y), radius r. opts: { color, drift, rainbow, frozen, t, candy, string } */
export function drawBalloon(ctx, x, y, r, opts = {}) {
  const t = opts.t ?? 0;
  const color = opts.color ?? CANDY.cherry;
  // the string, curling down to the candy
  if (opts.string !== false) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.05);
    for (let i = 1; i <= 8; i++) ctx.lineTo(x + Math.sin(t * 4 + i * 0.9) * r * 0.08 * i * 0.4, y + r * 1.05 + i * r * 0.11);
    ctx.strokeStyle = shade(CANDY.cream, 0.35);
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.stroke();
    if (opts.candy != null && r > 14) drawCandy(ctx, opts.candy, x + Math.sin(t * 4 + 8) * r * 0.1, y + r * 2.05, r * 0.26, Math.sin(t * 3) * 0.3);
  }
  if (opts.drift) {
    // a see-through bubble
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, rgba('#ffffff', 0.25));
    g.addColorStop(0.75, rgba(color, 0.28));
    g.addColorStop(1, rgba(color, 0.7));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = rgba(shade(color, 0.3), 0.8);
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.stroke();
    gloss(ctx, x, y, r, 0.9);
  } else {
    // the knot
    ctx.beginPath();
    ctx.moveTo(x - r * 0.12, y + r * 1.08);
    ctx.lineTo(x + r * 0.12, y + r * 1.08);
    ctx.lineTo(x, y + r * 0.92);
    ctx.closePath();
    ctx.fillStyle = shade(color, 0.15);
    ctx.fill();
    // the balloon: a little taller than wide
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.94, r * 1.04, 0, 0, TAU);
    if (opts.rainbow) {
      ctx.save();
      ctx.clip();
      const n = SPRINKLES.length;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = SPRINKLES[i];
        ctx.fillRect(x - r + ((i * 2 * r) / n), y - r * 1.1, (2 * r) / n + 1, r * 2.2);
      }
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.94, r * 1.04, 0, 0, TAU);
      outline(ctx, CANDY.grape, Math.max(1.2, r * 0.06));
    } else {
      ctx.fillStyle = litFill(ctx, x, y, r, color);
      ctx.fill();
      outline(ctx, color, Math.max(1.2, r * 0.06));
    }
    gloss(ctx, x, y, r, 0.8);
  }
  if (opts.frozen) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    sparkle(ctx, x + r * 0.6, y - r * 0.6, r * 0.35, t, '#ffffff');
    ctx.restore();
  }
}

export function createScene() {
  let fx = [];
  let words = [];
  const S = {
    view: { k: 1, ox: 0, base: 0, W: 0, H: 0 },

    reset() { fx = []; words = []; },

    layout(W, H, pad = { top: 90, bottom: 20 }, ww = WW) {
      const groundH = 46;
      const k = Math.min((W - 16) / ww, (H - pad.top - pad.bottom - groundH) / (HH + 20));
      const ox = (W - ww * k) / 2;
      const base = H - pad.bottom - groundH * Math.max(0.6, Math.min(1, k));
      S.view = { k, ox, base, W, H };
      return S.view;
    },

    /** Screen x to world x. */
    toWorldX(px) { return (px - S.view.ox) / S.view.k; },

    onEvent(e, s) {
      if (e.type === 'pop') {
        const n = 10 + e.size * 6;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * TAU, v = 80 + Math.random() * 140 + e.size * 30;
          fx.push({ type: 'bit', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 60, a, va: (Math.random() - 0.5) * 10, age: 0, life: 0.9, c: SPRINKLES[i % SPRINKLES.length] });
        }
        fx.push({ type: 'ring', x: e.x, y: e.y, r: RADIUS[e.size], age: 0, life: 0.3, c: BALLOON_COLORS[e.size] });
        say(e.x, e.y + RADIUS[e.size] + 10, e.rainbow ? 'Freeze!' : 'POP!', e.rainbow ? CANDY.grape : CANDY.strawberry, 0.8 + e.size * 0.12);
      } else if (e.type === 'catch') {
        say(e.x, e.y + 70, 'Yum!', CANDY.tangerine, 0.8);
        for (let i = 0; i < 6; i++) fx.push({ type: 'glint', x: e.x + (Math.random() - 0.5) * 40, y: e.y + 30 + Math.random() * 40, age: -Math.random() * 0.2, life: 0.7 });
      } else if (e.type === 'tidy') {
        fx.push({ type: 'hop', x: e.x, y: 8, kind: e.kind, age: 0, life: 0.7 });
      } else if (e.type === 'bump') {
        say(e.x, FARMER.h + 60, 'Boing!', CANDY.sky, 0.9);
      } else if (e.type === 'done') {
        for (let i = 0; i < 50; i++) fx.push({ type: 'bit', x: Math.random() * s.w, y: HH + 20, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 80, a: 0, va: (Math.random() - 0.5) * 8, age: -Math.random(), life: 4, c: SPRINKLES[i % SPRINKLES.length], slow: true });
      }
    },

    update(dt) {
      for (const p of fx) {
        p.age += dt;
        if (p.age < 0) continue;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.type === 'bit') p.vy -= (p.slow ? 30 : 380) * dt;
        if (p.va) p.a += p.va * dt;
      }
      fx = fx.filter((p) => p.age < p.life);
      for (const w of words) w.age += dt;
      words = words.filter((w) => w.age < 1.1);
    },

    draw(ctx, s, W, H, now, pad) {
      const t = now / 1000;
      const v = S.layout(W, H, pad, s.w);
      const { k } = v;
      const X = (x) => v.ox + x * k;
      const Y = (y) => v.base - y * k;
      backdrop(ctx, W, H, Y(0), Y(HH), t, k, X, s);
      // shelves: wafer biscuits
      for (const sh of s.shelves) {
        const x = X(sh.x), y = Y(sh.y + sh.h), w = sh.w * k, h = sh.h * k;
        shadow(ctx, x + w / 2, Y(sh.y) + 6 * k, w * 0.45, 5 * k, 0.12);
        ctx.beginPath();
        rrect(ctx, x, y, w, h, h * 0.3);
        ctx.fillStyle = litFill(ctx, x + w / 2, y + h / 2, w * 0.5, CANDY.caramel);
        ctx.fill();
        outline(ctx, CANDY.caramel, 1.6);
        ctx.strokeStyle = rgba(shade(CANDY.caramel, 0.3), 0.6);
        ctx.lineWidth = 1;
        for (let gx = x + 10 * k; gx < x + w - 4; gx += 12 * k) { ctx.beginPath(); ctx.moveTo(gx, y + 3); ctx.lineTo(gx, y + h - 3); ctx.stroke(); }
      }
      // candies on their way down
      for (const c of s.candies) drawCandy(ctx, c.kind, X(c.x), Y(c.y), 9 * k, Math.sin(c.t * 6) * 0.4);
      // laces: red licorice, wiggling
      for (const l of s.laces) {
        ctx.beginPath();
        const y0 = Y(FARMER.h * 0.75), y1 = Y(l.y);
        for (let y = y0; y >= y1; y -= 6 * k) ctx.lineTo(X(l.x) + Math.sin((y0 - y) / (8 * k) + t * 20 * (l.stuck > 0 ? 0 : 1)) * 2.5 * k, y);
        ctx.strokeStyle = shade(CANDY.cherry, 0.2);
        ctx.lineWidth = 6 * k;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = CANDY.cherry;
        ctx.lineWidth = 3.5 * k;
        ctx.stroke();
        ball(ctx, X(l.x), y1, 5 * k, CANDY.lemon, { line: 1 });
      }
      // balloons
      for (const b of s.balloons) {
        const r = RADIUS[b.size] * k;
        if (!b.drift) shadow(ctx, X(b.x), Y(0) + 2, r * 0.8 * (0.5 + 0.5 * clamp01(1 - b.y / HH)), 4 * k, 0.12);
        drawBalloon(ctx, X(b.x), Y(b.y), r, { color: BALLOON_COLORS[b.size], drift: b.drift, rainbow: b.rainbow, frozen: s.freeze > 0, t: t + b.id, candy: b.candy, string: !b.drift });
      }
      // the farmer (blinking while safe after a bump)
      const f = s.farmer;
      const blink = f.safe > 0 && f.dizzy <= 0 && Math.floor(t * 8) % 2 === 0;
      ctx.save();
      if (blink) ctx.globalAlpha = 0.5;
      const walking = s.input.move || s.input.target != null;
      drawFarmer(ctx, X(f.x), Y(0), 1.05 * k, t, { dir: f.dir, hop: walking && f.dizzy <= 0 ? Math.abs(Math.sin(f.walk * 12)) * 0.3 : 0 });
      ctx.restore();
      if (f.dizzy > 0) {
        for (let i = 0; i < 3; i++) {
          const a = t * 5 + (i * TAU) / 3;
          sparkle(ctx, X(f.x) + Math.cos(a) * 18 * k, Y(FARMER.h + 12) + Math.sin(a) * 5 * k, 7 * k, t, CANDY.lemon);
        }
      }
      // where a tap will send the farmer
      if (s.input.target != null) {
        ctx.save();
        ctx.globalAlpha = 0.6 + Math.sin(t * 8) * 0.2;
        ctx.beginPath();
        ctx.ellipse(X(s.input.target), Y(0) + 3 * k, 14 * k, 4 * k, 0, 0, TAU);
        ctx.strokeStyle = CANDY.strawberry;
        ctx.lineWidth = 2.5;
        ctx.stroke();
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
          ctx.beginPath();
          rrect(ctx, -5 * k, -1.6 * k, 10 * k, 3.2 * k, 1.6 * k);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'ring') {
          ctx.save();
          ctx.globalAlpha = a * 0.7;
          ctx.beginPath();
          ctx.arc(X(p.x), Y(p.y), (p.r + p.age * 140) * k, 0, TAU);
          ctx.strokeStyle = p.c;
          ctx.lineWidth = 4 * k;
          ctx.stroke();
          ctx.restore();
        } else if (p.type === 'glint') {
          ctx.save();
          ctx.globalAlpha = a;
          sparkle(ctx, X(p.x), Y(p.y), 8 * k, t, '#ffffff');
          ctx.restore();
        } else if (p.type === 'hop') {
          // a candy left on the ground hops off into the basket
          ctx.save();
          ctx.globalAlpha = a;
          drawCandy(ctx, p.kind, X(p.x), Y(p.y + Math.sin(p.age / p.life * Math.PI) * 50), 9 * k, p.age * 8);
          ctx.restore();
        }
      }
      for (const w of words) {
        const a = w.age < 0.12 ? w.age / 0.12 : 1 - clamp01((w.age - 0.6) / 0.5);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `800 ${Math.round(Math.max(15, 30 * k * w.size))}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const x = X(w.x), y = Y(w.y + w.age * 40);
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
    for (let i = 0; i < 3 && words.some((w) => w.age < 0.6 && Math.abs(w.x - x) < 80 && Math.abs(w.y - y) < 30); i++) y += 32;
    words.push({ x, y, text, c, size, age: 0 });
  }
  return S;
}

// ---- Backdrop --------------------------------------------------------------------------------------------

function backdrop(ctx, W, H, groundY, skyTop, t, k, X, s) {
  const g = ctx.createLinearGradient(0, 0, 0, groundY);
  g.addColorStop(0, mix(CANDY.sky, CANDY.blueberry, 0.2));
  g.addColorStop(0.7, mix(CANDY.sky, '#ffffff', 0.45));
  g.addColorStop(1, mix(CANDY.vanilla, CANDY.bubblegum, 0.25));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, groundY);
  // the sun, top left
  const sx = Math.max(60, X(80)), sy = Math.max(skyTop + 40 * k, 70);
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 120 * k);
  sg.addColorStop(0, rgba(CANDY.cream, 0.9));
  sg.addColorStop(1, rgba(CANDY.vanilla, 0));
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 120 * k, sy - 120 * k, 240 * k, 240 * k);
  ball(ctx, sx, sy, 30 * k, CANDY.lemon, { line: 0 });
  // soft far hills
  for (const [col, hgt, ph] of [[mix(CANDY.mint, CANDY.sky, 0.45), 70, 0], [mix(CANDY.lime, CANDY.mint, 0.5), 44, 2]]) {
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, groundY - (hgt + Math.sin(x / (110 * k) + ph) * hgt * 0.35) * k);
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  // the ground: grass on top of a layer of soil
  const gg = ctx.createLinearGradient(0, groundY, 0, H);
  gg.addColorStop(0, CANDY.lime);
  gg.addColorStop(0.25, mix(CANDY.lime, CANDY.mint, 0.4));
  gg.addColorStop(0.26, mix(CANDY.caramel, CANDY.chocolate, 0.3));
  gg.addColorStop(1, CANDY.chocolate);
  ctx.fillStyle = gg;
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.strokeStyle = shade(CANDY.lime, 0.25);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(W, groundY);
  ctx.stroke();
  // the field's edges
  ctx.fillStyle = rgba(CANDY.cream, 0.25);
  ctx.fillRect(X(0) - 3, skyTop, 3, groundY - skyTop);
  ctx.fillRect(X(s.w), skyTop, 3, groundY - skyTop);
}
