// The walk-around map: the whole anthill cut open, with a door to each of the
// sneaking levels. The farmer walks from door to door. (Moving about is pure;
// drawing is at the bottom.)
import { WALLS, baby } from './nestdeep.js';
import { drawFarmer } from '../art/characters.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, hash, litFill, mix, outline, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';

const LAYOUT = {
  wide: { w: 1000, h: 640, at: [[185, 205], [500, 215], [815, 260], [760, 440], [445, 425], [175, 545]] },
  tall: { w: 560, h: 900, at: [[140, 235], [410, 290], [150, 430], [410, 530], [150, 670], [400, 800]] },
};
export const layoutFor = (W, H) => (H > W ? LAYOUT.tall : LAYOUT.wide);
const SPEED = 330;

/** doors: [{ name, stars, open, baby }]. at: the door he's standing at. */
export const newMap = (doors, at = 0) => ({ doors, at, to: null, k: 0, goal: null, dir: 1, gait: 0 });
/** One step along the tunnel to the next door, if it's open. */
function stepTo(m, to) { if (to < 0 || to >= m.doors.length || !m.doors[to].open || m.to != null) return false; m.to = to; m.k = 0; return true; }
/** An arrow key: whichever way along the tunnel goes most like that. True if he set off. */
export function push(m, dx, dy, L = LAYOUT.wide) {
  if (m.to != null) return false;
  m.goal = null;
  const [x, y] = L.at[m.at];
  const best = [m.at - 1, m.at + 1].filter((i) => L.at[i]).map((i) => { const ex = L.at[i][0] - x, ey = L.at[i][1] - y; return { i, dot: (ex * dx + ey * dy) / Math.hypot(ex, ey) }; }).sort((a, b) => b.dot - a.dot)[0];
  return best && best.dot > 0.25 ? stepTo(m, best.i) : false;
}
/** A tap on a door: walk there, and in. Returns false if it's still shut. */
export function visit(m, i) { if (!m.doors[i]?.open) return false; m.goal = i; return true; }
/** Returns the door he goes in at, if he just got where he was sent. */
export function walk(m, h, L = LAYOUT.wide) {
  if (m.to == null && m.goal != null) { if (m.goal === m.at) { m.goal = null; return m.at; } stepTo(m, m.at + Math.sign(m.goal - m.at)); }
  if (m.to == null) return null;
  const [x0, y0] = L.at[m.at], [x1, y1] = L.at[m.to];
  m.dir = Math.sign(x1 - x0) || 1; m.gait += h * 13;
  m.k += SPEED * h / Math.hypot(x1 - x0, y1 - y0);
  if (m.k >= 1) { m.at = m.to; m.to = null; m.k = 0; }
  return null;
}
/** Between two doors the tunnel sags a bit. */
const along = ([x0, y0], [x1, y1], k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 16];
export const spot = (m, L) => (m.to == null ? L.at[m.at] : along(L.at[m.at], L.at[m.to], m.k));

const fit = (W, H, L) => { const k = Math.min(W / L.w, (H - 60) / L.h); return { k, x: (W - L.w * k) / 2, y: 60 + (H - 60 - L.h * k) / 2 }; };
/** Which door is at this place on the screen? (-1: none) */
export function doorAt(W, H, px, py) { const L = layoutFor(W, H), f = fit(W, H, L), x = (px - f.x) / f.k, y = (py - f.y) / f.k; return L.at.findIndex(([dx, dy]) => Math.abs(x - dx) < 75 && y > dy - 105 && y < dy + 45); }

