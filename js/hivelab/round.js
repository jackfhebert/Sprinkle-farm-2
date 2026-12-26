// Hive Herd: the rules (no DOM). The Gummy Bees have buzzed off all over
// the meadow. Hold up a big flower and the bees follow it; lead them home
// into their hive. Bees go round hedges by following the flower's trail.
// There's no losing: stars count how quickly everyone got home.
//
// Units: the meadow is 1200 × 800, y down.

export const FIELD = Object.freeze({ w: 1200, h: 800 });
export const FOLLOW = 230;        // a bee notices the flower this far away
export const NEAR = 46;           // ...and buzzes round it this close
export const BEE_SPEED = 170;
export const FLOWER_SPEED = 330;  // how fast the flower can be moved
export const HIVE_R = 52;
export const WILD = 150;          // a wild flower tempts bees this far away
export const SHY = 75;            // shy bees back off from a flower this close
export const HOME_SMELL = 110;    // a following bee this near its own hive heads straight in
export const TRAIL_EVERY = 0.08;  // the flower leaves a trail point this often (s)
export const TRAIL_KEEP = 4;      // ...and bees can follow the trail this far back (s)

export const PUFF_EVERY = 4;      // dandelions puff this often (s)
export const PUFF_R = 165;        // ...and blow bees this near away
export const RIVAL = 130;         // a butterfly draws off bees this near (unless your flower's nearer)
export const HOLE_SMELL = 150;    // a bee this near a rabbit hole pops through to a flower on the other side
export const NAP = 3;             // dozy bees nod off when left alone this long (s)
export const QUEEN_REACH = 210;   // bees join the Queen when she comes this close

/**
 * A clump of bees: [x, y, how many, colour]. A hedge: [x, y, w, h].
 * From level 16: a gate is a hedge that opens and shuts: [x, y, w, h, seconds, head start].
 * A hive can ride a snail: [x, y, colour, how far across, how far down].
 * paint: [x, y, r, colour] turns bees that colour. puffs: dandelions, [x, y].
 * holes: rabbit holes, [x1, y1, x2, y2]. rivals: butterflies going round, [x, y, rx, ry].
 * gusts: breezy strips, [x, y, w, h, wx, wy]. queen: [x, y], and the bees follow her.
 */
