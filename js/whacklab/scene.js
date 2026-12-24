// Piñata Bop: drawing. A candy garden of holes; little striped paper
// piñatas pop up out of them (tough ones in deep stripes with cracks,
// golden ones that shine, helpers in green caps not to bop). Your mallet is
// a big lollipop that follows the mouse. The strange levels: You're the
// Piñata (a giant mallet's shadow grows over a hole before it lands, and
// candy waits by the holes), Shh! (sleeping piñatas in every hole, candy
// drums popping up between), Conveyor Belt (taffy belts carry the holes),
// Giant Mallet (a ring shows how far your mallet reaches) and The Whole
// Piñata (a nose, paws and a tail, and at the end the whole thing pops out).
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, sparkle, rrect, hash, sprinkle, poly } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { drawHelper, drawFarmer } from '../art/characters.js';
import { drawMallet } from '../towerlab/scene.js';
import { HOLE, MALLET, upPos, DRUM_WAIT } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const STRIPES = [CANDY.strawberry, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape];
const TOUGH = [CANDY.berryRed, CANDY.tangerine, CANDY.blueberry, CANDY.grape];
const GOLD = [CANDY.gold, CANDY.lemon, CANDY.vanilla];

// ---- Little drawings (feet at 0,0; u px a unit) -----------------------------------------------------------------

/**
 * A little paper piñata popping up: a striped body and a donkey head.
 * opts: { kind: pinata | tough | gold | you, hp, dizzy, sleepy, woke, t }
 */
export function drawPinata(ctx, x, y, u, opts = {}) {
  const t = opts.t ?? 0;
  const cols = opts.kind === 'tough' ? TOUGH : opts.kind === 'gold' ? GOLD : STRIPES;
  ctx.save();
  ctx.translate(x, y);
  const w = u * 0.62, h = u * 0.62;
  // body
  rrect(ctx, -w / 2, -h, w, h + u * 0.3, u * 0.16);
  ctx.save();
  ctx.clip();
  const band = (h + u * 0.3) / cols.length / 1.5;
  for (let i = 0; i * band < h + u * 0.3; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(-w / 2, -h + i * band, w, band + 0.5);
  }
  ctx.strokeStyle = rgba('#ffffff', 0.6);
  ctx.lineWidth = Math.max(1, u * 0.015);
  for (let i = 1; i * band < h + u * 0.3; i++) {
    ctx.beginPath();
    for (let j = 0; j <= 10; j++) ctx.lineTo(-w / 2 + (j * w) / 10, -h + i * band + (j % 2) * u * 0.02);
    ctx.stroke();
  }
  // tough ones crack as you bop them
  if (opts.kind === 'tough' && opts.hp < 3) {
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = Math.max(1.2, u * 0.025);
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * 0.9); ctx.lineTo(-w * 0.1, -h * 0.6); ctx.lineTo(-w * 0.25, -h * 0.4);
    if (opts.hp < 2) { ctx.moveTo(w * 0.3, -h * 0.8); ctx.lineTo(w * 0.1, -h * 0.5); ctx.lineTo(w * 0.28, -h * 0.25); }
    ctx.stroke();
  }
  ctx.restore();
  rrect(ctx, -w / 2, -h, w, h + u * 0.3, u * 0.16);
  outline(ctx, cols[0], Math.max(1, u * 0.025));
  // head on top
  const hy = -h - u * 0.1;
  for (const ex of [-0.14, 0.12]) poly(ctx, [[ex * u - u * 0.05, hy - u * 0.08], [ex * u, hy - u * 0.32], [ex * u + u * 0.06, hy - u * 0.08]], opts.kind === 'gold' ? CANDY.gold : CANDY.lemon, 1);
  oval(ctx, 0, hy, u * 0.24, u * 0.19, opts.kind === 'gold' ? CANDY.lemon : CANDY.bubblegum, { line: Math.max(1, u * 0.02) });
  oval(ctx, u * 0.12, hy + u * 0.06, u * 0.11, u * 0.08, CANDY.strawberry, { glossy: false, line: 1 });
  if (opts.dizzy) {
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = Math.max(1.2, u * 0.025);
    for (const dx of [-0.08, 0.06]) {
      ctx.beginPath();
      for (let k = 0; k <= 12; k++) { const a = k * 0.9, r = (k / 12) * u * 0.05; ctx.lineTo(dx * u + Math.cos(a) * r, hy - u * 0.04 + Math.sin(a) * r); }
      ctx.stroke();
    }
  } else eyes(ctx, -u * 0.01, hy - u * 0.04, u * 0.07, u * 0.04, t, !!opts.sleepy);
  if (opts.woke) {
    ctx.fillStyle = CANDY.licorice;
    ctx.beginPath(); ctx.ellipse(u * 0.04, hy + u * 0.1, u * 0.03, u * 0.04, 0, 0, TAU); ctx.fill();
  }
  if (opts.kind === 'you') drawStar(ctx, 0, hy - u * 0.3, u * 0.1, CANDY.gold);
  ctx.restore();
}

