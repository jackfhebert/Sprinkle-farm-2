// Fox Round-Up how-to: the pages of the intro and the little looping
// animations on them, drawn with the real game art. Each demo is a pure
// drawing function demo(ctx, w, h, t) in CSS pixels, looping every few
// seconds, so the intro shows rather than tells (the players are 7 and 10).

import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { mix, sparkle, ease } from '../art/kit.js';
import { CROP_BY_ID, drawCrop } from '../art/crops.js';
import { drawFox, drawFarmer } from '../art/characters.js';

/** The intro pages: a title, one or two short lines, and demo tiles. */
export const PAGES = [
  {
    title: 'Fox Round-Up!',
    text: 'Cheeky foxes are sneaking into the candy field to nibble the crops. Find them all before the sun sets!',
    tiles: [{ demo: 'field', wide: true }],
  },
  {
    title: 'Spot the clues',
    text: 'Foxes hide in the crops, but they can’t keep still. Watch for:',
    tiles: [
      { demo: 'rustle', label: 'Rustling crops' },
      { demo: 'peek', label: 'A peeking nose' },
      { demo: 'tail', label: 'A fluffy tail' },
      { demo: 'zzz', label: 'Sleepy snores' },
    ],
  },
  {
    title: 'Catch them!',
    text: 'Nobody gets hurt: caught foxes float home in a candy bubble.',
    tiles: [
      { demo: 'look', label: 'Click a clump of crops to look inside' },
      { demo: 'whistle', label: 'Click a fox you can see to whistle. It freezes, so go get it!' },
    ],
  },
  {
    title: 'Meet the foxes',
    text: 'Find as many as you can before sunset!',
    tiles: [
      { demo: 'greedy', label: 'Greedy: too busy munching to run' },
      { demo: 'sneaky', label: 'Sneaky: runs off when you come close' },
      { demo: 'showoff', label: 'Show-off: dances out in the open' },
      { demo: 'baby', label: 'Baby: fast asleep. Tiptoe over!' },
    ],
  },
];

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
/** 0→1 over [a, b] of the loop. */
const seg = (u, a, b) => clamp01((u - a) / (b - a));
/** Up, hold, down: 0 → 1 → 0 across [a, b]. */
const bump = (u, a, b) => {
  const q = seg(u, a, b);
  return q < 0.25 ? ease.out(q / 0.25) : q > 0.75 ? 1 - ease.out((q - 0.75) / 0.25) : q > 0 ? 1 : 0;
};

const TALL = CROP_BY_ID.LOLLIPOP_SUNFLOWER;
const BUSH = CROP_BY_ID.DONUT_BUSH;
const SUN = mix(CANDY.cream, CANDY.lemon, 0.25);

/** Warm golden-hour backdrop with a strip of field; returns the ground line y. */
function backdrop(ctx, w, h, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mix(CANDY.bubblegum, CANDY.grape, 0.25));
  g.addColorStop(0.55, mix(CANDY.tangerine, CANDY.bubblegum, 0.3));
  g.addColorStop(0.62, mix(CANDY.lemon, CANDY.vanilla, 0.45));
  g.addColorStop(0.64, mix(EARTH.grassLight, CANDY.tangerine, 0.3));
  g.addColorStop(1, mix(EARTH.grassDark, CANDY.caramel, 0.3));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const sx = w * 0.16, sy = h * 0.3, r = Math.min(w, h) * 0.09;
  const glow = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, Math.max(w, h) * 0.6);
  glow.addColorStop(0, rgba(SUN, 0.6));
  glow.addColorStop(0.3, rgba(CANDY.lemon, 0.18));
  glow.addColorStop(1, rgba(CANDY.lemon, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, TAU);
  ctx.fillStyle = SUN;
  ctx.fill();
  return h * 0.86;
}

