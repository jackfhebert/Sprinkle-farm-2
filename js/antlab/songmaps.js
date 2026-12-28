// The Grand Orchestra of the Cracked Moon's adventure levels, as maps (pure, no DOM), like nestmaps.js.
// What's special in them (forks, organ pipes, clock hands, bells, powder puffs, the duet) is in nestmusic.js.

const prongs = [[12, 20, 1, 0], [22, 18, 1, 0.3], [32, 16, 1, 0.6], [48, 18, 1, 0], [58, 16, 1, 0.3], [70, 14, -1, 0], [59, 12, -1, 0.3], [48, 10, -1, 0.6], [37, 9, -1, 0.9], [26, 9, -1, 0.2]];
const BRIDGE = {
  name: 'The Tuning-Fork Bridge', look: 'prongs', wet: true, music: true, cols: 82, rows: 36, start: 'Listen... hmmmMMM! 🎵 Jump when the golden fork SHIMMERS, and it flings you across',
  rooms: [[2, 4, 78, 28, 'The Tuning-Fork Bridge']],
  posts: [[2, 20, 9, 12], [42, 18, 6, 14], [68, 14, 12, 18]], ropes: [[11, 20, 32], [41, 18, 32], [67, 14, 32]],
  prongs, shelves: [...prongs.filter(([x]) => x !== 70).map(([x, y]) => [x, y, 3]), [3, 10, 14], [25, 27, 4], [53, 26, 4], [18, 29, 3], [75, 11, 4], [60, 29, 3]],
  movers: [], crackers: [], beetles: [], vents: [], rollers: [{ kind: 'note', every: 8, speed: 2.2, pts: [[64, 32], [44, 32]] }, { kind: 'note', every: 9, speed: 2, pts: [[38, 32], [14, 32]] }],
  mushrooms: [[7, 20], [45, 18], [74, 14], [20, 32], [57, 32], [10, 10]],
  lanterns: [[3, 20], [43, 18], [73, 14], [14, 10], [36, 32]],
  doors: [], keys: [], chute: { x: 5, y: 10 },
  secrets: [{ wall: [80, 11, 1, 3], room: [81, 11, 1, 3] }], baby: [81, 14],
  signs: [[7, 16, 'HMMM'], [15.4, 16, 'WAIT FOR IT'], [45, 14, 'HALF WAY'], [74, 7.4, 'BACK AGAIN'], [9, 6.6, 'BRAVO']],
  candies: [[18.5, 16], [28.5, 14], [38.5, 14], [54, 14.6], [64.5, 13], [76.5, 11], [55, 8], [26.5, 27], [54.5, 26], [32, 7]],
  cubes: [[5, 20, 2], [23, 18, 1], [33, 16, 1], [46, 18, 1], [59, 16, 1], [49, 10, 1], [38, 9, 1], [61, 29, 1], [19, 29, 1], [16, 32, 3], [50, 32, 3], [12, 10, 1]],
  folk: [['worker', 25, 32, 22, 30, 1], ['worker', 52, 32, 47, 55, -1], ['sleeper', 63, 32], ['guard', 77, 14, 75, 79, 1], ['sleeper', 8.5, 10]],
};

