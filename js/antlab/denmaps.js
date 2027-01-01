// The Deep Down: 36 more sneaking levels (pure, no DOM), six in each of its lands (deep.js). Like the Emperor's 500, each is
// made from its number, so it's the same every time.
//
// A den is two to four floors, one under the other. Each floor is a row of halls with narrow necks between them; ropes go
// down from floor to floor, and a locked door is always somewhere between where you come in and where you go on, with its key
// left somewhere you can get to first. DEN_SEEDS are ones a robot's been all the way round (every candy, key and sugar cube,
// and never stuck: test/antdens.test.js looks at them again).
import { DEN_SEEDS, GIANT_SEED, HOT_SEEDS, SHOW_SEEDS } from './denseeds.js';
import { HOT, SHOWS_OF } from './showmaps.js';
import { warmUp } from './warmup.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** The six kinds of den (nestden.js draws them), and what each one's levels are called. */
export const DENS_OF = Object.freeze([
  { look: 'garden', names: ['The Root Cellar', 'Worm\'s Back Door', 'The Potato Rooms', 'Under the Carrots', 'The Seed Library', 'The Old Tree\'s Toes'], rooms: ['The Root Hall', 'Turnip Corner', 'The Seed Store', 'Worm Alley', 'The Compost Cafe', 'Dandelion Den', 'Pea Pod Beds', 'The Muddy Step', 'Acorn Attic', 'Clover Court', 'Beetle Bend', 'The Watering Hole'] },
  { look: 'crystal', names: ['The Gem Drawer', 'Twinkle Tunnels', 'The Rock Candy Cave', 'Ruby Rooms', 'The Whispering Crystals', 'The Diamond Pantry'], rooms: ['Twinkle Hall', 'The Ruby Step', 'Sapphire Street', 'The Polishing Room', 'Glitter Gap', 'Emerald End', 'The Shiny Shelf', 'Opal Corner', 'The Echo Room', 'Sparkle Store', 'Amber Alley', 'The Lost Lamp'] },
  { look: 'frost', names: ['The Ice Cream Cellar', 'Mitten Tunnels', 'The Frozen Larder', 'Snowball Storage', 'The Penguin\'s Basement', 'The Big Freezer'], rooms: ['The Cold Hall', 'Icicle Alley', 'The Mitten Rack', 'Sorbet Store', 'Shiver Corner', 'The Sledge Shed', 'Cocoa Corner', 'The Frosty Step', 'Snowflake Suite', 'The Ice Box', 'Scarf Street', 'The Warm Spot'] },
  { look: 'cogs', names: ['The Tick-Tock Tunnels', 'The Spare Parts Room', 'Under the Clock', 'The Wind-Up Works', 'The Rattling Rooms', 'The Biggest Cog'], rooms: ['The Cog Hall', 'Spring Corner', 'The Tool Rack', 'Rattle Row', 'The Oil Can Cafe', 'Tick Alley', 'Tock Alley', 'The Button Box', 'Spanner Street', 'The Boiler', 'The Lost Screw', 'Whirr Room'] },
  { look: 'moon', names: ['The Dream Burrow', 'Pillow Tunnels', 'The Night Light', 'The Moon\'s Cellar', 'Forty Winks', 'The Land of Nod'], rooms: ['The Hush Hall', 'Pillow Place', 'Teddy Corner', 'Slipper Street', 'The Star Shelf', 'Lullaby Lane', 'The Yawning Gap', 'Blanket Bay', 'Cocoa Kitchen', 'Moonbeam Room', 'The Snore Store', 'Tiptoe Turn'] },
  { look: 'royal', names: ['The Crown Cupboard', 'Emperor\'s Back Stairs', 'The Robe Room', 'The Silver Spoon', 'The Secret Banquet', 'The Emperor\'s Bedroom'], rooms: ['The Grand Hall', 'Crown Corner', 'The Red Carpet', 'Portrait Row', 'The Tea Room', 'Trumpet Turn', 'The Robe Rack', 'Candle Court', 'The Gold Step', 'Velvet Alley', 'The Wig Room', 'The Cake Store'] },
]);
const STARTS = [
  'Down we go! Find all 10 candies, and the pink key 🗝️', 'The ants have been digging! Find all 10 candies 🍬', 'It\'s dark down here. Follow your glow-bugs 🫙', 'Pssst! There\'s an ant costume on a peg 🐜', 'Two doors, two keys and 10 candies 🗝️', 'Shhh! Somebody very big is asleep at the bottom 😴',
];
const SIGNS = ['MIND THE HEAD', 'KEEP LEFT', 'KEEP RIGHT', 'NO FARMERS', 'WIPE FEET', 'SHH', 'THIS WAY', 'THAT WAY', 'ANTS ONLY', 'CAKE LATER', 'NICE HAT', 'LOST A SOCK', 'WET FLOOR', 'HELLO', 'NO JUMPING', 'SNACKS'];

