import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/strikelab/talk.js';

/** A small seeded random (mulberry32): different seeds give unrelated games. */
const seeded = (a = 1) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const say = (s, id, rng) => { T.choose(s, id, rng); return T.takeEvents(s); };
/** A fresh talk with its opening hint taken, and no surprise unless asked for. */
function talk(seed, opts = {}, { surprise = false } = {}) {
  const s = T.newTalk(seeded(seed), opts);
  T.takeEvents(s);
  if (!surprise) s.surprise.done = true;
  return s;
}
const plain = (s) => { for (const h of s.crew) { h.quirk = null; h.grudge = 0; } return s; };

test('every game is a new crew: 3 to 5 helpers by level, different names, anyone can be the spokes-helper', () => {
  const reps = new Set(), names = new Set(), sizes = new Set(), sits = new Set();
  for (let seed = 1; seed <= 120; seed++) {
    const level = 1 + (seed % 5);
    const s = T.newTalk(seeded(seed), { level });
    const [lo, hi] = T.LEVELS[level - 1].crew;
    assert.ok(s.crew.length >= lo && s.crew.length <= hi, `level ${level}: ${s.crew.length}`);
    assert.equal(new Set(s.crew.map((h) => h.name)).size, s.crew.length);
    assert.equal(new Set(s.crew.map((h) => h.look)).size, s.crew.length);
    assert.ok(new Set(s.crew.map((h) => h.kind)).size >= Math.min(3, s.crew.length - 1), 'a mix of kinds');
    assert.equal(s.patience, T.LEVELS[level - 1].patience - (s.situation === 'festival' ? 15 : 0));
    const ev = T.takeEvents(s);
    assert.equal(ev[0].type, 'hint', 'the week is announced');
    assert.equal(ev[0].situation, s.situation);
    reps.add(s.crew[s.rep].kind); sizes.add(s.crew.length); sits.add(s.situation);
    s.crew.forEach((h) => names.add(h.name));
  }
  assert.deepEqual([...reps].sort(), ['fair', 'glory', 'money', 'rest']);
  assert.deepEqual([...sizes].sort(), [3, 4, 5]);
  assert.ok(names.size >= 12);
  assert.equal(sits.size, Object.keys(T.SITUATIONS).length);
});

test('the farm can ask for a crew size and level; easy levels get no hard weeks', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = T.newTalk(seeded(seed), { level: 5, crewSize: 4 });
    assert.equal(s.crew.length, 4);
    assert.equal(s.level, 5);
    const easy = T.newTalk(seeded(seed), { level: 1 });
    assert.ok(!T.SITUATIONS[easy.situation].hard, easy.situation);
  }
  assert.equal(T.newTalk(seeded(1), { level: 99 }).level, 5);
  assert.equal(T.newTalk(seeded(1), { level: 'x' }).level, 1);
});

test('the menu never shows more than 4 lines, whatever you say', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const rng = seeded(seed);
    const s = T.newTalk(rng, { level: 1 + (seed % 5) });
    T.takeEvents(s);
    for (let step = 0; step < 120 && s.phase !== 'done'; step++) {
      if (s.phase === 'offer') { if (rng() < 0.3) T.propose(s, T.emptyOffer()); else T.cancelOffer(s); T.takeEvents(s); continue; }
      const m = T.menu(s);
      assert.ok(m.length >= 1 && m.length <= T.MENU_MAX, `${m.length} lines at ${s.node}`);
      assert.equal(new Set(m.map((l) => l.id)).size, m.length);
      const line = m[Math.floor(rng() * m.length)];
      T.choose(s, line.id, rng);
      for (const e of T.takeEvents(s)) {
        if (e.type === 'say') assert.ok(e.who === 'farmer' || s.crew[e.who], 'a real speaker');
        if (e.text) assert.doesNotMatch(e.text, /undefined|NaN/);
      }
    }
  }
});

