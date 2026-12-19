// Snack Toss: drawing. A sunny meadow with a liquorice slingshot on the left
// and the Gummy Monster on the right: a big wobbly lime gummy you can see
// into, with the snacks it's eaten piled up in its tummy. Its mouth is wide
// open when it's hungry, it puckers at sour things, its cheeks go red after
// a chilli, and when it's full it closes its eyes and snoozes. Its craving
// floats in a thought bubble. The tray of three snacks sits on a picnic
// cloth under the slingshot. A dotted line shows where a throw will go.
// The strange levels: everything upside down, snacks raining from the sky,
// big burp bubbles, you as a little gummy, and a bouncy house.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, shadow, rrect, hash, sparkle } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import * as R from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const GUMMY = CANDY.lime;

// ---- Snacks ------------------------------------------------------------------------------------------------------

/** A snack, middle at (x, y), about r across from the middle; spin turns it. */
export function drawFood(ctx, x, y, r, kind, spin = 0, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  const k = r / 10;
  ctx.scale(k, k);
  switch (kind) {
    case 'bear': case 'me': {
      const c = kind === 'me' ? CANDY.bubblegum : CANDY.cherry;
      const big = kind === 'me' ? 1.25 : 1;
      ctx.scale(big, big);
      ball(ctx, -5, -9, 3, c, { glossy: false, line: 1 });
      ball(ctx, 5, -9, 3, c, { glossy: false, line: 1 });
      oval(ctx, 0, 3, 7, 7.5, c, { line: 1 });
      oval(ctx, -7, 2, 2.5, 3.5, c, { glossy: false, line: 0.8, rot: 0.5 });
      oval(ctx, 7, 2, 2.5, 3.5, c, { glossy: false, line: 0.8, rot: -0.5 });
      ball(ctx, 0, -4, 6, c, { line: 1 });
      if (kind === 'me') {
        eyes(ctx, 0, -5, 2.4, 1.3, 0, false);
        smile(ctx, 0, -1.5, 2.4, true);
        ball(ctx, -3.8, -2.5, 1, CANDY.strawberry, { glossy: false, line: 0 });
        ball(ctx, 3.8, -2.5, 1, CANDY.strawberry, { glossy: false, line: 0 });
      } else {
        ball(ctx, -2, -5, 0.9, CANDY.licorice, { glossy: false, line: 0 });
        ball(ctx, 2, -5, 0.9, CANDY.licorice, { glossy: false, line: 0 });
      }
      break;
    }
    case 'worm': {
      const cs = [CANDY.mint, CANDY.tangerine, CANDY.lemon];
      for (let i = 0; i < 5; i++) ball(ctx, -9 + i * 4.5, Math.sin(i * 1.3) * 2.5, 3.4, cs[i % 3], { glossy: i === 4, line: 0.8 });
      ball(ctx, 9.5, Math.sin(5.2) * 2.5 - 0.5, 0.8, CANDY.licorice, { glossy: false, line: 0 });
      break;
    }
    case 'lolly': {
      ctx.fillStyle = CANDY.cream;
      ctx.fillRect(-1, 3, 2, 10);
      outline(ctx, shade(CANDY.cream, 0.3), 0.6);
      ball(ctx, 0, -2, 7.5, CANDY.strawberry, { line: 1 });
      ctx.beginPath();
      for (let a = 0; a < TAU * 2; a += 0.2) {
        const rr = a * 0.55;
        ctx.lineTo(Math.cos(a) * rr, -2 + Math.sin(a) * rr);
      }
      ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.6; ctx.stroke();
      break;
    }
    case 'cupcake': {
      ctx.beginPath();
      ctx.moveTo(-6.5, 0); ctx.lineTo(6.5, 0); ctx.lineTo(4.5, 9); ctx.lineTo(-4.5, 9); ctx.closePath();
      ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, shade(CANDY.sky, 0.3), 1);
      for (const dx of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(dx * 1.2, 0.5); ctx.lineTo(dx, 8.5); ctx.strokeStyle = shade(CANDY.sky, 0.15); ctx.lineWidth = 0.8; ctx.stroke(); }
      oval(ctx, 0, -2, 8, 4.5, CANDY.bubblegum, { line: 1 });
      ball(ctx, 0, -5.5, 4.5, CANDY.bubblegum, { line: 1 });
      ball(ctx, 0.5, -10.5, 2.2, CANDY.cherry, { line: 0.8 });
      for (let i = 0; i < 4; i++) { ctx.fillStyle = SPRINKLES[i]; ctx.fillRect(-5 + i * 3, -3 - (i % 2) * 2, 1.4, 0.8); }
      break;
    }
    case 'donut': {
      ball(ctx, 0, 0, 9, CANDY.cookie, { line: 1 });
      ball(ctx, 0, -0.5, 7, CANDY.bubblegum, { glossy: true, line: 0.6 });
      ball(ctx, 0, 0, 2.8, CANDY.cream, { glossy: false, line: 0.8 });
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9, rr = 5;
        ctx.save(); ctx.translate(Math.cos(a) * rr, Math.sin(a) * rr - 0.5); ctx.rotate(a * 2);
        ctx.fillStyle = SPRINKLES[i % 5]; ctx.fillRect(-1, -0.4, 2, 0.8); ctx.restore();
      }
      break;
    }
    case 'chilli': {
      ctx.save(); ctx.rotate(-0.5);
      ctx.beginPath();
      ctx.moveTo(-7, -2); ctx.quadraticCurveTo(0, -6, 9, 4); ctx.quadraticCurveTo(0, 3, -7, 3); ctx.closePath();
      ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.berryRed, 1);
      ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(1, -3.5, 5, -0.5); ctx.strokeStyle = rgba('#ffffff', 0.6); ctx.lineWidth = 1; ctx.stroke();
      oval(ctx, -8, 0.5, 2, 3, EARTH.leaf, { glossy: false, line: 0.6 });
      ctx.fillStyle = EARTH.leafDark; ctx.fillRect(-12, -0.2, 3.5, 1.4);
      ctx.restore();
      break;
    }
    case 'fizz': {
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sx * 6, 0); ctx.lineTo(sx * 11, -4); ctx.lineTo(sx * 11, 4); ctx.closePath();
        ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, shade(CANDY.lemon, 0.3), 0.8);
      }
      ball(ctx, 0, 0, 6.5, CANDY.blueberry, { line: 1 });
      for (const [bx, by, br] of [[-2, 1, 1.2], [2, -1, 0.9], [0.5, 2.5, 0.7]]) {
        ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.strokeStyle = rgba('#ffffff', 0.8); ctx.lineWidth = 0.6; ctx.stroke();
      }
      break;
    }
    case 'lemon': {
      oval(ctx, 0, 0, 9, 7, CANDY.lemon, { line: 1 });
      ball(ctx, 9, 0, 1.6, CANDY.lemon, { glossy: false, line: 0.6 });
      ball(ctx, -9, 0, 1.6, CANDY.lemon, { glossy: false, line: 0.6 });
      break;
    }
    case 'pickle': {
      oval(ctx, 0, 0, 10, 5.5, EARTH.bramble, { line: 1 });
      for (let i = 0; i < 6; i++) ball(ctx, -6 + i * 2.5, (i % 2 ? 2 : -2), 0.8, EARTH.leafDark, { glossy: false, line: 0 });
      break;
    }
    default: ball(ctx, 0, 0, 7, CANDY.grape);
  }
  ctx.restore();
}

