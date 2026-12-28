// Sugar Ants, The Unfinished Margins: everything that happens on the page (pure, no DOM).
// round.js calls in here; the levels are in arc6.js.
//
//   Hollow ones are only outlines. Nothing hurts them till somebody colours them in.
//   Sketch Ants stop to draw on more legs, and get quicker. Crayon Bees only take their own
//   colour. Scribble-Monsters want all three, and then they come apart into neat shapes.
//   Crane-Bees walk flat till a dotted crease, then fold themselves up and fly straight there.
//   Chalk Hedgehogs dust the colour off towers. Watercolour Snails leave puddles, and towers
//   standing in one slide about.
//   Crayon walls: tap squares to draw them. Everybody stops to rub them out, or goes round.
//   The Eraser Badger rubs out walls and towers' paint. (He's got his reasons.)
//   Smudges: blots that put towers to sleep and suck the colour out of ants.
//   A page can fold in half (every tower reaches both halves) or turn over (towers on the other
//   side show through as ghosts: build on one and it's stronger; ants wade through them).
import { ANTS, TILE, antAt, canBuildHere, gap, hurtAnt, pointAt, reach, routeLength, towerStats } from './round.js';

export const HUES = Object.freeze(['r', 'y', 'b']);
export const SPLAT = 46, TANK = 6, DRIP = 0.4, INK = 1.1;            // how far a splat goes; what a cannon holds; how fast it fills by itself, and with an inkwell by it
export const LEGS_EVERY = 4, LEGS_SECS = 0.8, LEGS_MOST = 4, LEGGY = 0.12;
export const FOLDING = 0.8, SOAR = 1.2;                                // a crane folding itself up; how quick it is then
export const DUSTY = 92, WHITE_SECS = 9;                               // how near a hedgehog dusts a tower; how long it stays white
export const PUDDLE = 58, PUDDLE_SECS = 12, DRIP_EVERY = 2.4, SLIDE = 13;
export const RUB = 7, WALL_PACE = 0.09;                                // seconds of rubbing out in one square of wall (by one ant; a crowd's quicker)
export const BADGER_RUB = 2.4;
export const ROOK = 2.6;                                               // the v1 ruins: they see this much further, but only in straight lines
export const FOLD_SECS = 5, FOLD_REST = 13;
export const BLOT = 74, BLOT_GROWS = 3.4, BLOT_EVERY = 13, SCRUB = 34, PAL_SPEED = 150;
export const GHOST_POWER = 1.4, GHOST_WADE = 0.6;
/** Towers that this file does the work for. */
export const PAPER_HELPERS = new Set(['paint', 'foldfan', 'wheel', 'inkwell']);

