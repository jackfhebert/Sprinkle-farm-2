// Lights On!: the rules of one night on the farm (no DOM, no 3D).
//
// Sneaky burglars have each grabbed a sack of candy and are hiding round the
// farmyard (behind the barn, in the haystack, by the well...). Every hiding
// spot has a lamp. Tap a spot to switch its lamp on: if a burglar is hiding
// there, the light catches him. He jumps ("Eep!"), drops the sack and
// scampers off home, and the candy is back. Tap a burglar while he's
// tiptoeing between spots to catch him with the farmer's torch too.
//
// Burglars give themselves away: the spot wobbles, a hat peeks over the top,
// a giggle, a crunch (a snacker eating the candy), and while they tiptoe
// about, their sacks leak a trail of sprinkles. Light a lamp next to a
// burglar's spot and he hears the click and tiptoes off somewhere else.
// Sometimes a lamp finds a cat, an owl or a frog instead. Nobody gets hurt,
// and nothing is lost: at dawn any burglar still hiding runs off, and the
// farm pays for the sacks you got back.
//
// Level 2 (the big farm, once a night ends with every sack back): a farm
// eight times as wide with 23 spots and banks of thick fog. The view strolls along the path in
// front by itself (walkerX), so only part of the farm is in sight at a time,
// and burglars creep in from the fields at the back.
//
// World units: the farmyard is a flat 3D ground, x left to right
// (-YARD_W..YARD_W) and z back to front (-YARD_D..YARD_D, the camera looks
// from +z). State is mutated in place by step()/tap*() for a 60 fps loop;
// the 3D view reads it. Randomness comes from an injected rng.

export const YARD_W = 12;
export const YARD_D = 6;
export const ROUND_SECS = 90;
export const INTRO_SECS = 2.2;
export const LIGHT_SECS = 2.6;     // a lamp stays on this long
export const LAMP_COOL = 0.9;      // then needs this long before it can click on again
export const CAUGHT_SECS = 1.7;    // frozen in the light, sack dropped
export const HEAR_DIST = 4.6;      // a lamp this close makes a hiding burglar move
export const TORCH_DIST = 2.8;     // a lit lamp also catches a burglar walking this close to it
/** The guide: on a first night, an arrow shows where the first burglar hid after this long... */
export const GUIDE_FIRST = 4;
/** ...and on any night, if nobody has been caught for this long. */
export const GUIDE_STUCK = 15;
export const TRAIL_EVERY = 0.22;   // seconds between sprinkles dropped
export const TRAIL_LIFE = 11;      // seconds a sprinkle stays on the ground
export const TRAIL_LIFE_RAIN = 5;  // (the rain washes them away sooner)
export const SACKS = 4;            // burglars (one sack each) in a night
export const FIRST_SACKS = 3;      // a farm's first night has fewer
/** A burglar won't step into a lit lamp's pool of light this big... */
export const LIT_R = 2.6;
/** ...or this close to the spot it's lighting; and he gives up waiting after this long. */
const LIT_HIDE_R = 1.6;
const LIT_GIVE_UP = 2.2;
const SPAWN_GAP = [3, 6];          // seconds before the next burglar comes in

/**
 * The hiding spots, each with its lamp. x, z: where it stands; hide: where a
 * burglar crouches (behind it, from the camera); peek: how high his hat pops
 * up over it (0: he leans out round the side instead); out: where he leaps to,
 * into the lamplight, when he's caught (via: round this corner first).
 */
export const SPOTS = Object.freeze([
  { kind: 'barn', x: -7.2, z: -2.6, hide: [-7.2, -4.9], peek: 0, out: [-4.4, -0.4], via: [-4.4, -4.9] },
  { kind: 'haystack', x: -2.6, z: -2.2, hide: [-2.6, -3.5], peek: 1.5, out: [-4.0, -0.3] },
  { kind: 'shed', x: 3.2, z: -3.0, hide: [3.2, -4.4], peek: 2.2, out: [3.2, -1.2] },
  { kind: 'cart', x: 7.6, z: -1.0, hide: [7.6, -2.1], peek: 1.3, out: [7.6, 0.7] },
  { kind: 'bush', x: -6.8, z: 2.6, hide: [-6.8, 1.5], peek: 1.3, out: [-6.8, 4.3] },
  { kind: 'well', x: -1.4, z: 1.4, hide: [-1.4, 0.3], peek: 1.0, out: [-1.4, 3.1] },
  { kind: 'crates', x: 3.6, z: 2.2, hide: [3.6, 1.2], peek: 1.5, out: [3.6, 3.9] },
  { kind: 'tractor', x: 8.4, z: 3.0, hide: [8.4, 2.0], peek: 1.4, out: [8.4, 4.6] },
].map((s, i) => Object.freeze({ ...s, i })));

// Where a burglar hides, peeks and leaps out, relative to each kind of spot
// (the same as the little yard's).
const KIND = {
  barn: { hide: [0, -2.3], peek: 0, out: [2.8, 2.2], via: [2.8, -2.3] },
  haystack: { hide: [0, -1.3], peek: 1.5, out: [-1.4, 1.9] },
  shed: { hide: [0, -1.4], peek: 2.2, out: [0, 1.8] },
  cart: { hide: [0, -1.1], peek: 1.3, out: [0, 1.7] },
  bush: { hide: [0, -1.1], peek: 1.3, out: [0, 1.7] },
  well: { hide: [0, -1.1], peek: 1.0, out: [0, 1.7] },
  crates: { hide: [0, -1.0], peek: 1.5, out: [0, 1.7] },
  tractor: { hide: [0, -1.0], peek: 1.4, out: [0, 1.6] },
};
/**
 * A spot of a kind at (x, z), turned by ry (radians round the up axis) so
 * that its front (local +z) faces where we look from: hide, out and via
 * turn with it.
 */
const at = (kind, x, z, ry = 0) => {
  const k = KIND[kind];
  const c = Math.cos(ry), sn = Math.sin(ry);
  const turn = ([lx, lz]) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  const o = { kind, x, z, ry, hide: turn(k.hide), peek: k.peek, out: turn(k.out) };
  if (k.via) o.via = turn(k.via);
  return o;
};

