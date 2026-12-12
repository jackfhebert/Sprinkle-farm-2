// The Big Table page: plays the conversation, shows the lines you can say,
// what's on the table, the deal builder with the farm's ledger, the notebook
// and the ending with a review. On its own it's the lab page (a level ladder);
// the farm opens it in a frame (?embed=1) when a crew goes on strike.
import * as H from './haggle.js';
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
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const SOUND_KEY = 'sprinkle-big-table-sound';
sound.setEnabled(store.get(SOUND_KEY) !== 'off');
$('ver').textContent = `v${APP_VERSION}`;

// Opened from the farm (strike-lab.html?embed=1&level=..&crew=..&shack=1&owned=..
// in a frame): the result goes back to the farm instead of starting a new
// game, and the intro shows once.
const params = new URLSearchParams(location.search);
const embedded = params.has('embed') && window.parent !== window;
const SEEN_KEY = 'sprinkle-big-table-2-seen';
function toFarm(msg) {
  window.parent.postMessage(msg, location.origin);
}

// The level ladder: best stars per level; 3 stars opens the next. (Its own
// keys: the stars mean something different from the first version's.)
const STARS_KEY = 'sprinkle-big-table-2-stars';
const LEVEL_KEY = 'sprinkle-big-table-2-level';
/** Comebacks that worked before: marked with a star next time. */
const COMEBACK_KEY = 'sprinkle-big-table-2-comebacks';
function readJSON(k, d) { try { return JSON.parse(store.get(k)) ?? d; } catch { return d; } }
const bestStars = () => readJSON(STARS_KEY, {});
const knownComebacks = () => new Set(readJSON(COMEBACK_KEY, []));
const unlocked = (lv, best = bestStars()) => lv === 1 || (best[lv - 1] ?? 0) >= 3;
const clampLevel = (n) => Math.max(1, Math.min(H.LEVELS.length, Math.round(Number(n) || 1)));
let level = embedded ? clampLevel(params.get('level')) : clampLevel(store.get(LEVEL_KEY));
if (!embedded) while (level > 1 && !unlocked(level)) level--;
const farmOpts = embedded ? {
  crewSize: params.get('crew') ? Number(params.get('crew')) : undefined,
  noShack: params.get('shack') === '1',
  owned: (params.get('owned') ?? '').split(',').filter(Boolean),
} : {};
const startTalk = () => H.newTalk(Math.random, { level, ...farmOpts });

if (embedded) {
  document.body.classList.add('embedded');
  $('homeBtn').removeAttribute('href');
  $('homeBtn').title = 'Back to the farm (talk later)';
  $('homeBtn').setAttribute('aria-label', 'Back to the farm, talk later');
  // Leaving before a deal: the crew stays on strike, to talk another time.
  $('homeBtn').onclick = (e) => { e.preventDefault(); toFarm({ type: 'strike-later' }); };
  $('again').textContent = 'Back to the farm';
  if (store.get(SEEN_KEY)) $('intro').hidden = true;
}

// The intro card, for this version.
$('intro').querySelector('ul').innerHTML = [
  ['🗣️', 'Hear their demands.', 'The spokes-helper shouts what the crew wants, plus one totally silly thing.'],
  ['🔁', 'Offer and counter-offer.', 'Each time they say no, they come down a bit and make their own offer. Give a little and they give more. Don\'t budge and they barely move. Give too much at once and they\'ll want even more!'],
  ['🧮', 'Watch the ledger.', 'A raise costs every payday, a bonus only once, breaks cost work. You can ask for things back, too!'],
  ['🃏', '"That\'s our LAST offer!"', 'Is it really? Watch their faces. And the silly demand? The right comeback makes it vanish.'],
  ['🕯️', 'Mind the candle.', 'Everything you say burns it. If it burns out, they all go home. Stars for how little you left on the table!'],
].map(([i, b, t]) => `<li><i>${i}</i><span><b>${b}</b> ${t}</span></li>`).join('');

let W = 0, H2 = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H2 = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H2 * dpr);
}
window.addEventListener('resize', resize);
resize();

// ---- The conversation ---------------------------------------------------------------

let s = startTalk();
let queue = [];
let showing = null;
let showTimer = 0;
let offer = H.emptyOffer();
let started = false;

