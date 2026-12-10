// The Big Table: rules for a helper strike negotiation (pure, no drawing).
//
// The crew has gone on strike. Their spokes-helper makes a big public demand,
// but each helper secretly wants something different, and each has a hidden
// "least I'll take". Talk to them (a Monkey Island style dialog tree) to find
// out, keep them on side, then put a deal on the table. Most of the crew must
// vote yes.
//
// Every game is different: a new crew (3 to 5 helpers, any of them can be the
// spokes-helper), each with their own tastes and maybe a quirk, a situation
// card for the week, different jokes, and a surprise partway through. Levels
// 1 to 5 make the crew tougher.
//
// Every line you say burns the patience candle. If it burns out, the whole
// crew walks off. A generous deal makes them work extra hard; a stingy one
// makes them slow. The score is what the farm earns each payday afterwards,
// compared with the best deal that was possible.
//
// The menu never shows more than 4 lines: some lines open a smaller menu,
// and lines change as things are said.
//
// State is a plain object changed in place. Things to show (speech, votes)
// go into s.events; take them with takeEvents(s).

// ---- The crew -----------------------------------------------------------------------

/** What each kind of helper cares about: how much one unit of each card is worth. */
export const KINDS = {
  money: { raise: 0.6, bonus: 0.03, breaks: 0.3, hats: 0.3, boss: 1, otherBoss: -0.5 },
  rest: { raise: 0.2, bonus: 0.01, breaks: 2.0, hats: 0.3, boss: -1, otherBoss: 0 },
  glory: { raise: 0.25, bonus: 0.01, breaks: 0.3, hats: 2.5, boss: 3, otherBoss: -1.5 },
  fair: { raise: 0.4, bonus: 0.015, breaks: 0.8, hats: 0.8, boss: 0.5, otherBoss: -0.5 },
};
const KIND_LIST = Object.keys(KINDS);
/** What a helper of each kind might dislike (they say so when you ask what they want). */
const DISLIKES = { money: ['breaks', 'hats'], rest: ['hats', 'otherBoss'], glory: ['breaks'], fair: ['otherBoss'] };
const DISLIKE = {
  breaks: { line: 'And NO breaks. Breaks are boring! I\'d rather be busy.', note: 'Hates breaks!' },
  hats: { line: 'But fancy hats? Pfft. What a waste of gold.', note: 'Thinks hats are silly' },
  otherBoss: { line: 'And nobody\'s going to be Foreman over ME. No way.', note: 'Doesn\'t want a Foreman' },
};
/** Each kind's hidden "least I'll take", picked at random in this range. */
const BOTTOM = { money: [2.8, 4.0], rest: [2.6, 3.6], glory: [2.2, 3.2], fair: [2.2, 3.0] };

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

// ---- Levels and situations -------------------------------------------------------------

/** The ladder: each level is a tougher crew. */
export const LEVELS = [
  { name: 'Easy Crew', dislike: 0.15, crew: [3, 3], quirk: 0.15, shift: -0.6, patience: 120, trust: 50, hard: false },
  { name: 'Grumbly Crew', dislike: 0.25, crew: [3, 4], quirk: 0.3, shift: -0.3, patience: 110, trust: 40, hard: false },
  { name: 'Tough Crew', dislike: 0.4, crew: [4, 4], quirk: 0.45, shift: 0, patience: 100, trust: 40, hard: true },
  { name: 'Really Tough Crew', dislike: 0.5, crew: [4, 5], quirk: 0.6, shift: 0.3, patience: 95, trust: 35, hard: true },
  { name: 'The Toughest Crew in Candy Land', dislike: 0.6, crew: [5, 5], quirk: 0.75, shift: 0.55, patience: 90, trust: 35, hard: true },
];

