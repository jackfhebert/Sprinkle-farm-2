// Gust Glider: drawing. A cotton-candy evening sky over the farm, with the
// Cotton Candy Tornado swirling up from the grass: a pink and sky-blue fluffy
// funnel with a cheeky face, getting wider as it goes up. You fly a little
// striped candy-wrapper glider with a gummy bear pilot. The crops it tossed
// up float down on little fluff parachutes (or up on balloons). Puffy gust
// clouds show which way they blow; drippy clouds drip blueberry drops.
// Strange levels: the sky flipping over, a diamond kite on a string held
// by a gummy bear, and you as the tornado putting crops back in the field.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, shadow, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import * as R from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---- Little drawings ------------------------------------------------------------------------------------------

/** A candy crop, middle at (x, y), about r across. */
export function drawCrop(ctx, x, y, r, kind, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  const k = r / 10;
  ctx.scale(k, k);
  ctx.rotate(Math.sin(t * 2) * 0.15);
  switch (kind) {
    case 'lolly':
      ctx.fillStyle = EARTH.leaf; ctx.fillRect(-1, 2, 2, 9);
      ball(ctx, 0, -2, 7, CANDY.bubblegum, { line: 1 });
      ball(ctx, 0, -2, 3.5, CANDY.lemon, { glossy: false, line: 0.6 });
      break;
    case 'gumdrop':
      ctx.beginPath(); ctx.moveTo(-8, 7); ctx.quadraticCurveTo(-8, -9, 0, -9); ctx.quadraticCurveTo(8, -9, 8, 7); ctx.closePath();
      ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, shade(CANDY.mint, 0.35), 1);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-5 + (i % 3) * 4, -4 + Math.floor(i / 3) * 5, 1.4, 1.4); }
      break;
    case 'corn':
      ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(7, -7); ctx.lineTo(0, 9); ctx.closePath();
      ctx.fillStyle = CANDY.lemon; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = CANDY.tangerine; ctx.fillRect(-8, -2, 16, 5);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-8, -8, 16, 5);
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(7, -7); ctx.lineTo(0, 9); ctx.closePath(); outline(ctx, shade(CANDY.tangerine, 0.3), 1);
      break;
    case 'berry':
      ctx.beginPath(); ctx.moveTo(0, 9); ctx.bezierCurveTo(-11, 0, -7, -8, 0, -6); ctx.bezierCurveTo(7, -8, 11, 0, 0, 9);
      ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.berryRed, 1);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = CANDY.lemon; ctx.fillRect(-4 + (i % 3) * 3.5, -2 + Math.floor(i / 3) * 4, 1.2, 1.4); }
      oval(ctx, -2.5, -7, 3, 1.5, EARTH.leaf, { glossy: false, line: 0.5, rot: -0.4 });
      oval(ctx, 2.5, -7, 3, 1.5, EARTH.leaf, { glossy: false, line: 0.5, rot: 0.4 });
      break;
    default:   // a candy carrot
      ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(5, -5); ctx.lineTo(0, 10); ctx.closePath();
      ctx.fillStyle = CANDY.tangerine; ctx.fill(); outline(ctx, shade(CANDY.tangerine, 0.35), 1);
      for (const a of [-0.5, 0, 0.5]) oval(ctx, Math.sin(a) * 4, -8, 1.8, 4, EARTH.leaf, { glossy: false, line: 0.5, rot: a });
  }
  ctx.restore();
}

