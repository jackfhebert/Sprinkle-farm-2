// Dino Dash: drawing. Side-on, the baby candy dino runs left to right over a
// grassy track with candy hills behind (parallax). Gumdrops, gumdrop towers,
// chocolate puddles and ponds, flying lollipops, rolling gumballs and
// bouncing marshmallows are in the way; wrapped sweets and
// golden eggs to grab; a candy-stripe flag at the end. Levels 11-15 are
// paintings: see paintings.js for their worlds and things. Levels 16-20:
// candy caves under the track (a glowing cosy cave, candy drips from the
// roof, a spring mushroom up the shaft), Flip Side's candy ceiling (the
// dino runs on it upside down), Rewind Run's lilac wash while time goes
// back, and the turning track: the sky stays put while the track and the
// dino turn round it, up the screen, upside down, or right round.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as D from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, sparkle, hash, shadow, sprinkle, gloss, litFill } from '../art/kit.js';
import { createCoasterView } from './coasterscene.js';
import { eyes, smile } from '../art/disasters.js';
import { PAINT_THEMES, drawBackdrop, drawSoil, drawSkyGap, drawBeatBlock, drawFrame, drawArtThing } from './paintings.js';
import { WORLD_THEMES, drawWorldBack, drawWorldThing, drawSquashed, drawPillow, drawBubble, drawCurrent, drawIce, drawSkiFlags, drawShelf, drawEgg, drawNest, drawChaser, drawTramp, drawBelt, drawBalloon, drawMagnet, drawUmbrella, drawGusts, drawDark, drawFireflies } from './worlds.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

const THEMES = {
  meadow: { sky: [CANDY.sky, CANDY.cream], hills: [CANDY.mint, CANDY.lime, CANDY.pistachio], far: CANDY.sky, grass: EARTH.grass, soil: EARTH.soil },
  lolly: { sky: [CANDY.bubblegum, CANDY.cream], hills: [CANDY.grape, CANDY.bubblegum, CANDY.strawberry], far: CANDY.grape, grass: CANDY.mint, soil: CANDY.cookie },
  river: { sky: [CANDY.tangerine, CANDY.vanilla], hills: [CANDY.caramel, CANDY.toffee, CANDY.cookie], far: CANDY.caramel, grass: EARTH.grassLight, soil: CANDY.chocolate },
  castle: { sky: [CANDY.grape, CANDY.bubblegum], hills: [CANDY.blueberry, CANDY.grape, CANDY.sky], far: CANDY.blueberry, grass: EARTH.grassDark, soil: EARTH.soilDark },
  sunset: { sky: [CANDY.tangerine, CANDY.bubblegum], hills: [CANDY.strawberry, CANDY.tangerine, CANDY.caramel], far: CANDY.berryRed, grass: EARTH.grass, soil: CANDY.cookie },
  night: { sky: [CANDY.blackberry, CANDY.grape], hills: [CANDY.blueberry, CANDY.grape, CANDY.blackberry], far: CANDY.blueberry, grass: EARTH.grassDark, soil: EARTH.soilDark, stars: true },
  ...WORLD_THEMES,
};
const SWEETS = [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape, CANDY.tangerine];

// ---- The dino ----------------------------------------------------------------------------------

/**
 * The baby candy dino, side-on, facing right, feet at (x, y), size s.
 * opts: run (leg phase, radians), duck, air (in the air), blink (hide this frame),
 * dizzy, happy, color.
 */
export function drawRunner(ctx, x, y, s, t, opts = {}) {
  const c = opts.color ?? CANDY.lime;
  shadow(ctx, x, y + 2, 24 * s * (opts.shadow ?? 1), 6 * s * (opts.shadow ?? 1), 0.22);
  if (opts.blink) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const duck = !!opts.duck;
  const ph = opts.run ?? t * 14;
  const legA = opts.air ? 0.6 : Math.sin(ph), legB = opts.air ? -0.2 : Math.sin(ph + Math.PI);
  // Back leg, tail, body, front leg, head.
  const leg = (dx, k) => {
    ctx.save();
    ctx.translate(dx, duck ? -8 : -12);
    ctx.rotate(k * 0.7);
    oval(ctx, 0, 7, 5, 8, shade(c, 0.12), { glossy: false, line: 1 });
    oval(ctx, 2, 14, 6, 3.4, shade(c, 0.22), { glossy: false, line: 0.8 });
    ctx.restore();
  };
  leg(-6, legB);
  const bodyY = duck ? -16 : -26, bodyRy = duck ? 12 : 17;
  ctx.beginPath();
  ctx.moveTo(-14, bodyY - 2);
  ctx.quadraticCurveTo(-34, bodyY - 4 + Math.sin(t * 9) * 3, -40, bodyY + 6 + Math.sin(t * 9) * 4);
  ctx.quadraticCurveTo(-28, bodyY + 8, -12, bodyY + 8);
  ctx.closePath();
  ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.3);
  oval(ctx, 0, bodyY, duck ? 24 : 20, bodyRy, c);
  oval(ctx, 5, bodyY + 4, duck ? 13 : 10, duck ? 7 : 10, CANDY.vanilla, { glossy: false, line: 0.8 });
  for (let i = 0; i < 4; i++) ball(ctx, -14 + i * 7, bodyY - bodyRy + 1 + Math.abs(i - 1.5) * 1.6, 3.2, CANDY.strawberry, { glossy: false, line: 0.7 });
  leg(8, legA);
  // Head (out in front when ducking).
  const hx = duck ? 26 : 16, hy = duck ? -20 : -50;
  ball(ctx, hx, hy, 14, c);
  oval(ctx, hx + 9, hy + 5, 8, 6, mix(c, CANDY.vanilla, 0.35), { glossy: false, line: 0.9 });
  if (opts.dizzy) {
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const ex of [hx + 1, hx + 9]) { ctx.beginPath(); ctx.arc(ex, hy - 3, 3, 0, 5); ctx.stroke(); }
  } else {
    eyes(ctx, hx + 5, hy - 4, 4, 2.8, t);
  }
  smile(ctx, hx + 11, hy + 5, 3.4, !!opts.happy || !!opts.air);
  ball(ctx, hx - 2, hy + 4, 2.2, CANDY.bubblegum, { glossy: false, line: 0 });
  // The bit of eggshell it still wears.
  ctx.beginPath();
  const sx = hx - 9, sy = hy - 10;
  ctx.moveTo(sx, sy); ctx.lineTo(sx + 3, sy - 6); ctx.lineTo(sx + 6, sy - 2); ctx.lineTo(sx + 9, sy - 7); ctx.lineTo(sx + 12, sy - 2); ctx.lineTo(sx + 15, sy - 6); ctx.lineTo(sx + 18, sy + 1);
  ctx.quadraticCurveTo(sx + 9, sy + 4, sx, sy);
  ctx.fillStyle = mix(CANDY.mint, '#ffffff', 0.5); ctx.fill(); outline(ctx, CANDY.mint, 1);
  ctx.restore();
}

// ---- Things on the track ----------------------------------------------------------------------

/** A sugared gumdrop (w wide, sitting at (x, y)). */
function gumdrop(ctx, x, y, w, h, color, seed) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.bezierCurveTo(x - w / 2, y - h * 0.9, x - w * 0.28, y - h, x, y - h);
  ctx.bezierCurveTo(x + w * 0.28, y - h, x + w / 2, y - h * 0.9, x + w / 2, y);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - w / 2, y - h, x + w / 2, y);
  g.addColorStop(0, mix(color, '#ffffff', 0.35)); g.addColorStop(1, shade(color, 0.15));
  ctx.fillStyle = g; ctx.fill(); outline(ctx, color, 1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 9; i++) {
    const px = x + (hash(seed, i) - 0.5) * w * 0.75, py = y - h * (0.15 + hash(i, seed) * 0.7);
    ctx.fillRect(px, py, 1.8, 1.8);
  }
  gloss(ctx, x - w * 0.18, y - h * 0.7, w * 0.16);
}