test('lines change as you talk: the first line moves on, then "Get tough" appears', () => {
  const rng = seeded(2);
  const s = talk(2, { level: 3 });
  const ids = () => T.menu(s).map((m) => m.id);
  assert.deepEqual(ids(), ['what', 'people', 'nice', 'deal']);
  const ev = say(s, 'what', rng);
  assert.ok(ev.some((e) => e.type === 'say' && e.who === s.rep));
  assert.ok(ev.some((e) => e.type === 'chant'));
  assert.deepEqual(ids(), ['everyone', 'people', 'nice', 'deal']);
  say(s, 'everyone', rng);
  assert.deepEqual(ids(), ['people', 'nice', 'tough', 'deal']);
  say(s, 'tough', rng);
  assert.ok(ids().includes('leave') && ids().includes('back'));
  say(s, 'back', rng);
  assert.equal(s.node, 'root');
});

test('the people list pages through a big crew, and you can reach everyone', () => {
  for (const n of [3, 4, 5]) {
    const rng = seeded(n);
    const s = talk(n, { level: 3, crewSize: n });
    say(s, 'people', rng);
    const seen = new Set();
    for (let k = 0; k < 4; k++) {
      const m = T.menu(s);
      assert.ok(m.length <= 4);
      m.filter((l) => l.id.startsWith('talk:')).forEach((l) => seen.add(l.id));
      if (!m.some((l) => l.id === 'more')) break;
      say(s, 'more', rng);
    }
    assert.equal(seen.size, n, `all ${n} reachable`);
    // Tapping a helper in the barn works from anywhere in the talk.
    say(s, 'back', rng);
    say(s, `talk:${n - 1}`, rng);
    assert.equal(s.node, `helper:${n - 1}`);
  }
});

test('each helper has their own branch: want, then price; their want goes in the notebook', () => {
  const rng = seeded(3);
  const s = plain(talk(3, { level: 3 }));
  const h = s.crew.find((c) => c.kind === 'rest') ?? s.crew[0];
  say(s, `talk:${h.id}`, rng);
  const ids = () => T.menu(s).map((m) => m.id);
  assert.deepEqual(ids(), [`want:${h.id}`, `story:${h.id}`, 'back']);
  say(s, `want:${h.id}`, rng);
  assert.ok(s.notes[h.id].want);
  assert.deepEqual(ids(), [`price:${h.id}`, `story:${h.id}`, 'back']);
});

test('they only tell you their price once they trust you', () => {
  const rng = seeded(4);
  const s = plain(talk(4, { level: 3 }));
  const h = s.crew.find((c) => c.kind !== 'fair');
  s.trust = 40;
  say(s, `talk:${h.id}`, rng);
  say(s, `want:${h.id}`, rng);
  const shy = say(s, `price:${h.id}`, rng);
  assert.ok(shy.some((e) => e.type === 'hint'));
  assert.equal(s.notes[h.id].price, null);
  assert.ok(T.menu(s).some((m) => m.id === `price:${h.id}`), 'you can ask again later');
  s.trust = 80;
  say(s, `price:${h.id}`, rng);
  assert.ok(s.notes[h.id].price, 'now they say');
});

test('quirks: a chatterbox tells all (but costs candle), a suspicious one needs lots of trust', () => {
  const rng = seeded(5);
  const s = plain(talk(5, { level: 3 }));
  const [a, b] = s.crew.filter((c) => c.kind !== 'fair');
  a.quirk = 'chatterbox'; b.quirk = 'suspicious';
  s.trust = 30;
  say(s, `talk:${a.id}`, rng); say(s, `want:${a.id}`, rng);
  const p0 = s.patience;
  say(s, `price:${a.id}`, rng);
  assert.ok(s.notes[a.id].price, 'tells you anyway');
  assert.ok(p0 - s.patience > 5, 'and talks a lot');
  say(s, 'back', rng);
  s.trust = 65;
  say(s, `talk:${b.id}`, rng); say(s, `want:${b.id}`, rng); say(s, `price:${b.id}`, rng);
  assert.equal(s.notes[b.id].price, null);
  s.trust = 80;
  say(s, `price:${b.id}`, rng);
  assert.ok(s.notes[b.id].price);
});

