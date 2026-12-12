// Special farms, matched by farm name: which farms have helper strikes, and
// which are coffee farms.
// Which farms have helper strikes (the Big Table). It's a special feature
// for one farmer, matched by farm name. Names are kept as hashes rather than
// written out, so this public code doesn't list anyone's name. Capitals,
// accents, spaces and punctuation don't matter.

/** Lower case, no accents, letters only. */
export function normalizeName(name) {
  return String(name ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
}

/** FNV-1a, 32 bits, as 8 hex digits. */
export function nameHash(name) {
  let h = 0x811c9dc5;
  for (const ch of normalizeName(name)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

const STRIKE_FARMERS = new Set(['ec1f421f']);

/** Does this farmer's farm have helper strikes? */
export const hasStrikes = (name) => STRIKE_FARMERS.has(nameHash(name));

// The Candy Factory (a conveyor-belt puzzle beside the farm) is for one farmer too.
const FACTORY_FARMERS = new Set(['ec1f421f']);

/** Does this farmer's farm have the Candy Factory? */
export const hasFactory = (name) => FACTORY_FARMERS.has(nameHash(name));

// A few grown-ups' farms are one big coffee cup (and a donut) instead of the
// candy islands. Matched by farm name, kept as hashes like the one above.
const COFFEE_FARMERS = new Set(['c19b2ed9', '757e3b3d', 'e69e7d88', 'e74f26b6', '2e53cc9a', 'a18b1ae3']);

/** Which islands this farmer's farm uses: 'coffee' or 'candy' (see farmgrowth.js LAYOUTS). */
export const layoutFor = (name) => (COFFEE_FARMERS.has(nameHash(name)) ? 'coffee' : 'candy');
