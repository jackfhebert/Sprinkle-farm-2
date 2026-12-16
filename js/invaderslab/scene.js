// Gumdrop Invaders: drawing. A candy dusk sky over the farm: rows of little
// gumdrop saucers, fluffy cotton candy clouds for cover, and the farmer with
// a candy cane sprinkle blaster. The world (900 x 640) is scaled to fit.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as R from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, sparkle, hash, sprinkle, gloss, tube } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { drawFarmer } from '../art/characters.js';
import { CROPS, drawCrop } from '../art/crops.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Saucer colours: rim, top, pilot. */
export const SAUCER_LOOK = {
  grape: { rim: CANDY.grape, top: CANDY.bubblegum, pilot: CANDY.tangerine },
  lime: { rim: CANDY.mint, top: CANDY.lime, pilot: CANDY.strawberry },
  strawberry: { rim: CANDY.strawberry, top: CANDY.bubblegum, pilot: CANDY.lime },
};
const POWER_LOOK = { triple: CANDY.sky, rapid: CANDY.lemon, bubble: CANDY.bubblegum };
const BEAN_COLORS = [CANDY.cherry, CANDY.lime, CANDY.grape, CANDY.tangerine, CANDY.lemon];

/**
 * A little gumdrop saucer at (x, y), radius r. frame flips with the march
 * (the legs/lights swap, like the old arcade wobble); hit 0..1 just bonked;
 * hurt: a top-row saucer that's been bonked once.
 */
export function drawSaucer(ctx, x, y, r, kind, t, frame = 0, opts = {}) {
  const L = SAUCER_LOOK[kind] ?? SAUCER_LOOK.strawberry;
  const k = r / 20;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((frame ? 0.06 : -0.06) + (opts.hit > 0 ? Math.sin(opts.hit * 18) * 0.25 * opts.hit : 0));
  ctx.scale(k, k);
  // Little gumdrop feet under the rim, which swap with each step.
  for (const dx of frame ? [-12, 0, 12] : [-7, 7]) ball(ctx, dx, 7, 3.2, shade(L.rim, 0.12), { glossy: false, line: 1 });
  // Glass dome with the pilot.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ball(ctx, 0, -6, 11, CANDY.sky, { glossy: false, line: 1.2 });
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-7, -1); ctx.quadraticCurveTo(-6, -13, 0, -14); ctx.quadraticCurveTo(6, -13, 7, -1); ctx.closePath();
  ctx.fillStyle = L.pilot;
  ctx.fill();
  outline(ctx, L.pilot, 1.1);
  if (opts.hurt) {
    // Dizzy swirls instead of eyes.
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1;
    for (const dx of [-2.6, 2.6]) { ctx.beginPath(); ctx.arc(dx, -7, 1.6, 0, 4.5); ctx.stroke(); }
  } else {
    eyes(ctx, 0, -7, 2.6, 1.8, t + x * 0.01);
  }
  smile(ctx, 0, -2.6, 2.2, false);
  gloss(ctx, -3, -10, 10, 0.55);
  // The saucer rim and top.
  oval(ctx, 0, 1, 20, 6.5, L.rim, { glossy: false, line: 1.4 });
  oval(ctx, 0, -0.5, 15, 3.6, L.top, { glossy: false, line: 1 });
  for (let i = 0; i < 5; i++) {
    const on = (i + frame) % 2 === 0;
    ball(ctx, -14 + i * 7, 3.5, 1.7, on ? CANDY.lemon : CANDY.cream, { glossy: false, line: 0.6 });
  }
  ctx.restore();
}

