// Sugar Ants: drawing the Underneath, the world under the picnic. The board
// tips back so it has a near side and a far side, and everything on it stands
// up like a pop-up book: ants on their back legs, towers on cake stands, and
// big odd things in the way. Beyond the edge, bits of the farm float past,
// not quite the right size.
import { drawGift } from './xmasart.js';
import * as R from './round.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, sparkle, hash, shadow, gloss, tube, rrect, poly } from '../art/kit.js';
import { eyes } from '../art/disasters.js';
import { drawBee, drawDust } from './truceart.js';
import { DUST_WIDE } from './pollen.js';
import { makeTilt } from './tilt.js';
import { space } from './roundworld.js';
import { FLAT, catapult, crumbly, doughnut, door, drawbridge, footprints, kit, lobs, mound, ram, riverbed, stars, thought } from './bigboard.js';
import { balloon, balloonLift, bandKit, coatAnt, nightfall, snowball, sunrise, tune, woollyHat } from './crowd.js';
import { ANT_COLOR, CANDY_COLORS, THEMES, anthill, basket, hive, looseCandy, drawFx, drawRock, drawTower, gumdrop, hpBar, rgba } from './scene.js';

const TAU = Math.PI * 2;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
/** Up past full size and back: how things pop up. */
const spring = (v) => { const k = clamp(v); return k === 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };

export const TIP_SECS = 5; // the ground takes this long to tip up
export const FOLD_SECS = 4; // and this long to fold flat again, at the very end
export const layerHigh = (s) => (s.tall ? 35 : 38); // the Pop-Up Cake: how high each layer is
const SIZES = { '-1': 0.62, 0: 1, 1: 1.5 }, TOWER_SIZES = { '-1': 0.74, 0: 1, 1: 1.32 }; // Big and Small: how big things look
export const TALL = { cup: 78, mushroom: 84, books: 66, clock: 112, cane: 104, house: 76, candle: 74, bigcup: 74, smallcup: 40, crystal: 60 }; // how high the odd things stand
const KINDS = ['cup', 'mushroom', 'books', 'clock', 'cane'];
/** What the i-th odd thing on the board is: some of each, starting somewhere new each game. */
export const thingKind = (s, i) => { const from = SETS[s.level.look] ?? KINDS; return from[(i + (s.seed ?? 0)) % from.length]; };
/** Each corner of the Underneath: two tile colours, and the sky from top to bottom. */
const LOOKS = {
  river: { tiles: [mix(CANDY.lime, '#ffffff', 0.4), mix(CANDY.mint, '#ffffff', 0.55)], sky: [mix(CANDY.blueberry, CANDY.blackberry, 0.35), mix(CANDY.blueberry, CANDY.sky, 0.3), mix(CANDY.sky, CANDY.mint, 0.4)] },
  clever: { tiles: [mix(CANDY.lemon, '#ffffff', 0.5), mix(CANDY.lime, '#ffffff', 0.6)], sky: [mix(CANDY.mint, CANDY.blackberry, 0.6), mix(CANDY.mint, CANDY.blueberry, 0.45), mix(CANDY.lemon, CANDY.mint, 0.5)] },
  siege: { tiles: [mix(CANDY.grape, '#ffffff', 0.6), mix(CANDY.sky, '#ffffff', 0.62)], sky: [CANDY.blackberry, mix(CANDY.berryRed, CANDY.blackberry, 0.55), mix(CANDY.tangerine, CANDY.berryRed, 0.4)] },
  horde: { tiles: [mix(CANDY.tangerine, '#ffffff', 0.6), mix(CANDY.cream, CANDY.peanut, 0.35)], sky: [CANDY.blackberry, mix(CANDY.grape, CANDY.blackberry, 0.4), mix(CANDY.strawberry, CANDY.tangerine, 0.45)] },
  endless: { tiles: [mix(CANDY.bubblegum, '#ffffff', 0.5), mix(CANDY.lemon, '#ffffff', 0.55)], sky: [mix(CANDY.berryRed, CANDY.blackberry, 0.5), mix(CANDY.strawberry, CANDY.blackberry, 0.3), mix(CANDY.tangerine, CANDY.strawberry, 0.4)] },
  nighthorde: { tiles: [mix(CANDY.blueberry, '#ffffff', 0.45), mix(CANDY.grape, '#ffffff', 0.55)], sky: [CANDY.blackberry, mix(CANDY.blueberry, CANDY.blackberry, 0.6), mix(CANDY.blueberry, CANDY.grape, 0.4)] },
  double: { tiles: [mix(CANDY.mint, '#ffffff', 0.45), mix(CANDY.lemon, '#ffffff', 0.55)], sky: [mix(CANDY.blueberry, CANDY.blackberry, 0.5), mix(CANDY.mint, CANDY.blueberry, 0.5), mix(CANDY.mint, CANDY.lemon, 0.4)] },
  everywhere: { tiles: [mix(CANDY.lime, '#ffffff', 0.45), mix(CANDY.sky, '#ffffff', 0.55)], sky: [mix(CANDY.grape, CANDY.blackberry, 0.4), mix(CANDY.grape, CANDY.sky, 0.4), mix(CANDY.sky, CANDY.lime, 0.4)] },
  under: { tiles: [mix(CANDY.grape, '#ffffff', 0.45), mix(CANDY.cream, CANDY.bubblegum, 0.18)], sky: [CANDY.blackberry, mix(CANDY.grape, CANDY.blackberry, 0.45), mix(CANDY.strawberry, CANDY.grape, 0.5)] },
  rain: { tiles: [mix(CANDY.sky, '#ffffff', 0.35), mix(CANDY.mint, '#ffffff', 0.55)], sky: [mix(CANDY.blueberry, CANDY.licorice, 0.55), mix(CANDY.blueberry, CANDY.licorice, 0.25), mix(CANDY.sky, CANDY.blueberry, 0.4)] },
  snail: { tiles: [mix(CANDY.pistachio, '#ffffff', 0.25), mix(CANDY.vanilla, '#ffffff', 0.3)], sky: [mix(CANDY.mint, CANDY.blackberry, 0.65), mix(CANDY.mint, CANDY.blueberry, 0.4), mix(CANDY.lemon, CANDY.tangerine, 0.4)] },
  size: { tiles: [mix(CANDY.lemon, '#ffffff', 0.45), mix(CANDY.cream, '#ffffff', 0.35)], sky: [mix(CANDY.tangerine, CANDY.blackberry, 0.72), mix(CANDY.strawberry, CANDY.blackberry, 0.45), mix(CANDY.tangerine, CANDY.strawberry, 0.35)] },
  court: { tiles: [mix(CANDY.lemon, '#ffffff', 0.45), mix(CANDY.gold, '#ffffff', 0.5)], sky: [mix(CANDY.grape, CANDY.blackberry, 0.3), mix(CANDY.strawberry, CANDY.tangerine, 0.4), mix(CANDY.lemon, CANDY.tangerine, 0.4)] },
  cake: { tiles: [mix(CANDY.sky, '#ffffff', 0.55), '#ffffff'], sky: [CANDY.blackberry, mix(CANDY.blueberry, CANDY.grape, 0.4), mix(CANDY.bubblegum, CANDY.grape, 0.25)] },
  lift: { tiles: [mix(CANDY.blueberry, '#ffffff', 0.5), mix(CANDY.grape, '#ffffff', 0.68)], sky: [CANDY.blackberry, mix(CANDY.blueberry, CANDY.blackberry, 0.5), CANDY.blueberry] },
  hop: { tiles: [mix(CANDY.grape, '#ffffff', 0.62), mix(CANDY.cream, CANDY.grape, 0.16)], sky: [CANDY.blackberry, CANDY.blackberry, CANDY.blackberry] },
  waltz: { tiles: [mix(CANDY.bubblegum, '#ffffff', 0.55), mix(CANDY.sky, '#ffffff', 0.6)], sky: [CANDY.blackberry, CANDY.blackberry, CANDY.blackberry] },
  gulp: { tiles: [mix(CANDY.lemon, '#ffffff', 0.35), mix(CANDY.tangerine, '#ffffff', 0.6)], sky: [CANDY.blackberry, CANDY.blackberry, CANDY.blackberry] },
  worm: { tiles: [mix(CANDY.mint, '#ffffff', 0.35), mix(CANDY.sky, '#ffffff', 0.6)], sky: [CANDY.blackberry, CANDY.blackberry, CANDY.blackberry] },
  fall: { tiles: [CANDY.grape, CANDY.cream], sky: [CANDY.blackberry, mix(CANDY.blackberry, CANDY.licorice, 0.5), CANDY.blackberry] },
};
const lookOf = (s) => LOOKS[s.level.look] ?? LOOKS.under;
const RIDE_H = 78;   // how high the giant snail's saddles are
const SETS = { court: ['candle', 'books', 'clock'], endless: ['cane', 'candle', 'cup', 'cane'], nighthorde: ['crystal', 'mushroom', 'candle'], double: ['cup', 'cane', 'mushroom', 'books'], moonhorde: ['crystal', 'mushroom', 'crystal', 'cane'], everywhere: ['mushroom', 'cane', 'cup', 'house'], river: ['mushroom', 'cane', 'house', 'mushroom'], clever: ['books', 'cup', 'clock', 'books'], siege: ['cane', 'candle', 'crystal'], horde: ['mushroom', 'cane', 'candle', 'cup'], snail: ['house', 'mushroom', 'house', 'cane'], size: ['bigcup', 'smallcup', 'mushroom', 'smallcup', 'bigcup', 'books'], cake: ['candle'], worm: ['crystal', 'mushroom', 'clock', 'cane'], hop: ['crystal', 'cane', 'mushroom'], waltz: ['crystal', 'cane', 'cup', 'candle'], gulp: ['candle', 'crystal', 'mushroom', 'cup'], moon: ['crystal', 'mushroom', 'crystal', 'cane'], donut: ['crystal', 'candle', 'cane'] };

