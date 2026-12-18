// Cocoa Pipes: drawing. A snowy field in the Sprinkle Blizzard: frozen crops
// in ice blocks, candy kettles with little faces, and pink candy pipes that
// fill with warm cocoa (you can see it run). Open ends drip, then puddle.
// The line of next pieces sits on the left. Ice levels have flick arrows
// round the edge; rain levels have a piece falling from the sky. Spinning
// levels turn the whole field (crops stay standing up); the snow globe is a
// round field under glass. Snow drifts down the whole time, gently.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH } from '../art/palette.js';
import { ball, oval, outline, shade, shadow, sparkle, rrect, hash, sprinkle, ease, mix } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { CROPS, drawCrop } from '../art/crops.js';
import { DX, DY, sidesOf, landingOf, landRow, spinning, SPIN_SECS, GRACE, QUEUE_LEN } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
/** Cocoa colours. */
export const COCOA = { cocoa: CANDY.chocolate, red: CANDY.cherry, blue: CANDY.blueberry, purple: CANDY.grape };
const KETTLE_COLOUR = { cocoa: CANDY.strawberry, red: CANDY.cherry, blue: CANDY.blueberry };
const PIPE = CANDY.bubblegum;
const RAINBOW = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.sky, CANDY.grape];

/** Where the field sits on a W x H screen: u px a square; (ox, oy) its top-left. */
export function fit(s, W, H, pad = {}) {
  const top = pad.top ?? 0, bottom = pad.bottom ?? 0, side = pad.side ?? 0;
  const left = s.mode === 'turn' ? 0 : 2.6;              // the line of next pieces
  const gx = s.mode === 'ice' ? 1.05 : 0.45;
  const gy = s.mode === 'ice' ? 1.05 : 0.45;
  const sky = s.mode === 'rain' ? 1.2 : 0;               // room for a falling piece
  const tall = Math.max(s.rows, s.mode === 'turn' ? 0 : 5.5);
  const stand = s.level.round ? 1.1 : 0;                // the snow globe's stand
  const wu = left + gx * 2 + s.cols, hu = gy * 2 + sky + tall + stand;
  const aw = Math.max(40, W - side * 2), ah = Math.max(40, H - top - bottom);
  const u = Math.max(8, Math.min(aw / wu, ah / hu, 104));
  return { u, ox: (W - wu * u) / 2 + (left + gx) * u, oy: top + (ah - hu * u) / 2 + (gy + sky + (tall - s.rows) / 2) * u, left, gx };
}

// ---- Pieces --------------------------------------------------------------------------------------------