export function drawObstacle(ctx, o, x, y, t) {
  const seed = Math.floor(o.x);
  if (drawWorldThing(ctx, o, x, y, t)) return;
  if (o.kind === 'drip') {
    // A long candy drip hanging from the cave's roof, swaying a little.
    const c = [CANDY.caramel, CANDY.strawberry, CANDY.grape][seed % 3];
    const cx = x + o.w / 2, top = y - o.top, tip = y - o.bottom - 6;
    const sway = Math.sin(t * 1.6 + seed) * 3;
    ctx.beginPath();
    ctx.moveTo(cx - 16, top);
    ctx.quadraticCurveTo(cx - 9, (top + tip) / 2, cx - 6 + sway, tip - 8);
    ctx.quadraticCurveTo(cx + sway, tip + 6, cx + 6 + sway, tip - 8);
    ctx.quadraticCurveTo(cx + 9, (top + tip) / 2, cx + 16, top);
    ctx.closePath();
    ctx.fillStyle = litFill(ctx, cx - 4, (top + tip) / 2, 30, c); ctx.fill();
    outline(ctx, c, 1.4);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(cx - 6, top + (tip - top) * 0.35, 2.5, (tip - top) * 0.25, 0, 0, TAU); ctx.fill();
    ball(ctx, cx + sway, tip - 2, 7, c);
    return;
  }
  if (o.kind === 'gumdrop') {
    shadow(ctx, x + o.w / 2 + 3, y + 2, o.w * 0.6, 5, 0.25);
    gumdrop(ctx, x + o.w / 2, y, o.w + 6, o.top + 2, [CANDY.cherry, CANDY.grape, CANDY.tangerine, CANDY.mint][seed % 4], seed);
  } else if (o.kind === 'tall') {
    shadow(ctx, x + o.w / 2 + 3, y + 2, o.w * 0.6, 5, 0.25);
    gumdrop(ctx, x + o.w / 2, y, o.w + 8, o.top * 0.55, CANDY.blueberry, seed);
    gumdrop(ctx, x + o.w / 2, y - o.top * 0.48, o.w - 2, o.top * 0.52, CANDY.strawberry, seed + 1);
  } else if (o.kind === 'gumball') {
    // A big gumball rolling at you (spinning backwards, so the dots turn).
    const r = o.w / 2, cy = y - r;
    shadow(ctx, x + r + 3, y + 2, r * 0.9, 5, 0.25);
    const col = [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.grape][seed % 4];
    ball(ctx, x + r, cy, r, col);
    ctx.save(); ctx.beginPath(); ctx.arc(x + r, cy, r - 1, 0, TAU); ctx.clip();
    for (let i = 0; i < 7; i++) {
      const a = -(o.spin ?? 0) + i * 0.9, d = (0.35 + hash(seed, i) * 0.5) * r;
      ball(ctx, x + r + Math.cos(a) * d, cy + Math.sin(a) * d, 3.2, SPRINKLES[i % SPRINKLES.length], { glossy: false, line: 0.6 });
    }
    ctx.restore();
    gloss(ctx, x + r - 7, cy - 8, 8);
    if (o.rolling && !o.hit) {
      // Little dust puffs behind it.
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 3; i++) { const k = (t * 3 + i / 3) % 1; ctx.beginPath(); ctx.arc(x + o.w + 4 + k * 26, y - 4 - k * 8, 3 + k * 5, 0, TAU); ctx.fill(); }
    }
  } else if (o.kind === 'marsh') {
    // A bouncy marshmallow: squashes when it lands, stretches as it flies.
    const lift = o.bottom;
    const sq = lift < 8 ? 1 - (8 - lift) / 30 : 1 + Math.min(0.08, lift / 900);
    const w = o.w / sq, h = (o.top - o.bottom) * sq;
    const cx = x + o.w / 2, base = y - lift;
    shadow(ctx, cx + 3, y + 2, 22 * Math.max(0.4, 1 - lift / 160), 5, 0.25 * Math.max(0.4, 1 - lift / 160));
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 8, base);
    ctx.quadraticCurveTo(cx - w / 2, base, cx - w / 2, base - 8);
    ctx.lineTo(cx - w / 2, base - h + 10);
    ctx.quadraticCurveTo(cx - w / 2, base - h, cx - w / 2 + 10, base - h);
    ctx.lineTo(cx + w / 2 - 10, base - h);
    ctx.quadraticCurveTo(cx + w / 2, base - h, cx + w / 2, base - h + 10);
    ctx.lineTo(cx + w / 2, base - 8);
    ctx.quadraticCurveTo(cx + w / 2, base, cx + w / 2 - 8, base);
    ctx.closePath();
    const g = ctx.createLinearGradient(cx - w / 2, base - h, cx + w / 2, base);
    g.addColorStop(0, CANDY.cream); g.addColorStop(1, mix(CANDY.vanilla, CANDY.bubblegum, 0.25));
    ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.vanilla, 1.6);
    // A pink top, rosy cheeks, a happy face.
    ctx.beginPath(); ctx.ellipse(cx, base - h + 5, w / 2 - 5, 4, 0, 0, TAU); ctx.fillStyle = rgba(CANDY.bubblegum, 0.55); ctx.fill();
    eyes(ctx, cx + 2, base - h * 0.55, 5, 2.4, t);
    smile(ctx, cx + 2, base - h * 0.35, 5);
    ctx.fillStyle = rgba(CANDY.strawberry, 0.35);
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + 2 + d * 11, base - h * 0.38, 4, 2.5, 0, 0, TAU); ctx.fill(); }
  } else if (o.kind === 'puddle' || o.kind === 'pond') {
    ctx.beginPath();
    ctx.ellipse(x + o.w / 2, y + 2, o.w / 2 + 6, 9, 0, 0, TAU);
    const g = ctx.createRadialGradient(x + o.w * 0.35, y - 2, 2, x + o.w / 2, y + 2, o.w / 2);
    g.addColorStop(0, mix(CANDY.chocolate, CANDY.caramel, 0.45)); g.addColorStop(1, CANDY.chocolate);
    ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.darkChocolate, 1.4);
    ctx.beginPath(); ctx.ellipse(x + o.w * 0.3, y, 12, 3, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
    // A bubble that pops now and then.
    const k = (t * 0.8 + hash(seed) * 3) % 1;
    if (k < 0.6) { ctx.beginPath(); ctx.arc(x + o.w * 0.65, y - k * 6, 2 + k * 4, 0, TAU); ctx.strokeStyle = rgba(CANDY.caramel, 0.8 - k); ctx.lineWidth = 1.2; ctx.stroke(); }
    if (o.kind === 'pond') {
      // A big pond: ripples, and a marshmallow bobbing in it.
      ctx.strokeStyle = rgba(CANDY.caramel, 0.7); ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) { const rx = x + o.w * (0.25 + i * 0.22) + Math.sin(t * 2 + i) * 4; ctx.beginPath(); ctx.ellipse(rx, y + 3, 10, 2.2, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      const mx = x + o.w * 0.78, my = y - 1 + Math.sin(t * 3 + seed) * 1.5;
      ctx.beginPath(); ctx.ellipse(mx, my, 9, 5, 0, 0, TAU); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.vanilla, 1);
    }
  } else if (o.kind === 'lolly') {
    // A flying lollipop: swirly disc on a stick, with little wings.
    const cx = x + o.w / 2, cy = y - (o.bottom + o.top) / 2 + Math.sin(t * 5 + seed) * 3;
    shadow(ctx, cx, y + 2, 16, 4, 0.18);
    const flap = Math.sin(t * 22 + seed) * 0.6;
    for (const d of [-1, 1]) {
      ctx.save(); ctx.translate(cx, cy - 4); ctx.rotate(d * (0.5 + flap * 0.5)); ctx.scale(d, 1);
      ctx.beginPath(); ctx.ellipse(16, -6, 13, 6, -0.4, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill(); outline(ctx, CANDY.sky, 1);
      ctx.restore();
    }
    ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 2, cy + 6); ctx.lineTo(cx - 6, cy + 26); ctx.stroke();
    outline(ctx, CANDY.vanilla, 0.6);
    ball(ctx, cx, cy, 17, CANDY.bubblegum);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 15, 0, TAU); ctx.clip();
    ctx.strokeStyle = CANDY.strawberry; ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let a = 0; a < 14; a += 0.2) { const r = a * 1.1; const px = cx + Math.cos(a + t * 3) * r, py = cy + Math.sin(a + t * 3) * r; if (a) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke(); ctx.restore();
    gloss(ctx, cx - 6, cy - 7, 6);
    eyes(ctx, cx, cy - 1, 5, 2.6, t);
  }
}