/** The Gumdrop Mothership: a big candy-striped saucer with a crown of gumdrops. */
export function drawMother(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 4) * 2);
  ctx.scale(s, s);
  ctx.save();
  ctx.globalAlpha = 0.5;
  ball(ctx, 0, -10, 16, CANDY.sky, { glossy: false, line: 1.4 });
  ctx.restore();
  // Three gumdrop crew in the dome.
  for (const [dx, c] of [[-7, CANDY.lime], [0, CANDY.cherry], [7, CANDY.lemon]]) {
    ctx.beginPath();
    ctx.moveTo(dx - 4.5, -2); ctx.quadraticCurveTo(dx - 4, -13 + (dx ? 2 : 0), dx, -14 + (dx ? 2 : 0)); ctx.quadraticCurveTo(dx + 4, -13 + (dx ? 2 : 0), dx + 4.5, -2); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1);
    eyes(ctx, dx, -8 + (dx ? 2 : 0), 1.7, 1.2, t + dx);
  }
  gloss(ctx, -5, -16, 14, 0.6);
  oval(ctx, 0, 0, 44, 10, CANDY.cherry, { glossy: false, line: 1.6 });
  // Peppermint stripes on the rim.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 10, 0, 0, TAU); ctx.clip();
  ctx.fillStyle = rgba(CANDY.cream, 0.85);
  for (let i = -6; i <= 6; i++) {
    const sx = i * 8 + ((t * 30) % 8);
    ctx.beginPath(); ctx.moveTo(sx - 2, -12); ctx.lineTo(sx + 2, -12); ctx.lineTo(sx + 6, 12); ctx.lineTo(sx + 2, 12); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 10, 0, 0, TAU); outline(ctx, CANDY.cherry, 1.6);
  oval(ctx, 0, -2.5, 32, 4.5, CANDY.bubblegum, { glossy: false, line: 1 });
  for (let i = 0; i < 7; i++) {
    const on = Math.floor(t * 8 + i) % 2 === 0;
    ball(ctx, -30 + i * 10, 5, 2.2, on ? SPRINKLES[i % 5] : CANDY.cream, { glossy: false, line: 0.7 });
  }
  ctx.restore();
}

/** A power-up capsule: a wrapped candy in the power's colour, with a letter. */
export function drawPower(ctx, x, y, r, kind, t) {
  const c = POWER_LOOK[kind] ?? CANDY.sky;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 5) * 0.25);
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * r * 0.8, 0); ctx.lineTo(d * r * 1.7, -r * 0.7); ctx.lineTo(d * r * 1.7, r * 0.7); ctx.closePath();
    ctx.fillStyle = shade(c, 0.1); ctx.fill(); outline(ctx, c, 1.2);
  }
  ball(ctx, 0, 0, r, c, { line: 1.4 });
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(r * 1.1)}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(kind === 'triple' ? '3' : kind === 'rapid' ? '»' : 'O', 0, r * 0.08);
  ctx.restore();
}

/** A jelly bean, falling and tumbling. */
function bean(ctx, x, y, t, spin) {
  const c = BEAN_COLORS[Math.floor(spin * 5) % 5];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 7 + spin * 6);
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 5, 0, 0, TAU);
  ctx.fillStyle = c; ctx.fill();
  outline(ctx, c, 1.3);
  ctx.beginPath(); ctx.ellipse(-2.5, -1.8, 2.6, 1.2, -0.3, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.restore();
}

/** One puff of a cotton candy cloud; hp shrinks it. */
function puff(ctx, b, t, i) {
  const k = b.hp / R.BLOB_HP;
  const r = R.BLOB_R * (0.55 + 0.45 * k) + 1.5;
  const c = i % 3 === 0 ? CANDY.sky : CANDY.bubblegum;
  const x = b.x + Math.sin(t * 1.3 + i) * 0.8, y = b.y + Math.cos(t * 1.1 + i) * 0.8;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, mix(c, '#ffffff', 0.35));
  g.addColorStop(1, c);
  ctx.fillStyle = g;
  ctx.fill();
}

// ---- The scene ------------------------------------------------------------------------------------

