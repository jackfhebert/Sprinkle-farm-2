// Fox Round-Up prototype: the golden-hour diorama renderer.
//
// A low "toy theatre" view into the candy field at sunset, built from layers:
// sky and setting sun, hazy hills (with the Candy Castle far away), distant
// rows of crops, then the field you walk in (depth-sorted crops, foxes and
// the farmer), giant soft-focus stalks in the foreground, drifting pollen,
// light shafts and a warm colour grade. The camera follows the farmer, and
// each layer slides at its own speed, so walking feels like moving through
// the crops.
//
// Crops are pre-rendered once into sprites (with warm rim light baked in) and
// drawn as images, so the field stays cheap even on a tablet.

import { CANDY, EARTH, CHARACTER, SPRINKLES } from '../art/palette.js';
import { mix, hash, sparkle, ease } from '../art/kit.js';
import { CROP_BY_ID } from '../art/crops.js';
import { drawFox, drawFarmer } from '../art/characters.js';
import { drawSkunk, drawPossum } from '../art/critters.js';
import { FIELD_W, ROUND_SECS, INTRO_SECS, TALL, BUSH, foxVisible, critterVisible, FLOP_SECS } from './round.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// The light for each kind of round (see weather.js), all mixed from the
// palette. SUN is the main light: the setting sun, the grey daylight of a
// rainy day, or the moon.
function theme(o) {
  return {
    ...o,
    FIELD_FAR: o.FIELD_FAR ?? mix(mix(EARTH.grassLight, o.TINT, 0.35), o.SKY_HORIZON, 0.35),
  };
}
const SNOW = mix('#ffffff', CANDY.sky, 0.1);
const FOG = mix(CANDY.cream, CANDY.sky, 0.2);
const LEAVES = [EARTH.leaf, CANDY.tangerine, CANDY.caramel, CANDY.lemon, CANDY.strawberry];
const THEMES = {
  golden: theme({
    SKY_TOP: mix(CANDY.blueberry, CANDY.grape, 0.55),
    SKY_MID: mix(CANDY.bubblegum, CANDY.grape, 0.2),
    SKY_LOW: mix(CANDY.tangerine, CANDY.bubblegum, 0.3),
    SKY_HORIZON: mix(CANDY.lemon, CANDY.vanilla, 0.45),
    SUN: mix(CANDY.cream, CANDY.lemon, 0.25),
    WARM: mix(CANDY.tangerine, CANDY.lemon, 0.35),
    SHADOW: mix(CANDY.darkChocolate, CANDY.grape, 0.35),
    TINT: CANDY.tangerine,
    FIELD_NEAR: mix(EARTH.grassDark, CANDY.caramel, 0.3),
    SOIL: mix(EARTH.soilLight, CANDY.tangerine, 0.2),
    RIM: CANDY.lemon,
    CLOUD: [mix(CANDY.bubblegum, CANDY.grape, 0.3), mix(CANDY.bubblegum, CANDY.cream, 0.4), mix(CANDY.lemon, CANDY.tangerine, 0.4)],
    GRADE: [[CANDY.tangerine, 0.55], [CANDY.bubblegum, 0.25], [CANDY.grape, 0.35]],
    VIGNETTE: 0.38,
  }),
  rain: theme({
    SKY_TOP: mix(mix(CANDY.blueberry, CANDY.licorice, 0.3), CANDY.grape, 0.25),
    SKY_MID: mix(mix(CANDY.sky, CANDY.grape, 0.35), CANDY.cream, 0.25),
    SKY_LOW: mix(CANDY.sky, CANDY.cream, 0.45),
    SKY_HORIZON: mix(CANDY.cream, CANDY.sky, 0.3),
    SUN: mix(CANDY.cream, CANDY.sky, 0.15),
    WARM: mix(CANDY.sky, CANDY.cream, 0.4),
    SHADOW: mix(CANDY.blackberry, CANDY.blueberry, 0.4),
    TINT: CANDY.sky,
    FIELD_NEAR: mix(EARTH.grassDark, CANDY.blueberry, 0.15),
    SOIL: EARTH.soil,
    RIM: CANDY.cream,
    CLOUD: [mix(CANDY.blueberry, CANDY.licorice, 0.35), mix(CANDY.grape, CANDY.licorice, 0.3), mix(CANDY.sky, CANDY.cream, 0.3)],
    GRADE: [[CANDY.sky, 0.35], [CANDY.grape, 0.2], [CANDY.blueberry, 0.35]],
    VIGNETTE: 0.32,
  }),
  snow: theme({
    SKY_TOP: mix(CANDY.blueberry, CANDY.sky, 0.45),
    SKY_MID: mix(CANDY.sky, CANDY.cream, 0.45),
    SKY_LOW: mix(CANDY.cream, CANDY.sky, 0.3),
    SKY_HORIZON: mix(CANDY.cream, '#ffffff', 0.5),
    SUN: mix(CANDY.cream, '#ffffff', 0.5),
    WARM: mix(CANDY.cream, CANDY.bubblegum, 0.2),
    SHADOW: mix(CANDY.blueberry, CANDY.grape, 0.3),
    TINT: CANDY.sky,
    FIELD_FAR: mix(SNOW, CANDY.sky, 0.2),
    FIELD_NEAR: SNOW,
    SOIL: mix(CANDY.sky, CANDY.blueberry, 0.3),
    RIM: '#ffffff',
    CLOUD: [mix(CANDY.sky, CANDY.grape, 0.25), mix(CANDY.cream, CANDY.sky, 0.35), mix(CANDY.cream, '#ffffff', 0.5)],
    GRADE: [[CANDY.sky, 0.3], [CANDY.bubblegum, 0.12], [CANDY.blueberry, 0.3]],
    VIGNETTE: 0.26,
  }),
  wind: theme({
    SKY_TOP: mix(CANDY.blueberry, CANDY.sky, 0.5),
    SKY_MID: mix(CANDY.sky, CANDY.cream, 0.3),
    SKY_LOW: mix(CANDY.cream, CANDY.tangerine, 0.25),
    SKY_HORIZON: mix(CANDY.vanilla, CANDY.cream, 0.5),
    SUN: mix(CANDY.cream, CANDY.lemon, 0.3),
    WARM: mix(CANDY.tangerine, CANDY.caramel, 0.4),
    SHADOW: mix(CANDY.darkChocolate, CANDY.blueberry, 0.4),
    TINT: CANDY.caramel,
    FIELD_NEAR: mix(EARTH.grassDark, CANDY.caramel, 0.4),
    SOIL: EARTH.soilLight,
    RIM: CANDY.vanilla,
    CLOUD: [mix(CANDY.sky, CANDY.cream, 0.5), mix(CANDY.cream, '#ffffff', 0.4), mix(CANDY.vanilla, CANDY.cream, 0.5)],
    GRADE: [[CANDY.tangerine, 0.35], [CANDY.caramel, 0.2], [CANDY.blueberry, 0.25]],
    VIGNETTE: 0.3,
  }),
  fog: theme({
    SKY_TOP: mix(CANDY.grape, CANDY.cream, 0.55),
    SKY_MID: mix(CANDY.sky, CANDY.cream, 0.6),
    SKY_LOW: mix(CANDY.cream, CANDY.bubblegum, 0.15),
    SKY_HORIZON: mix(CANDY.cream, '#ffffff', 0.4),
    SUN: mix(CANDY.cream, '#ffffff', 0.5),
    WARM: mix(CANDY.cream, CANDY.bubblegum, 0.25),
    SHADOW: mix(CANDY.grape, CANDY.blueberry, 0.4),
    TINT: CANDY.grape,
    FIELD_NEAR: mix(EARTH.grassDark, CANDY.sky, 0.2),
    SOIL: EARTH.soil,
    RIM: CANDY.cream,
    CLOUD: [mix(CANDY.cream, CANDY.grape, 0.2), mix(CANDY.cream, '#ffffff', 0.5), mix(CANDY.cream, CANDY.sky, 0.3)],
    GRADE: [[CANDY.grape, 0.2], [CANDY.sky, 0.2], [CANDY.bubblegum, 0.15]],
    VIGNETTE: 0.22,
  }),
  night: theme({
    SKY_TOP: mix(CANDY.licorice, CANDY.blueberry, 0.25),
    SKY_MID: mix(CANDY.blackberry, CANDY.blueberry, 0.45),
    SKY_LOW: mix(CANDY.blueberry, CANDY.grape, 0.5),
    SKY_HORIZON: mix(CANDY.grape, CANDY.bubblegum, 0.35),
    SUN: mix(CANDY.cream, CANDY.sky, 0.3),
    WARM: mix(CANDY.lemon, CANDY.tangerine, 0.3),
    SHADOW: mix(CANDY.blackberry, CANDY.blueberry, 0.3),
    TINT: CANDY.blueberry,
    FIELD_NEAR: mix(EARTH.leafDark, CANDY.blackberry, 0.3),
    SOIL: EARTH.soilDark,
    RIM: CANDY.sky,
    CLOUD: [mix(CANDY.blackberry, CANDY.blueberry, 0.5), mix(CANDY.blueberry, CANDY.grape, 0.4), mix(CANDY.grape, CANDY.sky, 0.4)],
    GRADE: [[CANDY.blueberry, 0.5], [CANDY.grape, 0.35], [CANDY.blackberry, 0.45]],
    VIGNETTE: 0.5,
  }),
};

const SPRITE_RES = 3; // sprite pixels per art unit
/** Field crops and foxes are drawn bigger than on the farm, so you're down among them. */
const CROP_K = 1.7, FOX_K = 1.3, FARMER_K = 1.15;
const FILLER = ['GUMDROP_FLOWER', 'MACARON_MUSHROOM', 'MARSHMALLOW_MOUND', 'COOKIE_CACTUS', 'PEPPERMINT_PILLAR', 'DONUT_BUSH', 'SORBET_SHRUB'];

/** Turn the round's ROUND_SECS into 0..1 sunset progress. */
export const sunset = (s) => clamp(s.t / ROUND_SECS, 0, 1);

/**
 * makeCanvas(w, h) must return a canvas-like object with getContext('2d')
 * (a DOM canvas in the page, or a Node canvas in tests).
 */
