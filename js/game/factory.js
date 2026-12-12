// The Candy Factory: a little conveyor-belt puzzle factory beside the farm,
// for one farmer (see strikefarm.js hasFactory).
//
// Candy drops down the candy chute on the left of a small factory floor. The
// player lays belts (free) and machines (bought with gold, refunded when
// removed) to carry it to the shop on the right, which sells whatever
// arrives. Rock-candy boulders sit in the way. Machines:
//   Glazer:   1 candy  -> 1 glazed candy, worth GLAZE_MULT ×   (slow: GLAZE_SECS)
//   Wrapper:  3 candies (plain or glazed) -> 1 gift box, worth WRAP_MULT × all
//             three (a box of glazed candies is a "fancy" box)
//   Splitter: sends what comes in out to its left, right, left, right…
// Where candy comes from: every SHARE_EVERY-th harvest (while a belt is
// connected to the chute and it isn't jammed; otherwise the harvest pays
// gold as usual, so nothing is lost), and orders.
//
// Orders are the puzzles. One at a time, in order: each brings its own candy
// down the chute (one a second), asks for some things to be shipped (maybe
// against the clock), pays a reward and unlocks the next tool. A timed order
// that runs out can be tried again.
//
// Pure functions: state in, new state out (the factory is cloned on change).
// Grid cells are null, { k: 'rock' }, or { k: 'belt'|'glaze'|'wrap'|'split',
// d: 0 E, 1 S, 2 W, 3 N } (machines: d is their way out; splitters: the way
// things travel through). Belts carry one item; machines hold inputs (inp) and
// one finished item (out). An item is { kind: 'candy'|'glazed'|'box', crop,
// v (gold), golden, fancy (box of glazed), p (0..1 along a belt) }.
import { harvestValue, bestCrop } from './rules.js';

export const FW = 8;
export const FH = 5;
export const CHUTE_Y = 1;          // the chute feeds cell (0, CHUTE_Y) from the west
export const SHOP_Y = 3;           // the shop takes items leaving (FW-1, SHOP_Y) to the east
/** Rock-candy boulders: you build around them. */
export const ROCKS = Object.freeze([[3, 0], [3, 1], [3, 2], [6, 3], [6, 4]]);
export const SHARE_EVERY = 4;      // every 4th harvested candy goes to the factory
export const CHUTE_MAX = 12;       // candy waiting in the chute before it jams
export const BELT_SPEED = 2;       // cells per second
export const GLAZE_SECS = 3;
export const WRAP_SECS = 2;
export const GLAZE_MULT = 1.5;
export const WRAP_MULT = 5 / 3;
export const WRAP_NEEDS = 3;
export const FEED_SECS = 1;        // an order's candy drops in one a second
/** A machine costs this many harvests of your best crop (refunded when removed). */
export const MACHINE_HARVESTS = 25;
export const MACHINES = Object.freeze(['glaze', 'wrap', 'split']);
export const TOOLS = Object.freeze(['belt', 'glaze', 'wrap', 'split', 'erase']);
export const DX = [1, 0, -1, 0];
export const DY = [0, 1, 0, -1];

/**
 * The orders, in order. want: what counts ('candy', 'glazed', 'box' or
 * 'fancy'); n: how many; secs: time limit (or none); supply: candy the order
 * brings; reward: in harvests of your best crop; unlock: the tool it unlocks.
 */
export const ORDERS = Object.freeze([
  { id: 'first', title: 'First delivery', want: 'candy', n: 5, supply: 6, reward: 40, unlock: 'glaze',
    ask: 'Send 5 candies to the shop.',
    hint: 'Follow the dotted arrows: pick Belt, start on the square next to the candy chute and drag right, down past the rocks, right again, then up and over to the shop. Then press Start.' },
  { id: 'shiny', title: 'Shiny candy', want: 'glazed', n: 5, supply: 6, reward: 60, unlock: 'wrap',
    ask: 'Send 5 glazed candies to the shop.',
    hint: 'Put a Glazer on your belt line (it replaces that bit of belt). Its little arrow shows where glazed candy comes out: tap it to turn it so the arrow points along the belt.' },
  { id: 'gifts', title: 'Gift boxes', want: 'box', n: 3, supply: 9, reward: 90, unlock: 'split',
    ask: 'Send 3 gift boxes to the shop.',
    hint: 'A Wrapper waits for 3 candies, then makes 1 gift box. Put one on the line after the Glazer (or take the Glazer away: plain candy works too).' },
  { id: 'fancy', title: 'Fancy gifts', want: 'fancy', n: 3, supply: 9, reward: 120,
    ask: 'Send 3 fancy gift boxes (boxes of glazed candy).',
    hint: 'Candy has to go through the Glazer first, then the Wrapper: chute, belt, Glazer, belt, Wrapper, belt, shop. Every candy must be glazed, so nothing can skip the Glazer.' },
  { id: 'double', title: 'Double trouble', want: 'glazed', n: 10, secs: 30, supply: 30, reward: 200,
    ask: 'Send 10 glazed candies in 30 seconds.',
    hint: 'Take the Wrapper off for this one: only glazed candies count. One Glazer takes 3 seconds a candy: too slow! Put a Splitter on the belt. It sends candy left, right, left, right. Give each side its own Glazer, then belt both back together to the shop (a belt can join another from the side).' },
  { id: 'rush', title: 'Rush order', want: 'fancy', n: 8, secs: 70, supply: 70, reward: 400,
    ask: 'Send 8 fancy gift boxes in 70 seconds.',
    hint: 'You need 24 glazed candies fast. Split the candy to two (or three) Glazers, then send them all into one Wrapper: a Wrapper takes candy in from any side except its way out.' },
]);

