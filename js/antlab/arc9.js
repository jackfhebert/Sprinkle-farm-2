// Sugar Ants, Arc 9: The Grand Orchestra of the Cracked Moon (docs/sugar-ants-story-plan.md).
// The levels only: plain data, on the end of LEVELS in round.js, after The Cloud-Whale Observatory.
// The rules for the beat, the colours and the silence are in song.js; curvy and hex boards are in layout.js.
//
//   curvy: the path swoops smoothly through these corners. hex: a honeycomb board.
//   tempo: seconds in a beat. conduct: Clacksworth changes his mind (loud and quick, quiet and slow).
//   podium: where he stands (tap him on the beat). claws: his two big claws, to tap.
//   lamp, beetles, blocks: where the light is, who splits it, and [col, row, colour] note blocks.
//   hush: the wave when all the colour goes. unlock: which wave each tower turns up for.
//   stars: which musicians the Bandstand has. starsAt: which wave each one turns up for.
//   wires: humming strings pay sugar. harmony: every different act makes everybody better.
//   sepia: starts brown, and gets its colours back a wave at a time. sounds: and its instruments.
//   plan: what the test robot builds ('band:bees': a Bandstand, with the bees on).

const w = (...groups) => groups;
const SONG = { song: true, theme: 'song', foe: 'player', foes: 'players', tough: 1 };

