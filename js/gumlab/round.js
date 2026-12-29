// Gum Roll: the rules (no DOM). The Bubblegum Blob, rolled up into a sticky
// gumball, rolls around a candy world seen from above. Anything smaller
// than it sticks on and it grows; anything much bigger is scenery it bumps
// into (a bump just stops it: nothing falls off, nothing is lost). Grow big
// enough and the scenery becomes candy too: cupcakes, then houses, then
// trees, then mountains. The world goes on for ever (it's made up as you
// roll, the same every time), but it's really a little planet: once the
// ball is huge the drawing shows the curve and then the whole planet, and
// rolling up the planet itself. Then the ball floats off into space and
// keeps going: star candy, space rocks, friendly aliens, comets, moons,
// other planets, candy suns, and at last a whole galaxy.
//
// The last five levels bend what a rolling-up game is:
//   melt    Hot Day: the sun melts the gum: stop rolling things up and the
//           ball shrinks (never below where it started). Keep rolling!
//   shy     Shy Sweets: candy you could roll up runs away from you (not
//           far: it's tied to its spot, so you can always catch it).
//   flip    Upside-Down Sticky: only big things stick. Little ones just
//           roll under the ball, and much bigger ones are still in the way.
//   unroll  Give It Back: the ball starts big and covered in candy. Roll
//           over the candy-shaped spots on the empty ground to put each
//           thing back, and the ball shrinks back down.
//   chase   Runaway Gumdrop: a giant gumdrop rolls round and round. Grow
//           big enough, then catch it!
//
// Levels 16-50 go further. Under the Sea (shells up to whales) and Inside
// the House (crumbs up to the whole house): new worlds, rolled up from
// small. Then odd rules on the candy ground: a magnet (candy comes to
// you), a slippy floor, nap time (only sleeping candy sticks), one colour
// at a time, and wind. Weather: a snowball (grows fast, slides about),
// a rainbow (pick up the colours in order), fog, night, a storm. Puzzles:
// gumdrops only (count them), a treasure hunt, big ones only, shadows,
// bouncy gum (it only sticks when it lands). Past the galaxy into the
// cosmos, then shrinking back down to a crumb. And the finale: a hot sea,
// shy fish, and the farm itself (fields, a runaway tractor, and rolling
// up the whole farm).
//
// Units: mm on the ground. x, y: the ball's middle (where it touches the
// ground); r: its radius. Everything in the world has a size s (about its
// footprint's radius) and stands on a spot.

export const TAU = Math.PI * 2;

/**
 * The things in the world, smallest first. Each is about TIER_STEP times
 * the one before, so there's always something just right to roll up.
 * name: for "You can roll up ... now!".
 */
export const KINDS = Object.freeze([
  { kind: 'sprinkle', name: 'sprinkles' },
  { kind: 'jellybean', name: 'jelly beans' },
  { kind: 'gumdrop', name: 'gumdrops' },
  { kind: 'sweet', name: 'wrapped sweets' },
  { kind: 'marshmallow', name: 'marshmallows' },
  { kind: 'cupcake', name: 'cupcakes' },
  { kind: 'lollipop', name: 'lollipops' },
  { kind: 'donut', name: 'donuts' },
  { kind: 'cake', name: 'cakes' },
  { kind: 'cane', name: 'candy canes' },
  { kind: 'machine', name: 'gumball machines' },
  { kind: 'house', name: 'gingerbread houses' },
  { kind: 'lollytree', name: 'lollipop trees' },
  { kind: 'cotton', name: 'cotton candy trees' },
  { kind: 'castle', name: 'candy castles' },
  { kind: 'jelly', name: 'jelly hills' },
  { kind: 'crystal', name: 'rock candy' },
  { kind: 'choc', name: 'chocolate hills' },
  { kind: 'volcano', name: 'soda volcanoes' },
  { kind: 'mountain', name: 'mountains' },
  { kind: 'peak', name: 'big mountains' },
]);
/** Out in space, after the planet: the same idea, much bigger. */
export const SPACE_KINDS = Object.freeze([
  { kind: 'starcandy', name: 'star candies' },
  { kind: 'spacegum', name: 'space gumballs' },
  { kind: 'rock', name: 'space rocks' },
  { kind: 'alien', name: 'aliens' },
  { kind: 'rocket', name: 'rockets' },
  { kind: 'comet', name: 'comets' },
  { kind: 'satellite', name: 'satellites' },
  { kind: 'asteroid', name: 'asteroids' },
  { kind: 'ufo', name: 'flying saucers' },
  { kind: 'moonlet', name: 'little moons' },
  { kind: 'moon', name: 'moons' },
  { kind: 'cookieplanet', name: 'cookie planets' },
  { kind: 'planet', name: 'planets' },
  { kind: 'ringplanet', name: 'ringed planets' },
  { kind: 'jellyplanet', name: 'jelly planets' },
  { kind: 'giant', name: 'giant planets' },
  { kind: 'sun', name: 'candy suns' },
  { kind: 'bigsun', name: 'big suns' },
  { kind: 'galaxy', name: 'galaxies' },
]);
/** Levels 16-50's worlds: under the sea, inside the house, the farm, and past the galaxy. */
export const SEA_KINDS = Object.freeze(['shell', 'pebble', 'starfish', 'crab', 'seahorse', 'fish', 'jellyfish', 'turtle', 'octopus', 'dolphin', 'boat', 'ship', 'island', 'whale']
  .map((kind, i) => ({ kind, name: ['shells', 'pebbles', 'starfish', 'crabs', 'seahorses', 'fish', 'jellyfish', 'turtles', 'octopuses', 'dolphins', 'boats', 'ships', 'islands', 'whales'][i] })));
export const HOUSE_KINDS = Object.freeze(['crumb', 'button', 'marble', 'block', 'duck', 'sock', 'teddy', 'book', 'cat', 'chair', 'table', 'sofa', 'bed', 'car', 'home']
  .map((kind, i) => ({ kind, name: ['crumbs', 'buttons', 'marbles', 'toy blocks', 'rubber ducks', 'socks', 'teddies', 'books', 'cats', 'chairs', 'tables', 'sofas', 'beds', 'cars', 'houses'][i] })));
export const FARM_KINDS = Object.freeze(['sprinkletree', 'donutbush', 'cakevine', 'sunflower', 'chick', 'hen', 'piglet', 'sheep', 'haybale', 'cow', 'tractor', 'barn', 'silo', 'farmhouse']
  .map((kind, i) => ({ kind, name: ['sprinkle trees', 'donut bushes', 'cake vines', 'lollipop sunflowers', 'chicks', 'hens', 'piglets', 'sheep', 'hay bales', 'cows', 'tractors', 'barns', 'silos', 'farmhouses'][i] })));
export const TINY_KINDS = Object.freeze(['speck', 'cell', 'blob', 'wiggle', 'microbe', 'diatom', 'pollen', 'waterbear', 'dustbunny']
  .map((kind, i) => ({ kind, name: ['sugar specks', 'cells', 'wobbly blobs', 'wigglers', 'microbes', 'glass shells', 'pollen balls', 'water bears', 'dust bunnies'][i] })));
