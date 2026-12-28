// Choc Drop, levels 16 to 30: a new toy on every one (toys.js has their rules, round.js the rest of a level's bits).
const spout = (x, n = 200, more = {}) => ({ x, y: 70, vx: 0, vy: 60, n, c: 'milk', ...more });
const cup = (x, more = {}) => ({ x, y: 520, w: 230, h: 150, ...more });

export const TOY_LEVELS = [
  {
    name: 'Seesaw Sam', say: 'Which end shall we fill?', blurb: 'Tip the seesaw!',
    spouts: [spout(380)], moulds: [cup(850)], walls: [],
    seesaws: [{ x: 640, y: 380, len: 380, start: -0.42 }], planks: 1, ink: 0,
    hint: { planks: [{ x: 437, y: 147, a: 0.46 }] },
  },
  {
    name: 'The Big Wheel', say: 'Round and round it goes!', blurb: 'Chocolate power!',
    spouts: [spout(300)], moulds: [cup(610, { w: 260 })], walls: [],
    wheels: [{ x: 620, y: 390, r: 130, n: 6 }], planks: 1, ink: 0,
    hint: { planks: [{ x: 376, y: 124, a: 0.41 }] },
  },
  {
    name: 'Open Sesame', say: 'Fill the little cup. Open, door!', blurb: 'A door with a secret.',
    spouts: [spout(320, 260)], moulds: [cup(860)], walls: [[560, 450, 850, 515]],
    gates: [{ x0: 790, y0: 250, x1: 790, y1: 480, cup: { x: 500, y: 540, w: 52, h: 46 }, need: 8 }], full: 228, planks: 2, ink: 0,
    hint: { planks: [{ x: 358, y: 236, a: 0.4 }] },
  },
  {
    name: 'Choo-Choo Cup', say: 'The cup\'s on a train! Toot toot!', blurb: 'All aboard!',
    spouts: [spout(500, 200)], moulds: [cup(80, { w: 280, ride: { far: 750, period: 9, at: 1.9 } })], walls: [],
    planks: 2, ink: 0, hint: { planks: [{ x: 554, y: 194, a: 0.6 }] },
  },
  {
    name: 'Jelly Boing', say: 'Aim for the wobbly jellies!', blurb: 'Boing, boing, boing!',
    spouts: [spout(160)], moulds: [cup(850, { w: 290 })], walls: [[780, 520, 780, 676]],
    jellies: [[330, 540, 600, 640]], planks: 1, ink: 0,
    hint: { planks: [{ x: 175, y: 130, a: 0.21 }] },
  },
  {
    name: 'Crunchy Floor', say: 'Crumbly biscuits! They won\'t last', blurb: 'Crack, crumble, drop.',
    spouts: [spout(300, 240)], moulds: [cup(520)], walls: [[760, 180, 760, 450]],
    biscuits: [{ x0: 360, y0: 290, x1: 740, y1: 320, hp: 22 }, { x0: 500, y0: 430, x1: 740, y1: 410, hp: 30 }], planks: 1, ink: 0,
    hint: { planks: [{ x: 309, y: 117, a: 0.25 }] },
  },
  {
    name: 'Strawberry Shower', say: 'This cup wants PINK chocolate!', blurb: 'Think pink.',
    spouts: [spout(260)], moulds: [cup(860, { c: 'pink' })], walls: [],
    showers: [{ x0: 480, y0: 200, x1: 640, y1: 400, c: 'pink' }], planks: 2, ink: 0,
    hint: { planks: [{ x: 327, y: 139, a: 0.49 }, { x: 660, y: 380, a: 0.35 }] },
  },
  {
    name: 'Flip Flop', say: 'TAP while it pours to flip it!', blurb: 'Quick, tap it!',
    spouts: [spout(600, 220, { c: 'white', batches: [['white', 80, 0], ['milk', 60, 2.6], ['white', 80, 4.9]] })],
    moulds: [cup(130, { c: 'white' }), cup(840, { c: 'milk' })], walls: [[600, 420, 600, 676]],
    flips: [{ x: 600, y: 250, len: 300, a: [0.45, -0.45] }], planks: 2, ink: 0,
    hint: { planks: [], live: [[0.2, 'flip'], [2.9, 'flip'], [5.2, 'flip']] },
  },
  {
    name: 'Fizz Rocket', say: 'Up, up, up on the fizz!', blurb: 'Fizzy lift-off.',
    spouts: [spout(180)], moulds: [cup(800, { y: 360, w: 280 })], walls: [[720, 330, 720, 660], [300, 590, 480, 645], [480, 645, 720, 645]],
    fans: [{ x0: 480, y0: 240, x1: 715, y1: 640, fx: 220, fy: -2800, up: true }], planks: 1, ink: 0,
    hint: { planks: [{ x: 259, y: 116, a: 0.45 }] },
  },
  {
    name: 'Share It Out', say: 'Three hungry moflins! Feed them ALL', blurb: 'Fair\'s fair.',
    spouts: [spout(600, 300)], moulds: [cup(160, { w: 170, want: 80, face: 'pink' }), cup(515, { w: 170, want: 80, face: 'gold' }), cup(870, { w: 170, want: 80, face: 'blue' })],
    walls: [], marshmallows: [{ x: 600, y: 250, r: 40 }], full: 240, planks: 2, ink: 0,
    hint: { planks: [{ x: 509, y: 334, a: -0.01 }, { x: 810, y: 409, a: 0.03 }] },
  },
  {
    name: 'Swirly Whisk', say: 'Mix milk and white to make SWIRL!', blurb: 'Stir it up.',
    spouts: [spout(220, 120), spout(980, 120, { c: 'white' })], moulds: [cup(470, { w: 260, c: 'swirl' })], walls: [],
    spinners: [{ x: 600, y: 440, len: 150, speed: 3 }], mix: true, planks: 2, ink: 0,
    hint: { planks: [{ x: 272, y: 251, a: 0.53 }, { x: 923, y: 169, a: -0.53 }] },
  },
  {
    name: 'Little Moon', say: 'The moon pulls it round. Wheee!', blurb: 'Round the moon.',
    spouts: [spout(330)], moulds: [cup(640)], walls: [[480, 570, 625, 430]], gravity: 700,
    moons: [{ x: 680, y: 330, r: 70, pull: 640 }], planks: 2, ink: 0,
    hint: { planks: [{ x: 346, y: 223, a: 0.53 }, { x: 282, y: 347, a: -0.45 }] },
  },
  {
    name: 'Frosty Bridge', say: 'Brrr! It freezes into a bridge', blurb: 'Chocolate ice.',
    spouts: [spout(200, 260)], moulds: [cup(870)], walls: [[330, 310, 560, 390], [650, 425, 850, 500]],
    frosts: [{ x0: 555, y0: 398, x1: 665, y1: 470, max: 20 }], full: 220, secs: 26, planks: 1, ink: 0,
    hint: { planks: [{ x: 253, y: 169, a: 0.51 }] },
  },
  {
    name: 'Tilt the Table', say: 'Hold LEFT or RIGHT while it pours!', blurb: 'You\'re the wobble.',
    spouts: [spout(600, 180)], moulds: [cup(800, { w: 320, y: 530, h: 140 })], tilts: true, secs: 24,
    walls: [[300, 220, 880, 220], [300, 130, 300, 220], [440, 360, 1060, 360], [1060, 130, 1060, 360], [160, 500, 780, 500], [160, 290, 160, 500]],
    planks: 0, ink: 0, hint: { planks: [], live: [[0.5, 'tip', 1], [4.6, 'tip', -1], [7.6, 'tip', 1], [11, 'tip', 0]] },
  },
  {
    name: 'The Choc-o-Matic', say: 'The silliest machine EVER!', blurb: 'Everything goes boing.',
    spouts: [spout(170, 280)], moulds: [cup(760, { w: 260, c: 'pink', ride: { far: 70, period: 4 } })], walls: [[440, 420, 780, 500]],
    wheels: [{ x: 440, y: 285, r: 90, n: 5 }], showers: [{ x0: 540, y0: 260, x1: 690, y1: 440, c: 'pink' }],
    gates: [{ x0: 735, y0: 270, x1: 735, y1: 470, cup: { x: 382, y: 510, w: 52, h: 46 }, need: 8 }], full: 250, planks: 2, ink: 0, secs: 22,
    hint: { planks: [{ x: 259, y: 116, a: 0.43 }, { x: 192, y: 157, a: 0.3 }] },
  },
];
