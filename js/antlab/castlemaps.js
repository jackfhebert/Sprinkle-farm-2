// The 28 levels of the Dragon Castles (pure, no DOM): four in each of seven castles. Each is a row of bits (SPECS), and every bit is
// a little idea: a gap, some blocks, a jelly to bounce on. They're put together from a number (castleseeds.js), so they're the same
// every time, and a robot's been to the end of them all with no hat on (test/castlerobot.js).
import { CASTLE_SEEDS } from './castleseeds.js';

export const PER = 4;
// say: what it says when you start. look: how castleart.js draws it. foe: who's about. baby: what the baby dragon there's called.
export const CASTLES = Object.freeze([
  { name: 'Crumpet Keep', look: 'keep', icon: '🧈', baby: 'Toastie', boss: 'Sir Butterknife', names: ['Over the Hills', 'The Butter Towers', 'Through the Window', 'Sir Butterknife\'s Kitchen'], starts: ['Hold on tight! Up and down to fly, and PUFF at the sugar walls 🐉', 'Cannons! They only fire custard. Dodge it! 🍮', 'The window\'s too small for a dragon...', 'I can smell crumpets. And a baby dragon!'] },
  { name: 'Jelly Castle', look: 'jelly', icon: '🍮', baby: 'Wobbles', boss: 'Lady Blancmange', names: ['The Wobbly Walls', 'The Lemon Gatehouse', 'The Jelly Cellars', 'Lady Blancmange\'s Tea Room'], starts: ['The whole castle wobbles! Mind the weathercocks 🐓', 'Fly in close, and then hop off!', 'It\'s ALL jelly in here. BOING! Find the key 🗝️', 'Wobble, wobble. Somebody big is having tea'] },
  { name: 'The Gingerbread Fort', look: 'ginger', icon: '🍪', baby: 'Snap', boss: 'General Ginger', names: ['The Icing Ramparts', 'Crumb Bridge', 'The Cookie Cellars', 'The Biscuit Tower'], starts: ['Puff a way in, and then it\'s up to you!', 'Those cookies CRUMBLE. Don\'t stop! 🍪', 'There\'s a key in here somewhere 🗝️', 'Up, up, up! All the way to the top of the tower'] },
  { name: 'Castle Upside-Down', look: 'upside', icon: '🙃', baby: 'Flip', boss: 'Baron Topsy', names: ['The Wrong Way Up', 'Mind Your Head', 'The Ceiling Garden', 'Baron Topsy\'s Turvy Hall'], starts: ['Which way is up? Try the arrow pads 🙃', 'Up is down! Walk on the ceiling', 'The key\'s on the floor. Or is that the ceiling? 🗝️', 'Baron Topsy never knows which way is up'] },
  { name: 'The Clockwork Castle', look: 'clock', icon: '⚙️', baby: 'Ticky', boss: 'The Tin Duke', names: ['The Brass Gates', 'All the Cogs', 'Lights Out', 'The Clock Tower'], starts: ['Tick, tock! Jump on the platforms as they come by ⚙️', 'Ride the cogs round and round', 'The lamps are off. Find the key in the dark 🗝️', 'To the top of the clock, before tea!'] },
  { name: 'The Ice Cream Palace', look: 'ice', icon: '🍦', baby: 'Brr', boss: 'The Duchess of Sorbet', names: ['The Frosty Gate', 'The Long Slide', 'The Freezer', 'The Tallest Cone'], starts: ['Brrr! It\'s slippery. Jump early! 🍦', 'Wheee! Snowballs are coming the other way', 'Somebody\'s left the key in the freezer 🗝️', 'Right up to the cherry on the top 🍒'] },
  { name: 'The King\'s Castle', look: 'king', icon: '👑', baby: 'Ember', boss: 'King Crumpet the Cold', names: ['The Last Bridge', 'The Great Hall', 'The King\'s Cupboard', 'King Crumpet the Cold'], starts: ['The last castle! Show them everything you know 🐉', 'All of it at once: jelly, cogs, cookies and ice!', 'The last key of all 🗝️', 'Up the tower! The last baby dragon is at the top'] },
]);
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const ROWS = 16, BASE = 13;
/** Something to build a level in, left to right. f: the row the floor's on just now. */
function builder(seed, castle, n) {
  const rand = rng(seed), cells = new Map(), b = {
    x: 0, f: BASE, top: 0, castle, hard: castle + n * 0.5, rand, sweets: [], spots: [], flags: [], foes: [], cannons: [], movers: [], pads: [], zones: [], key: null, boss: null, end: null,
    num: (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)), pick: (l) => l[Math.floor(rand() * l.length)],
    set(c, r, q) { cells.set(`${c},${r}`, q); }, box(c, r, w, h, q) { for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) b.set(c + i, r + k, q); },
    /** That much floor, and move along. */
    ground(w, q = '#') { const x = b.x; b.box(x, b.f, w, 1, q); b.box(x, b.f + 1, w, ROWS - b.f - 1, '#'); b.x += w; return x; },
    gap(w) { const x = b.x; b.x += w; return x; },
    arc(x, w, up) { const n = Math.max(3, Math.round(w / 1.3)); for (let i = 0; i < n; i++) { const k = i / (n - 1); b.sweets.push([x + k * w, b.f - 1 - Math.sin(k * Math.PI) * up]); } }, line(x, n, y) { for (let i = 0; i < n; i++) b.sweets.push([x + i + 0.5, y]); },
    foe(x, y = b.f) { b.foes.push({ kind: castle > 1 && rand() < 0.35 ? 'hopper' : 'knight', x: x + 0.5, y, dir: rand() < 0.5 ? 1 : -1 }); }, flag(x = b.x + 1, y = b.f) { b.flags.push([x + 0.5, y]); },
    done(more) { const cols = Math.max(...[...cells.keys()].map((k) => +k.split(',')[0])) + 1, rows = b.rows ?? ROWS, tiles = Array(cols * rows).fill(' '); for (const [k, q] of cells) { const [c, r] = k.split(',').map(Number); if (c >= 0 && r >= 0 && r < rows) tiles[r * cols + c] = q; } return { cols, rows, tiles, ...more }; },
  };
  return b;
}

