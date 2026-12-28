// Sugar Ants, The Backwards Harvest: a night full of sleepwalkers (pure, no DOM).
// round.js calls in here; the levels are in arc7.js.
//
//   Nobody gets popped. Everybody's asleep, and their hp is how sleepy they are. At nothing, they
//   wake up, have a good stretch, and wander off home to bed.
//   Close together, they hold hands in a conga line, and that's harder to wake.
//   Pajama Foxes slip under the first pillow, and want five more minutes. Moflins hum: the ones
//   round them walk quicker, and anybody only just woken nods off again (not in the sunshine, or
//   by the toast). Rewind Sloths start at the basket with a candy and walk home backwards. Snoring
//   Bees blow Zzz bubbles that send towers to sleep. Echo Dinos carry a copy of a tower you built,
//   and that kind of tower hardly bothers them.
//   A ray of dawn comes in at the edge, and mirrors turn it. Anybody in it gets warm, and wakes.
import { TILE, antAt, canBuildHere, gap, hurtAnt, reach, routeLength, towerStats } from './round.js';

export const YAWN = 2.2, NOD = 0.5, NODS = 2;                         // seconds of stretching; how sleepy a hum leaves you; how many times it can
export const LINK = 44, LINKED = 0.62;                                 // how near is holding hands; how much gets through then
export const HUM = 86, HUMMED = 1.45;
export const FIVE = 1.8, AGAIN = 0.55;                                 // five more minutes (seconds, really)
export const RIPPLE = 210;                                             // how fast a cock-a-doodle-doo goes
export const SNIFF = 0.74, TOASTY = 2;                                 // toast: how slowly they go by; the sugar you get for breakfast
export const BEAM = 28, SUN = 5.2, GLOW = 0.22;                // how wide the ray is; how warm; how much a better mirror adds
export const PUFF_EVERY = 4.6, PUFF_FAR = 230, PUFF_SPEED = 46, LULL = 7;
export const ECHO_LATE = 2, ECHO_SHY = 0.2, ECHO_MOST = 5;
export const COMFY = 1.5;                                              // on a pillow, it's easier to wake somebody
export const STOMP = 46, STOMP_DMG = 13, MAMA_SPEED = 120, TRIP = 40;
export const DAWN = 16;                                                // the big bell
/** Towers that this file does the work for. */
export const DREAM_HELPERS = new Set(['rooster', 'pillow', 'sunmirror', 'toast', 'pedestal']);

