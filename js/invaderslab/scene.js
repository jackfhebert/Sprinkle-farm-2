// Gumdrop Invaders: drawing. A candy dusk sky over the farm: rows of little
// gumdrop saucers, fluffy cotton candy clouds for cover, and the farmer with
// a candy cane sprinkle blaster. The world (900 x 640) is scaled to fit.
// The strange levels (11 to 15) are dreamy: the sky slowly shifts through
// the rainbow round a turning swirly lollipop sun, shots leave rainbow
// trails, a mirror level shows a ghostly echo, a mandala has petals, and lava
// blobs wobble. Colours drift slowly: no flashing.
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
/** The rainbow the dreamy levels drift through. */
export const RAINBOW = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.sky, CANDY.grape, CANDY.bubblegum];
/** A colour u of the way round the rainbow (wrapping, blended smoothly). */
export function rainbow(u) {
  const n = RAINBOW.length, x = ((u % n) + n) % n, i = Math.floor(x);
  return mix(RAINBOW[i], RAINBOW[(i + 1) % n], x - i);
}

/** A wobbly lava lamp blob with a sleepy smile, size r, colour drifting with u. */
export function drawLavaBlob(ctx, x, y, r, t, u, id = 0) {
  const c = rainbow(u);
  const pts = 20;
  const path = () => {
    ctx.beginPath();
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * TAU;
      const rr = r * (1 + 0.08 * Math.sin(a * 3 + t * 2 + id) + 0.05 * Math.sin(a * 2 - t * 1.3));
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 1.08;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  path();
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.1);
  g.addColorStop(0, mix(c, '#ffffff', 0.6));
  g.addColorStop(0.6, c);
  g.addColorStop(1, shade(c, 0.2));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, c, 1.6);
  gloss(ctx, x - r * 0.35, y - r * 0.4, r * 0.7, 0.6);
  eyes(ctx, x, y - r * 0.1, r * 0.13, r * 0.09, t + id);
  smile(ctx, x, y + r * 0.22, r * 0.12, false);
}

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
  let landed = []; // little gumdrop flags planted on the ground (Saucer Landing)
  let farmerAction = 0;
  let hitTime = 0;
  const trails = new Map(); // shot id -> recent points (rainbow trails)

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
    reset() { fx.length = 0; shake = 0; hitTime = 0; trails.clear(); landed = []; },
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
        case 'split': fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.4, color: rainbow(e.x * 0.01), r: 34 }); break;
        case 'merge': fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.5, color: '#ffffff', r: 40 }); confetti(e.x, e.y, 10, RAINBOW, 90); break;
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
        case 'dive': fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.3, color: '#ffffff', r: 26 }); break;
        case 'land':
          landed.push({ x: e.x, t: 0 });
          confetti(e.x, R.GROUND - 10, 18, [CANDY.lemon, CANDY.mint, CANDY.bubblegum, ...SPRINKLES.slice(0, 3)], 200);
          text(e.x, R.GROUND - 60, e.landed >= e.goal ? 'Landed! 🎉' : `Landed! ${e.landed}/${e.goal}`, CANDY.lemon, 22);
          break;
        case 'saucerBonk': flash[e.id] = 0.0001; confetti(e.x, e.y, 8, [CANDY.cream, CANDY.lemon], 100); text(e.x, e.y - 18, 'Bonk!', CANDY.cream, 18); break;
        case 'farmerDizzy': confetti(e.x, R.GROUND - 40, 12, BEAN_COLORS, 140); text(e.x, R.GROUND - 80, 'Sticky!', CANDY.bubblegum, 22); break;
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
    /** Screen point → world y (for tapping a saucer). */
    toWorldY(py) { return (py - view.oy) / view.k; },

    draw(ctx, s, W, H, now) {
      const t = now / 1000;
      // Fit the world, leaving room for the HUD at the top.
      const top = 74;
      const k = Math.min(W / s.W, (H - top) / R.WORLD_H);
      view.k = k;
      view.ox = (W - s.W * k) / 2;
      view.oy = H - R.WORLD_H * k - 6;
      if (s.level.trippy) trippySky(ctx, W, H, t, view, s); else sky(ctx, W, H, t, view);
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
      const L = s.level;
      if (L.mandala) petals(ctx, s, t);
      if (L.lava) {
        // The lowest the blobs go: a wavy line of light.
        ctx.strokeStyle = rgba('#ffffff', 0.25);
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 10]);
        ctx.beginPath();
        for (let x = 0; x <= s.W; x += 20) ctx.lineTo(x, s.fleet.floor + Math.sin(x * 0.02 + t) * 4);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (L.mirror) {
        // The mirror line, shimmering, and a ghostly echo of everything on the far side.
        const g = ctx.createLinearGradient(0, 0, 0, R.GROUND);
        g.addColorStop(0, rgba(rainbow(t * 0.3), 0));
        g.addColorStop(0.5, rgba(rainbow(t * 0.3 + 2), 0.5));
        g.addColorStop(1, rgba(rainbow(t * 0.3 + 4), 0));
        ctx.strokeStyle = g;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(s.W / 2, 0); ctx.lineTo(s.W / 2, R.GROUND); ctx.stroke();
        ctx.save();
        ctx.globalAlpha = 0.2;
        for (const sc of s.saucers) {
          if (!sc.alive) continue;
          const p = R.saucerAt(s, sc);
          drawSaucer(ctx, s.W - p.x, p.y, R.SAUCER_R, sc.kind, t, s.fleet.frame ^ 1);
        }
        farmer(ctx, { ...s.farmer, x: s.W - s.farmer.x, moving: -(s.farmer.moving || 0) }, t, 0, s);
        ctx.restore();
      }
      for (const sc of s.saucers) {
        if (!sc.alive) continue;
        const p = R.saucerAt(s, sc);
        const bob = Math.sin(t * 3 + sc.col * 0.7 + sc.row) * 1.5;
        const fl = flash[sc.id];
        const r = R.saucerR(s, sc);
        if (sc.dive) {
          // A diving saucer: tipped the way it's going, with a sparkly trail; yours glows.
          const mine = sc.id === s.ctrl;
          ctx.fillStyle = rgba(CANDY.lemon, mine ? 0.35 + 0.12 * Math.sin(t * 8) : 0.15);
          ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.6, 0, TAU); ctx.fill();
          for (let k = 1; k <= 4; k++) sparkle(ctx, p.x - sc.vx * 0.03 * k, p.y - k * 13, 5 - k, t * 6 + k, k % 2 ? '#ffffff' : CANDY.lemon);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.max(-0.4, Math.min(0.4, sc.vx / 700)));
          drawSaucer(ctx, 0, 0, r, sc.kind, t, s.fleet.frame, { hit: fl ? 1 - fl * 2 : 0 });
          ctx.restore();
          if (mine) {
            ctx.strokeStyle = rgba('#ffffff', 0.9); ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.45, 0, TAU); ctx.stroke();
          }
          continue;
        }
        if (sc.free) { drawLavaBlob(ctx, p.x, p.y, r, t, t * 0.25 + sc.id * 0.9, sc.id); continue; }
        if (L.trippy) {
          // A soft glow, drifting through the rainbow.
          ctx.fillStyle = rgba(rainbow(t * 0.4 + sc.id * 0.37), 0.28);
          ctx.beginPath(); ctx.arc(p.x, p.y + bob, r * 1.45, 0, TAU); ctx.fill();
        }
        drawSaucer(ctx, p.x, p.y + bob, r, sc.kind, t, s.fleet.frame, { hit: fl ? 1 - fl * 2 : 0, hurt: sc.max === 2 && sc.hp < 2 });
        if (L.land && sc.dizzy > 0) {
          // Dizzy: little stars spinning round it.
          for (let k = 0; k < 3; k++) { const a = t * 5 + (k * TAU) / 3; sparkle(ctx, p.x + Math.cos(a) * r, p.y - r * 0.8 + Math.sin(a) * 5, 4, t * 4 + k, CANDY.lemon); }
        } else if (L.land && R.canDive(s, sc)) {
          // Ready to dive: a soft twinkle underneath.
          ctx.fillStyle = rgba('#ffffff', 0.18 + 0.12 * Math.sin(t * 4 + sc.id));
          ctx.beginPath(); ctx.arc(p.x, p.y + r * 0.9, r * 0.5, 0, TAU); ctx.fill();
        }
      }
      // Gumdrop flags where saucers landed.
      if (L.land) for (const g of landed) {
        const fy = R.GROUND - 4;
        ctx.strokeStyle = shade(CANDY.cream, -0.35); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(g.x, fy); ctx.lineTo(g.x, fy - 30); ctx.stroke();
        ctx.fillStyle = CANDY.bubblegum;
        ctx.beginPath(); ctx.moveTo(g.x, fy - 30); ctx.lineTo(g.x + 16, fy - 25 + Math.sin(t * 4 + g.x) * 2); ctx.lineTo(g.x, fy - 19); ctx.closePath(); ctx.fill();
        ball(ctx, g.x, fy - 2, 6, CANDY.mint, { line: 1.2 });
      }
      if (s.mother) drawMother(ctx, s.mother.x, s.mother.y, 1, t);
      // Jelly beans and sprinkle shots.
      for (const b of s.bombs) bean(ctx, b.x, b.y, t, b.spin);
      if (L.trippy) {
        // Rainbow trails behind the shots.
        for (const sh of s.shots) {
          const tr = trails.get(sh.id) ?? [];
          tr.push({ x: sh.x, y: sh.y });
          if (tr.length > 18) tr.shift();
          trails.set(sh.id, tr);
        }
        for (const id of trails.keys()) if (!s.shots.some((sh) => sh.id === id)) trails.delete(id);
        ctx.lineCap = 'round';
        for (const [id, tr] of trails) {
          for (let i = 1; i < tr.length; i++) {
            ctx.strokeStyle = rgba(rainbow(i * 0.45 + id), (i / tr.length) * 0.8);
            ctx.lineWidth = 2 + (i / tr.length) * 5;
            ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
          }
        }
      }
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

