// Cream Surf: the rules (no DOM). A gummy bear surfs the Whipped Cream Wave
// on a wafer board. Hold to press down (heavy: faster down the slopes), let
// go to float off the crests and fly. Grab cherries on the way to the cone
// at the end. You can't stop or fall off (there's always a little speed),
// so every ride finishes; stars count the cherries.
//
// Units: x along the wave, y up. The cream's height is h(x).

export const VMIN = 150;          // never slower than this along the cream
export const VMAX = 1250;
export const G = 900;             // gravity
export const HEAVY = 3.4;         // ×gravity while holding on the cream
export const HEAVY_AIR = 2.2;     // ×gravity while holding in the air
export const DRAG = 0.06;         // a little cream drag
export const CHERRY_R = 30;       // how close counts as grabbing a cherry
export const BUBBLE_R = 34;

export const LEVELS = Object.freeze([
  { name: 'First Wave', say: 'Hold to go down, let go to fly!', blurb: 'Gentle rolling cream.', length: 8300, amp: 70, wave: 900 },
  { name: 'Rolling Cream', say: 'Dive down the hills, fly off the tops!', blurb: 'Bigger hills.', length: 10200, amp: 110, wave: 1000 },
  { name: 'Choppy Cream', say: 'Lots of little hills!', blurb: 'Short, quick bumps.', length: 10200, amp: 70, wave: 560 },
  { name: 'Big Swell', say: 'Big hills mean big jumps!', blurb: 'Huge rolling waves.', length: 12100, amp: 190, wave: 1500 },
  { name: 'Bubble Bounce', say: 'Bounce off the bubbles!', blurb: 'Bouncy bubbles.', length: 11200, amp: 100, wave: 1000, bubbles: 5 },
  { name: 'Tail Wind', say: 'The wind pushes you along!', blurb: 'A helpful breeze.', length: 13400, amp: 120, wave: 1100, wind: 120 },
  { name: 'Moon Cream', say: 'Floaty! Hardly any gravity.', blurb: 'Low gravity.', length: 12100, amp: 120, wave: 1200, gravity: 0.5 },
  { name: 'Sunset Surf', say: 'Surf into the sunset.', blurb: 'A long sunset ride.', length: 14400, amp: 150, wave: 1300, sky: 'sunset' },
  { name: 'Head Wind', say: 'Into the wind! Dive hard.', blurb: 'The wind pushes back.', length: 12100, amp: 140, wave: 1200, wind: -110 },
  { name: 'Jelly Wave', say: 'Jelly cream! You bounce when you land.', blurb: 'Bouncy jelly cream.', length: 12800, amp: 120, wave: 1100, jelly: 0.55 },
  { name: 'Night Surf', say: 'Glowing cherries in the dark!', blurb: 'Surf under the stars.', length: 13400, amp: 150, wave: 1300, sky: 'night' },
  { name: 'Mountain Cream', say: 'Giant cream mountains!', blurb: 'Enormous waves.', length: 15300, amp: 260, wave: 1400 },
  { name: 'Bubble Storm', say: 'Bubbles everywhere!', blurb: 'So many bubbles.', length: 14000, amp: 130, wave: 1100, bubbles: 14 },
  { name: 'Space Cream', say: 'Floaty and bouncy!', blurb: 'Low gravity jelly.', length: 14400, amp: 160, wave: 1400, gravity: 0.55, jelly: 0.45, sky: 'night' },
  { name: 'The Big Wave', say: 'The biggest wave of all!', blurb: 'Everything at once.', length: 17600, amp: 230, wave: 1700, bubbles: 8, wind: 70, sky: 'sunset' },
]);

/** Stars for grabbing this share of the cherries (finishing always gets one). */
export const starsFor = (got, total) => (!total || got >= total * 0.8 ? 3 : got >= total * 0.45 ? 2 : 1);

// ---- The cream ----------------------------------------------------------------------------------------

/** The cream's height at x: two waves mixed, flat at the start, rising in. */
function shape(L, x) {
  const ramp = Math.min(1, Math.max(0, (x - 250) / 900));
  const w = L.wave;
  return L.amp * ramp * (0.65 * Math.sin((x / w) * Math.PI * 2) + 0.35 * Math.sin((x / (w * 0.53)) * Math.PI * 2 + 1.3));
}
export const height = (L, x) => shape(L, x);
export const slope = (L, x) => (shape(L, x + 1) - shape(L, x - 1)) / 2;

// ---- A surfer, one step ---------------------------------------------------------------------------------

function newSurfer(L) {
  return { x: 60, y: height(L, 60), speed: 320, vx: 320, vy: 0, ground: true, air: 0, hold: false, spin: 0 };
}

/**
 * Move the surfer by dt. Returns what happened: 'jump' (left the cream),
 * 'smooth' or 'bumpy' (landed), 'bounce' (jelly or a bubble), or null.
 */
