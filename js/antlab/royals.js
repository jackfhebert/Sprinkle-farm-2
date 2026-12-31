// Sugar Ants, The Emperor's 500: wasps, and the ants' very grand family (pure, no DOM). round.js calls in here; the levels
// are in empire.js.
//
//   Wasp: flies like a bee, but in fits and starts. It hovers for a moment, then ZIP!
//   Wasp Queen: every so often she buzzes, and everybody with wings zips at once.
//   King Ant's Dad: unstoppable, like the King. He's only out for a stroll, and he never takes candy. But he does stop to
//   tell jokes, and every ant close enough to hear one has to stop and laugh. So he's really rather helpful.
//   Emperor Ant: the biggest of them all, and you CAN pop him. Now and then he stops to blow his trumpet, and
//   everybody hurries. When he pops, his guards tumble out from under his cape.
import { ANTS, antAt, gap } from './round.js';

export const HOVER_SECS = 1.2, ZIP_SECS = 0.5;  // a wasp's fits and starts...
const HOVER_PACE = 0.4, ZIP_PACE = 2.5;         // ...and how fast each one is
export const BUZZ_EVERY = 8, BUZZ_SECS = 1.2;   // the Wasp Queen
export const JOKE_EVERY = 8, JOKE_SECS = 2.6, LAUGH_SECS = 2, EARSHOT = 135; // the King Ant's Dad
export const CHARGE_EVERY = 9, BLOW_SECS = 1.2, CHARGE_SECS = 2.6, CHARGE_PACE = 1.35; // the Emperor

export const JOKES = Object.freeze([
  'What do you call an ant who can\'t stop? A runn-ANT!',
  'What\'s an ant\'s favourite dance? The ANT-ler!',
  'Why don\'t ants get poorly? They have tiny ANT-ibodies!',
  'What\'s the biggest ant? A gi-ANT!',
  'What\'s bigger than a giant? An eleph-ANT!',
  'Where do ants go to eat? A restaur-ANT!',
  'What do bees brush with? A honey-COMB!',
  'What did one crumb say to the other? You CRACKER me up!',
  'Why did the ant sit on the clock? To be on time!',
  'What\'s a wasp\'s favourite sport? Fris-BEE!',
]);

/** Is this one zipping just now? */
export const zipping = (a) => a.kind === 'wasp' && (a.buzz > 0 || ((a.age ?? 0) + (a.wob ?? 0) * 1.7) % (HOVER_SECS + ZIP_SECS) > HOVER_SECS);
/** How much quicker (or slower) this one's going, thanks to all that. */
export function royalPace(s, a) {
  let k = a.kind === 'wasp' ? (zipping(a) ? ZIP_PACE : HOVER_PACE) : a.buzz > 0 ? 1.8 : 1;
  if (s.charge > 0 && !ANTS[a.kind].boss) k *= CHARGE_PACE;
  return k;
}
/** Is it standing still: telling a joke, laughing at one, or blowing a trumpet? */
export const royalStop = (a) => a.joking > 0 || a.laugh > 0 || a.blowing > 0;

/** Every grand one's turn. */
export function royalTime(s, h) {
  if (s.charge > 0) s.charge = Math.max(0, s.charge - h);
  for (const a of s.ants) { if (a.laugh > 0) a.laugh = Math.max(0, a.laugh - h); if (a.buzz > 0) a.buzz = Math.max(0, a.buzz - h); }
  for (const a of s.ants) {
    if (a.kind === 'waspqueen') {
      a.turn = (a.turn ?? BUZZ_EVERY / 2) + h;
      if (a.turn < BUZZ_EVERY) continue;
      a.turn = 0; const p = antAt(s, a);
      for (const o of s.ants) if (ANTS[o.kind].wings && o !== a) o.buzz = BUZZ_SECS;
      s.events.push({ type: 'waspBuzz', x: p.x, y: p.y });
    } else if (a.kind === 'kingdad') {
      if (a.joking > 0) a.joking = Math.max(0, a.joking - h);
      a.turn = (a.turn ?? JOKE_EVERY / 2) + h;
      if (a.turn < JOKE_EVERY) continue;
      a.turn = 0; a.joking = JOKE_SECS; s.jokes = (s.jokes ?? -1) + 1; const p = antAt(s, a);
      let n = 0;
      for (const o of s.ants) if (o !== a && !ANTS[o.kind].boss && o.kind !== 'queen' && gap(s, antAt(s, o), p) <= EARSHOT) { o.laugh = LAUGH_SECS; n += 1; }
      s.events.push({ type: 'dadJoke', x: p.x, y: p.y, n, joke: JOKES[(s.jokes + s.levelIndex) % JOKES.length] });
    } else if (a.kind === 'bigemp') {
      if (a.blowing > 0) { a.blowing = Math.max(0, a.blowing - h); if (!a.blowing) s.charge = CHARGE_SECS; }
      a.turn = (a.turn ?? CHARGE_EVERY / 2) + h;
      if (a.turn < CHARGE_EVERY) continue;
      a.turn = 0; a.blowing = BLOW_SECS; const p = antAt(s, a);
      s.events.push({ type: 'trumpet', x: p.x, y: p.y });
    }
  }
}
