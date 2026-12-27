// The sneaking levels, as maps (pure, no DOM): what's where in each part of the
// anthill. Everything is in tiles, y grows downwards, and a "floor" is the row
// under somebody's feet. nest.js has the rules, nestscene.js draws it.
//
// rooms: [x, y, wide, high, name] (the floor is the row under each one).
// ropes: [x, the floor they go down through, the floor at the bottom].
// shelves: [x, y, wide], and you can jump up through them. crackers: floors
// that crunch, unless you tiptoe. mushrooms: to duck behind. vents: [x, floor,
// how high they blow you]. cubes: [x, floor, how many]. folk: [kind, x, floor,
// walks from, to, facing].

const ANTHILL = {
  name: 'Into the Anthill', look: 'hill', cols: 69, rows: 37,
  rooms: [
    [2, 3, 17, 5, 'The Front Door'], [19, 5, 8, 3, 'Snore Corner'], [27, 3, 14, 9, 'The Big Hallway'],
    [41, 9, 6, 3, 'The Pink Door'], [47, 5, 18, 7, 'The Sugar Pantry'],
    [18, 15, 22, 5, 'The Nursery'], [12, 19, 6, 1, 'A Tiny Tunnel'], [4, 15, 8, 5, 'The Cosy Nook'],
    [40, 17, 8, 3, 'The Crossing'], [48, 13, 18, 9, 'The Mushroom Farm'],
    [44, 25, 22, 5, 'The Guard Room'], [36, 27, 8, 3, 'The Blue Door'], [8, 24, 28, 10, 'The Queen\'s Hall'],
  ],
  ropes: [[33, 12, 20], [64, 22, 30]],
  shelves: [
    [9, 6, 3], [28, 10, 2], [36, 8, 3], [52, 10, 3], [56, 8, 3], [5, 17, 2], [9, 17, 2],
    [51, 16, 4], [59, 16, 4], [50, 28, 3], [32, 32, 3], [11, 32, 3], [14, 30, 2], [17, 28, 6],
  ],
  crackers: [[23, 20, 5], [15, 34, 13]],
  mushrooms: [[13, 8], [29, 12], [38, 12], [49, 12], [55, 12], [61, 12], [30, 20], [8, 20], [44, 20], [50, 22], [61, 22], [47, 30], [54, 30], [60, 30], [13, 34], [30, 34]],
  lanterns: [[4, 8], [31, 12], [48, 12], [35, 20], [10, 20], [46, 20], [62, 30], [42, 30], [37, 30]],
  doors: [{ kind: 'pink', x: 44, y: 9, high: 3 }, { kind: 'blue', x: 40, y: 27, high: 3 }],
  vents: [[57, 22, 7]],
  chute: { x: 10, y: 34 },
  candies: [[10.5, 6], [37.5, 8], [57.5, 8], [63.5, 12], [23.5, 20], [10, 17], [61, 16], [51.5, 28], [22.5, 34], [20, 28]],
  keys: [['pink', 6, 17], ['blue', 52.5, 16]],
  cubes: [[6, 8, 3], [16, 8, 3], [24, 8, 2], [32, 10.6, 3], [42, 12, 2], [50, 12, 3], [52, 10, 3], [36, 20, 3], [19, 20, 2], [13, 20, 4], [5, 20, 3], [41, 20, 3], [51, 22, 3], [56.5, 19, 2], [59, 16, 1], [48, 30, 3], [57, 30, 3], [37.5, 30, 2], [32, 32, 3], [11, 32, 3], [14.5, 30, 1], [17, 28, 2]],
  folk: [
    ['worker', 16, 8, 13, 17.5, 1], ['sleeper', 23, 8], ['worker', 37, 12, 34, 40, 1],
    ['guard', 53, 12, 50, 57, 1], ['worker', 62, 12, 58.5, 63.5, -1],
    ['sleeper', 21, 20], ['sleeper', 26, 20], ['sleeper', 37, 20], ['worker', 7, 20, 5, 8, 1], ['worker', 43, 20, 41, 44, -1],
    ['worker', 53, 22, 49, 56, 1], ['guard', 60, 22, 58, 63, -1],
    ['guard', 57, 30, 52, 60, 1], ['worker', 48, 30, 45, 51.5, -1],
  ],
  queen: { x: 20, y: 34, room: [8, 24, 28, 10] },
};

/**
 * The Ant School. pegs: [x, floor], a cardboard ant costume hangs on each. In
 * one, ants think you're one of them, till you jump, pogo or squeeze through a
 * tiny tunnel: then it falls off. Teachers aren't so sure: keep marching while
 * they look. gates: only ants may come in (side: which way in is); anybody can leave.
 */
