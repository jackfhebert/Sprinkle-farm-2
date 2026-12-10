import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/strikelab/talk.js';

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const say = (s, id, rng) => { T.choose(s, id, rng); return T.takeEvents(s); };
const kindOf = (s, kind) => s.crew.find((h) => h.kind === kind);

test('a new talk: four helpers, one of each kind, the money-lover speaks for them', () => {
  for (const seed of [1, 2, 3, 4]) {
    const s = T.newTalk(seeded(seed));
    assert.equal(s.crew.length, 4);
    assert.deepEqual(s.crew.map((h) => h.kind).sort(), ['fair', 'glory', 'money', 'rest']);
    assert.equal(s.crew[s.rep].kind, 'money');
    assert.equal(s.phase, 'talk');
    assert.equal(s.patience, T.PATIENCE);
  }
});

test('the dialog tree: asking opens new lines; each helper has their own branch', () => {
  const rng = seeded(2);
  const s = T.newTalk(rng);
  const ids = () => T.menu(s).map((m) => m.id);
  assert.ok(ids().includes('what') && !ids().includes('everyone'));
  const ev = say(s, 'what', rng);
  assert.ok(ev.some((e) => e.type === 'say' && e.who === s.rep && /raise/i.test(e.text)));
  assert.ok(ids().includes('everyone') && !ids().includes('what'), 'said lines go away, new ones appear');
  const rest = kindOf(s, 'rest');
  say(s, `talk:${rest.id}`, rng);
  assert.equal(s.node, `helper:${rest.id}`);
  assert.ok(ids().includes(`want:${rest.id}`) && ids().includes('back'));
  const w = say(s, `want:${rest.id}`, rng);
  assert.ok(w.some((e) => e.who === rest.id && /break/i.test(e.text)), 'the rest-lover wants breaks');
  assert.match(s.notes[rest.id].want, /Breaks/);
  say(s, 'back', rng);
  assert.equal(s.node, 'root');
});

test('they only tell you their price once they trust you', () => {
  const rng = seeded(3);
  const s = T.newTalk(rng);
  const glory = kindOf(s, 'glory');
  say(s, `talk:${glory.id}`, rng);
  say(s, `want:${glory.id}`, rng);
  const shy = say(s, `price:${glory.id}`, rng);
  assert.ok(shy.some((e) => e.type === 'hint'));
  assert.equal(s.notes[glory.id].price, null);
  assert.ok(T.menu(s).some((m) => m.id === `price:${glory.id}`), 'you can ask again later');
  s.trust = 80;
  say(s, `price:${glory.id}`, rng);
  assert.ok(s.notes[glory.id].price, 'now they say');
});

