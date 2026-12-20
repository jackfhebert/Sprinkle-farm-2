// Art lab: a playground for the v2 art style. Renders a sample farm patch you
// can click (plow → plant → harvest), every crop at every growth stage, the
// characters up close, and the palette. Not part of the game itself.
import { makeView, drawTile, drawHover, DEPTH, BLOCK } from './art/tiles.js';
import { CROPS, PLANTS, BRAMBLE, CROP_BY_ID, drawCrop } from './art/crops.js';
import { drawFarmer, drawBurglar, drawFox, drawHelper } from './art/characters.js';
import { PALETTE_GROUPS, SPRINKLES, EARTH } from './art/palette.js';
import { sprinkle, sunlight } from './art/kit.js';
import { PROPS, PROP_NAMES, drawProp, drawNote } from './art/bigtable.js';
import { APP_VERSION } from './version.js';
import { drawSea, drawVisitor, VISITOR_KINDS, VISITOR_NAMES } from './art/sea.js';
import { drawMoflin, drawMoflinGlow, MOFLIN_FUR } from './art/moflin.js';
import { drawGiant3, drawDrop3, drawBug3, drawPirates3, drawCannonball3, drawMess3Ground, drawMess3Pile, PILE3, SIZE3 } from './art/disasters3.js';
// rules.js first, in the same order as the game (disasters.js and disasters3.js import each other through it).
import './game/rules.js';
import { WAVE3, WAVE3_KINDS } from './game/disasters3.js';

