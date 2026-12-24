// Gumball Tower: drawing. A candy tower of strawberry wafer planks and
// candy-cane ladders, the Giant Gumball's machine at the top (a red stand,
// a glass globe of gumballs and a gold crank to turn), gumballs rolling
// down, and the farmer climbing up. Lollipop mallets, sprinkles, taffy
// belts, syrup puddles and lemon-drop lifts. The strange levels: Ladder
// Maker's ladders are lime green; Upside Down draws the farmer hanging
// under the planks; You Are the Gumball gives the gumball a face and sends
// helpers climbing; Melting Tower rises into pink cotton-candy cloud;
// Inside the Machine is the glass globe from inside, ledges of gumballs.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Nothing flashes.
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, outline, shade, sparkle, rrect, hash, sprinkle, mix } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { drawFarmer, drawHelper } from '../art/characters.js';
import { W, BODY_UP, GLOBE, segY, liftY, globeHalf } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
/** Gumball colours. */
export const GUM = [CANDY.cherry, CANDY.lemon, CANDY.sky, CANDY.mint, CANDY.grape, CANDY.tangerine];

// ---- Little drawings ------------------------------------------------------------------------------------------

/** A gumball of radius r px (stripe: a bouncy one; face: the you-gumball). */
export function drawGumball(ctx, x, y, r, color, opts = {}) {
  ball(ctx, x, y, r, color, { line: Math.max(1, r * 0.08) });
  if (opts.stripe) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r * 0.92, 0, TAU); ctx.clip();
    ctx.strokeStyle = rgba('#ffffff', 0.75);
    ctx.lineWidth = r * 0.28;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.0, r * 0.35, -0.5, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  if (opts.face) {
    eyes(ctx, x - r * 0.05, y - r * 0.1, r * 0.3, r * 0.14, opts.t ?? 0);
    ctx.strokeStyle = shade(color, -0.5);
    ctx.lineWidth = Math.max(1, r * 0.1);
    smile(ctx, x - r * 0.05, y + r * 0.35, r * 0.28);
    ctx.stroke();
  }
}

/** The Giant Gumball's machine: a red stand with a glass globe of gumballs. Feet at (x, y). */
export function drawMachine(ctx, x, y, u, t, opts = {}) {
  const dir = opts.dir || 1;
  // stand
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = rgba(CANDY.licorice, 0.18);
  ctx.beginPath(); ctx.ellipse(0, 0, u * 1.1, u * 0.18, 0, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-u * 0.9, 0); ctx.lineTo(u * 0.9, 0); ctx.lineTo(u * 0.65, -u * 1.0); ctx.lineTo(-u * 0.65, -u * 1.0); ctx.closePath();
  const g = ctx.createLinearGradient(-u, -u, u, 0);
  g.addColorStop(0, shade(CANDY.cherry, 0.2));
  g.addColorStop(1, shade(CANDY.cherry, -0.2));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, CANDY.cherry, Math.max(1.2, u * 0.05));
  // chute towards where the gumballs roll
  rrect(ctx, dir > 0 ? u * 0.2 : -u * 0.75, -u * 0.5, u * 0.55, u * 0.3, u * 0.08);
  ctx.fillStyle = CANDY.licorice;
  ctx.fill();
  ctx.fillStyle = CANDY.gold;
  ctx.beginPath(); ctx.arc(0, -u * 0.72, u * 0.13, 0, TAU); ctx.fill();
  // globe
  const gy = -u * 1.85, gr = u * 0.95;
  ctx.save();
  ctx.beginPath(); ctx.arc(0, gy, gr, 0, TAU); ctx.clip();
  ctx.fillStyle = rgba(CANDY.sky, 0.25);
  ctx.fillRect(-gr, gy - gr, gr * 2, gr * 2);
  for (let i = 0; i < 16; i++) {
    const a = hash(i, 5) * TAU, d = Math.sqrt(hash(i, 6)) * gr * 0.85;
    const bx = Math.cos(a) * d, by = gy + gr * 0.3 + Math.abs(Math.sin(a)) * d * 0.7 - d * 0.2;
    ball(ctx, bx, by, u * 0.2, GUM[i % GUM.length], { line: 1 });
  }
  ctx.restore();
  ctx.strokeStyle = rgba('#ffffff', 0.9);
  ctx.lineWidth = Math.max(1.5, u * 0.06);
  ctx.beginPath(); ctx.arc(0, gy, gr, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba('#ffffff', 0.7);
  ctx.lineWidth = Math.max(2, u * 0.1);
  ctx.beginPath(); ctx.arc(0, gy, gr * 0.75, Math.PI * 1.1, Math.PI * 1.4); ctx.stroke();
  rrect(ctx, -u * 0.3, gy - gr - u * 0.22, u * 0.6, u * 0.26, u * 0.1);
  ctx.fillStyle = CANDY.cherry;
  ctx.fill();
  outline(ctx, CANDY.cherry, 1);
  ctx.restore();
}

