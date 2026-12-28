// The Toybox Coup's adventure levels, as maps (pure, no DOM), like nestmaps.js.
// What's special in them (button lifts, cranks, cuckoos, pendulums, yarn, cards) is in nestwind.js.

const DOLL = {
  name: 'Inside the Dollhouse', look: 'doll', wet: true, toy: true, cols: 72, rows: 43, start: 'You\'re as small as a button! 🏠 And the front door\'s open',
  rooms: [
    [2, 32, 16, 7, 'The Front Porch'], [18, 35, 4, 4, 'The Hall'], [22, 32, 22, 7, 'The Kitchen'], [44, 35, 4, 4, 'The Pink Door'], [48, 32, 20, 7, 'The Toy Cupboard'],
    [2, 22, 20, 7, 'The Nursery'], [22, 25, 4, 4, 'The Landing'], [26, 22, 20, 7, 'The Bathroom'], [46, 25, 4, 4, 'The Blue Door'], [50, 22, 12, 7, 'The Ballroom'],
    [2, 12, 30, 7, 'The Box Room'], [36, 12, 32, 7, 'The Teddy Bears\' Attic'], [28, 3, 34, 6, 'The Roof'],
    [37, 29, 3, 3, 'A Button Lift'], [5, 19, 3, 3, 'A Button Lift'], [64, 19, 3, 13, 'A Button Lift'],
  ],
  ropes: [[14, 29, 39]], // (a tiny spiral staircase)
  spans: [{ kind: 'attic', rope: [47, 9, 19] }], cranks: [{ kind: 'attic', key: 'gold', x: 41, y: 19 }],
  movers: [{ lift: [29, 39], x: 38.5, wide: 2.6, look: 'button' }, { lift: [19, 29], x: 6.5, wide: 2.6, look: 'button' }, { lift: [19, 39], x: 65.5, wide: 2.6, look: 'button' }],
  shelves: [
    [5, 36, 3], [9, 34, 3], [25, 36, 5], [31, 34, 4], [51, 36, 3], [55, 34, 4], [60, 36, 2],
    [10, 26, 3], [16, 26, 4], [28, 26, 5], [34, 24, 3], [42, 26, 3], [52, 26, 3], [57, 24, 4],
    [10, 16, 4], [15, 14, 4], [22, 16, 4], [26, 14, 4], [40, 16, 3], [50, 16, 4], [55, 14, 4], [36, 6, 4], [54, 6, 4],
  ],
  crackers: [[19, 19, 3], [57, 19, 3]],
  mushrooms: [[11, 39], [28, 39], [54, 39], [19, 29], [30, 29], [54, 29], [13, 19], [49, 19], [51, 9]],
  lanterns: [[3, 39], [23, 39], [42, 39], [50, 39], [3, 29], [27, 29], [51, 29], [9, 19], [62, 19], [38, 19], [44, 9]],
  doors: [{ kind: 'pink', x: 46, y: 35, high: 4 }, { kind: 'blue', x: 48, y: 25, high: 4 }],
  keys: [['pink', 28, 14], ['blue', 57, 14], ['gold', 59, 24]],
  vents: [], chute: { x: 31, y: 9 },
  secrets: [{ wall: [32, 16, 1, 3], room: [33, 16, 2, 3] }], baby: [34, 19],
  signs: [[8, 32.6, 'HOME SWEET'], [33, 32.4, 'TEA AT TEN'], [8, 23.4, 'NIGHT NIGHT'], [58, 32.4, 'TOYS ONLY'], [52, 12.8, 'BEARS ASLEEP'], [36, 4.2, 'MIND THE CAT']],
  candies: [[10.5, 34], [33, 34], [57, 34], [17.5, 26], [35.5, 24], [17, 14], [24, 16], [53.5, 26], [51.5, 16], [55.5, 6]],
  cubes: [[5.5, 36, 2], [26, 36, 3], [30, 39, 3], [51.5, 36, 2], [60, 36, 1], [10.5, 26, 2], [28.5, 26, 3], [42.5, 26, 2], [11, 16, 2], [40.5, 16, 2], [36.5, 6, 3], [57, 29, 2]],
  folk: [['worker', 32, 39, 29, 36, 1], ['guard', 60, 39, 55.5, 63, -1], ['worker', 16, 29, 12, 20, 1], ['guard', 32, 29, 31, 36, 1], ['sleeper', 27, 19], ['worker', 18, 19, 14.5, 22, 1], ['sleeper', 54, 19], ['sleeper', 58.5, 19], ['worker', 56, 9, 48, 59, 1]],
};

