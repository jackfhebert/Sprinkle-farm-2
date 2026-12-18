// Storm Song: the rules (no DOM). A copy-the-tune game. The Lollipop
// Lightning Storm sings: each cloud has its own note and colour. The storm
// plays a tune, lighting its clouds one by one; then you play it back by
// clicking the clouds in the same order. Get it right and the tune grows by
// one note, until the song is long enough (L.len) and the storm rains
// happily instead.
//
// No losing: a wrong note just has the storm sing the tune again, and you
// try again. Stars go by wrong notes: none 3 stars, up to two 2, else 1.
//
// The world is W x H units (x right, y down); clouds sit in it, and
// cloudAt() says which one a click is on. Levels add clouds, speed, clouds
// that drift about, a quiet storm (lights, no sound) and long songs.
//
// The last five levels bend what a copy-the-tune game is:
//   back    play it backwards: last note first.
//   duet    you start: play any note, the storm copies you and adds one,
//           you copy that and add one... take turns building the song.
//   mirror  a mirror runs down the sky: click the cloud on the other side
//           from the one that lit up.
//   draw    clouds in a ring: the tune draws a picture in lightning, line
//           by line. Draw it back (drag from cloud to cloud, or click).
//   chord   two clouds sing at once: click both (any order).

export const W = 12;
export const H = 7;
export const CLOUD_R = 0.95;          // a click this near a cloud's middle is on it
export const NOTES = 9;               // note0..note8 (sound.js)

export const LEVELS = [
  { name: 'Two Clouds', clouds: 2, len: 3, beat: 0.9, say: 'Watch the clouds sing, then click them the same!' },
  { name: 'Three Clouds', clouds: 3, len: 4, beat: 0.85, say: 'Three clouds now. Copy the song!' },
  { name: 'Four Clouds', clouds: 4, len: 5, beat: 0.8, say: 'Four clouds, four notes.' },
  { name: 'Faster', clouds: 4, len: 5, start: 2, beat: 0.6, say: 'The storm sings faster!' },
  { name: 'Five Clouds', clouds: 5, len: 6, start: 2, beat: 0.75, say: 'Five clouds to listen to.' },
  { name: 'Moving Clouds', clouds: 4, len: 5, start: 2, beat: 0.8, drift: 0.7, say: 'The clouds drift about. Keep your eye on them!' },
  { name: 'Quiet Storm', clouds: 4, len: 5, start: 2, beat: 0.8, quiet: true, say: 'Shh! This storm only lights up. Watch closely.' },
  { name: 'Long Song', clouds: 4, len: 8, start: 5, beat: 0.7, say: 'A long song! It starts with five notes.' },
  { name: 'Six Clouds', clouds: 6, len: 6, start: 2, beat: 0.75, drift: 0.5, say: 'Six clouds, drifting.' },
  { name: 'Big Storm', clouds: 6, len: 7, start: 3, beat: 0.6, drift: 0.8, say: 'The big storm! Fast, drifting, and long.' },
  // ---- The weird ones ----
  { name: 'Backwards', clouds: 4, len: 5, start: 2, beat: 0.8, back: true, say: 'Play it backwards: the last note first!' },
  { name: 'Duet', clouds: 5, len: 7, beat: 0.75, duet: true, say: 'You start! Then the storm adds a note, then you...' },
  { name: 'Mirror Sky', clouds: 4, len: 5, start: 2, beat: 0.85, mirror: true, say: 'Click the cloud on the other side of the mirror!' },
  { name: 'Sky Drawing', clouds: 8, len: 9, start: 3, growBy: 2, beat: 0.7, draw: true, say: 'The storm draws a star. Draw it back, cloud to cloud!' },
  { name: 'Two at Once', clouds: 5, len: 4, start: 1, beat: 0.95, chord: true, say: 'Two clouds sing at once. Click both!' },
];

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A star drawn in one line round a ring of eight clouds (Sky Drawing).
const STAR = [0, 3, 6, 1, 4, 7, 2, 5, 0];

// ---- Making a level ------------------------------------------------------------------------------------

/** Where the clouds sit (before any drifting). */
function layout(L) {
  const n = L.clouds;
  if (L.draw) {
    return Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return { x: W / 2 + Math.cos(a) * 2.7, y: H / 2 + 0.35 + Math.sin(a) * 2.45 };
    });
  }
  if (n === 6) {
    return Array.from({ length: n }, (_, i) => ({ x: ((i % 3) + 0.5) * (W / 3), y: i < 3 ? 2.6 : 5.1 }));
  }
  // one gently curved row
  return Array.from({ length: n }, (_, i) => {
    const q = (i + 0.5) / n;
    return { x: 1 + q * (W - 2), y: 3.4 + Math.sin(q * Math.PI) * -0.8 + (n === 2 ? 0.3 : 0) };
  });
}

