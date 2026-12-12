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
// Floors: the first six orders are played on a small floor. Then the factory
// moves up to a bigger floor with new rock-candy boulders (and the chute and
// shop on different rows) for the next orders, and then to a bigger one again.
// Moving up takes everything off the old floor: machines are paid back and
// anything riding on them is sold, so nothing is lost.
//
// Pure functions: state in, new state out (the factory is cloned on change).
// Grid cells are null, { k: 'rock' }, or { k: 'belt'|'glaze'|'wrap'|'split',
// d: 0 E, 1 S, 2 W, 3 N } (machines: d is their way out; splitters: the way
// things travel through). Belts carry one item; machines hold inputs (inp) and
// one finished item (out). An item is { kind: 'candy'|'glazed'|'box', crop,
// v (gold), golden, fancy (box of glazed), p (0..1 along a belt) }.
import { harvestValue, bestCrop } from './rules.js';

/**
 * The floors, drawn as maps: R is a rock-candy boulder (you build around it).
 * chute: the row the chute feeds into from the west (column 0); shop: the
 * row whose last square sends things east into the shop.
 */
function floor(name, chute, shop, map) {
  const rocks = [];
  map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'R') rocks.push([x, y]); }));
  return Object.freeze({ name, w: map[0].length, h: map.length, chute, shop, rocks: Object.freeze(rocks) });
}
export const FLOORS = Object.freeze([
  floor('The little workshop', 1, 3, [
    '...R....',
    '...R....',
    '...R....',
    '......R.',
    '......R.',
  ]),
  floor('The big hall', 4, 1, [
    '....R....',
    '....R....',
    '.R..R.R..',
    '....R.R..',
    '......R.R',
    '......R..',
  ]),
  floor('The crystal cave', 3, 0, [
    '.....R....',
    '..R..R.RR.',
    '.....R.R..',
    '.....R.R..',
    '...R...R.R',
    '.R...R....',
    '.....RRR..',
  ]),
]);
/** The first floor's size, chute and shop rows and rocks (the other floors: see FLOORS). */
export const FW = FLOORS[0].w;
export const FH = FLOORS[0].h;
export const CHUTE_Y = FLOORS[0].chute;
export const SHOP_Y = FLOORS[0].shop;
export const ROCKS = FLOORS[0].rocks;
/** The floor a factory is on. */
export const floorOf = (f) => FLOORS[f?.floor ?? 0] ?? FLOORS[0];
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
 * The orders, in order. floor: which floor it's played on; want: what counts
 * ('candy', 'glazed', 'box' or 'fancy'); n: how many; secs: time limit (or
 * none); supply: candy the order brings; reward: in harvests of your best
 * crop; unlock: the tool it unlocks.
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
  // The big hall.
  { id: 'hall', floor: 1, title: 'Over the wall', want: 'candy', n: 6, supply: 7, reward: 150,
    ask: 'Send 6 candies to the shop.',
    hint: 'The chute is low down now and the shop is high up. A wall of rocks is in the way: find the gap at the bottom, then the narrow path up to the shop.' },
  { id: 'hallglaze', floor: 1, title: 'Glaze-o-rama', want: 'glazed', n: 12, secs: 35, supply: 35, reward: 300,
    ask: 'Send 12 glazed candies in 35 seconds.',
    hint: 'Same trick as Double Trouble: a Splitter and two Glazers. Build them in the big space before the wall, then join their belts and go through the gap.' },
  { id: 'hallgifts', floor: 1, title: 'Party boxes', want: 'fancy', n: 6, secs: 60, supply: 60, reward: 450,
    ask: 'Send 6 fancy gift boxes in 60 seconds.',
    hint: 'Two Glazers into one Wrapper. Does the Wrapper fit before the wall, or in the narrow path after it?' },
  // The crystal cave.
  { id: 'cave', floor: 2, title: 'Into the cave', want: 'glazed', n: 4, supply: 5, reward: 250,
    ask: 'Send 4 glazed candies to the shop.',
    hint: 'The shop is at the very top now. There\'s more than one way through the crystals: count the squares and pick the shorter one.' },
  { id: 'cavetriple', floor: 2, title: 'Triple glaze', want: 'glazed', n: 20, secs: 38, supply: 38, reward: 600,
    ask: 'Send 20 glazed candies in 38 seconds.',
    hint: 'Two Glazers make about 2 glazed candies every 3 seconds: too slow! Three Glazers keep up with the chute. A Splitter only has 2 ways out, so put a second Splitter on one of its sides.' },
  { id: 'cavefinale', floor: 2, title: 'The grand finale', want: 'fancy', n: 10, secs: 50, supply: 50, reward: 1000,
    ask: 'Send 10 fancy gift boxes in 50 seconds.',
    hint: 'That\'s 30 glazed candies in 50 seconds. Three Glazers, all feeding one Wrapper. Plan it before you press Start!' },
].map((o) => Object.freeze({ floor: 0, ...o })));

/** An empty floor: just its rocks. */
function floorCells(i) {
  const L = FLOORS[i];
  const cells = new Array(L.w * L.h).fill(null);
  for (const [x, y] of L.rocks) cells[y * L.w + x] = { k: 'rock' };
  return cells;
}

