// Monster Lemonade: drawing. A lemonade stand on the farm: a striped lemon
// awning, a wooden counter with "Lemonade" on the front, a glass cup on the
// counter and a shelf of jars (lemons, strawberries, blueberries, a cream
// jug, sugar cubes, ice). Friendly blobby monsters line up behind the
// counter, each the colour of the drink it wants, with an order bubble.
// A happy monster sips and floats hearts; a monster that doesn't like it
// puffs its cheeks and spits it out in a silly spray of the drink's colour.
// The strange levels: night (a warm lamp), the whole stand upside down, a
// giant monster, and chameleons whose colour slides between two drinks.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, mix, shade, sparkle, rrect, shadow, gloss, litFill, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { COLOURS, colourScoops, current, cupSize, jars, wantOf, NAMES } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---- Colours ---------------------------------------------------------------------------------------

/**
 * The colour of a drink: mixed like paint between palette colours (lemon,
 * strawberry and blueberry make orange, purple, green...), then made paler
 * by cream. Null for an empty cup.
 */
export function colourOf(c) {
  const y = c.lemon || 0, r = c.berry || 0, b = c.blue || 0, w = c.cream || 0;
  const n = y + r + b;
  const all = n + w;
  if (!all) return null;
  let col;
  if (!n) col = CANDY.cream;
  else {
    const Y = y / n, R = r / n, B = b / n;
    // the eight corners of the paint cube, all palette colours
    const C = {
      0: CANDY.cream, y: CANDY.lemon, r: CANDY.strawberry, b: CANDY.blueberry,
      yr: CANDY.tangerine, yb: CANDY.lime, rb: CANDY.grape, yrb: CANDY.caramel,
    };
    const lerp3 = (r0, r1, t) => mix(r0, r1, t);
    // weights normalised so the strongest is 1 (2 lemons + 1 blue is lemony green)
    const m = Math.max(Y, R, B);
    const yy = Y / m, rr = R / m, bb = B / m;
    const x00 = lerp3(C[0], C.y, yy), x10 = lerp3(C.r, C.yr, yy), x01 = lerp3(C.b, C.yb, yy), x11 = lerp3(C.rb, C.yrb, yy);
    col = lerp3(lerp3(x00, x10, rr), lerp3(x01, x11, rr), bb);
  }
  return w ? mix(col, CANDY.cream, Math.min(0.75, (w / all) * 1.1)) : col;
}

// ---- Little ingredient pictures ------------------------------------------------------------------------

