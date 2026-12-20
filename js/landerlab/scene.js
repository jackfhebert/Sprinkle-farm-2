// Star Lander: drawing. A soft candy night over a marshmallow moon: lilac
// sky, twinkly stars, the farm's own little green planet up in a corner.
// The rocket is a strawberry gumdrop with a happy face in its window, two
// licorice legs and a soft tangerine flame. Landing pads are wafer biscuits
// on candy-stripe legs; each holds a fallen star (lemon, with a smile). The
// home pad is mint with a little flag. Space rocks are puffy rock candy with
// sleepy smiles. The strange levels: a chocolate cave roof, wobbly grape
// jelly ground, the whole moon drawn upside down, and the dark side (only a
// soft circle round the rocket is lit, and the stars still twinkle).
// When the rocket is slow enough to land, its feet glow mint.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, SPRINKLES } from '../art/palette.js';
import { ball, outline, mix, shade, sparkle, rrect, shadow, gloss, litFill } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { W as WW, H as HH, ROCKET, groundAt, roofAt, softEnough, allGot } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function starPath(ctx, x, y, r, k = 0.5) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * k : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** A fallen star with a smile, middle (x, y), radius r px. */
export function drawStar(ctx, x, y, r, t = 0, opts = {}) {
  ctx.save();
  // a soft glow behind it
  const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.9);
  g.addColorStop(0, rgba(CANDY.vanilla, 0.55));
  g.addColorStop(1, rgba(CANDY.vanilla, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.9, 0, TAU);
  ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.5) * 0.12);
  starPath(ctx, 0, 0, r, 0.52);
  ctx.fillStyle = litFill(ctx, 0, 0, r, CANDY.lemon);
  ctx.fill();
  outline(ctx, CANDY.lemon, Math.max(1.2, r * 0.08));
  gloss(ctx, 0, 0, r * 0.7, 0.6);
  if (opts.face !== false && r > 9) {
    const s = r / 18;
    ctx.scale(s, s);
    eyes(ctx, 0, 0, 5, 2, t);
    smile(ctx, 0, 6.5, 3);
  }
  ctx.restore();
}

/** The gumdrop rocket, middle (x, y), u px per world unit. opts: puff, side, soft, tilt, t, alpha. */
export function drawLander(ctx, x, y, u, opts = {}) {
  const t = opts.t ?? 0;
  const body = CANDY.strawberry;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.rotate(opts.tilt ?? 0);
  ctx.scale(u, u);
  // the flame, under it
  if (opts.puff) {
    const fl = 14 + Math.sin(t * 30) * 3;
    ctx.beginPath();
    ctx.moveTo(-6, 10); ctx.quadraticCurveTo(0, 10 + fl * 1.4, 6, 10); ctx.closePath();
    ctx.fillStyle = CANDY.tangerine; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-3.5, 10); ctx.quadraticCurveTo(0, 10 + fl * 0.8, 3.5, 10); ctx.closePath();
    ctx.fillStyle = CANDY.lemon; ctx.fill();
  }
  // side puffs, out the side away from where it's going
  if (opts.side) {
    const sx = -opts.side * 16;
    for (let i = 0; i < 3; i++) ball(ctx, sx - opts.side * i * 5, 2 + Math.sin(t * 20 + i) * 1.5, 3.5 - i * 0.8, CANDY.cream, { glossy: false, line: 0 });
  }
  // licorice legs, feet glowing mint when it's slow enough to land
  ctx.strokeStyle = CANDY.licorice;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 7, 6); ctx.lineTo(d * 13, 15);
    ctx.stroke();
  }
  for (const d of [-1, 1]) {
    ctx.beginPath();
    rrect(ctx, d * 13 - 4, 14, 8, 3, 1.5);
    ctx.fillStyle = opts.soft ? CANDY.mint : CANDY.licorice;
    ctx.fill();
  }
  // the gumdrop body: a dome with a sugary bottom edge
  ctx.beginPath();
  ctx.moveTo(-14, 9);
  ctx.bezierCurveTo(-15, -8, -8, -17, 0, -17);
  ctx.bezierCurveTo(8, -17, 15, -8, 14, 9);
  ctx.quadraticCurveTo(0, 12, -14, 9);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, -2, 16, body);
  ctx.fill();
  outline(ctx, body, 1.4);
  gloss(ctx, -1, -4, 12, 0.7);
  // sugar sparkles on it
  ctx.fillStyle = rgba('#ffffff', 0.7);
  for (const [dx, dy] of [[-8, 2], [7, -9], [9, 4], [-4, -12]]) { ctx.beginPath(); ctx.arc(dx, dy, 0.9, 0, TAU); ctx.fill(); }
  // the window, with a happy face
  ball(ctx, 0, -4, 7, CANDY.sky, { glossy: true, line: 1.2 });
  eyes(ctx, 0, -5, 2.3, 1.2, t);
  smile(ctx, 0, -1.4, 1.8);
  ctx.restore();
}

