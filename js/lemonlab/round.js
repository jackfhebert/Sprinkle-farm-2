// Monster Lemonade: the rules (no DOM). A lemonade stand for friendly
// monsters. Each monster is the colour of the drink it wants. Tap the jars
// to scoop ingredients into the cup (lemon is yellow, strawberry red,
// blueberry blue, cream makes it paler; sugar and ice don't change the
// colour), then serve it. Mixing works like paint: lemon + blueberry is
// green, strawberry + lemon is orange, strawberry + blueberry is purple.
// What counts is the mix, not the size: 2 lemons and 2 blueberries are the
// same green as 1 and 1. Sugar and ice must be just right.
//
// A wrong drink isn't a fail: the monster takes a sip, spits it out in a
// silly spray, says what it needs ("More blueberry!", "Too sweet!"), and
// you try again. Serve every monster to finish; stars count the wrong drinks.

/** The colour ingredients (they mix), then the taste ones (counted). */
export const COLOURS = ['lemon', 'berry', 'blue', 'cream'];
export const EXTRAS = ['sugar', 'ice'];
export const ALL = [...COLOURS, ...EXTRAS];
export const NAMES = { lemon: 'lemon', berry: 'strawberry', blue: 'blueberry', cream: 'cream', sugar: 'sugar', ice: 'ice' };
/** At most this many sugars or ice cubes. */
export const MAX_EXTRA = 3;

const D = { serve: 5, queue: 1, have: ['lemon', 'berry', 'blue'], kinds: ['single', 'pair'], cup: 2, hints: 'recipe', sugar: 0, ice: 0, chameleon: false, dark: false, flip: false, giant: false };
const L = (name, blurb, say, o) => Object.freeze({ name, blurb, say, ...D, ...o });

/**
 * The levels. serve: monsters to serve; queue: how many wait at once (tap
 * one to pick it); have: the jars; kinds: the drinks they ask for (single:
 * one fruit; pair: two fruits half and half; ratio: two or three fruits in
 * other amounts; cream: a fruit made paler with cream); cup: colour scoops
 * the cup holds; hints: what the order bubble shows (recipe: the scoops;
 * colour: just the colour, so you work it out); sugar/ice: the most a
 * monster wants. The strange ones: chameleon (a monster's colour keeps
 * changing between two drinks: serve the one it is now), dark (night,
 * only the stand's lamp), flip (the stand drawn upside down), giant (one
 * giant monster with a giant cup at the end).
 */