/** A wrapped sweet, or a golden egg. */
export function drawSweet(ctx, x, y, t, gold, seed = 0) {
  const bob = Math.sin(t * 4 + seed) * 2.5;
  if (gold) {
    const glow = ctx.createRadialGradient(x, y + bob, 2, x, y + bob, 30);
    glow.addColorStop(0, rgba(CANDY.lemon, 0.6)); glow.addColorStop(1, rgba(CANDY.lemon, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y + bob, 30, 0, TAU); ctx.fill();
    oval(ctx, x, y + bob, 11, 14, CANDY.gold);
    for (const [dx, dy, c] of [[-4, -4, CANDY.cherry], [4, 2, CANDY.sky], [-2, 6, CANDY.mint]]) ball(ctx, x + dx, y + bob + dy, 2, c, { glossy: false, line: 0.5 });
    sparkle(ctx, x + 10, y + bob - 12, 5, t * 3);
    return;
  }
  const c = SWEETS[seed % SWEETS.length];
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(t * 2 + seed) * 0.25);
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(d * 7, 0); ctx.lineTo(d * 15, -6); ctx.lineTo(d * 13, 0); ctx.lineTo(d * 15, 6); ctx.closePath();
    ctx.fillStyle = mix(c, '#ffffff', 0.3); ctx.fill(); outline(ctx, c, 1);
  }
  ball(ctx, 0, 0, 8.5, c);
  ctx.restore();
}

function flag(ctx, x, y, t) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 3, y - 150, 6, 150);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 3, y - 150, 6, 150); ctx.clip();
  ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 4;
  for (let i = -2; i < 20; i++) { ctx.beginPath(); ctx.moveTo(x - 6, y - 150 + i * 10); ctx.lineTo(x + 6, y - 150 + i * 10 - 8); ctx.stroke(); }
  ctx.restore();
  ball(ctx, x, y - 154, 6, CANDY.gold);
  ctx.beginPath();
  ctx.moveTo(x + 3, y - 148);
  for (let i = 0; i <= 8; i++) ctx.lineTo(x + 3 + i * 8, y - 148 + Math.sin(t * 6 + i * 0.8) * 3);
  for (let i = 8; i >= 0; i--) ctx.lineTo(x + 3 + i * 8, y - 112 + Math.sin(t * 6 + i * 0.8) * 3);
  ctx.closePath();
  ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.gold, 1.4);
  ball(ctx, x + 36, y - 130, 7, CANDY.lime, { line: 1 });
}

// ---- The scene ----------------------------------------------------------------------------------

