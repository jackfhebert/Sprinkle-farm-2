// Sugar Ants, The Toybox Coup: everything the toys do (pure, no DOM). round.js calls in
// here; the levels are in arc4.js.
//
//   Clockwork mice stop dead when their key runs down, till somebody winds them up.
//   Cardboard tanks shrug off weak taps, and fold flat in a gust of wind.
//   Gingerbread bots march a tile at a time, and spill sprinkles on corners. (Tap to sweep up!)
//   Tin-soldier bees guard one side of their cart, then swing over to the other.
//   Presents go BOING when they're first hit: three tiles further on.
//   Architects build toy turrets on their own path. Those shoot corks at your towers.
//   Program-Bots do three picture cards over and over. Rubber bands stretch between two pins.
//   Dominoes: one tap a wave, and down they go, and so does every other row they touch.
import { ANTS, TILE, antAt, canBuildHere, gap, hurtAnt, pointAt, reach, routeLength, towerStats } from './round.js';
import { sendBack } from './tide.js';

export const WIND = 4.2, WIND_NEAR = 30, SELF_WIND = 6, STATUE = 24, TIN = 0.4;   // a mouse's key; how close to wind another; after this long it goes by itself; how much gets through when it's still
export const TAP = 3, FLAT = 4, FLAT_HURT = 1.8;                                  // cardboard: this much comes off every hit; folded flat
export const SWING = 1.3, BOING = 3, PEPPY = 3.5, SPILL = 14;                      // a tin bee's swing; a present's jump (tiles); after sprinkles; how long they lie there
export const BUILD_EVERY = 6, FORTS = 2, FORT_LIFE = 14, CORK_EVERY = 3.6, CORKED = 1.7;
export const DRAW_SECS = 4.5, DRAW_REST = 11, DRAW_BACK = 120;
export const LOUD = Object.freeze({ fizzer: 9, popcorn: 3, cannon: 8 }), WAKE = 100, HUSH = 16, FADE = 2.4, PAW_WARN = 1.6, PAW_SECS = 1.2, PAW_BACK = 170, PAW_NAP = 5;
export const HOT = 100, HEATS = 3.1, BLOW = 22, BLOW_REST = 1.2, FAN_COOL = 1.5, TINY_SECS = 7, TINY_REACH = 0.62;
export const FUSE_TURNS = 5, FUSE_SECS = 18, FUSE_PAYS = 20;
export const BEAT_POWER = 1.2, TIRED = 0.55, UNWIND = 0.07;                         // a program-bot: each boost; the same card twice; how fast its key runs down
/** The picture cards. */
export const CARDS = Object.freeze({
  shoot: { icon: '🎯', name: 'Shoot' }, spin: { icon: '🌀', name: 'Spin' }, push: { icon: '👢', name: 'Shove' }, boost: { icon: '⚡', name: 'Boost' }, rest: { icon: '🗝️', name: 'Wind up' },
});
export const CARD_KINDS = Object.freeze(Object.keys(CARDS));
/** Towers that this file does the work for. */
export const TOY_HELPERS = new Set(['progbot', 'rubber', 'bell', 'domino', 'drone', 'salt', 'magnet']);
const METAL = new Set(['mouse', 'mechanic', 'tinbee', 'gift']), LOW = new Set(['spinner', 'snipper', 'yarn', 'fan']);
export const DICE = Object.freeze(['tilt', 'ruler', 'dominoes', 'kitten', 'marbles', 'sugar']);

