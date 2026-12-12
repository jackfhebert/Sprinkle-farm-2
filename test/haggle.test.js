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

// ---- Carried over from the first version: the crew, the talk, the barn ----------------------

const plain = (s) => { for (const h of s.crew) { h.quirk = null; h.grudge = 0; } return s; };

test('every game is a new crew: 3 to 5 helpers by level, different names, anyone can be the spokes-helper', () => {
  const reps = new Set(), names = new Set(), sizes = new Set(), sits = new Set(), wilds = new Set();
  for (let seed = 1; seed <= 120; seed++) {
    const level = 1 + (seed % 5);
    const s = H.newTalk(seeded(seed), { level });
    const [lo, hi] = H.LEVELS[level - 1].crew;
    assert.ok(s.crew.length >= lo && s.crew.length <= hi, `level ${level}: ${s.crew.length}`);
    assert.equal(new Set(s.crew.map((h) => h.name)).size, s.crew.length);
    assert.equal(new Set(s.crew.map((h) => h.look)).size, s.crew.length);
    assert.ok(new Set(s.crew.map((h) => h.kind)).size >= Math.min(3, s.crew.length - 1), 'a mix of kinds');
    assert.equal(s.patience, H.LEVELS[level - 1].patience - (s.situation === 'festival' ? 10 : 0));
    const ev = H.takeEvents(s);
    assert.equal(ev[0].type, 'hint', 'the week is announced');
    reps.add(s.crew[s.rep].kind); sizes.add(s.crew.length); sits.add(s.situation); wilds.add(s.wild);
    s.crew.forEach((h) => names.add(h.name));
  }
  assert.deepEqual([...reps].sort(), ['fair', 'glory', 'money', 'rest']);
  assert.deepEqual([...sizes].sort(), [3, 4, 5]);
  assert.ok(names.size >= 12);
  assert.equal(sits.size, Object.keys(H.SITUATIONS).length);
  assert.equal(wilds.size, Object.keys(H.WILDS).length);
});

test('the farm can ask for a crew size and level; easy levels get no hard weeks', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = H.newTalk(seeded(seed), { level: 5, crewSize: 4 });
    assert.equal(s.crew.length, 4);
    assert.equal(s.level, 5);
    assert.ok(!H.SITUATIONS[H.newTalk(seeded(seed), { level: 1 }).situation].hard);
  }
  assert.equal(H.newTalk(seeded(1), { level: 99 }).level, 5);
  assert.equal(H.newTalk(seeded(1), { level: 'x' }).level, 1);
});

test('a farm with a Snack Shack is never offered another; silly things it has are not demanded again', () => {
  const owned = Object.keys(H.WILDS).filter((id) => id !== 'dragon');
  for (let seed = 1; seed <= 10; seed++) {
    const s = talk(seed, { level: 2, noShack: true, owned });
    assert.equal(s.wild, 'dragon');
    assert.ok(H.allOffers(s).every((o) => !o.shack));
    assert.equal(s.counter.shack, false);
    H.choose(s, 'offer');
    H.propose(s, { ...H.emptyOffer(), shack: true, raise: 1 }, seeded(seed));
    assert.equal(s.history.find((x) => x.who === 'farm').offer.shack, false);
  }
  // Everything owned already: they still think of something.
  assert.ok(H.WILDS[H.newTalk(seeded(2), { owned: Object.keys(H.WILDS) }).wild]);
});

test('the people list pages through a big crew, and tapping a helper works from anywhere', () => {
  for (const n of [3, 4, 5]) {
    const s = talk(n, { level: 3, crewSize: n });
    say(s, 'people');
    const seen = new Set();
    for (let k = 0; k < 4; k++) {
      const m = H.menu(s);
      m.filter((l) => l.id.startsWith('talk:')).forEach((l) => seen.add(l.id));
      if (!m.some((l) => l.id === 'page')) break;
      say(s, 'page');
    }
    assert.equal(seen.size, n, `all ${n} reachable`);
    say(s, 'back');
    say(s, `talk:${n - 1}`);
    assert.equal(s.node, `helper:${n - 1}`);
  }
});