export const COSMOS_KINDS = Object.freeze(['galaxy', 'cluster', 'nebula', 'bubble', 'web']
  .map((kind, i) => ({ kind, name: ['galaxies', 'galaxy clusters', 'nebulas', 'cosmic bubbles', 'the cosmic web'][i] })));
export const TIERS = KINDS.length;
export const TIER_BASE = 2.5;   // mm: a sprinkle
export const TIER_STEP = 1.75;
/** The two places: the candy planet (mm, from a sprinkle) and space (from a 2 m star candy). */
export const REALMS = Object.freeze({
  ground: { kinds: KINDS, base: TIER_BASE },
  space: { kinds: SPACE_KINDS, base: 2000 },
  sea: { kinds: SEA_KINDS, base: 5 },
  house: { kinds: HOUSE_KINDS, base: 4 },
  farm: { kinds: FARM_KINDS, base: 5 },
  cosmos: { kinds: COSMOS_KINDS, base: 60e6 },
  tiny: { kinds: TINY_KINDS, base: 0.012 },
});
/** The size of a thing of this tier (each one varies a little around it). */
export const tierSize = (i, realm = 'ground') => REALMS[realm].base * TIER_STEP ** i;
export const tierCount = (realm = 'ground') => REALMS[realm].kinds.length;

/** Roll up things up to this share of the ball's radius; bigger ones are in the way. */
export const ABSORB = 0.68;
/** Things smaller than this share of the ball are too tiny to bother with (or draw). */
export const TINY = 0.045;
/** Growing: the ball's area goes up by this share of each thing's area. */
export const GROW = 0.055;
/** Top speed: this many ball-radii a second, so it feels the same at every size. */
export const SPEED = 3.4;
export const ACCEL = 6;         // how quickly it gets up to speed (and slows down)
/** A thing is rolled up when it comes this close (share of its size)... */
export const PICK_REACH = 0.7;
/** ...and something too big stops the ball at this share of its size. */
export const SOLID = 0.9;
export const BUMP_SECS = 0.5;   // no new bump sound for this long
/**
 * Boxed in? After this long pushing on big things without rolling anything
 * up, the gum starts to squish, so it can squeeze through gaps (it can
 * never get stuck for good). SQUISH: how far into big things it can go.
 */
export const SQUISH_AFTER = 2.5, SQUISH_RATE = 0.6, SQUISH = 0.6;
export const STUCK_SHOWN = 90;  // things drawn stuck on the ball

/** The planet's radius: the world is really a sphere this big. */
export const PLANET_R = 400000; // 400 m
/** Level 6 ends when the ball is this big: big enough to roll up the planet. */
export const PLANET_GOAL = 150000;
/** The last level ends when the ball is this big: big enough to roll up a galaxy. */
export const GALAXY_GOAL = 150e6; // 150 km

/** Upside-Down Sticky: things this big (share of the ball) stick; smaller roll under. */
export const FLIP_MIN = 0.3, FLIP_MAX = 1.3;
/** Shy Sweets: candy this near (ball radii) runs, this fast (radii a second), this far at most. */
export const SHY_NEAR = 2.5, SHY_SPEED = 1.1, SHY_TETHER = 1.6;
/** Runaway Gumdrop: how fast it goes (start radii a second), round a loop this many start radii across. */
export const RUNNER_SPEED = 1.6, RUNNER_LOOP = 22;
/** Magnet Gum: candy this near (ball radii) is pulled in, this fast. */
export const MAGNET_NEAR = 3, MAGNET_PULL = 1.4;
/** Slippy: how quickly the ball changes speed on a slippy floor (instead of ACCEL). */
export const SLIP_ACCEL = 1.1;
/** Wind: how hard it blows (a share of top speed); a storm's wind turns this fast (radians a second). */
export const WIND = 0.45, STORM_TURN = 0.35;
/** Nap Time: candy sleeps for half of each nap (seconds), awake the other half. */
export const NAP = 4;
/** One Colour / Rainbow: the colour groups; One Colour changes every COLOUR_SECS. */
export const COLOURS = 4, RAINBOW = 6, COLOUR_SECS = 7;
/** Bouncy Gum: one bounce takes this long; it only sticks when it's this low. */
export const HOP = 0.9, HOP_LOW = 0.35;
/** Cell City: a cell too big to roll up splits in two when you bump it (each this share of its size). */
export const SPLIT = 0.62;
/** Wiggle Pond: everything wiggles about this far (its own sizes), this fast. */
export const WIGGLE = 1.2, WIGGLE_SPEED = 1.3;

/** World layout: a tier's things sit in a grid of cells this many sizes wide. */
const CELL = 7;
/** How likely a cell has anything, and how many at most (a little patch). */
const FILL = 0.62, PATCH = 3;

/**
 * The levels: start and goal radius (mm). Each starts where the one before
 * ends. par: seconds for 3 stars (a good roll; checked by the robot player).
 */