// ---- On foot: each one starts and ends on solid floor ------------------------------------------------------------------------------
const FEET = {
  walk(b) { const w = b.num(11, 15), x = b.ground(w); b.arc(x + 3, 5, 2.2); b.foe(x + b.num(6, w - 3)); if (b.hard > 3) b.foe(x + w - 2); },
  gap(b) { b.ground(4); const w = b.num(3, b.hard > 4 ? 5 : 4), x = b.gap(w); b.arc(x - 0.5, w + 1, 3.2); b.ground(4); if (b.rand() < 0.5) { const q = b.gap(3); b.arc(q - 0.5, 4, 3); b.ground(4); } },
  boxes(b) { const x = b.ground(16), y = b.f - 4, row = b.pick(['B?BPB', '?BPB?', 'BP?BB']); [...row].forEach((q, i) => b.set(x + 5 + i, y, q)); b.box(x + 2, b.f - 2, 2, 2, '#'); b.spots.push([x + 7.5, y - 0.7]); b.foe(x + 12); b.line(x + 5, 5, y - 3.2); },
  steps(b) { const up = b.f > 10 || (b.f > 8 && b.rand() < 0.4), n = up ? b.num(2, 3) : Math.min(3, BASE - b.f); b.ground(3); for (let i = 0; i < n; i++) { b.f += up ? -1 : 1; const x = b.ground(3); b.sweets.push([x + 1.5, b.f - 1]); } const x = b.ground(6); b.foe(x + 3); },
  posts(b) { const x = b.ground(18); b.box(x + 4, b.f - 2, 2, 2, '#'); b.box(x + 11, b.f - 3, 2, 3, '#'); b.foe(x + 8); b.arc(x + 5, 6.5, 4.4); b.spots.push([x + 12, b.f - 6.2]); if (b.hard > 3) b.foe(x + 15); },
  shelves(b) { const x = b.ground(16); b.box(x + 2, b.f - 3, 4, 1, '='); b.box(x + 7, b.f - 6, 4, 1, '='); b.box(x + 12, b.f - 3, 3, 1, '='); b.line(x + 2, 4, b.f - 3.8); b.spots.push([x + 9, b.f - 6.8]); b.foe(x + 9); b.foe(x + 4, b.f - 3); },
  islands(b) { b.ground(3); for (let i = 0; i < b.num(2, 3); i++) { const q = b.gap(3); b.arc(q - 0.3, 3.6, 3); const x = b.x, y = b.f - b.num(0, 1); b.box(x, y, 3, 1, '#'); b.box(x + 1, y + 1, 1, 1, '#'); b.x += 3; if (i === 1) b.spots.push([x + 1.5, y - 4.4]); } b.gap(3); b.ground(4); },
  cannon(b) { const x = b.ground(17); b.box(x + 14, b.f - 2, 2, 2, '#'); b.cannons.push({ x: x + 14, y: b.f - 0.1, dir: -1, every: 3.6 - b.castle * 0.15 }); b.box(x + 5, b.f - 3, 3, 1, '='); b.line(x + 5, 3, b.f - 3.8); b.set(x + 10, b.f - 4, 'P'); b.spots.push([x + 15, b.f - 5.6]); },
  hidden(b) { const x = b.ground(15); b.box(x + 4, b.f - 5, 8, 1, '#'); b.box(x + 4, b.f - 8, 1, 3, '#'); b.box(x + 11, b.f - 8, 1, 3, 'B'); b.set(x + 2, b.f - 2, '='); b.set(x + 1, b.f - 2, '='); b.box(x + 13, b.f - 3, 2, 1, '='); b.set(x + 7, b.f - 5, 'B'); b.set(x + 8, b.f - 5, 'B'); b.spots.push([x + 6, b.f - 5.8]); b.foe(x + 8); b.line(x + 5, 6, b.f - 1); },
  // Jelly: BOING over a big wall, or from blob to blob.
  jelly(b) { b.ground(5); if (b.f > 11) { const x = b.ground(3, 'j'); b.sweets.push([x + 1.5, b.f - 3], [x + 1.5, b.f - 4.5], [x + 2.2, b.f - 6]); b.f -= 5; const q = b.ground(7); b.spots.push([q + 4, b.f - 3.4]); b.foe(q + 5); } else { const x = b.gap(3); b.arc(x, 3, 3); b.f = BASE; b.ground(8); } },
  blobs(b) { b.ground(4); for (let i = 0; i < 3; i++) { b.gap(3); const x = b.x; b.box(x, b.f + 1, 2, 1, 'j'); b.box(x, b.f + 2, 2, ROWS - b.f - 2, '#'); b.x += 2; b.sweets.push([x + 1, b.f - 2], [x + 1, b.f - 3.5]); if (i === 1) b.spots.push([x + 1, b.f - 5.2]); } b.gap(3); b.ground(5); },
  // Cookies that crumble.
  crumbs(b) { b.ground(4); const w = b.num(8, 11), x = b.x; b.box(x, b.f, w, 1, 'x'); b.x += w; b.line(x + 1, w - 2, b.f - 0.8); b.spots.push([x + w / 2, b.f - 3.6]); b.ground(5); },
  hops(b) { b.ground(4); for (let i = 0; i < 3; i++) { b.gap(2); const x = b.x; b.box(x, b.f - (i % 2), 3, 1, 'x'); b.x += 3; b.sweets.push([x + 1.5, b.f - 2.5]); } b.gap(2); const x = b.ground(5); b.foe(x + 3); },
  // Up is down: on to the ceiling, over the hole, and back.
  ceiling(b) { const x = b.ground(6), w = b.num(11, 15), y = b.f - 7; b.pads.push([x + 3, b.f, -1]); b.gap(w); b.box(x - 3, y - 1, w + 15, 1, '#'); for (const d of [-3, w + 11]) b.box(x + d, y, 1, 2, '#'); /* (so he can't run off the end) */ const q = b.ground(6); b.pads.push([q + 2, y, 1]); b.line(x + 7, w - 3, y + 1); b.spots.push([x + 6 + w / 2, y + 3.6]); },
  flips(b) { const x = b.ground(6), y = b.f - 7; b.pads.push([x + 3, b.f, -1]); b.gap(7); b.box(x - 3, y - 1, 21, 1, '#'); for (const d of [-3, 17]) b.box(x + d, y, 1, 2, '#'); b.pads.push([x + 14, y, 1]); b.ground(5); b.foe(b.x - 2); b.line(x + 6, 6, y + 1); },
  // Cogs, belts, and things that go back and forth.
  ferry(b) { b.ground(4); const w = b.num(9, 12), x = b.gap(w); b.movers.push({ from: [x + 1.8, b.f], to: [x + w - 1.8, b.f], period: 5.5, wide: 3, look: 'plank' }); b.line(x + 2, w - 4, b.f - 1.2); b.spots.push([x + w / 2, b.f - 4.4]); b.ground(4); },
  lift(b) { b.ground(4); if (b.f > 11) { const x = b.gap(4); b.movers.push({ from: [x + 2, b.f], to: [x + 2, b.f - 5], period: 5, wide: 3, look: 'plank' }); b.f -= 4; b.ground(6); b.spots.push([x + 2, b.f - 4.3]); } else { b.gap(3); b.f = BASE; b.ground(6); } },
  cogs(b) { b.ground(4); const x = b.gap(13); for (let i = 0; i < 4; i++) b.movers.push({ ring: [x + 6.5, b.f - 1.2, 4.6, 2], period: 10, phase: i / 4, wide: 2.6, look: 'tooth' }); b.cog = true; b.spots.push([x + 6.5, b.f - 6]); b.arc(x + 2, 9, 4); b.ground(4); },
  belts(b) { b.ground(3); b.ground(6, '<'); b.gap(3); const x = b.ground(6, '>'); b.foe(x + 3); b.arc(x - 3.5, 4, 3.4); b.gap(3); b.ground(5); },
  // Slippery.
  slide(b) { b.ground(3); const x = b.ground(10, 'i'); b.line(x + 1, 8, b.f - 0.8); b.gap(3); const q = b.ground(8, 'i'); b.foe(q + 5); b.spots.push([x + 11.5, b.f - 4.2]); b.ground(3); },
  snow(b) { b.ground(3); const x = b.ground(14, 'i'); b.box(x + 14, b.f - 2, 2, 2, '#'); b.cannons.push({ x: x + 14, y: b.f - 0.1, dir: -1, every: 3.2, snow: true }); b.box(x + 6, b.f - 3, 3, 1, '='); b.spots.push([x + 7.5, b.f - 6.4]); b.line(x + 6, 3, b.f - 3.8); b.ground(4); },
  rest(b) { const x = b.ground(6); b.flag(x + 2); b.sweets.push([x + 4, b.f - 1]); },
  hat(b) { const x = b.ground(9); b.set(x + 4, b.f - 4, 'P'); b.set(x + 5, b.f - 4, '?'); },
  key(b) { const x = b.ground(18), y = b.f; b.box(x + 2, y - 3, 3, 1, '='); b.box(x + 6, y - 6, 3, 1, '='); b.box(x + 11, y - 6, 4, 1, '#'); b.key = [x + 13.5, y - 6.8]; b.foe(x + 12, y - 6); b.foe(x + 9); b.line(x + 6, 3, y - 6.8); },
  door(b) { const x = b.ground(8); for (let r = 0; r < b.f; r++) b.set(x + 4, r, 'D'); },
  /** Whoever's guarding the tower. */
  arena(b) { b.ground(3); b.flag(b.x - 2); const x = b.ground(20); b.box(x + 4, b.f - 3, 3, 1, '='); b.box(x + 13, b.f - 3, 3, 1, '='); b.set(x + 9, b.f - 4, 'P'); b.boss = { x: x + 14, y: b.f, y0: b.f, x0: x + 2, x1: x + 18, hp: 3, throws: b.castle > 1 }; const g = b.x; for (let r = 0; r < b.f; r++) b.set(g, r, 'X'); b.ground(9); b.end = [g + 5.5, b.f]; b.baby = [g + 7, b.f]; },
  out(b) { const x = b.ground(9); b.end = [x + 5.2, b.f]; },
};
// ---- On the dragon ------------------------------------------------------------------------------------------------------------------
const wave = (b, x, w, y, up) => { for (let i = 0; i < w; i += 1.5) b.sweets.push([x + i, y + Math.sin(i * 0.6) * up]); };
/** A tower standing on the ground, this high, with somebody on top of it now and then. */
const spire = (b, x, w, high) => b.box(x, BASE + 1 - high, w, high, '#');
const WINGS = {
  sky(b) { const x = b.ground(14); wave(b, x + 1, 12, 7, 2.4); },
  spires(b) { const x = b.ground(20); spire(b, x + 4, 3, b.num(4, 6)); b.box(x + 11, 0, 3, b.num(4, 5), '#'); spire(b, x + 16, 2, b.num(6, 7)); wave(b, x + 3, 15, 5.5, 2); b.spots.push([x + 12.5, 11.4]); },
  sugar(b) { const x = b.ground(12); b.box(x + 5, 0, 2, BASE + 1, 'S'); b.line(x + 8, 3, 7); },
  cannons(b) { const x = b.ground(20); for (const d of [5, 13]) { spire(b, x + d, 3, 3); b.cannons.push({ x: x + d + 1, y: BASE - 2.2, dir: -1, every: 2.8 - b.castle * 0.1, lob: true }); } wave(b, x + 2, 16, 4.5, 1.2); b.spots.push([x + 10.5, 12]); },
  vanes(b) { const x = b.ground(18); for (const [d, y] of [[5, 6], [12, 8]]) { b.foes.push({ kind: 'vane', x: x + d + 0.5, y, far: 2.6, dir: -1 }); } spire(b, x + 8, 2, 4); b.spots.push([x + 15.5, 2]); wave(b, x + 2, 13, 7, 3); },
  tunnel(b) { const x = b.ground(18), y = b.num(5, 7); b.box(x + 3, 0, 12, y - 1, '#'); b.box(x + 3, y + 3, 12, BASE - y - 2, '#'); b.box(x + 8, y - 1, 2, 4, 'S'); b.line(x + 4, 4, y + 1); b.line(x + 11, 4, y + 1); },
  nook(b) { const x = b.ground(18); b.box(x + 4, 5, 10, 1, '#'); b.box(x + 13, 0, 1, 5, '#'); b.box(x + 4, 0, 1, 5, 'S'); b.spots.push([x + 11, 2.6]); b.line(x + 6, 3, 3); spire(b, x + 8, 3, 3); },
  /** A gate with a face, and it's had enough after eight puffs. */
  gate(b) { const x = b.ground(20); b.flag(x + 1, 7); b.box(x + 12, 0, 3, BASE + 1, 'X'); b.boss = { gate: true, x: x + 13.5, y: 7.5, hp: 8 }; b.cannons.push({ x: x + 11, y: 4, dir: -1, every: 3 }, { x: x + 11, y: 10.5, dir: -1, every: 3.7 }); b.end = [x + 17, 7]; },
};
/** Hop off! A wall too thick for a dragon, with a window in it. */
function hopOff(b) { const x = b.ground(8); b.f = BASE; b.box(x, BASE, 8, 1, '#'); b.box(x + 3, 0, 2, 6, '#'); b.flags.push([x + 5.5, BASE]); b.zones.push({ x: x + 3.4, to: 'run', flag: b.flags.length - 1 }); }

