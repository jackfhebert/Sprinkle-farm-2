// Sugar Ants, The Grand Orchestra of the Cracked Moon: music, and what happens when it stops (pure, no DOM).
// round.js calls in here; the levels are in arc9.js.
//
//   Everybody who comes along is out of tune. Fill them up with music, and they get their colours
//   back and dance off home.
//   There's a beat. A Metronome Drum-Tower lets every tower near it hear the beat: they all play
//   right on it, and that's worth double. You can tap along too (only ever a bonus).
//   Notes come in four colours. A Volume-Gobbler Sponge soaks up one colour, but two at once burst it.
//   Mute Moths wash the colour out of the tiles they flutter over. A tower on a washed-out tile can
//   hardly be heard, till a Bell-Clapper rings the colour back.
//   Two Tuning-Forks make a humming string. Walk into one, and you're plucked back two tiles,
//   four times at most: after that, they've learnt to duck.
//   (Broken-String Spiders snip them. Tap a snipped one to tie it up again.)
import { TILE, antAt, canBuildHere, gap, hurtAnt, reach, routeLength, towerStats } from './round.js';
import { around, mid } from './layout.js';

export const HUES = ['cherry', 'lemon', 'sky', 'grape'];
/** The All-Star Bandstand's six acts. */
export const STARS = {
  ants: { name: 'Symphony Ants', say: 'Three quick notes for whoever\'s in front', hue: 'cherry', every: 1, dmg: 1.35 },
  bees: { name: 'Brass Bees', say: 'TOOT! Hits a whole row of them', hue: 'lemon', every: 1.25, dmg: 1 },
  foxes: { name: 'Kazoo Foxes', say: 'Giggles slow everybody down', hue: 'grape', every: 1.15, dmg: 0.45 },
  pirates: { name: 'Steel-Drum Pirates', say: 'A note that bounces along four of them', hue: 'sky', every: 1.2, dmg: 0.8 },
  tardis: { name: 'Triangle Tardigrades', say: 'Ting! Heard from ever so far away', hue: 'lemon', every: 1.5, dmg: 1.9, far: 1.7 },
  dinos: { name: 'Cymbal Dinos', say: 'CRASH! Everybody stops. Spiders drop their scissors', hue: 'cherry', every: 2.3, dmg: 0.9 },
};
export const STAR_KEYS = Object.keys(STARS);
/** Towers that this file does the work for. */
export const SONG_HELPERS = new Set(['crew', 'drum', 'lens', 'band', 'clapper', 'fork']);
export const GOLD = 2, GROOVE = 1.5, NEAR_ENOUGH = 0.2;       // on the beat; after you tap along; how near the beat a tap has to be (seconds)
export const FAINT = 0.35, WASHED = 9, FLUTTER = 60;           // how loud a washed-out tower is; how long a tile stays that way; how wide a moth is
export const SOAKED = 0.16, CHORD = 1.6, TOGETHER = 1.3;       // sponges: one colour; two; how close together they have to be
export const PLUCK = 112, PLUCK_REST = 1.6, DUCKS = 4, SNIPPED = 9, SNIP_SECS = 0.9;
export const BLOCK_REACH = 92, BLOCK_DMG = 3.4, RAY_DMG = 2.2;
export const CLAP_REST = 6, CLAP_FAR = 235, CLAP_DMG = 9, BOTH = 0.7;
export const FOG_EVERY = 1.5, HUSH_GIFT = 34, HARMONY = 0.08, WIRE_PAY = 6;
const BARS = 10;                                                  // how many beats till Clacksworth changes his mind

const tell = (s, type, p, more = {}) => s.events.push({ type, x: p.x, y: p.y, ...more });
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const centre = (s) => ({ x: s.W / 2, y: s.H / 2 });
export const tempoOf = (s) => s.level.tempo ?? 0.8;
/** How far through this beat we are (0..1). */
export const phase = (s) => (s.song.t + 1e-9) / tempoOf(s) % 1;
/** How much of the colour is back: 0 (sepia) to 4 (all of it). Only on boards that start washed out. */
export const channels = (s) => (!s.level.sepia ? 4 : s.phase === 'won' ? 4 : Math.min(4, Math.floor((s.phase === 'wave' ? s.wave - 1 : s.wave) * 4 / Math.max(1, s.waves - 1))));
/** Which instruments you can hear by now. */
export const layersOf = (s) => (s.level.sounds ?? []).slice(0, s.phase === 'won' ? 99 : s.phase === 'wave' ? s.wave - 1 : s.wave);