const isRock = (x, y) => ROCKS.some(([rx, ry]) => rx === x && ry === y);

export function newFactory() {
  const cells = new Array(FW * FH).fill(null);
  for (const [x, y] of ROCKS) cells[y * FW + x] = { k: 'rock' };
  return {
    on: false,          // this farm has a factory
    cells, chute: [], n: 0, bonus: 0, shipped: 0,
    unlocked: ['belt', 'erase'],
    done: 0,            // orders finished
    order: null,        // the order being played: { i, t, got, left, feed, v, reward }
  };
}

export const factoryOpen = (s) => Boolean(s.factory?.on);
export const cellAt = (f, x, y) => (x >= 0 && y >= 0 && x < FW && y < FH ? f.cells[y * FW + x] : null);
export const machineCost = (s) => MACHINE_HARVESTS * harvestValue(bestCrop(s.plowLevel), s.plowLevel);
const linkable = (c) => c && c.k !== 'rock' && c.d !== 2;
/** Is something connected to the chute, so candy can go in? */
export const chuteLinked = (f) => Boolean(f && linkable(cellAt(f, 0, CHUTE_Y)));
export const jammed = (f) => Boolean(f && f.chute.length >= CHUTE_MAX);
export const nextOrder = (f) => (f && f.done < ORDERS.length ? ORDERS[f.done] : null);

const clone = (f) => structuredClone(f);
const inGrid = (x, y) => x >= 0 && y >= 0 && x < FW && y < FH;

// ---- Harvest share ------------------------------------------------------------------

/**
 * A candy was harvested: does it go down the chute? Returns the new factory
 * (or the same one) and whether it took the candy.
 */
