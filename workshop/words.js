// Checks on words, shared by every experiment. A backstop, not the safety
// plan: a grown-up reads every line before it goes in the game.
const NOT_FOR_KIDS = /\b(kill\w*|dead|die[sd]?|dying|blood\w*|guns?|kni(?:fe|ves)|weapons?|bombs?|drunk|beer|wine|alcohol|drugs?|cigar\w*|hell|damn|stupid|idiots?|hate you|shut up|sexy?)\b/i;
const MARKUP = /[<>{}]|https?:|www\./i;

/** For spotting repeats: no "a" or "the", capitals or punctuation. */
export const norm = (t) => t.toLowerCase().replace(/^(a|an|the|some)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** What's wrong with one line of text (empty: nothing). */
export function textProblems(name, v, max) {
  if (typeof v !== 'string' || !v.trim()) return [`${name} is missing`];
  const out = [];
  if (v.trim().length > max) out.push(`${name} is ${v.trim().length} characters, the most is ${max}`);
  if (MARKUP.test(v)) out.push(`${name} has markup or a link in it`);
  if (NOT_FOR_KIDS.test(v)) out.push(`${name} has a word that's not for young kids`);
  return out;
}
