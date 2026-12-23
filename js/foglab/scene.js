// Lighthouse Steer: the drawing. A blue sea seen from above with rock candy
// rocks, striped lighthouses on sandy islands, whirlpools, currents and
// marshmallow icebergs, all under soft pink cotton candy fog. The boat's
// lantern glows; the dock's light blinks through the fog.
import * as R from './round.js';
import { CANDY } from '../art/palette.js';
import { ball, oval, outline, shade, mix, rrect, shadow, gloss, sparkle, hash, poly } from '../art/kit.js';

const TAU = Math.PI * 2;
const ROCK_COLORS = [CANDY.bubblegum, CANDY.sky, CANDY.grape, CANDY.mint, CANDY.lemon];

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** A rock candy rock: a cluster of pastel crystals. */
export function drawRock(ctx, x, y, r, id) {
  shadow(ctx, x + r * 0.15, y + r * 0.25, r * 1.05, r * 0.7, 0.25);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = hash(id, i) * TAU, d = r * 0.42 * hash(id, i + 9);
    const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
    const s = r * (0.5 + 0.25 * hash(id, i + 3));
    const rot = hash(id, i + 5) * TAU;
    const pts = [0, 1, 2, 3, 4, 5].map((k) => {
      const ang = rot + (k / 6) * TAU;
      const rr = s * (k % 2 ? 0.75 : 1);
      return [cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr];
    });
    poly(ctx, pts, ROCK_COLORS[(id + i) % ROCK_COLORS.length], 1.4);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(pts[3][0], pts[3][1]); ctx.lineTo(pts[4][0], pts[4][1]); ctx.closePath(); ctx.fill();
  }
}

/** A striped lighthouse on a sandy island; lit: glowing with a turning beam. */
export function drawLighthouse(ctx, x, y, r, lit, t) {
  oval(ctx, x, y + r * 0.1, r * 1.25, r * 0.95, CANDY.peanut, { glossy: false, line: 1.6 });
  shadow(ctx, x + r * 0.3, y + r * 0.35, r * 0.5, r * 0.25, 0.25);
  // The tower (seen from a little above): stripes, a red cap, the lamp.
  const w = r * 0.55, top = y - r * 1.5;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y + r * 0.2); ctx.lineTo(x - w * 0.35, top); ctx.lineTo(x + w * 0.35, top); ctx.lineTo(x + w / 2, y + r * 0.2);
  ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill(); outline(ctx, CANDY.cream, 1.6);
  ctx.save(); ctx.clip();
  ctx.fillStyle = CANDY.cherry;
  for (let k = 0; k < 3; k++) ctx.fillRect(x - w, top + r * (0.25 + k * 0.5), w * 2, r * 0.22);
  ctx.restore();
  ball(ctx, x, top - r * 0.12, r * 0.28, lit ? CANDY.lemon : CANDY.cream, { line: 1.2 });
  rrect(ctx, x - w * 0.45, top - r * 0.5, w * 0.9, r * 0.18, 3);
  ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.2);
  if (lit) {
    const g = ctx.createRadialGradient(x, top, 0, x, top, r * 2.4);
    g.addColorStop(0, 'rgba(255,216,74,0.6)'); g.addColorStop(1, 'rgba(255,216,74,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, top, r * 2.4, 0, TAU); ctx.fill();
  }
}

