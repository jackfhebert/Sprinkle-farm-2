// Dino Dash: the rules (no DOM). The baby candy dino runs along a side-on
// track. Tap to jump (tap again in the air for a double jump), hold down to
// duck. Hop the gumdrops and chocolate puddles, duck under the flying
// lollipops, and grab the candy on the way. A bump costs a heart and slows
// the dino for a moment; three bumps and it's too tired to go on (try
// again: nothing is lost). Reach the flag to win; stars for the candy.
// Endless mode just keeps going, faster and faster, for a high score.
//
// Later levels bring trickier things: gumballs that roll at you, marshmallows
// that bounce up and down (jump them low, duck them high), wide chocolate
// ponds (a long jump, or a double), and things in pairs, close together.
// And the ground itself changes: hills to run up and down, gaps to jump
// (fall in and the dino bounces back out on the far side, a heart down),
// and candy bridges up high: a second path, with the candy up top and the
// things in the way down below.
//
// The last five levels step inside paintings, and each painting bends a
// rule: melting time (Dali's soft clocks: everything slows to a glide then
// rushes, in waves), a mirror room (Kusama's dots: an upside-down dino on
// the ceiling copies you, and what hangs up there bumps it), floating rocks
// (Magritte: weak gravity, long floaty jumps over open sky), a boogie grid
// (Mondrian: the floor's blocks come and go on the beat), and a gallery
// that runs through all four, one room each.
//
// And five more after those, back outside, where the track stops going
// politely left to right: Down the Hole (a big hole drops the dino into a
// candy cave under the farm; a spring mushroom pops it back out), Flip
// Side (no jumping: tap flips gravity, and the dino runs on the ceiling),
// Round the Bend (the track turns a corner and runs up the screen, then
// along the top upside down, then down: one giant loop), Rewind Run (a bump
// sends time back a couple of seconds instead of costing a heart) and The
// Long Way Home (holes, bends and a wall where it turns right round).
//
// Levels 21-50 go further afield, five to a world. Snowy Peaks (slippy
// ice that speeds you up, rolling snowballs, igloos to duck through, ski
// jumps that launch you over a gap), Under the Sea (no jumping: tap to
// swim up, sink back down, go over or under the fish, coral and jellyfish;
// bubbles give you a ride; currents push you about), Space (floaty moon
// hops, planets that flip you upside down, a track that loops round a
// moon, meteors landing ahead, and a space walk). Then odd rules:
// Backwards Day, Hide and Seek (things vanish as you get near), Twin
// Dinos (one upstairs copies you), Grow and Shrink, and Opposite Day (the
// dino bounces all the time; hold Duck to stay down). Even odder: a
// shadow show, a pop-up book, a giant dino that stomps the candy flat
// (just hop the crops), a dream where bumps turn into pillows, and a
// world that tips like a boat. And a finale: a race with Mama Dino, an egg
// roll, a run through snow, sea and space, a mixed-up run through the odd
// rules, and the long run home to the nest.
//
// Levels 51-65: the Candy Fair (trampolines, conveyor belts, balloons that
// carry you, magnets that pull in the candy, block towers that need a double
// jump), then Weather (gusts of wind, a dark wood lit by fireflies, and
// umbrellas: jump, jump again, then tap once more to glide over a canyon),
// then all of it mixed with the old rules.
//
// Level 66 on is a roller coaster, with rules of its own in coaster.js: the
// functions here hand a coaster round over to it.
//
// Units: x along the track in px (the dino's front-ish middle), h is height
// above the ground in px (up is +).
import { COOKIE_CART, TRACKS, coasterLength, newCoaster, stepCoaster, hopCart, autoCoaster } from './coaster.js';

export const GRAVITY = 2600;
export const JUMP_V = 900;      // a jump: about 155 px high, 0.7 s in the air
export const DOUBLE_V = 760;    // the second jump, in the air
export const FAST_FALL = 2.2;   // ducking in the air pulls you down this much faster
export const HEARTS = 3;
export const BUMP_SECS = 1.4;   // blinking after a bump: can't be bumped again
export const SLOW_SECS = 1.1;   // after a bump the dino is slowed...
export const SLOW_TO = 0.5;     // ...to this much of its speed, then speeds back up
export const PX_PER_M = 50;     // for "metres" on screen

/** The dino's hitbox: from x-BACK to x+FRONT, and up from its feet. */
export const DINO = Object.freeze({ back: 20, front: 22, tall: 64, low: 34 });
/** Candy is picked up within this reach of the dino's box. */
export const REACH = 16;

/** The things in the way. bottom/top: the height they fill (a lollipop flies). */
export const KINDS = Object.freeze({
  gumdrop: { w: 40, bottom: 0, top: 40 },
  tall: { w: 42, bottom: 0, top: 84 },
  puddle: { w: 100, bottom: 0, top: 6 },
  lolly: { w: 36, bottom: 50, top: 98 },
  gumball: { w: 46, bottom: 0, top: 46, roll: 170 },   // rolls at you once it's close
  marsh: { w: 46, bottom: 0, top: 44, bob: 76, period: 1.6 }, // bounces up and down
  pond: { w: 220, bottom: 0, top: 6 },
  drip: { w: 40, bottom: 50, top: 330 },              // a candy drip hanging from a cave's roof: duck under it
  // Snowy Peaks.
  snowman: { w: 44, bottom: 0, top: 80 },
  snowball: { w: 50, bottom: 0, top: 50, roll: 160 },
  igloo: { w: 240, bottom: 50, top: 170 },           // a long igloo tunnel: duck all the way through
  // Under the Sea (and a space walk): swim over them, or under the ones that float.
  coral: { w: 50, bottom: 0, top: 100 },
  kelp: { w: 34, bottom: 0, top: 190 },
  fish: { w: 54, bottom: 60, top: 110 },
  jelly: { w: 46, bottom: 110, top: 160, bob: 60, period: 2.4 },
  rock: { w: 56, bottom: 120, top: 175 },
  // Space, and the giant dino's field.
  meteor: { w: 44, bottom: 0, top: 42 },
  crop: { w: 40, bottom: 0, top: 36 },
  // The fair: a tower of blocks, too tall for one jump.
  tower: { w: 46, bottom: 0, top: 186 },
});
/** Things you duck under (or swim under). */
export const DUCK_KINDS = new Set(['lolly', 'drip', 'igloo']);
/** Things that float in the water (or in space): swim under them or over. */
export const FLOAT_KINDS = new Set(['fish', 'jelly', 'rock']);
/** A gumball starts rolling when it's this far ahead of the dino. */
export const ROLL_FROM = 1100;
/** Things that can come second in a pair (and the ones a pair can start with). */
const PAIR_FIRST = ['gumdrop', 'puddle', 'tall'];
/** The ground: hills up to this high; how steep a slope is; a bridge's height over the ground. */
export const HILL_MAX = 200;
export const SLOPE = 0.38;
export const BRIDGE_UP = 130;
/** Fall this far into a gap and the dino bounces back out (a heart down). */
export const PIT_DEPTH = 110;
/** The dino stands on ground under its back foot or its front foot (a little forgiving). */
const FOOT_BACK = 12, FOOT_FRONT = 14;
/** Paintings: the mirror ceiling's height; floaty gravity and jumps; the beat; melting time's waves. */
export const MIRROR_UP = 340;
export const FLOAT_G = 0.45, FLOAT_JUMP = 0.75;
export const BEAT = 1.2;               // seconds: a block is there for half, gone for half
export const WARP = 0.5, WARP_LEN = 3000; // time runs 1 +/- WARP, a wave every WARP_LEN px
/** The last five: Flip Side's ceiling; rewinding; caves; turns. */
export const CEIL = MIRROR_UP;
export const SNAP_EVERY = 0.1, REWIND_SECS = 2, REWIND_FRAME = 1 / 40;
export const CAVE_DEPTH = 360;   // the cave floor, below the ground above
export const ROOF = 30;          // the cave's roof: this thick, under the ground above
export const SHAFT = 320;        // the open shaft at the end of a cave, up and out
export const SPRING_V = 1520;    // the spring mushroom: right up the shaft and out
export const TURN_LEN = 600;     // a turn of the track takes this long (px)
/** Levels 21-50. Swimming: gentle gravity, a stroke up, the surface; bubbles; currents. */
export const SURF = 340;
export const SWIM_G = 760, SWIM_V = 300, SINK_MAX = 420;
export const RIDE_SECS = 2.2, RIDE_H = 236;
export const CURRENT = 520;
/** Ice: you slide this much faster. A ski ramp launches you this hard. */
export const ICE_FAST = 1.4;
export const SKI_V = 1150, RAMP_LEN = 180, RAMP_UP = 70;
/** The fair. Trampolines throw you this hard; belts carry you along (or hold you back); balloons; magnets. */
export const TRAMP_V = 1250;
export const BELT_ON = 1.32, BELT_BACK = 0.68;
export const MAGNET_SECS = 7, MAGNET_R = 260;
/** Weather: gusts (this strong, a wave every so many px); gliding under an umbrella; the light in the dark. */
export const GUST = 0.3, GUST_LEN = 2600;
export const GLIDE_V = 130, CANYON = 1.45;
export const LIGHT = 430;
/** Twin Dinos: the upstairs floor. Giant dino: this much bigger. Grow and Shrink: sizes and wave. */
export const TWIN_UP = 300;
export const GIANT = 1.8;
export const GROW = 0.42, GROW_LEN = 4200;

/**
 * The levels. gap: seconds of running between one thing and the next
 * (min, max); speed: px/s at the start and at the flag.
 */