export const LEVELS = Object.freeze([
  { name: 'First Buzz', say: 'Hold the flower near the bees!', blurb: 'Three bees to bring home.',
    hives: [[1040, 400]], bees: [[300, 400, 3]] },
  { name: 'Busy Bees', say: 'Gather them all up!', blurb: 'Bees all over.',
    hives: [[1040, 400]], bees: [[250, 200, 2], [300, 620, 2], [620, 160, 2]] },
  { name: 'Hedge Garden', say: 'Lead them round the hedge.', blurb: 'A hedge in the way.',
    hives: [[1040, 400]], bees: [[220, 300, 3], [260, 560, 3]], hedges: [[620, 120, 40, 560]] },
  { name: 'Wild Flowers', say: 'Wild flowers tempt the bees away!', blurb: 'Tempting wild flowers.',
    hives: [[1040, 620]], bees: [[220, 200, 3], [520, 640, 3], [760, 160, 2]], wild: [[520, 400], [860, 380]] },
  { name: 'Windy Meadow', say: 'The wind blows the bees!', blurb: 'A windy day.',
    hives: [[1040, 200]], bees: [[250, 250, 3], [380, 620, 4]], wind: [0, 40] },
  { name: 'Two Hives', say: 'Pink bees to the pink hive, blue to blue!', blurb: 'Two colours, two hives.',
    hives: [[1040, 180, 'pink'], [1040, 620, 'blue']], bees: [[260, 260, 3, 'pink'], [260, 560, 3, 'blue'], [600, 400, 2, 'pink']] },
  { name: 'Sleepy Bees', say: 'Sleepy bees! Get close to wake them.', blurb: 'Wake the sleepy bees.',
    hives: [[1040, 400]], bees: [[220, 180, 3], [220, 620, 3], [600, 400, 2]], sleepy: true },
  { name: 'Hedge Maze', say: 'A hedge maze! Find the way.', blurb: 'Round and round.',
    hives: [[1060, 680]], bees: [[180, 160, 4], [180, 620, 3]],
    hedges: [[340, 0, 40, 560], [640, 240, 40, 560], [900, 0, 40, 560]] },
  { name: 'Shy Bees', say: 'Shy bees! Don\'t get too close.', blurb: 'Gentle with shy bees.',
    hives: [[1040, 400]], bees: [[260, 220, 4], [300, 600, 4]], shy: true },
  { name: 'Honey Puddles', say: 'Honey puddles are sticky!', blurb: 'Sticky honey.',
    hives: [[1060, 400]], bees: [[200, 200, 3], [200, 600, 3], [560, 400, 2]], honey: [[520, 200, 90], [780, 520, 100], [760, 180, 70]] },
  { name: 'Night Meadow', say: 'At night bees only see the flower close up.', blurb: 'Glowing at night.',
    hives: [[1040, 400]], bees: [[200, 160, 3], [220, 640, 3], [620, 420, 3]], night: true },
  { name: 'Big Swarm', say: 'A huge swarm!', blurb: 'So many bees.',
    hives: [[1060, 400]], bees: [[200, 160, 5], [200, 640, 5], [560, 240, 4], [560, 600, 4]] },
  { name: 'Three Hives', say: 'Three colours, three hives!', blurb: 'Pink, blue and lemon.',
    hives: [[1060, 140, 'pink'], [1060, 400, 'lemon'], [1060, 660, 'blue']],
    bees: [[220, 200, 3, 'blue'], [220, 600, 3, 'pink'], [560, 400, 3, 'lemon']] },
  { name: 'Windy Maze', say: 'Wind in the maze!', blurb: 'A breezy maze.',
    hives: [[1060, 120]], bees: [[180, 640, 4], [480, 160, 3]],
    hedges: [[340, 240, 40, 560], [700, 0, 40, 520]], wind: [30, 0] },
  { name: 'The Great Buzz', say: 'The biggest buzz of all!', blurb: 'Everything at once.',
    hives: [[1060, 160, 'pink'], [1060, 640, 'blue']],
    bees: [[180, 160, 4, 'pink'], [180, 640, 4, 'blue'], [520, 400, 4, 'pink'], [760, 400, 3, 'blue']],
    hedges: [[360, 260, 40, 280], [880, 300, 40, 200]], wild: [[620, 140], [620, 660]], honey: [[300, 420, 60]], sleepy: true },
  // Stranger meadows.
  { name: 'Swinging Gates', say: 'Gates! Wait for them to open.', blurb: 'Open, shut, open, shut.',
    hives: [[1060, 400]], bees: [[180, 200, 4], [180, 600, 4]],
    hedges: [[460, 0, 40, 310], [460, 490, 40, 310], [800, 0, 40, 180], [800, 360, 40, 440]], gates: [[460, 310, 40, 180, 5, 0], [800, 180, 40, 180, 5, 2.5]] },
  { name: 'Paint Puddles', say: 'No pink hive! Dip them in blue paint.', blurb: 'Splish! Now they\'re blue.',
    hives: [[1060, 400, 'blue']], bees: [[200, 180, 4, 'pink'], [200, 620, 4, 'pink'], [620, 640, 2, 'blue']], paint: [[620, 300, 85, 'blue']] },
  { name: 'Dandelion Puffs', say: 'Dandelions! Go by just after they puff.', blurb: 'Huff and puff!',
    hives: [[1060, 400]], bees: [[180, 200, 4], [180, 600, 4], [560, 400, 2]], puffs: [[440, 300], [760, 480], [800, 200]] },
  { name: 'The Snail Hive', say: 'The hive is on a snail! Catch it up.', blurb: 'A hive on the move.',
    hives: [[900, 400, 'pink', 0, 280]], bees: [[180, 200, 4], [180, 600, 4], [540, 400, 3]] },
  { name: 'Rabbit Holes', say: 'Into the hole, then call from the far end!', blurb: 'Down one, up another.',
    hives: [[1060, 200]], bees: [[180, 180, 4], [200, 600, 4]],
    hedges: [[600, 0, 40, 800]], holes: [[480, 400, 780, 600]] },
  { name: 'Follow the Queen', say: 'The bees follow their Queen. Lead her!', blurb: 'One Queen, lots of bees.',
    hives: [[1060, 400]], queen: [160, 400], bees: [[420, 160, 4], [460, 660, 4], [780, 180, 3]] },
  { name: 'Butterfly Trouble', say: 'Butterflies steal bees! Stay close to yours.', blurb: 'Pretty, but sneaky.',
    hives: [[1060, 400]], bees: [[180, 180, 4], [180, 620, 4], [600, 660, 2]], rivals: [[620, 300, 170, 170], [860, 520, 120, 150]] },
  { name: 'Breezy Lanes', say: 'Windy strips! They blow the bees along.', blurb: 'Whoosh, up and down.',
    hives: [[1080, 400]], bees: [[160, 200, 4], [160, 600, 4]], gusts: [[340, 0, 130, 800, 0, 95], [600, 0, 130, 800, 0, -95], [850, 0, 130, 800, 0, 95]] },
  { name: 'Nap Time', say: 'Dozy bees nod off when you leave them!', blurb: 'So very sleepy.',
    hives: [[1040, 620]], bees: [[180, 160, 3], [240, 640, 3], [620, 180, 3], [640, 560, 2]], sleepy: true, dozy: true },
  { name: 'Two Snails', say: 'Two hives, two snails, two colours!', blurb: 'Slowly does it.',
    hives: [[960, 200, 'pink', 130, 90], [960, 600, 'blue', -130, 90]], bees: [[180, 600, 4, 'pink'], [180, 200, 4, 'blue'], [560, 400, 3, 'pink']] },
  { name: 'The Paint Shop', say: 'Orange bees, but no orange hive. Pick a paint!', blurb: 'Pink or blue? You pick.',
    hives: [[1060, 180, 'pink'], [1060, 620, 'blue']], bees: [[160, 200, 4, 'lemon'], [160, 600, 4, 'lemon'], [440, 400, 3, 'lemon']],
    paint: [[640, 620, 75, 'pink'], [640, 180, 75, 'blue']], hedges: [[820, 280, 40, 240]] },
  { name: 'Night Gates', say: 'Gates in the dark! Stay close.', blurb: 'Dark, and full of gates.',
    hives: [[1060, 640]], bees: [[180, 180, 4], [180, 620, 4]], night: true,
    hedges: [[480, 0, 40, 200], [480, 380, 40, 420], [820, 0, 40, 420], [820, 600, 40, 200]], gates: [[480, 200, 40, 180, 5, 1], [820, 420, 40, 180, 5, 3.5]] },
  { name: 'Puffy Maze', say: 'A maze full of dandelions!', blurb: 'Lost in the fluff.',
    hives: [[1060, 140]], bees: [[160, 160, 4], [480, 640, 4]],
    hedges: [[320, 0, 40, 520], [640, 280, 40, 520], [900, 0, 40, 480]], puffs: [[200, 660], [520, 180], [780, 640]] },
  { name: 'The Queen\'s Journey', say: 'Take the Queen through the gate!', blurb: 'Make way for the Queen!',
    hives: [[1060, 160]], queen: [150, 640], bees: [[180, 180, 4], [460, 400, 4], [820, 660, 4]],
    hedges: [[620, 0, 40, 300], [620, 480, 40, 320]], gates: [[620, 300, 40, 180, 5, 0]], honey: [[340, 420, 70], [860, 360, 80]] },
  { name: 'The Grand Buzz', say: 'Snails, paint, puffs, gates: everybody home!', blurb: 'The buzziest of all!',
    hives: [[1040, 200, 'pink', 0, 90], [1040, 600, 'blue', 0, -90]],
    bees: [[160, 160, 4, 'pink'], [160, 640, 4, 'blue'], [430, 640, 4, 'lemon'], [700, 160, 3, 'blue']],
    hedges: [[560, 0, 40, 60], [560, 250, 40, 300], [560, 740, 40, 60]], gates: [[560, 60, 40, 190, 5, 0], [560, 550, 40, 190, 5, 2.5]], paint: [[330, 400, 70, 'pink']], puffs: [[780, 400]], rivals: [[880, 400, 90, 260]] },
]);

