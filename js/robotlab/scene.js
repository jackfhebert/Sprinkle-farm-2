// Robot Rescue: drawing. The board is a tray of cookie-dough tiles seen from
// above, with candy rock crystals, chocolate puddles, choc chip cookies, the
// robot's charging pad, and the Gingerbread Robot itself (drawn upright,
// with a little arrow on the floor showing which way it faces).
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as R from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, sparkle, hash, shadow, sprinkle, gloss, rrect } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';

const TAU = Math.PI * 2;
export const CELL = 64;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/**
 * The Gingerbread Robot standing at (x, y) (its feet), size s (1 = a tile),
 * looking along dir. opts: dizzy, sticky, happy (0..1), bob.
 */
export function drawRobot(ctx, x, y, s, dir, t, opts = {}) {
  const k = s * (CELL / 64);
  const [lx, ly] = R.DIRS[dir] ?? [1, 0];
  shadow(ctx, x + 2 * k, y, 22 * k, 7 * k, 0.28);
  ctx.save();
  ctx.translate(x, y - (opts.lift ?? 0));
  ctx.scale(k, k);
  const bob = opts.happy ? Math.abs(Math.sin(t * 10)) * 4 : Math.sin(t * 3) * 0.8;
  ctx.translate(0, -bob);
  const body = CANDY.cookie;
  // Wheels (gumdrops).
  for (const dx of [-11, 11]) ball(ctx, dx, -4, 5.5, opts.sticky ? CANDY.chocolate : CANDY.licorice, { glossy: false, line: 1.2 });
  if (opts.sticky) for (const dx of [-14, -4, 8, 15]) { ctx.fillStyle = CANDY.chocolate; ctx.beginPath(); ctx.arc(dx, 0, 2.6, 0, TAU); ctx.fill(); }
  // Body: a gingerbread block with icing trim and gumdrop buttons.
  rrect(ctx, -16, -34, 32, 28, 9);
  ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.6);
  ctx.save();
  rrect(ctx, -16, -34, 32, 28, 9); ctx.clip();
  const g = ctx.createLinearGradient(-16, -34, 16, -6);
  g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(42,16,32,0.18)');
  ctx.fillStyle = g; ctx.fillRect(-16, -34, 32, 28);
  ctx.restore();
  ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) ctx.lineTo(-12 + i * 3, -10 + (i % 2 ? -2 : 0));
  ctx.stroke();
  ball(ctx, -5, -22, 3, CANDY.cherry, { glossy: true, line: 0.8 });
  ball(ctx, 5, -22, 3, CANDY.lime, { glossy: true, line: 0.8 });
  // Arms, waving when happy.
  const wave = opts.happy ? Math.sin(t * 14) * 0.6 : 0;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 16, -26);
    ctx.rotate(side * (0.5 + (side > 0 ? wave : 0)) + (opts.happy ? -side * 1.2 : 0));
    rrect(ctx, -3.5, 0, 7, 14, 3.5); ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.2);
    ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-2.5, 9); ctx.lineTo(2.5, 9); ctx.stroke();
    ctx.restore();
  }
  // Head with a screen face, looking the way it faces.
  rrect(ctx, -14, -56, 28, 22, 8); ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.6);
  rrect(ctx, -10, -52, 20, 14, 5); ctx.fillStyle = mix(CANDY.cream, CANDY.vanilla, 0.4); ctx.fill(); outline(ctx, CANDY.vanilla, 1);
  if (opts.dizzy) {
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1.2;
    for (const dx of [-4, 4]) { ctx.beginPath(); ctx.arc(dx, -45, 2.4, 0, 5); ctx.stroke(); }
  } else {
    eyes(ctx, lx * 2.5, -46 + ly * 1.5, 4, 2.4, t);
  }
  smile(ctx, lx * 2, -40.5 + ly, 3, Boolean(opts.happy));
  gloss(ctx, -7, -52, 8, 0.55);
  // Antenna with a cherry, blinking.
  ctx.strokeStyle = shade(body, 0.35); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(0, -64); ctx.stroke();
  ball(ctx, 0, -66, 3.4, Math.floor(t * 3) % 2 ? CANDY.cherry : CANDY.strawberry, { line: 0.9 });
  ctx.restore();
  if (opts.dizzy) {
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i * TAU) / 3;
      sparkle(ctx, x + Math.cos(a) * 16 * k, y - 66 * k + Math.sin(a) * 5 * k, 5 * k, t * 6 + i, CANDY.lemon);
    }
  }
}

