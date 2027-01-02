// The Dragon Castles on the page (castle.js has the rules, castleart.js draws them): keys, buttons, what it says, and the mountain.
import * as C from './castle.js';
import { CASTLES, CASTLE_MAPS, PER } from './castlemaps.js';
import { createCastleScene, drawMountain, drawTalk, spotsFor } from './castleart.js';
import { AFTER, BEFORE } from './castlestory.js';

const KEYS = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ' ': 'up', z: 'up', Z: 'up', ArrowDown: 'down', s: 'down', S: 'down', x: 'pogo', X: 'pogo', f: 'pogo', F: 'pogo', Shift: 'pogo' };
const SOUND = { jump: 'step', bop: 'pop', dizzy: 'giggle', boing: 'whistle', land: 'step', candy: 'harvest', block: 'harvest', hat: 'unlock', hatOff: 'rip', oof: 'yip', back: 'splash', brick: 'crunch', melt: 'pop', thud: 'tick', flag: 'ready', key: 'unlock', crumpet: 'golden', cannon: 'cannon', splat: 'splash', puff: 'pew', flap: 'whistle', spin: 'whistle', stomp: 'crunch', flip: 'ufo', gateHit: 'crunch', gateDown: 'boom', meet: 'sneak', thump: 'crunch', bossBop: 'boom', bossDown: 'fanfare', hopOff: 'whistle', bigDragon: 'fanfare', win: 'fanfare' };
// A little tune for each castle: our own, and quiet. (Steps up a scale; null is a rest.)
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784], TUNES = [[0, 2, 4, 2, 5, 4, 2, null, 1, 3, 4, 3, 2, 1, 0, null], [4, null, 5, 4, 2, null, 4, null, 3, null, 4, 3, 1, null, 2, null], [0, 0, 2, 3, 4, null, 3, 2, 0, 0, 2, 3, 1, null, 0, null], [5, 4, 2, 1, 0, null, 1, 2, 6, 5, 3, 2, 1, null, 2, 3], [0, 3, 0, 3, 1, 4, 1, 4, 2, 5, 2, 5, 1, 4, 1, null], [7, null, 5, 7, 8, null, 7, 5, 4, null, 2, 4, 5, null, null, null], [0, 2, 3, 5, null, 5, 4, 3, 2, 3, 4, 6, null, 5, null, null]];