/** The boat: a gumdrop-pink hull, a little sail and a glowing lantern. */
export function drawBoat(ctx, x, y, u, a, t) {
  shadow(ctx, x + 3, y + 5, u * 1.2, u * 0.7, 0.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  // Wake.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = u * 0.12; ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-u * 0.9, s * u * 0.35); ctx.quadraticCurveTo(-u * 1.6, s * u * 0.6, -u * 2.2, s * u * (0.9 + 0.1 * Math.sin(t * 6))); ctx.stroke(); }
  // Hull.
  ctx.beginPath();
  ctx.moveTo(u * 1.2, 0);
  ctx.quadraticCurveTo(u * 0.6, -u * 0.62, -u * 0.9, -u * 0.5);
  ctx.quadraticCurveTo(-u * 1.1, 0, -u * 0.9, u * 0.5);
  ctx.quadraticCurveTo(u * 0.6, u * 0.62, u * 1.2, 0);
  ctx.closePath();
  ctx.fillStyle = CANDY.strawberry; ctx.fill(); outline(ctx, CANDY.strawberry, u * 0.1);
  oval(ctx, -u * 0.05, 0, u * 0.75, u * 0.36, CANDY.cream, { glossy: false, line: u * 0.06 });
  // A little sail (seen from above: a stripe with a mast dot).
  ctx.beginPath(); ctx.moveTo(-u * 0.1, -u * 0.05); ctx.quadraticCurveTo(-u * 0.5, -u * 0.6, -u * 0.6, -u * 0.05); ctx.closePath();
  ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, CANDY.sky, u * 0.05);
  ball(ctx, -u * 0.1, 0, u * 0.1, CANDY.chocolate, { glossy: false, line: u * 0.04 });
  // The lantern at the front.
  ball(ctx, u * 0.75, 0, u * 0.2, CANDY.lemon, { line: u * 0.05 });
  ctx.restore();
}

/** The dock: cookie planks on posts, a lamp that blinks. */
function drawDock(ctx, x, y, u, t) {
  for (const [px, py] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) ball(ctx, x + px * u, y + py * u, u * 0.16, CANDY.chocolate, { glossy: false, line: 1 });
  for (let i = -2; i <= 2; i++) {
    rrect(ctx, x - u * 1.1, y + i * u * 0.26 - u * 0.11, u * 2.2, u * 0.22, u * 0.06);
    ctx.fillStyle = CANDY.cookie; ctx.fill(); outline(ctx, CANDY.cookie, 1.2);
  }
  // Flag.
  ctx.strokeStyle = CANDY.chocolate; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + u * 0.8, y - u * 0.5); ctx.lineTo(x + u * 0.8, y - u * 1.4); ctx.stroke();
  const f = Math.sin(t * 5) * u * 0.08;
  ctx.beginPath(); ctx.moveTo(x + u * 0.8, y - u * 1.4); ctx.lineTo(x + u * 1.4, y - u * 1.25 + f); ctx.lineTo(x + u * 0.8, y - u * 1.1); ctx.closePath();
  ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 1);
}

