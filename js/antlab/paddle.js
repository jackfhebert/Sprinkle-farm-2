// Paddle Ants: the game on the farmer's watch (pure, no DOM). Any time in a sneaking level he can look at his watch and bat a
// gumball back and forth with Mumbles, and the level waits for him. It isn't only bat and ball, though:
//   - a wall of candy bricks stands in between. Smash them, and some have a surprise inside, which drops to you;
//   - ants march about by the wall. They build it up again, one candy at a time, unless you bop them. A bopped ant drops a
//     surprise as well;
//   - Mumbles has a new trick every round (TRICKS).
// First to three gets the round. If that's Mumbles he's so pleased that he's sleepier in the next go, and nothing's ever lost.

export const W = 240, H = 320, R = 6, GOAL = 3;
export const YOU = H - 20, HIM = 30; // the top of your bat, and the bottom of his
export const COLS = 8, BW = W / COLS, BH = 14, TOP = 128;
const START = 125, FASTEST = 235, BAT = 58, BIG = 104, MOVE = 250;
export const SECS = { big: 12, honey: 12, fizz: 8 };
export const GIFTS = ['big', 'three', 'honey', 'fizz'];

/** What he's up to in each round. speed: how fast he can move. wide: his bat. wall: which bricks are there (x a candy, o a hard one, ? a surprise). */
export const TRICKS = Object.freeze([
  { name: 'Just Mumbles', say: 'He had a very big lunch', speed: 62, wide: 54, wall: ['x?xxxx?x', '.xxxxxx.'] },
  { name: 'The Wobbly Wig', say: 'His wig keeps falling over his eyes!', speed: 84, wide: 54, wig: true, wall: ['x.x?x.x?', 'xxxxxxxx', '?.x.x.?.'] },
  { name: 'Bubble Trouble', say: 'He\'s blowing BUBBLES! Gumballs bounce off them', speed: 78, wide: 54, bubbles: true, wall: ['?xo..ox?', 'xx....xx'] },
  { name: 'Cousin Bumbles', say: 'He\'s brought his cousin! Two against one', speed: 66, wide: 38, two: true, wall: ['xx?xx?xx', 'o.xxxx.o', 'xx.??.xx'] },
  { name: 'The Bathtub', say: 'He\'s in his BATHTUB! Every bounce makes it smaller', speed: 74, wide: 150, tub: true, wall: ['oxx??xxo', 'xxxxxxxx', 'x.o..o.x'] },
]);

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const batsOf = (T) => (T.two ? [{ x: W * 0.27 }, { x: W * 0.73 }] : [{ x: W / 2 }]);

/** round: which of TRICKS to start at (after the last one they come round again, a bit quicker). */
export function newPaddle(round = 0, rand = Math.random) {
  const s = { rand, round: Math.max(0, Math.floor(round) || 0), t: 0, events: [], soft: 0 };
  return setUp(s);
}
function setUp(s) {
  const T = s.trick = TRICKS[s.round % TRICKS.length];
  s.lap = Math.floor(s.round / TRICKS.length);
  Object.assign(s, { you: 0, him: 0, phase: 'ready', wait: 2.2, bat: { x: W / 2, wide: BAT }, his: batsOf(T).map((b) => ({ ...b, wide: T.wide, home: b.x })), nap: 0, blind: 0, blindIn: 4, balls: [], gifts: [], ants: [], antIn: 3, bubbles: [], bubbleIn: 2, big: 0, honey: 0, fizz: 0 });
  s.bricks = T.wall.flatMap((row, r) => [...row].map((k, c) => ({ c, r, kind: k, hits: k === '.' ? 0 : k === 'o' ? 2 : 1 })));
  serve(s, 1);
  return s;
}
/** A new gumball, on its way to you (1) or to him (-1), as soon as the wait's over. */
function serve(s, way) { s.balls = [{ x: W / 2 + (s.rand() - 0.5) * 60, y: way > 0 ? 215 : 100, vx: (s.rand() < 0.5 ? -1 : 1) * 46, vy: way * 110, speed: START * (1 + s.lap * 0.1), last: way > 0 ? 'him' : 'you' }]; s.wait = Math.max(s.wait, 0.9); }
export const takeEvents = (s) => s.events.splice(0);
export const left = (s) => s.bricks.filter((b) => b.hits > 0).length;
export const brickAt = (b) => ({ x: b.c * BW, y: TOP + b.r * (BH + 3) });

/** Point it the way it's going, at the speed it should have. It never goes flat, or it'd be there all day. */
function steer(b) {
  const a = Math.hypot(b.vx, b.vy) || 1; let vx = b.vx / a, vy = b.vy / a;
  if (Math.abs(vy) < 0.5) { vy = 0.5 * (Math.sign(vy) || 1); vx = Math.sign(vx) * Math.sqrt(1 - 0.25); }
  b.vx = vx * b.speed; b.vy = vy * b.speed;
}
/** Off a bat: where it lands on it is where it goes. */
function offBat(b, bat, way) { const k = clamp((b.x - bat.x) / (bat.wide / 2), -1, 1), a = k * 1.0; b.speed = Math.min(FASTEST, b.speed * 1.035); b.vx = Math.sin(a) * b.speed; b.vy = way * Math.cos(a) * b.speed; steer(b); }
const drop = (s, x, y) => s.gifts.push({ x, y, kind: GIFTS[Math.floor(s.rand() * GIFTS.length)] });

