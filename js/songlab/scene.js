// Storm Song: drawing. A dusky candy sky over the farm's hills, with the
// Lollipop Lightning Storm's clouds in it, each tinted its own candy colour.
// When a cloud sings it swells, glows its colour, opens its mouth and lets a
// little lollipop bolt and a note float out (a smooth glow up and down,
// never a flash). The strange levels: Mirror Sky (a candy-glass mirror down
// the middle), Sky Drawing (a ring of clouds; the storm draws lines of
// lightning between them, which fade, and your lines follow your clicks).
// At the end the clouds turn into happy rain clouds under a rainbow.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, sparkle } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { W as WW, H as HH, cloudAt } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** Each cloud's colour, by its note (low to high). */
export const NOTE_COLORS = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.mint, CANDY.sky, CANDY.blueberry, CANDY.grape, CANDY.bubblegum];

// ---- Little drawings ------------------------------------------------------------------------------------------

/**
 * A singing storm cloud, middle at (x, y), about 1.7u wide.
 * opts: { glow 0..1 (singing), hover, rain (happy rain cloud), wobble, t }
 */
export function drawSingCloud(ctx, x, y, u, color, opts = {}) {
  const t = opts.t ?? 0;
  const g = clamp01(opts.glow ?? 0);
  const k = u * (1 + g * 0.1 + (opts.hover ? 0.03 : 0)) / 40;
  ctx.save();
  ctx.translate(x + Math.sin((opts.wobble ?? 0) * 30) * (opts.wobble ?? 0) * u * 0.3, y + Math.sin(t * 1.3 + x * 0.01) * u * 0.04);
  // a soft halo in its colour while it sings
  if (g > 0.01) {
    const r = u * 1.35;
    const grd = ctx.createRadialGradient(0, 0, u * 0.2, 0, 0, r);
    grd.addColorStop(0, rgba(color, 0.45 * g));
    grd.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  }
  // rain under a happy cloud
  if (opts.rain) {
    ctx.strokeStyle = CANDY.sky;
    ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const q = (t * 1.6 + i * 0.37) % 1;
      const dx = (i / 6 - 0.5) * u * 1.2;
      ctx.globalAlpha = 0.8 - q * 0.6;
      ctx.beginPath();
      ctx.moveTo(dx, u * 0.4 + q * u * 1.1);
      ctx.lineTo(dx - u * 0.05, u * 0.55 + q * u * 1.1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // a little lollipop bolt underneath, growing out as it sings
  if (g > 0.05 && !opts.rain) {
    ctx.save();
    ctx.translate(0, u * 0.35);
    ctx.scale(k * (0.6 + g * 0.6), k * (0.6 + g * 0.6));
    ctx.globalAlpha = Math.min(1, g * 1.5);
    ctx.beginPath();
    ctx.moveTo(-3, 0); ctx.lineTo(5, 0); ctx.lineTo(1, 10); ctx.lineTo(7, 10); ctx.lineTo(-4, 26); ctx.lineTo(-1, 14); ctx.lineTo(-6, 14); ctx.closePath();
    ctx.fillStyle = CANDY.lemon;
    ctx.fill();
    outline(ctx, CANDY.lemon, 1.2);
    ctx.restore();
  }
  ctx.scale(k, k);
  const base = opts.rain ? mix(CANDY.sky, '#ffffff', 0.45) : mix(mix(color, EARTH.stone, 0.5), '#ffffff', 0.1);
  const c = opts.rain ? base : mix(base, mix(color, '#ffffff', 0.25), g);
  ball(ctx, -19, 5, 14, c, { glossy: false, line: 1.3 });
  ball(ctx, 19, 5, 14, c, { glossy: false, line: 1.3 });
  ball(ctx, -6, -6, 18, c, { glossy: true, line: 1.3 });
  ball(ctx, 11, -4, 15, c, { glossy: false, line: 1.3 });
  oval(ctx, 0, 9, 29, 9, c, { glossy: false, line: 0 });
  // a stripe of its colour, like a lollipop swirl, along the bottom
  ctx.beginPath();
  ctx.ellipse(0, 11, 24, 4, 0, 0, TAU);
  ctx.fillStyle = rgba(color, 0.55 + g * 0.3);
  ctx.fill();
  eyes(ctx, -1, 0, 7, 3.6, t, false);
  if (opts.rain || g > 0.15) {
    // singing: mouth open in an "oo"
    ctx.beginPath();
    ctx.ellipse(-1, 9, 3 + g * 1.5, 2.2 + g * 2.5, 0, 0, TAU);
    ctx.fillStyle = CANDY.berryRed;
    ctx.fill();
    outline(ctx, CANDY.berryRed, 1);
  } else smile(ctx, -1, 9, 4, false);
  ctx.restore();
}

/** A floating music note in a colour. */
function drawNote(ctx, x, y, u, color, a) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.rotate(-0.25);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, u * 0.11, u * 0.08, 0, 0, TAU); ctx.fill();
  outline(ctx, color, Math.max(1, u * 0.02));
  ctx.fillRect(u * 0.085, -u * 0.38, u * 0.035, u * 0.38);
  ctx.beginPath();
  ctx.moveTo(u * 0.12, -u * 0.38);
  ctx.quadraticCurveTo(u * 0.28, -u * 0.3, u * 0.22, -u * 0.16);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, u * 0.035);
  ctx.stroke();
  ctx.restore();
}

