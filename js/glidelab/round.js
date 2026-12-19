// Gust Glider: rules. The Cotton Candy Tornado has sucked up the crops and
// is tossing them about the sky. You fly a little candy-wrapper glider:
// hold (mouse or Space) to lift its nose, let go to glide down. Keep
// holding and it loops the loop, which is how you turn round. Grab the
// crops before they float down to the grass. The tornado's swirl lifts you
// up and pushes you about; the glider floats off one side of the sky and
// back in at the other, and bounces off the grass.
//
// No losing: a crop that lands just lands, and a drippy cloud only makes
// you soggy and slow for a moment. Stars count misses and drips (up to
// two 3, up to five 2, more 1).
//
// Levels 1–10 add loops, more crops at once, a wandering tornado, puffy
// gust clouds that blow you along, drippy clouds, a stronger spin, two
// tornadoes and a big storm. Then five strange ones:
//   Topsy-Turvy      the whole sky flips over every few seconds.
//   Kite Day         you're a kite on a string: move along the grass and
//                    hold to reel in, let go to let the string out.
//   Twister Tag      the tornado chases you (it spins you up if it
//                    catches you).
//   Balloon Crops    the wind blows down, and the crops float UP on
//                    balloons: catch them before they're gone.
//   You're the Twister you're the tornado: hold to suck up the spilled
//                    crops, let go over the field to plant them back.
//
// A pure module (no DOM). Units are "spots": the sky is W x H, y down, the
// grass at GROUND. Events (s.events): go, grab, miss, boing, drip, spun,
// toss, flip, suck, plant, drop, done.

export const W = 16;
export const H = 10;
export const GROUND = 9;
export const TOP = 0.5;
export const TURN = 2.7;        // how fast the nose lifts while you hold (radians a second)
export const SETTLE = 1.7;      // how fast it settles back to a glide when you let go
export const DIVE = 0.55;       // the glide angle, below flat
export const GRAB_R = 0.75;
export const CROP_FALL = 1.1;   // crops float down this fast at most
export const SOGGY = 1.6;
export const KITE_ANGLE = 0.55;
export const FIELD = { x0: 9, x1: 15.4 };
export const MAX_CARRY = 3;     // You're the Twister: crops it can hold at once
export const HOLES = [9.5, 10.4, 11.3, 12.2, 13.1, 14, 14.9];