/** A candy pipe piece in the square at (x, y), u px wide. o: its open ends (bit mask). */
export function drawPipe(ctx, x, y, u, o, opts = {}) {
  const cx = x + u / 2, cy = y + u / 2;
  const w = u * 0.4;
  const colour = opts.bolted ? mix(PIPE, CANDY.grape, 0.45) : PIPE;
  const arm = (d) => { ctx.moveTo(cx, cy); ctx.lineTo(cx + DX[d] * u / 2, cy + DY[d] * u / 2); };
  const layer = (sides, under) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = sides.length === 1 ? 'round' : 'butt';
    // outline, body, inner channel, shine
    ctx.beginPath(); for (const d of sides) arm(d);
    ctx.strokeStyle = shade(colour, 0.45); ctx.lineWidth = w + Math.max(2, u * 0.05); ctx.stroke();
    if (sides.length > 1 && !under) {
      ctx.beginPath(); ctx.arc(cx, cy, (w + Math.max(2, u * 0.05)) / 2, 0, TAU); ctx.fillStyle = shade(colour, 0.45); ctx.fill();
    }
    ctx.beginPath(); for (const d of sides) arm(d);
    ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, w / 2, 0, TAU); ctx.fillStyle = colour; ctx.fill();
    ctx.beginPath(); for (const d of sides) arm(d);
    ctx.strokeStyle = shade(colour, 0.22); ctx.lineWidth = w * 0.42; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, w * 0.21, 0, TAU); ctx.fillStyle = shade(colour, 0.22); ctx.fill();
  };
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  if (o === 15) {
    layer([0, 2], true);
    if (opts.wet) drawCocoaArms(ctx, cx, cy, u, opts.wet.filter((f) => f.in % 2 === 0));
    // the bridge over: a soft shadow first
    ctx.fillStyle = rgba(CANDY.licorice, 0.18);
    ctx.fillRect(x, cy - w * 0.62, u, w * 1.24);
    layer([1, 3], true);
    if (opts.wet) drawCocoaArms(ctx, cx, cy, u, opts.wet.filter((f) => f.in % 2 === 1));
  } else {
    layer(sidesOf(o));
    if (opts.wet) drawCocoaArms(ctx, cx, cy, u, opts.wet);
  }
  // collars at the ends, and a shine along the top-left
  for (const d of sidesOf(o)) {
    const ex = cx + DX[d] * u * 0.44, ey = cy + DY[d] * u * 0.44;
    ctx.fillStyle = CANDY.cream;
    ctx.save();
    ctx.translate(ex, ey);
    if (d % 2 === 1) ctx.rotate(Math.PI / 2);
    rrect(ctx, -w * 0.62, -u * 0.05, w * 1.24, u * 0.1, u * 0.03);
    ctx.fill();
    outline(ctx, shade(colour, 0.35), Math.max(1, u * 0.025));
    ctx.restore();
  }
  if (opts.bolted) {
    for (const [bx, by] of [[0.16, 0.16], [0.84, 0.16], [0.16, 0.84], [0.84, 0.84]]) ball(ctx, x + bx * u, y + by * u, u * 0.06, EARTH.stone, { line: 1 });
  }
  ctx.restore();
}

/** Cocoa running inside a piece: each flow fills from where it came in to the middle, then out. */
function drawCocoaArms(ctx, cx, cy, u, flows) {
  ctx.lineCap = 'round';
  for (const f of flows) {
    const col = COCOA[f.color] ?? CANDY.chocolate;
    const k = f.k;
    ctx.strokeStyle = col;
    ctx.lineWidth = u * 0.17;
    ctx.beginPath();
    if (f.in >= 0) {
      const a = Math.min(1, k * 2);
      const sx = cx + DX[f.in] * u / 2, sy = cy + DY[f.in] * u / 2;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (cx - sx) * a, sy + (cy - sy) * a);
    }
    const b = f.in >= 0 ? Math.max(0, k * 2 - 1) : k;
    if (b > 0) {
      for (const d of f.outs) { ctx.moveTo(cx, cy); ctx.lineTo(cx + DX[d] * u / 2 * b, cy + DY[d] * u / 2 * b); }
    }
    ctx.stroke();
    // a little shine on the cocoa
    ctx.strokeStyle = rgba('#ffffff', 0.25);
    ctx.lineWidth = u * 0.04;
    ctx.stroke();
  }
}