const LOOKS = ['hill', 'school', 'mine', 'caves', 'factory', 'palace'], TINT = [CANDY.tangerine, CANDY.sky, CANDY.lemon, CANDY.toffee, CANDY.grape, CANDY.berryRed];
export function drawMap(ctx, m, W, H, t, walls) {
  const L = layoutFor(W, H), f = fit(W, H, L), text = (s, x, y, size, fill, edge) => { ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = edge; ctx.lineWidth = size * 0.24; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); };
  // Sky, grass, and the anthill going down and down.
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.35); sky.addColorStop(0, CANDY.sky); sky.addColorStop(1, CANDY.cream); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.k, f.k);
  const x0 = -f.x / f.k - 10, x1 = L.w - x0, bottom = (H - f.y) / f.k + 10, top = 96, mx = L.w / 2;
  ctx.beginPath(); ctx.moveTo(x0, top); ctx.quadraticCurveTo(mx - 190, top + 4, mx - 90, 34); ctx.quadraticCurveTo(mx, -14, mx + 90, 34); ctx.quadraticCurveTo(mx + 190, top + 4, x1, top); ctx.lineTo(x1, bottom); ctx.lineTo(x0, bottom); ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, L.h); g.addColorStop(0, EARTH.soilLight); g.addColorStop(0.45, EARTH.soil); g.addColorStop(1, mix(EARTH.soilDark, CANDY.blackberry, 0.35)); ctx.fillStyle = g; ctx.fill();
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x0, top); ctx.quadraticCurveTo(mx - 190, top + 4, mx - 90, 34); }, EARTH.grass, 13); tube(ctx, () => { ctx.beginPath(); ctx.moveTo(mx + 90, 34); ctx.quadraticCurveTo(mx + 190, top + 4, x1, top); }, EARTH.grass, 13);
  for (let i = 0; i < 90; i++) { ctx.fillStyle = i % 2 ? 'rgba(94,56,29,0.4)' : 'rgba(242,207,148,0.22)'; ctx.beginPath(); ctx.ellipse(x0 + hash(i, 1) * (x1 - x0), 130 + hash(i, 2) * (bottom - 130), 4 + hash(i, 3) * 7, 3 + hash(i, 4) * 4, i, 0, 7); ctx.fill(); }
  // The tunnels, then a room for each place.
  const way = (w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(mx, 24); ctx.quadraticCurveTo(mx - 60, 110, L.at[0][0], L.at[0][1] - 24); for (let i = 1; i < L.at.length; i++) for (let k = 0; k <= 1.001; k += 0.1) { const [x, y] = along(L.at[i - 1], L.at[i], k); ctx.lineTo(x, y - 24); } ctx.stroke(); };
  way(68, mix(EARTH.soilLight, CANDY.cookie, 0.5)); way(58, EARTH.soilDark); way(52, WALLS.caves);
  L.at.forEach(([x, y], i) => {
    const d = m.doors[i]; if (!d) return;
    ctx.beginPath(); ctx.moveTo(x - 92, y + 6); ctx.bezierCurveTo(x - 112, y - 136, x + 112, y - 136, x + 92, y + 6); ctx.closePath(); ctx.fillStyle = walls[LOOKS[i]]; ctx.fill(); outline(ctx, mix(EARTH.soilLight, CANDY.cookie, 0.5), 7);
    if (d.open) { const q = ctx.createRadialGradient(x, y - 46, 6, x, y - 46, 86); q.addColorStop(0, 'rgba(255,216,74,0.4)'); q.addColorStop(1, 'rgba(255,216,74,0)'); ctx.fillStyle = q; ctx.fillRect(x - 86, y - 130, 172, 134); }
    // A round-topped door, or planks across it.
    ctx.beginPath(); ctx.moveTo(x - 27, y); ctx.lineTo(x - 27, y - 46); ctx.arc(x, y - 46, 27, Math.PI, 0); ctx.lineTo(x + 27, y); ctx.closePath(); ctx.fillStyle = d.open ? litFill(ctx, x - 8, y - 46, 46, TINT[i]) : EARTH.stone; ctx.fill(); outline(ctx, d.open ? TINT[i] : EARTH.stone, 3);
    if (d.open) ball(ctx, x + 15, y - 32, 4, CANDY.gold, { line: 1 }); else for (const a of [-0.4, 0.4]) { ctx.save(); ctx.translate(x, y - 34); ctx.rotate(a); rrect(ctx, -38, -7, 76, 14, 4); ctx.fillStyle = EARTH.bark; ctx.fill(); outline(ctx, EARTH.bark, 1.8); ctx.restore(); }
    for (let k = 0; k < 3; k++) text('★', x + (k - 1) * 24, y - 82 - (k === 1 ? 7 : 0), 23, k < d.stars ? CANDY.lemon : 'rgba(255,255,255,0.25)', k < d.stars ? shade(CANDY.gold, 0.5) : 'rgba(46,34,48,0.4)');
    text(d.name, x, y + 30, L === LAYOUT.tall ? 21 : 19, d.open ? '#ffffff' : 'rgba(255,255,255,0.6)', shade(EARTH.soilDark, 0.4));
    if (d.baby) baby(ctx, x + 58, y, t + i, -1, true);
    if (m.at === i && m.to == null && d.open) { const b = Math.sin(t * 5) * 4; ctx.beginPath(); ctx.moveTo(x - 10, y - 126 + b); ctx.lineTo(x + 10, y - 126 + b); ctx.lineTo(x, y - 112 + b); ctx.closePath(); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 2); }
  });
  const [fx, fy] = spot(m, L); shadow(ctx, fx - 46 * (m.to == null ? 1 : 0), fy, 18, 5, 0.3);
  drawFarmer(ctx, fx - (m.to == null ? 46 : 0), fy + 2, 0.92, t, { dir: m.dir, step: m.to == null ? null : m.gait });
  if (m.doors.every((d) => d.stars > 0)) for (let i = 0; i < 26; i++) sparkle(ctx, hash(i, 7) * L.w, 110 + hash(i, 8) * (L.h - 120), 6, (t * 0.4 + i * 0.13) % 1, SPRINKLES[i % SPRINKLES.length]);
  ctx.restore();
}
