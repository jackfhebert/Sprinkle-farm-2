// The Big Table: rules for a helper strike negotiation in rounds (pure, no
// drawing). The lab page plays it, and so does the farm (in a frame) when a
// crew goes on strike; js/game/rules.js turns the deal into farm effects.
//
// The crew is on strike. Their spokes-helper opens with a big demand, with
// one completely silly thing mixed in (a solid gold tractor!). Then it's
// offers and counter-offers:
//
// - Each helper has a hidden bottom line. The crew also has an "aim": how far
//   above their bottom lines they're still holding out for. They vote yes to
//   your offer if it reaches their aim, so an early cheap offer gets turned
//   down, and the same offer might pass a few rounds later.
// - Every turned-down offer, they come down. How much depends on you: move a
//   bit and they move a bit (often more); don't budge and they barely move
//   (and get cross); give a LOT at once and they notice and slow right down.
// - Near the end they say "That's our LAST offer!". Sometimes it's true (they
//   all nod), sometimes a bluff (someone looks away).
// - The silly demand is worth nothing to them really. Dropping it in a trade
//   wastes a round; the right comeback makes them laugh and drop it for free.
// - Deals mix things that cost the farm in different ways (every payday,
//   once, or in lost work), and the farm can ask for things back.
//
// Score: what the farm keeps each payday, against the best deal possible.
// Every line burns the patience candle; if it burns out, they go home.
//
// State is a plain object changed in place. Things to show (speech, votes)
// go into s.events; take them with takeEvents(s).

/** Everyone who might be at the table (a few are picked each time). */
export const NAMES = ['Pip', 'Moss', 'Juniper', 'Biscuit', 'Clover', 'Taffy', 'Bramble', 'Nutmeg',
  'Pepper', 'Sprout', 'Fizz', 'Waffles', 'Hazel', 'Gumbo', 'Tulip', 'Marbles'];
/** How many looks (shirt and cap) the barn can draw. */
export const LOOK_COUNT = 8;

/** Quirks a helper might have. Found out by asking about them. */
export const QUIRKS = {
  hatHater: { note: 'Hates hats (they itch!)', line: 'And whatever you do, NO hats. They make my head itch like crazy.' },
  sweetTooth: { note: 'Sweet tooth: loves a bonus', line: 'Oh, and I have a HUGE sweet tooth. Bonus gold buys a lot of fudge...' },
  clown: { note: 'Loves jokes, even bad ones', line: 'I love jokes! Even the really bad ones. ESPECIALLY the bad ones.' },
  proud: { note: 'Proud: hates being threatened', line: 'One thing: I don\'t like being bossed around. Don\'t you threaten us!' },
  chatterbox: { note: 'Chatterbox: tells you anything (and talks a lot)', line: 'Did I mention I like talking? I could talk all day! Ask me anything!' },
  suspicious: { note: 'Suspicious: needs LOTS of trust', line: 'I don\'t trust bosses easily. You\'ll have to really earn it.' },
  grudge: { note: 'Still upset about last year', line: 'You forgot my birthday last year, boss. I\'m still a bit sore about that.' },
};

export const JOKES = [
  'Why did the gumdrop go to school? To become a Smartie!',
  'Knock knock! (Who\'s there?) Candy. (Candy who?) Candy-ou all please come back to work?',
  'What do you call a cow that eats candy? A MILK chocolate cow!',
  'Why did the lollipop blush? It saw the candy dish!',
  'What\'s a scarecrow\'s favourite candy? STRAW-berry gummies!',
  'Why don\'t jelly beans ever get lost? They always stick together!',
  'What did the gingerbread man put on his bed? A cookie sheet!',
  'Why was the chocolate so good at school? It was one smart cookie!',
  'What do you call a sleepy candy cane? A candy CAN\'T!',
];

/** Patience the candle is drawn for (a full candle). */
export const PATIENCE = 100;

// ---- What can go in a deal --------------------------------------------------------

export const INCOME = 100;                     // what the crew earns the farm each payday
export const PAYDAYS = 10;                     // one-time costs count as spread over this many
export const RAISE_MAX = 10;                   // gold each, every payday
export const BONUSES = [0, 25, 50, 75, 100];   // gold each, once
export const BREAKS = ['None', 'Short', 'Long'];
export const BREAK_LOSS = 0.06;                // work lost per step of breaks
export const SHACK_COST = 60;                  // a Snack Shack, built once
export const HAT_COST = 30;                    // fancy hats for everyone, once
export const FOREMAN_PAY = 3;                  // extra per payday

/** Things the farm can ask for in return: what each is worth to the farm per payday. */
export const ASKS = {
  noStrike: { label: 'No strikes for 10 paydays', short: 'no more strikes for 10 paydays', gain: 5 },
  festival: { label: 'Work Festival Saturdays', short: 'working the Festival Saturdays', gain: 8 },
  sing: { label: 'Sing while you work', short: 'singing while you work', gain: 3 },
};
export const ASK_IDS = Object.keys(ASKS);

export const emptyOffer = () => ({ raise: 0, bonus: 0, breaks: 0, shack: false, hats: false, foreman: null, noStrike: false, festival: false, sing: false, wild: false });

/** The silly demands. Each has one comeback that makes them laugh and drop it. */
export const WILDS = {
  tractor: {
    thing: 'a solid gold tractor', cost: 300,
    demand: 'AND a SOLID GOLD TRACTOR!',
    right: 'A gold tractor would sink in the mud. Then we\'d need a SECOND gold tractor to pull it out.',
    wrong: [['Tractors are overrated.', 'Says the farmer with a RUSTY one!'], ['How about a gold star sticker instead?', 'We are not FIVE, boss.']],
  },
  dragon: {
    thing: 'a pet dragon', cost: 250,
    demand: 'AND a PET DRAGON for the barn!',
    right: 'A dragon would toast every marshmallow on the farm before you got a single one.',
    wrong: [['Dragons aren\'t real.', 'Neither is a FAIR boss, apparently!'], ['A dragon would eat too much hay.', 'Dragons don\'t eat HAY. Everybody knows that.']],
  },
  river: {
    thing: 'a chocolate river through the barn', cost: 280,
    demand: 'AND a CHOCOLATE RIVER through the barn!',
    right: 'Sure. And who\'s going to clean it every morning? With a toothbrush?',
    wrong: [['Chocolate is bad for your teeth.', 'So is your OFFER!'], ['We don\'t have enough chocolate.', 'This is a CANDY farm, boss!']],
  },
  rename: {
    thing: 'renaming the farm after the spokes-helper', cost: 200,
    demand: 'AND the farm gets named after ME!',
    right: 'Deal, but then all the farm\'s letters go to you. Including the BILLS.',
    wrong: [['That\'s a silly name for a farm.', 'Your FACE is a silly name for a farm!'], ['The sign is too small.', 'Then get a BIGGER sign!']],
  },
  trampoline: {
    thing: 'a trampoline on the barn roof', cost: 220,
    demand: 'AND a TRAMPOLINE on the barn roof!',
    right: 'We tried that once. The goat is STILL up there.',
    wrong: [['Trampolines are for kids.', 'Bouncing is for EVERYONE!'], ['The roof might leak.', 'Then we\'ll bounce in the RAIN!']],
  },
  boots: {
    thing: 'rocket boots for everyone', cost: 260,
    demand: 'AND ROCKET BOOTS for everyone!',
    right: 'Last time someone wore rocket boots, they landed in next week\'s porridge.',
    wrong: [['Rocket boots are too fast.', 'That\'s the POINT, boss!'], ['Where would you even buy those?', 'The Rocket Boot Shop! Obviously!']],
  },
};
const WILD_IDS = Object.keys(WILDS);

