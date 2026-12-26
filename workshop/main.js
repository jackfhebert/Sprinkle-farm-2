// The workshop page: press a button, see what came back, rate it.
import { MODELS, generate, costOf } from './gemini.js';
import * as wilds from './wilds.js';
import * as ants from './ants.js';
import { drawShapeAnt } from './antart.js';
import { rowsFor, rate, toJsonl, loadLog, saveLog } from './log.js';
import { findConfig, connect } from './firebase.js';
import { pretendCall } from './pretend.js';
import { drawAnt } from '../js/antlab/scene.js';
import { CANDY, EARTH } from '../js/art/palette.js';

const COUNT = 3;
const $ = (id) => document.getElementById(id);
/** An element with text. Everything Gemini wrote goes in as text, never as HTML. */
function el(tag, text = '', cls = '') {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

/** What the page can make. show(row): the elements for one item's card. */
const EXPERIMENTS = {
  ants: { label: 'Ant art (Sugar Ants)', ...ants, check: ants.checkAnts, theme: 'sweets', show: showAnt },
  [wilds.EXPERIMENT]: { label: 'Silly demands (Big Table)', ...wilds, check: wilds.checkWilds, theme: 'christmas', show: showWild },
};
const rows = loadLog(localStorage);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

for (const m of MODELS) $('model').append(new Option(m.id, m.id));
for (const [id, e] of Object.entries(EXPERIMENTS)) $('what').append(new Option(e.label, id));
function pickWhat() {
  const e = EXPERIMENTS[$('what').value];
  $('theme').replaceChildren(...Object.keys(e.THEMES).map((id) => new Option(id, id)));
  $('theme').value = e.theme;
  showLog();
  if (still) frame(0);
}
$('what').addEventListener('change', pickWhat);

// ---- Google ---------------------------------------------------------------------

let google = null; // the Firebase project, once connected
async function connectGoogle() {
  const config = findConfig(location.hash, localStorage);
  if (location.hash) history.replaceState(null, '', location.pathname);
  $('setup').hidden = Boolean(config);
  if (!config) return;
  try {
    google = await connect(config, (user) => {
      $('who').textContent = user ? `Signed in as ${user.email}.` : '';
      $('go').textContent = user ? `Make ${COUNT}` : `Sign in with Google and make ${COUNT}`;
    });
    $('go').disabled = false;
  } catch (e) { $('status').textContent = `Couldn't connect to Firebase: ${e.message}`; }
}

function save() {
  if (!saveLog(localStorage, rows)) $('status').textContent = 'This browser would not save the log. Download it before you close the page.';
}

/** This experiment's items (the log keeps every experiment's). */
const madeHere = () => rows.filter((r) => r.item && r.experiment === $('what').value);

function showSummary() {
  const made = madeHere();
  const rated = made.filter((r) => r.rating);
  const avg = rated.reduce((a, r) => a + r.rating, 0) / rated.length;
  $('summary').textContent = `${made.length} made, ${rated.length} rated${rated.length ? `, average ${avg.toFixed(1)} candies` : ''}.`;
  $('download').disabled = $('clear').disabled = !rows.length;
}

function showLog() {
  pictures.length = 0;
  showSummary();
  $('items').replaceChildren(...madeHere().reverse().map(card));
}

function showWild({ item: w }) {
  return [el('b', w.demand), el('p', `✅ ${w.right}`), ...w.wrong.map(([say, reply]) => el('p', `❌ ${say} → “${reply}”`))];
}

// ---- Ants, walking --------------------------------------------------------------

const W = 320, H = 210, PATH = 150; // the picture's size, and where the path starts
const pictures = [];                // { canvas, ant } for each card on the page
function showAnt({ item: ant }) {
  const canvas = el('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${ant.name}: up close, and at game size behind a plain ant`);
  const dpr = Math.min(3, Math.max(2, devicePixelRatio || 1));
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  pictures.push({ canvas, ant, dpr });
  return [el('b', ant.name), el('p', ant.idea), canvas];
}
/** Up close on the grass, and below that on a path at game size, following a plain worker ant. */
function drawPicture({ canvas, ant, dpr }, t) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = EARTH.grass;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = CANDY.peanut;
  ctx.fillRect(0, PATH, W, H - PATH);
  drawShapeAnt(ctx, W / 2, PATH / 2, 0, 3.4, ant, t * 0.4);
  const x = still ? W / 2 : (t * 46) % (W + 100) - 20; // (a worker's speed)
  const y = (PATH + H) / 2;
  drawAnt(ctx, x, y, 0, 11, 'worker', t);
  drawShapeAnt(ctx, x - 52, y, 0, 1, ant, t);
}
function frame(ms) {
  if (!still) requestAnimationFrame(frame);
  for (const p of pictures) {
    const box = p.canvas.getBoundingClientRect();
    if (still || (box.bottom > 0 && box.top < innerHeight)) drawPicture(p, still ? 1 : ms / 1000);
  }
}

// ---- Rating ---------------------------------------------------------------------

function card(row) {
  const li = el('li', '', 'card');
  const candies = el('div', '', 'candies');
  const buttons = [1, 2, 3, 4, 5].map((n) => {
    const b = el('button', '🍬');
    b.type = 'button';
    b.setAttribute('aria-label', `${n} ${n === 1 ? 'candy' : 'candies'}`);
    b.addEventListener('click', () => {
      rate(rows, row.id, n, new Date().toISOString());
      showRating();
      showSummary();
      save();
    });
    return b;
  });
  const showRating = () => buttons.forEach((b, i) => {
    b.classList.toggle('on', i < (row.rating ?? 0));
    b.setAttribute('aria-pressed', String(i + 1 === row.rating));
  });
  showRating();
  candies.append(...buttons);
  li.append(...EXPERIMENTS[row.experiment].show(row), candies, el('small', `${row.theme}, ${row.model}, prompt v${row.promptVersion}`));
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
  const model = pretend ? 'pretend' : $('model').value;
  const what = $('what').value, theme = $('theme').value;
  const x = EXPERIMENTS[what];
  $('go').disabled = $('pretend').disabled = $('what').disabled = true;
  $('tries').replaceChildren();
  try {
    if (!pretend) await google.signIn();
    $('status').textContent = 'Asking...';
    const r = await generate({
      call: pretend ? pretendCall(what) : google.call, model, count: COUNT, check: x.check, onTry: showTry,
      makePrompt: (missing, kept, problems) => x.makePrompt(theme, missing, kept, problems),
    });
    const cost = costOf(model, r.usage);
    $('status').textContent = `${r.ok ? 'Done' : 'Gave up'}: ${r.items.length} of ${COUNT} in ${(r.ms / 1000).toFixed(1)}s, `
      + `${r.usage.input} + ${r.usage.output} tokens${cost == null ? '' : `, $${cost.toFixed(5)} at the paid price`}.`;
    rows.push(...rowsFor(r, {
      runId: crypto.randomUUID(), at: new Date().toISOString(),
      experiment: what, promptVersion: x.PROMPT_VERSION, model, theme,
    }));
    showLog();
    if (still) frame(0);
    save();
  } catch (e) {
    $('status').textContent = e.message;
  } finally {
    $('pretend').disabled = $('what').disabled = false;
    $('go').disabled = !google;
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

pickWhat();
frame(0);
connectGoogle();