function drawStar(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  outline(ctx, color, 1);
}

/** A noisy candy drum (Shh!). */
export function drawDrum(ctx, x, y, u, t) {
  ctx.save();
  ctx.translate(x, y);
  const w = u * 0.56, h = u * 0.5;
  rrect(ctx, -w / 2, -h, w, h + u * 0.2, u * 0.06);
  ctx.fillStyle = CANDY.cherry;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, u * 0.04);
  ctx.beginPath();
  for (let j = 0; j <= 6; j++) ctx.lineTo(-w / 2 + (j * w) / 6, -h * 0.75 + (j % 2) * h * 0.45);
  ctx.stroke();
  ctx.restore();
  outline(ctx, CANDY.cherry, Math.max(1, u * 0.025));
  oval(ctx, 0, -h, w / 2, u * 0.1, CANDY.cream, { glossy: false, line: Math.max(1, u * 0.02) });
  // sticks bouncing
  const b = Math.abs(Math.sin(t * 14)) * u * 0.08;
  for (const d of [-1, 1]) {
    ctx.strokeStyle = CANDY.caramel;
    ctx.lineWidth = Math.max(2, u * 0.04);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(d * w * 0.15, -h - u * 0.05 - (d > 0 ? b : u * 0.08 - b)); ctx.lineTo(d * w * 0.55, -h - u * 0.35); ctx.stroke();
    ball(ctx, d * w * 0.15, -h - u * 0.05 - (d > 0 ? b : u * 0.08 - b), u * 0.05, CANDY.bubblegum, { line: 1 });
  }
  // noise lines
  ctx.strokeStyle = rgba(CANDY.licorice, 0.5);
  ctx.lineWidth = Math.max(1, u * 0.02);
  for (const d of [-1, 1]) for (let k = 0; k < 2; k++) {
    ctx.beginPath(); ctx.arc(0, -h * 0.6, w * (0.7 + k * 0.2), d > 0 ? -0.5 : Math.PI - 0.5, d > 0 ? 0.5 : Math.PI + 0.5); ctx.stroke();
  }
  ctx.restore();
}

/** The Whole Piñata's bits: its nose, a paw or its tail. */
function drawPart(ctx, x, y, u, kind, t, dizzy) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'nose') {
    oval(ctx, 0, -u * 0.45, u * 0.42, u * 0.36, CANDY.bubblegum, { line: Math.max(1, u * 0.025) });
    oval(ctx, 0, -u * 0.32, u * 0.3, u * 0.2, CANDY.strawberry, { glossy: false, line: 1 });
    ctx.fillStyle = CANDY.berryRed;
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * u * 0.11, -u * 0.33, u * 0.05, u * 0.07, d * 0.3, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = shade(CANDY.bubblegum, -0.4);
    ctx.lineWidth = Math.max(1, u * 0.015);
    for (const d of [-1, 1]) for (let k = 0; k < 2; k++) {
      ctx.beginPath(); ctx.moveTo(d * u * 0.3, -u * (0.4 + k * 0.08)); ctx.lineTo(d * u * 0.55, -u * (0.45 + k * 0.12)); ctx.stroke();
    }
    if (dizzy) for (let i = 0; i < 3; i++) drawStar(ctx, Math.cos(t * 5 + i * 2.1) * u * 0.35, -u * 0.85 + Math.sin(t * 5 + i * 2.1) * u * 0.08, u * 0.07, CANDY.lemon);
  } else if (kind === 'paw') {
    rrect(ctx, -u * 0.13, -u * 0.7, u * 0.26, u * 0.9, u * 0.1);
    ctx.fillStyle = CANDY.lemon;
    ctx.fill();
    outline(ctx, CANDY.lemon, Math.max(1, u * 0.02));
    rrect(ctx, -u * 0.16, -u * 0.8, u * 0.32, u * 0.16, u * 0.06);
    ctx.fillStyle = CANDY.chocolate;
    ctx.fill();
    ctx.translate(0, Math.sin(t * 6) * u * 0.02);
  } else {
    ctx.rotate(Math.sin(t * 6) * 0.25);
    STRIPES.forEach((c, i) => { rrect(ctx, -u * 0.05 + (i - 2) * u * 0.05, -u * 0.8, u * 0.07, u * 0.9, u * 0.03); ctx.fillStyle = c; ctx.fill(); });
  }
  ctx.restore();
}

