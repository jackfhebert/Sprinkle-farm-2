// Mouse Maze: drawing. A kitchen cupboard seen from above: cookie walls
// with chocolate chips, a cream floor dotted with sprinkle crumbs, cheese
// wheels, a wicker basket for the kittens, mouse holes and one-way door
// arrows. The mouse and kittens slide smoothly from cell to cell.
// Kittens look sleepy (they only want a cuddle); with the cheese they go
// dizzy (swirly eyes, little stars) and can be booped home.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import { CANDY, EARTH } from '../art/palette.js';
import { ball, oval, outline, shade, shadow, sparkle, rrect, hash } from '../art/kit.js';
import { eyes, smile } from '../art/disasters.js';
import { posOf, doorOpen, doorSwapIn } from './round.js';

const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const FUR = [CANDY.tangerine, EARTH.stone, CANDY.peanut, CANDY.grape];
const ANGLE = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

/** Where the w x h maze sits on a W x H screen (cells are u px). */
export function fit(W, H, w, h, pad = {}) {
  const top = pad.top ?? 0, bottom = pad.bottom ?? 0, side = pad.side ?? 0;
  const aw = Math.max(40, W - side * 2), ah = Math.max(40, H - top - bottom);
  const u = Math.max(4, Math.floor(Math.min(aw / (w + 0.5), ah / (h + 0.3))));
  return { u, ox: Math.round((W - w * u) / 2), oy: Math.round(top + (ah - h * u) / 2) };
}

/** The mouse, seen from above, at (x, y), facing angle a. */
export function drawMouse(ctx, x, y, u, a, t, opts = {}) {
  shadow(ctx, x + u * 0.04, y + u * 0.08, u * 0.34, u * 0.22, 0.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const wig = Math.sin(t * 18) * (opts.moving ? 0.25 : 0.06);
  // Tail.
  ctx.strokeStyle = CANDY.strawberry;
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-u * 0.25, 0);
  ctx.quadraticCurveTo(-u * 0.45, u * 0.2 * Math.sin(t * 6), -u * 0.5, u * (0.1 + wig * 0.3));
  ctx.stroke();
  // Body and head.
  oval(ctx, -u * 0.04, 0, u * 0.27, u * 0.2, EARTH.stone, { line: 1.2 });
  ball(ctx, u * 0.2, 0, u * 0.15, EARTH.stone, { line: 1.2 });
  for (const s of [-1, 1]) ball(ctx, u * 0.13, s * u * 0.15, u * 0.09, CANDY.bubblegum, { line: 1, glossy: false });
  ball(ctx, u * 0.35, 0, u * 0.04, CANDY.strawberry, { line: 0.6, glossy: false });
  ctx.fillStyle = CANDY.licorice;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(u * 0.25, s * u * 0.06, u * 0.025, 0, TAU); ctx.fill(); }
  // Whiskers.
  ctx.strokeStyle = rgba(CANDY.licorice, 0.5);
  ctx.lineWidth = 1;
  for (const s of [-1, 1]) for (const k of [-0.5, 0.5]) {
    ctx.beginPath(); ctx.moveTo(u * 0.32, s * u * 0.03); ctx.lineTo(u * 0.44, s * u * (0.1 + k * 0.06)); ctx.stroke();
  }
  ctx.restore();
  if (opts.happy) for (let i = 0; i < 3; i++) sparkle(ctx, x + Math.cos(t * 3 + i * 2.1) * u * 0.5, y + Math.sin(t * 3 + i * 2.1) * u * 0.5, u * 0.15, t * 6 + i, CANDY.lemon);
}

