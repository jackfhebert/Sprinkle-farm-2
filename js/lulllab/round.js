// Lullaby Hop: the rules (no DOM). A timing game. The Giant Jelly Bunny
// won't go to sleep: it keeps bouncing on its jelly trampoline. Tap (click,
// or Space) right as it lands to give it a soft pat: each pat makes the next
// bounce lower and sleepier, until it curls up asleep. Miss a landing and
// it giggles and bounces a little higher again.
//
// No losing: a missed pat or a tap at the wrong moment only counts as a
// miss (stars: up to 2 misses 3 stars, up to 6 2, else 1), and the level
// ends when every bunny is asleep.
//
// A bounce: the bunny leaves the trampoline with height H (0..1, 1 = as
// high as it goes) and is in the air for T = T0 * sqrt(H / g) seconds,
// following a parabola. A tap pats whichever bunny is nearest its landing
// (within the level's window, in seconds, either side). Levels add speed,
// wobbly bounces, more bunnies (each in its own rhythm), stars to catch at
// the top of a bounce, an alarm clock to switch off, and a queue of baby
// bunnies hopping on as the others drop off to sleep.
//
// The last five levels bend what a timing game is:
//   apex    Backwards Bounce: pat at the top of the bounce, not the bottom.
//   pillow  Pillow Fort: tap while it's up high to drop a pillow on the
//           trampoline (each one makes the landing softer); never while
//           it's landing.
//   awake   You're the Bunny: stay awake! Pats send you higher; bounce all
//           the way up to the moon.
//   dream   Dream Hop: in a dream, things fall faster and slower: the
//           bounces stretch and squash in time.
//   giant   The Giant Bunny: it hops all over the farm, landing somewhere
//           new each time. Click where its shadow is, as it lands.
//
// Levels 16–30 each bring something new, then mix them up:
//   path    it hops along from trampoline to trampoline.
//   sync    the bunnies bounce together: one tap pats them all.
//   hic     hiccups! Now and then one hangs in the air a moment longer.
//   hide    it fades away in mid-air: only its shadow shows.
//   sheep   counting sheep: one pat each, at the top, over the fence.
//   steady  a choir: every bounce takes the same time, so it's a tune.
//   ceil    one bunny bounces upside down, off the ceiling.
//   rush    each pat makes it a bit quicker.

export const W = 12;               // world width (units); the trampolines sit along y = 0
export const SLEEP_H = 0.16;       // below this it falls asleep
export const WAKE_H = 0.6;         // the alarm clock bounces sleepers back up to this
export const BOUNCE_UP = 1.1;      // a landing with no pat: a little higher again
export const MOON_H = 1.8;         // You're the Bunny: as high as the moon
export const QUEUE_GAP = 1.4;      // seconds before the next bunny hops on