/** One ingredient's picture, middle (x, y), size r px. */
export function drawIngredient(ctx, what, x, y, r, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 14;
  ctx.scale(s, s);
  if (what === 'lemon') {
    oval(ctx, 0, 0, 14, 10, CANDY.lemon, { line: 1.3, rot: -0.3 });
    ball(ctx, 12, -5, 2.5, CANDY.lemon, { glossy: false, line: 1 });
    ctx.fillStyle = EARTH.leaf;
    ctx.beginPath(); ctx.ellipse(-10, -9, 6, 3, -0.6, 0, TAU); ctx.fill();
  } else if (what === 'berry') {
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.bezierCurveTo(-16, 2, -12, -12, 0, -8);
    ctx.bezierCurveTo(12, -12, 16, 2, 0, 13);
    ctx.fillStyle = litFill(ctx, 0, 0, 14, CANDY.strawberry);
    ctx.fill();
    outline(ctx, CANDY.strawberry, 1.3);
    ctx.fillStyle = CANDY.cream;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(-5 + (i % 3) * 5, -1 + Math.floor(i / 3) * 6, 1, 1.5, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = EARTH.leaf;
    for (const a of [-0.8, 0, 0.8]) { ctx.beginPath(); ctx.ellipse(Math.sin(a) * 5, -10, 4, 2, a, 0, TAU); ctx.fill(); }
  } else if (what === 'blue') {
    for (const [bx, by] of [[-6, 3], [6, 3], [0, -6]]) {
      ball(ctx, bx, by, 7.5, CANDY.blueberry, { line: 1.2 });
      ctx.fillStyle = shade(CANDY.blueberry, 0.35);
      ctx.beginPath(); ctx.arc(bx, by - 5, 1.6, 0, TAU); ctx.fill();
    }
  } else if (what === 'cream') {
    ctx.beginPath();
    rrect(ctx, -9, -6, 18, 20, 5);
    ctx.fillStyle = litFill(ctx, 0, 4, 14, CANDY.sky);
    ctx.fill();
    outline(ctx, CANDY.sky, 1.3);
    oval(ctx, 0, -7, 11, 6, CANDY.cream, { line: 1.2 });
    ball(ctx, 0, -12, 4, CANDY.cream, { glossy: false, line: 1 });
  } else if (what === 'sugar') {
    for (const [bx, by, a] of [[-5, 4, 0.2], [6, 5, -0.15], [0, -5, 0.1]]) {
      ctx.save(); ctx.translate(bx, by); ctx.rotate(a);
      ctx.beginPath(); rrect(ctx, -6, -6, 12, 12, 2.5);
      ctx.fillStyle = litFill(ctx, 0, 0, 8, CANDY.cream); ctx.fill();
      outline(ctx, CANDY.vanilla, 1.2);
      ctx.restore();
    }
  } else if (what === 'ice') {
    for (const [bx, by, a] of [[-5, 4, 0.3], [6, 3, -0.2], [0, -6, 0.1]]) {
      ctx.save(); ctx.translate(bx, by); ctx.rotate(a);
      ctx.beginPath(); rrect(ctx, -6.5, -6.5, 13, 13, 3);
      ctx.fillStyle = rgba(CANDY.sky, 0.55); ctx.fill();
      outline(ctx, CANDY.sky, 1.2);
      ctx.fillStyle = rgba('#ffffff', 0.8);
      ctx.beginPath(); ctx.ellipse(-2, -2, 2.5, 1.4, -0.6, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

// ---- Monsters --------------------------------------------------------------------------------------------

/**
 * A friendly monster standing on (x, y), size u (1 is about 110 px tall).
 * look picks its horns, eyes and shape; mood: wait / happy / yuck (k: how far
 * through it, 0..1); spray: the colour it spits out.
 */
export function drawMonster(ctx, x, y, u, colour, look = 0, t = 0, mood = 'wait', k = 0) {
  ctx.save();
  ctx.translate(x, y);
  const bob = mood === 'happy' ? Math.abs(Math.sin(t * 8)) * 8 : Math.sin(t * 2 + look) * 2;
  ctx.scale(u, u);
  shadow(ctx, 0, 0, 46, 10, 0.22);
  ctx.translate(0, -bob);
  const body = colour;
  const tall = 1 + (look % 3) * 0.12;
  // horns / antennae / ears behind the head
  const top = -96 * tall;
  const kind = Math.floor(look / 3) % 4;
  if (kind === 0) for (const sx of [-1, 1]) { // horns
    ctx.beginPath();
    ctx.moveTo(sx * 20, top + 16); ctx.quadraticCurveTo(sx * 34, top - 4, sx * 30, top - 18); ctx.quadraticCurveTo(sx * 22, top + 2, sx * 10, top + 14); ctx.closePath();
    ctx.fillStyle = litFill(ctx, sx * 24, top, 16, CANDY.cream); ctx.fill(); outline(ctx, CANDY.vanilla, 1.4);
  } else if (kind === 1) for (const sx of [-1, 1]) { // antennae
    ctx.strokeStyle = shade(body, 0.3); ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx * 12, top + 14); ctx.quadraticCurveTo(sx * 16, top - 10, sx * 26, top - 16); ctx.stroke();
    ball(ctx, sx * 27, top - 17, 6, SPRINKLES[(look + (sx > 0 ? 1 : 0)) % 5], { line: 1.2 });
  } else if (kind === 2) for (const sx of [-1, 1]) { // round ears
    ball(ctx, sx * 32, top + 22, 13, body, { line: 1.5 });
    ball(ctx, sx * 32, top + 22, 6, mix(body, CANDY.bubblegum, 0.5), { glossy: false, line: 0.8 });
  } else { // a tuft
    for (let i = -1; i <= 1; i++) ball(ctx, i * 9, top + 6 - (i ? 0 : 6), 9, mix(body, CANDY.cream, 0.25), { glossy: false, line: 1.2 });
  }
  // the body: a soft gumdrop blob
  ctx.beginPath();
  ctx.moveTo(-44, 0);
  ctx.bezierCurveTo(-50, -40 * tall, -40, top + 4, 0, top + 4);
  ctx.bezierCurveTo(40, top + 4, 50, -40 * tall, 44, 0);
  ctx.quadraticCurveTo(0, 8, -44, 0);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, -48 * tall, 60, body);
  ctx.fill();
  outline(ctx, body, 2.2);
  gloss(ctx, -10, -60 * tall, 30, 0.55);
  // tummy patch
  oval(ctx, 0, -26, 24, 18, mix(body, CANDY.cream, 0.45), { glossy: false, line: 1 });
  // little arms
  for (const sx of [-1, 1]) {
    const lift = mood === 'happy' ? -22 : mood === 'yuck' ? 6 : 0;
    oval(ctx, sx * 46, -38 + lift, 9, 14, body, { glossy: false, line: 1.5, rot: sx * (mood === 'happy' ? -0.9 : 0.4) });
  }
  // face
  const fy = -66 * tall;
  const nEyes = 1 + (look % 3);
  if (mood === 'yuck' && k < 0.5) {
    // eyes squeezed shut, cheeks puffed full
    for (const ex of nEyes === 1 ? [0] : nEyes === 2 ? [-11, 11] : [-15, 0, 15]) {
      ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - 5, fy - 3); ctx.lineTo(ex, fy); ctx.lineTo(ex - 5, fy + 3); ctx.stroke();
    }
    for (const sx of [-1, 1]) ball(ctx, sx * 20, fy + 18, 11, mix(body, CANDY.strawberry, 0.35), { glossy: false, line: 1 });
    oval(ctx, 0, fy + 22, 7, 5, CANDY.berryRed, { glossy: false, line: 1 });
  } else {
    if (nEyes === 1) {
      ball(ctx, 0, fy, 13, '#ffffff', { glossy: false, line: 1.2 });
      ball(ctx, 2, fy + 1, 6.5, CANDY.licorice, { glossy: false, line: 0 });
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(4, fy - 2, 2, 0, TAU); ctx.fill();
    } else if (nEyes === 2) eyes(ctx, 0, fy, 12, 6, t + look);
    else { eyes(ctx, 0, fy + 2, 14, 5, t + look); eyes(ctx, 0, fy - 12, 0.01, 4.5, t + look + 1); }
    if (mood === 'happy') {
      smile(ctx, 0, fy + 26, 9, true);
      for (const sx of [-1, 1]) { ctx.fillStyle = rgba(CANDY.strawberry, 0.4); ctx.beginPath(); ctx.ellipse(sx * 24, fy + 16, 6, 4, 0, 0, TAU); ctx.fill(); }
    } else if (mood === 'yuck') {
      // spitting: a round "ptooey" mouth
      oval(ctx, 0, fy + 22, 8, 9, CANDY.berryRed, { glossy: false, line: 1.2 });
    } else smile(ctx, 0, fy + 24, 7);
    // little teeth
    if (mood !== 'yuck' && look % 2) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-6, fy + 19); ctx.lineTo(-3, fy + 24); ctx.lineTo(0, fy + 19); ctx.fill(); }
  }
  ctx.restore();
}