const paper = (a) => Boolean(ANTS[a.kind].paper), boss = (a) => Boolean(ANTS[a.kind].boss);
const tell = (s, type, p, more = {}) => s.events.push({ type, x: p.x, y: p.y, ...more });
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const mid = ([c, r]) => ({ c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
const cellOf = (p) => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];

// ---- Setting up ----------------------------------------------------------------------------------------
export function openPage(s, turned) {
  const L = s.level;
  Object.assign(s, { walls: new Map(), puddles6: [], spikes: [], blobs: [], blots: [], pal: null, ghosts: [], side: 0, blotN: 0 });
  if (L.draw) s.pencil = { left: L.draw.tiles, grow: 0 };
  if (L.margin != null) { s.bare = new Set(); for (let c = 0; c < s.xf.across; c++) for (let r = 0; r < s.xf.down; r++) if (c < L.margin) s.bare.add(turned([c, r]).join()); }
  if (L.creases) {
    s.creases = L.creases.map(turned).map(mid);
    s.airways = s.path.routes.map((rt) => { // (up to the crease as usual, then straight there)
      const i = rt.cells.findIndex(([c, r]) => s.creases.some((q) => q.c === c && q.r === r));
      if (rt.air || i < 0) return null;
      const d0 = i * TILE, at = pointAt(s, d0, s.path.routes.indexOf(rt)), n = rt.seg.findIndex((q) => q > d0 + 1);
      const points = [...rt.points.slice(0, Math.max(1, n)), { x: at.x, y: at.y }, rt.points.at(-1)].filter((p, k, all) => !k || far(p, all[k - 1]) > 1);
      const seg = [0]; for (let k = 1; k < points.length; k++) seg.push(seg[k - 1] + far(points[k], points[k - 1]));
      s.path.routes.push({ points, seg, length: seg.at(-1), cells: [], air: true, soar: true });
      s.danger.push(0);
      return { d0, route: s.path.routes.length - 1 };
    });
  }
  if (L.burrow) { // the Badger's own way: straight through everything
    const points = L.burrow.map(turned).map(mid), seg = [0];
    for (let k = 1; k < points.length; k++) seg.push(seg[k - 1] + far(points[k], points[k - 1]));
    s.burrow = s.path.routes.length; s.path.routes.push({ points, seg, length: seg.at(-1), cells: [], air: true, dug: true }); s.danger.push(0);
  }
  if (L.fold) s.fold = { t: 0, rest: 0, all: false };
  if (L.back) { s.sides = [null, turnSide(s, L.back, turned)]; }
  for (const k of s.path.keys) s.rocks.delete(k);
}
/** The other side of the page: its paths, in the same shape as s.path. */
function turnSide(s, paths, turned) {
  const routes = paths.map((path) => {
    const pts = path.map(turned), points = pts.map(mid), seg = [0], cells = [[...pts[0]]];
    for (let i = 1; i < pts.length; i++) {
      seg.push(seg[i - 1] + far(points[i], points[i - 1]));
      let [c, r] = cells.at(-1);
      while (c !== pts[i][0] || r !== pts[i][1]) { if (c !== pts[i][0]) c += Math.sign(pts[i][0] - c); else r += Math.sign(pts[i][1] - r); cells.push([c, r]); }
    }
    return { points, seg, length: seg.at(-1), cells };
  });
  const keys = new Set(routes.flatMap((rt) => rt.cells.map((c) => c.join())));
  const ends = (list) => list.filter((p, i) => list.findIndex((q) => far(p, q) < 1) === i);
  return { path: { routes, points: routes[0].points, seg: routes[0].seg, length: routes[0].length, cells: [...keys].map((k) => k.split(',').map(Number)), keys }, hills: ends(routes.map((rt) => rt.points[0])), baskets: ends(routes.map((rt) => rt.points.at(-1))), towers: [] };
}
/** Turn the page over. */
export function turnPage(s) {
  if (!s.sides) return false;
  s.sides[s.side] = { path: s.path, hills: s.hills, baskets: s.baskets, towers: s.towers };
  s.ghosts = s.towers.map((t) => ({ c: t.c, r: t.r, x: t.x, y: t.y, kind: t.kind, level: t.level }));
  s.side = 1 - s.side;
  const q = s.sides[s.side];
  Object.assign(s, { path: q.path, hills: q.hills, hill: q.hills[0], baskets: q.baskets, basket: q.baskets[0], towers: q.towers, shots: [], spikes: [], blobs: [], blots: [] });
  s.allRocks ??= s.rockList;
  s.rockList = s.allRocks.filter((c) => !s.path.keys.has(c.join()) && !s.towers.some((t) => t.c === c[0] && t.r === c[1]));
  s.rocks = new Set(s.rockList.map((c) => c.join()));
  for (const t of s.towers) t.ghostly = s.ghosts.some((g) => g.c === t.c && g.r === t.r);
  s.turnedAt = s.time;
  tell(s, 'pageTurn', { x: s.W / 2, y: s.H / 2 }, { side: s.side });
  return true;
}
/** Is there one of the other side's towers showing through here? */
export const ghostAt = (s, c, r) => s.ghosts?.find((g) => g.c === c && g.r === r) ?? null;
/** Room for this one here? (null: ask the usual rules) */
export function paperSpot(s, c, r, kind) {
  if (s.walls.has(`${c},${r}`)) return false;
  if (s.bare?.has(`${c},${r}`) && kind && !PAPER_HELPERS.has(kind)) return false; // (candy won't stand up on bare paper)
  return null;
}
/** What a new tower needs. */
export function newInk(s, t) {
  if (t.kind === 'paint') Object.assign(t, { hue: HUES[s.towers.filter((o) => o.kind === 'paint').length % 3], tank: TANK });
  t.ghostly = Boolean(ghostAt(s, t.c, t.r));
}
/** Which way an ant goes: a drawn wall sends everybody round, if there's a way round. */
export function paperRoute(s, any) {
  if (!s.level.draw || s.level.draw.live) return null;
  const open = s.path.routes.map((rt, i) => ({ rt, i })).filter(({ rt }) => !rt.air && !rt.cells.some((c) => s.walls.has(c.join())));
  const all = open.length ? open : s.path.routes.map((rt, i) => ({ rt, i })).filter(({ rt }) => !rt.air);
  const least = Math.min(...all.map(({ rt }) => rt.length)), best = all.filter(({ rt }) => rt.length < least + 1);
  return best[Math.floor(any() * best.length)].i;
}

// ---- Drawing walls ------------------------------------------------------------------------------------------
/** Draw a square of wall, or rub it out again. */
export function drawWall(s, c, r) {
  const k = `${c},${r}`, p = s.pencil, live = s.level.draw?.live;
  if (!p || s.phase === 'won' || s.phase === 'lost' || c < 0 || r < 0 || c >= s.cols || r >= s.rows) return false;
  if (!live && s.phase !== 'build') return 'later';
  if (s.walls.has(k)) { if (s.phase !== 'build') return false; s.walls.delete(k); p.left += 1; tell(s, 'unwall', mid([c, r])); return 'rubbed'; }
  if (s.towers.some((t) => t.c === c && t.r === r) || s.rocks.has(k)) return false;
  if (!live && !s.path.keys.has(k)) return false;
  if ([...s.hills, ...s.baskets].some((e) => far(e, mid([c, r])) < TILE * 0.9)) return false;
  if (p.left < 1) return 'noCrayon';
  p.left -= 1; s.walls.set(k, { ...mid([c, r]), left: 1 });
  tell(s, 'wall', mid([c, r]), { left: Math.floor(p.left) });
  return 'drawn';
}
/** Is there a drawn wall right in front of it? */
export function wallAhead(s, a) {
  if (!s.walls.size || a.up) return null;
  const p = pointAt(s, Math.max(0, Math.min(routeLength(s, a), a.d + a.dir * 20)), a.route ?? 0);
  return s.walls.get(cellOf(p).join()) ?? null;
}

// ---- The doodles ----------------------------------------------------------------------------------------------
/** Only an outline, so far? */
export const hollow = (a) => Boolean(ANTS[a.kind].hollow) && !a.painted;
/** Would this colour help? */
export const wants = (a, hue) => hollow(a) && (ANTS[a.kind].lock ? ANTS[a.kind].lock === hue : a.kind === 'scrib' ? !(a.had ?? '').includes(hue) : true);
/** Colour one in. */
export function colour(s, a, hue) {
  if (!hollow(a)) return false;
  const p = antAt(s, a);
  if (!wants(a, hue)) { if (ANTS[a.kind].lock && !(a.shrug > 0)) { a.shrug = 1.4; tell(s, 'wrongInk', p, { hue: ANTS[a.kind].lock }); } return false; }
  if (a.kind === 'scrib') {
    a.had = (a.had ?? '') + hue; a.hit = 0.15;
    tell(s, 'scribbled', p, { hue, left: 3 - a.had.length });
    if (a.had.length < 3) return true;
    a.painted = hue; a.hp = 0.01; hurtAnt(s, a, 1); // (it comes apart: see split)
    return true;
  }
  a.painted = hue; a.hit = 0.15;
  tell(s, 'painted', p, { hue });
  return true;
}
/** How much of a hit gets through. */
export const paperHit = (s, a, dmg) => { if (!hollow(a)) return dmg; a.hit = 0.08; return 0; };
/** Can this tower do anything about this one? */
export function paperAim(s, t, a) {
  if (hollow(a)) return false;
  if (!s.level.rook) return true;
  const p = antAt(s, a);
  return Math.min(Math.abs(p.x - t.x), Math.abs(p.y - t.y)) < TILE * 0.5;
}
/** On a folded page there are two ways to measure. */
export const mirror = (s, p) => (s.tall ? { x: s.W - p.x, y: p.y } : { x: p.x, y: s.H - p.y });
export const folded = (s) => Boolean(s.fold && (s.fold.all || s.fold.t > 0));
export const paperGap = (s, p, t) => (folded(s) ? Math.min(gap(s, p, t), gap(s, mirror(s, p), t)) : gap(s, p, t));
/** Not able to do anything just now? */
export const blank = (t) => t.white > 0 || t.smudged || t.unfinished;
export function halted(s, a, h) {
  if (a.folding > 0 || a.sketching > 0) return true;
  const w = wallAhead(s, a);
  if (!w) return false;
  a.rubbing = 0.2;
  w.left -= h / RUB * (a.kind === 'badger' ? BADGER_RUB : 1);
  if (w.left <= 0) { s.walls.delete(`${w.c},${w.r}`); tell(s, 'rubbedOut', w); return false; }
  return true;
}
export function paperPace(s, a) {
  let k = 1 + LEGGY * (a.legs ?? 0);
  if (a.up) k *= SOAR;
  if (s.level.rook) k *= (s.time + a.id * 0.0001) % 0.62 < 0.24 ? 2.45 : 0; // (tick, tock: a square at a time)
  if (s.ghosts?.length && !a.up) { const [c, r] = cellOf(antAt(s, a)); if (ghostAt(s, c, r)) k *= GHOST_WADE; }
  return k;
}
/** Knock a flying crane flat again. */
export function flatten(s, a) {
  const from = antAt(s, a), ground = s.airways.findIndex((q) => q?.route === a.route), L = s.path.routes[ground].length;
  let d = 0, g = Infinity;
  for (let q = 0; q < L; q += 8) { const o = far(pointAt(s, q, ground), from); if (o < g) { g = o; d = q; } }
  Object.assign(a, { route: ground, d, up: false, flat: true });
  const to = antAt(s, a); a.slide = { dx: from.x - to.x, dy: from.y - to.y, t: 0.4, of: 0.4 };
  tell(s, 'flattened6', from);
}
function doodles(s, h) {
  for (const a of [...s.ants]) {
    for (const k of ['shrug', 'rubbing', 'folding', 'sketching']) if (a[k] > 0) a[k] = Math.max(0, a[k] - h);
    if (a.slide) { a.slide.t -= h; if (a.slide.t <= 0) a.slide = null; }
    if (!paper(a)) continue;
    if (a.kind === 'sketch' && hollow(a) && (a.legs ?? 0) < LEGS_MOST) {
      a.pen = (a.pen ?? (a.id % 5) * 0.3) + h;
      if (a.pen > LEGS_EVERY) { a.pen = 0; a.legs = (a.legs ?? 0) + 1; a.sketching = LEGS_SECS; tell(s, 'legs', antAt(s, a), { n: a.legs }); }
    }
    if (a.kind === 'crane' && !a.up && !a.flat && a.dir > 0) {
      const q = s.airways?.[a.route];
      if (q && a.d >= q.d0) { a.up = true; a.d = q.d0; a.route = q.route; a.folding = FOLDING; tell(s, 'popUp', antAt(s, a)); }
    }
    if (a.kind === 'hedge' || a.kind === 'badger') {
      const p = antAt(s, a), rate = a.kind === 'badger' ? 1.1 : 0.42;
      for (const t of s.towers) if (!(t.white > 0) && far(t, p) < DUSTY) {
        t.dust = (t.dust ?? 0) + rate * h * (s.towers.some((o) => o.kind === 'inkwell' && !blank(o) && far(o, t) <= towerStats('inkwell', o.level).range) ? 0.35 : 1);
        if (t.dust >= 1) { t.dust = 0; t.white = WHITE_SECS; tell(s, 'whited', t, { badger: a.kind === 'badger' }); }
      }
      if (a.kind === 'badger') s.spikes = s.spikes.filter((q) => far(q, p) > 40);
    }
    if (a.kind === 'inksnail') {
      a.drip = (a.drip ?? 1) + h;
      if (a.drip > DRIP_EVERY) { a.drip = 0; const p = antAt(s, a); s.puddles6.push({ x: p.x, y: p.y, dx: p.dx * a.dir, dy: p.dy * a.dir, r: 8, t: PUDDLE_SECS, hue: HUES[a.id % 3] }); tell(s, 'dripped', p); }
    }
  }
}

// ---- Towers -----------------------------------------------------------------------------------------------------
/** The next colour along. */
export function nextInk(s, t, hue = null) { if (t.kind !== 'paint') return false; t.hue = hue ?? HUES[(HUES.indexOf(t.hue) + 1) % 3]; tell(s, 'inkHue', t, { hue: t.hue }); return t.hue; }
const left = (s, a) => (a.dir > 0 ? 2 * routeLength(s, a) - a.d : a.d);
const TRICKS = {
  paint(s, t, st, near, h) {
    t.tank = Math.min(TANK + 2 * (t.level - 1), t.tank + DRIP * h);
    if (t.cool > 0 || t.tank < 1) return;
    const about = near(st.range), keen = about.filter((a) => wants(a, t.hue) && !(a.aimed > s.time)), pool = keen.length ? keen : about.filter((a) => !hollow(a) && t.tank > 3);
    if (!pool.length) {
      const o = s.towers.find((q) => q.unfinished && far(q, t) <= st.range);
      if (o) { t.cool = st.every; t.tank -= 1; o.unfinished = false; tell(s, 'cameAlive', o); }
      return;
    }
    const a = pool.reduce((p, q) => (left(s, q) < left(s, p) ? q : p)), p = antAt(s, a);
    t.cool = st.every; t.tank -= 1; t.aim = Math.atan2(p.y - t.y, p.x - t.x); a.aimed = s.time + 0.5;
    s.blobs.push({ x: t.x, y: t.y - 18, fx: t.x, fy: t.y - 18, to: a.id, tx: p.x, ty: p.y, hue: t.hue, t: 0, dmg: st.dmg });
    s.events.push({ type: 'shoot', kind: 'paint', x: t.x, y: t.y, id: t.id });
  },
  foldfan(s, t, st, near) {
    if (t.cool > 0) return;
    const about = near(st.range), up = about.filter((a) => a.up && !(a.folding > 0)).sort((p, q) => left(s, p) - left(s, q))[0];
    if (up) { t.cool = st.every * 0.55; t.sent = { t: s.time, x: antAt(s, up).x, y: antAt(s, up).y }; flatten(s, up); hurtAnt(s, up, st.dmg); return; }
    const a = about.filter((o) => !o.up && !hollow(o)).sort((p, q) => left(s, p) - left(s, q))[0];
    if (!a || s.spikes.filter((q) => q.by === t.id).length >= 1 + t.level) return;
    const p = pointAt(s, Math.max(0, Math.min(routeLength(s, a), a.d + a.dir * 34)), a.route ?? 0);
    if (s.spikes.some((q) => far(q, p) < 26)) return;
    t.cool = st.every; s.spikes.push({ x: p.x, y: p.y, by: t.id, t: 11, left: st.uses, dmg: st.dmg, met: new Set(), at: s.time });
    tell(s, 'spiked', p);
  },
  wheel(s, t, st) {
    if (t.cool > 0) return;
    for (const o of s.towers) {
      if (o.kind !== 'paint' || blank(o) || far(o, t) > st.range) continue;
      const about = s.ants.filter((a) => hollow(a) && paperGap(s, antAt(s, a), o) <= reach(s, o, towerStats('paint', o.level).range + 24)).sort((p, q) => left(s, p) - left(s, q));
      if (!about.length || about.some((a) => wants(a, o.hue))) continue;
      const hue = HUES.find((q) => wants(about[0], q)); if (!hue) continue;
      t.cool = st.every; t.spun = s.time; nextInk(s, o, hue); return;
    }
  },
  inkwell(s, t, st, near, h) {
    for (const o of s.towers) {
      if (o === t || far(o, t) > st.range) continue;
      if (o.kind === 'paint') o.tank = Math.min(TANK + 2 * (o.level - 1), o.tank + INK * (0.7 + 0.3 * t.level) * h);
      if (o.white > 0 && t.cool <= 0) { o.white = 0; o.dust = 0; t.cool = st.every; t.poured = s.time; tell(s, 'inked', o); }
    }
  },
};
function helpers(s, h) {
  for (const t of s.towers) {
    if (t.white > 0) t.white = Math.max(0, t.white - h);
    if (!PAPER_HELPERS.has(t.kind) || blank(t)) continue;
    t.cool -= h * (t.ghostly ? GHOST_POWER : 1);
    TRICKS[t.kind](s, t, towerStats(t.kind, t.level), (range) => s.ants.filter((a) => paperGap(s, antAt(s, a), t) <= reach(s, t, range)), h);
  }
  for (const b of [...s.blobs]) {
    const a = s.ants.find((o) => o.id === b.to); if (a) { const p = antAt(s, a); b.tx = p.x; b.ty = p.y; }
    b.t += h / 0.32; const k = Math.min(1, b.t); b.x = b.fx + (b.tx - b.fx) * k; b.y = b.fy + (b.ty - b.fy) * k - Math.sin(k * Math.PI) * 34;
    if (b.t < 1) continue;
    s.blobs = s.blobs.filter((o) => o !== b);
    tell(s, 'splat', { x: b.tx, y: b.ty }, { hue: b.hue });
    for (const o of [...s.ants]) if (far(antAt(s, o), { x: b.tx, y: b.ty }) <= SPLAT) { if (!colour(s, o, b.hue) && !hollow(o)) hurtAnt(s, o, b.dmg); }
  }
  for (const q of s.spikes) {
    q.t -= h;
    for (const a of [...s.ants]) if (q.left > 0 && !a.up && !hollow(a) && !q.met.has(a.id) && far(antAt(s, a), q) < 24) { q.met.add(a.id); q.left -= 1; tell(s, 'poked', q); hurtAnt(s, a, q.dmg); }
  }
  if (s.spikes.length) s.spikes = s.spikes.filter((q) => q.t > 0 && q.left > 0);
}

// ---- Wet paint: towers slide about ----------------------------------------------------------------------------------
function wet(s, h) {
  for (const q of s.puddles6) {
    const dry = s.towers.some((t) => t.kind === 'fan' && !blank(t) && far(t, q) <= towerStats('fan', t.level).range + 34);
    q.r = Math.min(PUDDLE, q.r + 34 * h); q.t -= h * (dry ? 6 : 1);
    if (q.t <= 0) tell(s, 'dried', q, { fan: dry });
  }
  if (s.puddles6.length) s.puddles6 = s.puddles6.filter((q) => q.t > 0);
  for (const t of s.towers) {
    const home = mid([t.c, t.r]), q = s.puddles6.find((o) => far(o, home) < o.r + 16);
    if (!q) { const g = far(t, home); if (g > 0.5) { const k = Math.min(1, 40 * h / g); t.x += (home.x - t.x) * k; t.y += (home.y - t.y) * k; } else if (g) { t.x = home.x; t.y = home.y; } t.sliding = false; continue; }
    if (!t.sliding) { t.sliding = true; t.way = Math.abs(q.dx) > Math.abs(q.dy) ? [Math.sign(q.dx), 0] : [0, Math.sign(q.dy) || 1]; tell(s, 'slipping', t); }
    const [dc, dr] = t.way, free = canBuildHere(s, t.c + dc, t.r + dr, t.kind), off = (t.x - home.x) * dc + (t.y - home.y) * dr;
    if (!free && off > 9) { t.way = [-dc, -dr]; continue; }
    t.x += dc * SLIDE * h; t.y += dr * SLIDE * h;
    if (off > TILE * 0.55) { t.c += dc; t.r += dr; tell(s, 'slid', t); }
  }
}

// ---- The smudge, and the Badger who's after it ------------------------------------------------------------------------
function newBlot(s) {
  const rt = 0, L = s.path.routes[rt].length, d = Math.max(TILE * 2, L - TILE * (1.5 + 2.3 * (s.blotN % 7))); s.blotN += 1; // (backwards, from the corner of the page)
  const p = pointAt(s, d, rt);
  if (s.blots.some((b) => far(b, p) < 50)) return;
  s.blots.push({ x: p.x, y: p.y, r: 14, id: s.blotN }); tell(s, 'blot', p);
}
function smudges(s, h) {
  const L = s.level.smudge; if (!L || s.wave < L) return;
  s.blotT = (s.blotT ?? BLOT_EVERY - 4) + h;
  if (s.blotT > BLOT_EVERY && s.blots.length < 5) { s.blotT = 0; newBlot(s); }
  for (const b of s.blots) b.r = Math.min(BLOT, b.r + BLOT_GROWS * h);
  for (const t of s.towers) { const was = t.smudged; t.smudged = s.blots.some((b) => far(b, t) < b.r + 6); if (t.smudged && !was) tell(s, 'sleepy', t); }
  for (const a of s.ants) if (a.painted && s.blots.some((b) => far(b, antAt(s, a)) < b.r * 0.6)) { a.painted = null; tell(s, 'drained', antAt(s, a)); }
  const p = s.pal; if (!p) return;
  const b = s.blots.find((q) => q.id === p.to);
  if (!b) { p.to = null; p.scrub = false; return; }
  const g = far(p, b);
  if (g > 26) { p.scrub = false; p.dir = Math.sign(b.x - p.x) || p.dir; p.x += (b.x - p.x) / g * PAL_SPEED * h; p.y += (b.y - p.y) / g * PAL_SPEED * h; p.walk = (p.walk ?? 0) + h; return; }
  p.scrub = true; b.r -= SCRUB * h;
  if (b.r < 10) { s.blots = s.blots.filter((q) => q !== b); p.to = null; p.scrub = false; s.sugar += 2; tell(s, 'scrubbed', b, { sugar: 2 }); }
}
/** Something on the page to tap. Says what happened, or false. */
export function tapPage(s, x, y) {
  const p = { x, y };
  if (s.pal) {
    const b = [...s.blots].sort((q, o) => far(q, p) - far(o, p))[0];
    if (b && far(b, p) < b.r + 26) { s.pal.to = b.id; tell(s, 'fetch', b); return 'fetch'; }
    if (far(s.pal, p) < 44) { tell(s, 'patted', s.pal); return 'pat'; }
  }
  if (s.fold && Math.abs(s.tall ? x - s.W / 2 : y - s.H / 2) < 26) {
    if (s.phase !== 'wave') return 'foldLater';
    if (s.fold.all || s.fold.t > 0) return 'foldOn';
    if (s.fold.rest > 0) return 'foldRest';
    s.fold.t = FOLD_SECS; s.fold.rest = FOLD_REST + FOLD_SECS; tell(s, 'foldUp', { x: s.W / 2, y: s.H / 2 }); return 'fold';
  }
  return false;
}

// ---- The clock --------------------------------------------------------------------------------------------------------
export function paperTime(s, h) {
  if (!s.level.paper) return;
  doodles(s, h); helpers(s, h); wet(s, h); smudges(s, h);
  if (s.fold) { const on = s.fold.t > 0; s.fold.t = Math.max(0, s.fold.t - h); s.fold.rest = Math.max(0, s.fold.rest - h); if (on && !s.fold.t) tell(s, 'foldDown', { x: s.W / 2, y: s.H / 2 }); }
  const d = s.level.draw; if (d?.live && s.pencil.left < d.tiles) s.pencil.left = Math.min(d.tiles, s.pencil.left + h / d.every);
}
/** Everything a new wave needs. */
export function newLeaf(s) {
  if (!s.level.paper) return;
  if (s.fold) { s.fold.t = s.fold.rest = 0; s.fold.all = s.wave % s.level.fold === 0; if (s.fold.all) tell(s, 'foldUp', { x: s.W / 2, y: s.H / 2 }, { all: true }); }
  if (s.level.twist === s.wave) { const p = pointAt(s, s.path.routes[0].length * 0.5, 0); s.pal = { x: p.x, y: p.y, dir: 1, to: null }; tell(s, 'twist', p); }
}
/** A wave's over. */
export function clearPage(s) {
  if (!s.level.paper) return;
  Object.assign(s, { spikes: [], blobs: [], puddles6: [], blots: [], blotT: null });
  for (const t of s.towers) { t.white = 0; t.dust = 0; t.smudged = false; t.sliding = false; const p = mid([t.c, t.r]); t.x = p.x; t.y = p.y; if (t.kind === 'paint') t.tank = TANK + 2 * (t.level - 1); }
  if (s.fold) { s.fold.all = false; s.fold.t = 0; }
  if (s.pencil) { s.pencil.left = s.level.draw.tiles; s.walls.clear(); }
  if (s.sides && s.wave < s.waves && s.wave % s.level.turns === 0) turnPage(s);
}

// ---- A robot that builds (for the tests) ----------------------------------------------------------------------------------
export function paperBuild(s, build, upgrade) {
  const L = s.level, plan = L.plan ?? L.only, routes = s.path.routes.filter((rt) => !rt.air);
  const lane = routes.flatMap((rt) => rt.cells.map((c, i) => ({ ...mid(c), k: i / rt.cells.length })));
  const score = (p, kind) => {
    const range = towerStats(kind, 1).range * (L.rook && !PAPER_HELPERS.has(kind) ? ROOK : 1);
    if (kind === 'inkwell' || kind === 'wheel') return s.towers.filter((t) => (kind === 'wheel' ? t.kind === 'paint' : t.kind === 'paint' || L.dusty) && t.kind !== kind && far(t, p) <= range).length * 3 - s.towers.filter((t) => t.kind === kind && far(t, p) < range).length * 4;
    let n = 0; for (const q of lane) if (far(q, p) <= range && (!L.rook || Math.min(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) < TILE / 2)) n += kind === 'paint' ? Math.max(0.05, 1 - q.k * 1.3) : 0.35 + Math.min(q.k, 0.7);
    for (const t of s.towers) if (t.kind === kind && far(t, p) < 70) n *= 0.8;
    return n * (ghostAt(s, p.c, p.r) ? 1.25 : 1);
  };
  s.botN ??= [0, 0];
  for (let go = 0; go < 40; go++) {
    const kind = plan[s.botN[s.side] % plan.length];
    if (s.towers.length > (L.most ?? 14)) break;
    let best = null, most = 0.4;
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (canBuildHere(s, c, r, kind)) { const n = score(mid([c, r]), kind); if (n > most) { most = n; best = [c, r]; } }
    if (!best) { s.botN[s.side]++; continue; }
    if (!build(s, kind, ...best)) break;
    s.botN[s.side]++;
  }
  for (let i = 0; i < 3; i++) for (const t of [...s.towers].sort((a, b) => a.level - b.level)) if (s.sugar > 26 && t.level <= i + 1) upgrade(s, t);
  if (s.pencil && !L.draw.live) { // (shut the shortest way, as long as there's another)
    const cells = [...s.path.cells].map((c) => ({ c, shut: routes.filter((rt) => rt.cells.some((q) => q.join() === c.join())) }));
    const order = [...routes].sort((a, b) => a.length - b.length);
    for (const rt of order.slice(0, -1)) { const q = cells.find((o) => o.shut.includes(rt) && !o.shut.includes(order.at(-1))); if (q && s.pencil.left >= 1 && !rt.cells.some((c) => s.walls.has(c.join()))) drawWall(s, ...q.c); }
  }
}
