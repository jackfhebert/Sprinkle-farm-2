// Gum Roll: drawing. Seen from above (a little tilted, so things stand up),
// the sticky gumball sits in the middle and the candy world rolls past.
// The world is drawn as a planet seen from straight above the ball: while
// the ball is small the planet is so big it looks flat and goes on for
// ever; as the camera pulls back the edges start to curve, then the
// horizon shows, with space round it, and things near the edge stand out
// from the planet like trees on a little world.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as G from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, gloss, shadow, sprinkle, stem, paint, poly, tube, sparkle } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { WORLD_MAIN, GROUNDS, WASH, isWorldKind, isCosmosKind, drawWorldThing, drawCosmosThing } from './worlds.js';

const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
/** The ball takes up about 1/VIEW of the screen's short side. */
export const VIEW = 15;
/** The camera's tilt, for the ball (screen y = y*TILT_C - up*TILT_S). */
const TILT_C = 0.8, TILT_S = 0.6;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const pickOf = (list, v) => list[((Math.floor(v * list.length) % list.length) + list.length) % list.length];

// ---- The things --------------------------------------------------------------------------------
// Each is drawn standing on (0, 0) with up = -y, u = its footprint radius in px.

const MAIN = {
  sprinkle: SPRINKLES.slice(0, 5),
  jellybean: [CANDY.cherry, CANDY.lemon, CANDY.lime, CANDY.grape, CANDY.tangerine, CANDY.sky],
  gumdrop: [CANDY.cherry, CANDY.grape, CANDY.tangerine, CANDY.mint, CANDY.lemon],
  sweet: [CANDY.strawberry, CANDY.sky, CANDY.lemon, CANDY.mint],
  marshmallow: [CANDY.cream, CANDY.bubblegum, CANDY.cream],
  cupcake: [CANDY.bubblegum, CANDY.mint, CANDY.vanilla, CANDY.grape],
  lollipop: [CANDY.cherry, CANDY.grape, CANDY.sky, CANDY.lime],
  donut: [CANDY.bubblegum, CANDY.chocolate, CANDY.vanilla, CANDY.mint],
  cake: [CANDY.strawberry, CANDY.vanilla, CANDY.chocolate],
  cane: [CANDY.cherry, CANDY.mint],
  machine: [CANDY.cherry, CANDY.blueberry],
  house: [CANDY.cookie],
  lollytree: [CANDY.cherry, CANDY.tangerine, CANDY.grape, CANDY.lime],
  cotton: [CANDY.bubblegum, CANDY.sky, CANDY.grape],
  castle: [CANDY.bubblegum, CANDY.grape, CANDY.vanilla],
  jelly: [CANDY.lime, CANDY.cherry, CANDY.grape, CANDY.tangerine],
  crystal: [CANDY.sky, CANDY.grape, CANDY.bubblegum, CANDY.mint],
  choc: [CANDY.chocolate, CANDY.caramel],
  volcano: [CANDY.tangerine, CANDY.caramel],
  mountain: [CANDY.blueberry, CANDY.grape, CANDY.pistachio],
  peak: [CANDY.grape, CANDY.blueberry, CANDY.strawberry],
};
/** How tall each thing is, in footprint radii (for knowing what might poke onto the screen). */
const TALL = 4;
export const colorOf = (kind, v) => pickOf(MAIN[kind] ?? WORLD_MAIN[kind] ?? [CANDY.bubblegum], v);
/** One Colour / Rainbow: the colour of each group (so you can see which ones stick). */
export const GROUP_COLOURS = { [G.COLOURS]: [CANDY.cherry, CANDY.lemon, CANDY.sky, CANDY.lime], [G.RAINBOW]: [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.lime, CANDY.sky, CANDY.grape] };

function gumdropShape(ctx, w, h, color) {
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.bezierCurveTo(-w / 2, -h * 0.9, -w * 0.28, -h, 0, -h);
  ctx.bezierCurveTo(w * 0.28, -h, w / 2, -h * 0.9, w / 2, 0);
  ctx.closePath();
  paint(ctx, color, 0, -h * 0.5, Math.max(w, h) * 0.6, 1.4);
}

function swirl(ctx, x, y, r, color) {
  ball(ctx, x, y, r, color, { glossy: false, line: 1.6 });
  ctx.save();
  ctx.beginPath();
  for (let a = 0; a < TAU * 2.2; a += 0.25) {
    const rr = (a / (TAU * 2.2)) * r * 0.92;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    a ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, r * 0.2);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  gloss(ctx, x, y, r);
}

function mountainShape(ctx, u, h, color, peaks, v) {
  const pts = [[-u * 1.15, 0]];
  for (let i = 0; i < peaks; i++) {
    const k = (i + 0.5) / peaks;
    pts.push([-u + 2 * u * (k - 0.25 / peaks), -h * (0.62 + 0.1 * Math.sin(i * 3 + v * 9))]);
    pts.push([-u + 2 * u * k, -h * (i === Math.floor(peaks / 2) ? 1 : 0.8)]);
  }
  pts.push([u * 1.15, 0]);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.5, Math.min(y0, y1) - h * 0.04, x1, y1);
  }
  ctx.closePath();
  paint(ctx, color, 0, -h * 0.5, Math.max(u, h), 2);
  return pts;
}

