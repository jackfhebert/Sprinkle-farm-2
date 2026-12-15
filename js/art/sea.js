// The sea between the islands, and the friendly things that pass by on it now
// and then: a candy pirate ship, a whale (its spout is full of sprinkles), a
// big purple octopus waving hello, and (rarely) the old sea legends, made
// friendly for little ones: a giant smiling Kraken playing with a toy boat,
// Scylla's six silly sea-dragon heads, and Charybdis the whirlpool, who
// burps up bubbles. They're scenery only; nothing they do touches the farm.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH, SPRINKLES } from './palette.js';
import { ball, outline, litFill, shade, mix, rrect, gloss, sparkle, hash } from './kit.js';

const TAU = Math.PI * 2;

/** Sea colours, mixed from the palette. */
export const SEA = Object.freeze({
  deep: mix(CANDY.blueberry, CANDY.sky, 0.55),
  mid: mix(CANDY.sky, CANDY.mint, 0.25),
  shallow: mix(CANDY.mint, CANDY.sky, 0.45),
  glint: mix('#ffffff', CANDY.sky, 0.15),
});

/** Everything that can sail or swim past, for the art lab and tests. */
export const VISITOR_KINDS = Object.freeze(['ship', 'whale', 'octopus', 'kraken', 'scylla', 'charybdis']);
export const VISITOR_NAMES = Object.freeze({ ship: 'Pirate ship', whale: 'Whale', octopus: 'Octopus', kraken: 'Kraken', scylla: 'Scylla', charybdis: 'Charybdis' });

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/**
 * The sea filling the screen. (ox, oy) is where tile (0, 0) is on screen and
 * T the tile width, so the little waves stay put under the islands as the
 * camera moves.
 */
export function drawSea(ctx, w, h, t, ox = 0, oy = 0, T = 48) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, SEA.deep);
  g.addColorStop(0.55, SEA.mid);
  g.addColorStop(1, SEA.shallow);
  ctx.fillStyle = g;
  ctx.fillRect(-10, -10, w + 20, h + 20);
  // Long, soft ripples of light drifting across the water, anchored to the
  // world so they stay put under the islands as the camera moves.
  const step = Math.max(26, T * 0.9);
  const y0 = Math.floor(-oy / step) - 1;
  const rows = Math.ceil(h / step) + 2;
  const seg = Math.max(10, step * 0.35);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [alpha, width, shift] of [[0.16, Math.max(2, step * 0.09), 0], [0.34, Math.max(1, step * 0.035), 0.5]]) {
    ctx.strokeStyle = rgba(SEA.glint, alpha);
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let j = 0; j < rows; j++) {
      const gy = y0 + j;
      const by = oy + (gy + shift * 0.35 + hash(gy, 3) * 0.3) * step;
      const ph = hash(gy, 4) * TAU;
      const k = (TAU / (step * (5 + hash(gy, 5) * 4)));
      let drawing = false;
      for (let sx = -seg; sx <= w + seg; sx += seg) {
        const wx = sx - ox;
        // Break each ripple into dashes of varied length, so it reads as light on water.
        const on = Math.sin(wx * k * 0.55 + ph * 2 + t * 0.25 + shift * 3) > (shift ? 0.45 : 0.1);
        const yy = by + Math.sin(wx * k + ph + t * (0.6 + hash(gy, 6) * 0.4)) * step * 0.12;
        if (on) { drawing ? ctx.lineTo(sx, yy) : ctx.moveTo(sx, yy); drawing = true; } else drawing = false;
      }
    }
    ctx.stroke();
  }
  // A few twinkling glints.
  const gs = step * 2.2;
  const gx0 = Math.floor(-ox / gs) - 1, gy0 = Math.floor(-oy / gs) - 1;
  for (let j = 0; j < h / gs + 2; j++) for (let i = 0; i < w / gs + 2; i++) {
    const gx = gx0 + i, gy = gy0 + j;
    if (hash(gx, gy, 8) < 0.6) continue;
    const tw = Math.sin(t * (1.5 + hash(gx, gy, 9)) + hash(gx, gy, 10) * TAU);
    if (tw < 0.3) continue;
    sparkle(ctx, ox + (gx + hash(gx, gy, 11)) * gs, oy + (gy + hash(gx, gy, 12)) * gs, Math.max(2, step * 0.12) * tw, Math.PI / 2, rgba('#ffffff', 0.8));
  }
}

