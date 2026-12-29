// Sugar Ants, everybody together: simple rules for boards where characters and towers from different adventures meet
// (pure, no DOM). A level with plain: true uses these; round.js calls in here. The levels are in extras.js, and what's
// special about playing the other side is in swap.js.
//
//   Everybody just walks the path. Nobody needs painting, sorting or steering here: any tower works on anybody.
//   The towers from Act 0 that work the same everywhere (lollipops, cannons, caramel...) are left to round.js.
//   Every other tower does one simple thing, from WORKS:
//     zap    one hit on whoever's in front          few    hits a few at once
//     spin   hits everybody close by                nap    stops a few of them for a moment
//     back   sends a few of them back               slow   everybody close by goes slower
//     glow   hits on anybody close by count more    boost  towers close by work faster, or hit harder
//     sugar  makes a little sugar now and then
import { ANTS, MAX_LEVEL, TOWERS, antAt, gap, isUnder, towerStats } from './round.js';

export const NAP_REST = 3.2;    // nobody can be stopped again this soon after a stop
export const BACK_REST = 4;     // ...or sent back again this soon
export const BOSS_NAP = 0.35;   // the big ones only stop for this much of it

/** What each tower does here: { does, ...its numbers }. Anything left out comes from TOWERS. tint: the colour of what it throws. */
export const WORKS = Object.freeze({
  // Act 0's odds and ends.
  wafer: { does: 'nap', say: 'They stop to nibble it', range: 74, every: 4.2, nap: 0.8, catch: 2, dmg: 0 },
  lantern: { does: 'glow', say: 'Lights them up, and hits count more', range: 100, more: 0.3 },
  umbrella: { does: 'boost', say: 'Shade! Towers next to it work a bit faster', range: 92, quick: 0.18 },
  gate: { does: 'nap', say: 'Clunk! It stops one for a while', range: 74, every: 5, nap: 2.2, catch: 1, dmg: 0 },
  cookie: { does: 'nap', say: 'They stop for a snack', range: 110, every: 4.6, nap: 1.5, catch: 3, dmg: 0 },
  sign: { does: 'back', say: 'Points a few the wrong way', range: 88, every: 4.6, push: 90, catch: 2, dmg: 0 },
  // 1. The Wax Tax.
  guard: { does: 'nap', say: 'Ant knights stop whoever\'s in front', range: 100, every: 2.6, nap: 1.4, catch: 1, dmg: 7 },
  net: { does: 'nap', say: 'Catches a few in a sticky net', range: 130, every: 3.2, nap: 1.1, catch: 3, dmg: 2 },
  lamp: { does: 'glow', say: 'So warm! Hits count more in its light', range: 120, more: 0.35 },
  snipper: { does: 'zap', say: 'Snip snip! A quick hit on one', range: 108, every: 0.95, dmg: 6, tint: 'lime' },
  shield: { does: 'back', say: 'They bounce right off it', range: 80, every: 2, push: 58, catch: 1, dmg: 5 },
  boombox: { does: 'slow', say: 'A lullaby: everybody slows down', range: 118, slow: 0.62 },
  // 2. The Midnight Tailors.
  spot: { does: 'nap', say: 'Anyone in the light freezes', range: 128, every: 3, nap: 1.5, catch: 2, dmg: 1 },
  vent: { does: 'back', say: 'Whoosh! Blows a few back', range: 90, every: 2.6, push: 50, catch: 4, dmg: 3 },
  curtain: { does: 'nap', say: 'They all stop and clap', range: 96, every: 5, nap: 1.7, catch: 6, dmg: 0 },
  decoybox: { does: 'nap', say: 'They stop to open it. Surprise!', range: 86, every: 3.8, nap: 2, catch: 1, dmg: 6 },
  button: { does: 'few', say: 'Pings buttons at two at once', range: 122, every: 1.1, dmg: 4, catch: 2, tint: 'sky' },
  yarn: { does: 'back', say: 'Rolls a ball of wool at them', range: 104, every: 3, push: 64, catch: 3, dmg: 8 },
  popcorn: { does: 'few', say: 'POP POP POP! Hits three at once', range: 108, every: 1.2, dmg: 3.2, catch: 3, tint: 'lemon' },
  scarecrow: { does: 'back', say: 'Boo! Back they go', range: 94, every: 3.4, push: 84, catch: 3, dmg: 2 },
  firefly: { does: 'few', say: 'Fireflies find two at once', range: 150, every: 1.1, dmg: 4, catch: 2, tint: 'lime' },
  thread: { does: 'few', say: 'Ties four together. One tug, and they all feel it', range: 112, every: 1.7, dmg: 3.8, catch: 4, tint: 'bubblegum' },
  // 3. The Saltwater Postal Service.
  clam: { does: 'nap', say: 'Snaps shut on one', range: 82, every: 3, nap: 1.4, catch: 1, dmg: 14 },
  swirl: { does: 'spin', say: 'They all spin round and round', range: 84, every: 1.3, dmg: 3.4 },
  anchor: { does: 'nap', say: 'A big hug for the toughest one', range: 120, every: 3.4, nap: 1.8, catch: 1, dmg: 15, big: true },
  octo: { does: 'few', say: 'Stamp, stamp, stamp! Three at once', range: 98, every: 1.3, dmg: 4, catch: 3, tint: 'grape' },
  horn: { does: 'back', say: 'TOOT! Makes a few jump back', range: 132, every: 3.2, push: 56, catch: 4, dmg: 4 },
  bubble: { does: 'back', say: 'Floats two of them back', range: 112, every: 2.8, push: 100, catch: 2, dmg: 5 },
  postcannon: { does: 'zap', say: 'Posts a parcel, right at one', range: 150, every: 1.5, dmg: 12, tint: 'peanut' },
  lighthouse: { does: 'glow', say: 'Shines on them, and hits count more', range: 150, more: 0.25 },
  cocoa: { does: 'boost', say: 'Hot cocoa! Towers close by work faster', range: 104, quick: 0.25 },
  // 4. The Toybox Coup.
  progbot: { does: 'zap', say: 'Beep! One big bonk', range: 130, every: 1, dmg: 8, tint: 'sky' },
  rubber: { does: 'back', say: 'TWANG! Pings two of them back', range: 116, every: 2.4, push: 74, catch: 2, dmg: 7 },
  bell: { does: 'nap', say: 'Ding... they all stop to yawn', range: 104, every: 3.8, nap: 1.1, catch: 5, dmg: 1.5 },
  domino: { does: 'spin', say: 'Down they all go! Then they stand up again', range: 92, every: 3.6, dmg: 11 },
  drone: { does: 'boost', say: 'Winds up the towers close by', range: 130, quick: 0.22 },
  salt: { does: 'slow', say: 'Heaps of salt to wade through', range: 104, slow: 0.58 },
  magnet: { does: 'nap', say: 'CLONK! Holds a few of them', range: 124, every: 3.6, nap: 1.3, catch: 2, dmg: 6 },
  // 5. The Sugar-Microbe Bazaar.
  sieve: { does: 'spin', say: 'Shakes everybody close by', range: 84, every: 1.1, dmg: 2.6 },
  magpost: { does: 'slow', say: 'Pulls at everybody going past', range: 100, slow: 0.6 },
  prism: { does: 'few', say: 'Splits its light four ways', range: 104, every: 1.5, dmg: 3.6, catch: 4, tint: 'grape' },
  amoeba: { does: 'back', say: 'BOING! One goes flying back', range: 82, every: 1.7, push: 80, catch: 1, dmg: 3 },
  sponge: { does: 'spin', say: 'Scrubs everybody close by', range: 90, every: 1.2, dmg: 3 },
  blower: { does: 'back', say: 'Achoo! Puffs a few back', range: 112, every: 2.8, push: 54, catch: 4, dmg: 4 },
  // 6. The Unfinished Margins.
  paint: { does: 'zap', say: 'SPLAT! Lots of quick blobs', range: 116, every: 0.7, dmg: 4, tint: 'cherry' },
  foldfan: { does: 'few', say: 'Folds up two at once', range: 126, every: 1.8, dmg: 7.5, catch: 2, tint: 'mint' },
  wheel: { does: 'boost', say: 'Lovely colours! Towers close by hit harder', range: 112, hard: 0.25 },
  inkwell: { does: 'boost', say: 'Fills up towers close by, so they work faster', range: 108, quick: 0.24 },
  // 7. The Backwards Harvest.
  rooster: { does: 'spin', say: 'COCK-A-DOODLE-DOO! Everybody hears it', range: 106, every: 2.4, dmg: 6.5 },
  pillow: { does: 'nap', say: 'Catches one on a soft pillow', range: 122, every: 3, nap: 2, catch: 1, dmg: 6 },
  sunmirror: { does: 'zap', say: 'Bounces a sunbeam a long way', range: 175, every: 1.4, dmg: 7.5, tint: 'gold' },
  toast: { does: 'sugar', say: 'Mmm, toast! It earns you sugar', range: 90, every: 6, pays: 2 },
  pedestal: { does: 'boost', say: 'An echo: towers close by do more', range: 104, quick: 0.12, hard: 0.15 },
  // 8. The Cloud-Whale Observatory.
  chime: { does: 'slow', say: 'So pretty! They slow down to listen', range: 108, slow: 0.6 },
  rod: { does: 'zap', say: 'ZAP! Stored-up lightning', range: 140, every: 2.4, dmg: 17, tint: 'lemon' },
  cushion: { does: 'back', say: 'BOING! Two bounce off it', range: 78, every: 2, push: 64, catch: 2, dmg: 2 },
  // 9. The Grand Orchestra.
  crew: { does: 'few', say: 'Nets two at once', range: 94, every: 1, dmg: 4, catch: 2, tint: 'mint' },
  drum: { does: 'boost', say: 'Towers close by keep the beat, and work faster', range: 112, quick: 0.28 },
  lens: { does: 'few', say: 'One beam, four coloured notes', range: 112, every: 1.4, dmg: 3.6, catch: 4, tint: 'sky' },
  band: { does: 'spin', say: 'A big blast of music', range: 110, every: 1.5, dmg: 5 },
  clapper: { does: 'nap', say: 'BONG! They all stop to listen', range: 116, every: 4, nap: 1, catch: 6, dmg: 3 },
  fork: { does: 'back', say: 'TWANG! Plucks two of them back', range: 104, every: 2.2, push: 62, catch: 2, dmg: 6 },
  // 10. The Forever Picnic.
  oven: { does: 'boost', say: 'Cupcakes! Towers close by hit harder', range: 118, hard: 0.3 },
  pickle: { does: 'nap', say: 'So shiny! Everybody stops to look', range: 92, every: 5, nap: 1.9, catch: 5, dmg: 0 },
  camera: { does: 'nap', say: 'CLICK! They all freeze for a photo', range: 116, every: 3.4, nap: 0.9, catch: 4, dmg: 4 },
});

