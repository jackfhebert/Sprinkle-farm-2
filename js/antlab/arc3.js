// Sugar Ants, Arc 3: The Saltwater Postal Service (docs/sugar-ants-story-plan.md).
// The levels only: plain data, on the end of LEVELS in round.js, after The Midnight
// Tailors. The rules for the water are in tide.js.
//
//   sea: it's all water, but for land (rects: [c0, r0, c1, r1], what's on it is in look).
//   flats: mud that's dry on odd waves and under water on even ones.
//   pads: lily pads over the path. Kelp Bees dive under them (and only there).
//   barge: the candy sails up and down between these two bits of the first path.
//   galleon: Taffybeard's ship sails up and down between these two tiles.
//   sort: the Kraken, and the three docks he juggles (pink, yellow, blue).
//   heads: Scylla's heads, for bridges. whirl: Charybdis, with four rafts going round.
//   cold: from this wave on, these kinds are only cold (share: this many of every so many).
//   bottle: after this wave the message turns up: now it's only these towers.
//   storm: a flash of lightning this often lights up everybody under the water.
//   bag: from this wave on, the brass mailbag bobs up now and then.

const w = (...groups) => groups;
const SEA = { sea: true, theme: 'sea', foe: 'raider', foes: 'mail raiders' };
const CHILLY = { sea: true, theme: 'sea', foe: 'reef bug', foes: 'reef bugs' };

