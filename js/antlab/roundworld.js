// Sugar Ants in space: drawing the worlds that go all the way round (a
// gumball moon and a donut). Things stick out from the ground all over it.
// What's round the back is drawn first, so tall things peep over the edge.
import * as R from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, shade, mix, sparkle, hash, shadow } from '../art/kit.js';
import { looseCandy, ANT_COLOR, anthill, basket, drawFx, drawTower, hpBar, rgba } from './scene.js';
import { homeFarm, shots, snail, stand, standOf, standingAnt, thing, thingKind } from './under.js';
import { balloonLift } from './crowd.js';
import { delta, makeGlobe, widthAt } from './globe.js';
import { drawBauble, drawPresent, goldRing, snowfall, treetop, trimmings, winter } from './xmasart.js';

const TAU = Math.PI * 2;
/** Tile colours (a pair for the top half, a pair for the bottom). */
const SKIN = {
  ball: [[mix(CANDY.bubblegum, '#ffffff', 0.22), mix(CANDY.bubblegum, '#ffffff', 0.5)]],
  tree: [[EARTH.leaf, mix(EARTH.leaf, EARTH.leafDark, 0.42)]],
  donut: [[CANDY.bubblegum, mix(CANDY.bubblegum, '#ffffff', 0.28)], [mix(CANDY.cookie, CANDY.peanut, 0.3), mix(CANDY.cookie, CANDY.cream, 0.35)]],
};
const LIGHT = [-0.46, 0.68, 0.57]; // from the top-left, and a bit towards you