// ---- The crew ---------------------------------------------------------------------

/**
 * What each kind of helper cares about: how much one of each thing is worth to
 * them, counted in "a raise of 1 gold" (so a money helper's raise is worth 1).
 * bonus is per gold; breaks per step; the asks are what they'd give up.
 */
export const KINDS = {
  money: { raise: 1, bonus: 0.04, breaks: 0.5, shack: 0.8, hats: 0.3, boss: 2, otherBoss: -1, noStrike: -2, festival: -0.8, sing: -0.3 },
  rest: { raise: 0.45, bonus: 0.02, breaks: 3, shack: 2, hats: 0.3, boss: -1, otherBoss: 0, noStrike: -0.8, festival: -4, sing: -0.6 },
  glory: { raise: 0.45, bonus: 0.02, breaks: 0.5, shack: 0.6, hats: 4, boss: 5, otherBoss: -2, noStrike: -1, festival: -1, sing: 1.5 },
  fair: { raise: 0.7, bonus: 0.03, breaks: 1.2, shack: 1.5, hats: 1, boss: 0.5, otherBoss: -0.5, noStrike: -1, festival: -1.5, sing: 0 },
};
const KIND_LIST = Object.keys(KINDS);
const DISLIKES = { money: ['breaks', 'hats'], rest: ['hats', 'otherBoss'], glory: ['breaks'], fair: ['otherBoss'] };
const DISLIKE = {
  breaks: { line: 'And NO breaks. Breaks are boring! I\'d rather be busy.', note: 'Hates breaks!' },
  hats: { line: 'But fancy hats? Pfft. What a waste of gold.', note: 'Thinks hats are silly' },
  otherBoss: { line: 'And nobody\'s going to be Foreman over ME. No way.', note: 'Doesn\'t want a Foreman' },
};
/** Each kind's hidden bottom line (in the same units), picked in this range. */
const BOTTOM = { money: [4, 6], rest: [4, 6], glory: [3.5, 5.5], fair: [3, 5] };
const WANT_NOTE = { money: 'Loves a raise', rest: 'Loves breaks (and snacks)', glory: 'Loves fancy hats, or being Foreman', fair: 'Goes with the crew' };

/** How each kind feels about the farm's asks, when they say so. */
const ASK_HATE = {
  noStrike: ['And no promising not to strike! It\'s the only way you listen.', 'Won\'t promise no strikes'],
  festival: ['And NO working Saturdays! Saturdays are for naps!', 'Hates working Saturdays'],
  sing: ['And no singing. Not at six in the morning. NO.', 'Won\'t sing'],
};
const ASK_LOVE = { sing: ['Ooh, and if we could SING while we work? I have a LOVELY voice.', 'Would love to sing at work'] };

// ---- Levels and situations ------------------------------------------------------------

/**
 * The ladder. shift: bottom lines higher or lower. aim: how far above their
 * bottom lines they start. give: how fast they come down. bluff: the chance of
 * a fake "last offer".
 */
export const LEVELS = [
  { name: 'Easy Crew', crew: [3, 3], dislike: 0.15, quirk: 0.15, shift: -0.8, aim: 3.5, give: 0.8, bluff: 0.25, patience: 120, trust: 50, hard: false },
  { name: 'Grumbly Crew', crew: [3, 4], dislike: 0.25, quirk: 0.3, shift: -0.4, aim: 4, give: 0.75, bluff: 0.4, patience: 115, trust: 45, hard: false },
  { name: 'Tough Crew', crew: [4, 4], dislike: 0.4, quirk: 0.45, shift: 0, aim: 4, give: 0.7, bluff: 0.5, patience: 115, trust: 40, hard: true },
  { name: 'Really Tough Crew', crew: [4, 5], dislike: 0.5, quirk: 0.6, shift: 0.3, aim: 4.5, give: 0.65, bluff: 0.6, patience: 115, trust: 35, hard: true },
  { name: 'The Toughest Crew in Candy Land', crew: [5, 5], dislike: 0.6, quirk: 0.75, shift: 0.6, aim: 5, give: 0.65, bluff: 0.7, patience: 120, trust: 35, hard: true },
];

export const SITUATIONS = {
  normal: { emoji: '🌤️', title: 'An ordinary week', text: 'Nothing special going on. Just a strike!' },
  goodYear: { emoji: '🌟', title: 'Best harvest ever', text: 'Everyone\'s in a good mood: they trust you a bit more.' },
  heatwave: { emoji: '☀️', title: 'Heatwave!', text: 'It\'s SO hot. Breaks and the Snack Shack matter more this week.' },
  rainy: { emoji: '🌧️', title: 'Rainy week', text: 'Not much to do in the rain: breaks cost half as much work.' },
  festival: { emoji: '🎪', title: 'Harvest Festival soon!', text: 'Festival Saturdays are worth double to the farm. The crew knows it.', hard: true },
  tightBudget: { emoji: '🪙', title: 'Tight budget', text: 'The piggy bank is nearly empty: bonuses can only be small.', hard: true },
  rival: { emoji: '🏚️', title: 'A rival farm is hiring', text: 'No bluffing this time, and they want a bit more.', hard: true },
  grumpy: { emoji: '😾', title: 'Grumpy Monday', text: 'Everyone got up on the wrong side of the hay. But a good joke works wonders.', hard: true },
};

// ---- Money ------------------------------------------------------------------------------

export const bonusesOf = (s) => s.bonuses ?? BONUSES;
export const breakLossOf = (s) => s.breakLoss ?? BREAK_LOSS;
export const askGain = (s, id) => ASKS[id].gain * (id === 'festival' && s.situation === 'festival' ? 2 : 1);

/**
 * The farm's ledger for an offer: one row per thing, in gold per payday
 * (one-time costs spread over PAYDAYS). Shown while building a deal.
 */
export function ledger(s, o) {
  const n = s.crew.length;
  const rows = [];
  if (o.raise) rows.push({ label: `Raise: ${o.raise} × ${n} helpers`, gold: -o.raise * n, when: 'every payday' });
  if (o.foreman != null) rows.push({ label: `Foreman pay (${s.crew[o.foreman].name})`, gold: -FOREMAN_PAY, when: 'every payday' });
  if (o.breaks) rows.push({ label: `${BREAKS[o.breaks]} breaks: less work`, gold: -Math.round(INCOME * breakLossOf(s) * o.breaks * 10) / 10, when: 'every payday' });
  if (o.bonus) rows.push({ label: `Bonus: ${o.bonus} × ${n} = ${o.bonus * n}`, gold: -o.bonus * n / PAYDAYS, when: `once, ÷${PAYDAYS}` });
  if (o.shack) rows.push({ label: `Snack Shack: ${SHACK_COST}`, gold: -SHACK_COST / PAYDAYS, when: `once, ÷${PAYDAYS}` });
  if (o.hats) rows.push({ label: `Fancy hats: ${HAT_COST}`, gold: -HAT_COST / PAYDAYS, when: `once, ÷${PAYDAYS}` });
  if (o.wild) rows.push({ label: `${cap(WILDS[s.wild].thing)}: ${WILDS[s.wild].cost}`, gold: -WILDS[s.wild].cost / PAYDAYS, when: `once, ÷${PAYDAYS}` });
  for (const id of ASK_IDS) if (o[id]) rows.push({ label: cap(ASKS[id].short), gold: askGain(s, id), when: 'every payday' });
  return rows;
}

