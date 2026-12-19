// Gum Roll, levels 16-55: the art for the new worlds. Under the sea, inside
// the house, the tiny world (as small as a cell), the farm, and past the
// galaxy. Each thing stands on (0, 0) with up = -y and u = its footprint's
// radius in px (cosmos things float round their middle, like space ones).
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, gloss, paint, poly, rrect, stem, leaf, sparkle } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { CROPS, drawCrop } from '../art/crops.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Main colours, by kind (v picks one). */
export const WORLD_MAIN = {
  // under the sea
  shell: [CANDY.bubblegum, CANDY.cream, CANDY.peanut, CANDY.tangerine],
  pebble: [EARTH.stone, CANDY.peanut, CANDY.sky],
  starfish: [CANDY.tangerine, CANDY.strawberry, CANDY.lemon],
  crab: [CANDY.cherry, CANDY.tangerine],
  seahorse: [CANDY.lemon, CANDY.tangerine, CANDY.grape],
  fish: [CANDY.tangerine, CANDY.sky, CANDY.lemon, CANDY.grape],
  jellyfish: [CANDY.bubblegum, CANDY.grape, CANDY.sky],
  turtle: [CANDY.lime, CANDY.pistachio],
  octopus: [CANDY.grape, CANDY.strawberry],
  dolphin: [CANDY.sky, CANDY.blueberry],
  boat: [CANDY.cherry, CANDY.lemon, CANDY.mint],
  ship: [CANDY.chocolate, CANDY.caramel],
  island: [CANDY.peanut],
  whale: [CANDY.blueberry, CANDY.sky],
  // inside the house
  crumb: [CANDY.cookie, CANDY.caramel],
  button: [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape],
  marble: [CANDY.sky, CANDY.mint, CANDY.grape, CANDY.cherry],
  block: [CANDY.cherry, CANDY.lemon, CANDY.blueberry, CANDY.lime],
  duck: [CANDY.lemon],
  sock: [CANDY.strawberry, CANDY.sky, CANDY.lime, CANDY.grape],
  teddy: [CANDY.caramel, CANDY.cookie],
  book: [CANDY.cherry, CANDY.blueberry, CANDY.mint, CANDY.grape, CANDY.tangerine],
  cat: [CANDY.tangerine, EARTH.stone, CANDY.licorice],
  chair: [CANDY.caramel, CANDY.mint],
  table: [EARTH.bark, CANDY.cookie],
  sofa: [CANDY.grape, CANDY.mint, CANDY.strawberry],
  bed: [CANDY.sky, CANDY.bubblegum],
  car: [CANDY.cherry, CANDY.blueberry, CANDY.lemon],
  home: [CANDY.cream, CANDY.vanilla],
  // the tiny world
  speck: [CANDY.cream, CANDY.lemon, CANDY.bubblegum],
  cell: [CANDY.mint, CANDY.lime, CANDY.sky],
  blob: [CANDY.grape, CANDY.bubblegum, CANDY.sky],
  wiggle: [CANDY.lime, CANDY.tangerine, CANDY.mint],
  microbe: [CANDY.strawberry, CANDY.grape, CANDY.mint],
  diatom: [CANDY.sky, CANDY.mint, CANDY.lemon],
  pollen: [CANDY.lemon, CANDY.tangerine],
  waterbear: [CANDY.peanut, CANDY.bubblegum, CANDY.vanilla],
  dustbunny: [EARTH.stone, CANDY.cream],
  // the farm
  sprinkletree: [CANDY.bubblegum], donutbush: [CANDY.strawberry], cakevine: [CANDY.vanilla], sunflower: [CANDY.lemon],
  chick: [CANDY.lemon],
  hen: [CANDY.cream, CANDY.caramel],
  piglet: [CANDY.bubblegum],
  sheep: [CANDY.cream],
  haybale: [CANDY.vanilla],
  cow: [CANDY.cream],
  tractor: [CANDY.cherry, CANDY.lime],
  barn: [CANDY.cherry],
  silo: [EARTH.stone, CANDY.sky],
  farmhouse: [CANDY.cream, CANDY.vanilla],
  // past the galaxy (floating)
  cluster: [CANDY.grape, CANDY.sky],
  nebula: [CANDY.bubblegum, CANDY.grape, CANDY.mint, CANDY.tangerine],
  bubble: [CANDY.sky, CANDY.grape],
  web: [CANDY.grape],
};
/** How each realm's ground looks: [light, middle, dark], and its specks. */
export const GROUNDS = {
  ground: { lit: [EARTH.grassLight, EARTH.grass, EARTH.grassDark], specks: [EARTH.grassDark, EARTH.grassLight] },
  sea: { lit: [CANDY.cream, CANDY.peanut, CANDY.cookie], specks: [CANDY.cookie, CANDY.cream] },
  house: { lit: [CANDY.cookie, CANDY.caramel, EARTH.bark], specks: [EARTH.bark, CANDY.peanut] },
  farm: { lit: [EARTH.grassLight, EARTH.grass, EARTH.grassDark], specks: [EARTH.soilLight, EARTH.grassLight] },
  tiny: { lit: [mix(CANDY.mint, '#ffffff', 0.55), mix(CANDY.mint, CANDY.sky, 0.5), shade(CANDY.sky, 0.75)], specks: [CANDY.mint, '#ffffff'] },
  snow: { lit: ['#ffffff', CANDY.cream, mix(CANDY.sky, '#ffffff', 0.5)], specks: [mix(CANDY.sky, '#ffffff', 0.4), '#ffffff'] },
};
/** The sea gets a wash of water over it, and the tiny world a microscope glow. */
export const WASH = { sea: [CANDY.sky, 0.22], tiny: [CANDY.mint, 0.12] };

export const isWorldKind = (kind) => kind in WORLD_DRAW;
export const isCosmosKind = (kind) => kind in COSMOS_DRAW;

// ---- Helpers -----------------------------------------------------------------------------------

