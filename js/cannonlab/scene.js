// Candy Cannons: drawing (side-on). The island is a slice of layer cake under
// candy grass, so craters show the layers; rock candy is pink crystal; the sea
// is see-through so you can watch reefs grow from the floor.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as R from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, rrect, sparkle, hash, shadow, sprinkle, sunlight } from '../art/kit.js';
import { drawGalleon } from '../art/disasters3.js';
import { drawFarmer } from '../art/characters.js';
import { CROPS, drawCrop } from '../art/crops.js';
import { SEA as SEA_COL } from '../art/sea.js';

const TAU = Math.PI * 2;
const SHIP_SCALE = 1.2;
const VIEW_H = 560; // world height that always fits on screen (the rest is sky)
const DOCK = 84;    // screen px kept clear at the bottom for the ammo dock
const FLOOR_Y = 40; // the lowest world y that must show above the dock

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** The cake layers inside the island, bottom up: [top of layer, colour]. */
const LAYERS = [
  [R.SEA - 10, CANDY.chocolate],
  [R.SEA + 40, CANDY.vanilla],
  [R.SEA + 70, CANDY.strawberry],
  [R.SEA + 108, CANDY.cookie],
  [R.SEA + 140, CANDY.cream],
  [R.SEA + 178, CANDY.chocolate],
  [R.SEA + 210, CANDY.bubblegum],
  [R.SEA + 260, CANDY.vanilla],
  [R.SEA + 400, CANDY.cookie],
];
const GRASS = EARTH.grass;
const GLOOM = mix(EARTH.stone, CANDY.licorice, 0.35);
const SAND = CANDY.peanut;
const CRYSTAL = CANDY.bubblegum;

/** The look of each shot in the air. */
const SHOT_LOOK = {
  gumball: { r: 9, color: CANDY.strawberry },
  jawbreaker: { r: 10, color: CANDY.grape },
  sprinkle: { r: 9, color: CANDY.cream },
  jelly: { r: 10, color: CANDY.lime },
  rock: { r: 10, color: CRYSTAL },
  mine: { r: 9, color: CANDY.tangerine },
  pirate: { r: 9, color: CANDY.cherry },
  bit: { r: 4.5, color: CANDY.lemon },
};

/** A shot's look, drawn at (0, 0) at radius r (the HUD's ammo buttons use it too). */
export function drawAmmo(ctx, kind, x, y, r, t = 0) {
  const look = SHOT_LOOK[kind];
  const line = Math.max(0.8, r * 0.16);
  if (kind === 'jawbreaker') {
    ball(ctx, x, y, r, look.color, { line });
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
    for (const [k, c] of [[0.72, CANDY.sky], [0.46, CANDY.lemon], [0.22, CANDY.cherry]]) {
      ctx.beginPath(); ctx.arc(x + r * 0.35, y + r * 0.35, r * (k + 0.35), 0, TAU);
      ctx.strokeStyle = rgba(c, 0.75); ctx.lineWidth = r * 0.16; ctx.stroke();
    }
    ctx.restore();
    ball(ctx, x - r * 0.3, y - r * 0.35, r * 0.18, '#ffffff', { glossy: false, line: 0 });
  } else if (kind === 'sprinkle') {
    ball(ctx, x, y, r, look.color, { line });
    for (let i = 0; i < 7; i++) {
      const a = i * 2.3 + t * 2, d = r * (0.25 + (i % 3) * 0.22);
      sprinkle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.42, a * 1.7, SPRINKLES[i % 5]);
    }
  } else if (kind === 'jelly') {
    const sq = Math.sin(t * 9) * 0.08;
    oval(ctx, x, y, r * (1 + sq), r * (1 - sq), look.color, { line });
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(x + r * 0.2, y + r * 0.25, r * 0.22, 0, TAU); ctx.fill();
  } else if (kind === 'rock') {
    crystalCluster(ctx, x, y, r);
  } else if (kind === 'mine') {
    ball(ctx, x, y, r, look.color, { line });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + t;
      ball(ctx, x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, r * 0.24, i % 2 ? CANDY.cherry : CANDY.lemon, { glossy: false, line: line * 0.6 });
    }
  } else if (kind === 'pirate') {
    ball(ctx, x, y, r, look.color, { line });
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 5);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = r * 0.22;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 0.9); ctx.stroke();
    ctx.restore();
  } else if (kind === 'bit') {
    sprinkle(ctx, x, y, r * 2.2, t * 8, SPRINKLES[Math.floor(Math.abs(x)) % 5]);
  } else {
    ball(ctx, x, y, r, look.color, { line });
    ball(ctx, x + r * 0.25, y + r * 0.2, r * 0.18, '#ffffff', { glossy: false, line: 0 });
  }
}

function crystalCluster(ctx, x, y, r) {
  const shards = [[-0.5, 0.15, 0.55, -0.35], [0.45, 0.2, 0.5, 0.4], [0, 0.3, 0.75, 0]];
  for (const [dx, dy, len, a] of shards) {
    ctx.save();
    ctx.translate(x + dx * r, y + dy * r);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -len * r * 1.5);
    ctx.lineTo(r * 0.32, -len * r * 0.6);
    ctx.lineTo(r * 0.28, r * 0.3);
    ctx.lineTo(-r * 0.28, r * 0.3);
    ctx.lineTo(-r * 0.32, -len * r * 0.6);
    ctx.closePath();
    const g = ctx.createLinearGradient(-r * 0.3, -len * r, r * 0.3, 0);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, CRYSTAL);
    g.addColorStop(1, CANDY.grape);
    ctx.fillStyle = g;
    ctx.fill();
    outline(ctx, CANDY.grape, Math.max(0.8, r * 0.1));
    ctx.restore();
  }
}

// ---- The scene -----------------------------------------------------------------------------