function icingCap(ctx, x, y, w, color = '#ffffff') {
  ctx.beginPath();
  ctx.moveTo(x - w, y + w * 0.6);
  ctx.quadraticCurveTo(x - w * 0.5, y - w * 0.3, x, y - w * 0.3);
  ctx.quadraticCurveTo(x + w * 0.5, y - w * 0.3, x + w, y + w * 0.6);
  for (let i = 3; i >= 0; i--) {
    const px = x - w + (2 * w * i) / 3;
    ctx.quadraticCurveTo(px + w / 3, y + w * (i % 2 ? 1.1 : 0.5), px, y + w * 0.6);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  outline(ctx, CANDY.cream, 1);
}

const DRAW = {
  sprinkle(ctx, u, c, v) {
    sprinkle(ctx, 0, -u * 0.3, u * 2.4, v * Math.PI, c);
  },
  jellybean(ctx, u, c, v) {
    oval(ctx, 0, -u * 0.55, u, u * 0.58, c, { rot: (v - 0.5) * 0.8, line: 1 });
  },
  gumdrop(ctx, u, c, v) {
    gumdropShape(ctx, u * 2, u * 1.8, c);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const d = Math.max(1, u * 0.12);
    for (let i = 0; i < 6; i++) ctx.fillRect(Math.cos(i * 2.3 + v * 9) * u * 0.55, -u * (0.4 + (i % 3) * 0.4), d, d);
    gloss(ctx, -u * 0.35, -u * 1.25, u * 0.4);
  },
  sweet(ctx, u, c) {
    const y = -u * 0.7, w = mix(c, '#ffffff', 0.45);
    for (const k of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(k * u * 0.5, y);
      ctx.lineTo(k * u * 1.25, y - u * 0.45);
      ctx.lineTo(k * u * 1.25, y + u * 0.45);
      ctx.closePath();
      ctx.fillStyle = w; ctx.fill(); outline(ctx, c, 1);
    }
    ball(ctx, 0, y, u * 0.68, c, { line: 1.2 });
  },
  marshmallow(ctx, u, c) {
    ctx.beginPath();
    ctx.roundRect(-u * 0.9, -u * 1.5, u * 1.8, u * 1.5, u * 0.35);
    paint(ctx, c, 0, -u * 0.75, u, 1.2);
    oval(ctx, 0, -u * 1.42, u * 0.82, u * 0.28, mix(c, '#ffffff', 0.5), { glossy: false, line: 0.8 });
  },
  cupcake(ctx, u, c, v) {
    ctx.beginPath();
    ctx.moveTo(-u * 0.75, 0); ctx.lineTo(u * 0.75, 0); ctx.lineTo(u, -u * 1.1); ctx.lineTo(-u, -u * 1.1); ctx.closePath();
    paint(ctx, CANDY.caramel, 0, -u * 0.5, u, 1.2);
    ctx.strokeStyle = rgba(CANDY.cream, 0.55); ctx.lineWidth = Math.max(0.8, u * 0.08);
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) { ctx.moveTo(i * u * 0.3, 0); ctx.lineTo(i * u * 0.4, -u * 1.08); }
    ctx.stroke();
    oval(ctx, 0, -u * 1.35, u * 1.1, u * 0.5, c, { glossy: false, line: 1.2 });
    oval(ctx, 0, -u * 1.75, u * 0.78, u * 0.42, c, { glossy: false, line: 1.2 });
    oval(ctx, 0, -u * 2.1, u * 0.45, u * 0.32, c, { line: 1.2 });
    for (let i = 0; i < 5; i++) sprinkle(ctx, Math.cos(i * 2.5 + v * 7) * u * 0.7, -u * (1.35 + (i % 3) * 0.25), u * 0.28, i * 1.3, SPRINKLES[i]);
    ball(ctx, u * 0.05, -u * 2.5, u * 0.24, CANDY.cherry, { line: 1 });
  },
  lollipop(ctx, u, c) {
    stem(ctx, 0, 0, u * 2.6, Math.max(1.5, u * 0.22), CANDY.cream);
    swirl(ctx, 0, -u * 2.9, u * 0.95, c);
  },
  donut(ctx, u, c, v) {
    const y = -u * 0.45;
    oval(ctx, 0, y, u, u * 0.6, CANDY.cookie, { glossy: false, line: 1.4 });
    oval(ctx, 0, y - u * 0.12, u * 0.86, u * 0.46, c, { line: 1 });
    oval(ctx, 0, y - u * 0.1, u * 0.3, u * 0.15, shade(CANDY.cookie, 0.25), { glossy: false, line: 1 });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + v * 6, rr = 0.5 + (i % 3) * 0.1;
      sprinkle(ctx, Math.cos(a) * u * rr, y - u * 0.12 + Math.sin(a) * u * rr * 0.5, u * 0.18, a * 2, SPRINKLES[i % 5]);
    }
  },
  cake(ctx, u, c) {
    const layer = (y, w, h, col) => {
      ctx.beginPath(); ctx.roundRect(-w, y - h, w * 2, h, Math.min(w, h) * 0.15);
      paint(ctx, col, 0, y - h / 2, w, 1.4);
      oval(ctx, 0, y - h, w, w * 0.22, mix(col, '#ffffff', 0.55), { glossy: false, line: 1 });
    };
    layer(0, u, u * 0.9, c);
    layer(-u * 0.95, u * 0.72, u * 0.75, mix(c, CANDY.cream, 0.3));
    for (const k of [-0.35, 0, 0.35]) {
      ctx.fillStyle = CANDY.sky; ctx.fillRect(k * u - u * 0.05, -u * 2.25, u * 0.1, u * 0.45);
      ball(ctx, k * u, -u * 2.33, u * 0.08, CANDY.lemon, { glossy: false, line: 0 });
    }
    ball(ctx, 0, -u * 1.85, u * 0.14, CANDY.cherry, { line: 1 });
  },
  cane(ctx, u, c) {
    const w = u * 0.55, path = () => {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -u * 3); ctx.arc(u * 0.6, -u * 3, u * 0.6, Math.PI, 0); ctx.lineTo(u * 1.2, -u * 2.6);
    };
    tube(ctx, path, '#ffffff', w);
    ctx.save();
    path();
    ctx.setLineDash([w * 0.9, w * 0.9]);
    ctx.strokeStyle = c; ctx.lineWidth = w * 0.85; ctx.lineCap = 'butt';
    ctx.stroke();
    ctx.restore();
  },
  machine(ctx, u, c, v) {
    ctx.beginPath(); ctx.moveTo(-u * 0.75, 0); ctx.lineTo(u * 0.75, 0); ctx.lineTo(u * 0.5, -u * 1.2); ctx.lineTo(-u * 0.5, -u * 1.2); ctx.closePath();
    paint(ctx, c, 0, -u * 0.6, u, 1.6);
    ball(ctx, 0, -u * 0.55, u * 0.14, CANDY.gold, { line: 1 });
    const y = -u * 2.15;
    ctx.beginPath(); ctx.arc(0, y, u * 1.05, 0, TAU);
    ctx.fillStyle = rgba(CANDY.sky, 0.35); ctx.fill();
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + v * 5, rr = (0.25 + (i % 4) * 0.2) * u;
      ball(ctx, Math.cos(a) * rr, y + u * 0.3 + Math.sin(a) * rr * 0.75, u * 0.2, SPRINKLES[i % 5], { glossy: false, line: 0.8 });
    }
    ctx.beginPath(); ctx.arc(0, y, u * 1.05, 0, TAU); outline(ctx, CANDY.sky, 1.6);
    gloss(ctx, 0, y, u * 1.05);
    oval(ctx, 0, y - u * 1.05, u * 0.4, u * 0.18, c, { line: 1.2 });
  },
  house(ctx, u, c, v) {
    ctx.beginPath(); ctx.rect(-u * 0.9, -u * 1.3, u * 1.8, u * 1.3);
    paint(ctx, c, 0, -u * 0.65, u, 1.6);
    poly(ctx, [[-u * 1.15, -u * 1.25], [0, -u * 2.5], [u * 1.15, -u * 1.25]], CANDY.chocolate, 1.6);
    icingCap(ctx, 0, -u * 2.3, u * 0.35);
    ctx.beginPath(); ctx.moveTo(-u * 1.15, -u * 1.25); ctx.lineTo(0, -u * 2.5); ctx.lineTo(u * 1.15, -u * 1.25);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, u * 0.12); ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-u * 0.22, -u * 0.75, u * 0.44, u * 0.75, [u * 0.22, u * 0.22, 0, 0]);
    paint(ctx, CANDY.darkChocolate, 0, -u * 0.4, u * 0.4, 1);
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.rect(k * u * 0.58 - u * 0.17, -u * 1.0, u * 0.34, u * 0.3);
      ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 1);
    }
    for (let i = 0; i < 3; i++) ball(ctx, (i - 1) * u * 0.42, -u * 1.55 + Math.abs(i - 1) * u * 0.25 - (i === 1 ? u * 0.15 : 0), u * 0.12, SPRINKLES[(i + Math.floor(v * 5)) % 5], { glossy: false, line: 0.8 });
  },
  lollytree(ctx, u, c) {
    stem(ctx, 0, 0, u * 2.2, u * 0.4, EARTH.bark);
    swirl(ctx, 0, -u * 2.9, u * 1.15, c);
  },
  cotton(ctx, u, c, v) {
    stem(ctx, 0, 0, u * 1.8, u * 0.28, CANDY.cream);
    const puffs = [[0, -2.9, 0.75], [-0.7, -2.4, 0.6], [0.7, -2.45, 0.62], [-0.35, -3.35, 0.55], [0.4, -3.3, 0.55]];
    for (const [px, py, pr] of puffs) ball(ctx, px * u, py * u, pr * u, mix(c, '#ffffff', 0.15 + v * 0.15), { glossy: false, line: 1.2 });
    gloss(ctx, -u * 0.2, -u * 3.1, u * 0.8, 0.5);
  },
  castle(ctx, u, c) {
    ctx.beginPath(); ctx.rect(-u, -u * 1.3, u * 2, u * 1.3);
    paint(ctx, c, 0, -u * 0.65, u, 1.6);
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.rect(-u + i * u * 0.45, -u * 1.48, u * 0.25, u * 0.2); ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1); }
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.rect(k * u - u * 0.3, -u * 2.2, u * 0.6, u * 2.2);
      paint(ctx, mix(c, '#ffffff', 0.2), k * u, -u * 1.1, u * 0.6, 1.6);
      poly(ctx, [[k * u - u * 0.4, -u * 2.2], [k * u, -u * 3.1], [k * u + u * 0.4, -u * 2.2]], CANDY.strawberry, 1.4);
      ctx.fillStyle = CANDY.lemon; ctx.fillRect(k * u - u * 0.01, -u * 3.4, Math.max(1, u * 0.04), u * 0.32);
      ctx.beginPath(); ctx.moveTo(k * u + u * 0.03, -u * 3.4); ctx.lineTo(k * u + u * 0.3, -u * 3.3); ctx.lineTo(k * u + u * 0.03, -u * 3.2); ctx.fillStyle = CANDY.mint; ctx.fill();
    }
    ctx.beginPath(); ctx.roundRect(-u * 0.3, -u * 0.8, u * 0.6, u * 0.8, [u * 0.3, u * 0.3, 0, 0]);
    paint(ctx, CANDY.chocolate, 0, -u * 0.4, u * 0.5, 1.2);
  },
  jelly(ctx, u, c) {
    ctx.save();
    ctx.globalAlpha *= 0.9;
    ctx.beginPath();
    ctx.moveTo(-u * 1.1, 0);
    ctx.bezierCurveTo(-u * 1.1, -u * 1.5, u * 1.1, -u * 1.5, u * 1.1, 0);
    ctx.closePath();
    paint(ctx, c, 0, -u * 0.6, u * 1.1, 2);
    ctx.restore();
    gloss(ctx, -u * 0.2, -u * 0.9, u * 0.9);
  },
  crystal(ctx, u, c, v) {
    const spikes = [[-0.55, 1.6, -0.35], [0.5, 1.8, 0.3], [0, 2.6, 0.02], [-0.25, 1.2, -0.6], [0.3, 1.3, 0.7]];
    for (const [dx, h, a] of spikes) {
      ctx.save();
      ctx.translate(dx * u, 0);
      ctx.rotate(a * 0.5);
      const w = u * 0.32, col = pickOf(MAIN.crystal, v + dx);
      poly(ctx, [[-w, 0], [-w, -h * u * 0.8], [0, -h * u], [w, -h * u * 0.8], [w, 0]], mix(col, '#ffffff', 0.25), 1.4);
      ctx.beginPath(); ctx.moveTo(0, -h * u); ctx.lineTo(0, 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1, w * 0.2); ctx.stroke();
      ctx.restore();
    }
  },
  choc(ctx, u, c, v) {
    mountainShape(ctx, u, u * 1.5, c, 1, v);
    ctx.beginPath();
    ctx.moveTo(-u * 0.45, -u * 1.05);
    for (let i = 0; i <= 6; i++) ctx.quadraticCurveTo(-u * 0.45 + (i - 0.5) * u * 0.15, -u * (i % 2 ? 0.75 : 0.95), -u * 0.45 + i * u * 0.15, -u * 1.05);
    ctx.quadraticCurveTo(0, -u * 1.75, -u * 0.45, -u * 1.05);
    ctx.fillStyle = CANDY.caramel; ctx.fill();
    icingCap(ctx, 0, -u * 1.42, u * 0.22, CANDY.cream);
  },
  volcano(ctx, u, c, v) {
    ctx.beginPath(); ctx.moveTo(-u * 1.15, 0); ctx.quadraticCurveTo(-u * 0.5, -u * 0.5, -u * 0.32, -u * 1.5); ctx.lineTo(u * 0.32, -u * 1.5); ctx.quadraticCurveTo(u * 0.5, -u * 0.5, u * 1.15, 0); ctx.closePath();
    paint(ctx, c, 0, -u * 0.7, u, 2);
    for (let i = 0; i < 6; i++) ball(ctx, (i - 2.5) * u * 0.13, -u * (1.6 + (i % 2) * 0.12), u * 0.17, i % 2 ? '#ffffff' : CANDY.sky, { glossy: false, line: 1 });
    for (let i = 0; i < 3; i++) ball(ctx, Math.cos(i * 2 + v * 4) * u * 0.3, -u * (2.0 + i * 0.3), u * 0.1, CANDY.sky, { line: 0.8 });
  },
  mountain(ctx, u, c, v) {
    const pts = mountainShape(ctx, u, u * 1.9, c, 1, v);
    const top = pts[2];
    icingCap(ctx, top[0], top[1] + u * 0.25, u * 0.38);
  },
  peak(ctx, u, c, v) {
    const pts = mountainShape(ctx, u, u * 2.2, c, 3, v);
    for (let i = 2; i < pts.length - 1; i += 2) icingCap(ctx, pts[i][0], pts[i][1] + u * 0.22, u * 0.26);
  },
};

