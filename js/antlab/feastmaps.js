// The Forever Picnic's adventure levels, as maps (pure, no DOM), like nestmaps.js. They're the last four, and they use
// what every arc before them made. So a map here is written as parts, side by side: each has its own look and its own
// things, and `join` puts them together into one big map for the rules (nest.js). The drawing (nestscene.js) takes one
// part at a time, so the toys are drawn as toys and the clouds as clouds.
//
// What's only in these maps (all of it just for show, or for finding):
// feast: which one it is. deco: what's behind everything, when that isn't the part's own look.
// plain: [x, y]: something to bounce on that isn't woolly, so it won't make your hair stand up.
// cameos: [who, x, y, what they say, how big]: friends who've come to the picnic. They wave when you come by.
// peek: [x, y]: which bit of that arc's own walls shows behind a part.
// doors9: where the big doors between the parts are drawn, [x, floor].

/** For things the rules know by number: in another part, one of these is a very long way off. */
const FAR = -999;
export const ELSEWHERE = {
  movers: { from: [FAR, FAR], to: [FAR, FAR], period: 1, wide: 1 }, beetles: [FAR, FAR], rollers: { kind: 'none', every: 1, speed: 1, pts: [[FAR, FAR], [FAR - 1, FAR]] },
  slides: [[FAR, FAR], [FAR - 1, FAR]], tubes: [[FAR, FAR], [FAR - 1, FAR]], rods: [[FAR, FAR], [FAR - 1, FAR]], balls: { kind: 'none', x: FAR, y: FAR, to: FAR }, sails: [FAR, FAR, 1],
  secrets: { wall: [FAR, FAR, 1, 1], room: [FAR, FAR, 1, 1] }, prongs: [FAR, FAR, 1, 0], pipes: [FAR, FAR, 0, 0], hoops: [FAR, FAR, 0, 0],
};
const SECOND = new Set(['keys', 'dew']); // (these say what they are first, then where)
const PATHS = new Set(['tubes', 'slides', 'rods']);
const NEEDED = ['rooms', 'ropes', 'vents', 'movers', 'shelves', 'crackers', 'mushrooms', 'beetles', 'lanterns', 'doors', 'keys', 'secrets', 'signs', 'candies', 'cubes', 'folk', 'rollers', 'cameos', 'posts'];

const along = (at, dx) => [at[0] + dx, ...at.slice(1)];
/** One thing in a map, moved dx to the right. */
function moved(name, q, dx) {
  if (PATHS.has(name)) return q.map((at) => along(at, dx));
  if (SECOND.has(name)) return [q[0], q[1] + dx, ...q.slice(2)];
  if (name === 'folk' || name === 'cameos') return [q[0], q[1] + dx, q[2], ...(name === 'folk' && q.length > 3 ? [q[3] + dx, q[4] + dx, ...q.slice(5)] : q.slice(3))];
  if (Array.isArray(q)) return along(q, dx);
  const o = { ...q };
  for (const [k, v] of Object.entries(q)) {
    if (k === 'x' || (k === 'to' && typeof v === 'number')) o[k] = v + dx;
    else if (['from', 'to', 'ring', 'swing', 'tick', 'rise', 'a', 'b', 'wall', 'room', 'shelf', 'rope', 'block'].includes(k)) o[k] = along(v, dx);
    else if (k === 'pts' || k === 'stones') o[k] = v.map((at) => along(at, dx));
  }
  return o;
}
/** Lots of little maps, side by side, as one. Each part: { wide, look, flags: {...}, and its things, counted from its own left edge }. */
export function join(all, parts) {
  const map = { ...all, cols: 0, parts: [] }, mine = [];
  for (const name of NEEDED) map[name] = [];
  for (const { wide, look, flags = {}, chute, baby, peek, ...things } of parts) {
    const dx = map.cols, from = {};
    for (const [name, list] of Object.entries(things)) { map[name] ??= []; from[name] = [map[name].length, list.length]; map[name].push(...list.map((q) => moved(name, q, dx))); }
    if (baby) map.baby = along(baby, dx);
    if (chute) map.chute = { x: chute.x + dx, y: chute.y };
    Object.assign(map, flags); mine.push({ x0: dx, x1: dx + wide, look, flags, from, peek }); map.cols += wide;
  }
  Object.assign(map, all);
  // Each part as a map of its own, for drawing: only its things, but every number the same as in the big map.
  const flags = new Set(mine.flatMap((q) => Object.keys(q.flags)));
  map.parts = mine.map(({ x0, x1, look, flags: on, from, peek }) => {
    const view = { ...map, ...on, parts: null, look, deco: map.deco ?? look, x0, x1, left: x0, peek };
    for (const f of flags) if (!(f in on)) delete view[f];
    for (const name of Object.keys(map)) if (Array.isArray(map[name]) && !['rooms', 'lanterns', 'doors', 'keys', 'candies', 'cubes', 'folk', 'parts', 'doors9', 'shards'].includes(name)) {
      const [a, n] = from[name] ?? [0, 0]; if (!n && !NEEDED.includes(name)) delete view[name]; else view[name] = ELSEWHERE[name] ? map[name].map((q, i) => (i >= a && i < a + n ? q : ELSEWHERE[name])) : map[name].slice(a, a + n);
    }
    if (map.deco || !['ink', 'nap', 'air', 'drop'].some((f) => on[f])) { view.hills = view.posts; view.posts = []; } // (nobody else will draw them)
    return view;
  });
  map.parts[0].x0 = FAR; map.parts.at(-1).x1 = map.cols - FAR;
  return map;
}

