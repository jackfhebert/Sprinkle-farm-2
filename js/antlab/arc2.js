// Sugar Ants, Arc 2: The Midnight Tailors (docs/sugar-ants-story-plan.md). The
// levels only: plain data, on the end of LEVELS in round.js, after The Wax Tax.
// The rules for critters, swoopers and parcels are in night.js.
//
//   moon: they come from burrows in the hedge, and it's moonlight (only for looks).
//   foes, foe: what to call whoever's coming. goods: what's being looked after.
//   fog: this many banks of mist drift over. Towers can't see far into them.
//   twist: { wave, at }: the truth comes out this far into that wave.
//   escort: { kinds, n }: critters carry parcels to the barn, n of them each wave (or a
//     list: how many in each). lead: the swoopers give them this many seconds' start.
//   sacks: only one of each wave's critters has the real parcel (it's worth this many).
//   mud: walls of it, that nothing can be built on and only thread gets across.
//   panels: this many parcels have to get to the barn to win.
//   lift: the critters come down on parachutes, and it's windy.
//   cord: a power cord. A Snitch Crow who reaches the barn unplugs it for a while.
//   letters: Burglar's Confession: get letters TO the door, instead of candy home.

const w = (...groups) => groups;
const CREW = { moon: true, foe: 'critter', foes: 'critters' };
const SWOOP = { moon: true, foe: 'swooper', foes: 'owls and crows', goods: 'parcels', barn: true };