/** A round candy kettle at (x, y), spout pointing `dir`, u px a square. */
export function drawKettle(ctx, x, y, u, dir, colour, t, opts = {}) {
  const c = KETTLE_COLOUR[colour] ?? CANDY.strawberry;
  const r = u * 0.36;
  const wob = opts.eager ? Math.sin(t * 18) * u * 0.02 : 0;
  shadow(ctx, x + u * 0.03, y + r * 0.95, r * 1.1, r * 0.3, 0.25);
  // the spout, a short tube toward the next square
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((dir - 1) * Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(r * 0.5, -r * 0.28); ctx.lineTo(u * 0.56, -r * 0.2); ctx.lineTo(u * 0.56, r * 0.2); ctx.lineTo(r * 0.5, r * 0.28); ctx.closePath();
  ctx.fillStyle = shade(c, 0.1); ctx.fill();
  outline(ctx, c, Math.max(1, u * 0.03));
  if (opts.pouring) {
    ctx.fillStyle = COCOA[colour] ?? CANDY.chocolate;
    ctx.fillRect(r * 0.6, -r * 0.1, u * 0.56 - r * 0.6, r * 0.2);
  }
  ctx.restore();
  // body, lid and knob
  ball(ctx, x + wob, y, r, c, { line: Math.max(1, u * 0.03) });
  oval(ctx, x + wob, y - r * 0.82, r * 0.62, r * 0.2, shade(c, -0.25), { line: Math.max(1, u * 0.025), glossy: false });
  ball(ctx, x + wob, y - r * 1.02, r * 0.16, CANDY.cream, { line: 1 });
  // a cosy cream band and a face
  ctx.strokeStyle = rgba(CANDY.cream, 0.8);
  ctx.lineWidth = u * 0.04;
  ctx.beginPath(); ctx.arc(x + wob, y, r * 0.86, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  eyes(ctx, x + wob, y - r * 0.05, r * 0.3, r * 0.13, t, opts.sleepy);
  smile(ctx, x + wob, y + r * 0.35, r * 0.2, opts.happy);
  // steam
  ctx.strokeStyle = rgba('#ffffff', 0.7);
  ctx.lineWidth = Math.max(1.5, u * 0.035);
  ctx.lineCap = 'round';
  const puffs = opts.eager ? 3 : 2;
  for (let i = 0; i < puffs; i++) {
    const k = (t * 0.6 + i / puffs) % 1;
    const sx = x + wob + (i - (puffs - 1) / 2) * r * 0.35, sy = y - r * 1.15 - k * u * 0.45;
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + u * 0.08, sy - u * 0.06, sx, sy - u * 0.12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** A crop in an ice block, standing at the bottom of the square at (x, y). melt 0 frozen .. 1 thawed. */
export function drawFrozen(ctx, x, y, u, t, crop, melt = 0, colour = 'cocoa', since = 99) {
  const gx = x + u / 2, gy = y + u * 0.86;
  if (colour !== 'cocoa') {
    oval(ctx, gx, gy, u * 0.42, u * 0.12, COCOA[colour], { glossy: false, line: Math.max(1, u * 0.02) });
  }
  drawCrop(ctx, crop, gx, gy, u / 64 * 0.95, melt >= 1 ? 1 : 0.999, t, { sway: melt >= 1 ? 1 : 0, readyAge: since, phase: x });
  if (melt >= 1) return;
  const h = u * 0.8 * (1 - melt), w = u * 0.8 * (1 - melt * 0.3);
  ctx.save();
  ctx.globalAlpha = 1 - melt * 0.6;
  rrect(ctx, gx - w / 2, gy - h + u * 0.04, w, h, u * 0.12);
  ctx.fillStyle = rgba(colour === 'cocoa' ? CANDY.sky : COCOA[colour], 0.42);
  ctx.fill();
  outline(ctx, colour === 'cocoa' ? CANDY.sky : COCOA[colour], Math.max(1.2, u * 0.03));
  // shine on the top-left and a snow cap
  ctx.fillStyle = rgba('#ffffff', 0.6);
  rrect(ctx, gx - w / 2 + u * 0.07, gy - h + u * 0.1, w * 0.14, h * 0.55, u * 0.04);
  ctx.fill();
  if (h > u * 0.2) oval(ctx, gx, gy - h + u * 0.06, w * 0.48, u * 0.08, '#ffffff', { glossy: false, line: 1 });
  ctx.restore();
}

/** A snowy candy rock filling the square at (x, y). */
function drawRock(ctx, x, y, u) {
  const cx = x + u / 2, cy = y + u * 0.58;
  shadow(ctx, cx + u * 0.04, cy + u * 0.3, u * 0.42, u * 0.1, 0.22);
  ball(ctx, cx, cy, u * 0.36, EARTH.stone, { line: Math.max(1, u * 0.03), glossy: false });
  oval(ctx, cx - u * 0.04, cy - u * 0.26, u * 0.26, u * 0.11, '#ffffff', { glossy: false, line: 1 });
  sprinkle(ctx, cx + u * 0.14, cy + u * 0.06, u * 0.12, 0.6, CANDY.cherry);
  sprinkle(ctx, cx - u * 0.12, cy + u * 0.12, u * 0.12, -0.4, CANDY.sky);
  sprinkle(ctx, cx + u * 0.02, cy + u * 0.2, u * 0.1, 1.4, CANDY.lemon);
}

/** The mixing pot: red and blue go in the sides, purple comes out the bottom. */
function drawPot(ctx, x, y, u, t, got) {
  drawPipe(ctx, x, y, u, 14, { bolted: true });
  const cx = x + u / 2, cy = y + u / 2;
  ball(ctx, cx, cy, u * 0.34, CANDY.cream, { line: Math.max(1, u * 0.03) });
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, u * 0.26, 0, TAU); ctx.clip();
  const cols = got.includes('red') && got.includes('blue') ? [CANDY.grape] : got.map((g) => COCOA[g]);
  if (cols.length) {
    ctx.fillStyle = cols[0];
    ctx.fillRect(cx - u * 0.3, cy - u * 0.3, u * 0.6, u * 0.6);
  }
  ctx.strokeStyle = rgba(cols.length ? '#ffffff' : CANDY.grape, 0.6);
  ctx.lineWidth = u * 0.04;
  ctx.beginPath();
  for (let i = 0; i < 30; i++) {
    const a = t * 2 + i * 0.35, rr = u * 0.01 * i * 0.8;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// ---- The scene ------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];          // { kind, x, y, life, max, c } in board squares
  let puddles = [];     // { c, r, side, colour, at }
  let slides = new Map(); // board key -> { fx, fy, start } (ice)
  let time = 0;
  let winAt = -1;
  let view = { u: 40, ox: 0, oy: 0 };
  const scene = {
    hover: null,      // { x, y } screen square under the mouse
    get view() { return view; },
    /** A screen point to a screen square (may be outside the field). */
    pick(px, py) { return { x: Math.floor((px - view.ox) / view.u), y: Math.floor((py - view.oy) / view.u) }; },
    reset() { fx = []; puddles = []; slides = new Map(); winAt = -1; },
    onEvent(e, s) {
      if (e.type === 'thaw') {
        for (let i = 0; i < 8; i++) fx.push({ kind: 'spark', x: e.c + 0.5 + Math.cos(i) * 0.4, y: e.r + 0.4 + Math.sin(i * 1.7) * 0.3, life: 0.9, max: 0.9, c: [CANDY.lemon, CANDY.bubblegum, '#ffffff'][i % 3] });
        fx.push({ kind: 'ring', x: e.c + 0.5, y: e.r + 0.5, life: 0.5, max: 0.5, c: CANDY.sky });
      }
      if (e.type === 'spill') puddles.push({ c: e.c, r: e.r, side: e.side, colour: e.color, at: time });
      if (e.type === 'mix') fx.push({ kind: 'ring', x: e.c + 0.5, y: e.r + 0.5, life: 0.7, max: 0.7, c: CANDY.grape });
      if (e.type === 'place' || e.type === 'swap' || e.type === 'land') fx.push({ kind: 'puff', x: e.c + 0.5, y: e.r + 0.5, life: 0.35, max: 0.35, c: '#ffffff' });
      if (e.type === 'zap') fx.push({ kind: 'steam', x: e.c + 0.5, y: e.r + 0.5, life: 0.6, max: 0.6, c: '#ffffff' });
      if (e.type === 'slide') slides.set(e.to.r * s.cols + e.to.c, { fx: e.from.c, fy: e.from.r, start: time });
      if (e.type === 'drain') puddles = [];
      if (e.type === 'done' && e.won) winAt = time;
    },
    update(dt) {
      time += dt;
      for (const p of fx) p.life -= dt;
      fx = fx.filter((p) => p.life > 0);
      puddles = puddles.filter((p) => time - p.at < 8);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      view = fit(s, W, H, pad);
      const { u, ox, oy } = view;
      drawSky(ctx, s, W, H, t, winAt >= 0);

      // The field, turned as far as the board has turned.
      const cxF = ox + s.cols * u / 2, cyF = oy + s.rows * u / 2;
      let angle = s.turns * Math.PI / 2;
      if (spinning(s)) angle = (s.turns - 1 + ease.inOut((s.t - s.spinStart) / SPIN_SECS)) * Math.PI / 2;
      drawFieldBase(ctx, s, ox, oy, u, t);
      ctx.save();
      ctx.translate(cxF, cyF);
      ctx.rotate(angle);
      ctx.translate(-cxF, -cyF);
      const X = (c) => ox + c * u, Y = (r) => oy + r * u;
      drawTiles(ctx, s, X, Y, u, t);
      // pieces and things
      const flowsOf = (cell) => cell.flows.filter((f) => s.t >= f.start).map((f) => ({ ...f, k: Math.min(1, (s.t - f.start) / f.dur) }));
      const upright = (x, y, fn) => {
        ctx.save();
        ctx.translate(x + u / 2, y + u / 2); ctx.rotate(-angle); ctx.translate(-x - u / 2, -y - u / 2);
        fn();
        ctx.restore();
      };
      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          const cell = s.cells[r * s.cols + c];
          if (!cell || cell.t === 'void') continue;
          let x = X(c), y = Y(r);
          const sl = slides.get(r * s.cols + c);
          if (sl) {
            const k = Math.min(1, (time - sl.start) / 0.25);
            if (k >= 1) slides.delete(r * s.cols + c);
            else { x = X(sl.fx + (c - sl.fx) * ease.out(k)); y = Y(sl.fy + (r - sl.fy) * ease.out(k)); }
          }
          if (cell.t === 'rock') upright(x, y, () => drawRock(ctx, x, y, u));
          else if (cell.t === 'pipe') {
            if (cell.mix) drawPot(ctx, x, y, u, t, cell.mix.got);
            else drawPipe(ctx, x, y, u, cell.o, { bolted: cell.bolted, wet: flowsOf(cell) });
            if (cell.mix) {
              const fl = flowsOf(cell);
              if (fl.length) drawCocoaArms(ctx, x + u / 2, y + u / 2, u, fl);
            }
          } else if (cell.t === 'busy') {
            const k = Math.min(1, Math.max(0, 1 - (cell.until - s.t) / 0.5));
            if (cell.old) {
              ctx.save();
              ctx.translate(x + u / 2, y + u / 2); ctx.scale(1 - k * 0.6, 1 - k * 0.6); ctx.translate(-x - u / 2, -y - u / 2);
              drawPipe(ctx, x, y, u, cell.old.o, { alpha: 1 - k * 0.8 });
              ctx.restore();
            }
            if (cell.next) drawPipe(ctx, x, y, u, cell.next.o, { alpha: k * 0.6 });
          }
        }
      }
      // kettles and crops on top (kettle spouts reach into the next square)
      for (const k of s.kettles) {
        drawKettle(ctx, X(k.c) + u / 2, Y(k.r) + u / 2, u, k.dir, k.color, t, {
          pouring: s.phase === 'flow', eager: s.phase === 'ready' && s.pourIn < 3, happy: winAt >= 0, sleepy: false,
        });
      }
      for (const crop of s.crops) {
        const art = CROPS[Math.floor(hash(crop.c, crop.r, s.index) * 9)];
        const melt = crop.thawed ? Math.min(1, (s.t - crop.at) / 0.8) : 0;
        upright(X(crop.c), Y(crop.r), () => drawFrozen(ctx, X(crop.c), Y(crop.r), u, t, art, melt, crop.color, crop.thawed ? s.t - crop.at - 0.8 : 99));
      }
      // drips and puddles where cocoa waits at an open end
      for (const p of puddles) drawPuddle(ctx, X(p.c) + u / 2 + DX[p.side] * u / 2, Y(p.r) + u / 2 + DY[p.side] * u / 2, u, COCOA[p.colour] ?? CANDY.chocolate, Math.min(1, (time - p.at) / 1.5));
      for (const f of s.fronts) {
        if (f.state !== 'door') continue;
        const ex = X(f.c) + u / 2 + DX[f.side] * u / 2, ey = Y(f.r) + u / 2 + DY[f.side] * u / 2;
        const waited = s.t - f.at;
        if (waited > 0.3) drawDrip(ctx, ex, ey, u, COCOA[f.color] ?? CANDY.chocolate, t, Math.min(1, waited / GRACE));
      }
      // effects
      for (const p of fx) {
        const k = p.life / p.max;
        const px = X(p.x), py = Y(p.y);
        ctx.globalAlpha = Math.min(1, k * 1.5);
        if (p.kind === 'ring') {
          ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(2, u * 0.06);
          ctx.beginPath(); ctx.arc(px, py, u * (0.8 - k * 0.4), 0, TAU); ctx.stroke();
        } else if (p.kind === 'spark') sparkle(ctx, px, py - (1 - k) * u * 0.4, u * 0.14, time * 8 + p.x, p.c);
        else if (p.kind === 'puff') {
          ctx.fillStyle = rgba('#ffffff', 0.7);
          for (let i = 0; i < 5; i++) { const a = i * TAU / 5; ctx.beginPath(); ctx.arc(px + Math.cos(a) * u * 0.5 * (1 - k), py + Math.sin(a) * u * 0.5 * (1 - k), u * 0.08 * k + 1, 0, TAU); ctx.fill(); }
        } else if (p.kind === 'steam') {
          ctx.strokeStyle = rgba('#ffffff', 0.85); ctx.lineWidth = Math.max(1.5, u * 0.05); ctx.lineCap = 'round';
          for (let i = -1; i <= 1; i++) { const sx = px + i * u * 0.18, sy = py - (1 - k) * u * 0.5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + u * 0.1, sy - u * 0.1, sx, sy - u * 0.2); ctx.stroke(); }
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (s.level.round) drawGlobe(ctx, s, ox, oy, u, t);
      // Things in screen squares (not turned): hover, flick arrows, the falling piece, the line of next pieces.
      drawHelpers(ctx, s, scene.hover, ox, oy, u, t);
      if (s.mode !== 'turn') drawQueue(ctx, s, view, t);
      if (winAt >= 0) {
        for (let i = 0; i < 14; i++) sparkle(ctx, ox + hash(i, 5) * s.cols * u, oy + hash(i, 6) * s.rows * u, u * 0.22, time * 4 + i, [CANDY.lemon, CANDY.bubblegum, CANDY.mint][i % 3]);
      }
    },
  };
  return scene;
}

function drawSky(ctx, s, W, H, t, sunny) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, s.level.rainbow ? mix(CANDY.grape, CANDY.sky, 0.55) : CANDY.sky);
  g.addColorStop(1, CANDY.cream);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // gentle snow, drifting (it slows and stops once every crop is warm)
  const n = sunny ? 0 : 70;
  for (let i = 0; i < n; i++) {
    const sp = 18 + hash(i, 2) * 30;
    const x = (hash(i, 1) * W + Math.sin(t * 0.7 + i) * 14) % W;
    const y = ((t * sp + hash(i, 3) * H) % (H + 20)) - 10;
    const r = 1.5 + hash(i, 4) * 3;
    ctx.fillStyle = rgba('#ffffff', 0.55 + hash(i, 5) * 0.35);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}

/** The snowbank the field sits on (a round dish under the snow globe). */
function drawFieldBase(ctx, s, ox, oy, u, t) {
  const w = s.cols * u, h = s.rows * u;
  if (s.level.round) {
    const cx = ox + w / 2, cy = oy + h / 2, R = w / 2 + u * 0.35;
    // the globe's candy stand
    const by = cy + R * 0.95;
    rrect(ctx, cx - R * 0.62, by, R * 1.24, u * 0.9, u * 0.3);
    ctx.fillStyle = CANDY.chocolate; ctx.fill();
    outline(ctx, CANDY.darkChocolate, Math.max(1.5, u * 0.04));
    ctx.fillStyle = CANDY.strawberry;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(cx - R * 0.5 + i * R * 0.2, by + u * 0.45, u * 0.09, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
    ctx.fillStyle = rgba('#ffffff', 0.75); ctx.fill();
    return;
  }
  shadow(ctx, ox + w / 2 + u * 0.1, oy + h + u * 0.2, w * 0.55, u * 0.35, 0.18);
  rrect(ctx, ox - u * 0.22, oy - u * 0.22, w + u * 0.44, h + u * 0.44, u * 0.35);
  ctx.fillStyle = s.mode === 'ice' ? mix(CANDY.sky, '#ffffff', 0.55) : '#ffffff';
  ctx.fill();
  outline(ctx, mix(CANDY.sky, CANDY.blueberry, 0.4), Math.max(2, u * 0.05));
}

function drawTiles(ctx, s, X, Y, u, t) {
  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < s.cols; c++) {
      const cell = s.cells[r * s.cols + c];
      if (cell && cell.t === 'void') continue;
      let col;
      if (s.level.rainbow) col = rgba(RAINBOW[(c + r) % 6], 0.16 + 0.06 * Math.sin(t * 0.8 + c * 0.7 + r));
      else if (s.mode === 'ice') col = rgba(CANDY.sky, (c + r) % 2 ? 0.34 : 0.24);
      else col = rgba(CANDY.sky, (c + r) % 2 ? 0.2 : 0.12);
      ctx.fillStyle = col;
      rrect(ctx, X(c) + u * 0.03, Y(r) + u * 0.03, u * 0.94, u * 0.94, u * 0.14);
      ctx.fill();
      if (s.mode === 'ice' && (c * 3 + r) % 4 === 0) {
        ctx.strokeStyle = rgba('#ffffff', 0.7);
        ctx.lineWidth = Math.max(1, u * 0.025);
        ctx.beginPath(); ctx.moveTo(X(c) + u * 0.2, Y(r) + u * 0.35); ctx.lineTo(X(c) + u * 0.38, Y(r) + u * 0.17); ctx.stroke();
      }
    }
  }
}

function drawPuddle(ctx, x, y, u, colour, k) {
  const rx = u * (0.15 + 0.3 * ease.out(k)), ry = rx * 0.55;
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.08, rx, ry, 0, 0, TAU); ctx.fill();
  outline(ctx, colour, Math.max(1, u * 0.02));
  ctx.fillStyle = rgba('#ffffff', 0.3);
  ctx.beginPath(); ctx.ellipse(x - rx * 0.3, y + u * 0.08 - ry * 0.3, rx * 0.3, ry * 0.25, 0, 0, TAU); ctx.fill();
}

