// The 2.5D renderer (PRD v2 §8, milestone M4). Draws the island farm in the
// angled ¾ top-down view using the art in js/art/: raised tiles with soil
// cliffs at island edges, candy-cane bridges, every crop at every growth
// stage, brambles, the farmer (hat and pipe!), helpers, foxes and the
// shadow-man burglar, all depth-sorted so a fox can walk behind a palm.
//
// Static ground is cached in an offscreen canvas (ui.ground) and redrawn
// only when the tiles or the camera change (§8.7).
import { farmerPos } from './farmer.js';
import { ISLANDS } from '../farmgrowth.js';
import { TILE, GROW_MS, growth, isReady, isBramble, key, shownIsland, farmComplete, UFO_HITS, UFO_BEAM, MONSTER_FEED, CRACK_WORK } from './rules.js';
import { drawUfo, drawCrack, drawMonster, drawStatue } from '../art/disasters.js';
import { makeView, drawTile, drawHover, drawBridge, DEPTH } from '../art/tiles.js';
import { CROP_BY_ID, BRAMBLE, drawCrop } from '../art/crops.js';
import { drawFarmer, drawHelper, drawFox, drawBurglar } from '../art/characters.js';
import { sparkle } from '../art/kit.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ART_TYPE = { GRASS: 'grass', PLOWED: 'plowed', PLANTED: 'planted', BRAMBLE: 'bramble' };
const POP_MS = 520;
const TUMBLE_MS = 650;
/** Below this tile width crops are drawn as simple dots (the whole-farm view). */
const DETAIL_T = 16;
/** Zoomed out past this tile width, brambles get a marker that stays big. */
const BRAMBLE_MARK_T = 40;

const backOut = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

/** The art view for a camera: tile (x, y) → screen, matching camera.js. */
export function viewFor(cam, w, h) {
  return makeView(cam.b, w / 2 - cam.cx * cam.b, h / 2 - cam.cy * cam.b * DEPTH);
}

/**
 * Draw one frame.
 * ui: {
 *   hover: {x,y}|null, farmer: see farmer.js walkTo()|null,
 *   pops: Map<key, bornAt>, effects: [], confetti: [], tumbles: [],
 *   shakeUntil: ms, ground: {canvas, ctx, dpr}|null, reduced: bool
 * }
 */
