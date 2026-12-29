// Sugar Ants: the in-between levels. After each arc's biggest level come two more that borrow its number: A, where you
// play the other side, and B, a horde. And right at the end, The Everything Horde (pure data, no DOM).
//
//   after: the page (from 0) it comes after. tag: what goes on the end of that page's number. (See ORDER in round.js.)
//   A levels are Ant Raids by the simple rules in plain.js, each with a twist from swap.js.
//   B levels keep their own arc's rules: if an arc sorts, wakes or steers, so does its horde.
//     endless: [secs for 2 stars, for 3]. hold: it's over (and you've won) after this long. pour: who comes from when.
//     tally: what happens to them, for "120 bees popped".
import { carol } from './xmas.js';
const w = (...groups) => groups;
const SWAP = { extra: true, raid: true, plain: true, waves: [], sugar: 0, tunnels: 0, speed: 1, tag: 'A' };
const HORDE = { extra: true, big: true, tag: 'B', endless: [60, 120], hold: 150 };
const E = [1, 0], W = [-1, 0], S = [0, 1], N = [0, -1];

export const EXTRAS = Object.freeze([
  // ---- 1. The Wax Tax ----------------------------------------------------------------------------------------------
  {
    name: 'Bailiffs on the Job', ...SWAP, after: 132, theme: 'hive', foe: 'bee', foes: 'bees', goods: 'bits of wax', word: 'WAX', insects: ['bee', 'drone', 'tow'], crumbs: 20, done: 'collected', goal: 12, par: 90, tough: 3.4, speed: 1.25,
    blurb: 'Now YOU\'RE the bees! Fly high over the nets, and collect the wax',
    start: 'You\'re the BEES today! 🐝 The ants owe you wax. Tap FLY HIGH, and nobody can reach you for a bit',
    outro: 'Every last bit of wax, collected and stamped. "Sign here, here and here, please."',
    trick: { does: 'hide', label: '🐝 Fly high!', secs: 2.6, rest: 7, say: 'Up you go! Nobody can reach you' },
    paths: [
      [[0, 2], [4, 2], [4, 5], [9, 5], [9, 2], [14, 2]],
      [[0, 8], [11, 8], [11, 5], [14, 5], [14, 2]],
    ],
    towers: [['guard', 3, 4, 2], ['net', 6, 4, 2], ['lollipop', 8, 3, 2], ['snipper', 10, 3, 1], ['fizzer', 7, 6, 1], ['guard', 12, 6, 2], ['lollipop', 12, 4, 2]],
  },
  {
    name: 'The Big Buzz', ...HORDE, after: 132, hive: true, only: ['net', 'guard', 'lollipop', 'fizzer', 'shield', 'cannon', 'snipper'], sugar: 110, tough: 1.9, tally: 'popped',
    blurb: 'The whole hive, all at once! How long can you hold out?',
    start: 'That humming is getting VERY loud... 🐝 Build first. Then the whole hive\'s coming, all at once!',
    outro: 'The whole hive sits down for a rest. Their little legs are worn out!',
    paths: [
      [[0, 1], [6, 1], [6, 4], [2, 4], [2, 7], [10, 7], [10, 3], [14, 3]],
      [[0, 9], [12, 9], [12, 6], [14, 6], [14, 3]],
    ],
    waves: [w(['bee', 10, 0.8]), w(['bee', 12, 0.5], ['drone', 3, 1.2]), w(['tow', 2, 2], ['bee', 14, 0.4]), w(['bomber', 3, 1.4], ['bee', 16, 0.35], ['drone', 4, 0.9]), []],
    pour: [['bee', 0, 6], ['drone', 10, 3], ['bomber', 24, 2], ['syrup', 38, 4], ['tow', 52, 2]],
  },
  // ---- 2. The Midnight Tailors -------------------------------------------------------------------------------------
  {
    name: 'The Midnight Rush', ...HORDE, after: 147, moon: true, foe: 'swooper', foes: 'owls and crows', goods: 'parcels', barn: true, lead: -1, fog: 2, escort: { kinds: ['fox', 'raccoon', 'skunk', 'possum'], n: [2, 2, 2, 2, 2] },
    only: ['firefly', 'scarecrow', 'thread', 'lollipop', 'decoybox', 'spot', 'cannon'], sugar: 150, tough: 1.3, tally: 'shooed off',
    blurb: 'Every owl, crow and bat there is. And your friends keep on running!',
    start: 'Every owl, crow and bat in the valley is awake! 🦉 Your friends will keep on running for the barn. Look after them!',
    outro: 'The sky goes quiet. Every friend\'s home, and the kettle\'s on. ☕',
    paths: [
      [[0, 1], [5, 1], [5, 4], [2, 4], [2, 7], [8, 7], [8, 4], [13, 4]],
      [[0, 9], [11, 9], [11, 7], [13, 7], [13, 4]],
    ],
    waves: [w(['bat', 10, 0.7]), w(['crow', 8, 0.9], ['bat', 6, 0.5]), w(['owl', 6, 1.1], ['crow', 6, 0.8]), w(['bat', 14, 0.4], ['owl', 6, 0.9]), []],
    pour: [['bat', 0, 6], ['crow', 8, 4], ['owl', 22, 3]],
  },
  // ---- 3. The Saltwater Postal Service -----------------------------------------------------------------------------
  {
    name: 'Keep the Eggs Warm', ...SWAP, after: 162, theme: 'harbor', foe: 'reef bug', foes: 'reef bugs', goods: 'eggs', word: 'EGGS', deliver: true, insects: ['kelpbee', 'barnacle', 'crab'], crumbs: 18, done: 'warm and safe', goal: 14, par: 60, tough: 1.8, speed: 1.15,
    blurb: 'You\'re the shivery reef bugs. Get your eggs to the warm dock!',
    start: 'You\'re the REEF BUGS! 🥚 Get your eggs to the warm dock. They get cold on the way, so go past a cocoa pot ☕',
    outro: 'Fourteen eggs in fourteen woolly hats. And one of them just went... crick!',
    trick: { does: 'hide', label: '🤿 Dive!', secs: 2.8, rest: 7, say: 'Glub! Nobody can see you down there' },
    keys: { secs: 7, slow: 0.4, spots: [[4, 8], [9, 8], [12, 6]] },
    paths: [
      [[0, 2], [5, 2], [5, 4], [10, 4], [10, 2], [14, 2]],
      [[0, 8], [12, 8], [12, 4], [14, 4], [14, 2]],
    ],
    towers: [['buoy', 3, 3, 2], ['octo', 6, 3, 2], ['bubble', 9, 3, 2], ['postcannon', 7, 5, 1], ['horn', 5, 7, 1], ['buoy', 8, 7, 2], ['clam', 11, 6, 1], ['octo', 13, 5, 1]],
  },
  {
    name: 'High Tide Horde', ...HORDE, after: 162, sea: true, theme: 'sea', foe: 'raider', foes: 'mail raiders', look: 'sand', tides: 24, only: ['clam', 'buoy', 'octo', 'postcannon', 'bubble', 'spinner', 'horn'], sugar: 130, tough: 1.9, tally: 'splashed',
    blurb: 'The tide comes in, and so does EVERYBODY',
    start: 'The tide\'s in, then it\'s out, then it\'s in! 🌊 And here comes everybody. Floating towers work whatever it does',
    outro: 'The tide goes out, and takes everybody home with it. Bye-bye! 👋',
    paths: [
      [[0, 1], [12, 1], [12, 5], [14, 5]],
      [[0, 8], [3, 8], [3, 5], [14, 5]],
    ],
    land: [[2, 2, 3, 3], [0, 3, 1, 5], [1, 6, 2, 7], [13, 3, 14, 4], [13, 6, 14, 7]],
    flats: [[4, 3, 11, 7]],
    waves: [w(['crab', 10, 0.7]), w(['barnacle', 6, 1.1], ['crab', 6, 0.6]), w(['kelpbee', 8, 0.7], ['barnacle', 5, 1]), w(['bubblesub', 5, 1.2], ['crab', 12, 0.4]), []],
    pour: [['crab', 0, 6], ['barnacle', 8, 3], ['kelpbee', 20, 4], ['bubblesub', 34, 3], ['gull', 48, 3], ['admiral', 95, 1]],
  },
  // ---- 4. The Toybox Coup ------------------------------------------------------------------------------------------
  {
    name: 'Toys, March!', ...SWAP, after: 178, theme: 'tabletop', foe: 'toy', foes: 'toys', goods: 'toys', word: 'TOYS', deliver: true, insects: ['mouse', 'marcher', 'tank', 'gift'], crumbs: 20, done: 'back in the box', goal: 16, par: 80, tough: 2.6,
    blurb: 'You\'re the wind-up toys. Get home before your keys run down!',
    start: 'You\'re the TOYS! 🗝️ Get back to the toybox. When your keys run down, you STOP. So wind yourselves up!',
    outro: 'Everybody\'s back in the toybox. The lid goes click. "Same again tomorrow?" 🧸',
    trick: { does: 'wind', label: '🗝️ Wind up!', secs: 0.4, rest: 4, say: 'Click click click! All wound up' },
    keys: { secs: 5, slow: 0, spots: [] },
    paths: [
      [[0, 1], [6, 1], [6, 4], [11, 4], [11, 1], [14, 1]],
      [[0, 8], [4, 8], [4, 6], [13, 6], [13, 1], [14, 1]],
    ],
    towers: [['magnet', 5, 2, 1], ['progbot', 8, 3, 2], ['salt', 9, 5, 1], ['rubber', 10, 3, 1], ['bell', 3, 7, 1], ['domino', 7, 5, 2], ['progbot', 12, 5, 2], ['salt', 5, 7, 1]],
  },
  {
    name: 'Toybox Tip-Out', ...HORDE, after: 178, toy: true, theme: 'toy', foe: 'toy', foes: 'toys', look: 'gift', only: ['progbot', 'domino', 'salt', 'magnet', 'cannon', 'spinner', 'bell'], sugar: 120, tough: 2, tally: 'tidied up',
    blurb: 'Somebody tipped out the WHOLE toybox!',
    start: 'CRASH! Somebody\'s tipped out the whole toybox! 🧸 Tidy them up as fast as you can',
    outro: 'All tidied away. Well... under the bed counts, doesn\'t it?',
    paths: [
      [[0, 8], [4, 8], [4, 2], [8, 2], [8, 7], [12, 7], [12, 2], [14, 2]],
    ],
    waves: [w(['marcher', 8, 0.9]), w(['mouse', 12, 0.5]), w(['tank', 6, 1], ['marcher', 6, 0.7]), w(['gift', 6, 1], ['mouse', 12, 0.4]), []],
    pour: [['mouse', 0, 6], ['marcher', 6, 4], ['tank', 18, 3], ['gift', 30, 3], ['tinbee', 45, 3], ['bigbot', 90, 1]],
  },
  // ---- 5. The Sugar-Microbe Bazaar ---------------------------------------------------------------------------------
  {
    name: 'The Shopping List', ...SWAP, after: 193, theme: 'bazaar', foe: 'shopper', foes: 'shoppers', goods: 'shopping', word: 'BAGS', insects: ['dot', 'tourant', 'bub'], crumbs: 18, done: 'bought', goal: 12, par: 100, tough: 2.2, speed: 1.2,
    blurb: 'You\'re the shoppers. Which way is the right stall?',
    start: 'You\'re the SHOPPERS! 🛒 Tap a path to pick a stall, and get everything on the list. Then hurry home',
    outro: 'Everything on the list! And only ONE thing that wasn\'t. It was a very nice hat.',
    trick: { does: 'zoom', label: '🛒 Hurry up!', secs: 3, rest: 7, say: 'The shops are shutting! Quick!' },
    list: [{ name: 'fizz', icon: '🫧', need: 5 }, { name: 'gems', icon: '💎', need: 4 }, { name: 'jam', icon: '🍓', need: 3 }],
    paths: [
      [[0, 5], [3, 5], [3, 1], [14, 1]],
      [[0, 5], [3, 5], [7, 5], [7, 4], [14, 4]],
      [[0, 5], [3, 5], [3, 8], [14, 8]],
    ],
    towers: [['magpost', 5, 2, 1], ['sieve', 9, 2, 2], ['blower', 12, 2, 1], ['prism', 9, 5, 1], ['amoeba', 11, 5, 2], ['sponge', 6, 7, 2], ['prism', 10, 7, 2], ['sieve', 8, 9, 2], ['sponge', 13, 7, 1]],
  },
  {
    name: 'Everybody Shops!', ...HORDE, after: 193, drop: true, theme: 'drop', foe: 'microbe', foes: 'microbes', goods: 'pearls', look: 'plaza', only: ['sieve', 'magpost', 'sponge', 'lollipop', 'fizzer'], sugar: 90, tough: 1.1, slowly: 1.4, crowdOut: 46, tally: 'sorted',
    blurb: 'The biggest sale EVER. Don\'t pop them, sort them!',
    start: 'It\'s the BIGGEST SALE EVER! 🛍️ Tiny ones up top, big ones under them, and gems by colour. Sort them all!',
    outro: 'Sold out! The shopkeepers lie down on the counters and fan themselves.',
    paths: [
      [[0, 2], [3, 2], [3, 3], [7, 3], [7, 1], [15, 1]], [[0, 2], [3, 2], [3, 3], [7, 3], [10, 3], [15, 3]],
      [[0, 7], [3, 7], [3, 6], [7, 6], [10, 6], [15, 6]], [[0, 7], [3, 7], [3, 6], [7, 6], [7, 8], [15, 8]],
    ],
    stalls: [['small', [15, 1]], ['big', [15, 3]], ['r', [15, 6]], ['b', [15, 8]]],
    waves: [w(['dot', 6, 0.9, 0], ['gemr', 5, 1, 2]), w(['bub', 6, 1, 0], ['gemb', 6, 0.9, 2]), w(['clump', 4, 1.3, 0], ['dot', 8, 0.6, 0], ['gemr', 6, 0.8, 2], ['gemb', 4, 0.8, 2]), w(['bub', 8, 0.7, 0], ['clump', 4, 1.1, 2], ['gemb', 8, 0.6, 2]), []],
    pour: [['dot', 0, 4, 0], ['gemr', 2, 4, 2], ['bub', 6, 3, 0], ['gemb', 10, 4, 2], ['clump', 25, 2, 0], ['clump', 40, 2, 2], ['bear', 55, 1, 0], ['hiccup', 90, 1, 0]],
  },
  // ---- 6. The Unfinished Margins -----------------------------------------------------------------------------------
  {
    name: 'Colour Us In!', ...SWAP, after: 207, theme: 'page', foe: 'doodle', foes: 'doodles', goods: 'candies', insects: ['sketch', 'crane', 'hedge'], crumbs: 24, done: 'home', goal: 8, par: 120, tough: 3.2, speed: 1.35,
    blurb: 'You\'re the outlines. Find some paint, and mind the Badger!',
    start: 'You\'re the DOODLES! ✏️ Step in some paint, or you can\'t pick anything up. And don\'t let the Badger rub you out!',
    outro: 'Red ones, yellow ones, blue ones! They\'ve gone to show the whole book.',
    trick: { does: 'still', label: '🖼️ Hold still!', secs: 2.6, rest: 3, say: 'Shh. You\'re only a drawing' },
    paint: [[10, 3], [6, 8]],
    patrol: [{ kind: 'badger', route: 0, from: 0.18, to: 0.5, speed: 66, does: 'hollow' }, { kind: 'badger', route: 1, from: 0.12, to: 0.34, speed: 80, does: 'hollow' }],
    paths: [
      [[0, 1], [5, 1], [5, 3], [11, 3], [11, 5], [14, 5]],
      [[0, 8], [9, 8], [9, 6], [12, 6], [12, 5], [14, 5]],
    ],
    towers: [['lollipop', 12, 3, 2], ['paint', 10, 4, 1], ['inkwell', 9, 4, 1], ['paint', 8, 7, 2], ['cannon', 10, 7, 1], ['wheel', 13, 7, 1], ['lollipop', 11, 7, 2]],
  },
  {
    name: 'Scribble Stampede', ...HORDE, after: 207, paper: true, theme: 'page', foe: 'doodle', foes: 'doodles', look: 'ink', only: ['paint', 'wheel', 'inkwell', 'lollipop', 'fizzer', 'cannon', 'foldfan'], sugar: 130, tough: 2.2, speed: 1.5, crowdOut: 110, tally: 'coloured in',
    plan: ['paint', 'lollipop', 'paint', 'cannon', 'paint', 'fizzer', 'lollipop', 'wheel', 'inkwell', 'foldfan', 'cannon'],
    blurb: 'Every doodle in the book wants colouring in. Right now!',
    start: 'Every doodle in the book wants colouring in! 🖍️ Get LOTS of paint out. They\'re all coming at once',
    outro: 'You\'ve run out of red. And yellow. And blue. What a LOVELY mess!',
    path: [[0, 1], [6, 1], [6, 4], [1, 4], [1, 8], [9, 8], [9, 2], [13, 2], [13, 8]],
    waves: [w(['sketch', 8, 0.9]), w(['sketch', 8, 0.6], ['runner', 6, 0.5]), w(['crayr', 4, 0.9], ['sketch', 10, 0.5]), w(['scrib', 3, 1.8], ['worker', 10, 0.4]), []],
    pour: [['sketch', 0, 5], ['worker', 5, 4], ['crayr', 15, 2], ['crayy', 20, 2], ['crayb', 25, 2], ['scrib', 36, 2], ['crane', 46, 3], ['hedge', 58, 2], ['inksnail', 72, 1]],
  },
  // ---- 7. The Backwards Harvest ------------------------------------------------------------------------------------
  {
    name: 'Five More Minutes', ...SWAP, after: 223, theme: 'night', foe: 'sleepwalker', foes: 'sleepwalkers', goods: 'candies', insects: ['jamfox', 'pal', 'moflin', 'sloth'], crumbs: 20, done: 'in bed', goal: 12, par: 80, tough: 0.8, speed: 1.6,
    blurb: 'You\'re the sleepwalkers. Tiptoe when the roosters crow!',
    start: 'You\'re FAST ASLEEP! 😴 All the roosters crow together. Watch their rings, and TIPTOE just before they do',
    outro: 'All the candy\'s in bed, and so are you. Goodnight. Goodni... Zzz.',
    trick: { does: 'tiptoe', label: '🤫 Tiptoe!', secs: 1.6, rest: 1.8, say: 'Shhh...' },
    crow: 5,
    paths: [
      [[0, 2], [4, 2], [4, 6], [10, 6], [10, 2], [14, 2]],
      [[0, 8], [13, 8], [13, 4], [14, 4], [14, 2]],
    ],
    towers: [['rooster', 3, 4, 2], ['rooster', 7, 5, 2], ['rooster', 11, 4, 2], ['rooster', 5, 7, 2], ['rooster', 10, 7, 2], ['toast', 6, 7, 1], ['rooster', 12, 6, 2], ['pedestal', 8, 7, 1]],
  },
  {
    name: 'The Longest Conga', ...HORDE, after: 223, dream: true, theme: 'dream', foe: 'sleepwalker', foes: 'sleepwalkers', look: 'rim', only: ['rooster', 'pillow', 'toast', 'pedestal', 'sunmirror'], sugar: 90, tough: 6.5, speed: 1.9, crowdOut: 90, tally: 'woken up',
    blurb: 'One enormous line of sleepy friends. Wake them ALL up!',
    start: 'The longest conga line in the WORLD! 💃 It just keeps coming. Cock-a-doodle-DOO, everybody!',
    outro: 'Everybody\'s awake! And everybody wants breakfast. Uh oh. 🥞',
    path: [[0, 1], [14, 1], [14, 8], [2, 8], [2, 3], [12, 3], [12, 6], [5, 6]], sun: { at: [9, 0], dir: [0, 1] }, plan: ['rooster', 'pillow', 'sunmirror', 'rooster', 'pedestal', 'toast'],
    waves: [w(['pal', 10, 0.8]), w(['jamfox', 7, 0.9], ['pal', 8, 0.6]), w(['pal', 14, 0.5], ['moflin', 2, 1.4]), w(['snorebee', 4, 1.2], ['pal', 16, 0.4]), []],
    pour: [['pal', 0, 7], ['jamfox', 8, 4], ['moflin', 24, 2], ['snorebee', 38, 2], ['sloth', 55, 2]],
  },
  // ---- 8. The Cloud-Whale Observatory ------------------------------------------------------------------------------
  {
    name: 'Follow That Whale', ...SWAP, after: 238, theme: 'sky', foe: 'whale', foes: 'whales', goods: 'whales', word: 'WHALES', deliver: true, insects: ['babywhale', 'skywhale', 'mamawhale'], crumbs: 20, done: 'through the arch', goal: 10, par: 45, tough: 1,
    blurb: 'You\'re the whales! Pick the way the wind blows',
    start: 'You\'re the WHALES! 🐋 Watch the wind: go the way it\'s blowing. And puff those tangle-clouds out of the way',
    outro: 'Through the arch, one after another. The littlest one goes round again, for fun.',
    trick: { does: 'puff', label: '🌬️ Big puff!', secs: 2.5, rest: 6, say: 'WHOOOOSH!' },
    breeze: 11,
    patrol: [{ kind: 'tanglecloud', route: 0, from: 0.3, to: 0.7, speed: 34, does: 'tangle' }, { kind: 'tanglecloud', route: 1, from: 0.25, to: 0.75, speed: 42, does: 'tangle' }, { kind: 'tanglecloud', route: 2, from: 0.3, to: 0.7, speed: 34, does: 'tangle' }],
    paths: [
      [[0, 1], [5, 1], [5, 2], [11, 2], [11, 1], [13, 1], [13, 5], [14, 5]],
      [[0, 5], [6, 5], [6, 4], [9, 4], [9, 5], [14, 5]],
      [[0, 8], [4, 8], [4, 7], [10, 7], [10, 8], [13, 8], [13, 5], [14, 5]],
    ],
    towers: [['cushion', 7, 3, 1], ['cannon', 11, 4, 1], ['cushion', 7, 6, 1], ['cannon', 3, 3, 1], ['cannon', 3, 6, 1], ['cushion', 11, 6, 1]],
  },
  {
    name: 'Whale Rush Hour', ...HORDE, after: 238, pod: true, theme: 'pod', foe: 'visitor', foes: 'visitors', tough: 1, rocks: 0, look: 'busy', only: ['chime', 'rod', 'cushion'], sugar: 100, plan: ['chime', 'cushion', 'rod'], path: [[0, 4], [15, 4]], crowdOut: 16, slowly: 1.8, tally: 'steered home',
    blurb: 'The biggest migration ever. Steer them all home!',
    start: 'The BIGGEST migration ever! 🐋🐋🐋 Set your chimes up nicely. Then the whole sky\'s going to be full of whales',
    outro: 'The last tail goes through the arch. It\'s very quiet up here now, and a bit damp.',
    doors: [{ at: [0, 3], dir: E }, { at: [0, 7], dir: E }, { at: [15, 9], dir: W, for: 'stormsheep' }, { at: [7, 0], dir: S, for: 'skyship' }, { at: [5, 9], dir: N, for: 'sparkflea' }], arch: { at: [15, 5] }, gardens: [[5, 4], [9, 7], [12, 3]],
    waves: [w(['skywhale', 3, 4, 0]), w(['skywhale', 3, 4, 1], ['stormsheep', 4, 1.2]), w(['skywhale', 5, 3.4], ['sparkflea', 4, 1.4]), w(['skyship', 2, 3], ['skywhale', 6, 3], ['stormsheep', 5, 1]), []],
    pour: [['skywhale', 0, 1], ['skywhale', 1, 1], ['skywhale', 2, 1], ['stormsheep', 12, 2], ['sparkflea', 26, 2], ['skyship', 45, 1], ['mamawhale', 60, 1]],
  },
  // ---- 9. The Grand Orchestra --------------------------------------------------------------------------------------
  {
    name: 'Shhh!', ...SWAP, after: 253, theme: 'stage', foe: 'moth', foes: 'moths', goods: 'instruments', word: 'HUSHED', insects: ['mutemoth', 'gobbler'], crumbs: 16, done: 'hushed', goal: 9, par: 75, tough: 1.5,
    blurb: 'You\'re the Mute Moths. Hush the band, so the baby can nap',
    start: 'You\'re the MUTE MOTHS! 🤫 The baby needs a nap. Flutter past every instrument till it goes quiet',
    outro: 'It\'s so quiet, you can hear a moth yawn. Sleep tight, little one. 🌙',
    trick: { does: 'hush', label: '🤫 Shhh!', secs: 3, rest: 7, say: 'Everybody stops for a bit' },
    quieten: { need: 5 },
    paths: [
      [[0, 1], [6, 1], [6, 4], [13, 4], [13, 2], [14, 2]],
      [[0, 8], [5, 8], [5, 6], [11, 6], [11, 8], [14, 8]],
    ],
    towers: [['drum', 3, 2, 1], ['band', 5, 3, 1], ['lens', 8, 3, 1], ['clapper', 11, 3, 1], ['fork', 3, 7, 1], ['band', 7, 7, 1], ['crew', 9, 7, 1], ['drum', 12, 7, 1], ['clapper', 6, 9, 1]],
  },
  {
    name: 'The Loudest Night', ...HORDE, after: 253, song: true, theme: 'song', foe: 'player', foes: 'players', look: 'planet', size: [18, 11], curvy: true, only: ['band', 'drum', 'lens', 'clapper', 'fork', 'lollipop'], sugar: 90, tough: 5.5, speed: 1.6, crowdOut: 110, tally: 'dancing',
    blurb: 'EVERYBODY wants to dance. Right on the beat!',
    start: 'The LOUDEST night ever! 🎶 Everybody on the moon wants to dance. Put a drum in the middle of your band',
    outro: 'The last note goes on, and on, and on. And then: the biggest clap you ever heard. 👏',
    path: [[0, 9], [4, 9.4], [8, 9.4], [13, 9], [16, 6.8], [15.6, 3], [12, 1.2], [7, 1.2], [3, 2.4], [3, 5.4], [6.4, 6.8], [11, 6.4], [12, 4], [8.6, 3.8]],
    plan: ['band:ants', 'drum', 'lens', 'lollipop', 'band:bees', 'fork', 'fork', 'band:foxes', 'lens', 'clapper', 'lollipop'],
    waves: [w(['note', 10, 0.8]), w(['crabfiddle', 7, 0.9], ['note', 8, 0.5]), w(['staticcrab', 8, 0.8], ['note', 10, 0.5]), w(['mutemoth', 6, 0.9], ['crabfiddle', 10, 0.6]), []],
    pour: [['note', 0, 6], ['crabfiddle', 8, 4], ['staticcrab', 18, 4], ['mutemoth', 32, 3], ['gobbler', 50, 2], ['spider9', 65, 2], ['echo9', 110, 1]],
  },
  // ---- 10. The Forever Picnic --------------------------------------------------------------------------------------
  {
    name: 'Goggles On', ...SWAP, after: 269, theme: 'blanket', foe: 'cousin', foes: 'cousins', goods: 'pickles', word: 'PICKLES', insects: ['platypus', 'bear10', 'tardi10'], crumbs: 24, done: 'home', goal: 12, par: 95, tough: 2.6, speed: 1.35,
    blurb: 'You\'re the ROYAL PLATYPUS. Stroll politely to the pickles',
    start: 'You\'re the ROYAL PLATYPUS! 🥽 Stroll to the pickle-candy. POSE for the cameras, and everybody stops to admire you',
    outro: 'Twelve pickles! He bows to the left. He bows to the right. He bows to the pickles.',
    trick: { does: 'hush', label: '🥽 Pose!', secs: 3.4, rest: 6, say: 'Ooooh! Everybody stops to look' },
    paths: [
      [[0, 1], [5, 1], [5, 4], [9, 4], [9, 1], [14, 1]],
      [[0, 8], [7, 8], [7, 6], [12, 6], [12, 1], [14, 1]],
    ],
    towers: [['camera', 3, 2, 1], ['cannon', 8, 3, 2], ['oven', 8, 5, 1], ['camera', 10, 2, 2], ['lollipop', 10, 5, 2], ['pickle', 5, 7, 1], ['spinner', 8, 7, 2], ['camera', 11, 5, 1]],
  },
  {
    name: 'Second Helpings', ...HORDE, after: 269, feast: true, theme: 'feast', foe: 'cousin', foes: 'cousins', look: 'showdown', size: [18, 11], curvy: true, only: ['guard10', 'bot10', 'buoy10', 'net10', 'paint10', 'oven', 'pickle'], sugar: 90, tough: 4.2, speed: 1.6, tally: 'fed',
    blurb: 'All the cousins are STILL hungry!',
    start: 'All the cousins are back for SECONDS! 🍽️ And thirds. Fill them up, as fast as you can',
    outro: 'There\'s nothing left but crumbs. "I couldn\'t eat another thing," says somebody, eating the crumbs.',
    path: [[0, 9], [4, 9.4], [8, 9], [9, 6.4], [5.6, 5.4], [2.4, 5], [2.4, 1.8], [6, 1.2], [10, 1.4], [12, 4], [11.6, 7.4], [14, 9.2], [16, 7], [15.6, 3], [17, 1.4]],
    plan: ['guard10', 'bot10', 'buoy10', 'paint10', 'net10', 'oven', 'pickle'], crowd: 22, crowdOut: 90,
    waves: [w(['bear10', 8, 1.1]), w(['bee10', 8, 0.9], ['tardi10', 5, 0.9]), w(['sheep10', 8, 0.8], ['bear10', 8, 0.6]), w(['kraken10', 6, 1.2], ['tardi10', 8, 0.7]), []],
    pour: [['bear10', 0, 4], ['tardi10', 6, 3], ['bee10', 14, 3], ['sheep10', 25, 3], ['kraken10', 40, 2], ['snail10', 60, 1]],
  },
  // ---- And right at the end ----------------------------------------------------------------------------------------
  {
    name: 'The Everything Horde', extra: true, big: true, after: 273, tag: '', plain: true, everything: true, trays: 'all', theme: 'grass', size: [24, 14], foe: 'guest', foes: 'guests', sugar: 140, tough: 1, speed: 1.2, endless: [60, 150], crowdOut: 110, tally: 'full up',
    blurb: 'EVERY tower there is. EVERYBODY you ever met. All at once!',
    start: 'Here come the PARTY BUSES! 🚌 EVERYBODY you ever met is on board, and they\'re STARVING! Every wave opens another tray, till you\'ve got ALL 75 towers',
    outro: 'That\'s everybody, from every adventure there ever was. Thank you for having us! 💛',
    paths: [
      [[0, 2], [8, 2], [8, 6], [3, 6], [3, 11], [12, 11], [12, 3], [18, 3], [18, 8], [15, 8], [15, 11], [22, 11]],
      [[0, 8], [3, 8], [3, 11], [12, 11], [12, 3], [18, 3], [18, 8], [15, 8], [15, 11], [22, 11]],
    ],
    zones: [['harbor', 0, 9, 9, 13], ['tabletop', 10, 5, 16, 13], ['page', 10, 0, 16, 4], ['sky', 17, 0, 23, 8], ['blanket', 17, 9, 23, 13]],
    waves: [
      w(['worker', 10, 0.8], ['runner', 5, 0.7]),
      w(['bee', 10, 0.6], ['drone', 4, 0.9], ['bomber', 2, 1.2]),
      w(['fox', 6, 0.8], ['raccoon', 4, 0.8], ['owl', 4, 0.9], ['bat', 8, 0.4]),
      w(['crab', 8, 0.6], ['barnacle', 5, 0.9], ['kelpbee', 6, 0.7]),
      w(['mouse', 10, 0.5], ['marcher', 6, 0.7], ['tank', 5, 0.8]),
      w(['dot', 10, 0.4], ['bub', 8, 0.6], ['tourant', 6, 0.6], ['gemr', 5, 0.5]),
      w(['sketch', 10, 0.5], ['hedge', 5, 0.8], ['inksnail', 4, 1]),
      w(['pal', 12, 0.5], ['jamfox', 6, 0.7], ['moflin', 4, 0.9]),
      w(['skywhale', 6, 1], ['stormsheep', 8, 0.5], ['mamawhale', 2, 1.4]),
      w(['note', 12, 0.4], ['crabfiddle', 8, 0.6], ['gobbler', 4, 1]),
      w(['bear10', 10, 0.5], ['tardi10', 8, 0.5], ['kraken10', 5, 0.9], ['snail10', 3, 1.2]),
      [],
    ],
    pour: [
      ['worker', 0, 5], ['bee', 3, 4], ['fox', 6, 3], ['crab', 9, 4], ['mouse', 12, 4], ['dot', 15, 5], ['sketch', 18, 4], ['pal', 21, 4], ['stormsheep', 24, 3], ['note', 27, 4], ['bear10', 30, 3],
      ['emperor', 34, 1], ['runner', 38, 4], ['raccoon', 42, 2], ['barnacle', 46, 3], ['judge', 50, 1], ['tank', 54, 2], ['bub', 58, 3], ['hedge', 62, 2], ['jamfox', 66, 3], ['skywhale', 70, 2], ['crabfiddle', 74, 3], ['admiral', 78, 1],
      ['kraken10', 82, 2], ['jelly', 86, 3], ['owl', 90, 2], ['marcher', 94, 3], ['moflin', 98, 2], ['platypus', 102, 1], ['tardi10', 106, 3], ['mamawhale', 110, 1], ['bigbot', 116, 1], ['badger', 122, 1], ['cumulus', 128, 1], ['echo9', 134, 1], ['queen', 140, 1],
    ],
  },
  // ---- The Twelve Days of Christmas (xmas.js) ------------------------------------------------------------------------
  {
    name: 'The Twelve Days of Christmas', extra: true, always: true, number: 276, after: 273, tag: '', theme: 'night', open: true, look: 'xmas', globe: 'tree', xmas: true, size: [20, 9], foe: 'guest', foes: 'guests', sugar: 150, tough: 2.2, rich: 0.45,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    blurb: 'A GIANT Christmas tree to spin! The whole song is climbing up it 🎄',
    start: 'No paths, just a GIANT Christmas tree! 🎄 Drag to spin it. They climb up any side they like, so build all around it',
    outro: 'Twelve days, seventy-eight guests, and one very full Christmas tree. Merry Christmas! 🎄⭐',
    paths: [[[0, 8], [0, 0], [10, 0]], [[6, 8], [6, 0], [10, 0]], [[14, 8], [14, 0], [10, 0]]],
    things: [[2, 5], [5, 7], [8, 4], [10, 6], [12, 3], [15, 6], [17, 3], [18, 7], [4, 2]],
    waves: carol(),
  },
]);
