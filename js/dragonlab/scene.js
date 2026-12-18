// Achoo Flight: drawing. A minty baby sugar dragon flapping through a
// candy sky: puffy clouds, rock-candy crystals to sneeze through, gumdrop
// gates, soda bubbles, grumpy thunderclouds that glow before they zap,
// windy streamers, sugar stars, pepper flowers and the Peppermint Cave at
// the end. Night Flight is dark with a glow round the dragon. The strange
// levels: Flap Time tints the world still while you let go; Tiny Planet
// wraps the flight round a little round world; You Are the Wind shows the
// puffs; Two Skies stacks a second, upside-down sky under the first; The
// Big Sneeze is pink and fuzzy inside, then flowery on the way back out.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes: glows fade in and out slowly.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, sparkle, rrect, hash, poly, mix } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { H, R, ZAP, PUFF_SECS, PUFF_R, pathAt, gateHalf, zapState, wallHalf, cloudY } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// ---- Little drawings (at local 0,0, u px a unit) -------------------------------------------------------------

/** The baby sugar dragon, facing right (dir -1: left). flap 0..1 wing beat. */
export function drawDragon(ctx, x, y, u, t, opts = {}) {
  const c = CANDY.mint;
  const s = u * 0.62;
  ctx.save();
  ctx.translate(x, y);
  if (opts.dir < 0) ctx.scale(-1, 1);
  ctx.rotate((opts.tilt ?? 0) + (opts.oof ? Math.sin(t * 22) * 0.25 : 0));
  // tail
  ctx.beginPath();
  ctx.moveTo(-s * 0.6, s * 0.1);
  ctx.quadraticCurveTo(-s * 1.5, s * 0.3 + Math.sin(t * 5) * s * 0.2, -s * 1.7, -s * 0.2);
  ctx.quadraticCurveTo(-s * 1.3, s * 0.05, -s * 0.5, -s * 0.25);
  ctx.closePath();
  ctx.fillStyle = c; ctx.fill(); outline(ctx, c, Math.max(1, u * 0.03));
  poly(ctx, [[-s * 1.7, -s * 0.2], [-s * 1.95, -s * 0.45], [-s * 1.85, -s * 0.05]], CANDY.grape, 1);
  // back wing
  const beat = Math.sin(t * (opts.flapping ? 20 : 7));
  const wing = (dx, shadeIt) => {
    ctx.save();
    ctx.translate(dx, -s * 0.35);
    ctx.rotate(-0.5 + beat * 0.55);
    poly(ctx, [[0, 0], [-s * 0.45, -s * 1.05], [s * 0.15, -s * 0.85], [s * 0.6, -s * 1.05], [s * 0.5, 0]], shadeIt ? shade(CANDY.grape, 0.15) : CANDY.grape, 1);
    ctx.restore();
  };
  wing(-s * 0.1, true);
  // body and belly
  oval(ctx, 0, 0, s * 0.85, s * 0.62, c, { line: Math.max(1, u * 0.03) });
  oval(ctx, s * 0.12, s * 0.2, s * 0.5, s * 0.33, CANDY.vanilla, { glossy: false, line: 0.8 });
  wing(s * 0.15, false);
  // head
  ball(ctx, s * 0.95, -s * 0.45, s * 0.52, c, { line: Math.max(1, u * 0.03) });
  oval(ctx, s * 1.38, -s * 0.32, s * 0.24, s * 0.18, shade(c, -0.2), { glossy: false, line: 1 });
  for (let i = 0; i < 3; i++) ball(ctx, s * (0.62 + i * 0.22), -s * (0.98 - Math.abs(i - 1) * 0.06), s * 0.09, CANDY.lemon, { glossy: false, line: 0.6 });
  eyes(ctx, s * 1.02, -s * 0.55, s * 0.17, s * 0.12, t, opts.sneezy);
  smile(ctx, s * 1.1, -s * 0.22, s * 0.13, opts.happy || opts.sneezy);
  if (opts.blush !== false) {
    ctx.fillStyle = rgba(CANDY.strawberry, 0.45);
    ctx.beginPath(); ctx.arc(s * 0.82, -s * 0.3, s * 0.09, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawCloudBlob(ctx, u, r, colour = '#ffffff', line = CANDY.sky) {
  const k = r * u;
  const puffs = [[-0.55, 0.15, 0.55], [0, -0.2, 0.7], [0.55, 0.1, 0.55], [0.15, 0.3, 0.5], [-0.25, 0.3, 0.45]];
  ctx.fillStyle = shade(line, 0.2);
  for (const [dx, dy, rr] of puffs) { ctx.beginPath(); ctx.arc(dx * k, dy * k, rr * k + Math.max(1.2, u * 0.03), 0, TAU); ctx.fill(); }
  ctx.fillStyle = colour;
  for (const [dx, dy, rr] of puffs) { ctx.beginPath(); ctx.arc(dx * k, dy * k, rr * k, 0, TAU); ctx.fill(); }
  ctx.fillStyle = rgba('#ffffff', 0.7);
  ctx.beginPath(); ctx.ellipse(-0.2 * k, -0.4 * k, 0.32 * k, 0.16 * k, -0.3, 0, TAU); ctx.fill();
}

function drawRock(ctx, u, r, t) {
  const k = r * u;
  const cols = [CANDY.bubblegum, CANDY.grape, CANDY.sky];
  [[-0.45, 0.25, 0.55, -0.25], [0.35, 0.3, 0.6, 0.3], [0, 0, 1, 0]].forEach(([dx, dy, h, a], i) => {
    ctx.save();
    ctx.translate(dx * k, dy * k);
    ctx.rotate(a);
    poly(ctx, [[-0.28 * k, 0.5 * k], [-0.32 * k, -0.2 * k * h], [0, -0.75 * k * h], [0.32 * k, -0.2 * k * h], [0.28 * k, 0.5 * k]], cols[i], 1.2);
    ctx.fillStyle = rgba('#ffffff', 0.45);
    ctx.beginPath(); ctx.moveTo(-0.15 * k, -0.15 * k * h); ctx.lineTo(0, -0.6 * k * h); ctx.lineTo(-0.05 * k, -0.1 * k * h); ctx.fill();
    ctx.restore();
  });
  sparkle(ctx, 0.3 * k, -0.4 * k, k * 0.25, t * 3, '#ffffff');
}

function drawBubbleThing(ctx, u, r, t) {
  const k = r * u;
  ctx.fillStyle = rgba(CANDY.sky, 0.25);
  ctx.beginPath(); ctx.arc(0, 0, k, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(CANDY.blueberry, 0.6);
  ctx.lineWidth = Math.max(1.5, u * 0.04);
  ctx.stroke();
  ctx.strokeStyle = rgba('#ffffff', 0.8);
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.beginPath(); ctx.arc(0, 0, k * 0.72, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
  ctx.fillStyle = rgba('#ffffff', 0.6);
  for (let i = 0; i < 3; i++) {
    const a = t * 0.7 + i * 2.1;
    ctx.beginPath(); ctx.arc(Math.cos(a) * k * 0.4, Math.sin(a) * k * 0.3 + k * 0.2, k * 0.07, 0, TAU); ctx.fill();
  }
}

function drawGrumpy(ctx, u, r, t, z) {
  const k = r * u;
  if (z?.warn != null) {
    const g = ctx.createRadialGradient(0, 0, k * 0.5, 0, 0, k * 1.8);
    g.addColorStop(0, rgba(CANDY.lemon, 0.5 * z.warn));
    g.addColorStop(1, rgba(CANDY.lemon, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, k * 1.8, 0, TAU); ctx.fill();
  }
  drawCloudBlob(ctx, u, r, mix(CANDY.grape, '#ffffff', 0.45), CANDY.grape);
  eyes(ctx, 0, -k * 0.05, k * 0.25, k * 0.12, t, true);
  ctx.strokeStyle = CANDY.licorice;
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.beginPath(); ctx.arc(0, k * 0.35, k * 0.16, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  if (z?.zap) {
    // a lollipop lightning bolt, zigzagging down
    ctx.strokeStyle = CANDY.lemon;
    ctx.lineWidth = Math.max(3, u * 0.16);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const len = ZAP.len * u;
    ctx.moveTo(0, k);
    for (let i = 1; i <= 6; i++) ctx.lineTo((i % 2 ? 1 : -1) * u * 0.18, k + len * i / 6);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, u * 0.05);
    ctx.stroke();
  }
}

function drawSugar(ctx, u, t, i) {
  const k = u * 0.28;
  ctx.save();
  ctx.rotate(Math.sin(t * 2 + i) * 0.3);
  ctx.beginPath();
  for (let j = 0; j < 10; j++) {
    const a = -Math.PI / 2 + j * Math.PI / 5, rr = j % 2 ? k * 0.45 : k;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = CANDY.lemon; ctx.fill();
  outline(ctx, CANDY.toffee, Math.max(1, u * 0.025));
  ctx.restore();
}

function drawFlower(ctx, u, t, open, colour = CANDY.bubblegum, i = 0) {
  ctx.strokeStyle = EARTH.leafDark;
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, u * 0.45); ctx.stroke();
  const k = u * (0.1 + 0.2 * open);
  for (let j = 0; j < 5; j++) {
    const a = j * TAU / 5 + Math.sin(t + i) * 0.1;
    ball(ctx, Math.cos(a) * k, Math.sin(a) * k, u * (0.08 + 0.1 * open), colour, { glossy: false, line: 0.8 });
  }
  ball(ctx, 0, 0, u * 0.1, CANDY.lemon, { glossy: false, line: 0.8 });
}

function drawPepper(ctx, u, t) {
  ctx.save();
  ctx.rotate(Math.sin(t * 2) * 0.15);
  drawFlower(ctx, u, t, 1, CANDY.cherry);
  ctx.restore();
}

function drawCave(ctx, u, t) {
  // a big minty hill with a cosy mouth and a peppermint swirl above it
  oval(ctx, u * 1.4, 0, u * 2.4, u * 2.2, CANDY.mint);
  oval(ctx, u * 1.0, u * 0.6, u * 0.9, u * 1.1, CANDY.chocolate, { glossy: false });
  ball(ctx, u * 1.6, -u * 1.4, u * 0.7, '#ffffff');
  ctx.save();
  ctx.translate(u * 1.6, -u * 1.4);
  ctx.rotate(t * 0.5);
  ctx.fillStyle = CANDY.cherry;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, u * 0.62, i * TAU / 4, i * TAU / 4 + 0.6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  sparkle(ctx, u * 2.4, -u * 1.9, u * 0.3, t * 3, CANDY.lemon);
}

// ---- The scene ------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let time = 0;
  let shake = 0;
  let camX = null;
  let winAt = -1;
  let view = { u: 40, top: 0 };
  const scene = {
    get view() { return view; },
    /** A screen point to a world point (top sky). */
    toWorld(px, py) { return { x: camX + (px - view.ox) / view.u, y: (py - view.top) / view.u }; },
    reset() { fx = []; shake = 0; camX = null; winAt = -1; },
    onEvent(e) {
      const add = (o) => fx.push({ life: 0.6, max: 0.6, ...o });
      if (e.type === 'bump') { shake = 0.25; for (let i = 0; i < 4; i++) add({ kind: 'star', x: e.x, y: e.y, a: i * TAU / 4, world: e.world, life: 0.8, max: 0.8 }); }
      if (e.type === 'sugar') add({ kind: 'spark', x: e.x, y: e.y, c: CANDY.lemon });
      if (e.type === 'pepper') add({ kind: 'spark', x: e.x, y: e.y, c: CANDY.cherry });
      if (e.type === 'bloom') for (let i = 0; i < 6; i++) add({ kind: 'petal', x: e.x, y: e.y, a: i * TAU / 6, life: 0.9, max: 0.9 });
      if (e.type === 'smash') for (let i = 0; i < 7; i++) add({ kind: 'shard', x: e.x, y: e.y, a: i * TAU / 7, c: [CANDY.bubblegum, CANDY.grape, CANDY.sky][i % 3], life: 0.8, max: 0.8 });
      if (e.type === 'sneeze') add({ kind: 'achoo', x: e.x, y: e.y, life: 0.7, max: 0.7 });
      if (e.type === 'boing') add({ kind: 'ring', x: e.x, y: e.y, world: e.world, life: 0.4, max: 0.4 });
      if (e.type === 'bigSneeze') { shake = 0.8; add({ kind: 'achoo', x: e.x ?? 0, y: H / 2, life: 1.4, max: 1.4, big: true }); }
      if (e.type === 'done' && e.won) winAt = time;
    },
    update(dt) {
      time += dt;
      shake = Math.max(0, shake - dt);
      for (const p of fx) p.life -= dt;
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, W, Hs, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const twin = !!L.twin;
      const avail = Math.max(60, Hs - top - bottom);
      const u = twin ? (avail - 10) / (2 * H) : avail / H;
      // the camera: the dragon sits a little in from the side it flies from
      const lead = s.dir > 0 ? 4 : W / u - 4;
      const want = s.x - lead;
      camX = camX == null ? want : camX + (want - camX) * Math.min(1, 0.12);
      const sx = shake > 0 ? Math.sin(time * 60) * u * 0.08 * shake : 0;
      view = { u, top, ox: sx };
      drawBackdrop(ctx, s, W, Hs, t);
      if (L.planet) drawPlanet(ctx, s, W, Hs, top, avail, t, fx, time);
      else {
        drawSky(ctx, s, 0, { X: (x) => sx + (x - camX) * u, Y: (y) => top + y * u, u, W, x0: camX, x1: camX + W / u }, t, fx, time, top, top + H * u);
        if (twin) {
          const top2 = top + H * u + 10;
          ctx.save();
          // the second sky, upside down
          ctx.translate(0, top2 + H * u);
          ctx.scale(1, -1);
          drawSky(ctx, s, 1, { X: (x) => sx + (x - camX) * u, Y: (y) => y * u, u, W, x0: camX, x1: camX + W / u }, t, fx, time, 0, H * u);
          ctx.restore();
          ctx.fillStyle = rgba(CANDY.cream, 0.9);
          ctx.fillRect(0, top + H * u, W, 10);
        }
      }
      if (L.night) {
        const p = { x: sx + (s.x - camX) * u, y: top + s.y * u };
        const g = ctx.createRadialGradient(p.x, p.y, u * 1.2, p.x, p.y, u * 5);
        g.addColorStop(0, rgba(CANDY.blackberry, 0));
        g.addColorStop(1, rgba(CANDY.blackberry, 0.82));
        ctx.fillStyle = g;
        ctx.fillRect(0, top, W, H * u);
        // glowing sprinkles show the way
        for (const q of s.pickups) {
          if (q.got) continue;
          const qx = sx + (q.x - camX) * u, qy = top + q.y * u;
          if (qx < -u || qx > W + u) continue;
          const gg = ctx.createRadialGradient(qx, qy, 0, qx, qy, u * 0.9);
          gg.addColorStop(0, rgba(CANDY.lemon, 0.55));
          gg.addColorStop(1, rgba(CANDY.lemon, 0));
          ctx.fillStyle = gg;
          ctx.beginPath(); ctx.arc(qx, qy, u * 0.9, 0, TAU); ctx.fill();
        }
      }
      if (L.flapTime && !s.hold && s.phase !== 'done') {
        // time stands still: a soft lilac hush, and where the dragon will fly
        ctx.fillStyle = rgba(CANDY.grape, 0.16);
        ctx.fillRect(0, top, W, H * u);
        if (s.aimY != null) {
          const dx = sx + (s.x - camX) * u;
          ctx.strokeStyle = rgba('#ffffff', 0.85);
          ctx.setLineDash([u * 0.15, u * 0.15]);
          ctx.lineWidth = Math.max(2, u * 0.05);
          ctx.beginPath(); ctx.moveTo(dx + u * 0.6, top + s.y * u); ctx.lineTo(dx + u * 2.2, top + s.aimY * u); ctx.stroke();
          ctx.setLineDash([]);
          ball(ctx, dx + u * 2.2, top + s.aimY * u, u * 0.12, '#ffffff', { glossy: false, line: 1 });
        }
      }
      if (winAt >= 0) for (let i = 0; i < 14; i++) sparkle(ctx, hash(i, 3) * W, top + hash(i, 4) * avail, u * 0.3, time * 4 + i, [CANDY.lemon, CANDY.bubblegum, CANDY.mint][i % 3]);
    },
  };
  return scene;
}

function drawBackdrop(ctx, s, W, Hs, t) {
  const L = s.level;
  const g = ctx.createLinearGradient(0, 0, 0, Hs);
  if (L.night) { g.addColorStop(0, CANDY.blackberry); g.addColorStop(1, CANDY.grape); }
  else if (L.sneeze) { g.addColorStop(0, s.reversed ? CANDY.sky : CANDY.bubblegum); g.addColorStop(1, s.reversed ? CANDY.cream : CANDY.cream); }
  else if (L.planet) { g.addColorStop(0, CANDY.blackberry); g.addColorStop(1, CANDY.blueberry); }
  else if (L.flapTime) { g.addColorStop(0, CANDY.grape); g.addColorStop(1, CANDY.sky); }
  else { g.addColorStop(0, CANDY.sky); g.addColorStop(1, CANDY.cream); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, Hs);
  if (L.planet || L.night) {
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = rgba('#ffffff', 0.4 + 0.3 * Math.sin(t * 0.8 + i));
      ctx.beginPath(); ctx.arc(hash(i, 1) * W, hash(i, 2) * Hs, 1 + hash(i, 3) * 1.5, 0, TAU); ctx.fill();
    }
  }
}

/** One sky (world w) on a flat strip: m maps world to screen. */
function drawSky(ctx, s, w, m, t, fx, time, y0, y1) {
  const L = s.level;
  const { X, Y, u } = m;
  const things = s.worlds[w];
  // far hills, slowly
  if (!L.sneeze && !L.walls) {
    ctx.fillStyle = rgba(w ? CANDY.grape : CANDY.mint, 0.35);
    ctx.beginPath();
    ctx.moveTo(0, Y(H));
    for (let px = 0; px <= m.W + 20; px += 20) {
      const wx = m.x0 * 0.3 + px / u;
      ctx.lineTo(px, Y(H - 1.2 - Math.sin(wx * 0.5) * 0.6 - Math.sin(wx * 0.23) * 0.5));
    }
    ctx.lineTo(m.W, Y(H)); ctx.closePath(); ctx.fill();
  }
  // winds: streamers drifting up or down
  for (const wd of s.winds) {
    if (X(wd.x1) < 0 || X(wd.x0) > m.W) continue;
    ctx.strokeStyle = rgba('#ffffff', 0.55);
    ctx.lineWidth = Math.max(1.5, u * 0.05);
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const wx = wd.x0 + (wd.x1 - wd.x0) * (i + 0.5) / 7;
      const k = ((t * 0.9 + i * 0.37) % 1);
      const wy = wd.push < 0 ? H - k * H : k * H;
      ctx.beginPath();
      ctx.moveTo(X(wx), Y(wy));
      ctx.quadraticCurveTo(X(wx) + u * 0.15, Y(wy) + Math.sign(wd.push) * -u * 0.3, X(wx), Y(wy) + Math.sign(wd.push) * -u * 0.6);
      ctx.stroke();
    }
  }
  // walls: a canyon (or the inside of a nose)
  if (L.walls) {
    const fill = L.sneeze ? shade(CANDY.strawberry, 0.12) : L.night ? CANDY.grape : CANDY.caramel;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, side < 0 ? Y(0) - u : Y(H) + u);
      for (let px = -10; px <= m.W + 20; px += 10) {
        const wx = m.x0 + px / u;
        const bump = L.sneeze ? Math.sin(wx * 2.3) * 0.12 : (hash(Math.floor(wx * 2), side) - 0.5) * 0.2;
        ctx.lineTo(px, Y(pathAt(s, wx) + side * (wallHalf(s, wx, s.t) + bump)));
      }
      ctx.lineTo(m.W + 20, side < 0 ? Y(0) - u : Y(H) + u);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      outline(ctx, fill, Math.max(2, u * 0.06));
    }
    if (!L.sneeze) {
      // crystals poking out of the canyon walls
      for (let i = Math.floor(m.x0); i < m.x1 + 1; i++) {
        if (hash(i, 7) > 0.35) continue;
        const side = hash(i, 8) < 0.5 ? -1 : 1;
        const wx = i + 0.5, wy = pathAt(s, wx) + side * (wallHalf(s, wx, s.t) + 0.35);
        ctx.save(); ctx.translate(X(wx), Y(wy)); ctx.scale(0.6, side * 0.6); drawRock(ctx, u, 0.7, t + i); ctx.restore();
      }
    }
  }
  // the Peppermint Cave at the end (and the way out, on The Big Sneeze)
  if (!L.sneeze && X(L.length) < m.W + u * 4) {
    ctx.save(); ctx.translate(X(L.length + 0.6), Y(pathAt(s, L.length))); drawCave(ctx, u, t); ctx.restore();
  }
  // things in the way
  for (const o of things) {
    if (X(o.x) < -u * 3 || X(o.x) > m.W + u * 3) continue;
    const flower = s.reversed && o.kind !== 'gate';
    if (flower) {
      if (o.kind === 'hair' || o.kind === 'rock' || o.kind === 'cloud' || o.kind === 'zap') {
        const oy = o.kind === 'hair' ? pathAt(s, o.x) + (o.top ? -1 : 1) * (wallHalf(s, o.x, s.t) - o.len) : o.y;
        ctx.save(); ctx.translate(X(o.x), Y(oy)); drawFlower(ctx, u * 1.3, t, o.bloomed ? 1 : 0.6, o.bloomed ? CANDY.lemon : CANDY.bubblegum, o.x); ctx.restore();
      }
      continue;
    }
    ctx.save();
    if (o.kind === 'cloud') { ctx.translate(X(o.x), Y(cloudY(o, s.t))); drawCloudBlob(ctx, u, o.r); }
    else if (o.kind === 'rock' && !o.broken) { ctx.translate(X(o.x), Y(o.y)); drawRock(ctx, u, o.r, t); }
    else if (o.kind === 'bubble') { ctx.translate(X(o.x), Y(cloudY(o, s.t))); drawBubbleThing(ctx, u, o.r, t); }
    else if (o.kind === 'zap') { ctx.translate(X(o.x), Y(cloudY(o, s.t))); drawGrumpy(ctx, u, o.r, t, zapState(o, s.t)); }
    else if (o.kind === 'gate') drawGate(ctx, s, o, X, Y, u, t);
    else if (o.kind === 'hair') drawHair(ctx, s, o, X, Y, u, t);
    ctx.restore();
  }
  // pickups (the second sky has none)
  if (w === 0) {
    s.pickups.forEach((p, i) => {
      if (X(p.x) < -u || X(p.x) > m.W + u) return;
      if (p.got && p.kind !== 'flower') return;
      ctx.save();
      ctx.translate(X(p.x), Y(p.y + Math.sin(t * 2 + i) * 0.06));
      if (p.kind === 'sugar') drawSugar(ctx, u, t, i);
      else if (p.kind === 'pepper') drawPepper(ctx, u, t);
      ctx.restore();
    });
  }
  // puffs of wind
  for (const p of s.puffs) {
    const k = (s.t - p.at) / PUFF_SECS;
    if (k < 0 || k > 1) continue;
    ctx.strokeStyle = rgba('#ffffff', 0.8 * (1 - k));
    ctx.lineWidth = Math.max(2, u * 0.07);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), u * PUFF_R * (0.25 + k * 0.6) * (0.5 + i * 0.25), i, i + 4); ctx.stroke();
    }
  }
  // the dragon
  const dragonOpts = {
    dir: s.dir, flapping: s.hold || s.vy < -1, oof: s.t < s.oofUntil, tilt: Math.max(-0.4, Math.min(0.4, s.vy * 0.07)) * s.dir,
    sneezy: s.t < s.dashUntil, happy: s.phase === 'done',
  };
  drawDragon(ctx, X(s.x), Y(s.y), u, t, dragonOpts);
  if (s.charges > 0) {
    for (let i = 0; i < s.charges; i++) { ctx.save(); ctx.translate(X(s.x) - u * 0.5 + i * u * 0.35, Y(s.y) - u * 0.95); drawPepper(ctx, u * 0.45, t); ctx.restore(); }
  }
  // effects
  for (const p of fx) {
    if ((p.world ?? 0) !== w) continue;
    const k = p.life / p.max, e = 1 - k;
    ctx.globalAlpha = Math.min(1, k * 1.5);
    if (p.kind === 'star') sparkle(ctx, X(p.x) + Math.cos(p.a + e * 4) * u * 0.7, Y(p.y) - u * 0.6 + Math.sin(p.a + e * 4) * u * 0.25, u * 0.16, 2, CANDY.lemon);
    else if (p.kind === 'spark') sparkle(ctx, X(p.x), Y(p.y) - e * u * 0.6, u * 0.3, time * 8, p.c);
    else if (p.kind === 'petal') ball(ctx, X(p.x) + Math.cos(p.a) * e * u, Y(p.y) + Math.sin(p.a) * e * u, u * 0.1, CANDY.bubblegum, { glossy: false, line: 0.6 });
    else if (p.kind === 'shard') {
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(X(p.x) + Math.cos(p.a) * e * u * 1.4, Y(p.y) + Math.sin(p.a) * e * u * 1.4 + e * e * u, u * 0.1, 0, TAU); ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = CANDY.sky; ctx.lineWidth = Math.max(2, u * 0.06);
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), u * (0.6 + e * 0.6), 0, TAU); ctx.stroke();
    } else if (p.kind === 'achoo') {
      // a burst of sugar sprinkles, out in front
      const n = p.big ? 40 : 14;
      for (let i = 0; i < n; i++) {
        const a = (hash(i, 9) - 0.5) * 1.2;
        const d = e * u * (p.big ? 9 : 2.2) * (0.5 + hash(i, 10));
        ctx.fillStyle = SPRINKLES[i % SPRINKLES.length];
        const bx = p.big ? X(s.x) : X(p.x);
        const by = p.big ? Y(s.y) : Y(p.y);
        ctx.beginPath(); ctx.arc(bx + Math.cos(a) * d * s.dir + u * 0.7 * s.dir, by - u * 0.2 + Math.sin(a) * d, u * 0.06, 0, TAU); ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawGate(ctx, s, o, X, Y, u, t) {
  const g = pathAt(s, o.x), h = gateHalf(o, s.t);
  const x = X(o.x) - u * 0.35, w = u * 0.7;
  const cols = [CANDY.lime, CANDY.cherry, CANDY.tangerine];
  const c = cols[Math.floor(o.x) % 3];
  for (const [a, b] of [[-1, g - h], [g + h, H + 1]]) {
    rrect(ctx, x, Y(a), w, Y(b) - Y(a), u * 0.3);
    ctx.fillStyle = c; ctx.fill();
    outline(ctx, c, Math.max(1.5, u * 0.04));
  }
  // gumdrop caps at the opening, and sugar dots
  ball(ctx, X(o.x), Y(g - h) - u * 0.05, u * 0.38, c, { line: Math.max(1, u * 0.03) });
  ball(ctx, X(o.x), Y(g + h) + u * 0.05, u * 0.38, c, { line: Math.max(1, u * 0.03) });
  ctx.fillStyle = rgba('#ffffff', 0.7);
  for (let i = 0; i < 12; i++) {
    const yy = hash(i, Math.floor(o.x)) * H;
    if (Math.abs(yy - g) < h + 0.2) continue;
    ctx.beginPath(); ctx.arc(x + w * hash(i, 5), Y(yy), u * 0.04, 0, TAU); ctx.fill();
  }
}

function drawHair(ctx, s, o, X, Y, u, t) {
  const p = pathAt(s, o.x), wh = wallHalf(s, o.x, s.t);
  const base = o.top ? p - wh : p + wh, tip = o.top ? base + o.len : base - o.len;
  const sway = Math.sin(t * 2 + o.wob) * 0.2;
  ctx.strokeStyle = shade(CANDY.bubblegum, 0.15);
  ctx.lineWidth = Math.max(3, u * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(X(o.x), Y(base));
  ctx.quadraticCurveTo(X(o.x + sway), Y((base + tip) / 2), X(o.x + sway * 1.5), Y(tip));
  ctx.stroke();
  ball(ctx, X(o.x + sway * 1.5), Y(tip), u * 0.14, CANDY.bubblegum, { glossy: false, line: 1 });
}

/** Tiny Planet: the flight wrapped round a little round world. */
function drawPlanet(ctx, s, W, Hs, top, avail, t, fx, time) {
  const L = s.level;
  // a little world, big enough on screen that you can see it curve away
  const k = avail / (H + 1.5);                                   // px per unit
  const u = k;
  const R0 = L.length * k / TAU;                                 // the ground, all the way round
  const cx = W / 2, cy = top + H * k + R0 + k * 0.3;
  const at = (x, y) => {
    const a = (x - s.x) / L.length * TAU - Math.PI / 2;
    const r = R0 + (H - y) * k;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, a: a + Math.PI / 2 };
  };
  const put = (x, y, fn) => { const p = at(x, y); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); fn(); ctx.restore(); };
  // the planet
  const air = ctx.createRadialGradient(cx, cy, R0, cx, cy, R0 + H * k);
  air.addColorStop(0, rgba(CANDY.sky, 0.45));
  air.addColorStop(1, rgba(CANDY.sky, 0));
  ctx.fillStyle = air;
  ctx.beginPath(); ctx.arc(cx, cy, R0 + H * k, 0, TAU); ctx.fill();
  ball(ctx, cx, cy, R0, CANDY.lime, { line: 2 });
  ctx.fillStyle = rgba(EARTH.grassDark, 0.5);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 - (s.x / L.length) * TAU;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R0 * 0.85, cy + Math.sin(a) * R0 * 0.85, R0 * 0.08, 0, TAU); ctx.fill();
  }
  // things round it
  for (const o of s.worlds[0]) {
    if (o.kind === 'cloud') put(o.x, cloudY(o, s.t), () => drawCloudBlob(ctx, u, o.r));
    if (o.kind === 'rock' && !o.broken) put(o.x, o.y, () => drawRock(ctx, u, o.r, t));
  }
  s.pickups.forEach((p, i) => {
    if (p.kind === 'flower') put(p.x, p.y, () => drawFlower(ctx, u * 1.4, t, p.got ? 1 : 0.15, p.got ? CANDY.bubblegum : EARTH.leaf, i));
    else if (!(p.got && (p.kind !== 'pepper' || p.lap === s.laps))) put(p.x, p.y, () => (p.kind === 'sugar' ? drawSugar(ctx, u, t, i) : drawPepper(ctx, u, t)));
  });
  put(s.x, s.y, () => drawDragon(ctx, 0, 0, u, t, { dir: 1, flapping: s.hold, oof: s.t < s.oofUntil, sneezy: s.t < s.dashUntil, happy: s.phase === 'done' }));
  for (const p of fx) {
    const e = 1 - p.life / p.max;
    if (p.kind === 'petal') put(p.x, p.y, () => ball(ctx, Math.cos(p.a) * e * u, Math.sin(p.a) * e * u, u * 0.1, CANDY.bubblegum, { glossy: false, line: 0.6 }));
    if (p.kind === 'star' || p.kind === 'spark') put(p.x, p.y, () => sparkle(ctx, 0, -e * u * 0.6, u * 0.25, time * 8, CANDY.lemon));
  }
}