/** Ripples where something sits in the water (x, y: the waterline). */
function ripples(ctx, x, y, rx, t) {
  ctx.save();
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const q = (t * 0.6 + i * 0.5) % 1;
    ctx.strokeStyle = rgba('#ffffff', 0.55 * (1 - q));
    ctx.beginPath();
    ctx.ellipse(x, y, rx * (0.85 + q * 0.5), rx * (0.2 + q * 0.1), 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw a visitor with its waterline at (x, y), at scale s (art is authored
 * for a 64-unit tile). dir: 1 heading right, -1 heading left.
 */
export function drawVisitor(ctx, kind, x, y, s, t, dir = 1) {
  const draw = DRAW[kind];
  if (!draw) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  draw(ctx, t);
  ctx.restore();
}

// ---- The pirate ship -----------------------------------------------------------
// A jolly candy pirate ship: a chocolate hull with a caramel stripe,
// peppermint-striped sails and a bubblegum flag with a heart on it.

function drawShip(ctx, t) {
  const rock = Math.sin(t * 1.4) * 0.05;
  ripples(ctx, 0, 0, 62, t);
  // Wake behind it.
  ctx.fillStyle = rgba('#ffffff', 0.45);
  for (let i = 0; i < 4; i++) {
    const q = (t * 0.8 + i / 4) % 1;
    ctx.beginPath();
    ctx.ellipse(-70 - q * 60, 2 + q * 2, 8 * (1 - q) + 2, 3 * (1 - q) + 1, 0, 0, TAU);
    ctx.fill();
  }
  ctx.save();
  ctx.rotate(rock);
  ctx.translate(0, Math.sin(t * 2) * 2);
  // Masts.
  for (const [mx, mh] of [[-14, 96], [24, 78]]) {
    ctx.fillStyle = litFill(ctx, mx, -mh / 2, 6, CANDY.caramel);
    rrect(ctx, mx - 2.5, -mh - 6, 5, mh, 2);
    ctx.fill();
    outline(ctx, CANDY.caramel, 1.2);
  }
  // Sails: peppermint stripes, bellied out by the wind.
  const sail = (mx, top, bot, wid) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mx - wid / 2, top);
    ctx.quadraticCurveTo(mx + wid * 0.15, (top + bot) / 2, mx - wid / 2, bot);
    ctx.lineTo(mx + wid / 2, bot);
    ctx.quadraticCurveTo(mx + wid * 0.85, (top + bot) / 2, mx + wid / 2, top);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = CANDY.cherry;
    for (let k = 0; k < 5; k++) ctx.fillRect(mx - wid, top + k * ((bot - top) / 5) + (bot - top) / 10, wid * 2, (bot - top) / 10);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(mx - wid / 2, top);
    ctx.quadraticCurveTo(mx + wid * 0.15, (top + bot) / 2, mx - wid / 2, bot);
    ctx.lineTo(mx + wid / 2, bot);
    ctx.quadraticCurveTo(mx + wid * 0.85, (top + bot) / 2, mx + wid / 2, top);
    ctx.closePath();
    outline(ctx, CANDY.cherry, 1.3);
  };
  sail(-14, -92, -30, 40);
  sail(24, -74, -30, 32);
  // Flag: bubblegum, with a heart, flapping.
  const flap = Math.sin(t * 6) * 3;
  ctx.beginPath();
  ctx.moveTo(-12, -102);
  ctx.quadraticCurveTo(0, -106 + flap, 12, -100 + flap * 0.5);
  ctx.lineTo(12, -88 + flap * 0.5);
  ctx.quadraticCurveTo(0, -94 + flap, -12, -90);
  ctx.closePath();
  ctx.fillStyle = CANDY.bubblegum;
  ctx.fill();
  outline(ctx, CANDY.bubblegum, 1.2);
  ctx.fillStyle = CANDY.strawberry;
  ctx.beginPath();
  ctx.arc(-2, -97 + flap * 0.6, 2.4, 0, TAU);
  ctx.arc(2, -97 + flap * 0.6, 2.4, 0, TAU);
  ctx.moveTo(-4.2, -96 + flap * 0.6);
  ctx.lineTo(0, -91 + flap * 0.6);
  ctx.lineTo(4.2, -96 + flap * 0.6);
  ctx.fill();
  // Hull: chocolate, curving up at both ends, with a caramel stripe.
  ctx.beginPath();
  ctx.moveTo(-62, -30);
  ctx.lineTo(56, -30);
  ctx.quadraticCurveTo(70, -32, 66, -42);
  ctx.quadraticCurveTo(60, -10, 38, 4);
  ctx.lineTo(-42, 4);
  ctx.quadraticCurveTo(-58, -6, -62, -30);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, -14, 60, CANDY.chocolate);
  ctx.fill();
  outline(ctx, CANDY.chocolate, 1.6);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = CANDY.caramel;
  ctx.fillRect(-70, -24, 150, 6);
  // Portholes.
  for (const px of [-30, -6, 18]) ball(ctx, px, -11, 4.5, CANDY.vanilla, { line: 1.1 });
  ctx.restore();
  gloss(ctx, -20, -18, 26, 0.35);
  ctx.restore();
  // The sea laps over the bottom of the hull.
  ctx.fillStyle = rgba(SEA.mid, 0.85);
  ctx.beginPath();
  ctx.ellipse(-2, 4, 58, 6, 0, 0, TAU);
  ctx.fill();
}

