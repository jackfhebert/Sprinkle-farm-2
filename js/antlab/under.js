// Sugar Ants: drawing the Underneath, the world under the picnic. The board
// tips back so it has a near side and a far side, and everything on it stands
// up like a pop-up book: ants on their back legs, towers on cake stands, and
// big odd things in the way. Beyond the edge, bits of the farm float past,
// not quite the right size.
import * as R from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, sparkle, hash, shadow, gloss, tube, rrect, poly } from '../art/kit.js';
import { eyes } from '../art/disasters.js';
import { makeTilt } from './tilt.js';
import { ANT_COLOR, CANDY_COLORS, THEMES, anthill, basket, drawFx, drawRock, drawTower, gumdrop, hpBar, rgba } from './scene.js';

const TAU = Math.PI * 2;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
/** Up past full size and back: how things pop up. */
const spring = (v) => { const k = clamp(v); return k === 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };

export const TIP_SECS = 5; // the ground takes this long to tip up
export const TALL = { cup: 78, mushroom: 84, books: 66, clock: 112, cane: 104 }; // how high the odd things stand
const KINDS = Object.keys(TALL);
/** What the i-th odd thing on the board is: some of each, starting somewhere new each game. */
export const thingKind = (s, i) => KINDS[(i + (s.seed ?? 0)) % KINDS.length];
const TILES = [mix(CANDY.grape, '#ffffff', 0.45), mix(CANDY.cream, CANDY.bubblegum, 0.18)];

/** How high a tower's cake stand is. */
export const standOf = (t) => (t.kind === 'wafer' ? 0 : 12 + (t.level - 1) * 10);

/** Which tower or tile is at this point of the screen? (a tower's whole body counts, unless you're placing one) */
export function pickCell(s, tilt, sx, sy, placing) {
  if (!placing) {
    // (where they overlap, the one whose middle is nearest the tap)
    let best = null, near = Infinity;
    for (const t of s.towers) {
      const p = tilt.project(t.x, t.y), up = 36 + standOf(t);
      if (Math.abs(sx - p.x) > 22 * p.f || sy > p.y + 16 * p.f || sy < p.y - up * p.f) continue;
      const off = Math.hypot(sx - p.x, sy - (p.y - (up / 2 - 8) * p.f));
      if (off < near) { near = off; best = t; }
    }
    if (best) return [best.c, best.r];
  }
  const g = tilt.unproject(sx, sy);
  return R.cellAt(g.x, g.y);
}