/** The glass cup, standing on (x, y), h px tall, holding a drink (counts) out of size scoops. */
export function drawCup(ctx, x, y, h, cup, size, t = 0) {
  const w = h * 0.62;
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 2, w * 0.7, h * 0.08, 0.25);
  const n = colourScoops(cup);
  const col = colourOf(cup);
  const glass = () => {
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(w * 0.38, 0); ctx.lineTo(-w * 0.38, 0); ctx.closePath();
  };
  // the drink
  if (n) {
    const f = Math.min(1, n / size) * 0.86;
    ctx.save();
    glass();
    ctx.clip();
    const top = -h * f + Math.sin(t * 3) * h * 0.01;
    ctx.fillStyle = litFill(ctx, 0, -h * f * 0.5, h, col);
    ctx.fillRect(-w, top, w * 2, h * f + 2);
    ctx.fillStyle = rgba('#ffffff', 0.35);
    ctx.fillRect(-w, top, w * 2, h * 0.03);
    // bubbles
    for (let i = 0; i < 6; i++) {
      const by = -((t * 30 + i * 37) % (h * f));
      ctx.fillStyle = rgba('#ffffff', 0.5);
      ctx.beginPath(); ctx.arc(-w * 0.25 + hash(i, 3) * w * 0.5, by, h * 0.015, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // ice floats at the top, sugar sits at the bottom
  for (let i = 0; i < (cup.ice || 0); i++) {
    const ix = (i - ((cup.ice || 0) - 1) / 2) * w * 0.28;
    const iy = n ? -h * Math.min(1, n / size) * 0.86 + h * 0.04 : -h * 0.08;
    drawIngredientOne(ctx, 'ice', ix, iy + Math.sin(t * 2 + i) * 2, h * 0.07);
  }
  for (let i = 0; i < (cup.sugar || 0); i++) drawIngredientOne(ctx, 'sugar', (i - ((cup.sugar || 0) - 1) / 2) * w * 0.22, -h * 0.07, h * 0.055);
  // the glass
  glass();
  ctx.fillStyle = rgba('#ffffff', 0.18);
  ctx.fill();
  ctx.strokeStyle = rgba(CANDY.sky, 0.9);
  ctx.lineWidth = Math.max(2, h * 0.025);
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = rgba('#ffffff', 0.45);
  ctx.beginPath(); ctx.moveTo(-w * 0.4, -h * 0.92); ctx.lineTo(-w * 0.3, -h * 0.92); ctx.lineTo(-w * 0.25, -h * 0.1); ctx.lineTo(-w * 0.31, -h * 0.1); ctx.closePath(); ctx.fill();
  // marks for how full it can get
  ctx.strokeStyle = rgba(CANDY.sky, 0.6);
  ctx.lineWidth = 1.5;
  for (let i = 1; i < size; i++) {
    const my = -h * 0.86 * (i / size);
    const half = w * (0.38 + 0.12 * (i / size)) - 6;
    ctx.beginPath(); ctx.moveTo(half - 8, my); ctx.lineTo(half, my); ctx.stroke();
  }
  // a stripy straw once there's a drink
  if (n) {
    ctx.save();
    ctx.translate(w * 0.12, -h * 0.5);
    ctx.rotate(0.3);
    ctx.beginPath(); rrect(ctx, -3.5, -h * 0.75, 7, h * 0.8, 3.5);
    ctx.fillStyle = CANDY.cream; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = CANDY.strawberry;
    for (let i = 0; i < 10; i++) ctx.fillRect(-4, -h * 0.75 + i * h * 0.09, 8, h * 0.04);
    ctx.restore();
    outline(ctx, CANDY.strawberry, 1);
    ctx.restore();
  }
  ctx.restore();
}

/** A single sugar cube or ice cube (for the cup and the order bubbles). */
function drawIngredientOne(ctx, what, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); rrect(ctx, -r, -r, r * 2, r * 2, r * 0.35);
  if (what === 'ice') { ctx.fillStyle = rgba(CANDY.sky, 0.6); ctx.fill(); outline(ctx, CANDY.sky, 1.2); }
  else { ctx.fillStyle = litFill(ctx, 0, 0, r, CANDY.cream); ctx.fill(); outline(ctx, CANDY.vanilla, 1.2); }
  ctx.restore();
}

/** A jar on the shelf with its ingredient inside, middle (x, y), size r. */
function drawJar(ctx, what, x, y, r, t, press) {
  ctx.save();
  ctx.translate(x, y + press * 4);
  shadow(ctx, 0, r * 1.05, r * 0.9, r * 0.18, 0.22);
  ctx.beginPath(); rrect(ctx, -r * 0.82, -r * 0.7, r * 1.64, r * 1.75, r * 0.35);
  ctx.fillStyle = rgba('#ffffff', 0.5); ctx.fill();
  ctx.strokeStyle = rgba(CANDY.sky, 0.9); ctx.lineWidth = 2.5; ctx.stroke();
  // lid
  ctx.beginPath(); rrect(ctx, -r * 0.7, -r * 0.95, r * 1.4, r * 0.3, r * 0.1);
  const lid = { lemon: CANDY.lemon, berry: CANDY.strawberry, blue: CANDY.blueberry, cream: CANDY.sky, sugar: CANDY.bubblegum, ice: CANDY.mint }[what];
  ctx.fillStyle = litFill(ctx, 0, -r * 0.8, r, lid); ctx.fill(); outline(ctx, lid, 1.4);
  drawIngredient(ctx, what, 0, r * 0.18, r * 0.62, t);
  gloss(ctx, -r * 0.35, -r * 0.1, r * 0.5, 0.4);
  ctx.restore();
}

// ---- The scene ---------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let words = [];
  const shown = new Map(); // a monster's colour, eased (for chameleons)
  const presses = new Map();
  const S = {
    view: null,

    reset() { fx = []; words = []; shown.clear(); presses.clear(); },

    /** Where everything goes, in screen pixels. */
    layout(s, W, H, pad = { top: 90, bottom: 110 }) {
      const tall = H > W * 1.1;
      const top = pad.top, bottom = H - pad.bottom;
      const k = tall ? Math.min(W / 480, (bottom - top) / 640) : Math.min(W / 900, (bottom - top) / 520);
      const cx = W / 2;
      const counter = top + (tall ? 300 : 270) * k;
      const slots = s.level.queue;
      // the monsters line up left of the cup, which stands on the right of the counter
      const cupX = cx + (tall ? 150 : 290) * k;
      const mid = cx - (tall ? 60 : 110) * k;
      const span = (tall ? 250 : 520) * k;
      const monsters = Array.from({ length: Math.max(1, slots) }, (_, i) => mid + (slots === 1 ? 0 : (i / (slots - 1) - 0.5) * span * (slots === 2 ? 0.75 : 1)));
      const list = jars(s);
      const jr = Math.min(46 * k, (W - 40) / (list.length * 2.4));
      const perRow = tall && list.length > 3 ? 3 : list.length;
      const jarPos = list.map((what, i) => {
        const row = Math.floor(i / perRow), col = i % perRow;
        const inRow = Math.min(perRow, list.length - row * perRow);
        return { what, x: cx + (col - (inRow - 1) / 2) * jr * 2.5, y: counter + (tall ? 150 : 140) * k + row * jr * 2.6, r: jr };
      });
      const flip = !!s.level.flip;
      S.view = { k, W, H, cx, counter, monsters, jars: jarPos, cup: { x: cupX, y: counter + 4 * k, h: 130 * k }, flip, top };
      return S.view;
    },

    /** What's under a screen point: { jar } or { monster } or null. */
    hit(s, px, py) {
      const v = S.view;
      if (!v) return null;
      if (v.flip) py = v.H - py; // the stand is drawn upside down
      for (const j of v.jars) if (Math.hypot(px - j.x, py - j.y - j.r * 0.2) < j.r * 1.25) return { jar: j.what };
      const ms = monsterSpots(s, v);
      for (const { m, x, u } of ms) if (Math.abs(px - x) < 50 * u && py < v.counter + 10 && py > v.counter - 150 * u) return { monster: m.id };
      return null;
    },

    press(what) { presses.set(what, 1); },

    onEvent(e, s) {
      const v = S.view;
      if (!v) return;
      if (e.type === 'scoop') {
        const j = v.jars.find((q) => q.what === e.what);
        if (j) fx.push({ type: 'fly', what: e.what, x0: j.x, y0: j.y, x1: v.cup.x, y1: v.cup.y - v.cup.h * 0.9, age: 0, life: 0.35 });
        S.press(e.what);
      } else if (e.type === 'yum') {
        const p = monsterSpots(s, v).find((q) => q.m.id === e.id);
        if (p) {
          for (let i = 0; i < 6; i++) fx.push({ type: 'heart', x: p.x + (Math.random() - 0.5) * 60 * p.u, y: v.counter - 120 * p.u, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 40, age: -i * 0.08, life: 1.4 });
          say(p.x, v.counter - 160 * p.u, ['Yum!', 'Just right!', 'Mmm!', 'Delicious!'][e.served % 4], CANDY.tangerine, 1);
        }
      } else if (e.type === 'oops') {
        const p = monsterSpots(s, v).find((q) => q.m.id === e.id);
        if (p) {
          const col = colourOf(e.cup) ?? CANDY.sky;
          const mouth = { x: p.x, y: v.counter - 60 * p.u * (1 + (p.m.look % 3) * 0.12) - 40 * p.u };
          for (let i = 0; i < 26; i++) {
            const a = Math.PI * 0.5 + (Math.random() - 0.5) * 1.6, sp = 120 + Math.random() * 220;
            fx.push({ type: 'drop', x: mouth.x, y: mouth.y, vx: Math.cos(a) * sp * (Math.random() < 0.5 ? -1 : 1) * 0.6, vy: Math.sin(a) * sp * -0.6 - 60, c: col, r: 3 + Math.random() * 5, age: -0.35, life: 1.1 });
          }
          say(p.x, v.counter - 170 * p.u, hintWords(e.hint), CANDY.grape, 0.9, 0.3);
          fx.push({ type: 'word', text: 'Ptooey!', x: p.x + 60 * p.u, y: mouth.y - 10, age: -0.35, life: 0.9 });
        }
      } else if (e.type === 'tip') {
        fx.push({ type: 'swish', x: v.cup.x, y: v.cup.y, age: 0, life: 0.4 });
      } else if (e.type === 'done') {
        for (let i = 0; i < 50; i++) fx.push({ type: 'bit', x: Math.random() * v.W, y: -10, vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 80, a: 0, va: (Math.random() - 0.5) * 8, age: -Math.random(), life: 4, c: SPRINKLES[i % SPRINKLES.length] });
      }
    },

    update(dt) {
      for (const p of fx) {
        p.age += dt;
        if (p.age < 0) continue;
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; }
        if (p.type === 'drop') p.vy += 500 * dt;
        if (p.type === 'bit') p.vy += 20 * dt;
        if (p.va) p.a += p.va * dt;
      }
      fx = fx.filter((p) => p.age < p.life);
      for (const w of words) w.age += dt;
      words = words.filter((w) => w.age < 1.8);
      for (const [k, v] of presses) { const n = Math.max(0, v - dt * 6); if (n) presses.set(k, n); else presses.delete(k); }
    },

    draw(ctx, s, W, H, now, pad) {
      const t = now / 1000;
      const v = S.layout(s, W, H, pad);
      const { k } = v;
      ctx.save();
      if (v.flip) { ctx.translate(0, H); ctx.scale(1, -1); }
      backdrop(ctx, W, H, t, v, s.level.dark);
      // the awning over the stand
      awning(ctx, v, W, t);
      // the monsters behind the counter
      const cur = current(s);
      for (const p of monsterSpots(s, v)) {
        const m = p.m;
        const target = colourOf(wantOf(m)) ?? CANDY.lime;
        const was = shown.get(m.id) ?? target;
        const c = mix(was, target, 0.08);
        shown.set(m.id, c);
        const leaving = p.leaving;
        ctx.save();
        if (leaving) ctx.globalAlpha = 1 - clamp01(m.t / 1.2);
        if (!leaving && cur && m.id === cur.id && s.queue.length > 1) {
          // a soft glow under the one you're serving
          const g = ctx.createRadialGradient(p.x, v.counter - 50 * p.u, 10, p.x, v.counter - 50 * p.u, 90 * p.u);
          g.addColorStop(0, rgba(CANDY.vanilla, 0.7));
          g.addColorStop(1, rgba(CANDY.vanilla, 0));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, v.counter - 50 * p.u, 90 * p.u, 0, TAU); ctx.fill();
        }
        drawMonster(ctx, p.x, v.counter + 6 * k, p.u, c, m.look, t, m.mood, clamp01(m.moodT / 1.4));
        if (!leaving && m.mood !== 'happy') bubble(ctx, s, m, p.x + 52 * p.u, v.counter - 150 * p.u * (1 + (m.look % 3) * 0.12), k, t, W);
        ctx.restore();
      }
      // the counter
      counter(ctx, v, W, s.level.dark);
      // the cup
      drawCup(ctx, v.cup.x, v.cup.y, v.cup.h, s.cup, cupSize(s), t);
      // the jars
      for (const j of v.jars) drawJar(ctx, j.what, j.x, j.y, j.r, t, presses.get(j.what) ?? 0);
      // effects
      for (const p of fx) {
        if (p.age < 0) continue;
        const a = 1 - p.age / p.life;
        if (p.type === 'fly') {
          const f = p.age / p.life;
          const x = p.x0 + (p.x1 - p.x0) * f, y = p.y0 + (p.y1 - p.y0) * f - Math.sin(f * Math.PI) * 60 * k;
          drawIngredient(ctx, p.what, x, y, 16 * k * (1 - f * 0.3), t);
        } else if (p.type === 'drop') {
          ctx.save(); ctx.globalAlpha = Math.min(1, a * 2);
          ball(ctx, p.x, p.y, p.r * k, p.c, { line: 0.8 });
          ctx.restore();
        } else if (p.type === 'heart') {
          ctx.save(); ctx.globalAlpha = a;
          heart(ctx, p.x, p.y, 9 * k, CANDY.strawberry);
          ctx.restore();
        } else if (p.type === 'swish') {
          ctx.save(); ctx.globalAlpha = a * 0.6;
          ctx.strokeStyle = CANDY.sky; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(p.x, p.y - v.cup.h * 0.5, v.cup.h * (0.5 + p.age), 0, TAU); ctx.stroke();
          ctx.restore();
        } else if (p.type === 'bit') {
          ctx.save(); ctx.globalAlpha = Math.min(1, a * 2);
          ctx.translate(p.x, p.y); ctx.rotate(p.a);
          ctx.fillStyle = p.c; rrect(ctx, -5, -1.6, 10, 3.2, 1.6); ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
      // words are always the right way up
      const Yw = (y) => (v.flip ? H - y : y);
      for (const p of fx) if (p.type === 'word' && p.age >= 0) text(ctx, p.text, p.x, Yw(p.y), CANDY.strawberry, 0.8 * Math.max(0.7, k), 1 - p.age / p.life, W);
      for (const w of words) {
        if (w.age < 0) continue;
        const a = w.age < 0.12 ? w.age / 0.12 : 1 - clamp01((w.age - 1.1) / 0.6);
        text(ctx, w.text, w.x, Yw(w.y - w.age * 20), w.c, w.size * Math.max(0.7, k), a, W);
      }
    },
  };

  function say(x, y, txt, c, size = 1, delay = 0) {
    words = words.filter((w) => Math.abs(w.x - x) > 60 || w.age > 1);
    words.push({ x, y, text: txt, c, size, age: -delay });
  }
  return S;
}

