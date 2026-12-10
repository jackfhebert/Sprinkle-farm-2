// The Big Table prototype page: plays the conversation, shows the lines you
// can say, the deal builder, the notebook and the ending.
import * as T from './talk.js';
import { createScene, LOOKS } from './scene.js';
import { createSound } from '../game/sound.js';
import { APP_VERSION } from '../version.js';

const $ = (id) => document.getElementById(id);
const canvas = $('barn');
for (const ev of ['contextmenu', 'dragstart']) {
  document.addEventListener(ev, (e) => { if (e.target?.tagName === 'CANVAS') e.preventDefault(); });
}
const ctx = canvas.getContext('2d');
const scene = createScene();
const sound = createSound();
const SOUND_KEY = 'sprinkle-big-table-sound';
sound.setEnabled(localStorage.getItem(SOUND_KEY) !== 'off');
$('ver').textContent = `v${APP_VERSION}`;

// Opened from the farm (strike-lab.html?embed=1 in a frame): the result goes
// back to the farm instead of starting a new game. The intro shows once.
const params = new URLSearchParams(location.search);
const embedded = params.has('embed') && window.parent !== window;
const SEEN_KEY = 'sprinkle-big-table-seen';
function toFarm(msg) {
  window.parent.postMessage(msg, location.origin);
}
if (embedded) {
  document.body.classList.add('embedded');
  $('homeBtn').removeAttribute('href');
  $('homeBtn').title = 'Back to the farm (talk later)';
  $('homeBtn').setAttribute('aria-label', 'Back to the farm, talk later');
  // Leaving before a deal: the crew stays on strike, to talk another time.
  $('homeBtn').onclick = (e) => { e.preventDefault(); toFarm({ type: 'strike-later' }); };
  $('again').textContent = 'Back to the farm';
  if (localStorage.getItem(SEEN_KEY)) $('intro').hidden = true;
}

let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
}
window.addEventListener('resize', resize);
resize();

// ---- The conversation ---------------------------------------------------------------

let s = T.newTalk();
let queue = [];          // events still to show
let showing = null;      // the event on screen, waiting for "Next"
let showTimer = 0;
let offer = T.emptyOffer();
let started = false;

/** Take new events from the rules and start showing them. */
function pump() {
  queue.push(...T.takeEvents(s));
  if (!showing) advance();
}

/** Show the next event; say lines wait for Next (or time out). */
function advance() {
  clearTimeout(showTimer);
  showing = null;
  scene.clearBubble();
  $('narr').textContent = '';
  while (queue.length) {
    const e = queue.shift();
    scene.onEvent(e, s, performance.now());
    if (e.type === 'say') {
      sound.play(e.who === 'farmer' ? 'tick' : 'pop');
      showing = e;
      showTimer = setTimeout(advance, 1600 + e.text.length * 55);
      break;
    }
    if (e.type === 'hint') { $('narr').textContent = e.text; showing = e; showTimer = setTimeout(advance, 3200); break; }
    if (e.type === 'chant') sound.play('buy');
    if (e.type === 'laugh') sound.play('giggle');
    if (e.type === 'groan') sound.play('sneak');
    if (e.type === 'votes') {
      e.votes.forEach((v, i) => setTimeout(() => sound.play(v ? 'unlock' : 'rip'), i * 550));
      showing = e;
      showTimer = setTimeout(advance, e.votes.length * 550 + 1400);
      break;
    }
    if (e.type === 'done') {
      if (e.outcome.kind === 'deal') setTimeout(() => sound.play('fanfare'), 200);
      else sound.play('sneak');
    }
  }
  if (!showing) scene.clearVotes();
  render();
}

function choose(id) {
  if (showing) return;
  const before = s.notes.map((n) => JSON.stringify(n)).join();
  T.choose(s, id);
  if (s.phase === 'offer') { offer = T.emptyOffer(); }
  if (s.notes.map((n) => JSON.stringify(n)).join() !== before) newNote();
  pump();
}

function newNote() {
  $('notesDot').hidden = false;
  const b = $('notesBtn');
  b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle');
}

