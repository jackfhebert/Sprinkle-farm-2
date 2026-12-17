// Fizz Pop: the rules (no DOM). A bubble shooter. The Soda Volcano has
// flung fizzy bubbles all over the sky: aim the little volcano at the
// bottom and shoot bubbles up. One that touches others sticks there; three
// or more of a flavour together pop, and any bubbles left hanging from
// nothing drop away. Pop every flavour to win.
//
// A big pop (7 or more at once) earns a fizz bomb, which pops everything
// round where it lands. Rocks don't pop, but they drop if nothing holds
// them up. On later levels the fizz rises: shots that pop nothing now and
// then push a new row down from the top.
//
// Bubbles reaching the bottom line costs one of 3 tries (the bottom few
// rows pop and play goes on); out of tries, try again (nothing is lost).
// Stars for tries left. There's no clock.
//
// The board: a honeycomb of COLS bubbles across, one unit wide each; rows
// are RH apart, and every other row sits half a bubble to the right (and
// holds one fewer). Row 0 is the top. Which rows are shifted can flip when
// a new row pushes in: see `par`.
//
// The last five levels bend the rules: rainbow bubbles that match any
// flavour, swirly mood bubbles that change flavour after every shot, wind
// that curves the shots (the aiming dots curve too), magic side walls that
// shots go through and come out the other side, and a party with all of it.

export const COLS = 10;
export const RH = Math.sqrt(3) / 2;
export const DEAD = 11;                   // a bubble in this row or below: too low
export const SHOOT = { x: COLS / 2, y: (DEAD + 1) * RH + 0.4 };
export const HEIGHT = SHOOT.y + 0.9;      // the board's height, in bubbles
export const LIVES = 3;
export const SPEED = 24;                  // bubbles a second
export const AIM_MIN = 0.09 * Math.PI;
export const AIM_MAX = 0.91 * Math.PI;
export const BIG_POP = 7;                 // pop (and drop) this many at once for a fizz bomb
export const BOMB_R = 2.05;                 // two rings of bubbles round where it lands
export const OUCH_SECS = 1.2;
export const ROCK = -1;
export const BOMB = 9;
export const RAINBOW = 8;                 // matches any flavour
export const WIND_MIN = 0.4;              // the gentlest wind, as a share of the level's

/** The flavours (index = colour): cherry, lemon, lime, blueberry, grape, orange. */
export const FLAVOURS = ['cherry', 'lemon', 'lime', 'blueberry', 'grape', 'orange'];

/**
 * The levels. map: rows from the top, 'a'..'f' a flavour, '#' a rock, '.'
 * empty; even rows have COLS places, odd rows one fewer. push: shots that
 * pop nothing before the fizz rises a row (0: never); extra: rows it can
 * rise. guide: how far the aiming dots reach (in bubbles).
 * The weird ones: 'A'..'F' in a map is a swirly mood bubble of that
 * flavour; rainbow: every this many bubbles is a rainbow; wind: how hard
 * the wind can curve a shot; wrap: shots go through the side walls.
 */