const cuckoo = (x, y, chime) => ({ from: [x, y], chime, wide: 2.4, look: 'cuckoo' });
const CLOCK = {
  name: 'The Cuckoo Clock Tower', look: 'clock', wet: true, toy: true, chimes: true, cols: 42, rows: 84, start: 'Tick! Tock! 🕰️ Up inside the big clock we go',
  rooms: [[3, 5, 30, 75, 'The Cuckoo Clock']],
  ropes: [],
  shelves: [
    [4, 77, 3], [8, 74, 3], [3, 71, 5], [28, 70, 5], [24, 67, 3], [19, 65, 3],
    [3, 62, 14], [21, 62, 12], [3, 45, 9], [16, 45, 17], [3, 28, 10], [17, 28, 16], [3, 11, 8], [25, 11, 8], [14, 11, 8],
    [27, 48, 6], [3, 19, 3], [7, 15, 3], [29, 19, 4], [26, 15, 3],
  ],
  crackers: [],
  movers: [
    { swing: [17.5, 60, 13, 0.75], period: 6, wide: 2.6, look: 'weight' },
    ...[0, 0.25, 0.5, 0.75].map((phase) => ({ ring: [11, 54, 4.6, 4.6], phase, wide: 2, period: 14, look: 'tooth' })),
    ...[0.125, 0.375, 0.625, 0.875].map((phase) => ({ ring: [22.6, 52, 4.6, 4.6], phase, wide: 2, period: -14, look: 'tooth' })),
    cuckoo(6, 42.5, 0), cuckoo(10, 40, 1), cuckoo(14, 37.5, 0), cuckoo(18, 35, 1), cuckoo(22, 32.5, 0), cuckoo(26, 30.4, 1),
    { swing: [12, 12, 12, 0.55], period: 5, wide: 2.6, look: 'weight' }, { swing: [23, 8.5, 12, 0.55], period: 5, phase: 0.5, wide: 2.6, look: 'weight' },
  ],
  belts: [[21, 62, 12, -1.8], [16, 45, 17, 1.8], [17, 28, 16, -1.6]],
  birds: [[3, 62, 1, 0], [3, 45, 1, 2], [33, 28, -1, 1], [14, 80, 1, 0]],
  mushrooms: [[10, 80], [26, 80], [13, 62], [30, 45], [7, 28], [29, 28]],
  lanterns: [[4, 80], [30, 80], [5, 62], [30, 62], [5, 45], [31, 45], [4, 28], [31, 28], [4, 11], [31, 11], [15, 11]],
  doors: [], keys: [], vents: [], chute: { x: 20, y: 11 },
  secrets: [{ wall: [33, 59, 1, 3], room: [34, 59, 5, 3] }], baby: [37, 62],
  signs: [[17, 78, 'TICK'], [24, 60, 'TOCK'], [22, 43.4, 'DUCK'], [8, 26, 'MIND YOUR HAT'], [28.4, 7.6, 'BELL LOFT']],
  candies: [[9.5, 74], [31.5, 70], [17.5, 71], [20.5, 65], [11, 48], [30, 48], [14, 36], [26, 29.4], [17.5, 21], [6, 11]],
  cubes: [[4.5, 77, 2], [20, 80, 3], [4, 71, 2], [8, 62, 3], [24, 62, 3], [8, 45, 2], [19, 45, 3], [9, 28, 2], [21, 28, 3], [29.5, 19, 2], [27, 11, 2]],
  folk: [['worker', 14, 80, 12, 20, 1], ['guard', 23, 80, 21.5, 25, 1], ['worker', 9, 62, 8, 15, 1], ['worker', 20, 28, 18, 27, 1], ['worker', 28, 11, 26.5, 29.5, -1]],
};