/** A sleepy kitten from above at (x, y). opts: dizzy, booped (just booped: tiny), hug (it caught the mouse). */
export function drawKitten(ctx, x, y, u, i, t, opts = {}) {
  const fur = FUR[i % FUR.length];
  const bob = Math.sin(t * 5 + i) * u * 0.02;
  shadow(ctx, x + u * 0.04, y + u * 0.3, u * 0.34, u * 0.1, 0.2);
  ctx.save();
  ctx.translate(x, y + bob);
  if (opts.dizzy) ctx.rotate(Math.sin(t * 6 + i) * 0.25);
  // Tail curling round.
  ctx.strokeStyle = fur;
  ctx.lineWidth = Math.max(2, u * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(u * 0.22, u * 0.2, u * 0.16, Math.PI * 0.3, Math.PI * 1.4); ctx.stroke();
  // Head with ears.
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * u * 0.32, -u * 0.08);
    ctx.lineTo(s * u * 0.3, -u * 0.38);
    ctx.lineTo(s * u * 0.1, -u * 0.26);
    ctx.closePath();
    ctx.fillStyle = fur;
    ctx.fill();
    outline(ctx, fur, 1.2);
    ctx.fillStyle = CANDY.bubblegum;
    ctx.beginPath(); ctx.moveTo(s * u * 0.27, -u * 0.13); ctx.lineTo(s * u * 0.26, -u * 0.31); ctx.lineTo(s * u * 0.15, -u * 0.24); ctx.closePath(); ctx.fill();
  }
  ball(ctx, 0, 0, u * 0.34, fur, { line: 1.3 });
  if (opts.dizzy) {
    // Swirly eyes.
    ctx.strokeStyle = CANDY.licorice;
    ctx.lineWidth = Math.max(1, u * 0.035);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      for (let a = 0; a < TAU * 1.6; a += 0.3) {
        const r = a * u * 0.013;
        const px = s * u * 0.12 + Math.cos(a + t * 8) * r, py = -u * 0.03 + Math.sin(a + t * 8) * r;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    smile(ctx, 0, u * 0.17, u * 0.07, true);
  } else {
    eyes(ctx, 0, -u * 0.03, u * 0.12, u * 0.06, t + i, !opts.hug);
    smile(ctx, 0, u * 0.15, u * 0.07, !!opts.hug);
  }
  ctx.fillStyle = CANDY.strawberry;
  ctx.beginPath(); ctx.arc(0, u * 0.06, u * 0.035, 0, TAU); ctx.fill();
  ctx.restore();
  if (opts.dizzy) for (let k = 0; k < 3; k++) sparkle(ctx, x + Math.cos(t * 4 + k * 2.1) * u * 0.42, y - u * 0.35 + Math.sin(t * 4 + k * 2.1) * u * 0.12, u * 0.12, t * 6 + k, CANDY.lemon);
  if (opts.hug) {
    // A little heart: it just wanted a cuddle.
    const hx = x, hy = y - u * 0.6, r = u * 0.1;
    ctx.fillStyle = CANDY.strawberry;
    ctx.beginPath();
    ctx.moveTo(hx, hy + r);
    ctx.bezierCurveTo(hx - r * 2, hy - r * 0.4, hx - r * 0.6, hy - r * 1.8, hx, hy - r * 0.5);
    ctx.bezierCurveTo(hx + r * 0.6, hy - r * 1.8, hx + r * 2, hy - r * 0.4, hx, hy + r);
    ctx.fill();
  }
}

/** A cheese wheel at (x, y). */
export function drawCheese(ctx, x, y, u, t) {
  const pulse = 1 + Math.sin(t * 5) * 0.06;
  const r = u * 0.3 * pulse;
  shadow(ctx, x + u * 0.03, y + r * 0.8, r, r * 0.3, 0.2);
  ball(ctx, x, y, r, CANDY.lemon, { line: 1.3 });
  ctx.fillStyle = shade(CANDY.lemon, 0.18);
  for (const [dx, dy, rr] of [[-0.35, -0.2, 0.18], [0.3, 0.1, 0.22], [-0.05, 0.4, 0.14]]) {
    ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, TAU); ctx.fill();
  }
}