/** A ring on the ground, as the tilted view sees it. */
function ground(ctx, tilt, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const p = tilt.project(x + Math.cos((i / 36) * TAU) * r, y + Math.sin((i / 36) * TAU) * r);
    if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
}
function quad(ctx, tilt, x0, y0, x1, y1, h = 0) {
  const ps = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => tilt.project(x, y, h));
  ctx.beginPath();
  ps.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** The whole Underneath. T: 0..1 through the tipping (1 once it's done). */
export function drawUnder(ctx, s, W, H, t, pad, scene, recoil, fx, T, jolt) {
  const amount = smooth((T - 0.08) / 0.6), dusk = smooth((T - 0.1) / 0.6);
  const tilt = makeTilt(s, W, H, pad, amount);
  scene.tiltView = tilt;
  sky(ctx, W, H, t, dusk);
  ctx.save();
  const rumble = T < 1 ? Math.sin(clamp(T / 0.8) * Math.PI) * 5 : 0;
  ctx.translate((Math.random() - 0.5) * (jolt + rumble), (Math.random() - 0.5) * (jolt + rumble));
  board(ctx, s, tilt, t, T, dusk);
  const S = R.TILE;
  // The way they'll come: crumbs along the ground.
  if (T >= 1 && s.phase !== 'won' && s.phase !== 'lost') {
    for (const tr of R.openTrails(s)) {
      const n = tr.cells.length - 1;
      for (let d = (t * 1.1) % 0.6; d < n; d += 0.6) {
        const i = Math.floor(d), a = tr.cells[i], b = tr.cells[i + 1], m = d - i;
        const p = tilt.project((a[0] + (b[0] - a[0]) * m + 0.5) * S, (a[1] + (b[1] - a[1]) * m + 0.5) * S);
        ctx.fillStyle = rgba(tr.shut ? CANDY.cherry : CANDY.chocolate, s.phase === 'build' ? 0.55 : 0.25);
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 4 * p.f, 2.6 * p.f, 0, 0, TAU); ctx.fill();
      }
    }
  }
  for (const tw of s.towers) {
    if (tw.kind !== 'caramel') continue;
    ground(ctx, tilt, tw.x, tw.y, R.towerStats('caramel', tw.level).range);
    ctx.fillStyle = rgba(CANDY.caramel, 0.22); ctx.fill();
    ctx.setLineDash([6, 6]); ctx.strokeStyle = rgba(CANDY.toffee, 0.6); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  }
  const reachRing = (x, y, r, color) => { ground(ctx, tilt, x, y, r); ctx.fillStyle = rgba(color, 0.2); ctx.fill(); ctx.strokeStyle = rgba(color, 0.85); ctx.lineWidth = 2; ctx.stroke(); };
  if (scene.selected && s.towers.includes(scene.selected)) reachRing(scene.selected.x, scene.selected.y, R.reach(s, scene.selected), CANDY.cream);
  const hv = scene.hover;
  const ghost = scene.picked && hv && T >= 1 && s.phase !== 'won' && s.phase !== 'lost' && hv.c >= 0 && hv.r >= 0 && hv.c < s.cols && hv.r < s.rows && !R.towerOn(s, hv.c, hv.r);
  const fits = ghost && R.canBuildHere(s, hv.c, hv.r, scene.picked) && s.sugar >= R.TOWERS[scene.picked].cost && R.towersLeft(s) > 0;
  if (ghost) {
    const x = (hv.c + 0.5) * S, y = (hv.r + 0.5) * S;
    quad(ctx, tilt, hv.c * S, hv.r * S, (hv.c + 1) * S, (hv.r + 1) * S);
    ctx.fillStyle = rgba(fits ? CANDY.lime : CANDY.cherry, 0.5); ctx.fill();
    const rg = R.reach(s, { kind: scene.picked, level: 1, x, y });
    if (rg) reachRing(x, y, rg, fits ? CANDY.cream : CANDY.cherry);
  }

  // Everything standing on the ground, far to near.
  const at = (x, y, draw, pop = 1) => {
    const p = tilt.project(x, y);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.f, p.f * pop); draw(); ctx.restore();
  };
  /** Things flop flat, then spring up, each in its own time. */
  const popped = (n) => clamp((T - 0.3 - hash(n, 77) * 0.3) / 0.35);
  const flop = (k) => (k < 0.3 ? 1 - (k / 0.3) * 0.88 : 0.12 + 0.88 * spring((k - 0.3) / 0.7));
  const things = [];
  const tallOnes = [];
  for (const h of s.hills) things.push({ y: h.y - 4, draw: () => at(h.x, h.y, () => anthill(ctx, 0, -8, t, s, h === s.hills[0]), flop(popped(h.x))) });
  const bs = s.baskets;
  bs.forEach((b, i) => things.push({ y: b.y, draw: () => at(b.x, b.y, () => basket(ctx, 0, -8, Math.floor(s.candies / bs.length) + (i < s.candies % bs.length ? 1 : 0), t), flop(popped(b.x + 3))) }));
  for (const [i, [c, r]] of s.rockList.entries()) {
    const x = (c + 0.5) * S, y = (r + 0.62) * S, kind = thingKind(s, i), k = popped(c * 13 + r);
    if (k >= 1) tallOnes.push({ x, y, h: TALL[kind], w: 26 });
    things.push({ y, draw: () => {
      const n = c * 31 + r * 17;
      if (k < 0.3) { if (s.fresh.has(`${c},${r}`)) return; at(x, y, () => drawRock(ctx, 0, -10, S, n, t), flop(k)); return; }
      at(x, y, () => thing(ctx, kind, n, t), Math.max(0.02, spring((k - 0.3) / 0.7)));
    } });
  }
  for (const tw of s.towers) {
    const k = popped(tw.id), lift = standOf(tw) * (k < 0.3 ? 0 : spring((k - 0.3) / 0.7));
    tallOnes.push({ x: tw.x, y: tw.y, h: tw.kind === 'wafer' ? 26 : 34 + lift, w: 22 });
    things.push({ y: tw.y, draw: () => at(tw.x, tw.y, () => {
      if (tw.kind !== 'wafer') stand(ctx, lift, tw.level);
      drawTower(ctx, tw.kind, 0, -lift - 4, S, t, { level: tw.level, aim: tw.aim, recoil: recoil[`${tw.x},${tw.y}`] ?? 0, chewed: tw.chewer ? Math.max(0.05, tw.chewed ?? 0) : 0, deep: true });
    }, flop(k)) });
  }
  if (ghost && fits) things.push({ y: (hv.r + 0.5) * S, draw: () => { ctx.save(); ctx.globalAlpha = 0.7; at((hv.c + 0.5) * S, (hv.r + 0.5) * S, () => drawTower(ctx, scene.picked, 0, -4, S, t, { deep: true })); ctx.restore(); } });
  const ants = s.ants.map((a) => {
    const p = R.antAt(s, a), r = R.ANTS[a.kind].r;
    const hx = p.dx * a.dir, hy = p.dy * a.dir;
    // A hopper going over a tower goes up and over.
    let up = 0;
    if (R.ANTS[a.kind].hop) for (const tw of s.towers) up = Math.max(up, 1 - Math.hypot(tw.x - p.x, tw.y - p.y) / (S * 0.95));
    const lift = up > 0 ? Math.sin(Math.min(1, up * 1.4) * Math.PI / 2) * 62 : 0;
    return { a, p, r, lift, draw: () => at(p.x, p.y, () => {
      standingAnt(ctx, r, a.kind, t + a.wob * 3, { hx, hy, lift, carry: a.carry, id: a.id, hit: a.hit > 0, chew: Boolean(a.chew), shield: a.shield, doodling: a.doodling });
      if (a.slow < 1) { ctx.fillStyle = rgba(CANDY.caramel, 0.7); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.4, 0, 0, TAU); ctx.fill(); }
      if (a.hp < a.max) hpBar(ctx, 0, -r * 4 - lift - (a.carry ? 12 * r / 11 : 0), Math.max(18, r * 2), a.hp / a.max);
    }) };
  });
  for (const o of ants) things.push({ y: o.p.y, draw: o.draw });
  things.sort((a, b) => a.y - b.y);
  for (const th of things) th.draw();
  // Ants behind something tall still show through, softly.
  for (const o of ants) {
    if (o.lift > 20) continue;
    const q = tilt.project(o.p.x, o.p.y);
    const hidden = tallOnes.some((b) => {
      if (b.y <= o.p.y) return false;
      const w = tilt.project(b.x, b.y);
      return Math.abs(w.x - q.x) < (b.w + o.r * 0.4) * w.f && q.y - o.r * 1.2 * q.f > w.y - b.h * w.f;
    });
    if (hidden) { ctx.save(); ctx.globalAlpha = 0.42; o.draw(); ctx.restore(); }
  }
  shots(ctx, s, tilt);
  // Sparks and words: worked out as if flat, drawn where they'd be.
  for (const p of fx) {
    p.gx ??= p.x; p.gy ??= p.y;
    const q = tilt.project(p.gx, p.gy);
    const flat = p.kind === 'ring' || p.kind === 'gust' || p.kind === 'fizz';
    ctx.save();
    ctx.translate(q.x, q.y); ctx.scale(q.f, flat ? q.f * tilt.cos : q.f); ctx.translate(-p.gx, -p.gy - (flat ? 0 : 18 * amount));
    drawFx(ctx, p);
    ctx.restore();
  }
  ctx.restore();
}

