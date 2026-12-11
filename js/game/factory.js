// The Candy Factory: a tiny factory beside the farm, a little like a
// conveyor-belt building game. A share of the harvest (every SHARE_EVERY-th
// candy) drops down the candy chute on the left of a small grid. The player
// draws belts (free) and places machines (bought with gold, refunded when
// removed) to carry it to the shop on the right, which sells whatever
// arrives. Machines make candy worth more:
//   Glazer:  1 candy  -> 1 glazed candy, worth GLAZE_MULT ×
//   Wrapper: 3 candies (plain or glazed) -> 1 gift box, worth WRAP_MULT × all three
// Nothing is ever lost: candy only goes down the chute while a belt or
// machine is connected to it and the chute isn't full (jammed); otherwise
// the harvest pays straight into gold as usual.
//
// Pure functions: state in, new state out (the factory is cloned on change).
// Grid cells are null or { k: 'belt'|'glaze'|'wrap', d: 0 E, 1 S, 2 W, 3 N }.
// Belts carry one item; machines hold inputs (inp) and one finished item (out).
// An item is { kind: 'candy'|'glazed'|'box', crop, v (gold), golden, p (0..1 along a belt) }.
import { harvestValue, bestCrop, tileCount } from './rules.js';

export const FW = 6;
export const FH = 4;
export const CHUTE_Y = 1;          // the chute feeds cell (0, CHUTE_Y) from the west
export const SHOP_Y = 2;           // the shop takes items leaving (FW-1, SHOP_Y) to the east
export const SHARE_EVERY = 4;      // every 4th harvested candy goes to the factory
export const CHUTE_MAX = 12;       // candy waiting in the chute before it jams
export const BELT_SPEED = 2;       // cells per second
export const GLAZE_SECS = 0.8;
export const WRAP_SECS = 1.5;
export const GLAZE_MULT = 1.5;
export const WRAP_MULT = 5 / 3;
export const WRAP_NEEDS = 3;
/** A machine costs this many harvests of your best crop (refunded when removed). */
export const MACHINE_HARVESTS = 25;
/** The factory opens once the farm has this many tiles. */
export const FACTORY_TILES = 30;
export const MACHINES = Object.freeze(['glaze', 'wrap']);
export const DX = [1, 0, -1, 0];
export const DY = [0, 1, 0, -1];

export function newFactory() {
  return { cells: new Array(FW * FH).fill(null), chute: [], n: 0, bonus: 0, shipped: 0 };
}

export const factoryOpen = (s) => tileCount(s) >= FACTORY_TILES || hasBuildings(s.factory);
const hasBuildings = (f) => Boolean(f && f.cells.some(Boolean));
export const cellAt = (f, x, y) => (x >= 0 && y >= 0 && x < FW && y < FH ? f.cells[y * FW + x] : null);
export const machineCost = (s) => MACHINE_HARVESTS * harvestValue(bestCrop(s.plowLevel), s.plowLevel);
/** Is something connected to the chute, so candy can go in? */
export const chuteLinked = (f) => Boolean(f && cellAt(f, 0, CHUTE_Y) && cellAt(f, 0, CHUTE_Y).d !== 2);
export const jammed = (f) => Boolean(f && f.chute.length >= CHUTE_MAX);

const clone = (f) => structuredClone(f);
const inGrid = (x, y) => x >= 0 && y >= 0 && x < FW && y < FH;

// ---- Harvest share ------------------------------------------------------------------

/**
 * A candy was harvested: does it go down the chute? Returns the new factory
 * (or the same one) and whether it took the candy.
 */
export function offerHarvest(f, crop, v, golden) {
  if (!f || !chuteLinked(f)) return { f, took: false };
  const n = f.n + 1;
  if (n % SHARE_EVERY !== 0 || f.chute.length >= CHUTE_MAX) return { f: { ...f, n }, took: false };
  return { f: { ...f, n, chute: [...f.chute, { kind: 'candy', crop, v, golden: Boolean(golden), p: 0 }] }, took: true };
}

// ---- Building -------------------------------------------------------------------------