const T1 = [{ x: 8 }];
const T2 = [{ x: 4.5 }, { x: 11.5 }];
export const LEVELS = Object.freeze([
  { name: 'First Flight', say: 'Hold to go up, let go to glide down!', need: 5, toss: 2.6, max: 2, twisters: T1 },
  { name: 'Loop the Loop', say: 'Hold longer to loop the loop!', need: 7, toss: 2.2, max: 2, twisters: T1 },
  { name: 'Popcorn Toss', say: 'Lots of crops at once!', need: 9, toss: 1.5, max: 3, fling: 1.4, twisters: T1 },
  { name: 'Wandering Twister', say: 'The twister wanders about!', need: 8, toss: 2, max: 3, wander: 1.2, twisters: T1 },
  { name: 'Puffy Gusts', say: 'Puffy clouds blow you along!', need: 8, toss: 2, max: 3, twisters: T1,
    gusts: [{ x: 3.5, y: 4, r: 1.3, wx: 3.2, wy: -1 }, { x: 12.5, y: 3.2, r: 1.3, wx: -3.2, wy: 1 }] },
  { name: 'Drippy Clouds', say: 'Drippy clouds make you soggy!', need: 8, toss: 2, max: 3, twisters: T1,
    drips: [{ x: 4, y: 2.6, r: 0.9, vx: 0.5 }, { x: 12, y: 5.2, r: 0.9, vx: -0.4 }] },
  { name: 'Spinny Twister', say: 'A big strong spin!', need: 9, toss: 1.6, max: 3, lift: 4.5, swirl: 3, twisters: T1 },
  { name: 'Two Twisters', say: 'Two twisters!', need: 10, toss: 1.6, max: 3, twisters: T2 },
  { name: 'Gusty Day', say: 'Gusts and drips and a wandering twister!', need: 10, toss: 1.8, max: 3, wander: 1, twisters: T1,
    gusts: [{ x: 3, y: 5, r: 1.2, wx: 0, wy: -3.5 }],
    drips: [{ x: 11, y: 3, r: 0.9, vx: 0.6 }] },
  { name: 'The Big Storm', say: 'The big storm! Grab everything!', need: 12, toss: 1.3, max: 4, wander: 1, twisters: T2,
    gusts: [{ x: 8, y: 6.5, r: 1.2, wx: 3, wy: -1.5 }],
    drips: [{ x: 6, y: 2.2, r: 0.85, vx: 0.5 }] },
  // The strange ones.
  { name: 'Topsy-Turvy', say: 'The sky flips over now and then!', need: 8, toss: 2, max: 3, flipEvery: 9, twisters: T1 },
  { name: 'Kite Day', say: 'You\'re a kite! Move along, hold to reel in.', need: 7, toss: 2.2, max: 2, kite: true, twisters: [{ x: 7 }] },
  { name: 'Twister Tag', say: 'The twister wants to play tag!', need: 8, toss: 2, max: 3, tag: 1.5, twisters: T1 },
  { name: 'Balloon Crops', say: 'Crops float up on balloons!', need: 8, toss: 2, max: 3, rise: true, twisters: T1 },
  { name: 'You\'re the Twister', say: 'You\'re the twister! Put the crops back.', need: HOLES.length, twister: true, twisters: [{ x: 3 }] },
]);

export const KINDS = ['lolly', 'gumdrop', 'corn', 'berry', 'carrot'];

// ---- Helpers -------------------------------------------------------------------------------------------------

/** A small seeded random (mulberry32), so a level plays the same each try. */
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
const emit = (s, e) => { s.events.push(e); };
export function takeEvents(s) { const e = s.events; s.events = []; return e; }
const wrapX = (x) => ((x % W) + W) % W;
/** The short way from a to b across the wrapping sky. */
export const dxWrap = (a, b) => { let d = b - a; if (d > W / 2) d -= W; if (d < -W / 2) d += W; return d; };
const angle = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const facing = (a) => (Math.cos(a) >= 0 ? 1 : -1);

// ---- A round -------------------------------------------------------------------------------------------------

export function newRound(index, tries = 1) {
  const L = LEVELS[index];
  const r = rng(4242 + index * 131 + tries * 7);
  const s = {
    index, level: L, t: 0, phase: 'play', rnd: r,
    glider: { x: 1.5, y: 4.5, a: 0.2, v: 5, rot: 0, holding: false, soggy: 0, grace: 0 },
    twisters: L.twisters.map((q, i) => ({ id: i, x: q.x, dir: i % 2 ? -1 : 1 })),
    crops: [], got: 0, misses: 0, bumps: 0,
    drips: (L.drips ?? []).map((d) => ({ ...d })),
    ctl: { hold: false, aim: null },
    tossAt: 0.8, flipped: false, flipAt: L.flipEvery ?? 0,
    events: [], nextId: 1, doneAt: 0,
  };
  if (L.kite) s.kite = { ax: 3, len: 4, x: 3 + 4 * Math.sin(KITE_ANGLE), y: GROUND - 4 * Math.cos(KITE_ANGLE) };
  if (L.twister) {
    s.carry = [];
    s.holes = HOLES.map((x) => ({ x, crop: null }));
    for (let i = 0; i < L.need; i++) {
      s.crops.push({ id: s.nextId++, kind: KINDS[i % KINDS.length], x: 0.8 + i * 1.1 + r() * 0.3, y: GROUND - 0.25, vx: 0, vy: 0, lying: true, age: 0 });
    }
  }
  emit(s, { type: 'go', level: index });
  return s;
}