export const LEVELS = Object.freeze([
  { name: 'Picnic Patch', say: 'Roll over the little sweets!', start: 10, goal: 40, par: 145 },
  { name: 'Cupcake Corner', say: 'Bigger now. Get the cupcakes!', start: 40, goal: 250, par: 150 },
  { name: 'Gumdrop Town', say: 'Roll up a whole candy town!', start: 250, goal: 1500, par: 120 },
  { name: 'Lollipop Woods', say: 'Trees are candy too!', start: 1500, goal: 9000, par: 140 },
  { name: 'Candy Mountains', say: 'Look, the ground is curving!', start: 9000, goal: 30000, par: 115 },
  { name: 'The Whole Planet', say: 'Grow big enough to roll it up!', start: 30000, goal: PLANET_GOAL, par: 110 },
  { name: 'Star Candy Sky', say: 'Up in space! Grab the star candy.', start: PLANET_GOAL, goal: 700e3, par: 145, space: true },
  { name: 'Comet Chase', say: 'Roll up rockets and comets!', start: 700e3, goal: 3.5e6, par: 130, space: true },
  { name: 'Moon Hop', say: 'Moons and little planets!', start: 3.5e6, goal: 16e6, par: 125, space: true },
  { name: 'Candy Galaxy', say: 'Planets, suns... a whole galaxy!', start: 16e6, goal: GALAXY_GOAL, par: 130, space: true },
  // ---- The weird ones (back on the ground, small again) ----
  { name: 'Hot Day', say: 'The sun melts gum! Keep rolling!', start: 40, goal: 160, par: 140, melt: 0.05 },
  { name: 'Shy Sweets', say: 'The candy runs away! Catch it!', start: 40, goal: 160, par: 160, shy: true },
  { name: 'Upside-Down Sticky', say: 'Only BIG things stick now!', start: 40, goal: 400, par: 95, flip: true },
  { name: 'Give It Back', say: 'Put the candy back in its spots!', start: 400, goal: 50, par: 60, unroll: 16 },
  { name: 'Runaway Gumdrop', say: 'Grow big, then catch the gumdrop!', start: 100, goal: 100 * 3 / ABSORB, par: 130, chase: 3 },
  // ---- Under the Sea. ----
  { name: 'Sandy Shore', say: 'Under the sea! Roll up the shells.', realm: 'sea', start: 10, goal: 40, par: 165 },
  { name: 'Rock Pools', say: 'Crabs and starfish!', realm: 'sea', start: 40, goal: 250, par: 150 },
  { name: 'Coral Reef', say: 'Fish and turtles!', realm: 'sea', start: 250, goal: 1500, par: 200 },
  { name: 'Open Sea', say: 'Dolphins and boats!', realm: 'sea', start: 1500, goal: 6000, par: 130 },
  { name: 'Whale Waters', say: 'Big enough for a whale?', realm: 'sea', start: 6000, goal: 30000, par: 130 },
  // ---- Inside the House. ----
  { name: 'Under the Sofa', say: 'Crumbs and buttons!', realm: 'house', start: 10, goal: 40, par: 145 },
  { name: 'Toy Box', say: 'Toy blocks and rubber ducks!', realm: 'house', start: 40, goal: 250, par: 150 },
  { name: 'Bedroom', say: 'Teddies, books... the cat!', realm: 'house', start: 250, goal: 1500, par: 125 },
  { name: 'Living Room', say: 'Chairs, tables, sofas!', realm: 'house', start: 1500, goal: 9000, par: 140 },
  { name: 'The Whole House', say: 'Roll up the whole house!', realm: 'house', start: 9000, goal: 30000, par: 120 },
  // ---- Odd rules. ----
  { name: 'Magnet Gum', say: 'Candy comes to you!', start: 40, goal: 250, par: 140, magnet: true },
  { name: 'Slippy Floor', say: 'So slippy! Steer early.', start: 250, goal: 1500, par: 150, slip: true },
  { name: 'Nap Time', say: 'Only sleepy candy sticks. Shh!', start: 40, goal: 250, par: 180, nap: true },
  { name: 'One Colour', say: 'Only one colour sticks at a time!', start: 40, goal: 160, par: 240, colour: true },
  { name: 'Windy Day', say: 'The wind pushes you about!', start: 250, goal: 1500, par: 150, wind: 1 },
  // ---- Weather. ----
  { name: 'Snowball', say: 'A snowball! It grows so fast.', start: 10, goal: 250, par: 150, snow: true, grow: 2.2, slip: true },
  { name: 'Rainbow Roll', say: 'Red, orange, yellow... in order!', start: 40, goal: 160, par: 200, rainbow: true },
  { name: 'Foggy Day', say: 'Foggy! Things pop out of the mist.', start: 250, goal: 1500, par: 150, fog: true },
  { name: 'Night Roll', say: 'Night time! The candy glows.', start: 1500, goal: 9000, par: 160, night: true },
  { name: 'Stormy Day', say: 'The wind keeps turning round!', start: 40, goal: 250, par: 160, wind: 1, storm: true },
  // ---- Puzzles. ----
  { name: 'Gumdrops Only', say: 'Only gumdrops stick! Get 75.', start: 16, goal: 16, par: 100, only: 'gumdrop', count: 75 },
  { name: 'Treasure Hunt', say: 'Follow the arrow to the treasure!', start: 40, goal: 40, par: 80, treasure: 6 },
  { name: 'Big Ones Only', say: 'Only BIG things stick!', start: 250, goal: 1500, par: 130, flip: true, flipMin: 0.42, flipMax: 1.2 },
  { name: 'Shadow Land', say: 'Only shadows... until you\'re close!', start: 40, goal: 250, par: 150, peek: true },
  { name: 'Bouncy Gum', say: 'Boing! It sticks when it lands.', start: 250, goal: 1500, par: 160, hop: true },
  // ---- Past the galaxy, and back down. ----
  { name: 'Galaxy Hop', say: 'Past the galaxy! Roll up galaxies.', realm: 'cosmos', space: true, start: GALAXY_GOAL, goal: 450e6, par: 130 },
  { name: 'Nebula Clouds', say: 'Glowing star clouds!', realm: 'cosmos', space: true, start: 450e6, goal: 1.5e9, par: 130 },
  { name: 'Everything!', say: 'Roll up everything there is!', realm: 'cosmos', space: true, start: 1.5e9, goal: 5e9, par: 140 },
  { name: 'Zoom Down', say: 'Put it back and shrink right down!', start: 30000, goal: 30, par: 150, unroll: 24 },
  { name: 'Tidy the House', say: 'Put everything back in the house!', realm: 'house', start: 9000, goal: 40, par: 140, unroll: 18 },
  // ---- Tiny World: shrunk right down, as small as a cell. ----
  { name: 'Shrink Ray', say: 'Zap! Drop your candy and shrink!', realm: 'tiny', start: 3, goal: 0.03, par: 95, unroll: 20 },
  { name: 'Cell City', say: 'Bump big ones: they split in two!', realm: 'tiny', start: 0.03, goal: 0.3, par: 140, split: true },
  { name: 'Wiggle Pond', say: 'Everything wiggles! Hold on!', realm: 'tiny', start: 0.6, goal: 3, par: 160, wiggle: true },
  { name: 'Water Bears', say: 'Grow big, then catch the water bear!', realm: 'tiny', start: 0.25, goal: 0.25 * 3 / ABSORB, par: 150, chase: 3, runner: 'waterbear' },
  { name: 'Back to Big', say: 'Grow back up to crumb size!', realm: 'tiny', start: 0.5, goal: 3, par: 170 },
  // ---- The finale. ----
  { name: 'Hot Beach', say: 'The sun melts gum! Keep rolling!', realm: 'sea', start: 250, goal: 1500, par: 150, melt: 0.05 },
  { name: 'Shy Fish', say: 'The fish swim away! Catch them!', realm: 'sea', start: 40, goal: 250, par: 170, shy: true },
  { name: 'Farm Fields', say: 'The farm! Roll up the crops.', realm: 'farm', start: 16, goal: 150, par: 240 },
  { name: 'Runaway Tractor', say: 'Grow big, then catch the tractor!', realm: 'farm', start: 400, goal: 400 * 3 / ABSORB, par: 150, chase: 3, runner: 'tractor' },
  { name: 'Roll Up the Farm', say: 'Roll up the whole farm!', realm: 'farm', start: 2000, goal: 30000, par: 200 },
  // Levels 56-70: the worlds meet the odd rules.
  { name: 'Foggy Sea', say: 'Fish pop out of the fog!', realm: 'sea', start: 250, goal: 1500, par: 120, fog: true },
  { name: 'Night Reef', say: 'Night under the sea. It glows!', realm: 'sea', start: 1500, goal: 6000, par: 80, night: true },
  { name: 'Windy Shore', say: 'The sea wind pushes you!', realm: 'sea', start: 40, goal: 250, par: 125, wind: 1 },
  { name: 'Upside-Down Sea', say: 'Only BIG sea things stick!', realm: 'sea', start: 40, goal: 400, par: 145, flip: true },
  { name: 'Bouncy Sea', say: 'Boing! Sticks when it lands.', realm: 'sea', start: 250, goal: 1500, par: 160, hop: true },
  { name: 'Magnet Toys', say: 'The toys come to you!', realm: 'house', start: 40, goal: 250, par: 95, magnet: true },
  { name: 'Slippy Kitchen', say: 'A slippy floor! Steer early.', realm: 'house', start: 250, goal: 900, par: 180, slip: true },
  { name: 'Shy Toys', say: 'The toys run away! Catch them!', realm: 'house', start: 40, goal: 250, par: 180, shy: true },
  { name: 'Shadow House', say: 'Only shadows... until close!', realm: 'house', start: 1500, goal: 9000, par: 145, peek: true },
  { name: 'Melty Sofa', say: 'Warm sofa! Keep rolling!', realm: 'house', start: 40, goal: 160, par: 95, melt: 0.05 },
  { name: 'Farm Treasure', say: 'Follow the arrow to the treasure!', realm: 'farm', start: 400, goal: 400, par: 60, treasure: 6 },
  { name: 'Rainbow Toys', say: 'Red, orange, yellow... in order!', realm: 'house', start: 40, goal: 160, par: 180, rainbow: true },
  { name: 'Snowy Night', say: 'A snowball at night! It glows.', start: 10, goal: 250, par: 220, snow: true, grow: 2.2, slip: true, night: true },
  { name: 'Stormy Farm', say: 'The wind keeps turning round!', realm: 'farm', start: 400, goal: 2000, par: 155, wind: 1, storm: true },
  { name: 'Windy Night', say: 'Dark AND windy! Hold on!', start: 1500, goal: 9000, par: 135, night: true, wind: 1 },
]);
/** Free roll: from a tiny gumball to the planet, then on through space, no clock. */
export const FREE = Object.freeze({ name: 'Free Roll', say: 'Start tiny. Grow as big as a galaxy!', start: 10, goal: GALAXY_GOAL, par: Infinity });