/** The crank that switches the machine off: a post with a gold handle (spin turns it). */
export function drawCrank(ctx, x, y, u, t, spin = 0, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(1, -1);
  rrect(ctx, -u * 0.08, -u * 0.8, u * 0.16, u * 0.8, u * 0.05);
  ctx.fillStyle = CANDY.licorice;
  ctx.fill();
  const a = spin + Math.sin(t * 2) * 0.15;
  const hx = Math.cos(a) * u * 0.35, hy = -u * 0.8 + Math.sin(a) * u * 0.35;
  ctx.strokeStyle = shade(CANDY.gold, -0.3);
  ctx.lineWidth = Math.max(2, u * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -u * 0.8); ctx.lineTo(hx, hy); ctx.stroke();
  ball(ctx, 0, -u * 0.8, u * 0.13, CANDY.gold, { line: 1 });
  ball(ctx, hx, hy, u * 0.15, CANDY.cherry, { line: 1 });
  ctx.restore();
}

/** A lollipop mallet: a swirly lolly on a stick, head at (x, y), tipped by a. */
export function drawMallet(ctx, x, y, u, a = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  rrect(ctx, -u * 0.05, 0, u * 0.1, u * 0.75, u * 0.05);
  ctx.fillStyle = CANDY.cream;
  ctx.fill();
  outline(ctx, CANDY.caramel, 1);
  ball(ctx, 0, 0, u * 0.32, CANDY.bubblegum, { line: 1.2 });
  ctx.strokeStyle = rgba('#ffffff', 0.85);
  ctx.lineWidth = Math.max(1.5, u * 0.06);
  ctx.beginPath();
  for (let k = 0; k <= 30; k++) {
    const r = (k / 30) * u * 0.26, th = k * 0.55;
    const px = Math.cos(th) * r, py = Math.sin(th) * r;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawStar(ctx, x, y, r, t, color = CANDY.lemon) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.5) * 0.2);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  outline(ctx, color, 1.4);
  ctx.restore();
}