function drawDrip(ctx, x, y, u, colour, t, k) {
  const fall = (t * 1.6) % 1;
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(x, y, u * 0.08, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1 - fall;
  ctx.beginPath(); ctx.arc(x, y + fall * u * 0.3, u * (0.04 + 0.03 * k), 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawGlobe(ctx, s, ox, oy, u, t) {
  const w = s.cols * u;
  const cx = ox + w / 2, cy = oy + s.rows * u / 2, R = w / 2 + u * 0.35;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
  ctx.strokeStyle = rgba(CANDY.sky, 0.8);
  ctx.lineWidth = Math.max(3, u * 0.12);
  ctx.stroke();
  // snow swirling round inside the glass
  ctx.clip();
  for (let i = 0; i < 40; i++) {
    const a = hash(i, 7) * TAU + t * (0.15 + hash(i, 8) * 0.2), rr = R * (0.2 + hash(i, 9) * 0.78);
    ctx.fillStyle = rgba('#ffffff', 0.75);
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr + Math.sin(t + i) * u * 0.1, 1.5 + hash(i, 10) * 2.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // a shine on the glass, top-left
  ctx.strokeStyle = rgba('#ffffff', 0.65);
  ctx.lineWidth = Math.max(3, u * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, Math.PI * 1.08, Math.PI * 1.38); ctx.stroke();
}

/** Hover marks, ice flick arrows and the falling rain piece: drawn in screen squares. */
function drawHelpers(ctx, s, hover, ox, oy, u, t) {
  const X = (c) => ox + c * u, Y = (r) => oy + r * u;
  const live = s.phase !== 'done';
  if (s.mode === 'ice' && live) {
    for (const dir of [0, 1, 2, 3]) {
      const lines = dir % 2 ? s.rows : s.cols;
      for (let line = 0; line < lines; line++) {
        const to = landingOf(s, dir, line);
        if (!to) continue;
        const gx = dir === 1 ? -0.55 : dir === 3 ? s.cols + 0.55 : line + 0.5;
        const gy = dir === 2 ? -0.55 : dir === 0 ? s.rows + 0.55 : line + 0.5;
        const on = hover && Math.floor(gx) === hover.x && Math.floor(gy) === hover.y;
        if (on) {
          drawPipe(ctx, X(gx) - u / 2, Y(gy) - u / 2, u, s.queue[0].o, { alpha: 0.9 });
          drawPipe(ctx, X(to.c), Y(to.r), u, s.queue[0].o, { alpha: 0.35 });
        } else drawArrow(ctx, X(gx), Y(gy), u, dir, t + line * 0.3);
      }
    }
  }
  if (s.mode === 'rain' && s.fall) {
    const f = s.fall;
    const lr = landRow(s, f.c);
    if (lr >= 0 && live) drawPipe(ctx, X(f.c), Y(lr), u, f.o, { alpha: 0.25 });
    drawPipe(ctx, X(f.c), Y(f.r + Math.min(f.t, 1)), u, f.o);
  }
  if (!hover || !live) return;
  const inside = hover.x >= 0 && hover.y >= 0 && hover.x < s.cols && hover.y < s.rows;
  if (!inside) return;
  ctx.strokeStyle = rgba(CANDY.lemon, 0.95);
  ctx.lineWidth = Math.max(2, u * 0.06);
  rrect(ctx, X(hover.x) + u * 0.04, Y(hover.y) + u * 0.04, u * 0.92, u * 0.92, u * 0.16);
  ctx.stroke();
  if (s.mode === 'queue' && !spinning(s)) drawPipe(ctx, X(hover.x), Y(hover.y), u, s.queue[0].o, { alpha: 0.45 });
}

function drawArrow(ctx, x, y, u, dir, t) {
  const nudge = Math.sin(t * 3) * u * 0.05;
  ctx.save();
  ctx.translate(x + DX[dir] * nudge, y + DY[dir] * nudge);
  ctx.rotate(dir * Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(0, -u * 0.22); ctx.lineTo(u * 0.2, u * 0.06); ctx.lineTo(u * 0.08, u * 0.06); ctx.lineTo(u * 0.08, u * 0.2);
  ctx.lineTo(-u * 0.08, u * 0.2); ctx.lineTo(-u * 0.08, u * 0.06); ctx.lineTo(-u * 0.2, u * 0.06); ctx.closePath();
  ctx.fillStyle = rgba(CANDY.blueberry, 0.75);
  ctx.fill();
  outline(ctx, CANDY.blueberry, Math.max(1, u * 0.025));
  ctx.restore();
}

/** The line of next pieces, on the left: the first one big. */
function drawQueue(ctx, s, view, t) {
  const { u, ox, oy, gx } = view;
  const x = ox - gx * u - 2.35 * u;
  const y = oy + (s.rows - 5.4) / 2 * u;
  rrect(ctx, x, y, 2.1 * u, 5.4 * u, u * 0.35);
  ctx.fillStyle = rgba(CANDY.cream, 0.92);
  ctx.fill();
  outline(ctx, CANDY.caramel, Math.max(1.5, u * 0.04));
  ctx.fillStyle = CANDY.chocolate;
  ctx.font = `800 ${Math.max(10, u * 0.3)}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(s.mode === 'rain' ? 'COMING' : 'NEXT', x + 1.05 * u, y + 0.42 * u);
  // the first: big, in a glowing slot
  const big = 1.5 * u;
  rrect(ctx, x + 0.3 * u, y + 0.6 * u, big, big, u * 0.25);
  ctx.fillStyle = rgba(CANDY.lemon, 0.35 + 0.1 * Math.sin(t * 3));
  ctx.fill();
  if (s.queue[0]) drawPipe(ctx, x + 0.3 * u, y + 0.6 * u, big, s.queue[0].o);
  for (let i = 1; i < QUEUE_LEN; i++) {
    const q = s.queue[i];
    if (q) drawPipe(ctx, x + 0.55 * u, y + (1.05 + i * 1.05) * u, u, q.o, { alpha: 0.85 });
  }
}