/** The trays for The Everything Horde: every different tower there is, by adventure. Tray 0 is open from the start. */
export const TRAYS = Object.freeze([
  { icon: '🍭', name: 'The first picnics', kinds: ['lollipop', 'fizzer', 'caramel', 'fan', 'cannon', 'spinner', 'licorice', 'lantern', 'jawbreaker', 'honey', 'wafer', 'umbrella', 'gate', 'cookie', 'sign'] },
  { icon: '🐝', name: 'The Wax Tax', kinds: ['guard', 'net', 'lamp', 'snipper', 'shield', 'boombox'] },
  { icon: '🌙', name: 'The Midnight Tailors', kinds: ['spot', 'vent', 'curtain', 'decoybox', 'button', 'yarn', 'popcorn', 'scarecrow', 'firefly', 'thread'] },
  { icon: '📮', name: 'The Saltwater Postal Service', kinds: ['buoy', 'clam', 'swirl', 'anchor', 'octo', 'horn', 'bubble', 'postcannon', 'lighthouse', 'cocoa'] },
  { icon: '🧸', name: 'The Toybox Coup', kinds: ['progbot', 'rubber', 'bell', 'domino', 'drone', 'salt', 'magnet'] },
  { icon: '🫧', name: 'The Sugar-Microbe Bazaar', kinds: ['sieve', 'magpost', 'prism', 'amoeba', 'sponge', 'blower'] },
  { icon: '✏️', name: 'The Unfinished Margins', kinds: ['paint', 'foldfan', 'wheel', 'inkwell'] },
  { icon: '🛏️', name: 'The Backwards Harvest', kinds: ['rooster', 'pillow', 'sunmirror', 'toast', 'pedestal'] },
  { icon: '🐋', name: 'The Cloud-Whale Observatory', kinds: ['chime', 'rod', 'cushion'] },
  { icon: '🎻', name: 'The Grand Orchestra', kinds: ['crew', 'drum', 'lens', 'band', 'clapper', 'fork'] },
  { icon: '🧺', name: 'The Forever Picnic', kinds: ['oven', 'pickle', 'camera'] },
]);

