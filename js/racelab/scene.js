// Fair Race: the drawing. A fairground seen from above: a caramel road with
// candy-cane kerbs, striped tents and balloons on the grass, sprinkle pads,
// prize boxes, syrup, gumdrops and jelly ramps; little candy karts driven
// by friendly animals. The camera follows your kart; a mini map shows the
// whole track.
import * as R from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, oval, shade, mix, rrect, shadow, sparkle, hash } from '../art/kit.js';
import { eyes } from '../art/disasters.js';

const TAU = Math.PI * 2;
export const KART_COLOURS = { pink: CANDY.strawberry, mint: CANDY.mint, lemon: CANDY.lemon, blue: CANDY.blueberry, grape: CANDY.grape };
const FUR = { bear: CANDY.caramel, bunny: CANDY.cream, frog: CANDY.lime, pig: CANDY.bubblegum, cat: CANDY.tangerine };

/** A driver's head: a round face with ears, seen from a little above. */
function drawDriver(ctx, x, y, u, animal, t) {
  const fur = FUR[animal] ?? CANDY.caramel;
  if (animal === 'bunny') {
    oval(ctx, x - u * 0.3, y - u * 0.75, u * 0.17, u * 0.42, fur, { rot: -0.2 });
    oval(ctx, x + u * 0.3, y - u * 0.75, u * 0.17, u * 0.42, fur, { rot: 0.2 });
    oval(ctx, x - u * 0.3, y - u * 0.75, u * 0.08, u * 0.28, CANDY.bubblegum, { rot: -0.2, line: false });
    oval(ctx, x + u * 0.3, y - u * 0.75, u * 0.08, u * 0.28, CANDY.bubblegum, { rot: 0.2, line: false });
  } else if (animal === 'cat') {
    for (const sx of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.strokeStyle = shade(fur, -0.3);
      ctx.lineWidth = Math.max(1, u * 0.06);
      ctx.beginPath();
      ctx.moveTo(x + sx * u * 0.48, y - u * 0.15);
      ctx.lineTo(x + sx * u * 0.38, y - u * 0.7);
      ctx.lineTo(x + sx * u * 0.08, y - u * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (animal === 'frog') {
    ball(ctx, x - u * 0.3, y - u * 0.42, u * 0.24, fur);
    ball(ctx, x + u * 0.3, y - u * 0.42, u * 0.24, fur);
  } else {
    const ear = animal === 'pig' ? shade(fur, -0.1) : fur;
    ball(ctx, x - u * 0.4, y - u * 0.38, u * 0.2, ear);
    ball(ctx, x + u * 0.4, y - u * 0.38, u * 0.2, ear);
  }
  ball(ctx, x, y, u * 0.52, fur, { glossy: true });
  if (animal === 'pig') oval(ctx, x, y + u * 0.16, u * 0.2, u * 0.13, shade(fur, -0.12));
  else if (animal !== 'frog') oval(ctx, x, y + u * 0.18, u * 0.2, u * 0.13, CANDY.cream, { line: false });
  if (animal === 'frog') eyes(ctx, x, y - u * 0.42, u * 0.6, u * 0.11, t);
  else eyes(ctx, x, y - u * 0.06, u * 0.36, u * 0.1, t);
  ctx.fillStyle = shade(fur, -0.55);
  ctx.beginPath();
  ctx.arc(x, y + (animal === 'pig' ? u * 0.16 : u * 0.12), u * 0.05, 0, TAU);
  ctx.fill();
}

/** A little candy kart, pointing along a (radians), with its driver. u is about the kart's half-width. */
export function drawKart(ctx, x, y, u, a, colour, animal, t, { air = 0, spin = 0, boost = 0 } = {}) {
  const c = KART_COLOURS[colour] ?? CANDY.strawberry;
  const lift = air > 0 ? Math.sin((1 - air / R.AIR_S) * Math.PI) : 0;
  const k = 1 + lift * 0.25;
  shadow(ctx, x + u * 0.3 + lift * u * 0.8, y + u * 0.5 + lift * u * 1.2, u * 1.35, u * 0.9, 0.2);
  ctx.save();
  ctx.translate(x, y - lift * u * 0.6);
  ctx.scale(k, k);
  ctx.rotate(a + spin);
  // Boost puff.
  if (boost > 0) {
    for (let i = 0; i < 3; i++) {
      const f = (t * 6 + i / 3) % 1;
      ctx.globalAlpha = (1 - f) * 0.7;
      ball(ctx, -u * (1.5 + f * 1.4), (i - 1) * u * 0.35, u * (0.3 + f * 0.25), [CANDY.strawberry, CANDY.lemon, CANDY.mint][i], { line: false });
    }
    ctx.globalAlpha = 1;
  }
  // Wheels.
  for (const [wx, wy] of [[-0.7, -0.78], [-0.7, 0.78], [0.72, -0.72], [0.72, 0.72]]) {
    rrect(ctx, wx * u - u * 0.3, wy * u - u * 0.2, u * 0.6, u * 0.4, u * 0.14);
    ctx.fillStyle = CANDY.licorice;
    ctx.fill();
  }
  // Body: a rounded candy shell with a stripe.
  rrect(ctx, -u * 1.15, -u * 0.68, u * 2.3, u * 1.36, u * 0.5);
  ctx.fillStyle = c;
  ctx.fill();
  ctx.strokeStyle = shade(c, -0.32);
  ctx.lineWidth = Math.max(1, u * 0.1);
  ctx.stroke();
  rrect(ctx, -u * 1.0, -u * 0.18, u * 2.05, u * 0.36, u * 0.18);
  ctx.fillStyle = CANDY.cream;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Nose bumper.
  ball(ctx, u * 1.1, 0, u * 0.3, shade(c, 0.25), { glossy: true });
  ctx.restore();
  // The driver stays upright.
  drawDriver(ctx, x, y - lift * u * 0.6 - u * 0.15 * k, u * 0.72 * k, animal, t);
}

function drawBox(ctx, x, y, u, t, i) {
  const bob = Math.sin(t * 3 + i) * u * 0.12;
  shadow(ctx, x + u * 0.2, y + u * 0.8, u * 0.8, u * 0.3, 0.18);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(t * 1.5 + i) * 0.18);
  const c = [CANDY.grape, CANDY.sky, CANDY.tangerine][i % 3];
  rrect(ctx, -u * 0.75, -u * 0.75, u * 1.5, u * 1.5, u * 0.28);
  ctx.fillStyle = c;
  ctx.fill();
  ctx.strokeStyle = shade(c, -0.32);
  ctx.lineWidth = Math.max(1, u * 0.1);
  ctx.stroke();
  ctx.fillStyle = CANDY.cream;
  ctx.fillRect(-u * 0.12, -u * 0.75, u * 0.24, u * 1.5);
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${Math.round(u * 1.05)}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = shade(c, -0.4);
  ctx.lineWidth = u * 0.14;
  ctx.strokeText('?', 0, u * 0.06);
  ctx.fillText('?', 0, u * 0.06);
  ctx.restore();
}

function drawPad(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.a);
  rrect(ctx, -34, -24, 68, 48, 14);
  ctx.fillStyle = shade(CANDY.mint, -0.15);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const on = (Math.floor(t * 6) % 3) === i;
    ctx.strokeStyle = on ? '#fff' : CANDY.cream;
    ctx.globalAlpha = on ? 1 : 0.6;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18 + i * 14, -12);
    ctx.lineTo(-8 + i * 14, 0);
    ctx.lineTo(-18 + i * 14, 12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPuddle(ctx, p) {
  const r = p.r;
  oval(ctx, p.x, p.y, r * 1.1, r * 0.85, CANDY.toffee, { glossy: false, line: false });
  oval(ctx, p.x, p.y, r, r * 0.75, shade(CANDY.toffee, -0.1), { glossy: false });
  oval(ctx, p.x - r * 0.35, p.y - r * 0.3, r * 0.34, r * 0.08, 'rgba(255,255,255,0.45)', { glossy: false, line: false, rot: -0.35 });
}

function drawBumper(ctx, b, i) {
  const c = [CANDY.cherry, CANDY.lime, CANDY.grape, CANDY.tangerine][i % 4];
  shadow(ctx, b.x + 6, b.y + 10, b.r, b.r * 0.4, 0.2);
  ball(ctx, b.x, b.y, b.r, c, { glossy: true });
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let k = 0; k < 7; k++) {
    const a = hash(i, k) * TAU, d = hash(k, i) * b.r * 0.7;
    ctx.fillRect(b.x + Math.cos(a) * d - 1.5, b.y + Math.sin(a) * d - 1.5, 3, 3);
  }
}

function drawJump(ctx, j, half) {
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.rotate(j.a);
  rrect(ctx, -22, -half, 44, half * 2, 10);
  ctx.fillStyle = CANDY.grape;
  ctx.fill();
  ctx.strokeStyle = shade(CANDY.grape, -0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let y = -half + 8; y < half - 8; y += 22) ctx.fillRect(-14, y, 28, 9);
  ctx.restore();
}

function drawTent(ctx, x, y, u, c) {
  shadow(ctx, x + u * 0.3, y + u * 0.4, u * 1.1, u * 0.5, 0.2);
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? CANDY.cream : c;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, u, (i / 8) * TAU, ((i + 1) / 8) * TAU);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = shade(c, -0.3);
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.beginPath();
  ctx.arc(0, 0, u, 0, TAU);
  ctx.stroke();
  ball(ctx, 0, 0, u * 0.14, CANDY.gold, { glossy: true });
  ctx.restore();
}

