// Sugar Blocks: drawing. The well is a deep crack in the farm's ground,
// with candy blocks falling into it; rubble rows are cracked soil. A
// see-through ghost shows where the blocks will land, and the next pieces
// wait at the side. Mended rows flash and sparkle away.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as K from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { outline, shade, mix, rrect, sparkle, hash } from '../art/kit.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
/** One colour per piece kind (I O T S Z J L), then rubble. */
export const BLOCK_COLOURS = [CANDY.sky, CANDY.lemon, CANDY.grape, CANDY.lime, CANDY.cherry, CANDY.blueberry, CANDY.tangerine, EARTH.soilLight];
const SEEN = K.ROWS - K.HIDDEN;

/** Where the well sits: cells are u px; the next pieces go to its right (or below, if narrow). */
export function fit(W, H, pad = {}) {
  const top = pad.top ?? 0, bottom = pad.bottom ?? 0, side = pad.side ?? 0;
  const ah = Math.max(60, H - top - bottom), aw = Math.max(60, W - side * 2);
  const u = Math.max(6, Math.floor(Math.min(ah / (SEEN + 1), aw / (K.COLS + 6.5))));
  const ww = K.COLS * u;
  const ox = Math.round((W - ww - u * 5.5) / 2);
  const oy = Math.round(top + (ah - SEEN * u) / 2);
  return { u, ox, oy, nx: ox + ww + u * 1.2 };
}

/** A candy block (or a lump of rubble) filling the cell at x, y. */
export function drawBlock(ctx, x, y, u, c, alpha = 1, seed = 0) {
  const col = BLOCK_COLOURS[c] ?? CANDY.cream;
  const p = Math.max(1, u * 0.05), r = u * 0.22;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = col;
  rrect(ctx, x + p, y + p, u - p * 2, u - p * 2, r);
  ctx.fill();
  if (c === 7) {
    // Rubble: cracked soil with a pebble.
    ctx.strokeStyle = shade(col, 0.45);
    ctx.lineWidth = Math.max(1, u * 0.05);
    ctx.beginPath();
    const k = hash(seed, 3);
    ctx.moveTo(x + u * (0.2 + k * 0.3), y + p);
    ctx.lineTo(x + u * 0.5, y + u * 0.45);
    ctx.lineTo(x + u * (0.35 + k * 0.4), y + u - p);
    ctx.stroke();
    ctx.fillStyle = EARTH.stone;
    ctx.beginPath(); ctx.arc(x + u * (0.25 + 0.5 * hash(seed, 5)), y + u * 0.7, u * 0.08, 0, TAU); ctx.fill();
  } else {
    // Candy: a shiny top-left, a darker bottom-right edge.
    ctx.fillStyle = rgba('#ffffff', 0.42);
    rrect(ctx, x + u * 0.16, y + u * 0.13, u * 0.5, u * 0.2, u * 0.1);
    ctx.fill();
    ctx.fillStyle = rgba(shade(col, 0.5), 0.25);
    rrect(ctx, x + p, y + u * 0.72, u - p * 2, u * 0.24, r * 0.6);
    ctx.fill();
  }
  rrect(ctx, x + p, y + p, u - p * 2, u - p * 2, r);
  outline(ctx, shade(col, 0.35), Math.max(1.2, u * 0.06));
  ctx.globalAlpha = 1;
}

/** A whole piece in a small box (the "next" list). */
export function drawPiece(ctx, kind, x, y, u) {
  const p = K.PIECES[kind];
  const cells = K.shape(kind, 0);
  const minX = Math.min(...cells.map((c) => c[0])), maxX = Math.max(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1])), maxY = Math.max(...cells.map((c) => c[1]));
  const w = (maxX - minX + 1) * u, h = (maxY - minY + 1) * u;
  for (const [cx, cy] of cells) drawBlock(ctx, x - w / 2 + (cx - minX) * u, y - h / 2 + (cy - minY) * u, u, p.c);
}

// ---- The scene ----------------------------------------------------------------------------------

