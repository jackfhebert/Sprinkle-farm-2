// Sugar Ants, Arc 10: The Forever Picnic (docs/sugar-ants-story-plan.md). The last arc.
// The levels only: plain data, on the end of LEVELS in round.js, after The Grand Orchestra.
// The rules for each picnic game (and what every flag here does) are in picnic.js.
//
//   plan: what the test robot builds.

const w = (...groups) => groups;
const FEAST = { feast: true, theme: 'feast', foe: 'cousin', foes: 'cousins', tough: 1 };
/** Round and round, and in to the middle: the way up a wedding cake. */
const spiral = (x, y, turns) => [[0, y], [x - 4.6, y - 0.6], ...Array.from({ length: turns * 8 }, (_, i) => { const a = Math.PI + (i + 1) / 8 * Math.PI * 2, r = 4 - i / (turns * 8 - 1) * 2.1; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), [x, y]];

export const ARC10 = Object.freeze([
  {
    name: 'The Cousins Arrive', ...FEAST, look: 'meadow', only: ['guard10', 'net10', 'buoy10', 'paint10', 'rooster10', 'bot10', 'oven'], sugar: 40, curvy: true, tough: 2.4,
    start: 'Island 100 is a PICNIC! 🧺 Everybody\'s COUSINS are here, and they\'re starving. The ALL-STARS are back: one from every adventure!',
    outro: 'Forty cousins, all full up, all asleep on the grass. One of them is snoring in tuba. 🎺',
    path: [[0, 7], [3, 8.2], [5, 5], [4, 1.6], [7.5, 1], [9.4, 4.5], [8.6, 8], [12, 8.6], [13.6, 5], [12.6, 1.6], [15, 1]], plan: ['guard10', 'paint10', 'net10', 'bot10', 'buoy10', 'oven', 'rooster10'],
    waves: [
      w(['bear10', 6, 1.6]),
      w(['bee10', 7, 1.4]),
      w(['tardi10', 6, 1.4], ['bear10', 5, 1.2]),
      w(['kraken10', 4, 2.2], ['bee10', 7, 1]),
      w(['snail10', 3, 2.6], ['tardi10', 8, 0.9], ['bear10', 6, 0.9]),
    ],
  },
  {
    name: 'Musical Chairs', ...FEAST, look: 'chairs', only: ['guard10', 'bot10', 'net10', 'drum10', 'chime10', 'lollipop', 'rooster10'], sugar: 46, tough: 0.8, bendy: true, whistle: 20, hops: 1,
    chairs: [[6, 1], [8, 1], [10, 1], [12, 1], [13, 3], [13, 5], [13, 7], [11, 8], [9, 8], [7, 8], [5, 8], [3, 6], [6, 4]],
    start: 'MUSICAL CHAIRS! 🎺 Towers sit on CHAIRS. When the big whistle blows, everybody moves round ONE. Plan ahead!',
    outro: 'The drum wins! It never sat down once. Nobody\'s sure that\'s allowed. 🥁',
    path: [[6, 0], [14, 0], [14, 9], [1, 9], [1, 5], [8, 5]], plan: ['bot10', 'guard10', 'lollipop', 'net10', 'drum10', 'chime10', 'rooster10', 'lollipop'],
    waves: [
      w(['bear10', 8, 1.3]),
      w(['tardi10', 8, 1.3]),
      w(['bee10', 10, 1], ['snail10', 2, 3]),
      w(['kraken10', 7, 1.6], ['bear10', 6, 1]),
      w(['snail10', 4, 2], ['tardi10', 9, 0.8], ['bee10', 8, 0.8]),
    ],
  },
  {
    name: 'Buffet Tug-of-War', ...FEAST, look: 'buffet', only: ['guard10', 'net10', 'sieve10', 'buoy10', 'fizzer', 'chime10', 'pickle'], sugar: 46, tough: 3.1, bendy: true, tug: [[15, 8], [13, 8], [13, 2], [10, 2], [10, 4], [8, 4]],
    start: 'One pile of sandwiches, TWO teams! 🥪 TAP YOUR BLANKET to send a runner. What your team carries home, nobody else can have',
    outro: 'You win by a sandwich! Then everyone shares them anyway. Egg goes first, as always. 🥚',
    path: [[0, 8], [3, 8], [3, 1], [6, 1], [6, 7], [8, 7], [8, 4]], plan: ['guard10', 'fizzer', 'net10', 'sieve10', 'buoy10', 'chime10', 'fizzer', 'pickle'],
    waves: [
      w(['bear10', 9, 1.1]),
      w(['bee10', 9, 1], ['tardi10', 4, 1.4]),
      w(['kraken10', 7, 1.5], ['bear10', 6, 0.9]),
      w(['tardi10', 14, 0.7]),
      w(['snail10', 5, 1.8], ['bear10', 12, 0.6], ['kraken10', 4, 1.4]),
    ],
  },
  {
    name: 'Blind-Taste-Test Fog', ...FEAST, look: 'fog', only: ['lamp10', 'camera', 'guard10', 'fizzer', 'paint10', 'bot10', 'net10'], sugar: 52, tough: 2.8, hex: true, fog: true,
    start: 'Candyfloss fog! 🌫️ Who\'s in there? Nobody knows what to feed them till a SPOTLIGHT or a CAMERA finds out',
    outro: 'The mystery flavour was... pickle. It\'s always pickle. Somebody in goggles nods slowly. 🥒',
    path: [[0, 7], [3, 7], [6, 1], [10, 1], [8, 5], [6, 8], [11, 8], [13, 4], [15, 4]], plan: ['lamp10', 'bot10', 'guard10', 'camera', 'paint10', 'fizzer', 'lamp10', 'bot10', 'net10'],
    waves: [
      w(['bee10', 7, 1.4]),
      w(['bear10', 6, 1.2], ['tardi10', 5, 1.3]),
      w(['snail10', 3, 2.4], ['kraken10', 4, 1.8]),
      w(['tardi10', 8, 0.9], ['bee10', 9, 0.8]),
      w(['kraken10', 8, 1.2], ['snail10', 4, 1.8], ['bear10', 9, 0.7]),
    ],
  },
  {
    name: 'The Three-Tier Bake-Off', ...FEAST, look: 'cake', only: ['oven', 'guard10', 'paint10', 'buoy10', 'drum10', 'net10', 'sieve10'], sugar: 58, tough: 4.2, curvy: true, size: [18, 12],
    cake: [[4.95, 11, 58], [3.1, 7, -44], [1.35, 3, 30]],
    start: 'A wedding cake, and it SPINS! 🎂 Three tiers, all turning. Build on the seats, and round you go. OVENS bake cupcakes for hungry towers',
    outro: 'First prize goes to the cake. The cake is very moved. Mostly to the left. 🎂',
    path: spiral(8.5, 5.5, 2), plan: ['guard10', 'buoy10', 'paint10', 'oven', 'net10', 'drum10', 'sieve10', 'buoy10'],
    waves: [
      w(['bear10', 10, 1.1]),
      w(['tardi10', 8, 1.1], ['bee10', 6, 1]),
      w(['kraken10', 9, 1.3]),
      w(['snail10', 5, 1.8], ['bear10', 10, 0.7]),
      w(['tardi10', 12, 0.6], ['kraken10', 7, 1.1], ['bee10', 10, 0.6]),
    ],
  },
  {
    name: 'Relay Race', ...FEAST, look: 'relay', only: ['guard10', 'net10', 'lollipop', 'fizzer', 'chime10', 'buoy10', 'sieve10'], sugar: 44, tough: 3.8, curvy: true, captain: [7, 5],
    relay: [
      { who: 'bees', only: ['net10', 'guard10', 'lollipop'], plan: ['guard10', 'lollipop', 'net10', 'lollipop'] }, { who: 'ants', only: ['guard10', 'bot10', 'fizzer'], plan: ['bot10', 'guard10', 'fizzer'] }, { who: 'whales', only: ['chime10', 'buoy10', 'lamp10'], plan: ['buoy10', 'chime10', 'lamp10'] },
      { who: 'tardis', only: ['sieve10', 'camera', 'drum10'], plan: ['sieve10', 'drum10', 'camera'] }, { who: 'sketch', only: ['paint10', 'rooster10', 'oven'], plan: ['paint10', 'rooster10', 'oven'] },
    ],
    start: 'A RELAY RACE! 🏃 A new team every two waves, with towers of their own. BEES go first. TAP THE CAPTAIN for a special move!',
    outro: 'Everyone comes first. The medals are biscuits, so they don\'t last long. 🏅',
    path: [[0, 1], [4, 1.2], [6, 2.4], [4, 5], [2, 7.4], [5, 8.8], [9, 8], [10, 5], [10, 1.8], [13, 1.4], [14, 5], [12.6, 8.4], [15, 9]], plan: ['guard10'],
    waves: [
      w(['bear10', 7, 1.2]),
      w(['bee10', 8, 1.1]),
      w(['tardi10', 8, 1.1]),
      w(['bear10', 8, 0.9], ['kraken10', 3, 1.8]),
      w(['snail10', 4, 2.2]),
      w(['kraken10', 7, 1.4], ['bee10', 5, 1]),
      w(['snail10', 5, 1.6], ['tardi10', 6, 1]),
      w(['bear10', 16, 0.5]),
      w(['bee10', 14, 0.6], ['kraken10', 5, 1.4]),
      w(['snail10', 5, 1.5], ['tardi10', 10, 0.6], ['bear10', 10, 0.6]),
    ],
  },
  {
    name: 'Grand Relay Remix', ...FEAST, look: 'remix', only: ['buoy10', 'guard10', 'chime10', 'paint10', 'fizzer', 'bot10', 'drum10'], sugar: 56, tough: 3.2, bendy: true, flats: [4, 0, 10, 9], doodle: [1, 3],
    start: 'The tide comes IN... and OUT! 🌊 Only BUOYS work under water. TAP THE CRAYON to scribble a wall: everybody goes the long way',
    outro: 'The kraken folds itself into a very small hat, and everybody claps. 🎩',
    paths: [[[0, 5], [2, 5], [2, 2], [12, 2], [12, 7], [15, 7]], [[0, 5], [2, 5], [2, 9], [4, 9], [4, 6], [6, 6], [6, 9], [8, 9], [8, 5], [10, 5], [10, 9], [15, 9], [15, 7]]], plan: ['buoy10', 'guard10', 'bot10', 'buoy10', 'paint10', 'fizzer', 'chime10', 'drum10'],
    waves: [
      w(['sheep10', 8, 1.1]),
      w(['kraken10', 7, 1.4]),
      w(['sheep10', 10, 0.8], ['tardi10', 6, 1.1]),
      w(['kraken10', 8, 1.1], ['snail10', 3, 2]),
      w(['sheep10', 14, 0.5], ['kraken10', 8, 1], ['bear10', 8, 0.7]),
    ],
  },
  {
    name: 'Smile for the Camera', ...FEAST, look: 'photo', only: ['camera', 'guard10', 'net10', 'lollipop', 'pickle', 'paint10', 'chime10'], sugar: 48, tough: 3, curvy: true, photos: 24,
    start: 'Say CHEESE! 📸 You need 24 PHOTOS of silly poses. Build CAMERAS, or TAP anybody who\'s posing. CLICK!',
    outro: 'Twenty-four perfect photos. In every single one, right at the back, there\'s somebody in goggles. 🥽',
    path: [[0, 1], [3, 1.4], [5, 4], [3, 7], [5.6, 8.8], [8.6, 7.4], [8, 3.6], [9.6, 1], [13, 1.6], [14, 5], [12, 8], [10.6, 5.4]], plan: ['camera', 'guard10', 'lollipop', 'camera', 'paint10', 'net10', 'lollipop', 'pickle'],
    waves: [
      w(['bear10', 7, 1.3]),
      w(['bee10', 7, 1.1], ['kraken10', 3, 1.8]),
      w(['tardi10', 9, 1], ['snail10', 2, 2.4]),
      w(['bear10', 12, 0.7], ['bee10', 6, 0.9]),
      w(['kraken10', 8, 1.1], ['tardi10', 10, 0.7]),
    ],
  },
  {
    name: 'Goggles on the Horizon', ...FEAST, look: 'horizon', only: ['pickle', 'camera', 'guard10', 'bot10', 'net10', 'buoy10', 'sieve10'], sugar: 54, tough: 3.1, curvy: true, bell: 58,
    start: 'Who\'s THAT? 🥽 The ROYAL PLATYPUS never gets full, and never says a word. Slow him down with PICKLES and CAMERAS till the dinner bell!',
    outro: 'He looks at the cake. He looks at you. He gives one very small nod. 🥒',
    path: [[0, 5], [2.4, 2], [5.6, 1.2], [7, 4], [5, 6.6], [6.4, 8.8], [10, 8.4], [10.8, 5], [10, 2], [12.6, 1], [14.4, 3.6], [14, 7]], plan: ['pickle', 'bot10', 'guard10', 'camera', 'buoy10', 'net10', 'pickle', 'sieve10', 'bot10'],
    waves: [
      w(['bear10', 8, 1.1]),
      w(['platypus', 1, 1], ['bee10', 8, 1.2]),
      w(['platypus', 1, 1], ['tardi10', 9, 1], ['bear10', 6, 1]),
      w(['platypus', 1, 1], ['kraken10', 7, 1.4], ['snail10', 3, 2]),
      w(['platypus', 1, 1], ['bee10', 10, 0.8], ['snail10', 4, 1.6], ['bear10', 8, 0.7]),
    ],
  },
  {
    name: 'The Great Picnic Showdown', ...FEAST, look: 'showdown', only: ['guard10', 'bot10', 'buoy10', 'pickle'], sugar: 60, tough: 3.5, hex: true, size: [18, 11], bell: 62, stock: true, captain: [8, 5], cheer: 'ants',
    trays: [['guard10', 'bot10', 'buoy10', 'paint10', 'net10', 'sieve10'], ['oven', 'pickle', 'camera', 'lamp10', 'drum10', 'rooster10', 'chime10']],
    start: 'The GREAT SHOWDOWN! 🏆 Everything\'s in the dock: tap MORE to see the other tray. Trick him with PICKLES till the dinner bell rings',
    outro: 'DING DING DING! Dinner! The Royal Platypus pulls out a chair. For YOU. 🪑',
    path: [[0, 9], [4, 9], [6, 5], [4, 1], [8, 1], [11, 1], [9, 5], [11, 9], [15, 9], [13, 5], [15, 1], [17, 1]], plan: ['pickle', 'bot10', 'guard10', 'buoy10', 'oven', 'camera', 'sieve10', 'paint10', 'pickle', 'drum10', 'net10', 'rooster10'],
    waves: [
      w(['bear10', 9, 0.9], ['bee10', 6, 1]),
      w(['platypus', 1, 1], ['tardi10', 12, 0.9]),
      w(['platypus', 1, 1], ['kraken10', 9, 1.1], ['sheep10', 6, 0.9]),
      w(['platypus', 1, 1], ['snail10', 6, 1.5], ['bear10', 10, 0.7]),
      w(['platypus', 1, 1], ['bee10', 12, 0.6], ['kraken10', 8, 1], ['tardi10', 8, 0.7]),
      w(['platypus', 1, 1], ['snail10', 6, 1.2], ['sheep10', 12, 0.5], ['bear10', 12, 0.5]),
    ],
  },
  {
    name: 'The 100-Table Banquet', ...FEAST, look: 'banquet', only: ['guard10', 'bot10', 'buoy10', 'pickle'], sugar: 76, tough: 2.6, size: [24, 14], curvy: true, bell: 78, stock: true, captain: [11, 6], cheer: 'whales', hops: 1, crowd: 18, encore: true,
    trays: [['guard10', 'bot10', 'buoy10', 'paint10', 'net10', 'sieve10'], ['oven', 'pickle', 'camera', 'lamp10', 'drum10', 'rooster10', 'chime10']],
    bridge: 0.46, whales: [[6, 7, 1.2, 26], [17, 7, 1.2, 22]], doodle: [2, 9], patches: [[9, 3, 'big'], [14, 10, 'big'], [9, 10, 'small'], [14, 3, 'small'], [4, 5, 'big'], [20, 8, 'small']],
    start: 'One HUNDRED tables! 🎉 Whales to build on, a DRAWBRIDGE to lift, a CRAYON to scribble with, and one very polite Platypus. ENJOY!',
    outro: 'He holds out the GOLDEN SPRINKLE SPOON. Every table stands up and cheers your name. 🥄✨',
    paths: [[[0, 11], [4, 11.4], [7, 12], [11, 11.6], [12, 9], [9, 7.6], [8.4, 4.6], [6, 2], [9, 0.8], [13, 1.4], [15.6, 4.6], [14.6, 8], [17, 11.8], [21, 11.6], [22, 8], [21.4, 4], [23, 2]], [[0, 11], [2.4, 11.2], [1.4, 7], [1.4, 3], [3.4, 1], [6, 2], [9, 0.8], [13, 1.4], [15.6, 4.6], [14.6, 8], [17, 11.8], [21, 11.6], [22, 8], [21.4, 4], [23, 2]]],
    plan: ['pickle', 'bot10', 'guard10', 'buoy10', 'oven', 'camera', 'sieve10', 'paint10', 'pickle', 'drum10', 'net10', 'bot10', 'rooster10', 'buoy10', 'lamp10', 'chime10'],
    waves: [
      w(['bear10', 12, 0.9]),
      w(['bee10', 10, 0.9], ['tardi10', 8, 0.9]),
      w(['platypus', 1, 1], ['kraken10', 10, 1.1], ['sheep10', 8, 0.8]),
      w(['platypus', 1, 1], ['snail10', 7, 1.4], ['bear10', 12, 0.7]),
      w(['platypus', 1, 1], ['tardi10', 14, 0.6], ['bee10', 12, 0.6]),
      w(['platypus', 1, 1], ['kraken10', 12, 0.9], ['snail10', 6, 1.2], ['sheep10', 10, 0.5]),
      w(['platypus', 1, 1], ['bear10', 18, 0.4], ['snail10', 7, 1], ['kraken10', 10, 0.8], ['bee10', 12, 0.5]),
    ],
  },
]);
