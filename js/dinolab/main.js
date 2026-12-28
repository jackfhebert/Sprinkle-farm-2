// Dino Dash prototype page: loop, input, sound and HUD.
import * as D from './round.js';
import { gauges, boostCart, TANK } from './coaster.js';
import { createScene } from './scene.js';
import { createSound } from '../game/sound.js';
import { APP_VERSION } from '../version.js';
import { installTouchText } from '../touchtext.js';

const $ = (id) => document.getElementById(id);
const canvas = $('field');
const ctx = canvas.getContext('2d');
const scene = createScene();
$('ver').textContent = `v${APP_VERSION}`;
for (const ev of ['contextmenu', 'dragstart', 'selectstart']) document.addEventListener(ev, (e) => e.preventDefault());

const params = new URLSearchParams(location.search);
// Embedded in the farm (play.html opens us in a frame when the Dino Egg
// hatches): one level, then "Back to the farm" hands the result to the
// farm, which pays. Standalone, it's the free-play page.
const embedded = params.has('embed') && window.parent !== window;
function backToFarm(res) {
  window.parent.postMessage({ type: 'dino-done', ...res }, location.origin);
}

// ---- Progress ------------------------------------------------------------------------------------

const SAVE_KEY = 'sprinkle-dino-lab';
function loadProgress() {
  try { return { best: [], endless: 0, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { return { best: [], endless: 0 }; }
}
let progress = loadProgress();
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
const unlocked = (i) => i === 0 || (progress.best[i - 1] ?? 0) > 0 || params.has('all');

// ---- Sound -----------------------------------------------------------------------------------------

const sound = createSound();
const SOUND_KEY = 'sprinkle-dino-lab-sound';
sound.setEnabled(localStorage.getItem(SOUND_KEY) !== 'off');
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => sound.unlock(), { capture: true, passive: true });
function showSound() {
  $('soundBtn').classList.toggle('off', !sound.enabled);
  $('soundBtn').setAttribute('aria-pressed', String(sound.enabled));
}
$('soundBtn').onclick = () => {
  sound.setEnabled(!sound.enabled);
  try { localStorage.setItem(SOUND_KEY, sound.enabled ? 'on' : 'off'); } catch { /* private mode */ }
  sound.unlock();
  showSound();
  $('soundBtn').blur();
};
showSound();
const SOUND_FOR = { jump: 'tick', jump2: 'whistle', candy: 'pop', golden: 'golden', finish: 'fanfare', tired: 'sneak', roll: 'rustle',
  flip: 'whistle', rewind: 'wind', through: 'yip', hole: 'giggle', spring: 'unlock', turn: 'rustle',
  ski: 'whistle', swim: 'splash', bubble: 'pop', balloon: 'unlock', magnet: 'golden', umbrella: 'rustle', bubblePop: 'pop', stomp: 'boom', pillow: 'giggle', grow: 'unlock', boing: 'step', mama: 'yip', loopIn: 'whistle', loopOut: 'giggle', rollback: 'sneak', push: 'unlock',
  boost: 'splash', strip: 'splash', flag: 'golden', count: 'tick', fire: 'boom', shotDown: 'step', bounce: 'step', aim: 'unlock', bubbleBack: 'pop', bubbleOver: 'pop', go: 'pop' };

// ---- Size -------------------------------------------------------------------------------------------

let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
}
window.addEventListener('resize', resize);
resize();
const pad = () => ({ top: W < 560 ? 64 : 72, bottom: (W < 560 ? 76 : 86) + 28 });

// ---- The run ----------------------------------------------------------------------------------------

let level = params.get('level') === 'endless' ? 'endless' : Math.max(0, Math.min(D.LEVELS.length - 1, Number(params.get('level')) || 0));
let round = D.newRound(level);
let ready = true;   // waiting for the first tap
let paused = true;
let endAt = 0;
let result = null;
let demo = params.has('demo');

function start(i = level) {
  level = i;
  round = D.newRound(level);
  scene.reset();
  ready = true;
  paused = false;
  endAt = 0;
  result = null;
  document.body.classList.toggle('coaster', !!round.coaster);
  document.body.classList.toggle('boosts', !!round.boost);
  $('duckBtn').innerHTML = round.boost ? '<span>⚡</span>Boost' : '<span>⬇</span>Duck';
  $('duckBtn').setAttribute('aria-label', round.boost ? 'Boost' : 'Duck (hold)');
  $('gauges').hidden = !round.coaster;
  showGauges();
  $('intro').hidden = true;
  $('end').hidden = true;
  $('tapGo').hidden = false;
  $('tapGo').textContent = round.coaster ? 'Tap to ride!' : 'Tap to run!';
  status(H > W * 1.2 ? 'Tip: turn your phone sideways to see further' : round.level.say, 3500);
  hud();
}

