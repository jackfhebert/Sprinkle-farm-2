// The Grand Orchestra's adventure levels (songmaps.js): the things only they have.
// Pure rules, no DOM; nest.js calls these. In a map:
//
// music: it's all on the Cracked Moon.
// prongs: [x, y, dir, phase]: a golden fork, three tiles wide. Once a bar it shimmers: jump then, and it flings you that
//   way. Any other time it's just a jump. phase (0 to 1): how far into the bar.
// pipes: [x, y, push, step]: an organ pipe, two tiles wide. They puff in turn, eight to a tune. Stand on one when it
//   puffs, and up you go, and along by push. (Hold down to stay put.)
// movers with tick: [x, y, long, way, from]: the end of a giant clock hand. It ticks round, one hour at a time.
// weights: [x, y, pace]: slide the metronome's weight: everything that swings or ticks goes slower, or faster.
// shards: [kind, ...]: song-shards (they're keys in the map too). The way out needs them all.
// bells: { kind, x, y }: a golden bell, with its rope's end at y. Jump up and pull. Then something's made, and a quarter
//   of the colour and the music comes back. hush: till then nobody can hear a thing. After, they hear more and more.
//   zones: [top, bottom, kind]: which rows get their colour back with which bell.
// puffs: [x, y]: a powder puff. Land on it: ACHOO! Everyone near by sneezes, and nobody can see you in the cloud.
// posters: some of the tubes are hidden behind these: duck in front of one, and out you pop from its twin.
// duet: { kind, x, y, keys: [[x, y], ...], song: [0, 2, ...] }: he plays a note, and you play it back.
import { make } from './nestwind.js';

export const BAR = 2.4, SHIMMER = 0.75;      // seconds: a bar, and how long a fork shimmers
export const FLING = 13.4, FAR = 8.6;        // how high and how far it flings you
export const STEP = 0.5, STEPS = 8;          // seconds from one pipe to the next; how many to a tune
export const BLOW = 16.6;                    // how high a pipe puffs you
export const TICK = 1;                       // seconds a tick
export const CLOUD = 5, SNEEZE = 5;          // seconds: the powder hangs about; and they sneeze
const TAU = Math.PI * 2;

/** 0 to 1: where in its bar a fork is. */
export const barAt = (s, [, , , phase = 0]) => ((s.clock / BAR + 1 - phase) % 1 + 1) % 1;
export const shimmers = (s, q) => barAt(s, q) < SHIMMER / BAR;
const onProng = (s) => (s.map.prongs ?? []).find(([x, y]) => s.me.y === y && s.me.x > x - 0.25 && s.me.x < x + 3.25);
/** You've just jumped. Off a fork? */
export function twang(s) {
  const p = s.me, q = onProng(s); if (!q) return;
  if (!shimmers(s, q)) { s.events.push({ type: 'dull', x: p.x, y: p.y }); return; }
  Object.assign(p, { vy: -FLING, push: q[2] * FAR, vx: q[2] * FAR, dir: q[2], cut: true }); s.flung = { q, t: s.t }; s.events.push({ type: 'twang', x: p.x, y: p.y, n: s.map.prongs.indexOf(q) });
}
/** Which pipe's turn is it? And how long since it puffed? */
export const turn = (s) => Math.floor(s.clock / STEP + 1e-6) % STEPS;
export const sinceTurn = (s) => s.clock - Math.floor(s.clock / STEP + 1e-6) * STEP;
export const puffing = (s, q) => turn(s) === q[3] && sinceTurn(s) < 0.3;
/** On a pipe when it puffs? */
export function blown(s) {
  const p = s.me; if (!p.ground || p.low) return false;
  const q = s.map.pipes.find((o) => p.y === o[1] && Math.abs(p.x - o[0] - 1) < 0.95 && puffing(s, o)); if (!q) return false;
  Object.assign(p, { vy: -BLOW, push: q[2], vx: q[2], ground: false, cut: true, pogo: false, on: null, x: p.x + (q[0] + 1 - p.x) * 0.5 }); if (q[2]) p.dir = Math.sign(q[2]);
  s.events.push({ type: 'toot', x: q[0] + 1, y: q[1], n: q[3], i: s.map.pipes.indexOf(q) }); return true;
}
/** The end of a clock hand: still, then a quick swing to the next hour. */
export function handAngle(m, clock) { const [, , , way, from = 0] = m.tick, n = Math.floor(clock / TICK + 1e-6), k = Math.max(0, (clock / TICK - n - 0.7) / 0.3), e = k * k * (3 - 2 * k); return ((n + e) * way + from) / 12 * TAU; }
export const handAt = (m, clock) => { const [x, y, long] = m.tick, a = handAngle(m, clock); return { x: x + Math.sin(a) * long, y: y - Math.cos(a) * long }; };
/** How fast the clock's going. */
export const pace = (s) => s.pace ?? 1;

