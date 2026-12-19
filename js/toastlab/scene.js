// Toasty Space: drawing. Deep candy space with twinkly stars, a far-off
// candy planet and, down in a corner, the farm's own little planet (the
// meteors were heading there). A graham-cracker rocket with a chocolate
// nose and a happy face in its window; puffy marshmallow meteors with
// sleepy smiles that turn golden as they toast; flames as soft toasty
// glows; comets with sprinkle tails (a soft dashed lane shows where one is
// coming). The strange levels: a giant cocoa mug seen from above, a mint
// mirror rocket, and You're the Meteor's chocolate and graham crackers
// and little campfire stars. Things near an edge are drawn on both sides,
// as they float across it.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, sparkle, rrect, poly, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { W as WW, H as HH, MUG, SHIP_R, twinOf, COMET_WARN } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---- Little drawings ------------------------------------------------------------------------------------------

/**
 * The graham-cracker rocket, middle at (x, y), pointing along angle a, u
 * per world unit. opts: { thrust 0..1, sticky 0..1, color (the body), t, alpha }
 */
export function drawRocket(ctx, x, y, u, a, opts = {}) {
  const t = opts.t ?? 0;
  const k = (u * SHIP_R * 2.8) / 40;
  const body = opts.color ?? CANDY.cookie;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.rotate(a);
  ctx.scale(k, k);
  // the flame out the back
  const th = clamp01(opts.thrust ?? 0);
  if (th > 0.05) {
    const fl = 10 + th * 10 + Math.sin(t * 30) * 2;
    ctx.beginPath();
    ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-14 - fl, 0, -14, 6); ctx.closePath();
    ctx.fillStyle = CANDY.tangerine; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -3); ctx.quadraticCurveTo(-14 - fl * 0.6, 0, -14, 3); ctx.closePath();
    ctx.fillStyle = CANDY.lemon; ctx.fill();
  }
  // fins
  poly(ctx, [[-10, -8], [-18, -16], [-14, -6]], CANDY.cherry, 1);
  poly(ctx, [[-10, 8], [-18, 16], [-14, 6]], CANDY.cherry, 1);
  // the cracker body, with its little holes
  rrect(ctx, -15, -9, 26, 18, 5);
  ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.3);
  ctx.fillStyle = shade(body, 0.25);
  for (const [dx, dy] of [[-10, -5], [-10, 5], [-4, -6], [-4, 6]]) { ctx.beginPath(); ctx.arc(dx, dy, 1, 0, TAU); ctx.fill(); }
  // chocolate nose
  ctx.beginPath();
  ctx.moveTo(10, -9); ctx.quadraticCurveTo(24, -4, 24, 0); ctx.quadraticCurveTo(24, 4, 10, 9); ctx.closePath();
  ctx.fillStyle = CANDY.chocolate; ctx.fill(); outline(ctx, CANDY.chocolate, 1.2);
  // the window, with a happy face (always the right way up)
  ball(ctx, 3, 0, 6.5, CANDY.sky, { glossy: true, line: 1.2 });
  ctx.save();
  ctx.translate(3, 0);
  ctx.rotate(-a);
  eyes(ctx, 0, -1, 2, 1.2, t);
  smile(ctx, 0, 2.2, 1.6);
  ctx.restore();
  // sticky marshmallow goo after a bump
  const st = clamp01(opts.sticky ?? 0);
  if (st > 0) {
    ctx.globalAlpha = (opts.alpha ?? 1) * st;
    for (const [dx, dy, r] of [[-6, -9, 5], [6, 8, 4.5], [14, -5, 3.5]]) ball(ctx, dx, dy, r, mix(CANDY.vanilla, '#ffffff', 0.5), { glossy: false, line: 0.8 });
  }
  ctx.restore();
}

