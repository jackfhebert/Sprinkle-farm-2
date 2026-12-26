// Dino Dash: the art for levels 21-50. Snowy Peaks (snowmen, snowballs,
// igloos, ice, ski ramps, a big friendly snowball rolling along behind),
// Under the Sea (coral, kelp, fish, jellyfish, bubbles, currents, the
// surface up top), Space (moon rocks, meteors, planets and stars), and the
// odd ones: crops for the giant dino to hop, pillows from the dream, the
// upstairs shelf for the twin, the egg (when you're the egg), Mama Dino
// and her nest. Style (PRD §8.0): palette colours only, light from the
// top-left, darker outlines, soft shadows.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, sparkle, hash, shadow, gloss, litFill } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { drawCrop } from '../glidelab/scene.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const SNOW = mix(CANDY.cream, '#ffffff', 0.6);

/** The new worlds' colours (sky, hills, ground), for scene.js's THEMES. */
export const WORLD_THEMES = {
  fair: { sky: [CANDY.sky, CANDY.vanilla], hills: [CANDY.bubblegum, CANDY.lemon, CANDY.mint], far: CANDY.grape, grass: CANDY.lime, soil: CANDY.cookie, fair: true },
  rain: { sky: [mix(CANDY.blueberry, CANDY.grape, 0.35), mix(CANDY.sky, CANDY.cream, 0.45)], hills: [CANDY.mint, mix(CANDY.grape, '#ffffff', 0.3), CANDY.sky], far: CANDY.blueberry, grass: EARTH.grass, soil: EARTH.soilDark, rain: true },
  snow: { sky: [CANDY.sky, CANDY.cream], hills: [SNOW, mix(CANDY.sky, '#ffffff', 0.6), CANDY.cream], far: mix(CANDY.blueberry, '#ffffff', 0.5), grass: SNOW, soil: mix(CANDY.sky, CANDY.cream, 0.5), snow: true },
  sea: { sky: [mix(CANDY.sky, CANDY.mint, 0.3), CANDY.blueberry], hills: [CANDY.mint, CANDY.pistachio, CANDY.sky], far: CANDY.blueberry, grass: CANDY.vanilla, soil: mix(CANDY.caramel, CANDY.cream, 0.45), sea: true },
  deep: { sky: [CANDY.blueberry, CANDY.blackberry], hills: [CANDY.grape, CANDY.blueberry, CANDY.mint], far: CANDY.blackberry, grass: CANDY.cookie, soil: CANDY.toffee, sea: true },
  space: { sky: [CANDY.blackberry, CANDY.grape], hills: [CANDY.grape, CANDY.blueberry, CANDY.blackberry], far: CANDY.blackberry, grass: mix(CANDY.grape, '#ffffff', 0.55), soil: mix(CANDY.grape, CANDY.licorice, 0.3), stars: true, space: true },
  paper: { sky: [CANDY.vanilla, CANDY.cream], hills: [CANDY.mint, CANDY.bubblegum, CANDY.sky], far: mix(CANDY.caramel, '#ffffff', 0.5), grass: CANDY.lime, soil: mix(CANDY.cookie, '#ffffff', 0.3), paper: true },
  dream: { sky: [CANDY.grape, CANDY.bubblegum], hills: [mix(CANDY.bubblegum, '#ffffff', 0.3), mix(CANDY.grape, '#ffffff', 0.3), CANDY.sky], far: CANDY.grape, grass: mix(CANDY.mint, '#ffffff', 0.3), soil: mix(CANDY.grape, CANDY.cream, 0.4), stars: true },
};

// ---- The backdrops ---------------------------------------------------------------------------------

/**
 * What's behind the track in a new world (drawn after the sky): snowflakes
 * drifting, the sea's light and bubbles, or planets in space. Returns true
 * if the usual clouds and trees should be left out.
 */