export function drawWorld(ctx, game, cam, w, h, now, ui) {
  const t = now / 1000;
  const view = viewFor(cam, w, h);
  const sway = ui.reduced ? 0.25 : 1;

  ctx.save();
  if (!ui.reduced && ui.shakeUntil > now) {
    const k = (ui.shakeUntil - now) / 250;
    ctx.translate(Math.sin(now * 0.09) * 3 * k, Math.cos(now * 0.11) * 2 * k);
  }

  drawSky(ctx, cam, w, h);

  // Ground: cached unless tiles are popping in.
  const popping = ui.pops?.size > 0;
  if (ui.ground && !popping) {
    const g = ui.ground;
    const sig = [cam.cx, cam.cy, cam.b, w, h, g.dpr].join() + game.farm.bridges.size;
    if (g.tiles !== game.tiles || g.sig !== sig) {
      g.canvas.width = Math.round(w * g.dpr);
      g.canvas.height = Math.round(h * g.dpr);
      g.ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
      g.ctx.clearRect(0, 0, w, h);
      drawGround(g.ctx, game, view, w, h, now, null);
      g.tiles = game.tiles;
      g.sig = sig;
    }
    ctx.drawImage(g.canvas, 0, 0, w, h);
  } else {
    drawGround(ctx, game, view, w, h, now, ui.pops);
  }

  // Sugarquake cracks sit on the ground, over the cached tiles.
  for (const tile of Object.values(game.tiles)) {
    if (tile.crack > 0) drawCrack(ctx, view.rect(tile.x, tile.y), tile.crack, CRACK_WORK, t, tile.chest);
  }

  if (ui.hover && game.tiles[key(ui.hover.x, ui.hover.y)]) drawHover(ctx, view, ui.hover.x, ui.hover.y);

  // Everything upright, back to front by ground y.
  const items = [];
  const on = (x, y) => {
    const r = view.rect(x, y);
    return r.x > -view.T * 2 && r.x < w + view.T && r.y > -view.T * 3 && r.y < h + view.T;
  };
  for (const tile of Object.values(game.tiles)) {
    if (tile.type !== TILE.PLANTED && tile.type !== TILE.BRAMBLE) continue;
    if (!on(tile.x, tile.y)) continue;
    items.push({ gy: tile.y + 0.5, draw: () => drawPlant(ctx, game, view, tile, now, t, sway) });
  }
  const at = (x, y) => view.center(x, y);
  for (const hp of game.helpers) {
    if (!on(hp.x, hp.y)) continue;
    const c = at(hp.x, hp.y);
    items.push({ gy: hp.y + 0.55, draw: () => drawHelper(ctx, c.x, c.y, view.s, t + hashId(hp.id), { dir: hp.dir || 1, sign: hp.striking, hat: hp.hat, boss: hp.boss, sleep: hp.asleep && !hp.striking, phase: hashId(hp.id) }) });
  }
  for (const f of game.foxes) {
    if (!on(f.x, f.y)) continue;
    const c = at(f.x, f.y);
    const dir = f.isLeaving ? -1 : f.dir || 1;
    items.push({ gy: f.y + 0.6, draw: () => drawFox(ctx, c.x, c.y, view.s, t, { dir, baby: f.isBaby }) });
  }
  for (const b of game.burglars) {
    if (!on(b.x, b.y)) continue;
    const c = at(b.x, b.y);
    const dir = b.isLeaving ? 1 : b.dir || -1;
    items.push({ gy: b.y + 0.6, draw: () => drawBurglar(ctx, c.x, c.y, view.s, t, { dir }) });
  }
  if (ui.farmer) {
    const f = ui.farmer;
    const pos = farmerPos(f, now);
    const c = at(pos.x, pos.y);
    const act = (now - f.actAt) / 350;
    items.push({
      gy: pos.y + 0.62,
      draw: () => drawFarmer(ctx, c.x, c.y + view.D * 0.12, view.s, t, {
        hop: pos.hop, dir: pos.dir, action: act >= 0 && act < 1 ? act : 0,
      }),
    });
  }
  for (const tile of Object.values(game.tiles)) {
    if (!tile.statue || !on(tile.x, tile.y)) continue;
    const c = at(tile.x, tile.y);
    const b = ui.boing?.get(key(tile.x, tile.y));
    const wob = b ? Math.max(0, 1 - (now - b) / 700) : 0;
    items.push({ gy: tile.y + 0.55, draw: () => drawStatue(ctx, c.x, c.y, view.s, t, wob) });
  }
  const d = game.disaster;
  if (d?.kind === 'monster') {
    const c = at(d.x, d.y);
    items.push({ gy: d.y + 0.6, draw: () => drawMonster(ctx, c.x, c.y, view.s, t, { fed: d.fed, need: MONSTER_FEED, dir: 1 }) });
  }
  if (d?.kind === 'ufo') {
    const c = at(d.x, d.y);
    const hit = ui.bonkAt ? Math.max(0, 1 - (now - ui.bonkAt) / 400) : 0;
    const beam = d.phase === 'beam' ? 1 - d.beamT / UFO_BEAM : 0;
    // Flying, it's above everything on the ground.
    items.push({ gy: d.y + 50, draw: () => drawUfo(ctx, c.x, c.y, view.s, t, { beam, hit, hits: d.hits, need: UFO_HITS }) });
  }
  for (const tb of ui.tumbles ?? []) items.push({ gy: tb.y + 0.6, draw: () => drawTumble(ctx, view, tb, now, t) });
  items.sort((a, b) => a.gy - b.gy);
  for (const it of items) it.draw();
  if (ui.tumbles) ui.tumbles.splice(0, ui.tumbles.length, ...ui.tumbles.filter((tb) => now - tb.born < TUMBLE_MS));

  drawSteam(ctx, game, view, t, ui.reduced);
  if (view.T < BRAMBLE_MARK_T) drawBrambleMarks(ctx, game, view, w, h, t, ui.reduced);
  drawEffects(ctx, view, ui.effects, now);
  ctx.restore();

  drawConfetti(ctx, ui.confetti, now);
  drawVignette(ctx, w, h);
}