export const LEVELS = [
  { name: 'Bedtime Bounce', T0: 1.6, win: 0.3, pat: 0.8, lanes: [6], say: 'Tap just as the bunny lands, to pat it!' },
  { name: 'Sleepy Head', T0: 1.4, win: 0.26, pat: 0.82, lanes: [6], say: 'Pat, pat, pat... it\'s getting sleepy.' },
  { name: 'Quick Bounces', T0: 1.05, win: 0.24, pat: 0.8, lanes: [6], say: 'A bouncy bunny! Quick pats.' },
  { name: 'Wobbly Bounces', T0: 1.3, win: 0.26, pat: 0.8, lanes: [6], jitter: 0.3, say: 'Big bounce, little bounce. Watch it!' },
  { name: 'Two Bunnies', T0: 1.4, win: 0.26, pat: 0.8, lanes: [3.5, 8.5], sizes: [1, 0.7], say: 'Two bunnies, two rhythms!' },
  { name: 'Star Catcher', T0: 1.6, win: 0.28, pat: 0.82, lanes: [6], stars: 0.6, say: 'Tap at the top to grab a star!' },
  { name: 'Alarm Clock', T0: 1.3, win: 0.26, pat: 0.8, lanes: [6], alarm: 3.5, say: 'Tick tock! Tap the clock before it rings.' },
  { name: 'Three Bunnies', T0: 1.4, win: 0.25, pat: 0.8, lanes: [2.5, 6, 9.5], sizes: [0.8, 1, 0.65], say: 'Three bunnies in a row.' },
  { name: 'Baby Bunny Party', T0: 1.3, win: 0.25, pat: 0.78, lanes: [3.5, 8.5], queue: [0.6, 1, 0.55, 0.7, 0.6], say: 'Babies keep hopping on!' },
  { name: 'Big Sleepover', T0: 1.3, win: 0.24, pat: 0.78, lanes: [2.5, 6, 9.5], queue: [0.7, 1, 0.6, 0.8, 0.55, 0.65], jitter: 0.15, alarm: 11, say: 'The big sleepover!' },
  // ---- The weird ones ----
  { name: 'Backwards Bounce', T0: 1.7, win: 0.28, pat: 0.8, lanes: [6], apex: true, say: 'Backwards! Pat it at the TOP.' },
  { name: 'Pillow Fort', T0: 1.6, win: 0.25, pat: 0.8, lanes: [6], pillow: true, say: 'Drop pillows while it\'s up high!' },
  { name: 'You\'re the Bunny', T0: 1.2, win: 0.26, pat: 1.16, lanes: [6], awake: true, say: 'Stay awake! Bounce up to the moon!' },
  { name: 'Dream Hop', T0: 1.4, win: 0.27, pat: 0.8, lanes: [3.5, 8.5], sizes: [1, 0.75], dream: true, say: 'A dream: bounces go slow, then fast!' },
  { name: 'The Giant Bunny', T0: 1.8, win: 0.3, pat: 0.84, lanes: [6], sizes: [1.6], giant: true, say: 'Click its shadow, just as it lands!' },
  // ---- New bedtimes ----
  { name: 'Side to Side', T0: 1.4, win: 0.25, pat: 0.82, lanes: [2.5], path: [2.5, 6, 9.5, 6], say: 'It hops along the trampolines!' },
  { name: 'Twin Bunnies', T0: 1.3, win: 0.22, pat: 0.84, lanes: [3.5, 8.5], sync: true, say: 'Twins! One tap pats them both.' },
  { name: 'Hiccups!', T0: 1.35, win: 0.24, pat: 0.82, lanes: [6], hic: 0.5, say: 'Hic! It hangs in the air. Wait for it!' },
  { name: 'Lights Out', T0: 1.4, win: 0.25, pat: 0.82, lanes: [6], hide: true, say: 'It fades away! Watch its shadow.' },
  { name: 'Moon Bunnies', T0: 2.7, win: 0.24, pat: 0.76, lanes: [3.5, 8.5], sizes: [1, 0.7], moon: true, say: 'Slow, floaty moon bounces. Wait...' },
  { name: 'Counting Sheep', T0: 1.6, win: 0.24, pat: 0.1, lanes: [2.6], path: [2.6, 9.4], apex: true, sheep: true, queue: [0.8, 0.7, 0.8, 0.9, 0.7, 0.8, 0.75, 0.85, 0.7, 0.9], hop: 0.5, say: 'Tap each sheep at the TOP of its jump!' },
  { name: 'Bunny Choir', T0: 2, win: 0.2, pat: 0.72, lanes: [1.8, 4.6, 7.4, 10.2], sizes: [1, 0.85, 0.7, 0.55], steady: true, say: 'A bunny choir! Pat, pat, pat, pat.' },
  { name: 'Ceiling Bunny', T0: 1.4, win: 0.24, pat: 0.8, lanes: [3.5, 8.5], sizes: [0.9, 0.75], ceil: [1], say: 'One bounces on the ceiling!' },
  { name: 'The Clock Shop', T0: 1.6, win: 0.25, pat: 0.8, lanes: [3.5, 8.5], sizes: [1, 0.8], alarm: 1.6, say: 'So many clocks! Click every one.' },
  { name: 'Faster, Faster', T0: 1.9, win: 0.21, pat: 0.84, lanes: [6], rush: 0.95, say: 'Every pat makes it quicker!' },
  // ---- All mixed up ----
  { name: 'Baby Hiccups', T0: 1.35, win: 0.23, pat: 0.76, lanes: [3.5, 8.5], queue: [0.6, 0.7, 0.55, 0.65, 0.6, 0.7], hic: 0.35, say: 'Hic! Hic! All the babies have them.' },
  { name: 'Midnight Hop', T0: 1.5, win: 0.24, pat: 0.82, lanes: [2.5], path: [2.5, 9.5, 6], hide: true, stars: 0.5, say: 'Hopping about in the dark!' },
  { name: 'Sheep Rush', T0: 1.15, win: 0.2, pat: 0.1, lanes: [2.6], path: [2.6, 9.4], apex: true, sheep: true, queue: [0.7, 0.9, 0.6, 0.8, 0.7, 0.55, 0.9, 0.6, 0.8, 0.55, 0.7, 0.9, 0.6, 0.8], hop: 0.15, hic: 0.25, say: 'The sheep are in a hurry!' },
  { name: 'Two Giants', T0: 2, win: 0.28, pat: 0.8, lanes: [3.5, 8.5], sizes: [1.3, 1], giant: true, say: 'Two of them! Click each shadow.' },
  { name: 'The Big Goodnight', T0: 1.4, win: 0.23, pat: 0.76, lanes: [2.5, 6, 9.5], queue: [0.9, 0.7, 0.8, 0.6, 1, 0.65, 0.75], jitter: 0.12, hic: 0.2, stars: 0.3, alarm: 9, ceil: [1], say: 'Everybody to bed! Night night, farm.' },
];

