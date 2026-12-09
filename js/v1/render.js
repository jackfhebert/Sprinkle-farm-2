// The v1 flat renderer: tiles, crops, the hover farmer, raiders, helpers and
// the CANDY BLAST burst, drawn the way the original game drew them.
import { TILE } from './rules.js';
import { drawV1Crop } from './crop-art.js';

const SOIL = { GRASS: '#86efac', PLOWED: '#78350f', CROP: '#451a03' };
const BLAST_MS = 500;
const SPRINKLES = ['#f472b6', '#60a5fa', '#34d399', '#fbbf24'];

/**
 * @param ctx    2D context, already scaled so 1 unit = 1 CSS pixel
 * @param state  game state from rules.js
 * @param v      layout from view.js
 * @param hover  hovered grid cell {x, y} or null
 * @param blast  {x, y, time} of the last CANDY BLAST, or null
 * @param now    current time in ms
 */
export function drawFarm(ctx, state, v, hover, blast, now) {
  const m = ctx;
  const { b, ox, oy } = v;

  for (const t of state.tiles) {
    const x = ox + t.x * b;
    const y = oy + t.y * b;
    const crop = t.type === TILE.PLANTED || t.type === TILE.GROWING || t.type === TILE.READY;
    m.beginPath();
    m.fillStyle = t.type === TILE.GRASS ? SOIL.GRASS : t.type === TILE.PLOWED ? SOIL.PLOWED : SOIL.CROP;
    // Small tiles are drawn as dots.
    if (b > 20) m.roundRect(x + 1, y + 1, b - 2, b - 2, 8);
    else m.arc(x + b / 2, y + b / 2, b / 2 - 1.5, 0, Math.PI * 2);
    m.fill();

    if (crop) {
      m.save();
      m.translate(x + b / 2, y + b);
      drawV1Crop(m, t.cropType || 'SPRINKLE_TREE', t.growthProgress / 100, t.type === TILE.READY, now);
      m.restore();
    }

    if (hover && hover.x === t.x && hover.y === t.y) {
      drawHoverFarmer(m, x + b / 2, y + b / 2);
      m.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      m.lineWidth = 2;
      m.strokeRect(x + 2, y + 2, b - 4, b - 4);
    }
  }

  for (const f of state.foxes) drawFox(m, ox + f.x * b + b / 2, oy + f.y * b + b / 2, f.isBaby);
  for (const r of state.burglars) drawBurglar(m, ox + r.x * b + b / 2, oy + r.y * b + b / 2);
  for (const h of state.helpers) drawHelper(m, ox + h.x * b + b / 2, oy + h.y * b + b / 2, h.workTimer > 0, now);

  if (blast && now - blast.time < BLAST_MS) drawBlast(m, blast, now - blast.time);
}

/** The little farmer (blue shirt, yellow hat, pipe) on the hovered tile. */
export function drawHoverFarmer(m, cx, cy) {
  m.save();
  m.translate(cx, cy);
  m.fillStyle = '#1e40af';
  m.fillRect(-10, 0, 20, 15);
  m.fillStyle = '#ffdbac';
  m.beginPath();
  m.arc(0, -10, 10, 0, Math.PI * 2);
  m.fill();
  m.fillStyle = '#fde047';
  m.fillRect(-18, -18, 36, 4);
  m.fillRect(-10, -26, 20, 8);
  m.fillStyle = '#78350f';
  m.fillRect(6, -8, 12, 3);
  m.fillRect(16, -12, 4, 6);
  m.fillStyle = 'rgba(200, 200, 200, 0.5)';
  m.beginPath();
  m.arc(18, -18, 3, 0, Math.PI * 2);
  m.fill();
  m.restore();
}

function leg(m, x) {
  m.beginPath();
  m.moveTo(x, 8);
  m.lineTo(x, 15);
  m.stroke();
}

export function drawFox(m, cx, cy, baby) {
  m.save();
  m.translate(cx, cy);
  const s = baby ? 0.6 : 1;
  m.scale(s, s);
  m.fillStyle = baby ? '#fb923c' : '#ea580c';
  m.beginPath();
  m.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
  m.fill();
  m.beginPath();
  m.arc(12, -5, 8, 0, Math.PI * 2);
  m.fill();
  // Tail.
  m.beginPath();
  m.moveTo(-15, 0);
  m.quadraticCurveTo(-25, -10, -20, 5);
  m.lineWidth = 6;
  m.strokeStyle = m.fillStyle;
  m.stroke();
  // Ear.
  m.beginPath();
  m.moveTo(8, -12);
  m.lineTo(12, -18);
  m.lineTo(16, -12);
  m.fill();
  m.lineWidth = 3;
  m.strokeStyle = m.fillStyle;
  for (const x of [8, 12, -8, -12]) leg(m, x);
  m.fillStyle = 'white';
  m.fillRect(13, -7, 2, 2);
  m.restore();
}

export function drawBurglar(m, cx, cy) {
  m.save();
  m.translate(cx, cy);
  m.fillStyle = '#000000';
  m.fillRect(-10, 0, 20, 15);
  m.beginPath();
  m.arc(0, -10, 10, 0, Math.PI * 2);
  m.fill();
  m.fillRect(-18, -18, 36, 4);
  m.fillRect(-10, -26, 20, 8);
  m.fillStyle = '#333333';
  m.fillRect(-8, -12, 16, 4);
  m.restore();
}

export function drawHelper(m, cx, cy, working, now) {
  m.save();
  m.translate(cx, cy);
  m.fillStyle = '#1d4ed8';
  m.fillRect(-10, 0, 20, 15);
  m.fillStyle = '#fcd34d';
  m.beginPath();
  m.arc(0, -10, 10, 0, Math.PI * 2);
  m.fill();
  m.fillStyle = '#fef3c7';
  m.fillRect(-18, -18, 36, 4);
  m.fillRect(-10, -26, 20, 8);
  if (working) {
    m.strokeStyle = 'white';
    m.lineWidth = 2;
    m.beginPath();
    m.arc(0, -10, 15 + Math.sin(now / 100) * 5, 0, Math.PI * 2);
    m.stroke();
  }
  m.restore();
}

export function drawBlast(m, blast, age) {
  m.save();
  m.translate(blast.x, blast.y);
  m.scale(1 + age / BLAST_MS, 1 + age / BLAST_MS);
  m.globalAlpha = 1 - age / BLAST_MS;
  m.fillStyle = '#ef4444';
  m.font = 'bold 24px sans-serif';
  m.textAlign = 'center';
  m.fillText('CANDY BLAST!', 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 20 + age / 10;
    m.fillStyle = SPRINKLES[i % 4];
    m.beginPath();
    m.arc(Math.cos(a) * r, Math.sin(a) * r, 4, 0, Math.PI * 2);
    m.fill();
  }
  m.restore();
}
