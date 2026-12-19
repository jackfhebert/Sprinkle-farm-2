// Cloud Hop: rules. The Sky Whale has floated up high with the crops it
// slurped. A little gummy bear bounces up from cloud to cloud all by
// itself; you steer it left and right (the mouse, or the arrow keys). The
// sky wraps round at the sides. Grab the crops dangling on the way, and
// land on the big cloud at the top to pat the whale's nose.
//
// No losing: miss a cloud and you just land on a lower one (or bounce off
// the farm's haystack at the bottom). Stars count falls (dropping a long
// way below the highest you'd got): up to two 3, up to five 2, more 1.
//
// Levels 1–10 add higher skies, wobbly clouds that slide about, puff clouds
// that pop after one bounce, springy clouds, wind, little clouds and rain
// clouds you fall straight through. Then five strange ones:
//   Down We Go       the whale is down below: everything's upside down.
//   Peekaboo Clouds  clouds only show up when you're close.
//   Sideways Sky     gravity pulls sideways: you climb across the screen.
//   Whale Spout      the clouds are far apart, but baby whales sit on them:
//                    land as one spouts and it shoots you way up.
//   You're the Cloud you move a cloud under the bear to keep it going up.
//
// A pure module (no DOM). Units: x across (the sky is W wide and wraps),
// alt up from the farm (0). Events (s.events): go, bounce {kind}, spring,
// spout, pop, splash, grab, fall, top, done.

export const W = 12;
export const VIEW = 10;          // how much sky shows at once
export const GRAV = 22;
export const BOUNCE = 13;        // up speed off a cloud (about 3.8 up)
export const SPRING = 19;        // off a springy cloud
export const RUN = 7;            // steering speed
export const BEAR_W = 0.35;      // half its width, for landing
export const FALL = 4.5;         // dropping this far below your best is a fall
export const GRAB_R = 0.7;
export const REGROW = 3;        // a popped puff cloud grows back after this long

export const LEVELS = Object.freeze([
  { name: 'First Hops', say: 'Steer the bear up to the whale!', height: 22, wide: 2.8, gap: [1.7, 2.3] },
  { name: 'Up We Go', say: 'Higher and higher!', height: 32, wide: 2.6, gap: [1.9, 2.6] },
  { name: 'Wobbly Clouds', say: 'Some clouds slide about!', height: 30, wide: 2.4, gap: [1.9, 2.6], move: 0.35 },
  { name: 'Puff Clouds', say: 'Pink puffs pop after one bounce!', height: 32, wide: 2.4, gap: [1.9, 2.6], pop: 0.3 },
  { name: 'Springy Clouds', say: 'Springs bounce you way up!', height: 44, wide: 2.4, gap: [2, 2.8], spring: 0.2 },
  { name: 'Windy Heights', say: 'The wind blows you along!', height: 34, wide: 2.4, gap: [1.9, 2.6], wind: 2.2 },
  { name: 'Little Clouds', say: 'Little clouds: steer carefully!', height: 32, wide: 1.6, gap: [1.8, 2.4] },
  { name: 'Rain Clouds', say: 'You fall through grey rain clouds!', height: 34, wide: 2.3, gap: [1.8, 2.4], rain: 0.25 },
  { name: 'Mixed Sky', say: 'All sorts of clouds!', height: 42, wide: 2.1, gap: [1.9, 2.6], move: 0.25, pop: 0.2, spring: 0.12, rain: 0.12 },
  { name: 'Way Up High', say: 'All the way up!', height: 60, wide: 1.9, gap: [2, 2.7], move: 0.3, pop: 0.2, spring: 0.15, rain: 0.1, wind: 1.4 },
  // The strange ones.
  { name: 'Down We Go', say: 'The whale is down below! Bounce down.', height: 32, wide: 2.4, gap: [1.9, 2.6], flip: true, move: 0.2 },
  { name: 'Peekaboo Clouds', say: 'Clouds pop up when you get close!', height: 34, wide: 2.4, gap: [1.9, 2.5], peek: 3.2 },
  { name: 'Sideways Sky', say: 'Sideways! Climb across the sky.', height: 34, wide: 2.4, gap: [1.9, 2.6], side: true },
  { name: 'Whale Spout', say: 'Land as a baby whale spouts!', height: 44, wide: 2.2, gap: [3.6, 4.4], spouts: true },
  { name: 'You\'re the Cloud', say: 'You\'re the cloud! Keep the bear bouncing.', height: 40, wide: 2.6, gap: [5, 6], you: true },
]);