export const HIC = 0.45;           // a hiccup hangs it in the air this long (s)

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

// ---- Making a level ------------------------------------------------------------------------------------

export function newRound(index, tries = 1, opts = {}) {
  const L = opts.level ?? LEVELS[index];
  const s = {
    index, tries, level: L, t: 0, phase: 'play',
    bunnies: [], queue: [...(L.queue ?? [])], nextId: 1,
    misses: 0, pats: 0, stars: 0, pillows: 0, events: [],
    clock: null, clockIn: L.alarm ?? 0, g: 1,
    rand: rng((opts.seed ?? 7100 + index * 61) + tries * 7919),
  };
  L.lanes.forEach((x, i) => {
    const size = L.queue ? s.queue.shift() ?? 1 : L.sizes?.[i] ?? 1;
    s.bunnies.push(newBunny(s, x, i, size, L.sync ? 0.25 : L.steady ? 0.25 + (i * L.T0) / L.lanes.length : 0.25 + i * 0.37));
  });
  return s;
}

function newBunny(s, x, lane, size, delay = 0) {
  const L = s.level;
  const b = {
    id: s.nextId++, lane, x, home: x, size, H: L.awake ? 0.45 : 1, asleep: false, gone: false,
    T0: L.T0 * (L.sync || L.steady ? 1 : Math.sqrt(size)), at0: 0,
    up: 0, T: 1, at: s.t + delay, // in the air from `at` for T seconds (before that: waiting on the trampoline)
    patted: false, pending: 1, missed: false, star: false, landX: x,
    sleepAt: 0, wake: 0,
  };
  launch(s, b, s.t + delay);
  return b;
}

/** Into the air: from time `at`, for T seconds (and where it'll land next, for the giant). */
function launch(s, b, at) {
  const L = s.level;
  if (L.jitter && b.launched) b.H = Math.max(SLEEP_H + 0.02, Math.min(1, b.H * (1 + (s.rand() * 2 - 1) * L.jitter)));
  b.launched = true;
  b.at = at;
  b.T = flightTime(s, b);
  b.patted = false;
  b.missed = false;
  b.star = !!(L.stars && s.rand() < L.stars && b.H > 0.3);
  b.hic = L.hic && b.H > 0.25 && s.rand() < L.hic ? HIC : 0;
  if (L.path) {
    b.fromX = b.landX;
    b.at0++;
    b.landX = L.path[b.at0 % L.path.length];
  }
  if (L.giant) {
    // somewhere new across the farm, not too far
    const from = b.landX;
    let to = from;
    for (let k = 0; k < 10 && Math.abs(to - from) < 2; k++) to = 1.8 + s.rand() * (W - 3.6);
    b.fromX = from;
    b.landX = to;
  }
}

function flightTime(s, b) {
  return s.level.steady ? b.T0 : b.T0 * Math.sqrt(b.H / s.g);
}

/** The time of the moment you're to tap for this bunny now (its landing, or the top). */
export function targetAt(s, b) {
  return s.level.apex ? b.at + b.T / 2 : b.at + b.T;
}