export function drawRound(ctx, s, W, H, t, pad, scene, recoil, fx, jolt) {
  const v = makeGlobe(s, W, H, pad, scene.yaw, scene.pitch), S = R.TILE;
  scene.tiltView = v;
  if (v.tree) winter(ctx, W, H, t, v); else space(ctx, W, H, t, v);
  ctx.save();
  ctx.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);

  // Everything that stands up: { z, y, seen, draw }.
  const things = [];
  const stick = (x, y, draw) => {
    const p = v.project(x, y), a = v.lean(x, y);
    things.push({ z: p.z, y: p.y, low: p.n.y < -0.1, // (nothing pokes out underneath)
       seen: v.seen(x, y), draw: () => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a); ctx.scale(p.f, p.f); draw(); ctx.restore(); } });
  };
  /** A way along the ground, as it looks from here (for something that leans). */
  const facing = (x, y, dx, dy) => {
    const a = v.project(x, y), b = v.project(x + dx * 4, y + dy * 4), n = Math.atan2(b.y - a.y, b.x - a.x) - v.lean(x, y);
    return { x: Math.cos(n), y: Math.sin(n), a: n };
  };
  for (const [i, h] of s.hills.entries()) stick(h.x, h.y, () => (v.tree ? drawPresent(ctx, t, i) : anthill(ctx, 0, -8, t, s, h === s.hills[0])));
  s.baskets.forEach((b, i) => stick(b.x, b.y, () => basket(ctx, 0, -8, Math.floor(s.candies / s.baskets.length) + (i < s.candies % s.baskets.length ? 1 : 0), t)));
  s.rockList.forEach(([c, r], i) => stick((c + 0.5) * S, (r + 0.6) * S, () => (v.tree ? drawBauble(ctx, i) : thing(ctx, thingKind(s, i), c * 31 + r * 17, t))));
  for (const tw of s.towers) stick(tw.x, tw.y, () => {
    const lift = standOf(tw);
    if (tw.kind !== 'wafer') stand(ctx, lift, tw.level);
    drawTower(ctx, tw.kind, 0, -lift - 4, S, t, { level: tw.level, aim: facing(tw.x, tw.y, Math.cos(tw.aim), Math.sin(tw.aim)).a, recoil: recoil[`${tw.x},${tw.y}`] ?? 0, chewed: tw.chewer ? Math.max(0.05, tw.chewed ?? 0) : 0, deep: true });
  });
  const hv = scene.hover, playing = s.phase !== 'won' && s.phase !== 'lost';
  const ghost = scene.picked && hv && playing && hv.c >= 0 && hv.r >= 0 && hv.c < s.cols && hv.r < s.rows && !R.towerOn(s, hv.c, hv.r);
  const fits = ghost && R.canBuildHere(s, hv.c, hv.r, scene.picked) && s.sugar >= R.TOWERS[scene.picked].cost && R.towersLeft(s) > 0;
  if (fits) stick((hv.c + 0.5) * S, (hv.r + 0.5) * S, () => { ctx.globalAlpha = 0.7; drawTower(ctx, scene.picked, 0, -4, S, t, { deep: true }); });
  for (const l of s.loose) stick(l.x, l.y, () => looseCandy(ctx, 0, 0, l, t));
  const back = [];
  for (const a of s.ants) {
    const p = R.antAt(s, a), r = R.ANTS[a.kind].r;
    if (!v.seen(p.x, p.y)) back.push({ a, p, r });
    const f = facing(p.x, p.y, (p.dx * a.dir) / widthAt(s, p.y), p.dy * a.dir);
    let up = 0;
    if (R.ANTS[a.kind].hop) for (const tw of s.towers) up = Math.max(up, 1 - R.gap(s, tw, p) / (S * 0.95));
    const lift = R.ANTS[a.kind].balloon ? balloonLift(s, a, t) : up > 0 ? Math.sin(Math.min(1, up * 1.4) * Math.PI / 2) * 62 : 0;
    stick(p.x, p.y, () => {
      if (R.ANTS[a.kind].snail) { snail(ctx, r / 19, f.x < 0 ? -1 : 1, t + a.wob * 3, { hide: a.hide > 0, carry: a.carry, id: a.id }); if (a.hp < a.max) hpBar(ctx, 0, -52, 40, a.hp / a.max); return; }
      standingAnt(ctx, r, a.kind, t + a.wob * 3, { hx: f.x, hy: f.y, lift, air: 0, carry: a.carry, id: a.id, hit: a.hit > 0, chew: Boolean(a.chew), shield: a.shield, doodling: a.doodling, balloon: a.balloon, rolled: a.rolled });
      if (a.slow < 1) { ctx.fillStyle = rgba(CANDY.caramel, 0.7); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.4, 0, 0, TAU); ctx.fill(); }
      if (a.hp < a.max) hpBar(ctx, 0, -r * 4 - lift - (a.carry ? 12 * r / 11 : 0), Math.max(18, r * 2), a.hp / a.max);
    });
  }

  // Round the back and the ground, far to near; then everything you can see.
  const under = [...tiles(s, v), ...things.filter((o) => !o.seen && !o.low).map((o) => ({ z: v.tree ? o.z - 1e4 : o.z + 6, draw: o.draw }))].sort((a, b) => a.z - b.z);
  let base = Boolean(v.tube) || Boolean(v.tree);
  if (v.tree) goldRing(ctx, s, v, t, false);
  for (const o of under) {
    if (!base && o.z >= 0) { base = true; cap(ctx, v); }
    if (o.draw) o.draw();
    else { path(ctx, o.pts); ctx.fillStyle = ctx.strokeStyle = o.col; ctx.lineWidth = 0.8; ctx.fill(); ctx.stroke(); }
  }
  if (!base) cap(ctx, v);
  if (v.tree) trimmings(ctx, s, v, t); else marks(ctx, s, v);
  if (!v.tube && !v.tree) glow(ctx, v);
  if (v.tree) treetop(ctx, s, v, t);

  /** A ring on the ground (if you can see its middle). */
  const ring = (x, y, r, col, dash) => {
    if (!v.seen(x, y)) return;
    path(ctx, circle(s, v, x, y, r));
    ctx.fillStyle = rgba(col, 0.2); ctx.fill();
    if (dash) ctx.setLineDash([6, 6]);
    ctx.strokeStyle = rgba(col, 0.85); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  };
  for (const tw of s.towers) if (tw.kind === 'caramel') ring(tw.x, tw.y, R.spread(s, tw), CANDY.caramel, true);
  if (playing) for (const tr of R.openTrails(s)) { // crumbs, the way they'll come
    for (let d = (t * 1.1) % 0.6; d < tr.cells.length - 1; d += 0.6) {
      const i = Math.floor(d), at = ([c, r]) => ({ x: (c + 0.5) * S, y: (r + 0.5) * S });
      const a = at(tr.cells[i]), { dx, dy } = delta(s, a, at(tr.cells[i + 1])), x = a.x + dx * (d - i), y = a.y + dy * (d - i);
      if (!v.seen(x, y)) continue;
      const p = v.project(x, y);
      ctx.fillStyle = rgba(tr.shut ? CANDY.cherry : CANDY.chocolate, s.phase === 'build' ? 0.6 : 0.28);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.4 * p.f, 0, TAU); ctx.fill();
    }
  }
  if (scene.selected && s.towers.includes(scene.selected)) ring(scene.selected.x, scene.selected.y, R.reach(s, scene.selected), CANDY.cream);
  if (ghost) {
    const x = (hv.c + 0.5) * S, y = (hv.r + 0.5) * S;
    path(ctx, tilePts(v, hv.c * S, hv.r * S, S, S)); ctx.fillStyle = rgba(fits ? CANDY.lime : CANDY.cherry, 0.55); ctx.fill();
    const rg = R.reach(s, { kind: scene.picked, level: 1, x, y });
    if (rg) ring(x, y, rg, fits ? CANDY.cream : CANDY.cherry);
  }
  // Ants round the back show through as little dots.
  for (const { a, p, r } of back) {
    const q = v.project(p.x, p.y);
    ctx.fillStyle = rgba(ANT_COLOR[a.kind] ?? CANDY.chocolate, 0.4); ctx.beginPath(); ctx.arc(q.x, q.y, r * 0.45 * q.f, 0, TAU); ctx.fill();
    if (a.carry) { ctx.fillStyle = rgba(CANDY.cherry, 0.75); ctx.beginPath(); ctx.arc(q.x, q.y - r * 0.6 * q.f, 4 * q.f, 0, TAU); ctx.fill(); }
  }
  for (const o of things.filter((q) => q.seen).sort((a, b) => a.y - b.y)) o.draw();
  if (v.tree) goldRing(ctx, s, v, t, true);
  shots(ctx, { shots: s.shots.filter((q) => v.seen(q.kind === 'fizzer' ? q.fx + (q.tx - q.fx) * Math.min(1, q.t / q.flight) : q.x, q.kind === 'fizzer' ? q.fy + 10 + (q.ty - q.fy - 10) * Math.min(1, q.t / q.flight) : q.y)) }, v);
  for (const p of fx) {
    p.gx ??= p.x; p.gy ??= p.y;
    if (p.kind !== 'text' && !v.seen(p.gx, p.gy)) continue;
    const q = v.project(p.gx, p.gy), flat = p.kind === 'ring' || p.kind === 'gust' || p.kind === 'fizz';
    ctx.save(); ctx.translate(q.x, q.y); ctx.scale(q.f, q.f * (flat ? Math.max(0.35, q.n.z) : 1)); ctx.translate(-p.gx, -p.gy - (flat ? 0 : 18));
    drawFx(ctx, p); ctx.restore();
  }
  // The basket's round the back: a little sign points the way.
  for (const b of s.baskets) if (!v.seen(b.x, b.y)) {
    const way = delta(s, { x: v.yaw * v.big, y: b.y }, b).dx < 0 ? -1 : 1, x = v.cx + way * Math.min(W / 2 - 34, v.all * v.k + 30), y = v.cy;
    ball(ctx, x, y, 24, CANDY.cream, { line: 1.6 });
    ctx.save(); ctx.translate(x - way * 3, y + 2); ctx.scale(0.45, 0.45); basket(ctx, 0, 0, s.candies, t); ctx.restore();
    const m = x + way * (25 + Math.sin(t * 5) * 2);
    ctx.fillStyle = CANDY.lemon; ctx.beginPath(); ctx.moveTo(m, y - 7); ctx.lineTo(m + way * 9, y); ctx.lineTo(m, y + 7); ctx.closePath(); ctx.fill();
  }
  if (v.tree) snowfall(ctx, W, H, t);
  ctx.restore();
}

