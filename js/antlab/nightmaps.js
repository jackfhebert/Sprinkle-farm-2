// The Midnight Tailors' adventure levels, as maps (pure, no DOM), like nestmaps.js.
// You're the farmer, out at night with the Night Shift. On top of what's there:
//
// night: barn owls and crows are about, not ants. 'perch': an owl who stays put and looks both ways.
// cloak: the Play-Dead Cloak. Duck and press Faint, and nobody minds you (unless they're after you already).
// zips: the tracks are laundry lines, and you hang from a hanger. beams: aprons, tuck your legs up!
// chandeliers: { kind, x, y, top }: that applause lever drops one on the crows at x on floor y.
// lamps: { kind, on, x0, x1, y, high }: light from x0 to x1, up to high over floor y, while that
//   lever is that way (on: 0 or 1). Stand in it too long and it's found you.
// window: the end of the arc is out there.

const HEDGES = {
  name: 'The Moonlit Hedges', look: 'hedge', night: true, cloak: true, cols: 72, rows: 31, start: 'Tiptoe through the giant corn! 🌽 Barn owls are out with their lamps',
  rooms: [
    [2, 10, 18, 8, 'The Garden Gate'], [20, 14, 3, 4, 'The Pink Gate'], [23, 6, 24, 12, 'The Giant Corn'], [47, 14, 4, 4, 'A Gap in the Hedge'], [51, 8, 19, 10, 'The Owl Roost'],
    [8, 22, 28, 6, 'The Dry Ditch'], [36, 24, 4, 4, 'The Blue Gate'], [40, 21, 28, 7, 'The Scarecrow\'s Patch'],
  ],
  ropes: [[12, 18, 28], [31, 18, 28]],
  shelves: [
    [5, 16, 3], [9, 14, 3], [25, 16, 3], [29, 14, 4], [34, 12, 4], [39, 10, 3], [43, 12, 3], [30, 10, 3], [25, 8, 4], [53, 16, 3], [57, 14, 4], [63, 12, 4], [57, 11, 3], [66, 16, 3],
    [15, 26, 3], [19, 24, 4], [26, 26, 3], [32, 25, 3], [43, 26, 3], [47, 24, 4], [53, 25, 3], [58, 23, 3], [62, 25, 3],
  ],
  crackers: [[43, 18, 3], [22, 28, 4]],
  mushrooms: [[10, 18], [17, 18], [28, 18], [36, 18], [42, 18], [56, 18], [62, 18], [68, 18], [17, 28], [28, 28], [45, 28], [53, 28], [60, 28]],
  lanterns: [[4, 18], [24, 18], [39, 18], [48, 18], [66, 18], [14, 28], [33, 28], [41, 28], [57, 28]],
  doors: [{ kind: 'pink', x: 21, y: 14, high: 4 }, { kind: 'blue', x: 38, y: 24, high: 4 }],
  vents: [],
  chute: { x: 66, y: 28 },
  secrets: [{ wall: [7, 25, 1, 3], room: [2, 25, 5, 3] }],
  baby: [4.5, 28],
  signs: [[8, 11.6, 'SHHH'], [35, 7.6, 'POPCORN SOON'], [60, 9.4, 'OWLS ONLY'], [52, 22.4, 'NOT A FARMER']],
  candies: [[10.5, 14], [27, 8], [40.5, 10], [44.5, 12], [58.5, 11], [67.5, 16], [21, 24], [9.5, 28], [49, 24], [59.5, 23]],
  keys: [['pink', 33.5, 25], ['blue', 65, 12]],
  cubes: [[5.5, 16, 3], [14, 18, 2], [25.5, 16, 2], [30, 14, 3], [35, 12, 3], [30.5, 10, 2], [53.5, 16, 2], [58, 14, 3], [59, 18, 2], [15.5, 26, 2], [18, 28, 3], [26.5, 26, 2], [43.5, 26, 2], [53.5, 25, 2], [62.5, 25, 2], [49, 28, 3]],
  folk: [
    ['worker', 16, 18, 14, 18.5, -1], ['worker', 32, 18, 29.5, 35, 1], ['perch', 41, 18, 41, 41, -1], ['worker', 59, 18, 57, 61, 1], ['guard', 65, 18, 63.5, 65.2, -1],
    ['sleeper', 35.5, 12], ['worker', 20, 28, 18.5, 25, 1], ['perch', 29.8, 28, 29.8, 29.8, 1], ['worker', 48, 28, 46.5, 52, 1], ['guard', 62.5, 28, 61, 64.5, -1],
  ],
};

