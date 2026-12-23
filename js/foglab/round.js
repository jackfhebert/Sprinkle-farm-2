// Lighthouse Steer: the rules (no DOM). The Cotton Candy Fog has rolled
// over the sea. Steer a little boat with a lantern to the dock: the fog
// clears where the lantern shines, the dock's light blinks through the fog
// to show the way, and lighthouses on the way light up as you pass and
// clear the fog around them. Rock candy rocks bonk the boat back (no harm
// done); stars count how few bonks it took.
//
// Units: the sea is level.w × level.h; y goes down.

export const CELL = 40;            // fog cells
export const BOAT_R = 20;
export const SPEED = 190;          // top speed
export const TURN = 3.2;           // how fast the boat picks up speed toward where you steer
export const LIGHT_R = 200;        // the boat lantern's reach (levels can shrink it)
export const LIGHTHOUSE_NEAR = 150;
export const LIGHTHOUSE_R = 320;   // a lit lighthouse clears this much fog
export const DOCK_R = 46;
export const BONK_REST = 0.8;

export const LEVELS = Object.freeze([
  { name: 'Foggy Harbour', say: 'Follow the blinking light to the dock!', blurb: 'A short trip in the fog.', w: 1400, h: 900, rocks: 6, houses: 1 },
  { name: 'Rocky Bay', say: 'Watch out for the rock candy!', blurb: 'More rocks.', w: 1600, h: 1000, rocks: 14, houses: 1 },
  { name: 'Two Lighthouses', say: 'Light the lighthouses on the way.', blurb: 'Lighthouses help.', w: 2000, h: 1100, rocks: 16, houses: 2 },
  { name: 'Thick Fog', say: 'Thick fog! Your lantern is small.', blurb: 'A smaller lantern.', w: 1700, h: 1000, rocks: 14, houses: 2, light: 150 },
  { name: 'The Current', say: 'The sea pulls you along!', blurb: 'Currents push the boat.', w: 2000, h: 1100, rocks: 14, houses: 2, currents: 2 },
  { name: 'Whirlpools', say: 'Whirlpools spin you round!', blurb: 'Swirly whirlpools.', w: 2000, h: 1200, rocks: 14, houses: 2, whirls: 3 },
  { name: 'Drifting Marshmallows', say: 'Marshmallow icebergs float about.', blurb: 'Moving icebergs.', w: 2000, h: 1100, rocks: 10, houses: 2, bergs: 4 },
  { name: 'Night Fog', say: 'Night time! Follow the light.', blurb: 'Dark and foggy.', w: 2000, h: 1100, rocks: 16, houses: 3, night: true },
  { name: 'Rolling Fog', say: 'The fog rolls back in behind you!', blurb: 'The fog comes back.', w: 2100, h: 1200, rocks: 16, houses: 2, refog: 0.06 },
  { name: 'Long Way Round', say: 'A long, long trip.', blurb: 'A big foggy sea.', w: 2800, h: 1500, rocks: 26, houses: 3 },
  { name: 'Floating Dock', say: 'The dock floats about! Catch it.', blurb: 'The dock moves.', w: 2000, h: 1200, rocks: 12, houses: 2, dockDrift: 60 },
  { name: 'Busy Sea', say: 'Currents and icebergs!', blurb: 'Currents and icebergs.', w: 2400, h: 1300, rocks: 14, houses: 3, currents: 2, bergs: 4 },
  { name: 'Tiny Lantern', say: 'A tiny lantern in thick fog!', blurb: 'A very small lantern.', w: 2000, h: 1200, rocks: 16, houses: 4, light: 115 },
  { name: 'Night Whirls', say: 'Whirlpools in the night!', blurb: 'Night and whirlpools.', w: 2400, h: 1300, rocks: 16, houses: 3, whirls: 4, night: true, refog: 0.04 },
  { name: 'The Great Fog', say: 'The biggest fog of all!', blurb: 'Everything at once.', w: 3000, h: 1600, rocks: 26, houses: 4, currents: 2, whirls: 2, bergs: 4, refog: 0.04 },
]);

/** Stars for bonks: none 3, a couple 2, more 1. */
export const starsFor = (bonks) => (bonks === 0 ? 3 : bonks <= 2 ? 2 : 1);

// ---- A level's sea (the same every time, so it can be learnt) -----------------------------------

function seeded(seed) {
  let x = seed % 2147483647;
  if (x <= 0) x += 2147483646;
  return () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646;
}

/** Is (x, y) clear of rocks (by at least pad)? */
function clearOf(rocks, x, y, pad) {
  return rocks.every((r) => Math.hypot(r.x - x, r.y - y) > r.r + pad);
}

