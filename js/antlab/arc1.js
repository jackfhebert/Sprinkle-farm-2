// Sugar Ants, Arc 1: The Wax Tax (docs/sugar-ants-story-plan.md). The levels
// only: plain data, tacked on to the end of LEVELS in round.js (so nobody's
// saved stars move). The rules for bees, nets and knights are in truce.js.
//
//   hive: they come from a beehive, not an anthill (and they're bees).
//   dew: wet wings! For this many waves the bees have to walk. After that they
//     fly in, but a bee with a candy is still too heavy to fly home.
//   wall: a garden wall (tiles nothing can be built on). The path goes through
//     its gate, but bees fly straight over the top, there and back.
//   comb: a second way in, up on see-through wax bridges over everything. Bees
//     use that, while the ants who still work for them march along the path below.
//   moves: after this many waves, Judge Hornet moves the candy: the path changes.
//   start, outro: the story, said as the level starts and when it's won.

const w = (...groups) => groups;

export const ARC1 = Object.freeze([
  {
    name: 'Fine Print at Dawn', only: ['guard', 'lollipop', 'fizzer', 'caramel'], hive: true, dew: 2, sugar: 46, tough: 5.5, speed: 1.15,
    start: 'Bees took the ants\' candy! 🐝 Now the ants are on YOUR side. Build an Ant Guardhouse by the path!',
    outro: 'You shook hands with the ants. Friends! 🤝 But the bees left a sticky note: "The Ant King signed for it. Pay up!"',
    path: [[0, 2], [4, 2], [4, 7], [8, 7], [8, 2], [12, 2], [12, 7], [14, 7]],
    waves: [
      w(['bee', 8, 1.2]),
      w(['bee', 6, 0.5], ['bee', 6, 0.5]),
      w(['bee', 9, 0.9]),
      w(['bee', 6, 0.3], ['bee', 6, 0.3], ['bee', 3, 0.3]),
      w(['bee', 20, 0.55]),
      w(['bee', 9, 0.25], ['bee', 9, 0.25], ['bee', 9, 0.25]),
    ],
  },
  {
    name: 'The Meadow Fence', only: ['net', 'guard', 'lollipop', 'fizzer', 'caramel'], hive: true, sugar: 60, tough: 3,
    start: 'Bees fly right over the wall! New tower: Pollen Net. It pulls them down, and then they have to walk round',
    outro: 'The wall held, and so did your friends! 🐜 Far away, over the meadow, something golden is floating in the sky...',
    path: [[0, 3], [3, 3], [3, 8], [11, 8], [11, 1], [14, 1], [14, 5]],
    wall: [[7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6], [7, 7], [7, 9]],
    waves: [
      w(['bee', 8, 1.2]),
      w(['bee', 6, 0.4], ['bee', 6, 0.4]),
      w(['bee', 16, 0.7]),
      w(['bee', 9, 0.25], ['bee', 9, 0.25]),
      w(['bee', 24, 0.45]),
      w(['bee', 9, 0.2], ['bee', 9, 0.2], ['bee', 9, 0.2]),
      w(['bee', 36, 0.35]),
    ],
  },
  {
    name: 'Honeycomb Overpass', only: ['net', 'guard', 'lollipop', 'cannon', 'fizzer', 'caramel'], hive: true, sugar: 70, tough: 3.8,
    start: 'Two ways in! 🍯 Bees up on the wax bridges, and ants down below. Those ants still have to work for the bees',
    outro: 'You popped them upstairs AND downstairs! The ants who worked for the bees want to be on your team now. 🐜',
    path: [[0, 8], [4, 8], [4, 5], [10, 5], [10, 8], [13, 8], [13, 4]],
    comb: [[0, 2], [7, 2], [7, 7], [11, 7], [11, 1], [13, 1], [13, 4]],
    waves: [
      w(['worker', 8, 1.1]),
      w(['bee', 9, 0.8]),
      w(['worker', 10, 0.8], ['bee', 6, 0.5]),
      w(['runner', 12, 0.5], ['bee', 9, 0.4]),
      w(['soldier', 6, 1.2], ['bee', 12, 0.4]),
      w(['bee', 9, 0.25], ['bee', 9, 0.25], ['worker', 14, 0.4]),
      w(['leaf', 10, 0.7], ['bee', 24, 0.35], ['runner', 10, 0.4]),
    ],
  },
  {
    name: 'The Sticky Audit', only: ['boombox', 'net', 'guard', 'lollipop', 'fizzer', 'caramel'], hive: true, moves: 4, sugar: 74, tough: 2.4, speed: 1.15,
    start: 'New tower: Lullaby Boombox! 🎵 It makes bees slow and sleepy. Watch out for the Judge...',
    outro: 'Judge Hornet dropped his stamp and flew off in a huff! 🔨 "This is NOT over!" he buzzed.',
    path: [[0, 1], [5, 1], [5, 5], [10, 5], [10, 2], [14, 2]],
    after: [[0, 1], [5, 1], [5, 5], [8, 5], [8, 8], [1, 8]],
    waves: [
      w(['bee', 9, 1]),
      w(['bee', 9, 0.3], ['bee', 6, 0.3]),
      w(['bee', 20, 0.5]),
      w(['judge', 1, 2], ['bee', 12, 0.6]),
      w(['bee', 9, 0.3], ['bee', 9, 0.3]),
      w(['bee', 26, 0.4]),
      w(['bee', 9, 0.2], ['bee', 9, 0.2], ['bee', 9, 0.2]),
      w(['bee', 12, 0.4], ['judge', 1, 2], ['bee', 18, 0.35]),
    ],
  },
]);