// ---- The world ------------------------------------------------------------------------------

/** A little hash: the same numbers always give the same 0..1. */
export function hash(a, b, c, d) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1) ^ Math.imul(d | 0, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/**
 * A new world. seed: which world; clear: keep things too big to roll up
 * away from the start, this far out (so the ball isn't boxed in).
 */
export function newWorld(seed = 1, clear = 0, startR = 10, realm = 'ground', empty = false) {
  return { seed, clear, startR, realm, empty, flee: 0, cells: new Map(), picked: new Set() };
}

const cellSize = (i, realm) => tierSize(i, realm) * CELL;

// The cells looked at lately, for whichever world's being played: the same few are asked for again and again.
const lately = { cells: null, at: new Float64Array(4096), lists: new Array(4096).fill(null) };
/** One cell of one tier, all in one number (it's looked up very often): where w.cells keeps it. */
export const cellAt = (i, cx, cy) => ((cx + 0x400000) * 0x800000 + cy + 0x400000) * 64 + i;
/** The things in one cell of one tier (picked ones included; check w.picked). */
export function cellItems(w, i, cx, cy) {
  const at = cellAt(i, cx, cy);
  const spot = (cx * 73 + cy * 151 + i * 977) & 4095;
  if (lately.cells !== w.cells) { lately.cells = w.cells; lately.lists.fill(null); }
  else if (lately.at[spot] === at && lately.lists[spot]) return lately.lists[spot];
  let list = w.cells.get(at);
  if (list) { lately.at[spot] = at; lately.lists[spot] = list; return list; }
  if (w.cells.size > 80000) { w.cells.clear(); lately.lists.fill(null); } // it's all made again the same way
  list = [];
  if (w.empty) { w.cells.set(at, list); return list; }
  const kinds = REALMS[w.realm].kinds;
  const C = cellSize(i, w.realm), base = tierSize(i, w.realm), sd = w.seed * 31 + i;
  if (hash(sd, cx, cy, 1) < FILL) {
    const n = 1 + Math.floor(hash(sd, cx, cy, 2) * PATCH);
    const mx = cx * C + C * (0.25 + hash(sd, cx, cy, 3) * 0.5);
    const my = cy * C + C * (0.25 + hash(sd, cx, cy, 4) * 0.5);
    for (let j = 0; j < n; j++) {
      const s = base * (0.82 + hash(sd, cx, cy, 10 + j) * 0.36);
      const a = hash(sd, cx, cy, 20 + j) * TAU;
      const d = j === 0 ? 0 : base * (2.4 + hash(sd, cx, cy, 30 + j) * 0.8);
      const x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d;
      if (w.clear && s > w.startR * ABSORB && Math.hypot(x, y) < w.clear + s) continue;
      if (underBigger(w, i, x, y, s)) continue;
      // (Treasure Hunt: nothing too big on the trail from chest to chest.)
      if (w.trail && s > w.startR * ABSORB && nearTrail(w.trail, x, y, w.startR * 5 + s)) continue;
      list.push({ id: `${i},${cx},${cy},${j}`, tier: i, kind: kinds[i].kind, x, y, s, v: hash(sd, cx, cy, 40 + j) });
    }
  }
  w.cells.set(at, list);
  return list;
}

/** Is (x, y) within d of the trail (a list of points, joined up)? */
function nearTrail(pts, x, y, d) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
    const k = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / l2));
    if (Math.hypot(a.x + vx * k - x, a.y + vy * k - y) < d) return true;
  }
  return false;
}

/** Is a spot under something bigger (so nothing smaller is put there)? */
function underBigger(w, i, x, y, s) {
  for (let j = i + 1; j < tierCount(w.realm); j++) {
    const C = cellSize(j, w.realm);
    const cx = Math.floor(x / C), cy = Math.floor(y / C);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (const o of cellItems(w, j, cx + dx, cy + dy)) {
          const far = o.s + s * 0.5;
          if (Math.abs(o.x - x) < far && Math.abs(o.y - y) < far && Math.hypot(o.x - x, o.y - y) < far) return true;
        }
      }
    }
  }
  return false;
}

/** Every thing (not yet rolled up) of tier i within the box x0..x1, y0..y1. */
export function itemsIn(w, i, x0, y0, x1, y1, out = []) {
  const C = cellSize(i, w.realm), pad = tierSize(i, w.realm) * 4 + w.flee;
  const ax = Math.floor((x0 - pad) / C), bx = Math.floor((x1 + pad) / C);
  const ay = Math.floor((y0 - pad) / C), by = Math.floor((y1 + pad) / C);
  for (let cy = ay; cy <= by; cy++) {
    for (let cx = ax; cx <= bx; cx++) {
      for (const o of cellItems(w, i, cx, cy)) {
        if (o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1 && !w.picked.has(o.id)) out.push(o);
      }
    }
  }
  return out;
}