const tell = (s, type, p, more = {}) => s.events.push({ type, x: p.x, y: p.y, ...more });
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const mid = ([c, r]) => ({ c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
export const asleep = (a) => a.woke == null;

// ---- Setting up ----------------------------------------------------------------------------------------
export function openNight(s, turned) {
  const L = s.level;
  Object.assign(s, { ripples: [], zzz: [], copies: [], thrown: [], home: [], echoed: [], hedges: [], bell: null, mama: null, held: 0, nightT: 0 });
  if (L.sun) { const a = turned(L.sun.at), b = turned([L.sun.at[0] + L.sun.dir[0], L.sun.at[1] + L.sun.dir[1]]); s.sun = { at: a, dir: [b[0] - a[0], b[1] - a[1]] }; }
  const keep = (cell) => { const k = cell.join(); s.rocks.add(k); s.rockList = s.rockList.filter((q) => q.join() !== k); };
  for (const [c, r, turn] of L.hedges ?? []) { const at = turned([c, r]); keep(at); s.hedges.push({ ...mid(at), turn, hedge: true }); }
  if (L.bell) { const at = turned(L.bell.at); keep(at); s.bell = { ...mid(at), n: 0, need: L.bell.need, at: -9 }; }
  if (L.mama) {
    const pts = L.mama.path.map(turned), points = pts.map(mid), n = Math.max(Math.abs(pts[1][0] - pts[0][0]), Math.abs(pts[1][1] - pts[0][1]));
    for (let i = 0; i <= n; i++) { const cell = [0, 1].map((k) => pts[0][k] + Math.sign(pts[1][k] - pts[0][k]) * i); if (!s.path.keys.has(cell.join())) keep(cell); }
    s.mama = { from: points[0], to: points[1], long: far(...points), t: L.mama.first, d: null, met: new Set() };
  }
  if (L.unsteal) { s.held = s.candies; s.candies = 0; }
}
/** A new tower: mirrors point themselves somewhere useful, and echoes remember it. */
export function tuckIn(s, t) {
  t.born = s.wave;
  if (t.kind === 'sunmirror') t.turn = [0, 1].map((turn) => ({ turn, n: lit(s, { c: t.c, r: t.r, turn }) })).sort((a, b) => b.n - a.n)[0].turn;
}
/** Somebody new wanders in. */
export function bedtime(s, a) {
  a.shield = 0; a.links = 0;
  if (a.kind === 'echodino') a.echo = s.echoed.shift() ?? 'rooster';
  if (a.kind === 'sloth' || backwards(s)) {
    a.dir = -1; a.d = routeLength(s, a); a.rewind = true;
    if (s.held > 0) { s.held -= 1; a.carry = 1; } else if (s.candies > 0) { s.candies -= 1; a.carry = 1; tell(s, 'unpicked', antAt(s, a), { left: s.candies }); }
  }
}
/** Is this wave going the wrong way? */
export const backwards = (s) => Boolean(s.level.flip && s.wave % 2 === 0 && s.wave > 0);

// ---- Sunshine ------------------------------------------------------------------------------------------------
/** Is the moon in the way? */
export const eclipsed = (s) => { const e = s.level.eclipse; return Boolean(e && s.phase === 'wave' && s.nightT % (e.on + e.off) >= e.on); };
/** Where the ray goes: { points, cells, mirrors }. extra: a mirror that isn't there yet. */
export function rayOf(s, extra = null) {
  if (!s.sun) return null;
  let [c, r] = s.sun.at, [dc, dr] = s.sun.dir; const p0 = mid([c, r]), points = [{ x: p0.x - dc * TILE / 2, y: p0.y - dr * TILE / 2 }], cells = [], met = [], seen = new Set();
  while (c >= 0 && r >= 0 && c < s.cols && r < s.rows) {
    const k = [c, r, dc, dr].join(); if (seen.has(k)) break; seen.add(k); cells.push([c, r]);
    const m = extra?.c === c && extra?.r === r ? extra : s.hedges.find((h) => h.c === c && h.r === r) ?? s.towers.find((t) => t.kind === 'sunmirror' && t.c === c && t.r === r && !(t.lull > 0));
    if (m) { points.push(mid([c, r])); met.push(m); [dc, dr] = m.turn ? [dr, dc] : [-dr, -dc]; }
    c += dc; r += dr;
  }
  const [lc, lr] = cells.at(-1), e = mid([lc, lr]); points.push({ x: e.x + dc * TILE / 2, y: e.y + dr * TILE / 2 });
  return { points, cells, mirrors: met };
}
/** How many squares of path are in the sun? */
export function lit(s, extra = null) { const q = rayOf(s, extra); return q ? new Set(q.cells.map((c) => c.join()).filter((k) => s.path.keys.has(k))).size : 0; }
/** Turn a mirror. */
export function turnMirror(s, m) { m.turn = m.turn ? 0 : 1; m.turnedAt = s.time; tell(s, 'mirror', m); return m.turn; }
const nearRay = (ray, p) => { for (let i = 1; i < ray.points.length; i++) { const a = ray.points[i - 1], b = ray.points[i], w = b.x - a.x, h = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * w + (p.y - a.y) * h) / (w * w + h * h || 1))); if (far(p, { x: a.x + w * k, y: a.y + h * k }) < BEAM) return true; } return false; };
function sunshine(s, h) {
  const ray = !eclipsed(s) && rayOf(s); s.shade = eclipsed(s);
  for (const a of s.ants) a.sunny = Boolean(ray && nearRay(ray, antAt(s, a)));
  if (!ray) return;
  const warm = SUN * (1 + GLOW * ray.mirrors.reduce((n, m) => n + (m.level ? m.level - 1 : 0), 0));
  for (const a of [...s.ants]) if (a.sunny && asleep(a)) rouse(s, a, warm * h, 'sunmirror');
}