const toy = (a) => Boolean(ANTS[a.kind].toy), boss = (a) => Boolean(ANTS[a.kind].boss);
const tell = (s, type, p, more = {}) => s.events.push({ type, x: p.x, y: p.y, ...more });
const say = (s, type, a, more) => tell(s, type, antAt(s, a), more);
const mid = ([c, r]) => ({ c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

// ---- Setting up -------------------------------------------------------------------------------------
export function openBox(s, turned) {
  const L = s.level, spot = (p) => mid(turned(p));
  s.shut = new Set();   // (tiles you can't build on)
  s.sprinkles = []; s.falls = []; s.heaps = []; s.marbles = []; s.tiny = 0;
  const block = (p) => { s.shut.add(`${p.c},${p.r}`); return p; };
  if (L.tins) { s.tins = new Map(); for (const [i, [c0, r0, c1, r1]] of L.tins.entries()) for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) s.tins.set(turned([c, r]).join(), i); }
  if (L.cliffs) s.cliffs = L.cliffs.map(spot);
  if (L.draws) s.draws = L.draws.map((p, i) => ({ ...spot(p), i, up: 0, rest: 0 }));
  if (L.zap) { const long = new Set(s.path.routes[1].cells.map((c) => c.join())); s.pencils = s.path.routes[0].cells.filter((c) => !long.has(c.join())).map(mid); }
  if (L.kitten) {
    s.kitten = { ...spot(L.kitten), g: 0, loud: null, paw: null, naps: 0 };
    for (const [dc, dr] of [[0, 0], [1, 0], [0, 1], [1, 1]]) block(mid(turned([L.kitten[0] + dc, L.kitten[1] + dr])));
    const p = mid(turned([L.kitten[0] + 1, L.kitten[1] + 1])); s.kitten.x = (s.kitten.x + p.x) / 2; s.kitten.y = (s.kitten.y + p.y) / 2;
  }
  if (L.lens) { s.lens = { ...block(spot(L.lens)), heat: 0, rest: 0 }; for (const [dc, dr] of [[1, 0], [-1, 0]]) block({ c: s.lens.c + dc, r: s.lens.r + dr }); }
  if (L.fuses) s.fuses = L.fuses.map((p, i) => ({ ...block(spot(p)), i, turns: 0, lit: 0, out: false }));
  for (const k of [...s.shut, ...(s.tins?.keys() ?? [])]) s.rocks.delete(k);
  s.rockList = s.rockList.filter(([c, r]) => s.rocks.has(`${c},${r}`));
}
/** Room for a tower here? */
export const roomy = (s, c, r) => !s.shut.has(`${c},${r}`) && (!s.tins || s.tins.has(`${c},${r}`)) && !s.towers.some((t) => t.pin && t.pin.c === c && t.pin.r === r);
/** What you can build now (null: whatever the level says). */
export const toyKinds = (s) => (s.small ? s.level.zap.kinds : null);
/** Which way the next one goes (null: any). */
export function toyRoute(s, any) {
  if (s.level.zap) return s.small ? 1 : 0;
  if (s.closed == null) return null;
  for (let i = 0; i < 9; i++) { const r = any(); if (r !== s.closed) return r; }
  return (s.closed + 1) % s.level.paths.length;
}

// ---- The toys ---------------------------------------------------------------------------------------------
export function windUp(s, a) {
  if (a.kind === 'mouse') a.wind = s.level.relay ? 1.2 + (s.spawned % 7) * 0.75 : WIND;
  if (a.kind === 'architect') { a.forts = FORTS; a.plan = BUILD_EVERY * 0.6; }
}
/** Stopped dead? */
export const still = (a) => a.kind === 'mouse' && a.wind <= 0;
function rewind(s, a) { a.wind = s.level.relay ? 60 : WIND; a.stood = 0; say(s, 'wound', a); }
/** Not going anywhere just now? */
export function halts(s, a) {
  if (still(a) || a.kind === 'toyturret' || a.planning > 0) return true;
  if (!toy(a)) return false;
  if (s.level.relay && a.kind !== 'mechanic') { // (stuck behind a statue)
    for (const o of s.ants) if (o !== a && still(o) && o.route === a.route && o.dir === a.dir) { const ahead = (o.d - a.d) * a.dir; if (ahead > 0 && ahead < 22) return true; }
  }
  if (s.draws && (!s.level.zap || s.small)) {
    const p = pointAt(s, a.d, a.route ?? 0), q = pointAt(s, a.d + a.dir * 46, a.route ?? 0);
    if (s.draws.some((b) => b.up > 0 && far(b, p) > TILE * 0.5 && far(b, q) < TILE * 0.5)) return true;
  }
  return false;
}
export function toyPace(s, a) {
  let k = a.peppy > 0 ? 1.35 : 1;
  if (ANTS[a.kind].march) k *= (a.age ?? 0) % 0.9 < 0.55 ? 1.64 : 0;
  if (a.flat > 0) k *= 0.5;
  if (s.tilt) k *= a.dir > 0 ? 0.72 : 1.15;
  if (a.salted > 0) k *= 0.42;
  return k;
}
/** How much of a hit gets through (0: none at all). */
export function toyHit(s, a, dmg, how) {
  if (a.kind === 'gift' && !a.sprung) { // BOING!
    a.sprung = true;
    const from = antAt(s, a), L = routeLength(s, a);
    a.d = Math.max(TILE * 0.3, Math.min(L - TILE * 0.3, a.d + a.dir * BOING * TILE)); a.slide = null;
    const to = antAt(s, a);
    a.slide = { dx: from.x - to.x, dy: from.y - to.y, t: 0.55, of: 0.55, up: true }; a.busy = Math.max(a.busy ?? 0, 1.1); a.hit = 0.15;
    tell(s, 'sprang', from);
    return 0;
  }
  if (still(a)) dmg *= TIN;
  if (a.kind === 'tank') dmg = a.flat > 0 ? dmg * FLAT_HURT : how === 'dot' ? dmg * 0.5 : Math.max(dmg * 0.15, dmg - TAP);
  return dmg;
}
/** Which side a tin bee is guarding just now: 1, -1, or 0 (half way over). */
export const guards = (a) => { const q = Math.sin((a.age ?? 0) * SWING + (a.id % 4) * 0.8); return Math.abs(q) < 0.3 ? 0 : Math.sign(q); };
export const beeOut = (a) => Math.sin((a.age ?? 0) * SWING + (a.id % 4) * 0.8);
/** Can this tower get at it, or is the bee in the way? */
export function clearShot(s, t, a) {
  if (a.kind !== 'tinbee' || LOW.has(t.kind) || TOY_HELPERS.has(t.kind) && t.kind !== 'progbot') return true;
  const g = guards(a), p = pointAt(s, a.d, a.route ?? 0);
  return !g || Math.sign(-(t.x - p.x) * p.dy + (t.y - p.y) * p.dx) !== g;
}
/** Knock one back (off the end of a ruler, if that's where it is). True if it fell off. */
export function knock(s, a, by, secs = 0.4, up = false) {
  if (!s.ants.includes(a) || a.kind === 'toyturret') return false;
  const p = antAt(s, a);
  if (s.cliffs && !boss(a) && by >= 20 && s.cliffs.some((c) => far(c, p) < TILE * 0.6)) {
    s.ants = s.ants.filter((o) => o !== a);
    if (a.carry) { s.candies += a.carry; tell(s, 'saved', p, { n: a.carry, left: s.candies }); }
    const n = ANTS[a.kind].sugar + 1; s.sugar += n; s.stats.popped += 1;
    tell(s, 'offEdge', p, { kind: a.kind, sugar: n });
    return true;
  }
  sendBack(s, a, by * (boss(a) ? 0.35 : 1), secs, up);
  return false;
}
/** A gust of wind. */
export function gust(s, a, by) {
  if (a.kind === 'tank') { if (!(a.flat > 0)) say(s, 'flat', a); a.flat = FLAT; a.busy = Math.max(a.busy ?? 0, 1.2); }
  return knock(s, a, by);
}
function toys(s, h) {
  for (const a of [...s.ants]) {
    for (const k of ['busy', 'peppy', 'flat', 'salted', 'planning', 'yawned', 'drawn', 'kicked', 'swept']) if (a[k] > 0) a[k] = Math.max(0, a[k] - h);
    if (a.slide) { a.slide.t -= h; if (a.slide.t <= 0) a.slide = null; }
    if (!toy(a) || a.busy > 0) continue;
    if (a.kind === 'mouse') {
      if (a.wind > 0) { a.wind -= h; if (a.wind <= 0) { a.wind = 0; a.stood = 0; say(s, 'rundown', a); } } else { a.stood = (a.stood ?? 0) + h; if (a.stood > (s.level.relay ? STATUE : SELF_WIND)) rewind(s, a); }
    }
    if (a.kind === 'mechanic' || (a.kind === 'mouse' && !still(a) && !s.level.relay)) {
      const p = antAt(s, a);
      for (const o of s.ants) if (o !== a && still(o) && far(antAt(s, o), p) < WIND_NEAR + (a.kind === 'mechanic' ? 14 : 0)) rewind(s, o);
    }
    if (ANTS[a.kind].march) { // sprinkles on every corner
      const rt = s.path.routes[a.route ?? 0], was = a.wasD ?? a.d; a.wasD = a.d;
      const i = rt.seg.findIndex((q, n) => n > 0 && n < rt.seg.length - 1 && (q - was) * (q - a.d) <= 0 && was !== a.d);
      if (i > 0 && Math.abs(a.d - was) < TILE && !s.sprinkles.some((q) => far(q, rt.points[i]) < 20)) { s.sprinkles.push({ x: rt.points[i].x, y: rt.points[i].y, t: SPILL }); tell(s, 'spilled', rt.points[i]); }
    } else if (!(a.peppy > 0)) {
      const p = antAt(s, a), q = s.sprinkles.find((o) => far(o, p) < 20);
      if (q && !(a.ate ??= []).includes(q)) { a.ate.push(q); a.peppy = PEPPY; }
    }
    if (a.kind === 'architect' && a.forts > 0 && a.dir > 0 && a.d > TILE * 1.5 && a.d < routeLength(s, a) - TILE * 2) {
      a.plan -= h;
      if (a.plan <= 0) { a.plan = BUILD_EVERY; a.forts -= 1; a.planning = 1; s.hatch = [...(s.hatch ?? []), { route: a.route, d: a.d }]; say(s, 'fort', a); }
    }
    if (a.kind === 'toyturret') {
      a.life = (a.life ?? FORT_LIFE) - h; a.cork = (a.cork ?? 1.5) - h;
      if (a.life <= 0) { say(s, 'fellApart', a); s.ants = s.ants.filter((o) => o !== a); continue; }
      const p = antAt(s, a), t = a.cork <= 0 && s.towers.filter((q) => !(q.dazed > 0) && far(q, p) < 170).sort((q, o) => far(q, p) - far(o, p))[0];
      if (t) { a.cork = CORK_EVERY; t.dazed = CORKED; a.aim = Math.atan2(t.y - p.y, t.x - p.x); tell(s, 'cork', t, { fx: p.x, fy: p.y }); }
    }
  }
}

// ---- Towers -------------------------------------------------------------------------------------------------
/** How far a tower's band is stretched, in tiles. */
export const wide = (t) => (t.pin ? far(t, t.pin) / TILE : 0);
export const canPin = (s, t, c, r) => t.kind === 'rubber' && !(t.c === c && t.r === r) && canBuildHere(s, c, r, 'rubber') && far(t, mid([c, r])) <= towerStats('rubber', t.level).range;
export function setPin(s, t, c, r) {
  const was = t.pin; t.pin = null;
  if (!canPin(s, t, c, r)) { t.pin = was; return false; }
  t.pin = mid([c, r]); t.cool = 0.3;
  tell(s, 'pinned', t.pin, { wide: wide(t), crosses: crossings(s, t, t.pin) });
  return true;
}
const side = (a, b, p) => Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
const crosses = (a, b, p, q) => side(a, b, p) !== side(a, b, q) && side(p, q, a) !== side(p, q, b);
/** How many times this band would cross the path. */
export function crossings(s, a, b) {
  let n = 0;
  for (const rt of s.path.routes) if (!rt.air) for (let i = 1; i < rt.points.length; i++) if (crosses(a, b, rt.points[i - 1], rt.points[i])) n++;
  return n;
}
/** The best place for the other pin. */
export function autoPin(s, t) {
  let best = null, most = 0;
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if (!canPin(s, t, c, r)) continue;
    const p = mid([c, r]), n = Math.min(3, crossings(s, t, p)) * (1 + far(t, p) / TILE * 0.35);
    if (n > most) { most = n; best = [c, r]; }
  }
  return best ? setPin(s, t, ...best) : false;
}
/** Put a picture card in one of a Program-Bot's three slots (no kind: the next one along). */
export function setCard(s, t, i, kind) {
  if (t.kind !== 'progbot') return false;
  t.cards = [...t.cards]; t.cards[i] = kind ?? CARD_KINDS[(CARD_KINDS.indexOf(t.cards[i]) + 1) % CARD_KINDS.length];
  tell(s, 'card', t, { kind: t.cards[i] });
  return t.cards[i];
}
/** What a new tower needs. */
export function fresh(t) { if (t.kind === 'progbot') Object.assign(t, { cards: ['shoot', 'spin', 'rest'], at: 0, key: 1, boost: 0 }); if (t.kind === 'domino') t.ready = true; }