// ---- The scene ------------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let time = 0;
  let camY = null;
  let winAt = -1;
  let view = { u: 40, ox: 0, base: 0, camY: 0 };
  const scene = {
    get view() { return view; },
    /** A screen point to a world point. */
    toWorld(px, py) { return { x: (px - view.ox) / view.u, y: view.camY + (view.base - py) / view.u }; },
    reset() { fx = []; camY = null; winAt = -1; },
    onEvent(e) {
      const add = (o) => fx.push({ life: 0.6, max: 0.6, ...o });
      if (e.type === 'bonk' || e.type === 'puff') for (let i = 0; i < 5; i++) add({ kind: 'star', x: e.x, y: e.y, a: (i * TAU) / 5, life: 0.8, max: 0.8 });
      if (e.type === 'smash') for (let i = 0; i < 8; i++) add({ kind: 'bit', x: e.x, y: e.y, a: (i * TAU) / 8, c: SPRINKLES[i % SPRINKLES.length], life: 0.7, max: 0.7 });
      if (e.type === 'hop') add({ kind: 'plus', x: e.x, y: e.y + 0.6, life: 0.8, max: 0.8 });
      if (e.type === 'sprinkle') for (let i = 0; i < 5; i++) add({ kind: 'bit', x: e.x, y: e.y, a: (i * TAU) / 5, c: SPRINKLES[i], life: 0.5, max: 0.5 });
      if (e.type === 'poof' || e.type === 'build' || e.type === 'flip') add({ kind: 'puff', x: e.x, y: e.y, life: 0.5, max: 0.5 });
      if (e.type === 'mallet') add({ kind: 'ring', x: e.x, y: e.y, life: 0.5, max: 0.5 });
      if (e.type === 'wave') add({ kind: 'plus', x: e.x, y: e.y + 1.5, life: 1, max: 1, text: 'Yay!' });
      if (e.type === 'done') winAt = time;
    },
    update(dt) {
      time += dt;
      for (const p of fx) p.life -= dt;
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, Ws, Hs, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const avail = Math.max(60, Hs - top - bottom);
      const worldTop = L.globe ? GLOBE.cy + GLOBE.R + 0.4 : s.topY + 3;
      const viewH = L.roll ? worldTop + 0.8 : Math.min(worldTop + 0.8, 16.5); // (the roller sees the whole tower)
      const u = Math.max(4, Math.min(avail / viewH, (Ws - 16) / (W + 1.4)));
      const focus = s.me ? s.me.y : s.you.wait > 0 ? s.topY : s.you.y;
      const want = Math.max(-0.6, Math.min(worldTop - avail / u, focus - (avail / u) * 0.4));
      camY = camY == null ? want : camY + (want - camY) * 0.08;
      const ox = (Ws - W * u) / 2;
      const base = top + avail;
      view = { u, ox, base, camY };
      const X = (x) => ox + x * u;
      const Y = (y) => base - (y - camY) * u;
      const m = { X, Y, u, t };

      drawBackdrop(ctx, s, Ws, Hs, m);
      if (L.globe) drawGlobeBack(ctx, s, m);
      else drawFrame(ctx, s, m);
      for (const l of s.lifts) drawLift(ctx, s, l, m);
      for (const p of s.segs) if (!p.gone) drawSeg(ctx, s, p, m);
      for (const l of s.ladders) if (!l.gone) { if (l.chute) drawChute(ctx, s, l, m); drawLadder(ctx, s, l, m); }
      if (L.roll && s.ammo > 0 && s.phase !== 'done') {
        // Ready to roll: the machine glows.
        ctx.fillStyle = rgba(CANDY.lemon, 0.25 + 0.12 * Math.sin(t * 5));
        ctx.beginPath(); ctx.arc(X(s.machine.x), Y(s.machine.y + 1), u * 1.35, 0, TAU); ctx.fill();
      }
      if (!L.globe) drawMachine(ctx, X(s.machine.x), Y(s.machine.y), u, t, { dir: s.machine.dir });
      else drawSpout(ctx, s, m);
      const crankSeg = s.segs[s.crank.seg];
      const spin = winAt >= 0 ? (time - winAt) * 6 : 0;
      drawCrank(ctx, X(s.crank.x), Y(segY(crankSeg, s.crank.x)) + (L.flip ? u * 0.28 : 0), u, t, spin, !!L.flip);
      // things to pick up
      for (const p of s.sprinkleBits) {
        if (p.got) continue;
        for (let i = 0; i < 5; i++) sprinkle(ctx, X(p.x) + Math.cos(i * 1.3) * u * 0.18, Y(p.y + Math.sin(t * 2 + p.x) * 0.05) + Math.sin(i * 2.1) * u * 0.12, u * 0.16, i * 1.1, SPRINKLES[i]);
      }
      for (const q of s.mallets) if (!q.got) drawMallet(ctx, X(q.x), Y(q.y + 0.15 + Math.sin(t * 2.2 + q.x) * 0.06), u * 0.8, 0.3);
      for (const st of s.stars) {
        if (s.me && s.me.up < 0) continue;
        sparkle(ctx, X(st.x) + u * 0.4, Y(st.y) - u * 0.4, u * 0.2, t * 3, '#ffffff');
        drawStar(ctx, X(st.x), Y(st.y), u * 0.42, t);
      }
      // gumballs
      for (const g of s.balls) drawGumball(ctx, X(g.x), Y(g.y + g.r), g.r * u, GUM[(g.color ?? g.id) % GUM.length], { stripe: g.kind === 'bouncy' });
      // climbers (You Are the Gumball)
      for (const c of s.climbers) if (!(c.wait > 0)) drawBody(ctx, s, c, m, true);
      if (s.you && !(s.you.wait > 0)) {
        const g = s.you;
        drawGumball(ctx, X(g.x), Y(g.y + g.r), g.r * u, CANDY.cherry, { face: true, t });
      }
      if (s.me) drawBody(ctx, s, s.me, m, false);
      if (L.melt) drawCloud(ctx, s, Ws, m);
      if (L.globe) drawGlass(ctx, m);
      drawFx(ctx, fx, m);
      if (winAt >= 0) drawShower(ctx, s, m, time - winAt, Hs);
    },
  };
  return scene;
}