const YARN = {
  name: 'The Kitten\'s Yarn Labyrinth', look: 'yarn', wet: true, toy: true, cols: 84, rows: 39, start: 'Soft! Bouncy! 🧶 Whose yarn IS all this?',
  rooms: [
    [2, 22, 18, 8, 'The Loose End'], [20, 22, 12, 15, 'Spilled Milk'], [32, 22, 16, 8, 'The Woolly Hall'], [48, 22, 12, 15, 'More Milk'], [60, 22, 20, 8, 'The Purple Passage'],
    [43, 13, 5, 9, 'The Soft Shaft'], [38, 5, 26, 8, 'The Knitting Basket'], [26, 5, 12, 15, 'The Big Drop'], [2, 5, 24, 8, 'The Kitten\'s Bed'],
    [64, 9, 4, 4, 'The Pink Door'], [68, 5, 12, 8, 'The Button Tin'],
  ],
  ropes: [[20, 30, 36], [48, 30, 36], [45, 13, 23], [37, 13, 20]],
  spans: [{ kind: 'red', shelf: [21, 30, 11] }, { kind: 'blue', shelf: [49, 30, 11] }, { kind: 'green', shelf: [26, 13, 11] }],
  balls: [{ kind: 'red', x: 12, y: 30, to: 20.6 }, { kind: 'blue', x: 40, y: 30, to: 48.6 }, { kind: 'green', x: 42, y: 13, to: 37.4 }],
  wool: [[5, 30, 5], [33, 30, 5], [64, 30, 6], [50, 13, 5], [70, 13, 5]],
  shelves: [[4, 26, 3], [10, 25, 4], [33, 25, 4], [63, 25, 3], [68, 26, 3], [73, 24, 4], [48, 9, 3], [54, 8, 4], [59, 10, 3], [5, 9, 3], [18, 9, 4], [69, 8, 3], [74, 8, 4], [29, 18, 3]],
  crackers: [],
  beetles: [[45.5, 30], [29.5, 20]],
  syrup: { pools: [[20, 34, 12, 3], [48, 34, 12, 3]], high: 34.4, low: 34.4, period: 10, sea: true, milk: true },
  rollers: [{ kind: 'wool', every: 6, speed: 3.4, pts: [[79, 30], [61, 30]] }],
  queen: { x: 10, y: 13, room: [2, 5, 24, 8], kitten: true },
  mushrooms: [[16, 30], [40, 30], [62, 30], [72, 30], [52, 13], [17, 13], [22, 13]],
  lanterns: [[3, 30], [18, 30], [33, 30], [46, 30], [61, 30], [78, 30], [40, 13], [61, 13], [24, 13], [69, 13]],
  doors: [{ kind: 'pink', x: 66, y: 9, high: 4 }], keys: [['pink', 4.5, 13]],
  vents: [], chute: { x: 77, y: 13 },
  secrets: [{ wall: [80, 27, 1, 3], room: [81, 27, 2, 3] }], baby: [82, 30],
  signs: [[8, 23.6, 'PUSH'], [38, 23.6, 'NO SCISSORS'], [70, 23, 'SOFT STUFF'], [56, 6.4, 'KNIT KNIT'], [15, 6.6, 'MIND THE TAIL']],
  candies: [[12, 25], [26.5, 36], [35, 25], [55, 36], [64.5, 25], [75, 24], [56, 8], [30.5, 18], [20, 9], [76, 8]],
  cubes: [[4.5, 26, 2], [23, 36, 2], [42, 30, 2], [51, 36, 2], [68.5, 26, 2], [65, 30, 3], [48.5, 9, 2], [59.5, 10, 2], [27, 20, 2], [33, 20, 2], [5.5, 9, 2], [69.5, 8, 2]],
  folk: [['worker', 8, 30, 6, 11, 1], ['guard', 41, 30, 37.5, 43, 1], ['worker', 68, 30, 64, 74, -1], ['worker', 53, 13, 48, 58, 1], ['sleeper', 74, 13]],
};