// ---- The whale -------------------------------------------------------------------
// A big blueberry whale gliding along, smiling, blowing a spout of water
// full of sprinkles every few seconds.

function drawWhale(ctx, t) {
  const bob = Math.sin(t * 1.1) * 2.5;
  ripples(ctx, 0, 0, 58, t);
  ctx.save();
  ctx.translate(0, bob);
  // Tail fluke, rising and dipping behind.
  const flick = Math.sin(t * 1.6) * 0.25;
  ctx.save();
  ctx.translate(-56, -6);
  ctx.rotate(-0.3 + flick);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-10, -10, -24, -22);
  ctx.quadraticCurveTo(-16, -12, -8, -14);
  ctx.quadraticCurveTo(-14, -2, -28, 0);
  ctx.quadraticCurveTo(-12, 4, 0, 6);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -12, -6, 16, CANDY.blueberry);
  ctx.fill();
  outline(ctx, CANDY.blueberry, 1.4);
  ctx.restore();
  // Body: a big rounded back above the water.
  ctx.beginPath();
  ctx.moveTo(-60, 0);
  ctx.quadraticCurveTo(-50, -40, 4, -42);
  ctx.quadraticCurveTo(54, -42, 60, -4);
  ctx.lineTo(60, 2);
  ctx.lineTo(-60, 2);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -6, -24, 56, CANDY.blueberry);
  ctx.fill();
  outline(ctx, CANDY.blueberry, 1.6);
  // Creamy belly line, and a few spots.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = mix(CANDY.cream, CANDY.sky, 0.25);
  ctx.beginPath();
  ctx.ellipse(18, 2, 44, 12, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba('#ffffff', 0.3);
  for (const [sx, sy, r] of [[-22, -26, 3], [-10, -32, 2.4], [-30, -16, 2]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  gloss(ctx, -4, -24, 34, 0.45);
  // Eye and smile.
  ball(ctx, 36, -20, 4.2, CANDY.licorice, { glossy: false, line: 0 });
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(37.4, -21.6, 1.4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = shade(CANDY.blueberry, 0.5);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40, -9);
  ctx.quadraticCurveTo(50, -6, 56, -12);
  ctx.stroke();
  ball(ctx, 44, -13, 3, CANDY.bubblegum, { glossy: false, line: 0 });
  ctx.restore();
  // The spout: a fountain of water and sprinkles every few seconds.
  const q = (t % 5) / 5;
  if (q < 0.4) {
    const up = Math.sin((q / 0.4) * Math.PI);
    const base = -44 + bob, top = base - 50 * up;
    ctx.fillStyle = rgba('#ffffff', 0.8 * up);
    ctx.beginPath();
    ctx.ellipse(12, (top + base) / 2, 4, 25 * up + 1, 0, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.35;
      const r = 14 * up + i;
      const sx = 12 + Math.cos(a) * r, sy = top + 6 + Math.sin(a) * r * 0.6;
      ctx.fillStyle = rgba(i % 2 ? '#ffffff' : SEA.glint, 0.85 * up);
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.translate(sx + 3, sy - 4);
      ctx.rotate(i);
      ctx.fillStyle = SPRINKLES[i % SPRINKLES.length];
      ctx.globalAlpha = up;
      rrect(ctx, -2.4, -0.9, 4.8, 1.8, 0.9);
      ctx.fill();
      ctx.restore();
    }
  }
  // The sea laps along the bottom.
  ctx.fillStyle = rgba(SEA.mid, 0.85);
  ctx.beginPath();
  ctx.ellipse(0, 3, 60, 5, 0, 0, TAU);
  ctx.fill();
}

// ---- The octopus -----------------------------------------------------------------
// A big grape-purple octopus bobbing along with a happy face, waving its
// curly tentacles (and holding up a lollipop).

function tentacle(ctx, x, y, len, wave, color) {
  ctx.save();
  ctx.lineCap = 'round';
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const q = i / 8;
    pts.push([x + Math.sin(wave + q * 3) * 10 * q, y - len * q]);
  }
  for (const [lw, c] of [[11, shade(color, 0.4)], [8, color]]) {
    ctx.strokeStyle = c;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const k = 1 - i / 10;
      ctx.lineWidth = lw * k;
      if (i) { ctx.lineTo(px, py); ctx.stroke(); ctx.beginPath(); }
      ctx.moveTo(px, py);
    });
  }
  // A curl at the tip, and suckers.
  const [ex, ey] = pts[8];
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(ex + 3, ey, 3.5, Math.PI, TAU + Math.PI * 0.6);
  ctx.stroke();
  ctx.fillStyle = mix(color, CANDY.bubblegum, 0.5);
  for (let i = 2; i < 7; i += 2) {
    const [px, py] = pts[i];
    ctx.beginPath();
    ctx.arc(px + 2, py, 1.4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawOctopus(ctx, t) {
  const bob = Math.sin(t * 1.5) * 3;
  ripples(ctx, 0, 0, 52, t);
  // Tentacles waving out of the water, two on each side.
  tentacle(ctx, -40, 2, 34, t * 2.2, CANDY.grape);
  tentacle(ctx, -24, 2, 26, t * 2.2 + 1.5, CANDY.grape);
  tentacle(ctx, 26, 2, 26, t * 2.2 + 3, CANDY.grape);
  // One holds up a lollipop.
  const wave = Math.sin(t * 2.4) * 0.2;
  ctx.save();
  ctx.translate(40, 2);
  ctx.rotate(wave);
  tentacle(ctx, 0, 0, 40, 1.2, CANDY.grape);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-1, -64, 2.4, 22);
  ball(ctx, 0, -68, 8, CANDY.strawberry, { line: 1.2 });
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -68, 4.5, 0, 4.2);
  ctx.stroke();
  ctx.restore();
  // The head: a big round dome above the water.
  ctx.save();
  ctx.translate(0, bob);
  ctx.beginPath();
  ctx.moveTo(-34, 2);
  ctx.bezierCurveTo(-40, -40, -20, -64, 0, -64);
  ctx.bezierCurveTo(20, -64, 40, -40, 34, 2);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -2, -34, 40, CANDY.grape);
  ctx.fill();
  outline(ctx, CANDY.grape, 1.6);
  // Spots.
  ctx.fillStyle = mix(CANDY.grape, CANDY.bubblegum, 0.45);
  for (const [sx, sy, r] of [[-16, -44, 4], [12, -50, 3], [20, -34, 2.6]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, TAU);
    ctx.fill();
  }
  gloss(ctx, -6, -40, 30, 0.5);
  // Big friendly eyes that blink, rosy cheeks and a smile.
  const blink = (t % 4) > 3.85 ? 0.15 : 1;
  for (const ex of [-11, 11]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, -26, 7, 8 * blink, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = shade(CANDY.grape, 0.45);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (blink > 0.5) {
      ball(ctx, ex + 1.5, -25, 4, CANDY.licorice, { glossy: false, line: 0 });
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 2.8, -26.6, 1.4, 0, TAU);
      ctx.fill();
    }
  }
  ball(ctx, -19, -14, 3.4, CANDY.bubblegum, { glossy: false, line: 0 });
  ball(ctx, 19, -14, 3.4, CANDY.bubblegum, { glossy: false, line: 0 });
  ctx.strokeStyle = shade(CANDY.grape, 0.55);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -16, 7, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
  // The sea laps round it.
  ctx.fillStyle = rgba(SEA.mid, 0.85);
  ctx.beginPath();
  ctx.ellipse(0, 4, 50, 5, 0, 0, TAU);
  ctx.fill();
  if ((t % 3) < 0.6) sparkle(ctx, 40, -78, 6, t * 6, CANDY.cream);
}

