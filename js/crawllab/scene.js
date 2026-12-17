// Caterpillar Crawl: drawing. The garden grid seen from above, scaled to
// fit: checked grass, hedges, rocks, tunnel holes, leaves, ladybugs and the
// caterpillar itself (sliding smoothly from cell to cell). When it has eaten
// enough it curls up into a cocoon and a butterfly flies out. The strange
// levels add a see-through ghost on its old path, twisted side edges (with
// matching coloured marks, and a yellow belly showing on the far side),
// seeds sprouting, a blue mirror twin, and a butterfly in the wind.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH } from '../art/palette.js';
import { ghostCells, twinBody } from './round.js';
import { ball, oval, outline, shade, shadow, leaf, sparkle, rrect, hash, mix } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const HOLE_RING = [CANDY.grape, CANDY.tangerine, CANDY.sky, CANDY.cherry];
const BODY = [EARTH.leaf, CANDY.lime];
/** Skins: the usual green; the belly (the far side of a twist); the mirror twin; the ghost. */
const SKINS = {
  belly: { body: [CANDY.lemon, CANDY.vanilla], head: CANDY.lemon },
  twin: { body: [CANDY.blueberry, CANDY.sky], head: CANDY.sky },
  ghost: { body: [CANDY.cream, mix(CANDY.cream, CANDY.sky, 0.4)], head: CANDY.cream },
};
/** Twisted edges: a row's colour (the right edge at row y joins the left at row h-1-y). */
const SEAM = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.sky, CANDY.grape, CANDY.bubblegum];
const WINGS = [CANDY.bubblegum, CANDY.sky, CANDY.lemon];

/** Where the w x h garden sits on a W x H screen (cells are u px). */
export function fit(W, H, w, h, pad = {}) {
  const top = pad.top ?? 0, bottom = pad.bottom ?? 0, side = pad.side ?? 0;
  const aw = Math.max(40, W - side * 2), ah = Math.max(40, H - top - bottom);
  const u = Math.max(4, Math.floor(Math.min(aw / (w + 1), ah / (h + 1))));
  return { u, ox: Math.round((W - w * u) / 2), oy: Math.round(top + (ah - h * u) / 2) };
}

// ---- Pieces (drawn at a cell centre, u = cell size) ------------------------------------------

export function drawHedge(ctx, x, y, u, seed = 0) {
  ctx.fillStyle = EARTH.leafDark;
  rrect(ctx, x - u * 0.5, y - u * 0.5, u, u, u * 0.2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = hash(seed, i) * TAU, r = u * 0.18;
    ball(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r - u * 0.05, u * 0.28, i % 2 ? EARTH.leaf : EARTH.leafDark, { line: 1 });
  }
  if (hash(seed, 9) > 0.6) ball(ctx, x + u * 0.18, y + u * 0.15, u * 0.08, CANDY.cherry, { line: 0.8 });
}

export function drawRock(ctx, x, y, u) {
  shadow(ctx, x + u * 0.06, y + u * 0.3, u * 0.4, u * 0.12, 0.2);
  oval(ctx, x, y + u * 0.04, u * 0.42, u * 0.34, EARTH.stone, { line: 1.4 });
  ctx.fillStyle = rgba(shade(EARTH.stone, 0.25), 0.7);
  for (const [dx, dy] of [[-0.12, 0.08], [0.14, -0.02], [0.02, 0.16]]) { ctx.beginPath(); ctx.arc(x + dx * u, y + dy * u, u * 0.04, 0, TAU); ctx.fill(); }
}

export function drawHole(ctx, x, y, u, ring) {
  ctx.fillStyle = ring;
  ctx.beginPath(); ctx.ellipse(x, y, u * 0.46, u * 0.4, 0, 0, TAU); ctx.fill();
  outline(ctx, shade(ring, 0.4), 1.4);
  ctx.fillStyle = EARTH.soilDark;
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.03, u * 0.32, u * 0.26, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = CANDY.licorice;
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.07, u * 0.2, u * 0.15, 0, 0, TAU); ctx.fill();
}