export const ARC2 = Object.freeze([
  {
    name: 'Rustles in the Rye', ...CREW, only: ['spot', 'yarn', 'lollipop', 'licorice'], sugar: 64, tough: 2.2,
    start: 'Who\'s dragging sacks of wax in the moonlight? 🦊 New towers: Barn Spotlight, and a Yarn Roller!',
    outro: 'Caught in the light! A fox and a raccoon, with sacks of golden wax. But they won\'t say why... 🤔',
    paths: [
      [[0, 3], [5, 3], [5, 1], [11, 1], [11, 4], [14, 4]],
      [[0, 6], [5, 6], [5, 8], [11, 8], [11, 4], [14, 4]],
    ],
    waves: [
      w(['fox', 6, 1.4]),
      w(['raccoon', 5, 1.6], ['fox', 4, 1]),
      w(['fox', 6, 0.6, 0], ['fox', 6, 0.6, 1]),
      w(['raccoon', 9, 0.9], ['fox', 6, 0.7]),
      w(['fox', 14, 0.5]),
      w(['raccoon', 8, 0.6], ['fox', 8, 0.4, 0], ['fox', 8, 0.4, 1]),
    ],
  },
  {
    name: 'Stink-Bomb Alley', curvy: true, ...CREW, only: ['vent', 'popcorn', 'cannon', 'caramel'], sugar: 72, tough: 3.6,
    start: 'Pee-yew! Skunks! 🦨 Towers hold their noses in a stink cloud. New: Fan-Vent blows it back, and a Popcorn Kettle!',
    outro: 'Fresh air again! 🌬️ One skunk dropped a needle and thread. What do skunks need THAT for?',
    path: [[0, 8], [3, 8], [3, 2], [6, 2], [6, 7], [10, 7], [10, 2], [14, 2]],
    waves: [
      w(['skunk', 3, 2.4]),
      w(['fox', 8, 0.8], ['skunk', 3, 2]),
      w(['raccoon', 8, 0.8], ['skunk', 4, 1.6]),
      w(['skunk', 7, 1.2]),
      w(['fox', 12, 0.5], ['skunk', 5, 1.2]),
      w(['raccoon', 8, 0.6], ['skunk', 6, 1], ['fox', 10, 0.4]),
    ],
  },
  {
    name: 'Ta-Da! Just Kidding', curvy: true, ...CREW, only: ['curtain', 'spinner', 'fizzer', 'thread'], sugar: 72, tough: 3.6,
    start: 'Opossums play dead! 🎭 One bonk and they flop. Only splashes find them. New: Stage Curtain, and Thread to tie them up!',
    outro: 'What a show! 👏 The opossums took a bow. And there were patches of cloth in all their bags...',
    path: [[0, 1], [2, 1], [2, 4], [5, 4], [5, 1], [8, 1], [8, 6], [4, 6], [4, 8], [12, 8], [12, 4], [14, 4]],
    waves: [
      w(['possum', 5, 1.6]),
      w(['possum', 7, 0.8], ['fox', 5, 0.8]),
      w(['possum', 12, 0.6]),
      w(['raccoon', 8, 0.7], ['possum', 8, 0.6]),
      w(['skunk', 4, 1.6], ['possum', 12, 0.5]),
      w(['possum', 20, 0.35], ['fox', 8, 0.4]),
    ],
  },
  {
    name: 'The Laundry-Line Heist', ...CREW, twist: { wave: 5, at: 9 }, only: ['thread', 'yarn', 'vent', 'jawbreaker', 'fizzer'], sugar: 84, tough: 2.8,
    start: 'They\'re stealing the laundry now! 🧺 Sheets, socks, everything. Stop them!',
    outro: 'It was never candy snacks! 🪂 They\'re sewing parachutes, lanterns and medicine bags, to HELP somebody. Sorry, critters!',
    paths: [
      [[0, 1], [6, 1], [6, 4], [12, 4], [12, 7], [14, 7]],
      [[0, 8], [6, 8], [6, 6], [9, 6], [9, 4], [12, 4], [12, 7], [14, 7]],
    ],
    waves: [
      w(['raccoon', 8, 0.9]),
      w(['possum', 7, 0.8], ['fox', 7, 0.7]),
      w(['skunk', 4, 1.6], ['raccoon', 9, 0.6]),
      w(['fox', 8, 0.4, 0], ['possum', 8, 0.6, 1], ['skunk', 3, 1.4]),
      w(['raccoon', 24, 0.6]),
    ],
  },
  {
    name: 'Change of Heart', ...SWOOP, escort: { kinds: ['raccoon'], n: [2, 3, 3, 4, 5, 6] }, lead: -2, only: ['scarecrow', 'lollipop', 'cannon', 'boombox'], sugar: 70, tough: 1.9,
    start: 'Now you\'re HELPING! 🦝 Keep the owls and crows off the raccoons, all the way to the barn. New tower: Scarecrow! BOO!',
    outro: 'Every raccoon is safe in the barn! 🦝 But the owls know there\'s a special sack now. Time to be sneaky...',
    path: [[0, 7], [3, 7], [3, 2], [7, 2], [7, 8], [11, 8], [11, 3], [14, 3]],
    waves: [
      w(['crow', 6, 1.4]),
      w(['owl', 3, 2], ['crow', 5, 1]),
      w(['bat', 14, 0.6]),
      w(['owl', 5, 1.4], ['bat', 10, 0.5]),
      w(['crow', 12, 0.6], ['owl', 5, 1.2]),
      w(['bat', 14, 0.4], ['owl', 7, 1], ['crow', 10, 0.5]),
    ],
  },
  {
    name: 'Three Decoys, One Sack', ...SWOOP, escort: { kinds: ['fox', 'raccoon', 'skunk', 'possum'], n: 4 }, sacks: 4, lead: 2, fog: 2,
    only: ['decoybox', 'firefly', 'spinner', 'cannon'], sugar: 110, tough: 1.9,
    start: 'Four critters, but only ONE has the real sack. ✨ New: Decoy Basket, and Fireflies that see in the fog!',
    outro: 'They fell for it every time! 🎉 The wax is safe. But the next bit of road is just... mud.',
    paths: [
      [[0, 0], [4, 0], [4, 4], [7, 4]],
      [[14, 9], [10, 9], [10, 4], [7, 4]],
      [[0, 9], [2, 9], [2, 6], [7, 6], [7, 4]],
      [[14, 0], [12, 0], [12, 2], [7, 2], [7, 4]],
    ],
    waves: [
      w(['crow', 8, 1]),
      w(['owl', 5, 1.4], ['crow', 4, 1]),
      w(['bat', 16, 0.5]),
      w(['owl', 7, 1], ['bat', 10, 0.5]),
      w(['crow', 14, 0.5], ['owl', 6, 1]),
      w(['bat', 20, 0.3], ['owl', 8, 0.8], ['crow', 10, 0.5]),
    ],
  },
  {
    name: 'Stitch the Gap', ...SWOOP, escort: { kinds: ['skunk', 'raccoon'], n: [2, 3, 3, 4, 4, 5] }, lead: 1, mud: true, only: ['button', 'popcorn', 'licorice', 'scarecrow', 'spot'], sugar: 92, tough: 1.7,
    start: 'Such a long, muddy way round! 🧵 New tower: Button Launcher. It sews a short cut between two bits of path',
    outro: 'Stitched up neatly! 🪡 And in the barn, somebody is shivering under a blanket. It\'s... the BURGLAR?!',
    path: [[0, 1], [12, 1], [12, 4], [2, 4], [2, 7], [14, 7]],
    alley: [[4, 2], [5, 2], [4, 3], [5, 3], [8, 2], [9, 2], [8, 3], [9, 3], [5, 5], [6, 5], [5, 6], [6, 6], [10, 5], [11, 5], [10, 6], [11, 6]],
    waves: [
      w(['crow', 8, 1.2]),
      w(['owl', 5, 1.6], ['crow', 5, 1]),
      w(['bat', 18, 0.5]),
      w(['crow', 12, 0.6], ['owl', 6, 1.2]),
      w(['bat', 14, 0.4], ['owl', 8, 1]),
      w(['crow', 14, 0.5], ['bat', 14, 0.35], ['owl', 8, 0.9]),
    ],
  },
  {
    name: 'Burglar\'s Confession', ...CREW, raid: true, letters: true, owls: true, insects: ['possum', 'skunk'], crumbs: 22, goal: 8, tunnels: 2, par: 50, tough: 3, speed: 1.35, waves: [],
    outro: 'Knock knock! 💌 The letter says: "Something HUGE is out past the fog. Please help. Love, the Burglar"',
    paths: [
      [[0, 2], [7, 2], [7, 5], [14, 5]],
      [[0, 8], [7, 8], [7, 5], [14, 5]],
    ],
    towers: [['lollipop', 9, 4, 2], ['spot', 11, 6, 1], ['lollipop', 5, 4, 1], ['lollipop', 4, 6, 2], ['spot', 5, 1, 1], ['lollipop', 9, 6, 1], ['lollipop', 12, 3, 1]],
  },
  {
    name: 'Parachute Test Flight', ...SWOOP, lift: true, escort: { kinds: ['possum', 'raccoon', 'fox'], n: [3, 4, 4, 5, 6, 6] }, lead: -3, only: ['scarecrow', 'thread', 'popcorn', 'lollipop', 'fan'], sugar: 86, tough: 2.3,
    start: 'Test flight! 🪂 Crows want to poke holes in the parachutes. One hole is fine. Two is NOT!',
    outro: 'The parachutes work! 🪂 Now everybody\'s sewing, all night long. Keep the barn lights on!',
    paths: [
      [[0, 1], [7, 1], [7, 3], [12, 3], [12, 5], [14, 5]],
      [[0, 5], [14, 5]],
      [[0, 9], [6, 9], [6, 7], [10, 7], [10, 5], [14, 5]],
    ],
    waves: [
      w(['crow', 7, 1.2]),
      w(['crow', 12, 0.8]),
      w(['bat', 14, 0.5], ['crow', 5, 0.8]),
      w(['owl', 6, 1.2], ['crow', 9, 0.6]),
      w(['crow', 20, 0.45]),
      w(['bat', 16, 0.35], ['owl', 6, 1], ['crow', 14, 0.4]),
    ],
  },
  {
    name: 'Midnight Workshop', ...SWOOP, cord: true, fog: 2, only: ['lantern', 'firefly', 'yarn', 'curtain', 'fizzer'], sugar: 124, tough: 1.35,
    start: 'Guard the barn from all four sides! 🔌 If a Snitch Crow gets to it, it pulls the plug and the lights go out',
    outro: 'Snip, sew, snip, sew... done! 🧵 Twelve big panels, ready to go. One more night, and it all comes together!',
    paths: [
      [[0, 1], [4, 1], [4, 5], [7, 5]],
      [[14, 9], [10, 9], [10, 5], [7, 5]],
      [[9, 0], [12, 0], [12, 3], [7, 3], [7, 5]],
      [[5, 9], [1, 9], [1, 7], [7, 7], [7, 5]],
    ],
    waves: [
      w(['owl', 8, 1]),
      w(['crow', 10, 0.9], ['bat', 6, 0.6]),
      w(['owl', 10, 0.8], ['crow', 4, 1]),
      w(['bat', 24, 0.3]),
      w(['owl', 12, 0.6], ['crow', 8, 0.7]),
      w(['bat', 16, 0.3], ['crow', 8, 0.6], ['owl', 8, 0.6]),
      w(['owl', 16, 0.45], ['bat', 20, 0.25], ['crow', 10, 0.5]),
    ],
  },
  {
    name: 'The Foggy Barn Siege', ...SWOOP, escort: { kinds: ['fox', 'raccoon', 'skunk', 'possum'], n: [2, 2, 3, 3, 3, 4, 4] }, panels: 12, lead: -1, fog: 4,
    only: ['firefly', 'button', 'scarecrow', 'thread', 'lollipop', 'decoybox', 'spot'], sugar: 170, tough: 2.8,
    start: 'Twelve parachute panels, and SO much fog! 🌫️ Get every panel to the barn roof. The critters believe in you!',
    outro: 'The last panel clicks in, the sun comes up, and the whole patchwork unfolds... It\'s a giant SEA CHART! 🗺️',
    paths: [
      [[0, 0], [5, 0], [5, 2], [2, 2], [2, 4], [7, 4]],
      [[14, 0], [9, 0], [9, 2], [12, 2], [12, 4], [7, 4]],
      [[0, 9], [5, 9], [5, 8], [2, 8], [2, 6], [7, 6], [7, 4]],
      [[14, 9], [9, 9], [9, 8], [12, 8], [12, 6], [7, 6], [7, 4]],
    ],
    waves: [
      w(['crow', 10, 1]),
      w(['bat', 16, 0.5]),
      w(['owl', 8, 1], ['crow', 6, 0.8]),
      w(['bat', 20, 0.35], ['crow', 8, 0.6]),
      w(['owl', 12, 0.7], ['bat', 12, 0.4]),
      w(['crow', 16, 0.45], ['owl', 10, 0.7]),
      w(['bat', 24, 0.25], ['owl', 14, 0.55], ['crow', 14, 0.45]),
    ],
  },
]);