/** How high a tower's cake stand is. */
export const standOf = (t) => (FLAT.has(t.kind) ? 0 : 12 + (t.level - 1) * 10);

/** Which tower or tile is at this point of the screen? (a tower's whole body counts, unless you're placing one) */
export function pickCell(s, tilt, sx, sy, placing) {
  if (s.globe) {
    if (!placing) {
      let best = null, near = Infinity;
      for (const t of s.towers) {
        if (!tilt.seen(t.x, t.y)) continue;
        const p = tilt.project(t.x, t.y), a = tilt.lean(t.x, t.y), up = 9 + standOf(t) / 2;
        const off = Math.hypot(sx - p.x - Math.sin(a) * up * p.f, sy - p.y + Math.cos(a) * up * p.f) / p.f;
        if (off < 28 + standOf(t) / 3 && off < near) { near = off; best = t; }
      }
      if (best) return [best.c, best.r];
    }
    const g = tilt.unproject(sx, sy);
    return g && g.y >= 0 && g.y < s.H ? R.cellAt(g.x, g.y) : [-1, -1];
  }
  if (s.ride) for (const i of [0, 1]) {
    const q = R.ridePoint(s, i), p = tilt.project(q.x, q.y, RIDE_H);
    if ((placing || R.towerOn(s, R.RIDE + i, 0)) && Math.abs(sx - p.x) < 28 * p.f && sy < p.y + 14 * p.f && sy > p.y - 46 * p.f) return [R.RIDE + i, 0];
  }
  if (!placing) {
    // (where they overlap, the one whose middle is nearest the tap)
    let best = null, near = Infinity;
    for (const t of s.towers) {
      if (t.c >= R.RIDE) continue;
      const z = TOWER_SIZES[R.sizeAt(s, t.c, t.r)], p = tilt.project(t.x, t.y), up = (36 + standOf(t)) * z;
      if (Math.abs(sx - p.x) > 22 * z * p.f || sy > p.y + 16 * p.f || sy < p.y - up * p.f) continue;
      const off = Math.hypot(sx - p.x, sy - (p.y - (up / 2 - 8) * p.f));
      if (off < near) { near = off; best = t; }
    }
    if (best) return [best.c, best.r];
  }
  const g = tilt.unproject(sx, sy);
  return R.cellAt(g.x, g.y);
}

