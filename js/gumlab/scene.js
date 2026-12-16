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
export const colorOf = (kind, v) => pickOf(MAIN[kind] ?? [CANDY.bubblegum], v);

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
export function drawThing(ctx, kind, x, y, u, v = 0, rot = 0) {
  const c = colorOf(kind, v);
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
    (DRAW[kind] ?? DRAW.gumdrop)(ctx, u, c, v);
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

/**
 * The sticky gumball, sitting on ground point (x, y) with radius rp px.
 * round: for what's stuck on it (optional). t: time (s). squash: a bump.
 */
export function drawGumBall(ctx, x, y, rp, t, round = null, squash = 0) {
  shadow(ctx, x + rp * 0.15, y, rp * 1.15, rp * 0.42, 0.28);
  const cy = y - rp * 0.92;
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

// ---- The scene ---------------------------------------------------------------------------------

export function createScene() {
  let zoom = 0;          // px per mm, eased
  let squash = 0;        // the ball squashing after a bump
  let parts = [];        // pops: { x, y (mm, world), c, t, life }
  let rings = [];        // a ring when the ball grows a size
  let finale = -1;       // seconds into rolling up the planet (-1: not yet)
  let stars = null;
  let ballAt = { x: 0, y: 0, r: 10 }; // where the ball was last drawn (px), for steering

  function reset() {
    zoom = 0; squash = 0; parts = []; rings = []; finale = -1;
  }

  function onEvent(e, round) {
    if (e.type === 'pick') {
      for (let i = 0; i < 3; i++) parts.push({ x: e.x, y: e.y, c: SPRINKLES[(i + e.tier) % 5], a: Math.random() * TAU, t: 0, life: 0.5, size: round.r });
    } else if (e.type === 'bump') squash = 1;
    else if (e.type === 'grow') rings.push({ t: 0 });
    else if (e.type === 'planet') finale = 0;
  }

  function update(dt) {
    squash = Math.max(0, squash - dt * 3);
    for (const p of parts) p.t += dt;
    parts = parts.filter((p) => p.t < p.life);
    for (const r of rings) r.t += dt;
    rings = rings.filter((r) => r.t < 0.8);
    if (finale >= 0) finale += dt;
  }

  /** px per mm for a ball of radius r (pulling back as it grows, but always showing the planet once it's small enough). */
  function zoomFor(r, W, H) {
    const m = Math.min(W, H);
    return Math.max(m / (r * VIEW), (m * 0.8) / (2 * G.PLANET_R));
  }

  function draw(ctx, round, W, H, now, pad = { top: 70, bottom: 20 }) {
    const t = now / 1000;
    const R = G.PLANET_R;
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
        gg.addColorStop(0, EARTH.grassLight); gg.addColorStop(0.7, EARTH.grass); gg.addColorStop(1, EARTH.grassDark);
        ctx.fillStyle = gg;
      } else ctx.fillStyle = EARTH.grass;
      ctx.fill();
      ctx.clip();
      specks(ctx, round, z, project, W, H, cx, cy);
      ctx.restore();
      if (lit) { ctx.beginPath(); ctx.arc(cx, cy, Rp, 0, TAU); outline(ctx, EARTH.grassDark, 2.4); }
    }

    // How far out on the flat world the screen reaches (the planet's edge at most).
    const back = (px) => (px / (z * shrink) >= R ? R * HALF_PI : R * Math.asin(px / (z * shrink) / R));
    const hx = back(Math.max(cx, W - cx)), hyTop = back(cy), hyBot = back(H - cy);
    const things = [];
    const minU = 3;
    const from = Math.max(G.tinyTier(round.r), Math.ceil(Math.log(minU / (z * G.TIER_BASE * 0.82)) / Math.log(G.TIER_STEP)));
    for (let i = Math.max(0, from); i < G.TIERS; i++) {
      const s = G.tierSize(i) * 1.2;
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
    list.push({ ball: true, p: { x: cx, y: cy } });
    list.sort((a, b) => a.p.y - b.p.y);
    const rp = round.r * z * (finale >= 0 ? 1 + Math.min(1, finale / 2.2) * 0.6 : 1);
    ballAt = { x: cx, y: cy - rp * 0.92, r: rp };
    for (const it of list) {
      if (it.ball) {
        for (const g of rings) {
          ctx.beginPath(); ctx.arc(cx, cy - rp * 0.92, rp * (1.1 + g.t * 0.9), 0, TAU);
          ctx.strokeStyle = rgba(CANDY.lemon, 1 - g.t / 0.8); ctx.lineWidth = 4; ctx.stroke();
        }
        drawGumBall(ctx, cx, cy, rp, t, round, squash);
        continue;
      }
      const fade = Math.min(1, (HALF_PI - it.p.th) / 0.06);
      if (fade < 1) ctx.globalAlpha = Math.max(0, fade);
      drawThing(ctx, it.o.kind, it.p.x, it.p.y, it.u, it.o.v, it.p.rot);
      ctx.globalAlpha = 1;
    }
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

  /** Sugar specks on the ground at two sizes, so you can see it moving at any zoom. */
  function specks(ctx, round, z, project, W, H, cx, cy) {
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
          ctx.fillStyle = h < 0.5 ? EARTH.grassDark : h < 0.8 ? EARTH.grassLight : SPRINKLES[Math.floor(h * 50) % 5];
          ctx.fillRect(q.x, q.y, size * (h < 0.8 ? 1 : 2), size);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  return { reset, onEvent, update, draw, get zoom() { return zoom; }, get finale() { return finale; }, get ball() { return ballAt; } };
}