/** This week on the farm: changes what the crew wants, and how the talk goes. */
export const SITUATIONS = {
  normal: { emoji: '🌤️', title: 'An ordinary week', text: 'Nothing special going on. Just a strike!' },
  goodYear: { emoji: '🌟', title: 'Best harvest ever', text: 'Everyone\'s in a good mood: they trust you a bit more.' },
  heatwave: { emoji: '☀️', title: 'Heatwave!', text: 'It\'s SO hot. Breaks and (sun) hats matter more this week.' },
  rainy: { emoji: '🌧️', title: 'Rainy week', text: 'Not much to do in the rain: breaks cost half as much work.' },
  festival: { emoji: '🎪', title: 'Harvest Festival tomorrow!', text: 'They know you need them. They want more, and the candle is shorter.', hard: true },
  tightBudget: { emoji: '🪙', title: 'Tight budget', text: 'The piggy bank is nearly empty: bonuses can only be small.', hard: true },
  rival: { emoji: '🏚️', title: 'A rival farm is hiring', text: 'No bluffing this time, and without a deal more of them will quit.', hard: true },
  grumpy: { emoji: '😾', title: 'Grumpy Monday', text: 'Everyone got up on the wrong side of the hay. But a good joke works wonders.', hard: true },
};

// ---- Deals --------------------------------------------------------------------------

/** What can go in a deal. Raise and bonus are per helper. */
export const RAISES = [0, 2, 4, 6, 8, 10];      // gold per payday, each
export const BREAKS = ['None', 'Short', 'Long'];
/** Each step of breaks: this much less work. */
export const BREAK_LOSS = 0.05;
export const BONUSES = [0, 25, 50, 100];         // gold now, each
export const HAT_COST = 30;                      // fancy hats for everyone, once
export const FOREMAN_PAY = 3;                    // extra per payday
/** The farm's earnings each payday before the strike. */
export const INCOME = 100;
/** One-time costs count as spread over this many paydays in the score. */
export const PAYDAYS = 10;

export const emptyOffer = () => ({ raise: 0, breaks: 0, hats: false, foreman: null, bonus: 0 });

/** How much helper h likes an offer (before trust). */
export function value(h, o) {
  const w = h.w ?? KINDS[h.kind];
  let v = w.raise * o.raise + w.bonus * o.bonus + w.breaks * o.breaks + (o.hats ? w.hats : 0);
  if (o.foreman === h.id) v += w.boss;
  else if (o.foreman != null) v += w.otherBoss;
  return v;
}

/** How trust changes what everyone will accept: friendly talks need less. */
const trustBonus = (s) => (s.trust - 50) / 25;

/** How happy helper h would be with an offer: 0 or more means yes. */
export const satisfaction = (s, h, o) => value(h, o) + trustBonus(s) - h.bottom - (h.grudge ?? 0);

/** The face a helper pulls at a satisfaction: their tell. */
export function moodOf(sat) {
  if (sat >= 3) return 'delighted';
  if (sat >= 1.2) return 'happy';
  if (sat >= 0) return 'okay';
  if (sat >= -1.5) return 'grumbly';
  return 'angry';
}

/** Work speed for a mood: paid well, they work extra hard. */
export const SPEED = { delighted: 1.3, happy: 1.15, okay: 1, grumbly: 0.8, angry: 0.6 };
export const MOOD_LABEL = { delighted: 'Fired up!', happy: 'Happy', okay: 'Okay', grumbly: 'Grumbly', angry: 'Grumpy' };

/** Yes votes needed: more than half the crew. */
export const needed = (s) => Math.floor(s.crew.length / 2) + 1;

/** Everyone's vote on an offer. Fair helpers go with the crew. */
export function votes(s, o) {
  const own = s.crew.map((h) => satisfaction(s, h, o) >= 0);
  return s.crew.map((h, i) => {
    if (h.kind !== 'fair') return own[i];
    const others = own.filter((v, j) => j !== i && v).length;
    return others >= needed(s) - 1 || own[i];
  });
}
export const passes = (s, o) => votes(s, o).filter(Boolean).length >= needed(s);

/** This week's work lost per step of breaks. */
export const breakLossOf = (s) => s.breakLoss ?? BREAK_LOSS;
/** Bonuses allowed this week. */
export const bonusesOf = (s) => s.bonuses ?? BONUSES;

/** What the farm earns each payday with this crew and deal (one-time costs spread out). */
export function earnings(s, o, crew = s.crew.map((h) => ({ speed: SPEED[moodOf(satisfaction(s, h, o))], stays: true }))) {
  const work = crew.reduce((a, c) => a + (c.stays ? c.speed : 0), 0) / s.crew.length;
  // Pay counts as if the crew were four, so scores compare between crew sizes.
  const per = 4 / s.crew.length;
  const wages = o.raise * crew.filter((c) => c.stays).length * per + (o.foreman != null ? FOREMAN_PAY : 0);
  const once = (o.hats ? HAT_COST : 0) + o.bonus * s.crew.length * per;
  return INCOME * work * (1 - breakLossOf(s) * o.breaks) - wages - once / PAYDAYS;
}