/** Each rank of pipes: up it goes, one after another, to the next landing. */
const P = 5.6, pipes = [
  [24, 76, -P, 0], [19, 72, -P, 2], [14, 68, -P, 4],
  [12, 64, P, 1], [17, 60, 0, 3], [17, 56, P, 5], [9, 58, 0, 0],
  [27, 52, -P, 2], [22, 48, P, 4], [27, 44, -P, 6], [22, 40, -P, 0], [35, 52, 0, 6],
  [3, 36, P, 1], [8, 32, P, 3], [13, 28, P, 5], [18, 24, P, 7], [12, 36, 0, 5],
  [33, 20, -P, 0], [28, 16, P, 2], [33, 12, -P, 4],
];
const ORGAN = {
  name: 'The Brass-Section Pipe Organ', look: 'organ', wet: true, music: true, cols: 41, rows: 80, start: 'Do, re, mi, fa! 🎺 Stand on a pipe, and wait for its PUFF. Ride the tune all the way up',
  rooms: [[3, 3, 35, 73, 'The Pipe Organ']], posts: [], ropes: [], pipes,
  shelves: [...pipes.filter((q) => q[1] < 76 && ![[12, 64], [27, 52], [35, 52], [12, 36], [3, 36], [33, 20]].some(([x, y]) => q[0] === x && q[1] === y)).map(([x, y]) => [x, y, 2]), [3, 64, 11], [23, 52, 15], [3, 36, 16], [23, 20, 1], [24, 20, 14], [9, 8, 22], [3, 58, 3], [34, 47, 4], [30, 72, 4], [34, 69, 4], [11, 31, 1], [33, 32, 4], [27, 34, 3]],
  movers: [], crackers: [], beetles: [], vents: [], rollers: [{ kind: 'note', every: 9, speed: 2, pts: [[36, 76], [28, 76]] }],
  mushrooms: [[10, 76], [8, 64], [32, 52], [7, 36], [28, 20], [25, 8]],
  lanterns: [[4, 76], [5, 64], [31, 52], [16, 36], [36, 20], [22, 8]],
  doors: [], keys: [], chute: { x: 11, y: 8 }, organist: [16, 8],
  secrets: [{ wall: [38, 73, 1, 3], room: [39, 73, 1, 3] }], baby: [39, 76],
  signs: [[8, 71, 'DO RE MI'], [7, 60, 'TOOT'], [33, 48.4, 'BASS'], [14, 33, 'UP WE GO'], [31, 9, 'TREBLE'], [23, 4.6, 'TA DA']],
  candies: [[35.5, 69], [17, 67], [4.5, 58], [22.5, 53.4], [36, 47], [25.5, 43], [13, 31], [35, 32], [23, 21.6], [33.5, 15]],
  cubes: [[7, 76, 2], [16, 76, 2], [31, 72, 2], [7, 64, 1], [18, 60, 1], [29, 52, 1], [23, 48, 1], [10, 36, 1], [14, 28, 1], [28, 34, 1], [26, 20, 1], [30, 20, 1], [28, 8, 2], [19, 8, 1]],
  folk: [['worker', 13, 76, 11, 18, 1], ['sleeper', 10.5, 64], ['sleeper', 34, 52], ['guard', 9.5, 36, 8, 12, 1], ['worker', 26, 20, 25, 31, 1], ['sleeper', 28.5, 8]],
};

const METRONOME = {
  name: 'The Shattered Metronome', look: 'tempo', wet: true, music: true, cols: 58, rows: 62, start: 'Tick! Tock! ⏰ Hop on the giant clock hand. It moves one hour at a time',
  rooms: [[3, 4, 52, 54, 'The Shattered Metronome']], posts: [], ropes: [[27, 38, 58], [38, 20, 38]],
  movers: [
    { tick: [14, 47, 8, 1, 6], wide: 3 }, { tick: [47, 29, 8, -1, 6], wide: 3 }, { tick: [9, 14, 5, 1, 6], wide: 2.6 },
    { swing: [33, 21, 17.6, 0.42], period: 5.4, wide: 3 }, { swing: [23, 3, 17.6, 0.42], period: 5.4, phase: 0.5, wide: 3 }, { swing: [39, 40, 15, 0.4], period: 4.8, wide: 3 },
  ],
  weights: [[21, 58, 0.55], [24, 58, 1], [44, 38, 0.55], [51, 38, 1], [9, 20, 0.55], [13, 20, 1]],
  keys: [['do', 52.5, 50], ['mi', 5.5, 43], ['so', 53, 27], ['ti', 26, 9]], shards: ['do', 'mi', 'so', 'ti'],
  shelves: [[16, 39, 10], [28, 39, 0], [40, 38, 15], [30, 20, 8], [39, 20, 6], [3, 20, 13], [11, 9, 36], [48, 53, 7], [3, 45, 3], [48, 50, 7], [52, 27, 3], [31, 55, 3], [3, 31, 4], [8, 34, 4], [41, 16, 3], [36, 13, 3]].filter((q) => q[2]),
  crackers: [], beetles: [], vents: [], rollers: [{ kind: 'cog', every: 9, speed: 2, pts: [[46, 58], [30, 58]] }],
  mushrooms: [[8, 58], [19, 39], [48, 38], [34, 20], [5, 20], [28, 9]],
  lanterns: [[4, 58], [23, 39], [53, 38], [32, 20], [3, 20], [18, 9]],
  doors: [], chute: { x: 43, y: 9 }, statue: [38, 9],
  secrets: [{ wall: [55, 55, 1, 3], room: [56, 55, 1, 3] }], baby: [56, 58],
  signs: [[22.6, 54, 'SLOW OR FAST'], [21, 35, 'MIND THE GAP'], [47, 34, 'TICK TOCK'], [9, 16.6, 'NEARLY'], [32, 5.4, 'ENCORE']],
  candies: [[14, 37], [32.5, 55], [50, 53], [33, 37.6], [9.5, 34], [47, 19], [23, 19.4], [42.5, 16], [4.5, 31], [5, 12]],
  cubes: [[11, 58, 2], [35, 58, 2], [50, 58, 3], [17, 39, 1], [51, 50, 1], [45, 38, 2], [5, 31, 1], [36, 20, 1], [6, 20, 2], [37, 13, 1], [22, 9, 2], [32, 9, 1]],
  folk: [['worker', 40, 58, 36, 48, 1], ['sleeper', 15.5, 58], ['sleeper', 47, 38], ['worker', 41.5, 20, 40, 43, 1], ['guard', 31, 9, 27, 35, 1]],
};

