// The workshop page: press a button, see what came back, rate it.
import { MODELS, generate, costOf } from './gemini.js';
import { EXPERIMENT, PROMPT_VERSION, THEMES, makePrompt, checkWilds } from './wilds.js';
import { rowsFor, rate, toJsonl, loadLog, saveLog } from './log.js';
import { pretendFetch } from './pretend.js';

const COUNT = 3;
const KEY = 'sprinkle-workshop-key';
const $ = (id) => document.getElementById(id);
/** An element with text. Everything Gemini wrote goes in as text, never as HTML. */
function el(tag, text = '', cls = '') {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

const rows = loadLog(localStorage);
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

for (const m of MODELS) $('model').append(new Option(m.id, m.id));
for (const id of Object.keys(THEMES)) $('theme').append(new Option(id, id));
$('theme').value = 'christmas';
$('key').value = sessionStorage.getItem(KEY) ?? '';
$('key').addEventListener('change', () => sessionStorage.setItem(KEY, $('key').value.trim()));

function save() {
  if (!saveLog(localStorage, rows)) $('status').textContent = 'This browser would not save the log. Download it before you close the page.';
}

function showLog() {
  const made = rows.filter((r) => r.item);
  const rated = made.filter((r) => r.rating);
  const avg = rated.reduce((a, r) => a + r.rating, 0) / rated.length;
  $('summary').textContent = `${made.length} made, ${rated.length} rated${rated.length ? `, average ${avg.toFixed(1)} candies` : ''}.`;
  $('download').disabled = $('clear').disabled = !rows.length;
  $('items').replaceChildren(...made.slice().reverse().map(card));
}

function card(row) {
  const w = row.item;
  const li = el('li', '', 'card');
  li.append(el('b', w.demand), el('p', `✅ ${w.right}`));
  for (const [say, reply] of w.wrong) li.append(el('p', `❌ ${say} → “${reply}”`));
  const candies = el('div', '', 'candies');
  for (let n = 1; n <= 5; n++) {
    const b = el('button', '🍬', n <= (row.rating ?? 0) ? 'on' : '');
    b.type = 'button';
    b.setAttribute('aria-label', `${n} ${n === 1 ? 'candy' : 'candies'}`);
    b.setAttribute('aria-pressed', String(n === row.rating));
    b.addEventListener('click', () => {
      rate(rows, row.id, n, new Date().toISOString());
      showLog();
      save();
    });
    candies.append(b);
  }
  li.append(candies, el('small', `${row.theme}, ${row.model}, prompt v${row.promptVersion}`));
  return li;
}

function showTry(t) {
  const li = el('li', `Try ${t.n}: ${t.status ?? 'no answer'}, ${t.good} good`);
  for (const p of t.problems) li.append(el('div', p, 'problem'));
  if (t.raw) {
    const d = el('details');
    d.append(el('summary', 'What came back'), el('pre', JSON.stringify(t.raw, null, 2)));
    li.append(d);
  }
  $('tries').append(li);
}

async function run(pretend) {
  const key = $('key').value.trim();
  if (!pretend && !key) { $('status').textContent = 'Paste a Gemini API key first, or try the pretend one.'; return; }
  const model = pretend ? 'pretend' : $('model').value;
  const theme = $('theme').value;
  $('go').disabled = $('pretend').disabled = true;
  $('tries').replaceChildren();
  $('status').textContent = 'Asking...';
  try {
    const r = await generate({
      key, model, count: COUNT, check: checkWilds, onTry: showTry,
      makePrompt: (missing, kept, problems) => makePrompt(theme, missing, kept, problems),
      ...(pretend ? { fetchFn: pretendFetch() } : {}),
    });
    const cost = costOf(model, r.usage);
    $('status').textContent = `${r.ok ? 'Done' : 'Gave up'}: ${r.items.length} of ${COUNT} in ${(r.ms / 1000).toFixed(1)}s, `
      + `${r.usage.input} + ${r.usage.output} tokens${cost == null ? '' : `, $${cost.toFixed(5)} at the paid price`}.`;
    rows.push(...rowsFor(r, {
      runId: crypto.randomUUID(), at: new Date().toISOString(),
      experiment: EXPERIMENT, promptVersion: PROMPT_VERSION, model, theme,
    }));
    showLog();
    save();
  } catch (e) {
    $('status').textContent = `Something broke on this page: ${e.message}`;
  } finally {
    $('go').disabled = $('pretend').disabled = false;
  }
}

$('go').addEventListener('click', () => run(false));
$('pretend').addEventListener('click', () => run(true));
$('download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([toJsonl(rows)], { type: 'application/x-ndjson' }));
  const a = el('a');
  a.href = url;
  a.download = `workshop-${new Date().toISOString().slice(0, 10)}.jsonl`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$('clear').addEventListener('click', () => {
  if (!confirm('Clear the whole log and every rating? Download it first if you want to keep it.')) return;
  rows.length = 0;
  showLog();
  save();
});

showLog();
if (isLocal) $('go').disabled = $('pretend').disabled = false;
else $('status').textContent = 'The workshop only runs on your own computer (localhost).';