export const LEVELS = Object.freeze([
  { name: 'Meadow Dash', say: 'Tap to jump the gumdrops!', theme: 'meadow', length: 9000, speed: [330, 400], gap: [1.3, 2.2], kinds: ['gumdrop'] },
  { name: 'Puddle Path', say: 'Sticky puddles! Jump them too.', theme: 'meadow', length: 11500, speed: [350, 440], gap: [1.15, 1.9], kinds: ['gumdrop', 'puddle'] },
  { name: 'Lolly Lane', say: 'Flying lollipops: hold down to duck!', theme: 'lolly', length: 13000, speed: [360, 460], gap: [1.15, 1.8], kinds: ['gumdrop', 'lolly', 'lolly'] },
  { name: 'Choc River', say: 'Tall gumdrop towers. Jump high!', theme: 'river', length: 15500, speed: [380, 500], gap: [1.05, 1.7], kinds: ['gumdrop', 'puddle', 'tall'] },
  { name: 'Castle Run', say: 'Everything at once. Go go go!', theme: 'castle', length: 18500, speed: [400, 560], gap: [0.95, 1.55], kinds: ['gumdrop', 'puddle', 'tall', 'lolly'] },
  { name: 'Gumball Alley', say: 'Gumballs roll at you. Jump them!', theme: 'sunset', length: 19000, speed: [420, 570], gap: [1.0, 1.55], kinds: ['gumdrop', 'gumball', 'gumball', 'lolly'], land: { chance: 0.45, kinds: ['hill'] } },
  { name: 'Double Hops', say: 'Two at once! Double jump them.', theme: 'lolly', length: 19500, speed: [430, 580], gap: [1.0, 1.5], kinds: ['gumdrop', 'puddle', 'tall', 'lolly'], pairs: 0.45, pairGap: 0.36, second: ['gumdrop', 'gumdrop', 'lolly'], land: { chance: 0.35, kinds: ['gap'] } },
  { name: 'Bouncy Marsh', say: 'Marshmallows bounce! Watch them.', theme: 'meadow', length: 20000, speed: [430, 590], gap: [1.05, 1.55], kinds: ['marsh', 'marsh', 'gumdrop', 'gumball', 'lolly'], land: { chance: 0.3, kinds: ['bridge'] } },
  { name: 'Choc Lake', say: 'Big chocolate ponds: long jumps!', theme: 'river', length: 21000, speed: [450, 610], gap: [1.0, 1.5], kinds: ['pond', 'pond', 'tall', 'lolly', 'marsh'], pairs: 0.25, pairGap: 0.4, second: ['gumdrop', 'lolly'], land: { chance: 0.4, kinds: ['hill', 'gap'] } },
  { name: 'Starry Sprint', say: 'Everything, super fast. You got this!', theme: 'night', length: 23000, speed: [460, 630], gap: [0.95, 1.45], kinds: ['gumdrop', 'tall', 'lolly', 'gumball', 'marsh', 'pond', 'puddle'], pairs: 0.3, pairGap: 0.36, second: ['gumdrop', 'lolly'], land: { chance: 0.4, kinds: ['hill', 'gap', 'bridge'] } },
  // ---- Inside the paintings: each one bends a rule. ----
  { name: 'Melting Time', say: 'Time is melting. Slow... then fast!', art: 'melt', length: 16000, speed: [420, 520], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.3, kinds: ['hill'] } },
  { name: 'Mirror Room', say: 'A mirror dino! Watch the ceiling too.', art: 'mirror', length: 17500, speed: [420, 540], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'lolly', 'gumdrop'] },
  { name: 'Floating Rocks', say: 'Floaty jumps from rock to rock!', art: 'float', length: 17500, speed: [400, 500], gap: [1.1, 1.6], kinds: ['gumdrop', 'lolly', 'marsh'], land: { chance: 0.75, kinds: ['gap', 'gap', 'bridge'] } },
  { name: 'Boogie Grid', say: 'The floor dances! Jump when it goes.', art: 'beat', length: 18500, speed: [430, 560], gap: [1.0, 1.5], kinds: ['gumdrop', 'marsh', 'lolly', 'tall'], land: { chance: 0.6, kinds: ['gap'] } },
  {
    name: 'The Gallery', say: 'Run through four paintings!', length: 22000, speed: [440, 570], gap: [1.0, 1.5], kinds: ['gumdrop'],
    rooms: [
      { art: 'melt', to: 5500, kinds: ['gumdrop', 'tall', 'lolly'], land: { chance: 0.3, kinds: ['hill'] } },
      { art: 'mirror', to: 11000, kinds: ['gumdrop', 'tall', 'lolly'] },
      { art: 'float', to: 16500, kinds: ['gumdrop', 'lolly', 'marsh'], land: { chance: 0.7, kinds: ['gap', 'bridge'] } },
      { art: 'beat', to: Infinity, kinds: ['gumdrop', 'marsh', 'lolly'], land: { chance: 0.6, kinds: ['gap'] } },
    ],
  },
  // ---- Back outside, where the track goes all over the place. ----
  { name: 'Down the Hole', say: 'Whee! A big hole. Down we go!', theme: 'meadow', length: 18000, speed: [420, 520], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.4, kinds: ['cave', 'cave', 'hill'] } },
  { name: 'Flip Side', say: 'Tap to flip! Run on the ceiling!', mode: 'flip', theme: 'lolly', length: 17000, speed: [400, 500], gap: [1.1, 1.6], kinds: ['gumdrop', 'tall', 'gumdrop'] },
  {
    name: 'Round the Bend', say: 'The track goes up! And round!', theme: 'sunset', length: 18000, speed: [420, 520], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'lolly', 'puddle', 'gumball'],
    turns: [{ at: 3500, a: -90 }, { at: 7000, a: -180 }, { at: 10500, a: -270 }, { at: 14000, a: -360 }],
  },
  { name: 'Rewind Run', say: 'Bump something? Time goes back!', mode: 'rewind', theme: 'castle', length: 19000, speed: [450, 600], gap: [0.95, 1.45], kinds: ['gumdrop', 'tall', 'lolly', 'gumball', 'marsh', 'puddle'], pairs: 0.3, pairGap: 0.36, second: ['gumdrop', 'lolly'], land: { chance: 0.35, kinds: ['hill', 'gap'] } },
  {
    name: 'The Long Way Home', say: 'Holes, bends, and turn around!', theme: 'night', length: 21000, speed: [430, 540], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'marsh'], land: { chance: 0.3, kinds: ['cave', 'hill'] },
    turns: [{ at: 4000, a: -90 }, { at: 6500, a: 0 }, { at: 10000, back: true }, { at: 14500, a: 90 }, { at: 17000, a: 0 }],
  },
  // ---- Snowy Peaks. ----
  { name: 'Snowy Hills', say: 'Snow! Jump the snowmen.', theme: 'snow', length: 18000, speed: [420, 540], gap: [1.0, 1.5], kinds: ['gumdrop', 'snowman', 'lolly', 'gumdrop'], land: { chance: 0.4, kinds: ['hill'] } },
  { name: 'Slippy Ice', say: 'Ice! Whee, you slide faster!', theme: 'snow', length: 19000, speed: [420, 540], gap: [1.05, 1.55], kinds: ['gumdrop', 'snowman', 'puddle'], land: { chance: 0.5, kinds: ['ice', 'ice', 'gap'] } },
  { name: 'Snowball Roll', say: 'Snowballs roll at you. Jump!', theme: 'snow', length: 19500, speed: [430, 560], gap: [1.0, 1.5], kinds: ['snowball', 'snowball', 'gumdrop', 'lolly', 'snowman'], land: { chance: 0.35, kinds: ['hill'] } },
  { name: 'Igloo Tunnels', say: 'Hold Duck all the way through!', theme: 'snow', length: 19000, speed: [430, 550], gap: [1.0, 1.5], kinds: ['igloo', 'gumdrop', 'igloo', 'snowman', 'lolly'] },
  { name: 'Ski Jump', say: 'Up the ramps and fly!', theme: 'snow', chase: true, length: 20000, speed: [440, 560], gap: [1.0, 1.5], kinds: ['gumdrop', 'snowman', 'snowball', 'lolly'], land: { chance: 0.45, kinds: ['ramp', 'ramp', 'hill'] } },
  // ---- Under the Sea: tap to swim up. ----
  { name: 'Splash Down', say: 'Under the sea! Tap to swim up.', theme: 'sea', mode: 'swim', length: 17000, speed: [380, 460], gap: [1.1, 1.6], kinds: ['coral', 'coral', 'kelp'] },
  { name: 'Fishy Friends', say: 'Swim over the fish, or under!', theme: 'sea', mode: 'swim', length: 18000, speed: [390, 470], gap: [1.1, 1.6], kinds: ['fish', 'coral', 'fish', 'kelp'] },
  { name: 'Jellyfish Bob', say: 'Jellyfish bob up and down!', theme: 'sea', mode: 'swim', length: 18000, speed: [390, 480], gap: [1.1, 1.6], kinds: ['jelly', 'jelly', 'coral', 'fish'] },
  { name: 'Bubble Ride', say: 'Swim into a bubble for a ride!', theme: 'sea', mode: 'swim', bubbles: true, length: 18500, speed: [390, 480], gap: [1.1, 1.6], kinds: ['kelp', 'coral', 'fish', 'kelp'] },
  { name: 'Deep Currents', say: 'Currents push you up and down!', theme: 'deep', mode: 'swim', length: 19000, speed: [400, 490], gap: [1.1, 1.6], kinds: ['coral', 'jelly', 'fish', 'kelp'], land: { chance: 0.5, kinds: ['current'] } },
  // ---- Space. ----
  { name: 'Moon Hop', say: 'On the moon! Floaty jumps.', theme: 'space', float: true, length: 18000, speed: [400, 500], gap: [1.1, 1.6], kinds: ['gumdrop', 'lolly', 'tall'], land: { chance: 0.6, kinds: ['gap', 'gap', 'bridge'] } },
  {
    name: 'Upside Planets', say: 'Some planets flip you over!', theme: 'space', clearRooms: true, length: 18000, speed: [400, 500], gap: [1.1, 1.6], kinds: ['gumdrop'],
    rooms: [
      { to: 4500, kinds: ['gumdrop', 'tall', 'lolly'] },
      { mode: 'flip', to: 9000, kinds: ['gumdrop', 'tall', 'gumdrop'] },
      { to: 13500, kinds: ['gumdrop', 'tall', 'lolly'] },
      { mode: 'flip', to: Infinity, kinds: ['gumdrop', 'tall', 'gumdrop'] },
    ],
  },
  { name: 'Loop the Moon', say: 'Round and round the moon!', theme: 'space', length: 21000, speed: [420, 520], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'lolly', 'meteor'], turns: [{ at: 2800, a: -90 }, { at: 5100, a: -180 }, { at: 7400, a: -270 }, { at: 9700, a: -360 }, { at: 12000, a: -450 }, { at: 14300, a: -540 }, { at: 16600, a: -630 }, { at: 18900, a: -720 }] },
  { name: 'Meteor Shower', say: 'Meteors land! Jump them.', theme: 'space', length: 20000, speed: [440, 580], gap: [1.0, 1.5], kinds: ['meteor', 'meteor', 'gumdrop', 'lolly', 'tall'], pairs: 0.3, pairGap: 0.38, second: ['meteor', 'lolly'], land: { chance: 0.3, kinds: ['gap', 'hill'] } },
  { name: 'Space Walk', say: 'Float in space! Tap to fly up.', theme: 'space', mode: 'swim', length: 18500, speed: [390, 480], gap: [1.1, 1.6], kinds: ['rock', 'gumdrop', 'rock', 'tall'] },
  // ---- Odd rules. ----
  { name: 'Backwards Day', say: 'Everything runs backwards!', theme: 'meadow', length: 19000, speed: [430, 560], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle', 'gumball'], land: { chance: 0.35, kinds: ['hill', 'gap'] }, turns: [{ at: -2000, back: true }] },
  { name: 'Hide and Seek', say: 'Things hide when you get close!', theme: 'lolly', hide: true, length: 18000, speed: [420, 540], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.25, kinds: ['hill'] } },
  { name: 'Twin Dinos', say: 'A twin upstairs copies you!', theme: 'castle', mode: 'twin', length: 18000, speed: [420, 530], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'gumdrop', 'lolly'] },
  { name: 'Grow and Shrink', say: 'Big dino, tiny dino!', theme: 'river', mode: 'grow', length: 19000, speed: [420, 540], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'lolly', 'puddle', 'lolly'], land: { chance: 0.25, kinds: ['hill'] } },
  { name: 'Opposite Day', say: 'It bounces! Hold Duck to stop.', theme: 'sunset', mode: 'pogo', length: 18500, speed: [400, 520], gap: [1.1, 1.6], kinds: ['gumdrop', 'lolly', 'tall', 'puddle', 'lolly'], land: { chance: 0.25, kinds: ['gap'] } },
  // ---- Even odder. ----
  { name: 'Shadow Show', say: 'A shadow puppet show!', theme: 'night', shadow: true, length: 19000, speed: [430, 560], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'gumball', 'marsh'], land: { chance: 0.3, kinds: ['hill', 'bridge'] } },
  { name: 'Pop-Up Book', say: 'Things pop up out of the page!', theme: 'paper', popup: true, length: 19500, speed: [440, 570], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle', 'marsh'], land: { chance: 0.3, kinds: ['hill', 'gap'] } },
  { name: 'Giant Dino', say: 'Stomp the candy! Hop the crops.', theme: 'meadow', mode: 'giant', length: 19000, speed: [440, 560], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'crop', 'crop', 'gumdrop', 'puddle', 'crop'], land: { chance: 0.3, kinds: ['hill'] } },
  { name: 'Pillow Dream', say: 'A dream! Bumps turn to pillows.', theme: 'dream', mode: 'dream', length: 20000, speed: [450, 580], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'marsh', 'gumball'], pairs: 0.3, pairGap: 0.36, second: ['gumdrop', 'lolly'], land: { chance: 0.3, kinds: ['hill', 'bridge'] } },
  { name: 'Tippy Land', say: 'The whole world tips like a boat!', theme: 'lolly', length: 20000, speed: [440, 560], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'marsh', 'puddle'], land: { chance: 0.3, kinds: ['hill', 'gap'] }, turns: [{ at: 1500, a: 10, keep: true }, { at: 3200, a: -10, keep: true }, { at: 4900, a: 10, keep: true }, { at: 6600, a: -10, keep: true }, { at: 8300, a: 10, keep: true }, { at: 10000, a: -10, keep: true }, { at: 11700, a: 10, keep: true }, { at: 13400, a: -10, keep: true }, { at: 15100, a: 10, keep: true }, { at: 16800, a: -10, keep: true }, { at: 18500, a: 10, keep: true }, { at: 20200, a: 0, keep: true }] },
  // ---- The finale. ----
  { name: 'Race Mama', say: 'Race Mama Dino to the flag!', theme: 'sunset', mama: true, length: 22000, speed: [450, 600], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'gumball', 'marsh', 'puddle'], pairs: 0.3, pairGap: 0.36, second: ['gumdrop', 'lolly'], land: { chance: 0.35, kinds: ['hill', 'gap', 'bridge'] } },
  { name: 'Egg Roll', say: 'You\'re the egg! Roll and hop.', theme: 'meadow', egg: true, length: 20000, speed: [420, 540], gap: [1.05, 1.55], kinds: ['gumdrop', 'puddle', 'tall', 'pond'], land: { chance: 0.55, kinds: ['hill', 'hill', 'gap'] } },
  {
    name: 'Snow, Sea, Space', say: 'Snow, then sea, then space!', theme: 'snow', clearRooms: true, length: 20000, speed: [420, 520], gap: [1.05, 1.55], kinds: ['gumdrop'],
    rooms: [
      { theme: 'snow', to: 6500, kinds: ['gumdrop', 'snowman', 'snowball', 'lolly'], land: { chance: 0.4, kinds: ['ice'] } },
      { theme: 'sea', mode: 'swim', to: 13000, kinds: ['coral', 'fish', 'kelp', 'jelly'] },
      { theme: 'space', float: true, to: Infinity, kinds: ['gumdrop', 'lolly', 'meteor'], land: { chance: 0.5, kinds: ['gap', 'bridge'] } },
    ],
  },
  {
    name: 'Mixed-Up Run', say: 'Every odd rule, one by one!', theme: 'meadow', clearRooms: true, length: 20000, speed: [420, 530], gap: [1.05, 1.55], kinds: ['gumdrop'],
    rooms: [
      { theme: 'river', mode: 'grow', to: 5000, kinds: ['gumdrop', 'tall', 'lolly'] },
      { theme: 'sunset', mode: 'pogo', to: 10000, kinds: ['gumdrop', 'lolly', 'tall'] },
      { theme: 'castle', mode: 'twin', to: 15000, kinds: ['gumdrop', 'tall', 'lolly'] },
      { theme: 'meadow', mode: 'giant', to: Infinity, kinds: ['gumdrop', 'tall', 'crop', 'crop'] },
    ],
  },
  {
    name: 'Home to the Nest', say: 'The long run home to Mama!', theme: 'meadow', nest: true, length: 22500, speed: [450, 590], gap: [1.0, 1.5], kinds: ['gumdrop'],
    rooms: [
      { theme: 'meadow', to: 4500, kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.35, kinds: ['hill', 'gap'] } },
      { theme: 'river', to: 9000, kinds: ['gumdrop', 'pond', 'tall', 'marsh'], land: { chance: 0.35, kinds: ['bridge', 'gap'] } },
      { theme: 'castle', to: 13500, kinds: ['gumdrop', 'tall', 'lolly', 'gumball'], land: { chance: 0.3, kinds: ['cave', 'hill'] } },
      { theme: 'sunset', to: 18000, kinds: ['gumdrop', 'tall', 'lolly', 'marsh', 'gumball'], land: { chance: 0.35, kinds: ['hill', 'gap', 'bridge'] } },
      { theme: 'night', to: Infinity, kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.3, kinds: ['hill'] } },
    ],
  },
  // ---- The Candy Fair. ----
  { name: 'Trampoline Town', say: 'Trampolines! Boing, boing, boing!', theme: 'fair', length: 19000, speed: [420, 540], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.5, kinds: ['tramp', 'tramp', 'hill'] } },
  { name: 'Conveyor Belts', say: 'Belts whizz you on, or hold you back!', theme: 'fair', length: 19500, speed: [430, 550], gap: [1.0, 1.5], kinds: ['gumdrop', 'puddle', 'tall', 'lolly'], land: { chance: 0.55, kinds: ['belt'] } },
  { name: 'Balloon Lift', say: 'Grab a balloon and float up!', theme: 'fair', balloons: true, length: 20000, speed: [430, 550], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'pond'], pairs: 0.3, pairGap: 0.36, second: ['gumdrop', 'lolly'], land: { chance: 0.3, kinds: ['hill', 'gap'] } },
  { name: 'Tall Towers', say: 'Towers! Jump, then jump again!', theme: 'fair', length: 19500, speed: [430, 550], gap: [1.15, 1.6], kinds: ['tower', 'gumdrop', 'tower', 'lolly', 'puddle'], land: { chance: 0.25, kinds: ['hill'] } },
  { name: 'Magnet Madness', say: 'A magnet pulls in all the candy!', theme: 'fair', magnets: true, length: 21000, speed: [450, 600], gap: [0.95, 1.45], kinds: ['gumdrop', 'tall', 'lolly', 'gumball', 'marsh'], land: { chance: 0.4, kinds: ['tramp', 'belt', 'bridge'] } },
  // ---- Weather. ----
  { name: 'Windy Day', say: 'Whoosh! The wind pushes you about.', theme: 'rain', wind: true, length: 20000, speed: [430, 560], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.35, kinds: ['hill', 'gap'] } },
  { name: 'Umbrella Hop', say: 'Jump, jump, then tap for an umbrella!', theme: 'rain', umbrella: true, length: 20000, speed: [420, 530], gap: [1.1, 1.6], kinds: ['gumdrop', 'puddle', 'lolly', 'tall'], land: { chance: 0.55, kinds: ['canyon', 'canyon', 'hill'] } },
  { name: 'Firefly Wood', say: 'It\'s dark! The fireflies show the way.', theme: 'night', dark: true, length: 19500, speed: [420, 530], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'lolly', 'puddle', 'marsh'], land: { chance: 0.3, kinds: ['hill', 'bridge'] } },
  { name: 'Puddle Storm', say: 'Wind and puddles! Splish splash!', theme: 'rain', wind: true, length: 21000, speed: [450, 600], gap: [0.95, 1.45], kinds: ['puddle', 'pond', 'puddle', 'gumball', 'lolly'], pairs: 0.4, pairGap: 0.38, second: ['puddle', 'gumdrop'], land: { chance: 0.35, kinds: ['tramp', 'gap'] } },
  { name: 'Umbrella Peaks', say: 'Glide from hill to hill!', theme: 'snow', umbrella: true, length: 21000, speed: [430, 550], gap: [1.05, 1.5], kinds: ['gumdrop', 'snowman', 'snowball', 'lolly'], land: { chance: 0.6, kinds: ['canyon', 'hill', 'ramp'] } },
  // ---- All mixed up again. ----
  { name: 'The Candy Coaster', say: 'Up, down and all the way round!', theme: 'fair', length: 22000, speed: [450, 580], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.55, kinds: ['hill', 'hill', 'belt', 'tramp'] }, turns: [{ at: 4000, a: -90 }, { at: 6500, a: -180 }, { at: 9000, a: -270 }, { at: 11500, a: -360 }, { at: 16000, back: true }] },
  { name: 'Rewind Towers', say: 'Tall towers, and time goes back!', theme: 'castle', mode: 'rewind', length: 20500, speed: [460, 600], gap: [1.05, 1.5], kinds: ['tower', 'gumdrop', 'marsh', 'lolly', 'gumball'], land: { chance: 0.35, kinds: ['tramp', 'gap'] } },
  { name: 'The Dark Deep', say: 'Deep, dark sea. Follow the lights!', theme: 'deep', mode: 'swim', dark: true, bubbles: true, length: 18800, speed: [390, 480], gap: [1.15, 1.65], kinds: ['coral', 'fish', 'kelp', 'coral'] },
  {
    name: 'Topsy-Turvy Fair', say: 'The fair has gone all odd!', theme: 'fair', clearRooms: true, length: 20800, speed: [430, 540], gap: [1.05, 1.55], kinds: ['gumdrop'],
    rooms: [
      { theme: 'fair', mode: 'giant', to: 5300, kinds: ['tower', 'gumdrop', 'crop', 'tall', 'crop'] },
      { theme: 'lolly', mode: 'flip', to: 10600, kinds: ['gumdrop', 'tall', 'gumdrop'] },
      { theme: 'fair', mode: 'grow', to: 15900, kinds: ['gumdrop', 'lolly', 'tall'], land: { chance: 0.4, kinds: ['belt'] } },
      { theme: 'fair', balloons: true, magnets: true, to: Infinity, kinds: ['gumdrop', 'tall', 'pond', 'lolly'], land: { chance: 0.4, kinds: ['tramp'] } },
    ],
  },
  {
    name: 'The Grand Parade', say: 'Fair, wind, dark and canyons. Go!', theme: 'fair', clearRooms: true, length: 23000, speed: [450, 600], gap: [1.0, 1.5], kinds: ['gumdrop'],
    rooms: [
      { theme: 'fair', to: 5000, kinds: ['gumdrop', 'tall', 'lolly'], land: { chance: 0.6, kinds: ['tramp', 'belt'] } },
      { theme: 'rain', wind: true, umbrella: true, to: 10000, kinds: ['gumdrop', 'puddle', 'lolly'], land: { chance: 0.6, kinds: ['canyon'] } },
      { theme: 'night', dark: true, to: 15000, kinds: ['gumdrop', 'tall', 'lolly', 'marsh'], land: { chance: 0.3, kinds: ['hill'] } },
      { theme: 'sunset', to: 20000, kinds: ['tower', 'gumdrop', 'tower', 'gumball'] },
      { theme: 'fair', balloons: true, magnets: true, to: Infinity, kinds: ['gumdrop', 'tall', 'lolly', 'pond', 'marsh'], land: { chance: 0.4, kinds: ['tramp', 'bridge'] } },
    ],
  },
  // ---- The roller coaster (docs/dino-dash-coaster-plan.md). ----
  { name: 'Cookie Cart', say: 'Zoom down, climb up! Tap to hop.', theme: 'fair', coaster: COOKIE_CART, length: coasterLength(COOKIE_CART), learn: 'High up, you store potential energy. Rolling down turns it into kinetic energy.' },
  { name: 'Loop-de-Loop', say: 'Big hill, big loop!', theme: 'lolly', coaster: TRACKS.loops, length: coasterLength(TRACKS.loops), learn: 'A higher start gives you more speed at the bottom. That gets you round a bigger loop!' },
  { name: 'Fizz Boost', say: 'Tap Boost to go faster!', theme: 'sunset', coaster: TRACKS.fizz, boost: true, length: coasterLength(TRACKS.fizz), learn: 'A boost adds energy. The more energy you have, the higher you can climb.' },
  { name: 'Loopy Lollipops', say: 'Loop after loop! Save your fizz!', theme: 'lolly', coaster: TRACKS.lollipops, boost: true, length: coasterLength(TRACKS.lollipops), learn: 'Rubbing on the rails turns a little energy into heat, so you slowly lose speed.' },
  { name: 'Mind the Gap', say: 'Hop the gaps! Flags save your spot.', theme: 'meadow', coaster: TRACKS.gaps, boost: true, length: coasterLength(TRACKS.gaps), learn: 'In the air, you keep moving forwards while gravity pulls you down.' },
  { name: 'The Big Drop', say: 'Race down the ramp, then hop!', theme: 'snow', coaster: TRACKS.drop, boost: true, length: coasterLength(TRACKS.drop), learn: 'A long drop gives you more speed, and more speed carries you further through the air.' },
  { name: 'Loop and Leap', say: 'Round the loop, then hop!', theme: 'sunset', coaster: TRACKS.leap, boost: true, length: coasterLength(TRACKS.leap), learn: 'Going up a loop slows you down. Coming down the other side speeds you up again.' },
  { name: 'Candy Cannon', say: 'Hold tight! 3, 2, 1... whoosh!', theme: 'fair', coaster: TRACKS.cannon, boost: true, length: coasterLength(TRACKS.cannon), learn: 'Things you throw fly in a curve: up, over and down. Gravity bends their path.' },
  { name: 'Sky Track', say: 'Fly from track to track!', theme: 'dream', coaster: TRACKS.sky, boost: true, length: coasterLength(TRACKS.sky), learn: 'Energy never disappears. It just changes into height, speed or heat.' },
  { name: 'Thunder Fudge Mountain', say: 'The biggest coaster of all!', theme: 'night', coaster: TRACKS.thunder, boost: true, length: coasterLength(TRACKS.thunder), learn: 'Real roller coasters work like this too: one big climb gives the energy for the ride!' },
  // ---- Try it and see: other worlds' gravity, and cannons you aim. ----
  { name: 'Moon Coaster', say: 'The Moon! Hops go high and far.', theme: 'space', coaster: TRACKS.moon, boost: true, length: coasterLength(TRACKS.moon), learn: 'The Moon pulls you down gently, so you float longer and one boost lifts you higher.' },
  { name: 'Jupiter Jumps', say: 'Jupiter pulls hard! Hops are short.', theme: 'sunset', coaster: TRACKS.jupiter, boost: true, length: coasterLength(TRACKS.jupiter), learn: 'Jupiter has strong gravity. You race downhill, but it is hard to climb or hop.' },
  { name: 'Aim the Cannon', say: 'Tap to fire when the aim is right!', theme: 'fair', coaster: TRACKS.aim, length: coasterLength(TRACKS.aim), learn: 'Too flat or too steep falls short. About halfway up, 45 degrees, flies the furthest!' },
  { name: 'Sharp Shooter', say: 'High ledge? Aim steeper!', theme: 'meadow', coaster: TRACKS.sharp, length: coasterLength(TRACKS.sharp), learn: 'To land somewhere higher, aim steeper. To land lower down, you can aim flatter.' },
  { name: 'Moon Shot', say: 'Aim your cannon on the Moon!', theme: 'space', coaster: TRACKS.moonshot, length: coasterLength(TRACKS.moonshot), learn: 'With gentle gravity, a much slower cannon can still throw you just as far.' },
]);
/** Endless: every kind, speeding up as you go, until the dino's too tired. */
export const ENDLESS = Object.freeze({ name: 'Endless Run', say: 'How far can you go?', theme: 'castle', length: Infinity, speed: [380, 720], ramp: 40000, gap: [1.0, 1.7], kinds: ['gumdrop', 'puddle', 'tall', 'lolly'] });

