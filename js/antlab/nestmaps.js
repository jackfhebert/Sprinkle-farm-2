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

import { SKY } from './skymaps.js';
import { NIGHT } from './nightmaps.js';
import { SEA } from './seamaps.js';
import { TOYS } from './windmaps.js';
import { DROPS } from './dropmaps.js';
import { INKS } from './inkmaps.js';
import { DREAMS } from './dreammaps.js';
import { AIRS } from './airmaps.js';
import { SONGS } from './songmaps.js';
import { FEASTS } from './feastmaps.js';
import { DENS, GIANT, HOTS, SHOWS } from './denmaps.js';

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
  secrets: [{ wall: [26, 10, 1, 2], room: [19, 10, 7, 2] }],
  baby: [20.5, 12],
  signs: [[29.6, 6.6, 'WALK LEFT'], [5.5, 5.2, 'NO FARMERS']],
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
  secrets: [{ wall: [48, 10, 1, 2], room: [44, 10, 4, 2] }],
  baby: [45, 12],
  signs: [[51.4, 5.4, 'TRY THE WALL'], [22, 5.7, 'LEFT RIGHT'], [20.2, 26.4, 'BIG FEET']],
  alphabet: [59.2, 27],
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
  secrets: [{ wall: [15, 16, 1, 4], room: [6, 16, 9, 4] }],
  baby: [8, 20],
  signs: [[19.4, 16.2, 'GO WEST'], [4, 5.4, 'DUCK'], [79.4, 12.6, 'PULL IT']],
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
    ['worker', 9, 9, 7, 10.5, 1], ['worker', 28, 20, 21.5, 30, 1], ['worker', 34, 20, 32.5, 35.5, -1], ['sleeper', 46.5, 9], ['sleeper', 46.5, 14],
    ['worker', 62, 17, 56.5, 66, 1], ['guard', 79, 7, 77, 80.5, -1], ['sleeper', 78, 15],
    ['guard', 71, 28, 65.5, 75, 1], ['worker', 62, 28, 59, 63.5, -1],
    ['guard', 39, 33, 34.5, 43.5, 1], ['worker', 30, 33, 28.5, 32, -1], ['worker', 13, 25, 8, 16, 1], ['guard', 11, 33, 7, 15, 1],
  ],
};

/**
 * The Syrup Caves. dark: you only see by your jar of glow-bugs (ducking covers
 * it). syrup: it fills these pools up to a tide that comes and goes. crumbly:
 * shelves that don't last. movers: biscuits that slide from here to there and
 * back. beetles: jelly beetles, to bounce on. monster: he lives in the lake.
 */