function open(s, g) {
  if (g.kind === 'three') { const b = s.balls.find((q) => !q.held) ?? s.balls[0]; if (b) for (const d of [-0.5, 0.5]) { const q = { ...b, held: null, last: 'you' }, a = Math.atan2(-Math.abs(b.vy), b.vx) + d; q.vx = Math.cos(a) * b.speed; q.vy = Math.sin(a) * b.speed; steer(q); if (s.balls.length < 5) s.balls.push(q); } } else s[g.kind] = SECS[g.kind];
  s.events.push({ type: 'gift', kind: g.kind });
}

/** hold: { left, right, up } and, for a finger or a mouse, x: where it is. */
export function step(s, hold, h) {
  s.t += h;
  for (const k of ['big', 'honey', 'fizz']) s[k] = Math.max(0, s[k] - h);
  // You.
  const bat = s.bat, goal = s.big ? BIG : BAT; bat.wide += clamp(goal - bat.wide, -160 * h, 160 * h);
  if (hold.x != null) bat.x += clamp(hold.x - bat.x, -MOVE * 2.4 * h, MOVE * 2.4 * h); else bat.x += ((hold.right ? 1 : 0) - (hold.left ? 1 : 0)) * MOVE * h;
  bat.x = clamp(bat.x, bat.wide / 2, W - bat.wide / 2);
  if (s.phase === 'over') { s.wait -= h; if (s.wait <= 0) { if (s.won) s.round += 1; setUp(s); s.events.push({ type: 'round', round: s.round }); } return; }
  him(s, h); ants(s, h); bubbles(s, h);
  // Surprises drop down to you.
  s.gifts = s.gifts.filter((g) => { g.y += 74 * h; if (g.y > YOU - 6 && g.y < YOU + 14 && Math.abs(g.x - bat.x) < bat.wide / 2 + 9) { open(s, g); return false; } return g.y < H + 12; });
  if (s.wait > 0) { s.wait -= h; if (s.wait <= 0) { s.phase = 'play'; s.events.push({ type: 'serve' }); } return; }
  for (const b of [...s.balls]) ball(s, b, hold, h);
  s.balls = s.balls.filter((b) => !b.out);
  if (!s.balls.length && s.phase === 'play') serve(s, s.lastOut === 'him' ? -1 : 1);
}

function ball(s, b, hold, h) {
  if (b.held) { // stuck on your honey: up lets go, or it slides off by itself
    b.held.t -= h; b.x = clamp(s.bat.x + b.held.dx, R, W - R); b.y = YOU - R;
    if (b.held.t <= 0 || hold.up) { b.held = null; offBat(b, s.bat, -1); s.events.push({ type: 'tock' }); }
    return;
  }
  b.x += b.vx * h; b.y += b.vy * h;
  if (b.x < R || b.x > W - R) { b.x = clamp(b.x, R, W - R); b.vx = Math.abs(b.vx) * (b.x < W / 2 ? 1 : -1); s.events.push({ type: 'tick' }); }
  // Bats.
  if (b.vy > 0 && b.y > YOU - R && b.y < YOU + 10 && Math.abs(b.x - s.bat.x) < s.bat.wide / 2 + R) {
    b.y = YOU - R; b.last = 'you'; if (s.honey) { b.held = { dx: b.x - s.bat.x, t: 1.6 }; s.events.push({ type: 'stuck' }); return; } offBat(b, s.bat, -1); s.events.push({ type: 'tock' }); return;
  }
  if (b.vy < 0 && b.y < HIM + R && b.y > HIM - 10) for (const q of s.his) if (Math.abs(b.x - q.x) < q.wide / 2 + R) {
    b.y = HIM + R; b.last = 'him'; offBat(b, q, 1); s.events.push({ type: 'tuck' });
    if (s.trick.tub && q.wide > 46) { q.wide = Math.max(44, q.wide - 18); s.events.push({ type: 'splosh' }); }
    return;
  }
  // Off the end: a point.
  if (b.y < -R || b.y > H + R) { b.out = true; point(s, b.y < 0 ? 'you' : 'him'); return; }
  for (const a of s.ants) if (a.dizzy <= 0 && Math.abs(b.x - a.x) < 12 && Math.abs(b.y - a.y) < 12) { a.dizzy = 3; a.candy = false; b.vy = Math.abs(b.vy) * (b.y < a.y ? -1 : 1); drop(s, a.x, a.y); s.events.push({ type: 'bop', x: a.x, y: a.y }); return; }
  for (const o of s.bubbles) if (!o.pop && Math.hypot(b.x - o.x, b.y - o.y) < o.r + R) { const d = Math.hypot(b.x - o.x, b.y - o.y) || 1; b.vx = (b.x - o.x) / d * b.speed; b.vy = (b.y - o.y) / d * b.speed || -b.speed; steer(b); o.pop = true; s.events.push({ type: 'pop', x: o.x, y: o.y }); return; }
  for (const q of s.bricks) if (q.hits > 0) {
    const at = brickAt(q), dx = b.x - clamp(b.x, at.x + 1, at.x + BW - 1), dy = b.y - clamp(b.y, at.y, at.y + BH); if (dx * dx + dy * dy > R * R) continue;
    q.hits = s.fizz ? 0 : q.hits - 1;
    s.events.push({ type: q.hits ? 'clink' : 'smash', x: at.x + BW / 2, y: at.y + BH / 2, c: q.c + q.r });
    if (!q.hits && q.kind === '?') { q.kind = 'x'; drop(s, at.x + BW / 2, at.y + BH); }
    if (!s.fizz) { // (a fizzy gumball goes straight through)
      const cx = at.x + BW / 2, cy = at.y + BH / 2; if (Math.abs(b.y - cy) / BH > Math.abs(b.x - cx) / BW) b.vy = Math.abs(b.vy) * (b.y < cy ? -1 : 1); else b.vx = Math.abs(b.vx) * (b.x < cx ? -1 : 1);
      return;
    }
  }
}

