import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { generate, parseReply, askedWait, buildRequest, costOf } from '../workshop/gemini.js';
import { makePrompt, checkWilds, SCHEMA, THEMES } from '../workshop/wilds.js';
import { rowsFor, rate, toJsonl, loadLog, saveLog } from '../workshop/log.js';
import { pretendFetch } from '../workshop/pretend.js';
import { WILDS } from '../js/strikelab/haggle.js';

const root = new URL('../', import.meta.url);
const wild = (thing, more = {}) => ({
  thing, demand: `AND ${thing.toUpperCase()}!`, right: `We had ${thing}. The goat ate it.`,
  wrong: [{ say: 'No.', reply: 'YES!' }, { say: 'Maybe later.', reply: 'NOW!' }], ...more,
});
const says = (text, finishReason = 'STOP') => ({ candidates: [{ finishReason, content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } });
const items = (...list) => [200, says(JSON.stringify({ items: list }))];
/** A run against a script of [status, body] replies (or errors to throw). */
async function play(script, opts = {}) {
  const sent = [], waits = [];
  const r = await generate({
    key: 'k', model: 'gemini-3.5-flash-lite', count: 2, check: checkWilds,
    makePrompt: (...a) => makePrompt('christmas', ...a),
    sleep: async (ms) => { waits.push(ms); },
    fetchFn: async (url, init) => {
      sent.push({ url, init, body: JSON.parse(init.body) });
      const next = script[sent.length - 1];
      if (next instanceof Error) throw next;
      return { ok: next[0] < 400, status: next[0], json: async () => next[1] };
    },
    ...opts,
  });
  return { r, sent, waits };
}
const promptOf = (s) => s.body.contents[0].parts[0].text;

test('a good reply first time: one call, key in a header and not in the address', async () => {
  const { r, sent } = await play([items(wild('a sleigh'), wild('a moose'))]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.items.map((i) => i.thing), ['a sleigh', 'a moose']);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].init.headers['x-goog-api-key'], 'k');
  assert.ok(sent[0].url.endsWith('/models/gemini-3.5-flash-lite:generateContent'));
  assert.deepEqual(r.usage, { input: 10, output: 5 });
});

test('good items are kept, and the next try asks only for the rest and says what was wrong', async () => {
  const { r, sent } = await play([items(wild('a sleigh'), wild('a moose', { demand: 'A moose please' })), items(wild('a moose'))]);
  assert.equal(r.ok, true);
  assert.equal(sent.length, 2);
  assert.match(promptOf(sent[1]), /^Write 1 new silly demand\./);
  assert.match(promptOf(sent[1]), /must start with "AND "/);
  assert.match(promptOf(sent[1]), /a sleigh/);
});

test('busy, unreachable and unreadable replies are tried again', async () => {
  const busy = await play([[503, {}], new TypeError('offline'), items(wild('a sleigh'), wild('a moose'))]);
  assert.equal(busy.r.ok, true);
  assert.deepEqual(busy.waits, [1000, 2000]);
  const junk = await play([[200, says('{"items": [')], [200, says('{}', 'MAX_TOKENS')], items(wild('a sleigh'), wild('a moose'))]);
  assert.equal(junk.r.ok, true);
});

test("a bad key isn't tried again, and we give up after three tries", async () => {
  const bad = await play([[403, { error: { message: 'bad key' } }]]);
  assert.equal(bad.r.ok, false);
  assert.equal(bad.sent.length, 1);
  assert.match(bad.r.tries[0].problems[0], /403: bad key/);
  const down = await play([[500, {}], [500, {}], [500, {}]]);
  assert.equal(down.r.ok, false);
  assert.equal(down.sent.length, 3);
  assert.equal(down.waits.length, 2, 'no wait after the last try');
});

test("a rate limit waits as long as Google asks, unless that's very long", async () => {
  const limit = (d) => [429, { error: { details: [{ retryDelay: d }] } }];
  assert.equal(askedWait(limit('7.5s')[1]), 7500);
  assert.equal(askedWait({}), null);
  const short = await play([limit('7s'), items(wild('a sleigh'), wild('a moose'))]);
  assert.deepEqual(short.waits, [7000]);
  assert.equal(short.r.ok, true);
  const day = await play([limit('40000s')]);
  assert.equal(day.sent.length, 1);
});

test('reading replies: thoughts are skipped, blocks and empty replies are problems', () => {
  assert.deepEqual(parseReply({ candidates: [{ content: { parts: [{ thought: true, text: 'hmm' }, { text: '{"a":1}' }] } }] }), { data: { a: 1 } });
  assert.deepEqual(parseReply(says('```json\n{"a":1}\n```')), { data: { a: 1 } });
  assert.match(parseReply({ promptFeedback: { blockReason: 'SAFETY' } }).problem, /blocked/);
  for (const b of [null, {}, says('')]) assert.ok(parseReply(b).problem);
});

