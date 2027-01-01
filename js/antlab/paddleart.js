// The farmer's watch, and Paddle Ants on it (paddle.js has the rules).
import * as P from './paddle.js';
import { standingAnt } from './under.js';
import { CANDY, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, hash, litFill, mix, outline, oval, poly, rrect, shade, sparkle } from '../art/kit.js';

const TAU = Math.PI * 2, WHITE = '#ffffff', INK = CANDY.licorice;
const box = (ctx, x, y, w, h, r, c, edge = 1.6) => { rrect(ctx, x, y, w, h, r); ctx.fillStyle = litFill(ctx, x + w * 0.3, y + h * 0.3, Math.max(w, h) * 0.8, c); ctx.fill(); if (edge) outline(ctx, c, edge); };
const line = (ctx, pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const words = (ctx, s, x, y, size, c = WHITE, edge = CANDY.blackberry) => { ctx.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = edge; ctx.lineWidth = size * 0.26; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); };
const SWEETS = [CANDY.cherry, CANDY.tangerine, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.bubblegum];
const GIFT = { big: [CANDY.mint, '↔'], three: [CANDY.cherry, '3'], honey: [CANDY.gold, '~'], fizz: [CANDY.sky, '!'] };

/** Where the court is on the screen, and how big (there's a top bar for the score, and the watch goes round it). */
export function courtAt(W, H, pad) { const room = H - pad.top - pad.bottom, k = Math.min((W - 48) / P.W, (room - 34) / (P.H + 30), 2); return { k, x: (W - P.W * k) / 2, y: pad.top + 17 + 30 * k + Math.max(0, room - 34 - (P.H + 30) * k) / 2 }; }