function path(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}
/** A patch of the ground, with its curved edges. */
function tilePts(v, x, y, w, h) {
  const out = [];
  for (const [ax, ay, bx, by] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) for (let i = 0; i < 3; i++) out.push(v.skin(x + w * (ax + (bx - ax) * i / 3), y + h * (ay + (by - ay) * i / 3)));
  return out;
}
function circle(s, v, x, y, r) {
  const w = widthAt(s, y);
  return Array.from({ length: 36 }, (_, i) => v.skin(x + (Math.cos(i / 36 * TAU) * r) / w, y + Math.sin(i / 36 * TAU) * r));
}

/** The ground you might see, in small patches, each lit by which way it faces: { z, pts, col }. */
function tiles(s, v) {
  const out = [], S = R.TILE, n = v.tube ? 3 : 1, skins = SKIN[s.globe];
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    const pair = skins[r < s.rows / 2 ? 0 : skins.length - 1], col = pair[(c + r) % 2];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const w = S / n, x = c * S + i * w, y = r * S + j * w, mid = v.skin(x + w / 2, y + w / 2);
      if (mid.n.z < (v.tube ? -0.2 : -0.3)) continue;
      const pts = v.tube ? [v.skin(x, y), v.skin(x + w, y), v.skin(x + w, y + w), v.skin(x, y + w)] : tilePts(v, x, y, S, S);
      if (!v.tube && !v.tree && pts.every((p) => p.z < 0)) continue;
      out.push({ z: v.tube ? mid.z : Math.max(0, mid.z), pts, col: lit(col, mid.n) });
    }
  }
  return out;
}
function lit(col, n) {
  const d = Math.round((n.x * LIGHT[0] + n.y * LIGHT[1] + n.z * LIGHT[2]) * 24) / 24; // (a few steps, so colours can be kept)
  const key = `${col}${d}`;
  if (!LIT.has(key)) LIT.set(key, d > 0.55 ? mix(col, '#ffffff', (d - 0.55) * 0.4) : mix(col, CANDY.blackberry, Math.min(0.5, (0.55 - d) * 0.36)));
  return LIT.get(key);
}
const LIT = new Map();