/** A wrapped sweet (You're the Piñata). */
function drawSweet(ctx, x, y, u, i) {
  const c = [CANDY.strawberry, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape][i % 5];
  for (const d of [-1, 1]) poly(ctx, [[x + d * u * 0.1, y], [x + d * u * 0.24, y - u * 0.08], [x + d * u * 0.24, y + u * 0.08]], c, 1);
  oval(ctx, x, y, u * 0.13, u * 0.1, c, { line: 1 });
}

// ---- The scene ------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let time = 0;
  let swing = -9;
  let winAt = -1;
  let view = { u: 60, ox: 0, oy: 0 };
  const pointer = { x: -99, y: -99, on: false };
  const scene = {
    get view() { return view; },
    pointer,
    toWorld(px, py) { return { x: (px - view.ox) / view.u, y: (py - view.oy) / view.u }; },
    reset() { fx = []; swing = -9; winAt = -1; },
    onEvent(e) {
      const add = (o) => fx.push({ life: 0.6, max: 0.6, ...o });
      if (e.type === 'swing') swing = time;
      if (e.type === 'bop') for (let i = 0; i < (e.candy > 1 ? 14 : 8); i++) add({ kind: 'bit', x: e.x, y: e.y - 0.4, a: (i * TAU) / (e.candy > 1 ? 14 : 8), c: SPRINKLES[i % SPRINKLES.length], life: 0.7, max: 0.7, gold: e.candy > 1 });
      if (e.type === 'crack' || e.type === 'nose') for (let i = 0; i < 4; i++) add({ kind: 'star', x: e.x, y: e.y - 0.6, a: (i * TAU) / 4 });
      if (e.type === 'oops') add({ kind: 'text', x: e.x, y: e.y - 1, text: 'Ouch!', life: 0.9, max: 0.9 });
      if (e.type === 'wake') add({ kind: 'text', x: e.x, y: e.y - 1.1, text: e.why === 'drum' ? 'BANG!' : 'Hey!', life: 1, max: 1 });
      if (e.type === 'giggle') add({ kind: 'text', x: e.x, y: e.y - 1, text: 'Hee hee!', life: 0.8, max: 0.8 });
      if (e.type === 'miss') add({ kind: 'puff', x: e.x, y: e.y, life: 0.4, max: 0.4 });
      if (e.type === 'slam') add({ kind: 'ring', x: e.x, y: e.y, life: 0.4, max: 0.4 });
      if (e.type === 'bonk') for (let i = 0; i < 5; i++) add({ kind: 'star', x: e.x, y: e.y - 0.6, a: (i * TAU) / 5, life: 0.8, max: 0.8 });
      if (e.type === 'done') winAt = time;
    },
    update(dt) {
      time += dt;
      for (const p of fx) p.life -= dt;
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const avail = Math.max(60, H - top - bottom);
      const bw = s.width + 0.6, bh = s.height + (L.shh ? 1.4 : 1.1) + (L.drum ? 0.6 : 0);
      const u = Math.max(20, Math.min((W - 24) / bw, avail / bh));
      const ox = (W - s.width * u) / 2;
      const oy = top + (avail - bh * u) / 2 + 0.9 * u;
      view = { u, ox, oy };
      const X = (x) => ox + x * u, Y = (y) => oy + y * u;
      drawGarden(ctx, s, W, H, { X, Y, u, t });
      if (L.belt) drawBelts(ctx, s, { X, Y, u, t });
      for (const tr of s.trails) drawTrail(ctx, s, tr, { X, Y, u, t });
      if (L.team) drawLooks(ctx, s, { X, Y, u, t });
      // holes, back to front, each with what's popping out of it
      const order = [...s.holes].sort((a, b) => a.y - b.y || a.x - b.x);
      for (const h of order) {
        const hx = X(h.x), hy = Y(h.y);
        if (L.team && s.team[h.id].gold) {
          ctx.fillStyle = rgba(CANDY.lemon, 0.45 + 0.15 * Math.sin(t * 3 + h.id));
          ctx.beginPath(); ctx.ellipse(hx, hy, u * 0.56, u * 0.24, 0, 0, TAU); ctx.fill();
        }
        drawHoleBack(ctx, hx, hy, u);
        const occupants = [];
        for (const up of s.ups) if (up.hole === h.id) occupants.push(up);
        ctx.save();
        ctx.beginPath();
        ctx.rect(hx - u * 0.6, hy - u * 3, u * 1.2, u * 3);
        ctx.ellipse(hx, hy, u * 0.42, u * 0.15, 0, 0, Math.PI);
        ctx.clip();
        for (const up of occupants) drawUp(ctx, up, hx, hy, u, t);
        if (L.shh) {
          const sl = s.sleepers[h.id];
          drawPinata(ctx, hx, hy + u * 0.32, u, { t, sleepy: sl.wake <= 0, woke: sl.wake > 0 });
        }
        if (L.team && s.team[h.id].k > 0) drawPinata(ctx, hx, hy + (1 - s.team[h.id].k) * u * 1.15 + u * 0.05, u, { t: t + h.id * 0.7, kind: 'you', dizzy: s.team[h.id].dizzy > 0 });
        if (L.you && s.you.hole === h.id) drawPinata(ctx, hx, hy + (1 - s.you.k) * u * 1.15 + u * 0.05, u, { t, kind: 'you', dizzy: s.you.dizzy > 0 });
        ctx.restore();
        drawHoleFront(ctx, hx, hy, u);
        if (L.shh && s.sleepers[h.id].wake <= 0) {
          ctx.fillStyle = rgba(CANDY.blueberry, 0.7);
          ctx.font = `800 ${Math.round(u * 0.22)}px "Baloo 2", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          const z = (t * 0.6 + h.id * 0.3) % 1;
          ctx.fillText('z', hx + u * 0.3 + z * u * 0.2, hy - u * 1.05 - z * u * 0.4);
        }
        if (L.you) for (const c of s.candies) if (c.hole === h.id) drawSweet(ctx, hx + u * 0.48, hy - u * 0.05 + Math.sin(t * 3 + h.id) * u * 0.02, u, c.kind);
      }
      // Shh!: drums pop up out of the grass
      if (L.shh) {
        for (const up of s.ups) {
          const p = upPos(s, up);
          ctx.save();
          ctx.beginPath();
          ctx.rect(X(p.x) - u, Y(p.y) - u * 2, u * 2, u * 2 + u * 0.12);
          ctx.clip();
          drawDrum(ctx, X(p.x), Y(p.y) + (1 - up.k) * u * 0.8, u * 0.9, t);
          ctx.restore();
          ctx.fillStyle = rgba(EARTH.grassDark, 0.8);
          ctx.beginPath(); ctx.ellipse(X(p.x), Y(p.y) + u * 0.1, u * 0.32, u * 0.07, 0, 0, TAU); ctx.fill();
        }
      }
      if (L.you) drawGiantMallet(ctx, s, { X, Y, u, t });
      if (L.team) {
        for (const p of s.team) if (p.dizzy > 0) {
          const h = s.holes[p.hole];
          for (let k = 0; k < 3; k++) { const a = t * 4 + (k * TAU) / 3; drawStar(ctx, X(h.x) + Math.cos(a) * u * 0.32, Y(h.y) - u * 0.25 + Math.sin(a) * u * 0.08, u * 0.07, CANDY.lemon); }
        }
        if (s.drum) drawTeamDrum(ctx, s, { X, Y, u, t });
        for (const b of [...s.boppers].sort((a, c) => a.y - c.y)) drawBopper(ctx, s, b, { X, Y, u, t });
      }
      drawFx(ctx, fx, { X, Y, u, t });
      if (winAt >= 0) drawWin(ctx, s, { X, Y, u, t }, time - winAt);
      // your lollipop mallet follows the mouse
      if (pointer.on && !L.you && s.phase !== 'done') {
        const k = Math.max(0, 1 - (time - swing) / 0.18);
        const r = s.malletR / 0.55;
        if (L.grow) {
          ctx.strokeStyle = rgba('#ffffff', 0.8);
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.arc(pointer.x, pointer.y, s.malletR * u, 0, TAU); ctx.stroke();
          ctx.setLineDash([]);
        }
        drawMallet(ctx, pointer.x + u * 0.25 * r, pointer.y - u * 0.35 * r, u * 0.75 * Math.min(2.2, r), 0.7 - k * 1.1);
      }
    },
  };
  return scene;
}

function drawGarden(ctx, s, W, H, m) {
  const { X, Y, u } = m;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, CANDY.sky);
  g.addColorStop(0.35, CANDY.cream);
  g.addColorStop(0.36, EARTH.grassLight);
  g.addColorStop(1, EARTH.grass);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // a soft garden bed under the holes
  rrect(ctx, X(-0.3), Y(-0.6), (s.width + 0.6) * u, (s.height + (s.level.shh ? 0.9 : 0.6)) * u, u * 0.4);
  ctx.fillStyle = EARTH.grassDark;
  ctx.fill();
  rrect(ctx, X(-0.25), Y(-0.55), (s.width + 0.5) * u, (s.height + (s.level.shh ? 0.8 : 0.5)) * u, u * 0.36);
  ctx.fillStyle = EARTH.grass;
  ctx.fill();
  // little candy flowers round the edge
  for (let i = 0; i < 14; i++) {
    const fx = X(-0.2 + hash(i, 1) * (s.width + 0.4)), fy = Y(-0.5) + (i % 2 ? (s.height + 0.4) * u : 0);
    for (let k = 0; k < 5; k++) ball(ctx, fx + Math.cos(k * 1.26) * u * 0.07, fy + Math.sin(k * 1.26) * u * 0.07, u * 0.05, [CANDY.bubblegum, CANDY.lemon, CANDY.grape][i % 3], { line: 0.6, glossy: false });
    ball(ctx, fx, fy, u * 0.04, CANDY.cream, { line: 0.5, glossy: false });
  }
}

function drawBelts(ctx, s, m) {
  const { X, Y, u, t } = m;
  for (let r = 0; r < s.level.rows; r++) {
    const y = Y((r + 0.5) * HOLE);
    const v = s.holes.find((h) => h.row === r).v;
    rrect(ctx, X(-0.2), y - u * 0.3, (s.width + 0.4) * u, u * 0.6, u * 0.3);
    ctx.fillStyle = CANDY.grape;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rgba('#ffffff', 0.4);
    ctx.lineWidth = u * 0.08;
    const off = ((t * v * u) % (u * 0.5) + u * 0.5) % (u * 0.5);
    for (let x = X(-1) + off; x < X(s.width + 1); x += u * 0.5) { ctx.beginPath(); ctx.moveTo(x, y - u * 0.3); ctx.lineTo(x - u * 0.2, y + u * 0.3); ctx.stroke(); }
    ctx.restore();
    rrect(ctx, X(-0.2), y - u * 0.3, (s.width + 0.4) * u, u * 0.6, u * 0.3);
    outline(ctx, CANDY.grape, 1.5);
  }
}

function drawHoleBack(ctx, x, y, u) {
  ctx.fillStyle = rgba(EARTH.soilDark, 1);
  ctx.beginPath(); ctx.ellipse(x, y, u * 0.44, u * 0.17, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba(CANDY.licorice, 0.85);
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.02, u * 0.38, u * 0.12, 0, 0, TAU); ctx.fill();
}
function drawHoleFront(ctx, x, y, u) {
  ctx.strokeStyle = EARTH.soilLight;
  ctx.lineWidth = Math.max(3, u * 0.08);
  ctx.beginPath(); ctx.ellipse(x, y, u * 0.44, u * 0.17, 0, 0.05, Math.PI - 0.05); ctx.stroke();
  ctx.strokeStyle = EARTH.soil;
  ctx.lineWidth = Math.max(1, u * 0.025);
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.03, u * 0.47, u * 0.2, 0, 0.1, Math.PI - 0.1); ctx.stroke();
}

function drawUp(ctx, up, hx, hy, u, t) {
  const rise = (1 - up.k) * u * 1.25;
  const y = hy + rise + u * 0.05;
  if (up.kind === 'friend') {
    drawHelper(ctx, hx, y + u * 0.6, (u * 0.95) / 60, t + up.id, {});
  } else if (up.kind === 'nose' || up.kind === 'paw' || up.kind === 'tail') {
    drawPart(ctx, hx, y + u * 0.1, u, up.kind, t, up.state === 'bopped');
  } else {
    drawPinata(ctx, hx, y + u * 0.15, u, { t, kind: up.kind, hp: up.hp, dizzy: up.state === 'bopped' });
    if (up.kind === 'gold') sparkle(ctx, hx + u * 0.3, y - u * 0.9, u * 0.12, t * 5, '#ffffff');
  }
}

function drawTrail(ctx, s, tr, m) {
  const { X, Y, u } = m;
  const a = s.holes[tr.from], b = s.holes[tr.to];
  const k = Math.min(1, tr.t / tr.len);
  // a line of little dirt bumps, the newest one moving
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const f = (i / n) * k;
    if (f > k) break;
    const x = X(a.x + (b.x - a.x) * f), y = Y(a.y + (b.y - a.y) * f) - u * 0.05;
    const r = u * (i === n ? 0.16 : 0.1);
    ctx.fillStyle = EARTH.soil;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = EARTH.soilLight;
    ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.4, r * 0.5, r * 0.3, 0, 0, TAU); ctx.fill();
  }
  const x = X(a.x + (b.x - a.x) * k), y = Y(a.y + (b.y - a.y) * k) - u * 0.05;
  ctx.fillStyle = EARTH.soil;
  ctx.beginPath(); ctx.ellipse(x, y, u * 0.24, u * 0.16, 0, Math.PI, 0); ctx.fill();
  outline(ctx, EARTH.soil, 1);
}

function drawGiantMallet(ctx, s, m) {
  const { X, Y, u } = m;
  const mm = s.mallet;
  if (mm.hole < 0 || mm.phase === 'wait') return;
  const h = s.holes[mm.hole];
  const x = X(h.x), y = Y(h.y);
  const k = mm.phase === 'aim' ? Math.min(1, mm.t / MALLET.warn) : 1;
  // the shadow grows as it comes down
  ctx.fillStyle = rgba(CANDY.licorice, 0.15 + 0.3 * k);
  ctx.beginPath(); ctx.ellipse(x, y, u * (0.3 + 0.35 * k), u * (0.12 + 0.12 * k), 0, 0, TAU); ctx.fill();
  const lift = mm.phase === 'aim' ? (1 - k) * u * 2.5 + u * 0.9 : u * 0.25;
  drawMallet(ctx, x, y - lift - u * 0.5, u * 1.6, Math.PI);
}

function drawFx(ctx, fx, m) {
  const { X, Y, u, t } = m;
  for (const p of fx) {
    const k = 1 - p.life / p.max;
    if (p.kind === 'bit') sprinkle(ctx, X(p.x) + Math.cos(p.a) * u * k * 1.2, Y(p.y) + Math.sin(p.a) * u * k * 1.0 + k * k * u * 0.8, u * (p.gold ? 0.2 : 0.16), p.a + k * 5, p.gold ? CANDY.gold : p.c);
    if (p.kind === 'star') drawStar(ctx, X(p.x) + Math.cos(p.a + t * 4) * u * 0.4, Y(p.y) + Math.sin(p.a + t * 4) * u * 0.12, u * 0.09, CANDY.lemon);
    if (p.kind === 'text') {
      ctx.fillStyle = rgba(CANDY.chocolate, 1 - k);
      ctx.font = `800 ${Math.round(u * 0.32)}px "Baloo 2", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(p.text, X(p.x), Y(p.y) - k * u * 0.4);
    }
    if (p.kind === 'puff') {
      ctx.fillStyle = rgba(EARTH.soilLight, 0.6 * (1 - k));
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(X(p.x) + (i - 1.5) * u * 0.15, Y(p.y) - u * 0.1 - k * u * 0.2, u * 0.1, 0, TAU); ctx.fill(); }
    }
    if (p.kind === 'ring') {
      ctx.strokeStyle = rgba(EARTH.soil, 1 - k);
      ctx.lineWidth = Math.max(2, u * 0.05);
      ctx.beginPath(); ctx.ellipse(X(p.x), Y(p.y), u * (0.4 + k * 0.6), u * (0.15 + k * 0.2), 0, 0, TAU); ctx.stroke();
    }
  }
}

