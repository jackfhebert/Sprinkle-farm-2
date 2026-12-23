// Syrup Shove: the drawing. A kitchen-tile floor seen from above, wafer
// fences, glossy maple-syrup puddles, striped candy crates, butter pats,
// toffee arrows, and the pancake chef. Things glide from cell to cell.
import * as S from './round.js';
import { CANDY } from '../art/palette.js';
import { ball, oval, outline, shade, mix, rrect, shadow, gloss, sparkle } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2;
const SYRUP = CANDY.toffee;
const CRATE_COLORS = [CANDY.strawberry, CANDY.mint, CANDY.sky, CANDY.grape, CANDY.lemon, CANDY.tangerine];
const ARROW_ANGLE = { '>': 0, v: Math.PI / 2, '<': Math.PI, '^': -Math.PI / 2 };

/** A syrup puddle: a wobbly glossy blob of maple syrup. */
export function drawPuddle(ctx, x, y, u, t) {
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * TAU;
    const r = u * (0.42 + 0.04 * Math.sin(a * 3 + t * 1.5) + 0.03 * Math.cos(a * 5));
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.9;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(x - u * 0.15, y - u * 0.15, u * 0.05, x, y, u * 0.5);
  g.addColorStop(0, mix(SYRUP, CANDY.lemon, 0.35));
  g.addColorStop(1, shade(SYRUP, 0.15));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, SYRUP, u * 0.05);
  gloss(ctx, x, y, u * 0.4, 0.8);
}

/** A candy crate (u: the tile size), sunk 0..1 into syrup. */
export function drawCrate(ctx, x, y, u, color, sunk = 0) {
  const s = u * 0.8 * (1 - sunk * 0.25);
  ctx.save();
  if (sunk) ctx.globalAlpha *= 1 - sunk * 0.35;
  if (!sunk) shadow(ctx, x + u * 0.06, y + u * 0.36, u * 0.42, u * 0.1, 0.22);
  rrect(ctx, x - s / 2, y - s / 2, s, s, s * 0.14);
  const g = ctx.createLinearGradient(x - s / 2, y - s / 2, x + s / 2, y + s / 2);
  g.addColorStop(0, mix(CANDY.cookie, '#ffffff', 0.25));
  g.addColorStop(1, shade(CANDY.cookie, 0.12));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, CANDY.cookie, u * 0.05);
  // Candy-stripe bands and a sweet on the lid.
  ctx.save();
  rrect(ctx, x - s / 2, y - s / 2, s, s, s * 0.14);
  ctx.clip();
  ctx.fillStyle = color;
  for (const k of [-0.3, 0.3]) ctx.fillRect(x - s / 2, y + k * s - s * 0.07, s, s * 0.14);
  ctx.restore();
  ctx.strokeStyle = shade(CANDY.cookie, 0.3);
  ctx.lineWidth = u * 0.025;
  ctx.strokeRect(x - s * 0.36, y - s * 0.36, s * 0.72, s * 0.72);
  ball(ctx, x, y, s * 0.15, color, { line: u * 0.03 });
  ctx.restore();
}

/** The pancake chef: a round pancake with a chef's hat, facing dir. */
export function drawChef(ctx, x, y, u, dir, t, happy = false) {
  const bob = Math.sin(t * 6) * u * 0.02;
  shadow(ctx, x + u * 0.04, y + u * 0.34, u * 0.36, u * 0.1, 0.24);
  // Pancake body (two stacked, a pat of butter on top).
  oval(ctx, x, y + u * 0.12 + bob, u * 0.36, u * 0.17, shade(CANDY.cookie, 0.05), { glossy: false, line: u * 0.04 });
  oval(ctx, x, y + bob, u * 0.36, u * 0.2, CANDY.cookie, { line: u * 0.04 });
  // Face (looks the way it's going).
  const [dx, dy] = S.DIRS[dir] ?? [0, 1];
  const fx = x + dx * u * 0.06, fy = y + bob + u * 0.02 + dy * u * 0.03;
  eyes(ctx, fx, fy, u * 0.1, u * 0.055, t, false);
  ctx.strokeStyle = CANDY.chocolate;
  ctx.lineWidth = u * 0.035;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(fx, fy + u * 0.06, u * (happy ? 0.08 : 0.05), 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.fillStyle = CANDY.strawberry;
  ctx.globalAlpha *= 0.5;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + sx * u * 0.17, fy + u * 0.04, u * 0.04, u * 0.025, 0, 0, TAU); ctx.fill(); }
  ctx.globalAlpha /= 0.5;
  // Chef's hat.
  const hy = y - u * 0.2 + bob;
  rrect(ctx, x - u * 0.13, hy - u * 0.04, u * 0.26, u * 0.09, u * 0.03);
  ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.cream, u * 0.04);
  for (const [hx, r] of [[-0.09, 0.09], [0.09, 0.09], [0, 0.11]]) ball(ctx, x + hx * u, hy - u * 0.1, r * u, '#ffffff', { glossy: false, line: u * 0.035 });
}