/** Where a bunny is now: x, and height above its trampoline (units). */
export function bunnyPos(s, b) {
  const k = Math.max(0, Math.min(1, (s.t - b.at) / b.T));
  const h = s.t < b.at ? 0 : 4 * b.H * k * (1 - k) * 4;
  const x = s.level.giant || s.level.path ? b.fromX + (b.landX - b.fromX) * k : b.x;
  return { x, h, k };
}

// ---- Events ------------------------------------------------------------------------------------------------------

const ev = (s, e) => s.events.push(e);
export function takeEvents(s) {
  const out = s.events;
  s.events = [];
  return out;
}

// ---- Tapping -----------------------------------------------------------------------------------------------------

/**
 * A tap (x: where, in world units, or null for Space / anywhere). Pats the
 * bunny nearest its moment, if any is close enough; else catches a star,
 * switches off the clock, or (Pillow Fort) drops a pillow; else it's a miss.
 */
export function tap(s, x = null) {
  if (s.phase !== 'play') return false;
  const L = s.level;
  // the alarm clock: tapped on it (or Space with nothing else to do)
  if (s.clock && s.clock.phase === 'tick' && x != null && Math.abs(x - s.clock.x) < 1) return clockOff(s);
  if (L.pillow) return dropPillow(s);
  const awake = s.bunnies.filter((b) => !b.asleep && !b.gone && s.t >= b.at - L.win);
  let best = null, bd = Infinity;
  let late = false;
  for (const b of awake) {
    if (L.giant && x == null) continue;
    // just after a landing that wasn't patted (still in time), or coming up to the next moment
    const dLate = b.lateUntil != null ? s.t - b.at : Infinity;
    const dNext = b.patted ? Infinity : Math.abs(s.t - targetAt(s, b));
    const d = Math.min(dLate, dNext);
    if (L.giant && Math.abs(x - (dLate < dNext ? b.x : b.landX)) > 1.3 * b.size) continue;
    if (d < bd) { bd = d; best = b; late = dLate < dNext; }
  }
  if (L.sync && best && bd <= L.win) {
    // together: one tap for all of them
    for (const b of awake) {
      const dLate = b.lateUntil != null ? s.t - b.at : Infinity, dNext = b.patted ? Infinity : Math.abs(s.t - targetAt(s, b));
      if (Math.min(dLate, dNext) <= L.win) pat(s, b, bd, dLate < dNext);
    }
    return true;
  }
  if (best && bd <= L.win) return pat(s, best, bd, late);
  // a star at the top of a bounce?
  for (const b of awake) {
    if (!b.star) continue;
    if (Math.abs(s.t - (b.at + b.T / 2)) <= L.win * 1.2) {
      b.star = false;
      s.stars++;
      ev(s, { type: 'star', id: b.id, stars: s.stars });
      return true;
    }
  }
  if (s.clock && s.clock.phase === 'tick' && x == null) return clockOff(s);
  s.misses++;
  ev(s, { type: 'whiff', x, misses: s.misses });
  return true;
}

function pat(s, b, off, late) {
  const L = s.level;
  s.pats++;
  if (late) {
    // just after landing: the bounce it's on now gets the pat
    b.lateUntil = null;
    b.H = L.awake ? Math.min(MOON_H + 0.05, b.H * L.pat) : b.H * L.pat;
    rescale(s, b);
    if (!L.awake && b.H < SLEEP_H) fallAsleep(s, b);
  } else {
    b.patted = true;
    b.pending *= L.pat;
  }
  ev(s, { type: 'pat', id: b.id, perfect: off < L.win * 0.4, pats: s.pats });
  return true;
}

function fallAsleep(s, b) {
  b.asleep = true;
  b.sleepAt = s.t;
  b.at = s.t;
  b.T = 1;
  b.H = 0;
  b.lateUntil = null;
  ev(s, { type: 'asleep', id: b.id, x: b.x });
}

/** Keep the bunny where it is in its bounce while its height changes. */
function rescale(s, b) {
  const k = (s.t - b.at) / b.T;
  b.T = flightTime(s, b);
  b.at = s.t - k * b.T;
}

/** Pillow Fort: up high is the time for a pillow; at the landing, no! */
function dropPillow(s) {
  const L = s.level;
  const b = s.bunnies.find((q) => !q.asleep && !q.gone);
  if (!b) return false;
  const k = (s.t - b.at) / b.T;
  if (k < 0.25 || k > 0.75 || b.patted) {
    s.misses++;
    ev(s, { type: 'whiff', x: null, misses: s.misses, pillow: true });
    return true;
  }
  b.patted = true;
  b.pending *= L.pat;
  s.pillows++;
  s.pats++;
  ev(s, { type: 'pillow', id: b.id, pillows: s.pillows });
  return true;
}