export function createScene() {
  let flashes = [];   // { y (row), age }
  let bits = [];
  let shake = 0;
  let time = 0;
  let view = { u: 20, ox: 0, oy: 0, nx: 0 };
  return {
    get view() { return view; },
    reset() { flashes = []; bits = []; shake = 0; },
    onEvent(e) {
      if (e.type === 'lines') {
        for (const y of e.rows) {
          flashes.push({ y, age: 0 });
          for (let x = 0; x < K.COLS; x++) bits.push({ x: x + 0.5, y: y - K.HIDDEN + 0.5, vx: (hash(x, y) - 0.5) * 6, vy: -3 - hash(y, x) * 3, life: 0.8, star: x % 3 === 0, c: BLOCK_COLOURS[x % 7] });
        }
      }
      if (e.type === 'shake') shake = 0.5;
      if (e.type === 'topout') shake = 0.9;
      if (e.type === 'drop' && e.rows > 2) shake = Math.max(shake, 0.12);
    },
    update(dt) {
      time += dt;
      shake = Math.max(0, shake - dt);
      for (const f of flashes) f.age += dt;
      flashes = flashes.filter((f) => f.age < 0.45);
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 9 * dt; b.life -= dt; }
      bits = bits.filter((b) => b.life > 0);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      view = fit(W, H, pad);
      const { u, oy, nx } = view;
      const ox = view.ox + (shake > 0 ? Math.sin(time * 70) * shake * u * 0.3 : 0);
      // Sky, then the farm's ground all round the crack.
      const sky = ctx.createLinearGradient(0, 0, 0, oy + u);
      sky.addColorStop(0, CANDY.sky);
      sky.addColorStop(1, mix(CANDY.sky, CANDY.cream, 0.6));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = EARTH.grass;
      ctx.fillRect(0, oy - u * 0.6, W, H);
      ctx.fillStyle = EARTH.grassDark;
      ctx.fillRect(0, oy - u * 0.6, W, u * 0.2);
      ctx.fillStyle = EARTH.soil;
      ctx.fillRect(0, oy + u * 0.4, W, H);
      // The crack (the well): deep dark soil with jagged sides.
      const ww = K.COLS * u, wh = SEEN * u;
      ctx.fillStyle = EARTH.soilDark;
      ctx.beginPath();
      ctx.moveTo(ox - u * 0.3, oy - u * 0.6);
      for (let i = 0; i <= SEEN; i++) ctx.lineTo(ox - u * (0.2 + 0.25 * hash(i, 1)), oy + i * u);
      ctx.lineTo(ox + ww / 2, oy + wh + u * 0.4);
      for (let i = SEEN; i >= 0; i--) ctx.lineTo(ox + ww + u * (0.2 + 0.25 * hash(i, 2)), oy + i * u);
      ctx.lineTo(ox + ww + u * 0.3, oy - u * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mix(EARTH.soilDark, CANDY.licorice, 0.5);
      ctx.fillRect(ox, oy, ww, wh);
      // Faint grid.
      ctx.strokeStyle = rgba('#ffffff', 0.05);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < K.COLS; x++) { ctx.moveTo(ox + x * u, oy); ctx.lineTo(ox + x * u, oy + wh); }
      for (let y = 1; y < SEEN; y++) { ctx.moveTo(ox, oy + y * u); ctx.lineTo(ox + ww, oy + y * u); }
      ctx.stroke();

      const cy = (row) => oy + (row - K.HIDDEN) * u;
      // Blocks already down.
      for (let y = K.HIDDEN; y < K.ROWS; y++) {
        for (let x = 0; x < K.COLS; x++) {
          const c = s.grid[y][x];
          if (c) drawBlock(ctx, ox + x * u, cy(y), u, c.c, 1, y * 31 + x);
        }
      }
      // The falling piece, and its ghost.
      const p = s.piece;
      if (p && s.phase === 'play') {
        const gy = K.ghostY(s);
        for (const [x, y] of K.cellsOf(p.kind, p.r, p.x, gy)) if (y >= K.HIDDEN) {
          ctx.strokeStyle = rgba(BLOCK_COLOURS[K.PIECES[p.kind].c], 0.7);
          ctx.lineWidth = Math.max(1.5, u * 0.07);
          rrect(ctx, ox + x * u + u * 0.1, cy(y) + u * 0.1, u * 0.8, u * 0.8, u * 0.18);
          ctx.stroke();
        }
        for (const [x, y] of K.cellsOf(p.kind, p.r, p.x, p.y)) if (y >= K.HIDDEN) drawBlock(ctx, ox + x * u, cy(y), u, K.PIECES[p.kind].c);
      }
      // Mended rows flash white.
      for (const f of flashes) {
        ctx.fillStyle = rgba('#ffffff', 0.85 * (1 - f.age / 0.45));
        ctx.fillRect(ox, cy(f.y), ww, u);
      }
      for (const b of bits) {
        const x = ox + b.x * u, y = oy + b.y * u;
        ctx.globalAlpha = Math.min(1, b.life * 2);
        if (b.star) sparkle(ctx, x, y, u * 0.35, time * 5 + b.x, CANDY.lemon);
        else { ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(x, y, u * 0.1, 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      if (s.phase === 'ouch') {
        ctx.fillStyle = rgba(CANDY.cream, 0.25 + 0.15 * Math.sin(time * 12));
        ctx.fillRect(ox, oy, ww, wh);
      }

      // Next pieces.
      ctx.fillStyle = rgba(CANDY.cream, 0.92);
      rrect(ctx, nx, oy, u * 4.6, u * 10.5, u * 0.5);
      ctx.fill();
      outline(ctx, CANDY.caramel, 2);
      ctx.fillStyle = CANDY.chocolate;
      ctx.font = `800 ${Math.round(u * 0.7)}px "Baloo 2", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEXT', nx + u * 2.3, oy + u * 0.8);
      s.next.slice(0, 3).forEach((kind, i) => drawPiece(ctx, kind, nx + u * 2.3, oy + u * (2.6 + i * 2.8), i ? u * 0.6 : u * 0.8));
      if (s.level.shake && s.phase === 'play') {
        const k = s.shakeT / s.level.shake;
        ctx.fillStyle = rgba(CANDY.cream, 0.92);
        rrect(ctx, nx, oy + u * 11, u * 4.6, u * 2.2, u * 0.5);
        ctx.fill();
        ctx.fillStyle = CANDY.chocolate;
        ctx.font = `800 ${Math.round(u * 0.5)}px "Baloo 2", system-ui, sans-serif`;
        ctx.fillText('RUMBLE', nx + u * 2.3, oy + u * 11.6);
        ctx.fillStyle = EARTH.soilLight;
        rrect(ctx, nx + u * 0.4, oy + u * 12.3, u * 3.8, u * 0.45, u * 0.22);
        ctx.fill();
        ctx.fillStyle = k > 0.8 ? CANDY.cherry : CANDY.tangerine;
        rrect(ctx, nx + u * 0.4, oy + u * 12.3, Math.max(u * 0.45, u * 3.8 * k), u * 0.45, u * 0.22);
        ctx.fill();
      }
      void t;
    },
  };
}
