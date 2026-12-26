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
  const col = { big: '#ffffff', bow: '#ffffff', lift: mix(CANDY.tangerine, '#ffffff', 0.55), shrink: mix(CANDY.lime, '#ffffff', 0.5), turn0: mix(CANDY.blueberry, '#ffffff', 0.35), turn1: mix(CANDY.strawberry, '#ffffff', 0.35), puff: '#ffffff', move: mix(CANDY.mint, '#ffffff', 0.55), pop: mix(CANDY.bubblegum, '#ffffff', 0.35), spring: '#ffffff', rain: mix(CANDY.grape, '#ffffff', 0.55), spout: '#ffffff', you: mix(CANDY.lemon, '#ffffff', 0.4) }[kind] ?? '#ffffff';
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  if (kind === 'bird') { drawBird(ctx, x, y, w, t, opts.way ?? 1); ctx.restore(); return; }
  puff(ctx, x, cy, w, h, col);
  if (kind === 'lift') for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x - u * 0.14, cy + d * h * 0.28 - h * 0.2); ctx.lineTo(x, cy + d * h * 0.55 - h * 0.2); ctx.lineTo(x + u * 0.14, cy + d * h * 0.28 - h * 0.2);
    ctx.strokeStyle = shade(CANDY.tangerine, 0.15); ctx.lineWidth = Math.max(1.5, u * 0.07); ctx.lineCap = 'round'; ctx.stroke();
  }
  if (kind === 'shrink') for (let i = 0; i < (opts.left ?? 3); i++) ball(ctx, x + (i - ((opts.left ?? 3) - 1) / 2) * u * 0.24, cy, u * 0.08, CANDY.lime, { glossy: false, line: 1 });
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

/** A plump bird to bounce on, its back at (x, y), w wide. */
function drawBird(ctx, x, y, w, t, way) {
  const k = w / 60, c = CANDY.sky, flap = Math.sin(t * 7);
  ctx.save(); ctx.translate(x, y); ctx.scale(k * way, k);
  ctx.beginPath(); ctx.moveTo(-20, 10); ctx.lineTo(-37, 3); ctx.lineTo(-36, 16); ctx.closePath(); ctx.fillStyle = shade(c, 0.1); ctx.fill(); outline(ctx, c, 1.6);
  oval(ctx, 0, 13, 25, 14, c, { line: 1.8 });
  oval(ctx, 2, 19, 15, 7, '#ffffff', { glossy: false, line: 0 });
  ctx.beginPath(); ctx.moveTo(29, 8); ctx.lineTo(39, 12); ctx.lineTo(28, 15); ctx.closePath(); ctx.fillStyle = CANDY.tangerine; ctx.fill(); outline(ctx, CANDY.tangerine, 1.4);
  ball(ctx, 21, 8, 10, c, { line: 1.6 });
  eyes(ctx, 24, 6, 3, 2, t, false);
  ctx.save(); ctx.translate(-4, 12); ctx.rotate(flap * 0.45); oval(ctx, -6, 4, 14, 7, mix(CANDY.blueberry, c, 0.5), { glossy: false, line: 1.4 }); ctx.restore();
  ctx.restore();
}
/** A see-through soap bubble. */
function drawBubble(ctx, x, y, r, t) {
  ctx.beginPath(); ctx.ellipse(x, y, r * (1 + 0.03 * Math.sin(t * 3)), r * (1 - 0.03 * Math.sin(t * 3)), 0, 0, TAU);
  ctx.fillStyle = rgba('#ffffff', 0.22); ctx.fill(); ctx.strokeStyle = rgba('#ffffff', 0.9); ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0.2, 1.5); ctx.strokeStyle = rgba(CANDY.bubblegum, 0.8); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.86, 1.7, 2.7); ctx.strokeStyle = rgba(CANDY.mint, 0.8); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.24, r * 0.13, -0.7, 0, TAU); ctx.fillStyle = rgba('#ffffff', 0.9); ctx.fill();
}
const BOW_COLOURS = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.blueberry];
const RING = 1.6;   // on round levels: the little planet's size when you set off
const RING_VIEW = 7.4;