/** Every possible deal. */
export function allOffers(s) {
  const list = [];
  for (const raise of RAISES) for (let breaks = 0; breaks < BREAKS.length; breaks++)
    for (const hats of [false, true]) for (const foreman of [null, ...s.crew.map((h) => h.id)])
      for (const bonus of bonusesOf(s)) list.push({ raise, breaks, hats, foreman, bonus });
  return list;
}

/**
 * The best the farm could earn from a deal the crew would vote for, at the
 * given trust (default: now), with any grudge made up.
 */
export function bestEarnings(s, atTrust = s.trust) {
  const t = { ...s, trust: atTrust, crew: s.crew.map((h) => ({ ...h, grudge: 0 })) };
  let best = -Infinity;
  for (const o of allOffers(t)) if (passes(t, o)) best = Math.max(best, earnings(t, o));
  return best;
}
/** Stars compare with the best deal a friendly, well-explored crew would take. */
export const STAR_TRUST = 90;

/** Cost of an offer to the farm, per payday (one-time costs spread out). */
export const offerCost = (s, o) => INCOME - earnings(s, o, s.crew.map(() => ({ speed: 1, stays: true })));

// ---- A new negotiation --------------------------------------------------------------

/** Patience the candle starts with (on a Tough Crew), and what things cost. */
export const PATIENCE = 100;
const COST = { ask: 5, price: 5, story: 4, kind: 3, jokeMiss: 5, jokeHit: -10, bluff: 12, offer: 12, sorry: 3, chatter: 3 };

const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];
function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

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
const KIND_LINES = [
  'You\'ve all worked really hard this year.',
  'This farm would be nothing without you lot.',
  'I brought cocoa for everyone. With marshmallows.',
];

const pickSize = ([lo, hi], rng) => lo + Math.floor(rng() * (hi - lo + 1));
const WANT_NOTE = { money: 'A raise', rest: 'Breaks (long ones!)', glory: 'Fancy hats, or to be Foreman', fair: 'Whatever makes the crew happy' };

/**
 * A new negotiation. opts: { level: 1-5, crewSize: 3-5, situation: id }.
 * Anything not given is picked for the level.
 */
export function newTalk(rng = Math.random, opts = {}) {
  const level = Math.max(1, Math.min(LEVELS.length, Math.round(Number(opts.level) || 1)));
  const L = LEVELS[level - 1];
  const n = Math.max(3, Math.min(5, Math.round(Number(opts.crewSize) || pickSize(L.crew, rng))));
  const sitIds = Object.keys(SITUATIONS).filter((id) => L.hard || !SITUATIONS[id].hard);
  const situation = SITUATIONS[opts.situation] ? opts.situation : pick(sitIds, rng);

  // Kinds: a mix (the same kind can turn up twice, but not everyone alike).
  let kinds;
  do kinds = Array.from({ length: n }, () => pick(KIND_LIST, rng));
  while (new Set(kinds).size < Math.min(3, n - 1));
  const names = shuffle(NAMES, rng).slice(0, n);
  const looks = shuffle([...Array(LOOK_COUNT).keys()], rng).slice(0, n);

  const crew = kinds.map((kind, i) => {
    const [lo, hi] = BOTTOM[kind];
    // Everyone's tastes are a little different, even within a kind.
    const w = Object.fromEntries(Object.entries(KINDS[kind]).map(([k, v]) => [k, v * (0.5 + rng())]));
    const h = { id: i, name: names[i], look: looks[i], kind, w, bottom: lo + (hi - lo) * rng() + L.shift, quirk: null, grudge: 0 };
    // Some helpers can't stand one thing that others love.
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
    if (situation === 'heatwave') { if (kind === 'rest') w.breaks *= 1.4; if (h.quirk !== 'hatHater') w.hats += 0.6; }
    if (situation === 'festival') h.bottom += 0.5;
    if (situation === 'rival') h.bottom += 0.3;
    return h;
  });
  const rep = Math.floor(rng() * n) % n;

  let trustStart = L.trust;
  if (situation === 'goodYear') trustStart += 20;
  if (situation === 'grumpy') trustStart -= 15;
  const jokes = shuffle([...JOKES.keys()], rng).slice(0, 3);
  const s = {
    phase: 'talk',        // talk | offer | done
    node: 'root',         // where in the dialog tree (see menu)
    page: 0,              // which names show in the people list
    level,
    situation,
    crew,
    rep,
    patience: L.patience - (situation === 'festival' ? 15 : 0),
    maxPatience: L.patience,
    trust: trustStart,
    breakLoss: situation === 'rainy' ? BREAK_LOSS / 2 : BREAK_LOSS,
    bonuses: situation === 'tightBudget' ? [0, 25] : BONUSES,
    used: new Set(),      // dialog lines already said
    jokes,                // this game's three jokes (indexes into JOKES)
    hitJoke: pick(jokes, rng),
    kindLine: Math.floor(rng() * KIND_LINES.length) % KIND_LINES.length,
    notes: crew.map(() => ({ want: null, price: null, story: null, quirk: null })),
    bluffed: false,
    warned: false,
    counter: null,        // the crew's own offer, after they turn one down
    offers: 0,
    lines: 0,             // lines said that cost patience (for the surprise)
    surprise: { kind: pick(['whisper', 'cookies', 'gust', 'newRep', 'rooster'], rng), at: 3 + Math.floor(rng() * 4), done: false },
    outcome: null,
    events: [],
  };
  const sit = SITUATIONS[situation];
  s.events.push({ type: 'hint', text: `${sit.emoji} ${sit.title}: ${sit.text}`, situation });
  return s;
}