/** On a coffee farm, warm steam curls up off the Coffee Cup island (once it's begun). */
function drawSteam(ctx, game, view, t, reduced) {
  const i = ISLANDS.findIndex((isl) => isl.shape.id === 'coffee');
  if (i < 0) return;
  const isl = ISLANDS[i];
  if (!isl.tiles.some(([x, y]) => game.farm.land.has(key(x, y)))) return;
  // Above the middle of the mug's rim.
  const minY = Math.min(...isl.tiles.map((p) => p[1]));
  const top = isl.tiles.filter((p) => p[1] <= minY + 2);
  const cx = top.reduce((a, p) => a + p[0], 0) / top.length;
  const c = view.center(cx, minY);
  const T = view.T;
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const x0 = c.x + (k - 1) * T * 2.2;
    const drift = reduced ? 0 : t * 0.8 + k * 1.7;
    ctx.beginPath();
    for (let j = 0; j <= 24; j++) {
      const q = j / 24;
      const x = x0 + Math.sin(q * 5 + drift) * T * 0.7 * (0.4 + q);
      const y = c.y - T * 0.5 - q * T * 6;
      if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    const g = ctx.createLinearGradient(0, c.y, 0, c.y - T * 6.5);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(2, T * 0.45);
    ctx.stroke();
  }
  ctx.restore();
}

const hashId = (id) => {
  let n = 0;
  for (const ch of String(id)) n = (n * 31 + ch.charCodeAt(0)) % 997;
  return n / 97;
};

// ---- Sky and ground ------------------------------------------------------------