const BELFRY = {
  name: 'The Mute Moth Belfry', look: 'belfry', wet: true, music: true, hush: true, cols: 46, rows: 66, start: '. . . . . 🤫',
  rooms: [[3, 4, 40, 58, 'The Mute Moth Belfry']], posts: [], ropes: [],
  bells: [{ kind: 'cherry', x: 37, y: 59.4 }, { kind: 'lemon', x: 8, y: 42.2 }, { kind: 'sky', x: 40, y: 25.4 }, { kind: 'mint', x: 11, y: 10.6 }],
  zones: [[48, 99, 'cherry'], [34, 48, 'lemon'], [20, 34, 'sky'], [-9, 20, 'mint']],
  spans: [
    { kind: 'cherry', shelf: [30, 59, 3] }, { kind: 'cherry', shelf: [25, 56, 3] }, { kind: 'cherry', shelf: [20, 53, 3] }, { kind: 'cherry', shelf: [25, 50, 3] },
    { kind: 'lemon', shelf: [14, 45, 3] }, { kind: 'lemon', shelf: [19, 42, 3] }, { kind: 'lemon', shelf: [24, 39, 3] }, { kind: 'lemon', shelf: [19, 36, 3] },
    { kind: 'sky', shelf: [32, 31, 3] }, { kind: 'sky', shelf: [27, 28, 3] }, { kind: 'sky', shelf: [22, 25, 3] }, { kind: 'sky', shelf: [17, 22, 3] },
    { kind: 'mint', shelf: [17, 14, 3] }, { kind: 'mint', shelf: [22, 11, 3] }, { kind: 'mint', shelf: [27, 9, 3] },
  ],
  shelves: [[3, 48, 21], [28, 48, 15], [3, 34, 15], [22, 34, 21], [3, 20, 13], [21, 20, 22], [31, 8, 12], [3, 45, 4], [36, 45, 3], [40, 42, 3], [10, 31, 3], [5, 29, 3], [37, 31, 3], [38, 28, 5], [32, 17, 3], [37, 15, 4], [5, 59, 3], [9, 56, 4], [6, 13, 9], [3, 16, 3]],
  movers: [], crackers: [], beetles: [], vents: [], rollers: [],
  mushrooms: [[15, 62], [17, 48], [32, 48], [27, 34], [35, 34], [12, 20], [25, 20]],
  lanterns: [[4, 62], [30, 48], [6, 34], [23, 20], [34, 8]],
  doors: [], keys: [], chute: { x: 40, y: 8 },
  secrets: [{ wall: [43, 59, 1, 3], room: [44, 59, 1, 3] }], baby: [44, 62],
  signs: [[12, 58.4, 'SHHH'], [33, 44, 'STILL SHHH'], [13, 27, 'PULL'], [29, 16, 'LISTEN'], [36.5, 4.8, 'LA LA LA']],
  candies: [[10.5, 56], [21.5, 53], [41.5, 42], [4.5, 45], [25.5, 39], [6.5, 29], [23.5, 25], [38.5, 15], [4.5, 16], [23.5, 11]],
  cubes: [[8, 62, 3], [24, 62, 3], [6, 59, 1], [37, 45, 1], [12, 48, 2], [36, 48, 2], [11, 31, 1], [30, 34, 2], [41, 28, 1], [33, 17, 1], [6, 20, 2], [31, 20, 2], [28, 9, 1], [32, 8, 1]],
  folk: [['worker', 22, 62, 18, 32, 1], ['worker', 38, 48, 34, 41, -1], ['worker', 10, 48, 6, 15, 1], ['sleeper', 31.5, 34], ['worker', 38, 34, 36, 41, 1], ['sleeper', 9.5, 20], ['guard', 34, 20, 29, 40, 1], ['sleeper', 37.5, 8]],
};