/** A marshmallow meteor (or you, in You're the Meteor), radius r px. toast 0..1 turns it golden. */
export function drawMallow(ctx, x, y, r, spin, t, opts = {}) {
  const toast = clamp01(opts.toast ?? 0);
  const c = mix(mix(CANDY.cream, '#ffffff', 0.4), CANDY.caramel, toast * 0.55);
  ctx.save();
  ctx.translate(x, y);
  // a soft glow under it, so it reads against the dark
  const g = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.5);
  g.addColorStop(0, rgba(CANDY.vanilla, 0.25)); g.addColorStop(1, rgba(CANDY.vanilla, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, TAU); ctx.fill();
  ctx.rotate(Math.sin(spin) * 0.5);
  // a puffy rounded cylinder
  rrect(ctx, -r, -r * 0.85, r * 2, r * 1.7, r * 0.6);
  ctx.fillStyle = c; ctx.fill(); outline(ctx, c, Math.max(1, r * 0.06));
  oval(ctx, 0, -r * 0.55, r * 0.92, r * 0.32, mix(c, '#ffffff', 0.35), { glossy: false, line: 0 });
  if (toast > 0.2) {
    ctx.fillStyle = rgba(CANDY.toffee, toast * 0.5);
    for (const [dx, dy] of [[-0.4, 0.3], [0.45, 0.1], [0, 0.55]]) { ctx.beginPath(); ctx.arc(dx * r, dy * r, r * 0.16, 0, TAU); ctx.fill(); }
  }
  ctx.rotate(-Math.sin(spin) * 0.5);
  const s = r / 20;
  ctx.scale(s, s);
  eyes(ctx, 0, 0, 5.5, 2.6, t, !opts.awake);
  smile(ctx, 0, 7, 3.5, !!opts.awake);
  ball(ctx, -11, 5, 2.4, CANDY.bubblegum, { glossy: false, line: 0 });
  ball(ctx, 11, 5, 2.4, CANDY.bubblegum, { glossy: false, line: 0 });
  ctx.restore();
}

/** A s'more: graham, chocolate, marshmallow. */
export function drawSmore(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 20, s / 20);
  rrect(ctx, -12, 4, 24, 7, 2); ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, 1);
  rrect(ctx, -10, 1, 20, 4, 1); ctx.fillStyle = CANDY.chocolate; ctx.fill();
  rrect(ctx, -11, -6, 22, 8, 4); ctx.fillStyle = mix(CANDY.cream, CANDY.caramel, 0.3); ctx.fill(); outline(ctx, CANDY.cream, 1);
  rrect(ctx, -12, -12, 24, 7, 2); ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, 1);
  ctx.restore();
}

function drawPiece(ctx, x, y, u, kind, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * u * 0.08);
  ctx.rotate(Math.sin(t * 1.3) * 0.25);
  const s = u * 0.42;
  if (kind === 'choc') {
    rrect(ctx, -s, -s * 0.7, s * 2, s * 1.4, s * 0.2);
    ctx.fillStyle = CANDY.chocolate; ctx.fill(); outline(ctx, CANDY.chocolate, 1.2);
    ctx.strokeStyle = shade(CANDY.chocolate, 0.3); ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.7); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
  } else {
    rrect(ctx, -s, -s * 0.75, s * 2, s * 1.5, s * 0.2);
    ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, 1.2);
    ctx.fillStyle = shade(CANDY.cookie, 0.25);
    for (const [dx, dy] of [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.35], [0.5, 0.35]]) { ctx.beginPath(); ctx.arc(dx * s, dy * s, s * 0.08, 0, TAU); ctx.fill(); }
  }
  sparkle(ctx, s * 0.8, -s * 0.8, s * 0.35, t * 3, '#ffffff');
  ctx.restore();
}

/** A little campfire star: a smiling star with a flame on top. */
function drawCamp(ctx, x, y, u, t, ready) {
  ctx.save();
  ctx.translate(x, y);
  const r = u * 0.42;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.5 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath();
  ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 1.3);
  ctx.scale(r / 20, r / 20);
  eyes(ctx, 0, 0, 4, 2, t);
  smile(ctx, 0, 5, 3);
  // its flame, growing just before it puffs
  const f = 6 + ready * 10;
  ctx.beginPath(); ctx.moveTo(-5, -20); ctx.quadraticCurveTo(0, -20 - f * 2, 5, -20); ctx.closePath();
  ctx.fillStyle = CANDY.tangerine; ctx.fill();
  ctx.restore();
}

