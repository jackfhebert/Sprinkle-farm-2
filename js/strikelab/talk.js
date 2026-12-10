// The Big Table: rules for a helper strike negotiation (pure, no drawing).
//
// The crew has gone on strike. Their spokes-helper makes a big public demand,
// but each helper secretly wants something different, and each has a hidden
// "least I'll take". Talk to them (a Monkey Island style dialog tree) to find
// out, keep them on side, then put a deal on the table. Most of the crew
// (3 of 4) must vote yes.
//
// Every line you say burns the patience candle. If it burns out, the whole
// crew walks off. A generous deal makes them work extra hard; a stingy one
// makes them slow. The score is what the farm earns each payday afterwards,
// compared with the best deal that was possible.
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
/** Each kind's hidden "least I'll take", picked at random in this range. */
const BOTTOM = { money: [2.8, 4.0], rest: [2.6, 3.6], glory: [2.2, 3.2], fair: [2.2, 3.0] };

/** The four helpers at the table (their kinds are shuffled every time). */
export const CREW = [{ name: 'Pip' }, { name: 'Moss' }, { name: 'Juniper' }, { name: 'Biscuit' }];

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
  const w = KINDS[h.kind];
  let v = w.raise * o.raise + w.bonus * o.bonus + w.breaks * o.breaks + (o.hats ? w.hats : 0);
  if (o.foreman === h.id) v += w.boss;
  else if (o.foreman != null) v += w.otherBoss;
  return v;
}

/** How trust changes what everyone will accept: friendly talks need less. */
const trustBonus = (s) => (s.trust - 50) / 25;

/** How happy helper h would be with an offer: 0 or more means yes. */
export const satisfaction = (s, h, o) => value(h, o) + trustBonus(s) - h.bottom;

/** The face a helper pulls at a satisfaction: their tell. */
export function moodOf(sat) {
  if (sat >= 3) return 'delighted';
  if (sat >= 1.2) return 'happy';
  if (sat >= 0) return 'okay';
  if (sat >= -1.5) return 'grumbly';
  return 'angry';
}

/** Work speed for a mood: paid well, they work extra hard. */
export const SPEED = { delighted: 1.5, happy: 1.25, okay: 1, grumbly: 0.8, angry: 0.6 };
export const MOOD_LABEL = { delighted: 'Fired up!', happy: 'Happy', okay: 'Okay', grumbly: 'Grumbly', angry: 'Grumpy' };

/** Everyone's vote on an offer. Fair helpers go with the crew. */
export function votes(s, o) {
  const own = s.crew.map((h) => satisfaction(s, h, o) >= 0);
  return s.crew.map((h, i) => {
    if (h.kind !== 'fair') return own[i];
    const others = own.filter((v, j) => j !== i && v).length;
    return others >= 2 || own[i];
  });
}
export const passes = (s, o) => votes(s, o).filter(Boolean).length >= 3;

/** What the farm earns each payday with this crew and deal (one-time costs spread out). */
export function earnings(s, o, crew = s.crew.map((h) => ({ speed: SPEED[moodOf(satisfaction(s, h, o))], stays: true }))) {
  const work = crew.reduce((a, c) => a + (c.stays ? c.speed : 0), 0) / s.crew.length;
  const wages = o.raise * crew.filter((c) => c.stays).length + (o.foreman != null ? FOREMAN_PAY : 0);
  const once = (o.hats ? HAT_COST : 0) + o.bonus * s.crew.length;
  return INCOME * work * (1 - BREAK_LOSS * o.breaks) - wages - once / PAYDAYS;
}

/** Every possible deal. */
export function allOffers(s) {
  const list = [];
  for (const raise of RAISES) for (let breaks = 0; breaks < BREAKS.length; breaks++)
    for (const hats of [false, true]) for (const foreman of [null, ...s.crew.map((h) => h.id)])
      for (const bonus of BONUSES) list.push({ raise, breaks, hats, foreman, bonus });
  return list;
}