/** The coaster's two tubes, and the line across them for the total. */
function showGauges() {
  if (!round.coaster) return;
  const g = gauges(round);
  $('kinFill').style.height = `${g.kinetic * 100}%`;
  $('potFill').style.height = `${g.potential * 100}%`;
  $('heatFill').style.height = `${g.heat * 100}%`;
  $('totLine').style.bottom = `${g.total * 100}%`;
  $('hillLine').hidden = g.hill == null;
  if (g.hill != null) $('hillLine').style.bottom = `${g.hill * 100}%`;
  $('hillLine').classList.toggle('ok', g.enough);
  if (!round.boost) return;
  [...$('tank').children].forEach((b, i) => b.style.setProperty('--full', `${Math.max(0, Math.min(1, round.fizz - i)) * 100}%`));
  $('tank').setAttribute('aria-label', `${Math.floor(round.fizz)} of ${TANK} boosts`);
  $('duckBtn').classList.toggle('empty', round.fizz < 1);
}

function go() {
  ready = false;
  $('tapGo').hidden = true;
}

const BLURBS = ['Jump the gumdrops.', 'Puddles too.', 'Duck the lollipops!', 'Jump high!', 'Everything, fast!',
  'Rolling gumballs!', 'Two at once!', 'Bouncy marshmallows!', 'Big ponds!', 'Super fast, at night!',
  'Soft clocks. Slow, then fast.', 'A mirror dino upstairs.', 'Floaty jumps, rock to rock.', 'The floor keeps the beat.', 'All four paintings!',
  'Into a candy cave!', 'Run on the ceiling!', 'Up the screen and round!', 'Bumps go back in time.', 'Holes, bends, turn around!',
  'Snowmen and snowy hills.', 'Slide on the ice!', 'Rolling snowballs!', 'Duck through igloos.', 'Fly off ski jumps!',
  'Swim under the sea.', 'Over or under the fish.', 'Bobbing jellyfish.', 'Ride a bubble!', 'Currents push you!',
  'Floaty moon jumps.', 'Flip-over planets.', 'Loop round the moon!', 'Meteors land!', 'Float in space.',
  'Run the wrong way!', 'Things hide from you!', 'A twin upstairs.', 'Big dino, tiny dino.', 'Bouncy! Duck to stop.',
  'Shadow puppets!', 'Pop-up book!', 'Stomp it all flat!', 'Bumps go flump.', 'The world tips!',
  'Race Mama Dino!', 'Be the egg!', 'Snow, sea, space!', 'All the odd rules!', 'Home to the nest!',
  'Boing, boing, boing!', 'Whizz along!', 'Up and away!', 'Jump, jump!', 'All the candy!',
  'Whoosh!', 'Glide right over!', 'Follow the fireflies.', 'Splish splash!', 'Hill to hill.',
  'Loops and hills!', 'Towers and time.', 'Lights in the sea.', 'Everything\'s odd!', 'The biggest run!',
  'Ride a roller coaster!', 'Three big loops!', 'Boost up the hills!', 'So many loops!', 'Hop over the gaps!', 'Zoom, then hop!',
  'Loop, then hop!', 'Fired from a cannon!', 'Up in the clouds!', 'The biggest one!',
  'Float over the Moon!', 'Heavy, heavy hops!', 'You aim it!', 'Aim high, aim low!', 'Cannons on the Moon!'];