/**
 * A thing from the world, standing on (x, y), u = footprint radius in px.
 * rot turns it (on the planet's curve); tiny ones are just a dot.
 */
export function drawThing(ctx, kind, x, y, u, v = 0, rot = 0, t = 0, col = null) {
  if (isSpaceKind(kind) || isCosmosKind(kind)) return drawSpaceThing(ctx, kind, x + Math.sin(rot) * u * 0.7, y - Math.cos(rot) * u * 0.7, u, v, t);
  const c = col ?? colorOf(kind, v);
  if (u < 5) {
    // Far off or tiny: just a dot.
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + Math.sin(rot) * u * 0.6, y - Math.cos(rot) * u * 0.6, Math.max(0.8, u * 0.75), 0, TAU);
    ctx.fill();
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (u < 14) simple(ctx, kind, u, c);
  else {
    if (u > 24 && kind !== 'sprinkle') shadow(ctx, u * 0.15, 0, u * 1.1, u * 0.38, 0.2);
    if (isWorldKind(kind)) drawWorldThing(ctx, kind, u, c, v, t);
    else (DRAW[kind] ?? DRAW.gumdrop)(ctx, u, c, v);
  }
  ctx.restore();
}

/** Small: a quick shape in the thing's colours (a stick and a top for the tall ones). */
const STICKS = { lollipop: [2.6, CANDY.cream], lollytree: [2.2, EARTH.bark], cotton: [1.8, CANDY.cream], machine: [1.2, null], cane: [2.6, '#ffffff'] };
const LOW = { sprinkle: 0.35, jellybean: 0.6, donut: 0.5, marshmallow: 0.8, sweet: 0.7 };
function simple(ctx, kind, u, c) {
  const st = STICKS[kind];
  let y = -u * (LOW[kind] ?? 1);
  let r = u * (LOW[kind] ? Math.max(0.6, LOW[kind]) : 1);
  if (st) {
    ctx.fillStyle = st[1] ?? c;
    ctx.fillRect(-u * 0.2, -u * st[0], u * 0.4, u * st[0]);
    y = -u * (st[0] + 0.3);
    r = u * 0.9;
    if (kind === 'machine') c = CANDY.sky;
  }
  ctx.beginPath();
  if (kind === 'mountain' || kind === 'peak' || kind === 'choc' || kind === 'volcano' || kind === 'house' || kind === 'castle') {
    ctx.moveTo(-u * 1.1, 0); ctx.lineTo(0, -u * 2); ctx.lineTo(u * 1.1, 0); ctx.closePath();
  } else ctx.arc(0, y, r, 0, TAU);
  ctx.fillStyle = c;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = shade(c, 0.4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(-r * 0.35, y - r * 0.35, r * 0.25, 0, TAU); ctx.fill();
}


// ---- Space things ------------------------------------------------------------------------------
// Floating, drawn round their middle (0, 0), u = their radius in px.

const SPACE_MAIN = {
  starcandy: [CANDY.lemon, CANDY.bubblegum, CANDY.sky, CANDY.mint],
  spacegum: [CANDY.grape, CANDY.mint, CANDY.strawberry, CANDY.sky],
  rock: [CANDY.cookie, CANDY.caramel, CANDY.chocolate],
  alien: [CANDY.lime, CANDY.mint, CANDY.grape],
  rocket: [CANDY.cherry, CANDY.blueberry, CANDY.tangerine],
  comet: [CANDY.sky, CANDY.mint, CANDY.bubblegum],
  satellite: [CANDY.vanilla, CANDY.cream],
  asteroid: [CANDY.cookie, CANDY.chocolate, CANDY.caramel],
  ufo: [CANDY.grape, CANDY.strawberry, CANDY.mint],
  moonlet: [EARTH.stone, CANDY.cream, CANDY.peanut],
  moon: [CANDY.cream, EARTH.stone, CANDY.vanilla],
  cookieplanet: [CANDY.cookie, CANDY.peanut],
  planet: [CANDY.mint, CANDY.sky, CANDY.strawberry, CANDY.lime],
  ringplanet: [CANDY.tangerine, CANDY.grape, CANDY.blueberry],
  jellyplanet: [CANDY.grape, CANDY.lime, CANDY.cherry],
  giant: [CANDY.tangerine, CANDY.caramel, CANDY.toffee],
  sun: [CANDY.lemon],
  bigsun: [CANDY.tangerine],
  galaxy: [CANDY.grape, CANDY.bubblegum, CANDY.sky],
};
export const isSpaceKind = (kind) => kind in SPACE_MAIN;

function glow(ctx, r, color, a = 0.45) {
  const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
}
function lumpy(ctx, u, c, v, n = 9) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, k = 0.8 + 0.25 * G.hash(Math.floor(v * 1000), i, 3, 4);
    pts.push([Math.cos(a) * u * k, Math.sin(a) * u * k]);
  }
  poly(ctx, pts, c, 1.6);
  for (let i = 0; i < 3; i++) {
    const a = v * 9 + i * 2.1, d = u * (0.2 + 0.18 * i);
    oval(ctx, Math.cos(a) * d, Math.sin(a) * d, u * 0.17, u * 0.12, shade(c, 0.2), { glossy: false, line: 0.8 });
  }
}
function bands(ctx, u, c, n, v) {
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, u, 0, TAU); ctx.clip();
  for (let i = 0; i < n; i++) {
    const y = -u + ((i + 0.5) / n) * 2 * u;
    ctx.beginPath();
    ctx.moveTo(-u, y);
    for (let x = -u; x <= u; x += u / 6) ctx.lineTo(x, y + Math.sin(x / u * 5 + i + v * 7) * u * 0.05);
    ctx.lineTo(u, y + u * 0.12); ctx.lineTo(-u, y + u * 0.12); ctx.closePath();
    ctx.fillStyle = i % 2 ? rgba('#ffffff', 0.32) : rgba(shade(c, 0.25), 0.35);
    ctx.fill();
  }
  ctx.restore();
}
function starPath(ctx, r, k = 0.45, n = 5) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -HALF_PI + (i * Math.PI) / n, rr = i % 2 ? r * k : r;
    i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}