{
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SWAY = reduced ? 0.25 : 1;
  const GROW_MS = 9000;
  const now = () => performance.now();

  // ── Canvas helper ──────────────────────────────────────────────────────
  function setup(canvas) {
    const ctx = canvas.getContext('2d');
    const size = { w: 0, h: 0 };
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.w = canvas.clientWidth;
      size.h = canvas.clientHeight;
      canvas.width = Math.round(size.w * dpr);
      canvas.height = Math.round(size.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();
    return { ctx, size };
  }

  // ── Farm scene state ───────────────────────────────────────────────────
  const COLS = 9, ROWS = 6;
  const cut = new Set(['0,0', '8,0', '0,5', '8,5', '7,0']);
  const tiles = new Map();
  const T0 = now();
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (!cut.has(`${x},${y}`)) tiles.set(`${x},${y}`, { x, y, type: 'grass' });
  const has = (x, y) => tiles.has(`${x},${y}`);
  const plant = (x, y, id, p) => Object.assign(tiles.get(`${x},${y}`), { type: 'planted', crop: id, plantedAt: T0 - p * GROW_MS });
  // A spread of crops at different stages so the first look shows everything.
  // Tall crops at the back so they don't hide the short ones.
  [
    [1, 1, 'GANACHE_GROVE', 1], [2, 1, 'PRALINE_POPLAR', 1], [3, 1, 'LICORICE_LADDER', 1], [4, 1, 'TRUFFLE_TREE', 0.8], [5, 1, 'JELLY_BEAN_STALK', 1],
    [1, 2, 'PRETZEL_PALM', 1], [2, 2, 'MARZIPAN_MAPLE', 1], [3, 2, 'SPRINKLE_TREE', 1], [4, 2, 'BROWNIE_TREE', 0.6], [5, 2, 'LOLLIPOP_SUNFLOWER', 1], [6, 2, 'DONUT_BUSH', 1], [7, 2, 'CAKE_VINE', 1],
    [2, 3, 'COTTON_CANDY_CLOUD', 1], [3, 3, 'GUMDROP_FLOWER', 0.05], [4, 3, 'TAFFY_TULIP', 1], [5, 3, 'GUMDROP_FLOWER', 1], [6, 3, 'PEPPERMINT_PILLAR', 1], [7, 3, 'CARAMEL_CANE', 1],
    [3, 4, 'MACARON_MUSHROOM', 1], [4, 4, 'SORBET_SHRUB', 0.45], [5, 4, 'FUDGE_FERN', 1], [6, 4, 'NOUGAT_NETTLE', 1], [7, 4, 'TOFFEE_THISTLE', 1],
    [2, 5, 'MARSHMALLOW_MOUND', 1], [3, 5, 'COOKIE_CACTUS', 1], [5, 5, 'SHERBET_SHELF', 1], [6, 5, 'BRITTLE_BUSH', 1],
  ].forEach(([x, y, id, p]) => plant(x, y, id, p));
  [[6, 1], [7, 1], [4, 5]].forEach(([x, y]) => (tiles.get(`${x},${y}`).type = 'plowed'));
  // A bramble patch creeping in from the left edge.
  // A bramble can grow over a crop: the crop is kept underneath, paused at its
  // current growth, and comes back when the bramble is ripped out.
  const growBramble = (x, y, p) => {
    const tile = tiles.get(`${x},${y}`);
    const under = tile.type === 'planted' ? { crop: tile.crop, p: Math.min(1, (now() - tile.plantedAt) / GROW_MS) } : null;
    Object.assign(tile, { type: 'bramble', crop: BRAMBLE.id, plantedAt: now() - p * GROW_MS, under });
  };
  growBramble(1, 3, 1);
  growBramble(1, 4, 1);
  growBramble(2, 4, 0.3);
  const SPREAD_MS = 4500, SPAWN_MS = 12000;
  let lastSpread = now(), lastSpawn = now();
  let spreading = true;

  let selected = 'SPRINKLE_TREE';
  let shown = 'SPRINKLE_TREE';
  let gold = 0;
  let hover = null;
  let tileOverride = 0;
  const farmer = { x: 4.5, y: 4.5, fx: 4.5, fy: 4.5, tx: 4.5, ty: 4.5, moveAt: 0, actAt: -1e9, dir: 1 };
  const particles = [];
  const floaters = [];

  /** Short numbers for kids: 1.2K, 3.4M, 5.6B, 7.8T. */
  const fmt = (n) => {
    for (const [v, u] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']])
      if (n >= v) return `${(n / v).toFixed(n >= v * 100 ? 0 : 1).replace(/\.0$/, '')}${u}`;
    return String(n);
  };
  const progress = (tile, t = now()) => Math.min(1, (t - tile.plantedAt) / GROW_MS);

  const scene = setup(document.getElementById('farm'));
  let view = makeView(64, 0, 0);

  function layout() {
    const { w, h } = scene.size;
    const auto = Math.min((w - 40) / COLS, (h - 40) / (ROWS * DEPTH + BLOCK + 1.1));
    const T = Math.max(16, Math.min(120, tileOverride || auto));
    const D = T * DEPTH;
    const ox = (w - COLS * T) / 2;
    const oy = (h - ROWS * D - T * BLOCK) / 2 + T * 0.45;
    view = makeView(T, ox, oy);
  }

  function burst(x, y, colors, n, power) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const v = power * (0.6 + Math.random() * 0.6);
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, born: now(), life: 700 + Math.random() * 400, c: colors[i % colors.length], rot: Math.random() * 6 });
    }
  }

  function act(tx, ty) {
    const tile = tiles.get(`${tx},${ty}`);
    if (!tile) return;
    const c = view.center(tx, ty);
    farmer.actAt = now();
    if (tile.type === 'grass') {
      tile.type = 'plowed';
      burst(c.x, c.y, [EARTH.soilLight, EARTH.soil, EARTH.grassDark], 10, view.T * 0.05);
    } else if (tile.type === 'plowed') {
      Object.assign(tile, { type: 'planted', crop: selected, plantedAt: now() });
      burst(c.x, c.y, [EARTH.soilLight, '#e0954a'], 6, view.T * 0.035);
    } else if (tile.type === 'bramble') {
      // Ripping out a bramble: always allowed; ripe berries pay a little.
      const ripe = progress(tile) >= 1;
      if (tile.under) Object.assign(tile, { type: 'planted', crop: tile.under.crop, plantedAt: now() - tile.under.p * GROW_MS, under: null });
      else tile.type = 'plowed';
      burst(c.x, c.y - view.T * 0.2, [EARTH.bramble, EARTH.cane, ...(ripe ? ['#3a1d4f', '#3a1d4f'] : [])], 14, view.T * 0.06);
      if (ripe) {
        gold += BRAMBLE.value;
        document.getElementById('gold').textContent = fmt(gold);
        floaters.push({ x: c.x, y: c.y - view.T * 0.5, born: now(), text: `+${BRAMBLE.value}` });
      }
      countBrambles();
    } else if (tile.type === 'planted' && progress(tile) >= 1) {
      const crop = CROP_BY_ID[tile.crop];
      tile.type = 'plowed';
      gold += crop.value;
      document.getElementById('gold').textContent = fmt(gold);
      burst(c.x, c.y - view.T * 0.5, [crop.color, ...SPRINKLES], 22, view.T * 0.09);
      floaters.push({ x: c.x, y: c.y - view.T * 0.8, born: now(), text: `+${fmt(crop.value)}` });
    }
  }

  const canvas = document.getElementById('farm');
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function setHover(e) {
    const [mx, my] = toLocal(e);
    const p = view.pick(mx, my);
    hover = has(p.x, p.y) ? p : null;
    canvas.style.cursor = hover ? 'pointer' : 'default';
    if (hover && (hover.x + 0.5 !== farmer.tx || hover.y + 0.5 !== farmer.ty)) {
      farmer.fx = farmer.x; farmer.fy = farmer.y;
      farmer.tx = hover.x + 0.5; farmer.ty = hover.y + 0.5;
      farmer.dir = farmer.tx >= farmer.fx ? 1 : -1;
      farmer.moveAt = now();
    }
  }
  canvas.addEventListener('pointermove', setHover);
  canvas.addEventListener('pointerleave', () => (hover = null));
  canvas.addEventListener('pointerdown', (e) => {
    setHover(e);
    if (hover) act(hover.x, hover.y);
  });

  // Brambles spread onto any neighbour, crops included (the crop waits underneath).
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function countBrambles() {
    let n = 0;
    for (const tile of tiles.values()) if (tile.type === 'bramble') n++;
    document.getElementById('brambles').textContent = String(n);
  }
  function spreadBrambles() {
    const t = now();
    if (!spreading) { lastSpread = lastSpawn = t; return; }
    if (t - lastSpread >= SPREAD_MS) {
      lastSpread = t;
      const grown = [...tiles.values()].filter((tile) => tile.type === 'bramble' && progress(tile, t) >= 0.6);
      for (const b of grown) {
        if (Math.random() > 0.5) continue;
        const open = DIRS.map(([dx, dy]) => tiles.get(`${b.x + dx},${b.y + dy}`)).filter((n) => n && n.type !== 'bramble');
        if (!open.length) continue;
        const n = open[Math.floor(Math.random() * open.length)];
        growBramble(n.x, n.y, 0);
      }
      countBrambles();
    }
    const any = [...tiles.values()].some((tile) => tile.type === 'bramble');
    if (any) lastSpawn = t;
    else if (t - lastSpawn >= SPAWN_MS) {
      // A new bramble sprouts on an empty tile at the farm's edge.
      const edge = [...tiles.values()].filter((tile) => tile.type === 'grass' && DIRS.some(([dx, dy]) => !has(tile.x + dx, tile.y + dy)));
      if (edge.length) {
        const e = edge[Math.floor(Math.random() * edge.length)];
        growBramble(e.x, e.y, 0);
        countBrambles();
      }
      lastSpawn = t;
    }
  }

  // Wandering characters: fox family along the back, burglar along the front.
  function pingPong(t, speed, a, b) {
    const len = b - a, d = (t * speed) % (2 * len);
    return d < len ? [a + d, 1] : [b - (d - len), -1];
  }

  function drawScene(t) {
    const { ctx, size } = scene;
    spreadBrambles();
    layout();
    const { w, h } = size;
    // The sea all round the little farm.
    drawSea(ctx, w, h, t, view.ox, view.oy, view.T);
    // Shadow under the whole farm block.
    const fc = view.center(COLS / 2 - 0.5, ROWS);
    ctx.fillStyle = 'rgba(60,90,110,0.16)';
    ctx.beginPath();
    ctx.ellipse(fc.x, fc.y + view.H + view.T * 0.15, COLS * view.T * 0.52, view.T * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const tile = tiles.get(`${x},${y}`);
        if (tile) drawTile(ctx, view, tile, has);
      }
    if (hover) drawHover(ctx, view, hover.x, hover.y);

    // Everything upright, sorted back to front by ground y.
    const s = view.s;
    const items = [];
    const nowMs = now();
    for (const tile of tiles.values()) {
      if (tile.type === 'bramble') {
        const p = progress(tile, nowMs);
        const c = view.center(tile.x, tile.y);
        const links = DIRS.filter(([dx, dy]) => tiles.get(`${tile.x + dx},${tile.y + dy}`)?.type === 'bramble');
        const under = tile.under;
        items.push({ gy: tile.y + 0.5, draw: () => {
          if (under) {
            // The smothered crop, dimmed and still, peeking out of the thicket.
            ctx.save();
            ctx.filter = 'saturate(0.45) brightness(0.8)';
            drawCrop(ctx, CROP_BY_ID[under.crop], c.x, c.y, s, under.p, 0, { phase: 0, readyAge: 5, sway: 0 });
            ctx.restore();
          }
          drawCrop(ctx, BRAMBLE, c.x, c.y, s, p, t, { phase: tile.x * 1.3 + tile.y * 0.7, readyAge: 5, sway: SWAY * 0.5, links });
        } });
        continue;
      }
      if (tile.type !== 'planted') continue;
      const p = progress(tile, nowMs);
      const c = view.center(tile.x, tile.y);
      const readyAge = p >= 1 ? (nowMs - tile.plantedAt - GROW_MS) / 1000 : null;
      items.push({ gy: tile.y + 0.5, draw: () => drawCrop(ctx, CROP_BY_ID[tile.crop], c.x, c.y, s, p, t, { phase: tile.x * 1.3 + tile.y * 0.7, readyAge, sway: SWAY }) });
    }
    // Farmer glides with a hop to the hovered tile.
    const mk = Math.min(1, (nowMs - farmer.moveAt) / 260);
    farmer.x = farmer.fx + (farmer.tx - farmer.fx) * mk;
    farmer.y = farmer.fy + (farmer.ty - farmer.fy) * mk;
    const fpos = { x: view.ox + farmer.x * view.T, y: view.oy + farmer.y * view.D };
    const action = Math.min(1, (nowMs - farmer.actAt) / 350);
    items.push({ gy: farmer.y + 0.05, draw: () => drawFarmer(ctx, fpos.x, fpos.y + view.D * 0.18, s, t, { hop: Math.sin(mk * Math.PI), dir: farmer.dir, action: action < 1 ? action : 0 }) });

    const [fxp, fdir] = pingPong(t, 0.9, 0.6, COLS - 0.8);
    items.push({ gy: 0.75, draw: () => drawFox(ctx, view.ox + fxp * view.T, view.oy + 0.75 * view.D, s, t, { dir: fdir }) });
    const bx = Math.max(0.6, Math.min(COLS - 0.6, fxp - fdir * 0.9));
    items.push({ gy: 0.85, draw: () => drawFox(ctx, view.ox + bx * view.T, view.oy + 0.85 * view.D, s, t, { dir: fdir, baby: true }) });
    const [bxp, bdir] = pingPong(t + 3, 0.45, 1, COLS - 1.2);
    items.push({ gy: ROWS - 0.8, draw: () => drawBurglar(ctx, view.ox + bxp * view.T, view.oy + (ROWS - 0.8) * view.D, s, t, { dir: bdir }) });
    const [hxp, hdir] = pingPong(t, 0.35, 1.3, 3.2);
    items.push({ gy: 2.5, draw: () => drawHelper(ctx, view.ox + hxp * view.T, view.oy + 2.5 * view.D, s, t, { dir: hdir }) });

    items.sort((a, b) => a.gy - b.gy).forEach((i) => i.draw());

    // Particles and floating gold text.
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i], age = nowMs - q.born;
      if (age > q.life) { particles.splice(i, 1); continue; }
      const k = age / 16;
      ctx.globalAlpha = 1 - age / q.life;
      sprinkle(ctx, q.x + q.vx * k, q.y + q.vy * k + 0.0008 * view.T * k * k, Math.max(3, view.T * 0.07), q.rot + k * 0.2, q.c);
      ctx.globalAlpha = 1;
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i], age = (nowMs - f.born) / 1000;
      if (age > 1.1) { floaters.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - age / 1.1;
      ctx.font = `800 ${Math.max(16, view.T * 0.32)}px "Baloo 2", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#7a4528';
      ctx.strokeText(f.text, f.x, f.y - age * 40);
      ctx.fillStyle = '#ffd84a';
      ctx.fillText(f.text, f.x, f.y - age * 40);
      ctx.globalAlpha = 1;
    }
    sunlight(ctx, w, h);
  }

  // ── Crop gallery: every crop, click to choose ──────────────────────────────
  const galleryEl = document.getElementById('gallery');
  const gallery = setup(galleryEl);
  let galleryCells = [];
  let galleryHover = -1;
  const galleryPop = new Map();
  function galleryLayout() {
    const w = gallery.size.w;
    const cols = Math.max(3, Math.min(9, Math.floor(w / 128)));
    const cw = w / cols, ch = cw * 1.25 + 34;
    const rows = Math.ceil(PLANTS.length / cols);
    const want = `${Math.round(rows * ch)}px`;
    if (galleryEl.style.height !== want) galleryEl.style.height = want;
    galleryCells = PLANTS.map((c, i) => ({ x: (i % cols) * cw, y: Math.floor(i / cols) * ch, w: cw, h: ch }));
  }
  function drawGallery(t) {
    galleryLayout();
    const { ctx, size } = gallery;
    ctx.clearRect(0, 0, size.w, size.h);
    const ink = getComputedStyle(document.body).color;
    PLANTS.forEach((crop, i) => {
      const c = galleryCells[i];
      if (crop.id === shown || i === galleryHover) {
        ctx.beginPath();
        ctx.roundRect(c.x + 4, c.y + 4, c.w - 8, c.h - 8, 18);
        ctx.fillStyle = crop.id === shown ? 'rgba(255,111,156,0.16)' : 'rgba(255,111,156,0.07)';
        ctx.fill();
        if (crop.id === shown) {
          ctx.strokeStyle = '#ff6f9c';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      const T = c.w * 0.5;
      const v = makeView(T, c.x + (c.w - T) / 2, c.y + c.h - 40 - T * DEPTH - T * BLOCK);
      drawTile(ctx, v, { x: 0, y: 0, type: crop.wild ? 'bramble' : 'planted' }, () => false);
      const ctr = v.center(0, 0);
      const popAt = galleryPop.get(i);
      drawCrop(ctx, crop, ctr.x, ctr.y, v.s, 1, t, { phase: i * 0.9, readyAge: popAt != null ? (now() - popAt) / 1000 : 5, sway: SWAY });
      ctx.textAlign = 'center';
      ctx.fillStyle = ink;
      ctx.font = '800 14px "Baloo 2", system-ui, sans-serif';
      ctx.fillText(crop.name, c.x + c.w / 2, c.y + c.h - 22, c.w - 8);
      ctx.font = '700 12px Nunito, system-ui, sans-serif';
      ctx.globalAlpha = 0.7;
      ctx.fillText(crop.wild ? `${crop.value} gold · wild, spreads` : `${fmt(crop.value)} gold · Plow ${crop.unlockPlow}`, c.x + c.w / 2, c.y + c.h - 7, c.w - 8);
      ctx.globalAlpha = 1;
    });
  }
  const cellAt = (e) => {
    const r = galleryEl.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    return galleryCells.findIndex((c) => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h);
  };
  galleryEl.addEventListener('pointermove', (e) => {
    const i = cellAt(e);
    if (i !== galleryHover && i >= 0) galleryPop.set(i, now());
    galleryHover = i;
    galleryEl.style.cursor = i >= 0 ? 'pointer' : 'default';
  });
  galleryEl.addEventListener('pointerleave', () => (galleryHover = -1));
  galleryEl.addEventListener('pointerdown', (e) => {
    const i = cellAt(e);
    if (i >= 0) choose(PLANTS[i].id);
  });

  // ── Growth stages of the chosen crop ───────────────────────────────────
  const stages = setup(document.getElementById('stages'));
  const STAGES = [['Seed', 0.04], ['Sprout', 0.25], ['Growing', 0.55], ['Almost', 0.85], ['Ready', 1]];
  const growth = document.getElementById('growth');
  const playBtn = document.getElementById('play');
  let playing = true;
  let playStart = now();
  playBtn.addEventListener('click', () => {
    playing = !playing;
    if (playing) playStart = now() - (growth.value / 100) * 6500;
    playBtn.textContent = playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', String(playing));
  });
  growth.addEventListener('input', () => {
    playing = false;
    playBtn.textContent = 'Play';
    playBtn.setAttribute('aria-pressed', 'false');
  });

  function drawStages(t) {
    const { ctx, size } = stages;
    const { w, h } = size;
    ctx.clearRect(0, 0, w, h);
    const crop = CROP_BY_ID[shown];
    const cols = 6;
    const cell = w / cols;
    const T = Math.min(cell * 0.62, (h - 40) / 2.5, 96);
    let live;
    const cyc = ((now() - playStart) / 1000) % 8;
    if (playing) {
      live = Math.min(1, cyc / 6.5);
      growth.value = Math.round(live * 100);
    } else live = growth.value / 100;
    const liveReadyAge = playing ? cyc - 6.5 : 5;
    ctx.textAlign = 'center';
    ctx.font = '700 13px Nunito, system-ui, sans-serif';
    ctx.fillStyle = getComputedStyle(document.body).color;
    [...STAGES.map((s) => s[0]), `Live ${Math.round(live * 100)}%`].forEach((label, i) => ctx.fillText(label, cell * (i + 0.5), h - 8));
    for (let i = 0; i < cols; i++) {
      const p = i < 5 ? STAGES[i][1] : live;
      const v = makeView(T, cell * (i + 0.5) - T / 2, h - 28 - T * DEPTH - T * BLOCK);
      drawTile(ctx, v, { x: 0, y: 0, type: crop.wild ? 'bramble' : 'planted' }, () => false);
      const c = v.center(0, 0);
      const readyAge = i === 5 ? (live >= 1 ? liveReadyAge : null) : 5;
      drawCrop(ctx, crop, c.x, c.y, v.s, p, t, { phase: i * 1.1, readyAge, sway: SWAY });
    }
  }

  // ── Character line-up ──────────────────────────────────────────────────
  const cast = setup(document.getElementById('cast'));
  const CAST_LIST = [
    ['Farmer', (ctx, x, y, s, t) => drawFarmer(ctx, x, y, s, t)],
    ['Helper', (ctx, x, y, s, t) => drawHelper(ctx, x, y, s, t)],
    ['Fox', (ctx, x, y, s, t) => drawFox(ctx, x, y, s, t)],
    ['Baby fox', (ctx, x, y, s, t) => drawFox(ctx, x, y, s, t, { baby: true })],
    ['Burglar', (ctx, x, y, s, t) => drawBurglar(ctx, x, y, s, t, { dir: -1 })],
  ];
  // ── Big Table things ────────────────────────────────────────────────────
  const propBoard = setup(document.getElementById('props'));
  const PROP_LIST = [
    ['Singing', (ctx, x, y, s, t) => { drawHelper(ctx, x, y, s, t, { hat: true }); drawNote(ctx, x + 12 * s, y - 48 * s, s, t); }],
    ...PROPS.map((p) => [PROP_NAMES[p].replace(/^A /, ''), (ctx, x, y, s, t) => drawProp(ctx, x, y, s, t, p, { text: 'Biscuit', wobble: (t % 4) < 0.7 ? 1 - (t % 4) / 0.7 : 0 })]),
  ];
  // ── Moflins ─────────────────────────────────────────────────────────────
  const moflinBoard = setup(document.getElementById('moflins'));
  const MOFLIN_LIST = Object.keys(MOFLIN_FUR).map((color, i) => [
    color[0].toUpperCase() + color.slice(1),
    (ctx, x, y, s, t) => {
      drawMoflinGlow(ctx, x, y, 46 * s, 22 * s, color, t);
      const hop = ((t + i) % 3) < 0.6 ? ((t + i) % 3) / 0.6 : 0;
      drawMoflin(ctx, x, y, s, t, { color, hop, dir: i % 2 ? -1 : 1, phase: i });
    },
  ]);
  // ── More disasters (the third wave) ────────────────────────────────────
  const wave = (engine) => WAVE3_KINDS.filter((k) => WAVE3[k].engine === engine);
  // Drawn near their plain size so they fit on one tile here.
  const small = (k, s) => (s * 1.1) / SIZE3[k];
  const GIANT_LIST = wave('giant').map((k) => [WAVE3[k].name, (ctx, x, y, s, t) => {
    const hop = WAVE3[k].hop ? Math.max(0, Math.sin(t * 3)) * 0.5 : 0;
    drawGiant3(ctx, x, y, small(k, s), t, k, { held: 2, hop });
  }]);
  const DROP_LIST = wave('drop').map((k) => [WAVE3[k].name, (ctx, x, y, s, t) => {
    drawDrop3(ctx, x, y, small(k, s), t, k, 0.1 + ((t * 0.3) % 1) * 0.15);
  }]);
  const SPILL_LIST = wave('spill').map((k) => [WAVE3[k].name, (ctx, x, y, s, t) => {
    const T = 64 * s;
    const mess = WAVE3[k].mess;
    drawMess3Ground(ctx, { x: x - T / 2, y: y - T * DEPTH / 2, w: T, h: T * DEPTH }, mess, 2, t);
    if (PILE3.has(mess)) drawMess3Pile(ctx, x, y, s, mess, 2, t);
  }]);
  const SWARM_LIST = wave('swarm').map((k, i) => [WAVE3[k].name, (ctx, x, y, s, t) => {
    drawBug3(ctx, x, y, small(k, s) * 1.6, t, k, { carry: true, dir: i % 2 ? -1 : 1, seed: i * 0.21 });
  }]);
  const PIRATE_LIST = [
    ['Pirate ship', (ctx, x, y, s, t) => drawPirates3(ctx, x, y, small('pirates', s) * 0.55, t, { hits: 3, need: 8, fire: (t % 2.5) < 0.6 ? 1 - (t % 2.5) / 0.6 : 0 })],
    ['Gumball', (ctx, x, y, s, t) => drawCannonball3(ctx, x, y, small('cannonball', s), t, 40 + Math.sin(t * 2) * 10, 0.3)],
    ['Gumballs left', (ctx, x, y, s, t) => {
      const T = 64 * s;
      drawMess3Ground(ctx, { x: x - T / 2, y: y - T * DEPTH / 2, w: T, h: T * DEPTH }, 'gumballs', 1, t);
    }],
  ];
  const boards3 = [['giants3', GIANT_LIST], ['drops3', DROP_LIST], ['spills3', SPILL_LIST], ['swarms3', SWARM_LIST], ['pirates3', PIRATE_LIST]]
    .map(([id, list]) => [setup(document.getElementById(id)), list]);
  // ── At sea ──────────────────────────────────────────────────────────────
  const seaBoard = setup(document.getElementById('sea'));
  function drawSeaBand(t) {
    const { ctx, size } = seaBoard;
    const { w, h } = size;
    drawSea(ctx, w, h, t, 0, 0, 40);
    const n = VISITOR_KINDS.length;
    const s = Math.min(w / n / 230, h / 200);
    VISITOR_KINDS.forEach((kind, i) => {
      const x = (w / n) * (i + 0.5), y = h - 50;
      drawVisitor(ctx, kind, x, y, s, t + i, i === 1 ? -1 : 1);
      ctx.textAlign = 'center';
      ctx.font = '800 14px "Baloo 2", system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(VISITOR_NAMES[kind], x, h - 12);
    });
  }

  function drawCast(t, board = cast, CAST = CAST_LIST) {
    const { ctx, size } = board;
    const { w, h } = size;
    ctx.clearRect(0, 0, w, h);
    const n = CAST.length;
    const T = Math.min((w - 16) / n, (h - 40) / (DEPTH + BLOCK + 1.15), 150);
    const ox = (w - T * n) / 2;
    const oy = h - T * DEPTH - T * BLOCK - 30;
    const v = makeView(T, ox, oy);
    for (let i = 0; i < n; i++) drawTile(ctx, v, { x: i, y: 0, type: 'grass' }, (x, y) => y === 0 && x >= 0 && x < n);
    CAST.forEach(([name, draw], i) => {
      const c = v.center(i, 0);
      draw(ctx, c.x, c.y + v.D * 0.15, v.s, t + i * 0.7);
      ctx.textAlign = 'center';
      ctx.font = '800 14px "Baloo 2", system-ui, sans-serif';
      ctx.fillStyle = getComputedStyle(document.body).color;
      ctx.fillText(name, c.x, h - 8);
    });
  }

  // ── Palette swatches (HTML) ─────────────────────────────────────────────
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  document.getElementById('palette').innerHTML = PALETTE_GROUPS.map(([group, colors]) => `
    <div class="pgroup"><h3>${esc(group)}</h3><div class="swatches">${Object.entries(colors).map(([name, hex]) =>
      `<div class="sw"><span style="background:${esc(hex)}"></span><b>${esc(name)}</b><code>${esc(hex)}</code></div>`).join('')}</div></div>`).join('');

  // ── Controls ────────────────────────────────────────────────────────────
  const select = document.getElementById('crop');
  select.innerHTML = CROPS.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(fmt(c.value))} gold)</option>`).join('');
  function choose(id) {
    // Wild plants can be viewed but not planted.
    shown = id;
    if (!CROP_BY_ID[id].wild) {
      selected = id;
      select.value = id;
    }
    document.getElementById('stagesTitle').textContent = `How the ${CROP_BY_ID[id].name} grows`;
    playStart = now();
    playing = true;
    playBtn.textContent = 'Pause';
    playBtn.setAttribute('aria-pressed', 'true');
  }
  select.addEventListener('change', () => choose(select.value));
  const spreadBox = document.getElementById('spread');
  spreadBox.addEventListener('change', () => (spreading = spreadBox.checked));
  countBrambles();
  choose(selected);
  const zoom = document.getElementById('zoom');
  const zoomOut = document.getElementById('zoomval');
  zoom.addEventListener('input', () => {
    tileOverride = Number(zoom.value) || 0;
    zoomOut.textContent = tileOverride ? `${tileOverride}px` : 'Fit';
  });

  document.getElementById('ver').textContent = APP_VERSION;

  // ── Loop ────────────────────────────────────────────────────────────────
  function frame(ms) {
    const t = ms / 1000;
    drawScene(t);
    drawGallery(t);
    drawStages(t);
    drawCast(t);
    drawCast(t, propBoard, PROP_LIST);
    drawCast(t, moflinBoard, MOFLIN_LIST);
    for (const [board, list] of boards3) drawCast(t, board, list);
    drawSeaBand(t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
