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
// Levels 16–30 each bring a new wonder, then mix them:
//   bubble  float up inside a bubble      grav   the moon: big slow bounces
//   lift    clouds that go up and down    bird   bounce on birds flying by
//   turn    blue and pink take turns      bow    a rainbow carries you up
//   shrink  smaller with every bounce     rock   the whole sky rocks
//   tag     the whale floats off higher   round  the sky goes round a planet
//
// A pure module (no DOM). Units: x across (the sky is W wide and wraps),
// alt up from the farm (0). Events (s.events): go, bounce {kind}, spring,
// spout, pop, splash, grab, fall, bubble, bow, tag, top, done.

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
  // New wonders, one at a time.
  { name: 'Bubble Ride', say: 'Hop into a bubble and float up!', height: 52, wide: 2.3, gap: [1.9, 2.5], bubble: 3 },
  { name: 'Moon Bounce', say: 'Big, slow moon bounces!', height: 80, wide: 2.2, gap: [5, 7], grav: 0.4 },
  { name: 'Lift Clouds', say: 'Clouds that go up and down!', height: 40, wide: 2.2, gap: [1.7, 2.3], lift: 0.6 },
  { name: 'Bird Hop', say: 'Bounce on the birds!', height: 42, wide: 2.1, gap: [1.8, 2.4], bird: 0.6 },
  { name: 'Take Turns', say: 'Blue and pink clouds take turns!', height: 40, wide: 2.4, gap: [1.4, 1.9], turn: 0.65 },
  { name: 'Rainbow Rides', say: 'Land on a rainbow and ride it up!', height: 60, wide: 2.2, gap: [1.9, 2.5], bow: 3 },
  { name: 'Shrinking Clouds', say: 'These shrink with every bounce!', height: 42, wide: 2.5, gap: [1.9, 2.6], shrink: 0.85 },
  { name: 'Rocking Sky', say: 'The whole sky is rocking!', height: 42, wide: 2.2, gap: [1.8, 2.5], rock: 0.2, wind: 2, move: 0.2 },
  { name: 'Whale Tag', say: 'The whale wants to play tag!', height: 63, wide: 2.1, gap: [1.9, 2.6], tag: 2, spring: 0.15, move: 0.2 },
  { name: 'Round and Round', say: 'Up and away from a tiny planet!', height: 36, wide: 1.25, gap: [1.7, 2.3], round: true, run: 0.6, spread: 3.6 },
  // Wonders all mixed up.
  { name: 'Birds and Bubbles', say: 'Birds, bubbles and rain!', height: 64, wide: 2, gap: [1.9, 2.5], bubble: 4, bird: 0.45, rain: 0.15 },
  { name: 'Upside-Down Moon', say: 'Moon bounces, down to the whale!', height: 84, wide: 1.9, gap: [5, 6.8], grav: 0.4, flip: true, move: 0.4, wind: 1.2 },
  { name: 'Rainbow Planet', say: 'Rainbows round a tiny planet!', height: 54, wide: 1.2, gap: [1.7, 2.2], round: true, run: 0.6, spread: 3.6, bow: 4, lift: 0.35 },
  { name: 'Sideways Birds', say: 'Sideways, with birds!', height: 48, wide: 2, gap: [1.8, 2.4], side: true, bird: 0.4, spring: 0.12, shrink: 0.3 },
  { name: 'The Whale\'s Party', say: 'Everything, and a whale playing tag!', height: 96, wide: 2, gap: [1.8, 2.4], tag: 3, bubble: 6, bow: 5, bird: 0.2, lift: 0.2, shrink: 0.2, spring: 0.1, rock: 0.1 },
]);