/** A little seeded random, so a level is the same course every time. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Running speed at distance x (before any bump slows it). */
export function speedAt(level, x) {
  const [a, b] = level.speed;
  const k = Math.min(1, Math.max(0, x / (level.ramp ?? level.length)));
  return a + (b - a) * k;
}

const START_CLEAR = 900; // nothing in the way at the very start

// ---- The paintings ----------------------------------------------------------------------------

/** The gallery room at x (or the whole level, for a one-painting level). */
export function roomAt(L, x) {
  if (!L.rooms) return L;
  return L.rooms.find((r) => x < r.to) ?? L.rooms[L.rooms.length - 1];
}
/** Which painting x is in: 'melt', 'mirror', 'float', 'beat', or null (an ordinary level). */
export const artAt = (L, x) => roomAt(L, x).art ?? null;
const smooth = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/**
 * Which way the track is going at x, for the camera: a, the angle it's
 * turned through (degrees; -90 runs up the screen), and m, 1 facing right,
 * -1 turned right round (in between while it turns).
 */
export function turnAt(L, x) {
  let a = 0, m = 1;
  for (const q of L.turns ?? []) {
    const k = smooth((x - q.at) / TURN_LEN);
    if (k <= 0) break;
    if (q.back) m *= 1 - 2 * k;
    else a += (q.a - a) * k;
  }
  return { a, m };
}