export function createScene() {
  const fx = [];            // particles
  const pops = [];          // floating words
  const flung = [];         // crops flying through the air
  let shake = 0;
  let shipHit = 0, shipFire = 0, farmerHit = 0;
  const clouds = Array.from({ length: 6 }, (_, i) => ({ x: hash(i, 3) * R.WORLD_W * 1.2, y: 0.62 + hash(i, 7) * 0.25, s: 0.7 + hash(i, 9) * 0.7 }));

  const S = {
    drag: null,            // { x0, y0, x1, y1 } while aiming by dragging
    view: { k: 1, ox: 0, base: 0 },
    dock: DOCK,            // screen px the page keeps clear at the bottom (it measures its dock)

    reset() {
      fx.length = 0; pops.length = 0; flung.length = 0;
      shake = 0; shipHit = 0; shipFire = 0; farmerHit = 0;
    },

    /** Fit the world to the screen: all of it across, the sky as tall as it needs. */
    layout(W, H) {
      const k = Math.min(W / R.WORLD_W, H / VIEW_H);
      const ox = (W - R.WORLD_W * k) / 2;
      // The sea floor sits just above the ammo dock, so you can watch reefs grow.
      const base = H - S.dock + FLOOR_Y * k;
      S.view = { k, ox, base, W, H };
      return S.view;
    },

    onEvent(e, s) {
      const k = S.view.k || 1;
      if (e.type === 'boom') {
        shake = Math.min(18, shake + e.r * 0.3);
        burst(e.x, e.y, e.r, e.who === 'pirate' ? [CANDY.cherry, '#ffffff', CANDY.bubblegum] : SPRINKLES, 18 + e.r * 0.4);
        dust(e.x, e.y, e.r);
        chunks(s, e.x, e.y, e.r);
        fx.push({ type: 'ring', x: e.x, y: e.y, r: e.r, age: 0, life: 0.45 });
        if (e.kind === 'mine') pop(e.x, e.y + 60, 'POP!', CANDY.tangerine);
      } else if (e.type === 'splash') {
        splash(e.x, e.who === 'pirate' ? 0.8 : 1);
        pop(e.x, R.SEA + 40, 'crystal!', CANDY.grape, 0.8);
      } else if (e.type === 'crystal') {
        for (let i = 0; i < 16; i++) fx.push({ type: 'glint', x: e.x + (Math.random() - 0.5) * 90, y: e.y + Math.random() * 70, age: -Math.random() * 0.3, life: 0.9 });
        splash(e.x, 0.6);
        pop(e.x, e.y + 70, 'Rock candy!', CANDY.grape);
      } else if (e.type === 'skip' || e.type === 'bounce') {
        if (e.type === 'skip') splash(e.x, 0.35);
        pop(e.x, e.y + 30, 'boing!', CANDY.lime, 0.7);
      } else if (e.type === 'burst') {
        pop(e.x, e.y + 40, 'sprinkles!', CANDY.strawberry, 0.8);
      } else if (e.type === 'mine') {
        splash(e.x, 0.4);
        pop(e.x, R.SEA + 40, 'mine set', CANDY.tangerine, 0.8);
      } else if (e.type === 'shipHit') {
        shipHit = 1;
        pop(e.x, e.y + 50, `-${e.dmg}`, CANDY.cherry, 1.2);
        for (let i = 0; i < 8; i++) fx.push({ type: 'plank', x: e.x, y: e.y, vx: (Math.random() - 0.3) * 260, vy: 180 + Math.random() * 220, a: Math.random() * TAU, va: (Math.random() - 0.5) * 12, age: 0, life: 1.4 });
      } else if (e.type === 'farmerHit') {
        farmerHit = 1;
        const fy = R.groundAt(s, s.farmer.x);
        pop(s.farmer.x, fy + 90, e.dmg >= 15 ? 'OOF!' : 'oof', CANDY.tangerine);
      } else if (e.type === 'fling') {
        flung.push({ kind: e.crop, x: e.x, y: e.y, vx: e.dir * (120 + Math.random() * 120), vy: 320 + Math.random() * 160, a: 0, va: e.dir * (6 + Math.random() * 6), age: 0 });
      } else if (e.type === 'fire') {
        if (e.who === 'pirate') shipFire = 1;
        for (let i = 0; i < 6; i++) fx.push({ type: 'smoke', x: e.x, y: e.y, vx: (e.who === 'pirate' ? -1 : 1) * (30 + Math.random() * 60), vy: 20 + Math.random() * 40, age: 0, life: 0.9 + Math.random() * 0.4, c: e.who === 'pirate' ? CANDY.bubblegum : '#ffffff' });
      } else if (e.type === 'repair') {
        pop(s.ship.x, R.shipY(s) + 150 * R.shipSize(s), `+${Math.round(e.hp)} patched`, CANDY.lime, 0.9);
      } else if (e.type === 'pushed') {
        splash(s.ship.x - R.BOW * R.shipSize(s), 0.5);
        pop(s.ship.x, R.shipY(s) + 120 * R.shipSize(s), 'bump!', CANDY.sky, 0.9);
      } else if (e.type === 'aground') {
        pop(s.ship.x - 60, R.SEA + 230, 'Blocked!', CANDY.grape, 1.1);
      } else if (e.type === 'win' && e.why === 'sunk') {
        for (let i = 0; i < 40; i++) fx.push({ type: 'confetti', x: s.ship.x + (Math.random() - 0.5) * 200, y: R.SEA + 60 + Math.random() * 120, vx: (Math.random() - 0.5) * 200, vy: 200 + Math.random() * 260, a: Math.random() * TAU, age: 0, life: 2.2, c: SPRINKLES[i % SPRINKLES.length] });
      }
      void k;
    },

    update(dt) {
      shake = Math.max(0, shake - dt * 40);
      shipHit = Math.max(0, shipHit - dt * 1.6);
      shipFire = Math.max(0, shipFire - dt * 2);
      farmerHit = Math.max(0, farmerHit - dt * 1.5);
      for (const p of fx) {
        p.age += dt;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.type === 'spark' || p.type === 'chunk' || p.type === 'drop' || p.type === 'plank' || p.type === 'confetti') p.vy -= (p.type === 'confetti' ? 220 : 520) * dt;
        if (p.type === 'smoke' || p.type === 'dust') { p.vx *= 0.96; p.vy *= 0.96; }
        if (p.va) p.a += p.va * dt;
      }
      for (let i = fx.length - 1; i >= 0; i--) if (fx[i].age > fx[i].life) fx.splice(i, 1);
      for (const p of pops) p.age += dt;
      for (let i = pops.length - 1; i >= 0; i--) if (pops[i].age > 1.3) pops.splice(i, 1);
      for (const c of flung) { c.age += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy -= 520 * dt; c.a += c.va * dt; }
      for (let i = flung.length - 1; i >= 0; i--) if (flung[i].y < -50) flung.splice(i, 1);
      for (const c of clouds) c.x = (c.x + dt * 6) % (R.WORLD_W * 1.2);
    },

    draw(ctx, s, W, H, now) {
      const t = now / 1000;
      const v = S.layout(W, H);
      const { k } = v;
      const X = (x) => v.ox + x * k;
      const Y = (y) => v.base - y * k;
      ctx.save();
      if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake * k * 1.4, (Math.random() - 0.5) * shake * k * 1.4);
      sky(ctx, W, H, Y(R.SEA), t, X, Y, k, s.wind, !!s.level.night);
      seaBack(ctx, W, H, Y(R.SEA));
      ground(ctx, s, W, H, X, Y, k, t);
      for (const m of s.mines) drawAmmo(ctx, 'mine', X(m.x), Y(R.SEA + 3 + Math.sin(t * 2 + m.x) * 2), 9 * k, t);
      ship(ctx, s, X, Y, k, t);
      seaFront(ctx, W, H, Y(R.SEA), k, t, v.ox);
      if (s.level.night) dusk(ctx, W, H);
      if (s.level.fog) fog(ctx, s, X, Y, k, t);
      crops(ctx, s, X, Y, k, t);
      windFlag(ctx, s, X, Y, k, t);
      cannonAndFarmer(ctx, s, X, Y, k, t);
      if (s.phase === 'aim') aimGuide(ctx, s, X, Y, k, t);
      for (const shot of s.shots) {
        for (let i = 0; i < shot.trail.length; i++) {
          const p = shot.trail[i];
          ctx.globalAlpha = (i / shot.trail.length) * 0.45;
          ball(ctx, X(p.x), Y(p.y), (2 + i * 0.35) * k, shot.who === 'pirate' ? CANDY.bubblegum : '#ffffff', { glossy: false, line: 0 });
        }
        ctx.globalAlpha = 1;
        drawAmmo(ctx, shot.kind, X(shot.x), Y(shot.y), SHOT_LOOK[shot.kind].r * k * 1.15, t + shot.id);
      }
      for (const c of flung) {
        ctx.save();
        ctx.translate(X(c.x), Y(c.y));
        ctx.rotate(c.a);
        drawCrop(ctx, CROPS[c.kind], 0, 0, 0.9 * k, 1, t);
        ctx.restore();
      }
      particles(ctx, X, Y, k);
      for (const p of pops) {
        const a = Math.min(1, 3 - p.age * 2.3);
        ctx.globalAlpha = Math.max(0, a);
        ctx.font = `800 ${Math.round(22 * k * p.size + 6)}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 5 * k + 1;
        ctx.strokeStyle = '#ffffff';
        const y = Y(p.y + p.age * 50);
        ctx.strokeText(p.text, X(p.x), y);
        ctx.fillStyle = shade(p.color, 0.15);
        ctx.fillText(p.text, X(p.x), y);
      }
      ctx.globalAlpha = 1;
      sunlight(ctx, W, H);
      ctx.restore();
    },
  };

  function pop(x, y, text, color, size = 1) { pops.push({ x, y, text, color, size, age: 0 }); }
  function burst(x, y, r, colors, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI, sp = 140 + Math.random() * (r * 9);
      fx.push({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 1.1, a: Math.random() * TAU, va: (Math.random() - 0.5) * 20, age: 0, life: 0.9 + Math.random() * 0.6, c: colors[i % colors.length] });
    }
  }
  function dust(x, y, r) {
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI;
      fx.push({ type: 'dust', x: x + Math.cos(a) * r * 0.4, y: y + Math.sin(a) * r * 0.3, vx: Math.cos(a) * (40 + Math.random() * 70), vy: 30 + Math.random() * 70, age: 0, life: 0.9 + Math.random() * 0.5, r: r * (0.3 + Math.random() * 0.3) });
    }
  }
  function chunks(s, x, y, r) {
    // Bits of whatever was blasted: cake, grass, rock candy.
    const i = Math.max(0, Math.min(R.COLS - 1, Math.floor(x / R.COL)));
    const colors = s.crystal[i] > 2 ? [CRYSTAL, '#ffffff', CANDY.grape] : y > R.SEA ? [layerAt(y - 10), layerAt(y - 30), GRASS] : [SAND];
    for (let n = 0; n < 10; n++) {
      const a = 0.2 + Math.random() * (Math.PI - 0.4), sp = 160 + Math.random() * 260;
      fx.push({ type: 'chunk', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, a: Math.random() * TAU, va: (Math.random() - 0.5) * 14, age: 0, life: 1.4, c: colors[n % colors.length], r: 3 + Math.random() * (r * 0.12) });
    }
  }
  function splash(x, size) {
    for (let i = 0; i < 14 * size; i++) {
      const a = Math.PI * (0.3 + Math.random() * 0.4), sp = (180 + Math.random() * 220) * size;
      fx.push({ type: 'drop', x: x + (Math.random() - 0.5) * 20, y: R.SEA, vx: Math.cos(a) * sp * 0.6, vy: Math.sin(a) * sp, age: 0, life: 1.2, c: i % 3 ? CANDY.sky : '#ffffff' });
    }
    fx.push({ type: 'ripple', x, y: R.SEA, age: 0, life: 0.8, r: 40 * size });
  }

  function particles(ctx, X, Y, k) {
    for (const p of fx) {
      if (p.age < 0) continue;
      const q = p.age / p.life;
      ctx.globalAlpha = Math.max(0, 1 - q * q);
      if (p.type === 'spark') sprinkle(ctx, X(p.x), Y(p.y), 9 * k, p.a, p.c);
      else if (p.type === 'confetti') sprinkle(ctx, X(p.x), Y(p.y), 11 * k, p.a, p.c);
      else if (p.type === 'chunk') {
        ctx.save(); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(p.a);
        rrect(ctx, -p.r * k, -p.r * k * 0.8, p.r * 2 * k, p.r * 1.6 * k, p.r * 0.4 * k);
        ctx.fillStyle = p.c; ctx.fill(); outline(ctx, p.c, 1);
        ctx.restore();
      } else if (p.type === 'plank') {
        ctx.save(); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(p.a);
        rrect(ctx, -9 * k, -2.5 * k, 18 * k, 5 * k, 2 * k);
        ctx.fillStyle = CANDY.chocolate; ctx.fill(); outline(ctx, CANDY.chocolate, 1);
        ctx.restore();
      } else if (p.type === 'dust') {
        ctx.globalAlpha *= 0.7;
        ball(ctx, X(p.x), Y(p.y), p.r * k * (0.6 + q * 0.8), CANDY.cream, { glossy: false, line: 0 });
      } else if (p.type === 'smoke') {
        ctx.globalAlpha *= 0.75;
        ball(ctx, X(p.x), Y(p.y), (8 + q * 18) * k, p.c, { glossy: false, line: 0 });
      } else if (p.type === 'drop') {
        ball(ctx, X(p.x), Y(p.y), 3.5 * k, p.c, { glossy: false, line: 0 });
      } else if (p.type === 'ring') {
        ctx.beginPath();
        ctx.arc(X(p.x), Y(p.y), p.r * k * (0.4 + q * 1.1), 0, TAU);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (1 - q) * 10 * k;
        ctx.stroke();
        if (q < 0.35) {
          ctx.globalAlpha = (0.35 - q) * 2;
          ball(ctx, X(p.x), Y(p.y), p.r * k * (0.5 + q), CANDY.vanilla, { glossy: false, line: 0 });
        }
      } else if (p.type === 'ripple') {
        ctx.beginPath();
        ctx.ellipse(X(p.x), Y(p.y), p.r * k * (0.3 + q), p.r * k * 0.18 * (0.3 + q), 0, 0, TAU);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5 * k;
        ctx.stroke();
      } else if (p.type === 'glint') {
        sparkle(ctx, X(p.x), Y(p.y + q * 30), 10 * k, q * Math.PI);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---- Backdrop ----

  function sky(ctx, W, H, seaY, t, X, Y, k, wind, night = false) {
    const g = ctx.createLinearGradient(0, 0, 0, seaY);
    if (night) {
      g.addColorStop(0, mix(CANDY.blueberry, CANDY.licorice, 0.55));
      g.addColorStop(0.7, mix(CANDY.blueberry, CANDY.grape, 0.4));
      g.addColorStop(1, mix(CANDY.grape, CANDY.bubblegum, 0.35));
    } else {
      g.addColorStop(0, mix(CANDY.sky, CANDY.blueberry, 0.25));
      g.addColorStop(0.6, mix(CANDY.sky, '#ffffff', 0.35));
      g.addColorStop(1, mix(CANDY.vanilla, CANDY.bubblegum, 0.3));
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, seaY + 2);
    if (night) {
      // Twinkly stars and a friendly moon, top left.
      for (let i = 0; i < 60; i++) {
        const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
        ctx.fillStyle = rgba(CANDY.cream, 0.4 + tw * 0.5);
        ctx.beginPath();
        ctx.arc(hash(i, 61) * W, hash(i, 62) * seaY * 0.85, (1 + hash(i, 63) * 1.6) * k, 0, TAU);
        ctx.fill();
      }
      const mx = X(430), my = Math.max(90 * k, Y(R.SEA + 470));
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, 130 * k);
      mg.addColorStop(0, rgba(CANDY.cream, 0.5));
      mg.addColorStop(1, rgba(CANDY.cream, 0));
      ctx.fillStyle = mg;
      ctx.fillRect(mx - 130 * k, my - 130 * k, 260 * k, 260 * k);
      ball(ctx, mx, my, 38 * k, CANDY.cream, { line: 0 });
      ball(ctx, mx - 10 * k, my + 6 * k, 7 * k, mix(CANDY.cream, CANDY.vanilla, 0.6), { glossy: false, line: 0 });
      ball(ctx, mx + 12 * k, my - 10 * k, 5 * k, mix(CANDY.cream, CANDY.vanilla, 0.6), { glossy: false, line: 0 });
      return;
    }
    // The sun, top left.
    const sx = X(430), sy = Math.max(90 * k, Y(R.SEA + 470));
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 160 * k);
    sg.addColorStop(0, rgba(CANDY.cream, 0.95));
    sg.addColorStop(0.3, rgba(CANDY.vanilla, 0.6));
    sg.addColorStop(1, rgba(CANDY.vanilla, 0));
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 160 * k, sy - 160 * k, 320 * k, 320 * k);
    ball(ctx, sx, sy, 42 * k, CANDY.lemon, { line: 0 });
    // Clouds, drifting with the wind.
    for (const c of clouds) {
      const cx = X(((c.x + t * wind * 14) % (R.WORLD_W * 1.2) + R.WORLD_W * 1.2) % (R.WORLD_W * 1.2) - R.WORLD_W * 0.1);
      const cy = seaY * (1 - c.y) + 30 * k;
      cloud(ctx, cx, cy, c.s * k);
    }
    // Far islands on the horizon.
    ctx.fillStyle = rgba(mix(CANDY.mint, CANDY.sky, 0.5), 0.7);
    for (const [x, w, h] of [[900, 160, 26], [1180, 220, 40], [1480, 120, 20]]) {
      ctx.beginPath();
      ctx.ellipse(X(x), seaY, w * k / 2, h * k, 0, Math.PI, TAU);
      ctx.fill();
    }
  }

  // Night: a soft blue wash over everything, so the moon and stars stay bright.
  function dusk(ctx, W, H) {
    ctx.fillStyle = rgba(mix(CANDY.blueberry, CANDY.licorice, 0.4), 0.28);
    ctx.fillRect(0, 0, W, H);
  }

  // Fog over the pirates' half of the sea. The ship still shows, faintly.
  function fog(ctx, s, X, Y, k, t) {
    ctx.save();
    for (let i = 0; i < 14; i++) {
      const x = 950 + ((hash(i, 71) * 900 + t * 10 * (0.6 + hash(i, 72))) % 900);
      const y = R.SEA + 30 + hash(i, 73) * 300;
      const r = (110 + hash(i, 74) * 90) * k;
      const g = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r);
      g.addColorStop(0, rgba(CANDY.cream, 0.55));
      g.addColorStop(1, rgba(CANDY.cream, 0));
      ctx.fillStyle = g;
      ctx.fillRect(X(x) - r, Y(y) - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  function cloud(ctx, x, y, s) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    for (const [dx, dy, r] of [[-38, 6, 22], [-12, -8, 30], [20, -2, 26], [44, 8, 18], [4, 10, 24]]) {
      ball(ctx, x + dx * s, y + dy * s, r * s, '#ffffff', { glossy: false, line: 0 });
    }
    ctx.restore();
  }

  function seaBack(ctx, W, H, seaY) {
    const g = ctx.createLinearGradient(0, seaY, 0, H);
    g.addColorStop(0, SEA_COL.mid);
    g.addColorStop(1, SEA_COL.deep);
    ctx.fillStyle = g;
    ctx.fillRect(0, seaY, W, H - seaY);
  }

  function seaFront(ctx, W, H, seaY, k, t, ox) {
    // See-through water over the sea floor, the reefs and the hull's bottom.
    const g = ctx.createLinearGradient(0, seaY, 0, H);
    g.addColorStop(0, rgba(SEA_COL.shallow, 0.42));
    g.addColorStop(1, rgba(SEA_COL.deep, 0.65));
    ctx.fillStyle = g;
    ctx.fillRect(0, seaY, W, H - seaY);
    // Light ripples on the surface.
    ctx.strokeStyle = rgba('#ffffff', 0.7);
    ctx.lineWidth = 2.5 * k;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 6) {
      const y = seaY + Math.sin(x / (34 * k) + t * 1.8) * 2.2 * k;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = rgba('#ffffff', 0.35);
    for (let i = 0; i < 24; i++) {
      const x = ((hash(i, 2) * W + t * 12 * (hash(i, 5) - 0.5)) % W + W) % W;
      const y = seaY + 14 * k + hash(i, 4) * (H - seaY) * 0.6;
      ctx.fillRect(x, y, (10 + hash(i, 6) * 16) * k, 2 * k);
    }
    void ox;
  }

  // ---- Ground ----

  function layerAt(y) {
    for (const [top, c] of LAYERS) if (y < top) return c;
    return LAYERS[LAYERS.length - 1][1];
  }

  function ground(ctx, s, W, H, X, Y, k, t) {
    const n = R.COLS;
    // Screen columns past the world's ends copy its edge.
    const left = Math.min(0, X(0)), right = Math.max(W, X(R.WORLD_W));
    const landPath = () => {
      ctx.beginPath();
      ctx.moveTo(left, H + 5);
      ctx.lineTo(left, Y(s.land[0]));
      for (let i = 0; i < n; i++) ctx.lineTo(X(i * R.COL + R.COL / 2), Y(s.land[i]));
      ctx.lineTo(right, Y(s.land[n - 1]));
      ctx.lineTo(right, H + 5);
      ctx.closePath();
    };
    // Cake layers, clipped to the land.
    ctx.save();
    landPath();
    ctx.clip();
    ctx.fillStyle = SAND;
    ctx.fillRect(0, 0, W, H);
    let below = -100;
    for (const [top, c] of LAYERS) {
      ctx.beginPath();
      ctx.moveTo(left, Y(below));
      for (let x = 0; x <= R.WORLD_W; x += 20) ctx.lineTo(X(x), Y(top + Math.sin(x / 60 + top) * 4));
      ctx.lineTo(right, Y(top));
      ctx.lineTo(right, Y(below));
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      // Each layer's top edge a little lighter, bottom a little darker (lit from above).
      ctx.strokeStyle = shade(c, 0.12);
      ctx.lineWidth = 2 * k;
      ctx.stroke();
      below = top;
    }
    // Past the beach, the ground is sand; it fades in over the beach itself.
    const sx0 = X(R.BEACH - 30), sx1 = X(R.BEACH + 50);
    const sg = ctx.createLinearGradient(sx0, 0, sx1, 0);
    sg.addColorStop(0, rgba(SAND, 0));
    sg.addColorStop(1, rgba(SAND, 1));
    ctx.fillStyle = sg;
    ctx.fillRect(sx0, 0, sx1 - sx0, H);
    ctx.fillStyle = SAND;
    ctx.fillRect(sx1, 0, right - sx1, H);
    // Speckles of sugar in the sand.
    ctx.fillStyle = rgba(CANDY.caramel, 0.35);
    for (let i = 0; i < 160; i++) {
      const x = R.BEACH + hash(i, 1) * (R.WORLD_W - R.BEACH);
      const y = 30 + hash(i, 2) * (R.SEA - 40);
      ctx.fillRect(X(x), Y(y), 3 * k, 2 * k);
    }
    // Soft shading: darker deeper down.
    const dg = ctx.createLinearGradient(0, Y(R.SEA + 260), 0, H);
    dg.addColorStop(0, 'rgba(42,16,32,0)');
    dg.addColorStop(1, 'rgba(42,16,32,0.25)');
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // The surface: candy grass on the island (grey where it's been blasted), sand below.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < n - 1; i++) {
      const y0 = s.land[i], y1 = s.land[i + 1];
      if (s.crystal[i] > 6) continue;
      const above = Math.min(y0, y1) >= R.SEA - 2;
      const c = above ? mix(GRASS, GLOOM, Math.min(1, s.scorch[i])) : mix(SAND, CANDY.caramel, 0.25);
      ctx.strokeStyle = above ? shade(c, 0.28) : shade(c, 0.15);
      ctx.lineWidth = (above ? 15 : 4) * k;
      ctx.beginPath();
      ctx.moveTo(X(i * R.COL + R.COL / 2), Y(y0) + (above ? 4 : 0) * k);
      ctx.lineTo(X(i * R.COL + R.COL * 1.5), Y(y1) + (above ? 4 : 0) * k);
      ctx.stroke();
      if (above) {
        ctx.strokeStyle = c;
        ctx.lineWidth = 11 * k;
        ctx.stroke();
      }
    }
    // A lighter lip on the grass, and little tufts (not on gloomy ground).
    ctx.lineWidth = 2.5 * k;
    for (let i = 0; i < n - 1; i++) {
      if (s.land[i] < R.SEA || s.crystal[i] > 6) continue;
      const sc = s.scorch[i];
      ctx.strokeStyle = rgba(sc > 0.5 ? EARTH.stone : EARTH.grassLight, 0.9);
      ctx.beginPath();
      ctx.moveTo(X(i * R.COL + R.COL / 2), Y(s.land[i]) - 1 * k);
      ctx.lineTo(X(i * R.COL + R.COL * 1.5), Y(s.land[i + 1]) - 1 * k);
      ctx.stroke();
      if (sc < 0.4 && i % 5 === 0) {
        const x = X(i * R.COL), y = Y(s.land[i]) - 3 * k;
        const c = i % 15 === 0 ? SPRINKLES[(i / 15) % 5] : EARTH.grassDark;
        ctx.strokeStyle = c;
        ctx.lineWidth = 2 * k;
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x - 2 * k, y - 7 * k);
        ctx.moveTo(x + 3 * k, y); ctx.lineTo(x + 4 * k, y - 6 * k);
        ctx.stroke();
        ctx.lineWidth = 2.5 * k;
      } else if (sc >= 0.5 && i % 7 === 0) {
        // Gloomy ground: a little wisp of grey sugar smoke.
        ctx.fillStyle = rgba(EARTH.stone, 0.35 + 0.15 * Math.sin(t * 2 + i));
        ctx.beginPath();
        ctx.arc(X(i * R.COL), Y(s.land[i] + 12 + Math.sin(t * 1.5 + i) * 4), 4 * k, 0, TAU);
        ctx.fill();
      }
    }

    // Rock candy: pink crystal on top of the land (in the sea, it grows up from the floor).
    crystals(ctx, s, X, Y, k, t);
  }

  function crystals(ctx, s, X, Y, k, t) {
    const n = R.COLS;
    let i = 0;
    while (i < n) {
      if (s.crystal[i] <= 0.5) { i++; continue; }
      let j = i;
      while (j < n && s.crystal[j] > 0.5) j++;
      // One lump from column i to j-1.
      const x0 = i * R.COL, x1 = j * R.COL;
      const lump = () => {
        ctx.beginPath();
        ctx.moveTo(X(x0), Y(s.land[i]));
        for (let c = i; c < j; c++) ctx.lineTo(X(c * R.COL + R.COL / 2), Y(s.land[c] + s.crystal[c]));
        ctx.lineTo(X(x1), Y(s.land[j - 1]));
        for (let c = j - 1; c >= i; c--) ctx.lineTo(X(c * R.COL + R.COL / 2), Y(s.land[c]));
        ctx.closePath();
      };
      lump();
      let top = 0;
      for (let c = i; c < j; c++) top = Math.max(top, s.land[c] + s.crystal[c]);
      const g = ctx.createLinearGradient(X(x0), Y(top), X(x1), Y(top - 160));
      g.addColorStop(0, mix(CRYSTAL, '#ffffff', 0.45));
      g.addColorStop(0.5, CRYSTAL);
      g.addColorStop(1, mix(CRYSTAL, CANDY.grape, 0.55));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Facets: slanted light and dark planes.
      for (let c = i; c < j; c += 4) {
        const x = X(c * R.COL), h = hash(c, 11);
        ctx.fillStyle = h > 0.5 ? 'rgba(255,255,255,0.28)' : rgba(CANDY.grape, 0.18);
        ctx.beginPath();
        ctx.moveTo(x, Y(top + 10));
        ctx.lineTo(x + (10 + h * 14) * k, Y(top + 10));
        ctx.lineTo(x + (h * 30 - 6) * k, Y(0));
        ctx.lineTo(x - 12 * k, Y(0));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      lump(); // (the facets left their own path behind)
      outline(ctx, mix(CRYSTAL, CANDY.grape, 0.6), 2 * k);
      // Pointy tips poking out of the top.
      for (let c = i + 1; c < j - 1; c += 3) {
        if (hash(c, 21) < 0.45 || s.crystal[c] < 12) continue;
        const x = c * R.COL + R.COL / 2, y = s.land[c] + s.crystal[c];
        const h = 10 + hash(c, 22) * 16, w = 5 + hash(c, 23) * 4, a = (hash(c, 24) - 0.5) * 0.6;
        ctx.save();
        ctx.translate(X(x), Y(y - 4));
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-w * k, 0); ctx.lineTo(0, -h * k); ctx.lineTo(w * k, 0); ctx.closePath();
        ctx.fillStyle = mix(CRYSTAL, '#ffffff', 0.3);
        ctx.fill();
        outline(ctx, mix(CRYSTAL, CANDY.grape, 0.6), 1.5 * k);
        ctx.restore();
      }
      for (let c = i; c < j; c += 9) {
        const y = s.land[c] + s.crystal[c];
        if (s.crystal[c] > 10) sparkle(ctx, X(c * R.COL), Y(y - 8), 6 * k, t * 2.2 + c);
      }
      i = j;
    }
  }

  // ---- Things on the island ----

  function crops(ctx, s, X, Y, k, t) {
    for (const c of s.crops) {
      if (!c.alive) continue;
      const y = R.groundAt(s, c.x);
      drawCrop(ctx, CROPS[c.kind], X(c.x), Y(y - 4), 0.85 * k, 1, t, { phase: c.seed });
    }
  }

  function windFlag(ctx, s, X, Y, k, t) {
    // A pennant on a pole down by the beach: it streams the way the wind blows.
    const x = R.BEACH - 70, y = R.groundAt(s, x);
    const px = X(x), py = Y(y);
    shadow(ctx, px, py, 8 * k, 3 * k);
    ctx.fillStyle = CANDY.caramel;
    rrect(ctx, px - 2.5 * k, py - 90 * k, 5 * k, 90 * k, 2 * k);
    ctx.fill();
    outline(ctx, CANDY.caramel, 1.2 * k);
    ball(ctx, px, py - 92 * k, 5 * k, CANDY.lemon, { line: 1 * k });
    const w = s.wind, dir = w >= 0 ? 1 : -1, len = (14 + Math.min(1.5, Math.abs(w)) * 34) * k;
    const droop = (1 - Math.min(1, Math.abs(w) / 1.2)) * 22 * k;
    ctx.beginPath();
    ctx.moveTo(px, py - 86 * k);
    for (let i = 0; i <= 8; i++) {
      const q = i / 8;
      ctx.lineTo(px + dir * len * q, py - 86 * k + droop * q + Math.sin(t * 8 + q * 5) * 3 * k * q - 9 * k * (1 - q) * 0);
    }
    for (let i = 8; i >= 0; i--) {
      const q = i / 8;
      ctx.lineTo(px + dir * len * q, py - 86 * k + droop * q + 16 * k * (1 - q) + Math.sin(t * 8 + q * 5) * 3 * k * q);
    }
    ctx.closePath();
    ctx.fillStyle = CANDY.cherry;
    ctx.fill();
    outline(ctx, CANDY.cherry, 1.2 * k);
  }

  function cannonAndFarmer(ctx, s, X, Y, k, t) {
    const fx0 = s.farmer.x, gy = R.groundAt(s, fx0);
    // The farmer stands behind the cannon.
    const hop = farmerHit > 0 ? Math.sin(farmerHit * Math.PI) * 0.8 : 0;
    drawFarmer(ctx, X(fx0 - 24), Y(gy - 2), 1.3 * k, t, { dir: 1, hop });
    // The candy cannon: a peppermint barrel on cookie wheels.
    const cx = X(fx0 + 26), cy = Y(gy + 30);
    shadow(ctx, X(fx0 + 22), Y(gy - 2), 30 * k, 7 * k);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-s.aim.angle);
    const L = 46 * k, Rr = 11 * k;
    ctx.beginPath();
    rrect(ctx, -12 * k, -Rr, L, Rr * 2, Rr * 0.6);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = CANDY.cherry;
    for (let i = -2; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 9 * k, -Rr);
      ctx.lineTo(i * 9 * k + 5 * k, -Rr);
      ctx.lineTo(i * 9 * k + 13 * k, Rr);
      ctx.lineTo(i * 9 * k + 8 * k, Rr);
      ctx.closePath();
      ctx.fill();
    }
    const lg = ctx.createLinearGradient(0, -Rr, 0, Rr);
    lg.addColorStop(0, 'rgba(255,255,255,0.45)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0)');
    lg.addColorStop(1, 'rgba(42,16,32,0.22)');
    ctx.fillStyle = lg;
    ctx.fillRect(-14 * k, -Rr, L + 4 * k, Rr * 2);
    ctx.restore();
    rrect(ctx, -12 * k, -Rr, L, Rr * 2, Rr * 0.6);
    outline(ctx, CANDY.cherry, 1.6 * k);
    // The muzzle ring, with what's loaded peeking out.
    oval(ctx, L - 12 * k, 0, 4 * k, Rr * 1.15, CANDY.cherry, { glossy: false, line: 1.4 * k });
    ctx.restore();
    // The wheel, in front.
    const wx = X(fx0 + 20), wy = Y(gy + 14);
    ball(ctx, wx, wy, 15 * k, CANDY.cookie, { line: 1.6 * k });
    ctx.fillStyle = CANDY.chocolate;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.4;
      ctx.beginPath();
      ctx.arc(wx + Math.cos(a) * 8 * k, wy + Math.sin(a) * 8 * k, 2.2 * k, 0, TAU);
      ctx.fill();
    }
    ball(ctx, wx, wy, 4 * k, CANDY.caramel, { glossy: false, line: 1 * k });
  }

  function aimGuide(ctx, s, X, Y, k, t) {
    const pts = R.previewPath(s);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      ctx.globalAlpha = 0.95 - (i / pts.length) * 0.8;
      ball(ctx, X(p.x), Y(p.y), (4.5 - i * 0.18) * k, '#ffffff', { glossy: false, line: 1 * k });
    }
    ctx.globalAlpha = 1;
    // Power: a little meter arcing round the cannon.
    const fx0 = s.farmer.x, gy = R.groundAt(s, fx0);
    const cx = X(fx0 + 26), cy = Y(gy + 30);
    ctx.lineCap = 'round';
    ctx.lineWidth = 7 * k;
    ctx.strokeStyle = rgba('#ffffff', 0.55);
    ctx.beginPath();
    ctx.arc(cx, cy, 64 * k, -Math.PI / 2, 0);
    ctx.stroke();
    const pc = s.aim.power > 0.8 ? CANDY.cherry : s.aim.power > 0.5 ? CANDY.tangerine : CANDY.lemon;
    ctx.strokeStyle = pc;
    ctx.beginPath();
    ctx.arc(cx, cy, 64 * k, 0, -Math.PI / 2 * s.aim.power, true);
    ctx.stroke();
    void t;
  }

  // ---- The galleon ----

  function ship(ctx, s, X, Y, k, t) {
    const sh = s.ship;
    let y = R.shipY(s), tilt = 0, sink = 0;
    const dmg = 1 - sh.hp / sh.max;
    tilt = dmg * 0.08 + (sh.aground ? 0.04 : 0);
    if (s.phase === 'won' && s.why === 'sunk') {
      sink = Math.min(1, s.timer / 3);
      y -= sink * 200;
      tilt += sink * 0.5;
    } else if (s.phase === 'won' && s.why === 'tide') {
      // They give up and sail away.
      sh.x += 0;
    }
    const away = s.phase === 'won' && s.why === 'tide' ? Math.min(1, s.timer / 4) : 0;
    ctx.save();
    ctx.translate(X(sh.x + away * 700), Y(y));
    ctx.rotate(tilt);
    ctx.scale(SHIP_SCALE * R.shipSize(s) * k, SHIP_SCALE * R.shipSize(s) * k);
    ctx.scale(away > 0 ? 1 : -1, 1);   // faces the island (left); turns tail when it gives up
    drawGalleon(ctx, t, { hit: shipHit, fire: shipFire, captain: !(s.phase === 'won' && s.why === 'sunk') });
    // Damage: patches and holes in the chocolate hull, more as it takes hits.
    const holes = Math.floor(dmg * 7);
    for (let i = 0; i < holes; i++) {
      const hx = -55 + hash(i, 31) * 110, hy = -14 - hash(i, 32) * 26;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 6 + hash(i, 33) * 4, 4 + hash(i, 34) * 3, hash(i, 35), 0, TAU);
      ctx.fillStyle = CANDY.darkChocolate;
      ctx.fill();
      outline(ctx, CANDY.chocolate, 1);
      if (i % 2) {
        ctx.strokeStyle = CANDY.cookie;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(hx - 9, hy - 4); ctx.lineTo(hx + 9, hy + 4);
        ctx.moveTo(hx - 9, hy + 4); ctx.lineTo(hx + 9, hy - 4);
        ctx.stroke();
      }
    }
    if (dmg > 0.5) {
      // Gumball goo dribbling down the sails.
      for (let i = 0; i < 3; i++) {
        const gx = -30 + i * 30, gy = -130 + hash(i, 41) * 50;
        oval(ctx, gx, gy, 7, 10 + Math.sin(t * 2 + i) * 2, SPRINKLES[i], { line: 1 });
      }
    }
    if (s.phase === 'won' && s.why === 'sunk') {
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.8 + i * 0.25) % 1;
        ctx.globalAlpha = 1 - q;
        ball(ctx, -40 + i * 26, -20 - q * 60, 4 + i, '#ffffff', { glossy: false, line: 1 });
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (s.phase === 'won' && s.why === 'sunk') lifeboat(ctx, s, X, Y, k, t);
    if (s.phase === 'lost' && s.why === 'landed') {
      // Pirates wading ashore with a flag.
      for (let i = 0; i < 3; i++) {
        const x = R.BEACH - 40 - i * 46 - Math.min(1, s.timer / 2) * 80, gy = R.groundAt(s, x);
        flagPirate(ctx, X(x), Y(gy), k, t + i, i === 0);
      }
    }
  }

  function lifeboat(ctx, s, X, Y, k, t) {
    // The crew squeeze into a little yellow rubber dinghy and paddle off,
    // the captain shaking a fist at the island. It pushes off from the
    // stern and drifts slowly right, out of sight.
    const go = Math.max(0, s.timer - 0.4);
    const x = s.ship.x + 30 + go * 32;
    const y = R.SEA + Math.sin(t * 2.4) * 3;
    const skin = mix(CANDY.peanut, CANDY.vanilla, 0.4);
    ctx.save();
    ctx.translate(X(x), Y(y));
    ctx.scale(k * 2, k * 2);
    ctx.rotate(Math.sin(t * 2.4 + 1) * 0.06);
    // The front sailor's paddle, behind the tube, dipping in the water.
    const stroke = Math.sin(t * 4);
    ctx.save();
    ctx.translate(15, -14);
    ctx.rotate(0.5 + stroke * 0.35);
    ctx.strokeStyle = CANDY.caramel;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 22); ctx.stroke();
    oval(ctx, 0, 24, 3, 6, CANDY.cherry, { glossy: false, line: 0.9 });
    ctx.restore();
    // The crew: a sailor at the back, the captain (bandana) in the middle, a sailor at the front.
    const head = (hx, hy, hat) => {
      ball(ctx, hx, hy, 5.5, skin, { line: 1 });
      ctx.fillStyle = CANDY.licorice;
      ctx.beginPath(); ctx.arc(hx - 2, hy - 0.5, 0.9, 0, TAU); ctx.arc(hx + 2, hy - 0.5, 0.9, 0, TAU); ctx.fill();
      ctx.fillStyle = hat;
      ctx.beginPath(); ctx.arc(hx, hy - 2, 6, Math.PI, TAU); ctx.fill();
    };
    rrect(ctx, -19, -15, 8, 10, 3); ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.cherry, 0.9);
    head(-15, -19, CANDY.blueberry);
    rrect(ctx, 9, -15, 8, 10, 3); ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.cherry, 0.9);
    head(13, -19, CANDY.blueberry);
    rrect(ctx, -6, -17, 10, 12, 3); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 0.9);
    head(-1, -23, CANDY.cherry);
    const fist = Math.sin(t * 12) * 2.5;
    ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -15); ctx.lineTo(-10, -27 + fist); ctx.stroke();
    ball(ctx, -10, -28 + fist, 2.6, skin, { glossy: false, line: 0.8 });
    // The dinghy: a fat yellow rubber tube round a grey floor, waterline at 0.
    const tube = CANDY.lemon;
    ctx.beginPath();
    ctx.ellipse(0, 1, 27, 4, 0, 0, TAU);
    ctx.fillStyle = mix(EARTH.stone, CANDY.licorice, 0.25);
    ctx.fill();
    rrect(ctx, -30, -12, 60, 13, 6.5);
    const tg = ctx.createLinearGradient(0, -12, 0, 1);
    tg.addColorStop(0, mix(tube, '#ffffff', 0.45));
    tg.addColorStop(0.45, tube);
    tg.addColorStop(1, shade(tube, 0.18));
    ctx.fillStyle = tg;
    ctx.fill();
    outline(ctx, tube, 1.3);
    // A round, upturned bow on the right.
    ball(ctx, 28, -8, 7.5, tube, { line: 1.3 });
    // Glossy highlight along the top of the tube.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-25, -9.5); ctx.lineTo(18, -9.5); ctx.stroke();
    // Seams where the tube's sections join.
    ctx.strokeStyle = shade(tube, 0.25);
    ctx.lineWidth = 0.9;
    for (const sx of [-14, 6]) { ctx.beginPath(); ctx.moveTo(sx, -12); ctx.lineTo(sx, 1); ctx.stroke(); }
    // The grab rope in loops along the side.
    ctx.strokeStyle = CANDY.cherry;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const rx = -24 + i * 10;
      ctx.moveTo(rx, -6);
      ctx.quadraticCurveTo(rx + 5, -1.5, rx + 10, -6);
    }
    ctx.stroke();
    for (let i = 0; i <= 5; i++) ball(ctx, -24 + i * 10, -6, 1.1, shade(tube, 0.3), { glossy: false, line: 0 });
    ctx.restore();
    // A little wake behind it.
    ctx.strokeStyle = rgba('#ffffff', 0.6);
    ctx.lineWidth = 2 * k;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(X(x - 54 - i * 20), Y(R.SEA + 1));
      ctx.lineTo(X(x - 54 - i * 20 - 18), Y(R.SEA + 1));
      ctx.stroke();
    }
  }

  function flagPirate(ctx, x, y, k, t, flag) {
    ctx.save();
    ctx.translate(x, y - Math.abs(Math.sin(t * 6)) * 4 * k);
    ctx.scale(k * 1.3, k * 1.3);
    shadow(ctx, 0, 2, 10, 3);
    rrect(ctx, -6, -24, 12, 20, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = CANDY.cherry;
    for (let i = 0; i < 4; i++) ctx.fillRect(-8, -22 + i * 6, 18, 3);
    ctx.restore();
    outline(ctx, CANDY.cherry, 1);
    ball(ctx, 0, -30, 7, mix(CANDY.peanut, CANDY.vanilla, 0.4), { line: 1 });
    ctx.fillStyle = CANDY.licorice;
    ctx.beginPath(); ctx.arc(-2.5, -31, 1.2, 0, TAU); ctx.arc(2.5, -31, 1.2, 0, TAU); ctx.fill();
    ctx.fillStyle = CANDY.cherry;
    ctx.beginPath(); ctx.arc(0, -33, 7.5, Math.PI, TAU); ctx.fill();
    if (flag) {
      ctx.strokeStyle = CANDY.caramel;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(7, -10); ctx.lineTo(7, -58); ctx.stroke();
      ctx.fillStyle = CANDY.licorice;
      ctx.beginPath(); ctx.moveTo(7, -58); ctx.lineTo(27 + Math.sin(t * 6) * 2, -52); ctx.lineTo(7, -44); ctx.closePath(); ctx.fill();
      ball(ctx, 15, -51, 2.5, CANDY.bubblegum, { glossy: false, line: 0 });
    }
    ctx.restore();
  }

  return S;
}