export function createScene() {
  const fx = [];      // particles: { kind, x, y, vx, vy, life, max, color, text, r, a }
  const flash = {};   // saucer id → bonk time
  let shake = 0;
  const view = { k: 1, ox: 0, oy: 0 };
  let farmerAction = 0;
  let hitTime = 0;

  function confetti(x, y, n, colors, speed = 180) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random());
      fx.push({ kind: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: 0.6 + Math.random() * 0.5, color: colors[i % colors.length], a: Math.random() * TAU });
    }
  }
  function text(x, y, t, color = CANDY.lemon, size = 22) {
    fx.push({ kind: 'text', x, y, vx: 0, vy: -50, life: 0, max: 1.1, text: t, color, r: size });
  }

  return {
    view,
    reset() { fx.length = 0; shake = 0; hitTime = 0; },
    onEvent(e, s) {
      switch (e.type) {
        case 'fire': farmerAction = 1; fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.2, color: CANDY.cream, r: 10 }); break;
        case 'pop': {
          const L = SAUCER_LOOK[e.kind];
          confetti(e.x, e.y, 16, [L.rim, L.top, L.pilot, ...SPRINKLES.slice(0, 3)]);
          fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.3, color: '#ffffff', r: 26 });
          text(e.x, e.y - 10, `+${e.points}`, CANDY.lemon, 18);
          break;
        }
        case 'bonk': flash[e.id] = 0.0001; confetti(e.x, e.y, 5, [CANDY.cream, CANDY.lemon], 90); break;
        case 'motherHit':
          confetti(e.x, e.y, 30, [CANDY.cherry, CANDY.cream, CANDY.bubblegum, ...SPRINKLES]);
          fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.4, color: '#ffffff', r: 50 });
          text(e.x, e.y + 20, `+${e.points}`, CANDY.lemon, 26);
          shake = 0.25;
          break;
        case 'zap': confetti(e.x, e.y, 8, BEAN_COLORS, 110); break;
        case 'chomp': confetti(e.x, e.y, e.gone ? 8 : 4, [CANDY.bubblegum, CANDY.sky, '#ffffff'], 70); break;
        case 'beam': fx.push({ kind: 'beam', x: e.x, y: e.y, life: 0, max: 0.7, color: CANDY.lemon, r: 16 }); break;
        case 'splat': fx.push({ kind: 'splat', x: e.x, y: R.GROUND + 2, life: 0, max: 1.4, color: BEAN_COLORS[Math.floor(e.x) % 5], r: 7 }); break;
        case 'farmerHit':
          hitTime = 0.0001;
          shake = 0.35;
          confetti(e.x, R.GROUND - 30, 14, BEAN_COLORS, 160);
          text(e.x, R.GROUND - 80, 'Splat!', CANDY.cherry, 24);
          break;
        case 'bubblePop': confetti(e.x, R.GROUND - 30, 16, [CANDY.bubblegum, '#ffffff'], 150); text(e.x, R.GROUND - 80, 'Pop!', CANDY.bubblegum, 24); break;
        case 'powerUp': text(e.x, R.GROUND - 90, R.POWER_NAMES[e.kind], POWER_LOOK[e.kind], 22); confetti(e.x, R.GROUND - 40, 14, [POWER_LOOK[e.kind], '#ffffff']); break;
        case 'win':
          for (let i = 0; i < 6; i++) confetti(120 + i * 130, 200 + (i % 2) * 80, 18, SPRINKLES, 220);
          break;
        default: break;
      }
    },
    update(dt) {
      for (const p of fx) {
        p.life += dt;
        if (p.kind === 'bit') { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += dt * 8; }
        if (p.kind === 'text') { p.y += p.vy * dt; p.vy *= 0.97; }
      }
      for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life >= fx[i].max) fx.splice(i, 1);
      for (const id in flash) { flash[id] += dt; if (flash[id] > 0.5) delete flash[id]; }
      shake = Math.max(0, shake - dt);
      farmerAction = Math.max(0, farmerAction - dt * 6);
      if (hitTime) { hitTime += dt; if (hitTime > 1.2) hitTime = 0; }
    },
    /** Screen point → world x (for pointer steering). */
    toWorldX(px) { return (px - view.ox) / view.k; },

    draw(ctx, s, W, H, now) {
      const t = now / 1000;
      // Fit the world, leaving room for the HUD at the top.
      const top = 74;
      const k = Math.min(W / s.W, (H - top) / R.WORLD_H);
      view.k = k;
      view.ox = (W - s.W * k) / 2;
      view.oy = H - R.WORLD_H * k - 6;
      sky(ctx, W, H, t, view);
      ctx.save();
      const sh = shake > 0 ? shake * 14 : 0;
      ctx.translate(view.ox + (Math.random() - 0.5) * sh, view.oy + (Math.random() - 0.5) * sh);
      ctx.scale(k, k);
      ground(ctx, t, s.W);
      // Clouds (cover).
      for (const shld of s.shields) shld.blobs.forEach((b, i) => { if (b.hp > 0) puff(ctx, b, t, i); });
      for (const shld of s.shields) {
        // One soft outline round the whole cloud, then sugar sparkles.
        ctx.save();
        ctx.globalAlpha = 0.35;
        shld.blobs.forEach((b, i) => {
          if (b.hp <= 0) return;
          ctx.beginPath(); ctx.arc(b.x, b.y, R.BLOB_R * (0.55 + 0.45 * b.hp / R.BLOB_HP) + 1.5, -2.6, -0.6);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
        });
        ctx.restore();
        const alive = shld.blobs.filter((b) => b.hp > 0);
        if (alive.length) sparkle(ctx, alive[0].x + 6, alive[0].y - 8, 4, t * 3 + shld.x, '#ffffff');
      }
      // The fleet.
      for (const sc of s.saucers) {
        if (!sc.alive) continue;
        const p = R.saucerAt(s, sc);
        const bob = Math.sin(t * 3 + sc.col * 0.7 + sc.row) * 1.5;
        const fl = flash[sc.id];
        drawSaucer(ctx, p.x, p.y + bob, R.SAUCER_R, sc.kind, t, s.fleet.frame, { hit: fl ? 1 - fl * 2 : 0, hurt: s.level.tough && sc.row === 0 && sc.hp < 2 });
      }
      if (s.mother) drawMother(ctx, s.mother.x, s.mother.y, 1, t);
      // Jelly beans and sprinkle shots.
      for (const b of s.bombs) bean(ctx, b.x, b.y, t, b.spin);
      for (const sh of s.shots) shot(ctx, sh, t);
      for (const d of s.drops) drawPower(ctx, d.x, d.y, 10, d.kind, t);
      // The farmer.
      const f = s.farmer;
      const blink = f.invuln > 0 && s.phase === 'play' && Math.floor(t * 12) % 2 === 0;
      ctx.save();
      if (blink) ctx.globalAlpha = 0.4;
      farmer(ctx, f, t, farmerAction, s);
      ctx.restore();
      if (s.power?.kind === 'bubble') {
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.1 * Math.sin(t * 6);
        const g = ctx.createRadialGradient(f.x - 12, R.GROUND - 50, 4, f.x, R.GROUND - 32, 44);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, CANDY.bubblegum);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, R.GROUND - 32, 42, 0, TAU); ctx.fill();
        ctx.restore();
        ctx.beginPath(); ctx.arc(f.x, R.GROUND - 32, 42, 0, TAU);
        ctx.strokeStyle = rgba(CANDY.strawberry, 0.7); ctx.lineWidth = 2; ctx.stroke();
        gloss(ctx, f.x - 14, R.GROUND - 54, 18, 0.7);
      }
      // Particles.
      for (const p of fx) drawFx(ctx, p);
      ctx.restore();
    },
  };
}