test('quirks show up when they talk about themselves; a grudge goes away with a sorry', () => {
  const rng = seeded(6);
  const s = plain(talk(6, { level: 3 }));
  const h = s.crew[0];
  h.quirk = 'grudge'; h.grudge = 0.9;
  const o = { raise: 4, breaks: 1, hats: true, foreman: null, bonus: 0 };
  const sore = T.satisfaction(s, h, o);
  say(s, `talk:${h.id}`, rng);
  assert.ok(!T.menu(s).some((m) => m.id.startsWith('sorry')), 'not until you know');
  say(s, `story:${h.id}`, rng);
  assert.match(s.notes[h.id].quirk, /upset/);
  assert.ok(T.menu(s).some((m) => m.id === `sorry:${h.id}`));
  say(s, `sorry:${h.id}`, rng);
  assert.ok(T.satisfaction(s, h, o) > sore + 0.8);
  assert.ok(!T.menu(s).some((m) => m.id.startsWith('sorry')), 'only once');
});

test('their price is true: what they name, they would say yes to', () => {
  for (const seed of [1, 5, 9, 13]) {
    const rng = seeded(seed);
    const s = talk(seed, { level: 3 });
    s.trust = 80;
    for (const h of s.crew.filter((c) => c.kind !== 'fair')) {
      h.quirk = null;
      say(s, `talk:${h.id}`, rng); say(s, `want:${h.id}`, rng); say(s, `price:${h.id}`, rng); say(s, 'back', rng);
      const note = s.notes[h.id].price;
      if (note === 'Needs a mix of things') continue;
      const first = note.split(' or ')[0];
      const o = T.emptyOffer();
      const r = first.match(/raise of (\d+)/); if (r) o.raise = Number(r[1]);
      const b = first.match(/bonus of (\d+)/); if (b) o.bonus = Number(b[1]);
      if (first === 'a short break') o.breaks = 1;
      if (first === 'a long break') o.breaks = 2;
      if (first === 'fancy hats') o.hats = true;
      if (first === 'being Foreman') o.foreman = h.id;
      assert.ok(T.satisfaction(s, h, o) >= 0, `${h.kind} named "${first}"`);
    }
  }
});

test('being kind and a good joke build trust; a bad joke groans, unless a clown is about', () => {
  const rng = seeded(7);
  let s = plain(talk(7, { level: 3 }));
  const t0 = s.trust;
  say(s, 'nice', rng);
  const kind = T.menu(s).find((m) => m.id.startsWith('kind:'));
  say(s, kind.id, rng);
  assert.ok(s.trust > t0);
  assert.ok(s.patience < s.maxPatience);
  say(s, 'nice', rng); say(s, 'jokes', rng);
  assert.equal(T.menu(s).length, 4, 'three jokes and back');
  const p = s.patience;
  assert.ok(say(s, `joke:${s.hitJoke}`, rng).some((e) => e.type === 'laugh'));
  assert.ok(s.patience > p, 'a good laugh buys time');
  say(s, 'nice', rng); say(s, 'jokes', rng);
  const bad = s.jokes.find((j) => j !== s.hitJoke);
  assert.ok(say(s, `joke:${bad}`, rng).some((e) => e.type === 'groan'));
  // With a clown in the crew, even a bad joke gets a laugh.
  s = plain(talk(7, { level: 3 }));
  s.crew[1].quirk = 'clown';
  say(s, 'nice', rng); say(s, 'jokes', rng);
  const t1 = s.trust, p1 = s.patience;
  const ev = say(s, `joke:${s.jokes.find((j) => j !== s.hitJoke)}`, rng);
  assert.ok(!ev.some((e) => e.type === 'groan'));
  assert.ok(s.trust > t1 && s.patience === p1);
});