/** The whole ball, frosty white: its caps show at the top and bottom, where there are no tiles. */
function cap(ctx, v) {
  const r = v.big * v.k, g = ctx.createRadialGradient(v.cx - r * 0.4, v.cy - r * 0.5, r * 0.1, v.cx, v.cy, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, mix(CANDY.cream, CANDY.grape, 0.4));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v.cx, v.cy, r + 0.5, 0, TAU); ctx.fill();
}
/** Soft light and shade over the whole ball, and a darker edge. */
function glow(ctx, v) {
  const r = v.big * v.k;
  let g = ctx.createRadialGradient(v.cx - r * 0.42, v.cy - r * 0.48, 0, v.cx - r * 0.42, v.cy - r * 0.48, r * 0.62);
  g.addColorStop(0, rgba('#ffffff', 0.42)); g.addColorStop(1, rgba('#ffffff', 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v.cx, v.cy, r, 0, TAU); ctx.fill();
  g = ctx.createRadialGradient(v.cx - r * 0.2, v.cy - r * 0.24, r * 0.7, v.cx, v.cy, r * 1.02);
  g.addColorStop(0, rgba(CANDY.blackberry, 0)); g.addColorStop(1, rgba(CANDY.blackberry, 0.4));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v.cx, v.cy, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = shade(CANDY.bubblegum, 0.35); ctx.lineWidth = 2; ctx.stroke();
}
/** Craters on the moon; icing drips and sprinkles on the donut. */
function marks(ctx, s, v) {
  const dot = (x, y, r, col) => { if (!v.seen(x, y)) return; path(ctx, circle(s, v, x, y, r)); ctx.fillStyle = col; ctx.fill(); };
  if (s.globe === 'ball') {
    for (let i = 0; i < 26; i++) {
      const x = hash(i, 1, 71) * s.W, y = (0.06 + hash(i, 2, 71) * 0.88) * s.H, r = 7 + hash(i, 3, 71) * 13;
      if (v.project(x, y).n.z < 0.12) continue;
      dot(x, y, r, rgba(CANDY.strawberry, 0.4)); dot(x + 2, y + 2.5, r * 0.78, rgba(CANDY.berryRed, 0.22));
    }
    return;
  }
  for (let i = 0; i < 44; i++) { // the icing runs down over the outside edge
    const x = (i + 0.5) / 44 * s.W, r = 11 + hash(i, 4, 72) * 7;
    if (v.project(x, s.H / 2).n.z < 0.06) continue;
    dot(x, s.H / 2 + 3 + hash(i, 5, 72) * 12, r, lit(CANDY.bubblegum, v.project(x, s.H / 2).n));
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const x = hash(i, 1, 73) * s.W, y = hash(i, 2, 73) * s.H * 0.47, a = hash(i, 3, 73) * TAU;
    if (!v.seen(x, y)) continue;
    const p = v.skin(x - Math.cos(a) * 5, y - Math.sin(a) * 5), q = v.skin(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
    ctx.strokeStyle = rgba(SPRINKLES[i % SPRINKLES.length], 0.85); ctx.lineWidth = 3.6 * v.k; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
}

/** Deep space: stars that slide past as you turn, and home, very small. */
export function space(ctx, W, H, t, v) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(CANDY.blackberry, CANDY.licorice, 0.45)); g.addColorStop(0.55, CANDY.blackberry); g.addColorStop(1, mix(CANDY.grape, CANDY.blackberry, 0.55));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const slide = (x, far) => (((x * W - v.yaw * 90 * far) % W) + W) % W;
  for (let i = 0; i < 110; i++) { const far = 0.3 + hash(i, 5, 33) * 0.7; sparkle(ctx, slide(hash(i, 1, 33), far), hash(i, 2, 33) * H, 1 + far * 2.6, t * 1.3 + i, [CANDY.cream, CANDY.lemon, CANDY.sky][i % 3]); }
  const u = Math.min(1.2, Math.max(0.6, W / 1200));
  ctx.save(); ctx.translate(slide(0.12, 0.4), H * 0.3 + Math.sin(t * 0.4) * 4); ctx.scale(u * 0.5, u * 0.5); homeFarm(ctx); ctx.restore();
  ball(ctx, slide(0.9, 0.5), H * 0.24, 17 * u, CANDY.mint, { line: 1 });
}
