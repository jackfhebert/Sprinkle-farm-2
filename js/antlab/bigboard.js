// Sugar Ants: drawing what's new on the bigger boards. The syrup river with
// its drawbridge, ford and cracker bridge; the scout's footprints; gates,
// cookie crumbs and signposts; and the siege ants with their tools.
import * as R from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, hash, shadow, tube, rrect, poly } from '../art/kit.js';
import { rgba } from './scene.js';
import { ground, quad, standingAnt } from './under.js';

const TAU = Math.PI * 2, S = R.TILE;
/** Towers that stand right on the ground, with no cake stand. */
export const FLAT = new Set(['wafer', 'gate', 'cookie', 'sign']);
const tile = (k) => k.split(',').map(Number);
const box = (tiles) => ({ x0: Math.min(...tiles.map((t) => t[0])) * S, y0: Math.min(...tiles.map((t) => t[1])) * S, x1: (Math.max(...tiles.map((t) => t[0])) + 1) * S, y1: (Math.max(...tiles.map((t) => t[1])) + 1) * S });

/** Round each anthill: crumbly ground nobody can build on. */
export function crumbly(ctx, s, tilt) {
  if (!s.level.nest) return;
  ctx.save();
  quad(ctx, tilt, 0, 0, s.W, s.H); ctx.clip();
  for (const h of s.hills) {
    ground(ctx, tilt, h.x, h.y, s.level.nest * S);
    ctx.fillStyle = rgba(EARTH.soilLight ?? EARTH.soil, 0.34); ctx.fill();
    ctx.setLineDash([5, 8]); ctx.strokeStyle = rgba(EARTH.soil, 0.65); ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 90; i++) {
      const a = hash(i, 3) * TAU, d = Math.sqrt(hash(i, 4)) * s.level.nest * S * 0.95, p = tilt.project(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d);
      ctx.fillStyle = rgba(i % 3 ? EARTH.soil : CANDY.caramel, 0.5);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, (1.5 + hash(i, 5) * 3) * p.f, (1 + hash(i, 5) * 2) * p.f, 0, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

/** A giant anthill, slice on slice of earth, with lit-up windows and a door for each way out. */
export function mound(ctx, s, tilt, t) {
  const m = s.mound, n = 30, high = 250, busy = R.isEndless(s) ? Math.sin(t * 22) * 2.2 : 0;
  const at = (k) => (1 - k) ** 0.62; // how wide it is, k of the way up
  const ring = (k, grow = 0) => {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU, w = at(k) * (1 + (hash(Math.floor(k * n), 7) - 0.5) * 0.05) + grow, p = tilt.project(m.x + Math.cos(a) * m.rx * w + busy * k, m.y + Math.sin(a) * m.ry * w * (k ? 1 - k * 0.25 : 1), k * high);
      if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
    }
    ctx.closePath();
  };
  ring(0, 0.1); ctx.fillStyle = 'rgba(58,29,46,0.25)'; ctx.fill();
  for (let i = 0; i < n; i++) {
    const k = i / n, step = i % 6 === 5;
    ring(k); ctx.fillStyle = step ? EARTH.soilLight : mix(EARTH.soilDark, EARTH.soilLight, 0.15 + k * 0.75); ctx.fill();
    if (i === 0 || step) { ctx.strokeStyle = rgba(EARTH.soilDark, 0.8); ctx.lineWidth = 1.6; ctx.stroke(); }
  }
  const spot = (a, k) => tilt.project(m.x + Math.cos(a) * m.rx * at(k) + busy * k, m.y + Math.sin(a) * m.ry * at(k) * (1 - k * 0.25), k * high);
  // Sprinkles and crumbs stuck in the earth, and little windows with somebody in.
  for (let i = 0; i < 46; i++) { const p = spot(0.1 + hash(i, 1) * 2.9, hash(i, 2) * 0.85); ctx.fillStyle = i % 3 ? rgba(CANDY.cream, 0.55) : SPRINKLES[i % 5]; ctx.beginPath(); ctx.arc(p.x, p.y, (1.4 + hash(i, 3) * 1.6) * p.f, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 9; i++) {
    const p = spot(0.35 + (i % 3) * 1.15 + Math.floor(i / 3) * 0.25, 0.24 + Math.floor(i / 3) * 0.2), r = 8.5 * p.f, on = Math.sin(t * 1.3 + i * 2.1) > -0.6;
    ball(ctx, p.x, p.y, r * 1.35, EARTH.soilDark, { glossy: false, line: 1.2 });
    ctx.fillStyle = on ? CANDY.lemon : CANDY.licorice; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
    if (on && hash(i, Math.floor(t / 3)) > 0.5) { const dx = Math.sin(t * 2 + i) * 2 * p.f; ctx.fillStyle = CANDY.chocolate; ctx.beginPath(); ctx.arc(p.x + dx, p.y + r * 0.35, r * 0.62, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(p.x + dx + e * r * 0.25, p.y + r * 0.2, r * 0.17, 0, TAU); ctx.fill(); } }
  }
  // On top: the candy they've got so far, and a big flag.
  const p = tilt.project(m.x + busy, m.y, high * 0.97), f = p.f;
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 58 * f); }, CANDY.cream, 4 * f);
  const w = Math.sin(t * 4) * 4 * f;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 58 * f); ctx.quadraticCurveTo(p.x + 22 * f, p.y - 62 * f + w, p.x + 46 * f, p.y - 46 * f + w); ctx.lineTo(p.x, p.y - 34 * f); ctx.closePath(); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.4);
  for (let i = 0; i < Math.min(10, s.stolen); i++) { const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3, inRow = [0, 4, 7, 9][row], wide = [4, 3, 2, 1][row]; ball(ctx, p.x + (i - inRow - (wide - 1) / 2) * 15 * f, p.y - 2 * f - row * 11 * f, 8 * f, SPRINKLES[i % 5], { line: 1.1 }); }
}
/** One of its doors: a round arch, dark inside. */
export function door(ctx, t, way) {
  shadow(ctx, 2, 4, 27, 9, 0.28);
  ctx.save(); ctx.scale(way, 1);
  ctx.beginPath(); ctx.moveTo(-29, 6); ctx.quadraticCurveTo(-30, -44, -2, -46); ctx.quadraticCurveTo(26, -44, 25, 6); ctx.closePath();
  ctx.fillStyle = EARTH.soil; ctx.fill(); outline(ctx, EARTH.soil, 1.6);
  ctx.beginPath(); ctx.moveTo(-15, 5); ctx.quadraticCurveTo(-16, -32, 2, -33); ctx.quadraticCurveTo(20, -32, 19, 5); ctx.closePath();
  ctx.fillStyle = CANDY.licorice; ctx.fill(); ctx.strokeStyle = EARTH.soilLight; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

/** The river: strawberry syrup, running down the board. */
export function riverbed(ctx, s, tilt, t) {
  if (!s.river) return;
  const tiles = [...s.river].map(tile), wet = (c, r) => s.river.has(`${c},${r}`);
  const syrup = mix(CANDY.strawberry, CANDY.cherry, 0.4);
  // The banks first (a soft cookie edge), then the syrup over them.
  const pass = (grow, col) => {
    ctx.fillStyle = col;
    for (const [c, r] of tiles) { quad(ctx, tilt, Math.max(0, c * S - grow), Math.max(0, r * S - grow), Math.min(s.W, (c + 1) * S + grow), Math.min(s.H, (r + 1) * S + grow)); ctx.fill(); }
  };
  pass(7, shade(CANDY.cookie, 0.25)); pass(4, CANDY.cookie); pass(-0.5 + 0.8, syrup);
  // It runs the long way of the board's short side: down the screen, or across it on a phone.
  const down = !s.tall;
  ctx.save(); ctx.lineCap = 'round';
  for (const [c, r] of tiles) for (let i = 0; i < 2; i++) {
    const n = hash(c, r, i), k = (t * 0.45 + n) % 1, side = 0.2 + hash(c, r, i + 5) * 0.6;
    const at = (d) => tilt.project((c + (down ? side + Math.sin(d * 5 + n * 9) * 0.05 : d)) * S, (r + (down ? d : side + Math.sin(d * 5 + n * 9) * 0.05)) * S);
    if (down && k > 0.75 && !wet(c, r + 1) && r < s.rows - 1) continue;
    const p = at(k), q = at(Math.min(1, k + 0.28));
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.55;
    ctx.strokeStyle = i ? '#ffffff' : CANDY.bubblegum; ctx.lineWidth = 3.2 * p.f;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
  ctx.restore();
  // Where they climb out: a towel.
  if (s.wash) {
    const [c, r] = s.wash;
    for (let i = 0; i < 5; i++) { quad(ctx, tilt, (c + 0.1 + i * 0.16) * S, (r + 0.22) * S, (c + 0.26 + i * 0.16) * S, (r + 0.78) * S); ctx.fillStyle = i % 2 ? CANDY.cream : CANDY.sky; ctx.fill(); }
    quad(ctx, tilt, (c + 0.1) * S, (r + 0.22) * S, (c + 0.9) * S, (r + 0.78) * S); ctx.strokeStyle = shade(CANDY.sky, 0.3); ctx.lineWidth = 1.4; ctx.stroke();
  }
  // The shallow spot: cookies to step on (under the syrup until they find it).
  if (s.ford) for (const [c, r] of s.ford.tiles) for (let i = 0; i < 3; i++) {
    const p = tilt.project((c + 0.22 + (i % 2) * 0.5) * S, (r + 0.2 + i * 0.3) * S);
    ctx.save(); ctx.globalAlpha = s.ford.open ? 1 : 0.16; ctx.translate(p.x, p.y); ctx.scale(p.f, p.f);
    oval(ctx, 0, 0, 13, 8, CANDY.cookie, { glossy: false, line: s.ford.open ? 1.4 : 0 });
    ctx.fillStyle = CANDY.chocolate; for (const [x, y] of [[-5, -2], [4, 1], [0, 4]]) { ctx.beginPath(); ctx.ellipse(x, y, 1.8, 1.2, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // The ants' own bridge: crackers, one after another.
  if (s.planks) {
    const b = box(s.planks.tiles), [sc, sr] = s.planks.site, n = 8, along = s.tall ? 'y' : 'x';
    const first = along === 'x' ? (sc + 0.5) * S < b.x0 : (sr + 0.5) * S < b.y0; // which bank they start from
    for (let i = 0; i < n; i++) {
      const j = first ? i : n - 1 - i, k = s.planks.k * n - i;
      if (k <= 0) continue;
      const L = (along === 'x' ? b.x1 - b.x0 : b.y1 - b.y0) / n, a0 = (along === 'x' ? b.x0 : b.y0) + j * L + 2, a1 = a0 + L - 3, tip = k < 1 ? (1 - k) * 26 : 0;
      if (along === 'x') quad(ctx, tilt, a0, b.y0 + 7, a1, b.y1 - 7, 5 + tip); else quad(ctx, tilt, b.x0 + 7, a0, b.x1 - 7, a1, 5 + tip);
      ctx.fillStyle = i % 2 ? CANDY.peanut : mix(CANDY.peanut, CANDY.cookie, 0.5); ctx.fill(); ctx.strokeStyle = shade(CANDY.cookie, 0.35); ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
}

/** The drawbridge: two wafer leaves that swing up. lift: 0 down, 1 up. */
export function drawbridge(ctx, s, tilt, t, lift) {
  const b = box(s.bridge.tiles), along = s.tall ? 'y' : 'x';
  const mid = along === 'x' ? (b.x0 + b.x1) / 2 : (b.y0 + b.y1) / 2, a = lift * 1.15;
  for (const side of [-1, 1]) {
    const from = side < 0 ? (along === 'x' ? b.x0 : b.y0) - 5 : (along === 'x' ? b.x1 : b.y1) + 5, len = Math.abs(mid - from), n = 5;
    const P = (d, w) => { const u = from - side * Math.cos(a) * d * len, h = 6 + Math.sin(a) * d * len, v = (along === 'x' ? b.y0 : b.x0) + 5 + w * (S - 10); return along === 'x' ? tilt.project(u, v, h) : tilt.project(v, u, h); };
    for (let i = 0; i < n; i++) {
      const ps = [P(i / n, 0), P((i + 1) / n, 0), P((i + 1) / n, 1), P(i / n, 1)];
      ctx.beginPath(); ps.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
      ctx.fillStyle = i % 2 ? CANDY.cookie : CANDY.peanut; ctx.fill(); ctx.strokeStyle = shade(CANDY.cookie, 0.35); ctx.lineWidth = 1.3; ctx.stroke();
    }
    for (const w of [0, 1]) { // candy cane rails
      const p = P(0.02, w), q = P(0.98, w), up = 13;
      ctx.lineCap = 'round';
      ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 5 * p.f; ctx.beginPath(); ctx.moveTo(p.x, p.y - up * p.f); ctx.lineTo(q.x, q.y - up * q.f); ctx.stroke();
      ctx.setLineDash([6 * p.f, 7 * p.f]); ctx.strokeStyle = CANDY.cherry; ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 3.5 * p.f; for (const e of [p, q]) { ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x, e.y - up * e.f); ctx.stroke(); }
    }
  }
  if (s.phase === 'wave' && s.bridge.rest) return;
  if (!lift && s.phase !== 'won' && s.phase !== 'lost') { // "tap me"
    const p = tilt.project((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 46 + Math.sin(t * 4) * 4), f = p.f;
    ball(ctx, p.x, p.y, 14 * f, s.phase === 'wave' ? CANDY.lime : CANDY.cream, { line: 1.4 });
    ctx.fillStyle = CANDY.chocolate; ctx.beginPath(); ctx.moveTo(p.x, p.y - 8 * f); ctx.lineTo(p.x + 7 * f, p.y); ctx.lineTo(p.x + 2.6 * f, p.y); ctx.lineTo(p.x + 2.6 * f, p.y + 7 * f); ctx.lineTo(p.x - 2.6 * f, p.y + 7 * f); ctx.lineTo(p.x - 2.6 * f, p.y); ctx.lineTo(p.x - 7 * f, p.y); ctx.closePath(); ctx.fill();
  }
}

/** The way the scout means to go: little footprints. */
export function footprints(ctx, s, tilt, t) {
  for (const tr of R.scoutTrails(s)) {
    const n = tr.cells.length - 1;
    for (let d = (t * 0.9) % 0.5, i = 0; d < n; d += 0.5, i++) {
      const j = Math.floor(d), a = tr.cells[j], b = tr.cells[j + 1], m = d - j, dx = b[0] - a[0], dy = b[1] - a[1], w = (Math.floor(d * 2 + 0.01) % 2 ? 1 : -1) * 0.13;
      const p = tilt.project((a[0] + dx * m + 0.5 - dy * w) * S, (a[1] + dy * m + 0.5 + dx * w) * S);
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.f, p.f * 0.7); ctx.rotate(Math.atan2(dy, dx));
      ctx.fillStyle = rgba(CANDY.berryRed, s.phase === 'build' ? 0.8 : 0.5);
      ctx.beginPath(); ctx.ellipse(-2, 0, 4.6, 3, 0, 0, TAU); ctx.fill();
      for (const y of [-3, 0, 3]) { ctx.beginPath(); ctx.arc(4.4, y, 1.4, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
  }
}

/** A gate, cookie crumbs or a signpost, standing at (0, 0) on the tile's middle. */
export function tool(ctx, kind, t, o = {}) {
  const level = o.level ?? 1;
  if (kind === 'gate') {
    // Two candy cane posts, and a wafer gate that swings between them.
    shadow(ctx, 6, 14, 27, 7, 0.25);
    const shut = o.shut ? 1 : 0;
    if (shut) {
      rrect(ctx, -20, -10, 40, 26, 3); ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, 1.4);
      ctx.fillStyle = CANDY.cream; for (const x of [-15, -5, 5, 15]) ctx.fillRect(x - 1.6, -9, 3.2, 24);
      rrect(ctx, -20, -3, 40, 6, 2); ctx.fillStyle = [CANDY.cherry, CANDY.grape, CANDY.sky][level - 1]; ctx.fill();
      ball(ctx, 0, 1, 4, CANDY.gold, { line: 0.9 });
    } else for (const side of [-1, 1]) {
      poly(ctx, [[side * 21, -10], [side * 21, 16], [side * 14, 25], [side * 14, -2]], CANDY.cookie, 1.3);
      poly(ctx, [[side * 21, -2], [side * 21, 4], [side * 14, 11], [side * 14, 5]], [CANDY.cherry, CANDY.grape, CANDY.sky][level - 1], 0.8);
    }
    for (const side of [-1, 1]) {
      tube(ctx, () => { ctx.beginPath(); ctx.moveTo(side * 23, 17); ctx.lineTo(side * 23, -18); }, CANDY.cream, 6);
      ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 2.6; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(side * 23 - 3, 12 - i * 8); ctx.lineTo(side * 23 + 3, 8 - i * 8); ctx.stroke(); }
      ball(ctx, side * 23, -20, 4.6, shut ? CANDY.cherry : CANDY.lime, { line: 1 });
    }
    return;
  }
  if (kind === 'cookie') {
    // A big cookie broken up; less of it as they eat.
    const left = o.left ?? 7, full = 7 + 4 * (level - 1);
    shadow(ctx, 3, 8, 20, 7, 0.2);
    if (left > 0) {
      const w = 8 + 9 * (left / full);
      oval(ctx, 0, 2, w, w * 0.6, CANDY.cookie, { glossy: false, line: 1.4 });
      ctx.fillStyle = CANDY.chocolate; for (let i = 0; i < 6; i++) { const a = i * 1.1; ctx.beginPath(); ctx.ellipse(Math.cos(a) * w * 0.55, 2 + Math.sin(a) * w * 0.32, 2, 1.4, 0, 0, TAU); ctx.fill(); }
    }
    for (let i = 0; i < 9 + level * 3; i++) { const a = i * 2.4, d = 17 + hash(i, 2) * 9; ctx.fillStyle = i % 3 ? CANDY.cookie : CANDY.caramel; ctx.beginPath(); ctx.arc(Math.cos(a) * d, 3 + Math.sin(a) * d * 0.6, 1.4 + hash(i, 3) * 1.6, 0, TAU); ctx.fill(); }
    if (left > 0) { // mmm
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (const x of [-6, 5]) { const k = (t * 0.6 + x * 0.1 + 1) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(x, -6 - k * 12); ctx.quadraticCurveTo(x + 4, -11 - k * 12, x, -16 - k * 12); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    return;
  }
  // The signpost: arrows pointing every way at once.
  const tired = o.left === 0;
  shadow(ctx, 5, 13, 16, 5, 0.25);
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -34); }, CANDY.cream, 4.5);
  [[CANDY.sky, -27, 1], [CANDY.strawberry, -14, -1], [CANDY.lemon, -1, 1]].forEach(([col, y, way], i) => {
    ctx.save(); ctx.translate(0, y); ctx.rotate(tired ? 0 : Math.sin(t * 2.2 + i * 2) * 0.16); ctx.scale(way, 1);
    poly(ctx, [[-15, -5.5], [13, -5.5], [21, 0], [13, 5.5], [-15, 5.5]], tired ? mix(col, EARTH.stone, 0.55) : col, 1.3);
    ctx.scale(way, 1); ctx.fillStyle = CANDY.chocolate; ctx.font = '800 9px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(['CANDY', 'CAKE?', 'THIS WAY'][i].slice(0, 5), way * 1, 0.5);
    ctx.restore();
  });
  ball(ctx, 0, -36, 3.6, CANDY.cherry, { line: 0.9 });
}

/** Stars going round a dazed tower. */
export function stars(ctx, y, t) {
  for (let i = 0; i < 4; i++) {
    const a = t * 4 + (i / 4) * TAU, x = Math.cos(a) * 17, yy = y + Math.sin(a) * 5;
    ctx.fillStyle = CANDY.lemon; ctx.beginPath();
    for (let j = 0; j < 10; j++) { const w = -Math.PI / 2 + (j / 10) * TAU, d = j % 2 ? 2.4 : 5.4; ctx.lineTo(x + Math.cos(w) * d, yy + Math.sin(w) * d); }
    ctx.closePath(); ctx.fill(); outline(ctx, CANDY.lemon, 0.8);
  }
}

/** Little ants for the crews. */
const mate = (ctx, x, y, r, kind, t, o) => { ctx.save(); ctx.translate(x, y); standingAnt(ctx, r, kind, t, o); ctx.restore(); };

/** The candy cane ram: six ants and one big stick. */
export function ram(ctx, t, o) {
  const way = (o.hx ?? 1) < 0 ? -1 : 1, bump = Math.sin(t * 12) * 1.5;
  for (let i = 0; i < 3; i++) mate(ctx, (i - 1) * 17 * way, -9, 7.6, 'worker', t + i * 0.3, { hx: way * 0.6, carry: 0 });
  ctx.save(); ctx.translate(0, -27 + bump); ctx.scale(way, 1);
  ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(36, 0); ctx.lineTo(-24, 0); ctx.quadraticCurveTo(-37, 0, -36, -12); ctx.quadraticCurveTo(-34, -20, -26, -17); };
  tube(ctx, path, CANDY.cream, 11);
  ctx.save(); ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 5; for (let x = -22; x < 34; x += 12) { ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x + 6, -4); ctx.stroke(); } ctx.restore();
  ball(ctx, 37, 0, 9, CANDY.cherry, { line: 1.4 });
  ctx.restore();
  for (let i = 0; i < 3; i++) mate(ctx, (i - 1) * 17 * way + 5, 5, 7.6, 'worker', t + i * 0.3 + 0.5, { hx: way * 0.6, carry: i === 1 ? o.carry : 0, id: o.id });
}

/** The gumball catapult on its cookie wheels, pushed by two ants. pull: 0..1, how far back the spoon is. */
export function catapult(ctx, t, o) {
  const way = (o.hx ?? 1) < 0 ? -1 : 1;
  mate(ctx, -30 * way, 2, 8, 'worker', t, { hx: way * 0.6, carry: o.carry, id: o.id });
  ctx.save(); ctx.scale(way, 1);
  shadow(ctx, 6, 5, 30, 9, 0.28);
  for (const x of [-15, 17]) { ball(ctx, x, -2, 9, CANDY.cookie, { glossy: false, line: 1.5 }); ctx.save(); ctx.translate(x, -2); ctx.rotate(o.rolling ? t * 4 : 0.4); ctx.fillStyle = CANDY.chocolate; for (let i = 0; i < 5; i++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.arc(5, 0, 1.6, 0, TAU); ctx.fill(); } ctx.restore(); }
  rrect(ctx, -22, -17, 46, 9, 3); ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, 1.4);
  poly(ctx, [[4, -16], [10, -40], [16, -16]], CANDY.toffee, 1.4);
  const a = -0.35 - (o.pull ?? 0.8) * 1.9;
  ctx.save(); ctx.translate(-2, -17); ctx.rotate(a + 0.9);
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -36); }, CANDY.cream, 4.5);
  oval(ctx, 0, -40, 9, 6.5, CANDY.cream, { glossy: false, line: 1.3 });
  if (o.ammo !== 0 && (o.pull ?? 1) > 0.25) ball(ctx, 0, -44, 7, SPRINKLES[(o.ammo ?? 2) % 5], { line: 1.2 });
  ctx.restore();
  ctx.restore();
}

