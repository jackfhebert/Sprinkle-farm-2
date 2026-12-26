// The experiment log: one flat row per item made, so it can go into any
// database later as it is. Kept in this browser for now, and saved as JSONL.
const SAVE = 'sprinkle-workshop-log';

/** Rows for one generate() run. A run that made nothing still gets a row, so failures count. */
export function rowsFor(run, { runId, at, experiment, promptVersion, model, theme }) {
  const base = {
    runId, at, experiment, promptVersion, model, theme,
    ok: run.ok, tries: run.tries.length, ms: run.ms,
    inputTokens: run.usage.input, outputTokens: run.usage.output,
    problems: run.tries.flatMap((t) => t.problems),
  };
  const items = run.items.length ? run.items : [null];
  return items.map((item, i) => ({ id: `${runId}-${i}`, ...base, item, rating: null, ratedAt: null }));
}

/** Rate a row 1 to 5 candies. Returns false if there's no such row or rating. */
export function rate(rows, id, rating, at) {
  const row = rows.find((r) => r.id === id && r.item);
  if (!row || !Number.isInteger(rating) || rating < 1 || rating > 5) return false;
  row.rating = rating;
  row.ratedAt = at;
  return true;
}

export const toJsonl = (rows) => rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : '');

export function loadLog(storage) {
  try {
    const rows = JSON.parse(storage.getItem(SAVE));
    return Array.isArray(rows) ? rows : [];
  } catch { return []; }
}
/** Returns false if the browser wouldn't save it. */
export function saveLog(storage, rows) {
  try { storage.setItem(SAVE, JSON.stringify(rows)); return true; } catch { return false; }
}