// ---- The Gummy Monster ------------------------------------------------------------------------------------------

/**
 * The Gummy Monster: a round, see-through lime gummy. (bx, by) the middle
 * of its body, radius r (px); mouth at (mx, my) radius mr (px). opts:
 * { tummy: [kinds], t, full 0..1 (asleep), chew, yuck, happy, hot, up (the
 * mouth on top, open to the sky), fill 0..1, flipY }
 */
export function drawGummyMonster(ctx, o) {
  const { bx, by, r, t = 0 } = o;
  const sleepy = clamp01(o.full ?? 0);
  const color = o.color ?? GUMMY;
  const k = r / 50;
  const wob = Math.sin(t * 3 + (o.seed ?? 0)) * 0.03 * (1 - sleepy);
  ctx.save();
  ctx.translate(bx, by);
  if (o.flipY) ctx.scale(1, -1);
  ctx.scale(k * (1 + wob), k * (1 - wob));
  // Feet and little arms.
  oval(ctx, -22, 47, 14, 8, shade(color, 0.12), { glossy: false });
  oval(ctx, 22, 47, 14, 8, shade(color, 0.12), { glossy: false });
  const wave = o.happy ? Math.sin(t * 14) * 0.5 : 0;
  oval(ctx, -50, 6, 9, 15, color, { glossy: false, rot: 0.6 + wave });
  oval(ctx, 50, 6, 9, 15, color, { glossy: false, rot: -0.6 - wave });
  // The see-through body.
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, TAU);
  ctx.fillStyle = rgba(color, 0.82);
  ctx.fill();
  outline(ctx, shade(color, 0.35), 2.4);
  // The tummy window, with what it's eaten piled up inside.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 18, 32, 26, 0, 0, TAU);
  ctx.fillStyle = rgba(mix(color, '#ffffff', 0.55), 0.8);
  ctx.fill();
  ctx.clip();
  const tum = o.tummy ?? [];
  tum.forEach((kind, i) => {
    const row = Math.floor(i / 4), col = i % 4;
    const x = -18 + col * 12 + (row % 2) * 6 + (hash(i, 3) - 0.5) * 3;
    const y = 36 - row * 9 + (hash(i, 7) - 0.5) * 2;
    drawFood(ctx, x, y, 7, kind, (hash(i, 11) - 0.5) * 2);
  });
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, 18, 32, 26, 0, 0, TAU);
  ctx.strokeStyle = rgba(shade(color, 0.3), 0.5); ctx.lineWidth = 1.2; ctx.stroke();
  // Gloss.
  ctx.beginPath();
  ctx.ellipse(-20, -26, 14, 8, -0.6, 0, TAU);
  ctx.fillStyle = rgba('#ffffff', 0.45);
  ctx.fill();
  // Eyes up on two wobbly gummy stalks (the mouth takes up the face).
  const up = !!o.up;
  const yuck = !!o.yuck;
  for (const sx of [-1, 1]) {
    const base = up ? [sx * 30, -36] : [sx * 14, -44];
    const sway = Math.sin(t * 2.2 + sx) * 3 * (1 - sleepy);
    const tip = up ? [sx * 44 + sway, -60] : [sx * 22 + sway, -70];
    ctx.beginPath();
    ctx.moveTo(base[0], base[1]);
    ctx.quadraticCurveTo(base[0] + sx * 2, (base[1] + tip[1]) / 2, tip[0], tip[1]);
    ctx.strokeStyle = shade(color, 0.35); ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 6.5; ctx.stroke();
    ball(ctx, tip[0], tip[1], 9.5, '#ffffff', { glossy: false, line: 1.4 });
    if (yuck) {
      ctx.beginPath(); ctx.moveTo(tip[0] - 5, tip[1] - 3); ctx.lineTo(tip[0], tip[1]); ctx.lineTo(tip[0] - 5, tip[1] + 3);
      ctx.moveTo(tip[0] + 5, tip[1] - 3); ctx.lineTo(tip[0], tip[1]); ctx.lineTo(tip[0] + 5, tip[1] + 3);
      ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2.2; ctx.stroke();
    } else if (sleepy > 0.5) {
      ctx.beginPath(); ctx.arc(tip[0], tip[1], 5, 0.15, Math.PI - 0.15);
      ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2.2; ctx.stroke();
    } else {
      const look = up ? -1.5 : 0;
      ball(ctx, tip[0] - 1.5, tip[1] + look, 5, CANDY.licorice, { glossy: false, line: 0 });
      ball(ctx, tip[0] - 3, tip[1] - 2 + look, 1.6, '#ffffff', { glossy: false, line: 0 });
    }
  }
  // Rosy cheeks either side of the mouth.
  const cy = up ? -12 : -4;
  ball(ctx, -36, cy, 5, o.hot ? CANDY.cherry : CANDY.bubblegum, { glossy: false, line: 0.3 });
  ball(ctx, up ? 36 : 26, cy, 5, o.hot ? CANDY.cherry : CANDY.bubblegum, { glossy: false, line: 0.3 });
  ctx.restore();
  // The mouth (drawn at its own spot, so it matches the rules).
  drawMouth(ctx, o);
}