export function drawLeaf(ctx, x, y, u, t, seed = 0) {
  const bob = Math.sin(t * 3 + seed) * u * 0.05;
  shadow(ctx, x + u * 0.05, y + u * 0.3, u * 0.28, u * 0.08, 0.18);
  leaf(ctx, x - u * 0.28, y + u * 0.2 + bob, u * 0.7, -0.7 + Math.sin(t * 2 + seed) * 0.08, EARTH.leaf);
}

export function drawLadybug(ctx, x, y, u, dx, dy, t) {
  const a = Math.atan2(dy, dx) || 0;
  shadow(ctx, x + u * 0.05, y + u * 0.3, u * 0.32, u * 0.1, 0.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  // Legs, wiggling.
  ctx.strokeStyle = CANDY.licorice;
  ctx.lineWidth = Math.max(1, u * 0.04);
  for (let i = -1; i <= 1; i++) {
    const w = Math.sin(t * 14 + i) * u * 0.05;
    ctx.beginPath(); ctx.moveTo(i * u * 0.12, 0); ctx.lineTo(i * u * 0.14 + w, u * 0.34); ctx.moveTo(i * u * 0.12, 0); ctx.lineTo(i * u * 0.14 - w, -u * 0.34); ctx.stroke();
  }
  ball(ctx, u * 0.26, 0, u * 0.16, CANDY.licorice, { line: 1 });
  ball(ctx, 0, 0, u * 0.32, CANDY.cherry, { line: 1.4 });
  ctx.strokeStyle = CANDY.licorice;
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.beginPath(); ctx.moveTo(u * 0.3, 0); ctx.lineTo(-u * 0.32, 0); ctx.stroke();
  ctx.fillStyle = CANDY.licorice;
  for (const [sx, sy] of [[0.08, 0.14], [0.08, -0.14], [-0.14, 0.12], [-0.14, -0.12]]) { ctx.beginPath(); ctx.arc(sx * u, sy * u, u * 0.06, 0, TAU); ctx.fill(); }
  ctx.restore();
  // Eyes on the head, always the right way up.
  const hx = x + Math.cos(a) * u * 0.3, hy = y + Math.sin(a) * u * 0.3;
  ctx.fillStyle = '#ffffff';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * u * 0.06, hy - u * 0.04, u * 0.045, 0, TAU); ctx.fill(); }
}

/** One caterpillar segment, or the head (with a face looking along dx, dy). */
export function drawSegment(ctx, x, y, u, i, t, head = null, skin = null) {
  const r = head ? u * 0.48 : u * 0.4;
  const wob = Math.sin(t * 9 - i * 0.9) * u * 0.03;
  if (!head) {
    ctx.fillStyle = shade(skin ? skin.body[0] : EARTH.leaf, 0.35);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.55, y + r * 0.78 + wob, u * 0.07, 0, TAU); ctx.fill(); }
    ball(ctx, x, y + wob, r, (skin?.body ?? BODY)[i % 2], { line: 1.4 });
    return;
  }
  const { dx, dy, ouch, happy } = head;
  // Antennae.
  ctx.strokeStyle = shade(EARTH.leaf, 0.4);
  ctx.lineWidth = Math.max(1, u * 0.05);
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ax = x + s * r * 0.45 + dx * r * 0.3, ay = y - r * 0.75 + Math.min(0, dy) * r * 0.2;
    const bx = ax + s * u * 0.14 + Math.sin(t * 5 + s) * u * 0.04, by = ay - u * 0.26;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax + s * u * 0.02, by + u * 0.08, bx, by); ctx.stroke();
    ball(ctx, bx, by, u * 0.08, CANDY.cherry, { line: 0.8, glossy: false });
  }
  ball(ctx, x, y, r, skin?.head ?? CANDY.lime, { line: 1.6 });
  // Cheeks.
  ctx.fillStyle = rgba(CANDY.strawberry, 0.4);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * r * 0.55 + dx * r * 0.2, y + r * 0.25 + dy * r * 0.15, r * 0.16, r * 0.1, 0, 0, TAU); ctx.fill(); }
  eyes(ctx, x + dx * r * 0.28, y - r * 0.12 + dy * r * 0.2, r * 0.62, r * 0.17, t, ouch);
  smile(ctx, x + dx * r * 0.3, y + r * 0.3 + dy * r * 0.2, r * (happy ? 0.45 : 0.32), !!happy);
}

