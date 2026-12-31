// Jawbreaker Bounce: drawing. The board (B.BOARD) scaled to fit: a soft sky,
// the candy bricks at the top, the wafer paddle, the jawbreaker(s), falling
// treats, and the crops along the bottom that the paddle is keeping safe.
// The strange levels add a gumball moon (it dozes off when nothing's been hit
// for a while), shy sweets with eyes that hop away, and a round room with the
// paddle curved round its edge.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as B from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, outline, shade, mix, gloss, shadow, rrect, sparkle, poly, hash } from '../art/kit.js';
import { CROPS, drawCrop } from '../art/crops.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
/** Plain bricks take their colour from their row. */
export const ROW_COLOURS = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.mint, CANDY.sky, CANDY.grape, CANDY.bubblegum];
export const POWER_LOOK = {
  wide: { c: CANDY.lemon, label: 'wide' },
  multi: { c: CANDY.grape, label: 'three' },
  slow: { c: CANDY.mint, label: 'slow' },
  life: { c: CANDY.cherry, label: 'try' },
};
const SPRINKLE_DOTS = [CANDY.cherry, CANDY.lemon, CANDY.bubblegum, '#ffffff', CANDY.grape];
const CROP_ROW = [0, 3, 1, 7, 2, 5, 0, 3, 1, 7, 5, 2, 0, 3, 1, 7];

/** room: extra board px to leave at the sides and the top (for the box's walls). */
export function fit(W, H, pad = {}, room = 0) {
  const top = pad.top ?? 0, bottom = pad.bottom ?? 0, side = pad.side ?? 0;
  const aw = Math.max(50, W - side * 2), ah = Math.max(50, H - top - bottom);
  const k = Math.min(aw / (B.BOARD.w + room * 2), ah / (B.BOARD.h + room));
  return { k, ox: (W - B.BOARD.w * k) / 2, oy: top + (ah - (B.BOARD.h - room) * k) / 2 };
}

// ---- Pieces (board px) ------------------------------------------------------------------------

/** Eyes on a shy sweet, looking at (lx, ly); worried while it's still shy. */
function drawEyes(ctx, k, lx, ly, t) {
  const cy = k.y + k.h * 0.5;
  const blink = Math.sin(t * 1.3 + k.id * 2.7) > 0.985;
  for (const s of [-1, 1]) {
    const ex = k.x + k.w / 2 + s * 12;
    if (blink) { ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - 5, cy); ctx.lineTo(ex + 5, cy); ctx.stroke(); continue; }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex, cy, 6.5, 0, TAU); ctx.fill();
    outline(ctx, shade(CANDY.mint, 0.5), 1.2);
    const a = Math.atan2(ly - cy, lx - ex);
    ctx.fillStyle = CANDY.licorice;
    ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 2.6, cy + Math.sin(a) * 2.6, 3.2, 0, TAU); ctx.fill();
    if (k.shy) {
      // Worried brows.
      ctx.strokeStyle = shade(CANDY.mint, 0.55); ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - s * 6, cy - 8); ctx.lineTo(ex + s * 4, cy - 11); ctx.stroke();
    }
  }
  if (k.shy) {
    ctx.fillStyle = rgba(CANDY.strawberry, 0.45);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k.x + k.w / 2 + s * 25, cy + 5, 5, 3, 0, 0, TAU); ctx.fill(); }
  }
}