export function createScene() {
  const fx = [];
  const view = { k: 1, ground: 0, camX: 0, dinoX: 0 };
  let camH = 0; // the camera rises and falls with the hills (eased)
  let blinkT = 0;
  const coaster = createCoasterView({ themes: THEMES, drawRunner, drawSweet, flag });

  function burst(x, h, n, colors, speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random());
      fx.push({ kind: 'bit', x, h, vx: Math.cos(a) * v, vh: Math.sin(a) * v + 80, life: 0, max: 0.5 + Math.random() * 0.4, color: colors[i % colors.length], a: Math.random() * TAU });
    }
  }
  const text = (x, h, t, color, size = 22) => fx.push({ kind: 'text', x, h, vh: 60, life: 0, max: 0.9, text: t, color, r: size });

  const scene = {
    view,
    reset() { fx.length = 0; camH = 0; coaster.reset(); },
    onEvent(e) {
      if (e.type === 'candy') burst(e.cx, e.ch, 6, SPRINKLES, 120);
      if (e.type === 'golden') { burst(e.cx, e.ch, 22, [CANDY.gold, CANDY.lemon, '#ffffff'], 220); text(e.cx, e.ch + 20, '+5!', CANDY.lemon, 26); }
      if (e.type === 'land') fx.push({ kind: 'puff', x: e.x - 10, h: e.h, life: 0, max: 0.35 });
      if (e.type === 'jump2') fx.push({ kind: 'ring', x: e.x, h: e.h, life: 0, max: 0.4 });
      if (e.type === 'bump') {
        const wet = e.kind === 'puddle' || e.kind === 'pond';
        burst(e.x + 24, e.h + 30, 10, wet ? [CANDY.chocolate, CANDY.darkChocolate] : e.kind === 'gap' ? [CANDY.bubblegum, CANDY.sky, '#ffffff'] : [CANDY.cream, CANDY.vanilla], 140);
        text(e.x + 10, e.h + 110, wet ? 'Splat!' : e.kind === 'gap' ? 'Boing!' : 'Oof!', CANDY.cream);
      }
      if (e.type === 'finish') { burst(e.x, e.h + 120, 50, SPRINKLES, 280); text(e.x, e.h + 180, 'Made it!', CANDY.lemon, 30); }
      if (e.type === 'tired') text(e.x, e.h + 120, 'Zzz…', CANDY.cream, 28);
      if (e.type === 'hole') text(e.x + 60, e.h + 90, 'Wheee!', CANDY.lemon, 28);
      if (e.type === 'spring') { burst(e.x, e.h + 10, 12, [CANDY.strawberry, CANDY.cream, CANDY.lemon], 160); text(e.x + 40, e.h + 120, 'Boing!', CANDY.cream, 26); }
      if (e.type === 'turn') text(e.x + 240, e.h + 140, e.back ? 'Turn around!' : 'Round the bend!', CANDY.cream, 24);
      if (e.type === 'flip') fx.push({ kind: 'ring', x: e.x, h: e.h + 32, life: 0, max: 0.4 });
      if (e.type === 'rewind') text(e.x, e.h + 120, 'Whoosh! Back in time', CANDY.cream, 24);
      if (e.type === 'through') text(e.x, e.h + 110, 'Phew!', CANDY.cream, 22);
      if (e.type === 'ski') { burst(e.x, e.h, 14, ['#ffffff', CANDY.sky, CANDY.cream], 180); text(e.x + 60, e.h + 120, 'Whoosh!', CANDY.cream, 26); }
      if (e.type === 'swim') fx.push({ kind: 'bubbles', x: e.x - 20, h: e.h + 20, life: 0, max: 0.6 });
      if (e.type === 'balloon') text(e.cx, e.ch + 60, 'Up we go!', CANDY.cream, 24);
      if (e.type === 'magnet') text(e.cx, e.ch + 60, 'Magnet!', CANDY.cream, 26);
      if (e.type === 'umbrella') text(e.x + 40, e.h + 130, 'Pop!', CANDY.cream, 24);
      if (e.type === 'bubble') text(e.cx, e.ch + 60, 'Wheee!', CANDY.cream, 24);
      if (e.type === 'bubblePop') burst(e.x, e.h + 40, 10, ['#ffffff', CANDY.sky], 140);
      if (e.type === 'stomp') { burst(e.ox + 20, e.h + 10, 12, SPRINKLES, 200); text(e.ox, e.h + 150, 'Stomp!', CANDY.lemon, 26); }
      if (e.type === 'pillow') { burst(e.ox + 20, e.h + 40, 10, ['#ffffff', CANDY.bubblegum], 120); text(e.ox, e.h + 120, 'Flump!', CANDY.cream, 24); }
      if (e.type === 'flag') { burst(e.x, e.h + 90, 14, [CANDY.lime, CANDY.gold, '#ffffff'], 160); text(e.x, e.h + 130, 'Flag!', CANDY.lime, 24); }
      if (e.type === 'boost' || e.type === 'strip') { burst(e.x - 30, e.h + 24, 14, [CANDY.sky, CANDY.cream, CANDY.lemon], 200); text(e.x + 40, e.h + 120, e.type === 'boost' ? 'Fizz!' : 'Whoosh!', CANDY.cream, 28); }
      if (e.type === 'count') text(e.x + (2 - e.n) * 46, e.h + 150, `${e.n}`, CANDY.lemon, 44);
      if (e.type === 'fire') { burst(e.x + 50, e.h + 80, 34, SPRINKLES, 320); text(e.x + 80, e.h + 180, 'Whoosh!', CANDY.lemon, 36); }
      if (e.type === 'shotDown') { burst(e.x, e.h + 8, 14, ['#ffffff', CANDY.bubblegum], 180); text(e.x, e.h + 120, 'Boing!', CANDY.cream, 26); }
      if (e.type === 'go') burst(e.x, e.h + 40, 14, ['#ffffff', CANDY.sky], 180);
      if (e.type === 'loopIn') text(e.x + 60, e.h + 130, 'Wheeee!', CANDY.lemon, 34);
      if (e.type === 'push') { burst(e.x - 30, e.h + 14, 12, SPRINKLES, 180); text(e.x, e.h + 120, 'Push!', CANDY.cream, 26); }
      if (e.type === 'grow') text(e.x, e.h + 150, e.big ? 'Big dino!' : 'Tiny dino!', CANDY.lemon, 24);
    },
    update(dt) {
      blinkT += dt;
      for (const p of fx) {
        p.life += dt;
        if (p.kind === 'bit') { p.vh -= 500 * dt; p.x += p.vx * dt; p.h += p.vh * dt; p.a += dt * 9; }
        if (p.kind === 'text') { p.h += p.vh * dt; p.vh *= 0.96; }
      }
      for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life >= fx[i].max) fx.splice(i, 1);
    },

    /** Draw the round. pad: room the HUD (top) and buttons (bottom) take. */
    draw(ctx, s, W, H, now, pad = { top: 70, bottom: 110 }) {
      if (s.coaster) {
        const v = coaster.draw(ctx, s, W, H, now, pad);
        for (const p of fx) drawFx(ctx, p, v.X, v.Y, v.k, null);
        return;
      }
      if (s.level.shadow) { drawShadowShow(ctx, s, W, H, now, pad); return; }
      if (!s.level.turns) { drawScene(ctx, s, W, H, now, pad, null); return; }
      // A turning track: the sky stays put, and the track (and the dino
      // on it) turns round it. Drawn on a big square canvas of its own,
      // turned about the dino.
      const t = now / 1000;
      const { a, m } = D.turnAt(s.level, s.x);
      const phi = (a * Math.PI) / 180;
      const k0 = Math.max(0.6, Math.min(1.7, (H - pad.top - pad.bottom - 30) / 300, W / 600));
      const k = k0 * (1 - 0.2 * Math.abs(Math.sin(phi)));
      const th = THEMES[s.level.theme] ?? THEMES.meadow;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (th.stars) for (let i = 0; i < 40; i++) sparkle(ctx, hash(i, 21) * W, pad.top * 0.3 + hash(i, 22) * (H - pad.top), 2.5 + hash(i, 23) * 3, t * 2 + i * 1.7, CANDY.cream);
      for (let i = 0; i < (th.space ? 0 : 6); i++) {
        const cx = ((hash(i, 3) * 1600 - t * 8) % 1600 + 1600) % 1600 - 200;
        const cy = pad.top + 20 + hash(i, 9) * (H - pad.top) * 0.8;
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        for (const [dx, dy, r] of [[0, 0, 22], [22, -8, 26], [46, 2, 20]]) { ctx.beginPath(); ctx.arc(cx + dx * k0, cy + dy * k0, r * k0, 0, TAU); ctx.fill(); }
      }
      // Where the dino is on screen: its usual spot, turned with the track (kept on screen).
      const ax0 = W > H ? Math.min(W * 0.22, 280) : W * 0.16;
      const ay0 = Math.min(H - pad.bottom - 10, Math.max(pad.top + 60 + 330 * k0, H * 0.7));
      const cx = W / 2, cy = (pad.top + H - pad.bottom) / 2;
      const ox = (ax0 - cx) * m, oy = ay0 - cy;
      const ax = Math.max(W * 0.14, Math.min(W * 0.86, cx + ox * Math.cos(phi) - oy * Math.sin(phi)));
      const ay = Math.max(pad.top + 90, Math.min(H - pad.bottom - 20, cy + ox * Math.sin(phi) + oy * Math.cos(phi)));
      const V = 2 * (W + H);
      ctx.save();
      ctx.translate(ax, ay); ctx.rotate(phi); ctx.scale(Math.abs(m) < 0.03 ? 0.03 * Math.sign(m || 1) : m, 1); ctx.translate(-V / 2, -V / 2);
      drawScene(ctx, s, V, V, now, pad, { k, ground: V / 2, dinoX: V / 2, phi, m });
      ctx.restore();
    },
  };

  /**
   * Shadow Show: everything is a dark shadow puppet on a glowing screen
   * (the candy still shines, so you can see what to grab).
   */
  function drawShadowShow(ctx, s, W, H, now, pad) {
    const t = now / 1000;
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    drawScene(ctx, s, W, H, now, pad, null, { noSky: true, noCandy: true });
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = mix(CANDY.darkChocolate, CANDY.licorice, 0.5); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'destination-over';
    const g = ctx.createRadialGradient(W * 0.5, H * 0.4, 20, W * 0.5, H * 0.45, Math.max(W, H) * 0.75);
    g.addColorStop(0, CANDY.lemon); g.addColorStop(0.55, CANDY.tangerine); g.addColorStop(1, shade(CANDY.tangerine, 0.3));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const { k, ground, camX, camH } = view;
    for (const c of s.candies) {
      if (c.got) continue;
      const cx = (c.x - camX) * k;
      if (cx > W + 40 || cx < -40) continue;
      ctx.save(); ctx.translate(cx, ground - (c.h - camH) * k); ctx.scale(k, k);
      drawSweet(ctx, 0, 0, t, c.gold, Math.floor(c.x / 7));
      ctx.restore();
    }
  }

  /** The world: background (unless cam), track, things, the dino. cam: a turning track's camera. */
  function drawScene(ctx, s, W, H, now, pad, cam, opts = {}) {
    {
      const t = now / 1000;
      // In a painting, its world (in the gallery, the room the dino is in).
      const art = D.artAt(s.level, s.x);
      const theme = D.roomAt(s.level, s.x).theme ?? s.level.theme;
      const th = art ? { ...THEMES.meadow, ...PAINT_THEMES[art] } : THEMES[theme] ?? THEMES.meadow;
      // Big enough to see the dino well, small enough to see what's coming
      // (and room above for a double jump).
      // (Twin Dinos: zoomed out a little, to see the twin upstairs.)
      const twin = s.level.mode === 'twin' || s.level.rooms?.some((r) => r.mode === 'twin');
      const k = cam?.k ?? Math.max(0.55, Math.min(1.7, (H - pad.top - pad.bottom - 30) / (twin ? 450 : 300), W / 600));
      const ground = cam?.ground ?? Math.min(H - pad.bottom - 10, Math.max(pad.top + 60 + 330 * k, H * 0.7));
      const dinoX = cam?.dinoX ?? (W > H ? Math.min(W * 0.22, 280) : W * 0.16);
      const camX = s.x - dinoX / k;
      // Follow the ground up and down the hills (not every jump).
      const floor = s.on?.h ?? D.standAt(s, s.x) ?? camH / 0.8;
      camH += (floor * 0.8 - camH) * 0.08;
      Object.assign(view, { k, ground, camX, dinoX, camH });
      const X = (wx) => (wx - camX) * k;
      const Y = (h) => ground - (h - camH) * k;
      if (!cam && !opts.noSky) {
      // Sky.
      const g = ctx.createLinearGradient(0, 0, 0, ground);
      g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (th.stars) {
        // Twinkly stars (and a candy moon).
        for (let i = 0; i < 40; i++) {
          const sx = ((hash(i, 21) * (W + 200) - s.x * 0.02 * k) % (W + 200) + W + 200) % (W + 200) - 100;
          const sy = pad.top * 0.3 + hash(i, 22) * (ground - pad.top) * 0.6;
          sparkle(ctx, sx, sy, 2.5 + hash(i, 23) * 3, t * 2 + i * 1.7, CANDY.cream);
        }
        // A crescent: a lemon-drop moon with a bite of sky out of it.
        const mx = W * 0.8, my = pad.top + 50 * k;
        ball(ctx, mx, my, 26 * k, CANDY.lemon);
        ctx.save(); ctx.beginPath(); ctx.arc(mx, my, 27 * k, 0, TAU); ctx.clip();
        ctx.beginPath(); ctx.arc(mx + 13 * k, my - 7 * k, 23 * k, 0, TAU); ctx.fillStyle = th.sky[0]; ctx.fill();
        ctx.restore();
      }
      if (art) drawBackdrop(ctx, art, s, { W, H, ground, k, x: s.x, t, ceil: Y(D.MIRROR_UP) });
      else {
      const bare = drawWorldBack(ctx, th, { W, H, ground, k, x: s.x, t, surf: Y(D.SURF) });
      // Clouds, slowly.
      for (let i = 0; i < (bare ? 0 : 6); i++) {
        const cx = ((hash(i, 3) * 1600 - s.x * 0.05 * k - t * 8) % 1600 + 1600) % 1600 - 200;
        const cy = pad.top + 20 + hash(i, 9) * (ground - pad.top) * 0.35;
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (const [dx, dy, r] of [[0, 0, 22], [22, -8, 26], [46, 2, 20]]) { ctx.beginPath(); ctx.arc(cx + dx * k, cy + dy * k, r * k, 0, TAU); ctx.fill(); }
      }
      // Far hills, then near hills (parallax).
      const hills = (speed, base, amp, colors, step) => {
        const off = s.x * speed * k;
        const first = Math.floor(off / step) - 1;
        for (let i = first; i < first + W / step + 3; i++) {
          const hx = i * step - off, hh = amp * (0.6 + hash(i, amp) * 0.6);
          const c = colors[((i % colors.length) + colors.length) % colors.length];
          ctx.beginPath(); ctx.ellipse(hx, ground - base, step * 0.75, hh, 0, Math.PI, 0); ctx.closePath();
          const hg = ctx.createLinearGradient(hx - step, ground - base - hh, hx + step, ground);
          hg.addColorStop(0, mix(c, '#ffffff', 0.35)); hg.addColorStop(1, c);
          ctx.fillStyle = hg; ctx.fill();
        }
      };
      ctx.globalAlpha = 0.55; hills(0.1, 10 * k, 140 * k, [th.far, mix(th.far, '#ffffff', 0.3)], 260 * k); ctx.globalAlpha = 1;
      if (theme === 'castle') castle(ctx, W * 0.78 - (s.x * 0.04 * k) % (W * 1.6), ground - 40 * k, k, t);
      hills(0.3, 0, 90 * k, th.hills, 200 * k);
      // Cotton candy trees in the middle distance (soft, so the things in
      // the way stand out).
      const off = s.x * 0.6 * k, stepT = 300 * k;
      ctx.globalAlpha = 0.85;
      for (let i = Math.floor(off / stepT) - 1; !bare && i < Math.floor(off / stepT) + W / stepT + 2; i++) {
        const tx = i * stepT - off + hash(i, 4) * 120 * k;
        const tc = [CANDY.bubblegum, CANDY.sky, CANDY.grape, CANDY.mint][((i % 4) + 4) % 4];
        const th2 = (70 + hash(i, 8) * 40) * k;
        ctx.fillStyle = CANDY.cookie; ctx.fillRect(tx - 3 * k, ground - th2, 6 * k, th2);
        for (const [dx, dy, r] of [[-14, 6, 16], [14, 6, 16], [0, -8, 20], [-6, 14, 13], [8, 16, 12]]) {
          ctx.beginPath(); ctx.arc(tx + dx * k, ground - th2 + dy * k, r * k, 0, TAU);
          ctx.fillStyle = mix(tc, '#ffffff', 0.35); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(tx - 6 * k, ground - th2 - 12 * k, 8 * k, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (theme === 'river') {
        // A chocolate river runs behind the track.
        ctx.fillStyle = CANDY.chocolate; ctx.fillRect(0, ground - 22 * k, W, 22 * k);
        ctx.strokeStyle = rgba(CANDY.caramel, 0.6); ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) { const wx = ((i * 140 - s.x * 0.8 * k - t * 40) % (W + 140) + W + 140) % (W + 140) - 70; ctx.beginPath(); ctx.moveTo(wx, ground - 11 * k); ctx.quadraticCurveTo(wx + 15, ground - 15 * k, wx + 30, ground - 11 * k); ctx.stroke(); }
      }
      }
      }
      // Candy caves: a cosy glowing hollow under the ground (drawn before the track, which is its floor).
      for (const f of s.land) {
        if (!f.cave || X(f.x1) < -40 || X(f.x0) > W + 40) continue;
        drawCaveBack(ctx, X(f.x0), X(f.x1), Y(f.h0), Y(f.floor), k, th, Math.floor(f.x0));
      }
      // The track: grass on top of candy soil, up and down the hills, with gaps.
      const so = s.x * k;
      const runs = [];
      let run = null;
      for (let sx = -8; sx <= W + 8; sx += 6) {
        const g = D.groundAt(s, camX + sx / k);
        if (g == null) { run = null; continue; }
        if (!run) { run = []; runs.push(run); }
        run.push([sx, Y(g)]);
      }
      // The gaps: a dip in the ground with soft cotton candy at the bottom (a bouncy landing).
      for (const f of s.land) {
        if (!f.gap || X(f.x1) < -40 || X(f.x0) > W + 40) continue;
        const x0 = X(f.x0), x1 = X(f.x1), top = Y(f.h0);
        // Among the floating rocks a gap is just sky.
        if (D.artAt(s.level, f.x0) === 'float') { drawSkyGap(ctx, x0, x1, top, H, k, t); continue; }
        // On the boogie grid it's an empty square of canvas.
        if (f.beat) { ctx.fillStyle = mix(CANDY.cream, CANDY.licorice, 0.12); ctx.fillRect(x0, top, x1 - x0, H - top); continue; }
        const pg = ctx.createLinearGradient(0, top, 0, top + 120 * k);
        pg.addColorStop(0, shade(th.soil, 0.45)); pg.addColorStop(1, shade(th.soil, 0.25));
        ctx.fillStyle = pg; ctx.fillRect(x0 - 2, top, x1 - x0 + 4, H - top);
        for (let i = 0; i < 5; i++) {
          const cx = x0 + ((x1 - x0) * (i + 0.5)) / 5;
          const cy = top + (58 + hash(i, Math.floor(f.x0)) * 12) * k;
          ctx.beginPath(); ctx.arc(cx, cy, 26 * k, 0, TAU);
          ctx.fillStyle = mix([CANDY.bubblegum, CANDY.sky, CANDY.grape][i % 3], '#ffffff', 0.4); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        for (let i = 0; i < 5; i++) { const cx = x0 + ((x1 - x0) * (i + 0.5)) / 5; ctx.beginPath(); ctx.arc(cx - 8 * k, top + 50 * k, 8 * k, 0, TAU); ctx.fill(); }
        ctx.fillStyle = shade(th.soil, 0.15); ctx.fillRect(x0 - 2, top + 82 * k, x1 - x0 + 4, H);
      }
      ctx.save();
      ctx.beginPath();
      if (art === 'float') {
        // Floating rocks: the ground has an underside, narrowing to a point at each gap.
        for (const r of runs) {
          const a = r[0][0], b = r[r.length - 1][0];
          ctx.moveTo(r[0][0], r[0][1]);
          for (const [px, py] of r) ctx.lineTo(px, py);
          for (let j = r.length - 1; j >= 0; j--) {
            const [px, py] = r[j];
            const edge = Math.min(a <= -6 ? Infinity : px - a, b >= W + 6 ? Infinity : b - px);
            ctx.lineTo(px, py + Math.min(110 * k, 16 * k + edge * 0.7) + Math.sin(px * 0.09) * 6 * k);
          }
          ctx.closePath();
        }
      } else for (const r of runs) { ctx.moveTo(r[0][0], H); for (const [px, py] of r) ctx.lineTo(px, py); ctx.lineTo(r[r.length - 1][0], H); ctx.closePath(); }
      ctx.fillStyle = th.soil; ctx.fill();
      ctx.clip();
      if (art) drawSoil(ctx, art, { W, H, ground: Y(0), k, x: s.x });
      else {
      ctx.fillStyle = shade(th.soil, 0.15);
      for (let i = 0; i < W / 40 + 2; i++) {
        const sx = i * 40 - (so % 40);
        ctx.beginPath(); ctx.arc(sx + hash(Math.floor(so / 40) + i) * 20, Y(0) + 24 + hash(i, Math.floor(so / 40)) * 30, 3, 0, TAU); ctx.fill();
      }
      // Candy layers in the soil, deeper down.
      for (const [d, c] of [[60, CANDY.caramel], [130, CANDY.vanilla], [210, CANDY.strawberry]]) {
        if (Y(0) + d * k > H) break;
        ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, Y(0) + d * k + Math.sin((x + so * 0.999) / 60 + d) * 5 * k);
        ctx.lineTo(W, H); ctx.closePath();
        ctx.fillStyle = mix(c, th.soil, 0.45); ctx.fill();
      }
      }
      ctx.restore();
      // Grass along the top.
      ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
      for (const r of runs) {
        ctx.beginPath(); r.forEach(([px, py], i) => (i ? ctx.lineTo(px, py + 6) : ctx.moveTo(px, py + 6)));
        ctx.strokeStyle = shade(th.grass, 0.15); ctx.lineWidth = 14; ctx.stroke();
        ctx.beginPath(); r.forEach(([px, py], i) => (i ? ctx.lineTo(px, py + 3) : ctx.moveTo(px, py + 3)));
        ctx.strokeStyle = th.grass; ctx.lineWidth = 11; ctx.stroke();
      }
      ctx.fillStyle = mix(th.grass, '#ffffff', 0.3);
      for (let i = 0; i < W / 18 + 2; i++) {
        const gx = i * 18 - (so % 18);
        const g = D.groundAt(s, camX + (gx + 4) / k);
        if (g == null) continue;
        const gy = Y(g);
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 4, gy - 6); ctx.lineTo(gx + 8, gy); ctx.fill();
      }
      // The caves' roofs (the ground you can't reach from below), and the spring mushrooms.
      for (const f of s.land) {
        if (!f.cave || X(f.x1) < -40 || X(f.x0) > W + 40) continue;
        drawCaveRoof(ctx, X(f.roof0), X(f.roof1), Y(f.h0), Y(f.h0 - D.ROOF), k, th);
        ctx.save(); ctx.translate(X(f.roof1 + 60), Y(f.floor)); ctx.scale(k, k);
        const boing = s.x > f.roof1 && s.x < f.roof1 + 200 && s.air ? 1 : 0;
        spring(ctx, 0, 0, t, boing);
        ctx.restore();
      }
      // The boogie blocks: there, then gone, on the beat.
      s.land.forEach((f, i) => {
        if (f.beat && X(f.x1) > -40 && X(f.x0) < W + 40) drawBeatBlock(ctx, s, f, X(f.x0), X(f.x1), Y(f.h0), k, i);
      });
      // The gallery's golden frames between rooms.
      for (const fx0 of s.level.rooms?.some((r) => r.art) ? D.roomStarts(s.level) : []) {
        if (X(fx0) > -120 && X(fx0) < W + 120) drawFrame(ctx, X(fx0), Y(D.groundAt(s, fx0) ?? 0), k, t);
      }
      // Candy bridges: the high road (among the floating rocks, a rock floating up high).
      for (const p of s.bridges) {
        if (X(p.x1) < -40 || X(p.x0) > W + 40 || D.artAt(s.level, p.x0) !== 'float') continue;
        floatingRock(ctx, X(p.x0), X(p.x1), Y(p.h), k);
      }
      for (const p of s.bridges) if (X(p.x1) > -40 && X(p.x0) < W + 40 && D.artAt(s.level, p.x0) !== 'float') bridge(ctx, X(p.x0), X(p.x1), Y(p.h), (gx) => Y(D.groundAt(s, gx) ?? p.h - 130), camX, k, t);
      // Ice, ski ramps' flags.
      for (const f of s.land) {
        if (X(f.x1) < -40 || X(f.x0) > W + 40) continue;
        if (f.belt) drawBelt(ctx, X(f.x0), X(f.x1), Y(f.h0), k, t, f.belt > 1);
        if (f.tramp) drawTramp(ctx, X(f.x0), X(f.x1), Y(f.h0), k, s.air && s.vy > D.TRAMP_V * 0.75 && s.x > f.x0 - 30 && s.x < f.x1 + 90 ? 1 : 0);
        if (f.ice) drawIce(ctx, X(f.x0), X(f.x1), Y(f.h0), k, t);
        if (f.ramp) drawSkiFlags(ctx, X(f.x1) - 6 * k, Y(f.h1), k);
      }
      // Currents in the water, and bubbles to ride.
      for (const c of s.currents) {
        if (X(c.x1) < -40 || X(c.x0) > W + 40) continue;
        drawCurrent(ctx, Math.max(-10, X(c.x0)), Math.min(W + 10, X(c.x1)), Y(D.SURF), Y(0), c.push > 0, t);
      }
      for (const q of s.bubbles) {
        if (q.got || X(q.x) < -60 || X(q.x) > W + 60) continue;
        const qg = Y(D.groundAt(s, q.x) ?? 0);
        if (q.kind === 'balloon') drawBalloon(ctx, X(q.x), qg - 8 * k, k, t + q.x);
        else if (q.kind === 'magnet') drawMagnet(ctx, X(q.x), qg - 34 * k, k * 1.15, t + q.x);
        else drawBubble(ctx, X(q.x), Y(q.h + 20), t + q.x, 28 * k);
      }
      // Twin Dinos: the upstairs floor.
      {
        const tw = (s.level.rooms ?? [s.level]).map((r, i, a) => [i && s.level.rooms ? a[i - 1].to : -Infinity, s.level.rooms ? r.to : Infinity, r.mode]).filter((r) => r[2] === 'twin');
        for (const [a, b] of tw) { const x0 = Math.max(-10, X(a)), x1 = Math.min(W + 10, X(b)); if (x1 > x0) drawShelf(ctx, x0, x1, Y(D.TWIN_UP), k); }
      }
      // The flag (or, on the way home, Mama's nest).
      if (!s.endless) {
        const fxp = X(s.level.length);
        if (fxp < W + 200) {
          ctx.save(); ctx.translate(fxp, Y(D.groundAt(s, s.level.length) ?? 0)); ctx.scale(k, k);
          if (s.level.nest) { drawNest(ctx, 60, 0, t); drawRunner(ctx, 150, 0, 1.9, t, { color: CANDY.mint, happy: true, run: 0 }); } else flag(ctx, 0, 0, t);
          ctx.restore();
        }
      }
      // Flip Side: a candy ceiling to run along, upside down.
      for (const [a, b] of D.ceilingRuns(s.level)) {
        const x0 = Math.max(-10, X(a)), x1 = Math.min(W + 10, X(b));
        if (x1 <= x0) continue;
        const cy = Y(D.CEIL);
        const cg = ctx.createLinearGradient(0, 0, 0, cy);
        cg.addColorStop(0, shade(th.soil, 0.2)); cg.addColorStop(1, th.soil);
        ctx.fillStyle = cg; ctx.fillRect(x0, 0, x1 - x0, cy);
        for (const [d, c] of [[40, CANDY.strawberry], [90, CANDY.vanilla]]) {
          ctx.fillStyle = mix(c, th.soil, 0.45);
          ctx.fillRect(x0, Math.max(0, cy - d * k - 10 * k), x1 - x0, 10 * k);
        }
        ctx.fillStyle = shade(th.grass, 0.15); ctx.fillRect(x0, cy - 4, x1 - x0, 12);
        ctx.fillStyle = th.grass; ctx.fillRect(x0, cy - 2, x1 - x0, 8);
        ctx.fillStyle = mix(th.grass, '#ffffff', 0.3);
        for (let gx = x0 - ((s.x * k) % 18); gx < x1; gx += 18) { ctx.beginPath(); ctx.moveTo(gx, cy + 6); ctx.lineTo(gx + 4, cy + 12); ctx.lineTo(gx + 8, cy + 6); ctx.fill(); }
      }
      // Things in the way, candy.
      for (const o of s.obstacles) {
        const ox = X(o.x);
        if (ox > W + 120 || ox + o.w * k < -120) continue;
        // Things on the mirror ceiling (or Flip Side's) hang upside down from it.
        if (o.sky || o.ceil) { ctx.save(); ctx.translate(ox, Y((o.base ?? 0) + D.MIRROR_UP)); ctx.scale(k, -k); } else { ctx.save(); ctx.translate(ox, Y((o.base ?? 0) + (o.twin ? D.TWIN_UP : 0))); ctx.scale(k, k); }
        // Hide and Seek: things fade away as you get near (a shadow stays). Pop-Up Book: they pop up out of the page.
        const near = o.x - s.x;
        if (s.level.hide && !o.hit) { const a = Math.max(0, Math.min(1, (near - 160) / 260)); shadow(ctx, o.w / 2, 2, o.w * 0.5, 5, 0.3 * (1 - a)); ctx.globalAlpha = a; }
        if (s.level.popup) { const p = Math.max(0, Math.min(1, (1000 - near) / 320)); ctx.scale(1, Math.max(0.02, p < 1 ? p * (1.15 - 0.15 * p) : 1)); }
        if (o.squash) drawSquashed(ctx, o, 0, 0);
        else if (o.pillow) drawPillow(ctx, o, 0, 0, t);
        else if (!drawArtThing(ctx, o, D.artAt(s.level, o.x), 0, 0, t)) drawObstacle(ctx, o, 0, 0, t);
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      for (const c of opts.noCandy ? [] : s.candies) {
        if (c.got) continue;
        const cx = X(c.x);
        if (cx > W + 40 || cx < -40) continue;
        ctx.save(); ctx.translate(cx, Y(c.h)); ctx.scale(k, k);
        drawSweet(ctx, 0, 0, t, c.gold, Math.floor(c.x / 7));
        ctx.restore();
      }
      // The dino.
      const blink = s.bumpT > 0 && Math.floor(blinkT * 14) % 2 === 0;
      // Its shadow stays on the ground (or the bridge) under it; it rises above.
      const under = s.on?.h ?? (s.bridges.find((p) => s.x >= p.x0 && s.x <= p.x1 && s.h >= p.h - 1)?.h) ?? D.standAt(s, s.x);
      const up = under == null ? 0 : Math.max(0, s.h - under);
      const big = 1.1 * D.sizeAt(s);
      // Ski Jump: the big friendly snowball rolls along behind. Race Mama: Mama Dino runs alongside.
      if (s.level.chase) { const cx = s.x - 118 + Math.sin(s.t * 0.8) * 18; ctx.save(); ctx.translate(X(cx), Y(D.standAt(s, cx) ?? under ?? 0)); ctx.scale(k, k); drawChaser(ctx, 0, 0, 42, s.t); ctx.restore(); }
      if (s.level.mama) {
        const mx = s.x + D.mamaAhead(s);
        ctx.save(); ctx.translate(X(mx), Y(D.standAt(s, mx) ?? 0) - 6 * k); ctx.scale(k, k);
        ctx.globalAlpha = 0.92;
        drawRunner(ctx, 0, 0, 1.8, t, { color: CANDY.mint, run: mx / 30, happy: true, shadow: 0.9 });
        ctx.restore();
      }
      const look = { run: s.x / 22, duck: s.duck && !s.air && !s.flip, air: s.air, blink, dizzy: s.phase === 'tired' || (s.slowT > 0.5), happy: s.phase === 'won' };
      if (s.flip) {
        // Upside down, feet on the ceiling.
        ctx.save(); ctx.translate(X(s.x), Y(D.CEIL)); ctx.scale(k, -k);
        drawRunner(ctx, 0, s.h + D.DINO.tall - D.CEIL, big, t, { ...look, shadow: 0.6 });
        ctx.restore();
      } else {
        ctx.save(); ctx.translate(X(s.x), Y(under ?? s.h)); ctx.scale(k, k);
        if (under != null) shadow(ctx, 0, 2, 24 * Math.max(0.4, 1 - up / 300), 6 * Math.max(0.4, 1 - up / 300), 0.22);
        if (s.level.egg) drawEgg(ctx, 0, -up, big, s.x / 30, t, { ...look, shadow: 0 });
        else drawRunner(ctx, 0, -up, big, t, { ...look, shadow: 0 });
        ctx.restore();
        // In a bubble.
        if (s.ride > 0) { if (D.modeAt(s.level, s.x) === 'swim') drawBubble(ctx, X(s.x), Y(s.h + 36), t, 50 * k); else for (const [d, c] of [[-16, CANDY.sky], [18, CANDY.lemon], [0, CANDY.cherry]]) drawBalloon(ctx, X(s.x) + d * k, Y(s.h + 62), k, t + d, c); }
        if (s.umb) drawUmbrella(ctx, X(s.x) + 14 * k, Y(s.h + 40), k * 1.15, t);
        if (s.magnet > 0 && (s.magnet > 1.5 || Math.sin(t * 9) > 0)) drawMagnet(ctx, X(s.x) + 8 * k, Y(s.h + 98 * D.sizeAt(s)), k * 0.75, t);
      }
      if (D.modeAt(s.level, s.x) === 'twin') {
        // The twin upstairs, doing just what you do.
        ctx.save(); ctx.translate(X(s.x), Y(s.h + D.TWIN_UP)); ctx.scale(k, k);
        drawRunner(ctx, 0, 0, big, t, { ...look, color: CANDY.sky, shadow: s.air ? 0.4 : 1 });
        ctx.restore();
      }
      if (art === 'mirror') {
        // The mirror dino: upside down on the ceiling, doing just what you do.
        ctx.save(); ctx.translate(X(s.x), Y(D.MIRROR_UP)); ctx.scale(k, -k);
        ctx.globalAlpha = 0.88;
        drawRunner(ctx, 0, -s.h, 1.1, t, {
          run: s.x / 22, duck: s.duck && !s.air, air: s.air, blink, shadow: 0.6,
          dizzy: s.phase === 'tired' || (s.slowT > 0.5), happy: s.phase === 'won',
        });
        ctx.restore();
      }
      const here = D.roomAt(s.level, s.x);
      if (here.wind) drawGusts(ctx, W, pad.top, ground, k, s.x, t, D.windAt(s.level, s.x));
      if (here.dark) {
        drawDark(ctx, W, H, X(s.x + 90), Y(s.h * 0.5 + 60), D.LIGHT * k, 1);
        // fireflies round the things to come, so you can always tell
        for (const o of s.obstacles) if (!o.hit && o.x > s.x - 60 && X(o.x) < W + 60) drawFireflies(ctx, X(o.x + o.w / 2), Y((o.base ?? 0) + (o.bottom + o.top) / 2), k, t, o.x, 26 + o.w * 0.3);
      }
      for (const p of fx) drawFx(ctx, p, X, Y, k, cam);
      if (s.rewinding && !cam) {
        // Going back in time: a soft lilac wash and a rewind sign (steady, no flashing).
        ctx.fillStyle = rgba(CANDY.grape, 0.22); ctx.fillRect(0, 0, W, H);
        const cx = W / 2, cy = pad.top + 70 * k, r = 26 * k;
        ctx.fillStyle = rgba(CANDY.cream, 0.9);
        for (const dx of [-r * 0.9, r * 0.1]) { ctx.beginPath(); ctx.moveTo(cx + dx + r * 0.8, cy - r * 0.7); ctx.lineTo(cx + dx - r * 0.2, cy); ctx.lineTo(cx + dx + r * 0.8, cy + r * 0.7); ctx.closePath(); ctx.fill(); }
      }
      // Speed lines when it's going fast.
      if (s.speed > 520 && s.phase === 'run' && !cam) {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) { const ly = pad.top + 40 + hash(i, Math.floor(t * 6)) * (ground - pad.top - 60); const lx = hash(Math.floor(t * 6), i) * W; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - 60, ly); ctx.stroke(); }
      }
    }
  }
  return scene;
}