/** The smallest tier worth bothering with for a ball of radius r. */
export const tinyTier = (r, realm = 'ground') => Math.max(0, Math.ceil(Math.log((r * TINY) / (REALMS[realm].base * 1.18)) / Math.log(TIER_STEP)));
/** The biggest tier a ball of radius r can roll up (some of them: they vary). */
export const topTier = (r, realm = 'ground') => Math.floor(Math.log((r * ABSORB) / (REALMS[realm].base * 0.82)) / Math.log(TIER_STEP));
/** Is the round out in space? */
export const inSpace = (s) => s.world.realm === 'space' || s.world.realm === 'cosmos';
/** Can a ball of radius r roll this up? */
export const canTake = (r, o) => o.s <= r * ABSORB;
/** Can this round's ball roll this up (Upside-Down Sticky: only big things)? */
export function takeable(s, o) {
  const L = s.level;
  if (L.flip) return o.s >= s.r * (L.flipMin ?? FLIP_MIN) && o.s <= s.r * (L.flipMax ?? FLIP_MAX);
  if (!canTake(s.r, o)) return false;
  if (L.only && o.kind !== L.only) return false;
  if (L.nap && !asleep(s, o)) return false;
  if (L.colour && groupOf(o, COLOURS) !== s.colour) return false;
  if (L.rainbow && groupOf(o, RAINBOW) !== s.need) return false;
  if (L.hop && s.hop > HOP_LOW) return false;
  return true;
}
/** Things too small to stick roll under the ball (Upside-Down Sticky; and the other picky levels). */
const rollsUnder = (s, o) => {
  const L = s.level;
  if (L.flip) return o.s < s.r * (L.flipMin ?? FLIP_MIN);
  return !!(L.only || L.nap || L.colour || L.rainbow || L.hop) && canTake(s.r, o) && !takeable(s, o);
};
/** Nap Time: is this one asleep now? (Each naps on its own beat.) */
export const asleep = (s, o) => ((s.t / NAP + o.v * 7.3) % 1) < 0.5;
/** One Colour / Rainbow: which colour group a thing is in. */
export const groupOf = (o, n) => Math.floor(((o.v * 13.7) % 1) * n);
/** Bouncy Gum: how high the ball is in its bounce (0 on the ground .. 1). */
export const hopAt = (t) => Math.abs(Math.sin((Math.PI * t) / HOP));
/** The wind now (Windy Day, Stormy Day): a push, as a share of top speed. */
export function windAt(s) {
  const L = s.level;
  if (!L.wind) return { x: 0, y: 0 };
  const a = L.storm ? s.windA + s.t * STORM_TURN : s.windA;
  return { x: Math.cos(a) * WIND * L.wind, y: Math.sin(a) * WIND * L.wind };
}

// ---- A round ---------------------------------------------------------------------------------

export function newRound(index, opts = {}) {
  const free = index === 'free';
  const level = free ? FREE : LEVELS[index];
  const r = level.start;
  const seed = opts.seed ?? (free ? 7 : 11 + index * 13);
  const realm = level.realm ?? (level.space ? 'space' : 'ground');
  // (Upside-Down Sticky: keep only things too big even for it away from the start.)
  const clearR = level.flip ? (r * (level.flipMax ?? FLIP_MAX)) / ABSORB : r;
  const s = {
    index, level, free,
    world: newWorld(seed, r * 5, clearR, realm, !!level.unroll),
    x: 0, y: 0, vx: 0, vy: 0, r,
    aim: { x: 0, y: 0 },          // where the player wants to go (length 0..1)
    spin: [1, 0, 0, 0, 1, 0, 0, 0, 1], // the ball's turn (a 3x3 matrix), for drawing what's stuck on it
    stuck: [],                     // the latest things stuck on: { kind, s, v, at: [x, y, z] on the ball }
    got: 0, bumpT: 0, bumps: 0,
    since: 0, squish: 0, touching: false, // seconds since the last roll-up; how squished; pushing on something
    top: topTier(r, realm),        // the biggest tier it can roll up so far
    count: 0, colour: 0, need: 0, hop: 0, windA: 0.6,
    phase: 'run', t: 0, events: [],
  };
  if (level.treasure) setUpTreasure(s);
  if (level.unroll) setUpUnroll(s);
  if (level.chase) {
    s.runner = { x: 0, y: 0, s: r * level.chase, a: 0.3, kind: level.runner ?? 'gumdrop', v: 0.35 };
    Object.assign(s.runner, runnerAt(level, s.runner.a));
  }
  return s;
}

/**
 * Give It Back: spots for every thing on the ball, along a winding trail,
 * each a little smaller (and nearer) than the one before, as the ball
 * shrinks. The ball starts with all of them stuck on.
 */
function setUpUnroll(s) {
  const L = s.level, n = L.unroll;
  const f = (L.goal / L.start) ** (1 / n);
  s.spots = [];
  let x = 0, y = 0, a = hash(s.world.seed, 5, 5, 5) * TAU;
  for (let j = 0; j < n; j++) {
    const rj = L.start * f ** j;               // about how big the ball is by then
    const realm = s.world.realm, kinds = REALMS[realm].kinds;
    const tier = Math.max(0, Math.min(kinds.length - 1, topTier(rj, realm) - 1));
    const sz = Math.min(rj * 0.5, tierSize(tier, realm) * (0.9 + hash(s.world.seed, j, 1, 2) * 0.2));
    a += (hash(s.world.seed, j, 3, 4) - 0.5) * 2.4;
    const d = rj * (9 + hash(s.world.seed, j, 5, 6) * 4);
    x += Math.cos(a) * d;
    y += Math.sin(a) * d;
    s.spots.push({ id: j, x, y, s: sz, kind: kinds[tier].kind, tier, v: hash(s.world.seed, j, 7, 8), done: false });
    const u = hash(s.world.seed, j, 9, 1) * TAU, w = hash(s.world.seed, j, 9, 2) * 2 - 1;
    const q = Math.sqrt(1 - w * w);
    s.stuck.push({ kind: kinds[tier].kind, tier, s: sz, v: hash(s.world.seed, j, 7, 8), at: [Math.cos(u) * q, Math.sin(u) * q, w], spot: j });
  }
  s.unrollF = f;
}