/** Where along the path a domino stands: { route, d }. */
export function laneOf(s, t) {
  let best = null, near = Infinity;
  s.path.routes.forEach((rt, route) => { if (!rt.air && !(s.level.zap && route !== (s.small ? 1 : 0))) for (let d = 10; d < rt.length; d += 14) { const g = far(pointAt(s, d, route), t); if (g < near - 1) { near = g; best = { route, d }; } } });
  return best;
}
export const rowLong = (t) => (t.long ?? 4 + t.level);
/** Tip a row of dominoes over. */
export function tip(s, t, chain = null) {
  if (s.phase !== 'wave' || (!chain && !t.ready)) return false;
  if (!chain) t.ready = false;
  const lane = laneOf(s, t);
  t.fell = s.time;
  s.falls.push({ ...lane, t: 0, i: 0, n: rowLong(t) * 2, dmg: towerStats('domino', t.level).dmg * (chain ? 1.5 : 1), hit: new Set(), chain: chain ?? new Set([t.id]), by: t.id });
  tell(s, 'toppled', t, { chain: Boolean(chain) });
  return true;
}
function toppling(s, h) {
  for (const f of [...s.falls]) {
    f.t += h;
    while (f.i < f.n && f.t > f.i * 0.06) {
      const d = f.d - f.i * TILE / 2; f.i++;
      if (d < TILE * 0.5) { f.i = f.n; break; }
      const p = pointAt(s, d, f.route);
      for (const a of [...s.ants]) if (!f.hit.has(a.id) && far(antAt(s, a), p) < 32) { f.hit.add(a.id); a.busy = Math.max(a.busy ?? 0, boss(a) ? 0.4 : 1.1); hurtAnt(s, a, f.dmg); }
      for (const t of s.towers) if (t.kind === 'domino' && !f.chain.has(t.id) && far(t, p) < TILE * 1.3) { f.chain.add(t.id); tip(s, t, f.chain); }
    }
    if (f.i >= f.n && f.t > f.n * 0.06 + 0.5) { if (f.hit.size > 2) tell(s, 'flattened', pointAt(s, f.d, f.route), { n: f.hit.size }); s.falls = s.falls.filter((o) => o !== f); }
  }
}
const TRICKS = {
  progbot(s, t, st, near, h) {
    if (t.boost && !t.cards.includes('boost')) t.boost = 0;
    if (t.zip > 0) t.zip -= h;
    if (t.cool > 0) return;
    const card = t.cards[t.at % 3], same = t.was === card, power = (1 + BEAT_POWER * t.boost) * (same && card !== 'boost' && card !== 'rest' ? TIRED : 1), lit = t.boost;
    t.now = card; t.beat = s.time; t.was = card; t.at = (t.at + 1) % 3;
    t.key = card === 'rest' ? 1 : Math.max(0, t.key - UNWIND);
    t.cool = st.every / (0.45 + 0.55 * t.key) / (t.zip > 0 ? 1.35 : 1);
    if (card === 'boost') { t.boost = Math.min(2, t.boost + 1); return; }
    if (card === 'rest') return;
    t.boost = 0;
    const who = near(st.range * (card === 'shoot' ? 1 + 0.2 * lit : 0.76)).filter((a) => clearShot(s, t, a) || card === 'spin');
    if (!who.length) return;
    if (card === 'shoot') {
      const a = who.reduce((p, q) => (left(s, q) < left(s, p) ? q : p)), p = antAt(s, a);
      t.aim = Math.atan2(p.y - t.y, p.x - t.x);
      s.shots.push({ id: 2e7 + (s.botShots = (s.botShots ?? 0) + 1), kind: 'cannon', x: t.x, y: t.y - 24, target: a.id, dmg: st.dmg * power, speed: 480 });
      s.events.push({ type: 'shoot', kind: 'progbot', x: t.x, y: t.y, id: t.id });
    } else if (card === 'spin') { for (const a of who) hurtAnt(s, a, st.dmg * 0.42 * power); tell(s, 'spin', t, { range: st.range * 0.76, n: who.length }); } else {
      for (const a of who) if (!(a.kicked > 0)) { a.kicked = 3; if (!gust(s, a, 42 * power)) hurtAnt(s, a, 1.5 * power); }
      tell(s, 'gust', t, { range: st.range * 0.76, n: who.length });
    }
  },
  rubber(s, t, st, near) {
    if (t.cool > 0 || !t.pin) return;
    for (const a of s.ants) {
      const p = pointAt(s, a.d, a.route ?? 0), q = pointAt(s, a.d + a.dir * 9, a.route ?? 0);
      if (a.kind === 'toyturret' || a.slide || !crosses(t, t.pin, p, q)) continue;
      const w = wide(t), at = antAt(s, a);
      t.cool = st.every; t.twang = s.time; t.hitAt = { x: at.x, y: at.y };
      for (const o of [...s.ants]) if (far(antAt(s, o), at) < 36 && !(o.kicked > 0 && boss(o))) { o.kicked = 3; if (!knock(s, o, 26 + 30 * w, 0.45, true)) hurtAnt(s, o, st.dmg * (0.5 + 0.28 * w)); }
      tell(s, 'twang', at, { wide: w });
      return;
    }
  },
  bell(s, t, st, near) {
    if (t.cool > 0) return;
    t.cool = st.every;
    const who = near(st.range).filter((a) => !(a.yawned > 0));
    if (s.kitten) s.kitten.g = Math.max(0, s.kitten.g - HUSH * (0.7 + 0.3 * t.level));
    for (const a of who) { a.yawned = 5.5; a.busy = Math.max(a.busy ?? 0, boss(a) ? 0.4 : st.nap); hurtAnt(s, a, st.dmg); }
    if (who.length || s.kitten?.g) tell(s, 'ding', t, { range: st.range, n: who.length });
  },
  domino() {},
  drone(s, t, st) {
    t.over = s.towers.find((o) => o.id === t.over?.id) ?? null;
    if (t.cool > 0) return;
    const about = s.towers.filter((o) => far(o, t) <= st.range), bot = about.filter((o) => o.kind === 'progbot' && !(o.zip > 0)).sort((p, q) => p.key - q.key)[0], row = about.find((o) => o.kind === 'domino' && !o.ready && !o.stood);
    if (row) { row.ready = row.stood = true; t.over = row; t.cool = st.every; tell(s, 'stoodUp', row); return; }
    if (bot) { bot.key = 1; bot.zip = 5 + t.level; t.over = bot; t.cool = st.every; tell(s, 'zip', bot); return; }
    const a = s.ants.filter((o) => (o.kind === 'mouse' || o.kind === 'mechanic') && !still(o) && far(antAt(s, o), t) <= st.range)[0]; // pulls its key right out
    if (!a) return;
    t.cool = st.every; if (a.kind === 'mouse') { a.wind = 0; a.stood = 0; } else a.busy = 1.5; say(s, 'unkeyed', a); hurtAnt(s, a, st.dmg);
  },
  salt(s, t, st, near) {
    if (t.cool > 0) return;
    const a = near(st.range).filter((o) => !(o.salted > 0)).sort((p, q) => left(s, p) - left(s, q))[0];
    if (!a) return;
    t.cool = st.every;
    const p = pointAt(s, a.d + a.dir * 30, a.route ?? 0); t.aim = Math.atan2(p.y - t.y, p.x - t.x); t.shook = s.time;
    s.heaps = s.heaps.filter((q) => q.by !== t.id || s.heaps.filter((o) => o.by === t.id).length < 2 + t.level || q !== s.heaps.find((o) => o.by === t.id));
    s.heaps.push({ x: p.x, y: p.y, by: t.id, t: 9, left: st.uses, dps: st.dmg, met: new Set() });
    tell(s, 'salted', p);
  },
  magnet(s, t, st, near) {
    if (t.cool > 0) return;
    const who = near(st.range).filter((a) => METAL.has(a.kind) && !(a.drawn > 0));
    if (!who.length) return;
    t.cool = st.every; t.pull = s.time;
    for (const a of who) {
      let d = a.d, g = Infinity; // (as close to the magnet as the path goes, within its reach)
      for (let q = Math.max(8, a.d - 170); q < Math.min(routeLength(s, a) - 8, a.d + 170); q += 8) { const o = far(pointAt(s, q, a.route ?? 0), t) + Math.max(0, (q - a.d) * a.dir) * 0.4; if (o < g) { g = o; d = q; } }
      const from = antAt(s, a); a.d = d; a.slide = null; const to = antAt(s, a);
      a.slide = { dx: from.x - to.x, dy: from.y - to.y, t: 0.35, of: 0.35 }; a.drawn = 6; a.busy = Math.max(a.busy ?? 0, st.nap); a.sprung = a.sprung ?? false;
      hurtAnt(s, a, st.dmg);
    }
    tell(s, 'clonk', t, { n: who.length });
  },
};
/** How far it still has to go (there, and home again). */
const left = (s, a) => (a.dir > 0 ? 2 * routeLength(s, a) - a.d : a.d);
function helpers(s, h) {
  for (const t of s.towers) {
    if (!TOY_HELPERS.has(t.kind)) continue;
    if (t.dazed > 0) { t.dazed = Math.max(0, t.dazed - h); continue; }
    t.cool -= h;
    TRICKS[t.kind](s, t, towerStats(t.kind, t.level), (range) => s.ants.filter((a) => gap(s, antAt(s, a), t) <= reach(s, t, range)), h);
  }
  for (const q of s.heaps) {
    q.t -= h;
    for (const a of [...s.ants]) if (a.kind !== 'toyturret' && far(antAt(s, a), q) < 24) { a.salted = 0.2; if (!q.met.has(a.id)) { q.met.add(a.id); q.left -= 1; } hurtAnt(s, a, q.dps * h, 'dot'); }
  }
  if (s.heaps.length) s.heaps = s.heaps.filter((q) => q.t > 0 && q.left > 0);
}