export function createScene(makeCanvas, opts = {}) {
  const sprites = new Map();
  let weather = 'golden';
  let SKY_TOP, SKY_MID, SKY_LOW, SKY_HORIZON, SUN, WARM, SHADOW, FIELD_FAR, FIELD_NEAR, SOIL, TH;
  function setWeather(w) {
    weather = THEMES[w] ? w : 'golden';
    TH = THEMES[weather];
    ({ SKY_TOP, SKY_MID, SKY_LOW, SKY_HORIZON, SUN, WARM, SHADOW, FIELD_FAR, FIELD_NEAR, SOIL } = TH);
    sprites.clear(); // the light is baked into the sprites
    geo = null;
  }
  const parts = [];      // world-space particles
  const texts = [];      // floating words ("Found you!")
  const flies = [];      // butterflies
  const motes = [];      // screen-space pollen
  const popped = new Set();
  let camX = FIELD_W / 2;
  let geo = null;        // per-size layout
  let farmerAct = -1e9;
  let walkPhase = 0;
  let lastNow = 0;
  let hover = null;      // what the mouse is over (desktop): { kind, id | i }
  let farmerAt = null;   // farmer's screen spot (for the night lantern)
  let rainLeft = 1;      // 1 while it rains (snows, blows, is misty), down to 0 when it stops
  let windRun = 0;       // how far the blowing leaves have gone
  const breathAt = new Map(); // fog: when each hidden fox next puffs out a breath
  const prints = [];     // footprints in the snow: { x, z, dir, kind, side, born }
  const stepAt = new Map(); // where each walker last left a print
  let clock = 0;         // seconds, for footprints fading
  let lastRound = null;
  setWeather(opts.weather);

  // ---- Sprites -------------------------------------------------------------------

  function sprite(id, blur = false) {
    const k = id + (blur ? ':blur' : '');
    if (sprites.has(k)) return sprites.get(k);
    const crop = CROP_BY_ID[id];
    const R = blur ? 0.55 : SPRITE_RES; // blurred: drawn tiny, then scaled up soft
    const W = 140, H = 170, OX = 70, OY = 158;
    const c = makeCanvas(Math.ceil(W * R), Math.ceil(H * R));
    const x = c.getContext('2d');
    x.save();
    x.scale(R, R);
    x.translate(OX, OY);
    crop.draw(x, 1, 0.4, { ready: false, phase: 0 }); // fully grown, without the ready sparkles
    x.restore();
    // Golden hour light, baked in: warm rim from the low sun on the left,
    // a cool, dusky shade low down and on the right.
    x.globalCompositeOperation = 'source-atop';
    const rim = x.createLinearGradient(0, 0, W * R, 0);
    rim.addColorStop(0.25, rgba(TH.RIM, weather === 'golden' ? 0.45 : 0.25));
    rim.addColorStop(0.5, rgba(WARM, 0.1));
    rim.addColorStop(0.75, rgba(SHADOW, 0.12));
    rim.addColorStop(1, rgba(SHADOW, 0.3));
    x.fillStyle = rim;
    x.fillRect(0, 0, W * R, H * R);
    const low = x.createLinearGradient(0, (OY - 40) * R, 0, OY * R);
    low.addColorStop(0, rgba(SHADOW, 0));
    low.addColorStop(1, rgba(SHADOW, 0.35));
    x.fillStyle = low;
    x.fillRect(0, 0, W * R, H * R);
    if (weather === 'snow') {
      // A dusting of snow on top of everything.
      const frost = x.createLinearGradient(0, 0, 0, OY * R);
      frost.addColorStop(0, rgba(SNOW, 0.55));
      frost.addColorStop(0.45, rgba(SNOW, 0.2));
      frost.addColorStop(1, rgba(SNOW, 0));
      x.fillStyle = frost;
      x.fillRect(0, 0, W * R, H * R);
    }
    if (blur) {
      x.fillStyle = rgba(SHADOW, 0.35);
      x.fillRect(0, 0, W * R, H * R);
    }
    x.globalCompositeOperation = 'source-over';
    const sp = { c, R, OX, OY, W, H };
    sprites.set(k, sp);
    return sp;
  }

  function drawSprite(ctx, sp, x, y, k, { rot = 0, flip = 1, sy = 1, alpha = 1 } = {}) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(k * flip, k * sy);
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(sp.c, -sp.OX, -sp.OY, sp.W, sp.H);
    ctx.restore();
  }

  // ---- Layout and projection -------------------------------------------------------

  function layout(w, h) {
    if (geo && geo.w === w && geo.h === h) return geo;
    const u = Math.min(h / 560, w / 520);
    geo = { w, h, u, hy: h * 0.5, gh: h * 0.42, horizon: h * 0.43 };
    geo.far = makeFarRows(geo);
    geo.fg = makeForeground();
    geo.filler = makeFiller();
    motes.length = 0;
    for (let i = 0; i < (weather === 'rain' ? 140 : weather === 'snow' ? 160 : weather === 'wind' ? 60 : weather === 'night' ? 26 : 70); i++) {
      motes.push({ x: hash(i, 1) * w, y: hash(i, 2) * h, r: 0.8 + hash(i, 3) * 2.2, sp: 4 + hash(i, 4) * 10, ph: hash(i, 5) * TAU });
    }
    return geo;
  }

  const sc = (z) => geo.u * (0.95 + 0.85 * z);
  const syOf = (z) => geo.hy + geo.gh * z;
  const sxOf = (x, z) => geo.w / 2 + (x - camX) * sc(z);

  /** Hazy distant crop rows, pre-rendered as repeating strips. */
  function makeFarRows(g) {
    const rows = [];
    for (let r = 0; r < 4; r++) {
      const k = g.u * (0.28 + r * 0.13);
      const period = Math.ceil(900 * k);
      const hgt = Math.ceil(60 * k) + 4;
      const c = makeCanvas(period, hgt);
      const x = c.getContext('2d');
      const haze = 0.55 - r * 0.13;
      const cols = [CANDY.bubblegum, CANDY.lemon, CANDY.mint, CANDY.tangerine, CANDY.grape, CANDY.strawberry];
      for (let i = 0; i < 900; i += 14) {
        const px = i * k;
        const tall = 26 + hash(r, i) * 30;
        const stem = mix(mix(EARTH.leafDark, TH.TINT, 0.2), SKY_HORIZON, haze);
        x.fillStyle = stem;
        x.fillRect(px - 1.2 * k, hgt - tall * k, 2.4 * k, tall * k);
        x.beginPath();
        x.arc(px, hgt - tall * k, (6 + hash(i, r, 7) * 5) * k, 0, TAU);
        x.fillStyle = mix(cols[Math.floor(hash(i, r) * cols.length)], SKY_HORIZON, haze);
        x.fill();
        x.beginPath();
        x.ellipse(px + 6 * k, hgt - 6 * k, 10 * k, 7 * k, 0, 0, TAU);
        x.fillStyle = mix(mix(EARTH.leaf, TH.TINT, 0.25), SKY_HORIZON, haze);
        x.fill();
      }
      rows.push({ c, period, hgt, par: 0.3 + r * 0.14, y: g.horizon + (g.hy - g.horizon) * ((r + 1) / 4.6) });
    }
    return rows;
  }

  /** Rows of low crops between and around the hiding spots (just scenery). */
  function makeFiller() {
    const out = [];
    [0.0, 0.29, 0.59, 0.9, 1.1].forEach((z, r) => {
      for (let x = 40 + r * 30, i = 0; x < FIELD_W; x += (z > 1 ? 150 : 85) + hash(r, i, 3) * 60, i++) {
        out.push({ x, z: z + (hash(r, i, 4) - 0.5) * 0.05, id: FILLER[Math.floor(hash(r, i, 5) * FILLER.length)], size: CROP_K * (z > 1 ? 0.75 : 0.5 + hash(r, i, 6) * 0.2), flip: hash(r, i, 7) < 0.5 ? -1 : 1, ph: hash(r, i, 8) * TAU });
      }
    });
    return out;
  }

  /** Giant soft-focus stalks along the near edge (framing, not interactive). */
  function makeForeground() {
    const out = [];
    for (let x = -200, i = 0; x < FIELD_W + 400; x += 150 + hash(i, 9) * 160, i++) {
      out.push({ x, z: 1.32 + hash(i, 4) * 0.16, id: TALL[Math.floor(hash(i, 2) * TALL.length)], flip: hash(i, 5) < 0.5 ? -1 : 1, ph: hash(i, 6) * TAU });
    }
    return out;
  }

  // ---- Camera ------------------------------------------------------------------------

  function update(s, dt, w, h) {
    layout(w, h);
    const fm = s.farmer;
    const half = w / 2 / sc(0.5);
    const target = clamp(fm.x + fm.dir * 50, half, FIELD_W - half);
    camX += (target - camX) * Math.min(1, dt * 2.6);
    if (fm.walking) walkPhase += dt * 9;
    clock += dt;
    if (weather === 'snow') leavePrints(s);
    if (weather === 'wind') windRun += dt * 150 * (1 + 2.5 * gust());
    if (weather === 'fog') breathe(s);
    // Dust behind running foxes.
    for (const f of s.foxes) {
      if ((f.state === 'dash' || f.state === 'flee') && Math.random() < dt * 14) {
        parts.push({ kind: 'dust', x: f.x - f.dir * 14, z: f.z + 0.005, y: 2, vx: -f.dir * 20, vy: 12, life: 0, max: 0.6, size: 6 + Math.random() * 5 });
      }
    }
    // Particles.
    for (const p of parts) {
      p.life += dt;
      if (p.kind === 'crumb' || p.kind === 'leaf' || p.kind === 'confetti') {
        p.vy -= (p.kind === 'crumb' ? 260 : 40) * dt;
        if (p.kind !== 'crumb') p.vx += Math.sin(p.life * 6 + p.ph) * 40 * dt;
        if (p.y < 0 && p.kind === 'crumb') { p.y = 0; p.vy = Math.abs(p.vy) * 0.3; p.vx *= 0.5; }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot = (p.rot ?? 0) + (p.spin ?? 0) * dt;
    }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life > parts[i].max) parts.splice(i, 1);
    if (parts.length > 500) parts.splice(0, parts.length - 500);
    for (const tx of texts) tx.life += dt;
    for (let i = texts.length - 1; i >= 0; i--) if (texts[i].life > 1.4) texts.splice(i, 1);
    // Butterflies: a few always flutter about; startled ones fly off.
    while (flies.filter((b) => !b.leaving).length < (weather === 'golden' ? 4 : 0)) {
      const n = flies.length + Math.random() * 1000;
      flies.push({ x: camX + (Math.random() - 0.5) * 900, z: 0.2 + Math.random() * 0.7, y: 50 + Math.random() * 40, ph: n, hue: Math.floor(Math.random() * 3), leaving: false, life: 0 });
    }
    for (const b of flies) {
      b.life += dt;
      if (b.leaving) { b.y += 60 * dt; b.x += 50 * dt * b.dirx; }
      else {
        b.x += Math.sin(b.life * 0.7 + b.ph) * 40 * dt;
        b.y = 55 + Math.sin(b.life * 1.3 + b.ph) * 22;
        if (Math.abs(b.x - camX) > 1100) b.x = camX + (Math.random() - 0.5) * 900;
      }
    }
    for (let i = flies.length - 1; i >= 0; i--) if (flies[i].leaving && flies[i].life > 4) flies.splice(i, 1);
  }

  // ---- Footprints in the snow ----------------------------------------------------------
  // Everyone who walks leaves tracks: paw prints for foxes (and critters),
  // boot prints for the farmer. A fox's tracks lead to where it hid, so
  // they're a clue. Falling snow slowly fills them in.

  const PRINT_LIFE = 30;    // seconds until the snow has filled a print in
  const MAX_PRINTS = 400;

  function leavePrints(s) {
    if (s !== lastRound) { lastRound = s; prints.length = 0; stepAt.clear(); }
    const walk = (id, x, z, dir, kind, stride) => {
      const last = stepAt.get(id);
      if (!last) { stepAt.set(id, { x, z, side: 1 }); return; }
      if (Math.hypot(x - last.x, (z - last.z) * 400) < stride) return;
      last.side = -last.side;
      prints.push({ x, z, dir, kind, side: last.side, born: clock });
      last.x = x; last.z = z;
    };
    for (const f of s.foxes) {
      if (f.state === 'dash' || f.state === 'flee') walk(`f${f.id}`, f.x, f.z, f.dir, f.type === 'baby' ? 'babypaw' : 'paw', f.type === 'baby' ? 14 : 20);
      else stepAt.delete(`f${f.id}`);
    }
    for (const c of s.critters ?? []) {
      if (c.state === 'walk') walk(`c${c.id}`, c.x, c.z, c.dir, 'babypaw', 14);
      else stepAt.delete(`c${c.id}`);
    }
    const fm = s.farmer;
    if (fm.walking && s.phase !== 'intro') walk('farmer', fm.x, fm.z, fm.dir, 'boot', 26);
    else stepAt.delete('farmer');
    while (prints.length && (prints.length > MAX_PRINTS || clock - prints[0].born > PRINT_LIFE)) prints.shift();
  }

  function drawPrints(ctx, w) {
    ctx.save();
    for (const q of prints) {
      const a = 1 - (clock - q.born) / PRINT_LIFE;
      if (a <= 0) continue;
      const z = q.z + q.side * 0.008;
      const k = sc(z), sx = sxOf(q.x, z), sy = syOf(z);
      if (sx < -20 || sx > w + 20) continue;
      ctx.fillStyle = rgba(SOIL, 0.45 * a);
      ctx.beginPath();
      if (q.kind === 'boot') {
        ctx.ellipse(sx, sy, 8 * k, 2.8 * k, 0, 0, TAU);
        ctx.moveTo(sx - q.dir * 9 * k + 3.4 * k, sy);
        ctx.ellipse(sx - q.dir * 9 * k, sy, 3.4 * k, 2.4 * k, 0, 0, TAU);
      } else {
        const m = q.kind === 'babypaw' ? 0.65 : 1;
        ctx.ellipse(sx, sy, 3.6 * k * m, 1.6 * k * m, 0, 0, TAU);
        for (let i = -1; i <= 1; i++) {
          const tx = sx + q.dir * 4.6 * k * m, ty = sy + i * 1.5 * k * m;
          ctx.moveTo(tx + 1.4 * k * m, ty);
          ctx.ellipse(tx, ty, 1.4 * k * m, 0.8 * k * m, 0, 0, TAU);
        }
      }
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- Fog: puffs of breath ------------------------------------------------------------
  // A fox hiding in the crops on a cold misty morning puffs out a little
  // cloud of breath every couple of seconds: the way to find it in the fog.

  function breathe(s) {
    if (rainLeft <= 0) return;
    for (const f of s.foxes) {
      if (f.state !== 'hide') { breathAt.delete(f.id); continue; }
      const next = breathAt.get(f.id);
      if (next === undefined) { breathAt.set(f.id, clock + 0.5 + Math.random() * 1.5); continue; }
      if (clock < next) continue;
      breathAt.set(f.id, clock + 1.6 + Math.random() * 1.4);
      const baby = f.type === 'baby';
      parts.push({ kind: 'breath', x: f.x + f.dir * (baby ? 12 : 20), z: f.z + 0.004, y: baby ? 10 : 16, vx: f.dir * 16, vy: 12, life: 0, max: 1.8, size: baby ? 4 : 5.5 });
    }
  }

  /** The mist: clear around the farmer, thick further off. Eyes glint through it now and then. */
  function drawFog(ctx, s, w, h, t) {
    if (weather !== 'fog' || rainLeft <= 0) return;
    const a = rainLeft;
    const k = farmerAt?.k ?? geo.u;
    const cx = farmerAt?.x ?? w / 2, cy = (farmerAt?.y ?? h * 0.75) + 30 * k;
    const g = ctx.createRadialGradient(cx, cy, 80 * k, cx, cy, 440 * k);
    g.addColorStop(0, rgba(FOG, 0));
    g.addColorStop(0.45, rgba(FOG, 0.5 * a));
    g.addColorStop(1, rgba(FOG, 0.82 * a));
    ctx.fillStyle = g;
    ctx.fillRect(0, -h, w, h * 3);
    // Slow drifting banks of mist.
    ctx.fillStyle = rgba('#ffffff', 0.12 * a);
    for (let i = 0; i < 6; i++) {
      const bw = (260 + hash(i, 51) * 220) * geo.u;
      const span = w + bw * 2;
      const bx = ((hash(i, 52) * span + t * (6 + i * 2) * geo.u - (camX - FIELD_W / 2) * 0.2 * geo.u) % span + span) % span - bw;
      const by = syOf(0.1 + hash(i, 53) * 1.1);
      ctx.beginPath();
      ctx.ellipse(bx, by, bw, 26 * geo.u, 0, 0, TAU);
      ctx.fill();
    }
    // Eyes twinkling in the mist.
    for (const f of s.foxes) {
      if (f.state !== 'hide') continue;
      const q = (clock * 0.22 + hash(f.id, 41)) % 1;
      if (q > 0.1) continue;
      const on = Math.sin((q / 0.1) * Math.PI) * a;
      const v = foxView(f, t);
      if (!v) continue;
      const fk = sc(v.z) * FOX_K * (f.type === 'baby' ? 0.62 : 1);
      const ex = sxOf(v.x, v.z) + v.dir * 15 * fk, ey = syOf(v.z) - v.lift * sc(v.z) - 19 * fk;
      ctx.fillStyle = rgba(CANDY.lemon, on);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(ex + side * 3.2 * fk, ey, 2.2 * fk, 0, TAU);
        ctx.fill();
      }
      sparkle(ctx, ex, ey - 4 * fk, 6 * fk * on, t * 6, CANDY.cream);
    }
  }

  // ---- Reacting to round events -------------------------------------------------------

  function onEvent(e, s, now) {
    const burst = (kind, n, at, o = {}) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU;
        const v = (o.speed ?? 80) * (0.5 + Math.random());
        parts.push({ kind, x: at.x + (o.dx ?? 0), z: at.z + 0.02, y: o.y ?? 30, vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v * (o.up ?? 1.4), life: 0, max: o.max ?? 0.9 + Math.random() * 0.6, size: o.size ?? 4, color: o.colors ? o.colors[i % o.colors.length] : o.color, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 10, ph: Math.random() * TAU });
      }
    };
    switch (e.type) {
      case 'whistle': {
        for (let i = 0; i < 3; i++) parts.push({ kind: 'note', x: e.fx, z: e.fz, y: 70, vx: (e.x - e.fx) * 0.9 + (Math.random() - 0.5) * 30, vy: 30 + i * 12, life: -i * 0.12, max: 1.0, size: 9 });
        texts.push({ text: '!', x: e.x, z: e.z, y: 62, life: 0, big: true, color: CANDY.cherry });
        break;
      }
      case 'catch':
        farmerAct = now;
        burst('spark', 18, e, { colors: [CANDY.lemon, '#ffffff', CANDY.bubblegum], y: 26, speed: 120, size: 7 });
        texts.push({ text: e.fox === 'baby' ? 'Aww, found you!' : 'Found you!', x: e.x, z: e.z, y: 90, life: 0, color: CANDY.strawberry });
        break;
      case 'empty': {
        burst('leaf', 9, e, { color: EARTH.leaf, colors: [EARTH.leaf, EARTH.leafDark, CANDY.lime], y: 40, speed: 70, max: 1.4, size: 5 });
        if (weather === 'golden' && Math.random() < 0.6) flies.push({ x: e.x, z: e.z, y: 40, ph: Math.random() * 9, hue: Math.floor(Math.random() * 3), leaving: true, dirx: Math.random() < 0.5 ? -1 : 1, life: 0 });
        texts.push({ text: 'Not here…', x: e.x, z: e.z, y: 96, life: 0, small: true, color: CANDY.chocolate });
        break;
      }
      case 'munch': {
        const col = CROP_BY_ID[e.crop]?.color ?? CANDY.bubblegum;
        burst('crumb', 4, e, { colors: [col, CANDY.cookie, CANDY.lemon], y: 26, speed: 70, max: 1.2, size: 3.2 });
        break;
      }
      case 'zzz':
        parts.push({ kind: 'zzz', x: e.x + 6, z: e.z, y: 30, vx: 10, vy: 22, life: 0, max: 2.2, size: 10 });
        break;
      case 'rustle':
        burst('leaf', 3, e, { colors: [EARTH.leaf, CANDY.lime], y: 50, speed: 40, max: 1.3, size: 4.5 });
        break;
      case 'bolt': case 'escape': case 'arrive':
        burst('dust', 5, e, { y: 4, speed: 40, up: 0.5, max: 0.7, size: 9 });
        if (e.type !== 'arrive') texts.push({ text: 'Hee hee!', x: e.x, z: e.z, y: 70, life: 0, small: true, color: CHARACTER.foxDark });
        break;
      case 'spray':
        // Pee-yoo! A green cloud drifts over the farmer.
        for (let i = 0; i < 16; i++) {
          const q = i / 16;
          parts.push({ kind: 'stink', x: e.x + (e.fx - e.x) * q + (Math.random() - 0.5) * 30, z: e.z + (e.fz - e.z) * q, y: 20 + q * 40 + Math.random() * 20, vx: (Math.random() - 0.5) * 30, vy: 8 + Math.random() * 14, life: -q * 0.35, max: 2.6 + Math.random(), size: 9 + Math.random() * 6, ph: Math.random() * TAU });
        }
        texts.push({ text: 'PEE-YOO!', x: e.fx, z: e.fz, y: 120, life: -0.3, big: true, color: CANDY.lime });
        texts.push({ text: 'Pfffft!', x: e.x, z: e.z, y: 60, life: 0, small: true, color: CANDY.licorice });
        break;
      case 'flop':
        burst('dust', 4, e, { y: 4, speed: 40, up: 0.5, max: 0.7, size: 9 });
        texts.push({ text: '*faints dramatically*', x: e.x, z: e.z, y: 50, life: -0.1, small: true, color: CANDY.grape });
        break;
      case 'tada':
        burst('spark', 10, e, { colors: [CANDY.lemon, '#ffffff', CANDY.bubblegum], y: 30, speed: 90, size: 6 });
        texts.push({ text: 'Ta-da! Just kidding!', x: e.x, z: e.z, y: 70, life: 0, color: CANDY.grape });
        break;
      case 'ew':
        burst('stink', 4, e, { y: 30, speed: 30, max: 1.6, size: 8 });
        texts.push({ text: 'Ew, stinky!', x: e.x, z: e.z, y: 70, life: -0.2, color: CHARACTER.foxDark });
        break;
      case 'sneakoff':
        texts.push({ text: 'Shhh… thanks for the candy!', x: e.x, z: e.z, y: 100, life: -1.2, small: true, color: CHARACTER.foxDark });
        break;
      case 'unfreeze':
        if (e.by === 'skunk') texts.push({ text: 'Phew!', x: e.x, z: e.z, y: 110, life: 0, small: true, color: CANDY.lime });
        break;
      case 'show':
        burst('heart', 5, e, { colors: [CANDY.strawberry, CANDY.bubblegum], y: 40, speed: 50, max: 1.4, size: 6 });
        break;
      case 'end':
        for (let i = 0; i < 90; i++) {
          parts.push({ kind: 'confetti', x: camX + (Math.random() - 0.5) * 1000, z: 0.5 + Math.random() * 0.5, y: 260 + Math.random() * 120, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 30, life: 0, max: 5, size: 5, color: SPRINKLES[i % SPRINKLES.length], rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 12, ph: Math.random() * TAU });
        }
        break;
      default:
        break;
    }
  }

  // ---- Drawing ------------------------------------------------------------------------

  function draw(ctx, s, w, h, now) {
    layout(w, h);
    const t = now / 1000;
    lastNow = now;
    const p = sunset(s);
    // A rainy round's rain stops at the end, as the rainbow comes out.
    rainLeft = s.phase === 'end' ? clamp(1 - (s.t - ROUND_SECS) / 1.5, 0, 1) : 1;
    // Intro: the camera tilts down out of the sky and the crops rise up.
    const tilt = s.phase === 'intro' ? 1 - ease.inOut(s.introT / (INTRO_SECS * 0.75)) : 0;
    const lift = tilt * h * 0.55;

    drawSky(ctx, w, h, t, p, lift, s);
    ctx.save();
    ctx.translate(0, lift);
    drawHills(ctx, w, h, t, p);
    drawFarRows(ctx, w, p);
    drawGround(ctx, w, h, t, p);
    if (weather === 'rain') drawPuddles(ctx, w, t);
    if (weather === 'snow') drawPrints(ctx, w);
    drawField(ctx, s, t);
    drawParticles(ctx, t);
    drawFog(ctx, s, w, h, t);
    drawForeground(ctx, s, t);
    ctx.restore();
    drawLight(ctx, w, h, t, p, lift);
    if (s.phase === 'end') drawParade(ctx, s, t);
  }

  function sunPos(w, h, p, lift) {
    // The moon stays up high on the right; the sun sets on the left.
    if (weather === 'night') return { x: w * 0.78 - (camX - FIELD_W / 2) * 0.01 * geo.u, y: h * 0.12 + lift * 0.35, r: h * 0.05 };
    return { x: w * 0.2 - (camX - FIELD_W / 2) * 0.015 * geo.u, y: geo.horizon - h * (0.3 - 0.27 * p) + lift * 0.35, r: h * 0.06 };
  }

  function drawSky(ctx, w, h, t, p0, lift, s) {
    const p = weather === 'golden' ? p0 : 0; // only the golden-hour sky sets
    const top = mix(SKY_TOP, CANDY.licorice, 0.18 * p);
    const low = mix(SKY_LOW, CANDY.strawberry, 0.25 * p);
    const hz = geo.horizon + lift;
    const g = ctx.createLinearGradient(0, Math.min(0, lift - h * 0.4), 0, hz);
    g.addColorStop(0, top);
    g.addColorStop(0.45, mix(SKY_MID, CANDY.strawberry, 0.12 * p));
    g.addColorStop(0.78, low);
    g.addColorStop(1, mix(SKY_HORIZON, CANDY.tangerine, 0.3 * p));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (weather === 'night') drawStars(ctx, w, h, t, lift);
    if (weather === 'night') drawMoon(ctx, sunPos(w, h, p, lift), h);
    if (weather === 'rain' && s.phase === 'end') drawRainbow(ctx, w, h, lift, s.t - ROUND_SECS);
    if (weather === 'golden' || weather === 'wind') drawSun(ctx, w, h, p, lift);
    drawClouds(ctx, w, h, t, lift);
  }

  function drawSun(ctx, w, h, p, lift) {
    const sun = sunPos(w, h, p, lift);
    const glow = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.5, sun.x, sun.y, h * 0.75);
    glow.addColorStop(0, rgba(SUN, 0.75));
    glow.addColorStop(0.18, rgba(CANDY.lemon, 0.35));
    glow.addColorStop(0.5, rgba(CANDY.tangerine, 0.12));
    glow.addColorStop(1, rgba(CANDY.tangerine, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r, 0, TAU);
    const disc = ctx.createRadialGradient(sun.x - sun.r * 0.3, sun.y - sun.r * 0.3, 0, sun.x, sun.y, sun.r);
    disc.addColorStop(0, '#ffffff');
    disc.addColorStop(0.6, SUN);
    disc.addColorStop(1, mix(CANDY.lemon, CANDY.tangerine, 0.3 + 0.4 * p));
    ctx.fillStyle = disc;
    ctx.fill();
  }

  /** Twinkly stars over the night field. */
  function drawStars(ctx, w, h, t, lift) {
    for (let i = 0; i < 90; i++) {
      const x = ((hash(i, 21) * w * 1.4 - (camX - FIELD_W / 2) * 0.01 * geo.u) % w + w) % w;
      const y = lift + hash(i, 22) * geo.horizon * 0.95;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.6 + hash(i, 23)) + i));
      const r = (0.6 + hash(i, 24) * 1.4) * (geo.u + 0.3);
      ctx.fillStyle = rgba(i % 7 ? CANDY.cream : CANDY.lemon, 0.35 + 0.55 * tw);
      if (i % 11 === 0) sparkle(ctx, x, y, r * 3, t + i, CANDY.cream);
      else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    }
  }

  /** A big friendly moon with a soft glow. */
  function drawMoon(ctx, m, h, discOnly = false) {
    if (m.y < -m.r) return;
    if (discOnly) { ctx.save(); ctx.globalAlpha = 0.85; }
    const glow = ctx.createRadialGradient(m.x, m.y, m.r * 0.8, m.x, m.y, h * 0.4);
    glow.addColorStop(0, rgba(SUN, 0.45));
    glow.addColorStop(0.35, rgba(CANDY.sky, 0.12));
    glow.addColorStop(1, rgba(CANDY.sky, 0));
    if (!discOnly) {
      ctx.fillStyle = glow;
      ctx.fillRect(m.x - h * 0.4, m.y - h * 0.4, h * 0.8, h * 0.8);
    }
    const disc = ctx.createRadialGradient(m.x - m.r * 0.3, m.y - m.r * 0.3, 0, m.x, m.y, m.r);
    disc.addColorStop(0, '#ffffff');
    disc.addColorStop(1, CANDY.cream);
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba(CANDY.vanilla, 0.8);
    for (const [dx, dy, r] of [[-0.3, -0.15, 0.22], [0.25, 0.25, 0.16], [0.2, -0.35, 0.1], [-0.15, 0.4, 0.12]]) {
      ctx.beginPath();
      ctx.arc(m.x + dx * m.r, m.y + dy * m.r, r * m.r, 0, TAU);
      ctx.fill();
    }
    if (discOnly) ctx.restore();
  }

  /** When the rain stops at the end of a rainy round, a rainbow. */
  function drawRainbow(ctx, w, h, lift, a) {
    const k = clamp(a / 1.5, 0, 1);
    if (k <= 0) return;
    const cx = w * 0.55, cy = geo.horizon + lift + h * 0.05, R = Math.min(w, h * 1.6) * 0.42;
    const bands = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.sky, CANDY.grape];
    ctx.save();
    ctx.lineWidth = R * 0.045;
    bands.forEach((c, i) => {
      ctx.strokeStyle = rgba(c, 0.5 * k);
      ctx.beginPath();
      ctx.arc(cx, cy, R - i * R * 0.045, Math.PI, TAU);
      ctx.stroke();
    });
    ctx.restore();
  }

  /** Streaky clouds: pink and gold at sunset, big and grey in the rain, dark wisps at night. */
  function drawClouds(ctx, w, h, t, lift) {
    const n = weather === 'rain' ? 9 : weather === 'snow' ? 8 : weather === 'fog' ? 7 : weather === 'night' ? 4 : 6;
    const fast = weather === 'wind' ? 6 : 1;
    const big = weather === 'rain' ? 1.6 : weather === 'snow' ? 1.4 : 1;
    const alpha = weather === 'night' ? 0.6 : 1;
    for (let i = 0; i < n; i++) {
      const cw = (160 + hash(i, 1) * 220) * geo.u * big;
      const span = w + cw * 2;
      const cx = ((hash(i, 2) * span + t * (4 + i * 1.5) * fast - (camX - FIELD_W / 2) * 0.03 * geo.u) % span + span) % span - cw;
      const cy = lift + h * (weather === 'rain' || weather === 'snow' ? 0.02 + hash(i, 3) * 0.3 : 0.06 + hash(i, 3) * 0.26);
      const ch = (12 + hash(i, 4) * 10) * geo.u * big;
      const cg = ctx.createLinearGradient(0, cy - ch, 0, cy + ch);
      cg.addColorStop(0, rgba(TH.CLOUD[0], 0.55 * alpha));
      cg.addColorStop(0.6, rgba(TH.CLOUD[1], 0.75 * alpha));
      cg.addColorStop(1, rgba(TH.CLOUD[2], 0.85 * alpha));
      ctx.fillStyle = cg;
      ctx.beginPath();
      for (let j = 0; j < 4; j++) {
        const ox = (j - 1.5) * cw * 0.28;
        ctx.ellipse(cx + ox, cy + (j % 2) * ch * 0.25, cw * (0.22 + hash(i, j) * 0.12), ch * (0.6 + hash(j, i) * 0.4), 0, 0, TAU);
      }
      ctx.fill();
    }
  }

  function ridge(x, i) {
    return Math.sin(x * 0.004 + i * 2.1) * 0.55 + Math.sin(x * 0.011 + i * 5.3) * 0.25 + Math.sin(x * 0.027 + i) * 0.08;
  }

  function drawHills(ctx, w, h, t, p) {
    const layers = [
      { par: 0.05, base: geo.horizon - h * 0.02, amp: h * 0.06, col: mix(mix(CANDY.grape, CANDY.bubblegum, 0.45), SKY_HORIZON, 0.45) },
      { par: 0.12, base: geo.horizon + h * 0.015, amp: h * 0.045, col: mix(mix(EARTH.leafDark, CANDY.grape, 0.5), SKY_LOW, 0.4) },
      { par: 0.22, base: geo.horizon + h * 0.05, amp: h * 0.035, col: mix(mix(EARTH.grassDark, TH.TINT, 0.3), SKY_HORIZON, 0.25) },
    ];
    layers.forEach((L, i) => {
      const off = (camX - FIELD_W / 2) * L.par * geo.u;
      const yAt = (sx) => L.base - L.amp * (1 + ridge((sx + off) / geo.u, i));
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let sx = 0; sx <= w + 8; sx += 8) ctx.lineTo(sx, yAt(sx));
      ctx.lineTo(w, h);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, L.base - L.amp * 2, 0, geo.hy);
      g.addColorStop(0, L.col);
      g.addColorStop(1, mix(L.col, SKY_HORIZON, 0.35));
      ctx.fillStyle = g;
      ctx.fill();
      // Sunlit rim along the ridge.
      ctx.beginPath();
      for (let sx = 0; sx <= w + 8; sx += 8) (sx ? ctx.lineTo(sx, yAt(sx)) : ctx.moveTo(sx, yAt(sx)));
      ctx.strokeStyle = rgba(SUN, 0.45 - i * 0.1);
      ctx.lineWidth = 2;
      ctx.stroke();
      // Lollipop trees on the middle ridge; the Candy Castle on the far one.
      if (i === 1) {
        for (let k = 0; k < 40; k++) {
          const wx = k * 260 + hash(k, 3) * 120;
          const sx = wx * geo.u * 0.45 - off - 200 * geo.u;
          if (sx < -30 || sx > w + 30) continue;
          const y = yAt(sx) + 3;
          const r = (6 + hash(k, 8) * 5) * geo.u;
          ctx.fillStyle = mix(L.col, CANDY.chocolate, 0.25);
          ctx.fillRect(sx - geo.u, y - r * 2.4, geo.u * 2, r * 2.4);
          ctx.beginPath();
          ctx.arc(sx, y - r * 2.6, r, 0, TAU);
          ctx.fillStyle = mix(L.col, [CANDY.strawberry, CANDY.lemon, CANDY.mint][k % 3], 0.35);
          ctx.fill();
        }
      }
      if (i === 0) drawCastle(ctx, w * 0.72 - off * 0.5, yAt(w * 0.72 - off * 0.5) + 4, geo.u * 0.9, L.col);
    });
  }

  function drawCastle(ctx, x, y, k, col) {
    const c = mix(col, CANDY.bubblegum, 0.3);
    ctx.fillStyle = c;
    const tower = (tx, tw, th) => {
      ctx.fillRect(x + tx * k, y - th * k, tw * k, th * k);
      ctx.beginPath();
      ctx.moveTo(x + (tx - 2) * k, y - th * k);
      ctx.lineTo(x + (tx + tw / 2) * k, y - (th + tw * 1.3) * k);
      ctx.lineTo(x + (tx + tw + 2) * k, y - th * k);
      ctx.fill();
    };
    ctx.fillRect(x - 26 * k, y - 26 * k, 52 * k, 26 * k);
    tower(-34, 12, 40);
    tower(22, 12, 40);
    tower(-8, 16, 56);
    ctx.fillStyle = rgba(SUN, 0.5);
    ctx.fillRect(x - 2 * k, y - 46 * k, 4 * k, 6 * k);
  }

  function drawFarRows(ctx, w) {
    for (const r of geo.far) {
      const off = ((((camX - FIELD_W / 2) * r.par * geo.u) % r.period) + r.period) % r.period;
      for (let x = -off; x < w; x += r.period) ctx.drawImage(r.c, x, r.y - r.hgt);
    }
  }

  function drawGround(ctx, w, h) {
    const top = geo.hy - geo.gh * 0.12;
    const g = ctx.createLinearGradient(0, top, 0, h);
    g.addColorStop(0, FIELD_FAR);
    g.addColorStop(0.35, mix(FIELD_FAR, FIELD_NEAR, 0.45));
    g.addColorStop(1, FIELD_NEAR);
    ctx.fillStyle = g;
    ctx.fillRect(0, top, w, h - top);
    // Soft furrows across the field, and the warm light raking over it.
    for (let z = 0.05; z < 1.25; z += 0.1) {
      const y = syOf(z);
      ctx.fillStyle = rgba(SOIL, 0.12 + z * 0.06);
      ctx.fillRect(0, y, w, Math.max(1.5, 5 * sc(z)));
      ctx.fillStyle = rgba(SUN, 0.06);
      ctx.fillRect(0, y - 3 * sc(z), w, 2 * sc(z));
    }
    // Grass tufts, stable in the world (so they slide with the camera).
    for (let i = 0; i < (weather === 'snow' ? 70 : 260); i++) {
      const z = hash(i, 11) * 1.1;
      const x = hash(i, 12) * FIELD_W;
      const sx = sxOf(x, z);
      if (sx < -20 || sx > w + 20) continue;
      const y = syOf(z), k = sc(z);
      ctx.strokeStyle = mix(EARTH.grassDark, TH.TINT, 0.15 + hash(i, 13) * 0.25);
      ctx.lineWidth = 1.4 * k;
      ctx.beginPath();
      for (let b = -1; b <= 1; b++) {
        ctx.moveTo(sx + b * 3 * k, y);
        ctx.quadraticCurveTo(sx + b * 4 * k, y - 6 * k, sx + b * 7 * k, y - (9 + hash(i, b + 5) * 5) * k);
      }
      ctx.stroke();
    }
  }

  /** Rainy day: puddles that shine with the sky, and raindrops splashing in them. */
  function drawPuddles(ctx, w, t) {
    for (let i = 0; i < 26; i++) {
      const z = 0.05 + hash(i, 31) * 1.1;
      const x = hash(i, 32) * FIELD_W;
      const sx = sxOf(x, z);
      const k = sc(z), y = syOf(z);
      const rx = (24 + hash(i, 33) * 30) * k;
      if (sx < -rx || sx > w + rx) continue;
      ctx.fillStyle = rgba(mix(SKY_LOW, CANDY.sky, 0.3), 0.55);
      ctx.beginPath();
      ctx.ellipse(sx, y, rx, rx * 0.18, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba('#ffffff', 0.35);
      ctx.beginPath();
      ctx.ellipse(sx - rx * 0.3, y - rx * 0.04, rx * 0.35, rx * 0.04, 0, 0, TAU);
      ctx.fill();
      // A ring spreading out where a drop just landed.
      if (rainLeft <= 0) continue;
      const q = (t * 1.3 + hash(i, 34)) % 1;
      ctx.strokeStyle = rgba('#ffffff', 0.5 * (1 - q));
      ctx.lineWidth = Math.max(1, 1.2 * k);
      ctx.beginPath();
      ctx.ellipse(sx + (hash(i, 35) - 0.5) * rx, y, rx * 0.5 * q + 1, rx * 0.09 * q + 0.5, 0, 0, TAU);
      ctx.stroke();
    }
  }

  /** The depth-sorted middle of the scene: crop clumps, foxes, farmer. */
  function drawField(ctx, s, t) {
    const items = [];
    const fm = s.farmer;
    const breeze = (x) => Math.sin(t * 0.9 - x * 0.004) * 0.5 + 0.5;
    const shadows = [];
    for (const c of s.clumps) {
      const k = sc(c.z);
      const sx = sxOf(c.x, c.z);
      if (sx < -120 * k || sx > geo.w + 120 * k) continue;
      const rise = s.phase === 'intro' ? ease.back((s.introT - 0.5 - Math.abs(sx - geo.w / 2) / geo.w * 0.6) / 0.6) : 1;
      if (rise <= 0) continue;
      const parts4 = [
        { id: c.tall, dx: -38, dz: -0.022, flip: 1, size: 1.12, tall: true },
        { id: c.tall, dx: 40, dz: -0.026, flip: -1, size: 1.0, tall: true },
        { id: c.bush, dx: -28, dz: 0.012, flip: 1, size: 0.95 * (0.62 + 0.38 * c.full), tall: false },
        { id: c.bush, dx: 32, dz: 0.016, flip: -1, size: 0.88 * (0.62 + 0.38 * c.full), tall: false },
      ];
      for (const q of parts4) {
        const z = c.z + q.dz, x = c.x + q.dx;
        const kk = sc(z), px = sxOf(x, z), py = syOf(z);
        const ph = (c.seed % 100) + q.dx;
        let rot = (breeze(x) - 0.5) * 0.09 + Math.sin(t * 1.4 + ph) * 0.025 + windLean(x, t);
        rot += c.shake * Math.sin(t * 38 + ph) * 0.13;
        const d = x - fm.x;
        rot += part(d, z - fm.z);
        shadows.push([px, py, kk * q.size * CROP_K * (q.tall ? 1 : 0.8)]);
        items.push({ z, draw: () => drawSprite(ctx, sprite(q.id), px, py, kk * q.size * CROP_K, { rot, flip: q.flip, sy: rise }) });
      }
    }
    // Low filler crops between the hiding spots, so the field feels full.
    for (const q of geo.filler) {
      const kk = sc(q.z), px = sxOf(q.x, q.z);
      if (px < -90 * kk || px > geo.w + 90 * kk) continue;
      const rise = s.phase === 'intro' ? ease.back((s.introT - 0.45 - Math.abs(px - geo.w / 2) / geo.w * 0.6) / 0.6) : 1;
      if (rise <= 0) continue;
      const py = syOf(q.z);
      const rot = (breeze(q.x) - 0.5) * 0.08 + Math.sin(t * 1.5 + q.ph) * 0.03 + part(q.x - fm.x, q.z - fm.z) + windLean(q.x, t);
      shadows.push([px, py, kk * q.size * 0.8]);
      items.push({ z: q.z, draw: () => drawSprite(ctx, sprite(q.id), px, py, kk * q.size, { rot, flip: q.flip, sy: rise }) });
    }
    for (const f of s.foxes) {
      const v = foxView(f, t);
      if (!v) continue;
      const k = sc(v.z), px = sxOf(v.x, v.z), py = syOf(v.z);
      if (px < -100 * k || px > geo.w + 100 * k) continue;
      if (f.state !== 'hide') shadows.push([px, py, k * 0.6]);
      items.push({ z: v.z, xray: f.state === 'stunned', draw: () => drawFoxView(ctx, f, v, px, py, k, t) });
    }
    for (const c of s.critters ?? []) {
      const v = critterView(c, t);
      if (!v) continue;
      const k = sc(v.z), px = sxOf(v.x, v.z), py = syOf(v.z);
      if (px < -100 * k || px > geo.w + 100 * k) continue;
      if (c.state !== 'hide') shadows.push([px, py, k * 0.6]);
      items.push({ z: v.z, xray: c.state === 'spray' || c.state === 'flop', draw: () => drawCritterView(ctx, c, v, px, py, k, t) });
    }
    // The farmer (he hops in at the end of the intro).
    if (s.phase !== 'intro' || s.introT > 1.25) {
      const k = sc(fm.z), px = sxOf(fm.x, fm.z), py = syOf(fm.z);
      farmerAt = { x: px, y: py - 40 * k, k };
      const act = (lastNow - farmerAct) / 400;
      // He hops down into the field once the camera has arrived.
      const drop = s.phase === 'intro' ? (1 - ease.out((s.introT - 1.25) / 0.5)) * 260 : 0;
      shadows.push([px, py, k * 0.7]);
      const stinky = fm.frozen > 0 && fm.frozenBy === 'skunk';
      const puzzled = fm.frozen > 0 && fm.frozenBy === 'possum';
      items.push({
        z: fm.z + 0.004,
        xray: true,
        draw: () => {
          ctx.save();
          // Stinky: he wobbles about, holding his nose. Puzzled: he scratches his head.
          const wob = stinky ? Math.sin(t * 9) * 0.09 : puzzled ? Math.sin(t * 2.5) * 0.05 : 0;
          if (wob) { ctx.translate(px, py); ctx.rotate(wob); ctx.translate(-px, -py); }
          drawFarmer(ctx, px, py - drop * k, k * FARMER_K, t, {
            hop: fm.walking ? Math.abs(Math.sin(walkPhase)) * 0.45 : 0, dir: fm.dir, action: act >= 0 && act < 1 ? act : 0,
          });
          ctx.restore();
          if (stinky) drawStinkLines(ctx, px, py - 70 * k * FARMER_K, k, t);
          if (puzzled) drawQuestion(ctx, px + 18 * k, py - (112 + Math.sin(t * 4) * 4) * k * FARMER_K, k, t);
        },
      });
      if (stinky && Math.random() < 0.15) parts.push({ kind: 'stink', x: fm.x + (Math.random() - 0.5) * 40, z: fm.z, y: 40 + Math.random() * 40, vx: (Math.random() - 0.5) * 20, vy: 14, life: 0, max: 1.6, size: 7, ph: Math.random() * TAU });
    }
    // Long evening shadows, stretching away from the sun on the left
    // (soft round ones under a cloudy sky or the moon).
    const long = weather === 'golden';
    ctx.save();
    ctx.fillStyle = rgba(SHADOW, long ? 0.16 : 0.13);
    ctx.beginPath();
    for (const [px, py, k] of shadows) {
      const cx = px + (long ? 34 : 0) * k, rx = (long ? 46 : 30) * k;
      ctx.moveTo(cx + rx, py + 2 * k);
      ctx.ellipse(cx, py + 2 * k, rx, 6 * k, 0.03, 0, TAU);
    }
    ctx.fill();
    ctx.restore();
    drawHover(ctx, s, t, false);
    items.sort((a, b) => a.z - b.z);
    for (const it of items) it.draw();
    // Never lose the farmer (or a frozen fox) behind tall crops: a faint
    // see-through copy on top.
    ctx.save();
    ctx.globalAlpha = 0.38;
    for (const it of items) if (it.xray) it.draw();
    ctx.restore();
    drawHover(ctx, s, t, true);
  }

  /** Mouse hover (desktop): a soft golden glow on the ground under what a click would pick. */
  function drawHover(ctx, s, t, onTop) {
    if (!hover || s.phase !== 'play') return;
    let x, z, rx;
    if (hover.kind === 'clump') { const c = s.clumps[hover.i]; x = c.x; z = c.z; rx = 95; }
    else if (hover.kind === 'fox') {
      const f = s.foxes.find((g) => g.id === hover.id);
      const v = f && foxVisible(f) ? foxView(f, t) : null;
      if (!v) return;
      x = v.x; z = v.z; rx = 55;
    } else if (hover.kind === 'critter') {
      const c = s.critters?.find((g) => g.id === hover.id);
      const v = c && critterVisible(c) ? critterView(c, t) : null;
      if (!v) return;
      x = v.x; z = v.z; rx = 55;
    } else return;
    const k = sc(z), px = sxOf(x, z), py = syOf(z);
    const pulse = 0.85 + 0.15 * Math.sin(t * 5);
    ctx.save();
    if (onTop) {
      // A soft golden halo over the clump or fox (light, so it never hides anything).
      const hy = py - (hover.kind === 'clump' ? 60 : 22) * k;
      const R = (hover.kind === 'clump' ? 110 : 60) * k * pulse;
      const h = ctx.createRadialGradient(px, hy, 0, px, hy, R);
      h.addColorStop(0, rgba(SUN, 0.32));
      h.addColorStop(0.6, rgba(CANDY.lemon, 0.14));
      h.addColorStop(1, rgba(CANDY.lemon, 0));
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = h;
      ctx.beginPath();
      ctx.arc(px, hy, R, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else {
      const g = ctx.createRadialGradient(px, py, 0, px, py, rx * k * pulse);
      g.addColorStop(0, rgba(SUN, 0.85));
      g.addColorStop(0.7, rgba(CANDY.lemon, 0.5));
      g.addColorStop(1, rgba(CANDY.lemon, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, rx * k * pulse, rx * k * 0.3 * pulse, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py, rx * k * 0.85 * pulse, rx * k * 0.24 * pulse, 0, 0, TAU);
      ctx.stroke();
    }
    if (onTop && (hover.kind === 'fox' || hover.kind === 'critter')) {
      // A little music note: clicking will whistle.
      ctx.translate(px + 26 * k, py - (78 + Math.sin(t * 6) * 4) * k);
      ctx.fillStyle = CANDY.blueberry;
      note(ctx, 10 * k);
    }
    ctx.restore();
  }

  /**
   * Windy rounds: a gust every few seconds (0..1), sweeping across the field
   * from the left, dying down as the round ends.
   */
  function gust(x = 0) {
    if (weather !== 'wind') return 0;
    const P = 5.5, q = (((clock - x * 0.0008 + 1.3) % P) + P) % P / P;
    return (q < 0.3 ? Math.sin((q / 0.3) * Math.PI) : 0) * rainLeft;
  }
  /** How far the wind leans a crop over (to the right, the way it blows). */
  function windLean(x, t) {
    if (weather !== 'wind') return 0;
    return ((0.05 + 0.2 * gust(x)) + Math.sin(t * 2.2 - x * 0.01) * 0.03) * rainLeft;
  }

  /** Crops lean out of the farmer's way as he walks through, then spring back. */
  function part(dx, dz) {
    if (Math.abs(dx) > 90 || Math.abs(dz) > 0.12) return 0;
    return Math.sign(dx) * (1 - Math.abs(dx) / 90) * 0.34;
  }

  /** Where and how to draw a skunk or opossum (null when it's gone). */
  function critterView(c, t) {
    switch (c.state) {
      case 'hide': {
        let dx = 0, lift = -6, dir = c.dir;
        if (c.tell && (c.tell.kind === 'peek' || c.tell.kind === 'tail')) {
          const q = c.tell.t / c.tell.dur;
          const vis = q < 0.25 ? ease.out(q / 0.25) : q > 0.8 ? 1 - ease.out((q - 0.8) / 0.2) : 1;
          dir = c.tell.side;
          if (c.tell.kind === 'peek') { dx = c.tell.side * 62 * vis; lift = -6 + 4 * vis; }
          else dx = -c.tell.side * 50 * vis;
        }
        return { x: c.x + dx, z: c.z, lift, dir, walk: 0.2 };
      }
      case 'walk': return { x: c.x, z: c.z, lift: 0, dir: c.dir, walk: t * 1.4 };
      case 'spray': return { x: c.x, z: c.z, lift: Math.abs(Math.sin(t * 14)) * 2, dir: c.dir, walk: 0, spray: true };
      case 'flop': {
        // Over it goes, lies there (one leg twitching), then springs back up.
        const q = c.timer / FLOP_SECS;
        const flop = q < 0.15 ? ease.out(q / 0.15) : q > 0.88 ? 1 - ease.out((q - 0.88) / 0.12) : 1;
        return { x: c.x, z: c.z, lift: 0, dir: c.dir, walk: 0, flop };
      }
      default: return null;
    }
  }

  function drawCritterView(ctx, c, v, px, py, k, t) {
    const fk = k * FOX_K;
    const y = py - v.lift * k;
    if (c.kind === 'skunk') drawSkunk(ctx, px, y, fk, t, { dir: v.dir, walk: v.walk, spray: v.spray });
    else drawPossum(ctx, px, y, fk, t, { dir: v.dir, walk: v.walk, flop: v.flop ?? 0 });
  }

  /** Wavy green stink lines rising off the farmer. */
  function drawStinkLines(ctx, x, y, k, t) {
    ctx.save();
    ctx.strokeStyle = rgba(CANDY.lime, 0.85);
    ctx.lineWidth = 3 * k;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const bx = x + i * 16 * k, rise = ((t * 0.8 + i * 0.33) % 1 + 1) % 1;
      ctx.globalAlpha = 1 - rise;
      ctx.beginPath();
      for (let j = 0; j <= 8; j++) {
        const yy = y - rise * 30 * k - j * 4 * k;
        const xx = bx + Math.sin(j * 0.9 + t * 6 + i) * 4 * k;
        if (j === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /** A big bobbing question mark. */
  function drawQuestion(ctx, x, y, k, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 3) * 0.15);
    ctx.font = `800 ${Math.round(34 * k)}px "Baloo 2", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4 * k;
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = CANDY.blueberry;
    ctx.strokeText('?', 0, 0);
    ctx.fillText('?', 0, 0);
    ctx.restore();
  }

  /** Where and how to draw a fox (null when it's gone). */
  function foxView(f, t) {
    switch (f.state) {
      case 'hide': {
        let dx = 0, lift = -6, dir = f.dir, vis = 0;
        if (f.tell && (f.tell.kind === 'peek' || f.tell.kind === 'tail')) {
          const q = f.tell.t / f.tell.dur;
          vis = q < 0.25 ? ease.out(q / 0.25) : q > 0.8 ? 1 - ease.out((q - 0.8) / 0.2) : 1;
          if (f.tell.kind === 'peek') { dir = f.tell.side; dx = f.tell.side * 62 * vis; lift = -6 + 4 * vis; }
          else { dir = f.tell.side; dx = -f.tell.side * 50 * vis; }
        } else if (weather === 'wind') {
          // A gust blows its bushy tail out of the crops, downwind.
          const g = gust(f.x);
          if (g > 0.05) { dir = -1; dx = 44 * g; }
        }
        return { x: f.x + dx, z: f.z, lift, dir, walk: f.type === 'greedy' ? 0 : 0.2, munch: FOXW[f.type] };
      }
      case 'dash': return { x: f.x, z: f.z, lift: 0, dir: f.dir, walk: t * 1.9 };
      case 'flee': return { x: f.x, z: f.z, lift: Math.abs(Math.sin(t * 12)) * 4, dir: f.dir, walk: t * 2.2 };
      case 'show': return { x: f.x, z: f.z, lift: Math.abs(Math.sin(t * 7)) * 9, dir: Math.sin(t * 3) > 0 ? 1 : -1, walk: 0.3 };
      case 'stunned': return { x: f.x, z: f.z, lift: 0, dir: f.dir, walk: 0.25, stunned: true };
      case 'caught': return { x: f.x, z: f.z, lift: 0, dir: f.dir, walk: 0, caught: f.caughtT };
      default: return null;
    }
  }
  const FOXW = { greedy: true, sneaky: false, showoff: false, baby: false };

  function drawFoxView(ctx, f, v, px, py, k, t) {
    const baby = f.type === 'baby';
    if (v.caught != null) return drawBubble(ctx, f, v, px, py, k, t);
    ctx.save();
    let y = py - v.lift * k;
    if (v.munch) y += Math.abs(Math.sin(t * 9)) * 1.5 * k;
    if (v.stunned) ctx.translate(Math.sin(t * 50) * 0.8 * k, 0);
    const fk = k * FOX_K;
    drawFox(ctx, px, y, fk, t, { dir: v.dir, baby, walk: v.walk });
    if (f.carrying) drawLolly(ctx, px + v.dir * 27 * fk * (baby ? 0.62 : 1), y - 17 * fk * (baby ? 0.62 : 1), fk);
    if (v.stunned) {
      // Surprised, not hurt: little stars spin over its head.
      for (let i = 0; i < 3; i++) {
        const a = t * 5 + (i * TAU) / 3;
        sparkle(ctx, px + Math.cos(a) * 16 * fk + v.dir * 12 * fk, y - 44 * fk + Math.sin(a) * 5 * fk, 5 * fk, t * 8 + i, CANDY.lemon);
      }
    }
    ctx.restore();
  }

  function drawLolly(ctx, x, y, k) {
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = 1.6 * k;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 6 * k, y - 8 * k);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 8 * k, y - 12 * k, 5 * k, 0, TAU);
    ctx.fillStyle = CANDY.strawberry;
    ctx.fill();
    ctx.strokeStyle = CANDY.cream;
    ctx.lineWidth = 1.2 * k;
    ctx.beginPath();
    ctx.arc(x + 8 * k, y - 12 * k, 2.6 * k, 0, 4);
    ctx.stroke();
  }

  /** A caught fox floats away in a shimmering candy bubble, then pops home. */
  function drawBubble(ctx, f, v, px, py, k, t) {
    const a = v.caught;
    if (a > 2.6) {
      if (!popped.has(f.id)) {
        popped.add(f.id);
        const rise = 2.6;
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * TAU;
          parts.push({ kind: 'spark', x: f.x + rise * 40 + Math.cos(ang) * 10, z: f.z, y: 40 + rise * rise * 55 + rise * 40, vx: Math.cos(ang) * 120, vy: Math.sin(ang) * 120, life: 0, max: 0.7, size: 6, color: SPRINKLES[i % SPRINKLES.length], ph: i });
        }
      }
      return;
    }
    const up = (40 + a * a * 55 + a * 40) * k;
    const bx = px + (a * 40 + Math.sin(a * 4) * 8) * k;
    const by = py - up;
    const r = 38 * k * Math.min(1, a * 4);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(a * 2.5) * 0.25);
    drawFox(ctx, 0, 14 * k, k * 0.85, t, { dir: v.dir, baby: f.type === 'baby', walk: t * 0.5 });
    ctx.restore();
    ctx.save();
    const g = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.35, r * 0.1, bx, by, r);
    g.addColorStop(0, 'rgba(255,255,255,0.35)');
    g.addColorStop(0.7, rgba(CANDY.sky, 0.08));
    g.addColorStop(0.92, rgba(CANDY.bubblegum, 0.35));
    g.addColorStop(1, rgba(CANDY.lemon, 0.55));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 1.6 * k;
    const ring = ctx.createLinearGradient(bx - r, by - r, bx + r, by + r);
    ring.addColorStop(0, rgba(CANDY.sky, 0.9));
    ring.addColorStop(0.5, rgba(CANDY.bubblegum, 0.9));
    ring.addColorStop(1, rgba(CANDY.lemon, 0.9));
    ctx.strokeStyle = ring;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(bx - r * 0.42, by - r * 0.45, r * 0.22, r * 0.12, -0.7, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(ctx, t) {
    for (const p of parts) {
      if (p.life < 0) continue;
      const k = sc(p.z), sx = sxOf(p.x, p.z), sy = syOf(p.z) - p.y * k;
      const fade = 1 - clamp(p.life / p.max, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, fade * 1.6);
      ctx.translate(sx, sy);
      switch (p.kind) {
        case 'breath': {
          const r = p.size * k * (1 + p.life * 1.3);
          ctx.globalAlpha = fade * 0.75;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.arc(r * 0.9, -r * 0.3, r * 0.7, 0, TAU);
          ctx.fill();
          break;
        }
        case 'dust': {
          const r = p.size * k * (1 + p.life * 1.5);
          ctx.globalAlpha = fade * 0.45;
          ctx.fillStyle = weather === 'snow' ? SNOW : mix(CANDY.cookie, SUN, 0.4);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.fill();
          break;
        }
        case 'crumb': case 'confetti':
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * k, -p.size * k * 0.45, p.size * 2 * k, p.size * 0.9 * k);
          break;
        case 'leaf':
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * k, p.size * 0.45 * k, 0, 0, TAU);
          ctx.fill();
          break;
        case 'spark':
          sparkle(ctx, 0, 0, p.size * k, t * 10 + (p.ph ?? 0), p.color);
          break;
        case 'heart':
          ctx.fillStyle = p.color;
          heart(ctx, p.size * k);
          break;
        case 'note':
          ctx.fillStyle = CANDY.blueberry;
          note(ctx, p.size * k);
          break;
        case 'stink': {
          const r = p.size * k * (0.6 + p.life * 0.5);
          ctx.globalAlpha = fade * 0.55;
          ctx.fillStyle = mix(CANDY.lime, EARTH.leaf, 0.35);
          ctx.beginPath();
          ctx.arc(Math.sin(t * 3 + p.ph) * 6 * k, 0, r, 0, TAU);
          ctx.fill();
          break;
        }
        case 'zzz':
          ctx.fillStyle = rgba(CANDY.cream, 0.95);
          ctx.strokeStyle = rgba(CANDY.grape, 0.8);
          ctx.lineWidth = 2;
          ctx.font = `800 ${Math.round(p.size * k * (1 + p.life * 0.4))}px "Baloo 2", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.strokeText('z', 0, 0);
          ctx.fillText('z', 0, 0);
          break;
        default: break;
      }
      ctx.restore();
    }
    // Floating words.
    for (const tx of texts) {
      const k = sc(tx.z), sx = sxOf(tx.x, tx.z), sy = syOf(tx.z) - (tx.y + tx.life * 30) * k;
      const pop = ease.back(tx.life / 0.3);
      ctx.save();
      ctx.globalAlpha = 1 - clamp((tx.life - 1) / 0.4, 0, 1);
      ctx.translate(sx, sy);
      ctx.scale(pop, pop);
      const size = (tx.big ? 34 : tx.small ? 15 : 22) * k;
      ctx.font = `800 ${Math.round(size)}px "Baloo 2", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, size * 0.22);
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(tx.text, 0, 0);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, 0, 0);
      ctx.restore();
    }
    // Butterflies.
    for (const b of flies) {
      const k = sc(b.z), sx = sxOf(b.x, b.z), sy = syOf(b.z) - b.y * k;
      if (sx < -20 || sx > geo.w + 20) continue;
      const flap = Math.abs(Math.sin(t * 16 + b.ph));
      const col = [CANDY.sky, CANDY.bubblegum, CANDY.lemon][b.hue];
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha = b.leaving ? clamp(1 - (b.life - 3) , 0, 1) : 1;
      ctx.fillStyle = col;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * 4 * k * flap, -1 * k, 4.5 * k * flap + 0.5, 3.5 * k, side * 0.4, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = CANDY.licorice;
      ctx.fillRect(-0.7 * k, -3 * k, 1.4 * k, 6 * k);
      ctx.restore();
    }
  }

  function heart(ctx, r) {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.9);
    ctx.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.6, -r * 1.3, 0, -r * 0.4);
    ctx.bezierCurveTo(r * 0.6, -r * 1.3, r * 1.6, -r * 0.2, 0, r * 0.9);
    ctx.fill();
  }

  function note(ctx, r) {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.55, r * 0.4, -0.4, 0, TAU);
    ctx.fill();
    ctx.fillRect(r * 0.38, -r * 1.5, r * 0.18, r * 1.5);
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -r * 1.5);
    ctx.quadraticCurveTo(r * 1.1, -r * 1.1, r * 0.9, -r * 0.6);
    ctx.lineWidth = r * 0.18;
    ctx.strokeStyle = CANDY.blueberry;
    ctx.stroke();
  }

  function drawForeground(ctx, s, t) {
    const fm = s.farmer;
    for (const f of geo.fg) {
      const k = sc(f.z);
      const px = sxOf(f.x, f.z);
      if (px < -90 * k || px > geo.w + 90 * k) continue;
      const py = syOf(f.z);
      let rot = Math.sin(t * 0.9 - f.x * 0.004 + f.ph) * 0.05 + windLean(f.x, t) * 0.7;
      const d = f.x - fm.x;
      if (Math.abs(d) < 90 && fm.z > 0.8) rot += Math.sign(d) * (1 - Math.abs(d) / 90) * 0.25;
      drawSprite(ctx, sprite(f.id, true), px, py, k * 1.25, { rot, flip: f.flip });
    }
  }

  /** Light shafts, pollen, the warm grade and a soft vignette. */
  function drawLight(ctx, w, h, t, p, lift) {
    const sun = sunPos(w, h, p, lift);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (weather === 'golden' ? 7 : 0); i++) {
      const a = 0.05 + i * 0.13 + Math.sin(t * 0.25 + i * 1.7) * 0.025;
      const spread = 0.025 + hash(i, 4) * 0.035;
      const len = Math.hypot(w, h) * 1.2;
      const g = ctx.createLinearGradient(sun.x, sun.y, sun.x + Math.cos(a) * len * 0.8, sun.y + Math.sin(a) * len * 0.8);
      const strength = (0.09 + hash(i, 9) * 0.06) * (1 - 0.4 * p);
      g.addColorStop(0, rgba(SUN, strength));
      g.addColorStop(0.5, rgba(CANDY.lemon, strength * 0.4));
      g.addColorStop(1, rgba(CANDY.lemon, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sun.x, sun.y);
      ctx.lineTo(sun.x + Math.cos(a - spread) * len, sun.y + Math.sin(a - spread) * len);
      ctx.lineTo(sun.x + Math.cos(a + spread) * len, sun.y + Math.sin(a + spread) * len);
      ctx.closePath();
      ctx.fill();
    }
    if (weather === 'rain') drawRain(ctx, w, h, t);
    if (weather === 'snow') drawSnow(ctx, w, h, t);
    if (weather === 'wind') drawLeaves(ctx, w, h, t);
    // Pollen drifting in the light.
    for (const m of weather === 'golden' ? motes : []) {
      m.y -= m.sp * 0.016;
      m.x += Math.sin(t * 0.6 + m.ph) * 0.3 + 0.15;
      if (m.y < -5) m.y = h + 5;
      if (m.x > w + 5) m.x = -5;
      const tw = 0.45 + 0.55 * Math.sin(t * 2 + m.ph);
      const near = 1 - clamp(Math.hypot(m.x - sun.x, m.y - sun.y) / (w * 0.9), 0, 1);
      ctx.fillStyle = rgba(SUN, (0.25 + 0.5 * near) * tw);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * (geo.u + 0.3), 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Colour grade: golden on the sun side, rosy on the far side (cool
    // blues for rain and moonlight).
    const [g0, g1, g2] = TH.GRADE;
    const pp = weather === 'golden' ? p : 0;
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const grade = ctx.createLinearGradient(0, 0, w, h);
    grade.addColorStop(0, rgba(g0[0], g0[1]));
    grade.addColorStop(0.6, rgba(g1[0], g1[1]));
    grade.addColorStop(1, rgba(g2[0], g2[1] + 0.2 * pp));
    ctx.fillStyle = grade;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    // Vignette.
    const v = ctx.createRadialGradient(w * 0.45, h * 0.45, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.62);
    v.addColorStop(0, rgba(SHADOW, 0));
    v.addColorStop(1, rgba(SHADOW, TH.VIGNETTE + 0.12 * pp));
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    // Night: a blue dusk over everything (the moon and stars shine through).
    if (weather === 'night') {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      const dusk = ctx.createLinearGradient(0, 0, 0, h);
      dusk.addColorStop(0, rgba(mix(CANDY.blueberry, CANDY.cream, 0.55), 0.35));
      dusk.addColorStop(0.5, rgba(mix(CANDY.blueberry, CANDY.grape, 0.3), 0.5));
      dusk.addColorStop(1, rgba(mix(CANDY.blueberry, CANDY.blackberry, 0.3), 0.55));
      ctx.fillStyle = dusk;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      drawMoon(ctx, sun, h, true);
      drawFireflies(ctx, w, h, t);
    }
    // At night the farmer carries a lantern: a warm pool of light round him.
    if (weather === 'night' && farmerAt) {
      const R = 190 * farmerAt.k;
      const flick = 1 + Math.sin(t * 9) * 0.02 + Math.sin(t * 23) * 0.015;
      const lg = ctx.createRadialGradient(farmerAt.x, farmerAt.y, 0, farmerAt.x, farmerAt.y, R * flick);
      lg.addColorStop(0, rgba(WARM, 0.3));
      lg.addColorStop(0.5, rgba(CANDY.lemon, 0.1));
      lg.addColorStop(1, rgba(CANDY.lemon, 0));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(farmerAt.x, farmerAt.y, R * flick, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Soft slanting rain (screen space), easing off as the round ends. */
  function drawRain(ctx, w, h, t) {
    if (rainLeft <= 0) return;
    ctx.strokeStyle = rgba(CANDY.cream, 0.45 * rainLeft);
    ctx.lineWidth = Math.max(1, geo.u * 1.2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const m of motes) {
      const len = (10 + m.r * 6) * (geo.u + 0.3);
      const y = ((m.y + t * (420 + m.sp * 30) * (geo.u + 0.4)) % (h + 40)) - 20;
      const x = ((m.x - y * 0.18) % (w + 40) + w + 40) % (w + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * 0.18, y - len);
    }
    ctx.stroke();
  }

  /** Big soft snowflakes drifting down (screen space), stopping as the round ends. */
  function drawSnow(ctx, w, h, t) {
    if (rainLeft <= 0) return;
    ctx.fillStyle = rgba('#ffffff', 0.85 * rainLeft);
    ctx.beginPath();
    for (const m of motes) {
      const r = (1.2 + m.r * 1.1) * (geo.u + 0.3);
      const y = ((m.y + t * (26 + m.sp * 5) * (geo.u + 0.4)) % (h + 20)) - 10;
      const x = ((m.x + Math.sin(t * 0.8 + m.ph) * 14 * geo.u + t * 6) % (w + 20) + w + 20) % (w + 20) - 10;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
    ctx.fill();
  }

  /** Leaves tumbling across the screen on the wind, thicker in a gust. */
  function drawLeaves(ctx, w, h, t) {
    if (rainLeft <= 0) return;
    const g = gust();
    motes.forEach((m, i) => {
      if (i % 3 && g < 0.3 + (i % 3) * 0.2) return; // most only fly in a gust
      const x = ((m.x + windRun * (0.7 + m.sp * 0.05) * (geo.u + 0.3)) % (w + 60) + w + 60) % (w + 60) - 30;
      const y = m.y + Math.sin(t * 2.4 + m.ph) * 24 * geo.u + Math.sin(windRun * 0.01 + m.ph) * 30 * geo.u;
      const r = (3 + m.r * 1.6) * (geo.u + 0.3);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * (2 + m.sp * 0.3) + m.ph);
      ctx.globalAlpha = 0.85 * rainLeft;
      ctx.fillStyle = LEAVES[i % LEAVES.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.5, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = mix(LEAVES[i % LEAVES.length], CANDY.chocolate, 0.4);
      ctx.lineWidth = Math.max(0.8, r * 0.18);
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.restore();
    });
  }

  /** Fireflies blinking over the night field. */
  function drawFireflies(ctx, w, h, t) {
    for (const m of motes) {
      const x = m.x + Math.sin(t * 0.5 + m.ph) * 40 * geo.u;
      const y = h * 0.45 + (m.y / h) * h * 0.5 + Math.sin(t * 0.8 + m.ph * 2) * 18 * geo.u;
      const on = Math.max(0, Math.sin(t * (1.2 + m.sp * 0.08) + m.ph));
      if (on <= 0.05) continue;
      const r = (3 + m.r * 2) * (geo.u + 0.3);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      g.addColorStop(0, rgba(mix(CANDY.lemon, CANDY.lime, 0.4), 0.9 * on));
      g.addColorStop(0.3, rgba(CANDY.lime, 0.35 * on));
      g.addColorStop(1, rgba(CANDY.lime, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 3, 0, TAU);
      ctx.fill();
    }
  }

  /** Sunset: the foxes you found trot past with a candy treat each. */
  function drawParade(ctx, s, t) {
    const home = s.foxes.filter((f) => f.state === 'home' || f.state === 'caught');
    const a = s.t - ROUND_SECS;
    const k = sc(0.98) * FOX_K;
    const y = syOf(0.98) - 8 * k;
    home.forEach((f, i) => {
      const x = -60 * k + (a - 0.6) * 150 * geo.u - i * 64 * k;
      if (x < -80 * k || x > geo.w + 80 * k) return;
      const hop = Math.abs(Math.sin(t * 8 + i)) * 5 * k;
      drawFox(ctx, x, y - hop, k, t, { dir: 1, baby: f.type === 'baby', walk: t * 1.3 });
      drawLolly(ctx, x + 27 * k * (f.type === 'baby' ? 0.62 : 1), y - hop - 17 * k * (f.type === 'baby' ? 0.62 : 1), k);
    });
  }

  // ---- Taps -----------------------------------------------------------------------------

  /**
   * What a tap at screen (sx, sy) means: a fox you can see ({ kind: 'fox', id }),
   * a skunk or opossum you can see ({ kind: 'critter', id }),
   * a clump to look in ({ kind: 'clump', i }), a spot on the field
   * ({ kind: 'ground', x, z }) or nothing (null).
   */
  function hitTest(s, w, h, sx, sy) {
    layout(w, h);
    const t = lastNow / 1000;
    let best = null, bd = Infinity;
    for (const f of s.foxes) {
      if (!foxVisible(f)) continue;
      const v = foxView(f, t);
      const k = sc(v.z);
      const cx = sxOf(v.x, v.z) + v.dir * 4 * k * FOX_K, cy = syOf(v.z) - 18 * k * FOX_K;
      const d = Math.hypot(sx - cx, sy - cy);
      if (d < Math.max(36, 40 * k * FOX_K) && d < bd) { bd = d; best = { kind: 'fox', id: f.id }; }
    }
    for (const c of s.critters ?? []) {
      if (!critterVisible(c)) continue;
      const v = critterView(c, t);
      if (!v) continue;
      const k = sc(v.z);
      const cx = sxOf(v.x, v.z) + v.dir * 4 * k * FOX_K, cy = syOf(v.z) - 18 * k * FOX_K;
      const d = Math.hypot(sx - cx, sy - cy);
      if (d < Math.max(36, 40 * k * FOX_K) && d < bd) { bd = d; best = { kind: 'critter', id: c.id }; }
    }
    if (best) return best;
    // Clumps overlap (a front one's tall crops stand in front of the bushes
    // behind it), so of the clumps under the tap, pick the one whose bushes
    // are nearest, measured in its own size: small far-away clumps are as easy
    // to hit as big close ones.
    let clump = null, cd = Infinity;
    for (const c of s.clumps) {
      const k = sc(c.z), cx = sxOf(c.x, c.z), cy = syOf(c.z);
      const half = Math.max(80 * k, 70);
      if (Math.abs(sx - cx) > half || sy > cy + 16 * k || sy < cy - 120 * k) continue;
      const d = Math.hypot(sx - cx, (sy - (cy - 30 * k)) * 1.3) / k;
      if (d < cd) { cd = d; clump = c; }
    }
    if (clump) return { kind: 'clump', i: clump.i };
    if (sy < geo.hy - 12 || sy > geo.h) return null;
    const z = clamp((sy - geo.hy) / geo.gh, 0, 1);
    return { kind: 'ground', x: camX + (sx - w / 2) / sc(z), z };
  }

  return {
    update, draw, onEvent, hitTest, setWeather,
    get weather() { return weather; },
    /** Forget the last round's effects (call when a new round starts). */
    reset() { parts.length = 0; texts.length = 0; popped.clear(); hover = null; farmerAct = -1e9; prints.length = 0; stepAt.clear(); breathAt.clear(); },
    /** Windy rounds: how hard the wind is gusting right now (0..1). */
    get gustNow() { return gust(); },
    set hover(h) { hover = h; },
    get camX() { return camX; },
    set camX(v) { camX = v; },
    get particleCount() { return parts.length; },
    /** Footprints in the snow, by kind: { paw, babypaw, boot }. */
    get printCounts() { const n = { paw: 0, babypaw: 0, boot: 0 }; for (const q of prints) n[q.kind]++; return n; },
  };
}

// Fox Round-Up uses the bush and tall crop lists for its sprites.
export const SPRITE_IDS = [...TALL, ...BUSH, ...FILLER];