export function newRound(index, tries = 1, opts = {}) {
  const L = opts.level ?? LEVELS[index];
  const spots = layout(L);
  // Spread the notes over the scale, low on the left to high on the right.
  const notes = spots.map((_, i) => (L.clouds === 1 ? 4 : Math.round((i / Math.max(1, L.clouds - 1)) * (NOTES - 1))));
  const s = {
    index, tries, level: L, t: 0, phase: 'intro', wait: 1.1,
    clouds: spots.map((p, i) => ({ id: i, bx: p.x, by: p.y, x: p.x, y: p.y, note: L.draw ? (STAR.indexOf(i) * 2) % NOTES : notes[i] })),
    tune: [], step: 0, got: [], heard: [], mistakes: 0, songs: 0,
    lit: [], litK: 0, events: [], botT: 0,
    rand: rng((opts.seed ?? 4000 + index * 53) + tries * 7919),
  };
  if (!L.duet) {
    for (let i = 0; i < (L.start ?? 1); i++) grow(s);
  }
  return s;
}

/** Add one step to the tune: one cloud (two for chords). */
function grow(s) {
  const L = s.level;
  if (L.draw) { s.tune.push([STAR[s.tune.length]]); return; }
  const n = L.clouds;
  const pickOne = (not = []) => {
    // not the same cloud three times running, and not one already in this step
    const prev = s.tune.slice(-2).map((st) => st[0]);
    for (let k = 0; k < 20; k++) {
      const c = Math.floor(s.rand() * n);
      if (not.includes(c)) continue;
      if (prev.length === 2 && prev[0] === c && prev[1] === c) continue;
      return c;
    }
    return (not[0] ?? 0) === 0 ? 1 : 0;
  };
  const a = pickOne();
  s.tune.push(L.chord ? [a, pickOne([a])].sort((x, y) => x - y) : [a]);
}

// ---- Events ------------------------------------------------------------------------------------------------------

const ev = (s, e) => s.events.push(e);
export function takeEvents(s) {
  const out = s.events;
  s.events = [];
  return out;
}

// ---- What to click -------------------------------------------------------------------------------------------

/** The steps you're to play back, in order (backwards; mirrored). */
export function wanted(s) {
  const L = s.level;
  let steps = s.tune;
  if (L.back) steps = [...steps].reverse();
  if (L.mirror) steps = steps.map((st) => st.map((c) => L.clouds - 1 - c));
  return steps;
}

/** Which cloud (id) is at (x, y), or -1. */
export function cloudAt(s, x, y) {
  let best = -1, bd = CLOUD_R;
  for (const c of s.clouds) {
    const d = Math.hypot(c.x - x, (c.y - y) * 1.15);
    if (d < bd) { bd = d; best = c.id; }
  }
  return best;
}

/** Click a cloud: sing its note, and check it against the tune. */
export function tap(s, id) {
  if (s.phase !== 'listen') return false;
  const L = s.level;
  const c = s.clouds[id];
  if (!c) return false;
  const want = wanted(s);
  // Duet: once you've played the song so far, your next note adds to it.
  if (L.duet && s.step >= want.length) {
    s.tune.push([id]);
    s.heard.push(id);
    ev(s, { type: 'note', cloud: id, note: c.note, by: 'you' });
    ev(s, { type: 'add', cloud: id, len: s.tune.length });
    return songDone(s);
  }
  const step = want[s.step];
  if (!step.includes(id) || s.got.includes(id)) {
    // Wrong: no harm done, the storm sings it again.
    s.mistakes++;
    s.phase = 'oops';
    s.wait = 1.3;
    s.got = [];
    ev(s, { type: 'note', cloud: id, note: c.note, by: 'you', wrong: true });
    ev(s, { type: 'oops', cloud: id, want: step, mistakes: s.mistakes });
    return true;
  }
  s.got.push(id);
  s.heard.push(id);
  ev(s, { type: 'note', cloud: id, note: c.note, by: 'you' });
  if (s.got.length < step.length) return true;
  s.got = [];
  s.step++;
  if (s.step < want.length) return true;
  if (L.duet) { ev(s, { type: 'yourNote' }); return true; }
  return songDone(s);
}