/** A dreamy sky: slowly shifting rainbow colours, rings rolling out, and a swirly lollipop sun turning. */
function trippySky(ctx, W, H, t, view, s) {
  const u = t * 0.08;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, shade(rainbow(u + 5), 0.45));
  g.addColorStop(0.5, rainbow(u + 6));
  g.addColorStop(1, mix(rainbow(u + 1), '#ffffff', 0.4));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Soft rings rolling out from the middle of the sky.
  const cx = view.ox + (s.W / 2) * view.k, cy = view.oy + 250 * view.k;
  const far = Math.hypot(W, H);
  for (let i = 0; i < 9; i++) {
    const k = ((t * 0.05 + i / 9) % 1);
    ctx.strokeStyle = rgba(rainbow(u * 3 + i), 0.12 * (1 - k));
    ctx.lineWidth = 30 * view.k;
    ctx.beginPath(); ctx.arc(cx, cy, k * far * 0.7, 0, TAU); ctx.stroke();
  }
  for (let i = 0; i < 50; i++) sparkle(ctx, hash(i, 3) * W, hash(i, 7) * H * 0.55, 1.5 + hash(i, 11) * 2.5, t * (1 + hash(i, 5)) + i, '#ffffff');
  // A swirly lollipop sun, top-left, slowly turning.
  const mx = Math.max(70, view.ox + 70), my = 110, mr = 40;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(t * 0.4);
  ball(ctx, 0, 0, mr, CANDY.cream, { glossy: false, line: 1.5 });
  for (let arm = 0; arm < 4; arm++) {
    ctx.strokeStyle = RAINBOW[(arm * 2) % RAINBOW.length];
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let k = 0; k <= 30; k++) { const a = arm * (TAU / 4) + k * 0.2, r = (k / 30) * mr * 0.92; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.stroke();
  }
  ctx.restore();
  gloss(ctx, mx - 12, my - 14, 22, 0.5);
  // Wavy candy hills.
  const base = view.oy + R.GROUND * view.k;
  for (const [amp, off, c] of [[30, t * 0.3, rainbow(u + 2)], [18, 2 - t * 0.2, rainbow(u + 4)]]) {
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, base - 34 - amp + Math.sin(x * 0.006 + off) * amp + Math.sin(x * 0.017 + off) * amp * 0.3);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fillStyle = mix(c, CANDY.grape, 0.3); ctx.fill();
  }
  ctx.fillStyle = EARTH.grass;
  ctx.fillRect(0, base, W, H - base);
}

/** A mandala's petals behind its rings, turning with them. */
function petals(ctx, s, t) {
  const M = s.level.mandala;
  M.rings.forEach((ring, i) => {
    const r = R.ringRadius(s, i), n = ring[0];
    ctx.strokeStyle = rgba('#ffffff', 0.18);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.fleet.x, s.fleet.y, r, 0, TAU); ctx.stroke();
    for (let k = 0; k < n; k++) {
      const a = s.fleet.spin[i] + (k / n) * TAU + Math.PI / n;
      ctx.save();
      ctx.translate(s.fleet.x + Math.cos(a) * r * 0.75, s.fleet.y + Math.sin(a) * r * 0.75);
      ctx.rotate(a);
      ctx.fillStyle = rgba(rainbow(t * 0.3 + i * 2 + k * 0.5), 0.22);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.32, r * 0.1, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  });
  ball(ctx, s.fleet.x, s.fleet.y, 14, rainbow(t * 0.3), { line: 1.2 });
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