/** The route the robot sails: grid A* around the rocks (null if none). */
export function route(sea, from, to, pad = BOAT_R + 14) {
  const C = 30;
  const cols = Math.ceil(sea.w / C), rows = Math.ceil(sea.h / C);
  const ok = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && clearOf(sea.rocks, (c + 0.5) * C, (r + 0.5) * C, pad)
    && (c + 0.5) * C > pad && (r + 0.5) * C > pad && (c + 0.5) * C < sea.w - pad && (r + 0.5) * C < sea.h - pad;
  const sc = Math.floor(from.x / C), sr = Math.floor(from.y / C);
  const tc = Math.floor(to.x / C), tr = Math.floor(to.y / C);
  const key = (c, r) => r * cols + c;
  const g = new Map([[key(sc, sr), 0]]);
  const back = new Map();
  const open = [[Math.hypot(tc - sc, tr - sr), sc, sr]];
  const done = new Set();
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, c, r] = open.splice(bi, 1)[0];
    const k = key(c, r);
    if (done.has(k)) continue;
    done.add(k);
    if (Math.abs(c - tc) <= 1 && Math.abs(r - tr) <= 1) {
      const path = [{ x: to.x, y: to.y }];
      let at = k;
      while (back.has(at)) { path.push({ x: ((at % cols) + 0.5) * C, y: (Math.floor(at / cols) + 0.5) * C }); at = back.get(at); }
      return path.reverse();
    }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nc = c + dc, nr = r + dr;
      if (!ok(nc, nr) && !(nc === tc && nr === tr)) continue;
      if (dc && dr && (!ok(c + dc, r) || !ok(c, r + dr))) continue;
      const nk = key(nc, nr);
      const ng = g.get(k) + Math.hypot(dc, dr);
      if (ng < (g.get(nk) ?? Infinity)) {
        g.set(nk, ng);
        back.set(nk, k);
        open.push([ng + Math.hypot(tc - nc, tr - nr), nc, nr]);
      }
    }
  }
  return null;
}

const seas = new Map();
/** The level's sea: start, dock, rocks, lighthouses, currents, whirlpools, icebergs. */
export function sea(index) {
  if (seas.has(index)) return seas.get(index);
  const L = LEVELS[index];
  for (let tryN = 0; tryN < 60; tryN++) {
    const rand = seeded(index * 1009 + 77 + tryN * 31);
    const start = { x: 110, y: L.h - 110 };
    const dock = { x: L.w - 120, y: 120 + rand() * (L.h * 0.3) };
    const rocks = [];
    for (let i = 0; rocks.length < L.rocks && i < 2000; i++) {
      const r = 26 + rand() * 34;
      const x = 80 + rand() * (L.w - 160), y = 80 + rand() * (L.h - 160);
      if (Math.hypot(x - start.x, y - start.y) < 200 || Math.hypot(x - dock.x, y - dock.y) < 170) continue;
      if (!clearOf(rocks, x, y, r + 40)) continue;
      rocks.push({ x, y, r, id: rocks.length });
    }
    const s0 = { w: L.w, h: L.h, rocks };
    const path = route(s0, start, dock);
    if (!path) continue;
    // Lighthouses on little islands just off the way.
    const houses = [];
    for (let i = 0; i < (L.houses ?? 0); i++) {
      const p = path[Math.floor(((i + 1) / ((L.houses ?? 0) + 1)) * path.length)];
      for (let a = 0; a < 12; a++) {
        const ang = rand() * Math.PI * 2, d = 110 + rand() * 50;
        const x = p.x + Math.cos(ang) * d, y = p.y + Math.sin(ang) * d;
        if (x < 60 || y < 60 || x > L.w - 60 || y > L.h - 60 || !clearOf(rocks, x, y, 70)) continue;
        if (route({ ...s0, rocks: [...rocks, { x, y, r: 34 }] }, start, dock)) { houses.push({ x, y, r: 34, id: i, lit: false }); break; }
      }
    }
    const solid = [...rocks, ...houses.map((h) => ({ x: h.x, y: h.y, r: h.r }))];
    const final = { w: L.w, h: L.h, rocks: solid };
    if (!route(final, start, dock)) continue;
    // Currents: wide bands that push one way; whirlpools; drifting icebergs.
    const currents = [];
    for (let i = 0; i < (L.currents ?? 0); i++) {
      const x = L.w * (0.25 + 0.45 * i / Math.max(1, (L.currents ?? 1) - 1)) - 120;
      currents.push({ x, y: 0, w: 240, h: L.h, vx: 0, vy: (i % 2 ? -1 : 1) * 70 });
    }
    const whirls = [];
    for (let i = 0; i < (L.whirls ?? 0); i++) {
      const p = path[Math.floor(((i + 1) / ((L.whirls ?? 0) + 1)) * path.length)];
      whirls.push({ x: p.x + (rand() - 0.5) * 120, y: p.y + (rand() - 0.5) * 120, r: 120, id: i });
    }
    const bergs = [];
    for (let i = 0; i < (L.bergs ?? 0); i++) {
      const p = path[Math.floor(((i + 1) / ((L.bergs ?? 0) + 1)) * path.length)];
      const across = rand() < 0.5;
      bergs.push({ cx: p.x, cy: p.y, ax: across ? 160 : 0, ay: across ? 0 : 160, r: 34, speed: 0.5 + rand() * 0.4, phase: rand() * 6, id: i });
    }
    const out = { w: L.w, h: L.h, start, dock, rocks: solid, houses, currents, whirls, bergs };
    seas.set(index, out);
    return out;
  }
  throw new Error(`no sea for level ${index}`);
}