const CAVES = {
  name: 'The Syrup Caves', look: 'caves', start: 'It\'s dark! Your glow-bugs light the way 🫙', cols: 84, rows: 39, dark: true,
  rooms: [
    [2, 3, 16, 6, 'The Lantern Room'], [18, 5, 14, 4, 'Drip Alley'], [32, 3, 14, 10, 'The Crumbly Climb'], [46, 7, 8, 6, 'The Pink Door'],
    [54, 3, 26, 10, 'The Upper Caves'], [2, 16, 14, 4, 'The Dry Dock'], [16, 17, 44, 18, 'The Syrup Lake'], [2, 30, 14, 5, 'The Sunken Cellar'],
    [60, 17, 6, 3, 'The Slippery Step'], [66, 15, 16, 8, 'The Beetle Grotto'], [62, 27, 20, 8, 'The Old Well'],
  ],
  ropes: [[36, 13, 25], [78, 13, 23], [79, 23, 35]],
  shelves: [[7, 6, 3], [38, 5, 4], [5, 17, 3], [24, 26, 4], [44, 25, 4], [56, 10, 3], [73, 8, 3], [68, 17, 4], [75, 31, 3], [64, 31, 4]],
  crumbly: [[34, 11, 2], [39, 9, 2], [34, 7, 2], [30, 23, 3], [38, 22, 2]],
  crackers: [[22, 9, 5], [70, 35, 3]],
  movers: [{ from: [61, 9], to: [70, 9], wide: 2.6, period: 11 }],
  mushrooms: [[12, 9], [29, 9], [33, 13], [43, 13], [57, 13], [66, 13], [74, 13], [12, 20], [63, 20], [68, 23], [75, 23], [77, 35], [66, 35]],
  lanterns: [[4, 9], [19, 9], [41, 13], [52, 13], [79, 13], [13, 20], [61, 20], [80, 23], [81, 35], [71, 35], [4, 35]],
  doors: [{ kind: 'pink', x: 49, y: 7, high: 6 }, { kind: 'pink', x: 65, y: 17, high: 3 }, { kind: 'blue', x: 73, y: 27, high: 8 }],
  syrup: { pools: [[16, 17, 44, 18], [2, 30, 14, 5]], high: 21, low: 32, period: 28 },
  monster: { x: 38, y: 30, room: [16, 17, 44, 18] },
  beetles: [[70.5, 23]],
  vents: [],
  chute: { x: 64, y: 35 },
  secrets: [{ wall: [31, 10, 1, 3], room: [21, 10, 10, 3] }],
  baby: [23, 13],
  signs: [[33.6, 10, 'DIG IN'], [57.6, 18.4, 'BOUNCE'], [8, 31.4, 'GLUG GLUG'], [64.4, 5, 'MIND THE GAP']],
  candies: [[8.5, 6], [39.5, 5], [57.5, 10], [74.5, 8], [26, 26], [46, 25], [50, 35], [6.5, 17], [70, 17], [66, 31]],
  keys: [['pink', 3.5, 20], ['blue', 6, 35]],
  cubes: [[7, 9, 3], [23, 9, 4], [34.5, 11, 1], [39.5, 9, 1], [34.5, 7, 1], [43, 13, 3], [61, 13, 4], [63, 7.6, 4], [22, 13, 5], [9, 20, 3], [30, 23, 3], [25, 35, 4], [38, 35, 5], [20, 29, 3], [54, 28, 3], [9, 35, 4], [72, 23, 3], [76, 31, 1], [69, 35, 2]],
  folk: [
    ['worker', 13, 9, 10, 16, 1], ['sleeper', 24.5, 9], ['worker', 38, 13, 34, 40, 1], ['guard', 60, 13, 56, 64, 1], ['worker', 72, 13, 68, 76, -1],
    ['worker', 8, 20, 5, 11, 1], ['sleeper', 72.5, 23], ['guard', 76, 23, 74.5, 78, 1], ['guard', 76, 35, 74.6, 79, 1], ['worker', 67.5, 35, 65.6, 69.5, 1],
  ],
};

/**
 * The Horde Factory. movers can be balloons or snowballs. pegs hold trench
 * coats here. drums: the band plays for `loud` seconds of every `period`, and
 * then nobody hears a thing. blasters: bubblegum, to stick ants down with.
 */