/**
 * The best the farm could earn from a deal the crew would vote for, at the
 * given trust (default: now).
 */
export function bestEarnings(s, atTrust = s.trust) {
  const t = { ...s, trust: atTrust };
  let best = -Infinity;
  for (const o of allOffers(t)) if (passes(t, o)) best = Math.max(best, earnings(t, o));
  return best;
}
/** Stars compare with the best deal a friendly, well-explored crew would take. */
export const STAR_TRUST = 90;

/** Cost of an offer to the farm, per payday (one-time costs spread out). */
export const offerCost = (s, o) => INCOME - earnings(s, o, s.crew.map(() => ({ speed: 1, stays: true })));

// ---- Talking ------------------------------------------------------------------------

/** Patience the candle starts with, and what things cost. */
export const PATIENCE = 100;
const COST = { ask: 5, price: 5, story: 4, kind: 3, jokeMiss: 5, jokeHit: -10, bluff: 12, offer: 12, back: 0 };

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const JOKES = [
  { line: 'Why did the gumdrop go to school? To become a Smartie!' },
  { line: 'Knock knock! (Who\'s there?) Candy. (Candy who?) Candy-ou all please come back to work?' },
  { line: 'What do you call a cow that eats candy? A MILK chocolate cow!' },
];

/** A new negotiation. */
export function newTalk(rng = Math.random) {
  const kinds = shuffle(['money', 'rest', 'glory', 'fair'], rng);
  const crew = CREW.map((c, i) => {
    const kind = kinds[i];
    const [lo, hi] = BOTTOM[kind];
    return { id: i, ...c, kind, bottom: lo + (hi - lo) * rng() };
  });
  // The loudest (the money lover) does the talking.
  const rep = crew.find((h) => h.kind === 'money').id;
  return {
    phase: 'talk',        // talk | offer | counter | done
    node: 'root',         // where in the dialog tree: root | helper:<id> | jokes | leave
    crew,
    rep,
    patience: PATIENCE,
    trust: 40,
    used: new Set(),      // dialog lines already said
    hitJoke: Math.floor(rng() * JOKES.length),
    notes: crew.map(() => ({ want: null, price: null, story: null })),
    bluffed: false,
    warned: false,
    counter: null,        // the crew's own offer, after they turn one down
    offers: 0,
    outcome: null,
    events: [],
  };
}

export const takeEvents = (s) => s.events.splice(0, s.events.length);

const say = (s, who, text, mood) => s.events.push({ type: 'say', who, text, mood });
const nameOf = (s, id) => s.crew[id].name;
const repName = (s) => nameOf(s, s.rep);

/** What the rep demands out loud (it's what they want, for everyone). */
export const PUBLIC_DEMAND = { raise: 10, breaks: 0, hats: false, foreman: null, bonus: 0 };