export const CROP_KINDS = ['lolly', 'gumdrop', 'corn', 'berry', 'carrot'];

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

// ---- A round -------------------------------------------------------------------------------------------------

export function newRound(index, tries = 1) {
  const L = LEVELS[index];
  const r = rng(777 + index * 61 + tries * 5);
  const s = {
    index, level: L, t: 0, phase: 'play', rnd: r,
    bear: { x: W / 2, alt: 0, vx: 0, vy: BOUNCE, best: 0, falling: false },
    clouds: [], crops: [],
    got: 0, falls: 0, bounces: 0,
    ctl: { aim: null, move: 0 },
    cam: 0, events: [], nextId: 1, doneAt: 0,
    you: null,
  };
  // the clouds, up to the big one at the top
  let alt = 0, x = W / 2;
  for (;;) {
    alt += L.gap[0] + r() * (L.gap[1] - L.gap[0]);
    if (alt > L.height - 1.2) break;
    x = wrapX(x + (r() - 0.5) * 7);
    const roll = r();
    let kind = L.spouts ? 'spout' : 'puff';
    let acc = 0;
    if (!L.spouts) for (const k of ['move', 'pop', 'spring']) { acc += L[k] ?? 0; if (roll < acc) { kind = k; break; } }
    const w = L.wide * (kind === 'spring' ? 0.8 : 1) * (0.85 + r() * 0.3);
    s.clouds.push({ id: s.nextId++, x, x0: x, alt, w, kind, ph: r() * 6, gone: 0 });
    // rain clouds are extras, off to one side of the way up (you'd fall through them)
    if (L.rain && r() < L.rain * 2) {
      const rx = wrapX(x + (r() < 0.5 ? -1 : 1) * (L.wide + 1.2 + r() * 1.5));
      s.clouds.push({ id: s.nextId++, x: rx, x0: rx, alt: alt + 0.8 + r() * 0.6, w: L.wide, kind: 'rain', ph: r() * 6, gone: 0 });
    }
    // a crop dangling now and then, between this cloud and the next
    if (r() < 0.45) s.crops.push({ id: s.nextId++, x: wrapX(x + (r() - 0.5) * 3), alt: alt + 1.4 + r() * 0.8, kind: CROP_KINDS[s.crops.length % CROP_KINDS.length] });
  }
  s.top = { alt: L.height, x: W / 2 };
  // always a cloud within easy reach of the top one
  const last = Math.max(0, ...s.clouds.filter((c) => c.kind !== 'rain').map((c) => c.alt));
  if (s.top.alt - last > 2.4) {
    const fx = wrapX(x + (r() - 0.5) * 5);
    s.clouds.push({ id: s.nextId++, x: fx, x0: fx, alt: s.top.alt - 2, w: L.wide, kind: L.spouts ? 'spout' : 'puff', ph: r() * 6, gone: 0 });
  }
  if (L.you) s.you = { x: W / 2, alt: -0.2, w: L.wide };
  emit(s, { type: 'go', level: index });
  return s;
}

export function setAim(s, x) { s.ctl.aim = x == null ? null : x; }
export function setMove(s, dir) { s.ctl.move = dir; if (dir) s.ctl.aim = null; }
export function progress(s) { return Math.max(0, Math.min(1, s.bear.best / s.level.height)); }
export function starsNow(s) { return s.falls <= 2 ? 3 : s.falls <= 5 ? 2 : 1; }

/** Where a cloud is at time t (wobbly ones slide side to side). */
export function cloudX(c, t) {
  return c.kind === 'move' ? wrapX(c.x0 + Math.sin(t * 0.9 + c.ph) * 1.8) : c.x;
}
/** Is a baby whale's spout on at time t? (Each spouts for a bit, then rests.) */
export const spoutOn = (c, t) => ((t * 0.5 + c.ph) % 1.5) < 0.8;
export const SPOUT_V = 20;       // off a spouting cloud (about 9 up)