function drawSky(ctx, cam, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#9fd8ff');
  g.addColorStop(0.6, '#d7efff');
  g.addColorStop(1, '#ffe4f1');
  ctx.fillStyle = g;
  ctx.fillRect(-10, -10, w + 20, h + 20);
  // A few soft clouds drifting with a little parallax.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 7; i++) {
    const px = ((i * 397 - cam.cx * cam.b * 0.25) % (w + 300) + w + 300) % (w + 300) - 150;
    const py = ((i * 211 - cam.cy * cam.b * 0.15) % (h + 200) + h + 200) % (h + 200) - 100;
    const r = 30 + (i % 3) * 14;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 1.8, r * 0.6, 0, 0, Math.PI * 2);
    ctx.ellipse(px + r * 0.8, py - r * 0.3, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Tiles, bridges and the dotted outline of the island still to grow. */
export function drawGround(ctx, game, view, w, h, now, pops) {
  const visible = (x, y) => {
    const r = view.rect(x, y);
    return r.x > -view.T && r.x < w + view.T && r.y > -view.T && r.y < h + view.T;
  };
  const land = game.farm.land;
  const has = (x, y) => land.has(key(x, y));

  if (!farmComplete(game)) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    const r = Math.max(1, view.T * 0.07);
    for (const [x, y] of ISLANDS[shownIsland(game)].tiles) {
      if (land.has(key(x, y)) || !visible(x, y)) continue;
      const c = view.center(x, y);
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const isl of ISLANDS) {
    for (const b of isl.bridge) {
      if (game.farm.bridges.has(key(b.x, b.y)) && visible(b.x, b.y)) drawBridge(ctx, view, b.x, b.y, b.dir);
    }
  }

  const tiles = Object.values(game.tiles).filter((tl) => visible(tl.x, tl.y)).sort((a, b) => a.y - b.y || a.x - b.x);
  for (const tl of tiles) {
    const art = { x: tl.x, y: tl.y, type: ART_TYPE[tl.type] };
    const born = pops?.get(key(tl.x, tl.y));
    if (born === undefined) {
      drawTile(ctx, view, art, has);
      continue;
    }
    // Pop-in: rise from below with a bounce.
    const p = (now - born) / POP_MS;
    if (p < 0) continue;
    if (p >= 1) {
      pops.delete(key(tl.x, tl.y));
      drawTile(ctx, view, art, has);
      continue;
    }
    const c = view.center(tl.x, tl.y);
    const s = Math.max(0.05, backOut(p));
    ctx.save();
    ctx.globalAlpha = Math.min(1, p * 3);
    ctx.translate(c.x, c.y + (1 - Math.min(1, p * 1.4)) * view.T * 0.6);
    ctx.scale(s, s);
    ctx.translate(-c.x, -c.y);
    drawTile(ctx, view, art, has);
    ctx.restore();
  }
}

// ---- Plants ----------------------------------------------------------------------

function drawPlant(ctx, game, view, tile, now, t, sway) {
  const c = view.center(tile.x, tile.y);
  const small = view.T < DETAIL_T;
  if (isBramble(tile)) {
    const p = growth(tile, now);
    if (small) return dot(ctx, c, view, CANDY.blackberry, 0.35 + p * 0.4);
    if (tile.under) {
      // The smothered crop, dimmed and still, peeking out of the thicket.
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawCrop(ctx, CROP_BY_ID[tile.under.cropType], c.x, c.y, view.s, tile.under.grown / GROW_MS, 0, { sway: 0, readyAge: 9 });
      ctx.restore();
    }
    const links = DIRS.filter(([dx, dy]) => {
      const n = game.tiles[key(tile.x + dx, tile.y + dy)];
      return n && isBramble(n);
    });
    drawCrop(ctx, BRAMBLE, c.x, c.y, view.s, p, t, { phase: tile.x * 1.3 + tile.y * 0.7, readyAge: 9, sway: sway * 0.5, links });
    return;
  }
  const crop = CROP_BY_ID[tile.cropType];
  if (!crop) return;
  const p = growth(tile, now);
  const ready = isReady(tile, now);
  if (small) return dot(ctx, c, view, tile.golden ? CANDY.gold : ready ? crop.color : EARTH.grassDark, 0.3 + p * 0.45);
  if (tile.golden) {
    // A warm glow under golden crops.
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3 + tile.x);
    ctx.fillStyle = CANDY.gold;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, view.T * 0.4, view.D * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const readyAge = ready ? (now - tile.plantedAt - GROW_MS) / 1000 : null;
  drawCrop(ctx, crop, c.x, c.y, view.s, p, t, { phase: tile.x * 1.3 + tile.y * 0.7, readyAge, sway });
  if (tile.golden) {
    for (let i = 0; i < 3; i++) {
      const a = t * 1.3 + i * 2.1;
      sparkle(ctx, c.x + Math.cos(a) * view.T * 0.32, c.y - view.T * (0.3 + 0.25 * p) + Math.sin(a * 1.3) * view.T * 0.15, view.T * 0.08, t * 4 + i * 2, '#fff7c2');
    }
  }
}

/**
 * Zoomed out, a bramble is only a few pixels, easy to miss among the crops.
 * Mark each one with a pulsing purple ring that keeps a readable size on
 * screen however far out you are, drawn over the crops. It fades in as you
 * zoom out, so up close the bramble art speaks for itself.
 */
function drawBrambleMarks(ctx, game, view, w, h, t, reduced) {
  const fade = Math.min(1, (BRAMBLE_MARK_T - view.T) / 12);
  const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 4);
  const r = Math.max(9, view.T * 0.55);
  ctx.save();
  for (const tile of Object.values(game.tiles)) {
    if (!isBramble(tile)) continue;
    const c = view.center(tile.x, tile.y);
    const y = c.y - view.D * 0.15;
    if (c.x < -r * 3 || c.x > w + r * 3 || y < -r * 3 || y > h + r * 3) continue;
    // Soft glow, white edge for contrast on any ground, purple ring, dark berry.
    ctx.globalAlpha = fade * (0.25 + 0.25 * pulse);
    ctx.fillStyle = CANDY.grape;
    ctx.beginPath(); ctx.arc(c.x, y, r * (1.5 + 0.35 * pulse), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = fade;
    ctx.lineWidth = Math.max(2, r * 0.28);
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(c.x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, r * 0.16);
    ctx.strokeStyle = CANDY.blackberry;
    ctx.stroke();
    ctx.fillStyle = CANDY.blackberry;
    ctx.beginPath(); ctx.arc(c.x, y, r * 0.5, 0, Math.PI * 2); ctx.fill();
    // Three little thorns.
    ctx.strokeStyle = CANDY.blackberry;
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45);
      ctx.lineTo(c.x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function dot(ctx, c, view, color, k) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(c.x, c.y - view.D * 0.15, Math.max(1, view.T * 0.3 * k), 0, Math.PI * 2);
  ctx.fill();
}

/** A blasted raider tumbling away in a puff. */
function drawTumble(ctx, view, tb, now, t) {
  const p = (now - tb.born) / TUMBLE_MS;
  if (p < 0 || p >= 1) return;
  const c = view.center(tb.x, tb.y);
  ctx.save();
  ctx.globalAlpha = 1 - p;
  ctx.translate(c.x + tb.dir * p * view.T * 1.2, c.y - Math.sin(p * Math.PI) * view.T * 0.9);
  ctx.rotate(tb.dir * p * Math.PI * 2.2);
  if (tb.kind === 'fox') drawFox(ctx, 0, 0, view.s, t, { baby: tb.baby, dir: tb.dir });
  else drawBurglar(ctx, 0, 0, view.s, t, { dir: tb.dir });
  ctx.restore();
  // Puff.
  ctx.save();
  ctx.globalAlpha = 0.6 * (1 - p);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c.x + Math.cos(a) * view.T * 0.35 * (0.5 + p), c.y - view.T * 0.2 + Math.sin(a) * view.D * 0.35 * (0.5 + p), view.T * 0.12 * (1 - p * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- Effects ---------------------------------------------------------------------

/**
 * Particles live in world tile coordinates (wx, wy) plus a pixel offset that
 * moves with velocity, so they stay put while the camera pans.
 * { wx, wy, ox, oy, vx, vy, g, born, life, color, size, text? }
 */
export function spawnEffects(ui, e, now, reduced = false) {
  const fx = ui.effects;
  const n = (k) => Math.max(1, Math.round(reduced ? k / 3 : k));
  const burst = (x, y, colors, count, power, size = 3, g = 900) => {
    for (let i = 0; i < n(count); i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const v = power * (0.5 + Math.random() * 0.7);
      fx.push({ wx: x, wy: y, ox: 0, oy: -6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g, born: now, life: 650 + Math.random() * 350, color: colors[i % colors.length], size });
    }
  };
  const text = (x, y, s, color, big = false) =>
    fx.push({ wx: x, wy: y, ox: 0, oy: -26, vx: 0, vy: -42, g: 0, born: now, life: big ? 1500 : 1000, color, text: s, size: big ? 22 : 16 });

  switch (e.type) {
    case 'plow': burst(e.x, e.y, [EARTH.soilLight, EARTH.soil, EARTH.grassDark], 10, 160); break;
    case 'plant': burst(e.x, e.y, [EARTH.soilLight, '#e0954a'], 6, 110, 2.5); if (e.golden) burst(e.x, e.y, [CANDY.gold, '#fff7c2'], 10, 180); break;
    case 'harvest':
      burst(e.x, e.y, e.golden ? [CANDY.gold, '#fff7c2', CANDY.lemon] : SPRINKLES, e.golden ? 22 : 10, e.golden ? 260 : 190);
      text(e.x, e.y, `+${e.goldText ?? e.gold}`, e.golden ? '#b45309' : '#7c4a03', e.golden);
      break;
    case 'rip': burst(e.x, e.y, [EARTH.bramble, CANDY.blackberry, EARTH.grassDark], 12, 180, 3.5); if (e.gold) text(e.x, e.y, `+${e.goldText ?? e.gold}`, '#4c1d95'); break;
    case 'blast':
      burst(e.x, e.y, SPRINKLES, 18, 280);
      text(e.x, e.y - 0.4, 'CANDY BLAST!', '#e11d48', true);
      ui.tumbles.push({ kind: e.kind, baby: e.baby, x: e.x, y: e.y, born: now, dir: Math.random() < 0.5 ? -1 : 1 });
      if (e.by === 'helper' && e.hx !== undefined) {
        // A stream of sprinkles thrown from the helper to the target.
        for (let i = 0; i < n(8); i++) {
          const k = i / 8;
          fx.push({ wx: e.hx + (e.x - e.hx) * k, wy: e.hy + (e.y - e.hy) * k, ox: 0, oy: -18 - Math.sin(k * Math.PI) * 20, vx: 0, vy: -10, g: 0, born: now + i * 25, life: 400, color: SPRINKLES[i % SPRINKLES.length], size: 3 });
        }
      }
      ui.shakeUntil = now + 250;
      break;
    case 'sprout': burst(e.x, e.y, [EARTH.bramble, EARTH.grassDark], 6, 90); break;
    // Disasters.
    case 'beamed': burst(e.x, e.y, [CANDY.lemon, '#ffffff', CANDY.cream], 12, 200); break;
    case 'bonk':
      ui.bonkAt = now;
      burst(e.x, e.y - 1.2, SPRINKLES, 8, 200);
      text(e.x, e.y - 1.4, e.left > 0 ? 'BONK!' : 'BONK! BONK!', '#e11d48', e.left <= 0);
      break;
    case 'squish': burst(e.x, e.y, [CANDY.lime, CANDY.mint, EARTH.soilLight], 12, 200); text(e.x, e.y, 'squish!', '#3f9a45'); break;
    case 'munch': burst(e.x, e.y - 0.8, [CANDY.strawberry, CANDY.lemon, CANDY.lime, CANDY.grape], 8, 160); text(e.x, e.y - 1, e.left > 0 ? 'nom!' : 'NOM NOM… zzz', '#c8324e', e.left <= 0); break;
    case 'tumble': burst(e.x, e.y, [EARTH.soil, EARTH.soilLight, CANDY.cream], 10, 220); break;
    case 'quake': ui.shakeUntil = now + 1600; break;
    case 'mend':
      burst(e.x, e.y, [CANDY.cream, CANDY.caramel], 6, 130, 2.5);
      if (e.chest) { burst(e.x, e.y, [CANDY.gold, '#fff7c2', CANDY.lemon], 24, 280); text(e.x, e.y, `Treasure! +${e.goldText ?? e.gold}`, '#b45309', true); }
      break;
    case 'boing': (ui.boing ??= new Map()).set(key(e.x, e.y), now); text(e.x, e.y - 0.6, 'boing!', '#6b8cff'); break;
    case 'disasterOver':
      if (e.beaten && e.gold && e.x !== undefined) { burst(e.x, e.y, [CANDY.gold, '#fff7c2', ...SPRINKLES], 30, 300); text(e.x, e.y - 0.6, `+${e.goldText ?? e.gold}`, '#b45309', true); }
      break;
    default: break;
  }
  if (fx.length > 400) fx.splice(0, fx.length - 400); // cap particle counts
}

function drawEffects(ctx, view, fx, now) {
  if (!fx?.length) return;
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i];
    const age = (now - p.born) / 1000;
    if (age * 1000 > p.life) { fx.splice(i, 1); continue; }
    if (age < 0) continue;
    const c = view.center(p.wx, p.wy);
    const x = c.x + p.ox + p.vx * age;
    const y = c.y + p.oy + p.vy * age + 0.5 * p.g * age * age;
    ctx.globalAlpha = Math.max(0, 1 - (age * 1000) / p.life);
    if (p.text) {
      ctx.font = `800 ${p.size}px "Baloo 2", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText(p.text, x, y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, x, y);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

const CONFETTI = ['#f472b6', '#60a5fa', '#34d399', '#fbbf24', '#a78bfa'];
const CONFETTI_MS = 2600;

/** Confetti pieces in screen px, for completing an island. */
export function burstConfetti(list, w, h, now, n = 120) {
  for (let i = 0; i < n; i++) {
    list.push({
      x: w / 2 + (Math.random() - 0.5) * w * 0.3, y: h * 0.35,
      vx: (Math.random() - 0.5) * 700, vy: -Math.random() * 600 - 200,
      born: now, color: CONFETTI[i % CONFETTI.length], spin: Math.random() * 6,
    });
  }
}

function drawConfetti(ctx, list, now) {
  if (!list?.length) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    const t = (now - p.born) / 1000;
    if (t * 1000 > CONFETTI_MS) { list.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - (t * 1000) / CONFETTI_MS);
    ctx.translate(p.x + p.vx * t, p.y + p.vy * t + 500 * t * t);
    ctx.rotate(p.spin * t * 3);
    ctx.fillStyle = p.color;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}

function drawVignette(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(40,20,60,0)');
  g.addColorStop(1, 'rgba(40,20,60,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}