/** A ring on the ground, as the tilted view sees it. */
export function ground(ctx, tilt, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const p = tilt.project(x + Math.cos((i / 36) * TAU) * r, y + Math.sin((i / 36) * TAU) * r);
    if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
}
export function quad(ctx, tilt, x0, y0, x1, y1, h = 0) {
  const ps = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => tilt.project(x, y, h));
  ctx.beginPath();
  ps.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** The whole Underneath. T: 0..1 through the tipping (1 once it's done). */
export function drawUnder(ctx, s, W, H, t, pad, scene, recoil, fx, T, jolt) {
  const amount = smooth((T - 0.08) / 0.6), dusk = smooth((T - 0.1) / 0.6);
  const tilt = s.heights ? hilly(s, makeTilt(s, W, H, pad, amount), layerHigh(s) * spring(scene.rise)) : makeTilt(s, W, H, pad, amount, scene.look(s, W, H));
  scene.tiltView = tilt;
  if (s.level.fall) shaft(ctx, W, H, t, tilt, s); else if (s.voids || s.craters || s.gulps) space(ctx, W, H, t, { yaw: t * 0.02 }); else if (s.level.lift) flying(ctx, s, W, H, t, tilt, scene); else sky(ctx, W, H, t, dusk, lookOf(s));
  if (R.isNight(s)) sunrise(ctx, s, W, H, t);
  ctx.save();
  const rumble = T < 1 ? Math.sin(clamp(T / 0.8) * Math.PI) * 5 : 0;
  ctx.translate((Math.random() - 0.5) * (jolt + rumble), (Math.random() - 0.5) * (jolt + rumble));
  if (s.level.fall) for (const f of [...s.floats].sort((a, b) => a.r + a.h - b.r - b.h)) furniture(ctx, tilt, f, t);
  else if (s.level.isles) isles(ctx, s, tilt); else board(ctx, s, tilt.flat ?? tilt, t, T, dusk);
  crumbly(ctx, s, tilt);
  riverbed(ctx, s, tilt, t);
  if (s.craters) pits(ctx, s, tilt);
  if (s.gulps) { for (const g of s.gulps) slurp(ctx, s, tilt, t, g); taffy(ctx, s, tilt, t); }
  if (s.holes) swirls(ctx, s, tilt, t, scene);
  if (s.heights) cake(ctx, s, tilt, dusk);
  if (s.grow) patches(ctx, s, tilt, t, dusk);
  wetAndSlimy(ctx, s, tilt, t);
  const S = R.TILE;
  // The way they'll come: crumbs along the ground.
  if (T >= 1 && s.phase !== 'won' && s.phase !== 'lost') {
    for (const tr of R.openTrails(s)) {
      if (tr.pts) { // the way down, and the way back up
        tr.pts.forEach((q, i) => {
          if ((i + Math.floor(t * 5)) % 5) return;
          const p = tilt.project(q.x, q.y);
          ctx.fillStyle = rgba(q.dir > 0 ? CANDY.cream : CANDY.strawberry, s.phase === 'build' ? 0.85 : 0.35);
          ctx.beginPath(); ctx.arc(p.x, p.y, 3.4 * p.f, 0, TAU); ctx.fill();
        });
        continue;
      }
      const n = tr.cells.length - 1;
      for (let d = (t * 1.1) % 0.6; d < n; d += 0.6) {
        const i = Math.floor(d), a = tr.cells[i], b = tr.cells[i + 1], m = d - i;
        if (s.holes && R.farEnd(s, ...a)?.join() === b.join()) continue; // (that bit's through a swirl)
        const p = tilt.project((a[0] + (b[0] - a[0]) * m + 0.5) * S, (a[1] + (b[1] - a[1]) * m + 0.5) * S);
        ctx.fillStyle = rgba(tr.shut ? CANDY.cherry : CANDY.chocolate, s.phase === 'build' ? 0.55 : 0.25);
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 4 * p.f, 2.6 * p.f, 0, 0, TAU); ctx.fill();
      }
    }
  }
  tune(ctx, s, tilt, t);
  if (T >= 1 && s.level.wits) footprints(ctx, s, tilt, t);
  for (const tw of s.towers) {
    if (tw.kind !== 'caramel') continue;
    ground(ctx, tilt, tw.x, tw.y, R.spread(s, tw));
    ctx.fillStyle = rgba(CANDY.caramel, 0.22); ctx.fill();
    ctx.setLineDash([6, 6]); ctx.strokeStyle = rgba(CANDY.toffee, 0.6); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  }
  for (const tw of s.towers) if (tw.kind === 'umbrella') {
    ground(ctx, tilt, tw.x, tw.y, R.towerStats('umbrella', tw.level).range);
    ctx.fillStyle = rgba(CANDY.lemon, 0.2); ctx.fill(); ctx.setLineDash([3, 7]); ctx.strokeStyle = rgba(CANDY.cream, 0.95); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  }
  const reachRing = (x, y, r, color) => { ground(ctx, tilt, x, y, r); ctx.fillStyle = rgba(color, 0.2); ctx.fill(); ctx.strokeStyle = rgba(color, 0.85); ctx.lineWidth = 2; ctx.stroke(); };
  if (scene.selected && s.towers.includes(scene.selected)) reachRing(scene.selected.x, scene.selected.y, R.reach(s, scene.selected), CANDY.cream);
  const hv = scene.hover;
  const ghost = scene.picked && hv && T >= 1 && s.phase !== 'won' && s.phase !== 'lost' && hv.c >= 0 && hv.r >= 0 && hv.c < s.cols && hv.r < s.rows && !R.towerOn(s, hv.c, hv.r);
  const fits = ghost && R.canBuildHere(s, hv.c, hv.r, scene.picked) && s.sugar >= R.TOWERS[scene.picked].cost && R.towersLeft(s) > 0;
  if (ghost) {
    const x = (hv.c + 0.5) * S, y = (hv.r + 0.5) * S;
    quad(ctx, tilt, hv.c * S + 1, hv.r * S + 1, (hv.c + 1) * S - 1, (hv.r + 1) * S - 1);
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
  /** The cake's layers in front of something at (x, y), as shapes on the screen. */
  const inFront = (x, y) => (s.heights ? blocks(s).filter((b) => b.y0 > y && b.h > R.groundAt(s, x, y) + 0.01 && x > b.x0 - S && x < b.x1 + S) : []);
  /** Draw it with whatever's behind the cake cut away. */
  const behind = (x, y, draw) => {
    const front = inFront(x, y);
    if (!front.length || tilt.amount < 0.03) return draw();
    ctx.save();
    for (const b of front) {
      const [p, q, q1, p1] = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map(([u, v]) => tilt.flat.project(u, v, b.h * tilt.high));
      ctx.beginPath(); ctx.rect(-50, -50, W + 100, H + 100);
      ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.lineTo(q1.x, q1.y); ctx.lineTo(p1.x, p1.y); ctx.closePath();
      ctx.clip('evenodd');
    }
    draw(); ctx.restore();
  };
  for (const m of s.mounds) things.push({ y: -1, draw: () => mound(ctx, s, tilt, t, m) });
  if (s.mound) for (const h of s.hills) { const m = s.mounds.reduce((p, q) => (Math.hypot(q.x - h.x, q.y - h.y) < Math.hypot(p.x - h.x, p.y - h.y) ? q : p)); things.push({ y: h.y - 14, draw: () => at(h.x, h.y - 10, () => door(ctx, t, m.x < h.x ? 1 : -1)) }); }
  for (const h of s.mound ? [] : s.hills) things.push({ y: h.y - 4, draw: () => at(h.x, h.y, () => (s.level.hive ? hive : anthill)(ctx, 0, -8, t, s, h === s.hills[0]), flop(popped(h.x))) });
  const bs = s.baskets;
  bs.forEach((b, i) => things.push({ y: b.y, draw: () => at(b.x, b.y, () => basket(ctx, 0, -8, s.piles ? s.piles[i] : Math.floor(s.candies / bs.length) + (i < s.candies % bs.length ? 1 : 0), t), flop(popped(b.x + 3))) }));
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
    if (tw.c >= R.RIDE) {
      things.push({ y: tw.y + 1, draw: () => at(tw.x, tw.y, () => drawTower(ctx, tw.kind, 0, -RIDE_H - 8, S, t, { level: tw.level, aim: tw.aim, deep: true, chewed: 0 })) });
      continue;
    }
    const k = popped(tw.id), lift = standOf(tw) * (k < 0.3 ? 0 : spring((k - 0.3) / 0.7)) + (scene.drift ?? 0) * (4 + Math.sin(t * 2.4 + tw.id) * 3);
    const drip = s.level.melt ? tw.melt ?? 0 : 0;
    const z = TOWER_SIZES[R.sizeAt(s, tw.c, tw.r)];
    tallOnes.push({ x: tw.x, y: tw.y, h: (tw.kind === 'cookie' ? 8 : FLAT.has(tw.kind) ? 26 : 34 + lift) * z, w: 22 * z });
    things.push({ y: tw.y, draw: () => behind(tw.x, tw.y, () => at(tw.x, tw.y, () => {
      ctx.scale(z, z);
      if (!FLAT.has(tw.kind)) stand(ctx, lift, tw.level);
      if (drip > 0) { // running down into a pink puddle
        ctx.fillStyle = rgba(CANDY.strawberry, 0.75);
        ctx.beginPath(); ctx.ellipse(0, 8, 16 + 20 * drip, 6 + 8 * drip, 0, 0, TAU); ctx.fill();
        for (const x of [-9, 0, 8]) { rrect(ctx, x - 2.5, -lift, 5, (lift + 8) * (0.3 + 0.7 * drip), 2.5); ctx.fill(); }
        ctx.translate(0, -lift); ctx.scale(1 + drip * 0.25, 1 - drip * 0.45); ctx.translate(0, lift);
      }
      drawTower(ctx, tw.kind, 0, -lift - 4, S, t, { level: tw.level, aim: tw.aim, playing: tw.playing && s.phase === 'wave', recoil: recoil[`${tw.x},${tw.y}`] ?? 0, chewed: tw.chewer ? Math.max(0.05, tw.chewed ?? 0) : 0, deep: true, shut: tw.shut, left: tw.left });
      if (tw.dazed) stars(ctx, -lift - 44, t);
    }, flop(k))) });
  }
  if (ghost && fits) things.push({ y: (hv.r + 0.5) * S, draw: () => { ctx.save(); ctx.globalAlpha = 0.7; at((hv.c + 0.5) * S, (hv.r + 0.5) * S, () => { const z = TOWER_SIZES[R.sizeAt(s, hv.c, hv.r)]; ctx.scale(z, z); drawTower(ctx, scene.picked, 0, -4, S, t, { deep: true }); }); ctx.restore(); } });
  if (s.ride) {
    const q = s.ride;
    things.push({ y: q.y, draw: () => at(q.x, q.y, () => {
      giantSnail(ctx, Math.sign((q.b.x - q.a.x) * q.dir) || 1, t);
      if (scene.picked && scene.picked !== 'wafer') for (const i of [0, 1]) if (!R.towerOn(s, R.RIDE + i, 0)) {
        ctx.fillStyle = rgba(CANDY.lime, 0.5 + 0.3 * Math.sin(t * 5)); ctx.beginPath(); ctx.ellipse((i ? 1 : -1) * R.RIDE_GAP, -RIDE_H, 21, 9, 0, 0, TAU); ctx.fill();
      }
    }) });
  }
  if (s.bridge) {
    scene.lift = clamp((scene.lift ?? 0) + (s.bridge.up ? 0.09 : -0.07));
    things.push({ y: (Math.max(...s.bridge.tiles.map((b) => b[1])) + 0.12) * S, draw: () => drawbridge(ctx, s, tilt, t, smooth(scene.lift)) });
  }
  for (const d of s.dust ?? []) things.push({ y: d.y + 30, draw: () => at(d.x, d.y, () => drawDust(ctx, { ...d, x: 0, y: -10 }, DUST_WIDE * 0.85, t)) });
  for (const l of s.loose) things.push({ y: l.y, draw: () => behind(l.x, l.y, () => at(l.x, l.y, () => looseCandy(ctx, 0, 0, l, t))) });
  for (const g of s.gulps ?? []) things.push({ y: g.y + 8, draw: () => at(g.x, g.y, () => { const z = g.reach / R.GULP_REACH; ctx.scale(z, z); sleepyHole(ctx, s, t, scene, g); }) });
  for (const a of s.ants) if (a.sling?.r) for (let i = 1; i < 16; i++) { // a sugary comet tail
    const w = a.sling.w - i * 0.1, x = a.sling.g.x + Math.cos(w) * a.sling.r, y = a.sling.g.y + Math.sin(w) * a.sling.r;
    things.push({ y: y - 1, draw: () => at(x, y, () => { ctx.fillStyle = rgba([CANDY.lemon, CANDY.bubblegum, CANDY.sky][i % 3], 0.95 - i * 0.05); ctx.beginPath(); ctx.arc(0, -14, 12 - i * 0.6, 0, TAU); ctx.fill(); }) });
  }
  scene.drift = clamp((scene.drift ?? 0) + (R.floating(s) ? 0.05 : -0.08));
  const ants = s.ants.filter((a) => !a.tummy).map((a) => {
    const p = R.antAt(s, a), r = R.ANTS[a.kind].r * SIZES[a.size ?? 0];
    const hx = p.dx * a.dir, hy = p.dy * a.dir;
    // A hopper going over a tower goes up and over.
    let up = 0;
    if (R.ANTS[a.kind].hop && !s.craters) for (const tw of s.towers) up = Math.max(up, 1 - Math.hypot(tw.x - p.x, tw.y - p.y) / (S * 0.95));
    let lift = up > 0 ? Math.sin(Math.min(1, up * 1.4) * Math.PI / 2) * 62 : 0;
    if (scene.drift > 0) lift = Math.max(lift, scene.drift * (54 + Math.sin(t * 2 + a.id) * 8)); // (no gravity: up they go, over everything)
    if (R.ANTS[a.kind].balloon) lift = Math.max(lift, balloonLift(s, a, t));
    if (a.climb) lift = 34;
    if (a.leap) lift = Math.sin(a.k * Math.PI) * 74;
    if (a.fling) lift = Math.sin(a.k * Math.PI) * (a.fling.whee ? 70 : 120) + (a.fling.whee ? 0 : (1 - a.k) * 30);
    const near = a.sink ?? 1; // (smaller and smaller, going in)
    return { a, p, r, lift, draw: () => at(p.x, p.y, () => {
      if (near < 1) ctx.scale(0.3 + 0.7 * near, 0.3 + 0.7 * near);
      if (R.ANTS[a.kind].snail) { if (lift) { shadow(ctx, 6, 4, r, r * 0.35, 0.2); ctx.translate(0, -lift); } snail(ctx, r / 19, hx < 0 ? -1 : 1, t + a.wob * 3, { hide: a.hide > 0, carry: a.carry, id: a.id }); if (a.hp < a.max) hpBar(ctx, 0, -52, 40, a.hp / a.max); return; }
      if (a.kind === 'ram' || a.kind === 'catapult') {
        ctx.save(); ctx.scale(r / 20, r / 20);
        if (a.kind === 'ram') ram(ctx, t + a.wob, { hx, carry: a.carry, id: a.id });
        else catapult(ctx, t + a.wob, { hx, carry: a.carry, id: a.id, ammo: a.ammo, rolling: !a.aiming || !a.ammo || a.dir < 0, pull: a.aiming ? 1 - Math.max(0, a.wind - R.LOB_EVERY * 0.8) / (R.LOB_EVERY * 0.2) : 0.9 });
        ctx.restore();
        if (a.hp < a.max) hpBar(ctx, 0, -66, 40, a.hp / a.max);
        return;
      }
      const swim = a.bath || (s.ford?.open && R.wading(s, ...R.cellAt(p.x, p.y)));
      if (swim) { // up to the middle in syrup
        ctx.save(); ctx.beginPath(); ctx.rect(-60, -140, 120, 140 - r * 0.6); ctx.clip(); ctx.translate(0, r * (a.bath ? 0.9 + Math.sin(t * 5 + a.id) * 0.15 : 0.8));
        standingAnt(ctx, r, a.kind, t + a.wob * 3, { hx, hy: a.bath ? 0.2 : hy, carry: a.carry, id: a.id, hit: a.hit > 0 || Boolean(a.bath), shield: a.shield });
        ctx.restore();
        if (a.bath) doughnut(ctx, r);
        else { ctx.strokeStyle = rgba('#ffffff', 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -r * 0.5, r * (1 + Math.sin(t * 6 + a.id) * 0.15), r * 0.4, 0, 0, TAU); ctx.stroke(); }
        if (a.hp < a.max) hpBar(ctx, 0, -r * 3.4, Math.max(18, r * 2), a.hp / a.max);
        return;
      }
      if (R.ANTS[a.kind].wings) { // a bee, stomping up the steps
        if (lift) shadow(ctx, 4, 3, r, r * 0.4, 0.2);
        const up = -lift - r * 0.7, way = Math.atan2(hy * 0.8, hx);
        drawBee(ctx, 0, up, way, r * 1.25, t + a.wob * 3, { hit: a.hit, kind: a.kind, judge: a.kind === 'judge', stamping: a.stamping, nap: a.nap, lift: lift ? 1 : 0, wax: a.wax > 0 ? a.wax / (R.ANTS[a.kind].wax * s.level.tough) : 0 });
        for (let i = 0; i < a.carry; i++) gumdrop(ctx, -Math.cos(way) * 6 + i * 6, up - r * 1.1, 6.5, CANDY_COLORS[(a.id + i) % CANDY_COLORS.length]);
        if (a.hp < a.max) hpBar(ctx, 0, -r * 3 - lift, Math.max(18, r * 2), a.hp / a.max);
        return;
      }
      const air = Boolean(s.level.fall);
      standingAnt(ctx, r, a.kind, t + a.wob * 3, { hx: air ? hx * 0.6 : hx, hy: air ? 0 : hy, lift, air: air ? a.dir : 0, carry: a.carry, id: a.id, hit: a.hit > 0, chew: Boolean(a.chew || a.munching || a.building), shield: a.shield, doodling: a.doodling, balloon: a.balloon, rolled: a.rolled });
      if (a.fooled || a.munching) thought(ctx, a, r, t);
      if (a.slow < 1) { ctx.fillStyle = rgba(CANDY.caramel, 0.7); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.4, 0, 0, TAU); ctx.fill(); }
      if (a.hp < a.max) hpBar(ctx, 0, -r * 4 - lift - (a.carry ? 12 * r / 11 : 0), Math.max(18, r * 2), a.hp / a.max);
    }) };
  });
  for (const o of ants) things.push({ y: o.p.y, draw: () => behind(o.p.x, o.p.y, o.draw) });
  things.sort((a, b) => a.y - b.y);
  for (const th of things) th.draw();
  // Ants behind something tall still show through, softly.
  for (const o of ants) {
    if (o.lift > 20) continue;
    const q = tilt.project(o.p.x, o.p.y);
    const hidden = inFront(o.p.x, o.p.y).some((b) => tilt.flat.project(b.x0, b.y0, b.h * tilt.high).y < q.y) || tallOnes.some((b) => {
      if (b.y <= o.p.y) return false;
      const w = tilt.project(b.x, b.y);
      return Math.abs(w.x - q.x) < (b.w + o.r * 0.4) * w.f && q.y - o.r * 1.2 * q.f > w.y - b.h * w.f;
    });
    if (hidden) { ctx.save(); ctx.globalAlpha = 0.42; o.draw(); ctx.restore(); }
  }
  if (s.level.winds) wind(ctx, s, tilt, t);
  if (R.isNight(s)) nightfall(ctx, s, tilt, W, H);
  shots(ctx, s, tilt);
  if (s.lobs.length) lobs(ctx, s, tilt, t);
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
  if (s.level.melt) rain(ctx, s, W, H, t);
}