// ---- The kitten, the lens, the drawbridges, the fuses and the marbles ------------------------------------------
/** A loud tower's just gone off. */
export function noise(s, t) {
  const k = s.kitten; if (!k || k.paw || s.level.dice || !LOUD[t.kind]) return;
  k.g += LOUD[t.kind]; k.loud = t.y;
  if (k.g >= WAKE) swat(s, t.y);
}
function swat(s, y, fur = false) {
  s.kitten.g = 0; s.kitten.paw = { y, t: 0, fur };
  tell(s, fur ? 'fur' : 'woke', s.kitten);
}
function kitten(s, h) {
  const k = s.kitten; if (!k) return;
  k.g = Math.max(0, k.g - FADE * h);
  const p = k.paw; if (!p) return;
  p.t += h;
  const q = (p.t - PAW_WARN) / PAW_SECS; if (q < 0) return;
  p.x = s.W * (1 - q); // (from the right, like a broom)
  for (const a of [...s.ants]) { const at = antAt(s, a); if (Math.abs(at.y - p.y) < 40 && at.x > p.x && !(a.swept > 0)) { a.swept = 4; if (!knock(s, a, PAW_BACK, 0.7, true)) hurtAnt(s, a, 3); } }
  if (!p.fur) for (const t of s.towers) if (Math.abs(t.y - p.y) < 30 && t.x > p.x && !(t.dazed > 0)) t.dazed = PAW_NAP;
  if (q >= 1) { k.paw = null; k.naps += 1; }
}
function rays(s, h) {
  s.tiny = Math.max(0, s.tiny - h);
  const z = s.level.zap;
  if (z && !s.small && s.wave === z.wave && s.waveT >= z.at) shrink(s);
  const l = s.lens;
  if (l) {
    l.rest = Math.max(0, l.rest - h);
    if (!s.tiny) l.heat = Math.max(0, l.heat + (HEATS - FAN_COOL * s.towers.filter((t) => t.kind === 'fan' && far(t, l) < 135).length) * h);
    if (l.heat >= HOT) { l.heat = 0; s.tiny = TINY_SECS; tell(s, 'zapped', l); }
  }
  for (const f of s.fuses ?? []) if (f.lit > 0) { f.lit = Math.max(0, f.lit - h); if (!f.lit) { f.turns = 0; s.tiny = TINY_SECS; tell(s, 'zapped', f); } }
  for (const b of s.draws ?? []) { b.up = Math.max(0, b.up - h); b.rest = Math.max(0, b.rest - h); }
  if (s.level.spark && Math.floor(s.waveT / s.level.spark) > (s.sparks ?? 0)) { s.sparks = Math.floor(s.waveT / s.level.spark); const run = s.ants.filter(still); for (const a of run) rewind(s, a); tell(s, 'spark', { x: s.W / 2, y: s.H / 2 }, { n: run.length }); }
}
/** ZAP! Everybody and everything is button-sized. */
function shrink(s) {
  s.small = true;
  for (const a of s.ants) if (a.route === 0) {
    const from = antAt(s, a), L = s.path.routes[1].length; let d = 0, g = Infinity;
    for (let q = 0; q < L; q += 10) { const o = far(pointAt(s, q, 1), from); if (o < g) { g = o; d = q; } }
    a.route = 1; a.d = d; a.slide = null; const to = antAt(s, a); a.slide = { dx: from.x - to.x, dy: from.y - to.y, t: 0.8, of: 0.8, up: true }; a.busy = 1.6;
  }
  for (const q of s.queue) q.route = 1;
  s.sugar += s.level.zap.gift;
  tell(s, 'shrunk', { x: s.W / 2, y: s.H / 2 }, { sugar: s.level.zap.gift });
}
function rolling(s, h) {
  for (const m of s.marbles) {
    if ((m.wait -= h) > 0) continue;
    m.d -= 150 * h; const p = pointAt(s, Math.max(0, m.d), m.route); m.x = p.x; m.y = p.y;
    for (const a of [...s.ants]) if (!m.hit.has(a.id) && far(antAt(s, a), m) < 28) { m.hit.add(a.id); if (!knock(s, a, 50)) hurtAnt(s, a, 13); }
  }
  if (s.marbles.length) s.marbles = s.marbles.filter((m) => m.d > 0);
}