const GREEN = {
  name: 'The Maestro\'s Green Room', look: 'green', wet: true, music: true, costume: 'star', ending: 'duet', cols: 88, rows: 30, start: 'We\'re BACKSTAGE! 🎩 Land on a powder puff, and... aah... aaah...',
  rooms: [[2, 18, 20, 8, 'The Stage Door'], [22, 18, 22, 8, 'The Wig Room'], [44, 18, 18, 8, 'Bow Ties and Buttons'], [30, 5, 32, 9, 'The Opera Gallery'], [4, 5, 26, 9, 'The Prop Cupboard'], [66, 6, 18, 20, 'Clacksworth\'s Room']],
  posts: [[2, 24, 3, 2]], ropes: [],
  pegs: [[17, 26], [41, 26], [47, 14]], gates: [{ x: 22, y: 22, high: 4, side: 1 }, { x: 44, y: 22, high: 4, side: 1 }], 
  posters: true, tubes: [[[59, 26], [59, 14]], [[5, 14], [5, 26]], [[33, 14], [33, 26]], [[56, 14], [69, 26]]],
  puffs: [[9.5, 26], [29.5, 26], [38.5, 26], [51.5, 26], [43.5, 14], [21.5, 14]],
  shelves: [[11, 23, 3], [15, 20, 4], [25, 23, 3], [30, 21, 5], [37, 23, 3], [48, 23, 3], [53, 21, 4], [38, 11, 3], [42, 9, 4], [49, 11, 3], [26, 11, 3], [18, 9, 5], [10, 11, 4], [80, 12, 4], [74, 9, 4]],
  spans: [{ kind: 'duet', shelf: [79, 23, 4] }, { kind: 'duet', shelf: [73, 20, 4] }, { kind: 'duet', shelf: [79, 17, 4] }, { kind: 'duet', shelf: [74, 14, 4] }],
  duet: { kind: 'duet', x: 77.5, y: 26, keys: [[72.5, 26], [74, 26], [75.5, 26], [77, 26]], song: [0, 1, 2, 3, 1, 0] },
  movers: [], crackers: [], beetles: [], vents: [], rollers: [],
  mushrooms: [[12, 26], [27, 26], [35, 26], [55, 26], [52, 14], [37, 14], [25, 14], [12, 14]],
  lanterns: [[6, 26], [24, 26], [46, 26], [54, 14], [28, 14], [68, 26]],
  doors: [], keys: [], chute: { x: 75, y: 9 },
  secrets: [{ wall: [62, 23, 1, 3], room: [63, 23, 1, 3] }], baby: [63, 26],
  signs: [[13, 18.6, 'STAGE DOOR'], [33, 18.6, 'WIGS'], [53, 18.6, 'BOW TIES'], [46, 6, 'MUMBLES SINGS'], [15, 6, 'PROPS'], [77, 22, 'PLAY WITH ME']],
  candies: [[17, 20], [32.5, 21], [38.5, 23], [55, 21], [44, 9], [50.5, 11], [27.5, 11], [20.5, 9], [8, 14], [82, 12]],
  cubes: [[12, 23, 1], [15, 26, 1], [26, 23, 1], [31, 26, 1], [49, 23, 1], [57, 26, 1], [39, 11, 1], [40, 14, 2], [58, 14, 2], [11, 11, 2], [16, 14, 2], [70, 26, 1], [81, 23, 1], [74, 20, 1], [80, 17, 1]],
  folk: [['worker', 13, 26, 11, 16, 1], ['guard', 32, 26, 28, 34, 1], ['worker', 39, 26, 36, 40, -1], ['sleeper', 49.5, 26], ['worker', 54, 26, 51, 57, 1], ['guard', 45, 14, 40, 50, -1], ['worker', 20, 14, 14, 23, 1], ['sleeper', 10, 14]],
};
export const SONGS = [BRIDGE, ORGAN, METRONOME, BELFRY, GREEN];
