// The Big Table prototype page: plays the conversation, shows the lines you
// can say, the deal builder, the notebook and the ending.
import * as T from './talk.js';
import { createScene, lookOf } from './scene.js';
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
// The level ladder (standalone): best stars per level; 3 stars opens the next.
const STARS_KEY = 'sprinkle-big-table-stars';
const LEVEL_KEY = 'sprinkle-big-table-level';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
function bestStars() {
  try { return JSON.parse(store.get(STARS_KEY)) || {}; } catch { return {}; }
}
const unlocked = (lv, best = bestStars()) => lv === 1 || (best[lv - 1] ?? 0) >= 3;
const clampLevel = (n) => Math.max(1, Math.min(T.LEVELS.length, Math.round(Number(n) || 1)));
let level = embedded ? clampLevel(params.get('level')) : clampLevel(store.get(LEVEL_KEY));
if (!embedded) while (level > 1 && !unlocked(level)) level--;
const crewSize = embedded && params.get('crew') ? Number(params.get('crew')) : undefined;
const startTalk = () => T.newTalk(Math.random, { level, crewSize });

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

let s = startTalk();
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
    if (e.type === 'hint') { $('narr').textContent = e.text; showing = e; showTimer = setTimeout(advance, 2600 + e.text.length * 30); break; }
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
  situation();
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
    if (m.id === 'deal') b.className = 'big';
    else if (['tough', 'leave', 'bluff', 'leaveYes'].includes(m.id)) b.className = 'away';
    else if (m.text.endsWith('...') && !m.id.includes(':')) b.className = 'more';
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
  seg('segBonus', T.bonusesOf(s).map((b) => [b ? `${b} each` : 'None', b]), offer.bonus, (v) => { offer.bonus = v; });
  $('offerTheirs').hidden = !s.counter;
  // The tells: everyone's face changes as you build the deal.
  const e = Math.round(T.earnings(s, offer));
  $('earn').textContent = String(e);
  $('earn').classList.toggle('down', e < T.INCOME);
  $('earnWas').textContent = `(before the strike: ${T.INCOME})`;
}

$('offerGo').onclick = () => { T.propose(s, { ...offer }); pump(); };
$('offerBack').onclick = () => { T.cancelOffer(s); render(); };
// The crew's own offer, after they turned one down: fill it in (you can still change it).
$('offerTheirs').onclick = () => { if (s.counter) { offer = { ...s.counter }; sound.play('tick'); renderOffer(); } };
$('next').onclick = () => advance();

// Number keys pick lines; Space or Enter goes on.
window.addEventListener('keydown', (e) => {
  if (!$('intro').hidden || !$('end').hidden) return;
  if (!$('notes').hidden) { if (e.key === 'Escape') $('notes').hidden = true; return; }
  if (showing && (e.key === ' ' || e.key === 'Enter') && showing.type !== 'votes') { e.preventDefault(); advance(); return; }
  const n = Number(e.key);
  if (!showing && s.phase === 'talk' && n >= 1) { const m = T.menu(s)[n - 1]; if (m) choose(m.id); }
});
canvas.addEventListener('pointerdown', (e) => {
  if (showing) { if (showing.type !== 'votes') advance(); return; }
  // Tap a helper to talk to them.
  if (s.phase !== 'talk' || !$('intro').hidden) return;
  const i = scene.crewAt(e.clientX, e.clientY);
  if (i != null) { sound.unlock(); choose(`talk:${i}`); }
});

// ---- Trust, notebook, ending ----------------------------------------------------------

function hearts() {
  const n = Math.round(s.trust / 20);
  $('hearts').innerHTML = Array.from({ length: 5 }, (_, i) =>
    `<svg viewBox="0 0 24 24" class="${i < n ? 'full' : 'empty'}"><path stroke-width="1.6" d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`).join('');
}

/** This week's situation and the level, in the corner. */
function situation() {
  const sit = T.SITUATIONS[s.situation];
  $('sit').textContent = `${sit.emoji} ${sit.title}`;
  $('sit').title = sit.text;
  $('lvl').textContent = `Level ${s.level}: ${T.LEVELS[s.level - 1].name}`;
}