/** What the farm keeps each payday with this deal (the ledger's total). */
export function earnings(s, o) {
  const n = s.crew.length;
  let e = INCOME - o.raise * n - (o.foreman != null ? FOREMAN_PAY : 0) - INCOME * breakLossOf(s) * o.breaks
    - (o.bonus * n + (o.shack ? SHACK_COST : 0) + (o.hats ? HAT_COST : 0) + (o.wild ? WILDS[s.wild].cost : 0)) / PAYDAYS;
  for (const id of ASK_IDS) if (o[id]) e += askGain(s, id);
  return e;
}

// ---- How the crew feels ---------------------------------------------------------------

/** How much helper h likes an offer (before trust). */
export function value(h, o) {
  const w = h.w;
  let v = w.raise * o.raise + w.bonus * o.bonus + w.breaks * o.breaks + (o.shack ? w.shack : 0) + (o.hats ? w.hats : 0);
  if (o.foreman === h.id) v += w.boss;
  else if (o.foreman != null) v += w.otherBoss;
  for (const id of ASK_IDS) if (o[id]) v += w[id];
  return v;
}

/** A friendly talk lowers everyone's bottom line. */
const trustBonus = (s) => (s.trust - 50) / 25;

/** How far above helper h's bottom line an offer is: 0 or more and they'd take it in the end. */
export const satisfaction = (s, h, o) => value(h, o) + trustBonus(s) - h.bottom - (h.grudge ?? 0);

/** The lowest the crew's aim ever goes: their real last offer. */
export const FLOOR = 0.3;

/** Yes votes needed: more than half the crew. */
export const needed = (s) => Math.floor(s.crew.length / 2) + 1;

/** Everyone's vote on an offer, at the crew's current aim. Fair helpers go with the crew. */
export function votes(s, o, aim = s.aim) {
  const own = s.crew.map((h) => satisfaction(s, h, o) >= aim);
  return s.crew.map((h, i) => {
    if (h.kind !== 'fair') return own[i];
    const others = own.filter((v, j) => j !== i && v).length;
    return others >= needed(s) - 1 || own[i];
  });
}
export const passes = (s, o, aim = s.aim) => votes(s, o, aim).filter(Boolean).length >= needed(s);

/** The face a helper pulls, by how far an offer is from what they're holding out for. */
export function moodOf(d) {
  if (d >= 2.5) return 'delighted';
  if (d >= 1) return 'happy';
  if (d >= 0) return 'okay';
  if (d >= -1.5) return 'grumbly';
  return 'angry';
}
export const SPEED = { delighted: 1.3, happy: 1.15, okay: 1, grumbly: 0.8, angry: 0.6 };
export const MOOD_LABEL = { delighted: 'Fired up!', happy: 'Happy', okay: 'Okay', grumbly: 'Grumbly', angry: 'Grumpy' };

/** Live faces while you build a deal: how each helper would vote right now. */
export const preview = (s, o) => s.crew.map((h) => moodOf(satisfaction(s, h, o) - s.aim));

// ---- Searching deals --------------------------------------------------------------------

const offerCache = new Map();
/** Every possible deal (asks limited to the ones given; never the silly thing). Shared: don't change them. */
export function allOffers(s, asks = ASK_IDS) {
  const key = `${s.crew.length}|${bonusesOf(s).join()}|${asks.join()}|${s.noShack ? 0 : 1}`;
  if (offerCache.has(key)) return offerCache.get(key);
  const list = [];
  const askSets = [[]];
  for (const id of asks) for (const set of askSets.slice()) askSets.push([...set, id]);
  for (let raise = 0; raise <= RAISE_MAX; raise++) for (const bonus of bonusesOf(s))
    for (let breaks = 0; breaks < BREAKS.length; breaks++) for (const shack of s.noShack ? [false] : [false, true]) for (const hats of [false, true])
      for (const foreman of [null, ...s.crew.map((h) => h.id)]) for (const set of askSets) {
        const o = { raise, bonus, breaks, shack, hats, foreman, noStrike: false, festival: false, sing: false, wild: false };
        for (const id of set) o[id] = true;
        list.push(Object.freeze(o));
      }
  offerCache.set(key, list);
  return list;
}

/** The best deal the farm could have got, and what it earns. */
export function bestDeal(s, atTrust = Math.max(s.trust, STAR_TRUST)) {
  const t = { ...s, trust: atTrust, crew: s.crew.map((h) => ({ ...h, grudge: 0 })) };
  let best = null, be = -Infinity;
  for (const o of allOffers(t)) {
    if (!passes(t, o, FLOOR)) continue;
    const e = earnings(t, o);
    if (e > be) { be = e; best = o; }
  }
  return { offer: best, earnings: be };
}
/** Stars compare with the best deal a friendly crew would take in the end. */
export const STAR_TRUST = 70;

/** How much better an offer is for the crew than another, on average (each helper counted up to 4 either way). */
export function moved(s, from, to) {
  const d = s.crew.map((h) => Math.max(-4, Math.min(4, satisfaction(s, h, to) - satisfaction(s, h, from))));
  return d.reduce((a, b) => a + b, 0) / d.length;
}
const sameDeal = (a, b) => Object.keys(emptyOffer()).every((k) => a[k] === b[k]);
const diff = (a, b) => Object.keys(emptyOffer()).reduce((n, k) => n + (a[k] === b[k] ? 0 : 1), 0);

/**
 * The crew's own offer at their current aim: one most of them would vote
 * for, leaning towards what the spokes-helper loves (so it's never the cheapest one for the farm), and close to their
 * last offer. They only include asks the farm has already asked for.
 */
export function counterOffer(s) {
  const r = s.crew[s.rep];
  const asks = ASK_IDS.filter((id) => s.asked.has(id));
  const prev = s.counter;
  let best = null, bc = Infinity;
  for (const o of allOffers(s, asks)) {
    if (!passes(s, o)) continue;
    const score = (INCOME - earnings(s, o)) - 0.6 * value(r, o) + (prev ? 0.5 * diff(o, { ...prev, wild: false }) : 0);
    if (score < bc) { bc = score; best = o; }
  }
  const o = best ?? { ...emptyOffer(), raise: RAISE_MAX, bonus: bonusesOf(s).at(-1), breaks: 2, shack: !s.noShack, hats: true };
  // Never ask for more than last time.
  if (prev && earnings(s, o) < earnings(s, { ...prev, wild: false })) return { ...prev, wild: s.wildOn };
  return { ...o, wild: s.wildOn };
}

// ---- A new negotiation --------------------------------------------------------------------