/** What a scout, a builder and a ladder ant carry (inside standingAnt, in its own size). */
export function kit(ctx, kind, hx, t) {
  const x = hx * 1.5;
  if (kind === 'scout') { // a safari hat, a spyglass and a little flag
    ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(-13, -52); ctx.stroke();
    const w = Math.sin(t * 6) * 2;
    ctx.beginPath(); ctx.moveTo(-13, -52); ctx.quadraticCurveTo(-20, -52 + w, -28, -48 - w); ctx.lineTo(-12.4, -43); ctx.closePath(); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1);
    ctx.beginPath(); ctx.arc(x, -33, 6.4, Math.PI, 0); ctx.closePath(); ctx.fillStyle = CANDY.peanut; ctx.fill(); outline(ctx, CANDY.peanut, 1.1);
    ctx.beginPath(); ctx.ellipse(x, -33, 11.5, 2.6, 0, 0, TAU); ctx.fillStyle = CANDY.peanut; ctx.fill(); outline(ctx, CANDY.peanut, 1);
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x + 5, -28.5); ctx.lineTo(x + 16, -30); }, CANDY.gold, 4.4);
  } else if (kind === 'builder') { // an orange hat, and a cracker on its back
    ctx.save(); ctx.translate(-11, -24); ctx.rotate(-0.25); rrect(ctx, -7, -15, 13, 28, 2); ctx.fillStyle = CANDY.peanut; ctx.fill(); outline(ctx, CANDY.cookie, 1.3);
    ctx.fillStyle = shade(CANDY.cookie, 0.25); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-3.5 + (i % 2) * 6, -10 + Math.floor(i / 2) * 9, 1, 0, TAU); ctx.fill(); } ctx.restore();
    ctx.beginPath(); ctx.arc(x, -32, 7.8, Math.PI, 0); ctx.closePath(); ctx.fillStyle = CANDY.tangerine; ctx.fill(); outline(ctx, CANDY.tangerine, 1.2);
    rrect(ctx, x - 10, -33, 20, 2.6, 1.3); ctx.fillStyle = CANDY.tangerine; ctx.fill(); outline(ctx, CANDY.tangerine, 0.8);
  } else if (kind === 'ladder') {
    ctx.save(); ctx.translate(13, -22); ctx.rotate(0.12); ctx.lineCap = 'round';
    for (const [col, w] of [[shade(CANDY.licorice, -0.2), 2.8]]) { ctx.strokeStyle = CANDY.berryRed; ctx.lineWidth = w; for (const dx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(dx, 20); ctx.lineTo(dx, -26); ctx.stroke(); } ctx.strokeStyle = CANDY.cherry; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-4, 15 - i * 7.5); ctx.lineTo(4, 15 - i * 7.5); ctx.stroke(); } }
    ctx.restore();
  }
}

