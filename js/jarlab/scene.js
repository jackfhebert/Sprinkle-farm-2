// Jelly Jar: drawing. A big glass candy jar on a kitchen shelf, seen
// side-on, with a lilac grape-jelly glow behind. Jelly blobs are wobbly
// domes with happy faces (tough ones wear a shiny sugar shell; wiggly ones
// bob). Jelly beans are two rounded halves, each its own flavour; rainbow
// beans are striped, sprinkle bombs are speckled with a little fuse. A faint
// guide shows where the bean will land. Clears burst into sprinkles; a
// spill shows the beans tumbling out over the rim. The Upside-Down Jar is
// drawn turned over.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, SPRINKLES } from '../art/palette.js';
import { outline, mix, shade, rrect, litFill, gloss, ball, shadow } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { WILD, pieceCells, ghost } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** The flavours: strawberry, lemon, blueberry, mint. */
export const JELLY = [CANDY.strawberry, CANDY.lemon, CANDY.blueberry, CANDY.mint];
export const JELLY_NAMES = ['strawberry', 'lemon', 'blueberry', 'mint'];

/** A jelly blob filling a cell of size u at (x, y) (its top-left). */
export function drawBlob(ctx, x, y, u, c, t = 0, opts = {}) {
  const col = JELLY[c] ?? CANDY.grape;
  const wob = Math.sin(t * 3 + x * 0.05) * 0.04 + (opts.bob ?? 0);
  const cx = x + u / 2, base = y + u * 0.94;
  const w = u * (0.46 + wob), h = u * (0.8 - wob);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w, base);
  ctx.bezierCurveTo(cx - w, base - h * 1.05, cx + w, base - h * 1.05, cx + w, base);
  ctx.quadraticCurveTo(cx, base + u * 0.06, cx - w, base);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, cx, base - h * 0.5, u * 0.5, col);
  ctx.fill();
  outline(ctx, col, Math.max(1, u * 0.05));
  gloss(ctx, cx - w * 0.1, base - h * 0.55, u * 0.32, 0.7);
  if (opts.tough) {
    // a shiny sugar shell
    ctx.beginPath();
    ctx.ellipse(cx, base - h * 0.48, w * 1.05, h * 0.62, 0, 0, TAU);
    ctx.strokeStyle = rgba('#ffffff', 0.85);
    ctx.lineWidth = Math.max(1.5, u * 0.07);
    ctx.setLineDash([u * 0.12, u * 0.08]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const s = u / 40;
  ctx.translate(cx, base - h * 0.42);
  ctx.scale(s, s);
  eyes(ctx, 0, 0, 6, 2.6, t + x);
  smile(ctx, 0, 7, 3.5);
  ctx.restore();
}

/** One half of a jelly bean in a cell of size u at (x, y): link says where its other half is. */
export function drawBean(ctx, x, y, u, cell, t = 0) {
  const inset = u * 0.1, r = u * 0.36;
  let bx = x + inset, by = y + inset, bw = u - inset * 2, bh = u - inset * 2;
  // stretch towards the other half, so the two read as one bean
  if (cell.link === 'r') bw += inset;
  if (cell.link === 'l') { bx -= inset; bw += inset; }
  if (cell.link === 'd') bh += inset;
  if (cell.link === 'u') { by -= inset; bh += inset; }
  const rad = [r, r, r, r]; // tl, tr, br, bl
  if (cell.link === 'r') { rad[1] = rad[2] = u * 0.06; }
  if (cell.link === 'l') { rad[0] = rad[3] = u * 0.06; }
  if (cell.link === 'd') { rad[2] = rad[3] = u * 0.06; }
  if (cell.link === 'u') { rad[0] = rad[1] = u * 0.06; }
  ctx.save();
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, rad) : rrect(ctx, bx, by, bw, bh, r);
  const wild = cell.c === WILD;
  const col = wild ? CANDY.grape : JELLY[cell.c] ?? CANDY.grape;
  if (wild) {
    ctx.save();
    ctx.clip();
    const n = SPRINKLES.length;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = SPRINKLES[(i + Math.floor(t * 4)) % n];
      ctx.fillRect(bx + (i * bw) / n, by, bw / n + 1, bh);
    }
    ctx.restore();
    outline(ctx, CANDY.grape, Math.max(1, u * 0.05));
  } else {
    ctx.fillStyle = litFill(ctx, bx + bw / 2, by + bh / 2, u * 0.5, col);
    ctx.fill();
    outline(ctx, col, Math.max(1, u * 0.05));
  }
  gloss(ctx, bx + bw * 0.45, by + bh * 0.45, u * 0.3, 0.6);
  if (cell.bomb) {
    // sprinkle speckles and a little candy fuse with a soft glow at the tip
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = SPRINKLES[i % SPRINKLES.length] === col ? CANDY.cream : SPRINKLES[i % SPRINKLES.length];
      ctx.beginPath();
      ctx.arc(bx + bw * (0.25 + 0.5 * ((i * 37) % 10) / 10), by + bh * (0.3 + 0.45 * ((i * 53) % 10) / 10), u * 0.05, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = CANDY.chocolate;
    ctx.lineWidth = Math.max(1, u * 0.05);
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.7, by + bh * 0.18);
    ctx.quadraticCurveTo(bx + bw * 0.85, by - u * 0.05, bx + bw * 0.95, by + u * 0.02);
    ctx.stroke();
    ball(ctx, bx + bw * 0.95, by + u * 0.02, u * 0.06, CANDY.lemon, { glossy: false, line: 0 });
  }
  ctx.restore();
}