/** Where each monster stands (and its size). */
function monsterSpots(s, v) {
  const out = [];
  s.queue.forEach((m, i) => {
    const x = v.monsters[Math.min(i, v.monsters.length - 1)];
    const walk = clamp01(m.t / 0.8);
    out.push({ m, x: x + (1 - walk) * v.W * 0.6, u: v.k * (m.giant ? 1.9 : s.level.queue >= 3 ? 1.05 : 1.35) });
  });
  for (const m of s.leaving) out.push({ m, x: v.monsters[0] - m.t * v.W * 0.5, u: v.k * (m.giant ? 1.9 : 1.35), leaving: true });
  return out;
}

/** What a monster says about a wrong drink. */
export function hintWords(h) {
  if (!h) return 'Hmm!';
  const n = NAMES[h.what];
  if (h.word === 'empty') return 'It\'s empty!';
  if (h.what === 'sugar') return h.word === 'more' ? 'Sweeter, please!' : 'Too sweet!';
  if (h.what === 'ice') return h.word === 'more' ? 'More ice!' : 'Too much ice!';
  if (h.word === 'none') return `No ${n}, please!`;
  return h.word === 'more' ? `More ${n}!` : `Less ${n}!`;
}

function bubble(ctx, s, m, x, y, k, t, W) {
  const want = wantOf(m);
  const items = [];
  if (s.level.hints === 'recipe') for (const c of COLOURS) for (let i = 0; i < (want[c] || 0); i++) items.push(c);
  for (let i = 0; i < (want.sugar || 0); i++) items.push('sugar');
  for (let i = 0; i < (want.ice || 0); i++) items.push('ice');
  const r = 13 * k;
  const n = Math.max(1, items.length);
  const perRow = Math.min(n, 3);
  const rows = Math.ceil(n / perRow);
  const w = perRow * r * 2.3 + r * 1.2, h = rows * r * 2.3 + r * 1.0;
  const bx = Math.max(8, Math.min(x, W - w - 8));
  ctx.save();
  ctx.translate(bx, y + Math.sin(t * 2 + m.id) * 2);
  // the bubble with a little tail
  ctx.beginPath(); rrect(ctx, 0, -h, w, h, r);
  ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.vanilla, 1.6);
  ctx.beginPath(); ctx.moveTo(r * 0.6, -r * 0.3); ctx.lineTo(-r * 0.4, r * 0.9); ctx.lineTo(r * 1.6, -r * 0.2); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill();
  if (!items.length) {
    // just the colour: a little cup the colour of the monster
    drawCupIcon(ctx, w / 2, -h / 2 + r * 0.9, r * 1.6, colourOf(want));
  } else {
    items.forEach((what, i) => {
      const cx = r * 0.6 + r * 1.15 + (i % perRow) * r * 2.3, cy = -h + r * 0.5 + r * 1.15 + Math.floor(i / perRow) * r * 2.3;
      drawIngredient(ctx, what, cx, cy, r * 0.9, t);
    });
  }
  ctx.restore();
}

