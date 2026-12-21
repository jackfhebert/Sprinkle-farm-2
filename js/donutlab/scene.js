// Donut Defense: drawing. A sunny candy sky over a strip of farm: six crop
// patches and the sprinkle towers (candy-cane towers with a sprinkle jar on
// top that turns to aim). Giant donuts with happy faces drift down; a
// sprinkle rocket zips to where you tapped (a little ring marks the spot)
// and puffs into a cloud of sprinkles. Donut holes are small; giant donuts
// are big and shrink as they're puffed; a rolling pin with a smile drops
// donuts on its level. Night Bakery dims the sky and the donuts glow.
// A squashed patch shows a glaze splat, then grows back.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, sparkle, rrect, shadow, gloss, litFill, sprinkle, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { drawCrop, CROPS } from '../art/crops.js';
import { W as WW, H as HH, GROUND, burstRadius } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const ICINGS = [CANDY.strawberry, CANDY.chocolate, CANDY.bubblegum, CANDY.lemon];
const PATCH_CROPS = ['DONUT_BUSH', 'SPRINKLE_TREE', 'GUMDROP_FLOWER', 'LOLLIPOP_SUNFLOWER', 'CAKE_VINE', 'COTTON_CANDY_CLOUD'];
const cropOf = (i) => CROPS.find((c) => c.id === PATCH_CROPS[i % PATCH_CROPS.length]) ?? CROPS[0];

/** A giant donut with a happy face, middle (x, y), radius r px. */
export function drawDonut(ctx, x, y, r, icing = CANDY.strawberry, t = 0, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.8 + (opts.seed ?? 0)) * 0.12);
  // the dough
  ball(ctx, 0, 0, r, CANDY.cookie, { glossy: false, line: Math.max(1, r * 0.06) });
  // the icing, a wavy ring on top
  ctx.beginPath();
  for (let k = 0; k <= 20; k++) {
    const a = (k / 20) * TAU;
    const w = r * (0.84 + 0.06 * Math.sin(a * 5 + (opts.seed ?? 0)));
    const px = Math.cos(a) * w, py = Math.sin(a) * w;
    k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, 0, r, icing);
  ctx.fill();
  outline(ctx, icing, Math.max(0.8, r * 0.04));
  // sprinkles
  for (let k = 0; k < 8; k++) {
    const a = hash(k, 3) * TAU, d = r * (0.5 + 0.25 * hash(k, 7));
    sprinkle(ctx, Math.cos(a) * d, Math.sin(a) * d, r * 0.22, a * 3, SPRINKLES[k % SPRINKLES.length]);
  }
  // the hole
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, TAU);
  ctx.fillStyle = shade(CANDY.cookie, 0.35);
  ctx.fill();
  gloss(ctx, 0, 0, r, 0.55);
  // the face, on the top of the ring
  if (opts.face !== false && r > 8) {
    const s = r / 20;
    ctx.scale(s, s);
    eyes(ctx, 0, -11, 4.5, 2.4, t + (opts.seed ?? 0));
    if (opts.squish) smile(ctx, 0, 13, 3, true); else smile(ctx, 0, 14, 3.2);
  }
  ctx.restore();
}