/** Treasure Hunt: chests along a winding trail; roll over each one to dig it up. */
function setUpTreasure(s) {
  const L = s.level;
  s.chests = [];
  let x = 0, y = 0, a = hash(s.world.seed, 6, 6, 6) * TAU;
  for (let j = 0; j < L.treasure; j++) {
    a += (hash(s.world.seed, j, 13, 4) - 0.5) * 2.2;
    const d = L.start * (14 + j * 5 + hash(s.world.seed, j, 15, 6) * 6);
    x += Math.cos(a) * d;
    y += Math.sin(a) * d;
    s.chests.push({ id: j, x, y, s: L.start * 0.6, done: false });
  }
  s.world.trail = [{ x: 0, y: 0 }, ...s.chests];
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Steer: a direction (x, y), any length; it's capped at 1. */
export function setAim(s, x, y) { aimAt(s, x, y); }
function aimAt(s, x, y) {
  const m = Math.hypot(x, y);
  s.aim = m > 1 ? { x: x / m, y: y / m } : { x, y };
}

/** How far through the level: 0..1, by size (on a log scale, so it ticks along steadily). */
export function progress(s) {
  const L = s.level;
  if (L.unroll) return s.spots.filter((p) => p.done).length / s.spots.length;
  if (L.count) return Math.min(1, s.count / L.count);
  if (L.treasure) return s.chests.filter((p) => p.done).length / s.chests.length;
  return Math.max(0, Math.min(1, Math.log(s.r / L.start) / Math.log(L.goal / L.start)));
}

export function step(s, dt) {
  if (s.phase !== 'run') return;
  s.t += dt;
  s.bumpT = Math.max(0, s.bumpT - dt);
  s.since += dt;
  if (s.touching && s.since > SQUISH_AFTER) s.squish = Math.min(1, s.squish + dt * SQUISH_RATE);
  else if (!s.touching) s.squish = Math.max(0, s.squish - dt * 0.3);
  s.touching = false;
  const L = s.level;
  if (L.melt) {
    // Hot Day: the gum melts in the sun whenever it stops rolling things up
    // (more the longer it stops), but never below the start.
    const r0 = s.r;
    s.r = Math.max(L.start, s.r * (1 - L.melt * Math.min(1, s.since / 1.5) * dt));
    s.melting = s.r < r0;
  }
  if (L.shy) shyStep(s, dt);
  if (L.magnet) magnetStep(s, dt);
  if (L.wiggle) wiggleStep(s);
  if (L.chase && s.runner) runnerStep(s, dt);
  if (L.colour) {
    const c = Math.floor(s.t / COLOUR_SECS) % COLOURS;
    if (c !== s.colour) { s.colour = c; s.events.push({ type: 'colour', colour: c }); }
  }
  if (L.hop) s.hop = hopAt(s.t);
  const top = SPEED * s.r;
  const k = Math.min(1, dt * (L.slip ? SLIP_ACCEL : ACCEL));
  const wind = windAt(s);
  s.vx += ((s.aim.x + wind.x) * top - s.vx) * k;
  s.vy += ((s.aim.y + wind.y) * top - s.vy) * k;
  // Small moves, so nothing is skipped over.
  const dist = Math.hypot(s.vx, s.vy) * dt;
  const n = Math.max(1, Math.ceil(dist / (s.r * 0.4)));
  for (let i = 0; i < n && s.phase === 'run'; i++) move(s, (s.vx * dt) / n, (s.vy * dt) / n);
}

/** Shy Sweets: candy near the ball that it could roll up runs off; the rest wanders home. */
function shyStep(s, dt) {
  const w = s.world;
  w.flee = SHY_TETHER * s.r * 1.2;
  const near = SHY_NEAR * s.r, box = near * 1.5;
  // (only the bigger candy runs: the littlest bits don't bother)
  for (let i = Math.max(tinyTier(s.r, w.realm), s.top - 2); i <= Math.min(tierCount(w.realm) - 1, s.top); i++) {
    for (const o of itemsIn(w, i, s.x - box, s.y - box, s.x + box, s.y + box)) {
      o.hx ??= o.x;
      o.hy ??= o.y;
      const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy) || 1;
      if (d < near && canTake(s.r, o)) {
        o.x += (dx / d) * SHY_SPEED * s.r * dt;
        o.y += (dy / d) * SHY_SPEED * s.r * dt;
        o.runT = s.t;
      } else {
        // wander back home, slowly
        const hx = o.hx - o.x, hy = o.hy - o.y, h = Math.hypot(hx, hy);
        if (h > 1e-6) { const k = Math.min(1, (0.3 * s.r * dt) / h); o.x += hx * k; o.y += hy * k; }
      }
      // never far from its spot (so it can be caught)
      const tx = o.x - o.hx, ty = o.y - o.hy, tl = Math.hypot(tx, ty), max = SHY_TETHER * s.r;
      if (tl > max) { o.x = o.hx + (tx / tl) * max; o.y = o.hy + (ty / tl) * max; }
    }
  }
}

/**
 * Runaway Gumdrop: where it is a way round its loop. The loop passes
 * right by the start, so you meet it (huge) straight away.
 */
export function runnerAt(L, a) {
  const R = RUNNER_LOOP * L.start * 0.5;
  const wob = 1 + Math.sin(a * 3) * 0.18;
  return { x: Math.sin(a) * R * wob, y: R - Math.cos(a) * R * wob };
}

/** Magnet Gum: candy it could roll up, near the ball, slides in towards it. */
function magnetStep(s, dt) {
  const w = s.world;
  w.flee = MAGNET_NEAR * s.r;
  const near = MAGNET_NEAR * s.r;
  for (let i = Math.max(tinyTier(s.r, w.realm), s.top - 3); i <= Math.min(tierCount(w.realm) - 1, s.top); i++) {
    for (const o of itemsIn(w, i, s.x - near, s.y - near, s.x + near, s.y + near)) {
      if (!canTake(s.r, o)) continue;
      const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy) || 1;
      if (d > near) continue;
      const v = Math.min(d, MAGNET_PULL * s.r * dt * (1.5 - d / near));
      o.x += (dx / d) * v; o.y += (dy / d) * v;
      o.runT = s.t;
    }
  }
}

/** Wiggle Pond: everything near the ball wiggles round its own spot. */
function wiggleStep(s) {
  const w = s.world;
  w.flee = WIGGLE * tierSize(tierCount(w.realm) - 1, w.realm);
  const box = s.r * 8;
  for (let i = tinyTier(s.r, w.realm); i < tierCount(w.realm); i++) {
    for (const o of itemsIn(w, i, s.x - box, s.y - box, s.x + box, s.y + box)) {
      o.hx ??= o.x;
      o.hy ??= o.y;
      const k = s.t * WIGGLE_SPEED + o.v * 40;
      o.x = o.hx + Math.sin(k) * o.s * WIGGLE;
      o.y = o.hy + Math.sin(k * 0.7 + 1.3) * o.s * WIGGLE * 0.8;
    }
  }
}

function runnerStep(s, dt) {
  const g = s.runner, L = s.level;
  g.a += (RUNNER_SPEED * L.start * dt) / (RUNNER_LOOP * L.start * 0.5);
  Object.assign(g, runnerAt(L, g.a));
}

function move(s, dx, dy) {
  const x0 = s.x, y0 = s.y;
  s.x += dx;
  s.y += dy;
  touch(s);
  roll(s, s.x - x0, s.y - y0);
}

/** Roll things up, and get stopped by the ones that are too big. */
function touch(s) {
  const w = s.world;
  if (s.spots) putBack(s);
  if (s.chests) digUp(s);
  if (s.runner) touchRunner(s);
  if (s.phase !== 'run') return;
  const from = tinyTier(s.r, w.realm), n = tierCount(w.realm);
  for (let i = from; i < n; i++) {
    const big = tierSize(i, w.realm) * 1.2;
    const reach = s.r + big;
    const near = itemsIn(w, i, s.x - reach, s.y - reach, s.x + reach, s.y + reach);
    for (const o of near) {
      if (s.phase !== 'run') return;
      if (rollsUnder(s, o)) continue;
      const d = Math.hypot(o.x - s.x, o.y - s.y);
      if (takeable(s, o)) {
        if (d < s.r + o.s * PICK_REACH) pick(s, o);
      } else if (d < s.r + o.s * SOLID * (1 - SQUISH * s.squish)) {
        // Too big: slide off it.
        s.touching = true;
        const nx = d ? (s.x - o.x) / d : 1, ny = d ? (s.y - o.y) / d : 0;
        const want = s.r + o.s * SOLID * (1 - SQUISH * s.squish);
        s.x = o.x + nx * want;
        s.y = o.y + ny * want;
        const into = s.vx * nx + s.vy * ny;
        if (s.level.split && into < 0 && o.s * SPLIT <= s.r * ABSORB * 1.6 && splitUp(s, o)) continue;
        if (into < 0) {
          s.vx -= into * nx * 1.3;
          s.vy -= into * ny * 1.3;
          if (s.bumpT <= 0 && -into > SPEED * s.r * 0.35) {
            s.bumpT = BUMP_SECS;
            s.bumps++;
            s.events.push({ type: 'bump', kind: o.kind, tier: o.tier, need: o.s / (s.level.flip ? FLIP_MAX : ABSORB) });
          }
        }
      }
    }
  }
}