export const LEVELS = Object.freeze([
  {
    name: 'First Fizz', say: 'Aim with the mouse. Click to shoot!', guide: 30, push: 0, extra: 0,
    map: ['aabbccaabb', 'abbccaabb', 'bbccaabbcc', 'bccaabbcc'],
  },
  {
    name: 'Stripes', say: 'Three of a flavour pop!', guide: 30, push: 0, extra: 0,
    map: ['aaaaaaaaaa', 'bbbbbbbbb', 'cccccccccc', 'aaaaaaaaa', 'bbbbbbbbbb'],
  },
  {
    name: 'Four Flavours', say: 'Pop the ones holding others up!', guide: 30, push: 0, extra: 0,
    map: ['abcdabcdab', 'bcdabcdab', 'ccddaabbcc', 'ddaabbccd', 'aabbccddaa'],
  },
  {
    name: 'Hanging Grapes', say: 'Snip the stalk and they all drop!', guide: 30, push: 0, extra: 0,
    map: ['a..b..c..d', 'a..b..c..', 'ee.bb.cc.d', 'ee.bb.cc.', 'eeebbbccdd', 'ae.bdbcad'],
  },
  {
    name: 'Rocky Top', say: "Rocks don't pop, but they drop!", guide: 24, push: 0, extra: 0,
    map: ['#aabb##ccd', 'aabbccdda', 'bb#cc#dda#', 'ccddaabbc', 'ddaabbccdd'],
  },
  {
    name: 'The Fizz Rises', say: 'Missing pops lets the fizz rise!', guide: 24, push: 7, extra: 4,
    map: ['aabbccddaa', 'bbccddaab', 'ccddaabbcc', 'ddaabbccd'],
  },
  {
    name: 'Five Flavours', say: 'Five flavours now!', guide: 20, push: 8, extra: 3,
    map: ['abcdeabcde', 'bcdeabcde', 'aabbccddee', 'eeddccbba', 'abcdeabcde', 'cdeabcdea'],
  },
  {
    name: 'Bubble Castle', say: 'A castle of fizz!', guide: 18, push: 8, extra: 3,
    map: ['#a#b#c#d#e', 'aabbccdde', 'eeddccbbaa', 'a#b#c#d#e', 'bbccddeeaa', 'ccddeeaab'],
  },
  {
    name: 'Big Bubbly', say: 'Lots of bubbles. Bank shots off the walls!', guide: 14, push: 7, extra: 4,
    map: ['abcdeabcde', 'eabcdeabc', 'ddeeaabbcc', 'cddeeaabb', 'bbccddeeaa', 'abbccddee', 'eeaabbccdd'],
  },
  {
    name: 'Volcano Top', say: 'All six flavours!', guide: 10, push: 6, extra: 5,
    map: ['ab#cdef#ab', 'cdefabcde', 'ffeeddccbb', 'aa#ff#ee#', 'bbccddeeff', 'fedcbafed', 'aabbccddee'],
  },
  // ---- Off the rails: each bends one rule, then a party with all of them. ----
  {
    name: 'Rainbow Fizz', say: 'Rainbow bubbles match any flavour!', guide: 14, push: 7, extra: 3, rainbow: 4,
    map: ['abcdefabcd', 'fabcdefab', 'ccddeeffaa', 'eeffaabbc', 'aabbccddee', 'dcbafedcb'],
  },
  {
    name: 'Mood Bubbles', say: 'Swirly bubbles change flavour every shot!', guide: 14, push: 8, extra: 3,
    map: ['aabbccddaa', 'bbCccDdaa', 'ccddaabbcc', 'dAabBbcCd', 'aabbccddaa', 'bbccddaab'],
  },
  {
    name: 'Windy Sky', say: 'The wind blows your bubbles! Follow the dots.', guide: 30, push: 8, extra: 2, wind: 0.07,
    map: ['abcdeabcde', 'bcdeabcde', 'ccddeeaabb', 'ddeeaabbc', 'aabbccddee', 'eeaabbccd'],
  },
  {
    name: 'Magic Walls', say: 'Shoot into a wall, pop out the other side!', guide: 30, push: 8, extra: 2, wrap: true,
    map: ['ab.cdedc.b', 'ab.cddc.a', 'eab.cc.bae', 'eab.c.bae', 'deab..baed', 'ddeaaaedd'],
  },
  {
    name: 'Fizz Party', say: 'Rainbows, swirls, wind and magic walls!', guide: 16, push: 8, extra: 3, rainbow: 5, wind: 0.05, wrap: true,
    map: ['ab#cdef#ab', 'cdEfaBcde', 'ffeeddccbb', 'aa#Ff#ee#', 'bbccddeeff', 'fedcbafed'],
  },
]);

/** A seeded random (the same bubbles come each time you play a level). */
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

// ---- The honeycomb ----------------------------------------------------------------------------

const K = (c, r) => r * 16 + c;
export const cellKey = K;
export const isShifted = (s, r) => ((r + s.par) & 1) === 1;
export const rowLen = (s, r) => (isShifted(s, r) ? COLS - 1 : COLS);
/** The centre of a cell. */
export const cellXY = (s, c, r) => ({ x: c + 0.5 + (isShifted(s, r) ? 0.5 : 0), y: r * RH + 0.5 });

