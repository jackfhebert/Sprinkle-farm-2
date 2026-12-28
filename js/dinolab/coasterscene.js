// Dino Dash: drawing the roller coaster (coaster.js has the rules). Candy
// cane rails on wafer posts over the fair, the baby dino in a cookie cart,
// and a camera that pulls back as the cart speeds up. The cart turns round
// the loop; the picture stays the right way up.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as C from './coaster.js';
import { CANDY, SPRINKLES } from '../art/palette.js';
import { ball, outline, shade, mix, sparkle, hash, shadow, rrect } from '../art/kit.js';
import { drawWorldBack, drawBubble } from './worlds.js';

const TAU = Math.PI * 2;
/** The grass is this far under the lowest rails. */
const GROUND = -46;

/** The front of the cookie cart (the dino sits behind it), wheels on the rails at (0, 0). */
function cartBack(ctx) {
  ctx.beginPath(); rrect(ctx, -34, -40, 14, 30, 6);
  ctx.fillStyle = shade(CANDY.cookie, 0.15); ctx.fill(); outline(ctx, CANDY.cookie, 1.4);
}
function cartFront(ctx, spin) {
  ctx.beginPath(); rrect(ctx, -34, -32, 68, 24, 9);
  const g = ctx.createLinearGradient(-30, -32, 30, -8);
  g.addColorStop(0, mix(CANDY.cookie, '#ffffff', 0.3)); g.addColorStop(1, CANDY.cookie);
  ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.cookie, 1.6);
  // Icing along the top, and chocolate chips.
  ctx.beginPath(); rrect(ctx, -36, -36, 72, 8, 4); ctx.fillStyle = CANDY.strawberry; ctx.fill(); outline(ctx, CANDY.strawberry, 1.2);
  for (const [x, y] of [[-20, -19], [-4, -14], [10, -21], [24, -15]]) ball(ctx, x, y, 3, CANDY.chocolate, { glossy: false, line: 0 });
  for (const x of [-20, 20]) {
    ball(ctx, x, -7, 7.5, CANDY.cherry, { line: 1.4 });
    ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - Math.cos(spin) * 5, -7 - Math.sin(spin) * 5); ctx.lineTo(x + Math.cos(spin) * 5, -7 + Math.sin(spin) * 5); ctx.stroke();
  }
}

/** A checkpoint: a little flag by the track, green and waving once it's yours. */
function checkFlag(ctx, t, got) {
  const c = got ? CANDY.lime : CANDY.cream;
  ctx.fillStyle = CANDY.cookie; ctx.fillRect(-3, -92, 6, 92);
  ball(ctx, 0, -95, 5, got ? CANDY.gold : CANDY.cookie, { line: 1 });
  ctx.beginPath(); ctx.moveTo(3, -90);
  const w = got ? Math.sin(t * 7) * 4 : 0;
  ctx.quadraticCurveTo(24, -92 + w, 46, -74 + w); ctx.quadraticCurveTo(24, -64 - w, 3, -58); ctx.closePath();
  ctx.fillStyle = c; ctx.fill(); outline(ctx, c, 1.5);
}
/** A candy cannon pointing up at angle a: the back half, or the front that hides the cart. */
function cannon(ctx, a, front) {
  if (!front) { ctx.beginPath(); ctx.moveTo(-34, 14); ctx.lineTo(0, -34); ctx.lineTo(34, 14); ctx.closePath(); ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, 1.6); return; }
  ctx.save(); ctx.translate(0, -24); ctx.rotate(-a);
  ctx.beginPath(); rrect(ctx, -50, -34, 124, 68, 22);
  const g = ctx.createLinearGradient(0, -34, 0, 34);
  g.addColorStop(0, mix(CANDY.grape, '#ffffff', 0.35)); g.addColorStop(1, CANDY.grape);
  ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.grape, 1.8);
  for (const x of [-22, 14]) { ctx.fillStyle = CANDY.lemon; ctx.fillRect(x, -33, 11, 66); }
  ctx.beginPath(); rrect(ctx, 64, -40, 18, 80, 8); ctx.fillStyle = CANDY.strawberry; ctx.fill(); outline(ctx, CANDY.strawberry, 1.6);
  ctx.restore();
  ball(ctx, 0, 0, 17, CANDY.cherry);
}
/** The marshmallow a flight lands on. */
function landing(ctx) {
  ctx.beginPath(); rrect(ctx, -46, -3, 130, 30, 14);
  ctx.fillStyle = mix(CANDY.bubblegum, '#ffffff', 0.6); ctx.fill(); outline(ctx, CANDY.bubblegum, 1.6);
}