export const BUBBLE_FOR = 2;     // a bubble floats you this long (s)
export const BUBBLE_UP = 3.4;    // ...this fast
export const BUBBLE_R = 0.95;    // ...and catches you this near
export const BOW_FOR = 1.3;      // a rainbow ride takes this long (s)
export const BOW_UP = 5;         // ...and carries you this far up
export const TURN = 2.4;         // blue and pink clouds swap this often (s)
export const SHRINKS = 3;        // a shrinking cloud is gone after this many bounces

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
    you: null, bubbles: [], tags: L.tag ?? 0, ride: null,
  };
  // the clouds, up to the big one at the top
  let alt = 0, x = W / 2, n = 0;
  // (on Whale Tag, big clouds to tag the whale on share out the height)
  const parts = (L.tag ?? 0) + 1;
  for (let part = 1; part <= parts; part++) {
  const topAlt = (L.height * part) / parts;
  if (part > 1) { alt = (L.height * (part - 1)) / parts; x = W / 2; }
  let lastAlt = alt;
  for (;;) {
    alt += L.gap[0] + r() * (L.gap[1] - L.gap[0]);
    if (alt > topAlt - 1.2) break;
    lastAlt = alt;
    x = wrapX(x + (r() - 0.5) * (L.spread ?? 7));
    const roll = r();
    let kind = L.spouts ? 'spout' : 'puff';
    let acc = 0;
    if (!L.spouts) for (const k of ['move', 'pop', 'spring', 'lift', 'bird', 'turn', 'shrink']) { acc += L[k] ?? 0; if (roll < acc) { kind = k; break; } }
    const w = L.wide * (kind === 'spring' ? 0.8 : 1) * (0.85 + r() * 0.3);
    const cloud = { id: s.nextId++, x, x0: x, alt, w, kind, ph: r() * 6, gone: 0 };
    s.clouds.push(cloud);
    n++;
    if (kind === 'bird') { cloud.v = (n % 2 ? 1 : -1) * (1.2 + r() * 0.8); cloud.w = 1.7; }
    if (kind === 'turn') cloud.turn = n % 2;
    // every few clouds, a big gap: a bubble or a rainbow takes you over it
    if (topAlt - alt > 10) {
      if (L.bubble && n % L.bubble === 0) {
        cloud.kind = 'puff'; cloud.w = L.wide; cloud.up = true;
        const bx = wrapX(x + (r() - 0.5) * 2.4);
        s.bubbles.push({ id: s.nextId++, x: bx, alt: alt + 2, ph: r() * 6, gone: 0 });
        alt += 6 - L.gap[0]; x = bx;
      } else if (L.bow && n % L.bow === 0) {
        cloud.kind = 'bow'; cloud.w = L.wide * 1.1; cloud.up = true; cloud.dir = r() < 0.5 ? -1 : 1;
        cloud.span = (L.spread ? 2.4 : 4) * cloud.dir;
        x = wrapX(x + cloud.span); alt += BOW_UP + 1 - L.gap[0];
      }
    }
    // rain clouds are extras, off to one side of the way up (you'd fall through them)
    if (L.rain && r() < L.rain * 2) {
      const rx = wrapX(x + (r() < 0.5 ? -1 : 1) * (L.wide + 1.2 + r() * 1.5));
      s.clouds.push({ id: s.nextId++, x: rx, x0: rx, alt: alt + 0.8 + r() * 0.6, w: L.wide, kind: 'rain', ph: r() * 6, gone: 0 });
    }
    // a crop dangling now and then, between this cloud and the next
    if (r() < 0.45) s.crops.push({ id: s.nextId++, x: wrapX(x + (r() - 0.5) * 3), alt: alt + 1.4 + r() * 0.8, kind: CROP_KINDS[s.crops.length % CROP_KINDS.length] });
  }
  if (part < parts) {
    if (topAlt - lastAlt > 2.4) s.clouds.push({ id: s.nextId++, x, x0: x, alt: topAlt - 2, w: L.wide, kind: 'puff', ph: 0, gone: 0 });
  }
  }
  s.top = { alt: L.height / parts, x: W / 2 };
  // always a cloud within easy reach of the top one
  const last = Math.max(0, ...s.clouds.filter((c) => c.kind !== 'rain').map((c) => c.alt));
  if (L.height - last > 2.4) {
    const fx = wrapX(x + (r() - 0.5) * 5);
    s.clouds.push({ id: s.nextId++, x: fx, x0: fx, alt: L.height - 2, w: L.wide, kind: L.spouts ? 'spout' : 'puff', ph: r() * 6, gone: 0 });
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
  if (c.kind === 'bird') return wrapX(c.x0 + (c.v ?? 0) * t);
  return c.kind === 'move' ? wrapX(c.x0 + Math.sin(t * 0.9 + c.ph) * 1.8) : c.x;
}
/** How high a cloud is at time t (lift clouds go up and down). */
export const cloudAlt = (c, t) => (c.kind === 'lift' ? c.alt + Math.sin(t * 1.1 + c.ph) * 0.9 : c.alt);
/** How wide it is now (shrinking clouds lose a bit with every bounce). */
export const cloudW = (c) => (c.kind === 'shrink' ? c.w * (1 - 0.27 * (c.hits ?? 0)) : c.w);
/** Is it there to land on at time t? (Blue and pink clouds take turns.) */
export const solid = (c, t) => t >= c.gone && c.kind !== 'rain' && (c.kind !== 'turn' || Math.floor(t / TURN) % 2 === c.turn);
/** Has it appeared yet? (Past the whale's cloud, nothing does till you've tagged it.) */
export const shown = (s, c) => !s.tags || c.alt < s.top.alt;
export const gravity = (s) => GRAV * (s.level.grav ?? 1);
export const runSpeed = (s) => RUN * (s.level.run ?? 1);
/** Dropping this far is a fall (you come down further on the moon). */
export const fallAt = (s) => FALL / (s.level.grav ?? 1);
/** Where a rainbow has carried you, k (0..1) of the way along. */
export const bowAt = (c, k) => ({ x: wrapX(c.x + (c.span ?? 4) * k), alt: c.alt + BOW_UP * Math.sin((k * Math.PI) / 2) });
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
    const RUN = runSpeed(s);
    let want = 0;
    if (s.ctl.move) want = s.ctl.move * RUN;
    else if (s.ctl.aim != null) { const d = dxWrap(b.x, s.ctl.aim); want = Math.max(-RUN, Math.min(RUN, d * 6)); }
    b.vx += (want - b.vx) * Math.min(1, 12 * dt);
  }
  const wind = L.wind ? L.wind * Math.sin(s.t * 0.4) : 0;
  const prev = b.alt;
  if (s.ride?.kind === 'bow') {
    // sliding up a rainbow
    const k = Math.min(1, (s.t - s.ride.t0) / BOW_FOR), p = bowAt(s.ride.c, k);
    b.x = p.x; b.alt = p.alt; b.vy = 0; b.vx = 0;
    if (k >= 1) { s.ride = null; b.vy = 10 * Math.sqrt(L.grav ?? 1); }
  } else if (s.ride) {
    // floating in a bubble (you can still steer)
    b.x = wrapX(b.x + (b.vx * 0.7 + wind) * dt);
    b.alt += BUBBLE_UP * dt; b.vy = 0;
    if (s.t >= s.ride.until) { s.ride = null; b.vy = 6; emit(s, { type: 'pop', x: b.x, alt: b.alt + 0.5, kind: 'bubble' }); }
  } else {
    b.x = wrapX(b.x + (b.vx + wind) * dt);
    b.vy -= gravity(s) * dt;
    b.alt += b.vy * dt;
    for (const o of s.bubbles) {
      if (s.t < o.gone || !shown(s, o) || Math.hypot(dxWrap(o.x, b.x), o.alt - (b.alt + 0.4)) > BUBBLE_R) continue;
      s.ride = { kind: 'bubble', until: s.t + BUBBLE_FOR };
      o.gone = s.t + REGROW; b.falling = false; b.best = b.alt;
      emit(s, { type: 'bubble', x: b.x, alt: b.alt });
      break;
    }
  }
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
        if (!shown(s, c) || !solid(c, s.t)) continue;
        if (prev >= cloudAlt(c, s.t - dt) - 1e-6 && b.alt < cloudAlt(c, s.t) && Math.abs(dxWrap(cloudX(c, s.t), b.x)) < cloudW(c) / 2 + BEAR_W) { land = { c }; break; }
      }
    }
    if (!land && b.alt < 0 && !L.you) land = { ground: true };
    if (land?.top && s.tags > 0) {
      // Tag! The whale giggles and floats off higher; its cloud stays, to land on.
      s.tags--;
      s.clouds.push({ id: s.nextId++, x: W / 2, x0: W / 2, alt: s.top.alt, w: W, kind: 'big', ph: 0, gone: 0 });
      b.alt = s.top.alt; b.vy = SPRING * 0.9; b.best = b.alt; b.falling = false;
      emit(s, { type: 'tag', x: b.x, alt: b.alt, left: s.tags });
      s.top.alt += L.height / ((L.tag ?? 0) + 1);
    } else if (land?.top) {
      b.alt = s.top.alt; b.vy = 0; b.best = s.top.alt;
      s.phase = 'top';
      s.doneAt = s.t + 1.4;
      emit(s, { type: 'top', x: b.x, alt: b.alt });
    } else if (land) {
      const alt = land.c ? cloudAlt(land.c, s.t) : land.you ? s.you.alt : 0;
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
      if (land.c?.kind === 'shrink') {
        land.c.hits = (land.c.hits ?? 0) + 1;
        if (land.c.hits >= SHRINKS) { land.c.hits = 0; land.c.gone = s.t + REGROW; emit(s, { type: 'pop', x: land.c.x, alt }); }
      }
      if (land.c?.kind === 'bow') { s.ride = { kind: 'bow', t0: s.t, c: land.c }; b.vy = 0; emit(s, { type: 'bow', x: b.x, alt }); }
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
    if (!L.you && !b.falling && b.alt < b.best - fallAt(s)) {
      b.falling = true; s.falls++;
      emit(s, { type: 'fall', x: b.x, alt: b.alt });
    }
  }
  // crops
  for (const c of [...s.crops]) {
    if (!shown(s, c)) continue;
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
  const L = s.level, b = s.bear, GRAV = gravity(s), RUN = runSpeed(s);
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
  if (s.ride) {
    // floating: get over the highest cloud we'll come down on
    const end = b.alt + (s.ride.until ? (s.ride.until - s.t) * BUBBLE_UP + 0.7 : 0);
    const c = s.clouds.filter((q) => q.kind !== 'rain' && q.alt < end).sort((p, q) => q.alt - p.alt)[0];
    setAim(s, c ? cloudX(c, s.t + 0.4) : b.x);
    return;
  }
  // a bubble just above? straight for it
  const peak = b.alt + Math.max(0, b.vy) ** 2 / (2 * GRAV) - 0.1;
  const bub = s.bubbles.find((o) => s.t >= o.gone && shown(s, o) && o.alt - 1 < peak && o.alt - b.alt < 2.9 && o.alt - b.alt > (b.vy > 0 ? -0.2 : 0.4) && Math.abs(dxWrap(b.x, o.x)) < 3);
  if (bub && (b.vy > 0 || b.alt < bub.alt)) { setAim(s, wrapX(bub.x + bot.err * 0.4)); return; }
  let goal = null;
  const options = [...s.clouds.filter((c) => c.kind !== 'rain' && s.t >= c.gone && shown(s, c)), ...(s.top.alt <= peak ? [{ top: true, alt: s.top.alt }] : [])];
  for (const c of options) {
    if (c.alt > peak - 0.05 || c.alt < b.alt - 6 / (L.grav ?? 1)) continue;
    let t = timeTo(c.alt);
    if (t != null && c.kind === 'lift') t = timeTo(cloudAlt(c, s.t + t));
    if (t == null || (c.kind === 'turn' && !solid(c, s.t + t))) continue;
    if (c.top) { goal = { x: b.x, alt: c.alt, top: true }; break; }
    const cx = cloudX(c, s.t + t);
    const wind = L.wind ? L.wind * Math.sin((s.t + t / 2) * 0.4) : 0;
    const need = Math.abs(dxWrap(b.x, cx)) - cloudW(c) / 2 + 0.2;
    if (need > (RUN * 0.92 + Math.sign(dxWrap(b.x, cx)) * wind) * t) continue;
    if (!goal || c.alt > goal.alt) goal = { x: cx, alt: c.alt, c };
  }
  setAim(s, goal ? wrapX(goal.x + bot.err) : b.x);
}