const SPACE_DRAW = {
  starcandy(ctx, u, c, v, t) {
    ctx.rotate(v * 2 + t * (v - 0.5));
    starPath(ctx, u * 1.1);
    paint(ctx, c, 0, 0, u, 1.6);
    gloss(ctx, 0, 0, u * 0.7);
  },
  spacegum(ctx, u, c) {
    glow(ctx, u * 1.5, c);
    ball(ctx, 0, 0, u * 0.9, c, { line: 1.4 });
  },
  rock(ctx, u, c, v) { lumpy(ctx, u, c, v); },
  alien(ctx, u, c, v, t) {
    const bob = Math.sin(t * 2 + v * 9) * u * 0.06;
    ctx.translate(0, bob);
    // The little saucer it rides in, a glass dome, and a friendly face.
    ctx.beginPath(); ctx.arc(0, -u * 0.05, u * 0.62, Math.PI, 0); ctx.fillStyle = rgba(CANDY.sky, 0.3); ctx.fill();
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(k * u * 0.15, -u * 0.45); ctx.lineTo(k * u * 0.32, -u * 0.8);
      ctx.strokeStyle = shade(c, 0.3); ctx.lineWidth = Math.max(1, u * 0.06); ctx.stroke();
      ball(ctx, k * u * 0.32, -u * 0.82, u * 0.09, CANDY.lemon, { glossy: false, line: 0.8 });
    }
    ball(ctx, 0, -u * 0.12, u * 0.45, c, { line: 1.4 });
    eyes(ctx, 0, -u * 0.18, u * 0.16, u * 0.1, t + v * 5);
    smile(ctx, 0, -u * 0.0, u * 0.12, true);
    oval(ctx, 0, u * 0.3, u, u * 0.32, CANDY.grape, { line: 1.6 });
    for (let i = 0; i < 5; i++) ball(ctx, (i - 2) * u * 0.36, u * 0.33, u * 0.07, Math.floor(t * 3 + i) % 2 ? CANDY.lemon : CANDY.mint, { glossy: false, line: 0 });
  },
  rocket(ctx, u, c, v) {
    ctx.rotate(v * TAU);
    for (const k of [-1, 1]) poly(ctx, [[k * u * 0.25, u * 0.35], [k * u * 0.55, u * 0.85], [k * u * 0.25, u * 0.7]], CANDY.sky, 1.2);
    ball(ctx, 0, u * 0.95, u * 0.2, CANDY.lemon, { glossy: false, line: 0 });
    ball(ctx, 0, u * 0.85, u * 0.16, CANDY.tangerine, { glossy: false, line: 0 });
    ctx.beginPath(); ctx.roundRect(-u * 0.3, -u * 0.6, u * 0.6, u * 1.35, u * 0.12);
    paint(ctx, CANDY.cream, 0, 0, u * 0.7, 1.4);
    ctx.fillStyle = c;
    for (const y of [-0.2, 0.25]) ctx.fillRect(-u * 0.3, y * u, u * 0.6, u * 0.12);
    poly(ctx, [[-u * 0.3, -u * 0.6], [0, -u * 1.1], [u * 0.3, -u * 0.6]], c, 1.4);
    ball(ctx, 0, -u * 0.38, u * 0.13, CANDY.blueberry, { line: 1 });
  },
  comet(ctx, u, c, v) {
    ctx.rotate(v * TAU);
    const g = ctx.createLinearGradient(0, 0, u * 3.2, 0);
    g.addColorStop(0, rgba(c, 0.85)); g.addColorStop(1, rgba(c, 0));
    ctx.beginPath(); ctx.moveTo(0, -u * 0.55); ctx.quadraticCurveTo(u * 1.6, -u * 0.5, u * 3.2, 0); ctx.quadraticCurveTo(u * 1.6, u * 0.5, 0, u * 0.55); ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    for (let i = 0; i < 5; i++) sparkleDot(ctx, u * (0.8 + i * 0.5), Math.sin(i * 2 + v * 9) * u * 0.25, u * 0.08);
    ball(ctx, 0, 0, u * 0.6, mix(c, '#ffffff', 0.5), { line: 1.4 });
  },
  satellite(ctx, u, c, v) {
    ctx.rotate(v * TAU);
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.rect(k > 0 ? u * 0.3 : -u * 1.05, -u * 0.25, u * 0.75, u * 0.5);
      paint(ctx, CANDY.blueberry, k * u * 0.67, 0, u * 0.4, 1.2);
      ctx.strokeStyle = rgba('#ffffff', 0.5); ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 1; i < 3; i++) { const x = (k > 0 ? u * 0.3 : -u * 1.05) + i * u * 0.25; ctx.moveTo(x, -u * 0.25); ctx.lineTo(x, u * 0.25); }
      ctx.stroke();
    }
    ctx.beginPath(); ctx.roundRect(-u * 0.32, -u * 0.32, u * 0.64, u * 0.64, u * 0.1);
    paint(ctx, c, 0, 0, u * 0.4, 1.4);
    swirl(ctx, 0, -u * 0.55, u * 0.22, CANDY.cherry);
  },
  asteroid(ctx, u, c, v) {
    lumpy(ctx, u, c, v, 11);
    for (let i = 0; i < 4; i++) {
      const a = v * 5 + i * 1.6, d = u * 0.55;
      ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a + HALF_PI);
      poly(ctx, [[-u * 0.07, 0], [0, -u * 0.25], [u * 0.07, 0]], pickOf(MAIN.crystal, v + i * 0.3), 0.8);
      ctx.restore();
    }
  },
  ufo(ctx, u, c, v, t) {
    ctx.beginPath(); ctx.arc(0, -u * 0.15, u * 0.5, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = rgba(CANDY.sky, 0.55); ctx.fill(); outline(ctx, CANDY.sky, 1.2);
    ball(ctx, 0, -u * 0.25, u * 0.22, CANDY.lime, { line: 1 });
    eyes(ctx, 0, -u * 0.28, u * 0.08, u * 0.05, t + v * 3);
    oval(ctx, 0, 0, u, u * 0.36, c, { line: 1.8 });
    for (let i = 0; i < 7; i++) ball(ctx, (i - 3) * u * 0.26, u * 0.05 + Math.abs(i - 3) * -u * 0.02, u * 0.07, Math.floor(t * 4 + i) % 2 ? CANDY.lemon : CANDY.bubblegum, { glossy: false, line: 0 });
  },
  moonlet(ctx, u, c, v) {
    ball(ctx, 0, 0, u, c, { line: 1.6 });
    for (let i = 0; i < 4; i++) oval(ctx, Math.cos(v * 7 + i * 1.7) * u * 0.5, Math.sin(v * 7 + i * 1.7) * u * 0.5, u * 0.16, u * 0.12, shade(c, 0.15), { glossy: false, line: 0.8 });
  },
  moon(ctx, u, c, v, t) {
    glow(ctx, u * 1.25, CANDY.cream, 0.3);
    SPACE_DRAW.moonlet(ctx, u, c, v);
    eyes(ctx, -u * 0.05, -u * 0.05, u * 0.28, u * 0.13, t, true);
    smile(ctx, -u * 0.05, u * 0.3, u * 0.18);
  },
  cookieplanet(ctx, u, c, v) {
    ball(ctx, 0, 0, u, c, { line: 1.6 });
    for (let i = 0; i < 8; i++) {
      const a = v * 11 + i * 2.4, d = u * (0.2 + (i % 4) * 0.18);
      oval(ctx, Math.cos(a) * d, Math.sin(a) * d, u * 0.12, u * 0.09, CANDY.darkChocolate, { glossy: false, rot: a, line: 0.6 });
    }
  },
  planet(ctx, u, c, v) {
    glow(ctx, u * 1.2, CANDY.sky, 0.35);
    ball(ctx, 0, 0, u, c, { glossy: false, line: 1.6 });
    bands(ctx, u, c, 5, v);
    gloss(ctx, 0, 0, u);
  },
  ringplanet(ctx, u, c, v) {
    const ring = pickOf([CANDY.lemon, CANDY.bubblegum, CANDY.mint], v);
    const rr = (from, to) => {
      ctx.beginPath(); ctx.ellipse(0, 0, u * 1.7, u * 0.45, -0.35, from, to);
      ctx.strokeStyle = shade(ring, 0.3); ctx.lineWidth = u * 0.22; ctx.stroke();
      ctx.strokeStyle = ring; ctx.lineWidth = u * 0.15; ctx.stroke();
    };
    rr(Math.PI, TAU);
    ball(ctx, 0, 0, u * 0.85, c, { glossy: false, line: 1.6 });
    bands(ctx, u * 0.85, c, 4, v);
    gloss(ctx, 0, 0, u * 0.85);
    rr(0, Math.PI);
  },
  jellyplanet(ctx, u, c, v) {
    ctx.save(); ctx.globalAlpha *= 0.85;
    ball(ctx, 0, 0, u, c, { glossy: false, line: 1.6 });
    ctx.restore();
    for (let i = 0; i < 5; i++) ball(ctx, Math.cos(v * 9 + i * 1.3) * u * 0.5, Math.sin(v * 9 + i * 1.3) * u * 0.45, u * 0.08, mix(c, '#ffffff', 0.5), { glossy: false, line: 0 });
    gloss(ctx, 0, 0, u, 0.9);
  },
  giant(ctx, u, c, v) {
    ball(ctx, 0, 0, u, c, { glossy: false, line: 1.8 });
    bands(ctx, u, c, 8, v);
    oval(ctx, u * 0.3, u * 0.3, u * 0.22, u * 0.13, CANDY.cherry, { glossy: false, line: 1 });
    gloss(ctx, 0, 0, u);
  },
  sun(ctx, u, c, v, t) {
    glow(ctx, u * 1.8, c, 0.5);
    ctx.save();
    ctx.rotate(t * 0.2 + v * 3);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      poly(ctx, [[-u * 0.18, -u * 0.9], [0, -u * 1.35], [u * 0.18, -u * 0.9]], i % 2 ? CANDY.tangerine : c, 1);
    }
    ctx.restore();
    ball(ctx, 0, 0, u * 0.95, c, { line: 1.8 });
    eyes(ctx, 0, -u * 0.12, u * 0.3, u * 0.12, t + v * 4);
    smile(ctx, 0, u * 0.3, u * 0.25, true);
    ball(ctx, -u * 0.5, u * 0.12, u * 0.1, CANDY.strawberry, { glossy: false, line: 0 });
    ball(ctx, u * 0.5, u * 0.12, u * 0.1, CANDY.strawberry, { glossy: false, line: 0 });
  },
  bigsun(ctx, u, c, v, t) { SPACE_DRAW.sun(ctx, u, c, v, t); },
  galaxy(ctx, u, c, v, t) {
    ctx.rotate(v * TAU + t * 0.05);
    glow(ctx, u, c, 0.35);
    for (let arm = 0; arm < 3; arm++) {
      for (let i = 0; i < 26; i++) {
        const k = i / 26, a = arm * (TAU / 3) + k * 4.2, d = u * (0.12 + k * 0.85);
        ctx.fillStyle = rgba(i % 3 ? '#ffffff' : SPRINKLES[(i + arm) % 5], 0.9 - k * 0.5);
        ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(1, u * 0.05 * (1 - k * 0.6)), 0, TAU); ctx.fill();
      }
    }
    ball(ctx, 0, 0, u * 0.16, CANDY.cream, { line: 0 });
  },
};

