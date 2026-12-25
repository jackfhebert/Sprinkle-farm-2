// Sugar Ants: drawing Candy Rings. A planet with the basket on top, two
// striped candy rings going round it, and lanes of sugar dust in between.
import * as R from './round.js';
import { CANDY, EARTH } from '../art/palette.js';
import { ball, mix, oval, outline, shade, hash, shadow, tube } from '../art/kit.js';
import { looseCandy, anthill, basket, drawFx, drawTower, hpBar, rgba } from './scene.js';
import { shots, snail, stand, standOf, standingAnt } from './under.js';
import { space } from './roundworld.js';
import { LANES, PLANET, RING_HALF, bridgesOf, heightAt, makeOrbit, seat } from './orbit.js';

const TAU = Math.PI * 2;
const COLORS = [[CANDY.mint, mix(CANDY.mint, '#ffffff', 0.55)], [CANDY.tangerine, mix(CANDY.lemon, '#ffffff', 0.35)]];

export function drawRings(ctx, s, W, H, t, pad, scene, recoil, fx, jolt) {
  const v = makeOrbit(s, W, H, pad), k = v.k, mx = s.W / 2, my = s.H / 2;
  scene.tiltView = v;
  space(ctx, W, H, t, { yaw: t * 0.02 });
  ctx.save();
  ctx.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
  const loop = (x, y, r) => { const p = v.project(x, y); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * k, r * k * v.flat, 0, 0, TAU); };

  // The lanes: sugar dust.
  for (const r of LANES) {
    loop(mx, my, r); ctx.strokeStyle = rgba(CANDY.grape, 0.35); ctx.lineWidth = 26 * k * 0.9; ctx.stroke();
    ctx.setLineDash([2 * k, 9 * k]); ctx.lineCap = 'round'; ctx.strokeStyle = rgba(CANDY.cream, 0.4); ctx.lineWidth = 3 * k;
    for (const d of [-7, 6]) { loop(mx, my, r + d); ctx.lineDashOffset = r + d * 3; ctx.stroke(); }
    ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.lineCap = 'butt';
  }
  s.rings.forEach((o, q) => ring(ctx, s, v, o, COLORS[q], t));
  // Crumbs, the way they'll come next.
  if (s.phase !== 'won' && s.phase !== 'lost') for (const i of R.ringWays(s)) {
    const L = s.path.routes[i].length;
    for (let d = (t * 40) % 26; d < L - PLANET; d += 26) {
      const a = R.pointAt(s, d, i), p = v.project(a.x, a.y, heightAt(s, a.x, a.y));
      ctx.fillStyle = rgba(CANDY.cookie, s.phase === 'build' ? 0.95 : 0.35); ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * k, 0, TAU); ctx.fill();
    }
  }
  const patch = (x, y, r, col, dash) => { loop(x, y, r); ctx.fillStyle = rgba(col, 0.2); ctx.fill(); if (dash) ctx.setLineDash([6, 6]); ctx.strokeStyle = rgba(col, 0.85); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]); };
  for (const tw of s.towers) if (tw.kind === 'caramel') patch(tw.x, tw.y, R.spread(s, tw), CANDY.caramel, true);
  if (scene.selected && s.towers.includes(scene.selected)) patch(scene.selected.x, scene.selected.y, R.reach(s, scene.selected), CANDY.cream);
  // The places on the rings: they glow when there's a tower to put down.
  const on = scene.picked && s.phase !== 'won' && s.phase !== 'lost', hv = scene.hover;
  const rich = on && s.sugar >= R.TOWERS[scene.picked].cost;
  s.rings.forEach((o, q) => { for (let i = 0; i < o.n; i++) {
    if (R.towerOn(s, i, q)) continue;
    const p = seat(s, q, i);
    loop(p.x, p.y, 15); ctx.fillStyle = on && rich ? rgba(CANDY.lime, 0.45 + 0.2 * Math.sin(t * 4)) : rgba(CANDY.blackberry, 0.13); ctx.fill();
    if (on) { ctx.strokeStyle = rgba('#ffffff', 0.7); ctx.lineWidth = 1.5; ctx.stroke(); }
  } });

  const things = [];
  const put = (x, y, h, draw, z = y) => things.push({ z, draw: () => { const p = v.project(x, y, h); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k); draw(); ctx.restore(); } });
  things.push({ z: my, draw: () => planet(ctx, v, mx, my) });
  put(mx, my, PLANET, () => { ctx.scale(0.8, 0.8); basket(ctx, 0, -6, s.candies, t); }, my + 0.5);
  s.hills.forEach((h, i) => put(h.x, h.y, 0, () => { // (each on its own little rock)
    ctx.beginPath(); ctx.moveTo(-40, 6); ctx.quadraticCurveTo(-26, 34, 2, 40); ctx.quadraticCurveTo(28, 32, 40, 6); ctx.closePath();
    ctx.fillStyle = shade(EARTH.stone, 0.15); ctx.fill(); outline(ctx, EARTH.stone, 1.6);
    oval(ctx, 0, 6, 40, 13, EARTH.stone, { glossy: false, line: 1.6 });
    anthill(ctx, 0, -10, t, s, i === 0);
  }, h.y - 4));
  for (const b of new Set(s.level.ways.flatMap((w) => bridgesOf(w)).map((b) => JSON.stringify(b))).values()) {
    const { ring: q, a } = JSON.parse(b), r = s.rings[q].r;
    things.push({ z: my + Math.sin(a) * r - 3, draw: () => bridge(ctx, v, mx, my, a, r) });
  }
  const tower = (x, y, kind, o) => put(x, y, 0, () => { const lift = standOf(o); stand(ctx, lift, o.level); drawTower(ctx, kind, 0, -lift - 4, R.TILE, t, { level: o.level, aim: o.aim, recoil: recoil[o.id] ?? 0, deep: true }); });
  for (const tw of s.towers) tower(tw.x, tw.y, tw.kind, tw);
  if (on && rich && hv && R.canBuildHere(s, hv.c, hv.r, scene.picked)) {
    const p = seat(s, hv.r, hv.c), rg = R.reach(s, { kind: scene.picked, level: 1, ...p });
    if (rg) patch(p.x, p.y, rg, CANDY.cream);
    put(p.x, p.y, 0, () => { ctx.globalAlpha = 0.7; drawTower(ctx, scene.picked, 0, -4, R.TILE, t, { deep: true }); });
  }
  for (const l of s.loose) put(l.x, l.y, heightAt(s, l.x, l.y), () => looseCandy(ctx, 0, 0, l, t));
  for (const a of s.ants) {
    const p = R.antAt(s, a), r = R.ANTS[a.kind].r, hx = p.dx * a.dir, h = heightAt(s, p.x, p.y);
    put(p.x, p.y, h, () => {
      if (R.ANTS[a.kind].snail) { snail(ctx, r / 19, hx < 0 ? -1 : 1, t + a.wob * 3, { hide: a.hide > 0, carry: a.carry, id: a.id }); if (a.hp < a.max) hpBar(ctx, 0, -52, 40, a.hp / a.max); return; }
      standingAnt(ctx, r, a.kind, t + a.wob * 3, { hx: hx * 0.8, hy: p.dy * a.dir * 0.5, lift: 0, air: 0, carry: a.carry, id: a.id, hit: a.hit > 0, chew: false, shield: a.shield, doodling: a.doodling });
      if (a.slow < 1) { ctx.fillStyle = rgba(CANDY.caramel, 0.7); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.4, 0, 0, TAU); ctx.fill(); }
      if (a.hp < a.max) hpBar(ctx, 0, -r * 4 - (a.carry ? 12 * r / 11 : 0), Math.max(18, r * 2), a.hp / a.max);
    }, Math.hypot(p.x - mx, p.y - my) < PLANET ? my + 1 + (p.y - my) * 0.01 : p.y);
  }
  things.sort((a, b) => a.z - b.z);
  for (const o of things) o.draw();
  shots(ctx, s, v);
  for (const p of fx) {
    p.gx ??= p.x; p.gy ??= p.y;
    const flat = p.kind === 'ring' || p.kind === 'gust' || p.kind === 'fizz', q = v.project(p.gx, p.gy, flat ? 0 : heightAt(s, p.gx, p.gy));
    ctx.save(); ctx.translate(q.x, q.y); ctx.scale(k, flat ? k * v.flat : k); ctx.translate(-p.gx, -p.gy - (flat ? 0 : 18)); drawFx(ctx, p); ctx.restore();
  }
  ctx.restore();
}

