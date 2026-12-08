// Art lab: animated preview of the farm growing island by island, from the
// 3×3 start to the Candy Castle. Uses the real growth module, so what you see
// is exactly the order the game will grow in.
import { ISLANDS, DEPTH, fullGrowthOrder } from './farmgrowth.js';
import { makeView, drawTile, drawBridge } from './art/tiles.js';
import { ease } from './art/kit.js';

{
  const canvas = document.getElementById('islands');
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

  const ORDER = fullGrowthOrder();
  const indexOf = new Map(ORDER.map((s, i) => [s.key, i]));
  // Where each island's steps start and end in ORDER.
  const span = ISLANDS.map(() => [Infinity, -1]);
  ORDER.forEach((s, i) => {
    span[s.island][0] = Math.min(span[s.island][0], i);
    span[s.island][1] = Math.max(span[s.island][1], i);
  });
  const byRow = ORDER.map((s, i) => ({ ...s, i })).sort((a, b) => a.y - b.y || a.x - b.x);
  const bbox = (pts) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x0, y0, x1: x1 + 1, y1: y1 + 1 };
  };
  const islandBox = ISLANDS.map((isl) => bbox([...isl.tiles, ...isl.bridge.map((b) => [b.x, b.y])]));
  const worldBox = bbox(ORDER.map((s) => [s.x, s.y]));

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SECONDS_PER_ISLAND = 3.2, HOLD = 1.6;
  let idx = 9; // the 3×3 start is already there
  let hold = 0;
  let playing = true;
  let follow = true;
  let banner = null;
  const cam = { x: 0, y: 0, T: 40 };
  let camReady = false;

  const playBtn = document.getElementById('islandsPlay');
  const viewBtn = document.getElementById('islandsView');
  const label = document.getElementById('islandsLabel');
  const chips = document.getElementById('islandChips');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  chips.innerHTML = ISLANDS.map((isl, i) => `<button type="button" data-i="${i}">${esc(isl.shape.name)}</button>`).join('');
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = Number(b.dataset.i);
    idx = i === 0 ? 9 : span[i][0];
    hold = 0;
    banner = null;
    playing = true;
    playBtn.textContent = 'Pause';
  });
  playBtn.addEventListener('click', () => {
    if (idx >= ORDER.length) { idx = 9; hold = 0; banner = null; playing = true; }
    else playing = !playing;
    playBtn.textContent = playing ? 'Pause' : 'Play';
  });
  viewBtn.addEventListener('click', () => {
    follow = !follow;
    viewBtn.textContent = follow ? 'Show whole map' : 'Follow the growing island';
  });

  const islandAt = (i) => (i >= ORDER.length ? ISLANDS.length - 1 : ORDER[Math.min(ORDER.length - 1, Math.floor(i))].island);

  let last = performance.now();
  function frame(ms) {
    const dt = Math.max(0, Math.min(0.1, (ms - last) / 1000));
    last = ms;
    const cur = islandAt(idx);

    // Advance the playhead; pause briefly with a banner when an island completes.
    if (playing && idx < ORDER.length) {
      if (hold > 0) hold -= dt;
      else {
        const isl = ISLANDS[cur];
        const before = Math.floor(idx);
        idx += (isl.tiles.length / SECONDS_PER_ISLAND) * dt;
        if (Math.floor(idx) > span[cur][1] && before <= span[cur][1]) {
          idx = span[cur][1] + 1;
          hold = HOLD;
          banner = { text: cur === ISLANDS.length - 1 ? 'Your farm is complete!' : `You grew a ${isl.shape.name} island!`, at: ms };
        }
      }
      if (idx >= ORDER.length) { playing = false; playBtn.textContent = 'Play again'; }
    }
    // While the banner shows, keep looking at the island that just finished.
    const showing = islandAt(Math.min(hold > 0 ? idx - 1 : idx, ORDER.length - 1));
    const done = idx >= ORDER.length;
    const pct = done ? 100 : Math.round((100 * Math.max(0, Math.floor(idx) - span[showing][0])) / (span[showing][1] - span[showing][0] + 1));
    label.textContent = done ? 'All 12 islands grown' : `${ISLANDS[showing].shape.name} island: ${pct}%`;
    chips.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === showing)));

    // Camera: frame the growing island (or the whole map), easing smoothly.
    const box = follow && !done ? islandBox[showing] : worldBox;
    const bw = box.x1 - box.x0 + 2, bh = (box.y1 - box.y0) * DEPTH + 2;
    const T = Math.max(4, Math.min(64, size.w / bw, size.h / bh));
    const tx = (box.x0 + box.x1) / 2, ty = (box.y0 + box.y1) / 2;
    const k = camReady && !reduced ? 1 - Math.exp(-dt * 3) : 1;
    cam.T += (T - cam.T) * k;
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
    camReady = true;
    const view = makeView(cam.T, size.w / 2 - cam.x * cam.T, size.h / 2 - cam.y * cam.T * DEPTH);

    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, size.h);
    sky.addColorStop(0, '#bfe8ff');
    sky.addColorStop(1, '#ecfbff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size.w, size.h);

    const has = (x, y) => {
      const i = indexOf.get(`${x},${y}`);
      return i !== undefined && i < idx && ORDER[i].kind === 'land';
    };
    // Faint dotted outline of the rest of the growing island: the shape to come.
    if (!done) {
      ctx.save();
      ctx.setLineDash([Math.max(2, cam.T * 0.15), Math.max(2, cam.T * 0.12)]);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(1, cam.T * 0.05);
      for (const [x, y] of ISLANDS[showing].tiles) {
        if (has(x, y)) continue;
        const r = view.rect(x, y);
        ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
      }
      ctx.restore();
    }
    // Grown land and bridges, back to front; the newest tiles rise and pop in.
    for (const s of byRow) {
      if (s.i >= idx) continue;
      const age = idx - s.i;
      const pop = Math.min(1, age / 6);
      ctx.save();
      if (pop < 1) {
        ctx.globalAlpha = pop;
        ctx.translate(0, (1 - ease.back(pop)) * cam.T * 0.5);
      }
      if (s.kind === 'bridge') drawBridge(ctx, view, s.x, s.y, s.dir);
      else drawTile(ctx, view, { x: s.x, y: s.y, type: 'grass' }, has);
      ctx.restore();
    }
    // Celebration banner.
    if (banner) {
      const a = (ms - banner.at) / 1000;
      if (a > HOLD + 0.6) banner = null;
      else {
        const k2 = ease.back(Math.min(1, a * 3));
        ctx.save();
        ctx.globalAlpha = Math.min(1, (HOLD + 0.6 - a) * 2);
        ctx.translate(size.w / 2, size.h * 0.16);
        ctx.scale(k2, k2);
        ctx.font = `800 ${Math.max(22, Math.min(40, size.w / 18))}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#7a4528';
        ctx.strokeText(banner.text, 0, 0);
        ctx.fillStyle = '#ffd84a';
        ctx.fillText(banner.text, 0, 0);
        ctx.restore();
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