function sparkleDot(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, r), 0, TAU); ctx.fill();
}

/** A thing from space, floating at (x, y) with radius u px; t: time (s), for the ones that move. */
export function drawSpaceThing(ctx, kind, x, y, u, v = 0, t = 0) {
  const c = pickOf(SPACE_MAIN[kind] ?? WORLD_MAIN[kind] ?? [CANDY.grape], v);
  if (u < 5) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, u * 0.8), 0, TAU); ctx.fill();
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (u < 12) {
    ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, TAU);
    ctx.fillStyle = c; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = shade(c, 0.4); ctx.stroke();
  } else if (isCosmosKind(kind)) drawCosmosThing(ctx, kind, u, c, v, t);
  else (SPACE_DRAW[kind] ?? SPACE_DRAW.rock)(ctx, u, c, v, t);
  ctx.restore();
}

/**
 * The sticky gumball, sitting on ground point (x, y) with radius rp px.
 * round: for what's stuck on it (optional). t: time (s). squash: a bump.
 */
export function drawGumBall(ctx, x, y, rp, t, round = null, squash = 0, float = false) {
  if (!float) shadow(ctx, x + rp * 0.15, y, rp * 1.15, rp * 0.42, 0.28);
  const cy = float ? y : y - rp * 0.92;
  const stuck = [];
  if (round) {
    const min = round.r * 0.05;
    const list = round.stuck.slice(-G.STUCK_SHOWN);
    for (const st of list) {
      if (st.s < min) continue;
      const [wx, wy, wz] = G.stuckAt(round, st);
      const depth = wy * TILT_S + wz * TILT_C;
      if (depth < -0.3) continue;
      stuck.push({ st, sx: wx, sy: wy * TILT_C - wz * TILT_S, depth });
    }
    stuck.sort((a, b) => a.depth - b.depth);
  }
  const drawStuck = (front) => {
    for (const k of stuck) {
      if ((k.depth >= 0) !== front) continue;
      const u = (k.st.s / round.r) * rp * 0.75;
      const m = Math.hypot(k.sx, k.sy) || 1;
      const out = 0.78 + 0.22 * m;
      drawThing(ctx, k.st.kind, x + k.sx * rp * out, cy + k.sy * rp * out, u, k.st.v, Math.atan2(k.sy, k.sx) + HALF_PI);
    }
  };
  drawStuck(false);
  ctx.save();
  ctx.translate(x, cy);
  ctx.scale(1 + squash * 0.12, 1 - squash * 0.1);
  ball(ctx, 0, 0, rp, CANDY.bubblegum, { line: 2.2 });
  // Little bubbles of gum.
  for (let i = 0; i < 5; i++) {
    const a = i * 1.9 + 0.4;
    ball(ctx, Math.cos(a) * rp * 0.55, Math.sin(a) * rp * 0.5, rp * 0.1, CANDY.strawberry, { glossy: false, line: 0 });
  }
  ctx.restore();
  drawStuck(true);
  // A happy face, always looking at you.
  const fy = cy - rp * 0.05;
  eyes(ctx, x, fy, rp * 0.26, rp * 0.14, t);
  smile(ctx, x, fy + rp * 0.34, rp * 0.2, squash > 0.2);
  ball(ctx, x - rp * 0.45, fy + rp * 0.2, rp * 0.09, CANDY.strawberry, { glossy: false, line: 0 });
  ball(ctx, x + rp * 0.45, fy + rp * 0.2, rp * 0.09, CANDY.strawberry, { glossy: false, line: 0 });
}

/** Hot Day: drips of melting gum running down the ball (more while it melts). */
function drawDrips(ctx, x, y, rp, t, melting) {
  const cy = y - rp * 0.92;
  for (let i = 0; i < 6; i++) {
    const a = 0.35 + i * 0.47;
    const k = ((t * (melting ? 0.6 : 0.25) + i * 0.29) % 1);
    const px = x + Math.cos(a) * rp * 0.9, py = cy + Math.sin(a) * rp * 0.55;
    const len = rp * (0.08 + 0.18 * k);
    ctx.fillStyle = rgba(CANDY.bubblegum, 0.9);
    ctx.beginPath();
    ctx.moveTo(px - rp * 0.05, py);
    ctx.lineTo(px + rp * 0.05, py);
    ctx.lineTo(px + rp * 0.04, py + len);
    ctx.arc(px, py + len, rp * 0.04, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    outline(ctx, CANDY.strawberry, 1);
  }
}

/** Runaway Gumdrop (or tractor, or water bear): a giant one, with a face (smiling once you can catch it). */
function drawRunner(ctx, x, y, u, t, catchable, kind = 'gumdrop', v = 0.35) {
  const bob = Math.abs(Math.sin(t * 6)) * u * 0.12;
  drawThing(ctx, kind, x, y - bob, u, v, 0, t);
  const fy = y - bob - u * 0.75;
  if (kind === 'gumdrop') {
    eyes(ctx, x, fy, u * 0.22, u * 0.12, t);
    smile(ctx, x, fy + u * 0.3, u * 0.16, catchable);
  }
  // a twinkle of sparkles round it, so it stands out
  for (let i = 0; i < 3; i++) {
    const k = t * 1.3 + i * 2.1;
    sparkle(ctx, x + Math.cos(k) * u * 1.1, y - bob - u * 0.6 + Math.sin(k) * u * 0.6, Math.max(3, u * 0.14), t * 4 + i, CANDY.lemon);
  }
}

/** A little candy arrow just outside the ball, pointing the way (world angle a; screen y is down). */
function drawArrow(ctx, x, y, rp, a, t, hot = false) {
  const d = rp * 1.35 + Math.sin(t * 5) * rp * 0.06;
  const ax = x + Math.cos(a) * d, ay = y + Math.sin(a) * d * TILT_C;
  const s = Math.max(8, rp * 0.28);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(Math.atan2(Math.sin(a) * TILT_C, Math.cos(a)));
  poly(ctx, [[s, 0], [-s * 0.6, s * 0.6], [-s * 0.3, 0], [-s * 0.6, -s * 0.6]], hot ? CANDY.cherry : CANDY.lemon, 1.6);
  ctx.restore();
}

/** Treasure Hunt: a chest, half dug in (an X on the sand), or open and full of gold once found. */
function drawChest(ctx, x, y, u, t, open) {
  if (u < 3) return;
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, u * 0.1, 0, u * 1.1, u * 0.35, 0.25);
  if (!open) {
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-u * 0.9, -u * 0.3 * k); ctx.lineTo(u * 0.9, u * 0.3 * k);
      ctx.strokeStyle = rgba(CANDY.cherry, 0.85); ctx.lineWidth = Math.max(2, u * 0.16); ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  const w = u * 1.4, h = u * 0.85;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, u * 0.1);
  paint(ctx, CANDY.chocolate, 0, -h / 2, w * 0.6, 1.6);
  ctx.fillStyle = CANDY.gold; ctx.fillRect(-w / 2, -h * 0.62, w, h * 0.16); ctx.fillRect(-u * 0.1, -h * 0.75, u * 0.2, h * 0.4);
  if (open) {
    for (let i = 0; i < 5; i++) ball(ctx, -w * 0.3 + i * w * 0.15, -h - u * 0.08 - (i % 2) * u * 0.12, u * 0.16, CANDY.gold, { line: 1 });
    ctx.beginPath(); ctx.roundRect(-w / 2, -h - u * 0.95, w, u * 0.4, u * 0.12);
    paint(ctx, CANDY.caramel, 0, -h - u * 0.75, w * 0.6, 1.4);
    for (let i = 0; i < 3; i++) sparkle(ctx, Math.cos(t * 2 + i * 2.1) * w * 0.5, -h - u * 0.5 + Math.sin(t * 2 + i * 2.1) * u * 0.4, Math.max(3, u * 0.2), t * 4 + i, CANDY.lemon);
  } else {
    ctx.beginPath(); ctx.ellipse(0, -h, w / 2, u * 0.22, 0, Math.PI, 0);
    paint(ctx, CANDY.caramel, 0, -h, w * 0.5, 1.4);
  }
  ctx.restore();
}