/** Something on the table to tap: says what happened, or false if there's nothing there. */
export function poke(s, x, y) {
  const p = { x, y }, on = s.phase === 'wave';
  for (const f of s.fuses ?? []) if (!f.out && far(f, p) < 40) {
    if (!f.lit) return 'fuseCold';
    f.turns += 1; tell(s, 'twist', f, { left: FUSE_TURNS - f.turns });
    if (f.turns >= FUSE_TURNS) { f.lit = 0; f.out = true; s.sugar += FUSE_PAYS; tell(s, 'fuseOut', f, { sugar: FUSE_PAYS, left: s.fuses.filter((q) => !q.out).length }); }
    return 'fuse';
  }
  if (s.lens && far(s.lens, p) < 52) { if (!on) return 'lensCold'; if (s.lens.rest > 0) return 'puffed'; s.lens.rest = BLOW_REST; s.lens.heat = Math.max(0, s.lens.heat - BLOW); tell(s, 'blew', s.lens); return 'blew'; }
  for (const b of s.level.zap && !s.small ? [] : s.draws ?? []) if (far(b, p) < 32) {
    if (!on) return 'drawIdle'; if (b.up > 0 || b.rest > 0) return 'drawRest';
    b.up = DRAW_SECS; b.rest = DRAW_REST;
    for (const a of [...s.ants]) if (far(antAt(s, a), b) < TILE * 0.95 && !knock(s, a, DRAW_BACK, 0.6, true)) hurtAnt(s, a, 4);
    tell(s, 'drawUp', b); return 'draw';
  }
  for (const b of s.bonus ?? []) if (b.ready && far(b, p) < 40) { if (!on) return 'dominoIdle'; tip(s, b); return 'domino'; }
  const q = s.sprinkles?.find((o) => far(o, p) < 26);
  if (q) { s.sprinkles = s.sprinkles.filter((o) => o !== q); s.sugar += 1; tell(s, 'sweptUp', q, { sugar: 1 }); return 'sweep'; }
  if (s.kitten && far(s.kitten, p) < 60) return 'kitten';
  return false;
}