// ---- A round ---------------------------------------------------------------------------------------

export function newRound(index = 0, seed = 1) {
  const level = LEVELS[index];
  const m = sea(index);
  const cols = Math.ceil(m.w / CELL), rows = Math.ceil(m.h / CELL);
  const s = {
    index, level, seed, sea: m,
    boat: { x: m.start.x, y: m.start.y, vx: 0, vy: 0, a: -0.6 },
    steer: null,           // where the player is steering to (world), or a direction { dx, dy }
    dock: { ...m.dock },
    houses: m.houses.map((h) => ({ ...h })),
    bergs: m.bergs.map((b) => ({ ...b, x: b.cx, y: b.cy })),
    fog: new Float32Array(cols * rows).fill(1),
    keep: new Uint8Array(cols * rows), // cleared for good (by a lighthouse)
    cols, rows,
    bonks: 0, rest: 0, phase: 'play', stars: 0, time: 0, events: [],
    startDist: Math.hypot(m.dock.x - m.start.x, m.dock.y - m.start.y),
    robot: null,
  };
  clearFog(s, s.boat.x, s.boat.y, lightR(s) + 60, false);
  return s;
}

export const lightR = (s) => s.level.light ?? LIGHT_R;
export const progress = (s) => Math.max(0, Math.min(1, 1 - (Math.hypot(s.dock.x - s.boat.x, s.dock.y - s.boat.y) - DOCK_R) / s.startDist));
/** How foggy it is at (x, y), 0..1. */
export function fogAt(s, x, y) {
  const c = Math.floor(x / CELL), r = Math.floor(y / CELL);
  if (c < 0 || r < 0 || c >= s.cols || r >= s.rows) return 1;
  return s.fog[r * s.cols + c];
}

function clearFog(s, x, y, R, forGood) {
  const c0 = Math.max(0, Math.floor((x - R) / CELL)), c1 = Math.min(s.cols - 1, Math.floor((x + R) / CELL));
  const r0 = Math.max(0, Math.floor((y - R) / CELL)), r1 = Math.min(s.rows - 1, Math.floor((y + R) / CELL));
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const d = Math.hypot((c + 0.5) * CELL - x, (r + 0.5) * CELL - y);
      if (d > R) continue;
      const i = r * s.cols + c;
      const want = Math.max(0, (d - R * 0.6) / (R * 0.4));
      s.fog[i] = Math.min(s.fog[i], want);
      if (forGood && want === 0) s.keep[i] = 1;
    }
  }
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Steer toward a point on the sea (null to let go). */
export function steerTo(s, p) { s.steer = p ? { x: p.x, y: p.y } : null; }
/** Steer a way (arrow keys): dx, dy each -1, 0 or 1. */
export function steerWay(s, dx, dy) { s.steer = dx || dy ? { dx, dy } : null; }