function drawCupIcon(ctx, x, y, h, col) {
  const w = h * 0.62;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x + w / 2, y - h); ctx.lineTo(x + w * 0.38, y); ctx.lineTo(x - w * 0.38, y); ctx.closePath();
  ctx.fillStyle = col ?? CANDY.cream;
  ctx.fill();
  ctx.strokeStyle = CANDY.sky; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = `800 ${Math.round(h * 0.55)}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('?', x, y - h * 0.48);
}

function heart(ctx, x, y, r, c) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.4, x, y - r * 0.5);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r);
  ctx.fillStyle = c; ctx.fill();
  outline(ctx, c, 1);
}

function text(ctx, txt, x, y, c, size, a, W) {
  ctx.save();
  ctx.globalAlpha = clamp01(a);
  ctx.font = `800 ${Math.round(Math.max(16, 30 * size))}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const half = ctx.measureText ? (ctx.measureText(txt)?.width ?? 120) / 2 : 60;
  const xx = Math.max(half + 8, Math.min(W - half - 8, x));
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(txt, xx, y);
  ctx.fillStyle = shade(c, 0.25);
  ctx.fillText(txt, xx, y);
  ctx.restore();
}

function backdrop(ctx, W, H, t, v, dark) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (dark) {
    g.addColorStop(0, mix(CANDY.blackberry, CANDY.blueberry, 0.25));
    g.addColorStop(0.6, mix(CANDY.grape, CANDY.blackberry, 0.45));
    g.addColorStop(1, mix(EARTH.grassDark, CANDY.blackberry, 0.55));
  } else {
    g.addColorStop(0, CANDY.sky);
    g.addColorStop(0.55, mix(CANDY.sky, CANDY.cream, 0.6));
    g.addColorStop(0.56, EARTH.grassLight);
    g.addColorStop(1, EARTH.grass);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (dark) {
    for (let i = 0; i < 40; i++) {
      ctx.save();
      ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 1.5 + i * 2.1);
      sparkle(ctx, hash(i, 1) * W, hash(i, 2) * H * 0.5, 3 + hash(i, 3) * 3, 1.5, CANDY.cream);
      ctx.restore();
    }
    // the stand's warm lamp
    const lg = ctx.createRadialGradient(v.cx, v.counter - 40 * v.k, 20 * v.k, v.cx, v.counter - 40 * v.k, Math.max(W, H) * 0.55);
    lg.addColorStop(0, rgba(CANDY.vanilla, 0.55));
    lg.addColorStop(1, rgba(CANDY.vanilla, 0));
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
  } else {
    ball(ctx, W * 0.88, H * 0.1, 30, CANDY.lemon, { line: 1.2 });
    for (let i = 0; i < 3; i++) {
      const x = ((hash(i, 4) * W + t * (5 + i * 2)) % (W + 240)) - 120, y = H * (0.06 + hash(i, 5) * 0.15);
      ctx.save(); ctx.globalAlpha = 0.8;
      for (const [dx, dy, r] of [[-26, 5, 18], [0, 0, 25], [27, 5, 18]]) ball(ctx, x + dx, y + dy, r, '#ffffff', { glossy: false, line: 0 });
      ctx.restore();
    }
  }
}

