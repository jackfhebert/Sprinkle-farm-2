// The 2.5D renderer (PRD v2 §8, milestone M4). Draws the island farm in the
// angled ¾ top-down view using the art in js/art/: raised tiles with soil
// cliffs at island edges, candy-cane bridges, every crop at every growth
// stage, brambles, the farmer (hat and pipe!), helpers, foxes and the
// shadow-man burglar, all depth-sorted so a fox can walk behind a palm.
//
// Static ground is cached in an offscreen canvas (ui.ground) and redrawn
// only when the tiles or the camera change (§8.7).
import { farmerPos, herdSpots, landTest } from './farmer.js';
import { ISLANDS } from '../farmgrowth.js';
import {
  TILE, GROW_MS, growth, isReady, isBramble, key, walkable, MOFLIN_RANGE, MOFLIN_MULT, MOFLIN_COLORS, shownIsland, farmComplete, UFO_HITS, UFO_BEAM, MONSTER_FEED, CRACK_WORK,
  TORNADO_HITS, SNAIL_FULL, VOLCANO_WIN, ROBOT_BUTTONS, ROBOT_BLINK, DINO_CATCHES, DINO_HATCH, disasterTargets, WAVE3, WAVE3_MESSES,
} from './rules.js';
import { drawUfo, drawCrack, drawMonster, drawStatue } from '../art/disasters.js';
import { drawProp, drawNote } from '../art/bigtable.js';
import { drawSea, drawVisitor } from '../art/sea.js';
import { drawMoflin, drawMoflinGlow, MOFLIN_FUR } from '../art/moflin.js';
import { newSchedule, stepSchedule, visitorAt } from './seavisitors.js';
import {
  drawTornado, drawMessGround, drawMessPile, PILE_MESSES, drawMeteor, drawSnail, drawLettuce, drawVolcano, drawBubble,
  drawRobot, drawCloud, drawBolt, drawEgg, drawDino, PET_COLORS, TAPS,
} from '../art/disasters2.js';
import { drawGiant3, drawDrop3, drawBug3, drawPirates3, drawCannonball3, drawTarget3, drawMess3Ground, drawMess3Pile, PILE3, MESS3_FX, FX3 } from '../art/disasters3.js';
import { makeView, drawTile, drawHover, drawBridge, DEPTH } from '../art/tiles.js';
import { CROP_BY_ID, BRAMBLE, drawCrop } from '../art/crops.js';
import { drawFarmer, drawHelper, drawFox, drawBurglar } from '../art/characters.js';
import { sparkle, sunlight } from '../art/kit.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Disasters big enough to shake the ground as they walk. */
const STOMPERS = new Set(['monster', 'robot']);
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
  } else if (!ui.reduced && STOMPERS.has(game.disaster?.kind)) {
    // Giants shake the ground with every step (a thump as each foot lands).
    const thump = Math.abs(Math.cos(t * 4)) ** 12;
    ctx.translate(Math.sin(t * 37) * thump * view.T * 0.04, thump * Math.max(3, view.T * 0.14));
  }

  // The sea between the islands, and now and then something passing by on it.
  drawSea(ctx, w, h, t, view.ox, view.oy, view.T);
  drawSeaVisitor(ctx, view, w, h, now, t, ui);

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
    if (WAVE3_MESSES[tile.mess]) drawMess3Ground(ctx, view.rect(tile.x, tile.y), tile.mess, tile.messLeft || 1, t);
    else if (tile.mess) drawMessGround(ctx, view.rect(tile.x, tile.y), tile.mess, tile.messLeft || 1, t);
  }
  // The snail's shiny trail.
  if (game.disaster?.kind === 'snail') {
    for (const p of game.disaster.trail) drawMessGround(ctx, view.rect(p.x, p.y), 'trail', 1, t);
  }

  const on = (x, y) => {
    const r = view.rect(x, y);
    return r.x > -view.T * 2 && r.x < w + view.T && r.y > -view.T * 3 && r.y < h + view.T;
  };  // Moflins: a soft glow on the ground round each (crops there are worth more).
  const moflins = (game.moflins ?? []).map((m) => ({ m, ...moflinPos(m, now) }));
  for (const { m, x, y } of moflins) {
    if (!on(x, y)) continue;
    const c = view.center(x, y);
    const rx = (MOFLIN_RANGE + 0.5) * view.T;
    drawMoflinGlow(ctx, c.x, c.y, rx, rx * DEPTH, m.color, t);
  }

  if (ui.hover && game.tiles[key(ui.hover.x, ui.hover.y)]) drawHover(ctx, view, ui.hover.x, ui.hover.y);

  // Everything upright, back to front by ground y.
  const items = [];

  for (const tile of Object.values(game.tiles)) {
    if (tile.type !== TILE.PLANTED && tile.type !== TILE.BRAMBLE) continue;
    if (!on(tile.x, tile.y)) continue;
    items.push({ gy: tile.y + 0.5, draw: () => drawPlant(ctx, game, view, tile, now, t, sway) });
  }
  const at = (x, y) => view.center(x, y);
  for (const hp of game.helpers) {
    if (!on(hp.x, hp.y)) continue;
    const c = at(hp.x, hp.y);
    if (hp.robot) {
      items.push({ gy: hp.y + 0.55, draw: () => drawRobot(ctx, c.x, c.y, view.s, t + hashId(hp.id), { friendly: true, dir: hp.dir || 1, pressed: ROBOT_BUTTONS, glow: -1 }) });
      continue;
    }
    const singing = hp.sing && !hp.asleep && !hp.striking;
    items.push({
      gy: hp.y + 0.55,
      draw: () => {
        drawHelper(ctx, c.x, c.y, view.s, t + hashId(hp.id), { dir: hp.dir || 1, sign: hp.striking, hat: hp.hat, boss: hp.boss, sleep: hp.asleep && !hp.striking, phase: hashId(hp.id) });
        // Singing while they work (a Big Table deal): a note floats up now and then.
        if (singing) drawNote(ctx, c.x + 12 * view.s * (hp.dir || 1), c.y - 48 * view.s, view.s, t + hashId(hp.id) * 3);
      },
    });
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
  for (const { m, x, y, hop, dir } of moflins) {
    if (!on(x, y)) continue;
    const c = view.center(x, y);
    items.push({ gy: y + 0.5, draw: () => drawMoflin(ctx, c.x, c.y + view.D * 0.1, view.s * MOFLIN_SIZE, t, { color: m.color, hop, dir, phase: MOFLIN_COLORS.indexOf(m.color) * 1.3 }) });
  }
  if (ui.farmer) {
    const f = ui.farmer;
    const pos = farmerPos(f, now);
    const c = at(pos.x, pos.y);
    const act = (now - f.actAt) / 350;
    // Pet dinos trot along behind the farmer: in single file, or for a big
    // herd, a parade that widens as it grows. Near an island's edge they
    // gather on the land around him rather than stand in the sea.
    const pets = game.pets || 0;
    const onLand = landTest((x, y) => walkable(game, x, y));
    herdSpots(pos, pets, onLand).forEach((p, i) => {
      const pc = at(p.x, p.y);
      items.push({ gy: p.y + 0.6, draw: () => drawDino(ctx, pc.x, pc.y + view.D * 0.12, view.s, t + i * 0.7, { pet: true, dir: pos.dir || 1, color: PET_COLORS[i % PET_COLORS.length], still: !pos.hop }) });
    });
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
    // Big Table props (a Snack Shack, a gold tractor...) stand on tiles the same way.
    if (tile.prop) items.push({ gy: tile.y + 0.55, draw: () => drawProp(ctx, c.x, c.y, view.s, t, tile.prop, { wobble: wob, text: tile.text }) });
    else items.push({ gy: tile.y + 0.55, draw: () => drawStatue(ctx, c.x, c.y, view.s, t, wob) });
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
  if (d) pushDisaster2(items, ctx, game, view, at, on, t, now);
  if (WAVE3[d?.kind]) pushDisaster3(items, ctx, game, view, at, on, t, now, ui);
  for (const tile of Object.values(game.tiles)) {
    if (!on(tile.x, tile.y)) continue;
    const c = at(tile.x, tile.y);
    if (PILE_MESSES.has(tile.mess)) items.push({ gy: tile.y + 0.56, draw: () => drawMessPile(ctx, c.x, c.y, view.s, tile.mess, tile.messLeft || 1, t) });
    else if (PILE3.has(tile.mess)) items.push({ gy: tile.y + 0.56, draw: () => drawMess3Pile(ctx, c.x, c.y, view.s, tile.mess, tile.messLeft || 1, t) });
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

/** The second wave of disasters, as depth-sorted items. */
function pushDisaster2(items, ctx, game, view, at, on, t, now) {
  const d = game.disaster;
  const s = view.s;
  const c = Number.isFinite(d.x) ? at(d.x, d.y) : null;
  switch (d.kind) {
    case 'tornado':
      items.push({ gy: d.y + 0.7, draw: () => drawTornado(ctx, c.x, c.y, s, t, { hits: d.hits, need: TORNADO_HITS, held: d.held.length }) });
      break;
    case 'snail': {
      for (const l of d.lettuce) { const lc = at(l.x, l.y); items.push({ gy: l.y + 0.5, draw: () => drawLettuce(ctx, lc.x, lc.y, s, t) }); }
      const goal = d.lettuce[0] ?? (d.target ? game.tiles[d.target] : null);
      const dir = d.fed >= SNAIL_FULL ? -1 : goal && goal.x < d.x ? -1 : 1;
      items.push({ gy: d.y + 0.65, draw: () => drawSnail(ctx, c.x, c.y, s, t, { fed: d.fed, need: SNAIL_FULL, dir }) });
      break;
    }
    case 'volcano':
      items.push({ gy: d.y + 0.6, draw: () => drawVolcano(ctx, c.x, c.y, s, t, { popped: d.popped, need: VOLCANO_WIN }) });
      break;
    case 'robot': {
      const glow = d.t % ROBOT_BLINK < 6 ? d.pressed : -1;
      items.push({ gy: d.y + 0.65, draw: () => drawRobot(ctx, c.x, c.y, s, t, { pressed: d.pressed, need: ROBOT_BUTTONS, glow }) });
      break;
    }
    case 'storm':
      for (const cl of d.clouds) {
        if (!on(cl.x, cl.y)) continue;
        const cc = at(cl.x, cl.y);
        items.push({ gy: cl.y + 40, draw: () => drawCloud(ctx, cc.x, cc.y, s, t, { rain: cl.rain }) });
      }
      break;
    case 'dino':
      if (d.phase === 'egg') items.push({ gy: d.y + 0.6, draw: () => drawEgg(ctx, c.x, c.y, s, t, 1 - d.hatchIn / DINO_HATCH) });
      else {
        const goal = d.target ? game.tiles[d.target] : null;
        items.push({ gy: d.y + 0.6, draw: () => drawDino(ctx, c.x, c.y, s, t, { dir: goal && goal.x < d.x ? -1 : 1, hop: Math.sin((d.hop / 8) * Math.PI), catches: d.catches, need: DINO_CATCHES }) });
      }
      break;
    default: break;
  }
  // Things in the air: meteors falling and soda bubbles flying.
  for (const tg of disasterTargets(game)) {
    if (tg.kind === 'meteor') { const mc = at(tg.x, tg.y); items.push({ gy: tg.y + 60, draw: () => drawMeteor(ctx, mc.x, mc.y, s, t, tg.fall) }); }
    if (tg.kind === 'bubble') { const bc = at(tg.x, tg.y); items.push({ gy: tg.y + 60, draw: () => drawBubble(ctx, bc.x, bc.y, s, t, tg.arc) }); }
  }
}

/** The third wave of disasters (giants, things falling, swarms), as depth-sorted items. */
function pushDisaster3(items, ctx, game, view, at, on, t, now, ui) {
  const d = game.disaster;
  const cfg = WAVE3[d.kind];
  const s = view.s;
  if (cfg.engine === 'pirates') {
    // The ship out on the sea, and gumballs flying in (each with a ring where it'll land).
    for (const tg of disasterTargets(game)) {
      const c = at(tg.x, tg.y);
      if (tg.id === 'ship') {
        const hit = ui.hit3At ? Math.max(0, 1 - (now - ui.hit3At) / 400) : 0;
        const fire = ui.fire3At ? Math.max(0, 1 - (now - ui.fire3At) / 600) : 0;
        items.push({ gy: tg.y + 0.6, draw: () => drawPirates3(ctx, c.x, c.y, s, t, { dir: d.dir, hits: d.hits, need: cfg.hits, hit, fire }) });
      } else {
        const tc = at(tg.tx, tg.ty);
        items.push({ gy: tg.ty + 0.05, draw: () => drawTarget3(ctx, tc.x, tc.y, s, tg.p) });
        items.push({ gy: tg.y + 60, draw: () => drawCannonball3(ctx, c.x, c.y, s, t, tg.arc, tg.spin) });
      }
    }
    return;
  }
  for (const tg of disasterTargets(game)) {
    if (!on(tg.x, tg.y)) continue;
    const c = at(tg.x, tg.y);
    if (cfg.engine === 'giant') {
      const goal = d.target ? game.tiles[d.target] : null;
      const leaving = d.t >= cfg.stay || d.held.length >= cfg.most || !goal;
      const dir = leaving ? 1 : goal.x < d.x - 0.05 ? -1 : 1;
      const hit = ui.hit3At ? Math.max(0, 1 - (now - ui.hit3At) / 400) : 0;
      items.push({ gy: tg.y + (cfg.flies ? 50 : 0.65), draw: () => drawGiant3(ctx, c.x, c.y, s, t, d.kind, { hits: d.hits, need: cfg.hits, held: d.held.length, hop: tg.hop, dir, hit }) });
    } else if (cfg.engine === 'drop') {
      items.push({ gy: tg.y + 60, draw: () => drawDrop3(ctx, c.x, c.y, s, t, d.kind, tg.fall, tg.spin) });
    } else if (cfg.engine === 'swarm') {
      const bug = d.bugs.find((g) => g.id === tg.id);
      const goal = bug?.target ? game.tiles[bug.target] : null;
      const dir = bug?.carry || bug?.out || !goal ? (bug.exitX < bug.x ? -1 : 1) : goal.x < bug.x ? -1 : 1;
      const seed = (Number(tg.id.slice(1)) * 0.37) % 1;
      items.push({ gy: tg.y + (cfg.flies ? 30 : 0.6), draw: () => drawBug3(ctx, c.x, c.y, s, t, d.kind, { dir, carry: Boolean(tg.carry), seed }) });
    }
  }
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

/** Where a moflin is drawn: sliding (with a little hop) from its last tile to its new one. */
const MOFLIN_HOP_MS = 1700;
/** Moflins are drawn big: twice their old size (kid feedback). */
const MOFLIN_SIZE = 2.7;
function moflinPos(m, now) {
  const p = Math.max(0, Math.min(1, (now - (m.movedAt ?? 0)) / MOFLIN_HOP_MS));
  const e = p * p * (3 - 2 * p);
  const dx = m.x - (m.px ?? m.x);
  return { x: (m.px ?? m.x) + dx * e, y: (m.py ?? m.y) + (m.y - (m.py ?? m.y)) * e, hop: p < 1 ? p : 0, dir: dx < 0 ? -1 : 1 };
}

const hashId = (id) => {
  let n = 0;
  for (const ch of String(id)) n = (n * 31 + ch.charCodeAt(0)) % 997;
  return n / 97;
};

// ---- Sea and ground ------------------------------------------------------------

/**
 * A pirate ship, whale or octopus crossing the sea in view (scenery only;
 * see seavisitors.js). Drawn under the islands, so it passes behind them.
 */
function drawSeaVisitor(ctx, view, w, h, now, t, ui) {
  const box = { x0: -view.ox / view.T, x1: (w - view.ox) / view.T, y0: -view.oy / view.D, y1: (h - view.oy) / view.D };
  ui.sea = stepSchedule(ui.sea ?? newSchedule(now), now, box);
  const v = ui.sea.visitor && visitorAt(ui.sea.visitor, now);
  if (!v) return;
  const s = Math.max(view.s, 0.3) * 1.6;
  drawVisitor(ctx, ui.sea.visitor.kind, view.ox + v.x * view.T, view.oy + v.y * view.D, s, t, v.dir);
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
  const r = Math.max(1, view.T * 0.3 * k);
  // Very far out a square is as good as a circle, and much quicker.
  if (r < 2.5) { ctx.fillRect(c.x - r, c.y - view.D * 0.15 - r, r * 2, r * 2); return; }
  ctx.beginPath();
  ctx.arc(c.x, c.y - view.D * 0.15, r, 0, Math.PI * 2);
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
      // Every few candies ride off to the Candy Factory instead of paying now.
      if (e.factory) text(e.x, e.y, 'to the factory!', '#be185d');
      else text(e.x, e.y, `+${e.goldText ?? e.gold}`, e.golden ? '#b45309' : '#7c4a03', e.golden);
      // A moflin was near: double, with a puff of its fur colour.
      if (e.moflin) {
        burst(e.x, e.y, [MOFLIN_FUR[e.moflin] ?? '#ffffff', '#ffffff', CANDY.bubblegum], 8, 150);
        text(e.x, e.y - 0.7, `×${MOFLIN_MULT} moflin!`, '#be185d');
      }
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
    case 'suck': burst(e.x, e.y, [CANDY.bubblegum, CANDY.sky, '#ffffff'], 10, 220); text(e.x, e.y, 'whoosh!', '#db2777'); break;
    case 'whirl': burst(e.x, e.y - 1, [CANDY.bubblegum, CANDY.sky, '#ffffff'], 8, 200); text(e.x, e.y - 1.4, e.left > 0 ? 'poof!' : 'POOF!', '#db2777', e.left <= 0); break;
    case 'floodRise': ui.shakeUntil = now + 300; break;
    case 'clean': {
      const colors = { flood: [CANDY.chocolate, CANDY.caramel], snow: ['#ffffff', ...SPRINKLES], blob: [CANDY.bubblegum, CANDY.strawberry], goo: ['#ffffff', CANDY.cream], sticky: [CANDY.tangerine, '#ffffff'] }[e.mess] ?? MESS3_FX[e.mess]?.[0] ?? [CANDY.cream];
      burst(e.x, e.y, colors, 10, 180);
      const word = { flood: 'slurp!', snow: 'shovel!', blob: 'pop!', goo: 'scrub!', sticky: 'wipe!' }[e.mess] ?? MESS3_FX[e.mess]?.[1];
      if (e.left === 0) text(e.x, e.y, e.gold ? `+${e.goldText ?? e.gold}` : word, e.gold ? '#7c4a03' : '#7c3aed');
      break;
    }
    case 'toast': burst(e.x, e.y - 1.5, [CANDY.tangerine, CANDY.lemon, CANDY.cream, '#ffffff'], 16, 240); text(e.x, e.y - 1.8, `toasty! +${e.goldText ?? e.gold}`, '#c2410c'); break;
    case 'splat': burst(e.x, e.y, ['#ffffff', CANDY.cream], 14, 220, 3.5); text(e.x, e.y, 'splat!', '#a16207'); ui.shakeUntil = now + 150; break;
    case 'lettuce': burst(e.x, e.y, [EARTH.leaf, CANDY.lime], 8, 140); break;
    case 'nibble':
      burst(e.x, e.y, e.lettuce ? [EARTH.leaf, CANDY.lime] : SPRINKLES, 8, 150);
      text(e.x, e.y - 0.6, e.lettuce ? (e.left > 0 ? 'crunch!' : 'so full!') : 'nibble', e.lettuce ? '#15803d' : '#9a3412', e.lettuce && e.left <= 0);
      break;
    case 'fizz': burst(e.x, e.y - 0.8, ['#ffffff', CANDY.tangerine], 6, 160, 2.5); break;
    case 'popBubble': burst(e.x, e.y - 1.5, ['#ffffff', CANDY.tangerine, CANDY.lemon], 12, 220); text(e.x, e.y - 1.8, `pop! +${e.goldText ?? e.gold}`, '#c2410c'); break;
    case 'splash': burst(e.x, e.y, [CANDY.tangerine, '#ffffff'], 10, 180); break;
    case 'blobGrow': burst(e.x, e.y, [CANDY.bubblegum], 5, 100); break;
    case 'stomp': burst(e.x, e.y, [CANDY.cookie, EARTH.soilLight], 12, 200); text(e.x, e.y, 'stomp!', '#92400e'); ui.shakeUntil = now + 120; break;
    case 'beep': burst(e.x, e.y - 1.2, [CANDY.lemon, CANDY.mint], 10, 200); text(e.x, e.y - 1.6, e.left > 0 ? 'beep!' : 'beep boop! :)', '#0f766e', e.left <= 0); break;
    case 'bzzt': text(e.x, e.y - 1.6, 'bzzt! wait for the glow', '#64748b'); break;
    case 'zap':
      fx.push({ wx: e.x, wy: e.y, cx: e.cx, cy: e.cy, ox: 0, oy: 0, vx: 0, vy: 0, g: 0, born: now, life: 380, bolt: true, color: CANDY.lemon, size: 1 });
      burst(e.x, e.y, e.golden ? [CANDY.gold, '#fff7c2', CANDY.lemon] : [CANDY.lemon, '#ffffff'], e.golden ? 20 : 10, 220);
      text(e.x, e.y, e.golden ? 'ZAP! golden!' : 'ZAP!', e.golden ? '#b45309' : '#ca8a04', e.golden);
      ui.shakeUntil = now + 150;
      break;
    case 'rain': burst(e.x, e.y, [CANDY.sky, '#ffffff'], 12, 160); text(e.x, e.y - 1.6, e.ripened ? `rain! ${e.ripened} ripe` : 'rain!', '#0369a1'); break;
    case 'hatch': burst(e.x, e.y, [CANDY.mint, '#ffffff', CANDY.lemon, CANDY.grape], 24, 260); text(e.x, e.y - 1, 'CRACK! It hatched!', '#15803d', true); break;
    case 'boop': burst(e.x, e.y - 0.4, SPRINKLES, 10, 200); text(e.x, e.y - 0.8, e.left > 0 ? 'boop! hee hee' : 'got it!', '#15803d'); break;
    // The third wave.
    case 'hit3': {
      const cfg = WAVE3[e.kind];
      ui.hit3At = now;
      burst(e.x, e.y - 1.2, FX3[e.kind], 10, 200);
      const word = cfg.hit ?? cfg.tap;
      text(e.x, e.y - 1.6, e.left > 0 ? word : `${word} ${word}`, '#be185d', e.left <= 0);
      break;
    }
    case 'take3': burst(e.x, e.y, [...FX3[e.kind], ...SPRINKLES], 10, 180); text(e.x, e.y, WAVE3[e.kind].take, '#9a3412'); break;
    case 'catch3': burst(e.x, e.y - 1.5, FX3[e.kind], 14, 240); text(e.x, e.y - 1.8, `${WAVE3[e.kind].tap} +${e.goldText ?? e.gold}`, '#c2410c'); break;
    case 'land3': burst(e.x, e.y, FX3[e.kind], 12, 200, 3); text(e.x, e.y, WAVE3[e.kind].land, '#a16207'); break;
    case 'spread3': burst(e.x, e.y, FX3[e.kind], 5, 100); break;
    case 'fire3': ui.fire3At = now; text(e.x, e.y - 1.4, 'boom!', '#be185d'); break;
    case 'shoo3':
      burst(e.x, e.y - 0.4, e.back ? [CANDY.gold, '#fff7c2', ...FX3[e.kind]] : FX3[e.kind], e.back ? 16 : 10, 200);
      text(e.x, e.y - 0.8, e.back ? `${WAVE3[e.kind].tap} golden!` : WAVE3[e.kind].tap, e.back ? '#b45309' : '#15803d', e.back);
      break;
    case 'disasterOver':
      if (e.kind === 'dino' && e.beaten) text(e.x, e.y - 1, 'A new pet!', '#15803d', true);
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
    if (p.bolt) {
      const from = view.center(p.cx, p.cy);
      drawBolt(ctx, from.x, from.y - TAPS.cloud.up * view.s + 30 * view.s, c.x, c.y, view.s, (age * 1000) / p.life);
    } else if (p.text) {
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
  sunlight(ctx, w, h);
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(40,20,60,0)');
  g.addColorStop(1, 'rgba(40,20,60,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}