function drawMouth(ctx, o) {
  const { mx, my, mr, t = 0 } = o;
  const sleepy = clamp01(o.full ?? 0);
  ctx.save();
  ctx.translate(mx, my);
  if (o.flipY) ctx.scale(1, -1);
  if (o.yuck) {
    // a little pucker
    ctx.beginPath(); ctx.arc(0, mr * 0.1, mr * 0.22, 0, TAU);
    ctx.fillStyle = CANDY.berryRed; ctx.fill();
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = Math.max(1.2, mr * 0.08); ctx.stroke();
  } else if (sleepy > 0.5) {
    smile(ctx, 0, mr * 0.1, mr * 0.45);
  } else {
    const chew = o.chew ? 0.45 + 0.3 * Math.abs(Math.sin(t * 16)) : 1;
    const open = (o.up ? 1 : 0.85) * chew;
    ctx.beginPath();
    ctx.ellipse(0, 0, mr * 0.95, mr * 0.8 * open, 0, 0, TAU);
    ctx.fillStyle = CANDY.berryRed; ctx.fill();
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = Math.max(1.4, mr * 0.09); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 0, mr * 0.95, mr * 0.8 * open, 0, 0, TAU); ctx.clip();
    oval(ctx, 0, mr * 0.55 * open, mr * 0.5, mr * 0.32, CANDY.strawberry, { glossy: false, line: 0 });
    // two little teeth
    for (const dx of [-0.35, 0.35]) { ctx.fillStyle = CANDY.cream; ctx.fillRect(dx * mr - mr * 0.12, -mr * 0.8 * open, mr * 0.24, mr * 0.22); }
    ctx.restore();
  }
  ctx.restore();
}