const COST = { ask: 4, story: 3, kind: 3, jokeMiss: 5, jokeHit: -8, bluff: 10, offer: 7, firm: 5, worse: 6, comebackMiss: 5, comebackHit: -5, sorry: 3, chatter: 3 };

const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];
function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const pickSize = ([lo, hi], rng) => lo + Math.floor(rng() * (hi - lo + 1));

const KIND_LINES = [
  'You\'ve all worked really hard this year.',
  'This farm would be nothing without you lot.',
  'I brought cocoa for everyone. With marshmallows.',
];

/**
 * A new negotiation. opts: { level: 1-5, crewSize: 3-5, situation, wild,
 * noShack: the farm has a Snack Shack already, owned: silly things the farm
 * already has (they demand something else) }. Anything not given is picked
 * for the level.
 */
export function newTalk(rng = Math.random, opts = {}) {
  const level = Math.max(1, Math.min(LEVELS.length, Math.round(Number(opts.level) || 1)));
  const L = LEVELS[level - 1];
  const n = Math.max(3, Math.min(5, Math.round(Number(opts.crewSize) || pickSize(L.crew, rng))));
  const sitIds = Object.keys(SITUATIONS).filter((id) => L.hard || !SITUATIONS[id].hard);
  const situation = SITUATIONS[opts.situation] ? opts.situation : pick(sitIds, rng);

  // A mix of kinds (the same kind can turn up twice, but not everyone alike).
  let kinds, tries = 0;
  do kinds = Array.from({ length: n }, () => pick(KIND_LIST, rng));
  while (new Set(kinds).size < Math.min(3, n - 1) && ++tries < 50);
  if (tries >= 50) kinds = Array.from({ length: n }, (_, i) => KIND_LIST[i % KIND_LIST.length]);
  const names = shuffle(NAMES, rng).slice(0, n);
  const looks = shuffle([...Array(LOOK_COUNT).keys()], rng).slice(0, n);

  const crew = kinds.map((kind, i) => {
    const [lo, hi] = BOTTOM[kind];
    // Everyone's tastes are a little different, even within a kind.
    const w = Object.fromEntries(Object.entries(KINDS[kind]).map(([k, v]) => [k, v * (0.6 + 0.8 * rng())]));
    const h = { id: i, name: names[i], look: looks[i], kind, w, bottom: lo + (hi - lo) * rng() + L.shift, quirk: null, grudge: 0, dislike: null };
    if (rng() < L.dislike) {
      const d = pick(DISLIKES[kind], rng);
      w[d] = -0.6 - 0.8 * rng();
      h.dislike = d;
    }
    if (rng() < L.quirk) {
      const ok = Object.keys(QUIRKS).filter((q) => !(q === 'hatHater' && kind === 'glory'));
      h.quirk = pick(ok, rng);
      if (h.quirk === 'hatHater') w.hats = -1.2;
      if (h.quirk === 'sweetTooth') w.bonus *= 2.5;
      if (h.quirk === 'grudge') h.grudge = 0.9;
    }
    if (situation === 'heatwave') { w.breaks *= 1.3; w.shack += 0.8; }
    if (situation === 'festival') { w.festival -= 0.6; h.bottom += 0.3; }
    if (situation === 'rival') h.bottom += 0.4;
    return h;
  });
  const rep = Math.floor(rng() * n) % n;

  let trustStart = L.trust;
  if (situation === 'goodYear') trustStart += 20;
  if (situation === 'grumpy') trustStart -= 15;
  const jokes = shuffle([...JOKES.keys()], rng).slice(0, 3);
  const owned = new Set(Array.isArray(opts.owned) ? opts.owned : []);
  const wilds = WILD_IDS.filter((id) => !owned.has(id));
  const wild = WILDS[opts.wild] ? opts.wild : pick(wilds.length ? wilds : WILD_IDS, rng);
  const s = {
    version: 2,
    phase: 'talk',          // talk | offer | done
    node: 'root',
    page: 0,
    level,
    situation,
    crew,
    rep,
    patience: L.patience - (situation === 'festival' ? 10 : 0),
    maxPatience: L.patience,
    trust: trustStart,
    aim: L.aim,             // how far above their bottom lines they're holding out
    give: L.give,           // how fast they come down
    breakLoss: situation === 'rainy' ? BREAK_LOSS / 2 : BREAK_LOSS,
    bonuses: situation === 'tightBudget' ? [0, 25] : BONUSES,
    noShack: opts.noShack === true,
    wild,                   // which silly demand
    wildOn: true,           // still on the table
    wildGone: null,         // 'comeback' | 'traded'
    comebacks: shuffle([WILDS[wild].right, ...WILDS[wild].wrong.map(([t]) => t)], rng),
    used: new Set(),
    jokes,
    hitJoke: pick(jokes, rng),
    kindLine: Math.floor(rng() * KIND_LINES.length) % KIND_LINES.length,
    notes: crew.map(() => ({ want: null, price: null, story: null, quirk: null, asks: null })),
    opened: false,          // heard the opening demand
    counter: null,          // the crew's offer on the table
    mine: null,             // the farm's last offer
    asked: new Set(),       // asks the farm has put in an offer
    final: false,           // they really are at their last offer
    bluffing: false,        // "last offer!" ...but it isn't
    bluffed: false,         // a fake last offer used already
    threatened: false,
    rounds: 0,
    history: [],            // [{ who: 'farm'|'crew', offer, earnings }]
    lines: 0,
    surprise: { kind: pick(['whisper', 'cookies', 'gust', 'rooster'], rng), at: 3 + Math.floor(rng() * 4), done: false },
    outcome: null,
    events: [],
  };
  const sit = SITUATIONS[situation];
  s.events.push({ type: 'hint', text: `${sit.emoji} ${sit.title}: ${sit.text}`, situation });
  return s;
}

export const takeEvents = (s) => s.events.splice(0, s.events.length);

const say = (s, who, text, mood) => s.events.push({ type: 'say', who, text, mood });
const repOf = (s) => s.crew[s.rep];
/** Someone other than the spokes-helper (for nods and tells). */
const sidekick = (s) => s.crew[(s.rep + 1) % s.crew.length];