/** A candy cave's inside: dark caramel rock, glowing rock-candy crystals. x0..x1 across, top (ground level) to floor (screen). */
function drawCaveBack(ctx, x0, x1, top, floor, k, th, seed) {
  const g = ctx.createLinearGradient(0, top, 0, floor);
  g.addColorStop(0, shade(th.soil, 0.35)); g.addColorStop(1, shade(th.soil, 0.2));
  ctx.fillStyle = g;
  ctx.fillRect(x0, top, x1 - x0, floor - top + 4);
  // soft lumpy walls
  ctx.fillStyle = rgba(CANDY.chocolate, 0.25);
  for (let i = 0; i < (x1 - x0) / (60 * k); i++) {
    ctx.beginPath(); ctx.arc(x0 + (i + 0.5) * 60 * k, top + (40 + hash(seed, i) * 200) * k, (12 + hash(i, seed) * 16) * k, 0, TAU); ctx.fill();
  }
  // glowing rock-candy crystals
  for (let i = 0; i < (x1 - x0) / (140 * k); i++) {
    const cx = x0 + (i + 0.3 + hash(seed, i, 2) * 0.4) * 140 * k, cy = top + (70 + hash(i, seed, 3) * 220) * k;
    const c = [CANDY.grape, CANDY.sky, CANDY.bubblegum, CANDY.mint][i % 4];
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 34 * k);
    glow.addColorStop(0, rgba(c, 0.45)); glow.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, 34 * k, 0, TAU); ctx.fill();
    for (const [dx, a, len] of [[-5, -0.4, 16], [0, 0, 22], [6, 0.45, 14]]) {
      ctx.save(); ctx.translate(cx + dx * k, cy + 8 * k); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-3.5 * k, 0); ctx.lineTo(0, -len * k); ctx.lineTo(3.5 * k, 0); ctx.closePath();
      ctx.fillStyle = mix(c, '#ffffff', 0.35); ctx.fill(); outline(ctx, c, 1);
      ctx.restore();
    }
  }
}