function shots(ctx, s, tilt) {
  for (const shot of s.shots) {
    const lob = shot.kind === 'fizzer';
    const m = lob ? Math.min(1, shot.t / shot.flight) : 0;
    const x = lob ? shot.fx + (shot.tx - shot.fx) * m : shot.x, y = lob ? shot.fy + 10 + (shot.ty - shot.fy - 10) * m : shot.y;
    const g = tilt.project(x, y), p = tilt.project(x, y, lob ? 30 * (1 - m) + Math.sin(m * Math.PI) * 60 : 24);
    shadow(ctx, g.x, g.y, 6 * g.f, 3 * g.f, 0.25);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.f, p.f);
    if (shot.kind === 'cannon') ball(ctx, 0, 0, 7, CANDY.cherry, { line: 1 });
    else if (lob) {
      ctx.rotate(shot.t * 14);
      rrect(ctx, -3.5, -8, 7, 14, 3); ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 1);
      ball(ctx, 0, -9, 2.4, CANDY.cherry, { glossy: false, line: 0.6 });
    } else {
      ctx.rotate(shot.spin ?? 0);
      tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 9); }, CANDY.cream, 2);
      ball(ctx, 0, 0, 5, CANDY.strawberry, { line: 1 });
    }
    ctx.restore();
  }
}

