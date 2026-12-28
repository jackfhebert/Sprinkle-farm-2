// Choc Drop: drawing. The board (G.BOARD) is scaled to fit the screen. Sky
// behind, the crops along the bottom, a leaky chocolate pipe at the top, the
// candy moulds, wafer walls and planks, pen lines, marshmallows, fans, the
// spinning lolly, and the chocolate itself: lots of little drops drawn so
// they run together into one gooey stream. The weird levels add a pipe
// up from the ground (chocolate that falls up), magic holes, a candy lid
// and a gravity arrow that swings when gravity wobbles.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as G from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, outline, shade, mix, gloss, shadow, rrect, sparkle, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { CROPS, drawCrop } from '../art/crops.js';
import { LEAN, mouldsNow, nextOut } from './toys.js';
import { drawCup, drawPlaced, drawToys, drawToysBehind, drawToysFront } from './toyart.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
/** The chocolates. */
export const CHOC = { milk: CANDY.chocolate, white: CANDY.cream, pink: CANDY.strawberry, swirl: CANDY.caramel, pop: CANDY.grape };
const chocEdge = (c) => (c === 'white' ? CANDY.caramel : c === 'pink' ? shade(CANDY.strawberry, 0.35) : c === 'swirl' ? CANDY.chocolate : CANDY.darkChocolate);
const CROP_ROW = [0, 1, 3, 7, 2, 5, 0, 3, 1, 7, 5, 2, 0, 3, 1, 7, 2, 5, 0, 3];

/** Where the board sits on a W x H screen: board px -> screen px is x*k + ox. */
export function fit(W, H, pad = {}) {
  const top = pad.top ?? 0, bottom = pad.bottom ?? 0, side = pad.side ?? 0;
  const aw = Math.max(50, W - side * 2), ah = Math.max(50, H - top - bottom);
  const k = Math.min(aw / G.BOARD.w, ah / G.BOARD.h);
  return { k, ox: (W - G.BOARD.w * k) / 2, oy: top + (ah - G.BOARD.h * k) / 2 };
}

// ---- Pieces (drawn in board px) --------------------------------------------------------------

/** A wafer bar from (x0, y0) to (x1, y1), w thick. */
export function drawWafer(ctx, x0, y0, x1, y1, w, color = CANDY.cookie, glow = false) {
  const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.translate((x0 + x1) / 2, (y0 + y1) / 2);
  ctx.rotate(a);
  if (glow) {
    ctx.fillStyle = rgba(CANDY.lemon, 0.55);
    rrect(ctx, -len / 2 - w / 2 - 6, -w / 2 - 6, len + w + 12, w + 12, w / 2 + 6);
    ctx.fill();
  }
  ctx.fillStyle = rgba(CANDY.darkChocolate, 0.18);
  rrect(ctx, -len / 2 - w / 2 + 2, -w / 2 + 4, len + w, w, w / 2);
  ctx.fill();
  ctx.fillStyle = color;
  rrect(ctx, -len / 2 - w / 2, -w / 2, len + w, w, w / 2);
  ctx.fill();
  // Wafer lines.
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = shade(color, 0.22);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = -len / 2 - w; x < len / 2 + w; x += 9) { ctx.moveTo(x, -w); ctx.lineTo(x + w, w); }
  ctx.stroke();
  ctx.fillStyle = rgba(CANDY.cream, 0.45);
  ctx.fillRect(-len / 2 - w, -w / 2, len + w * 2, w * 0.3);
  ctx.restore();
  rrect(ctx, -len / 2 - w / 2, -w / 2, len + w, w, w / 2);
  outline(ctx, shade(color, 0.4), 1.6);
  ctx.restore();
}

/** A pen line: a candy-striped tube. */
export function drawStroke(ctx, st, w = G.PEN_W, ghost = false) {
  if (st.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(st[0][0], st[0][1]); for (const p of st.slice(1)) ctx.lineTo(p[0], p[1]); };
  if (ghost) ctx.globalAlpha = 0.6;
  path();
  ctx.strokeStyle = shade(CANDY.strawberry, 0.35);
  ctx.lineWidth = w + 3;
  ctx.stroke();
  path();
  ctx.strokeStyle = CANDY.strawberry;
  ctx.lineWidth = w;
  ctx.stroke();
  path();
  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = CANDY.cream;
  ctx.lineWidth = w * 0.45;
  ctx.stroke();
  ctx.restore();
}

