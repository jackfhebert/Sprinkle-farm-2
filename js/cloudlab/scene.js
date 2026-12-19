// Cloud Hop: drawing. A tall column of sky, pale blue down by the farm and
// deep twilight blue with stars up high, with soft cloud banks down both
// sides. Fluffy clouds to bounce on (mint wobbly ones, pink puffs, ones with
// a candy spring, grey rain clouds, ones with a baby whale that spouts), a
// little pink gummy bear that squashes and stretches as it bounces, crops
// dangling from balloons, and at the very top a big cloud with the Sky
// Whale floating over it. Strange levels: upside down, clouds that fade in
// as you get near, the whole sky turned sideways, and your own cloud.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { drawCrop } from '../glidelab/scene.js';
import * as R from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---- Little drawings ------------------------------------------------------------------------------------------

/** The Sky Whale, middle at (x, y), about size across. Drawn the right way up for "up". */
export function drawWhale(ctx, x, y, size, t, opts = {}) {
  const k = size / 120;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.2) * size * 0.03);
  ctx.scale(k, k);
  const body = CANDY.blueberry, belly = mix(CANDY.sky, '#ffffff', 0.45);
  // tail
  ctx.save(); ctx.translate(52, -6); ctx.rotate(Math.sin(t * 1.6) * 0.2);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -6, 26, -22); ctx.quadraticCurveTo(22, -4, 30, 4); ctx.quadraticCurveTo(14, 4, 0, 8); ctx.closePath();
  ctx.fillStyle = body; ctx.fill(); outline(ctx, shade(body, 0.3), 2);
  ctx.restore();
  // body
  ctx.beginPath(); ctx.ellipse(0, 0, 60, 34, 0, 0, TAU); ctx.fillStyle = body; ctx.fill(); outline(ctx, shade(body, 0.3), 2.2);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 60, 34, 0, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.ellipse(-6, 26, 52, 18, 0, 0, TAU); ctx.fillStyle = belly; ctx.fill();
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 14, 12); ctx.lineTo(-38 + i * 14, 30); ctx.strokeStyle = rgba(CANDY.sky, 0.6); ctx.lineWidth = 2; ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(-22, -16, 16, 7, -0.3, 0, TAU); ctx.fillStyle = rgba('#ffffff', 0.35); ctx.fill();
  // flipper
  oval(ctx, 8, 18, 14, 6, shade(body, 0.1), { glossy: false, rot: 0.6, line: 1.2 });
  // face
  if (opts.happy) {
    ctx.beginPath(); ctx.arc(-32, -6, 5, Math.PI + 0.3, -0.3); ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2.4; ctx.stroke();
  } else eyes(ctx, -32, -6, 0.01, 5, t, false);
  smile(ctx, -40, 10, 8, !!opts.happy);
  ball(ctx, -26, 6, 4, CANDY.bubblegum, { glossy: false, line: 0 });
  // spout
  const sp = 0.6 + 0.4 * Math.sin(t * 3);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.35;
    ctx.beginPath(); ctx.arc(-4 + Math.cos(a) * 22 * sp, -34 + Math.sin(a) * 24 * sp, 4, 0, TAU);
    ctx.fillStyle = rgba(CANDY.sky, 0.85); ctx.fill();
  }
  ctx.beginPath(); ctx.moveTo(-4, -34); ctx.lineTo(-4, -34 - 20 * sp); ctx.strokeStyle = rgba(CANDY.sky, 0.85); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

