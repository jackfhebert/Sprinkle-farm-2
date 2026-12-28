// The Sugar-Microbe Bazaar's adventure levels, as maps (pure, no DOM), like nestmaps.js.
// What's special in them (sticky walls, dewdrops, crystal bars, hoops, bubble stairs) is in nestdrop.js.

const rise = (x, from, to, period, n) => Array.from({ length: n }, (_, i) => ({ rise: [x, from, to], phase: i / n, period, wide: 2, look: 'bubble' }));

const GLOBS = {
  name: 'The Blood-Orange Globules', look: 'globs', wet: true, drop: true, floaty: 0.55, cols: 68, rows: 34, start: 'Ooh, floaty! 🍊 Jump, and you hang in the air',
  rooms: [
    [2, 20, 18, 9, 'The Landing Blob'], [20, 5, 30, 27, 'The Turquoise Deep'], [50, 20, 16, 9, 'Globule Grove'],
    [2, 6, 18, 9, 'The Bubble Loft'], [9, 15, 4, 5, 'The Sticky Shaft'], [50, 11, 4, 4, 'The Pink Door'], [54, 5, 12, 10, 'The Top of the Drop'],
  ],
  ropes: [], membranes: [[8, 15, 5], [13, 15, 5]],
  beetles: [[25, 25], [44.5, 24], [59, 29]], jellies: [{ from: [31, 26], to: [31, 17], period: 7 }],
  movers: rise(38, 29.5, 8, 9, 3),
  syrup: { pools: [[20, 28, 30, 4]], high: 29.4, low: 29.4, period: 10, sea: true, deep: true },
  rollers: [{ kind: 'foam', every: 7, speed: 1.8, pts: [[21, 20], [35, 22], [49, 19]] }],
  shelves: [[4, 25, 3], [14, 25, 4], [22, 15, 3], [28, 12, 4], [43, 15, 5], [42, 9, 4], [52, 25, 3], [62, 25, 3], [4, 11, 3], [15, 10, 3], [57, 10, 4]],
  crackers: [],
  mushrooms: [[12, 29], [17, 29], [55, 29], [5, 15], [60, 15]],
  lanterns: [[3, 29], [16, 15], [45, 15], [51, 29], [55, 15]],
  doors: [{ kind: 'pink', x: 52, y: 11, high: 4 }], keys: [['pink', 63.5, 25]],
  vents: [], chute: { x: 64, y: 15 },
  secrets: [{ wall: [1, 12, 1, 3], room: [0, 12, 1, 3] }], baby: [0, 15],
  signs: [[6, 21.6, 'WELCOME'], [58, 21.6, 'MIND THE FOAM'], [30, 6.4, 'THIS WAY UP'], [60, 6.6, 'WIBBLE WOBBLE']],
  candies: [[5.5, 25], [16, 25], [25, 21], [31, 14], [30, 32], [44, 9], [53.5, 25], [5.5, 11], [16.5, 10], [59, 10]],
  cubes: [[8, 29, 3], [24, 32, 2], [44, 32, 3], [28.5, 12, 3], [43, 15, 1], [47, 15, 1], [22.5, 15, 2], [57, 29, 1], [61, 29, 3], [7, 15, 1], [57.5, 10, 1]],
  folk: [['worker', 9, 29, 6, 15, 1], ['guard', 61, 29, 58, 64, -1], ['sleeper', 14.5, 15], ['worker', 58, 15, 57, 63, 1]],
};
const VAULT = {
  name: 'The Crystal Lattice Vault', look: 'lattice', wet: true, drop: true, cols: 64, rows: 44, start: 'So sparkly! 💎 A blue dewdrop makes you tiny',
  rooms: [
    [2, 32, 16, 8, 'The Sparkly Steps'], [18, 37, 4, 3, 'The Little Gap'], [22, 32, 20, 8, 'The Heavy Hall'], [42, 37, 4, 3, 'The Ruby Gate'],
    [46, 26, 14, 14, 'The Fishbowl'], [42, 27, 4, 3, 'The High Gap'], [22, 21, 20, 9, 'The Prism Room'], [18, 27, 4, 3, 'The Mint Gate'],
    [2, 21, 16, 9, 'The Treasury'], [6, 16, 4, 5, 'The Sticky Chimney'], [2, 7, 36, 9, 'The Glitter Gallery'], [38, 13, 4, 3, 'The Pink Door'], [42, 7, 18, 9, 'The Biggest Crystal'],
  ],
  ropes: [], membranes: [[5, 16, 5], [10, 16, 5]],
  bars: [[19, 37, 3], [20, 37, 3], [43, 27, 3], [44, 27, 3], [27, 13, 3], [28, 13, 3], [34, 25, 2]],
  dew: [['blue', 15, 40], ['blue', 23, 40], ['pink', 36, 40], ['blue', 48, 30], ['blue', 40, 30], ['pink', 26, 30], ['blue', 22, 16], ['blue', 32, 16], ['pink', 48, 12]],
  spans: [{ kind: 'ruby', block: [43, 37, 1, 3] }, { kind: 'mint', block: [19, 27, 1, 3] }, { kind: 'gold', block: [53, 7, 1, 9] }],
  plates: [{ kind: 'ruby', x: 30, y: 40, w: 3 }, { kind: 'mint', x: 33, y: 30, w: 3 }, { kind: 'gold', x: 47, y: 16, w: 3 }],
  movers: [],
  syrup: { pools: [[49, 36, 11, 4]], high: 36.6, low: 36.6, period: 10, sea: true, deep: true },
  shelves: [
    [4, 36, 4], [10, 35, 4], [24, 36, 3], [28, 34, 4], [37, 36, 3], [46, 38, 2], [49, 36, 2], [46, 34, 3], [50, 32, 4], [54, 33, 3], [46, 30, 5],
    [24, 26, 4], [30, 25, 4], [4, 25, 4], [12, 26, 4], [11, 12, 4], [17, 11, 4], [28, 11, 6], [46, 12, 4], [54, 12, 4],
  ],
  crackers: [], mushrooms: [[8, 40], [39, 40], [30, 30], [12, 30], [15, 16], [44, 16]],
  lanterns: [[3, 40], [27, 40], [47, 40], [38, 30], [16, 30], [4, 16], [35, 16], [50, 16]],
  doors: [{ kind: 'pink', x: 40, y: 13, high: 3 }], keys: [['pink', 14, 25]],
  vents: [], chute: { x: 58, y: 16 }, fishbowl: [54.5, 39],
  secrets: [{ wall: [1, 27, 1, 3], room: [0, 27, 1, 3] }], baby: [0, 30],
  signs: [[8, 33.6, 'TINY WAY IN'], [31, 33, 'PRESS HARD'], [50, 27.4, 'DO TAP GLASS'], [9, 22.6, 'SHINY STUFF'], [20, 8.6, 'LOOK UP'], [50, 8.6, 'MIND YOUR EYE']],
  candies: [[5.5, 36], [12, 35], [30, 34], [52, 32], [56, 40], [26, 26], [6, 25], [19, 11], [31, 11], [56, 12]],
  cubes: [[10, 35, 1], [13, 35, 1], [24.5, 36, 2], [28.5, 34, 1], [37.5, 36, 2], [52, 40, 3], [54.5, 33, 2], [30.5, 25, 3], [8, 30, 3], [11.5, 12, 3], [46.5, 12, 3]],
  folk: [['worker', 10, 40, 6, 13, 1], ['guard', 35, 40, 33, 38, -1], ['worker', 31, 30, 28, 36, 1], ['sleeper', 7, 30], ['worker', 13, 16, 8, 20, 1], ['guard', 52, 16, 51.6, 52.8, -1]],
};