/** Mumbles: a purple blob with big eyes, looking over the top of his bat. */
function mumbles(ctx, s, q, i, t) {
  const c = i ? CANDY.berryRed : CANDY.grape, tub = s.trick.tub, k = s.trick.two ? 0.82 : 1;
  ctx.save(); ctx.translate(q.x, P.HIM - 9); ctx.scale(k, k);
  oval(ctx, 0, -8, 19, 17, c, { line: 1.8 });
  const b = s.balls[0], look = b ? Math.max(-2, Math.min(2, (b.x - q.x) * 0.04)) : 0;
  for (const d of [-7, 7]) if (s.nap) line(ctx, [[d - 4, -11], [d, -9], [d + 4, -11]], INK, 1.8); else { ball(ctx, d, -12, 5.4, WHITE, { glossy: false, line: 1 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(d + look, -10.4, 2.5, 0, TAU); ctx.fill(); }
  if (s.trick.wig) { const low = s.blind > 0 ? 11 : 0; for (const [x, y] of [[-15, -18], [-8, -24], [0, -26], [8, -24], [15, -18], [-18, -10], [18, -10]]) ball(ctx, x, y + low, 5.5, CANDY.cream, { line: 1 }); }
  if (i) { line(ctx, [[-13, -23], [13, -23]], CANDY.licorice, 3); box(ctx, -8, -34, 16, 11, 2, CANDY.licorice, 0); }
  if (s.nap) for (let n = 0; n < 2; n++) words(ctx, 'z', 21 + n * 7, -14 - n * 6 + Math.sin(t * 3 + n) * 2, 10 + n * 2, CANDY.cream);
  ctx.restore();
  if (tub) { box(ctx, q.x - q.wide / 2, P.HIM - 15, q.wide, 15, 6, WHITE, 1.8); for (let n = 0; n < 5; n++) ball(ctx, q.x + (n - 2) * q.wide * 0.18, P.HIM - 16 + Math.sin(t * 3 + n) * 1.5, 4.5, mix(CANDY.sky, WHITE, 0.6), { line: 0.7 }); } else box(ctx, q.x - q.wide / 2, P.HIM - 8, q.wide, 8, 4, mix(c, WHITE, 0.25), 1.5);
}
function brick(ctx, q, t) {
  const { x, y } = P.brickAt(q), c = q.kind === 'o' ? CANDY.caramel : SWEETS[(q.c + q.r * 2) % SWEETS.length];
  box(ctx, x + 1.5, y, P.BW - 3, P.BH, q.kind === 'o' ? 3 : 6, c, 1.4);
  if (q.kind === '?') { line(ctx, [[x + P.BW / 2, y + 1], [x + P.BW / 2, y + P.BH - 1]], WHITE, 3); for (const d of [-1, 1]) oval(ctx, x + P.BW / 2 + d * 4, y + 1 + Math.sin(t * 4 + q.c) * 0.6, 4, 2.6, WHITE, { glossy: false, line: 0.8 }); }
  if (q.kind === 'o' && q.hits < 2) line(ctx, [[x + 9, y + 2], [x + 14, y + 7], [x + 11, y + 12]], shade(c, 0.5), 1.6);
}
function gift(ctx, g, t) { const [c, mark] = GIFT[g.kind]; ball(ctx, g.x, g.y, 10, c, { line: 1.5 }); words(ctx, mark, g.x, g.y + 5, 14, WHITE, shade(c, 0.5)); sparkle(ctx, g.x + 9, g.y - 8, 4, (t * 0.9) % 1, CANDY.lemon); }

/** best: how many rounds he's ever won (the badges along the top). fx: bits flying about, from createFx. */
export function drawWatch(ctx, s, W, H, t, pad, best = 0, fx = null) {
  const c = courtAt(W, H, pad);
  ctx.save();
  ctx.fillStyle = 'rgba(46,34,48,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.translate(c.x, c.y); ctx.scale(c.k, c.k);
  // The strap and the case.
  const strap = [CANDY.cherry, shade(CANDY.cherry, 0.12)]; for (const [y, h] of [[-c.y / c.k - 20, c.y / c.k - 10], [P.H + 6, H / c.k]]) { box(ctx, P.W / 2 - 74, y, 148, h, 0, strap[0], 2); for (const d of [-60, 60]) { ctx.save(); ctx.setLineDash([7, 7]); line(ctx, [[P.W / 2 + d, y], [P.W / 2 + d, y + h]], CANDY.cream, 2); ctx.restore(); } }
  box(ctx, -15, -42, P.W + 30, P.H + 57, 26, CANDY.gold, 3); box(ctx, P.W + 14, 40, 9, 32, 4, CANDY.tangerine, 2);
  rrect(ctx, -5, -32, P.W + 10, P.H + 37, 16); const g = ctx.createLinearGradient(0, -32, 0, P.H); g.addColorStop(0, CANDY.blackberry); g.addColorStop(0.5, CANDY.blueberry); g.addColorStop(1, mix(CANDY.blueberry, CANDY.mint, 0.45)); ctx.fillStyle = g; ctx.fill(); outline(ctx, CANDY.gold, 2.4);
  ctx.beginPath(); rrect(ctx, -5, -32, P.W + 10, P.H + 37, 16); ctx.clip();
  for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(255,243,214,${0.16 + 0.14 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(hash(i, 1) * P.W, hash(i, 2) * P.H, 1 + hash(i, 3) * 1.4, 0, TAU); ctx.fill(); }
  // The score: gumdrops, his up by him and yours down by you.
  for (const [n, y, col, d] of [[s.him, 52, CANDY.grape, 1], [s.you, P.H - 42, CANDY.mint, -1]]) for (let i = 0; i < P.GOAL; i++) ball(ctx, 11, y + i * 14 * d, 4.6, i < n ? col : shade(CANDY.blueberry, 0.4), { glossy: i < n, line: 1 });
  for (let i = 0; i < P.TRICKS.length; i++) ball(ctx, P.W - 12 - i * 13, -20, 4.6, P.TRICKS.length - 1 - i < best ? CANDY.lemon : shade(CANDY.blueberry, 0.45), { glossy: false, line: 1 });
  words(ctx, `Round ${s.round + 1}`, 32, -14, 14, CANDY.cream);

  for (const q of s.bricks) if (q.hits > 0) brick(ctx, q, t);
  for (const a of s.ants) { ctx.save(); ctx.translate(a.x, a.y); if (a.dizzy > 0) ctx.rotate(t * 6); standingAnt(ctx, 7.5, 'worker', a.gait * 0.12, { hx: a.dir, hy: 0 }); ctx.restore(); if (a.candy) ball(ctx, a.x, a.y - 13, 4.6, CANDY.bubblegum, { line: 1 }); }
  s.his.forEach((q, i) => mumbles(ctx, s, q, i, t));
  for (const o of s.bubbles) { ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.beginPath(); ctx.arc(o.x - o.r * 0.35, o.y - o.r * 0.35, o.r * 0.2, 0, TAU); ctx.fillStyle = WHITE; ctx.fill(); }
  for (const q of s.gifts) gift(ctx, q, t);
  // Your bat is a loaf of the farm's own bread (and it drips, when it's honey).
  const b = s.bat; box(ctx, b.x - b.wide / 2, P.YOU, b.wide, 11, 5, s.honey ? CANDY.gold : CANDY.cookie, 1.8); line(ctx, [[b.x - b.wide / 2 + 6, P.YOU + 3], [b.x + b.wide / 2 - 8, P.YOU + 3]], 'rgba(255,255,255,0.5)', 2);
  if (s.honey) for (let i = 0; i < 4; i++) oval(ctx, b.x + (i - 1.5) * b.wide * 0.22, P.YOU + 12 + (i % 2) * 2, 3, 4.5, CANDY.gold, { line: 1 });
  for (const q of s.balls) { if (s.fizz) for (let i = 0; i < 5; i++) ball(ctx, q.x - q.vx * i * 0.014 + Math.sin(t * 20 + i) * 2, q.y - q.vy * i * 0.014, 3.6 - i * 0.5, CANDY.sky, { line: 0 }); ball(ctx, q.x, q.y, P.R, CANDY.bubblegum, { line: 1.4 }); }
  fx?.draw(ctx);
  // What he's up to, and who won.
  if (s.phase === 'ready' && s.you + s.him === 0) { words(ctx, s.trick.name, P.W / 2, 92, 24, CANDY.lemon); two(ctx, s.trick.say, P.W / 2, 112, 13); }
  if (s.phase === 'over') {
    words(ctx, s.won ? 'You win!' : 'Mumbles wins!', P.W / 2, 226, 32, s.won ? CANDY.lemon : CANDY.bubblegum); words(ctx, s.won ? 'What will he try next?' : 'He\'s so happy he needs a nap. Again!', P.W / 2, 248, 12.5);
    if (s.won) for (let i = 0; i < 16; i++) sparkle(ctx, hash(i, 7) * P.W, hash(i, 8) * P.H, 7, (t * 0.7 + i * 0.13) % 1, SPRINKLES[i % SPRINKLES.length]);
  }
  ctx.restore();
}
/** A line of words, or two if it's long. */
function two(ctx, s, x, y, size) { const at = s.length > 32 ? s.lastIndexOf(' ', Math.ceil(s.length / 2) + 4) : -1; (at < 0 ? [s] : [s.slice(0, at), s.slice(at + 1)]).forEach((q, i) => words(ctx, q, x, y + i * size * 1.25, size)); }

/** Crumbs from the bricks you smash, and what just happened in big letters. */
export function createFx() {
  let bits = [], say = null;
  return {
    show(e) {
      if (e.type === 'smash' || e.type === 'bop' || e.type === 'pop') for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; bits.push({ x: e.x, y: e.y, vx: Math.cos(a) * (40 + hash(i, 3) * 40), vy: Math.sin(a) * 50 - 30, t: 0.6, c: e.type === 'pop' ? WHITE : e.type === 'bop' ? EARTH.soilLight : SWEETS[(e.c + i) % SWEETS.length] }); }
      const text = { gift: { big: 'GIANT BAT!', three: 'THREE GUMBALLS!', honey: 'STICKY HONEY!', fizz: 'FIZZY! SMASH!' }[e.kind], point: e.who === 'you' ? 'Got one past him!' : 'Oops! Have another go', wig: 'The wig slipped!', nap: 'Yawn...', splosh: 'SPLOSH!', bop: 'Bop!' }[e.type]; if (text) say = { text, t: 1.3 };
    },
    step(h) { bits = bits.filter((b) => { b.t -= h; b.vy += 200 * h; b.x += b.vx * h; b.y += b.vy * h; return b.t > 0; }); if (say && (say.t -= h) <= 0) say = null; },
    draw(ctx) { for (const b of bits) { ctx.globalAlpha = Math.min(1, b.t * 2.5); ball(ctx, b.x, b.y, 2.6, b.c, { line: 0 }); } ctx.globalAlpha = 1; if (say) { ctx.globalAlpha = Math.min(1, say.t * 3); words(ctx, say.text, P.W / 2, 232 - (1.3 - say.t) * 14, 19, CANDY.lemon); ctx.globalAlpha = 1; } },
  };
}
