// Sugar Ants: the rules (pure, no DOM), a tower defense game.
//
// The ants march out of their anthill along a crumb path to the farmer's
// candy basket, grab a candy each, and carry it back home along the same
// path. You build candy towers on the grass beside the path, so every ant
// has to get past them twice. Pop an ant that's carrying a candy and it
// drops the candy there: the next ant along takes it on home, unless you pop
// them all (then it rolls back into the basket).
//
//   Towers: lollipop launcher (one ant, hard), soda fizzer (a splash on a
//   group), caramel pot (sticky: slows ants near it), peppermint fan (blows
//   ants back along the path). Each upgrades twice; sell for most of it back.
//   Sugar cubes: from each ant you pop, and a bonus for each wave.
//
// You win when every wave is done. You lose if the ants carry off every
// candy in the basket. Losing a round costs nothing on the farm.
//
// Some levels have more than one route: the path forks, or there's a second
// anthill. Each ant picks one at random (unless a wave says which), so
// some waves lean one way and some the other; there and back.
//
// Levels 10 to 14 bend the rules, one new trick a level. Fire ants stop beside a tower and
// chew it: each bite knocks it down a level, and a level 1 tower gets eaten
// up (pop them first, or blow them away with a fan). And clever colonies
// learn: ants pick the route where the fewest of them have been popped, and
// when lots get popped in one spot they dig a tunnel under it. Ants in a
// tunnel can't be hit until they pop out of the other hole. Flying ants
// ignore the path and fly straight over the grass to the basket (caramel
// can't catch them). Jelly ants split into two speedy jelly beans when
// popped. And on the last level a new anthill pops up partway through.
//
// Levels 15 to 50 go further. New places (a picnic blanket, the kitchen
// floor, a sandpit, a snowy farm, a rainy day, a conveyor belt), new ants
// (tiny speedy ones, leaf ants whose leaf soaks up the first few hits,
// digger ants that pop under the ground now and then, sneaky ants towers
// only spot up close, hopper ants that jump the caramel, and big armoured
// candy beetles), odd rules (two baskets, building on one side only, night
// waves when towers can't see as far, a sugar rush, the anthill and basket
// swapping places), puzzles (towers already built: upgrade them; one kind
// of tower only; a tiny budget but rich ants) and a finale with the Giant
// Ant. Rain helps you: every few seconds it washes the ants back a bit.
//
// Levels 51 to 75 mix the places, ants and rules up, with more puzzles (one
// tower kind, four towers at most, no upgrades), five anthills on one
// trail, three surprise anthills, and two Giant Ants at the end.
//
// Levels 92 on are the Underneath. The Tipping starts as a plain picnic, until
// the ants dig one hole too many: the ground tips up, the path crumbles
// away, and from then on it's open ground (tip: the wave it happens after).
// On open ground (open: true) there is no path. Ants take the shortest way to
// the basket and back, round whatever is in the way, so your towers are the
// maze. Wall them out completely and they chew through a tower instead.
// Hopper ants jump right over towers. Between waves on open ground, packing
// a tower up gives back every sugar cube it cost, so you can move things.
// Melting Rain (melt): showers melt lollipops, a level at a time, until one
// washes away and leaves a hole in your maze; an umbrella keeps the towers
// round it dry, and ants are slow in puddles. Snail Town: snails are slow and
// very hard to pop (they hide in their shells), and ants hurry along their
// slime; a giant friendly snail carries two towers up and down its lane
// (lane). The Long Fall (fall): ants float down under parasols, blown about
// by the wind, and float back up on balloons; towers only go on the
// furniture that's falling too (floats). Big and Small (grow, shrink): pink
// patches make whatever walks over them huge (slow and tough), blue ones tiny
// (quick and weak); tiny ants squeeze between towers that only touch at the
// corners; and a tower built on a patch is a big or a small one. The Pop-Up Cake
// (layers, stairs): the basket is on top of a cake three layers high, with
// an anthill at every corner. Ants go up by the stairs (hoppers just jump),
// and a tower sees further the higher up it is. Win that one, and the world
// folds flat again.
//
// Levels 99 and 100 are the way to space. The Sugar Rocket (puff): the ants have
// built a rocket on the anthill, and every few seconds it test-fires and hurries
// them all along the path. Lift-Off (floaty): it's flying, with the picnic on
// top, and the gravity keeps going off. Ants float right over towers then, but
// slowly, and every hit knocks a floating ant back.
//
// Every game the layout changes a little: the level may be mirrored (left
// to right, top to bottom), and candy rocks land on some of the grass, where
// nothing can be built. Rocks like the inside corners of the path (the best
// tower spots), but never take all of them.
//
// World: a grid of COLS x ROWS tiles (TILE px each), x right, y down. On a
// phone held upright the level is turned on its side (tall: ROWS x COLS).

import { CASTLES, CASTLE_MAPS, LEVELS as CASTLE_LEVELS, PER } from './castlemaps.js';
import { delta, gap, tileAt, widthAt, wrapX, wrapY } from './globe.js';
import { SPAN, newRings, seat, turnRings, wayIn } from './orbit.js';
import { ARC1 } from './arc1.js';
import { ARC2 } from './arc2.js';
import { ARC3 } from './arc3.js';
import { ARC4 } from './arc4.js';
import { ARC5 } from './arc5.js';
import { ARC6 } from './arc6.js';
import { DROP_HELPERS, aimAt, arrive, dropBuild, dropHit, dropSpot, dropTime, flow as stream, letOut, mopUp, newKit, newStream, openDrop, waiting } from './bazaar.js';
import { GHOST_POWER, PAPER_HELPERS, ROOK, blank, clearPage, halted, newInk, newLeaf, openPage, paperAim, paperBuild, paperGap, paperHit, paperPace, paperRoute, paperSpot, paperTime } from './paper.js';
import { ARC7 } from './arc7.js';
import { ARC8 } from './arc8.js';
import { ARC9 } from './arc9.js';
import { ARC10 } from './arc10.js';
import { FEAST_HELPERS, PAD, clearCourse, feastBuild, feastHit, feastKinds, feastPace, feastRest, feastSpot, feastStop, feastThere, feastTime, newCourse, oneMore, openFeast, resting, seatAt, sitDown, verve, moreParty } from './picnic.js';
import { EXTRAS } from './extras.js';
import { FIRST_NUMBER, SPOTS, denCard, makeEmpire } from './empire.js';
import { GIANT, HOTS, SHOWS as PLACED } from './denmaps.js';
import { SHOWS_OF } from './showmaps.js';
import { royalPace, royalStop, royalTime } from './royals.js';
import { newDay, openTree, winRing, xmasTime } from './xmas.js';
import { boosted, dressDown, drag, guest, lit as warmed, plainAt, plainBuild, plainKinds, plainStats, plainTime, stopped as pausing, work, WORKS } from './plain.js';
import { goodTime, hushedAll, kitOut, oneWay, openSwap, picksUp, quiet, safe, swapPace, swapTime, ticks, tryTrick, wantedPath } from './swap.js';
import { HOMES, MAPS } from './nestmaps.js';
import { combSize, combWalk, middle, mid as spotOf, rounded, shiftOf, swoop, under as runsOver } from './layout.js';
import { SONG_HELPERS, beatHold, clearSong, encore, loudness, newSong, openSong, songBuild, songHit, songKinds, songPace, songRest, songStop, songTime, tuneUp } from './song.js';
import { clearSky, hangUp, openSky, podBuild, podRest, podTime, skyAt, skyLost, takeOff } from './pod.js';
import { DREAM_HELPERS, bedtime, clearNight, dozing, dreamBuild, dreamHit, dreamTime, drift, newDusk, openNight, tuckIn } from './dream.js';
import { TOY_HELPERS, autoPin, clearShot, fresh, gust, halts, newGame, noise, openBox, roomy, tidyUp, toyHit, toyKinds, toyPace, toyRoute, toyTime, windUp, TINY_REACH } from './toys.js';
import { FLOATS, RAFT, RAFTS, SEA_HELPERS, atBarge, boarded, bob, calm, footed, idle, isFlat, newTide, raftPoint, sandbag, seaAt, seaKinds, seaTime, setSail, soak, spared, startle, sunk, swim, waits, wetFeet, BAG_SLOW } from './tide.js';
import { allHome, critterAt, emptyPockets, flop, hustle, HELPERS, nightFall, nightTime, sewSpot, spots as seesIt, stillOut, stopped, stunk, tug, unplug } from './night.js';
import { beeAt, beeTime, castNet, inAir, inSession, judges, knights, loaded, lullabies, nettable, overhead, pardon, post, setOff, WALK_PACE } from './truce.js';
import { alone, bounce, chestOf, handOver, snip, tossed, track, waitsForMate, yoke, WOBBLE, skipping } from './court.js';
import { allStamped, decoys, hurry, lateFee, royalty } from './tribunal.js';
import { chip, couriers, dusty, onMailway, postRound, shine, sneezing, sweep, DUST_SLOW, WAX_FIZZ, WAX_SOFT } from './pollen.js';
export { delta, gap, inAir };

export const TILE = 56;
export const COLS = 16;
export const ROWS = 10;
export const CANDIES = 10;          // in the basket at the start
export const CARRY_SLOW = 0.8;      // ants carrying a candy walk this much slower
export const SELL_BACK = 0.7;       // of everything spent on a tower
export const WAVE_BONUS = 4;        // sugar for finishing a wave (+ the wave number)
export const MAX_LEVEL = 3;
export const BLOWN_SECS = 4;        // after a gust, an ant can't be blown back again for this long
export const WAVE_TOUGHER = 0.15;   // each wave's ants have this much more hp than the last
export const ROCKS = Object.freeze([2, 2, 3, 3, 4, 4, 5, 5, 6, 3, 3, 3, 4, 4, // rocks per level
  3, 3, 4, 4, 4, 3, 3, 4, 4, 4, 4, 4, 5, 4, 4, 3, 4, 4, 4, 4, 4, 5, 2, 4, 4, 4, 4, 5, 4, 5, 4, 4, 4, 5, 4, 5,
  4, 4, 3, 3, 4, 4, 4, 4, 3, 2, 3, 4, 3, 4, 4, 4, 4, 3, 3, 4, 4, 4, 4, 4, 5, 3]);
export const CORNER_SHARE = 0.35;   // at most this share of the inside corners get a rock
export const CHEW_SECS = 3.5;       // a fire ant's bite takes this long
export const CHEW_REST = 1.5;       // and then it walks on for a bit
export const CHEW_REACH = TILE * 1.05; // towers right beside the path (not diagonal)
export const DIG_AFTER = 10;        // pops this close together on one route and the ants dig round them
export const DIG_SPOT = TILE * 2;   // "close together": within this far along the route
export const DIG_HALF = 3;          // the tunnel starts and ends this many tiles either side of the spot
export const PICKY = 2;             // ants leave their turn's route if another has this many fewer pops
export const NIGHT_RANGE = 0.72;    // at night towers see this far (of their reach)
export const SNEAKY_SEEN = 0.55;    // sneaky ants are only spotted this close (of a tower's reach)
export const RAIN_PUSH = 40;        // a shower washes the ants this far back (px)
export const BURROW = 4, BURROW_UNDER = 1.5; // digger ants: under for this long in every few seconds
export const ARMOUR = 0.4;          // lollipops do this much to a candy beetle
export const COFFEE_AT = 0.45;      // the King Ant leaves the path this far along it for a coffee...
export const COFFEE_OFF = 2.6;      // ...this many tiles off it...
export const COFFEE_SIP = 3;        // ...sips it this long, and it fills him right back up
export const DOODLE_EVERY = 3.2, DOODLE_STOP = 0.9; // unfinished ants stop this long, every so often, to draw in a bit more of themselves

/** The ants. hp, speed (px/s), sugar for popping it, candies it can carry, size. */
export const ANTS = Object.freeze({
  worker: { name: 'Worker ant', hp: 7, speed: 46, sugar: 2, carry: 1, r: 11 },
  runner: { name: 'Speedy ant', hp: 5, speed: 82, sugar: 2, carry: 1, r: 10 },
  soldier: { name: 'Big ant', hp: 26, speed: 32, sugar: 5, carry: 1, r: 15 },
  queen: { name: 'Queen Ant', hp: 220, speed: 28, sugar: 40, carry: 3, r: 24 },
  fire: { name: 'Fire ant', hp: 10, speed: 40, sugar: 4, carry: 1, r: 12, bites: 1 },
  flyer: { name: 'Flying ant', hp: 6, speed: 56, sugar: 3, carry: 1, r: 10, fly: true },
  jelly: { name: 'Jelly ant', hp: 16, speed: 36, sugar: 2, carry: 1, r: 14, split: 2 },
  bean: { name: 'Jelly bean', hp: 4, speed: 66, sugar: 1, carry: 1, r: 8 },
  tiny: { name: 'Tiny ant', hp: 2, speed: 96, sugar: 1, carry: 1, r: 7 },
  leaf: { name: 'Leaf ant', hp: 12, speed: 34, sugar: 4, carry: 1, r: 13, shield: 3 },
  digger: { name: 'Digger ant', hp: 9, speed: 44, sugar: 3, carry: 1, r: 12, burrow: true },
  sneaky: { name: 'Sneaky ant', hp: 8, speed: 50, sugar: 3, carry: 1, r: 11, sneaky: true },
  hopper: { name: 'Hopper ant', hp: 8, speed: 54, sugar: 3, carry: 1, r: 11, hop: true },
  beetle: { name: 'Candy beetle', hp: 34, speed: 26, sugar: 7, carry: 1, r: 16, armour: true },
  king: { name: 'Giant Ant', hp: 900, speed: 19, sugar: 120, carry: 5, r: 32, boss: true },
  unfinished: { name: 'Unfinished ant', hp: 8, speed: 52, sugar: 3, carry: 1, r: 12, doodle: true },
  // The Twelve Days of Christmas (xmas.js): everybody in the song, and what the geese lay.
  partridge12: { name: 'Partridge in a pear tree', hp: 14, speed: 36, sugar: 4, carry: 1, r: 13, xmas: true },
  dove12: { name: 'Turtle dove', hp: 18, speed: 30, sugar: 3, carry: 1, r: 12, xmas: true },
  hen12: { name: 'French hen', hp: 8, speed: 46, sugar: 2, carry: 1, r: 11, xmas: true },
  caller12: { name: 'Calling bird', hp: 7, speed: 54, sugar: 2, carry: 1, r: 11, xmas: true },
  ring12: { name: 'Gold ring', hp: 10, speed: 62, sugar: 4, carry: 1, r: 12, xmas: true },
  goose12: { name: 'Goose a-laying', hp: 14, speed: 34, sugar: 2, carry: 1, r: 13, xmas: true, split: 1, into: 'egg12' },
  egg12: { name: 'Runaway egg', hp: 3, speed: 66, sugar: 2, carry: 1, r: 8, xmas: true },
  swan12: { name: 'Swan a-swimming', hp: 11, speed: 42, sugar: 2, carry: 1, r: 12, xmas: true },
  maid12: { name: 'Maid a-milking', hp: 20, speed: 30, sugar: 3, carry: 1, r: 14, xmas: true },
  lady12: { name: 'Lady dancing', hp: 8, speed: 50, sugar: 2, carry: 1, r: 11, xmas: true },
  lord12: { name: 'Lord a-leaping', hp: 9, speed: 46, sugar: 2, carry: 1, r: 11, xmas: true, hop: true },
  piper12: { name: 'Piper piping', hp: 12, speed: 40, sugar: 2, carry: 1, r: 12, xmas: true },
  drummer12: { name: 'Drummer drumming', hp: 14, speed: 42, sugar: 2, carry: 1, r: 12, xmas: true },
  // Snails: huge life, very slow. A hit sends one into its shell for a bit.
  snail: { name: 'Snail', hp: 75, speed: 27, sugar: 14, carry: 2, r: 19, snail: true },
  // The bigger boards: a scout looks for a better way, builders lay a bridge
  // of crackers, and siege ants bring tools for getting past your towers.
  scout: { name: 'Scout ant', hp: 9, speed: 105, sugar: 6, carry: 0, r: 11, scout: true },
  builder: { name: 'Builder ant', hp: 15, speed: 46, sugar: 5, carry: 1, r: 13, builds: true },
  ladder: { name: 'Ladder ant', hp: 9, speed: 48, sugar: 3, carry: 1, r: 12, climbs: true },
  ram: { name: 'Candy cane ram', hp: 60, speed: 32, sugar: 14, carry: 2, r: 20, rams: true },
  catapult: { name: 'Gumball catapult', hp: 48, speed: 26, sugar: 16, carry: 1, r: 20, lobs: true },
  // Made for crowds: one floats over your towers until its balloon pops; one is
  // really three ants in a coat; a band hurries everybody near it along; and a
  // snowball rolls up any small ant in its way.
  balloon: { name: 'Balloon ant', hp: 8, speed: 42, sugar: 3, carry: 1, r: 11, balloon: 6 },
  coat: { name: 'Trench-coat ant', hp: 16, speed: 36, sugar: 3, carry: 1, r: 13, split: 3, into: 'worker' },
  band: { name: 'Marching band ant', hp: 18, speed: 42, sugar: 5, carry: 1, r: 13, band: true },
  snowball: { name: 'Snowball ant', hp: 20, speed: 38, sugar: 6, carry: 1, r: 13, rolls: true },
  // The King Ant: twice the Queen's size and unstoppable. He never takes
  // candy; he just strolls about, wandering off the path for coffee.
  // The Wax Tax (arc1.js, truce.js): bees fly along the path, or walk it.
  bee: { name: 'Worker bee', hp: 8, speed: 64, sugar: 3, carry: 1, r: 11, wings: true },
  bomber: { name: 'Pollen-Bomber Bee', hp: 12, speed: 52, sugar: 5, carry: 1, r: 13, wings: true },
  drone: { name: 'Wax-Armor Drone', hp: 10, speed: 56, sugar: 5, carry: 1, r: 13, wings: true, wax: 14 },
  tow: { name: 'Tether-Tow Bee', hp: 13, speed: 46, sugar: 4, carry: 3, r: 11, wings: true },
  moth: { name: 'Receipt Moth', hp: 7, speed: 58, sugar: 6, carry: 0, r: 12, wings: true, sneaky: true },
  syrup: { name: 'Fizzy Syrup Blob', hp: 13, speed: 44, sugar: 4, carry: 1, r: 12 },
  judge: { name: 'Judge Hornet', hp: 110, speed: 34, sugar: 25, carry: 2, r: 21, wings: true, boss: true },
  // The Midnight Tailors (arc2.js, night.js): critters, and then the swoopers after them.
  fox: { name: 'Cheeky Fox', hp: 13, speed: 56, sugar: 4, carry: 1, r: 14, crew: true },
  raccoon: { name: 'Masked Raccoon', hp: 15, speed: 46, sugar: 4, carry: 1, r: 14, crew: true },
  skunk: { name: 'Skunk Sprayer', hp: 20, speed: 38, sugar: 5, carry: 1, r: 14, crew: true },
  possum: { name: 'Drama Opossum', hp: 12, speed: 46, sugar: 4, carry: 1, r: 14, crew: true, faints: true },
  owl: { name: 'Fog-Owl Lookout', hp: 24, speed: 64, sugar: 5, carry: 1, r: 14, wings: true, crew: true },
  crow: { name: 'Snitch Crow', hp: 11, speed: 74, sugar: 4, carry: 1, r: 12, wings: true, crew: true },
  bat: { name: 'Fog-Bat', hp: 6, speed: 88, sugar: 2, carry: 1, r: 10, wings: true, crew: true },
  // The Sugar-Microbe Bazaar (arc5.js, bazaar.js). calm: a friend, so don't pop it. bulk 2: chubby.
  // hue: its colour (magnets pull it). pair: two colours stuck together.
  dot: { name: 'Tiny Dot', hp: 8, speed: 78, sugar: 1, carry: 1, r: 8, drop: true, calm: true, bulk: 1 },
  bub: { name: 'Big Bubble', hp: 12, speed: 62, sugar: 1, carry: 1, r: 16, drop: true, calm: true, bulk: 2 },
  bear: { name: 'Water Bear', hp: 20, speed: 44, sugar: 8, carry: 1, r: 16, drop: true, calm: true, bulk: 2 },
  parcel: { name: 'Parcel', hp: 10, speed: 80, sugar: 1, carry: 1, r: 12, drop: true, calm: true, bulk: 1 },
  gemr: { name: 'Ruby Crystal', hp: 10, speed: 72, sugar: 1, carry: 1, r: 12, drop: true, calm: true, bulk: 1, hue: 'r' },
  gemb: { name: 'Blue Crystal', hp: 10, speed: 72, sugar: 1, carry: 1, r: 12, drop: true, calm: true, bulk: 1, hue: 'b' },
  gemg: { name: 'Mint Crystal', hp: 10, speed: 72, sugar: 1, carry: 1, r: 12, drop: true, calm: true, bulk: 1, hue: 'g' },
  gemy: { name: 'Lemon Crystal', hp: 10, speed: 72, sugar: 1, carry: 1, r: 12, drop: true, calm: true, bulk: 1, hue: 'y' },
  pearlp: { name: 'Pink Pearl', hp: 10, speed: 58, sugar: 1, carry: 1, r: 11, drop: true, calm: true, bulk: 1, hue: 'p' },
  pearlw: { name: 'White Pearl', hp: 10, speed: 58, sugar: 1, carry: 1, r: 11, drop: true, calm: true, bulk: 1, hue: 'w' },
  macrorb: { name: 'Ruby-Blue Jelly', hp: 20, speed: 40, sugar: 1, carry: 1, r: 20, drop: true, calm: true, bulk: 2, pair: 'rb' },
  macrory: { name: 'Ruby-Lemon Jelly', hp: 20, speed: 40, sugar: 1, carry: 1, r: 20, drop: true, calm: true, bulk: 2, pair: 'ry' },
  macroyb: { name: 'Lemon-Blue Jelly', hp: 20, speed: 40, sugar: 1, carry: 1, r: 20, drop: true, calm: true, bulk: 2, pair: 'yb' },
  halfr: { name: 'Ruby Drop', hp: 8, speed: 62, sugar: 1, carry: 1, r: 11, drop: true, calm: true, bulk: 1, hue: 'r' },
  halfb: { name: 'Blue Drop', hp: 8, speed: 62, sugar: 1, carry: 1, r: 11, drop: true, calm: true, bulk: 1, hue: 'b' },
  halfy: { name: 'Lemon Drop', hp: 8, speed: 62, sugar: 1, carry: 1, r: 11, drop: true, calm: true, bulk: 1, hue: 'y' },
  tourant: { name: 'Tourist Ant', hp: 8, speed: 66, sugar: 1, carry: 1, r: 12, drop: true, calm: true, bulk: 1, tourist: true },
  tourbee: { name: 'Tourist Bee', hp: 8, speed: 70, sugar: 1, carry: 1, r: 12, drop: true, calm: true, bulk: 1, tourist: true },
  bag: { name: 'Suitcase', hp: 14, speed: 54, sugar: 1, carry: 1, r: 14, drop: true, calm: true, bulk: 2 },
  clump: { name: 'Bubble Clump', hp: 20, speed: 46, sugar: 5, carry: 1, r: 16, drop: true, bulk: 2 },
  mite: { name: 'Static Mite', hp: 12, speed: 84, sugar: 3, carry: 1, r: 9, drop: true, bulk: 1 },
  spore: { name: 'Foam Spore', hp: 8, speed: 52, sugar: 1, carry: 1, r: 12, drop: true, calm: true, bulk: 1 },
  hiccup: { name: 'Hiccup Bubble', hp: 80, speed: 30, sugar: 20, carry: 2, r: 28, drop: true, bulk: 2, boss: true },
  // The Unfinished Margins (arc6.js, paper.js). hollow: only an outline till it's coloured in. lock: the one colour it'll take.
  sketch: { name: 'Sketch Ant', hp: 9, speed: 50, sugar: 3, carry: 1, r: 12, paper: true, hollow: true },
  crane: { name: 'Crane-Bee', hp: 9, speed: 50, sugar: 4, carry: 1, r: 13, paper: true },
  hedge: { name: 'Chalk Hedgehog', hp: 18, speed: 38, sugar: 5, carry: 1, r: 14, paper: true },
  inksnail: { name: 'Watercolour Snail', hp: 26, speed: 30, sugar: 6, carry: 1, r: 15, paper: true },
  scrib: { name: 'Scribble-Monster', hp: 20, speed: 34, sugar: 6, carry: 1, r: 18, paper: true, hollow: true, split: 3, into: 'shape' },
  shape: { name: 'Loose Shape', hp: 7, speed: 66, sugar: 1, carry: 1, r: 10, paper: true },
  crayr: { name: 'Red Crayon Bee', hp: 10, speed: 52, sugar: 4, carry: 1, r: 12, paper: true, hollow: true, lock: 'r' },
  crayy: { name: 'Yellow Crayon Bee', hp: 10, speed: 52, sugar: 4, carry: 1, r: 12, paper: true, hollow: true, lock: 'y' },
  crayb: { name: 'Blue Crayon Bee', hp: 10, speed: 52, sugar: 4, carry: 1, r: 12, paper: true, hollow: true, lock: 'b' },
  badger: { name: 'Eraser Badger', hp: 120, speed: 32, sugar: 25, carry: 2, r: 24, paper: true, boss: true },
  // The Backwards Harvest (arc7.js, dream.js). All fast asleep: hp is how sleepy they are. Nobody gets popped.
  jamfox: { name: 'Pajama Fox', hp: 13, speed: 40, sugar: 4, carry: 1, r: 14, dream: true },
  pal: { name: 'Sleepy Friend', hp: 12, speed: 44, sugar: 3, carry: 1, r: 13, dream: true },
  moflin: { name: 'Sleepwalking Moflin', hp: 22, speed: 32, sugar: 5, carry: 1, r: 16, dream: true },
  sloth: { name: 'Rewind Sloth', hp: 19, speed: 27, sugar: 5, carry: 1, r: 16, dream: true },
  snorebee: { name: 'Snoring Bee', hp: 15, speed: 36, sugar: 5, carry: 1, r: 14, dream: true },
  echodino: { name: 'Echo Dino', hp: 17, speed: 36, sugar: 4, carry: 1, r: 15, dream: true },
  // The Cloud-Whale Observatory (arc8.js, pod.js). They all swim about up there: nobody pops anybody.
  skywhale: { name: 'Sky Whale', hp: 1, speed: 46, sugar: 5, carry: 0, r: 26, pod: true },
  mamawhale: { name: 'Mama Whale', hp: 1, speed: 38, sugar: 6, carry: 0, r: 32, pod: true },
  babywhale: { name: 'Lost Baby Whale', hp: 1, speed: 26, sugar: 5, carry: 0, r: 13, pod: true },
  cumulus: { name: 'Grandpa Cumulus', hp: 1, speed: 26, sugar: 14, carry: 0, r: 58, pod: true, boss: true },
  stormsheep: { name: 'Storm-Sheep', hp: 1, speed: 40, sugar: 1, carry: 0, r: 14, pod: true },
  sparkflea: { name: 'Spark-Flea', hp: 1, speed: 96, sugar: 1, carry: 0, r: 8, pod: true },
  cometmoth: { name: 'Comet Moth', hp: 1, speed: 74, sugar: 2, carry: 0, r: 12, pod: true },
  tanglecloud: { name: 'Tangle-Cloud', hp: 1, speed: 44, sugar: 2, carry: 0, r: 24, pod: true },
  skyship: { name: 'Pirate Airship', hp: 1, speed: 52, sugar: 3, carry: 0, r: 24, pod: true },
  // The Grand Orchestra of the Cracked Moon (arc9.js, song.js). Fill them up with music, and they dance off home.
  note: { name: 'Runaway Note', hp: 9, speed: 42, sugar: 2, carry: 1, r: 13, song: true },
  crabfiddle: { name: 'Crab Fiddler', hp: 17, speed: 34, sugar: 3, carry: 1, r: 15, song: true },
  staticcrab: { name: 'Off-Beat Static-Crab', hp: 16, speed: 38, sugar: 4, carry: 1, r: 14, song: true },
  mutemoth: { name: 'Mute Moth', hp: 13, speed: 36, sugar: 4, carry: 1, r: 14, song: true },
  gobbler: { name: 'Volume-Gobbler Sponge', hp: 30, speed: 26, sugar: 6, carry: 2, r: 17, song: true },
  spider9: { name: 'Broken-String Spider', hp: 14, speed: 40, sugar: 4, carry: 1, r: 14, song: true },
  echo9: { name: 'Silent Maestro Echo', hp: 200, speed: 24, sugar: 30, carry: 4, r: 32, song: true, boss: true },
  // The Forever Picnic (arc10.js, picnic.js). Everybody's cousins, and they're hungry. Fill them up, and they sit down.
  kraken10: { name: 'Origami Kraken', hp: 26, speed: 30, sugar: 4, carry: 1, r: 17, feast: true },
  tardi10: { name: 'Tardigrade Pirate', hp: 15, speed: 32, sugar: 3, carry: 1, r: 14, feast: true },
  bee10: { name: 'Sleepwalking Brass Bee', hp: 17, speed: 31, sugar: 3, carry: 1, r: 14, feast: true },
  snail10: { name: 'Clockwork Giant Snail', hp: 38, speed: 20, sugar: 6, carry: 2, r: 19, feast: true },
  bear10: { name: 'Backwards Candy Bear', hp: 20, speed: 42, sugar: 4, carry: 1, r: 15, feast: true },
  sheep10: { name: 'Beach-Day Storm-Sheep', hp: 18, speed: 38, sugar: 3, carry: 1, r: 14, feast: true },
  platypus: { name: 'Royal Platypus', hp: 100, speed: 40, sugar: 0, carry: 2, r: 20, feast: true, boss: true },
  // The Toybox Coup (arc4.js, toys.js): everything with a key in its back.
  mouse: { name: 'Clockwork Mouse', hp: 10, speed: 92, sugar: 3, carry: 1, r: 12, toy: true },
  mechanic: { name: 'Mechanic Mouse', hp: 14, speed: 104, sugar: 6, carry: 1, r: 12, toy: true },
  tank: { name: 'Cardboard Tank-Ant', hp: 14, speed: 44, sugar: 4, carry: 1, r: 14, toy: true },
  marcher: { name: 'Gingerbread Bot', hp: 14, speed: 50, sugar: 4, carry: 1, r: 13, toy: true, march: true },
  tinbee: { name: 'Tin-Soldier Bee', hp: 14, speed: 48, sugar: 5, carry: 1, r: 14, toy: true },
  gift: { name: 'Present', hp: 15, speed: 46, sugar: 5, carry: 1, r: 14, toy: true },
  architect: { name: 'Gingerbread Architect', hp: 17, speed: 42, sugar: 6, carry: 1, r: 13, toy: true },
  toyturret: { name: 'Toy Turret', hp: 12, speed: 0, sugar: 2, carry: 0, r: 14, toy: true },
  bigbot: { name: 'Captain Gingersnap', hp: 110, speed: 34, sugar: 25, carry: 2, r: 22, toy: true, march: true, boss: true, split: 4, into: 'mouse' },
  // The Saltwater Postal Service (arc3.js, tide.js): swimmers, divers and one cheeky bird.
  barnacle: { name: 'Barnacle Ant', hp: 19, speed: 38, sugar: 4, carry: 1, r: 13, sea: true },
  kelpbee: { name: 'Kelp Bee', hp: 11, speed: 60, sugar: 4, carry: 1, r: 12, sea: true },
  gull: { name: 'Message Gull', hp: 8, speed: 56, sugar: 4, carry: 1, r: 13, sea: true, fly: true },
  bubblesub: { name: 'Bubble-Sub Ant', hp: 14, speed: 42, sugar: 3, carry: 1, r: 15, sea: true, split: 2, into: 'tiny' },
  jellyfish: { name: 'Chilly Jellyfish', hp: 15, speed: 30, sugar: 4, carry: 1, r: 13, sea: true },
  kelpdigger: { name: 'Kelp-Digger Ant', hp: 11, speed: 46, sugar: 5, carry: 1, r: 12, sea: true },
  crab: { name: 'Crab Escort', hp: 9, speed: 58, sugar: 2, carry: 1, r: 11, sea: true },
  admiral: { name: 'Admiral Barnacle-Beard', hp: 120, speed: 28, sugar: 25, carry: 2, r: 22, sea: true, boss: true, armour: true, split: 4, into: 'crab' },
  emperor: { name: 'King Ant', hp: 300, speed: 24, sugar: 0, carry: 0, r: 48, boss: true, unstoppable: true },
  // The Emperor's 500 (empire.js, royals.js): wasps, and the rest of the King's family.
  wasp: { name: 'Zippy Wasp', hp: 9, speed: 60, sugar: 4, carry: 1, r: 11, wings: true },
  waspqueen: { name: 'Wasp Queen', hp: 85, speed: 34, sugar: 22, carry: 2, r: 22, wings: true, boss: true },
  kingdad: { name: 'King Ant\'s Dad', hp: 300, speed: 20, sugar: 0, carry: 0, r: 44, boss: true, unstoppable: true, jokes: true },
  bigemp: { name: 'Emperor Ant', hp: 170, speed: 21, sugar: 40, carry: 3, r: 54, boss: true, split: 4, into: 'soldier' },
});

/**
 * The towers, at level 1. cost; range (px); every (seconds between shots);
 * dmg. Each upgrade costs cost x the level it goes to, and makes it better.
 */
export const TOWERS = Object.freeze({
  lollipop: { name: 'Lollipop', say: 'Hits one ant hard', cost: 10, range: 112, every: 0.75, dmg: 4 },
  fizzer: { name: 'Soda Fizzer', say: 'Splashes a group', cost: 16, range: 92, every: 1.5, dmg: 3, splash: 52 },
  caramel: { name: 'Caramel Pot', say: 'Sticky! Slows ants', cost: 9, range: 76, slow: 0.5 },
  fan: { name: 'Mint Fan', say: 'Blows ants back', cost: 14, range: 80, every: 2.4, dmg: 1, push: 46 },
  // The newer towers (from 0.91), each an answer to one of the newer ants.
  cannon: { name: 'Gumball Cannon', say: 'Slow, far, cracks shells', cost: 22, range: 150, every: 2.6, dmg: 14 },
  spinner: { name: 'Peppermint Spinner', say: 'Hits every ant close by', cost: 13, range: 72, every: 0.9, dmg: 2 },
  licorice: { name: 'Licorice Root', say: 'Reaches under the ground', cost: 12, range: 88, every: 1.1, dmg: 4 },
  lantern: { name: 'Lantern Lolly', say: 'Lights up: towers see further', cost: 12, range: 100, glow: 0.3 },
  jawbreaker: { name: 'Jawbreaker', say: 'Goes on the path! Bonks ants', cost: 10, range: 20, dmg: 16, uses: 4 },
  honey: { name: 'Honey Pot', say: 'Pops nearby give double sugar', cost: 15, range: 96, honey: 2 },
  // Only on open ground: it does nothing but be in the way.
  wafer: { name: 'Wafer Wall', say: 'Ants have to walk round it', cost: 3, range: 0 },
  umbrella: { name: 'Umbrella', say: 'Keeps the towers next to it dry', cost: 7, range: 84 },
  // Steering tools: none of them hits anybody. Ants walk right over the last two.
  gate: { name: 'Gate', say: 'Tap it to shut it or open it', cost: 6, range: 0 },
  cookie: { name: 'Cookie Crumbs', say: 'Ants wander over for a snack', cost: 8, range: 124, munch: 2.4, uses: 7 },
  sign: { name: 'Silly Signpost', say: 'Points ants the wrong way', cost: 10, range: 78, fool: 2.2, uses: 7 },
  // The Wax Tax: the ants are on your side now (truce.js).
  guard: { name: 'Ant Guardhouse', say: 'Ant knights stop walking bees', cost: 14, range: 100, every: 0.7, dmg: 4, hold: 3.5 },
  net: { name: 'Pollen Net', say: 'Pulls flying bees to the ground', cost: 12, range: 130, every: 2.6, dmg: 1, catch: 3, down: 7 },
  lamp: { name: 'Sun-Lamp', say: 'Melts wax armor right off', cost: 11, range: 140, warm: 26 },
  snipper: { name: 'Bramble Snippers', say: 'Snip a tow bee\'s strings, and the chest drops', cost: 11, range: 112, every: 1.1, dmg: 8 },
  shield: { name: 'Wax Shield', say: 'Bees bounce off it, back the way they came', cost: 8, range: 72, every: 0.9, dmg: 9 },
  // The Midnight Tailors (night.js): spotlights, curtains and other tricks.
  spot: { name: 'Barn Spotlight', say: 'Sweeps about. Anyone in the beam freezes', cost: 11, range: 135, nap: 1.5 },
  vent: { name: 'Fan-Vent', say: 'Blows stink right back at them', cost: 12, range: 88, every: 1.8, dmg: 2.5 },
  curtain: { name: 'Stage Curtain', say: 'They stop and clap for a bit', cost: 12, range: 92, every: 4.5, nap: 2.2, catch: 6 },
  decoybox: { name: 'Decoy Basket', say: 'They stop to open it. Surprise!', cost: 8, range: 78, nap: 2.6, uses: 6 },
  button: { name: 'Button Launcher', say: 'Sews a short cut for your friends', cost: 13, range: 124 },
  yarn: { name: 'Yarn Roller', say: 'Rolls a ball of wool back down the path', cost: 14, range: 96, every: 3.4, dmg: 7 },
  popcorn: { name: 'Popcorn Kettle', say: 'Fills up while it waits, then POP POP POP!', cost: 13, range: 108, every: 0.9, dmg: 2.9, uses: 8 },
  scarecrow: { name: 'Scarecrow', say: 'Boo! Sends them back the way they came', cost: 12, range: 92, every: 3, dmg: 1.5, catch: 4 },
  firefly: { name: 'Firefly Jar', say: 'Fireflies chase them, even in the fog', cost: 15, range: 150, dmg: 3, uses: 3 },
  thread: { name: 'Thread Spool', say: 'Ties them together. Bonk one, bonk them all!', cost: 12, range: 112, every: 3.2, dmg: 1, catch: 4 },
  // The Sugar-Microbe Bazaar (bazaar.js): these ones sort. They don't pop anybody.
  sieve: { name: 'Sieve Gate', say: 'Goes on a fork. Tiny ones one way, BIG ones the other', cost: 6, range: 34 },
  magpost: { name: 'Magnet Post', say: 'Pulls its colour down the nearest way. Tap for a new colour', cost: 8, range: 88 },
  prism: { name: 'Prism Splitter', say: 'Splits a two-colour jelly into two drops', cost: 12, range: 88, every: 3.2 },
  amoeba: { name: 'Bouncy Amoeba', say: 'Goes on the path. BOING, three tiles further!', cost: 7, range: 34, every: 0.7 },
  sponge: { name: 'Squeaky Sponge', say: 'Soaks up foam, soft and safe', cost: 10, range: 100, every: 1.3, dmg: 5 },
  blower: { name: 'Tissue Blower', say: 'Soothes a tickly nose, or puffs clumps back', cost: 12, range: 120, every: 2.6, dmg: 4, push: 60 },
  // The Backwards Harvest (dream.js). They only wake people up.
  rooster: { name: 'Alarm-Clock Rooster', say: 'COCK-A-DOODLE-DOO! Wakes up everybody near it', cost: 11, range: 104, every: 2.7, dmg: 5.5 },
  pillow: { name: 'Pillow-Catcher', say: 'Catches one on a soft pillow, and holds it there', cost: 9, range: 122, every: 3, dmg: 4, nap: 2.6 },
  sunmirror: { name: 'Sunbeam Mirror', say: 'Put it IN the sunbeam, and it bounces round the corner', cost: 8, range: 40 },
  toast: { name: 'Toast-Smell Fan', say: 'Mmm, toast! Friends stay awake, and tip you sugar', cost: 10, range: 90, dmg: 0.8 },
  pedestal: { name: 'Echo Pedestal', say: 'Copies the tower next to it, two seconds later', cost: 9, range: 118, every: 2.9 },
  // The Cloud-Whale Observatory (pod.js). They steer, and they catch lightning.
  chime: { name: 'Whale-Song Chime', say: 'Whales nearby swim the way its arrow points', cost: 10, range: 96 },
  rod: { name: 'Woolly Rod', say: 'Catches lightning: sugar, and zoomier whales', cost: 9, range: 122 },
  cushion: { name: 'Fluff-Cushion', say: 'BOING! Airships and sheep bounce off it', cost: 7, range: 46 },
  // The Grand Orchestra (song.js). They play, and they keep time.
  crew: { name: 'Catching Crew', say: 'Nets a bouncing note, just as it lands', cost: 8, range: 88, every: 0.8, dmg: 5 },
  drum: { name: 'Metronome Drum', say: 'Towers near it play on the beat, for double', cost: 12, range: 112, every: 1.5, dmg: 1.8 },
  lens: { name: 'Prism-Beetle Lens', say: 'Splits one beam into four coloured notes', cost: 13, range: 112, every: 1.5, dmg: 4.2 },
  band: { name: 'Encore Bandstand', say: 'Tap it to choose who plays', cost: 13, range: 112, every: 1.2, dmg: 5.5 },
  clapper: { name: 'Bell-Clapper', say: 'BONG! Rings the colour back into grey tiles', cost: 9, range: 122, every: 2.4, dmg: 2.4 },
  fork: { name: 'Tuning Fork', say: 'Two make a string: TWANG, back two tiles!', cost: 8, range: 285, every: 0.9, dmg: 5 },
  // The Forever Picnic (picnic.js): a favourite from every arc, and some gadgets.
  guard10: { name: 'Ant Guardhouse', say: 'Its ants stop whoever\'s in front, for a chat', cost: 9, range: 100, every: 1.7, dmg: 5 },
  net10: { name: 'Pollen Net', say: 'A sticky net: everybody under it slows down', cost: 9, range: 112, every: 1.9, dmg: 3.4 },
  lamp10: { name: 'Barn Spotlight', say: 'Shows who\'s there, and the light makes every bite count more', cost: 10, range: 132, dmg: 4.4 },
  buoy10: { name: 'Buoy Turret', say: 'SPLASH! A few at once. It loves high tide', cost: 11, range: 118, every: 1.5, dmg: 5.2 },
  bot10: { name: 'Program-Bot', say: 'Zap, zap, SHOVE. Zap, zap, SHOVE', cost: 11, range: 118, every: 0.8, dmg: 4 },
  sieve10: { name: 'Sieve Gate', say: 'Sorts out the BIGGEST one first', cost: 11, range: 118, every: 1.3, dmg: 4 },
  paint10: { name: 'Paint-Blob Cannon', say: 'Three colours. Each new one makes everything else work better', cost: 9, range: 118, every: 0.9, dmg: 3.4 },
  rooster10: { name: 'Alarm-Clock Rooster', say: 'COCK-A-DOODLE-DOO! Three times as good on sleepy cousins', cost: 11, range: 92, every: 2.3, dmg: 4 },
  chime10: { name: 'Whale-Song Chime', say: 'A soft whoosh: back a little way they go', cost: 10, range: 90, every: 2.8, dmg: 3 },
  drum10: { name: 'Metronome Drum', say: 'Every tower near it works quicker', cost: 12, range: 112, every: 1.5, dmg: 1.4 },
  oven: { name: 'Bake-Off Oven', say: 'Bakes Rainbow Cupcakes. A tower that eats one is much stronger', cost: 9, range: 125 },
  pickle: { name: 'Pickle Decoy', say: 'So shiny! Everybody stops to look. HE looks for ages', cost: 8, range: 78, every: 7 },
  camera: { name: 'Camera Flash-Bulb', say: 'CLICK! They freeze, and silly poses make photos', cost: 9, range: 116, every: 2.2, dmg: 3 },
  // The Unfinished Margins (paper.js).
  paint: { name: 'Paint-Blob Cannon', say: 'Colours in the hollow ones, so candy can pop them', cost: 10, range: 118, every: 0.95, dmg: 2 },
  foldfan: { name: 'Fold-Fan', say: 'Folds spiky boxes, and knocks flying cranes flat', cost: 12, range: 132, every: 3, dmg: 6, uses: 4 },
  wheel: { name: 'Colour Wheel', say: 'Turns nearby cannons to the colour they need', cost: 9, range: 130, every: 0.7 },
  inkwell: { name: 'Inkwell', say: 'Fills up cannons, and colours chalky towers back in', cost: 9, range: 105, every: 1 },
  // The Toybox Coup (toys.js).
  progbot: { name: 'Program-Bot', say: 'Pick its three picture cards! It loops them', cost: 14, range: 130, every: 0.75, dmg: 9 },
  rubber: { name: 'Rubber Band', say: 'Two pins! The wider, the bigger the TWANG', cost: 12, range: 300, every: 2.4, dmg: 7 },
  bell: { name: 'Sleepy Bell', say: 'Ding... Toys yawn, and kittens keep napping', cost: 9, range: 104, every: 3.2, dmg: 1.5, nap: 1.1 },
  domino: { name: 'Domino Row', say: 'TAP it once a wave: down they all go!', cost: 7, range: 84, dmg: 15 },
  drone: { name: 'Winder Drone', say: 'Winds up bots, stands dominoes up, pulls out keys', cost: 11, range: 150, every: 4, dmg: 5 },
  salt: { name: 'Salt Shaker', say: 'Shakes heaps of salt to wade through', cost: 12, range: 118, every: 3.4, dmg: 5, uses: 6 },
  magnet: { name: 'Fridge Magnet', say: 'CLONK! Pulls metal toys back and holds them', cost: 13, range: 128, every: 3.8, dmg: 6, nap: 1.1 },
  // The Saltwater Postal Service (tide.js): the first four float.
  buoy: { name: 'Buoy Turret', say: 'Floats! Its reach bobs up and down', cost: 11, range: 118, every: 0.8, dmg: 4 },
  clam: { name: 'Clicky Clam', say: 'Floats! Snaps shut on one, and pays a pearl', cost: 12, range: 74, every: 3.6, dmg: 13, nap: 1.8 },
  swirl: { name: 'Swirly Straw', say: 'Floats! They all spin round and round', cost: 11, range: 82, dmg: 3, nap: 1.7 },
  anchor: { name: 'Kraken Hug', say: 'Floats! Hugs the toughest one, shell and all', cost: 14, range: 120, every: 3.8, dmg: 9, nap: 2.6 },
  octo: { name: 'Stamp Octopus', say: 'Three stamps, and it\'s RETURN TO SENDER!', cost: 14, range: 90, every: 1.2, dmg: 2.4, catch: 4 },
  horn: { name: 'Foghorn', say: 'TOOT! Gulls drop everything', cost: 13, range: 132, every: 3.4, dmg: 5, push: 46 },
  bubble: { name: 'Bubble Wand', say: 'Floats them back the way they came', cost: 13, range: 112, every: 2.6, dmg: 6, push: 100, catch: 2 },
  postcannon: { name: 'Post-Cannon', say: 'Bonks flyers first. Quiet? It posts mail for sugar', cost: 16, range: 150, every: 1.2, dmg: 7 },
  lighthouse: { name: 'Lighthouse', say: 'Its beam finds anybody under the water', cost: 13, range: 165, dmg: 5 },
  cocoa: { name: 'Cocoa Kettle', say: 'Warms up the shivery ones', cost: 12, range: 104, warm: 9 },
  boombox: { name: 'Lullaby Boombox', say: 'Makes flyers slow and sleepy', cost: 13, range: 126, every: 3.2, slow: 0.55, nap: 3 },
});
/** A marching band: how far its tune carries, and how much quicker it makes everybody. */
export const TUNE = 115, TUNE_FAST = 1.45;
/** A snowball: who it can roll up, how many, and how often (seconds). */
const STICKS = new Set(['worker', 'runner', 'tiny', 'bean', 'leaf', 'jelly', 'coat']), ROLL_MOST = 6, ROLL_EVERY = 0.35;
export const TOWER_KINDS = Object.freeze(Object.keys(TOWERS));
/** The first four towers: what a level offers unless it says otherwise. */
export const CLASSIC = Object.freeze(['lollipop', 'fizzer', 'caramel', 'fan']);
export const MELT_SECS = 8;          // this long in the rain melts a lollipop down a level
export const PUDDLE_SLOW = 0.55;     // ants in a puddle go at this much of their speed
export const SLIME_FAST = 1.6, SLIME_SECS = 22; // ants on slime go this much faster; slime dries up after this long
export const SHELL_SECS = 1.8, SHELL_REST = 3.4, SHELL_SOFT = 0.2; // a snail hides this long, then can't again for a while; hits on the shell do this much
export const RIDE = 100;             // towers on the giant snail are at tile (RIDE + 0, 0) and (RIDE + 1, 0)
export const RIDE_SPEED = 20, RIDE_GAP = 30;
export const WIND = 8;               // px/s sideways, for each notch of wind
export const BIG_HP = 1.9, BIG_SPEED = 0.75, SMALL_HP = 0.5, SMALL_SPEED = 1.45; // Big and Small: what a patch does to an ant
export const BIG_REACH = 1.3, BIG_DMG = 1.4, SMALL_REACH = 0.8, SMALL_EVERY = 0.55; // ...and to a tower (small ones are quick)
export const HIGH_REACH = 0.1;       // the Pop-Up Cake: a tower sees this much further for each layer up
export const STAIR_SLOW = 0.7;       // ants on the stairs
export const PUFF_PUSH = 50;         // The Sugar Rocket: a test-fire hurries every ant this far along (px)
export const FLOAT_SPEED = 0.55, FLOAT_KNOCK = 13, KNOCK_REST = 0.5; // Lift-Off: ants with no gravity go this much slower, and a hit knocks them this far back (but only so often, so nobody's stuck up there)
export const WALL_COST = 7;          // open ground: ants would sooner walk this many tiles than chew through a tower
export const FORD_COST = 3, FORD_SLOW = 0.42; // The River: the shallow spot counts as this many tiles each, and ants wade at this much of their speed
export const WADERS = 0.3, WADERS_MORE = 0.12; // this many of the ants dare to wade in the first wave with a ford, and this many more each wave
export const PLANK_SECS = 44;        // builders lay their bridge in this long (two together: half)
export const BRIDGE_UP = 5, BRIDGE_REST = 13; // the drawbridge stays up this long, then has to rest
export const BATH_SECS = 2, STICKY_SECS = 4;  // tipped into the syrup: carried off for this long, then sticky and slow
export const WIT = 0.12, WIT_MOST = 2.2, WIT_FADE = 0.6; // clever ants: how much each pop puts them off a tile, the most it can, and what's left of it next wave
export const SCOUT_MOST = 16;        // nobody waits for a scout longer than this
export const GATE_SWINGS = 4;        // a gate can shut this often in a wave (2 more for each upgrade), then it sticks
export const LOB_REACH = 4.6 * TILE, LOB_EVERY = 4.2, LOB_AMMO = 5, DAZE = 6; // the catapult: it stops this far from a tower and throws this many; a level 1 tower is dazed this long
export const SHELL_CRACK = 1.5;      // a gumball does this much more to an armoured beetle

/** A tower's numbers at its level (1..3). They're yours to change. */
export const towerStats = (kind, level = 1) => ({ ...statsFor(kind, level) });
/** The same, only to look at: they're worked out once, and asked for all the time. */
const STATS = new Map();
function statsFor(kind, level = 1) {
  let list = STATS.get(kind); if (!list) STATS.set(kind, list = []);
  return list[level] ??= workOut(kind, level); // (not frozen: a frozen one's slow to copy)
}
function workOut(kind, level) {
  const b = TOWERS[kind];
  const up = level - 1;
  return {
    range: b.range * (1 + 0.12 * up),
    every: b.every ? b.every * (1 - 0.15 * up) : 0,
    dmg: b.dmg ? b.dmg * (1 + 0.65 * up) : 0,
    splash: b.splash ? b.splash * (1 + 0.1 * up) : 0,
    slow: b.slow ? b.slow - 0.1 * up : 1,          // speed kept: 0.5, 0.4, 0.3
    push: b.push ? b.push * (1 + 0.3 * up) : 0,
    glow: b.glow ? b.glow + 0.1 * up : 0,          // lantern: 0.3, 0.4, 0.5 more reach
    honey: b.honey ? b.honey + 0.5 * up : 1,       // honey: x2, x2.5, x3 sugar
    uses: b.uses ? b.uses + (kind === 'jawbreaker' ? 2 : 4) * up : 0, // jawbreaker: 4, 6, 8 bonks; crumbs and signposts: 7, 11, 15 ants a wave
    munch: b.munch ? b.munch + 0.5 * up : 0,       // cookie crumbs: how long a snack takes
    fool: b.fool ? b.fool + 0.5 * up : 0,          // signpost: how long an ant goes the wrong way
    hold: b.hold ? b.hold + up : 0,                // guardhouse: how long a knight can stop a bee
    catch: b.catch ? b.catch + up : 0,             // net: how many bees at once, and how long they stay down
    warm: b.warm ? b.warm * (1 + 0.6 * up) : 0,    // sun-lamp: how fast it melts wax
    nap: b.nap ? b.nap + 0.7 * up : 0,             // boombox: how long a nap is
    down: b.down ? b.down + 1.5 * up : 0,
  };
}
/** The highest level a tower can reach on this level (some levels cap upgrades). */
export const topLevel = (s) => Math.min(MAX_LEVEL, s?.level?.top ?? MAX_LEVEL);
export const upgradeCost = (t, s) => (t.level >= topLevel(s) ? null : TOWERS[t.kind].cost * (t.level + 1));
/** What you get back for a tower (all of it on open ground between waves, so you can move things about). */
export const sellValue = (t, s) => (s?.open && s.phase === 'build' ? t.spent : Math.floor(t.spent * SELL_BACK));

// ---- Ant Raid (you're the ants) ----------------------------------------------------------------
/** Crumbs to send each insect, and what it's good at (for the dock). */
export const RAID = Object.freeze({
  tiny: { cost: 2, say: 'Cheap and quick' },
  worker: { cost: 3, say: 'Carries a candy' },
  runner: { cost: 5, say: 'Super fast' },
  soldier: { cost: 6, say: 'Tough, carries 2', carry: 2 },
  leaf: { cost: 3, say: 'Its leaf blocks hits' },
  fire: { cost: 5, say: 'Chews up towers!' },
  digger: { cost: 4, say: 'Pops underground' },
  flyer: { cost: 4, say: 'Flies over the grass' },
  beetle: { cost: 7, say: 'Hard shell, carries 2', carry: 2 },
  sneaky: { cost: 4, say: 'Hard to spot' },
  jelly: { cost: 5, say: 'Splits in two' },
  possum: { cost: 4, say: 'Plays dead, then runs' },
  skunk: { cost: 6, say: 'Stink stops the owls' },
  // Playing the other side (extras.js).
  bee: { cost: 3, say: 'Quick, and carries one' }, drone: { cost: 5, say: 'In wax armor: tough', carry: 1 }, tow: { cost: 7, say: 'A big chest: carries 3', carry: 3 },
  kelpbee: { cost: 3, say: 'Quick! One egg' }, barnacle: { cost: 6, say: 'Tough shell, two eggs', carry: 2 }, crab: { cost: 2, say: 'Cheap, and quick on its feet' },
  mouse: { cost: 3, say: 'So fast! Goes a long way on one wind' }, marcher: { cost: 3, say: 'Step, step, step' }, tank: { cost: 4, say: 'Tough cardboard' }, gift: { cost: 6, say: 'Two toys in one', carry: 2 },
  dot: { cost: 2, say: 'Tiny and quick' }, tourant: { cost: 3, say: 'Knows the way. Sort of' }, bub: { cost: 6, say: 'Big, and carries 2', carry: 2 },
  sketch: { cost: 3, say: 'Only an outline' }, crane: { cost: 4, say: 'Folded, and quick', carry: 1 }, hedge: { cost: 6, say: 'Tough, carries 2', carry: 2 },
  jamfox: { cost: 3, say: 'A quick fox in pajamas' }, pal: { cost: 3, say: 'A sleepy friend' }, moflin: { cost: 6, say: 'Very fluffy, carries 2', carry: 2 }, sloth: { cost: 5, say: 'Sleeps through anything', carry: 2 },
  babywhale: { cost: 2, say: 'Little and quick' }, skywhale: { cost: 4, say: 'A good strong swimmer' }, mamawhale: { cost: 7, say: 'Big, and brings a baby', carry: 2 },
  mutemoth: { cost: 3, say: 'Hushes what it flies past' }, gobbler: { cost: 7, say: 'Soaks up noise, very slowly' },
  platypus: { cost: 12, say: 'It\'s HIM! Carries 3 pickles', carry: 3 }, bear10: { cost: 3, say: 'Moonwalks along' }, tardi10: { cost: 3, say: 'Small, but tough' },
});
export const RAID_GAP = 0.45;        // seconds between ants leaving the anthill
export const RAID_HOME_CRUMBS = 1;   // the colony grows: crumbs for each candy brought home
export const RAID_EATEN_CRUMBS = 3;  // and for each tower chewed right up
export const RAID_BRAVE = 0.1;       // each bonk makes the colony braver: every ant this much tougher
export const RAID_BRAVE_MAX = 40;    // (up to this many times as tough)
export const TUNNEL_HALF = 2.5;      // a dug tunnel reaches this many tiles either side of the tap
/** Is this level played as the ants? */
/** The Emperor's 500 (empire.js). Their pages (the first is 295) come after the story's and the in-between ones'. */
/** Where the Emperor's levels start. */
const SHOWS = [...PLACED, GIANT, ...HOTS];
export const EMPIRE_AT = 295;
const EMPIRE = makeEmpire(EMPIRE_AT);

/** A tower's numbers, by this level's rules. */
export const statsOf = (s, kind, level = 1) => (s?.level?.plain ? plainStats(kind, level) : towerStats(kind, level));
export const isRaid = (s) => Boolean(s?.level?.raid);

// ---- Levels -------------------------------------------------------------------------------------
// path: waypoints (col, row), the anthill at the first, the basket at the
// last; straight runs between them. Or paths: several routes like that,
// all ending at the same basket (they can share stretches, start at the
// same anthill or another one). waves: groups of [kind, count, gap s] (and
// a route number, to send them all one way). smart: ants pick the route
// with the fewest pops; dig: how many tunnels they may dig (smart too).
// surprise: { wave, path }: a new anthill and its path turn up when that
// wave (1 = the first) is sent; towers in its way are sold back in full.

const w = (...groups) => groups;
export const LEVELS = Object.freeze([
  {
    name: 'Picnic Path', only: ['lollipop', 'caramel'], sugar: 32, tough: 1.2,
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [14, 2], [14, 7]],
    waves: [
      w(['worker', 6, 1.4]),
      w(['worker', 8, 1.1]),
      w(['runner', 6, 0.9], ['worker', 4, 1]),
      w(['worker', 10, 0.8], ['runner', 4, 0.6]),
      w(['soldier', 2, 2.5], ['worker', 8, 0.8]),
    ],
  },
  {
    name: 'Garden Maze', bendy: true, only: ['lollipop', 'caramel', 'fizzer'], sugar: 36, tough: 2.6,
    path: [[0, 8], [3, 8], [3, 1], [7, 1], [7, 6], [11, 6], [11, 1], [14, 1], [14, 8]],
    waves: [
      w(['worker', 8, 1.1]),
      w(['runner', 8, 0.8]),
      w(['soldier', 3, 2], ['worker', 6, 0.9]),
      w(['worker', 12, 0.7], ['runner', 6, 0.5]),
      w(['soldier', 5, 1.6], ['runner', 8, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 14, 0.5]),
    ],
  },
  {
    name: 'Short Cut', curvy: true, only: ['lollipop', 'fizzer', 'fan'], sugar: 44, tough: 2.7,
    path: [[0, 5], [6, 5], [6, 2], [10, 2], [10, 8], [14, 8], [14, 4]],
    waves: [
      w(['worker', 10, 0.9]),
      w(['runner', 10, 0.6]),
      w(['soldier', 4, 1.6], ['runner', 6, 0.5]),
      w(['worker', 16, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 10, 0.5]),
      w(['runner', 16, 0.35]),
      w(['soldier', 10, 1], ['runner', 10, 0.4]),
    ],
  },
  {
    name: 'The Queen', sugar: 48, tough: 3.6,
    path: [[0, 1], [12, 1], [12, 4], [2, 4], [2, 7], [14, 7], [14, 3]],
    waves: [
      w(['worker', 10, 0.9]),
      w(['runner', 12, 0.55]),
      w(['soldier', 5, 1.4], ['worker', 8, 0.6]),
      w(['worker', 18, 0.45]),
      w(['soldier', 8, 1], ['runner', 8, 0.4]),
      w(['runner', 20, 0.3]),
      w(['soldier', 12, 0.8]),
      w(['worker', 8, 0.6], ['queen', 1, 2], ['soldier', 6, 1.2]),
    ],
  },
  {
    name: 'The Fork', most: 8, sugar: 50, tough: 4.6,
    paths: [
      [[0, 4], [4, 4], [4, 1], [11, 1], [11, 4], [14, 4]],
      [[0, 4], [4, 4], [4, 8], [11, 8], [11, 4], [14, 4]],
    ],
    waves: [
      w(['worker', 10, 0.8]),
      w(['runner', 12, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 8, 0.6]),
      w(['worker', 20, 0.4]),
      w(['soldier', 8, 0.9], ['runner', 10, 0.4]),
      w(['runner', 22, 0.28]),
      w(['soldier', 14, 0.7], ['worker', 10, 0.4]),
    ],
  },
  {
    name: 'Two Anthills', only: ['lollipop', 'fizzer', 'fan'], sugar: 52, tough: 3.0,
    paths: [
      [[0, 1], [7, 1], [7, 5], [14, 5]],
      [[0, 8], [10, 8], [10, 5], [14, 5]],
    ],
    waves: [
      w(['worker', 12, 0.7]),
      w(['runner', 14, 0.45]),
      w(['soldier', 8, 1], ['worker', 10, 0.5]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 12, 0.35]),
      w(['runner', 26, 0.25]),
      w(['soldier', 16, 0.6]),
      w(['worker', 10, 0.5], ['queen', 1, 2, 0], ['soldier', 10, 0.8]),
    ],
  },
  {
    name: 'Three Ways', sugar: 56, tough: 4.7,
    paths: [
      [[0, 5], [3, 5], [3, 1], [12, 1], [12, 5], [14, 5]],
      [[0, 5], [14, 5]],
      [[0, 5], [3, 5], [3, 8], [12, 8], [12, 5], [14, 5]],
    ],
    waves: [
      w(['worker', 12, 0.7]),
      w(['runner', 15, 0.45]),
      w(['soldier', 9, 0.9], ['worker', 12, 0.5]),
      w(['worker', 24, 0.32]),
      w(['soldier', 12, 0.7], ['runner', 12, 0.35]),
      w(['runner', 30, 0.22]),
      w(['soldier', 18, 0.55], ['worker', 12, 0.4]),
      w(['soldier', 12, 0.7], ['queen', 1, 2, 0], ['runner', 15, 0.3]),
    ],
  },
  {
    name: 'Both Sides', only: ['lollipop', 'caramel', 'fan'], sugar: 58, tough: 3.2,
    paths: [
      [[0, 1], [13, 1], [13, 4], [8, 4]],
      [[15, 8], [2, 8], [2, 6], [8, 6], [8, 4]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 10, 0.8], ['worker', 12, 0.45]),
      w(['worker', 26, 0.3]),
      w(['soldier', 14, 0.6], ['runner', 14, 0.3]),
      w(['runner', 32, 0.2]),
      w(['soldier', 20, 0.5]),
      w(['worker', 14, 0.4], ['queen', 1, 2, 0], ['queen', 1, 2, 1], ['soldier', 10, 0.7]),
    ],
  },
  {
    name: 'Queen\'s Return', top: 2, sugar: 62, tough: 3.0,
    paths: [
      [[0, 1], [7, 1], [7, 3], [11, 3], [11, 5], [14, 5]],
      [[0, 8], [7, 8], [7, 6], [11, 6], [11, 5], [14, 5]],
      [[0, 1], [3, 1], [3, 8], [7, 8], [7, 6], [11, 6], [11, 5], [14, 5]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 18, 0.38]),
      w(['soldier', 10, 0.8], ['worker', 14, 0.4]),
      w(['worker', 28, 0.28]),
      w(['soldier', 14, 0.6], ['runner', 16, 0.3]),
      w(['runner', 34, 0.2]),
      w(['soldier', 20, 0.45], ['worker', 14, 0.35]),
      w(['queen', 1, 3, 0], ['soldier', 10, 0.6], ['queen', 1, 3, 1]),
      w(['runner', 20, 0.25], ['queen', 1, 2, 2], ['soldier', 16, 0.5], ['queen', 1, 2, 0]),
    ],
  },
  {
    name: 'Fire Ants!', curvy: true, sugar: 56, tough: 3.0,
    path: [[0, 7], [4, 7], [4, 2], [9, 2], [9, 7], [13, 7], [13, 1], [15, 1]],
    waves: [
      w(['worker', 12, 0.7]),
      w(['fire', 3, 2.5], ['worker', 8, 0.6]),
      w(['runner', 14, 0.45], ['fire', 3, 1.8]),
      w(['soldier', 8, 1], ['fire', 4, 1.5]),
      w(['fire', 8, 1.2], ['worker', 14, 0.4]),
      w(['soldier', 10, 0.8], ['runner', 12, 0.35]),
      w(['fire', 12, 0.9], ['soldier', 8, 0.8]),
    ],
  },
  {
    name: 'Tunnel Trouble', only: ['lollipop', 'fizzer', 'caramel'], sugar: 58, tough: 3.6, dig: 1,
    path: [[0, 2], [12, 2], [12, 5], [3, 5], [3, 8], [15, 8]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['worker', 12, 0.45]),
      w(['worker', 24, 0.3]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['fire', 6, 1.2], ['runner', 20, 0.25]),
      w(['soldier', 16, 0.55], ['worker', 14, 0.35]),
      w(['queen', 1, 2], ['soldier', 10, 0.6], ['fire', 6, 1]),
    ],
  },
  {
    name: 'Flying Ants', curvy: true, only: ['lollipop', 'fizzer', 'fan'], sugar: 60, tough: 4.0,
    path: [[0, 8], [3, 8], [3, 1], [8, 1], [8, 8], [12, 8], [12, 1], [15, 1]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['flyer', 6, 1.2], ['worker', 10, 0.5]),
      w(['runner', 16, 0.4], ['flyer', 6, 0.9]),
      w(['soldier', 10, 0.8], ['flyer', 8, 0.7]),
      w(['flyer', 16, 0.5]),
      w(['soldier', 12, 0.6], ['fire', 6, 1], ['flyer', 8, 0.6]),
      w(['runner', 24, 0.25], ['flyer', 14, 0.4]),
      w(['queen', 1, 2], ['flyer', 20, 0.35], ['soldier', 10, 0.6]),
    ],
  },
  {
    name: 'Jelly Jumble', only: ['lollipop', 'fizzer', 'caramel'], sugar: 62, tough: 4.0, smart: true,
    paths: [
      [[0, 5], [3, 5], [3, 1], [9, 1], [9, 4], [15, 4]],
      [[0, 5], [3, 5], [3, 8], [9, 8], [9, 4], [15, 4]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['jelly', 6, 1.4], ['worker', 10, 0.5]),
      w(['runner', 18, 0.4], ['jelly', 6, 1]),
      w(['fire', 6, 1.2], ['jelly', 8, 0.9]),
      w(['soldier', 12, 0.7], ['runner', 14, 0.3]),
      w(['jelly', 18, 0.6]),
      w(['fire', 10, 0.8], ['jelly', 12, 0.6], ['runner', 12, 0.3]),
      w(['queen', 1, 2, 0], ['jelly', 16, 0.5], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Off the Rails', sugar: 66, tough: 1.8, dig: 1,
    paths: [
      [[0, 1], [5, 1], [5, 4], [15, 4]],
      [[0, 8], [9, 8], [9, 4], [15, 4]],
    ],
    surprise: { wave: 4, path: [[15, 9], [11, 9], [11, 6], [14, 6], [14, 4], [15, 4]] },
    waves: [
      w(['worker', 16, 0.5]),
      w(['flyer', 8, 0.9], ['runner', 14, 0.4]),
      w(['jelly', 8, 1], ['soldier', 8, 0.8]),
      w(['worker', 20, 0.35], ['fire', 6, 1]),
      w(['flyer', 14, 0.5], ['jelly', 10, 0.7]),
      w(['soldier', 14, 0.55], ['fire', 8, 0.8]),
      w(['runner', 30, 0.2], ['flyer', 12, 0.4]),
      w(['jelly', 16, 0.5], ['fire', 10, 0.6], ['soldier', 10, 0.5]),
      w(['queen', 1, 2, 0], ['flyer', 16, 0.35], ['queen', 1, 2, 1], ['jelly', 12, 0.5], ['queen', 1, 2, 2]),
    ],
  },
  // ---- New places. ----
  {
    name: 'Picnic Blanket', only: ['lollipop', 'caramel', 'honey'], theme: 'blanket', sugar: 40, tough: 4.5,
    path: [[0, 2], [7, 2], [7, 7], [2, 7], [2, 5], [12, 5], [12, 1], [15, 1]],
    waves: [
      w(['worker', 10, 0.9]),
      w(['runner', 12, 0.55]),
      w(['soldier', 5, 1.4], ['worker', 10, 0.6]),
      w(['worker', 18, 0.45], ['runner', 8, 0.4]),
      w(['soldier', 8, 1], ['runner', 12, 0.4]),
      w(['soldier', 12, 0.8], ['worker', 14, 0.4]),
    ],
  },
  {
    name: 'Kitchen Floor', only: ['fizzer', 'fan', 'jawbreaker'], theme: 'kitchen', sugar: 44, tough: 2.1,
    path: [[0, 8], [14, 8], [14, 5], [1, 5], [1, 2], [14, 2], [14, 0]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['runner', 24, 0.28], ['soldier', 6, 1]),
      w(['worker', 10, 0.5], ['queen', 1, 2], ['soldier', 8, 0.8]),
    ],
  },
  {
    name: 'Sandpit', bendy: true, only: ['lollipop', 'fizzer'], top: 2, theme: 'sand', sugar: 46, tough: 4.5, speed: 0.8,
    path: [[0, 5], [4, 5], [4, 1], [8, 1], [8, 8], [12, 8], [12, 4], [15, 4]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['soldier', 5, 1.4], ['runner', 10, 0.5]),
      w(['worker', 20, 0.4]),
      w(['soldier', 10, 0.9], ['worker', 10, 0.5]),
      w(['runner', 24, 0.3]),
      w(['soldier', 14, 0.7], ['runner', 12, 0.35]),
      w(['queen', 1, 2], ['soldier', 10, 0.7], ['worker', 14, 0.4]),
    ],
  },
  {
    name: 'Snowy Farm', bendy: true, only: ['lollipop', 'caramel', 'fan', 'jawbreaker'], theme: 'snow', sugar: 50, tough: 2.5, speed: 1.2,
    path: [[0, 1], [10, 1], [10, 4], [3, 4], [3, 8], [15, 8]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35], ['runner', 8, 0.4]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['runner', 26, 0.25]),
      w(['soldier', 14, 0.6], ['queen', 1, 2], ['worker', 12, 0.4]),
    ],
  },
  {
    name: 'Rainy Day', bendy: true, only: ['lollipop', 'fizzer', 'honey'], theme: 'rain', sugar: 48, tough: 2.1, rain: 6,
    paths: [
      [[0, 2], [5, 2], [5, 5], [15, 5]],
      [[0, 8], [9, 8], [9, 5], [15, 5]],
    ],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 16, 0.45]),
      w(['soldier', 8, 1], ['worker', 12, 0.5]),
      w(['worker', 24, 0.32]),
      w(['soldier', 12, 0.7], ['runner', 14, 0.35]),
      w(['runner', 28, 0.24], ['soldier', 6, 1]),
      w(['queen', 1, 2, 0], ['soldier', 12, 0.6], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Conveyor Belt', only: ['lollipop', 'fizzer', 'jawbreaker'], most: 6, theme: 'belt', sugar: 50, tough: 2.3, out: 1.5, home: 0.7,
    path: [[0, 4], [15, 4]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['runner', 26, 0.25], ['soldier', 6, 1]),
      w(['queen', 1, 2], ['soldier', 12, 0.6], ['worker', 14, 0.35]),
    ],
  },
  // ---- New ants. ----
  {
    name: 'Tiny Swarm', hex: true, only: ['fizzer', 'caramel', 'spinner'], sugar: 46, tough: 3.5,
    path: [[0, 7], [5, 7], [5, 2], [10, 2], [10, 7], [15, 7]],
    waves: [
      w(['worker', 10, 0.8]),
      w(['tiny', 20, 0.25]),
      w(['tiny', 30, 0.18], ['worker', 8, 0.6]),
      w(['soldier', 8, 1], ['tiny', 24, 0.2]),
      w(['tiny', 50, 0.12]),
      w(['runner', 16, 0.3], ['tiny', 40, 0.12]),
      w(['soldier', 10, 0.7], ['tiny', 60, 0.1]),
    ],
  },
  {
    name: 'Leaf Cutters', curvy: true, only: ['lollipop', 'fizzer', 'spinner'], sugar: 50, tough: 4.4,
    path: [[0, 1], [4, 1], [4, 8], [8, 8], [8, 1], [12, 1], [12, 8], [15, 8]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['leaf', 6, 1.4], ['worker', 8, 0.6]),
      w(['runner', 14, 0.45], ['leaf', 8, 1]),
      w(['leaf', 12, 0.8]),
      w(['soldier', 8, 0.9], ['leaf', 10, 0.7]),
      w(['leaf', 18, 0.6], ['runner', 14, 0.3]),
      w(['queen', 1, 2], ['leaf', 16, 0.5]),
    ],
  },
  {
    name: 'Digger Ants', only: ['lollipop', 'caramel', 'fan', 'licorice'], sugar: 50, tough: 4.5,
    path: [[0, 5], [3, 5], [3, 1], [13, 1], [13, 8], [6, 8], [6, 5], [15, 5]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['digger', 8, 1.1], ['worker', 8, 0.6]),
      w(['runner', 14, 0.45], ['digger', 8, 0.9]),
      w(['digger', 14, 0.7]),
      w(['soldier', 8, 0.9], ['digger', 12, 0.6]),
      w(['digger', 20, 0.5], ['runner', 12, 0.35]),
      w(['queen', 1, 2], ['digger', 18, 0.5], ['soldier', 6, 0.9]),
    ],
  },
  {
    name: 'Sneaky Ants', only: ['lollipop', 'fizzer', 'caramel', 'lantern'], most: 7, sugar: 52, tough: 4.5,
    path: [[0, 2], [12, 2], [12, 7], [4, 7], [4, 4], [15, 4]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['sneaky', 8, 1.1], ['worker', 8, 0.6]),
      w(['runner', 14, 0.45], ['sneaky', 8, 0.9]),
      w(['sneaky', 16, 0.6]),
      w(['soldier', 8, 0.9], ['sneaky', 12, 0.6]),
      w(['sneaky', 22, 0.45], ['runner', 10, 0.35]),
      w(['queen', 1, 2], ['sneaky', 20, 0.45]),
    ],
  },
  {
    name: 'Hopper Ants', only: ['lollipop', 'fizzer', 'caramel', 'fan', 'spinner'], sugar: 54, tough: 2.0,
    paths: [
      [[0, 4], [4, 4], [4, 1], [11, 1], [11, 4], [15, 4]],
      [[0, 4], [4, 4], [4, 8], [11, 8], [11, 4], [15, 4]],
    ],
    waves: [
      w(['worker', 12, 0.8]),
      w(['hopper', 8, 1.1], ['worker', 8, 0.6]),
      w(['runner', 14, 0.45], ['hopper', 8, 0.9]),
      w(['hopper', 16, 0.6]),
      w(['soldier', 8, 0.9], ['hopper', 14, 0.55]),
      w(['hopper', 24, 0.4]),
      w(['queen', 1, 2, 0], ['hopper', 20, 0.4], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Candy Beetles', bendy: true, only: ['fizzer', 'caramel', 'fan', 'cannon'], sugar: 54, tough: 1.7,
    path: [[0, 8], [6, 8], [6, 1], [9, 1], [9, 8], [15, 8], [15, 2]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['beetle', 3, 2.2], ['worker', 10, 0.6]),
      w(['runner', 14, 0.45], ['beetle', 4, 1.8]),
      w(['beetle', 8, 1.2]),
      w(['soldier', 8, 0.9], ['beetle', 8, 1.1]),
      w(['beetle', 12, 0.9], ['runner', 14, 0.35]),
      w(['queen', 1, 2], ['beetle', 14, 0.8]),
    ],
  },
  {
    name: 'Ant Parade', only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon'], top: 1, sugar: 56, tough: 1.7,
    paths: [
      [[0, 1], [7, 1], [7, 4], [15, 4]],
      [[0, 8], [7, 8], [7, 4], [15, 4]],
    ],
    waves: [
      w(['tiny', 20, 0.2]),
      w(['leaf', 8, 0.9], ['digger', 8, 0.8]),
      w(['sneaky', 12, 0.6], ['hopper', 10, 0.6]),
      w(['beetle', 6, 1.3], ['tiny', 30, 0.15]),
      w(['leaf', 12, 0.6], ['sneaky', 12, 0.5], ['unfinished', 10, 0.6]),
      w(['digger', 16, 0.5], ['hopper', 14, 0.45]),
      w(['beetle', 10, 0.9], ['leaf', 10, 0.6], ['tiny', 30, 0.12]),
      w(['queen', 1, 2, 0], ['sneaky', 16, 0.4], ['queen', 1, 2, 1], ['digger', 14, 0.45]),
    ],
  },
  {
    name: 'Fire and Leaves', curvy: true, only: ['lollipop', 'fan', 'fizzer', 'spinner'], sugar: 58, tough: 2.3,
    path: [[0, 3], [5, 3], [5, 8], [10, 8], [10, 3], [15, 3]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['fire', 4, 1.8], ['leaf', 6, 1]),
      w(['digger', 10, 0.8], ['fire', 4, 1.4]),
      w(['leaf', 12, 0.7], ['fire', 6, 1.1]),
      w(['beetle', 6, 1.2], ['fire', 8, 0.9]),
      w(['digger', 16, 0.5], ['leaf', 12, 0.6]),
      w(['queen', 1, 2], ['fire', 12, 0.7], ['beetle', 8, 0.9]),
    ],
  },
  // ---- Odd rules. ----
  {
    name: 'Two Baskets', only: ['lollipop', 'caramel', 'fizzer', 'honey'], sugar: 54, tough: 2.1,
    paths: [
      [[0, 5], [5, 5], [5, 1], [15, 1]],
      [[0, 5], [5, 5], [5, 8], [15, 8]],
    ],
    waves: [
      w(['worker', 12, 0.8, 0]),
      w(['runner', 14, 0.5, 1]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35, 0], ['runner', 12, 0.4, 1]),
      w(['soldier', 10, 0.8, 1], ['leaf', 10, 0.6, 0]),
      w(['runner', 26, 0.25], ['beetle', 6, 1.1]),
      w(['queen', 1, 2, 0], ['soldier', 12, 0.6], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'One Side Only', only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon'], sugar: 56, tough: 4.4, zone: 'left',
    path: [[0, 1], [14, 1], [14, 4], [1, 4], [1, 7], [15, 7]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35], ['leaf', 6, 0.8]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['runner', 26, 0.25], ['hopper', 10, 0.5]),
      w(['queen', 1, 2], ['soldier', 12, 0.6]),
    ],
  },
  {
    name: 'Night and Day', only: ['lollipop', 'fizzer', 'lantern'], theme: 'night', sugar: 56, tough: 3.7, night: true,
    path: [[0, 8], [3, 8], [3, 2], [7, 2], [7, 6], [11, 6], [11, 2], [15, 2]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['sneaky', 10, 0.6]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['sneaky', 20, 0.4]),
      w(['queen', 1, 2], ['soldier', 12, 0.6], ['runner', 12, 0.35]),
      w(['beetle', 8, 1], ['sneaky', 16, 0.4]),
    ],
  },
  {
    name: 'Sugar Rush', curvy: true, only: ['lollipop', 'caramel', 'fan', 'jawbreaker'], sugar: 56, tough: 4.5, carry: 1.5,
    path: [[0, 4], [3, 4], [3, 1], [12, 1], [12, 8], [3, 8], [3, 6], [15, 6]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35], ['tiny', 16, 0.2]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['runner', 26, 0.25], ['leaf', 8, 0.7]),
      w(['queen', 1, 2], ['soldier', 12, 0.6], ['hopper', 10, 0.5]),
    ],
  },
  {
    name: 'Switcheroo', only: ['fizzer', 'fan', 'caramel', 'spinner'], sugar: 56, tough: 2.8, swap: 4,
    path: [[0, 2], [6, 2], [6, 7], [10, 7], [10, 2], [15, 2]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['runner', 26, 0.25], ['leaf', 8, 0.7], ['unfinished', 10, 0.6]),
      w(['queen', 1, 2], ['soldier', 12, 0.6]),
    ],
  },
  {
    name: 'Rainy Night', only: ['lollipop', 'caramel', 'lantern'], theme: 'night', sugar: 58, tough: 1.7, night: true, rain: 7,
    paths: [
      [[0, 1], [6, 1], [6, 5], [15, 5]],
      [[0, 8], [11, 8], [11, 5], [15, 5]],
    ],
    waves: [
      w(['worker', 12, 0.8]),
      w(['sneaky', 12, 0.6]),
      w(['soldier', 8, 1], ['digger', 10, 0.6]),
      w(['worker', 24, 0.32], ['sneaky', 10, 0.5]),
      w(['beetle', 8, 1], ['runner', 14, 0.35]),
      w(['sneaky', 22, 0.4], ['leaf', 10, 0.6]),
      w(['queen', 1, 2, 0], ['beetle', 10, 0.8], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Crumb Trail', only: ['lollipop', 'fizzer', 'caramel', 'fan', 'licorice'], most: 7, sugar: 88, tough: 1.2, dig: 2,
    paths: [
      [[0, 2], [13, 2], [13, 5], [15, 5]],
      [[0, 8], [13, 8], [13, 5], [15, 5]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['worker', 12, 0.45]),
      w(['worker', 24, 0.3], ['leaf', 8, 0.7]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['digger', 16, 0.5], ['runner', 16, 0.3]),
      w(['queen', 1, 2, 0], ['soldier', 10, 0.6], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Tunnel Town', only: ['lollipop', 'fizzer', 'caramel', 'fan', 'licorice'], sugar: 90, tough: 0.5, dig: 2, smart: true,
    paths: [
      [[0, 1], [9, 1], [9, 4], [15, 4]],
      [[0, 4], [15, 4]],
      [[0, 8], [9, 8], [9, 4], [15, 4]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 18, 0.38]),
      w(['soldier', 10, 0.8], ['worker', 14, 0.4]),
      w(['worker', 28, 0.28]),
      w(['soldier', 14, 0.6], ['digger', 12, 0.45]),
      w(['runner', 30, 0.22]),
      w(['soldier', 18, 0.45], ['leaf', 12, 0.5]),
      w(['queen', 1, 2, 0], ['soldier', 10, 0.6], ['queen', 1, 2, 2]),
    ],
  },
  // ---- Puzzles. ----
  {
    name: 'Upgrade Only', sugar: 60, tough: 2.4, noBuild: true,
    prebuilt: [['lollipop', 4, 3], ['cannon', 9, 6], ['fizzer', 7, 3], ['caramel', 11, 3], ['fan', 2, 6], ['lollipop', 13, 6]],
    path: [[0, 4], [5, 4], [5, 7], [10, 7], [10, 4], [12, 4], [12, 7], [15, 7]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['queen', 1, 2], ['soldier', 8, 0.8]),
    ],
  },
  {
    name: 'Tiny Budget', only: ['lollipop', 'caramel', 'honey'], sugar: 22, tough: 3.9, rich: 2,
    path: [[0, 6], [4, 6], [4, 2], [9, 2], [9, 7], [13, 7], [13, 3], [15, 3]],
    waves: [
      w(['worker', 10, 0.9]),
      w(['worker', 14, 0.6]),
      w(['runner', 14, 0.5], ['worker', 8, 0.6]),
      w(['soldier', 8, 1], ['worker', 14, 0.45]),
      w(['runner', 22, 0.3], ['soldier', 6, 1]),
      w(['queen', 1, 2], ['soldier', 12, 0.6]),
    ],
  },
  {
    name: 'Only Lollipops', sugar: 56, tough: 4.5, only: ['lollipop'],
    path: [[0, 1], [5, 1], [5, 8], [10, 8], [10, 1], [15, 1]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35], ['leaf', 6, 0.8]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['queen', 1, 2], ['soldier', 10, 0.7]),
    ],
  },
  {
    name: 'No Lollipops', sugar: 60, tough: 4.5, only: ['fizzer', 'caramel', 'fan', 'spinner'],
    path: [[0, 5], [6, 5], [6, 2], [12, 2], [12, 8], [8, 8], [8, 5], [15, 5]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 6, 1.2], ['worker', 14, 0.4]),
      w(['tiny', 30, 0.15]),
      w(['soldier', 10, 0.8], ['runner', 16, 0.3]),
      w(['beetle', 8, 1], ['worker', 16, 0.35]),
    ],
  },
  {
    name: 'Lollipops and Fans', sugar: 90, tough: 2.5, only: ['lollipop', 'fan'],
    paths: [
      [[0, 2], [7, 2], [7, 5], [15, 5]],
      [[0, 8], [7, 8], [7, 5], [15, 5]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['tiny', 30, 0.15]),
      w(['soldier', 8, 1], ['worker', 14, 0.4]),
      w(['leaf', 12, 0.6], ['runner', 14, 0.35]),
      w(['queen', 1, 2, 0], ['tiny', 30, 0.12], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Two Hills, Two Baskets', only: ['lollipop', 'fizzer', 'fan', 'honey'], sugar: 100, tough: 1.4,
    paths: [
      [[0, 1], [10, 1], [10, 4], [15, 4]],
      [[15, 8], [5, 8], [5, 5], [0, 5]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['leaf', 10, 0.6]),
      w(['worker', 26, 0.3], ['digger', 10, 0.6]),
      w(['beetle', 6, 1.1], ['runner', 14, 0.35]),
      w(['sneaky', 18, 0.45], ['soldier', 10, 0.7]),
      w(['queen', 1, 2, 0], ['hopper', 16, 0.45], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Surprise Hills', only: ['lollipop', 'fizzer', 'jawbreaker'], sugar: 92, tough: 0.8, dig: 1,
    path: [[0, 4], [6, 4], [6, 1], [15, 1]],
    surprise: [
      { wave: 3, early: true, path: [[0, 9], [10, 9], [10, 6], [13, 6], [13, 1], [15, 1]] },
      { wave: 6, early: true, path: [[15, 9], [15, 7], [11, 7], [11, 3], [15, 3], [15, 1]] },
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['worker', 14, 0.45]),
      w(['leaf', 10, 0.6], ['runner', 16, 0.35]),
      w(['beetle', 6, 1.1], ['worker', 20, 0.3]),
      w(['digger', 16, 0.45], ['soldier', 10, 0.6]),
      w(['queen', 1, 2, 0], ['runner', 24, 0.25], ['queen', 1, 2, 1], ['queen', 1, 2, 2]),
    ],
  },
  {
    name: 'Four Ways', only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon', 'spinner'], most: 10, sugar: 94, tough: 1.3, smart: true,
    paths: [
      [[0, 0], [7, 0], [7, 4], [15, 4]],
      [[0, 3], [5, 3], [5, 4], [15, 4]],
      [[0, 6], [5, 6], [5, 4], [15, 4]],
      [[0, 9], [7, 9], [7, 4], [15, 4]],
    ],
    waves: [
      w(['worker', 16, 0.5]),
      w(['runner', 20, 0.35]),
      w(['soldier', 10, 0.8], ['leaf', 10, 0.6]),
      w(['worker', 30, 0.25], ['hopper', 10, 0.5]),
      w(['beetle', 8, 1], ['runner', 16, 0.3]),
      w(['sneaky', 20, 0.4], ['digger', 14, 0.45]),
      w(['queen', 1, 2, 0], ['queen', 1, 2, 1], ['queen', 1, 2, 2], ['queen', 1, 2, 3], ['soldier', 12, 0.5]),
    ],
  },
  // ---- The finale. ----
  {
    name: 'The Queens\' March', curvy: true, only: ['lollipop', 'caramel', 'cannon'], top: 2, sugar: 66, tough: 1.6,
    path: [[0, 1], [13, 1], [13, 4], [2, 4], [2, 7], [15, 7]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['queen', 1, 2], ['runner', 14, 0.4]),
      w(['soldier', 8, 1], ['queen', 2, 3]),
      w(['leaf', 12, 0.6], ['queen', 2, 2.5]),
      w(['beetle', 6, 1.1], ['queen', 3, 2.5]),
      w(['queen', 6, 2]),
    ],
  },
  {
    name: 'Night of the Fire Ants', curvy: true, only: ['lollipop', 'fan', 'fizzer', 'lantern'], theme: 'night', sugar: 84, tough: 1.3, night: true,
    path: [[0, 7], [4, 7], [4, 2], [9, 2], [9, 7], [13, 7], [13, 1], [15, 1]],
    waves: [
      w(['fire', 6, 1.4], ['worker', 10, 0.6]),
      w(['fire', 8, 1.1]),
      w(['soldier', 8, 1], ['fire', 8, 0.9]),
      w(['fire', 12, 0.8], ['sneaky', 10, 0.5]),
      w(['beetle', 6, 1.1], ['fire', 10, 0.8]),
      w(['fire', 18, 0.6]),
      w(['queen', 1, 2], ['fire', 16, 0.6], ['soldier', 8, 0.8]),
    ],
  },
  {
    name: 'Backwards Rush', only: ['lollipop', 'caramel', 'jawbreaker'], sugar: 62, tough: 2.2, swap: 3, carry: 1.4,
    paths: [
      [[0, 1], [5, 1], [5, 4], [10, 4], [10, 8], [15, 8]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['leaf', 8, 0.7]),
      w(['tiny', 30, 0.15], ['worker', 12, 0.4]),
      w(['beetle', 6, 1.1], ['runner', 14, 0.35]),
      w(['hopper', 16, 0.45], ['digger', 12, 0.5]),
      w(['queen', 1, 2], ['soldier', 12, 0.6], ['queen', 1, 2]),
    ],
  },
  {
    name: 'Everything Ants', only: ['lollipop', 'fizzer', 'cannon', 'spinner', 'licorice', 'lantern'], sugar: 66, tough: 1.9,
    paths: [
      [[0, 2], [6, 2], [6, 5], [15, 5]],
      [[0, 8], [10, 8], [10, 5], [15, 5]],
    ],
    waves: [
      w(['tiny', 24, 0.15], ['worker', 10, 0.5]),
      w(['flyer', 10, 0.7], ['leaf', 8, 0.7]),
      w(['fire', 6, 1.1], ['digger', 10, 0.6]),
      w(['jelly', 10, 0.8], ['sneaky', 10, 0.5], ['unfinished', 10, 0.6]),
      w(['beetle', 8, 1], ['hopper', 12, 0.45]),
      w(['flyer', 14, 0.4], ['tiny', 30, 0.12], ['fire', 8, 0.8]),
      w(['jelly', 12, 0.6], ['beetle', 8, 0.9], ['sneaky', 14, 0.4]),
      w(['queen', 1, 2, 0], ['flyer', 16, 0.35], ['queen', 1, 2, 1], ['leaf', 14, 0.45]),
    ],
  },
  {
    name: 'The Giant Ant', curvy: true, only: ['lollipop', 'caramel', 'fan', 'cannon'], sugar: 70, tough: 1.6,
    path: [[0, 5], [3, 5], [3, 1], [8, 1], [8, 8], [12, 8], [12, 3], [15, 3]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['soldier', 8, 1], ['runner', 14, 0.4]),
      w(['leaf', 12, 0.6], ['beetle', 4, 1.4]),
      w(['queen', 1, 2], ['soldier', 10, 0.7]),
      w(['beetle', 8, 1], ['sneaky', 14, 0.45]),
      w(['king', 1, 2], ['worker', 20, 0.4]),
    ],
  },
  {
    name: 'The Big Picnic', only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon', 'jawbreaker', 'licorice'], theme: 'blanket', sugar: 102, tough: 1.0, rain: 8, dig: 1,
    paths: [
      [[0, 1], [6, 1], [6, 4], [15, 4]],
      [[0, 8], [9, 8], [9, 4], [15, 4]],
    ],
    surprise: { wave: 5, early: true, path: [[15, 9], [12, 9], [12, 6], [14, 6], [14, 4], [15, 4]] },
    waves: [
      w(['worker', 16, 0.5], ['tiny', 20, 0.15]),
      w(['leaf', 10, 0.6], ['flyer', 10, 0.6]),
      w(['fire', 8, 1], ['digger', 12, 0.5]),
      w(['beetle', 8, 1], ['jelly', 10, 0.6]),
      w(['sneaky', 18, 0.4], ['hopper', 14, 0.4]),
      w(['queen', 1, 2, 0], ['flyer', 16, 0.35], ['queen', 1, 2, 1], ['beetle', 8, 0.8]),
      w(['king', 1, 2, 0], ['tiny', 40, 0.1], ['queen', 1, 2, 2], ['leaf', 14, 0.4]),
    ],
  },  // ---- Levels 51-75. Places and ants mixed up. ----
  {
    name: 'Snowy Sneaks', bendy: true, only: ['lollipop', 'caramel', 'lantern'], theme: 'snow', sugar: 60, tough: 3.2, speed: 1.2,
    path: [[0, 2], [11, 2], [11, 6], [4, 6], [4, 9], [15, 9]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['sneaky', 10, 0.8]),
      w(['soldier', 6, 1.2], ['sneaky', 10, 0.6]),
      w(['runner', 20, 0.35], ['sneaky', 8, 0.6]),
      w(['soldier', 10, 0.8], ['sneaky', 14, 0.45]),
      w(['sneaky', 24, 0.35]),
      w(['queen', 1, 2], ['sneaky', 18, 0.4], ['soldier', 8, 0.8]),
    ],
  },
  {
    name: 'Beetle Beach', bendy: true, only: ['lollipop', 'fizzer', 'cannon'], theme: 'sand', sugar: 62, tough: 4, speed: 0.8,
    path: [[0, 7], [3, 7], [3, 2], [8, 2], [8, 7], [12, 7], [12, 2], [15, 2]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['beetle', 3, 2], ['worker', 10, 0.6]),
      w(['runner', 14, 0.45], ['beetle', 5, 1.6]),
      w(['beetle', 8, 1.2], ['tiny', 20, 0.2]),
      w(['soldier', 8, 0.9], ['beetle', 8, 1.1]),
      w(['beetle', 12, 0.9], ['runner', 16, 0.3]),
      w(['queen', 1, 2], ['beetle', 14, 0.8]),
    ],
  },
  {
    name: 'Kitchen Flyers', only: ['lollipop', 'fizzer', 'spinner'], theme: 'kitchen', sugar: 60, tough: 3.2,
    path: [[0, 1], [13, 1], [13, 5], [2, 5], [2, 8], [15, 8]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['flyer', 6, 1.2], ['worker', 8, 0.6]),
      w(['runner', 14, 0.45], ['flyer', 8, 0.9]),
      w(['flyer', 12, 0.7]),
      w(['soldier', 8, 0.9], ['flyer', 12, 0.6]),
      w(['flyer', 18, 0.45], ['tiny', 24, 0.15]),
      w(['queen', 1, 2], ['flyer', 16, 0.45], ['soldier', 6, 0.9]),
    ],
  },
  {
    name: 'Jelly Belt', only: ['fizzer', 'caramel', 'spinner', 'jawbreaker'], most: 7, theme: 'belt', sugar: 60, tough: 0.8, out: 1.4, home: 0.7,
    path: [[0, 2], [12, 2], [12, 7], [15, 7]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['jelly', 6, 1.2], ['worker', 8, 0.6]),
      w(['runner', 14, 0.45], ['jelly', 8, 1]),
      w(['jelly', 12, 0.8]),
      w(['soldier', 8, 0.9], ['jelly', 10, 0.7]),
      w(['jelly', 16, 0.6], ['tiny', 20, 0.15]),
      w(['queen', 1, 2], ['jelly', 14, 0.6]),
    ],
  },
  {
    name: 'Under the Blanket', only: ['lollipop', 'caramel', 'licorice', 'honey'], theme: 'blanket', sugar: 62, tough: 2.8, dig: 1,
    path: [[0, 5], [4, 5], [4, 1], [10, 1], [10, 8], [15, 8]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['digger', 8, 1], ['worker', 8, 0.6]),
      w(['soldier', 6, 1.2], ['digger', 8, 0.8]),
      w(['digger', 16, 0.55]),
      w(['leaf', 10, 0.7], ['digger', 12, 0.6]),
      w(['digger', 22, 0.4], ['runner', 12, 0.35]),
      w(['queen', 1, 2], ['digger', 18, 0.45], ['soldier', 8, 0.8]),
    ],
  },
  // ---- Mixed-up rules. ----
  {
    name: 'Night Switch', only: ['lollipop', 'fizzer', 'caramel', 'lantern'], theme: 'night', sugar: 62, tough: 3.2, night: true, swap: 4,
    path: [[0, 1], [6, 1], [6, 8], [10, 8], [10, 1], [15, 1]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['sneaky', 10, 0.6]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['sneaky', 20, 0.4], ['leaf', 8, 0.7], ['unfinished', 10, 0.6]),
      w(['queen', 1, 2], ['soldier', 12, 0.6]),
    ],
  },
  {
    name: 'Right Side Only', only: ['lollipop', 'fizzer', 'caramel', 'fan', 'spinner'], sugar: 62, tough: 4, zone: 'right',
    path: [[0, 8], [14, 8], [14, 5], [1, 5], [1, 2], [15, 2]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['tiny', 20, 0.2]),
      w(['worker', 22, 0.35], ['hopper', 8, 0.7]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['leaf', 14, 0.5], ['hopper', 12, 0.5]),
      w(['queen', 1, 2], ['soldier', 12, 0.6]),
    ],
  },
  {
    name: 'Baskets at Night', only: ['lollipop', 'fizzer', 'lantern', 'honey'], theme: 'night', sugar: 64, tough: 2, night: true,
    paths: [
      [[0, 4], [5, 4], [5, 1], [15, 1]],
      [[0, 4], [5, 4], [5, 8], [15, 8]],
    ],
    waves: [
      w(['worker', 12, 0.8, 0]),
      w(['runner', 14, 0.5, 1]),
      w(['soldier', 6, 1.2], ['sneaky', 10, 0.6]),
      w(['worker', 22, 0.35, 1], ['runner', 12, 0.4, 0]),
      w(['soldier', 10, 0.8, 0], ['sneaky', 12, 0.5, 1]),
      w(['runner', 24, 0.28], ['beetle', 6, 1.1]),
      w(['queen', 1, 2, 0], ['sneaky', 14, 0.45], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Candy Shower', bendy: true, only: ['lollipop', 'caramel', 'fan', 'honey'], theme: 'rain', sugar: 34, tough: 2.4, rich: 2, carry: 1.4, rain: 6,
    path: [[0, 2], [4, 2], [4, 7], [8, 7], [8, 2], [12, 2], [12, 7], [15, 7]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 16, 0.45]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['tiny', 30, 0.15]),
      w(['soldier', 10, 0.8], ['runner', 16, 0.3]),
      w(['leaf', 12, 0.6], ['runner', 16, 0.3]),
      w(['queen', 1, 2], ['soldier', 12, 0.6]),
    ],
  },
  {
    name: 'Upgrade by Night', sugar: 70, tough: 4.2, noBuild: true, night: true, theme: 'night',
    prebuilt: [['lollipop', 3, 3], ['lantern', 6, 3], ['fizzer', 9, 3], ['cannon', 12, 6], ['lollipop', 7, 6], ['caramel', 2, 6]],
    path: [[0, 4], [4, 4], [4, 7], [8, 7], [8, 4], [11, 4], [11, 7], [15, 7]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['sneaky', 10, 0.6]),
      w(['worker', 22, 0.35]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['queen', 1, 2], ['sneaky', 12, 0.5]),
    ],
  },
  // ---- More puzzles. ----
  {
    name: 'Only Cannons', more: 1.4, only: ['cannon'], sugar: 70, tough: 4.4,
    path: [[0, 2], [7, 2], [7, 7], [15, 7]],
    waves: [
      w(['worker', 10, 1]),
      w(['soldier', 6, 1.3]),
      w(['beetle', 4, 1.8], ['worker', 8, 0.8]),
      w(['soldier', 10, 1]),
      w(['beetle', 8, 1.2], ['soldier', 6, 1.2]),
      w(['queen', 1, 2], ['beetle', 8, 1.1]),
    ],
  },
  {
    name: 'Only Fizzers', curvy: true, dig: 1, more: 1.7, only: ['fizzer'], sugar: 60, tough: 6,
    path: [[0, 8], [3, 8], [3, 2], [7, 2], [7, 8], [11, 8], [11, 2], [15, 2]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['tiny', 24, 0.2]),
      w(['runner', 18, 0.35]),
      w(['worker', 24, 0.3], ['tiny', 20, 0.15]),
      w(['soldier', 8, 0.9], ['runner', 16, 0.3]),
      w(['tiny', 50, 0.1]),
      w(['queen', 1, 2], ['worker', 20, 0.3]),
    ],
  },
  {
    name: 'Just Four Towers', dig: 1, more: 1.15, only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon'], most: 4, sugar: 70, tough: 4.8,
    path: [[0, 4], [5, 4], [5, 1], [10, 1], [10, 7], [5, 7], [5, 5], [15, 5]],
    waves: [
      w(['worker', 10, 0.9]),
      w(['runner', 12, 0.55]),
      w(['soldier', 5, 1.3], ['worker', 10, 0.6]),
      w(['worker', 18, 0.4]),
      w(['soldier', 8, 0.9], ['runner', 12, 0.4]),
      w(['leaf', 10, 0.6], ['runner', 12, 0.4]),
      w(['queen', 1, 2], ['soldier', 8, 0.8]),
    ],
  },
  {
    name: 'No Upgrades', more: 1.5, only: ['lollipop', 'fizzer', 'caramel', 'spinner', 'cannon'], top: 1, sugar: 70, tough: 2.9,
    paths: [
      [[0,  1],  [8,  1],  [8,  3],  [15,  3]],
      [[0,  9],  [8,  9],  [8,  7],  [15,  7]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['tiny', 20, 0.2]),
      w(['worker', 24, 0.3], ['leaf', 8, 0.7]),
      w(['beetle', 6, 1.1], ['runner', 14, 0.35]),
      w(['soldier', 12, 0.6], ['hopper', 12, 0.5]),
      w(['queen', 1, 2, 0], ['soldier', 10, 0.6], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Spin and Stick', hex: true, dig: 1, more: 1.8, only: ['caramel', 'spinner'], sugar: 60, tough: 2.7,
    path: [[0, 5], [3, 5], [3, 2], [6, 2], [6, 8], [9, 8], [9, 2], [12, 2], [12, 8], [15, 8]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['tiny', 30, 0.18]),
      w(['runner', 18, 0.35], ['worker', 10, 0.5]),
      w(['tiny', 40, 0.14]),
      w(['soldier', 8, 0.9], ['runner', 16, 0.3]),
      w(['hopper', 14, 0.5], ['tiny', 30, 0.12]),
      w(['queen', 1, 2], ['tiny', 40, 0.1]),
    ],
  },
  // ---- Weird ones. ----
  {
    name: 'Stormy Day', dig: 0, smart: false, more: 1.8, only: ['lollipop', 'fizzer', 'fan', 'honey'], theme: 'rain', sugar: 64, tough: 3.1, rain: 3.5, speed: 1.3,
    paths: [
      [[0, 1], [6, 1], [6, 5], [15, 5]],
      [[0, 9], [6, 9], [6, 5], [15, 5]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 18, 0.38]),
      w(['soldier', 8, 1], ['worker', 14, 0.4]),
      w(['tiny', 30, 0.15], ['runner', 12, 0.35]),
      w(['soldier', 12, 0.7], ['leaf', 10, 0.6]),
      w(['runner', 30, 0.22]),
      w(['queen', 1, 2, 0], ['soldier', 12, 0.6], ['queen', 1, 2, 1]),
    ],
  },
  {
    name: 'Zoomy Snow', bendy: true, dig: 1, more: 1.8, only: ['lollipop', 'caramel', 'fan', 'spinner'], theme: 'snow', sugar: 64, tough: 2.4, speed: 1.5,
    path: [[0, 1], [3, 1], [3, 8], [7, 8], [7, 1], [11, 1], [11, 8], [15, 8]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['tiny', 30, 0.18]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.4]),
      w(['hopper', 14, 0.5], ['runner', 16, 0.35]),
      w(['queen', 1, 2], ['soldier', 10, 0.7]),
    ],
  },
  // grip: beetles hold on, so fans can't keep them on the belt for ages.
  {
    name: 'The Long Belt', grip: true, more: 1.8, only: ['lollipop', 'fizzer', 'fan', 'jawbreaker'], most: 7, theme: 'belt', sugar: 64, tough: 5.5, out: 1.8, home: 0.6,
    path: [[0, 1], [14, 1], [14, 4], [1, 4], [1, 7], [15, 7]],
    waves: [
      w(['worker', 12, 0.8]),
      w(['runner', 14, 0.5]),
      w(['soldier', 6, 1.2], ['worker', 12, 0.5]),
      w(['worker', 22, 0.35], ['tiny', 16, 0.2]),
      w(['soldier', 10, 0.8], ['runner', 14, 0.35]),
      w(['beetle', 6, 1.1], ['runner', 20, 0.3]),
      w(['queen', 1, 2], ['soldier', 12, 0.6]),
    ],
  },
  {
    name: 'Five Anthills', smart: true, more: 1.7, only: ['lollipop', 'fizzer', 'caramel', 'cannon', 'spinner'], most: 10, sugar: 90, tough: 1.95,
    paths: [
      [[0, 1], [4, 1], [4, 5], [9, 5], [9, 1], [13, 1], [13, 8], [15, 8]],
      [[0, 3], [4, 3], [4, 5], [9, 5], [9, 1], [13, 1], [13, 8], [15, 8]],
      [[0, 5], [4, 5], [9, 5], [9, 1], [13, 1], [13, 8], [15, 8]],
      [[0, 7], [4, 7], [4, 5], [9, 5], [9, 1], [13, 1], [13, 8], [15, 8]],
      [[0, 9], [4, 9], [4, 5], [9, 5], [9, 1], [13, 1], [13, 8], [15, 8]],
    ],
    waves: [
      w(['worker', 15, 0.5]),
      w(['runner', 20, 0.35]),
      w(['soldier', 10, 0.8], ['tiny', 20, 0.2]),
      w(['worker', 30, 0.25], ['leaf', 10, 0.6]),
      w(['beetle', 8, 1], ['runner', 16, 0.3]),
      w(['hopper', 16, 0.45], ['digger', 12, 0.5]),
      w(['queen', 1, 2, 0], ['queen', 1, 2, 2], ['queen', 1, 2, 4], ['soldier', 12, 0.5]),
    ],
  },
  {
    name: 'Surprise Party', more: 1.2, only: ['lollipop', 'fizzer', 'caramel', 'jawbreaker'], sugar: 90, tough: 2.9,
    path: [[0, 5], [15, 5]],
    surprise: [
      { wave: 2, early: true, path: [[0, 1], [8, 1], [8, 5], [15, 5]] },
      { wave: 4, early: true, path: [[0, 9], [11, 9], [11, 5], [15, 5]] },
      { wave: 6, early: true, path: [[5, 0], [5, 3], [13, 3], [13, 5], [15, 5]] },
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['worker', 14, 0.45]),
      w(['leaf', 10, 0.6], ['runner', 16, 0.35]),
      w(['beetle', 6, 1.1], ['worker', 20, 0.3]),
      w(['hopper', 14, 0.45], ['soldier', 10, 0.6], ['unfinished', 12, 0.5]),
      w(['queen', 1, 2, 0], ['runner', 24, 0.25], ['queen', 1, 2, 2], ['queen', 1, 2, 3]),
    ],
  },
  // ---- The grand finale. ----
  {
    name: 'Queen Party', smart: true, more: 1.6, only: ['lollipop', 'fizzer', 'caramel', 'cannon', 'honey'], sugar: 80, tough: 1.1,
    paths: [
      [[0,  2],  [8,  2],  [8,  4],  [15,  4]],
      [[0,  8],  [12,  8],  [12,  9],  [15,  9]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['queen', 1, 2, 0], ['runner', 14, 0.4]),
      w(['soldier', 8, 1], ['queen', 1, 2, 1], ['queen', 1, 2, 0]),
      w(['leaf', 12, 0.6], ['queen', 2, 2.5]),
      w(['beetle', 6, 1.1], ['queen', 3, 2.5]),
      w(['queen', 4, 2, 0], ['queen', 4, 2, 1]),
    ],
  },
  {
    name: 'Fire Ant Kitchen', dig: 1, more: 1.8, only: ['lollipop', 'fizzer', 'fan', 'spinner', 'jawbreaker'], theme: 'kitchen', sugar: 80, tough: 2.05,
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [15, 2]],
    waves: [
      w(['fire', 6, 1.4], ['worker', 10, 0.6]),
      w(['fire', 8, 1.1], ['runner', 10, 0.5]),
      w(['soldier', 8, 1], ['fire', 8, 0.9]),
      w(['fire', 12, 0.8], ['tiny', 20, 0.15]),
      w(['beetle', 6, 1.1], ['fire', 10, 0.8]),
      w(['fire', 18, 0.6], ['flyer', 10, 0.6]),
      w(['queen', 1, 2], ['fire', 16, 0.6], ['soldier', 8, 0.8]),
    ],
  },
  {
    name: 'Two Giants', dig: 1, smart: true, more: 1.4, only: ['lollipop', 'caramel', 'fan', 'cannon', 'spinner'], sugar: 84, tough: 1.3,
    paths: [
      [[0, 1], [5, 1], [5, 4], [15, 4]],
      [[0, 8], [10, 8], [10, 4], [15, 4]],
    ],
    waves: [
      w(['worker', 14, 0.6]),
      w(['soldier', 8, 1], ['runner', 14, 0.4]),
      w(['leaf', 12, 0.6], ['beetle', 4, 1.4]),
      w(['queen', 1, 2, 0], ['soldier', 10, 0.7], ['queen', 1, 2, 1]),
      w(['beetle', 8, 1], ['hopper', 14, 0.45]),
      w(['king', 1, 2, 0], ['worker', 20, 0.4], ['king', 1, 2, 1]),
    ],
  },
  {
    name: 'Everything at Night', dig: 0, more: 1.4, only: ['lollipop', 'fizzer', 'cannon', 'spinner', 'licorice', 'lantern'], theme: 'night', sugar: 84, tough: 2, night: true,
    paths: [
      [[0,  1],  [7,  1],  [7,  3],  [15,  3]],
      [[0,  9],  [11,  9],  [11,  7],  [15,  7]],
    ],
    waves: [
      w(['tiny', 24, 0.15], ['worker', 10, 0.5]),
      w(['flyer', 10, 0.7], ['sneaky', 8, 0.7]),
      w(['fire', 6, 1.1], ['digger', 10, 0.6]),
      w(['jelly', 10, 0.8], ['sneaky', 10, 0.5], ['unfinished', 12, 0.5]),
      w(['beetle', 8, 1], ['hopper', 12, 0.45]),
      w(['flyer', 14, 0.4], ['tiny', 30, 0.12], ['fire', 8, 0.8]),
      w(['jelly', 12, 0.6], ['beetle', 8, 0.9], ['sneaky', 14, 0.4]),
      w(['queen', 1, 2, 0], ['flyer', 16, 0.35], ['queen', 1, 2, 1], ['leaf', 14, 0.45]),
    ],
  },
  {
    name: 'The Giant Party', more: 1.6, only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon', 'licorice', 'honey'], theme: 'blanket', sugar: 110, tough: 1.35, rain: 8, dig: 2,
    paths: [
      [[0, 2], [6, 2], [6, 5], [15, 5]],
      [[0, 8], [9, 8], [9, 5], [15, 5]],
    ],
    surprise: { wave: 5, early: true, path: [[15, 0], [12, 0], [12, 3], [14, 3], [14, 5], [15, 5]] },
    waves: [
      w(['worker', 16, 0.5], ['tiny', 20, 0.15]),
      w(['leaf', 10, 0.6], ['flyer', 10, 0.6]),
      w(['fire', 8, 1], ['digger', 12, 0.5]),
      w(['beetle', 8, 1], ['jelly', 10, 0.6]),
      w(['sneaky', 18, 0.4], ['hopper', 14, 0.4]),
      w(['queen', 1, 2, 0], ['flyer', 16, 0.35], ['queen', 1, 2, 1], ['beetle', 8, 0.8]),
      w(['king', 1, 2, 0], ['tiny', 40, 0.1], ['king', 1, 2, 1], ['queen', 1, 2, 2]),
    ],
  },  // ---- The King Ant: he can't be stopped, and he doesn't need to be. ----
  {
    name: 'The King Ant', curvy: true, dig: 1, more: 1.25, only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon', 'spinner'], sugar: 90, tough: 4.6,
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [15, 2]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['emperor', 1, 1], ['runner', 16, 0.4]),
      w(['soldier', 8, 1], ['leaf', 10, 0.6]),
      w(['worker', 24, 0.3], ['tiny', 20, 0.15]),
      w(['beetle', 6, 1.1], ['runner', 16, 0.35]),
      w(['hopper', 14, 0.45], ['unfinished', 12, 0.5]),
      w(['queen', 1, 2], ['soldier', 12, 0.6]),
    ],
  },
  // ---- Ant Raid: now you're the ants! Send insects, pick the path, dig tunnels. ----
  // raid: true. towers: [kind, col, row, level] already built. insects: what you can
  // send. crumbs: what the colony starts with (an ant's crumbs come back when it gets
  // home, or gets bonked home dizzy). goal: candies to bring home. tunnels: how many
  // you can dig. par: seconds for 3 stars.
  {
    name: 'Your Turn, Ants!', raid: true, insects: ['worker', 'runner'], crumbs: 12, goal: 5, tunnels: 0, par: 100, tough: 1, speed: 1.5, waves: [],
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [15, 2]],
    towers: [['lollipop', 3, 4, 1], ['caramel', 8, 5, 1], ['lollipop', 12, 4, 1]],
  },
  {
    name: 'Pick a Path', raid: true, insects: ['worker', 'runner', 'soldier'], crumbs: 14, goal: 6, tunnels: 0, par: 85, tough: 3, speed: 1.5, waves: [],
    paths: [
      [[0, 1], [5, 1], [5, 4], [15, 4]],
      [[0, 8], [10, 8], [10, 4], [15, 4]],
    ],
    towers: [['lollipop', 3, 2, 2], ['lollipop', 6, 2, 2], ['fizzer', 7, 3, 1], ['caramel', 4, 7, 1], ['lollipop', 13, 6, 1]],
  },
  {
    name: 'Dig Under', raid: true, insects: ['worker', 'soldier'], crumbs: 15, goal: 6, tunnels: 1, par: 135, tough: 3, speed: 1.5, waves: [],
    path: [[0, 2], [7, 2], [7, 7], [15, 7]],
    towers: [['lollipop', 6, 5, 2], ['fizzer', 8, 5, 2], ['lollipop', 8, 8, 2], ['spinner', 6, 8, 2]],
  },
  {
    name: 'Fire Ants Chew', raid: true, insects: ['worker', 'fire'], crumbs: 16, goal: 6, tunnels: 0, par: 120, tough: 3, speed: 1.5, waves: [],
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [15, 2]],
    towers: [['lollipop', 4, 3, 1], ['fizzer', 6, 5, 1], ['lollipop', 9, 6, 1], ['fizzer', 11, 3, 1], ['lollipop', 13, 3, 1]],
  },
  {
    name: 'Leafy Cover', raid: true, insects: ['worker', 'leaf'], crumbs: 16, goal: 6, tunnels: 1, par: 205, tough: 4, speed: 1.5, waves: [],
    paths: [
      [[0, 5], [4, 5], [4, 1], [12, 1], [12, 5], [15, 5]],
      [[0, 5], [4, 5], [4, 8], [12, 8], [12, 5], [15, 5]],
    ],
    towers: [['lollipop', 6, 2, 2], ['lollipop', 10, 2, 2], ['lollipop', 6, 7, 2], ['lollipop', 10, 7, 2], ['lollipop', 14, 4, 1]],
  },
  {
    name: 'Flying Visit', raid: true, insects: ['worker', 'flyer'], crumbs: 15, goal: 6, tunnels: 0, par: 180, tough: 3, speed: 1.5, waves: [],
    path: [[0, 1], [14, 1], [14, 4], [1, 4], [1, 7], [15, 7]],
    towers: [['caramel', 7, 2, 1], ['caramel', 7, 5, 1], ['spinner', 4, 2, 1], ['spinner', 10, 5, 1], ['lollipop', 8, 3, 1], ['lollipop', 12, 8, 1]],
  },
  {
    name: 'Beetle Bash', raid: true, insects: ['worker', 'beetle'], crumbs: 24, goal: 6, tunnels: 0, par: 90, tough: 4, speed: 1.8, waves: [],
    path: [[0, 7], [4, 7], [4, 2], [11, 2], [11, 7], [15, 7]],
    towers: [['lollipop', 3, 4, 1], ['lollipop', 6, 3, 1], ['lollipop', 9, 3, 1], ['lollipop', 12, 5, 1], ['lollipop', 5, 1, 1], ['lollipop', 10, 1, 1]],
  },
  {
    name: 'Which Way?', raid: true, insects: ['worker', 'runner', 'soldier', 'leaf'], crumbs: 18, goal: 8, tunnels: 1, par: 85, tough: 2, speed: 1.5, waves: [],
    paths: [
      [[0, 5], [3, 5], [3, 1], [13, 1], [13, 5], [15, 5]],
      [[0, 5], [15, 5]],
      [[0, 5], [3, 5], [3, 8], [13, 8], [13, 5], [15, 5]],
    ],
    towers: [['lollipop', 6, 4, 2], ['fizzer', 9, 6, 2], ['lollipop', 11, 4, 2], ['cannon', 8, 3, 1], ['caramel', 8, 2, 1], ['lollipop', 8, 7, 1]],
  },
  {
    name: 'Dig Dig Dig', raid: true, insects: ['worker', 'digger'], crumbs: 18, goal: 6, tunnels: 1, par: 295, tough: 4, speed: 1.5, waves: [],
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [15, 2]],
    towers: [['lollipop', 4, 4, 2], ['lollipop', 8, 5, 2], ['fizzer', 12, 4, 1], ['lollipop', 11, 6, 2], ['licorice', 7, 3, 1]],
  },
  {
    name: 'Night Raid', raid: true, insects: ['worker', 'sneaky'], crumbs: 18, goal: 6, tunnels: 1, par: 60, tough: 1, speed: 1.5, waves: [], theme: 'night', night: true,
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [15, 2]],
    towers: [['lollipop', 3, 4, 2], ['lollipop', 8, 5, 2], ['lollipop', 12, 4, 2], ['lollipop', 7, 3, 2], ['fizzer', 4, 1, 1], ['lantern', 8, 8, 1]],
  },
  {
    name: 'Jawbreaker Road', raid: true, insects: ['tiny', 'worker', 'soldier'], crumbs: 16, goal: 6, tunnels: 0, par: 85, tough: 1.5, speed: 1.5, waves: [],
    path: [[0, 4], [6, 4], [6, 1], [12, 1], [12, 6], [15, 6]],
    towers: [['jawbreaker', 3, 4, 1], ['jawbreaker', 6, 2, 1], ['jawbreaker', 9, 1, 1], ['jawbreaker', 12, 4, 1], ['lollipop', 8, 2, 1], ['fizzer', 10, 3, 1]],
  },
  {
    name: 'Burrow Town', raid: true, insects: ['worker', 'leaf', 'digger'], crumbs: 24, goal: 6, tunnels: 3, par: 115, tough: 3, speed: 2.2, waves: [],
    path: [[0, 1], [15, 1], [15, 4], [0, 4], [0, 8], [15, 8]],
    towers: [['lollipop', 4, 2, 1], ['lollipop', 11, 2, 1], ['fizzer', 8, 3, 2], ['lollipop', 4, 6, 1], ['lollipop', 11, 6, 1], ['cannon', 8, 6, 1]],
  },
  {
    name: 'Jelly Rush', raid: true, insects: ['worker', 'jelly'], crumbs: 18, goal: 8, tunnels: 1, par: 90, tough: 2, speed: 1.5, waves: [],
    paths: [
      [[0, 1], [5, 1], [5, 4], [15, 4]],
      [[0, 8], [10, 8], [10, 4], [15, 4]],
    ],
    towers: [['lollipop', 3, 2, 1], ['spinner', 6, 3, 1], ['lollipop', 8, 7, 1], ['fizzer', 12, 3, 1], ['lollipop', 12, 5, 1]],
  },
  {
    name: 'Sugar Fort', raid: true, insects: ['worker', 'soldier', 'fire', 'leaf', 'beetle', 'flyer'], crumbs: 22, goal: 8, tunnels: 2, par: 90, tough: 3, speed: 1.5, waves: [],
    paths: [
      [[0, 2], [7, 2], [7, 5], [15, 5]],
      [[0, 8], [7, 8], [7, 5], [15, 5]],
    ],
    towers: [['lollipop', 9, 4, 2], ['fizzer', 11, 6, 2], ['cannon', 13, 3, 1], ['caramel', 10, 6, 1], ['spinner', 5, 4, 1], ['lollipop', 4, 6, 2], ['licorice', 13, 6, 1], ['lollipop', 9, 6, 2]],
  },
  {
    name: 'The Great Raid', raid: true, insects: ['tiny', 'worker', 'runner', 'soldier', 'fire', 'leaf', 'digger', 'flyer', 'beetle', 'sneaky', 'jelly'], crumbs: 26, goal: 10, tunnels: 3, par: 40, tough: 2, speed: 1.5, waves: [],
    paths: [
      [[0, 5], [3, 5], [3, 1], [13, 1], [13, 5], [15, 5]],
      [[0, 5], [15, 5]],
      [[0, 5], [3, 5], [3, 8], [13, 8], [13, 5], [15, 5]],
    ],
    towers: [['lollipop', 6, 4, 2], ['cannon', 8, 3, 1], ['fizzer', 9, 6, 2], ['lollipop', 11, 4, 2], ['licorice', 10, 3, 1], ['lollipop', 8, 2, 1], ['spinner', 6, 0, 1], ['caramel', 8, 7, 1], ['fan', 6, 9, 1], ['lollipop', 14, 4, 1]],
  },
  // ---- The Underneath: tower defense on open ground, seen from the side a bit. ----
  // open: no path. tip: the wave after which a flat level tips up and turns into
  // open ground (tipOnly: the towers you can build from then on). things: tall
  // odd things standing about, [col, row] (they pop up at the tip).
  {
    name: 'The Tipping', theme: 'blanket', tip: 3, sugar: 60, tough: 3.8,
    only: ['lollipop', 'fizzer', 'caramel', 'cannon', 'spinner'], tipOnly: ['lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'wafer'],
    path: [[0, 2], [4, 2], [4, 7], [9, 7], [9, 2], [13, 2], [13, 7], [15, 7]],
    things: [[2, 5], [6, 4], [7, 1], [11, 5], [11, 8], [6, 9]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['runner', 12, 0.5], ['worker', 10, 0.5]),
      w(['soldier', 6, 1.1], ['tiny', 20, 0.18]),
      w(['worker', 20, 0.45]),
      w(['runner', 18, 0.35], ['soldier', 5, 1]),
      w(['tiny', 34, 0.14], ['leaf', 10, 0.6]),
      w(['beetle', 6, 1.1], ['worker', 26, 0.3]),
      w(['queen', 1, 2], ['runner', 20, 0.3], ['soldier', 10, 0.7]),
    ],
  },
  {
    name: 'No Path At All', theme: 'blanket', open: true, sugar: 84, tough: 2.5,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 4], [15, 4]],
    things: [[3, 1], [3, 7], [6, 3], [7, 8], [9, 1], [10, 6], [12, 3], [13, 8]],
    waves: [
      w(['worker', 12, 0.7]),
      w(['worker', 12, 0.5], ['runner', 6, 0.6]),
      w(['tiny', 28, 0.18]),
      w(['soldier', 9, 0.9], ['runner', 12, 0.4]),
      w(['hopper', 12, 0.6], ['worker', 14, 0.4]),
      w(['jelly', 12, 0.8], ['leaf', 10, 0.6]),
      w(['fire', 8, 0.9], ['beetle', 7, 1], ['tiny', 24, 0.15]),
      w(['hopper', 14, 0.45], ['soldier', 12, 0.6]),
      w(['queen', 1, 2], ['runner', 24, 0.25], ['queen', 1, 2], ['worker', 24, 0.3]),
    ],
  },
  // melt: a shower every so many seconds, lasting so long. puddles: tiles where ants are slow.
  {
    name: 'Melting Rain', theme: 'rain', open: true, look: 'rain', sugar: 105, tough: 1.9, melt: { every: 13, lasts: 6 },
    only: ['lollipop', 'umbrella', 'wafer', 'fizzer', 'cannon', 'spinner', 'caramel'],
    path: [[0, 7], [15, 2]],
    things: [[3, 4], [5, 8], [6, 1], [8, 5], [11, 2], [12, 6], [13, 9]],
    puddles: [[2, 6], [3, 6], [4, 5], [5, 5], [6, 4], [7, 6], [8, 3], [9, 3], [9, 4], [10, 7], [10, 8], [12, 4], [13, 3], [2, 9], [12, 1]],
    waves: [
      w(['worker', 14, 0.7]),
      w(['worker', 12, 0.5], ['runner', 8, 0.5]),
      w(['tiny', 30, 0.18], ['worker', 8, 0.6]),
      w(['soldier', 10, 0.9], ['runner', 12, 0.4]),
      w(['leaf', 12, 0.6], ['worker', 18, 0.35]),
      w(['hopper', 12, 0.5], ['jelly', 10, 0.7]),
      w(['beetle', 8, 1], ['tiny', 34, 0.14]),
      w(['queen', 1, 2], ['worker', 24, 0.3], ['soldier', 12, 0.6]),
    ],
  },
  // lane: where the giant snail slides up and down (nothing can be built on it).
  {
    name: 'Snail Town', theme: 'grass', open: true, look: 'snail', sugar: 80, tough: 2.2, lane: [[3, 6], [12, 6]],
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 4], [15, 5]],
    things: [[2, 1], [4, 3], [5, 8], [7, 2], [9, 8], [10, 3], [12, 1], [13, 8]],
    waves: [
      w(['snail', 1, 2], ['worker', 10, 0.7]),
      w(['worker', 14, 0.5], ['runner', 8, 0.5]),
      w(['snail', 2, 4], ['worker', 14, 0.5]),
      w(['tiny', 34, 0.16], ['soldier', 6, 0.9]),
      w(['snail', 3, 5], ['runner', 16, 0.4]),
      w(['leaf', 12, 0.6], ['hopper', 12, 0.5]),
      w(['snail', 4, 4], ['jelly', 10, 0.7], ['tiny', 24, 0.15]),
      w(['snail', 3, 3], ['queen', 1, 2], ['snail', 3, 3], ['runner', 24, 0.3]),
    ],
  },
  // floats: falling furniture, [kind, col, row, wide, deep]. winds: for each wave,
  // which way (- is left) and how hard; turn: it changes its mind partway.
  {
    name: 'The Long Fall', theme: 'night', open: true, fall: true, look: 'fall', sugar: 120, tough: 3.3, speed: 0.5,
    only: ['lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[8, 0], [8, 9]],
    things: [],
    floats: [['table', 1, 3, 2, 2], ['bed', 3, 6, 3, 2], ['rug', 5, 2, 2, 1], ['piano', 6, 4, 2, 2], ['sofa', 8, 2, 3, 1], ['table', 9, 4, 2, 2], ['rug', 7, 7, 3, 1], ['bed', 11, 6, 2, 3], ['table', 13, 3, 2, 2]],
    winds: [0, 1, -1, 2, -2, { turn: 2 }, 2, { turn: -2 }, { turn: 2 }],
    waves: [
      w(['worker', 12, 0.8]),
      w(['worker', 16, 0.6]),
      w(['runner', 14, 0.6], ['worker', 8, 0.6]),
      w(['tiny', 28, 0.25]),
      w(['soldier', 8, 1], ['worker', 12, 0.6]),
      w(['leaf', 12, 0.7], ['runner', 14, 0.45]),
      w(['jelly', 10, 0.8], ['tiny', 24, 0.2]),
      w(['beetle', 9, 1], ['worker', 24, 0.35]),
      w(['queen', 1, 2], ['soldier', 12, 0.7], ['runner', 20, 0.35]),
    ],
  },
  // grow, shrink: patches of tiles that make things big or small.
  {
    name: 'Big and Small', grip: true, theme: 'blanket', open: true, look: 'size', sugar: 95, tough: 3.6,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 4], [15, 4]],
    things: [[2, 1], [4, 7], [7, 1], [8, 8], [11, 2], [13, 7]],
    grow: [[5, 3], [6, 3], [5, 4], [6, 4], [5, 5], [6, 5], [11, 4], [12, 4], [11, 5], [12, 5]],
    shrink: [[2, 7], [2, 8], [3, 8], [8, 2], [9, 2], [8, 3], [9, 3], [8, 6], [9, 6], [9, 7]],
    waves: [
      w(['worker', 12, 0.7]),
      w(['worker', 12, 0.5], ['runner', 8, 0.5]),
      w(['tiny', 30, 0.18]),
      w(['soldier', 8, 0.9], ['worker', 12, 0.4]),
      w(['leaf', 12, 0.6], ['runner', 16, 0.35]),
      w(['jelly', 12, 0.7], ['hopper', 10, 0.5]),
      w(['beetle', 8, 1], ['tiny', 34, 0.14]),
      w(['queen', 1, 2], ['worker', 26, 0.3], ['soldier', 12, 0.6]),
    ],
  },
  // layers: each one's [left, top, right, bottom] tiles, one on top of the other.
  // stairs: tiles on a layer's edge that go down to the one below. The number at
  // the end of a group is the anthill it comes from.
  {
    name: 'The Pop-Up Cake', theme: 'grass', open: true, look: 'cake', finale: true, sugar: 140, tough: 3.6,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    paths: [[[0, 9], [7, 9], [7, 5]], [[15, 0], [7, 0], [7, 5]], [[0, 0], [7, 0], [7, 5]], [[15, 9], [7, 9], [7, 5]]],
    layers: [[2, 1, 13, 8], [4, 3, 11, 7], [6, 5, 9, 6]],
    stairs: [[2, 6], [13, 3], [4, 4], [11, 6], [6, 6], [9, 5]],
    things: [[3, 2], [12, 7], [5, 6], [10, 3]],
    waves: [
      w(['worker', 12, 0.7, 0]),
      w(['worker', 12, 0.5, 1], ['runner', 5, 0.6, 1]),
      w(['tiny', 16, 0.25, 0], ['tiny', 16, 0.25, 1]),
      w(['soldier', 8, 0.9, 2], ['worker', 14, 0.4, 2]),
      w(['hopper', 14, 0.5, 3], ['runner', 10, 0.4, 0]),
      w(['leaf', 10, 0.5, 2], ['jelly', 10, 0.7, 3]),
      w(['worker', 40, 0.25]),
      w(['snail', 2, 3, 0], ['beetle', 8, 0.9, 1]),
      w(['tiny', 50, 0.12], ['hopper', 12, 0.4]),
      w(['queen', 1, 3, 0], ['queen', 1, 3, 1], ['queen', 1, 3, 2], ['queen', 1, 3, 3], ['worker', 32, 0.25]),
    ],
  },
  // ---- The way to space. ----
  // rocket: it's on the anthill. puff: a test-fire every so many seconds.
  {
    name: 'The Sugar Rocket', theme: 'night', rocket: true, puff: 7, sugar: 100, tough: 4.7,
    only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon', 'spinner'],
    path: [[0, 8], [4, 8], [4, 2], [8, 2], [8, 7], [12, 7], [12, 3], [15, 3]],
    waves: [
      w(['worker', 16, 0.5]),
      w(['runner', 14, 0.4], ['worker', 10, 0.4]),
      w(['soldier', 8, 0.9], ['tiny', 20, 0.18]),
      w(['leaf', 14, 0.5], ['runner', 12, 0.35]),
      w(['jelly', 14, 0.6]),
      w(['beetle', 8, 0.9], ['worker', 20, 0.3]),
      w(['tiny', 50, 0.12]),
      w(['soldier', 14, 0.6], ['hopper', 14, 0.4]),
      w(['queen', 1, 2], ['runner', 26, 0.25]),
      w(['queen', 2, 5], ['beetle', 8, 0.7], ['worker', 30, 0.22]),
    ],
  },
  // floaty: the gravity goes off every so many seconds, for so long.
  {
    name: 'Lift-Off', theme: 'night', open: true, look: 'lift', lift: true, floaty: { every: 15, lasts: 6 }, sugar: 105, tough: 3,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 5], [15, 4]],
    things: [[3, 2], [4, 7], [7, 4], [9, 1], [9, 8], [12, 6]],
    waves: [
      w(['worker', 14, 0.6]),
      w(['worker', 14, 0.45], ['runner', 8, 0.5]),
      w(['tiny', 34, 0.17]),
      w(['soldier', 10, 0.8], ['runner', 12, 0.4]),
      w(['leaf', 14, 0.5], ['worker', 18, 0.35]),
      w(['snail', 2, 3], ['hopper', 14, 0.45]),
      w(['jelly', 14, 0.6], ['tiny', 30, 0.14]),
      w(['beetle', 10, 0.8], ['runner', 20, 0.3]),
      w(['soldier', 16, 0.5], ['tiny', 40, 0.12]),
      w(['queen', 1, 3], ['snail', 2, 3], ['queen', 1, 3], ['worker', 34, 0.22]),
    ],
  },
  // ---- Round worlds. size: how many tiles around and across; the edges join up. ----
  {
    name: 'Gumball Moon', theme: 'night', open: true, look: 'moon', globe: 'ball', size: [22, 7], sugar: 140, tough: 2.1, rich: 1.3,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    paths: [[[0, 3], [11, 3]], [[2, 6], [11, 6], [11, 3]], [[20, 0], [11, 0], [11, 3]]],
    things: [[2, 1], [3, 5], [7, 2], [8, 5], [14, 1], [15, 4], [19, 2], [20, 5]],
    waves: [
      w(['worker', 6, 1.3, 0]),
      w(['worker', 8, 1, 0]),
      w(['tiny', 14, 0.45, 0]),
      w(['soldier', 4, 1.4, 1], ['worker', 10, 0.6, 0]),
      w(['runner', 20, 0.35, 0]),
      w(['leaf', 12, 0.5, 2], ['worker', 16, 0.35, 0]),
      w(['snail', 2, 3, 0], ['hopper', 12, 0.5, 1]),
      w(['jelly', 14, 0.55, 0], ['tiny', 24, 0.15, 2]),
      w(['beetle', 8, 0.8, 0], ['runner', 14, 0.3, 1], ['runner', 14, 0.3, 2]),
      w(['queen', 1, 3, 0], ['soldier', 8, 0.6, 1], ['soldier', 8, 0.6, 2], ['worker', 26, 0.25, 0]),
    ],
  },
  {
    name: 'The Donut', theme: 'night', open: true, look: 'donut', globe: 'donut', size: [22, 8], sugar: 130, tough: 1.8, rich: 1.3,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    paths: [[[0, 1], [11, 1], [11, 2]], [[0, 5], [11, 5], [11, 2]]],
    things: [[3, 0], [4, 3], [7, 1], [8, 5], [14, 0], [15, 3], [18, 1], [19, 6], [11, 6], [5, 7]],
    waves: [
      w(['worker', 8, 1.1, 0]),
      w(['worker', 12, 0.7, 0]),
      w(['runner', 14, 0.6, 1]),
      w(['tiny', 24, 0.2, 0], ['tiny', 14, 0.2, 1]),
      w(['soldier', 10, 0.7, 0], ['worker', 14, 0.4, 1]),
      w(['snail', 2, 3, 0], ['leaf', 12, 0.5, 1]),
      w(['hopper', 16, 0.45, 0], ['runner', 12, 0.35, 1]),
      w(['jelly', 14, 0.55, 1], ['worker', 20, 0.3, 0]),
      w(['beetle', 9, 0.75, 0], ['tiny', 34, 0.14, 1]),
      w(['queen', 1, 3, 0], ['queen', 1, 3, 1], ['worker', 20, 0.3, 0], ['runner', 18, 0.3, 1]),
    ],
  },
  // rings: towers ride them (orbit.js). ways: each anthill's way in, [lane, from, to] in degrees.
  {
    name: 'Candy Rings', theme: 'night', rings: true, size: [10, 10], sugar: 100, tough: 5.5, speed: 1.4,
    only: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon', 'spinner'],
    path: [[0, 0], [9, 0]],
    ways: [[[2, -150, 30], [1, 30, -170], [0, -170, -270]], [[2, -30, -210], [1, -210, -10], [0, -10, 90]]],
    waves: [
      w(['worker', 10, 0.8, 0]),
      w(['worker', 16, 0.5, 0]),
      w(['runner', 14, 0.5, 1]),
      w(['tiny', 24, 0.25, 0], ['worker', 10, 0.5, 1]),
      w(['soldier', 8, 0.8, 0], ['runner', 12, 0.4, 1]),
      w(['leaf', 14, 0.5, 1], ['worker', 14, 0.4, 0]),
      w(['jelly', 14, 0.55, 0], ['snail', 2, 3, 1]),
      w(['beetle', 8, 0.8, 1], ['tiny', 34, 0.15, 0]),
      w(['soldier', 12, 0.6, 0], ['runner', 24, 0.3, 1]),
      w(['queen', 1, 3, 0], ['queen', 1, 3, 1], ['worker', 34, 0.22]),
    ],
  },
  // isles: bits of ground [left, top, right, bottom], with only space between.
  // holes: swirls that join two tiles. The first one's far end hops along
  // hops after every wave; you can move the near end of the second.
  {
    name: 'Wormholes', theme: 'night', open: true, look: 'worm', sugar: 130, tough: 1.4,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 5], [15, 5]],
    isles: [[0, 3, 2, 6], [4, 0, 11, 9], [13, 3, 15, 6]],
    holes: [[[2, 4], [5, 1]], [[10, 5], [13, 4]]],
    hops: [[5, 1], [10, 8], [5, 8], [10, 1]],
    things: [[7, 3], [8, 6], [6, 5], [9, 3]],
    waves: [
      w(['worker', 8, 1.1]),
      w(['worker', 12, 0.7]),
      w(['tiny', 22, 0.3]),
      w(['soldier', 8, 0.9], ['worker', 10, 0.5]),
      w(['runner', 24, 0.3]),
      w(['leaf', 14, 0.5], ['hopper', 12, 0.5]),
      w(['snail', 3, 3], ['tiny', 30, 0.15]),
      w(['jelly', 16, 0.5], ['worker', 20, 0.3]),
      w(['beetle', 10, 0.8], ['runner', 20, 0.3]),
      w(['queen', 1, 3], ['soldier', 12, 0.5], ['queen', 1, 3], ['worker', 34, 0.22]),
    ],
  },
  // craters: with hardly any gravity, ants leap from one to the next (up to
  // LEAP tiles). A tower on a crater plugs it.
  {
    name: 'Moon Hop', theme: 'night', open: true, look: 'hop', sugar: 120, tough: 3.3,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 5], [15, 5]],
    craters: [[2, 3], [2, 7], [4, 5], [4, 1], [5, 8], [7, 1], [7, 4], [8, 7], [10, 2], [10, 5], [11, 8], [12, 4], [13, 6]],
    things: [[6, 6], [9, 0], [1, 0], [14, 9], [13, 1]],
    waves: [
      w(['worker', 8, 1.1]),
      w(['worker', 14, 0.6]),
      w(['runner', 14, 0.5]),
      w(['soldier', 8, 0.9], ['worker', 12, 0.4]),
      w(['tiny', 36, 0.2]),
      w(['leaf', 14, 0.5], ['runner', 12, 0.4]),
      w(['snail', 3, 3], ['worker', 20, 0.35]),
      w(['jelly', 16, 0.5], ['tiny', 20, 0.18]),
      w(['beetle', 10, 0.8], ['runner', 20, 0.3]),
      w(['queen', 1, 3], ['soldier', 14, 0.5], ['queen', 1, 3], ['worker', 34, 0.25]),
    ],
  },
  // gulp: the black hole in the middle swallows ants that come close, and
  // burps them out at one of these spots (tap it to make it burp now).
  {
    name: 'Hungry Black Hole', theme: 'night', open: true, look: 'gulp', sugar: 120, tough: 3.6,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 5], [15, 5]],
    gulp: [[2, 4], [5, 8], [12, 7], [10, 1]],
    things: [[4, 2], [11, 3], [5, 6], [9, 8], [13, 2]],
    waves: [
      w(['worker', 8, 1.1]),
      w(['worker', 14, 0.6]),
      w(['tiny', 28, 0.25]),
      w(['soldier', 8, 0.9], ['runner', 10, 0.5]),
      w(['runner', 24, 0.35]),
      w(['leaf', 14, 0.5], ['hopper', 12, 0.5]),
      w(['snail', 3, 3], ['tiny', 30, 0.16]),
      w(['jelly', 16, 0.5], ['worker', 20, 0.3]),
      w(['beetle', 10, 0.8], ['runner', 20, 0.3]),
      w(['queen', 1, 3], ['soldier', 14, 0.5], ['queen', 1, 3], ['worker', 34, 0.22]),
    ],
  },
  // waltz: small black holes (their middles, in tiles) that hang over the
  // board, pull each other slowly together, and merge into one great big one.
  {
    name: 'Black Hole Waltz', theme: 'night', open: true, look: 'waltz', sugar: 130, tough: 3,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 5], [15, 5]],
    waltz: [[4, 3], [8, 7.5], [12, 3]],
    gulp: [[1, 8], [6, 1], [14, 8], [10, 9], [1, 1]],
    things: [[6, 5], [9, 1], [3, 7], [12, 6]],
    waves: [
      w(['worker', 8, 1.1]),
      w(['worker', 14, 0.6]),
      w(['tiny', 28, 0.25]),
      w(['soldier', 8, 0.9], ['runner', 10, 0.5]),
      w(['leaf', 12, 0.5], ['worker', 14, 0.4]),
      w(['runner', 26, 0.35]),
      w(['snail', 3, 3], ['tiny', 30, 0.16]),
      w(['jelly', 16, 0.5], ['worker', 20, 0.3]),
      w(['beetle', 10, 0.8], ['runner', 20, 0.3]),
      w(['queen', 1, 3], ['soldier', 14, 0.5], ['queen', 1, 3], ['worker', 34, 0.22]),
    ],
  },
  // The bigger boards (22 x 14). river: tiles ([c0, r0, c1, r1] boxes) the ants
  // can't cross but by the bridge; ford: a shallow spot they find after so many
  // waves; planks: where builders lay crackers, working from site; wash: where
  // ants tipped off the bridge climb out. wits: they remember where they got
  // popped, and send a scout when there's a better way. horde: the waves that are one.
  {
    name: 'The River', theme: 'grass', open: true, look: 'river', size: [22, 14], sugar: 200, tough: 1.15, speed: 1.3, wits: true, nest: 6,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 7], [21, 7]],
    river: {
      tiles: [[11, 0, 12, 4], [10, 5, 12, 5], [10, 6, 11, 8], [9, 9, 11, 9], [9, 10, 10, 13]],
      bridge: [[11, 3], [12, 3]],
      ford: { tiles: [[9, 11], [10, 11]], after: 3 },
      planks: { tiles: [[10, 7], [11, 7]], site: [9, 7] },
      wash: [7, 12],
    },
    things: [[3, 3], [5, 10], [7, 5], [8, 1], [14, 6], [15, 11], [17, 3], [18, 9], [2, 12], [19, 1]],
    waves: [
      w(['worker', 8, 1.1]),
      w(['worker', 12, 0.6], ['runner', 4, 0.7]),
      w(['runner', 14, 0.5]),
      w(['worker', 16, 0.6]),
      w(['builder', 2, 1.5], ['worker', 16, 0.5]),
      w(['tiny', 34, 0.2], ['builder', 2, 1.5]),
      w(['builder', 2, 1.5], ['leaf', 12, 0.6], ['runner', 10, 0.4]),
      w(['jelly', 14, 0.6], ['worker', 16, 0.35]),
      w(['beetle', 9, 0.9], ['runner', 20, 0.3]),
      w(['queen', 1, 3], ['soldier', 12, 0.6], ['worker', 30, 0.28]),
    ],
  },
  {
    name: 'Clever Clogs', theme: 'grass', open: true, look: 'clever', size: [22, 14], sugar: 165, tough: 1.25, speed: 1.3, wits: true, nest: 6,
    only: ['wafer', 'gate', 'cookie', 'sign', 'lollipop', 'fizzer', 'cannon', 'spinner'],
    path: [[0, 7], [21, 7]],
    things: [[5, 4], [6, 4], [7, 4], [8, 4], [5, 10], [6, 10], [7, 10], [8, 10], [11, 6], [11, 7], [11, 8], [14, 3], [15, 3], [16, 3], [14, 11], [15, 11], [16, 11], [3, 1], [18, 7], [10, 12], [12, 1]],
    waves: [
      w(['worker', 10, 1]),
      w(['worker', 16, 0.6]),
      w(['runner', 16, 0.45]),
      w(['soldier', 8, 0.9], ['worker', 12, 0.4]),
      w(['tiny', 36, 0.2]),
      w(['leaf', 14, 0.55], ['runner', 12, 0.4]),
      w(['fire', 8, 0.9], ['worker', 20, 0.35]),
      w(['jelly', 14, 0.6], ['tiny', 20, 0.2]),
      w(['beetle', 10, 0.9], ['runner', 20, 0.3]),
      w(['queen', 1, 3], ['soldier', 14, 0.55], ['worker', 30, 0.28]),
    ],
  },
  {
    name: 'The Siege', theme: 'grass', open: true, look: 'siege', size: [22, 14], sugar: 140, tough: 1, speed: 1.3, wits: true, nest: 6,
    only: ['wafer', 'gate', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    path: [[0, 7], [20, 7]],
    prebuilt: [['wafer', 17, 4], ['wafer', 18, 4], ['wafer', 19, 4], ['wafer', 20, 4], ['wafer', 21, 4], ['wafer', 17, 5], ['wafer', 17, 6], ['gate', 17, 7], ['wafer', 17, 8], ['wafer', 17, 9],
      ['wafer', 17, 10], ['wafer', 18, 10], ['wafer', 19, 10], ['wafer', 20, 10], ['wafer', 21, 10]],
    things: [[4, 3], [4, 11], [8, 6], [8, 9], [12, 2], [12, 12], [13, 7], [10, 4]],
    waves: [
      w(['worker', 10, 1]),
      w(['worker', 12, 0.6], ['ladder', 4, 0.8]),
      w(['ram', 1, 2], ['worker', 14, 0.5]),
      w(['ladder', 14, 0.5], ['runner', 10, 0.4]),
      w(['catapult', 1, 3], ['soldier', 8, 0.9]),
      w(['tiny', 30, 0.2], ['ram', 2, 3]),
      w(['catapult', 2, 4], ['leaf', 14, 0.5]),
      w(['ram', 2, 3], ['ladder', 18, 0.4]),
      w(['catapult', 2, 3], ['beetle', 8, 0.9], ['runner', 16, 0.3]),
      w(['catapult', 2, 3], ['ram', 3, 3], ['ladder', 14, 0.4], ['queen', 1, 3], ['worker', 26, 0.3]),
    ],
  },
  {
    // One giant anthill with three doors. The last wave never ends: more and more
    // ants, until every candy is gone (endless: hold out this long, in seconds,
    // for 2 and 3 stars). That's the end of the story here: nobody loses.
    name: 'The Horde', theme: 'grass', open: true, look: 'horde', size: [22, 14], sugar: 180, tough: 1.15, speed: 1.3, wits: true, nest: 4.6, horde: [3, 6, 10], endless: [90, 140],
    only: ['wafer', 'gate', 'sign', 'lollipop', 'fizzer', 'cannon', 'spinner', 'fan'],
    paths: [[[3, 3], [21, 7]], [[4, 7], [21, 7]], [[3, 11], [21, 7]]],
    mound: { at: [0.9, 7], wide: 3.1, deep: 5.2 },
    river: {
      tiles: [[9, 0, 10, 4], [9, 5, 11, 5], [10, 6, 11, 8], [9, 9, 11, 9], [9, 10, 10, 13]],
      bridge: [[10, 7], [11, 7]],
      ford: { tiles: [[9, 1], [10, 1]], after: 4 },
      planks: { tiles: [[9, 12], [10, 12]], site: [8, 12] },
      wash: [7, 5],
    },
    things: [[13, 3], [14, 11], [16, 6], [17, 9], [19, 2], [19, 12], [13, 9]],
    waves: [
      w(['worker', 14, 0.7]),
      w(['runner', 14, 0.45], ['worker', 10, 0.5]),
      w(['tiny', 50, 0.12], ['worker', 24, 0.25]),
      w(['ram', 1, 2], ['soldier', 10, 0.7]),
      w(['builder', 2, 1.5], ['leaf', 14, 0.5], ['ladder', 8, 0.5]),
      w(['tiny', 60, 0.1], ['runner', 24, 0.2], ['worker', 20, 0.2]),
      w(['catapult', 2, 4], ['builder', 2, 1.5], ['jelly', 14, 0.5]),
      w(['beetle', 10, 0.8], ['ram', 2, 3], ['ladder', 12, 0.4]),
      w(['catapult', 2, 3], ['soldier', 16, 0.5], ['runner', 20, 0.25]),
      [], // (ENDLESS makes this one up as it goes)
    ],
  },
  // ---- More hordes (after Into the Anthill on the page: see NEST_AT). ----
  // pour: which ants the never-ending wave has, from when, and how many at a time.
  // slowly: how much more slowly it all builds up. hold: it does end, after this
  // many seconds, and the candy that's left is saved. piles: how much candy each
  // basket has.
  {
    // One wave, right from the start, that never stops. Someone new turns up every few seconds.
    name: 'Endless Horde', theme: 'grass', open: true, look: 'endless', size: [22, 14], sugar: 260, tough: 1, speed: 1.3, wits: true, nest: 4.6, horde: [1], endless: [120, 200], slowly: 1.5,
    only: ['wafer', 'gate', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    paths: [[[3, 3], [21, 7]], [[4, 7], [21, 7]], [[3, 11], [21, 7]]],
    mound: { at: [0.9, 7], wide: 3.1, deep: 5.2 },
    things: [[9, 3], [9, 4], [9, 10], [9, 11], [12, 6], [12, 8], [15, 2], [15, 12], [17, 5], [17, 9], [19, 1], [19, 13]],
    pour: [['worker', 0, 4], ['runner', 8, 4], ['tiny', 16, 8], ['balloon', 25, 4], ['coat', 35, 2], ['leaf', 45, 4], ['band', 55, 2], ['jelly', 65, 3], ['snowball', 75, 2], ['soldier', 85, 3],
      ['ladder', 95, 4], ['flyer', 105, 4], ['hopper', 115, 4], ['fire', 125, 3], ['beetle', 135, 3], ['ram', 145, 1], ['digger', 155, 4], ['sneaky', 165, 4], ['snail', 178, 2], ['catapult', 190, 1], ['queen', 205, 1], ['king', 225, 1]],
    waves: [[]],
  },
  {
    name: 'Night Horde', theme: 'night', open: true, look: 'nighthorde', size: [22, 14], sugar: 190, tough: 1, speed: 1.25, wits: true, nest: 4.6, horde: [3, 5, 7], hold: 120, slowly: 1.1, night: 'all',
    only: ['wafer', 'lantern', 'lollipop', 'fizzer', 'cannon', 'spinner', 'licorice', 'fan'],
    paths: [[[3, 3], [21, 7]], [[4, 7], [21, 7]], [[3, 11], [21, 7]]],
    mound: { at: [0.9, 7], wide: 3.1, deep: 5.2 },
    things: [[8, 6], [8, 8], [10, 2], [10, 12], [12, 5], [12, 9], [15, 7], [17, 3], [17, 11], [19, 6], [19, 8]],
    pour: [['worker', 0, 5], ['sneaky', 5, 4], ['tiny', 12, 9], ['balloon', 22, 5], ['band', 34, 2], ['digger', 46, 4], ['coat', 58, 3], ['snowball', 70, 2], ['soldier', 82, 3], ['queen', 98, 1]],
    waves: [
      w(['worker', 14, 0.7]),
      w(['sneaky', 10, 0.6], ['worker', 10, 0.4]),
      w(['tiny', 46, 0.13], ['sneaky', 10, 0.4]),
      w(['balloon', 10, 0.7], ['worker', 14, 0.35]),
      w(['band', 2, 1.5], ['worker', 34, 0.18], ['runner', 16, 0.2]),
      w(['snowball', 3, 2], ['tiny', 30, 0.14], ['soldier', 8, 0.7]),
      [],
    ],
  },
  {
    // An anthill at each end, and the candy right in the middle.
    name: 'Double Trouble', theme: 'grass', open: true, look: 'double', size: [27, 14], sugar: 240, slowly: 1.2, tough: 1, speed: 1.2, wits: true, nest: 3.9, horde: [4, 6, 8], hold: 120,
    only: ['wafer', 'gate', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    paths: [[[3, 4], [13, 7]], [[3, 10], [13, 7]], [[23, 4], [13, 7]], [[23, 10], [13, 7]]],
    mound: [{ at: [0.9, 7], wide: 2.9, deep: 4.6 }, { at: [25.1, 7], wide: 2.9, deep: 4.6 }],
    things: [[8, 7], [18, 7], [10, 3], [16, 3], [10, 11], [16, 11], [13, 1], [13, 13]],
    pour: [['worker', 0, 5], ['runner', 5, 4], ['coat', 12, 2], ['tiny', 20, 9], ['snowball', 32, 2], ['band', 44, 2], ['leaf', 54, 4], ['balloon', 64, 5], ['jelly', 74, 3], ['beetle', 86, 3], ['queen', 100, 1]],
    waves: [
      w(['worker', 6, 1, 0], ['worker', 6, 1, 2]),
      w(['worker', 9, 0.7, 3], ['worker', 9, 0.7, 1]),
      w(['coat', 4, 1.4, 1], ['runner', 10, 0.5, 3]),
      w(['tiny', 26, 0.15, 0], ['tiny', 26, 0.15, 3]),
      w(['snowball', 2, 2, 1], ['worker', 20, 0.25, 1], ['leaf', 10, 0.5, 2]),
      w(['band', 1, 1, 0], ['worker', 18, 0.2, 0], ['band', 1, 1, 2], ['worker', 18, 0.2, 2]),
      w(['balloon', 12, 0.5, 3], ['soldier', 10, 0.6, 0]),
      [],
    ],
  },
  {
    // All the way round the moon: they come from three little hills.
    name: 'Moon Horde', theme: 'night', open: true, look: 'moonhorde', globe: 'ball', size: [26, 9], sugar: 220, tough: 1, speed: 1.1, rich: 1.1, horde: [4, 6, 8], hold: 120, slowly: 1.2,
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    paths: [[[0, 4], [13, 4]], [[3, 8], [13, 8], [13, 4]], [[23, 0], [13, 0], [13, 4]]],
    things: [[3, 3], [4, 6], [8, 2], [8, 6], [10, 4], [16, 4], [18, 2], [18, 6], [22, 5], [23, 3]],
    pour: [['worker', 0, 5], ['balloon', 5, 5], ['tiny', 14, 9], ['hopper', 24, 4], ['snowball', 36, 2], ['band', 48, 2], ['jelly', 58, 3], ['coat', 68, 3], ['snail', 80, 1], ['queen', 100, 1]],
    waves: [
      w(['worker', 10, 0.8, 0]),
      w(['balloon', 8, 0.8, 0], ['worker', 8, 0.5, 0]),
      w(['hopper', 10, 0.6, 1], ['worker', 10, 0.4, 0]),
      w(['tiny', 50, 0.12, 0]),
      w(['snowball', 3, 2, 2], ['worker', 20, 0.3, 2]),
      w(['band', 2, 1.5, 0], ['runner', 30, 0.2, 0]),
      w(['coat', 6, 1, 1], ['balloon', 12, 0.4, 2]),
      [],
    ],
  },
  {
    // Three anthills and four baskets. When a basket's empty, they go on to the next.
    name: 'Ants Everywhere!', theme: 'grass', open: true, look: 'everywhere', size: [24, 15], sugar: 380, tough: 0.9, speed: 1.15, nest: 3.2, horde: [4, 6, 8], hold: 120, slowly: 1.15, piles: [3, 3, 2, 2],
    only: ['wafer', 'lollipop', 'fizzer', 'caramel', 'cannon', 'spinner', 'fan'],
    paths: [[[1, 7], [10, 3]], [[1, 7], [10, 11]], [[23, 1], [16, 7]], [[23, 13], [12, 7]]],
    things: [[5, 7], [7, 5], [7, 9], [14, 4], [14, 10], [12, 1], [12, 13], [19, 7], [20, 5], [20, 9], [4, 1], [4, 13]],
    pour: [['worker', 0, 5], ['runner', 5, 4], ['tiny', 12, 9], ['balloon', 22, 4], ['coat', 32, 3], ['band', 44, 2], ['snowball', 56, 2], ['leaf', 66, 4], ['jelly', 76, 3], ['soldier', 86, 3], ['queen', 100, 1]],
    waves: [
      w(['worker', 10, 0.8, 0]),
      w(['worker', 12, 0.6, 1]),
      w(['runner', 14, 0.5, 2]),
      w(['tiny', 18, 0.2, 0], ['tiny', 18, 0.2, 1], ['tiny', 18, 0.2, 2]),
      w(['coat', 4, 1.2, 0], ['balloon', 8, 0.6, 1], ['worker', 10, 0.4, 2]),
      w(['band', 1, 1, 1], ['worker', 24, 0.2, 1], ['band', 1, 1, 2], ['worker', 24, 0.2, 2]),
      w(['snowball', 3, 1.5, 0], ['worker', 16, 0.3, 0], ['leaf', 10, 0.5, 1], ['jelly', 8, 0.6, 2]),
      [],
    ],
  },
  ...ARC1,
  ...ARC2,
  ...ARC3,
  ...ARC4,
  ...ARC5,
  ...ARC6,
  ...ARC7,
  ...ARC8,
  ...ARC9,
  ...ARC10,
  ...EXTRAS,
  ...EMPIRE,
]);

/**
 * On the page (and on the farm) the sneaking levels (nest.js) have places of
 * their own: Into the Anthill sits right after The Horde, and the ones under it
 * after the newer hordes. So a page number isn't always a place in LEVELS:
 * levelOf turns one into the other (-1: it's a sneaking level, and nestOf says
 * which map).
 */
const STORY_NESTS = [111, 117, 118, 119, 120, 121, 133, 134, 135, 136, 148, 149, 150, 151, 163, 164, 165, 166, 167, 179, 180, 181, 182, 194, 195, 196, 208, 209, 210, 211, 212, 224, 225, 226, 227, 239, 240, 241, 242, 254, 255, 256, 257, 258, 270, 271, 272, 273]; // (133 on: The Wax Tax's. 148 on: The Midnight Tailors'. 163 on: The Saltwater Postal Service's. 179 on: The Toybox Coup's. 194 on: The Sugar-Microbe Bazaar's. 208 on: The Unfinished Margins'. 224 on: The Backwards Harvest's. 239 on: The Cloud-Whale Observatory's. 254 on: The Grand Orchestra's)
export const NESTS = [...STORY_NESTS, ...SPOTS.flatMap((q, k) => (q.den == null ? [] : [EMPIRE_AT + k])), ...SHOWS.map((_, k) => LEVELS.length + STORY_NESTS.length + SPOTS.filter((q) => q.den != null).length + k)]; // (and the ones in The Deep Down: empire.js. And the places after 1,000, at the very end, so nobody's stars move: showmaps.js)
export const NEST_AT = NESTS[0];
/** Where the Dragon Castles (castlemaps.js) start: 28 more pages, right at the very end, where the farmer runs and jumps. */
export const CASTLE_AT = LEVELS.length + NESTS.length;
export const PAGES = CASTLE_AT + CASTLE_LEVELS;
/** Which castle level a page is (-1: it isn't one). */
export const castleOf = (page) => (page >= CASTLE_AT && page < PAGES ? page - CASTLE_AT : -1);
/** The story's own pages. (The in-between levels, extras.js, come after them: their pages are only where stars are kept.) */
export const STORY_PAGES = CASTLE_AT - EXTRAS.length - SPOTS.length - SHOWS.length;
/** Where the places after level 1,000 start (showmaps.js): four of them, with six sneaking levels in each, and then The Giant Burrow. */
export const SHOW_AT = CASTLE_AT - SHOWS.length;
/** Which of those places a page is in (-1: none), and is it the secret one? */
export const showOf = (page) => (page >= SHOW_AT && page < CASTLE_AT ? Math.floor((page - SHOW_AT) / 6) : -1);
export const isSecret = (page) => castleOf(page) >= 0 || Boolean(SHOWS_OF[showOf(page)]?.secret);
/** One of them on the list. The first in each place is open from the start, but the secret ones only wake up when he's found enough baby ants (world.js). */
const SHOW_SAY = ['Ride up, and get all 10 candies', 'Deeper in. More rides, more candy', 'It\'s dark! Follow your glow-bugs', 'Dress up, and march right past them', 'Two doors and two keys', 'The Queen\'s asleep. Shhh!'];
const UNDER_SAY = ['Seven floors, under the whole world', 'Under THAT! It\'s warm down here', 'Hotter! The corn is popping', 'Hotter still! Everything\'s bubbling', 'The hottest of ALL. Who lives here?'];
const showCard = (page) => { const k = (page - SHOW_AT) % 6, secret = isSecret(page); return { show: true, sneak: true, number: secret ? `S${page - SHOW_AT - 17}` : FIRST_NUMBER + SPOTS.length + page - SHOW_AT, after: page - 1, blurb: showOf(page) === 4 ? UNDER_SAY[k] : SHOW_SAY[k], ...(!k && !secret && { always: true }) }; };
export const nestOf = (page) => NESTS.indexOf(page);
const castleCard = (page) => { const k = castleOf(page), C = CASTLES[Math.floor(k / PER)]; return { castle: true, number: `C${k + 1}`, after: page - 1, blurb: C.starts[k % PER] }; };
export const levelOf = (page) => (nestOf(page) >= 0 || castleOf(page) >= 0 ? -1 : page - NESTS.filter((n) => n < page).length);
export const pageOf = (index) => NESTS.reduce((page, n) => (page >= n ? page + 1 : page), index);
/**
 * The tag on a level in the lists, or null: 'den' where the farmer sneaks about inside (most are under the
 * anthill, a few are up a beanstalk, in a whale...), 'horde' where ants keep on pouring out.
 */
export function tagOf(page) {
  const n = nestOf(page), L = LEVELS[levelOf(page)];
  if (castleOf(page) >= 0) return { kind: 'den', icon: '🏰', text: 'Dragon castle' };
  if (n >= 0) return { kind: 'den', icon: '🔦', text: n < HOMES || isEmpire(page) ? 'Under the anthill' : 'Sneak inside' };
  return L?.horde || L?.endless ? { kind: 'horde', icon: '🐜', text: 'Horde' } : null;
}
/** What every page is called, sneaking levels too, in order. (The games page's "Pick a level" uses this.) */
export const PAGE_NAMES = Array.from({ length: PAGES }, (_, i) => (castleOf(i) >= 0 ? CASTLE_MAPS[castleOf(i)] : nestOf(i) >= 0 ? MAPS[nestOf(i)] : LEVELS[levelOf(i)]).name);

const extraOf = (page) => (castleOf(page) >= 0 ? castleCard(page) : showOf(page) >= 0 ? showCard(page) : page >= STORY_PAGES ? EXTRAS[page - STORY_PAGES] ?? (nestOf(page) >= 0 ? denCard(page - EMPIRE_AT, EMPIRE_AT) : LEVELS[levelOf(page)]) ?? null : null);
/** Is this page one of the Emperor's (or The Deep Down's)? And which land's it in? */
export const isEmpire = (page) => page >= EMPIRE_AT && page < SHOW_AT;
export const landOf = (page) => SPOTS[page - EMPIRE_AT]?.land ?? -1;
/** One of those on the list: its name, its number and so on. (Sneaking ones too, which aren't in LEVELS.) */
export const cardOf = (page) => ((nestOf(page) >= 0 || castleOf(page) >= 0) && page >= EMPIRE_AT ? { name: PAGE_NAMES[page], ...extraOf(page) } : extraOf(page));
/** Is this page an in-between level? */
export const isExtra = (page) => Boolean(extraOf(page));
/** Every page, in the order you play them: each in-between level goes right after the level it borrows its number from. */
export const ORDER = Object.freeze(Array.from({ length: STORY_PAGES }, (_, i) => [i, ...EXTRAS.flatMap((L, k) => (L.after === i ? [STORY_PAGES + k] : []))]).flat().concat(SPOTS.map((_, k) => EMPIRE_AT + k), SHOWS.map((_, k) => SHOW_AT + k), CASTLE_MAPS.map((_, k) => CASTLE_AT + k)));
/** What number to show for a page: "134", or "133B" for one that's in between. (The ones at the very end get the next plain numbers.) */
export function labelOf(page) { const L = extraOf(page); return L?.number ? `${L.number}` : L ? (L.tag ? `${L.after + 1}${L.tag}` : `${L.after + 2}`) : `${page + 1}`; }
/** What every page's number looks like, by page. */
export const PAGE_LABELS = Object.freeze(Array.from({ length: PAGES }, (_, i) => labelOf(i)));
/** The page to play after this one, or -1 at the end. */
export const nextPage = (page) => { const next = ORDER[ORDER.indexOf(page) + 1] ?? -1; return isSecret(next) && showOf(next) !== showOf(page) && next !== CASTLE_AT ? -1 : next; }; // (nobody tells you about the secret places. But whoever's at the bottom of the last burrow has something to ask him)
/** The page you have to beat to open this one (-1: it's always open). In-between levels never hold up the story. */
export const opensAfter = (page) => extraOf(page)?.after ?? page - 1;
/** Is it open from the start? (The Christmas level is: nobody should have to wait for Christmas.) */
export const alwaysOpen = (page) => page === 0 || Boolean(extraOf(page)?.always);

// ---- A new round -------------------------------------------------------------------------------

let nextId = 1;

/** Grid cells along the path, in order (each run walked one tile at a time). */
function walk(points) {
  const cells = [[...points[0]]];
  for (let i = 1; i < points.length; i++) {
    let [c, r] = cells[cells.length - 1];
    const [tc, tr] = points[i];
    while (c !== tc || r !== tr) {
      if (c !== tc) c += Math.sign(tc - c); else r += Math.sign(tr - r);
      cells.push([c, r]);
    }
  }
  return cells;
}

/** A route through these points (board pixels): its line, and how far along each corner is. */
function lineRoute(points, extra = {}) {
  const seg = [0];
  for (let i = 1; i < points.length; i++) seg.push(seg[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return { points, seg, length: seg[seg.length - 1], cells: [], ...extra };
}

/** A level's path ([col, row] corners) on the board as laid out (mirrored, turned), as a route. */
function makeRoute(path, { flipX, flipY, tall, across = COLS, down = ROWS, curvy, bendy, comb }) {
  if (comb) path = combWalk(path);
  const pts = path
    .map(([c, r]) => [flipX ? across - 1 - c : c, flipY ? down - 1 - r : r])
    .map(([c, r]) => (tall ? [r, c] : [c, r]));
  if (curvy) { const line = swoop(pts.map(([c, r]) => middle(null, c, r))); return { ...lineRoute(line, { smooth: true }), cells: runsOver(line, tall ? down : across, tall ? across : down) }; }
  if (bendy) return { ...lineRoute(rounded(pts.map(([c, r]) => middle(null, c, r))), { smooth: true }), cells: walk(pts) };
  if (comb) return { ...lineRoute(pts.map(([c, r]) => middle(comb, c, r)), { smooth: true }), cells: pts };
  return { ...lineRoute(pts.map(([c, r]) => ({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE }))), cells: walk(pts) };
}

/** A level's routes: [[col, row], ...] each. */
export const routesOf = (L) => L.paths ?? [L.path];

/** A small seeded random number maker (0..1), so a layout can be made again. */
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

/**
 * Grass tiles where rocks go: some inside corners of the path (never all of
 * them), then tiles beside the path. Returns [[c, r], ...].
 */
function placeRocks(levelIndex, routeCells, keys, cols, rows, rand) {
  const want = ROCKS[levelIndex] ?? ROCKS[ROCKS.length - 1];
  const grass = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !keys.has(`${c},${r}`);
  const corners = [], seen = new Set();
  for (const cells of routeCells) {
    for (let i = 1; i < cells.length - 1; i++) {
      const [pc, pr] = cells[i - 1], [c, r] = cells[i], [nc, nr] = cells[i + 1];
      if (pc === nc || pr === nr) continue; // not a turn
      const ic = pc + nc - c, ir = pr + nr - r;
      const k = `${ic},${ir}`;
      if (grass(ic, ir) && !seen.has(k)) { seen.add(k); corners.push([ic, ir]); }
    }
  }
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const maxCorners = Math.min(want, Math.floor(corners.length * CORNER_SHARE));
  const rocks = shuffle(corners).slice(0, maxCorners);
  const taken = new Set([...seen]); // the free corners stay free
  const beside = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    if (!grass(c, r) || taken.has(`${c},${r}`)) continue;
    let near = false;
    for (let dc = -1; dc <= 1 && !near; dc++) for (let dr = -1; dr <= 1; dr++) if (keys.has(`${c + dc},${r + dr}`)) { near = true; break; }
    if (near) beside.push([c, r]);
  }
  shuffle(beside);
  // Spread them out: no two rocks side by side.
  for (const p of beside) {
    if (rocks.length >= want) break;
    if (rocks.some(([c, r]) => Math.abs(c - p[0]) <= 1 && Math.abs(r - p[1]) <= 1)) continue;
    rocks.push(p);
  }
  return rocks;
}

/**
 * A new round of a level. opts: tall (phone upright: the level turned on its
 * side); seed (a number: picks the mirroring and where the rocks go; leave it
 * out for the level as drawn, with the same rocks every time).
 */
export function newRound(levelIndex = 0, opts = {}) {
  levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  const base = LEVELS[levelIndex];
  const tall = Boolean(opts.tall) && !base.globe; // (a round world fits any screen)
  const [across, down] = base.size ?? [COLS, ROWS]; // the board as the level is drawn
  const [cols, rows] = tall && !base.rings ? [down, across] : [across, down];
  const seeded = opts.seed != null;
  const rand = rng(seeded ? opts.seed : 1 + levelIndex);
  let flipX = opts.flipX ?? (seeded && rand() < 0.5);
  let flipY = opts.flipY ?? (seeded && rand() < 0.5);
  if (base.up) { if (tall) flipX = true; else flipY = false; } // (up has to be up: the dragon's breath)
  if (base.layers && !tall) flipY = false; // (the cake's wide ledges stay at the back, where you can see them)
  if (base.mound && tall) flipX = false; // (the giant anthill goes at the far end)
  if (base.globe) flipX = flipY = false; // (you can turn it yourself)
  const xf = { flipX, flipY, tall, across, down, curvy: base.curvy, bendy: base.bendy, comb: null };
  if (base.hex) xf.comb = { shift: shiftOf(xf), tall };
  const routes = routesOf(base).map((path) => makeRoute(path, xf));
  const cells = [], keys = new Set();
  for (const rt of routes) for (const [c, r] of rt.cells) if (!keys.has(`${c},${r}`)) { keys.add(`${c},${r}`); cells.push([c, r]); }
  const hills = [];
  for (const rt of routes) if (!hills.some((h) => h.x === rt.points[0].x && h.y === rt.points[0].y)) hills.push(rt.points[0]);
  const first = routes[0];
  // (rocks keep off garden walls and mail trails too)
  const clear = new Set([...keys, ...[...(base.wall ?? []), ...(base.alley ?? [])].map(([c, r]) => [flipX ? across - 1 - c : c, flipY ? down - 1 - r : r]).map(([c, r]) => (tall ? `${r},${c}` : `${c},${r}`)), ...[base.throne, base.bench].filter(Boolean).map(([c, r]) => [flipX ? across - 1 - c : c, flipY ? down - 1 - r : r]).map(([c, r]) => (tall ? `${r},${c}` : `${c},${r}`)), ...(base.mail ? makeRoute(base.mail, xf).cells.map((c) => c.join()) : [])]);
  const rockList = placeRocks(levelIndex, routes.map((rt) => rt.cells), clear, cols, rows, rand);
  // Flying ants: a straight line through the air from each anthill to the basket.
  // (a barge: to where it sails, half way along)
  const mid = base.barge && first.cells[Math.floor(first.cells.length * (base.barge[0] + base.barge[1]) / 2)];
  const basketAt = mid ? { x: (mid[0] + 0.5) * TILE, y: (mid[1] + 0.5) * TILE } : first.points[first.points.length - 1];
  if (((base.endless || base.hold) && (!base.extra || (base.pour ?? []).some(([k]) => ANTS[k].fly))) || base.wall || base.waves.some((g) => g.some(([kind]) => ANTS[kind]?.fly)) || (base.insects ?? []).some((k) => ANTS[k]?.fly)) for (const h of hills) routes.push(lineRoute([h, base.hold ? nearest(h, routes.filter((rt) => !rt.air && !rt.under).map((rt) => rt.points[rt.points.length - 1])) : basketAt], { air: true }));
  if (base.comb) { // (the wax bridges start at a hive of their own)
    const rt = { ...makeRoute(base.comb, xf), air: true, comb: true };
    routes.push(rt); hills.push(rt.points[0]);
  }
  const s = {
    levelIndex, level: base, tall, cols, rows,
    globe: base.globe ?? null, // 'ball', 'donut' or 'tree': the edges join up (globe.js)
    W: cols * TILE, H: rows * TILE, comb: xf.comb,
    seed: seeded ? opts.seed : null, flipX, flipY, xf,
    rocks: new Set(rockList.map(([c, r]) => `${c},${r}`)),
    rockList,
    // path: every route, plus the first one's line (and every tile on any route).
    path: { routes, points: first.points, seg: first.seg, length: first.length, cells, keys },
    hill: hills[0],
    hills,
    basket: first.points[first.points.length - 1],
    phase: 'build',            // build | wave | won | lost
    wave: 0,                   // waves started so far
    waves: base.waves.length,
    queue: [],                 // spawns left this wave: { kind, at, route }
    waveT: 0,
    time: 0,
    spawned: 0,
    walked: 0,                 // ants sent down the paths
    pickRoute: rng((seeded ? opts.seed : 1 + levelIndex) * 7919 + 13), // which way each ant goes (at random)
    flown: 0,                  // flying ants sent (they take turns too)
    sugar: base.sugar,
    candies: CANDIES,          // in the basket
    stolen: 0,                 // carried home by ants
    ants: [],
    towers: [],
    lobs: [],                  // gumballs flying from a catapult
    loose: [],                 // candies dropped on the ground: { id, x, y, n }
    shots: [],                 // flying lollipops and soda bottles
    stats: { popped: 0, built: 0, eaten: 0, dug: 0 },
    danger: routes.map(() => 0), // pops on each route (fading after each wave): clever ants avoid them
    pops: [],                  // where ants got popped since the last tunnel: { route, d }
    tunnels: [],               // dug this game: { route (the new one), from, a, b } (a, b: the holes)
    why: null,
    events: [],
  };
  if (base.hex) [s.W, s.H] = combSize(cols, rows, tall);
  s.baskets = basketsOf(s);
  if (base.piles) s.piles = [...base.piles]; // (each basket has its own candy)
  if (base.fall) fallDown(s);
  if (base.rings) ringUp(s);
  const turned = ([c, r]) => { c = flipX ? across - 1 - c : c; r = flipY ? down - 1 - r : r; return tall ? [r, c] : [c, r]; };
  if (base.wall || base.alley) {
    s.wall = (base.wall ?? base.alley).map(turned);
    for (const c of s.wall) s.rocks.add(c.join());
  }
  if (base.mail) {
    const rt = makeRoute(base.mail, xf);
    s.mail = { route: rt, keys: new Set(rt.cells.map((c) => c.join())), out: [], posted: 0 };
  }
  if (base.throne) {
    const seat = (p) => { const [c, r] = turned(p); s.rocks.add(`${c},${r}`); return { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, c, r }; };
    s.throne = seat(base.throne); s.bench = seat(base.bench);
  }
  if (base.puddles) s.puddles = new Set(base.puddles.map((p) => turned(p).join()));
  if (base.grow) { s.grow = new Set(base.grow.map((p) => turned(p).join())); s.shrink = new Set(base.shrink.map((p) => turned(p).join())); }
  if (base.layers) {
    s.heights = new Map(); // tile → which layer it's on (nothing: the ground)
    base.layers.forEach(([c0, r0, c1, r1], i) => { for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) s.heights.set(turned([c, r]).join(), i + 1); });
    s.stairs = new Map();  // tile → the way down: [dc, dr]
    const steps = base.stairs.map(turned);
    for (const [c, r] of steps) s.stairs.set(`${c},${r}`, NEAR.slice(0, 4).find(([dc, dr]) => layerAt(s, c + dc, r + dr) < layerAt(s, c, r)));
  }
  if (base.lane) {
    const [a, b] = base.lane.map(turned);
    const at = ([c, r]) => ({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
    s.laneKeys = new Set(walk([a, b]).map((c) => c.join()));
    s.ride = { a: at(a), b: at(b), d: 0, dir: 1, ...at(a) };
    s.slime = new Map(); // tile → seconds until it dries
    s.slimeV = 0;        // (goes up whenever a tile gets slimy or dries)
  }
  if (base.isles) {
    const land = new Set();
    for (const [c0, r0, c1, r1] of base.isles) for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) land.add(turned([c, r]).join());
    s.voids = new Set();
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (!land.has(`${c},${r}`)) s.voids.add(`${c},${r}`);
    s.holes = base.holes.map(([a, b]) => ({ a: turned(a), b: turned(b) }));
    s.hops = base.hops.map(turned);
    s.holeV = 0; // (goes up whenever a swirl moves)
  }
  if (base.craters) s.craters = base.craters.map(turned);
  if (base.gulp) {
    const spots = base.gulp.map(turned);
    if (base.waltz) s.gulps = base.waltz.map((p, id) => { const [c, r] = turned(p); return newHole(id, (c + 0.5) * TILE, (r + 0.5) * TILE, spots, WALTZ[1]); });
    else {
      s.voids = new Set([[-1, -1], [0, -1], [-1, 0], [0, 0]].map(([c, r]) => `${cols / 2 + c},${rows / 2 + r}`));
      s.gulps = [newHole(0, s.W / 2, s.H / 2, spots, GULP_REACH)];
    }
  }
  s.mounds = [base.mound ?? []].flat().map((m) => {
    const [x, y] = turned(m.at), { wide, deep } = m;
    return { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, rx: (tall ? deep : wide) * TILE, ry: (tall ? wide : deep) * TILE };
  });
  s.mound = s.mounds[0] ?? null;
  if (base.sea) setSail(s, turned);
  if (base.toy) { openBox(s, turned); s.spare = (q, kind, route, d) => q.ants.push(newAnt(q, kind, route, d)); }
  if (base.paper) { openPage(s, turned); s.spare = (q, kind, route, d) => q.ants.push(newAnt(q, kind, route, d)); }
  if (base.dream) { openNight(s, turned); s.spare = (q, kind, route, d) => { const a = newAnt(q, kind, route, d); bedtime(q, a); q.ants.push(a); return a; }; }
  if (base.pod) { openSky(s, turned); s.spare = (q, kind, route) => { const a = newAnt(q, kind, route ?? 0); a.asked = route != null; takeOff(q, a); q.ants.push(a); return a; }; }
  if (base.song) { openSong(s, turned); s.spare = (q, kind, route, d) => { const a = newAnt(q, kind, route, d); q.ants.push(a); return a; }; }
  if (base.feast) { openFeast(s, turned, (path) => makeRoute(path, xf)); s.spare = (q, kind, route, d) => q.ants.push(newAnt(q, kind, route, d)); }
  if (base.drop) { openDrop(s, turned); s.spare = (q, kind, route, d) => q.ants.push(newAnt(q, kind, route, d)); if (base.points) for (const f of s.forks) s.towers.push({ id: nextId++, kind: 'sieve', c: f.c, r: f.r, x: f.x, y: f.y, level: 1, spent: 0, cool: 0, aim: 0, points: true, flip: false }); }
  if (base.river) riverRun(s, turned);
  if (base.wits) { s.heat = null; s.heatNext = null; s.bumps = new Float32Array(cols * rows); }
  if (base.open) openUp(s, true);
  if (base.xmas) openTree(s);
  // Upgrade Only (and every Ant Raid): the towers are there already.
  for (const [kind, c0, r0, lv = 1] of base.prebuilt ?? base.towers ?? []) {
    const [c, r] = turned([c0, r0]);
    if (s.path.keys.has(`${c},${r}`) !== (kind === 'jawbreaker')) continue;
    s.rocks.delete(`${c},${r}`);
    s.rockList = s.rockList.filter(([rc, rr]) => rc !== c || rr !== r);
    let spent = 0;
    for (let k = 1; k <= lv; k++) spent += TOWERS[kind].cost * k;
    const t = { id: nextId++, kind, c, r, ...spotOf(s, c, r), level: lv, spent, cool: 0.2, aim: 0 };
    if (kind === 'jawbreaker') t.uses = towerStats(kind, lv).uses;
    if (base.paper) t.unfinished = true;
    s.towers.push(t);
    if (base.song) tuneUp(s, t);
  }
  if (base.raid) {
    if (base.plain) openSwap(s, turned);
    s.phase = 'plan';          // plan | raid | won (nothing fires until the first ant goes)
    s.crumbs = base.crumbs;
    s.goal = base.goal ?? CANDIES;
    s.tunnelsLeft = base.tunnels ?? 0;
    s.digs = [];               // tunnels you dug: { route, a, b (distances), from, to (points) }
    s.pick = 0;                // the route your ants take
    s.raidT = 0;               // seconds since the first ant went
    s.lastOut = -1;
    s.stats.sent = 0;
    s.stats.dizzy = 0;
  }
  return s;
}

// ---- The River ---------------------------------------------------------------------------------------

/**
 * A river of syrup right across the board. s.water is every tile that can't
 * be crossed (yet); s.wet is every tile of it. One bridge goes over; later on
 * the ants find a shallow spot (s.ford) and lay crackers (s.planks).
 */
function riverRun(s, turned) {
  const L = s.level.river, key = (p) => turned(p).join();
  const all = L.tiles.flatMap(([c0, r0, c1, r1]) => { const out = []; for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) out.push(key([c, r])); return out; });
  s.river = new Set(all);
  s.bridge = { tiles: L.bridge.map(turned), keys: new Set(L.bridge.map(key)), up: 0, rest: 0 };
  s.ford = L.ford ? { tiles: L.ford.tiles.map(turned), keys: new Set(L.ford.tiles.map(key)), after: L.ford.after, open: false } : null;
  s.planks = L.planks ? { tiles: L.planks.tiles.map(turned), keys: new Set(L.planks.tiles.map(key)), site: turned(L.planks.site), k: 0, done: false } : null;
  s.wash = turned(L.wash);
  s.water = new Set(all.filter((k) => !s.bridge.keys.has(k)));
  s.mapV = 0;
}
const openWater = (s, keys) => { for (const k of keys) s.water.delete(k); s.mapV += 1; };
/** Is this tile part of the river (bridges and all)? */
export const inRiver = (s, c, r) => Boolean(s.river?.has(`${c},${r}`));
/** Are the ants wading here? */
export const wading = (s, c, r) => Boolean(s.ford?.open && s.ford.keys.has(`${c},${r}`));
/** The drawbridge: can it go up now? */
export const canRaise = (s) => Boolean(s.bridge) && s.phase === 'wave' && !s.bridge.up && !s.bridge.rest;
/** Up it goes! Whoever is on it slides into the syrup. */
export function raiseBridge(s) {
  if (!canRaise(s)) return 0;
  s.bridge.up = BRIDGE_UP;
  const wet = s.ants.filter((a) => roams(s, a) && !a.bath && s.bridge.keys.has(cellOf(s, a).join()));
  for (const a of wet) bathe(s, a);
  const p = s.bridge.tiles.reduce((q, t) => ({ x: q.x + (t[0] + 0.5) * TILE / s.bridge.tiles.length, y: q.y + (t[1] + 0.5) * TILE / s.bridge.tiles.length }), { x: 0, y: 0 });
  s.events.push({ type: 'raise', n: wet.length, ...p });
  return wet.length || true;
}
/** Splash! Any candy floats back to the basket, and the ant climbs out on its own side further down. */
function bathe(s, a) {
  stopChew(s, a);
  if (a.carry) { s.candies += a.carry; s.events.push({ type: 'saved', n: a.carry, x: a.x, y: a.y, left: s.candies }); a.carry = 0; }
  note(s, a, 0.5);
  a.dir = 1; a.to = null; a.lure = null; a.fooled = 0;
  a.bath = { t: 0, x: a.x, y: a.y, tx: (s.wash[0] + 0.3 + hash01(a.id) * 0.4) * TILE, ty: (s.wash[1] + 0.3 + hash01(a.id * 7) * 0.4) * TILE };
  s.events.push({ type: 'splash', x: a.x, y: a.y });
}
function bathing(s, a, h) {
  const b = a.bath;
  b.t += h / BATH_SECS;
  const k = Math.min(1, b.t);
  a.x = b.x + (b.tx - b.x) * k; a.y = b.y + (b.ty - b.y) * k;
  a.hx = Math.sign(b.tx - b.x) * 0.5; a.hy = Math.sign(b.ty - b.y);
  if (k < 1) return;
  a.bath = null; a.sticky = STICKY_SECS;
}
function riverTime(s, h) {
  const b = s.bridge;
  if (b.up) { b.up = Math.max(0, b.up - h); if (!b.up) { b.rest = BRIDGE_REST * (1 + (s.endT ?? 0) / 60); s.events.push({ type: 'lower' }); } } else b.rest = Math.max(0, b.rest - h);
}
/** Between waves: the ants find the shallow spot, sooner or later. */
function riverRest(s) {
  s.bridge.up = s.bridge.rest = 0;
  if (!s.ford || s.ford.open || s.wave < s.ford.after) return;
  s.ford.open = true;
  openWater(s, s.ford.keys);
  s.events.push({ type: 'ford', x: (s.ford.tiles[0][0] + 0.5) * TILE, y: (s.ford.tiles[0][1] + 0.5) * TILE });
}
/** A builder at the river's edge, laying crackers. True while there's work to do. */
function lay(s, a, h) {
  const q = s.planks;
  if (q.done) { a.building = false; return false; }
  const was = Math.floor(q.k * 4);
  q.k = Math.min(1, q.k + h / PLANK_SECS);
  const p = { x: (q.tiles[0][0] + 0.5) * TILE, y: (q.tiles[0][1] + 0.5) * TILE };
  if (Math.floor(q.k * 4) > was && q.k < 1) s.events.push({ type: 'plank', k: q.k, ...p });
  if (q.k < 1) return true;
  q.done = true; a.building = false;
  openWater(s, q.keys);
  s.events.push({ type: 'planks', ...p });
  return false;
}

// ---- Clever ants: they remember, and they send scouts ---------------------------------------------------

/** Something bad happened to an ant here: they'll remember (n: how bad). */
function note(s, a, n = 1) {
  if (!s.bumps || !roams(s, a)) return;
  const [c, r] = cellOf(s, a);
  for (let x = c - 1; x <= c + 1; x++) for (let y = r - 1; y <= r + 1; y++) if (x >= 0 && y >= 0 && x < s.cols && y < s.rows) s.bumps[y * s.cols + x] += n * (x === c && y === r ? 1 : 0.6);
}
/** After a wave: what they'd rather stay away from next time. */
function learn(s) {
  s.heatNext = s.bumps.map((n, i) => Math.min(WIT_MOST, (s.heat?.[i] ?? 0) * WIT_FADE + n * WIT));
  s.bumps.fill(0);
}
/** The way they'd go if they took notice of all that: { out, trails }, or null. */
function planFlow(s) {
  if (!s.heatNext) return null;
  const base = flow(s);
  if (s.plan?.base === base && s.plan.heat === s.heatNext) return s.plan;
  const goals = goalsOf(s).map((p) => cellAt(p.x, p.y));
  const out = { walk: distances(s, goals, 'walk', null, s.heatNext), chew: distances(s, goals, 'chew', null, s.heatNext) };
  s.plan = { base, heat: s.heatNext, out };
  s.plan.trails = s.hills.map((p) => trailFrom(s, cellAt(p.x, p.y), 0, out, s.heatNext));
  s.plan.fresh = s.plan.trails.some((t) => { const old = new Set(s.trails.flatMap((o) => o.cells).map((c) => c.join())); return t.cells.filter((c) => !old.has(c.join())).length > Math.max(4, t.cells.length * 0.2); });
  return s.plan;
}
/** Is a scout coming in the next wave? Only if there's a better way to show them. */
export const scoutNext = (s) => s.phase === 'build' && Boolean(planFlow(s)?.fresh);
/** The way the scout will go (or is going), as trails; [] if there's no scout. */
export const scoutTrails = (s) => (s.scouting || scoutNext(s) ? planFlow(s)?.trails ?? [] : []);
/** The scout found a way (or it got popped, and they go the old way). */
function scouted(s, ok, p) {
  s.scouting = false;
  if (ok) { s.heat = s.heatNext; s.mapV = (s.mapV ?? 0) + 1; }
  s.events.push({ type: ok ? 'scouted' : 'scoutPopped', x: p.x, y: p.y });
}

// ---- Steering tools ------------------------------------------------------------------------------------

/** Ants walk right through these: an open gate, cookie crumbs, a signpost. */
const passable = (t) => (t.kind === 'gate' ? !t.shut : t.kind === 'cookie' || t.kind === 'sign');
/** A wall a ladder goes over and a ram goes through. */
const wallish = (t) => t.kind === 'wafer' || t.kind === 'gate';
/** The tower in the way on this tile (for somebody who gets about like that), or null. */
function blockOn(s, c, r, mode = 'walk') {
  const t = towerOn(s, c, r);
  return !t || passable(t) || (mode === 'over' && wallish(t)) ? null : t;
}
/** Shut or open a gate. In a wave it sticks after a few goes. */
export function swingGate(s, t) {
  if (t?.kind !== 'gate' || !s.towers.includes(t) || s.phase === 'won' || s.phase === 'lost') return false;
  if (s.phase === 'wave' && !t.shut && t.swings <= 0) { s.events.push({ type: 'gateStuck', x: t.x, y: t.y }); return false; }
  if (s.phase === 'wave' && !t.shut) t.swings -= 1;
  t.shut = !t.shut;
  s.mapV = (s.mapV ?? 0) + 1;
  for (const a of s.ants) if (a.to && a.to.c === t.c && a.to.r === t.r) a.to = null;
  s.events.push({ type: 'gate', shut: t.shut, x: t.x, y: t.y });
  return true;
}
const swingsOf = (t) => GATE_SWINGS + 2 * (t.level - 1);
/** Fresh crumbs, signs the right way up, gates oiled: ready for a new wave. */
function freshTools(s) {
  for (const t of s.towers) { if (t.kind === 'gate') t.swings = swingsOf(t); if (t.kind === 'cookie' || t.kind === 'sign') t.left = towerStats(t.kind, t.level).uses; t.dazed = 0; }
}
/** Nothing in the way in a straight line from here to there? */
function clearLine(s, a, b) {
  const far = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(far / 12);
  for (let i = 1; i < n; i++) {
    const [c, r] = cellAt(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n);
    if (isRock(s, c, r) || inRiver(s, c, r) || blockOn(s, c, r)) return false;
  }
  return true;
}
const TOO_BUSY = (a) => grand(a) || ANTS[a.kind].scout || ANTS[a.kind].lobs || ANTS[a.kind].rams || ANTS[a.kind].snail || a.building;
/** Cookie crumbs: off for a snack? True while it's busy with that. */
function snack(s, a, v, h) {
  if (!a.lure) {
    if (a.dir < 0 || a.carry || TOO_BUSY(a)) return false;
    const t = s.towers.find((o) => o.kind === 'cookie' && o.left > 0 && !a.ate?.includes(o.id) && gap(s, o, a) <= towerStats('cookie', o.level).range && clearLine(s, a, o));
    if (!t) return false;
    t.left -= 1;
    (a.ate ??= []).push(t.id);
    const w = hash01(a.id) * Math.PI * 2;
    a.lure = { id: t.id, x: t.x + Math.cos(w) * 17, y: t.y + Math.sin(w) * 13, t: towerStats('cookie', t.level).munch };
    if (!t.left) s.events.push({ type: 'crumbsGone', x: t.x, y: t.y });
  }
  const q = a.lure, dx = q.x - a.x, dy = q.y - a.y, far = Math.hypot(dx, dy);
  if (!s.towers.some((t) => t.id === q.id)) { a.lure = null; a.to = null; return false; }
  if (far > v * h) { a.hx = dx / far; a.hy = dy / far; a.x += a.hx * v * h; a.y += a.hy * v * h; return true; }
  a.munching = true;
  q.t -= h;
  if (q.t > 0) return true;
  a.lure = null; a.to = null; a.munching = false;
  return false;
}
/** A silly signpost: turned right round for a bit (each ant falls for each one once). */
function readSign(s, a, h) {
  a.fooled = Math.max(0, (a.fooled ?? 0) - h);
  if (a.fooled || a.lure || TOO_BUSY(a)) return;
  const t = s.towers.find((o) => o.kind === 'sign' && o.left > 0 && !a.read?.includes(o.id) && gap(s, o, a) <= towerStats('sign', o.level).range);
  if (!t) return;
  t.left -= 1;
  (a.read ??= []).push(t.id);
  a.fooled = towerStats('sign', t.level).fool; a.to = null;
  s.events.push({ type: t.left ? 'fooled' : 'signRead', x: a.x, y: a.y, tx: t.x, ty: t.y });
}

// ---- Siege ants ------------------------------------------------------------------------------------------

/** The gumball catapult: it stops where towers can't reach it, and throws. True while it does. */
function siege(s, a, h) {
  a.ammo ??= LOB_AMMO;
  if (a.dir < 0 || !a.ammo) return false;
  const near = s.towers.filter((t) => TOWERS[t.kind].dmg && gap(s, t, a) <= LOB_REACH);
  if (!near.length) { a.aiming = false; return false; }
  const t = near.reduce((p, q) => (q.level - (q.dazed ? 5 : 0) > p.level - (p.dazed ? 5 : 0) || (q.level === p.level && Boolean(q.dazed) === Boolean(p.dazed) && gap(s, q, a) < gap(s, p, a)) ? q : p));
  if (!a.aiming) { a.aiming = true; a.wind = LOB_EVERY * 0.7; }
  const way = delta(s, a, t), far = Math.max(1, Math.hypot(way.dx, way.dy));
  a.hx = way.dx / far; a.hy = way.dy / far;
  a.wind -= h;
  if (a.wind > 0) return true;
  a.wind = LOB_EVERY; a.ammo -= 1;
  s.lobs.push({ id: nextId++, tower: t.id, fx: a.x, fy: a.y, tx: t.x, ty: t.y, x: a.x, y: a.y, k: 0 });
  s.events.push({ type: 'lob', x: a.x, y: a.y });
  return true;
}
function moveLobs(s, h) {
  for (const b of s.lobs) {
    b.k = Math.min(1, b.k + h / 1.2);
    b.x = b.fx + (b.tx - b.fx) * b.k; b.y = b.fy + (b.ty - b.fy) * b.k;
    if (b.k < 1) continue;
    const t = s.towers.find((o) => o.id === b.tower);
    if (!t) continue;
    if (t.level > 1) { t.spent -= TOWERS[t.kind].cost * t.level; t.level -= 1; } else t.dazed = DAZE;
    s.events.push({ type: 'lobbed', x: t.x, y: t.y, kind: t.kind, level: t.level, dazed: Boolean(t.dazed) });
  }
  if (s.lobs.some((b) => b.k >= 1)) s.lobs = s.lobs.filter((b) => b.k < 1);
}
/** The candy cane ram: any wafer wall or shut gate it walks into comes down. */
function smash(s, a) {
  const [c, r] = cellOf(s, a), t = towerOn(s, c, r);
  if (!t || !wallish(t) || passable(t)) return;
  s.towers = s.towers.filter((o) => o !== t);
  s.stats.eaten += 1;
  a.puffed = 0.7;
  s.events.push({ type: 'smash', kind: t.kind, x: t.x, y: t.y });
}
/** The wave that never ends: which ants turn up from when (seconds), and how many at a time. */
const ENDLESS = [['worker', 0, 5], ['runner', 0, 4], ['tiny', 6, 9], ['ladder', 14, 4], ['leaf', 20, 4], ['jelly', 28, 3], ['soldier', 34, 3], ['flyer', 42, 4], ['hopper', 50, 4], ['fire', 56, 3], ['ram', 62, 1],
  ['beetle', 70, 3], ['digger', 76, 4], ['sneaky', 82, 4], ['catapult', 90, 1], ['queen', 100, 1], ['snail', 112, 2], ['king', 130, 1]];
const CROWD = 140; // (no more than this many out at once)
/** Is the never-ending wave on? */
export const isEndless = (s) => Boolean(s.level.endless || s.level.hold) && s.phase === 'wave' && s.wave === s.waves;
/** How much tougher ants have got since it started. */
const swell = (s) => { const t = (s.endT ?? 0) / (s.level.slowly ?? 1); return 1 + t / 60 + (t / 75) ** 3; };
function pourOut(s, h) {
  s.endT += h; s.pack -= h;
  if (s.pack > 0 || s.queue.length > 30 || s.ants.length > Math.min(CROWD, s.level.crowdOut ?? CROWD)) return;
  const t = s.endT / (s.level.slowly ?? 1), can = (s.level.pour ?? ENDLESS).map(([kind, from, n, route]) => [kind, from / (s.level.slowly ?? 1), n, route]).filter(([kind, from]) => from <= t && !(ANTS[kind].boss && s.ants.some((a) => a.kind === kind)));
  // (something brand new gets sent as soon as it can)
  const fresh = can.find(([kind]) => !s.met.has(kind));
  const [kind, , n0, route] = fresh ?? can[Math.floor(s.pickRoute() * can.length)];
  s.met.add(kind);
  const big = grand({ kind }) || ANTS[kind].rams || ANTS[kind].lobs, n = big ? 1 + Math.floor(t / 150) * (ANTS[kind].boss ? 0 : 1) : Math.round(n0 * (1 + t / 45)), gap0 = Math.max(0.05, 0.3 - t / 500);
  const last = s.queue.length ? s.queue[s.queue.length - 1].at : s.waveT - (s.heldT ?? 0);
  for (let i = 0; i < n; i++) s.queue.push({ kind, at: last + (i + 1) * gap0, route });
  s.pack = Math.max(0.7, 3.6 * Math.exp(-t / 60));
}
/** Hold out: how long is left (seconds), or null if this level has no end to wait for. */
export const holdLeft = (s) => (s.level.hold && s.endT != null ? Math.max(0, s.level.hold - s.endT) : null);
/** Time's up: they all drop what they've got and go home. */
function heldOut(s) {
  for (const a of s.ants) { s.candies += a.carry; a.carry = 0; }
  rollBack(s);
  end(s, 'won', 'held');
}
/** A new record? old: { secs, popped } or nothing. Gives the best of both, and which of them are new. */
export function bestOf(old, sum) {
  const was = { secs: old?.secs ?? 0, popped: old?.popped ?? 0 };
  return { secs: Math.max(was.secs, sum.held), popped: Math.max(was.popped, sum.popped), longer: sum.held > was.secs, more: sum.popped > was.popped, first: !old };
}

// ---- Ants made for crowds ---------------------------------------------------------------------------

/** A snowball picks up the small ants it bumps into, and gets bigger and tougher. */
function rollUp(s, h) {
  for (const a of s.ants.filter((o) => ANTS[o.kind].rolls)) {
    a.roll = Math.max(0, (a.roll ?? ROLL_EVERY) - h);
    a.rolled ??= [];
    if (a.roll || a.dir < 0 || a.age < 1 || a.rolled.length >= ROLL_MOST) continue;
    const p = antAt(s, a);
    const o = s.ants.find((b) => STICKS.has(b.kind) && b.dir > 0 && !b.carry && b.age > 1 && !b.chew && !b.bath && !b.climb && !isUnder(s, b) && !aloft(b) && gap(s, antAt(s, b), p) < ANTS[a.kind].r + a.rolled.length * 2 + 14);
    if (!o) continue;
    s.ants = s.ants.filter((b) => b !== o);
    a.roll = ROLL_EVERY;
    a.rolled.push(o.kind);
    a.hp += o.hp; a.max += o.max;
    s.events.push({ type: 'rolled', kind: o.kind, x: p.x, y: p.y, n: a.rolled.length });
  }
}
/** What an ant can carry: a big snowball takes a candy for every two ants in it, too. */
const carryOf = (a, s = null) => (s ? guest(s, a.kind, 'carry') : ANTS[a.kind].carry) + Math.floor((a.rolled?.length ?? 0) / 2);
/** Is this one still up on its balloon? */
export const upHigh = (a) => a.balloon > 0;
/** Jumping or floating: over your towers, not round them. */
const over = (a) => Boolean(ANTS[a.kind].hop) || upHigh(a);

// ---- Lots of baskets ----------------------------------------------------------------------------------

const nearest = (p, list) => list.reduce((a, b) => (Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a));
/** The baskets worth going to (one with its own candy is no use once it's empty). */
function goalsOf(s) {
  const full = s.piles ? s.baskets.filter((_, i) => s.piles[i] > 0) : s.baskets;
  return full.length ? full : s.baskets;
}
/** Candy that came back goes in the emptiest basket. */
function evenUp(s) {
  if (!s.piles) return;
  for (let n = s.candies - s.piles.reduce((a, b) => a + b, 0); n > 0; n--) {
    const i = s.piles.indexOf(Math.min(...s.piles));
    if (!s.piles[i]) s.mapV = (s.mapV ?? 0) + 1;
    s.piles[i] += 1;
  }
}
/** Is this a horde wave (the one on now, or the next)? */
export const isHorde = (s) => Boolean(s.level.horde?.includes(s.phase === 'wave' ? s.wave : s.wave + 1));

// ---- Open ground (the Underneath) ---------------------------------------------------------------

/**
 * No more path: ants walk wherever they like. Tall things pop up on their
 * tiles (never on a tower, an anthill or a basket). fresh: a level that
 * starts this way, so its things are the only rocks.
 */
function openUp(s, fresh = false) {
  s.open = true;
  s.crumbled = fresh ? [] : s.path.cells;
  const ends = [...s.hills, ...s.baskets].map((p) => cellAt(p.x, p.y).join());
  s.path.keys = new Set(ends);
  const routes = s.path.routes.filter((rt) => !rt.air && !rt.under);
  const lines = s.hills.map((h) => { const rt = routes.find((o) => o.points[0].x === h.x && o.points[0].y === h.y); return { ...lineRoute([h, rt.points[rt.points.length - 1]]), cells: rt.cells }; });
  s.path.routes = [...lines, ...s.path.routes.filter((rt) => rt.air)];
  Object.assign(s.path, { points: lines[0].points, seg: lines[0].seg, length: lines[0].length });
  s.danger = s.path.routes.map(() => 0);
  s.fresh = new Set(); // (things that weren't there before)
  const list = fresh ? [] : [...s.rockList];
  for (const [c0, r0] of s.level.things ?? []) {
    let c = s.flipX ? s.xf.across - 1 - c0 : c0, r = s.flipY ? s.xf.down - 1 - r0 : r0;
    if (s.tall) [c, r] = [r, c];
    if (ends.includes(`${c},${r}`) || towerOn(s, c, r) || list.some(([x, y]) => x === c && y === r)) continue;
    list.push([c, r]);
    s.fresh.add(`${c},${r}`);
  }
  s.rockList = list;
  s.rocks = new Set(list.map(([c, r]) => `${c},${r}`));
  flow(s);
}

/**
 * The Long Fall always goes down the screen, whichever way up that is: the
 * anthill at the top, the basket at the bottom, the furniture in between.
 */
function fallDown(s) {
  const mid = Math.floor(s.cols / 2);
  const cells = walk([[mid, 0], [mid, s.rows - 1]]);
  const at = (r) => ({ x: (mid + 0.5) * TILE, y: (r + 0.5) * TILE });
  const rt = { ...lineRoute([at(0), at(s.rows - 1)]), cells };
  s.path.routes = [rt, ...s.path.routes.filter((o) => o.air).map(() => lineRoute([at(0), at(s.rows - 1)], { air: true }))];
  s.hill = rt.points[0]; s.hills = [s.hill];
  s.basket = rt.points[1]; s.baskets = [s.basket];
  s.flipY = false;
  s.floats = [];
  s.floatKeys = new Set();
  for (const [kind, c0, r0, w0, h0] of s.level.floats) {
    let [c, r, wide, deep] = [s.flipX ? COLS - c0 - w0 : c0, r0, w0, h0];
    if (s.tall) [c, r, wide, deep] = [r, c, deep, wide];
    s.floats.push({ kind, c, r, w: wide, h: deep });
    for (let x = c; x < c + wide; x++) for (let y = r; y < r + deep; y++) s.floatKeys.add(`${x},${y}`);
  }
}
/** Candy Rings: the lanes go round, and the towers ride the rings between them. */
function ringUp(s) {
  s.W = s.H = SPAN * 2;
  s.rings = newRings();
  s.path.routes = s.level.ways.map((legs) => lineRoute(wayIn(s, legs)));
  s.path.keys = new Set(); s.path.cells = [];
  const [first] = s.path.routes;
  Object.assign(s.path, { points: first.points, seg: first.seg, length: first.length });
  s.hills = s.path.routes.map((rt) => rt.points[0]);
  s.hill = s.hills[0];
  s.basket = first.points[first.points.length - 1];
  s.baskets = [s.basket];
  s.rockList = []; s.rocks = new Set();
  s.danger = s.path.routes.map(() => 0);
}
/** Candy Rings: turn a ring the other way. */
export function flipRing(s, q) {
  const o = s.rings?.[q];
  if (!o || s.phase === 'won' || s.phase === 'lost') return false;
  o.speed = -o.speed;
  s.events.push({ type: 'flip', ring: q });
  return true;
}
/** Candy Rings: the ways in that this wave (or the next) uses. */
export function ringWays(s) {
  const groups = s.level.waves[s.phase === 'wave' || s.wave >= s.waves ? s.wave - 1 : s.wave] ?? [];
  return s.path.routes.map((_, i) => i).filter((i) => groups.some((g) => (g[3] ?? i) === i));
}
/** The wind in this wave (or the next, while you build): { force, turns }. */
export function windOf(s) {
  const v = s.level.winds?.[Math.max(0, s.phase === 'wave' || s.wave >= s.waves ? s.wave - 1 : s.wave)] ?? 0;
  const n = (typeof v === 'number' ? v : v.turn) * (s.flipX ? -1 : 1);
  return { force: n || 0, turns: typeof v !== 'number' };
}
/** The wind right now, in notches: a turning wind swings right round every so often. */
export function windNow(s) {
  const { force, turns } = windOf(s);
  return turns && s.phase === 'wave' ? force * Math.cos(s.waveT / 4) : force;
}
/** Where an ordinary ant floats down (and the way it floats back up) in this wind, as points. */
function fallTrail(s) {
  const pts = [], h = 0.25;
  const f = windOf(s), force = f.turns ? 0 : f.force;
  const a = { x: s.hill.x, y: s.hill.y, dir: 1 };
  const down = ANTS.worker.speed * (s.level.speed ?? 1) * h;
  for (let k = 0; k < 400; k++) {
    pts.push({ x: a.x, y: a.y, dir: a.dir });
    if (floatOn(s, a, down, force * h)) { if (a.dir < 0) break; a.dir = -1; }
  }
  return pts;
}
/** Float an ant: len px down (or up), and sideways with the wind. True when it lands (or is home). */
function floatOn(s, a, len, blow) {
  // (across a wide screen there's more room to miss, so they take longer about it)
  const slow = s.tall ? 1 : 0.72;
  const dy = len * slow * (s.H / (ROWS * TILE)) * a.dir, end = a.dir > 0 ? s.basket.y : s.hill.y;
  const left = end - a.y;
  const x0 = a.x;
  if (Math.abs(dy) >= Math.abs(left) || left * a.dir <= 0) { a.y = end; if (a.dir > 0) a.x = s.basket.x; return true; }
  // Near the bottom it steers for the basket.
  if (a.dir > 0 && a.y > s.H * 0.66) a.x += (s.basket.x - a.x) * (dy / left);
  else a.x += blow * slow * WIND * (s.W / (COLS * TILE)) * (0.7 + ((a.id ?? 0) * 0.618 % 1) * 0.6);
  a.x = Math.max(TILE * 0.4, Math.min(s.W - TILE * 0.4, a.x));
  a.y += dy;
  a.hx = Math.max(-1, Math.min(1, (a.x - x0) / Math.max(0.01, Math.abs(dy))));
  a.hy = a.dir;
  return false;
}

/** The Pop-Up Cake: which layer is this tile on (0: the ground)? */
export const layerAt = (s, c, r) => s.heights?.get(`${c},${r}`) ?? 0;
/** How high up is this spot, in layers? (part way, on the stairs) */
export function groundAt(s, x, y) {
  if (!s.heights) return 0;
  const [c, r] = cellAt(x, y), way = s.stairs.get(`${c},${r}`), h = layerAt(s, c, r);
  return way ? h - 0.5 - ((x / TILE - c - 0.5) * way[0] + (y / TILE - r - 0.5) * way[1]) : h;
}
/** Can you step from one tile to the next one? Up and down only by the stairs, and not off the side of them. */
export function joined(s, c, r, x, y) {
  if (!s.heights) return true;
  const a = s.stairs.get(`${c},${r}`), b = s.stairs.get(`${x},${y}`);
  if (a && b) return false;
  if (b) return joined(s, x, y, c, r);
  if (a) { // off the bottom to the layer below, or off the top to its own
    const h = layerAt(s, c, r), to = layerAt(s, x, y);
    return (x - c === a[0] && y - r === a[1] && to === h - 1) || (x - c === -a[0] && y - r === -a[1] && to === h);
  }
  const h = layerAt(s, c, r);
  return h === layerAt(s, x, y) && (c === x || r === y || (layerAt(s, x, r) === h && layerAt(s, c, y) === h && !s.stairs.has(`${x},${r}`) && !s.stairs.has(`${c},${y}`)));
}

/** Big and Small: what this tile does to things: 1 makes them big, -1 small, 0 neither. */
export const sizeAt = (s, c, r) => (s.grow?.has(`${c},${r}`) ? 1 : s.shrink?.has(`${c},${r}`) ? -1 : 0);
const HP_FOR = { '-1': SMALL_HP, 0: 1, 1: BIG_HP };
/** An ant walks over a patch: big or small, from now on (or until the next one). */
function resize(s, a, size) {
  const k = HP_FOR[size] / HP_FOR[a.size ?? 0];
  a.size = size;
  a.hp *= k; a.max *= k;
  s.events.push({ type: 'size', size, id: a.id, x: a.x, y: a.y });
}
/** A caramel pot's sticky reach, where it stands. */
export const spread = (s, t) => statsFor(t.kind, t.level).range * footing(s, t);
/** How much further (or less far) a tower reaches because of what it stands on. */
function footing(s, t) {
  if (!s.grow && !s.heights) return 1;
  const [c, r] = cellAt(t.x, t.y), z = sizeAt(s, c, r);
  return (z > 0 ? BIG_REACH : z < 0 ? SMALL_REACH : 1) * (1 + HIGH_REACH * layerAt(s, c, r));
}

/** Is this spot under an umbrella? */
export const dry = (s, t) => t.kind === 'umbrella' || s.towers.some((u) => u.kind === 'umbrella' && gap(s, u, t) <= statsFor('umbrella', u.level).range);
/** Is it raining (Melting Rain)? */
export const raining = (s) => Boolean(s.level.melt) && s.phase === 'wave' && s.waveT % s.level.melt.every > s.level.melt.every - s.level.melt.lasts;

/** Lift-Off: is the gravity off? */
export const floating = (s) => Boolean(s.level.floaty) && s.phase === 'wave' && s.waveT % s.level.floaty.every > s.level.floaty.every - s.level.floaty.lasts;
/** The Sugar Rocket test-fires: every ant on the ground is hurried along. */
function puff(s) {
  for (const a of s.ants) if (!isUnder(s, a) && !isAir(s, a) && !a.trip) a.d = Math.max(0, Math.min(routeLength(s, a), a.d + a.dir * PUFF_PUSH));
  s.events.push({ type: 'puff', x: s.hill.x, y: s.hill.y });
}

/** Melting Rain: every lollipop out in it melts. */
function melt(s, h) {
  const wet = raining(s);
  if (wet !== Boolean(s.wet)) { s.wet = wet; s.events.push({ type: 'shower', on: wet }); }
  if (!wet) return;
  for (const t of [...s.towers]) {
    if (t.kind !== 'lollipop' || dry(s, t)) continue;
    t.melt = (t.melt ?? 0) + h / MELT_SECS;
    if (t.melt < 1) continue;
    t.melt = 0;
    if (t.level > 1) { t.spent -= TOWERS.lollipop.cost * t.level; t.level -= 1; } else s.towers = s.towers.filter((o) => o !== t);
    s.events.push({ type: 'melted', gone: !s.towers.includes(t), x: t.x, y: t.y });
  }
}

/** Snail Town: the giant snail slides along with your towers, and slime dries. */
function snailTown(s, h) {
  const q = s.ride, L = Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y);
  q.d += q.dir * RIDE_SPEED * h;
  if (q.d >= L) { q.d = L; q.dir = -1; } else if (q.d <= 0) { q.d = 0; q.dir = 1; }
  q.x = q.a.x + (q.b.x - q.a.x) * (q.d / L);
  q.y = q.a.y + (q.b.y - q.a.y) * (q.d / L);
  for (const t of s.towers) if (t.c >= RIDE) Object.assign(t, ridePoint(s, t.c - RIDE));
  for (const [k, left] of s.slime) { if (left <= h) { s.slime.delete(k); s.slimeV++; } else s.slime.set(k, left - h); }
  for (const a of s.ants) {
    if (!ANTS[a.kind].snail) continue;
    const k = cellOf(s, a).join();
    if (!s.slime.has(k)) s.slimeV++;
    s.slime.set(k, SLIME_SECS);
  }
}
/** Where the giant snail's i-th tower spot is now. */
export const ridePoint = (s, i) => ({ x: s.ride.x + (i ? 1 : -1) * RIDE_GAP, y: s.ride.y });

/** The ground tips up: the path crumbles, and your towers are left standing where they were. */
function tipOver(s) {
  openUp(s);
  s.events.push({ type: 'tip', x: s.W / 2, y: s.H / 2 });
}

/** Slimy tiles are quicker, so they count as shorter. */
const slick = (s, c, r) => (s.slime?.size && s.slime.has(`${c},${r}`) ? 1 / SLIME_FAST : 1);
/** What a tile counts as, in tiles: wading takes longer, and clever ants would rather not go where it went badly. */
const toll = (s, c, r, heat) => slick(s, c, r) * (s.ford && wading(s, c, r) ? FORD_COST : 1) * (heat ? 1 + heat[r * s.cols + c] : 1);
/** How long a step to the next tile is, in tiles (on a round world some tiles are narrower). */
const stride = (s, dc, dr, r) => (s.globe ? Math.hypot(dc * (widthAt(s, (r + 0.5) * TILE) + widthAt(s, (r + dr + 0.5) * TILE)) / 2, dr) : dc && dr ? Math.SQRT2 : 1);
/** How far apart two tiles are, in px. */
const cellGap = (s, c, r, x, y) => gap(s, { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE }, { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
const NEAR = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

/**
 * How far every tile is from the nearest of these goals, in tiles. mode:
 * 'walk' (towers are in the way), 'chew' (towers can be got through, slowly)
 * 'small' (tiny ants: they squeeze between towers that touch at the corners)
 * or 'hop' (towers and layers don't matter). Rocks always do. Nobody else
 * squeezes between two things that touch at the corners.
 */
function distances(s, goals, mode, extra = null, heat = s.heat) {
  if (s.craters) return leaps(s, goals, extra);
  const { cols, rows } = s;
  const tower = new Uint8Array(cols * rows), rock = new Uint8Array(cols * rows);
  for (const t of s.towers) if (t.c < RIDE && !passable(t) && !(mode === 'over' && wallish(t))) tower[t.r * cols + t.c] = 1;
  if (extra) tower[extra[1] * cols + extra[0]] = 1;
  for (const [c, r] of s.rockList) rock[r * cols + c] = 1;
  for (const k of [...(s.voids ?? []), ...(s.water ?? [])]) { const [c, r] = k.split(','); rock[r * cols + +c] = 1; }
  const shut = (i) => rock[i] || (mode !== 'hop' && mode !== 'small' && tower[i]);
  const dist = new Float64Array(cols * rows).fill(Infinity);
  const queue = [];
  for (const [c, r] of goals) { dist[r * cols + c] = 0; queue.push([c, r]); }
  while (queue.length) {
    const [c, r] = queue.shift();
    const i = r * cols + c;
    const far = farEnd(s, c, r);
    if (far && dist[i] + 1 < dist[far[1] * cols + far[0]] - 1e-9) { dist[far[1] * cols + far[0]] = dist[i] + 1; queue.push(far); }
    for (const [dc, dr] of NEAR) {
      const to = tileAt(s, c + dc, r + dr);
      if (!to) continue;
      const [x, y] = to;
      const j = y * cols + x;
      if (rock[j] || ((mode === 'walk' || mode === 'small' || mode === 'over') && tower[j])) continue;
      if (mode !== 'hop' && !joined(s, c, r, x, y)) continue;
      const diag = dc && dr;
      if (diag && (shut(r * cols + x) || shut(y * cols + c) || (mode === 'chew' && (tower[i] || tower[j])))) continue;
      const d = dist[i] + stride(s, dc, dr, r) * toll(s, c, r, heat) + (mode === 'chew' && tower[i] ? WALL_COST : 0);
      if (d < dist[j] - 1e-9) { dist[j] = d; queue.push([x, y]); }
    }
  }
  return dist;
}

/** The big boards, with the basket empty: the tiles with dropped candy on, as 'c,r c,r' ('' if there's still candy to fetch). */
const hunting = (s) => (!s.level.wits || s.candies || !s.loose.length ? '' : s.loose.map((l) => cellAt(l.x, l.y)).filter(([c, r]) => !isRock(s, c, r) && !blockOn(s, c, r)).join(' '));
/** Every way across the open ground, worked out again whenever a tower comes or goes. */
function flow(s) {
  const f = s.flow;
  if (f && f.towers === s.towers && f.n === s.towers.length && f.rocks === s.rockList && f.slimeV === s.slimeV && f.holeV === s.holeV && f.mapV === s.mapV && f.hunt === hunting(s) && f.wave === (s.level.fall || s.heights || s.globe ? `${s.wave}${s.phase}` : 0)) return f;
  const cells = (ps) => ps.map((p) => cellAt(p.x, p.y));
  // (the basket's empty: they go looking for any candy that got dropped)
  const hunt = hunting(s);
  const out = hunt ? hunt.split(' ').map((k) => k.split(',').map(Number)) : cells(goalsOf(s)), home = cells(s.hills);
  // (each map is only worked out when somebody needs it)
  const make = (goals, heat = s.heat) => {
    const maps = {};
    const map = (mode) => (maps[mode] ??= distances(s, goals, mode, null, heat));
    return { get walk() { return map('walk'); }, get chew() { return map('chew'); }, get hop() { return map('hop'); }, get small() { return map('small'); }, get over() { return map('over'); } };
  };
  s.flow = { towers: s.towers, n: s.towers.length, rocks: s.rockList, slimeV: s.slimeV, holeV: s.holeV, mapV: s.mapV, hunt, wave: s.level.fall || s.heights || s.globe ? `${s.wave}${s.phase}` : 0, out: null, home: null, heat: s.heat };
  // (not everybody dares to wade: the rest go the long way round)
  if (s.ford?.open) {
    const dry = s.heat ? s.heat.slice() : new Float32Array(s.cols * s.rows);
    for (const [c, r] of s.ford.tiles) dry[r * s.cols + c] += 40;
    Object.assign(s.flow, { heat: dry, wadeOut: make(out), wadeHome: make(home) });
  }
  s.flow.out = make(out, s.flow.heat); s.flow.home = make(home, s.flow.heat);
  if (s.level.fall) {
    const pts = fallTrail(s), seen = new Map();
    for (const p of pts) { const c = cellAt(p.x, p.y); seen.set(c.join(), c); }
    s.trails = [{ cells: [...seen.values()], pts, shut: false }];
    s.path.cells = s.trails[0].cells;
    return s.flow;
  }
  s.trails = home.map((from) => trailFrom(s, from, 0, s.flow.out, s.flow.heat));
  if (s.flow.wadeOut) for (const [i, from] of home.entries()) {
    const wade = trailFrom(s, from, 0, s.flow.wadeOut, s.heat);
    if (wade.cells.some((c) => wading(s, ...c)) && !s.trails[i].cells.some((c) => wading(s, ...c))) s.trails.push(wade);
  }
  if (s.globe) for (const from of home) { // (both ways round are as short: show both)
    const one = s.trails.find((q) => q.cells[0] === from), two = trailFrom(s, from, 2);
    if (one.cells[1]?.join() !== two.cells[1]?.join()) s.trails.push(two);
  }
  if (s.heights || s.globe) { // only from the anthills that this wave (or the next) comes out of
    const groups = s.level.waves[s.phase === 'wave' || s.wave >= s.waves ? s.wave - 1 : s.wave];
    if (groups.length && groups.every((g) => g[3] != null)) s.trails = s.trails.filter((q) => groups.some((g) => home[g[3]] === q.cells[0]));
  }
  s.path.cells = s.trails.flatMap((t) => t.cells);
  if (s.craters) s.path.cells = s.trails.flatMap((t) => t.cells.flatMap((p, i) => { // (and the tiles they sail over)
    const q = t.cells[i + 1] ?? p, n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1])));
    return Array.from({ length: n }, (_, k) => [Math.round(p[0] + (q[0] - p[0]) * k / n), Math.round(p[1] + (q[1] - p[1]) * k / n)]);
  }));
  return s.flow;
}

/** The next tile from (c, r) down one of those maps (n: which way to lean when two are as good). */
function downhill(s, map, mode, c, r, n = 0, heat = s.heat) {
  if (s.craters) return nextLeap(s, map, c, r, n);
  const { cols } = s;
  const shut = (x, y) => isRock(s, x, y) || (mode !== 'hop' && Boolean(blockOn(s, x, y, mode)));
  const stuck = shut(c, r); // (a tower was put down right on top of it: any way out will do)
  let best = null, score = Infinity;
  const far = farEnd(s, c, r);
  if (far && Number.isFinite(map[far[1] * cols + far[0]])) { best = far; score = map[far[1] * cols + far[0]] + 1; }
  for (let k = 0; k < NEAR.length; k++) {
    const [dc, dr] = NEAR[(k + n) % NEAR.length];
    const to = tileAt(s, c + dc, r + dr);
    if (!to) continue;
    const [x, y] = to;
    if (mode !== 'hop' && !joined(s, c, r, x, y)) continue;
    const wall = mode === 'chew' && blockOn(s, x, y), squeeze = mode === 'small';
    if (dc && dr && !stuck && (squeeze ? isRock(s, x, r) || isRock(s, c, y) : shut(x, r) || shut(c, y) || wall)) continue;
    const d = map[y * cols + x] + stride(s, dc, dr, r) * toll(s, x, y, heat) + (wall ? WALL_COST : 0);
    if (d < score - 1e-6) { score = d; best = [x, y]; }
  }
  return best;
}

/** The way an ant would walk from here to the basket now, tile by tile. shut: true if it has to chew through. */
function trailFrom(s, from, n = 0, out = s.flow.out, heat = s.heat) {
  const { walk } = out;
  const clear = Number.isFinite(walk[from[1] * s.cols + from[0]]);
  const cells = [from];
  for (let k = 0; k < s.cols * s.rows; k++) {
    const [c, r] = cells[cells.length - 1];
    if (walk[r * s.cols + c] === 0 || goalsOf(s).some((b) => cellAt(b.x, b.y).join() === `${c},${r}`)) break;
    const next = downhill(s, clear ? walk : out.chew, clear ? 'walk' : 'chew', c, r, n, heat);
    if (!next) break;
    cells.push(next);
  }
  return { cells, shut: !clear };
}
/** Open ground: the way the ants will go, one trail per anthill: { cells, shut }. */
export const openTrails = (s) => { if (!s.open) return []; flow(s); return s.trails; };
/** How long the shortest way in is (from the anthill furthest off) with one more tower at (c, r); Infinity if that shuts any out. */
export function trailWith(s, c, r) {
  const d = distances(s, goalsOf(s).map((b) => cellAt(b.x, b.y)), 'walk', c == null ? null : [c, r]);
  return Math.max(...s.hills.map((p) => { const h = cellAt(p.x, p.y); return d[h[1] * s.cols + h[0]]; }));
}

/** Does this ant walk the open ground (not a path, and not the air)? */
const roams = (s, a) => Boolean(s.open) && !ANTS[a.kind].fly;
const cellOf = (s, a) => { const [c, r] = cellAt(wrapX(s, a.x), wrapY(s, a.y)); return [Math.max(0, Math.min(s.cols - 1, c)), Math.max(0, Math.min(s.rows - 1, r))]; };

/** How this ant gets about: hopping, squeezing or just walking. */
const footwork = (s, a) => (over(a) || floating(s) ? 'hop' : ANTS[a.kind].climbs || ANTS[a.kind].rams ? 'over' : a.size < 0 ? 'small' : 'walk');

/** The builders' way to the river's edge. */
function siteFlow(s) {
  const base = flow(s);
  if (s.site?.base !== base) { const walk = distances(s, [s.planks.site], 'walk'); s.site = { base, walk, chew: distances(s, [s.planks.site], 'chew') }; }
  return s.site;
}
/** Walk an ant len px across open ground. True when it gets where it was going. */
function roam(s, a, len) {
  if (s.craters) return leap(s, a, len);
  const all = flow(s), toBasket = (a.dir > 0) === !a.fooled;
  let f = toBasket ? all.out : all.home, heat = all.heat;
  if (all.wadeOut && hash01(a.id) < WADERS + WADERS_MORE * (s.wave - s.ford.after - 1)) { f = toBasket ? all.wadeOut : all.wadeHome; heat = s.heat; }
  if (ANTS[a.kind].scout && s.scouting) { f = planFlow(s).out; heat = s.heatNext; }
  if (ANTS[a.kind].builds && a.dir > 0 && s.planks && !s.planks.done) f = siteFlow(s);
  const hops = over(a) || floating(s), way = footwork(s, a);
  const bridgeUp = (c, r) => Boolean(s.bridge?.up) && s.bridge.keys.has(`${c},${r}`) && !s.bridge.keys.has(cellOf(s, a).join());
  for (let k = 0; k < 12 && len > 0; k++) {
    const [c, r] = cellOf(s, a);
    // (something was just built in its way: think again)
    if (a.to && ((!hops && blockOn(s, a.to.c, a.to.r, way)) || bridgeUp(a.to.c, a.to.r))) a.to = null;
    if (!a.to) {
      const i = r * s.cols + c;
      let mode = way;
      let next = downhill(s, f[mode], mode, c, r, a.id, heat);
      if (!next) { mode = 'chew'; next = downhill(s, f.chew, mode, c, r, a.id, heat); }
      if (f.walk[i] === 0) return true;
      if (!next) return false;
      if (bridgeUp(...next)) { a.hx = Math.sign(next[0] - c); a.hy = Math.sign(next[1] - r); a.waiting = true; return false; }
      // Into the swirl, and out of the other end.
      const far = farEnd(s, c, r);
      if (far && same(next, ...far)) {
        const was = { x: a.x, y: a.y };
        a.x = (far[0] + 0.5) * TILE; a.y = (far[1] + 0.5) * TILE;
        s.events.push({ type: 'warp', x: was.x, y: was.y, tx: a.x, ty: a.y });
        continue;
      }
      const wall = !hops && blockOn(s, ...next, way);
      if (wall) {
        // Shut in: chew through (one ant at a time; the others wait behind it).
        const to = delta(s, { x: c * TILE, y: r * TILE }, { x: next[0] * TILE, y: next[1] * TILE });
        a.hx = Math.sign(to.dx); a.hy = Math.sign(to.dy);
        if (!wall.chewer) {
          a.chew = { tower: wall.id, t: CHEW_SECS, wall: true };
          wall.chewer = a.id;
          wall.chewed = 0;
          s.events.push({ type: 'chew', x: wall.x, y: wall.y, wall: true });
        }
        return false;
      }
      // (not all in one line: each keeps a bit to its own side)
      const goal = f.walk[next[1] * s.cols + next[0]] === 0 || farEnd(s, ...next) !== null;
      const side = goal ? 0 : ((a.id * 0.618) % 1 - 0.5) * TILE * 0.4, side2 = goal ? 0 : ((a.id * 0.383) % 1 - 0.5) * TILE * 0.4;
      a.to = { c: next[0], r: next[1], x: (next[0] + 0.5) * TILE + side, y: (next[1] + 0.5) * TILE + side2, goal };
    }
    const { dx, dy } = delta(s, a, a.to), wide = widthAt(s, a.y), far = Math.hypot(dx * wide, dy);
    if (far > 0.01) { a.hx = (dx * wide) / far; a.hy = dy / far; }
    if (far > len) { a.x = wrapX(s, a.x + (a.hx * len) / wide); a.y = wrapY(s, a.y + a.hy * len); return false; }
    a.x = a.to.x; a.y = a.to.y;
    len -= far;
    const there = a.to.goal && !farEnd(s, a.to.c, a.to.r);
    a.to = null;
    if (there) return true;
  }
  return false;
}

/** Big or hard-shelled: hard to push about. */
const heavy = (a) => grand(a) || Boolean(ANTS[a.kind].snail || ANTS[a.kind].armour);
/** Push an ant back the way it came (rain, or a fan), never through a tower or a rock. */
export function shove(s, a, len) {
  if (!roams(s, a)) { a.d = Math.max(0, Math.min(routeLength(s, a), a.d - a.dir * len)); return; }
  if (s.craters) { // (only in mid-leap: it's blown right back to where it jumped from, but not every time)
    if (!aloft(a) || a.gusted || heavy(a)) return;
    a.leap = { from: a.leap.to, to: a.leap.from }; a.k = 1 - a.k; a.gusted = 3;
    return;
  }
  if (a.fling || a.sling) return;
  if (s.level.fall) { a.y = Math.max(s.hill.y, Math.min(s.basket.y, a.y - a.dir * len * (s.H / (ROWS * TILE)))); return; }
  for (; len > 0; len -= 6) {
    const k = Math.min(6, len);
    const x = wrapX(s, a.x - ((a.hx ?? 0) * k) / widthAt(s, a.y)), y = wrapY(s, a.y - (a.hy ?? 0) * k);
    const [c, r] = cellAt(x, y);
    if ((!s.globe && (x < 4 || x > s.W - 4)) || (s.globe !== 'donut' && (y < 4 || y > s.H - 4)) || isRock(s, c, r) || (!floating(s) && blockOn(s, c, r)) || (s.bridge?.up && s.bridge.keys.has(`${c},${r}`))) break;
    const from = cellOf(s, a);
    if ((from[0] !== c || from[1] !== r) && !joined(s, ...from, c, r)) break;
    a.x = x; a.y = y;
  }
  a.to = null;
}

/** Where the baskets are: the end of every route on the ground (Two Baskets has two). */
function basketsOf(s) {
  const out = [];
  for (const rt of s.path.routes) {
    if (rt.air || rt.under) continue;
    const p = rt.points[rt.points.length - 1];
    if (!out.some((q) => q.x === p.x && q.y === p.y)) out.push(p);
  }
  return out;
}

/** Night and Day: is it night (for this wave, or the next one while building)? */
export const isNight = (s) => s.dark > 0 || Boolean(s.level.night) && (s.level.raid || s.level.night === 'all' || (s.phase === 'wave' ? s.wave : s.wave + 1) % 2 === 0);
/** One Side Only: can towers go on this tile's side? (the left half, as the level is drawn) */
export function inZone(s, c, r) {
  if (!s.level.zone) return true;
  let oc = s.tall ? r : c;
  if (s.flipX) oc = COLS - 1 - oc;
  return s.level.zone === 'left' ? oc < COLS / 2 : oc >= COLS / 2;
}
/** Which towers this level lets you build. */
export const towerKinds = (s) => (s.level.noBuild ? [] : (s.open && s.level.tipOnly) || seaKinds(s) || toyKinds(s) || songKinds(s) || feastKinds(s) || plainKinds(s) || (s.level.only ?? CLASSIC));
/** How many more towers may be built (Infinity when the level has no cap). */
export const towersLeft = (s) => (s.level.most ? Math.max(0, s.level.most - s.towers.length) : Infinity);

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** A point d px along a route (the first, unless you say) from its anthill. */
export function pointAt(s, d, route = 0) {
  const rt = s.path.routes[route] ?? s.path.routes[0];
  const { points, seg } = rt;
  d = Math.max(0, Math.min(rt.length, d));
  let i = 1;
  while (i < seg.length - 1 && seg[i] < d) i++;
  const a = points[i - 1], b = points[i];
  const k = seg[i] === seg[i - 1] ? 0 : (d - seg[i - 1]) / (seg[i] - seg[i - 1]);
  const far = rt.smooth && (Math.hypot(b.x - a.x, b.y - a.y) || 1); // (a curve goes every which way)
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: far ? (b.x - a.x) / far : Math.sign(b.x - a.x), dy: far ? (b.y - a.y) / far : Math.sign(b.y - a.y) };
}
/** What's asked about each kind of ant most often, all in one place (it's asked millions of times). walks: it just goes along the path; bee: it just flies. */
const KNOWN = new Map();
function known(kind) {
  let k = KNOWN.get(kind);
  if (!k) { const A = ANTS[kind] ?? {}; KNOWN.set(kind, k = { walks: !(A.pod || A.sea || A.toy || A.drop || A.paper || A.dream || A.wings || A.crew), bee: Boolean(A.wings) && !(A.pod || A.sea || A.toy || A.drop || A.paper || A.dream), sea: Boolean(A.sea), burrow: Boolean(A.burrow), sneaky: Boolean(A.sneaky) }); }
  return k;
}
export function antAt(s, a) {
  if (!a.trip && !s.open && !s.level.plain) { const k = known(a.kind); if (k.walks) return pointAt(s, a.d, a.route ?? 0); if (k.bee) return beeAt(s, a); }
  return s.level.plain && !a.trip ? plainAt(s, a, pointAt(s, a.d, a.route ?? 0)) : ANTS[a.kind]?.pod ? skyAt(a) : a.trip ? tripAt(a) : roams(s, a) ? { x: a.x, y: a.y, dx: (a.hx ?? 0) * a.dir, dy: (a.hy ?? 0) * a.dir } : ANTS[a.kind]?.sea || ANTS[a.kind]?.toy || ANTS[a.kind]?.drop || ANTS[a.kind]?.paper || ANTS[a.kind]?.dream ? seaAt(s, a) : ANTS[a.kind]?.wings ? beeAt(s, a) : ANTS[a.kind]?.crew ? critterAt(s, a) : pointAt(s, a.d, a.route ?? 0);
}
/** Where the King Ant is on his coffee trip (k: 0 on the path, 1 at the coffee). */
function tripAt(a) {
  const { from, to, k, phase } = a.trip;
  const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const way = phase === 'back' ? -1 : 1; // facing where he's walking (dir is 1 on a trip)
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, dx: ((to.x - from.x) / len) * way, dy: ((to.y - from.y) / len) * way };
}
/** Is this an unstoppable ant (the King Ant)? */
export const unstoppable = (a) => Boolean(ANTS[a.kind].unstoppable);
/** How long the route an ant is on is. */
export const routeLength = (s, a) => (s.path.routes[a.route ?? 0] ?? s.path.routes[0]).length;

// ---- Building ----------------------------------------------------------------------------------

export const cellAt = (x, y) => [Math.floor(x / TILE), Math.floor(y / TILE)];
export const towerOn = (s, c, r) => s.towers.find((t) => t.c === c && t.r === r) ?? null;

export const isRock = (s, c, r) => Boolean(s.rocks?.has(`${c},${r}`) || s.voids?.has(`${c},${r}`) || s.water?.has(`${c},${r}`));

// ---- Moon Hop ----------------------------------------------------------------------------------------

export const LEAP = 3.5;          // how far a leap can go, in tiles
const CROUCH = 24;                // the breather between leaps, in px of walking
export const isCrater = (s, c, r) => Boolean(s.craters?.some((p) => p[0] === c && p[1] === r));
/** Is this ant up in the air, in the middle of a leap (or a burp)? */
export const aloft = (a) => inAir(a) || Boolean(a.fling) || (a.leap && a.k > 0.08 && a.k < 0.92) || false;
/** How far every crater is from a goal, leap by leap. A plugged one can be left, but not landed on. */
function leaps(s, goals, extra) {
  const nodes = [...s.craters, ...[...s.hills, ...s.baskets].map((p) => cellAt(p.x, p.y))];
  const dist = new Float64Array(s.cols * s.rows).fill(Infinity), at = ([c, r]) => r * s.cols + c;
  const plugged = (p) => Boolean(towerOn(s, ...p)) || (extra && extra[0] === p[0] && extra[1] === p[1]);
  const queue = goals.map((p) => { dist[at(p)] = 0; return p; });
  while (queue.length) {
    const p = queue.shift();
    for (const q of nodes) {
      const far = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!far || far > LEAP || dist[at(p)] + far >= dist[at(q)] - 1e-9) continue;
      dist[at(q)] = dist[at(p)] + far;
      if (!plugged(q)) queue.push(q);
    }
  }
  return dist;
}
/** The next crater on the way (n: which one when two are as good). */
function nextLeap(s, map, c, r, n = 0) {
  const nodes = [...s.craters, ...[...s.hills, ...s.baskets].map((p) => cellAt(p.x, p.y))];
  let best = null, score = Infinity;
  for (let k = 0; k < nodes.length; k++) {
    const q = nodes[(k + n) % nodes.length], far = Math.hypot(q[0] - c, q[1] - r);
    if (!far || far > LEAP || towerOn(s, ...q)) continue;
    if (map[q[1] * s.cols + q[0]] + far < score - 1e-6) { score = map[q[1] * s.cols + q[0]] + far; best = q; }
  }
  return best;
}
/** Would plugging this crater leave any ant with nowhere to go? */
function cutsOff(s, c, r) {
  const d = leaps(s, s.baskets.map((p) => cellAt(p.x, p.y)), [c, r]);
  return ![...s.craters, ...s.hills.map((p) => cellAt(p.x, p.y))].every(([x, y]) => Number.isFinite(d[y * s.cols + x]));
}
/** One ant's go at leaping, len px. True when it gets where it was going. */
function leap(s, a, len) {
  for (let n = 0; n < 6 && len > 0; n++) {
    if (!a.leap) {
      a.wait = (a.wait ?? CROUCH * (0.4 + a.wob)) - len;
      if (a.wait > 0) return false;
      len = -a.wait; a.wait = CROUCH;
      const [c, r] = cellOf(s, a), next = nextLeap(s, flow(s)[a.dir > 0 ? 'out' : 'home'].walk, c, r, a.id);
      if (!next) return false;
      const goal = [...s.hills, ...s.baskets].some((p) => cellAt(p.x, p.y).join() === next.join());
      const side = goal ? 0 : ((a.id * 0.618) % 1 - 0.5) * 24, side2 = goal ? 0 : ((a.id * 0.383) % 1 - 0.5) * 24;
      a.leap = { from: { x: a.x, y: a.y }, to: { x: (next[0] + 0.5) * TILE + side, y: (next[1] + 0.5) * TILE + side2 } };
      a.k = 0;
    }
    const { from, to } = a.leap, far = Math.max(1, Math.hypot(to.x - from.x, to.y - from.y));
    a.hx = (to.x - from.x) / far; a.hy = (to.y - from.y) / far;
    const go = Math.min((1 - a.k) * far, len * 1.5);
    a.k += go / far; len -= go / 1.5;
    a.x = from.x + (to.x - from.x) * a.k; a.y = from.y + (to.y - from.y) * a.k;
    if (a.k < 0.999) return false;
    a.x = to.x; a.y = to.y; a.leap = null; a.k = 0;
    if (a.gusted) a.gusted -= 1;
    const [c, r] = cellOf(s, a);
    if (flow(s)[a.dir > 0 ? 'out' : 'home'].walk[r * s.cols + c] === 0) return true;
  }
  return false;
}

// ---- The Hungry Black Hole ---------------------------------------------------------------------------

export const GULP_REACH = 2.7 * TILE; // closer than this, and in they go
const WALTZ = [0, 1.7 * TILE, 2.2 * TILE, 2.9 * TILE]; // (for small ones: how far, by how many have merged)
const GULP_FULL = 9, GULP_TURN = 2.2, FLING_SECS = 0.9; // it burps by itself after this long; the arrow moves on this often
const newHole = (id, x, y, spots, reach) => ({ id, x, y, spots, reach, n: 1, mass: 1, t: id * 0.7, i: id % spots.length, full: 0, burps: 0 });
/** How many are in this one's tummy (or in all of them). */
export const inTummy = (s, g = null) => s.ants.filter((a) => a.tummy && (!g || a.tummy === g)).length;
/** Tap it: out they come, wherever the arrow points. */
export function tickle(s, g = s.gulps?.[0]) {
  if (!g || s.phase !== 'wave' || !inTummy(s, g)) return false;
  const to = g.spots[g.i], out = s.ants.filter((a) => a.tummy === g);
  out.forEach((a, i) => {
    a.tummy = null; a.sink = 1;
    const x = (to[0] + 0.5) * TILE + (hash01(a.id) - 0.5) * 36, y = (to[1] + 0.5) * TILE + (hash01(a.id * 7) - 0.5) * 36;
    a.k = 0; a.fling = { x, y, fx: g.x, fy: g.y, t: -Math.min(0.8, i * 0.05) };
  });
  g.full = 0; g.burps += 1;
  s.events.push({ type: 'burp', x: g.x, y: g.y, n: out.length, id: g.id });
  return true;
}
const hash01 = (n) => (n * 0.618034) % 1;
function blackHoles(s, h) {
  for (const g of s.gulps) {
    g.t += h;
    if (g.t >= GULP_TURN) { g.t = 0; g.i = (g.i + 1) % g.spots.length; }
    if (inTummy(s, g)) { g.full += h; if (g.full >= GULP_FULL) tickle(s, g); }
  }
  if (s.level.waltz) waltz(s, h);
}
/** They pull each other in, going gently round. The fullest pulls hardest, so where they meet is up to what they eat. */
const PULL = 1.6, MERGE_AT = 0.75 * TILE;
function waltz(s, h) {
  const hurry = s.wave >= s.level.waves.length - 2 ? 5 : 1 + s.wave * 0.12; // (all one by the last wave)
  const go = s.gulps.map((g) => {
    let x = 0, y = 0;
    for (const o of s.gulps) {
      if (o === g) continue;
      const dx = o.x - g.x, dy = o.y - g.y, far = Math.hypot(dx, dy) || 1;
      const v = PULL * hurry * (2 * o.mass / (g.mass + o.mass)) * (0.6 + 90 / far);
      x += v * (dx - dy * 0.6) / far; y += v * (dy + dx * 0.6) / far;
    }
    return [x, y];
  });
  s.gulps.forEach((g, i) => {
    const edge = g.reach * 0.9, near = (v, lo, hi) => (v < lo ? Math.min(lo, v + 12 * h) : v > hi ? Math.max(hi, v - 12 * h) : v);
    g.x = near(g.x + go[i][0] * h, edge, s.W - edge); g.y = near(g.y + go[i][1] * h, edge, s.H - edge);
  });
  for (const g of s.gulps) for (const o of s.gulps) {
    if (o === g || o.mass > g.mass || (o.mass === g.mass && o.id < g.id) || Math.hypot(o.x - g.x, o.y - g.y) > MERGE_AT) continue;
    const all = g.mass + o.mass;
    g.x += (o.x - g.x) * o.mass / all; g.y += (o.y - g.y) * o.mass / all;
    g.mass = all; g.n += o.n; g.reach = WALTZ[Math.min(g.n, 3)]; g.full = Math.min(g.full, o.full);
    for (const a of s.ants) { if (a.tummy === o) a.tummy = g; if (a.sling?.g === o) a.sling.g = g; }
    s.gulps = s.gulps.filter((q) => q !== o);
    s.events.push({ type: 'merge', x: g.x, y: g.y, left: s.gulps.length, id: g.id });
    return;
  }
}
// Each hole swallows an ant once on the way out and once on the way home: after that it's had enough of that one.
const hadEnough = (a, g) => a.ateDir === a.dir && a.ate.includes(g.id);
function enough(a, g) { if (a.ateDir !== a.dir) { a.ateDir = a.dir; a.ate = []; } a.ate.push(g.id); }
// Now and then one is going too fast to fall in: right round the hole, and hurled on its way.
const SLING_EVERY = 4, SLING_SECS = 1.5, SLING_OUT = 2 * TILE, SLING_NEAR = 1.6 * TILE;
export const slings = (a) => a.id % SLING_EVERY === 1;
/** Where a slingshot lands: a free tile a good way off, further along the way it was going. */
function slingSpot(s, a, g) {
  const f = flow(s)[a.dir > 0 ? 'out' : 'home'], spots = [];
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    const far = Math.hypot((c + 0.5) * TILE - g.x, (r + 0.5) * TILE - g.y) / TILE, left = f.walk[r * s.cols + c];
    if (far > 3.1 && far < 4.4 && left > 0 && Number.isFinite(left) && !isRock(s, c, r) && !towerOn(s, c, r)) spots.push([left, c, r]);
  }
  if (!spots.length) return null;
  spots.sort((p, q) => p[0] - q[0]);
  const [, c, r] = spots[(a.id >> 2) % Math.min(4, spots.length)];
  return { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE };
}
function startSling(s, a, g, r0, w0) {
  const to = slingSpot(s, a, g), end = SLING_OUT * g.reach / GULP_REACH;
  if (!to) return false;
  // It lets go where the way out points straight at the landing spot, after one whole turn at least.
  const out = Math.atan2(to.y - g.y, to.x - g.x) - Math.acos(end / Math.hypot(to.x - g.x, to.y - g.y));
  const more = (((out - w0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  a.sling = { g, t: 0, w0, r0, turn: Math.PI * 2 + more, to };
  enough(a, g); a.to = null; a.sink = 1;
  s.events.push({ type: 'sling', x: a.x, y: a.y });
  return true;
}
function swing(s, a, h) {
  const o = a.sling, g = o.g, close = SLING_NEAR * g.reach / GULP_REACH, end = SLING_OUT * g.reach / GULP_REACH;
  o.t += h;
  const k = Math.min(1, o.t / SLING_SECS), w = o.w0 + o.turn * k * (0.5 + 0.5 * k); // (faster and faster)
  const r = k < 0.5 ? o.r0 + (close - o.r0) * Math.sin(k * Math.PI) : close + (end - close) * (k * 2 - 1);
  a.x = g.x + Math.cos(w) * r; a.y = g.y + Math.sin(w) * r;
  a.hx = -Math.sin(w); a.hy = Math.cos(w); o.w = w; o.r = r;
  if (k < 1) return;
  a.sling = null;
  a.k = 0; a.fling = { ...o.to, fx: a.x, fy: a.y, t: 0, whee: true };
  s.events.push({ type: 'whee', x: a.x, y: a.y });
}

/** Going in, being inside, or flying out: true if it isn't walking. */
function gulped(s, a, h) {
  if (a.tummy) { a.x = a.tummy.x; a.y = a.tummy.y; return true; }
  if (a.sling) { swing(s, a, h); return true; }
  if (a.fling) {
    const f = a.fling, x0 = f.fx, y0 = f.fy;
    f.t += h;
    const k = Math.max(0, Math.min(1, f.t / FLING_SECS));
    a.x = x0 + (f.x - x0) * k; a.y = y0 + (f.y - y0) * k; a.k = k;
    if (k >= 1) { a.fling = null; a.to = null; }
    return true;
  }
  let g = null, far = Infinity;
  for (const q of s.gulps) { const d = Math.hypot(a.x - q.x, a.y - q.y); if (d < q.reach && d < far && !hadEnough(a, q)) { g = q; far = d; } }
  a.sink = 1; // (how small it looks, going in)
  if (!g) return false;
  const dx = a.x - g.x, dy = a.y - g.y;
  stopChew(s, a);
  if (slings(a) && startSling(s, a, g, far, Math.atan2(dy, dx))) return true;
  const r = Math.max(0, far - 62 * h), w = Math.atan2(dy, dx) + h * (1 + 110 / (far + 25));
  a.x = g.x + Math.cos(w) * r; a.y = g.y + Math.sin(w) * r; a.to = null; a.sink = r / g.reach;
  if (r < 14) { a.tummy = g; enough(a, g); g.mass += 0.04; a.x = g.x; a.y = g.y; s.events.push({ type: 'gulp', x: g.x, y: g.y, id: g.id }); }
  return true;
}

// ---- Wormholes ---------------------------------------------------------------------------------------

const same = (p, c, r) => p[0] === c && p[1] === r;
/** The other end of the swirl on this tile, if there is one. */
export function farEnd(s, c, r) {
  for (const o of s.holes ?? []) { if (same(o.a, c, r)) return o.b; if (same(o.b, c, r)) return o.a; }
  return null;
}
const swirly = (s, c, r) => Boolean(s.holes) && (farEnd(s, c, r) !== null || s.hops.some((p) => same(p, c, r)));
const isle = (s, c, r) => {
  const c0 = s.tall ? r : c, r0 = s.tall ? c : r, x = s.flipX ? COLS - 1 - c0 : c0, y = s.flipY ? ROWS - 1 - r0 : r0;
  return s.level.isles.findIndex(([a, b, d, e]) => x >= a && x <= d && y >= b && y <= e);
};
/** Can your swirl go here? (between waves, on its own island, on a free tile) */
export const canMoveHole = (s, c, r) => Boolean(s.holes) && s.phase === 'build' && isle(s, c, r) === 1 && canBuildHere(s, c, r, 'wafer');
export function moveHole(s, c, r) {
  if (!canMoveHole(s, c, r)) return false;
  s.holes[1].a = [c, r];
  s.holeV += 1;
  s.events.push({ type: 'holeMoved', x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
  return true;
}
/** After a wave, the swirl the ants pop out of hops somewhere else. */
function hopHole(s) {
  const to = s.hops[s.wave % s.hops.length];
  s.holes[0].b = to;
  s.holeV += 1;
  s.events.push({ type: 'holeHop', x: (to[0] + 0.5) * TILE, y: (to[1] + 0.5) * TILE });
}

/** The bigger boards: the ground round an anthill is too crumbly to build on (nest: how far, in tiles). */
export const tooNear = (s, c, r) => Boolean(s.level.nest) && s.hills.some((p) => Math.hypot(p.x - (c + 0.5) * TILE, p.y - (r + 0.5) * TILE) < s.level.nest * TILE);

/** Can a tower go on this tile? (grass, on the board, no rock, free; a jawbreaker goes on the path instead.) */
export function canBuildHere(s, c, r, kind) {
  if (s.feast) { const q = feastSpot(s, c, r); if (q != null) { if (!q || c >= PAD) return q; } }
  if (s.rings) return Boolean(s.rings[r]) && c >= 0 && c < s.rings[r].n && !towerOn(s, c, r);
  if (c >= RAFT) return Boolean(s.whirl) && c < RAFT + RAFTS && r === 0 && !towerOn(s, c, r);
  if (c >= RIDE) return Boolean(s.ride) && c < RIDE + 2 && r === 0 && !towerOn(s, c, r) && kind !== 'wafer';
  if (c < 0 || r < 0 || c >= s.cols || r >= s.rows) return false;
  if (s.land && !footed(s, c, r, kind)) return false;
  if (s.level.drop) { const q = dropSpot(s, c, r, kind); if (q != null) return q; } else if (s.level.paper) { if (paperSpot(s, c, r, kind) === false) return false; } else if (s.shut && !roomy(s, c, r)) return false;
  if (s.floatKeys && !s.floatKeys.has(`${c},${r}`)) return false;
  if (s.laneKeys?.has(`${c},${r}`) || s.stairs?.has(`${c},${r}`)) return false;
  if (kind === 'jawbreaker') return onPathSpot(s, c, r) && !s.level.noBuild && !towerOn(s, c, r);
  if (s.path.keys.has(`${c},${r}`) || onMailway(s, c, r)) return false;
  if (isRock(s, c, r) || inRiver(s, c, r) || swirly(s, c, r) || s.gulps?.[0].spots.some((p) => p[0] === c && p[1] === r)) return false;
  if (tooNear(s, c, r)) return false;
  if (s.planks && s.planks.site[0] === c && s.planks.site[1] === r) return false; // (that's where they work)
  if (s.wash && s.wash[0] === c && s.wash[1] === r) return false; // (that's where they climb out)
  if (isCrater(s, c, r) && !towerOn(s, c, r) && cutsOff(s, c, r)) return false;
  if (s.level.noBuild || !inZone(s, c, r)) return false;
  return !towerOn(s, c, r);
}

/** A path tile a jawbreaker may sit on: not by an anthill or a basket, and on the ground. */
export function onPathSpot(s, c, r) {
  if (!s.path.keys.has(`${c},${r}`)) return false;
  const { x, y } = spotOf(s, c, r);
  const ends = [...s.hills, ...(s.baskets ?? [s.basket])];
  return !ends.some((e) => Math.hypot(e.x - x, e.y - y) < TILE * 1.5);
}

export function build(s, kind, c, r) {
  if (!TOWERS[kind] || !towerKinds(s).includes(kind) || s.phase === 'won' || s.phase === 'lost') return false;
  if (!canBuildHere(s, c, r, kind) || s.sugar < TOWERS[kind].cost || towersLeft(s) < 1) return false;
  s.sugar -= TOWERS[kind].cost;
  const t = { id: nextId++, kind, c, r, ...spotOf(s, c, r), level: 1, spent: TOWERS[kind].cost, cool: 0.2, aim: 0 };
  if (kind === 'jawbreaker') t.uses = towerStats(kind, 1).uses;
  if (kind === 'gate') t.swings = swingsOf(t);
  if (kind === 'guard') post(s, t);
  if (kind === 'cookie' || kind === 'sign') t.left = towerStats(kind, 1).uses;
  if (s.feast && c >= PAD) Object.assign(t, seatAt(s, c - PAD)); else if (c >= RAFT) Object.assign(t, raftPoint(s, c - RAFT)); else if (c >= RIDE) Object.assign(t, ridePoint(s, c - RIDE));
  if (s.rings) Object.assign(t, seat(s, r, c));
  if (s.level.toy) fresh(t);
  if (s.level.drop) newKit(s, t);
  if (s.level.paper) newInk(s, t);
  if (s.level.dream) tuckIn(s, t);
  if (s.level.pod) hangUp(s, t);
  s.towers.push(t);
  if (s.level.song) tuneUp(s, t);
  if (s.open) flow(s);
  s.stats.built += 1;
  s.events.push({ type: 'build', kind, x: t.x, y: t.y });
  return t;
}

export function upgrade(s, t) {
  const cost = upgradeCost(t, s);
  if (cost == null || s.sugar < cost || s.phase === 'won' || s.phase === 'lost') return false;
  s.sugar -= cost;
  t.level += 1;
  t.spent += cost;
  if (t.kind === 'jawbreaker') t.uses += 2;
  if (t.kind === 'gate') t.swings += 2;
  if (t.kind === 'cookie' || t.kind === 'sign') t.left += 4;
  s.events.push({ type: 'upgrade', kind: t.kind, level: t.level, x: t.x, y: t.y });
  return true;
}

export function sell(s, t) {
  if (!s.towers.includes(t) || s.phase === 'won' || s.phase === 'lost') return 0;
  const back = sellValue(t, s);
  s.sugar += back;
  s.towers = s.towers.filter((o) => o !== t);
  s.events.push({ type: 'sell', x: t.x, y: t.y, sugar: back });
  return back;
}

// ---- Waves ----------------------------------------------------------------------------------------

export const canSendWave = (s) => s.phase === 'build' && s.wave < s.waves;

/** Send the next wave of ants. */
export function sendWave(s) {
  if (!canSendWave(s)) return false;
  for (const sp of [s.level.surprise ?? []].flat()) if (sp.wave === s.wave + 1 && !sp.early) surpriseHill(s, sp);
  if (s.level.swap === s.wave + 1) swapEnds(s);
  const scout = scoutNext(s);
  const groups = s.level.waves[s.wave];
  let at = 0;
  s.queue = [];
  // (more: a harder level sends more of each ant, closer together; never more bosses)
  const more = s.level.more ?? 1;
  for (const [kind, count0, gap0, route] of groups) {
    const boss = kind === 'queen' || ANTS[kind].boss;
    const count = boss ? count0 : Math.round(count0 * more), gap = boss ? gap0 : gap0 / more;
    for (let i = 0; i < count; i++) { s.queue.push({ kind, at, route }); at += gap; }
    at += 1;
  }
  // A scout goes first, and everybody waits for it.
  if (scout) s.queue.unshift({ kind: 'scout', at: 0, route: Math.max(0, s.plan.trails.findIndex((t) => t.cells.some((c) => !s.trails.some((o) => o.cells.some((d) => d.join() === c.join()))))) });
  else if (s.heatNext) { s.heat = s.heatNext; s.mapV = (s.mapV ?? 0) + 1; }
  s.scouting = scout;
  s.heldT = 0;
  s.wave += 1;
  s.waveT = 0;
  s.phase = 'wave';
  postRound(s);
  nightFall(s);
  newTide(s);
  newGame(s, s.pickRoute);
  newLeaf(s);
  newDusk(s);
  if (s.level.song) newSong(s);
  if (s.xmas) newDay(s);
  if (s.level.feast) newCourse(s);
  if (s.level.drop) newStream(s);
  if (isEndless(s)) { s.endT = 0; s.pack = 0; s.met = new Set(); }
  if (s.open) freshTools(s);
  s.events.push({ type: 'wave', wave: s.wave, of: s.waves, ants: s.queue.length, horde: isHorde(s) });
  return true;
}

/** What's coming next: [{ kind, count }] for the next wave (for the HUD). */
export function nextWave(s) {
  const groups = s.level.waves[s.wave];
  if (!groups) return [];
  const by = scoutNext(s) ? { scout: 1 } : {};
  const more = s.level.more ?? 1;
  for (const [kind, count] of groups) by[kind] = (by[kind] ?? 0) + (kind === 'queen' || ANTS[kind].boss ? count : Math.round(count * more));
  return Object.entries(by).map(([kind, count]) => ({ kind, count }));
}

// ---- The clock -------------------------------------------------------------------------------------

export function step(s, dt) {
  s.time += dt;
  if (s.level.pod && s.phase === 'build') podRest(s, dt);
  if (s.level.song && s.phase === 'build') songRest(s, dt);
  if (s.level.feast && s.phase === 'build') feastRest(s, dt);
  let left = dt;
  while (left > 0 && (s.phase === 'wave' || s.phase === 'raid')) {
    const h = Math.min(1 / 60, left);
    left -= h;
    tick(s, h);
  }
}

function newAnt(s, kind, route, d = 0) {
  const hp = antHp(s, kind);
  return { id: nextId++, kind, hp, max: hp, d, dir: 1, route, carry: 0, slow: 1, hit: 0, blown: 0, wob: (nextId * 0.37) % 1, bites: ANTS[kind].bites ?? 0, chew: null, rest: 0, shield: ANTS[kind].shield ?? 0, age: 0, ...(ANTS[kind].wax && { wax: ANTS[kind].wax * (hp / ANTS[kind].hp) }), ...(ANTS[kind].balloon && { balloon: Math.round(ANTS[kind].balloon * (hp / ANTS[kind].hp)) }) };
}

/** An ant's hp on this level and wave: later waves and levels are tougher. */
export const antHp = (s, kind) => Math.round(guest(s, kind, 'hp') * s.level.tough * (1 + WAVE_TOUGHER * Math.max(0, s.wave - 1)) * braveOf(s) * swell(s));
/** Ant Raid: how much braver (tougher) the colony has got from its bonks. */
export const braveOf = (s) => (s.level.raid ? Math.min(RAID_BRAVE_MAX, 1 + RAID_BRAVE * (s.stats?.dizzy ?? 0)) : 1);

function tick(s, h) {
  if (!inSession(s)) s.waveT += h; // (everybody waits while the judge is stamping)
  if (s.level.raid) s.raidT += h;
  // Out of the anthill.
  if (isEndless(s)) { pourOut(s, h); if (holdLeft(s) === 0) { heldOut(s); return; } }
  if (s.scouting) { s.heldT += h; if (s.heldT > SCOUT_MOST) scouted(s, true, s.ants.find((a) => ANTS[a.kind].scout) ?? s.hill); }
  while (s.queue.length && s.queue[0].at <= s.waveT - (s.heldT ?? 0) + 1e-9 && !(s.scouting && s.queue[0].kind !== 'scout')) {
    const { kind, route: given, cost } = s.queue.shift();
    // Take turns down the routes (unless the wave says which); clever ants
    // pick a quieter route; flying ants take the air.
    const route = !s.level.plain && (ANTS[kind].fly || (ANTS[kind].wings && overhead(s))) ? airRoute(s) : given ?? chooseRoute(s);
    s.spawned += 1;
    const ant = newAnt(s, kind, route);
    if (s.open) Object.assign(ant, { x: s.path.routes[route].points[0].x, y: s.path.routes[route].points[0].y, hx: 0, hy: 0 });
    if (s.level.plain) { dressDown(ant); if (s.swap) kitOut(s, ant); } else if (ANTS[kind].wings) setOff(s, ant);
    if (s.level.sea) wetFeet(s, ant);
    if (s.level.toy) windUp(s, ant);
    if (s.level.dream) bedtime(s, ant);
    if (s.level.pod) { ant.route = route; ant.asked = given != null; takeOff(s, ant); }
    if (cost) ant.cost = cost;
    s.ants.push(ant);
    if (kind === 'tow' && !s.level.plain) { const b = newAnt(s, kind, route); setOff(s, b); yoke(ant, b); s.ants.push(b); }
    s.events.push({ type: 'spawn', kind, route });
  }
  if (s.level.rain) {
    s.rainT = (s.rainT ?? 0) + h;
    if (s.rainT >= s.level.rain) { s.rainT = 0; rain(s); }
  }
  if (s.level.puff) {
    s.puffT = (s.puffT ?? 0) + h;
    if (s.puffT >= s.level.puff) { s.puffT = 0; puff(s); }
  }
  if (s.level.floaty && floating(s) !== Boolean(s.adrift)) { s.adrift = !s.adrift; s.events.push({ type: 'gravity', on: !s.adrift }); }
  if (s.level.melt) melt(s, h);
  if (s.ride) snailTown(s, h);
  if (s.rings) turnRings(s, h);
  if (s.gulps) blackHoles(s, h);
  if (s.bridge) riverTime(s, h);
  if (s.level.plain) { plainTime(s, h); if (s.swap) { swapTime(s, h, (a) => hurt(s, a, 1e9)); if (hushedAll(s)) { s.stolen = s.goal; end(s, 'won', 'home'); return; } if (s.level.quieten) s.stolen = s.towers.filter((t) => t.quiet).length; } }
  if (!s.level.plain) knights(s, h);
  if (!s.level.plain) judges(s, h);
  if (!s.level.plain) dusty(s, h);
  nightTime(s, h);
  seaTime(s, h);
  toyTime(s, h);
  paperTime(s, h);
  dreamTime(s, h);
  if (s.level.song) songTime(s, h);
  if (s.xmas) xmasTime(s, h);
  if (s.level.feast) feastTime(s, h);
  if (s.level.pod) { podTime(s, h); if (skyLost(s)) { end(s, 'lost', 'stolen'); return; } }
  if (s.level.drop) { dropTime(s, h); if (s.stolen >= CANDIES) { end(s, 'lost', 'stolen'); return; } }
  couriers(s, h);
  decoys(s, h);
  royalty(s, h);
  if (s.level.empire) royalTime(s, h);
  if (!s.level.plain) lullabies(s, h);
  if (!s.level.pod) moveAnts(s, h);
  rollUp(s, h);
  evenUp(s);
  if (s.lobs.length) moveLobs(s, h);
  if (s.loose.length) relay(s);
  for (const t of [...s.towers]) fireTower(s, t, h);
  if (s.phase !== 'wave' && s.phase !== 'raid') return;
  moveShots(s, h);
  for (const a of s.ants) { a.hit = Math.max(0, a.hit - h); a.blown = Math.max(0, a.blown - h); }
  // Wave over?
  // (the King Ant never goes home: the wave is over without him)
  if (s.level.raid) return;
  if (s.phase === 'wave' && !isEndless(s) && !s.queue.length && !s.ants.some((a) => !unstoppable(a)) && (s.wave < s.waves || allStamped(s)) && !stillOut(s)) {
    rollBack(s);
    pardon(s);
    s.dust = []; s.decoys = []; s.fee = 0;
    calm(s);
    tidyUp(s);
    clearPage(s);
    clearNight(s);
    clearSky(s);
    if (s.level.song) clearSong(s);
    if (s.level.feast) { clearCourse(s); if (s.wave >= s.waves) oneMore(s); }
    if (s.level.drop) mopUp(s);
    if (s.mail) s.mail.out = [];
    if (s.wave >= s.waves && s.encore) moreParty(s);
    if (s.wave >= s.waves) {
      end(s, 'won', 'done');
    } else {
      if (s.holes) hopHole(s);
      const bonus = WAVE_BONUS + s.wave;
      s.sugar += bonus;
      s.shots = []; s.lobs = []; // nothing left to hit
      if (s.bumps) learn(s);
      if (s.bridge) riverRest(s);
      for (const t of s.towers) t.melt = 0; // (they set again between waves)
      if (s.adrift) { s.adrift = false; s.events.push({ type: 'gravity', on: true }); }
      if (s.wet) { s.wet = false; s.events.push({ type: 'shower', on: false }); }
      s.danger = s.danger.map((d) => d / 2); // the ants forget, a bit
      s.phase = 'build';
      s.events.push({ type: 'waveDone', wave: s.wave, sugar: bonus });
      if (s.level.tip === s.wave) tipOver(s);
      if (s.level.moves === s.wave) moveCandy(s);
      // (an early surprise: the new anthill shows up now, so there's time to build by it)
      for (const sp of [s.level.surprise ?? []].flat()) if (sp.early && sp.wave === s.wave + 1) surpriseHill(s, sp);
    }
  }
}

/** Dropped candy: the next ant heading out that comes across one takes it home from there. */
const PICKUP = 42;
function relay(s) {
  for (const l of [...s.loose]) {
    for (const a of s.ants) {
      if (a.dir < 0 || a.carry || !ANTS[a.kind].carry || grand(a) || a.trip || a.tummy || a.sling || a.bath || a.building || aloft(a)) continue; // (Queens only want the basket)
      if (gap(s, antAt(s, a), l) > PICKUP) continue;
      const n = Math.min(a.kind === 'tow' && !a.tow ? 1 : carryOf(a), l.n);
      stopChew(s, a);
      a.carry = n; a.dir = -1; a.to = null; a.leap = null; a.lure = null; a.munching = false; a.fooled = 0;
      l.n -= n;
      s.events.push({ type: 'relay', id: a.id, n, x: l.x, y: l.y });
      if (l.n <= 0) break;
    }
  }
  if (s.loose.some((l) => l.n <= 0)) s.loose = s.loose.filter((l) => l.n > 0);
}
/** Nobody left to pick them up: they roll back into the basket. */
function rollBack(s) {
  for (const l of s.loose) { s.candies += l.n; s.events.push({ type: 'saved', n: l.n, x: l.x, y: l.y, left: s.candies }); }
  s.loose = [];
  evenUp(s);
}

function moveAnts(s, h) {
  const bands = s.ants.filter((a) => ANTS[a.kind].band).map((a) => ({ id: a.id, ...antAt(s, a) }));
  for (const a of [...s.ants]) {
    if (ANTS[a.kind].wings && !s.level.plain) beeTime(s, a, h);
    const L = routeLength(s, a);
    // Sticky caramel nearby slows it (the stickiest pot wins).
    const p = antAt(s, a);
    a.age = (a.age ?? 0) + h;
    const under = isUnder(s, a);
    let slow = 1;
    for (const t of under || ANTS[a.kind].fly || over(a) || floating(s) || aloft(a) ? [] : s.towers) {
      if (t.kind !== 'caramel') continue;
      const st = statsFor('caramel', t.level);
      if (gap(s, t, p) <= spread(s, t)) slow = Math.min(slow, st.slow);
    }
    // The Queen is too grand to get very stuck.
    a.slow = grand(a) ? Math.max(slow, 0.75) : slow;
    if (s.gulps && roams(s, a) && gulped(s, a, h)) continue;
    if (a.fling && !s.gulps) { tossed(a, h); continue; }
    if (a.skip) { skipping(a, h); continue; }
    if (s.level.noFly) track(s, a, h);
    if (s.level.plain && pausing(a)) continue;
    if (stopped(a) || a.held || a.nap || a.stamping || (a.tow && waitsForMate(s, a))) continue; // (a knight's got it, or it's asleep, or it's busy)
    if (a.bath) { bathing(s, a, h); continue; }
    if (s.open) {
      a.waiting = false;
      if (a.sticky) { a.sticky = Math.max(0, a.sticky - h); a.slow *= 0.5; }
      if (a.puffed) { a.puffed = Math.max(0, a.puffed - h); continue; }
      if (a.building && lay(s, a, h)) continue;
      if (ANTS[a.kind].lobs && siege(s, a, h)) continue;
    }
    if ((a.bites || a.chew) && chew(s, a, p, under, h)) continue;
    // An unfinished ant stops now and then to draw in a bit more of itself.
    if (s.level.empire && royalStop(a)) continue;
    if (unstoppable(a) && !ANTS[a.kind].jokes && kingTrip(s, a, h, L)) continue;
    if (ANTS[a.kind].doodle) {
      a.sketch = (a.sketch ?? (a.id % 7) * 0.4) + h;
      a.doodling = a.sketch % DOODLE_EVERY > DOODLE_EVERY - DOODLE_STOP;
      if (a.doodling) continue;
    }
    if (ANTS[a.kind].snail) {
      a.tired = Math.max(0, (a.tired ?? 0) - h);
      a.hide = Math.max(0, (a.hide ?? 0) - h);
      if (a.hide) continue;
    }
    // Puddles are slow going, and slime is quick (for everyone but snails).
    let pace = 1;
    if ((s.puddles || s.slime?.size) && roams(s, a)) {
      const k = cellOf(s, a).join();
      if (s.puddles?.has(k) && !over(a) && !towerOn(s, ...cellOf(s, a))) pace = PUDDLE_SLOW;
      if (s.slime?.has(k) && !ANTS[a.kind].snail) pace = SLIME_FAST;
    }
    if (s.ford?.open && roams(s, a) && wading(s, ...cellOf(s, a))) pace *= FORD_SLOW;
    a.climb = Boolean(ANTS[a.kind].climbs && s.open && towerOn(s, ...cellOf(s, a)) && !passable(towerOn(s, ...cellOf(s, a))));
    if (a.climb) pace *= 0.6;
    if (a.size) pace *= a.size > 0 ? BIG_SPEED : SMALL_SPEED;
    if (s.stairs && !over(a) && s.stairs.has(cellOf(s, a).join())) pace *= STAIR_SLOW;
    if (a.walks) pace *= WALK_PACE;
    if (ANTS[a.kind].wings && !s.level.plain) pace *= hurry(s);
    if (s.level.plain) { pace *= drag(a); if (s.swap) pace *= swapPace(s, a); }
    pace *= a.lull ?? 1;
    if (s.level.empire) pace *= royalPace(s, a);
    if (s.level.sea) { if (waits(s, a)) continue; pace *= swim(a); }
    if (s.level.toy) { if (halts(s, a)) continue; pace *= toyPace(s, a); }
    if (s.level.paper) { if (halted(s, a, h)) continue; pace *= paperPace(s, a); }
    if (s.level.dream) { if (dozing(a)) continue; pace *= drift(s, a); }
    if (s.level.song) { if (songStop(s, a)) continue; pace *= songPace(s, a); }
    if (s.level.feast) { if (feastStop(s, a)) continue; pace *= feastPace(s, a); }
    if (s.level.drop) { if (waiting(s, a, h)) continue; pace *= stream(s, a); }
    if (ANTS[a.kind].crew && !s.level.plain) pace *= hustle(s, a);
    if (a.tow && alone(s, a)) pace *= WOBBLE;
    if (floating(s)) pace *= FLOAT_SPEED;
    if (bands.length && !ANTS[a.kind].band && bands.some((b) => gap(s, b, p) <= TUNE)) pace *= TUNE_FAST; // (left, right, left, right!)
    const rush = (s.endT ?? 0) / (s.level.slowly ?? 1) - 110;
    if (rush > 0) pace *= Math.min(2.2, 1 + rush / 70); // (the never-ending wave: in a rush by now)
    const L0 = s.level;
    const v = guest(s, a.kind, 'speed') * a.slow * (a.carry ? L0.carry ?? CARRY_SLOW : 1) * (L0.speed ?? 1) * ((a.dir > 0 ? L0.out : L0.home) ?? 1) * pace;
    let there;
    if (s.open && roams(s, a)) { if (snack(s, a, v, h)) continue; readSign(s, a, h); }
    if (roams(s, a)) there = s.level.fall ? floatOn(s, a, v * h, windNow(s) * h) : roam(s, a, v * h);
    else {
      a.d = Math.max(0, Math.min(L, a.d + a.dir * v * h));
      there = (a.dir > 0 ? a.d >= L : a.d <= 0) || atBarge(s, a);
    }
    if (s.grow && roams(s, a)) { const z = sizeAt(s, ...cellOf(s, a)); if (z && z !== (a.size ?? 0) && !towerOn(s, ...cellOf(s, a))) resize(s, a, z); }
    if (ANTS[a.kind].rams && s.open) smash(s, a);
    if (!there) continue;
    if (s.level.feast && feastThere(s, a)) { if (s.stolen >= CANDIES) { end(s, 'lost', 'stolen'); return; } continue; }
    if (s.level.drop) { arrive(s, a); if (s.stolen >= CANDIES) { end(s, 'lost', 'stolen'); return; } continue; }
    if (a.kind === 'moth' && a.dir > 0 && !s.level.plain) { lateFee(s, a); continue; }
    if (a.kind === 'crow' && s.level.cord && a.dir > 0) { unplug(s, a); continue; }
    if (s.level.escort && a.dir > 0) { a.dir = -1; continue; } // (the barn door's shut)
    if (s.level.quieten && a.dir > 0) { s.ants = s.ants.filter((o) => o !== a); s.crumbs += a.cost ?? 0; continue; } // (out the other side, and back for another go)
    if (oneWay(s) && a.dir > 0) { s.ants = s.ants.filter((o) => o !== a); a.carry = s.level.deliver ? RAID[a.kind]?.carry ?? 1 : 1; raidHome(s, a); if (s.phase === 'won') return; continue; }
    if (a.fooled) { a.fooled = 0; continue; } // (it's only been sent to the wrong end)
    if (ANTS[a.kind].builds && a.dir > 0 && s.planks && !s.planks.done) { a.building = true; continue; }
    if (ANTS[a.kind].scout) { // it's seen enough
      s.ants = s.ants.filter((o) => o !== a);
      if (s.scouting) scouted(s, true, a);
      continue;
    }
    if (a.dir > 0) {
      // At the basket: grab what it can carry (if any are left), and head home.
      // (several baskets, and somebody's just emptied this one: on to the next)
      const pile = s.piles ? s.baskets.indexOf(nearest(antAt(s, a), s.baskets)) : -1;
      if (pile >= 0 && !s.piles[pile] && s.candies && roams(s, a)) { a.to = null; continue; }
      a.dir = -1;
      const n = Math.min(s.swap ? picksUp(s, a) ?? Infinity : Infinity, (s.level.raid ? RAID[a.kind]?.carry : null) ?? (a.kind === 'tow' && !s.level.plain ? chestOf(s, a, carryOf(a)) : carryOf(a, s)), pile >= 0 ? s.piles[pile] : s.candies);
      if (n > 0) {
        s.candies -= n;
        if (pile >= 0) {
          s.piles[pile] -= n;
          if (!s.piles[pile]) { s.mapV = (s.mapV ?? 0) + 1; s.events.push({ type: 'emptied', x: s.baskets[pile].x, y: s.baskets[pile].y, left: s.candies }); }
        }
        a.carry = n;
        s.events.push({ type: 'grab', id: a.id, n, left: s.candies });
        if (s.level.sea) boarded(s, a);
        if (ANTS[a.kind].wings && !s.level.plain) loaded(s, a);
      }
    } else if (unstoppable(a)) {
      // The King Ant pops home and straight back out for another stroll.
      a.dir = 1;
      a.coffeeLap = false;
    } else {
      // Home.
      s.ants = s.ants.filter((o) => o !== a);
      if (s.level.raid) { raidHome(s, a); if (s.phase === 'won') return; continue; }
      if (a.carry) {
        s.stolen += a.carry;
        s.events.push({ type: 'stolen', n: a.carry, stolen: s.stolen });
        if (s.stolen >= CANDIES) { if (isEndless(s) && s.level.endless) end(s, 'won', 'allGone'); else end(s, 'lost', 'stolen'); return; }
      }
    }
  }
}

/**
 * The King Ant's coffee break: once a lap, partway out, he wanders off the
 * path onto the grass, sips a coffee (which fills him right back up), and
 * strolls back to the path with his cup. True while he's off the path.
 */
function kingTrip(s, a, h, L) {
  if (!a.trip) {
    if (a.coffeeLap || a.dir < 0 || a.d < L * COFFEE_AT) return false;
    a.coffeeLap = true;
    const from = pointAt(s, a.d, a.route ?? 0);
    const ahead = pointAt(s, Math.min(L, a.d + 4), a.route ?? 0);
    const len = Math.hypot(ahead.x - from.x, ahead.y - from.y) || 1;
    const nx = -(ahead.y - from.y) / len, ny = (ahead.x - from.x) / len;
    const W = s.cols * TILE, H = s.rows * TILE, off = COFFEE_OFF * TILE, edge = TILE * 0.8;
    const spots = [1, -1].map((side) => ({ x: from.x + nx * off * side, y: from.y + ny * off * side }))
      .map((p) => ({ x: Math.max(edge, Math.min(W - edge, p.x)), y: Math.max(edge, Math.min(H - edge, p.y)) }));
    const to = spots.reduce((p, q) => (Math.hypot(q.x - from.x, q.y - from.y) > Math.hypot(p.x - from.x, p.y - from.y) ? q : p));
    a.trip = { from, to, k: 0, phase: 'go', sip: 0 };
    s.events.push({ type: 'coffeeTrip', id: a.id });
  }
  const tr = a.trip;
  const dist = Math.max(1, Math.hypot(tr.to.x - tr.from.x, tr.to.y - tr.from.y));
  const step = (ANTS[a.kind].speed * (s.level.speed ?? 1) * h) / dist;
  if (tr.phase === 'go') {
    tr.k = Math.min(1, tr.k + step);
    if (tr.k >= 1) tr.phase = 'sip';
  } else if (tr.phase === 'sip') {
    tr.sip += h;
    a.hp = Math.min(a.max, a.hp + (a.max / COFFEE_SIP) * h);
    if (tr.sip >= COFFEE_SIP) { tr.phase = 'back'; a.coffee = true; a.hp = a.max; s.events.push({ type: 'coffee', id: a.id }); }
  } else {
    tr.k = Math.max(0, tr.k - step);
    if (tr.k <= 0) a.trip = null;
  }
  return Boolean(a.trip);
}

/** The Queen and the Giant Ant: too grand to get very stuck or blown far. */
const grand = (a) => a.kind === 'queen' || ANTS[a.kind].boss;

/** Rain: a shower washes every ant on the ground back a bit. */
function rain(s) {
  for (const a of s.ants) {
    if (isUnder(s, a) || isAir(s, a) || a.blown) continue;
    stopChew(s, a, true);
    shove(s, a, RAIN_PUSH * (grand(a) ? 0.3 : 1));
  }
  s.events.push({ type: 'rain' });
}

/** How close an ant is to getting home with a candy (carriers first). */
function progress(s, a) {
  if (!roams(s, a)) return a.dir > 0 ? a.d : 2 * routeLength(s, a) - a.d;
  if (s.level.fall) return a.dir > 0 ? a.y : 2 * s.H - a.y;
  const f = flow(s)[a.dir > 0 ? 'out' : 'home'], [c, r] = a.leap ? cellAt(a.leap.to.x, a.leap.to.y) : cellOf(s, a);
  const left = Math.min(400, f.chew[r * s.cols + c]) * TILE;
  return (a.dir > 0 ? 1 : 2) * routeLength(s, a) - left;
}

/** How much a Lantern Lolly lights this spot (0 if none does). */
export function lit(s, x, y) {
  let g = 0;
  for (const t of s.towers) {
    if (t.kind !== 'lantern') continue;
    const st = statsFor('lantern', t.level);
    if (gap(s, t, { x, y }) <= st.range) g = Math.max(g, st.glow);
  }
  return g;
}

/** A tower's reach right now: less at night, more by a lantern. */
export function reach(s, t, range = statsOf(s, t.kind, t.level).range) {
  range *= footing(s, t) * (s.level.sea ? bob(s, t) : 1) * (s.tiny > 0 ? TINY_REACH : 1) * (s.level.rook ? ROOK : 1);
  const g = t.kind === 'lantern' ? 0 : lit(s, t.x, t.y);
  if (g) return range * (1 + g); // a lantern beats the dark
  return isNight(s) ? range * NIGHT_RANGE : range;
}

/** Where an ant is, remembered till it moves (every tower with nothing to do asks, every time). Only to look at! */
const PLACE = new WeakMap();
function placeOf(s, a) {
  if (a.trip || s.open || s.level.plain || !known(a.kind).walks) return antAt(s, a);
  let q = PLACE.get(a);
  if (!q) PLACE.set(a, q = { path: null, d: 0, route: 0, at: null });
  if (q.path !== s.path || q.d !== a.d || q.route !== a.route) { q.path = s.path; q.d = a.d; q.route = a.route; q.at = antAt(s, a); }
  return q.at;
}
function inRange(s, t, range, deep = false) {
  range = reach(s, t, range);
  const flat = !s.globe && !s.fold && !s.open && !s.level.plain, most = Math.max(range, TILE * 1.5) + 0.01;
  return s.ants.filter((a) => {
    if (flat && !a.trip && known(a.kind).walks) { const q = placeOf(s, a); if (Math.abs(q.x - t.x) > most || Math.abs(q.y - t.y) > most) return false; } // (nowhere near: that's most of them)
    if (!deep && isUnder(s, a)) return false;
    if (s.swap && safe(s, a)) return false;
    if (s.level.moon && !seesIt(s, t, a)) return false;
    if (s.level.sea && spared(a)) return false;
    if (a.kind === 'tinbee' && !s.level.plain && !clearShot(s, t, a)) return false;
    if (s.level.drop && !aimAt(s, t, a)) return false;
    if (s.level.paper && !paperAim(s, t, a)) return false;
    const p = placeOf(s, a);
    // (sneaky ants: only up close, unless a lantern lights them up; a tower
    // always spots one right beside it)
    const hidden = known(a.kind).sneaky && !lit(s, p.x, p.y);
    return (s.fold ? paperGap(s, p, t) : gap(s, p, t)) <= (hidden ? (a.kind === 'moth' ? TILE : Math.max(range * SNEAKY_SEEN, TILE * 1.5)) : range);
  });
}

/** A jawbreaker on the path bonks each ant that walks over it, once; then it's used up. */
function jawbreak(s, t) {
  t.bonked ??= [];
  const st = towerStats('jawbreaker', t.level);
  for (const a of [...s.ants]) {
    if (t.uses <= 0) break;
    if (t.bonked.includes(a.id) || isUnder(s, a) || isAir(s, a) || ANTS[a.kind].fly || over(a) || inAir(a)) continue;
    const p = antAt(s, a);
    if (Math.hypot(p.x - t.x, p.y - t.y) > st.range) continue;
    t.bonked.push(a.id);
    if (t.bonked.length > 40) t.bonked.shift();
    t.uses -= 1;
    s.events.push({ type: 'crunch', x: t.x, y: t.y, left: t.uses });
    hurt(s, a, st.dmg);
  }
  if (t.uses <= 0) {
    s.towers = s.towers.filter((o) => o !== t);
    s.events.push({ type: 'usedUp', kind: 'jawbreaker', x: t.x, y: t.y });
  }
}

function fireTower(s, t, h) {
  if (s.swap && quiet(s, t)) return;
  if (t.kind === 'jawbreaker') return jawbreak(s, t);
  if (s.level.plain && s.level.crow && t.kind === 'rooster') { if (!s.swap.crowing) return; t.cool = 0; }
  if (s.level.plain && WORKS[t.kind]) {
    return work(s, t, h, {
      near: (range) => inRange(s, t, range), progress: (a) => progress(s, a), hurt: (a, dmg) => hurt(s, a, dmg), shove: (a, px) => shove(s, a, px / swell(s) ** 0.5),
      shoot: (a, dmg, tint) => { s.shots.push({ id: nextId++, kind: 'lollipop', tint, x: t.x, y: t.y - 10, target: a.id, dmg, speed: 430 }); s.events.push({ type: 'shoot', kind: t.kind, x: t.x, y: t.y, id: t.id }); },
    });
  }
  if (t.kind === 'lamp') return shine(s, t, h);
  if (t.kind === 'guard' || t.kind === 'boombox' || HELPERS.has(t.kind) || SEA_HELPERS.has(t.kind) || TOY_HELPERS.has(t.kind) || DROP_HELPERS.has(t.kind) || PAPER_HELPERS.has(t.kind) || DREAM_HELPERS.has(t.kind) || SONG_HELPERS.has(t.kind) || FEAST_HELPERS.has(t.kind) || s.level.pod) return; // (its knights do the work: truce.js)
  if (!TOWERS[t.kind].every) return; // caramel, lanterns and honey just sit there
  if (t.dazed) { t.dazed = Math.max(0, t.dazed - h); return; } // (seeing stars)
  if (s.level.moon && stunk(s, t)) return; // (pee-yew!)
  if (s.level.sea && idle(s, t)) return; // (it's under water)
  if (s.level.paper && blank(t)) return; // (all the colour's gone out of it)
  t.cool -= h * (sneezing(s, t) ? DUST_SLOW : 1) * (s.level.song ? loudness(s, t) : s.feast ? (resting(s, t) ? 0 : verve(s, t).quick) : 1); // (achoo!)
  if (t.cool > 0) return;
  if (s.level.song && beatHold(s, t)) return; // (wait for it...)
  const st = towerStats(t.kind, t.level);
  if (s.level.plain) { const plus = boosted(s, t); st.dmg *= plus.hard; st.every /= plus.quick; }
  if (s.level.song && t.golden) st.dmg *= t.golden;
  if (s.feast) st.dmg *= verve(s, t).hard;
  if (t.kind === 'shield') { if (bounce(s, t, st, hurt)) t.cool = st.every; return; }
  if (t.kind === 'fan' && sweep(s, t, reach(s, t, st.range))) { t.cool = st.every; s.events.push({ type: 'gust', x: t.x, y: t.y, range: st.range, n: 0 }); }
  if (t.ghostly) st.dmg *= GHOST_POWER;
  const size = sizeAt(s, t.c, t.r);
  if (size > 0) st.dmg *= BIG_DMG; else if (size < 0) st.every *= SMALL_EVERY;
  const deep = t.kind === 'licorice';
  let near = inRange(s, t, st.range, deep);
  if (t.kind === 'spinner' || t.kind === 'fizzer') near = near.filter((a) => !aloft(a)); // (they only reach along the ground)
  if (t.kind === 'net') near = nettable(near);
  if (!near.length) return;
  t.cool = st.every * (s.level.sea && sandbag(s, t) ? BAG_SLOW : 1);
  if (s.kitten) noise(s, t);
  if (t.kind === 'spinner') {
    // A spin: every ant close by gets a bonk.
    for (const a of near) hurt(s, a, st.dmg);
    s.events.push({ type: 'spin', x: t.x, y: t.y, range: reach(s, t, st.range), n: near.length });
    return;
  }
  // A fire ant chewing a tower comes first (a licorice root goes for ants
  // underground first); then whoever is closest to getting home.
  const chewing = near.filter((a) => a.chew);
  const under = deep ? near.filter((a) => isUnder(s, a)) : [];
  // Towers only bother the King Ant when nobody else is about.
  const others = near.filter((a) => !unstoppable(a));
  const busy = others.length ? others : near;
  const pool = under.length ? under : chewing.length ? chewing : busy;
  const target = pool.reduce((a, b) => (progress(s, b) > progress(s, a) ? b : a));
  const p = antAt(s, target);
  const way = delta(s, t, p);
  t.aim = Math.atan2(way.dy, way.dx);
  if (t.kind === 'snipper') { if (target.kind === 'tinbee') st.dmg *= 2; return snip(s, t, st, near, target, hurt); } // (snip goes the coat-hanger)
  if (t.kind === 'net') return castNet(s, t, st, target, near);
  if (t.kind === 'lollipop' || t.kind === 'cannon' || t.kind === 'buoy') {
    s.shots.push({ id: nextId++, kind: t.kind === 'buoy' ? 'lollipop' : t.kind, x: t.x, y: t.y - 10, target: target.id, dmg: st.dmg, speed: t.kind === 'cannon' ? 300 : 430 });
    s.events.push({ type: 'shoot', kind: t.kind, x: t.x, y: t.y, id: t.id });
  } else if (t.kind === 'licorice') {
    // A root pops up right under the ant (even in a tunnel).
    hurt(s, target, st.dmg);
    s.events.push({ type: 'root', x: p.x, y: p.y, under: isUnder(s, target) });
  } else if (t.kind === 'fizzer') {
    // A bottle lobbed at where it is now: it bursts when it lands.
    s.shots.push({ id: nextId++, kind: 'fizzer', x: t.x, y: t.y - 10, fx: t.x, fy: t.y - 10, tx: t.x + way.dx, ty: t.y + way.dy, t: 0, flight: 0.45, dmg: st.dmg, splash: st.splash });
    s.events.push({ type: 'shoot', kind: 'fizzer', x: t.x, y: t.y });
  } else if (t.kind === 'fan') {
    // A gust: everything in range is blown back the way it came, and dizzy.
    // (Sticky ants don't blow far, and each gets a breather before the next
    // gust can move it, so an ant always gets somewhere in the end.)
    for (const a of near) {
      if (!a.blown) {
        stopChew(s, a, true);
        if (ANTS[a.kind].toy && !s.level.plain) { a.blown = BLOWN_SECS; if (gust(s, a, st.push / swell(s) ** 1.5 * a.slow)) continue; } else shove(s, a, (st.push / swell(s) ** 1.5) * a.slow * (grand(a) || ANTS[a.kind].snail || ((s.level.floaty || s.level.grip) && heavy(a)) ? 0.3 : 1)); // (snails hold on tight)
        a.blown = BLOWN_SECS;
      }
      hurt(s, a, st.dmg);
    }
    s.events.push({ type: 'gust', x: t.x, y: t.y, range: st.range, n: near.length });
  }
}

function moveShots(s, h) {
  for (const sh of [...s.shots]) {
    if (sh.kind === 'lollipop' || sh.kind === 'cannon') {
      const a = s.ants.find((o) => o.id === sh.target);
      if (!a || isUnder(s, a) || (s.swap && safe(s, a))) { s.shots = s.shots.filter((o) => o !== sh); continue; }
      const p = antAt(s, a);
      const { dx, dy } = delta(s, sh, p), dist = Math.hypot(dx * widthAt(s, sh.y), dy);
      const stepLen = sh.speed * h;
      if (dist <= stepLen + ANTS[a.kind].r * 0.5) {
        s.shots = s.shots.filter((o) => o !== sh);
        const armour = ANTS[a.kind].armour ? (sh.kind === 'cannon' ? SHELL_CRACK : ARMOUR) : 1;
        hurt(s, a, sh.dmg * armour);
        s.events.push({ type: 'bonk', x: p.x, y: p.y, big: sh.kind === 'cannon' });
      } else {
        sh.x = wrapX(s, sh.x + (dx / dist) * stepLen);
        sh.y = wrapY(s, sh.y + (dy / dist) * stepLen);
        sh.spin = (sh.spin ?? 0) + h * 14;
      }
    } else {
      sh.t += h;
      const k = Math.min(1, sh.t / sh.flight);
      sh.x = sh.fx + (sh.tx - sh.fx) * k;
      sh.y = sh.fy + (sh.ty - sh.fy) * k - Math.sin(k * Math.PI) * 40;
      if (k >= 1) {
        s.shots = s.shots.filter((o) => o !== sh);
        const hit = s.ants.filter((a) => { if (isUnder(s, a) || aloft(a) || (s.swap && safe(s, a))) return false; const p = antAt(s, a); return gap(s, p, { x: sh.tx, y: sh.ty }) <= sh.splash; });
        for (const a of hit) hurt(s, a, sh.dmg, 'fizz');
        s.events.push({ type: 'fizz', x: sh.tx, y: sh.ty, r: sh.splash, n: hit.length });
      }
    }
  }
}

/** Hit an ant for dmg (also used by the tests). */
export function hurtAnt(s, a, dmg, how) { hurt(s, a, dmg, how); }

function hurt(s, a, dmg, how) {
  if (!s.ants.includes(a) || dmg <= 0 || a.friend || a.cold) return;
  if (s.level.plain) dmg = warmed(a, dmg);
  else if (ANTS[a.kind].sea) { if (how === 'fizz') startle(s, a); dmg = soak(a, dmg, how); }
  if (ANTS[a.kind].toy && !s.level.plain) { dmg = toyHit(s, a, dmg, how); if (!dmg) return; }
  if (ANTS[a.kind].paper && !s.level.plain) { dmg = paperHit(s, a, dmg); if (!dmg) return; }
  if (s.level.dream) { dmg = dreamHit(s, a, dmg, how); if (!dmg) return; }
  if (s.level.song) { dmg = songHit(s, a, dmg); if (!dmg) return; }
  if (s.level.feast) { dmg = feastHit(s, a, dmg); if (!dmg) return; }
  if (ANTS[a.kind].drop && !s.level.plain) { dmg = dropHit(s, a, dmg, how); if (!dmg) return; }
  if (a.wax > 0) { a.hit = 0.15; chip(s, a, dmg * (how === 'fizz' ? WAX_FIZZ : WAX_SOFT)); return; }
  if (a.shield > 0) {
    // A leaf ant's leaf takes the hit (and gets smaller).
    a.shield -= 1;
    a.hit = 0.15;
    const p = antAt(s, a);
    s.events.push({ type: 'leaf', x: p.x, y: p.y, left: a.shield });
    return;
  }
  if (upHigh(a)) {
    // Its balloon goes first, and it floats down.
    a.balloon = Math.max(0, a.balloon - dmg);
    a.hit = 0.15;
    if (!a.balloon) { a.to = null; a.fell = s.time; const p = antAt(s, a); s.events.push({ type: 'balloonPop', x: p.x, y: p.y }); }
    return;
  }
  if (ANTS[a.kind].snail) {
    // Into its shell: hits hardly count until it peeps out again.
    if (a.hide > 0) dmg *= SHELL_SOFT;
    else if (!a.tired) { a.hide = SHELL_SECS; a.tired = SHELL_REST; const p = antAt(s, a); s.events.push({ type: 'hide', x: p.x, y: p.y }); }
  }
  if (a.knot > 0) tug(s, a, dmg); // (tied to its friends)
  a.hp -= dmg;
  a.hit = 0.15;
  if (ANTS[a.kind].faints && !s.level.plain && flop(s, a)) return;
  // The King Ant takes the hits, but never goes down (a coffee perks him up).
  if (unstoppable(a)) { a.hp = Math.max(1, a.hp); return; }
  if (a.hp > 0) {
    if (floating(s) && roams(s, a) && !(s.time < a.knocked)) { a.knocked = s.time + KNOCK_REST; shove(s, a, FLOAT_KNOCK * (heavy(a) ? 0.4 : 1)); }
    return;
  }
  const p = antAt(s, a);
  s.ants = s.ants.filter((o) => o !== a);
  if (s.level.song) encore(s, a, p);
  if (s.xmas) winRing(s, a, p);
  if (s.level.feast) sitDown(s, a, p);
  stopChew(s, a);
  if (s.level.raid) return dizzy(s, a, p);
  if (a.kind === 'judge' && !s.ants.some((o) => o.kind === 'judge')) pardon(s);
  remember(s, a);
  note(s, a);
  if (ANTS[a.kind].scout && s.scouting) scouted(s, false, p);
  const sweet = honeyAt(s, p.x, p.y);
  const sugar = Math.round(ANTS[a.kind].sugar * (s.level.rich ?? 1) * sweet);
  if (sweet > 1) s.events.push({ type: 'honey', x: p.x, y: p.y });
  s.sugar += sugar;
  if (!s.level.plain) emptyPockets(s, a);
  s.stats.popped += 1;
  s.events.push({ type: 'pop', kind: a.kind, x: p.x, y: p.y, sugar });
  if (a.inside) letOut(s, a);
  if (a.tow && handOver(s, a)) return;
  if (a.carry && !s.level.fall && !s.level.dream && !s.level.song && !s.level.feast) {
    // It drops the candy, and the next ant along can pick it up.
    let { x, y } = p;
    if (s.craters && a.leap) { x = a.leap.from.x; y = a.leap.from.y; }
    s.loose.push({ id: nextId++, x, y, n: a.carry });
    s.events.push({ type: 'loose', n: a.carry, x, y });
  } else if (a.carry) {
    // (The Long Fall: it falls straight back into the basket)
    s.candies += a.carry;
    s.events.push({ type: 'saved', n: a.carry, x: p.x, y: p.y, left: s.candies });
  }
  // A snowball bursts, and everybody in it tumbles out (a bit dizzy).
  if (a.rolled?.length) {
    a.rolled.forEach((kind, i) => {
      const b = newAnt(s, kind, a.route ?? 0, a.d), w = (i / a.rolled.length) * Math.PI * 2;
      b.hp = Math.max(1, Math.round(b.hp * 0.6));
      if (roams(s, a)) Object.assign(b, { x: a.x + Math.cos(w) * 13, y: a.y + Math.sin(w) * 9, hx: a.hx, hy: a.hy });
      s.ants.push(b);
    });
    s.events.push({ type: 'burst', x: p.x, y: p.y, n: a.rolled.length });
  }
  // A jelly ant splits into jelly beans, which run for the basket (and a trench coat was three ants all along).
  const n = ANTS[a.kind].split ?? 0;
  if (n) {
    const L = routeLength(s, a);
    for (let k = 0; k < n; k++) {
      const b = newAnt(s, ANTS[a.kind].into ?? 'bean', a.route ?? 0, Math.max(0, Math.min(L - 1, a.d + (k - (n - 1) / 2) * 16)));
      if (roams(s, a)) Object.assign(b, { x: a.x + (k - (n - 1) / 2) * 12, y: a.y, hx: a.hx, hy: a.hy });
      if (a.size) { b.size = a.size; b.hp *= HP_FOR[a.size]; b.max = b.hp; }
      s.ants.push(b);
    }
    s.events.push({ type: 'split', kind: a.kind, x: p.x, y: p.y, n });
  }
}

// ---- Fire ants ----------------------------------------------------------------------------------

/**
 * A fire ant's turn at chewing: true while it's busy (so it doesn't walk).
 * Beside a tower (and not carrying a candy), it stops and bites; a bite
 * knocks the tower down a level, or eats a level 1 tower up.
 */
function chew(s, a, p, under, h) {
  if (a.chew) {
    const t = s.towers.find((o) => o.id === a.chew.tower);
    if (!t) { a.chew = null; return false; }
    // (walled out, but there's a way round again: leave it be)
    if (a.chew.wall) {
      const [c, r] = cellOf(s, a);
      if (Number.isFinite(flow(s)[a.dir > 0 ? 'out' : 'home'][footwork(s, a)][r * s.cols + c])) { stopChew(s, a); return false; }
    }
    a.chew.t -= h;
    t.chewed = 1 - a.chew.t / CHEW_SECS;
    if (a.chew.t > 0) return true;
    if (!a.chew.wall) a.bites -= 1;
    stopChew(s, a, true);
    bite(s, t);
    return false;
  }
  a.rest = Math.max(0, a.rest - h);
  if (a.rest > 0 || a.carry || under) return false;
  const t = s.towers.find((o) => !o.chewer && o.kind !== 'jawbreaker' && gap(s, o, p) <= CHEW_REACH);
  if (!t) return false;
  a.chew = { tower: t.id, t: CHEW_SECS };
  t.chewer = a.id;
  t.chewed = 0;
  s.events.push({ type: 'chew', x: t.x, y: t.y });
  return true;
}

/** The best Honey Pot sugar boost at this spot (1 if none). */
export function honeyAt(s, x, y) {
  let k = 1;
  for (const t of s.towers) {
    if (t.kind !== 'honey') continue;
    const st = towerStats('honey', t.level);
    if (gap(s, t, { x, y }) <= st.range) k = Math.max(k, st.honey);
  }
  return k;
}

/** Stop chewing (popped, blown away, or done). rest: walk on a while first. */
function stopChew(s, a, rest = false) {
  if (!a.chew) return;
  const t = s.towers.find((o) => o.id === a.chew.tower);
  if (t) { t.chewer = null; t.chewed = 0; }
  a.chew = null;
  if (rest) a.rest = CHEW_REST;
}

function bite(s, t) {
  if (t.level > 1) {
    t.spent -= TOWERS[t.kind].cost * t.level;
    t.level -= 1;
    s.events.push({ type: 'chomp', kind: t.kind, level: t.level, x: t.x, y: t.y });
  } else {
    s.towers = s.towers.filter((o) => o !== t);
    s.stats.eaten += 1;
    if (s.level.raid) s.crumbs += RAID_EATEN_CRUMBS;
    s.events.push({ type: 'eaten', kind: t.kind, x: t.x, y: t.y, crumbs: s.level.raid ? RAID_EATEN_CRUMBS : 0 });
  }
}

// ---- Clever colonies -------------------------------------------------------------------------------

const clever = (s) => Boolean(s.level.smart || s.level.dig);

/** Is this ant in a tunnel (can't be hit)? */
export function isUnder(s, a) {
  if (a.tummy) return true;
  const k = known(a.kind);
  if (k.sea && !s.level.plain && sunk(a)) return true;
  if (k.burrow && burrowed(s, a)) return true;
  if (s.digs?.length && s.digs.some((t) => t.route === (a.route ?? 0) && a.d > t.a && a.d < t.b)) return true;
  const u = s.path.routes[a.route ?? 0]?.under;
  return Boolean(u) && a.d > u[0] + 2 && a.d < u[1] - 2;
}
/** Digger ants pop under the ground for a bit every few seconds (never right by the anthill or basket). */
function burrowed(s, a) {
  if (roams(s, a)) { if ([...s.hills, ...s.baskets].some((p) => gap(s, p, a) < TILE * 2)) return false; }
  else if (a.d < TILE * 2 || a.d > routeLength(s, a) - TILE * 2) return false;
  return ((a.age ?? 0) + a.wob * BURROW) % BURROW > BURROW - BURROW_UNDER;
}

/** Which way a new ant goes: any route at random, unless another has had clearly fewer pops. */
function chooseRoute(s) {
  const ground = s.path.routes.map((rt, i) => (rt.air ? -1 : i)).filter((i) => i >= 0);
  const n = ground.length;
  s.walked++;
  if (s.level.drop) return 0;
  if (s.level.toy) { const r = toyRoute(s, () => ground[Math.floor(s.pickRoute() * n)]); if (r != null) return r; }
  if (s.level.paper) { const r = paperRoute(s, s.pickRoute); if (r != null) return r; }
  const turn = ground[Math.floor(s.pickRoute() * n)];
  if (!clever(s) || n < 2) return turn;
  let best = turn;
  for (const r of ground) if (s.danger[r] < s.danger[best]) best = r;
  return s.danger[turn] - s.danger[best] >= PICKY ? best : turn;
}

/** Flying ants take turns through the air (one way from each anthill). */
function airRoute(s) {
  const air = s.path.routes.map((rt, i) => (rt.air ? i : -1)).filter((i) => i >= 0);
  return air.length ? air[s.flown++ % air.length] : chooseRoute(s);
}

/** Is this route through the air? */
export const isAir = (s, a) => Boolean(s.path.routes[a.route ?? 0]?.air);

/**
 * A new anthill pops up, with its own path to the basket. Towers in the
 * way are sold back in full, and rocks in the way roll off.
 */
function surpriseHill(s, sp) {
  const rt = makeRoute(sp.path, s.xf);
  clearWay(s, rt.cells);
  for (const [c, r] of rt.cells) {
    const k = `${c},${r}`;
    if (!s.path.keys.has(k)) { s.path.keys.add(k); s.path.cells.push([c, r]); }
  }
  s.path.routes.push(rt);
  s.danger.push(0);
  const h = rt.points[0];
  if (!s.hills.some((o) => o.x === h.x && o.y === h.y)) s.hills.push(h);
  s.baskets = basketsOf(s);
  s.events.push({ type: 'newHill', x: h.x, y: h.y, route: s.path.routes.length - 1 });
}

/** Switcheroo: the anthill and the basket swap places (every route turns round). */
/** Towers and rocks on this new bit of path: sold back in full, and rolled off. */
function clearWay(s, cells) {
  for (const [c, r] of cells) {
    const k = `${c},${r}`, t = towerOn(s, c, r);
    if (t) {
      s.sugar += t.spent;
      s.towers = s.towers.filter((o) => o !== t);
      s.events.push({ type: 'bumped', kind: t.kind, x: t.x, y: t.y, sugar: t.spent });
    }
    if (s.rocks.has(k)) { s.rocks.delete(k); s.rockList = s.rockList.filter(([rc, rr]) => rc !== c || rr !== r); }
  }
}
/** The Sticky Audit: Judge Hornet moves the candy, so the path goes somewhere else. */
function moveCandy(s) {
  const rt = makeRoute(s.level.after, s.xf);
  clearWay(s, rt.cells);
  s.path = { routes: [rt], points: rt.points, seg: rt.seg, length: rt.length, cells: [...rt.cells], keys: new Set(rt.cells.map((c) => c.join())) };
  s.danger = [0];
  s.basket = rt.points[rt.points.length - 1];
  s.baskets = basketsOf(s);
  for (const t of s.towers) if (t.kind === 'guard') post(s, t);
  s.events.push({ type: 'candyMoved', x: s.basket.x, y: s.basket.y });
}
function swapEnds(s) {
  const ground = s.path.routes.filter((rt) => !rt.air && !rt.under);
  const turned = ground.map((rt) => ({ ...lineRoute([...rt.points].reverse()), cells: [...rt.cells].reverse() }));
  const hills = [];
  for (const rt of turned) if (!hills.some((h) => h.x === rt.points[0].x && h.y === rt.points[0].y)) hills.push(rt.points[0]);
  const basketAt = turned[0].points[turned[0].points.length - 1];
  const air = s.path.routes.some((rt) => rt.air) ? hills.map((h) => lineRoute([h, basketAt], { air: true })) : [];
  s.path.routes = [...turned, ...air];
  Object.assign(s.path, { points: turned[0].points, seg: turned[0].seg, length: turned[0].length });
  s.hills = hills;
  s.hill = hills[0];
  s.basket = basketAt;
  s.baskets = basketsOf(s);
  s.danger = s.path.routes.map(() => 0);
  s.tunnels = [];
  s.events.push({ type: 'swap', x: basketAt.x, y: basketAt.y });
}

/** An ant got popped: the colony remembers where (and may dig round it). */
function remember(s, a) {
  const r = a.route ?? 0;
  if (!clever(s) || s.path.routes[r]?.air) return;
  s.danger[r] = (s.danger[r] ?? 0) + 1;
  if (s.tunnels.length >= (s.level.dig ?? 0) || s.path.routes[r].under) return;
  s.pops.push({ route: r, d: a.d });
  const here = s.pops.filter((q) => q.route === r && Math.abs(q.d - a.d) <= DIG_SPOT);
  if (here.length < DIG_AFTER) return;
  const mid = here.reduce((m, q) => m + q.d, 0) / here.length;
  if (dig(s, r, mid)) s.pops = s.pops.filter((q) => q.route !== r);
}

/**
 * Dig a tunnel on route r round the spot d along it: a new route that goes
 * underground from a hole a few tiles before the spot to one a few after.
 * Returns the new route's number, or null if there's no room.
 */
export function dig(s, r, d) {
  const rt = s.path.routes[r];
  if (!rt || rt.under || rt.dug) return null;
  const cells = rt.cells;
  const n = cells.length;
  const i = Math.round(d / TILE);
  const ia = Math.max(1, i - DIG_HALF), ib = Math.min(n - 2, i + DIG_HALF);
  if (ib - ia < 3) return null;
  const centre = ([c, rr]) => ({ x: (c + 0.5) * TILE, y: (rr + 0.5) * TILE });
  const points = [...cells.slice(0, ia + 1), ...cells.slice(ib)].map(centre);
  const seg = [0];
  for (let k = 1; k < points.length; k++) seg.push(seg[k - 1] + Math.hypot(points[k].x - points[k - 1].x, points[k].y - points[k - 1].y));
  const a = points[ia], b = points[ia + 1];
  const route = { points, seg, length: seg[seg.length - 1], cells: [...cells.slice(0, ia + 1), ...cells.slice(ib)], under: [seg[ia], seg[ia + 1]], from: r };
  rt.dug = true;
  s.path.routes.push(route);
  s.danger.push(0);
  const k = s.path.routes.length - 1;
  s.tunnels.push({ route: k, from: r, a, b });
  s.stats.dug += 1;
  s.events.push({ type: 'dig', route: k, a, b });
  return k;
}

function end(s, phase, why) {
  if (s.phase === 'won' || s.phase === 'lost') return;
  if (s.encore && phase === 'lost') { phase = 'won'; why = 'partyOver'; } // (you'd already won: it's just bedtime)
  if (phase === 'lost' && s.level.endless && s.endT != null) { phase = 'won'; why = 'allGone'; } // (nobody can hold out for ever: what counts is how long)
  s.phase = phase;
  s.why = why;
  s.shots = [];
  s.events.push({ type: phase === 'won' ? 'win' : 'lose', why });
}

/** You've won, but nobody wants to go home: the party goes on, a round at a time, for as long as there's candy (picnic.js). */
export function keepPartying(s) {
  if (s.phase !== 'won' || !s.level.encore || s.encore) return false;
  s.encore = { after: s.wave, stars: summary(s).stars, tough: s.level.tough ?? 1 };
  s.phase = 'build'; s.why = null;
  moreParty(s);
  return true;
}

// ---- Summary ------------------------------------------------------------------------------------

/** How many have been seen to. (At the Bazaar nobody gets popped: it's how many got to the right stall.) */
export const tallied = (s) => (s.level.big && s.level.drop ? s.sold : s.stats.popped);
export function summary(s) {
  const won = s.phase === 'won';
  if (s.level.raid) {
    const par = s.level.par ?? 60;
    const time = Math.round(s.raidT);
    return {
      won, why: s.why, raid: true, home: s.stolen, goal: s.goal, time, par, dizzy: s.stats.dizzy, eaten: s.stats.eaten, level: s.levelIndex,
      // Stars: 3 for a quick raid, 2 for a steady one, 1 for getting there.
      stars: won ? (s.raidT <= par ? 3 : s.raidT <= par * 1.6 ? 2 : 1) : 0,
      kept: 0, stolen: s.stolen, popped: 0, waves: 0,
    };
  }
  return {
    won,
    why: s.why,
    stolen: s.stolen,
    kept: CANDIES - s.stolen,
    popped: tallied(s),
    waves: s.wave,
    level: s.levelIndex,
    ...(s.encore && { encores: s.wave - s.encore.after - (s.why === 'partyOver' ? 1 : 0) }),
    // Stars: 3 for keeping every candy, 2 for losing 3 or fewer, else 1.
    stars: !won ? 0 : s.encore ? s.encore.stars : s.endT != null && s.level.endless ? 1 + s.level.endless.filter((t) => s.endT >= t).length : s.stolen === 0 ? 3 : s.stolen <= 3 ? 2 : 1,
    ...(s.endT != null && s.level.endless && { held: Math.floor(s.endT), par: s.level.endless[1], met: s.met.size }),
  };
}

// ---- A robot player (for the tests) ---------------------------------------------------------------

/** Grass tiles where towers can go, best first (the most path within a tower's reach). */
export function bestSpots(s, range = 100) {
  // (on the rings everywhere's as good, sooner or later: spread them out, and share them between the rings)
  if (s.rings) return s.rings.flatMap((o, r) => Array.from({ length: o.n }, (_, c) => ({ c, r, n: 40 - ((c * 5) % o.n) - r }))).filter((p) => canBuildHere(s, p.c, p.r)).sort((a, b) => b.n - a.n);
  // (a garden wall, or wax bridges: the way the bees go counts as well)
  const over = !overhead(s) ? [] : s.path.routes.flatMap((rt, q) => (rt.air ? Array.from({ length: Math.floor(rt.length / TILE) }, (_, i) => { const p = pointAt(s, (i + 0.5) * TILE, q); return [p.x / TILE - 0.5, p.y / TILE - 0.5]; }) : []));
  const cells = [...s.path.cells, ...over, ...(s.level.wall ? over : [])];
  const spots = [];
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if (!canBuildHere(s, c, r)) continue;
    const n = cells.filter(([pc, pr]) => cellGap(s, pc, pr, c, r) <= range).length;
    spots.push({ c, r, n });
  }
  return spots.sort((a, b) => b.n - a.n);
}

/** (The robot, with more than one road to guard: the best spots by whichever has the fewest towers so far, first in line.) */
function evenOut(s, spots, free) {
  const by = (p, rt) => rt.cells.filter(([c, r]) => cellGap(s, c, r, p.c, p.r) <= 1.8 * TILE).length;
  const roads = s.path.routes.filter((rt) => !rt.air && !rt.under).map((rt) => ({ rt, n: s.towers.reduce((n, o) => n + by(o, rt), 0) })).sort((p, q) => p.n - q.n);
  if (roads.length < 2 || roads[0].n >= roads.at(-1).n * 0.8) return;
  const best = spots.filter((p) => canBuildHere(s, p.c, p.r)).map((p) => ({ p, n: by(p, roads[0].rt) })).sort((p, q) => q.n - p.n).slice(0, 3).filter((q) => q.n >= 3);
  if (best.length) free.splice(0, free.length, ...best.map((q) => q.p));
}
/**
 * Between waves: build a mix of towers on the best spots, then upgrade the
 * lowest ones while there's sugar to spare. (A fair, not clever, player.)
 */
export function autoBuild(s) {
  if (s.level.drop) return dropBuild(s, build, upgrade);
  if (s.level.paper) return paperBuild(s, build, upgrade);
  if (s.level.dream) return dreamBuild(s, build, upgrade);
  if (s.level.pod) return podBuild(s, build);
  if (s.level.song) return songBuild(s, build, upgrade);
  if (s.level.feast) return feastBuild(s, build, upgrade);
  if (s.level.trays === 'all') return plainBuild(s, build, upgrade, bestSpots(s));
  // (it knows lollipops melt, and it likes a ride)
  const kinds = towerKinds(s).filter((k) => !(s.level.melt && k === 'lollipop'));
  if (s.ride) for (const i of [0, 1]) build(s, i ? 'fizzer' : 'lollipop', RIDE + i, 0);
  if (s.holes) bestHole(s);
  if (s.whirl) for (let i = 0; i < RAFTS; i++) build(s, kinds[i % kinds.length], RAFT + i, 0);
  const mix = ['progbot', 'rubber', 'magnet', 'salt', 'domino', 'bell', 'drone', 'cocoa', 'octo', 'buoy', 'postcannon', 'lighthouse', 'anchor', 'horn', 'clam', 'bubble', 'swirl', 'spot', 'button', 'firefly', 'vent', 'scarecrow', 'popcorn', 'yarn', 'thread', 'decoybox', 'curtain', 'net', 'lollipop', 'snipper', 'shield', 'boombox', 'guard', 'cannon', 'lollipop', 'lamp', 'caramel', 'spinner', 'fizzer', 'lantern', 'lollipop', 'licorice', 'fan', 'honey']
    .filter((k) => kinds.includes(k));
  s.botN ??= 0;
  // Jawbreakers: keep two on the path, where the most routes cross.
  if (kinds.includes('jawbreaker') && s.towers.length >= 3) {
    const on = s.path.cells.filter(([c, r]) => canBuildHere(s, c, r, 'jawbreaker'))
      .map(([c, r]) => ({ c, r, n: s.path.routes.filter((rt) => !rt.air && rt.cells.some(([x, y]) => x === c && y === r)).length }))
      .sort((p, q) => q.n - p.n);
    for (const p of on) {
      if (s.towers.filter((o) => o.kind === 'jawbreaker').length >= 2 || s.sugar < TOWERS.jawbreaker.cost + 10) break;
      build(s, 'jawbreaker', p.c, p.r);
    }
  }
  if (mix.length) {
    const spots = bestSpots(s).filter((p) => p.n >= 3);
    const near = (p, range) => s.path.cells.filter(([pc, pr]) => cellGap(s, pc, pr, p.c, p.r) <= range).length;
    for (;;) {
      const kind = mix[s.botN % mix.length];
      if (s.level.sea && !spots.some((p) => steady(s, p, kind))) { if (mix.every((k) => !spots.some((p) => steady(s, p, k)))) break; s.botN++; continue; }
      if (s.sugar < TOWERS[kind].cost || towersLeft(s) < 1) break;
      // A good free spot; a short-reach tower takes the one of the next few that's closest to the path.
      const free = spots.filter((p) => (s.level.sea ? steady(s, p, kind) : canBuildHere(s, p.c, p.r))).slice(0, 12)
        .filter((p) => !s.open || s.level.fall || Number.isFinite(trailWith(s, p.c, p.r)));
      if (!free.length) break;
      if (s.level.empire && s.path.routes.length > 1) evenOut(s, spots, free);
      const range = TOWERS[kind].range;
      const spot = range < 90 ? free.reduce((a, b) => (near(b, range) > near(a, range) ? b : a)) : free[0];
      if (!build(s, kind, ...(kind === 'net' ? netSpot(s) : kind === 'shield' ? shieldSpot(s, spot) : kind === 'button' ? (({ c, r }) => [c, r])(sewSpot(s, spots.filter((p) => canBuildHere(s, p.c, p.r))) ?? spot) : [spot.c, spot.r]))) break; // (the round's over)
      s.botN++;
      if (kind === 'rubber') autoPin(s, s.towers.at(-1));
      if (s.towers.length > 6 && s.sugar < 40) break;
    }
  }
  for (const t of [...s.towers].sort((a, b) => a.level - b.level)) {
    const cost = upgradeCost(t, s);
    if (t.kind !== 'wafer' && cost != null && s.sugar >= cost + (mix.length && towersLeft(s) > 0 ? 5 : 0)) upgrade(s, t);
  }
  if (s.open) buildMaze(s);
}

/** The robot's nets: under the way the bees fly, near the ends (so they have the furthest to walk), and spread out. */
/** On the water levels: somewhere this one can stand, whatever the tide does. */
const steady = (s, p, kind) => canBuildHere(s, p.c, p.r, kind) && (FLOATS.has(kind) || !isFlat(s, p.c, p.r));
/** Beside the way they really walk, not in it, and each one a good way further along than the last. */
function shieldSpot(s, spot) {
  const trails = (s.open ? openTrails(s) : s.path.routes.filter((rt) => !rt.air)).filter((t) => t.cells), n = s.towers.filter((t) => t.kind === 'shield').length;
  const tr = trails[n % trails.length], cells = new Set(trails.flatMap((t) => t.cells.map((c) => c.join())));
  if (!tr) return [spot.c, spot.r];
  const from = Math.floor(tr.cells.length * [0.75, 0.75, 0.5, 0.5, 0.3, 0.3][n % 6]);
  for (const [c, r] of [...tr.cells.slice(from), ...tr.cells]) for (const [dc, dr] of NEAR.slice(0, 4)) if (!cells.has(`${c + dc},${r + dr}`) && canBuildHere(s, c + dc, r + dr, 'shield')) return [c + dc, r + dr];
  return [spot.c, spot.r];
}
function netSpot(s) {
  const air = s.path.routes.find((rt) => rt.air) ?? s.path.routes[0], nets = s.towers.filter((t) => t.kind === 'net');
  const want = [0.25, 0.75, 0.5][nets.length % 3] * air.length, p = pointAt(s, want, s.path.routes.indexOf(air));
  const free = [];
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (canBuildHere(s, c, r, 'net')) free.push([c, r]);
  const off = ([c, r]) => Math.hypot((c + 0.5) * TILE - p.x, (r + 0.5) * TILE - p.y);
  return free.reduce((a, b) => (off(b) < off(a) ? b : a));
}
/** How many towers can hit the ants, added up over every step of their way in. */
function underFire(s) {
  const guns = s.towers.filter((t) => TOWERS[t.kind].dmg);
  const spots = openTrails(s)[0].cells;
  return spots.reduce((n, [c, r]) => n + guns.filter((t) => cellGap(s, t.c, t.r, c, r) <= towerStats(t.kind, t.level).range).length, 0);
}
/** The robot puts its swirl where the ants have to walk past the most towers (or just walk furthest). */
function bestHole(s) {
  let best = null, most = -1;
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if (!canMoveHole(s, c, r)) continue;
    s.holes[1].a = [c, r]; s.holeV += 1;
    const v = openTrails(s)[0].shut ? -1 : underFire(s) * 4 + openTrails(s)[0].cells.length;
    if (v > most) { most = v; best = [c, r]; }
  }
  if (best) moveHole(s, ...best);
}
/** The robot on open ground: wafers wherever they keep the ants in front of the towers longest (never shutting them out). */
export function buildMaze(s, most = 4) {
  if (!towerKinds(s).includes('wafer')) return;
  for (let n = 0; n < most && s.sugar >= TOWERS.wafer.cost; n++) {
    const real = s.towers, now = underFire(s);
    let best = null, gain = 1;
    for (const [c, r] of openTrails(s)[0].cells) {
      if (!canBuildHere(s, c, r, 'wafer')) continue;
      s.towers = [...real, { kind: 'wafer', c, r, level: 1 }];
      const more = openTrails(s)[0].shut ? 0 : underFire(s) - now;
      s.towers = real;
      if (more > gain) { gain = more; best = [c, r]; }
    }
    if (!best) return;
    build(s, 'wafer', ...best);
  }
}

// ---- Ant Raid: playing as the ants -----------------------------------------------------------------

/** The routes you can send ants down (on the ground), by route number. */
export const raidRoutes = (s) => s.path.routes.map((rt, i) => (rt.air || rt.under ? -1 : i)).filter((i) => i >= 0);
/** Which insects this level lets you send. */
export const insectKinds = (s) => (s.level.raid ? s.level.insects ?? ['worker'] : []);
export const canSend = (s, kind) => isRaid(s) && insectKinds(s).includes(kind) && s.phase !== 'won' && s.crumbs >= RAID[kind].cost;

/** Send one insect down the picked path (flyers take the air from its anthill). */
export function sendAnt(s, kind) {
  if (!canSend(s, kind)) return false;
  const cost = RAID[kind].cost;
  s.crumbs -= cost;
  let route = s.pick;
  if (ANTS[kind].fly) {
    const h = s.path.routes[s.pick].points[0];
    const air = s.path.routes.findIndex((rt) => rt.air && rt.points[0].x === h.x && rt.points[0].y === h.y);
    if (air >= 0) route = air;
  }
  if (s.phase === 'plan') { s.phase = 'raid'; s.waveT = 0; s.events.push({ type: 'go' }); }
  const at = Math.max(s.waveT, s.lastOut + RAID_GAP);
  s.lastOut = at;
  s.queue.push({ kind, at, route, cost });
  s.stats.sent += 1;
  s.events.push({ type: 'send', kind, route, crumbs: s.crumbs });
  return true;
}

/** Pick the path your ants take next. */
export function pickPath(s, r) {
  if (!isRaid(s) || !raidRoutes(s).includes(r) || s.pick === r) return false;
  s.pick = r;
  s.events.push({ type: 'path', route: r });
  return true;
}

/** The ground routes that go through this tile. */
export const routesOnCell = (s, c, r) => raidRoutes(s).filter((i) => s.path.routes[i].cells.some(([x, y]) => x === c && y === r));

/**
 * Dig a tunnel on the path at this tile: every route through it goes
 * underground for a few tiles either side, where towers can't see your ants
 * (only a licorice root reaches down there). Not by the anthill or the basket.
 */
export function digTunnel(s, c, r) {
  if (!isRaid(s) || s.tunnelsLeft < 1 || s.phase === 'won') return false;
  const on = routesOnCell(s, c, r);
  if (!on.length || !onPathSpot(s, c, r)) return false;
  const spans = [];
  for (const ri of on) {
    const rt = s.path.routes[ri];
    const i = rt.cells.findIndex(([x, y]) => x === c && y === r);
    const a = Math.max(TILE * 1.2, (i - TUNNEL_HALF) * TILE), b = Math.min(rt.length - TILE * 1.2, (i + TUNNEL_HALF) * TILE);
    if (b - a < TILE * 2) continue;
    if (s.digs.some((t) => t.route === ri && t.a < b && t.b > a)) return false; // a tunnel's there already
    spans.push({ route: ri, a, b });
  }
  if (!spans.length) return false;
  for (const sp of spans) s.digs.push({ ...sp, from: pointAt(s, sp.a, sp.route), to: pointAt(s, sp.b, sp.route) });
  s.tunnelsLeft -= 1;
  s.stats.dug += 1;
  const x = (c + 0.5) * TILE, y = (r + 0.5) * TILE;
  s.events.push({ type: 'tunnel', x, y, left: s.tunnelsLeft });
  return true;
}

/** An ant got home: its crumbs come back, and any candy it carried counts. */
function raidHome(s, a) {
  s.crumbs += a.cost ?? 0;
  if (!a.carry) return;
  s.stolen += a.carry;
  s.crumbs += RAID_HOME_CRUMBS * a.carry;
  if (s.swap) ticks(s, a);
  const h = oneWay(s) ? s.basket : (s.path.routes[a.route ?? 0] ?? s.path.routes[0]).points[0];
  s.events.push({ type: 'home', n: a.carry, home: s.stolen, goal: s.goal, x: h.x, y: h.y - 20 });
  if (s.stolen >= s.goal) end(s, 'won', 'home');
}

/** Bonked! The ant rolls home dizzy (its crumbs come back, the candy rolls back to the basket). */
function dizzy(s, a, p) {
  s.crumbs += a.cost ?? 0;
  s.stats.dizzy += 1;
  s.events.push({ type: 'dizzy', kind: a.kind, x: p.x, y: p.y });
  if (a.carry) {
    s.candies += a.carry;
    s.events.push({ type: 'dropped', n: a.carry, x: p.x, y: p.y, left: s.candies });
  }
  const n = ANTS[a.kind].split ?? 0;
  if (n) {
    const L = routeLength(s, a);
    for (let k = 0; k < n; k++) {
      const b = newAnt(s, ANTS[a.kind].into ?? 'bean', a.route ?? 0, Math.max(0, Math.min(L - 1, a.d + (k - (n - 1) / 2) * 16)));
      b.dir = a.dir;
      s.ants.push(b);
    }
    s.events.push({ type: 'split', kind: a.kind, x: p.x, y: p.y, n });
  }
}

/** How dangerous a route is: tower damage it walks through (tunnels count for nothing). */
export function routeDanger(s, ri) {
  const rt = s.path.routes[ri];
  let sum = 0;
  for (let d = 0; d < rt.length; d += TILE / 2) {
    if (s.digs.some((t) => t.route === ri && d > t.a && d < t.b)) continue;
    sum += spotDanger(s, pointAt(s, d, ri));
  }
  return sum;
}
function spotDanger(s, p) {
  let k = 0;
  for (const t of s.towers) {
    const st = statsOf(s, t.kind, t.level);
    if (t.quiet || gap(s, t, p) > reach(s, t, st.range)) continue;
    k += st.every ? st.dmg / st.every : t.kind === 'caramel' ? 1 : t.kind === 'jawbreaker' ? 2 : 0.3;
  }
  return k;
}

/**
 * A robot raider (for the tests, and the robot button): picks the safest
 * path, digs its tunnels under the worst spots, sends fire ants while there
 * are towers to chew, and otherwise the toughest ants it can afford.
 */
export function autoRaid(s) {
  if (!isRaid(s) || s.phase === 'won') return;
  const routes = raidRoutes(s);
  const best = routes.reduce((a, b) => (routeDanger(s, b) < routeDanger(s, a) ? b : a));
  pickPath(s, (s.swap && wantedPath(s)) ?? best);
  if (s.swap && goodTime(s, (a) => spotDanger(s, antAt(s, a)) > 0)) tryTrick(s);
  while (s.tunnelsLeft > 0) {
    const rt = s.path.routes[s.pick];
    let top = null;
    for (const [c, r] of rt.cells) {
      if (!onPathSpot(s, c, r)) continue;
      const k = spotDanger(s, { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
      if (k > 0 && (!top || k > top.k) && !s.digs.some((t) => t.route === s.pick && Math.abs((t.a + t.b) / 2 - rt.cells.findIndex(([x, y]) => x === c && y === r) * TILE) < TILE * 5)) top = { c, r, k };
    }
    if (!top || !digTunnel(s, top.c, top.r)) break;
  }
  const kinds = insectKinds(s);
  const chewable = s.towers.some((t) => t.kind !== 'jawbreaker' && s.path.routes[s.pick].cells.some(([c, r]) => Math.abs(c - t.c) + Math.abs(r - t.r) === 1));
  const firesOut = s.ants.filter((a) => a.kind === 'fire').length + s.queue.filter((q) => q.kind === 'fire').length;
  const order = ['skunk', 'possum', 'beetle', 'leaf', 'soldier', 'jelly', 'sneaky', 'digger', 'flyer', 'worker', 'runner', 'tiny'].filter((k) => kinds.includes(k));
  if (s.swap?.got.length && s.queue.length + s.ants.length) { if (s.level.list.reduce((n, q, i) => n + q.need - s.swap.got[i], 0) <= s.queue.length + s.ants.length) return; }
  for (const k of kinds) if (!order.includes(k) && k !== 'fire') order.push(k);
  if (kinds.includes('tiny') && s.towers.some((t) => t.kind === 'jawbreaker')) order.unshift('tiny');
  for (let n = 0; n < 40; n++) {
    let kind = null;
    if (kinds.includes('fire') && chewable && firesOut + n < 2 && canSend(s, 'fire')) kind = 'fire';
    else kind = order.find((k) => canSend(s, k));
    if (!kind || !sendAnt(s, kind)) break;
  }
}