// ---- Waking up ---------------------------------------------------------------------------------------------------
/** Make somebody a bit less sleepy. by: what kind of tower did it. */
export function rouse(s, a, n, by = null) {
  if (!asleep(a) || a.five > 0 || !s.ants.includes(a)) return false;
  if (a.links && !(a.hug > 0) && by !== 'mama') n *= LINKED;
  if (a.hug > 0) n *= COMFY;
  if (a.echo && a.echo === by) { n *= ECHO_SHY; if (!(a.shrug > 0)) { a.shrug = 2.5; tell(s, 'sameAgain', antAt(s, a), { kind: by }); } }
  a.hp -= n; if (by !== 'sunmirror' && by !== 'toast') a.hit = 0.15;
  if (a.hp > 0) return true;
  if (a.kind === 'jamfox' && !a.again) { a.again = true; a.five = FIVE; a.hp = a.max * AGAIN; tell(s, 'fiveMore', antAt(s, a)); return true; }
  a.hp = 0; a.woke = 0; tell(s, 'awake', antAt(s, a), { kind: a.kind });
  if (s.bell && s.bell.n < s.bell.need) { s.bell.n += 1; if (s.bell.n === s.bell.need) tell(s, 'bellReady', s.bell); }
  return true;
}
/** Candy doesn't do anything here: only waking up counts. (how: 'home' when somebody wide awake goes home) */
export const dreamHit = (s, a, dmg, how) => { if (how === 'home') return dmg; rouse(s, a, dmg); return 0; };
/** Off home, wide awake. */
function goHome(s, a, treat) {
  const p = antAt(s, a); s.home.push({ x: p.x, y: p.y, kind: a.kind, id: a.id, t: 0, dir: p.x < s.W / 2 ? -1 : 1 });
  if (treat) { s.sugar += TOASTY; tell(s, 'breakfast', p, { sugar: TOASTY }); }
  hurtAnt(s, a, 1e6, 'home');
}
/** Not going anywhere just now? */
export const dozing = (a) => !asleep(a) || a.hug > 0 || a.five > 0 || a.tumble > 0;
export function drift(s, a) { return (a.humming ? HUMMED : 1) * (a.sniff ? SNIFF : 1); }

const toasty = (s) => s.towers.filter((t) => t.kind === 'toast' && !(t.lull > 0));
function sleepers(s, h) {
  const fans = toasty(s), hums = s.ants.filter((a) => a.kind === 'moflin' && asleep(a) && !a.sunny && !(a.hug > 0)), at = new Map(s.ants.map((a) => [a, antAt(s, a)]));
  for (const a of s.ants) for (const k of ['hug', 'five', 'shrug', 'tumble', 'slip']) if (a[k] > 0) a[k] = Math.max(0, a[k] - h);
  for (const a of s.ants) { if (a.slide) { a.slide.t -= h; if (a.slide.t <= 0) a.slide = null; } }
  const line = s.ants.filter((a) => asleep(a) && !(a.hug > 0) && a.kind !== 'snorebee');
  for (const a of [...s.ants]) {
    const p = at.get(a), smell = fans.some((t) => gap(s, p, t) <= reach(s, t)), hum = hums.some((m) => m !== a && far(at.get(m), p) < HUM);
    a.links = line.includes(a) ? line.filter((o) => o !== a && far(at.get(o), p) < LINK).length : 0;
    a.sniff = smell; a.humming = hum && a.kind !== 'moflin' && asleep(a);
    if (asleep(a)) { if (a.kind === 'snorebee') puff(s, a, p, h); continue; }
    if (smell || a.sunny) { a.woke += h; if (a.woke > 0.6) goHome(s, a, smell); continue; }
    if (hum && (a.nods ?? 0) < NODS && a.kind !== 'moflin') { a.nods = (a.nods ?? 0) + 1; a.woke = null; a.hp = a.max * NOD; tell(s, 'nodded', p); continue; }
    a.woke += h; if (a.woke > YAWN) goHome(s, a, false);
  }
  for (const q of s.home) q.t += h; if (s.home.length) s.home = s.home.filter((q) => q.t < 2.4);
}