export const LEVELS = Object.freeze([
  L('First Cups', 'Lemon and strawberry.', 'Make the drink the same colour as the monster!', { serve: 4, have: ['lemon', 'berry'], kinds: ['single', 'pair'] }),
  L('Blueberries', 'A blue jar too.', 'Blueberries! Look at the bubble for the recipe', { serve: 5 }),
  L('Colour Mixing', 'Guess the mix by its colour.', 'Green? Orange? Purple? Mix two fruits!', { serve: 5, kinds: ['pair'], hints: 'colour' }),
  L('Sugar, Please', 'Some like it sweet.', 'Count the sugar cubes in the bubble!', { serve: 5, kinds: ['single', 'pair'], hints: 'colour', sugar: 2 }),
  L('Two in Line', 'Tap who to serve.', 'Two monsters! Tap one to serve it', { serve: 6, queue: 2, hints: 'colour', sugar: 2 }),
  L('Just a Bit More', 'Two of one, one of another.', 'Some mixes need two scoops of one fruit', { serve: 5, kinds: ['ratio'], cup: 3 }),
  L('Creamy Colours', 'Cream makes it paler.', 'Cream makes pink and pale blue!', { serve: 5, have: ['lemon', 'berry', 'blue', 'cream'], kinds: ['cream', 'pair'], hints: 'colour', cup: 3 }),
  L('Ice Cold', 'Count the ice cubes.', 'Ice cubes, just the right number!', { serve: 6, queue: 2, hints: 'colour', sugar: 1, ice: 2 }),
  L('Mystery Mixes', 'Just the colour to go on.', 'No recipes now. Just look at the colour!', { serve: 6, kinds: ['pair', 'ratio'], cup: 3, hints: 'colour', sugar: 1 }),
  L('Chameleon', 'Its colour keeps changing!', 'A chameleon monster! Serve the colour it is now', { serve: 5, kinds: ['single', 'pair'], hints: 'colour', chameleon: true }),
  L('Busy Stand', 'Three in line!', 'Busy! Three monsters at once', { serve: 9, queue: 3, kinds: ['single', 'pair', 'cream'], have: ['lemon', 'berry', 'blue', 'cream'], cup: 3, hints: 'colour', sugar: 2 }),
  L('Night Stand', 'Lemonade by lamplight.', 'Night time! The lamp is on', { serve: 6, queue: 2, kinds: ['pair', 'ratio'], cup: 3, hints: 'colour', sugar: 1, dark: true }),
  L('Upside-Down Stand', 'Everything is upside down!', 'Whoa! The stand is upside down', { serve: 6, queue: 2, kinds: ['pair', 'cream'], have: ['lemon', 'berry', 'blue', 'cream'], cup: 3, hints: 'colour', sugar: 1, flip: true }),
  L('Giant Monster', 'A giant wants a giant cup!', 'A giant monster! It wants a giant cup', { serve: 4, kinds: ['ratio', 'pair'], cup: 3, hints: 'colour', sugar: 2, ice: 2, giant: true }),
  L('Monster Party', 'A bit of everything!', 'Monster party!', { serve: 10, queue: 3, kinds: ['single', 'pair', 'ratio', 'cream'], have: ['lemon', 'berry', 'blue', 'cream'], cup: 3, hints: 'colour', sugar: 2, ice: 2, chameleon: true }),
]);

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stars for a finish: no wrong drinks 3, up to 2 wrong 2, more 1. */
export const starsFor = (oops) => (oops === 0 ? 3 : oops <= 2 ? 2 : 1);

export const emptyCup = () => ({ lemon: 0, berry: 0, blue: 0, cream: 0, sugar: 0, ice: 0 });
export const colourScoops = (c) => COLOURS.reduce((n, k) => n + (c[k] || 0), 0);

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** A drink's colour mix, made as small as it goes (2:2 is 1:1). */
export function simplest(c) {
  const g = COLOURS.reduce((n, k) => gcd(n, c[k] || 0), 0) || 1;
  const out = emptyCup();
  for (const k of COLOURS) out[k] = (c[k] || 0) / g;
  out.sugar = c.sugar || 0;
  out.ice = c.ice || 0;
  return out;
}

/** Is this the drink a monster wants? The same colour mix and just the right sugar and ice. */
export function matches(cup, want) {
  const a = colourScoops(cup), b = colourScoops(want);
  if (!a || !b) return false;
  for (const k of COLOURS) if ((cup[k] || 0) * b !== (want[k] || 0) * a) return false;
  return (cup.sugar || 0) === (want.sugar || 0) && (cup.ice || 0) === (want.ice || 0);
}

/**
 * What a monster says about a wrong drink: one thing to fix, most useful
 * first. { word: 'more' | 'less' | 'none' | 'empty', what }.
 */
export function hint(cup, want) {
  const a = colourScoops(cup), b = colourScoops(want);
  if (!a) return { word: 'empty', what: null };
  // a fruit it doesn't want at all
  for (const k of COLOURS) if ((cup[k] || 0) > 0 && !(want[k] || 0)) return { word: 'none', what: k };
  // a fruit it wants that isn't there
  for (const k of COLOURS) if ((want[k] || 0) > 0 && !(cup[k] || 0)) return { word: 'more', what: k };
  // the amounts: which is furthest short (compared as shares of the cup)
  let best = null, gap = 0;
  for (const k of COLOURS) {
    const d = (want[k] || 0) / b - (cup[k] || 0) / a;
    if (Math.abs(d) > Math.abs(gap) + 1e-9) { gap = d; best = k; }
  }
  if (best && Math.abs(gap) > 1e-9) return { word: gap > 0 ? 'more' : 'less', what: best };
  for (const k of EXTRAS) {
    if ((cup[k] || 0) < (want[k] || 0)) return { word: 'more', what: k };
    if ((cup[k] || 0) > (want[k] || 0)) return { word: 'less', what: k };
  }
  return { word: 'more', what: COLOURS.find((k) => want[k]) };
}

