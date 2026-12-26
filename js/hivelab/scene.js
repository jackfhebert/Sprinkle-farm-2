// Hive Herd: the drawing. A sunny meadow seen from above with hedges,
// wild flowers, sticky honey puddles and striped candy hives; the gummy
// bees buzz after a big lollipop flower. Fits the whole meadow on screen.
import * as R from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, oval, outline, shade, mix, rrect, shadow, gloss, sparkle, hash } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2;
export const BEE_COLOURS = { pink: CANDY.strawberry, blue: CANDY.blueberry, lemon: CANDY.tangerine };

/** A gummy bee: a round gummy body with stripes and flappy wings. */
export function drawBee(ctx, x, y, u, a, colour, t, sleepy = false) {
  const c = BEE_COLOURS[colour] ?? CANDY.strawberry;
  shadow(ctx, x + u * 0.3, y + u * 1.1, u * 0.8, u * 0.3, 0.18);
  ctx.save();
  ctx.translate(x, y);
  // Wings (flap fast; still when asleep).
  const flap = sleepy ? 0.3 : Math.sin(t * 40) * 0.5 + 0.5;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(-u * 0.1, -u * 0.55, u * 0.42, u * (0.2 + flap * 0.12), s * (0.6 + flap * 0.3), 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(124,198,255,0.8)'; ctx.lineWidth = 1; ctx.stroke();
  const flip = Math.cos(a) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  oval(ctx, 0, 0, u, u * 0.78, c, { line: Math.max(1, u * 0.12) });
  // Licorice stripes.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, u, u * 0.78, 0, 0, TAU); ctx.clip();
  ctx.fillStyle = rgba(CANDY.licorice, 0.75);
  for (const sx of [-0.45, 0.05]) ctx.fillRect(sx * u, -u, u * 0.22, u * 2);
  ctx.restore();
  // Face.
  eyes(ctx, u * 0.55, -u * 0.1, u * 0.18, u * 0.15, t, sleepy);
  ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = Math.max(0.8, u * 0.08); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(u * 0.6, -u * 0.6); ctx.quadraticCurveTo(u * 0.8, -u * 1.0, u * 1.0, -u * 1.0); ctx.stroke();
  ctx.restore();
  if (sleepy) {
    ctx.font = `800 ${Math.round(u * 1.1)}px "Baloo 2", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('z', x + u * 0.8, y - u * (1.2 + 0.3 * Math.sin(t * 2)));
  }
}

/** The flower you hold: a big lollipop daisy. */
export function drawFlower(ctx, x, y, u, t, glow = false) {
  if (glow) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, u * 5);
    g.addColorStop(0, 'rgba(255,216,74,0.45)'); g.addColorStop(1, 'rgba(255,216,74,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, u * 5, 0, TAU); ctx.fill();
  }
  shadow(ctx, x + u * 0.4, y + u * 1.3, u * 1.3, u * 0.4, 0.2);
  const spin = t * 0.6;
  for (let i = 0; i < 8; i++) {
    const a = spin + (i / 8) * TAU;
    oval(ctx, x + Math.cos(a) * u * 0.85, y + Math.sin(a) * u * 0.85, u * 0.55, u * 0.32, i % 2 ? CANDY.bubblegum : '#ffffff', { glossy: false, rot: a, line: u * 0.08 });
  }
  ball(ctx, x, y, u * 0.55, CANDY.lemon, { line: u * 0.1 });
  for (let i = 0; i < 5; i++) ball(ctx, x + Math.cos(i * 1.3) * u * 0.25, y + Math.sin(i * 1.3) * u * 0.25, u * 0.07, CANDY.toffee, { glossy: false, line: 0 });
}

/** A striped candy hive (a dome with a little door). */
export function drawHive(ctx, x, y, u, colour, count, t) {
  const c = BEE_COLOURS[colour] ?? CANDY.strawberry;
  shadow(ctx, x + u * 0.2, y + u * 0.9, u * 1.2, u * 0.4, 0.25);
  ctx.beginPath();
  ctx.moveTo(x - u, y + u * 0.8);
  ctx.bezierCurveTo(x - u * 1.15, y - u * 0.4, x - u * 0.6, y - u * 1.1, x, y - u * 1.1);
  ctx.bezierCurveTo(x + u * 0.6, y - u * 1.1, x + u * 1.15, y - u * 0.4, x + u, y + u * 0.8);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - u, y - u, x + u, y + u);
  g.addColorStop(0, mix(CANDY.vanilla, '#ffffff', 0.3)); g.addColorStop(1, CANDY.caramel);
  ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.caramel, u * 0.07);
  ctx.save(); ctx.clip();
  ctx.fillStyle = c;
  for (let k = 0; k < 3; k++) ctx.fillRect(x - u * 1.2, y - u * 0.75 + k * u * 0.55, u * 2.4, u * 0.16);
  ctx.restore();
  // Door.
  oval(ctx, x, y + u * 0.45, u * 0.3, u * 0.24, CANDY.darkChocolate, { glossy: false, line: u * 0.05 });
  gloss(ctx, x - u * 0.2, y - u * 0.4, u * 0.8, 0.6);
  // How many are home (little hearts).
  if (count) {
    ctx.font = `800 ${Math.round(u * 0.5)}px "Baloo 2", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = CANDY.berryRed;
    ctx.fillText(`♥ ${count}`, x, y - u * 1.3 - Math.sin(t * 3) * 2);
  }
}

/** A snail to carry a hive about (feet at x, y). */
function drawSnail(ctx, x, y, t, way) {
  shadow(ctx, x, y + 12, 66, 13, 0.25);
  ctx.save(); ctx.translate(x, y); ctx.scale(way, 1);
  const c = CANDY.lime, s = Math.sin(t * 3) * 3;
  ctx.beginPath(); ctx.moveTo(-66 - s, 12); ctx.quadraticCurveTo(-46, -8, 10, -6); ctx.quadraticCurveTo(44, -4, 46, -24); ctx.quadraticCurveTo(52, -42, 68, -34); ctx.quadraticCurveTo(82, -24, 72, -4); ctx.quadraticCurveTo(64, 14, 40, 13); ctx.closePath();
  ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 2.2);
  for (const d of [0, 14]) { ctx.strokeStyle = shade(c, 0.2); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(58 + d, -34); ctx.lineTo(60 + d + s * 0.5, -52); ctx.stroke(); ball(ctx, 60 + d + s * 0.5, -54, 6, '#ffffff', { glossy: false, line: 1 }); ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.arc(62 + d + s * 0.5, -54, 2.6, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(68, -18, 5, 0.3, 2.4); ctx.stroke();
  ctx.restore();
}
/** A butterfly, showing off. */
function drawButterfly(ctx, x, y, t) {
  shadow(ctx, x + 6, y + 34, 24, 7, 0.18);
  const f = 0.35 + Math.abs(Math.sin(t * 6)) * 0.65;
  for (const d of [-1, 1]) for (const [dy, rx, ry, c] of [[-9, 20, 17, CANDY.grape], [11, 14, 12, CANDY.sky]]) { oval(ctx, x + d * rx * f, y + dy, rx * f, ry, c, { glossy: false, line: 1.6 }); ball(ctx, x + d * rx * f * 1.1, y + dy, 4.5 * f, CANDY.lemon, { glossy: false, line: 0.6 }); }
  oval(ctx, x, y, 4.5, 16, CANDY.chocolate, { line: 1.2 });
  ctx.strokeStyle = CANDY.chocolate; ctx.lineWidth = 1.6; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y - 15); ctx.quadraticCurveTo(x + d * 5, y - 26, x + d * 11, y - 27); ctx.stroke(); }
}
function crown(ctx, x, y) {
  ctx.beginPath(); ctx.moveTo(x - 11, y); for (const [dx, dy] of [[-12, -13], [-5, -6], [0, -16], [5, -6], [12, -13], [11, 0]]) ctx.lineTo(x + dx, y + dy); ctx.closePath(); ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, 1.4);
}

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export function createScene() {
  let t = 0;
  let view = { k: 1, ox: 0, oy: 0 };
  let hearts = [];
  let wakes = [];
  let fluff = [];
  return {
    reset() { hearts = []; wakes = []; fluff = []; },
    update(dt) {
      t += dt;
      for (const h of hearts) h.t += dt;
      hearts = hearts.filter((h) => h.t < 1);
      for (const w of wakes) w.t += dt;
      wakes = wakes.filter((w) => w.t < 0.8);
      for (const p of fluff) p.t += dt;
      fluff = fluff.filter((p) => p.t < 1.1);
    },
    onEvent(e) {
      if (e.type === 'home') hearts.push({ x: e.x, y: e.y, t: 0 });
      if (e.type === 'wake') wakes.push({ x: e.x, y: e.y, t: 0 });
      const word = { join: '♥', lured: 'Ooh!', nap: 'z z', hole: 'Pop!', paint: 'Splish!' }[e.type];
      if (word) wakes.push({ x: e.x, y: e.y, t: 0, word });
      if (e.type === 'puff') fluff.push({ x: e.x, y: e.y, t: 0 });
    },
    /** A screen point on the meadow. */
    toField(x, y) {
      if (view.turned) return { x: (y - view.oy) / view.k, y: R.FIELD.h - (x - view.ox) / view.k };
      return { x: (x - view.ox) / view.k, y: (y - view.oy) / view.k };
    },
    draw(ctx, s, W, H, _now, pad = { top: 84, bottom: 24 }) {
      const F = R.FIELD, night = !!s.level.night;
      ctx.fillStyle = night ? shade(EARTH.grassDark, 0.55) : EARTH.grassDark;
      ctx.fillRect(0, 0, W, H);
      // On a tall screen the meadow lies on its side (things on it stay upright).
      const availW = W - 16, availH = H - pad.top - pad.bottom - 8;
      const turned = availH > availW * 1.15;
      const k = turned ? Math.min(availW / F.h, availH / F.w) : Math.min(availW / F.w, availH / F.h);
      const sw = (turned ? F.h : F.w) * k, sh = (turned ? F.w : F.h) * k;
      const ox = (W - sw) / 2, oy = pad.top + (H - pad.top - pad.bottom - sh) / 2;
      view = { k, ox, oy, turned };
      ctx.save();
      if (turned) { ctx.translate(ox + F.h * k, oy); ctx.rotate(Math.PI / 2); } else ctx.translate(ox, oy);
      ctx.scale(k, k);
      const up = (x, y, fn) => {
        if (!turned) return fn();
        ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 2); ctx.translate(-x, -y); fn(); ctx.restore();
      };
      // Grass with mown stripes, and little flowers.
      rrect(ctx, 0, 0, F.w, F.h, 26);
      ctx.fillStyle = night ? shade(EARTH.grass, 0.45) : EARTH.grass;
      ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = night ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.09)';
      for (let x = 0; x < F.w; x += 120) ctx.fillRect(x, 0, 60, F.h);
      for (let i = 0; i < 70; i++) {
        const fx = hash(i, 1) * F.w, fy = hash(i, 2) * F.h;
        ctx.fillStyle = [CANDY.cream, CANDY.lemon, CANDY.bubblegum][i % 3];
        for (let p = 0; p < 4; p++) { ctx.beginPath(); ctx.arc(fx + Math.cos(p * 1.57) * 3, fy + Math.sin(p * 1.57) * 3, 2.6, 0, TAU); ctx.fill(); }
      }
      ctx.restore();
      // Breezy strips, with streaks going the way they blow.
      for (const [x, y, w, h, , wy] of s.level.gusts ?? []) {
        ctx.fillStyle = rgba(CANDY.sky, 0.28); ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        for (let i = 0; i < 9; i++) {
          const px = x + 16 + hash(i, x) * (w - 32), py = y + ((((hash(i, 4) * h + t * wy * 1.6) % h) + h) % h), d = Math.sign(wy);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + d * 34); ctx.moveTo(px - 8, py + d * 24); ctx.lineTo(px, py + d * 34); ctx.lineTo(px + 8, py + d * 24); ctx.stroke();
        }
      }
      // Paint puddles, and rabbit holes in matching pairs.
      for (const [x, y, r, colour] of s.level.paint ?? []) {
        const c = BEE_COLOURS[colour];
        ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, q = r * (1 + 0.07 * Math.sin(a * 5 + 1)); ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.86); } ctx.closePath();
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r); g.addColorStop(0, shade(c, -0.35)); g.addColorStop(1, c);
        ctx.fillStyle = g; ctx.fill(); outline(ctx, c, 2.4); gloss(ctx, x, y, r * 0.8, 0.7);
        for (let i = 0; i < 4; i++) ball(ctx, x + Math.cos(i * 1.7) * r * 1.25, y + Math.sin(i * 1.7) * r * 1.1, 6 + (i % 2) * 4, c, { line: 1.2 });
      }
      for (const [i, q] of (s.level.holes ?? []).entries()) for (const [x, y] of [[q[0], q[1]], [q[2], q[3]]]) {
        oval(ctx, x, y, 42, 32, EARTH.soilLight, { glossy: false, line: 2 });
        oval(ctx, x, y + 2, 29, 21, CANDY.licorice, { glossy: false, line: 1 });
        ctx.strokeStyle = [CANDY.lemon, CANDY.bubblegum][i % 2]; ctx.lineWidth = 4; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.ellipse(x, y, 50, 39, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      // Honey puddles.
      for (const o of s.honey) {
        ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r, o.r * 0.8, 0, 0, TAU);
        const g = ctx.createRadialGradient(o.x - o.r * 0.3, o.y - o.r * 0.3, 2, o.x, o.y, o.r);
        g.addColorStop(0, mix(CANDY.gold, '#ffffff', 0.3)); g.addColorStop(1, CANDY.toffee);
        ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.toffee, 2);
        gloss(ctx, o.x, o.y, o.r * 0.8, 0.7);
      }
      // Hedges: leafy green boxes with berries.
      for (const [x, y, w, h] of s.level.hedges ?? []) {
        shadow(ctx, x + w / 2 + 6, y + h + 4, w * 0.8 + 10, 10, 0.2);
        rrect(ctx, x, y, w, h, 16);
        ctx.fillStyle = EARTH.leafDark; ctx.fill(); outline(ctx, EARTH.leafDark, 2);
        for (let i = 0; i < (w * h) / 500; i++) {
          const bx = x + 8 + hash(x, i) * (w - 16), by = y + 8 + hash(y, i) * (h - 16);
          ball(ctx, bx, by, 9, i % 5 ? EARTH.leaf : CANDY.cherry, { glossy: i % 5 === 0, line: 1 });
        }
      }
      // Gates: candy bars between two posts. They slide away to open, and wobble before they shut.
      for (const g of s.level.gates ?? []) {
        const [x, y, w, h, every, start = 0] = g, at = ((s.time + start) % every) / every;
        const shut = at < 0.05 ? 1 - at / 0.05 : at < 0.56 ? 0 : Math.min(1, (at - 0.56) / 0.04), jig = at > 0.44 && at < 0.56 ? Math.sin(t * 40) * 2 : 0;
        ctx.save(); if (shut < 0.05) ctx.globalAlpha = 0.3;
        for (let i = 0; i < 5; i++) { const by = y + ((i + 0.5) / 5) * h; rrect(ctx, x + 6, by - 13 * Math.max(0.15, shut), w - 12, 26 * Math.max(0.15, shut), 6); ctx.fillStyle = i % 2 ? '#ffffff' : CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.6); }
        ctx.restore();
        for (const py of [y, y + h]) ball(ctx, x + w / 2 + jig, py, 17, jig ? CANDY.tangerine : shut > 0.5 ? CANDY.cherry : CANDY.lime, { line: 2 });
      }
      // Dandelions, fatter and fatter until they puff.
      for (const [x, y] of s.level.puffs ?? []) {
        const k = s.phase === 'play' ? R.puffFull(s.time) : 0.4, r = 15 + k * 17;
        ctx.strokeStyle = rgba('#ffffff', 0.25 + k * 0.35); ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(x, y, R.PUFF_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); ball(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 4, '#ffffff', { glossy: false, line: 0.5 }); }
        ball(ctx, x, y, 11, CANDY.lime, { line: 1.4 });
        up(x, y, () => { eyes(ctx, x, y - 1, 4, 2.3, t, false); ctx.fillStyle = rgba(CANDY.strawberry, 0.5 * k); for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(x + d * 7, y + 4, 2.6, 0, TAU); ctx.fill(); } });
      }
      // Wild flowers.
      for (const w of s.wild) {
        ctx.fillStyle = 'rgba(255,216,74,0.12)';
        ctx.beginPath(); ctx.arc(w.x, w.y, R.WILD, 0, TAU); ctx.fill();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          oval(ctx, w.x + Math.cos(a) * 14, w.y + Math.sin(a) * 14, 12, 7, CANDY.grape, { glossy: false, rot: a, line: 1.2 });
        }
        ball(ctx, w.x, w.y, 9, CANDY.lemon, { line: 1.2 });
      }
      // Hives.
      for (const hv of s.hives) if (hv.dx || hv.dy) up(hv.x, hv.y, () => drawSnail(ctx, hv.x, hv.y + 38, t, Math.cos(s.time * 0.32 + hv.id * 1.5) * ((turned ? -hv.dy : hv.dx) || hv.dy) < 0 ? -1 : 1));
      for (const hv of s.hives) up(hv.x, hv.y, () => drawHive(ctx, hv.x, hv.y, R.HIVE_R * 0.9, hv.colour, hv.count, t));
      // Bees, then the flower on top.
      for (const b of s.bees) {
        if (b.inHive) continue;
        const bob = Math.sin(t * 8 + b.phase) * 3;
        const a = Math.atan2(b.vy, b.vx || 0.01) + (turned ? Math.PI / 2 : 0);
        up(b.x, b.y, () => { drawBee(ctx, b.x, b.y + bob, b.queen ? 27 : 15, a, b.colour, t + b.phase, !b.awake); if (b.queen) crown(ctx, b.x + Math.sign(Math.cos(a) || 1) * 12, b.y + bob - 20); });
      }
      for (const w of s.rivals) up(w.x, w.y, () => drawButterfly(ctx, w.x, w.y, t + w.id));
      for (const p of fluff) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + hash(i, 1), d = (0.2 + hash(i, 2) * 0.8) * R.PUFF_R * Math.min(1, p.t * 1.6); ctx.globalAlpha = Math.max(0, 1 - p.t / 1.1); ball(ctx, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d - p.t * 10, 5, '#ffffff', { glossy: false, line: 0.6 }); }
      ctx.globalAlpha = 1;
      up(s.flower.x, s.flower.y, () => drawFlower(ctx, s.flower.x, s.flower.y, 26, t, night));
      if (night) {
        // The dark: only near the flower and the hives can you see well.
        const g = ctx.createRadialGradient(s.flower.x, s.flower.y, R.follows(s) * 0.5, s.flower.x, s.flower.y, R.follows(s) * 1.6);
        g.addColorStop(0, 'rgba(46,34,48,0)'); g.addColorStop(1, 'rgba(46,34,48,0.45)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, F.w, F.h);
      }
      for (const h of hearts) {
        ctx.globalAlpha = 1 - h.t;
        up(h.x, h.y, () => sparkle(ctx, h.x, h.y - 40 - h.t * 40, 12, t, CANDY.lemon));
      }
      for (const w of wakes) {
        ctx.globalAlpha = 1 - w.t / 0.8;
        ctx.font = '800 22px "Baloo 2", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        up(w.x, w.y, () => ctx.fillText(w.word ?? '!', w.x, w.y - 22 - w.t * 20));
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    },
  };
}