/** A tower, from the bottom to the top: shelves to and fro, a landing with a flag now and then, and somebody big on the roof. */
function tower(b, high) {
  const wide = 22, rows = high + 4, floor = high + 1; b.rows = rows; b.box(0, 0, 1, rows, '#'); b.box(wide, 9, 1, rows - 9, '#'); b.box(0, floor, wide + 1, 3, '#'); b.flags.push([3.5, floor]);
  let y = floor, x = 5, way = 1, n = 0; const kinds = { 2: ['=', 'x'], 4: ['=', 'm', 'm'], 5: ['=', 'i'], 6: ['=', 'x', 'm', 'i', 'j'] }[b.castle] ?? ['='];
  while (y > 16) {
    y -= 3; n++;
    if (n % 5 === 0) { const open = way > 0 ? 1 : wide - 5; b.box(1, y, wide - 1, 1, '='); b.flags.push([way > 0 ? 17.5 : 4.5, y]); b.foe(11, y); b.set(11, y - 4, 'P'); x = open + 5; continue; }
    let w = b.num(3, 5), nx = x + way * b.num(3, 5); if (nx < 2 || nx + w > wide - 1) { way *= -1; nx = x + way * 4; } nx = Math.max(2, Math.min(wide - 1 - w, nx)); x = nx;
    const q = b.pick(kinds);
    if (q === 'm') b.movers.push({ from: [Math.max(3, x - 1), y], to: [Math.min(wide - 2, x + 5), y], period: 5, wide: 3, look: 'plank' }); else if (q === 'j') { b.box(x, y, w, 1, '='); b.set(x + w - 1, y, 'j'); } else { b.box(x, y, w, 1, q); if (w > 4 && n % 3 === 0) b.foe(x + 2, y); }
    b.sweets.push([x + w / 2, y - 0.8]); if (n % 4 === 2) b.spots.push([way > 0 ? 2.2 : wide - 1.5, y - 1.4]);
  }
  // The roof: a flat bit, and the way out to the right.
  b.f = y - 3; b.box(1, b.f, wide - 1, 1, '='); b.flags.push([3.5, b.f]); b.x = wide; b.boss = { x: 15, y: b.f, y0: b.f, x0: 2.5, x1: wide - 2, hp: 3, throws: true, king: b.castle === 6 }; b.set(11, b.f - 4, 'P');
  for (let r = 0; r < b.f; r++) b.set(wide, r, 'X'); b.box(wide, b.f, 9, 2, '#'); b.baby = [wide + 7, b.f]; b.end = [wide + 5.5, b.f]; b.x = wide + 9;
}