/** The same view, but everything stands on the cake's layers (high: how tall one is, px). */
function hilly(s, flat, high) {
  return {
    ...flat, flat, high,
    project: (x, y, h = 0) => flat.project(x, y, h + R.groundAt(s, x, y) * high),
    unproject(sx, sy) { // the highest layer that's really there
      for (let h = 3; h > 0; h--) for (const up of [h, h - 0.5]) {
        const p = flat.unproject(sx, sy, up * high), [c, r] = R.cellAt(p.x, p.y);
        if (R.layerAt(s, c, r) === h && s.stairs.has(`${c},${r}`) === (up !== h)) return p;
      }
      return flat.unproject(sx, sy);
    },
  };
}

/** Each layer as a block: { h, x0, y0, x1, y1 } in board px. */
function blocks(s) {
  if (s.blocks) return s.blocks;
  const out = [];
  for (const [k, top] of s.heights) for (let h = 1; h <= top; h++) {
    const [c, r] = k.split(',').map(Number), S = R.TILE;
    const b = (out[h - 1] ??= { h, x0: Infinity, y0: Infinity, x1: 0, y1: 0 });
    b.x0 = Math.min(b.x0, c * S); b.y0 = Math.min(b.y0, r * S); b.x1 = Math.max(b.x1, (c + 1) * S); b.y1 = Math.max(b.y1, (r + 1) * S);
  }
  return (s.blocks = out);
}

/** The layers of the cake, tile by tile from the back, so the front ones hide what's behind. */
function cake(ctx, s, tilt, dusk) {
  const S = R.TILE, { flat, high } = tilt, [ga, gb] = THEMES[s.level.theme];
  const icing = s.level.look === 'court' ? [CANDY.lemon, CANDY.gold, CANDY.vanilla, CANDY.tangerine] : [CANDY.sky, CANDY.bubblegum, CANDY.mint, CANDY.lemon];
  const face = (pts, col) => {
    ctx.beginPath(); pts.forEach(([x, y, h], i) => { const p = flat.project(x, y, h * high); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  };
  const at = (c, r) => R.layerAt(s, c, r), stair = (c, r) => s.stairs.get(`${c},${r}`);
  for (let r = 0; r < s.rows; r++) {
    const row = Array.from({ length: s.cols }, (_, c) => c).filter((c) => at(c, r)).sort((a, b) => at(a, r) - at(b, r));
    for (const c of row) {
      const h = at(c, r), way = stair(c, r), x0 = c * S, x1 = x0 + S, y0 = r * S, y1 = y0 + S;
      if (way) {
        // Five wafer steps (a ramp, if it goes sideways), from this layer down to the one below.
        const [dx, dy] = way, n = 5, back = Math.min(at(c, r - 1), h);
        if (dx) face([[x0, y0, back], [x1, y0, back], [x1, y0, h - 1], [x0, y0, h - 1]], shade(CANDY.cookie, 0.12)); // (the cut side of the cake behind)
        for (let i = 0; i < n; i++) {
          const up = h - (i + 0.5) / n, a = (i / n) * S, b = ((i + 1) / n) * S, col = mix(i % 2 ? CANDY.cream : CANDY.caramel, gb, 1 - dusk);
          if (dx) {
            const [xa, xb] = dx > 0 ? [x0 + a, x0 + b] : [x1 - b, x1 - a];
            const ha = dx > 0 ? h - i / n : h - (i + 1) / n, hb = dx > 0 ? h - (i + 1) / n : h - i / n;
            face([[xa, y0, ha], [xb, y0, hb], [xb, y1, hb], [xa, y1, ha]], col);
            face([[xa, y1, ha], [xb, y1, hb], [xb, y1, h - 1], [xa, y1, h - 1]], mix(CANDY.cookie, gb, 1 - dusk));
          } else {
            const [ya, yb] = dy > 0 ? [y0 + a, y0 + b] : [y1 - b, y1 - a];
            face([[x0, ya, up], [x1, ya, up], [x1, yb, up], [x0, yb, up]], col);
            if (dy > 0) face([[x0, yb, up], [x1, yb, up], [x1, yb, up - 1 / n], [x0, yb, up - 1 / n]], shade(col, 0.22));
          }
        }
        continue;
      }
      // The sides you can see: left of the middle you see right-hand sides, and the other way round.
      for (const [d, x] of [[-1, x0], [1, x1]]) {
        const low = stair(c + d, r) ? at(c + d, r) - 1 : at(c + d, r);
        if (low < h && (x - s.W / 2) * d < 0) face([[x, y0, h], [x, y1, h], [x, y1, low], [x, y0, low]], shade(CANDY.caramel, 0.08));
      }
      const base = mix(icing[h], '#ffffff', (c + r) % 2 ? 0.25 : 0.55);
      face([[x0, y0, h], [x1 + 0.6, y0, h], [x1 + 0.6, y1 + 0.6, h], [x0, y1 + 0.6, h]], mix((c + r) % 2 ? ga : gb, base, dusk));
      const low = stair(c, r + 1) ? at(c, r + 1) - 1 : at(c, r + 1);
      if (low >= h || tilt.amount < 0.03) continue;
      // The front: sponge, a line of jam, and icing running over the edge.
      face([[x0, y1, h], [x1 + 0.6, y1, h], [x1 + 0.6, y1, low], [x0, y1, low]], CANDY.cookie);
      for (const [d, col] of [[0.46, CANDY.strawberry], [0.6, CANDY.cream]]) face([[x0, y1, h - d], [x1 + 0.6, y1, h - d], [x1 + 0.6, y1, h - d - 0.14], [x0, y1, h - d - 0.14]], col);
      face([[x0, y1, low + 0.08], [x1 + 0.6, y1, low + 0.08], [x1 + 0.6, y1, low], [x0, y1, low]], shade(CANDY.cookie, 0.2));
      const p = flat.project(x0, y1, h * high), q = flat.project(x1, y1, h * high), w = (q.x - p.x) / 3;
      ctx.fillStyle = mix(icing[h], '#ffffff', 0.3);
      for (let i = 0; i < 3; i++) { rrect(ctx, p.x + i * w, p.y - 1, w + 0.5, (0.25 + hash(c, r, i) * 0.4) * high * p.f * tilt.amount + 1, Math.min(4, w / 3)); ctx.fill(); }
    }
  }
  // A piped edge round each layer, so you can see where one stops.
  ctx.save(); ctx.globalAlpha = dusk; ctx.lineCap = 'round';
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    const h = at(c, r);
    if (!h || stair(c, r)) continue;
    for (const [dc, dr, a, b] of [[0, -1, [0, 0], [1, 0]], [0, 1, [0, 1], [1, 1]], [-1, 0, [0, 0], [0, 1]], [1, 0, [1, 0], [1, 1]]]) {
      if (at(c + dc, r + dr) >= h) continue;
      const p = flat.project((c + a[0]) * S, (r + a[1]) * S, h * high), q = flat.project((c + b[0]) * S, (r + b[1]) * S, h * high);
      ctx.strokeStyle = shade(icing[h], 0.25); ctx.lineWidth = 4.5 * p.f; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 2.6 * p.f; ctx.stroke();
    }
  }
  ctx.restore();
}

/** Big and Small: pink patches with big mushrooms painted on, blue ones with tiny ones. */
function patches(ctx, s, tilt, t, dusk) {
  const S = R.TILE;
  ctx.save(); ctx.globalAlpha = dusk;
  for (const [set, col, up] of [[s.grow, CANDY.bubblegum, 1], [s.shrink, CANDY.blueberry, -1]]) for (const k of set) {
    const [c, r] = k.split(',').map(Number);
    quad(ctx, tilt, c * S + 1, r * S + 1, (c + 1) * S - 1, (r + 1) * S - 1); ctx.fillStyle = mix(col, '#ffffff', (c + r) % 2 ? 0.25 : 0.4); ctx.fill();
    const p = tilt.project((c + 0.5) * S, (r + 0.5) * S);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.f, p.f * tilt.cos);
    // Arrows: out for big, in for small.
    const g = (t * 0.6 + hash(c, r)) % 1, far = up > 0 ? 5 + g * 13 : 18 - g * 13;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = dusk * Math.sin(g * Math.PI);
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate((i * TAU) / 4); ctx.translate(far, 0); ctx.beginPath(); ctx.moveTo(-4 * up, -5); ctx.lineTo(1 * up, 0); ctx.lineTo(-4 * up, 5); ctx.stroke(); ctx.restore(); }
    ctx.restore();
  }
  ctx.restore();
}