function showLevels() {
  paused = true;
  if (embedded) {
    $('levels').hidden = true;
    $('startBtn').hidden = false;
    $('startBtn').textContent = `Let's go! (${round.level.name})`;
    $('end').hidden = true;
    $('intro').hidden = false;
    return;
  }
  $('startBtn').hidden = ready || round.phase !== 'run';
  $('startBtn').textContent = 'Keep running';
  const buttons = D.LEVELS.map((L, i) => {
    const b = document.createElement('button');
    b.className = 'lv';
    b.type = 'button';
    b.disabled = !unlocked(i);
    const best = progress.best[i] ?? 0;
    b.innerHTML = `<b>${i + 1}. ${L.name}</b><span>${b.disabled ? '🔒 Finish the one before' : BLURBS[i]}</span><div class="stars">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</div>`;
    b.onclick = () => start(i);
    return b;
  });
  const e = document.createElement('button');
  e.className = 'lv endless';
  e.type = 'button';
  e.disabled = !unlocked(1);
  e.innerHTML = `<b>∞ Endless</b><span>${e.disabled ? '🔒 Finish level 1' : 'Faster and faster!'}</span><div class="stars">${progress.endless ? `Best ${progress.endless}` : '&nbsp;'}</div>`;
  e.onclick = () => start('endless');
  $('levels').replaceChildren(...buttons, e);
  $('end').hidden = true;
  $('intro').hidden = false;
}
$('levelsBtn').onclick = showLevels;
$('startBtn').onclick = () => {
  if (!ready && round.phase === 'run' && !embedded) { $('intro').hidden = true; paused = false; } else start(level);
};
$('toFarmBtn').onclick = () => backToFarm(result ?? { won: false, why: 'left', stars: 0, level });
if (embedded) {
  document.body.classList.add('embedded');
  for (const id of ['levelsBtn', 'nextBtn']) $(id).hidden = true;
  $('toFarmBtn').hidden = false;
  $('homeBtn').removeAttribute('href');
  $('homeBtn').onclick = (e) => { e.preventDefault(); backToFarm(result ?? { won: false, why: 'left', stars: 0, level }); };
  const island = params.get('island');
  if (island) document.title = `Dino Dash on ${island} island!`;
}
$('helpBtn').onclick = () => { if ($('end').hidden) showLevels(); $('helpBtn').blur(); };
$('againBtn').onclick = () => start(level);
$('nextBtn').onclick = () => start(level === 'endless' ? 'endless' : level + 1);

// ---- HUD ----------------------------------------------------------------------------------------------------

let statusTimer = 0;
function status(text, ms = 2200) {
  $('status').textContent = text;
  $('status').classList.remove('fade');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => $('status').classList.add('fade'), ms);
}

function hud() {
  const s = round;
  $('hearts').innerHTML = '❤️'.repeat(Math.max(0, s.hearts)) + `<i>${'❤️'.repeat(D.HEARTS - Math.max(0, s.hearts))}</i>`;
  $('candyNum').textContent = s.got;
  // The big button does what a tap does here: jump, flip or pop.
  const mode = D.modeAt(s.level, s.x);
  const [icon, word] = mode === 'flip' ? ['⇅', 'Flip'] : mode === 'swim' ? ['⬆', 'Swim'] : ['⬆', s.wait?.aim ? 'Fire!' : s.coaster ? 'Hop' : 'Jump'];
  if ($('jumpBtn').textContent !== icon + word) { $('jumpBtn').innerHTML = `<span>${icon}</span>${word}`; $('jumpBtn').setAttribute('aria-label', word); }
  $('lvlName').textContent = s.endless ? 'Endless Run' : `${s.index + 1}. ${s.level.name}`;
  $('bar').hidden = s.endless;
  $('distLine').hidden = !s.endless;
  if (s.endless) $('distLine').textContent = `${D.metres(s)} m · best ${progress.endless}`;
  else {
    const k = Math.min(1, s.x / s.level.length);
    $('barFill').style.width = `${k * 100}%`;
    $('barDino').style.left = `${k * 100}%`;
  }
}

// ---- Events ----------------------------------------------------------------------------------------------------