/** Nap Time: a few sleepy zzz floating up. */
function drawZzz(ctx, x, y, u, t) {
  const size = Math.max(11, Math.min(30, u * 0.9));
  ctx.save();
  ctx.font = `bold ${Math.round(size)}px sans-serif`;
  ctx.textAlign = 'center';
  for (let i = 0; i < 2; i++) {
    const k = (t * 0.5 + i * 0.5) % 1;
    ctx.globalAlpha *= 1 - k * 0.8;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = CANDY.blueberry; ctx.lineWidth = 3;
    ctx.strokeText('z', x + Math.sin(k * 6) * size * 0.3 + i * size * 0.4, y - k * size * 1.4);
    ctx.fillText('z', x + Math.sin(k * 6) * size * 0.3 + i * size * 0.4, y - k * size * 1.4);
  }
  ctx.restore();
}

/** Snow, wind, fog, night, the sea and the microscope: drawn over the world (bx, by: the ball). */
function weather(ctx, round, W, H, t, bx, by, rp, glows) {
  const L = round.level, realm = round.world.realm;
  const m = Math.max(W, H);
  if (WASH[realm]) {
    const [c, a] = WASH[realm];
    ctx.fillStyle = rgba(c, a); ctx.fillRect(0, 0, W, H);
    if (realm === 'sea') {
      // bubbles rising
      for (let i = 0; i < 14; i++) {
        const h = G.hash(i, 3, 5, 7), y = H - ((t * (30 + h * 40) + h * H * 3) % (H + 40));
        const x = G.hash(i, 1, 2, 9) * W + Math.sin(t * 2 + i) * 6;
        ctx.beginPath(); ctx.arc(x, y, 3 + h * 6, 0, TAU);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    } else {
      // round the edge of a microscope's view
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, m * 0.75);
      g.addColorStop(0, rgba(CANDY.licorice, 0)); g.addColorStop(1, rgba(CANDY.licorice, 0.55));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
  if (L.wind) {
    const w = G.windAt(round), a = Math.atan2(w.y, w.x);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const h = G.hash(i, 8, 8, 1), k = (t * (0.5 + h * 0.4) + h) % 1;
      const along = (k * 1.4 - 0.2) * m, side = (G.hash(i, 2, 8, 3) - 0.5) * m * 1.2;
      const x = W / 2 + Math.cos(a) * (along - m / 2) - Math.sin(a) * side;
      const y = H / 2 + Math.sin(a) * (along - m / 2) + Math.cos(a) * side;
      const len = 30 + h * 50;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 - 6, x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (L.snow) {
    for (let i = 0; i < 70; i++) {
      const h = G.hash(i, 4, 4, 4), y = (t * (30 + h * 30) + h * H * 5) % (H + 10);
      const x = (G.hash(i, 6, 1, 2) * W + Math.sin(t + i) * 12) % W;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(x, y, 1.5 + h * 2.5, 0, TAU); ctx.fill();
    }
  }
  if (L.fog) {
    const g = ctx.createRadialGradient(bx, by, rp * 2.2, bx, by, rp * 6.5);
    g.addColorStop(0, rgba(CANDY.cream, 0)); g.addColorStop(1, rgba(CANDY.cream, 0.92));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (L.night) {
    const g = ctx.createRadialGradient(bx, by, rp * 1.6, bx, by, Math.max(rp * 5, m * 0.6));
    g.addColorStop(0, rgba(CANDY.blackberry, 0.05)); g.addColorStop(1, rgba(CANDY.blackberry, 0.78));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // the candy glows in the dark
    for (const p of glows) {
      const r = Math.max(4, p.u * 1.3);
      const gg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      gg.addColorStop(0, rgba(p.c, 0.55)); gg.addColorStop(1, rgba(p.c, 0));
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(mix(p.c, '#ffffff', 0.5), 0.9);
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.2, p.u * 0.22), 0, TAU); ctx.fill();
    }
  }
}

// ---- The scene ---------------------------------------------------------------------------------

export function createScene() {
  let zoom = 0;          // px per mm, eased
  let squash = 0;        // the ball squashing after a bump
  let parts = [];        // pops: { x, y (mm, world), c, t, life }
  let rings = [];        // a ring when the ball grows a size
  let finale = -1;       // seconds into rolling up the planet (-1: not yet)
  let cheer = -1;        // seconds into a sparkle burst (off to space, or a galaxy rolled up)
  let stars = null;
  let ballAt = { x: 0, y: 0, r: 10 }; // where the ball was last drawn (px), for steering

  function reset() {
    zoom = 0; squash = 0; parts = []; rings = []; finale = -1; cheer = -1;
  }

  function onEvent(e, round) {
    if (e.type === 'pick') {
      for (let i = 0; i < 3; i++) parts.push({ x: e.x, y: e.y, c: SPRINKLES[(i + e.tier) % 5], a: Math.random() * TAU, t: 0, life: 0.5, size: round.r });
    } else if (e.type === 'split' || e.type === 'treasure') {
      for (let i = 0; i < 6; i++) parts.push({ x: e.x, y: e.y, c: e.type === 'treasure' ? CANDY.gold : SPRINKLES[i % 5], a: Math.random() * TAU, t: 0, life: 0.6, size: round.r });
      if (e.type === 'treasure') rings.push({ t: 0 });
    } else if (e.type === 'bump') squash = 1;
    else if (e.type === 'grow') rings.push({ t: 0 });
    else if (e.type === 'planet' && !e.on) finale = 0;
    else if (e.type === 'planet' || e.type === 'galaxy') { for (let i = 0; i < 4; i++) rings.push({ t: -i * 0.15 }); cheer = 0; }
  }

  function update(dt) {
    squash = Math.max(0, squash - dt * 3);
    for (const p of parts) p.t += dt;
    parts = parts.filter((p) => p.t < p.life);
    for (const r of rings) r.t += dt;
    rings = rings.filter((r) => r.t < 0.8);
    if (finale >= 0) finale += dt;
    if (cheer >= 0) cheer += dt;
  }

  /** px per mm for a ball of radius r (pulling back as it grows, but always showing the planet once it's small enough). */
  function zoomFor(r, W, H) {
    const m = Math.min(W, H);
    return Math.max(m / (r * VIEW), (m * 0.8) / (2 * G.PLANET_R));
  }

  function draw(ctx, round, W, H, now, pad = { top: 70, bottom: 20 }) {
    if (G.inSpace(round)) return drawSpace(ctx, round, W, H, now, pad);
    const t = now / 1000;
    const R = G.PLANET_R;
    const L = round.level, realm = round.world.realm;
    const look = GROUNDS[L.snow ? 'snow' : realm] ?? GROUNDS.ground;
    let want = zoomFor(round.r, W, H);
    if (finale >= 0) want *= Math.max(0.35, 1 - finale * 0.4);
    zoom = zoom ? Math.exp(Math.log(zoom) + (Math.log(want) - Math.log(zoom)) * 0.08) : want;
    const z = zoom;
    const cx = W / 2, cy = pad.top + (H - pad.top - pad.bottom) * 0.56;
    const bx = round.x, by = round.y;
    // The planet: how far it squeezes into the finale.
    const shrink = finale >= 0 ? Math.max(0, 1 - finale / 2.2) : 1;
    const Rp = R * z * shrink;

    // Project a spot on the ground (flat world, mm) onto the planet seen from above the ball.
    const project = (wx, wy) => {
      const dx = wx - bx, dy = wy - by, d = Math.hypot(dx, dy);
      if (!d) return { x: cx, y: cy, th: 0, rot: 0 };
      const th = d / R;
      if (th > HALF_PI) return null;
      const rho = R * Math.sin(th) * z * shrink;
      const ux = dx / d, uy = dy / d;
      // Things stand up the screen near the ball, and out from the planet near its edge.
      let diff = Math.atan2(uy, ux) + HALF_PI;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      const k = Math.sin(th) ** 2;
      return { x: cx + ux * rho, y: cy + uy * rho, th, rot: diff * k };
    };

    // Space, once the planet's edge can be seen.
    const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
    if (Rp < far * 1.05) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, CANDY.blackberry); g.addColorStop(1, shade(CANDY.grape, 0.55));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      stars ??= Array.from({ length: 120 }, (_, i) => [G.hash(i, 1, 2, 3), G.hash(i, 4, 5, 6), G.hash(i, 7, 8, 9)]);
      for (const [sx, sy, sv] of stars) {
        ctx.fillStyle = rgba(sv > 0.7 ? CANDY.lemon : '#ffffff', 0.45 + 0.5 * Math.abs(Math.sin(t * (0.5 + sv) + sv * 9)));
        ctx.fillRect(sx * W, sy * H, 1 + sv * 1.6, 1 + sv * 1.6);
      }
      if (Rp > 0.5) {
        // A soft sky glow round the planet.
        const glow = ctx.createRadialGradient(cx, cy, Rp * 0.95, cx, cy, Rp * 1.12);
        glow.addColorStop(0, rgba(CANDY.sky, 0.65)); glow.addColorStop(1, rgba(CANDY.sky, 0));
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, Rp * 1.12, 0, TAU); ctx.fill();
      }
    }
    // The ground (a disc, lit from the top-left, once it fits on the screen).
    if (Rp > 0.5) {
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, Rp, 0, TAU);
      const lit = Rp < far * 1.6;
      if (lit) {
        const gg = ctx.createRadialGradient(cx - Rp * 0.35, cy - Rp * 0.4, Rp * 0.05, cx, cy, Rp);
        gg.addColorStop(0, look.lit[0]); gg.addColorStop(0.7, look.lit[1]); gg.addColorStop(1, look.lit[2]);
        ctx.fillStyle = gg;
      } else ctx.fillStyle = look.lit[1];
      ctx.fill();
      ctx.clip();
      if (realm === 'house') floorboards(ctx, round, z, project, W, H, look);
      specks(ctx, round, z, project, W, H, cx, cy, look);
      ctx.restore();
      if (lit) { ctx.beginPath(); ctx.arc(cx, cy, Rp, 0, TAU); outline(ctx, look.lit[2], 2.4); }
    }

    // How far out on the flat world the screen reaches (the planet's edge at most).
    const back = (px) => (px / (z * shrink) >= R ? R * HALF_PI : R * Math.asin(px / (z * shrink) / R));
    const hx = back(Math.max(cx, W - cx)), hyTop = back(cy), hyBot = back(H - cy);
    const things = [];
    const minU = 3;
    const from = Math.max(G.tinyTier(round.r, realm), Math.ceil(Math.log(minU / (z * G.REALMS[realm].base * 0.82)) / Math.log(G.TIER_STEP)));
    // (the ground's own tiers)
    for (let i = Math.max(0, from); i < G.tierCount(realm); i++) {
      const s = G.tierSize(i, realm) * 1.2;
      const m = s * TALL;
      G.itemsIn(round.world, i, bx - hx - m, by - hyTop - s, bx + hx + m, by + hyBot + m, things);
    }
    const list = [];
    for (const o of things) {
      const p = project(o.x, o.y);
      if (!p) continue;
      // Near the planet's edge things shrink a little, and never tower over the planet.
      const u = Math.min(o.s * z * shrink * (0.45 + 0.55 * Math.cos(p.th)), Rp * 0.22 + 1e9 * (Rp > far * 1.05));
      const reach = u * TALL;
      if (p.x < -reach || p.x > W + reach || p.y < -reach || p.y > H + reach) continue;
      list.push({ o, p, u });
    }
    // Give It Back: the spots, empty (a ghost of the thing) or filled again.
    for (const sp of round.spots ?? []) {
      const p = project(sp.x, sp.y);
      if (!p) continue;
      const u = sp.s * z * shrink;
      if (p.x < -u * 3 || p.x > W + u * 3 || p.y < -u * 3 || p.y > H + u * 3) continue;
      list.push({ spot: sp, p, u });
    }
    // Runaway Gumdrop.
    const g = round.runner;
    if (g) {
      const p = project(g.x, g.y);
      if (p) list.push({ runner: g, p, u: g.s * z * shrink });
    }
    // Treasure Hunt: the chests.
    for (const ch of round.chests ?? []) {
      const p = project(ch.x, ch.y);
      if (p) list.push({ chest: ch, p, u: ch.s * z * shrink });
    }
    list.push({ ball: true, p: { x: cx, y: cy } });
    list.sort((a, b) => a.p.y - b.p.y);
    const rp = round.r * z * (finale >= 0 ? 1 + Math.min(1, finale / 2.2) * 0.6 : 1);
    const lift = L.hop ? round.hop * rp * 1.1 : 0;   // Bouncy Gum: how high it is
    ballAt = { x: cx, y: cy - rp * 0.92 - lift, r: rp };
    const groups = L.colour ? G.COLOURS : L.rainbow ? G.RAINBOW : 0;
    const wantC = L.colour ? round.colour : round.need;
    const nearPx = rp * 4.5;                          // Shadow Land: closer than this, you can see what it is
    const glows = [];                                 // Night Roll: where the candy glows
    for (const it of list) {
      if (it.ball) {
        for (const g of rings) {
          if (g.t < 0) continue;
          ctx.beginPath(); ctx.arc(cx, cy - rp * 0.92, rp * (1.1 + g.t * 0.9), 0, TAU);
          ctx.strokeStyle = rgba(CANDY.lemon, 1 - g.t / 0.8); ctx.lineWidth = 4; ctx.stroke();
        }
        if (lift) {
          shadow(ctx, cx + rp * 0.15, cy, rp * 1.15 * (1 - round.hop * 0.3), rp * 0.42 * (1 - round.hop * 0.3), 0.28);
          drawGumBall(ctx, cx, cy - rp * 0.92 - lift, rp, t, round, Math.max(squash, round.squish * 0.7), true);
        } else drawGumBall(ctx, cx, cy, rp, t, round, Math.max(squash, round.squish * 0.7));
        if (groups) {
          // a ring of the colour that sticks now
          ctx.beginPath(); ctx.arc(cx, cy - rp * 0.92 - lift, rp * 1.12, 0, TAU);
          ctx.strokeStyle = rgba(GROUP_COLOURS[groups][wantC], 0.9); ctx.lineWidth = Math.max(4, rp * 0.1); ctx.stroke();
        }
        if (round.level.melt) drawDrips(ctx, cx, cy, rp, t, round.melting);
        continue;
      }
      if (it.spot) {
        const sp = it.spot;
        if (sp.done) drawThing(ctx, sp.kind, it.p.x, it.p.y, it.u, sp.v, it.p.rot);
        else {
          // a dotted ring on the ground, and a faint ghost of what goes there
          ctx.save();
          ctx.setLineDash([Math.max(2, it.u * 0.25), Math.max(2, it.u * 0.2)]);
          ctx.beginPath(); ctx.ellipse(it.p.x, it.p.y, it.u * 1.1, it.u * 0.6, 0, 0, TAU);
          ctx.strokeStyle = rgba(CANDY.licorice, 0.45); ctx.lineWidth = Math.max(1.5, it.u * 0.08); ctx.stroke();
          ctx.restore();
          ctx.globalAlpha = 0.3 + 0.1 * Math.sin(t * 3 + sp.id);
          drawThing(ctx, sp.kind, it.p.x, it.p.y, it.u, sp.v, it.p.rot);
          ctx.globalAlpha = 1;
        }
        continue;
      }
      if (it.runner) {
        drawRunner(ctx, it.p.x, it.p.y, it.u, t, G.canTake(round.r, it.runner), it.runner.kind, it.runner.v);
        continue;
      }
      if (it.chest) {
        drawChest(ctx, it.p.x, it.p.y, it.u, t, it.chest.done);
        continue;
      }
      const o = it.o;
      const fade = Math.min(1, (HALF_PI - it.p.th) / 0.06);
      let alpha = Math.max(0, fade);
      // Shadow Land: far off, just a shadow on the ground.
      if (L.peek && Math.hypot(it.p.x - cx, it.p.y - cy) > nearPx && it.u > 2) {
        ctx.fillStyle = rgba(CANDY.licorice, 0.3 * alpha);
        ctx.beginPath(); ctx.ellipse(it.p.x, it.p.y - it.u * 0.3, it.u * 1.05, it.u * 0.5, it.p.rot, 0, TAU); ctx.fill();
        continue;
      }
      // In front of the ball and tall enough to hide it: see-through (and a giant one far off, not drawn at all).
      if (it.p.y > cy && it.u > Math.max(W, H) * 1.5) continue;
      if (it.p.y > cy && it.p.y - it.u * TALL < cy - rp * 0.5 && Math.abs(it.p.x - cx) < it.u * 1.3 + rp) alpha *= 0.4;
      // One Colour / Rainbow: each thing is its group's colour; the others fade back a little.
      let col = null;
      if (groups && G.canTake(round.r, o)) {
        const gi = G.groupOf(o, groups);
        col = GROUP_COLOURS[groups][gi];
        if (gi !== wantC) alpha *= 0.55;
      }
      // Cell City: a just-split cell pops out.
      const pop = o.split != null ? Math.min(1, (round.t - o.split) / 0.3) : 1;
      if (alpha < 1) ctx.globalAlpha = alpha;
      // Shy Sweets (and Magnet Gum): moving candy hops as it goes.
      const hop = o.runT != null && round.t - o.runT < 0.25 ? Math.abs(Math.sin(t * 14 + o.v * 9)) * it.u * 0.6 : 0;
      drawThing(ctx, o.kind, it.p.x, it.p.y - hop, it.u * (0.6 + 0.4 * pop), o.v, it.p.rot, t, col);
      if (L.night && it.u > 2 && glows.length < 400) glows.push({ x: it.p.x, y: it.p.y - it.u * 0.8, u: it.u, c: colorOf(o.kind, o.v) });
      // Nap Time: zzz over the sleepy ones.
      if (L.nap && it.u > 4 && G.canTake(round.r, o) && G.asleep(round, o)) drawZzz(ctx, it.p.x + it.u * 0.6, it.p.y - it.u * 2, it.u, t + o.v * 9);
      ctx.globalAlpha = 1;
    }
    // An arrow at the ball's edge to the next empty spot, or to the gumdrop.
    let aim = null;
    if (round.spots) {
      let bd = Infinity;
      for (const sp of round.spots) {
        const d = Math.hypot(sp.x - bx, sp.y - by);
        if (!sp.done && d < bd) { bd = d; aim = sp; }
      }
    } else if (round.runner) aim = round.runner;
    else if (round.chests) aim = round.chests.find((c) => !c.done);
    if (aim) {
      const q = project(aim.x, aim.y);
      const off = !q || q.x < 0 || q.x > W || q.y < pad.top || q.y > H;
      if (off || round.spots || round.chests) drawArrow(ctx, cx, cy - rp * 0.92, rp, Math.atan2(aim.y - by, aim.x - bx), t, round.runner && G.canTake(round.r, round.runner));
    }
    weather(ctx, round, W, H, t, cx, cy - rp * 0.92 - lift, rp, glows);
    // Pops of sprinkles flying onto the ball.
    for (const p of parts) {
      const k = p.t / p.life;
      const q = project(p.x, p.y);
      if (!q) continue;
      const x = q.x + (cx - q.x) * k + Math.cos(p.a) * rp * 0.6 * k;
      const y = q.y + (cy - rp - q.y) * k - Math.sin(k * Math.PI) * rp * 0.5;
      sparkle(ctx, x, y, Math.max(3, rp * 0.18) * (1 - k), k * 9 + 1.5, p.c);
    }
    if (finale > 1.6) {
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU + finale, d = rp * (1.3 + (finale - 1.6) * 0.6);
        sparkle(ctx, cx + Math.cos(a) * d, cy - rp + Math.sin(a) * d, rp * 0.15, finale * 6 + i, SPRINKLES[i % 5]);
      }
    }
  }

  /** Out in space: no ground, just stars, the ball floating in the middle, and things drifting by. */
  function drawSpace(ctx, round, W, H, now, pad) {
    const t = now / 1000;
    const want = Math.min(W, H) / (round.r * VIEW);
    zoom = zoom ? Math.exp(Math.log(zoom) + (Math.log(want) - Math.log(zoom)) * 0.08) : want;
    const z = zoom;
    const cx = W / 2, cy = pad.top + (H - pad.top - pad.bottom) * 0.52;
    const bx = round.x, by = round.y;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, CANDY.blackberry); g.addColorStop(0.6, shade(CANDY.grape, 0.6)); g.addColorStop(1, shade(CANDY.blueberry, 0.6));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Far stars at two sizes, drifting by as the ball rolls.
    const target = 60 / z, p10 = Math.log10(target), lo = Math.floor(p10);
    for (const [e, a] of [[lo, 1 - (p10 - lo)], [lo + 1, 1]]) {
      const gs = 10 ** e, alpha = Math.min(1, a * 1.6);
      if (alpha < 0.05) continue;
      const ax = Math.floor((bx - cx / z) / gs) - 1, bxx = Math.ceil((bx + (W - cx) / z) / gs) + 1;
      const ay = Math.floor((by - cy / z) / gs) - 1, byy = Math.ceil((by + (H - cy) / z) / gs) + 1;
      if ((bxx - ax) * (byy - ay) > 2500) continue;
      for (let gy = ay; gy <= byy; gy++) {
        for (let gx = ax; gx <= bxx; gx++) {
          const h = G.hash(gx, gy, e, 91);
          const x = cx + ((gx + h) * gs - bx) * z, y = cy + ((gy + G.hash(gy, gx, e, 92)) * gs - by) * z;
          const tw = 0.5 + 0.5 * Math.sin(t * (1 + h * 2) + h * 40);
          ctx.globalAlpha = alpha * (0.35 + 0.65 * tw);
          ctx.fillStyle = h < 0.75 ? '#ffffff' : SPRINKLES[Math.floor(h * 50) % 5];
          const d = h < 0.9 ? 1.6 : 2.6;
          ctx.fillRect(x, y, d, d);
        }
      }
    }
    ctx.globalAlpha = 1;
    // The things, biggest at the back.
    const things = [];
    const realm = round.world.realm;
    const n = G.tierCount(realm);
    const from = Math.max(G.tinyTier(round.r, realm), Math.ceil(Math.log(3 / (z * G.tierSize(0, realm) * 0.82)) / Math.log(G.TIER_STEP)));
    for (let i = Math.max(0, from); i < n; i++) {
      const m = G.tierSize(i, realm) * 3.5;
      G.itemsIn(round.world, i, bx - cx / z - m, by - cy / z - m, bx + (W - cx) / z + m, by + (H - cy) / z + m, things);
    }
    things.sort((a, b) => b.s - a.s);
    const rp = round.r * z;
    ballAt = { x: cx, y: cy, r: rp };
    let ballDone = false;
    const drawBall = () => {
      for (const ring of rings) {
        if (ring.t < 0) continue;
        ctx.beginPath(); ctx.arc(cx, cy, rp * (1.1 + ring.t * 0.9), 0, TAU);
        ctx.strokeStyle = rgba(CANDY.lemon, Math.max(0, 1 - ring.t / 0.8)); ctx.lineWidth = 4; ctx.stroke();
      }
      ctx.save(); ctx.translate(cx, cy); glow(ctx, rp * 1.35, CANDY.bubblegum, 0.3); ctx.restore();
      drawGumBall(ctx, cx, cy, rp, t, round, Math.max(squash, round.squish * 0.7), true);
      ballDone = true;
    };
    for (const o of things) {
      if (!ballDone && o.s < round.r) drawBall();
      drawSpaceThing(ctx, o.kind, cx + (o.x - bx) * z, cy + (o.y - by) * z, o.s * z, o.v, t);
    }
    if (!ballDone) drawBall();
    for (const p of parts) {
      const k = p.t / p.life;
      const x0 = cx + (p.x - bx) * z, y0 = cy + (p.y - by) * z;
      const x = x0 + (cx - x0) * k + Math.cos(p.a) * rp * 0.6 * k, y = y0 + (cy - y0) * k - Math.sin(k * Math.PI) * rp * 0.5;
      sparkle(ctx, x, y, Math.max(3, rp * 0.18) * (1 - k), k * 9 + 1.5, p.c);
    }
    if (cheer >= 0 && cheer < 3) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + cheer, d = rp * (1.3 + cheer * 0.5);
        sparkle(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, rp * 0.15, cheer * 6 + i, SPRINKLES[i % 5]);
      }
    }
  }

  /** Inside the House: long floorboards, lined up across the world. */
  function floorboards(ctx, round, z, project, W, H, look) {
    const gap = G.REALMS.house.base * 60 * 10 ** Math.round(Math.log10(Math.max(1, 90 / (z * G.REALMS.house.base * 60))));
    const span = Math.max(W, H) / z;
    if (span / gap > 80) return;
    ctx.strokeStyle = rgba(look.lit[2], 0.5); ctx.lineWidth = 1.5;
    const y0 = Math.floor((round.y - span) / gap), y1 = Math.ceil((round.y + span) / gap);
    for (let j = y0; j <= y1; j++) {
      const a = project(round.x - span, j * gap), b = project(round.x + span, j * gap);
      if (!a || !b) continue;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }

  /** Sugar specks on the ground at two sizes, so you can see it moving at any zoom. */
  function specks(ctx, round, z, project, W, H, cx, cy, look = GROUNDS.ground) {
    const target = 46 / z; // mm between specks, for about 46 px apart
    const p10 = Math.log10(target);
    const lo = Math.floor(p10);
    for (const [e, a] of [[lo, 1 - (p10 - lo)], [lo + 1, 1]]) {
      const gs = 10 ** e;
      const alpha = 0.55 * Math.min(1, a * 1.6);
      if (alpha < 0.04) continue;
      const sx = Math.min(G.PLANET_R * HALF_PI, (Math.max(cx, W - cx) + 10) / z);
      const sy0 = Math.min(G.PLANET_R * HALF_PI, (cy + 10) / z), sy1 = Math.min(G.PLANET_R * HALF_PI, (H - cy + 10) / z);
      const ax = Math.floor((round.x - sx) / gs), bx = Math.ceil((round.x + sx) / gs);
      const ay = Math.floor((round.y - sy0) / gs), by = Math.ceil((round.y + sy1) / gs);
      if ((bx - ax) * (by - ay) > 2500) continue;
      const size = Math.max(1.5, Math.min(4, gs * z * 0.06));
      for (let gy = ay; gy <= by; gy++) {
        for (let gx = ax; gx <= bx; gx++) {
          const h = G.hash(gx, gy, e, 77);
          const q = project((gx + h) * gs, (gy + G.hash(gy, gx, e, 78)) * gs);
          if (!q || q.x < -5 || q.x > W + 5 || q.y < -5 || q.y > H + 5) continue;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = h < 0.5 ? look.specks[0] : h < 0.8 ? look.specks[1] : SPRINKLES[Math.floor(h * 50) % 5];
          ctx.fillRect(q.x, q.y, size * (h < 0.8 ? 1 : 2), size);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  return { reset, onEvent, update, draw, get zoom() { return zoom; }, get finale() { return finale; }, get ball() { return ballAt; } };
}