const CLOTHES = {
  name: 'The Patchwork Clothesline', look: 'line', night: true, glider: true, zips: true, cols: 84, rows: 35, start: 'Up on the washing lines! 👕 Hold jump to float on your patchwork parachute',
  rooms: [
    [2, 18, 16, 14, 'The Laundry Basket'], [18, 4, 40, 28, 'The Washing Lines'], [58, 4, 18, 12, 'The Tall Pole'], [58, 28, 4, 4, 'The Peg Gate'], [62, 19, 14, 13, 'The Drying Yard'],
  ],
  ropes: [],
  shelves: [
    [6, 30, 3], [10, 28, 3], [6, 26, 3], [10, 24, 3], [13, 22, 4], [22, 30, 4], [27, 28, 3], [22, 26, 4], [31, 27, 3], [35, 26, 4], [40, 24, 4], [45, 22, 4], [39, 20, 4], [33, 18, 4],
    [28, 16, 3], [22, 14, 4], [26, 12, 3], [20, 10, 4], [43, 14, 4], [48, 12, 3], [52, 10, 3], [36, 30, 3], [54, 28, 3], [63, 14, 3], [67, 12, 3], [71, 10, 4], [66, 8, 3], [64, 30, 2], [70, 25, 3], [67, 23, 2], [63, 22, 3],
  ],
  crackers: [], doors: [{ kind: 'pink', x: 60, y: 28, high: 4 }], keys: [['pink', 73.5, 10]],
  tracks: [
    { ways: [[[15.5, 22], [19, 22], [30, 26], [36.5, 26]]] },
    { ways: [[[21.5, 10], [25, 9], [36, 14], [44.5, 14]]] },
    { ways: [[[53.5, 10], [56, 10], [62, 16], [66, 16]]] },
  ],
  beams: [[0, 24], [1, 31], [1, 39.5], [2, 59.5]],
  movers: [{ from: [41, 29], to: [51.5, 29], wide: 2.6, period: 9, look: 'peg' }],
  beetles: [[30, 32], [46, 32], [68, 32]],
  mushrooms: [[13, 32], [24, 32], [35, 32], [52, 32], [70, 16], [73, 32], [65, 32]],
  lanterns: [[4, 32], [19, 32], [40, 32], [56, 32], [14, 22], [36, 26], [67, 16], [63, 32]],
  vents: [],
  chute: { x: 71, y: 32 },
  secrets: [{ wall: [76, 13, 1, 3], room: [77, 13, 5, 3] }],
  baby: [79.5, 16],
  signs: [[9, 19.6, 'MIND SOCKS'], [31, 5.6, 'HANG ON'], [49, 17, 'STILL DAMP'], [68, 5.4, 'TOP PEG']],
  candies: [[7.5, 26], [24, 26], [41, 20], [23.5, 14], [45.5, 14], [55.5, 28], [67.5, 8], [74.5, 16], [71.5, 25], [64.5, 22]],
  cubes: [[8, 32, 3], [6.5, 30, 2], [10.5, 24, 2], [22.5, 30, 3], [27.5, 28, 2], [40.5, 24, 3], [45.5, 22, 3], [33.5, 18, 3], [28.5, 16, 2], [26.5, 12, 2], [48.5, 12, 2], [36.5, 30, 2], [48, 32, 3], [63.5, 14, 2], [67.5, 12, 2], [67.5, 23, 1], [36, 11, 3]],
  folk: [
    ['worker', 25, 32, 22, 28, 1], ['worker', 37, 32, 33, 39, 1], ['guard', 50, 32, 48, 54.5, -1], ['sleeper', 46.5, 22], ['worker', 34, 18, 33.5, 36.5, 1],
    ['worker', 70, 16, 68.5, 73, 1], ['guard', 66.5, 32, 65, 69, 1],
  ],
};