/** A deal in words: "a raise of 4, long breaks and fancy hats". */
export function dealWords(s, o) {
  const bits = [];
  if (o.raise) bits.push(`a raise of ${o.raise}`);
  if (o.bonus) bits.push(`a bonus of ${o.bonus} each`);
  if (o.breaks) bits.push(`${BREAKS[o.breaks].toLowerCase()} breaks`);
  if (o.shack) bits.push('a Snack Shack');
  if (o.hats) bits.push('fancy hats');
  if (o.foreman != null) bits.push(`${s.crew[o.foreman].name} as Foreman`);
  if (o.wild) bits.push(WILDS[s.wild].thing.toUpperCase());
  const gives = bits.length ? (bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits.at(-1)}` : bits[0]) : 'nothing at all';
  const asks = ASK_IDS.filter((id) => o[id]).map((id) => ASKS[id].short);
  return asks.length ? `${gives}, if you agree to ${asks.length > 1 ? `${asks.slice(0, -1).join(', ')} and ${asks.at(-1)}` : asks[0]}` : gives;
}

// ---- The menu ---------------------------------------------------------------------------

export const MENU_MAX = 4;
const PAGE = 2;

/** The lines you can say right now: [{ id, text }], never more than MENU_MAX. */
export function menu(s, known = new Set()) {
  if (s.phase !== 'talk') return [];
  const fresh = (id) => !s.used.has(id);
  const m = [];
  const add = (id, text) => m.push({ id, text });
  const n = s.node;
  if (n === 'root') {
    if (!s.opened) add('what', 'So... what\'s all this about?');
    else {
      add('offer', s.mine ? 'How about THIS instead...' : 'Let me make you an offer...');
      add('accept', 'Fine. I accept YOUR offer.');
    }
    add('people', 'Talk to one of them...');
    add('more', 'Say something else...');
  } else if (n === 'people') {
    if (s.crew.length <= MENU_MAX - 1) s.crew.forEach((h) => add(`talk:${h.id}`, `Can I talk to ${h.name}?`));
    else {
      s.crew.slice(s.page * PAGE, s.page * PAGE + PAGE).forEach((h) => add(`talk:${h.id}`, `Can I talk to ${h.name}?`));
      add('page', 'Someone else...');
    }
    add('back', 'Never mind.');
  } else if (n.startsWith('helper:')) {
    const id = Number(n.split(':')[1]);
    const nm = s.crew[id].name;
    if (fresh(`want:${id}`)) add(`want:${id}`, `What would make you happy, ${nm}?`);
    else if (!s.notes[id].price) add(`price:${id}`, 'What\'s the least you\'d take?');
    if (fresh(`story:${id}`)) add(`story:${id}`, 'Tell me about yourself.');
    if (s.crew[id].quirk === 'grudge' && s.notes[id].quirk && fresh(`sorry:${id}`)) add(`sorry:${id}`, `I'm really sorry I forgot your birthday, ${nm}.`);
    add('back', 'Thanks. (Back to the table.)');
  } else if (n === 'more') {
    if (s.opened && s.wildOn) add('wild', `About ${WILDS[s.wild].thing}...`);
    if (niceLines(s).length) add('nice', 'Be nice...');
    add('tough', 'Get tough...');
    add('back', 'Never mind.');
  } else if (n === 'wild') {
    s.comebacks.forEach((c, i) => fresh(`comeback:${i}`) && add(`comeback:${i}`, known.has(c) ? `★ ${c}` : c));
    add('back', 'Er... never mind.');
  } else if (n === 'nice') {
    m.push(...niceLines(s));
    add('back', 'Er... never mind.');
  } else if (n === 'jokes') {
    s.jokes.forEach((j) => fresh(`joke:${j}`) && add(`joke:${j}`, JOKES[j]));
    add('back', 'Er... never mind.');
  } else if (n === 'tough') {
    if (fresh('bluff') && s.situation !== 'rival') add('bluff', 'I could always hire a whole new crew...');
    add('leave', 'No deal. Back to work, everyone!');
    add('back', 'Let\'s keep talking.');
  } else if (n === 'leave') {
    add('leaveYes', 'Yes. No deal. Back to work!');
    add('back', 'Wait, no! Let\'s keep talking.');
  }
  return m.slice(0, MENU_MAX);
}

function niceLines(s) {
  const out = [];
  if (!s.used.has(`kind:${s.kindLine}`)) out.push({ id: `kind:${s.kindLine}`, text: KIND_LINES[s.kindLine] });
  if (s.jokes.some((j) => !s.used.has(`joke:${j}`))) out.push({ id: 'jokes', text: 'Want to hear a joke?' });
  return out;
}

// ---- Saying things -----------------------------------------------------------------------

/** Lines that just move around the menu (free, and can be picked again). */
const NAV = new Set(['accept', 'back', 'people', 'more', 'nice', 'tough', 'page', 'leave', 'offer', 'jokes', 'talk', 'wild']);

