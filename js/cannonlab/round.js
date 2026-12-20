// Candy Cannons: the rules (pure, no DOM), a side-on artillery game.
//
// The farmer's island is on the left, the Candy Pirates' galleon on the
// right, open sea between. Turns go: you fire, the pirates fire back, then
// the galleon sails a little closer.
//
//   You win if you sink the galleon, or hold it off the beach until the tide
//   turns (`hold` pirate turns).
//   They win if the galleon reaches the beach (they storm ashore), or knock
//   the farmer's cheer to nothing.
//
// The ground is a classic tank-wars heightmap: one land height and one
// crystal height per column. Blasts dig craters out of land and crystal.
// Shots that land in the sea can't blow up water: they crystallize it into
// rock candy, which builds up from the sea floor. Rock candy that breaks the
// surface is a reef the galleon can't sail past until it shoots it away.
//
// World units: x right, y up, the sea surface at y = SEA. Losing a round
// costs nothing on the farm.

export const WORLD_W = 1600;
export const WORLD_H = 900;
export const SEA = 200;
export const COL = 4;                       // world units per column
export const COLS = WORLD_W / COL;
export const G = 520;                       // gravity
export const MAX_SPEED = 1000;
export const MIN_SPEED = 160;
export const WIND_ACC = 60;                 // wind 1.0 = this much sideways pull
export const FLOOR = 24;                    // nothing digs below this
export const DRAFT = 14;                    // rock candy this close under the surface blocks the ship
export const BOW = 92;                      // galleon's half-length
export const BEACH = 590;                   // where the island meets the sea
export const FARMER_X = 210;
export const FARMER_R = 30;                 // farmer's hit radius
export const START_CHEER = 120;
const STEP = 1 / 120;
const SETTLE = 0.7;                         // pause after the last shot lands
const AIM_PAUSE = 1.1;                      // the pirates "take aim"
const SAIL_SECS = 1.4;

/**
 * What goes in the cannon. r: blast radius; dmg: damage at the centre;
 * drift: how much the wind pushes it; ice: how much sea it crystallizes.
 */
export const AMMO = Object.freeze({
  gumball: { name: 'Gumball', r: 34, dmg: 30, drift: 1, ice: 22, iceR: 30, say: 'Plain and dependable' },
  jawbreaker: { name: 'Jawbreaker', r: 22, dmg: 48, drift: 0.35, ice: 10, iceR: 20, say: 'Heavy: big damage, little blast, wind barely moves it' },
  sprinkle: { name: 'Sprinkle Bomb', r: 22, dmg: 14, drift: 1.1, ice: 8, iceR: 18, split: 6, say: 'Bursts into six little blasts' },
  jelly: { name: 'Bouncy Jelly', r: 32, dmg: 30, drift: 1, ice: 16, iceR: 26, bounces: 3, say: 'Bounces (and skips on water) before it pops' },
  rock: { name: 'Rock Candy', r: 0, dmg: 0, drift: 0.8, ice: 95, iceR: 54, build: true, say: 'Builds a crystal wall where it lands' },
  mine: { name: 'Popping Candy', r: 40, dmg: 40, drift: 0.9, ice: 0, iceR: 0, mine: true, say: 'Floats on the sea. Pops when the ship sails into it' },
  pirate: { name: 'Pirate Gumball', r: 30, dmg: 20, drift: 1, ice: 20, iceR: 28 },
  bit: { name: 'Sprinkle', r: 18, dmg: 9, drift: 1, ice: 8, iceR: 14 },
});
/** The kinds you can pick, in button order. */
export const LOADOUT_KINDS = Object.freeze(['gumball', 'jawbreaker', 'sprinkle', 'jelly', 'rock', 'mine']);

/**
 * The levels. wind: the most wind a turn can have; err: how far off the
 * pirates' first shot is (it shrinks as they find their range); shots: shots
 * per pirate turn; sail: how far the galleon sails each turn; hold: pirate
 * turns to hold out for; bob: how much the galleon rides the waves;
 * ammo: more of some kinds than usual. Later levels add: preview (seconds of
 * aiming dots, 0 for none), fix (hull mended each turn), push (hits knock
 * the ship back), grav (gravity), size (ship size), bouncy (your shots
 * bounce), only (one kind of ammo, as many as you like), shots: 0 (they
 * never fire), and night / fog (how it looks). blurb: the level list's line.
 */
