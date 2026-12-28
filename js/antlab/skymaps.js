// The Wax Tax's adventure levels, as maps (pure, no DOM), like nestmaps.js. You're
// the farmer again, up in the bees' floating courthouse. On top of what's there:
//
// bees: they're bees, not ants, and the signs are in bee writing.
// glider: hold jump in the air and you glide down slowly.
// tubes: honey-tubes, as [x, floor] corners. Duck at one end, and out you pop at the other.
// costume 'mask' (with a choir): in a Buzz-Mask you're one of the choir. It
// stays on when you jump, but only move while they're singing! The updrafts
// blow in time with the song as well.
// An 'amber' key is the Wax-Melt Lantern: it melts every amber door.

const BEANSTALK = {
  name: 'Up the Sticky Beanstalk', look: 'sky', bees: true, glider: true, cols: 54, rows: 59, start: 'Up, up, up! 🌱 The bees\' courthouse is in the clouds',
  rooms: [[2, 3, 42, 15, 'The Flower Top'], [2, 18, 42, 13, 'The Windy Middle'], [2, 31, 42, 13, 'The Big Leaves'], [2, 44, 42, 12, 'The Garden']],
  ropes: [[23, 44, 56], [17, 31, 44], [24, 18, 31], [21, 8, 18]],
  shelves: [
    [6, 53, 3], [36, 53, 3], [10, 50, 4], [32, 50, 4], [39, 49, 4], [27, 47, 3], [15, 44, 8], [24, 44, 5],
    [12, 41, 3], [30, 41, 4], [6, 38, 5], [36, 38, 6], [12, 35, 3], [31, 35, 3], [12, 31, 5], [18, 31, 9],
    [38, 29, 4], [5, 28, 4], [9, 25, 3], [29, 27, 4], [35, 24, 4], [3, 22, 5], [14, 21, 3], [17, 18, 7], [25, 18, 7],
    [11, 15, 4], [33, 15, 4], [5, 12, 5], [37, 12, 5], [12, 9, 3], [30, 9, 4], [17, 8, 4], [22, 8, 6],
  ],
  crackers: [], doors: [], keys: [],
  beetles: [[41, 56], [4, 56]],
  vents: [[39, 38, 8], [7, 38, 9]],
  movers: [{ from: [34, 21], to: [39, 21], wide: 2.6, period: 8 }],
  mushrooms: [[11, 56], [33, 56], [16, 44], [27, 44], [22, 31], [28, 18], [19, 18]],
  lanterns: [[7, 56], [25, 44], [13, 31], [37, 38], [36, 24], [26, 18], [18, 8]],
  chute: { x: 26, y: 8 },
  secrets: [{ wall: [44, 53, 1, 3], room: [45, 53, 6, 3] }],
  baby: [48.5, 56],
  signs: [[15, 53.4, 'LOOK UP'], [20.5, 41, 'DEW BOUNCE'], [28, 15.4, 'NEARLY THERE']],
  candies: [[37.5, 53], [40.5, 49], [8.5, 38], [40, 29], [6.5, 28], [37.5, 24], [4.5, 22], [40.5, 12], [6.5, 12], [32.5, 9]],
  cubes: [[14, 56, 4], [28, 56, 3], [10.5, 50, 3], [32.5, 50, 3], [19, 44, 3], [30.5, 41, 3], [12.5, 35, 2], [19, 31, 3], [29.5, 27, 3], [9.5, 25, 2], [36.5, 20.4, 1], [29, 18, 3], [11.5, 15, 3], [33.5, 15, 3], [22.5, 8, 3]],
  folk: [
    ['worker', 17, 56, 13, 21, 1], ['worker', 30, 56, 26, 35, -1], ['sleeper', 20.5, 44], ['sleeper', 10, 38], ['worker', 20.5, 31, 19, 25.5, 1],
    ['sleeper', 40.5, 38], ['worker', 29.5, 18, 28, 31.5, -1], ['sleeper', 34.5, 15],
  ],
};