/** Say a line from the menu. (Talking to a helper also works by tapping them.) */
export function choose(s, id, rng = Math.random) {
  if (s.phase !== 'talk') return;
  let line = menu(s).find((m) => m.id === id);
  if (!line && /^talk:\d+$/.test(id) && s.crew[Number(id.split(':')[1])]) line = { id, text: '' };
  if (!line) return;
  const [verb, arg] = id.split(':');
  if (!NAV.has(verb) && verb !== 'leaveYes') say(s, 'farmer', line.text);
  if (!NAV.has(verb)) s.used.add(id);
  const h = ['talk', 'want', 'price', 'story', 'sorry'].includes(verb) ? s.crew[Number(arg)] : null;
  const before = s.patience;
  switch (verb) {
    case 'what': {
      burn(s, COST.ask);
      s.opened = true;
      s.counter = counterOffer(s);
      s.history.push({ who: 'crew', offer: { ...s.counter }, earnings: earnings(s, s.counter) });
      const r = repOf(s);
      say(s, r.id, `We want ${dealWords(s, { ...s.counter, wild: false })}...`, 'angry');
      say(s, r.id, WILDS[s.wild].demand, 'angry');
      say(s, sidekick(s).id, pick(['YEAH!', 'You heard them!', 'What they said!'], rng), 'angry');
      s.events.push({ type: 'chant' });
      s.events.push({ type: 'hint', text: 'That\'s their opening demand. They\'ll come down... if you play it right.' });
      break;
    }
    case 'offer': s.phase = 'offer'; break;
    case 'accept': {
      s.used.add('accept');
      say(s, 'farmer', s.counter.wild ? `Fine. I accept. ${cap(WILDS[s.wild].thing)} and all.` : 'Fine. I accept your offer.');
      if (s.counter.wild) say(s, s.rep, '...Wait, REALLY? The whole thing? Wow. Okay!', 'delighted');
      finish(s, 'deal', { ...s.counter });
      break;
    }
    case 'people': s.node = 'people'; s.page = 0; break;
    case 'page': s.page = (s.page + 1) % Math.ceil(s.crew.length / PAGE); break;
    case 'more': s.node = 'more'; break;
    case 'nice': s.node = 'nice'; break;
    case 'tough': s.node = 'tough'; break;
    case 'wild': {
      s.node = 'wild';
      say(s, 'farmer', `About ${WILDS[s.wild].thing}...`);
      say(s, s.rep, pick(['Yes? What about it?', 'It\'s NOT up for discussion!', 'Don\'t you DARE take that off the table!'], rng), 'angry');
      break;
    }
    case 'comeback': {
      const text = s.comebacks[Number(arg)];
      const W = WILDS[s.wild];
      if (text === W.right) {
        burn(s, COST.comebackHit);
        trust(s, 6);
        say(s, s.rep, '...PFFFT! HA HA HA! Okay, okay. Forget it. No ' + W.thing.replace(/^(a|an) /, '') + '.', 'delighted');
        s.events.push({ type: 'laugh' });
        s.events.push({ type: 'comeback', text, wild: s.wild });
        dropWild(s, 'comeback');
        s.node = 'root';
      } else {
        burn(s, COST.comebackMiss);
        say(s, s.rep, W.wrong.find(([t]) => t === text)[1], 'angry');
        s.events.push({ type: 'groan' });
        if (!s.comebacks.some((c, i) => !s.used.has(`comeback:${i}`))) s.node = 'root';
      }
      break;
    }
    case 'talk': {
      s.node = `helper:${h.id}`;
      say(s, 'farmer', `${h.name}, can we talk?`);
      say(s, h.id, h.id === s.rep ? pick(['I\'m listening, boss.', 'Make it quick, boss.'], rng)
        : h.quirk === 'chatterbox' ? 'Ooh! Yes! Hello! What do you want to know?' : pick(['Me? Um. Okay.', 'Sure, boss.', 'Hmm? Oh, hi.'], rng), 'okay');
      break;
    }
    case 'want': {
      burn(s, COST.ask);
      const text = {
        money: ['Gold, boss. Shiny, jingly gold! A raise every payday.', 'Money! A raise. Every. Single. Payday.'],
        rest: ['*yawn* ...A break. A long one. With snacks.', 'Breaks, boss. And a Snack Shack. I just want to sit down and munch.'],
        glory: ['Look at this plain old cap! I want a FANCY hat. Or... to be Foreman!', 'I want to be somebody! A fancy hat. Or Foreman. Or both!'],
        fair: ['I just want everyone treated fair. If the crew is happy, I\'m happy.', 'Whatever\'s fair for all of us. I go with the crew.'],
      }[h.kind];
      say(s, h.id, pick(text, rng), 'okay');
      const note = s.notes[h.id];
      note.want = WANT_NOTE[h.kind];
      if (h.dislike) {
        say(s, h.id, DISLIKE[h.dislike].line, 'grumbly');
        note.want += `. ${DISLIKE[h.dislike].note}`;
      }
      // How they feel about the farm's asks: the one they hate most, and one they'd love.
      const asks = [];
      const worst = ASK_IDS.slice().sort((a, b) => h.w[a] - h.w[b])[0];
      if (h.w[worst] <= -1) { say(s, h.id, ASK_HATE[worst][0], 'grumbly'); asks.push(ASK_HATE[worst][1]); }
      const love = ASK_IDS.find((a) => h.w[a] >= 0.8 && ASK_LOVE[a]);
      if (love) { say(s, h.id, ASK_LOVE[love][0], 'happy'); asks.push(ASK_LOVE[love][1]); }
      if (!asks.length) { say(s, h.id, 'Saturdays, singing, promises... I don\'t mind much, really.', 'okay'); asks.push('Doesn\'t mind your asks much'); }
      note.asks = asks.join('. ');
      trust(s, 3);
      break;
    }
    case 'price': {
      burn(s, COST.ask);
      const need = h.quirk === 'chatterbox' ? 0 : h.quirk === 'suspicious' ? 75 : 55;
      if (s.trust < need) {
        say(s, h.id, h.quirk === 'suspicious' ? 'Ha! I don\'t tell bosses things. Not yet, anyway.' : 'Hmm. I don\'t know you well enough to say that, boss.', 'shifty');
        s.events.push({ type: 'hint', text: 'Be friendly first: they\'ll open up when they trust you more.' });
        s.used.delete(id);
        break;
      }
      const price = priceHint(s, h);
      say(s, h.id, price.text, 'okay');
      s.notes[h.id].price = price.note;
      break;
    }
    case 'story': {
      burn(s, COST.story);
      const text = {
        money: [['I\'m saving up for a candy-cane bicycle! A big bonus would get me there SO fast.', 'Saving for a bike: likes a bonus'],
          ['My little brother wants a gumball machine for his birthday. They cost a LOT.', 'Saving up: gold helps']],
        rest: [['I work the sunrise shift. Since before the rooster! My feet are SO tired.', 'Very tired'],
          ['I haven\'t had a proper nap since spring. A NAP, boss.', 'Needs a nap. Badly.']],
        glory: [['My grandma was Foreman of the whole Jelly Bean Farm. I want to make her proud.', 'Wants to be like grandma, the Foreman'],
          ['Everyone on the Lollipop Farm has fancy hats. I feel so plain!', 'Feels plain: hats or Foreman']],
        fair: [['Last year the Lollipop Crew got a Snack Shack and we didn\'t. Not fair!', 'A Snack Shack for everyone would help'],
          ['My job is looking after this lot. If THEY\'RE happy, I\'m happy.', 'Happy if the crew is happy']],
      }[h.kind];
      const [t, note] = pick(text, rng);
      say(s, h.id, t, 'happy');
      s.notes[h.id].story = note;
      if (h.quirk) {
        say(s, h.id, QUIRKS[h.quirk].line, h.quirk === 'grudge' ? 'grumbly' : 'okay');
        s.notes[h.id].quirk = QUIRKS[h.quirk].note;
      }
      trust(s, 6);
      break;
    }
    case 'sorry': {
      burn(s, COST.sorry);
      h.grudge = 0;
      s.notes[h.id].quirk = 'Forgave you for the birthday!';
      say(s, h.id, '...Aww. Okay. Apology accepted, boss.', 'happy');
      trust(s, 4);
      break;
    }
    case 'kind': {
      burn(s, COST.kind);
      say(s, s.rep, pick(['...Hmph. Well. Thanks, boss.', '...That\'s nice of you to say. I suppose.', 'Oh. Um. Thanks.'], rng), 'okay');
      trust(s, 10);
      s.node = 'root';
      break;
    }
    case 'jokes': {
      s.node = 'jokes';
      say(s, 'farmer', 'Want to hear a joke?');
      say(s, s.rep, pick(['...Go on then.', 'This better be good.', 'Fine. ONE joke.'], rng), 'grumbly');
      break;
    }
    case 'joke': {
      const clown = s.crew.find((c) => c.quirk === 'clown');
      const strong = s.situation === 'grumpy' ? 2 : 1;
      if (Number(arg) === s.hitJoke) {
        burn(s, COST.jokeHit);
        trust(s, 6 * strong + (clown ? 4 : 0));
        say(s, s.rep, pick(['Ha! HA HA! Okay, that was a good one.', 'Pffft! HAHA! Stop it!', 'HA! Oh, that\'s TERRIBLE. I love it.'], rng), 'delighted');
        s.events.push({ type: 'laugh' });
      } else if (clown) {
        trust(s, 2 * strong);
        say(s, clown.id, 'HAHAHA! I get it! ...The rest of you don\'t, but I DO!', 'delighted');
        s.events.push({ type: 'hint', text: `${clown.name} loves any joke!` });
      } else {
        burn(s, COST.jokeMiss);
        say(s, s.rep, pick(['Booooo.', 'Is that it?', '*crickets*'], rng), 'grumbly');
        s.events.push({ type: 'groan' });
      }
      s.node = 'root';
      break;
    }
    case 'bluff': {
      burn(s, COST.bluff);
      s.threatened = true;
      if (s.trust >= 60) {
        say(s, s.rep, 'You... wouldn\'t. Would you?', 'shifty');
        s.events.push({ type: 'hint', text: 'They look worried. They\'ll hold out for less, but they trust you less now.' });
        s.aim = Math.max(FLOOR, s.aim - 1.2);
        const proud = s.crew.find((c) => c.quirk === 'proud');
        if (proud) { proud.bottom += 1.5; say(s, proud.id, 'How DARE you! Now I want MORE!', 'angry'); }
        if (s.counter) s.counter = counterOffer(s);
      } else {
        say(s, s.rep, 'Ha! Nobody else would work for YOU!', 'angry');
      }
      trust(s, -12);
      s.node = 'root';
      break;
    }
    case 'leave': {
      s.node = 'leave';
      s.events.push({ type: 'hint', text: `With no deal, they'll work slowly, and ${quitters(s)} of them will quit.` });
      break;
    }
    case 'leaveYes': {
      say(s, 'farmer', 'No deal. Back to work, everyone!');
      finish(s, 'noDeal', emptyOffer());
      break;
    }
    case 'back': s.node = 'root'; break;
  }
  if (s.phase === 'talk' && h && verb !== 'talk' && h.quirk === 'chatterbox' && s.patience < before) burn(s, COST.chatter);
  if (s.patience < before) s.lines++;
  if (s.phase === 'talk') surprise(s, rng);
  if (s.phase === 'talk') checkCandle(s);
}