// ---- The clock --------------------------------------------------------------------------------------------------
export function toyTime(s, h) {
  if (!s.level.toy) return;
  toys(s, h);
  for (const f of s.hatch ?? []) { s.spare(s, 'toyturret', f.route, f.d); }
  s.hatch = null;
  kitten(s, h); rays(s, h); rolling(s, h); toppling(s, h); helpers(s, h);
  for (const q of s.sprinkles) q.t -= h;
  if (s.sprinkles.length) s.sprinkles = s.sprinkles.filter((q) => q.t > 0);
  if (s.furAt?.length && s.waveT > s.furAt[0] && s.ants.length && !s.kitten.paw) { s.furAt.shift(); const a = s.ants[Math.floor(s.ants.length / 2)]; swat(s, antAt(s, a).y, true); }
}
/** Everything a new wave needs (and the dice). */
export function newGame(s, any) {
  if (!s.level.toy) return;
  s.sparks = 0;
  for (const t of s.towers) if (t.kind === 'domino') { t.ready = true; t.stood = false; }
  if (s.fuses && s.wave % 2 === 0) { const f = s.fuses.find((q) => !q.out); if (f) { f.lit = FUSE_SECS; f.turns = 0; tell(s, 'fuseLit', f); } }
  if (!s.level.dice) return;
  const roll = () => Math.floor(any() * 6), a = roll(); let b = roll(); if (a === b) b = (b + 1) % 6;
  s.dice = [a, b]; s.tilt = 0; s.closed = null; s.bonus = []; s.furAt = null;
  for (const d of s.dice) {
    const what = DICE[d];
    if (what === 'tilt') s.tilt = 1;
    if (what === 'ruler') { s.closed = Math.floor(any() * s.level.paths.length); for (const q of s.queue) if (q.route === s.closed) q.route = undefined; }
    if (what === 'dominoes') s.level.paths.forEach((_, route) => { const p = pointAt(s, s.path.routes[route].length * 0.62, route); s.bonus.push({ id: 3e7 + route, kind: 'domino', level: 1, long: 9, ready: true, x: p.x, y: p.y }); });
    if (what === 'kitten') s.furAt = [7, 15, 23];
    if (what === 'marbles') for (let i = 0; i < 5; i++) { const route = i % s.level.paths.length; s.marbles.push({ route, wait: 6 + i * 4, d: s.path.routes[route].length - TILE, x: -99, y: -99, hit: new Set(), color: i }); }
    if (what === 'sugar') s.sugar += 18;
  }
  tell(s, 'dice', { x: s.W / 2, y: s.H / 2 }, { dice: s.dice });
}
/** A wave's over. */
export function tidyUp(s) {
  if (!s.level.toy) return;
  s.falls = []; s.heaps = []; s.marbles = []; s.sprinkles = []; s.bonus = []; s.tiny = 0; s.tilt = 0; s.closed = null; s.furAt = null;
  for (const t of s.towers) { t.dazed = 0; t.zip = 0; t.boost = 0; t.key = t.key == null ? t.key : 1; t.over = null; }
  for (const f of s.fuses ?? []) f.lit = 0;
  if (s.kitten) { s.kitten.g = 0; s.kitten.paw = null; }
  if (s.lens) s.lens.heat = 0;
}