/** A coaster view: keeps its own camera. draw() returns { X, Y, k } to draw the bits that fly about. */
export function createCoasterView({ themes, drawRunner, drawSweet, flag }) {
  let on = null, ox = 0, oh = 0, zoom = 0, wide = 0, span = 1300, last = 0;
  return {
    reset() { on = null; },
    draw(ctx, s, W, H, now, pad) {
      const t = now / 1000, T = s.track;
      const look = C.lookAt(s), fast = Math.min(1, s.speed / 1000);
      // Ease into the loop's steady view (and out again), and in and out.
      if (on !== s) { on = s; ox = look.x - s.x; oh = look.h - s.h; zoom = fast; wide = 0; last = now; }
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
      const e = 1 - Math.exp(-dt * 6);
      ox += (look.x - s.x - ox) * e; oh += (look.h - s.h - oh) * e; zoom += (fast - zoom) * (1 - Math.exp(-dt * 1.6));
      // In a cannon you aim, it pulls back until you can see where to land.
      const aiming = s.wait?.aim ? s.wait.cannon : s.aimed;
      if (aiming) span = aiming.x1 - aiming.x0 + 430;
      wide += ((aiming ? 1 : 0) - wide) * (1 - Math.exp(-dt * 3));
      // (Clear of the gauges, on a wide screen.)
      const ax = Math.max(W * (0.36 - 0.08 * zoom), W > H ? Math.min(W * 0.42, 300) : 0);
      const near = Math.max(0.5, Math.min(1.25, H / 620, W / 760)) * (1.1 - 0.32 * zoom);
      const k = near + (Math.min(near, (W - ax) / span) - near) * wide;
      const cx = s.x + ox, ch = s.h + oh;
      const ay = pad.top + (H - pad.top - pad.bottom * 0.6) * 0.6;
      const X = (x) => ax + (x - cx) * k, Y = (h) => ay - (h - ch) * k;
      const ground = Y(GROUND);
      const th = themes[s.level.theme] ?? themes.fair;

      // Sky, the fair far behind, clouds and hills. (Far things move less, up and down too.)
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (th.stars) for (let i = 0; i < 40; i++) sparkle(ctx, hash(i, 21) * W, hash(i, 22) * H * 0.7, 2.5 + hash(i, 23) * 3, t * 2 + i * 1.7, CANDY.cream);
      const far = Math.min(H * 0.86 + (ch - T.low) * 0.12 * k, ground);
      drawWorldBack(ctx, th, { W, H, ground: far, k: k * 1.2, x: s.x, t, surf: 0 });
      for (let i = 0; i < (th.space ? 0 : 7); i++) {
        const px = ((hash(i, 3) * 1700 - s.x * 0.06 * k - t * 8) % 1700 + 1700) % 1700 - 200, py = H * (0.08 + hash(i, 9) * 0.45) + (ch - T.low) * 0.05 * k;
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (const [dx, dy, r] of [[0, 0, 22], [22, -8, 26], [46, 2, 20]]) { ctx.beginPath(); ctx.arc(px + dx * k, py + dy * k, r * k, 0, TAU); ctx.fill(); }
      }
      const step = 210 * k, off = s.x * 0.25 * k;
      for (let i = Math.floor(off / step) - 1; i < Math.floor((off + W) / step) + 3; i++) {
        const c = mix(th.hills[((i % th.hills.length) + th.hills.length) % th.hills.length], '#ffffff', 0.25);
        ctx.beginPath(); ctx.ellipse(i * step - off, far + 4, step * 0.75, (70 + hash(i, 5) * 60) * k, 0, Math.PI, 0); ctx.closePath();
        ctx.fillStyle = c; ctx.fill();
      }
      ctx.fillStyle = mix(th.grass, '#ffffff', 0.25); ctx.fillRect(0, far, W, Math.max(0, H - far));
      if (ground < H) {
        ctx.fillStyle = th.grass; ctx.fillRect(0, ground, W, 16 * k);
        ctx.fillStyle = th.soil; ctx.fillRect(0, ground + 16 * k, W, H - ground);
        for (let i = Math.floor((cx - ax / k) / 90) - 1; X(i * 90) < W + 20; i++) ball(ctx, X(i * 90 + hash(i, 6) * 60), ground + (34 + hash(i, 7) * 40) * k, 5 * k, SPRINKLES[((i % SPRINKLES.length) + SPRINKLES.length) % SPRINKLES.length], { glossy: false, line: 0 });
      }

      // The bit of track on screen.
      const seen = T.pts.filter((p) => X(p.x) > -60 && X(p.x) < W + 60);
      // Wafer posts under it (from the bottom of a loop, not its top).
      for (let i = Math.floor((cx - ax / k) / 170) - 1; X(i * 170) < W + 40; i++) {
        const x = i * 170;
        if (x < 0 || x > T.endX || C.holeAt(T, x)) continue;
        const y = Y(C.floorAt(T, x).h) + 5 * k, w = 9 * k;
        if (y > H) continue;
        ctx.fillStyle = shade(CANDY.cookie, 0.08); ctx.fillRect(X(x) - w / 2, y, w, Math.max(0, Math.min(ground, H) - y));
        ctx.fillStyle = mix(CANDY.cookie, '#ffffff', 0.4); ctx.fillRect(X(x) - w / 2, y, w * 0.3, Math.max(0, Math.min(ground, H) - y));
      }
      const line = (w, color, up = 0) => {
        if (seen.length < 2) return;
        ctx.beginPath();
        seen.forEach((p, i) => { const x = X(p.x - Math.sin(p.a) * up), y = Y(p.h + Math.cos(p.a) * up); if (i && !p.hole) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.lineWidth = w * k; ctx.strokeStyle = color; ctx.stroke();
      };
      ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
      line(14, shade(CANDY.cherry, 0.35), -6); line(10, CANDY.cherry, -6);
      // Candy cane stripes across, and a shine along the top.
      ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 5 * k; ctx.beginPath();
      for (const p of seen) {
        if (Math.floor(p.d / 30) === Math.floor((p.d - 6) / 30)) continue;
        const nx = -Math.sin(p.a), nh = Math.cos(p.a);
        ctx.moveTo(X(p.x + nx * -1.5), Y(p.h + nh * -1.5)); ctx.lineTo(X(p.x + nx * -10.5 + nh * 5), Y(p.h + nh * -10.5 - nx * 5));
      }
      ctx.stroke();
      line(2, mix(CANDY.cherry, '#ffffff', 0.6), -2);

      // Round lemon buffers where the track stops and starts at a gap.
      const onScreen = (x) => X(x) > -140 && X(x) < W + 140;
      const at = (x, h, draw) => { if (!onScreen(x)) return; ctx.save(); ctx.translate(X(x), Y(h)); ctx.scale(k * 1.15, k * 1.15); draw(); ctx.restore(); };
      for (const q of T.gaps) for (const [x, h] of [[q.x0, q.h0], [q.x1, q.h1]]) at(x, h, () => ball(ctx, 0, 6, 9, CANDY.lemon));
      for (const q of T.cannons) { for (let i = 0; i < (q.aim ? 3 : 1); i++) at(q.x1 + i * 150, q.h1, () => landing(ctx)); at(q.x0, q.h0, () => cannon(ctx, 0, false)); }
      // Fizzy strips: arrows of sherbet running along the rails.
      for (const r of T.strips) {
        const p = C.trackAt(T, r.d);
        for (let i = 0; i < 5; i++) at(p.x + i * 40, p.h, () => {
          ctx.globalAlpha = 0.5 + 0.5 * Math.max(0, Math.sin(t * 6 - i));
          ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(8, -5); ctx.lineTo(-10, 4); ctx.lineTo(-3, -5); ctx.closePath();
          ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, CANDY.sky, 1.2);
        });
      }
      T.flags.forEach((d, i) => { const p = C.trackAt(T, d); at(p.x, p.h, () => checkFlag(ctx, t, s.flags > i)); });

      const fx = X(s.level.length);
      if (fx > -100 && fx < W + 100) { ctx.save(); ctx.translate(fx, Y(C.floorAt(T, s.level.length).h)); ctx.scale(k, k); flag(ctx, 0, 0, t); ctx.restore(); }

      for (const c of s.candies) {
        const x = X(c.x);
        if (c.got || x < -40 || x > W + 40) continue;
        ctx.save(); ctx.translate(x, Y(c.h)); ctx.scale(k * 1.15, k * 1.15); drawSweet(ctx, 0, 0, t, c.gold, Math.floor(c.x / 7)); ctx.restore();
      }

      // The cart, its shadow on the rails when it hops, and the dino (arms up when it's flying down).
      if (s.air && !C.holeAt(T, s.x)) shadow(ctx, X(s.x), Y(C.floorAt(T, s.x).h), 30 * k, 6 * k, 0.2);
      ctx.save();
      ctx.translate(X(s.x), Y(s.h)); ctx.rotate(-(s.a + s.tilt)); ctx.scale(k * 1.15, k * 1.15);
      if (s.boostT > 0) for (let i = 0; i < 7; i++) {
        // Fizz fizzing out behind.
        const q = (t * 3 + i / 7) % 1;
        ball(ctx, -40 - q * 60, -16 + Math.sin(i * 2.4 + t * 9) * 12, 7 * (1 - q) + 1.5, [CANDY.sky, CANDY.cream, CANDY.lemon][i % 3], { glossy: false, line: 0 });
      }
      cartBack(ctx);
      drawRunner(ctx, -4, -12, 0.95, t, { air: true, happy: s.speed > 450 || s.air || s.phase === 'won', shadow: 0 });
      cartFront(ctx, s.x / 9);
      ctx.restore();
      if (s.bubble) { ctx.save(); ctx.translate(X(s.x), Y(s.h + 40)); ctx.scale(k * 1.9, k * 1.9); drawBubble(ctx, 0, 0, t); ctx.restore(); }
      // The cannon swings up as it counts down (in front, so the cart's inside).
      for (const q of T.cannons) {
        const up = Math.atan2(q.vy, q.vx), here = s.wait?.cannon === q;
        const turn = here && s.wait.aim ? C.aimAngle(s.wait.t) : null;
        at(q.x0, q.h0, () => cannon(ctx, turn != null ? turn : s.aimed === q ? s.aimAt : here ? up * Math.min(1, 1.6 * (1 - s.wait.t / C.COUNTDOWN)) : s.d >= q.d0 ? up : 0, true));
      }

      if (s.wait?.aim) {
        // The way it would fly, in dots (all of it, or just the start), and the angle.
        const q = s.wait.cannon, a = C.aimAngle(s.wait.t), vx = q.power * Math.cos(a), vy = q.power * Math.sin(a);
        const end = (q.x1 - q.x0 + 120) / vx * q.hint;
        for (let i = 2; i < 40; i++) {
          const u = i * 0.09 * T.slow ** 0.5, y = q.h0 + C.CART_MID + vy * u - (T.g * u * u) / 2;
          if (u > end || y < Math.min(q.h0, q.h1) - 60) break;
          ball(ctx, X(q.x0 + vx * u), Y(y), Math.max(3, 8 * k), '#ffffff', { glossy: false, line: 1 });
        }
        ctx.font = `800 ${Math.max(18, 30 * k)}px "Baloo 2", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 4; ctx.strokeStyle = CANDY.chocolate; ctx.fillStyle = CANDY.cream;
        const words = `${Math.round((a * 180) / Math.PI)}°`, wx = X(q.x0) - 16 * k, wy = Y(q.h0 + 175);
        ctx.strokeText(words, wx, wy); ctx.fillText(words, wx, wy);
      }

      // Wind when it's going fast (soft lines, streaming back).
      if (s.phase === 'run' && s.speed > 650) {
        ctx.strokeStyle = `rgba(255,255,255,${0.45 * Math.min(1, (s.speed - 650) / 250)})`; ctx.lineWidth = 2;
        for (let i = 0; i < 7; i++) {
          const x = W - ((hash(i, 41) * W + s.x * 1.3 * k) % (W + 160)), y = pad.top + hash(i, 42) * (H - pad.top - pad.bottom);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90 * k, y); ctx.stroke();
        }
      }
      return { X, Y, k, ground };
    },
  };
}