/** Cell City: a bumped cell splits into two smaller ones (the same kind), on either side. */
function splitUp(s, o) {
  const w = s.world;
  if (o.tier < 1) return false;
  w.picked.add(o.id);
  w.splits = (w.splits ?? 0) + 1;
  const i = o.tier - 1, C = cellSize(i, w.realm);
  const a = Math.atan2(o.y - s.y, o.x - s.x) + Math.PI / 2;
  for (const k of [-1, 1]) {
    const x = o.x + Math.cos(a) * o.s * 0.55 * k, y = o.y + Math.sin(a) * o.s * 0.55 * k;
    const kid = { id: `split${w.splits}${k}`, tier: i, kind: o.kind, x, y, s: o.s * SPLIT, v: o.v, split: s.t };
    cellItems(w, i, Math.floor(x / C), Math.floor(y / C)).push(kid);
  }
  s.events.push({ type: 'split', x: o.x, y: o.y, s: o.s, kind: o.kind });
  return true;
}

/** Give It Back: rolling over an empty spot puts its thing back, and the ball shrinks. */
function putBack(s) {
  for (const p of s.spots) {
    if (p.done || Math.hypot(p.x - s.x, p.y - s.y) > s.r * 0.8 + p.s) continue;
    p.done = true;
    s.got++;
    s.since = 0;
    const k = s.stuck.findIndex((st) => st.spot === p.id);
    if (k >= 0) s.stuck.splice(k, 1);
    s.r = Math.max(s.level.goal, s.r * s.unrollF);
    const left = s.spots.filter((q) => !q.done).length;
    s.events.push({ type: 'putBack', kind: p.kind, tier: p.tier, x: p.x, y: p.y, s: p.s, left });
    if (!left) {
      s.phase = 'won';
      s.events.push({ type: 'goal', t: s.t, unrolled: true });
      return;
    }
  }
}

/** Treasure Hunt: roll over a chest to dig it up. */
function digUp(s) {
  for (const p of s.chests) {
    if (p.done || Math.hypot(p.x - s.x, p.y - s.y) > s.r + p.s) continue;
    p.done = true;
    const left = s.chests.filter((q) => !q.done).length;
    s.events.push({ type: 'treasure', x: p.x, y: p.y, s: p.s, left });
    if (!left) {
      s.phase = 'won';
      s.events.push({ type: 'goal', t: s.t, treasure: true });
      return;
    }
  }
}

/** Runaway Gumdrop: too big, it's in the way; big enough, catch it and win. */
function touchRunner(s) {
  const g = s.runner;
  const d = Math.hypot(g.x - s.x, g.y - s.y);
  if (canTake(s.r, g)) {
    if (d < s.r + g.s * PICK_REACH) {
      s.got++;
      s.stuck.push({ kind: g.kind, tier: 0, s: g.s, v: g.v, at: [0, 0, 1] });
      s.runner = null;
      s.phase = 'won';
      s.events.push({ type: 'pick', kind: g.kind, tier: s.top, x: g.x, y: g.y, s: g.s });
      s.events.push({ type: 'goal', t: s.t, caught: true });
    }
    return;
  }
  const want = s.r + g.s * SOLID;
  if (d >= want) return;
  s.touching = true;
  const nx = d ? (s.x - g.x) / d : 1, ny = d ? (s.y - g.y) / d : 0;
  s.x = g.x + nx * want;
  s.y = g.y + ny * want;
  const into = s.vx * nx + s.vy * ny;
  if (into < 0) { s.vx -= into * nx * 1.3; s.vy -= into * ny * 1.3; }
  if (s.bumpT <= 0) {
    s.bumpT = BUMP_SECS * 2;
    s.bumps++;
    s.events.push({ type: 'bump', kind: g.kind, tier: 0, need: g.s / ABSORB, runner: true });
  }
}

function pick(s, o) {
  const w = s.world;
  w.picked.add(o.id);
  s.got++;
  s.since = 0;
  s.r = Math.sqrt(s.r * s.r + GROW * (s.level.grow ?? 1) * o.s * o.s);
  if (s.level.rainbow) { s.need = (s.need + 1) % RAINBOW; s.events.push({ type: 'colour', colour: s.need }); }
  if (s.level.count) s.count++;
  // Where it sticks: the side of the ball it touched, turned into the ball's own frame.
  const d = Math.hypot(o.x - s.x, o.y - s.y) || 1;
  const wx = (o.x - s.x) / d * 0.85, wy = (o.y - s.y) / d * 0.85, wz = 0.5 + o.v * 0.3;
  const m = s.spin; // world = M * local, so local = M^T * world
  const at = [m[0] * wx + m[3] * wy + m[6] * wz, m[1] * wx + m[4] * wy + m[7] * wz, m[2] * wx + m[5] * wy + m[8] * wz];
  const al = Math.hypot(...at) || 1;
  s.stuck.push({ kind: o.kind, tier: o.tier, s: o.s, v: o.v, at: at.map((c) => c / al) });
  if (s.stuck.length > STUCK_SHOWN * 2) s.stuck.splice(0, s.stuck.length - STUCK_SHOWN);
  s.events.push({ type: 'pick', kind: o.kind, tier: o.tier, x: o.x, y: o.y, s: o.s });
  const kinds = REALMS[w.realm].kinds;
  const top = topTier(s.r, w.realm);
  if (top > s.top) {
    s.top = top;
    if (top < kinds.length) s.events.push({ type: 'grow', tier: top, name: kinds[top].name });
  }
  if (s.level.chase || s.level.treasure) {
    // (the goal is catching the gumdrop, or the treasure: see touchRunner, digUp)
  } else if (s.level.count) {
    if (s.count >= s.level.count) { s.phase = 'won'; s.events.push({ type: 'goal', t: s.t, counted: true }); }
  } else if (s.r >= s.level.goal) {
    s.phase = 'won';
    s.events.push({ type: s.level.goal >= GALAXY_GOAL ? 'galaxy' : s.level.goal === PLANET_GOAL ? 'planet' : 'goal', t: s.t });
  } else if (w.realm === 'ground' && s.r >= PLANET_GOAL) {
    // Free Roll: the planet's rolled up; off into space we go.
    s.events.push({ type: 'planet', t: s.t, on: true });
    toSpace(s);
  }
}

/** Float off into space (keeping everything stuck on). */
export function toSpace(s) {
  s.world = newWorld(s.world.seed + 1, s.r * 5, s.r, 'space');
  s.x = 0; s.y = 0; s.vx = 0; s.vy = 0;
  s.top = topTier(s.r, 'space');
  s.target = null;
  s.skip = new Set();
}