/** Gumballs in the air, with their shadows. */
export function lobs(ctx, s, tilt, t) {
  for (const b of s.lobs) {
    const g = tilt.project(b.x, b.y), p = tilt.project(b.x, b.y, 40 + Math.sin(b.k * Math.PI) * 150);
    shadow(ctx, g.x, g.y, (6 + 6 * b.k) * g.f, (3 + 3 * b.k) * g.f, 0.15 + 0.2 * b.k);
    const e = tilt.project(b.tx, b.ty); ctx.strokeStyle = rgba(CANDY.cherry, 0.4 + 0.4 * b.k); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y, (34 - 18 * b.k) * e.f, (17 - 9 * b.k) * e.f, 0, 0, TAU); ctx.stroke();
    ball(ctx, p.x, p.y, 10 * p.f, SPRINKLES[b.id % 5], { line: 1.4 });
  }
}
/** Bubbles over an ant's head: "?" when it's fooled, crumbs when it's munching. */
export function thought(ctx, a, r, t) {
  const y = -r * 4.4;
  if (a.fooled) { ctx.fillStyle = CANDY.cream; ctx.strokeStyle = CANDY.chocolate; ctx.lineWidth = 3; ctx.font = '800 20px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); ctx.translate(0, y - 4); ctx.rotate(Math.sin(t * 9) * 0.25); ctx.strokeText('?', 0, 0); ctx.fillText('?', 0, 0); ctx.restore(); }
  if (a.munching) for (let i = 0; i < 3; i++) { const k = (t * 2 + i / 3 + a.wob) % 1; ctx.globalAlpha = 1 - k; ctx.fillStyle = CANDY.cookie; ctx.beginPath(); ctx.arc((i - 1) * 9, -r * 2 + k * 14, 2.2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
}
/** An ant in the syrup, holding on to a doughnut. */
export function doughnut(ctx, r) {
  ctx.strokeStyle = CANDY.bubblegum; ctx.lineWidth = r * 0.7; ctx.beginPath(); ctx.ellipse(0, -r * 0.5, r * 1.15, r * 0.6, 0, 0, Math.PI); ctx.stroke();
  for (let i = 0; i < 5; i++) { const a = 0.4 + i * 0.58; ctx.fillStyle = SPRINKLES[i]; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.15, -r * 0.5 + Math.sin(a) * r * 0.6, 1.8, 0, TAU); ctx.fill(); }
}