/** Which rule-bend x is in: 'flip', 'rewind', 'swim', 'twin', 'grow', 'pogo', 'giant', 'dream', or null. */
export const modeAt = (L, x) => roomAt(L, x).mode ?? null;
/** Floaty jumps here (the floating-rocks painting, or the moon)? */
export const floatyAt = (L, x) => artAt(L, x) === 'float' || !!roomAt(L, x).float;
/** The dino's size now (Grow and Shrink, the giant dino). */
export function sizeAt(s) {
  const mode = modeAt(s.level, s.x);
  if (mode === 'giant') return GIANT;
  if (mode === 'grow') return 1 + GROW * Math.sin((2 * Math.PI * s.x) / GROW_LEN);
  return 1;
}
/** A current pushing the swimmer here (px/s/s, up is +), or 0. */
export const currentAt = (s, x) => s.currents.find((c) => c.x0 <= x && x < c.x1)?.push ?? 0;
/** Ice under x? */
export const iceAt = (s, x) => s.land.some((f) => f.ice && f.x0 <= x && x < f.x1);
/** How much a belt under x speeds you up (or holds you back); 1 off a belt. */
export const beltAt = (s, x) => s.land.find((f) => f.belt && f.x0 <= x && x < f.x1)?.belt ?? 1;
/** The wind here: more than 1 blows you along, less holds you back. */
export const windAt = (L, x) => (roomAt(L, x).wind ? 1 + GUST * Math.sin((2 * Math.PI * x) / GUST_LEN) : 1);
/** Race Mama: how far ahead of you Mama Dino is (px; behind once you're nearly home). */
export function mamaAhead(s) {
  const p = Math.min(1, s.x / s.level.length);
  return 150 * Math.sin(s.t * 0.42) * (1 - p) - 220 * p * p * p;
}
/** Where Flip Side's ceiling is: [x0, x1] runs of the track. */
export function ceilingRuns(L) {
  if (!L.rooms) return L.mode === 'flip' ? [[-Infinity, Infinity]] : [];
  return L.rooms.map((r, i) => [i ? L.rooms[i - 1].to : -Infinity, r.to, r.mode]).filter((r) => r[2] === 'flip').map(([a, b]) => [a, b]);
}
/** Where the gallery's rooms start (the frames between them). */
export const roomStarts = (L) => (L.rooms ?? []).slice(0, -1).map((r) => r.to);

/** How fast time runs at the dino now: melting time swells slow and fast. */
export function timeAt(s) {
  if (artAt(s.level, s.x) !== 'melt') return 1;
  return 1 + WARP * Math.sin((2 * Math.PI * s.x) / WARP_LEN);
}
/** Gravity here (weak among the floating rocks), and how hard a jump pushes. */
export const gravityAt = (s) => (modeAt(s.level, s.x) === 'swim' ? SWIM_G : floatyAt(s.level, s.x) ? GRAVITY * FLOAT_G : GRAVITY);
const jumpScale = (s) => (floatyAt(s.level, s.x) ? FLOAT_JUMP : 1);

/** Is a boogie block gone right now (its gap open)? Blocks take turns on the beat. */
export function beatOpen(s, f) {
  return (((s.t / BEAT + f.off) % 1) + 1) % 1 < 0.5;
}

export function newRound(index, opts = {}) {
  const endless = index === 'endless';
  const level = endless ? ENDLESS : LEVELS[index];
  if (level.coaster) return newCoaster(index, level);
  const s = {
    index, level, endless,
    x: 0, h: 0, vy: 0, jumps: 0, duck: false,
    air: false, on: null, pit: null,   // in the air; the bridge it's on; the gap it fell in
    land: [], bridges: [], gh: 0,      // the ground's ups, downs and gaps; bridges; its height where the course is laid
    speed: level.speed[0],
    hearts: HEARTS, bumpT: 0, slowT: 0, bumps: 0,
    got: 0, total: 0, golden: 0,
    obstacles: [], candies: [],
    nextX: START_CLEAR, made: 0,
    flip: false, rewinds: 0, rewoundAt: [], snaps: [], snapT: 0, rewinding: null, turned: 0,
    currents: [], bubbles: [], ride: 0, magnet: 0, umb: false, slide: 1, big: false, small: false, mamaWas: 0, stomps: 0, pillows: 0,
    rand: rng(opts.seed ?? (endless ? (Date.now() & 0xffff) + 7 : 1000 + index * 97)),
    phase: 'run', t: 0, events: [],
  };
  // A welcome row of candy before the first gumdrop.
  for (let i = 0; i < 4; i++) addCandy(s, 380 + i * 60, 16);
  fill(s);
  return s;
}