export const takeEvents = (s) => s.events.splice(0, s.events.length);

const say = (s, who, text, mood) => s.events.push({ type: 'say', who, text, mood });
const nameOf = (s, id) => s.crew[id].name;
const repOf = (s) => s.crew[s.rep];

/** What the spokes-helper demands out loud: what THEY want, for everyone. */
export function publicDemand(s) {
  const r = repOf(s);
  return {
    money: { raise: 10, breaks: 0, hats: false, foreman: null, bonus: 0 },
    rest: { raise: 4, breaks: 2, hats: false, foreman: null, bonus: 0 },
    glory: { raise: 4, breaks: 0, hats: true, foreman: r.id, bonus: 0 },
    fair: { raise: 6, breaks: 2, hats: true, foreman: null, bonus: 0 },
  }[r.kind];
}
const DEMAND_LINES = {
  money: ['We want a BIG raise! Ten gold each, every payday!', 'Gold! A raise of TEN, for everyone, every payday!'],
  rest: ['We want LONG breaks! And a raise of 4 while you\'re at it!', 'Breaks! Long, lazy breaks! And a raise of 4!'],
  glory: ['Fancy hats for EVERYONE! And me as Foreman! And a raise of 4!', 'We want respect! Fancy hats, a raise of 4, and ME as Foreman!'],
  fair: ['The same for everyone: a raise of 6, long breaks AND fancy hats!', 'Fair is fair! Raise of 6, long breaks, fancy hats, for all of us!'],
};
const CHANTS = { money: 'No sugar, no work! No sugar, no work!', rest: 'We need a rest! We need a rest!', glory: 'Hats! Hats! Hats! Hats!', fair: 'Fair is fair! Fair is fair!' };

// ---- The menu -----------------------------------------------------------------------

/** The most lines the menu ever shows. */
export const MENU_MAX = 4;
/** Names per page in the people list, when the crew is too big for one. */
const PAGE = 2;