/** The thought bubble with what it's craving. */
function drawCrave(ctx, x, y, u, kind, t, flipY) {
  const bob = Math.sin(t * 2) * u * 0.06;
  ctx.save();
  ctx.translate(x, y + bob);
  for (const [dx, dy, r] of [[-0.75, 0.95, 0.12], [-0.5, 0.65, 0.18]]) ball(ctx, dx * u, (flipY ? -dy : dy) * u, r * u, '#ffffff', { glossy: false, line: 1 });
  ball(ctx, 0, 0, 0.62 * u, '#ffffff', { glossy: false, line: 1.2 });
  drawFood(ctx, 0, 0, 0.38 * u, kind, -0.2);
  ctx.restore();
}

// ---- The scene ---------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let time = 0;
  let view = { u: 50, ox: 0, oy: 0, flip: false };
  const scene = {
    get view() { return view; },
    /** Screen to world (upside down on Upside Down). */
    toWorld(px, py) {
      const y = (py - view.oy) / view.u;
      return { x: (px - view.ox) / view.u, y: view.flip ? R.H - y : y };
    },
    reset() { fx = []; },
    onEvent(e) {
      const add = (o) => fx.push({ life: 1, max: 1, ...o });
      const say = (text, color = CANDY.berryRed, x = e.x, y = e.y - 0.9) => add({ kind: 'text', x, y, text, color, life: 1, max: 1 });
      if (e.type === 'eat') {
        say(e.craved ? 'Yum yum yum!' : e.kind === 'me' ? 'Nom!' : 'Yum!', e.craved ? CANDY.grape : CANDY.berryRed);
        for (let i = 0; i < 7; i++) add({ kind: 'crumb', x: e.x, y: e.y, vx: Math.cos(i * 0.9) * 2, vy: -1.5 - Math.sin(i) * 1.5, color: SPRINKLES[i % 6], life: 0.6, max: 0.6 });
        if (e.craved) for (let i = 0; i < 3; i++) add({ kind: 'heart', x: e.x + (i - 1) * 0.6, y: e.y - 0.5, vx: (i - 1) * 0.4, vy: -1.6, life: 1.2, max: 1.2 });
      }
      if (e.type === 'yuck') say('Yuck! Sour!', EARTH.leafDark);
      if (e.type === 'nope') say('Not that one!', CANDY.grape);
      if (e.type === 'hot') { say('Hic!', CANDY.cherry, e.x + 0.8, e.y - 1.4); for (let i = 0; i < 4; i++) add({ kind: 'steam', x: e.x + (i - 1.5) * 0.4, y: e.y - 0.3, vx: (i - 1.5) * 0.2, vy: -1.2, life: 1.2, max: 1.2 }); }
      if (e.type === 'burp') say('Burp!', CANDY.blueberry, e.x - 0.6, e.y - 1.4);
      if (e.type === 'giggle') say('Hee hee!', CANDY.strawberry, e.x, e.y - 1.6);
      if (e.type === 'full') { say('So full! Yawn...', CANDY.grape, e.x, e.y - 2.4); }
      if (e.type === 'miss' && e.counts) say('Oops!', shade(EARTH.grassDark, 0.2), e.x, e.y - 0.6);
      if (e.type === 'pop') for (let i = 0; i < 8; i++) add({ kind: 'drop', x: e.x + Math.cos(i * 0.8) * 0.5, y: e.y + Math.sin(i * 0.8) * 0.5, vx: Math.cos(i * 0.8) * 1.6, vy: Math.sin(i * 0.8) * 1.6, life: 0.4, max: 0.4 });
      if (e.type === 'wiggle') say('Wiggle!', CANDY.strawberry, e.x, e.y - 0.7);
    },
    update(dt) {
      time += dt;
      for (const p of fx) {
        p.life -= dt;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.kind === 'crumb') p.vy += 6 * dt;
      }
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const flip = !!L.flip;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const avail = Math.max(60, H - top - bottom);
      const u = Math.max(14, Math.min((W - 16) / R.W, avail / R.H));
      const ox = (W - R.W * u) / 2, oy = top + (avail - R.H * u) / 2;
      view = { u, ox, oy, flip };
      const X = (x) => ox + x * u;
      const Y = (y) => oy + (flip ? R.H - y : y) * u;
      const dir = flip ? -1 : 1;   // which way is "up" on screen, for sprites
      drawSky(ctx, W, H, Y(0), Y(R.GROUND), t, L, flip);
      // the ground under the field, then the picnic cloth for the tray
      drawGround(ctx, W, H, Y(R.GROUND), u, flip, L);
      // walls: jelly, and candy pillars under monsters up high
      if (L.wall) drawJelly(ctx, X(L.wall.x), Y(L.wall.top), L.wall.w * u, (R.GROUND - L.wall.top) * u, dir, t);
      for (const m of s.monsters) if (m.y < R.GROUND - 0.1) drawPillar(ctx, X(m.x), Y(m.y), 0.9 * m.size * u, (R.GROUND - m.y) * u, dir, L.walk ? 1.7 + L.walk * 2 : 0, u);
      if (L.wind) drawFlag(ctx, X(0.9), Y(R.GROUND), u, Math.sin(s.t * 0.45) * L.wind, t, dir);
      if (L.bouncy) drawBounceWalls(ctx, X(0), Y(0), X(R.W), Y(R.GROUND), u);
      // monsters
      for (const m of s.monsters) {
        const p = R.pose(s, m);
        shadow(ctx, X(p.x), Y(m.y), 1.1 * p.r * u, 0.2 * u, 0.22 * (1 - Math.min(0.6, p.lift / 3)));
        const sleepy = m.full ? clamp01((s.t - m.fullAt) / 0.8) : 0;
        drawGummyMonster(ctx, {
          bx: X(p.bx), by: Y(p.by), r: p.r * u, mx: X(p.mx), my: Y(p.my), mr: p.mr * u,
          t: t + m.id, seed: m.id, tummy: m.tummy, full: sleepy, chew: s.t < m.chew, yuck: s.t < m.yuck,
          happy: s.t < m.happy, hot: s.t < m.hic, up: !!L.rain, flipY: flip,
        });
        if (m.crave && !m.full) drawCrave(ctx, X(p.bx + p.r * 0.9), Y(p.by - p.r * 1.3), u, m.crave, t + m.id, flip);
        if (sleepy > 0.5) drawZzz(ctx, X(p.bx + p.r * 0.5), Y(p.by - p.r * 0.9), u, t, dir);
      }
      // bubbles
      for (const b of s.bubbles) {
        const p = R.bubbleAt(b);
        const f = s.foods.find((q) => q.bubble === b.id);
        if (f) drawFood(ctx, X(p.x), Y(p.y), R.FOOD_R * u * 1.3, f.kind, f.spin);
        drawBubble(ctx, X(p.x), Y(p.y), b.r * u, t + b.id);
      }
      // the slingshot, the snack in it, and where it'll go
      if (!L.rain) drawSling(ctx, s, X, Y, u, t, dir);
      // snacks in the air
      for (const f of s.foods) {
        if (f.bubble != null) continue;
        drawFood(ctx, X(f.x), Y(f.y), R.FOOD_R * u * 1.3, f.kind, f.spin * dir, { alpha: f.spat ? 0.85 : 1 });
      }
      if (!L.rain) drawTray(ctx, s, X, Y, u, t);
      // little effects
      for (const p of fx) {
        const k = clamp01(p.life / p.max);
        if (p.kind === 'text') {
          ctx.save();
          ctx.globalAlpha = Math.min(1, k * 2);
          ctx.font = `800 ${Math.round(u * 0.5)}px "Baloo 2", system-ui, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const yy = Y(p.y) - (1 - k) * u * 0.6;
          ctx.lineWidth = Math.max(2, u * 0.1); ctx.strokeStyle = '#ffffff'; ctx.strokeText(p.text, X(p.x), yy);
          ctx.fillStyle = p.color; ctx.fillText(p.text, X(p.x), yy);
          ctx.restore();
        } else if (p.kind === 'crumb') {
          ctx.globalAlpha = k; ctx.fillStyle = p.color; ctx.fillRect(X(p.x) - u * 0.05, Y(p.y) - u * 0.05, u * 0.1, u * 0.1); ctx.globalAlpha = 1;
        } else if (p.kind === 'heart') {
          ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5); drawHeart(ctx, X(p.x), Y(p.y), u * 0.22); ctx.restore();
        } else if (p.kind === 'steam') {
          ctx.save(); ctx.globalAlpha = k * 0.7;
          ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), u * (0.15 + (1 - k) * 0.25), 0, TAU); ctx.fillStyle = CANDY.bubblegum; ctx.fill(); ctx.restore();
        } else if (p.kind === 'drop') {
          ctx.save(); ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), u * 0.07, 0, TAU); ctx.fillStyle = CANDY.sky; ctx.fill(); ctx.restore();
        }
      }
    },
  };
  return scene;
}

// ---- Bits of the scene ----------------------------------------------------------------------------------------

function drawSky(ctx, W, H, y0, yg, t, L, flip) {
  const g = ctx.createLinearGradient(0, flip ? H : 0, 0, yg);
  g.addColorStop(0, L.rain ? mix(CANDY.grape, CANDY.sky, 0.5) : CANDY.sky);
  g.addColorStop(1, mix(CANDY.cream, CANDY.sky, 0.25));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // soft clouds drifting by
  for (let i = 0; i < 4; i++) {
    const x = ((hash(i, 1) * W + t * 8 * (0.5 + hash(i, 2))) % (W + 200)) - 100;
    const y = y0 + (yg - y0) * (0.1 + hash(i, 3) * 0.3);
    ctx.save();
    ctx.globalAlpha = 0.75;
    for (const [dx, dy, r] of [[0, 0, 26], [24, 6, 20], [-22, 6, 18], [8, -10, 18]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + (flip ? -dy : dy), r, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
    }
    ctx.restore();
  }
}

function drawGround(ctx, W, H, yg, u, flip, L) {
  ctx.save();
  if (flip) { ctx.fillStyle = EARTH.grass; ctx.fillRect(0, 0, W, yg); ctx.fillStyle = EARTH.grassDark; ctx.fillRect(0, yg - u * 0.12, W, u * 0.12); }
  else { ctx.fillStyle = EARTH.grass; ctx.fillRect(0, yg, W, H - yg); ctx.fillStyle = EARTH.grassLight; ctx.fillRect(0, yg, W, u * 0.12); }
  // tufts
  ctx.strokeStyle = EARTH.grassDark; ctx.lineWidth = Math.max(1, u * 0.04); ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = hash(i, 5) * W, d = flip ? -1 : 1, y = yg + d * u * (0.3 + hash(i, 6) * 0.9);
    ctx.beginPath(); ctx.moveTo(x - u * 0.08, y); ctx.lineTo(x, y - d * u * 0.15); ctx.lineTo(x + u * 0.08, y); ctx.stroke();
  }
  ctx.restore();
  void L;
}

function drawJelly(ctx, x, ytop, w, h, dir, t) {
  const wob = Math.sin(t * 3) * w * 0.04;
  ctx.save();
  const y0 = dir > 0 ? ytop : ytop - h;
  rrect(ctx, x - wob, y0, w + wob * 2, h, Math.min(w * 0.4, 14));
  ctx.fillStyle = rgba(CANDY.grape, 0.8); ctx.fill();
  outline(ctx, shade(CANDY.grape, 0.3), 2);
  ctx.beginPath(); ctx.ellipse(x + w * 0.3, (dir > 0 ? ytop + h * 0.2 : ytop - h * 0.2), w * 0.14, h * 0.12, 0, 0, TAU);
  ctx.fillStyle = rgba('#ffffff', 0.45); ctx.fill();
  ctx.restore();
}

function drawPillar(ctx, x, ytop, w, h, dir, walk, u) {
  const ww = walk ? walk * u : w;
  ctx.save();
  const y0 = dir > 0 ? ytop : ytop - h;
  ctx.beginPath(); ctx.rect(x - ww / 2, y0, ww, h);
  ctx.fillStyle = CANDY.cream; ctx.fill();
  ctx.clip();
  ctx.strokeStyle = CANDY.strawberry; ctx.lineWidth = w * 0.25;
  for (let k = -h; k < h + ww; k += w * 0.6) { ctx.beginPath(); ctx.moveTo(x - ww / 2, y0 + k); ctx.lineTo(x + ww / 2, y0 + k - ww * 0.5); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.rect(x - ww / 2, y0, ww, h); outline(ctx, shade(CANDY.strawberry, 0.3), 1.6);
}

function drawFlag(ctx, x, yg, u, wind, t, dir) {
  const h = 2.2 * u;
  ctx.save();
  ctx.strokeStyle = EARTH.bark; ctx.lineWidth = Math.max(2, u * 0.08);
  ctx.beginPath(); ctx.moveTo(x, yg); ctx.lineTo(x, yg - dir * h); ctx.stroke();
  const len = u * (0.4 + Math.min(1, Math.abs(wind) / 2) * 0.9) * Math.sign(wind || 1);
  const fy = yg - dir * h;
  ctx.beginPath();
  ctx.moveTo(x, fy);
  ctx.quadraticCurveTo(x + len * 0.5, fy + dir * u * (0.1 + Math.sin(t * 6) * 0.08), x + len, fy + dir * u * 0.2);
  ctx.lineTo(x, fy + dir * u * 0.5);
  ctx.closePath();
  ctx.fillStyle = CANDY.tangerine; ctx.fill(); outline(ctx, shade(CANDY.tangerine, 0.3), 1.2);
  ctx.restore();
}

function drawBounceWalls(ctx, x0, y0, x1, y1, u) {
  ctx.save();
  ctx.strokeStyle = rgba(CANDY.bubblegum, 0.9);
  ctx.lineWidth = u * 0.22;
  ctx.setLineDash([u * 0.5, u * 0.3]);
  ctx.beginPath();
  ctx.moveTo(x0 + u * 0.1, y1); ctx.lineTo(x0 + u * 0.1, y0 + u * 0.1); ctx.lineTo(x1 - u * 0.1, y0 + u * 0.1); ctx.lineTo(x1 - u * 0.1, y1);
  ctx.stroke();
  ctx.restore();
}

function drawBubble(ctx, x, y, r, t) {
  ctx.save();
  const wob = Math.sin(t * 2.4) * 0.04;
  ctx.beginPath(); ctx.ellipse(x, y, r * (1 + wob), r * (1 - wob), 0, 0, TAU);
  ctx.fillStyle = rgba(CANDY.sky, 0.22); ctx.fill();
  ctx.strokeStyle = rgba('#ffffff', 0.85); ctx.lineWidth = Math.max(1.5, r * 0.06); ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.18, 0, TAU); ctx.fillStyle = rgba('#ffffff', 0.7); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.8, -2.6, -1.8); ctx.strokeStyle = rgba(CANDY.grape, 0.35); ctx.lineWidth = Math.max(1, r * 0.05); ctx.stroke();
  ctx.restore();
}

function drawZzz(ctx, x, y, u, t, dir) {
  ctx.save();
  ctx.fillStyle = CANDY.grape;
  ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    const z = (t * 0.5 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(z * Math.PI);
    ctx.font = `800 ${Math.round(u * (0.3 + z * 0.3))}px "Baloo 2", system-ui, sans-serif`;
    ctx.fillText('z', x + z * u * 0.8, y - dir * z * u * 1.2);
  }
  ctx.restore();
}

function drawHeart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.4, x, y - r * 0.5);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
  ctx.fillStyle = CANDY.strawberry; ctx.fill();
  outline(ctx, CANDY.berryRed, 1);
}

/** The liquorice slingshot, the snack loaded in it, and the dotted path. */
function drawSling(ctx, s, X, Y, u, t, dir) {
  const L = s.level;
  const lx = X(R.LAUNCH.x), ly = Y(R.LAUNCH.y), gy = Y(R.GROUND);
  const pull = s.ctl.pull;
  const fork = u * 0.45;
  // the stick
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = u * 0.22;
  ctx.beginPath(); ctx.moveTo(lx, gy); ctx.lineTo(lx, ly + dir * u * 0.5); ctx.lineTo(lx - fork, ly - dir * u * 0.15);
  ctx.moveTo(lx, ly + dir * u * 0.5); ctx.lineTo(lx + fork, ly - dir * u * 0.15); ctx.stroke();
  ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = u * 0.08;
  ctx.beginPath(); ctx.moveTo(lx, gy - dir * u * 0.2); ctx.lineTo(lx, ly + dir * u * 0.6); ctx.stroke();
  // where the loaded snack sits (pulled back while dragging)
  let fx = lx, fy = ly;
  const ready = R.canThrow(s);
  if (pull && ready) {
    const d = Math.hypot(pull.x, pull.y), k = d > R.MAX_PULL ? R.MAX_PULL / d : 1;
    fx = X(R.LAUNCH.x + pull.x * k * 0.45); fy = Y(R.LAUNCH.y + pull.y * k * 0.45);
  }
  // bands
  ctx.strokeStyle = CANDY.strawberry; ctx.lineWidth = Math.max(2, u * 0.07);
  ctx.beginPath(); ctx.moveTo(lx - fork, ly - dir * u * 0.15); ctx.lineTo(fx, fy); ctx.lineTo(lx + fork, ly - dir * u * 0.15); ctx.stroke();
  ctx.restore();
  if (ready && s.tray.length) drawFood(ctx, fx, fy, R.FOOD_R * u * 1.3, s.tray[s.pick], 0);
  // the dotted path
  if (pull && ready && L.preview && Math.hypot(pull.x, pull.y) > 0.25) {
    const v = R.velocityFor(pull.x, pull.y);
    const f = { kind: s.tray[s.pick], x: R.LAUNCH.x, y: R.LAUNCH.y, vx: v.vx, vy: v.vy, spin: 0, bounces: 0, rest: 0, age: 0, bubble: null, free: 0 };
    const dt = 1 / 30;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = rgba(CANDY.licorice, 0.25);
    ctx.lineWidth = 1;
    for (let tt = 0, n = 0; tt < L.preview; tt += dt, n++) {
      const r = R.fly(s, f, dt, s.t + tt, { noBubbles: false });
      if (n % 2 === 0) {
        ctx.globalAlpha = 1 - tt / L.preview;
        ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), u * 0.08, 0, TAU); ctx.fill(); ctx.stroke();
      }
      if (r && (r.eat || r.gone || r.trap)) break;
    }
    ctx.restore();
  }
}

function drawTray(ctx, s, X, Y, u, t) {
  for (let k = 0; k < s.tray.length; k++) {
    const p = R.TRAY[k];
    const x = X(p.x), y = Y(p.y), picked = k === s.pick;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y + u * 0.12, R.TRAY_R * u, R.TRAY_R * u * 0.55, 0, 0, TAU);
    ctx.fillStyle = picked ? CANDY.cream : rgba('#ffffff', 0.75); ctx.fill();
    ctx.strokeStyle = picked ? CANDY.tangerine : shade(CANDY.cream, 0.25);
    ctx.lineWidth = picked ? Math.max(2.5, u * 0.09) : 1.4;
    ctx.stroke();
    ctx.restore();
    drawFood(ctx, x, y - (picked ? u * 0.12 + Math.sin(t * 4) * u * 0.04 : 0), R.FOOD_R * u * 1.15, s.tray[k], 0);
    if (picked) sparkle(ctx, x + u * 0.42, y - u * 0.4, u * 0.12, t, CANDY.lemon);
  }
}