export const ARC3 = Object.freeze([
  {
    name: 'Harbor of Stamps', curvy: true, ...SEA, look: 'dock', only: ['buoy', 'octo', 'cannon'], sugar: 62, tough: 4.9,
    start: 'All aboard! ⚓ Buoys go on the WATER. Everything else goes on the docks',
    outro: 'The pirates aren\'t raiders at all. They\'re the POST! 📮 But who keeps stealing the mail boats?',
    path: [[0, 2], [4, 2], [4, 7], [9, 7], [9, 2], [14, 2]],
    land: [[5, 3, 6, 4], [7, 5, 8, 6], [1, 3, 3, 4], [10, 3, 12, 4]],
    waves: [
      w(['barnacle', 5, 1.8]),
      w(['barnacle', 6, 1.2], ['crab', 5, 0.8]),
      w(['crab', 14, 0.5]),
      w(['barnacle', 11, 0.9]),
      w(['crab', 10, 0.4], ['barnacle', 8, 0.8]),
      w(['barnacle', 14, 0.6], ['crab', 12, 0.35]),
    ],
  },
  {
    name: 'Low Tide, High Mail', ...SEA, look: 'sand', only: ['clam', 'buoy', 'spinner', 'caramel'], sugar: 90, tough: 2.1,
    start: 'The tide goes out, then in! 🌊 Raiders walk over dry mud. Only floating towers work when it floods',
    outro: 'Splash, squelch, splash! 🦀 They only ever take the dry boats. Funny...',
    paths: [
      [[0, 1], [12, 1], [12, 5], [14, 5]],
      [[0, 8], [3, 8], [3, 5], [14, 5]],
    ],
    land: [[2, 2, 3, 3], [0, 3, 1, 5], [1, 6, 2, 7], [13, 3, 14, 4], [13, 6, 14, 7]],
    flats: [[4, 3, 11, 7]],
    waves: [
      w(['crab', 10, 0.8, 1]),
      w(['barnacle', 6, 1.3, 0]),
      w(['crab', 12, 0.5, 1], ['barnacle', 5, 1, 1]),
      w(['barnacle', 12, 0.7, 0], ['kelpbee', 6, 0.8, 0]),
      w(['crab', 26, 0.3, 1]),
      w(['kelpbee', 8, 0.8, 0], ['barnacle', 8, 0.8, 0]),
      w(['barnacle', 12, 0.6, 1], ['crab', 14, 0.3, 1]),
    ],
  },
  {
    name: 'The Giggling Reef', curvy: true, ...SEA, look: 'lily', only: ['lighthouse', 'lollipop', 'bubble', 'fizzer'], sugar: 78, tough: 5,
    start: 'Hee hee! Kelp Bees dive under the lily pads. 🪷 A Lighthouse beam finds them!',
    outro: 'The whole reef was giggling. 🐝 And one bee left a tiny egg blanket behind. Aww!',
    path: [[0, 5], [3, 5], [3, 1], [7, 1], [7, 8], [11, 8], [11, 3], [14, 3]],
    land: [[4, 2, 4, 3], [6, 2, 6, 3], [6, 5, 6, 6], [8, 4, 8, 5], [8, 7], [10, 6, 10, 7], [10, 3, 10, 4], [12, 4, 12, 5], [2, 3, 2, 4], [12, 2], [2, 6]],
    pads: [[3, 3], [5, 1], [7, 4], [7, 6], [9, 8], [11, 6], [11, 4]],
    waves: [
      w(['kelpbee', 7, 1.1]),
      w(['kelpbee', 8, 0.7], ['crab', 5, 0.7]),
      w(['kelpdigger', 6, 1.3]),
      w(['kelpbee', 16, 0.45]),
      w(['kelpdigger', 9, 0.9], ['crab', 10, 0.4]),
      w(['kelpbee', 14, 0.4], ['kelpdigger', 10, 0.7]),
    ],
  },
  {
    name: 'Express Delivery', ...SEA, look: 'rock', only: ['horn', 'postcannon', 'fizzer', 'swirl'], sugar: 126, tough: 2,
    start: 'The candy is on a barge, and it won\'t sit still! ⛵ Gulls HATE loud noises. TOOT!',
    outro: 'Express delivery, right on time! ⛵ But the barnacles weren\'t after candy. They wanted the BOAT.',
    paths: [
      [[0, 4], [4, 4], [4, 2], [9, 2], [9, 7], [15, 7]],
      [[15, 7], [9, 7], [9, 2], [4, 2], [4, 4], [0, 4]],
    ],
    barge: [0.42, 0.6],
    land: [[6, 3, 8, 4], [2, 2, 3, 3], [10, 3, 10, 5], [7, 6, 8, 7], [11, 5, 13, 6], [5, 0, 6, 1]],
    waves: [
      w(['crab', 6, 2]),
      w(['gull', 5, 2.4], ['crab', 4, 1.4]),
      w(['barnacle', 7, 1.3], ['gull', 4, 1.4]),
      w(['gull', 9, 1.1]),
      w(['crab', 14, 0.5], ['barnacle', 6, 1]),
      w(['gull', 10, 0.9], ['barnacle', 9, 0.9]),
    ],
  },
  {
    name: 'Taffybeard\'s Detour', ...SEA, look: 'sand', only: ['clam', 'bubble', 'lollipop', 'jawbreaker'], sugar: 78, tough: 4.6,
    start: 'Ahoy! 🏴‍☠️ Tap the board to plant a flag, and Captain Taffybeard fires at it!',
    outro: '"Arrr, thank ye!" 🏴‍☠️ The Captain is a POSTMAN. He\'s got letters for everybody but the raiders.',
    paths: [
      [[0, 1], [5, 1], [5, 3], [10, 3], [10, 1], [14, 1], [14, 5]],
      [[0, 9], [5, 9], [5, 7], [10, 7], [10, 9], [14, 9], [14, 5]],
    ],
    galleon: [[1, 5], [12, 5]],
    land: [[6, 1, 7, 2], [6, 8, 7, 9], [3, 2, 4, 3], [3, 7, 4, 8], [11, 2, 12, 3], [11, 7, 12, 8]],
    waves: [
      w(['barnacle', 8, 1]),
      w(['crab', 14, 0.5]),
      w(['barnacle', 12, 0.7], ['kelpbee', 6, 0.7]),
      w(['bubblesub', 10, 0.8]),
      w(['crab', 24, 0.25], ['barnacle', 6, 0.8]),
      w(['kelpbee', 14, 0.4], ['bubblesub', 8, 0.7]),
      w(['admiral', 1, 1], ['barnacle', 12, 0.6]),
    ],
  },
  {
    name: 'Bubble-Sub Blockade', curvy: true, ...SEA, look: 'reef', only: ['octo', 'spinner', 'swirl', 'cannon'], sugar: 92, tough: 3.7,
    start: 'A narrow strait, full of Bubble-Subs! 🫧 Jellyfish freeze the first tower they touch',
    outro: 'POP! All clear. 🫧 The jellyfish came from the deep sea, and they\'re FREEZING. How odd!',
    path: [[0, 2], [3, 2], [3, 6], [6, 6], [6, 3], [9, 3], [9, 6], [12, 6], [12, 2], [14, 2]],
    land: [[4, 1, 5, 4], [7, 5, 8, 7], [10, 1, 11, 4], [1, 5, 1, 8], [14, 4, 14, 7], [4, 8, 5, 8]],
    waves: [
      w(['bubblesub', 7, 1]),
      w(['jellyfish', 4, 1.2], ['bubblesub', 6, 0.8]),
      w(['bubblesub', 12, 0.7]),
      w(['jellyfish', 7, 1.2], ['crab', 10, 0.5]),
      w(['bubblesub', 14, 0.55], ['jellyfish', 4, 1]),
      w(['bubblesub', 12, 0.5], ['barnacle', 8, 0.7], ['jellyfish', 6, 0.8]),
    ],
  },
  {
    name: 'Kraken Mail Sorting', ...SEA, look: 'dock', only: ['anchor', 'buoy', 'postcannon', 'lighthouse'], sugar: 96, tough: 6.2,
    start: 'The Kraken needs help! 🐙 Tap the dock that matches his letter. Three in a row: BIG HUG!',
    outro: 'Every letter sorted! 🐙 The Kraken heard somebody crying, way down in the cold, cold deep...',
    paths: [
      [[0, 2], [3, 2], [3, 5], [6, 5], [6, 8], [13, 8], [13, 5], [15, 5]],
      [[0, 8], [3, 8], [3, 5], [6, 5], [6, 2], [13, 2], [13, 5], [15, 5]],
    ],
    sort: { kraken: [9, 5], docks: [[8, 4], [11, 4], [9, 7]] },
    land: [[1, 3, 2, 4], [1, 6, 2, 7], [4, 3, 5, 4], [4, 6, 5, 7], [14, 3, 15, 4], [14, 6, 15, 7]],
    waves: [
      w(['barnacle', 8, 1]),
      w(['kelpbee', 12, 0.6]),
      w(['barnacle', 8, 0.8], ['gull', 8, 0.8]),
      w(['bubblesub', 14, 0.6]),
      w(['kelpdigger', 12, 0.6], ['gull', 8, 0.6]),
      w(['admiral', 1, 1, 0], ['kelpbee', 16, 0.4]),
      w(['barnacle', 16, 0.5], ['gull', 10, 0.5]),
    ],
  },
  {
    name: 'Cold Snap Message', ...CHILLY, look: 'snow', only: ['spinner', 'clam', 'lollipop', 'bubble'], sugar: 92, tough: 5,
    start: 'Brrr! ❄️ There\'s ice on the water. And Charybdis has a tummy ache...',
    outro: 'They were never raiders! 💛 The deep sea froze, so they borrowed dry boats to keep their EGGS warm. All cosy now!',
    path: [[0, 7], [3, 7], [3, 2], [7, 2], [7, 7], [11, 7], [11, 2], [14, 2]],
    land: [[4, 4, 5, 6], [8, 4, 10, 5], [1, 4, 1, 5], [12, 4, 13, 5], [5, 8, 6, 8]],
    cold: { from: 4 },
    bottle: { after: 3, belly: [13, 8], gift: 30, kinds: ['cocoa', 'swirl', 'caramel', 'anchor'] },
    waves: [
      w(['barnacle', 8, 0.9]),
      w(['kelpbee', 12, 0.6]),
      w(['barnacle', 10, 0.6], ['crab', 10, 0.4]),
      w(['barnacle', 8, 1.1]),
      w(['kelpbee', 10, 0.8], ['crab', 8, 0.6]),
      w(['barnacle', 10, 0.8], ['kelpbee', 8, 0.6], ['crab', 8, 0.5]),
    ],
  },
  {
    name: 'Scylla\'s Six Docks', ...CHILLY, look: 'reef', only: ['fizzer', 'caramel', 'cocoa', 'horn'], sugar: 96, tough: 3.2,
    start: 'Scylla\'s heads are the bridges! 🐉 Tap one to tickle its nose. Ah... ah... ACHOO!',
    outro: 'Six docks, six heads, six sneezes! 🐉 Scylla knows where the warm water is. She\'ll show them the way.',
    path: [[0, 8], [3, 8], [3, 5], [3, 1], [8, 1], [13, 1], [13, 5], [13, 8], [8, 8], [8, 5]],
    heads: [[3, 6], [3, 3], [6, 1], [10, 1], [13, 3], [10, 8]],
    land: [[1, 6, 2, 6], [1, 2, 2, 4], [4, 2, 5, 3], [7, 2, 9, 3], [11, 2, 12, 3], [14, 4, 15, 6], [11, 6, 12, 7], [5, 7, 7, 7], [6, 4, 7, 6], [9, 5, 10, 6]],
    cold: { from: 1, kinds: ['barnacle'] },
    waves: [
      w(['crab', 9, 0.9]),
      w(['barnacle', 6, 1.2], ['crab', 6, 0.7]),
      w(['bubblesub', 10, 0.8]),
      w(['gull', 8, 0.8], ['barnacle', 8, 0.9]),
      w(['crab', 20, 0.35], ['bubblesub', 6, 0.8]),
      w(['barnacle', 10, 0.8], ['bubblesub', 10, 0.6], ['gull', 6, 0.8]),
    ],
  },
  {
    name: 'The Soggy Blueprint', ...CHILLY, look: 'dock', only: ['cocoa', 'lollipop', 'horn', 'anchor'], sugar: 116, tough: 2.9,
    start: 'A storm! ⛈️ Warm the shivery barnacles, and keep the gulls off the last mail crate!',
    outro: 'The crate is safe, and so is everybody else! ⛈️ There\'s a soggy blueprint inside. Whose are all these?',
    paths: [
      [[0, 1], [5, 1], [5, 4], [10, 4], [10, 7], [14, 7]],
      [[0, 8], [7, 8], [7, 6], [10, 6], [10, 7], [14, 7]],
    ],
    land: [[2, 2, 4, 3], [6, 2, 9, 3], [2, 6, 5, 7], [11, 4, 13, 6], [8, 8, 11, 8]],
    cold: { from: 1, kinds: ['barnacle'] },
    storm: 6,
    waves: [
      w(['barnacle', 4, 1.6], ['crab', 8, 0.6]),
      w(['gull', 10, 0.6], ['barnacle', 5, 0.9]),
      w(['kelpdigger', 9, 0.7], ['barnacle', 6, 0.8]),
      w(['kelpbee', 14, 0.4], ['gull', 8, 0.6]),
      w(['barnacle', 10, 0.6], ['crab', 16, 0.3]),
      w(['gull', 14, 0.4], ['kelpdigger', 10, 0.5]),
      w(['barnacle', 12, 0.5], ['kelpbee', 14, 0.4], ['gull', 8, 0.5]),
    ],
  },
  {
    name: 'The Six-Headed Harbor', ...CHILLY, look: 'dock', size: [22, 13], only: ['cocoa', 'buoy', 'octo', 'postcannon', 'bubble', 'swirl'], sugar: 170, tough: 3,
    start: 'Everything at once! 🌀 Towers ride round Charybdis on rafts, Scylla sneezes, and there are THREE mail docks',
    outro: 'Everybody\'s warm, and all the mail got through! 📮 And inside the brass mailbag: MORE soggy blueprints. Who sent them? 🤔',
    piles: [4, 3, 3],
    paths: [
      [[0, 2], [5, 2], [5, 1], [14, 1], [14, 3], [20, 3]],
      [[0, 6], [3, 6], [3, 4], [7, 4], [7, 9], [15, 9], [15, 6], [20, 6]],
      [[0, 11], [5, 11], [9, 11], [18, 11], [18, 9], [20, 9]],
    ],
    whirl: [11, 6],
    heads: [[9, 1], [17, 3], [7, 7], [17, 6], [7, 11], [14, 11]],
    land: [[7, 2, 8, 2], [11, 2, 12, 3], [16, 1, 18, 1], [1, 8, 4, 9], [1, 4, 1, 4], [5, 6, 5, 7], [9, 10, 12, 10], [16, 8, 16, 8], [17, 7, 18, 7], [19, 11, 20, 12], [8, 5, 8, 8], [12, 8, 14, 8], [18, 4, 19, 5]],
    cold: { from: 2, kinds: ['barnacle'] },
    bag: 4,
    waves: [
      w(['crab', 14, 0.6]),
      w(['kelpbee', 14, 0.5], ['barnacle', 6, 1]),
      w(['bubblesub', 12, 0.6], ['crab', 12, 0.4]),
      w(['barnacle', 12, 0.7], ['kelpbee', 14, 0.4]),
      w(['jellyfish', 10, 0.7], ['bubblesub', 14, 0.5]),
      w(['kelpbee', 24, 0.3], ['barnacle', 10, 0.7]),
      w(['admiral', 1, 1, 0], ['crab', 24, 0.25], ['barnacle', 10, 0.6]),
      w(['admiral', 1, 1, 1], ['admiral', 1, 1, 2], ['kelpbee', 24, 0.3], ['barnacle', 14, 0.5], ['bubblesub', 14, 0.4]),
    ],
  },
]);