export function offerHarvest(f, crop, v, golden) {
  if (!f || !f.on || !chuteLinked(f)) return { f, took: false };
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
const isMachine = (c) => c && MACHINES.includes(c.k);

function withCell(s, x, y, cell, goldDelta = 0) {
  const f = clone(s.factory);
  const old = f.cells[y * FW + x];
  f.cells[y * FW + x] = cell;
  const refund = isMachine(old) ? machineCost(s) : 0;
  return { ...s, factory: f, gold: s.gold + goldDelta + cellValue(old) + refund };
}
const canBuild = (s, x, y) => factoryOpen(s) && inGrid(x, y) && !isRock(x, y);

/** Lay a belt (free) facing d, or turn the belt already there to face d. */
export function placeBelt(s, x, y, d) {
  if (!canBuild(s, x, y)) return s;
  const c = cellAt(s.factory, x, y);
  if (c?.k === 'belt') {
    if (c.d === d) return s;
    const f = clone(s.factory);
    f.cells[y * FW + x].d = d;
    return { ...s, factory: f };
  }
  return withCell(s, x, y, { k: 'belt', d });
}

/** Put a machine down (costs gold). Returns s unchanged if it's locked or you can't afford it. */
export function placeMachine(s, x, y, kind, d = 0) {
  if (!canBuild(s, x, y) || !MACHINES.includes(kind) || !s.factory.unlocked.includes(kind)) return s;
  const c = cellAt(s.factory, x, y);
  if (c?.k === kind) return s;
  const cost = machineCost(s);
  const refund = isMachine(c) ? cost : 0;
  if (s.gold + refund < cost) return s;
  const cell = kind === 'split' ? { k: kind, d, out: null, side: 0 } : { k: kind, d, inp: [], out: null, t: 0 };
  return withCell(s, x, y, cell, -cost);
}

/** Turn whatever is in a cell a quarter turn clockwise. */
export function rotateCell(s, x, y) {
  const c = cellAt(s.factory, x, y);
  if (!c || c.k === 'rock') return s;
  const f = clone(s.factory);
  f.cells[y * FW + x].d = (c.d + 1) % 4;
  return { ...s, factory: f };
}

/** Take a belt or machine away (machines are refunded; anything on it is sold). */
export function clearCell(s, x, y) {
  const c = s.factory && cellAt(s.factory, x, y);
  if (!c || c.k === 'rock') return s;
  return withCell(s, x, y, null);
}

// ---- Orders -------------------------------------------------------------------------------

/** Start the next order (or try a timed one again). */
export function startOrder(s) {
  const f0 = s.factory;
  const o = nextOrder(f0);
  if (!factoryOpen(s) || !o || f0.order) return s;
  const v = harvestValue(bestCrop(s.plowLevel), s.plowLevel);
  const f = clone(f0);
  f.order = { i: f0.done, t: 0, got: 0, left: o.supply, feed: 0, v, crop: bestCrop(s.plowLevel), reward: o.reward * v };
  return { ...s, factory: f, events: [...s.events, { type: 'orderStart', i: f0.done }] };
}

/** Give up on the order being played (its candy stays where it is). */
export function stopOrder(s) {
  if (!s.factory?.order) return s;
  return { ...s, factory: { ...s.factory, order: null } };
}

const counts = (want, item) => (want === 'fancy' ? item.kind === 'box' && item.fancy : item.kind === want);

// ---- Running ------------------------------------------------------------------------------

/** Can the thing at (x, y) take this item, arriving travelling in direction dir? */
function accepts(f, x, y, dir, item) {
  if (x === FW && y === SHOP_Y && dir === 0) return true; // the shop takes anything
  const c = cellAt(f, x, y);
  if (!c || c.k === 'rock') return false;
  if (c.k === 'belt') return !c.item && c.d !== (dir + 2) % 4;
  if (c.k === 'split') return !c.out && dir === c.d;
  if (c.d === (dir + 2) % 4) return false; // not in through its own way out
  if (c.k === 'glaze') return item.kind === 'candy' && c.inp.length < 1;
  if (c.k === 'wrap') return item.kind !== 'box' && c.inp.length < WRAP_NEEDS;
  return false;
}

/** Hand an item on; returns gold if the shop sold it. */
function give(f, x, y, item, events) {
  if (x === FW && y === SHOP_Y) {
    f.shipped += 1;
    events.push({ type: 'ship', kind: item.kind, fancy: Boolean(item.fancy), gold: item.v });
    const o = f.order && ORDERS[f.order.i];
    if (o && counts(o.want, item)) f.order.got += 1;
    return item.v;
  }
  const c = cellAt(f, x, y);
  if (c.k === 'belt') c.item = { ...item, p: 0 };
  else if (c.k === 'split') c.out = { ...item, p: 0 };
  else c.inp.push({ ...item, p: 0 });
  return 0;
}

/** One game tick (dt seconds) of the factory. Returns { f, gold }. */
export function factoryTick(f0, dt, events) {
  if (!f0 || !f0.on) return { f: f0, gold: 0 };
  if (!f0.order && !f0.chute.length && !f0.cells.some((c) => c && c.k !== 'rock')) return { f: f0, gold: 0 };
  const f = clone(f0);
  let gold = 0;
  // Machines work, then pass their finished item on.
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const c = f.cells[y * FW + x];
    if (!isMachine(c)) continue;
    if (c.k === 'split') {
      if (!c.out) continue;
      // Left, right, left, right… (or the other side, if one's blocked).
      for (const turn of c.side ? [1, 3] : [3, 1]) {
        const d = (c.d + turn) % 4;
        const nx = x + DX[d], ny = y + DY[d];
        if (accepts(f, nx, ny, d, c.out)) { gold += give(f, nx, ny, c.out, events); c.out = null; c.side = turn === 3 ? 1 : 0; break; }
      }
      continue;
    }
    const need = c.k === 'glaze' ? 1 : WRAP_NEEDS;
    if (!c.out && c.inp.length >= need) {
      c.t += dt;
      if (c.t >= (c.k === 'glaze' ? GLAZE_SECS : WRAP_SECS) - 1e-9) {
        const sum = c.inp.reduce((a, i) => a + i.v, 0);
        if (c.k === 'glaze') {
          const i = c.inp[0];
          c.out = { kind: 'glazed', crop: i.crop, golden: i.golden, v: Math.round(sum * GLAZE_MULT), p: 0 };
        } else {
          c.out = { kind: 'box', crop: c.inp[0].crop, golden: c.inp.some((i) => i.golden), fancy: c.inp.every((i) => i.kind === 'glazed'), v: Math.round(sum * WRAP_MULT), p: 0 };
        }
        f.bonus += c.out.v - sum;
        c.inp = [];
        c.t = 0;
        events.push({ type: 'made', kind: c.out.kind, fancy: Boolean(c.out.fancy), x, y });
      }
    }
    if (c.out) {
      const nx = x + DX[c.d], ny = y + DY[c.d];
      if (accepts(f, nx, ny, c.d, c.out)) { gold += give(f, nx, ny, c.out, events); c.out = null; }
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
      gold += give(f, nx, ny, item, events);
      const to = cellAt(f, nx, ny);
      if (to?.k === 'belt') moved.add(to.item);
    }
  }
  // The chute drops its next candy in.
  if (f.chute.length && accepts(f, 0, CHUTE_Y, 0, f.chute[0])) {
    gold += give(f, 0, CHUTE_Y, f.chute.shift(), events);
  }
  // The order: its candy drops into the chute, the clock ticks, and it's done (or out of time).
  const ord = f.order;
  if (ord) {
    const o = ORDERS[ord.i];
    ord.t += dt;
    ord.feed += dt;
    if (ord.left > 0 && ord.feed >= FEED_SECS - 1e-9 && f.chute.length < CHUTE_MAX) {
      ord.feed = 0;
      ord.left -= 1;
      f.chute.push({ kind: 'candy', crop: ord.crop, v: ord.v, golden: false, p: 0 });
    }
    if (ord.got >= o.n) {
      gold += ord.reward;
      f.done = ord.i + 1;
      if (o.unlock && !f.unlocked.includes(o.unlock)) f.unlocked = [...f.unlocked, o.unlock];
      f.order = null;
      events.push({ type: 'orderDone', i: ord.i, gold: ord.reward, unlock: o.unlock ?? null, last: f.done === ORDERS.length });
    } else if (o.secs && ord.t >= o.secs) {
      f.order = null;
      events.push({ type: 'orderFail', i: ord.i, got: ord.got });
    }
  }
  return { f, gold };
}