// ---- The Lost Picnic Basket: over the hills in the sunshine, with everything you ever learned to use --------------------

const SKY = (wide) => [0, 2, wide, 22, 'The Meadow Hills'], CLOUD = { wet: true, air: true }, PAPER = { wet: true, ink: true }, TOY = { wet: true, toy: true }, DROP = { wet: true, drop: true }, SONG = { wet: true, music: true };
const BASKET = join({
  name: 'The Lost Picnic Basket', look: 'meadow', deco: 'meadow', feast: 'basket', wet: true, glider: true, rows: 28,
  start: 'The picnic basket rolled away over the hills! 🧺 No baddies today. Just you, and EVERY toy you ever used',
}, [
  { // sheep, and a woolly rod
    wide: 26, look: 'shearery', flags: CLOUD, rooms: [[1, 2, 25, 22, 'Sheep Hill']], posts: [[10, 21, 9, 3], [12, 18, 4, 3]],
    beetles: [[6.5, 24]], rods: [[[7.5, 17.4], [21.5, 9.5]]], shelves: [[22, 13, 3]],
    lanterns: [[3, 24]], mushrooms: [[8, 24]], signs: [[4, 20.4, 'PICNIC']],
    secrets: [{ wall: [18, 22, 1, 2], room: [14, 22, 4, 2] }], cameos: [['fox', 21.5, 24, 'Tee hee! It rolled THAT way'], ['cumulus', 17, 6.4, 'Lovely day for it, what?', 1]],
    candies: [[13.5, 18], [23.5, 13]], cubes: [[4, 24, 2], [11, 21, 1], [15, 24, 3], [16.5, 21, 2]],
  },
  { // a rainbow, out of a paint jar
    wide: 24, look: 'margin', flags: PAPER, rooms: [SKY(24)], posts: [[17, 21, 5, 3]],
    jars: [{ kind: 'cherry', x: 4.5, y: 24 }], plain: [[4.5, 24]], spans: [{ kind: 'cherry', shelf: [6, 21, 2] }, { kind: 'cherry', shelf: [8, 18, 3] }, { kind: 'cherry', shelf: [11, 15, 3] }, { kind: 'cherry', shelf: [14, 18, 3] }],
    lanterns: [[1, 24]], mushrooms: [[13, 24]], signs: [[9, 20.6, 'SPLOSH']], slick: [[7, 24, 5]],
    secrets: [{ wall: [17, 22, 1, 2], room: [18, 22, 3, 2] }], cameos: [['badger', 11, 24, 'Can I rub it out? No? Hee hee!'], ['raccoon', 19.5, 21, 'I didn\'t take it! ...This time']],
    candies: [[12.5, 15], [21, 21]], cubes: [[7, 24, 2], [9, 18, 1], [15, 18, 1], [18.5, 24, 2]],
  },
  { // up a toy castle: a lift, a card, a train, and somewhere soft to land
    wide: 26, look: 'yarn', flags: TOY, rooms: [SKY(26)], posts: [[8, 15, 8, 9]],
    movers: [{ lift: [15, 24], x: 6, wide: 2.6, look: 'button' }], cards: [{ kind: 'jack', x: 9, y: 15, w: 3 }], spans: [{ kind: 'jack', rope: [13, 9, 15] }, { kind: 'jack', shelf: [14, 9, 4] }],
    ropes: [[16, 15, 24]], wool: [[18, 24, 4]], belts: [[1, 24, 3, 1.4]], shelves: [], lanterns: [[2, 24]], mushrooms: [[23, 24]], signs: [[11, 11.6, 'BOING HERE']],
    secrets: [{ wall: [15, 21, 1, 3], room: [11, 21, 4, 3] }], cameos: [['architect', 14.4, 15, 'I built it out of biscuits!'], ['king', 22.5, 24, 'Coffee! Where have you BEEN all my life?']],
    candies: [[16.5, 9], [10, 15]], cubes: [[3.5, 24, 1], [12, 24, 3], [18, 24, 3], [15, 9, 1]],
  },
  { // tiny, and under the hill. Or over it, through the hoops
    wide: 26, look: 'lattice', flags: DROP, rooms: [SKY(26)], posts: [[6, 21, 11, 1], [21, 21, 4, 3]],
    dew: [['blue', 3, 24], ['pink', 19, 24]], bars: [[6, 22, 2], [16, 22, 2]], hoops: [[9, 18.4, 5, -16], [13.2, 14.2, 7, -17]], shelves: [[19, 11, 4]],
    lanterns: [[1, 24]], mushrooms: [[18, 24]], signs: [[4, 20, 'TINY DOOR']],
    secrets: [{ wall: [21, 22, 1, 2], room: [22, 22, 2, 2] }], cameos: [['dragon', 23, 21, 'Ah... ah... no, it\'s gone. Hee!'], ['tardi', 12.6, 21, 'We tunnelled here. By accident']],
    candies: [[11.5, 24], [21, 11]], cubes: [[8, 24, 3], [13, 24, 3], [8, 21, 1], [22, 24, 2]],
  },
  { // a kite throws you, and a balloon takes you up over the clouds
    wide: 28, look: 'galleon', flags: CLOUD, rooms: [SKY(28)], posts: [[9, 21, 7, 3]],
    sails: [[4, 24, 1]], movers: [{ from: [14.4, 20.9], drift: [0.55, -1], sink: 10.4, speed: 2.6, wide: 3, look: 'basket' }], shelves: [[22, 11, 4]], breezes: [[16, 12, 6, 12, 1.2]],
    lanterns: [[1, 24]], mushrooms: [[18, 24]], signs: [[10.4, 17.4, 'ALL ABOARD']],
    secrets: [{ wall: [15, 22, 1, 2], room: [11, 22, 4, 2] }], cameos: [['taffy', 20.5, 24, 'Arr! A picnic be the best treasure'], ['moflin', 24.8, 11, 'Bip! (We love it up here)']],
    candies: [[23.5, 11]], cubes: [[12, 24, 3], [10, 21, 2], [20, 24, 2], [25, 24, 2]],
  },
  { // and the last hill's a tune
    wide: 34, look: 'prongs', flags: SONG, rooms: [[0, 2, 33, 22, 'The Last Hill']], posts: [[21, 18, 8, 6]],
    prongs: [[3, 24, 1, 0], [12, 21, 1, 0.3]], shelves: [[12, 21, 3], [16, 14, 3]], ropes: [[20, 18, 24], [29, 18, 24]],
    lanterns: [[1, 24], [22, 18]], mushrooms: [[17, 24]], signs: [[24, 14.4, 'HOORAY']],
    secrets: [{ wall: [28, 21, 1, 3], room: [24, 21, 4, 3] }], baby: [25.5, 24], cameos: [['maestro', 8.6, 24, 'La, la! In your own time'], ['platypus', 24.4, 18, '...'], ['dino', 31, 24, 'RAAA— hee hee!']],
    candies: [[17.5, 14]], cubes: [[7, 24, 2], [13, 21, 1], [15, 24, 3], [26.5, 24, 1], [30, 24, 2]], chute: { x: 26, y: 18 },
  },
]);