/** Puddles, the giant snail's lane, and slime. */
function wetAndSlimy(ctx, s, tilt, t) {
  const S = R.TILE;
  const blob = (k, r, col, alpha) => {
    const [c, w] = k.split(',').map(Number), p = tilt.project((c + 0.5) * S, (w + 0.5) * S);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.f, p.f * tilt.cos); ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let i = 0; i <= 9; i++) {
      const a = (i / 9) * TAU, b = ((i + 0.5) / 9) * TAU, q = r * (0.9 + hash(c, w, i % 9) * 0.25);
      if (i) ctx.quadraticCurveTo(Math.cos(a - TAU / 18) * q * 1.12, Math.sin(a - TAU / 18) * q * 1.12, Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(r, 0);
      if (b > 9) break;
    }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.4);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.32, r * 0.13, -0.5, 0, TAU); ctx.fill();
    if (R.raining(s)) { const g = (t * 1.4 + hash(c, w)) % 1; ctx.globalAlpha = 1 - g; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hash(c, w, 2) * 16 - 8, 4, 3 + g * 16, 0, TAU); ctx.stroke(); }
    ctx.restore();
  };
  if (s.puddles) for (const k of s.puddles) if (!R.towerOn(s, ...k.split(',').map(Number))) blob(k, 25, CANDY.blueberry, 0.6);
  if (s.ride) {
    const { a, b } = s.ride;
    const x0 = Math.min(a.x, b.x) - S * 0.42, x1 = Math.max(a.x, b.x) + S * 0.42, y0 = Math.min(a.y, b.y) - S * 0.42, y1 = Math.max(a.y, b.y) + S * 0.42;
    quad(ctx, tilt, x0, y0, x1, y1); ctx.fillStyle = rgba(CANDY.mint, 0.45); ctx.fill();
    ctx.setLineDash([10, 8]); ctx.strokeStyle = shade(CANDY.mint, 0.3); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  }
  if (s.slime) for (const [k, left] of s.slime) blob(k, 24, CANDY.lime, Math.min(0.75, 0.15 + left / 14));
}

/** A shower over everything. */
function rain(ctx, s, W, H, t) {
  if (!R.raining(s)) return;
  ctx.save();
  ctx.fillStyle = rgba(CANDY.blueberry, 0.14); ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = rgba(CANDY.cream, 0.6); ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const v = 1 + hash(i, 6) * 0.5, x = (hash(i, 3) * W * 1.2 - t * 60 * v) % (W * 1.2), y = (hash(i, 4) * H + t * 760 * v) % H;
    ctx.beginPath(); ctx.moveTo(x < 0 ? x + W * 1.2 : x, y); ctx.lineTo((x < 0 ? x + W * 1.2 : x) - 3, y + 18 * v); ctx.stroke();
  }
  ctx.restore();
}

/** Which way the wind's blowing: curly gusts and flying hankies. */
function wind(ctx, s, tilt, t) {
  const v = R.windNow(s);
  if (Math.abs(v) < 0.15) return;
  const way = Math.sign(v);
  ctx.strokeStyle = rgba(CANDY.cream, 0.5); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = (((hash(i, 51) * s.W + t * v * 70) % s.W) + s.W) % s.W, y = hash(i, 52) * s.H, p = tilt.project(x, y, 20);
    const L = 34 * p.f * way;
    ctx.save(); ctx.globalAlpha = Math.sin((x / s.W) * Math.PI);
    ctx.beginPath(); ctx.moveTo(p.x - L * 1.6, p.y); ctx.quadraticCurveTo(p.x - L * 0.5, p.y - 9 * p.f, p.x + L * 0.4, p.y); ctx.arc(p.x + L * 0.4, p.y - 8 * p.f, 8 * p.f, Math.PI / 2, way > 0 ? -Math.PI * 0.8 : Math.PI * 1.8, way > 0); ctx.stroke();
    ctx.restore();
  }
}

/** The long fall: a deep round-the-corner shaft lined with shelves, all sliding up past you. */
function shaft(ctx, W, H, t, tilt, s) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const [a, b, c] = LOOKS.fall.sky; g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, c);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) sparkle(ctx, hash(i, 1, 9) * W, (((hash(i, 2, 9) * H - t * (12 + hash(i, 7) * 26)) % H) + H) % H, 1.5 + hash(i, 3, 9) * 2.5, t * 1.5 + i, i % 3 ? CANDY.cream : CANDY.lemon);
  const rows = 11, gap = 120, slide = (t * 34) % gap;
  for (const side of [-1, 1]) {
    for (let j = 0; j < rows; j++) {
      const y0 = j * gap - slide - gap * 0.5, n = j + Math.floor((t * 34) / gap);
      const mid = tilt.project(side < 0 ? 0 : s.W, Math.max(0, Math.min(s.H, tilt.unproject(W / 2, y0).y))).x;
      const inner = mid + side * 6, outer = side < 0 ? 0 : W, wide = Math.abs(outer - inner);
      if ((side < 0 ? inner - outer : outer - inner) < 8) continue;
      const x = Math.min(inner, outer);
      ctx.fillStyle = mix(CANDY.chocolate, CANDY.blackberry, 0.45); ctx.fillRect(x, y0, wide, gap + 1);
      ctx.fillStyle = mix(CANDY.caramel, CANDY.blackberry, 0.3); ctx.fillRect(x, y0 + gap - 14, wide, 12);
      ctx.fillStyle = rgba(CANDY.licorice, 0.35); ctx.fillRect(x, y0 + gap - 2, wide, 4);
      // Jars, books and a cup or two.
      for (let i = 0, q = x + 8; q < x + wide - 20; i++) {
        const h = 34 + hash(n, i, side) * 40, w = 14 + hash(n, i, 8) * 18, col = SPRINKLES[Math.floor(hash(n, i, 9) * 5) % 5];
        rrect(ctx, q, y0 + gap - 14 - h, w, h, hash(n, i, 4) < 0.5 ? 2 : 7); ctx.fillStyle = mix(col, CANDY.blackberry, 0.3); ctx.fill(); outline(ctx, col, 1.2);
        q += w + 5;
      }
    }
  }
  const u = Math.min(1.5, Math.max(0.8, W / 900));
  [['key', 0.3, 0.2], ['cup', 0.68, 0.55], ['spoon', 0.55, 0.85], ['button', 0.42, 0.45], ['door', 0.78, 0.1], ['cup', 0.2, 0.7]].forEach(([kind, fx, fy], i) => {
    const y = ((((fy * H - t * (30 + i * 7)) % (H + 120)) + H + 120) % (H + 120)) - 60;
    ctx.save(); ctx.globalAlpha = 0.5; ctx.translate(W * fx, y); ctx.rotate(t * (0.2 + i * 0.06) * (i % 2 ? 1 : -1)); ctx.scale(u * 0.7, u * 0.7); floater(ctx, kind, i); ctx.restore();
  });
}