const POST = {
  name: 'The Hex-Script Post Office', look: 'post', bees: true, glider: true, cols: 72, rows: 35, start: 'So many letters! 📯 Duck into a honey-tube, and whoosh!',
  rooms: [
    [2, 3, 16, 6, 'The Front Counter'], [18, 6, 3, 3, 'The Pink Door'], [21, 3, 18, 6, 'The Sorting Room'], [2, 13, 22, 7, 'The Parcel Shelves'],
    [28, 13, 20, 7, 'The Poster Room'], [52, 3, 18, 8, 'The Stamp Room'], [53, 15, 17, 6, 'The Lost Letters'],
    [2, 25, 26, 7, 'The Honey Vats'], [32, 26, 20, 6, 'The Night Mail'], [52, 28, 4, 4, 'The Blue Door'], [56, 25, 14, 7, 'The Mail Chute'],
  ],
  ropes: [],
  shelves: [
    [6, 6, 3], [24, 6, 3], [31, 5, 3], [35, 7, 3], [6, 17, 3], [10, 15, 3], [15, 17, 4], [32, 17, 3], [42, 17, 3], [55, 8, 3], [59, 6, 4], [64, 8, 3],
    [57, 18, 3], [62, 18, 2], [7, 29, 3], [11, 27, 4], [18, 29, 4], [37, 29, 3], [42, 29, 4], [60, 29, 3], [64, 27, 3],
  ],
  crackers: [[40, 32, 5]],
  tubes: [
    [[14.5, 9], [14.5, 11], [4.5, 11], [4.5, 20]], [[21.5, 20], [21.5, 22], [30.5, 22], [30.5, 20]], [[46.5, 20], [46.5, 22], [50.5, 22], [50.5, 12], [54.5, 12], [54.5, 11]],
    [[67.5, 11], [67.5, 21]], [[55.5, 21], [55.5, 23.5], [49.5, 23.5], [49.5, 32]], [[33.5, 32], [33.5, 33.5], [26.5, 33.5], [26.5, 32]], [[4.5, 32], [4.5, 22], [12.5, 22], [12.5, 20]],
    [[37.5, 9], [37.5, 20]],
  ],
  mushrooms: [[10, 9], [28, 9], [34, 9], [8, 20], [17, 20], [35, 20], [43, 20], [58, 11], [64, 11], [59, 21], [63, 21], [8, 32], [15, 32], [22, 32], [38, 32], [47, 32], [62, 32]],
  lanterns: [[4, 9], [22, 9], [6, 20], [32, 20], [56, 11], [65, 21], [51, 32], [24, 32], [58, 32]],
  doors: [{ kind: 'pink', x: 19, y: 6, high: 3 }, { kind: 'blue', x: 54, y: 28, high: 4 }],
  vents: [[16, 32, 6]],
  chute: { x: 67, y: 32 },
  secrets: [{ wall: [27, 17, 1, 3], room: [25, 17, 2, 3] }],
  baby: [26, 20],
  alphabet: [39, 16.4], hexes: true,
  signs: [[8, 4.4, 'PLEASE QUEUE'], [66, 5.4, 'THIS WAY DOWN'], [14, 26.2, 'HOT HONEY'], [29.9, 15, 'TRY THE WALL'], [28, 4.4, 'SORT IT OUT']],
  candies: [[7.5, 6], [32.5, 5], [11.5, 15], [43.5, 17], [61, 6], [58.5, 18], [12.5, 27], [19.5, 29], [43.5, 29], [65.5, 27]],
  keys: [['pink', 63, 18], ['blue', 25.5, 6]],
  cubes: [[8, 9, 3], [29, 9, 4], [35.5, 7, 2], [6.5, 17, 2], [15.5, 17, 3], [9, 20, 3], [32.5, 17, 2], [39, 20, 4], [55.5, 8, 2], [60, 11, 3], [64.5, 8, 2], [60, 21, 3], [9, 32, 4], [7.5, 29, 2], [40, 32, 4], [37.5, 29, 2], [60.5, 29, 2]],
  folk: [
    ['worker', 11, 9, 9, 13, 1], ['worker', 26, 9, 24, 30, 1], ['sleeper', 33, 9], ['worker', 14, 20, 9.5, 19, 1], ['worker', 40, 20, 37, 44, 1], ['guard', 61, 11, 59.5, 65.5, -1],
    ['worker', 61.5, 21, 58, 63.5, 1], ['worker', 12, 32, 9, 20, 1], ['guard', 43, 32, 39, 46, 1], ['sleeper', 36, 32], ['guard', 63, 32, 60.5, 65.5, -1],
  ],
};