const LOOKS = 24;

function recipe(s, kind) {
  const r = s.rand;
  const fruits = s.level.have.filter((k) => k !== 'cream');
  const pick = (from) => from[Math.floor(r() * from.length)];
  const w = emptyCup();
  if (kind === 'single') w[pick(fruits)] = 1;
  else if (kind === 'pair') {
    const a = pick(fruits);
    const b = pick(fruits.filter((k) => k !== a));
    w[a] = 1; w[b] = 1;
  } else if (kind === 'cream') {
    w[pick(fruits)] = 1; w.cream = 1;
  } else {
    // ratio: two fruits, one more than the other (or three on a big cup)
    const a = pick(fruits);
    const b = pick(fruits.filter((k) => k !== a));
    const big = s.level.cup >= 5;
    w[a] = big ? 1 + Math.floor(r() * 3) : 2;
    w[b] = big ? 1 + Math.floor(r() * 2) : 1;
    if (big && r() < 0.5) { const c = fruits.find((k) => k !== a && k !== b); if (c) w[c] = 1; }
    if (colourScoops(simplest(w)) > s.level.cup) { w[a] = 2; w[b] = 1; }
  }
  const sw = simplest(w);
  sw.sugar = s.level.sugar ? Math.floor(r() * (s.level.sugar + 1)) : 0;
  sw.ice = s.level.ice ? Math.floor(r() * (s.level.ice + 1)) : 0;
  return sw;
}

const key = (c) => ALL.map((k) => c[k] || 0).join(',');

function newWant(s) {
  for (let i = 0; i < 20; i++) {
    const w = recipe(s, s.level.kinds[Math.floor(s.rand() * s.level.kinds.length)]);
    if (key(w) !== s.lastKey && !s.queue.some((m) => key(m.want) === key(w))) { s.lastKey = key(w); return w; }
  }
  return recipe(s, s.level.kinds[0]);
}

function arrive(s) {
  const giant = s.level.giant && s.served + s.queue.length === s.level.serve - 1;
  const m = {
    id: s.nextId++, want: newWant(s), look: Math.floor(s.rand() * LOOKS), t: 0, mood: 'wait', moodT: 0, giant,
    other: s.level.chameleon && s.rand() < 0.7 ? newWant(s) : null, swap: 0,
  };
  if (giant) { m.want = recipe({ ...s, level: { ...s.level, cup: 6, kinds: ['ratio'] } }, 'ratio'); m.want.sugar = Math.min(MAX_EXTRA, s.level.sugar); }
  s.queue.push(m);
  s.events.push({ type: 'arrive', id: m.id });
}

export function newRound(index = 0, seed = 1) {
  const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
  const s = {
    index, level, rand: rng(seed * 7919 + index * 104729 + 5),
    cup: emptyCup(), queue: [], leaving: [], pick: null,
    served: 0, oops: 0, total: level.serve, nextId: 1, lastKey: '',
    t: 0, next: 0.4, phase: 'play', stars: 0,
    events: [],
  };
  return s;
}

export const progress = (s) => Math.max(0, Math.min(1, s.served / s.total));

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** The monster you're serving: the one picked, or the first in line. */
export const current = (s) => s.queue.find((m) => m.id === s.pick && m.mood !== 'happy') ?? s.queue.find((m) => m.mood !== 'happy') ?? null;

/** How big the cup is now (the giant's is bigger). */
export const cupSize = (s) => (current(s)?.giant ? 6 : s.level.cup);

/** Tap a monster to serve it next. */
export function choose(s, id) {
  if (s.queue.some((m) => m.id === id && m.mood !== 'happy')) { s.pick = id; s.events.push({ type: 'pick', id }); }
}