function handle(e) {
  scene.onEvent(e);
  const name = e.type === 'bump' ? (e.kind === 'puddle' || e.kind === 'pond' ? 'splash' : e.kind === 'gap' ? 'yip' : 'crunch') : SOUND_FOR[e.type];
  if (name) sound.play(name);
  if (e.type === 'bump') {
    // In a painting, the tip names its things (and the mirror dino's).
    const ART_TIPS = {
      melt: { gumdrop: 'Jump the soft clocks!', tall: 'A tall clock tree! Jump early, or twice', lolly: 'Duck the flying watches!', puddle: 'Jump the melted clocks!' },
      mirror: { gumdrop: 'Jump the pumpkins!', tall: 'Two pumpkins! Jump early, or twice', lolly: 'Duck the spotty balls!' },
      float: { gumdrop: 'Jump the hats!', lolly: 'Duck the apples!', marsh: 'Apples bob: jump low, duck high!', gap: 'Float over the gaps: jump at the edge' },
      beat: { gumdrop: 'Jump the blocks!', tall: 'Tall blocks! Jump early, or twice', lolly: 'Duck the flying blocks!', marsh: 'Hopping block: jump low, duck high!', gap: 'Blocks come and go: jump when one is gone' },
    };
    let tip = ART_TIPS[e.art]?.[e.kind] ?? { gumdrop: 'Jump the gumdrops!', tall: 'Tall one! Jump early, or jump twice', puddle: 'Jump the puddles!', lolly: 'Hold Duck for the lollipops!', drip: 'Duck under the candy drips!',
      gumball: 'Gumballs roll at you: jump early!', marsh: 'Jump it low, duck it high!', pond: 'Big pond! Jump at the edge, or twice', gap: 'Boing! Jump at the edge of a gap',
      snowman: 'Snowmen are tall: jump early!', snowball: 'Snowballs roll at you: jump early!', igloo: 'Hold Duck all the way through the igloo!',
      coral: 'Swim up over the coral!', kelp: 'Tall seaweed: swim up high!', fish: 'Swim over the fish, or under!', jelly: 'Watch the jellyfish bob!',
      rock: 'Float over or under the space rocks!', meteor: 'Jump the meteors!', crop: 'Hop over the crops!', tower: 'Towers need two jumps!' }[e.kind];
    if (e.sky) tip = `The mirror dino bumped! ${tip}`;
    if (e.mode === 'flip') tip = 'Tap to flip away from it!';
    status(e.hearts === 1 ? `${tip} Last heart!` : tip, 1800);
  }
  if (e.type === 'golden') status('A golden egg! +5', 1400);
  if (e.type === 'rewind') status('Whoosh! Back in time. Try that again!', 1800);
  if (e.type === 'through') status('Phew! Through you go.', 1200);
  if (e.type === 'hole') status('Down the hole! A candy cave!', 1600);
  if (e.type === 'turn') status(e.back ? 'Turn around! Back the other way!' : 'Round the bend!', 1400);
  if (e.type === 'flip' && round.flip && round.t < 6) status('Upside down!', 900);
  if (e.type === 'ski') status('Whoosh! Up and over!', 1200);
  if (e.type === 'balloon') status('Balloons! Up and away!', 1400);
  if (e.type === 'magnet') status('Magnet! The candy comes to you!', 1600);
  if (e.type === 'bubble') status('A bubble ride! Wheee!', 1400);
  if (e.type === 'stomp' && round.stomps === 1) status('Stomp! Big dinos squash candy. Hop the crops!', 2400);
  if (e.type === 'pillow') status('Flump! It turned into a pillow.', 1400);
  if (e.type === 'rollback') status(e.fizz ? 'Not enough energy! Your fizz is full: tap Boost!' : 'Not enough energy! Rolling back...', 2200);
  if (e.type === 'flag') status('A flag! Your spot is saved.', 1400);
  if (e.type === 'bubbleBack' && !round.bubble?.cannon) status('Back to the flag! Hop at the edge of the gap.', 2200);
  if (e.type === 'aim') status('Tap to fire when the aim looks right!', 2600);
  if (e.type === 'aimMiss') status(e.steep ? 'Too steep! It went up, not along. Aim lower.' : 'Too flat! It fell too soon. Aim higher.', 2800);
  if (e.type === 'bubbleOver') status('The bubble will take you over!', 1800);
  if (e.type === 'shotDown') status('Soft landing! Some energy turned into heat.', 1800);
  if (e.type === 'load') status('Hold tight!', 1200);
  if (e.type === 'push') status('Here comes a push!', 1400);
  if (e.type === 'loopOut') status('Loop-de-loop!', 1200);
  if (e.type === 'grow') status(e.big ? 'Big dino!' : 'Tiny dino! Lollipops fly over you.', 1400);
  if (e.type === 'mama') status(e.ahead ? 'Mama is ahead! Go go go!' : 'You\'re ahead of Mama!', 1400);
  if (e.type === 'finish' || e.type === 'tired') finish(e);
}