/** One ring: a flat hoop of candy stripes, with a thick front edge and arrows for the way it turns. */
function ring(ctx, s, v, o, cols, t) {
  const c = v.project(s.W / 2, s.H / 2), k = v.k, r0 = (o.r - RING_HALF) * k, r1 = (o.r + RING_HALF) * k, f = v.flat, deep = 9 * k;
  ctx.fillStyle = shade(cols[0], 0.35); // the edge underneath
  ctx.beginPath(); ctx.ellipse(c.x, c.y + deep, r1, r1 * f, 0, 0, TAU); ctx.ellipse(c.x, c.y + deep, r0, r0 * f, 0, 0, TAU, true); ctx.fill('evenodd');
  const n = o.n * 2;
  for (let i = 0; i < n; i++) {
    const a = o.a + ((i - 0.5) / n) * TAU, b = a + TAU / n + 0.004;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, r1, r1 * f, 0, a, b); ctx.ellipse(c.x, c.y, r0, r0 * f, 0, b, a, true); ctx.closePath();
    ctx.fillStyle = cols[i % 2]; ctx.fill();
  }
  ctx.strokeStyle = shade(cols[0], 0.35); ctx.lineWidth = 1.8;
  for (const r of [r0, r1]) { ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * f, 0, 0, TAU); ctx.stroke(); }
  const way = Math.sign(o.speed);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4 * k; ctx.lineCap = ctx.lineJoin = 'round';
  for (let i = 0; i < o.n; i += 3) { // little arrows between the places
    const a = o.a + ((i + 0.5) / o.n) * TAU, p = (d, r) => v.project(s.W / 2 + Math.cos(a + d) * r, s.H / 2 + Math.sin(a + d) * r);
    const w = (7 / o.r) * way, q = [p(-w, o.r - 8), p(w, o.r), p(-w, o.r + 8)];
    ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); ctx.lineTo(q[1].x, q[1].y); ctx.lineTo(q[2].x, q[2].y); ctx.stroke();
  }
}