/** Scoop an ingredient into the cup. Returns false if there's no room (or no such jar). */
export function add(s, what) {
  if (s.phase !== 'play') return false;
  const ok = EXTRAS.includes(what) ? (s.level[what] > 0 || (what === 'sugar' && current(s)?.want.sugar) || (what === 'ice' && current(s)?.want.ice)) : s.level.have.includes(what);
  if (!ok) return false;
  const full = EXTRAS.includes(what) ? s.cup[what] >= MAX_EXTRA : colourScoops(s.cup) >= cupSize(s);
  if (full) { s.events.push({ type: 'full', what }); return false; }
  s.cup[what]++;
  s.events.push({ type: 'scoop', what, cup: { ...s.cup } });
  return true;
}

/** Tip the cup out (nothing lost). */
export function tip(s) {
  if (!colourScoops(s.cup) && !s.cup.sugar && !s.cup.ice) return false;
  s.cup = emptyCup();
  s.events.push({ type: 'tip' });
  return true;
}

/** Which jars the stand has today (sugar and ice only on levels that use them). */
export function jars(s) {
  const out = [...s.level.have];
  if (s.level.sugar || s.level.giant) out.push('sugar');
  if (s.level.ice) out.push('ice');
  return out;
}

/** The drink a monster wants right now (a chameleon swaps between two). */
export const wantOf = (m) => (m.other && m.swap % 2 ? m.other : m.want);

/** Hand the cup to the monster you're serving. */
export function serve(s) {
  if (s.phase !== 'play') return false;
  const m = current(s);
  if (!m || !colourScoops(s.cup)) return false;
  const cup = s.cup;
  s.cup = emptyCup();
  if (matches(cup, wantOf(m))) {
    m.mood = 'happy';
    m.moodT = 0;
    s.served++;
    if (s.pick === m.id) s.pick = null;
    s.events.push({ type: 'yum', id: m.id, served: s.served, cup });
  } else {
    m.mood = 'yuck';
    m.moodT = 0;
    s.oops++;
    s.events.push({ type: 'oops', id: m.id, oops: s.oops, hint: hint(cup, wantOf(m)), cup });
  }
  return true;
}

export function step(s, dt) {
  if (s.phase === 'done') return;
  s.t += dt;
  for (const m of s.queue) {
    m.t += dt;
    m.moodT += dt;
    if (m.mood === 'yuck' && m.moodT > 1.4) m.mood = 'wait';
    if (m.other && m.mood === 'wait') {
      const k = Math.floor(m.t / 4);
      if (k !== m.swap) { m.swap = k; s.events.push({ type: 'swap', id: m.id }); }
    }
  }
  // happy monsters wander off after a sip
  for (let i = s.queue.length - 1; i >= 0; i--) {
    const m = s.queue[i];
    if (m.mood === 'happy' && m.moodT > 1.3) { s.queue.splice(i, 1); s.leaving.push({ ...m, t: 0 }); s.events.push({ type: 'leave', id: m.id }); }
  }
  for (const m of s.leaving) m.t += dt;
  s.leaving = s.leaving.filter((m) => m.t < 1.2);
  // more monsters come along
  const coming = s.served + s.queue.filter((m) => m.mood !== 'happy').length;
  if (s.queue.length < s.level.queue && coming < s.total) {
    s.next -= dt;
    if (s.next <= 0) { arrive(s); s.next = 0.9; }
  }
  if (s.served >= s.total && !s.queue.length) {
    s.phase = 'done';
    s.stars = starsFor(s.oops);
    s.events.push({ type: 'done', won: true, stars: s.stars, oops: s.oops, served: s.served });
  }
}

/** The robot player: makes the drink the current monster wants, a scoop at a time, and serves it. */
export function autoplay(s) {
  if (s.phase !== 'play') return;
  s.botWait = (s.botWait ?? 0) - 1;
  if (s.botWait > 0) return;
  s.botWait = 6;
  const m = current(s);
  if (!m || m.mood !== 'wait') return;
  const want = wantOf(m);
  for (const k of ALL) {
    if ((s.cup[k] || 0) > (want[k] || 0)) { tip(s); return; }
  }
  for (const k of ALL) {
    if ((s.cup[k] || 0) < (want[k] || 0)) { add(s, k); return; }
  }
  serve(s);
}