export function drawWorldBack(ctx, th, { W, H, ground, k, x, t, surf }) {
  if (th.snow) {
    // Soft snowflakes, drifting down slowly.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 46; i++) {
      const fx = ((hash(i, 31) * (W + 100) - x * 0.15 * k + Math.sin(t * 0.7 + i) * 20) % (W + 100) + W + 100) % (W + 100) - 50;
      const fy = ((hash(i, 32) * H + t * (18 + hash(i, 33) * 16)) % H);
      ctx.beginPath(); ctx.arc(fx, fy, (1.5 + hash(i, 34) * 2.5) * k, 0, TAU); ctx.fill();
    }
    return false;
  }
  if (th.fair) {
    // A big wheel turning, striped tents, and flags along a string.
    const wx = ((900 - x * 0.05 * k) % (W + 900) + W + 900) % (W + 900) - 300, wy = ground - 210 * k, r = 135 * k;
    ctx.save(); ctx.globalAlpha = 0.75;
    ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 7 * k; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + d * 70 * k, ground); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(wx, wy, r, 0, TAU); ctx.strokeStyle = CANDY.strawberry; ctx.lineWidth = 6 * k; ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = t * 0.2 + (i / 8) * TAU, px = wx + Math.cos(a) * r, py = wy + Math.sin(a) * r;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(px, py); ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 3 * k; ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py + 12 * k, 17 * k, 0, Math.PI); ctx.closePath(); ctx.fillStyle = SPRINKLES[i % SPRINKLES.length]; ctx.fill(); outline(ctx, SPRINKLES[i % SPRINKLES.length], 1.2);
    }
    ball(ctx, wx, wy, 13 * k, CANDY.lemon);
    for (let i = 0; i < 5; i++) {
      const c = [CANDY.cherry, CANDY.blueberry, CANDY.tangerine][i % 3], tx = ((i * 430 - x * 0.2 * k) % (W + 500) + W + 500) % (W + 500) - 200, tw = 90 * k, th2 = 95 * k, y0 = ground - 40 * k;
      for (let j = 0; j < 6; j++) { ctx.fillStyle = j % 2 ? '#ffffff' : c; ctx.beginPath(); ctx.moveTo(tx - tw + (j * tw) / 3, y0 + 45 * k); ctx.lineTo(tx - tw + (j * tw) / 3, y0 - th2 * 0.4); ctx.lineTo(tx, y0 - th2); ctx.lineTo(tx - tw + ((j + 1) * tw) / 3, y0 - th2 * 0.4); ctx.lineTo(tx - tw + ((j + 1) * tw) / 3, y0 + 45 * k); ctx.fill(); }
      ball(ctx, tx, y0 - th2, 6 * k, CANDY.lemon, { line: 1 });
    }
    ctx.restore();
    const fy = ground - 395 * k;
    for (let i = -1; i < W / 34 + 2; i++) { const fx = i * 34 - ((x * 0.12 * k) % 34), j = i + Math.floor((x * 0.12 * k) / 34), sag = Math.sin(((fx % 340) / 340) * Math.PI) * 14; ctx.beginPath(); ctx.moveTo(fx, fy + sag); ctx.lineTo(fx + 26, fy + sag); ctx.lineTo(fx + 13, fy + sag + 24); ctx.closePath(); ctx.fillStyle = SPRINKLES[((j % SPRINKLES.length) + SPRINKLES.length) % SPRINKLES.length]; ctx.fill(); }
    return false;
  }
  if (th.rain) {
    // Soft slanting raindrops, and a rainbow peeping out.
    ctx.save(); ctx.globalAlpha = 0.3;
    [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.blueberry].forEach((c, i) => { ctx.beginPath(); ctx.arc(W * 0.65, ground + 60 * k, (330 - i * 14) * k, Math.PI, 0); ctx.strokeStyle = c; ctx.lineWidth = 14 * k; ctx.stroke(); });
    ctx.restore();
    ctx.strokeStyle = rgba(CANDY.cream, 0.65); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      const fx = ((hash(i, 31) * (W + 100) - x * 0.3 * k) % (W + 100) + W + 100) % (W + 100) - 50, fy = (hash(i, 32) * H + t * (260 + hash(i, 33) * 90)) % H;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx - 4 * k, fy + 13 * k); ctx.stroke();
    }
    return false;
  }
  if (th.sea) {
    // Rays of light from the surface, the surface itself, bubbles rising.
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const rx = ((i * 330 - x * 0.08 * k) % (W + 400) + W + 400) % (W + 400) - 200;
      ctx.beginPath(); ctx.moveTo(rx, surf); ctx.lineTo(rx + 60 * k, surf); ctx.lineTo(rx + 180 * k, ground); ctx.lineTo(rx + 90 * k, ground); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    }
    ctx.restore();
    // Above the surface: a little sky.
    if (surf > 0) {
      const g = ctx.createLinearGradient(0, 0, 0, surf);
      g.addColorStop(0, CANDY.sky); g.addColorStop(1, mix(CANDY.sky, '#ffffff', 0.5));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, surf);
    }
    ctx.beginPath(); ctx.moveTo(0, surf + 6);
    for (let sx = 0; sx <= W + 20; sx += 20) ctx.lineTo(sx, surf + Math.sin(sx / 40 + t * 2 - x * 0.02) * 4 * k);
    ctx.lineTo(W, surf + 8 * k); ctx.lineTo(0, surf + 8 * k); ctx.closePath();
    ctx.fillStyle = rgba(CANDY.cream, 0.55); ctx.fill();
    for (let i = 0; i < 22; i++) {
      const bx = ((hash(i, 41) * (W + 80) - x * 0.3 * k) % (W + 80) + W + 80) % (W + 80) - 40;
      const span = Math.max(40, ground - surf);
      const by = ground - ((hash(i, 42) * span + t * (30 + hash(i, 43) * 30)) % span);
      ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 4, by, (2 + hash(i, 44) * 4) * k, 0, TAU);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    return true;
  }
  if (th.space) {
    // Planets far off, drifting by.
    const pl = [[CANDY.tangerine, 46, 0.1], [CANDY.mint, 26, 0.55], [CANDY.bubblegum, 34, 0.3]];
    pl.forEach(([c, r, yk], i) => {
      const px = ((i * 620 + 300 - x * (0.03 + i * 0.01) * k) % (W + 400) + W + 400) % (W + 400) - 200;
      const py = ground * (0.18 + yk * 0.5);
      ball(ctx, px, py, r * k, c);
      if (i === 0) {
        ctx.save(); ctx.translate(px, py); ctx.scale(1, 0.28);
        ctx.beginPath(); ctx.arc(0, 0, r * 1.7 * k, 0, TAU); ctx.strokeStyle = rgba(CANDY.lemon, 0.8); ctx.lineWidth = 5 * k; ctx.stroke();
        ctx.restore();
      }
    });
    return true;
  }
  if (th.paper) {
    // Paper: faint lines, like a page.
    ctx.strokeStyle = rgba(CANDY.sky, 0.25); ctx.lineWidth = 1;
    for (let ly = 40; ly < ground; ly += 34 * k) { ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly); ctx.stroke(); }
    return false;
  }
  return false;
}