function drawFlameBall(ctx, x, y, r, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
  g.addColorStop(0, rgba(CANDY.lemon, 0.95 * a));
  g.addColorStop(0.4, rgba(CANDY.tangerine, 0.75 * a));
  g.addColorStop(1, rgba(CANDY.cherry, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, TAU); ctx.fill();
}

/** The giant cocoa mug, from above. */
function drawMug(ctx, x, y, r, t) {
  // its pull: soft rings drifting in
  for (let i = 0; i < 4; i++) {
    const q = 1 - ((t * 0.25 + i / 4) % 1);
    ctx.strokeStyle = rgba(CANDY.caramel, 0.25 * (1 - q));
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r * (1.2 + q * 2.4), 0, TAU); ctx.stroke();
  }
  // the handle
  ctx.beginPath(); ctx.arc(x + r * 1.15, y, r * 0.4, -1.2, 1.2);
  ctx.strokeStyle = CANDY.strawberry; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round'; ctx.stroke();
  ball(ctx, x, y, r * 1.12, CANDY.strawberry, { glossy: true, line: 1.5 });
  ball(ctx, x, y, r * 0.95, CANDY.chocolate, { glossy: false, line: 1 });
  // a swirl of cream
  ctx.strokeStyle = rgba(CANDY.cream, 0.7); ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.beginPath();
  for (let i = 0; i < 40; i++) { const q = i / 40, a = t * 0.8 + q * TAU * 1.6; ctx.lineTo(x + Math.cos(a) * r * 0.75 * q, y + Math.sin(a) * r * 0.75 * q); }
  ctx.stroke();
  // steam
  for (let i = 0; i < 3; i++) {
    const q = (t * 0.4 + i / 3) % 1;
    ctx.fillStyle = rgba('#ffffff', 0.25 * (1 - q));
    ctx.beginPath(); ctx.arc(x - r * 0.4 + i * r * 0.4, y - r * (0.3 + q * 1.4), r * (0.18 + q * 0.2), 0, TAU); ctx.fill();
  }
}

/** Deep candy space, stars, a far planet, and the farm's little planet in the corner. */
function drawSpace(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, CANDY.blackberry);
  g.addColorStop(1, mix(CANDY.grape, CANDY.blackberry, 0.55));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // a soft nebula
  for (const [fx, fy, c] of [[0.25, 0.3, CANDY.bubblegum], [0.75, 0.6, CANDY.sky]]) {
    const n = ctx.createRadialGradient(W * fx, H * fy, 0, W * fx, H * fy, Math.max(W, H) * 0.35);
    n.addColorStop(0, rgba(c, 0.14)); n.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = n; ctx.fillRect(0, 0, W, H);
  }
  for (let i = 0; i < 70; i++) {
    const x = hash(i, 1) * W, y = hash(i, 2) * H;
    ctx.fillStyle = rgba(CANDY.cream, 0.3 + 0.25 * Math.sin(t * 0.8 + i * 1.3));
    ctx.beginPath(); ctx.arc(x, y, i % 7 ? 1.2 : 2, 0, TAU); ctx.fill();
  }
  // a ringed candy planet, far off
  const px = W * 0.86, py = H * 0.2, pr = Math.min(W, H) * 0.05;
  ball(ctx, px, py, pr, CANDY.tangerine, { glossy: false, line: 1 });
  ctx.strokeStyle = rgba(CANDY.lemon, 0.7); ctx.lineWidth = pr * 0.18;
  ctx.beginPath(); ctx.ellipse(px, py, pr * 1.7, pr * 0.45, -0.3, 0, TAU); ctx.stroke();
  // the farm's own little planet, peeking up in the corner
  const fr = Math.min(W, H) * 0.16;
  ball(ctx, W * 0.06, H + fr * 0.35, fr, EARTH.grass, { glossy: false, line: 1.5 });
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 - 0.9 + i * 0.36;
    ball(ctx, W * 0.06 + Math.cos(a) * fr * 0.98, H + fr * 0.35 + Math.sin(a) * fr * 0.98, fr * 0.06, SPRINKLES[i % SPRINKLES.length], { glossy: false, line: 0.6 });
  }
}