function addCandy(s, x, h, gold = false) {
  if (!s.endless && x > s.level.length - 120) return;
  const value = gold ? 5 : 1;
  s.candies.push({ x, h, gold, value, got: false });
  s.total += value;
}

/** Lay out the course ahead, up to a screen or two past the dino (or the flag). */
export function fill(s, ahead = 2600) {
  const L = s.level;
  const until = Math.min(s.x + ahead, L.length - 300);
  while (s.nextX < until) {
    const r = s.rand;
    const R = roomAt(L, s.nextX);
    // A turn coming up: a clear run round the corner.
    const turn = (L.turns ?? []).find((q) => !q.keep && s.nextX > q.at - 300 && s.nextX < q.at + TURN_LEN + 200);
    if (turn) { s.nextX = turn.at + TURN_LEN + 200; continue; }
    // Into a new room with its own rules: a clear run in.
    if (L.clearRooms) {
      const b = roomStarts(L).find((q) => s.nextX > q - 300 && s.nextX < q + 700);
      if (b != null) { s.nextX = b + 700; continue; }
    }
    const kind = (R.kinds ?? L.kinds)[Math.floor(r() * (R.kinds ?? L.kinds).length)];
    const K = KINDS[kind];
    let x = s.nextX;
    const v = speedAt(L, x);
    // A gumball comes at you, so it starts further off (the same time to get ready).
    if (K.roll) x += (s.lastGap ?? 0) * K.roll / v;
    let end = place(s, kind, x, v);
    // Sometimes a second thing right after it: a pair.
    let paired = false;
    if (L.pairs && PAIR_FIRST.includes(kind) && r() < L.pairs) {
      const kind2 = L.second[Math.floor(r() * L.second.length)];
      end = place(s, kind2, end + L.pairGap * v, v, true);
      paired = true;
    }
    s.made++;
    // Sometimes a golden egg, up high: it takes a double jump.
    const mode = modeAt(L, x);
    if (s.made % 7 === 4 && kind !== 'lolly' && !DUCK_KINDS.has(kind) && !K.roll && !paired && mode !== 'flip' && mode !== 'swim' && mode !== 'twin' && kind !== 'crop') addCandy(s, x + K.w / 2 + v * 0.05, s.gh + 270, true);
    const gap = (L.gap[0] + r() * (L.gap[1] - L.gap[0])) * v;
    s.lastGap = gap;
    // Sometimes the ground changes between things: a hill, a gap, a bridge.
    // (Floaty jumps carry a long way: more room before a gap among the floating rocks.)
    const from = end + gap * (floatyAt(L, end) ? 1.5 : 0.6);
    const land = L.rooms ? R.land : L.land;
    if (land && r() < land.chance && from + 1500 < L.length) {
      let what = land.kinds[Math.floor(r() * land.kinds.length)];
      // (a cave needs room to come out again before the flag)
      if (what === 'cave' && from + v * 8 + 600 > L.length) what = 'hill';
      s.nextX = feature(s, what, from, v) + gap * 0.85;
      continue;
    }
    // The fair: a balloon to float off with, or a magnet, every few things.
    const treat = R.balloons && s.made % 5 === 3 ? 'balloon' : R.magnets && s.made % 6 === 2 ? 'magnet' : null;
    if (treat) {
      const at = end + gap * 0.5;
      s.bubbles.push({ x: at, h: 30, got: false, kind: treat });
      if (treat === 'balloon') for (let q = 0.5; q < 2; q += 0.14) addCandy(s, at + v * q, s.gh + RIDE_H + 34);
      s.nextX = end + gap;
      continue;
    }
    // Sometimes a row of candy on the ground between things.
    if (mode === 'swim' && r() < 0.6) {
      // A bubble to ride (where there are bubbles), or a little line of candy mid-water.
      const at = end + gap * 0.45;
      if (L.bubbles || R.bubbles) s.bubbles.push({ x: at, h: 30 + r() * 40, got: false });
      else for (let i = 0; i < 3; i++) addCandy(s, at + i * 44, 40 + i * 30);
    } else if (r() < 0.5 && gap > 360 && mode !== 'flip') {
      const at = end + gap * 0.45;
      for (let i = 0; i < 3; i++) addCandy(s, at + i * 44, s.gh + 16);
    }
    s.nextX = end + gap;
  }
}

/** Lay a hill, a gap or a bridge from x. Returns where it ends. */
function feature(s, what, x, v) {
  const r = s.rand;
  if (what === 'hill') {
    const up = s.gh < 40 ? true : s.gh > HILL_MAX - 50 ? false : r() < 0.5;
    const rise = Math.min(up ? HILL_MAX - s.gh : s.gh, 60 + r() * 50) * (up ? 1 : -1);
    const len = Math.abs(rise) / SLOPE;
    s.land.push({ x0: x, x1: x + len, h0: s.gh, h1: s.gh + rise });
    s.gh += rise;
    // Candy along the slope.
    for (let i = 1; i < 4; i++) addCandy(s, x + (len * i) / 4, s.gh - rise + (rise * i) / 4 + 18);
    return x + len;
  }
  if (what === 'ice') {
    // A slippy patch of ice: whee, faster! (candy all along it)
    const len = v * (1.6 + r() * 0.6);
    s.land.push({ x0: x, x1: x + len, h0: s.gh, h1: s.gh, ice: true });
    for (let cx = x + 60; cx < x + len - 40; cx += 50) addCandy(s, cx, s.gh + 16);
    return x + len;
  }
  if (what === 'belt') {
    // A conveyor belt, with something in the way on it. (They take turns: along, then back.)
    const len = v * (1.9 + r() * 0.5);
    s.belts = (s.belts ?? 0) + 1;
    s.land.push({ x0: x, x1: x + len, h0: s.gh, h1: s.gh, belt: s.belts % 2 ? BELT_ON : BELT_BACK });
    place(s, r() < 0.6 ? 'gumdrop' : 'lolly', x + len * 0.6, v);
    return x + len;
  }
  if (what === 'tramp') {
    // Two or three trampolines, a bounce apart, with candy up high.
    const n = 2 + Math.floor(r() * 2), hop = v * ((2 * TRAMP_V) / GRAVITY), half = v * 0.16;
    for (let i = 0; i < n; i++) {
      const tx = x + i * hop;
      s.land.push({ x0: tx, x1: tx + half * 2, h0: s.gh, h1: s.gh, tramp: true });
      for (const q of [0.3, 0.42, 0.54, 0.66]) addCandy(s, tx + v * q, s.gh + TRAMP_V * q - (GRAVITY * q * q) / 2 + 24);
    }
    return x + n * hop;
  }
  if (what === 'canyon') {
    // Too wide for two jumps: glide over under an umbrella.
    const w = v * CANYON;
    s.land.push({ x0: x, x1: x + w, h0: s.gh, h1: s.gh, gap: true, canyon: true });
    [200, 268, 268, 248, 226, 204].forEach((h, i) => addCandy(s, x + v * (0.3 + i * 0.17), s.gh + h));
    return x + w;
  }
  if (what === 'ramp') {
    // A ski jump: up a little ramp, launched high over a wide gap.
    const h0 = s.gh, top = h0 + RAMP_UP, w = v * 0.75;
    s.land.push({ x0: x, x1: x + RAMP_LEN, h0, h1: top, ramp: true });
    s.land.push({ x0: x + RAMP_LEN, x1: x + RAMP_LEN + w, h0: top, h1: h0, gap: true, ski: true });
    // Candy along the flight.
    const g = GRAVITY;
    for (const q of [0.2, 0.35, 0.5, 0.65]) addCandy(s, x + RAMP_LEN + v * q, top + SKI_V * q - (g * q * q) / 2 + 30);
    return x + RAMP_LEN + w;
  }
  if (what === 'current') {
    // A current in the water, pushing up or down for a while (things carry on through it).
    const len = v * (2.2 + r() * 0.8);
    s.currents.push({ x0: x, x1: x + len, push: (s.currents.length % 2 ? -1 : 1) * CURRENT });
    return x;
  }
  if (what === 'gap') {
    const art = artAt(s.level, x);
    const floaty = floatyAt(s.level, x);
    // Among the floating rocks the gaps are wide open sky (the jumps are floaty).
    const w = v * (floaty ? 0.6 + r() * 0.2 : 0.3 + r() * 0.12);
    const f = { x0: x, x1: x + w, h0: s.gh, h1: s.gh, gap: true };
    // On the boogie grid a gap is a block that comes and goes (every other one off the beat).
    if (art === 'beat') { f.beat = true; f.off = (s.made % 2) * 0.5; }
    s.land.push(f);
    // A little arc of candy shows where to jump (a higher, longer one for a floaty jump).
    const fl = floaty ? 1.6 : 1;
    for (let i = -1; i <= 1; i++) addCandy(s, x + w / 2 + i * 40 * fl, s.gh + 110 * fl - i * i * 14);
    return x + w;
  }
  if (what === 'cave') {
    // A big hole (too wide to jump), into a candy cave; a spring mushroom at the far end, up a shaft and out.
    const hole = v * 1.7, len = v * (6.5 + r() * 1.5);
    const h0 = s.gh, floor = h0 - CAVE_DEPTH;
    const f = { x0: x, x1: x + len, h0, h1: h0, cave: true, floor, roof0: x + hole, roof1: x + len - SHAFT };
    s.land.push(f);
    // Candy on the way down.
    for (const q of [0.25, 0.4, 0.55]) addCandy(s, x + v * q, h0 - 1300 * q * q + 20);
    // Inside: things to jump, and drips from the roof to duck.
    s.gh = floor;
    let cx = x + hole + v * 0.7, n = r() < 0.5 ? 1 : 0;
    while (cx < f.roof1 - v * 0.7) {
      const kind = n % 2 ? 'drip' : r() < 0.3 ? 'tall' : 'gumdrop';
      cx = place(s, kind, cx, v) + v * (1.1 + r() * 0.4);
      n++;
    }
    s.gh = h0;
    // Candy up the shaft, where the spring sends you.
    const sx = f.roof1 + 40;
    for (const q of [0.12, 0.24, 0.36]) addCandy(s, sx + v * q, floor + SPRING_V * q - 1300 * q * q + 30);
    return x + len;
  }
  // A bridge: the high road (candy all along it) over the low road (a thing in the way).
  const len = v * (1.5 + r() * 0.6);
  const h = s.gh + BRIDGE_UP;
  s.bridges.push({ x0: x, x1: x + len, h });
  // (A floaty jump up onto a floating rock comes down well along it: candy from there.)
  const land = floatyAt(s.level, x) ? v * 0.9 : 0;
  for (let cx = x + 50 + land; cx < x + len - 30; cx += 46) addCandy(s, cx, h + 22);
  place(s, r() < 0.5 ? 'gumdrop' : 'tall', x + len * 0.5, v, false, true);
  return x + len;
}