// ---- Things in the way --------------------------------------------------------------------------------

/** Draws a new world's thing at (x, y) (ground level, its left edge). Returns false if it isn't one. */
export function drawWorldThing(ctx, o, x, y, t, world = {}) {
  const seed = Math.floor(o.x);
  const cx = x + o.w / 2;
  switch (o.kind) {
    case 'tower': {
      // Four toy blocks, one on another, with a sleepy face on top.
      shadow(ctx, cx + 3, y + 2, o.w * 0.7, 6, 0.25);
      for (let i = 0; i < 4; i++) {
        const c = SPRINKLES[(seed + i) % SPRINKLES.length], h = o.top / 4, by = y - (i + 1) * h, off = Math.sin(seed + i * 2) * 3;
        ctx.beginPath(); ctx.roundRect(x + off, by, o.w, h - 1, 7); ctx.fillStyle = litFill(ctx, cx, by + h / 2, h * 0.7, c); ctx.fill(); outline(ctx, c, 2);
        if (i === 3) { eyes(ctx, cx + off, by + h * 0.42, 8, 3.4, t); smile(ctx, cx + off, by + h * 0.66, 5); } else { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = `800 ${Math.round(h * 0.62)}px "Baloo 2", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ABC'[2 - i], cx + off, by + h * 0.54); }
      }
      return true;
    }
    case 'snowman': {
      shadow(ctx, cx + 3, y + 2, o.w * 0.6, 5, 0.25);
      ball(ctx, cx, y - 20, 22, SNOW);
      ball(ctx, cx, y - 52, 16, SNOW);
      ball(ctx, cx, y - 74, 11, SNOW);
      // A scarf, coal buttons, a carrot nose, a smile.
      ctx.fillStyle = CANDY.cherry; ctx.fillRect(cx - 12, y - 66, 24, 5); ctx.fillRect(cx + 4, y - 66, 5, 14);
      for (const by of [-58, -48]) ball(ctx, cx, y + by, 2.2, CANDY.licorice, { glossy: false, line: 0 });
      eyes(ctx, cx + 1, y - 77, 4, 2, t);
      ctx.beginPath(); ctx.moveTo(cx + 3, y - 73); ctx.lineTo(cx + 14, y - 71); ctx.lineTo(cx + 3, y - 70); ctx.closePath();
      ctx.fillStyle = CANDY.tangerine; ctx.fill();
      smile(ctx, cx + 1, y - 68, 3.5);
      return true;
    }
    case 'snowball': {
      const r = o.w / 2, cy = y - r;
      shadow(ctx, cx + 3, y + 2, r * 0.9, 5, 0.25);
      ball(ctx, cx, cy, r, SNOW);
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, TAU); ctx.clip();
      for (let i = 0; i < 6; i++) {
        const a = -(o.spin ?? 0) + i * 1.05, d = (0.3 + hash(seed, i) * 0.5) * r;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 4, 0, TAU); ctx.fillStyle = rgba(CANDY.sky, 0.35); ctx.fill();
      }
      ctx.restore();
      gloss(ctx, cx - 8, cy - 9, 8);
      if (o.rolling && !o.hit) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 3; i++) { const k = (t * 3 + i / 3) % 1; ctx.beginPath(); ctx.arc(x + o.w + 4 + k * 26, y - 4 - k * 8, 3 + k * 5, 0, TAU); ctx.fill(); }
      }
      return true;
    }
    case 'igloo': {
      // A long tunnel of snow blocks: duck under the roof.
      const top = y - o.top, low = y - o.bottom;
      shadow(ctx, cx, y + 2, o.w * 0.55, 6, 0.2);
      ctx.beginPath();
      ctx.moveTo(x - 10, low); ctx.lineTo(x - 10, top + 30);
      ctx.quadraticCurveTo(x - 10, top, x + 40, top);
      ctx.lineTo(x + o.w - 40, top);
      ctx.quadraticCurveTo(x + o.w + 10, top, x + o.w + 10, top + 30);
      ctx.lineTo(x + o.w + 10, low); ctx.closePath();
      ctx.fillStyle = litFill(ctx, x + 30, top + 20, o.w, SNOW); ctx.fill(); outline(ctx, mix(CANDY.sky, SNOW, 0.4), 1.6);
      // Block lines.
      ctx.strokeStyle = rgba(CANDY.sky, 0.6); ctx.lineWidth = 1.4;
      for (let ry = top + 26; ry < low - 4; ry += 26) { ctx.beginPath(); ctx.moveTo(x - 8, ry); ctx.lineTo(x + o.w + 8, ry); ctx.stroke(); }
      for (let bx = x + 20; bx < x + o.w; bx += 40) { ctx.beginPath(); ctx.moveTo(bx, top + 2); ctx.lineTo(bx, top + 26); ctx.stroke(); }
      // The dark tunnel underneath, and icicles on the edge.
      ctx.fillStyle = rgba(CANDY.blueberry, 0.35); ctx.fillRect(x - 10, low, o.w + 20, 6);
      ctx.fillStyle = mix(CANDY.sky, '#ffffff', 0.4);
      for (let ix = x; ix < x + o.w; ix += 24) { ctx.beginPath(); ctx.moveTo(ix, low); ctx.lineTo(ix + 5, low + 9 + hash(ix, seed) * 6); ctx.lineTo(ix + 10, low); ctx.fill(); }
      return true;
    }
    case 'coral': {
      const c = [CANDY.strawberry, CANDY.tangerine, CANDY.grape][seed % 3];
      shadow(ctx, cx + 3, y + 2, o.w * 0.6, 5, 0.25);
      ctx.lineCap = 'round';
      const branch = (x0, y0, a, len, w, d) => {
        const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
        ctx.strokeStyle = shade(c, 0.18); ctx.lineWidth = w + 2.5;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        if (d > 0) { branch(x1, y1, a - 0.5, len * 0.72, w * 0.75, d - 1); branch(x1, y1, a + 0.45, len * 0.7, w * 0.75, d - 1); }
        else ball(ctx, x1, y1, w * 0.7, mix(c, '#ffffff', 0.3), { glossy: false, line: 0.6 });
      };
      branch(cx, y, -Math.PI / 2, 38, 11, 2);
      return true;
    }
    case 'kelp': {
      // Tall swaying seaweed.
      for (let j = 0; j < 3; j++) {
        const bx = x + 6 + j * 11;
        ctx.beginPath(); ctx.moveTo(bx - 4, y);
        for (let k = 1; k <= 8; k++) { const yy = y - (o.top * k) / 8; ctx.lineTo(bx - 4 + Math.sin(t * 1.5 + k * 0.7 + j) * 5 * (k / 8), yy); }
        for (let k = 8; k >= 0; k--) { const yy = y - (o.top * k) / 8 + (k === 8 ? 6 : 0); ctx.lineTo(bx + 5 + Math.sin(t * 1.5 + k * 0.7 + j) * 5 * (k / 8), yy); }
        ctx.closePath();
        const c = [CANDY.lime, CANDY.mint, EARTH.leaf][j];
        ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.2);
      }
      return true;
    }
    case 'fish': {
      const fy = y - (o.bottom + o.top) / 2 + Math.sin(t * 3 + seed) * 2;
      const c = [CANDY.tangerine, CANDY.lemon, CANDY.bubblegum][seed % 3];
      // Facing the dino (left), tail wagging.
      const wag = Math.sin(t * 9 + seed) * 5;
      ctx.beginPath(); ctx.moveTo(cx + 18, fy); ctx.lineTo(cx + 32, fy - 12 + wag); ctx.lineTo(cx + 32, fy + 12 + wag); ctx.closePath();
      ctx.fillStyle = shade(c, 0.1); ctx.fill(); outline(ctx, c, 1.2);
      oval(ctx, cx - 2, fy, 24, 18, c);
      ctx.strokeStyle = rgba(CANDY.cream, 0.7); ctx.lineWidth = 3;
      for (const sx of [2, 10]) { ctx.beginPath(); ctx.moveTo(cx + sx, fy - 15); ctx.lineTo(cx + sx, fy + 15); ctx.stroke(); }
      eyes(ctx, cx - 12, fy - 4, 0.1, 3, t);
      smile(ctx, cx - 18, fy + 5, 3);
      return true;
    }
    case 'jelly': {
      // A jellyfish: a soft bell, dangly ribbons, a happy face.
      const top = y - o.top, bot = y - o.bottom;
      const c = [CANDY.bubblegum, CANDY.grape, CANDY.sky][seed % 3];
      ctx.strokeStyle = rgba(c, 0.8); ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const rx = cx - 14 + i * 9;
        ctx.beginPath(); ctx.moveTo(rx, bot - 14);
        ctx.quadraticCurveTo(rx + Math.sin(t * 3 + i) * 6, bot, rx + Math.sin(t * 3 + i + 1) * 4, bot + 10);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - 24, bot - 12);
      ctx.bezierCurveTo(cx - 26, top - 4, cx + 26, top - 4, cx + 24, bot - 12);
      ctx.quadraticCurveTo(cx, bot - 4, cx - 24, bot - 12);
      ctx.closePath();
      ctx.fillStyle = rgba(c, 0.85); ctx.fill(); outline(ctx, c, 1.4);
      gloss(ctx, cx - 9, top + 10, 7);
      eyes(ctx, cx, bot - 26, 6, 2.4, t);
      smile(ctx, cx, bot - 18, 4);
      return true;
    }
    case 'rock': {
      // A space rock floating by, with a sleepy smile.
      const cy = y - (o.bottom + o.top) / 2 + Math.sin(t * 1.6 + seed) * 3;
      const r = (o.top - o.bottom) / 2 + 2;
      ctx.beginPath();
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + t * 0.2; const rr = r * (0.85 + hash(seed, i) * 0.3); ctx.lineTo(cx + Math.cos(a) * rr * 1.15, cy + Math.sin(a) * rr); }
      ctx.closePath();
      const col = mix(CANDY.grape, CANDY.cream, 0.35);
      ctx.fillStyle = litFill(ctx, cx - 8, cy - 8, r * 2, col); ctx.fill(); outline(ctx, col, 1.6);
      for (let i = 0; i < 3; i++) ball(ctx, cx - 12 + i * 12, cy + 8 - (i % 2) * 14, 4, shade(col, 0.1), { glossy: false, line: 0.6 });
      eyes(ctx, cx + 2, cy - 4, 6, 2.4, t, true);
      smile(ctx, cx + 2, cy + 4, 4);
      return true;
    }
    case 'meteor': {
      // A marshmallow meteor: it falls from the sky with a sparkly tail, then sits there smiling.
      const drop = o.drop ?? 0;
      const dy = -drop * 460, dx = drop * 120;
      if (drop > 0) {
        ctx.strokeStyle = rgba(CANDY.lemon, 0.5); ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx + dx, y - 22 + dy); ctx.lineTo(cx + dx + 24, y - 22 + dy - 90); ctx.stroke();
        sparkle(ctx, cx + dx + 14, y - 22 + dy - 55, 6, t * 3, CANDY.cream);
      } else shadow(ctx, cx + 3, y + 2, o.w * 0.6, 5, 0.25);
      ctx.save(); ctx.translate(dx, dy);
      oval(ctx, cx, y - 20, 22, 20, CANDY.cream);
      ctx.beginPath(); ctx.ellipse(cx, y - 34, 15, 4, 0, 0, TAU); ctx.fillStyle = rgba(CANDY.tangerine, 0.5); ctx.fill();
      eyes(ctx, cx, y - 22, 6, 2.4, t);
      smile(ctx, cx, y - 14, 4, drop > 0);
      ctx.restore();
      return true;
    }
    case 'crop': {
      // A crop for the giant dino to hop (not stomp).
      shadow(ctx, cx + 2, y + 2, 16, 4, 0.22);
      drawCrop(ctx, cx, y - 20, 26, ['berry', 'corn', 'lolly'][seed % 3], t);
      return true;
    }
    default:
      return false;
  }
}

/** A thing the giant dino stomped: squished flat, with a smile. */
export function drawSquashed(ctx, o, x, y) {
  const c = [CANDY.cherry, CANDY.grape, CANDY.tangerine, CANDY.mint][Math.floor(o.x) % 4];
  oval(ctx, x + o.w / 2, y - 4, o.w / 2 + 8, 5, c);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 6 + i * (o.w / 4), y - 6, 1.8, 1.8);
}

/** In the dream, a bumped thing turns into a fat soft pillow. */
export function drawPillow(ctx, o, x, y, t) {
  const cx = x + o.w / 2, w = Math.max(48, o.w + 10), h = 26;
  const by = y - (o.bottom ?? 0);
  shadow(ctx, cx + 3, y + 2, w * 0.5, 5, 0.2);
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, by - 4);
  ctx.quadraticCurveTo(cx - w / 2 - 6, by - h / 2, cx - w / 2, by - h);
  ctx.quadraticCurveTo(cx, by - h - 8, cx + w / 2, by - h);
  ctx.quadraticCurveTo(cx + w / 2 + 6, by - h / 2, cx + w / 2, by - 4);
  ctx.quadraticCurveTo(cx, by + 4, cx - w / 2, by - 4);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, cx - 10, by - h, w, mix(CANDY.bubblegum, '#ffffff', 0.55)); ctx.fill();
  outline(ctx, CANDY.bubblegum, 1.4);
  sparkle(ctx, cx + w / 2 - 6, by - h - 4, 4, t * 2, CANDY.cream);
}

/** A bubble to ride. */
export function drawBubble(ctx, x, y, t, r = 30) {
  const wob = Math.sin(t * 3) * 1.5;
  ctx.beginPath(); ctx.ellipse(x, y, r + wob, r - wob, 0, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
}

/** A current: streaks of little bubbles going up (or down), across x0..x1 (screen). */
export function drawCurrent(ctx, x0, x1, top, bottom, up, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x0, top, x1 - x0, 0);
  const span = Math.max(10, bottom - top);
  for (let i = 0; i < Math.max(4, (x1 - x0) / 26); i++) {
    const bx = x0 + hash(i, 7) * (x1 - x0);
    let k = (hash(i, 8) + t * 0.8) % 1;
    if (!up) k = 1 - k;
    const by = bottom - k * span;
    ctx.beginPath(); ctx.arc(bx, by, 2 + hash(i, 9) * 3, 0, TAU);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, by + (up ? 8 : -8)); ctx.lineTo(bx, by + (up ? 22 : -22));
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.stroke();
  }
}

/** A trampoline, x0..x1 on the ground at y (screen); dip 1 just after a bounce. */
export function drawTramp(ctx, x0, x1, y, k, dip) {
  const cx = (x0 + x1) / 2, w = (x1 - x0) / 2;
  for (const d of [-1, 1]) { ctx.strokeStyle = CANDY.blueberry; ctx.lineWidth = 6 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + d * w * 0.8, y - 14 * k); ctx.lineTo(cx + d * w * 0.95, y + 4 * k); ctx.stroke(); }
  oval(ctx, cx, y - 14 * k + dip * 7 * k, w, 11 * k, CANDY.bubblegum, { line: 2.4 * k });
  oval(ctx, cx, y - 15 * k + dip * 10 * k, w * 0.8, 6.5 * k, CANDY.lemon, { glossy: false, line: 1 });
}
/** A conveyor belt, its arrows going along (on) or back. */
export function drawBelt(ctx, x0, x1, y, k, t, on) {
  const c = on ? CANDY.lime : CANDY.tangerine, h = 17 * k, step = 46 * k, way = on ? 1 : -1;
  ctx.beginPath(); ctx.roundRect(x0, y - 3 * k, x1 - x0, h, h / 2); ctx.fillStyle = CANDY.licorice; ctx.fill(); outline(ctx, CANDY.licorice, 1.5);
  ctx.save(); ctx.clip(); ctx.strokeStyle = c; ctx.lineWidth = 5 * k; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const off = ((t * 150 * k * way) % step + step) % step;
  for (let px = Math.max(-step, x0 - step) - (Math.max(-step, x0 - step) - x0) % step + off; px < Math.min(x1 + step, x1); px += step) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px + 8 * k * way, y + h / 2 - 3 * k); ctx.lineTo(px, y + h - 6 * k); ctx.stroke(); }
  ctx.restore();
}
/** A balloon to float off with (its string end at x, y). */
export function drawBalloon(ctx, x, y, k, t, c = CANDY.cherry) {
  const s = Math.sin(t * 1.8) * 4 * k;
  ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - s, y - 20 * k, x + s, y - 40 * k); ctx.stroke();
  oval(ctx, x + s, y - 64 * k, 21 * k, 26 * k, c, { line: 1.8 * k });
}
/** A big candy magnet, points up. */
export function drawMagnet(ctx, x, y, k, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(Math.sin(t * 3) * 0.12); ctx.lineCap = 'butt';
  for (const [w, c] of [[17, shade(CANDY.cherry, 0.3)], [13, CANDY.cherry]]) { ctx.beginPath(); ctx.moveTo(-15, -20); ctx.lineTo(-15, 0); ctx.arc(0, 0, 15, Math.PI, 0, true); ctx.lineTo(15, -20); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
  for (const d of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.fillRect(d * 15 - 6.5, -22, 13, 9); }
  ctx.restore();
}
/** The umbrella, its handle at (x, y). */
export function drawUmbrella(ctx, x, y, k, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(Math.sin(t * 2.4) * 0.09);
  ctx.strokeStyle = CANDY.chocolate; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
  for (let i = 0; i < 6; i++) { const a0 = Math.PI + (i / 6) * Math.PI, a1 = a0 + Math.PI / 6, c = i % 2 ? CANDY.cream : CANDY.strawberry; ctx.beginPath(); ctx.moveTo(0, -84); ctx.quadraticCurveTo(Math.cos(a0) * 46, -50 + Math.sin(a0) * 36, Math.cos(a0) * 48, -44); ctx.quadraticCurveTo((Math.cos(a0) + Math.cos(a1)) * 24, -54, Math.cos(a1) * 48, -44); ctx.quadraticCurveTo(Math.cos(a1) * 46, -50 + Math.sin(a1) * 36, 0, -84); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.4); }
  ball(ctx, 0, -85, 4, CANDY.lemon, { line: 1 });
  ctx.restore();
}
/** Gusts: curly streaks going the way the wind blows (push: more than 1 along, less back). */
export function drawGusts(ctx, W, top, ground, k, x, t, push) {
  const way = push >= 1 ? 1 : -1, a = Math.min(1, Math.abs(push - 1) * 4);
  if (a < 0.08) return;
  ctx.save(); ctx.globalAlpha = a * 0.75; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * k; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const px = ((hash(i, 71) * (W + 300) + t * 420 * way * k - x * 0.4 * k) % (W + 300) + W + 300) % (W + 300) - 150, py = top + (0.1 + hash(i, 72) * 0.75) * (ground - top), l = (60 + hash(i, 73) * 70) * k;
    ctx.beginPath(); ctx.moveTo(px - way * l, py); ctx.lineTo(px, py); ctx.arc(px, py - 9 * k, 9 * k, Math.PI / 2, way > 0 ? -Math.PI * 0.75 : Math.PI * 1.75, way > 0); ctx.stroke();
  }
  ctx.restore();
}
/** The dark, with a pool of light round (x, y). */
export function drawDark(ctx, W, H, x, y, r, a) {
  const g = ctx.createRadialGradient(x, y, r * 0.55, x, y, r * 1.15);
  g.addColorStop(0, rgba(CANDY.blackberry, 0)); g.addColorStop(1, rgba(CANDY.blackberry, 0.86 * a));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
/** A few fireflies wandering round (x, y). */
export function drawFireflies(ctx, x, y, k, t, seed, r = 40) {
  for (let i = 0; i < 3; i++) {
    const px = x + Math.cos(t * (0.9 + i * 0.3) + seed + i * 2) * r * k, py = y + Math.sin(t * (1.2 + i * 0.2) + seed * 2 + i) * r * 0.6 * k;
    const g = ctx.createRadialGradient(px, py, 0, px, py, 17 * k); g.addColorStop(0, rgba(CANDY.lemon, 0.75)); g.addColorStop(1, rgba(CANDY.lemon, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 17 * k, 0, TAU); ctx.fill();
    ctx.fillStyle = CANDY.lemon; ctx.beginPath(); ctx.arc(px, py, 3 * k, 0, TAU); ctx.fill();
  }
}
/** Ice on the ground, x0..x1 at y (screen): a pale shiny strip. */
export function drawIce(ctx, x0, x1, y, k, t) {
  ctx.fillStyle = rgba(mix(CANDY.sky, '#ffffff', 0.55), 0.9);
  ctx.fillRect(x0, y - 2, x1 - x0, 8 * k);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  for (let sx = x0 + 20; sx < x1 - 20; sx += 70 * k) { ctx.beginPath(); ctx.moveTo(sx, y + 2); ctx.lineTo(sx + 22 * k, y + 2); ctx.stroke(); }
  sparkle(ctx, x0 + (x1 - x0) * (0.3 + 0.4 * ((Math.sin(t * 0.8) + 1) / 2)), y - 4, 5 * k, t * 2, CANDY.cream);
}

/** The ski jump's flags at the top of a ramp (screen x, y; scaled k). */
export function drawSkiFlags(ctx, x, y, k) {
  for (const [dx, c] of [[-8, CANDY.cherry], [8, CANDY.blueberry]]) {
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2 * k;
    ctx.beginPath(); ctx.moveTo(x + dx * k, y); ctx.lineTo(x + dx * k, y - 40 * k); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx * k, y - 40 * k); ctx.lineTo(x + (dx + 16) * k, y - 34 * k); ctx.lineTo(x + dx * k, y - 28 * k); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
  }
}

/** Twin Dinos: the upstairs floor (a candy shelf), from x0 to x1 at y (screen). */
export function drawShelf(ctx, x0, x1, y, k) {
  const g = ctx.createLinearGradient(0, y, 0, y + 22 * k);
  g.addColorStop(0, CANDY.caramel); g.addColorStop(1, shade(CANDY.caramel, 0.25));
  ctx.fillStyle = g; ctx.fillRect(x0, y, x1 - x0, 22 * k);
  ctx.fillStyle = CANDY.strawberry; ctx.fillRect(x0, y, x1 - x0, 5 * k);
  ctx.fillStyle = rgba(CANDY.cream, 0.6);
  for (let sx = x0 - (x0 % (30 * k)); sx < x1; sx += 30 * k) ctx.fillRect(sx, y, 12 * k, 5 * k);
}

/** You're the egg: a speckled egg, rolling (angle a), feet at (x, y), size s. */
export function drawEgg(ctx, x, y, s, a, t, opts = {}) {
  shadow(ctx, x, y + 2, 22 * s * (opts.shadow ?? 1), 6 * s * (opts.shadow ?? 1), 0.22);
  if (opts.blink) return;
  ctx.save();
  ctx.translate(x, y - 30 * s); ctx.scale(s, s);
  ctx.save(); ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.bezierCurveTo(20, -30, 26, 4, 24, 12);
  ctx.bezierCurveTo(22, 28, -22, 28, -24, 12);
  ctx.bezierCurveTo(-26, 4, -20, -30, 0, -30);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -8, -12, 40, mix(CANDY.mint, '#ffffff', 0.45)); ctx.fill();
  outline(ctx, CANDY.mint, 1.6);
  for (let i = 0; i < 7; i++) ball(ctx, Math.cos(i * 2.4) * 14, Math.sin(i * 2.4) * 16, 3, SPRINKLES[i % SPRINKLES.length], { glossy: false, line: 0.5 });
  ctx.restore();
  // The face stays the right way up (peeking through a crack).
  eyes(ctx, 6, -4, 5, 2.8, t);
  smile(ctx, 8, 6, 4, !!opts.happy || !!opts.air);
  ctx.restore();
}

/** Mama Dino's nest, at the flag (feet at x, y). */
export function drawNest(ctx, x, y, t) {
  shadow(ctx, x, y + 2, 70, 10, 0.25);
  // Twigs of pretzel and licorice, woven round.
  ctx.beginPath(); ctx.ellipse(x, y - 14, 66, 22, 0, 0, TAU);
  ctx.fillStyle = litFill(ctx, x - 20, y - 26, 110, CANDY.cookie); ctx.fill(); outline(ctx, CANDY.cookie, 1.6);
  ctx.strokeStyle = shade(CANDY.cookie, 0.25); ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const a = -0.3 + i * 0.12; ctx.beginPath(); ctx.moveTo(x - 60 + i * 14, y - 4); ctx.quadraticCurveTo(x - 50 + i * 14, y - 26, x - 40 + i * 14 + Math.sin(a) * 4, y - 30); ctx.stroke(); }
  // Two little eggs waiting.
  for (const [dx, c] of [[-20, CANDY.bubblegum], [14, CANDY.sky]]) oval(ctx, x + dx, y - 36, 11, 14, mix(c, '#ffffff', 0.35));
  sparkle(ctx, x + 40, y - 56, 6, t * 2, CANDY.lemon);
}

/** The big friendly snowball that rolls along behind on the ski jump level (centre x, ground y). */
export function drawChaser(ctx, x, y, r, t) {
  shadow(ctx, x, y + 2, r * 0.9, 8, 0.25);
  ball(ctx, x, y - r, r, SNOW);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y - r, r - 1, 0, TAU); ctx.clip();
  for (let i = 0; i < 8; i++) { const a = -t * 4 + i * 0.8; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.6, y - r + Math.sin(a) * r * 0.6, 6, 0, TAU); ctx.fillStyle = rgba(CANDY.sky, 0.3); ctx.fill(); }
  ctx.restore();
  eyes(ctx, x + r * 0.3, y - r * 1.2, 9, 4, t);
  smile(ctx, x + r * 0.3, y - r * 0.85, 10, true);
  ctx.beginPath(); ctx.moveTo(x + r * 0.35, y - r * 1.05); ctx.lineTo(x + r * 0.35 + 22, y - r * 1.0); ctx.lineTo(x + r * 0.35, y - r * 0.95); ctx.closePath();
  ctx.fillStyle = CANDY.tangerine; ctx.fill();
}