/** The (up to 6) cells touching a cell. */
export function around(s, c, r) {
  const sh = isShifted(s, r);
  const d = sh ? [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[-1, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
  const out = [];
  for (const [dc, dr] of d) {
    const nc = c + dc, nr = r + dr;
    if (nr >= 0 && nc >= 0 && nc < rowLen(s, nr)) out.push([nc, nr]);
  }
  return out;
}

/** Every bubble: [{ c, r, k }] (k a flavour, or ROCK). */
export function bubbles(s) {
  const out = [];
  for (const [key, k] of s.cells) out.push({ c: key % 16, r: Math.floor(key / 16), k });
  return out;
}

export function newRound(index, tries = 1) {
  const level = LEVELS[index];
  const s = {
    index, level, par: 0, cells: new Map(),
    rand: rng(7919 * (index + 1) + tries * 104729),
    aim: Math.PI / 2, ammo: 0, next: 0, shot: null, bombNext: false,
    misses: 0, extra: level.extra, lives: LIVES, phase: 'play', ouchT: 0, t: 0, shots: 0,
    popped: 0, events: [], result: null,
    mood: new Set(), dealt: 0, wind: 0,
  };
  level.map.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === '#') s.cells.set(K(c, r), ROCK);
      else if (ch >= 'a' && ch <= 'f') s.cells.set(K(c, r), ch.charCodeAt(0) - 97);
      else if (ch >= 'A' && ch <= 'F') { s.cells.set(K(c, r), ch.charCodeAt(0) - 65); s.mood.add(K(c, r)); }
    });
  });
  s.flavours = Math.max(...bubbles(s).map((b) => b.k)) + 1;
  s.ammo = newAmmo(s);
  s.next = deal(s);
  blow(s);
  return s;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** A bubble to shoot: a flavour still on the board (so there's always something to match). */
function newAmmo(s) {
  const have = [...new Set([...s.cells.values()].filter((k) => k >= 0))];
  const from = have.length ? have : [...Array(s.flavours).keys()];
  return from[Math.floor(s.rand() * from.length)];
}

/** The next bubble to wait beside the volcano: on rainbow levels, every so often a rainbow. */
function deal(s) {
  s.dealt++;
  return s.level.rainbow && s.dealt % s.level.rainbow === 0 ? RAINBOW : newAmmo(s);
}

/** A new wind for the next shot (windy levels): a random way and strength, never quite still. */
function blow(s) {
  if (!s.level.wind) return;
  const k = WIND_MIN + (1 - WIND_MIN) * s.rand();
  s.wind = (s.rand() < 0.5 ? -1 : 1) * k * s.level.wind;
}

// ---- Aiming and flying ------------------------------------------------------------------------

export const clampAim = (a) => Math.max(AIM_MIN, Math.min(AIM_MAX, a));

/** Aim at a point on the board (from the mouse). */
export function aimAt(s, x, y) {
  s.aim = clampAim(Math.atan2(SHOOT.y - y, x - SHOOT.x));
}

const STEP = 0.05;

/**
 * Move a flying bubble up to `dist`, bouncing off the side walls. Returns
 * the cell it sticks in, or null if still flying.
 */
function fly(s, shot, dist) {
  for (let d = 0; d < dist; d += STEP) {
    if (s.wind) {
      // The wind bends the shot sideways (but it always keeps going up).
      let vx = shot.vx + s.wind * STEP * 2, vy = shot.vy;
      const n = Math.hypot(vx, vy);
      vx /= n; vy /= n;
      if (vy > -0.3) { vy = -0.3; vx = Math.sign(vx) * Math.sqrt(1 - 0.09); }
      shot.vx = vx; shot.vy = vy;
    }
    shot.x += shot.vx * STEP;
    shot.y += shot.vy * STEP;
    if (s.level.wrap) {
      // Magic walls: out one side, in the other.
      if (shot.x < 0.5) { shot.x += COLS - 1; shot.wraps = (shot.wraps ?? 0) + 1; }
      if (shot.x > COLS - 0.5) { shot.x -= COLS - 1; shot.wraps = (shot.wraps ?? 0) + 1; }
    }
    if (shot.x < 0.5) { shot.x = 1 - shot.x; shot.vx = -shot.vx; shot.bounces++; }
    if (shot.x > COLS - 0.5) { shot.x = 2 * (COLS - 0.5) - shot.x; shot.vx = -shot.vx; shot.bounces++; }
    if (shot.y <= 0.5) return snap(s, shot.x, shot.y);
    if (touching(s, shot.x, shot.y)) return snap(s, shot.x, shot.y);
    if (shot.y > HEIGHT + 2) return null;
  }
  return null;
}

/** Is a flying bubble at (x, y) touching one on the board? (Only nearby cells can be.) */
function touching(s, x, y) {
  const rm = Math.round((y - 0.5) / RH);
  for (let r = Math.max(0, rm - 1); r <= rm + 1; r++) {
    const cm = Math.floor(x - 0.5 - (isShifted(s, r) ? 0.5 : 0));
    for (let c = Math.max(0, cm - 1); c <= cm + 2; c++) {
      if (!s.cells.has(K(c, r))) continue;
      const p = cellXY(s, c, r);
      if ((p.x - x) ** 2 + (p.y - y) ** 2 < 0.8 * 0.8) return true;
    }
  }
  return false;
}

/** The free cell nearest a point that a bubble can hang in (the top row, or touching another). */
function snap(s, x, y) {
  let best = null, bd = Infinity;
  const r0 = Math.max(0, Math.round((y - 0.5) / RH) - 1);
  for (let r = r0; r <= r0 + 2; r++) {
    for (let c = 0; c < rowLen(s, r); c++) {
      if (s.cells.has(K(c, r))) continue;
      if (r > 0 && !around(s, c, r).some(([nc, nr]) => s.cells.has(K(nc, nr)))) continue;
      const p = cellXY(s, c, r);
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bd) { bd = d; best = { c, r }; }
    }
  }
  return best;
}