export const LEVELS = Object.freeze([
  { name: 'Calm Cove', wind: 0.25, hp: 90, err: 0.24, minErr: 0.06, shots: 1, sail: 85, hold: 10, bob: 0, start: 1380, blurb: 'Barely a breeze. Learn to aim.' },
  { name: 'Breezy Bay', wind: 1.0, hp: 110, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 10, bob: 0, start: 1380, blurb: 'Wind! It changes every turn.' },
  { name: 'Rough Water', wind: 1.5, hp: 120, err: 0.2, minErr: 0.045, shots: 1, sail: 95, hold: 11, bob: 14, start: 1400, blurb: 'Strong wind, and the ship rides the waves.' },
  { name: 'The Boss Galleon', wind: 1.2, hp: 170, err: 0.26, minErr: 0.07, shots: 2, sail: 90, hold: 12, bob: 6, start: 1400, boss: true, blurb: 'Big hull, two cannons. Good luck!' },
  { name: 'Windy Point', wind: 2.0, hp: 130, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 11, bob: 0, start: 1400, blurb: 'Very windy! Watch the flag.' },
  { name: 'Swift Sloop', wind: 1.2, hp: 110, err: 0.22, minErr: 0.05, shots: 1, sail: 125, hold: 9, bob: 4, start: 1460, blurb: 'A fast little ship. Quick!' },
  { name: 'Two Gunners', wind: 1.0, hp: 140, err: 0.24, minErr: 0.06, shots: 2, sail: 90, hold: 11, bob: 6, start: 1400, blurb: 'Two cannons on a smaller ship.' },
  { name: 'Stormy Seas', wind: 2.0, hp: 150, err: 0.2, minErr: 0.045, shots: 1, sail: 95, hold: 12, bob: 20, start: 1420, blurb: 'Wild wind and big waves.' },
  { name: 'Iron Hull', wind: 1.3, hp: 230, err: 0.22, minErr: 0.05, shots: 1, sail: 85, hold: 13, bob: 8, start: 1420, ammo: { jawbreaker: 6 }, blurb: 'A tough hull. Extra jawbreakers!' },
  { name: 'The Pirate Admiral', wind: 1.6, hp: 240, err: 0.22, minErr: 0.05, shots: 2, sail: 95, hold: 13, bob: 12, start: 1440, boss: true, ammo: { jawbreaker: 5, mine: 3 }, blurb: 'The biggest pirate of all!' },
  // ---- Harder ----
  { name: 'Choppy Channel', wind: 1.4, hp: 160, err: 0.2, minErr: 0.05, shots: 1, sail: 95, hold: 12, bob: 16, start: 1420, blurb: 'Choppy water all the way in.' },
  { name: 'Far Horizon', wind: 1.3, hp: 150, err: 0.2, minErr: 0.05, shots: 1, sail: 110, hold: 12, bob: 6, start: 1540, blurb: 'They start a long way out.' },
  { name: 'Short Sight', wind: 1.2, hp: 150, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 12, bob: 6, start: 1420, preview: 0.3, blurb: 'Only a few aiming dots!' },
  { name: 'Twin Gunners', wind: 1.5, hp: 170, err: 0.24, minErr: 0.05, shots: 2, sail: 95, hold: 12, bob: 10, start: 1420, blurb: 'Two cannons and a bumpy sea.' },
  { name: 'The Patch-Up Crew', wind: 1.2, hp: 160, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 12, bob: 6, start: 1420, fix: 12, blurb: 'They patch the ship every turn!' },
  { name: 'Squall Line', wind: 2.4, hp: 160, err: 0.2, minErr: 0.045, shots: 1, sail: 95, hold: 12, bob: 14, start: 1420, blurb: 'Big gusts. Watch the flag!' },
  { name: 'Quick Clipper', wind: 1.2, hp: 140, err: 0.2, minErr: 0.05, shots: 1, sail: 135, hold: 10, bob: 6, start: 1500, blurb: 'The fastest ship yet!' },
  { name: 'Sharpshooters', wind: 1.2, hp: 160, err: 0.12, minErr: 0.03, shots: 2, sail: 90, hold: 12, bob: 6, start: 1420, blurb: 'These pirates aim well. Be quick!' },
  { name: 'Ironclad', wind: 1.3, hp: 280, err: 0.22, minErr: 0.05, shots: 1, sail: 85, hold: 14, bob: 8, start: 1440, ammo: { jawbreaker: 7 }, blurb: 'A very tough hull. Lots of jawbreakers.' },
  { name: 'Captain Taffybeard', wind: 1.7, hp: 200, err: 0.28, minErr: 0.06, shots: 2, sail: 90, hold: 14, bob: 12, start: 1440, fix: 6, boss: true, ammo: { jawbreaker: 6 }, blurb: 'A big boss who patches up!' },
  { name: 'Big Swell', wind: 1.4, hp: 170, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 12, bob: 28, start: 1420, blurb: 'Huge waves lift the ship up and down.' },
  { name: 'Gale Force', wind: 2.8, hp: 170, err: 0.2, minErr: 0.045, shots: 1, sail: 95, hold: 12, bob: 14, start: 1420, preview: 0.4, blurb: 'A howling gale!' },
  { name: 'No Dots', wind: 1.0, hp: 150, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 12, bob: 6, start: 1420, preview: 0, blurb: 'No aiming dots at all. Feel it!' },
  { name: 'Three Cannons', wind: 1.3, hp: 170, err: 0.28, minErr: 0.06, shots: 3, sail: 90, hold: 12, bob: 8, start: 1420, blurb: 'Three shots every turn!' },
  { name: 'Close Quarters', wind: 1.2, hp: 200, err: 0.22, minErr: 0.05, shots: 1, sail: 70, hold: 14, bob: 6, start: 1220, blurb: 'Already close, sailing slowly.' },
  { name: 'Patchwork Hull', wind: 1.4, hp: 200, err: 0.22, minErr: 0.05, shots: 1, sail: 90, hold: 13, bob: 8, start: 1420, fix: 20, ammo: { jawbreaker: 6 }, blurb: 'Big repairs every turn. Hit hard!' },
  { name: 'Night Raid', wind: 1.4, hp: 190, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 13, bob: 8, start: 1420, preview: 0.35, night: true, blurb: 'A raid by moonlight.' },
  { name: 'Fog Bank', wind: 1.3, hp: 190, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 13, bob: 8, start: 1420, fog: true, blurb: 'The ship hides in the fog.' },
  { name: 'Storm and Steel', wind: 2.4, hp: 230, err: 0.26, minErr: 0.06, shots: 2, sail: 90, hold: 14, bob: 20, start: 1440, ammo: { jawbreaker: 6 }, blurb: 'A tough ship in a wild storm.' },
  { name: 'The Pirate Queen', wind: 1.6, hp: 170, err: 0.4, minErr: 0.08, shots: 3, sail: 90, hold: 15, bob: 14, start: 1440, fix: 6, boss: true, ammo: { jawbreaker: 8, mine: 3 }, blurb: 'The Queen of the Candy Pirates!' },
  // ---- Strange seas ----
  { name: 'Moon Cove', wind: 0.6, hp: 160, err: 0.22, minErr: 0.05, shots: 1, sail: 90, hold: 12, bob: 6, start: 1420, grav: 0.35, night: true, blurb: 'Floaty moon shots!' },
  { name: 'Heavy Water', wind: 1.0, hp: 170, err: 0.22, minErr: 0.05, shots: 1, sail: 85, hold: 13, bob: 6, start: 1300, grav: 1.4, blurb: 'Heavy shots drop fast.' },
  { name: 'Tiny Raft', wind: 1.2, hp: 70, err: 0.22, minErr: 0.05, shots: 1, sail: 90, hold: 13, bob: 6, start: 1420, size: 0.5, blurb: 'A teeny tiny pirate ship!' },
  { name: 'Giant Galleon', wind: 1.2, hp: 320, err: 0.24, minErr: 0.05, shots: 1, sail: 80, hold: 15, bob: 6, start: 1420, size: 1.6, ammo: { jawbreaker: 6 }, blurb: 'The biggest ship you ever saw!' },
  { name: 'Bumper Boat', wind: 1.2, hp: 220, err: 0.22, minErr: 0.05, shots: 1, sail: 110, hold: 13, bob: 6, start: 1420, push: 3, blurb: 'Every hit bumps them back!' },
  { name: 'Jelly World', wind: 1.4, hp: 180, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 13, bob: 8, start: 1420, bouncy: true, blurb: 'Everything you fire bounces!' },
  { name: 'Sprinkle Storm', wind: 1.2, hp: 200, err: 0.22, minErr: 0.05, shots: 1, sail: 90, hold: 13, bob: 6, start: 1420, only: 'sprinkle', blurb: 'Nothing but sprinkle bombs!' },
  { name: 'Rock Wall', wind: 1.0, hp: 200, err: 0.22, minErr: 0.05, shots: 1, sail: 120, hold: 9, bob: 4, start: 1420, only: 'rock', blurb: 'Only rock candy. Build walls until the tide turns!' },
  { name: 'Popping Party', wind: 1.0, hp: 160, err: 0.22, minErr: 0.05, shots: 1, sail: 110, hold: 12, bob: 4, start: 1420, only: 'mine', blurb: 'Only popping candy. Fill the sea!' },
  { name: 'Silent Ship', wind: 1.2, hp: 200, err: 0.2, minErr: 0.05, shots: 0, sail: 150, hold: 9, bob: 6, start: 1520, blurb: 'They never fire. They just sail. Fast!' },
  { name: 'Hurricane', wind: 3.2, hp: 160, err: 0.2, minErr: 0.045, shots: 1, sail: 90, hold: 12, bob: 16, start: 1420, blurb: 'The wildest wind of all!' },
  { name: 'Bouncy Castle', wind: 1.2, hp: 220, err: 0.22, minErr: 0.05, shots: 1, sail: 105, hold: 13, bob: 8, start: 1420, bouncy: true, push: 2, blurb: 'Bouncy shots and a bumper boat!' },
  { name: 'Feather Cannon', wind: 2.2, hp: 170, err: 0.22, minErr: 0.05, shots: 1, sail: 90, hold: 12, bob: 6, start: 1420, grav: 0.5, blurb: 'Light shots, strong wind. Whee!' },
  { name: 'Pocket Pirates', wind: 1.3, hp: 90, err: 0.26, minErr: 0.06, shots: 3, sail: 90, hold: 13, bob: 10, start: 1420, size: 0.6, blurb: 'A tiny ship with three cannons!' },
  { name: 'Midnight Fog', wind: 1.3, hp: 190, err: 0.22, minErr: 0.05, shots: 1, sail: 95, hold: 13, bob: 8, start: 1420, preview: 0.3, night: true, fog: true, blurb: 'Dark and foggy. Can you find them?' },
  { name: 'Fix-It Pirates', wind: 1.0, hp: 160, err: 0.3, minErr: 0.08, shots: 1, sail: 55, hold: 11, bob: 6, start: 1420, fix: 24, blurb: 'They fix everything! Hold them off.' },
  { name: 'Moon Storm', wind: 1.8, hp: 180, err: 0.22, minErr: 0.05, shots: 1, sail: 90, hold: 13, bob: 10, start: 1420, grav: 0.4, night: true, blurb: 'Moon shots in a storm!' },
  { name: 'Topsy Tide', wind: 1.2, hp: 200, err: 0.22, minErr: 0.05, shots: 1, sail: 90, hold: 13, bob: 40, start: 1420, blurb: 'Giant waves toss the ship about!' },
  { name: 'Everything Bounces', wind: 1.5, hp: 220, err: 0.22, minErr: 0.05, shots: 1, sail: 100, hold: 13, bob: 10, start: 1420, grav: 0.6, bouncy: true, push: 2, blurb: 'Floaty, bouncy and bumpy!' },
  { name: 'The Pirate King', wind: 1.6, hp: 210, err: 0.34, minErr: 0.07, shots: 2, sail: 85, hold: 16, bob: 14, start: 1440, size: 1.4, fix: 6, boss: true, ammo: { jawbreaker: 9, mine: 3 }, blurb: 'The King of all the Candy Pirates!' },
]);
const AMMO_COUNTS = { gumball: Infinity, jawbreaker: 3, sprinkle: 2, jelly: 2, rock: 3, mine: 2 };