/** The lines you can say right now: [{ id, text }], never more than MENU_MAX. */
export function menu(s) {
  if (s.phase !== 'talk') return [];
  const fresh = (id) => !s.used.has(id);
  const m = [];
  const add = (id, text) => m.push({ id, text });
  const n = s.node;
  if (n === 'root') {
    // The first line changes as the talk goes on; "Get tough" comes once you know what they want.
    if (fresh('what')) add('what', 'So... what\'s all this about?');
    else if (fresh('everyone')) add('everyone', 'Is that really what EVERYONE wants?');
    add('people', 'Talk to one of them...');
    if (niceLines(s).length) add('nice', 'Be nice...');
    if (!fresh('what') && !fresh('everyone')) add('tough', 'Get tough...');
    add('deal', s.counter ? 'Let\'s make a deal. (They made an offer!)' : 'Let\'s make a deal.');
    // Never more than four: drop "Be nice" before the others if there's no room.
    if (m.length > MENU_MAX) m.splice(m.findIndex((l) => l.id === 'nice'), 1);
  } else if (n === 'people') {
    const all = s.crew;
    if (all.length <= MENU_MAX - 1) all.forEach((h) => add(`talk:${h.id}`, `Can I talk to ${h.name}?`));
    else {
      all.slice(s.page * PAGE, s.page * PAGE + PAGE).forEach((h) => add(`talk:${h.id}`, `Can I talk to ${h.name}?`));
      add('more', 'Someone else...');
    }
    add('back', 'Never mind.');
  } else if (n.startsWith('helper:')) {
    const id = Number(n.split(':')[1]);
    const nm = nameOf(s, id);
    if (fresh(`want:${id}`)) add(`want:${id}`, `What would make you happy, ${nm}?`);
    else if (!s.notes[id].price) add(`price:${id}`, 'How much would it take?');
    if (fresh(`story:${id}`)) add(`story:${id}`, 'Tell me about yourself.');
    if (s.crew[id].quirk === 'grudge' && s.notes[id].quirk && fresh(`sorry:${id}`)) add(`sorry:${id}`, `I'm really sorry I forgot your birthday, ${nm}.`);
    add('back', 'Thanks. (Back to the table.)');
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

// ---- Saying things ------------------------------------------------------------------

/** Lines that just move around the menu (free, and can be picked again). */
const NAV = new Set(['back', 'people', 'nice', 'tough', 'more', 'leave', 'deal', 'jokes', 'talk']);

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
      const r = repOf(s);
      say(s, s.rep, pick(DEMAND_LINES[r.kind], rng), 'angry');
      say(s, s.rep, CHANTS[r.kind], 'angry');
      s.events.push({ type: 'chant' });
      break;
    }
    case 'everyone': {
      burn(s, COST.ask);
      const r = repOf(s);
      say(s, s.rep, pick(['Course it is! Right, everyone?', 'Every last one of us! Right, crew?', 'Yes! ...Right, everyone?'], rng), 'grumbly');
      let shifty = 0;
      for (const c of s.crew) {
        if (c.id === s.rep) continue;
        if (c.kind === r.kind || c.kind === 'fair') {
          say(s, c.id, c.kind === 'fair' ? pick(['We stick together!', 'All for one!'], rng) : pick(['YEAH!', 'You said it!', 'Too right!'], rng), 'grumbly');
        } else {
          shifty++;
          say(s, c.id, pick({ rest: ['...Mm-hm. *yawn*', 'Zzz... wha? Oh. Yes.'], glory: ['Well... sure. I guess.', 'Um. Mostly?'], money: ['...Sure. Gold is nice.', 'I GUESS.'] }[c.kind], rng), 'shifty');
        }
      }
      s.events.push({ type: 'hint', text: shifty ? 'Some of them looked away. Maybe they want something else?' : 'They all agree... but do they all want the same AMOUNT?' });
      break;
    }
    case 'people': s.node = 'people'; s.page = 0; break;
    case 'more': s.page = (s.page + 1) % Math.ceil(s.crew.length / PAGE); break;
    case 'nice': s.node = 'nice'; break;
    case 'tough': s.node = 'tough'; break;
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
        rest: ['*yawn* ...A break. A long one. With a hammock.', 'Breaks, boss. I just want to sit down sometimes.'],
        glory: ['Look at this plain old cap! I want a FANCY hat. Or... to be Foreman!', 'I want to be somebody! A fancy hat. Or Foreman. Or both!'],
        fair: ['I just want everyone treated fair. If the crew is happy, I\'m happy.', 'Whatever\'s fair for all of us. I go with the crew.'],
      }[h.kind];
      say(s, h.id, pick(text, rng), 'okay');
      s.notes[h.id].want = WANT_NOTE[h.kind];
      if (h.dislike) {
        say(s, h.id, DISLIKE[h.dislike].line, 'grumbly');
        s.notes[h.id].want += `. ${DISLIKE[h.dislike].note}`;
      }
      trust(s, 3);
      break;
    }
    case 'price': {
      burn(s, COST.price);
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
        fair: [['Last year the Lollipop Crew got hats and we didn\'t. Not fair!', 'Hats for everyone would help'],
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
      s.bluffed = true;
      if (s.trust >= 60) {
        say(s, s.rep, 'You... wouldn\'t. Would you?', 'shifty');
        s.events.push({ type: 'hint', text: 'They look worried. They\'ll take a bit less, but they trust you less now.' });
        for (const c of s.crew) c.bottom += c.quirk === 'proud' ? 1.5 : -1.2;
        const proud = s.crew.find((c) => c.quirk === 'proud');
        if (proud) say(s, proud.id, 'How DARE you! Now I want MORE!', 'angry');
      } else {
        say(s, s.rep, 'Ha! Nobody else would work for YOU!', 'angry');
      }
      trust(s, -12);
      s.node = 'root';
      break;
    }
    case 'deal': {
      s.phase = 'offer';
      say(s, 'farmer', 'Let\'s make a deal.');
      say(s, s.rep, pick(['We\'re listening.', 'Go on, then.', 'This better be good, boss.'], rng), 'okay');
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
    case 'back': {
      s.node = 'root';
      break;
    }
  }
  // A chatterbox talks your ear off.
  if (s.phase === 'talk' && h && verb !== 'talk' && h.quirk === 'chatterbox' && s.patience < before) burn(s, COST.chatter);
  if (s.patience < before) s.lines++;
  if (s.phase === 'talk') surprise(s, rng);
  if (s.phase === 'talk') checkCandle(s);
}

