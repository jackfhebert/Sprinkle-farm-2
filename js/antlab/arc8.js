// Sugar Ants, Arc 8: The Cloud-Whale Observatory (docs/sugar-ants-story-plan.md).
// The levels only: plain data, on the end of LEVELS in round.js, after The Backwards Harvest.
// The rules for whales, chimes and lightning are in pod.js.
//
//   doors: { at, dir, for, lay }: where they come in, and which way they're going. for: only that kind
//     (with nothing, it's for whales and babies). lay: which altitude (0 high, 1 middle, 2 low).
//   arch: { at, dir, need }: the Sunset Arch. need: it's shut till it's had that much lightning.
//   gardens: [col, row, lay]: candy-floss gardens to go round.
//   docks: you can build on a whale's back. flower: where the Lantern Lure Flower starts.
//   shades: squares under a dark cloud, where moths can't see a chime. snags: where tangle-clouds settle.
//   tiers: three altitudes. rodeo: how many bolts through four linked rods it takes to clear the sky.
//   backs: [from, to]: three colossal whales. They're the only thing to build on, and they sway.
//   plan: what the test robot builds. A wave's group is [kind, how many, seconds between, which door].

const w = (...groups) => groups;
const across = (r) => [[0, r], [15, r]];
const SKY = { pod: true, theme: 'pod', foe: 'visitor', foes: 'visitors', tough: 1, rocks: 0 };
const E = [1, 0], W = [-1, 0], S = [0, 1], N = [0, -1];