function pump() {
  queue.push(...H.takeEvents(s));
  if (!showing) advance();
}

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
    if (e.type === 'comeback') {
      const known = readJSON(COMEBACK_KEY, []);
      if (!known.includes(e.text)) store.set(COMEBACK_KEY, JSON.stringify([...known, e.text]));
    }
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

const noteKey = () => JSON.stringify(s.notes);
function choose(id) {
  if (showing) return;
  const before = noteKey();
  H.choose(s, id);
  // A new offer starts from your last one, so you can change just a bit.
  if (s.phase === 'offer') offer = s.mine ? { ...s.mine } : H.emptyOffer();
  if (noteKey() !== before) newNote();
  pump();
}

function newNote() {
  $('notesDot').hidden = false;
  const b = $('notesBtn');
  b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle');
}

// ---- The panel ----------------------------------------------------------------------

function render() {
  hearts();
  situation();
  const busy = Boolean(showing);
  const building = s.phase === 'offer' && !busy;
  $('cont').hidden = !busy;
  $('next').hidden = !busy || showing?.type === 'votes';
  $('lines').hidden = busy || s.phase !== 'talk';
  $('hag').hidden = !building;
  $('onTable').hidden = !s.counter || s.phase === 'done' || building;
  if (s.counter) onTable();
  if (!busy && s.phase === 'talk') renderLines();
  if (building) renderOffer();
  if (!busy && s.phase === 'done' && $('end').hidden) setTimeout(showEnd, 900);
}

const keeps = (o) => Math.round(H.earnings(s, o));

/** What's on the table: their offer and your last one, with what the farm keeps. */
function onTable() {
  const theirs = `<span>Their offer: ${H.dealWords(s, s.counter)} → farm keeps <b>${keeps(s.counter)}</b>${s.final ? ' <em>(last offer!)</em>' : ''}</span>`;
  const mine = s.mine ? `<span class="mine">Your last: ${H.dealWords(s, s.mine)} → <b>${keeps(s.mine)}</b></span>` : '';
  $('onTable').innerHTML = theirs + mine;
}