// ---- The scene ---------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let squash = 0;
  let view = { u: 50, mode: 'up', ox: 0, oy: 0 };
  const scene = {
    get view() { return view; },
    /** Screen to world x (across the sky), for steering with the pointer. */
    toWorld(px, py) {
      if (view.mode === 'round') return { x: (((Math.atan2(px - view.cx, view.cy - py) / TAU + 0.5) * R.W) + R.W) % R.W };
      if (view.tilt) {
        const c = Math.cos(-view.tilt), s = Math.sin(-view.tilt), dx = px - view.cx, dy = py - view.cy;
        px = view.cx + dx * c - dy * s; py = view.cy + dx * s + dy * c;
      }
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
      if (e.type === 'bubble') say('Float!', CANDY.blueberry);
      if (e.type === 'bow') { squash = 1; say('Wheee!', CANDY.grape); }
      if (e.type === 'tag') { squash = 1; say('Tag! Hee hee!', CANDY.strawberry, e.x, e.alt + 2); for (let i = 0; i < 5; i++) add({ kind: 'heart', x: e.x + (i - 2) * 0.6, alt: e.alt + 2, vx: (i - 2) * 0.2, va: 3, life: 1.4, max: 1.4 }); }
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
      const mode = L.round ? 'round' : L.side ? 'side' : L.flip ? 'down' : 'up';
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const availH = Math.max(60, H - top - bottom), availW = W - 16;
      // the column: W across and VIEW along (turned round for Sideways Sky)
      const round = mode === 'round', across = round ? (RING + RING_VIEW) * 2 : R.W, along = round ? across : R.VIEW;
      const tilt = L.rock ? L.rock * Math.sin(s.t * 0.4) : 0;
      const u = (L.rock ? 0.9 : 1) * (mode === 'side' ? Math.max(12, Math.min(availW / along, availH / across)) : Math.max(12, Math.min(availW / across, availH / along)));
      const cw = (mode === 'side' ? along : across) * u, ch = (mode === 'side' ? across : along) * u;
      const ox = (W - cw) / 2, oy = top + (availH - ch) / 2;
      const midX = ox + cw / 2, midY = oy + ch / 2;
      view = { u, mode, ox, oy, tilt, cx: midX, cy: midY };
      // backdrop: the sky beyond the column, with soft cloud banks
      const hi = clamp01(s.cam / Math.max(1, L.height - R.VIEW));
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
      if (tilt) { ctx.translate(midX, midY); ctx.rotate(tilt); ctx.translate(-midX, -midY); }
      if (round) ctx.translate(midX, midY);
      else if (mode === 'up') ctx.translate(ox, oy + ch);
      else if (mode === 'down') { ctx.translate(ox, oy); ctx.scale(1, -1); }
      else { ctx.translate(ox, oy); ctx.transform(0, 1, -1, 0, 0, 0); ctx.scale(1, 1); }
      // (in the frame: x across, y = -(alt - cam) * u, so up is negative)
      const FX = (x) => x * u, FY = (alt) => -(alt - s.cam) * u;
      // Round the planet: how far out a height is, and which way round x is.
      const out = (alt) => alt - s.cam + RING, turnOf = (x) => (x / R.W - 0.5) * TAU;
      if (round) {
        ctx.beginPath(); ctx.arc(0, 0, across * u * 0.5, 0, TAU); ctx.clip();
        drawRoundSky(ctx, u, s, across * 0.5, t);
      } else {
      ctx.beginPath(); ctx.rect(0, -along * u, across * u, along * u); ctx.clip();
      drawSky(ctx, u, s, FY, across * u, along * u, t);
      }
      // the farm at the bottom
      if (s.cam < 2 && !round) {
        ctx.fillStyle = EARTH.grass; ctx.fillRect(0, FY(0), across * u, u * 3);
        ctx.fillStyle = EARTH.grassLight; ctx.fillRect(0, FY(0), across * u, u * 0.12);
        // a haystack to bounce off
        oval(ctx, FX(R.W / 2), FY(0) + u * 0.05, u * 1.3, u * 0.45, CANDY.vanilla, { line: 1.2 });
      }
      /** Draw at x, and again across the edge if near it. f gets where to draw, and how much wider things are there. */
      const place = (x, alt, r, f) => {
        if (!round) return each(x, r, (px) => f(px, FY(alt), 1));
        const o = out(alt);
        if (o < 0.9) return undefined;
        ctx.save(); ctx.rotate(turnOf(x)); ctx.translate(0, -o * u); f(0, 0, (o * TAU) / R.W); ctx.restore();
        return undefined;
      };
      const each = (x, r, f) => { for (const dx of [0, -R.W, R.W]) { const xx = x + dx; if (xx > -r && xx < R.W + r) f(FX(xx)); } };
      const visible = (alt) => alt > s.cam - 1.5 && alt < s.cam + (round ? RING_VIEW : along) + 1.5;
      // the top: a big cloud and the whale
      if (visible(s.top.alt) && round) {
        const o = out(s.top.alt), n = Math.max(12, Math.round(o * 4.4));
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ctx.beginPath(); ctx.arc(Math.sin(a) * (o - 0.45) * u, -Math.cos(a) * (o - 0.45) * u, u * 0.72, 0, TAU); ctx.fill(); }
        place(R.W / 2 + Math.sin(t * 0.4) * 0.6, s.top.alt + 1.9, 3, (px, py) => drawWhale(ctx, px, py, u * 3.2, t, { happy: s.phase !== 'play' }));
      } else if (visible(s.top.alt)) {
        ctx.save();
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(FX((i + 0.5) * (R.W / 9)), FY(s.top.alt) + u * 0.45, u * 0.75, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); }
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, FY(s.top.alt) + u * 0.4, across * u, u * 1.2);
        ctx.restore();
        drawWhale(ctx, FX(R.W / 2 + Math.sin(t * 0.4) * 1.5), FY(s.top.alt + 2.6), u * 4.2, t, { happy: s.phase !== 'play' });
      }
      // clouds
      const b = s.bear;
      const rainbow = (c) => {
        for (const dx of round ? [0] : [0, -R.W, R.W]) for (let i = 0; i < BOW_COLOURS.length; i++) {
          ctx.beginPath();
          for (let k = 0; k <= 16; k++) {
            const x = c.x + (c.span ?? 4) * (k / 16) + dx, alt = R.bowAt(c, k / 16).alt - 0.1 - i * 0.13;
            if (round) { const a = turnOf(x), o = Math.max(0.5, out(alt)) * u; ctx.lineTo(Math.sin(a) * o, -Math.cos(a) * o); } else ctx.lineTo(FX(x), FY(alt));
          }
          ctx.strokeStyle = BOW_COLOURS[i]; ctx.lineWidth = u * 0.15; ctx.lineCap = 'round'; ctx.stroke();
        }
      };
      for (const o of s.bubbles) if (s.t >= o.gone && visible(o.alt) && R.shown(s, o)) place(o.x, o.alt, 1, (px, py) => drawBubble(ctx, px, py + Math.sin(t * 2 + o.ph) * u * 0.08, u * 0.72, t + o.ph));
      for (const c of s.clouds) {
        if (!visible(c.alt) || !R.shown(s, c)) continue;
        if (s.t < c.gone) continue;
        const cx = R.cloudX(c, s.t);
        if (c.kind === 'bow') rainbow(c);
        let alpha = 1;
        // blue and pink take turns: the resting one is a ghost (and fades back in just before)
        if (c.kind === 'turn' && !R.solid(c, s.t)) alpha = 0.22 + 0.3 * clamp01(((s.t % R.TURN) / R.TURN - 0.75) * 4);
        if (L.peek) alpha = clamp01((L.peek + 0.8 - Math.hypot(R.dxWrap(b.x, cx) * 0.6, c.alt - b.alt)) / 0.8);
        if (alpha <= 0.01) continue;
        const kind = c.kind === 'turn' ? `turn${c.turn}` : c.kind;
        place(cx, R.cloudAlt(c, s.t), c.w, (px, py, wide) => drawHopCloud(ctx, px, py, R.cloudW(c) * u * wide, u, kind, t + c.ph, { alpha, way: Math.sign(c.v ?? 1), left: R.SHRINKS - (c.hits ?? 0), spouting: c.kind === 'spout' && R.spoutOn(c, s.t) }));
      }
      if (s.you) each(s.you.x, s.you.w, (px) => drawHopCloud(ctx, px, FY(s.you.alt), s.you.w * u, u, 'you', t));
      // crops on balloons
      for (const c of s.crops) {
        if (!visible(c.alt) || !R.shown(s, c)) continue;
        place(c.x, c.alt, 1, (px, py) => {
          ctx.beginPath(); ctx.moveTo(px, py - u * 0.2); ctx.lineTo(px + u * 0.05, py - u); ctx.strokeStyle = rgba(CANDY.licorice, 0.5); ctx.lineWidth = 1; ctx.stroke();
          ball(ctx, px + u * 0.05, py - u * 1.2, u * 0.3, SPRINKLES[c.id % 5], { line: 1 });
          drawCrop(ctx, px, py, u * 0.42, c.kind, t + c.id);
        });
      }
      // the bear
      const sq = squash - Math.min(0.5, Math.max(0, b.vy) / 30);
      place(b.x, b.alt, 1, (px, py) => {
        drawBear(ctx, px, py, u, sq, t, { armsUp: b.vy > 4 || !!s.ride });
        if (s.ride?.kind === 'bubble') drawBubble(ctx, px, py - u * 0.5, u * 0.85, t);
      });
      // bits and hearts
      for (const p of fx) {
        const k = clamp01(p.life / p.max);
        if (p.kind === 'bit') { ctx.globalAlpha = k; ctx.fillStyle = p.color; place(p.x, p.alt, 1, (px, py) => ctx.fillRect(px - u * 0.05, py - u * 0.05, u * 0.1, u * 0.1)); ctx.globalAlpha = 1; }
        if (p.kind === 'heart') { ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5); place(p.x, p.alt, 1, (px, py) => heart(ctx, px, py, u * 0.22)); ctx.restore(); }
      }
      ctx.restore();
      // words, the right way up wherever the frame is turned
      const toScreen = (x, alt) => {
        if (round) { const a = turnOf(x), o = Math.max(1, out(alt)) * u; return [midX + Math.sin(a) * o, midY - Math.cos(a) * o]; }
        const fx = FX(x), fy = FY(alt);
        if (tilt) { const dx = ox + fx - midX, dy = oy + ch + fy - midY; return [midX + dx * Math.cos(tilt) - dy * Math.sin(tilt), midY + dx * Math.sin(tilt) + dy * Math.cos(tilt)]; }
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
      if (tilt) { ctx.translate(midX, midY); ctx.rotate(tilt); ctx.translate(-midX, -midY); }
      if (round) { ctx.beginPath(); ctx.arc(midX, midY, cw / 2, 0, TAU); ctx.stroke(); } else ctx.strokeRect(ox, oy, cw, ch);
      ctx.restore();
    },
  };
  return scene;
}