/** The ground: a slab of layer cake with a checked top. */
function board(ctx, s, tilt, t, T, dusk) {
  const S = R.TILE;
  const [ca, cb] = THEMES[s.level.theme] ?? THEMES.grass;
  const a = mix(ca, TILES[0], dusk), b = mix(cb, TILES[1], dusk);
  // The thick front edge: cream, sponge, jam, sponge, with crumbs hanging off.
  if (tilt.amount > 0.02) {
    const L = (h) => tilt.project(0, s.H, h), Q = (h) => tilt.project(s.W, s.H, h);
    const layers = [[0, 8, CANDY.cream], [8, 22, CANDY.cookie], [22, 28, CANDY.strawberry], [28, 44, CANDY.caramel]];
    for (const [h0, h1, col] of layers) {
      const p = L(-h0), q = Q(-h0), q1 = Q(-h1), p1 = L(-h1);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.lineTo(q1.x, q1.y);
      if (h1 === 44) for (let i = 1; i < 28; i++) ctx.lineTo(q1.x + (p1.x - q1.x) * (i / 28), q1.y + (hash(i, 5) - 0.3) * 12 * q1.f * tilt.amount);
      ctx.lineTo(p1.x, p1.y); ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
    }
    const p = L(0), q = Q(0);
    ctx.fillStyle = CANDY.cream;
    for (let i = 0; i < 16; i++) { // icing drips
      const x = p.x + (q.x - p.x) * ((i + 0.5) / 16), len = (8 + hash(i, 8) * 12) * p.f * tilt.amount;
      rrect(ctx, x - 9 * p.f, p.y - 1, 18 * p.f, len, 8 * p.f); ctx.fill();
    }
  }
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    quad(ctx, tilt, c * S, r * S, (c + 1) * S + 0.6, (r + 1) * S + 0.6);
    ctx.fillStyle = (c + r) % 2 ? a : b; ctx.fill();
  }
  // Swirls and buttons sewn into some of the tiles.
  if (dusk > 0.5) for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    const n = hash(c, r, 21);
    if (n > 0.16 || R.isRock(s, c, r)) continue;
    const p = tilt.project((c + 0.5) * S, (r + 0.5) * S);
    ctx.save(); ctx.globalAlpha = (dusk - 0.5) * 0.9; ctx.translate(p.x, p.y); ctx.scale(p.f, p.f * tilt.cos);
    if (n < 0.08) {
      ball(ctx, 0, 0, 11, SPRINKLES[Math.floor(n * 900) % 5], { glossy: false, line: 1 });
      ctx.fillStyle = shade(CANDY.grape, 0.5);
      for (const [x, y] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fill(); }
    } else {
      ctx.strokeStyle = rgba(CANDY.grape, 0.7); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); for (let i = 0; i < 26; i++) ctx.lineTo(Math.cos(i * 0.5 + c) * i * 0.6, Math.sin(i * 0.5 + c) * i * 0.6); ctx.stroke();
    }
    ctx.restore();
  }
  quad(ctx, tilt, 0, 0, s.W, s.H); ctx.strokeStyle = mix(CANDY.berryRed, CANDY.grape, dusk); ctx.lineWidth = 3; ctx.stroke();
  // The old path breaks up and falls away.
  if (T < 1) s.crumbled.forEach(([c, r], i) => {
    const k = clamp((T - 0.22 - hash(i, 91) * 0.3) / 0.3);
    if (k >= 1) return;
    ctx.save(); ctx.globalAlpha = 1 - k * k;
    const m = S * (0.02 + k * 0.3);
    quad(ctx, tilt, c * S + m, r * S + m, (c + 1) * S - m, (r + 1) * S - m, -k * k * 160);
    ctx.fillStyle = mix(CANDY.cookie, CANDY.peanut, hash(i, 3) * 0.6); ctx.fill();
    if (k > 0) { ctx.strokeStyle = shade(CANDY.cookie, 0.35); ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  });
}

/** A round cake stand under a tower: a layer for each level. */
function stand(ctx, h, level) {
  ctx.save(); ctx.translate(0, 6);
  shadow(ctx, 12, 4, 30, 10, 0.3);
  if (h > 1) {
    const cols = [CANDY.cream, CANDY.strawberry, CANDY.mint];
    ctx.beginPath(); ctx.moveTo(-22, -h); ctx.lineTo(-22, 0); ctx.ellipse(0, 0, 22, 10, 0, Math.PI, 0, true); ctx.lineTo(22, -h); ctx.closePath();
    ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, 1.4);
    ctx.save(); ctx.clip();
    for (let i = 0; i < level; i++) {
      const y = -h + 5 + i * 10;
      ctx.strokeStyle = cols[i % 3]; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, y, 22, 10, 0, Math.PI, 0, true); ctx.stroke();
    }
    ctx.fillStyle = rgba(CANDY.darkChocolate, 0.16); ctx.fillRect(8, -h - 4, 16, h + 20);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * An ant up on its back legs, its feet at (0, 0), walking the way (hx, hy).
 * It looks out at you, unless it's walking away.
 */