function clockOff(s) {
  ev(s, { type: 'clockOff', x: s.clock.x });
  s.clock = { ...s.clock, phase: 'off', t: 0 };
  s.clockIn = s.level.alarm;
  return true;
}

// ---- Each tick ---------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase !== 'play') return;
  if (s.t === 0) ev(s, { type: 'go' });
  s.t += dt;
  const L = s.level;
  if (L.dream) {
    // the dream's gravity drifts slowly between floaty and quick
    const g = 1 + 0.55 * Math.sin(s.t * 0.35);
    if (Math.abs(g - s.g) > 0.01) {
      for (const b of s.bunnies) if (!b.asleep && !b.gone && s.t >= b.at) { const k = (s.t - b.at) / b.T; s.g = g; b.T = flightTime(s, b); b.at = s.t - k * b.T; }
      s.g = g;
    }
  }
  for (const b of s.bunnies) {
    if (b.gone) continue;
    if (b.asleep) {
      // queue levels: an asleep bunny hops off to bed, and the next one hops on
      if (L.queue && s.t - b.sleepAt > (L.hop ?? QUEUE_GAP) && !b.leaving) {
        b.leaving = true;
        b.gone = true;
        if (s.queue.length) {
          const nb = newBunny(s, b.home, b.lane, s.queue.shift(), L.hop ?? 0.6);
          s.bunnies.push(nb);
          ev(s, { type: 'arrive', id: nb.id, lane: b.lane });
        }
      }
      continue;
    }
    // Hic! It hangs at the top for a moment.
    if (b.hic > 0 && s.t - b.at >= b.T * (L.apex ? 0.3 : 0.5)) {
      if (b.hic === HIC) ev(s, { type: 'hic', id: b.id });
      const h = Math.min(dt, b.hic);
      b.hic -= h; b.at += h;
    }
    // A missed moment: no pat in time. (Backwards: the top went by; else: the landing.)
    const missedTop = L.apex && !b.patted && !b.missed && s.t > targetAt(s, b) + L.win;
    const missedLanding = !L.apex && b.lateUntil != null && s.t > b.lateUntil;
    if (missedTop || missedLanding) {
      b.missed = true;
      b.lateUntil = null;
      if (!L.sync || b.lane === 0) s.misses++; // (twins giggle together: one miss)
      ev(s, { type: 'giggle', id: b.id, misses: s.misses });
      if (L.apex) b.pending *= BOUNCE_UP;
      else {
        // already a little into the next bounce: up it goes
        b.H = L.awake ? b.H * 0.88 : Math.min(1, b.H * BOUNCE_UP);
        rescale(s, b);
      }
    }
    // Landing.
    if (s.t >= b.at + b.T && s.t >= b.at) land(s, b);
  }
  s.bunnies = s.bunnies.filter((b) => !b.gone || s.t - b.sleepAt < 3);
  if (L.alarm) stepClock(s, dt);
  // Done?
  if (L.awake) {
    const b = s.bunnies[0];
    if (b.H >= MOON_H) finish(s);
  } else if (!s.queue.length && s.bunnies.every((b) => b.asleep || b.gone)) finish(s);
}

/** It's down on the trampoline: the pending pats (or pillows) count, and off it goes again (or to sleep). */
function land(s, b) {
  const L = s.level;
  const at = b.at + b.T;
  // In landing mode, a pat late by up to the window is still allowed: so the
  // "no pat" check happens in step(); here, a pat that came early counts.
  const patted = b.patted;
  b.H = L.awake ? Math.min(MOON_H + 0.05, b.H * b.pending) : Math.min(1, b.H * b.pending);
  b.pending = 1;
  // Pillow Fort: no pillow this time, a little higher
  if (L.pillow && !patted) b.H = Math.min(1, b.H * 1.05);
  if (L.giant || L.path) b.x = b.landX;
  if (L.rush && patted) b.T0 *= L.rush;
  ev(s, { type: 'land', id: b.id, x: b.x, H: b.H, soft: b.H < 0.4, patted });
  if (!L.awake && b.H < SLEEP_H) { fallAsleep(s, b); return; }
  launch(s, b, at);
  // Landing mode: not patted on the way down? It can still be patted just after.
  b.lateUntil = !L.apex && !L.pillow && !patted ? at + L.win : null;
}