const FACTORY = {
  name: 'The Horde Factory', look: 'factory', start: 'So THIS is where the hordes come from! 🏭', cols: 86, rows: 38, costume: 'coat',
  rooms: [
    [2, 3, 14, 6, 'The Loading Bay'], [16, 3, 20, 15, 'The Balloon Hall'], [36, 3, 6, 5, 'The Pink Door'], [42, 2, 22, 9, 'The Snowball Run'],
    [64, 3, 20, 8, 'The Band Room'], [36, 14, 8, 4, 'The Coat Rail'], [44, 15, 20, 9, 'The Fitting Room'], [68, 15, 16, 9, 'The Paint Shop'],
    [44, 28, 38, 6, 'The Packing Line'], [40, 29, 4, 5, 'The Blue Door'], [6, 22, 34, 12, 'The Great Sweet Machine'],
  ],
  ropes: [[82, 11, 24], [57, 24, 34], [16, 9, 18]],
  shelves: [[7, 6, 3], [23, 8, 3], [29, 6, 2], [31, 13, 3], [57, 5, 3], [70, 8, 3], [76, 6, 3], [46, 21, 3], [59, 21, 4], [71, 20, 3], [75, 18, 4], [64, 31, 3], [70, 30, 3], [30, 31, 3], [10, 30, 3]],
  crumbly: [[27, 29, 2], [16, 28, 2]],
  crackers: [[67, 11, 7], [62, 34, 5]],
  movers: [
    { from: [20, 16], to: [20, 7], wide: 2.2, period: 10, look: 'balloon' }, { from: [33, 8], to: [33, 16], wide: 2.2, period: 9, look: 'balloon' },
    { from: [47, 9.2], to: [55, 9.2], wide: 1.6, period: 9, look: 'snowball' }, { from: [21, 27], to: [25, 27], wide: 2.6, period: 7 },
  ],
  mushrooms: [[12, 9], [26, 18], [44, 11], [62, 11], [75, 11], [42, 18], [50, 24], [61, 24], [70, 24], [80, 24], [54, 34], [68, 34], [78, 34], [46, 34], [34, 34], [24, 34], [14, 34]],
  lanterns: [[4, 9], [18, 18], [37, 8], [43, 18], [64, 11], [80, 11], [55, 24], [79, 24], [59, 34], [47, 34], [37, 34], [20, 34]],
  doors: [{ kind: 'pink', x: 39, y: 3, high: 5 }, { kind: 'blue', x: 41, y: 29, high: 5 }],
  pegs: [[38, 18], [40, 18], [52, 24]],
  gates: [{ x: 54, y: 15, high: 9, side: 1 }],
  drums: { period: 9, loud: 5 },
  blasters: [[50, 34], [73, 34], [35.5, 34]],
  vents: [],
  chute: { x: 8, y: 34 },
  secrets: [{ wall: [15, 14, 1, 4], room: [4, 14, 11, 4] }],
  baby: [6, 18],
  signs: [[18.6, 14, 'KNOCK KNOCK'], [73.5, 5, 'BOOM BOOM'], [49, 17.4, 'NICE HAT'], [30, 24.4, 'DO NOT LICK']],
  candies: [[8.5, 6], [24, 8], [32.5, 13], [51, 6], [77.5, 6], [73, 20], [47.5, 21], [71.5, 30], [23, 24.6], [11.5, 30]],
  keys: [['pink', 60.5, 21], ['blue', 77, 18]],
  cubes: [[6, 9, 3], [22, 18, 4], [29.5, 6, 1], [5, 18, 5], [36, 18, 2], [44.5, 11, 3], [47, 7.4, 4], [57, 5, 3], [67, 11, 6], [70, 8, 3], [45, 24, 4], [59, 24, 3], [71, 24, 4], [64, 31, 3], [62, 34, 5], [76, 34, 3], [30, 31, 3], [16, 34, 4], [27.5, 29, 1], [16.5, 28, 1]],
  folk: [
    ['worker', 12, 9, 9, 14, 1], ['balloon', 25, 18, 22, 29, 1], ['worker', 33, 18, 30, 35, -1],
    ['snowball', 50, 11, 46, 58, 1], ['snowball', 57, 11, 52, 61, -1], ['sleeper', 69, 11], ['sleeper', 72.5, 11], ['band', 77, 11, 74, 79, 1], ['band', 78.5, 11, 75.5, 80, 1],
    ['coat', 47, 24, 45, 51, 1], ['guard', 60, 24, 58.5, 63, 1], ['guard', 73, 24, 70, 77, 1], ['balloon', 76, 24, 72, 78, -1],
    ['guard', 52, 34, 49, 56, 1], ['sleeper', 64, 34], ['guard', 70, 34, 67.5, 74, 1], ['coat', 76, 34, 74.5, 80, -1],
    ['guard', 30, 34, 26, 35, -1], ['coat', 25, 34, 21.6, 29, 1], ['guard', 14, 34, 10, 18, 1],
  ],
};

/**
 * The Ant King's Throne. pieces: find these too, for the music box (at the
 * chute). The King can't sleep: he opens his eyes every `restless` seconds or so.
 */