function drawSky(ctx, u, s, FY, w, h, t) {
  // pale blue low down, twilight up high (by height, not by screen)
  const high = s.level.height;
  const g = ctx.createLinearGradient(0, FY(0), 0, FY(high + 4));
  g.addColorStop(0, mix(CANDY.sky, '#ffffff', 0.35));
  g.addColorStop(0.6, mix(CANDY.blueberry, CANDY.sky, 0.4));
  g.addColorStop(1, mix(CANDY.blackberry, CANDY.blueberry, 0.35));
  ctx.fillStyle = g;
  ctx.fillRect(0, -h - u, w, h + 2 * u);
  // stars up high
  for (let i = 0; i < 40; i++) {
    const alt = high * 0.45 + hash(i, 1) * (high * 0.6 + 4);
    const y = FY(alt);
    if (y < -h - 2 || y > 2) continue;
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
    ctx.fillStyle = rgba('#ffffff', 0.35 + 0.4 * tw * clamp01(alt / high));
    ctx.fillRect(hash(i, 2) * w, y, 2, 2);
  }
  // a big friendly moon, on the moon-bounce levels
  if (s.level.grav) {
    const r = Math.min(w * 0.2, h * 0.2), x = w * 0.76, y = -h * 0.72 + (s.cam / high) * h * 0.3;
    ball(ctx, x, y, r, CANDY.vanilla, { line: 2 });
    for (const [dx, dy, q] of [[-0.45, 0.42, 0.16], [0.4, -0.4, 0.13], [0.5, 0.35, 0.1]]) oval(ctx, x + dx * r, y + dy * r, q * r, q * r * 0.8, shade(CANDY.vanilla, 0.1), { glossy: false, line: 0 });
    eyes(ctx, x, y - r * 0.05, r * 0.28, r * 0.08, t, true);
  }
}