export function drawMarshmallow(ctx, m, t) {
  shadow(ctx, m.x + 6, m.y + m.r * 0.92, m.r * 0.8, m.r * 0.18, 0.18);
  ball(ctx, m.x, m.y, m.r, CANDY.cream, { line: 2 });
  ctx.fillStyle = rgba(CANDY.bubblegum, 0.35);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(m.x + s * m.r * 0.45, m.y + m.r * 0.18, m.r * 0.14, m.r * 0.08, 0, 0, TAU); ctx.fill(); }
  eyes(ctx, m.x, m.y - m.r * 0.05, m.r * 0.42, m.r * 0.09, t);
  smile(ctx, m.x, m.y + m.r * 0.22, m.r * 0.28);
}

export function drawFan(ctx, f, t) {
  const right = f.fx >= 0;
  const x = right ? f.x0 - 6 : f.x1 + 6, y = (f.y0 + f.y1) / 2;
  // Wind lines across the breezy patch.
  ctx.save();
  ctx.beginPath();
  ctx.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
  ctx.clip();
  ctx.strokeStyle = rgba('#ffffff', 0.55);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const w = f.x1 - f.x0;
  for (let i = 0; i < 9; i++) {
    const yy = f.y0 + (f.y1 - f.y0) * ((i + 0.5) / 9);
    const ph = ((t * 0.6 + hash(i, 7)) % 1);
    const xx = right ? f.x0 + ph * w : f.x1 - ph * w;
    const d = right ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(xx - d * 40, yy);
    ctx.quadraticCurveTo(xx - d * 20, yy - 6, xx, yy);
    ctx.stroke();
  }
  ctx.restore();
  // The fan: a little round box with spinning blades.
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 4, 48, 26, 6, 0.2);
  ctx.fillStyle = CANDY.sky;
  ctx.fillRect(-5, 20, 10, 28);
  outline(ctx, shade(CANDY.sky, 0.4));
  ball(ctx, 0, 0, 30, CANDY.sky, { glossy: false });
  ctx.fillStyle = CANDY.cream;
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill();
  ctx.rotate(t * 14);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(TAU / 4);
    ctx.fillStyle = i % 2 ? CANDY.mint : CANDY.lemon;
    ctx.beginPath();
    ctx.ellipse(11, 0, 11, 5, 0.3, 0, TAU);
    ctx.fill();
  }
  ball(ctx, 0, 0, 5, CANDY.cherry, { glossy: false, line: 1.2 });
  ctx.restore();
}

export function drawSpinner(ctx, sp, t) {
  const [x0, y0, x1, y1] = G.spinnerEnds(sp, t);
  drawWafer(ctx, x0, y0, x1, y1, 14, CANDY.cream);
  // The lolly in the middle, swirling round with it.
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ball(ctx, 0, 0, 26, CANDY.cherry, { glossy: false, line: 2 });
  ctx.rotate(sp.speed * t);
  ctx.strokeStyle = CANDY.cream;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let a = 0; a < TAU * 2; a += 0.2) {
    const r = 2 + a * 3.3;
    a === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.stroke();
  ctx.restore();
  gloss(ctx, sp.x, sp.y, 26, 0.6);
}