const launch = (a) => ({ x: SHOOT.x, y: SHOOT.y, vx: Math.cos(a), vy: -Math.sin(a), bounces: 0, wraps: 0 });

/**
 * Where a shot at angle a would go: { path: [points: start, each bounce,
 * the end], cell }. For the aiming dots, and the robot. In the wind the
 * path has a point every little way (it curves); through a magic wall, the
 * point it comes out at has jump: true (no dots across the board).
 */
export function trace(s, a = s.aim) {
  const shot = launch(clampAim(a));
  const path = [{ x: shot.x, y: shot.y }];
  let cell = null, n = 0;
  while (!cell && n++ < 2000) {
    const b = shot.bounces, w = shot.wraps, x0 = shot.x;
    cell = fly(s, shot, STEP);
    if (shot.bounces !== b) path.push({ x: shot.vx > 0 ? 0.5 : COLS - 0.5, y: shot.y });
    else if (shot.wraps !== w) {
      const out = x0 < COLS / 2 ? 0.5 : COLS - 0.5;
      path.push({ x: out, y: shot.y }, { x: COLS - out, y: shot.y, jump: true });
    } else if (s.wind && n % 8 === 0) path.push({ x: shot.x, y: shot.y });
  }
  path.push({ x: shot.x, y: shot.y });
  return { path, cell };
}

/** Shoot (if nothing's flying). */
export function shoot(s) {
  if (s.phase !== 'play' || s.shot) return false;
  s.shot = { ...launch(s.aim), k: s.ammo };
  s.shots++;
  s.events.push({ type: 'shoot', k: s.ammo });
  return true;
}

/** Swap the bubble ready to shoot with the next one. */
export function swap(s) {
  if (s.phase !== 'play' || s.shot) return false;
  [s.ammo, s.next] = [s.next, s.ammo];
  s.events.push({ type: 'swap' });
  return true;
}

export function step(s, dt) {
  if (s.phase === 'done') return;
  s.t += dt;
  if (s.phase === 'ouch') {
    s.ouchT -= dt;
    if (s.ouchT <= 0) s.phase = 'play';
    return;
  }
  if (!s.shot) return;
  const b = s.shot.bounces, w = s.shot.wraps;
  const cell = fly(s, s.shot, SPEED * dt);
  if (s.shot.bounces !== b) s.events.push({ type: 'bounce', x: s.shot.x, y: s.shot.y });
  if (s.shot.wraps !== w) s.events.push({ type: 'wrap', x: s.shot.x, y: s.shot.y });
  if (cell) land(s, cell, s.shot.k, { x: s.shot.x, y: s.shot.y });
  else if (s.shot.y > HEIGHT + 2) s.shot = null;
}