function sky(ctx, W, H, t, view) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, CANDY.blackberry);
  g.addColorStop(0.45, mix(CANDY.blueberry, CANDY.grape, 0.5));
  g.addColorStop(0.8, CANDY.bubblegum);
  g.addColorStop(1, CANDY.vanilla);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Twinkly stars.
  for (let i = 0; i < 70; i++) {
    const x = hash(i, 3) * W, y = hash(i, 7) * H * 0.6;
    sparkle(ctx, x, y, 1.5 + hash(i, 11) * 2.5, t * (1 + hash(i, 5)) + i, i % 7 === 0 ? CANDY.lemon : '#ffffff');
  }
  // A big sugar moon, top-left (where the light comes from).
  const mx = Math.max(70, view.ox + 60), my = 120;
  const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 110);
  mg.addColorStop(0, rgba(CANDY.cream, 0.45));
  mg.addColorStop(1, rgba(CANDY.cream, 0));
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, 110, 0, TAU); ctx.fill();
  ball(ctx, mx, my, 36, CANDY.cream, { line: 1.5 });
  for (const [dx, dy, r] of [[-10, -6, 6], [12, 8, 4.5], [4, -16, 3.5]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, TAU);
    ctx.fillStyle = rgba(CANDY.vanilla, 0.9); ctx.fill();
  }
  // Distant candy hills along the bottom.
  const base = view.oy + R.GROUND * view.k;
  for (const [amp, off, c] of [[30, 0, mix(CANDY.grape, CANDY.bubblegum, 0.4)], [18, 2, mix(EARTH.grassDark, CANDY.grape, 0.35)]]) {
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, base - 34 - amp + Math.sin(x * 0.006 + off) * amp + Math.sin(x * 0.017 + off) * amp * 0.3);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
  }
  // The field runs right across the screen.
  ctx.fillStyle = EARTH.grass;
  ctx.fillRect(0, base, W, H - base);
}

/** The field the farmer runs along, with a row of crops behind. */
function ground(ctx, t, w) {
  const y = R.GROUND;
  const g = ctx.createLinearGradient(0, y - 8, 0, R.WORLD_H);
  g.addColorStop(0, EARTH.grassLight);
  g.addColorStop(0.25, EARTH.grass);
  g.addColorStop(1, EARTH.grassDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-400, y);
  for (let x = -400; x <= w + 400; x += 30) ctx.lineTo(x, y - 3 + Math.sin(x * 0.05) * 2);
  ctx.lineTo(w + 400, R.WORLD_H + 200); ctx.lineTo(-400, R.WORLD_H + 200); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade(EARTH.grass, 0.25); ctx.lineWidth = 2; ctx.stroke();
  // Crops dotted behind the runway (on the horizon line).
  const crops = [CROPS[0], CROPS[1], CROPS[3], CROPS[7], CROPS[5], CROPS[2]];
  for (let i = 0; i < Math.round(w / 100); i++) {
    const x = 50 + i * 100 + (i % 2) * 12;
    drawCrop(ctx, crops[i % crops.length], x, y - 4, 0.55, 1, t, { phase: i, readyAge: 9 });
  }
  // Grass tufts on the near edge.
  ctx.strokeStyle = EARTH.grassDark; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < Math.round(w / 30); i++) {
    const x = hash(i, 21) * w, yy = y + 14 + hash(i, 23) * 22;
    ctx.beginPath(); ctx.moveTo(x - 3, yy); ctx.lineTo(x - 5, yy - 6); ctx.moveTo(x, yy); ctx.lineTo(x, yy - 8); ctx.moveTo(x + 3, yy); ctx.lineTo(x + 5, yy - 6); ctx.stroke();
  }
}