/** A cave's roof: a slab of candy ground with grass on top. */
function drawCaveRoof(ctx, x0, x1, top, under, k, th) {
  if (x1 <= x0) return;
  ctx.beginPath();
  ctx.moveTo(x0, top); ctx.lineTo(x1, top);
  for (let x = x1; x >= x0; x -= 12) ctx.lineTo(x, under + Math.sin(x * 0.05) * 4 * k);
  ctx.closePath();
  ctx.fillStyle = th.soil; ctx.fill();
  outline(ctx, th.soil, 1.4);
  ctx.fillStyle = mix(CANDY.strawberry, th.soil, 0.45);
  ctx.fillRect(x0, top + (under - top) * 0.45, x1 - x0, (under - top) * 0.2);
  ctx.fillStyle = shade(th.grass, 0.15); ctx.fillRect(x0, top - 2, x1 - x0, 9);
  ctx.fillStyle = th.grass; ctx.fillRect(x0, top - 3, x1 - x0, 6);
}

/** The spring mushroom at the end of a cave (squashed down just after a boing). */
function spring(ctx, x, y, t, boing) {
  const sq = boing ? 0.75 : 1 + Math.sin(t * 4) * 0.03;
  shadow(ctx, x, y + 2, 30, 6, 0.25);
  oval(ctx, x, y - 12 * sq, 9, 13 * sq, CANDY.cream, { glossy: false, line: 1 });
  oval(ctx, x, y - 30 * sq, 30, 15 * sq, CANDY.strawberry);
  for (const [dx, dy, r] of [[-14, -33, 4], [2, -38, 5], [15, -31, 3.5]]) ball(ctx, x + dx, y + dy * sq, r, CANDY.cream, { glossy: false, line: 0.6 });
}

