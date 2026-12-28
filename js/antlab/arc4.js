// Sugar Ants, Arc 4: The Toybox Coup (docs/sugar-ants-story-plan.md).
// The levels only: plain data, on the end of LEVELS in round.js, after The Saltwater
// Postal Service. The rules for the toys are in toys.js.
//
//   spark: honey-lightning this often winds everybody up again.
//   zap: this wave, this many seconds in, the shrink-ray goes off: the short way is blocked
//     by pencils (first path), they take the long one (second path), and you get new towers.
//   draws: dominoes that are drawbridges. Tap one: up it goes.
//   cliffs: ruler ends. Anybody knocked back from there falls off, onto the soft carpet.
//   kitten: she naps here. Loud towers wake her up.
//   tins: only build on these cookie tins (rects: [c0, r0, c1, r1]).
//   relay: only a Mechanic Mouse can wind the others up. wound: these waves run down early.
//   lens: the shrink-ray heats up here. fuses: its four brass fuses. dice: two of them, every wave.

const w = (...groups) => groups;
const TOY = { toy: true, theme: 'toy', foe: 'toy', foes: 'toys' };

export const ARC4 = Object.freeze([
  {
    name: 'Attic Spark', curvy: true, ...TOY, look: 'loft', only: ['spinner', 'caramel', 'magnet', 'cannon'], sugar: 64, tough: 2.7,
    start: 'The loft\'s wind-up box is awake! ⚡ Clockwork Mice stop dead when their key runs down',
    outro: 'It wasn\'t a mastermind at all. The toys are playing BIGGEST CASTLE EVER! 🏰 But what\'s that brass thing?',
    path: [[0, 1], [6, 1], [6, 4], [2, 4], [2, 7], [10, 7], [10, 3], [14, 3]],
    spark: 13,
    waves: [
      w(['mouse', 5, 1.6]),
      w(['mouse', 9, 0.9]),
      w(['tank', 5, 1.6], ['mouse', 6, 0.7]),
      w(['mouse', 16, 0.5]),
      w(['tank', 9, 1], ['mouse', 8, 0.6]),
      w(['mouse', 18, 0.4], ['tank', 8, 0.8]),
    ],
  },
  {
    name: 'Zap! Button-Sized', ...TOY, look: 'table', only: ['lollipop', 'fan', 'spinner'], sugar: 70, tough: 4.6,
    start: 'An easy one, straight over the kitchen table. What could go wrong? 🔦',
    outro: 'You\'re the size of a BUTTON! 🔎 So are the Ant King and Queen Bee. The jellybeans look like boulders!',
    paths: [
      [[0, 4], [14, 4]],
      [[0, 4], [3, 4], [3, 1], [8, 1], [8, 8], [12, 8], [12, 4], [14, 4]],
    ],
    zap: { wave: 3, at: 6, kinds: ['domino', 'salt', 'lollipop', 'spinner'], gift: 45 },
    draws: [[6, 1], [8, 5]],
    waves: [
      w(['marcher', 5, 1.8]),
      w(['mouse', 8, 1]),
      w(['marcher', 10, 1.2], ['mouse', 6, 0.8]),
      w(['tank', 8, 1], ['marcher', 6, 1]),
      w(['mouse', 16, 0.45], ['marcher', 6, 0.9]),
      w(['tank', 10, 0.8], ['mouse', 14, 0.4]),
      w(['marcher', 16, 0.6], ['tank', 8, 0.8]),
    ],
  },
  {
    name: 'Three-Card Loop', ...TOY, look: 'rug', only: ['progbot', 'caramel', 'thread'], sugar: 90, tough: 3.2,
    start: 'Program-Bots! 🤖 Tap one and pick its three picture cards. It does them over and over',
    outro: 'Beep boop! 🤖 The bots like you now. They say the lullaby parts are in the shrink-ray!',
    paths: [
      [[0, 4], [14, 4]],
      [[4, 0], [4, 7], [10, 7], [10, 4], [14, 4]],
    ],
    waves: [
      w(['marcher', 7, 1.3, 0]),
      w(['mouse', 9, 0.8, 1], ['marcher', 4, 1.2, 0]),
      w(['tank', 9, 1, 0]),
      w(['mouse', 12, 0.5, 0], ['mouse', 12, 0.5, 1]),
      w(['marcher', 14, 0.7], ['tank', 6, 0.9]),
      w(['mouse', 20, 0.35], ['tank', 10, 0.7]),
    ],
  },
  {
    name: 'Rule the Ruler', ...TOY, look: 'ruler', only: ['fan', 'rubber', 'popcorn', 'thread'], sugar: 84, tough: 6.4,
    start: 'Rulers, stacked up high! 📏 Blow a toy back near the END of a ruler, and off it bounces!',
    outro: 'Boing, boing, boing, onto the soft carpet! They all want another go. 📏',
    path: [[0, 1], [12, 1], [12, 4], [2, 4], [2, 7], [14, 7]],
    cliffs: [[11, 1], [12, 1], [12, 2], [3, 4], [2, 4], [2, 5]],
    waves: [
      w(['tank', 6, 1.6]),
      w(['tank', 8, 1.1], ['marcher', 4, 1.2]),
      w(['tank', 14, 0.7]),
      w(['marcher', 10, 0.8], ['mouse', 10, 0.6]),
      w(['tank', 18, 0.5]),
      w(['tank', 14, 0.5], ['marcher', 12, 0.6]),
    ],
  },
  {
    name: 'Shh, Don\'t Wake the Kitten', ...TOY, look: 'rug', only: ['fizzer', 'domino', 'bell', 'yarn'], sugar: 124, tough: 2.1,
    start: 'Shhh! 🤫 Fizzers are LOUD. Fill up the purr-o-meter, and the kitten wakes. Bells send her back to sleep',
    outro: 'She rolled over, and never woke up. 😴 Good kitty. (Her tail is as long as the barn!)',
    path: [[0, 2], [10, 2], [10, 5], [3, 5], [3, 8], [14, 8]],
    kitten: [12, 3],
    waves: [
      w(['mouse', 6, 1.2]),
      w(['marcher', 7, 1.2]),
      w(['gift', 7, 1.1], ['mouse', 6, 0.7]),
      w(['mouse', 20, 0.35]),
      w(['marcher', 12, 0.8], ['tank', 4, 1.2]),
      w(['gift', 10, 0.9], ['mouse', 10, 0.5]),
      w(['tank', 6, 0.9], ['marcher', 16, 0.5]),
    ],
  },
  {
    name: 'Pins & Rubber Bands', ...TOY, look: 'tins', only: ['rubber', 'cannon', 'progbot'], sugar: 96, tough: 3.5,
    start: 'You can only build on cookie tins! 📌 Stretch a rubber band from one tin to another. Wider is TWANGIER',
    outro: 'TWANG! 📌 One of them flew all the way round the lamp and landed on the biscuits.',
    paths: [
      [[0, 1], [7, 1], [7, 4], [14, 4]],
      [[0, 8], [7, 8], [7, 4], [14, 4]],
    ],
    tins: [[2, 2, 3, 3], [2, 6, 3, 7], [5, 2, 6, 3], [5, 6, 6, 7], [8, 2, 9, 3], [8, 5, 9, 6], [11, 2, 12, 3], [11, 5, 12, 6], [4, 9, 5, 9], [4, 0, 5, 0]],
    waves: [
      w(['marcher', 8, 1]),
      w(['mouse', 12, 0.6]),
      w(['tank', 10, 0.9], ['marcher', 5, 0.9]),
      w(['gift', 9, 0.9], ['mouse', 8, 0.5]),
      w(['marcher', 18, 0.5]),
      w(['tank', 12, 0.6], ['gift', 10, 0.7]),
      w(['bigbot', 1, 1], ['mouse', 16, 0.4]),
    ],
  },
  {
    name: 'Rewind Relay', ...TOY, look: 'loft', only: ['domino', 'magnet', 'salt', 'popcorn'], sugar: 86, tough: 2.7,
    start: 'Run down already? 🗝️ They stand there like statues, till a Mechanic Mouse winds them ALL up',
    outro: 'Click, whirr, tick, tick... stop. 🗝️ Now YOU have the last key.',
    path: [[0, 8], [4, 8], [4, 2], [8, 2], [8, 7], [12, 7], [12, 2], [14, 2]],
    relay: true,
    waves: [
      w(['mouse', 8, 0.7], ['mechanic', 1, 1]),
      w(['mouse', 12, 0.5], ['mechanic', 1, 1]),
      w(['mouse', 10, 0.5], ['marcher', 6, 0.8], ['mechanic', 2, 3]),
      w(['mouse', 20, 0.3], ['mechanic', 2, 2]),
      w(['tank', 10, 0.8], ['mouse', 10, 0.4], ['mechanic', 2, 2]),
      w(['mouse', 26, 0.25], ['mechanic', 4, 1.5]),
    ],
  },
  {
    name: 'Tin-Wire Armada', curvy: true, ...TOY, look: 'check', only: ['progbot', 'drone', 'snipper', 'magnet'], sugar: 92, tough: 6,
    start: 'Tin-Soldier Bees! 🐝 Each one guards ONE side of its cart, then swings over. Build on BOTH sides',
    outro: 'Wobble, wobble, flop! 🐝 They\'re bent coat-hangers. Somebody\'s mum will want those back.',
    path: [[0, 5], [3, 5], [3, 2], [7, 2], [7, 7], [11, 7], [11, 4], [14, 4]],
    waves: [
      w(['tinbee', 5, 1.6]),
      w(['tinbee', 8, 1], ['mouse', 6, 0.6]),
      w(['marcher', 8, 0.8], ['tinbee', 6, 0.9]),
      w(['tinbee', 14, 0.6]),
      w(['tank', 8, 0.8], ['tinbee', 10, 0.7]),
      w(['tinbee', 18, 0.45], ['mouse', 12, 0.4]),
    ],
  },
  {
    name: 'Gift-Box Surprise', curvy: true, ...TOY, look: 'gift', only: ['yarn', 'decoybox', 'rubber', 'domino'], sugar: 84, tough: 4.6,
    start: 'Presents! 🎁 Bonk one and BOING, it jumps three tiles. Leave something waiting past the first corner',
    outro: 'BOING! 🎁 One was a real present: a tiny crown. The Ant King says it fits perfectly.',
    path: [[0, 2], [4, 2], [4, 6], [8, 6], [8, 2], [12, 2], [12, 7], [14, 7]],
    waves: [
      w(['gift', 6, 1.4]),
      w(['gift', 9, 0.9], ['mouse', 5, 0.7]),
      w(['tank', 8, 0.9], ['gift', 6, 0.9]),
      w(['gift', 16, 0.5]),
      w(['tinbee', 8, 0.8], ['gift', 8, 0.7]),
      w(['gift', 14, 0.5], ['marcher', 12, 0.5]),
      w(['gift', 22, 0.35], ['tank', 8, 0.7]),
    ],
  },
  {
    name: 'The Brass Shrink-Ray', ...TOY, look: 'brass', only: ['fan', 'progbot', 'drone', 'cannon'], sugar: 104, tough: 3.9,
    start: 'Tick, tick, tick! 🔥 The brass lens is heating up. TAP it to blow on it, or put a Mint Fan beside it',
    outro: 'The lens is cold! 🔎 So close. But the plug is up on the workbench, right over Grandmother\'s table...',
    paths: [
      [[0, 1], [5, 1], [5, 5], [9, 5], [9, 2], [14, 2]],
      [[0, 8], [7, 8], [7, 5], [9, 5], [9, 2], [14, 2]],
    ],
    lens: [11, 6],
    waves: [
      w(['architect', 3, 3], ['mouse', 6, 0.8]),
      w(['marcher', 10, 0.8], ['architect', 2, 3]),
      w(['tinbee', 8, 0.9], ['architect', 3, 2]),
      w(['mouse', 20, 0.35], ['architect', 3, 2]),
      w(['tank', 14, 0.6], ['architect', 4, 1.6]),
      w(['bigbot', 1, 1, 0], ['bigbot', 1, 1, 1], ['architect', 3, 2], ['mouse', 12, 0.5]),
    ],
  },
  {
    name: 'Grandmother\'s Tabletop', ...TOY, look: 'game', size: [22, 13], only: ['progbot', 'rubber', 'domino', 'salt', 'drone', 'cannon'], sugar: 170, tough: 3.2,
    start: 'The whole table is a BOARD GAME! 🎲 Two sugar-cube dice roll before every wave. Anything can happen',
    outro: 'All four fuses out, and every bit of the lullaby is safe! 🎲 Now for the big red plug...',
    piles: [5, 5],
    paths: [
      [[0, 2], [8, 2], [8, 5], [14, 5], [14, 2], [20, 2]],
      [[0, 6], [4, 6], [4, 9], [11, 9], [11, 5], [14, 5], [14, 2], [20, 2]],
      [[0, 11], [14, 11], [14, 8], [17, 8], [17, 10], [20, 10]],
    ],
    fuses: [[2, 4], [11, 1], [17, 5], [7, 7]],
    kitten: [18, 6],
    dice: true,
    waves: [
      w(['marcher', 14, 0.7]),
      w(['mouse', 20, 0.4], ['tank', 6, 0.9]),
      w(['gift', 14, 0.6], ['marcher', 8, 0.7]),
      w(['tinbee', 14, 0.6], ['mouse', 14, 0.4]),
      w(['architect', 5, 1.6], ['tank', 14, 0.6]),
      w(['mouse', 26, 0.3], ['gift', 12, 0.5]),
      w(['bigbot', 2, 4], ['marcher', 16, 0.5], ['tinbee', 10, 0.6]),
      w(['bigbot', 3, 3], ['architect', 4, 2], ['gift', 16, 0.4], ['mouse', 22, 0.3]),
    ],
  },
]);