/** A choc chip cookie. */
export function drawCookie(ctx, x, y, r, t = 0) {
  shadow(ctx, x + r * 0.15, y + r * 0.7, r * 0.9, r * 0.35, 0.22);
  const by = y + Math.sin(t * 3 + x) * r * 0.08;
  ball(ctx, x, by, r, CANDY.cookie, { glossy: false, line: Math.max(1, r * 0.1) });
  ctx.fillStyle = CANDY.darkChocolate;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 31) - 0.5) * r * 1.2, by + (hash(i, 37) - 0.5) * r * 1.2, r * 0.14, 0, TAU); ctx.fill(); }
  gloss(ctx, x - r * 0.3, by - r * 0.35, r * 0.6, 0.45);
  sparkle(ctx, x + r * 0.7, by - r * 0.7, r * 0.35, t * 4 + x, '#ffffff');
}

/** A card's picture (the program cards and the palette share it). */
export function drawCardIcon(ctx, op, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const arrow = (color) => {
    ctx.strokeStyle = shade(color, 0.35); ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 4.2; ctx.stroke();
  };
  if (op === 'step') {
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -10); ctx.moveTo(-8, -3); ctx.lineTo(0, -12); ctx.lineTo(8, -3);
    arrow(CANDY.blueberry);
  } else if (op === 'left' || op === 'right') {
    const d = op === 'left' ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(-d * 6, 12); ctx.lineTo(-d * 6, 0); ctx.quadraticCurveTo(-d * 6, -8, d * 4, -8);
    ctx.moveTo(d * -1, -14); ctx.lineTo(d * 6, -8); ctx.lineTo(d * -1, -2);
    arrow(op === 'left' ? CANDY.strawberry : CANDY.tangerine);
  } else if (op === 'jump') {
    ctx.beginPath(); ctx.moveTo(-11, 12); ctx.quadraticCurveTo(0, -22, 11, 6);
    ctx.moveTo(4, 4); ctx.lineTo(11, 7); ctx.lineTo(12, -1);
    arrow(CANDY.mint);
    oval(ctx, 0, 12, 6, 2.6, CANDY.chocolate, { glossy: false, line: 0.8 });
  } else if (op === 'repeat') {
    ctx.beginPath(); ctx.arc(0, 0, 10, -2.6, 2.2);
    ctx.moveTo(-9, -12); ctx.lineTo(-8.5, -4.5); ctx.lineTo(-1, -6);
    arrow(CANDY.grape);
  }
  ctx.restore();
}

// ---- The scene ----------------------------------------------------------------------------------------