/** Lift-Off: the farm drops away below, the sky goes dark, and something round and pink comes closer. */
function flying(ctx, s, W, H, t, tilt, scene) {
  const goal = s.phase === 'won' ? 1 : Math.max(0, s.wave - (s.phase === 'wave' ? 0.5 : 0)) / (s.waves + 0.5);
  const up = (scene.alt = (scene.alt ?? 0) + (goal - (scene.alt ?? 0)) * 0.012);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(CANDY.blueberry, CANDY.blackberry, 0.45 + up * 0.55)); g.addColorStop(0.6, mix(CANDY.sky, CANDY.blackberry, 0.3 + up * 0.7)); g.addColorStop(1, mix(CANDY.bubblegum, CANDY.blackberry, 0.15 + up * 0.7));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { // stars: more of them the higher you go, sliding down past you
    if (hash(i, 4, 31) > 0.25 + up) continue;
    sparkle(ctx, hash(i, 1, 31) * W, (hash(i, 2, 31) * H + t * (14 + hash(i, 5) * 40)) % H, 1.4 + hash(i, 3, 31) * 2.8, t * 1.5 + i, i % 4 ? CANDY.cream : CANDY.lemon);
  }
  const u = Math.min(1.5, Math.max(0.8, W / 900));
  // The gumball moon.
  ctx.save(); ctx.translate(W * (W > 700 ? 0.24 : 0.3), H * (W > 700 ? 0.1 : 0.17)); ctx.scale(u * (0.4 + up * 0.75), u * (0.4 + up * 0.75));
  ctx.fillStyle = rgba(CANDY.bubblegum, 0.18); ctx.beginPath(); ctx.arc(0, 0, 58, 0, TAU); ctx.fill();
  ball(ctx, 0, 0, 44, CANDY.bubblegum, { line: 1.6 });
  for (const [x, y, r] of [[-16, 10, 8], [14, -8, 6], [8, 20, 5], [-8, -20, 4.5]]) oval(ctx, x, y, r, r * 0.8, CANDY.strawberry, { glossy: false, line: 0.8 });
  ctx.restore();
  // Clouds near the start, dropping away.
  for (let i = 0; i < 7; i++) {
    const a = 0.7 - up * 2.2; if (a <= 0) break;
    const x = hash(i, 61) * W, y = ((hash(i, 62) * (H + 200) + t * 70) % (H + 200)) - 100;
    ctx.fillStyle = rgba(CANDY.cream, a * 0.6); for (const [dx, dy, r] of [[-26, 4, 18], [0, -6, 26], [28, 4, 20]]) { ctx.beginPath(); ctx.arc(x + dx * u, y + dy * u, r * u, 0, TAU); ctx.fill(); }
  }
  // Home, a long way down.
  const far = Math.max(0.18, 0.95 - up * 0.9);
  ctx.save(); ctx.translate(W * 0.94, H * (0.83 + 0.06 * up)); ctx.scale(u * far, u * far); homeFarm(ctx); ctx.restore();
  // The engines, under the picnic.
  for (const m of [0.16, 0.5, 0.84]) {
    const p = tilt.project(s.W * m, s.H, -40), k = p.f;
    ctx.fillStyle = EARTH.stone; ctx.beginPath(); ctx.moveTo(p.x - 24 * k, p.y); ctx.lineTo(p.x + 24 * k, p.y); ctx.lineTo(p.x + 36 * k, p.y + 26 * k); ctx.lineTo(p.x - 36 * k, p.y + 26 * k); ctx.closePath(); ctx.fill(); outline(ctx, EARTH.stone, 1.6);
    for (const [w, h, col] of [[32, 120, CANDY.tangerine], [21, 84, CANDY.lemon], [10, 46, '#ffffff']]) {
      const len = h * k * (0.85 + Math.sin(t * 34 + w + m * 9) * 0.15), y = p.y + 24 * k;
      ctx.fillStyle = rgba(col, 0.92); ctx.beginPath(); ctx.moveTo(p.x - w * k, y); ctx.quadraticCurveTo(p.x - w * k, y + len * 0.6, p.x, y + len); ctx.quadraticCurveTo(p.x + w * k, y + len * 0.6, p.x + w * k, y); ctx.closePath(); ctx.fill();
    }
  }
}

/** A piece of furniture falling along with everything else: somewhere to build. */
function furniture(ctx, tilt, f, t) {
  const S = R.TILE, bob = Math.sin(t * 0.9 + f.c * 2 + f.r) * 3;
  const x0 = f.c * S + 2, y0 = f.r * S + 2, x1 = (f.c + f.w) * S - 2, y1 = (f.r + f.h) * S - 2;
  const top = { table: CANDY.mint, bed: CANDY.sky, rug: CANDY.strawberry, piano: CANDY.cream, sofa: CANDY.tangerine }[f.kind];
  const wood = f.kind === 'piano' ? CANDY.darkChocolate : f.kind === 'sofa' ? CANDY.tangerine : f.kind === 'rug' ? CANDY.berryRed : CANDY.caramel;
  const thick = f.kind === 'rug' ? 6 : 20;
  ctx.save(); ctx.translate(0, bob);
  const at = (x, y, h = 0) => tilt.project(x, y, h);
  const face = (pts, col) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.4); };
  // Legs, or a fringe.
  if (f.kind !== 'rug') for (const x of [x0 + 7, x1 - 7]) { const p = at(x, y1, -thick), q = at(x, y1, -thick - 22); ctx.strokeStyle = shade(wood, 0.35); ctx.lineWidth = 9 * p.f; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.strokeStyle = wood; ctx.lineWidth = 6 * p.f; ctx.stroke(); }
  else for (let i = 0; i <= f.w * 6; i++) { const p = at(x0 + ((x1 - x0) * i) / (f.w * 6), y1, -4); ctx.strokeStyle = CANDY.lemon; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.sin(t * 3 + i) * 2, p.y + 9 * p.f); ctx.stroke(); }
  // A back: a headboard, or the back of the sofa.
  if (f.kind === 'bed' || f.kind === 'sofa') face([at(x0, y0, 34), at(x1, y0, 34), at(x1, y0), at(x0, y0)], shade(wood, 0.15));
  face([at(x0, y1), at(x1, y1), at(x1, y1, -thick), at(x0, y1, -thick)], shade(wood, 0.12));
  face([at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], top);
  // Each tile is a place to build.
  for (let c = 0; c < f.w; c++) for (let r = 0; r < f.h; r++) {
    const ax = f.c * S + c * S + 5, ay = f.r * S + r * S + 5;
    quad(ctx, tilt, ax, ay, ax + S - 10, ay + S - 10);
    ctx.fillStyle = (c + r) % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (f.kind === 'piano') { // the keys, along the front
    for (let i = 0; i < f.w * 7; i++) { const w = (x1 - x0) / (f.w * 7); face([at(x0 + i * w, y1), at(x0 + (i + 1) * w, y1), at(x0 + (i + 1) * w, y1, -12), at(x0 + i * w, y1, -12)], '#ffffff'); if (i % 7 !== 2 && i % 7 !== 6) { const p = at(x0 + (i + 1) * w, y1); ctx.fillStyle = CANDY.licorice; ctx.fillRect(p.x - 2 * p.f, p.y, 4 * p.f, 7 * p.f); } }
  }
  if (f.kind === 'bed') for (let i = 0; i < f.w; i++) { const p = at(f.c * S + (i + 0.5) * S, y0 + 8, 6); rrect(ctx, p.x - 20 * p.f, p.y - 9 * p.f, 40 * p.f, 15 * p.f, 7 * p.f); ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.sky, 1.2); }
  ctx.restore();
}

/** A snail, its foot at (0, 0), facing way (1 right, -1 left). */
export function snail(ctx, k, way, t, o = {}) {
  shadow(ctx, 6 * k, 2 * k, 30 * k, 8 * k, 0.3);
  ctx.save(); ctx.scale(k * way, k);
  const body = o.body ?? CANDY.peanut, shell = o.shell ?? CANDY.strawberry, creep = Math.sin(t * 3) * 1.6;
  if (!o.hide) {
    // One long foot, a neck, and eyes on stalks.
    ctx.beginPath(); ctx.moveTo(-30 - creep, 1); ctx.quadraticCurveTo(-18, -9, 0, -8); ctx.lineTo(16, -8); ctx.quadraticCurveTo(20, -26, 28 + creep, -25); ctx.quadraticCurveTo(39 + creep, -23, 35 + creep, -10); ctx.quadraticCurveTo(33, 1, 22, 1); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); outline(ctx, body, 1.6);
    for (const [x, d] of [[25, -2], [32, 3]]) {
      const ex = x + d + creep + Math.sin(t * 2 + x), ey = -41 + Math.sin(t * 2.4 + x) * 1.5;
      ctx.strokeStyle = shade(body, 0.35); ctx.lineWidth = 4.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + creep, -23); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = body; ctx.lineWidth = 2.6; ctx.stroke();
      ball(ctx, ex, ey, 4.6, '#ffffff', { glossy: false, line: 1 });
      ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.arc(ex + 1.4, ey + 0.4, 2, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = shade(body, 0.55); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(31 + creep, -15, 3, 0.2, 1.8); ctx.stroke();
    ctx.fillStyle = rgba(CANDY.strawberry, 0.5); ctx.beginPath(); ctx.arc(26 + creep, -14, 2.4, 0, TAU); ctx.fill();
  }
  // The shell, a big candy swirl (it wobbles when somebody's inside hiding).
  ctx.translate(-4, -22 + (o.hide ? 4 : 0)); ctx.rotate(o.hide ? Math.sin(t * 18) * 0.05 : Math.sin(t * 3) * 0.02);
  ball(ctx, 0, 0, 21, shell, { line: 1.8 });
  ctx.strokeStyle = rgba(CANDY.cream, 0.9); ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath(); for (let i = 0; i < 44; i++) { const a = i * 0.32, q = 1 + i * 0.41; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.stroke();
  gloss(ctx, -8, -10, 10, 0.6);
  ctx.scale(way, 1);
  for (let i = 0; i < Math.min(3, o.carry ?? 0); i++) gumdrop(ctx, (i - (o.carry - 1) / 2) * 13, -26, 7, CANDY_COLORS[((o.id ?? 0) + i) % CANDY_COLORS.length]);
  ctx.restore();
}
/** The giant friendly snail, with two saddles on its shell to build on. */
function giantSnail(ctx, way, t) {
  snail(ctx, 1.75, way, t * 0.6, { body: CANDY.mint, shell: CANDY.grape });
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(-R.RIDE_GAP, -RIDE_H + 4); ctx.quadraticCurveTo(0, -RIDE_H + 12, R.RIDE_GAP, -RIDE_H + 4); }, CANDY.caramel, 6);
  for (const x of [-R.RIDE_GAP, R.RIDE_GAP]) { oval(ctx, x, -RIDE_H + 5, 24, 10, CANDY.caramel, { glossy: false, line: 1.4 }); oval(ctx, x, -RIDE_H + 1, 24, 10, CANDY.lemon, { glossy: false, line: 1.4 }); }
}