export function standingAnt(ctx, r, kind, t, o = {}) {
  const c = ANT_COLOR[kind] ?? CANDY.chocolate;
  const k = r / 11, dark = shade(c, 0.35);
  const hx = o.hx ?? 0, away = (o.hy ?? 0) < -0.55;
  const draft = kind === 'unfinished';
  shadow(ctx, 6 * k, 1 * k, 11 * k, 4.5 * k, o.lift ? 0.15 : 0.3);
  ctx.save();
  ctx.translate(0, -(o.lift ?? 0));
  if (kind === 'hopper') ctx.translate(0, -Math.abs(Math.sin(t * 7)) * 8 * k);
  if (R.ANTS[kind]?.fly) ctx.translate(0, -26 * k - Math.sin(t * 7) * 3 * k);
  ctx.scale(k, k);
  if (kind === 'sneaky') ctx.globalAlpha *= 0.6;
  ctx.rotate(hx * 0.1 + Math.sin(t * 8) * 0.05);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const step = Math.sin(t * 14);
  // Back legs, stepping, in little shoes.
  for (const side of [-1, 1]) {
    const lift = Math.max(0, side * step) * 3.5, reach = side * step * hx * 3;
    ctx.strokeStyle = dark; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(side * 2.5, -9); ctx.lineTo(side * 5 + reach, -5 - lift); ctx.lineTo(side * 4 + reach, -1 - lift); ctx.stroke();
    ctx.fillStyle = kind === 'runner' ? CANDY.lemon : dark;
    ctx.beginPath(); ctx.ellipse(side * 4 + reach + hx * 1.5, -0.8 - lift, 3, 1.7, 0, 0, TAU); ctx.fill();
  }
  // Tail end behind, middle, four arms, head.
  oval(ctx, -hx * 5, -11, 7, 7.6, draft ? CANDY.cream : c, { line: 1.3 });
  if (kind === 'fire') flame(ctx, -hx * 5 - (hx < 0 ? -7 : 7), -13, 6, t);
  ball(ctx, 0, -19, 5, c, { glossy: false, line: 1.2 });
  const up = o.carry > 0;
  ctx.strokeStyle = dark; ctx.lineWidth = 1.9;
  for (const side of [-1, 1]) for (const i of [0, 1]) {
    const sw = Math.sin(t * 14 + i * 2 + side) * 2.5;
    ctx.beginPath(); ctx.moveTo(side * 3.5, -20 + i * 3);
    if (up) ctx.quadraticCurveTo(side * 13, -24 + i * 3, side * (8 - i * 2), -38 + i * 2);
    else ctx.quadraticCurveTo(side * 10, -20 + i * 4, side * 10 + hx * 2, -15 + i * 4 + sw);
    ctx.stroke();
  }
  if (kind === 'beetle') {
    oval(ctx, -hx * 3, -14, 12, 11, CANDY.blueberry, { line: 1.4 });
    for (const [x, y] of [[-5, -18], [4, -12], [-3, -9]]) ball(ctx, x - hx * 3, y, 1.8, CANDY.lemon, { glossy: false, line: 0.5 });
  }
  ball(ctx, hx * 1.5, -29, 7.6, c, { line: 1.3 });
  if (kind === 'jelly' || kind === 'bean') { gloss(ctx, -hx * 5 - 2, -14, 6, 0.8); gloss(ctx, hx * 1.5 - 3, -32, 5, 0.7); }
  ctx.strokeStyle = dark; ctx.lineWidth = 1.3;
  for (const side of [-1, 1]) {
    if (draft && side < 0) ctx.setLineDash([1.5, 2]);
    const wig = Math.sin(t * 6 + side) * 1.5;
    ctx.beginPath(); ctx.moveTo(hx * 1.5 + side * 3, -35.5); ctx.quadraticCurveTo(hx * 1.5 + side * 5, -42, hx * 2 + side * 9 + wig, -43); ctx.stroke();
    ctx.setLineDash([]);
    ball(ctx, hx * 2 + side * 9 + wig, -43, 1.6, CANDY.lemon, { glossy: false, line: 0.6 });
  }
  if (!away) {
    if (o.hit) {
      ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 1;
      for (const dx of [-2.8, 2.8]) { ctx.beginPath(); ctx.arc(hx * 3.4 + dx, -29.5, 1.6, 0, 4.6); ctx.stroke(); }
    } else eyes(ctx, hx * 3.4, -29.5, 2.8, 2, t);
    if (kind === 'sneaky') { ctx.fillStyle = rgba(CANDY.licorice, 0.55); rrect(ctx, hx * 3 - 7, -32.5, 14, 5.5, 2.5); ctx.fill(); }
    ctx.strokeStyle = shade(c, 0.6); ctx.lineWidth = 1.1;
    ctx.beginPath();
    if (o.chew) ctx.ellipse(hx * 3.2, -25, 2, 0.6 + Math.abs(Math.sin(t * 14)) * 1.6, 0, 0, TAU); else ctx.arc(hx * 3.2, -26.4, 2, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  // What each one wears.
  if (kind === 'runner') { ctx.strokeStyle = CANDY.lemon; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(hx * 1.5 - 7, -32.5); ctx.quadraticCurveTo(hx * 1.5, -34.5, hx * 1.5 + 7, -32.5); ctx.stroke(); }
  if (kind === 'soldier') { // a pudding bowl for a helmet
    ctx.beginPath(); ctx.arc(hx * 1.5, -32, 8.4, Math.PI, 0); ctx.closePath(); ctx.fillStyle = EARTH.stone; ctx.fill(); outline(ctx, EARTH.stone, 1.2);
    rrect(ctx, hx * 1.5 - 10, -33, 20, 2.6, 1.3); ctx.fillStyle = CANDY.lemon; ctx.fill();
  }
  if (kind === 'fire') flame(ctx, hx * 1.5, -36, 6, t + 1);
  if (kind === 'queen' || kind === 'king' || kind === 'emperor') {
    const x = hx * 1.5;
    poly(ctx, [[x - 6, -35], [x - 6, -42], [x - 3, -38.5], [x, -43.5], [x + 3, -38.5], [x + 6, -42], [x + 6, -35]], CANDY.gold, 1);
    ball(ctx, x, -37.5, 1.4, CANDY.cherry, { glossy: false, line: 0.5 });
  }
  if (kind === 'leaf' && (o.shield ?? 3) > 0) { // held up like an umbrella
    const L = 8 + (o.shield ?? 3) * 3;
    ctx.strokeStyle = EARTH.leafDark; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(9, -18); ctx.lineTo(4, -46); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4 - L, -42); ctx.quadraticCurveTo(4, -46 - L, 4 + L, -42); ctx.quadraticCurveTo(4, -47, 4 - L, -42);
    ctx.fillStyle = EARTH.leaf; ctx.fill(); outline(ctx, EARTH.leaf, 1.2);
  }
  if (R.ANTS[kind]?.fly) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.strokeStyle = CANDY.sky; ctx.lineWidth = 1;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * 11, -23, 9, 4 + Math.abs(Math.sin(t * 30)) * 3, side * -0.5, 0, TAU); ctx.fill(); ctx.stroke(); }
  }
  for (let i = 0; i < Math.min(3, o.carry ?? 0); i++) gumdrop(ctx, (i - (Math.min(3, o.carry) - 1) / 2) * 10, -44, 6.5, CANDY_COLORS[((o.id ?? 0) + i) % CANDY_COLORS.length]);
  if (o.doodling) { ctx.save(); ctx.translate(12 + Math.sin(t * 22) * 1.5, -14); ctx.rotate(0.5); ctx.fillStyle = CANDY.lemon; ctx.fillRect(-1.6, -12, 3.2, 10); ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.moveTo(-1.6, -2); ctx.lineTo(1.6, -2); ctx.lineTo(0, 1); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
function flame(ctx, x, y, h, t) {
  const f = Math.sin(t * 20) * 1.4;
  ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x - 4, y - h, x + f, y - h * 1.8); ctx.quadraticCurveTo(x + 4, y - h, x + 4, y); ctx.closePath();
  ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.toffee, 0.9);
}