/** Things on the grass (tents, balloons, lamps), placed once per track, away from the road. */
function scenery(s) {
  const tr = s.track;
  if (tr.scenery) return tr.scenery;
  const out = [];
  const { minX, minY, maxX, maxY } = tr.box;
  let n = 0;
  for (let x = minX - 500; x < maxX + 500; x += 150) {
    for (let y = minY - 500; y < maxY + 500; y += 150) {
      n++;
      const px = x + (hash(n, 1) - 0.5) * 120, py = y + (hash(n, 2) - 0.5) * 120;
      let d = Infinity;
      for (let i = 0; i < tr.N; i += 3) d = Math.min(d, Math.hypot(tr.pts[i].x - px, tr.pts[i].y - py));
      if (s.bridge) d = Math.min(d, Math.hypot((s.bridge.a.x + s.bridge.b.x) / 2 - px, (s.bridge.a.y + s.bridge.b.y) / 2 - py) - 120);
      if (d < tr.half + 70) continue;
      const r = hash(n, 3);
      out.push({ x: px, y: py, kind: r < 0.18 ? 'tent' : r < 0.32 ? 'balloon' : r < 0.42 ? 'lamp' : 'flower', c: [CANDY.strawberry, CANDY.sky, CANDY.lemon, CANDY.grape, CANDY.mint][n % 5], n });
    }
  }
  // Lamps along the road for the night race.
  for (let i = 0; i < tr.N; i += 22) {
    const p = tr.pts[i];
    const side = i % 44 ? 1 : -1;
    out.push({ x: p.x - Math.sin(p.a) * side * (tr.half + 26), y: p.y + Math.cos(p.a) * side * (tr.half + 26), kind: 'lamp', c: CANDY.gold, n: i });
  }
  tr.scenery = out;
  return out;
}