export function setHold(s, on) { s.ctl.hold = !!on; }
export function setAim(s, x) { s.ctl.aim = x == null ? null : x; }
export function progress(s) { return Math.min(1, s.got / s.level.need); }
export function starsNow(s) { const n = s.misses + s.bumps; return n <= 2 ? 3 : n <= 5 ? 2 : 1; }

// ---- The wind ------------------------------------------------------------------------------------------------

/** How wide a tornado's funnel is at height y (wider up top). */
export const funnelHalf = (y) => 0.7 + Math.max(0, GROUND - y) * 0.2;

/** The wind at (x, y) at time t: the tornadoes' updraft and swirl, and the gust clouds. */
export function windAt(s, x, y, t = s.t) {
  const L = s.level;
  let wx = 0, wy = 0;
  if (!L.twister) {
    for (const q of s.twisters) {
      const dx = dxWrap(q.x, x), hw = funnelHalf(y);
      if (Math.abs(dx) < hw && y < GROUND) {
        const k = 1 - Math.abs(dx) / hw;
        wy += (L.rise ? 1 : -1) * (L.lift ?? 3.2) * k;
        wx += (L.swirl ?? 1.8) * k * Math.sin(t * 2.5 + y * 1.3 + q.id);
      }
    }
  }
  for (const g of L.gusts ?? []) {
    const d = Math.hypot(dxWrap(g.x, x), y - g.y);
    if (d < g.r) { const k = 1 - (d / g.r) * 0.5; wx += g.wx * k; wy += g.wy * k; }
  }
  return { x: wx, y: wy };
}

// ---- Step ---------------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase !== 'play') return;
  const L = s.level;
  s.t += dt;
  // Topsy-Turvy: the sky flips over.
  if (L.flipEvery && s.t >= s.flipAt) { s.flipped = !s.flipped; s.flipAt = s.t + L.flipEvery; emit(s, { type: 'flip', flipped: s.flipped }); }
  moveTwisters(s, dt);
  if (L.twister) twisterStep(s, dt);
  else {
    if (L.kite) kiteStep(s, dt); else glide(s, dt);
    toss(s);
    for (const d of s.drips) { d.x = wrapX(d.x + d.vx * dt); }
    crops(s, dt);
  }
  if (s.got >= L.need) {
    if (!s.doneAt) s.doneAt = s.t + 1;
    if (s.t >= s.doneAt) {
      s.phase = 'done';
      emit(s, { type: 'done', won: true, stars: starsNow(s), misses: s.misses, bumps: s.bumps, level: s.index });
    }
  }
}

function moveTwisters(s, dt) {
  const L = s.level;
  for (const q of s.twisters) {
    if (L.twister) {
      if (s.ctl.aim != null) {
        const tx = Math.max(0.8, Math.min(W - 0.6, s.ctl.aim));
        const d = tx - q.x, mv = 7 * dt;
        q.x += Math.abs(d) < mv ? d : Math.sign(d) * mv;
      }
    } else if (L.tag) {
      const d = dxWrap(q.x, s.glider.x);
      q.x = wrapX(q.x + Math.sign(d) * Math.min(Math.abs(d), L.tag * dt));
    } else if (L.wander) {
      q.x += q.dir * L.wander * dt;
      if (q.x < 2.5) { q.x = 2.5; q.dir = 1; }
      if (q.x > W - 2.5) { q.x = W - 2.5; q.dir = -1; }
    }
  }
}