function finish(e) {
  const sum = D.summary(round);
  setDuck(false);
  if (round.endless) {
    const best = sum.score > (progress.endless ?? 0);
    if (best) { progress.endless = sum.score; saveProgress(); }
    result = { won: false, why: 'endless', stars: 0, level, score: sum.score };
    $('endTitle').textContent = best ? 'New best!' : 'Nap time!';
    $('endStars').innerHTML = '';
    $('endLine').textContent = `You ran ${sum.metres} m and grabbed ${sum.got} candy: ${sum.score} points.${best ? '' : ` Best: ${progress.endless}.`}`;
    $('againBtn').textContent = 'Run again';
    $('nextBtn').hidden = true;
  } else {
    result = { won: sum.won, why: e.type === 'finish' ? 'flag' : 'tired', stars: sum.stars, got: sum.got, total: sum.total, level };
    if (sum.won && !embedded) {
      progress.best[level] = Math.max(progress.best[level] ?? 0, sum.stars);
      saveProgress();
    }
    $('endTitle').textContent = sum.won ? (round.level.mama ? 'You beat Mama!' : round.level.nest ? 'Home at last!' : sum.stars === 3 ? 'Super dash!' : 'Made it!') : 'Nap time!';
    $('endStars').innerHTML = sum.won ? `${'★'.repeat(sum.stars)}<i>${'★'.repeat(3 - sum.stars)}</i>` : '';
    $('endLine').textContent = sum.won
      ? `The dino made it to the flag with ${sum.got} of ${sum.total} candy!${sum.stars < 3 ? ' Grab more for more stars.' : ''}`
      : 'The dino bumped too many things and needs a little nap. Have another go!';
    if (embedded) $('endLine').textContent += sum.won ? ' Your farm gets a reward!' : ' Nothing is lost on the farm.';
    $('againBtn').textContent = sum.won ? 'Run again' : 'Try again';
    $('againBtn').hidden = embedded && sum.won;
    $('nextBtn').hidden = embedded || !sum.won || level >= D.LEVELS.length - 1;
  }
  $('learn').hidden = !(sum.won && round.level.learn);
  $('learnText').textContent = round.level.learn ?? '';
  endAt = performance.now() + 1500;
}

// ---- Input ---------------------------------------------------------------------------------------------------------

function tapJump() {
  if (paused || !$('end').hidden) return;
  if (ready) { go(); return; }
  if (D.jump(round)) flush();
}
function setDuck(on) {
  $('duckBtn').classList.toggle('on', on);
  if (round.coaster) {
    // Boost, where there is one, sits where Duck was.
    if (!on || paused || !$('end').hidden || !round.boost) return;
    if (ready) { go(); return; }
    if (boostCart(round)) flush();
    else if (round.phase === 'run' && round.fizz < 1) status('Grab candy to fill your fizz!', 1200);
    return;
  }
  if (ready && on) go();
  D.setDuck(round, on);
  flush();
}
const flush = () => { for (const e of D.takeEvents(round)) handle(e); };

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); tapJump(); });
$('jumpBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); $('jumpBtn').classList.add('on'); tapJump(); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('jumpBtn').addEventListener(ev, () => $('jumpBtn').classList.remove('on'));
$('duckBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); $('duckBtn').setPointerCapture?.(e.pointerId); setDuck(true); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('duckBtn').addEventListener(ev, () => setDuck(false));

const JUMP_KEYS = new Set([' ', 'ArrowUp', 'w', 'W']);
const DUCK_KEYS = new Set(['ArrowDown', 's', 'S', 'b', 'B']);
window.addEventListener('keydown', (e) => {
  if (!$('intro').hidden || !$('end').hidden) {
    if (e.key === 'Enter' && !$('end').hidden && !$('againBtn').hidden) $('againBtn').click();
    return;
  }
  if (JUMP_KEYS.has(e.key)) { if (!e.repeat) tapJump(); }
  else if (DUCK_KEYS.has(e.key)) { if (!e.repeat) setDuck(true); }
  else if (e.key === 'Escape' || e.key === 'p') { showLevels(); }
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => { if (DUCK_KEYS.has(e.key)) setDuck(false); });
window.addEventListener('blur', () => setDuck(false));

// ---- Loop ------------------------------------------------------------------------------------------------------------

let last = performance.now();
let hudAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !paused && !ready && document.visibilityState === 'visible';
  if (running) {
    if (demo) D.autoplay(round);
    // Small steps, so a slow frame plays the same as a quick one.
    const n = Math.ceil(dt / (1 / 60) - 1e-6);
    for (let i = 0; i < n && round.phase === 'run'; i++) D.step(round, dt / n);
    flush();
    showGauges();
    if (now - hudAt > 100) { hudAt = now; hud(); }
  }
  scene.update(paused ? 0 : dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.draw(ctx, round, W, H, now, pad());
  if (endAt && now >= endAt) {
    endAt = 0;
    hud();
    $('end').hidden = false;
  }
  requestAnimationFrame(frame);
}
hud();
showLevels();
if (params.has('play') && !embedded) start(level);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { last = performance.now(); setDuck(false); });

// For screenshots and trying things out.
window.dino = {
  D, scene, start, go, hud,
  get round() { return round; },
  set demo(on) { demo = on; },
  /** Jump ahead: run the robot player for `secs` without drawing. */
  skip(secs) { for (let i = 0; i < secs * 60 && round.phase === 'run'; i++) { D.autoplay(round); D.step(round, 1 / 60); flush(); } hud(); },
};
installTouchText();