export function drawBrick(ctx, k, t, look = null) {
  const { x, y, w, h } = k;
  const r = h * 0.35;
  ctx.fillStyle = rgba(CANDY.darkChocolate, 0.15);
  rrect(ctx, x + 2, y + 4, w, h, r);
  ctx.fill();
  if (k.kind === '#') {
    ctx.fillStyle = CANDY.licorice;
    rrect(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.strokeStyle = mix(CANDY.licorice, '#ffffff', 0.25);
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + (w * i) / 6, y + 4); ctx.lineTo(x + (w * i) / 6 - 4, y + h - 4); ctx.stroke(); }
    ctx.fillStyle = rgba('#ffffff', 0.18);
    ctx.fillRect(x + 6, y + 3, w - 12, 4);
    return;
  }
  if (k.kind === '3') {
    // Rock candy: a crystal lump, more cracked each hit.
    const c = k.hp >= 3 ? CANDY.sky : k.hp === 2 ? mix(CANDY.sky, CANDY.grape, 0.4) : CANDY.grape;
    ctx.fillStyle = c;
    rrect(ctx, x, y, w, h, 6);
    ctx.fill();
    const facet = (pts, a) => {
      ctx.fillStyle = rgba('#ffffff', a);
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.fill();
    };
    facet([[x + 6, y + 4], [x + w * 0.4, y + 4], [x + w * 0.3, y + h - 6]], 0.35);
    facet([[x + w * 0.55, y + 5], [x + w - 8, y + 6], [x + w * 0.7, y + h - 5]], 0.25);
    rrect(ctx, x, y, w, h, 6);
    outline(ctx, shade(c, 0.4), 1.6);
    cracks(ctx, k);
    return;
  }
  const base = k.kind === 's' ? CANDY.mint : k.kind === '*' ? CANDY.gold : k.kind === '2' ? CANDY.strawberry : ROW_COLOURS[k.r % ROW_COLOURS.length];
  if (k.kind === '2') {
    // A wrapped sweet: twisted ends.
    for (const s of [-1, 1]) {
      const ex = s < 0 ? x + 4 : x + w - 4;
      poly(ctx, [[ex, y + h / 2], [ex - s * 12, y + 1], [ex - s * 12, y + h - 1]], CANDY.cream, 1.2);
    }
    ctx.fillStyle = base;
    rrect(ctx, x + 10, y, w - 20, h, r);
    ctx.fill();
    ctx.save();
    rrect(ctx, x + 10, y, w - 20, h, r);
    ctx.clip();
    ctx.strokeStyle = rgba(CANDY.cream, 0.8);
    ctx.lineWidth = 4;
    for (let i = -2; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + 10 + i * 14, y + h); ctx.lineTo(x + 10 + i * 14 + h, y); ctx.stroke(); }
    ctx.restore();
    rrect(ctx, x + 10, y, w - 20, h, r);
    outline(ctx, shade(base, 0.4), 1.6);
    cracks(ctx, k);
    return;
  }
  ctx.fillStyle = base;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.fillStyle = rgba('#ffffff', 0.4);
  rrect(ctx, x + 5, y + 3, w - 10, h * 0.28, h * 0.14);
  ctx.fill();
  rrect(ctx, x, y, w, h, r);
  outline(ctx, shade(base, 0.4), 1.6);
  if (k.kind === '*') sparkle(ctx, x + w * 0.5, y + h * 0.5, 10, t * 4 + k.id, '#ffffff');
  if (k.kind === 's') drawEyes(ctx, k, look?.x ?? x + w / 2, look?.y ?? y + 200, t);
}