/** The glider: hold to lift the nose (keep holding to loop), let go to glide. */
function glide(s, dt) {
  const L = s.level, g = s.glider;
  const f = facing(g.a);
  if (s.ctl.hold) {
    if (!g.holding) g.rot = -f;    // the nose goes up whichever way you face, and keeps going round
    g.a = angle(g.a + g.rot * TURN * dt);
    g.holding = true;
  } else {
    g.holding = false;
    const tg = f > 0 ? DIVE : Math.PI - DIVE;
    const d = angle(tg - g.a);
    g.a = angle(g.a + Math.sign(d) * Math.min(Math.abs(d), SETTLE * dt));
  }
  // diving speeds you up, climbing slows you down; it drifts back to a cruise
  g.v += 3.5 * Math.sin(g.a) * dt + (5 - g.v) * 0.4 * dt;
  g.v = Math.max(3.2, Math.min(g.soggy > 0 ? 3.6 : 8, g.v));
  if (g.soggy > 0) g.soggy -= dt;
  if (g.grace > 0) g.grace -= dt;
  const w = windAt(s, g.x, g.y);
  g.x = wrapX(g.x + (Math.cos(g.a) * g.v + w.x) * dt);
  g.y += (Math.sin(g.a) * g.v + w.y + (g.soggy > 0 ? 1.2 : 0)) * dt;
  if (g.y < TOP) { g.y = TOP; if (Math.sin(g.a) < 0) g.a = f > 0 ? 0.05 : Math.PI - 0.05; }
  if (g.y > GROUND - 0.4) {
    g.y = GROUND - 0.4;
    g.a = f > 0 ? -0.6 : Math.PI + 0.6;
    g.a = angle(g.a);
    g.v = Math.max(g.v, 5);
    emit(s, { type: 'boing', x: g.x, y: g.y });
  }
  // drippy clouds
  for (const d of s.drips) {
    if (g.soggy <= 0 && Math.hypot(dxWrap(d.x, g.x), g.y - d.y) < d.r + 0.3) {
      g.soggy = SOGGY; s.bumps++;
      emit(s, { type: 'drip', x: g.x, y: g.y });
    }
  }
  // tag: a twister catching you spins you up into the sky
  if (L.tag && g.grace <= 0) {
    for (const q of s.twisters) {
      if (Math.abs(dxWrap(q.x, g.x)) < funnelHalf(g.y) * 0.8 && g.y > GROUND - 4) {
        s.bumps++; g.grace = 2.2; g.y = Math.min(g.y, GROUND - 1);
        g.a = angle(f > 0 ? -1.1 : Math.PI + 1.1); g.v = 7.5;
        emit(s, { type: 'spun', x: g.x, y: g.y });
      }
    }
  }
}

/** Kite Day: the kite flies on its string, downwind of you. */
export function kitePos(ax, len, t) {
  const th = KITE_ANGLE + 0.12 * Math.sin(t * 1.3);
  return { x: ax + len * Math.sin(th), y: GROUND - len * Math.cos(th) };
}
function kiteStep(s, dt) {
  const k = s.kite;
  if (s.ctl.aim != null) {
    const tx = Math.max(0.5, Math.min(W - 3, s.ctl.aim));
    const d = tx - k.ax, mv = 6 * dt;
    k.ax += Math.abs(d) < mv ? d : Math.sign(d) * mv;
  }
  k.len = Math.max(1.5, Math.min(8.2, k.len + (s.ctl.hold ? -3 : 1.6) * dt));
  const p = kitePos(k.ax, k.len, s.t);
  const e = Math.min(1, 5 * dt);
  k.x += (p.x - k.x) * e; k.y += (p.y - k.y) * e;
  // the glider is where the kite is (for grabbing)
  s.glider.x = k.x; s.glider.y = k.y;
}