export function createScene() {
  const fx = [];
  const view = { k: 1, ox: 0, oy: 0 };
  // The robot's pose: where it's going from and to, and how far along.
  const pose = { x: 0, y: 0, dir: 0, fx: 0, fy: 0, fdir: 0, p: 1, jump: false, bump: null, dizzy: false, sticky: false, happy: 0 };
  let got = new Set();

  function confetti(x, y, n, colors, speed = 140) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random());
      fx.push({ kind: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: 0.6 + Math.random() * 0.4, color: colors[i % colors.length], a: Math.random() * TAU });
    }
  }
  const text = (x, y, t, color, size = 20) => fx.push({ kind: 'text', x, y, vy: -40, life: 0, max: 1.1, text: t, color, r: size });
  const centre = (x, y) => ({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL });

  return {
    view, pose,
    /** Put the robot back at the start (cookies back too). */
    reset(level) {
      const b = R.parse(level);
      Object.assign(pose, { x: b.start.x, y: b.start.y, dir: b.start.dir, fx: b.start.x, fy: b.start.y, fdir: b.start.dir, p: 1, jump: false, bump: null, dizzy: false, sticky: false, happy: 0 });
      got = new Set();
      fx.length = 0;
    },
    /** Start animating one frame of a run (from the robot's pose now). */
    play(frame) {
      Object.assign(pose, { fx: pose.x, fy: pose.y, fdir: pose.dir, x: frame.x, y: frame.y, dir: frame.dir, p: 0, jump: frame.op === 'jump', bump: frame.event === 'bump' ? frame.to : null });
      const c = centre(frame.x, frame.y);
      if (frame.event === 'cookie') {
        got.add(R.key(frame.x, frame.y));
        confetti(c.x, c.y, 14, [CANDY.cookie, CANDY.chocolate, CANDY.cream]);
        text(c.x, c.y - 40, 'Yum!', CANDY.lemon);
      }
      if (frame.event === 'bump') { pose.dizzy = true; }
      if (frame.event === 'splash') { pose.sticky = true; confetti(c.x, c.y, 12, [CANDY.chocolate, CANDY.darkChocolate], 100); }
      if (frame.event === 'home') {
        pose.happy = 1;
        confetti(c.x, c.y - 20, 40, SPRINKLES, 220);
        text(c.x, c.y - 70, 'Home!', CANDY.lemon, 26);
      }
    },
    get moving() { return pose.p < 1; },
    update(dt, speed = 1) {
      pose.p = Math.min(1, pose.p + dt * speed / 0.42);
      for (const p of fx) {
        p.life += dt;
        if (p.kind === 'bit') { p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += dt * 8; }
        if (p.kind === 'text') { p.y += p.vy * dt; p.vy *= 0.97; }
      }
      for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life >= fx[i].max) fx.splice(i, 1);
    },

    draw(ctx, level, W, H, now, pad = { top: 70, bottom: 200 }) {
      const t = now / 1000;
      const b = R.parse(level);
      const bw = b.w * CELL, bh = b.h * CELL;
      const k = Math.min((W - 24) / bw, (H - pad.top - pad.bottom) / bh, 1.6);
      view.k = k;
      view.ox = (W - bw * k) / 2;
      view.oy = pad.top + Math.max(0, (H - pad.top - pad.bottom - bh * k) / 2);
      // A grassy garden all round.
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, EARTH.grassLight);
      g.addColorStop(1, EARTH.grassDark);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) {
        const x = hash(i, 5) * W, y = hash(i, 7) * H;
        ctx.strokeStyle = rgba(EARTH.grassDark, 0.7); ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x - 5, y - 6); ctx.moveTo(x, y); ctx.lineTo(x, y - 8); ctx.moveTo(x + 3, y); ctx.lineTo(x + 5, y - 6); ctx.stroke();
      }
      ctx.save();
      ctx.translate(view.ox, view.oy);
      ctx.scale(k, k);
      // The tray.
      shadow(ctx, bw / 2 + 6, bh + 10, bw * 0.55, 18, 0.25);
      rrect(ctx, -10, -10, bw + 20, bh + 20, 16);
      ctx.fillStyle = CANDY.chocolate; ctx.fill(); outline(ctx, CANDY.chocolate, 2);
      for (let y = 0; y < b.h; y++) {
        for (let x = 0; x < b.w; x++) {
          const tile = R.tileAt(b, x, y);
          const X = x * CELL, Y = y * CELL;
          ctx.fillStyle = (x + y) % 2 ? CANDY.vanilla : mix(CANDY.vanilla, CANDY.peanut, 0.55);
          ctx.fillRect(X, Y, CELL, CELL);
          ctx.fillStyle = rgba(CANDY.cookie, 0.5);
          for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(X + 10 + hash(x, y, i) * 44, Y + 10 + hash(y, x, i) * 44, 1.6, 0, TAU); ctx.fill(); }
          if (tile === 'puddle') puddle(ctx, X + CELL / 2, Y + CELL / 2, t + x);
        }
      }
      ctx.strokeStyle = rgba(CANDY.cookie, 0.6); ctx.lineWidth = 1;
      for (let x = 1; x < b.w; x++) { ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, bh); ctx.stroke(); }
      for (let y = 1; y < b.h; y++) { ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(bw, y * CELL); ctx.stroke(); }
      // The charger: lights up once every cookie is in.
      const ready = got.size >= b.cookies.length;
      charger(ctx, (b.charger.x + 0.5) * CELL, (b.charger.y + 0.5) * CELL, t, ready);
      // Rocks, cookies and the robot, back to front.
      const things = [];
      for (const k2 of b.rocks) { const [x, y] = k2.split(',').map(Number); things.push({ y, draw: () => rock(ctx, (x + 0.5) * CELL, (y + 0.5) * CELL, x * 7 + y) }); }
      for (const k2 of b.cookies) {
        if (got.has(k2)) continue;
        const [x, y] = k2.split(',').map(Number);
        things.push({ y, draw: () => drawCookie(ctx, (x + 0.5) * CELL, (y + 0.5) * CELL, 15, t) });
      }
      // The robot, between its last tile and this one.
      const e = pose.p < 1 ? pose.p * pose.p * (3 - 2 * pose.p) : 1;
      let rx = pose.fx + (pose.x - pose.fx) * e, ry = pose.fy + (pose.y - pose.fy) * e;
      let lift = pose.jump ? Math.sin(e * Math.PI) * 34 : 0;
      if (pose.bump && pose.p < 1) {
        // A little lurch towards the rock and back.
        const s = Math.sin(e * Math.PI) * 0.3;
        rx = pose.x + (pose.bump.x - pose.x) * s; ry = pose.y + (pose.bump.y - pose.y) * s;
        if (pose.jump) lift = Math.sin(e * Math.PI) * 12;
      }
      const turnDir = pose.p < 0.5 ? pose.fdir : pose.dir;
      things.push({ y: ry + 0.01, draw: () => {
        const c = { x: (rx + 0.5) * CELL, y: (ry + 0.5) * CELL };
        facing(ctx, c.x, c.y, turnDir);
        drawRobot(ctx, c.x, c.y + 18, 0.82, turnDir, t, { lift, dizzy: pose.dizzy && pose.p >= 1, sticky: pose.sticky, happy: pose.happy });
      } });
      things.sort((a, b2) => a.y - b2.y);
      for (const th of things) th.draw();
      for (const p of fx) drawFx(ctx, p);
      ctx.restore();
    },
    /** Screen → board tile (not used for play; for tests and taps on the board). */
    toTile(px, py) { return [Math.floor((px - view.ox) / view.k / CELL), Math.floor((py - view.oy) / view.k / CELL)]; },
  };
}