// ---- Setting up ----------------------------------------------------------------------------------------
export function openSong(s, turned) {
  const L = s.level;
  s.song = { t: 0, beat: 0, hit: false, groove: 0, tapped: -1, washed: new Map(), cuts: new Map(), cool: new Map(), encore: [], fx: [], rings: [], beetles: [], blocks: [], claws: [], mood: null, fogT: 0, hue: null };
  const keep = (cell) => { const k = cell.join(); s.rocks.add(k); s.rockList = s.rockList.filter((q) => q.join() !== k); return { c: cell[0], r: cell[1], ...mid(s, ...cell) }; };
  const flips = (s.flipX ? 1 : 0) + (s.flipY ? 1 : 0) + (s.tall ? 1 : 0); s.song.spin = flips % 2 ? -1 : 1;
  if (L.lamp) s.song.moon = keep(turned(L.lamp));
  for (const at of L.beetles ?? []) s.song.beetles.push({ ...keep(turned(at)), turn: 0 });
  for (const [c, r, hue] of L.blocks ?? []) s.song.blocks.push({ ...keep(turned([c, r])), hue, on: false, at: -9 });
  // (they start pointing any old way, but never the best one)
  s.song.beetles.forEach((b, i) => { b.turn = (i * 2 + s.levelIndex + (s.seed ?? 0)) % 6; }); if (s.song.blocks.length && aimed(s) > s.song.blocks.length / 2) for (const b of s.song.beetles) b.turn = (b.turn + 3) % 6;
  for (const at of L.claws ?? []) s.song.claws.push({ ...keep(turned(at)), rest: 0, at: -9 });
  if (L.podium) s.song.podium = keep(turned(L.podium));
  for (const at of L.arches ?? []) keep(turned(at));
}
/** Which towers are for sale? (Some levels bring them in one at a time.) */
export const songKinds = (s) => (s.level.song && s.level.unlock ? s.level.only.filter((k) => (s.level.unlock[k] ?? 0) <= (s.phase === 'build' ? s.wave + 1 : s.wave)) : null);
/** And which musicians? */
export const starsOf = (s) => (s.level.stars ?? STAR_KEYS).filter((k) => (s.level.starsAt?.[k] ?? 0) <= (s.phase === 'build' ? s.wave + 1 : s.wave));

/** A new tower. */
export function tuneUp(s, t) {
  if (t.kind === 'band') { const all = starsOf(s), n = (k) => s.towers.filter((q) => q !== t && q.star === k).length; t.star = [...all].sort((a, b) => n(a) - n(b) || all.indexOf(a) - all.indexOf(b))[0]; }
  if (t.kind === 'fork') t.to = partners(s, t)[0]?.id ?? null;
}
/** The next act, please. */
export function nextStar(s, t) { const all = starsOf(s); t.star = all[(all.indexOf(t.star) + 1) % all.length]; t.cool = Math.max(t.cool, 0.6); tell(s, 'nextAct', t); return t.star; }