function showNotes() {
  $('notesDot').hidden = true;
  const sit = T.SITUATIONS[s.situation];
  $('notesSit').textContent = `${sit.emoji} ${sit.title}: ${sit.text} Most of them (${T.needed(s)} of ${s.crew.length}) must say yes.`;
  $('noteList').replaceChildren(...s.crew.map((h, i) => {
    const n = s.notes[i];
    const d = document.createElement('div');
    d.className = 'note';
    d.style.setProperty('--c', lookOf(h, i).shirt);
    const line = (label, v) => `<p class="${v ? '' : 'q'}">${label}: ${v ?? '?'}</p>`;
    d.innerHTML = `<b>${h.name}${h.id === s.rep ? ' (spokes-helper)' : ''}</b>${line('Wants', n.want)}${line('Would take', n.price)}${line('Story', n.story)}${n.quirk ? `<p class="quirk">${n.quirk}</p>` : ''}`;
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
    : o.kind === 'noDeal' ? `Back to work with nothing. They're grumpy and slow, and ${o.crew.filter((c) => !c.stays).length} of them quit.`
      : 'The candle burned out. The whole crew went home!';
  $('endCrew').style.gridTemplateColumns = `repeat(${Math.min(s.crew.length, window.innerWidth < 640 ? 3 : 5)}, 1fr)`;
  $('endCrew').replaceChildren(...s.crew.map((h, i) => {
    const c = o.crew[i];
    const d = document.createElement('div');
    d.style.setProperty('--c', lookOf(h, i).shirt);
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
  // The ladder: remember the best stars, and open the next level at 3 stars.
  $('endUnlock').hidden = true;
  if (!embedded) {
    const best = bestStars();
    const wasOpen = unlocked(s.level + 1, best);
    if (o.stars > (best[s.level] ?? 0)) { best[s.level] = o.stars; store.set(STARS_KEY, JSON.stringify(best)); }
    if (s.level < T.LEVELS.length && !wasOpen && unlocked(s.level + 1)) {
      level = s.level + 1;
      store.set(LEVEL_KEY, String(level));
      $('endUnlock').textContent = `New level unlocked: ${T.LEVELS[level - 1].name}!`;
      $('endUnlock').hidden = false;
    }
    renderLevels($('endLevels'));
  }
  $('end').hidden = false;
}

$('again').onclick = () => {
  if (embedded) {
    const o = s.outcome;
    toFarm({ type: 'strike-done', kind: o.kind, offer: o.offer, breakLoss: o.breakLoss, crew: o.crew.map((c) => ({ speed: c.speed, stays: c.stays, mood: c.mood })) });
    return;
  }
  newGame();
};

function newGame() {
  s = startTalk();
  queue = []; showing = null; offer = T.emptyOffer();
  scene.reset();
  $('end').hidden = true;
  $('notesDot').hidden = true;
  render();
  pump();
}

/** Level buttons (standalone): stars so far; locked ones need 3 stars on the one before. */
function renderLevels(el) {
  const best = bestStars();
  el.replaceChildren(...T.LEVELS.map((L, k) => {
    const lv = k + 1;
    const b = document.createElement('button');
    b.type = 'button';
    const open = unlocked(lv, best);
    b.disabled = !open;
    b.setAttribute('aria-pressed', String(lv === level));
    const st = best[lv] ?? 0;
    b.innerHTML = `<b>${lv}</b><span>${open ? L.name : 'Locked'}</span><i>${open ? '★'.repeat(st) + `<s>${'★'.repeat(5 - st)}</s>` : '🔒'}</i>`;
    b.title = open ? L.name : `Get 3 stars on level ${lv - 1} to open this one`;
    b.onclick = () => {
      level = lv;
      store.set(LEVEL_KEY, String(lv));
      sound.play('tick');
      renderLevels(el);
    };
    return b;
  }));
}

$('start').onclick = () => {
  sound.unlock();
  $('intro').hidden = true;
  store.set(SEEN_KEY, '1');
  if (!started) {
    started = true;
    // The level picked on the intro card starts a fresh crew.
    if (level !== s.level) { newGame(); return; }
    pump();
  }
  render();
};
$('helpBtn').onclick = () => {
  $('intro').hidden = false;
  $('introLevels').hidden = true;
  $('start').textContent = 'Back to the table';
};
if (!embedded) renderLevels($('introLevels'));
else $('introLevels').hidden = true;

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
// Opened from the farm after the first time: no intro, straight to the table.
if ($('intro').hidden) { started = true; pump(); }

/** For tests and the console. */
window.bigTable = { get state() { return s; }, choose, render, advance };