const CHOIR = {
  name: 'The Drone Choir Loft', look: 'choir', bees: true, glider: true, costume: 'mask', cols: 72, rows: 32, start: 'Shh, choir practice! 🎶 Find a Buzz-Mask, and only move while they SING',
  rooms: [
    [2, 20, 14, 9, 'The Cloakroom'], [16, 16, 22, 13, 'The Low Choir'], [38, 24, 4, 5, 'The Pink Door'], [42, 12, 20, 17, 'The Bell Tower'],
    [16, 3, 46, 9, 'The High Choir'], [13, 9, 3, 3, 'The Blue Door'], [2, 4, 11, 8, 'The Organ Loft'],
  ],
  ropes: [[31, 12, 29]],
  shelves: [
    [6, 26, 3], [11, 24, 3], [18, 26, 3], [25, 22, 4], [18, 20, 4], [33, 25, 3], [35, 22, 2], [34, 20, 3], [44, 26, 3], [50, 21, 4], [57, 24, 3], [44, 17, 3], [57, 16, 4],
    [42, 12, 4], [48, 12, 3], [54, 12, 2], [59, 12, 3], [19, 9, 3], [23, 6, 4], [35, 9, 3], [39, 7, 3], [50, 6, 4], [54, 9, 2], [58, 8, 3], [4, 9, 3], [8, 7, 3],
  ],
  crackers: [],
  drums: { period: 8, loud: 5 }, choir: true,
  pegs: [[8, 29], [14, 29], [28, 12], [43, 29], [35, 29]],
  gates: [{ x: 16, y: 16, high: 13, side: 1 }],
  vents: [[23, 29, 9], [47, 29, 14], [55, 29, 16]],
  mushrooms: [[12, 29], [21, 29], [33, 29], [46, 29], [59, 29], [19, 12], [37, 12], [25, 12]],
  lanterns: [[4, 29], [19, 29], [36, 29], [44, 29], [61, 29], [33, 12], [17, 12], [11, 12]],
  doors: [{ kind: 'pink', x: 40, y: 24, high: 5 }, { kind: 'blue', x: 14, y: 9, high: 3 }],
  chute: { x: 4, y: 12 },
  secrets: [{ wall: [62, 26, 1, 3], room: [63, 26, 6, 3] }],
  baby: [66, 29],
  signs: [[7, 22, 'HUM ALONG'], [27, 18, 'SING UP'], [52, 14.6, 'DING DONG'], [31, 4.4, 'NO WHISTLING']],
  candies: [[12.5, 24], [19.5, 20], [27, 22], [45.5, 17], [52, 21], [59, 16], [25, 6], [40.5, 7], [52, 6], [9.5, 7]],
  keys: [['pink', 35.5, 20], ['blue', 59.5, 8]],
  cubes: [[6.5, 26, 2], [18.5, 26, 2], [25, 29, 4], [44.5, 26, 2], [49, 29, 4], [57.5, 24, 2], [47, 21, 1], [19.5, 9, 2], [35.5, 9, 2], [21, 12, 4], [39, 12, 2], [42.5, 12, 3], [59.5, 12, 1], [6, 12, 3]],
  folk: [
    ['worker', 26, 29, 24.5, 30, 1], ['guard', 21, 29, 20.5, 22.5, -1], ['worker', 28, 22, 25.5, 28.5, 1], ['guard', 51, 29, 49, 54, 1], ['worker', 58, 29, 56.5, 59.5, -1],
    ['worker', 22, 12, 20, 26, 1], ['guard', 37, 12, 34.5, 41, -1], ['worker', 44, 12, 42.5, 45.5, 1],
  ],
};