const THEATER = {
  name: 'The Opossum Theater', look: 'stage', night: true, cloak: true, cols: 74, rows: 31, start: 'Welcome to the show! 🎭 It\'s all made of cardboard. Those crows aren\'t, though',
  rooms: [
    [2, 11, 14, 7, 'The Ticket Box'], [16, 6, 22, 12, 'The Stage'], [38, 14, 4, 4, 'The Stage Door'], [42, 4, 28, 14, 'Up in the Curtains'],
    [6, 22, 26, 6, 'Under the Stage'], [32, 24, 4, 4, 'The Velvet Rope'], [36, 21, 34, 7, 'The Dressing Rooms'],
  ],
  ropes: [[20, 18, 28]],
  shelves: [
    [5, 16, 3], [9, 14, 3], [22, 16, 2], [24, 14, 4], [19, 12, 3], [29, 12, 3], [33, 10, 3], [43, 16, 3], [47, 14, 3], [62, 12, 3], [66, 10, 3], [59, 9, 3], [54, 8, 3], [47, 8, 3],
    [9, 26, 3], [13, 24, 3], [24, 26, 3], [28, 24, 3], [39, 26, 2], [42, 25, 3], [47, 24, 3], [60, 26, 3], [64, 24, 3],
  ],
  crumbly: [[51, 8, 2]],
  crackers: [],
  levers: [{ kind: 'red', x: 26.5, y: 14 }, { kind: 'green', x: 48.5, y: 14 }, { kind: 'gold', x: 43.5, y: 25 }],
  chandeliers: [{ kind: 'red', x: 32.5, y: 18, top: 6 }, { kind: 'green', x: 57, y: 18, top: 4 }, { kind: 'gold', x: 53, y: 28, top: 21 }],
  movers: [{ from: [52, 13], to: [59.5, 13], wide: 2.8, period: 8, look: 'cloud' }],
  beetles: [[66, 18]],
  mushrooms: [[12, 18], [23, 18], [36, 18], [45, 18], [52, 18], [16, 28], [25, 28], [46, 28], [61, 28]],
  lanterns: [[4, 18], [17, 18], [37, 18], [43, 18], [63, 18], [9, 28], [22, 28], [32, 28], [37, 28], [59, 28]],
  doors: [{ kind: 'pink', x: 40, y: 14, high: 4 }, { kind: 'blue', x: 34, y: 24, high: 4 }],
  vents: [],
  chute: { x: 67, y: 28 },
  secrets: [{ wall: [5, 25, 1, 3], room: [2, 25, 3, 3] }],
  baby: [3.5, 28],
  signs: [[8, 12.6, 'PAY IN SOCKS'], [27, 7.6, 'CLAP NOW'], [56, 5.4, 'PAINTED SKY'], [62, 22.4, 'STARS ONLY']],
  candies: [[10.5, 14], [20.5, 12], [34.5, 10], [55.5, 8], [48.5, 8], [68.5, 18], [14.5, 24], [7.5, 28], [48.5, 24], [65.5, 24]],
  keys: [['pink', 29.5, 24], ['blue', 67.5, 10]],
  cubes: [[5.5, 16, 2], [8, 18, 3], [24.5, 14, 1], [29.5, 12, 2], [26, 18, 3], [43.5, 16, 2], [62.5, 12, 2], [59.5, 9, 2], [48, 18, 3], [9.5, 26, 2], [24.5, 26, 2], [28, 28, 3], [40, 28, 3], [60.5, 26, 2], [50, 28, 3]],
  folk: [
    ['worker', 13, 18, 10.5, 14.5, 1], ['guard', 31, 18, 30, 34.5, 1], ['worker', 33, 18, 31.5, 34.5, -1], ['guard', 56, 18, 54, 59.5, 1], ['guard', 58, 18, 55, 60, -1], ['sleeper', 60.5, 9],
    ['worker', 15, 28, 12.5, 18.5, 1], ['worker', 27, 28, 24.5, 30, -1], ['guard', 52, 28, 50, 56, 1], ['guard', 54, 28, 51, 56, -1], ['worker', 63.5, 28, 62.5, 65.5, 1],
  ],
};

