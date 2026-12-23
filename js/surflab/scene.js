// Cream Surf: the drawing. A side view of a rolling whipped-cream wave with
// sprinkles, a gummy bear on a wafer surfboard, cherries to grab, bouncy
// bubbles and a giant cone at the finish. The camera follows the bear and
// zooms out when it flies high.
import * as R from './round.js';
import { CANDY, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, rrect, shadow, gloss, sparkle, hash } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2;
const SKIES = {
  day: [mix(CANDY.sky, '#ffffff', 0.15), mix(CANDY.sky, '#ffffff', 0.55), CANDY.cream],
  sunset: [mix(CANDY.grape, CANDY.blueberry, 0.3), CANDY.strawberry, CANDY.tangerine],
  night: [CANDY.blackberry, shade(CANDY.blueberry, 0.35), mix(CANDY.grape, CANDY.blackberry, 0.5)],
};

/** A cherry at (x, y), radius r; glow for night. */
export function drawCherry(ctx, x, y, r, t, glow = false) {
  if (glow) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    g.addColorStop(0, 'rgba(255,90,95,0.55)');
    g.addColorStop(1, 'rgba(255,90,95,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 3, 0, TAU); ctx.fill();
  }
  const sway = Math.sin(t * 3 + x * 0.01) * r * 0.15;
  ctx.strokeStyle = '#3f9a45';
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - r * 0.8); ctx.quadraticCurveTo(x + r * 0.2 + sway, y - r * 1.7, x + r * 0.7 + sway, y - r * 1.9); ctx.stroke();
  ball(ctx, x, y, r, CANDY.cherry, { line: Math.max(0.8, r * 0.12) });
}

/** A gummy bear on a wafer board, tipped to angle a; crouch 0..1. */
export function drawSurfer(ctx, x, y, u, a, crouch, t, happy = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  // The wafer board.
  rrect(ctx, -u * 1.05, -u * 0.12, u * 2.1, u * 0.24, u * 0.12);
  ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, u * 0.07);
  ctx.strokeStyle = shade(CANDY.cookie, 0.25); ctx.lineWidth = u * 0.04;
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) { ctx.moveTo(i * u * 0.28, -u * 0.1); ctx.lineTo(i * u * 0.28, u * 0.1); }
  ctx.stroke();
  // The bear: squashes down when pressing.
  const sq = 1 - crouch * 0.25;
  const by = -u * 0.12;
  const c = CANDY.strawberry;
  ctx.save();
  ctx.translate(0, by);
  ctx.scale(1 + crouch * 0.12, sq);
  // Legs and body.
  for (const lx of [-0.28, 0.28]) oval(ctx, lx * u, -u * 0.12, u * 0.16, u * 0.14, c, { glossy: false, line: u * 0.06 });
  oval(ctx, 0, -u * 0.48, u * 0.36, u * 0.4, c, { line: u * 0.07 });
  // Arms out for balance.
  const wave = Math.sin(t * 5) * 0.2;
  for (const s of [-1, 1]) oval(ctx, s * u * 0.42, -u * 0.62, u * 0.2, u * 0.11, c, { glossy: false, rot: s * (0.5 + wave), line: u * 0.06 });
  // Head and ears.
  for (const s of [-1, 1]) ball(ctx, s * u * 0.26, -u * 1.22, u * 0.13, c, { glossy: false, line: u * 0.06 });
  ball(ctx, 0, -u * 1.0, u * 0.34, c, { line: u * 0.07 });
  oval(ctx, u * 0.08, -u * 0.9, u * 0.14, u * 0.1, mix(c, '#ffffff', 0.35), { glossy: false, line: u * 0.04 });
  eyes(ctx, u * 0.06, -u * 1.05, u * 0.12, u * 0.07, t);
  ctx.strokeStyle = CANDY.chocolate; ctx.lineWidth = u * 0.045; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(u * 0.08, -u * 0.92, u * (happy ? 0.09 : 0.06), 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/** The finish: a giant ice cream cone stuck in the cream. */
function drawCone(ctx, x, y, u, t) {
  ctx.beginPath();
  ctx.moveTo(x - u * 0.9, y - u * 3); ctx.lineTo(x + u * 0.9, y - u * 3); ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, u * 0.1);
  ctx.save(); ctx.clip();
  ctx.strokeStyle = shade(CANDY.cookie, 0.25); ctx.lineWidth = u * 0.06;
  ctx.beginPath();
  for (let i = -4; i <= 4; i++) { ctx.moveTo(x + i * u * 0.4, y - u * 3); ctx.lineTo(x + i * u * 0.4 + u * 2, y); ctx.moveTo(x + i * u * 0.4, y - u * 3); ctx.lineTo(x + i * u * 0.4 - u * 2, y); }
  ctx.stroke();
  ctx.restore();
  ball(ctx, x - u * 0.4, y - u * 3.2, u * 0.65, CANDY.strawberry, { line: u * 0.1 });
  ball(ctx, x + u * 0.4, y - u * 3.25, u * 0.65, CANDY.mint, { line: u * 0.1 });
  ball(ctx, x, y - u * 3.9, u * 0.7, CANDY.vanilla, { line: u * 0.1 });
  ball(ctx, x, y - u * 4.65, u * 0.22, CANDY.cherry, { line: u * 0.06 });
  sparkle(ctx, x + u * 0.8, y - u * 4.4, u * 0.3, t);
}