/** Seconds a good herder takes on each level (from the robot, with a little slack). */
export const PAR = Object.freeze([12, 30, 15, 28, 25, 30, 33, 41, 23, 36, 33, 34, 33, 33, 44,
  32, 31, 31, 26, 32, 20, 42, 26, 40, 31, 38, 31, 37, 29, 50]);

/** Stars for the time it took. */
export const starsFor = (secs, par) => (secs <= par ? 3 : secs <= par * 1.7 ? 2 : 1);

// ---- Hedges ------------------------------------------------------------------------------------------

/** Does the segment a→b cross a hedge (grown by pad)? */
export function blocked(hedges, ax, ay, bx, by, pad = 0) {
  for (const [x, y, w, h] of hedges) {
    const x0 = x - pad, y0 = y - pad, x1 = x + w + pad, y1 = y + h + pad;
    // Slab test.
    let t0 = 0, t1 = 1;
    const dx = bx - ax, dy = by - ay;
    let ok = true;
    for (const [p, d, lo, hi] of [[ax, dx, x0, x1], [ay, dy, y0, y1]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { ok = false; break; } continue; }
      let ta = (lo - p) / d, tb = (hi - p) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t0 > t1) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

function pushOut(hedges, p, r) {
  for (const [x, y, w, h] of hedges) {
    const cx = Math.max(x, Math.min(x + w, p.x)), cy = Math.max(y, Math.min(y + h, p.y));
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
    if (d >= r) continue;
    if (d > 0.01) { p.x = cx + (dx / d) * r; p.y = cy + (dy / d) * r; } else {
      // Inside: out the nearest side.
      const opts = [[p.x - x, -1, 0], [x + w - p.x, 1, 0], [p.y - y, 0, -1], [y + h - p.y, 0, 1]];
      const [, sx, sy] = opts.reduce((a, b) => (b[0] < a[0] ? b : a));
      if (sx) p.x = sx < 0 ? x - r : x + w + r; else p.y = sy < 0 ? y - r : y + h + r;
    }
  }
}

// ---- A round -----------------------------------------------------------------------------------------

export function newRound(index = 0, seed = 1) {
  const level = LEVELS[index];
  let x = (seed * 9301 + 49297) % 233280;
  const rand = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  const bees = [];
  for (const [bx, by, n, colour] of level.bees) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(), d = 18 + rand() * 30;
      bees.push({ id: bees.length, x: bx + Math.cos(a) * d, y: by + Math.sin(a) * d, vx: 0, vy: 0, home: { x: bx, y: by }, colour: colour ?? 'pink', awake: !level.sleepy, follow: 0, inHive: false, phase: rand() * 6 });
    }
  }
  if (level.queen) { const [x0, y0] = level.queen; bees.unshift({ id: bees.length, x: x0, y: y0, vx: 0, vy: 0, home: { x: x0, y: y0 }, colour: 'pink', awake: true, follow: 0, inHive: false, phase: 0, queen: true }); }
  return {
    index, level, seed,
    flower: { x: 600, y: 400, tx: 600, ty: 400 },
    held: false,
    bees,
    hives: level.hives.map(([hx, hy, colour, dx = 0, dy = 0], i) => ({ id: i, x: hx, y: hy, x0: hx, y0: hy, dx, dy, colour: colour ?? 'pink', count: 0 })),
    hedges: [...(level.hedges ?? []), ...(level.gates ?? []).filter((g) => !gateOpen(g, 0))],
    rivals: (level.rivals ?? []).map(([x0, y0, rx, ry], i) => ({ id: i, x0, y0, rx, ry, x: x0 + rx, y: y0 })),
    wild: (level.wild ?? []).map(([wx, wy], i) => ({ id: i, x: wx, y: wy })),
    honey: (level.honey ?? []).map(([hx, hy, r]) => ({ x: hx, y: hy, r })),
    trail: [], trailT: 0,
    home: 0, total: bees.length,
    phase: 'play', stars: 0, time: 0, events: [],
    robot: null,
  };
}