const F = (...list) => list.map((k) => [WINGS, k]), R = (...list) => list.map((k) => [FEET, k]), HOP = [[null, 'hop']];
const OWN = [['walk', 'steps'], ['jelly', 'blobs'], ['crumbs', 'hops'], ['ceiling', 'flips'], ['ferry', 'cogs'], ['slide', 'snow'], null];
/** What's in each level, in order. */
const SPECS = [
  [...F('sky', 'sugar', 'spires', 'nook', 'sugar', 'spires', 'sky', 'nook', 'gate')],
  [...F('sky', 'cannons', 'sugar', 'nook', 'cannons', 'tunnel', 'spires', 'cannons', 'gate')],
  [...F('spires', 'sugar', 'nook', 'cannons', 'sugar'), ...HOP, ...R('walk', 'boxes', 'gap', 'rest', 'steps', 'shelves', 'out')],
  [...F('tunnel', 'cannons', 'nook'), ...HOP, ...R('gap', 'boxes', 'posts', 'rest', 'islands', 'shelves', 'arena')],
  [...F('sky', 'vanes', 'sugar', 'vanes', 'tunnel', 'nook', 'vanes', 'cannons', 'gate')],
  [...F('vanes', 'tunnel', 'cannons'), ...HOP, ...R('jelly', 'boxes', 'gap', 'rest', 'blobs', 'posts', 'out')],
  [...R('hat', 'walk', 'jelly', 'boxes', 'blobs', 'rest', 'key', 'gap', 'hidden', 'door', 'rest', 'blobs', 'shelves', 'out')],
  [...F('vanes', 'nook'), ...HOP, ...R('blobs', 'posts', 'jelly', 'boxes', 'rest', 'islands', 'arena')],
  [...F('spires', 'cannons', 'nook', 'sugar'), ...HOP, ...R('crumbs', 'boxes', 'posts', 'rest', 'hops', 'shelves', 'out')],
  [...R('hat', 'crumbs', 'cannon', 'hops', 'boxes', 'rest', 'islands', 'crumbs', 'hidden', 'rest', 'hops', 'posts', 'crumbs', 'out')],
  [...R('hat', 'steps', 'crumbs', 'shelves', 'rest', 'key', 'hops', 'cannon', 'door', 'rest', 'crumbs', 'boxes', 'gap', 'out')], 62,
  [...F('vanes', 'tunnel', 'nook'), ...HOP, ...R('flips', 'boxes', 'ceiling', 'rest', 'posts', 'flips', 'out')],
  [...R('hat', 'ceiling', 'cannon', 'flips', 'boxes', 'rest', 'ceiling', 'islands', 'hidden', 'rest', 'flips', 'flips', 'shelves', 'out')],
  [...R('hat', 'gap', 'flips', 'hidden', 'rest', 'key', 'ceiling', 'posts', 'door', 'rest', 'flips', 'cannon', 'ceiling', 'out')],
  [...R('hat', 'flips', 'boxes', 'ceiling', 'rest', 'cannon', 'flips', 'shelves', 'ceiling', 'arena')],
  [...F('cannons', 'vanes', 'nook'), ...HOP, ...R('ferry', 'boxes', 'belts', 'rest', 'lift', 'cannon', 'ferry', 'out')],
  [...R('hat', 'cogs', 'boxes', 'belts', 'lift', 'rest', 'ferry', 'posts', 'cogs', 'rest', 'belts', 'hidden', 'ferry', 'out')],
  [...R('hat', 'belts', 'shelves', 'ferry', 'rest', 'key', 'lift', 'boxes', 'door', 'rest', 'cogs', 'gap', 'belts', 'out')], 74,
  [...F('tunnel', 'vanes', 'cannons'), ...HOP, ...R('slide', 'boxes', 'snow', 'rest', 'gap', 'slide', 'out')],
  [...R('hat', 'slide', 'snow', 'boxes', 'slide', 'rest', 'islands', 'snow', 'hidden', 'rest', 'slide', 'posts', 'snow', 'out')],
  [...R('hat', 'snow', 'steps', 'shelves', 'rest', 'key', 'slide', 'cannon', 'door', 'rest', 'snow', 'boxes', 'slide', 'out')], 74,
  [...R('hat', 'ferry', 'cannon', 'crumbs', 'boxes', 'rest', 'jelly', 'posts', 'slide', 'rest', 'flips', 'islands', 'cogs', 'out')],
  [...R('hat', 'ceiling', 'boxes', 'blobs', 'snow', 'rest', 'cogs', 'hidden', 'hops', 'rest', 'belts', 'cannon', 'ceiling', 'crumbs', 'out')],
  [...R('hat', 'lift', 'shelves', 'blobs', 'rest', 'key', 'crumbs', 'cannon', 'flips', 'door', 'rest', 'cogs', 'slide', 'posts', 'out')], 86,
];
export const LEVELS = SPECS.length;