/** Sell whatever a cell holds (when it's removed or replaced). */
function cellValue(c) {
  if (!c) return 0;
  if (c.k === 'belt') return c.item ? c.item.v : 0;
  return (c.inp ?? []).reduce((a, i) => a + i.v, 0) + (c.out ? c.out.v : 0);
}

function withCell(s, x, y, cell, goldDelta = 0) {
  const f = clone(s.factory ?? newFactory());
  const old = f.cells[y * FW + x];
  f.cells[y * FW + x] = cell;
  const refund = old && old.k !== 'belt' ? machineCost(s) : 0;
  return { ...s, factory: f, gold: s.gold + goldDelta + cellValue(old) + refund };
}

/** Lay a belt (free) facing d, or turn the belt already there to face d. */
export function placeBelt(s, x, y, d) {
  if (!inGrid(x, y) || !factoryOpen(s)) return s;
  const c = cellAt(s.factory ?? newFactory(), x, y);
  if (c?.k === 'belt') {
    if (c.d === d) return s;
    const f = clone(s.factory);
    f.cells[y * FW + x].d = d;
    return { ...s, factory: f };
  }
  return withCell(s, x, y, { k: 'belt', d });
}

/** Put a machine down (costs gold). Returns s unchanged if you can't afford it. */
export function placeMachine(s, x, y, kind, d = 0) {
  if (!inGrid(x, y) || !MACHINES.includes(kind) || !factoryOpen(s)) return s;
  const c = cellAt(s.factory ?? newFactory(), x, y);
  if (c?.k === kind) return s;
  const refund = c && c.k !== 'belt' ? machineCost(s) : 0;
  const cost = machineCost(s);
  if (s.gold + refund < cost) return s;
  return withCell(s, x, y, { k: kind, d, inp: [], out: null, t: 0 }, -cost);
}

/** Turn whatever is in a cell a quarter turn clockwise. */
export function rotateCell(s, x, y) {
  const c = cellAt(s.factory ?? newFactory(), x, y);
  if (!c) return s;
  const f = clone(s.factory);
  f.cells[y * FW + x].d = (c.d + 1) % 4;
  return { ...s, factory: f };
}

/** Take a belt or machine away (machines are refunded; anything on it is sold). */
export function clearCell(s, x, y) {
  if (!cellAt(s.factory ?? newFactory(), x, y)) return s;
  return withCell(s, x, y, null);
}

// ---- Running ------------------------------------------------------------------------------

/** Can the thing at (x, y) take this item, arriving travelling in direction dir? */
function accepts(f, x, y, dir, item) {
  if (x === FW && y === SHOP_Y && dir === 0) return true; // the shop takes anything
  const c = cellAt(f, x, y);
  if (!c) return false;
  if (c.k === 'belt') return !c.item && c.d !== (dir + 2) % 4;
  if (c.d === (dir + 2) % 4) return false; // not in through its own way out
  if (c.k === 'glaze') return item.kind === 'candy' && c.inp.length < 1;
  if (c.k === 'wrap') return item.kind !== 'box' && c.inp.length < WRAP_NEEDS;
  return false;
}

/** Hand an item on; returns gold if the shop sold it. */
function give(f, x, y, dir, item, events) {
  if (x === FW && y === SHOP_Y) {
    f.shipped += 1;
    events.push({ type: 'ship', kind: item.kind, gold: item.v });
    return item.v;
  }
  const c = cellAt(f, x, y);
  if (c.k === 'belt') c.item = { ...item, p: 0 };
  else c.inp.push({ ...item, p: 0 });
  return 0;
}

