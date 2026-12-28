// Sound effects (PRD v2 §8.8), synthesised with the Web Audio API: short
// oscillator and noise blips, so there are no audio files to load or license.
// Browsers block audio until a user gesture: call unlock() from one (the
// Start Farming button, or any click). Everything is a safe no-op where Web
// Audio isn't available (like the test runner).

const MAX_VOICES = 12;
/** Minimum ms between two plays of the same sound, so crowds don't drone. */
const THROTTLE = { pew: 50, step: 40, harvest: 60, plow: 60, plant: 60, ready: 400, pop: 40, tick: 30, rip: 80, blast: 80, rustle: 120, crunch: 160, wind: 1500, thunder: 6000, whistle: 200, giggle: 300, boom: 90, splash: 90, crystal: 120 };

export function createSound() {
  let ctx = null;
  let master = null;
  let enabled = true;
  let voices = 0;
  let combo = 0, comboAt = 0;
  let stepNote = 73; // the invaders' four-note march
  const last = {};
  // Recorded sounds (a page asks for them with useRecorded): the files for
  // each name, and once fetched and decoded, their buffers.
  const recorded = {};
  const buffers = {};
  const loops = {};

  function unlock() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    try {
      if (!ctx) {
        // iPhone/iPad: Web Audio is silenced by the ring/silent switch
        // unless the page asks for "playback" audio (Safari 17+).
        try { if (globalThis.navigator?.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
        fetchRecorded();
      }
      if (ctx.state !== 'running') {
        // 'suspended' before the first gesture, 'interrupted' on iOS after
        // a call or app switch. resume() only works inside a gesture, and
        // older Safari also needs a sound started in that same gesture.
        ctx.resume?.();
        const blip = ctx.createBufferSource();
        blip.buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
        blip.connect(ctx.destination);
        blip.start(0);
      }
    } catch { /* audio stays off */ }
  }

  function fetchRecorded() {
    if (!ctx || typeof fetch !== 'function') return;
    for (const [name, { urls }] of Object.entries(recorded)) {
      if (buffers[name]) continue;
      buffers[name] = [];
      for (const url of urls) {
        fetch(url)
          .then((r) => r.arrayBuffer())
          .then((b) => new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); p?.catch?.(no); }))
          .then((buf) => buffers[name].push(buf))
          .catch(() => { /* not loaded: stays made in code, or quiet */ });
      }
    }
  }

  const between = (a, b) => a + Math.random() * (b - a);

  /** Send a node to the speakers from somewhere left or right (-1..1). */
  function panned(node, pan) {
    if (!ctx.createStereoPanner) return node.connect(master);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    return node.connect(p).connect(master);
  }

  /** One recorded buffer, once through, a little different every time:
   *  a touch higher or lower, louder or softer, and from left or right
   *  (so a few recordings don't sound like the same one over and over). */
  function playBuffer(buf, vol) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (src.playbackRate) src.playbackRate.value = between(0.86, 1.12);
    const g = ctx.createGain();
    g.gain.value = vol * between(0.65, 1.05);
    panned(src.connect(g), between(-0.7, 0.7));
    src.start(ctx.currentTime);
    voices++;
    src.onended = () => { voices--; };
  }

  /** True once the browser lets the page make sound. */
  const ready = () => Boolean(ctx && ctx.state === 'running');

  /** One enveloped oscillator note. */
  function tone(freq, { at = 0, dur = 0.12, type = 'sine', vol = 0.5, slide = 0 } = {}) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
    voices++;
    o.onended = () => { voices--; };
  }

  /** A burst of filtered noise (dirt, leaves, fizz). With `rise` (a share
   *  of dur) it swells in and out instead of starting loud; `sweep` slides
   *  the filter (a multiple of freq by the end), like wind picking up. */
  function noise({ at = 0, dur = 0.15, freq = 800, q = 1, vol = 0.4, type = 'bandpass', rise = 0, sweep = 0 } = {}) {
    const t = ctx.currentTime + at;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (rise ? 1 : 1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    if (sweep) {
      f.frequency.setValueAtTime(freq, t);
      f.frequency.exponentialRampToValueAtTime(freq * sweep, t + dur);
    }
    const g = ctx.createGain();
    g.gain.value = vol;
    if (rise) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + dur * rise);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    src.connect(f).connect(g).connect(master);
    src.start(t);
    voices++;
    src.onended = () => { voices--; };
  }

  /** A sound drawn sample by sample by fill(d, rate) (then scaled to peak at
   *  vol), through an optional filter: one voice however busy it is. */
  function sample({ at = 0, dur = 1, vol = 0.3, fill, type = null, freq = 1000, q = 0.7 }) {
    const t = ctx.currentTime + at;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    fill(d, ctx.sampleRate);
    let peak = 0;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (peak > 0) for (let i = 0; i < len; i++) d[i] /= peak;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = vol;
    let head = src;
    if (type) {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      head = src.connect(f);
    }
    head.connect(g).connect(master);
    src.start(t);
    voices++;
    src.onended = () => { voices--; };
  }

  /** Far-off thunder: a soft crackle, then deep rolls that come and go and
   *  tremble, dying away over several seconds (rumble, not a bang). */
  function fillThunder(d, rate) {
    const n = d.length, R = Math.random, secs = n / rate;
    const rolls = [[0.05, 0.25, 0.55]];
    let at = 0.35;
    for (let i = 0; i < 6 && at < secs - 1.2; i++) {
      rolls.push([at, 0.35 + R() * 0.6, (1 - at / secs) * (0.6 + R() * 0.4)]);
      at += 0.4 + R() * 0.8;
    }
    let b = 0, b2 = 0, wob = 0, wobT = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      b = (b + (R() * 2 - 1) * 0.06) * 0.996;       // brown noise: deep
      b2 += (b - b2) * 0.08;                          // and smoothed deeper still
      if (t >= wobT) { wobT = t + 0.06 + R() * 0.08; wob = 0.55 + R() * 0.45; }
      let env = 0;
      for (const [c, w, a] of rolls) { const x = (t - c) / w; if (x > -3 && x < 4) env += a * (x < 0 ? Math.exp(-x * x * 2) : Math.exp(-x * 0.9)); }
      env *= Math.min(1, t / 0.04) * Math.min(1, (secs - t) / 0.6);
      d[i] = (b2 * 0.8 + b * 0.35) * env * wob;
    }
  }

  const SOUNDS = {
    plow: () => { noise({ dur: 0.12, freq: 300, vol: 0.5, type: 'lowpass' }); tone(110, { dur: 0.1, vol: 0.25, slide: 0.6 }); },
    plant: () => tone(520, { dur: 0.08, vol: 0.3, slide: 1.6 }),
    ready: () => { tone(1568, { dur: 0.08, vol: 0.12 }); tone(2093, { at: 0.06, dur: 0.1, vol: 0.1 }); },
    harvest: () => {
      const now = performance.now();
      combo = now - comboAt < 900 ? Math.min(combo + 1, 8) : 0;
      comboAt = now;
      const up = 2 ** (combo / 12);
      tone(1318 * up, { dur: 0.09, type: 'triangle', vol: 0.3 });
      tone(1976 * up, { at: 0.05, dur: 0.16, type: 'triangle', vol: 0.25 });
    },
    golden: () => [1046, 1318, 1568, 2093, 2637].forEach((f, i) => tone(f, { at: i * 0.06, dur: 0.25, type: 'triangle', vol: 0.25 })),
    buy: () => { tone(880, { dur: 0.08, type: 'square', vol: 0.12 }); tone(1318, { at: 0.08, dur: 0.16, type: 'square', vol: 0.12 }); },
    pop: () => tone(300 + Math.random() * 400, { dur: 0.07, vol: 0.25, slide: 2 }),
    yip: () => { tone(900, { dur: 0.07, type: 'sawtooth', vol: 0.12, slide: 1.5 }); tone(1100, { at: 0.12, dur: 0.07, type: 'sawtooth', vol: 0.1, slide: 1.5 }); },
    sneak: () => { tone(98, { dur: 0.22, type: 'triangle', vol: 0.4 }); tone(92, { at: 0.28, dur: 0.35, type: 'triangle', vol: 0.4 }); },
    blast: () => { noise({ dur: 0.3, freq: 3000, q: 0.7, vol: 0.35, type: 'highpass' }); tone(600, { dur: 0.25, type: 'square', vol: 0.12, slide: 3 }); },
    rip: () => { noise({ dur: 0.18, freq: 1800, q: 2, vol: 0.35 }); noise({ at: 0.14, dur: 0.05, freq: 5000, q: 4, vol: 0.3 }); },
    fanfare: () => [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.36], [784, 0.52], [1046, 0.62]].forEach(([f, at]) => tone(f, { at, dur: 0.22, type: 'triangle', vol: 0.3 })),
    unlock: () => [784, 988, 1175].forEach((f, i) => tone(f, { at: i * 0.08, dur: 0.18, type: 'triangle', vol: 0.25 })),
    tick: () => tone(1800, { dur: 0.03, vol: 0.08 }),
    // Fox Round-Up (fox lab).
    whistle: () => { tone(1400, { dur: 0.12, vol: 0.22, slide: 1.35 }); tone(1900, { at: 0.15, dur: 0.2, vol: 0.22, slide: 0.75 }); },
    giggle: () => [0, 1, 2, 3, 4].forEach((i) => tone(880 + i * 90 + (i % 2) * 220, { at: i * 0.075, dur: 0.06, type: 'triangle', vol: 0.16 })),
    rustle: () => noise({ dur: 0.28, freq: 3800, q: 0.7, vol: 0.16 }),
    // Weather (Lights On! big farm): a gust swelling and dying away, and a
    // soft far-off rumble (low and gentle, nothing scary). The rain itself
    // is a recording, looped (see loop()).
    // (Narrow and low filters keep little of the noise, so these gains are big.)
    wind: () => {
      noise({ dur: 2.8, freq: 380, q: 0.9, vol: 1.2, rise: 0.45, sweep: 2.2 });
      noise({ at: 0.3, dur: 2.2, freq: 900, q: 7, vol: 0.3, rise: 0.5, sweep: 1.6 });
    },
    // (Made in code only until the recorded thunder has loaded: see RECORDED.)
    thunder: () => sample({ dur: 6, vol: 0.55, fill: fillThunder, type: 'lowpass', freq: 520 }),
    crunch: () => { noise({ dur: 0.05, freq: 1400, q: 1.5, vol: 0.22 }); noise({ at: 0.09, dur: 0.05, freq: 1100, q: 1.5, vol: 0.18 }); },
    // Candy Cannons (cannon lab): a cannon's thump, a sugary blast, a splash, and rock candy forming.
    cannon: () => { tone(140, { dur: 0.22, vol: 0.45, slide: 0.45 }); noise({ dur: 0.18, freq: 700, q: 0.8, vol: 0.35, type: 'lowpass' }); },
    boom: () => { noise({ dur: 0.5, freq: 420, q: 0.7, vol: 0.7, type: 'lowpass' }); tone(90, { dur: 0.35, vol: 0.45, slide: 0.5 }); noise({ at: 0.05, dur: 0.25, freq: 4000, q: 0.8, vol: 0.12, type: 'highpass' }); },
    splash: () => { noise({ dur: 0.35, freq: 1600, q: 0.6, vol: 0.3 }); tone(500, { dur: 0.12, vol: 0.12, slide: 0.5 }); },
    crystal: () => [1760, 2349, 2637, 3136].forEach((f, i) => tone(f, { at: i * 0.05, dur: 0.18, type: 'triangle', vol: 0.12 })),
    // Gumdrop Invaders (invaders lab): a sprinkle zap, the fleet's marching
    // step (low and soft), and the mothership's wobbly hum.
    pew: () => tone(1500, { dur: 0.12, type: 'square', vol: 0.07, slide: 0.35 }),
    step: () => tone(stepNote = stepNote === 98 ? 87 : stepNote === 87 ? 78 : stepNote === 78 ? 73 : 98, { dur: 0.09, type: 'triangle', vol: 0.32 }),
    ufo: () => [0, 1, 2, 3].forEach((i) => tone(i % 2 ? 660 : 520, { at: i * 0.12, dur: 0.12, type: 'sine', vol: 0.12 })),    // Storm Song (song lab): each cloud sings one note of a pentatonic scale
    // (no two notes clash, whatever order they come in): a soft triangle
    // with a quiet octave above, like a music box.
    ...Object.fromEntries([523, 587, 659, 784, 880, 1046, 1175, 1318, 1568].map((f, i) => [`note${i}`, () => {
      tone(f, { dur: 0.45, type: 'triangle', vol: 0.28 });
      tone(f * 2, { dur: 0.25, type: 'sine', vol: 0.05 });
    }])),
  };

  function play(name) {
    const recs = buffers[name];
    if (!enabled || !ready() || !(SOUNDS[name] || recs?.length)) return false;
    const now = performance.now();
    if (now - (last[name] ?? -1e9) < (THROTTLE[name] ?? 0)) return false;
    if (voices >= MAX_VOICES) return false;
    last[name] = now;
    try {
      if (recs?.length) playBuffer(recs[Math.floor(Math.random() * recs.length)], recorded[name].vol);
      else SOUNDS[name]();
    } catch { return false; }
    return true;
  }

  /** Keep a recorded sound looping while `on` (call it every frame): it
   *  fades in when it starts and out when it stops, or when sound is off.
   *  With more than one recording (heavy rain and light rain, say), they
   *  all loop at once from different places, and drift louder and softer
   *  every few seconds, so it comes and goes and never quite repeats. */
  function loop(name, on) {
    const cur = loops[name];
    on = on && enabled && ready();
    try {
      if (on && !cur) {
        const bufs = buffers[name];
        if (!bufs?.length) return false;
        const t = ctx.currentTime;
        const layers = bufs.map((buf, k) => {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          // (Skip the silence an mp3 has at each end, so the loop has no gap.)
          src.loopStart = 0.06;
          src.loopEnd = buf.duration - 0.06;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(recorded[name].vol * (k ? 0.6 : 1), t + 1.5);
          panned(src.connect(g), bufs.length > 1 ? (k % 2 ? 0.35 : -0.35) : 0);
          src.start(t, 0.06 + Math.random() * (buf.duration - 0.2));
          return { src, g };
        });
        loops[name] = { layers, next: t + 4 };
      } else if (on && cur && cur.layers.length > 1 && ctx.currentTime >= cur.next) {
        // Drift: one layer swells while another eases off, slowly.
        const t = ctx.currentTime;
        cur.next = t + between(5, 11);
        for (const { g } of cur.layers) {
          g.gain.cancelScheduledValues?.(t);
          g.gain.setTargetAtTime(recorded[name].vol * between(0.25, 1), t, 2.5);
        }
      } else if (!on && cur) {
        const t = ctx.currentTime;
        for (const { src, g } of cur.layers) {
          g.gain.cancelScheduledValues?.(t);
          g.gain.setTargetAtTime(0, t, 0.3);
          src.stop(t + 2);
        }
        delete loops[name];
      }
    } catch { return false; }
    return Boolean(loops[name]);
  }

  return {
    unlock,
    play,
    /** One note of a tune: tone()'s own options. */
    note(freq, opts) { if (enabled && ready() && voices < MAX_VOICES) try { tone(freq, opts); } catch { /* no sound, then */ } },
    loop,
    /** Recorded sounds to use: { name: { urls: [...], vol } }. A name with
     *  one made in code too plays that until the recording has loaded. */
    useRecorded(map) { Object.assign(recorded, map); fetchRecorded(); },
    setEnabled(on) { enabled = Boolean(on); },
    get enabled() { return enabled; },
    get ready() { return ready(); },
    names: Object.keys(SOUNDS),
  };
}

