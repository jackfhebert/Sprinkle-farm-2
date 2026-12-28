// Sugar Ants, Arc 1: The Wax Tax (docs/sugar-ants-story-plan.md). The levels
// only: plain data, tacked on to the end of LEVELS in round.js (so nobody's
// saved stars move). The rules for bees, nets and knights are in truce.js.
//
//   hive: they come from a beehive, not an anthill (and they're bees).
//   dew: wet wings! For this many waves the bees have to walk. After that they
//     fly in, but a bee with a candy is still too heavy to fly home.
//   wall: a garden wall (tiles nothing can be built on). The path goes through
//     its gate, but bees fly straight over the top, there and back.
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
]);