/** The win: a shower of candy (the Whole Piñata pops right out first). */
function drawWin(ctx, s, m, k) {
  const { X, Y, u, t } = m;
  const cx = s.width / 2, cy = s.height / 2;
  if (s.level.whole) {
    const up = Math.min(1, k / 0.6);
    ctx.save();
    ctx.translate(X(cx), Y(cy) + (1 - up) * u * 3);
    ctx.scale(2.6, 2.6);
    drawPinata(ctx, 0, u * 0.3, u, { t, kind: 'pinata', dizzy: true });
    ctx.restore();
  }
  for (let i = 0; i < 36; i++) {
    const tt = k - hash(i, 4) * 0.8;
    if (tt <= 0) continue;
    const vx = (hash(i, 5) - 0.5) * 6, vy = -4 - hash(i, 6) * 4;
    const x = cx + vx * tt, y = cy - 1 + vy * tt + 6 * tt * tt;
    sprinkle(ctx, X(x), Y(y), u * 0.2, i + tt * 6, SPRINKLES[i % SPRINKLES.length]);
  }
  for (let i = 0; i < 8; i++) sparkle(ctx, X(hash(i, 7) * s.width), Y(hash(i, 8) * s.height), u * 0.2, k * 4 + i, CANDY.lemon);
}