function trust(s, d) { s.trust = Math.max(0, Math.min(100, s.trust + d)); }

function burn(s, n) {
  s.patience = Math.max(0, Math.min(s.maxPatience ?? PATIENCE, s.patience - n));
}

/** Partway through, something happens. */
function surprise(s, rng) {
  const sp = s.surprise;
  if (!sp || sp.done || s.lines < sp.at) return;
  sp.done = true;
  if (sp.kind === 'whisper') {
    const who = s.crew.filter((c) => c.id !== s.rep && !s.notes[c.id].want);
    if (!who.length) { sp.kind = 'cookies'; sp.done = false; surprise(s, rng); return; }
    const h = pick(who, rng);
    s.notes[h.id].want = WANT_NOTE[h.kind];
    const secret = { money: 'I\'d really like a raise.', rest: 'I just want BREAKS.', glory: 'I\'d LOVE a fancy hat. Or to be Foreman.', fair: 'I\'ll go along with whatever the crew votes.' }[h.kind];
    say(s, h.id, `Psst! Boss! Don't tell ${nameOf(s, s.rep)}, but... ${secret}`, 'shifty');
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
  } else if (sp.kind === 'newRep') {
    const old = repOf(s);
    const nr = pick(s.crew.filter((c) => c.id !== s.rep), rng);
    say(s, old.id, '*cough* *croak* ...I\'ve shouted so much, I lost my voice!', 'grumbly');
    s.rep = nr.id;
    say(s, nr.id, 'Give me that megaphone! I\'m doing the talking now!', 'angry');
    s.events.push({ type: 'hint', text: `${nr.name} is the new spokes-helper. Ask what THEY want!` });
    s.used.delete('what');
    s.used.delete('everyone');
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
    say(s, s.rep, 'The candle\'s getting low, boss. Make us an offer!', 'grumbly');
  }
}

/** What a helper says when asked how much it would take (their cheapest yes). */
function priceHint(s, h) {
  const tries = [
    ...[2, 4, 6, 8].map((r) => [{ ...emptyOffer(), raise: r }, `a raise of ${r}`]),
    [{ ...emptyOffer(), breaks: 1 }, 'a short break'], [{ ...emptyOffer(), breaks: 2 }, 'a long break'],
    [{ ...emptyOffer(), hats: true }, 'fancy hats'], [{ ...emptyOffer(), foreman: h.id }, 'being Foreman'],
    ...bonusesOf(s).filter((b) => b >= 25).map((b) => [{ ...emptyOffer(), bonus: b }, `a bonus of ${b}`]),
    [{ ...emptyOffer(), raise: 10 }, 'a raise of 10'],
  ];
  const ok = tries.filter(([o]) => satisfaction(s, h, o) >= 0).map(([o, t]) => [offerCost(s, o), t]);
  ok.sort((a, b) => a[0] - b[0]);
  if (h.kind === 'fair') return { text: 'If most of the crew says yes, so do I. We stick together!', note: 'Votes with the crew' };
  if (!ok.length) return { text: 'More than one thing, boss. Maybe a raise AND something nice.', note: 'Needs a mix of things' };
  const best = ok.slice(0, 2).map(([, t]) => t);
  return {
    text: best.length > 1 ? `Honestly? ${cap(best[0])} would do it. Or ${best[1]}.` : `Honestly? ${cap(best[0])} would do it.`,
    note: best.join(' or '),
  };
}
const cap = (t) => t[0].toUpperCase() + t.slice(1);