// ---- Step ---------------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase === 'done') return;
  const L = s.level, b = s.bear;
  s.t += dt;
  if (s.phase === 'top') {
    // a moment patting the whale, then done
    s.cam += (s.top.alt - VIEW + 4.6 - s.cam) * Math.min(1, 3 * dt);
    if (s.t >= s.doneAt) {
      s.phase = 'done';
      emit(s, { type: 'done', won: true, stars: starsNow(s), falls: s.falls, got: s.got, level: s.index });
    }
    return;
  }
  // steering
  if (L.you) {
    // You're the Cloud: the pointer moves the cloud; the bear just drifts
    if (s.ctl.aim != null || s.ctl.move) {
      const tx = s.ctl.aim != null ? s.ctl.aim : s.you.x + s.ctl.move * 3;
      const d = dxWrap(s.you.x, tx), mv = 9 * dt;
      s.you.x = wrapX(s.you.x + (Math.abs(d) < mv ? d : Math.sign(d) * mv));
    }
    b.vx = 1.6 * Math.sin(s.t * 0.7) + 0.8 * Math.sin(s.t * 1.9 + 1);
  } else {
    let want = 0;
    if (s.ctl.move) want = s.ctl.move * RUN;
    else if (s.ctl.aim != null) { const d = dxWrap(b.x, s.ctl.aim); want = Math.max(-RUN, Math.min(RUN, d * 6)); }
    b.vx += (want - b.vx) * Math.min(1, 12 * dt);
  }
  const wind = L.wind ? L.wind * Math.sin(s.t * 0.4) : 0;
  const prev = b.alt;
  b.x = wrapX(b.x + (b.vx + wind) * dt);
  b.vy -= GRAV * dt;
  b.alt += b.vy * dt;
  // landing (only coming down)
  if (b.vy < 0) {
    let land = null;
    if (prev >= s.top.alt && b.alt < s.top.alt) land = { top: true };
    if (!land && L.you) {
      const y = s.you;
      if (prev >= y.alt && b.alt < y.alt && Math.abs(dxWrap(y.x, b.x)) < y.w / 2 + BEAR_W) land = { you: true };
    }
    if (!land) {
      for (const c of s.clouds) {
        if (s.t < c.gone || c.kind === 'rain') continue;
        if (prev >= c.alt && b.alt < c.alt && Math.abs(dxWrap(cloudX(c, s.t), b.x)) < c.w / 2 + BEAR_W) { land = { c }; break; }
      }
    }
    if (!land && b.alt < 0 && !L.you) land = { ground: true };
    if (land?.top) {
      b.alt = s.top.alt; b.vy = 0; b.best = s.top.alt;
      s.phase = 'top';
      s.doneAt = s.t + 1.4;
      emit(s, { type: 'top', x: b.x, alt: b.alt });
    } else if (land) {
      const alt = land.c ? land.c.alt : land.you ? s.you.alt : 0;
      b.alt = alt;
      const spring = land.c?.kind === 'spring';
      const spout = land.c?.kind === 'spout' && spoutOn(land.c, s.t);
      // (on Whale Spout the big whale spouts from the farm, so the grass always does)
      b.vy = spout || (land.ground && L.spouts) ? SPOUT_V : spring ? SPRING : land.you ? 15.5 : BOUNCE;
      s.bounces++;
      if (b.falling) b.best = alt;   // after a fall, count from where you land
      b.falling = false;
      emit(s, { type: spout ? 'spout' : spring ? 'spring' : 'bounce', x: b.x, alt, kind: land.c?.kind ?? (land.you ? 'you' : 'ground') });
      if (land.c?.kind === 'pop') { land.c.gone = s.t + REGROW; emit(s, { type: 'pop', x: cloudX(land.c, s.t), alt }); }
      // You're the Cloud: your cloud rides up with the bear
      if (land.you) s.you.alt = Math.min(s.top.alt - 2, s.you.alt + 3.2);
    } else if (L.you && b.alt < s.you.alt - 1.5) {
      // missed your cloud: a puff of wind pops the bear back up, a little lower
      b.alt = s.you.alt - 1.5; b.vy = BOUNCE * 1.05;
      s.you.alt = Math.max(-0.2, s.you.alt - 1.5);
      s.falls++;
      emit(s, { type: 'fall', x: b.x, alt: b.alt });
    }
  }
  // rain clouds: a splash as you fall through
  for (const c of s.clouds) {
    if (c.kind === 'rain' && Math.abs(b.alt - c.alt) < 0.15 && Math.abs(dxWrap(cloudX(c, s.t), b.x)) < c.w / 2 && !c.wet) {
      c.wet = true; emit(s, { type: 'splash', x: b.x, alt: c.alt });
    }
    if (c.wet && Math.abs(b.alt - c.alt) > 1) c.wet = false;
  }
  if (s.phase === 'play') {
    if (b.alt > b.best) b.best = b.alt;
    if (!L.you && !b.falling && b.alt < b.best - FALL) {
      b.falling = true; s.falls++;
      emit(s, { type: 'fall', x: b.x, alt: b.alt });
    }
  }
  // crops
  for (const c of [...s.crops]) {
    if (Math.hypot(dxWrap(c.x, b.x), c.alt - (b.alt + 0.4)) < GRAB_R) {
      s.crops = s.crops.filter((q) => q !== c);
      s.got++;
      emit(s, { type: 'grab', x: c.x, alt: c.alt, kind: c.kind });
    }
  }
  // the camera follows (and can go back down)
  const want = Math.max(0, Math.min(s.top.alt - VIEW + 4.6, b.alt - 3.5));
  s.cam += (want - s.cam) * Math.min(1, 3 * dt);
}