/** How many trays are open: one more with each wave (the next one opens while you're getting ready for it). */
export const traysOpen = (s) => (s.level.trays === 'all' ? Math.min(TRAYS.length, s.phase === 'build' ? s.wave + 1 : Math.max(1, s.wave)) : 0);
/** Every tower you can build here, or null if the level doesn't use the trays. */
export const plainKinds = (s) => (s.level.trays === 'all' ? TRAYS.slice(0, traysOpen(s)).flatMap((t) => t.kinds) : null);
/** What to say about a tower on this level. */
export const sayOf = (s, kind) => (s.level.plain && WORKS[kind]?.say) || TOWERS[kind].say;

/** Whales, clouds and sheep never carried anything before: what they're like on foot. */
const VISITORS = { skywhale: { hp: 26, speed: 38, carry: 1 }, mamawhale: { hp: 44, speed: 32, carry: 2 }, babywhale: { hp: 9, speed: 60, carry: 1 }, cumulus: { hp: 150, speed: 24, carry: 2 }, stormsheep: { hp: 14, speed: 46, carry: 1 }, sparkflea: { hp: 4, speed: 92, carry: 1 }, cometmoth: { hp: 10, speed: 66, carry: 1 }, tanglecloud: { hp: 22, speed: 36, carry: 1 }, skyship: { hp: 28, speed: 44, carry: 1 }, moth: { hp: 8, speed: 56, carry: 1 } };
/** One of somebody's numbers (hp, speed or carry), on this level. */
export const guest = (s, kind, what) => (s.level.plain && VISITORS[kind]?.[what]) || ANTS[kind][what];

