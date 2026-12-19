// Popcorn Pinball: drawing. A tilted table seen from above, in a popcorn
// box: a buttery playfield with a caramel rail round it, red corn-pot
// bumpers with popcorn heaped on top, candy-cane flippers, bubblegum
// slingshots, lemon drop targets, and a lumpy popcorn ball. On Upside Down
// the table is drawn turned over (the ball falls up the screen).
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows. Everything is drawn in screen pixels: table
// units are mapped through X() and Y().
import * as R from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, sparkle, hash, shadow, gloss, tube, rrect } from '../art/kit.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** A lumpy popcorn ball (centre x, y, radius r in pixels). */
export function drawPopcornBall(ctx, x, y, r, t = 0) {
  shadow(ctx, x + r * 0.25, y + r * 0.8, r * 1.1, r * 0.45, 0.3);
  ball(ctx, x, y, r * 0.92, CANDY.vanilla, { glossy: false, line: Math.max(1, r * 0.08) });
  // puffy kernels round the edge and in the middle
  for (let i = 0; i < 7; i++) {
    const a = i * (TAU / 7) + 0.3;
    const k = 0.55 + hash(i, 7) * 0.2;
    ball(ctx, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.42 * k + r * 0.12, i % 3 ? '#ffffff' : CANDY.vanilla, { glossy: false, line: Math.max(0.8, r * 0.06) });
  }
  ball(ctx, x - r * 0.05, y - r * 0.05, r * 0.4, '#ffffff', { glossy: false, line: Math.max(0.8, r * 0.06) });
  // butter spots
  ctx.fillStyle = rgba(CANDY.lemon, 0.7);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 3) - 0.5) * r, y + (hash(i, 4) - 0.5) * r, r * 0.13, 0, TAU); ctx.fill(); }
  gloss(ctx, x - r * 0.25, y - r * 0.35, r * 0.5, 0.7);
  void t;
}

/** One popped kernel (for effects and the heap on a pot). */
export function kernel(ctx, x, y, r, a = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  for (let i = 0; i < 5; i++) { const aa = i * (TAU / 5); ctx.arc(Math.cos(aa) * r * 0.45, Math.sin(aa) * r * 0.45, r * 0.55, 0, TAU); }
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = shade(CANDY.vanilla, 0.35); ctx.lineWidth = Math.max(0.6, r * 0.15); ctx.stroke();
  ctx.fillStyle = CANDY.lemon; ctx.beginPath(); ctx.arc(r * 0.1, r * 0.15, r * 0.25, 0, TAU); ctx.fill();
  ctx.restore();
}

/** A red corn pot bumper with popcorn heaped on top (lit: just hit). */
export function drawCornPot(ctx, x, y, r, lit = 0, t = 0) {
  shadow(ctx, x + r * 0.2, y + r * 0.75, r * 1.15, r * 0.45, 0.28);
  if (lit > 0) {
    const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.8);
    g.addColorStop(0, rgba(CANDY.lemon, 0.7 * lit)); g.addColorStop(1, rgba(CANDY.lemon, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, TAU); ctx.fill();
  }
  const k = 1 + lit * 0.12;
  ball(ctx, x, y, r * k, lit > 0 ? CANDY.strawberry : CANDY.cherry, { line: Math.max(1.2, r * 0.08) });
  // white stripes like a popcorn box
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r * k * 0.97, 0, TAU); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * r * 0.5 - r * 0.11, y - r, r * 0.22, r * 2);
  ctx.restore();
  ball(ctx, x, y, r * 0.62 * k, CANDY.cream, { glossy: false, line: Math.max(1, r * 0.06) });
  for (let i = 0; i < 6; i++) {
    const a = i * (TAU / 6) + t * 0.2;
    kernel(ctx, x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3 - lit * r * 0.2, r * 0.22, a);
  }
  kernel(ctx, x, y - lit * r * 0.3, r * 0.26, t);
  gloss(ctx, x - r * 0.3, y - r * 0.45, r * 0.5, 0.6);
}