function facing(ctx, x, y, dir) {
  const [dx, dy] = R.DIRS[dir];
  ctx.save();
  ctx.translate(x + dx * 22, y + dy * 22 + 8);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -8); ctx.lineTo(-2, 0); ctx.lineTo(-5, 8); ctx.closePath();
  ctx.fillStyle = rgba(CANDY.blueberry, 0.6); ctx.fill();
  ctx.restore();
}

function rock(ctx, x, y, seed) {
  shadow(ctx, x + 4, y + 22, 26, 9, 0.28);
  // A cluster of rock candy crystals.
  const shards = [[-12, 6, 18, -0.3], [10, 8, 16, 0.35], [0, 10, 26, 0.02], [-4, 14, 12, -0.7]];
  const color = [CANDY.bubblegum, CANDY.sky, CANDY.grape][seed % 3];
  for (const [dx, dy, len, a] of shards) {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -len * 1.4); ctx.lineTo(7, -len * 0.7); ctx.lineTo(6.5, 8); ctx.lineTo(-6.5, 8); ctx.lineTo(-7, -len * 0.7); ctx.closePath();
    const g = ctx.createLinearGradient(-7, -len, 7, 8);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, color); g.addColorStop(1, shade(color, 0.25));
    ctx.fillStyle = g; ctx.fill(); outline(ctx, color, 1.2);
    ctx.restore();
  }
  sparkle(ctx, x - 6, y - 16, 4, seed, '#ffffff');
}

function puddle(ctx, x, y, t) {
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * TAU;
    const r = 24 + Math.sin(a * 3 + 1) * 3 + Math.sin(a * 5) * 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.82;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(x - 8, y - 8, 3, x, y, 26);
  g.addColorStop(0, mix(CANDY.chocolate, CANDY.caramel, 0.4)); g.addColorStop(1, CANDY.chocolate);
  ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.chocolate, 1.4);
  ctx.beginPath(); ctx.ellipse(x - 8, y - 7, 7, 3, -0.4, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 6, y + 6, 6 + Math.sin(t * 2) * 2, 3, 0, 0, TAU); ctx.strokeStyle = rgba(CANDY.caramel, 0.5); ctx.lineWidth = 1.2; ctx.stroke();
}

function charger(ctx, x, y, t, ready) {
  if (ready) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 40);
    glow.addColorStop(0, rgba(CANDY.lemon, 0.6 + 0.2 * Math.sin(t * 5)));
    glow.addColorStop(1, rgba(CANDY.lemon, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 40, 0, TAU); ctx.fill();
  }
  oval(ctx, x, y + 4, 24, 14, ready ? CANDY.lemon : mix(CANDY.lemon, EARTH.stone, 0.5), { glossy: false, line: 1.6 });
  oval(ctx, x, y + 2, 17, 9, ready ? CANDY.gold : CANDY.vanilla, { glossy: false, line: 1 });
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 8); ctx.lineTo(x - 6, y + 4); ctx.lineTo(x, y + 3); ctx.lineTo(x - 3, y + 12); ctx.lineTo(x + 7, y - 1); ctx.lineTo(x + 1, y);
  ctx.closePath();
  ctx.fillStyle = ready ? '#ffffff' : CANDY.cream; ctx.fill(); outline(ctx, CANDY.gold, 1);
  if (ready) sparkle(ctx, x + 16, y - 10, 5, t * 4, '#ffffff');
}

function drawFx(ctx, p) {
  const k = p.life / p.max;
  ctx.save();
  if (p.kind === 'bit') {
    ctx.globalAlpha = 1 - k;
    sprinkle(ctx, p.x, p.y, 8, p.a, p.color);
  } else if (p.kind === 'text') {
    ctx.globalAlpha = Math.min(1, (1 - k) * 2);
    ctx.font = `800 ${p.r}px "Baloo 2", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = CANDY.chocolate; ctx.lineJoin = 'round';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}