/** A tower's numbers here, at its level. */
export function plainStats(kind, level = 1) {
  const w = WORKS[kind], st = towerStats(kind, level); if (!w) return st;
  const up = Math.min(MAX_LEVEL, level) - 1;
  return {
    ...st, does: w.does, tint: w.tint, big: Boolean(w.big),
    range: w.range * (1 + 0.12 * up), every: w.every ? w.every * (1 - 0.15 * up) : 0, dmg: w.dmg ? w.dmg * (1 + 0.65 * up) : 0,
    nap: w.nap ? w.nap * (1 + 0.25 * up) : 0, push: w.push ? w.push * (1 + 0.25 * up) : 0, catch: (w.catch ?? 1) + (w.catch > 1 ? up : 0),
    slow: w.slow ? w.slow - 0.08 * up : 1, more: w.more ? w.more + 0.15 * up : 0, quick: w.quick ? w.quick + 0.1 * up : 0, hard: w.hard ? w.hard + 0.12 * up : 0, pays: w.pays ? w.pays + up : 0,
  };
}

/** Where somebody is: on the path, in three lines, so a crowd isn't all on one spot. */
export function plainAt(s, a, p) {
  const side = ((a.id % 3) - 1) * 8;
  return { ...p, x: p.x - p.dy * side, y: p.y + p.dx * side };
}
/** Somebody new: no wax, no snoring, nothing to unlock. */
export function dressDown(a) { a.walks = 0; delete a.wax; a.still = 0; a.rested = 0; return a; }

/** Once a tick: who's slowed, who's lit up, and how much the boosters help. */
export function plainTime(s, h) {
  for (const a of s.ants) { a.still = Math.max(0, (a.still ?? 0) - h); a.rested = Math.max(0, (a.rested ?? 0) - h); a.dragged = 1; a.glow = 0; }
  for (const t of s.towers) {
    const w = WORKS[t.kind]; if (!w || (w.does !== 'slow' && w.does !== 'glow')) continue;
    const st = plainStats(t.kind, t.level);
    for (const a of s.ants) if (!isUnder(s, a) && gap(s, antAt(s, a), t) <= st.range) { if (st.slow < 1) a.dragged = Math.min(a.dragged, ANTS[a.kind].boss ? Math.max(0.75, st.slow) : st.slow); if (st.more) a.glow = Math.max(a.glow, st.more); }
  }
}
/** Is it stopped just now? */
export const stopped = (a) => a.still > 0;
export const drag = (a) => a.dragged ?? 1;
/** A hit on somebody standing in the light. */
export const lit = (a, dmg) => dmg * (1 + (a.glow ?? 0));
/** The best booster near a tower: { quick, hard } (they don't add up). */
export function boosted(s, t) {
  let quick = 0, hard = 0;
  for (const b of s.towers) {
    if (b === t || WORKS[b.kind]?.does !== 'boost') continue;
    const st = plainStats(b.kind, b.level); if (gap(s, b, t) > st.range) continue;
    quick = Math.max(quick, st.quick); hard = Math.max(hard, st.hard);
  }
  return { quick: 1 + quick, hard: 1 + hard };
}