/** Which sound a game event makes (or null). */
export function soundFor(e) {
  switch (e.type) {
    case 'plow': return 'plow';
    case 'plant': return 'plant';
    case 'harvest': return e.golden ? 'golden' : 'harvest';
    case 'rip': return 'rip';
    case 'blast': return 'blast';
    case 'buy': return 'buy';
    case 'unlock': return 'unlock';
    case 'island': return 'fanfare';
    case 'roundup': return 'yip';
    case 'arrive': return e.kind === 'fox' ? 'yip' : 'sneak';
    case 'collected': return null; // the harvest sound covers it
    case 'moflin': return 'unlock'; // a moflin joined the farm
    case 'made': return e.kind === 'box' ? 'pop' : null; // the Candy Factory wrapped a gift box
    case 'orderStart': return 'unlock';
    case 'orderDone': return 'fanfare';
    case 'orderFail': return 'giggle';
    // Disasters.
    case 'disaster': return e.kind === 'quake' ? null : 'whistle';
    case 'quake': return 'crunch';
    case 'beam': return 'rustle';
    case 'beamed': return 'pop';
    case 'bonk': return 'blast';
    case 'squish': return 'crunch';
    case 'munch': return 'giggle';
    case 'mend': return e.chest ? 'golden' : 'plow';
    case 'boing': return 'pop';
    case 'suck': return 'rustle';
    case 'whirl': return 'pop';
    case 'floodRise': return 'rustle';
    case 'clean': return e.gold ? 'harvest' : 'plow';
    case 'toast': return 'golden';
    case 'splat': return 'crunch';
    case 'lettuce': return 'plant';
    case 'nibble': return e.lettuce ? 'giggle' : 'crunch';
    case 'popBubble': return 'pop';
    case 'splash': return 'rustle';
    case 'stomp': return 'crunch';
    case 'beep': return 'tick';
    case 'bzzt': return 'rip';
    case 'zap': return e.golden ? 'golden' : 'blast';
    case 'rain': return 'ready';
    case 'hatch': return 'unlock';
    case 'boop': return 'giggle';
    case 'hit3': return 'pop';
    case 'take3': return 'rustle';
    case 'catch3': return 'golden';
    case 'land3': return 'crunch';
    case 'spread3': return null;
    case 'fire3': return 'plow';
    case 'shoo3': return e.back ? 'golden' : 'giggle';
    case 'disasterOver': return e.beaten ? 'fanfare' : null;
    default: return null;
  }
}