test('their price is true: what they name, they would say yes to', () => {
  for (const seed of [1, 5, 9]) {
    const rng = seeded(seed);
    const s = T.newTalk(rng);
    s.trust = 80;
    for (const h of s.crew.filter((c) => c.kind !== 'fair')) {
      say(s, `talk:${h.id}`, rng); say(s, `want:${h.id}`, rng); say(s, `price:${h.id}`, rng); say(s, 'back', rng);
      const note = s.notes[h.id].price;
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

test('being kind and a good joke build trust; the candle burns with every line', () => {
  const rng = seeded(4);
  const s = T.newTalk(rng);
  const t0 = s.trust;
  say(s, 'kind', rng);
  assert.ok(s.trust > t0);
  assert.ok(s.patience < T.PATIENCE);
  say(s, 'jokes', rng);
  const p = s.patience;
  const ev = say(s, `joke:${s.hitJoke}`, rng);
  assert.ok(ev.some((e) => e.type === 'laugh'));
  assert.ok(s.patience > p, 'a good laugh buys time');
  say(s, 'jokes', rng);
  const bad = [0, 1, 2].find((i) => i !== s.hitJoke);
  assert.ok(say(s, `joke:${bad}`, rng).some((e) => e.type === 'groan'));
});

test('trust makes every deal easier', () => {
  const s = T.newTalk(seeded(5));
  const o = { raise: 4, breaks: 1, hats: true, foreman: null, bonus: 0 };
  const low = s.crew.map((h) => T.satisfaction({ ...s, trust: 20 }, h, o));
  const high = s.crew.map((h) => T.satisfaction({ ...s, trust: 90 }, h, o));
  low.forEach((v, i) => assert.ok(high[i] > v));
  assert.ok(T.bestEarnings(s, 90) > T.bestEarnings(s, 20));
});

test('the loud public demand is not what everyone wants (it fails the vote)', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const s = T.newTalk(seeded(seed));
    assert.equal(T.passes(s, T.PUBLIC_DEMAND), false);
  }
});

test('a deal needs 3 of 4 votes; a no gets a counteroffer you can take later', () => {
  const rng = seeded(6);
  const s = T.newTalk(rng);
  say(s, 'deal', rng);
  assert.equal(s.phase, 'offer');
  T.propose(s, T.emptyOffer());
  const ev = T.takeEvents(s);
  const v = ev.find((e) => e.type === 'votes');
  assert.ok(v.votes.filter(Boolean).length < 3);
  assert.equal(s.phase, 'talk');
  assert.ok(s.counter);
  assert.ok(T.passes(s, s.counter), 'their own offer passes');
  assert.ok(T.menu(s).some((m) => m.id === 'counter'));
  say(s, 'counter', rng);
  assert.equal(s.phase, 'done');
  assert.equal(s.outcome.kind, 'deal');
});

test('fair helpers vote with the crew', () => {
  const s = T.newTalk(seeded(7));
  const fair = kindOf(s, 'fair');
  const others = s.crew.filter((h) => h !== fair);
  // An offer that pleases everyone but the fair one personally.
  const best = T.allOffers(s).find((o) => others.every((h) => T.satisfaction(s, h, o) >= 0) && T.satisfaction(s, fair, o) < 0);
  if (best) assert.equal(T.votes(s, best)[fair.id], true);
});

test('generous deals make them work harder; a great deal beats the farm before the strike', () => {
  let s = T.newTalk(seeded(8));
  s.trust = 90;
  let bo = null, be = -Infinity;
  for (const o of T.allOffers(s)) if (T.passes(s, o) && T.earnings(s, o) > be) { be = T.earnings(s, o); bo = o; }
  assert.ok(be > T.INCOME, `best ${be}`);
  s.phase = 'offer';
  T.propose(s, bo);
  assert.equal(s.outcome.kind, 'deal');
  assert.ok(s.outcome.crew.some((c) => c.mood === 'delighted' || c.mood === 'happy'));
  assert.ok(s.outcome.crew.every((c) => c.speed >= 1));
  assert.equal(s.outcome.stars, 5);
  // A stingy deal that only just passes: someone grumbles and works slower.
  s = T.newTalk(seeded(8));
  const stingy = T.allOffers(s).filter((o) => T.passes(s, o)).sort((a, b) => T.offerCost(s, a) - T.offerCost(s, b))[0];
  assert.ok(T.preview(s, stingy).some((m) => m === 'grumbly' || m === 'angry' || m === 'okay'));
});

test('no deal: they work slowly and two quit. Candle out: everyone walks off', () => {
  let rng = seeded(9);
  let s = T.newTalk(rng);
  say(s, 'leave', rng);
  say(s, 'leaveYes', rng);
  assert.equal(s.outcome.kind, 'noDeal');
  assert.equal(s.outcome.crew.filter((c) => !c.stays).length, 2);
  assert.ok(s.outcome.earnings < T.INCOME * 0.5);

  rng = seeded(10);
  s = T.newTalk(rng);
  s.patience = 3;
  const ev = say(s, 'kind', rng);
  assert.equal(s.outcome.kind, 'walkout');
  assert.ok(s.outcome.crew.every((c) => !c.stays));
  assert.equal(s.outcome.earnings, 0);
  assert.ok(ev.some((e) => e.type === 'done'));
  assert.deepEqual(T.menu(s), []);
});

test('the bluff: works if they trust you (they take less), backfires if not', () => {
  let rng = seeded(11);
  let s = T.newTalk(rng);
  const b0 = s.crew.map((h) => h.bottom);
  say(s, 'bluff', rng);
  assert.deepEqual(s.crew.map((h) => h.bottom), b0, 'called the bluff');
  assert.ok(s.trust < 40);
  rng = seeded(11);
  s = T.newTalk(rng);
  s.trust = 70;
  say(s, 'bluff', rng);
  s.crew.forEach((h, i) => assert.ok(h.bottom < b0[i]));
  assert.ok(s.trust < 70);
  assert.ok(!T.menu(s).some((m) => m.id === 'bluff'), 'only once');
});

test('a careful talk can explore everyone and still have candle left for a deal', () => {
  const rng = seeded(12);
  const s = T.newTalk(rng);
  for (const id of ['what', 'everyone', 'kind', 'jokes', `joke:${s.hitJoke}`]) say(s, id, rng);
  for (const h of s.crew) for (const id of [`talk:${h.id}`, `want:${h.id}`, `story:${h.id}`, `price:${h.id}`, 'back']) say(s, id, rng);
  assert.equal(s.phase, 'talk');
  assert.ok(s.patience >= 2 * 12, `patience ${s.patience}`);
  assert.ok(s.trust >= 80);
  assert.ok(s.notes.every((n) => n.want && n.story && n.price));
});

test('describe reads a deal out loud', () => {
  const s = T.newTalk(seeded(1));
  assert.equal(T.describe(s, T.emptyOffer()), 'How about... nothing at all?');
  assert.equal(T.describe(s, { raise: 4, breaks: 2, hats: true, foreman: 1, bonus: 50 }),
    `How about a raise of 4, long breaks, fancy hats, ${s.crew[1].name} as Foreman and a bonus of 50 each?`);
});

test('the barn draws cleanly in every moment: talk, chant, laugh, votes, deal and walk-out', async () => {
  const { createScene } = await import('../js/strikelab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  for (const [w, h, stage] of [[1280, 760, 520], [390, 760, 420], [1920, 1080, 760]]) {
    const rng = seeded(21);
    const s = T.newTalk(rng);
    const scene = createScene();
    const ctx = fakeCtx();
    ctx.measureText = (text) => ({ width: String(text).length * 11 });
    let now = 0;
    const frames = (secs, ui) => { for (let k = 0; k < secs * 20; k++) { now += 50; scene.draw(ctx, s, w, h, stage, now, ui); } };
    const play = () => { for (const e of T.takeEvents(s)) { scene.onEvent(e, s, now); frames(0.3); } };
    frames(0.5);
    T.choose(s, 'what', rng); play();
    T.choose(s, 'everyone', rng); play();
    T.choose(s, 'jokes', rng); play(); T.choose(s, `joke:${s.hitJoke}`, rng); play();
    T.choose(s, 'deal', rng); play();
    frames(0.5, { moods: T.preview(s, { raise: 4, breaks: 1, hats: true, foreman: 0, bonus: 0 }) });
    T.propose(s, T.emptyOffer()); play(); frames(3);
    s.patience = 20; frames(0.5);
    s.trust = 95; s.phase = 'offer';
    T.propose(s, { raise: 10, breaks: 2, hats: true, foreman: s.crew.find((c) => c.kind === 'glory').id, bonus: 100 }); play(); frames(3);
    assert.equal(s.outcome.kind, 'deal');
    assert.ok(scene.particleCount > 0, 'confetti');
    assert.deepEqual(ctx.__bad, [], `${w}x${h}`);
    // Walk-out.
    const s2 = T.newTalk(rng); const sc2 = createScene();
    s2.patience = 1; T.choose(s2, 'kind', rng);
    for (const e of T.takeEvents(s2)) sc2.onEvent(e, s2, now);
    for (let k = 0; k < 80; k++) { now += 50; sc2.draw(ctx, s2, w, h, stage, now, {}); }
    assert.deepEqual(ctx.__bad, []);
  }
});