/** Give somebody a rest: true if it stopped. */
export function pause(a, secs) {
  if (a.rested > 0 || ANTS[a.kind].unstoppable) return false;
  a.still = secs * (ANTS[a.kind].boss ? BOSS_NAP : 1); a.rested = a.still + NAP_REST; return true;
}

/** A tower's go. tools: { near(range), progress(a), hurt(a, dmg), shove(a, px), shoot(target, dmg, tint) }. */
export function work(s, t, h, tools) {
  const st = plainStats(t.kind, t.level), does = st.does;
  if (does === 'slow' || does === 'glow' || does === 'boost') return;
  const plus = boosted(s, t); t.cool -= h * plus.quick; if (t.cool > 0) return;
  if (does === 'sugar') { t.cool = st.every; t.rang = s.time; s.sugar += st.pays; s.events.push({ type: 'tip', x: t.x, y: t.y, sugar: st.pays }); return; }
  let near = tools.near(st.range); if (does === 'nap' && !st.dmg) near = near.filter((a) => !(a.rested > 0)); if (does === 'back' && !st.dmg) near = near.filter((a) => !a.blown);
  if (!near.length) return;
  const others = near.filter((a) => !ANTS[a.kind].unstoppable), pool = others.length ? others : near;
  const list = [...pool].sort((a, b) => (st.big ? b.hp - a.hp : tools.progress(b) - tools.progress(a))), dmg = st.dmg * plus.hard;
  const p = antAt(s, list[0]); t.aim = Math.atan2(p.y - t.y, p.x - t.x); t.cool = st.every; t.rang = s.time;
  if (does === 'zap') { tools.shoot(list[0], dmg, st.tint); return; }
  if (does === 'few') { for (const a of list.slice(0, st.catch)) tools.shoot(a, dmg, st.tint); return; }
  if (does === 'spin') { s.events.push({ type: 'spin', x: t.x, y: t.y, range: st.range, n: near.length }); for (const a of near) tools.hurt(a, dmg); return; }
  if (does === 'nap') { const fresh = [...list.filter((a) => !(a.rested > 0)), ...list.filter((a) => a.rested > 0)].slice(0, st.catch); s.events.push({ type: 'pause', x: t.x, y: t.y, range: st.range, n: fresh.length }); for (const a of fresh) { pause(a, st.nap); if (dmg) tools.hurt(a, dmg); } return; }
  s.events.push({ type: 'gust', x: t.x, y: t.y, range: st.range, n: near.length });
  for (const a of list.slice(0, st.catch)) { if (!a.blown && !ANTS[a.kind].unstoppable) { tools.shove(a, st.push * (ANTS[a.kind].boss ? 0.3 : 1)); a.blown = BACK_REST; } if (dmg) tools.hurt(a, dmg); }
}

const HITTERS = ['lollipop', 'cannon', 'fizzer', 'spinner'];
/** A robot that builds a bit of everything (for the tests): each open tray in turn, on the best free spots. */
export function plainBuild(s, build, upgrade, spots) {
  const kinds = [...new Set(s.level.plan ?? TRAYS.slice(0, traysOpen(s)).flatMap((t) => t.kinds))].filter((k) => k !== 'jawbreaker');
  s.botN ??= 0; const free = spots.filter((p) => p.n >= 3);
  for (let go = 0; go < 60 && free.length; go++) {
    const have = (k) => s.towers.filter((t) => t.kind === k).length, kind = s.botN % 2 ? HITTERS[(s.botN >> 1) % HITTERS.length] : kinds.reduce((a, b) => (have(b) < have(a) ? b : a));
    if (s.sugar < TOWERS[kind].cost || s.towers.length >= 60) break;
    const p = free.shift(); if (!build(s, kind, p.c, p.r)) break; s.botN += 1;
  }
  for (const t of [...s.towers].sort((a, b) => a.level - b.level)) if (s.towers.length >= 24 || !free.length) upgrade(s, t);
}
/** Which place a tile belongs to, on a board made of lots of them: zones: [[theme, c0, r0, c1, r1], ...]. */
export function zoneAt(s, c, r) {
  const { across, down } = s.xf; let oc = s.tall ? r : c, or = s.tall ? c : r; if (s.flipX) oc = across - 1 - oc; if (s.flipY) or = down - 1 - or;
  return (s.level.zones ?? []).find(([, c0, r0, c1, r1]) => oc >= c0 && oc <= c1 && or >= r0 && or <= r1)?.[0] ?? s.level.theme ?? 'grass';
}