export function shots(ctx, s, tilt) {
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

/** Moon Hop: the craters they leap between. */
function pits(ctx, s, tilt) {
  const S = R.TILE;
  for (const [c, r] of s.craters) {
    const p = tilt.project((c + 0.5) * S, (r + 0.5) * S), o = (w, dy, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(p.x, p.y + dy * p.f, w * p.f, w * p.f * tilt.cos, 0, 0, TAU); ctx.fill(); };
    o(29, 1, mix(CANDY.grape, '#ffffff', 0.75)); o(26, 0, mix(CANDY.grape, CANDY.blackberry, 0.2)); o(21, 3, mix(CANDY.grape, '#ffffff', 0.2));
    ctx.strokeStyle = shade(CANDY.grape, 0.35); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(p.x, p.y, 29 * p.f, 29 * p.f * tilt.cos, 0, 0, TAU); ctx.stroke();
  }
}
/** The black hole's swirl on the ground, its landing spots, and the arrow to the next one. */
function slurp(ctx, s, tilt, t, g) {
  const S = R.TILE, z = g.reach / R.GULP_REACH;
  for (let i = 5; i > 0; i--) { ground(ctx, tilt, g.x, g.y, g.reach * (i / 5)); ctx.fillStyle = rgba(mix(CANDY.grape, CANDY.blackberry, 1 - i / 6), 0.3); ctx.fill(); }
  ground(ctx, tilt, g.x, g.y, S * 0.95 * z); ctx.fillStyle = CANDY.blackberry; ctx.fill();
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 4; arm++) { // sweets and sugar, going round and in
    for (let i = 0; i < 9; i++) {
      const k = (i / 9 + t * 0.12) % 1, a = arm * TAU / 4 + t * 0.7 + k * 3.4, r = g.reach * (1 - k * 0.72), p = tilt.project(g.x + Math.cos(a) * r, g.y + Math.sin(a) * r);
      ctx.fillStyle = rgba([CANDY.bubblegum, CANDY.sky, CANDY.lemon, CANDY.mint][arm], 0.35 + k * 0.5); ctx.beginPath(); ctx.ellipse(p.x, p.y, (2 + (1 - k) * 4) * p.f, (2 + (1 - k) * 4) * p.f * tilt.cos, 0, 0, TAU); ctx.fill();
    }
  }
  g.spots.forEach(([c, r], i) => {
    const x = (c + 0.5) * S, y = (r + 0.5) * S, on = i === g.i && (!s.level.waltz || R.inTummy(s, g) > 0); // (with a few of them, just the ones with something to burp)
    ground(ctx, tilt, x, y, on ? 25 + Math.sin(t * 6) * 2 : 19);
    ctx.fillStyle = rgba(CANDY.lime, on ? 0.6 : 0.14); ctx.fill(); ctx.strokeStyle = rgba(shade(CANDY.lime, 0.3), on ? 1 : 0.5); ctx.lineWidth = on ? 3 : 1.6; ctx.stroke();
    if (!on) return;
    const far = Math.hypot(x - g.x, y - g.y), ux = (x - g.x) / far, uy = (y - g.y) / far;
    for (let d = S * 1.3 * z + (t * 50) % 24; d < far - 34; d += 24) {
      const q = [[-7, -7], [3, 0], [-7, 7]].map(([u, v]) => tilt.project(g.x + ux * (d + u) - uy * v, g.y + uy * (d + u) + ux * v));
      ctx.strokeStyle = shade(CANDY.lime, 0.25); ctx.lineWidth = 4; ctx.beginPath(); q.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
    }
  });
}
/** Black Hole Waltz: when two are near, sweets stream across the gap between them. */
function taffy(ctx, s, tilt, t) {
  s.gulps.forEach((g, i) => s.gulps.slice(i + 1).forEach((o) => {
    const far = Math.hypot(o.x - g.x, o.y - g.y), k = clamp(1.5 - far / (R.TILE * 6));
    if (k <= 0) return;
    for (let j = 0; j < 16; j++) for (const side of [-1, 1]) {
      const u = (j / 16 + t * 0.09) % 1, v = side > 0 ? u : 1 - u, bow = Math.sin(v * Math.PI) * side * 22, p = tilt.project(g.x + (o.x - g.x) * v - (o.y - g.y) / far * bow, g.y + (o.y - g.y) * v + (o.x - g.x) / far * bow);
      ctx.fillStyle = rgba([CANDY.grape, CANDY.bubblegum, CANDY.lemon][j % 3], 0.9 * k); ctx.beginPath(); ctx.arc(p.x, p.y, (3 + 2.5 * k) * p.f, 0, TAU); ctx.fill();
    }
  }));
}
/** Its face: dozing in a nightcap, a big round mouth when there's something to eat. */
function sleepyHole(ctx, s, t, scene, g) {
  const n = R.inTummy(s, g), yawn = scene.gulping?.[g.id] ?? 0, puff = 1 + Math.min(0.22, n * 0.012) + Math.sin(t * 1.6) * 0.02;
  ctx.save(); ctx.translate(0, -26); ctx.scale(puff * (1 + yawn * 0.08), puff);
  ball(ctx, 0, 0, 40, CANDY.blackberry, { line: 2.4 });
  ctx.strokeStyle = rgba(CANDY.bubblegum, 0.8); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 43, 0, TAU); ctx.stroke();
  if (n) eyes(ctx, 0, -8, 13, 6, t); else { ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (const x of [-14, 14]) { ctx.beginPath(); ctx.arc(x, -9, 6, 0.2, Math.PI - 0.2); ctx.stroke(); } }
  for (const x of [-23, 23]) { ctx.fillStyle = rgba(CANDY.bubblegum, 0.55); ctx.beginPath(); ctx.ellipse(x, 4, 6, 4, 0, 0, TAU); ctx.fill(); }
  if (yawn > 0.05) { ctx.fillStyle = CANDY.strawberry; ctx.beginPath(); ctx.ellipse(0, 13, 6 + yawn * 8, 3 + yawn * 11, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 2; ctx.stroke(); }
  else { ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 8, 8, 0.3, Math.PI - 0.3); ctx.stroke(); }
  poly(ctx, [[-27, -28], [25, -31], [34, -66]], CANDY.sky, 1.8); // the nightcap
  ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-27, -27); ctx.quadraticCurveTo(0, -36, 26, -29); ctx.stroke();
  ball(ctx, 35, -66, 7, CANDY.cream, { line: 1 });
  ctx.restore();
  ctx.textAlign = 'center'; ctx.font = '800 17px "Baloo 2", system-ui, sans-serif';
  if (n) { ball(ctx, 40, -58, 15, CANDY.lime, { line: 1.4 }); ctx.fillStyle = CANDY.chocolate; ctx.fillText(String(n), 40, -52); }
  else for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; ctx.fillStyle = rgba(CANDY.cream, Math.sin(k * Math.PI)); ctx.fillText('z', 44 + k * 22 + i * 2, -44 - k * 38); }
}

/** Wormholes: islands of cake, floating in space. */
function isles(ctx, s, tilt) {
  const S = R.TILE, [a, b] = LOOKS.worm.tiles, land = (c, r) => c >= 0 && r >= 0 && c < s.cols && r < s.rows && !s.voids.has(`${c},${r}`);
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
    if (!land(c, r)) continue;
    const x = c * S, y = r * S;
    if (!land(c, r + 1)) { // the thick front edge, crumbling away underneath
      for (const [h0, h1, col] of [[0, 9, CANDY.cream], [9, 22, CANDY.cookie], [22, 28, CANDY.strawberry], [28, 42, CANDY.caramel]]) {
        const p = tilt.project(x, y + S, -h0), q = tilt.project(x + S + 0.6, y + S, -h0), q1 = tilt.project(x + S + 0.6, y + S, -h1), p1 = tilt.project(x, y + S, -h1);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.lineTo(q1.x, q1.y);
        if (h1 === 42) for (let i = 1; i < 4; i++) ctx.lineTo(q1.x + (p1.x - q1.x) * i / 4, q1.y + hash(c * 4 + i, r, 5) * 13 * q1.f);
        ctx.lineTo(p1.x, p1.y); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
      }
    }
    quad(ctx, tilt, x, y, x + S + 0.6, y + S + 0.6); ctx.fillStyle = (c + r) % 2 ? a : b; ctx.fill();
    if (!land(c, r + 1)) { const p = tilt.project(x + S * 0.5, y + S), len = (9 + hash(c, 8) * 10) * p.f; ctx.fillStyle = (c + r) % 2 ? a : b; rrect(ctx, p.x - 11 * p.f, p.y - 1, 22 * p.f, len, 9 * p.f); ctx.fill(); }
  }
  ctx.strokeStyle = shade(CANDY.mint, 0.3); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (land(c, r)) for (const [dc, dr, x0, y0, x1, y1] of [[-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1], [0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1]]) {
    if (land(c + dc, r + dr)) continue;
    const p = tilt.project((c + x0) * S, (r + y0) * S), q = tilt.project((c + x1) * S, (r + y1) * S);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
}
/** The swirls: pink ones and blue ones, each pair joined. The one you can move bobs an arrow. */
function swirls(ctx, s, tilt, t, scene) {
  const S = R.TILE, at = ([c, r]) => tilt.project((c + 0.5) * S, (r + 0.5) * S);
  for (const h of s.hops) if (!R.farEnd(s, ...h)) { // where the pink one might hop to
    const p = at(h); ctx.setLineDash([4, 5]); ctx.strokeStyle = rgba(CANDY.strawberry, 0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, 18 * p.f, 18 * p.f * tilt.cos, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
  if (scene.moving) for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (R.canMoveHole(s, c, r)) {
    const p = at([c, r]); ctx.fillStyle = rgba(CANDY.blueberry, 0.3 + 0.15 * Math.sin(t * 5)); ctx.beginPath(); ctx.ellipse(p.x, p.y, 13 * p.f, 13 * p.f * tilt.cos, 0, 0, TAU); ctx.fill();
  }
  s.holes.forEach((o, i) => { for (const end of ['a', 'b']) {
    const p = at(o[end]), col = i ? CANDY.blueberry : CANDY.strawberry;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.f, p.f * Math.max(0.55, tilt.cos));
    ctx.fillStyle = rgba(col, 0.3); ctx.beginPath(); ctx.arc(0, 0, 31 + Math.sin(t * 3 + i) * 2, 0, TAU); ctx.fill();
    ball(ctx, 0, 0, 25, mix(col, CANDY.blackberry, 0.55), { glossy: false, line: 2 });
    ctx.rotate(t * (end === 'a' ? 2.4 : -2.4)); ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) { ctx.rotate(TAU / 3); ctx.strokeStyle = k ? mix(col, '#ffffff', k * 0.35) : col; ctx.lineWidth = 4; ctx.beginPath(); for (let j = 0; j < 14; j++) ctx.lineTo(Math.cos(j * 0.27) * (2 + j * 1.6), Math.sin(j * 0.27) * (2 + j * 1.6)); ctx.stroke(); }
    ctx.restore();
    if (i && end === 'a' && s.phase === 'build') { // "move me"
      const y = p.y - (44 + Math.sin(t * 4) * 4) * p.f;
      ball(ctx, p.x, y, 13 * p.f, CANDY.lemon, { line: 1.4 });
      ctx.fillStyle = CANDY.chocolate;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = 9 * p.f, w = 3.4 * p.f; ctx.beginPath(); ctx.moveTo(p.x + dx * u, y + dy * u); ctx.lineTo(p.x + dx * u * 0.4 + dy * w, y + dy * u * 0.4 + dx * w); ctx.lineTo(p.x + dx * u * 0.4 - dy * w, y + dy * u * 0.4 - dx * w); ctx.closePath(); ctx.fill(); }
    }
  } });
}