// ---- Zzz -------------------------------------------------------------------------------------------------------------
function puff(s, a, p, h) {
  if (a.hug > 0 || a.sunny) return;
  a.puff = (a.puff ?? PUFF_EVERY * 0.5) + h; if (a.puff < PUFF_EVERY) return;
  const to = s.towers.filter((t) => !(t.lull > 0) && far(t, p) < PUFF_FAR && !s.zzz.some((z) => z.to === t.id)).sort((x, y) => far(x, p) - far(y, p))[0]; if (!to) return;
  a.puff = 0; s.zzz.push({ id: (s.zzzN = (s.zzzN ?? 0) + 1), x: p.x, y: p.y - 16, to: to.id, t: 0 }); tell(s, 'snore', p);
}
function bubbles(s, h) {
  for (const t of s.towers) if (t.lull > 0) { t.lull = Math.max(0, t.lull - h); if (!t.lull) tell(s, 'towerUp', t); }
  for (const z of [...s.zzz]) {
    const t = s.towers.find((o) => o.id === z.to), drop = () => { s.zzz = s.zzz.filter((o) => o !== z); }; z.t += h;
    if (!t) { drop(); continue; }
    if (toasty(s).some((f) => gap(s, z, f) <= reach(s, f))) { drop(); tell(s, 'zzzPop', z, { toast: true }); continue; }
    const g = far(z, t); if (g < 14) { drop(); t.lull = LULL; tell(s, 'lulled', t); continue; }
    z.x += (t.x - z.x) / g * PUFF_SPEED * h; z.y += (t.y - z.y) / g * PUFF_SPEED * h;
  }
}

// ---- Towers ---------------------------------------------------------------------------------------------------------------
const next = (s, a) => (a.dir > 0 ? 2 * routeLength(s, a) - a.d : a.d);
/** A pedestal heard that. It does the very same, a bit later. */
function heard(s, t, kind) {
  for (const p of s.towers) if (p.kind === 'pedestal' && p !== t && !(p.lull > 0) && !(p.busy > 0) && far(p, t) <= towerStats('pedestal', p.level).range) { p.busy = towerStats('pedestal', p.level).every; s.copies.push({ by: p.id, kind, level: Math.min(t.level, p.level + 1), t: 2 }); tell(s, 'listening', p); }
}
const TRICKS = {
  rooster(s, t, st) {
    if (!s.ants.some((a) => asleep(a) && gap(s, antAt(s, a), t) <= reach(s, t, st.range))) return false;
    s.ripples.push({ x: t.x, y: t.y, r: 8, far: reach(s, t, st.range), dmg: st.dmg, met: new Set(), by: 'rooster', echo: t.kind === 'pedestal' }); t.rang = s.time; tell(s, 'cockadoodle', t, { echo: t.kind === 'pedestal' }); return true;
  },
  pillow(s, t, st) {
    const a = s.ants.filter((o) => asleep(o) && !(o.hug > 0) && !(o.five > 0) && !(o.slip > 0) && !s.thrown.some((q) => q.to === o.id) && gap(s, antAt(s, o), t) <= reach(s, t, st.range)).sort((p, q) => (q.kind === 'moflin') - (p.kind === 'moflin') || next(s, p) - next(s, q))[0]; if (!a) return false;
    const p = antAt(s, a); t.aim = Math.atan2(p.y - t.y, p.x - t.x); t.rang = s.time;
    s.thrown.push({ x: t.x, y: t.y - 14, fx: t.x, fy: t.y - 14, to: a.id, tx: p.x, ty: p.y, t: 0, dmg: st.dmg, nap: st.nap, echo: t.kind === 'pedestal' }); tell(s, 'flump', t); return true;
  },
};
function towers(s, h) {
  for (const t of s.towers) {
    if (t.busy > 0) t.busy = Math.max(0, t.busy - h);
    if (t.lull > 0) continue;
    const st = towerStats(t.kind, t.level); t.cool = Math.max(0, t.cool - h);
    if (t.kind === 'toast') { for (const a of [...s.ants]) if (asleep(a) && gap(s, antAt(s, a), t) <= reach(s, t, st.range)) rouse(s, a, st.dmg * h, 'toast'); continue; }
    if (!TRICKS[t.kind] || t.cool > 0) continue;
    if (TRICKS[t.kind](s, t, st)) { t.cool = st.every; heard(s, t, t.kind); }
  }
  for (const q of [...s.copies]) {
    q.t -= h; if (q.t > 0) continue;
    s.copies = s.copies.filter((o) => o !== q); const t = s.towers.find((o) => o.id === q.by); if (t) TRICKS[q.kind](s, t, towerStats(q.kind, q.level));
  }
  for (const q of s.ripples) {
    q.r += RIPPLE * h; for (const a of [...s.ants]) if (!q.met.has(a.id) && far(antAt(s, a), q) <= q.r) { q.met.add(a.id); rouse(s, a, q.dmg, q.by); }
  }
  s.ripples = s.ripples.filter((q) => q.r < q.far);
  for (const q of [...s.thrown]) {
    const a = s.ants.find((o) => o.id === q.to); if (a) { const p = antAt(s, a); q.tx = p.x; q.ty = p.y; }
    q.t += h / 0.45; const k = Math.min(1, q.t); q.x = q.fx + (q.tx - q.fx) * k; q.y = q.fy + (q.ty - q.fy) * k - Math.sin(k * Math.PI) * 46; if (k < 1) continue;
    s.thrown = s.thrown.filter((o) => o !== q); if (!a || !asleep(a)) continue;
    if (a.kind === 'jamfox' && !a.slipped) { a.slipped = true; a.slip = 1.2; tell(s, 'slipped', q); continue; }
    a.hug = q.nap; tell(s, 'caughtSoft', q); rouse(s, a, q.dmg, 'pillow');
  }
}

