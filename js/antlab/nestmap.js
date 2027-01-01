// The walk-around maps: the whole world, with every place in it (world.js); the
// anthill cut open; and one for each of the other places. All of them have a
// door to each thing inside, and the farmer walks from door to door. He can
// walk past one that's shut, he just can't go in. (Moving about is pure;
// drawing is at the bottom.)
import { WALLS, baby } from './nestdeep.js';
import { drawFarmer } from '../art/characters.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, hash, litFill, mix, outline, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';
import { PLACES, WORLD, placeLayout } from './world.js';
import { ART, flag } from './worldart.js';

const LAYOUT = {
  wide: { w: 1000, h: 640, at: [[185, 205], [500, 215], [815, 260], [760, 440], [445, 425], [175, 545]] },
  tall: { w: 560, h: 900, at: [[140, 235], [410, 290], [150, 430], [410, 530], [150, 670], [400, 800]] },
};
/** m: whose layout (the anthill's, if you don't say). */
export const layoutFor = (W, H, m = null) => (m?.layout ?? LAYOUT)[H > W ? 'tall' : 'wide'];
const SPEED = 330;

/** doors: [{ name, stars, open, baby }]. at: the door he's standing at. place: which of PLACES this is, or 'world' for all of them. */
export const newMap = (doors, at = 0, place = 0) => ({ doors, place, layout: place === 'world' ? WORLD : place ? placeLayout(doors.length) : LAYOUT, at, to: null, k: 0, goal: null, dir: 1, gait: 0 });
/** One step along the path to the next door. */
function stepTo(m, to) { if (to < 0 || to >= m.doors.length || m.to != null) return false; m.to = to; m.k = 0; return true; }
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
/** Is he going down a hole (or up it), and not along a path? */
const inHole = (m) => m.place === 'world' && m.to != null && Boolean(PLACES[Math.max(m.at, m.to)].hole);
export const spot = (m, L) => (inHole(m) ? L.at[m.k < 0.5 ? m.at : m.to] : m.to == null ? L.at[m.at] : along(L.at[m.at], L.at[m.to], m.k));

// (On a phone held upright, the button to go back is under the map.)
const fit = (W, H, L, m) => { const h = H - 60 - (m && H > W ? 58 : 0), k = Math.min(W / L.w, h / L.h); return { k, x: (W - L.w * k) / 2, y: 60 + (h - L.h * k) / 2 }; };
/** Which door is at this place on the screen? (-1: none) */
export function doorAt(W, H, px, py, m = null) { const L = layoutFor(W, H, m), f = fit(W, H, L, m), x = (px - f.x) / f.k, y = (py - f.y) / f.k; return L.at.findIndex(([dx, dy]) => Math.abs(x - dx) < 75 && y > dy - 105 && y < dy + 45); }

