// Moflins: little fluffy furballs (four colours) that shuffle about the
// farm. Any crop harvested near one is worth MOFLIN_MULT times as much, by
// the player or a helper. A farm gets one on reaching each island in
// MOFLIN_ISLANDS (two of each colour in all). Where each one is gets saved.
// Pure functions (no DOM).

export const MOFLIN_COLORS = Object.freeze(['silver', 'gold', 'pink', 'blue']);
/** The islands (1-based) at which a moflin arrives: one on a new farm (island 2 is the
 *  first one it grows), then one per island. */
export const MOFLIN_ISLANDS = Object.freeze([2, 3, 4, 5, 6, 7, 8, 9]);
/** The colour of the nth moflin to arrive: round the colours, then round again. */
export const moflinColor = (n) => MOFLIN_COLORS[n % MOFLIN_COLORS.length];
/** At most this many of one colour. */
export const MOFLIN_PER_COLOR = Math.ceil(MOFLIN_ISLANDS.length / MOFLIN_COLORS.length);
/** Crops within this many tiles of a moflin... */
export const MOFLIN_RANGE = 3;
/** ...are worth this many times as much when harvested. */
export const MOFLIN_MULT = 2;
/** Ticks between shuffles to a neighbouring tile (random in this range). */
export const MOFLIN_STEP = Object.freeze([90, 220]);

const key = (x, y) => `${x},${y}`;
const between = ([a, b], rng) => a + Math.floor((b - a + 1) * rng());

/** How many moflins a farm has earned (islands reached: 0-based island index). */
export const moflinsEarned = (islandIndex) => MOFLIN_ISLANDS.filter((n) => islandIndex >= n - 1).length;

/** Is (x, y) within reach of a moflin? Returns that moflin, or null. */
export function moflinNear(moflins, x, y) {
  for (const m of moflins ?? []) {
    if ((m.x - x) ** 2 + (m.y - y) ** 2 <= MOFLIN_RANGE * MOFLIN_RANGE) return m;
  }
  return null;
}

/**
 * Bring the moflins up to date: new ones (as islands are reached) pop up on a
 * random land tile, and each shuffles to a neighbouring land tile now and
 * then. land: Set of "x,y" keys. Returns { moflins, arrived: [colours] }.
 */
export function moveMoflins(moflins0, land, islandIndex, clock, now, rng) {
  const moflins = (moflins0 ?? []).map((m) => ({ ...m }));
  const arrived = [];
  const want = moflinsEarned(islandIndex);
  if (moflins.length < want && land.size) {
    const spots = [...land];
    // The colours a farm this far along should have, less the ones it has.
    const have = moflins.map((m) => m.color);
    const missing = [];
    for (let n = 0; n < want; n++) {
      const c = moflinColor(n);
      const i = have.indexOf(c);
      if (i >= 0) have.splice(i, 1);
      else missing.push(c);
    }
    for (const color of missing.slice(0, want - moflins.length)) {
      const [x, y] = spots[Math.floor(rng() * spots.length)].split(',').map(Number);
      moflins.push({ color, x, y, px: x, py: y, movedAt: now, next: clock + between(MOFLIN_STEP, rng) });
      arrived.push(color);
    }
  }
  for (const m of moflins) {
    if (clock < m.next) continue;
    m.next = clock + between(MOFLIN_STEP, rng);
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => land.has(key(m.x + dx, m.y + dy)));
    if (!steps.length) continue;
    const [dx, dy] = steps[Math.floor(rng() * steps.length)];
    m.px = m.x; m.py = m.y;
    m.x += dx; m.y += dy;
    m.movedAt = now;
  }
  return { moflins, arrived };
}