function trust(s, d) { s.trust = Math.max(0, Math.min(100, s.trust + d)); }
function burn(s, n) { s.patience = Math.max(0, Math.min(s.maxPatience, s.patience - n)); }

function dropWild(s, how) {
  s.wildOn = false;
  s.wildGone = how;
  if (s.counter) s.counter = { ...s.counter, wild: false };
}

function surprise(s, rng) {
  const sp = s.surprise;
  if (!sp || sp.done || s.lines < sp.at) return;
  sp.done = true;
  if (sp.kind === 'whisper') {
    const who = s.crew.filter((c) => c.id !== s.rep && !s.notes[c.id].price);
    if (!who.length) { sp.kind = 'cookies'; sp.done = false; surprise(s, rng); return; }
    const h = pick(who, rng);
    const price = priceHint(s, h);
    s.notes[h.id].price = price.note;
    say(s, h.id, `Psst! Boss! Don't tell ${repOf(s).name}, but... ${price.text.replace('Honestly? ', '')}`, 'shifty');
    s.events.push({ type: 'hint', text: `${h.name} whispered a secret. It's in your notebook!` });
  } else if (sp.kind === 'cookies') {
    s.events.push({ type: 'hint', text: '🍪 Grandma pops in with a tray of warm cookies!' });
    say(s, s.rep, 'Ooh... are those snickerdoodles? ...Fine. We can talk a bit longer.', 'happy');
    burn(s, -15);
    trust(s, 5);
    s.events.push({ type: 'laugh' });
  } else if (sp.kind === 'gust') {
    s.events.push({ type: 'hint', text: '💨 WHOOSH! A gust of wind blows through the barn door!' });
    say(s, s.rep, 'Whoa! Look at the candle! Better hurry up, boss.', 'shifty');
    burn(s, 12);
  } else if (sp.kind === 'rooster') {
    s.events.push({ type: 'hint', text: '🐓 A rooster flaps onto the table and knocks over the cocoa!' });
    say(s, s.rep, 'HA! Get off, you silly bird! Hahaha!', 'delighted');
    trust(s, 8);
    s.events.push({ type: 'laugh' });
  }
}

function checkCandle(s) {
  if (s.patience <= 0) {
    say(s, s.rep, 'That\'s it! The candle\'s out. We\'re going HOME!', 'angry');
    finish(s, 'walkout', emptyOffer());
  } else if (s.patience <= 30 && !s.warned) {
    s.warned = true;
    say(s, s.rep, 'The candle\'s getting low, boss. Better make a deal soon!', 'grumbly');
  }
}

/** What a helper says when asked the least they'd take: the cheapest single thing that reaches their bottom line. */
function priceHint(s, h) {
  if (h.kind === 'fair') return { text: 'If most of the crew says yes, so do I. We stick together!', note: 'Votes with the crew' };
  const tries = [
    ...Array.from({ length: RAISE_MAX }, (_, i) => [{ ...emptyOffer(), raise: i + 1 }, `a raise of ${i + 1}`]),
    [{ ...emptyOffer(), breaks: 1 }, 'short breaks'], [{ ...emptyOffer(), breaks: 2 }, 'long breaks'],
    ...(s.noShack ? [] : [[{ ...emptyOffer(), shack: true }, 'a Snack Shack']]), [{ ...emptyOffer(), hats: true }, 'fancy hats'],
    [{ ...emptyOffer(), foreman: h.id }, 'being Foreman'],
    ...bonusesOf(s).filter((b) => b > 0).map((b) => [{ ...emptyOffer(), bonus: b }, `a bonus of ${b}`]),
  ];
  const ok = tries.filter(([o]) => satisfaction(s, h, o) >= 0).map(([o, t]) => [INCOME - earnings(s, o), t]);
  ok.sort((a, b) => a[0] - b[0]);
  if (!ok.length) return { text: 'In the end? More than one thing, boss. Maybe a raise AND something nice.', note: 'In the end: needs a mix of things' };
  const best = ok.slice(0, 2).map(([, t]) => t);
  return {
    text: best.length > 1 ? `Honestly? In the end, ${best[0]} would do it. Or ${best[1]}. But don't tell the others!` : `Honestly? In the end, ${best[0]} would do it.`,
    note: `In the end: ${best.join(' or ')}`,
  };
}

// ---- Offers and counter-offers ------------------------------------------------------------