/** How much of the music's back, 0 to 1. */
export const music = (s) => (s.map.bells ? s.map.bells.filter((b) => s.made[b.kind]).length / s.map.bells.length : 1);
/** How far a noise goes, in a place that's lost its sound. */
export const muffled = (s, far) => (s.map.hush ? far * music(s) : far);
export const inCloud = (s) => (s.clouds ?? []).some((c) => Math.abs(s.me.x - c.x) < 3.2 && Math.abs(s.me.y - c.y) < 3);
/** Pulling on a bell rope, or landing on a powder puff, or a key: anything that wants the robot too. */
export function touchMusic(s) {
  const p = s.me, m = s.map; if (p.bubble) return;
  for (const b of m.bells ?? []) if (!s.made[b.kind] && !p.ground && Math.abs(p.x - b.x) < 0.9 && p.y - 1.45 <= b.y && p.y > b.y - 0.6) { make(s, b.kind, 'bell'); s.rung = { ...b, t: s.t }; if (music(s) === 1) for (const a of s.ants) Object.assign(a, { st: 'dance', t: 1e9, see: 0 }); }
}
/** Rest your feet here and they're yours: puffs you've just landed on. */
export function powder(s, fell) {
  const p = s.me; if (fell < 2) return; const q = s.map.puffs.find(([x, y]) => p.y === y && Math.abs(p.x - x) < 0.8); if (!q) return;
  if ((s.clouds ?? []).some((c) => c.x === q[0] && c.y === q[1] && c.t > CLOUD - 0.6)) return;
  s.clouds = [...(s.clouds ?? []).filter((c) => c.x !== q[0] || c.y !== q[1]), { x: q[0], y: q[1], t: CLOUD }]; s.events.push({ type: 'poof', x: q[0], y: q[1] });
  for (const a of s.ants) if (Math.abs(a.x - q[0]) < 6 && Math.abs(a.y - q[1]) < 3) { Object.assign(a, { st: 'dizzy', t: SNEEZE, see: 0 }); s.events.push({ type: 'achoo', x: a.x, y: a.y }); }
}
export function musicStep(s, h) {
  const p = s.me, m = s.map; if (s.clouds?.length) s.clouds = s.clouds.filter((c) => (c.t -= h) > 0);
  if (music(s) === 1 && m.bells) for (const a of s.ants) if (a.st !== 'dance') Object.assign(a, { st: 'dance', t: 1e9, see: 0 });
  for (const [x, y, to] of m.weights ?? []) if (p.ground && p.y === y && Math.abs(p.x - x - 0.5) < 0.5 && pace(s) !== to) { s.pace = to; s.events.push({ type: 'weight', x, y, to }); }
  if (m.pipes) { const n = Math.floor(s.clock / STEP + 1e-6); if (n !== s.puffed) { s.puffed = n; const q = m.pipes.find((o) => o[3] === n % STEPS && Math.abs(o[0] - p.x) < 9 && Math.abs(o[1] - p.y) < 9); if (q) s.events.push({ type: 'pipe', n: n % STEPS, y: q[1] }); } }
  const d = m.duet; if (!d || s.made[d.kind] || p.bubble) return;
  const q = s.duet ??= { n: 0, wait: 1 }; if (Math.abs(p.x - d.x) > 9 || Math.abs(p.y - d.y) > 6) return;
  if (q.wait > 0) { q.wait -= h; if (q.wait <= 0) s.events.push({ type: 'his', key: d.song[q.n], n: q.n }); return; } // (his turn: he plays it, and it lights up)
  const at = d.keys.findIndex(([x, y]) => p.ground && p.y === y && Math.abs(p.x - x) < 0.75); if (at < 0) { q.on = null; return; } if (q.on === at) return; q.on = at;
  if (at !== d.song[q.n]) { s.events.push({ type: 'nearly', key: at }); return; }
  q.n += 1; q.wait = 0.9; s.events.push({ type: 'yours', key: at, n: q.n, of: d.song.length }); if (q.n === d.song.length) make(s, d.kind, 'duet');
}