// ---- Landing, popping and dropping ------------------------------------------------------------

/** What a bubble of flavour k landing at cell would pop and drop (without changing anything). */
export function outcome(s, cell, k) {
  const cells = new Map(s.cells);
  const pops = [];
  if (k === BOMB) {
    const p = cellXY(s, cell.c, cell.r);
    for (const [key] of cells) {
      const q = cellXY(s, key % 16, Math.floor(key / 16));
      if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 <= BOMB_R * BOMB_R) pops.push(key);
    }
  } else if (k === RAINBOW) {
    // A rainbow joins every flavour it touches: each group of 2 or more pops with it.
    const here = K(cell.c, cell.r);
    let biggest = null;
    for (const f of new Set(around(s, cell.c, cell.r).map(([c, r]) => cells.get(K(c, r))).filter((f) => f >= 0))) {
      const group = groupOf(s, cells, cell, f);
      if (group.length >= 3) pops.push(...group.filter((key) => key !== here && !pops.includes(key)));
      if (!biggest || group.length > biggest.n) biggest = { f, n: group.length };
    }
    if (pops.length) pops.push(here);
    // Nothing to pop: it turns into the flavour it touches most (or any flavour, alone).
    else cells.set(here, biggest ? biggest.f : Math.max(0, Math.min(...[...cells.values()].filter((f) => f >= 0))));
  } else {
    cells.set(K(cell.c, cell.r), k);
    const group = groupOf(s, cells, cell, k);
    if (group.length >= 3) pops.push(...group);
  }
  for (const key of pops) cells.delete(key);
  const drops = floating(s, cells);
  return { pops, drops, cells };
}

/** The cell plus every bubble of flavour k joined to it through others of k. */
function groupOf(s, cells, cell, k) {
  const group = [K(cell.c, cell.r)];
  const seen = new Set(group);
  for (let i = 0; i < group.length; i++) {
    const key = group[i];
    for (const [nc, nr] of around(s, key % 16, Math.floor(key / 16))) {
      const nk = K(nc, nr);
      if (!seen.has(nk) && cells.get(nk) === k) { seen.add(nk); group.push(nk); }
    }
  }
  return group;
}

/** The bubbles hanging from nothing (not joined to the top row). */
function floating(s, cells) {
  const held = new Set();
  const todo = [];
  for (const [key] of cells) if (key < 16) { held.add(key); todo.push(key); }
  while (todo.length) {
    const key = todo.pop();
    for (const [nc, nr] of around(s, key % 16, Math.floor(key / 16))) {
      const nk = K(nc, nr);
      if (cells.has(nk) && !held.has(nk)) { held.add(nk); todo.push(nk); }
    }
  }
  return [...cells.keys()].filter((key) => !held.has(key));
}

const spot = (s, key, k) => ({ ...cellXY(s, key % 16, Math.floor(key / 16)), k });

function land(s, cell, k, at) {
  s.shot = null;
  const before = new Map(s.cells);
  const { pops, drops, cells } = outcome(s, cell, k);
  for (const key of drops) cells.delete(key);
  s.cells = cells;
  keepMood(s);
  if (k === BOMB) s.events.push({ type: 'boom', ...cellXY(s, cell.c, cell.r) });
  else s.events.push({ type: 'stick', c: cell.c, r: cell.r, k, ...at });
  if (k === RAINBOW && pops.length) s.events.push({ type: 'rainbow', ...cellXY(s, cell.c, cell.r) });
  if (pops.length) s.events.push({ type: 'pop', n: pops.length, k, at: pops.map((key) => spot(s, key, before.get(key) ?? k)) });
  if (drops.length) s.events.push({ type: 'drop', n: drops.length, at: drops.map((key) => spot(s, key, before.get(key) ?? k)) });
  s.popped += pops.length + drops.length;
  if (pops.length + drops.length >= BIG_POP && k !== BOMB) {
    s.bombNext = true;
    s.events.push({ type: 'bombEarned' });
  }
  if (cleared(s)) return finish(s, true);
  if (pops.length || drops.length) s.misses = 0;
  else if (s.level.push && ++s.misses >= s.level.push && s.extra > 0) rise(s);
  // Too low?
  const low = [...s.cells.keys()].some((key) => Math.floor(key / 16) >= DEAD);
  if (low) return ouch(s);
  moodSwing(s);
  load(s);
}

