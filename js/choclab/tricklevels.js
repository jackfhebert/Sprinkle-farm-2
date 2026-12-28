// Choc Drop, levels 31 to 40: bring your own toys, a sleepy moflin, scales, and a catapult spoon (rules in tricks.js;
// the plan is docs/choc-drop-plan.md).
const spout = (x, n = 200, more = {}) => ({ x, y: 70, vx: 0, vy: 60, n, c: 'milk', ...more });
const cup = (x, more = {}) => ({ x, y: 520, w: 230, h: 150, ...more });

export const TRICK_LEVELS = [
  {
    name: 'Bring Your Own Jelly', say: 'You get a jelly! Where will it go?', blurb: 'You place the boing.',
    spouts: [spout(300)], moulds: [cup(830, { w: 290 })], walls: [[690, 440, 690, 676]],
    kit: { jelly: 1, plank: 1 }, planks: 2, ink: 0,
    hint: { planks: [{ x: 352, y: 241, a: 0.43 }, { x: 690, y: 444, a: 0.14, 'kind':'jelly' }] },
  },
  {
    name: 'Fan Club', say: 'Put the fan down. Turn it to blow!', blurb: 'Hold on to your hat.',
    spouts: [spout(270)], moulds: [cup(760, { w: 270 })], walls: [[120, 400, 440, 400], [650, 460, 650, 676]],
    kit: { fan: 1 }, planks: 1, ink: 0,
    hint: { planks: [{ x: 150, y: 350, a: 0, 'kind':'fan' }] },
  },
  {
    name: 'Magnet Magic', say: 'Chocolate loves a magnet!', blurb: 'Bend it round.',
    spouts: [spout(400)], moulds: [cup(640, { w: 260 })], walls: [[580, 480, 580, 676]], gravity: 700,
    kit: { magnet: 2 }, planks: 2, ink: 0,
    hint: { planks: [{ x: 536, y: 89, a: 0.31, 'kind':'magnet' }] },
  },
  {
    name: 'Shh!', say: 'Don\'t drip on the sleepy moflin!', blurb: 'Somebody\'s napping.',
    spouts: [spout(240)], moulds: [cup(860)], walls: [[400, 400, 800, 480]],
    sleepers: [{ x: 560, y: 380, r: 46, to: { x: 770, y: 422 }, need: 0.5 }], planks: 2, ink: 0,
    hint: { planks: [{ x: 299, y: 163, a: 0.4 }, { x: 618, y: 312, a: 0.32 }] },
  },
  {
    name: 'Rollover', say: 'Wake him up! He makes a great slide', blurb: 'Rise and shine.',
    spouts: [spout(200, 220)], moulds: [cup(690, { y: 560, w: 260, h: 110 })], walls: [[330, 360, 580, 410]],
    sleepers: [{ x: 500, y: 340, r: 50, to: { x: 610, y: 500 }, need: 1.2 }], full: 205, planks: 1, ink: 0,
    hint: { planks: [{ x: 217, y: 281, a: 0.54 }] },
  },
  {
    name: 'Toy Box', say: 'Pick any TWO toys!', blurb: 'So many answers.',
    spouts: [spout(220)], moulds: [cup(860, { w: 260 })], walls: [[600, 420, 600, 676], [430, -300, 430, 120]],
    kit: { plank: 1, jelly: 1, fan: 1, magnet: 1 }, planks: 2, ink: 0,
    hint: { planks: [{ x: 263, y: 128, a: 0.43 }, { x: 369, y: 196, a: -0.09, kind: 'fan' }] },
  },
  {
    name: 'Fair Scales', say: 'Fill both the same, or one flies up!', blurb: 'One for you, one for me.',
    spouts: [spout(600, 220)], moulds: [cup(230, { w: 180, h: 130, y: 470, want: 90, face: 'pink', pan: -1 }), cup(790, { w: 180, h: 130, y: 470, want: 90, face: 'blue', pan: 1 })],
    scales: [{ x: 600, y: 130, travel: 80, give: 50 }], walls: [], marshmallows: [{ x: 600, y: 230, r: 34 }], full: 180, planks: 2, ink: 0,
    hint: { planks: [{ x: 460, y: 370, a: -0.3 }, { x: 740, y: 370, a: 0.3 }] },
  },
  {
    name: 'Up You Go', say: 'Fill the little cup to lift the gate', blurb: 'Heave-ho!',
    spouts: [spout(150, 70), spout(560, 170)], moulds: [cup(850)], walls: [[460, 390, 820, 460], [460, 230, 460, 390]],
    lifts: [{ cup: { x: 330, y: 440, w: 90, h: 70 }, gate: { x: 740, y0: 270, y1: 430 }, need: 30, drop: 110 }], full: 170, planks: 1, ink: 0,
    hint: { planks: [{ x: 200, y: 341, a: 0.56 }] },
  },
  {
    name: 'Spoonful', say: 'Fill the spoon, and... TWANG!', blurb: 'Food fight!',
    spouts: [spout(200)], moulds: [cup(830, { y: 440, w: 290 })], walls: [[700, 330, 700, 676]],
    spoons: [{ x: 440, y: 600, need: 45, vx: 440, vy: -1080 }], planks: 1, ink: 0,
    hint: { planks: [{ x: 167, y: 223, a: 0.25 }] },
  },
  {
    name: 'Pass It On', say: 'From spoon to spoon to spoon!', blurb: 'Twang, twang, twang.',
    spouts: [spout(130)], moulds: [cup(890, { w: 290 })], walls: [],
    spoons: [{ x: 330, y: 620, need: 40, vx: 262, vy: -900 }, { x: 620, y: 560, w: 220, need: 40, vx: 345, vy: -850 }], full: 170, planks: 1, ink: 0,
    hint: { planks: [{ x: 64, y: 114, a: 0.13 }] },
  },
];