export function createScene() {
  let t = 0;
  let cam = null;
  let zoom = 1;
  let puffs = [];   // cream splashes
  let pops = [];    // cherry "+1"s
  let stars = null; // night-sky stars (screen space)

  return {
    reset() { cam = null; puffs = []; pops = []; zoom = 1; },
    update(dt) {
      t += dt;
      for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 600 * dt; }
      puffs = puffs.filter((p) => p.t < 0.7);
      for (const p of pops) p.t += dt;
      pops = pops.filter((p) => p.t < 0.9);
    },
    onEvent(e) {
      if (e.type === 'smooth' || e.type === 'bumpy' || e.type === 'bounce') {
        for (let i = 0; i < (e.type === 'bumpy' ? 10 : 6); i++) puffs.push({ x: e.x, y: e.y, vx: (Math.random() - 0.3) * 260, vy: 120 + Math.random() * 220, t: 0 });
      }
      if (e.type === 'cherry') pops.push({ x: e.x, y: e.y, t: 0 });
    },
    draw(ctx, s, W, H, _now, pad = { top: 84, bottom: 24 }) {
      const L = s.level, me = s.me;
      const sky = SKIES[L.sky ?? 'day'];
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, sky[0]); bg.addColorStop(0.6, sky[1]); bg.addColorStop(1, sky[2]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      if (L.sky === 'night') {
        stars ??= Array.from({ length: 70 }, (_, i) => [hash(i, 1), hash(i, 2) * 0.7, 0.5 + hash(i, 3)]);
        ctx.fillStyle = '#ffffff';
        for (const [sx, sy, r] of stars) { ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + sx * 30); ctx.beginPath(); ctx.arc(sx * W, sy * H, r, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      } else {
        // A big soft sun.
        const sx = W * 0.8, sy = H * 0.22;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 90);
        g.addColorStop(0, 'rgba(255,248,214,0.95)'); g.addColorStop(0.5, 'rgba(255,216,74,0.55)'); g.addColorStop(1, 'rgba(255,216,74,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 90, 0, TAU); ctx.fill();
      }
      // Camera: the bear a third of the way across; zoom out to keep it in view.
      const base = Math.max(0.6, Math.min(1, W / 1100));
      const ground = H - pad.bottom - Math.max(90, H * 0.24);
      const room = ground - pad.top - 70;
      const want = base * Math.min(1, room / Math.max(1, me.y + 140));
      zoom += (want - zoom) * 0.08;
      const k = zoom;
      cam ??= me.x;
      cam += (me.x - cam) * 0.25;
      const sx = (x) => W * 0.32 + (x - cam) * k;
      const sy = (y) => ground - y * k;
      const x0 = cam - (W * 0.32) / k - 40, x1 = cam + (W * 0.68) / k + 40;
      // Far cream hills (parallax).
      ctx.fillStyle = rgbaMix(sky[2], 0.55);
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let px = 0; px <= W + 20; px += 20) ctx.lineTo(px, ground - 60 - 40 * Math.sin((px + cam * 0.2 * k) / 140));
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      // The cream wave.
      ctx.beginPath();
      ctx.moveTo(sx(x0), H + 10);
      for (let x = x0; x <= x1; x += 12 / k) ctx.lineTo(sx(x), sy(R.height(L, x)));
      ctx.lineTo(sx(x1), H + 10);
      ctx.closePath();
      const cream = ctx.createLinearGradient(0, ground - L.amp * k, 0, H);
      cream.addColorStop(0, '#ffffff');
      cream.addColorStop(1, L.jelly ? mix(CANDY.bubblegum, '#ffffff', 0.35) : CANDY.cream);
      ctx.fillStyle = cream;
      ctx.fill();
      outline(ctx, CANDY.vanilla, 3);
      // Swirls in the cream, and sprinkles.
      ctx.strokeStyle = rgbaMix(CANDY.vanilla, 0.9); ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let row = 1; row <= 2; row++) {
        ctx.beginPath();
        for (let x = x0; x <= x1; x += 14 / k) {
          const y = sy(R.height(L, x)) + row * 26 + Math.sin(x / 60 + row) * 6;
          if (x === x0) ctx.moveTo(sx(x), y); else ctx.lineTo(sx(x), y);
        }
        ctx.stroke();
      }
      const step = 70;
      for (let x = Math.floor(x0 / step) * step; x <= x1; x += step) {
        const h = hash(x, 7);
        const px = sx(x + h * 50), py = sy(R.height(L, x + h * 50)) + 10 + hash(x, 9) * 50;
        ctx.save(); ctx.translate(px, py); ctx.rotate(h * TAU);
        ctx.fillStyle = SPRINKLES[Math.floor(hash(x, 3) * SPRINKLES.length)];
        rrect(ctx, -5 * k - 2, -1.5, 10 * k + 4, 3, 1.5); ctx.fill();
        ctx.restore();
      }
      // The finish cone.
      if (L.length > x0 && L.length < x1 + 200) drawCone(ctx, sx(L.length), sy(R.height(L, L.length)) + 30 * k, 60 * k, t);
      // Bubbles.
      for (const b of s.bubbles) {
        if (b.popped || b.x < x0 || b.x > x1) continue;
        const bx = sx(b.x), by = sy(b.y + Math.sin(t * 2 + b.id) * 4), r = R.BUBBLE_R * k;
        ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU);
        ctx.fillStyle = 'rgba(255,159,210,0.35)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,111,156,0.8)'; ctx.lineWidth = 2; ctx.stroke();
        gloss(ctx, bx, by, r, 0.9);
      }
      // Cherries.
      for (const c of s.cherries) {
        if (c.got || c.x < x0 || c.x > x1) continue;
        drawCherry(ctx, sx(c.x), sy(c.y), Math.max(6, 13 * k), t, L.sky === 'night');
      }
      // The bear's shadow on the cream, and the bear.
      const hy = R.height(L, me.x);
      const up = Math.max(0, me.y - hy);
      shadow(ctx, sx(me.x), sy(hy) + 4, Math.max(8, 40 * k * (1 - Math.min(0.7, up / 600))), 7 * k, 0.18);
      const a = me.ground ? Math.atan(R.slope(L, me.x)) : Math.atan2(me.vy, me.vx) * 0.7;
      drawSurfer(ctx, sx(me.x), sy(me.y), 34 * k, -a, me.hold ? 1 : 0, t, s.phase === 'done');
      // Splashes and cherry pops.
      for (const p of puffs) {
        ctx.globalAlpha = Math.max(0, 1 - p.t / 0.7);
        ball(ctx, sx(p.x), sy(p.y), Math.max(2, 8 * k), '#ffffff', { glossy: false, line: 1 });
      }
      ctx.globalAlpha = 1;
      for (const p of pops) {
        const f = p.t / 0.9;
        ctx.globalAlpha = 1 - f;
        sparkle(ctx, sx(p.x), sy(p.y) - f * 30, 10 + f * 8, t, CANDY.lemon);
        ctx.font = '800 20px "Baloo 2", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = CANDY.berryRed;
        ctx.fillText('+1', sx(p.x), sy(p.y) - 24 - f * 40);
      }
      ctx.globalAlpha = 1;
    },
  };
}

/** A palette colour, see-through. */
function rgbaMix(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