/** The sky, the hills and the farm along the bottom. */
function drawSky(ctx, W, H, t, done) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mix(CANDY.grape, CANDY.blackberry, done ? 0.05 : 0.3));
  sky.addColorStop(0.6, mix(CANDY.bubblegum, CANDY.grape, 0.45));
  sky.addColorStop(1, mix(CANDY.vanilla, CANDY.bubblegum, 0.3));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // far wisps drifting by
  for (let i = 0; i < 6; i++) {
    const x = ((i * 0.23 + t * 0.006 * (1 + (i % 3))) % 1.3 - 0.15) * W;
    const y = H * (0.12 + ((i * 0.37) % 0.5));
    ctx.fillStyle = rgba('#ffffff', 0.08);
    ctx.beginPath(); ctx.ellipse(x, y, W * 0.09, H * 0.018, 0, 0, TAU); ctx.fill();
  }
  // twinkly sprinkle stars
  for (let i = 0; i < 18; i++) {
    const x = ((i * 0.618) % 1) * W, y = ((i * 0.377) % 0.45) * H;
    ctx.fillStyle = rgba(CANDY.cream, 0.25 + 0.2 * Math.sin(t * 0.8 + i));
    ctx.beginPath(); ctx.arc(x, y, 1.4, 0, TAU); ctx.fill();
  }
}

function drawHills(ctx, W, H, u) {
  const base = H - Math.min(H * 0.12, u * 0.9);
  ctx.fillStyle = EARTH.grassDark;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, base - Math.sin(x / W * 5 + 1) * u * 0.25 - u * 0.15);
  ctx.lineTo(W, H);
  ctx.fill();
  ctx.fillStyle = EARTH.grass;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, base + Math.sin(x / W * 7) * u * 0.12);
  ctx.lineTo(W, H);
  ctx.fill();
  // a row of lollipop crops
  const n = Math.max(4, Math.floor(W / (u * 0.9)));
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (W / n);
    const y = base + Math.sin(x / W * 7) * u * 0.12 + u * 0.28;
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - u * 0.3); ctx.stroke();
    ball(ctx, x, y - u * 0.36, u * 0.1, SPRINKLES[i % SPRINKLES.length], { line: 1 });
  }
}

function drawRainbow(ctx, W, H, k) {
  ctx.save();
  ctx.globalAlpha = 0.55 * k;
  const cols = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.sky, CANDY.grape];
  const r0 = Math.min(W, H) * 0.55;
  cols.forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.95, r0 - i * r0 * 0.05, Math.PI, 0);
    ctx.strokeStyle = c;
    ctx.lineWidth = r0 * 0.05;
    ctx.stroke();
  });
  ctx.restore();
}

