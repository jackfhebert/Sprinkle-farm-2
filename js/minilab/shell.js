// The page shell the newer mini games share (Syrup Shove, Cream Surf,
// Lighthouse Steer, Hive Herd, Fair Race): progress and stars, sound, sizing, the
// levels panel, the end panel, the farm hand-off when embedded, pause and
// the loop. Each game brings its own rules (round.js), drawing (scene.js)
// and controls; this file only knows the shape they share:
//   R.LEVELS, R.newRound(index, seed), R.step(s, dt), R.takeEvents(s),
//   R.autoplay(s) (the robot, for ?demo), s.phase ('play' | 'done'),
//   s.level.{name, say, blurb}, and a { type: 'done', stars } event.
//   scene.reset(), scene.update(dt), scene.draw(ctx, s, W, H, now, pad),
//   scene.onEvent(e, s).
import { createSound } from '../game/sound.js';
import { APP_VERSION } from '../version.js';
import { installTouchText } from '../touchtext.js';

/**
 * Start a mini game page.
 * opts: { key, title, R, scene, hud(s) -> { stats: [text...], sub, k },
 *   sounds: { [eventType]: soundName | (e) => soundName },
 *   onEvent(e, game), endText(e, embedded) -> { title, line },
 *   pad(W, H) -> { top, bottom }, saveKey (where stars are kept), setup(game) (wires the controls),
 *   keys(e, game) -> true when it used the key, embedTitle(island) }
 */