/** The gumball moon, with a face; eyes shut (and a z) when it's sleepy. */
export function drawMoon(ctx, M, t, sleepy) {
  // Its pull: faint rings drifting inwards.
  ctx.strokeStyle = rgba('#ffffff', sleepy ? 0.12 : 0.3);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 9]);
  for (let i = 0; i < 3; i++) {
    const k = 1 - ((t * 0.35 + i / 3) % 1);
    ctx.beginPath(); ctx.arc(M.x, M.y, M.r * (1.25 + k * 1.6), t * 0.3 * (i % 2 ? 1 : -1), t * 0.3 * (i % 2 ? 1 : -1) + TAU); ctx.stroke();
  }
  ctx.setLineDash([]);
  ball(ctx, M.x, M.y, M.r, CANDY.sky, { line: 2 });
  for (let i = 0; i < 9; i++) {
    const a = hash(i, 3) * TAU, d = M.r * (0.3 + 0.55 * hash(i, 4));
    ctx.fillStyle = SPRINKLE_DOTS[i % SPRINKLE_DOTS.length];
    ctx.save(); ctx.translate(M.x + Math.cos(a) * d, M.y + Math.sin(a) * d); ctx.rotate(a * 3);
    ctx.fillRect(-4, -1.5, 8, 3); ctx.restore();
  }
  const ink = shade(CANDY.sky, 0.6);
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ex = M.x + s * M.r * 0.3, ey = M.y - M.r * 0.12;
    if (sleepy) { ctx.beginPath(); ctx.arc(ex, ey - 2, M.r * 0.11, 0.2, Math.PI - 0.2); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(ex, ey, M.r * 0.08, 0, TAU); ctx.fill(); }
  }
  ctx.beginPath(); ctx.arc(M.x, M.y + M.r * 0.18, M.r * 0.18, 0.15, Math.PI - 0.15); ctx.stroke();
  if (sleepy) {
    ctx.fillStyle = rgba('#ffffff', 0.85);
    ctx.font = `bold ${Math.round(M.r * 0.45)}px sans-serif`;
    ctx.fillText('z', M.x + M.r * 0.8, M.y - M.r * 0.8 - Math.sin(t * 2) * 4);
  }
}

/** The paddle bent round the edge of a round room. */
export function drawArcPaddle(ctx, O, a, w) {
  const half = w / 2 / O.R, r = O.R;
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(CANDY.cookie, 0.45);
  ctx.lineWidth = B.PADDLE.h + 4;
  ctx.beginPath(); ctx.arc(O.x, O.y, r, a - half, a + half); ctx.stroke();
  ctx.strokeStyle = CANDY.cookie;
  ctx.lineWidth = B.PADDLE.h;
  ctx.beginPath(); ctx.arc(O.x, O.y, r, a - half, a + half); ctx.stroke();
  ctx.strokeStyle = rgba(CANDY.cream, 0.6);
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(O.x, O.y, r - B.PADDLE.h * 0.25, a - half * 0.9, a + half * 0.9); ctx.stroke();
  ctx.lineCap = 'butt';
}