/** Turn the ball as it rolls (for drawing the things stuck on it). */
function roll(s, dx, dy) {
  const d = Math.hypot(dx, dy);
  if (!d) return;
  // Rolling along (dx, dy) turns the ball about the axis up x motion.
  const ax = -dy / d, ay = dx / d;
  const a = d / s.r, c = Math.cos(a), sn = Math.sin(a), t = 1 - c;
  const R = [t * ax * ax + c, t * ax * ay, sn * ay,
    t * ax * ay, t * ay * ay + c, -sn * ax,
    -sn * ay, sn * ax, c];
  const m = s.spin, o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = R[i * 3] * m[j] + R[i * 3 + 1] * m[3 + j] + R[i * 3 + 2] * m[6 + j];
  s.spin = o;
}

/** Where a stuck thing is now, in the world's frame (a unit vector; z is up). */
export function stuckAt(s, st) {
  const m = s.spin, [x, y, z] = st.at;
  return [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
}

// ---- Scoring -----------------------------------------------------------------------------------

/** Stars for a finished level: 3 at par, 2 within half again, else 1. */
export function stars(s) {
  if (s.phase !== 'won') return 0;
  const par = s.level.par;
  return s.t <= par ? 3 : s.t <= par * 1.5 ? 2 : 1;
}

export function summary(s) {
  return { won: s.phase === 'won', stars: stars(s), got: s.got, secs: Math.round(s.t), size: sizeText(s.r) };
}

/** The ball's size for people: its width, in cm, m or km. */
export function sizeText(r) {
  const mm = r * 2;
  if (mm < 0.1) return `${Math.round(mm * 1000)} µm`;
  if (mm < 10) return `${mm.toFixed(mm < 1 ? 2 : 1)} mm`;
  if (mm < 1000) return `${mm < 100 ? (mm / 10).toFixed(1) : Math.round(mm / 10)} cm`;
  if (mm < 1e6) return `${mm < 10000 ? (mm / 1000).toFixed(1) : Math.round(mm / 1000)} m`;
  return `${mm < 1e7 ? (mm / 1e6).toFixed(1) : Math.round(mm / 1e6)} km`;
}

// ---- A robot player (for the tests and the demo) ---------------------------------------------

/** Worth heading for: takeable, or will be soon (the next colour of the rainbow; candy about to nap; the ball coming down). */
function wantable(s, o) {
  const L = s.level;
  if (L.nap || L.colour || L.hop) {
    if (!canTake(s.r, o) || (L.only && o.kind !== L.only)) return false;
    if (L.colour && groupOf(o, COLOURS) !== s.colour) return false;
    if (L.nap) { const k = ((s.t / NAP + o.v * 7.3) % 1); if (k > 0.4 && k < 0.92) return false; }
    return true;
  }
  return takeable(s, o);
}

/**
 * Steer towards the best thing to roll up nearby: big and close. If
 * nothing's in reach, wander. Sticks with a target for a while, and gives
 * up on one it keeps bumping on the way to.
 */
export function autoplay(s) {
  const w = s.world;
  // (in the tiny world, aim in µm, not mm, or it creeps along)
  const setAim = (s, x, y) => { const k = w.realm === 'tiny' ? 1000 : 1; aimAt(s, x * k, y * k); };
  if (s.spots) {
    // Give It Back: along the trail, to the next empty spot (or a nearer one right by it).
    let best = s.spots.find((p) => !p.done), bd = best ? Math.hypot(best.x - s.x, best.y - s.y) : Infinity;
    for (const p of s.spots) {
      if (p.done) continue;
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < bd * 0.5) { bd = d; best = p; }
    }
    if (best) setAim(s, best.x - s.x, best.y - s.y);
    return;
  }
  if (s.chests && s.r >= s.level.start * 1.6) {
    // Treasure Hunt: once it's grown a bit, off to the nearest chest.
    let best = null, bd = Infinity;
    for (const p of s.chests) {
      if (p.done) continue;
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best && !(s.detour > 0)) { setAim(s, best.x - s.x, best.y - s.y); if (Math.hypot(s.vx, s.vy) > SPEED * s.r * 0.3) return; }
  }
  if (s.runner && canTake(s.r, s.runner)) {
    // Big enough: go and catch the gumdrop (aiming a little ahead of it).
    const g = s.runner, R = RUNNER_LOOP * s.level.start * 0.5;
    const ahead = Math.min(1, Math.hypot(g.x - s.x, g.y - s.y) / (SPEED * s.r)) * (RUNNER_SPEED * s.level.start) / R;
    const p = runnerAt(s.level, g.a + ahead);
    setAim(s, p.x - s.x, p.y - s.y);
    return;
  }
  const look = s.r * 9;
  s.skip ??= new Set();
  // Stuck against something too big? Give up on that target and go round.
  const slow = Math.hypot(s.vx, s.vy) < SPEED * s.r * 0.4 && Math.hypot(s.aim.x, s.aim.y) > 0.5;
  s.slowT = slow ? (s.slowT ?? 0) + 1 : 0;
  if (s.slowT > 20) {
    if (s.target) s.skip.add(s.target.id);
    s.target = null;
    s.detour = 40;
    s.wander = Math.atan2(s.aim.y, s.aim.x) + ((s.detours = (s.detours ?? 0) + 1) % 3 ? 1.9 : -1.9); // the same every run
    s.slowT = 0;
  }
  if (s.detour > 0) {
    s.detour--;
    setAim(s, Math.cos(s.wander), Math.sin(s.wander));
    return;
  }
  // Chasing the same thing for ages (sliding round something in the way)? Give up on it.
  if (s.target && s.target === s.chasing) {
    if (++s.chaseT > 240) { s.skip.add(s.target.id); s.target = null; s.chaseT = 0; }
  } else { s.chasing = s.target; s.chaseT = 0; }
  let tgt = s.target && !w.picked.has(s.target.id) && s.targetT > 0 ? s.target : null;
  s.targetT = (s.targetT ?? 0) - 1;
  if (!tgt) {
    let best = -Infinity;
    const upTo = s.level.flip ? tierCount(w.realm) - 1 : s.top + 1;
    for (let i = tinyTier(s.r, w.realm); i <= Math.min(tierCount(w.realm) - 1, upTo); i++) {
      for (const o of itemsIn(w, i, s.x - look, s.y - look, s.x + look, s.y + look)) {
        if (!wantable(s, o) || s.skip.has(o.id)) continue;
        const d = Math.hypot(o.x - s.x, o.y - s.y);
        const score = (o.s * o.s) / (s.r * s.r) / (0.4 + d / s.r);
        if (score > best) { best = score; tgt = o; }
      }
    }
    s.target = tgt;
    s.targetT = 60;
  }
  if (tgt) setAim(s, tgt.x - s.x, tgt.y - s.y);
  else {
    // Nothing in sight: head off one way (turning when stuck, above).
    s.wander ??= 0;
    setAim(s, Math.cos(s.wander), Math.sin(s.wander));
  }
}