/** Is a gate open at time t? (A bit more than half the time.) */
export const gateOpen = ([, , , , every, start = 0], t) => ((t + start) % every) < every * 0.56;
/** 0 to 1: how full of puff the dandelions are at time t. */
export const puffFull = (t) => (t % PUFF_EVERY) / PUFF_EVERY;

export const par = (s) => PAR[s.index] ?? 60;
export const progress = (s) => (s.total ? s.home / s.total : 1);
export const follows = (s) => (s.level.night ? FOLLOW * 0.62 : FOLLOW);

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Move the flower toward a point on the meadow (it follows at its own speed). */
export function aim(s, x, y) {
  s.flower.tx = Math.max(20, Math.min(FIELD.w - 20, x));
  s.flower.ty = Math.max(20, Math.min(FIELD.h - 20, y));
}

export function step(s, dt) {
  if (s.phase !== 'play') return;
  s.time += dt;
  let left = dt;
  while (left > 1e-6) {
    const h = Math.min(1 / 60, left);
    left -= h;
    tick(s, h);
    if (s.phase !== 'play') return;
  }
}

function tick(s, h) {
  const f = s.flower, L = s.level;
  // Things that move by themselves: gates, snails with hives on, butterflies.
  if (L.gates) s.hedges = [...(L.hedges ?? []), ...L.gates.filter((g) => !gateOpen(g, s.time))];
  for (const hv of s.hives) if (hv.dx || hv.dy) { const k = Math.sin(s.time * 0.32 + hv.id * 1.5); hv.x = hv.x0 + hv.dx * k; hv.y = hv.y0 + hv.dy * k; }
  for (const w of s.rivals) { const a = s.time * 0.55 + w.id * 2; w.x = w.x0 + Math.cos(a) * w.rx; w.y = w.y0 + Math.sin(a) * w.ry; }
  if (L.puffs && Math.floor(s.time / PUFF_EVERY) > Math.floor((s.time - h) / PUFF_EVERY)) {
    for (const [x, y] of L.puffs) {
      s.events.push({ type: 'puff', x, y });
      for (const b of s.bees) {
        const px = b.x - x, py = b.y - y, d = Math.hypot(px, py) || 1;
        if (!b.inHive && d < PUFF_R) { b.vx += (px / d) * 780; b.vy += (py / d) * 780; }
      }
    }
  }
  const queen = L.queen ? s.bees.find((b) => b.queen) : null;
  // The flower moves toward where it's aimed.
  const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy);
  const mv = Math.min(d, FLOWER_SPEED * h);
  if (d > 0.01) { f.x += (dx / d) * mv; f.y += (dy / d) * mv; }
  // Its trail (for bees round a corner).
  s.trailT += h;
  if (s.trailT >= TRAIL_EVERY) {
    s.trailT = 0;
    s.trail.push({ x: f.x, y: f.y, t: s.time });
    while (s.trail.length && s.time - s.trail[0].t > TRAIL_KEEP) s.trail.shift();
  }
  const reach = follows(s);
  const flower = f, held = reach;
  for (const b of s.bees) {
    if (b.inHive) continue;
    // The Queen's bees follow her, not the flower (till she's home).
    const hers = queen && !b.queen && !queen.inHive;
    const f = hers ? queen : flower, reach = hers ? QUEEN_REACH : held;
    const fd = Math.hypot(f.x - b.x, f.y - b.y);
    const sees = !blocked(s.hedges, b.x, b.y, f.x, f.y);
    if (hers && fd < reach && sees && !b.met) { b.met = true; s.events.push({ type: 'join', id: b.id, x: b.x, y: b.y }); }
    const rival = s.rivals.find((w) => { const d = Math.hypot(w.x - b.x, w.y - b.y); return d < RIVAL && d < fd - 15; });
    // Which way through a rabbit hole, if the flower's by the far end?
    let hole = null;
    if (b.follow > 0 && !sees) for (const [x1, y1, x2, y2] of L.holes ?? []) for (const [ax, ay, bx, by] of [[x1, y1, x2, y2], [x2, y2, x1, y1]]) {
      if (Math.hypot(ax - b.x, ay - b.y) < HOLE_SMELL && Math.hypot(bx - f.x, by - f.y) < 220) hole = { ax, ay, bx, by };
    }
    let gx = 0, gy = 0, speed = BEE_SPEED * (L.sleepy && !b.awake ? 0 : b.queen ? 0.85 : 1);
    // Sleepy bees wake up when the flower comes close.
    if (!b.awake && fd < 90 && sees) { b.awake = true; s.events.push({ type: 'wake', id: b.id, x: b.x, y: b.y }); }
    const own = s.hives.find((hv) => hv.colour === b.colour && Math.hypot(hv.x - b.x, hv.y - b.y) < HOME_SMELL);
    if (b.awake && b.follow > 0 && own) {
      // Nearly home: it smells the honey and heads in.
      gx = own.x - b.x; gy = own.y - b.y;
    } else if (queen?.inHive && b.met) {
      // The Queen's home: everyone she met comes too.
      const hv = s.hives.find((o) => o.colour === b.colour) ?? s.hives[0];
      const way = blocked(s.hedges, b.x, b.y, hv.x, hv.y, 4) ? pathAround(s.hedges, b, hv)[0] : hv;
      gx = way.x - b.x; gy = way.y - b.y;
    } else if (b.awake && rival) {
      gx = rival.x - b.x; gy = rival.y - b.y; b.follow = 0; speed *= 0.8;
      if (!b.lured) { b.lured = true; s.events.push({ type: 'lured', id: b.id, x: b.x, y: b.y }); }
    } else if (hole) {
      gx = hole.ax - b.x; gy = hole.ay - b.y; b.follow = Math.max(b.follow, 1);
      if (Math.hypot(gx, gy) < 24) { b.x = hole.bx; b.y = hole.by; b.vx = b.vy = 0; s.events.push({ type: 'hole', id: b.id, x: b.x, y: b.y }); continue; }
    } else if (b.awake && fd < reach && sees) {
      b.lured = false;
      b.follow = 2.5;
      if (L.shy && fd < SHY) { gx = b.x - f.x; gy = b.y - f.y; speed *= 0.8; } // too close: back off
      else if (fd > NEAR) { gx = f.x - b.x; gy = f.y - b.y; }
      else { gx = -(f.y - b.y); gy = f.x - b.x; speed *= 0.35; } // buzz round it
    } else if (b.awake && b.follow > 0) {
      // Lost sight of it: follow the trail (the newest bit it can see).
      b.follow -= h;
      let to = null;
      for (let i = s.trail.length - 1; i >= 0; i--) {
        const p = s.trail[i];
        if (!blocked(s.hedges, b.x, b.y, p.x, p.y, 4)) { to = p; break; }
      }
      if (to) { gx = to.x - b.x; gy = to.y - b.y; b.follow = Math.max(b.follow, 0.5); }
    } else {
      // Left alone: drift to a wild flower nearby, or bumble about home.
      const w = s.wild.find((o) => Math.hypot(o.x - b.x, o.y - b.y) < WILD);
      const p = w ?? b.home;
      const t = s.time * 1.3 + b.phase;
      gx = p.x + Math.cos(t) * 34 - b.x;
      gy = p.y + Math.sin(t * 1.3) * 26 - b.y;
      speed *= Math.min(1, Math.hypot(gx, gy) / 60) * 0.55;
    }
    // Dozy bees nod off again when nobody's looking after them.
    b.alone = b.follow > 0 ? 0 : (b.alone ?? 0) + h;
    if (L.dozy && b.awake && b.alone > NAP) { b.awake = false; b.home = { x: b.x, y: b.y }; s.events.push({ type: 'nap', id: b.id, x: b.x, y: b.y }); }
    for (const [x, y, r, colour] of L.paint ?? []) if (b.colour !== colour && Math.hypot(x - b.x, y - b.y) < r) { b.colour = colour; s.events.push({ type: 'paint', id: b.id, colour, x: b.x, y: b.y }); }
    const n = Math.hypot(gx, gy) || 1;
    let honey = 1;
    for (const o of s.honey) if (Math.hypot(o.x - b.x, o.y - b.y) < o.r) honey = 0.4;
    const want = speed * honey;
    b.vx += ((gx / n) * want - b.vx) * Math.min(1, 5 * h);
    b.vy += ((gy / n) * want - b.vy) * Math.min(1, 5 * h);
    // Bees keep a little room between them; the wind pushes.
    for (const o of s.bees) {
      if (o === b || o.inHive) continue;
      const ex = b.x - o.x, ey = b.y - o.y, e = Math.hypot(ex, ey);
      if (e < 20 && e > 0.01) { b.vx += (ex / e) * 300 * h; b.vy += (ey / e) * 300 * h; }
    }
    let [wx, wy] = L.wind ?? [0, 0];
    for (const [x, y, w, hh, gwx, gwy] of L.gusts ?? []) if (b.awake && b.x > x && b.x < x + w && b.y > y && b.y < y + hh) { wx += gwx; wy += gwy; }
    b.x += (b.vx + wx) * h;
    b.y += (b.vy + wy) * h;
    b.x = Math.max(12, Math.min(FIELD.w - 12, b.x));
    b.y = Math.max(12, Math.min(FIELD.h - 12, b.y));
    pushOut(s.hedges, b, 12);
    // Home!
    for (const hv of s.hives) {
      if (Math.hypot(hv.x - b.x, hv.y - b.y) > HIVE_R) continue;
      if (hv.colour !== b.colour) {
        // Not its hive: it bumbles back out.
        const ex = b.x - hv.x, ey = b.y - hv.y, e = Math.hypot(ex, ey) || 1;
        b.x = hv.x + (ex / e) * (HIVE_R + 1); b.y = hv.y + (ey / e) * (HIVE_R + 1);
        if (!b.wrongT || s.time - b.wrongT > 2) { b.wrongT = s.time; s.events.push({ type: 'wrong', id: b.id, hive: hv.id, colour: b.colour }); }
        continue;
      }
      b.inHive = true;
      hv.count++;
      s.home++;
      s.events.push({ type: 'home', id: b.id, hive: hv.id, home: s.home, x: hv.x, y: hv.y });
      break;
    }
  }
  if (s.home >= s.total) {
    s.phase = 'done';
    s.stars = starsFor(s.time, par(s));
    s.events.push({ type: 'done', stars: s.stars, time: s.time, par: par(s) });
  }
}