function awning(ctx, v, W, t) {
  const y = v.top + 8 * v.k, h = 44 * v.k;
  const x0 = Math.max(0, v.cx - 470 * v.k), x1 = Math.min(W, v.cx + 470 * v.k);
  const n = Math.max(6, Math.round((x1 - x0) / (50 * v.k)));
  const sw = (x1 - x0) / n;
  // posts
  for (const px of [x0 + 14 * v.k, x1 - 14 * v.k]) {
    ctx.beginPath(); rrect(ctx, px - 6 * v.k, y, 12 * v.k, v.counter - y, 4 * v.k);
    ctx.fillStyle = litFill(ctx, px, (y + v.counter) / 2, 40 * v.k, EARTH.bark); ctx.fill(); outline(ctx, EARTH.bark, 1.2);
  }
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? CANDY.cream : CANDY.lemon;
    ctx.beginPath();
    ctx.moveTo(x0 + i * sw, y);
    ctx.lineTo(x0 + (i + 1) * sw, y);
    ctx.lineTo(x0 + (i + 1) * sw, y + h);
    ctx.quadraticCurveTo(x0 + (i + 0.5) * sw, y + h + sw * 0.55, x0 + i * sw, y + h);
    ctx.closePath();
    ctx.fillStyle = litFill(ctx, x0 + (i + 0.5) * sw, y + h * 0.5, sw, c);
    ctx.fill();
    outline(ctx, CANDY.lemon, 1.2);
  }
}

