// Sugar Ants, Arc 5: The Sugar-Microbe Bazaar (docs/sugar-ants-story-plan.md).
// The levels only: plain data, on the end of LEVELS in round.js, after The Toybox Coup.
// The rules for sorting are in bazaar.js.
//
//   paths: the ones that start the same way split at a fork. With nothing built there,
//     everybody takes the first one listed.
//   stalls: what each path's end wants: 'small', 'big', a colour (r b g y p w), 'exit', 'any' (whoever's open).
//   points: gates here send everybody one way (tap to switch), instead of sorting by size.
//   rush: the stalls take turns: [seconds open, how many at once].
//   planet: the Heavy-Sugar Blob's tiles (c0, r0, c1, r1). wobble: how often it wobbles.
//   booths: stuck booths on the path. steam: [c0, r0, c1, r1, seconds]: a puff of steam lifts everybody in there.
//   breath: the dragon breathes in this often. nose: where it sits, how fast it gets tickly.
//   wild: foam drifts in from the side this often. boil: the teapot's three heats, this long each.

const w = (...groups) => groups;
const DROP = { drop: true, theme: 'drop', foe: 'microbe', foes: 'microbes', goods: 'pearls' };

export const ARC5 = Object.freeze([
  {
    name: 'Welcome to the Drop', ...DROP, look: 'plaza', only: ['sieve', 'lollipop'], sugar: 24, tough: 1,
    start: 'A market inside a drop of syrup! 🏮 Don\'t pop the shoppers. SORT them: tiny dots to TINY, big bubbles to BIG',
    outro: 'The Water Bears take off their tiny spectacles and bow. "Such lovely queueing!" 🐻',
    paths: [
      [[4, 0], [4, 3], [2, 3], [2, 9]], [[4, 0], [4, 3], [7, 3], [7, 5], [13, 5], [13, 9]],
      [[11, 0], [11, 3], [9, 3], [9, 7], [2, 7], [2, 9]], [[11, 0], [11, 3], [13, 3], [13, 9]],
    ],
    stalls: [['small', [2, 9]], ['big', [13, 9]]],
    waves: [
      w(['dot', 6, 1.2, 0], ['bub', 3, 1.6, 0]),
      w(['dot', 6, 1, 0], ['bub', 4, 1.4, 2], ['bear', 1, 1, 0]),
      w(['bub', 6, 1.2, 2], ['clump', 3, 2, 0], ['dot', 8, 0.7, 2]),
      w(['dot', 8, 0.6, 0], ['bub', 6, 1, 0], ['bear', 2, 2, 2], ['clump', 4, 1.5, 2]),
      w(['bub', 8, 0.9, 2], ['dot', 10, 0.5, 0], ['clump', 6, 1.2, 0], ['bear', 2, 2, 0]),
    ],
  },
  {
    name: 'Stall Number Four', ...DROP, look: 'neon', only: ['magpost', 'lollipop'], sugar: 34, tough: 1.1,
    start: 'Sugar crystals follow MAGNETS! 🧲 Build one on the side you want them to go. Tap it to change its colour',
    outro: 'Stall Number Four has never been so busy. "It\'s the Heavy Sugar," they whisper. "It keeps falling from ABOVE..." 😮',
    paths: [
      [[0, 2], [2, 2], [2, 5], [15, 5]],
      [[0, 2], [2, 2], [2, 5], [5, 5], [5, 0]],
      [[0, 2], [2, 2], [2, 5], [8, 5], [8, 9]],
      [[0, 2], [2, 2], [2, 5], [11, 5], [11, 0]],
    ],
    stalls: [['y', [15, 5]], ['r', [5, 0]], ['b', [8, 9]], ['g', [11, 0]]],
    waves: [
      w(['gemy', 4, 1.4], ['gemr', 5, 1.2]),
      w(['gemr', 4, 1], ['gemb', 6, 1], ['bear', 1, 1]),
      w(['gemg', 4, 1], ['gemr', 4, 0.9], ['mite', 3, 2], ['gemy', 4, 0.8]),
      w(['gemb', 6, 0.7], ['clump', 4, 1.6], ['gemg', 6, 0.7], ['mite', 3, 1.5], ['gemr', 4, 0.7]),
      w(['mite', 4, 0.8], ['gemr', 6, 0.6], ['gemg', 6, 0.6], ['clump', 5, 1.2], ['gemb', 6, 0.6], ['bear', 2, 2], ['gemy', 6, 0.5]),
    ],
  },
  {
    name: 'Don\'t Pop the Foam!', ...DROP, look: 'suds', only: ['sieve', 'sponge', 'lollipop', 'fizzer'], sugar: 36, tough: 1.2,
    start: 'Foam! 🧼 Pop it the wrong way and it swells into a WALL. Sponges soak it up. Fizzers splash everybody!',
    outro: 'Squeaky clean! The bears sell the leftover foam as hats. 🎩',
    paths: [
      [[0, 5], [4, 5], [4, 2], [11, 2], [11, 4], [15, 4]],
      [[0, 5], [4, 5], [4, 8], [11, 8], [11, 6], [15, 6]],
    ],
    stalls: [['small', [15, 4]], ['big', [15, 6]]],
    waves: [
      w(['dot', 6, 0.9], ['spore', 3, 1.5], ['bub', 4, 1.2]),
      w(['clump', 4, 1.6], ['spore', 4, 1.2], ['dot', 6, 0.7]),
      w(['spore', 5, 0.8], ['bub', 6, 1], ['clump', 5, 1.2], ['bear', 1, 1]),
      w(['dot', 10, 0.5], ['clump', 6, 0.9], ['spore', 8, 0.6], ['bub', 5, 0.9]),
      w(['bear', 2, 2], ['spore', 10, 0.5], ['clump', 9, 0.8], ['bub', 6, 0.8], ['dot', 10, 0.4]),
    ],
  },
  {
    name: 'Two Halves Make a Deal', ...DROP, look: 'neon', only: ['prism', 'magpost', 'lollipop'], sugar: 48, tough: 1.2,
    start: 'Jelly-Macros are two colours stuck together! 🔺 A PRISM splits them into two drops. Then magnets sort them',
    outro: 'Half for you, half for me. "Best deal in the whole drop!" 🤝',
    paths: [
      [[0, 1], [2, 1], [2, 8], [5, 8], [5, 5], [9, 5], [15, 5]],
      [[0, 1], [2, 1], [2, 8], [5, 8], [5, 5], [9, 5], [9, 1], [15, 1]],
      [[0, 1], [2, 1], [2, 8], [5, 8], [5, 5], [9, 5], [9, 9], [15, 9]],
    ],
    stalls: [['y', [15, 5]], ['r', [15, 1]], ['b', [15, 9]]],
    waves: [
      w(['macrorb', 3, 3.4]),
      w(['macrorb', 3, 2.8], ['macrory', 2, 2.8]),
      w(['halfb', 4, 0.8], ['macroyb', 3, 2.4], ['mite', 2, 1.5], ['macrorb', 2, 2.4]),
      w(['macrory', 4, 2], ['clump', 4, 1.4], ['macrorb', 4, 1.9], ['bear', 1, 1]),
      w(['macroyb', 5, 1.6], ['halfr', 5, 0.6], ['clump', 5, 1.1], ['macrorb', 5, 1.5], ['mite', 3, 1]),
    ],
  },
  {
    name: 'Wobbly Gravity', ...DROP, look: 'orbit', only: ['magpost', 'lollipop', 'sponge'], sugar: 40, tough: 1.3,
    start: 'A Heavy-Sugar Blob! 🪐 Everything goes ROUND it, and after two laps it falls in. Pull each colour off in time',
    outro: 'The blob rolls over and yawns. There\'s a label on it: "GRANNY\'S KITCHEN, TOP SHELF". 🏷️',
    paths: [
      [[0, 7], [4, 7], [4, 2], [11, 2], [11, 7], [4, 7], [4, 2], [11, 2], [11, 7], [7, 7], [7, 6]],
      [[0, 7], [4, 7], [4, 2], [4, 0]],
      [[0, 7], [4, 7], [4, 2], [11, 2], [15, 2]],
      [[0, 7], [4, 7], [4, 2], [11, 2], [11, 7], [11, 9]],
      [[0, 7], [4, 7], [4, 2], [11, 2], [11, 7], [4, 7], [4, 2], [4, 0]],
      [[0, 7], [4, 7], [4, 2], [11, 2], [11, 7], [4, 7], [4, 2], [11, 2], [15, 2]],
      [[0, 7], [4, 7], [4, 2], [11, 2], [11, 7], [4, 7], [4, 2], [11, 2], [11, 7], [11, 9]],
    ],
    stalls: [['plop', [7, 6]], ['r', [4, 0]], ['b', [15, 2]], ['g', [11, 9]]],
    planet: [6, 3, 9, 6], wobble: 11,
    waves: [
      w(['gemr', 5, 1.4], ['gemb', 3, 1.4]),
      w(['gemb', 5, 1], ['gemg', 5, 1], ['bear', 1, 1]),
      w(['clump', 4, 1.4], ['gemr', 5, 0.8], ['gemg', 5, 0.8]),
      w(['gemb', 7, 0.6], ['mite', 3, 1.4], ['gemr', 6, 0.6], ['clump', 5, 1.2]),
      w(['gemg', 7, 0.5], ['gemr', 7, 0.5], ['clump', 8, 0.9], ['gemb', 7, 0.5], ['mite', 3, 1]),
    ],
  },
  {
    name: 'Bazaar Rush Hour', ...DROP, look: 'plaza', only: ['lollipop', 'sponge', 'fizzer'], sugar: 26, tough: 1.4,
    start: 'RUSH HOUR! 🛎️ The stalls take turns opening. TAP the gates to switch the way, like a railway!',
    outro: '"Sold out! Sold out! SOLD OUT!" The four shopkeepers fall asleep in a heap. 😴',
    paths: [
      ...[[[0, 1], [2, 1], [2, 5]], [[0, 9], [2, 9], [2, 5]]].flatMap((from) => [
        [...from, [5, 5], [5, 2], [9, 2], [9, 0], [15, 0]], [...from, [5, 5], [5, 2], [9, 2], [9, 3], [15, 3]],
        [...from, [5, 5], [5, 7], [9, 7], [9, 6], [15, 6]], [...from, [5, 5], [5, 7], [9, 7], [9, 9], [15, 9]],
      ]),
    ],
    stalls: [['any', [15, 0]], ['any', [15, 3]], ['any', [15, 6]], ['any', [15, 9]]],
    points: true, rush: [15, 1],
    waves: [
      w(['parcel', 14, 1.6, 0]),
      w(['parcel', 10, 1.3, 0], ['parcel', 8, 1.3, 4]),
      w(['clump', 4, 1.6, 4], ['parcel', 16, 1, 0]),
      w(['parcel', 12, 0.9, 4], ['clump', 5, 1.3, 0], ['parcel', 12, 0.9, 0], ['spore', 4, 1, 4]),
      w(['parcel', 18, 0.7, 0], ['clump', 6, 1, 4], ['parcel', 18, 0.7, 4]),
    ],
  },
  {
    name: 'Lost Tourists', ...DROP, look: 'dusk', only: ['sieve', 'sponge', 'blower', 'lollipop'], sugar: 62, tough: 1.1,
    start: 'Tiny ants and bees in bubble helmets! 🫧 Send them OUT, and their big suitcases to BAGS. Keep the foam off them',
    outro: '"Best holiday EVER," says the ant. "Can we come back?" They wave till they\'re out of sight. 👋',
    paths: [
      [[0, 1], [5, 1], [15, 1]], [[0, 1], [5, 1], [5, 5], [11, 5], [11, 8], [15, 8]],
      [[0, 8], [8, 8], [15, 8]], [[0, 8], [8, 8], [8, 3], [13, 3], [13, 1], [15, 1]],
    ],
    stalls: [['exit', [15, 1]], ['big', [15, 8]]],
    wild: 10,
    waves: [
      w(['tourant', 6, 1.1, 0], ['bag', 3, 1.4, 0]),
      w(['tourant', 5, 1, 0], ['tourbee', 5, 1, 2], ['bag', 3, 1.2, 2]),
      w(['clump', 4, 1.4, 2], ['tourbee', 8, 0.8, 2], ['bag', 4, 1, 0]),
      w(['tourant', 9, 0.6, 0], ['clump', 5, 1.1, 0], ['tourbee', 6, 0.7, 2], ['bag', 5, 0.9, 2]),
      w(['tourbee', 10, 0.5, 2], ['bag', 6, 0.8, 0], ['clump', 6, 1.1, 2], ['tourant', 10, 0.5, 0]),
    ],
  },
  {
    name: 'Inside the Spout Rim', ...DROP, look: 'spout', only: ['amoeba', 'magpost', 'lollipop'], sugar: 52, tough: 1.5,
    start: 'Three booths are stuck in the spout! 🍮 Put an AMOEBA on the path, and BOING, everybody bounces over',
    outro: 'Up at the rim you can hear something enormous. It goes... "Hic!" 🫧',
    paths: [
      [[0, 1], [3, 1], [3, 8], [15, 8], [15, 0]],
      [[0, 1], [3, 1], [3, 8], [8, 8], [8, 0]],
      [[0, 1], [3, 1], [3, 8], [12, 8], [12, 0]],
    ],
    stalls: [['y', [15, 0]], ['r', [8, 0]], ['b', [12, 0]]],
    booths: [[15, 4], [8, 4], [12, 3]], steam: [7, 0, 15, 7, 9],
    waves: [
      w(['gemy', 6, 1.4]),
      w(['gemr', 6, 1.1], ['gemy', 4, 1.1]),
      w(['gemb', 6, 1], ['clump', 4, 1.4], ['gemr', 4, 0.9]),
      w(['gemy', 6, 0.8], ['mite', 3, 1.2], ['gemb', 6, 0.8], ['clump', 5, 1.1], ['bear', 1, 1]),
      w(['gemr', 7, 0.7], ['gemb', 7, 0.7], ['clump', 8, 0.9], ['gemy', 7, 0.7]),
    ],
  },
  {
    name: 'The Tickly Nose', ...DROP, look: 'glass', only: ['sieve', 'magpost', 'sponge', 'lollipop'], sugar: 66, tough: 1.25,
    start: 'Something BIG breathes in, and everybody floats UP! 🐉 TAP a gate to hold it shut till it\'s over',
    outro: 'It\'s not a monster at all. It\'s a BABY DRAGON, stuck in Granny\'s teapot, with the hiccups! 🐲',
    paths: [
      [[0, 5], [4, 5], [4, 1], [9, 1], [15, 1]],
      [[0, 5], [4, 5], [4, 1], [9, 1], [9, 5], [15, 5]],
      [[0, 5], [4, 5], [4, 8], [15, 8]],
    ],
    stalls: [['small', [15, 1]], ['r', [15, 5]], ['big', [15, 8]]],
    breath: 15, up: true,
    waves: [
      w(['dot', 6, 1], ['bub', 5, 1.3]),
      w(['gemr', 5, 1], ['dot', 5, 0.8], ['bub', 4, 1.1]),
      w(['clump', 5, 1.2], ['gemr', 6, 0.8], ['bub', 6, 0.9], ['bear', 1, 1]),
      w(['hiccup', 1, 1], ['dot', 10, 0.5], ['gemr', 6, 0.7], ['bub', 5, 0.8]),
      w(['clump', 6, 1], ['spore', 5, 0.7], ['bub', 7, 0.7], ['dot', 8, 0.5], ['gemr', 6, 0.6]),
      w(['hiccup', 2, 9], ['clump', 6, 0.9], ['gemr', 8, 0.5], ['dot', 10, 0.4], ['bub', 8, 0.6]),
    ],
  },
  {
    name: 'Bless You!', ...DROP, look: 'glass', only: ['blower', 'magpost', 'sponge', 'lollipop'], sugar: 74, tough: 1.7,
    start: 'Ah... aah... 🤧 TISSUE BLOWERS by its nose keep the sneeze away. The last pearls are on their way!',
    outro: '"Bless you!" says every bear at once. The baby dragon giggles, and a hiccup floats up the spout... 🫧',
    paths: [
      [[0, 1], [4, 1], [4, 5], [7, 5], [10, 5]],
      [[0, 1], [4, 1], [4, 5], [7, 5], [7, 1], [15, 1]],
      [[0, 1], [4, 1], [4, 5], [7, 5], [7, 8], [15, 8]],
    ],
    stalls: [['small', [10, 5]], ['p', [15, 1]], ['w', [15, 8]]],
    nose: [13, 4], tickly: 3.4,
    waves: [
      w(['pearlp', 6, 1.2], ['dot', 5, 0.8]),
      w(['pearlw', 6, 1], ['pearlp', 4, 1], ['bear', 1, 1]),
      w(['clump', 5, 1.1], ['pearlp', 6, 0.8], ['dot', 6, 0.6]),
      w(['pearlw', 7, 0.7], ['mite', 3, 1.2], ['pearlp', 7, 0.7], ['clump', 6, 1]),
      w(['hiccup', 1, 1], ['pearlp', 8, 0.6], ['dot', 8, 0.5], ['pearlw', 8, 0.6], ['clump', 6, 0.9]),
    ],
  },
  {
    name: 'The Teapot Boil', ...DROP, look: 'boil', size: [19, 12], only: ['sieve', 'magpost', 'prism', 'sponge', 'lollipop'], sugar: 120, tough: 1.25,
    start: 'Inside the teapot! 🫖 Warm, FIZZ, STEAM! The stalls slide about to stay dry, so TAP your gate and magnet round',
    outro: 'POP! The lid flies off, and out comes the dragon, giggling, on a fountain of bubbles! 🐲💦',
    paths: [
      [[0, 2], [3, 2], [3, 4], [8, 4], [8, 1], [18, 1]], [[0, 2], [3, 2], [3, 4], [8, 4], [12, 4], [12, 3], [18, 3]],
      [[0, 9], [3, 9], [3, 7], [8, 7], [12, 7], [12, 8], [18, 8]], [[0, 9], [3, 9], [3, 7], [8, 7], [8, 10], [18, 10]],
    ],
    stalls: [['small', [18, 1]], ['big', [18, 3]], ['r', [18, 8]], ['b', [18, 10]]],
    boil: 17, dragon: [15, 5],
    waves: [
      w(['dot', 6, 0.9, 0], ['gemr', 5, 1, 2]),
      w(['bub', 6, 1, 0], ['gemb', 6, 0.9, 2], ['dot', 5, 0.7, 0]),
      w(['macrorb', 3, 2.4, 2], ['clump', 5, 1.2, 0], ['dot', 8, 0.6, 0], ['bub', 5, 0.9, 0]),
      w(['gemr', 7, 0.6, 2], ['mite', 3, 1.2, 2], ['bub', 7, 0.8, 0], ['clump', 6, 1, 2], ['bear', 2, 2, 0]),
      w(['hiccup', 1, 1, 0], ['dot', 10, 0.4, 0], ['macrorb', 4, 2, 2], ['bub', 7, 0.7, 0], ['spore', 5, 0.8, 2]),
      w(['clump', 8, 0.8, 2], ['gemb', 9, 0.5, 2], ['bub', 8, 0.6, 0], ['gemr', 9, 0.5, 2], ['clump', 6, 0.8, 0]),
      w(['hiccup', 1, 1, 2], ['bub', 9, 0.5, 0], ['macrorb', 5, 1.6, 2], ['dot', 12, 0.35, 0], ['hiccup', 1, 1, 0], ['clump', 7, 0.9, 2], ['gemr', 8, 0.4, 2], ['bear', 2, 1.5, 0]),
    ],
  },
]);