/** The glider, middle at (x, y), heading a, u px a spot. Always right way up for its heading. */
export function drawGlider(ctx, x, y, a, u, opts = {}) {
  const k = u / 26;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  if (Math.cos(a) < 0) ctx.scale(1, -1);
  ctx.scale(k, k);
  const soggy = opts.soggy ? 0.5 : 0;
  // the wing: a striped candy wrapper folded into a glider
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-22, -14); ctx.lineTo(-14, 0); ctx.lineTo(-22, 12); ctx.closePath();
  ctx.fillStyle = mix(CANDY.sky, CANDY.blueberry, soggy); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 4;
  for (let i = -30; i < 30; i += 10) { ctx.beginPath(); ctx.moveTo(i, -16); ctx.lineTo(i + 10, 16); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-22, -14); ctx.lineTo(-14, 0); ctx.lineTo(-22, 12); ctx.closePath();
  outline(ctx, shade(CANDY.blueberry, 0.25), 1.6);
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, 0); ctx.strokeStyle = shade(CANDY.blueberry, 0.2); ctx.lineWidth = 1.2; ctx.stroke();
  // the gummy bear pilot
  ball(ctx, -2, -9, 2.6, CANDY.lemon, { glossy: false, line: 0.8 });
  ball(ctx, 4, -9, 2.6, CANDY.lemon, { glossy: false, line: 0.8 });
  ball(ctx, 1, -5, 5.5, CANDY.lemon, { line: 1 });
  ball(ctx, 3.5, -6, 0.9, CANDY.licorice, { glossy: false, line: 0 });
  ctx.beginPath(); ctx.arc(4, -4, 1.4, 0.2, Math.PI - 0.2); ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 0.8; ctx.stroke();
  // a scarf flapping behind
  ctx.beginPath(); ctx.moveTo(-2, -2); ctx.quadraticCurveTo(-8, -4 + Math.sin((opts.t ?? 0) * 12) * 2, -13, -2 + Math.sin((opts.t ?? 0) * 12 + 1) * 3);
  ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

/** The Cotton Candy Tornado: a fluffy funnel from the grass up, with a face. */
export function drawTwister(ctx, X, Y, x, u, t, opts = {}) {
  const yg = R.GROUND, top = opts.top ?? 0.6;
  const n = 14;
  ctx.save();
  // fluffy puffs swirling round, back ones first (dimmer), then the front
  for (const front of [false, true]) {
    for (let i = 0; i <= n; i++) {
      const yy = yg - ((yg - top) * i) / n;
      const hw = R.funnelHalf(yy) * (opts.scale ?? 1);
      const sway = Math.sin(t * 2 + i * 0.5) * 0.25 * (i / n);
      for (let j = 0; j < 6; j++) {
        const ang = t * 3 + (j * TAU) / 6 + i * 0.7;
        if ((Math.sin(ang) > 0) !== front) continue;
        const px = X(x + sway + Math.cos(ang) * hw * 0.75);
        const py = Y(yy) + Math.sin(ang) * hw * u * 0.18;
        ctx.globalAlpha = front ? 0.5 : 0.3;
        ctx.beginPath(); ctx.arc(px, py, (hw * 0.42 + 0.12) * u, 0, TAU);
        ctx.fillStyle = (i + j) % 2 ? CANDY.bubblegum : mix(CANDY.sky, '#ffffff', 0.25);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  // a cheeky face, halfway up
  const fy = yg - (yg - top) * 0.55, fx = x + Math.sin(t * 2 + n * 0.28) * 0.12;
  const fs = u / 26;
  ctx.save();
  ctx.translate(X(fx), Y(fy));
  if (opts.flipY) ctx.scale(1, -1);
  ctx.scale(fs, fs);
  eyes(ctx, 0, -4, 9, 4.5, t, false);
  smile(ctx, 0, 6, 6, true);
  ctx.restore();
  ctx.restore();
}

function drawCloud(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const [dx, dy, rr] of [[0, 0, 1], [0.8, 0.2, 0.75], [-0.8, 0.25, 0.7], [0.35, -0.45, 0.7], [-0.4, -0.35, 0.6]]) {
    ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r * 0.7, 0, TAU); ctx.fillStyle = color; ctx.fill();
  }
  ctx.restore();
}

function drawKite(ctx, x, y, u, t) {
  const k = u / 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.3 + Math.sin(t * 2) * 0.1);
  ctx.scale(k, k);
  // tail
  ctx.beginPath(); ctx.moveTo(0, 22);
  for (let i = 1; i <= 5; i++) ctx.lineTo(Math.sin(t * 4 + i) * 6, 22 + i * 9);
  ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1.2; ctx.stroke();
  for (let i = 1; i <= 4; i++) ball(ctx, Math.sin(t * 4 + i) * 6, 22 + i * 9, 2.6, SPRINKLES[i % 5], { glossy: false, line: 0.6 });
  const pts = [[0, -24], [16, 0], [0, 22], [-16, 0]];
  const cols = [CANDY.strawberry, CANDY.lemon, CANDY.sky, CANDY.mint];
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...pts[i]); ctx.lineTo(...pts[(i + 1) % 4]); ctx.closePath();
    ctx.fillStyle = cols[i]; ctx.fill();
  }
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath();
  outline(ctx, shade(CANDY.strawberry, 0.35), 1.6);
  eyes(ctx, 0, -4, 5, 2.4, t, false);
  smile(ctx, 0, 4, 3.5);
  ctx.restore();
}