export const ARC8 = Object.freeze([
  {
    name: 'First Fin Above the Barn', ...SKY, look: 'morning', only: ['chime'], sugar: 34, plan: ['chime'], path: across(4),
    start: 'A baby SKY WHALE! 🐋 It isn\'t a baddie. Hang up a WIND CHIME, and it swims the way the arrow points',
    outro: 'The little whale sings a note, and every cow in the valley moos it back. 🐄',
    doors: [{ at: [0, 4], dir: E }, { at: [0, 7], dir: E }], arch: { at: [15, 2] }, gardens: [[5, 4], [9, 6], [12, 5]],
    waves: [w(['skywhale', 1, 1, 0]), w(['skywhale', 2, 5, 0]), w(['skywhale', 2, 5, 1]), w(['skywhale', 2, 5, 0], ['skywhale', 2, 5, 1]), w(['skywhale', 6, 3.5])],
  },
  {
    name: 'Woolly Sparks', ...SKY, look: 'storm', only: ['chime', 'rod'], sugar: 46, plan: ['chime', 'rod'], path: across(5),
    start: 'STORM-SHEEP! 🐑⚡ Their lightning makes chimes go frizzy. A GROUNDING ROD catches it, and makes them sing LOUDER',
    outro: 'The sheep shake themselves, and it snows wool for an hour. Everybody gets a scarf. 🧣',
    doors: [{ at: [0, 7], dir: E }, { at: [0, 2], dir: E }, { at: [15, 5], dir: W, for: 'stormsheep' }], arch: { at: [15, 8] }, gardens: [[4, 2], [8, 7], [11, 4], [13, 6]],
    waves: [w(['skywhale', 2, 5, 0]), w(['stormsheep', 4, 1.4], ['skywhale', 3, 5, 0]), w(['stormsheep', 5, 1.2], ['skywhale', 3, 5, 1]), w(['stormsheep', 4, 1.2], ['skywhale', 4, 4], ['stormsheep', 5, 1.2]), w(['stormsheep', 7, 1], ['skywhale', 7, 3.4], ['stormsheep', 5, 1])],
  },
  {
    name: 'All Aboard the Whale-Back!', ...SKY, look: 'noon', only: ['chime', 'cushion'], sugar: 52, docks: true, plan: ['chime'], path: across(5),
    start: 'SPARK-FLEAS make whales SNEEZE! 🤧 TAP a whale to build a DUSTER on its back. Tap again for a little chime',
    outro: 'One flea stays on. It\'s called Gerald, and the whale likes it. 🪳',
    doors: [{ at: [0, 5], dir: E }, { at: [4, 0], dir: S }, { at: [8, 9], dir: N, for: 'sparkflea' }], arch: { at: [15, 5] }, gardens: [[4, 5], [7, 2], [10, 7], [11, 3]],
    waves: [w(['skywhale', 2, 6, 0]), w(['skywhale', 2, 6, 0], ['sparkflea', 3, 2]), w(['skywhale', 3, 5, 1], ['sparkflea', 5, 1.6]), w(['skywhale', 3, 4, 0], ['sparkflea', 7, 1.2], ['skywhale', 2, 4, 1]), w(['skywhale', 3, 3.4], ['sparkflea', 9, 1], ['skywhale', 4, 3.4], ['sparkflea', 5, 1])],
  },
  {
    name: 'The Flower Drag', ...SKY, look: 'lagoon', only: ['chime', 'rod'], sugar: 50, flower: [7, 5], plan: ['chime'], path: across(5),
    start: 'Lost BABIES! 🐳 DRAG the LANTERN FLOWER with your finger. They follow it, back to their mama',
    outro: 'All home, and all in a row. The smallest one\'s still got the flower. 🌼',
    doors: [{ at: [0, 5], dir: E }, { at: [0, 8], dir: E }, { at: [8, 0], dir: S }, { at: [11, 9], dir: N }], arch: { at: [15, 3] }, gardens: [[4, 4], [8, 7], [11, 5], [6, 1]],
    waves: [w(['mamawhale', 1, 1, 0], ['babywhale', 1, 1, 2]), w(['babywhale', 2, 3, 2], ['mamawhale', 1, 1, 0]), w(['babywhale', 2, 2, 3], ['mamawhale', 1, 1, 1], ['babywhale', 1, 1, 2]), w(['babywhale', 2, 2, 2], ['mamawhale', 1, 1, 0], ['babywhale', 2, 3, 3], ['mamawhale', 1, 1, 1]), w(['babywhale', 3, 3, 2], ['mamawhale', 2, 9, 0], ['babywhale', 3, 3, 3], ['mamawhale', 2, 9, 1])],
  },
  {
    name: 'Comet Moth Night', ...SKY, look: 'starlight', only: ['chime', 'rod'], sugar: 60, flower: [13, 8], shades: [[4, 2], [5, 2], [4, 3], [5, 3], [9, 6], [10, 6], [9, 7], [10, 7], [12, 3], [12, 4]], plan: ['chime'], path: across(5),
    start: 'COMET MOTHS love a bright chime! ☄️ They can\'t see the ones under DARK CLOUDS. Or keep them busy with the FLOWER',
    outro: 'The moths make a wish on each other. Nobody tells what they wished. ✨',
    doors: [{ at: [0, 6], dir: E }, { at: [0, 1], dir: E }, { at: [15, 9], dir: W, for: 'cometmoth' }, { at: [7, 0], dir: S, for: 'cometmoth' }], arch: { at: [15, 5] }, gardens: [[4, 6], [7, 3], [11, 7], [12, 5]],
    waves: [w(['skywhale', 2, 5, 0]), w(['cometmoth', 1, 1], ['skywhale', 3, 5, 0]), w(['cometmoth', 2, 3], ['skywhale', 4, 4.4]), w(['cometmoth', 3, 2.4], ['skywhale', 5, 4]), w(['cometmoth', 3, 2], ['skywhale', 5, 3.6], ['cometmoth', 2, 2], ['skywhale', 3, 3.6])],
  },
  {
    name: 'Airship Traffic Jam', ...SKY, look: 'busy', only: ['chime', 'cushion', 'rod'], sugar: 64, plan: ['chime', 'cushion'], path: across(4),
    start: 'Captain Taffybeard\'s AIRSHIPS sail straight across! 🏴‍☠️ Put a FLUFF-CUSHION in their way, and BOING, back they go',
    outro: '"Terribly sorry!" shouts Taffybeard, upside down. "Do keep the confetti!" 🎊',
    doors: [{ at: [0, 4], dir: E }, { at: [0, 8], dir: E }, { at: [5, 0], dir: S, for: 'skyship' }, { at: [9, 9], dir: N, for: 'skyship' }, { at: [12, 0], dir: S, for: 'skyship' }], arch: { at: [15, 6] }, gardens: [[3, 6], [7, 4], [10, 7], [13, 3]],
    waves: [w(['skywhale', 2, 5, 0], ['skyship', 1, 1, 2]), w(['skyship', 2, 5, 2], ['skywhale', 3, 4.4, 0]), w(['skyship', 3, 4], ['skywhale', 4, 4]), w(['skyship', 3, 3], ['skywhale', 4, 4], ['skyship', 3, 3]), w(['skyship', 6, 2.4], ['skywhale', 8, 3.4], ['skyship', 6, 2.4])],
  },
  {
    name: 'The Grumpy Monocle', ...SKY, look: 'monocle', only: ['chime', 'rod', 'cushion'], sugar: 70, plan: ['chime'], path: across(4),
    start: 'GRANDPA CUMULUS! 🧐 He\'s ENORMOUS, and rather deaf. He only hears THREE chimes singing together, right beside him',
    outro: '"Oh, they\'re TOWERS," says Grandpa Cumulus. "I thought you were rival thunderclouds. Carry on." ☁️',
    doors: [{ at: [0, 3], dir: E }, { at: [0, 7], dir: E }], arch: { at: [15, 7] }, gardens: [[10, 2], [5, 6], [12, 4]],
    waves: [w(['skywhale', 3, 5]), w(['cumulus', 1, 1, 0]), w(['skywhale', 5, 4]), w(['skywhale', 2, 4, 1], ['cumulus', 1, 1, 0], ['skywhale', 3, 4, 1]), w(['cumulus', 1, 1, 0], ['skywhale', 6, 4], ['cumulus', 1, 1, 0])],
  },
  {
    name: 'Three Altitudes', ...SKY, look: 'layers', only: ['chime', 'rod'], sugar: 98, tiers: true, plan: ['chime', 'rod'], path: across(5),
    start: 'HIGH, MIDDLE and LOW! ☁️ A whale only hears chimes on its own cloud. Tap a chime, and send it UP or DOWN',
    outro: 'From the top you can see the bottom. From the bottom you can see everybody\'s tummies. 🐋',
    doors: [{ at: [0, 1], dir: E, lay: 0 }, { at: [0, 5], dir: E, lay: 1 }, { at: [0, 8], dir: E, lay: 2 }, { at: [15, 1], dir: W, lay: 0, for: 'stormsheep' }], arch: { at: [15, 5] }, gardens: [[6, 5, 1], [10, 8, 2], [9, 2, 0], [12, 5, 1], [5, 7, 2]],
    waves: [w(['skywhale', 2, 4, 1]), w(['skywhale', 2, 4, 0], ['skywhale', 1, 4, 1]), w(['stormsheep', 5, 1.2], ['skywhale', 3, 4, 2], ['skywhale', 3, 4, 0]), w(['skywhale', 6, 3], ['stormsheep', 6, 1.1]), w(['stormsheep', 6, 1], ['skywhale', 9, 2.6], ['stormsheep', 6, 1])],
  },
  {
    name: 'Static Rodeo', ...SKY, look: 'rodeo', only: ['rod', 'chime', 'cushion'], sugar: 78, rodeo: 3, rods: 4, plan: ['chime', 'rod'], path: across(4),
    start: 'Yee-haw! ⚡ Link FOUR rods in a chain, and let the sheep zap them. Fill the lasso, and every flea in the sky goes POOF',
    outro: 'The sheep take a bow. One of them\'s wearing a tiny hat. Nobody saw it put it on. 🤠',
    doors: [{ at: [0, 2], dir: E }, { at: [0, 8], dir: E }, { at: [15, 4], dir: W, for: 'stormsheep' }, { at: [0, 5], dir: E, for: 'stormsheep' }, { at: [6, 9], dir: N, for: 'sparkflea' }, { at: [10, 0], dir: S, for: 'sparkflea' }], arch: { at: [15, 7] }, gardens: [[5, 2], [7, 7], [12, 5], [10, 2]],
    waves: [w(['stormsheep', 5, 1.2], ['skywhale', 2, 5, 0]), w(['stormsheep', 6, 1], ['skywhale', 3, 4], ['sparkflea', 2, 3]), w(['stormsheep', 6, 1], ['skywhale', 4, 4], ['sparkflea', 4, 2], ['stormsheep', 5, 1]), w(['stormsheep', 8, 0.9], ['skywhale', 5, 3.6], ['sparkflea', 6, 1.6], ['stormsheep', 5, 1]), w(['stormsheep', 9, 0.8], ['skywhale', 5, 3.4], ['sparkflea', 8, 1.4], ['stormsheep', 8, 0.8], ['skywhale', 3, 3.4])],
  },
  {
    name: 'Horizon Gate', ...SKY, look: 'sunset', only: ['chime', 'rod', 'cushion'], sugar: 80, docks: true, flower: [3, 8], snags: [[6, 4], [9, 5], [11, 3], [5, 7]], plan: ['chime', 'cushion'], path: across(5),
    start: 'TANGLE-CLOUDS! 🌫️ They park right in the way, and whales get stuck. TAP one three times to untangle it',
    outro: 'Five whales go through the arch, one after another. The sky turns pink, just to be polite. 🌅',
    doors: [{ at: [0, 3], dir: E }, { at: [0, 6], dir: E }, { at: [15, 1], dir: W, for: 'tanglecloud' }, { at: [15, 9], dir: W, for: 'sparkflea' }, { at: [8, 0], dir: S, for: 'skyship' }, { at: [5, 9], dir: N, for: 'cometmoth' }], arch: { at: [15, 5] }, gardens: [[4, 3], [8, 7], [12, 6], [10, 2]],
    waves: [w(['tanglecloud', 1, 1], ['skywhale', 3, 4]), w(['tanglecloud', 2, 3], ['skywhale', 4, 4], ['sparkflea', 4, 1.4]), w(['skyship', 2, 4], ['tanglecloud', 3, 2], ['skywhale', 5, 3.6]), w(['cometmoth', 2, 3], ['tanglecloud', 3, 2], ['skywhale', 6, 3.4], ['sparkflea', 6, 1]), w(['tanglecloud', 4, 1.5], ['mamawhale', 1, 1, 0], ['skywhale', 4, 4], ['babywhale', 2, 2, 1], ['sparkflea', 8, 1], ['skyship', 2, 3], ['skywhale', 4, 3])],
  },
  {
    name: 'The Migration Over Sprinkle Valley', ...SKY, look: 'golden', only: ['chime', 'rod', 'cushion'], sugar: 100, docks: true, plan: ['chime', 'rod', 'cushion'], path: across(4), mega: true,
    backs: [[[2, 1], [12, 2]], [[2, 4], [12, 5]], [[2, 7], [12, 8]]],
    start: 'THREE COLOSSAL WHALES! 🐋🐋🐋 Build right on their BACKS. Feed the arch some lightning, and it opens',
    outro: 'Everybody looks down, and gasps. The islands aren\'t floating in a sea. They\'re golden PINS, on an enormous MUSIC BOX... and somebody\'s just turned the crank. 🎵',
    doors: [{ at: [0, 3], dir: E }, { at: [0, 6], dir: E }, { at: [0, 0], dir: E }, { at: [15, 9], dir: W, for: 'stormsheep' }, { at: [15, 1], dir: W, for: 'stormsheep' }, { at: [7, 0], dir: S, for: 'skyship' }, { at: [10, 9], dir: N, for: 'skyship' }, { at: [4, 9], dir: N, for: 'sparkflea' }], arch: { at: [15, 5], need: 16 }, gardens: [[13, 3], [14, 7], [1, 8]],
    waves: [w(['stormsheep', 6, 1.2], ['skywhale', 3, 4, 0]), w(['stormsheep', 6, 1], ['skywhale', 4, 4], ['skyship', 2, 4]), w(['skyship', 3, 3], ['mamawhale', 1, 1, 0], ['babywhale', 2, 2, 1], ['skywhale', 4, 3.6], ['sparkflea', 5, 1.2]), w(['stormsheep', 7, 1], ['skywhale', 6, 3.2], ['skyship', 2, 3], ['sparkflea', 7, 1]), w(['skyship', 3, 3], ['cumulus', 1, 1, 1], ['skywhale', 6, 3], ['stormsheep', 8, 0.9]), w(['stormsheep', 9, 0.8], ['skywhale', 6, 2.8], ['sparkflea', 10, 0.8], ['skyship', 5, 2.4], ['mamawhale', 1, 1, 1], ['babywhale', 3, 1.5, 0], ['skywhale', 5, 2.8])],
  },
]);