/** A whole song played back right: grow it, or (long enough) finish. */
function songDone(s) {
  const L = s.level;
  s.songs++;
  if (s.tune.length >= L.len) return finish(s);
  s.phase = 'yay';
  s.wait = 0.9;
  ev(s, { type: 'good', songs: s.songs, len: s.tune.length });
  return true;
}

// ---- Each tick ---------------------------------------------------------------------------------------------

/** Start the storm singing (the tune so far). */
function sing(s) {
  s.phase = 'show';
  s.showAt = 0;
  s.shown = -1;
  s.lit = [];
  s.heard = [];
}

export function step(s, dt) {
  if (s.phase === 'done') return;
  if (s.t === 0) ev(s, { type: 'go' });
  s.t += dt;
  const L = s.level;
  if (L.drift) {
    for (const c of s.clouds) {
      c.x = c.bx + Math.sin(s.t * 0.45 * L.drift + c.id * 1.9) * 0.75 * L.drift;
      c.y = c.by + Math.cos(s.t * 0.38 * L.drift + c.id * 1.3) * 0.45 * L.drift;
    }
  }
  if (s.phase === 'intro' || s.phase === 'yay' || s.phase === 'oops') {
    s.wait -= dt;
    if (s.wait > 0) return;
    if (L.duet && !s.tune.length) {
      // the duet starts with you
      s.phase = 'listen';
      s.step = 0;
      ev(s, { type: 'listen', first: true });
      return;
    }
    if (s.phase === 'yay') for (let k = 0; k < (L.growBy ?? 1) && s.tune.length < L.len; k++) grow(s);
    sing(s);
    ev(s, { type: 'sing', len: s.tune.length });
    return;
  }
  if (s.phase === 'show') {
    // Each step: lit for most of a beat, then a little gap.
    s.showAt += dt;
    const i = Math.floor(s.showAt / L.beat);
    const inBeat = s.showAt - i * L.beat;
    if (i >= s.tune.length) {
      s.lit = [];
      if (s.showAt >= s.tune.length * L.beat + 0.15) {
        s.phase = 'listen';
        s.step = 0;
        s.got = [];
        s.heard = [];
        ev(s, { type: 'listen' });
      }
      return;
    }
    if (i !== s.shown) {
      s.shown = i;
      for (const id of s.tune[i]) ev(s, { type: 'note', cloud: id, note: s.clouds[id].note, by: 'storm', quiet: !!L.quiet, i });
    }
    s.lit = inBeat < L.beat * 0.68 ? s.tune[i] : [];
    s.litK = inBeat / (L.beat * 0.68);
  }
}

// ---- The end -------------------------------------------------------------------------------------------------

function finish(s) {
  s.phase = 'done';
  s.lit = [];
  ev(s, { type: 'done', won: true, stars: starsNow(s), mistakes: s.mistakes, len: s.tune.length, t: s.t });
  return true;
}

/** Stars: by wrong notes. */
export function starsNow(s) {
  return s.mistakes === 0 ? 3 : s.mistakes <= 2 ? 2 : 1;
}

/** How far along (0..1), for the HUD. */
export function progress(s) {
  const L = s.level;
  if (s.phase === 'done') return 1;
  if (L.duet) return Math.min(1, s.tune.length / L.len);
  const start = L.start ?? 1;
  return Math.min(1, (s.tune.length - start) / (L.len - start + (L.growBy ?? 1)));
}

/** Songs to play back in all (for the HUD: "Song 2 of 4"). */
export function songsInAll(s) {
  const L = s.level;
  return L.duet ? Math.ceil(L.len / 2) : Math.ceil((L.len - (L.start ?? 1)) / (L.growBy ?? 1)) + 1;
}

// ---- The robot player -----------------------------------------------------------------------------------------
// Plays the tune back right, a note every so often (in the duet, adds a
// note of its own), and now and then (opts.slip) gets one wrong.

export function autoplay(s, dt = 1 / 60, opts = {}) {
  if (s.phase !== 'listen') { s.botT = 0.35; return; }
  s.botT -= dt;
  if (s.botT > 0) return;
  s.botT = 0.3;
  const want = wanted(s);
  if (s.level.duet && s.step >= want.length) { tap(s, Math.floor(s.rand() * s.level.clouds)); return; }
  const step = want[s.step];
  if (opts.slip && s.rand() < opts.slip) { tap(s, step.includes(0) ? 1 : 0); return; }
  tap(s, step.find((c) => !s.got.includes(c)));
}