const SPACE = 11, MARGIN = 2;
/** Halls and necks across a floor, from x0 to x1: [{ x, w, h, neck }], hall first and hall last. */
function across(rand, x0, x1, big) {
  const wide = x1 - x0, out = [], n = Math.max(2, Math.round(wide / 18)), gaps = Array.from({ length: n - 1 }, () => 3 + Math.floor(rand() * 3)), room = wide - gaps.reduce((a, b) => a + b, 0);
  const share = Array.from({ length: n }, (_, i) => (i === big ? 2.4 : 0.8 + rand() * 0.6)), all = share.reduce((a, b) => a + b, 0);
  let x = x0;
  for (let i = 0; i < n; i++) {
    const w = i === n - 1 ? x1 - x : Math.round((room * share[i]) / all);
    out.push({ x, w, h: i === big ? 8 : 5 + Math.floor(rand() * 4), hall: true }); x += w;
    if (i < n - 1) { out.push({ x, w: gaps[i], h: 3, neck: true }); x += gaps[i]; }
  }
  return out;
}

/** Make a den. kind: 0 to 5, what's special about it (STARTS). */
export function makeDen(land, kind, seed) {
  const rand = rng(seed), P = DENS_OF[land] ?? SHOWS_OF[land - 6], hard = P.act ? 1 : land, // (act: one of the later places, with something to ride on in it: showmaps.js)
    pick = (list) => list[Math.floor(rand() * list.length)], num = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const floors = P.floors ?? (kind === 0 ? 2 : kind === 4 && hard > 2 ? 4 : 3), cols = P.cols ?? 50 + num(0, 8) + (kind === 5 ? 10 : 0) + hard + (P.act ? 8 : 0), queen = kind === 5, flip = rand() < 0.5;
  const names = [...P.rooms]; for (let i = names.length - 1; i > 0; i--) { const j = num(0, i); [names[i], names[j]] = [names[j], names[i]]; }
  const m = { name: P.names[kind], look: P.look, den: true, start: P.starts?.[kind] ?? STARTS[kind], cols, rows: 9 + SPACE * (floors - 1) + 3, rooms: [], ropes: [], shelves: [], crumbly: [], crackers: [], mushrooms: [], lanterns: [], doors: [], vents: [], candies: [], keys: [], cubes: [], folk: [], secrets: [], signs: [], ...structuredClone(P.extra ?? {}) }; // (a copy: every level has its own rides)
  if (kind === 2) m.dark = true;
  if (kind === 3) { m.pegs = []; m.gates = []; }
  const secretOn = num(0, floors - 1), secretEnd = rand() < 0.5 ? 0 : 1, F = [];
  for (let f = 0; f < floors; f++) {
    const x0 = MARGIN + (f === secretOn && secretEnd === 0 ? 8 : 0), x1 = cols - MARGIN - (f === secretOn && secretEnd === 1 ? 8 : 0), last = f === floors - 1, spans = across(rand, x0, x1, queen && last ? 1 : P.act && (f < 2 || P.floors) ? 0 : -1);
    F.push({ y: 9 + SPACE * f, halls: spans.filter((q) => q.hall), necks: spans.filter((q) => q.neck), x0, x1 });
  }
  // Where you come in on each floor, and where you go on.
  F.forEach((q, f) => { const n = q.halls.length; q.in = f ? F[f - 1].down : 0; q.busy = []; q.out = q.in; if (f === floors - 1) return; });
  const free = (q, x, room = 1) => q.busy.every((b) => Math.abs(b - x) > room), hallAt = (q, x) => q.halls.findIndex((h) => x > h.x && x < h.x + h.w - 1);
  let from = 0; // which hall you come in to
  F.forEach((q, f) => {
    q.in = from; const ends = q.halls.map((_, i) => i).filter((i) => Math.abs(i - from) >= Math.min(1, q.halls.length - 1)), far = ends.sort((a, b) => Math.abs(b - from) - Math.abs(a - from)); q.out = rand() < 0.7 ? far[0] : pick(far);
    if (f === floors - 1) { if (queen) q.out = far[0]; return; }
    // A rope down, through somewhere that's a hall on both floors.
    const h = q.halls[q.out], can = []; for (let x = h.x + 2; x < h.x + h.w - 2; x++) { const i = hallAt(F[f + 1], x); if (i >= 0 && x > F[f + 1].halls[i].x + 1 && x < F[f + 1].halls[i].x + F[f + 1].halls[i].w - 2) can.push(x); }
    if (!can.length) { m.bad = true; return; }
    const x = pick(can); m.ropes.push([x, q.y, q.y + SPACE]); q.busy.push(x); F[f + 1].busy.push(x); from = hallAt(F[f + 1], x); q.rope = x;
  });
  if (m.bad) return null;
  // The rooms.
  let name = 0;
  F.forEach((q) => { for (const h of q.halls) m.rooms.push([h.x, q.y - h.h, h.w, h.h, names[name++ % names.length]]); for (const k of q.necks) m.rooms.push([k.x, q.y - k.h, k.w, k.h, pick(['The Squeeze', 'A Quiet Way', 'The Little Hall', 'The Shortcut'])]); });
  // Locked doors: on the neck you can't do without, on the way through a floor.
  const colours = ['pink', 'blue'], need = [];
  F.forEach((q, f) => {
    if (q.in === q.out || !f || need.length >= (kind === 0 ? 1 : 2)) return;
    const step = Math.sign(q.out - q.in), way = []; for (let i = q.in; i !== q.out; i += step) way.push(step > 0 ? i : i - 1);
    const n = pick(way), k = q.necks[n]; k.door = true; need.push({ f, neck: n, step }); m.doors.push({ kind: colours[need.length - 1], x: k.x + Math.floor(k.w / 2), y: q.y - 3, high: 3 });
  });
  // Everywhere there is to put things, in the order you get there. (zone: how many doors you've been through.)
  const places = [];
  F.forEach((q, f) => q.halls.forEach((h, i) => {
    const door = need.findIndex((d) => d.f === f), before = need.filter((d) => d.f < f).length, past = door >= 0 && (need[door].step > 0 ? i > need[door].neck : i <= need[door].neck);
    places.push({ q, f, h, i, zone: before + (past ? 1 : 0), spots: [], order: f * 100 + Math.abs(i - q.in) });
  }));
  places.sort((a, b) => a.order - b.order);
  // Shelves: a step up, and another; now and then the first one crumbles, or a fizzy vent does the work.
  const chute = { q: F.at(-1), h: F.at(-1).halls[F.at(-1).out] }; m.chute = { x: queen ? (chute.q.out > chute.q.in ? chute.h.x + chute.h.w - 3 : chute.h.x + 2) : chute.h.x + Math.floor(chute.h.w / 2), y: chute.q.y }; chute.q.busy.push(m.chute.x);
  for (const p of places) {
    const { q, h } = p, isQueen = queen && p.f === floors - 1 && p.i === 1; let x = h.x + 1 + num(0, 1);
    p.queen = isQueen;
    if (P.act && (p.f < 2 || (P.floors && !isQueen && p.f < floors - 1)) && p.i === 0) { if (!P.act(m, p, rand)) return null; continue; }
    while (x + 3 <= h.x + h.w - 1) {
      const w = num(2, 3), clash = q.busy.some((b) => b >= x - 1 && b <= x + w);
      if (clash || (isQueen && x > h.x + h.w / 2 - 6 && x < h.x + h.w / 2 + 6)) { x += 1; continue; }
      const low = q.y - 2, tall = h.h >= 6 && x + w + 3 <= h.x + h.w - 1 && !q.busy.some((b) => b >= x + w - 1 && b <= x + w + 3);
      if (hard + kind > 2 && rand() < 0.2 && h.h > 4) m.crumbly.push([x, low, w]); else { m.shelves.push([x, low, w]); p.spots.push([x + w / 2, low, w]); }
      if (tall && rand() < 0.75) { m.shelves.push([x + w, q.y - 4, 3]); p.spots.unshift([x + w + 1.5, q.y - 4, 3]); x += 3; }
      x += w + num(3, 6);
    }
    if (h.h >= 7 && rand() < 0.4 && !isQueen) { const vx = num(h.x + 2, h.x + h.w - 3); if (free(q, vx, 1) && !m.shelves.some(([sx, sy, sw]) => sy < q.y && sy > q.y - 8 && vx >= sx - 1 && vx <= sx + sw)) { m.vents.push([vx, q.y, 5]); q.busy.push(vx); } }
  }
  // Lanterns: where you start, both sides of a door, and by the ropes.
  const start = F[0].halls[0], light = (x, q) => { if (!m.lanterns.some(([a, b]) => b === q.y && Math.abs(a - x) < 5)) m.lanterns.push([x, q.y]); };
  const beside = (q, x, h) => { for (const d of [2, -2, 3, -3, 4, -4]) if (x + d > h.x && x + d < h.x + h.w - 1 && free(q, x + d, 0)) return x + d; return x; };
  light(start.x + 1, F[0]);
  F.forEach((q, f) => {
    if (f) light(beside(q, F[f - 1].rope, q.halls[q.in]), q);
    for (const d of need.filter((o) => o.f === f)) { const a = q.halls[d.neck], b = q.halls[d.neck + 1]; light(a.x + a.w - 2, q); light(b.x + 1, q); }
  });
  // Keys, then candies: a key in a zone you can get to without it; candies spread over every hall there is.
  const spot = (p) => p.spots.shift() ?? [p.h.x + 1.5 + rand() * (p.h.w - 3), p.q.y];
  need.forEach((d, i) => { const can = places.filter((p) => p.zone === i && p !== places[0]), p = can.length ? pick(can.slice(-3)) : places[0], [x, y] = spot(p); m.keys.push([colours[i], Math.round(x * 2) / 2, y]); });
  for (let i = 0; m.candies.length < 10; i++) { const p = places[i % places.length], [x, y] = spot(p); if (m.candies.some(([a, b]) => b === y && Math.abs(a - x) < 2)) { if (i > 90) return null; continue; } m.candies.push([Math.round(x * 2) / 2, y]); }
  // Sugar, on the shelves that are left and along the floors.
  for (const p of places) { for (const [x, y, w] of p.spots.splice(0, 2)) m.cubes.push([Math.ceil(x - w / 2) + 0.5, y, w - 1]); const n = num(2, 4), x = num(p.h.x + 1, p.h.x + p.h.w - 1 - n); m.cubes.push([x + 0.5, p.q.y, n]); }
  // Mushrooms to hide behind, and who's about. (Nobody in the first hall, and nobody marching about right where you come in.)
  const easy = land === 0, folk = ['worker', 'worker', 'guard', 'sleeper'];
  for (const p of places) {
    const { q, h } = p, n = h.w > 13 ? 2 : 1;
    for (let i = 0; i < n; i++) { const x = Math.round(h.x + (h.w * (i + 0.6 + rand() * 0.3)) / (n + 0.4)); if (x < h.x + h.w - 1 && free(q, x, 0)) m.mushrooms.push([x, q.y]); }
    if (p === places[0] || (p.queen)) continue;
    const many = h.w > 14 && !easy ? 2 : 1;
    for (let i = 0; i < many; i++) {
      const lo = h.x + 1.5 + (i * h.w) / many, hi = h.x - 1.5 + ((i + 1) * h.w) / many, who = kind === 3 && rand() < 0.35 ? 'teacher' : pick(folk); if (hi - lo < 3) continue;
      if (who === 'sleeper') m.folk.push([who, Math.round((lo + hi) / 2), q.y]); else m.folk.push([who, Math.round((lo + hi) / 2), q.y, Math.round(lo * 2) / 2, Math.round(hi * 2) / 2, rand() < 0.5 ? 1 : -1]);
    }
  }
  if (queen) {
    const p = places.find((o) => o.queen), mid = Math.round(p.h.x + p.h.w / 2); if (!p) return null;
    m.queen = { x: mid, y: p.q.y, room: [p.h.x, p.q.y - p.h.h, p.h.w, p.h.h], ...(P.dragon && { dragon: true }) }; m.crackers.push([mid - 4, p.q.y, 8]); m.mushrooms = m.mushrooms.filter(([x, y]) => y !== p.q.y || Math.abs(x - mid) > 5); m.mushrooms.push([mid - 6, p.q.y], [mid + 6, p.q.y]);
  }
  // Only ants past here: a gate, with a costume hanging on a peg before it.
  if (kind === 3) {
    const q = F[1], g = q.necks.findIndex((k) => !k.door); if (g < 0) return null; const k = q.necks[g], side = q.in <= g ? 1 : -1, h = q.halls[side > 0 ? g : g + 1];
    m.gates.push({ x: k.x + 1, y: q.y - 3, high: 3, side }); for (const x of [h.x + 2, h.x + h.w - 3]) if (free(q, x, 0)) m.pegs.push([x, q.y]); if (!m.pegs.length) return null;
  }
  // A hidden room, with a lost baby ant in it.
  { const q = F[secretOn], y = q.y - 2, wall = secretEnd ? q.x1 : q.x0 - 1; m.secrets.push({ wall: [wall, y, 1, 2], room: secretEnd ? [wall + 1, y, 6, 2] : [wall - 6, y, 6, 2] }); m.baby = [secretEnd ? wall + 5 : wall - 4, q.y]; m.cubes.push([secretEnd ? wall + 1.5 : wall - 2.5, q.y, 2]); m.signs.push([secretEnd ? wall - 3.2 : wall + 4.2, q.y - 3.4, 'KNOCK KNOCK']); }
  for (const p of places.filter((_, i) => i % 3 === 1)) m.signs.push([p.h.x + p.h.w / 2, p.q.y - p.h.h + 1.2, pick(SIGNS)]);
  const out = flip ? turned(m) : m; if (P.heat) { out.hot = P.heat; warmUp(out, P.heat, rand); }
  return out;
}
/** The other way round, left to right. */
function turned(m) {
  const C = m.cols, box = ([x, y, w, ...r]) => [C - x - w, y, w, ...r], dot = ([x, ...r]) => [C - x, ...r], tile = ([x, ...r]) => [C - 1 - x, ...r];
  Object.assign(m, { rooms: m.rooms.map(box), shelves: m.shelves.map(box), crumbly: m.crumbly.map(box), crackers: m.crackers.map(box), ropes: m.ropes.map(tile), mushrooms: m.mushrooms.map(tile), lanterns: m.lanterns.map(tile), vents: m.vents.map(tile), candies: m.candies.map(dot), signs: m.signs.map(dot), cubes: m.cubes.map(([x, y, n]) => [C - x - (n - 1), y, n]), keys: m.keys.map(([k, x, y]) => [k, C - x, y]), baby: dot(m.baby) });
  if (m.movers) m.movers = m.movers.map((q) => ({ ...q, ...(q.swing && { swing: dot(q.swing) }), ...(q.ring && { ring: dot(q.ring) }), ...(q.from && { from: dot(q.from), to: dot(q.to) }) })); if (m.beetles) m.beetles = m.beetles.map(dot); if (m.pools) m.pools = m.pools.map(([x, y, w]) => [C - x - w, y, w]);
  for (const d of m.doors) d.x = C - 1 - d.x; m.chute.x = C - 1 - m.chute.x;
  m.folk = m.folk.map(([k, x, y, lo, hi, d]) => (lo == null ? [k, C - x, y] : [k, C - x, y, C - hi, C - lo, -d]));
  m.secrets = m.secrets.map(({ wall, room }) => ({ wall: box(wall), room: box(room) }));
  if (m.queen) { m.queen.x = C - m.queen.x; m.queen.room = box(m.queen.room); }
  if (m.pegs) m.pegs = m.pegs.map(tile); for (const g of m.gates ?? []) { g.x = C - 1 - g.x; g.side = -g.side; }
  return m;
}
export const DENS = DEN_SEEDS.map((seed, n) => makeDen(Math.floor(n / 6), n % 6, seed));
/** The later places' (showmaps.js), made the same way: null while there's no number for one. */
export const SHOWS = SHOW_SEEDS.map((seed, n) => makeDen(6 + Math.floor(n / 6), n % 6, seed));
/** And the biggest of all, right at the bottom: The Giant Burrow. */
export const GIANT = makeDen(10, 5, GIANT_SEED);
/** Under that, hotter and hotter. */
export const HOTS = HOT_SEEDS.map((seed, n) => makeDen(11 + n, HOT[n].kind, seed));