function physics(L, p, dt, bubbles) {
  const g = G * (L.gravity ?? 1);
  let what = null;
  if (p.ground) {
    const m = slope(L, p.x), c = 1 / Math.hypot(1, m), sn = m * c;
    const gEff = g * (p.hold ? HEAVY : 1);
    p.speed += (-gEff * sn - DRAG * p.speed) * dt;
    p.speed = Math.max(VMIN, Math.min(VMAX, p.speed));
    p.vx = p.speed * c;
    p.vy = p.speed * sn;
    // Leaving the cream: the next spot falls away faster than a jump would.
    const nx = p.x + p.vx * dt;
    const ny = p.y + p.vy * dt - 0.5 * gEff * dt * dt;
    if (ny > height(L, nx) + 0.6 && !p.hold) {
      p.ground = false;
      p.air = 0;
      what = 'jump';
    } else {
      p.x = nx;
      p.y = height(L, nx);
    }
  } else {
    p.air += dt;
    p.vy -= g * (p.hold ? HEAVY_AIR : 1) * dt;
    p.vx += (L.wind ?? 0) * dt;
    p.vx = Math.max(VMIN * 0.8, p.vx);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.spin += dt * (p.hold ? 0 : 1);
    const hy = height(L, p.x);
    if (p.y <= hy) {
      const m = slope(L, p.x), c = 1 / Math.hypot(1, m);
      const tx = c, ty = m * c;
      const along = p.vx * tx + p.vy * ty;
      const into = Math.abs(p.vx * -ty + p.vy * tx);
      const smooth = into < Math.hypot(p.vx, p.vy) * 0.35;
      p.y = hy;
      if (L.jelly && p.air > 0.25 && into > 120) {
        // Jelly cream: bounce back up a little.
        p.vy = Math.abs(p.vy) * L.jelly + 80;
        p.air = 0;
        what = 'bounce';
      } else {
        p.ground = true;
        p.speed = Math.max(VMIN, Math.min(VMAX, along * (smooth ? 1.06 : 0.86)));
        what = p.air > 0.2 ? (smooth ? 'smooth' : 'bumpy') : null;
        p.spin = 0;
      }
    }
  }
  // Bubbles: a big boing up.
  for (const b of bubbles) {
    if (b.popped) continue;
    if (Math.hypot(b.x - p.x, b.y - p.y) < BUBBLE_R + 10) {
      b.popped = true;
      p.ground = false;
      p.air = 0;
      p.vy = Math.max(p.vy, 0) + 620 * Math.sqrt(L.gravity ?? 1);
      p.vx = Math.max(p.vx, 360);
      p.y += 2;
      what = 'bounce';
    }
  }
  return what;
}

/** The robot's hold: press down the slopes, let go going up. */
function robotHold(L, p) {
  if (p.ground) return slope(L, p.x + 20) < -0.05;
  return p.vy < 0 && slope(L, p.x + p.vx * 0.25) < 0;
}

// ---- A level's layout (bubbles, and cherries along a good ride) ---------------------------------------

const layouts = new Map();
function layout(index) {
  if (layouts.has(index)) return layouts.get(index);
  const L = LEVELS[index];
  let seed = index * 7919 + 13;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bubbles = [];
  for (let i = 0; i < (L.bubbles ?? 0); i++) {
    const x = 900 + ((L.length - 1600) * (i + 0.5)) / L.bubbles + (rand() - 0.5) * 200;
    bubbles.push({ x, y: height(L, x) + BUBBLE_R + 4 });
  }
  // Ride it once like the robot, and hang cherries along the way it went.
  const p = newSurfer(L);
  const bs = bubbles.map((b) => ({ ...b }));
  const cherries = [];
  let next = 700, t = 0;
  while (p.x < L.length - 300 && t < 300) {
    p.hold = robotHold(L, p);
    physics(L, p, 1 / 60, bs);
    t += 1 / 60;
    // Cherries hang where a good ride flies (and a few along the cream).
    if (p.x >= next && (!p.ground || rand() < 0.012)) {
      cherries.push({ x: p.x, y: p.y + 16 });
      next = p.x + (p.ground ? 420 : 130) + rand() * 90;
    }
  }
  const out = { bubbles, cherries, par: t };
  layouts.set(index, out);
  return out;
}

// ---- A round -------------------------------------------------------------------------------------------

export function newRound(index = 0, seed = 1) {
  const level = LEVELS[index];
  const lay = layout(index);
  return {
    index, level, seed,
    me: newSurfer(level),
    cherries: lay.cherries.map((c, i) => ({ ...c, id: i, got: false })),
    bubbles: lay.bubbles.map((b, i) => ({ ...b, id: i, popped: false })),
    got: 0, total: lay.cherries.length,
    phase: 'play', stars: 0, time: 0, best: 0, events: [],
  };
}

export const progress = (s) => Math.max(0, Math.min(1, s.me.x / s.level.length));

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Press down (true) or let go (false). */
export function hold(s, on) {
  s.me.hold = !!on;
}

export function step(s, dt) {
  if (s.phase !== 'play') return;
  s.time += dt;
  let left = dt;
  while (left > 1e-6) {
    const h = Math.min(1 / 60, left);
    left -= h;
    const what = physics(s.level, s.me, h, s.bubbles);
    if (what) s.events.push({ type: what, x: s.me.x, y: s.me.y });
    for (const c of s.cherries) {
      if (c.got || Math.abs(c.x - s.me.x) > 60) continue;
      if (Math.hypot(c.x - s.me.x, c.y - (s.me.y + 16)) < CHERRY_R) {
        c.got = true;
        s.got++;
        s.events.push({ type: 'cherry', id: c.id, x: c.x, y: c.y, got: s.got });
      }
    }
    s.best = Math.max(s.best, s.me.y - height(s.level, s.me.x));
    if (s.me.x >= s.level.length) {
      s.phase = 'done';
      s.stars = starsFor(s.got, s.total);
      s.events.push({ type: 'done', stars: s.stars, got: s.got, total: s.total, time: s.time });
      return;
    }
  }
}

/** The robot surfer. */
export function autoplay(s) {
  s.me.hold = robotHold(s.level, s.me);
}
