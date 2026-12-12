// Now and then something passes by on the sea between the islands: a candy
// pirate ship, a whale or a friendly octopus, and now and then (more rarely)
// a sea legend, made friendly: the Kraken, Scylla or Charybdis (art:
// js/art/sea.js). Pure
// scenery: they're not part of the game state, nothing saves them, and they
// never touch the farm. The renderer keeps one { next, visitor } schedule.

export const VISITOR_KINDS = Object.freeze(['ship', 'whale', 'octopus', 'kraken', 'scylla', 'charybdis']);
/** How often each turns up, relative to the others (the legends are rarer). */
export const VISITOR_WEIGHTS = Object.freeze({ ship: 2, whale: 2, octopus: 2, kraken: 1, scylla: 1, charybdis: 1 });
/** Seconds between one leaving and the next appearing. */
export const VISIT_GAP = Object.freeze([35, 80]);
/** The first one comes along sooner. */
export const FIRST_VISIT = Object.freeze([8, 20]);
/** How long each takes to cross the screen, seconds. */
export const CROSS_SECS = Object.freeze({ ship: 30, whale: 24, octopus: 20, kraken: 30, scylla: 28, charybdis: 36 });

const between = ([a, b], rng) => a + (b - a) * rng();

export function newSchedule(now, rng = Math.random) {
  return { next: now + between(FIRST_VISIT, rng) * 1000, visitor: null };
}

/**
 * A visitor crossing the part of the sea in view. box: the visible area in
 * tile coordinates { x0, x1, y0, y1 }. It starts just off one side and ends
 * just off the other, at a height in the middle of the view.
 */
export function newVisitor(now, box, rng = Math.random) {
  const total = VISITOR_KINDS.reduce((n, k) => n + VISITOR_WEIGHTS[k], 0);
  let r = rng() * total, kind = VISITOR_KINDS[0];
  for (const k of VISITOR_KINDS) { if (r < VISITOR_WEIGHTS[k]) { kind = k; break; } r -= VISITOR_WEIGHTS[k]; }
  const dir = rng() < 0.5 ? 1 : -1;
  const pad = 4;
  const y = box.y0 + (box.y1 - box.y0) * (0.25 + 0.5 * rng());
  const [a, b] = dir > 0 ? [box.x0 - pad, box.x1 + pad] : [box.x1 + pad, box.x0 - pad];
  return { kind, dir, x0: a, x1: b, y, start: now, dur: CROSS_SECS[kind] * 1000 };
}

/** Where a visitor is at time now ({ x, y, dir }), or null once it has gone. */
export function visitorAt(v, now) {
  const p = (now - v.start) / v.dur;
  if (p < 0 || p >= 1) return null;
  return { x: v.x0 + (v.x1 - v.x0) * p, y: v.y + Math.sin(p * Math.PI * 2) * 0.4, dir: v.dir };
}

/** Move the schedule on: start a visitor when it's time, drop it once it's gone. */
export function stepSchedule(sch, now, box, rng = Math.random) {
  if (sch.visitor && !visitorAt(sch.visitor, now)) {
    return { next: now + between(VISIT_GAP, rng) * 1000, visitor: null };
  }
  if (!sch.visitor && now >= sch.next) return { ...sch, visitor: newVisitor(now, box, rng) };
  return sch;
}