const PALACE = {
  name: 'The Ant King\'s Throne', look: 'palace', start: 'Shh! The Ant King can\'t sleep. Find the 4 bits of his music box 🎵', cols: 88, rows: 40,
  rooms: [
    [2, 3, 16, 6, 'The Palace Steps'], [18, 3, 18, 8, 'The Long Gallery'], [36, 6, 8, 5, 'The Pink Door'], [44, 3, 20, 10, 'The Royal Kitchen'],
    [64, 9, 6, 4, 'The Towel Rail'], [70, 3, 16, 10, 'The Royal Bath'], [71, 13, 13, 6, 'Under the Bubbles'], [18, 15, 24, 8, 'The Treasure Room'],
    [42, 20, 4, 3, 'The Secret Stair'], [46, 17, 22, 8, 'The Royal Bedroom'], [57, 30, 13, 8, 'The Blue Door'], [6, 27, 51, 11, 'The Throne Room'],
  ],
  ropes: [[26, 11, 23], [66, 25, 38]],
  shelves: [[8, 6, 3], [21, 8, 3], [30, 7, 3], [47, 10, 3], [52, 8, 4], [58, 6, 3], [71, 11, 2], [74, 8, 3], [80, 6, 3], [20, 20, 3], [33, 19, 2], [39, 17, 2], [48, 22, 2], [60, 21, 3], [48, 34, 3], [43, 31, 3], [16, 34, 3], [10, 31, 3]],
  crumbly: [[36, 18, 2], [78, 8, 1]],
  crackers: [[56, 13, 5], [38, 38, 5]],
  movers: [{ from: [25, 18], to: [30.5, 18], wide: 2.4, period: 8 }],
  mushrooms: [[13, 9], [24, 11], [32, 11], [46, 13], [55, 13], [66, 13], [20, 23], [31, 23], [39, 23], [49, 25], [63, 25], [63, 38], [54, 38], [47, 38], [42, 38], [36, 38], [23, 38], [18, 38], [13, 38]],
  lanterns: [[4, 9], [34, 11], [43, 11], [62, 13], [70, 13], [28, 23], [44, 23], [65, 25], [68, 38], [55, 38], [21, 38]],
  doors: [{ kind: 'pink', x: 40, y: 6, high: 5 }, { kind: 'blue', x: 60, y: 30, high: 8 }],
  pegs: [[20, 11], [52, 13], [37, 23]],
  syrup: { pools: [[71, 13, 13, 6]], high: 13.5, low: 13.5, period: 9, bath: true },
  beetles: [[56, 25]],
  blasters: [[64, 38], [58, 25]],
  vents: [],
  chute: { x: 9, y: 38 },
  pieces: ['lid', 'comb', 'drum', 'crank'],
  queen: { x: 30, y: 38, room: [6, 27, 51, 11], king: true, restless: 8, far: 27 },
  secrets: [{ wall: [17, 19, 1, 4], room: [5, 19, 12, 4] }],
  baby: [7, 23],
  signs: [[20.4, 17.6, 'HELLO WALL'], [28, 5.4, 'I AM KING'], [77.5, 4.8, 'MIND THE DUCK'], [50, 29.6, 'SHHH']],
  candies: [[9.5, 6], [31.5, 7], [59.5, 6], [81.5, 6], [21, 20], [40, 17], [61.5, 21], [44.5, 31], [36.5, 38], [11.5, 31]],
  keys: [['pink', 34, 19], ['blue', 56, 19], ['drum', 54, 8], ['comb', 77.5, 19], ['crank', 28, 16.4], ['lid', 47, 25]],
  cubes: [[6, 9, 3], [21, 8, 3], [28, 11, 3], [47, 10, 3], [56, 13, 5], [66, 13, 2], [74, 8, 3], [73, 19, 3], [80, 19, 3], [22, 23, 3], [33, 23, 3], [6, 23, 6], [42.5, 23, 2], [51, 25, 4], [60, 25, 3], [63, 38, 1], [48, 34, 3], [38, 38, 5], [24, 38, 4], [16, 34, 3]],
  folk: [
    ['worker', 11, 9, 8, 15, 1], ['guard', 23, 11, 20, 25, 1], ['guard', 30, 11, 27.5, 32, -1], ['worker', 50, 13, 46.5, 54, 1], ['sleeper', 58, 13], ['worker', 54, 8, 52.3, 55.6, 1],
    ['guard', 24, 23, 21, 25.5, 1], ['guard', 34, 23, 30, 37, -1], ['sleeper', 41, 23], ['worker', 51, 25, 48, 54, 1], ['guard', 62, 25, 59, 64, -1],
    ['guard', 50, 38, 47, 53, -1], ['worker', 44, 38, 42.5, 46, 1], ['guard', 16, 38, 13, 19, 1],
  ],
};

export const HOMES = 6; // (the first six are under the anthill, and on its walk-around map)
export const MAPS = [ANTHILL, SCHOOL, MINE, CAVES, FACTORY, PALACE, ...SKY, ...NIGHT, ...SEA, ...TOYS, ...DROPS, ...INKS, ...DREAMS, ...AIRS, ...SONGS, ...FEASTS, ...DENS, ...SHOWS, GIANT, ...HOTS];