/** The candy box, from the level with holes on: thick candy-cane walls, with the holes glowing. */
export function drawBox(ctx, s, t) {
  const W = B.BOARD.w, bottom = B.PADDLE.y - 20, T = 12, G = s.level.gaps;
  const wall = (x0, y0, x1, y1) => {
    if (Math.hypot(x1 - x0, y1 - y0) < 4) return;
    ctx.lineCap = 'round';
    for (const [w, c] of [[T + 4, shade(CANDY.cherry, 0.45)], [T, CANDY.cherry]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    ctx.lineCap = 'butt'; ctx.strokeStyle = CANDY.cream; ctx.lineWidth = T; ctx.setLineDash([11, 15]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = rgba('#ffffff', 0.45); ctx.lineWidth = 2.5; const q = -T * 0.25; ctx.beginPath(); ctx.moveTo(x0 + q, y0 + q); ctx.lineTo(x1 + q, y1 + q); ctx.stroke();
  };
  const hole = (x0, y0, x1, y1) => { // (a soft pink glow: this way out!)
    ctx.strokeStyle = rgba(CANDY.strawberry, 0.35 + 0.2 * Math.sin(t * 4)); ctx.lineWidth = 9; ctx.setLineDash([4, 13]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
  };
  for (const [side, x] of [['l', -T / 2], ['r', W + T / 2]]) {
    const g = G[side]; if (!g) { wall(x, 0, x, bottom); continue; }
    hole(x, g[0] + 16, x, g[1] - 16); wall(x, 0, x, g[0] - T / 2); wall(x, g[1] + T / 2, x, bottom);
  }
  if (G.t) { hole(G.t[0] + 16, -T / 2, G.t[1] - 16, -T / 2); wall(0, -T / 2, G.t[0] - T / 2, -T / 2); wall(G.t[1] + T / 2, -T / 2, W, -T / 2); } else wall(0, -T / 2, W, -T / 2);
}
/** The guard paddles: short wafers standing in front of the holes. */
export function drawGuards(ctx, s) {
  const at = B.guards(s), len = s.level.guard, w = B.GUARD_W;
  for (const [side, v] of Object.entries(at)) {
    const flat = side === 't', x = side === 'l' ? B.GUARD_IN : side === 'r' ? B.BOARD.w - B.GUARD_IN : v, y = flat ? B.GUARD_IN : v;
    const [bw, bh] = flat ? [len, w] : [w, len];
    shadow(ctx, x + 5, y + bh / 2 + 5, bw / 2, 4, 0.18);
    rrect(ctx, x - bw / 2, y - bh / 2, bw, bh, w / 2); ctx.fillStyle = mix(CANDY.mint, '#ffffff', 0.15); ctx.fill();
    rrect(ctx, x - bw / 2 + 3, y - bh / 2 + 3, flat ? bw - 6 : 3.5, flat ? 3.5 : bh - 6, 1.7); ctx.fillStyle = rgba('#ffffff', 0.65); ctx.fill();
    rrect(ctx, x - bw / 2, y - bh / 2, bw, bh, w / 2); outline(ctx, shade(CANDY.mint, 0.45), 2);
  }
}

function cracks(ctx, k) {
  const n = k.max - k.hp;
  if (n <= 0) return;
  ctx.strokeStyle = rgba(CANDY.licorice, 0.55);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < n; i++) {
    const sx = k.x + k.w * (0.3 + 0.4 * hash(k.id, i)), sy = k.y + 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 6, sy + k.h * 0.4);
    ctx.lineTo(sx - 3, sy + k.h * 0.65);
    ctx.lineTo(sx + 4, k.y + k.h - 3);
    ctx.stroke();
  }
}

export function drawPaddle(ctx, x, w) {
  const y = B.PADDLE.y, h = B.PADDLE.h;
  shadow(ctx, x + 6, y + h, w * 0.5, 6, 0.2);
  ctx.fillStyle = CANDY.cookie;
  rrect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.save();
  rrect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  ctx.clip();
  ctx.strokeStyle = shade(CANDY.cookie, 0.2);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = -w / 2 - h; i < w / 2 + h; i += 10) { ctx.moveTo(x + i, y - h); ctx.lineTo(x + i + h, y + h); ctx.moveTo(x + i + h, y - h); ctx.lineTo(x + i, y + h); }
  ctx.stroke();
  ctx.fillStyle = rgba(CANDY.cream, 0.55);
  ctx.fillRect(x - w / 2, y - h / 2, w, h * 0.3);
  ctx.restore();
  rrect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  outline(ctx, shade(CANDY.cookie, 0.45), 2);
}

export function drawJawbreaker(ctx, x, y, r, t = 0) {
  shadow(ctx, x + r * 0.4, y + r * 1.4, r * 0.8, r * 0.25, 0.15);
  ball(ctx, x, y, r, CANDY.bubblegum, { glossy: false, line: 1.6 });
  ctx.strokeStyle = rgba(CANDY.grape, 0.55);
  ctx.lineWidth = r * 0.16;
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, t, t + TAU * 0.7); ctx.stroke();
  ctx.strokeStyle = rgba(CANDY.lemon, 0.7);
  ctx.beginPath(); ctx.arc(x, y, r * 0.32, t + 2, t + 2 + TAU * 0.6); ctx.stroke();
  gloss(ctx, x, y, r, 0.8);
}

