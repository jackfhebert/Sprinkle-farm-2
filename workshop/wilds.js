// Experiment 1: new silly demands for the Big Table (WILDS in
// js/strikelab/haggle.js). The prompt, the shape we ask for, and the checks a
// reply has to pass. Pure: no page, no network.
import { WILDS } from '../js/strikelab/haggle.js';

/** Bump when the prompt or the checks change, so ratings can be compared. */
export const EXPERIMENT = 'wilds';
export const PROMPT_VERSION = 1;

/** The only thing you can choose. No free text goes into the prompt. */
export const THEMES = {
  any: 'any ordinary day on a candy farm',
  christmas: 'Christmas on a candy farm: snow, presents, candy canes, reindeer',
  spring: 'spring on a candy farm: flowers, puddles, baby animals',
  summer: 'a hot summer on a candy farm: ice cream, splashing, sunshine',
  harvest: 'the Harvest Festival on a candy farm: music, stalls, big vegetables',
  space: 'a candy farm that has just discovered space: rockets, moons, friendly aliens',
};

/** Longest each line can be and still fit on the page. */
export const LIMITS = { thing: 45, demand: 60, right: 110, say: 60, reply: 70 };

const line = (description) => ({ type: 'string', description });
export const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          thing: line(`What they want, as a short noun phrase, e.g. "a pet dragon". At most ${LIMITS.thing} characters.`),
          demand: line(`Starts with "AND " and ends with "!". Key words in CAPITALS. At most ${LIMITS.demand} characters.`),
          right: line(`The farmer's funny comeback: a silly reason it would go wrong. At most ${LIMITS.right} characters.`),
          wrong: {
            type: 'array',
            description: 'Exactly two weaker comebacks.',
            items: {
              type: 'object',
              properties: {
                say: line(`A dull or feeble thing the farmer says. At most ${LIMITS.say} characters.`),
                reply: line(`The helper's cheeky answer to it. At most ${LIMITS.reply} characters.`),
              },
              required: ['say', 'reply'],
            },
          },
        },
        required: ['thing', 'demand', 'right', 'wrong'],
      },
    },
  },
  required: ['items'],
};

const SYSTEM = `You write lines for a haggling game for children aged 5 to 9, set on a candy farm.
The farm's helpers want a better deal, and slip one completely silly demand in with the sensible ones.
The farmer (the player) picks a comeback. The right one makes the helpers laugh and drop the demand.
Rules:
- Short, simple words a 6-year-old can follow. Warm and silly, never mean.
- Nothing scary, sad, dangerous or rude. Nobody gets hurt. No real people, brands or religion.
- The right comeback must be clearly the funniest, and about that exact demand.
- Every demand must be a different idea.`;

export function makePrompt(theme, missing, kept = [], problems = []) {
  const examples = Object.values(WILDS).slice(0, 3).map(({ thing, demand, right, wrong }) =>
    ({ thing, demand, right, wrong: wrong.map(([say, reply]) => ({ say, reply })) }));
  const taken = [...Object.values(WILDS), ...kept].map((w) => w.thing);
  return {
    system: SYSTEM,
    schema: SCHEMA,
    prompt: [
      `Write ${missing} new silly ${missing === 1 ? 'demand' : 'demands'}. Setting: ${THEMES[theme] ?? THEMES.any}.`,
      `Examples of the style:\n${JSON.stringify({ items: examples })}`,
      `Already used, so don't repeat: ${taken.join('; ')}.`,
      problems.length ? `Your last try had these problems, so avoid them:\n- ${problems.slice(0, 8).join('\n- ')}` : '',
    ].filter(Boolean).join('\n\n'),
  };
}

// A backstop, not the safety plan: a grown-up reads every line before it
// goes in the game.
const NOT_FOR_KIDS = /\b(kill\w*|dead|die[sd]?|dying|blood\w*|guns?|kni(?:fe|ves)|weapons?|bombs?|drunk|beer|wine|alcohol|drugs?|cigar\w*|hell|damn|stupid|idiots?|hate you|shut up|sexy?)\b/i;
const MARKUP = /[<>{}]|https?:|www\./i;

const norm = (t) => t.toLowerCase().replace(/^(a|an|the|some)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** What's wrong with one item (empty: nothing). */
export function problemsWith(item, taken = new Set()) {
  if (!item || typeof item !== 'object') return ['not an object'];
  const out = [];
  const text = (name, v, max) => {
    if (typeof v !== 'string' || !v.trim()) { out.push(`${name} is missing`); return; }
    if (v.trim().length > max) out.push(`${name} is ${v.trim().length} characters, the most is ${max}`);
    if (MARKUP.test(v)) out.push(`${name} has markup or a link in it`);
    if (NOT_FOR_KIDS.test(v)) out.push(`${name} has a word that's not for young kids`);
  };
  text('thing', item.thing, LIMITS.thing);
  text('demand', item.demand, LIMITS.demand);
  text('right', item.right, LIMITS.right);
  if (typeof item.demand === 'string' && !/^AND .*!$/s.test(item.demand.trim())) out.push('demand must start with "AND " and end with "!"');
  if (typeof item.thing === 'string' && taken.has(norm(item.thing))) out.push(`"${item.thing}" is already used`);
  if (!Array.isArray(item.wrong) || item.wrong.length !== 2) out.push('wrong must have exactly two comebacks');
  else {
    item.wrong.forEach((w, i) => {
      text(`wrong ${i + 1} say`, w?.say, LIMITS.say);
      text(`wrong ${i + 1} reply`, w?.reply, LIMITS.reply);
    });
    const says = [item.right, ...item.wrong.map((w) => w?.say)].filter((t) => typeof t === 'string').map(norm);
    if (new Set(says).size !== says.length) out.push('the comebacks must all be different');
  }
  return out;
}

/** Sort a reply into good items (tidied, in the shape WILDS uses) and problems. */
export function checkWilds(data, kept = []) {
  if (!Array.isArray(data?.items)) return { good: [], problems: ['reply has no list of items'] };
  const taken = new Set([...Object.values(WILDS), ...kept].map((w) => norm(w.thing)));
  const good = [], problems = [];
  for (const item of data.items) {
    const bad = problemsWith(item, taken);
    if (bad.length) { problems.push(...bad); continue; }
    taken.add(norm(item.thing));
    good.push({
      thing: item.thing.trim(),
      demand: item.demand.trim(),
      right: item.right.trim(),
      wrong: item.wrong.map((w) => [w.say.trim(), w.reply.trim()]),
    });
  }
  if (!data.items.length) problems.push('the list was empty');
  return { good, problems };
}