test('trust makes every deal easier', () => {
  const s = talk(8, { level: 3 });
  const o = { raise: 4, breaks: 1, hats: true, foreman: null, bonus: 0 };
  const low = s.crew.map((h) => T.satisfaction({ ...s, trust: 20 }, h, o));
  const high = s.crew.map((h) => T.satisfaction({ ...s, trust: 90 }, h, o));
  low.forEach((v, i) => assert.ok(high[i] > v));
  assert.ok(T.bestEarnings(s, 90) > T.bestEarnings(s, 20));
});

test('most of the crew must vote yes: 2 of 3, 3 of 4, 3 of 5', () => {
  for (const [n, need] of [[3, 2], [4, 3], [5, 3]]) {
    const s = talk(n * 11, { level: 3, crewSize: n });
    assert.equal(T.needed(s), need);
    for (const o of T.allOffers(s).slice(0, 200)) {
      assert.equal(T.passes(s, o), T.votes(s, o).filter(Boolean).length >= need);
    }
  }
});

test('the loud public demand is what the spokes-helper wants', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = talk(seed, { level: 3 });
    const rep = { ...s.crew[s.rep], w: T.KINDS[s.crew[s.rep].kind] };
    assert.ok(T.value(rep, T.publicDemand(s)) > 2, rep.kind);
  }
});

test('a no gets their counteroffer, which you can use and they will take', () => {
  const rng = seeded(9);
  const s = talk(9, { level: 3 });
  say(s, 'deal', rng);
  assert.equal(s.phase, 'offer');
  T.propose(s, T.emptyOffer());
  const v = T.takeEvents(s).find((e) => e.type === 'votes');
  assert.ok(v.votes.filter(Boolean).length < T.needed(s));
  assert.equal(s.phase, 'talk');
  assert.ok(s.counter);
  assert.ok(T.passes(s, s.counter));
  assert.match(T.menu(s).find((m) => m.id === 'deal').text, /offer/);
  say(s, 'deal', rng);
  T.propose(s, { ...s.counter });
  assert.equal(s.outcome.kind, 'deal');
});

test('fair helpers vote with the crew', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = talk(seed, { level: 3 });
    const fair = s.crew.find((h) => h.kind === 'fair');
    if (!fair) continue;
    const others = s.crew.filter((h) => h !== fair);
    const o = T.allOffers(s).find((x) => others.every((h) => T.satisfaction(s, h, x) >= 0) && T.satisfaction(s, fair, x) < 0);
    if (o) assert.equal(T.votes(s, o)[fair.id], true);
  }
});

test('generous deals make them work harder; a great deal beats the farm before the strike', () => {
  let s = talk(10, { level: 3, situation: 'normal' });
  s.trust = 90;
  let bo = null, be = -Infinity;
  for (const o of T.allOffers(s)) if (T.passes(s, o) && T.earnings(s, o) > be) { be = T.earnings(s, o); bo = o; }
  assert.ok(be > T.INCOME, `best ${be}`);
  s.phase = 'offer';
  T.propose(s, bo);
  assert.equal(s.outcome.kind, 'deal');
  assert.ok(s.outcome.crew.some((c) => c.mood === 'delighted' || c.mood === 'happy'));
  assert.equal(s.outcome.stars, 5);
  s = talk(10, { level: 3 });
  const stingy = T.allOffers(s).filter((o) => T.passes(s, o)).sort((a, b) => T.offerCost(s, a) - T.offerCost(s, b))[0];
  assert.ok(T.preview(s, stingy).some((m) => m === 'grumbly' || m === 'angry' || m === 'okay'));
});

test('no single deal works every time: you have to read each crew', () => {
  // For each fixed deal (no Foreman), how often is it a 4-star deal or better?
  const N = 120, good = new Map();
  for (let seed = 1; seed <= N; seed++) {
    const s = talk(1000 + seed, { level: 3 + (seed % 3) });
    s.trust = 70;
    const best = T.bestEarnings(s, T.STAR_TRUST);
    for (const o of T.allOffers(s)) {
      if (o.foreman != null || !T.passes(s, o) || T.earnings(s, o) < 0.9 * best) continue;
      const k = JSON.stringify(o);
      good.set(k, (good.get(k) ?? 0) + 1);
    }
  }
  const top = Math.max(...good.values()) / N;
  assert.ok(top <= 0.4, `one deal is a 4-star deal in ${Math.round(top * 100)}% of games`);
});