/** A candy mould: an open cup. c: 'milk' | 'white' | undefined. */
export function drawMould(ctx, m, fill = 0) {
  const col = m.c === 'white' ? CANDY.sky : m.c === 'milk' ? CANDY.bubblegum : m.c === 'pink' ? CANDY.strawberry : m.c === 'swirl' ? CANDY.lemon : CANDY.mint;
  const wall = 12;
  shadow(ctx, m.x + m.w / 2 + 6, m.y + m.h + 2, m.w * 0.55, 8, 0.2);
  // The inside.
  ctx.fillStyle = mix(col, CANDY.cream, 0.6);
  ctx.fillRect(m.x, m.y, m.w, m.h);
  // Little bar-shaped dents.
  ctx.strokeStyle = rgba(shade(col, 0.2), 0.5);
  ctx.lineWidth = 2;
  const cols = m.want ? 0 : Math.max(2, Math.round(m.w / 70));
  for (let i = 0; i < cols; i++) {
    const cw = (m.w - 20) / cols;
    rrect(ctx, m.x + 10 + i * cw + 4, m.y + m.h * 0.45, cw - 8, m.h * 0.45, 8);
    ctx.stroke();
  }
  // Label.
  if (m.c) {
    ctx.font = '800 22px "Baloo 2", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = shade(col, 0.35);
    ctx.fillText({ white: 'WHITE', milk: 'MILK', pink: 'PINK', swirl: 'SWIRL' }[m.c], m.x + m.w / 2, m.y + m.h * 0.25);
  }
  // The walls (the rules' walls are 12 thick, centred on the edges).
  for (const [x0, y0, x1, y1] of G.mouldWalls(m)) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = shade(col, 0.35);
    ctx.lineWidth = wall + 3;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = wall;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.restore();
  }
  for (const x of [m.x, m.x + m.w]) gloss(ctx, x - 1, m.y + 10, 5, 0.7);
  if (fill > 0) sparkle(ctx, m.x + m.w - 20, m.y - 18, 10 * fill, fill * 9, CANDY.lemon);
}

/** The leaky pipe a spout comes out of. */
export function drawSpout(ctx, sp, t, dripping) {
  const c = CHOC[sp.c];
  ctx.save();
  // Pouring up (upside-down levels): the same pipe, coming up from the ground.
  if (sp.vy < 0) { ctx.translate(0, 2 * sp.y); ctx.scale(1, -1); }
  // The pipe down from the top.
  const top = -10, bot = sp.y - 12;
  ctx.fillStyle = EARTH.stone;
  ctx.fillRect(sp.x - 18, top, 36, bot - top);
  outline(ctx, shade(EARTH.stone, 0.4));
  ctx.fillStyle = rgba('#ffffff', 0.4);
  ctx.fillRect(sp.x - 14, top, 7, bot - top);
  // The nozzle, with a crack.
  ctx.fillStyle = mix(EARTH.stone, CANDY.cream, 0.3);
  rrect(ctx, sp.x - 24, bot - 6, 48, 14, 6);
  ctx.fill();
  outline(ctx, shade(EARTH.stone, 0.45));
  ctx.strokeStyle = shade(EARTH.stone, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sp.x - 6, bot - 6); ctx.lineTo(sp.x - 1, bot); ctx.lineTo(sp.x - 5, bot + 8); ctx.stroke();
  // A chocolate bulge under the nozzle, wobbling.
  const wob = Math.sin(t * 5) * 1.5;
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(sp.x, bot + 9, 10 + wob, 6 - wob * 0.5, 0, 0, TAU); ctx.fill();
  outline(ctx, chocEdge(sp.c), 1.4);
  // A drip, falling and coming back, while you build.
  if (dripping) {
    const k = (t * 0.8) % 1;
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(sp.x, bot + 12 + k * 40, 4 * (1 - k * 0.5), 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** A magic hole: chocolate goes in the purple one (out: false) and pops out of the blue one. */
export function drawHole(ctx, x, y, t, out = false) {
  const r = G.HOLE_R;
  const col = out ? CANDY.sky : CANDY.grape;
  shadow(ctx, x + 4, y + r * 0.9, r * 0.9, 6, 0.18);
  ctx.fillStyle = rgba(col, 0.35);
  ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, TAU); ctx.fill();
  ball(ctx, x, y, r, shade(col, 0.15), { glossy: false, line: 2 });
  // A swirl, turning in (or out).
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((out ? -1 : 1) * t * 3);
  ctx.strokeStyle = CANDY.cream;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let a = 0; a < 2.4; a += 0.2) {
      const rr = r * (0.15 + a * 0.3), aa = a + arm * TAU / 3;
      a === 0 ? ctx.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr) : ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
    }
    ctx.stroke();
  }
  ctx.restore();
  gloss(ctx, x, y, r, 0.5);
  for (let i = 0; i < 3; i++) sparkle(ctx, x + Math.cos(t * 2 + i * 2.1) * r * 1.3, y + Math.sin(t * 2 + i * 2.1) * r * 1.3, 6, t * 6 + i, CANDY.lemon);
}