/** The ground's height at x (null over a gap). */
export function groundAt(s, x) {
  for (let i = s.land.length - 1; i >= 0; i--) {
    const f = s.land[i];
    if (f.x0 > x) continue;
    if (x < f.x1) {
      if (f.gap) return f.beat && !beatOpen(s, f) ? f.h0 : null;
      if (f.cave) return f.floor;
      return f.h0 + ((f.h1 - f.h0) * (x - f.x0)) / (f.x1 - f.x0);
    }
    return f.h1;
  }
  return 0;
}
/** The cave at x, if there is one. */
export const caveAt = (s, x) => s.land.find((f) => f.cave && f.x0 <= x && x < f.x1) ?? null;
/** A cave's roof over x (its underside), if any. */
export function ceilAt(s, x) {
  const f = caveAt(s, x);
  return f && x >= f.roof0 && x < f.roof1 ? f.h0 - ROOF : null;
}
/** The gap at x, if there is one. */
export const gapAt = (s, x) => s.land.find((f) => f.gap && f.x0 <= x && x < f.x1) ?? null;

/** The ground under the dino's feet at x (back or front foot), or null over a gap. */
export function standAt(s, x) {
  const a = groundAt(s, x - FOOT_BACK), b = groundAt(s, x + FOOT_FRONT);
  if (a == null) return b;
  if (b == null) return a;
  return Math.max(a, b);
}

/** Put one thing at x (and its candy). Returns where it ends. */
function place(s, kind, x, v, pair = false, under = false) {
  const K = KINDS[kind];
  const base = s.gh;
  const o = { kind, x, w: K.w, bottom: K.bottom, top: K.top, base, hit: false };
  // In the mirror room, half the things hang from the ceiling, in the mirror dino's way.
  if (artAt(s.level, x) === 'mirror' && !under && s.rand() < 0.5) o.sky = true;
  if (pair) o.pair = true;
  if (under) o.under = true;
  const mode = modeAt(s.level, x);
  // Flip Side: half of them hang from the ceiling.
  if (mode === 'flip' && s.rand() < 0.5) o.ceil = true;
  // Twin Dinos: half of them are upstairs, in the twin's way.
  if (mode === 'twin' && !under && s.rand() < 0.5) o.twin = true;
  const up = o.twin ? TWIN_UP : 0;
  if (K.roll) {
    o.roll = K.roll; o.spin = 0;
    // It starts rolling ROLL_FROM ahead of the dino and meets it about here.
    o.meet = x - K.roll * Math.max(0, ROLL_FROM - 60) / (v + K.roll);
  }
  if (K.bob) o.phase = (x * 0.0137) % 1;
  if (kind === 'meteor') o.drop = 1;
  s.obstacles.push(o);
  const n0 = s.candies.length;
  // Candy: an arc over jumps, a low row under a lollipop.
  if (mode === 'flip') {
    // On the other side from it: flip away and you grab it.
    for (let i = 0; i < 3; i++) addCandy(s, x + K.w / 2 + (i - 1) * 40, o.ceil ? base + 16 : CEIL - 16);
  } else if (mode === 'swim') {
    // Swim over it (a little arc of candy just above), or under a floating one (candy on the sea floor).
    if (FLOAT_KINDS.has(kind)) for (let i = -1; i <= 1; i++) addCandy(s, x + K.w / 2 + i * 34, base + 14);
    else for (let i = -1; i <= 1; i++) addCandy(s, x + K.w / 2 + i * 34, base + K.top + 66 - i * i * 10);
  } else if (kind === 'igloo') {
    for (let cx = x + 20; cx < x + K.w; cx += 44) addCandy(s, cx, base + 14);
  } else if (kind === 'lolly' || kind === 'drip') {
    for (let i = -1; i <= 1; i++) addCandy(s, x + K.w / 2 + i * 34, base + 14);
  } else if (kind === 'marsh') {
    // Over it or under it, you land on a row of candy just after.
    for (let i = 0; i < 4; i++) addCandy(s, x + K.w + 150 + i * 40, base + 16);
  } else if (!pair && !under) {
    // Floaty jumps (among the floating rocks) go higher and further, and top out further on.
    const fl = floatyAt(s.level, x) ? 1.6 : 1;
    const mid = (o.meet ?? x) + K.w / 2 + (fl > 1 ? v * 0.3 : 0);
    const up = (kind === 'tower' ? 238 : kind === 'tall' || kind === 'snowman' ? 150 : kind === 'pond' ? 130 : 120) * fl;
    // Faster running makes a longer, flatter jump: spread the candy to match.
    const step = (kind === 'pond' ? 40 : 34) * Math.max(1, v / 460) * fl;
    for (let i = -2; i <= 2; i++) addCandy(s, mid + i * step, base + up - i * i * 9);
  }
  // Upstairs things: their candy is upstairs too, for the twin.
  if (up) for (let i = n0; i < s.candies.length; i++) { s.candies[i].h += up; s.candies[i].twin = true; }
  return x + K.w;
}

const ev = (s, type, extra = {}) => s.events.push({ type, x: s.x, h: s.h, ...extra });
export const takeEvents = (s) => s.events.splice(0);

/** Tap: jump, or a double jump in the air. */
export function jump(s) {
  if (s.coaster) return hopCart(s);
  if (s.phase !== 'run' || s.rewinding) return false;
  const mode = modeAt(s.level, s.x);
  if (mode === 'flip') return flip(s);
  if (s.ride > 0) return false;
  if (mode === 'swim') {
    // A swim stroke: up you go (as often as you like; not while riding a bubble).
    if (s.ride > 0) return false;
    s.vy = Math.max(s.vy, SWIM_V); s.air = true; s.on = null; s.duck = false; s.jumps = 1;
    ev(s, 'swim');
    return true;
  }
  if (!s.air) {
    s.vy = JUMP_V * jumpScale(s); s.jumps = 1; s.duck = false; s.air = true; s.on = null;
    ev(s, 'jump');
    return true;
  }
  if (s.jumps < 2) {
    s.vy = DOUBLE_V * jumpScale(s); s.jumps = 2; s.duck = false;
    ev(s, 'jump2');
    return true;
  }
  // One more tap: up goes the umbrella, and down you float.
  if (!s.umb && !s.pit && roomAt(s.level, s.x).umbrella) {
    s.umb = true; s.duck = false; s.vy = Math.max(-GLIDE_V, s.vy);
    ev(s, 'umbrella');
    return true;
  }
  return false;
}

/** Flip Side: gravity turns over (up to the ceiling, or back down). Any time, even mid-flip. */
function flip(s) {
  s.flip = !s.flip;
  s.air = true; s.on = null; s.duck = false; s.jumps = 1;
  s.vy = s.flip ? 120 : -120;
  ev(s, 'flip', { up: s.flip });
  return true;
}

// ---- Rewind Run: a little history to go back through ----
const SNAP_KEYS = ['x', 'h', 'vy', 'jumps', 'duck', 'air', 'on', 'pit', 'speed', 'got', 'total', 'golden', 'obstacles', 'candies', 'nextX', 'made', 'lastGap', 'gh', 'land', 'bridges', 't', 'slowT', 'flip', 'turned'];
function snapshot(s) {
  const o = {};
  for (const k of SNAP_KEYS) o[k] = s[k];
  return structuredClone(o);
}
// (Each thing sends you back once: the same one again lets you through.)
const canRewind = (s) => s.snaps.length > 0 && !s.rewoundAt.some((x) => Math.abs(s.x - x) < 300);
function startRewind(s) {
  s.rewoundAt.push(s.x);
  const n = Math.round(REWIND_SECS / SNAP_EVERY);
  s.rewinding = { frames: s.snaps.slice(-n).reverse(), acc: 0 };
  s.snaps = [];
  s.rewinds++;
  ev(s, 'rewind', { rewinds: s.rewinds });
}

/** A bump: a heart down (Rewind Run: back in time instead). Returns true if the dino's too tired to go on. */
function hurt(s, kind, extra = {}) {
  if (modeAt(s.level, s.x) === 'rewind') {
    // Back in time for another go; bump the same thing again and it lets you through.
    if (canRewind(s)) { startRewind(s); return false; }
    s.bumpT = BUMP_SECS;
    ev(s, 'through', { kind });
    return false;
  }
  s.hearts--; s.bumps++;
  s.bumpT = BUMP_SECS; s.slowT = SLOW_SECS;
  ev(s, 'bump', { kind, hearts: s.hearts, mode: modeAt(s.level, s.x), ...extra });
  if (s.hearts <= 0) { s.phase = 'tired'; ev(s, 'tired'); return true; }
  return false;
}

/** Hold down to duck (in the air: drop faster). */
export function setDuck(s, on) {
  if (s.duck === on || s.coaster) return;
  s.duck = on;
  if (on) s.umb = false;
  if (on && s.phase === 'run') ev(s, 'duck');
}

/** The dino's box now. */
export function box(s) {
  const z = sizeAt(s);
  const tall = (s.duck && !s.air && !s.flip ? DINO.low : DINO.tall) * z;
  return { x0: s.x - DINO.back * z, x1: s.x + DINO.front * z, y0: s.h, y1: s.h + tall };
}
const upstairs = (b) => ({ ...b, y0: b.y0 + TWIN_UP, y1: b.y1 + TWIN_UP });

const overlaps = (b, o) => b.x1 > o.x && b.x0 < o.x + o.w && (o.ceil
  ? b.y1 > CEIL - o.top && b.y0 < CEIL - o.bottom
  : b.y1 > (o.base ?? 0) + o.bottom && b.y0 < (o.base ?? 0) + o.top);

function landOn(s, h, bridge = null) {
  s.h = h; s.vy = 0; s.jumps = 0; s.air = false; s.on = bridge; s.umb = false;
  ev(s, 'land');
}