// ---- The scene ---------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let time = 0;
  let view = { u: 50, ox: 0, oy: 0 };
  const scene = {
    get view() { return view; },
    toWorld(px, py) { return { x: (px - view.ox) / view.u, y: (py - view.oy) / view.u }; },
    reset() { fx = []; },
    onEvent(e) {
      const add = (o) => fx.push({ life: 1, max: 1, ...o });
      if (e.type === 'split' || e.type === 'warm' || e.type === 'clump') for (let i = 0; i < 6; i++) add({ kind: 'crumb', x: e.x, y: e.y, vx: Math.cos(i) * 2, vy: Math.sin(i) * 2, life: 0.5, max: 0.5 });
      if (e.type === 'smore') { add({ kind: 'smore', x: e.x, y: e.y, life: 1, max: 1 }); add({ kind: 'text', x: e.x, y: e.y - 0.6, text: '+1 s\'more!', life: 0.9, max: 0.9 }); }
      if (e.type === 'grab') add({ kind: 'text', x: e.x, y: e.y - 0.6, text: e.kind === 'choc' ? 'Chocolate!' : 'Cracker!', life: 0.9, max: 0.9 });
      if (e.type === 'bump') add({ kind: 'text', x: e.x, y: e.y - 0.9, text: e.what === 'mug' ? 'Splash!' : e.what === 'flame' ? 'Toasty!' : 'Sticky!', life: 1, max: 1 });
      if (e.type === 'dunk') add({ kind: 'text', x: e.x, y: e.y - 0.6, text: 'Dunk!', life: 0.8, max: 0.8 });
      if (e.type === 'clump') add({ kind: 'text', x: e.x, y: e.y - 0.8, text: 'Stuck together!', life: 0.9, max: 0.9 });
    },
    update(dt) {
      time += dt;
      for (const p of fx) {
        p.life -= dt;
        if (p.vx) { p.x += p.vx * dt; p.y += p.vy * dt; }
      }
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const avail = Math.max(60, H - top - bottom);
      const u = Math.max(14, Math.min((W - 16) / WW, avail / HH));
      const ox = (W - WW * u) / 2, oy = top + (avail - HH * u) / 2;
      view = { u, ox, oy };
      const X = (x) => ox + x * u, Y = (y) => oy + y * u;
      drawSpace(ctx, W, H, t);
      // the edges of space: a soft frame (things float out one side and back in the other)
      ctx.save();
      rrect(ctx, ox, oy, WW * u, HH * u, u * 0.4);
      ctx.strokeStyle = rgba(CANDY.grape, 0.6); ctx.lineWidth = 2; ctx.stroke();
      ctx.clip();
      /** Draw at (x, y), and again across an edge if it's near one. */
      const each = (x, y, r, f) => {
        for (const dx of [0, -WW, WW]) for (const dy of [0, -HH, HH]) {
          const xx = x + dx, yy = y + dy;
          if (xx < -r || xx > WW + r || yy < -r || yy > HH + r) continue;
          f(X(xx), Y(yy));
        }
      };
      if (L.mug) drawMug(ctx, X(MUG.x), Y(MUG.y), MUG.r * u, t);
      // a comet coming: a soft dashed lane
      if (s.warn) {
        const w = s.warn, k = clamp01(1 - w.t / COMET_WARN);
        ctx.save();
        ctx.setLineDash([u * 0.3, u * 0.25]);
        ctx.strokeStyle = rgba(CANDY.lemon, 0.25 + 0.35 * k);
        ctx.lineWidth = Math.max(2, u * 0.08);
        ctx.beginPath();
        if (w.across) { ctx.moveTo(X(0), Y(w.lane)); ctx.lineTo(X(WW), Y(w.lane)); } else { ctx.moveTo(X(w.lane), Y(0)); ctx.lineTo(X(w.lane), Y(HH)); }
        ctx.stroke();
        ctx.restore();
      }
      for (const c of s.comets) {
        const len = 2.2, nx = -Math.sign(c.vx), ny = -Math.sign(c.vy);
        for (let i = 0; i < 10; i++) {
          const q = i / 10;
          ctx.fillStyle = rgba(SPRINKLES[i % SPRINKLES.length], 0.8 * (1 - q));
          ctx.beginPath(); ctx.arc(X(c.x + nx * len * q), Y(c.y + ny * len * q), u * 0.12 * (1 - q * 0.6), 0, TAU); ctx.fill();
        }
        ball(ctx, X(c.x), Y(c.y), u * 0.32, CANDY.sky, { glossy: true, line: 1.2 });
      }
      // You're the Meteor: the bits to grab, the campfire stars and their flames
      for (const q of s.pieces) each(q.x, q.y, 0.6, (x, y) => drawPiece(ctx, x, y, u, q.kind, t + q.bob));
      for (const c of s.camps) drawCamp(ctx, X(c.x), Y(c.y), u, t + c.x, clamp01(1 - c.in / 0.8));
      for (const f of s.flames) each(f.x, f.y, 0.4, (x, y) => drawFlameBall(ctx, x, y, u * 0.2, clamp01(f.life * 2)));
      // the meteors
      for (const m of s.meteors) each(m.x, m.y, m.r * 1.5, (x, y) => drawMallow(ctx, x, y, m.r * u, m.spin, t + m.id, { toast: m.heat ? 0.6 : 0 }));
      // puffs of toasty flame
      for (const f of s.puffs) each(f.x, f.y, 0.4, (x, y) => drawFlameBall(ctx, x, y, u * 0.16, clamp01(f.life / 0.15)));
      // the rocket (or the marshmallow that's you), and its twin
      const p = s.ship;
      const thrust = Math.min(1, Math.hypot(p.vx, p.vy) / 4);
      const alpha = p.grace > 0 && p.stuck <= 0 ? 0.7 : 1;
      if (L.meteor) {
        each(p.x, p.y, 0.8, (x, y) => drawMallow(ctx, x, y, u * 0.55, Math.sin(t * 2) * 0.3, t, { awake: true, toast: p.stuck > 0 ? 0.7 : 0 }));
      } else {
        each(p.x, p.y, 0.8, (x, y) => drawRocket(ctx, x, y, u, p.a, { thrust: L.recoil ? 0 : thrust, sticky: p.stuck / 0.9, t, alpha }));
        if (L.twin) { const q = twinOf(s); each(q.x, q.y, 0.8, (x, y) => drawRocket(ctx, x, y, u, q.a, { thrust, sticky: p.stuck / 0.9, t, alpha: alpha * 0.85, color: mix(CANDY.mint, CANDY.cookie, 0.35) })); }
      }
      // effects
      for (const e of fx) {
        const q = 1 - e.life / e.max;
        if (e.kind === 'crumb') { ctx.fillStyle = rgba(CANDY.cream, 1 - q); ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), u * 0.08, 0, TAU); ctx.fill(); }
        if (e.kind === 'smore') { ctx.save(); ctx.globalAlpha = 1 - q * q; drawSmore(ctx, X(e.x), Y(e.y - q * 1.2), u * 0.5 * (1 + q * 0.3)); ctx.restore(); }
        if (e.kind === 'text') {
          ctx.save();
          ctx.globalAlpha = 1 - q * q;
          ctx.font = `800 ${Math.round(u * 0.38)}px "Baloo 2", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = Math.max(2, u * 0.08);
          ctx.strokeStyle = shade(CANDY.grape, 0.55);
          ctx.strokeText(e.text, X(e.x), Y(e.y - q * 0.5));
          ctx.fillStyle = CANDY.cream;
          ctx.fillText(e.text, X(e.x), Y(e.y - q * 0.5));
          ctx.restore();
        }
      }
      if (s.phase === 'done') for (let i = 0; i < 12; i++) sparkle(ctx, X(((i * 0.37) % 1) * WW), Y(((i * 0.61) % 1) * HH), u * 0.2, time * 2 + i, CANDY.vanilla);
      ctx.restore();
    },
  };
  return scene;
}