/** The gummy bear, feet at (x, y), squashed by sq (negative = stretched). */
export function drawBear(ctx, x, y, u, sq = 0, t = 0, opts = {}) {
  const k = u / 30;
  const c = opts.color ?? CANDY.strawberry;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * (1 + sq * 0.35), k * (1 - sq * 0.35));
  const up = opts.armsUp ? 1 : 0;
  oval(ctx, -5, -2, 4, 3, shade(c, 0.12), { glossy: false, line: 1 });
  oval(ctx, 5, -2, 4, 3, shade(c, 0.12), { glossy: false, line: 1 });
  oval(ctx, -9, -12 - up * 6, 3, 5.5, c, { glossy: false, line: 1, rot: 0.5 - up * 1.2 });
  oval(ctx, 9, -12 - up * 6, 3, 5.5, c, { glossy: false, line: 1, rot: -0.5 + up * 1.2 });
  oval(ctx, 0, -10, 8, 9, c, { line: 1.2 });
  ball(ctx, -6, -27, 3.4, c, { glossy: false, line: 1 });
  ball(ctx, 6, -27, 3.4, c, { glossy: false, line: 1 });
  ball(ctx, 0, -22, 8, c, { line: 1.2 });
  eyes(ctx, 0, -23, 3.2, 1.7, t, false);
  smile(ctx, 0, -19, 2.8, true);
  ctx.restore();
}

function puffPath(ctx, x, y, w, h) {
  ctx.beginPath();
  const n = Math.max(3, Math.round((w / h) * 1.6));
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + (w * (i + 0.5)) / n;
    const py = y - h * (0.35 + 0.25 * Math.sin(i * 2.1));
    ctx.moveTo(px + h * 0.55, py);
    ctx.arc(px, py, h * 0.55, 0, TAU);
  }
  ctx.moveTo(x + w / 2, y - h * 0.1);
  ctx.ellipse(x, y - h * 0.1, w / 2, h * 0.45, 0, 0, TAU);
}
/** A soft cloud: a darker underside, the puff, and a bit of shine top-left. */
function puff(ctx, x, y, w, h, color) {
  puffPath(ctx, x, y + h * 0.14, w, h);
  ctx.fillStyle = shade(color, 0.16); ctx.fill();
  puffPath(ctx, x, y, w, h);
  ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.ellipse(x - w * 0.22, y - h * 0.55, w * 0.14, h * 0.18, -0.3, 0, TAU);
  ctx.fillStyle = rgba('#ffffff', 0.7); ctx.fill();
}

/** A cloud to bounce on, its top at (x, y), w wide (px). */
export function drawHopCloud(ctx, x, y, w, u, kind, t, opts = {}) {
  const h = u * 0.55;
  const cy = y + h * 0.55;
  const col = { puff: '#ffffff', move: mix(CANDY.mint, '#ffffff', 0.55), pop: mix(CANDY.bubblegum, '#ffffff', 0.35), spring: '#ffffff', rain: mix(CANDY.grape, '#ffffff', 0.55), spout: '#ffffff', you: mix(CANDY.lemon, '#ffffff', 0.4) }[kind] ?? '#ffffff';
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  puff(ctx, x, cy, w, h, col);
  if (kind === 'rain') {
    for (let i = 0; i < 4; i++) {
      const k = (t * 1.2 + i / 4) % 1;
      ctx.beginPath(); ctx.arc(x - w * 0.3 + (w * 0.6 * i) / 3, cy + h * 0.5 + k * u * 0.9, u * 0.06, 0, TAU);
      ctx.fillStyle = rgba(CANDY.blueberry, (1 - k) * (opts.alpha ?? 1)); ctx.fill();
    }
  }
  if (kind === 'move') {
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + sx * (w / 2 + u * 0.1), cy - h * 0.2); ctx.lineTo(x + sx * (w / 2 + u * 0.3), cy); ctx.lineTo(x + sx * (w / 2 + u * 0.1), cy + h * 0.2);
      ctx.strokeStyle = shade(CANDY.mint, 0.2); ctx.lineWidth = Math.max(1.5, u * 0.06); ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  if (kind === 'spring') {
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) ctx.lineTo(x + (i % 2 ? 1 : -1) * u * 0.22, y - (i / 8) * u * 0.45);
    ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = Math.max(1.5, u * 0.07); ctx.stroke();
    oval(ctx, x, y - u * 0.47, u * 0.28, u * 0.08, CANDY.cherry, { glossy: false, line: 1 });
  }
  if (kind === 'spout') {
    // a baby whale napping on the cloud, spouting now and then
    ctx.save(); ctx.translate(x + w * 0.25, y + u * 0.05);
    drawWhale(ctx, 0, -u * 0.3, u * 1.3, t, { happy: true });
    ctx.restore();
    if (opts.spouting) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - u * 1.4);
      ctx.strokeStyle = rgba(CANDY.sky, 0.8); ctx.lineWidth = u * 0.22; ctx.lineCap = 'round'; ctx.stroke();
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (i - 2) * u * 0.18, y - u * 1.4 - Math.abs(i - 2) * -u * 0.1, u * 0.12, 0, TAU); ctx.fillStyle = rgba(CANDY.sky, 0.8); ctx.fill(); }
    }
  }
  ctx.restore();
}