/** A sprinkle tower: a candy-cane stalk with a sprinkle jar on top, aiming at angle a. */
export function drawTower(ctx, x, y, u, a = -Math.PI / 2, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  shadow(ctx, 0, 34, 26, 6, 0.25);
  // the stalk: white with red stripes
  ctx.beginPath();
  rrect(ctx, -9, -4, 18, 38, 4);
  ctx.fillStyle = litFill(ctx, 0, 14, 20, CANDY.cream);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = CANDY.cherry;
  for (let i = -2; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(-10, i * 10); ctx.lineTo(10, i * 10 - 8); ctx.lineTo(10, i * 10 - 3); ctx.lineTo(-10, i * 10 + 5);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  rrect(ctx, -9, -4, 18, 38, 4);
  outline(ctx, CANDY.cherry, 1.4);
  // the nozzle, turned toward the aim
  ctx.save();
  ctx.translate(0, -14);
  ctx.rotate(a + Math.PI / 2);
  ctx.beginPath();
  rrect(ctx, -5, -26, 10, 22, 4);
  ctx.fillStyle = litFill(ctx, 0, -15, 12, CANDY.mint);
  ctx.fill();
  outline(ctx, CANDY.mint, 1.3);
  ctx.restore();
  // the jar on top, full of sprinkles
  ball(ctx, 0, -14, 15, CANDY.sky, { line: 1.4 });
  ctx.save();
  ctx.beginPath(); ctx.arc(0, -14, 13, 0, TAU); ctx.clip();
  for (let i = 0; i < 12; i++) sprinkle(ctx, -9 + (i % 4) * 6, -18 + Math.floor(i / 4) * 6, 4, i * 1.3, SPRINKLES[i % SPRINKLES.length]);
  ctx.restore();
  gloss(ctx, 0, -14, 15, 0.6);
  eyes(ctx, 0, -12, 4, 2, t);
  ctx.restore();
}

/** The rolling pin that drops donuts, middle (x, y). */
function drawPin(ctx, x, y, u, t, dir) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 4 * u);
  ctx.scale(u, u);
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    rrect(ctx, sx * 44 - 6, -5, 12, 10, 4);
    ctx.fillStyle = litFill(ctx, sx * 44, 0, 8, CANDY.caramel);
    ctx.fill();
    outline(ctx, CANDY.caramel, 1.2);
  }
  oval(ctx, 0, 0, 38, 13, CANDY.peanut, { line: 1.5 });
  eyes(ctx, dir * 6, -2, 5, 2.4, t);
  smile(ctx, dir * 6, 5, 3);
  ctx.restore();
}