/** The back of a clump (a tall crop) and its front (two bushes), with a shake. */
function clumpBack(ctx, x, y, s, t, shake = 0) {
  const r = shake * Math.sin(t * 40) * 0.12;
  drawCrop(ctx, TALL, x - 16 * s, y - 4 * s, s * 1.05, 1, t, { sway: 0.6 + shake * 2, phase: r * 20 });
}
function clumpFront(ctx, x, y, s, t, shake = 0) {
  for (const [dx, k, ph] of [[-14, 0.95, 0], [16, 0.88, 2]]) {
    ctx.save();
    ctx.translate(x + dx * s, y);
    ctx.rotate(shake * Math.sin(t * 38 + ph) * 0.14);
    drawCrop(ctx, BUSH, 0, 0, s * k, 1, t, { sway: 0.5, phase: ph });
    ctx.restore();
  }
}

function text(ctx, str, x, y, size, color, pop = 1) {
  if (pop <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  ctx.font = `800 ${Math.round(size)}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size * 0.22);
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(str, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(str, 0, 0);
  ctx.restore();
}

function bubble(ctx, x, y, r, t, baby = false) {
  drawFox(ctx, x, y + r * 0.45, (r / 38) * 0.85, t, { dir: 1, baby, walk: t * 0.5 });
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,0.35)');
  g.addColorStop(0.7, rgba(CANDY.sky, 0.08));
  g.addColorStop(0.92, rgba(CANDY.bubblegum, 0.35));
  g.addColorStop(1, rgba(CANDY.lemon, 0.55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = rgba(CANDY.bubblegum, 0.9);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.42, y - r * 0.45, r * 0.22, r * 0.12, -0.7, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill();
}

function note(ctx, x, y, r) {
  ctx.fillStyle = CANDY.blueberry;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.55, r * 0.4, -0.4, 0, TAU);
  ctx.fill();
  ctx.fillRect(x + r * 0.38, y - r * 1.5, r * 0.18, r * 1.5);
}

function stars(ctx, x, y, s, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * 5 + (i * TAU) / 3;
    sparkle(ctx, x + Math.cos(a) * 14 * s, y + Math.sin(a) * 4 * s, 5 * s, t * 8 + i, CANDY.lemon);
  }
}

function zees(ctx, x, y, s, t) {
  for (let i = 0; i < 3; i++) {
    const q = ((t * 0.45 + i / 3) % 1);
    ctx.save();
    ctx.globalAlpha = Math.sin(q * Math.PI);
    text(ctx, 'z', x + q * 16 * s + i * 2, y - q * 46 * s, (12 + q * 8) * s, CANDY.grape);
    ctx.restore();
  }
}

function crumbs(ctx, x, y, s, t) {
  for (let i = 0; i < 5; i++) {
    const q = (t * 1.3 + i / 5) % 1;
    const dx = (i - 2) * 7 * s * q * 2;
    const dy = -Math.sin(q * Math.PI) * 18 * s;
    ctx.fillStyle = SPRINKLES[i % SPRINKLES.length];
    ctx.save();
    ctx.globalAlpha = 1 - q;
    ctx.translate(x + dx, y + dy);
    ctx.rotate(q * 6 + i);
    ctx.fillRect(-2.4 * s, -1 * s, 4.8 * s, 2 * s);
    ctx.restore();
  }
}

// ---- The demos ----------------------------------------------------------------

const DEMOS = {
  /** Page 1: the field, a fox peeking out of one clump and a tail from another. */
  field(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t);
    const s = h / 150;
    const u = (t % 4) / 4;
    const peek = bump(u, 0.05, 0.6);
    const tail = bump(u, 0.45, 0.95);
    clumpBack(ctx, w * 0.32, y - 4 * s, s * 0.9, t);
    drawFox(ctx, w * 0.32 + peek * 30 * s, y - 4 * s, s * 0.9, t, { dir: 1 });
    clumpFront(ctx, w * 0.32, y - 4 * s, s * 0.9, t);
    clumpBack(ctx, w * 0.72, y - 8 * s, s * 0.85, t);
    drawFox(ctx, w * 0.72 + tail * 26 * s, y - 8 * s, s * 0.85, t, { dir: -1 });
    clumpFront(ctx, w * 0.72, y - 8 * s, s * 0.85, t);
    drawFarmer(ctx, w * 0.1, y + 4 * s, s * 0.95, t, { dir: 1 });
    if (peek > 0.5) text(ctx, '?', w * 0.32 + 40 * s, y - 52 * s, 22 * s, CANDY.cherry, ease.back(seg(u, 0.12, 0.22)));
  },
  rustle(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 120, u = (t % 2.4) / 2.4;
    const shake = bump(u, 0.1, 0.55);
    clumpBack(ctx, w / 2, y, s, t, shake);
    clumpFront(ctx, w / 2, y, s, t, shake);
    if (shake > 0) {
      for (let i = 0; i < 4; i++) {
        const q = seg(u, 0.12 + i * 0.05, 0.7);
        ctx.fillStyle = [EARTH.leaf, CANDY.lime][i % 2];
        ctx.beginPath();
        ctx.ellipse(w / 2 + (i - 1.5) * 20 * s * (0.5 + q), y - 40 * s - q * 20 * s + q * q * 40 * s, 4 * s, 2 * s, q * 6 + i, 0, TAU);
        ctx.fill();
      }
    }
  },
  peek(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 120, u = (t % 2.6) / 2.6;
    const p = bump(u, 0.1, 0.8);
    clumpBack(ctx, w / 2, y, s, t);
    drawFox(ctx, w / 2 + p * 24 * s, y - 2 * s + (1 - p) * 4 * s, s, t, { dir: 1, walk: 0.2 });
    clumpFront(ctx, w / 2, y, s, t);
  },
  tail(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 120, u = (t % 2.6) / 2.6;
    const p = bump(u, 0.1, 0.8);
    clumpBack(ctx, w / 2, y, s, t);
    drawFox(ctx, w / 2 - p * 26 * s, y, s, t * 2.5, { dir: 1, walk: 0 });
    clumpFront(ctx, w / 2, y, s, t);
  },
  zzz(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 120;
    clumpBack(ctx, w / 2, y, s, t);
    clumpFront(ctx, w / 2, y, s, t);
    zees(ctx, w / 2 + 6 * s, y - 50 * s, s, t);
  },
  /** Farmer walks into a clump, it shakes, and out floats a fox in a bubble. */
  look(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 130, u = (t % 4) / 4;
    const cx = w * 0.62;
    const walk = ease.inOut(seg(u, 0.05, 0.4));
    const shake = bump(u, 0.4, 0.55);
    const found = seg(u, 0.55, 1);
    // The tap: a little ring where you click.
    if (u < 0.12) {
      ctx.strokeStyle = rgba('#ffffff', 1 - u / 0.12);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, y, 40 * s * (0.6 + u * 3), 10 * s * (0.6 + u * 3), 0, 0, TAU);
      ctx.stroke();
    }
    clumpBack(ctx, cx, y, s, t, shake);
    clumpFront(ctx, cx, y, s, t, shake);
    drawFarmer(ctx, w * 0.12 + walk * (cx - w * 0.2 - w * 0.12), y + 6 * s, s, t, { dir: 1, hop: walk < 1 && walk > 0 ? Math.abs(Math.sin(t * 9)) * 0.4 : 0 });
    if (found > 0) {
      const a = found * 1.6;
      bubble(ctx, cx + a * 20 * s, y - 40 * s - a * 34 * s, 26 * s * Math.min(1, found * 5), t);
      text(ctx, 'Found you!', cx, y - 86 * s, 16 * s, CANDY.strawberry, ease.back(seg(u, 0.55, 0.65)));
    }
  },
  /** A fox runs past; the whistle freezes it; the farmer walks over; bubble. */
  whistle(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 130, u = (t % 4.4) / 4.4;
    const run = seg(u, 0, 0.25);
    const fx = w * 0.95 - run * w * 0.3;
    const frozen = u >= 0.25 && u < 0.72;
    const caught = seg(u, 0.72, 1);
    const fmx = w * 0.12 + ease.inOut(seg(u, 0.42, 0.72)) * (fx - w * 0.12 - 40 * s);
    if (caught <= 0) {
      ctx.save();
      if (frozen) ctx.translate(Math.sin(t * 50) * 0.8, 0);
      drawFox(ctx, fx, y, s, t, { dir: -1, walk: u < 0.25 ? t * 1.9 : 0.3 });
      ctx.restore();
      if (frozen) {
        stars(ctx, fx - 10 * s, y - 44 * s, s, t);
        text(ctx, '!', fx, y - 58 * s, 26 * s, CANDY.cherry, ease.back(seg(u, 0.25, 0.32)));
      }
    } else {
      bubble(ctx, fx + caught * 20 * s, y - 30 * s - caught * 50 * s, 26 * s * Math.min(1, caught * 5), t);
    }
    // Notes fly from the farmer to the fox.
    const n = seg(u, 0.2, 0.4);
    if (n > 0 && n < 1) {
      for (let i = 0; i < 3; i++) {
        const q = clamp01(n * 1.3 - i * 0.15);
        note(ctx, fmx + 20 * s + (fx - fmx - 20 * s) * q, y - 60 * s - Math.sin(q * Math.PI) * 18 * s, 8 * s);
      }
    }
    drawFarmer(ctx, fmx, y + 6 * s, s, t, { dir: 1, hop: u > 0.42 && u < 0.72 ? Math.abs(Math.sin(t * 9)) * 0.4 : 0 });
  },
  greedy(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 120;
    clumpBack(ctx, w / 2 + 10 * s, y - 4 * s, s * 0.9, t);
    clumpFront(ctx, w / 2 + 10 * s, y - 4 * s, s * 0.9, t);
    drawFox(ctx, w / 2 - 22 * s, y + 6 * s + Math.abs(Math.sin(t * 9)) * 1.5 * s, s, t, { dir: 1, walk: 0 });
    crumbs(ctx, w / 2 + 6 * s, y - 14 * s, s, t);
  },
  sneaky(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 120, u = (t % 2.2) / 2.2;
    const x = -40 * s + u * (w + 80 * s);
    drawFox(ctx, x, y, s, t, { dir: 1, walk: t * 1.9 });
    for (let i = 1; i <= 3; i++) {
      ctx.fillStyle = rgba(mix(CANDY.cookie, SUN, 0.4), 0.4 / i);
      ctx.beginPath();
      ctx.arc(x - (20 + i * 12) * s, y - 4 * s, (5 + i * 2) * s, 0, TAU);
      ctx.fill();
    }
    text(ctx, 'Hee hee!', Math.min(w - 50 * s, Math.max(50 * s, x)), y - 46 * s, 12 * s, CANDY.toffee);
  },
  showoff(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 120;
    const hop = Math.abs(Math.sin(t * 7)) * 10 * s;
    drawFox(ctx, w / 2, y - hop, s, t, { dir: Math.sin(t * 3) > 0 ? 1 : -1, walk: 0.3 });
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.6 + i / 3) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(q * Math.PI);
      ctx.translate(w / 2 + (i - 1) * 30 * s, y - 50 * s - q * 30 * s);
      ctx.fillStyle = [CANDY.strawberry, CANDY.bubblegum][i % 2];
      const r = 6 * s;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.9);
      ctx.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.6, -r * 1.3, 0, -r * 0.4);
      ctx.bezierCurveTo(r * 0.6, -r * 1.3, r * 1.6, -r * 0.2, 0, r * 0.9);
      ctx.fill();
      ctx.restore();
    }
  },
  baby(ctx, w, h, t) {
    const y = backdrop(ctx, w, h, t), s = h / 120;
    const breathe = 1 + Math.sin(t * 2) * 0.03;
    ctx.save();
    ctx.translate(w / 2, y);
    ctx.scale(breathe, 1 / breathe);
    drawFox(ctx, 0, 0, s * 1.3, 2.0, { dir: 1, baby: true, walk: 0 }); // t fixed mid-blink: eyes closed
    ctx.restore();
    zees(ctx, w / 2 + 14 * s, y - 26 * s, s, t);
  },
};

export const DEMO_NAMES = Object.keys(DEMOS);

/** Draw demo `name` into a w×h area at time t (seconds). */
export function drawDemo(ctx, name, w, h, t) {
  const d = DEMOS[name];
  if (!d) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  d(ctx, w, h, t);
  ctx.restore();
}