export function newFactory() {
  return {
    on: false,          // this farm has a factory
    floor: 0,           // which of FLOORS it's on
    cells: floorCells(0), chute: [], n: 0, bonus: 0, shipped: 0,
    unlocked: ['belt', 'erase'],
    done: 0,            // orders finished
    order: null,        // the order being played: { i, t, got, left, feed, v, reward }
  };
}

export const factoryOpen = (s) => Boolean(s.factory?.on);
export function cellAt(f, x, y) {
  const L = floorOf(f);
  return x >= 0 && y >= 0 && x < L.w && y < L.h ? f.cells[y * L.w + x] : null;
}
export const machineCost = (s) => MACHINE_HARVESTS * harvestValue(bestCrop(s.plowLevel), s.plowLevel);
const linkable = (c) => c && c.k !== 'rock' && c.d !== 2;
/** Is something connected to the chute, so candy can go in? */
export const chuteLinked = (f) => Boolean(f && linkable(cellAt(f, 0, floorOf(f).chute)));
export const jammed = (f) => Boolean(f && f.chute.length >= CHUTE_MAX);
export const nextOrder = (f) => (f && f.done < ORDERS.length ? ORDERS[f.done] : null);

const clone = (f) => structuredClone(f);
const inGrid = (f, x, y) => x >= 0 && y >= 0 && x < floorOf(f).w && y < floorOf(f).h;
const at = (f, x, y) => y * floorOf(f).w + x;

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
  const old = f.cells[at(f, x, y)];
  f.cells[at(f, x, y)] = cell;
  const refund = isMachine(old) ? machineCost(s) : 0;
  return { ...s, factory: f, gold: s.gold + goldDelta + cellValue(old) + refund };
}
const canBuild = (s, x, y) => factoryOpen(s) && inGrid(s.factory, x, y) && cellAt(s.factory, x, y)?.k !== 'rock';

/** Lay a belt (free) facing d, or turn the belt already there to face d. */
export function placeBelt(s, x, y, d) {
  if (!canBuild(s, x, y)) return s;
  const c = cellAt(s.factory, x, y);
  if (c?.k === 'belt') {
    if (c.d === d) return s;
    const f = clone(s.factory);
    f.cells[at(f, x, y)].d = d;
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
  f.cells[at(f, x, y)].d = (c.d + 1) % 4;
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
  if (!factoryOpen(s) || !o || f0.order || o.floor !== (f0.floor ?? 0)) return s;
  const v = harvestValue(bestCrop(s.plowLevel), s.plowLevel);
  const f = clone(f0);
  f.order = { i: f0.done, t: 0, got: 0, left: o.supply, feed: 0, v, crop: bestCrop(s.plowLevel), reward: o.reward * v };
  return { ...s, factory: f, events: [...s.events, { type: 'orderStart', i: f0.done }] };
}

/** Is the next order waiting on the next floor up? */
export const floorReady = (f) => Boolean(f && !f.order && nextOrder(f) && nextOrder(f).floor > (f.floor ?? 0));

/**
 * Move up to the next floor (once its orders are next). Everything comes off
 * the old floor: machines are paid back and anything on them is sold. Candy
 * waiting in the chute comes along.
 */
export function moveUp(s) {
  const f0 = s.factory;
  if (!factoryOpen(s) || !floorReady(f0)) return s;
  const floorNo = nextOrder(f0).floor;
  let gold = 0;
  for (const c of f0.cells) gold += cellValue(c) + (isMachine(c) ? machineCost(s) : 0);
  const f = { ...clone(f0), floor: floorNo, cells: floorCells(floorNo) };
  return { ...s, factory: f, gold: s.gold + gold, events: [...s.events, { type: 'newFloor', floor: floorNo, gold }] };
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
  const L = floorOf(f);
  if (x === L.w && y === L.shop && dir === 0) return true; // the shop takes anything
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
  if (x === floorOf(f).w && y === floorOf(f).shop) {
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
  const { w: FW, h: FH, chute: CHUTE_Y } = floorOf(f);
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
      const up = f.done < ORDERS.length && ORDERS[f.done].floor > o.floor;
      events.push({ type: 'orderDone', i: ord.i, gold: ord.reward, unlock: o.unlock ?? null, last: f.done === ORDERS.length, floorDone: up });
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
  f.done = Math.min(ORDERS.length, Math.floor(fin(data.done)));
  // The floor: never past the one the next order is on (or the last one).
  const top = f.done < ORDERS.length ? ORDERS[f.done].floor : FLOORS.length - 1;
  f.floor = Math.min(top, Math.floor(fin(data.floor)));
  f.cells = floorCells(f.floor);
  if (Array.isArray(data.cells)) {
    data.cells.slice(0, f.cells.length).forEach((c, i) => {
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
  // Tools unlock with orders, so they follow from how many are done.
  f.unlocked = ['belt', 'erase', ...ORDERS.slice(0, f.done).map((o) => o.unlock).filter(Boolean)];
  // An order in progress starts over (its clock would be wrong after a break).
  return f;
}
