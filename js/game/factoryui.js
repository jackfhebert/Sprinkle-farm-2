// The Candy Factory panel: a little grid at the side of the farm screen.
// Pick a tool (Belt, Glazer, Wrapper, Eraser), then tap or drag on the grid.
// Belts follow your finger as you drag; tapping a belt or machine turns it.
// Rules live in factory.js; this file only draws and turns taps into actions.
import * as F from './factory.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, mix, rrect, sparkle } from '../art/kit.js';
import { CROP_BY_ID } from '../art/crops.js';

const C = 40;            // cell size (CSS px)
const COLS = F.FW + 2;   // chute + grid + shop
const TAU = Math.PI * 2;
const OPEN_KEY = 'sprinkle-factory-open';

/**
 * els: { box, canvas, tools (buttons with data-tool), hint, toggle, costs: { glaze, wrap } }
 * get(): the game state; set(next): replace it; fmt: number format; sound.
 */
export function createFactoryPanel({ els, get, set, fmt, sound }) {
  const { canvas } = els;
  const ctx = canvas.getContext('2d');
  let tool = 'belt';
  let drag = null;      // { x, y, moved, last: {x, y} }
  let tickAt = 0;       // when the last game tick ran (for smooth belts)
  let open = true;
  const pops = [];      // little "+gold" pops by the shop and "made!" sparkles
  try { open = localStorage.getItem(OPEN_KEY) !== 'closed'; } catch { /* private mode */ }

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = COLS * C * dpr;
  canvas.height = F.FH * C * dpr;
  canvas.style.width = `${COLS * C}px`;
  canvas.style.height = `${F.FH * C}px`;

  function showOpen() {
    els.box.classList.toggle('closed', !open);
    els.toggle.setAttribute('aria-expanded', String(open));
  }
  els.toggle.onclick = () => {
    open = !open;
    try { localStorage.setItem(OPEN_KEY, open ? 'open' : 'closed'); } catch { /* private mode */ }
    showOpen();
  };
  showOpen();

  for (const b of els.tools) {
    b.onclick = () => { tool = b.dataset.tool; refresh(); };
  }

  // ---- Input --------------------------------------------------------------------------

  const cellOf = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * COLS) - 1;
    const y = Math.floor(((e.clientY - r.top) / r.height) * F.FH);
    return { x, y, ok: x >= 0 && x < F.FW && y >= 0 && y < F.FH };
  };
  const apply = (fn) => {
    const s = get();
    const next = fn(s);
    if (next !== s) set(next);
    return next !== s;
  };

  canvas.addEventListener('pointerdown', (e) => {
    const c = cellOf(e);
    if (!c.ok) return;
    canvas.setPointerCapture?.(e.pointerId);
    const had = F.cellAt(get().factory, c.x, c.y);
    drag = { start: c, last: c, moved: false, had };
    if (tool === 'erase') { if (apply((s) => F.clearCell(s, c.x, c.y))) sound.play('rip'); return; }
    if (tool === 'belt') {
      if (!had) { apply((s) => F.placeBelt(s, c.x, c.y, 0)); sound.play('plow'); }
      return;
    }
    // A machine.
    if (had?.k === tool) return; // turned on pointerup
    if (apply((s) => F.placeMachine(s, c.x, c.y, tool, had ? had.d : 0))) sound.play('buy');
    else if (had?.k !== tool) flash(`Not enough gold for a ${tool === 'glaze' ? 'Glazer' : 'Wrapper'} yet.`);
    drag.placed = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const c = cellOf(e);
    // Dragged on into the shop: the last belt turns to feed it.
    if (tool === 'belt' && c.x === F.FW && c.y === F.SHOP_Y && drag.last.x === F.FW - 1 && drag.last.y === F.SHOP_Y) {
      if (F.cellAt(get().factory, drag.last.x, drag.last.y)?.k === 'belt') apply((s) => F.placeBelt(s, drag.last.x, drag.last.y, 0));
      drag.moved = true;
      return;
    }
    if (!c.ok || (c.x === drag.last.x && c.y === drag.last.y)) return;
    const dx = c.x - drag.last.x, dy = c.y - drag.last.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) { drag.last = c; return; } // jumped: start afresh here
    drag.moved = true;
    const d = dx === 1 ? 0 : dy === 1 ? 1 : dx === -1 ? 2 : 3;
    if (tool === 'erase') { if (apply((s) => F.clearCell(s, c.x, c.y))) sound.play('rip'); }
    else if (tool === 'belt') {
      // The belt you came from now points here, and this one carries on the same way.
      const prev = F.cellAt(get().factory, drag.last.x, drag.last.y);
      if (prev?.k === 'belt') apply((s) => F.placeBelt(s, drag.last.x, drag.last.y, d));
      const here = F.cellAt(get().factory, c.x, c.y);
      if (!here || here.k === 'belt') { apply((s) => F.placeBelt(s, c.x, c.y, d)); if (!here) sound.play('plow'); }
    }
    drag.last = c;
  });
  const end = () => {
    if (!drag) return;
    const { start, moved, had, last } = drag;
    // A belt line that ends right next to the shop feeds into it.
    if (moved && tool === 'belt' && last.x === F.FW - 1 && last.y === F.SHOP_Y && F.cellAt(get().factory, last.x, last.y)?.k === 'belt') {
      apply((s) => F.placeBelt(s, last.x, last.y, 0));
    }
    // A tap (no drag) on something already there turns it.
    if (!moved && had && tool !== 'erase' && (tool === 'belt' ? had.k === 'belt' : had.k === tool)) {
      apply((s) => F.rotateCell(s, start.x, start.y));
      sound.play('pop');
    }
    drag = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);


  let flashText = '', flashUntil = 0;
  function flash(text) { flashText = text; flashUntil = performance.now() + 2500; refresh(); }

  // ---- Events from the game ---------------------------------------------------------

  function onEvent(e) {
    if (e.type === 'ship') pops.push({ kind: 'coin', text: `+${fmt(e.gold)}`, x: COLS - 0.5, y: F.SHOP_Y + 0.5, born: performance.now(), box: e.kind === 'box' });
    if (e.type === 'made') pops.push({ kind: 'spark', x: e.x + 1.5, y: e.y + 0.5, born: performance.now() });
  }
  function ticked() { tickAt = performance.now(); }

  // ---- HUD bits ------------------------------------------------------------------------

  function refresh() {
    const s = get();
    const openNow = F.factoryOpen(s);
    els.box.hidden = !openNow;
    if (!openNow) return;
    for (const b of els.tools) b.classList.toggle('on', b.dataset.tool === tool);
    const cost = F.machineCost(s);
    els.costs.glaze.textContent = fmt(cost);
    els.costs.wrap.textContent = fmt(cost);
    for (const b of els.tools) if (b.dataset.tool === 'glaze' || b.dataset.tool === 'wrap') b.classList.toggle('poor', s.gold < cost);
    els.hint.textContent = performance.now() < flashUntil ? flashText : hintFor(s);
  }

  function hintFor(s) {
    const f = s.factory;
    if (!F.chuteLinked(f)) return 'Draw a belt from the candy chute to the shop!';
    if (F.jammed(f)) return 'Jam! The chute is full, so candy goes straight to gold.';
    if (!f.cells.some((c) => c && c.k !== 'belt')) return 'Add a Glazer (×1.5) or a Wrapper (3 candies → a gift box)!';
    return f.bonus > 0 ? `Factory bonus so far: +${fmt(f.bonus)} gold` : 'Every 4th candy you harvest rides the belt.';
  }

  // ---- Drawing ------------------------------------------------------------------------------

  function draw(now) {
    if (els.box.hidden || !open) return;
    const s = get();
    const f = s.factory;
    const t = now / 1000;
    const since = Math.min(0.1, (now - tickAt) / 1000);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, COLS * C, F.FH * C);
    // Factory floor: a checkerboard of pale tiles.
    for (let y = 0; y < F.FH; y++) for (let x = 0; x < F.FW; x++) {
      ctx.fillStyle = (x + y) % 2 ? mix(EARTH.stone, '#ffffff', 0.55) : mix(EARTH.stone, '#ffffff', 0.7);
      ctx.fillRect((x + 1) * C, y * C, C, C);
    }
    drawChute(f, t);
    drawShop(t);
    // Belts first, then machines, then the items riding on top.
    for (let y = 0; y < F.FH; y++) for (let x = 0; x < F.FW; x++) {
      const c = F.cellAt(f, x, y);
      if (c?.k === 'belt') drawBelt((x + 1) * C, y * C, c.d, t);
    }
    for (let y = 0; y < F.FH; y++) for (let x = 0; x < F.FW; x++) {
      const c = F.cellAt(f, x, y);
      if (c && c.k !== 'belt') drawMachine((x + 1) * C, y * C, c, t);
    }
    for (let y = 0; y < F.FH; y++) for (let x = 0; x < F.FW; x++) {
      const c = F.cellAt(f, x, y);
      if (c?.k !== 'belt' || !c.item) continue;
      // Slide smoothly between game ticks.
      const p = Math.min(1, c.item.p + (c.item.p < 1 ? F.BELT_SPEED * since : 0));
      const cx = (x + 1.5) * C + F.DX[c.d] * (p - 0.5) * C;
      const cy = (y + 0.5) * C + F.DY[c.d] * (p - 0.5) * C;
      drawItem(cx, cy, c.item, 1);
    }
    // Pops.
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i], age = (now - p.born) / 1000;
      if (age > 1) { pops.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = 1 - age;
      if (p.kind === 'coin') {
        ctx.font = `800 ${p.box ? 15 : 12}px "Baloo 2", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.fillStyle = p.box ? '#b45309' : '#7c4a03';
        ctx.strokeText(p.text, p.x * C - 4, p.y * C - 14 - age * 18);
        ctx.fillText(p.text, p.x * C - 4, p.y * C - 14 - age * 18);
      } else {
        for (let k = 0; k < 4; k++) {
          const a = k * TAU / 4 + age * 3;
          sparkle(ctx, p.x * C + Math.cos(a) * (8 + age * 14), p.y * C + Math.sin(a) * (8 + age * 14), 4, t * 8 + k, SPRINKLES[k]);
        }
      }
      ctx.restore();
    }
    if (performance.now() > flashUntil && flashText) { flashText = ''; refresh(); }
  }

  function drawChute(f, t) {
    const x = 0, y = F.CHUTE_Y * C;
    // A candy-striped pipe coming down from above into the first square.
    ctx.fillStyle = mix(CANDY.strawberry, '#ffffff', 0.15);
    rrect(ctx, x + 8, 0, C - 16, y + C * 0.55, 6);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    rrect(ctx, x + 8, 0, C - 16, y + C * 0.55, 6);
    ctx.clip();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    for (let k = -2; k < 6; k++) {
      ctx.beginPath();
      ctx.moveTo(x, k * 14 + ((t * 10) % 14));
      ctx.lineTo(x + C, k * 14 + 14 + ((t * 10) % 14));
      ctx.stroke();
    }
    ctx.restore();
    // The mouth, opening onto the grid.
    ctx.fillStyle = CANDY.licorice;
    rrect(ctx, x + 6, y + C * 0.3, C - 6, C * 0.42, 8);
    ctx.fill();
    // Candy waiting inside: a little number, red when it's jammed.
    const n = f.chute.length;
    if (n) {
      const jam = F.jammed(f);
      const bob = jam ? Math.sin(t * 10) * 2 : 0;
      ball(ctx, x + C * 0.5, y + C * 0.95 + bob, 10, jam ? CANDY.cherry : CANDY.lemon, { glossy: false, line: 1.2 });
      ctx.font = '800 12px "Baloo 2", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = jam ? '#ffffff' : CANDY.licorice;
      ctx.fillText(jam ? '!' : String(n), x + C * 0.5, y + C * 0.95 + bob + 1);
      ctx.textBaseline = 'alphabetic';
    }
  }

  function drawShop(t) {
    const x = (COLS - 1) * C, y = F.SHOP_Y * C;
    // A little stall with a striped awning and a coin sign.
    ctx.fillStyle = CANDY.cookie;
    rrect(ctx, x + 2, y + C * 0.35, C - 6, C * 0.62, 5);
    ctx.fill();
    ctx.fillStyle = CANDY.chocolate;
    rrect(ctx, x + 2, y + C * 0.45, 9, C * 0.42, 3);
    ctx.fill();
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = k % 2 ? '#ffffff' : CANDY.sky;
      ctx.beginPath();
      ctx.moveTo(x + k * (C / 4), y + C * 0.12);
      ctx.lineTo(x + (k + 1) * (C / 4), y + C * 0.12);
      ctx.lineTo(x + (k + 1) * (C / 4), y + C * 0.36);
      ctx.arc(x + (k + 0.5) * (C / 4), y + C * 0.36, C / 8, 0, Math.PI);
      ctx.fill();
    }
    ball(ctx, x + C * 0.62, y - 4 + Math.sin(t * 3) * 2, 8, CANDY.gold, { line: 1.2 });
    ctx.fillStyle = '#b45309';
    ctx.font = '800 11px "Baloo 2", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', x + C * 0.62, y);
  }

  function drawBelt(x, y, d, t) {
    ctx.save();
    ctx.translate(x + C / 2, y + C / 2);
    ctx.rotate(d * Math.PI / 2);
    ctx.fillStyle = mix(CANDY.licorice, EARTH.stone, 0.35);
    rrect(ctx, -C / 2 + 1, -C * 0.36, C - 2, C * 0.72, 7);
    ctx.fill();
    // Rolling chevrons.
    ctx.save();
    ctx.beginPath();
    rrect(ctx, -C / 2 + 1, -C * 0.36, C - 2, C * 0.72, 7);
    ctx.clip();
    ctx.strokeStyle = mix(CANDY.lemon, '#ffffff', 0.3);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const off = (t * F.BELT_SPEED * C) % (C / 2);
    for (let k = -2; k < 3; k++) {
      const cx = k * (C / 2) + off;
      ctx.beginPath();
      ctx.moveTo(cx - 5, -8);
      ctx.lineTo(cx + 3, 0);
      ctx.lineTo(cx - 5, 8);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawMachine(x, y, c, t) {
    const glaze = c.k === 'glaze';
    const body = glaze ? CANDY.bubblegum : CANDY.sky;
    const need = glaze ? 1 : F.WRAP_NEEDS;
    const busy = c.inp.length >= need && !c.out;
    const shake = busy ? Math.sin(t * 40) * 0.8 : 0;
    ctx.save();
    ctx.translate(x + C / 2 + shake, y + C / 2);
    // Output arrow (where it sends things).
    ctx.save();
    ctx.rotate(c.d * Math.PI / 2);
    ctx.fillStyle = CANDY.licorice;
    ctx.beginPath();
    ctx.moveTo(C * 0.5, 0);
    ctx.lineTo(C * 0.3, -7);
    ctx.lineTo(C * 0.3, 7);
    ctx.fill();
    ctx.restore();
    // Body.
    ctx.fillStyle = body;
    rrect(ctx, -C * 0.4, -C * 0.4, C * 0.8, C * 0.8, 9);
    ctx.fill();
    ctx.strokeStyle = mix(body, CANDY.licorice, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    if (glaze) {
      // A drizzle nozzle with a drip.
      ctx.fillStyle = CANDY.cream;
      rrect(ctx, -6, -C * 0.4 - 4, 12, 10, 3);
      ctx.fill();
      const drip = busy ? (t * 2) % 1 : 0;
      ball(ctx, 0, -C * 0.12 + drip * 10, 4, '#ffffff', { glossy: false, line: 0 });
    } else {
      // A big bow.
      ctx.fillStyle = CANDY.strawberry;
      ctx.beginPath();
      ctx.ellipse(-7, -C * 0.22, 7, 5, -0.4, 0, TAU);
      ctx.ellipse(7, -C * 0.22, 7, 5, 0.4, 0, TAU);
      ctx.fill();
      ball(ctx, 0, -C * 0.22, 3.5, CANDY.cherry, { glossy: false, line: 0 });
    }
    // How full it is: little dots, lit when filled.
    for (let k = 0; k < need; k++) {
      const dx = (k - (need - 1) / 2) * 9;
      ball(ctx, dx, C * 0.2, 3.5, k < c.inp.length ? CANDY.lemon : mix(body, '#ffffff', 0.5), { glossy: false, line: 1 });
    }
    // Making it: a little progress bar.
    if (busy) {
      const q = Math.min(1, c.t / (glaze ? F.GLAZE_SECS : F.WRAP_SECS));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-C * 0.3, C * 0.3, C * 0.6, 4);
      ctx.fillStyle = CANDY.mint;
      ctx.fillRect(-C * 0.3, C * 0.3, C * 0.6 * q, 4);
    }
    ctx.restore();
    if (c.out) drawItem(x + C / 2 + F.DX[c.d] * C * 0.3, y + C / 2 + F.DY[c.d] * C * 0.3, c.out, 0.85);
  }

  function drawItem(x, y, item, k) {
    const col = CROP_BY_ID[item.crop]?.color ?? CANDY.bubblegum;
    if (item.kind === 'box') {
      // A gift box with a ribbon.
      ctx.fillStyle = col;
      rrect(ctx, x - 9 * k, y - 8 * k, 18 * k, 16 * k, 3 * k);
      ctx.fill();
      ctx.strokeStyle = mix(col, CANDY.licorice, 0.4);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = item.golden ? CANDY.gold : '#ffffff';
      ctx.fillRect(x - 2 * k, y - 8 * k, 4 * k, 16 * k);
      ctx.fillRect(x - 9 * k, y - 2 * k, 18 * k, 4 * k);
      ctx.beginPath();
      ctx.ellipse(x - 4 * k, y - 10 * k, 4 * k, 3 * k, -0.5, 0, TAU);
      ctx.ellipse(x + 4 * k, y - 10 * k, 4 * k, 3 * k, 0.5, 0, TAU);
      ctx.fill();
      return;
    }
    ball(ctx, x, y, 8 * k, col, { line: 1.2 });
    if (item.golden) {
      ctx.strokeStyle = CANDY.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 10 * k, 0, TAU);
      ctx.stroke();
    }
    if (item.kind === 'glazed') {
      // A white drizzle and sprinkles on top.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2 * k;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 6 * k, y - 2 * k);
      ctx.quadraticCurveTo(x - 2 * k, y - 7 * k, x, y - 2 * k);
      ctx.quadraticCurveTo(x + 3 * k, y + 3 * k, x + 6 * k, y - 3 * k);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = SPRINKLES[i];
        ctx.fillRect(x - 4 * k + i * 3.5 * k, y + 2 * k - (i % 2) * 3 * k, 2.4 * k, 1.4 * k);
      }
    }
  }

  return { draw, refresh, onEvent, ticked, get tool() { return tool; } };
}
