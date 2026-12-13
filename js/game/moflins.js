// Moflins: little fluffy furballs (four colours) that shuffle about the
// farm. Any crop harvested near one is worth MOFLIN_MULT times as much, by
// the player or a helper. A farm gets one on reaching each island in
// MOFLIN_ISLANDS. Where each one is gets saved. Pure functions (no DOM).

export const MOFLIN_COLORS = Object.freeze(['silver', 'gold', 'pink', 'blue']);
/** The island (1-based) at which each colour arrives. */
export const MOFLIN_ISLANDS = Object.freeze([2, 4, 6, 8]);
/** Crops within this many tiles of a moflin... */
export const MOFLIN_RANGE = 2;
/** ...are worth this many times as much when harvested. */
export const MOFLIN_MULT = 2;
/** Ticks between shuffles to a neighbouring tile (random in this range). */
export const MOFLIN_STEP = Object.freeze([45, 110]);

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
    const missing = MOFLIN_COLORS.filter((c) => !moflins.some((m) => m.color === c));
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
