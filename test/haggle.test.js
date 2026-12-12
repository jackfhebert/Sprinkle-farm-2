import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../js/strikelab/haggle.js';

const seeded = (a = 1) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const say = (s, id, rng = seeded(9)) => { H.choose(s, id, rng); return H.takeEvents(s); };
/** A fresh talk, opening demand heard, no surprise, no fake "last offer". */
function talk(seed, opts = {}) {
  const rng = seeded(seed);
  const s = H.newTalk(rng, opts);
  s.surprise.done = true;
  s.bluffed = true;
  H.takeEvents(s);
  say(s, 'what', rng);
  return s;
}
const offerNow = (s, o, rng = seeded(3)) => { H.choose(s, 'offer', rng); assert.equal(s.phase, 'offer'); H.propose(s, o, rng); return H.takeEvents(s); };
/** The cheapest deal that passes at an aim. */
function cheapestAt(s, aim) {
  let b = null, be = -Infinity;
  for (const o of H.allOffers(s)) if (H.passes(s, o, aim) && H.earnings(s, o) > be) { be = H.earnings(s, o); b = o; }
  return { ...b };
}
const sayings = (ev) => ev.filter((e) => e.type === 'say').map((e) => e.text).join(' | ');

test('the menu never shows more than 4 lines, wherever you are', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = H.newTalk(seeded(seed), { level: 1 + (seed % 5) });
    H.takeEvents(s);
    const walk = ['root', 'people', 'more', 'nice', 'jokes', 'tough', 'leave', 'wild', ...s.crew.map((h) => `helper:${h.id}`)];
    for (const opened of [false, true]) {
      s.opened = opened;
      s.counter = opened ? H.emptyOffer() : null;
      for (const node of walk) { s.node = node; assert.ok(H.menu(s).length <= H.MENU_MAX, `${node}: ${H.menu(s).length}`); }
    }
  }
});

test('the opening demand: a real deal plus one silly thing, which costs the farm a lot', () => {
  const s = talk(4, { level: 3, wild: 'dragon' });
  assert.ok(s.opened && s.counter.wild);
  assert.match(H.dealWords(s, s.counter), /PET DRAGON/);
  assert.ok(H.earnings(s, s.counter) < H.earnings(s, { ...s.counter, wild: false }) - 20);
  assert.ok(H.passes(s, s.counter), 'their own offer is one they would vote for');
  assert.deepEqual(H.menu(s).map((m) => m.id), ['offer', 'accept', 'people', 'more']);
});

test('an offer at their bottom line is turned down early on, but would pass once they come down', () => {
  const s = talk(5, { level: 2 });
  const floorDeal = cheapestAt(s, H.FLOOR);
  assert.ok(!H.passes(s, floorDeal), 'too cheap for their opening aim');
  assert.ok(H.passes(s, floorDeal, H.FLOOR));
});

test('holding firm forever: they barely move, get cross, and the candle runs out', () => {
  const s = talk(5, { level: 2 });
  const floorDeal = cheapestAt(s, H.FLOOR);
  const said = [];
  for (let i = 0; i < 20 && s.phase !== 'done'; i++) said.push(sayings(offerNow(s, floorDeal)));
  assert.equal(s.outcome.kind, 'walkout');
  assert.match(said.join(), /not moving till YOU do/);
});

test('give a little and they give more; hold firm and they barely move; give a lot and they slow down', () => {
  const after = (step) => {
    const s = talk(11, { level: 3 });
    s.wildOn = false; s.counter.wild = false;    // no swapping the silly thing for a real move
    const start = H.emptyOffer();
    offerNow(s, start);
    const aim = s.aim;
    // Find a second offer that moves the crew by about `step`.
    let o = start;
    if (step > 0) {
      let bd = Infinity;
      for (const c of H.allOffers(s)) {
        const d = Math.abs(H.moved(s, start, c) - step);
        if (d < bd && !H.passes(s, c)) { bd = d; o = { ...c }; }
      }
    }
    offerNow(s, o);
    return aim - s.aim;
  };
  const firm = after(0), little = after(1), lots = after(3.2);
  assert.ok(little > firm + 0.5, `little ${little} vs firm ${firm}`);
  assert.ok(little > lots, `little ${little} vs lots ${lots}`);
});