test('each helper: what they want (and think of your asks), then the least they would take, once they trust you', () => {
  const s = plain(talk(3, { level: 3 }));
  const h = s.crew.find((c) => c.kind !== 'fair');
  say(s, `talk:${h.id}`);
  const ids = () => H.menu(s).map((m) => m.id);
  assert.deepEqual(ids(), [`want:${h.id}`, `story:${h.id}`, 'back']);
  say(s, `want:${h.id}`);
  assert.ok(s.notes[h.id].want && s.notes[h.id].asks);
  assert.deepEqual(ids(), [`price:${h.id}`, `story:${h.id}`, 'back']);
  s.trust = 40;
  const shy = say(s, `price:${h.id}`);
  assert.ok(shy.some((e) => e.type === 'hint'));
  assert.equal(s.notes[h.id].price, null);
  s.trust = 80;
  say(s, `price:${h.id}`);
  assert.ok(s.notes[h.id].price);
});

test('the least they would take is true: offered on its own, it reaches their bottom line', () => {
  for (let seed = 30; seed < 40; seed++) {
    const s = plain(talk(seed, { level: 3 }));
    s.trust = 90;
    for (const h of s.crew.filter((c) => c.kind !== 'fair')) {
      say(s, `talk:${h.id}`); say(s, `want:${h.id}`); say(s, `price:${h.id}`); say(s, 'back');
      const note = s.notes[h.id].price;
      const m = note.match(/a raise of (\d+)/);
      if (m && note.indexOf('a raise') === note.indexOf(': ') + 2) assert.ok(H.satisfaction(s, h, { ...H.emptyOffer(), raise: Number(m[1]) }) >= 0, note);
    }
  }
});

test('quirks: a chatterbox tells all (but costs candle), a grudge goes away with a sorry', () => {
  const s = plain(talk(5, { level: 3 }));
  const [a, b] = s.crew.filter((c) => c.kind !== 'fair');
  a.quirk = 'chatterbox';
  s.trust = 30;
  say(s, `talk:${a.id}`); say(s, `want:${a.id}`);
  const p0 = s.patience;
  say(s, `price:${a.id}`);
  assert.ok(s.notes[a.id].price, 'tells you anyway');
  assert.ok(p0 - s.patience > 4, 'and talks a lot');
  say(s, 'back');
  b.quirk = 'grudge'; b.grudge = 0.9;
  const sore = H.satisfaction(s, b, H.emptyOffer());
  say(s, `talk:${b.id}`);
  assert.ok(!H.menu(s).some((m) => m.id.startsWith('sorry')), 'not until you know');
  say(s, `story:${b.id}`);
  assert.match(s.notes[b.id].quirk, /upset/);
  say(s, `sorry:${b.id}`);
  assert.ok(H.satisfaction(s, b, H.emptyOffer()) > sore + 0.8);
});

test('being kind and a good joke build trust; a bad joke groans, unless a clown is about', () => {
  let s = plain(talk(7, { level: 3 }));
  const t0 = s.trust;
  say(s, 'more'); say(s, 'nice');
  say(s, H.menu(s).find((m) => m.id.startsWith('kind:')).id);
  assert.ok(s.trust > t0);
  say(s, 'more'); say(s, 'nice'); say(s, 'jokes');
  assert.equal(H.menu(s).length, 4, 'three jokes and back');
  const p = s.patience;
  assert.ok(say(s, `joke:${s.hitJoke}`).some((e) => e.type === 'laugh'));
  assert.ok(s.patience > p, 'a good laugh buys time');
  say(s, 'more'); say(s, 'nice'); say(s, 'jokes');
  assert.ok(say(s, `joke:${s.jokes.find((j) => j !== s.hitJoke)}`).some((e) => e.type === 'groan'));
  s = plain(talk(7, { level: 3 }));
  s.crew[1].quirk = 'clown';
  say(s, 'more'); say(s, 'nice'); say(s, 'jokes');
  assert.ok(!say(s, `joke:${s.jokes.find((j) => j !== s.hitJoke)}`).some((e) => e.type === 'groan'));
});