export function step(s, dt) {
  if (s.coaster) { stepCoaster(s, dt); return; }
  if (s.phase !== 'run') return;
  if (s.rewinding) {
    // Going back in time: the frames play backwards, quickly.
    const R = s.rewinding;
    R.acc += dt;
    while (R.acc >= REWIND_FRAME && R.frames.length) { R.acc -= REWIND_FRAME; Object.assign(s, R.frames.shift()); }
    if (!R.frames.length) {
      s.rewinding = null;
      s.bumpT = BUMP_SECS; s.slowT = SLOW_SECS;
      ev(s, 'rewound');
    }
    return;
  }
  dt *= timeAt(s);
  const mode = modeAt(s.level, s.x);
  if (mode === 'rewind') {
    s.snapT += dt;
    if (s.snapT >= SNAP_EVERY) { s.snapT = 0; s.snaps.push(snapshot(s)); if (s.snaps.length > 30) s.snaps.shift(); }
  } else if (s.snaps.length) s.snaps = [];
  // Out of Flip Side's room: gravity's back to normal.
  if (s.flip && mode !== 'flip') { s.flip = false; s.air = true; s.vy = 0; }      // melting time: the whole world slows and rushes together
  if (mode !== 'swim' && !roomAt(s.level, s.x).balloons) s.ride = 0;
  s.magnet = Math.max(0, s.magnet - dt);
  // Opposite Day: on the ground, the dino bounces right back up (unless you hold Duck).
  if (mode === 'pogo' && !s.air && !s.duck) {
    s.vy = JUMP_V; s.jumps = 1; s.air = true; s.on = null;
    ev(s, 'boing');
  }
  s.t += dt;
  const base = speedAt(s.level, s.x);
  const slow = s.slowT > 0 ? SLOW_TO + (1 - SLOW_TO) * (1 - s.slowT / SLOW_SECS) : 1;
  // Ice: slide faster (easing back off the ice). The egg rolls faster downhill, slower up.
  const slideTo = s.air ? 1 : iceAt(s, s.x) ? ICE_FAST : beltAt(s, s.x);
  s.slide += (slideTo - s.slide) * Math.min(1, dt * (Math.abs(slideTo - 1) > Math.abs(s.slide - 1) ? 6 : 2.5));
  let roll = 1;
  if (s.level.egg && !s.air) {
    const a = groundAt(s, s.x - 20), b = groundAt(s, s.x + 20);
    if (a != null && b != null) roll = 1 - Math.max(-0.35, Math.min(0.35, (b - a) / 40)) * 0.6;
  }
  s.speed = base * slow * s.slide * roll * windAt(s.level, s.x);
  const wasH = s.h;
  s.x += s.speed * dt;
  // In a gap: the far wall stops you.
  if (s.pit && s.x + FOOT_FRONT > s.pit.x1) s.x = s.pit.x1 - FOOT_FRONT;
  // Running along: follow the ground (or the bridge), or step off into the air.
  if (!s.air && s.flip) s.h = CEIL - DINO.tall;
  else if (!s.air) {
    if (s.on) {
      if (s.x - FOOT_BACK > s.on.x1 || s.x + FOOT_FRONT < s.on.x0) { s.on = null; s.air = true; s.vy = 0; s.jumps = 1; } else s.h = s.on.h;
    } else {
      const g = standAt(s, s.x);
      if (g == null || g < s.h - 12) {
        s.air = true; s.vy = 0; s.jumps = 1;
        const f = caveAt(s, s.x + FOOT_FRONT);
        if (f && s.h > f.floor + 100) ev(s, 'hole');
      } else s.h = g;
      // The spring mushroom at the end of a cave: boing, up the shaft and out.
      const f = caveAt(s, s.x);
      if (!s.air && f && s.x >= f.roof1 + 40 && s.h <= f.floor + 1) {
        s.vy = SPRING_V; s.air = true; s.jumps = 2; s.duck = false;
        ev(s, 'spring');
      }
      // A trampoline: boing! (Hold Duck to stay down.)
      if (!s.air && !s.duck && s.land.some((q) => q.tramp && s.x + FOOT_FRONT >= q.x0 && s.x - FOOT_BACK < q.x1)) {
        s.vy = TRAMP_V; s.air = true; s.jumps = 1;
        ev(s, 'spring');
      }
      // The top of a ski jump: whoosh, up and over the gap.
      const rp = !s.air && s.land.find((q) => q.ramp && s.x + FOOT_FRONT >= q.x1 && s.x - FOOT_BACK < q.x1);
      if (rp) {
        s.vy = SKI_V; s.air = true; s.jumps = 1; s.duck = false; s.h = rp.h1;
        ev(s, 'ski');
      }
    }
  }
  // Up and down.
  if (s.air && s.flip) {
    // Falling up, to the ceiling.
    s.vy += gravityAt(s) * dt;
    s.h += s.vy * dt;
    if (s.h + DINO.tall >= CEIL) { s.h = CEIL - DINO.tall; s.vy = 0; s.jumps = 0; s.air = false; ev(s, 'land', { ceil: true }); }
  } else if (s.air && s.ride > 0) {
    // Riding a bubble: up it floats, over everything, then pop.
    s.ride -= dt;
    s.vy = 0;
    const up = mode === 'swim' ? RIDE_H : RIDE_H + (standAt(s, s.x) ?? gapAt(s, s.x)?.h0 ?? 0);
    s.h += (up - s.h) * Math.min(1, dt * 3);
    if (s.ride <= 0 || s.duck) { s.ride = 0; s.jumps = 1; ev(s, 'bubblePop'); }
  } else if (s.air && mode === 'swim') {
    // Swimming: gentle gravity (or a current), a top speed sinking, the surface above.
    s.vy -= (gravityAt(s) * (s.duck ? FAST_FALL : 1) - currentAt(s, s.x)) * dt;
    s.vy = Math.max(-SINK_MAX, Math.min(SWIM_V, s.vy));
    s.h += s.vy * dt;
    const z = sizeAt(s);
    if (s.h + DINO.tall * z > SURF) { s.h = SURF - DINO.tall * z; s.vy = Math.min(0, s.vy); }
    const g = standAt(s, s.x) ?? 0;
    if (s.h <= g) landOn(s, g);
  } else if (s.air) {
    s.vy -= gravityAt(s) * (s.duck && s.vy < 200 ? FAST_FALL : 1) * dt;
    if (s.umb) s.vy = Math.max(-GLIDE_V, s.vy);
    s.h += s.vy * dt;
    // A cave's roof: bonk, softly, and down again.
    const c = ceilAt(s, s.x);
    if (c != null && s.h < c && s.h + DINO.tall > c) { s.h = c - DINO.tall; if (s.vy > 0) s.vy = 0; }
    // Land on a bridge (from above: you can jump up through one).
    if (s.vy <= 0 && !s.pit) {
      for (const p of s.bridges) {
        if (s.x + FOOT_FRONT >= p.x0 && s.x - FOOT_BACK <= p.x1 && wasH >= p.h - 1 && s.h <= p.h) { landOn(s, p.h, p); break; }
      }
    }
    if (s.air && !s.pit) {
      const g = standAt(s, s.x);
      if (g != null && s.h <= g) {
        // Well below the edge of a gap: in it. (Anywhere else, a big
        // step can't drop the dino through the ground: it just lands.)
        const pit = s.h < g - 30 ? gapAt(s, s.x) ?? gapAt(s, s.x - FOOT_BACK) ?? gapAt(s, s.x + FOOT_FRONT) : null;
        if (pit) s.pit = pit;
        else if (s.vy <= 0) landOn(s, g);
        else s.h = g;
      } else if (g == null && s.h < (gapAt(s, s.x)?.h0 ?? -Infinity) - 30) {
        s.pit = gapAt(s, s.x);
      }
    }
    if (s.pit && s.h < s.pit.h0 - PIT_DEPTH) {
      // Fell in! Boing: back out on the far side, a heart down.
      if (mode === 'rewind' && canRewind(s)) { startRewind(s); return; }
      const pit = s.pit;
      s.pit = null;
      s.x = pit.x1 + 30;
      landOn(s, groundAt(s, s.x) ?? pit.h1);
      if (mode === 'rewind') ev(s, 'through', { kind: 'gap' });
      if (mode !== 'rewind' && s.bumpT <= 0 && hurt(s, 'gap', { art: artAt(s.level, pit.x0) })) return;
    }
  }
  s.bumpT = Math.max(0, s.bumpT - dt);
  s.slowT = Math.max(0, s.slowT - dt);
  // A turn of the track coming up.
  const turn = s.level.turns?.[s.turned];
  if (turn && s.x >= turn.at - 150) { s.turned++; if (!turn.keep) ev(s, 'turn', { back: !!turn.back, a: turn.a ?? null }); }
  // Grow and Shrink: say when it's big, or tiny.
  if (mode === 'grow') {
    const z = sizeAt(s);
    if (z > 1.3 && !s.big) { s.big = true; ev(s, 'grow', { big: true }); }
    if (z < 1.15) s.big = false;
    if (z < 0.7 && !s.small) { s.small = true; ev(s, 'grow', { big: false }); }
    if (z > 0.85) s.small = false;
  }
  // Race Mama: who's in front?
  if (s.level.mama) {
    const m = mamaAhead(s);
    if (Math.sign(m) !== Math.sign(s.mamaWas) && Math.abs(m) > 20) { s.mamaWas = m; ev(s, 'mama', { ahead: m > 0 }); }
  }
  moveThings(s, dt);
  const b = box(s);
  // Bumps.
  for (const o of s.obstacles) {
    if (o.hit || o.x > b.x1 || o.x + o.w < b.x0) continue;
    // (The twin is just as high over its floor as you are over yours.)
    if (!overlaps(b, o)) continue;
    const om = modeAt(s.level, o.x);
    // The giant dino stomps candy flat (just not the crops).
    if (om === 'giant' && o.kind !== 'crop') { o.hit = true; o.squash = true; s.stomps++; ev(s, 'stomp', { kind: o.kind, ox: o.x }); continue; }
    if (s.bumpT > 0) { o.hit = true; continue; }
    o.hit = true;
    // In the dream, a bump turns the thing into a pillow: flump. A little slower, no heart lost.
    if (om === 'dream') { o.pillow = true; s.pillows++; s.bumpT = 0.4; s.slowT = SLOW_SECS * 0.5; ev(s, 'pillow', { kind: o.kind, ox: o.x }); continue; }
    if (hurt(s, o.kind, { sky: !!o.sky, art: artAt(s.level, o.x) })) return;
    if (s.rewinding) return;
  }
  // The magnet: candy nearby flies to you.
  if (s.magnet > 0) {
    for (const c of s.candies) {
      const dx = s.x - c.x, dy = s.h + 32 - c.h, d = Math.hypot(dx, dy);
      if (c.got || d > MAGNET_R || d < 1) continue;
      const m = Math.min(d, (s.speed + 620) * dt);
      c.x += (dx / d) * m; c.h += (dy / d) * m;
    }
  }
  // Candy.
  const twin = modeAt(s.level, s.x) === 'twin';
  for (const c of s.candies) {
    if (c.got || c.x < b.x0 - REACH || c.x > b.x1 + REACH) continue;
    const cb = c.twin && twin ? upstairs(b) : b;
    if (c.h < cb.y0 - REACH || c.h > cb.y1 + REACH) continue;
    c.got = true;
    s.got += c.value;
    if (c.gold) s.golden++;
    ev(s, c.gold ? 'golden' : 'candy', { cx: c.x, ch: c.h });
  }
  // Bubbles: swim into one for a ride.
  for (const q of s.bubbles) {
    if (q.got || (q.kind && q.x > b.x0 - 30 && q.x < b.x1 + 30 && (s.h - (standAt(s, q.x) ?? 0)) > 130) || q.x < b.x0 - 30 || q.x > b.x1 + 30 || (!q.kind && (q.h < b.y0 - 40 || q.h > b.y1 + 30))) continue;
    q.got = true;
    if (q.kind === 'magnet') { s.magnet = MAGNET_SECS; ev(s, 'magnet', { cx: q.x, ch: s.h + 40 }); continue; }
    if (q.kind === 'balloon') { s.ride = RIDE_SECS; s.air = true; s.on = null; s.umb = false; s.duck = false; ev(s, 'balloon', { cx: q.x, ch: s.h + 60 }); continue; }
    if (mode === 'swim') { s.ride = RIDE_SECS; s.air = true; s.on = null; ev(s, 'bubble', { cx: q.x, ch: q.h }); }
  }
  // The flag.
  if (!s.endless && s.x >= s.level.length) {
    s.phase = 'won';
    ev(s, 'finish');
    return;
  }
  // Tidy up behind, lay out ahead.
  if (s.obstacles.length && s.obstacles[0].x < s.x - 800) s.obstacles = s.obstacles.filter((o) => o.x > s.x - 800);
  if (s.candies.length && s.candies[0].x < s.x - 800) s.candies = s.candies.filter((c) => c.x > s.x - 800);
  while (s.land.length > 1 && s.land[1].x1 < s.x - 1500) s.land.shift();
  if (s.bridges.length && s.bridges[0].x1 < s.x - 1500) s.bridges.shift();
  if (s.bubbles.length && s.bubbles[0].x < s.x - 800) s.bubbles.shift();
  if (s.currents.length && s.currents[0].x1 < s.x - 1500) s.currents.shift();
  fill(s);
}