/** One game tick (dt seconds) of the factory. Returns { f, gold }. */
export function factoryTick(f0, dt, events) {
  if (!f0 || (!f0.cells.some(Boolean) && !f0.chute.length)) return { f: f0, gold: 0 };
  const f = clone(f0);
  let gold = 0;
  // Machines work, then pass their finished item on.
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const c = f.cells[y * FW + x];
    if (!c || c.k === 'belt') continue;
    const need = c.k === 'glaze' ? 1 : WRAP_NEEDS;
    if (!c.out && c.inp.length >= need) {
      c.t += dt;
      if (c.t >= (c.k === 'glaze' ? GLAZE_SECS : WRAP_SECS)) {
        const sum = c.inp.reduce((a, i) => a + i.v, 0);
        if (c.k === 'glaze') {
          const i = c.inp[0];
          c.out = { kind: 'glazed', crop: i.crop, golden: i.golden, v: Math.round(sum * GLAZE_MULT), p: 0 };
        } else {
          c.out = { kind: 'box', crop: c.inp[0].crop, golden: c.inp.some((i) => i.golden), v: Math.round(sum * WRAP_MULT), p: 0 };
        }
        f.bonus += c.out.v - sum;
        c.inp = [];
        c.t = 0;
        events.push({ type: 'made', kind: c.out.kind, x, y });
      }
    }
    if (c.out) {
      const nx = x + DX[c.d], ny = y + DY[c.d];
      if (accepts(f, nx, ny, c.d, c.out)) { gold += give(f, nx, ny, c.d, c.out, events); c.out = null; }
    }
  }
  // Belts roll along. (Each item moves at most one cell a tick.)
  const moved = new Set();
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const c = f.cells[y * FW + x];
    if (c?.k !== 'belt' || !c.item || moved.has(c.item)) continue;
    c.item.p = Math.min(1, c.item.p + BELT_SPEED * dt);
    if (c.item.p < 1) continue;
    const nx = x + DX[c.d], ny = y + DY[c.d];
    if (accepts(f, nx, ny, c.d, c.item)) {
      const item = c.item;
      c.item = null;
      gold += give(f, nx, ny, c.d, item, events);
      const to = cellAt(f, nx, ny);
      if (to?.k === 'belt') moved.add(to.item);
    }
  }
  // The chute drops its next candy in.
  if (f.chute.length && accepts(f, 0, CHUTE_Y, 0, f.chute[0])) {
    gold += give(f, 0, CHUTE_Y, 0, f.chute.shift(), events);
  }
  return { f, gold };
}

// ---- Saving ------------------------------------------------------------------------------

const KINDS = ['candy', 'glazed', 'box'];
function readItem(i, crops) {
  if (!i || typeof i !== 'object' || !KINDS.includes(i.kind) || !Number.isFinite(i.v) || i.v < 0) return null;
  return { kind: i.kind, crop: crops.includes(i.crop) ? i.crop : crops[0], v: i.v, golden: i.golden === true, p: Math.min(1, Math.max(0, Number(i.p) || 0)) };
}

/** A factory from save data (bad bits are dropped). */
export function readFactory(data, crops) {
  const f = newFactory();
  if (!data || typeof data !== 'object') return f;
  if (Array.isArray(data.cells)) {
    data.cells.slice(0, FW * FH).forEach((c, i) => {
      if (!c || typeof c !== 'object' || ![0, 1, 2, 3].includes(c.d)) return;
      if (c.k === 'belt') {
        const item = readItem(c.item, crops);
        f.cells[i] = item ? { k: 'belt', d: c.d, item } : { k: 'belt', d: c.d };
      } else if (MACHINES.includes(c.k)) {
        const inp = (Array.isArray(c.inp) ? c.inp : []).map((x) => readItem(x, crops)).filter(Boolean).slice(0, c.k === 'glaze' ? 1 : WRAP_NEEDS);
        f.cells[i] = { k: c.k, d: c.d, inp, out: readItem(c.out, crops), t: 0 };
      }
    });
  }
  if (Array.isArray(data.chute)) f.chute = data.chute.map((x) => readItem(x, crops)).filter(Boolean).slice(0, CHUTE_MAX);
  f.n = Math.floor(Number.isFinite(data.n) && data.n >= 0 ? data.n : 0);
  f.bonus = Number.isFinite(data.bonus) && data.bonus >= 0 ? data.bonus : 0;
  f.shipped = Math.floor(Number.isFinite(data.shipped) && data.shipped >= 0 ? data.shipped : 0);
  return f;
}