function planet(ctx, v, x, y) {
  const c = v.project(x, y), r = PLANET * v.k;
  shadow(ctx, c.x + 6 * v.k, c.y + r * 0.55, r * 1.1, r * 0.5, 0.3);
  ball(ctx, c.x, c.y, r, CANDY.grape, { line: 1.8 });
  ctx.save(); ctx.beginPath(); ctx.arc(c.x, c.y, r - 1, 0, TAU); ctx.clip();
  for (const [dy, h, col] of [[-0.42, 0.16, CANDY.bubblegum], [0.02, 0.22, CANDY.sky], [0.5, 0.18, CANDY.bubblegum]]) {
    ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = h * r; ctx.beginPath(); ctx.ellipse(c.x, c.y + (dy - 0.25) * r, r * 1.05, r * 0.36, 0, 0.1, Math.PI - 0.1); ctx.stroke();
  }
  for (let i = 0; i < 9; i++) { ctx.fillStyle = rgba('#ffffff', 0.3); ctx.beginPath(); ctx.arc(c.x + (hash(i, 1, 81) - 0.5) * r * 1.7, c.y + (hash(i, 2, 81) - 0.5) * r * 1.7, 1.6 * v.k, 0, TAU); ctx.fill(); }
  ctx.restore();
}

/** A humpbacked biscuit bridge over a ring; the towers roll by underneath. */
function bridge(ctx, v, mx, my, a, r) {
  const far = RING_HALF + 10, side = 12, nx = -Math.sin(a) * side, ny = Math.cos(a) * side;
  const p = (d, m) => { const q = r + d; return v.project(mx + Math.cos(a) * q + nx * m, my + Math.sin(a) * q + ny * m, Math.cos((d / far) * Math.PI / 2) * 30); };
  const n = 8, steps = Array.from({ length: n + 1 }, (_, i) => -far + (2 * far * i) / n);
  for (let i = 0; i < n; i++) {
    const q = [p(steps[i], -1), p(steps[i + 1], -1), p(steps[i + 1], 1), p(steps[i], 1)];
    ctx.beginPath(); q.forEach((o, j) => (j ? ctx.lineTo(o.x, o.y) : ctx.moveTo(o.x, o.y))); ctx.closePath();
    ctx.fillStyle = i % 2 ? CANDY.cookie : CANDY.peanut; ctx.fill(); ctx.strokeStyle = shade(CANDY.cookie, 0.35); ctx.lineWidth = 1; ctx.stroke();
  }
  for (const m of [-1, 1]) tube(ctx, () => { ctx.beginPath(); steps.forEach((d, i) => { const q = p(d, m); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }); }, CANDY.cherry, 3.2 * v.k);
}