/** A cocoon at (x, y), wiggling harder as it's about to open (k: 0..1). */
export function drawCocoon(ctx, x, y, u, time, k = 0) {
  const wig = Math.sin(time * 18) * (k > 0.6 ? 0.15 : 0.04);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wig);
  oval(ctx, 0, 0, u * 0.42, u * 0.62, CANDY.caramel, { line: 1.6 });
  ctx.strokeStyle = shade(CANDY.caramel, 0.3);
  ctx.lineWidth = 1.5;
  for (const yy of [-0.25, 0, 0.25]) { ctx.beginPath(); ctx.moveTo(-u * 0.36, yy * u); ctx.quadraticCurveTo(0, yy * u + u * 0.1, u * 0.36, yy * u); ctx.stroke(); }
  ctx.restore();
}

/** A sown seed, its shoot growing as it gets ready (k: 0..1). */
export function drawSeed(ctx, x, y, u, k, t) {
  oval(ctx, x, y + u * 0.18, u * 0.12, u * 0.08, CANDY.cookie, { line: 1, glossy: false });
  if (k <= 0.15) return;
  const h = u * 0.4 * Math.min(1, k);
  ctx.strokeStyle = EARTH.leafDark; ctx.lineWidth = Math.max(1, u * 0.05); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + u * 0.14); ctx.quadraticCurveTo(x + Math.sin(t * 3 + x) * u * 0.05, y, x, y + u * 0.14 - h); ctx.stroke();
  if (k > 0.5) for (const s of [-1, 1]) leaf(ctx, x, y + u * 0.14 - h, u * 0.18 * k, s > 0 ? -0.4 : Math.PI + 0.4, EARTH.leaf);
}

/** The wind, while the butterfly flies: a little arrow in the corner and streaks across the garden. */
function drawWind(ctx, s, ox, oy, u, t) {
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[s.wind];
  ctx.strokeStyle = rgba('#ffffff', 0.55);
  ctx.lineWidth = Math.max(1.5, u * 0.06);
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const k = (t * 0.6 + hash(i, 7)) % 1;
    const bx = ox + (dx ? (dx > 0 ? k : 1 - k) * s.w : hash(i, 8) * s.w) * u;
    const by = oy + (dy ? (dy > 0 ? k : 1 - k) * s.h : hash(i, 9) * s.h) * u;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - dx * u * 0.9, by - dy * u * 0.9); ctx.stroke();
  }
}

export function drawButterfly(ctx, x, y, u, t) {
  const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 9));
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * flap, 1);
    oval(ctx, u * 0.42, -u * 0.22, u * 0.42, u * 0.34, WINGS[0], { line: 1.4, rot: -0.4 });
    oval(ctx, u * 0.32, u * 0.26, u * 0.28, u * 0.22, WINGS[1], { line: 1.4, rot: 0.4 });
    ball(ctx, u * 0.42, -u * 0.24, u * 0.1, WINGS[2], { line: 0.8, glossy: false });
    ctx.restore();
  }
  oval(ctx, x, y, u * 0.1, u * 0.4, CANDY.chocolate, { line: 1, glossy: false });
  for (const s of [-1, 1]) {
    ctx.strokeStyle = CANDY.chocolate;
    ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.beginPath(); ctx.moveTo(x, y - u * 0.36); ctx.lineTo(x + s * u * 0.16, y - u * 0.62); ctx.stroke();
  }
}