test('the week matters: rainy breaks, a tight budget, a rival farm, a good year', () => {
  const rng = seeded(11);
  const rainy = talk(11, { level: 3, situation: 'rainy' });
  assert.equal(T.breakLossOf(rainy), T.BREAK_LOSS / 2);
  const tight = talk(11, { level: 3, situation: 'tightBudget' });
  assert.ok(T.allOffers(tight).every((o) => o.bonus <= 25));
  const rival = talk(11, { level: 3, situation: 'rival' });
  say(rival, 'what', rng); say(rival, 'everyone', rng); say(rival, 'tough', rng);
  assert.ok(!T.menu(rival).some((m) => m.id === 'bluff'), 'no bluffing');
  say(rival, 'leave', rng); say(rival, 'leaveYes', rng);
  assert.equal(rival.outcome.crew.filter((c) => !c.stays).length, 3, 'more of them quit');
  assert.ok(talk(11, { level: 3, situation: 'goodYear' }).trust > talk(11, { level: 3, situation: 'normal' }).trust);
  assert.ok(talk(11, { level: 3, situation: 'grumpy' }).trust < 40);
  rainy.phase = 'offer';
  T.propose(rainy, T.counterOffer(rainy));
  assert.equal(rainy.outcome.breakLoss, T.BREAK_LOSS / 2, 'the farm hears about the rain');
});

test('a surprise turns up once, partway through', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const rng = seeded(seed);
    const s = talk(seed, { level: 3 }, { surprise: true });
    const rep0 = s.rep;
    for (const id of ['what', 'everyone']) say(s, id, rng);
    for (let k = 0; k < 8 && s.phase === 'talk' && !s.surprise.done; k++) {
      const h = s.crew[k % s.crew.length];
      say(s, `talk:${h.id}`, rng);
      say(s, T.menu(s)[0].id, rng);
      say(s, 'back', rng);
    }
    assert.ok(s.surprise.done, `seed ${seed}: at ${s.surprise.at}, lines ${s.lines}`);
    kinds.add(s.surprise.kind);
    if (s.surprise.kind === 'newRep') {
      assert.notEqual(s.rep, rep0);
      assert.equal(T.menu(s)[0].id, 'what', 'ask the new one what they want');
    }
  }
  assert.ok(kinds.size >= 4, [...kinds].join());
});

test('no deal: they work slowly and about half quit. Candle out: everyone walks off', () => {
  let rng = seeded(12);
  let s = talk(12, { level: 3, situation: 'normal' });
  say(s, 'what', rng); say(s, 'everyone', rng); say(s, 'tough', rng); say(s, 'leave', rng); say(s, 'leaveYes', rng);
  assert.equal(s.outcome.kind, 'noDeal');
  assert.equal(s.outcome.crew.filter((c) => !c.stays).length, 2);
  assert.ok(s.outcome.earnings < T.INCOME * 0.5);

  rng = seeded(13);
  s = talk(13, { level: 3 });
  s.patience = 3;
  const ev = say(s, 'what', rng);
  assert.equal(s.outcome.kind, 'walkout');
  assert.ok(s.outcome.crew.every((c) => !c.stays));
  assert.equal(s.outcome.earnings, 0);
  assert.ok(ev.some((e) => e.type === 'done'));
  assert.deepEqual(T.menu(s), []);
});