/** Gumballs roll at the dino once they're close; marshmallows bounce. */
function moveThings(s, dt) {
  for (const o of s.obstacles) {
    if (o.roll && !o.hit && !o.stopped && o.x - s.x < ROLL_FROM) {
      if (!o.rolling) { o.rolling = true; ev(s, 'roll', { ox: o.x }); }
      const nx = o.x - o.roll * dt;
      // It stops at the edge of its bit of flat ground (a slope or a gap).
      const g = groundAt(s, nx);
      if (g == null || Math.abs(g - o.base) > 1) { o.stopped = true; o.rolling = false; continue; }
      o.x = nx;
      o.spin += (o.roll * dt) / (o.w / 2);
    } else if (o.roll && o.hit && !o.stopped) {
      o.x -= o.roll * 0.5 * dt;
      o.spin += (o.roll * 0.5 * dt) / (o.w / 2);
    }
    if (o.phase != null) {
      const K = KINDS[o.kind];
      o.bottom = K.bottom + marshLift(o, s.t);
      o.top = o.bottom + K.top - K.bottom;
    }
    // A meteor falls from the sky and lands well before you get there.
    if (o.drop != null) o.drop = Math.max(0, Math.min(1, (o.x - s.x - 280) / 320));
  }
}

/** How high a bouncing marshmallow is at time t (0 on the ground, up to its bob). */
export function marshLift(o, t) {
  const K = KINDS[o.kind];
  const k = ((t / K.period + o.phase) % 1 + 1) % 1;
  // Up and down like a ball: quick at the bottom, floaty at the top.
  return K.bob * 4 * k * (1 - k);
}

export const metres = (s) => Math.floor(s.x / PX_PER_M);
/** Endless score: distance, plus candy. */
export const score = (s) => metres(s) + s.got * 5;

/** Stars for a finished level: by how much of the candy you got. */
export function stars(s) {
  if (s.phase !== 'won') return 0;
  const k = s.total ? s.got / s.total : 1;
  return k >= 0.7 ? 3 : k >= 0.4 ? 2 : 1;
}

export function summary(s) {
  return { stomps: s.stomps, pillows: s.pillows, won: s.phase === 'won', stars: stars(s), got: s.got, total: s.total, golden: s.golden, bumps: s.bumps, metres: metres(s), score: score(s) };
}

// ---- A robot player (for tests and the demo) ----------------------------------------------

/**
 * Decide what a careful player would do now: jump things on the ground just
 * in time, duck the lollipops, and double-jump for golden eggs when `greedy`.
 */
export function autoplay(s, greedy = true) {
  if (s.coaster) { autoCoaster(s); return; }
  if (s.phase !== 'run' || s.rewinding) return;
  const b = box(s);
  const mode = modeAt(s.level, s.x);
  if (mode === 'flip') {
    // Flip away from whatever is coming on this side.
    const next = s.obstacles.find((o) => !o.hit && o.x + o.w > b.x0);
    if (next && !!next.ceil === s.flip && (next.x - b.x1) / s.speed < 0.45) jump(s);
    setDuck(s, false);
    return;
  }
  if (mode === 'swim') { swimPlay(s, b); return; }
  if (s.ride > 0) { setDuck(s, false); return; }
  const pogo = mode === 'pogo';
  let release = false;
  // A jump from the ground (on Opposite Day: let go of Duck, and it bounces).
  const hop = () => { if (pogo) release = true; else jump(s); };
  // Things it could bump (not the ones down under a bridge it's on; not what a giant stomps flat).
  const ahead = s.obstacles.filter((o) => o.x + o.w > b.x0 && !o.hit && !(s.on && o.base + o.top < s.on.h)
    && !(modeAt(s.level, o.x) === 'giant' && o.kind !== 'crop'));
  const next = ahead[0];
  // When will it reach us? (A rolling gumball closes in faster.)
  const when = (o) => (o.x - b.x1) / Math.max(1, s.speed + (o.roll && !o.stopped && (o.rolling || o.x - s.x < ROLL_FROM + 40) ? o.roll : 0));
  let duck = false;
  if (next) {
    const t = when(next);
    if (DUCK_KINDS.has(next.kind)) {
      duck = t < 0.42;
    } else if (next.kind === 'marsh') {
      // High while it goes by? Duck under. Low? Jump it, a bit early.
      const t1 = t + (next.w + DINO.back + DINO.front) / s.speed;
      let low = Infinity;
      for (let k = 0; k <= 8; k++) low = Math.min(low, marshLift(next, s.t + t + ((t1 - t) * k) / 8));
      if (low > DINO.low + 6) duck = t < 0.42;
      else if (!s.air && t < 0.24 && t > -0.05) hop();
    } else if (next.kind === 'tower') {
      // Up, and up again.
      if (!s.air && t < 0.4 && t > -0.05) hop();
      else if (s.air && s.jumps === 1 && s.vy < 260 && t < 0.3) jump(s);
    } else if (!s.air && t < (next.kind === 'pond' ? 0.08 : 0.16 + (next.w / s.speed) * 0.15) && t > -0.05) {
      hop();
    }
  }
  // Gaps: jump at the edge. Bridges: hop up for the candy.
  if (!s.air && !s.on) {
    const gap = s.land.find((f) => f.gap && f.x1 > s.x);
    if (gap && !gap.ski) { const t = (gap.x0 - (s.x + FOOT_FRONT)) / s.speed; if (t < 0.05 && t > -0.12) hop(); }
    if (greedy) {
      const br = s.bridges.find((p) => p.x1 > s.x + 200 && p.x0 > s.x - 40);
      if (br) { const t = (br.x0 - s.x) / s.speed; if (t < 0.24 && t > -0.1) hop(); }
    }
  }
  if (s.air && s.jumps === 2 && s.vy < 0 && !s.umb && !s.pit && roomAt(s.level, s.x).umbrella) {
    // Not going to make it over? Up with the umbrella.
    const g = gravityAt(s), edge = gapAt(s, s.x)?.h0;
    if (edge != null) { const tl = (s.vy + Math.sqrt(s.vy * s.vy + 2 * g * Math.max(0, s.h - edge))) / g; if (standAt(s, s.x + s.speed * tl) == null) jump(s); }
  }
  if (s.air && s.jumps === 1) {
    // Where will we come down? On something, in a gap, or under a marshmallow? Jump again.
    const floor = s.on?.h ?? standAt(s, s.x) ?? s.h - 200;
    const above = Math.max(0, s.h - floor);
    const g = gravityAt(s);
    const tl = (s.vy + Math.sqrt(s.vy * s.vy + 2 * g * above)) / g;
    const xl = s.x + s.speed * tl;
    let risky = ahead.some((o) => {
      if (DUCK_KINDS.has(o.kind)) return false;
      const tt = when(o);
      if (o.kind === 'marsh') return tt < 0.35 && s.vy < 400;
      return tt < tl + 0.04 && tt + (o.w + DINO.back + DINO.front) / s.speed > tl - 0.02 && s.vy < 250;
    });
    const landBr = s.bridges.some((p) => xl + FOOT_FRONT >= p.x0 && xl - FOOT_BACK <= p.x1 && s.h >= p.h - 10);
    if (!landBr && s.vy < 250 && standAt(s, xl) == null) risky = true;
    if (s.pit) risky = true;
    if (risky) jump(s);
  }
  if (greedy && s.jumps === 1 && s.vy < 80 && s.vy > -100) {
    const egg = s.candies.find((c) => c.gold && !c.got && c.x > b.x0 && c.x - b.x1 < s.speed * 0.25);
    // (Not if the double jump would come down in a gap.)
    const g = gravityAt(s), v2 = DOUBLE_V * jumpScale(s);
    const above = Math.max(0, s.h - (standAt(s, s.x) ?? s.h));
    const xl = s.x + s.speed * ((v2 + Math.sqrt(v2 * v2 + 2 * g * above)) / g);
    if (egg && (standAt(s, xl) != null || s.bridges.some((p) => xl >= p.x0 && xl <= p.x1))) jump(s);
  }
  // Opposite Day: hold Duck on the ground to stay down, until it's time to bounce.
  // Gliding, and over the ground again: down you come (if nothing's under you).
  if (s.umb && standAt(s, s.x) != null && standAt(s, s.x + 60) != null && !(next && next.x - b.x1 < s.speed * 0.5)) duck = true;
  if (pogo) duck = s.air ? duck : duck || !release;
  setDuck(s, duck);
}

/**
 * Swimming: pick a height that clears what's coming (over it, or under a
 * floating one), or follow the candy; stroke up to it, sink down to it.
 */
function swimPlay(s, b) {
  const z = sizeAt(s);
  const tall = DINO.tall * z;
  const ahead = s.obstacles.filter((o) => !o.hit && o.x + o.w > b.x0 - 4 && o.x < b.x1 + s.speed * 0.85);
  // Stay between floor and ceil (heights of the dino's feet).
  let floor = 0, ceil = SURF, duck = false;
  const o = ahead[0];
  if (o) {
    // Its lowest bottom and highest top while it goes by.
    const t0 = Math.max(0, (o.x - b.x1) / s.speed), t1 = (o.x + o.w - b.x0) / s.speed;
    let lo = o.bottom, hi = o.top;
    if (o.phase != null) {
      const K = KINDS[o.kind];
      lo = Infinity; hi = -Infinity;
      for (let k = 0; k <= 8; k++) { const l = K.bottom + marshLift(o, s.t + t0 + ((t1 - t0) * k) / 8); lo = Math.min(lo, l); hi = Math.max(hi, l + K.top - K.bottom); }
    }
    if (FLOAT_KINDS.has(o.kind)) {
      // Under it, along the sea floor (ducking if it's low).
      ceil = Math.min(lo - tall - 8, 20);
      if (ceil < 0 && t0 < 0.42) duck = true;
    } else floor = hi + 12;
  } else {
    const c = s.candies.find((q) => !q.got && q.x > b.x0 && q.x < b.x1 + s.speed * 0.7);
    if (c) { floor = Math.max(0, c.h - 50); ceil = c.h - 6; }
  }
  if (s.ride > 0) { setDuck(s, false); return; }
  const rise = (SWIM_V * SWIM_V) / (2 * Math.max(200, SWIM_G - currentAt(s, s.x)));
  // A stroke when it's low (and keep stroking to climb a long way), unless that would bump the top.
  if ((s.h <= floor + 4 && s.vy <= 40) || (s.h < floor - 30 && s.vy < SWIM_V * 0.9)) {
    if (s.h + rise <= Math.max(ceil, floor) + 24) jump(s);
  }
  setDuck(s, duck || (s.air && s.h > ceil && s.vy > -300));
}