/** Put a deal on the table. They vote; if it's a no, they come down a bit and make their own offer. */
export function propose(s, o, rng = Math.random) {
  if (s.phase !== 'offer') return;
  o = { ...o, wild: false, shack: Boolean(o.shack) && !s.noShack };
  s.rounds++;
  burn(s, COST.offer);
  for (const id of ASK_IDS) if (o[id]) s.asked.add(id);
  say(s, 'farmer', `How about ${dealWords(s, o)}?`);
  s.history.push({ who: 'farm', offer: { ...o }, earnings: earnings(s, o) });
  const v = votes(s, o);
  s.events.push({ type: 'votes', votes: v, moods: preview(s, o) });
  s.phase = 'talk';
  s.node = 'root';
  if (v.filter(Boolean).length >= needed(s)) return finish(s, 'deal', o);

  const r = repOf(s);
  const prev = s.mine;
  s.mine = { ...o };
  const wasBluffing = s.bluffing;
  let firm = false;
  s.bluffing = false;
  let give;
  if (!prev) {
    // A first offer: a lowball gets laughed at, but they still come down a little.
    const gap = s.aim - s.crew.map((h) => satisfaction(s, h, o)).sort((a, b) => b - a)[needed(s) - 1];
    say(s, r.id, gap > 5 ? pick(['HA! My hamster earns more than that!', 'Is that a JOKE? Where\'s the rest of it?', 'That\'s not an offer, that\'s a SNACK.'], rng)
      : gap > 2 ? pick(['Hmm. Not even close, boss.', 'Nope. Try again.'], rng) : pick(['Ooh, getting warmer...', 'Hmm. Nearly. NEARLY.'], rng), gap > 5 ? 'angry' : 'grumbly');
    give = s.give;
  } else {
    const d = moved(s, prev, o);
    if (d < -0.5) {
      say(s, r.id, 'Hey! That\'s WORSE than last time!', 'angry');
      s.events.push({ type: 'hint', text: 'Going backwards makes them cross. They won\'t budge this round.' });
      trust(s, -6);
      burn(s, COST.worse);
      give = 0;
    } else if (d <= 0.2) {
      if (s.final) {
        say(s, r.id, 'We SAID that was our last offer. We meant it!', 'angry');
        say(s, sidekick(s).id, 'Yep. Arms folded. See?', 'angry');
        give = 0;
      } else if (wasBluffing) {
        say(s, r.id, '...Okay, okay. Maybe it wasn\'t QUITE our last offer.', 'shifty');
        s.events.push({ type: 'hint', text: 'They were bluffing! Holding firm worked.' });
        give = s.give + 0.6;
      } else {
        say(s, r.id, s.wildGone === 'traded' && s.history.filter((x) => x.who === 'crew').length >= 2 && !s.reminded
          ? `We dropped ${WILDS[s.wild].thing}! Your turn to give something!` : pick(['You didn\'t budge an inch!', 'Same old offer? Hmph.', 'Oh, come ON, boss.'], rng), 'grumbly');
        if (s.reminded && s.firm) say(s, sidekick(s).id, 'We\'re not moving till YOU do!', 'angry');
        s.reminded = true;
        burn(s, COST.firm);
        give = s.give * (s.firm ? 0.2 : 0.4);
        firm = true;
      }
    } else if (d > 2.5) {
      say(s, r.id, pick(['Ooh! The boss is in a GIVING mood!', 'Whoa, look at that! Maybe there\'s MORE where that came from...'], rng), 'happy');
      s.events.push({ type: 'hint', text: 'You gave a lot at once: now they think there\'s more. They\'ll come down slowly.' });
      give = s.give * 0.4;
    } else {
      say(s, r.id, pick(['Okay. You moved. So will we.', 'Hmm. That\'s more like it.', 'Now we\'re talking. A bit.'], rng), 'okay');
      give = s.give + 0.85 * d;
    }
  }

  s.firm = firm;
  // Instead of really coming down, they might "give up" the silly thing.
  const crewOffers = s.history.filter((x) => x.who === 'crew').length;
  if (s.wildOn && give > 0 && (crewOffers >= 3 || (crewOffers >= 2 && rng() < 0.5))) {
    say(s, r.id, `FINE. We'll drop ${WILDS[s.wild].thing}. That's a HUGE thing to give up, you know!`, 'grumbly');
    s.events.push({ type: 'hint', text: `It was a silly demand anyway: they didn't really come down this round.` });
    dropWild(s, 'traded');
    give = 0;
  }
  s.aim = Math.max(FLOOR, s.aim - give);
  s.counter = counterOffer(s);
  s.history.push({ who: 'crew', offer: { ...s.counter }, earnings: earnings(s, s.counter) });
  say(s, r.id, `Here's OUR offer: ${dealWords(s, s.counter)}.`, 'okay');
  if (earnings(s, s.counter) >= earnings(s, o)) s.events.push({ type: 'hint', text: 'Psst: their offer is actually BETTER for the farm than yours! Check the ledger.' });

  // "That's our LAST offer!": true at the floor, sometimes a bluff before it.
  if (s.aim <= FLOOR + 1e-9 && !s.final) {
    s.final = true;
    say(s, r.id, 'And that\'s our LAST offer. Really!', 'angry');
    say(s, sidekick(s).id, 'Really really. *folds arms*', 'angry');
  } else if (!s.final && !s.bluffed && s.aim <= 2.2 && s.situation !== 'rival' && rng() < LEVELS[s.level - 1].bluff) {
    s.bluffed = true;
    s.bluffing = true;
    say(s, r.id, 'And that\'s our LAST offer. Really!', 'angry');
    say(s, sidekick(s).id, pick(['...*whistles and looks at the ceiling*', '...Yes. Um. Totally last. *looks at shoes*', '*sweats* Yep! Definitely! Mm-hm!'], rng), 'shifty');
  }
  checkCandle(s);
}

/** Back out of building a deal. */
export function cancelOffer(s) {
  if (s.phase === 'offer') { s.phase = 'talk'; s.node = 'root'; }
}

// ---- How it ends -------------------------------------------------------------------------

/**
 * What goes back to the farm when it's over (see settleStrike in
 * js/game/rules.js): the silly thing goes by name, so the farm can put it up.
 */
export function farmResult(s) {
  const o = s.outcome;
  if (!o) return null;
  return {
    type: 'strike-done', kind: o.kind, breakLoss: breakLossOf(s),
    offer: { ...o.offer, wild: o.offer.wild ? s.wild : null },
    repName: s.crew[s.rep].name,
    crew: o.crew.map((c) => ({ speed: c.speed, stays: c.stays, mood: c.mood })),
  };
}

export const quitters = (s) => Math.floor(s.crew.length / 2) + (s.situation === 'rival' ? 1 : 0);

/** Stars for a deal, by gold per payday left on the table (a bigger crew gets a bit more room). */
export function starsFor(left, crewSize = 4) {
  const k = crewSize / 4;
  return left <= 1 * k ? 5 : left <= 3 * k ? 4 : left <= 6 * k ? 3 : left <= 10 * k ? 2 : 1;
}

function finish(s, kind, o) {
  let crew;
  if (kind === 'walkout') crew = s.crew.map(() => ({ mood: 'angry', speed: 0, stays: false }));
  else if (kind === 'noDeal') {
    const order = s.crew.map((h) => [h.id, satisfaction(s, h, o)]).sort((a, b) => a[1] - b[1]).map(([id]) => id);
    const quit = new Set(order.slice(0, quitters(s)));
    crew = s.crew.map((h) => ({ mood: 'angry', speed: SPEED.angry, stays: !quit.has(h.id) }));
  } else {
    crew = s.crew.map((h) => {
      const mood = moodOf(satisfaction(s, h, o));
      return { mood, speed: SPEED[mood], stays: true };
    });
  }
  const best = bestDeal(s);
  const earn = kind === 'deal' ? earnings(s, o) : kind === 'noDeal' ? INCOME * (1 - quitters(s) / s.crew.length) * SPEED.angry : 0;
  const bestEarn = Math.max(best.earnings, earn);
  const left = Math.max(0, bestEarn - earn);
  s.outcome = {
    kind, offer: o, crew,
    earnings: Math.round(earn), before: INCOME,
    best: Math.round(bestEarn), bestOffer: best.offer, left: Math.round(left * 10) / 10,
    stars: kind === 'deal' ? starsFor(left, s.crew.length) : 0,
    reputation: Math.max(1, Math.min(5, Math.round(s.trust / 20))),
    rounds: s.rounds,
    wildGone: s.wildGone,
    level: s.level,
  };
  s.phase = 'done';
  s.events.push({ type: 'done', outcome: s.outcome });
  if (kind === 'deal') {
    const top = crew.filter((c) => c.mood === 'delighted').length;
    say(s, s.rep, top >= 2 ? 'DEAL! Woo-hoo! Back to work, crew. Let\'s show \'em!' : crew.some((c) => c.mood === 'grumbly' || c.mood === 'angry') ? 'Fine. Deal. ...Hmph.' : 'Deal! Back to work, crew.', top >= 2 ? 'delighted' : 'okay');
  } else if (kind === 'noDeal') {
    say(s, s.rep, 'Fine! We\'ll work. SLOWLY.', 'angry');
  }
}