// ---- Through All the Doors: one little room from every arc, with a big door between each and the next ---------------------

const ROOM = (name, more = []) => ({ wide: 18, rooms: [[1, 4, 16, 14, name], [17, 15, 2, 3, name], ...more] });
const DOORS = join({
  name: 'Through All the Doors', look: 'doors', feast: 'doors', wet: true, glider: true, rows: 22,
  start: 'Nine doors, nine places you\'ve been. 🚪 Do you remember them all? Off you go!',
  doors9: [18, 36, 54, 72, 90, 108, 126, 144],
}, [
  { ...ROOM('The Wax Kingdom'), look: 'post', flags: { wet: false, bees: true }, posts: [[8, 4, 3, 14]], tubes: [[[6, 18], [6, 20], [12.5, 20], [12.5, 18]]],
    shelves: [[4, 16, 3], [1, 14, 3], [4, 12, 3]], lanterns: [[2, 18]], mushrooms: [[15, 18]], signs: [[13.4, 13, 'HELLO AGAIN']], folk: [['worker', 14, 18, 12, 16, 1]],
    candies: [[5.5, 12]], cubes: [[4, 18, 1], [1, 14, 2], [13, 18, 2]] },
  { ...ROOM('The Moonlit Loft'), look: 'line', flags: { wet: false, night: true }, posts: [[9, 10, 2, 8]], movers: [{ from: [5, 17], to: [7.2, 10.4], wide: 2.4, period: 7, look: 'peg' }], ropes: [[11, 10, 18]],
    shelves: [[13, 13, 3]], lanterns: [[2, 18]], mushrooms: [[15, 18]], signs: [[14, 7, 'UP HIGH']], folk: [['worker', 14, 18, 12.5, 16, 1]],
    candies: [[14.5, 13]], cubes: [[6, 18, 2], [9.5, 10, 1], [13, 18, 1]] },
  { ...ROOM('Inside the Whale'), look: 'whale', flags: { wet: true }, posts: [[8, 11, 3, 7]], beetles: [[5, 18], [14.5, 18]], plain: [[5, 18], [14.5, 18]], slides: [[[11, 11], [12.4, 12], [14, 14], [15.4, 16.6], [16.2, 17.2]]],
    shelves: [[3, 7, 3]], lanterns: [[2, 18]], mushrooms: [[7, 18]], signs: [[13, 7, 'BURP']],
    candies: [[4.5, 7]], cubes: [[9, 11, 1], [12, 18, 2]] },
  { ...ROOM('The Wool Basket'), look: 'yarn', flags: { wet: true, toy: true }, rooms: [[1, 4, 16, 14, 'The Wool Basket'], [17, 9, 2, 3, 'The Wool Basket']], posts: [[5, 12, 5, 6], [14, 12, 3, 6]],
    movers: [{ lift: [12, 18], x: 3.6, wide: 2.4, look: 'button' }], balls: [{ kind: 'red', x: 7.4, y: 12, to: 10.4 }], spans: [{ kind: 'red', shelf: [11, 12, 3] }], ropes: [[10, 12, 18]],
    lanterns: [[1, 18]], signs: [[8, 8, 'ROLL IT']], secrets: [{ wall: [14, 15, 1, 3], room: [15, 15, 1, 3] }],
    candies: [[12.5, 18]], cubes: [[6, 12, 1], [15, 12, 2], [15.5, 18, 1]] },
  { ...ROOM('The Crystal Drop'), look: 'lattice', flags: { wet: true, drop: true }, posts: [[8, 4, 2, 14]], bars: [[8, 16, 2], [9, 16, 2]], dew: [['blue', 6, 18], ['blue', 12, 18]], ropes: [[1, 12, 18]], hoops: [[14.5, 15.2, -2, -20]],
    shelves: [[11, 9, 3]], lanterns: [[3, 18]], mushrooms: [[15, 18]], signs: [[5, 13, 'TINY PLEASE']],
    candies: [[12, 9]], cubes: [[4, 18, 2], [11, 18, 1], [16, 18, 1]] },
  { ...ROOM('The Blank Page'), look: 'margin', flags: { wet: true, ink: true }, posts: [[10, 8, 2, 10]], jars: [{ kind: 'sky', x: 4.5, y: 18 }], plain: [[4.5, 18]], spans: [{ kind: 'sky', shelf: [6, 15, 3] }, { kind: 'sky', shelf: [2, 12, 3] }, { kind: 'sky', shelf: [6, 9, 3] }], ropes: [[12, 8, 18]],
    shelves: [], lanterns: [[2, 18]], mushrooms: [[14, 18]], signs: [[14.4, 12, 'SCRIBBLE']], folk: [['worker', 15, 18, 13.5, 16, 1]],
    candies: [[10.5, 8]], cubes: [[7, 18, 2], [3, 12, 1], [15, 18, 2]] },
  { ...ROOM('The Dream Orchard'), look: 'rewind', flags: { wet: true, nap: true }, posts: [[10, 4, 2, 14]], spans: [{ kind: 'gate', block: [10, 15, 2, 3] }], twins: [{ kind: 'gate', a: [4, 18], b: [8, 18] }],
    shelves: [[13, 15, 3], [5, 15, 3], [3, 12, 3]], lanterns: [[1, 18]], mushrooms: [[14, 18]], signs: [[6, 8, 'YOU AND YOU']],
    candies: [[14.5, 15]], cubes: [[6, 15, 1], [3, 12, 2], [12, 18, 2]] },
  { ...ROOM('The Cloud Barn'), look: 'shearery', flags: { wet: true, air: true }, posts: [[9, 9, 2, 9]], beetles: [[4.8, 18], [14.6, 18]], rods: [[[6.4, 11.6], [13.4, 8]]],
    shelves: [[1, 13, 2]], lanterns: [[2, 18]], mushrooms: [[7, 18]], signs: [[13.6, 13.4, 'BAAA']],
    candies: [[10, 9]], cubes: [[1, 13, 2], [7, 18, 1], [12, 18, 2]] },
  { wide: 26, rooms: [[1, 1, 20, 17, 'The Moon Organ']], look: 'organ', flags: { wet: true, music: true }, pipes: [[4, 18, 5.6, 0], [9, 14, 5.6, 2], [14, 10, 0, 4]],
    shelves: [[9, 14, 2], [14, 10, 2], [16, 6, 5], [15, 14, 3], [3, 11, 3]], lanterns: [[2, 18], [18, 6]], mushrooms: [[12, 18]], signs: [[7, 6, 'DO RE MI'], [18, 2.4, 'ALL THE WAY']], folk: [['worker', 17, 18, 14, 19.5, 1]],
    secrets: [{ wall: [21, 15, 1, 3], room: [22, 15, 2, 3] }], baby: [23, 18],
    candies: [[16.5, 14], [4.5, 11]], cubes: [[7, 18, 2], [10, 14, 1], [16, 6, 1], [22, 18, 1]], chute: { x: 20, y: 6 } },
]);