const LOOKS = ['hill', 'school', 'mine', 'caves', 'factory', 'palace'], TINT = [CANDY.tangerine, CANDY.sky, CANDY.lemon, CANDY.toffee, CANDY.grape, CANDY.berryRed];
const label = (ctx, s, x, y, size, fill, edge) => { ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = edge; ctx.lineWidth = size * 0.24; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); };
/** A long name goes on two lines. */
const lines = (name) => { if (name.length < 19) return [name]; const mid = name.length / 2, gaps = [...name.matchAll(/ /g)].map((q) => q.index).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)); return [name.slice(0, gaps[0]), name.slice(gaps[0] + 1)]; };
const grand = (m) => m.doors.every((d) => d.stars > 0);
export function drawMap(ctx, m, W, H, t, walls) {
  const L = layoutFor(W, H, m), f = fit(W, H, L, m);
  if (m.place === 'world') drawWorld(ctx, m, W, H, t, L, f); else if (m.place) drawPlace(ctx, m, W, H, t, L, f); else drawHill(ctx, m, W, H, t, walls, L, f);
  // The farmer, and a party when every door's done.
  const world = m.place === 'world', [fx, fy] = spot(m, L), by = m.to == null ? 46 : 0;
  const small = inHole(m) ? Math.max(0.02, Math.abs(1 - 2 * m.k)) : 1; // (down the hole he goes, and out of the other end)
  if (small < 1) { ctx.fillStyle = EARTH.soilDark; ctx.beginPath(); ctx.ellipse(fx, fy, 30, 9, 0, 0, 7); ctx.fill(); }
  shadow(ctx, fx - by, fy, 18 * small, 5 * small, 0.3);
  drawFarmer(ctx, fx - by, fy + 2, (world ? 0.8 : 0.92) * small, t, { dir: m.dir, step: m.to == null ? null : m.gait });
  if (grand(m)) for (let i = 0; i < 26; i++) sparkle(ctx, hash(i, 7) * L.w, 110 + hash(i, 8) * (L.h - 120), 6, (t * 0.4 + i * 0.13) % 1, SPRINKLES[i % SPRINKLES.length]);
  ctx.restore();
}
/** (Leaves the layout's own scale on, for the farmer: drawMap puts it back.) */
function drawHill(ctx, m, W, H, t, walls, L, f) {
  const text = (s, x, y, size, fill, edge) => label(ctx, s, x, y, size, fill, edge);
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
    drawDoor(ctx, m, i, x, y, t, TINT[i], L);
  });
}
/** One door, with its stars and its name (or planks across it). */
function drawDoor(ctx, m, i, x, y, t, tint, L) {
  const d = m.doors[i], text = (...a) => label(ctx, ...a);
  // A round-topped door, or planks across it.
  ctx.beginPath(); ctx.moveTo(x - 27, y); ctx.lineTo(x - 27, y - 46); ctx.arc(x, y - 46, 27, Math.PI, 0); ctx.lineTo(x + 27, y); ctx.closePath(); ctx.fillStyle = d.open ? litFill(ctx, x - 8, y - 46, 46, tint) : EARTH.stone; ctx.fill(); outline(ctx, d.open ? tint : EARTH.stone, 3);
  if (d.open) ball(ctx, x + 15, y - 32, 4, CANDY.gold, { line: 1 }); else for (const a of [-0.4, 0.4]) { ctx.save(); ctx.translate(x, y - 34); ctx.rotate(a); rrect(ctx, -38, -7, 76, 14, 4); ctx.fillStyle = EARTH.bark; ctx.fill(); outline(ctx, EARTH.bark, 1.8); ctx.restore(); }
  for (let k = 0; k < 3; k++) text('★', x + (k - 1) * 24, y - 82 - (k === 1 ? 7 : 0), 23, k < d.stars ? CANDY.lemon : 'rgba(255,255,255,0.25)', k < d.stars ? shade(CANDY.gold, 0.5) : 'rgba(46,34,48,0.4)');
  lines(d.name).forEach((w, k) => text(w, x, y + 30 + k * 21, L.h > L.w ? 21 : 19, d.open ? '#ffffff' : 'rgba(255,255,255,0.6)', shade(EARTH.soilDark, 0.4)));
  if (d.baby) baby(ctx, x + 58, y, t + i, -1, true);
  if (m.at === i && m.to == null && d.open) { const b = Math.sin(t * 5) * 4; ctx.beginPath(); ctx.moveTo(x - 10, y - 126 + b); ctx.lineTo(x + 10, y - 126 + b); ctx.lineTo(x, y - 112 + b); ctx.closePath(); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 2); }
}

const puff = (ctx, x, y, r, a) => { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, 7); ctx.ellipse(x - r * 0.7, y + r * 0.2, r * 0.6, r * 0.38, 0, 0, 7); ctx.ellipse(x + r * 0.75, y + r * 0.18, r * 0.65, r * 0.4, 0, 0, 7); ctx.fill(); };
const wash = (ctx, W, H, [a, b]) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
/** The path from door i - 1 to door i. */
const stretch = (ctx, L, i) => { ctx.beginPath(); ctx.moveTo(...L.at[i - 1]); for (let k = 0.1; k < 1.01; k += 0.1) ctx.lineTo(...along(L.at[i - 1], L.at[i], k)); };
const line = (ctx, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
const arrow = (ctx, x, y, t) => { const b = Math.sin(t * 5) * 4; ctx.beginPath(); ctx.moveTo(x - 10, y + b); ctx.lineTo(x + 10, y + b); ctx.lineTo(x, y + 14 + b); ctx.closePath(); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, shade(CANDY.gold, 0.5), 2); };