// ---- Ground ------------------------------------------------------------------------------

const colOf = (x) => Math.max(0, Math.min(COLS - 1, Math.floor(x / COL)));
const colX = (i) => i * COL + COL / 2;

/** The starting island: a hill on the left, a sandy shelf, then the sea floor. */
function makeGround(rng) {
  const land = new Float32Array(COLS);
  const bumps = [rng() * 6, rng() * 6, rng() * 6];
  for (let i = 0; i < COLS; i++) {
    const x = colX(i);
    let h;
    if (x < BEACH) {
      // A rolling hill, highest near the farmer, down to the beach.
      const u = x / BEACH;
      h = SEA + 16 + 230 * Math.cos(Math.min(1, Math.max(0, (u - 0.3) / 0.7)) * Math.PI / 2) ** 1.4
        + (u < 0.3 ? -40 * ((0.3 - u) / 0.3) ** 2 : 0);
    } else {
      // Below the beach, the sea floor shelves down and levels out.
      const u = Math.min(1, (x - BEACH) / 260);
      h = SEA + 16 - (SEA - 70) * (1 - (1 - u) ** 2) - 16 * u;
    }
    h += Math.sin(x / 47 + bumps[0]) * 5 + Math.sin(x / 19 + bumps[1]) * 2;
    if (x > BEACH + 300) h += Math.sin(x / 90 + bumps[2]) * 8;
    land[i] = Math.max(FLOOR, h);
  }
  return land;
}