/** A popcorn bucket (for the farm card), fill 0..1. */
export function drawBucket(ctx, x, y, w, fill = 1, t = 0) {
  const h = w * 1.1;
  shadow(ctx, x, y + h * 0.5, w * 0.6, w * 0.15, 0.25);
  // popcorn spilling over the top
  for (let i = 0; i < 9 * fill; i++) kernel(ctx, x + (hash(i, 1) - 0.5) * w * 0.9, y - h * 0.5 - hash(i, 2) * w * 0.3 * fill, w * 0.13, hash(i, 3) * 6 + t);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y - h * 0.5); ctx.lineTo(x + w * 0.5, y - h * 0.5); ctx.lineTo(x + w * 0.38, y + h * 0.5); ctx.lineTo(x - w * 0.38, y + h * 0.5); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = CANDY.cherry;
  for (let i = -3; i <= 3; i += 2) ctx.fillRect(x + i * w * 0.1 - w * 0.05, y - h * 0.5, w * 0.1, h);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y - h * 0.5); ctx.lineTo(x + w * 0.5, y - h * 0.5); ctx.lineTo(x + w * 0.38, y + h * 0.5); ctx.lineTo(x - w * 0.38, y + h * 0.5); ctx.closePath();
  outline(ctx, CANDY.cherry, Math.max(1.2, w * 0.04));
}

/** A candy-cane flipper from the pivot (px, py) to the tip (tx, ty), in pixels. */
function flipper(ctx, px, py, tx, ty, r) {
  shadow(ctx, (px + tx) / 2 + r * 0.4, (py + ty) / 2 + r * 1.2, Math.hypot(tx - px, ty - py) * 0.55, r * 0.8, 0.25);
  const a = Math.atan2(ty - py, tx - px), len = Math.hypot(tx - px, ty - py);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(a);
  const r0 = r * 1.25, r1 = r * 0.75;
  ctx.beginPath();
  ctx.arc(0, 0, r0, Math.PI / 2, Math.PI * 1.5);
  ctx.lineTo(len, -r1);
  ctx.arc(len, 0, r1, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = CANDY.cherry;
  for (let i = -1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * r * 1.6, -r0); ctx.lineTo(i * r * 1.6 + r * 0.8, -r0); ctx.lineTo(i * r * 1.6 + r * 0.8 - r * 0.9, r0); ctx.lineTo(i * r * 1.6 - r * 0.9, r0); ctx.fill(); }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, r0, Math.PI / 2, Math.PI * 1.5);
  ctx.lineTo(len, -r1);
  ctx.arc(len, 0, r1, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  outline(ctx, CANDY.cherry, Math.max(1.2, r * 0.25));
  ball(ctx, 0, 0, r * 0.55, CANDY.gold, { glossy: false, line: Math.max(0.8, r * 0.12) });
  ctx.restore();
}

// ---- The scene ----------------------------------------------------------------------------------------------