function point(s, who) {
  s[who] += 1; s.lastOut = who === 'you' ? 'him' : 'you'; // (whoever missed it gets the next one)
  if (s[who] >= GOAL) { s.phase = 'over'; s.won = who === 'you'; s.wait = 3.2; s.soft = s.won ? 0 : Math.min(3, s.soft + 1); for (const b of s.balls) b.out = true; s.events.push({ type: s.won ? 'won' : 'lost', round: s.round }); return; }
  s.events.push({ type: 'point', who });
  if (who === 'you' && s.you === GOAL - 1 && !s.trick.tub) { s.nap = 1.8; s.events.push({ type: 'nap' }); } // (being behind makes him sleepy)
}

function him(s, h) {
  const T = s.trick, pace = T.speed * (1 + s.lap * 0.12) * (1 - s.soft * 0.18);
  s.nap = Math.max(0, s.nap - h); if (s.nap) return;
  if (T.wig) { if (s.blind > 0) s.blind -= h; else if ((s.blindIn -= h) <= 0) { s.blind = 1.7; s.blindIn = 4.5; s.events.push({ type: 'wig' }); } }
  s.his.forEach((q, i) => {
    const mine = T.two ? [[0, W / 2], [W / 2, W]][i] : [0, W];
    const b = s.balls.filter((o) => o.vy < 0 && !o.held && o.x >= mine[0] && o.x <= mine[1]).sort((a, c) => a.y - c.y)[0];
    const to = s.blind > 0 ? W / 2 + Math.sin(s.t * 3) * 90 : b ? b.x : q.home, d = to - q.x;
    q.x = clamp(q.x + clamp(d, -pace * h, pace * h), mine[0] + q.wide / 2, mine[1] - q.wide / 2);
  });
}

/** An ant comes in from the side with a candy, and puts it in the first gap it was sent to. */
function ants(s, h) {
  if ((s.antIn -= h) <= 0 && s.ants.length < 2) {
    s.antIn = 4.5; const low = s.rand() < 0.5, dir = s.rand() < 0.5 ? 1 : -1, rows = s.trick.wall.length, gaps = s.bricks.filter((q) => q.kind !== '.' && q.hits <= 0), gap = gaps[Math.floor(s.rand() * gaps.length)] ?? null;
    s.ants.push({ x: dir > 0 ? -12 : W + 12, y: low ? TOP + rows * (BH + 3) + 12 : TOP - 14, dir, gap, candy: Boolean(gap), dizzy: 0, gait: 0 });
  }
  s.ants = s.ants.filter((a) => {
    if (a.dizzy > 0) { a.dizzy -= h; return true; }
    a.x += a.dir * 30 * h; a.gait += h * 10;
    if (a.candy && Math.abs(a.x - (a.gap.c + 0.5) * BW) < 1.5) { a.candy = false; if (a.gap.hits <= 0) { a.gap.hits = 1; if (s.rand() < 0.35) a.gap.kind = '?'; s.events.push({ type: 'built' }); } }
    return a.x > -14 && a.x < W + 14;
  });
}
function bubbles(s, h) {
  if (!s.trick.bubbles) return;
  if ((s.bubbleIn -= h) <= 0 && s.bubbles.length < 4) { s.bubbleIn = 2.6; s.bubbles.push({ x: s.his[0].x, y: HIM + 16, r: 9 + s.rand() * 6, n: s.rand() * 9 }); s.events.push({ type: 'blow' }); }
  s.bubbles = s.bubbles.filter((o) => { o.y += 24 * h; o.x = clamp(o.x + Math.sin(s.t * 2 + o.n) * 22 * h, o.r, W - o.r); return !o.pop && o.y < YOU - 30; });
}