/** Where the floating dock is now. */
function dockAt(s) {
  const d = s.level.dockDrift;
  if (!d) return s.sea.dock;
  return { x: s.sea.dock.x - Math.abs(Math.sin(s.time * 0.25)) * d * 3, y: s.sea.dock.y + Math.sin(s.time * 0.4) * d };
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
  const b = s.boat, m = s.sea;
  s.rest = Math.max(0, s.rest - h);
  // Where the player wants to go.
  let tx = 0, ty = 0;
  if (s.steer?.dx !== undefined) { const n = Math.hypot(s.steer.dx, s.steer.dy) || 1; tx = s.steer.dx / n; ty = s.steer.dy / n; }
  else if (s.steer) {
    const dx = s.steer.x - b.x, dy = s.steer.y - b.y, d = Math.hypot(dx, dy);
    if (d > 8) { const k = Math.min(1, d / 120); tx = (dx / d) * k; ty = (dy / d) * k; }
  }
  b.vx += (tx * SPEED - b.vx) * Math.min(1, TURN * h);
  b.vy += (ty * SPEED - b.vy) * Math.min(1, TURN * h);
  // The sea moves it too.
  let px = 0, py = 0;
  for (const c of m.currents) if (b.x > c.x && b.x < c.x + c.w && b.y > c.y && b.y < c.y + c.h) { px += c.vx; py += c.vy; }
  for (const w of m.whirls) {
    const dx = b.x - w.x, dy = b.y - w.y, d = Math.hypot(dx, dy);
    if (d < w.r && d > 1) {
      const k = 1 - d / w.r;
      px += (-dy / d) * 140 * k - (dx / d) * 30 * k;
      py += (dx / d) * 140 * k - (dy / d) * 30 * k;
    }
  }
  b.x += (b.vx + px) * h;
  b.y += (b.vy + py) * h;
  if (Math.hypot(b.vx, b.vy) > 20) b.a = Math.atan2(b.vy, b.vx);
  // The edges of the sea are soft: just stop there.
  b.x = Math.max(BOAT_R, Math.min(m.w - BOAT_R, b.x));
  b.y = Math.max(BOAT_R, Math.min(m.h - BOAT_R, b.y));
  // Drifting icebergs.
  for (const g of s.bergs) {
    const ph = s.time * g.speed + g.phase;
    g.x = g.cx + Math.sin(ph) * g.ax;
    g.y = g.cy + Math.sin(ph) * g.ay;
  }
  // Rocks, lighthouse islands and icebergs bonk the boat back.
  for (const r of [...m.rocks, ...s.bergs]) {
    const dx = b.x - r.x, dy = b.y - r.y, d = Math.hypot(dx, dy), min = r.r + BOAT_R;
    if (d >= min || d < 0.01) continue;
    const nx = dx / d, ny = dy / d;
    b.x = r.x + nx * min;
    b.y = r.y + ny * min;
    const into = b.vx * nx + b.vy * ny;
    if (into < 0) { b.vx -= 1.6 * into * nx; b.vy -= 1.6 * into * ny; }
    if (!s.rest) {
      s.bonks++;
      s.rest = BONK_REST;
      s.events.push({ type: 'bonk', x: b.x - nx * BOAT_R, y: b.y - ny * BOAT_R, bonks: s.bonks });
    }
  }
  // The lantern clears the fog; lighthouses light up as you pass.
  clearFog(s, b.x, b.y, lightR(s), false);
  for (const lh of s.houses) {
    if (lh.lit || Math.hypot(lh.x - b.x, lh.y - b.y) > LIGHTHOUSE_NEAR + lh.r) continue;
    lh.lit = true;
    clearFog(s, lh.x, lh.y, LIGHTHOUSE_R, true);
    s.events.push({ type: 'lit', id: lh.id, x: lh.x, y: lh.y });
  }
  // Rolling fog creeps back where it isn't kept clear.
  if (s.level.refog) {
    const k = s.level.refog * h;
    for (let i = 0; i < s.fog.length; i++) if (!s.keep[i] && s.fog[i] < 1) s.fog[i] = Math.min(1, s.fog[i] + k);
    clearFog(s, b.x, b.y, lightR(s), false);
  }
  // The dock.
  s.dock = dockAt(s);
  if (Math.hypot(s.dock.x - b.x, s.dock.y - b.y) < DOCK_R + BOAT_R) {
    s.phase = 'done';
    s.stars = starsFor(s.bonks);
    s.events.push({ type: 'done', stars: s.stars, bonks: s.bonks, time: s.time });
  }
}

/** The robot captain: sails a route round the rocks (it knows the sea). */
export function autoplay(s) {
  const b = s.boat;
  if (!s.robot || s.robotAt === undefined || s.time - (s.robotT ?? 0) > 2) {
    s.robot = route(s.sea, b, s.dock) ?? [s.dock];
    s.robotAt = 0;
    s.robotT = s.time;
  }
  while (s.robotAt < s.robot.length - 1 && Math.hypot(s.robot[s.robotAt].x - b.x, s.robot[s.robotAt].y - b.y) < 45) s.robotAt++;
  const p = s.robot[s.robotAt];
  // Aim a little past the waypoint so the boat keeps its speed up.
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
  steerTo(s, { x: b.x + (dx / d) * 160, y: b.y + (dy / d) * 160 });
}