/** The alarm clock: walks on, ticks, and rings unless it's switched off; ringing wakes the bunnies up a bit. */
function stepClock(s, dt) {
  const L = s.level;
  if (!s.clock || s.clock.phase === 'off') {
    if (s.clock?.phase === 'off') {
      s.clock.t += dt;
      if (s.clock.t > 1) s.clock = null;
    }
    s.clockIn -= dt;
    if (s.clockIn <= 0 && s.bunnies.some((b) => !b.asleep && !b.gone)) {
      // somewhere along the grass, not on a trampoline
      let x = 0.8;
      for (let k = 0; k < 20; k++) {
        x = 0.8 + s.rand() * (W - 1.6);
        if ((L.path ?? L.lanes).every((lx) => Math.abs(lx - x) > 1.7)) break;
      }
      s.clock = { x, phase: 'tick', t: 0 };
      ev(s, { type: 'clock', x });
    }
    return;
  }
  s.clock.t += dt;
  if (s.clock.phase === 'tick' && s.clock.t > 4) {
    s.clock = { ...s.clock, phase: 'ring', t: 0 };
    ev(s, { type: 'ring', x: s.clock.x });
    // everyone bounces up again (the asleep ones too, unless gone to bed)
    for (const b of s.bunnies) {
      if (b.gone) continue;
      if (b.asleep) { b.asleep = false; b.H = WAKE_H; launch(s, b, s.t + 0.2); }
      else if (b.H < WAKE_H) { b.H = WAKE_H; rescale(s, b); }
    }
  } else if (s.clock.phase === 'ring' && s.clock.t > 1.2) {
    s.clock = null;
    s.clockIn = L.alarm;
  }
}

// ---- The end -------------------------------------------------------------------------------------------------

function finish(s) {
  s.phase = 'done';
  ev(s, { type: 'done', won: true, stars: starsNow(s), misses: s.misses, pats: s.pats, starsGot: s.stars, t: s.t });
}

/** Stars: by misses. */
export function starsNow(s) {
  return s.misses <= 2 ? 3 : s.misses <= 6 ? 2 : 1;
}

/** How sleepy (0..1) for the HUD: all the bunnies together (You're the Bunny: how near the moon). */
export function progress(s) {
  const L = s.level;
  if (s.phase === 'done') return 1;
  if (L.awake) return Math.min(1, Math.log(s.bunnies[0].H / 0.45) / Math.log(MOON_H / 0.45));
  const total = (L.queue ?? L.lanes).length;
  const left = s.queue.length;
  let k = 0;
  for (const b of s.bunnies) {
    if (b.gone) continue;
    k += b.asleep ? 1 : Math.min(1, Math.log(1 / Math.max(b.H, SLEEP_H)) / Math.log(1 / SLEEP_H));
  }
  const done = total - left - s.bunnies.filter((b) => !b.gone).length;
  return Math.min(1, (done + k) / total);
}

// ---- The robot player -----------------------------------------------------------------------------------------
// Taps each bunny right on its moment (and the clock when it ticks, and
// pillows at the top). opts.slip: now and then it taps a little late.

export function autoplay(s, dt = 1 / 60, opts = {}) {
  if (s.phase !== 'play') return;
  const L = s.level;
  if (s.clock && s.clock.phase === 'tick' && s.clock.t > 0.5) { tap(s, s.clock.x); return; }
  for (const b of s.bunnies) {
    if (b.asleep || b.gone || b.patted) continue;
    if (L.pillow) {
      const k = (s.t - b.at) / b.T;
      if (k > 0.45 && k < 0.6) tap(s, null);
      continue;
    }
    if (b.lateUntil != null && s.t < b.lateUntil && !b.slip) { tap(s, b.x); return; }
    const due = targetAt(s, b);
    // (a slip: waits too long, and misses this one)
    if (b.slipT !== due) { b.slipT = due; b.slip = !!(opts.slip && s.rand() < opts.slip); }
    if (b.slip) continue;
    if (s.t >= due - dt * 1.5 && s.t <= due + L.win) { tap(s, L.giant ? b.landX : b.x); return; }
  }
}