const SCHOOL = {
  name: 'The Ant School', look: 'school', start: 'Pssst! Dress up as an ant and march right past them 🐜', cols: 72, rows: 36,
  rooms: [
    [2, 3, 14, 5, 'The School Gate'], [16, 5, 10, 3, 'The Coat Pegs'], [26, 2, 17, 6, 'Marching Class'],
    [43, 5, 6, 3, 'The Pink Door'], [49, 3, 20, 9, 'The Canteen'],
    [18, 12, 26, 8, 'The Playground'], [15, 19, 3, 1, 'A Tiny Tunnel'], [3, 14, 12, 6, 'The Tuck Shop'],
    [44, 17, 9, 3, 'Line Up!'], [53, 15, 16, 7, 'The Gym'],
    [41, 25, 28, 7, 'The Library'], [34, 29, 7, 3, 'The Blue Door'], [5, 23, 29, 9, 'The Assembly Hall'],
  ],
  ropes: [[36, 8, 20], [65, 12, 22], [55, 22, 32]],
  shelves: [
    [10, 6, 3], [29, 6, 3], [33, 4, 3], [39, 6, 2], [49, 8, 4], [54, 10, 3], [60, 9, 5], [58, 6, 3],
    [22, 17, 3], [26, 15, 4], [31, 17, 2], [39, 17, 3], [5, 17, 3], [10, 17, 3],
    [56, 19, 3], [61, 17, 4], [44, 29, 3], [48, 27, 4], [59, 29, 3], [63, 27, 4],
    [8, 29, 3], [12, 27, 4], [22, 29, 4], [27, 27, 3],
  ],
  crackers: [[47, 32, 5], [58, 32, 6]],
  mushrooms: [[13, 8], [30, 8], [52, 12], [67, 12], [20, 20], [33, 20], [43, 20], [5, 20], [59, 22], [67, 22], [43, 32], [53, 32], [66, 32], [30, 32], [17, 32]],
  lanterns: [[4, 8], [24, 8], [47, 8], [34, 20], [12, 20], [52, 20], [63, 22], [56, 32], [35, 32]],
  doors: [{ kind: 'pink', x: 45, y: 5, high: 3 }, { kind: 'pink', x: 50, y: 17, high: 3 }, { kind: 'blue', x: 38, y: 29, high: 3 }],
  pegs: [[9, 8], [28, 8], [55, 12], [29, 20], [41, 20], [57, 22], [41, 32], [36, 32], [21, 32]],
  gates: [{ x: 18, y: 5, high: 3, side: 1 }, { x: 46, y: 17, high: 3, side: 1 }, { x: 33, y: 29, high: 3, side: -1 }],
  vents: [[25, 20, 6], [66, 22, 5]],
  chute: { x: 7, y: 32 },
  candies: [[11.5, 6], [34.5, 4], [60, 6], [67, 12], [28, 15], [6.5, 17], [63, 17], [50, 27], [65, 27], [14, 27]],
  keys: [['pink', 11.5, 17], ['blue', 67.5, 16.5]],
  cubes: [[5.5, 8, 3], [20, 8, 4], [29, 6, 3], [38, 8, 3], [49, 8, 3], [56, 12, 4], [61, 9, 3], [22, 17, 3], [25.5, 17, 1], [38, 20, 3], [39, 17, 3], [7, 20, 4], [47, 20, 3], [56, 19, 3], [60, 22, 3], [44, 29, 3], [47.5, 32, 4], [59, 29, 3], [59, 32, 4], [8, 29, 3], [22.5, 29, 3], [27, 27, 3], [24, 32, 4]],
  folk: [
    ['worker', 12, 8, 10.5, 12.5, 1], ['guard', 21, 8, 19.5, 22.5, -1], ['teacher', 40, 8, 37, 42, -1], ['sleeper', 32, 8],
    ['worker', 60, 12, 57, 64, 1], ['teacher', 53, 12, 50, 54, 1],
    ['worker', 23, 20, 21.5, 24, 1], ['worker', 31, 20, 27, 32, -1], ['guard', 48, 20, 47.2, 49, -1], ['sleeper', 8, 20],
    ['guard', 61, 22, 58, 62, 1], ['sleeper', 49.5, 32], ['teacher', 45, 32, 43, 46.5, 1], ['sleeper', 60.5, 32], ['worker', 65, 32, 64.5, 68, -1],
    ['guard', 28, 32, 24.5, 31.5, 1], ['teacher', 14, 32, 10, 19, 1], ['guard', 23, 32, 19.5, 24, -1],
  ],
};

/**
 * The Mine Carts. tracks: rails as [x, y] corners; get in a cart and off it
 * goes. ways: where it can end up (its lever chooses). crash: these rails just
 * stop, so be out by then! pace: this cart sets off when the one it's next to
 * gets that far, and rolls along beside it. beams: duck! [track, x].
 */