function toss(s) {
  const L = s.level;
  if (s.t < s.tossAt) return;
  const flying = s.crops.length;
  if (flying >= L.max || s.got + flying >= L.need + 4) { s.tossAt = s.t + 0.3; return; }
  s.tossAt = s.t + L.toss;
  const q = s.twisters[Math.floor(s.rnd() * s.twisters.length)];
  const fl = L.fling ?? 1;
  let vx = (s.rnd() < 0.5 ? -1 : 1) * (0.8 + s.rnd() * 1.6) * fl;
  let x = q.x;
  if (L.kite) { x = Math.max(5, Math.min(13, x)); vx = Math.abs(vx) * (x > 10 ? -1 : 1) * 0.6; }
  const c = { id: s.nextId++, kind: KINDS[Math.floor(s.rnd() * KINDS.length)], x, y: L.rise ? GROUND - 0.4 : 1.3, vx, vy: L.rise ? -0.4 : -1.2, age: 0 };
  s.crops.push(c);
  emit(s, { type: 'toss', x: c.x, y: c.y });
}

/** Where a crop is after dt (pure; the robot uses it to look ahead). */
export function cropStep(s, c, dt) {
  const L = s.level;
  c.age += dt;
  if (L.rise) c.vy = Math.max(-CROP_FALL, c.vy - 1.6 * dt);
  else c.vy = Math.min(CROP_FALL, c.vy + 1.6 * dt);
  c.vx *= Math.exp(-0.5 * dt);
  c.x += (c.vx + 0.4 * Math.sin(c.age * 2.2 + c.id)) * dt;
  c.y += c.vy * dt;
  if (L.kite) { if (c.x < 3) c.vx = Math.abs(c.vx); if (c.x > 14) c.vx = -Math.abs(c.vx); }
  else c.x = wrapX(c.x);
}

function crops(s, dt) {
  const L = s.level, g = s.glider;
  for (const c of [...s.crops]) {
    cropStep(s, c, dt);
    if (Math.hypot(dxWrap(c.x, g.x), c.y - g.y) < GRAB_R) {
      s.crops = s.crops.filter((q) => q !== c);
      s.got++;
      emit(s, { type: 'grab', x: c.x, y: c.y, kind: c.kind, got: s.got });
    } else if (L.rise ? c.y < -0.3 : c.y > GROUND - 0.2) {
      s.crops = s.crops.filter((q) => q !== c);
      s.misses++;
      emit(s, { type: 'miss', x: c.x, y: Math.max(0, Math.min(GROUND, c.y)), kind: c.kind, up: !!L.rise });
    }
  }
}

/** You're the Twister: hold to suck up spilled crops, let go over the field to plant them. */
function twisterStep(s, dt) {
  const q = s.twisters[0];
  if (s.ctl.hold) {
    for (const c of [...s.crops]) {
      if (c.lying && Math.abs(c.x - q.x) < 0.9 && s.carry.length < MAX_CARRY) {
        s.crops = s.crops.filter((o) => o !== c);
        s.carry.push(c);
        emit(s, { type: 'suck', x: c.x, y: c.y, kind: c.kind });
      }
    }
  } else if (s.carry.length) {
    // let go: over the field, each one drops into the nearest empty hole
    const over = q.x > FIELD.x0 - 0.3 && q.x < FIELD.x1 + 0.3;
    for (const c of s.carry) {
      const hole = over ? s.holes.filter((h) => !h.crop).sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0] : null;
      if (hole && Math.abs(hole.x - q.x) < 2.5) {
        hole.crop = c.kind; s.got++;
        emit(s, { type: 'plant', x: hole.x, y: GROUND, kind: c.kind, got: s.got });
      } else {
        s.crops.push({ ...c, x: Math.max(0.5, Math.min(FIELD.x0 - 0.5, q.x + (s.rnd() - 0.5) * 1.5)), y: GROUND - 0.25, lying: true });
        emit(s, { type: 'drop', x: q.x, y: GROUND, kind: c.kind });
      }
    }
    s.carry = [];
  }
}

// ---- The robot ------------------------------------------------------------------------------------------------

/**
 * A robot player, for the tests and ?demo. It picks the crop it can get to
 * first and steers at it: lift the nose if the crop is above where it's
 * heading, loop round if it's behind. opts.slip (0..1) makes it a bit late.
 */