/** Gravity on this level (the moon is floaty, heavy water isn't). */
export const grav = (s) => G * (s.level.grav ?? 1);
/** How big the galleon is on this level (1 = normal). */
export const shipSize = (s) => s.level.size ?? 1;

export const groundAt = (s, x) => { const i = colOf(x); return s.land[i] + s.crystal[i]; };
export const isWater = (s, x) => groundAt(s, x) < SEA;
const farmerY = (s) => groundAt(s, s.farmer.x);
/** The galleon's hull centre (it rides the waves on rough levels). */
export const shipY = (s) => SEA + (s.level.bob ? Math.sin(s.time * 1.3) * s.level.bob : 0);

// ---- A new round --------------------------------------------------------------------------

export function newRound(rng = Math.random, levelIndex = 0) {
  const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, levelIndex))];
  const land = makeGround(rng);
  const s = {
    levelIndex, level,
    phase: 'aim',          // aim | flight | settle | pirate | sail | won | lost
    timer: 0,
    time: 0,
    turn: 1,
    land,
    crystal: new Float32Array(COLS),
    scorch: new Float32Array(COLS),
    farmer: { x: FARMER_X, cheer: START_CHEER },
    ship: { x: level.start, hp: level.hp, max: level.hp, sailFrom: level.start, sailTo: level.start, aground: false, ashore: false },
    ammo: level.only ? Object.fromEntries(LOADOUT_KINDS.map((k) => [k, k === level.only ? Infinity : 0])) : { ...AMMO_COUNTS, ...level.ammo },
    pick: level.only ?? 'gumball',
    aim: { angle: 0.75, power: 0.62 },   // angle in radians up from the right; power 0..1
    wind: 0,
    shots: [],
    mines: [],
    crops: [],
    flightOf: 'you',
    pirateErr: level.err,
    pirateTarget: null,
    pirateShotsLeft: 0,
    holdLeft: level.hold,
    stats: { shots: 0, hits: 0, crystal: 0 },
    why: null,
    events: [],
  };
  s.wind = rollWind(s, rng);
  // Candy crops dotted over the island (scenery; blasts fling them).
  // kind is an index into the farm's crop list (the first eight).
  for (let x = 40; x < BEACH - 40; x += 44 + rng() * 22) {
    if (Math.abs(x - FARMER_X) < 60) continue;
    s.crops.push({ x, kind: Math.floor(rng() * 8), alive: true, seed: Math.floor(rng() * 1000) });
  }
  return s;
}