/** The ground: a slab of layer cake with a checked top. */
function board(ctx, s, tilt, t, T, dusk) {
  const S = R.TILE, TILES = lookOf(s).tiles;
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
    if (n > 0.16 || R.isRock(s, c, r) || s.puddles?.has(`${c},${r}`) || s.laneKeys?.has(`${c},${r}`)) continue;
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
export function stand(ctx, h, level) {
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
  if (R.ANTS[kind]?.xmas) { drawGift(ctx, r, kind, t, o); return; }
  const c = ANT_COLOR[kind] ?? CANDY.chocolate;
  const k = r / 11, dark = shade(c, 0.35);
  const hx = o.hx ?? 0, away = (o.hy ?? 0) < -0.55;
  const draft = kind === 'unfinished';
  if (!o.air) shadow(ctx, 6 * k, 1 * k, 11 * k, 4.5 * k, o.lift ? 0.15 : 0.3);
  ctx.save();
  ctx.translate(0, -(o.lift ?? 0));
  if (kind === 'hopper') ctx.translate(0, -Math.abs(Math.sin(t * 7)) * 8 * k);
  if (R.ANTS[kind]?.fly) ctx.translate(0, -26 * k - Math.sin(t * 7) * 3 * k);
  ctx.scale(k, k);
  if (kind === 'coat') { ctx.rotate(hx * 0.06); coatAnt(ctx, t, o); ctx.restore(); return; }
  if (kind === 'sneaky') ctx.globalAlpha *= 0.6;
  ctx.rotate(hx * 0.1 + Math.sin(t * 8) * 0.05);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const step = Math.sin(t * (o.air ? 5 : 14));
  if (o.air) { // down under a parasol, back up on a balloon
    ctx.rotate(Math.sin(t * 2.2) * 0.12);
    const col = CANDY_COLORS[(o.id ?? 0) % CANDY_COLORS.length];
    ctx.strokeStyle = CANDY.cream; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(10, -20); ctx.lineTo(o.air > 0 ? 6 : 12, -60); ctx.stroke();
    if (o.air > 0) {
      ctx.beginPath(); ctx.moveTo(-15, -54); ctx.quadraticCurveTo(6, -82, 27, -54); ctx.quadraticCurveTo(20, -59, 13, -54); ctx.quadraticCurveTo(6, -59, -1, -54); ctx.quadraticCurveTo(-8, -59, -15, -54); ctx.closePath();
      ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.2);
    } else { oval(ctx, 12, -70, 10, 12, col, { line: 1.2 }); }
  }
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
  if (kind === 'king') { // a champion's belt
    ctx.strokeStyle = CANDY.gold; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(-hx * 5 - 6.6, -13); ctx.quadraticCurveTo(-hx * 5, -9.5, -hx * 5 + 6.6, -13); ctx.stroke();
    ball(ctx, -hx * 5, -11.2, 3.2, CANDY.lemon, { line: 0.7 });
  }
  if (kind === 'digger') { // a hard hat, and a candy-cane spade over its shoulder
    const x = hx * 1.5;
    ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(8, -12); ctx.lineTo(14, -37); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10.5, -37); ctx.lineTo(18, -36); ctx.quadraticCurveTo(18, -46, 15.5, -47); ctx.quadraticCurveTo(11, -45, 10.5, -37); ctx.closePath(); ctx.fillStyle = EARTH.stone; ctx.fill(); outline(ctx, EARTH.stone, 1);
    ctx.beginPath(); ctx.arc(x, -32, 7.8, Math.PI, 0); ctx.closePath(); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 1.2);
    rrect(ctx, x - 10, -33, 20, 2.6, 1.3); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 0.8);
  }
  if (kind === 'scout' || kind === 'builder' || kind === 'ladder') kit(ctx, kind, hx, t);
  if (kind === 'band') bandKit(ctx, o.id ?? 0, hx, t);
  if (kind === 'balloon' && o.balloon !== 0) balloon(ctx, o.id ?? 0, t);
  if (kind === 'snowball') { woollyHat(ctx, hx); snowball(ctx, o.rolled ?? [], hx, t); }
  if (kind === 'hopper') { // springs for shoes
    ctx.strokeStyle = CANDY.strawberry; ctx.lineWidth = 1.7;
    for (const side of [-1, 1]) { ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(side * 4.5 + (i % 2 ? 3 : -3), -1 + i * 1.5); ctx.stroke(); }
  }
  if (kind === 'queen' || kind === 'emperor') {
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
  if (kind === 'crystal') { // rock candy, growing out of the ground
    shadow(ctx, 8, 4, 28, 9, 0.28);
    [[-12, 34, -0.35], [13, 40, 0.3], [0, 58, 0]].forEach(([x, h, a], i) => {
      const col = [CANDY.sky, CANDY.grape, CANDY.mint, CANDY.lemon][(n + i) % 4];
      ctx.save(); ctx.translate(x, 5); ctx.rotate(a);
      poly(ctx, [[-9, 0], [-9, -h * 0.72], [0, -h], [9, -h * 0.72], [9, 0]], col, 1.6);
      ctx.fillStyle = rgba('#ffffff', 0.4); ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(-6, -h * 0.7); ctx.lineTo(-1, -h * 0.86); ctx.lineTo(-1, -3); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    return;
  }
  shadow(ctx, 14, 2, 32, 11, 0.32);
  if (kind === 'bigcup' || kind === 'smallcup') { // (the same cup, twice)
    const k = kind === 'bigcup' ? 1.3 : 0.65;
    ctx.save(); ctx.scale(k, k); ctx.translate(0, -21); thingCup(ctx); eyes(ctx, 0, 0, 5, 3, t + n); ctx.restore(); steam(ctx, 0, -44 * k, t + n);
  } else if (kind === 'candle') {
    const col = [CANDY.strawberry, CANDY.sky, CANDY.lime][n % 3];
    rrect(ctx, -8, -52, 16, 54, 5); ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, 1.5);
    ctx.save(); ctx.clip(); ctx.strokeStyle = col; ctx.lineWidth = 6; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-12, 6 - i * 13); ctx.lineTo(12, -6 - i * 13); ctx.stroke(); } ctx.restore();
    ctx.fillStyle = rgba(CANDY.lemon, 0.28); ctx.beginPath(); ctx.arc(0, -62, 17, 0, TAU); ctx.fill();
    flame(ctx, 0, -53, 10, t + n); eyes(ctx, 0, -34, 3.2, 2.2, t + n);
  } else if (kind === 'house') shellHouse(ctx, n, t);
  else if (kind === 'cup') {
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
/** A snail shell somebody lives in. */
function shellHouse(ctx, n, t) {
  const col = [CANDY.bubblegum, CANDY.tangerine, CANDY.sky][n % 3];
  ctx.beginPath(); ctx.moveTo(-28, 0); ctx.quadraticCurveTo(-32, -34, -10, -42); ctx.quadraticCurveTo(-8, -66, 8, -66); ctx.quadraticCurveTo(20, -64, 15, -46); ctx.quadraticCurveTo(34, -34, 28, 0); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.8);
  ctx.strokeStyle = rgba(CANDY.cream, 0.85); ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-27, -22); ctx.quadraticCurveTo(0, -34, 28, -24); ctx.moveTo(-12, -42); ctx.quadraticCurveTo(4, -50, 16, -44); ctx.stroke();
  gloss(ctx, -14, -33, 9, 0.5);
  rrect(ctx, -10, -21, 15, 23, 7); ctx.fillStyle = CANDY.chocolate; ctx.fill(); outline(ctx, CANDY.chocolate, 1.3); ball(ctx, 1, -9, 1.6, CANDY.gold, { glossy: false, line: 0 });
  ball(ctx, 17, -13, 6, CANDY.lemon, { glossy: false, line: 1.4 }); eyes(ctx, 17, -13, 2.2, 1.4, t + n);
  ctx.fillStyle = CANDY.cherry; ctx.fillRect(3, -78, 7, 14); steam(ctx, 7, -80, t + n);
}
function steam(ctx, x, y, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) { const s = (t * 0.5 + i * 0.5) % 1; ctx.save(); ctx.globalAlpha *= 1 - s; ctx.beginPath(); ctx.moveTo(x - 4 + i * 8, y - s * 10); ctx.quadraticCurveTo(x + i * 8, y - 5 - s * 10, x - 4 + i * 8, y - 10 - s * 10); ctx.stroke(); ctx.restore(); }
}

/** Beyond the edge: the sky under the ground, with things drifting in it. */
function sky(ctx, W, H, t, dusk, look) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(EARTH.grassLight, look.sky[0], dusk));
  g.addColorStop(0.5, mix(EARTH.grass, look.sky[1], dusk));
  g.addColorStop(1, mix(EARTH.grassDark, look.sky[2], dusk));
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
export function homeFarm(ctx) {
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