export function createScene() {
  let fx = [];
  let words = [];
  let shake = 0;
  const S = {
    view: { u: 20, ox: 0, oy: 0, cols: 8, rows: 16, flip: false },

    reset() { fx = []; words = []; shake = 0; },

    layout(W, H, pad, s) {
      const cols = s.cols, rows = s.rows;
      const side = W < 560 ? 0 : 120; // room beside the jar for the next bean
      const u = Math.max(14, Math.floor(Math.min((W - 40 - side * 2) / cols, (H - pad.top - pad.bottom - 30) / rows)));
      const ox = Math.round((W - cols * u) / 2);
      const oy = Math.round(pad.top + 10 + (H - pad.top - pad.bottom - 30 - rows * u) / 2);
      S.view = { u, ox, oy, cols, rows, flip: !!s.level.flip, W, H };
      return S.view;
    },

    /** Screen point to a jar cell (or null if outside). */
    toCell(px, py) {
      const v = S.view;
      const x = Math.floor((px - v.ox) / v.u);
      let y = Math.floor((py - v.oy) / v.u);
      if (v.flip) y = v.rows - 1 - y;
      if (x < 0 || x >= v.cols) return null;
      return { x, y };
    },

    onEvent(e, s) {
      if (e.type === 'clear') {
        for (const c of e.cells) {
          const col = JELLY[c.c] ?? CANDY.grape;
          for (let i = 0; i < (c.kind === 'blob' ? 9 : 4); i++) {
            const a = Math.random() * TAU, v = 1.5 + Math.random() * 3;
            fx.push({ type: 'bit', x: c.x + 0.5, y: c.y + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, a, va: (Math.random() - 0.5) * 10, age: 0, life: 0.8, c: i % 2 ? col : SPRINKLES[(i + c.x) % SPRINKLES.length] });
          }
          fx.push({ type: 'ring', x: c.x + 0.5, y: c.y + 0.5, age: 0, life: 0.35, c: col });
        }
        const mid = e.cells.reduce((m, c) => ({ x: m.x + c.x / e.cells.length, y: m.y + c.y / e.cells.length }), { x: 0, y: 0 });
        if (e.bombs) say(mid.x + 0.5, mid.y, 'Boom!', CANDY.tangerine, 1.1);
        else if (e.combo > 1) say(mid.x + 0.5, mid.y, `Combo ×${e.combo}!`, CANDY.grape, 1.1);
        else if (e.blobs) say(mid.x + 0.5, mid.y, e.blobs > 1 ? 'Yum yum!' : 'Yum!', CANDY.strawberry, 1);
        else if (e.cells.some((c) => c.kind === 'tough')) say(mid.x + 0.5, mid.y, 'Crack!', CANDY.sky, 0.9);
      } else if (e.type === 'spill') {
        shake = 0.6;
        for (const b of e.beans) fx.push({ type: 'tumble', x: b.x + 0.5, y: b.y + 0.5, vx: (b.x - s.cols / 2) * 0.6 + (Math.random() - 0.5) * 2, vy: -6 - Math.random() * 4, a: 0, va: (Math.random() - 0.5) * 12, age: 0, life: 1.4, c: b.c });
        say(s.cols / 2, 3, 'Shake! Whoosh!', CANDY.blueberry, 1);
      } else if (e.type === 'land') {
        for (const c of e.cells) fx.push({ type: 'squish', x: c.x, y: c.y, age: 0, life: 0.18 });
      } else if (e.type === 'done') {
        for (let i = 0; i < 50; i++) fx.push({ type: 'bit', x: Math.random() * s.cols, y: -1, vx: (Math.random() - 0.5) * 1.5, vy: 1 + Math.random() * 3, a: 0, va: (Math.random() - 0.5) * 8, age: -Math.random(), life: 4, c: SPRINKLES[i % SPRINKLES.length], slow: true });
      }
    },

    update(dt) {
      for (const p of fx) {
        p.age += dt;
        if (p.age < 0) continue;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.type === 'bit') p.vy += (p.slow ? 1 : 9) * dt;
        if (p.type === 'tumble') p.vy += 16 * dt;
        if (p.va) p.a += p.va * dt;
      }
      fx = fx.filter((p) => p.age < p.life);
      for (const w of words) w.age += dt;
      words = words.filter((w) => w.age < 1.2);
      shake = Math.max(0, shake - dt);
    },

    draw(ctx, s, W, H, now, pad) {
      const t = now / 1000;
      const v = S.layout(W, H, pad, s);
      const { u, ox, oy, cols, rows, flip } = v;
      backdrop(ctx, W, H, t);
      const jx = ox, jy = oy, jw = cols * u, jh = rows * u;
      const sx = shake ? Math.sin(shake * 60) * 6 * shake : 0;
      ctx.save();
      ctx.translate(sx, 0);
      // the jar turned over for the Upside-Down Jar: cells are drawn the right way up, the jar flipped
      ctx.save();
      if (flip) { ctx.translate(0, jy * 2 + jh); ctx.scale(1, -1); }
      jarBack(ctx, jx, jy, jw, jh, u);
      ctx.restore();
      const CX = (x) => jx + x * u;
      const CY = (y) => jy + (flip ? rows - 1 - y : y) * u;
      const PY = (y) => jy + (flip ? rows - y : y) * u; // a point (not a cell) down the jar
      // the guide under the bean
      const gp = s.phase === 'fall' && s.piece ? ghost(s) : null;
      if (gp && gp.y !== s.piece.y) {
        for (const [x, y, h] of pieceCells(gp)) {
          ctx.save();
          ctx.globalAlpha = 0.28;
          drawBean(ctx, CX(x), CY(y), u, { c: gp[h].c, link: null }, t);
          ctx.restore();
        }
      }
      // what's in the jar
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const c = s.grid[y][x];
          if (!c) continue;
          if (c.kind === 'blob') drawBlob(ctx, CX(x), CY(y), u, c.c, t, { tough: c.tough > 0, bob: s.level.wiggle ? Math.sin(t * 6 + x + y) * 0.04 : 0 });
          else drawBean(ctx, CX(x), CY(y), u, flip ? { ...c, link: { u: 'd', d: 'u' }[c.link] ?? c.link } : c, t);
        }
      }
      // the falling bean
      if (s.piece && s.phase === 'fall') {
        const cells = pieceCells(s.piece);
        const [[x1, y1], [x2, y2]] = cells;
        const d = x1 < x2 ? 'r' : x1 > x2 ? 'l' : y1 < y2 ? 'd' : 'u';
        const back = { l: 'r', r: 'l', u: 'd', d: 'u' };
        const vflip = (k) => (flip ? ({ u: 'd', d: 'u' }[k] ?? k) : k);
        drawBean(ctx, CX(x1), CY(y1), u, { ...s.piece[cells[0][2]], link: vflip(d) }, t);
        drawBean(ctx, CX(x2), CY(y2), u, { ...s.piece[cells[1][2]], link: vflip(back[d]) }, t);
      }
      // bits
      for (const p of fx) {
        if (p.age < 0) continue;
        const a = 1 - p.age / p.life;
        const px = jx + p.x * u, py = PY(p.y);
        if (p.type === 'bit') {
          ctx.save();
          ctx.globalAlpha = Math.min(1, a * 2);
          ctx.translate(px, py);
          ctx.rotate(p.a);
          ctx.fillStyle = p.c;
          ctx.beginPath();
          rrect(ctx, -u * 0.18, -u * 0.06, u * 0.36, u * 0.12, u * 0.06);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'ring') {
          ctx.save();
          ctx.globalAlpha = a * 0.7;
          ctx.beginPath();
          ctx.arc(px, py, u * (0.3 + p.age * 2), 0, TAU);
          ctx.strokeStyle = p.c;
          ctx.lineWidth = u * 0.12;
          ctx.stroke();
          ctx.restore();
        } else if (p.type === 'tumble') {
          ctx.save();
          ctx.globalAlpha = Math.min(1, a * 1.5);
          ctx.translate(px, py);
          ctx.rotate(p.a);
          drawBean(ctx, -u / 2, -u / 2, u, { c: p.c, link: null }, t);
          ctx.restore();
        } else if (p.type === 'squish') {
          ctx.save();
          ctx.globalAlpha = a * 0.5;
          ctx.beginPath();
          ctx.ellipse(CX(p.x) + u / 2, CY(p.y) + u * (flip ? 0.05 : 0.95), u * 0.5, u * 0.1, 0, 0, TAU);
          ctx.fillStyle = CANDY.cream;
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.save();
      if (flip) { ctx.translate(0, jy * 2 + jh); ctx.scale(1, -1); }
      jarFront(ctx, jx, jy, jw, jh, u);
      ctx.restore();
      ctx.restore();
      // the next bean, beside the jar (above it on a narrow screen)
      if (s.next && s.phase !== 'done') {
        const nu = Math.max(16, Math.round(u * 0.8));
        const wide = W >= 560;
        const nx = wide ? jx + jw + 26 : jx + jw - nu * 2 - 4, ny = wide ? jy + 20 : jy - u * 0.8 - nu - 12;
        ctx.save();
        ctx.fillStyle = rgba(CANDY.cream, 0.85);
        ctx.beginPath();
        rrect(ctx, nx - 8, ny - (wide ? 24 : 6), nu * 2 + 16, nu + (wide ? 32 : 12), 12);
        ctx.fill();
        if (wide) {
          ctx.fillStyle = shade(CANDY.grape, 0.35);
          ctx.font = '800 13px Nunito, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('NEXT', nx + nu, ny - 8);
        }
        drawBean(ctx, nx, ny, nu, { ...s.next.a, link: 'r' }, t);
        drawBean(ctx, nx + nu, ny, nu, { ...s.next.b, link: 'l' }, t);
        ctx.restore();
      }
      // pop-up words
      for (const w of words) {
        const a = w.age < 0.12 ? w.age / 0.12 : 1 - clamp01((w.age - 0.6) / 0.6);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `800 ${Math.round(Math.max(18, u * 1.1 * w.size))}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const x = Math.max(70, Math.min(W - 70, jx + w.x * u)), y = PY(w.y) - w.age * u;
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
    // one word at a time: a new one takes over from a fresh one (combos come quickly)
    words = words.filter((w) => w.age > 0.5);
    for (let i = 0; i < 3 && words.some((w) => w.age < 0.9 && Math.abs(w.y - y) < 1.5); i++) y -= 1.6;
    words.push({ x, y, text, c, size, age: 0 });
  }
  return S;
}

// ---- The kitchen and the jar --------------------------------------------------------------------------------

function backdrop(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(CANDY.grape, CANDY.cream, 0.55));
  g.addColorStop(1, mix(CANDY.bubblegum, CANDY.vanilla, 0.5));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // soft polka dots, like kitchen wallpaper
  ctx.fillStyle = rgba(CANDY.cream, 0.35);
  for (let y = 20; y < H; y += 46) for (let x = (y / 46) % 2 ? 10 : 33; x < W; x += 46) { ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); }
  // the shelf the jar sits on
  const sy = H - 40;
  ctx.fillStyle = mix(CANDY.cookie, CANDY.caramel, 0.3);
  ctx.fillRect(0, sy, W, 40);
  ctx.fillStyle = rgba(shade(CANDY.caramel, 0.3), 0.4);
  ctx.fillRect(0, sy, W, 4);
}

function jarBack(ctx, x, y, w, h, u) {
  shadow(ctx, x + w / 2, y + h + u * 0.55, w * 0.55, u * 0.3, 0.18);
  // the glass, with a faint grape-jelly glow inside
  ctx.beginPath();
  rrect(ctx, x - u * 0.3, y - u * 0.2, w + u * 0.6, h + u * 0.5, u * 0.6);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, rgba('#ffffff', 0.55));
  g.addColorStop(1, rgba(mix(CANDY.grape, '#ffffff', 0.5), 0.6));
  ctx.fillStyle = g;
  ctx.fill();
  // faint cell guides on the jar's back wall
  ctx.strokeStyle = rgba(CANDY.grape, 0.08);
  ctx.lineWidth = 1;
  for (let i = 1; i < w / u; i++) { ctx.beginPath(); ctx.moveTo(x + i * u, y); ctx.lineTo(x + i * u, y + h); ctx.stroke(); }
}

function jarFront(ctx, x, y, w, h, u) {
  // the rim and lid band at the top, glass edges and a long shine
  ctx.beginPath();
  rrect(ctx, x - u * 0.3, y - u * 0.2, w + u * 0.6, h + u * 0.5, u * 0.6);
  outline(ctx, mix(CANDY.grape, CANDY.sky, 0.4), Math.max(2, u * 0.12));
  ctx.beginPath();
  rrect(ctx, x - u * 0.55, y - u * 0.75, w + u * 1.1, u * 0.6, u * 0.25);
  ctx.fillStyle = litFill(ctx, x + w / 2, y - u * 0.45, w * 0.6, CANDY.bubblegum);
  ctx.fill();
  outline(ctx, CANDY.bubblegum, 1.5);
  ctx.fillStyle = rgba('#ffffff', 0.25);
  ctx.beginPath();
  rrect(ctx, x + u * 0.1, y + u * 0.3, u * 0.22, h - u * 0.8, u * 0.11);
  ctx.fill();
}