test('going backwards makes them cross: no move, and less trust', () => {
  const s = talk(12, { level: 3 });
  offerNow(s, { ...H.emptyOffer(), raise: 3, breaks: 1 });
  const aim = s.aim, trust = s.trust;
  const ev = offerNow(s, { ...H.emptyOffer(), raise: 1 });
  assert.match(sayings(ev), /WORSE/);
  assert.ok(s.aim >= aim - 1e-9);
  assert.ok(s.trust < trust);
});

test('a real last offer: holding firm gets nothing more', () => {
  const s = talk(13, { level: 2 });
  s.aim = H.FLOOR + 0.1;
  s.wildOn = false; s.counter.wild = false;
  offerNow(s, H.emptyOffer());
  assert.equal(s.final, true);
  const counter = { ...s.counter };
  const ev = offerNow(s, H.emptyOffer());
  assert.match(sayings(ev), /We SAID that was our last offer/);
  assert.deepEqual(s.counter, counter);
});

test('a fake last offer: someone looks away, and holding firm makes them come down', () => {
  let found = false;
  for (let seed = 1; seed <= 40 && !found; seed++) {
    const s = talk(seed, { level: 5, situation: 'normal' });
    s.bluffed = false;
    s.aim = 2;
    s.wildOn = false; s.counter.wild = false;
    const ev = offerNow(s, H.emptyOffer(), seeded(seed));
    if (!s.bluffing) continue;
    found = true;
    assert.ok(ev.some((e) => e.type === 'say' && e.mood === 'shifty'), 'the tell');
    const aim = s.aim;
    const ev2 = offerNow(s, H.emptyOffer());
    assert.match(sayings(ev2), /wasn't QUITE our last offer/);
    assert.ok(s.aim < aim);
  }
  assert.ok(found, 'level 5 bluffs sometimes');
});

test('the silly demand: the right comeback drops it for free, wrong ones get a groan', () => {
  const s = talk(14, { level: 3, wild: 'tractor' });
  say(s, 'more');
  say(s, 'wild');
  assert.equal(s.node, 'wild');
  const right = s.comebacks.indexOf(H.WILDS.tractor.right);
  const wrong = s.comebacks.findIndex((c) => c !== H.WILDS.tractor.right);
  const p = s.patience;
  let ev = say(s, `comeback:${wrong}`);
  assert.ok(ev.some((e) => e.type === 'groan'));
  assert.ok(s.patience < p && s.wildOn);
  const aim = s.aim;
  ev = say(s, `comeback:${right}`);
  assert.ok(ev.some((e) => e.type === 'laugh'));
  assert.ok(ev.some((e) => e.type === 'comeback' && e.text === H.WILDS.tractor.right));
  assert.equal(s.wildOn, false);
  assert.equal(s.counter.wild, false);
  assert.equal(s.wildGone, 'comeback');
  assert.equal(s.aim, aim, 'their real demands are unchanged');
  // Known comebacks get a star.
  say(s, 'more');
  assert.ok(!H.menu(s).some((m) => m.id === 'wild'), 'nothing left to argue about');
});

test('traded away instead: they drop the silly thing but don\'t really come down that round', () => {
  const s = talk(15, { level: 3 });
  const o = H.emptyOffer();
  for (let i = 0; i < 4 && s.wildOn; i++) {
    const aim = s.aim;
    const ev = offerNow(s, { ...o, raise: i });
    if (!s.wildOn) {
      assert.equal(s.wildGone, 'traded');
      assert.equal(s.aim, aim);
      assert.match(sayings(ev), /drop/);
    }
  }
  assert.equal(s.wildOn, false, 'gone by the third counter-offer at the latest');
});

test('the farm can ask for things back; the crew only puts asks in their offers once you have', () => {
  const s = talk(16, { level: 2 });
  for (const id of H.ASK_IDS) assert.equal(s.counter[id], false);
  const o = { ...H.emptyOffer(), raise: 2, festival: true, sing: true };
  assert.equal(H.earnings(s, o), H.INCOME - 2 * s.crew.length + H.ASKS.festival.gain + H.ASKS.sing.gain);
  offerNow(s, o);
  assert.ok(s.asked.has('festival') && s.asked.has('sing') && !s.asked.has('noStrike'));
  assert.equal(s.counter.noStrike, false);
});

test('the ledger: raises every payday, one-time costs over 10 paydays, breaks cost work', () => {
  const s = talk(17, { level: 3, crewSize: 4, situation: 'normal' });
  const o = { ...H.emptyOffer(), raise: 3, bonus: 50, breaks: 2, shack: true, hats: true, foreman: 1, noStrike: true };
  const rows = H.ledger(s, o);
  const total = rows.reduce((a, r) => a + r.gold, 0);
  assert.equal(Math.round((H.INCOME + total) * 10) / 10, Math.round(H.earnings(s, o) * 10) / 10);
  assert.equal(H.earnings(s, o), 100 - 12 - 3 - 12 - (200 + 60 + 30) / 10 + 5);
  // Rainy weeks halve the cost of breaks; the festival doubles Saturday work.
  assert.equal(H.earnings({ ...s, breakLoss: H.BREAK_LOSS / 2 }, { ...H.emptyOffer(), breaks: 2 }), 94);
  assert.equal(H.earnings({ ...s, situation: 'festival' }, { ...H.emptyOffer(), festival: true }), 116);
});

test('accepting their offer ends it; the review shows the best deal and what was left on the table', () => {
  const s = talk(18, { level: 1 });
  say(s, 'accept');
  const o = s.outcome;
  assert.equal(o.kind, 'deal');
  assert.ok(o.offer.wild, 'the silly thing too!');
  assert.ok(o.left > 10 && o.stars === 1);
  assert.ok(o.bestOffer && o.best >= o.earnings);
});

test('the best deal gets 5 stars', () => {
  const s = talk(19, { level: 2 });
  s.trust = H.STAR_TRUST;
  s.aim = H.FLOOR;
  const best = H.bestDeal(s);
  offerNow(s, { ...best.offer });
  assert.equal(s.outcome.kind, 'deal');
  assert.equal(s.outcome.stars, 5);
  assert.equal(H.starsFor(0), 5);
  assert.equal(H.starsFor(3.5), 3);
  assert.equal(H.starsFor(3.5, 5), 4, 'a bigger crew gets a bit more room');
});

test('the candle: every offer burns it, and when it is out they walk out', () => {
  const s = talk(20, { level: 4 });
  s.patience = 5;
  offerNow(s, H.emptyOffer());
  assert.equal(s.outcome.kind, 'walkout');
  assert.equal(s.outcome.stars, 0);
});

test('haggling sensibly gets a deal on every level within the candle', () => {
  for (let level = 1; level <= 5; level++) for (let seed = 1; seed <= 4; seed++) {
    const s = talk(100 * level + seed, { level });
    // Be friendly: hear everyone out.
    for (const h of s.crew) for (const id of [`talk:${h.id}`, `want:${h.id}`, `story:${h.id}`, 'back']) say(s, id);
    let n = 0;
    while (s.phase !== 'done' && n++ < 15) {
      const o = cheapestAt(s, Math.max(H.FLOOR, s.aim - 1));
      if (s.patience <= 12 || H.earnings(s, s.counter) >= H.earnings(s, o)) { say(s, 'accept'); break; }
      offerNow(s, o);
    }
    assert.equal(s.outcome?.kind, 'deal', `level ${level} seed ${seed}`);
  }
});