// ---- The robot herder ------------------------------------------------------------------------------

/** A path for the flower round the hedges (grid A*), as points. */
export function pathAround(hedges, from, to, pad = 30) {
  return findWay(hedges, from, to, pad) ?? [to];
}
/** The same, or null if there's no way round at all. */
function findWay(hedges, from, to, pad = 30) {
  if (!blocked(hedges, from.x, from.y, to.x, to.y, pad * 0.6)) return [to];
  const G = 40, cols = FIELD.w / G, rows = FIELD.h / G;
  const free = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !hedges.some(([x, y, w, h]) => (c + 0.5) * G > x - pad && (c + 0.5) * G < x + w + pad && (r + 0.5) * G > y - pad && (r + 0.5) * G < y + h + pad);
  const sc = Math.floor(from.x / G), sr = Math.floor(from.y / G), tc = Math.floor(to.x / G), tr = Math.floor(to.y / G);
  const key = (c, r) => r * cols + c;
  const g = new Map([[key(sc, sr), 0]]), back = new Map(), done = new Set();
  const open = [[0, sc, sr]];
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, c, r] = open.splice(bi, 1)[0];
    const k = key(c, r);
    if (done.has(k)) continue;
    done.add(k);
    if (c === tc && r === tr) {
      const pts = [to];
      let at = back.get(k);
      while (at !== undefined && back.has(at)) { pts.push({ x: ((at % cols) + 0.5) * G, y: (Math.floor(at / cols) + 0.5) * G }); at = back.get(at); }
      pts.reverse();
      // Skip points that can be seen past.
      const out = [];
      let cur = from;
      for (let i = 0; i < pts.length; i++) {
        const nxt = pts[i + 1];
        if (nxt && !blocked(hedges, cur.x, cur.y, nxt.x, nxt.y, pad * 0.6)) continue;
        out.push(pts[i]);
        cur = pts[i];
      }
      return out;
    }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nc = c + dc, nr = r + dr;
      if (!free(nc, nr) && !(nc === tc && nr === tr)) continue;
      if (dc && dr && (!free(c + dc, r) || !free(c, r + dr))) continue;
      const nk = key(nc, nr), ng = g.get(k) + Math.hypot(dc, dr);
      if (ng < (g.get(nk) ?? Infinity)) { g.set(nk, ng); back.set(nk, k); open.push([ng + Math.hypot(tc - nc, tr - nr), nc, nr]); }
    }
  }
  return null;
}