const BENCH = {
  name: 'The Shrink-Ray Workbench', look: 'bench', wet: true, toy: true, ending: 'shrunk', cols: 48, rows: 72, start: 'There it is, right at the top! 🔴 Pull the big red plug!',
  rooms: [
    [2, 58, 40, 10, 'Under the Workbench'], [2, 44, 40, 10, 'The Drawer of Bits'], [2, 30, 40, 10, 'Between the Pencils'], [2, 12, 40, 14, 'The Brass Shrink-Ray'],
    [18, 26, 9, 4, 'The Hole in the Bench'],
  ],
  ropes: [],
  spans: [{ kind: 'queen', rope: [37, 54, 68] }, { kind: 'bridge', rope: [6, 40, 54] }, { kind: 'jack', rope: [38, 17, 26] }],
  cards: [{ kind: 'queen', x: 32, y: 68, w: 4 }, { kind: 'jack', x: 33, y: 26, w: 4 }], cranks: [{ kind: 'bridge', key: 'gold', x: 12, y: 54 }],
  movers: [{ swing: [22.5, 25, 12, 0.7], period: 6, wide: 2.6, look: 'lamp' }, { from: [30, 23], to: [16, 23], wide: 2.6, period: 11, look: 'car' }],
  belts: [[14, 54, 14, 2], [10, 68, 10, -2]],
  shelves: [
    [6, 65, 4], [12, 63, 5], [20, 65, 4], [26, 62, 4], [18, 51, 3], [23, 49, 4], [29, 51, 3], [31, 47, 4], [10, 37, 4], [5, 34, 4], [30, 37, 4], [36, 35, 4],
    [18, 34, 2], [24, 32, 3], [18, 29, 3], [4, 22, 4], [9, 19, 4], [30, 17, 12], [15, 16, 5],
  ],
  crackers: [],
  beetles: [[40.5, 54], [3.5, 26]],
  mushrooms: [[8, 68], [28, 68], [31, 54], [17, 54], [12, 40], [33, 40], [13, 26]],
  lanterns: [[3, 68], [30, 68], [39, 54], [3, 54], [9, 40], [40, 40], [16, 26], [31, 26], [40, 17]],
  doors: [], keys: [['gold', 33, 47]], vents: [], chute: { x: 33, y: 17 },
  secrets: [{ wall: [42, 37, 1, 3], room: [43, 37, 4, 3] }], baby: [45, 40],
  signs: [[16, 60.4, 'LOST SCREWS'], [22, 46, 'BITS AND BOBS'], [8, 31.6, 'KEEP SHARP'], [24, 13.6, 'DO NOT PULL'], [37.4, 14, 'THE PLUG']],
  candies: [[14.5, 63], [28, 62], [25, 49], [4.5, 48], [6.5, 34], [38, 35], [25.5, 32], [11, 19], [17.5, 16], [39.5, 26]],
  cubes: [[6.5, 65, 3], [20.5, 65, 3], [22, 68, 2], [18.5, 51, 2], [29.5, 51, 2], [24, 54, 3], [10.5, 37, 3], [30.5, 37, 3], [20, 40, 3], [4.5, 22, 3], [22, 26, 1]],
  folk: [['worker', 14, 68, 11, 24, 1], ['guard', 21, 68, 18, 26, -1], ['worker', 26, 54, 20, 36, 1], ['guard', 16, 54, 14, 29, 1], ['worker', 20, 40, 14, 30, 1], ['guard', 29, 40, 24, 37, -1], ['sleeper', 7, 40], ['worker', 10, 26, 6, 14, 1]],
};

export const TOYS = [DOLL, CLOCK, YARN, BENCH];