/** A line of lightning (or of your drawing) from a to b. */
function drawLine(ctx, a, b, u, color, alpha, zig) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pts = [];
  const n = zig ? 6 : 1;
  const nx = -(b.y - a.y), ny = b.x - a.x, len = Math.hypot(nx, ny) || 1;
  for (let i = 0; i <= n; i++) {
    const q = i / n;
    const off = zig && i && i < n ? (i % 2 ? 1 : -1) * u * 0.12 : 0;
    pts.push([a.x + (b.x - a.x) * q + (nx / len) * off, a.y + (b.y - a.y) * q + (ny / len) * off]);
  }
  for (const [w, c] of [[u * 0.16, color], [u * 0.06, '#ffffff']]) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = c;
    ctx.lineWidth = Math.max(1, w);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- The scene ---------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let time = 0;
  let glowOf = {};
  let wob = {};
  let doneAt = -1;
  let listenAt = -1;
  let view = { u: 60, ox: 0, oy: 0 };
  const pointer = { x: -99, y: -99, on: false };
  const scene = {
    get view() { return view; },
    pointer,
    toWorld(px, py) { return { x: (px - view.ox) / view.u, y: (py - view.oy) / view.u }; },
    reset() { fx = []; glowOf = {}; wob = {}; doneAt = -1; listenAt = -1; },
    onEvent(e, s) {
      const add = (o) => fx.push({ life: 1, max: 1, ...o });
      if (e.type === 'note') {
        const c = s.clouds[e.cloud];
        if (e.by === 'you') glowOf[e.cloud] = 1;
        if (!e.wrong) add({ kind: 'note', cloud: e.cloud, x: c.x + 0.3, y: c.y - 0.5, color: NOTE_COLORS[c.note], dx: (Math.random() - 0.5) * 0.6, life: 1.2, max: 1.2 });
      }
      if (e.type === 'oops') {
        wob[e.cloud] = 0.5;
        const c = s.clouds[e.cloud];
        add({ kind: 'text', x: c.x, y: c.y - 1, text: 'Oops! Again...', life: 1.2, max: 1.2 });
      }
      if (e.type === 'good' || e.type === 'done') for (const c of s.clouds) for (let i = 0; i < 3; i++) add({ kind: 'spark', x: c.x + (i - 1) * 0.4, y: c.y - 0.6 - i * 0.15, life: 0.9, max: 0.9 });
      if (e.type === 'listen') listenAt = time;
      if (e.type === 'sing') listenAt = -1;
      if (e.type === 'done') doneAt = time;
    },
    update(dt) {
      time += dt;
      for (const p of fx) p.life -= dt;
      fx = fx.filter((p) => p.life > 0);
      for (const k in glowOf) glowOf[k] = Math.max(0, glowOf[k] - dt * 2.4);
      for (const k in wob) wob[k] = Math.max(0, wob[k] - dt);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const avail = Math.max(60, H - top - bottom);
      const u = Math.max(18, Math.min((W - 16) / (WW + 0.4), avail / (HH + 0.6)));
      const ox = (W - WW * u) / 2;
      const oy = top + (avail - HH * u) / 2;
      view = { u, ox, oy };
      const X = (x) => ox + x * u, Y = (y) => oy + y * u;
      const done = s.phase === 'done';
      const dk = done && doneAt >= 0 ? clamp01((time - doneAt) / 2) : done ? 1 : 0;
      drawSky(ctx, W, H, t, done);
      if (dk > 0) drawRainbow(ctx, W, H, dk);
      drawHills(ctx, W, H, u);

      // Mirror Sky: a candy-glass mirror down the middle.
      if (L.mirror) {
        const mx = X(WW / 2);
        const grd = ctx.createLinearGradient(mx - u * 0.15, 0, mx + u * 0.15, 0);
        grd.addColorStop(0, rgba(CANDY.sky, 0));
        grd.addColorStop(0.5, rgba('#ffffff', 0.55));
        grd.addColorStop(1, rgba(CANDY.sky, 0));
        ctx.fillStyle = grd;
        ctx.fillRect(mx - u * 0.15, Y(0.6), u * 0.3, u * (HH - 1.6));
        for (let i = 0; i < 5; i++) sparkle(ctx, mx, Y(1 + ((i * 1.3 + t * 0.3) % (HH - 2))), u * 0.1, t + i, '#ffffff');
      }

      // Sky Drawing: the storm's lines (fading once it's your turn) and yours.
      if (L.draw) {
        const P = (id) => ({ x: X(s.clouds[id].x), y: Y(s.clouds[id].y) });
        const upto = s.phase === 'show' ? s.shown : s.phase === 'listen' || s.phase === 'oops' ? s.tune.length - 1 : -1;
        const fade = s.phase === 'listen' && listenAt >= 0 ? clamp01(1 - (time - listenAt) / 1.6) : s.phase === 'oops' ? 0 : 1;
        for (let i = 1; i <= upto; i++) drawLine(ctx, P(s.tune[i - 1][0]), P(s.tune[i][0]), u, CANDY.lemon, 0.85 * fade, true);
        for (let i = 1; i < s.heard.length; i++) drawLine(ctx, P(s.heard[i - 1]), P(s.heard[i]), u, CANDY.strawberry, 0.85, false);
        if (done) for (let i = 1; i < s.tune.length; i++) drawLine(ctx, P(s.tune[i - 1][0]), P(s.tune[i][0]), u, SPRINKLES[i % SPRINKLES.length], 0.9, false);
      }

      // The clouds.
      const lit = s.lit ?? [];
      const env = Math.sin(Math.PI * clamp01(s.litK ?? 0)) ** 0.6;
      let hover = -1;
      if (pointer.on && s.phase === 'listen') {
        const p = scene.toWorld(pointer.x, pointer.y);
        hover = cloudAt(s, p.x, p.y);
      }
      for (const c of s.clouds) {
        const g = Math.max(lit.includes(c.id) ? env : 0, glowOf[c.id] ?? 0);
        drawSingCloud(ctx, X(c.x), Y(c.y), u, NOTE_COLORS[c.note], { glow: g, hover: hover === c.id, rain: dk > 0.3, wobble: wob[c.id] ?? 0, t: t + c.id });
      }

      // Effects.
      for (const p of fx) {
        const q = 1 - p.life / p.max;
        if (p.kind === 'note') drawNote(ctx, X(p.x + p.dx * q), Y(p.y - q * 1.2), u, p.color, 1 - q);
        if (p.kind === 'spark') sparkle(ctx, X(p.x), Y(p.y - q * 0.5), u * 0.16 * (1 - q * 0.5), t, CANDY.lemon);
        if (p.kind === 'text') {
          ctx.save();
          ctx.globalAlpha = 1 - q * q;
          ctx.font = `800 ${Math.round(u * 0.3)}px "Baloo 2", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = Math.max(2, u * 0.07);
          ctx.strokeStyle = shade(CANDY.grape, 0.5);
          ctx.strokeText(p.text, X(p.x), Y(p.y - q * 0.4));
          ctx.fillStyle = CANDY.cream;
          ctx.fillText(p.text, X(p.x), Y(p.y - q * 0.4));
          ctx.restore();
        }
      }
    },
  };
  return scene;
}