// ---- Offers and votes ---------------------------------------------------------------

/** Live faces while you build a deal: the tells. */
export const preview = (s, o) => s.crew.map((h) => moodOf(satisfaction(s, h, o)));

/** Put a deal on the table. Adds a vote event per helper, then the result. */
export function propose(s, o) {
  if (s.phase !== 'offer') return;
  s.offers++;
  burn(s, COST.offer);
  say(s, 'farmer', describe(s, o));
  const v = votes(s, o);
  s.events.push({ type: 'votes', votes: v, moods: preview(s, o) });
  if (v.filter(Boolean).length >= needed(s)) return finish(s, 'deal', o);
  if (v.filter(Boolean).length <= 1) trust(s, -4);
  s.counter = counterOffer(s);
  say(s, s.rep, 'No deal! But here\'s OUR offer:', 'grumbly');
  say(s, s.rep, describe(s, s.counter), 'okay');
  s.phase = 'talk';
  s.node = 'root';
  checkCandle(s);
}

/** Back out of building a deal. */
export function cancelOffer(s) {
  if (s.phase === 'offer') { s.phase = 'talk'; s.node = 'root'; }
}

/**
 * The crew's own offer: a deal they'd all be happy with, leaning towards
 * what the spokes-helper loves (so it's never the cheapest one for you).
 */
export function counterOffer(s) {
  const r = repOf(s);
  let best = null, bc = Infinity;
  for (const o of allOffers(s)) {
    if (!s.crew.every((h) => satisfaction(s, h, o) >= 0.5)) continue;
    const c = offerCost(s, o) - 1.25 * value(r, o);
    if (c < bc) { bc = c; best = o; }
  }
  return best ?? { raise: 10, breaks: 2, hats: true, foreman: null, bonus: bonusesOf(s).at(-1) };
}

/** A deal in words. */
export function describe(s, o) {
  const bits = [];
  if (o.raise) bits.push(`a raise of ${o.raise}`);
  if (o.breaks) bits.push(`${BREAKS[o.breaks].toLowerCase()} breaks`);
  if (o.hats) bits.push('fancy hats');
  if (o.foreman != null) bits.push(`${nameOf(s, o.foreman)} as Foreman`);
  if (o.bonus) bits.push(`a bonus of ${o.bonus} each`);
  if (!bits.length) return 'How about... nothing at all?';
  const list = bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits.at(-1)}` : bits[0];
  return `How about ${list}?`;
}

// ---- How it ends ------------------------------------------------------------------------

/** How many quit if you send them back with nothing. */
export const quitters = (s) => Math.floor(s.crew.length / 2) + (s.situation === 'rival' ? 1 : 0);

/**
 * kind: 'deal' (they voted yes), 'noDeal' (you sent them back with nothing:
 * slow, and the unhappiest quit), or 'walkout' (the candle burned out: they
 * all leave).
 */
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
  const earn = earnings(s, o, crew);
  const best = Math.max(bestEarnings(s, STAR_TRUST), earn);
  const ratio = best > 0 ? earn / best : 0;
  s.outcome = {
    kind, offer: o, crew, earnings: Math.round(earn), before: INCOME, best: Math.round(best),
    stars: kind === 'deal' ? (ratio >= 0.97 ? 5 : ratio >= 0.9 ? 4 : ratio >= 0.8 ? 3 : ratio >= 0.6 ? 2 : 1) : 0,
    reputation: Math.max(1, Math.min(5, Math.round(s.trust / 20))),
    breakLoss: breakLossOf(s),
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