test('the bluff: works if they trust you (they take less), backfires if not; the proud want MORE', () => {
  const open = (seed, trust) => {
    const rng = seeded(seed);
    const s = plain(talk(seed, { level: 3, situation: 'normal' }));
    say(s, 'what', rng); say(s, 'everyone', rng);
    s.trust = trust;
    say(s, 'tough', rng);
    return [s, rng];
  };
  let [s, rng] = open(14, 40);
  const b0 = s.crew.map((h) => h.bottom);
  say(s, 'bluff', rng);
  assert.deepEqual(s.crew.map((h) => h.bottom), b0, 'called the bluff');
  assert.ok(s.trust < 40);
  [s, rng] = open(14, 70);
  s.crew[0].quirk = 'proud';
  say(s, 'bluff', rng);
  assert.ok(s.crew[0].bottom > b0[0], 'proud: now they want more');
  s.crew.slice(1).forEach((h, i) => assert.ok(h.bottom < b0[i + 1]));
  say(s, 'tough', rng);
  assert.ok(!T.menu(s).some((m) => m.id === 'bluff'), 'only once');
});

test('a careful talk can explore everyone and still have candle left for a deal (not on the toughest level)', () => {
  for (const [level, n] of [[1, 3], [2, 4], [3, 4]]) {
    const rng = seeded(15 + level);
    const s = plain(talk(15 + level, { level, crewSize: n, situation: 'normal' }));
    say(s, 'what', rng); say(s, 'everyone', rng); say(s, 'nice', rng);
    say(s, T.menu(s)[0].id, rng);
    for (const h of s.crew) for (const id of [`talk:${h.id}`, `want:${h.id}`, `story:${h.id}`, `price:${h.id}`, 'back']) say(s, id, rng);
    assert.equal(s.phase, 'talk');
    assert.ok(s.patience >= 12, `level ${level}: patience ${s.patience}`);
    assert.ok(s.notes.every((nn) => nn.want && nn.story && nn.price), `level ${level}: trust ${s.trust}`);
  }
  // The toughest crew: there isn't time to ask everyone everything. Pick your questions!
  const rng = seeded(40);
  const s = plain(talk(40, { level: 5, crewSize: 5, situation: 'normal' }));
  say(s, 'what', rng); say(s, 'everyone', rng);
  for (const h of s.crew) for (const id of [`talk:${h.id}`, `want:${h.id}`, `story:${h.id}`, `price:${h.id}`, 'back']) say(s, id, rng);
  assert.ok(s.patience < 12 || s.phase === 'done');
});

test('describe reads a deal out loud', () => {
  const s = talk(1, { level: 3 });
  assert.equal(T.describe(s, T.emptyOffer()), 'How about... nothing at all?');
  assert.equal(T.describe(s, { raise: 4, breaks: 2, hats: true, foreman: 1, bonus: 50 }),
    `How about a raise of 4, long breaks, fancy hats, ${s.crew[1].name} as Foreman and a bonus of 50 each?`);
});

test('the barn draws cleanly for 3, 4 and 5 helpers: talk, chant, laugh, votes, deal and walk-out', async () => {
  const { createScene, crewX } = await import('../js/strikelab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  for (const [w, h, stage, n] of [[1280, 760, 520, 3], [390, 760, 420, 4], [1920, 1080, 760, 5]]) {
    const rng = seeded(21 + n);
    const s = T.newTalk(rng, { level: 3, crewSize: n });
    const scene = createScene();
    const ctx = fakeCtx();
    ctx.measureText = (text) => ({ width: String(text).length * 11 });
    let now = 0;
    const frames = (secs, ui) => { for (let k = 0; k < secs * 20; k++) { now += 50; scene.draw(ctx, s, w, h, stage, now, ui); } };
    const play = () => { for (const e of T.takeEvents(s)) { scene.onEvent(e, s, now); frames(0.3); } };
    play();
    T.choose(s, 'what', rng); play();
    T.choose(s, 'everyone', rng); play();
    T.choose(s, 'nice', rng); T.choose(s, 'jokes', rng); play(); T.choose(s, `joke:${s.hitJoke}`, rng); play();
    T.choose(s, 'deal', rng); play();
    frames(0.5, { moods: T.preview(s, { raise: 4, breaks: 1, hats: true, foreman: 0, bonus: 0 }) });
    T.propose(s, T.emptyOffer()); play(); frames(3);
    s.trust = 95; s.phase = 'offer';
    T.propose(s, { raise: 10, breaks: 2, hats: true, foreman: 0, bonus: T.bonusesOf(s).at(-1) }); play(); frames(3);
    assert.equal(s.outcome.kind, 'deal');
    assert.ok(scene.particleCount > 0, 'confetti');
    assert.deepEqual(ctx.__bad, [], `${w}x${h}`);
    // Everyone stands in their own spot, left to right.
    for (let i = 1; i < n; i++) assert.ok(crewX(i, n) - crewX(i - 1, n) > 100);
    // Tapping a helper finds them.
    const view = scene.layout(w, h, stage);
    assert.equal(scene.crewAt(view.ox + crewX(n - 1, n) * view.u, view.oy + 420 * view.u), n - 1);
    // Walk-out.
    const s2 = T.newTalk(rng, { level: 3, crewSize: n }); const sc2 = createScene();
    T.takeEvents(s2);
    s2.patience = 1; T.choose(s2, 'what', rng);
    for (const e of T.takeEvents(s2)) sc2.onEvent(e, s2, now);
    for (let k = 0; k < 80; k++) { now += 50; sc2.draw(ctx, s2, w, h, stage, now, {}); }
    assert.deepEqual(ctx.__bad, []);
  }
});