export function createScene() {
  let pos = null;        // the chef's drawn position (cells)
  let crates = new Map(); // id -> drawn position
  let sinks = [];        // crates sinking into syrup
  let splats = [];       // little syrup splashes
  let bump = 0, bumpDir = 'down';
  let t = 0;
  let layout = { u: 40, ox: 0, oy: 0 };

  const near = (a, b, k) => a + (b - a) * k;

  return {
    reset() { pos = null; crates = new Map(); sinks = []; splats = []; bump = 0; },
    update(dt) {
      t += dt;
      bump = Math.max(0, bump - dt * 4);
      for (const s of sinks) s.k = Math.min(1, s.k + dt * 2.2);
      sinks = sinks.filter((s) => s.k < 1 || s.keep);
      for (const p of splats) p.t += dt;
      splats = splats.filter((p) => p.t < 0.8);
    },
    onEvent(e) {
      if (e.type === 'bump') { bump = 1; bumpDir = e.dir; }
      if (e.type === 'plug') {
        const from = crates.get(e.id) ?? { x: e.x, y: e.y };
        sinks.push({ x: e.x, y: e.y, fx: from.x, fy: from.y, k: 0, id: e.id, keep: true });
        for (let i = 0; i < 8; i++) splats.push({ x: e.x, y: e.y, a: (i / 8) * TAU, t: 0 });
      }
      if (e.type === 'undo' || e.type === 'restart') { sinks = []; splats = []; }
    },
    /** Which cell a screen point is in. */
    cellAt(x, y) { return [Math.floor((x - layout.ox) / layout.u), Math.floor((y - layout.oy) / layout.u)]; },
    chefAt() { return pos ? [layout.ox + (pos.x + 0.5) * layout.u, layout.oy + (pos.y + 0.5) * layout.u] : [0, 0]; },
    draw(ctx, s, W, H, _now, pad = { top: 84, bottom: 24 }) {
      const b = s.board;
      // Background: a warm kitchen wall.
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, mix(CANDY.vanilla, '#ffffff', 0.3));
      bg.addColorStop(1, CANDY.peanut);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      const availH = H - pad.top - pad.bottom - 16, availW = W - 24;
      const u = Math.max(16, Math.min(84, Math.floor(Math.min(availW / b.W, availH / b.H))));
      const ox = Math.round((W - u * b.W) / 2), oy = Math.round(pad.top + 8 + (availH - u * b.H) / 2);
      layout = { u, ox, oy };
      const cx = (x) => ox + (x + 0.5) * u, cy = (y) => oy + (y + 0.5) * u;
      // Floor tiles, then fences.
      for (let y = 0; y < b.H; y++) {
        for (let x = 0; x < b.W; x++) {
          const c = b.floor[y * b.W + x];
          if (c === '#') continue;
          ctx.fillStyle = (x + y) % 2 ? CANDY.cream : mix(CANDY.sky, '#ffffff', 0.55);
          ctx.fillRect(ox + x * u, oy + y * u, u + 0.5, u + 0.5);
          if (c === '~') {
            // Butter: a pale yellow pat with a shine.
            rrect(ctx, ox + x * u + u * 0.06, oy + y * u + u * 0.06, u * 0.88, u * 0.88, u * 0.16);
            ctx.fillStyle = mix(CANDY.lemon, '#ffffff', 0.45); ctx.fill(); outline(ctx, CANDY.vanilla, u * 0.03);
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.fillRect(ox + x * u + u * 0.18, oy + y * u + u * 0.2, u * 0.3, u * 0.06);
          } else if (ARROW_ANGLE[c] !== undefined) {
            // Toffee arrow.
            ctx.save();
            ctx.translate(cx(x), cy(y));
            ctx.rotate(ARROW_ANGLE[c]);
            ctx.beginPath();
            ctx.moveTo(u * 0.32, 0); ctx.lineTo(-u * 0.05, -u * 0.3); ctx.lineTo(-u * 0.05, -u * 0.12);
            ctx.lineTo(-u * 0.32, -u * 0.12); ctx.lineTo(-u * 0.32, u * 0.12); ctx.lineTo(-u * 0.05, u * 0.12); ctx.lineTo(-u * 0.05, u * 0.3);
            ctx.closePath();
            ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, u * 0.04);
            ctx.restore();
          }
        }
      }
      for (let y = 0; y < b.H; y++) {
        for (let x = 0; x < b.W; x++) {
          if (b.floor[y * b.W + x] !== '#') continue;
          // Wafer fence block: crisp with a criss-cross.
          const px = ox + x * u, py = oy + y * u;
          rrect(ctx, px + 1, py + 1, u - 2, u - 2, u * 0.12);
          ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, u * 0.04);
          ctx.save();
          rrect(ctx, px + 1, py + 1, u - 2, u - 2, u * 0.12);
          ctx.clip();
          ctx.strokeStyle = shade(CANDY.cookie, 0.22); ctx.lineWidth = u * 0.03;
          ctx.beginPath();
          for (let i = -1; i <= 3; i++) { ctx.moveTo(px + i * u * 0.33, py); ctx.lineTo(px + i * u * 0.33 + u, py + u); ctx.moveTo(px + i * u * 0.33 + u, py); ctx.lineTo(px + i * u * 0.33, py + u); }
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(px, py, u, u * 0.25);
          ctx.restore();
        }
      }
      // Puddles: wet ones, and plugged ones (a crate top flush with the floor).
      for (const [x, y] of b.puddles) {
        const wet = s.st.wet.has(`${x},${y}`);
        if (wet) drawPuddle(ctx, cx(x), cy(y), u, t + x);
      }
      for (const [x, y] of b.puddles) {
        if (s.st.wet.has(`${x},${y}`)) continue;
        const sk = sinks.find((q) => q.x === x && q.y === y);
        if (sk && sk.k < 1) continue;
        // Plugged: a crate top sunk in, with a ring of syrup.
        ctx.beginPath(); ctx.ellipse(cx(x), cy(y), u * 0.44, u * 0.4, 0, 0, TAU);
        ctx.fillStyle = mix(SYRUP, CANDY.cream, 0.55); ctx.fill();
        drawCrate(ctx, cx(x), cy(y), u, CRATE_COLORS[(sk?.id ?? x + y) % CRATE_COLORS.length], 1);
      }
      // Crates gliding to where they are.
      const live = new Set();
      for (const c of s.st.crates) {
        live.add(c[2]);
        const d = crates.get(c[2]) ?? { x: c[0], y: c[1] };
        d.x = near(d.x, c[0], 0.35); d.y = near(d.y, c[1], 0.35);
        crates.set(c[2], d);
      }
      for (const id of [...crates.keys()]) if (!live.has(id) && !sinks.some((q) => q.id === id)) crates.delete(id);
      // Sinking crates.
      for (const q of sinks) {
        if (q.k >= 1) continue;
        const mv = Math.min(1, q.k * 3);
        drawCrate(ctx, cx(near(q.fx, q.x, mv)), cy(near(q.fy, q.y, mv)), u, CRATE_COLORS[q.id % CRATE_COLORS.length], q.k);
      }
      // Things back to front: crates and the chef.
      const [mx, my] = s.st.me;
      pos ??= { x: mx, y: my };
      pos.x = near(pos.x, mx, 0.4); pos.y = near(pos.y, my, 0.4);
      const things = [
        ...s.st.crates.map((c) => ({ y: crates.get(c[2]).y, draw: () => { const d = crates.get(c[2]); drawCrate(ctx, cx(d.x), cy(d.y), u, CRATE_COLORS[c[2] % CRATE_COLORS.length]); } })),
        { y: pos.y + 0.01, draw: () => {
          const [bx, by] = S.DIRS[bumpDir] ?? [0, 0];
          const w = Math.sin(bump * Math.PI) * u * 0.08;
          drawChef(ctx, cx(pos.x) + bx * w, cy(pos.y) + by * w, u, s.face, t, s.phase === 'done');
        } },
      ].sort((a, c) => a.y - c.y);
      for (const th of things) th.draw();
      // Syrup splashes.
      for (const p of splats) {
        const r = u * (0.2 + p.t * 0.6);
        ctx.globalAlpha = Math.max(0, 1 - p.t / 0.8);
        ball(ctx, cx(p.x) + Math.cos(p.a) * r, cy(p.y) + Math.sin(p.a) * r - Math.sin(p.t * 4) * u * 0.15, u * 0.06, SYRUP, { glossy: false, line: 0.6 });
        ctx.globalAlpha = 1;
      }
      if (s.phase === 'done') for (let i = 0; i < 6; i++) sparkle(ctx, cx(pos.x) + Math.cos(t * 2 + i) * u * 0.7, cy(pos.y) + Math.sin(t * 2 + i) * u * 0.5, u * 0.12, t + i);
    },
  };
}