function box(ctx, x, y, w, h, c, r = 0, line = 1.4) {
  rrect(ctx, x, y, w, h, Math.min(r, w / 2, h / 2));
  paint(ctx, c, x + w / 2, y + h / 2, Math.max(w, h) * 0.6, line);
}
function face(ctx, x, y, r, t = 0, open = false) {
  eyes(ctx, x, y, r * 0.42, r * 0.2, t);
  smile(ctx, x, y + r * 0.5, r * 0.3, open);
}
function dot(ctx, x, y, r, c) {
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, r), 0, TAU); ctx.fill();
}
function line(ctx, pts, c, w) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke();
}
function roof(ctx, x0, x1, y, h, c) {
  poly(ctx, [[x0, y], [(x0 + x1) / 2, y - h], [x1, y]], c, 1.6);
}
function pane(ctx, x, y, w) {
  box(ctx, x - w / 2, y - w / 2, w, w, CANDY.sky, w * 0.15, 1.2);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(x - w * 0.35, y - w * 0.35, w * 0.25, w * 0.25);
}
function star(ctx, r, k, n) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU - Math.PI / 2, rr = i % 2 ? r * k : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}

// ---- Standing things ---------------------------------------------------------------------------

const WORLD_DRAW = {
  // ---- Under the sea. ----
  shell(ctx, u, c, v) {
    ctx.beginPath();
    ctx.moveTo(-u, -u * 0.15);
    ctx.quadraticCurveTo(-u, -u * 1.5, 0, -u * 1.5);
    ctx.quadraticCurveTo(u, -u * 1.5, u, -u * 0.15);
    ctx.lineTo(0, 0);
    ctx.closePath();
    paint(ctx, c, 0, -u * 0.8, u, 1.4);
    for (let i = -2; i <= 2; i++) line(ctx, [[0, -u * 0.05], [i * u * 0.42, -u * 1.35 + Math.abs(i) * u * 0.25]], shade(c, 0.75), Math.max(1, u * 0.07));
  },
  pebble(ctx, u, c, v) {
    oval(ctx, 0, -u * 0.45, u, u * 0.55, c, { rot: (v - 0.5) * 0.5, line: 1.2 });
  },
  starfish(ctx, u, c, v) {
    ctx.save(); ctx.translate(0, -u * 0.6); ctx.scale(1, 0.75); ctx.rotate(v);
    star(ctx, u * 1.05, 0.45, 5); paint(ctx, c, 0, 0, u, 1.4);
    for (let i = 0; i < 5; i++) { const a = v * 3 + i * 1.26; dot(ctx, Math.cos(a) * u * 0.4, Math.sin(a) * u * 0.4, u * 0.08, mix(c, '#ffffff', 0.5)); }
    ctx.restore();
    face(ctx, 0, -u * 0.65, u * 0.5);
  },
  crab(ctx, u, c, v, t) {
    for (const k of [-1, 1]) {
      for (let i = 0; i < 3; i++) line(ctx, [[k * u * 0.4, -u * 0.4], [k * u * (0.8 + i * 0.12), -u * (0.1 - i * 0.05)]], shade(c, 0.7), Math.max(1, u * 0.1));
      ball(ctx, k * u * 0.95, -u * 1.0, u * 0.3, c, { line: 1.2 });
    }
    oval(ctx, 0, -u * 0.55, u * 0.75, u * 0.45, c, { line: 1.4 });
    face(ctx, 0, -u * 0.65, u * 0.55, t);
  },
  seahorse(ctx, u, c, v, t) {
    ctx.beginPath();
    ctx.moveTo(-u * 0.1, 0);
    ctx.bezierCurveTo(-u * 0.9, -u * 0.3, -u * 0.6, -u * 1.4, 0, -u * 1.5);
    ctx.bezierCurveTo(u * 0.7, -u * 1.6, u * 0.8, -u * 2.3, u * 0.1, -u * 2.4);
    ctx.bezierCurveTo(-u * 0.4, -u * 2.4, -u * 0.4, -u * 1.9, -u * 0.1, -u * 1.8);
    ctx.bezierCurveTo(u * 0.4, -u * 1.2, u * 0.3, -u * 0.3, -u * 0.1, 0);
    ctx.closePath();
    paint(ctx, c, 0, -u * 1.2, u * 1.2, 1.4);
    oval(ctx, u * 0.55, -u * 2.15, u * 0.35, u * 0.15, c, { glossy: false, line: 1 });
    eyes(ctx, u * 0.12, -u * 2.15, 0, u * 0.12, t);
  },
  fish(ctx, u, c, v, t) {
    const y = -u * 0.9, sw = Math.sin(t * 6 + v * 9) * u * 0.12;
    poly(ctx, [[-u * 0.7, y], [-u * 1.25, y - u * 0.5 + sw], [-u * 1.25, y + u * 0.5 + sw]], shade(c, 0.85), 1.2);
    oval(ctx, 0, y, u * 0.85, u * 0.6, c, { line: 1.4 });
    line(ctx, [[-u * 0.15, y - u * 0.55], [-u * 0.15, y + u * 0.55]], mix(c, '#ffffff', 0.5), Math.max(1, u * 0.12));
    eyes(ctx, u * 0.42, y - u * 0.12, 0, u * 0.14, t);
    smile(ctx, u * 0.45, y + u * 0.22, u * 0.14);
  },
  jellyfish(ctx, u, c, v, t) {
    const bob = Math.sin(t * 2 + v * 9) * u * 0.1, y = -u * 1.6 + bob;
    for (let i = -2; i <= 2; i++) {
      const x = i * u * 0.3, w = Math.sin(t * 3 + i) * u * 0.15;
      line(ctx, [[x, y], [x + w, y + u * 0.6], [x - w, y + u * 1.2]], rgba(c, 0.8), Math.max(1, u * 0.1));
    }
    ctx.beginPath(); ctx.arc(0, y, u * 0.85, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = rgba(c, 0.85); ctx.fill(); outline(ctx, c, 1.4);
    gloss(ctx, -u * 0.3, y - u * 0.45, u * 0.35);
    face(ctx, 0, y - u * 0.35, u * 0.5, t);
  },
  turtle(ctx, u, c, v, t) {
    for (const [x, y] of [[-0.7, -0.15], [0.7, -0.15], [-0.6, -0.75], [0.6, -0.75]]) ball(ctx, x * u, y * u, u * 0.22, CANDY.pistachio, { glossy: false, line: 1 });
    ball(ctx, u * 1.0, -u * 0.6, u * 0.32, CANDY.pistachio, { line: 1.2 });
    eyes(ctx, u * 1.05, -u * 0.68, u * 0.12, u * 0.07, t);
    oval(ctx, 0, -u * 0.55, u * 0.85, u * 0.6, shade(c, 0.85), { line: 1.6 });
    for (const [x, y] of [[0, -0.6], [-0.4, -0.45], [0.4, -0.45], [0, -0.25], [-0.3, -0.85], [0.3, -0.85]]) dot(ctx, x * u, y * u, u * 0.14, mix(c, '#ffffff', 0.3));
  },
  octopus(ctx, u, c, v, t) {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * u * 0.32, w = Math.sin(t * 2.5 + i * 1.3) * u * 0.2;
      line(ctx, [[x * 0.6, -u * 0.8], [x, -u * 0.3], [x * 1.2 + w, 0]], c, Math.max(1.5, u * 0.2));
    }
    ball(ctx, 0, -u * 1.25, u * 0.75, c, { line: 1.6 });
    face(ctx, 0, -u * 1.2, u * 0.6, t);
  },
  dolphin(ctx, u, c, v, t) {
    const y = -u * 1.0;
    ctx.beginPath();
    ctx.moveTo(u * 1.25, y + u * 0.05);
    ctx.quadraticCurveTo(u * 0.6, y - u * 0.75, -u * 0.6, y - u * 0.3);
    ctx.quadraticCurveTo(-u * 1.0, y - u * 0.1, -u * 1.2, y - u * 0.45);
    ctx.lineTo(-u * 1.1, y + u * 0.15);
    ctx.quadraticCurveTo(-u * 0.2, y + u * 0.6, u * 1.25, y + u * 0.05);
    ctx.closePath();
    paint(ctx, c, 0, y, u, 1.4);
    poly(ctx, [[-u * 0.1, y - u * 0.5], [-u * 0.35, y - u * 0.95], [u * 0.25, y - u * 0.45]], shade(c, 0.85), 1.2);
    eyes(ctx, u * 0.65, y - u * 0.15, 0, u * 0.1, t);
    smile(ctx, u * 0.95, y + u * 0.12, u * 0.14);
  },
  boat(ctx, u, c, v) {
    stem(ctx, 0, -u * 0.5, u * 1.6, Math.max(1, u * 0.08), EARTH.bark);
    poly(ctx, [[u * 0.05, -u * 2.0], [u * 0.85, -u * 0.75], [u * 0.05, -u * 0.75]], '#ffffff', 1.2);
    ctx.beginPath();
    ctx.moveTo(-u * 1.1, -u * 0.65); ctx.lineTo(u * 1.1, -u * 0.65); ctx.lineTo(u * 0.75, 0); ctx.lineTo(-u * 0.75, 0); ctx.closePath();
    paint(ctx, c, 0, -u * 0.35, u, 1.4);
  },
  ship(ctx, u, c, v) {
    for (const x of [-0.45, 0.35]) stem(ctx, x * u, -u * 0.6, u * 1.9, Math.max(1, u * 0.07), EARTH.bark);
    for (const x of [-0.45, 0.35]) box(ctx, x * u - u * 0.38, -u * 2.2, u * 0.76, u * 1.1, '#ffffff', u * 0.1, 1.1);
    poly(ctx, [[u * 0.35, -u * 2.6], [u * 0.75, -u * 2.45], [u * 0.35, -u * 2.3]], CANDY.cherry, 1);
    ctx.beginPath();
    ctx.moveTo(-u * 1.2, -u * 0.8); ctx.lineTo(u * 1.25, -u * 0.8); ctx.lineTo(u * 0.85, 0); ctx.lineTo(-u * 0.95, 0); ctx.closePath();
    paint(ctx, c, 0, -u * 0.4, u, 1.6);
    for (let i = 0; i < 4; i++) dot(ctx, -u * 0.6 + i * u * 0.45, -u * 0.45, u * 0.09, CANDY.vanilla);
  },
  island(ctx, u, c, v, t) {
    oval(ctx, 0, -u * 0.2, u * 1.15, u * 0.4, c, { line: 1.6 });
    stem(ctx, u * 0.1, -u * 0.35, u * 1.6, Math.max(1.5, u * 0.12), EARTH.bark, 0.25);
    for (let i = 0; i < 5; i++) leaf(ctx, u * 0.45, -u * 1.9, u * 0.75, -Math.PI / 2 + (i - 2) * 0.75 + Math.sin(t + i) * 0.05, EARTH.leaf);
    ball(ctx, u * 0.4, -u * 1.75, u * 0.12, CANDY.chocolate, { line: 1 });
  },
  whale(ctx, u, c, v, t) {
    const y = -u * 0.75;
    poly(ctx, [[-u * 0.9, y], [-u * 1.35, y - u * 0.55], [-u * 1.4, y + u * 0.2]], shade(c, 0.85), 1.4);
    ctx.beginPath();
    ctx.ellipse(0, y, u * 1.05, u * 0.72, 0, 0, TAU);
    paint(ctx, c, 0, y, u, 1.8);
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, y, u * 1.05, u * 0.72, 0, 0, TAU); ctx.clip();
    oval(ctx, u * 0.15, y + u * 0.55, u * 0.9, u * 0.35, mix(c, '#ffffff', 0.55), { glossy: false, line: 0 });
    ctx.restore();
    // a little spout of water
    const sp = Math.abs(Math.sin(t * 1.5 + v * 9));
    for (const k of [-1, 0, 1]) line(ctx, [[u * 0.2, y - u * 0.7], [u * 0.2 + k * u * 0.3, y - u * (0.9 + sp * 0.4)]], rgba(CANDY.sky, 0.8), Math.max(1.5, u * 0.08));
    face(ctx, u * 0.55, y - u * 0.1, u * 0.5, t);
  },

  // ---- Inside the house. ----
  crumb(ctx, u, c, v) {
    poly(ctx, [[-u, -u * 0.1], [-u * 0.6, -u * 0.8], [u * 0.3, -u * 0.95], [u, -u * 0.35], [u * 0.6, 0], [-u * 0.4, u * 0.05]], c, 1.2);
    for (let i = 0; i < 3; i++) dot(ctx, (i - 1) * u * 0.4, -u * 0.45 - (i % 2) * u * 0.2, u * 0.08, CANDY.chocolate);
  },
  button(ctx, u, c) {
    oval(ctx, 0, -u * 0.35, u, u * 0.55, c, { line: 1.4 });
    for (const [x, y] of [[-0.25, -0.15], [0.25, -0.15], [-0.25, 0.12], [0.25, 0.12]]) dot(ctx, x * u, -u * 0.35 + y * u, u * 0.1, shade(c, 0.6));
  },
  marble(ctx, u, c, v) {
    ball(ctx, 0, -u * 0.9, u * 0.9, c, { line: 1.4 });
    line(ctx, [[-u * 0.5, -u * 0.7], [0, -u * 1.0], [u * 0.45, -u * 0.6]], mix(c, '#ffffff', 0.6), Math.max(1, u * 0.18));
    gloss(ctx, -u * 0.3, -u * 1.25, u * 0.35);
  },
  block(ctx, u, c, v) {
    const s = u * 1.5;
    box(ctx, -s / 2, -s, s, s, c, s * 0.12, 1.6);
    ctx.fillStyle = mix(c, '#ffffff', 0.7);
    ctx.font = `bold ${Math.round(s * 0.62)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ABC'[Math.floor(v * 3) % 3], 0, -s * 0.48);
  },
  duck(ctx, u, c, v, t) {
    oval(ctx, -u * 0.1, -u * 0.5, u * 0.9, u * 0.5, c, { line: 1.4 });
    ball(ctx, u * 0.45, -u * 1.25, u * 0.48, c, { line: 1.4 });
    poly(ctx, [[u * 0.85, -u * 1.25], [u * 1.25, -u * 1.15], [u * 0.85, -u * 1.05]], CANDY.tangerine, 1);
    eyes(ctx, u * 0.6, -u * 1.38, 0, u * 0.1, t);
  },
  sock(ctx, u, c, v) {
    ctx.beginPath();
    ctx.moveTo(-u * 0.5, -u * 2); ctx.lineTo(u * 0.2, -u * 2); ctx.lineTo(u * 0.2, -u * 0.7);
    ctx.quadraticCurveTo(u * 1.1, -u * 0.8, u * 1.0, -u * 0.25);
    ctx.quadraticCurveTo(u * 0.9, 0, u * 0.2, 0);
    ctx.lineTo(-u * 0.2, 0);
    ctx.quadraticCurveTo(-u * 0.5, 0, -u * 0.5, -u * 0.4);
    ctx.closePath();
    paint(ctx, c, 0, -u * 1, u, 1.4);
    for (let i = 0; i < 3; i++) line(ctx, [[-u * 0.45, -u * (1.85 - i * 0.3)], [u * 0.15, -u * (1.85 - i * 0.3)]], '#ffffff', Math.max(1, u * 0.1));
  },
  teddy(ctx, u, c, v, t) {
    for (const k of [-1, 1]) { ball(ctx, k * u * 0.5, -u * 0.25, u * 0.3, c, { glossy: false, line: 1.2 }); ball(ctx, k * u * 0.4, -u * 1.9, u * 0.22, c, { glossy: false, line: 1.2 }); }
    oval(ctx, 0, -u * 0.75, u * 0.6, u * 0.6, c, { line: 1.4 });
    ball(ctx, 0, -u * 1.5, u * 0.5, c, { line: 1.4 });
    oval(ctx, 0, -u * 1.35, u * 0.22, u * 0.15, CANDY.peanut, { glossy: false, line: 0 });
    face(ctx, 0, -u * 1.55, u * 0.42, t);
  },
  book(ctx, u, c, v) {
    box(ctx, -u * 0.9, -u * 0.5, u * 1.8, u * 0.5, c, u * 0.08, 1.4);
    ctx.fillStyle = CANDY.cream; ctx.fillRect(-u * 0.8, -u * 0.18, u * 1.65, u * 0.12);
    box(ctx, -u * 0.8, -u * 0.95, u * 1.6, u * 0.45, mix(c, CANDY.lemon, 0.5), u * 0.08, 1.2);
  },
  cat(ctx, u, c, v, t) {
    const tail = Math.sin(t * 2 + v * 9) * u * 0.25;
    line(ctx, [[u * 0.55, -u * 0.3], [u * 1.1, -u * 0.8], [u * 0.95 + tail, -u * 1.4]], shade(c, 0.9), Math.max(1.5, u * 0.18));
    oval(ctx, 0, -u * 0.55, u * 0.7, u * 0.55, c, { line: 1.4 });
    for (const k of [-1, 1]) poly(ctx, [[k * u * 0.5, -u * 1.25], [k * u * 0.55, -u * 1.8], [k * u * 0.15, -u * 1.5]], c, 1.2);
    ball(ctx, 0, -u * 1.3, u * 0.55, c, { line: 1.4 });
    eyes(ctx, 0, -u * 1.35, u * 0.22, u * 0.1, t, true);
    smile(ctx, 0, -u * 1.12, u * 0.14);
  },
  chair(ctx, u, c) {
    const leg = shade(c, 0.8), w = Math.max(1.5, u * 0.14);
    for (const x of [-0.6, 0.6]) line(ctx, [[x * u, 0], [x * u, -u * 0.9]], leg, w);
    box(ctx, -u * 0.75, -u * 1.05, u * 1.5, u * 0.25, c, u * 0.08, 1.4);
    box(ctx, -u * 0.75, -u * 2.1, u * 0.25, u * 1.1, c, u * 0.08, 1.2);
    box(ctx, -u * 0.75, -u * 2.2, u * 1.4, u * 0.35, c, u * 0.15, 1.4);
  },
  table(ctx, u, c) {
    const w = Math.max(1.5, u * 0.15);
    for (const x of [-0.8, 0.8]) line(ctx, [[x * u, 0], [x * u, -u * 1.1]], shade(c, 0.8), w);
    box(ctx, -u * 1.05, -u * 1.3, u * 2.1, u * 0.25, c, u * 0.08, 1.6);
    ball(ctx, u * 0.4, -u * 1.5, u * 0.2, CANDY.cherry, { line: 1 });
  },
  sofa(ctx, u, c) {
    box(ctx, -u * 1.05, -u * 1.5, u * 2.1, u * 0.9, shade(c, 0.9), u * 0.25, 1.4);
    box(ctx, -u * 1.05, -u * 0.85, u * 2.1, u * 0.65, c, u * 0.15, 1.6);
    for (const k of [-1, 1]) box(ctx, k * u * 1.1 - u * 0.2, -u * 1.05, u * 0.4, u * 0.9, c, u * 0.18, 1.4);
    box(ctx, -u * 0.85, -u * 0.25, u * 0.15, u * 0.25, EARTH.bark, 0, 1); box(ctx, u * 0.7, -u * 0.25, u * 0.15, u * 0.25, EARTH.bark, 0, 1);
  },
  bed(ctx, u, c) {
    box(ctx, -u * 1.15, -u * 1.5, u * 0.25, u * 1.5, EARTH.bark, u * 0.08, 1.2);
    box(ctx, -u * 1.0, -u * 0.8, u * 2.1, u * 0.6, '#ffffff', u * 0.15, 1.4);
    box(ctx, -u * 0.95, -u * 1.05, u * 0.6, u * 0.35, CANDY.cream, u * 0.15, 1.2);
    box(ctx, -u * 0.3, -u * 0.95, u * 1.45, u * 0.55, c, u * 0.18, 1.4);
    for (const x of [-0.95, 1.0]) box(ctx, x * u, -u * 0.25, u * 0.14, u * 0.25, EARTH.bark, 0, 1);
  },
  car(ctx, u, c, v, t) {
    box(ctx, -u * 0.6, -u * 1.45, u * 1.15, u * 0.7, mix(c, '#ffffff', 0.15), u * 0.25, 1.4);
    pane(ctx, -u * 0.2, -u * 1.12, u * 0.4); pane(ctx, u * 0.27, -u * 1.12, u * 0.4);
    box(ctx, -u * 1.15, -u * 0.95, u * 2.3, u * 0.65, c, u * 0.25, 1.6);
    for (const x of [-0.65, 0.65]) { ball(ctx, x * u, -u * 0.25, u * 0.27, CANDY.licorice, { glossy: false, line: 1.2 }); dot(ctx, x * u, -u * 0.25, u * 0.1, EARTH.stone); }
    dot(ctx, u * 1.05, -u * 0.75, u * 0.1, CANDY.lemon);
  },
  home(ctx, u, c, v) {
    box(ctx, -u, -u * 1.4, u * 2, u * 1.4, c, u * 0.05, 1.6);
    roof(ctx, -u * 1.2, u * 1.2, -u * 1.35, u * 0.95, [CANDY.cherry, CANDY.blueberry][Math.floor(v * 2) % 2]);
    box(ctx, -u * 0.2, -u * 0.7, u * 0.4, u * 0.7, EARTH.bark, u * 0.08, 1.2);
    pane(ctx, -u * 0.6, -u * 0.95, u * 0.35); pane(ctx, u * 0.6, -u * 0.95, u * 0.35);
  },

  // ---- The tiny world: see-through, wobbly, friendly. ----
  speck(ctx, u, c, v) {
    ctx.save(); ctx.translate(0, -u * 0.5); ctx.rotate(v * 3);
    poly(ctx, [[-u * 0.6, -u * 0.5], [u * 0.6, -u * 0.5], [u * 0.6, u * 0.5], [-u * 0.6, u * 0.5]], c, 1);
    ctx.restore();
    gloss(ctx, -u * 0.2, -u * 0.7, u * 0.3);
  },
  cell(ctx, u, c, v, t) {
    const y = -u * 0.8;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * TAU, r = u * (0.95 + 0.06 * Math.sin(a * 3 + t * 2 + v * 9));
      ctx.lineTo(Math.cos(a) * r, y + Math.sin(a) * r * 0.85);
    }
    ctx.closePath();
    ctx.fillStyle = rgba(c, 0.55); ctx.fill(); outline(ctx, c, Math.max(1.2, u * 0.08));
    ball(ctx, u * 0.2, y - u * 0.1, u * 0.35, shade(c, 0.8), { line: 1 });
    for (let i = 0; i < 4; i++) dot(ctx, Math.cos(i * 1.7 + v * 9) * u * 0.55, y + Math.sin(i * 1.7 + v * 9) * u * 0.45, u * 0.07, mix(c, '#ffffff', 0.4));
    gloss(ctx, -u * 0.4, y - u * 0.45, u * 0.3);
  },
  blob(ctx, u, c, v, t) {
    const y = -u * 0.8;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * TAU, r = u * (0.85 + 0.18 * Math.sin(a * 2 + v * 9 + t * 1.5) + 0.08 * Math.sin(a * 5 - t));
      ctx.lineTo(Math.cos(a) * r, y + Math.sin(a) * r * 0.8);
    }
    ctx.closePath();
    ctx.fillStyle = rgba(c, 0.6); ctx.fill(); outline(ctx, c, Math.max(1.2, u * 0.07));
    face(ctx, 0, y - u * 0.05, u * 0.55, t);
    gloss(ctx, -u * 0.35, y - u * 0.4, u * 0.3);
  },
  wiggle(ctx, u, c, v, t) {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const x = -u + (i / 10) * u * 2; pts.push([x, -u * 0.6 + Math.sin(i * 0.9 + t * 5 + v * 9) * u * 0.25]); }
    line(ctx, pts, shade(c, 0.6), Math.max(2.5, u * 0.5));
    line(ctx, pts, c, Math.max(1.5, u * 0.36));
    eyes(ctx, pts[10][0] - u * 0.1, pts[10][1] - u * 0.05, u * 0.1, u * 0.07, t);
  },
  microbe(ctx, u, c, v, t) {
    const y = -u * 0.8;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + v, w = Math.sin(t * 6 + i) * 0.15;
      line(ctx, [[Math.cos(a) * u * 0.75, y + Math.sin(a) * u * 0.6], [Math.cos(a + w) * u * 1.05, y + Math.sin(a + w) * u * 0.85]], shade(c, 0.75), Math.max(1, u * 0.07));
    }
    oval(ctx, 0, y, u * 0.8, u * 0.65, c, { line: 1.4 });
    face(ctx, 0, y - u * 0.05, u * 0.6, t, v > 0.5);
  },
  diatom(ctx, u, c, v, t) {
    ctx.save(); ctx.translate(0, -u * 0.75); ctx.scale(1, 0.8); ctx.rotate(v * 2 + t * 0.2);
    star(ctx, u, 0.7, 6 + Math.floor(v * 3));
    ctx.fillStyle = rgba(c, 0.5); ctx.fill(); outline(ctx, c, Math.max(1.2, u * 0.08));
    ctx.beginPath(); ctx.arc(0, 0, u * 0.45, 0, TAU); outline(ctx, mix(c, '#ffffff', 0.4), Math.max(1, u * 0.06));
    for (let i = 0; i < 6; i++) dot(ctx, Math.cos(i * 1.05) * u * 0.7, Math.sin(i * 1.05) * u * 0.7, u * 0.06, '#ffffff');
    ctx.restore();
    gloss(ctx, -u * 0.3, -u * 1.1, u * 0.25);
  },
  pollen(ctx, u, c, v) {
    const y = -u * 0.9;
    ball(ctx, 0, y, u * 0.85, c, { line: 1.4 });
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + v * 9, k = (i % 5) / 5;
      dot(ctx, Math.cos(a) * u * 0.6 * (0.3 + k), y + Math.sin(a) * u * 0.6 * (0.3 + k), u * 0.1, shade(c, 0.8));
    }
    gloss(ctx, -u * 0.3, y - u * 0.35, u * 0.3);
  },
  waterbear(ctx, u, c, v, t) {
    const y = -u * 0.75;
    for (let i = 0; i < 4; i++) {
      const x = -u * 0.65 + i * u * 0.43, step = Math.sin(t * 5 + i * 1.5) * u * 0.06;
      ball(ctx, x, -u * 0.18 - Math.max(0, step), u * 0.2, shade(c, 0.9), { glossy: false, line: 1 });
    }
    ctx.beginPath(); ctx.ellipse(0, y, u * 1.05, u * 0.55, 0, 0, TAU);
    paint(ctx, c, 0, y, u, 1.6);
    for (let i = 0; i < 4; i++) line(ctx, [[-u * 0.55 + i * u * 0.35, y - u * 0.5], [-u * 0.6 + i * u * 0.35, y + u * 0.05]], shade(c, 0.85), Math.max(1, u * 0.05));
    ball(ctx, u * 0.95, y - u * 0.05, u * 0.38, c, { line: 1.4 });
    face(ctx, u * 0.98, y - u * 0.08, u * 0.32, t, true);
  },
  dustbunny(ctx, u, c, v, t) {
    const y = -u * 0.85;
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + v * 5;
      ball(ctx, Math.cos(a) * u * 0.45, y + Math.sin(a) * u * 0.35, u * 0.5, i % 2 ? c : mix(c, '#ffffff', 0.3), { glossy: false, line: 1 });
    }
    for (const k of [-1, 1]) oval(ctx, k * u * 0.3, y - u * 0.85, u * 0.15, u * 0.35, c, { glossy: false, line: 1, rot: k * 0.3 });
    face(ctx, 0, y - u * 0.1, u * 0.5, t);
  },

  // ---- The farm. ----
  sprinkletree(ctx, u, c, v, t) { drawCrop(ctx, CROPS[0], 0, 0, u / 16, 1, t, { phase: v * 9 }); },
  donutbush(ctx, u, c, v, t) { drawCrop(ctx, CROPS[1], 0, 0, u / 16, 1, t, { phase: v * 9 }); },
  cakevine(ctx, u, c, v, t) { drawCrop(ctx, CROPS[2], 0, 0, u / 16, 1, t, { phase: v * 9 }); },
  sunflower(ctx, u, c, v, t) { drawCrop(ctx, CROPS[3], 0, 0, u / 16, 1, t, { phase: v * 9 }); },
  chick(ctx, u, c, v, t) {
    ball(ctx, 0, -u * 0.8, u * 0.8, c, { line: 1.4 });
    poly(ctx, [[u * 0.35, -u * 0.95], [u * 0.7, -u * 0.85], [u * 0.35, -u * 0.75]], CANDY.tangerine, 1);
    eyes(ctx, u * 0.05, -u * 1.05, u * 0.18, u * 0.1, t);
  },
  hen(ctx, u, c, v, t) {
    for (const x of [-0.2, 0.2]) line(ctx, [[x * u, -u * 0.4], [x * u, 0]], CANDY.tangerine, Math.max(1, u * 0.08));
    poly(ctx, [[-u * 0.6, -u * 0.9], [-u * 1.1, -u * 1.4], [-u * 0.95, -u * 0.75]], shade(c, 0.85), 1.2);
    oval(ctx, -u * 0.05, -u * 0.85, u * 0.75, u * 0.55, c, { line: 1.4 });
    ball(ctx, u * 0.5, -u * 1.45, u * 0.38, c, { line: 1.4 });
    ball(ctx, u * 0.45, -u * 1.85, u * 0.15, CANDY.cherry, { glossy: false, line: 1 });
    poly(ctx, [[u * 0.85, -u * 1.5], [u * 1.1, -u * 1.42], [u * 0.85, -u * 1.34]], CANDY.tangerine, 1);
    eyes(ctx, u * 0.6, -u * 1.55, 0, u * 0.08, t);
  },
  piglet(ctx, u, c, v, t) {
    for (const x of [-0.5, -0.2, 0.25, 0.55]) box(ctx, x * u - u * 0.1, -u * 0.35, u * 0.2, u * 0.35, shade(c, 0.9), u * 0.05, 1);
    oval(ctx, -u * 0.05, -u * 0.75, u * 0.85, u * 0.5, c, { line: 1.4 });
    ball(ctx, u * 0.7, -u * 0.95, u * 0.42, c, { line: 1.4 });
    oval(ctx, u * 1.0, -u * 0.88, u * 0.14, u * 0.12, CANDY.strawberry, { glossy: false, line: 1 });
    poly(ctx, [[u * 0.5, -u * 1.25], [u * 0.55, -u * 1.55], [u * 0.75, -u * 1.3]], c, 1);
    eyes(ctx, u * 0.72, -u * 1.05, u * 0.12, u * 0.07, t);
  },
  sheep(ctx, u, c, v, t) {
    for (const x of [-0.45, -0.15, 0.2, 0.5]) line(ctx, [[x * u, -u * 0.4], [x * u, 0]], CANDY.licorice, Math.max(1.5, u * 0.13));
    for (let i = 0; i < 8; i++) { const a = i * 0.8; ball(ctx, Math.cos(a) * u * 0.55, -u * 0.8 + Math.sin(a) * u * 0.28, u * 0.35, c, { glossy: false, line: 1 }); }
    oval(ctx, u * 0.85, -u * 0.95, u * 0.3, u * 0.35, CANDY.licorice, { line: 1.2 });
    eyes(ctx, u * 0.88, -u * 1.0, u * 0.1, u * 0.06, t, true);
  },
  haybale(ctx, u, c, v) {
    ctx.beginPath(); ctx.ellipse(0, -u * 0.8, u * 0.95, u * 0.8, 0, 0, TAU);
    paint(ctx, c, 0, -u * 0.8, u, 1.6);
    for (let r = 0.25; r < 0.9; r += 0.22) { ctx.beginPath(); ctx.ellipse(0, -u * 0.8, u * 0.95 * r, u * 0.8 * r, 0, 0, TAU); outline(ctx, CANDY.caramel, Math.max(1, u * 0.05)); }
  },
  cow(ctx, u, c, v, t) {
    for (const x of [-0.6, -0.3, 0.3, 0.6]) box(ctx, x * u - u * 0.1, -u * 0.55, u * 0.2, u * 0.55, c, u * 0.05, 1);
    oval(ctx, -u * 0.1, -u * 0.95, u * 0.9, u * 0.5, c, { line: 1.4 });
    for (const [x, y, r] of [[-0.4, -1.0, 0.25], [0.15, -0.85, 0.18]]) oval(ctx, x * u, y * u, r * u, r * u * 0.8, CANDY.licorice, { glossy: false, line: 0 });
    ball(ctx, u * 0.85, -u * 1.25, u * 0.4, c, { line: 1.4 });
    oval(ctx, u * 1.05, -u * 1.1, u * 0.25, u * 0.18, CANDY.bubblegum, { glossy: false, line: 1 });
    for (const k of [-1, 1]) poly(ctx, [[u * 0.85 + k * u * 0.15, -u * 1.55], [u * 0.85 + k * u * 0.35, -u * 1.8], [u * 0.85 + k * u * 0.3, -u * 1.5]], CANDY.cream, 1);
    eyes(ctx, u * 0.85, -u * 1.35, u * 0.14, u * 0.07, t);
  },
  tractor(ctx, u, c, v, t) {
    const spin = t * 4;
    box(ctx, -u * 0.95, -u * 1.15, u * 1.5, u * 0.65, c, u * 0.15, 1.6);
    box(ctx, -u * 0.95, -u * 1.85, u * 0.75, u * 0.75, mix(c, '#ffffff', 0.15), u * 0.12, 1.4);
    pane(ctx, -u * 0.58, -u * 1.5, u * 0.45);
    stem(ctx, u * 0.35, -u * 1.1, u * 0.55, Math.max(1, u * 0.08), CANDY.licorice);
    for (const [x, r] of [[-0.55, 0.55], [0.6, 0.35]]) {
      ball(ctx, x * u, -r * u, r * u, CANDY.licorice, { glossy: false, line: 1.4 });
      ball(ctx, x * u, -r * u, r * u * 0.45, CANDY.lemon, { glossy: false, line: 1 });
      line(ctx, [[x * u + Math.cos(spin) * r * u * 0.4, -r * u + Math.sin(spin) * r * u * 0.4], [x * u - Math.cos(spin) * r * u * 0.4, -r * u - Math.sin(spin) * r * u * 0.4]], shade(CANDY.lemon, 0.7), Math.max(1, u * 0.06));
    }
  },
  barn(ctx, u, c, v) {
    box(ctx, -u, -u * 1.5, u * 2, u * 1.5, c, u * 0.05, 1.6);
    poly(ctx, [[-u * 1.15, -u * 1.45], [-u * 0.6, -u * 2.1], [u * 0.6, -u * 2.1], [u * 1.15, -u * 1.45]], shade(c, 0.8), 1.6);
    box(ctx, -u * 0.45, -u * 0.95, u * 0.9, u * 0.95, '#ffffff', u * 0.05, 1.2);
    box(ctx, -u * 0.36, -u * 0.86, u * 0.72, u * 0.86, c, 0, 1);
    line(ctx, [[-u * 0.36, -u * 0.86], [u * 0.36, 0]], '#ffffff', Math.max(1, u * 0.07));
    line(ctx, [[u * 0.36, -u * 0.86], [-u * 0.36, 0]], '#ffffff', Math.max(1, u * 0.07));
    pane(ctx, 0, -u * 1.5, u * 0.35);
  },
  silo(ctx, u, c) {
    box(ctx, -u * 0.55, -u * 2.6, u * 1.1, u * 2.6, c, u * 0.1, 1.6);
    for (let i = 1; i < 5; i++) line(ctx, [[-u * 0.5, -u * 0.52 * i], [u * 0.5, -u * 0.52 * i]], shade(c, 0.8), Math.max(1, u * 0.05));
    ctx.beginPath(); ctx.arc(0, -u * 2.6, u * 0.55, Math.PI, 0); ctx.closePath();
    paint(ctx, CANDY.cherry, 0, -u * 2.8, u * 0.6, 1.4);
  },
  farmhouse(ctx, u, c, v) {
    box(ctx, -u, -u * 1.3, u * 2, u * 1.3, c, u * 0.05, 1.6);
    roof(ctx, -u * 1.2, u * 1.2, -u * 1.25, u * 0.85, CANDY.strawberry);
    box(ctx, u * 0.4, -u * 2.0, u * 0.25, u * 0.6, EARTH.stone, 0, 1.2);
    box(ctx, -u * 0.2, -u * 0.65, u * 0.4, u * 0.65, CANDY.mint, u * 0.08, 1.2);
    pane(ctx, -u * 0.6, -u * 0.85, u * 0.35); pane(ctx, u * 0.6, -u * 0.85, u * 0.35);
    // a porch full of flowers
    for (let i = 0; i < 4; i++) ball(ctx, -u * 0.9 + i * u * 0.6, -u * 0.08, u * 0.1, SPRINKLES[i], { glossy: false, line: 1 });
  },
};

/** Draw a world thing standing on (0, 0) (the ctx already moved and turned). t: time (s). */
export function drawWorldThing(ctx, kind, u, c, v, t = 0) {
  WORLD_DRAW[kind](ctx, u, c, v, t);
}

// ---- Floating things, past the galaxy ----------------------------------------------------------

function glowDisc(ctx, r, c, a) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
}

const COSMOS_DRAW = {
  cluster(ctx, u, c, v, t) {
    glowDisc(ctx, u * 1.3, c, 0.35);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + v * 9, d = u * 0.65 * Math.sqrt((i + 0.5) / 9);
      ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a + t * 0.1);
      ctx.scale(1, 0.5); glowDisc(ctx, u * 0.28, SPRINKLES[i % 5], 0.9); ctx.restore();
      dot(ctx, Math.cos(a) * d, Math.sin(a) * d, u * 0.05, '#ffffff');
    }
  },
  nebula(ctx, u, c, v, t) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + v * 7 + Math.sin(t * 0.2 + i) * 0.1;
      ctx.save(); ctx.translate(Math.cos(a) * u * 0.45, Math.sin(a) * u * 0.35);
      glowDisc(ctx, u * (0.55 + 0.1 * (i % 3)), i % 2 ? c : mix(c, CANDY.sky, 0.5), 0.45); ctx.restore();
    }
    for (let i = 0; i < 6; i++) sparkle(ctx, Math.cos(i * 2.2 + v) * u * 0.6, Math.sin(i * 2.2 + v) * u * 0.5, Math.max(2, u * 0.08), t + i, '#ffffff');
  },
  bubble(ctx, u, c, v, t) {
    glowDisc(ctx, u * 1.1, c, 0.15);
    ctx.beginPath(); ctx.arc(0, 0, u * 0.95, 0, TAU); outline(ctx, mix(c, '#ffffff', 0.4), Math.max(1.5, u * 0.05));
    for (let i = 0; i < 12; i++) { const a = i * 0.52 + v; dot(ctx, Math.cos(a) * u * 0.92, Math.sin(a) * u * 0.92, u * 0.04, CANDY.lemon); }
    gloss(ctx, -u * 0.45, -u * 0.45, u * 0.3, 0.6);
  },
  web(ctx, u, c, v, t) {
    glowDisc(ctx, u * 1.2, c, 0.2);
    const pts = Array.from({ length: 9 }, (_, i) => [Math.cos(i * 2.4 + v * 9) * u * (0.3 + (i % 3) * 0.3), Math.sin(i * 2.4 + v * 9) * u * (0.3 + ((i + 1) % 3) * 0.3)]);
    for (let i = 0; i < pts.length; i++) {
      line(ctx, [pts[i], pts[(i + 1) % pts.length]], rgba(mix(c, CANDY.sky, 0.4), 0.7), Math.max(1, u * 0.04));
      line(ctx, [pts[i], pts[(i + 3) % pts.length]], rgba(c, 0.5), Math.max(1, u * 0.03));
    }
    for (const [x, y] of pts) { ctx.save(); ctx.translate(x, y); glowDisc(ctx, u * 0.14, CANDY.bubblegum, 0.9); ctx.restore(); }
  },
};

/** Draw a cosmos thing round (0, 0) (the ctx already moved there). */
export function drawCosmosThing(ctx, kind, u, c, v, t = 0) {
  COSMOS_DRAW[kind](ctx, u, c, v, t);
}