const side = (x, y, dir, vy = -15) => [x, y, dir * 6.5, vy];
const SPOUT = {
  name: 'Up the Teapot Spout', look: 'spout', wet: true, drop: true, floaty: 0.7, ending: 'tear', cols: 36, rows: 94, start: 'WHOOSH! 🫖 Jump through the fizz rings, and up you fly!',
  rooms: [[3, 5, 30, 85, 'The Teapot Spout']],
  ropes: [], membranes: [[2, 40, 14], [33, 40, 14], [15, 41, 10], [20, 41, 10]], posts: [[15, 41, 1, 10], [20, 41, 1, 10]],
  hoops: [
    side(9, 86, 1), side(17, 80, 1, -13), side(25, 85, -1), [6, 78, 5, -17], [28, 72, -4, -16],
    [18, 58, 0, -20], [7, 34, 7, -15], [18, 31, 7, -14], [28, 28, -6, -16], [12, 14, 5, -13], [25, 18, 0, -15],
  ],
  crackers: [], movers: rise(17.5, 66.5, 54, 8, 3),
  vents: [[6, 67, 11, 4], [30, 67, 11, 4], [17, 22, 7]],
  shelves: [
    [12, 78, 4], [20, 74, 4], [4, 74, 4], [29, 79, 4], [3, 67, 9], [24, 67, 9], [9, 58, 4], [23, 58, 4],
    [3, 54, 9], [24, 54, 9], [16, 51, 4], [3, 40, 10], [23, 40, 10], [16, 40, 4], [10, 30, 3], [22, 26, 4],
    [3, 22, 12], [17, 22, 16], [5, 16, 4], [27, 15, 4], [3, 10, 12], [20, 10, 13],
  ],
  beetles: [[17.5, 88]], jellies: [{ from: [11, 50], to: [11, 44], period: 5 }, { from: [25, 44], to: [25, 50], period: 5 }],
  rollers: [{ kind: 'foam', every: 8, speed: 2.4, pts: [[4, 61], [18, 63], [32, 61]] }],
  mushrooms: [[8, 67], [27, 67], [6, 40], [28, 40], [12, 22], [24, 22]],
  lanterns: [[4, 90], [31, 90], [4, 67], [31, 67], [4, 54], [31, 54], [4, 40], [31, 40], [4, 22], [31, 22], [4, 10]],
  doors: [], keys: [], chute: { x: 30, y: 10 },
  secrets: [{ wall: [33, 37, 1, 3], room: [34, 37, 1, 3] }], baby: [34, 40],
  signs: [[24, 87.4, 'HOLD TIGHT'], [18, 65, 'GOING UP'], [18, 36.6, 'WHEEE'], [18, 20, 'NEARLY THERE'], [27, 7.4, 'POUR HERE']],
  candies: [[13.5, 78], [30.5, 79], [5.5, 74], [21.5, 74], [10.5, 58], [24.5, 58], [17.5, 51], [23.5, 26], [6.5, 16], [28.5, 15]],
  cubes: [[7, 90, 3], [24, 90, 3], [9, 67, 2], [25, 67, 2], [7, 54, 3], [26, 54, 3], [8, 40, 3], [24, 40, 3], [8, 22, 2], [26, 22, 2], [8, 10, 3]],
  folk: [['worker', 12, 90, 9, 15, 1], ['guard', 28, 90, 26, 29, -1], ['worker', 26, 22, 24, 29, 1], ['sleeper', 10, 40], ['worker', 9, 54, 7, 11, 1]],
};

export const DROPS = [GLOBS, VAULT, SPOUT];