export function createCastlePage({ $, status, sound, onWin, keep = () => {}, saved = { got: {}, told: [] }, when = () => true }) {
  const scene = createCastleScene(), held = new Map(), tapped = new Set(); let s = null, map = null, talk = null, told = {}, touch = matchMedia('(pointer: coarse)').matches, beat = -1, hudAt = 0;
  const say = (t, m) => (touch ? t : m), keys = () => Object.fromEntries([...held.values()].map((k) => [k, true])), pad = [...document.querySelectorAll('#castlePad button')];
  const once = (id, text, ms = 4200) => { if (!told[id]) { told[id] = true; status(text, ms); } };
  const press = (who, k) => { if (talk) { if (k !== 'left' && k !== 'right') next(); return; } held.set(who, k); tapped.add(k); };
  function chat(lines, c, then) { talk = { lines, c, i: 0, k: 0, then }; held.clear(); tapped.clear(); show(); sound.play('giggle'); }
  function next() { if (!talk || talk.k < 0.25) return; const text = talk.lines[talk.i][1]; if (talk.k * 45 < text.length) { talk.k = 99; return; } talk.i++; talk.k = 0; if (talk.i < talk.lines.length) { sound.play('tick'); return; } const { then } = talk; talk = null; show(); then(); }
  /** Only the buttons that do something just now. */
  function show() {
    $('castlePad').hidden = !s || !touch || Boolean(talk); $('mapBack').hidden = !map; const fly = s?.me.mode === 'fly';
    if (s) { $('puffBtn').hidden = !fly && !C.knows(s, 'puff'); $('spinBtn').hidden = !fly && !C.knows(s, 'spin'); $('spinBtn').ariaLabel = fly ? 'Fly down' : 'Tail spin'; }
  }
  for (const b of pad) {
    const id = (e) => `f${e.pointerId}`;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); press(id(e), b.dataset.key); b.classList.add('on'); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, (e) => { held.delete(id(e)); for (const q of pad) if (q === b || (b.dataset.key === 'left' || b.dataset.key === 'right') && (q.dataset.key === 'left' || q.dataset.key === 'right')) q.classList.remove('on'); });
    b.addEventListener('pointermove', (e) => { // (slide from one arrow to the other without lifting your thumb)
      if (!['left', 'right'].includes(held.get(id(e)))) return; const o = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#castlePad button');
      if (o && ['left', 'right'].includes(o.dataset.key) && o.dataset.key !== held.get(id(e))) { held.set(id(e), o.dataset.key); for (const q of pad) if (['left', 'right'].includes(q.dataset.key)) q.classList.toggle('on', q === o); }
    });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  window.addEventListener('pointerdown', (e) => { if (s && e.pointerType === 'touch' && !touch) { touch = true; show(); } }, { passive: true });
  window.addEventListener('blur', () => held.clear());

  function handle(e) {
    scene.show(s, e); if (SOUND[e.type]) sound.play(SOUND[e.type]); const c = CASTLES[s.map.castle];
    if (e.type === 'crumpet') { saved.got[s.which] = (saved.got[s.which] ?? 0) | C.mask(s); keep(); status(e.n === 3 ? 'All THREE golden crumpets! 🌟' : `A golden crumpet! ${e.n} of 3 ✨`, 2400); }
    if (e.type === 'hat') { once('hat', C.knows(s, 'puff') ? 'A dragon hat! All your dragon tricks are back 🐉' : 'A dragon hat! If you get bonked, it comes off instead of you', 4600); show(); }
    if (e.type === 'hatOff') { once('hatOff', 'Oops! There goes your hat. Find another dragon block', 3200); show(); }
    if (e.type === 'back') status(e.why === 'fell' ? 'Whoops! Up you come 🫧' : 'Bonk! Back to the flag 🫧', 1800);
    if (e.type === 'flag') status('A flag! You\'ll come back here now 🚩', 2000);
    if (e.type === 'key') status('You\'ve got the key! Now find the door 🗝️', 3000);
    if (e.type === 'hopOff') { show(); once('hopOff', say('Too small for a dragon! RUN! Tap the big button to jump', 'Too small for a dragon! RUN! Arrows to run, Space to jump'), 6000); }
    if (e.type === 'bigDragon') { show(); status('Ember\'s turned into a BIG dragon! Hold on tight! 🐉👑', 4500); }
    if (e.type === 'meet') status(`${c.boss}! ${say('Jump on top, three times', 'Jump on top, three times')}`, 4000);
    if (e.type === 'bossBop') status(e.left ? `BOP! ${e.left} more!` : 'Oh, all right. Up you go!', 2200);
    if (e.type === 'gateHit') once('gate', 'Puff, puff, PUFF! Keep going! 🔥', 2600);
    if (e.type === 'gateDown') status('Down comes the gate! 🏰', 2600);
    if (e.type === 'flip') once('flip', 'Whoa! The ceiling\'s the floor now 🙃', 3000);
    if (e.type === 'win') { const sum = C.summary(s), n = s.map.castle, end = () => onWin(sum); if (s.map.n === PER - 1 && !saved.told.includes(`after${n}`)) chat(AFTER[n], n, () => { saved.told.push(`after${n}`); keep(); end(); }); else end(); }
  }
  function tips() {
    const p = s.me, fly = p.mode === 'fly', near = (q, far = 7) => { const r = Math.floor(p.y); for (let d = 1; d < far; d++) for (const k of [-4, -2, -1, 0]) if (C.tileAt(s, Math.floor(p.x) + d, r + k) === q) return true; return false; };
    if (s.t > 0.5) once('start', s.map.say, 4600);
    if (s.t > 5.5 && fly) once('fly', say('Tap the fire button to PUFF. Hold right to go faster', 'Press X to PUFF! Hold → to go faster'), 4200);
    if (fly && near('S')) once('sugar', say('A sugar wall! Tap the fire button!', 'A sugar wall! Hold X to puff!'), 3400);
    if (fly) return;
    if (s.which === 2 && p.ground && p.rush > 1) once('rush', 'Keep running, and you go FASTER!', 3000);
    if (near('P', 5)) once('block', 'See the dragon on that block? Bump it from underneath!', 4200);
    if (near('j')) once('jelly', 'Jelly! Jump on it... BOING!', 3000); if (near('x')) once('crumb', 'That cookie\'s crumbly. Don\'t stop! 🍪', 3000); if (near('D', 9) && !s.key) once('door', 'A locked door. There\'s a key back there somewhere 🗝️', 3600);
    if (p.hat && s.map.castle > 0 && s.t > 9) { const k = s.map.castle; once(`trick${k}`, { 1: say('New trick: tap the fire button to PUFF! 🔥', 'New trick: press X to PUFF! 🔥'), 2: 'New trick: hold jump when you bop somebody. BIG BOUNCE!', 3: 'New trick: jump again in the air to FLAP!', 4: say('New trick: tap down in the air for a TAIL SPIN!', 'New trick: press ↓ in the air for a TAIL SPIN!'), 5: 'New trick: you GLOW in the dark!', 6: 'New trick: WARM FEET! No more slipping' }[k], 4600); }
  }
  function hud() { $('candies').textContent = C.crumpets(s); $('candyWord').textContent = 'OF 3 CRUMPETS'; $('sugar').textContent = s.candy; $('sugarWord').textContent = 'CANDY'; $('capStat').hidden = $('spinL').hidden = $('spinR').hidden = true; $('waveLine').textContent = CASTLES[s.map.castle].name; $('nextLine').dataset.line = 'nest'; $('nextLine').textContent = s.me.mode === 'fly' ? 'Flying! 🐉' : s.key ? 'You have the key 🗝️' : s.me.hat ? 'Dragon hat on 🐉' : ''; }
  /** A bit of a tune while he plays. */
  function music() {
    if (!sound.note) return; const b = Math.floor(s.t / (s.me.rush > 1 ? 0.19 : 0.21)); if (b === beat) return; beat = b; const c = s.map.castle, tune = TUNES[c], i = ((b % 64) + 64) % 64, n = tune[i % 16], up = i >= 32 && i < 48 ? 2 : 0;
    if (n != null) sound.note(SCALE[Math.min(8, n + up)], { dur: 0.16, type: c === 5 ? 'sine' : 'triangle', vol: 0.07 }); if (i % 4 === 0) sound.note([131, 131, 175, 196][Math.floor(i / 8) % 4], { dur: 0.26, type: 'triangle', vol: 0.09 }); if (i % 4 === 2) sound.note(220, { dur: 0.04, type: 'sine', vol: 0.03, slide: 0.5 });
  }
  const walkTo = (i) => { if (map.doors[i]?.open) map.to = i; };
  return {
    scene, get on() { return Boolean(s || map); }, get state() { return s; }, get map() { return map; }, get talking() { return talk; },
    /** which: the level, 0 to 27. number: what to call it at the top. */
    start(which, number) {
      map = null; talk = null; s = C.newCastle(CASTLE_MAPS[which], which, saved.got[which] ?? 0); told = {}; held.clear(); tapped.clear(); scene.reset(); beat = -1; show(); document.body.classList.add('nest'); $('dock').hidden = true; $('watchBtn').hidden = true; $('lvlName').textContent = `${number}. ${s.map.name}`; hud();
      if (BEFORE[which] && !saved.told.includes(which)) chat(BEFORE[which], s.map.castle, () => { saved.told.push(which); keep(); });
    },
    /** Dragon Mountain. doors: [{ open, stars, name }]. at: which he's by. */
    openMap(doors, at, go, leave) { s = null; talk = null; const last = Math.max(0, doors.findLastIndex((d) => d.open)); map = { doors, at: Math.max(0, Math.min(at, last)), to: null, k: 0, dir: 1, go, leave }; held.clear(); show(); document.body.classList.add('nest'); $('dock').hidden = true; $('mapBack').textContent = '🌍 World map'; $('capStat').hidden = $('spinL').hidden = $('spinR').hidden = $('watchBtn').hidden = true; $('lvlName').textContent = 'Dragon Mountain'; $('nextLine').dataset.line = 'nest'; $('nextLine').textContent = ''; $('candies').textContent = doors.reduce((n, d) => n + d.stars, 0); $('candyWord').textContent = 'STARS'; $('sugar').textContent = CASTLES.filter((_, c) => doors[c * PER + 3].stars).length; $('sugarWord').textContent = 'FLAGS'; $('waveLine').textContent = doors[map.at].name; },
    /** A tap anywhere: the next thing somebody says, or a place on the mountain. */
    tap(W, H, x, y) { if (talk) { next(); return; } if (!map) return; const q = spotsFor(W, H), far = q.map((o) => Math.hypot(o.x - x, o.y - y)), i = far.indexOf(Math.min(...far)); if (far[i] < 46) { walkTo(i); if (map.to === i) map.enter = true; } },
    back() { if (map) { const { leave } = map; map = null; leave(); } },
    stop() { s = null; map = null; talk = null; held.clear(); show(); document.body.classList.remove('nest'); $('dock').hidden = false; },
    goBack() { if (s?.phase === 'play' && !talk) C.floatBack(s, 'asked'); },
    key(e, down) {
      if (!down) { held.delete(e.code); return false; }
      const k = KEYS[e.key]; if (talk) { if (!e.repeat && (k || e.key === 'Enter')) next(); return Boolean(k || e.key === 'Enter'); }
      if (map) {
        if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) { if (map.to == null) map.go(map.at); else map.enter = true; } return true; } if (e.key === 'Escape') { if (!e.repeat) this.back(); return true; }
        const way = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k]; if (!way) return false; const q = spotsFor(innerWidth, innerHeight), a = q[map.at]; if (map.to == null) for (const i of [map.at + 1, map.at - 1]) if (q[i] && (q[i].x - a.x) * way[0] + (q[i].y - a.y) * way[1] > 0.5 * Math.hypot(q[i].x - a.x, q[i].y - a.y)) { walkTo(i); if (map.to != null) break; } return true;
      }
      if (!k) return false; if (!e.repeat) press(e.code, k); return true;
    },
    frame(ctx, W, H, now, dt, paused) {
      const t = now / 1000;
      if (map) {
        const q = spotsFor(W, H); if (!paused && map.to != null) { const way = Math.sign(map.to - map.at), far = Math.abs(map.to - map.at); if (!way) { map.to = null; if (map.enter) { map.enter = false; map.go(map.at); return; } } else { const a = q[map.at], b = q[map.at + way]; map.dir = Math.sign(b.x - a.x) || map.dir; map.k += dt * (4 + far * 2); if (map.k >= 1) { map.k = 0; map.at += way; sound.play('step'); $('waveLine').textContent = map.doors[map.at].name; if (map.at === map.to) { map.to = null; if (map.enter) { map.enter = false; map.go(map.at); return; } } } } }
        const a = q[map.at], b = map.to == null ? a : q[map.at + Math.sign(map.to - map.at)] ?? a; drawMountain(ctx, { doors: map.doors, x: a.x + (b.x - a.x) * map.k, y: a.y + (b.y - a.y) * map.k, walking: map.to != null, dir: map.dir }, W, H, t); return;
      }
      if (paused) tapped.clear(); const inset = { top: W <= 560 ? 110 : 60, bottom: touch ? (W < H ? 170 : 40) : 10 };
      if (talk) talk.k += paused ? 0 : dt;
      else if (!paused && s.phase !== 'won') {
        const n = Math.max(tapped.size ? 3 : 1, Math.round(dt * 120)), hold = keys(), taps = [...tapped]; tapped.clear(); const up = { ...hold, ...Object.fromEntries(taps.map((k) => [k, false])) }, down = { ...hold, ...Object.fromEntries(taps.map((k) => [k, true])) };
        for (let i = 0; i < n; i++) C.step(s, taps.length && i < 2 ? (i ? down : up) : hold, dt / n);
        const mode = s.me.mode; for (const e of C.takeEvents(s)) handle(e); if (mode !== s.me.mode) show(); if (s.phase === 'play' && !talk && when()) { tips(); music(); } if (now - hudAt > 120) { hudAt = now; hud(); }
      }
      scene.draw(ctx, s, W, H, t, paused || talk ? 0 : dt, inset); if (talk) { const [who, text] = talk.lines[talk.i]; drawTalk(ctx, { who, c: talk.c, text, k: talk.k }, W, H, t); }
    },
  };
}