/** A rock floating in the air from x0 to x1 (screen), its flat top at y. */
function floatingRock(ctx, x0, x1, y, k) {
  const w = x1 - x0;
  ctx.beginPath();
  ctx.moveTo(x0 - 6 * k, y);
  ctx.lineTo(x1 + 6 * k, y);
  ctx.quadraticCurveTo(x1, y + 30 * k, x0 + w * 0.62, y + 70 * k);
  ctx.quadraticCurveTo(x0 + w * 0.4, y + 40 * k, x0 - 6 * k, y);
  ctx.closePath();
  const g = ctx.createLinearGradient(x0, y, x0 + w * 0.3, y + 70 * k);
  g.addColorStop(0, mix(EARTH.stone, '#ffffff', 0.25)); g.addColorStop(1, shade(EARTH.stone, 0.3));
  ctx.fillStyle = g; ctx.fill(); outline(ctx, shade(EARTH.stone, 0.4), 1.6);
  ctx.strokeStyle = EARTH.grassDark; ctx.lineWidth = 8 * k; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y + 2 * k); ctx.lineTo(x1, y + 2 * k); ctx.stroke();
}

/** A candy bridge from x0 to x1 (screen), its top at y; legs down to the ground (groundY(world x)). */
function bridge(ctx, x0, x1, y, groundY, camX, k, t) {
  const th = 16 * k;
  // Candy-cane legs at each end.
  for (const lx of [x0 + 18 * k, x1 - 18 * k]) {
    const gy = groundY(camX + lx / k);
    if (gy <= y) continue;
    ctx.save();
    ctx.beginPath(); ctx.rect(lx - 5 * k, y, 10 * k, gy - y); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.vanilla, 1);
    ctx.clip();
    ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 4 * k;
    for (let sy = y - 20 * k; sy < gy; sy += 16 * k) { ctx.beginPath(); ctx.moveTo(lx - 8 * k, sy); ctx.lineTo(lx + 8 * k, sy + 10 * k); ctx.stroke(); }
    ctx.restore();
  }
  shadow(ctx, (x0 + x1) / 2 + 4, y + th + 4 * k, (x1 - x0) * 0.45, 4 * k, 0.07);
  // A long wafer with pink frosting on top, dripping a little.
  ctx.beginPath(); ctx.roundRect(x0, y, x1 - x0, th, 6 * k);
  const g = ctx.createLinearGradient(0, y, 0, y + th);
  g.addColorStop(0, CANDY.cookie); g.addColorStop(1, shade(CANDY.cookie, 0.15));
  ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.cookie, 1.4);
  ctx.strokeStyle = rgba(CANDY.caramel, 0.6); ctx.lineWidth = 1.2;
  for (let wx = x0 + 10 * k; wx < x1 - 6 * k; wx += 14 * k) { ctx.beginPath(); ctx.moveTo(wx, y + 5 * k); ctx.lineTo(wx, y + th - 2 * k); ctx.stroke(); }
  ctx.beginPath();
  ctx.moveTo(x0 + 2 * k, y + 5 * k);
  for (let wx = x0 + 2 * k; wx < x1 - 2 * k; wx += 22 * k) ctx.quadraticCurveTo(wx + 5 * k, y + (9 + hash(Math.floor(wx / k)) * 6) * k, wx + 11 * k, y + 5 * k), ctx.lineTo(wx + 22 * k, y + 5 * k);
  ctx.lineTo(x1 - 2 * k, y - 2 * k); ctx.lineTo(x0 + 2 * k, y - 2 * k); ctx.closePath();
  ctx.fillStyle = CANDY.bubblegum; ctx.fill(); outline(ctx, CANDY.bubblegum, 1.2);
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x0 + 8 * k, y - 1 * k, (x1 - x0) * 0.35, 2 * k);
  void t;
}