// ---- Saving ------------------------------------------------------------------------------

const KINDS = ['candy', 'glazed', 'box'];
function readItem(i, crops) {
  if (!i || typeof i !== 'object' || !KINDS.includes(i.kind) || !Number.isFinite(i.v) || i.v < 0) return null;
  const out = { kind: i.kind, crop: crops.includes(i.crop) ? i.crop : crops[0], v: i.v, golden: i.golden === true, p: Math.min(1, Math.max(0, Number(i.p) || 0)) };
  if (i.kind === 'box' && i.fancy === true) out.fancy = true;
  return out;
}
const fin = (v, fallback = 0) => (Number.isFinite(v) && v >= 0 ? v : fallback);

/** A factory from save data (bad bits are dropped). */
export function readFactory(data, crops) {
  const f = newFactory();
  if (!data || typeof data !== 'object') return f;
  if (Array.isArray(data.cells)) {
    data.cells.slice(0, FW * FH).forEach((c, i) => {
      if (f.cells[i]?.k === 'rock') return; // rocks are always where they are
      if (!c || typeof c !== 'object' || ![0, 1, 2, 3].includes(c.d)) return;
      if (c.k === 'belt') {
        const item = readItem(c.item, crops);
        f.cells[i] = item ? { k: 'belt', d: c.d, item } : { k: 'belt', d: c.d };
      } else if (c.k === 'split') {
        f.cells[i] = { k: 'split', d: c.d, out: readItem(c.out, crops), side: c.side === 1 ? 1 : 0 };
      } else if (MACHINES.includes(c.k)) {
        const inp = (Array.isArray(c.inp) ? c.inp : []).map((x) => readItem(x, crops)).filter(Boolean).slice(0, c.k === 'glaze' ? 1 : WRAP_NEEDS);
        f.cells[i] = { k: c.k, d: c.d, inp, out: readItem(c.out, crops), t: 0 };
      }
    });
  }
  if (Array.isArray(data.chute)) f.chute = data.chute.map((x) => readItem(x, crops)).filter(Boolean).slice(0, CHUTE_MAX);
  f.on = data.on === true;
  f.n = Math.floor(fin(data.n));
  f.bonus = fin(data.bonus);
  f.shipped = Math.floor(fin(data.shipped));
  f.done = Math.min(ORDERS.length, Math.floor(fin(data.done)));
  // Tools unlock with orders, so they follow from how many are done.
  f.unlocked = ['belt', 'erase', ...ORDERS.slice(0, f.done).map((o) => o.unlock).filter(Boolean)];
  // An order in progress starts over (its clock would be wrong after a break).
  return f;
}