// ---- The scene ---------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let squash = 0;
  let view = { u: 50, mode: 'up', ox: 0, oy: 0 };
  const scene = {
    get view() { return view; },
    /** Screen to world x (across the sky), for steering with the pointer. */
    toWorld(px, py) {
      const x = view.mode === 'side' ? (py - view.oy) / view.u : (px - view.ox) / view.u;
      return { x };
    },
    reset() { fx = []; squash = 0; },
    onEvent(e) {
      const add = (o) => fx.push({ life: 1, max: 1, ...o });
      const say = (text, color, x = e.x, alt = e.alt + 1) => add({ kind: 'text', x, alt, text, color });
      if (e.type === 'bounce' || e.type === 'spring' || e.type === 'spout') squash = e.type === 'bounce' ? 0.7 : 1;
      if (e.type === 'spring') say('Boing!', CANDY.cherry);
      if (e.type === 'spout') say('Whoosh!', CANDY.blueberry);
      if (e.type === 'pop') for (let i = 0; i < 8; i++) add({ kind: 'bit', x: e.x, alt: e.alt, vx: Math.cos(i * 0.8) * 2, va: Math.sin(i * 0.8) * 2, life: 0.5, max: 0.5, color: CANDY.bubblegum });
      if (e.type === 'grab') { say('Got it!', CANDY.berryRed, e.x, e.alt + 0.6); for (let i = 0; i < 6; i++) add({ kind: 'bit', x: e.x, alt: e.alt, vx: Math.cos(i) * 1.8, va: Math.sin(i) * 1.8, life: 0.5, max: 0.5, color: SPRINKLES[i % 6] }); }
      if (e.type === 'splash') say('Splash!', CANDY.blueberry, e.x, e.alt + 0.6);
      if (e.type === 'fall') say('Whoops!', CANDY.grape, e.x, e.alt + 1.5);
      if (e.type === 'top') { say('Pat pat!', CANDY.strawberry, e.x, e.alt + 2.5); for (let i = 0; i < 5; i++) add({ kind: 'heart', x: e.x + (i - 2) * 0.6, alt: e.alt + 2, vx: (i - 2) * 0.2, va: 1.2, life: 1.6, max: 1.6 }); }
    },
    update(dt) {
      squash *= Math.exp(-8 * dt);
      for (const p of fx) { p.life -= dt; if (p.vx != null) { p.x += p.vx * dt; p.alt += p.va * dt; } }
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const mode = L.side ? 'side' : L.flip ? 'down' : 'up';
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const availH = Math.max(60, H - top - bottom), availW = W - 16;
      // the column: W across and VIEW along (turned round for Sideways Sky)
      const across = R.W, along = R.VIEW;
      const u = mode === 'side' ? Math.max(12, Math.min(availW / along, availH / across)) : Math.max(12, Math.min(availW / across, availH / along));
      const cw = (mode === 'side' ? along : across) * u, ch = (mode === 'side' ? across : along) * u;
      const ox = (W - cw) / 2, oy = top + (availH - ch) / 2;
      view = { u, mode, ox, oy };
      // backdrop: the sky beyond the column, with soft cloud banks
      const hi = clamp01(s.cam / Math.max(1, s.top.alt - R.VIEW));
      ctx.fillStyle = mix(mix(CANDY.sky, '#ffffff', 0.3), CANDY.blackberry, hi * 0.55);
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 10; i++) {
        const side = i % 2 ? 1 : -1;
        const bx = side < 0 ? ox - u * (0.6 + hash(i, 1) * 1.5) : ox + cw + u * (0.6 + hash(i, 1) * 1.5);
        const by = top + ((hash(i, 2) * availH + (mode === 'side' ? 0 : s.cam * u * 0.3)) % availH);
        ctx.beginPath(); ctx.arc(bx, by, u * (1 + hash(i, 3)), 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      }
      ctx.restore();
      // The world, drawn x right and up up, then turned to suit the level.
      ctx.save();
      if (mode === 'up') ctx.translate(ox, oy + ch);
      else if (mode === 'down') { ctx.translate(ox, oy); ctx.scale(1, -1); }
      else { ctx.translate(ox, oy); ctx.transform(0, 1, -1, 0, 0, 0); ctx.scale(1, 1); }
      // (in the frame: x across, y = -(alt - cam) * u, so up is negative)
      const FX = (x) => x * u, FY = (alt) => -(alt - s.cam) * u;
      ctx.beginPath(); ctx.rect(0, -along * u, across * u, along * u); ctx.clip();
      drawSky(ctx, u, s, FY, across * u, along * u, t);
      // the farm at the bottom
      if (s.cam < 2) {
        ctx.fillStyle = EARTH.grass; ctx.fillRect(0, FY(0), across * u, u * 3);
        ctx.fillStyle = EARTH.grassLight; ctx.fillRect(0, FY(0), across * u, u * 0.12);
        // a haystack to bounce off
        oval(ctx, FX(R.W / 2), FY(0) + u * 0.05, u * 1.3, u * 0.45, CANDY.vanilla, { line: 1.2 });
      }
      /** Draw at x, and again across the edge if near it. */
      const each = (x, r, f) => { for (const dx of [0, -R.W, R.W]) { const xx = x + dx; if (xx > -r && xx < R.W + r) f(FX(xx)); } };
      const visible = (alt) => alt > s.cam - 1.5 && alt < s.cam + along + 1.5;
      // the top: a big cloud and the whale
      if (visible(s.top.alt)) {
        ctx.save();
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(FX((i + 0.5) * (R.W / 9)), FY(s.top.alt) + u * 0.45, u * 0.75, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); }
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, FY(s.top.alt) + u * 0.4, across * u, u * 1.2);
        ctx.restore();
        drawWhale(ctx, FX(R.W / 2 + Math.sin(t * 0.4) * 1.5), FY(s.top.alt + 2.6), u * 4.2, t, { happy: s.phase !== 'play' });
      }
      // clouds
      const b = s.bear;
      for (const c of s.clouds) {
        if (!visible(c.alt)) continue;
        if (s.t < c.gone) continue;
        const cx = R.cloudX(c, s.t);
        let alpha = 1;
        if (L.peek) alpha = clamp01((L.peek + 0.8 - Math.hypot(R.dxWrap(b.x, cx) * 0.6, c.alt - b.alt)) / 0.8);
        if (alpha <= 0.01) continue;
        each(cx, c.w, (px) => drawHopCloud(ctx, px, FY(c.alt), c.w * u, u, c.kind, t + c.ph, { alpha, spouting: c.kind === 'spout' && R.spoutOn(c, s.t) }));
      }
      if (s.you) each(s.you.x, s.you.w, (px) => drawHopCloud(ctx, px, FY(s.you.alt), s.you.w * u, u, 'you', t));
      // crops on balloons
      for (const c of s.crops) {
        if (!visible(c.alt)) continue;
        each(c.x, 1, (px) => {
          ctx.beginPath(); ctx.moveTo(px, FY(c.alt) - u * 0.2); ctx.lineTo(px + u * 0.05, FY(c.alt + 1)); ctx.strokeStyle = rgba(CANDY.licorice, 0.5); ctx.lineWidth = 1; ctx.stroke();
          ball(ctx, px + u * 0.05, FY(c.alt + 1.2), u * 0.3, SPRINKLES[c.id % 5], { line: 1 });
          drawCrop(ctx, px, FY(c.alt), u * 0.42, c.kind, t + c.id);
        });
      }
      // the bear
      const sq = squash - Math.min(0.5, Math.max(0, b.vy) / 30);
      each(b.x, 1, (px) => drawBear(ctx, px, FY(b.alt), u, sq, t, { armsUp: b.vy > 4 }));
      // bits and hearts
      for (const p of fx) {
        const k = clamp01(p.life / p.max);
        if (p.kind === 'bit') { ctx.globalAlpha = k; ctx.fillStyle = p.color; ctx.fillRect(FX(p.x) - u * 0.05, FY(p.alt) - u * 0.05, u * 0.1, u * 0.1); ctx.globalAlpha = 1; }
        if (p.kind === 'heart') { ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5); heart(ctx, FX(p.x), FY(p.alt), u * 0.22); ctx.restore(); }
      }
      ctx.restore();
      // words, the right way up wherever the frame is turned
      const toScreen = (x, alt) => {
        const fx = FX(x), fy = FY(alt);
        if (mode === 'up') return [ox + fx, oy + ch + fy];
        if (mode === 'down') return [ox + fx, oy - fy];
        return [ox - fy, oy + fx];
      };
      for (const p of fx) {
        if (p.kind !== 'text') continue;
        const k = clamp01(p.life / p.max);
        const [sx, sy] = toScreen(p.x, p.alt);
        ctx.save();
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.font = `800 ${Math.round(u * 0.5)}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const yy = sy - (1 - k) * u * 0.6;
        ctx.lineWidth = Math.max(2, u * 0.1); ctx.strokeStyle = '#ffffff'; ctx.strokeText(p.text, sx, yy);
        ctx.fillStyle = p.color; ctx.fillText(p.text, sx, yy);
        ctx.restore();
      }
      // the column's edge
      ctx.save();
      ctx.strokeStyle = rgba('#ffffff', 0.8); ctx.lineWidth = 3;
      ctx.strokeRect(ox, oy, cw, ch);
      ctx.restore();
    },
  };
  return scene;
}

function drawSky(ctx, u, s, FY, w, h, t) {
  // pale blue low down, twilight up high (by height, not by screen)
  const g = ctx.createLinearGradient(0, FY(0), 0, FY(s.top.alt + 4));
  g.addColorStop(0, mix(CANDY.sky, '#ffffff', 0.35));
  g.addColorStop(0.6, mix(CANDY.blueberry, CANDY.sky, 0.4));
  g.addColorStop(1, mix(CANDY.blackberry, CANDY.blueberry, 0.35));
  ctx.fillStyle = g;
  ctx.fillRect(0, -h - u, w, h + 2 * u);
  // stars up high
  for (let i = 0; i < 40; i++) {
    const alt = s.top.alt * 0.45 + hash(i, 1) * (s.top.alt * 0.6 + 4);
    const y = FY(alt);
    if (y < -h - 2 || y > 2) continue;
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
    ctx.fillStyle = rgba('#ffffff', 0.35 + 0.4 * tw * clamp01(alt / s.top.alt));
    ctx.fillRect(hash(i, 2) * w, y, 2, 2);
  }
}

function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.4, x, y - r * 0.5);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
  ctx.fillStyle = CANDY.strawberry; ctx.fill();
  outline(ctx, CANDY.berryRed, 1);
}