function counter(ctx, v, W, dark) {
  const { k } = v;
  const x0 = Math.max(0, v.cx - 470 * k), x1 = Math.min(W, v.cx + 470 * k);
  const y = v.counter, h = 90 * k;
  shadow(ctx, v.cx, y + h + 8 * k, (x1 - x0) * 0.5, 14 * k, 0.25);
  ctx.beginPath(); rrect(ctx, x0, y, x1 - x0, h, 10 * k);
  ctx.fillStyle = litFill(ctx, v.cx, y + h / 2, (x1 - x0) / 2, EARTH.bark); ctx.fill(); outline(ctx, EARTH.bark, 2);
  // planks
  ctx.strokeStyle = rgba(shade(EARTH.bark, 0.3), 0.5);
  ctx.lineWidth = 2;
  for (let py = y + h / 3; py < y + h - 4; py += h / 3) { ctx.beginPath(); ctx.moveTo(x0 + 6, py); ctx.lineTo(x1 - 6, py); ctx.stroke(); }
  // the top
  ctx.beginPath(); rrect(ctx, x0 - 8 * k, y - 10 * k, x1 - x0 + 16 * k, 16 * k, 6 * k);
  ctx.fillStyle = litFill(ctx, v.cx, y, (x1 - x0) / 2, CANDY.peanut); ctx.fill(); outline(ctx, CANDY.caramel, 1.4);
  // the sign
  const sw = Math.min(260 * k, (x1 - x0) * 0.6), sh = 40 * k;
  ctx.beginPath(); rrect(ctx, v.cx - sw / 2, y + h * 0.3, sw, sh, 10 * k);
  ctx.fillStyle = litFill(ctx, v.cx, y + h * 0.3 + sh / 2, sw, CANDY.lemon); ctx.fill(); outline(ctx, CANDY.lemon, 1.6);
  ctx.font = `800 ${Math.round(26 * k)}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = dark ? CANDY.darkChocolate : CANDY.chocolate;
  ctx.fillText('Lemonade', v.cx, y + h * 0.3 + sh / 2 + 1);
  // a shelf for the jars
  const sy = v.jars.length ? Math.max(...v.jars.map((j) => j.y + j.r * 1.05)) : y + h;
  ctx.beginPath(); rrect(ctx, x0 + 10 * k, sy, x1 - x0 - 20 * k, 12 * k, 5 * k);
  ctx.fillStyle = litFill(ctx, v.cx, sy, (x1 - x0) / 2, CANDY.cookie); ctx.fill(); outline(ctx, CANDY.caramel, 1.2);
}