// ---- Mama Dino --------------------------------------------------------------------------------------------------------------
/** Where she is: { x, y, dir }, or null. */
export const mamaAt = (s, d = s.mama?.d) => { const m = s.mama; if (!m || d == null) return null; const k = d / m.long; return { x: m.from.x + (m.to.x - m.from.x) * k, y: m.from.y + (m.to.y - m.from.y) * k, dir: Math.sign(m.to.x - m.from.x) || 1 }; };
function stomping(s, h) {
  const m = s.mama; if (!m) return;
  if (m.d == null) { const was = m.t; m.t -= h; if (was > 3 && m.t <= 3) tell(s, 'rumble', m.from); if (m.t <= 0) { m.d = -TILE; m.met = new Set(); m.t = s.level.mama.every; tell(s, 'mama', m.from); } return; }
  m.d += MAMA_SPEED * h; const p = mamaAt(s);
  for (const a of [...s.ants]) if (!m.met.has(a.id) && asleep(a) && far(antAt(s, a), p) < STOMP) {
    m.met.add(a.id); a.tumble = 0.4; const from = antAt(s, a); if (!(a.hug > 0)) a.d = Math.max(0, Math.min(routeLength(s, a), a.d - a.dir * TRIP)); const to = antAt(s, a); a.slide = { dx: from.x - to.x, dy: from.y - to.y, up: true, t: 0.4, of: 0.4 }; tell(s, 'stomp', p); rouse(s, a, STOMP_DMG, 'mama');
  }
  for (const t of s.towers) if (t.lull > 0 && far(t, p) < TILE * 1.6) t.lull = 0.01;
  if (m.d > m.long + TILE) m.d = null;
}

// ---- Tapping ----------------------------------------------------------------------------------------------------------------------
/** Something in the dark to tap. Says what happened, or false. */
export function tapNight(s, x, y) {
  const p = { x, y }, z = s.zzz.filter((q) => far(q, p) < 34).sort((a, b) => far(a, p) - far(b, p))[0];
  if (z) { s.zzz = s.zzz.filter((o) => o !== z); s.sugar += 1; tell(s, 'zzzPop', z, { sugar: 1 }); return 'zzz'; }
  const h = s.hedges.find((q) => far(q, p) < TILE * 0.62); if (h) { turnMirror(s, h); return 'hedge'; }
  const t = s.towers.find((q) => q.lull > 0 && far(q, p) < TILE * 0.62); if (t) { t.lull = 0; tell(s, 'towerUp', t, { tap: true }); return 'woke'; }
  if (s.bell && far(s.bell, p) < TILE * 0.8) {
    if (s.bell.n < s.bell.need) return 'bellSoon'; if (s.phase !== 'wave') return 'bellLater';
    s.bell.n = 0; s.bell.at = s.time; tell(s, 'dawnBell', s.bell); s.ripples.push({ x: s.bell.x, y: s.bell.y, r: 10, far: Math.hypot(s.W, s.H), dmg: DAWN, met: new Set(), by: 'bell', big: true }); return 'bell';
  }
  return false;
}