/** Something tall and odd, standing on (0, 0). */
export function thing(ctx, kind, n, t) {
  shadow(ctx, 14, 2, 32, 11, 0.32);
  if (kind === 'cup') {
    // Two teacups that don't match, one in the other, the tea leaning the wrong way.
    const cup = (y, w, h, col, trim) => {
      ctx.strokeStyle = shade(col, 0.35); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(w * 0.95, y - h * 0.55, h * 0.27, -1.4, 1.4); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-w, y - h); ctx.quadraticCurveTo(-w * 0.95, y - 2, -w * 0.5, y); ctx.lineTo(w * 0.5, y); ctx.quadraticCurveTo(w * 0.95, y - 2, w, y - h); ctx.closePath();
      ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.6);
      ctx.strokeStyle = trim; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-w * 0.93, y - h * 0.62); ctx.quadraticCurveTo(0, y - h * 0.36, w * 0.93, y - h * 0.62); ctx.stroke();
      gloss(ctx, -w * 0.5, y - h * 0.65, w * 0.4, 0.5);
      oval(ctx, 0, y - h, w, w * 0.27, shade(col, 0.12), { glossy: false, line: 1.3 });
    };
    oval(ctx, 0, 0, 27, 8, CANDY.cream, { glossy: false, line: 1.4 });
    cup(-1, 23, 32, CANDY.mint, CANDY.cream);
    ctx.save(); ctx.translate(2, -32); ctx.rotate(-0.1 + Math.sin(t * 1.3 + n) * 0.04);
    cup(0, 18, 26, CANDY.bubblegum, CANDY.lemon);
    oval(ctx, 0, -25.5, 14, 3.4, CANDY.caramel, { glossy: false, line: 0.8 });
    steam(ctx, 0, -30, t + n);
    ctx.restore();
  } else if (kind === 'mushroom') {
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-7, -22, 2, -48); }, CANDY.cream, 15);
    const sway = Math.sin(t * 1.1 + n) * 1.5, cols = [CANDY.cherry, CANDY.blueberry, CANDY.tangerine];
    const col = cols[n % 3];
    ctx.beginPath(); ctx.moveTo(-31 + sway, -46); ctx.bezierCurveTo(-30 + sway, -92, 34 + sway, -92, 35 + sway, -46); ctx.quadraticCurveTo(2 + sway, -34, -31 + sway, -46); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.8);
    for (const [x, y, r] of [[-15, -60, 5], [2, -70, 6.5], [18, -58, 5.5], [3, -51, 3.6]]) oval(ctx, x + sway, y, r, r * 0.8, CANDY.cream, { glossy: false, line: 0.8 });
    gloss(ctx, -13 + sway, -71, 12, 0.5);
    eyes(ctx, 0, -24, 3.2, 2.2, t * 0.7 + n);
  } else if (kind === 'books') {
    const cols = [CANDY.blueberry, CANDY.cherry, CANDY.lime, CANDY.grape];
    let y = 2;
    for (let i = 0; i < 4; i++) {
      const w = 46 - i * 4 + hash(n, i) * 6, dx = (hash(n, i, 2) - 0.5) * 9, h = 13;
      rrect(ctx, dx - w / 2, y - h, w, h, 3); ctx.fillStyle = cols[(i + n) % 4]; ctx.fill(); outline(ctx, cols[(i + n) % 4], 1.4);
      ctx.fillStyle = CANDY.cream; ctx.fillRect(dx - w / 2 + 7, y - h + 3, w - 7, h - 6);
      y -= h;
    }
    // A candle that burns downwards... almost.
    ctx.fillStyle = CANDY.cream; ctx.fillRect(-3, y - 9, 6, 10); outline(ctx, CANDY.cream, 0.6); flame(ctx, 0, y - 9, 6, t);
  } else if (kind === 'clock') {
    // A tall clock whose hands go backwards, with one 3 too many.
    rrect(ctx, -17, -72, 34, 72, 4); ctx.fillStyle = CANDY.chocolate; ctx.fill(); outline(ctx, CANDY.chocolate, 1.8);
    rrect(ctx, -10, -58, 20, 48, 4); ctx.fillStyle = CANDY.darkChocolate; ctx.fill();
    const sw = Math.sin(t * 2.4 + n) * 5;
    ctx.strokeStyle = CANDY.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(sw, -24); ctx.stroke(); ball(ctx, sw, -22, 5, CANDY.gold, { line: 1 });
    rrect(ctx, -21, -4, 42, 7, 2); ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, 1.2);
    ball(ctx, 0, -84, 23, CANDY.caramel, { glossy: false, line: 1.8 }); ball(ctx, 0, -84, 18, CANDY.cream, { glossy: false, line: 1 });
    ctx.fillStyle = CANDY.chocolate; ctx.font = '800 9px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ['3', '7', '3', '1'].forEach((d, i) => ctx.fillText(d, Math.sin(i * TAU / 4) * 12.5, -83.5 - Math.cos(i * TAU / 4) * 12.5));
    ctx.strokeStyle = CANDY.berryRed; ctx.lineCap = 'round';
    for (const [w, len, v] of [[2.4, 8, -0.25], [1.6, 12, -1.6]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(Math.sin(t * v + n) * len, -84 - Math.cos(t * v + n) * len); ctx.stroke(); }
    ball(ctx, 0, -84, 2, CANDY.berryRed, { glossy: false, line: 0 });
  } else {
    // A candy cane lamp post with a little moon in its lantern.
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6, -78); ctx.quadraticCurveTo(-6, -98, 9, -98); ctx.quadraticCurveTo(21, -98, 21, -84); }, CANDY.cream, 9);
    ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 4.5; ctx.lineCap = 'butt';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-10.5, -6 - i * 13); ctx.lineTo(-1.5, -12 - i * 13); ctx.stroke(); }
    const sw = Math.sin(t * 1.6 + n) * 2;
    ctx.fillStyle = rgba(CANDY.lemon, 0.25); ctx.beginPath(); ctx.arc(21 + sw, -70, 19, 0, TAU); ctx.fill();
    ball(ctx, 21 + sw, -70, 10, CANDY.lemon, { line: 1.2 }); eyes(ctx, 21 + sw, -71, 3, 1.9, t + n);
    oval(ctx, -6, 0, 12, 5, CANDY.mint, { glossy: false, line: 1.2 });
  }
}
function steam(ctx, x, y, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) { const s = (t * 0.5 + i * 0.5) % 1; ctx.save(); ctx.globalAlpha *= 1 - s; ctx.beginPath(); ctx.moveTo(x - 4 + i * 8, y - s * 10); ctx.quadraticCurveTo(x + i * 8, y - 5 - s * 10, x - 4 + i * 8, y - 10 - s * 10); ctx.stroke(); ctx.restore(); }
}