export const ARC9 = Object.freeze([
  {
    name: 'The Tuning-Fork Reveal', ...SONG, look: 'reveal', only: ['crew', 'lollipop', 'caramel'], sugar: 34, curvy: true, conduct: true, podium: [8, 5], tough: 2.2,
    start: 'It was HIM all along! 🦀 CLACKSWORTH, the Cosmic Crab Maestro! His brass notes bounce. A CATCHING CREW nets them when they LAND',
    outro: '"I only wanted somebody to PLAY with," says the crab, very quietly. Oh. 🥺',
    path: [[0, 8], [4, 8.2], [7, 7.8], [10.5, 8], [13, 6], [12.5, 2.6], [9.5, 1.2], [6, 1.6], [4, 4], [1.6, 4], [1, 1.6], [2, 0]], plan: ['crew', 'crew', 'lollipop', 'crew', 'caramel'],
    waves: [
      w(['note', 6, 1.6]),
      w(['note', 6, 1.2], ['crabfiddle', 3, 1.8]),
      w(['crabfiddle', 5, 1.5], ['note', 8, 0.9]),
      w(['note', 10, 0.8], ['crabfiddle', 6, 1.2]),
      w(['crabfiddle', 8, 1.1], ['note', 14, 0.6]),
    ],
  },
  {
    name: 'Keep the Beat!', ...SONG, look: 'beat', only: ['drum', 'lollipop', 'spinner', 'fizzer'], sugar: 44, curvy: true, tempo: 0.75, tough: 2.9,
    start: 'BOOM. Tss. BOOM. 🥁 Towers near a METRONOME DRUM play right on the beat, and that\'s DOUBLE. Tap the drum in time for a GROOVE!',
    outro: 'Nobody can stop nodding. Even the fence posts are nodding. 🎵',
    path: [[0, 5], [2, 2], [4.5, 1.4], [6, 4.5], [7.5, 8], [10, 8], [11, 4.5], [12, 1.6], [14, 2.4], [15, 6]], plan: ['drum', 'lollipop', 'spinner', 'lollipop', 'fizzer', 'lollipop'],
    waves: [
      w(['note', 8, 1.1]),
      w(['crabfiddle', 6, 1.3], ['note', 6, 0.8]),
      w(['note', 16, 0.55]),
      w(['crabfiddle', 10, 0.9], ['note', 8, 0.6]),
      w(['note', 12, 0.5], ['crabfiddle', 12, 0.7]),
    ],
  },
  {
    name: 'Prism Quartet', ...SONG, look: 'prism', only: ['lens', 'drum'], sugar: 46, hex: true, tough: 4.4, lamp: [7, 1],
    beetles: [[6, 3], [11, 6]], blocks: [[7, 5, 'lemon'], [4, 8, 'sky'], [1, 3, 'grape'], [3, 6, 'cherry'], [9, 3, 'lemon'], [12, 3, 'sky'], [14, 6, 'grape']],
    start: 'A honeycomb! ⬡ TAP a big PRISM BEETLE to turn its four colours. Point each colour at its own NOTE BLOCK, and it plays along',
    outro: 'Red, yellow, blue and purple, all at once. The cracked moon hums back. 🌙',
    path: [[0, 2], [2, 2], [4, 6], [2, 9], [8, 9], [7, 7], [9, 2], [14, 2], [12, 7], [15, 7]], plan: ['lens', 'lens', 'drum', 'lens'],
    waves: [
      w(['note', 8, 1.1]),
      w(['crabfiddle', 7, 1.2]),
      w(['note', 14, 0.6], ['crabfiddle', 4, 1.2]),
      w(['crabfiddle', 12, 0.8]),
      w(['note', 14, 0.5], ['crabfiddle', 12, 0.7]),
    ],
  },
  {
    name: 'The Brass Section Arrives', ...SONG, look: 'brass', only: ['band', 'drum', 'caramel'], stars: ['ants', 'bees', 'foxes'], sugar: 56, curvy: true, tough: 1.5,
    start: 'The ALL-STAR BANDSTAND! 🎺 Tap one to pick who\'s on: ANTS play fast, BEES blast a whole row, KAZOO FOXES get everybody giggling',
    outro: 'Queen Bee and the Ant King take a bow together. Then they argue about who bowed best. 👑',
    paths: [[[0, 1], [3, 1], [5.5, 3], [4.5, 6], [6.5, 8.4], [9.5, 7], [11, 4.6], [15, 4.6]], [[8, 0], [9, 2.4], [11, 4.6], [15, 4.6]]], plan: ['band:bees', 'band:ants', 'drum', 'band:foxes', 'band:ants'],
    waves: [
      w(['note', 8, 1.1, 0]),
      w(['note', 6, 0.9, 0], ['crabfiddle', 3, 1.8, 1]),
      w(['crabfiddle', 6, 1.2, 0], ['note', 6, 1, 1]),
      w(['note', 14, 0.5, 0], ['crabfiddle', 5, 1.2, 1]),
      w(['crabfiddle', 9, 0.8, 0], ['note', 12, 0.6, 1], ['crabfiddle', 5, 1, 0]),
    ],
  },
  {
    name: 'The Mutes Crash the Show', ...SONG, look: 'mutes', only: ['band', 'drum', 'clapper'], unlock: { clapper: 3 }, hush: 3, stars: ['ants', 'bees', 'foxes', 'pirates'], sugar: 56, curvy: true, tough: 2.8,
    start: 'What a concert! 🎶 The STEEL-DRUM PIRATES are here too. Listen... isn\'t it lovely? Nothing can possibly go wrong now',
    outro: 'The last grey moth turns pink, sneezes glitter, and asks if there\'s any cake. 🦋',
    path: [[0, 2], [3, 1.2], [6, 2.2], [6.6, 5], [4, 6], [2.4, 8], [6, 8.6], [10, 8], [10.6, 4.6], [11.4, 1.6], [14, 2], [14, 5], [15, 7]], plan: ['band:pirates', 'band:bees', 'drum', 'clapper', 'band:ants', 'band:foxes', 'clapper'],
    waves: [
      w(['note', 9, 1]),
      w(['crabfiddle', 7, 1], ['note', 8, 0.7]),
      w(['mutemoth', 8, 1.4]),
      w(['mutemoth', 6, 1.1], ['crabfiddle', 7, 1]),
      w(['note', 12, 0.5], ['mutemoth', 9, 0.9]),
      w(['crabfiddle', 10, 0.8], ['mutemoth', 12, 0.7]),
    ],
  },
  {
    name: 'Pluck the String', ...SONG, look: 'arches', only: ['fork', 'band', 'drum'], stars: ['ants', 'pirates', 'foxes'], sugar: 52, curvy: true, tough: 2.7, arches: [[4, 4], [8, 5], [12, 4]],
    start: 'Two TUNING FORKS make a humming STRING. 🎸 Stretch it across the path: TWANG! Back they go. STATIC-CRABS step, wait... then DOUBLE-JUMP',
    outro: 'One crab went round nine times. It says it was the best day of its life. 🦀',
    path: [[0, 8], [2, 8.2], [2.4, 4], [3, 1], [5.2, 1], [6, 4.5], [6.2, 8.2], [9, 8.2], [10, 4.5], [10.4, 1], [13, 1], [14, 4.5], [14.4, 8.4]], plan: ['fork', 'fork', 'band:pirates', 'band:ants', 'fork', 'drum', 'band:foxes', 'fork'],
    waves: [
      w(['staticcrab', 5, 1.8]),
      w(['staticcrab', 6, 1.4], ['note', 6, 0.9]),
      w(['crabfiddle', 6, 1], ['staticcrab', 6, 1.2]),
      w(['staticcrab', 14, 0.8]),
      w(['note', 12, 0.5], ['staticcrab', 14, 0.7]),
    ],
  },
  {
    name: 'Sponge-Swallow Symphony', ...SONG, look: 'sponge', only: ['band', 'drum', 'fork'], stars: ['ants', 'bees', 'foxes', 'pirates', 'tardis'], sugar: 60, hex: true, tough: 2.3,
    start: 'VOLUME-GOBBLER SPONGES! 🧽 One colour just makes them fatter. Put TWO DIFFERENT COLOURS of band side by side, and... POP!',
    outro: 'It rains confetti till teatime. The sponges mop it up, which is very decent of them. 🎊',
    path: [[0, 1], [5, 1], [3, 5], [1, 8], [6, 8], [10, 1], [14, 1], [13, 4], [10, 8], [15, 8]], plan: ['band:pirates', 'band:bees', 'drum', 'band:ants', 'band:foxes', 'band:tardis', 'fork', 'fork'],
    waves: [
      w(['gobbler', 3, 3]),
      w(['note', 9, 0.7], ['gobbler', 3, 2.4]),
      w(['gobbler', 6, 1.7]),
      w(['staticcrab', 8, 1], ['gobbler', 5, 1.6]),
      w(['gobbler', 5, 1.4], ['crabfiddle', 10, 0.7], ['gobbler', 5, 1.4]),
    ],
  },
  {
    name: 'Broken Strings', ...SONG, look: 'wires', only: ['band', 'drum', 'fork'], stars: ['dinos', 'ants', 'bees', 'pirates'], sugar: 46, curvy: true, tough: 2.8, speed: 1.2, tempo: 0.6, wires: true,
    towers: [['fork', 3, 3], ['fork', 7, 3], ['fork', 7, 6], ['fork', 12, 6]],
    start: 'Quick! ⚡ These golden strings HUM out sugar. SPIDERS want to snip them! CYMBAL DINOS go CRASH, and they drop their scissors. Tap a snipped string to tie it',
    outro: 'The spiders didn\'t know they were strings. They\'ve knitted everybody a sorry jumper. 🕷️',
    path: [[0, 8], [2.4, 7], [1.8, 3.4], [3.6, 1], [5.2, 3.4], [5, 7], [7, 8.6], [9.4, 7], [9.4, 3], [11.6, 1], [14, 2.4], [14, 6], [15, 8]], plan: ['band:dinos', 'band:pirates', 'drum', 'band:ants', 'band:bees', 'band:dinos'],
    waves: [
      w(['note', 6, 0.8], ['spider9', 2, 2]),
      w(['spider9', 5, 1.4], ['note', 8, 0.5]),
      w(['staticcrab', 8, 0.9], ['spider9', 5, 1]),
      w(['spider9', 9, 0.8], ['crabfiddle', 7, 0.8]),
      w(['note', 14, 0.4], ['spider9', 9, 0.7], ['staticcrab', 9, 0.6]),
    ],
  },
  {
    name: 'Clacksworth Joins the Band', ...SONG, look: 'claws', only: ['band', 'drum', 'lens', 'clapper'], stars: ['ants', 'bees', 'foxes', 'pirates', 'tardis', 'dinos'], sugar: 60, curvy: true, tough: 7, claws: [[3, 5], [12, 5]],
    start: 'He\'s sorry, and he\'s got ENORMOUS CLAWS. 🦀 TAP a claw: CLAP! It knocks everybody back. Both together make a really big one',
    outro: '"Was that... a DUET?" says Clacksworth. He has something in both his eyes. 🥹',
    paths: [[[0, 2], [3, 2], [6, 1.4], [7.5, 4.8], [6, 8], [2, 8.4], [0, 7]].slice(0, 5).concat([[9, 8.6], [13, 8.2], [15, 8]]), [[15, 1.6], [12, 2], [9.4, 1.6], [7.5, 4.8], [6, 8], [9, 8.6], [13, 8.2], [15, 8]]], plan: ['band:bees', 'band:pirates', 'drum', 'lens', 'band:tardis', 'clapper', 'band:dinos'],
    waves: [
      w(['crabfiddle', 7, 1.1, 0]),
      w(['mutemoth', 5, 1.2, 1], ['note', 8, 0.7, 0]),
      w(['staticcrab', 7, 1, 0], ['staticcrab', 7, 1, 1]),
      w(['gobbler', 4, 1.6, 0], ['mutemoth', 7, 0.9, 1]),
      w(['crabfiddle', 12, 0.6, 0], ['staticcrab', 9, 0.8, 1]),
      w(['note', 14, 0.4, 1], ['gobbler', 5, 1.2, 0], ['mutemoth', 9, 0.6, 1]),
    ],
  },
  {
    name: 'Dress Rehearsal for a Planet', ...SONG, look: 'planet', only: ['band', 'drum', 'lens', 'clapper', 'fork'], sugar: 66, hex: true, tough: 5.4, harmony: true, size: [18, 11],
    start: 'Everybody, all at once! 🌍 Every DIFFERENT act on stage makes the WHOLE band better. Can you get all six playing?',
    outro: 'Somewhere far away, a very large lid goes... click. 🎁',
    path: [[0, 5], [3, 5], [5, 1], [9, 1], [7, 5], [5, 9], [10, 9], [14, 1], [17, 1], [15, 5], [13, 9], [17, 9]], plan: ['band:bees', 'band:ants', 'drum', 'band:pirates', 'band:foxes', 'band:tardis', 'lens', 'band:dinos', 'clapper', 'fork', 'fork'],
    waves: [
      w(['note', 14, 0.6]),
      w(['staticcrab', 9, 0.9], ['crabfiddle', 6, 0.9]),
      w(['mutemoth', 8, 0.9], ['gobbler', 4, 1.6]),
      w(['spider9', 6, 1], ['crabfiddle', 12, 0.6]),
      w(['gobbler', 7, 1.2], ['staticcrab', 10, 0.7]),
      w(['note', 16, 0.35], ['mutemoth', 9, 0.7], ['gobbler', 6, 1], ['crabfiddle', 10, 0.6]),
    ],
  },
  {
    name: 'The Un-Silencing Finale', ...SONG, look: 'finale', only: ['lollipop', 'band', 'lens', 'drum', 'clapper', 'fork'], unlock: { drum: 3, clapper: 2, fork: 4 }, starsAt: { pirates: 1, dinos: 3, foxes: 4, bees: 5, ants: 6, tardis: 6 },
    sugar: 74, curvy: true, tough: 4.2, size: [20, 12], sepia: true, lamp: [10, 6], claws: [[3, 6], [17, 6]], sounds: ['Bass', 'Drums', 'Kazoo', 'Brass', 'Choir', 'Full Symphony'],
    start: 'Shhh. Everything\'s brown, and nobody dares play. 🌑 Win a wave, and an INSTRUMENT and a COLOUR come back. Beat the SILENT MAESTRO\'S shadow!',
    outro: 'A hundred islands play the Great Awakening Song! And Island 100 goes POP, like the lid of an enormous birthday present. 🎁',
    path: [[0, 10], [4, 10.6], [10, 10.6], [16, 10.4], [18.4, 7.6], [18, 3.4], [14.5, 1.2], [9.5, 1], [5, 1.6], [2.6, 3.6], [5.6, 5], [6.2, 7.6], [10, 8.4], [13.8, 7.4], [14, 4.6], [11.6, 3.4], [9, 3.6]], plan: ['band:pirates', 'lens', 'band:pirates', 'lollipop', 'clapper', 'drum', 'band:dinos', 'band:foxes', 'band:bees', 'band:ants', 'band:tardis', 'fork', 'fork'],
    waves: [
      w(['mutemoth', 8, 1.1]),
      w(['crabfiddle', 9, 0.8], ['mutemoth', 5, 1]),
      w(['staticcrab', 12, 0.8], ['note', 10, 0.5]),
      w(['gobbler', 7, 1.4], ['mutemoth', 8, 0.8]),
      w(['spider9', 7, 0.9], ['crabfiddle', 14, 0.5], ['staticcrab', 8, 0.7]),
      w(['mutemoth', 6, 0.8], ['echo9', 1, 1], ['note', 14, 0.4], ['gobbler', 6, 1.2]),
    ],
  },
]);