/** One of the other places: its own colours, and its doors along a path. */
function drawPlace(ctx, m, W, H, t, L, f) {
  const P = PLACES[m.place], edge = P.dark ? CANDY.cream : CANDY.chocolate;
  wash(ctx, W, H, P.tints ? [P.sky[0], mix(P.tints[m.doors.length - 1] ?? P.tint, EARTH.soilDark, 0.35)] : P.sky); // (the further down he's been, the hotter it gets)
  for (let i = 0; i < 26; i++) {
    const x = hash(i, 11) * W, y = hash(i, 12) * H;
    if (P.dark) { ctx.fillStyle = `rgba(255,243,214,${0.25 + 0.25 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(x, y, 1.5 + hash(i, 13) * 2, 0, 7); ctx.fill(); } else if (i < 9) puff(ctx, (x + t * 6) % (W + 120) - 60, y, 26 + hash(i, 13) * 26, 0.35);
  }
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.k, f.k); ctx.lineCap = ctx.lineJoin = 'round';
  // (The place's own picture, big and faint, behind it all.)
  ctx.save(); ctx.globalAlpha *= 0.2; ctx.translate(L.w / 2, L.h * 0.72); ctx.scale(3.6, 3.6); ART[P.art](ctx, (c) => c); ctx.restore();
  for (let i = 1; i < L.at.length; i++) { stretch(ctx, L, i); line(ctx, shade(CANDY.cookie, 0.4), 34); line(ctx, CANDY.cookie, 27); if (!m.doors[i].open) { ctx.setLineDash([3, 20]); line(ctx, CANDY.caramel, 8); ctx.setLineDash([]); } else line(ctx, CANDY.peanut, 13); }
  L.at.forEach(([x, y], i) => { const tint = P.tints?.[i] ?? P.tint, wall = mix(tint, CANDY.blackberry, 0.5); ctx.beginPath(); ctx.moveTo(x - 84, y + 6); ctx.bezierCurveTo(x - 102, y - 134, x + 102, y - 134, x + 84, y + 6); ctx.closePath(); ctx.fillStyle = wall; ctx.fill(); outline(ctx, edge, 5); drawDoor(ctx, m, i, x, y, t, tint, L); });
}

/** All of it: the places up in the sunshine, and The Deep Down along the bottom. */
function drawWorld(ctx, m, W, H, t, L, f) {
  wash(ctx, W, H, [CANDY.sky, EARTH.grassLight]);
  for (let i = 0; i < 7; i++) puff(ctx, (hash(i, 3) * W + t * 7) % (W + 140) - 70, 70 + hash(i, 4) * H * 0.18, 28 + hash(i, 5) * 20, 0.6);
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.k, f.k); ctx.lineCap = ctx.lineJoin = 'round';
  const x0 = -f.x / f.k - 10, x1 = L.w - x0, bottom = (H - f.y) / f.k + 10;
  const land = (y, col, lump, n) => { ctx.beginPath(); ctx.moveTo(x0, bottom); ctx.lineTo(x0, y); for (let x = x0; x <= x1 + 30; x += 30) ctx.lineTo(x, y + Math.sin(x / 90 + n) * lump); ctx.lineTo(x1, bottom); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  land(84, EARTH.grassLight, 12, 1); land(190, EARTH.grass, 10, 3);
  for (let i = 0; i < 46; i++) { const x = x0 + hash(i, 21) * (x1 - x0), y = 110 + hash(i, 22) * (L.ground - 130); ball(ctx, x, y, 3.4, SPRINKLES[i % SPRINKLES.length], { line: 0.8 }); }
  land(L.ground, EARTH.grassDark, 5, 2); land(L.ground + 14, EARTH.soil, 5, 2); land(L.ground + 70, mix(EARTH.soil, EARTH.soilDark, 0.6), 9, 5);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 2 ? 'rgba(94,56,29,0.5)' : 'rgba(242,207,148,0.2)'; ctx.beginPath(); ctx.ellipse(x0 + hash(i, 31) * (x1 - x0), L.ground + 34 + hash(i, 32) * (bottom - L.ground), 4 + hash(i, 33) * 7, 3 + hash(i, 34) * 4, i, 0, 7); ctx.fill(); }
  // The Giant Burrow, under all of it: one great big hole, with a light in every window once it's awake.
  { const n = PLACES.findIndex((p) => p.hole), [door, by] = L.at[n], bx = L.w / 2, open = m.doors[n].open, top = by - 88, wide = L.w / 2 - 34;
    ctx.beginPath(); ctx.moveTo(bx - wide, by - 24); ctx.bezierCurveTo(bx - wide, top - 10, bx - wide * 0.5, top, bx, top); ctx.bezierCurveTo(bx + wide * 0.5, top, bx + wide, top - 10, bx + wide, by - 24); ctx.bezierCurveTo(bx + wide, by + 54, bx + wide * 0.5, by + 54, bx, by + 54); ctx.bezierCurveTo(bx - wide * 0.5, by + 54, bx - wide, by + 54, bx - wide, by - 24); ctx.closePath(); ctx.fillStyle = open ? mix(CANDY.caramel, EARTH.soilDark, 0.35) : mix(EARTH.soilDark, CANDY.blackberry, 0.45); ctx.fill(); outline(ctx, EARTH.soilDark, 4);
    for (let i = 0; i < 12; i++) { const k = (i + 0.5) / 12, lx = bx + (k - 0.5) * wide * 1.8, ly = by - 34 + (i % 3) * 20; if (Math.abs(lx - door) < 110) continue; if (open) { const q = ctx.createRadialGradient(lx, ly, 2, lx, ly, 30); q.addColorStop(0, 'rgba(255,216,74,0.5)'); q.addColorStop(1, 'rgba(255,216,74,0)'); ctx.fillStyle = q; ctx.fillRect(lx - 30, ly - 30, 60, 60); } ball(ctx, lx, ly, 8, open ? SPRINKLES[i % SPRINKLES.length] : mix(EARTH.soilDark, CANDY.grape, 0.35), { line: 1 }); } }
  // The path: biscuit as far as he's been, and just dots after that.
  for (let i = 1; i < L.at.length; i++) { if (PLACES[i].hole) continue; stretch(ctx, L, i); if (m.doors[i].open) { line(ctx, shade(CANDY.cookie, 0.4), 22); line(ctx, CANDY.vanilla, 16); } else { ctx.setLineDash([1, 17]); line(ctx, 'rgba(255,243,214,0.75)', 7); ctx.setLineDash([]); } }
  L.at.forEach(([x, y], i) => {
    const d = m.doors[i], P = PLACES[i], sleepy = P.deep ? mix(EARTH.soilDark, CANDY.grape, 0.35) : mix(CANDY.grape, EARTH.grassDark, 0.5), here = m.at === i && m.to == null;
    shadow(ctx, x, y, 50, 9, 0.25);
    ctx.save(); ctx.translate(x, y); if (!d.open) ctx.globalAlpha *= 0.75; else if (here) { const b = 1 + Math.sin(t * 4) * 0.03; ctx.scale(b, b); }
    ART[P.art](ctx, d.open ? (c) => c : () => sleepy); ctx.restore();
    if (!d.open) for (let k = 0; k < 2; k++) label(ctx, 'z', x + 26 + k * 13, y - 64 - k * 15 + Math.sin(t * 2 + k + i) * 3, 20 + k * 5, CANDY.cream, CANDY.blackberry);
    if (d.done) flag(ctx, x + 50, y, t + i, d.stars === d.of);
    if (d.fresh) { for (let k = 0; k < 6; k++) sparkle(ctx, x - 50 + hash(i, k) * 100, y - 90 + hash(k, i) * 90, 7, (t * 0.6 + k * 0.17) % 1, SPRINKLES[k]); label(ctx, 'NEW!', x + 36, y - 8, 24, CANDY.lemon, CANDY.berryRed); } else if (here && d.open) arrow(ctx, x, y - 112, t);
    label(ctx, d.babies ? '???' : P.name, x, y + 25, 22, d.open ? '#ffffff' : CANDY.vanilla, CANDY.chocolate);
    if (d.babies) label(ctx, `${d.babies} more ${d.babies === 1 ? 'baby' : 'babies'}`, x, y + 47, 18, CANDY.bubblegum, CANDY.chocolate);
    if (d.open) label(ctx, `${d.stars} of ${d.of} ★`, x, y + 47, 18, CANDY.lemon, CANDY.chocolate);
  });
}