// ---- Strings ---------------------------------------------------------------------------------------------
const partners = (s, t) => s.towers.filter((q) => q !== t && q.kind === 'fork' && far(q, t) <= reach(s, t) + 1).sort((a, b) => far(a, t) - far(b, t));
const tie = (a, b) => (a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`);
/** Every string: { key, a, b, cut (seconds left till it mends itself) }. */
export function strings(s) {
  const out = new Map();
  for (const a of s.towers) {
    if (a.kind !== 'fork') continue; let b = s.towers.find((q) => q.id === a.to && q.kind === 'fork');
    if (!b) { a.to = null; if (s.towers.some((q) => q.to === a.id)) continue; b = partners(s, a)[0]; if (!b) continue; a.to = b.id; }
    const key = tie(a, b); if (!out.has(key)) out.set(key, { key, a, b, cut: s.song.cuts.get(key) ?? 0 });
  }
  return [...out.values()];
}
/** Tie it to another fork. */
export function nextFork(s, t) { const all = partners(s, t); if (all.length < 2) return false; const i = all.findIndex((q) => q.id === t.to); t.to = all[(i + 1) % all.length].id; tell(s, 'tied9', t); return true; }
/** How far p is from the line a to b. */
export function off(p, a, b) { const w = b.x - a.x, h = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * w + (p.y - a.y) * h) / (w * w + h * h || 1))); return far(p, { x: a.x + w * k, y: a.y + h * k }); }
const wide = (a) => (a.kind === 'echo9' ? 0.35 : 1);
function plucking(s, h) {
  const L = s.song;
  for (const [k, v] of L.cuts) if (v > h) L.cuts.set(k, v - h); else { L.cuts.delete(k); }
  for (const [k, v] of L.cool) if (v > h) L.cool.set(k, v - h); else L.cool.delete(k);
  for (const g of strings(s)) {
    if (g.cut || L.cool.has(g.key) || (hushed(s, g.a) && hushed(s, g.b))) continue;
    for (const a of [...s.ants]) {
      if (a.plucked > 0 || (a.twangs ?? 0) >= DUCKS || a.kind === 'spider9') continue; const p = antAt(s, a); if (off(p, g.a, g.b) > 11) continue;
      const st = towerStats('fork', Math.max(g.a.level, g.b.level)); a.plucked = PLUCK_REST; a.twangs = (a.twangs ?? 0) + 1; L.cool.set(g.key, st.every); g.a.twang = g.b.twang = s.time;
      const d = Math.max(0, Math.min(routeLength(s, a), a.d - a.dir * PLUCK * wide(a))); a.d = d; const q = antAt(s, a); a.boing = { dx: p.x - q.x, dy: p.y - q.y, t: 0.4 }; tell(s, 'plucked', p); sing(s, a, st.dmg, null); break;
    }
  }
}

// ---- Colour going, and coming back ---------------------------------------------------------------------------
export const isWashed = (s, c, r) => s.song.washed.has(`${c},${r}`);
export const hushed = (s, t) => isWashed(s, t.c, t.r);
export const loudness = (s, t) => (hushed(s, t) ? FAINT : 1);
function wash(s, p, r, secs) {
  const C = Math.ceil(r / TILE) + 1, [c0, r0] = s.comb ? near(s, p) : [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];
  for (let c = c0 - C; c <= c0 + C; c++) for (let q = r0 - C; q <= r0 + C; q++) { if (c < 0 || q < 0 || c >= s.cols || q >= s.rows || far(mid(s, c, q), p) > r) continue; const k = `${c},${q}`; if ((s.song.washed.get(k) ?? 0) < secs) s.song.washed.set(k, secs); }
}
const near = (s, p) => { let best = [0, 0], d = Infinity; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const m = mid(s, c, r), q = Math.abs(m.x - p.x) + Math.abs(m.y - p.y); if (q < d) { d = q; best = [c, r]; } } return best; };
function ringBack(s, p, r) { let n = 0; for (const k of [...s.song.washed.keys()]) { const [c, q] = k.split(',').map(Number); if (far(mid(s, c, q), p) <= r) { s.song.washed.delete(k); n += 1; } } return n; }
/** The silence: it comes all at once, and after that it creeps back from the edges. */
function hush(s) {
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) s.song.washed.set(`${c},${r}`, Infinity);
  s.sugar += HUSH_GIFT; tell(s, 'hush', centre(s), { sugar: HUSH_GIFT });
}
function creep(s, h) {
  for (const [k, v] of s.song.washed) if (v !== Infinity) { if (v <= h) s.song.washed.delete(k); else s.song.washed.set(k, v - h); }
  if (!s.level.hush || s.wave < s.level.hush) return;
  s.song.fogT += h; if (s.song.fogT < FOG_EVERY) return; s.song.fogT = 0;
  const free = []; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (!isWashed(s, c, r)) { const n = around(s, c, r).filter(([x, y]) => x < 0 || y < 0 || x >= s.cols || y >= s.rows || s.song.washed.get(`${x},${y}`) === Infinity).length; if (n) free.push([n, c, r]); }
  if (free.length) { free.sort((a, b) => b[0] - a[0] || (a[1] * 7 + a[2] * 13 + s.song.beat) % 11 - (b[1] * 7 + b[2] * 13 + s.song.beat) % 11); s.song.washed.set(`${free[0][1]},${free[0][2]}`, Infinity); }
}

// ---- Playing somebody a tune ------------------------------------------------------------------------------------
function sing(s, a, dmg, hue) { const L = s.level; if (L.harmony) dmg *= 1 + HARMONY * new Set(s.towers.map((t) => t.star).filter(Boolean)).size; s.song.hue = hue; hurtAnt(s, a, dmg); s.song.hue = null; }
/** (round.js asks: how much of that gets through?) */
export function songHit(s, a, dmg) {
  const hue = s.song.hue ?? 'plain';
  if (s.song.mood === 'piano') dmg *= 1.4;
  if (a.kind === 'gobbler') {
    a.heard ??= {}; a.heard[hue] = s.time; const two = Object.entries(a.heard).some(([k, at]) => k !== hue && s.time - at <= TOGETHER);
    if (two) { if (!(s.time - a.chord < 0.6)) { a.chord = s.time; tell(s, 'chord', antAt(s, a)); } return dmg * CHORD; }
    a.swell = Math.min(1, (a.swell ?? 0) + 0.12); if (!(s.time - a.soaked < 1.6)) { a.soaked = s.time; tell(s, 'soak', antAt(s, a), { hue }); } return dmg * SOAKED;
  }
  if (a.kind === 'echo9' && phase(s) > 0.5) return dmg * 0.5; // (he's conducting against the beat)
  return dmg;
}
/** All in tune! Off they dance. */
export function encore(s, a, p) { s.song.encore.push({ x: p.x, y: p.y, kind: a.kind, id: a.id, t: 0 }); if (a.kind === 'gobbler') tell(s, 'burst9', p); }

// ---- The beat -------------------------------------------------------------------------------------------------------
const drumBy = (s, t) => s.towers.find((d) => d.kind === 'drum' && d !== t && !hushed(s, d) && gap(s, d, t) <= reach(s, d));
export const onTheBeat = (s, t) => t.kind !== 'drum' && Boolean(drumBy(s, t));
/** A tower's ready to play. Should it wait for the beat? (And how good is it going to be?) */
export function beatHold(s, t) {
  const groove = s.song.groove > 0 ? GROOVE : 1; t.golden = groove;
  if (hushed(s, t) || !onTheBeat(s, t)) return false;
  if (!s.song.hit) return true;
  t.golden = GOLD * groove; t.goldAt = s.time; return false;
}
/** Tap along: right on the beat is a groove (everybody plays better for two beats). It never does any harm. */
export function tapDrum(s, t = null) {
  const k = phase(s) * tempoOf(s), early = tempoOf(s) - k, n = early < k ? s.song.beat + 1 : s.song.beat, p = t ?? centre(s); if (t) t.boom = s.time;
  if (Math.min(k, early) > NEAR_ENOUGH) { tell(s, 'offBeat', p); return 'nearly'; }
  if (n === s.song.tapped) return 'again'; s.song.tapped = n; s.song.groove = 2.6 * tempoOf(s); tell(s, 'perfect', p); return 'perfect';
}

const TRICKS = {
  crew(s, t, st) { const a = front(s, t, reach(s, t)); if (!a) return false; note(s, t, a, null, 'net'); sing(s, a, st.dmg, null); return true; },
  drum(s, t, st) { s.song.rings.push({ x: t.x, y: t.y, r: 10, far: reach(s, t), hue: 'lemon' }); t.boom = s.time; for (const a of within(s, t, reach(s, t))) sing(s, a, st.dmg, null); return true; },
  lens(s, t, st) {
    const all = within(s, t, reach(s, t)).sort((a, b) => ahead(s, a) - ahead(s, b)); if (!all.length) return false; t.rang = s.time;
    HUES.forEach((hue, i) => { const a = all[i] ?? all[i % all.length]; note(s, t, a, hue, 'beam'); if (s.ants.includes(a)) sing(s, a, st.dmg * (all[i] ? 1 : 0.4), hue); }); return true;
  },
  clapper(s, t, st) {
    const r = reach(s, t), all = within(s, t, r), gone = ringBack(s, t, r); if (!all.length && !gone) return false; t.rang = s.time; s.song.rings.push({ x: t.x, y: t.y, r: 10, far: r, hue: 'sky' });
    for (const a of all) sing(s, a, st.dmg * (a.kind === 'mutemoth' ? 3 : 1), null); tell(s, 'bong', t, { n: gone }); return true;
  },
  band(s, t, st) {
    const q = STARS[t.star], r = reach(s, t, st.range * (q.far ?? 1)), all = within(s, t, r); if (!all.length) return false; const dmg = st.dmg * q.dmg, a = front(s, t, r), p = antAt(s, a); t.rang = s.time; t.aim = Math.atan2(p.y - t.y, p.x - t.x);
    if (t.star === 'ants') { for (let i = 0; i < 3; i++) s.song.fx.push({ kind: 'note', hue: q.hue, x: t.x, y: t.y - 12, to: a.id, tx: p.x, ty: p.y, t: -i * 0.09, of: 0.3 }); sing(s, a, dmg, q.hue); }
    else if (t.star === 'bees') { const end = { x: t.x + Math.cos(t.aim) * r * 1.15, y: t.y + Math.sin(t.aim) * r * 1.15 }; s.song.fx.push({ kind: 'toot', hue: q.hue, x: t.x, y: t.y, tx: end.x, ty: end.y, t: 0, of: 0.35 }); for (const o of [...s.ants]) if (off(antAt(s, o), t, end) < 27) sing(s, o, dmg, q.hue); }
    else if (t.star === 'foxes') { s.song.rings.push({ x: t.x, y: t.y, r: 10, far: r, hue: q.hue }); for (const o of all) { o.giggle = 1.7; sing(s, o, dmg, q.hue); } }
    else if (t.star === 'pirates') { let from = t, left = [...all], o = a; for (let i = 0; i < 4 && o; i++) { const at = antAt(s, o); s.song.fx.push({ kind: 'note', hue: q.hue, x: from.x, y: from.y - 10, to: o.id, tx: at.x, ty: at.y, t: -i * 0.12, of: 0.25 }); left = left.filter((z) => z !== o); sing(s, o, dmg * 0.88 ** i, q.hue); from = at; o = left.sort((m, n) => far(antAt(s, m), at) - far(antAt(s, n), at))[0]; } }
    else if (t.star === 'tardis') { const big = [...all].sort((m, n) => n.hp - m.hp)[0]; note(s, t, big, q.hue, 'ting'); sing(s, big, dmg, q.hue); }
    else { s.song.rings.push({ x: t.x, y: t.y, r: 10, far: r, hue: q.hue, crash: true }); tell(s, 'crash9', t); for (const o of all) { o.stun = o.kind === 'echo9' ? 0.2 : 0.7; if (o.kind === 'spider9' && !o.brave) { o.brave = true; tell(s, 'startled', antAt(s, o)); } sing(s, o, dmg, q.hue); } }
    return true;
  },
};
const within = (s, t, r) => s.ants.filter((a) => gap(s, antAt(s, a), t) <= r);
const ahead = (s, a) => (a.dir > 0 ? 2 * routeLength(s, a) - a.d : a.d);
const front = (s, t, r) => within(s, t, r).sort((a, b) => ahead(s, a) - ahead(s, b))[0];
function note(s, t, a, hue, kind) { const p = antAt(s, a); t.aim = Math.atan2(p.y - t.y, p.x - t.x); t.rang = s.time; s.song.fx.push({ kind, hue, x: t.x, y: t.y - 12, to: a.id, tx: p.x, ty: p.y, t: 0, of: kind === 'beam' ? 0.3 : 0.25 }); }
function players(s, h) {
  for (const t of s.towers) {
    if (!SONG_HELPERS.has(t.kind) || t.kind === 'fork') continue; const st = towerStats(t.kind, t.level); t.cool -= h * (t.kind === 'clapper' ? 1 : loudness(s, t)); if (t.cool > 0) continue;
    if (t.kind === 'drum' || t.kind === 'crew' ? !s.song.hit : beatHold(s, t)) continue; if (t.kind === 'drum' || t.kind === 'crew') { t.golden = s.song.groove > 0 ? GROOVE : 1; if (t.kind === 'crew' && onTheBeat(s, t) && !hushed(s, t)) { t.golden *= GOLD; t.goldAt = s.time; } }
    st.dmg *= t.golden; if (TRICKS[t.kind](s, t, st)) t.cool = st.every * (t.star ? STARS[t.star].every : 1); else if (t.golden >= GOLD) t.goldAt = -9;
  }
}

// ---- The prism beetles ---------------------------------------------------------------------------------------------------
/** Where a beetle's four rays go: [{ hue, from, to, cells, block }]. */
export function raysOf(s, b) {
  return HUES.map((hue, i) => {
    const way = ((b.turn + i * s.song.spin) % 6 + 6) % 6, cells = []; let at = [b.c, b.r], block = null;
    for (let n = 0; n < 24; n++) { at = around(s, ...at)[way]; const [c, r] = at; if (c < 0 || r < 0 || c >= s.cols || r >= s.rows) break; cells.push(at); block = s.song.blocks.find((q) => q.c === c && q.r === r) ?? null; if (block || s.song.beetles.some((q) => q.c === c && q.r === r) || (s.song.moon?.c === c && s.song.moon.r === r)) break; }
    const end = cells.at(-1); return { hue, cells, block, from: { x: b.x, y: b.y }, to: end ? mid(s, ...end) : { x: b.x, y: b.y } };
  });
}
/** How many note blocks have their own colour on them? */
export const aimed = (s) => new Set(s.song.beetles.flatMap((b) => raysOf(s, b)).filter((q) => q.block?.hue === q.hue).map((q) => q.block)).size;
export function turnBeetle(s, b) { b.turn = (b.turn + 1) % 6; b.at = s.time; const was = s.song.blocks.filter((q) => q.on).length; light(s); const now = s.song.blocks.filter((q) => q.on).length; tell(s, 'beetle', b, { more: now > was }); return now; }
function light(s) { const on = new Set(s.song.beetles.flatMap((b) => raysOf(s, b)).filter((q) => q.block?.hue === q.hue).map((q) => q.block)); for (const q of s.song.blocks) q.on = on.has(q); }
function prisms(s, h) {
  if (!s.song.beetles.length) return; light(s);
  for (const b of s.song.beetles) for (const q of raysOf(s, b)) for (const a of [...s.ants]) if (off(antAt(s, a), q.from, q.to) < 15) sing(s, a, RAY_DMG * h, q.hue);
  if (s.song.hit) for (const q of s.song.blocks) if (q.on) { q.at = s.time; for (const a of within(s, q, BLOCK_REACH)) sing(s, a, BLOCK_DMG, q.hue); }
}

// ---- Clacksworth's claws ---------------------------------------------------------------------------------------------------
export function clap(s, claw) {
  if (claw.rest > 0) return 'resting'; claw.rest = CLAP_REST; claw.at = s.time; const both = s.song.claws.some((q) => q !== claw && s.time - q.at < BOTH), p = both ? centre(s) : claw, r = both ? Math.hypot(s.W, s.H) : CLAP_FAR;
  s.song.rings.push({ x: p.x, y: p.y, r: 12, far: r, hue: both ? 'lemon' : 'cherry', big: true }); ringBack(s, p, r);
  for (const a of within(s, p, r)) { a.d = Math.max(0, Math.min(routeLength(s, a), a.d - a.dir * TILE * 0.7 * wide(a))); sing(s, a, CLAP_DMG * s.level.tough * 0.5, null); }
  tell(s, 'clap', p, { both }); return both ? 'both' : 'clap';
}
/** Something to tap. Says what happened, or false. */
export function tapSong(s, x, y) {
  const p = { x, y }, L = s.song, claw = L.claws.find((q) => far(q, p) < TILE * 0.8); if (claw) return clap(s, claw);
  const b = L.beetles.find((q) => far(q, p) < TILE * 0.62); if (b) { turnBeetle(s, b); return 'beetle'; }
  const g = strings(s).find((q) => q.cut && far({ x: (q.a.x + q.b.x) / 2, y: (q.a.y + q.b.y) / 2 }, p) < 32); if (g) { L.cuts.delete(g.key); tell(s, 'retied', p); return 'retied'; }
  if (L.podium && far(L.podium, p) < TILE * 0.7) return tapDrum(s);
  return false;
}

// ---- Everybody walking about ------------------------------------------------------------------------------------------------------
/** Off-Beat Static-Crabs: step, wait, double-jump, wait. */
const HOPS = [1.2, 0.05, 2.5, 0.25];
export const hopping = (s) => s.song.beat % 4 === 2;
export const songStop = (s, a) => a.stun > 0 || a.snip > 0;
export function songPace(s, a) {
  let k = a.giggle > 0 ? (a.kind === 'echo9' ? 0.8 : 0.52) : 1;
  if (a.kind === 'staticcrab') k *= HOPS[s.song.beat % 4];
  if (a.kind === 'mutemoth' && a.led) k *= 1.3;
  return k * ({ forte: 1.35, piano: 0.62 }[s.song.mood] ?? 1);
}
function walkers(s, h) {
  const boss = s.ants.find((a) => a.kind === 'echo9'), wires = s.ants.some((a) => a.kind === 'spider9') ? strings(s).filter((g) => !g.cut) : [];
  for (const a of [...s.ants]) {
    for (const k of ['stun', 'giggle', 'plucked', 'snip']) if (a[k] > 0) a[k] = Math.max(0, a[k] - h); if (a.boing) { a.boing.t -= h; if (a.boing.t <= 0) a.boing = null; }
    if (a.swell) a.swell = Math.max(0, a.swell - h * 0.05);
    if (a.kind === 'mutemoth') { const p = antAt(s, a); wash(s, p, FLUTTER, WASHED); a.led = Boolean(boss && far(antAt(s, boss), p) < 170); }
    if (a.kind === 'spider9' && !a.brave && !(a.snip > 0)) {
      if (a.at) { s.song.cuts.set(a.at, SNIPPED); a.at = null; a.full = s.time; tell(s, 'snipped9', antAt(s, a)); continue; }
      const p = antAt(s, a), g = wires.find((q) => off(p, q.a, q.b) < 26); if (g && !(s.time - a.full < 1.5)) { a.at = g.key; a.snip = SNIP_SECS; }
    }
    if (a.kind === 'echo9') { const p = antAt(s, a); wash(s, p, 96, WASHED * 0.7); if (s.song.hit && s.song.beat % 9 === 0 && s.spare && s.ants.length < 60) { for (const d of [-26, 26]) { const m = s.spare(s, 'mutemoth', a.route, Math.max(4, a.d + d)); if (m) m.dir = a.dir; } tell(s, 'conducted', p); } }
  }
}

// ---- The clock --------------------------------------------------------------------------------------------------------------------------
function count(s, h) {
  const L = s.song; L.t += h; const n = Math.floor((L.t + 1e-9) / tempoOf(s)); L.hit = n !== L.beat; L.beat = n; if (L.groove > 0) L.groove = Math.max(0, L.groove - h);
  if (L.hit) {
    s.events.push({ type: 'beat9', n, layers: layersOf(s).length, quiet: Boolean(s.level.hush && s.wave >= s.level.hush && s.song.washed.size > s.cols * s.rows * 0.6) });
    for (const t of s.towers) if (t.cool > 0 && t.cool <= tempoOf(s) * 0.5 && !hushed(s, t) && onTheBeat(s, t)) t.cool = 0; // (near enough: it plays on the beat)
  }
  for (const q of L.encore) q.t += h; L.encore = L.encore.filter((q) => q.t < 1.5); for (const q of L.fx) q.t += h; L.fx = L.fx.filter((q) => q.t < q.of);
  for (const q of L.rings) q.r += (q.big ? 520 : 300) * h; L.rings = L.rings.filter((q) => q.r < q.far); for (const c of L.claws) c.rest = Math.max(0, c.rest - h);
}
export function songRest(s, dt) { let left = dt; while (left > 1e-9) { const h = Math.min(1 / 60, left); left -= h; count(s, h); } if (s.song.beetles.length) light(s); }
export function songTime(s, h) {
  count(s, h);
  if (s.level.conduct && s.song.hit) { const k = Math.floor(s.song.beat / BARS) % 4, mood = [null, 'piano', null, 'forte'][k]; if (mood !== s.song.mood) { s.song.mood = mood; if (mood) tell(s, 'mood', s.song.podium ?? centre(s), { mood }); } }
  if (s.level.wires && s.song.hit && s.song.beat % WIRE_PAY === 0) for (const g of strings(s)) if (!g.cut) { s.sugar += 1; tell(s, 'humming', { x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 }); }
  creep(s, h); walkers(s, h); players(s, h); prisms(s, h); plucking(s, h);
}
/** Everything a new wave needs. */
export function newSong(s) {
  if (s.level.hush === s.wave) hush(s); s.song.mood = null; for (const c of s.song.claws) c.rest = 0;
}
/** A wave's over: everything that's washed out gets its colour back (but not the big silence). */
export function clearSong(s) {
  const L = s.song; for (const [k, v] of L.washed) if (v !== Infinity) L.washed.delete(k); L.cuts.clear(); L.cool.clear(); L.mood = null;
  const now = layersOf(s); if (s.level.sounds?.[s.wave - 1]) tell(s, 'layer', centre(s), { name: s.level.sounds[s.wave - 1], n: s.wave, of: s.level.sounds.length, had: now.length });
}

// ---- A robot that builds (for the tests) -----------------------------------------------------------------------------------------------------
export function songBuild(s, build, upgrade) {
  const L = s.level, plan = L.plan, lane = s.path.cells.map(([c, r]) => mid(s, c, r)), k = s.song.beetles.length; s.botN ??= 0; const kinds = songKinds(s) ?? L.only;
  if (k && !s.botAimed) { s.botAimed = true; for (const b of s.song.beetles) { let best = -1, how = 0; for (let n = 0; n < 6; n++) { b.turn = n; const q = aimed(s); if (q > best) { best = q; how = n; } } b.turn = how; } }
  for (let go = 0; go < 60 && s.towers.length < (L.crowd ?? 14); go++) {
    const [kind, star] = plan[s.botN % plan.length].split(':'); if (!kinds.includes(kind) || (star && !starsOf(s).includes(star))) { s.botN += 1; continue; }
    const range = towerStats(kind, 1).range, forks = s.towers.filter((t) => t.kind === 'fork'), alone = forks.find((t) => !strings(s).some((g) => g.a === t || g.b === t)); let best = null, most = 0.4;
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
      if (!canBuildHere(s, c, r, kind)) continue; const p = mid(s, c, r); let n = 0;
      if (kind === 'fork') { const by = alone && far(alone, p) <= range ? alone : null; if (alone && !by) continue; n = by ? 1 + lane.filter((q) => off(q, by, p) < 24).length * 4 - far(by, p) / 200 : lane.filter((q) => far(q, p) < 90).length / 4 + (forks.length ? Math.min(3, Math.min(...forks.map((f) => far(f, p))) / 90) : 0); if (by && lane.filter((q) => off(q, by, p) < 24).length > 3) n = 9; }
      else {
        for (const q of lane) if (far(q, p) <= range) n += 1; if (star === 'tardis') n = 3 + n / 3;
        for (const t of s.towers) { const d = far(t, p); if (t.kind === kind && t.star === star && d < 110) n *= 0.72; if (kind === 'drum' && t.kind !== 'drum' && d <= range) n *= 1.3; if (kind === 'drum' && t.kind === 'drum' && d < 200) n *= 0.4; if (t.kind === 'drum' && d <= towerStats('drum', t.level).range) n *= 1.7; if (kind === 'clapper' && d <= range) n *= t.kind === 'clapper' ? 0.5 : 1.2; }
      }
      if (n > most) { most = n; best = [c, r]; }
    }
    if (!best) { s.botN += 1; continue; }
    const t = build(s, kind, ...best); if (!t) break; if (star) t.star = star; s.botN += 1;
  }
  for (let go = 0; go < 20; go++) { const t = [...s.towers].filter((q) => q.level < 3).sort((a, b) => a.level - b.level || (a.kind === 'fork') - (b.kind === 'fork') || a.id - b.id)[0]; if (!t || (s.towers.length < 6 && s.wave < 3) || !upgrade(s, t)) break; }
}