test('a helper who dislikes something says so when you ask what they want', () => {
  const s = plain(talk(41, { level: 3 }));
  const h = s.crew.find((c) => c.kind === 'money' || c.kind === 'glory') ?? s.crew[0];
  h.dislike = 'breaks'; h.w = { ...h.w, breaks: -1 };
  say(s, `talk:${h.id}`);
  const ev = say(s, `want:${h.id}`);
  assert.ok(ev.some((e) => e.who === h.id && /breaks/i.test(e.text) && /boring/i.test(e.text)));
  assert.match(s.notes[h.id].want, /Hates breaks/);
});

test('the week matters: rainy breaks, a tight budget, a rival farm, a good year', () => {
  assert.equal(H.breakLossOf(talk(11, { level: 3, situation: 'rainy' })), H.BREAK_LOSS / 2);
  assert.ok(H.allOffers(talk(11, { level: 3, situation: 'tightBudget' })).every((o) => o.bonus <= 25));
  const rival = talk(11, { level: 3, situation: 'rival' });
  say(rival, 'more'); say(rival, 'tough');
  assert.ok(!H.menu(rival).some((m) => m.id === 'bluff'), 'no bluffing');
  say(rival, 'leave'); say(rival, 'leaveYes');
  assert.equal(rival.outcome.crew.filter((c) => !c.stays).length, 3, 'more of them quit');
  assert.ok(talk(11, { level: 3, situation: 'goodYear' }).trust > talk(11, { level: 3, situation: 'normal' }).trust);
  assert.ok(talk(11, { level: 3, situation: 'grumpy' }).trust < 40);
});

test('a surprise turns up once, partway through', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const rng = seeded(seed);
    const s = H.newTalk(rng, { level: 3 });
    H.takeEvents(s);
    H.choose(s, 'what', rng);
    for (let k = 0; k < 8 && s.phase === 'talk' && !s.surprise.done; k++) {
      const h = s.crew[k % s.crew.length];
      H.choose(s, `talk:${h.id}`, rng);
      H.choose(s, H.menu(s)[0].id, rng);
      H.choose(s, 'back', rng);
    }
    assert.ok(s.surprise.done, `seed ${seed}`);
    kinds.add(s.surprise.kind);
  }
  assert.ok(kinds.size >= 3, [...kinds].join());
});

test('no deal: they work slowly and about half quit', () => {
  const s = talk(12, { level: 3, situation: 'normal' });
  say(s, 'more'); say(s, 'tough'); say(s, 'leave'); say(s, 'leaveYes');
  assert.equal(s.outcome.kind, 'noDeal');
  assert.equal(s.outcome.crew.filter((c) => !c.stays).length, 2);
  assert.deepEqual(H.menu(s), []);
});

test('the threat: works if they trust you (they hold out for less), backfires if not; the proud want MORE', () => {
  const open = (trust) => {
    const s = plain(talk(14, { level: 3, situation: 'normal' }));
    s.trust = trust;
    say(s, 'more'); say(s, 'tough');
    return s;
  };
  let s = open(40);
  const aim = s.aim;
  say(s, 'bluff');
  assert.equal(s.aim, aim, 'called the bluff');
  assert.ok(s.trust < 40);
  s = open(70);
  s.crew[0].quirk = 'proud';
  const b0 = s.crew[0].bottom;
  say(s, 'bluff');
  assert.ok(s.aim < aim);
  assert.ok(s.crew[0].bottom > b0, 'proud: now they want more');
  say(s, 'more'); say(s, 'tough');
  assert.ok(!H.menu(s).some((m) => m.id === 'bluff'), 'only once');
});