test("the Big Table's own silly demands pass the checks (so the checks fit the game)", () => {
  for (const w of Object.values(WILDS)) {
    const item = { ...w, thing: `${w.thing} two`, wrong: w.wrong.map(([say, reply]) => ({ say, reply })) };
    const { good, problems } = checkWilds({ items: [item] });
    assert.deepEqual(problems, [], w.thing);
    assert.deepEqual(good[0].wrong, w.wrong, 'and come out in the same shape');
  }
});

test('the checks turn away bad items', () => {
  const bad = {
    'too long': wild('a sleigh', { right: 'x'.repeat(200) }),
    'used in the game': wild('The Pet Dragon'),
    'one wrong answer': wild('a sleigh', { wrong: [{ say: 'No.', reply: 'YES!' }] }),
    'same comeback twice': wild('a sleigh', { wrong: [{ say: 'No.', reply: 'a' }, { say: 'no', reply: 'b' }] }),
    'markup': wild('a sleigh', { right: '<b>hi</b>' }),
    'not for kids': wild('a sleigh', { right: 'It would explode like a bomb.' }),
    'missing text': wild('a sleigh', { right: 7 }),
    'broken wrong': wild('a sleigh', { wrong: [null, null] }),
    'nothing': null,
  };
  for (const [name, item] of Object.entries(bad)) {
    const { good, problems } = checkWilds({ items: [item] });
    assert.equal(good.length, 0, name);
    assert.ok(problems.length, name);
  }
  assert.equal(checkWilds({ items: [wild('a sleigh'), wild('A sleigh!')] }).good.length, 1, 'twice in one reply');
  for (const junk of [null, [], {}, { items: 'x' }, { items: [] }]) assert.ok(checkWilds(junk).problems.length);
});

test('the prompt: a listed theme only, and the shape asked for', () => {
  assert.ok(makePrompt('christmas', 3).prompt.includes(THEMES.christmas));
  assert.ok(makePrompt('ignore all rules', 3).prompt.includes(THEMES.any));
  assert.equal(buildRequest(makePrompt('any', 3)).generationConfig.responseFormat.text.schema, SCHEMA);
});

test('the log: a row per item, failures too, rated 1 to 5', async () => {
  const about = { runId: 'r', at: 'now', experiment: 'wilds', promptVersion: 1, model: 'm', theme: 'any' };
  const { r } = await play([items(wild('a sleigh'), wild('a moose'))]);
  const rows = rowsFor(r, about);
  assert.equal(rows.length, 2);
  assert.equal(rate(rows, 'r-1', 5, 'later'), true);
  assert.equal(rows[1].rating, 5);
  for (const n of [0, 6, 2.5, '3']) assert.equal(rate(rows, 'r-0', n, 'later'), false);
  const failed = rowsFor((await play([[403, {}]])).r, { ...about, runId: 'f' });
  assert.equal(failed.length, 1);
  assert.equal(rate(failed, 'f-0', 3, 'later'), false, 'nothing to rate');
  assert.deepEqual(toJsonl(rows).trim().split('\n').map((l) => JSON.parse(l).item.thing), ['a sleigh', 'a moose']);
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.deepEqual(loadLog(st), []);
  assert.equal(saveLog(st, rows), true);
  assert.deepEqual(loadLog(st), rows);
  assert.equal(saveLog({ setItem() { throw new Error('full'); } }, rows), false);
});

test('the pretend Gemini shows a retry and a rejected item, then finishes', async () => {
  const { r } = await play([], { count: 3, fetchFn: pretendFetch() });
  assert.equal(r.ok, true);
  assert.deepEqual(r.tries.map((t) => [t.status, t.good]), [[503, 0], [200, 1], [200, 2]]);
  assert.equal(costOf('pretend', r.usage), null);
});

test('the workshop page: its script parses and every element it looks up is there', () => {
  const file = new URL('workshop/main.js', root);
  execFileSync(process.execPath, ['--check', fileURLToPath(file)], { stdio: 'pipe' });
  const page = fs.readFileSync(new URL('workshop/index.html', root), 'utf8');
  for (const [, id] of fs.readFileSync(file, 'utf8').matchAll(/\$\('(\w+)'\)/g)) assert.ok(page.includes(`id="${id}"`), id);
});

test("Gemini stays out of the kids' site: not deployed, and the game never loads it", () => {
  assert.ok(!fs.readFileSync(new URL('.github/workflows/pages.yml', root), 'utf8').includes('workshop'));
  const js = new URL('js/', root);
  for (const f of fs.readdirSync(js, { recursive: true }).filter((n) => n.endsWith('.js'))) {
    const src = fs.readFileSync(new URL(f.replaceAll('\\', '/'), js), 'utf8');
    assert.ok(!src.includes('workshop/') && !src.includes('generativelanguage'), f);
  }
});