// ---- The Kraken --------------------------------------------------------------------
// A huge, rosy, smiling squid. Six tentacles wave up out of the sea around
// it, and one is playing with a little toy boat, like a bath toy.

function drawKraken(ctx, t) {
  const col = mix(CANDY.cherry, CANDY.strawberry, 0.4);
  const bob = Math.sin(t * 1.2) * 3;
  ripples(ctx, 0, 0, 96, t);
  // Tentacles in a ring: the back ones first.
  const arms = [[-92, 52, 0], [-62, 66, 1.1], [64, 64, 2.3], [94, 50, 3.4], [-30, 40, 4.4]];
  for (const [x, len, ph] of arms) {
    ctx.save();
    ctx.translate(x, 4);
    ctx.scale(1.5, 1.5);
    tentacle(ctx, 0, 0, len / 1.5, t * 1.8 + ph, col);
    ctx.restore();
  }
  // The head: a tall rounded dome with a frilly fin on top.
  ctx.save();
  ctx.translate(0, bob);
  ctx.beginPath();
  ctx.moveTo(-50, 4);
  ctx.bezierCurveTo(-58, -60, -30, -112, 0, -120);
  ctx.bezierCurveTo(30, -112, 58, -60, 50, 4);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -4, -56, 64, col);
  ctx.fill();
  outline(ctx, col, 1.8);
  ctx.fillStyle = mix(col, CANDY.bubblegum, 0.5);
  for (const [sx, sy, r] of [[-24, -78, 6], [18, -92, 4.5], [28, -60, 3.5], [-12, -100, 3]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, TAU);
    ctx.fill();
  }
  gloss(ctx, -10, -70, 44, 0.45);
  // Big happy eyes (with long lashes), cheeks and a wide grin.
  for (const ex of [-18, 18]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, -40, 11, 12, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = shade(col, 0.45);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ball(ctx, ex + 2, -38, 6, CANDY.licorice, { glossy: false, line: 0 });
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 4, -41, 2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const a of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(ex + Math.sin(a) * 11, -51 + Math.abs(a) * 2);
      ctx.lineTo(ex + Math.sin(a) * 15, -56 + Math.abs(a) * 3);
      ctx.stroke();
    }
  }
  ball(ctx, -32, -22, 5, CANDY.bubblegum, { glossy: false, line: 0 });
  ball(ctx, 32, -22, 5, CANDY.bubblegum, { glossy: false, line: 0 });
  ctx.strokeStyle = shade(col, 0.55);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -24, 13, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.restore();
  // The front tentacle holding up a little toy boat, rocking it.
  ctx.save();
  ctx.translate(34, 4);
  ctx.rotate(Math.sin(t * 1.5) * 0.15);
  ctx.scale(1.5, 1.5);
  tentacle(ctx, 0, 0, 44, 0.6, col);
  ctx.restore();
  ctx.save();
  ctx.translate(40, -68 + Math.sin(t * 1.5) * 4);
  ctx.rotate(Math.sin(t * 3) * 0.2);
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(14, 0);
  ctx.lineTo(9, 7);
  ctx.lineTo(-9, 7);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, 3, 14, CANDY.lemon);
  ctx.fill();
  outline(ctx, CANDY.lemon, 1.2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.lineTo(0, -18);
  ctx.lineTo(10, -3);
  ctx.closePath();
  ctx.fill();
  outline(ctx, CANDY.sky, 1);
  ctx.restore();
  ctx.fillStyle = rgba(SEA.mid, 0.85);
  ctx.beginPath();
  ctx.ellipse(0, 5, 96, 7, 0, 0, TAU);
  ctx.fill();
}