export function createScene() {
  let t = 0;
  let cam = null;
  let view = { k: 1, ox: 0, oy: 0 };
  let fogCanvas = null, fogCtx = null, fogImg = null;
  let bonks = [];
  let rings = [];

  return {
    reset() { cam = null; bonks = []; rings = []; },
    update(dt) {
      t += dt;
      for (const b of bonks) b.t += dt;
      bonks = bonks.filter((b) => b.t < 0.6);
      for (const r of rings) r.t += dt;
      rings = rings.filter((r) => r.t < 1.2);
    },
    onEvent(e) {
      if (e.type === 'bonk') bonks.push({ x: e.x, y: e.y, t: 0 });
      if (e.type === 'lit') rings.push({ x: e.x, y: e.y, t: 0 });
    },
    /** A screen point on the sea. */
    toSea(x, y) { return { x: (x - view.ox) / view.k, y: (y - view.oy) / view.k }; },
    draw(ctx, s, W, H, _now, pad = { top: 84, bottom: 24 }) {
      const m = s.sea, b = s.boat, night = !!s.level.night;
      const k = Math.max(0.55, Math.min(1, W / 950, (H - pad.top) / 620));
      const vw = W / k, vh = (H - pad.top - pad.bottom) / k;
      cam ??= { x: b.x, y: b.y };
      cam.x += (b.x - cam.x) * 0.12;
      cam.y += (b.y - cam.y) * 0.12;
      const cx = Math.max(Math.min(vw / 2, m.w / 2), Math.min(Math.max(m.w - vw / 2, m.w / 2), cam.x));
      const cy = Math.max(Math.min(vh / 2, m.h / 2), Math.min(Math.max(m.h - vh / 2, m.h / 2), cam.y));
      const ox = W / 2 - cx * k, oy = pad.top + (H - pad.top - pad.bottom) / 2 - cy * k;
      view = { k, ox, oy };
      // The sea (and a soft sandy edge beyond it).
      ctx.fillStyle = night ? shade(CANDY.blueberry, 0.45) : mix(CANDY.peanut, CANDY.cream, 0.4);
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(k, k);
      const sea = ctx.createLinearGradient(0, 0, 0, m.h);
      sea.addColorStop(0, night ? shade(CANDY.blueberry, 0.3) : CANDY.sky);
      sea.addColorStop(1, night ? shade(CANDY.blueberry, 0.5) : mix(CANDY.sky, CANDY.blueberry, 0.35));
      rrect(ctx, 0, 0, m.w, m.h, 30);
      ctx.fillStyle = sea; ctx.fill();
      // Little wave marks.
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (let i = 0; i < (m.w * m.h) / 22000; i++) {
        const wx = hash(i, 1) * m.w, wy = hash(i, 2) * m.h + Math.sin(t + i) * 4;
        ctx.beginPath(); ctx.arc(wx, wy, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      }
      // Currents: streaks drifting along.
      for (const c of m.currents) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
        for (let i = 0; i < 18; i++) {
          const sx = c.x + 30 + hash(i, 4) * (c.w - 60);
          const sy = ((hash(i, 5) * c.h + t * c.vy) % c.h + c.h) % c.h;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + c.vx * 0.3, sy + Math.sign(c.vy) * 26); ctx.stroke();
        }
      }
      // Whirlpools.
      for (const w of m.whirls) {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
        for (let arm = 0; arm < 3; arm++) {
          ctx.beginPath();
          for (let i = 0; i <= 30; i++) {
            const f = i / 30, a = arm * (TAU / 3) + f * 5 + t * 2.4, rr = w.r * (1 - f) * 0.95;
            const px = w.x + Math.cos(a) * rr, py = w.y + Math.sin(a) * rr;
            if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
      }
      // Rocks, icebergs, lighthouses, the dock.
      const houseIds = new Set(m.houses.map((h) => `${h.x},${h.y}`));
      for (const r of m.rocks) if (!houseIds.has(`${r.x},${r.y}`)) drawRock(ctx, r.x, r.y, r.r, r.id ?? Math.round(r.x));
      for (const g of s.bergs) {
        shadow(ctx, g.x + 6, g.y + 8, g.r * 1.1, g.r * 0.8, 0.2);
        ball(ctx, g.x, g.y, g.r, '#ffffff', { line: 2 });
        ball(ctx, g.x - g.r * 0.1, g.y - g.r * 0.12, g.r * 0.7, mix('#ffffff', CANDY.cream, 0.5), { glossy: false, line: 0 });
        gloss(ctx, g.x, g.y, g.r);
      }
      drawDock(ctx, s.dock.x, s.dock.y, R.DOCK_R, t);
      for (const lh of s.houses) drawLighthouse(ctx, lh.x, lh.y, lh.r, lh.lit, t);
      drawBoat(ctx, b.x, b.y, R.BOAT_R, b.a, t);
      // The fog.
      drawFog(ctx, s, night);
      // Lights that show through the fog: the dock's blinking lamp, lit lighthouses' beams, the lantern.
      const blink = 0.55 + 0.45 * Math.sin(t * 4);
      glow(ctx, s.dock.x, s.dock.y - R.DOCK_R * 0.5, 90 + 30 * blink, `rgba(255,216,74,${0.55 * blink + 0.2})`);
      ball(ctx, s.dock.x, s.dock.y - R.DOCK_R * 0.5, 10, CANDY.lemon, { line: 1.5 });
      for (const lh of s.houses) {
        if (!lh.lit) continue;
        const top = lh.y - lh.r * 1.5, a = t * 1.3 + lh.id;
        ctx.save();
        ctx.translate(lh.x, top);
        ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, 420, 0);
        g.addColorStop(0, 'rgba(255,240,180,0.55)'); g.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(420, -60); ctx.lineTo(420, 60); ctx.closePath(); ctx.fill();
        ctx.restore();
        ball(ctx, lh.x, top - lh.r * 0.12, lh.r * 0.28, CANDY.lemon, { line: 1.2 });
      }
      glow(ctx, b.x + Math.cos(b.a) * 15, b.y + Math.sin(b.a) * 15, 60, 'rgba(255,230,150,0.35)');
      // Bonks and lighthouse rings.
      for (const p of bonks) {
        ctx.globalAlpha = 1 - p.t / 0.6;
        for (let i = 0; i < 4; i++) sparkle(ctx, p.x + Math.cos(i * 1.6) * 18 * (1 + p.t * 2), p.y + Math.sin(i * 1.6) * 18 * (1 + p.t * 2), 7, t + i, CANDY.lemon);
      }
      ctx.globalAlpha = 1;
      for (const r of rings) {
        ctx.strokeStyle = `rgba(255,216,74,${1 - r.t / 1.2})`; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(r.x, r.y, 40 + r.t * 260, 0, TAU); ctx.stroke();
      }
      ctx.restore();
      // The dock off screen? A little lamp arrow at the edge points the way.
      const dx = ox + s.dock.x * k, dy = oy + s.dock.y * k;
      const top = pad.top + 30, bot = H - pad.bottom - 30;
      if (dx < 20 || dx > W - 20 || dy < top || dy > bot) {
        const bx = ox + b.x * k, by = oy + b.y * k;
        const a = Math.atan2(dy - by, dx - bx);
        // Walk out from the boat to the edge of the view.
        const tx = Math.cos(a) > 0 ? (W - 34 - bx) / Math.cos(a) : Math.cos(a) < 0 ? (34 - bx) / Math.cos(a) : Infinity;
        const ty = Math.sin(a) > 0 ? (bot - by) / Math.sin(a) : Math.sin(a) < 0 ? (top - by) / Math.sin(a) : Infinity;
        const d = Math.min(tx, ty);
        const ax = bx + Math.cos(a) * d, ay = by + Math.sin(a) * d;
        const pulse = 1 + 0.12 * Math.sin(t * 5);
        glow(ctx, ax, ay, 34 * pulse, 'rgba(255,216,74,0.5)');
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(a);
        ctx.scale(pulse, pulse);
        ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -12); ctx.lineTo(-3, 0); ctx.lineTo(-8, 12); ctx.closePath();
        ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 2);
        ctx.restore();
      }
    },
  };

  function glow(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,216,74,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  function drawFog(ctx, s, night) {
    const [fr, fg, fb] = night ? [120, 86, 150] : [255, 205, 232];
    const doc = globalThis.document;
    if (doc?.createElement) {
      if (!fogCanvas || fogCanvas.width !== s.cols || fogCanvas.height !== s.rows) {
        fogCanvas = doc.createElement('canvas');
        fogCanvas.width = s.cols; fogCanvas.height = s.rows;
        fogCtx = fogCanvas.getContext('2d');
        fogImg = fogCtx.createImageData(s.cols, s.rows);
      }
      const d = fogImg.data;
      for (let i = 0; i < s.fog.length; i++) {
        const wob = 0.92 + 0.08 * Math.sin(t * 0.8 + (i % s.cols) * 0.7 + Math.floor(i / s.cols) * 0.5);
        d[i * 4] = fr; d[i * 4 + 1] = fg; d[i * 4 + 2] = fb;
        d[i * 4 + 3] = Math.round(255 * Math.min(1, s.fog[i]) * wob * (night ? 0.97 : 0.95));
      }
      fogCtx.putImageData(fogImg, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fogCanvas, 0, 0, s.cols * R.CELL, s.rows * R.CELL);
    } else {
      // (no canvas to paint into, as in the tests: plain squares)
      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          const f = s.fog[r * s.cols + c];
          if (f < 0.05) continue;
          ctx.fillStyle = `rgba(${fr},${fg},${fb},${(f * 0.95).toFixed(2)})`;
          ctx.fillRect(c * R.CELL, r * R.CELL, R.CELL, R.CELL);
        }
      }
    }
    // Puffy cotton candy tufts on the thick fog.
    for (let i = 0; i < 60; i++) {
      const x = hash(i, 11) * s.sea.w + Math.sin(t * 0.3 + i) * 20, y = hash(i, 12) * s.sea.h;
      const f = R.fogAt(s, x, y);
      if (f < 0.7) continue;
      ctx.fillStyle = night ? 'rgba(150,110,180,0.5)' : 'rgba(255,224,240,0.7)';
      for (const [dx, dy, rr] of [[0, 0, 34], [28, 6, 26], [-26, 8, 24]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, rr, 0, TAU); ctx.fill(); }
    }
  }
}