/** A puffy rock-candy space rock with a sleepy smile, radius r px. */
function drawRock(ctx, x, y, r, t) {
  const c = mix(CANDY.grape, CANDY.cream, 0.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * TAU, rr = r * (0.9 + 0.1 * Math.sin(i * 2.7));
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, 0, r, c);
  ctx.fill();
  outline(ctx, c, 1.4);
  ctx.fillStyle = rgba(shade(c, 0.2), 0.5);
  for (const [dx, dy, s] of [[-0.45, -0.35, 0.18], [0.4, 0.3, 0.14], [0.35, -0.45, 0.1]]) { ctx.beginPath(); ctx.arc(dx * r, dy * r, s * r, 0, TAU); ctx.fill(); }
  const s = r / 20;
  ctx.scale(s, s);
  eyes(ctx, 0, 2, 6, 2, t, true);
  smile(ctx, 0, 8, 3);
  ctx.restore();
}

export function createScene() {
  let fx = [];
  let words = [];
  const S = {
    view: { k: 1, ox: 0, top: 0, base: 0, W: 0, H: 0 },

    reset() { fx = []; words = []; },

    layout(W, H, pad = { top: 90, bottom: 20 }, ww = WW) {
      const k = Math.min((W - 16) / ww, (H - pad.top - pad.bottom) / HH);
      const ox = (W - ww * k) / 2;
      const top = pad.top + (H - pad.top - pad.bottom - HH * k) / 2;
      S.view = { k, ox, top, base: top + HH * k, W, H };
      return S.view;
    },

    onEvent(e, s) {
      if (e.type === 'star') {
        for (let i = 0; i < 12; i++) {
          const a = Math.random() * TAU, v = 60 + Math.random() * 120;
          fx.push({ type: 'bit', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 40, a, va: (Math.random() - 0.5) * 10, age: 0, life: 0.9, c: SPRINKLES[i % SPRINKLES.length] });
        }
        for (let i = 0; i < 5; i++) fx.push({ type: 'glint', x: e.x + (Math.random() - 0.5) * 50, y: e.y + (Math.random() - 0.5) * 40, age: -Math.random() * 0.2, life: 0.7 });
        say(e.x, e.y + 34, e.left ? 'Got it!' : 'All aboard! Fly home!', CANDY.tangerine, e.left ? 0.9 : 0.8);
      } else if (e.type === 'bonk') {
        say(e.x, e.y + 34, 'Bonk!', CANDY.sky, 0.9);
        for (let i = 0; i < 6; i++) fx.push({ type: 'dust', x: e.x + (Math.random() - 0.5) * 30, y: e.y - ROCKET.hh, vx: (Math.random() - 0.5) * 60, vy: 20 + Math.random() * 30, age: 0, life: 0.6 });
      } else if (e.type === 'boing') {
        say(e.x, e.y + 50, 'Boing!', CANDY.grape, 0.8);
        fx.push({ type: 'wobble', x: e.x, y: e.y, age: 0, life: 0.5 });
      } else if (e.type === 'land' || e.type === 'liftoff') {
        for (let i = 0; i < 6; i++) fx.push({ type: 'dust', x: e.x + (i - 2.5) * 7, y: e.y - ROCKET.hh, vx: (i - 2.5) * 18, vy: 10 + Math.random() * 15, age: 0, life: 0.5 });
      } else if (e.type === 'done') {
        for (let i = 0; i < 50; i++) fx.push({ type: 'bit', x: Math.random() * s.w, y: HH + 20, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 80, a: 0, va: (Math.random() - 0.5) * 8, age: -Math.random(), life: 4, c: SPRINKLES[i % SPRINKLES.length], slow: true });
      }
    },

    update(dt) {
      for (const p of fx) {
        p.age += dt;
        if (p.age < 0) continue;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.type === 'bit') p.vy -= (p.slow ? 30 : 300) * dt;
        if (p.va) p.a += p.va * dt;
      }
      fx = fx.filter((p) => p.age < p.life);
      for (const w of words) w.age += dt;
      words = words.filter((w) => w.age < 1.3);
    },

    draw(ctx, s, W, H, now, pad) {
      const t = now / 1000;
      const v = S.layout(W, H, pad, s.w);
      const { k } = v;
      const flip = !!s.level.flip;
      const X = (x) => v.ox + x * k;
      // world y to screen y; upside down, the moon hangs from the top
      const Y = (y) => (flip ? v.top + y * k : v.base - y * k);
      sky(ctx, W, H, t, k, v, flip);
      // everything in the world is drawn the right way up, then turned over
      ctx.save();
      if (flip) { ctx.translate(0, v.top + v.base); ctx.scale(1, -1); }
      const Yw = (y) => v.base - y * k;
      // the field's edges: soft glowing posts the rocket bumps against
      ctx.fillStyle = rgba(CANDY.cream, 0.18);
      ctx.fillRect(X(0) - 3, v.top, 3, v.base - v.top);
      ctx.fillRect(X(s.w), v.top, 3, v.base - v.top);
      if (s.roof) caveRoof(ctx, s, X, Yw, k, v);
      for (const p of s.pads) if (p.move) floatingPad(ctx, p, X, Yw, k, t, s);
      ground(ctx, s, X, Yw, k, v, t);
      for (const p of s.pads) if (!p.move) padOnGround(ctx, p, X, Yw, k, t, s);
      for (const f of s.floats) if (!f.got) drawStar(ctx, X(f.x), Yw(f.h + Math.sin(t * 2 + f.x) * 4), 13 * k, t + f.x);
      for (const r of s.rocks) drawRock(ctx, X(r.x), Yw(r.h), r.r * k, t);
      // the rocket (see-through blinking just after a bonk)
      const r = s.rocket;
      const blink = r.safe > 0 && Math.floor(t * 8) % 2 === 0;
      const gy = Math.max(groundAt(s, r.x), ...s.pads.filter((p) => Math.abs(p.x - r.x) < p.w / 2 && p.h < r.y).map((p) => p.h));
      shadow(ctx, X(r.x), Yw(gy) + 2, 14 * k * (0.5 + 0.5 * clamp01(1 - (r.y - gy) / 200)), 3 * k, 0.18);
      drawLander(ctx, X(r.x), Yw(r.y), k * 0.95, {
        t, puff: !r.on && r.puff, side: r.on ? 0 : r.side, alpha: blink ? 0.5 : 1,
        soft: !r.on && r.y - gy < 90 && softEnough(s), tilt: r.on ? 0 : Math.max(-0.3, Math.min(0.3, r.vx / 400)),
      });
      // bits
      for (const p of fx) {
        if (p.age < 0) continue;
        const a = 1 - p.age / p.life;
        if (p.type === 'bit') {
          ctx.save();
          ctx.globalAlpha = Math.min(1, a * 2);
          ctx.translate(X(p.x), Yw(p.y));
          ctx.rotate(p.a);
          ctx.fillStyle = p.c;
          ctx.beginPath();
          rrect(ctx, -5 * k, -1.6 * k, 10 * k, 3.2 * k, 1.6 * k);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'glint') {
          ctx.save();
          ctx.globalAlpha = a;
          sparkle(ctx, X(p.x), Yw(p.y), 8 * k, t, '#ffffff');
          ctx.restore();
        } else if (p.type === 'dust') {
          ctx.save();
          ctx.globalAlpha = a * 0.7;
          ball(ctx, X(p.x), Yw(p.y), (3 + p.age * 10) * k, CANDY.cream, { glossy: false, line: 0 });
          ctx.restore();
        } else if (p.type === 'wobble') {
          ctx.save();
          ctx.globalAlpha = a * 0.6;
          ctx.beginPath();
          ctx.ellipse(X(p.x), Yw(p.y), (16 + p.age * 60) * k, (4 + p.age * 10) * k, 0, 0, TAU);
          ctx.strokeStyle = CANDY.grape;
          ctx.lineWidth = 3 * k;
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
      if (s.level.dark) darkness(ctx, s, X, Y, k, v, t);
      // pop-up words, always the right way up
      for (const w of words) {
        const a = w.age < 0.12 ? w.age / 0.12 : 1 - clamp01((w.age - 0.7) / 0.6);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `800 ${Math.round(Math.max(15, 30 * k * w.size))}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const x = Math.max(80, Math.min(W - 80, X(w.x)));
        const y = Y(w.y + w.age * 40);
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

// ---- The moon ----------------------------------------------------------------------------------------------

function sky(ctx, W, H, t, k, v, flip) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(CANDY.blackberry, CANDY.blueberry, 0.35));
  g.addColorStop(0.6, mix(CANDY.grape, CANDY.blueberry, 0.35));
  g.addColorStop(1, mix(CANDY.grape, CANDY.bubblegum, 0.45));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // twinkly far stars (fixed spots, gently twinkling)
  for (let i = 0; i < 60; i++) {
    const x = (i * 137.5) % W, y = (i * 71.9) % (H * 0.9);
    const a = 0.35 + 0.35 * Math.sin(t * 1.3 + i * 1.7);
    ctx.fillStyle = rgba(CANDY.cream, a);
    ctx.beginPath();
    ctx.arc(x, y, i % 7 === 0 ? 1.8 : 1.1, 0, TAU);
    ctx.fill();
  }
  // the farm's little green planet, up in a corner
  const px = W - Math.max(60, 70 * k), py = flip ? v.base - 50 * k : v.top + 50 * k;
  ball(ctx, px, py, 26 * k, CANDY.lime, { line: 1.4 });
  ctx.fillStyle = rgba(CANDY.mint, 0.8);
  ctx.beginPath(); ctx.arc(px - 7 * k, py + 4 * k, 9 * k, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 9 * k, py - 7 * k, 6 * k, 0, TAU); ctx.fill();
}

function ground(ctx, s, X, Yw, k, v, t) {
  const jelly = !!s.level.jelly;
  const c = jelly ? mix(CANDY.grape, CANDY.bubblegum, 0.25) : mix(CANDY.cream, CANDY.grape, 0.22);
  // the moon runs on past the field's edges, out to the screen's
  ctx.beginPath();
  ctx.moveTo(-10, v.base + 400);
  ctx.lineTo(-10, Yw(groundAt(s, 0)));
  for (let x = 0; x <= s.w; x += 6) {
    const wob = jelly ? Math.sin(x / 30 + t * 3) * 1.6 : 0;
    ctx.lineTo(X(x), Yw(groundAt(s, x) + wob));
  }
  ctx.lineTo(v.W + 10, Yw(groundAt(s, s.w)));
  ctx.lineTo(v.W + 10, v.base + 400);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, Yw(200), 0, v.base);
  g.addColorStop(0, mix(c, '#ffffff', 0.25));
  g.addColorStop(1, shade(c, 0.12));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, c, 2);
  if (jelly) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = rgba('#ffffff', 0.25);
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(X((i * 61) % s.w), Yw(groundAt(s, (i * 61) % s.w) - 14 - (i % 3) * 8), (3 + (i % 3)) * k, 0, TAU); ctx.fill(); }
    ctx.restore();
    return;
  }
  // craters (little dents) and a sprinkle or two
  for (let i = 0; i < 9; i++) {
    const x = ((i * 89 + 30) % (s.w - 40)) + 20, h = groundAt(s, x) - 10 - (i % 3) * 7;
    if (h < 6) continue;
    ctx.beginPath();
    ctx.ellipse(X(x), Yw(h), (7 + (i % 3) * 3) * k, (2.5 + (i % 2)) * k, 0, 0, TAU);
    ctx.fillStyle = rgba(shade(c, 0.25), 0.4);
    ctx.fill();
  }
  for (let i = 0; i < 8; i++) {
    const x = ((i * 113 + 50) % (s.w - 40)) + 20, h = groundAt(s, x) - 20 - (i % 4) * 6;
    if (h < 6) continue;
    ctx.save();
    ctx.translate(X(x), Yw(h));
    ctx.rotate(i * 0.9);
    ctx.fillStyle = SPRINKLES[i % SPRINKLES.length];
    ctx.beginPath();
    rrect(ctx, -4 * k, -1.2 * k, 8 * k, 2.4 * k, 1.2 * k);
    ctx.fill();
    ctx.restore();
  }
}

function padTop(ctx, p, X, Yw, k, t, s) {
  const x = X(p.x - p.w / 2), y = Yw(p.h), w = p.w * k, h = 9 * k;
  const ready = p.home && allGot(s);
  const c = p.home ? CANDY.mint : CANDY.cookie;
  ctx.beginPath();
  rrect(ctx, x, y - h, w, h, h * 0.4);
  ctx.fillStyle = litFill(ctx, x + w / 2, y - h / 2, w * 0.5, c);
  ctx.fill();
  outline(ctx, c, 1.5);
  // wafer lines
  ctx.strokeStyle = rgba(shade(c, 0.3), 0.55);
  ctx.lineWidth = 1;
  for (let gx = x + 8 * k; gx < x + w - 4; gx += 10 * k) { ctx.beginPath(); ctx.moveTo(gx, y - h + 2); ctx.lineTo(gx, y - 2); ctx.stroke(); }
  if (p.home) {
    // the home flag (waving when every star is aboard)
    const fx = x + w - 8 * k, fy = y - h;
    ctx.strokeStyle = CANDY.chocolate;
    ctx.lineWidth = 2 * k;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 30 * k); ctx.stroke();
    const wave = ready ? Math.sin(t * 6) * 3 * k : 0;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 30 * k);
    ctx.quadraticCurveTo(fx - 9 * k, fy - 27 * k + wave, fx - 18 * k, fy - 25 * k);
    ctx.lineTo(fx, fy - 20 * k);
    ctx.closePath();
    ctx.fillStyle = ready ? CANDY.strawberry : mix(CANDY.strawberry, CANDY.cream, 0.4);
    ctx.fill();
    outline(ctx, CANDY.strawberry, 1);
    if (ready) {
      // a soft glow so you know where home is
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.2 * Math.sin(t * 3);
      ctx.beginPath();
      ctx.ellipse(X(p.x), y - h / 2, w * 0.7, 14 * k, 0, 0, TAU);
      ctx.strokeStyle = CANDY.mint;
      ctx.lineWidth = 3 * k;
      ctx.stroke();
      ctx.restore();
    }
  }
  if (p.star) drawStar(ctx, X(p.x), y - h - 16 * k + Math.sin(t * 2 + p.id) * 2 * k, 14 * k, t + p.id);
}

function padOnGround(ctx, p, X, Yw, k, t, s) {
  padTop(ctx, p, X, Yw, k, t, s);
}

function floatingPad(ctx, p, X, Yw, k, t, s) {
  // a floating cookie platform: two little candy-stripe thrusters underneath
  const y = Yw(p.h);
  for (const d of [-0.3, 0.3]) {
    const x = X(p.x + d * p.w);
    ctx.beginPath();
    rrect(ctx, x - 4 * k, y, 8 * k, 9 * k, 2 * k);
    ctx.fillStyle = CANDY.bubblegum;
    ctx.fill();
    outline(ctx, CANDY.bubblegum, 1);
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 9 + d * 10);
    ball(ctx, x, y + 12 * k, 3 * k, CANDY.cream, { glossy: false, line: 0 });
    ctx.restore();
  }
  padTop(ctx, p, X, Yw, k, t, s);
}

function caveRoof(ctx, s, X, Yw, k, v) {
  const c = CANDY.chocolate;
  ctx.beginPath();
  ctx.moveTo(-10, v.top - 400);
  ctx.lineTo(-10, Yw(roofAt(s, 0)));
  for (let x = 0; x <= s.w; x += 6) ctx.lineTo(X(x), Yw(roofAt(s, x) + Math.sin(x / 23) * 2));
  ctx.lineTo(v.W + 10, Yw(roofAt(s, s.w)));
  ctx.lineTo(v.W + 10, v.top - 400);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, v.top, 0, Yw(240));
  g.addColorStop(0, shade(c, 0.2));
  g.addColorStop(1, c);
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, c, 2);
  // chocolate drips
  for (let i = 0; i < 12; i++) {
    const x = ((i * 71 + 20) % (s.w - 20)) + 10, h = roofAt(s, x);
    ctx.beginPath();
    ctx.ellipse(X(x), Yw(h - 4), 3 * k, 6 * k, 0, 0, TAU);
    ctx.fillStyle = c;
    ctx.fill();
  }
}

function darkness(ctx, s, X, Y, k, v, t) {
  const r = s.rocket;
  const cx = X(r.x), cy = Y(r.y);
  const g = ctx.createRadialGradient(cx, cy, 70 * k, cx, cy, 170 * k);
  g.addColorStop(0, rgba(CANDY.blackberry, 0));
  g.addColorStop(1, rgba(CANDY.blackberry, 0.9));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, v.W, v.H);
  // the stars still twinkle in the dark, and home glows
  for (const p of s.pads) {
    if (p.star) { ctx.save(); ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 3 + p.id); sparkle(ctx, X(p.x), Y(p.h + 26), 9 * k, t, CANDY.lemon); ctx.restore(); }
    if (p.home) { ctx.save(); ctx.globalAlpha = 0.5; sparkle(ctx, X(p.x), Y(p.h + 12), 7 * k, t, CANDY.mint); ctx.restore(); }
  }
  for (const f of s.floats) if (!f.got) { ctx.save(); ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 3 + f.x); sparkle(ctx, X(f.x), Y(f.h), 9 * k, t, CANDY.lemon); ctx.restore(); }
}