export function createScene() {
  let fx = [];
  let words = [];
  const S = {
    view: { k: 1, ox: 0, top: 0, W: 0, H: 0 },

    reset() { fx = []; words = []; },

    layout(W, H, pad = { top: 90, bottom: 20 }, ww = WW) {
      const k = Math.min((W - 8) / ww, (H - pad.top - pad.bottom) / HH);
      const ox = (W - ww * k) / 2;
      const top = H - pad.bottom - HH * k;
      S.view = { k, ox, top, W, H };
      return S.view;
    },

    /** Screen point to world point. */
    toWorld(px, py) {
      const v = S.view;
      return { x: (px - v.ox) / v.k, y: (py - v.top) / v.k };
    },

    onEvent(e) {
      if (e.type === 'pop') {
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * TAU, v = 60 + Math.random() * 140;
          fx.push({ type: 'bit', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, a, va: (Math.random() - 0.5) * 10, age: 0, life: 0.9, c: SPRINKLES[i % SPRINKLES.length] });
        }
        for (let i = 0; i < 4; i++) fx.push({ type: 'crumb', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80, age: 0, life: 0.8 });
        const word = e.combo >= 3 ? `${e.combo} in a row!` : e.combo === 2 ? 'Double pop!' : e.giant ? 'Big pop!' : ['Pop!', 'Yum!', 'Got it!'][Math.floor(Math.random() * 3)];
        say(e.x, e.y - 30, word, e.combo >= 2 ? CANDY.tangerine : CANDY.strawberry, e.combo >= 2 ? 1 : 0.85);
      } else if (e.type === 'squish') {
        say(e.x, e.y - 40, `${e.hp} more!`, CANDY.grape, 0.8);
      } else if (e.type === 'thud') {
        say(e.x, GROUND - 60, 'Thud!', CANDY.caramel, 0.9);
        fx.push({ type: 'splat', x: e.x, y: GROUND, age: 0, life: 1.2 });
        for (let i = 0; i < 6; i++) fx.push({ type: 'dust', x: e.x + (i - 2.5) * 8, y: GROUND - 4, vx: (i - 2.5) * 30, vy: -20 - Math.random() * 20, age: 0, life: 0.6 });
      } else if (e.type === 'split') {
        say(e.x, e.y - 30, 'Split!', CANDY.sky, 0.75);
      } else if (e.type === 'regrow') {
        // a little sparkle where it grew back is drawn from the patch itself
      } else if (e.type === 'done') {
        for (let i = 0; i < 50; i++) fx.push({ type: 'bit', x: Math.random() * WW, y: -10, vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 80, a: 0, va: (Math.random() - 0.5) * 8, age: -Math.random(), life: 4, c: SPRINKLES[i % SPRINKLES.length], slow: true });
      }
    },

    update(dt) {
      for (const p of fx) {
        p.age += dt;
        if (p.age < 0) continue;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.type === 'bit' || p.type === 'crumb') p.vy += (p.slow ? 20 : 300) * dt;
        if (p.va) p.a += p.va * dt;
      }
      fx = fx.filter((p) => p.age < p.life);
      for (const w of words) w.age += dt;
      words = words.filter((w) => w.age < 1.3);
    },

    draw(ctx, s, W, H, now, pad) {
      const t = now / 1000;
      const v = S.layout(W, H, pad, s.W);
      const { k } = v;
      const X = (x) => v.ox + x * k;
      const Y = (y) => v.top + y * k;
      const dark = s.level.dark;
      sky(ctx, W, H, t, dark);
      // the farm strip, out to the screen edges
      const gy = Y(GROUND);
      const g = ctx.createLinearGradient(0, gy, 0, H);
      g.addColorStop(0, EARTH.grass);
      g.addColorStop(0.25, EARTH.grassDark);
      g.addColorStop(1, mix(EARTH.soil, EARTH.grassDark, 0.3));
      ctx.fillStyle = g;
      ctx.fillRect(0, gy, W, H - gy);
      ctx.fillStyle = EARTH.grassLight;
      ctx.fillRect(0, gy, W, 3 * k);
      // the patches
      for (const p of s.patches) {
        const px = X(p.x);
        oval(ctx, px, gy + 10 * k, 34 * k, 9 * k, EARTH.soilLight, { glossy: false, line: 1 });
        if (p.squashed) {
          const grow = clamp01(1 - p.squashed / 7);
          // a glaze splat, fading as the crop grows back
          ctx.save();
          ctx.globalAlpha = 1 - grow;
          oval(ctx, px, gy + 8 * k, 30 * k, 8 * k, ICINGS[p.id % 4], { glossy: true, line: 1 });
          ctx.restore();
          if (grow > 0.3) drawCrop(ctx, cropOf(p.crop), px, gy + 10 * k, k * 1.3, 0.1 + 0.8 * (grow - 0.3) / 0.7, t, { phase: p.id });
        } else {
          drawCrop(ctx, cropOf(p.crop), px, gy + 10 * k, k * 1.3, 1, t, { phase: p.id });
        }
      }
      // the towers aim at their newest rocket
      for (const tw of s.towers) {
        const sh = [...s.shots].reverse().find((q) => q.tower === tw.id);
        const a = sh ? Math.atan2(sh.ty - (tw.y - 18), sh.tx - tw.x) : -Math.PI / 2 + Math.sin(t * 0.8 + tw.id) * 0.25;
        drawTower(ctx, X(tw.x), Y(tw.y), k, a, t + tw.id);
      }
      if (s.bomber) drawPin(ctx, X(s.bomber.x), Y(95), k, t, s.bomber.dir);
      // where each rocket is going, and its trail
      for (const sh of s.shots) {
        ctx.save();
        ctx.strokeStyle = rgba('#ffffff', 0.8);
        ctx.lineWidth = 2.5 * k;
        ctx.setLineDash([4 * k, 6 * k]);
        ctx.beginPath(); ctx.arc(X(sh.tx), Y(sh.ty), 12 * k, 0, TAU); ctx.stroke();
        ctx.restore();
        const tw = s.towers[sh.tower];
        for (let i = 1; i <= 5; i++) {
          const f = i / 6;
          const bx = sh.x - (sh.x - tw.x) * f * 0.35, by = sh.y - (sh.y - (tw.y - 18)) * f * 0.35;
          sprinkle(ctx, X(bx), Y(by), 6 * k * (1 - f * 0.5), i, SPRINKLES[i % SPRINKLES.length]);
        }
        ball(ctx, X(sh.x), Y(sh.y), 6 * k, CANDY.mint, { line: 1 });
      }
      // the donuts
      for (const d of s.donuts) {
        const ghost = s.level.ghost ? 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(d.t * 2 + d.phase)) : 1;
        if (dark) {
          const gl = ctx.createRadialGradient(X(d.x), Y(d.y), d.r * k * 0.5, X(d.x), Y(d.y), d.r * k * 2.2);
          gl.addColorStop(0, rgba(CANDY.vanilla, 0.6));
          gl.addColorStop(1, rgba(CANDY.vanilla, 0));
          ctx.fillStyle = gl;
          ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), d.r * k * 2.2, 0, TAU); ctx.fill();
        }
        // a faint dotted line to where it's falling, so it's easy to see which way it goes
        ctx.save();
        ctx.globalAlpha = ghost * (d.safe > 0 && Math.floor(t * 10) % 2 ? 0.6 : 1);
        drawDonut(ctx, X(d.x), Y(d.y), d.r * k, ICINGS[d.colour], t, { seed: d.id, squish: d.safe > 0 });
        ctx.restore();
      }
      // the sprinkle puffs
      for (const b of s.bursts) {
        const r = burstRadius(b) * k;
        if (r < 1) continue;
        const a = 1 - clamp01((b.t / b.life - 0.7) / 0.3);
        ctx.save();
        ctx.globalAlpha = a;
        const gr = ctx.createRadialGradient(X(b.x), Y(b.y), r * 0.2, X(b.x), Y(b.y), r);
        gr.addColorStop(0, rgba('#ffffff', 0.55));
        gr.addColorStop(0.8, rgba(CANDY.bubblegum, 0.3));
        gr.addColorStop(1, rgba(CANDY.bubblegum, 0));
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), r, 0, TAU); ctx.fill();
        const n = b.max > 40 ? 14 : 9;
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * TAU + b.t * 1.5 + b.x;
          const rr = r * (0.55 + 0.35 * hash(i, Math.round(b.x)));
          sprinkle(ctx, X(b.x) + Math.cos(ang) * rr, Y(b.y) + Math.sin(ang) * rr, 7 * k, ang * 2, SPRINKLES[i % SPRINKLES.length]);
        }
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
          ball(ctx, X(p.x), Y(p.y), 3.5 * k, CANDY.cookie, { glossy: false, line: 0.8 });
          ctx.restore();
        } else if (p.type === 'dust') {
          ctx.save();
          ctx.globalAlpha = a * 0.7;
          ball(ctx, X(p.x), Y(p.y), (3 + p.age * 10) * k, CANDY.cream, { glossy: false, line: 0 });
          ctx.restore();
        } else if (p.type === 'splat') {
          ctx.save();
          ctx.globalAlpha = a * 0.6;
          ctx.beginPath();
          ctx.ellipse(X(p.x), Y(p.y), (20 + p.age * 50) * k, (5 + p.age * 8) * k, 0, 0, TAU);
          ctx.strokeStyle = CANDY.cookie;
          ctx.lineWidth = 3 * k;
          ctx.stroke();
          ctx.restore();
        }
      }
      // pop-up words
      for (const w of words) {
        const a = w.age < 0.12 ? w.age / 0.12 : 1 - clamp01((w.age - 0.7) / 0.6);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `800 ${Math.round(Math.max(15, 30 * k * w.size))}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const x = Math.max(70, Math.min(W - 70, X(w.x)));
        const y = Y(w.y - w.age * 40);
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
    for (let i = 0; i < 3 && words.some((w) => w.age < 0.6 && Math.abs(w.x - x) < 90 && Math.abs(w.y - y) < 30); i++) y -= 32;
    words.push({ x, y, text, c, size, age: 0 });
  }
  return S;
}

function sky(ctx, W, H, t, dark) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (dark) {
    g.addColorStop(0, mix(CANDY.blackberry, CANDY.blueberry, 0.25));
    g.addColorStop(1, mix(CANDY.grape, CANDY.blackberry, 0.4));
  } else {
    g.addColorStop(0, CANDY.sky);
    g.addColorStop(0.7, mix(CANDY.sky, CANDY.cream, 0.6));
    g.addColorStop(1, CANDY.cream);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (dark) {
    for (let i = 0; i < 50; i++) {
      ctx.save();
      ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 1.5 + i * 2.1);
      sparkle(ctx, hash(i, 1) * W, hash(i, 2) * H * 0.7, 3 + hash(i, 3) * 3, 1.5, CANDY.cream);
      ctx.restore();
    }
    ball(ctx, W * 0.85, H * 0.14, 26, CANDY.vanilla, { line: 1.2 });
    return;
  }
  // soft clouds drifting by
  for (let i = 0; i < 5; i++) {
    const x = ((hash(i, 4) * W + t * (6 + i * 2)) % (W + 240)) - 120;
    const y = H * (0.08 + hash(i, 5) * 0.35);
    ctx.save();
    ctx.globalAlpha = 0.75;
    for (const [dx, dy, r] of [[-30, 6, 22], [0, 0, 30], [32, 6, 22]]) ball(ctx, x + dx, y + dy, r, '#ffffff', { glossy: false, line: 0 });
    ctx.restore();
  }
}