// ---- Scylla ------------------------------------------------------------------------
// Six silly sea-dragon heads on long necks, all sharing one body under the
// water, each a different candy colour, bobbing out of step. One wears
// glasses, one blows a bubblegum bubble, one has its tongue out.

function dragonHead(ctx, x, y, t, color, i) {
  // Neck: a thick curving tube from the water up to the head.
  ctx.save();
  ctx.lineCap = 'round';
  const sway = Math.sin(t * 1.6 + i * 1.3) * 8;
  for (const [w, c] of [[13, shade(color, 0.4)], [10, color]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.quadraticCurveTo(x - 8 + sway * 0.5, (y + 4) / 2, x + sway, y);
    ctx.stroke();
  }
  // Belly stripe down the neck.
  ctx.strokeStyle = mix(color, CANDY.cream, 0.6);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 2, 4);
  ctx.quadraticCurveTo(x - 6 + sway * 0.5, (y + 4) / 2, x + sway + 2, y + 4);
  ctx.stroke();
  ctx.restore();
  const hx = x + sway, hy = y;
  // Head and snout.
  oval2(ctx, hx + 6, hy - 2, 12, 8, color);
  oval2(ctx, hx - 2, hy - 6, 10, 10, color);
  // Little spikes (soft, round-tipped).
  for (const k of [-1, 0, 1]) ball(ctx, hx - 6 + k * 5, hy - 16 + Math.abs(k) * 2, 2.6, mix(color, CANDY.lemon, 0.4), { glossy: false, line: 1 });
  // Eye.
  ball(ctx, hx, hy - 8, 3, CANDY.licorice, { glossy: false, line: 0 });
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(hx + 1, hy - 9, 1, 0, TAU);
  ctx.fill();
  // Smile.
  ctx.strokeStyle = shade(color, 0.5);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(hx + 8, hy - 1, 5, 0.3, Math.PI - 0.6);
  ctx.stroke();
  if (i === 1) {
    // Glasses.
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(hx, hy - 8, 4.5, 0, TAU);
    ctx.moveTo(hx + 4.5, hy - 8);
    ctx.lineTo(hx + 9, hy - 7);
    ctx.stroke();
  } else if (i === 3) {
    // Blowing a bubblegum bubble, which grows and pops.
    const q = (t * 0.5 + 0.3) % 1;
    if (q < 0.85) ball(ctx, hx + 18, hy - 1, 2 + q * 9, CANDY.bubblegum, { line: 1 });
  } else if (i === 5) {
    // Tongue out.
    ctx.fillStyle = CANDY.strawberry;
    ctx.beginPath();
    ctx.ellipse(hx + 15, hy + 2, 3.5, 2, 0.3, 0, TAU);
    ctx.fill();
  }
}
function oval2(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = litFill(ctx, x, y, Math.max(rx, ry), color);
  ctx.fill();
  outline(ctx, color, 1.3);
}

