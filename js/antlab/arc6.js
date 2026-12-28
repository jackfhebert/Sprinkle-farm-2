// Sugar Ants, Arc 6: The Unfinished Margins (docs/sugar-ants-story-plan.md).
// The levels only: plain data, on the end of LEVELS in round.js, after The Sugar-Microbe Bazaar.
// The rules for paper, paint and pencils are in paper.js.
//
//   margin: everything left of this column is bare paper, where candy towers won't stand up.
//   draw: crayon walls. tiles: how many squares. live: in the wave too, one more square every so often.
//   creases: dotted lines on the path, where cranes fold themselves up. dusty: re-ink towers here.
//   rook: towers see a long way, but only in straight lines. burrow: the Badger's own way (its route comes after the paths).
//   fold: every so many waves the page is folded in half. back, turns: the other side's paths, and how often it turns over.
//   smudge: blots from this wave on. twist: the Badger's on your side from this wave on.
//   prebuilt: unfinished towers. A splash of paint wakes them up. plan: what the test robot builds, in order.

const w = (...groups) => groups;
const PAGE = { paper: true, theme: 'page', foe: 'doodle', foes: 'doodles' };

export const ARC6 = Object.freeze([
  {
    name: 'The Red Margin Line', ...PAGE, look: 'margin', only: ['paint', 'lollipop'], sugar: 40, tough: 2.1, margin: 7,
    start: 'These ants are only OUTLINES! ✏️ Candy can\'t touch them till a PAINT CANNON colours them in',
    outro: 'One of them looks at its new pink feet, and does a little dance. "Colours! I\'ve got COLOURS!" 🎨',
    path: [[0, 2], [10, 2], [10, 5], [3, 5], [3, 8], [14, 8]], plan: ['paint', 'lollipop', 'lollipop'],
    waves: [
      w(['sketch', 6, 1.5]),
      w(['sketch', 6, 1.1], ['worker', 5, 0.9]),
      w(['runner', 6, 0.7], ['sketch', 8, 0.9]),
      w(['sketch', 10, 0.7], ['soldier', 2, 2], ['sketch', 6, 0.6]),
      w(['sketch', 12, 0.5], ['runner', 8, 0.5], ['soldier', 3, 1.5], ['sketch', 8, 0.5]),
    ],
  },
  {
    name: 'Draw Your Own Shortcut', ...PAGE, look: 'squares', only: ['paint', 'lollipop', 'fizzer'], sugar: 46, tough: 2.8,
    start: 'You\'ve got a CRAYON! 🖍️ Before each wave, TAP the path to draw walls. Send them the long way round',
    outro: 'They followed your scribble all the way round, and said it was the nicest walk they\'d ever had. 🚶',
    paths: [
      [[0, 5], [3, 5], [12, 5], [15, 5]],
      [[0, 5], [3, 5], [3, 8], [12, 8], [12, 5], [15, 5]],
      [[0, 5], [3, 5], [3, 1], [12, 1], [12, 5], [15, 5]],
      [[0, 5], [3, 5], [3, 1], [7, 1], [7, 5], [12, 5], [15, 5]],
      [[0, 5], [3, 5], [3, 1], [7, 1], [7, 8], [12, 8], [12, 5], [15, 5]],
    ],
    draw: { tiles: 4 }, plan: ['paint', 'lollipop', 'fizzer', 'lollipop'],
    waves: [
      w(['worker', 8, 1]),
      w(['sketch', 7, 0.9], ['runner', 6, 0.6]),
      w(['soldier', 4, 1.6], ['sketch', 8, 0.7]),
      w(['runner', 12, 0.4], ['sketch', 10, 0.6], ['soldier', 3, 1.3]),
      w(['sketch', 12, 0.45], ['soldier', 6, 1], ['runner', 12, 0.35]),
    ],
  },
  {
    name: 'Origami Crosswind', ...PAGE, look: 'fold', only: ['foldfan', 'lollipop', 'fizzer'], sugar: 46, tough: 2.8,
    start: 'Crane-Bees! 🕊️ They walk flat till the DOTTED LINE. Then they pop up and FLY. A Fold-Fan knocks them flat again',
    outro: 'The last one folds itself into a tiny hat, and gives it to a lollipop. 👒',
    path: [[0, 8], [5, 8], [5, 2], [11, 2], [11, 7], [15, 7]], creases: [[4, 5], [5, 5], [6, 5]], plan: ['lollipop', 'foldfan', 'lollipop', 'fizzer'],
    waves: [
      w(['crane', 5, 1.5]),
      w(['worker', 6, 0.9], ['crane', 6, 1]),
      w(['crane', 8, 0.8], ['runner', 6, 0.6]),
      w(['soldier', 3, 1.5], ['crane', 10, 0.6], ['worker', 8, 0.5]),
      w(['crane', 14, 0.45], ['soldier', 4, 1.2], ['crane', 8, 0.45], ['runner', 8, 0.4]),
    ],
  },
  {
    name: 'Pastel Dust', ...PAGE, look: 'chalk', only: ['paint', 'inkwell', 'wheel', 'lollipop', 'fizzer'], sugar: 60, tough: 2.2, dusty: true,
    start: 'Crayon Bees only take their OWN colour! 🖍️ And Chalk Hedgehogs dust your towers white. An INKWELL fixes that',
    outro: 'The hedgehogs leave a trail of pastel hearts, all the way to the edge of the page. 💕',
    paths: [[[0, 1], [4, 1], [4, 5], [9, 5], [9, 1], [13, 1], [13, 8]], [[0, 8], [6, 8], [6, 5], [9, 5], [9, 1], [13, 1], [13, 8]]],
    plan: ['paint', 'lollipop', 'paint', 'lollipop', 'inkwell', 'wheel', 'fizzer', 'paint', 'lollipop'],
    waves: [
      w(['crayr', 4, 1.3], ['crayy', 4, 1.3]),
      w(['hedge', 3, 2], ['crayb', 5, 1], ['worker', 5, 0.8]),
      w(['crayy', 5, 0.8], ['hedge', 4, 1.6], ['crayr', 5, 0.8]),
      w(['crayb', 6, 0.7], ['crayr', 5, 0.7], ['hedge', 5, 1.2], ['runner', 6, 0.5]),
      w(['hedge', 6, 1], ['crayy', 7, 0.6], ['crayb', 7, 0.6], ['crayr', 7, 0.6], ['hedge', 3, 1]),
    ],
  },
  {
    name: 'Watercolor Spill', curvy: true, ...PAGE, look: 'wash', only: ['lollipop', 'fan', 'cannon', 'spinner'], sugar: 56, tough: 3.2,
    start: 'Watercolour Snails leave PUDDLES! 💧 Towers standing in one start to slide away. MINT FANS dry the paint up',
    outro: 'It\'s dried into the loveliest sunset. The snails sign it, very slowly. 🌅',
    path: [[0, 5], [3, 5], [3, 1], [7, 1], [7, 8], [11, 8], [11, 3], [15, 3]], plan: ['lollipop', 'fan', 'cannon', 'spinner'],
    waves: [
      w(['inksnail', 2, 3], ['worker', 6, 0.9]),
      w(['runner', 6, 0.6], ['inksnail', 3, 2.4]),
      w(['worker', 10, 0.6], ['inksnail', 4, 2], ['runner', 6, 0.5]),
      w(['inksnail', 5, 1.6], ['soldier', 4, 1.3], ['worker', 10, 0.5]),
      w(['soldier', 4, 1.2], ['inksnail', 7, 1.3], ['runner', 14, 0.35], ['soldier', 3, 1.2]),
    ],
  },
  {
    name: 'Three-Color Scribble', ...PAGE, look: 'ink', only: ['paint', 'wheel', 'inkwell', 'lollipop', 'fizzer'], sugar: 74, tough: 2.8, 
    start: 'Scribble-Monsters want ALL THREE colours! 🔴🟡🔵 Then they fall apart into tidy shapes. TAP a cannon to change it',
    outro: 'A square, a circle and a triangle walk off, holding hands. "We were a MESS," says the triangle. 🔺',
    path: [[0, 1], [6, 1], [6, 4], [1, 4], [1, 8], [9, 8], [9, 2], [13, 2], [13, 8]],
    plan: ['paint', 'paint', 'paint', 'lollipop', 'fizzer', 'inkwell', 'lollipop', 'wheel', 'fizzer', 'paint'],
    waves: [
      w(['scrib', 3, 3]),
      w(['sketch', 6, 0.9], ['scrib', 3, 2.4]),
      w(['scrib', 5, 1.9], ['runner', 6, 0.5]),
      w(['crayb', 5, 0.8], ['scrib', 5, 1.6], ['sketch', 8, 0.6]),
      w(['scrib', 8, 1.3], ['crayr', 5, 0.7], ['soldier', 3, 1.3], ['scrib', 3, 1.3]),
    ],
  },
  {
    name: 'The v1 Ruins', ...PAGE, look: 'retro', only: ['lollipop', 'fizzer', 'cannon'], sugar: 50, tough: 4.8, rook: true,
    start: 'The oldest page of all! 👾 Everything\'s flat here. Towers see a LONG way, but only in STRAIGHT LINES',
    outro: 'On the back wall somebody has drawn a very small farm, with one very small farmer. It says "VERSION 1". 🥹',
    path: [[0, 2], [4, 2], [4, 7], [8, 7], [8, 1], [12, 1], [12, 6], [15, 6]], plan: ['lollipop', 'fizzer', 'cannon'],
    waves: [
      w(['worker', 8, 0.9]),
      w(['runner', 8, 0.7], ['worker', 6, 0.7]),
      w(['soldier', 5, 1.3], ['worker', 10, 0.5]),
      w(['runner', 14, 0.4], ['beetle', 3, 1.8], ['worker', 10, 0.4]),
      w(['soldier', 8, 1], ['beetle', 4, 1.4], ['runner', 14, 0.35]),
      w(['queen', 1, 1], ['worker', 20, 0.3], ['soldier', 6, 0.9]),
    ],
  },
  {
    name: 'Pink Rubber Rampage', ...PAGE, look: 'rubber', only: ['lollipop', 'paint', 'cannon', 'foldfan'], sugar: 66, tough: 1.6,
    start: 'The ERASER BADGER! 🦡 He goes straight through everything. DRAW walls in his way, even in the wave: he has to rub them out',
    outro: 'He stomps off, muttering. "No time! No TIME! It\'s on the LAST PAGE!" What is? 🤔',
    path: [[0, 8], [5, 8], [5, 1], [10, 1], [10, 6], [15, 6]], burrow: [[0, 2], [7, 5], [15, 6]], draw: { tiles: 4, live: true, every: 4.5 },
    plan: ['lollipop', 'paint', 'cannon', 'lollipop', 'foldfan'],
    waves: [
      w(['worker', 6, 0.9, 0], ['sketch', 4, 1, 0]),
      w(['badger', 1, 1, 1], ['worker', 8, 0.8, 0]),
      w(['sketch', 10, 0.7, 0], ['soldier', 3, 1.5, 0]),
      w(['badger', 1, 1, 1], ['sketch', 8, 0.7, 0], ['runner', 8, 0.5, 0]),
      w(['soldier', 4, 1.2, 0], ['badger', 1, 2, 1], ['sketch', 12, 0.5, 0], ['runner', 8, 0.4, 0]),
    ],
  },
  {
    name: 'Crease Line', ...PAGE, look: 'crease', only: ['paint', 'lollipop', 'fizzer', 'spinner'], sugar: 70, tough: 3.4,
    start: 'This page FOLDS! 📖 TAP the dashed line in a wave and it claps shut: every tower reaches BOTH halves',
    outro: 'Fold it once more, and it\'s a paper aeroplane. Off it goes, with three ants waving on top. ✈️',
    paths: [[[0, 1], [4, 1], [4, 3], [10, 3], [10, 1], [15, 1]], [[0, 8], [4, 8], [4, 6], [10, 6], [10, 8], [15, 8]]],
    fold: 3, plan: ['lollipop', 'paint', 'fizzer', 'lollipop', 'spinner'],
    waves: [
      w(['worker', 6, 1, 0], ['worker', 6, 1, 1]),
      w(['sketch', 6, 0.9, 1], ['runner', 8, 0.6, 0]),
      w(['worker', 12, 0.4, 0], ['worker', 12, 0.4, 1], ['sketch', 8, 0.6, 0], ['soldier', 4, 1, 1]),
      w(['soldier', 4, 1.2, 0], ['sketch', 8, 0.7, 1], ['runner', 8, 0.5, 0]),
      w(['sketch', 8, 0.6, 0], ['soldier', 4, 1.1, 1], ['runner', 10, 0.4, 1]),
      w(['soldier', 6, 0.7, 0], ['sketch', 14, 0.35, 1], ['runner', 14, 0.3, 0], ['soldier', 6, 0.7, 1], ['sketch', 12, 0.35, 0]),
    ],
  },
  {
    name: 'Stop the Smudge', ...PAGE, look: 'last', only: ['paint', 'inkwell', 'lollipop', 'cannon'], sugar: 72, tough: 2.7, dusty: true,
    start: 'The very last page. Something DARK is on it... and here comes that Badger again! 🦡',
    outro: 'So THAT\'s what he was rubbing at, all this time! He shakes your hand, and leaves it all pink. 🤝',
    path: [[0, 1], [5, 1], [5, 6], [2, 6], [2, 8], [10, 8], [10, 3], [14, 3], [14, 8]], smudge: 3, twist: 3,
    plan: ['paint', 'lollipop', 'lollipop', 'cannon', 'inkwell', 'paint', 'lollipop'],
    waves: [
      w(['sketch', 8, 0.9]),
      w(['badger', 1, 1], ['worker', 10, 0.7]),
      w(['sketch', 10, 0.7], ['worker', 8, 0.6]),
      w(['soldier', 5, 1.2], ['sketch', 12, 0.6]),
      w(['crayr', 5, 0.7], ['scrib', 3, 1.6], ['runner', 12, 0.4]),
      w(['sketch', 14, 0.45], ['soldier', 6, 1], ['crayb', 6, 0.6], ['hedge', 4, 1.2]),
    ],
  },
  {
    name: 'The Page-Turn Colosseum', ...PAGE, look: 'spread', size: [19, 12], only: ['paint', 'wheel', 'inkwell', 'foldfan', 'lollipop', 'cannon'], sugar: 170, tough: 0.95, dusty: true,
    start: 'The whole page TURNS OVER every two waves! 📖 Your old towers show through: build ON a ghost, and it\'s stronger',
    outro: 'Every doodle in the book is coloured in. But the smudge has got little black HANDS now... and they\'re ticking BACKWARDS. 🕰️',
    paths: [[[0, 2], [8, 2], [8, 5], [3, 5], [3, 9], [13, 9], [13, 4], [18, 4]], [[0, 9], [3, 9], [13, 9], [13, 4], [18, 4]]],
    back: [[[18, 9], [12, 9], [12, 6], [16, 6], [16, 2], [6, 2], [6, 7], [0, 7]], [[18, 2], [16, 2], [6, 2], [6, 7], [0, 7]]],
    turns: 2, smudge: 5, twist: 5, prebuilt: [['cannon', 10, 7], ['lollipop', 10, 4], ['cannon', 15, 7]], most: 18,
    plan: ['paint', 'lollipop', 'paint', 'cannon', 'lollipop', 'inkwell', 'foldfan', 'wheel', 'lollipop'],
    waves: [
      w(['sketch', 8, 0.9, 0], ['worker', 8, 0.7, 1]),
      w(['sketch', 8, 0.7, 1], ['soldier', 4, 1.3, 0], ['runner', 8, 0.5, 0]),
      w(['crayr', 5, 0.9, 0], ['worker', 10, 0.5, 1], ['crayy', 5, 0.8, 1]),
      w(['hedge', 4, 1.4, 0], ['sketch', 12, 0.5, 1], ['soldier', 4, 1, 0]),
      w(['scrib', 4, 1.6, 0], ['sketch', 10, 0.6, 1], ['runner', 10, 0.4, 0]),
      w(['inksnail', 3, 2, 0], ['crayb', 8, 0.6, 1], ['soldier', 6, 0.9, 1]),
      w(['hedge', 5, 1, 0], ['scrib', 5, 1.4, 1], ['sketch', 12, 0.4, 0]),
      w(['queen', 1, 1, 0], ['sketch', 14, 0.35, 1], ['scrib', 5, 1.1, 0], ['crayr', 6, 0.5, 1], ['soldier', 7, 0.8, 0]),
    ],
  },
]);
