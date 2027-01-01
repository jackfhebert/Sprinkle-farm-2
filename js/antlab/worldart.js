// The little pictures on the world map, one for each place (world.js). Each is
// about 100 wide, standing on (0, 0). c: what to do to every colour, so a
// place he hasn't got to yet can be one sleepy shadow.
import { CANDY, EARTH } from '../art/palette.js';
import { ball, mix, outline, oval, poly, rrect, shade, tube } from '../art/kit.js';

const TAU = Math.PI * 2;
const box = (ctx, x, y, w, h, r, col, line = 2) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill(); outline(ctx, shade(col, 0.4), line); };
const star = (r, n = 5, k = 0.45, a0 = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r * k : r, a = a0 + (i * Math.PI) / n; return [Math.cos(a) * q, Math.sin(a) * q]; });
const shift = (pts, x, y) => pts.map(([a, b]) => [a + x, b + y]);
const moon = (ctx, x, y, r, col) => { ctx.beginPath(); ctx.arc(x, y, r, 0.6, TAU - 0.9); ctx.quadraticCurveTo(x - r * 0.35, y, x + r * Math.cos(0.6), y + r * Math.sin(0.6)); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, shade(col, 0.4), 2); };

export const ART = {
  hill(ctx, c) {
    const col = c(EARTH.soilLight);
    ctx.beginPath(); ctx.moveTo(-50, 0); ctx.quadraticCurveTo(-28, -18, -16, -62); ctx.quadraticCurveTo(0, -78, 16, -62); ctx.quadraticCurveTo(28, -18, 50, 0); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, shade(col, 0.4), 2.4);
    oval(ctx, 0, -64, 12, 5, c(EARTH.soilDark), { glossy: false });
    ctx.beginPath(); ctx.arc(0, -13, 13, Math.PI, 0); ctx.lineTo(13, 0); ctx.lineTo(-13, 0); ctx.closePath(); ctx.fillStyle = c(EARTH.soilDark); ctx.fill();
  },
  vault(ctx, c) {
    for (const [x, y] of [[-23, -22], [23, -22], [0, -60]]) poly(ctx, shift(Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6 + Math.PI / 6) * 25, Math.sin(i * TAU / 6 + Math.PI / 6) * 25]), x, y), c(CANDY.gold), 2.4);
    ball(ctx, 0, -60, 10, c(CANDY.tangerine)); ball(ctx, -23, -22, 10, c(CANDY.vanilla)); ball(ctx, 23, -22, 10, c(CANDY.vanilla));
  },
  town(ctx, c) {
    moon(ctx, 30, -74, 15, c(CANDY.lemon));
    for (const [x, h, w, col] of [[-44, 40, 30, CANDY.grape], [-12, 56, 32, CANDY.strawberry], [22, 34, 28, CANDY.mint]]) {
      box(ctx, x, -h, w, h, 3, c(col)); poly(ctx, [[x - 5, -h], [x + w / 2, -h - 20], [x + w + 5, -h]], c(CANDY.blueberry), 2); box(ctx, x + w / 2 - 5, -h + 9, 10, 12, 2, c(CANDY.lemon), 1.4);
    }
  },
  sea(ctx, c) {
    poly(ctx, [[-40, -30], [40, -30], [26, -6], [-28, -6]], c(EARTH.bark), 2.4); box(ctx, -3, -86, 6, 56, 2, c(EARTH.bark), 1.6); poly(ctx, [[5, -84], [38, -42], [5, -38]], c(CANDY.cream), 2); poly(ctx, [[-5, -76], [-30, -40], [-5, -38]], c(CANDY.cherry), 2);
    for (let i = -2; i < 3; i++) ball(ctx, i * 21, -4, 11, c(CANDY.sky), { glossy: false });
  },
  toys(ctx, c) {
    box(ctx, -46, -38, 38, 38, 5, c(CANDY.cherry)); box(ctx, 4, -38, 38, 38, 5, c(CANDY.blueberry)); box(ctx, -22, -76, 38, 38, 5, c(CANDY.lemon));
    ball(ctx, -27, -19, 9, c(CANDY.cream)); poly(ctx, shift(star(12), 23, -19), c(CANDY.cream), 1.4); poly(ctx, [[-3, -68], [-14, -48], [8, -48]], c(CANDY.cream), 1.4);
  },
  drop(ctx, c) {
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.bezierCurveTo(12, -62, 38, -48, 38, -32); ctx.arc(0, -36, 38, 0.1, Math.PI - 0.1); ctx.bezierCurveTo(-38, -48, -12, -62, 0, -92); ctx.closePath(); ctx.fillStyle = c(CANDY.mint); ctx.fill(); outline(ctx, shade(c(CANDY.mint), 0.4), 2.4);
    ball(ctx, -12, -32, 10, c(CANDY.grape)); ball(ctx, 13, -44, 7, c(CANDY.lemon)); ball(ctx, 10, -20, 8, c(CANDY.strawberry));
  },
  book(ctx, c) {
    poly(ctx, [[-48, -48], [0, -38], [48, -48], [48, -6], [0, 2], [-48, -6]], c(CANDY.strawberry), 2.4); poly(ctx, [[-43, -52], [0, -42], [0, -4], [-43, -12]], c(CANDY.cream), 1.8); poly(ctx, [[43, -52], [0, -42], [0, -4], [43, -12]], c('#ffffff'), 1.8);
    poly(ctx, [[18, -18], [20, -30], [48, -78], [58, -72], [29, -24]], c(CANDY.lemon), 2); poly(ctx, [[18, -18], [20, -30], [29, -24]], c(CANDY.peanut), 1.6);
  },
  dream(ctx, c) {
    box(ctx, -7, -36, 14, 36, 4, c(EARTH.bark)); for (const [x, y, r] of [[-24, -46, 20], [24, -46, 20], [0, -64, 26]]) ball(ctx, x, y, r, c(CANDY.grape), { glossy: false }); moon(ctx, 0, -62, 12, c(CANDY.lemon)); ball(ctx, -26, -42, 6, c(CANDY.strawberry)); ball(ctx, 27, -44, 6, c(CANDY.strawberry));
  },
  cloud(ctx, c) {
    box(ctx, -3, -92, 6, 50, 2, c(EARTH.bark), 1.6); poly(ctx, [[5, -90], [38, -52], [5, -48]], c(CANDY.strawberry), 2); poly(ctx, [[-36, -46], [38, -46], [24, -22], [-24, -22]], c(CANDY.caramel), 2.4);
    for (const [x, y, r] of [[-34, -12, 15], [34, -12, 15], [-12, -15, 18], [13, -14, 17]]) ball(ctx, x, y, r, c('#ffffff'), { glossy: false });
  },
  music(ctx, c) {
    ball(ctx, 0, -46, 42, c(CANDY.vanilla), { glossy: false, line: 2.4 }); ball(ctx, -20, -62, 8, c(CANDY.peanut), { glossy: false }); ball(ctx, 24, -28, 6, c(CANDY.peanut), { glossy: false });
    const n = c(CANDY.blackberry); ctx.strokeStyle = n; ctx.lineWidth = 6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-7, -30); ctx.lineTo(-7, -66); ctx.lineTo(18, -72); ctx.lineTo(18, -38); ctx.stroke(); ball(ctx, -14, -28, 9, n); ball(ctx, 11, -35, 9, n);
  },
  picnic(ctx, c) {
    ctx.strokeStyle = shade(c(CANDY.caramel), 0.4); ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, -42, 32, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = c(CANDY.caramel); ctx.lineWidth = 5; ctx.stroke();
    poly(ctx, [[-44, -44], [44, -44], [35, 0], [-35, 0]], c(CANDY.caramel), 2.4); poly(ctx, [[-47, -48], [47, -48], [34, -24], [20, -38], [4, -20], [-14, -38], [-32, -24]], c(CANDY.cherry), 2); for (const x of [-26, 0, 26]) ball(ctx, x, -41, 4, c('#ffffff'), { line: 0 });
  },
  carrot(ctx, c) {
    for (const x of [-15, 0, 15]) oval(ctx, x, -78, 7, 18, c(EARTH.leaf), { rot: x * 0.03, glossy: false }); poly(ctx, [[-25, -58], [-14, -66], [14, -66], [25, -58], [5, -2], [-5, -2]], c(CANDY.tangerine), 2.4);
    ctx.strokeStyle = shade(c(CANDY.tangerine), 0.3); ctx.lineWidth = 2.6; ctx.lineCap = 'round'; for (const [x, y] of [[-16, -48], [4, -38], [-8, -24]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 11, y + 1); ctx.stroke(); }
  },
  crystal(ctx, c) {
    for (const [x, w, h, a, col] of [[-26, 13, 50, -0.35, CANDY.sky], [26, 13, 54, 0.35, CANDY.mint], [0, 17, 88, 0, CANDY.grape]]) {
      const turn = ([px, py]) => [x + px * Math.cos(a) - py * Math.sin(a), px * Math.sin(a) + py * Math.cos(a)];
      poly(ctx, [[-w, 0], [-w, -h * 0.72], [0, -h], [w, -h * 0.72], [w, 0]].map(turn), c(col), 2.4); poly(ctx, [[-w, 0], [-w, -h * 0.72], [0, -h], [-w * 0.2, -h * 0.66], [-w * 0.2, 0]].map(turn), mix(c(col), '#ffffff', 0.35), 0);
    }
  },
  igloo(ctx, c) {
    const col = c(CANDY.cream); ctx.beginPath(); ctx.arc(0, 0, 46, Math.PI, 0); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, shade(c(CANDY.blueberry), 0.3), 2.4);
    ctx.strokeStyle = mix(col, c(CANDY.blueberry), 0.45); ctx.lineWidth = 2; for (const [x0, y0, x1, y1] of [[-42, -18, 42, -18], [-28, -35, 28, -35], [-12, -35, -12, -18], [14, -35, 14, -18], [0, -45, 0, -35], [-30, -18, -30, 0], [30, -18, 30, 0]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, -10, 14, Math.PI, 0); ctx.lineTo(14, 0); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fillStyle = c(CANDY.blueberry); ctx.fill(); ball(ctx, 0, -54, 10, c(CANDY.cherry));
  },
  cogs(ctx, c) {
    const cog = (x, y, r, col) => { poly(ctx, shift(star(r, 9, 0.78), x, y), c(col), 2.4); ball(ctx, x, y, r * 0.52, c(CANDY.vanilla), { glossy: false }); ball(ctx, x, y, r * 0.16, c(CANDY.chocolate), { line: 0 }); };
    cog(-14, -34, 34, CANDY.caramel); cog(28, -68, 22, CANDY.gold); cog(31, -18, 18, CANDY.tangerine);
  },
  pillow(ctx, c) {
    moon(ctx, -2, -62, 24, c(CANDY.lemon)); box(ctx, -46, -36, 92, 34, 15, c(CANDY.sky), 2.4); box(ctx, -30, -28, 60, 18, 8, c(CANDY.cream), 1.4); poly(ctx, shift(star(9), 32, -66), c(CANDY.cream), 1.4);
  },
  crown(ctx, c) {
    box(ctx, -46, -20, 92, 20, 10, c(CANDY.grape), 2.4); poly(ctx, [[-35, -20], [-40, -68], [-18, -46], [0, -80], [18, -46], [40, -68], [35, -20]], c(CANDY.gold), 2.4);
    for (const [x, y, col] of [[-40, -70, CANDY.cherry], [0, -82, CANDY.sky], [40, -70, CANDY.cherry], [-16, -31, CANDY.mint], [0, -31, CANDY.strawberry], [16, -31, CANDY.mint]]) ball(ctx, x, y, 5.5, c(col));
  },
};

/** A flag for a place that's finished: gold when it has every star. */
export function flag(ctx, x, y, t, gold) {
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 52); }, CANDY.cream, 4);
  const w = Math.sin(t * 3) * 3; poly(ctx, [[x + 2, y - 52], [x + 30, y - 45 + w], [x + 2, y - 32]], gold ? CANDY.gold : CANDY.cherry, 2); ball(ctx, x, y - 54, 4, CANDY.lemon);
}
