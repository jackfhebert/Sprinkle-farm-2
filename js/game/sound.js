// Sound effects (PRD v2 §8.8), synthesised with the Web Audio API: short
// oscillator and noise blips, so there are no audio files to load or license.
// Browsers block audio until a user gesture: call unlock() from one (the
// Start Farming button, or any click). Everything is a safe no-op where Web
// Audio isn't available (like the test runner).

const MAX_VOICES = 12;
/** Minimum ms between two plays of the same sound, so crowds don't drone. */
const THROTTLE = { harvest: 60, plow: 60, plant: 60, ready: 400, pop: 40, tick: 30, rip: 80, blast: 80, rustle: 120, crunch: 160, wind: 1500, thunder: 6000, rain: 900, whistle: 200, giggle: 300 };

export function createSound() {
  let ctx = null;
  let master = null;
  let enabled = true;
  let voices = 0;
  let combo = 0, comboAt = 0;
  const last = {};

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
    // Weather (Lights On! big farm): a gust swelling and dying away, a soft
    // far-off rumble (low and gentle, nothing scary), and a hiss of rain
    // (played every second or so, the long tails overlap into a steady patter).
    // (Narrow and low filters keep little of the noise, so these gains are big.)
    wind: () => {
      noise({ dur: 2.8, freq: 380, q: 0.9, vol: 1.2, rise: 0.45, sweep: 2.2 });
      noise({ at: 0.3, dur: 2.2, freq: 900, q: 7, vol: 0.3, rise: 0.5, sweep: 1.6 });
    },
    // A low rumble, plus a little higher grumble so phone speakers (which
    // can't play the lowest notes) still carry it.
    thunder: () => {
      noise({ dur: 3.6, freq: 160, q: 0.7, vol: 2.2, type: 'lowpass', rise: 0.12, sweep: 0.6 });
      noise({ at: 0.5, dur: 3, freq: 100, q: 0.7, vol: 1.8, type: 'lowpass', rise: 0.25 });
      noise({ at: 0.1, dur: 2.6, freq: 320, q: 1.2, vol: 0.5, rise: 0.2, sweep: 0.6 });
    },
    rain: () => noise({ dur: 2.2, freq: 4200, q: 0.4, vol: 0.09, type: 'highpass', rise: 0.4 }),
    crunch: () => { noise({ dur: 0.05, freq: 1400, q: 1.5, vol: 0.22 }); noise({ at: 0.09, dur: 0.05, freq: 1100, q: 1.5, vol: 0.18 }); },
  };

  function play(name) {
    if (!enabled || !ready() || !SOUNDS[name]) return false;
    const now = performance.now();
    if (now - (last[name] ?? -1e9) < (THROTTLE[name] ?? 0)) return false;
    if (voices >= MAX_VOICES) return false;
    last[name] = now;
    try { SOUNDS[name](); } catch { return false; }
    return true;
  }

  return {
    unlock,
    play,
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
    case 'shoo3': return e.back ? 'golden' : 'giggle';
    case 'disasterOver': return e.beaten ? 'fanfare' : null;
    default: return null;
  }
}