// ---- Peekaboo Team ---------------------------------------------------------------------------------------------

/** Where each farmer is looking: a soft see-through wedge on the grass. */
function drawLooks(ctx, s, m) {
  const { X, Y, u } = m;
  const L = s.level;
  for (const b of s.boppers) {
    if (b.phase === 'nap') continue;
    const chasing = b.target >= 0;
    ctx.fillStyle = rgba(chasing ? CANDY.cherry : CANDY.lemon, chasing ? 0.22 : 0.18);
    ctx.beginPath();
    ctx.moveTo(X(b.x), Y(b.y));
    ctx.arc(X(b.x), Y(b.y), L.sees * u, b.face - L.cone, b.face + L.cone);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBopper(ctx, s, b, m) {
  const { X, Y, u, t } = m;
  const x = X(b.x), y = Y(b.y);
  const walking = b.phase === 'walk';
  const dir = Math.cos(b.face) < 0 ? -1 : 1;
  drawFarmer(ctx, x, y, u / 55, b.phase === 'nap' ? 0 : t, { dir, hop: walking ? Math.abs(Math.sin(t * 9 + b.id)) * 0.18 : 0 });
  // The foam lollipop mallet: up high while swinging, else on the shoulder.
  const k = b.phase === 'swing' ? Math.min(1, b.t / s.level.wind) : 0;
  if (b.phase === 'swing') {
    const h = s.holes[b.target];
    drawMallet(ctx, X(h.x) + u * 0.1, Y(h.y) - u * (1.3 - k * 0.2), u * 0.9, Math.PI * (0.9 + 0.2 * k));
    ctx.fillStyle = rgba(CANDY.licorice, 0.12 + 0.25 * k);
    ctx.beginPath(); ctx.ellipse(X(h.x), Y(h.y), u * (0.25 + 0.2 * k), u * (0.1 + 0.06 * k), 0, 0, TAU); ctx.fill();
  } else drawMallet(ctx, x + dir * u * 0.28, y - u * 0.75, u * 0.6, dir * 0.5);
  if (b.phase === 'nap') {
    ctx.fillStyle = rgba(CANDY.blueberry, 0.8);
    ctx.font = `800 ${Math.round(u * 0.3)}px "Baloo 2", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    for (let i = 0; i < 2; i++) { const z = (t * 0.6 + i * 0.5) % 1; ctx.fillText('z', x + u * 0.3 + z * u * 0.25, y - u * 1.1 - z * u * 0.5); }
  }
  if (b.target >= 0 && b.phase === 'walk') {
    ctx.fillStyle = CANDY.cherry;
    ctx.font = `800 ${Math.round(u * 0.36)}px "Baloo 2", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - u * 1.2);
  }
}

function drawTeamDrum(ctx, s, m) {
  const { X, Y, u, t } = m;
  const d = s.drum;
  const shake = d.bang > 0 ? Math.sin(t * 60) * u * 0.04 : 0;
  ctx.save();
  if (d.wait > 0) ctx.globalAlpha = 0.55;
  drawDrum(ctx, X(d.x) + shake, Y(d.y) + u * 0.3, u * 0.8, t);
  ctx.restore();
  if (d.wait > 0) {
    ctx.strokeStyle = rgba('#ffffff', 0.9);
    ctx.lineWidth = Math.max(2, u * 0.05);
    ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), u * 0.42, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - d.wait / DRUM_WAIT)); ctx.stroke();
  }
}