const MINE = {
  name: 'The Mine Carts', look: 'mine', start: 'The ants have a candy mine! Ride the carts to find all 10 🍬', cols: 85, rows: 36,
  rooms: [
    [2, 4, 14, 5, 'The Mine Office'], [16, 3, 24, 17, 'The Big Dig'], [40, 4, 12, 5, 'Crystal Corner'], [40, 11, 11, 3, 'The Secret Seam'],
    [52, 2, 20, 15, 'The Switchback'], [72, 3, 11, 4, 'The Gem Room'], [72, 10, 11, 5, 'The Pump Room'],
    [58, 20, 25, 8, 'The Rock Works'], [52, 25, 6, 3, 'The Pink Door'], [22, 21, 30, 12, 'The Broken Bridge'],
    [6, 21, 16, 4, 'The Cart Shed'], [2, 28, 20, 5, 'The Diamond Hall'],
  ],
  ropes: [[16, 9, 20], [52, 9, 17], [81, 15, 28], [51, 28, 33]],
  shelves: [
    [6, 7, 3], [9, 5, 3], [42, 7, 2], [45, 6, 3], [24, 17, 3], [29, 17, 4], [44, 12, 2],
    [77, 5, 3], [75, 13, 2], [78, 12, 2], [66, 25, 3], [70, 23, 4], [61, 24, 3], [57, 14, 3], [64, 13, 3],
    [28, 30, 3], [34, 30, 4], [42, 30, 3], [9, 23, 3], [13, 22, 3], [5, 31, 2], [11, 30, 4],
  ],
  crackers: [[24, 20, 5], [36, 33, 5]],
  mushrooms: [[11, 9], [20, 20], [31, 20], [47, 9], [48, 14], [55, 17], [67, 17], [81, 7], [76, 15], [64, 28], [73, 28], [79, 28], [27, 33], [33, 33], [45, 33], [17, 25], [16, 33]],
  lanterns: [[4, 9], [18, 20], [43, 9], [49, 9], [43, 14], [70, 17], [75, 7], [79, 15], [77, 28], [56, 28], [49, 33], [19, 25], [24, 33], [18, 33]],
  doors: [{ kind: 'pink', x: 56, y: 25, high: 3 }, { kind: 'blue', x: 20, y: 28, high: 5 }],
  vents: [[69, 28, 6]],
  chute: { x: 4, y: 33 },
  levers: [{ kind: 'red', x: 46.5, y: 6 }, { kind: 'green', x: 36.5, y: 20 }],
  tracks: [
    { lever: 'green', ways: [[[14.5, 9], [20, 9], [25, 13], [34, 13], [38, 9], [41.5, 9]], [[14.5, 9], [20, 9], [27, 14.5], [36, 14], [42, 14]]] },
    { lever: 'red', ways: [[[50.5, 9], [56, 9], [61, 11.5], [66, 11.5], [70, 15], [73.5, 15]], [[50.5, 9], [56, 9], [60, 7], [67, 7], [73.5, 7]]] },
    { crash: true, ways: [[[52.5, 28], [50, 28], [46, 26], [28, 26]]] },
    { pace: { of: 2, from: 8.7 }, ways: [[[42.5, 27], [28, 27], [24.5, 25], [20.5, 25]]] },
  ],
  beams: [[0, 30], [1, 58.5], [1, 64], [3, 26.3]],
  candies: [[10.5, 5], [32.5, 10.9], [31, 17], [45, 12], [78.5, 5], [79, 12], [72, 23], [36, 30], [14.5, 22], [13, 30]],
  keys: [['pink', 80, 7], ['blue', 10.5, 23]],
  cubes: [[6, 7, 3], [21, 20, 3], [24.5, 17, 2], [27, 12.6, 3], [35, 20, 1], [42, 9, 3], [45, 6, 1], [46, 14, 3], [57, 14, 3], [64, 13, 3], [61, 11.2, 4], [61, 6.6, 4], [60, 17, 4], [74, 7, 3], [75, 13, 2], [66, 25, 3], [61, 24, 3], [59, 28, 4], [28, 30, 3], [42, 30, 3], [36.5, 33, 4], [32, 25.4, 6], [10, 25, 4], [6, 33, 3], [9, 33, 3]],
  folk: [
    ['worker', 9, 9, 7, 10.5, 1], ['worker', 28, 20, 21.5, 30, 1], ['worker', 34, 20, 32.5, 35.5, -1], ['sleeper', 44.5, 9], ['sleeper', 46.5, 14],
    ['worker', 62, 17, 56.5, 66, 1], ['guard', 79, 7, 77, 80.5, -1], ['sleeper', 78, 15],
    ['guard', 71, 28, 65.5, 75, 1], ['worker', 62, 28, 59, 63.5, -1],
    ['guard', 39, 33, 34.5, 43.5, 1], ['worker', 30, 33, 28.5, 32, -1], ['worker', 13, 25, 8, 16, 1], ['guard', 11, 33, 7, 15, 1],
  ],
};

export const MAPS = [ANTHILL, SCHOOL, MINE];