/** Beyond the edge: the sky under the ground, with things drifting in it. */
function sky(ctx, W, H, t, dusk) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(EARTH.grassLight, CANDY.blackberry, dusk));
  g.addColorStop(0.5, mix(EARTH.grass, mix(CANDY.grape, CANDY.blackberry, 0.45), dusk));
  g.addColorStop(1, mix(EARTH.grassDark, mix(CANDY.strawberry, CANDY.grape, 0.5), dusk));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (dusk < 0.05) return;
  ctx.save(); ctx.globalAlpha = dusk;
  for (let i = 0; i < 40; i++) sparkle(ctx, hash(i, 1, 9) * W, hash(i, 2, 9) * H, 1.5 + hash(i, 3, 9) * 2.5, t * 1.5 + i, i % 3 ? CANDY.cream : CANDY.lemon);
  // The farm you came from, hanging upside down overhead.
  const u = Math.min(1.5, Math.max(0.8, W / 900));
  ctx.save(); ctx.translate(W * (W > 700 ? 0.27 : 0.5), H * (W > 700 ? 0.07 : 0.175) + Math.sin(t * 0.5) * 3); ctx.scale(u, -u); homeFarm(ctx); ctx.restore();
  const spots = [['key', 0.05, 0.3], ['cup', 0.93, 0.24], ['door', 0.95, 0.62], ['button', 0.04, 0.66], ['spoon', 0.12, 0.16], ['button', 0.86, 0.12], ['cup', 0.09, 0.93], ['key', 0.9, 0.92]];
  spots.forEach(([kind, fx, fy], i) => {
    ctx.save();
    ctx.translate(W * fx + Math.sin(t * 0.3 + i * 2) * 8, H * fy + Math.sin(t * 0.45 + i) * 10);
    ctx.rotate(Math.sin(t * 0.25 + i * 1.7) * 0.5 + i); ctx.scale(u * 0.9, u * 0.9);
    floater(ctx, kind, i); ctx.restore();
  });
  ctx.restore();
}
function homeFarm(ctx) {
  oval(ctx, 0, 14, 78, 15, EARTH.grass, { glossy: false, line: 1.4 });
  ctx.fillStyle = CANDY.cherry; ctx.fillRect(-20, -18, 34, 28); outline(ctx, CANDY.cherry, 0);
  poly(ctx, [[-25, -17], [-3, -34], [19, -17]], CANDY.chocolate, 1.2);
  ctx.fillStyle = CANDY.cream; ctx.fillRect(-8, -5, 10, 15);
  for (const [x, col] of [[34, CANDY.strawberry], [48, CANDY.lemon], [-38, CANDY.mint], [-52, CANDY.sky]]) { tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, -4); }, CANDY.cream, 2.4); ball(ctx, x, -9, 7, col, { line: 1 }); }
}
function floater(ctx, kind, i) {
  if (kind === 'key') {
    ctx.strokeStyle = shade(CANDY.gold, 0.35); ctx.lineWidth = 8; ctx.lineCap = 'round';
    const p = () => { ctx.beginPath(); ctx.arc(-16, 0, 9, 0, TAU); ctx.moveTo(-7, 0); ctx.lineTo(24, 0); ctx.moveTo(16, 0); ctx.lineTo(16, 9); ctx.moveTo(24, 0); ctx.lineTo(24, 11); };
    p(); ctx.stroke(); ctx.strokeStyle = CANDY.gold; ctx.lineWidth = 5; p(); ctx.stroke();
  } else if (kind === 'cup') { ctx.scale(0.62, 0.62); thingCup(ctx); } else if (kind === 'door') {
    rrect(ctx, -17, -28, 34, 56, 12); ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 2);
    rrect(ctx, -10, -20, 20, 17, 6); ctx.fillStyle = CANDY.lemon; ctx.fill(); ball(ctx, 10, 6, 3, CANDY.gold, { line: 0.8 });
  } else if (kind === 'button') {
    ball(ctx, 0, 0, 17, i % 2 ? CANDY.sky : CANDY.tangerine, { line: 1.6 });
    ctx.fillStyle = CANDY.blackberry; for (const [x, y] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill(); }
  } else {
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(-26, 0); ctx.quadraticCurveTo(-4, 5, 14, 0); }, EARTH.stone, 5); oval(ctx, 22, -1, 13, 8, EARTH.stone, { line: 1.4 });
  }
}
function thingCup(ctx) {
  ctx.strokeStyle = CANDY.bubblegum; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(28, -4, 11, -1.4, 1.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-28, -20); ctx.quadraticCurveTo(-26, 20, -10, 22); ctx.lineTo(10, 22); ctx.quadraticCurveTo(26, 20, 28, -20); ctx.closePath();
  ctx.fillStyle = CANDY.bubblegum; ctx.fill(); outline(ctx, CANDY.bubblegum, 2);
  oval(ctx, 0, -20, 28, 7, CANDY.caramel, { glossy: false, line: 1.6 });
}