// ---- The scene ---------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let flipK = 1;
  let view = { u: 50, ox: 0, oy: 0 };
  const scene = {
    get view() { return view; },
    toWorld(px, py) { return { x: (px - view.ox) / view.u, y: (py - view.oy) / view.u }; },
    reset() { fx = []; flipK = 1; },
    onEvent(e) {
      const add = (o) => fx.push({ life: 1, max: 1, ...o });
      const say = (text, color, x = e.x, y = e.y - 0.8) => add({ kind: 'text', x, y, text, color, life: 1, max: 1 });
      if (e.type === 'grab') { say(`+${1}`, CANDY.berryRed); for (let i = 0; i < 6; i++) add({ kind: 'spark', x: e.x, y: e.y, vx: Math.cos(i) * 1.8, vy: Math.sin(i) * 1.8, color: SPRINKLES[i % 6], life: 0.5, max: 0.5 }); }
      if (e.type === 'miss') say(e.up ? 'Bye bye!' : 'Plop!', shade(EARTH.grassDark, 0.2), e.x, e.up ? 0.6 : e.y - 0.6);
      if (e.type === 'drip') say('Soggy!', CANDY.blueberry);
      if (e.type === 'spun') say('Wheee!', CANDY.strawberry);
      if (e.type === 'plant') { say('Planted!', EARTH.leafDark, e.x, e.y - 1); }
      if (e.type === 'suck') add({ kind: 'spark', x: e.x, y: e.y, vx: 0, vy: -2, color: CANDY.bubblegum, life: 0.4, max: 0.4 });
    },
    update(dt) {
      for (const p of fx) { p.life -= dt; if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; } }
      fx = fx.filter((p) => p.life > 0);
      this._dt = dt;
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      // Topsy-Turvy: ease the sky over
      const want = s.flipped ? -1 : 1;
      flipK += (want - flipK) * Math.min(1, (this._dt ?? 0.016) * 5);
      if (Math.abs(want - flipK) < 0.001) flipK = want;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const avail = Math.max(60, H - top - bottom);
      const u = Math.max(14, Math.min(W / R.W, avail / R.H));
      const ox = (W - R.W * u) / 2, oy = top + (avail - R.H * u) / 2;
      view = { u, ox, oy };
      const X = (x) => ox + x * u, Y = (y) => oy + y * u;
      const cy = oy + (R.H / 2) * u;
      const sy = (py) => cy + (py - cy) * flipK;   // where something lands on screen, for upright text
      ctx.save();
      ctx.translate(0, cy); ctx.scale(1, flipK || 0.001); ctx.translate(0, -cy);
      drawSky(ctx, W, H, Y(R.GROUND), u, t, oy);
      // fields and grass
      drawGround(ctx, W, H, X, Y, u, s, t);
      // gust clouds and drippy clouds
      for (const g of L.gusts ?? []) {
        drawCloud(ctx, X(g.x), Y(g.y), g.r * u, '#ffffff', 0.75);
        ctx.save();
        ctx.strokeStyle = rgba(CANDY.sky, 0.9); ctx.lineWidth = Math.max(2, u * 0.08); ctx.lineCap = 'round';
        const ang = Math.atan2(g.wy, g.wx);
        for (let i = -1; i <= 1; i++) {
          const ph = ((t * 0.8 + i * 0.33) % 1) - 0.5;
          const cx2 = X(g.x) + Math.cos(ang) * ph * g.r * u * 1.2 - Math.sin(ang) * i * u * 0.35;
          const cy2 = Y(g.y) + Math.sin(ang) * ph * g.r * u * 1.2 + Math.cos(ang) * i * u * 0.35;
          ctx.beginPath(); ctx.moveTo(cx2 - Math.cos(ang) * u * 0.3, cy2 - Math.sin(ang) * u * 0.3); ctx.lineTo(cx2 + Math.cos(ang) * u * 0.3, cy2 + Math.sin(ang) * u * 0.3); ctx.stroke();
        }
        ctx.restore();
      }
      for (const d of s.drips) {
        for (const dx of [0, -R.W, R.W]) {
          const x = d.x + dx;
          if (x < -2 || x > R.W + 2) continue;
          for (let i = 0; i < 3; i++) {
            const k = (t * 0.9 + i / 3 + d.x) % 1;
            ctx.beginPath(); ctx.arc(X(x + (i - 1) * 0.35), Y(d.y + 0.4 + k * 1.4), u * 0.07, 0, TAU);
            ctx.fillStyle = rgba(CANDY.blueberry, 1 - k); ctx.fill();
          }
          drawCloud(ctx, X(x), Y(d.y), d.r * u, mix(CANDY.grape, '#ffffff', 0.35));
          ctx.save(); ctx.translate(X(x), Y(d.y)); ctx.scale(u / 60, u / 60);
          eyes(ctx, 0, -2, 8, 3, t, true); smile(ctx, 0, 7, 4);
          ctx.restore();
        }
      }
      // the tornadoes
      for (const q of s.twisters) {
        for (const dx of L.twister ? [0] : [0, -R.W, R.W]) {
          const x = q.x + dx;
          if (x < -3 || x > R.W + 3) continue;
          shadow(ctx, X(x), Y(R.GROUND), u * 1.1, u * 0.22, 0.2);
          drawTwister(ctx, X, Y, x, u, t + q.id, { top: L.twister ? 3.5 : 0.6, scale: L.twister ? 0.9 : 1, flipY: flipK < 0 });
        }
      }
      // You're the Twister: what it's carrying spins round inside
      if (L.twister) {
        const q = s.twisters[0];
        s.carry.forEach((c, i) => {
          const a = t * 4 + (i * TAU) / Math.max(1, s.carry.length);
          drawCrop(ctx, X(q.x + Math.cos(a) * 0.6), Y(6.2 + Math.sin(a) * 0.3 - i * 0.6), u * 0.42, c.kind, t);
        });
      }
      // crops
      for (const c of s.crops) {
        if (c.lying) { drawCrop(ctx, X(c.x), Y(c.y), u * 0.42, c.kind, 0); continue; }
        if (L.rise) {
          ctx.beginPath(); ctx.moveTo(X(c.x), Y(c.y - 0.2)); ctx.lineTo(X(c.x + 0.05), Y(c.y - 0.75)); ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1; ctx.stroke();
          ball(ctx, X(c.x + 0.05), Y(c.y - 1.0), u * 0.28, SPRINKLES[c.id % 5], { line: 1 });
        } else {
          // a little fluff parachute
          ctx.beginPath(); ctx.moveTo(X(c.x - 0.38), Y(c.y - 0.65)); ctx.lineTo(X(c.x), Y(c.y - 0.2)); ctx.lineTo(X(c.x + 0.38), Y(c.y - 0.65));
          ctx.strokeStyle = rgba(CANDY.licorice, 0.5); ctx.lineWidth = 1; ctx.stroke();
          oval(ctx, X(c.x), Y(c.y - 0.72), u * 0.45, u * 0.24, CANDY.bubblegum, { line: 1 });
        }
        drawCrop(ctx, X(c.x), Y(c.y), u * 0.42, c.kind, t + c.id);
      }
      // the glider, or the kite
      if (L.kite) {
        const k = s.kite;
        ctx.beginPath(); ctx.moveTo(X(k.ax), Y(R.GROUND - 0.7)); ctx.quadraticCurveTo(X((k.ax + k.x) / 2 + 0.3), Y((R.GROUND + k.y) / 2 + 0.4), X(k.x), Y(k.y));
        ctx.strokeStyle = rgba(CANDY.licorice, 0.7); ctx.lineWidth = 1.2; ctx.stroke();
        drawKite(ctx, X(k.x), Y(k.y), u, t);
        // the gummy bear holding the string
        ctx.save(); ctx.translate(X(k.ax), Y(R.GROUND)); ctx.scale(u / 28, u / 28);
        oval(ctx, 0, -10, 8, 10, CANDY.lemon);
        ball(ctx, -5, -27, 3, CANDY.lemon, { glossy: false, line: 0.8 }); ball(ctx, 5, -27, 3, CANDY.lemon, { glossy: false, line: 0.8 });
        ball(ctx, 0, -22, 7, CANDY.lemon);
        eyes(ctx, 0, -23, 3, 1.4, t, false); smile(ctx, 0, -19, 2.4, true);
        ctx.restore();
      } else if (!L.twister) {
        const g = s.glider;
        for (const dx of [0, -R.W, R.W]) {
          const x = g.x + dx;
          if (x < -1 || x > R.W + 1) continue;
          if (g.grace > 0 && Math.floor(g.grace * 6) % 2) ctx.globalAlpha = 0.6;
          drawGlider(ctx, X(x), Y(g.y), g.a, u, { soggy: g.soggy > 0, t });
          ctx.globalAlpha = 1;
        }
      }
      // sparks
      for (const p of fx) {
        if (p.kind !== 'spark') continue;
        ctx.globalAlpha = clamp01(p.life / p.max);
        ctx.fillStyle = p.color; ctx.fillRect(X(p.x) - u * 0.05, Y(p.y) - u * 0.05, u * 0.1, u * 0.1);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // text the right way up, wherever the sky is
      for (const p of fx) {
        if (p.kind !== 'text') continue;
        const k = clamp01(p.life / p.max);
        ctx.save();
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.font = `800 ${Math.round(u * 0.5)}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const yy = sy(Y(p.y)) - (1 - k) * u * 0.6;
        ctx.lineWidth = Math.max(2, u * 0.1); ctx.strokeStyle = '#ffffff'; ctx.strokeText(p.text, X(p.x), yy);
        ctx.fillStyle = p.color; ctx.fillText(p.text, X(p.x), yy);
        ctx.restore();
      }
    },
  };
  return scene;
}

function drawSky(ctx, W, H, yg, u, t, oy) {
  const g = ctx.createLinearGradient(0, oy, 0, yg);
  g.addColorStop(0, mix(CANDY.grape, CANDY.sky, 0.45));
  g.addColorStop(0.6, mix(CANDY.bubblegum, CANDY.cream, 0.5));
  g.addColorStop(1, CANDY.vanilla);
  ctx.fillStyle = g;
  ctx.fillRect(0, -H, W, H * 3);
  for (let i = 0; i < 5; i++) {
    const x = ((hash(i, 1) * W + t * 6 * (0.5 + hash(i, 2))) % (W + 160)) - 80;
    drawCloud(ctx, x, oy + u * (0.8 + hash(i, 3) * 3), u * (0.6 + hash(i, 4) * 0.5), '#ffffff', 0.55);
  }
  // soft far hills
  ctx.beginPath();
  ctx.moveTo(0, yg);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, yg - u * (0.6 + 0.35 * Math.sin(x / (u * 2.3)) + 0.2 * Math.sin(x / (u * 0.9))));
  ctx.lineTo(W, yg);
  ctx.closePath();
  ctx.fillStyle = mix(EARTH.grassLight, CANDY.grape, 0.25); ctx.fill();
}

function drawGround(ctx, W, H, X, Y, u, s, t) {
  const yg = Y(R.GROUND);
  ctx.fillStyle = EARTH.grass;
  ctx.fillRect(0, yg, W, H * 2);
  ctx.fillStyle = EARTH.grassLight;
  ctx.fillRect(0, yg, W, u * 0.12);
  ctx.strokeStyle = EARTH.grassDark; ctx.lineWidth = Math.max(1, u * 0.04); ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = hash(i, 5) * W, y = yg + u * (0.25 + hash(i, 6) * 0.6);
    ctx.beginPath(); ctx.moveTo(x - u * 0.08, y); ctx.lineTo(x, y - u * 0.15); ctx.lineTo(x + u * 0.08, y); ctx.stroke();
  }
  // You're the Twister: the field, with holes to fill
  if (s.holes) {
    oval(ctx, X((R.FIELD.x0 + R.FIELD.x1) / 2), yg + u * 0.35, (R.FIELD.x1 - R.FIELD.x0) / 2 * u + u * 0.3, u * 0.3, EARTH.soil, { glossy: false, line: 1.2 });
    for (const h of s.holes) {
      if (h.crop) {
        ctx.fillStyle = EARTH.leaf; ctx.fillRect(X(h.x) - 1, yg - u * 0.2, 2, u * 0.4);
        drawCrop(ctx, X(h.x), yg - u * 0.35, u * 0.42, h.crop, t * 0.3 + h.x);
      } else {
        ctx.beginPath(); ctx.ellipse(X(h.x), yg + u * 0.25, u * 0.25, u * 0.1, 0, 0, TAU); ctx.fillStyle = EARTH.soilDark; ctx.fill();
      }
    }
  }
}
