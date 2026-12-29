// Sugar Ants: The Twelve Days of Christmas (pure, no DOM). There isn't a path: it's a giant Christmas tree that you
// spin, and everybody in the song climbs it, whichever way they like. Every day brings one more line of the song, and
// everybody from the days before comes round again, just like when you sing it.
//
//   Gold rings: throw one over the top, and it slides all the way down the tree. Anybody it bumps slides back down with
//   it, and lets go of their candy. You start each day with one. Pop the song's own gold rings to win more.
import { ANTS, TILE, antAt, shove } from './round.js';

/** The twelve lines: who, how many (the day!), and what they sing as they come out. */
export const GIFTS = Object.freeze([
  ['partridge12', 'a PARTRIDGE in a pear tree! 🍐'], ['dove12', '2 TURTLE doves! 🐢'], ['hen12', '3 French hens! 🥖'], ['caller12', '4 calling birds! 📞'],
  ['ring12', 'FIVE... GOLD... RINGS! 💍 Pop them to win them'], ['goose12', '6 geese a-laying! 🥚 Watch out for the eggs'], ['swan12', '7 swans a-swimming! 🦢'], ['maid12', '8 maids a-milking! 🐮'],
  ['lady12', '9 ladies dancing! 🐞'], ['lord12', '10 lords a-LEAPING! 🐸 Right over your towers'], ['piper12', '11 pipers piping! 🐧'], ['drummer12', '12 drummers drumming! 🥁'],
]);
export const DAYS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
/** How far apart each lot comes out (seconds). */
const GAPS = [1, 1.1, 1, 0.9, 0.9, 0.9, 0.8, 0.8, 0.6, 0.6, 0.55, 0.55];
/** A wave a day: that day's line first, then back through all the others, to the partridge. (Each lot has a present of its own to come out of.) */
export const carol = () => GIFTS.map((_, day) => Array.from({ length: day + 1 }, (_q, i) => { const g = day - i; return [GIFTS[g][0], g + 1, GAPS[g], g % 3]; }));
export const dayLine = (n) => `On the ${DAYS[n - 1]} day of Christmas... 🎶`;
export const giftLine = (kind) => GIFTS.find(([k]) => k === kind)?.[1] ?? null;

export const MOST_RINGS = 5, RING_SPEED = 190, RING_BUMP = 150, RING_REST = 1.2;
export function openTree(s) { s.xmas = { rings: 1, ring: null, bumped: null, rest: 0 }; }
/** A new day: there's always a ring to start with. */
export function newDay(s) { s.xmas.rings = Math.max(1, s.xmas.rings); s.xmas.ring = null; s.xmas.rest = 0; }
/** One of the song's gold rings got popped: now it's yours. */
export function winRing(s, a, p) {
  if (a.kind !== 'ring12' || s.xmas.rings >= MOST_RINGS) return;
  s.xmas.rings += 1; s.events.push({ type: 'ringWon', x: p.x, y: p.y, rings: s.xmas.rings });
}
export const canRing = (s) => Boolean(s.xmas) && s.phase === 'wave' && s.xmas.rings > 0 && !s.xmas.ring && !s.xmas.rest;
/** Over the top it goes! */
export function dropRing(s) {
  if (!canRing(s)) return false;
  s.xmas.rings -= 1; s.xmas.ring = { y: 0, saved: 0 }; s.xmas.bumped = new Set(); s.events.push({ type: 'ringDrop', x: s.basket.x, y: 0 });
  return true;
}
export function xmasTime(s, h) {
  const X = s.xmas; X.rest = Math.max(0, X.rest - h);
  if (!X.ring) return;
  const was = X.ring.y; X.ring.y += RING_SPEED * h;
  for (const a of s.ants) {
    const p = antAt(s, a); if (X.bumped.has(a.id) || p.y < was - 12 || p.y > X.ring.y + 12) continue;
    X.bumped.add(a.id);
    if (a.carry) { s.candies += a.carry; X.ring.saved += a.carry; a.carry = 0; a.dir = 1; a.to = null; } // (and off it goes to have another try)
    slide(s, a, RING_BUMP); s.events.push({ type: 'ringBump', x: p.x, y: p.y });
  }
  if (X.ring.y > s.H + TILE / 2) { if (X.ring.saved) s.events.push({ type: 'saved', n: X.ring.saved, x: s.basket.x, y: s.basket.y, left: s.candies }); X.ring = null; X.rest = RING_REST; }
}
/** Down the tree a bit (as far as there's room: never through a wall). */
function slide(s, a, len) { a.hx = 0; a.hy = -1; shove(s, a, len); }
export const isGift = (kind) => Boolean(ANTS[kind]?.xmas);