// ---- The robot ------------------------------------------------------------------------------------------------

/**
 * A robot player, for the tests and ?demo: on the way up it picks the
 * highest cloud it can reach on the way down and steers under it.
 * opts.slip (0..1) makes it steer a bit wrong now and then.
 */
export function autoplay(s, dt, opts = {}) {
  if (s.phase !== 'play') return;
  const L = s.level, b = s.bear;
  const slip = opts.slip ?? 0;
  const bot = s.bot ?? (s.bot = { r: rng(5 + s.index), err: 0, until: 0 });
  if (s.t >= bot.until) { bot.until = s.t + 0.5; bot.err = slip && bot.r() < slip * 0.6 ? (bot.r() - 0.5) * 4 : 0; }
  if (L.you) {
    // keep the cloud under where the bear will come down
    const vy = b.vy, h = b.alt - s.you.alt;
    const tl = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * GRAV * h))) / GRAV;
    const fut = s.t + tl;
    const vx = 1.6 * Math.sin(fut * 0.7) + 0.8 * Math.sin(fut * 1.9 + 1);
    setAim(s, wrapX(b.x + (b.vx + vx) / 2 * tl + bot.err * 0.4));
    return;
  }
  // when would we come down to height a?
  const timeTo = (a) => {
    const d = b.vy * b.vy + 2 * GRAV * (b.alt - a);
    return d < 0 ? null : (b.vy + Math.sqrt(d)) / GRAV;
  };
  const peak = b.alt + Math.max(0, b.vy) ** 2 / (2 * GRAV);
  let goal = null;
  const options = [...s.clouds.filter((c) => s.t >= c.gone && c.kind !== 'rain'), ...(s.top.alt <= peak + 0.01 ? [{ top: true, alt: s.top.alt }] : [])];
  for (const c of options) {
    if (c.alt > peak - 0.05 || c.alt < b.alt - 6) continue;
    const t = timeTo(c.alt);
    if (t == null) continue;
    if (c.top) { goal = { x: b.x, alt: c.alt, top: true }; break; }
    const cx = cloudX(c, s.t + t);
    const wind = L.wind ? L.wind * Math.sin((s.t + t / 2) * 0.4) : 0;
    const need = Math.abs(dxWrap(b.x, cx)) - c.w / 2 + 0.2;
    if (need > (RUN * 0.92 + Math.sign(dxWrap(b.x, cx)) * wind) * t) continue;
    if (!goal || c.alt > goal.alt) goal = { x: cx, alt: c.alt, c };
  }
  setAim(s, goal ? wrapX(goal.x + bot.err) : b.x);
}