// ---- The Secret Behind the Barn: a trail of pickle crumbs, and what's at the end of it -------------------------------------

const BARN = join({
  name: 'The Secret Behind the Barn', look: 'barn', deco: 'barn', feast: 'barn', wet: true, glider: true, rows: 44, ending: 'hatch', shards: ['ant', 'bee', 'flag', 'tune'],
  start: 'It\'s the very first barn! 🥒 But who left all these pickle crumbs? Follow them...',
}, [{
  wide: 54, look: 'barn', flags: { wet: false },
  rooms: [[2, 2, 50, 10, 'Behind the Barn'], [14, 15, 24, 5, 'The Root Cellar'], [4, 23, 20, 5, 'The Mossy Steps'], [24, 25, 7, 3, 'The Mossy Steps'], [31, 23, 18, 13, 'The Old Well'], [26, 33, 5, 3, 'The Quiet Room'], [6, 32, 20, 8, 'The Quiet Room']],
  ropes: [[29, 12, 20], [16, 20, 28], [33, 28, 36], [45, 8, 12]], shelves: [[10, 9, 7], [12, 6, 3], [42, 8, 3], [46, 8, 3], [18, 17, 4], [6, 25, 3], [31, 28, 2], [34, 28, 3], [40, 30, 3], [43, 26, 5], [22, 38, 4], [14, 36, 4], [8, 35, 3]],
  crumbly: [[37, 28, 3]], beetles: [[37, 36], [12, 28]], vents: [[46, 36, 9]],
  lanterns: [[4, 12], [30, 20], [20, 28], [34, 36], [23, 40]],
  mushrooms: [[21, 12], [38, 12], [24, 20], [9, 28], [41, 36], [18, 40]],
  keys: [['ant', 35.5, 20], ['bee', 7.5, 25], ['flag', 46.5, 26], ['tune', 9.5, 35]],
  secrets: [{ wall: [38, 17, 1, 3], room: [39, 17, 3, 3] }, { wall: [3, 25, 1, 3], room: [1, 25, 2, 3] }], baby: [41, 20],
  signs: [[7, 8.4, 'LEVEL ONE'], [33.4, 8.6, 'THIS WAY'], [21, 15.8, 'PICKLES'], [13, 23.8, 'MIND THE MOSS'], [36, 24, 'OLD WELL'], [16, 33, 'NEARLY THERE']],
  candies: [[13.5, 6], [47.5, 8], [19.5, 17], [15, 20], [22, 28], [5.5, 28], [41.5, 30], [47.5, 36], [15.5, 36], [27.5, 36]],
  cubes: [[8, 12, 3], [17, 12, 3], [24, 12, 4], [31, 12, 1], [26, 20, 3], [20, 20, 3], [33, 20, 1], [18, 28, 1], [25, 28, 5], [39, 36, 2], [43, 36, 2], [28, 36, 2], [20, 40, 3], [13, 40, 4], [40, 20, 1], [1, 28, 1]],
  folk: [['sleeper', 22.5, 20], ['worker', 27, 28, 25.5, 30, 1], ['sleeper', 40, 36]],
  cameos: [['skunk', 36, 12, 'Not ME this time. Honest!'], ['possum', 43.5, 8, 'I saw it GLOW. Down there!']],
  chute: { x: 11, y: 40 },
}]);