/** The lines you can say right now: [{ id, text }]. */
export function menu(s) {
  if (s.phase !== 'talk') return [];
  const fresh = (id) => !s.used.has(id);
  const m = [];
  if (s.node === 'root') {
    if (fresh('what')) m.push({ id: 'what', text: 'So... what\'s all this about?' });
    if (s.used.has('what') && fresh('everyone')) m.push({ id: 'everyone', text: 'Is that really what EVERYONE wants?' });
    for (const h of s.crew) m.push({ id: `talk:${h.id}`, text: `Can I talk to ${h.name}?` });
    if (fresh('kind')) m.push({ id: 'kind', text: 'You\'ve all worked really hard this year.' });
    if (JOKES.some((_, i) => fresh(`joke:${i}`))) m.push({ id: 'jokes', text: 'Want to hear a joke?' });
    m.push({ id: 'deal', text: 'Let\'s make a deal.' });
    if (s.counter) m.push({ id: 'counter', text: `Okay, ${repName(s)}. I'll take your offer.` });
    if (fresh('bluff')) m.push({ id: 'bluff', text: 'I could always hire a whole new crew...' });
    m.push({ id: 'leave', text: 'Never mind. Back to work, everyone!' });
  } else if (s.node.startsWith('helper:')) {
    const id = Number(s.node.split(':')[1]);
    const n = nameOf(s, id);
    if (fresh(`want:${id}`)) m.push({ id: `want:${id}`, text: `What would make you happy, ${n}?` });
    if (s.used.has(`want:${id}`) && !s.notes[id].price) m.push({ id: `price:${id}`, text: 'How much would it take?' });
    if (fresh(`story:${id}`)) m.push({ id: `story:${id}`, text: 'Tell me about yourself.' });
    m.push({ id: 'back', text: 'Thanks. (Back to the table.)' });
  } else if (s.node === 'jokes') {
    JOKES.forEach((j, i) => fresh(`joke:${i}`) && m.push({ id: `joke:${i}`, text: j.line }));
    m.push({ id: 'back', text: 'Er... never mind.' });
  } else if (s.node === 'leave') {
    m.push({ id: 'leaveYes', text: 'Yes. No deal. Back to work!' });
    m.push({ id: 'back', text: 'Wait, no! Let\'s keep talking.' });
  }
  return m;
}