export function createScene() {
  let fx = [];
  let shake = 0;
  let view = { u: 30, ox: 0, oy: 0, flip: false };
  const scene = {
    get view() { return view; },
    /** Is a screen point on the left half of the table? (for tapping the flippers) */
    leftHalf(px) { return px < view.ox + (R.PLAY_W / 2) * view.u; },
    reset() { fx = []; shake = 0; },
    onEvent(e, s) {
      const add = (o) => fx.push({ life: 1, max: 1, ...o });
      const say = (text, color, x, y, size = 1) => add({ kind: 'text', x, y, text, color, size, life: 1.1, max: 1.1 });
      const burst = (x, y, n, sp = 5) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4; const v = sp * (0.6 + Math.random() * 0.6); add({ kind: 'corn', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6, life: 0.9, max: 0.9 }); } };
      if (e.type === 'bump') { burst(e.x, e.y - 0.3, 5); say('Pop!', CANDY.cherry, e.x, e.y - 1); }
      if (e.type === 'sling') shake = Math.max(shake, 0.15);
      if (e.type === 'target') { burst(e.x + 0.4, e.y, 3, 3); say('+2', CANDY.gold, e.x + 0.9, e.y); }
      if (e.type === 'targets') say('All down! +8', CANDY.gold, 4.6, 9, 1.3);
      if (e.type === 'lane') say('+1', CANDY.gold, e.x, e.y + 0.8);
      if (e.type === 'lanes') { say('All three lanes! +6', CANDY.gold, 4.6, 2.6, 1.2); for (const l of s?.lanes ?? []) burst(l.x, l.y, 3, 3); }
      if (e.type === 'spin') say('Spin! +2', CANDY.blueberry, e.x, e.y + 0.8);
      if (e.type === 'drain') { say('Whoops! Try again', CANDY.grape, 4.6, 12, 1.2); shake = 0.3; }
      if (e.type === 'saved') say('Saved! Have another go', CANDY.lime, 4.6, 12, 1.2);
      if (e.type === 'more') say('Another ball!', CANDY.tangerine, 4.6, 2.4, 1.2);
      if (e.type === 'nudge') { say('Bump!', CANDY.tangerine, e.x, e.y - 0.8); shake = 0.25; }
      if (e.type === 'done') for (let i = 0; i < 30; i++) add({ kind: 'corn', x: 1 + Math.random() * 7.5, y: 4 + Math.random() * 6, vx: (Math.random() - 0.5) * 4, vy: -4 - Math.random() * 4, rot: Math.random() * 6, life: 1.6, max: 1.6 });
    },
    update(dt) {
      shake = Math.max(0, shake - dt);
      for (const p of fx) {
        p.life -= dt;
        if (p.kind === 'corn') { p.vy += 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 5; }
        if (p.kind === 'text') p.y -= dt * 0.8;
      }
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, Wpx, Hpx, now, pad = {}) {
      const t = now / 1000;
      const L = s.level;
      const top = pad.top ?? 0, bottom = pad.bottom ?? 0;
      const availH = Math.max(80, Hpx - top - bottom), availW = Wpx - 16;
      const u = Math.max(8, Math.min(availW / R.W, availH / (R.H + 0.6)));
      const ox = (Wpx - R.W * u) / 2 + (shake > 0 ? Math.sin(t * 60) * shake * 6 : 0);
      const oy = top + (availH - R.H * u) / 2;
      const flip = Boolean(L.flipView);
      view = { u, ox, oy, flip };
      const X = (x) => ox + x * u;
      const Y = (y) => (flip ? oy + (R.H - y) * u : oy + y * u);
      // The popcorn box round the table: red and white stripes.
      ctx.fillStyle = L.grav && L.grav < 8 ? CANDY.blackberry : CANDY.cream;
      ctx.fillRect(0, 0, Wpx, Hpx);
      if (L.grav && L.grav < 8) {
        for (let i = 0; i < 40; i++) sparkle(ctx, hash(i, 1) * Wpx, hash(i, 2) * Hpx, 3 + hash(i, 3) * 3, t * 2 + i, '#ffffff');
        ball(ctx, Wpx * 0.12, Hpx * 0.18, 30, CANDY.vanilla, { line: 1.2 });
      } else {
        ctx.fillStyle = rgba(CANDY.cherry, 0.85);
        const sw = 46;
        for (let x = -sw; x < Wpx + sw; x += sw * 2) ctx.fillRect(x + ((t * 6) % (sw * 2)), 0, sw, Hpx);
      }
      // The playfield: butter yellow, lighter at the top.
      ctx.save();
      tableShape(ctx, X, Y);
      const g = ctx.createLinearGradient(0, Y(0), 0, Y(R.H));
      g.addColorStop(0, mix(CANDY.vanilla, '#ffffff', 0.5)); g.addColorStop(1, mix(CANDY.lemon, CANDY.vanilla, 0.55));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.clip();
      // a few printed kernels on the playfield, and an arrow up the middle
      ctx.globalAlpha = 0.18;
      for (let i = 0; i < 26; i++) kernel(ctx, X(hash(i, 5) * R.PLAY_W), Y(2 + hash(i, 6) * 13), u * 0.25, i);
      ctx.globalAlpha = 1;
      ctx.restore();
      // the drain below the flippers
      ctx.fillStyle = rgba(CANDY.chocolate, 0.35);
      ctx.beginPath(); ctx.ellipse(X(R.PLAY_W / 2), Y(R.H - 0.2), u * 1.2, u * 0.35, 0, 0, TAU); ctx.fill();
      // Wind streaks.
      if (L.wind) {
        const dir = Math.sign(Math.sin(s.t * 0.7)) || 1;
        ctx.strokeStyle = rgba('#ffffff', 0.7); ctx.lineWidth = Math.max(1.5, u * 0.06); ctx.lineCap = 'round';
        for (let i = 0; i < 10; i++) {
          const yy = 2 + hash(i, 9) * 12;
          const xx = (((hash(i, 8) * R.PLAY_W + dir * t * 4) % R.PLAY_W) + R.PLAY_W) % R.PLAY_W;
          ctx.beginPath(); ctx.moveTo(X(xx), Y(yy)); ctx.lineTo(X(xx + dir * 0.9), Y(yy)); ctx.stroke();
        }
      }
      // Top lanes.
      for (const ln of s.lanes) {
        ctx.beginPath(); ctx.arc(X(ln.x), Y(ln.y), ln.r * u, 0, TAU);
        ctx.fillStyle = ln.on ? CANDY.lemon : rgba(CANDY.toffee, 0.25); ctx.fill();
        outline(ctx, ln.on ? CANDY.gold : CANDY.toffee, Math.max(1, u * 0.05));
        if (ln.on) sparkle(ctx, X(ln.x), Y(ln.y), u * 0.3, t * 4, '#ffffff');
      }
      // The spinner.
      if (s.spinner) {
        const sp = s.spinner;
        const k = Math.abs(Math.cos(t * 20 * sp.spin + 0.3));
        const cy = Y(sp.a[1]);
        ctx.fillStyle = rgba(CANDY.chocolate, 0.25);
        ctx.fillRect(X(sp.a[0]) - 2, cy - u * 0.2, (sp.b[0] - sp.a[0]) * u + 4, u * 0.4);
        rrect(ctx, X(sp.a[0]), cy - u * 0.16 * (sp.spin > 0 ? k : 1), (sp.b[0] - sp.a[0]) * u, Math.max(2, u * 0.32 * (sp.spin > 0 ? k : 1)), u * 0.1);
        ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, CANDY.blueberry, Math.max(1, u * 0.05));
      }
      // Walls: a caramel rail.
      for (const gseg of s.segs) {
        if (gseg.plunger) continue;
        tube(ctx, () => { ctx.beginPath(); ctx.moveTo(X(gseg.a[0]), Y(gseg.a[1])); ctx.lineTo(X(gseg.b[0]), Y(gseg.b[1])); }, gseg.sling ? CANDY.bubblegum : CANDY.toffee, Math.max(4, u * (gseg.sling ? 0.22 : 0.26)));
      }
      // Slingshots: filled bubblegum triangles with a white rubber band.
      for (const gseg of s.segs) {
        if (!gseg.sling) continue;
        const mid = [(gseg.a[0] + gseg.b[0]) / 2, (gseg.a[1] + gseg.b[1]) / 2];
        const back = [gseg.side > 0 ? 0.85 : R.PLAY_W - 0.85, 12.1];
        ctx.beginPath(); ctx.moveTo(X(gseg.a[0]), Y(gseg.a[1])); ctx.lineTo(X(back[0]), Y(back[1])); ctx.lineTo(X(gseg.b[0]), Y(gseg.b[1])); ctx.closePath();
        ctx.fillStyle = CANDY.bubblegum; ctx.fill(); outline(ctx, CANDY.bubblegum, Math.max(1.2, u * 0.06));
        tube(ctx, () => { ctx.beginPath(); ctx.moveTo(X(gseg.a[0]), Y(gseg.a[1])); ctx.lineTo(X(gseg.b[0]), Y(gseg.b[1])); }, '#ffffff', Math.max(2, u * 0.12));
        sparkle(ctx, X(mid[0]) - u * 0.2, Y(mid[1]), u * 0.18, t * 3, '#ffffff');
      }
      // Drop targets.
      for (const tg of s.targets) {
        const x0 = X(tg.x + 0.05), y0 = Math.min(Y(tg.y), Y(tg.y + tg.h)), hh = tg.h * u;
        rrect(ctx, x0, y0 + 1, tg.down ? u * 0.08 : u * 0.24, hh - 2, u * 0.06);
        ctx.fillStyle = tg.down ? rgba(CANDY.toffee, 0.5) : CANDY.lemon; ctx.fill();
        if (!tg.down) outline(ctx, CANDY.gold, Math.max(1, u * 0.05));
      }
      // Posts, pots.
      for (const p of s.posts) ball(ctx, X(p.x), Y(p.y), p.r * u, CANDY.gold, { line: Math.max(1, u * 0.05) });
      for (const p of s.pots) drawCornPot(ctx, X(p.x), Y(p.y), p.r * u, p.lit / 0.25, t);
      // The plunger: a candy spring, squashed as you pull it back.
      const px = X((R.LANE_X + R.W) / 2), py0 = Y(R.REST_Y + R.BALL_R);
      const pullPx = s.pull * u * 0.8 * (flip ? -1 : 1);
      const coils = 6, ph = (R.H + 0.6 - R.REST_Y - R.BALL_R) * u * (flip ? -1 : 1);
      ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = Math.max(2, u * 0.08); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= coils * 8; i++) { const k = i / (coils * 8); ctx.lineTo(px + Math.sin(k * coils * TAU) * u * 0.22, py0 + pullPx + k * (ph - pullPx)); }
      ctx.stroke();
      rrect(ctx, px - u * 0.3, Math.min(py0 + pullPx, py0 + pullPx + (flip ? u * 0.18 : -u * 0.18)) + (flip ? 0 : 0), u * 0.6, u * 0.18, u * 0.06);
      ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, Math.max(1, u * 0.05));
      // Flippers.
      for (const f of s.flips) {
        const [tx, ty] = R.flipTip(f);
        flipper(ctx, X(f.px), Y(f.py), X(tx), Y(ty), R.FLIP_R * u);
      }
      // Balls.
      for (const b of s.balls) drawPopcornBall(ctx, X(b.x), Y(b.y), b.r * u, t);
      // Effects.
      for (const p of fx) {
        const k = 1 - p.life / p.max;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (p.life / p.max) * 2);
        if (p.kind === 'corn') kernel(ctx, X(p.x), Y(p.y), u * 0.18, p.rot);
        else if (p.kind === 'text') {
          ctx.font = `800 ${Math.round(u * 0.6 * p.size)}px "Baloo 2", system-ui, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineWidth = Math.max(3, u * 0.14); ctx.strokeStyle = CANDY.chocolate; ctx.lineJoin = 'round';
          ctx.strokeText(p.text, X(p.x), Y(p.y));
          ctx.fillStyle = p.color; ctx.fillText(p.text, X(p.x), Y(p.y));
        }
        void k;
        ctx.restore();
      }
      // The "pull to launch" arrow while a ball waits on the plunger.
      if (R.ready(s) && s.phase === 'play') {
        const bob = Math.sin(t * 6) * u * 0.15;
        ctx.fillStyle = CANDY.cherry;
        const ay = Y(R.REST_Y - 1.6) + bob * (flip ? -1 : 1);
        const dir = flip ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(px, ay + dir * u * 0.5); ctx.lineTo(px - u * 0.3, ay); ctx.lineTo(px + u * 0.3, ay); ctx.closePath(); ctx.fill();
        outline(ctx, CANDY.cherry, Math.max(1, u * 0.05));
      }
      void EARTH; void SPRINKLES; void oval;
    },
  };
  return scene;
}

/** The table's outline (for the playfield fill). */
function tableShape(path, X, Y) {
  path.beginPath();
  const pts = [[0, R.H + 0.6], [0, 2.2]];
  for (let i = 0; i <= 8; i++) { const a = Math.PI + (Math.PI / 2) * (i / 8); pts.push([2.2 + 2.2 * Math.cos(a), 2.2 + 2.2 * Math.sin(a)]); }
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * (i / 8); pts.push([7.8 + 2.2 * Math.cos(a), 2.2 + 2.2 * Math.sin(a)]); }
  pts.push([R.W, R.H + 0.6]);
  path.moveTo(X(pts[0][0]), Y(pts[0][1]));
  for (const [x, y] of pts.slice(1)) path.lineTo(X(x), Y(y));
  path.closePath();
}
