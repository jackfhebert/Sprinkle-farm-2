// The sea between the islands, and the friendly things that pass by on it now
// and then: a candy pirate ship, a whale (its spout is full of sprinkles) and
// a big purple octopus waving hello. They're scenery only; nothing they do
// touches the farm.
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
export const VISITOR_KINDS = Object.freeze(['ship', 'whale', 'octopus']);
export const VISITOR_NAMES = Object.freeze({ ship: 'A candy pirate ship', whale: 'A whale', octopus: 'A friendly octopus' });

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
  // Little wave crests on a world grid, bobbing gently (one path, so it's cheap).
  const step = Math.max(40, T * 1.6);
  const x0 = Math.floor(-ox / step) - 1, y0 = Math.floor(-oy / (step * 0.6)) - 1;
  const cols = Math.ceil(w / step) + 2, rows = Math.ceil(h / (step * 0.6)) + 2;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.2, step * 0.05);
  ctx.strokeStyle = rgba(SEA.glint, 0.4);
  ctx.beginPath();
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const gx = x0 + i, gy = y0 + j;
    const r = hash(gx, gy, 5);
    if (r < 0.45) continue;
    const bob = Math.sin(t * 1.3 + r * 9);
    const x = ox + (gx + hash(gx, gy, 6) * 0.6) * step + bob * step * 0.06;
    const y = oy + (gy + hash(gx, gy, 7) * 0.5) * step * 0.6;
    const len = step * (0.18 + 0.12 * r) * (0.8 + 0.2 * bob);
    ctx.moveTo(x - len, y);
    ctx.quadraticCurveTo(x - len / 2, y - len * 0.35, x, y);
    ctx.quadraticCurveTo(x + len / 2, y - len * 0.35, x + len, y);
  }
  ctx.stroke();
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

const DRAW = { ship: drawShip, whale: drawWhale, octopus: drawOctopus };

/** A strip of foam where an island's soil face meets the sea (r: the tile's top rect). */
export function drawFoam(ctx, view, r) {
  const y = r.y + r.h + view.H;
  ctx.fillStyle = rgba('#ffffff', 0.55);
  ctx.beginPath();
  ctx.ellipse(r.x + r.w / 2, y, r.w * 0.56, Math.max(1, view.H * 0.22), 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba(EARTH.soilDark, 0.12);
  ctx.fillRect(r.x, y + Math.max(1, view.H * 0.2), r.w, Math.max(1, view.H * 0.35));
}