export function startLab(opts) {
  const { key, R, scene } = opts;
  const $ = (id) => document.getElementById(id);
  const canvas = $('field');
  const ctx = canvas.getContext('2d');
  $('ver').textContent = `v${APP_VERSION}`;
  for (const ev of ['contextmenu', 'dragstart', 'selectstart']) document.addEventListener(ev, (e) => e.preventDefault());

  const params = new URLSearchParams(location.search);
  const embedded = params.has('embed') && window.parent !== window;
  const backToFarm = (res) => window.parent.postMessage({ type: `${key}-done`, ...res }, location.origin);

  // ---- Progress ----
  const SAVE_KEY = opts.saveKey ?? `sprinkle-${key}-lab`;
  const progress = (() => {
    try { return { best: [], ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { return { best: [] }; }
  })();
  const saveProgress = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ } };
  const unlocked = (i) => i === 0 || (progress.best[i - 1] ?? 0) > 0 || params.has('all');

  // ---- Sound ----
  const sound = createSound();
  const SOUND_KEY = `${SAVE_KEY}-sound`;
  sound.setEnabled(localStorage.getItem(SOUND_KEY) !== 'off');
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => sound.unlock(), { capture: true, passive: true });
  const showSound = () => {
    $('soundBtn').classList.toggle('off', !sound.enabled);
    $('soundBtn').setAttribute('aria-pressed', String(sound.enabled));
  };
  $('soundBtn').onclick = () => {
    sound.setEnabled(!sound.enabled);
    try { localStorage.setItem(SOUND_KEY, sound.enabled ? 'on' : 'off'); } catch { /* private mode */ }
    sound.unlock();
    showSound();
    $('soundBtn').blur();
  };
  showSound();

  // ---- Size ----
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  window.addEventListener('resize', resize);
  resize();
  const pad = () => opts.pad?.(W, H) ?? { top: W < 560 ? 96 : 84, bottom: W < 560 ? 30 : 24 };

  // ---- The round ----
  const asLevel = (v) => Math.max(0, Math.min(R.LEVELS.length - 1, Number(v) || 0));
  const game = {
    level: asLevel(params.get('level')),
    tries: 0,
    round: null,
    playing: false,
    paused: false,
    demo: params.has('demo'),
    embedded,
    sound,
    canvas,
    get W() { return W; },
    get H() { return H; },
    pad,
    canPlay: () => game.playing && !game.paused && !game.demo && game.round.phase !== 'done' && $('intro').hidden && $('end').hidden,
    flush: () => { for (const e of R.takeEvents(game.round)) handle(e); },
    status,
    hud,
    start,
  };
  game.round = R.newRound(game.level, 1);
  let endAt = 0;
  let result = null;

  function start(i = game.level) {
    if (i !== game.level) game.tries = 0;
    game.level = i;
    game.tries++;
    game.round = R.newRound(game.level, game.tries + Math.floor(Math.random() * 1000));
    scene.reset();
    game.playing = true;
    game.paused = false;
    endAt = 0;
    result = null;
    $('intro').hidden = true;
    $('end').hidden = true;
    status(game.round.level.say, 3600);
    hud();
  }

  function showLevels() {
    const going = game.playing && game.round.phase !== 'done';
    game.paused = true;
    if (embedded) {
      $('levels').hidden = true;
      $('startBtn').hidden = false;
      $('startBtn').textContent = going ? 'Keep playing' : `Let's play! (${game.round.level.name})`;
      $('end').hidden = true;
      $('intro').hidden = false;
      return;
    }
    $('startBtn').hidden = !going;
    $('startBtn').textContent = 'Keep playing';
    const buttons = R.LEVELS.map((L, i) => {
      const b = document.createElement('button');
      b.className = 'lv';
      b.type = 'button';
      b.disabled = !unlocked(i);
      const best = progress.best[i] ?? 0;
      const name = document.createElement('b');
      name.textContent = `${i + 1}. ${L.name}`;
      const blurb = document.createElement('span');
      blurb.textContent = b.disabled ? '🔒 Finish the one before' : L.blurb ?? '';
      const stars = document.createElement('div');
      stars.className = 'stars';
      stars.textContent = '★'.repeat(best) + '☆'.repeat(3 - best);
      b.append(name, blurb, stars);
      b.onclick = () => start(i);
      return b;
    });
    $('levels').replaceChildren(...buttons);
    $('end').hidden = true;
    $('intro').hidden = false;
  }
  $('levelsBtn').onclick = showLevels;
  $('startBtn').onclick = () => {
    if ($('startBtn').textContent === 'Keep playing') { $('intro').hidden = true; game.paused = false; } else start(game.level);
  };
  const leave = () => backToFarm(result ?? { won: false, stars: 0, level: game.level });
  $('toFarmBtn').onclick = leave;
  if (embedded) {
    document.body.classList.add('embedded');
    for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
    $('toFarmBtn').hidden = false;
    $('homeBtn').removeAttribute('href');
    $('homeBtn').onclick = (e) => { e.preventDefault(); leave(); };
    const island = params.get('island');
    if (island && opts.embedTitle) document.title = opts.embedTitle(island);
  }
  $('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
  $('againBtn').onclick = () => start(game.level);
  $('nextBtn').onclick = () => start(Math.min(R.LEVELS.length - 1, game.level + 1));

  // ---- HUD ----
  let statusTimer = 0;
  function status(text, ms = 2200) {
    $('status').textContent = text;
    $('status').classList.remove('fade');
    clearTimeout(statusTimer);
    if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
  }
  function hud() {
    const s = game.round;
    const h = opts.hud(s);
    h.stats.forEach((t, i) => { const el = $(`stat${i}`); if (el) el.textContent = t; });
    const stars = s.phase === 'done' ? s.stars : h.stars ?? 3;
    $('hearts').innerHTML = '⭐'.repeat(stars) + `<i>${'⭐'.repeat(3 - stars)}</i>`;
    $('lvlName').textContent = `${s.index + 1}. ${s.level.name}`;
    $('sub').textContent = h.sub;
    const k = Math.max(0, Math.min(1, h.k ?? 0));
    $('barFill').style.width = `${k * 100}%`;
    $('barBall').style.left = `${k * 100}%`;
  }

  // ---- Events ----
  function handle(e) {
    scene.onEvent(e, game.round);
    const snd = opts.sounds?.[e.type];
    const name = typeof snd === 'function' ? snd(e) : snd;
    if (name) sound.play(name);
    opts.onEvent?.(e, game);
    if (e.type === 'done') finish(e);
  }

  function finish(e) {
    const stars = Math.max(1, Math.min(3, e.stars || 1));
    result = { won: true, stars, level: game.level };
    if (!embedded && stars > (progress.best[game.level] ?? 0)) {
      progress.best[game.level] = stars;
      saveProgress();
    }
    setTimeout(() => sound.play('fanfare'), 300);
    const t = opts.endText(e, embedded);
    $('endTitle').textContent = t.title;
    $('endStars').innerHTML = `${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i>`;
    $('endLine').textContent = t.line + (embedded ? ' Your farm gets a reward!' : '');
    $('againBtn').hidden = embedded;
    $('nextBtn').hidden = embedded || game.level >= R.LEVELS.length - 1;
    endAt = performance.now() + 1500;
  }

  // ---- Keys ----
  window.addEventListener('keydown', (e) => {
    if (!$('intro').hidden) {
      if (e.key === 'Enter' && !$('startBtn').hidden) { $('startBtn').click(); e.preventDefault(); }
      return;
    }
    if (!$('end').hidden) {
      if (e.key === 'Enter' || e.key === ' ') {
        (!$('nextBtn').hidden ? $('nextBtn') : !$('againBtn').hidden ? $('againBtn') : $('toFarmBtn')).click();
        e.preventDefault();
      }
      return;
    }
    if (e.key === 'p' || e.key === 'P') {
      if (game.round.phase === 'done') return;
      game.paused = !game.paused;
      status(game.paused ? 'Paused. Press P to go on' : 'Go!', game.paused ? 0 : 900);
    } else if (e.key === 'Escape') showLevels();
    else if (!opts.keys?.(e, game)) return;
    game.flush();
    e.preventDefault();
  });
  opts.setup?.(game);

  // ---- Loop ----
  let last = performance.now();
  let hudAt = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const running = game.playing && !game.paused && document.visibilityState === 'visible' && $('intro').hidden;
    if (running && game.round.phase !== 'done') {
      if (game.demo) R.autoplay(game.round);
      opts.beforeStep?.(game, dt);
      R.step(game.round, dt);
      game.flush();
      if (now - hudAt > 150) { hudAt = now; hud(); }
    }
    scene.update(running || game.round.phase === 'done' ? dt : 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.draw(ctx, game.round, W, H, now, pad());
    if (endAt && now >= endAt) {
      endAt = 0;
      hud();
      $('end').hidden = false;
    }
    requestAnimationFrame(frame);
  }
  hud();
  showLevels();
  if ((params.has('play') || game.demo) && !embedded) start(game.level);
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    if (document.hidden && game.playing && game.round.phase !== 'done' && !game.paused) { game.paused = true; status('Paused. Press P to go on', 0); }
  });

  // For screenshots and trying things out.
  window[key] = {
    R, scene, game, start,
    get round() { return game.round; },
    set demo(on) { game.demo = on; },
    /** Jump ahead with the robot player, without drawing. */
    skip(secs) { for (let i = 0; i < secs * 60 && game.round.phase !== 'done'; i++) { R.autoplay(game.round); R.step(game.round, 1 / 60); game.flush(); } hud(); },
  };
  installTouchText();
  return game;
}