test('a helper who dislikes something says so when you ask what they want', () => {
  const rng = seeded(41);
  const s = plain(talk(41, { level: 3 }));
  const h = s.crew.find((c) => c.kind === 'money' || c.kind === 'glory') ?? s.crew[0];
  h.dislike = 'breaks'; h.w = { ...h.w, breaks: -1 };
  say(s, `talk:${h.id}`, rng);
  const ev = say(s, `want:${h.id}`, rng);
  assert.ok(ev.some((e) => e.who === h.id && /breaks/i.test(e.text) && /boring/i.test(e.text)));
  assert.match(s.notes[h.id].want, /Hates breaks/);
  assert.ok(T.satisfaction(s, h, { ...T.emptyOffer(), breaks: 2 }) < T.satisfaction(s, h, T.emptyOffer()));
});

test('speech bubbles stay readable on a phone: the words are never tiny', async () => {
  const { createScene, MIN_BUBBLE_FONT } = await import('../js/strikelab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  for (const [w, h, stage] of [[390, 760, 500], [844, 390, 190], [1280, 760, 500]]) {
    const s = T.newTalk(seeded(50), { level: 3, crewSize: 4 });
    const scene = createScene();
    const ctx = fakeCtx();
    ctx.measureText = (text) => ({ width: String(text).length * 9 });
    const sizes = [];
    let font = '';
    Object.defineProperty(ctx, 'font', { get: () => font, set: (v) => { font = v; } });
    // Track how much the drawing is scaled, so we know the real size on screen.
    let k = 1; const stack = [];
    for (const [name, fn] of [['save', () => stack.push(k)], ['restore', () => { k = stack.pop() ?? 1; }], ['scale', (x) => { k *= Math.abs(x); }],
      ['setTransform', (a) => { k = Math.abs(a); }], ['resetTransform', () => { k = 1; }]]) {
      const orig = ctx[name]?.bind(ctx);
      ctx[name] = (...args) => { fn(...args); return orig?.(...args); };
    }
    const fill = ctx.fillText?.bind(ctx);
    ctx.fillText = (text, ...rest) => { if (/everyone/i.test(String(text))) sizes.push(parseFloat(font.split(' ')[1]) * k); fill?.(text, ...rest); };
    scene.onEvent({ type: 'say', who: 'farmer', text: 'Is that really what EVERYONE wants?' }, s, 0);
    scene.draw(ctx, s, w, h, stage, 3000, {});
    assert.ok(sizes.length, `${w}x${h}: the words were drawn`);
    assert.ok(Math.min(...sizes) >= MIN_BUBBLE_FONT, `${w}x${h}: ${sizes}`);
    assert.deepEqual(ctx.__bad, []);
  }
});