// ---- The scene ----------------------------------------------------------------------------------

export function createScene() {
  let bits = [];       // crumbs and stars: { x, y, vx, vy, life, c, star }
  let winAt = -1;      // scene time the butterfly started
  let ouchAt = -9;
  let time = 0;
  let view = { u: 20, ox: 0, oy: 0 };
  return {
    get view() { return view; },
    reset() { bits = []; winAt = -1; ouchAt = -9; },
    onEvent(e) {
      if (e.type === 'leaf') {
        for (let i = 0; i < 8; i++) bits.push({ x: e.x + 0.5, y: e.y + 0.5, vx: Math.cos(i) * 2.5, vy: Math.sin(i) * 2.5 - 1, life: 0.6, c: i % 2 ? EARTH.leaf : CANDY.lime });
      }
      if (e.type === 'ouch') {
        ouchAt = time;
        for (let i = 0; i < 6; i++) bits.push({ x: e.x + 0.5, y: e.y + 0.5, vx: Math.cos(i * 1.05) * 2, vy: -2 - (i % 3), life: 0.9, c: CANDY.lemon, star: true });
      }
      if (e.type === 'done' && e.won) winAt = time;
    },
    update(dt) {
      time += dt;
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 6 * dt; b.life -= dt; }
      bits = bits.filter((b) => b.life > 0);
    },
    /** Seconds since the butterfly started (or -1). */
    get won() { return winAt < 0 ? -1 : time - winAt; },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      view = fit(W, H, s.w, s.h, pad);
      const { u, ox, oy } = view;
      const cx = (x) => ox + (x + 0.5) * u, cy = (y) => oy + (y + 0.5) * u;
      // Lawn round the garden.
      ctx.fillStyle = EARTH.grassDark;
      ctx.fillRect(0, 0, W, H);
      // The garden: checked grass.
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        ctx.fillStyle = (x + y) % 2 ? EARTH.grass : EARTH.grassLight;
        ctx.fillRect(ox + x * u, oy + y * u, u, u);
      }
      // The edge: a hedge all round, or (wrapping) dotted lines you can go through.
      if (s.twist) {
        // Hedges top and bottom; the sides are twisted seams, with matching colours where they join.
        const e = u * 0.35;
        ctx.fillStyle = EARTH.leafDark;
        rrect(ctx, ox - e, oy - e, s.w * u + e * 2, e, e / 2); ctx.fill();
        rrect(ctx, ox - e, oy + s.h * u, s.w * u + e * 2, e, e / 2); ctx.fill();
        for (let y = 0; y < s.h; y++) {
          const c = SEAM[Math.floor((y / s.h) * SEAM.length)];
          ctx.fillStyle = c;
          rrect(ctx, ox + s.w * u + u * 0.05, oy + y * u + u * 0.15, u * 0.28, u * 0.7, u * 0.1); ctx.fill();
          rrect(ctx, ox - u * 0.33, oy + (s.h - 1 - y) * u + u * 0.15, u * 0.28, u * 0.7, u * 0.1); ctx.fill();
        }
      } else if (s.wrap) {
        ctx.strokeStyle = rgba('#ffffff', 0.7);
        ctx.lineWidth = Math.max(2, u * 0.08);
        ctx.setLineDash([u * 0.3, u * 0.3]);
        ctx.strokeRect(ox, oy, s.w * u, s.h * u);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = EARTH.leafDark;
        const e = u * 0.35;
        rrect(ctx, ox - e, oy - e, s.w * u + e * 2, s.h * u + e * 2, e);
        ctx.fill();
        for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
          ctx.fillStyle = (x + y) % 2 ? EARTH.grass : EARTH.grassLight;
          ctx.fillRect(ox + x * u, oy + y * u, u, u);
        }
        ctx.strokeStyle = shade(EARTH.leafDark, 0.3);
        ctx.lineWidth = 2;
        rrect(ctx, ox - e, oy - e, s.w * u + e * 2, s.h * u + e * 2, e);
        ctx.stroke();
      }
      // Flowers dotted about (just for looks).
      for (let i = 0; i < 18; i++) {
        const fx = Math.floor(hash(i, 3, s.index) * s.w), fy = Math.floor(hash(i, 4, s.index) * s.h);
        if (s.solid[fy * s.w + fx]) continue;
        ctx.fillStyle = [CANDY.cream, CANDY.lemon, CANDY.bubblegum][i % 3];
        for (let k = 0; k < 5; k++) { const a = k * TAU / 5; ctx.beginPath(); ctx.arc(cx(fx) + Math.cos(a) * u * 0.08 - u * 0.25, cy(fy) + Math.sin(a) * u * 0.08 + u * 0.25, u * 0.05, 0, TAU); ctx.fill(); }
      }
      // Holes, hedges and rocks.
      const rings = new Map();
      for (const [a, b] of s.tunnels) {
        if (!rings.has(a)) { const r = HOLE_RING[rings.size / 2 % HOLE_RING.length]; rings.set(a, r); rings.set(b, r); }
      }
      for (const [c, ring] of rings) drawHole(ctx, cx(c % s.w), cy(Math.floor(c / s.w)), u, ring);
      for (let c = 0; c < s.w * s.h; c++) {
        const x = c % s.w, y = (c - x) / s.w;
        if (s.solid[c] === 1) drawHedge(ctx, cx(x), cy(y), u, c);
        else if (s.solid[c] === 2) drawRock(ctx, cx(x), cy(y), u);
      }
      for (const sd of s.seeds ?? []) drawSeed(ctx, cx(sd.x), cy(sd.y), u, (s.t - sd.t) / s.level.sprout.secs, t);
      s.leaves.forEach((l, i) => drawLeaf(ctx, cx(l.x), cy(l.y), u, t, i * 2.1 + l.x));
      for (const b of s.bugs) drawLadybug(ctx, cx(b.x), cy(b.y), u, b.dx, b.dy, t);
      if (s.form === 'fly' && s.phase === 'run') drawWind(ctx, s, ox, oy, u, t);
      // Yesterday's path: the ghost, see-through.
      const ghost = ghostCells(s);
      if (ghost.length && s.phase !== 'done') {
        ctx.globalAlpha = 0.45;
        for (let i = ghost.length - 1; i >= 0; i--) {
          const gg = ghost[i];
          if (i) drawSegment(ctx, cx(gg.x), cy(gg.y), u, i, t, null, SKINS.ghost);
          else {
            const nx = ghost[1] ? Math.sign(gg.x - ghost[1].x) : 1, ny = ghost[1] ? Math.sign(gg.y - ghost[1].y) : 0;
            drawSegment(ctx, cx(gg.x), cy(gg.y), u, 0, t, { dx: Math.abs(gg.x - (ghost[1]?.x ?? gg.x)) > 1 ? -nx : nx, dy: ny }, SKINS.ghost);
          }
        }
        ctx.globalAlpha = 1;
      }

      // The caterpillar: each segment slides from where it was to where it is.
      const won = winAt >= 0 ? time - winAt : -1;
      const k = s.phase === 'run' && !s.stopped ? Math.min(1, s.acc * s.level.speed) : 1;
      const pos = s.body.map((b, i) => {
        const p = s.prev[i] ?? b;
        if (Math.abs(p.x - b.x) + Math.abs(p.y - b.y) > 1.5) return { x: b.x, y: b.y };
        return { x: p.x + (b.x - p.x) * k, y: p.y + (b.y - p.y) * k };
      });
      const hp = pos[0];
      const flyingWin = s.result?.flying;
      if (won < 0 && s.form === 'cocoon') {
        drawCocoon(ctx, cx(hp.x), cy(hp.y), u, time, 1 - s.cocoonT / s.level.morph.secs);
      } else if (won < 0 && s.form === 'fly') {
        // The butterfly, with a little sparkly trail.
        for (const p of s.prev.slice(0, 1)) sparkle(ctx, cx(p.x), cy(p.y), u * 0.25, time * 4, CANDY.lemon);
        drawButterfly(ctx, cx(hp.x), cy(hp.y), u * 0.85, time);
      } else if (won < 0) {
        const blink = s.phase === 'ouch' && Math.floor(time * 8) % 2 === 0;
        if (!blink) {
          const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[s.dir];
          // The mirror twin, in blue, behind the hedge.
          const twin = twinBody(s);
          if (twin.length) {
            for (let i = pos.length - 1; i >= 1; i--) drawSegment(ctx, cx(s.w - 1 - pos[i].x), cy(pos[i].y), u, i, t, null, SKINS.twin);
            drawSegment(ctx, cx(s.w - 1 - hp.x), cy(hp.y), u, 0, t, { dx: -d[0], dy: d[1], ouch: s.phase === 'ouch' }, SKINS.twin);
          }
          for (let i = pos.length - 1; i >= 1; i--) shadow(ctx, cx(pos[i].x) + u * 0.08, cy(pos[i].y) + u * 0.36, u * 0.34, u * 0.1, 0.16);
          for (let i = pos.length - 1; i >= 1; i--) drawSegment(ctx, cx(pos[i].x), cy(pos[i].y), u, i, t, null, s.body[i]?.under ? SKINS.belly : null);
          drawSegment(ctx, cx(hp.x), cy(hp.y), u, 0, t, { dx: d[0], dy: d[1], ouch: s.phase === 'ouch', happy: time - ouchAt > 2 && s.leaves.length && s.eaten > 0 && s.eaten % 3 === 0 }, s.body[0]?.under ? SKINS.belly : null);
        }
        if (s.phase === 'ready') {
          const r = u * (0.75 + 0.08 * Math.sin(t * 5));
          ctx.strokeStyle = rgba('#ffffff', 0.85);
          ctx.lineWidth = Math.max(2, u * 0.08);
          ctx.beginPath(); ctx.arc(cx(hp.x), cy(hp.y), r, 0, TAU); ctx.stroke();
        }
      } else if (flyingWin) {
        // Already a butterfly: off it flies.
        const hx = cx(hp.x), hy = cy(hp.y);
        drawButterfly(ctx, hx + Math.sin(won * 2.2) * u * 2, hy - won * u * 2.2, u * (0.85 + Math.min(1, won) * 0.6), time);
      } else {
        // Curl up into a cocoon at the head, then a butterfly flies out.
        const pull = Math.min(1, won / 0.9);
        const hx = cx(hp.x), hy = cy(hp.y);
        if (won < 0.9) {
          for (let i = pos.length - 1; i >= 0; i--) {
            const x = cx(pos[i].x) + (hx - cx(pos[i].x)) * pull, y = cy(pos[i].y) + (hy - cy(pos[i].y)) * pull;
            drawSegment(ctx, x, y, u * (1 - pull * 0.3), i, t);
          }
        }
        if (won >= 0.6 && won < 2.2) drawCocoon(ctx, hx, hy, u, time, won > 1.4 ? 1 : 0);
        if (won >= 2.0) {
          const f = won - 2.0;
          const bx = hx + Math.sin(f * 2.2) * u * 2, by = hy - f * u * 2.2;
          drawButterfly(ctx, bx, by, u * (1 + Math.min(1, f) * 0.6), time);
          if (Math.floor(time * 10) % 3 === 0) sparkle(ctx, bx - u * 0.6, by + u * 0.6, u * 0.3, time * 3, CANDY.lemon);
        }
      }
      // Crumbs and stars.
      for (const b of bits) {
        ctx.globalAlpha = Math.min(1, b.life * 2);
        if (b.star) sparkle(ctx, ox + b.x * u, oy + b.y * u, u * 0.25, time * 4, b.c);
        else { ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(ox + b.x * u, oy + b.y * u, u * 0.08, 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    },
  };
}