/**
 * The robot: fetch the nearest stray bee, then lead the bees that are
 * following (all of one colour, on hive levels) home, slowly enough that
 * they keep up.
 */
export function autoplay(s) {
  const f = s.flower;
  const out = s.bees.filter((b) => !b.inHive);
  if (!out.length) return;
  const reach = follows(s);
  const with_ = out.filter((b) => b.awake && !b.lured && Math.hypot(b.x - f.x, b.y - f.y) < reach * 0.6);
  // Which hive to lead to: the colour most of the followers are.
  let goal = null;
  if (with_.length) {
    const counts = new Map();
    for (const b of with_) counts.set(b.colour, (counts.get(b.colour) ?? 0) + 1);
    const colour = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    goal = s.hives.find((h) => h.colour === colour);
    // (no hive that colour: dip them in some paint that has one)
    if (!goal) { const p = (s.level.paint ?? []).filter(([, , , c]) => s.hives.some((h) => h.colour === c)).sort((a, b) => Math.hypot(a[0] - f.x, a[1] - f.y) - Math.hypot(b[0] - f.x, b[1] - f.y))[0]; if (p) goal = { x: p[0], y: p[1], colour }; }
  }
  // Fetch strays first if one is fairly near and of the same colour (or none following).
  const stray = out.filter((b) => !with_.includes(b)).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
  let target;
  let lead = false;
  if (!goal || (stray && Math.hypot(stray.x - f.x, stray.y - f.y) < 260 && (stray.colour === goal.colour || s.hives.length === 1))) {
    target = stray ?? out[0];
  } else {
    target = goal;
    lead = true;
  }
  // The Queen's bees: take her round to meet everyone, then home.
  const queen = out.find((b) => b.queen);
  if (queen) {
    const near = Math.hypot(queen.x - f.x, queen.y - f.y) < reach * 0.6, unmet = out.filter((b) => !b.queen && !b.met).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
    with_.length = 0; if (near) with_.push(queen);
    lead = near; target = !near ? queen : unmet ?? s.hives[0];
  }
  // Rabbit holes: gather at one end, then show them the flower at the other.
  if (lead) for (const [x1, y1, x2, y2] of s.level.holes ?? []) {
    const b = with_[0];
    if (findWay(s.hedges, b, target)) continue;
    const [p, q] = findWay(s.hedges, b, { x: x1, y: y1 }) ? [{ x: x1, y: y1 }, { x: x2, y: y2 }] : [{ x: x2, y: y2 }, { x: x1, y: y1 }];
    target = p;
    if (s.robot || with_.every((o) => Math.hypot(o.x - p.x, o.y - p.y) < 100)) { s.robot = { q, until: s.time + 3 }; }
  }
  if (s.robot?.q) { if (s.time > s.robot.until) s.robot = null; else { aim(s, s.robot.q.x, s.robot.q.y); return; } }
  const path = pathAround(s.level.gates ? s.level.hedges : s.hedges, f, target);
  const p = path[0];
  // Lead slowly (the bees must keep up); sit a little inside the hive.
  const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1;
  const lag = lead ? Math.max(...with_.map((b) => Math.hypot(b.x - f.x, b.y - f.y)), 0) : 0;
  const step = lead ? (lag > reach * 0.45 ? 0 : 26) : 60;
  aim(s, f.x + (dx / d) * Math.min(d, step), f.y + (dy / d) * Math.min(d, step));
}
