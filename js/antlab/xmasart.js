// Sugar Ants: drawing The Twelve Days of Christmas: everybody in the song, and the giant tree they climb.
// Style (PRD §8.0): palette colours only, light from the top-left, darker outlines, soft shadows.
import { CANDY, CHARACTER, EARTH } from '../art/palette.js';
import { ball, hash, mix, outline, oval, poly, rrect, shade, shadow, sparkle, tube } from '../art/kit.js';
import { TILE } from './round.js';

const TAU = Math.PI * 2, WHITE = '#ffffff', INK = CANDY.licorice, COW = mix(CANDY.cream, WHITE, 0.5);
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
export const XMAS_COLORS = {
  partridge12: CANDY.caramel, dove12: CANDY.mint, hen12: CANDY.cream, caller12: CANDY.sky, ring12: CANDY.gold, goose12: WHITE, egg12: CANDY.cream,
  swan12: WHITE, maid12: COW, lady12: CANDY.cherry, lord12: CANDY.lime, piper12: CANDY.blueberry, drummer12: CANDY.bubblegum,
};
const flat = { glossy: false };
function eyes(ctx, x, y, gap = 3, r = 2) { for (const d of [-1, 1]) { ball(ctx, x + d * gap, y, r, WHITE, { ...flat, line: 0.6 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + d * gap + 0.4, y + 0.2, r * 0.52, 0, TAU); ctx.fill(); } }
function line(ctx, pts, color, w) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
/** Two feet, stepping. */
function feet(ctx, t, color, y = -7, wide = 4.5) { [-1, 1].forEach((d) => { const up = Math.max(0, d * Math.sin(t * 13)) * 3; line(ctx, [[d * wide, y], [d * wide, -1.5 - up]], shade(color, 0.2), 2.2); oval(ctx, d * wide + 1, -1 - up, 3.6, 1.9, color, { ...flat, line: 0.8 }); }); }
const beak = (ctx, x, y, s = 1, color = CANDY.tangerine) => poly(ctx, [[x - 2.6 * s, y - 1.5 * s], [x + 2.6 * s, y - 1.5 * s], [x, y + 3 * s]], color, 0.8);
const wing = (ctx, x, y, d, color, flap) => oval(ctx, x, y, 4, 8, color, { ...flat, rot: -d * (0.35 + flap), line: 1.1 });
/** A paper party crown or a proper one. */
function crown(ctx, x, y, w = 7) { poly(ctx, [[x - w, y], [x - w, y - 7], [x - w / 2, y - 3.5], [x, y - 8.5], [x + w / 2, y - 3.5], [x + w, y - 7], [x + w, y]], CANDY.gold, 1); }

const WHO = {
  // The pear tree has come too: pot, pears and all.
  partridge12(ctx, t) {
    feet(ctx, t, CANDY.tangerine, -5);
    line(ctx, [[0, -14], [0, -26]], EARTH.bark, 4);
    for (const [x, y, r] of [[-9, -29, 8], [9, -29, 8], [0, -35, 11]]) ball(ctx, x, y, r, EARTH.leaf, { ...flat, line: 1.3 });
    for (const [x, y] of [[-9, -26], [9, -27], [1, -27]]) { ball(ctx, x, y, 3.2, CANDY.lemon, { line: 0.8 }); ball(ctx, x, y - 3, 1.9, CANDY.lemon, { ...flat, line: 0.5 }); }
    poly(ctx, [[-9, -16], [9, -16], [6.5, -4], [-6.5, -4]], CANDY.cherry, 1.2); rrect(ctx, -10.5, -18.5, 21, 4.5, 2); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.1);
    oval(ctx, 0, -47, 8.5, 8, CANDY.caramel, { line: 1.2 }); oval(ctx, 0, -43.5, 5, 4, CANDY.cream, { ...flat, line: 0 }); eyes(ctx, 0, -49.5, 3.2, 2.3); beak(ctx, 0, -46.5, 1, CANDY.cherry);
    line(ctx, [[0, -55], [-2, -59]], CANDY.chocolate, 1.6); line(ctx, [[0, -55], [2.5, -59.5]], CANDY.chocolate, 1.6);
  },
  // A turtle AND a dove.
  dove12(ctx, t, hx) {
    feet(ctx, t, CANDY.mint, -6, 7); const f = Math.sin(t * 9) * 0.35;
    for (const d of [-1, 1]) wing(ctx, d * 13, -19, d, WHITE, 0.6 + f);
    ctx.beginPath(); ctx.ellipse(0, -9, 14, 14, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = EARTH.leaf; ctx.fill(); outline(ctx, EARTH.leaf, 1.4);
    for (const [x, y, r] of [[-7, -13, 3], [0, -18, 3.6], [7, -13, 3], [0, -11.5, 2.4]]) ball(ctx, x, y, r, CANDY.lime, { ...flat, line: 0.8 });
    rrect(ctx, -15, -10.5, 30, 4.5, 2); ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.lemon, 1);
    ball(ctx, hx * 4, -29, 8, WHITE, { line: 1.2 }); eyes(ctx, hx * 5, -30.5, 3, 2.1); beak(ctx, hx * 5.5, -27, 0.9);
  },
  // Ooh la la: a beret, a stripy scarf and a baguette.
  hen12(ctx, t, hx) {
    feet(ctx, t, CANDY.tangerine);
    ctx.save(); ctx.translate(11, -17); ctx.rotate(0.45); rrect(ctx, -2.6, -14, 5.2, 26, 2.6); ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, 1); for (const y of [-8, -2, 4]) line(ctx, [[-1.2, y + 1], [1.4, y - 1]], CANDY.vanilla, 1.2); ctx.restore();
    oval(ctx, 0, -14, 11, 10, CANDY.cream, { line: 1.3 }); wing(ctx, -9, -14, -1, CANDY.vanilla, 0.1);
    ball(ctx, hx * 2, -29, 8, CANDY.cream, { line: 1.2 }); eyes(ctx, hx * 3, -30, 3, 2.1); beak(ctx, hx * 3.4, -26.5); oval(ctx, hx * 3.4, -22, 1.8, 2.6, CANDY.cherry, { ...flat, line: 0.6 });
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? WHITE : CANDY.cherry; ctx.fillRect(-7 + i * 3.5, -21, 3.5, 3.6); }
    oval(ctx, hx * 2 + 1.5, -36.5, 9.5, 3.8, CANDY.blueberry, { rot: 0.12, line: 1.1 }); line(ctx, [[hx * 2 + 1, -40], [hx * 2 + 2, -42.5]], shade(CANDY.blueberry, 0.3), 1.8);
  },
  // Hello? HELLO?
  caller12(ctx, t, hx) {
    feet(ctx, t, CANDY.tangerine); oval(ctx, 0, -15, 9.5, 10.5, CANDY.sky, { line: 1.3 }); oval(ctx, 0, -12.5, 6, 7, CANDY.cream, { ...flat, line: 0 }); wing(ctx, -9, -15, -1, CANDY.blueberry, 0.15);
    ball(ctx, hx * 2, -30, 8.4, CANDY.sky, { line: 1.3 }); eyes(ctx, hx * 3, -31, 3, 2.2); oval(ctx, hx * 3.4, -26.3, 2.6, 1.4 + Math.abs(Math.sin(t * 9)) * 1.8, CANDY.tangerine, { ...flat, line: 0.8 });
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(hx * 2 + 10, -36); ctx.quadraticCurveTo(hx * 2 + 15.5, -30, hx * 2 + 10, -24); }, CANDY.cherry, 4.4); line(ctx, [[9, -17], [11, -24]], CANDY.blueberry, 4);
    for (const i of [0, 1]) { ctx.strokeStyle = rgba(WHITE, 0.85); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx * 2 + 13, -32, 6 + i * 4 + (t * 4 % 2), -0.9, 0.3); ctx.stroke(); }
  },
  // Rolling along, very pleased with itself.
  ring12(ctx, t, hx) {
    const y = -18, a = t * 6 * (hx < 0 ? -1 : 1);
    ctx.lineCap = 'butt'; for (const [w, c] of [[9.4, shade(CANDY.gold, 0.45)], [7, CANDY.gold]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, y, 12.5, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = rgba(WHITE, 0.75); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, y, 13.4, 3.6, 4.7); ctx.stroke();
    for (let i = 0; i < 6; i++) ball(ctx, Math.cos(a + i * TAU / 6) * 12.5, y + Math.sin(a + i * TAU / 6) * 12.5, 2, [CANDY.cherry, CANDY.mint][i % 2], { ...flat, line: 0.6 });
    eyes(ctx, 0, y - 1, 3.4, 2.7); ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(0, y + 2.5, 2.8, 0.2, Math.PI - 0.2); ctx.stroke(); sparkle(ctx, 11, y - 13, 5, t * 3, CANDY.lemon);
  },
  // She's brought the nest.
  goose12(ctx, t, hx) {
    feet(ctx, t, CANDY.tangerine, -6); for (const [x, y] of [[-6, -13], [6, -13], [0, -15]]) oval(ctx, x, y, 4, 5, CANDY.vanilla, { line: 0.9 });
    oval(ctx, 0, -18, 13, 8.5, WHITE, { line: 1.3 }); wing(ctx, -8, -18, -1, COW, 0.5); wing(ctx, 8, -18, 1, COW, 0.5);
    poly(ctx, [[-13, -11], [13, -11], [9, -4], [-9, -4]], CANDY.peanut, 1.1); for (const x of [-7, 0, 7]) line(ctx, [[x - 2, -10], [x + 2, -5]], CANDY.caramel, 1.2);
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(hx * 5, -22); ctx.lineTo(hx * 7, -37); }, WHITE, 6); ball(ctx, hx * 7, -40, 6.6, WHITE, { line: 1.2 }); eyes(ctx, hx * 8, -41.5, 2.6, 1.9); oval(ctx, hx * 9, -37.6, 4, 1.9, CANDY.tangerine, { ...flat, line: 0.8 });
    poly(ctx, [[hx * 6, -29], [hx * 6 - 7, -32], [hx * 6 - 7, -26]], CANDY.cherry, 0.9); poly(ctx, [[hx * 6, -29], [hx * 6 + 7, -32], [hx * 6 + 7, -26]], CANDY.cherry, 0.9);
  },
  egg12(ctx, t) {
    ctx.rotate(Math.sin(t * 12) * 0.16); feet(ctx, t, CANDY.tangerine, -7, 4); oval(ctx, 0, -17, 10, 12.5, CANDY.vanilla, { line: 1.3 }); eyes(ctx, 0, -19, 3.3, 2.6);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -15, 2.4, 0.2, Math.PI - 0.2); ctx.stroke(); for (const [x, y, c] of [[-5, -9.5, CANDY.bubblegum], [5, -10, CANDY.sky], [0, -26, CANDY.mint]]) ball(ctx, x, y, 1.7, c, { ...flat, line: 0 });
  },
  // Rubber ring, swimming cap. All set.
  swan12(ctx, t, hx) {
    feet(ctx, t, INK, -6); oval(ctx, 0, -17, 10, 9, WHITE, { line: 1.3 }); for (const d of [-1, 1]) wing(ctx, d * 9.5, -21, d, COW, 0.5 + Math.sin(t * 6) * 0.2);
    ctx.lineCap = 'butt'; for (let i = 0; i < 8; i++) { ctx.strokeStyle = i % 2 ? WHITE : CANDY.strawberry; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, -12, 14, 5.5, 0, i * TAU / 8, (i + 1) * TAU / 8); ctx.stroke(); }
    for (const q of [3, -3]) { ctx.strokeStyle = shade(CANDY.strawberry, 0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, -12, 14 + q, 5.5 + q * 0.9, 0, 0, TAU); ctx.stroke(); }
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(hx * 3, -21); ctx.quadraticCurveTo(-hx * 5, -30, hx * 3, -38); }, WHITE, 5.4); ball(ctx, hx * 4, -40, 6.4, WHITE, { line: 1.2 }); eyes(ctx, hx * 5, -40, 2.5, 1.9); beak(ctx, hx * 6, -36.6, 0.9);
    ctx.beginPath(); ctx.arc(hx * 4, -42, 6.6, Math.PI, 0); ctx.closePath(); ctx.fillStyle = CANDY.blueberry; ctx.fill(); outline(ctx, CANDY.blueberry, 1); ball(ctx, hx * 4, -48.5, 1.9, CANDY.lemon, { ...flat, line: 0.6 });
  },
  // A cow with a bonnet, an apron, and plenty of milk.
  maid12(ctx, t, hx) {
    feet(ctx, t, CANDY.chocolate, -7, 5.5); oval(ctx, 0, -16, 11.5, 11, COW, { line: 1.3 }); oval(ctx, -8, -19, 3.4, 4.4, CANDY.chocolate, { ...flat, line: 0 });
    poly(ctx, [[-6, -20], [6, -20], [8, -7], [-8, -7]], CANDY.bubblegum, 1); ball(ctx, 0, -12, 2.4, CANDY.lemon, { ...flat, line: 0.6 });
    for (const d of [-1, 1]) oval(ctx, d * 11 + hx * 2, -33, 4.4, 2.6, COW, { ...flat, rot: d * 0.4, line: 1 }); ball(ctx, hx * 2, -32, 9.4, COW, { line: 1.3 }); oval(ctx, hx * 2 + 5, -35, 3, 3.6, CANDY.chocolate, { ...flat, line: 0 });
    eyes(ctx, hx * 3, -33.5, 3.6, 2.3); oval(ctx, hx * 3, -27.5, 5.8, 3.6, CANDY.bubblegum, { line: 0.9 }); ctx.fillStyle = INK; for (const d of [-2, 2]) { ctx.beginPath(); ctx.arc(hx * 3 + d, -27.5, 0.9, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 5; i++) ball(ctx, hx * 2 - 8 + i * 4, -40.5 - Math.sin(i * Math.PI / 4) * 2.4, 3, WHITE, { ...flat, line: 0.9 });
    rrect(ctx, 11, -21, 8, 13, 2.4); ctx.fillStyle = WHITE; ctx.fill(); outline(ctx, CANDY.sky, 1.1); rrect(ctx, 13, -25.5, 4, 5, 1); ctx.fillStyle = CANDY.sky; ctx.fill(); outline(ctx, CANDY.sky, 0.8); line(ctx, [[8, -17], [12, -14]], COW, 4);
  },
  // Ladybirds, twirling.
  lady12(ctx, t) {
    const sway = Math.sin(t * 7); ctx.rotate(sway * 0.13); line(ctx, [[-2, -8], [-3 - sway * 2, -1]], INK, 2.2); line(ctx, [[2, -8], [3 + sway * 3, -2.5]], INK, 2.2);
    ctx.beginPath(); ctx.moveTo(-4, -22); ctx.lineTo(4, -22); ctx.quadraticCurveTo(10, -12, 14 + sway * 2, -7); ctx.quadraticCurveTo(0, -3, -14 + sway * 2, -7); ctx.quadraticCurveTo(-10, -12, -4, -22); ctx.closePath(); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.3);
    for (const [x, y] of [[-7, -9.5], [0, -8], [7, -9.5], [-3, -14.5], [4, -14.5]]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + sway, y, 1.8, 0, TAU); ctx.fill(); }
    for (const d of [-1, 1]) line(ctx, [[d * 3, -21], [d * 11, -26 - d * sway * 4], [d * 9, -35 - d * sway * 3]], INK, 2);
    ball(ctx, 0, -29, 7.6, shade(CANDY.grape, 0.55), { line: 1.1 }); eyes(ctx, 0, -30, 3, 2.3); ctx.strokeStyle = CANDY.bubblegum; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, -27, 2.4, 0.2, Math.PI - 0.2); ctx.stroke();
    for (const d of [-1, 1]) { line(ctx, [[d * 3, -36], [d * 5, -41]], INK, 1.3); ball(ctx, d * 5, -41.5, 1.8, CANDY.cherry, { ...flat, line: 0.5 }); } poly(ctx, [[0, -36], [-5, -39], [-5, -33.5]], CANDY.bubblegum, 0.8); poly(ctx, [[0, -36], [5, -39], [5, -33.5]], CANDY.bubblegum, 0.8);
  },
  // Lord Frog of Leaping.
  lord12(ctx, t, hx) {
    const y = -Math.abs(Math.sin(t * 6)) * 9; ctx.translate(0, y);
    poly(ctx, [[-7, -20], [7, -20], [12, -3], [-12, -3]], CANDY.grape, 1.2); for (const d of [-1, 1]) { line(ctx, [[d * 5, -9], [d * 12, -8], [d * 9, -2 - y * 0.2]], EARTH.leaf, 3.6); oval(ctx, d * 10.5, -1 - y * 0.2, 4.6, 1.9, CANDY.lime, { ...flat, line: 0.9 }); }
    oval(ctx, 0, -13, 8.5, 8.5, CANDY.lime, { line: 1.3 }); oval(ctx, 0, -11.5, 5.4, 6, CANDY.cream, { ...flat, line: 0 });
    oval(ctx, hx * 2, -26, 11, 7.8, CANDY.lime, { line: 1.3 }); for (const d of [-1, 1]) { ball(ctx, hx * 2 + d * 6, -33, 4.2, CANDY.lime, { ...flat, line: 1.1 }); ball(ctx, hx * 2 + d * 6, -33.4, 2.7, WHITE, { ...flat, line: 0.5 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx * 2.6 + d * 6, -33.2, 1.4, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = shade(CANDY.lime, 0.6); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(hx * 2, -27, 5.8, 0.35, Math.PI - 0.35); ctx.stroke(); crown(ctx, hx * 2, -36, 4.6);
  },
  // A penguin with bagpipes.
  piper12(ctx, t, hx) {
    const puff = 1 + Math.sin(t * 5) * 0.12; feet(ctx, t, CANDY.tangerine, -5); oval(ctx, 0, -18, 11, 14.5, shade(CANDY.blueberry, 0.55), { line: 1.3 }); oval(ctx, hx, -17, 7.4, 11, WHITE, { ...flat, line: 0 });
    rrect(ctx, -10.5, -12, 21, 8, 2.5); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1); for (const x of [-6, 0, 6]) line(ctx, [[x, -11], [x, -5]], CANDY.lemon, 1.3); line(ctx, [[-9.5, -8], [9.5, -8]], CANDY.mint, 1.3);
    eyes(ctx, hx * 2, -27, 3.3, 2.2); beak(ctx, hx * 2.4, -23.5); for (const [x, y] of [[7, -39], [12, -40], [16.5, -37]]) line(ctx, [[10, -21], [x, y]], CANDY.chocolate, 2.2); for (const [x, y] of [[7, -39], [12, -40], [16.5, -37]]) ball(ctx, x, y, 1.8, CANDY.gold, { ...flat, line: 0.6 });
    oval(ctx, 10, -18, 6.6 * puff, 5.6 * puff, CANDY.grape, { line: 1.2 }); oval(ctx, hx * 1.5, -33.5, 8, 3, CANDY.cherry, { ...flat, line: 1 }); ball(ctx, hx * 1.5, -37, 2.2, WHITE, { ...flat, line: 0.7 });
    ctx.fillStyle = WHITE; ctx.font = '800 9px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♪', 17 + Math.sin(t * 3) * 2, -44 - (t * 8 % 7));
  },
  // A bunny with a very big drum.
  drummer12(ctx, t, hx) {
    const a = Math.sin(t * 13); feet(ctx, t, CANDY.bubblegum); for (const d of [-1, 1]) oval(ctx, hx * 2 + d * 4.2, -44, 3, 9, CANDY.bubblegum, { ...flat, rot: d * 0.16, line: 1.1 });
    oval(ctx, 0, -16, 9, 9.5, CANDY.blueberry, { line: 1.3 }); ball(ctx, hx * 2, -31, 8.8, mix(CANDY.bubblegum, WHITE, 0.35), { line: 1.3 }); eyes(ctx, hx * 3, -32, 3.2, 2.3); ball(ctx, hx * 3.2, -28.4, 1.6, CANDY.strawberry, { ...flat, line: 0.5 });
    rrect(ctx, -10, -17, 20, 12, 2.5); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.2); line(ctx, [[-9, -7], [-4.5, -14], [0, -7], [4.5, -14], [9, -7]], CANDY.lemon, 1.3); oval(ctx, 0, -17, 10.5, 3.2, CANDY.cream, { ...flat, line: 1.1 });
    for (const d of [-1, 1]) { const y = -25 + d * a * 4; line(ctx, [[d * 14, y - 3], [d * 4, -18.5 + Math.min(0, d * a) * 4]], CANDY.caramel, 2); ball(ctx, d * 13.5, y - 2, 2.8, mix(CANDY.bubblegum, WHITE, 0.35), { ...flat, line: 0.8 }); }
  },
};
/** Somebody from the song, standing at (0, 0). r: their size; o: { hx, lift, carry, hit, id }. */
export function drawGift(ctx, r, kind, t, o = {}) {
  const k = r / 11; shadow(ctx, 4 * k, 0, 12 * k, 4.5 * k, o.lift ? 0.14 : 0.28);
  ctx.save(); ctx.translate(0, -(o.lift ?? 0)); ctx.scale(k, k); if (o.hit) ctx.rotate(Math.sin(t * 60) * 0.12); WHO[kind](ctx, t, Math.max(-1, Math.min(1, o.hx ?? 0))); ctx.restore();
  for (let i = 0; i < (o.carry ?? 0); i++) ball(ctx, -13 * k + i * 8, -22 * k - (o.lift ?? 0), 6, [CANDY.cherry, CANDY.lime, CANDY.lemon][((o.id ?? 0) + i) % 3], { line: 1 });
}