// ---- The clock ---------------------------------------------------------------------------------------------------------------------------
export function dreamTime(s, h) {
  if (!s.level.dream) return;
  s.nightT += h; const dark = s.shade; sunshine(s, h); if (s.shade && !dark) tell(s, 'eclipse', { x: s.W / 2, y: s.H / 2 });
  sleepers(s, h); bubbles(s, h); towers(s, h); stomping(s, h);
}
/** Everything a new wave needs. */
export function newDusk(s) {
  if (!s.level.dream) return;
  s.nightT = 0; if (s.mama) { s.mama.d = null; s.mama.t = s.level.mama.first; }
  if (backwards(s)) tell(s, 'rewind', { x: s.W / 2, y: s.H / 2 });
  if (s.level.echoes) {
    s.echoed = s.towers.filter((t) => t.born === s.wave - 1 - ECHO_LATE).slice(0, ECHO_MOST).map((t) => t.kind); const end = s.queue.at(-1)?.at ?? 0;
    s.echoed.forEach((_, i) => s.queue.push({ kind: 'echodino', at: end * (i + 1) / (s.echoed.length + 1), route: 0 })); s.queue.sort((a, b) => a.at - b.at);
    if (s.echoed.length) tell(s, 'echoes', { x: s.W / 2, y: s.H / 2 }, { n: s.echoed.length });
  }
}
/** A wave's over. */
export function clearNight(s) {
  if (!s.level.dream) return;
  Object.assign(s, { ripples: [], zzz: [], copies: [], thrown: [], shade: false }); for (const t of s.towers) { t.lull = 0; t.busy = 0; }
  if (s.held && s.wave >= s.waves) { s.candies += s.held; s.held = 0; }
}

// ---- A robot that builds (for the tests) -----------------------------------------------------------------------------------------------------
export function dreamBuild(s, build, upgrade) {
  const L = s.level, plan = L.plan, lane = s.path.cells.map(mid), k = s.hedges.length; s.botN ??= 0;
  if (k) { let best = -1, how = 0; for (let m = 0; m < 1 << k; m++) { s.hedges.forEach((q, i) => { q.turn = (m >> i) & 1; }); const n = lit(s); if (n > best) { best = n; how = m; } } s.hedges.forEach((q, i) => { q.turn = (how >> i) & 1; }); }
  for (let go = 0; go < 40 && s.towers.length < (L.most ?? 13); go++) {
    const kind = plan[s.botN % plan.length], range = towerStats(kind, 1).range, now = kind === 'sunmirror' ? lit(s) : 0; let best = null, most = kind === 'sunmirror' ? 1.5 : 0.4;
    const spots = kind === 'sunmirror' ? (rayOf(s)?.cells ?? []) : Array.from({ length: s.cols * s.rows }, (_, i) => [i % s.cols, Math.floor(i / s.cols)]);
    for (const [c, r] of spots) {
      if (!canBuildHere(s, c, r, kind)) continue; const p = mid([c, r]); let n = 0;
      if (kind === 'sunmirror') n = Math.max(lit(s, { c, r, turn: 0 }), lit(s, { c, r, turn: 1 })) - now;
      else {
        for (const q of lane) if (far(q, p) <= range) n += 1 + (s.mama && kind === 'pillow' && Math.abs((q.x - s.mama.from.x) * (s.mama.to.y - s.mama.from.y) - (q.y - s.mama.from.y) * (s.mama.to.x - s.mama.from.x)) / s.mama.long < TILE ? 2 : 0);
        for (const t of s.towers) { if (t.kind === kind && far(t, p) < 100) n *= 0.72; if (kind === 'pedestal' && ['rooster', 'pillow'].includes(t.kind) && far(t, p) <= range) n *= 1.5; if (kind === 'toast' && far(t, p) <= range) n *= 1.12; }
      }
      if (n > most) { most = n; best = [c, r]; }
    }
    if (!best) { s.botN += 1; continue; }
    if (!build(s, kind, ...best)) break; s.botN += 1;
  }
  for (let go = 0; go < 20; go++) { const t = [...s.towers].filter((q) => q.level < 3).sort((a, b) => a.level - b.level || (a.kind === 'sunmirror') - (b.kind === 'sunmirror') || a.id - b.id)[0]; if (!t || (s.towers.length < 5 && s.wave < 2) || !upgrade(s, t)) break; }
}
