// Art lab: a playground for the v2 art style. Renders a sample farm patch you
// can click (plow → plant → harvest), every crop at every growth stage, the
// characters up close, and the palette. Not part of the game itself.
import { makeView, drawTile, drawHover, DEPTH, BLOCK } from './art/tiles.js';
import { CROPS, CROP_BY_ID, drawCrop } from './art/crops.js';
import { drawFarmer, drawBurglar, drawFox, drawHelper } from './art/characters.js';
import { PALETTE_GROUPS, SPRINKLES, EARTH } from './art/palette.js';
import { sprinkle } from './art/kit.js';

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
  [[1, 1, 0.15], [2, 1, 0.5], [3, 1, 1], [4, 1, 0.8]].forEach(([x, y, p]) => plant(x, y, 'SPRINKLE_TREE', p));
  [[5, 2, 0.3], [6, 2, 1], [7, 2, 0.7], [2, 3, 1]].forEach(([x, y, p]) => plant(x, y, 'DONUT_BUSH', p));
  [[3, 3, 0.05], [4, 3, 0.55], [5, 3, 1], [6, 4, 1], [3, 4, 0.85]].forEach(([x, y, p]) => plant(x, y, 'GUMDROP_FLOWER', p));
  [[1, 3], [1, 4], [2, 4], [6, 1], [7, 1]].forEach(([x, y]) => (tiles.get(`${x},${y}`).type = 'plowed'));

  let selected = 'SPRINKLE_TREE';
  let gold = 0;
  let hover = null;
  let tileOverride = 0;
  const farmer = { x: 4.5, y: 4.5, fx: 4.5, fy: 4.5, tx: 4.5, ty: 4.5, moveAt: 0, actAt: -1e9, dir: 1 };
  const particles = [];
  const floaters = [];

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
    } else if (tile.type === 'planted' && progress(tile) >= 1) {
      const crop = CROP_BY_ID[tile.crop];
      tile.type = 'plowed';
      gold += crop.value;
      document.getElementById('gold').textContent = gold.toLocaleString();
      burst(c.x, c.y - view.T * 0.5, [crop.color, ...SPRINKLES], 22, view.T * 0.09);
      floaters.push({ x: c.x, y: c.y - view.T * 0.8, born: now(), text: `+${crop.value.toLocaleString()}` });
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

  // Wandering characters: fox family along the back, burglar along the front.
  function pingPong(t, speed, a, b) {
    const len = b - a, d = (t * speed) % (2 * len);
    return d < len ? [a + d, 1] : [b - (d - len), -1];
  }

  function drawScene(t) {
    const { ctx, size } = scene;
    layout();
    const { w, h } = size;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#bfe8ff');
    sky.addColorStop(1, '#ecfbff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Soft clouds drifting.
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 3; i++) {
      const cx = ((t * (6 + i * 3) + i * 380) % (w + 300)) - 150;
      const cy = 30 + i * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, cy - 9, 28, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 24, cy - 5, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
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
  }

  // ── Growth stages grid ──────────────────────────────────────────────────
  const stages = setup(document.getElementById('stages'));
  const STAGES = [['Seed', 0.04], ['Sprout', 0.25], ['Growing', 0.55], ['Almost', 0.85], ['Ready', 1]];
  const growth = document.getElementById('growth');
  const playBtn = document.getElementById('play');
  let playing = true;
  const playStart = now();
  playBtn.addEventListener('click', () => {
    playing = !playing;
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
    const cols = 6, rows = CROPS.length;
    const headH = 26, nameH = 22;
    const cell = Math.min(w / cols, (h - headH) / rows - nameH * 0.2);
    const T = Math.min(cell * 0.62, 84);
    const x0 = (w - cell * cols) / 2;
    let live;
    if (playing) {
      const cyc = ((now() - playStart) / 1000) % 8;
      live = Math.min(1, cyc / 6.5);
      growth.value = Math.round(live * 100);
    } else live = growth.value / 100;
    const liveReadyAge = playing ? ((now() - playStart) / 1000) % 8 - 6.5 : 5;

    ctx.textAlign = 'center';
    ctx.font = '700 13px Nunito, system-ui, sans-serif';
    ctx.fillStyle = getComputedStyle(document.body).color;
    [...STAGES.map((s) => s[0]), `Live ${Math.round(live * 100)}%`].forEach((label, i) => ctx.fillText(label, x0 + cell * (i + 0.5), 16));

    const rowH = (h - headH) / rows;
    CROPS.forEach((crop, r) => {
      const cy = headH + rowH * r;
      ctx.textAlign = 'left';
      ctx.font = '800 14px "Baloo 2", system-ui, sans-serif';
      ctx.fillStyle = getComputedStyle(document.body).color;
      ctx.fillText(crop.name, x0 + 6, cy + 16);
      for (let i = 0; i < cols; i++) {
        const p = i < 5 ? STAGES[i][1] : live;
        const ox = x0 + cell * (i + 0.5) - T / 2;
        const oy = cy + rowH - T * DEPTH - T * BLOCK - 8;
        const v = makeView(T, ox, oy);
        drawTile(ctx, v, { x: 0, y: 0, type: 'planted' }, () => false);
        const c = v.center(0, 0);
        const readyAge = i === 5 ? (live >= 1 ? liveReadyAge : null) : 5;
        drawCrop(ctx, crop, c.x, c.y, v.s, p, t, { phase: i * 1.1 + r, readyAge, sway: SWAY });
      }
    });
  }

  // ── Character line-up ──────────────────────────────────────────────────
  const cast = setup(document.getElementById('cast'));
  const CAST = [
    ['Farmer', (ctx, x, y, s, t) => drawFarmer(ctx, x, y, s, t)],
    ['Helper', (ctx, x, y, s, t) => drawHelper(ctx, x, y, s, t)],
    ['Fox', (ctx, x, y, s, t) => drawFox(ctx, x, y, s, t)],
    ['Baby fox', (ctx, x, y, s, t) => drawFox(ctx, x, y, s, t, { baby: true })],
    ['Burglar', (ctx, x, y, s, t) => drawBurglar(ctx, x, y, s, t, { dir: -1 })],
  ];
  function drawCast(t) {
    const { ctx, size } = cast;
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
  const picker = document.getElementById('picker');
  picker.innerHTML = CROPS.map((c) => `<button type="button" data-id="${esc(c.id)}" aria-pressed="${c.id === selected}"><i style="background:${esc(c.color)}"></i>${esc(c.name)}</button>`).join('');
  picker.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    selected = b.dataset.id;
    picker.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  const zoom = document.getElementById('zoom');
  const zoomOut = document.getElementById('zoomval');
  zoom.addEventListener('input', () => {
    tileOverride = Number(zoom.value) || 0;
    zoomOut.textContent = tileOverride ? `${tileOverride}px` : 'Fit';
  });

  // ── Loop ────────────────────────────────────────────────────────────────
  function frame(ms) {
    const t = ms / 1000;
    drawScene(t);
    drawStages(t);
    drawCast(t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