function renderLines() {
  const ol = $('lines');
  ol.replaceChildren(...H.menu(s, knownComebacks()).map((m, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span>${i + 1}.</span>`;
    b.append(m.text);
    if (m.id === 'offer') b.className = 'big';
    else if (['tough', 'leave', 'bluff', 'leaveYes', 'accept'].includes(m.id)) b.className = 'away';
    else if (m.text.endsWith('...') && !m.id.includes(':')) b.className = 'more';
    b.onclick = () => { sound.unlock(); choose(m.id); };
    li.append(b);
    return li;
  }));
}

function seg(el, options, isOn, pickFn, cls) {
  el.replaceChildren(...options.map(([label, value]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (cls) b.className = cls;
    b.setAttribute('aria-pressed', String(isOn(value)));
    b.onclick = () => { pickFn(value); sound.play('tick'); renderOffer(); };
    return b;
  }));
}

function renderOffer() {
  $('raiseVal').textContent = String(offer.raise);
  $('raiseDown').disabled = offer.raise <= 0;
  $('raiseUp').disabled = offer.raise >= H.RAISE_MAX;
  seg($('hBonus'), H.bonusesOf(s).map((b) => [b ? `${b} each` : 'None', b]), (v) => v === offer.bonus, (v) => { offer.bonus = v; });
  seg($('hBreaks'), H.BREAKS.map((b, i) => [b, i]), (v) => v === offer.breaks, (v) => { offer.breaks = v; });
  seg($('hExtras'), [...(s.noShack ? [] : [['Snack Shack', 'shack']]), ['Fancy hats', 'hats']], (k) => offer[k], (k) => { offer[k] = !offer[k]; });
  seg($('hForeman'), [['Nobody', null], ...s.crew.map((h) => [h.name, h.id])], (v) => v === offer.foreman, (v) => { offer.foreman = v; });
  seg($('hAsks'), H.ASK_IDS.map((id) => [H.ASKS[id].label, id]), (id) => offer[id], (id) => { offer[id] = !offer[id]; }, 'ask');
  // The ledger: every line of the deal in gold per payday.
  $('ledger').replaceChildren(...(H.ledger(s, offer).length ? H.ledger(s, offer) : [{ label: 'Nothing yet', gold: 0, when: '' }]).map((r) => {
    const li = document.createElement('li');
    const g = Math.round(r.gold * 10) / 10;
    li.innerHTML = `<span>${r.label} <small>${r.when}</small></span><b class="${g > 0 ? 'plus' : ''}">${g > 0 ? '+' : g < 0 ? '−' : ''}${Math.abs(g)}</b>`;
    return li;
  }));
  const e = keeps(offer);
  $('hEarn').textContent = String(e);
  $('hEarn').classList.toggle('down', e < H.INCOME);
  $('hTheirs').textContent = s.counter ? `Their offer keeps ${keeps(s.counter)}.${s.mine ? ` Your last kept ${keeps(s.mine)}.` : ''}` : '';
  $('hVotes').textContent = `Watch their faces! ${H.needed(s)} of ${s.crew.length} must say yes.`;
  $('hCopy').hidden = !s.counter;
}

$('raiseDown').onclick = () => { offer.raise = Math.max(0, offer.raise - 1); sound.play('tick'); renderOffer(); };
$('raiseUp').onclick = () => { offer.raise = Math.min(H.RAISE_MAX, offer.raise + 1); sound.play('tick'); renderOffer(); };
$('hGo').onclick = () => { H.propose(s, { ...offer }); pump(); };
$('hBack').onclick = () => { H.cancelOffer(s); render(); };
// Their offer, minus the silly thing (you can still change it).
$('hCopy').onclick = () => { if (s.counter) { offer = { ...s.counter, wild: false }; sound.play('tick'); renderOffer(); } };
$('next').onclick = () => advance();

window.addEventListener('keydown', (e) => {
  if (!$('intro').hidden || !$('end').hidden) return;
  if (!$('notes').hidden) { if (e.key === 'Escape') $('notes').hidden = true; return; }
  if (showing && (e.key === ' ' || e.key === 'Enter') && showing.type !== 'votes') { e.preventDefault(); advance(); return; }
  const n = Number(e.key);
  if (!showing && s.phase === 'talk' && n >= 1) { const m = H.menu(s)[n - 1]; if (m) choose(m.id); }
});
canvas.addEventListener('pointerdown', (e) => {
  if (showing) { if (showing.type !== 'votes') advance(); return; }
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

function situation() {
  const sit = H.SITUATIONS[s.situation];
  $('sit').textContent = `${sit.emoji} ${sit.title}`;
  $('sit').title = sit.text;
  $('lvl').textContent = `Level ${s.level}: ${H.LEVELS[s.level - 1].name}`;
}

function showNotes() {
  $('notesDot').hidden = true;
  const sit = H.SITUATIONS[s.situation];
  $('notesSit').textContent = `${sit.emoji} ${sit.title}: ${sit.text} Most of them (${H.needed(s)} of ${s.crew.length}) must say yes.`;
  $('noteList').replaceChildren(...s.crew.map((h, i) => {
    const n = s.notes[i];
    const d = document.createElement('div');
    d.className = 'note';
    d.style.setProperty('--c', lookOf(h, i).shirt);
    const line = (label, v) => `<p class="${v ? '' : 'q'}">${label}: ${v ?? '?'}</p>`;
    d.innerHTML = `<b>${h.name}${h.id === s.rep ? ' (spokes-helper)' : ''}</b>${line('Wants', n.want)}${line('Your asks', n.asks)}${line('Least they\'d take', n.price?.replace('In the end: ', ''))}${line('Story', n.story)}${n.quirk ? `<p class="quirk">${n.quirk}</p>` : ''}`;
    return d;
  }));
  // The haggle so far, round by round.
  $('history').hidden = !s.history.length;
  $('history').replaceChildren(...s.history.map((x) => {
    const d = document.createElement('div');
    d.className = x.who;
    d.innerHTML = `<span>${x.who === 'farm' ? 'You' : 'Them'}: ${H.dealWords(s, x.offer)}</span><b>keeps ${Math.round(x.earnings)}</b>`;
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
  $('endTitle').textContent = o.kind === 'deal' && o.stars >= 5 ? 'What a deal!' : title;
  $('endLine').textContent = o.kind === 'deal' ? `You agreed on ${H.dealWords(s, o.offer)}.`
    : o.kind === 'noDeal' ? `Back to work with nothing. They're grumpy and slow, and ${o.crew.filter((c) => !c.stays).length} of them quit.`
      : 'The candle burned out. The whole crew went home!';
  $('endCrew').style.gridTemplateColumns = `repeat(${Math.min(s.crew.length, window.innerWidth < 640 ? 3 : 5)}, 1fr)`;
  $('endCrew').replaceChildren(...s.crew.map((h, i) => {
    const c = o.crew[i];
    const d = document.createElement('div');
    d.style.setProperty('--c', lookOf(h, i).shirt);
    const color = c.stays ? (c.speed > 1 ? '#3f9a45' : c.speed < 1 ? '#c8324e' : '#7a4528') : '#8a5a6a';
    d.innerHTML = `<b>${h.name}</b><span style="color:${color}">${c.stays ? H.MOOD_LABEL[c.mood] : 'Left the farm'}</span>`;
    return d;
  }));
  $('endEarn').textContent = String(o.earnings);
  $('endEarnLbl').textContent = `gold per payday (was ${o.before})`;
  $('endStars').innerHTML = stars(o.stars);
  $('endRep').innerHTML = stars(o.reputation);
  // The review, like going over a chess game: the best deal they'd have taken in the end.
  $('endReview').hidden = false;
  $('endReview').innerHTML = `<p>Best deal they'd have taken in the end: ${H.dealWords(s, o.bestOffer)}. The farm keeps <b>${o.best}</b>.</p>`
    + (o.kind === 'deal' ? `<p>You: <b>${o.earnings}</b>. Left on the table: <b>${o.left}</b> gold per payday. Rounds of haggling: ${o.rounds}.</p>` : '')
    + `<p>Their bottom lines: ${s.crew.map((h) => `${h.name} (${{ money: 'money', rest: 'breaks', glory: 'hats & Foreman', fair: 'goes with the crew' }[h.kind]})`).join(', ')}.</p>`;
  $('endTip').textContent = o.kind !== 'deal' ? 'Tip: keep an eye on the candle. Their own offer is always there to accept!'
    : o.stars >= 5 ? 'A perfect deal! You squeezed out every last gold coin.'
      : o.wildGone === 'traded' ? `Tip: they "gave up" ${H.WILDS[s.wild].thing} instead of really coming down. Try a comeback next time!`
        : o.reputation < 3 ? 'Tip: be friendly first. A crew that trusts you settles for less.'
          : o.rounds <= 2 ? 'Tip: keep haggling! Each round they come down a bit more.'
            : 'Tip: mix and match. Things one helper loves can be cheap for the farm.';
  $('endUnlock').hidden = true;
  if (embedded) { $('end').hidden = false; return; }
  const best = bestStars();
  const wasOpen = unlocked(s.level + 1, best);
  if (o.stars > (best[s.level] ?? 0)) { best[s.level] = o.stars; store.set(STARS_KEY, JSON.stringify(best)); }
  if (s.level < H.LEVELS.length && !wasOpen && unlocked(s.level + 1)) {
    level = s.level + 1;
    store.set(LEVEL_KEY, String(level));
    $('endUnlock').textContent = `New level unlocked: ${H.LEVELS[level - 1].name}!`;
    $('endUnlock').hidden = false;
  }
  renderLevels($('endLevels'));
  $('end').hidden = false;
}

$('again').onclick = () => {
  if (!embedded) { newGame(); return; }
  // Back to the farm with the deal.
  toFarm(H.farmResult(s));
};

function newGame() {
  s = startTalk();
  queue = []; showing = null; offer = H.emptyOffer();
  scene.reset();
  $('end').hidden = true;
  $('notesDot').hidden = true;
  render();
  pump();
}

function renderLevels(el) {
  const best = bestStars();
  el.replaceChildren(...H.LEVELS.map((L, k) => {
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
  store.set(SOUND_KEY, sound.enabled ? 'on' : 'off');
  soundButton();
};
soundButton();

// ---- Drawing ------------------------------------------------------------------------------

function frame(now) {
  const panel = $('talk').getBoundingClientRect();
  const stageH = Math.max(160, H2 - (panel.height || H2 * 0.35));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const moods = s.phase === 'offer' && !showing ? H.preview(s, offer) : null;
  scene.draw(ctx, s, W, H2, stageH, now, { moods });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
render();
// Opened from the farm after the first time: no intro, straight to the table.
if ($('intro').hidden) { started = true; pump(); }

/** For tests and the console. */
window.bigTable = { get state() { return s; }, choose, render, advance };