function farmer(ctx, f, t, action, s) {
  const x = f.x, y = R.GROUND;
  const dir = f.moving < 0 ? -1 : 1;
  const run = Math.abs(f.moving || 0) > 10 ? Math.abs(Math.sin(t * 14)) * 0.25 : 0;
  drawFarmer(ctx, x, y, 1.45, t, { dir, hop: run });
  // The candy cane sprinkle blaster, held up, with a recoil on firing.
  const by = y - 46 - run * 14 + action * 5;
  const bx = x + dir * 15;
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(bx, by + 22); ctx.lineTo(bx, by - 8); }, CANDY.cream, 7);
  ctx.save();
  ctx.beginPath(); ctx.rect(bx - 5, by - 10, 10, 34); ctx.clip();
  ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 2.6;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(bx - 5, by - 8 + i * 6); ctx.lineTo(bx + 5, by - 12 + i * 6); ctx.stroke(); }
  ctx.restore();
  ball(ctx, bx, by - 12, 5.5, s.power ? (POWER_LOOK[s.power.kind]) : CANDY.lemon, { line: 1.2 });
  if (action > 0.3) sparkle(ctx, bx, by - 20, 10 * action, 1.5, '#ffffff');
}

function shot(ctx, sh, t) {
  // A twinkly sprinkle streak with a little trail.
  const tail = 22;
  const vx = sh.vx / R.SHOT_SPEED, vy = sh.vy / R.SHOT_SPEED;
  ctx.save();
  ctx.lineCap = 'round';
  const g = ctx.createLinearGradient(sh.x, sh.y, sh.x - vx * tail, sh.y - vy * tail);
  g.addColorStop(0, rgba(CANDY.cream, 0.9));
  g.addColorStop(1, rgba(CANDY.cream, 0));
  ctx.strokeStyle = g; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x - vx * tail, sh.y - vy * tail); ctx.stroke();
  ctx.restore();
  const c = SPRINKLES[Math.floor(t * 12 + sh.id) % 5];
  sprinkle(ctx, sh.x, sh.y, 12, Math.PI / 2 + Math.atan2(vx, -vy), shade(c, 0.35));
  sprinkle(ctx, sh.x, sh.y, 10, Math.PI / 2 + Math.atan2(vx, -vy), c);
}

function drawFx(ctx, p) {
  const k = p.life / p.max;
  ctx.save();
  if (p.kind === 'bit') {
    ctx.globalAlpha = 1 - k;
    sprinkle(ctx, p.x, p.y, 8, p.a, p.color);
  } else if (p.kind === 'ring') {
    ctx.globalAlpha = 1 - k;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + k), 0, TAU);
    ctx.strokeStyle = p.color; ctx.lineWidth = 3 * (1 - k) + 0.5; ctx.stroke();
  } else if (p.kind === 'text') {
    ctx.globalAlpha = Math.min(1, (1 - k) * 2);
    ctx.font = `800 ${p.r}px "Baloo 2", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = CANDY.blackberry; ctx.lineJoin = 'round';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
  } else if (p.kind === 'beam') {
    ctx.globalAlpha = 0.45 * (1 - k);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.moveTo(p.x - 6, p.y - 40); ctx.lineTo(p.x + 6, p.y - 40); ctx.lineTo(p.x + 16, p.y + 12); ctx.lineTo(p.x - 16, p.y + 12); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1 - k;
    sparkle(ctx, p.x, p.y - k * 40, 5, k * 10, '#ffffff');
  } else if (p.kind === 'splat') {
    ctx.globalAlpha = 1 - k;
    oval(ctx, p.x, p.y, p.r * (1 + k * 0.6), p.r * 0.4, p.color, { glossy: false, line: 1 });
  }
  ctx.restore();
}