function drawScylla(ctx, t) {
  ripples(ctx, 0, 0, 90, t);
  const cols = [CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.bubblegum, CANDY.sky, CANDY.lime];
  // Back row first, then front, each at its own height, bobbing out of step.
  const heads = [[-62, -70], [-20, -92], [22, -86], [64, -66], [-42, -50], [42, -48]];
  [0, 1, 2, 3, 4, 5].forEach((i) => {
    const [x, y] = heads[i];
    dragonHead(ctx, x, y + Math.sin(t * 2 + i * 1.7) * 6, t, cols[i], i);
  });
  // The body's humped back, just under the surface.
  oval2(ctx, 0, 2, 78, 10, mix(CANDY.mint, CANDY.sky, 0.5));
  ctx.fillStyle = rgba(SEA.mid, 0.85);
  ctx.beginPath();
  ctx.ellipse(0, 6, 90, 7, 0, 0, TAU);
  ctx.fill();
}

// ---- Charybdis ---------------------------------------------------------------------
// A big swirling whirlpool with a happy face in the middle that slurps the
// sea round and round, and every few seconds burps up a stream of bubbles.

function drawCharybdis(ctx, t) {
  const spin = t * 1.6;
  // Swirl: rings of sea colour, squashed flat, spinning.
  const rings = [[110, SEA.deep], [86, mix(SEA.deep, CANDY.blueberry, 0.3)], [62, mix(CANDY.blueberry, CANDY.grape, 0.3)], [38, mix(CANDY.grape, CANDY.blueberry, 0.5)]];
  for (const [r, c] of rings) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.32, 0, 0, TAU);
    ctx.fill();
  }
  // Foam spiral arms.
  ctx.save();
  ctx.scale(1, 0.32);
  ctx.strokeStyle = rgba('#ffffff', 0.75);
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 3; arm++) {
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let k = 0; k <= 30; k++) {
      const q = k / 30;
      const a = spin + arm * (TAU / 3) + q * 4.2;
      const r = 108 - q * 80;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  // Sprinkles being swirled round.
  for (let i = 0; i < 10; i++) {
    const a = spin * (1.2 + (i % 3) * 0.2) + i * 1.9;
    const r = 30 + ((i * 37) % 70);
    ctx.save();
    ctx.translate(Math.cos(a) * r, Math.sin(a) * r);
    ctx.rotate(a);
    ctx.fillStyle = SPRINKLES[i % SPRINKLES.length];
    rrect(ctx, -5, -2, 10, 4, 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // The face in the middle: rosy cheeks, happy closed eyes, a round slurping mouth.
  const slurp = 1 + Math.sin(t * 3) * 0.15;
  ctx.strokeStyle = CANDY.licorice;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const ex of [-12, 12]) {
    ctx.beginPath();
    ctx.arc(ex, -10, 5, Math.PI + 0.3, TAU - 0.3);
    ctx.stroke();
  }
  ball(ctx, -22, -2, 4, CANDY.bubblegum, { glossy: false, line: 0 });
  ball(ctx, 22, -2, 4, CANDY.bubblegum, { glossy: false, line: 0 });
  oval2(ctx, 0, 0, 7 * slurp, 5 * slurp, CANDY.blackberry);
  // Burp! A stream of bubbles every few seconds.
  const q = (t % 4) / 4;
  if (q < 0.45) {
    const up = q / 0.45;
    for (let i = 0; i < 6; i++) {
      const by = -8 - up * 70 - i * 10;
      const bx = Math.sin(t * 5 + i) * 6;
      const r = 3 + (i % 3) * 1.6;
      ctx.globalAlpha = 1 - up * 0.6;
      ctx.strokeStyle = rgba('#ffffff', 0.9);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = rgba(SEA.glint, 0.35);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

const DRAW = { ship: drawShip, whale: drawWhale, octopus: drawOctopus, kraken: drawKraken, scylla: drawScylla, charybdis: drawCharybdis };

/** A strip of foam where an island's soil face meets the sea (r: the tile's top rect). */
export function drawFoam(ctx, view, r) {
  const y = r.y + r.h + view.H;
  // The island's reflection darkening the water just below it...
  ctx.fillStyle = rgba(EARTH.soilDark, 0.12);
  ctx.fillRect(r.x, y + Math.max(1, view.H * 0.15), r.w, Math.max(1, view.H * 0.45));
  // ...and soft froth where the waves lap the shore.
  ctx.fillStyle = rgba('#ffffff', 0.32);
  ctx.beginPath();
  ctx.ellipse(r.x + r.w / 2, y + view.H * 0.06, r.w * 0.6, Math.max(1, view.H * 0.3), 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba('#ffffff', 0.7);
  ctx.beginPath();
  ctx.ellipse(r.x + r.w / 2, y - view.H * 0.02, r.w * 0.54, Math.max(0.8, view.H * 0.13), 0, 0, TAU);
  ctx.fill();
}