export function autoplay(s, dt, opts = {}) {
  if (s.phase !== 'play') return;
  const L = s.level;
  const slip = opts.slip ?? 0;
  const bot = s.bot ?? (s.bot = { r: rng(99 + s.index), lazy: 0, think: 0 });
  bot.think -= dt;
  if (bot.think <= 0) { bot.think = 0.25; bot.lazy = slip && bot.r() < slip * 0.5 ? 0.4 : 0; }
  if (bot.lazy > 0) { bot.lazy -= dt; return; }
  if (L.twister) return twisterBot(s);
  if (L.kite) return kiteBot(s);
  const g = s.glider;
  // the crop to go for: soonest we can reach before it's gone
  let best = null, bt = Infinity, bp = null;
  for (const c of s.crops) {
    const tmp = { ...c };
    for (let t = 0; t < 6; t += 0.1) {
      cropStep(s, tmp, 0.1);
      if (L.rise ? tmp.y < 0.2 : tmp.y > GROUND - 0.5) break;
      const d = Math.hypot(dxWrap(g.x, tmp.x), tmp.y - g.y);
      if (d / 5.5 <= t + 0.1) { if (t < bt) { bt = t; best = c; bp = { x: tmp.x, y: tmp.y }; } break; }
    }
  }
  const f = facing(g.a);
  // relative to the way we face: negative is up
  const rel = (a) => angle(f > 0 ? a : Math.PI - a);
  let hold;
  if (g.holding && Math.abs(rel(g.a)) > 1.7) hold = true;      // mid-loop: finish it
  else if (bp) {
    const dx = dxWrap(g.x, bp.x), dy = bp.y - g.y;
    if (Math.sign(dx) !== f && Math.abs(dx) > 1.2) hold = true;   // behind us: loop round
    else hold = rel(Math.atan2(dy, dx)) < rel(g.a) - 0.08;
  } else hold = g.y > 5.5 || (g.y > 3 && rel(g.a) > 0.2);
  if (g.y > GROUND - 1.3 && rel(g.a) > -0.3) hold = true;
  if (g.y < TOP + 0.6 && rel(g.a) < 0.1 && !(g.holding && Math.abs(rel(g.a)) > 1.2)) hold = false;
  // keep out of drippy clouds and away from a twister playing tag
  for (const d of s.drips) {
    const dx = dxWrap(g.x, d.x) * f;
    if (dx > 0 && dx < 2.2 && Math.abs(d.y - g.y) < d.r + 0.6) hold = d.y >= g.y;
  }
  if (L.tag) for (const q of s.twisters) if (Math.abs(dxWrap(q.x, g.x)) < 2.6 && g.y > GROUND - 5) hold = rel(g.a) > -1.2;
  setHold(s, hold);
}

function kiteBot(s) {
  const k = s.kite;
  let best = null;
  for (const c of s.crops) if (!best || c.y > best.y) best = c;
  const goal = best ? { x: best.x + best.vx * 0.5, y: Math.min(GROUND - 1.6, best.y + 0.5) } : { x: 8, y: 4 };
  const len = Math.max(1.5, Math.min(8.2, (GROUND - goal.y) / Math.cos(KITE_ANGLE)));
  setAim(s, goal.x - len * Math.sin(KITE_ANGLE));
  setHold(s, k.len > len + 0.1);
}

function twisterBot(s) {
  const q = s.twisters[0];
  const lying = s.crops.filter((c) => c.lying);
  if (lying.length && s.carry.length < MAX_CARRY) {
    const c = lying.sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
    setAim(s, c.x);
    setHold(s, true);
  } else if (s.carry.length) {
    const hole = s.holes.find((h) => !h.crop);
    setAim(s, hole ? hole.x : 12);
    setHold(s, !(hole && Math.abs(q.x - hole.x) < 0.3));
  } else setHold(s, false);
}