const VAULT = {
  name: 'The Empty Vault', look: 'vault', bees: true, glider: true, cols: 68, rows: 46, start: 'The Queen Bee\'s vault. It\'s so quiet... drip... drip... 💧',
  rooms: [
    [2, 3, 16, 6, 'The Golden Gate'], [18, 3, 22, 12, 'The Empty Shelves'], [40, 9, 4, 6, 'The Amber Door'], [44, 3, 20, 12, 'The Coin Hall'],
    [2, 20, 18, 8, 'The Drippy Stairs'], [20, 22, 3, 6, 'More Amber'], [23, 20, 21, 8, 'The Quiet Hall'], [44, 24, 4, 4, 'The Blue Door'], [48, 20, 16, 8, 'The Honey Press'],
    [8, 32, 52, 12, 'The Flooded Basement'],
  ],
  ropes: [[6, 9, 28], [61, 15, 28], [33, 28, 41]],
  shelves: [
    [8, 6, 3], [18, 12, 3], [22, 10, 3], [27, 8, 4], [34, 6, 4], [33, 12, 3], [47, 12, 3], [51, 9, 4], [57, 7, 4], [9, 25, 3], [14, 23, 3], [27, 25, 3], [35, 24, 4], [51, 25, 3], [55, 23, 4],
    [12, 36, 4], [50, 36, 9], [22, 38, 3],
  ],
  crumbly: [[39, 36, 2], [19, 36, 2]],
  crackers: [[26, 15, 4], [36, 28, 4]],
  movers: [{ from: [47, 42], to: [47, 35], wide: 2.2, period: 7, look: 'bubble' }, { from: [43, 35], to: [43, 42], wide: 2.2, period: 9, look: 'bubble' }, { from: [28, 42], to: [28, 35], wide: 2.2, period: 8, look: 'bubble' }],
  syrup: { pools: [[8, 32, 52, 12]], high: 37, low: 39, period: 20, fizzy: true },
  mushrooms: [[12, 9], [21, 15], [37, 15], [47, 15], [56, 15], [12, 28], [17, 28], [26, 28], [41, 28], [51, 28], [58, 28]],
  lanterns: [[4, 9], [24, 15], [45, 15], [4, 28], [24, 28], [49, 28], [34, 28], [13, 36], [51, 36]],
  doors: [{ kind: 'amber', x: 42, y: 9, high: 6 }, { kind: 'amber', x: 21, y: 22, high: 6 }, { kind: 'blue', x: 46, y: 24, high: 4 }],
  vents: [],
  chute: { x: 57, y: 36 },
  secrets: [{ wall: [17, 12, 1, 3], room: [10, 12, 7, 3] }],
  baby: [12.5, 15],
  signs: [[30, 4.6, 'ALL GONE'], [53, 5, 'COUNT TWICE'], [10, 21.4, 'WET FLOOR'], [55, 33.4, 'OH DEAR']],
  candies: [[9.5, 6], [36, 6], [52.5, 9], [59, 7], [15.5, 23], [37, 24], [57, 23], [13, 36], [23.5, 44], [40, 36]],
  keys: [['amber', 29, 8], ['blue', 48.5, 12]],
  cubes: [[8, 9, 3], [18.5, 12, 2], [22.5, 10, 2], [33.5, 12, 2], [29, 15, 4], [50, 15, 4], [13, 15, 3], [8, 28, 3], [9.5, 25, 2], [29, 28, 3], [27.5, 25, 2], [53, 28, 3], [51.5, 25, 2], [30, 43, 4], [40, 43, 4], [15, 43, 3], [52, 36, 3]],
  folk: [['sleeper', 14, 9], ['guard', 30, 15, 26, 35, 1], ['guard', 52, 15, 48.5, 58, 1], ['sleeper', 10.5, 28], ['worker', 29, 28, 27, 31, 1], ['sleeper', 39, 28], ['guard', 55, 28, 52, 57, -1]],
};

export const SKY = [BEANSTALK, POST, CHOIR, VAULT];