function castle(ctx, x, y, k, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.globalAlpha = 0.7;
  const c = mix(CANDY.grape, '#ffffff', 0.25);
  ctx.fillStyle = c;
  ctx.fillRect(-70, -90, 140, 90);
  for (const [tx, w, h] of [[-80, 34, 150], [46, 34, 150], [-18, 36, 190]]) {
    ctx.fillRect(tx, -h, w, h);
    ctx.beginPath(); ctx.moveTo(tx - 6, -h); ctx.lineTo(tx + w / 2, -h - 40); ctx.lineTo(tx + w + 6, -h); ctx.closePath();
    ctx.fillStyle = CANDY.strawberry; ctx.fill(); ctx.fillStyle = c;
  }
  ctx.fillStyle = mix(CANDY.lemon, '#ffffff', 0.2);
  for (const [wx, wy] of [[-68, -110], [58, -110], [-4, -150], [-30, -50], [20, -50]]) { ctx.fillRect(wx, wy, 10, 14 + Math.sin(t + wx) * 0.5); }
  ctx.restore();
}

function drawFx(ctx, p, X, Y, k, cam) {
  const q = p.life / p.max;
  ctx.save();
  if (p.kind === 'bit') {
    ctx.globalAlpha = 1 - q;
    sprinkle(ctx, X(p.x), Y(p.h), 8 * k, p.a, p.color);
  } else if (p.kind === 'text') {
    ctx.globalAlpha = Math.min(1, (1 - q) * 2.5);
    ctx.font = `800 ${p.r * k}px "Baloo 2", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = CANDY.chocolate; ctx.lineJoin = 'round';
    // (on a turned track, turned back so it reads the right way up)
    ctx.translate(X(p.x), Y(p.h));
    if (cam) { ctx.scale(Math.sign(cam.m) || 1, 1); ctx.rotate(-cam.phi); }
    ctx.strokeText(p.text, 0, 0);
    ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0);
  } else if (p.kind === 'puff') {
    ctx.globalAlpha = (1 - q) * 0.7;
    ctx.fillStyle = CANDY.cream;
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(X(p.x) + d * q * 30 * k, Y(p.h + 4), (5 + q * 8) * k, 0, TAU); ctx.fill(); }
  } else if (p.kind === 'ring') {
    ctx.globalAlpha = 1 - q;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(X(p.x), Y(p.h), (14 + q * 30) * k, (5 + q * 10) * k, 0, 0, TAU); ctx.stroke();
  } else if (p.kind === 'bubbles') {
    // A swim stroke: a few bubbles behind.
    ctx.globalAlpha = 1 - q;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(X(p.x - i * 10 - q * 20), Y(p.h + q * 40 + i * 8), (3 + i * 1.5) * k, 0, TAU); ctx.stroke(); }
  }
  ctx.restore();
}