test('the barn draws cleanly for 3, 4 and 5 helpers: demands, laughs, votes, deal and walk-out', async () => {
  const { createScene, crewX } = await import('../js/strikelab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  for (const [w, h, stage, n] of [[1280, 760, 520, 3], [390, 760, 420, 4], [1920, 1080, 760, 5]]) {
    const rng = seeded(21 + n);
    const s = H.newTalk(rng, { level: 3, crewSize: n });
    const scene = createScene();
    const ctx = fakeCtx();
    ctx.measureText = (text) => ({ width: String(text).length * 11 });
    let now = 0;
    const frames = (secs, ui) => { for (let k = 0; k < secs * 20; k++) { now += 50; scene.draw(ctx, s, w, h, stage, now, ui); } };
    const play = () => { for (const e of H.takeEvents(s)) { scene.onEvent(e, s, now); frames(0.3); } };
    play();
    H.choose(s, 'what', rng); play();
    H.choose(s, 'more', rng); H.choose(s, 'nice', rng); H.choose(s, 'jokes', rng); play(); H.choose(s, `joke:${s.hitJoke}`, rng); play();
    H.choose(s, 'offer', rng);
    frames(0.5, { moods: H.preview(s, { ...H.emptyOffer(), raise: 4, hats: true }) });
    H.propose(s, H.emptyOffer(), rng); play(); frames(3);
    H.choose(s, 'accept', rng); play(); frames(3);
    assert.equal(s.outcome.kind, 'deal');
    assert.ok(scene.particleCount > 0, 'confetti');
    assert.deepEqual(ctx.__bad, [], `${w}x${h}`);
    for (let i = 1; i < n; i++) assert.ok(crewX(i, n) - crewX(i - 1, n) > 100);
    const view = scene.layout(w, h, stage);
    assert.equal(scene.crewAt(view.ox + crewX(n - 1, n) * view.u, view.oy + 420 * view.u), n - 1);
    const s2 = H.newTalk(rng, { level: 3, crewSize: n }); const sc2 = createScene();
    H.takeEvents(s2);
    s2.patience = 1; H.choose(s2, 'what', rng);
    assert.equal(s2.outcome.kind, 'walkout');
    for (const e of H.takeEvents(s2)) sc2.onEvent(e, s2, now);
    for (let k = 0; k < 80; k++) { now += 50; sc2.draw(ctx, s2, w, h, stage, now, {}); }
    assert.deepEqual(ctx.__bad, []);
  }
});

test('speech bubbles stay readable on a phone: the words are never tiny', async () => {
  const { createScene, MIN_BUBBLE_FONT } = await import('../js/strikelab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  for (const [w, h, stage] of [[390, 760, 500], [844, 390, 190], [1280, 760, 500]]) {
    const s = H.newTalk(seeded(50), { level: 3, crewSize: 4 });
    const scene = createScene();
    const ctx = fakeCtx();
    ctx.measureText = (text) => ({ width: String(text).length * 9 });
    const sizes = [];
    let font = '';
    Object.defineProperty(ctx, 'font', { get: () => font, set: (v) => { font = v; } });
    let k = 1; const stack = [];
    for (const [name, fn] of [['save', () => stack.push(k)], ['restore', () => { k = stack.pop() ?? 1; }], ['scale', (x) => { k *= Math.abs(x); }],
      ['setTransform', (a) => { k = Math.abs(a); }], ['resetTransform', () => { k = 1; }]]) {
      const orig = ctx[name]?.bind(ctx);
      ctx[name] = (...args) => { fn(...args); return orig?.(...args); };
    }
    const fill = ctx.fillText?.bind(ctx);
    ctx.fillText = (text, ...rest) => { if (/tractor/i.test(String(text))) sizes.push(parseFloat(font.split(' ')[1]) * k); fill?.(text, ...rest); };
    scene.onEvent({ type: 'say', who: 'farmer', text: 'About that solid gold tractor...' }, s, 0);
    scene.draw(ctx, s, w, h, stage, 3000, {});
    assert.ok(sizes.length, `${w}x${h}: the words were drawn`);
    assert.ok(Math.min(...sizes) >= MIN_BUBBLE_FONT, `${w}x${h}: ${sizes}`);
    assert.deepEqual(ctx.__bad, []);
  }
});