export function drawPower(ctx, q, t) {
  const look = POWER_LOOK[q.kind];
  const x = q.x, y = q.y, wob = Math.sin(t * 6 + q.x) * 0.15;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wob);
  ctx.fillStyle = look.c;
  rrect(ctx, -26, -13, 52, 26, 13);
  ctx.fill();
  outline(ctx, shade(look.c, 0.45), 1.6);
  ctx.fillStyle = rgba('#ffffff', 0.45);
  rrect(ctx, -20, -10, 40, 6, 3);
  ctx.fill();
  const ink = shade(look.c, 0.55);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (q.kind === 'wide') {
    ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(14, 2); ctx.moveTo(-14, 2); ctx.lineTo(-8, -4); ctx.moveTo(-14, 2); ctx.lineTo(-8, 8); ctx.moveTo(14, 2); ctx.lineTo(8, -4); ctx.moveTo(14, 2); ctx.lineTo(8, 8); ctx.stroke();
  } else if (q.kind === 'multi') {
    for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.arc(dx, 2, 4.5, 0, TAU); ctx.fill(); }
  } else if (q.kind === 'slow') {
    // A little snail.
    ctx.beginPath(); ctx.arc(2, 0, 7, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(2, 0, 3, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(12, 8); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-14, -1, -7, -11, 0, -4);
    ctx.bezierCurveTo(7, -11, 14, -1, 0, 9);
    ctx.fill();
  }
  ctx.restore();
}

// ---- The scene ----------------------------------------------------------------------------------