// ---- The big farm (level 2): a web of paths to explore --------------------------------
//
// We walk the paths at eye height, like sneaking round a farm at night.
// Where paths meet we stop, and the farmer picks which way to go (there's
// no going wrong: every way leads round). Between the paths are fields of
// candy corn taller than the farmer, so you only see down the lanes, and a
// few open meadows. Hiding spots sit by the paths, facing them. Round it all
// is a fence, then trees. The layout is the same every night (so it can be
// learned); where we start, and where the burglars go, changes.

/** The big farm's fence. */
export const BIG_BOUNDS = Object.freeze({ x0: -60, x1: 60, z0: -42, z1: 42 });
const NODE_XS = [-48, -24, 0, 24, 48];
const NODE_ZS = [-30, -10, 10, 30];
const COLS = NODE_XS.length;
/** Where paths meet (and bend at the corners): [x, z], a little uneven. */
export const NODES = Object.freeze(NODE_ZS.flatMap((z, r) => NODE_XS.map((x, c) => {
  const i = r * COLS + c;
  return Object.freeze([x + (((i * 7) % 5) - 2) * 0.9, z + (((i * 3) % 5) - 2) * 0.8]);
})));
// Paths between neighbouring meeting points, along each row and down each
// column, with a few left out so it's not just a grid.
const SKIP = new Set(['h1,1', 'h2,2', 'v1,1', 'v0,3']); // (row or column, index)
const LINKS = [];
for (let r = 0; r < NODE_ZS.length; r++) for (let c = 0; c + 1 < COLS; c++) if (!SKIP.has(`h${r},${c}`)) LINKS.push([r * COLS + c, r * COLS + c + 1]);
for (let c = 0; c < COLS; c++) for (let r = 0; r + 1 < NODE_ZS.length; r++) if (!SKIP.has(`v${r},${c}`)) LINKS.push([r * COLS + c, (r + 1) * COLS + c]);
const PATH_STEP = 0.5;
/**
 * The paths: { a, b (the meeting points at each end), pts (every PATH_STEP
 * from a to b: { x, z, tx, tz }, t the way from a to b), len }. Each bends
 * gently.
 */
export const EDGES = Object.freeze(LINKS.map(([a, b], e) => {
  const [ax, az] = NODES[a], [bx, bz] = NODES[b];
  const len0 = Math.hypot(bx - ax, bz - az);
  const bend = (((e * 5) % 7) - 3) * 0.9;
  const cx = (ax + bx) / 2 - ((bz - az) / len0) * bend, cz = (az + bz) / 2 + ((bx - ax) / len0) * bend;
  const fine = [];
  for (let k = 0; k <= 200; k++) {
    const t = k / 200, u = 1 - t;
    fine.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * az + 2 * u * t * cz + t * t * bz]);
  }
  const pts = [];
  let acc = 0, next = 0;
  for (let i = 1; i < fine.length; i++) {
    const [px, pz] = fine[i - 1], [qx, qz] = fine[i];
    const seg = Math.hypot(qx - px, qz - pz);
    while (next <= acc + seg + 1e-9) {
      const u = (next - acc) / seg;
      pts.push(Object.freeze({ x: px + (qx - px) * u, z: pz + (qz - pz) * u, tx: (qx - px) / seg, tz: (qz - pz) / seg }));
      next += PATH_STEP;
    }
    acc += seg;
  }
  const last = fine[fine.length - 1];
  pts.push(Object.freeze({ x: last[0], z: last[1], tx: pts[pts.length - 1].tx, tz: pts[pts.length - 1].tz }));
  return Object.freeze({ a, b, pts: Object.freeze(pts), len: acc, i: e });
}));
/** Every path point, all together (for drawing and "how far from a path"). */
export const PATH = Object.freeze(EDGES.flatMap((e) => e.pts));
/** The paths at each meeting point. */
const AT_NODE = NODES.map((_, n) => EDGES.filter((e) => e.a === n || e.b === n).map((e) => e.i));
/** Where on path e we are, d along it from its a end: { x, z, tx, tz }. */
export function edgeAt(e, d) {
  const E = EDGES[e];
  const dd = Math.max(0, Math.min(E.len, d));
  const i = Math.min(E.pts.length - 2, Math.floor(dd / PATH_STEP));
  // (the last step up to the end is shorter than the rest)
  const f = Math.min(1, (dd - i * PATH_STEP) / (i === E.pts.length - 2 ? Math.max(1e-6, E.len - i * PATH_STEP) : PATH_STEP));
  const p = E.pts[i], q = E.pts[i + 1];
  const tx = p.tx + (q.tx - p.tx) * f, tz = p.tz + (q.tz - p.tz) * f, tl = Math.hypot(tx, tz) || 1;
  return { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, tx: tx / tl, tz: tz / tl };
}
/** How far (x, z) is from the nearest path. */
export function nearestOnPath(x, z) {
  let best = Infinity;
  for (const p of PATH) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; }
  return { dist: Math.sqrt(best) };
}
// How far apart the meeting points are, along the paths (for the guide).
const NODE_DIST = (() => {
  const n = NODES.length, D = NODES.map((_, i) => NODES.map((__, j) => (i === j ? 0 : Infinity)));
  for (const e of EDGES) { D[e.a][e.b] = Math.min(D[e.a][e.b], e.len); D[e.b][e.a] = D[e.a][e.b]; }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j];
  return D;
})();

/**
 * The fields between the paths: each block, and whether it's tall candy
 * corn (you can't see through) or an open meadow (sheep graze there).
 */
const MEADOWS = new Set(['1,1', '0,3', '2,0']);
export const FIELDS = Object.freeze(NODE_ZS.slice(1).flatMap((z1, r) => NODE_XS.slice(1).map((x1, c) => Object.freeze({
  x0: NODE_XS[c], x1, z0: NODE_ZS[r], z1, tall: !MEADOWS.has(`${r},${c}`),
}))));
/** Is (x, z) in a field of tall corn (and well off the paths)? */
export function inTallCorn(x, z, margin = 3.2) {
  return FIELDS.some((f) => f.tall && x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) && nearestOnPath(x, z).dist > margin;
}