function load(s) {
  s.ammo = s.bombNext ? BOMB : s.next;
  if (s.bombNext) s.bombNext = false;
  else s.next = deal(s);
  if (s.ammo !== BOMB && s.ammo !== RAINBOW && ![...s.cells.values()].includes(s.ammo)) s.ammo = newAmmo(s);
  blow(s);
}

/** Forget mood bubbles that popped or dropped. */
function keepMood(s) {
  if (s.mood.size) s.mood = new Set([...s.mood].filter((key) => s.cells.has(key)));
}

/** After a shot, every mood bubble turns to the next flavour. */
function moodSwing(s) {
  if (!s.mood.size) return;
  for (const key of s.mood) s.cells.set(key, (s.cells.get(key) + 1) % s.flavours);
  s.events.push({ type: 'mood', at: [...s.mood].map((key) => spot(s, key, s.cells.get(key))) });
}

/** The fizz rises: everything moves down a row and a new row comes in at the top. */
function rise(s) {
  s.misses = 0;
  s.extra--;
  const moved = new Map();
  for (const [key, k] of s.cells) moved.set(key + 16, k);
  s.cells = moved;
  s.mood = new Set([...s.mood].map((key) => key + 16));
  s.par ^= 1;
  for (let c = 0; c < rowLen(s, 0); c++) s.cells.set(K(c, 0), newAmmo(s));
  s.events.push({ type: 'rise' });
}

function ouch(s) {
  s.lives--;
  // The bottom rows fizz away so play can go on.
  const gone = [...s.cells.keys()].filter((key) => Math.floor(key / 16) >= DEAD - 4);
  const at = gone.map((key) => spot(s, key, s.cells.get(key)));
  for (const key of gone) s.cells.delete(key);
  const drops = floating(s, s.cells);
  for (const key of drops) { at.push(spot(s, key, s.cells.get(key))); s.cells.delete(key); }
  keepMood(s);
  s.events.push({ type: 'ouch', lives: s.lives, at });
  if (s.lives <= 0) return finish(s, false);
  if (cleared(s)) return finish(s, true);
  s.phase = 'ouch';
  s.ouchT = OUCH_SECS;
  load(s);
}

/** Every flavour popped (rocks stuck to the top can stay: they tumble away at the end). */
const cleared = (s) => ![...s.cells.values()].some((k) => k >= 0);

export const starsFor = (lives) => Math.max(0, Math.min(3, lives));

function finish(s, won) {
  if (won && s.cells.size) {
    s.events.push({ type: 'drop', n: s.cells.size, at: [...s.cells].map(([key, k]) => spot(s, key, k)) });
    s.cells = new Map();
  }
  s.phase = 'done';
  s.shot = null;
  if (won) s.mood = new Set();
  s.result = { won, lives: s.lives, stars: won ? starsFor(s.lives) : 0, left: s.cells.size, shots: s.shots, secs: s.t };
  s.events.push({ type: 'done', ...s.result });
}

// ---- A robot player (for the tests and the demo) ---------------------------------------------

/** Choose the best shot (maybe swapping first), aim, and shoot. */
export function autoplay(s) {
  if (s.phase !== 'play' || s.shot) return;
  let best = null;
  for (const [k, swapped] of [[s.ammo, false], [s.next, true]]) {
    if (swapped && k === s.ammo) continue;
    for (let i = 0; i <= 96; i++) {
      const a = AIM_MIN + (AIM_MAX - AIM_MIN) * (i / 96);
      const { cell } = trace(s, a);
      if (!cell) continue;
      const o = outcome(s, cell, k);
      const n = o.pops.length + o.drops.length;
      const friends = k === BOMB ? 0 : around(s, cell.c, cell.r).filter(([c, r]) => s.cells.get(K(c, r)) === k).length;
      let score = n * 10 + o.drops.length * 3 + friends * 3 - cell.r * 0.4 - (swapped ? 0.5 : 0);
      if (!n && cell.r >= DEAD - 1) score -= 100;
      if (!best || score > best.score) best = { a, score, swapped };
    }
  }
  if (!best) return;
  if (best.swapped) swap(s);
  s.aim = best.a;
  shoot(s);
}