export function createScene() {
  let bits = [];
  let hops = new Map(); // shy sweets mid-hop: id -> { fx, fy, at }
  let shake = 0;
  let time = 0;
  let view = { k: 1, ox: 0, oy: 0 };
  return {
    get view() { return view; },
    reset() { bits = []; hops = new Map(); shake = 0; },
    onEvent(e) {
      if (e.type === 'smash') {
        const c = e.kind === '*' ? CANDY.gold : e.kind === '2' ? CANDY.strawberry : e.kind === '3' ? CANDY.grape : ROW_COLOURS[e.r % ROW_COLOURS.length];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU + hash(e.id, i);
          bits.push({ x: e.x, y: e.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 60, life: 0.7, c, r: 3 + (i % 3) });
        }
      }
      if (e.type === 'crack') for (let i = 0; i < 4; i++) bits.push({ x: e.x, y: e.y, vx: (i - 1.5) * 60, vy: -80, life: 0.4, c: CANDY.cream, r: 2 });
      if (e.type === 'miss') shake = 0.4;
      if (e.type === 'out') for (let i = 0; i < 8; i++) bits.push({ x: Math.max(6, Math.min(B.BOARD.w - 6, e.x)), y: Math.max(6, e.y), vx: (e.x < 0 ? 1 : e.x > B.BOARD.w ? -1 : 0) * 60 + (i - 3.5) * 30, vy: -120 - i * 12, life: 0.6, c: CANDY.bubblegum, r: 3, star: i % 2 > 0 });
      if (e.type === 'hop') {
        hops.set(e.id, { fx: e.fx, fy: e.fy, at: time });
        for (let i = 0; i < 5; i++) bits.push({ x: e.fx + 36, y: e.fy + 14, vx: (i - 2) * 50, vy: -120, life: 0.5, c: CANDY.mint, r: 3, star: true });
      }
      if (e.type === 'power') for (let i = 0; i < 6; i++) bits.push({ x: e.x, y: e.y ?? B.PADDLE.y - 20, vx: (i - 2.5) * 50, vy: -160, life: 0.6, c: CANDY.lemon, r: 3, star: true });
    },
    update(dt) {
      time += dt;
      shake = Math.max(0, shake - dt);
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 500 * dt; b.life -= dt; }
      bits = bits.filter((b) => b.life > 0);
    },
    toBoard(x, y) { return { x: (x - view.ox) / view.k, y: (y - view.oy) / view.k }; },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      view = fit(W, H, pad, s.level.gaps ? 24 : 0);
      const { k, ox, oy } = view;
      const BW = B.BOARD.w, BH = B.BOARD.h;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, mix(CANDY.grape, CANDY.sky, 0.6));
      sky.addColorStop(1, mix(CANDY.sky, CANDY.cream, 0.7));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      const gy = oy + (BH - 14) * k;
      ctx.fillStyle = EARTH.grass;
      ctx.fillRect(0, gy, W, H - gy);
      ctx.fillStyle = EARTH.soil;
      ctx.fillRect(0, gy + 10 * k, W, H);

      ctx.save();
      const sh = shake > 0 ? Math.sin(time * 60) * shake * 10 : 0;
      ctx.translate(ox + sh, oy);
      ctx.scale(k, k);
      // The play area (round, in a round room).
      const O = s.level.round;
      if (O) {
        ctx.fillStyle = rgba('#ffffff', 0.22);
        ctx.beginPath(); ctx.arc(O.x, O.y, O.R + B.PADDLE.h, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba('#ffffff', 0.55);
        ctx.lineWidth = 3;
        ctx.setLineDash([2, 12]);
        ctx.beginPath(); ctx.arc(O.x, O.y, O.R, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = rgba('#ffffff', 0.18);
        rrect(ctx, 0, 0, BW, BH - 14, 18);
        ctx.fill();
        ctx.strokeStyle = rgba('#ffffff', 0.55);
        ctx.lineWidth = 3;
        rrect(ctx, 0, 0, BW, BH - 14, 18);
        ctx.stroke();
      }
      if (s.level.gaps) drawBox(ctx, s, t);
      // Crops along the bottom.
      const n = CROP_ROW.length;
      for (let i = 0; i < n; i++) drawCrop(ctx, CROPS[CROP_ROW[i]], 30 + i * (BW - 60) / (n - 1), BH - 4, 0.45, 1, t, { phase: i * 1.3 });

      if (s.level.moon) drawMoon(ctx, s.level.moon, t, B.sleepy(s) && s.phase === 'play');
      const look = s.balls[0];
      for (const b of s.bricks) {
        const hp = hops.get(b.id);
        const k = hp ? Math.min(1, (time - hp.at) / 0.4) : 1;
        if (hp && k >= 1) hops.delete(b.id);
        if (k < 1) {
          // Mid-hop: an arc up and over, from where it was.
          const e = k * k * (3 - 2 * k);
          drawBrick(ctx, { ...b, x: hp.fx + (b.x - hp.fx) * e, y: hp.fy + (b.y - hp.fy) * e - Math.sin(k * Math.PI) * 50 }, t, look);
        } else drawBrick(ctx, b, t, look);
      }
      for (const q of s.powers) drawPower(ctx, q, t);
      if (O) drawArcPaddle(ctx, O, s.paddle.a, s.paddle.w);
      else drawPaddle(ctx, s.paddle.x, s.paddle.w);
      if (s.level.gaps) drawGuards(ctx, s);
      for (const b of s.balls) drawJawbreaker(ctx, b.x, b.y, (s.size ?? B.BALL_R) * 1.15, t * 3);
      if (s.phase === 'serve') {
        const b = s.balls[0];
        if (b) {
          // Which way it'll go: up, or in towards the middle of a round room.
          const a = O ? s.paddle.a + Math.PI : -Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
          const r0 = (s.size ?? B.BALL_R) + 8, r1 = r0 + 52 + Math.sin(t * 5) * 6;
          ctx.strokeStyle = rgba('#ffffff', 0.8);
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 8]);
          ctx.beginPath(); ctx.moveTo(b.x + ca * r0, b.y + sa * r0); ctx.lineTo(b.x + ca * r1, b.y + sa * r1); ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      for (const b of bits) {
        ctx.globalAlpha = Math.min(1, b.life * 2);
        if (b.star) sparkle(ctx, b.x, b.y, 8, time * 5, b.c);
        else { ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    },
  };
}
