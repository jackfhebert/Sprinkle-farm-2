// Counting plays with GoatCounter (sprinklefarm.goatcounter.com): no
// cookies, and nothing personal is ever sent. No names, no saves, just page
// names and a few events ("a device opened the game for the first time",
// "a device played today", "Snail Crossing won").
//
// GoatCounter can't tell devices apart by itself (it has no cookies), so
// the game keeps two small notes in its own storage on each device and sends
// "device/new" once ever and "device/day" once a day. The totals of those
// two events are the device counts.
//
// Nothing is counted on localhost or in a file, or for the bonus games
// opened inside the farm (the farm sends its own events for those).

export const ENDPOINT = 'https://sprinklefarm.goatcounter.com/count';
const SCRIPT = 'https://gc.zgo.at/count.js';
const SEEN_KEY = 'sprinkle-counted';

/** Should this page be counted? */
export function shouldCount(loc = globalThis.location) {
  if (!loc || !/^https?:$/.test(loc.protocol)) return false;
  if (/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(loc.hostname) || loc.hostname.endsWith('.local')) return false;
  return !new URLSearchParams(loc.search).has('embed');
}

/**
 * The once-only events due on this device today ('device/new' the first
 * time ever, 'device/day' once a day), noting them in storage.
 */
export function deviceEvents(storage, today) {
  let seen = {};
  try { seen = JSON.parse(storage?.getItem(SEEN_KEY) ?? '{}') || {}; } catch { seen = {}; }
  const out = [];
  if (!seen.first) out.push('device/new');
  if (seen.day !== today) out.push('device/day');
  if (!out.length) return out;
  try { storage?.setItem(SEEN_KEY, JSON.stringify({ first: seen.first ?? today, day: today })); } catch { return []; }
  return out;
}

const queue = [];
let ready = false;
let on = false;

function send(path, title) {
  try { globalThis.goatcounter?.count?.({ path, title: title ?? path, event: true }); } catch { /* never let counting break the game */ }
}

/** Count an event (a short path like 'game/cross/won'). Quietly does nothing when not counting. */
export function track(path, title) {
  if (!on) return;
  if (ready) send(path, title);
  else if (queue.length < 50) queue.push([path, title]);
}

/** Count this device's first visit / visit today (the main game calls this). */
export function countDevice(storage = globalThis.localStorage, now = new Date()) {
  if (!on) return;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (const e of deviceEvents(storage, today)) track(e);
}

function start() {
  on = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = SCRIPT;
  s.dataset.goatcounter = ENDPOINT;
  // We count the page ourselves, without the query (levels, islands...).
  s.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
  s.onload = () => {
    ready = true;
    try { globalThis.goatcounter?.count?.({ path: location.pathname, title: document.title }); } catch { /* ignore */ }
    for (const [p, t] of queue.splice(0)) send(p, t);
  };
  document.head.append(s);
}

if (globalThis.document && shouldCount()) start();