// One hiding spot by each path, half way along, taking turns which side.
const KINDS_BIG = ['barn', 'bush', 'shed', 'well', 'haystack', 'crates', 'tractor', 'cart', 'bush', 'haystack'];
const BIG_SET_BACK = 4.8;
export const BIG_SPOTS = Object.freeze(EDGES.map((E, i) => {
  const ed = E.len * (0.42 + ((i * 3) % 5) * 0.04);
  const p = edgeAt(i, ed);
  const side = i % 2 ? 1 : -1;
  const nx = p.tz * side, nz = -p.tx * side; // across the path, to this side
  const kind = KINDS_BIG[i % KINDS_BIG.length];
  const back = BIG_SET_BACK + (kind === 'barn' ? 1.2 : 0);
  const spot = at(kind, p.x + nx * back, p.z + nz * back, Math.atan2(-nx, -nz)); // facing the path
  return Object.freeze({ ...spot, edge: i, ed, i });
}));

/**
 * Banks of thick fog on the big farm, that the walk goes in and out of:
 * [x, z, radius]. Everywhere else is a little misty.
 */
export const FOG_BANKS = Object.freeze([[-36, -30, 13], [0, 0, 11], [36, -10, 12], [24, 22, 12]].map(Object.freeze));
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * The weather, different from night to night on the big farm:
 * - clear: moonlight and stars, a little mist, thin fog in the banks.
 * - fog: thick fog everywhere (you only see, and reach, what's close).
 * - rain: rainy and windy: gusts blow the corn about, thunder rumbles
 *   softly far away, and the rain
 *   washes the burglars' sprinkle trails away sooner.
 * The little yard is always a calm night.
 */
export const WEATHER = Object.freeze(['clear', 'fog', 'rain']);
/** How the night starts ("A foggy night!"). */
export const WEATHER_SAY = Object.freeze({ clear: 'A clear, moonlit night!', fog: 'A foggy night! Stay close to see.', rain: 'A rainy, windy night!' });
/** Mist everywhere, and how thick the banks get, in each weather. */
const WEATHER_FOG = { clear: [0.15, 0.7], fog: [0.75, 1], rain: [0.3, 0.55] };
export function pickWeather(rng = Math.random) {
  const r = rng();
  return r < 0.4 ? 'clear' : r < 0.7 ? 'fog' : 'rain';
}
/** How thick the fog is at (x, z) on a level, in a weather: 0 (clear) to 1 (thick). */
export function fogAt(level, x, z = 0, weather = 'clear') {
  if (!LEVELS[level]?.fog) return 0;
  const [base, peak] = WEATHER_FOG[weather] ?? WEATHER_FOG.clear;
  let k = base;
  for (const [cx, cz, r] of FOG_BANKS) k = Math.max(k, peak * (1 - smooth(0.35, 1, Math.hypot(x - cx, z - cz) / r)));
  return k;
}
/** Seconds between gusts of wind on a rainy night. */
const GUST_GAP = [5, 11];
/** Seconds between soft rumbles of far-off thunder on a rainy night. */
const THUNDER_GAP = [16, 30];

/** Each level: its spots, how wide the farm is, how long the night, how many sacks. */
export const LEVELS = Object.freeze({
  1: Object.freeze({ spots: SPOTS, yardW: YARD_W, secs: ROUND_SECS, sacks: SACKS, walk: false }),
  2: Object.freeze({ spots: BIG_SPOTS, yardW: BIG_BOUNDS.x1, secs: 170, sacks: 5, walk: true, fog: true }),
});
/** The level-2 walk goes along the paths at this speed (units a second). */
export const WALK_SPEED = 2.16;
/** We stop this far before a fork (units along the path), so the farmer can
 *  still see the paths meet while picking a way. */
export const FORK_AHEAD = 6;
/** At a fork, the way to the guide's spot only glows once the farmer has
 *  waited this long without picking (a nudge, not a nag). */
export const GLOW_AFTER = 5;

/** Where we start on the big farm: somewhere new each night. */
function startWalk(rng) {
  const e = Math.floor(rng() * EDGES.length);
  return { e, fwd: rng() < 0.5, d: EDGES[e].len * (0.15 + rng() * 0.2), v: 0 };
}
/** Where the walk has got to: { x, z, tx, tz } (t: the way we're facing as we go). */
export function walkerPos(s) {
  if (!LEVELS[s.level]?.walk || !s.walk) return { x: 0, z: 0, tx: 0, tz: -1 };
  const w = s.walk, E = EDGES[w.e];
  const p = edgeAt(w.e, w.fwd ? w.d : E.len - w.d);
  return w.fwd ? p : { ...p, tx: -p.tx, tz: -p.tz };
}
/**
 * The point `dist` further on along the way we're going: round a bend, on
 * into the way picked at a fork, or (no way picked yet) no further than the
 * fork. The view looks towards it, so it starts to turn before a corner.
 */
export function routeAhead(s, dist) {
  const w = s.walk;
  if (!LEVELS[s.level]?.walk || !w) return { x: 0, z: -1 };
  const at = (e, fwd, d) => edgeAt(e, fwd ? d : EDGES[e].len - d);
  let { e, fwd } = w, d = w.d + dist, then = w.then;
  for (let k = 0; k < 4 && d > EDGES[e].len; k++) {
    const n = fwd ? EDGES[e].b : EDGES[e].a;
    const others = AT_NODE[n].filter((x) => x !== e);
    const next = then ? then.e : others.length === 1 ? others[0] : null;
    if (next === null) return at(e, fwd, EDGES[e].len);
    d -= EDGES[e].len;
    e = next;
    fwd = EDGES[next].a === n;
    then = null;
  }
  return at(e, fwd, Math.min(d, EDGES[e].len));
}
/** Just the x of it (0 on the little yard). */
export const walkerX = (s) => walkerPos(s).x;
/** The meeting point at the end we're walking towards. */
const aheadNode = (w) => (w.fwd ? EDGES[w.e].b : EDGES[w.e].a);
/** How far along the walk spot i is, if it's by the path we're on (else null). */
function spotAlong(s, i) {
  const p = s.spots[i], w = s.walk;
  if (p.edge !== w.e) return null;
  return w.fwd ? p.ed : EDGES[w.e].len - p.ed;
}

// The walk. On along the path; round a bend where it just turns a corner;
// a little before paths meet, stop (with the crossing still in view) and
// wait for the farmer to pick a way, then walk on into it. When the guide
// shows a spot by this path, ahead of us, we stop by it and wait.
function stepWalk(s, dt) {
  if (!LEVELS[s.level]?.walk) return;
  const w = s.walk;
  let v = s.fork ? 0 : WALK_SPEED;
  if (!s.fork && s.guide !== null) {
    const at = spotAlong(s, s.guide);
    if (at !== null && at > w.d - 0.5) v = at - w.d < 0.3 ? 0 : Math.min(WALK_SPEED, (at - w.d) * 1.2 + 0.3);
  }
  // Ease into the new speed (no sudden lurches).
  w.v += (v - w.v) * Math.min(1, dt * 3);
  if (s.fork) { w.v = Math.max(0, w.v - dt * 4); return; }
  const E = EDGES[w.e], n = aheadNode(w);
  const fork = !w.then && AT_NODE[n].length >= 3;
  const stopAt = Math.max(0, E.len - FORK_AHEAD);
  if (fork && w.d >= stopAt) {
    // (Already past the stopping place: a short path, or a new night.)
    s.fork = { node: n, t: s.t };
    s.events.push({ type: 'fork', node: n });
    return;
  }
  w.d += w.v * dt;
  if (fork && w.d >= stopAt) {
    w.d = stopAt;
    s.fork = { node: n, t: s.t };
    s.events.push({ type: 'fork', node: n });
    return;
  }
  if (w.d < E.len) return;
  // Round the corner (a bend), or on into the way picked at the fork.
  const next = EDGES[w.then ? w.then.e : AT_NODE[n].find((e) => e !== w.e)];
  w.d -= E.len;
  w.e = next.i;
  w.fwd = next.a === n;
  w.then = null;
}

/**
 * At a fork: each way we could go (the way we came included), with the way
 * to head ({ x, z } on the ground), turn (radians from straight ahead; + is
 * right), back (the way we came) and guide (the quickest way to the spot
 * the guide shows, once we've waited GLOW_AFTER seconds at the fork).
 */
export function forkWays(s) {
  if (!s.fork) return [];
  // Which way is which, from the way we'll be facing as we reach the fork.
  const n = s.fork.node, W = s.walk, WE = EDGES[W.e];
  const end = edgeAt(W.e, W.fwd ? WE.len : 0);
  const here = W.fwd ? end : { tx: -end.tx, tz: -end.tz };
  const ways = AT_NODE[n].map((e) => {
    const E = EDGES[e], fwd = E.a === n;
    const p = edgeAt(e, fwd ? 2 : E.len - 2);
    const dx = p.x - NODES[n][0], dz = p.z - NODES[n][1], dl = Math.hypot(dx, dz) || 1;
    const x = dx / dl, z = dz / dl;
    // Right of the way we face is (-tz, tx).
    const turn = Math.atan2(x * -here.tz + z * here.tx, x * here.tx + z * here.tz);
    return { e, fwd, x, z, turn, back: e === s.walk.e, guide: false };
  });
  if (s.guide !== null && s.t - (s.fork.t ?? -Infinity) >= GLOW_AFTER - 1e-6) {
    const P = s.spots[s.guide];
    const cost = (w) => {
      const E = EDGES[w.e];
      if (w.e === P.edge) return w.fwd ? P.ed : E.len - P.ed;
      const m = w.fwd ? E.b : E.a, PE = EDGES[P.edge];
      return E.len + Math.min(NODE_DIST[m][PE.a] + P.ed, NODE_DIST[m][PE.b] + PE.len - P.ed);
    };
    let best = ways[0];
    for (const w of ways) if (cost(w) < cost(best)) best = w;
    best.guide = true;
  }
  return ways;
}

/** Pick way k at a fork (an index into forkWays). */
export function chooseWay(s, k) {
  if (!s.fork || s.phase !== 'play') return;
  const way = forkWays(s)[k];
  if (!way) return;
  const w = s.walk;
  if (way.back) {
    // Back the way we came: turn round here.
    w.fwd = !w.fwd;
    w.d = EDGES[w.e].len - w.d;
  } else w.then = { e: way.e, fwd: way.fwd };   // on to the fork, then that way
  s.fork = null;
  s.events.push({ type: 'way', back: way.back });
}

/** Turn round and walk back the way we came (any time, on the big farm). */
export function turnAround(s) {
  if (!LEVELS[s.level]?.walk || s.phase !== 'play') return;
  const w = s.walk;
  if (s.fork) {
    const back = forkWays(s).findIndex((x) => x.back);
    if (back >= 0) chooseWay(s, back);
    return;
  }
  w.fwd = !w.fwd;
  w.d = EDGES[w.e].len - w.d;
  w.v = 0;
  w.then = null;
  s.events.push({ type: 'way', back: true });
}

/**
 * The kinds of burglar.
 * - tiptoe: hides a while, then tiptoes to another spot.
 * - snacker: sits munching the candy (crunch!), hardly moves. Easy.
 * - speedy: never stays long, and dashes between spots.
 */
export const BURGLAR_TYPES = {
  tiptoe: { hide: [6, 9.5], speed: 1.6, tells: ['wobble', 'peek', 'giggle'] },
  snacker: { hide: [10, 14], speed: 1.4, tells: ['crunch', 'wobble', 'crunch'] },
  speedy: { hide: [4, 6], speed: 2.8, tells: ['peek', 'giggle'] },
};
const ORDER = ['tiptoe', 'snacker', 'speedy', 'tiptoe', 'speedy'];

/** Where each spot is, for the guide ("He's hiding behind the barn!"). */
export const SPOT_WHERE = {
  barn: 'behind the barn', haystack: 'by the haystack', shed: 'behind the shed', cart: 'behind the candy cart',
  bush: 'in the bush', well: 'behind the well', crates: 'behind the crates', tractor: 'behind the tractor',
};

/** Who a lamp might find instead of a burglar. */
export const SURPRISES = ['cat', 'owl', 'frog'];
const SURPRISE_CHANCE = 0.4;

const between = ([a, b], rng) => a + (b - a) * rng();
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

/**
 * A new night, starting with the camera swooping in (phase 'intro').
 * firstNight: the guide points out the first burglar soon after he hides.
 * easy: burglars don't hear lamps next door (for a farm's first few nights).
 */
export function newRound(rng = Math.random, { sacks = null, firstNight = false, easy = false, guide = true, level = 1, critters = true, weather = null } = {}) {
  const lv = LEVELS[level] ? Number(level) : 1;
  const L = LEVELS[lv];
  const total = Math.max(1, Math.min(6, Math.floor(sacks) || L.sacks));
  return {
    level: lv,
    spots: L.spots,
    secs: L.secs,
    edge: L.yardW + 2.5,  // where burglars come in and run off
    walk: L.walk ? startWalk(rng) : null, // where we are on the big farm's paths
    fork: null,         // stopped where paths meet, waiting to pick a way: { node }
    firstNight: Boolean(firstNight),
    easy: Boolean(easy),
    guideOn: Boolean(guide),
    guide: null,        // the spot the guide arrow points at, or null
    sinceCatch: 0,      // seconds since the last catch (or the start)
    phase: 'intro',
    t: 0,
    introT: 0,
    total,
    got: 0,
    queue: Array.from({ length: total }, (_, i) => ORDER[i % ORDER.length]),
    burglars: [],
    lamps: L.spots.map(() => ({ on: 0, cool: 0, found: null })),
    trail: [],
    spawnIn: 0.6,
    nextId: 1,
    events: [],
    // Night creatures that get in the way (the big farm only): see stepCritters.
    critters: critters && L.walk ? newCritters(rng) : null,
    // The weather (the big farm; see WEATHER), and the next gust of wind.
    weather: !L.walk ? 'clear' : WEATHER.includes(weather) ? weather : pickWeather(rng),
    gustIn: GUST_GAP[0],
    thunderIn: 8,
  };
}

/** Burglars still about (not caught, not gone). */
const active = (s) => s.burglars.filter((b) => b.state !== 'gone');
/** At most this many burglars about at once. */
const maxActive = (s) => (s.level >= 2 ? 2 : s.got + s.burglars.filter((b) => b.state === 'gone').length >= 2 ? 2 : 1);
const spotTaken = (s, i) => s.burglars.some((b) => b.state !== 'gone' && (b.spot === i || b.goal === i)) || s.critters?.hedgehog?.spot === i;

function freeSpot(s, rng, from = null) {
  let options = s.spots.filter((p) => !spotTaken(s, p.i) && p.i !== from && !(s.lamps[p.i].on > 0));
  if (from !== null) {
    // Prefer somewhere not too far, so he's not crossing the whole yard.
    const near = options.filter((p) => dist(p.x, p.z, s.spots[from].x, s.spots[from].z) < 11);
    if (near.length) options = near;
  }
  return options.length ? options[Math.floor(rng() * options.length)] : null;
}

function spawn(s, rng) {
  const type = s.queue.shift();
  const spot = freeSpot(s, rng);
  if (!type || !spot) return;
  const side = spot.x < 0 ? -1 : 1;
  // On the big farm he creeps in over the nearest edge of the farm.
  const big = s.level >= 2;
  const from = big ? edgeNear(spot.x + between([-3, 3], rng), spot.z) : null;
  const b = {
    id: s.nextId++, type, state: 'enter',
    x: big ? from[0] : side * s.edge,
    z: big ? from[1] : between([-3, 2], rng),
    dir: -side,
    spot: null, goal: spot.i, hideFor: 0, tell: null, tellIn: 0, timer: 0, dropAt: 0,
  };
  s.burglars.push(b);
  s.events.push({ type: 'arrive', id: b.id });
}

/** Light lamp i (a tap on its spot). */
export function tapSpot(s, i) {
  if (s.phase !== 'play') return;
  const lamp = s.lamps[i];
  if (!lamp) return;
  if (lamp.on > 0 || lamp.cool > 0) { s.events.push({ type: 'fizz', i }); return; }
  // One lamp at a time: switching this one on switches any other off
  // (straight off, so it can be tapped again at once).
  s.lamps.forEach((o, j) => {
    if (j !== i && o.on > 0) { o.on = 0; o.cool = 0; o.found = null; }
  });
  lamp.on = LIGHT_SECS;
  lamp.found = null;
  s.events.push({ type: 'light', i });
  const p = s.spots[i];
  const there = s.burglars.find((b) => b.state === 'hide' && b.spot === i);
  if (there) {
    catchBurglar(s, there, i);
  } else {
    // Anyone tiptoeing right past the lamp is caught too.
    const passing = s.burglars.find((b) => (b.state === 'sneak' || b.state === 'enter') && dist(b.x, b.z, p.hide[0], p.hide[1]) < TORCH_DIST);
    if (passing) catchBurglar(s, passing, i);
    else if (s.critters?.hedgehog?.spot === i) {
      // It was only a hedgehog rustling about. He trundles off.
      lamp.found = 'hedgehog';
      s.events.push({ type: 'surprise', i, who: 'hedgehog' });
      s.critters.hedgehog = null;
      s.critters.hedgehogIn = HEDGEHOG_GAP[0];
    } else if (s.rngNext < SURPRISE_CHANCE) {
      lamp.found = SURPRISES[Math.floor(s.rngPick * SURPRISES.length)];
      s.events.push({ type: 'surprise', i, who: lamp.found });
    } else {
      s.events.push({ type: 'empty', i });
    }
  }
  // Burglars hiding nearby hear the click and tiptoe off (not on easy nights).
  for (const b of s.burglars) {
    if (s.easy) break;
    if (b.state !== 'hide' || b.spot === i) continue;
    const q = s.spots[b.spot];
    if (dist(q.x, q.z, p.x, p.z) < HEAR_DIST) {
      b.hideFor = Math.min(b.hideFor, 0.45);
      b.heard = true;
    }
  }
}

/** Tap a burglar you can see (tiptoeing between spots): the torch catches him. */
export function tapBurglar(s, id) {
  if (s.phase !== 'play') return;
  const b = s.burglars.find((x) => x.id === id);
  if (!b) return;
  if (b.state === 'hide') { tapSpot(s, b.spot); return; }
  if (b.state !== 'sneak' && b.state !== 'enter') return;
  s.events.push({ type: 'torch', id: b.id, x: b.x, z: b.z });
  catchBurglar(s, b, null);
}

function catchBurglar(s, b, spot) {
  b.state = 'caught';
  // He leaps out into the light (the 3D view animates the jump).
  b.fromX = b.x; b.fromZ = b.z;
  if (spot !== null) [b.x, b.z] = s.spots[spot].out;
  b.timer = CAUGHT_SECS;
  b.tell = null;
  b.caughtAt = spot;
  s.got++;
  s.sinceCatch = 0;
  if (s.guide !== null) { s.guide = null; s.events.push({ type: 'guideOff' }); }
  s.events.push({ type: 'catch', id: b.id, x: b.x, z: b.z, spot, got: s.got, total: s.total });
  if (s.got >= s.total) s.allBack = true;
}

/** Advance the night by dt seconds. rng: for the burglars' choices. */
export function step(s, dt, rng = Math.random) {
  // Fresh random numbers for any taps before the next step (keeps taps pure of rng).
  s.rngNext = rng();
  s.rngPick = rng();
  if (s.phase === 'intro') {
    s.introT += dt;
    if (s.introT >= INTRO_SECS) { s.phase = 'play'; s.events.push({ type: 'start' }); }
    return;
  }
  if (s.phase === 'end') return;
  if (s.phase === 'play') s.t += dt;

  for (const lamp of s.lamps) {
    if (lamp.on > 0) {
      lamp.on = Math.max(0, lamp.on - dt);
      if (lamp.on === 0) { lamp.cool = LAMP_COOL; lamp.found = null; }
    } else if (lamp.cool > 0) lamp.cool = Math.max(0, lamp.cool - dt);
  }
  const life = s.weather === 'rain' ? TRAIL_LIFE_RAIN : TRAIL_LIFE;
  s.trail = s.trail.filter((p) => s.t - p.t < life);
  // Gusts of wind on a rainy night (the corn whooshes about).
  if (s.weather === 'rain' && s.phase === 'play') {
    s.gustIn -= dt;
    if (s.gustIn <= 0) { s.gustIn = between(GUST_GAP, rng); s.events.push({ type: 'gust' }); }
    s.thunderIn -= dt;
    if (s.thunderIn <= 0) { s.thunderIn = between(THUNDER_GAP, rng); s.events.push({ type: 'thunder' }); }
  }

  // Dawn: everyone still about runs off home with their sack.
  if (s.phase === 'play' && (s.t >= s.secs || s.allBack)) {
    s.phase = 'dawn';
    s.events.push({ type: s.allBack ? 'allBack' : 'dawn' });
    for (const b of s.burglars) {
      if (b.state === 'hide' || b.state === 'sneak' || b.state === 'enter') {
        b.state = 'escape';
        b.dir = b.x < 0 ? -1 : 1;
        s.events.push({ type: 'escape', id: b.id });
      }
    }
    s.queue = [];
  }

  if (s.phase === 'play') {
    if (s.queue.length && active(s).length < maxActive(s)) {
      s.spawnIn -= dt;
      if (s.spawnIn <= 0) {
        spawn(s, rng);
        s.spawnIn = between(SPAWN_GAP, rng);
      }
    }
  }

  for (const b of s.burglars) stepBurglar(s, b, dt, rng);
  if (s.critters && s.phase !== 'end') stepCritters(s, dt, rng);
  if (s.phase === 'play') stepWalk(s, dt);
  if (s.phase === 'play' && s.guideOn) stepGuide(s, dt);
  else if (s.guide !== null) { s.guide = null; s.events.push({ type: 'guideOff' }); }

  if (s.phase === 'dawn' && s.burglars.every((b) => b.state === 'gone')) {
    s.phase = 'end';
    s.events.push({ type: 'end', ...summary(s) });
  }
}

// The guide: an arrow over a hiding burglar's spot, on a first night soon
// after the first one hides, and on any night when nobody has been caught for
// a while. He stays put while the arrow shows him.
function stepGuide(s, dt) {
  s.sinceCatch += dt;
  const hiding = s.burglars.filter((b) => b.state === 'hide');
  const wait = s.firstNight && s.got === 0 ? GUIDE_FIRST : GUIDE_STUCK;
  // How long the longest-hiding burglar has been in his spot.
  for (const b of hiding) b.hidFor = (b.hidFor ?? 0) + dt;
  let pick = null;
  for (const b of hiding) if (!pick || b.hidFor > pick.hidFor) pick = b;
  const ready = pick && (s.firstNight && s.got === 0 ? pick.hidFor >= wait : s.sinceCatch >= wait);
  const spot = ready ? pick.spot : null;
  if (pick && ready) pick.hideFor = Math.max(pick.hideFor, 3);
  if (spot !== s.guide) {
    s.guide = spot;
    s.events.push(spot === null ? { type: 'guideOff' } : { type: 'guide', spot, where: SPOT_WHERE[s.spots[spot].kind] });
  }
}

/** Just over the nearest edge of the big farm from (x, z). */
function edgeNear(x, z) {
  const B = BIG_BOUNDS, out = 4;
  const d = [[x - B.x0, [B.x0 - out, z]], [B.x1 - x, [B.x1 + out, z]], [z - B.z0, [x, B.z0 - out]], [B.z1 - z, [x, B.z1 + out]]];
  d.sort((a, b) => a[0] - b[0]);
  return d[0][1];
}

/**
 * How far into lamplight (x, z) is: > 0 inside a lit lamp's pool of light
 * (or right by the spot it lights), the deeper the bigger.
 */
export function lightAt(s, x, z) {
  let deep = -Infinity;
  s.lamps.forEach((l, i) => {
    if (!(l.on > 0)) return;
    const p = s.spots[i];
    deep = Math.max(deep, LIT_R - dist(x, z, p.out[0], p.out[1]), LIT_HIDE_R - dist(x, z, p.hide[0], p.hide[1]));
  });
  return deep;
}

function walkTo(b, tx, tz, speed, dt) {
  const dx = tx - b.x, dz = tz - b.z;
  const d = Math.hypot(dx, dz);
  if (d < 1e-6) return true;
  if (Math.abs(dx) > 0.05) b.dir = dx < 0 ? -1 : 1;
  const stepLen = speed * dt;
  if (stepLen >= d) { b.x = tx; b.z = tz; return true; }
  b.x += (dx / d) * stepLen;
  b.z += (dz / d) * stepLen;
  return false;
}

function stepBurglar(s, b, dt, rng) {
  const type = BURGLAR_TYPES[b.type];
  switch (b.state) {
    case 'enter':
    case 'sneak': {
      const g = s.spots[b.goal];
      // The sack leaks a sprinkle trail as he goes.
      b.dropAt -= dt;
      if (b.dropAt <= 0) {
        b.dropAt = TRAIL_EVERY;
        s.trail.push({ x: b.x, z: b.z, t: s.t, c: Math.floor(rng() * 6) });
      }
      // Not daft: never head for a lit spot, and never step into the light.
      if (s.lamps[g.i].on > 0) {
        const next = freeSpot(s, rng, g.i);
        if (next) { b.goal = next.i; b.waitT = 0; break; }
      }
      {
        const dx = g.hide[0] - b.x, dz = g.hide[1] - b.z, dd = Math.hypot(dx, dz);
        const stepLen = Math.min(dd, type.speed * dt);
        const nx = dd > 1e-6 ? b.x + (dx / dd) * stepLen : b.x, nz = dd > 1e-6 ? b.z + (dz / dd) * stepLen : b.z;
        const here = lightAt(s, b.x, b.z), there = lightAt(s, nx, nz);
        if (there > 0 && there >= here) {
          // Wait at the edge of the light for it to go out (or go elsewhere).
          b.waitT = (b.waitT ?? 0) + dt;
          if (b.waitT > LIT_GIVE_UP) {
            const next = freeSpot(s, rng, g.i);
            if (next) b.goal = next.i;
            b.waitT = 0;
          }
          break;
        }
        b.waitT = 0;
      }
      if (walkTo(b, g.hide[0], g.hide[1], type.speed, dt)) {
        // Somebody else might have got there first (or a lamp is on): pick again.
        const lit = s.lamps[g.i].on > 0;
        const taken = s.burglars.some((o) => o !== b && o.state === 'hide' && o.spot === g.i);
        if (lit || taken) {
          const next = freeSpot(s, rng, g.i);
          if (next) { b.goal = next.i; b.state = 'sneak'; break; }
        }
        b.state = 'hide';
        b.spot = g.i;
        b.goal = null;
        b.heard = false;
        b.hideFor = between(type.hide, rng);
        b.tellIn = between([0.8, 2], rng);
        b.dir = 1;
        s.events.push({ type: 'hide', id: b.id, spot: b.spot });
      }
      break;
    }
    case 'hide': {
      b.hideFor -= dt;
      if (b.tell) {
        b.tell.left -= dt;
        if (b.tell.left <= 0) b.tell = null;
      } else {
        b.tellIn -= dt;
        if (b.tellIn <= 0) {
          const kind = type.tells[Math.floor(rng() * type.tells.length)];
          b.tell = { kind, left: kind === 'peek' ? 1.4 : 1.1 };
          b.tellIn = between([1.8, 3.6], rng);
          s.events.push({ type: 'tell', id: b.id, kind, spot: b.spot });
        }
      }
      if (b.hideFor <= 0) {
        const next = freeSpot(s, rng, b.spot);
        if (next) {
          b.state = 'sneak';
          b.goal = next.i;
          b.spot = null;
          b.tell = null;
          b.hidFor = 0;
          b.dropAt = 0;
          s.events.push({ type: 'sneak', id: b.id, heard: Boolean(b.heard) });
        } else b.hideFor = 2;
      }
      break;
    }
    case 'caught':
      b.timer -= dt;
      if (b.timer <= 0) {
        b.state = 'flee';
        b.dir = b.x < 0 ? -1 : 1;
        s.events.push({ type: 'flee', id: b.id });
      }
      break;
    case 'flee':
    case 'escape':
      if (s.level >= 2) b.away ??= edgeNear(b.x, b.z);
      if (s.level >= 2 ? walkTo(b, b.away[0], b.away[1], b.state === 'flee' ? 6.5 : 5, dt) : walkTo(b, b.dir * (s.edge + 1), b.z, b.state === 'flee' ? 6.5 : 5, dt)) {
        b.state = 'gone';
      }
      break;
    default:
      break;
  }
}

// ---- Night creatures (the big farm) ---------------------------------------------------
//
// Things that get in the way, for fun: a raccoon (with a mask, just like a
// burglar) and sheep wandering about, a bunny that hops across the path in
// front of us, and a hedgehog that makes a hiding spot rustle. Tapping one
// costs nothing: they just say so ("Not me!"). Bats and glowing eyes are
// only scenery (world.js).

const RACCOON_SPEED = 1.3;
const SHEEP_SPEED = 0.45;
const BUNNY_SPEED = 3.2;
const RACCOON_BACK = [10, 16];   // seconds before another raccoon, after one runs off
const BUNNY_GAP = [10, 18];      // seconds between bunnies
const HEDGEHOG_GAP = [8, 16];    // seconds between hedgehogs
const HEDGEHOG_STAY = [18, 28];  // how long one rustles about in a spot
/** What each says when you tap it. */
export const CRITTER_SAY = { raccoon: 'Not me!', sheep: 'Baa!', bunny: 'Boing!' };

function newCritters(rng) {
  const c = { list: [], nextId: 1, raccoonIn: between([6, 10], rng), bunnyIn: between([5, 9], rng), hedgehog: null, hedgehogIn: between([10, 16], rng) };
  // A few sheep, out in the meadows.
  MEADOW_FIELDS.forEach((home, k) => {
    for (let j = 0; j < (k === 0 ? 2 : 1); j++) {
      const [x, z] = fieldPoint(rng, home);
      c.list.push({ id: c.nextId++, kind: 'sheep', state: 'roam', x, z, tx: x, tz: z, wait: between([1, 4], rng), dir: 1, home });
    }
  });
  return c;
}

/** The open meadows (where sheep graze). */
const MEADOW_FIELDS = FIELDS.filter((f) => !f.tall);
/** Somewhere in a meadow, well off the paths. */
const fieldPoint = (rng, f = MEADOW_FIELDS[0]) => [between([f.x0 + 5, f.x1 - 5], rng), between([f.z0 + 5, f.z1 - 5], rng)];
/** Somewhere on the farm, not on the path. */
function roamPoint(rng) {
  const B = BIG_BOUNDS;
  for (let k = 0; k < 20; k++) {
    const x = between([B.x0 + 4, B.x1 - 4], rng), z = between([B.z0 + 3, B.z1 - 3], rng);
    if (nearestOnPath(x, z).dist > 2.2) return [x, z];
  }
  return fieldPoint(rng);
}

/** Tap a creature: it says what it is (nothing lost, nothing gained). */
export function tapCritter(s, id) {
  if (s.phase !== 'play' || !s.critters) return;
  const c = s.critters.list.find((x) => x.id === id && x.state !== 'gone');
  if (!c) return;
  s.events.push({ type: 'critter', id, kind: c.kind, x: c.x, z: c.z, say: CRITTER_SAY[c.kind] });
  if (c.kind === 'raccoon') { c.state = 'leave'; c.away = edgeNear(c.x, c.z); }
  if (c.kind === 'bunny') c.speedUp = 1.8;
}

/** Creatures you can see and tap (not gone). */
export const crittersAbout = (s) => (s.critters ? s.critters.list.filter((c) => c.state !== 'gone') : []);

function stepCritters(s, dt, rng) {
  const C = s.critters;
  const play = s.phase === 'play';
  // A raccoon now and then (one at a time).
  if (play && !C.list.some((c) => c.kind === 'raccoon' && c.state !== 'gone')) {
    C.raccoonIn -= dt;
    if (C.raccoonIn <= 0) {
      const [tx, tz] = roamPoint(rng);
      const [x, z] = edgeNear(tx, tz);
      C.list.push({ id: C.nextId++, kind: 'raccoon', state: 'roam', x, z, tx, tz, wait: 0, dir: 1 });
      C.raccoonIn = between(RACCOON_BACK, rng);
    }
  }
  // A bunny hops across the path ahead of us.
  if (play) {
    C.bunnyIn -= dt;
    if (C.bunnyIn <= 0) {
      C.bunnyIn = between(BUNNY_GAP, rng);
      const w = s.walk, ahead = Math.min(EDGES[w.e].len, w.d + between([8, 13], rng));
      const p = edgeAt(w.e, w.fwd ? ahead : EDGES[w.e].len - ahead);
      const side = rng() < 0.5 ? -1 : 1, nx = p.tz * side, nz = -p.tx * side;
      C.list.push({ id: C.nextId++, kind: 'bunny', state: 'roam', x: p.x + nx * 4, z: p.z + nz * 4, tx: p.x - nx * 5, tz: p.z - nz * 5, wait: 0, dir: 1, cross: true });
    }
  }
  // A hedgehog rustles about in a spot nobody's using.
  if (C.hedgehog) {
    const h = C.hedgehog;
    h.stay -= dt;
    if (h.tell) { h.tell.left -= dt; if (h.tell.left <= 0) h.tell = null; }
    else {
      h.tellIn -= dt;
      if (h.tellIn <= 0) {
        h.tell = { kind: 'wobble', left: 1.1 };
        h.tellIn = between([2.2, 4.2], rng);
        s.events.push({ type: 'tell', id: 0, kind: 'wobble', spot: h.spot, hedgehog: true });
      }
    }
    if (h.stay <= 0 || !play) { C.hedgehog = null; C.hedgehogIn = between(HEDGEHOG_GAP, rng); }
  } else if (play) {
    C.hedgehogIn -= dt;
    if (C.hedgehogIn <= 0) {
      const free = s.spots.filter((p) => !spotTaken(s, p.i) && !(s.lamps[p.i].on > 0));
      if (free.length) C.hedgehog = { spot: free[Math.floor(rng() * free.length)].i, stay: between(HEDGEHOG_STAY, rng), tellIn: between([0.5, 1.5], rng), tell: null };
      C.hedgehogIn = between(HEDGEHOG_GAP, rng);
    }
  }
  for (const c of C.list) {
    if (c.state === 'gone') continue;
    if (c.state === 'leave' || (!play && c.kind !== 'sheep')) {
      c.away ??= edgeNear(c.x, c.z);
      if (walkTo(c, c.away[0], c.away[1], (c.kind === 'raccoon' ? RACCOON_SPEED : BUNNY_SPEED) * 2, dt)) c.state = 'gone';
      continue;
    }
    if (c.kind === 'bunny') {
      if (walkTo(c, c.tx, c.tz, BUNNY_SPEED * (c.speedUp ?? 1), dt)) c.state = 'gone';
      continue;
    }
    if (c.wait > 0) { c.wait -= dt; continue; }
    const speed = c.kind === 'sheep' ? SHEEP_SPEED : RACCOON_SPEED;
    if (walkTo(c, c.tx, c.tz, speed, dt)) {
      c.wait = c.kind === 'sheep' ? between([3, 8], rng) : between([1, 3], rng);
      // The next place: near by (sheep stay in the field).
      const [nx, nz] = c.kind === 'sheep' ? fieldPoint(rng, c.home) : roamPoint(rng);
      const k = c.kind === 'sheep' ? 0.35 : 0.5;
      c.tx = c.x + (nx - c.x) * k; c.tz = c.z + (nz - c.z) * k;
    }
  }
  C.list = C.list.filter((c) => c.state !== 'gone');
}

/** Events since the last call (for sounds and effects). */
export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** How the night went. */
export const summary = (s) => ({ caught: s.got, total: s.total });

/** Night left, 1 (just dark) .. 0 (dawn). */
export const nightLeft = (s) => Math.max(0, 1 - s.t / s.secs);

/** Is burglar b out in the open (so a tap on him counts)? */
export const inTheOpen = (b) => b.state === 'sneak' || b.state === 'enter';
