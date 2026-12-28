// Choc Drop, levels 51 to 60: dominoes, a liquorice bridge, strings to snip, and popping candy (rules in snap.js; the plan
// is docs/choc-drop-plan.md).
const spout = (x, n = 200, more = {}) => ({ x, y: 70, vx: 0, vy: 60, n, c: 'milk', ...more });
const cup = (x, more = {}) => ({ x, y: 520, w: 230, h: 150, ...more });

export const SNAP_LEVELS = [
  {
    name: 'Domino Run', say: 'Knock the first one over!', blurb: 'Clack clack clack.',
    spouts: [spout(140, 60), spout(780, 170)], moulds: [cup(880, { w: 260 })], walls: [[330, 330, 640, 330], [660, 400, 900, 470], [660, 260, 660, 400]],
    dominoes: [{ x: 360, y: 322, n: 6, gap: 48, h: 74, door: { x0: 860, y0: 250, x1: 860, y1: 440 } }], full: 165, planks: 1, ink: 0,
    hint: { planks: [{ x: 190, y: 180, a: 0.4 }] },
  },
  {
    name: 'Wobbly Bridge', say: 'Too much in one spot and it lets go!', blurb: 'Hold tight.',
    spouts: [spout(200)], moulds: [cup(880, { w: 250 })], walls: [],
    bridges: [{ x0: 460, y0: 320, x1: 860, y1: 490, sag: 60, give: 90, max: 120 }], full: 185, planks: 1, ink: 0,
    hint: { planks: [{ x: 256, y: 127, a: 0.24 }] },
  },
  {
    name: 'Sag On Purpose', say: 'Pile it on till the bridge lets go!', blurb: 'Whoops-a-daisy.',
    spouts: [spout(200, 220)], moulds: [cup(480, { y: 540, w: 300, h: 130 })], walls: [[430, 240, 430, 400], [860, 180, 860, 330]],
    bridges: [{ x0: 440, y0: 330, x1: 850, y1: 330, sag: 90, give: 90, max: 110 }], full: 190, planks: 1, ink: 0,
    hint: { planks: [{ x: 252, y: 98, a: 0.3 }] },
  },
  {
    name: 'Chocolate Factory', say: 'Wheel, belt, dominoes, train!', blurb: 'Hard hats on.',
    spouts: [spout(160, 240)], moulds: [cup(820, { w: 270, ride: { far: 60, period: 4 } })], walls: [[330, 650, 740, 650]],
    wheels: [{ x: 420, y: 300, r: 85, n: 6 }], belts: [{ x0: 440, y0: 460, x1: 830, y1: 400, speed: 330 }],
    dominoes: [{ x: 385, y: 642, n: 6, gap: 62, h: 84, door: { x0: 800, y0: 240, x1: 800, y1: 385 } }], full: 200, planks: 2, ink: 0,
    hint: { planks: [{ x: 235, y: 121, a: 0.47 }] },
  },
  {
    name: 'Snip!', say: 'TAP to snip the string!', blurb: 'Wait for it...',
    spouts: [spout(500, 130, { bag: { len: 230, amp: 0.95, period: 3.6, late: 12.6 } })], moulds: [cup(740, { w: 320 })], walls: [], secs: 22, planks: 1, ink: 0,
    hint: { planks: [], live: [[2.9, 'snip']] },
  },
  {
    name: 'Swing Time', say: 'TAP a string to drop that end!', blurb: 'Which one?',
    spouts: [spout(420, 220)], moulds: [cup(770, { w: 270 })], walls: [], hung: [{ x: 420, y: 210, len: 300 }, { x: 700, y: 390, len: 300 }], planks: 0, ink: 0,
    hint: { planks: [], live: [[0.1, 'snip', 1], [0.2, 'snip', 1]] },
  },
  {
    name: 'Pop!', say: 'Keep the popping candy away!', blurb: 'Snap, crackle.',
    spouts: [spout(420, 180), spout(640, 24, { pops: true, c: 'pop' })], moulds: [cup(520, { w: 220, y: 470, h: 200 })], walls: [], full: 180, planks: 2, ink: 0,
    hint: { planks: [{ x: 359, y: 258, a: 0.28 }, { x: 746, y: 215, a: 0.18 }] },
  },
  {
    name: 'Knock Knock', say: 'Blast the wall with popping candy!', blurb: 'Who\'s there? BANG.',
    spouts: [spout(560, 180), spout(1010, 16, { pops: true, c: 'pop' })], moulds: [cup(840)], walls: [[460, 390, 850, 450], [460, 220, 460, 390]],
    biscuits: [{ x0: 760, y0: 130, x1: 760, y1: 420, hp: 300 }], full: 170, planks: 1, ink: 0,
    hint: { planks: [{ x: 938, y: 341, a: -0.1 }] },
  },
  {
    name: 'Snip, Pop, Boing', say: 'All three! Get your jelly ready', blurb: 'In that order.',
    spouts: [spout(330, 150, { bag: { len: 170, amp: 0.8, period: 3.2, late: 14 } }), spout(1040, 10, { pops: true, c: 'pop' })], moulds: [cup(860, { y: 540, w: 290, h: 130 })],
    walls: [], biscuits: [{ x0: 850, y0: 420, x1: 1160, y1: 420, hp: 300 }], kit: { jelly: 1 }, full: 115, secs: 22, planks: 1, ink: 0,
    hint: { planks: [{ x: 509, y: 458, a: 0.59, 'kind':'jelly' }], live: [[5.8, 'snip']] },
  },
  {
    name: 'The Great Big Choc Machine', say: 'Everything at once. Good luck!', blurb: 'The big one.',
    spouts: [spout(130, 280)], moulds: [cup(900, { w: 260, c: 'pink' })], walls: [[540, 630, 860, 630]],
    seesaws: [{ x: 330, y: 270, len: 240, start: -0.42 }], bridges: [{ x0: 430, y0: 400, x1: 640, y1: 440, sag: 40, give: 60 }],
    dominoes: [{ x: 625, y: 622, n: 4, gap: 60, h: 76, door: { x0: 850, y0: 290, x1: 850, y1: 470 } }], belts: [{ x0: 650, y0: 480, x1: 880, y1: 480, speed: 330 }],
    showers: [{ x0: 690, y0: 340, x1: 820, y1: 470, c: 'pink' }], full: 185, secs: 24, planks: 2, ink: 0,
    hint: { planks: [{ x: 200, y: 150, a: 0.4 }] },
  },
];