export function createScene() {
  let t = 0;
  let view = { k: 1, cx: 0, cy: 0, W: 0, H: 0 };
  let cam = null;
  let pops = [];
  return {
    reset() { cam = null; pops = []; },
    update(dt) {
      t += dt;
      for (const p of pops) p.t += dt;
      pops = pops.filter((p) => p.t < 0.9);
    },
    onEvent(e, s) {
      if (['boost', 'item', 'bonk', 'boing', 'jump', 'splash'].includes(e.type)) pops.push({ x: s.me.x, y: s.me.y, t: 0, type: e.type });
    },
    /** A screen point on the fairground. */
    toField(x, y) {
      return { x: (x - view.W / 2) / view.k + view.cx, y: (y - view.H / 2) / view.k + view.cy };
    },
    draw(ctx, s, W, H, _now, pad = { top: 84, bottom: 24 }) {
      const night = !!s.level.night;
      const tr = s.track, half = tr.half;
      const me = s.me;
      // Camera: on your kart, looking a little ahead.
      const k = Math.max(0.62, Math.min(1.2, Math.min(W, H - pad.top) / 560));
      const want = { x: me.x + me.vx * 0.35, y: me.y + me.vy * 0.35 };
      if (!cam) cam = { ...want };
      cam.x += (want.x - cam.x) * 0.12;
      cam.y += (want.y - cam.y) * 0.12;
      const cy = cam.y - (pad.top - pad.bottom) / 2 / k;
      view = { k, cx: cam.x, cy, W, H };

      ctx.fillStyle = night ? shade(EARTH.grassDark, -0.45) : EARTH.grass;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(k, k);
      ctx.translate(-cam.x, -cy);
      const vx0 = cam.x - W / 2 / k - 200, vx1 = cam.x + W / 2 / k + 200, vy0 = cy - H / 2 / k - 200, vy1 = cy + H / 2 / k + 200;
      const seen = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;

      // Grass speckles.
      ctx.fillStyle = EARTH.grassLight;
      for (let gx = Math.floor(vx0 / 90) * 90; gx < vx1; gx += 90) {
        for (let gy = Math.floor(vy0 / 90) * 90; gy < vy1; gy += 90) {
          const h = hash(gx, gy);
          ctx.fillRect(gx + h * 60, gy + hash(gy, gx) * 60, 10, 4);
        }
      }
      // The chocolate stream under the shortcut bridge.
      if (s.bridge) {
        const b = s.bridge, mx = (b.a.x + b.b.x) / 2, my = (b.a.y + b.b.y) / 2;
        const ang = Math.atan2(b.b.y - b.a.y, b.b.x - b.a.x);
        const len = Math.hypot(b.b.x - b.a.x, b.b.y - b.a.y);
        oval(ctx, mx, my, len * 0.34, b.w * 1.7, CANDY.chocolate, { rot: ang });
        oval(ctx, mx - 20, my - 14, len * 0.2, b.w * 0.5, shade(CANDY.chocolate, 0.15), { rot: ang, line: false });
      }
      // The road: kerb, stripes, road, centre dashes.
      const path = () => {
        ctx.beginPath();
        tr.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
      };
      ctx.lineJoin = 'round';
      ctx.lineCap = 'butt';
      path();
      ctx.strokeStyle = 'rgba(60,40,20,0.12)';
      ctx.lineWidth = half * 2 + 30;
      ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = half * 2 + 22;
      ctx.stroke();
      ctx.setLineDash([28, 28]);
      ctx.strokeStyle = CANDY.cherry;
      ctx.stroke();
      ctx.setLineDash([]);
      const roadC = s.level.ice ? mix(CANDY.sky, '#ffffff', 0.55) : CANDY.peanut;
      ctx.strokeStyle = roadC;
      ctx.lineWidth = half * 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 4;
      ctx.setLineDash([24, 30]);
      ctx.stroke();
      ctx.setLineDash([]);
      // The wafer bridge.
      if (s.bridge) {
        const b = s.bridge, ang = Math.atan2(b.b.y - b.a.y, b.b.x - b.a.x), len = Math.hypot(b.b.x - b.a.x, b.b.y - b.a.y);
        ctx.save();
        ctx.translate(b.a.x, b.a.y);
        ctx.rotate(ang);
        rrect(ctx, 0, -b.w / 2, len, b.w, 10);
        ctx.fillStyle = CANDY.cookie;
        ctx.fill();
        ctx.strokeStyle = shade(CANDY.cookie, -0.3);
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = shade(CANDY.cookie, -0.15);
        ctx.lineWidth = 2;
        for (let x = 16; x < len; x += 22) { ctx.beginPath(); ctx.moveTo(x, -b.w / 2 + 4); ctx.lineTo(x, b.w / 2 - 4); ctx.stroke(); }
        ctx.restore();
      }
      // Start line: a chequered strip.
      {
        const p = tr.pts[0];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        const sq = 12;
        for (let yy = -half; yy < half; yy += sq) {
          for (let xx = 0; xx < 2; xx++) {
            ctx.fillStyle = (Math.round((yy + half) / sq) + xx) % 2 ? CANDY.licorice : '#fff';
            ctx.fillRect(-sq + xx * sq, yy, sq, Math.min(sq, half - yy));
          }
        }
        ctx.restore();
      }
      // Things on the road.
      for (const p of s.pads) if (seen(p.x, p.y)) drawPad(ctx, p, t);
      for (const j of s.jumps) if (seen(j.x, j.y)) drawJump(ctx, j, half);
      for (const p of s.puddles) if (seen(p.x, p.y)) drawPuddle(ctx, p);
      s.boxes.forEach((b, i) => { if (b.back <= 0 && seen(b.x, b.y)) drawBox(ctx, b.x, b.y, 16, t, i); });
      s.bumpers.forEach((b, i) => { if (seen(b.x, b.y)) drawBumper(ctx, b, i); });

      // Things on the grass.
      for (const o of scenery(s)) {
        if (!seen(o.x, o.y)) continue;
        if (o.kind === 'tent') drawTent(ctx, o.x, o.y, 48, o.c);
        else if (o.kind === 'balloon') {
          const bob = Math.sin(t * 2 + o.n) * 5;
          ctx.strokeStyle = 'rgba(80,50,40,0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(o.x, o.y + 30); ctx.lineTo(o.x, o.y + bob); ctx.stroke();
          shadow(ctx, o.x + 12, o.y + 32, 10, 4, 0.15);
          oval(ctx, o.x, o.y + bob - 8, 16, 19, o.c, { glossy: true });
        } else if (o.kind === 'lamp') {
          shadow(ctx, o.x + 4, o.y + 6, 9, 4, 0.2);
          ball(ctx, o.x, o.y, 8, night ? CANDY.lemon : CANDY.cream, { glossy: true });
        } else {
          for (let i = 0; i < 5; i++) ball(ctx, o.x + Math.cos(i * 1.26) * 7, o.y + Math.sin(i * 1.26) * 7, 5, o.c, { line: false });
          ball(ctx, o.x, o.y, 4, CANDY.lemon, { line: false });
        }
      }

      // Gumballs and karts (back to front, so nearer karts sit on top).
      for (const g of s.shots) {
        shadow(ctx, g.x + 4, g.y + 8, 9, 3, 0.2);
        ball(ctx, g.x, g.y, 10, CANDY.cherry, { glossy: true });
      }
      const karts = [...s.karts].sort((a, b) => a.y - b.y);
      for (const kt of karts) {
        drawKart(ctx, kt.x, kt.y, R.KART_R * 1.2, kt.a, kt.colour, kt.animal, t + kt.id, { air: kt.air, spin: kt.spinA, boost: kt.boost });
      }
      // "You" marker.
      {
        const y = me.y - 46 + Math.sin(t * 4) * 3;
        ctx.fillStyle = CANDY.strawberry;
        ctx.beginPath();
        ctx.moveTo(me.x - 8, y);
        ctx.lineTo(me.x + 8, y);
        ctx.lineTo(me.x, y + 10);
        ctx.closePath();
        ctx.fill();
      }
      // Little pops where things happen.
      for (const p of pops) {
        const f = p.t / 0.9;
        ctx.globalAlpha = 1 - f;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + f;
          sparkle(ctx, p.x + Math.cos(a) * (20 + f * 40), p.y + Math.sin(a) * (20 + f * 40), 7, t, [CANDY.lemon, CANDY.strawberry, CANDY.mint][i % 3]);
        }
        ctx.globalAlpha = 1;
      }

      // Night: dark all round, with your headlights and the fair lamps aglow.
      if (night) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const o of scenery(s)) {
          if (o.kind !== 'lamp' || !seen(o.x, o.y)) continue;
          const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, 90);
          g.addColorStop(0, 'rgba(255,216,74,0.35)');
          g.addColorStop(1, 'rgba(255,216,74,0)');
          ctx.fillStyle = g;
          ctx.fillRect(o.x - 90, o.y - 90, 180, 180);
        }
        ctx.restore();
      }
      ctx.restore();
      if (night) {
        const sx = (me.x - cam.x) * k + W / 2, sy = (me.y - cy) * k + H / 2;
        const g = ctx.createRadialGradient(sx, sy, 60 * k, sx, sy, 380 * k);
        g.addColorStop(0, 'rgba(20,10,40,0)');
        g.addColorStop(1, 'rgba(20,10,40,0.6)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      // The mini map (bottom left).
      {
        const { minX, minY, maxX, maxY } = tr.box;
        const size = Math.min(150, W * 0.3);
        const mk = size / Math.max(maxX - minX, maxY - minY);
        const mw = (maxX - minX) * mk, mh = (maxY - minY) * mk;
        const ox = 12, oy = H - pad.bottom - mh - 64;
        ctx.save();
        ctx.globalAlpha = 0.9;
        rrect(ctx, ox - 8, oy - 8, mw + 16, mh + 16, 14);
        ctx.fillStyle = 'rgba(255,248,236,0.85)';
        ctx.fill();
        ctx.beginPath();
        tr.pts.forEach((p, i) => { const x = ox + (p.x - minX) * mk, y = oy + (p.y - minY) * mk; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.closePath();
        ctx.strokeStyle = CANDY.caramel;
        ctx.lineWidth = 5;
        ctx.stroke();
        if (s.bridge) {
          ctx.beginPath();
          ctx.moveTo(ox + (s.bridge.a.x - minX) * mk, oy + (s.bridge.a.y - minY) * mk);
          ctx.lineTo(ox + (s.bridge.b.x - minX) * mk, oy + (s.bridge.b.y - minY) * mk);
          ctx.strokeStyle = CANDY.cookie;
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        for (const kt of s.karts) {
          ball(ctx, ox + (kt.x - minX) * mk, oy + (kt.y - minY) * mk, kt.me ? 6 : 4.5, KART_COLOURS[kt.colour], { line: kt.me });
        }
        ctx.restore();
      }

      // The countdown.
      if (s.phase === 'count' || (s.phase === 'play' && s.t < R.COUNT_S + 0.8)) {
        const word = s.phase === 'count' ? String(Math.ceil(s.count)) : 'GO!';
        const f = s.phase === 'count' ? s.count % 1 : 1 - (s.t - R.COUNT_S) / 0.8;
        ctx.save();
        ctx.font = `800 ${Math.round(Math.min(W, H) * 0.2)}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = Math.max(0, Math.min(1, f * 1.5));
        ctx.lineWidth = 10;
        ctx.strokeStyle = CANDY.chocolate;
        ctx.strokeText(word, W / 2, H * 0.42);
        ctx.fillStyle = word === 'GO!' ? CANDY.lime : CANDY.lemon;
        ctx.fillText(word, W / 2, H * 0.42);
        ctx.restore();
      }
    },
  };
}