function drawBackdrop(ctx, s, Ws, Hs, m) {
  const L = s.level;
  const g = ctx.createLinearGradient(0, 0, 0, Hs);
  if (L.globe) { g.addColorStop(0, CANDY.grape); g.addColorStop(1, CANDY.bubblegum); }
  else if (L.flip) { g.addColorStop(0, CANDY.cream); g.addColorStop(1, CANDY.sky); }
  else if (L.melt) { g.addColorStop(0, CANDY.sky); g.addColorStop(1, CANDY.bubblegum); }
  else { g.addColorStop(0, CANDY.sky); g.addColorStop(1, CANDY.cream); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, Ws, Hs);
  // soft puffy clouds far behind, drifting a little with the camera
  for (let i = 0; i < 7; i++) {
    const cx = hash(i, 1) * Ws, cy = ((hash(i, 2) * Hs * 1.4 + m.Y(0) * 0.15) % (Hs + 80)) - 40;
    ctx.fillStyle = rgba('#ffffff', 0.35);
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx + (k - 1) * 26, cy - (k === 1 ? 10 : 0), 24, 0, TAU); ctx.fill(); }
  }
}

/** The tower's sides: two candy-cane posts, and the ground with a jar. */
function drawFrame(ctx, s, m) {
  const { X, Y, u } = m;
  const h = s.topY + 1.2;
  for (const x of [-0.25, W + 0.25]) {
    const x0 = X(x) - u * 0.12, y0 = Y(h), y1 = Y(-0.2);
    if (y1 < 0) continue;
    ctx.save();
    rrect(ctx, x0, y0, u * 0.24, y1 - y0, u * 0.12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = CANDY.cherry;
    ctx.lineWidth = u * 0.12;
    for (let yy = y0 - u; yy < y1 + u; yy += u * 0.5) { ctx.beginPath(); ctx.moveTo(x0, yy + u * 0.3); ctx.lineTo(x0 + u * 0.24, yy); ctx.stroke(); }
    ctx.restore();
    rrect(ctx, x0, y0, u * 0.24, y1 - y0, u * 0.12);
    outline(ctx, CANDY.cherry, 1);
  }
  // the ground under the bottom plank
  const gy = Y(-0.15);
  ctx.fillStyle = EARTH.grass;
  ctx.fillRect(X(-1.5), gy, (W + 3) * u, u * 1.5);
  ctx.fillStyle = EARTH.grassDark;
  ctx.fillRect(X(-1.5), gy, (W + 3) * u, Math.max(2, u * 0.08));
  // the jar the gumballs roll into
  const jx = X(W + 0.55), jy = Y(-0.1);
  ctx.save();
  rrect(ctx, jx - u * 0.45, jy - u * 0.95, u * 0.9, u * 0.95, u * 0.2);
  ctx.fillStyle = rgba(CANDY.sky, 0.35);
  ctx.fill();
  ctx.clip();
  for (let i = 0; i < 6; i++) ball(ctx, jx + (hash(i, 8) - 0.5) * u * 0.6, jy - u * 0.15 - hash(i, 9) * u * 0.4, u * 0.16, GUM[i], { line: 0.8 });
  ctx.restore();
  rrect(ctx, jx - u * 0.45, jy - u * 0.95, u * 0.9, u * 0.95, u * 0.2);
  ctx.strokeStyle = rgba('#ffffff', 0.9);
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.stroke();
}

function drawSeg(ctx, s, p, m) {
  const { X, Y, u, t } = m;
  const th = p.ledge ? 0 : 0.28;
  if (p.ledge) {
    // a ledge of gumballs, squashed together
    const n = Math.max(3, Math.round((p.x1 - p.x0) / 0.42));
    for (let i = 0; i < n; i++) {
      const x = p.x0 + ((i + 0.5) * (p.x1 - p.x0)) / n;
      const wob = Math.sin(t * 2 + i + p.id) * 0.02;
      ball(ctx, X(x), Y(segY(p, x) - 0.2 + wob), u * 0.24, GUM[(i + p.id * 3) % GUM.length], { line: 1 });
    }
    return;
  }
  const a = { x: X(p.x0), y: Y(segY(p, p.x0)) }, b = { x: X(p.x1), y: Y(segY(p, p.x1)) };
  const fade = s.level.melt && p.y0 < s.meltY + 1.5 ? 0.6 : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  // shadow under
  ctx.fillStyle = rgba(CANDY.licorice, 0.12);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y + th * u); ctx.lineTo(b.x, b.y + th * u); ctx.lineTo(b.x, b.y + th * u + u * 0.12); ctx.lineTo(a.x, a.y + th * u + u * 0.12);
  ctx.closePath(); ctx.fill();
  // the wafer plank
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y + th * u); ctx.lineTo(a.x, a.y + th * u);
  ctx.closePath();
  const colour = p.floor === 0 ? CANDY.cookie : p.belt ? CANDY.grape : CANDY.strawberry;
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // wafer lines (or a moving taffy stripe)
  ctx.strokeStyle = rgba('#ffffff', p.belt ? 0.55 : 0.3);
  ctx.lineWidth = Math.max(1, u * 0.05);
  const shift = p.belt ? ((t * p.belt * u) % (u * 0.6) + u * 0.6) % (u * 0.6) : 0;
  for (let x = a.x - u + shift; x < b.x + u; x += u * 0.6) { ctx.beginPath(); ctx.moveTo(x, Math.min(a.y, b.y) - u); ctx.lineTo(x - u * 0.2, Math.max(a.y, b.y) + u); ctx.stroke(); }
  ctx.fillStyle = rgba('#ffffff', 0.35);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y + u * 0.07); ctx.lineTo(a.x, a.y + u * 0.07);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  outline(ctx, colour, Math.max(1, u * 0.04));
  // syrup puddles
  for (const [x0, x1] of p.syrup) {
    const y0 = Y(segY(p, x0)), y1 = Y(segY(p, x1));
    ctx.fillStyle = rgba(CANDY.toffee, 0.85);
    ctx.beginPath();
    ctx.moveTo(X(x0), y0); ctx.quadraticCurveTo(X((x0 + x1) / 2), (y0 + y1) / 2 - u * 0.18, X(x1), y1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(CANDY.toffee, 0.7);
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(X(x0 + 0.4 + k * 0.6), y0 + (y1 - y0) * (0.2 + k * 0.3) + u * 0.32, u * 0.06, u * 0.12, 0, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

function drawLadder(ctx, s, l, m) {
  const { X, Y, u } = m;
  const yb = Y(segY(s.segs[l.bot], l.x)), yt = Y(segY(s.segs[l.top], l.x) - 0.28);
  const x = X(l.x), w = u * 0.32;
  const rail = l.made ? CANDY.lime : '#ffffff';
  const stripe = l.made ? EARTH.leafDark : CANDY.cherry;
  const gapA = yt + (yb - yt) * 0.35, gapB = yt + (yb - yt) * 0.65;
  ctx.lineCap = 'round';
  for (const dx of [-w, w]) {
    const parts = l.broken ? [[yt, gapA], [gapB, yb]] : [[yt, yb]];
    for (const [y0, y1] of parts) {
      ctx.strokeStyle = shade(stripe, -0.25);
      ctx.lineWidth = Math.max(3, u * 0.13);
      ctx.beginPath(); ctx.moveTo(x + dx, y0); ctx.lineTo(x + dx, y1); ctx.stroke();
      ctx.strokeStyle = rail;
      ctx.lineWidth = Math.max(2, u * 0.09);
      ctx.beginPath(); ctx.moveTo(x + dx, y0); ctx.lineTo(x + dx, y1); ctx.stroke();
      ctx.strokeStyle = stripe;
      ctx.lineWidth = Math.max(2, u * 0.09);
      ctx.setLineDash([u * 0.08, u * 0.16]);
      ctx.beginPath(); ctx.moveTo(x + dx, y0); ctx.lineTo(x + dx, y1); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.strokeStyle = rail === '#ffffff' ? CANDY.bubblegum : CANDY.lime;
  ctx.lineWidth = Math.max(2, u * 0.08);
  for (let y = yb - u * 0.45; y > yt + u * 0.1; y -= u * 0.5) {
    if (l.broken && y > gapA && y < gapB) continue;
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
}

function drawLift(ctx, s, l, m) {
  const { X, Y, u } = m;
  // the lift's track, then a lemon-drop platform
  ctx.strokeStyle = rgba(CANDY.licorice, 0.25);
  ctx.lineWidth = Math.max(2, u * 0.06);
  ctx.setLineDash([u * 0.12, u * 0.12]);
  ctx.beginPath(); ctx.moveTo(X(l.x), Y(l.yLo)); ctx.lineTo(X(l.x), Y(l.yHi + 0.3)); ctx.stroke();
  ctx.setLineDash([]);
  const y = Y(liftY(l, s.t));
  rrect(ctx, X(l.x - l.w / 2), y, l.w * u, u * 0.26, u * 0.12);
  ctx.fillStyle = CANDY.lemon;
  ctx.fill();
  outline(ctx, CANDY.lemon, Math.max(1, u * 0.04));
  ctx.fillStyle = rgba('#ffffff', 0.5);
  rrect(ctx, X(l.x - l.w / 2) + u * 0.1, y + u * 0.04, l.w * u - u * 0.2, u * 0.06, u * 0.03);
  ctx.fill();
}

function drawBody(ctx, s, b, m, helper) {
  const { X, Y, u, t } = m;
  const x = X(b.x), y = Y(b.y) + (b.up < 0 ? u * 0.28 : 0); // upside down: hanging under the plank
  const sc = (u * 1.3) / 60;
  ctx.save();
  if (b.safe > 0 && b.dizzy <= 0) ctx.globalAlpha = 0.65;
  if (b.up < 0) { ctx.translate(x, y); ctx.scale(1, -1); ctx.translate(-x, -y); }
  const climbing = b.state === 'climb';
  const opts = { dir: b.face || 1, hop: b.state === 'air' ? 0.3 : 0, action: climbing ? (b.y * 1.5) % 1 : 0 };
  if (helper) drawHelper(ctx, x, y, sc, t + b.id, opts);
  else drawFarmer(ctx, x, y, sc, t, opts);
  if (!helper && s.mallet > 0) {
    const swing = Math.sin(t * 9) * 0.9;
    drawMallet(ctx, x + (b.face || 1) * u * 0.25, y - u * 1.25, u * 0.85, (b.face || 1) * (0.4 + swing * 0.6));
  }
  ctx.restore();
  if (b.dizzy > 0) {
    const hy = Y(b.y + (BODY_UP + 0.75) * b.up) + (b.up < 0 ? u * 0.28 : 0);
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i * TAU) / 3;
      drawStar(ctx, x + Math.cos(a) * u * 0.35, hy + Math.sin(a) * u * 0.1, u * 0.12, t, CANDY.lemon);
    }
  }
}

function drawCloud(ctx, s, Ws, m) {
  const { Y, u, t } = m;
  const y = Y(s.meltY);
  if (y > Y(-3) + u) return;
  ctx.fillStyle = rgba(CANDY.bubblegum, 0.92);
  ctx.fillRect(0, y, Ws, Math.max(0, Y(-6) - y + 4000));
  for (let i = 0; i * u * 0.8 < Ws + u; i++) {
    const r = u * (0.5 + 0.25 * Math.sin(i * 1.7 + t * 0.8));
    ctx.beginPath(); ctx.arc(i * u * 0.8, y, r, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = rgba('#ffffff', 0.4);
  for (let i = 0; i * u * 1.6 < Ws + u; i++) { ctx.beginPath(); ctx.arc(i * u * 1.6 + u * 0.3, y - u * 0.1, u * 0.25, 0, TAU); ctx.fill(); }
}

function drawGlobeBack(ctx, s, m) {
  const { X, Y, u } = m;
  const cx = X(GLOBE.cx), cy = Y(GLOBE.cy), r = GLOBE.R * u;
  // the red stand below
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy + r * 0.85); ctx.lineTo(cx + r * 0.55, cy + r * 0.85); ctx.lineTo(cx + r * 0.75, cy + r * 1.6); ctx.lineTo(cx - r * 0.75, cy + r * 1.6);
  ctx.closePath();
  ctx.fillStyle = CANDY.cherry;
  ctx.fill();
  outline(ctx, CANDY.cherry, 1.5);
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, rgba(CANDY.cream, 0.9));
  g.addColorStop(1, rgba(CANDY.sky, 0.75));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  // a heap of gumballs far behind, faded
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  for (let i = 0; i < 60; i++) {
    const bx = GLOBE.cx + (hash(i, 11) - 0.5) * 2 * GLOBE.R, by = hash(i, 12) ** 2 * 4;
    ball(ctx, X(bx), Y(by), u * 0.4, mix(GUM[i % GUM.length], CANDY.sky, 0.45), { line: 0.8, glossy: false });
  }
  ctx.restore();
}

function drawGlass(ctx, m) {
  const { X, Y, u } = m;
  const cx = X(GLOBE.cx), cy = Y(GLOBE.cy), r = GLOBE.R * u;
  ctx.strokeStyle = rgba('#ffffff', 0.9);
  ctx.lineWidth = Math.max(3, u * 0.12);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba('#ffffff', 0.45);
  ctx.lineWidth = Math.max(4, u * 0.3);
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, Math.PI * 1.08, Math.PI * 1.35); ctx.stroke();
}

function drawSpout(ctx, s, m) {
  const { X, Y, u } = m;
  const x = X(s.machine.x), y = Y(s.machine.y);
  rrect(ctx, x - u * 0.7, y - u * 0.9, u * 1.4, u * 0.9, u * 0.2);
  ctx.fillStyle = CANDY.cherry;
  ctx.fill();
  outline(ctx, CANDY.cherry, 1.4);
  rrect(ctx, x - u * 0.45, y - u * 0.1, u * 0.9, u * 0.35, u * 0.1);
  ctx.fillStyle = CANDY.licorice;
  ctx.fill();
}

function drawFx(ctx, fx, m) {
  const { X, Y, u, t } = m;
  for (const p of fx) {
    const k = 1 - p.life / p.max;
    if (p.kind === 'star') drawStar(ctx, X(p.x) + Math.cos(p.a) * u * k * 1.2, Y(p.y) + Math.sin(p.a) * u * k * 1.2, u * 0.16 * (1 - k * 0.5), t, CANDY.lemon);
    if (p.kind === 'bit') sprinkle(ctx, X(p.x) + Math.cos(p.a) * u * k * 1.3, Y(p.y) + Math.sin(p.a) * u * k * 1.3 + k * k * u, u * 0.2, p.a + k * 4, p.c);
    if (p.kind === 'puff') {
      ctx.fillStyle = rgba('#ffffff', 0.7 * (1 - k));
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(X(p.x) + Math.cos(i * 1.26) * u * 0.4 * (0.5 + k), Y(p.y) + Math.sin(i * 1.26) * u * 0.3 * (0.5 + k), u * 0.25, 0, TAU); ctx.fill(); }
    }
    if (p.kind === 'ring') {
      ctx.strokeStyle = rgba(CANDY.bubblegum, 1 - k);
      ctx.lineWidth = Math.max(2, u * 0.08);
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), u * (0.3 + k), 0, TAU); ctx.stroke();
    }
    if (p.kind === 'plus') {
      ctx.fillStyle = rgba(CANDY.chocolate, 1 - k);
      ctx.font = `800 ${Math.round(u * 0.5)}px "Baloo 2", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(p.text ?? '+1', X(p.x), Y(p.y + k * 0.8));
    }
  }
}

/** The win: the machine pours out a shower of gumballs. */
function drawShower(ctx, s, m, k, Hs) {
  const { X, Y, u } = m;
  const sx = s.level.globe ? GLOBE.cx : s.machine.x;
  const sy = s.level.globe ? s.machine.y : s.machine.y + 1.8;
  for (let i = 0; i < 40; i++) {
    const tt = k - hash(i, 21) * 1.5;
    if (tt <= 0) continue;
    const vx = (hash(i, 22) - 0.5) * 8, vy = 4 + hash(i, 23) * 5;
    const x = sx + vx * tt, y = sy + vy * tt - 9 * tt * tt;
    const py = Y(y);
    if (py > Hs + u) continue;
    ball(ctx, X(x), py, u * 0.28, GUM[i % GUM.length], { line: 1 });
  }
  for (let i = 0; i < 10; i++) sparkle(ctx, X(hash(i, 31) * W), Y(s.topY + 2 - hash(i, 32) * 8), u * 0.3, k * 4 + i, [CANDY.lemon, CANDY.bubblegum, CANDY.mint][i % 3]);
}

/** A ladder made a chute: a glowing slide behind it, with arrows rolling down. */
function drawChute(ctx, s, l, m) {
  const { X, Y, u, t } = m;
  const yb = Y(segY(s.segs[l.bot], l.x)), yt = Y(segY(s.segs[l.top], l.x) + 0.2);
  const x = X(l.x);
  ctx.fillStyle = rgba(CANDY.lemon, 0.35);
  rrect(ctx, x - u * 0.55, yt, u * 1.1, yb - yt, u * 0.4);
  ctx.fill();
  ctx.strokeStyle = rgba(CANDY.tangerine, 0.9);
  ctx.lineWidth = Math.max(2, u * 0.08);
  ctx.lineCap = 'round';
  const n = Math.max(2, Math.floor((yb - yt) / (u * 0.7)));
  for (let i = 0; i < n; i++) {
    const k = ((i + t * 1.5) % n) / n;
    const y = yt + u * 0.3 + k * (yb - yt - u * 0.6);
    ctx.beginPath(); ctx.moveTo(x - u * 0.22, y - u * 0.12); ctx.lineTo(x, y + u * 0.08); ctx.lineTo(x + u * 0.22, y - u * 0.12); ctx.stroke();
  }
}