function drawWall(ctx, x, y, u, seed) {
  ctx.fillStyle = CANDY.cookie;
  ctx.fillRect(x, y, u + 0.5, u + 0.5);
  if (hash(seed, 3) > 0.55) {
    ctx.fillStyle = CANDY.chocolate;
    ctx.beginPath(); ctx.ellipse(x + u * (0.25 + hash(seed, 1) * 0.5), y + u * (0.25 + hash(seed, 2) * 0.5), u * 0.08, u * 0.06, 0, 0, TAU); ctx.fill();
  }
}

export function createScene() {
  let fx = [];
  let time = 0;
  let view = { u: 20, ox: 0, oy: 0 };
  let winAt = -1;
  let hugAt = -9;
  return {
    get view() { return view; },
    reset() { fx = []; winAt = -1; hugAt = -9; },
    onEvent(e) {
      if (e.type === 'crumb') fx.push({ x: e.x + 0.5, y: e.y + 0.5, life: 0.3, max: 0.3, kind: 'nom' });
      if (e.type === 'cheese' || e.type === 'boop') {
        for (let i = 0; i < 6; i++) fx.push({ x: (e.x ?? 0) + 0.5, y: (e.y ?? 0) + 0.5, vx: Math.cos(i) * 2.5, vy: Math.sin(i) * 2.5, life: 0.7, max: 0.7, kind: 'star', c: e.type === 'boop' ? CANDY.bubblegum : CANDY.lemon });
      }
      if (e.type === 'spill') fx.push({ x: e.x + 0.5, y: e.y + 0.5, life: 0.5, max: 0.5, kind: 'ring' });
      if (e.type === 'hole') fx.push({ x: e.x + 0.5, y: e.y + 0.5, life: 0.4, max: 0.4, kind: 'ring' });
      if (e.type === 'ouch' || e.type === 'cuddle') hugAt = time;
      if (e.type === 'cuddle') for (let i = 0; i < 8; i++) fx.push({ x: e.x + 0.5, y: e.y + 0.5, vx: Math.cos(i * 0.8) * 2.6, vy: Math.sin(i * 0.8) * 2.6, life: 0.8, max: 0.8, kind: 'star', c: CANDY.strawberry });
      if (e.type === 'pick') fx.push({ x: 0, y: 0, cat: e.i, life: 0.4, max: 0.4, kind: 'pick' });
      if (e.type === 'done' && e.won) winAt = time;
    },
    update(dt) {
      time += dt;
      for (const p of fx) { p.life -= dt; if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; } }
      fx = fx.filter((p) => p.life > 0);
    },
    draw(ctx, s, W, H, now, pad = {}) {
      const t = now / 1000;
      view = fit(W, H, s.w, s.h, pad);
      const { u, ox, oy } = view;
      const X = (x) => ox + (x + 0.5) * u, Y = (y) => oy + (y + 0.5) * u;
      ctx.fillStyle = CANDY.chocolate;
      ctx.fillRect(0, 0, W, H);
      // The floor: cream tiles.
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        ctx.fillStyle = (x + y) % 2 ? CANDY.cream : CANDY.vanilla;
        ctx.fillRect(ox + x * u, oy + y * u, u + 0.5, u + 0.5);
      }
      // The basket under the kittens.
      if (s.kittens.length) {
        const ys = s.kittens.map((k) => k.y), xs = s.kittens.map((k) => k.x);
        const bx = Math.min(...xs, s.door.x - 1), bw = Math.max(...xs, s.door.x + 1) - bx + 1;
        ctx.fillStyle = EARTH.bark;
        rrect(ctx, ox + bx * u + u * 0.08, oy + Math.min(...ys) * u + u * 0.08, bw * u - u * 0.16, u * 0.84, u * 0.3);
        ctx.fill();
        outline(ctx, EARTH.bark, 1.4);
        ctx.strokeStyle = shade(EARTH.bark, 0.25);
        ctx.lineWidth = 1;
        for (let i = 1; i < bw * 3; i++) {
          const xx = ox + bx * u + i * u / 3;
          ctx.beginPath(); ctx.moveTo(xx, oy + Math.min(...ys) * u + u * 0.2); ctx.lineTo(xx, oy + Math.min(...ys) * u + u * 0.8); ctx.stroke();
        }
        ctx.fillStyle = CANDY.bubblegum;
        rrect(ctx, ox + bx * u + u * 0.2, oy + Math.min(...ys) * u + u * 0.25, bw * u - u * 0.4, u * 0.5, u * 0.2);
        ctx.fill();
      }
      // Walls, the basket door, holes and one-way doors.
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const c = s.grid[y * s.w + x];
        if (c === '#') drawWall(ctx, ox + x * u, oy + y * u, u, y * 97 + x);
        else if (c === '-') {
          ctx.fillStyle = CANDY.strawberry;
          rrect(ctx, ox + x * u, oy + y * u + u * 0.4, u, u * 0.2, u * 0.1);
          ctx.fill();
        } else if (/[1-9]/.test(c)) {
          ctx.fillStyle = EARTH.soilDark;
          ctx.beginPath(); ctx.ellipse(X(x), Y(y) + u * 0.1, u * 0.32, u * 0.36, 0, Math.PI, 0); ctx.lineTo(X(x) + u * 0.32, Y(y) + u * 0.35); ctx.lineTo(X(x) - u * 0.32, Y(y) + u * 0.35); ctx.closePath(); ctx.fill();
          ctx.fillStyle = CANDY.licorice;
          ctx.font = `800 ${Math.round(u * 0.35)}px "Baloo 2", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = CANDY.cream;
          ctx.fillText(c, X(x), Y(y) + u * 0.08);
        } else if (c === 'A' || c === 'B') {
          // A jelly door: a wobbly bar when shut, a faint outline when open; it flashes just before it swaps.
          const col = c === 'A' ? CANDY.grape : CANDY.mint;
          const open = doorOpen(s, c);
          const flash = doorSwapIn(s) < 0.8 && Math.floor(time * 10) % 2 === 0;
          const wob = Math.sin(t * 6 + x) * u * 0.03;
          if (open) {
            ctx.strokeStyle = rgba(col, flash ? 0.9 : 0.45);
            ctx.lineWidth = Math.max(1.5, u * 0.06);
            ctx.setLineDash([u * 0.12, u * 0.1]);
            rrect(ctx, ox + x * u + u * 0.08, oy + y * u + u * 0.08, u * 0.84, u * 0.84, u * 0.2);
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            ctx.globalAlpha = flash ? 0.55 : 0.9;
            ctx.fillStyle = col;
            rrect(ctx, ox + x * u + u * 0.06 + wob, oy + y * u + u * 0.06, u * 0.88, u * 0.88, u * 0.22);
            ctx.fill();
            outline(ctx, col, 1.4);
            ctx.globalAlpha = 1;
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.beginPath(); ctx.ellipse(ox + (x + 0.32) * u + wob, oy + (y + 0.28) * u, u * 0.14, u * 0.08, -0.5, 0, TAU); ctx.fill();
          }
        } else if (c === '~') {
          // A slippery butter pat.
          ctx.fillStyle = rgba(CANDY.lemon, 0.75);
          ctx.beginPath(); ctx.ellipse(X(x), Y(y), u * 0.48, u * 0.4, (x + y) % 2 ? 0.3 : -0.3, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.beginPath(); ctx.ellipse(X(x) - u * 0.14, Y(y) - u * 0.12, u * 0.14, u * 0.06, -0.4, 0, TAU); ctx.fill();
        } else if ('<>^v'.includes(c)) {
          const a = { '>': 0, v: Math.PI / 2, '<': Math.PI, '^': -Math.PI / 2 }[c];
          ctx.save();
          ctx.translate(X(x), Y(y));
          ctx.rotate(a);
          ctx.fillStyle = rgba(CANDY.mint, 0.85);
          ctx.beginPath(); ctx.moveTo(u * 0.32, 0); ctx.lineTo(-u * 0.1, -u * 0.28); ctx.lineTo(-u * 0.1, u * 0.28); ctx.closePath(); ctx.fill();
          outline(ctx, CANDY.mint, 1.2);
          ctx.restore();
        }
      }
      // Food.
      for (const [k, f] of s.food) {
        const x = k % s.w, y = Math.floor(k / s.w);
        if (f === 'cheese') drawCheese(ctx, X(x), Y(y), u, t + k);
        else {
          ctx.save();
          ctx.translate(X(x), Y(y));
          ctx.rotate(hash(k) * Math.PI);
          ctx.fillStyle = [CANDY.strawberry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape][k % 5];
          rrect(ctx, -u * 0.09, -u * 0.035, u * 0.18, u * 0.07, u * 0.035);
          ctx.fill();
          ctx.restore();
        }
      }
      // Runaway cheese, rolling along.
      for (const r of s.rollers ?? []) {
        const p = posOf(r);
        ctx.save();
        ctx.translate(X(p.x), Y(p.y));
        ctx.rotate((p.x + p.y) * 2.2);
        drawCheese(ctx, 0, 0, u, t + r.x);
        ctx.restore();
      }
      // Kittens.
      const hugging = s.phase === 'ouch' || (s.level.chase && time - hugAt < 1.2);
      for (const c of s.cats) {
        const p = posOf(c);
        // Kitten Chase: a glowing ring round the kitten you steer.
        if (s.level.chase && c.i === s.pick) {
          ctx.fillStyle = rgba(CANDY.lemon, 0.35 + 0.15 * Math.sin(t * 5));
          ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), u * 0.62, 0, TAU); ctx.fill();
          ctx.strokeStyle = rgba('#ffffff', 0.95); ctx.lineWidth = Math.max(2, u * 0.07);
          ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), u * (0.6 + 0.05 * Math.sin(t * 5)), 0, TAU); ctx.stroke();
        }
        const dizzy = s.dizzy > 0 && !c.booped && c.state !== 'wait';
        const blink = dizzy && s.dizzy < 1.5 && Math.floor(time * 8) % 2 === 0;
        drawKitten(ctx, X(p.x), Y(p.y), u, c.i, t, { dizzy: dizzy && !blink, hug: hugging && time - hugAt < 2 });
      }
      // The mouse.
      const mp = posOf(s.mouse);
      const dir = s.mouse.dir ?? s.want ?? s.mouse.face;
      if ((!hugging || Math.floor(time * 6) % 2 === 0) && !(s.safe > 0 && Math.floor(time * 8) % 2 === 0)) {
        drawMouse(ctx, X(mp.x), Y(mp.y), u, ANGLE[dir] ?? Math.PI, t, { moving: !!s.mouse.dir, happy: winAt >= 0 });
      }
      if (s.phase === 'ready' && !s.level.chase) {
        ctx.strokeStyle = rgba('#ffffff', 0.9);
        ctx.lineWidth = Math.max(2, u * 0.07);
        ctx.beginPath(); ctx.arc(X(mp.x), Y(mp.y), u * (0.62 + 0.06 * Math.sin(t * 5)), 0, TAU); ctx.stroke();
      }
      // Little effects.
      for (const p of fx) {
        const k = p.life / p.max;
        ctx.globalAlpha = Math.min(1, k * 2);
        if (p.kind === 'pick') { /* (the ring shows it) */ } else if (p.kind === 'star') sparkle(ctx, ox + p.x * u, oy + p.y * u, u * 0.2, time * 5, p.c);
        else {
          ctx.strokeStyle = p.kind === 'ring' ? CANDY.grape : CANDY.cream;
          ctx.lineWidth = Math.max(1.5, u * 0.05);
          ctx.beginPath(); ctx.arc(ox + p.x * u, oy + p.y * u, u * (0.5 - k * 0.3), 0, TAU); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