/** The gravity arrow: points the way things fall (longer when it pulls harder). */
export function drawGravity(ctx, x, y, g, t) {
  const k = Math.max(-1, Math.min(1, g / G.GRAVITY));
  ball(ctx, x, y, 34, CANDY.cream, { glossy: false, line: 2 });
  const len = 26 * k;
  ctx.strokeStyle = CANDY.berryRed;
  ctx.fillStyle = CANDY.berryRed;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - len * 0.7); ctx.lineTo(x, y + len * 0.7); ctx.stroke();
  if (Math.abs(k) > 0.15) {
    const tip = y + len * 0.7, d = Math.sign(k);
    ctx.beginPath(); ctx.moveTo(x - 10, tip - d * 4); ctx.lineTo(x + 10, tip - d * 4); ctx.lineTo(x, tip + d * 10); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(x, y, 6 + Math.sin(t * 8) * 1.5, 0, TAU); ctx.fill();
  }
}

/** All the drops, run together. */
export function drawDrops(ctx, drops) {
  for (const c of ['white', 'milk', 'swirl', 'pink', 'pop']) {
    const ds = drops.filter((d) => d.c === c);
    if (!ds.length) continue;
    const R = G.DROP_R;
    // Edge, body, then shine: each as one path so they merge.
    ctx.fillStyle = chocEdge(c);
    ctx.beginPath();
    for (const d of ds) { ctx.moveTo(d.x + R * 1.75, d.y); ctx.arc(d.x, d.y, R * 1.75, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = CHOC[c];
    ctx.beginPath();
    for (const d of ds) { ctx.moveTo(d.x + R * 1.55, d.y); ctx.arc(d.x, d.y, R * 1.55, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = rgba('#ffffff', c === 'white' ? 0.7 : 0.28);
    ctx.beginPath();
    for (const d of ds) { ctx.moveTo(d.x - R * 0.35 + R * 0.35, d.y - R * 0.45); ctx.arc(d.x - R * 0.35, d.y - R * 0.45, R * 0.35, 0, TAU); }
    ctx.fill();
  }
}

// ---- The scene ----------------------------------------------------------------------------------

export function createScene() {
  let splats = [];
  let floaters = [];   // chocolate floating off into the sky (upside-down levels)
  let crumbs = [];     // a biscuit in bits
  let bangs = [];      // popping candy, going pop
  let time = 0;
  let wobble = 0;
  let view = { k: 1, ox: 0, oy: 0 };
  return {
    get view() { return view; },
    reset() { splats = []; floaters = []; crumbs = []; bangs = []; wobble = 0; },
    onEvent(e, s) {
      if (e.type === 'bang') bangs.push({ x: e.x, y: e.y, age: 0 });
      if (e.type === 'crumble') { const b = s.level.biscuits[e.i]; for (let i = 0; i < 26; i++) { const k = i / 25; crumbs.push({ x: b.x0 + (b.x1 - b.x0) * k, y: b.y0 + (b.y1 - b.y0) * k, r: 8 + hash(i, 5) * 9, vx: (hash(i, 3) - 0.5) * 120, vy: -60 * hash(i, 8), age: 0 }); } }
      if (e.type === 'splat' && e.up) {
        if (floaters.length < 60) floaters.push({ x: e.x, y: G.SKY, c: e.c, age: 0 });
        wobble = 1;
      } else if (e.type === 'splat') {
        if (splats.length < 90) splats.push({ x: e.x, c: e.c, r: 5 + hash(splats.length, 3) * 6, age: 0 });
        wobble = 1;
      }
      if (e.type === 'pour') { splats = []; floaters = []; }
    },
    update(dt) {
      time += dt;
      wobble = Math.max(0, wobble - dt * 2);
      for (const s of splats) s.age += dt;
      for (const b of bangs) b.age += dt;
      bangs = bangs.filter((b) => b.age < 0.5);
      for (const c of crumbs) { c.age += dt; c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
      crumbs = crumbs.filter((c) => c.age < 1.2);
      for (const f of floaters) { f.age += dt; f.y -= 60 * dt; }
      floaters = floaters.filter((f) => f.age < 1.5);
    },
    /** Board px from a screen point. */
    toBoard(x, y) { return { x: (x - view.ox) / view.k, y: (y - view.oy) / view.k }; },
    /**
     * Draw. ui: { sel (plank index), hot (plank index under the mouse),
     * stroke (pen line being drawn), handles (show rotate knobs) }.
     */
    draw(ctx, s, W, H, now, pad = {}, ui = {}) {
      const t = now / 1000;
      view = fit(W, H, pad);
      const { k, ox, oy } = view;
      const B = G.BOARD, L = s.level;
      // Sky.
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, CANDY.sky);
      sky.addColorStop(1, mix(CANDY.sky, CANDY.cream, 0.75));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // Ground under the board, out to the screen edges.
      const gy = oy + G.FLOOR * k;
      ctx.fillStyle = EARTH.grass;
      ctx.fillRect(0, gy, W, H - gy);
      ctx.fillStyle = EARTH.soil;
      ctx.fillRect(0, gy + 18 * k, W, H - gy);
      ctx.fillStyle = EARTH.grassDark;
      ctx.fillRect(0, gy, W, 4 * k);

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(k, k);
      if (L.tilts) { ctx.translate(B.w / 2, B.h / 2); ctx.rotate((s.lean ?? 0) * LEAN * 0.22); ctx.translate(-B.w / 2, -B.h / 2); } // (the whole table leans)
      // A faint board edge so you can see where the play area is.
      ctx.strokeStyle = rgba('#ffffff', 0.5);
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.strokeRect(0, 0, B.w, G.FLOOR);
      ctx.setLineDash([]);
      // Clouds.
      for (let i = 0; i < 4; i++) {
        const cx = ((hash(i, 1) * B.w + t * (6 + i * 3)) % (B.w + 200)) - 100, cy = 40 + hash(i, 2) * 200;
        ctx.fillStyle = rgba('#ffffff', 0.55);
        for (const [dx, dy, r] of [[0, 0, 26], [24, -10, 30], [52, 0, 24]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, TAU); ctx.fill(); }
      }

      // The crops along the bottom (worried when chocolate lands).
      const n = Math.round(B.w / 62);
      for (let i = 0; i < n; i++) {
        const x = 31 + i * (B.w / n);
        const crop = CROPS[CROP_ROW[i % CROP_ROW.length]];
        const hit = splats.some((sp) => Math.abs(sp.x - x) < 30);
        drawCrop(ctx, crop, x, G.FLOOR + 16, 0.55, 1, t + (hit ? wobble * 4 : 0), { phase: i * 1.7 });
      }
      for (const sp of splats) {
        const r = sp.r * Math.min(1, 0.3 + sp.age * 6);
        ctx.fillStyle = CHOC[sp.c];
        ctx.beginPath(); ctx.ellipse(sp.x, G.FLOOR + 10, r * 1.6, r * 0.7, 0, 0, TAU); ctx.fill();
        outline(ctx, chocEdge(sp.c), 1.2);
      }

      for (const f of floaters) {
        ctx.globalAlpha = Math.max(0, 1 - f.age / 1.5);
        ctx.fillStyle = CHOC[f.c];
        ctx.beginPath(); ctx.arc(f.x + Math.sin(f.age * 6 + f.x) * 6, f.y, 6, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (L.lid) {
        drawWafer(ctx, 0, -2, B.w, -2, 16, CANDY.caramel);
      }
      for (const h of L.holes ?? []) {
        // A dotted trail from the way in to the way out.
        ctx.strokeStyle = rgba(CANDY.grape, 0.35);
        ctx.lineWidth = 4;
        ctx.setLineDash([4, 14]);
        ctx.lineDashOffset = -t * 30;
        ctx.beginPath(); ctx.moveTo(h.ax, h.ay); ctx.lineTo(h.bx, h.by); ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
        drawHole(ctx, h.ax, h.ay, t, false);
        drawHole(ctx, h.bx, h.by, t, true);
      }
      for (const f of L.fans ?? []) if (!f.up) drawFan(ctx, f, t);
      drawToysBehind(ctx, s, t);
      const moulds = mouldsNow(s, s.phase === 'build' ? 0 : s.t);
      const counts = s.phase !== 'build' ? moulds.map((m) => s.drops.filter((d) => G.inMould(m, d) && (!m.c || m.c === d.c)).length) : [];
      moulds.forEach((m, i) => { drawMould(ctx, m, counts[i] ? Math.min(1, counts[i] / 60) : 0); drawCup(ctx, m, counts[i] ?? 0, t); });
      for (const [x0, y0, x1, y1] of L.walls ?? []) drawWafer(ctx, x0, y0, x1, y1, G.WALL_W, CANDY.caramel);
      for (const m of L.marshmallows ?? []) drawMarshmallow(ctx, m, t);
      for (const sp of L.spinners ?? []) drawSpinner(ctx, sp, s.phase === 'pour' ? s.t : s.phase === 'done' ? s.t : 0);
      drawToys(ctx, s, t, drawWafer);
      for (const st of s.ink) drawStroke(ctx, st);
      if (ui.stroke) drawStroke(ctx, ui.stroke, G.PEN_W, true);
      s.planks.forEach((p, i) => {
        const [x0, y0, x1, y1] = G.plankEnds(p);
        if (p.kind) { drawPlaced(ctx, p, [x0, y0, x1, y1], t, i === ui.sel || i === ui.hot); return; }
        drawWafer(ctx, x0, y0, x1, y1, G.PLANK_W, CANDY.cookie, i === ui.sel || i === ui.hot);
      });
      for (const c of crumbs) { ctx.fillStyle = CANDY.caramel; ctx.fillRect(c.x - c.r / 2, c.y - c.r / 2, c.r, c.r); outline(ctx, shade(CANDY.caramel, 0.4), 1.2); }
      drawDrops(ctx, s.drops);
      drawToysFront(ctx, s, t, B);
      for (const b of bangs) {
        const q = b.age / 0.5; ctx.globalAlpha = 1 - q;
        for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + b.x, r = 20 + q * 70; ctx.fillStyle = [CANDY.lemon, CANDY.bubblegum, CANDY.mint][i % 3]; ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 9 * (1 - q) + 2, 0, TAU); ctx.fill(); }
        ctx.font = '800 26px "Baloo 2", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = CANDY.berryRed; ctx.fillText('POP!', b.x, b.y - 20 - q * 30); ctx.globalAlpha = 1;
      }
      for (const sp of L.spouts) if (!sp.bag) drawSpout(ctx, sp.batches ? { ...sp, c: nextOut(sp, s.phase === 'build' ? 0 : s.t) } : sp, t, s.phase === 'build');
      if (L.wobble || L.gravity != null) {
        const g = s.phase === 'pour' ? G.gravityAt(L, s.t) : L.wobble ? G.gravityAt(L, t % L.wobble.period) : G.gravityAt(L, 99);
        drawGravity(ctx, B.w - 60, 70, g, t);
      }
      // Rotate knobs on the picked plank.
      if (ui.handles && ui.sel != null && s.planks[ui.sel] && !['magnet', 'ice'].includes(s.planks[ui.sel].kind) && s.phase === 'build') {
        const [x0, y0, x1, y1] = G.plankEnds(s.planks[ui.sel]);
        for (const [x, y] of [[x0, y0], [x1, y1]]) {
          ball(ctx, x, y, 13, CANDY.lemon, { line: 2 });
          ctx.strokeStyle = shade(CANDY.lemon, 0.5);
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, y, 6, -2.4, 1.2); ctx.stroke();
        }
      }
      ctx.restore();
    },
  };
}