// ---- The panel: lines, Next, or the deal builder --------------------------------------

function render() {
  hearts();
  const busy = Boolean(showing);
  const building = s.phase === 'offer' && !busy;
  $('cont').hidden = !busy;
  $('next').hidden = !busy || showing?.type === 'votes';
  $('lines').hidden = busy || s.phase !== 'talk';
  $('offer').hidden = !building;
  if (!busy && s.phase === 'talk') renderLines();
  if (building) renderOffer();
  if (!busy && s.phase === 'done' && $('end').hidden) setTimeout(showEnd, 900);
}

function renderLines() {
  const ol = $('lines');
  ol.replaceChildren(...T.menu(s).map((m, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span>${i + 1}.</span>`;
    b.append(m.text);
    if (m.id === 'deal' || m.id === 'counter') b.className = 'big';
    if (m.id === 'leave' || m.id === 'bluff' || m.id === 'leaveYes') b.className = 'away';
    b.onclick = () => { sound.unlock(); choose(m.id); };
    li.append(b);
    return li;
  }));
}

function seg(id, options, current, pickFn) {
  $(id).replaceChildren(...options.map(([label, value]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(value === current));
    b.onclick = () => { pickFn(value); sound.play('tick'); renderOffer(); };
    return b;
  }));
}

function renderOffer() {
  seg('segRaise', T.RAISES.map((r) => [r ? `+${r}` : 'None', r]), offer.raise, (v) => { offer.raise = v; });
  seg('segBreaks', T.BREAKS.map((b, i) => [b, i]), offer.breaks, (v) => { offer.breaks = v; });
  seg('segHats', [['No', false], ['Yes!', true]], offer.hats, (v) => { offer.hats = v; });
  seg('segForeman', [['Nobody', null], ...s.crew.map((h) => [h.name, h.id])], offer.foreman, (v) => { offer.foreman = v; });
  seg('segBonus', T.BONUSES.map((b) => [b ? `${b} each` : 'None', b]), offer.bonus, (v) => { offer.bonus = v; });
  // The tells: everyone's face changes as you build the deal.
  const e = Math.round(T.earnings(s, offer));
  $('earn').textContent = String(e);
  $('earn').classList.toggle('down', e < T.INCOME);
  $('earnWas').textContent = `(before the strike: ${T.INCOME})`;
}

$('offerGo').onclick = () => { T.propose(s, { ...offer }); pump(); };
$('offerBack').onclick = () => { T.cancelOffer(s); render(); };
$('next').onclick = () => advance();

// Number keys pick lines; Space or Enter goes on.
window.addEventListener('keydown', (e) => {
  if (!$('intro').hidden || !$('end').hidden) return;
  if (!$('notes').hidden) { if (e.key === 'Escape') $('notes').hidden = true; return; }
  if (showing && (e.key === ' ' || e.key === 'Enter') && showing.type !== 'votes') { e.preventDefault(); advance(); return; }
  const n = Number(e.key);
  if (!showing && s.phase === 'talk' && n >= 1) { const m = T.menu(s)[n - 1]; if (m) choose(m.id); }
});
canvas.addEventListener('pointerdown', () => { if (showing && showing.type !== 'votes') advance(); });

// ---- Trust, notebook, ending ----------------------------------------------------------

function hearts() {
  const n = Math.round(s.trust / 20);
  $('hearts').innerHTML = Array.from({ length: 5 }, (_, i) =>
    `<svg viewBox="0 0 24 24" class="${i < n ? 'full' : 'empty'}"><path stroke-width="1.6" d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`).join('');
}

function showNotes() {
  $('notesDot').hidden = true;
  $('noteList').replaceChildren(...s.crew.map((h, i) => {
    const n = s.notes[i];
    const d = document.createElement('div');
    d.className = 'note';
    d.style.setProperty('--c', LOOKS[i].shirt);
    const line = (label, v) => `<p class="${v ? '' : 'q'}">${label}: ${v ?? '?'}</p>`;
    d.innerHTML = `<b>${h.name}${h.id === s.rep ? ' (spokes-helper)' : ''}</b>${line('Wants', n.want)}${line('Would take', n.price)}${line('Story', n.story)}`;
    return d;
  }));
  $('notes').hidden = false;
}
$('notesBtn').onclick = showNotes;
$('notesClose').onclick = () => { $('notes').hidden = true; };

const stars = (n) => '★'.repeat(n) + `<s>${'★'.repeat(5 - n)}</s>`;

function showEnd() {
  const o = s.outcome;
  if (!o || !$('end').hidden) return;
  const title = { deal: 'Deal!', noDeal: 'No deal...', walkout: 'They walked out!' }[o.kind];
  $('endTitle').textContent = o.kind === 'deal' && o.crew.filter((c) => c.mood === 'delighted').length >= 2 ? 'What a deal!' : title;
  $('endLine').textContent = o.kind === 'deal' ? T.describe(s, o.offer).replace('How about ', 'You agreed on ').replace(/\?$/, '.')
    : o.kind === 'noDeal' ? 'Back to work with nothing. They\'re grumpy and slow, and two of them quit.'
      : 'The candle burned out. The whole crew went home!';
  $('endCrew').replaceChildren(...s.crew.map((h, i) => {
    const c = o.crew[i];
    const d = document.createElement('div');
    d.style.setProperty('--c', LOOKS[i].shirt);
    const color = c.stays ? (c.speed > 1 ? '#3f9a45' : c.speed < 1 ? '#c8324e' : '#7a4528') : '#8a5a6a';
    d.innerHTML = `<b>${h.name}</b><span style="color:${color}">${c.stays ? T.MOOD_LABEL[c.mood] : 'Left the farm'}</span><em style="color:${color}">${c.stays ? `${Math.round(c.speed * 100)}%` : '—'}</em>`;
    return d;
  }));
  $('endEarn').textContent = String(o.earnings);
  $('endEarnLbl').textContent = `gold per payday (was ${o.before})`;
  $('endStars').innerHTML = stars(o.stars);
  $('endRep').innerHTML = stars(o.reputation);
  $('endTip').textContent = o.kind !== 'deal' ? 'Tip: make an offer before the candle gets low. Their faces show what they think!'
    : o.stars >= 5 ? 'A perfect deal! You found what everyone really wanted.'
      : o.reputation < 3 ? 'Tip: be friendly first. A crew that trusts you asks for less.'
        : `Tip: the best deal was worth ${o.best} gold per payday. Did everyone get what they really wanted?`;
  $('end').hidden = false;
}

$('again').onclick = () => {
  if (embedded) {
    const o = s.outcome;
    toFarm({ type: 'strike-done', kind: o.kind, offer: o.offer, crew: o.crew.map((c) => ({ speed: c.speed, stays: c.stays, mood: c.mood })) });
    return;
  }
  s = T.newTalk();
  queue = []; showing = null; offer = T.emptyOffer();
  scene.reset();
  $('end').hidden = true;
  $('notesDot').hidden = true;
  render();
};

$('start').onclick = () => {
  sound.unlock();
  $('intro').hidden = true;
  started = true;
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
  render();
};
$('helpBtn').onclick = () => { $('intro').hidden = false; $('start').textContent = 'Back to the table'; };

function soundButton() {
  $('soundBtn').classList.toggle('off', !sound.enabled);
  $('soundBtn').setAttribute('aria-pressed', String(sound.enabled));
}
$('soundBtn').onclick = () => {
  sound.unlock();
  sound.setEnabled(!sound.enabled);
  localStorage.setItem(SOUND_KEY, sound.enabled ? 'on' : 'off');
  soundButton();
};
soundButton();

// ---- Drawing ------------------------------------------------------------------------------

function frame(now) {
  const panel = $('talk').getBoundingClientRect();
  const stageH = Math.max(160, H - (panel.height || H * 0.35));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const moods = s.phase === 'offer' && !showing ? T.preview(s, offer) : null;
  scene.draw(ctx, s, W, H, stageH, now, { moods });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
render();

/** For tests and the console. */
window.bigTable = { get state() { return s; }, choose, render, advance };
void started;