// ---- Sunrise Tea Party: everybody's here ------------------------------------------------------------------------------------

const GARDEN = (wide, name) => [0, 1, wide, 17, name];
const TEA = join({
  name: 'Sunrise Tea Party', look: 'tea', deco: 'tea', feast: 'tea', wet: true, glider: true, rows: 22, ending: 'sunrise',
  start: 'Everybody came! ☀️ Say hello to them all. Every candy you find brings the sunrise closer',
}, [
  { wide: 28, look: 'shearery', flags: CLOUD, rooms: [[1, 1, 27, 17, 'The Garden Gate']], shelves: [[7, 16, 7], [18, 16, 7], [12, 13, 3], [15, 10, 4]],
    lanterns: [[3, 18]], mushrooms: [[15, 18]], signs: [[4, 13.6, 'WELCOME']], cameos: [['fox', 8, 18, 'I brought grapes. I didn\'t even sneak them!'], ['raccoon', 11, 18, 'I washed ALL the cups. Twice'], ['skunk', 19.5, 18, 'I smell of roses! Go on, sniff'], ['possum', 23, 18, 'I\'m not asleep. I\'m just comfy'], ['moflin', 17, 10, 'Bip bip!']],
    candies: [[10.5, 16], [16.5, 10]], cubes: [[8, 16, 2], [13, 13, 1], [20, 16, 3]] },
  { wide: 28, look: 'wreck', flags: { wet: true }, rooms: [GARDEN(28, 'The Teacup Ride')], movers: [0, 0.25, 0.5, 0.75].map((phase) => ({ ring: [12, 11.4, 5, 4.2], period: 14, phase, wide: 2.6, look: 'teacup' })), shelves: [[10, 11, 5]],
    lanterns: [[1, 18]], mushrooms: [[8, 18]], signs: [[3.4, 13.6, 'HOP IN']], cameos: [['king', 19.6, 18, 'It\'s called COFFEE. I love everybody!'], ['taffy', 22.6, 18, 'Shiver me teaspoons!'], ['scylla', 25.4, 18, 'SIX party hats! One each!', 1]],
    candies: [[12.5, 11], [12, 5.6]], cubes: [[4, 18, 2], [16, 18, 2], [11, 11, 1]] },
  { wide: 28, look: 'margin', flags: { ...PAPER, hill: 'cake' }, rooms: [GARDEN(28, 'The Cake')], posts: [[6, 15, 16, 3], [9, 12, 10, 3], [12, 9, 4, 3]],
    lanterns: [[1, 18]], mushrooms: [[4, 18]], signs: [[17.4, 7, 'EAT ME']], cameos: [['architect', 7.4, 15, 'Structurally, it\'s DELICIOUS'], ['tardi', 20.4, 15, 'We\'ve only had four slices. Each'], ['badger', 17.6, 12, 'I won\'t rub out a single crumb'], ['dragon', 24, 18, 'I\'ll light the... ah... AH...'], ['dino', 26.4, 18, 'My egg\'s first birthday!']],
    secrets: [{ wall: [6, 16, 1, 2], room: [7, 16, 4, 2] }], baby: [8.5, 18], candies: [[13.5, 9], [10, 12]], cubes: [[9.5, 18, 1], [7, 15, 1], [18, 12, 1], [22.5, 18, 2]] },
  { wide: 28, look: 'lattice', flags: DROP, rooms: [GARDEN(28, 'Mini Hoops')], hoops: [[8, 13.4, 5, -16], [12.2, 9.5, 6, -12], [17.6, 9.6, 7, -14]], beetles: [[5.4, 18], [15, 18]], shelves: [[23, 11, 4]],
    lanterns: [[1, 18]], mushrooms: [[21, 18]], signs: [[11, 14.6, 'NICE SHOT']], cameos: [['maestro', 10.4, 18, 'Swish! In perfect time'], ['beekeeper', 18.4, 18, 'Honey-tea? It\'s still warm'], ['cumulus', 14, 5, 'I can hear EVERYTHING now!', 1], ['moflin', 25.4, 18, 'Boing! Bip!']],
    candies: [[15.6, 8.3], [25, 11]], cubes: [[12, 18, 2], [23, 11, 1], [20, 18, 1]] },
  { wide: 38, look: 'organ', flags: { ...SONG, hill: 'stage' }, rooms: [[0, 1, 37, 17, 'The Bandstand']], posts: [[11, 16, 25, 2]], pipes: [[4, 18, 0, 0], [14, 16, 5.6, 2]], shelves: [[3, 13, 4], [20, 12, 5]],
    lanterns: [[1, 18], [12, 16]], mushrooms: [[8, 18]], signs: [[8.6, 13.4, 'THE BAND']], cameos: [['queenbee', 18, 16, 'We are amused. VERY amused'], ['band', 21.6, 16, 'Oom-pah, oom-pah!'], ['platypus', 25, 16, '...'], ['mumbles', 29, 16, 'Wait. WAIT. I know you!', 0]],
    candies: [[4.8, 13], [22.5, 12]], cubes: [[13, 16, 1], [16, 16, 1], [21, 12, 1], [31, 16, 2]], chute: { x: 33, y: 16 } },
]);

export const FEASTS = [BASKET, DOORS, BARN, TEA];