/** The sky all the way round a tiny planet, with the farm on it. */
function drawRoundSky(ctx, u, s, reach, t) {
  const k = clamp01(s.cam / s.level.height);
  const g = ctx.createRadialGradient(0, 0, u, 0, 0, reach * u);
  g.addColorStop(0, mix(mix(CANDY.sky, '#ffffff', 0.35), CANDY.blueberry, k)); g.addColorStop(1, mix(mix(CANDY.blueberry, CANDY.sky, 0.4), CANDY.blackberry, 0.2 + k * 0.6));
  ctx.fillStyle = g; ctx.fillRect(-reach * u, -reach * u, reach * 2 * u, reach * 2 * u);
  for (let i = 0; i < 50; i++) {
    const a = hash(i, 5) * TAU, d = (0.35 + hash(i, 6) * 0.65) * reach * u;
    ctx.fillStyle = rgba('#ffffff', (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2 + i))) * (0.3 + 0.7 * k));
    ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 2, 2);
  }
  // the planet gets smaller as you climb away
  const r = Math.max(0.5, RING - s.cam * 0.25) * u;
  ball(ctx, 0, 0, r, EARTH.grass, { line: 2 });
  for (let i = 0; i < 5; i++) {
    ctx.save(); ctx.rotate((i / 5) * TAU + 0.3); ctx.translate(0, -r);
    if (i % 2) ball(ctx, 0, -r * 0.1, r * 0.15, EARTH.leaf, { line: 1 });
    else { ctx.fillStyle = CANDY.cherry; ctx.beginPath(); ctx.moveTo(-r * 0.16, -r * 0.14); ctx.lineTo(0, -r * 0.32); ctx.lineTo(r * 0.16, -r * 0.14); ctx.fill(); ctx.fillStyle = CANDY.vanilla; ctx.fillRect(-r * 0.12, -r * 0.14, r * 0.24, r * 0.2); }
    ctx.restore();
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