export function makeCastle(which, seed) {
  const castle = Math.floor(which / PER), n = which % PER, C = CASTLES[castle], b = builder(seed, castle, n), spec = SPECS[which], tall = typeof spec === 'number';
  let fly = false;
  if (tall) tower(b, spec); else {
    fly = spec[0][0] === WINGS; if (fly) { b.f = BASE + 1; b.ground(6); b.flags.push([3, 7]); } else { const x = b.ground(6); b.flags.push([x + 2.5, b.f]); }
    for (const [set, k] of spec) if (set) { if (set === WINGS) b.f = BASE + 1; set[k](b); } else hopOff(b);
  }
  // The very last one: on with the big dragon, and out over the whole kingdom.
  if (which === LEVELS - 1) {
    const x0 = b.x, y = b.f; b.zones.push({ x: b.baby[0] - 1.4, to: 'fly', y: y + 2, flag: b.flags.length }); b.flags.push([x0 + 1, 7]); b.sky = 15; b.box(b.baby[0] + 1, 0, 1, 4, ' ');
    b.f = BASE + 1; for (const k of ['sky', 'sugar', 'spires', 'sugar', 'vanes', 'sky']) WINGS[k](b); b.end = [b.x - 5, 7]; b.ground(3); b.finale = true;
  }
  if (b.spots.length < 3) return null;
  // Three golden crumpets, spread out along the way.
  const spots = tall ? b.spots.sort((p, q) => q[1] - p[1]) : b.spots, take = [0.15, 0.5, 0.88].map((k) => spots[Math.min(spots.length - 1, Math.floor(k * spots.length))]); if (new Set(take).size < 3) return null;
  return b.done({ name: C.names[n], look: C.look, castle, n, start: [...b.flags[0]], say: C.starts[n], fly, tall, inside: n > 1 && !tall, dark: which === 18, crumpets: take, sweets: b.sweets, flags: b.flags, foes: b.foes, cannons: b.cannons, movers: b.movers, pads: b.pads, zones: b.zones, key: b.key, boss: b.boss, end: b.end, baby: b.baby ?? null, finale: Boolean(b.finale), ...(b.sky && { sky: b.sky }) });
}
export const CASTLE_MAPS = CASTLE_SEEDS.map((seed, n) => makeCastle(n, seed));