function rollWind(s, rng) {
  const w = (rng() * 2 - 1) * s.level.wind;
  return Math.round(w * 10) / 10;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

// ---- Your turn --------------------------------------------------------------------------------

export const canFire = (s) => s.phase === 'aim';

/** Where the cannon's mouth is, for a given aim. */
export function muzzle(s, angle = s.aim.angle) {
  const x = s.farmer.x + 26, y = farmerY(s) + 30;
  return { x: x + Math.cos(angle) * 34, y: y + Math.sin(angle) * 34 };
}

export function setAim(s, angle, power) {
  s.aim.angle = Math.max(0.05, Math.min(Math.PI / 2 - 0.02, angle));
  s.aim.power = Math.max(0, Math.min(1, power));
}

export function pickAmmo(s, kind) {
  if (!LOADOUT_KINDS.includes(kind) || !(s.ammo[kind] > 0)) return false;
  s.pick = kind;
  return true;
}

const speedOf = (power) => MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;

/** Fire the cannon with the current aim and ammo. */
export function fire(s) {
  if (!canFire(s)) return false;
  const kind = s.pick;
  if (!(s.ammo[kind] > 0)) return false;
  s.ammo[kind] -= 1;
  const m = muzzle(s);
  const v = speedOf(s.aim.power);
  launch(s, kind, m.x, m.y, Math.cos(s.aim.angle) * v, Math.sin(s.aim.angle) * v, 'you');
  s.stats.shots += 1;
  s.phase = 'flight';
  s.flightOf = 'you';
  s.events.push({ type: 'fire', who: 'you', kind, x: m.x, y: m.y });
  if (s.ammo[kind] <= 0) s.pick = LOADOUT_KINDS.find((k) => s.ammo[k] > 0) ?? kind;
  return true;
}

/**
 * The first stretch of a shot's path (no wind, the first `secs` seconds),
 * for the aiming guide. The rest you have to judge.
 */
export function previewPath(s, secs = s.level.preview ?? 0.55, n = 14) {
  if (secs <= 0) return [];
  const m = muzzle(s);
  const v = speedOf(s.aim.power);
  const vx = Math.cos(s.aim.angle) * v, vy = Math.sin(s.aim.angle) * v;
  const pts = [];
  for (let i = 1; i <= n; i++) {
    const t = (secs * i) / n;
    pts.push({ x: m.x + vx * t, y: m.y + vy * t - (grav(s) * t * t) / 2 });
  }
  return pts;
}

let nextId = 1;
function launch(s, kind, x, y, vx, vy, who) {
  const a = AMMO[kind];
  const bounces = a.bounces ?? (s.level.bouncy && who === 'you' && kind !== 'bit' ? 2 : 0);
  s.shots.push({ id: nextId++, kind, who, x, y, vx, vy, age: 0, bounces, trail: [] });
}

// ---- The clock ---------------------------------------------------------------------------------

export function step(s, dt, rng = Math.random) {
  s.time += dt;
  if (s.phase === 'won' || s.phase === 'lost') {
    s.timer += dt;
    return;
  }
  // Flight is stepped in small fixed steps so fast shots don't skip through the ground.
  let left = dt;
  while (left > 0) {
    const h = Math.min(STEP, left);
    left -= h;
    for (const shot of [...s.shots]) moveShot(s, shot, h);
  }
  // Mines bob where they float; a ship sailing onto one sets it off (in sail()).
  if (s.phase === 'flight' && !s.shots.length) { s.phase = 'settle'; s.timer = 0; }
  if (s.phase === 'settle') {
    s.timer += dt;
    if (s.timer >= SETTLE && !checkEnd(s)) afterSettle(s, rng);
  } else if (s.phase === 'pirate') {
    s.timer += dt;
    if (s.timer >= AIM_PAUSE) {
      pirateFire(s, rng);
      s.pirateShotsLeft -= 1;
      s.phase = 'flight';
      s.flightOf = 'pirate';
    }
  } else if (s.phase === 'sail') {
    s.timer += dt;
    const p = Math.min(1, s.timer / SAIL_SECS);
    const e = 1 - (1 - p) ** 2;
    s.ship.x = s.ship.sailFrom + (s.ship.sailTo - s.ship.sailFrom) * e;
    hitMines(s);
    if (checkEnd(s)) return;
    if (p >= 1) {
      if (s.ship.ashore) { end(s, 'lost', 'landed'); return; }
      newTurn(s, rng);
    }
  }
}

/** Who goes next, once the shots have landed. */
function afterSettle(s, rng) {
  if (s.flightOf === 'pirate') {
    if (s.pirateShotsLeft > 0) { s.phase = 'pirate'; s.timer = AIM_PAUSE * 0.5; return; }
    startSail(s);
    return;
  }
  // Your shot is done: the pirates' turn (some just sail).
  s.flightOf = 'pirate';
  if (!s.level.shots) { startSail(s); return; }
  s.pirateShotsLeft = s.level.shots;
  s.pirateTarget = chooseTarget(s);
  s.phase = 'pirate';
  s.timer = 0;
  s.events.push({ type: 'turn', who: 'pirates', target: s.pirateTarget.kind });
}

function startSail(s) {
  s.holdLeft -= 1;
  if (s.holdLeft <= 0) {
    end(s, 'won', 'tide');
    return;
  }
  const stop = reefStop(s, s.ship.x - s.level.sail);
  s.ship.sailFrom = s.ship.x;
  s.ship.sailTo = stop.x;
  s.ship.aground = !!stop.reef;
  s.ship.ashore = !!stop.shore;
  s.phase = 'sail';
  s.timer = 0;
  s.events.push({ type: stop.reef ? 'aground' : 'sail', x: s.ship.sailTo });
}

function newTurn(s, rng) {
  s.turn += 1;
  if (s.level.fix && s.ship.hp < s.ship.max) {
    const fixed = Math.min(s.level.fix, s.ship.max - s.ship.hp);
    s.ship.hp += fixed;
    s.events.push({ type: 'repair', hp: fixed });
  }
  s.flightOf = 'you';
  s.wind = rollWind(s, rng);
  s.phase = 'aim';
  s.timer = 0;
  s.events.push({ type: 'turn', who: 'you', wind: s.wind });
}

/**
 * Sailing left towards `want`: where the galleon's x stops. Rock candy near
 * the surface blocks it (reef: true); the island's own shallows are the
 * beach, where the pirates go ashore (shore: true).
 */
export function reefStop(s, want) {
  const bow = BOW * shipSize(s);
  const from = s.ship.x - bow;
  for (let x = from; x >= want - bow; x -= COL) {
    const i = colOf(x);
    if (s.land[i] + s.crystal[i] < SEA - DRAFT) continue;
    const stopAt = Math.min(s.ship.x, x + COL + bow + 4);
    if (s.crystal[i] > 1) return { x: stopAt, reef: true };
    return { x: stopAt, shore: true };
  }
  return { x: want };
}

/** The rock candy in front of the bow that's stopping the ship, if any. */
export function reefAhead(s) {
  let best = null;
  const bow = BOW * shipSize(s);
  for (let x = s.ship.x - bow - 2; x > s.ship.x - bow - 140 && x > 0; x -= COL) {
    const i = colOf(x);
    const h = s.land[i] + s.crystal[i];
    if (s.crystal[i] > 1 && h >= SEA - DRAFT && (!best || h > best.y)) best = { x, y: h };
  }
  return best;
}

function hitMines(s) {
  for (const m of [...s.mines]) {
    const bow = BOW * shipSize(s);
    if (s.ship.x - bow <= m.x + 6) {
      s.mines = s.mines.filter((o) => o !== m);
      s.ship.sailTo = Math.max(s.ship.x, m.x + bow + 6);
      s.ship.sailFrom = s.ship.x;
      s.timer = SAIL_SECS;
      explode(s, 'mine', m.x, SEA + 4, 'you', { direct: true });
    }
  }
}

function checkEnd(s) {
  if (s.phase === 'won' || s.phase === 'lost') return true;
  if (s.ship.hp <= 0) return end(s, 'won', 'sunk');
  if (s.farmer.cheer <= 0) return end(s, 'lost', 'cheer');
  return false;
}

function end(s, phase, why) {
  s.phase = phase;
  s.why = why;
  s.timer = 0;
  s.shots = [];
  s.events.push({ type: phase === 'won' ? 'win' : 'lose', why });
  return true;
}

// ---- Shots in the air ---------------------------------------------------------------------------

/** Is (x, y) inside the galleon? Hull, and the sails above it. */
export function inShip(s, x, y) {
  const sx = s.ship.x, sy = shipY(s), z = shipSize(s);
  if (x > sx - BOW * z && x < sx + BOW * z && y > sy - 18 * z && y < sy + 62 * z) return true; // hull
  if (x > sx - 70 * z && x < sx + 46 * z && y >= sy + 62 * z && y < sy + 175 * z) return true;  // sails and masts
  return false;
}

/** How far (x, y) is from the hull (0 inside). */
function shipDist(s, x, y) {
  const sx = s.ship.x, sy = shipY(s), z = shipSize(s);
  const dx = Math.max(sx - BOW * z - x, 0, x - (sx + BOW * z));
  const dy = Math.max(sy - 18 * z - y, 0, y - (sy + 175 * z));
  return Math.hypot(dx, dy);
}

function moveShot(s, shot, h) {
  const a = AMMO[shot.kind];
  shot.age += h;
  shot.vx += s.wind * WIND_ACC * a.drift * h;
  shot.vy -= grav(s) * h;
  const px = shot.x, py = shot.y;
  shot.x += shot.vx * h;
  shot.y += shot.vy * h;
  if (shot.trail.length === 0 || shot.age - shot.trail[shot.trail.length - 1].age > 0.04) {
    shot.trail.push({ x: shot.x, y: shot.y, age: shot.age });
    if (shot.trail.length > 14) shot.trail.shift();
  }
  // Off the sides: gone with a distant plop.
  if (shot.x < -60 || shot.x > WORLD_W + 60) {
    remove(s, shot);
    s.events.push({ type: 'miss', x: shot.x });
    return;
  }
  // Pirate shots can't hit their own ship; yours can't hit the farmer on the way out.
  if (shot.who === 'you' && inShip(s, shot.x, shot.y)) {
    if (shot.kind === 'rock') { remove(s, shot); s.events.push({ type: 'clonk', x: shot.x, y: shot.y }); return; }
    land(s, shot, shot.x, shot.y, { direct: true });
    return;
  }
  if (shot.who === 'pirate' && shot.age > 0.15 && Math.hypot(shot.x - s.farmer.x, shot.y - (farmerY(s) + 24)) < FARMER_R) {
    land(s, shot, shot.x, shot.y, { direct: true, farmer: true });
    return;
  }
  const g = groundAt(s, shot.x);
  const water = g < SEA;
  const surface = water ? SEA : g;
  if (shot.y <= surface) {
    // Find roughly where it crossed the surface.
    const t = (py - surface) / Math.max(1e-6, py - shot.y);
    const hx = px + (shot.x - px) * Math.min(1, Math.max(0, t));
    if (shot.bounces > 0) {
      shot.bounces -= 1;
      bounce(s, shot, hx, surface, water);
      return;
    }
    land(s, shot, hx, surface, { water });
  }
}

function bounce(s, shot, x, y, water) {
  // Reflect off the slope (water is flat), losing some speed.
  let nx = 0, ny = 1;
  if (!water) {
    const dh = groundAt(s, x + COL * 2) - groundAt(s, x - COL * 2);
    const len = Math.hypot(dh, COL * 4);
    nx = -dh / len; ny = (COL * 4) / len;
  }
  const d = shot.vx * nx + shot.vy * ny;
  shot.vx = (shot.vx - 2 * d * nx) * (water ? 0.82 : 0.7);
  shot.vy = (shot.vy - 2 * d * ny) * (water ? 0.55 : 0.6);
  if (shot.vy < 120) shot.vy = 120;
  shot.x = x;
  shot.y = y + 2;
  s.events.push({ type: water ? 'skip' : 'bounce', x, y });
}

function remove(s, shot) {
  s.shots = s.shots.filter((o) => o !== shot);
}

/** A shot comes down at (x, y). */
function land(s, shot, x, y, { water = false, direct = false, farmer = false } = {}) {
  remove(s, shot);
  const a = AMMO[shot.kind];
  if (a.split) {
    // A sprinkle bomb bursts into little ones, flung up and out.
    if (water && !direct) crystallize(s, x, AMMO.bit.iceR, AMMO.bit.ice, true);
    else explode(s, 'bit', x, y, shot.who, { direct });
    for (let i = 0; i < a.split; i++) {
      const ang = Math.PI * (0.2 + 0.6 * (i / (a.split - 1)));
      const v = 190 + (i % 2) * 70;
      launch(s, 'bit', x, y + 6, Math.cos(ang) * v + shot.vx * 0.15, Math.sin(ang) * v, shot.who);
    }
    s.events.push({ type: 'burst', x, y });
    return;
  }
  if (a.mine && water && !direct) {
    s.mines.push({ x, id: shot.id });
    s.events.push({ type: 'mine', x });
    return;
  }
  if (a.build) {
    if (direct) return;
    crystallize(s, x, a.iceR, a.ice, water);
    s.events.push({ type: 'crystal', x, y, big: true, who: shot.who });
    return;
  }
  if (water && !direct) {
    // You can't blow up the sea: it crystallizes into rock candy instead.
    crystallize(s, x, a.iceR, a.ice, true);
    s.events.push({ type: 'splash', x, y: SEA, kind: shot.kind, who: shot.who });
    // A splash right beside the hull still rocks the boat a little.
    if (shot.who === 'you') damageShip(s, x, y, a.r * 0.8, a.dmg * 0.5, shot.kind);
    return;
  }
  explode(s, shot.kind, x, y, shot.who, { direct, farmer });
}

/** A candy blast: dig a crater, fling crops, hurt whoever's close. */
function explode(s, kind, x, y, who, { direct = false, farmer = false } = {}) {
  const a = AMMO[kind];
  crater(s, x, y, a.r);
  s.events.push({ type: 'boom', x, y, r: a.r, kind, who, direct });
  for (const c of s.crops) {
    if (c.alive && Math.abs(c.x - x) < a.r + 14 && Math.abs(groundAt(s, c.x) - y) < a.r + 30) {
      c.alive = false;
      s.events.push({ type: 'fling', crop: c.kind, x: c.x, y: groundAt(s, c.x), dir: Math.sign(c.x - x) || 1 });
    }
  }
  if (who === 'you') damageShip(s, x, y, a.r, a.dmg, kind, direct);
  // Anyone's blast can rattle the farmer, but yours only a little.
  const fy = farmerY(s) + 24;
  const d = farmer ? 0 : Math.max(0, Math.hypot(x - s.farmer.x, y - fy) - FARMER_R * 0.6);
  if (d < a.r + 6) {
    const hurt = Math.round(a.dmg * (1 - d / (a.r + 6)) * (who === 'you' ? 0.4 : 1));
    if (hurt > 0) {
      s.farmer.cheer = Math.max(0, s.farmer.cheer - hurt);
      s.events.push({ type: 'farmerHit', dmg: hurt });
    }
  }
}

function damageShip(s, x, y, r, dmg, kind, direct = false) {
  const d = direct ? 0 : shipDist(s, x, y);
  if (d >= r) return;
  const hurt = Math.round(dmg * (direct ? 1 : 1 - d / r));
  if (hurt <= 0) return;
  s.ship.hp = Math.max(0, s.ship.hp - hurt);
  s.stats.hits += 1;
  s.events.push({ type: 'shipHit', dmg: hurt, x, y, kind });
  // Bumper boats: a hit knocks the galleon back out to sea.
  if (s.level.push && s.ship.hp > 0 && s.phase !== 'sail') {
    const back = Math.min(WORLD_W - BOW * shipSize(s) - 20, s.ship.x + hurt * s.level.push) - s.ship.x;
    if (back > 0) {
      s.ship.x += back;
      s.ship.sailFrom = s.ship.sailTo = s.ship.x;
      s.ship.aground = false;
      s.events.push({ type: 'pushed', dx: back });
    }
  }
}

/** Dig a round crater: crystal goes first, then land. Nothing digs below the floor. */
export function crater(s, cx, cy, r) {
  if (r <= 0) return;
  for (let i = colOf(cx - r); i <= colOf(cx + r); i++) {
    const dx = colX(i) - cx;
    if (Math.abs(dx) >= r) continue;
    const h = Math.sqrt(r * r - dx * dx);
    const bottom = cy - h, top = cy + h;
    const total = s.land[i] + s.crystal[i];
    if (total <= bottom) continue;
    // The part of this column inside the circle is removed; what's above falls down.
    let cut = Math.min(total, top) - bottom;
    const fromCrystal = Math.min(s.crystal[i], cut);
    s.crystal[i] -= fromCrystal;
    cut -= fromCrystal;
    if (cut > 0) {
      const before = s.land[i];
      // The island stays an island: it can be dug down to just above the sea.
      const floor = colX(i) < BEACH ? SEA + 6 : FLOOR;
      s.land[i] = Math.max(Math.min(floor, before), s.land[i] - cut);
      // Blasted island land turns grey and gloomy (sea floor stays sand).
      if (before >= SEA) s.scorch[i] = Math.min(1, s.scorch[i] + 0.5 * (1 - Math.abs(dx) / r) + 0.25);
    }
  }
}

/**
 * Grow rock candy around x: in the sea it builds up from the floor, so a
 * mound first fills to just under the surface and then `amount` more on top
 * (more in the middle). On land it piles up on the ground.
 */
export function crystallize(s, x, r, amount, water) {
  if (r <= 0 || amount <= 0) return;
  let added = 0;
  for (let i = colOf(x - r); i <= colOf(x + r); i++) {
    const dx = colX(i) - x;
    if (Math.abs(dx) >= r) continue;
    const p = Math.sqrt(1 - (dx / r) ** 2);
    const total = s.land[i] + s.crystal[i];
    let want = total + amount * p;
    if (water && total < SEA) want = Math.max(want, SEA - 44 * (1 - p) - 40 + amount * p);
    want = Math.min(want, SEA + 150);
    if (want > total) { s.crystal[i] += want - total; added += want - total; }
  }
  s.stats.crystal += added;
}

// ---- The pirates ------------------------------------------------------------------------------------

/** Their cannon's mouth: on the deck, facing left at the island. */
export function pirateMuzzle(s) {
  const z = shipSize(s);
  return { x: s.ship.x - 58 * z, y: shipY(s) + 44 * z };
}

/** If the way in is blocked, blast the reef; otherwise go for the farmer. */
function chooseTarget(s) {
  const reef = s.ship.aground ? reefAhead(s) : null;
  if (reef) return { kind: 'reef', x: reef.x, y: reef.y };
  return { kind: 'farmer', x: s.farmer.x, y: farmerY(s) + 20 };
}

/**
 * Where a shot from (x, y) at speed v and angle `ang` (pointing left) crosses
 * x = tx: its height there, or -Infinity if it never gets that far.
 */
function heightAt(s, x, y, v, ang, tx, drift = 1) {
  let vx = -Math.cos(ang) * v, vy = Math.sin(ang) * v;
  for (let t = 0; t < 8; t += 1 / 60) {
    vx += s.wind * WIND_ACC * drift / 60;
    vy -= grav(s) / 60;
    const nx = x + vx / 60, ny = y + vy / 60;
    if (nx <= tx) return y + (ny - y) * ((x - tx) / Math.max(1e-6, x - nx));
    x = nx; y = ny;
    if (y < -200) break;
  }
  return -Infinity;
}

/** The speed that lands a pirate shot on (tx, ty), for a given angle. Knows the wind. */
export function solveSpeed(s, from, ang, tx, ty) {
  let lo = 120, hi = 1400;
  for (let k = 0; k < 30; k++) {
    const mid = (lo + hi) / 2;
    if (heightAt(s, from.x, from.y, mid, ang, tx) < ty) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

const gauss = (rng) => {
  let u = 0;
  for (let i = 0; i < 6; i++) u += rng();
  return (u - 3) / 1.2;
};

function pirateFire(s, rng) {
  const t = s.pirateTarget || chooseTarget(s);
  const m = pirateMuzzle(s);
  const ang = 0.6 + rng() * 0.35;
  const v = solveSpeed(s, m, ang, t.x, t.y) * (1 + gauss(rng) * s.pirateErr);
  launch(s, 'pirate', m.x, m.y, -Math.cos(ang) * v, Math.sin(ang) * v, 'pirate');
  // They get their range a bit better every shot.
  s.pirateErr = Math.max(s.level.minErr, s.pirateErr * 0.8);
  s.events.push({ type: 'fire', who: 'pirate', kind: 'pirate', x: m.x, y: m.y });
}

// ---- Summary --------------------------------------------------------------------------------------

export function summary(s) {
  return {
    won: s.phase === 'won',
    why: s.why,
    turns: s.turn,
    shots: s.stats.shots,
    hits: s.stats.hits,
    level: s.levelIndex,
    // Stars: 1 for winning, +1 for sinking them, +1 for keeping most of your cheer.
    stars: s.phase !== 'won' ? 0 : 1 + (s.why === 'sunk' ? 1 : 0) + (s.farmer.cheer >= START_CHEER / 2 ? 1 : 0),
  };
}

// ---- A robot player (for the tests, and ?demo) ------------------------------------------------

/** Where a shot of this kind, fired at (angle, speed), is when it crosses x = tx (or -Infinity if it never does). */
function heightAtRight(s, kind, angle, v, tx) {
  const m = muzzle(s, angle), a = AMMO[kind];
  let x = m.x, y = m.y, vx = Math.cos(angle) * v, vy = Math.sin(angle) * v;
  for (let t = 0; t < 8; t += STEP) {
    vx += s.wind * WIND_ACC * a.drift * STEP;
    vy -= grav(s) * STEP;
    const nx = x + vx * STEP, ny = y + vy * STEP;
    if (nx >= tx) return y + (ny - y) * ((tx - x) / Math.max(1e-6, nx - x));
    x = nx; y = ny;
    if (y < -200 || vx <= 0) break;
  }
  return -Infinity;
}

/** The aim (angle, power) that lands this kind of shot on (tx, ty), knowing the wind; null if it can't reach. */
export function aimAt(s, kind, tx, ty) {
  for (const angle of [0.72, 0.85, 0.6, 1.0]) {
    let lo = MIN_SPEED, hi = MAX_SPEED;
    if (heightAtRight(s, kind, angle, hi, tx) < ty) continue;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      if (heightAtRight(s, kind, angle, mid, tx) < ty) lo = mid; else hi = mid;
    }
    return { angle, power: ((lo + hi) / 2 - MIN_SPEED) / (MAX_SPEED - MIN_SPEED) };
  }
  return null;
}

/**
 * The robot's turn: a jawbreaker (while they last) or a gumball, aimed at
 * the galleon. off: how far off its aim is (a share of the power, for
 * trying a less perfect player).
 */
export function autoplay(s, off = 0) {
  if (!canFire(s)) return false;
  const only = s.level.only;
  const kind = only ?? (s.ammo.jawbreaker > 0 ? 'jawbreaker' : 'gumball');
  pickAmmo(s, kind);
  // Rock candy and popping candy go in the water ahead of the bow; the rest at the hull.
  const ahead = only === 'rock' ? 60 : only === 'mine' ? Math.min(140, s.level.sail * 0.7) : null;
  const a = ahead !== null
    ? aimAt(s, kind, s.ship.x - BOW * shipSize(s) - ahead, SEA)
    : aimAt(s, kind, s.ship.x - 10, shipY(s) + 30 * shipSize(s));
  if (!a) return false;
  setAim(s, a.angle, a.power * (1 + off));
  return fire(s);
}