const ATTIC = {
  name: 'The Burglar\'s Attic', look: 'attic', night: true, cloak: true, window: true, cols: 75, rows: 33, start: 'So THIS is where the odd socks go! 🧦 Keep out of the lamplight',
  rooms: [
    [2, 22, 20, 8, 'The Back Stairs'], [22, 20, 22, 10, 'The Sock Pile'], [44, 26, 4, 4, 'The Pink Door'], [48, 18, 20, 12, 'The Jar Shelves'],
    [6, 6, 24, 10, 'The Rafters'], [30, 12, 4, 4, 'The Blue Door'], [34, 4, 26, 12, 'The Round Window'],
  ],
  ropes: [[26, 16, 30]],
  shelves: [
    [6, 28, 3], [10, 26, 3], [15, 25, 3], [31, 28, 2], [28, 26, 3], [50, 28, 2], [52, 26, 3], [62, 28, 2], [64, 26, 3], [60, 24, 3], [54, 22, 3],
    [20, 14, 3], [16, 12, 3], [10, 10, 4], [7, 13, 2], [36, 14, 3], [53, 14, 2], [50, 12, 3],
  ],
  crumbly: [[57, 23, 3]],
  crackers: [[8, 16, 4]],
  levers: [{ kind: 'red', x: 29.5, y: 26 }, { kind: 'green', x: 53.5, y: 26 }, { kind: 'gold', x: 37.5, y: 14 }],
  lamps: [
    { kind: 'red', on: 0, x0: 34, x1: 39, y: 30, high: 7 }, { kind: 'red', on: 1, x0: 14, x1: 19, y: 16, high: 3.5 },
    { kind: 'green', on: 0, x0: 56, x1: 61, y: 30, high: 5 }, { kind: 'gold', on: 0, x0: 42, x1: 48, y: 16, high: 9 },
  ],
  mushrooms: [[12, 30], [18, 30], [25, 30], [41, 30], [54, 30], [65, 30], [12, 16], [22, 16], [40, 16], [50, 16]],
  lanterns: [[4, 30], [23, 30], [42, 30], [49, 30], [63, 30], [28, 16], [35, 16], [52, 16]],
  doors: [{ kind: 'pink', x: 46, y: 26, high: 4 }, { kind: 'blue', x: 32, y: 12, high: 4 }],
  vents: [],
  chute: { x: 55, y: 16 },
  secrets: [{ wall: [68, 27, 1, 3], room: [69, 27, 4, 3] }],
  baby: [71, 30],
  signs: [[12, 23.6, 'NOBODY HOME'], [33, 21.6, 'LEFT SOCKS'], [58, 19.6, 'GLOW JAM'], [20, 7.6, 'DUCK']],
  candies: [[11.5, 26], [16.5, 25], [41.5, 30], [55.5, 22], [61.5, 24], [66.5, 30], [17.5, 12], [12, 10], [51.5, 12], [58.5, 16]],
  keys: [['pink', 7.5, 16], ['blue', 65.5, 26]],
  cubes: [[8, 30, 3], [6.5, 28, 2], [15, 30, 3], [31.5, 28, 1], [36, 30, 3], [50.5, 28, 1], [58, 30, 3], [62.5, 28, 1], [57.5, 23, 2], [20.5, 14, 2], [10.5, 10, 1], [16, 16, 3], [7.5, 13, 1], [44, 16, 3], [53.5, 14, 1]],
  folk: [
    ['worker', 14, 30, 10, 17, 1], ['sleeper', 19.5, 30], ['worker', 31, 30, 28.5, 33, 1], ['guard', 51.5, 30, 50.5, 55, 1], ['sleeper', 60, 30], ['worker', 21, 16, 20, 24, 1], ['sleeper', 13, 10],
    ['perch', 40.2, 16, 40.2, 40.2, -1],
  ],
};

export const NIGHT = [HEDGES, CLOTHES, THEATER, ATTIC];