// ---- The tree -------------------------------------------------------------------------------------------------------------
/** What they come out of: a great big present with its lid up. n: which one. */
export function drawPresent(ctx, t, n = 0) {
  const [box, bow] = [[CANDY.cherry, CANDY.lemon], [CANDY.sky, CANDY.cherry], [CANDY.grape, CANDY.mint]][n % 3], up = 5 + Math.sin(t * 3 + n) * 2;
  shadow(ctx, 5, 6, 34, 10, 0.32);
  rrect(ctx, -27, -34, 54, 40, 4); ctx.fillStyle = box; ctx.fill(); outline(ctx, box, 1.8); rrect(ctx, -14, -25, 28, 30, 5); ctx.fillStyle = shade(box, 0.62); ctx.fill();
  for (const x of [-23, 18]) { ctx.fillStyle = bow; ctx.fillRect(x, -34, 5, 40); }
  ctx.save(); ctx.translate(-27, -36); ctx.rotate(-0.16 - up * 0.015); rrect(ctx, -3, -11, 60, 11, 3); ctx.fillStyle = shade(box, -0.18); ctx.fill(); outline(ctx, box, 1.6); ctx.fillStyle = bow; ctx.fillRect(23, -11, 8, 11);
  for (const d of [-1, 1]) oval(ctx, 27 + d * 9, -17, 9, 6, bow, { rot: d * 0.4, line: 1.3 }); ball(ctx, 27, -14, 4.4, bow, { line: 1.1 }); ctx.restore();
}
/** A big glass bauble: nobody can build there. */
export function drawBauble(ctx, seed) {
  const c = [CANDY.cherry, CANDY.gold, CANDY.sky, CANDY.grape, CANDY.strawberry][seed % 5]; shadow(ctx, 4, 2, 18, 7, 0.3); rrect(ctx, -5, -41, 10, 8, 2); ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, 1);
  ball(ctx, 0, -17, 18, c, { line: 1.8 }); ctx.save(); ctx.beginPath(); ctx.arc(0, -17, 17, 0, TAU); ctx.clip(); line(ctx, [-18, -9, 0, 9, 18].map((x, i) => [x, -14 + (i % 2 ? -5 : 2)]), rgba(WHITE, 0.8), 3); ctx.restore();
}
/** Along the tree at height y, as seen from here: only the bits you can see (front), or only what's round the back. */
function round(ctx, s, v, y, front, h, bumpy = 0) {
  ctx.beginPath(); let on = false;
  for (let i = 0; i <= 96; i++) { const x = i / 96 * s.W + v.yaw * v.big, p = v.skin(x, y + (bumpy ? Math.abs(Math.sin(i / 96 * TAU * 5)) * -bumpy : 0), h); if ((p.n.z >= 0) !== front) { on = false; continue; } if (on) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); on = true; }
}
/** Snowy night: falling snow, soft hills and the ground the tree stands on. */
export function winter(ctx, W, H, t, v) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, CANDY.blackberry); g.addColorStop(0.7, mix(CANDY.blackberry, CANDY.blueberry, 0.55)); g.addColorStop(1, mix(CANDY.blueberry, CANDY.bubblegum, 0.35)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 50; i++) sparkle(ctx, hash(i, 1, 121) * W, hash(i, 2, 121) * H * 0.6, 1.2 + hash(i, 3, 121) * 2, t + i, CANDY.cream);
  ball(ctx, W * 0.86, H * 0.17, Math.min(W, H) * 0.055, CANDY.vanilla, { ...flat, line: 0 });
  const base = v.middle(-v.tall).y;
  for (const [dy, amp, c] of [[-46, 26, mix(CANDY.sky, CANDY.blueberry, 0.4)], [-12, 14, mix(CANDY.sky, WHITE, 0.55)], [16, 5, WHITE]]) { ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, base + dy + Math.sin(x / W * 7 + dy) * amp); ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
  shadow(ctx, v.cx + 14, base + 14, v.big * v.k * 1.05, 26 * v.k, 0.3);
  // The trunk, in its pot.
  const k = v.k; ctx.save(); ctx.translate(v.cx, base); ctx.scale(k, k); rrect(ctx, -24, -34, 48, 40, 4); ctx.fillStyle = EARTH.bark; ctx.fill(); outline(ctx, EARTH.bark, 2); poly(ctx, [[-50, -12], [50, -12], [40, 26], [-40, 26]], CANDY.cherry, 2); rrect(ctx, -54, -18, 108, 11, 4); ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, 1.6); ctx.restore();
}
export function snowfall(ctx, W, H, t) { ctx.fillStyle = rgba(WHITE, 0.75); for (let i = 0; i < 70; i++) { const far = 0.4 + hash(i, 4, 122) * 0.6, y = (hash(i, 2, 122) * H + t * 34 * far) % H, x = (hash(i, 1, 122) * W + Math.sin(t * 0.7 + i) * 14 + W) % W; ctx.beginPath(); ctx.arc(x, y, 1 + far * 1.9, 0, TAU); ctx.fill(); } }
/** Branches, tinsel and fairy lights, over the tiles. */
export function trimmings(ctx, s, v, t) {
  for (let r = 1.5; r <= s.rows; r += 1.5) { // the ends of the branches, all the way round
    const n = 40, y = r * TILE, pts = [];
    for (let i = 0; i <= n * 2; i++) { const x = (i / (n * 2) - 0.5) * s.W * 0.52 + v.yaw * v.big, p = v.skin(x, y + (i % 2 ? 9 : -2), i % 2 ? 9 : 5); if (p.n.z > -0.06) pts.push([p, v.skin(x, y - 9, 0)]); }
    if (pts.length < 2) continue; ctx.beginPath(); pts.forEach(([p], i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); for (const [, q] of pts.reverse()) ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.fillStyle = shade(EARTH.leafDark, 0.12); ctx.fill(); ctx.strokeStyle = shade(EARTH.leafDark, 0.5); ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.lineCap = 'round'; for (const y of [2.2, 5.2, 8].map((r) => r * TILE)) {
    round(ctx, s, v, y, true, 7, -13); ctx.strokeStyle = shade(CANDY.gold, 0.3); ctx.lineWidth = 5 * v.k; ctx.stroke(); round(ctx, s, v, y, true, 7, -13); ctx.strokeStyle = CANDY.lemon; ctx.lineWidth = 2.6 * v.k; ctx.stroke();
  }
  for (let i = 0; i < 66; i++) { const row = i % 3, y = [0.8, 3.7, 6.7][row] * TILE + Math.sin(i * 1.9) * 8, x = (i / 66) * s.W, p = v.skin(x, y, 5); if (p.n.z < 0.08) continue; const c = [CANDY.cherry, CANDY.lemon, CANDY.sky, CANDY.bubblegum][i % 4], on = Math.sin(t * 3 + i * 2.3) > -0.2; if (on) { ctx.fillStyle = rgba(c, 0.32); ctx.beginPath(); ctx.arc(p.x, p.y, 8 * v.k, 0, TAU); ctx.fill(); } ball(ctx, p.x, p.y, 3.4 * v.k, on ? c : shade(c, 0.35), { ...flat, line: 0.7 }); }
}
/** The top of the tree, and its star. */
export function treetop(ctx, s, v, t) {
  const at = v.middle(0), tip = v.middle(v.tip), r = v.big * 0.42 * v.k, k = v.k;
  for (const [a, b, w] of [[-0.12, 0.66, 1.24], [0.42, 1, 0.76]]) { const y0 = at.y + (tip.y - at.y) * a + 7 * k, y1 = at.y + (tip.y - at.y) * b, pts = [[at.x, y1]]; for (let i = 0; i <= 8; i++) pts.push([at.x + r * w * (1 - i / 4), y0 + (i % 2 ? -3 : 7) * k]); poly(ctx, pts, EARTH.leaf, 1.8); }
  for (const [x, y, c] of [[-0.45, 0.16, CANDY.cherry], [0.4, 0.2, CANDY.sky], [0, 0.5, CANDY.bubblegum]]) ball(ctx, at.x + x * r, at.y + (tip.y - at.y) * y, 5 * k, c, { line: 1 });
  const R0 = 24 * k * (1 + Math.sin(t * 3) * 0.04), g = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, R0 * 2.6); g.addColorStop(0, rgba(CANDY.lemon, 0.65)); g.addColorStop(1, rgba(CANDY.lemon, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tip.x, tip.y, R0 * 2.6, 0, TAU); ctx.fill();
  poly(ctx, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R0 * 0.5 : R0; return [tip.x + Math.cos(a) * q, tip.y + Math.sin(a) * q]; }), CANDY.lemon, 2);
  ctx.save(); ctx.translate(tip.x, tip.y + 1 * k); ctx.scale(k, k); eyes(ctx, 0, -1, 4, 2.6); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 2.5, 3.2, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.restore();
}
/** The big gold ring, sliding down. front: the near side, or the far one. */
export function goldRing(ctx, s, v, t, front) {
  const y = s.xmas?.ring?.y; if (y == null) return; const at = Math.min(y, s.H);
  for (const [w, c] of [[17, shade(CANDY.gold, 0.45)], [13, CANDY.gold], [4, CANDY.vanilla]]) { round(ctx, s, v, at, front, 24); ctx.strokeStyle = c; ctx.lineWidth = w * v.k; ctx.lineCap = 'round'; ctx.stroke(); }
  if (front) for (let i = 0; i < 9; i++) { const p = v.skin((i / 9 - 0.5) * s.W * 0.48 + v.yaw * v.big, at, 26); sparkle(ctx, p.x, p.y, 9 * v.k, t * 5 + i, CANDY.cream); }
}