/** Say a line from the menu. */
export function choose(s, id, rng = Math.random) {
  if (s.phase !== 'talk') return;
  const line = menu(s).find((m) => m.id === id);
  if (!line) return;
  if (!['back', 'leave', 'deal', 'counter', 'leaveYes', 'jokes'].includes(id) && !id.startsWith('talk:')) say(s, 'farmer', line.text);
  s.used.add(id);
  const [verb, arg] = id.split(':');
  const h = arg != null ? s.crew[Number(arg)] : null;
  switch (verb) {
    case 'what': {
      burn(s, COST.ask);
      say(s, s.rep, 'We want a BIG raise! Ten gold each, every payday!', 'angry');
      say(s, s.rep, 'No sugar, no work! No sugar, no work!', 'angry');
      s.events.push({ type: 'chant' });
      break;
    }
    case 'everyone': {
      burn(s, COST.ask);
      say(s, s.rep, 'Course it is! Right, everyone?', 'grumbly');
      for (const c of s.crew) {
        if (c.id === s.rep) continue;
        const text = { rest: '...Mm-hm. *yawn*', glory: 'Well... sure. I guess.', fair: 'We stick together!', money: 'Yeah!' }[c.kind];
        say(s, c.id, text, c.kind === 'fair' || c.kind === 'money' ? 'grumbly' : 'shifty');
      }
      s.events.push({ type: 'hint', text: 'Some of them looked away. Maybe they want something else?' });
      break;
    }
    case 'talk': {
      s.node = `helper:${h.id}`;
      say(s, 'farmer', `${h.name}, can we talk?`);
      say(s, h.id, h.id === s.rep ? 'I\'m listening, boss.' : 'Me? Um. Okay.', 'okay');
      break;
    }
    case 'want': {
      burn(s, COST.ask);
      const text = {
        money: 'Gold, boss. Shiny, jingly gold! A raise every payday.',
        rest: '*yawn* ...A break. A long one. With a hammock.',
        glory: 'Look at this plain old cap! I want a FANCY hat. Or... to be Foreman!',
        fair: 'I just want everyone treated fair. If the crew is happy, I\'m happy.',
      }[h.kind];
      say(s, h.id, text, 'okay');
      s.notes[h.id].want = { money: 'A raise', rest: 'Breaks (long ones!)', glory: 'Fancy hats, or to be Foreman', fair: 'Whatever makes the crew happy' }[h.kind];
      trust(s, 3);
      break;
    }
    case 'price': {
      burn(s, COST.price);
      if (s.trust < 55) {
        say(s, h.id, 'Hmm. I don\'t know you well enough to say that, boss.', 'shifty');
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
        money: 'I\'m saving up for a candy-cane bicycle! A big bonus would get me there SO fast.',
        rest: 'I work the sunrise shift. Since before the rooster! My feet are SO tired.',
        glory: 'My grandma was Foreman of the whole Jelly Bean Farm. I want to make her proud.',
        fair: 'Last year the Lollipop Crew got hats and we didn\'t. Not fair!',
      }[h.kind];
      say(s, h.id, text, 'happy');
      s.notes[h.id].story = { money: 'Saving for a bike: likes a bonus', rest: 'Very tired', glory: 'Wants to be like grandma, the Foreman', fair: 'Hats for everyone would help' }[h.kind];
      trust(s, 6);
      break;
    }
    case 'kind': {
      burn(s, COST.kind);
      say(s, s.rep, '...Hmph. Well. Thanks, boss.', 'okay');
      trust(s, 10);
      break;
    }
    case 'jokes': {
      s.node = 'jokes';
      say(s, 'farmer', 'Want to hear a joke?');
      say(s, s.rep, '...Go on then.', 'grumbly');
      break;
    }
    case 'joke': {
      const i = Number(arg);
      if (i === s.hitJoke) {
        burn(s, COST.jokeHit);
        trust(s, 6);
        say(s, s.rep, 'Ha! HA HA! Okay, that was a good one.', 'delighted');
        s.events.push({ type: 'laugh' });
      } else {
        burn(s, COST.jokeMiss);
        say(s, s.rep, 'Booooo.', 'grumbly');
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
        for (const c of s.crew) c.bottom -= 1.2;
      } else {
        say(s, s.rep, 'Ha! Nobody else would work for YOU!', 'angry');
      }
      trust(s, -12);
      break;
    }
    case 'deal': {
      s.phase = 'offer';
      say(s, 'farmer', 'Let\'s make a deal.');
      say(s, s.rep, 'We\'re listening.', 'okay');
      break;
    }
    case 'counter': {
      finish(s, 'deal', s.counter);
      break;
    }
    case 'leave': {
      s.node = 'leave';
      s.events.push({ type: 'hint', text: 'With no deal, they\'ll work slowly, and the unhappiest ones might quit.' });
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
  if (s.phase === 'talk') checkCandle(s);
}

function trust(s, d) { s.trust = Math.max(0, Math.min(100, s.trust + d)); }

function burn(s, n) {
  s.patience = Math.max(0, Math.min(PATIENCE, s.patience - n));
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
    [{ ...emptyOffer(), bonus: 50 }, 'a bonus of 50'], [{ ...emptyOffer(), bonus: 100 }, 'a bonus of 100'],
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
  if (v.filter(Boolean).length >= 3) return finish(s, 'deal', o);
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
 * the rep's favourite (so it's never the cheapest one for you).
 */
export function counterOffer(s) {
  let best = null, bc = Infinity;
  for (const o of allOffers(s)) {
    if (!s.crew.every((h) => satisfaction(s, h, o) >= 0.5)) continue;
    const c = offerCost(s, o) - o.raise * 0.75; // the rep loves a raise
    if (c < bc) { bc = c; best = o; }
  }
  return best ?? { raise: 10, breaks: 2, hats: true, foreman: null, bonus: 100 };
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

/**
 * kind: 'deal' (they voted yes), 'noDeal' (you sent them back with nothing:
 * slow, and the unhappiest two quit), or 'walkout' (the candle burned out:
 * they all leave).
 */
function finish(s, kind, o) {
  let crew;
  if (kind === 'walkout') crew = s.crew.map(() => ({ mood: 'angry', speed: 0, stays: false }));
  else if (kind === 'noDeal') {
    const order = s.crew.map((h) => [h.id, satisfaction(s, h, o)]).sort((a, b) => a[1] - b[1]).map(([id]) => id);
    const quit = new Set(order.slice(0, 2));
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
