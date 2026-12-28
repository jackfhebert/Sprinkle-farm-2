// Choc Drop, levels 41 to 50: a flung bounce, a circus, hot and cold chocolate, soda, bubbles and belts (rules in fizz.js;
// the plan is docs/choc-drop-plan.md).
const spout = (x, n = 200, more = {}) => ({ x, y: 70, vx: 0, vy: 60, n, c: 'milk', ...more });
const cup = (x, more = {}) => ({ x, y: 520, w: 230, h: 150, ...more });

export const FIZZ_LEVELS = [
  {
    name: 'Boing-a-pult', say: 'Bounce what the spoon flings!', blurb: 'Twang, then boing.',
    spouts: [spout(230)], moulds: [cup(840, { w: 310 })], walls: [],
    spoons: [{ x: 230, y: 610, need: 40, vx: 400, vy: -900, w: 230 }], kit: { jelly: 1 }, full: 130, planks: 1, ink: 0,
    hint: { planks: [{ x: 626, y: 521, a: 0.31, 'kind':'jelly' }] },
  },
  {
    name: 'Candy Circus', say: 'Roll up! Seesaw, spoon and jelly!', blurb: 'What a show.',
    spouts: [spout(180, 220)], moulds: [cup(880, { w: 270 })], walls: [[840, 540, 840, 676]],
    seesaws: [{ x: 330, y: 330, len: 260, start: -0.42 }], spoons: [{ x: 500, y: 600, need: 40, vx: 170, vy: -800, w: 190 }], jellies: [[610, 520, 780, 575]], full: 165, planks: 1, ink: 0,
    hint: { planks: [{ x: 212, y: 204, a: 0.49 }] },
  },
  {
    name: 'Melt Down', say: 'Too cold to run! Find the candle', blurb: 'Warm it up.',
    spouts: [spout(200, 200, { cold: true })], moulds: [cup(860)], walls: [[430, 400, 840, 460]],
    candles: [{ x0: 330, y0: 210, x1: 440, y1: 400 }], full: 185, planks: 1, ink: 0,
    hint: { planks: [{ x: 275, y: 241, a: 0.43 }] },
  },
  {
    name: 'Slowcoach', say: 'Too fast! Slow it down with the ice', blurb: 'Take your time.',
    spouts: [spout(200, 150)], moulds: [cup(415, { w: 170, y: 560, h: 110 })], walls: [[110, 180, 500, 400]],
    kit: { ice: 1 }, planks: 1, ink: 0,
    hint: { planks: [{ x: 257, y: 192, a: 0.2, 'kind':'ice' }] },
  },
  {
    name: 'Bob the Cup', say: 'Blow the boat under the chocolate!', blurb: 'All aboard the cup.',
    spouts: [spout(800, 240)], moulds: [cup(190, { y: 440, w: 240, h: 140, float: { sink: 50, give: 160, x0: 130, x1: 1110 } })], walls: [],
    soda: { x0: 110, x1: 1130, y: 520, rise: 20, give: 200 }, kit: { fan: 1 }, full: 160, planks: 1, ink: 0,
    hint: { planks: [{ x: 137, y: 430, a: -0.19, 'kind':'fan' }] },
  },
  {
    name: 'Fizzy Lift', say: 'Chocolate in the soda lifts the cup!', blurb: 'Up it floats.',
    spouts: [spout(200, 270)], moulds: [cup(790, { y: 430, w: 270, h: 240 })], walls: [],
    soda: { x0: 480, x1: 770, y: 620, rise: 190, give: 45 }, rafts: [{ x0: 500, y0: 530, x1: 756, y1: 578 }], full: 175, secs: 22, planks: 1, ink: 0,
    hint: { planks: [{ x: 304, y: 123, a: 0.42 }] },
  },
  {
    name: 'Bubble Trouble', say: 'TAP a bubble over the cup to pop it!', blurb: 'Pop pop pop.',
    spouts: [spout(230, 160)], moulds: [cup(560, { y: 450, w: 250 })], walls: [[150, 610, 330, 640], [470, 110, 470, 400]], secs: 22,
    bubbles: [{ x: 380, y: 590, r: 46, vx: 110, vy: -120, every: 1.1, top: 60, hold: 34 }], full: 140, planks: 1, ink: 0,
    hint: { planks: [{ x: 291, y: 237, a: 0.52 }], live: Array.from({ length: 14 }, (_, i) => [3 + i * 1.1, 'pop']) },
  },
  {
    name: 'Soda Shop', say: 'Warm it, fizz it, float it!', blurb: 'One of everything.',
    spouts: [spout(160, 220, { cold: true })], moulds: [cup(770, { y: 440, w: 280, h: 130, float: { sink: 40, give: 180, x0: 760, x1: 1120 } })], walls: [[720, 400, 720, 660], [440, 590, 520, 645], [520, 645, 720, 645]],
    candles: [{ x0: 280, y0: 180, x1: 400, y1: 380 }], soda: { x0: 740, x1: 1140, y: 540, rise: 20, give: 200 },
    fans: [{ x0: 500, y0: 250, x1: 715, y1: 640, fx: 240, fy: -2750, up: true }], full: 200, planks: 2, ink: 0,
    hint: { planks: [{ x: 219, y: 141, a: 0.6 }] },
  },
  {
    name: 'Belt Up', say: 'TAP to turn the belt round!', blurb: 'Going up.',
    spouts: [spout(330)], moulds: [cup(860, { y: 400, w: 240 })], walls: [],
    belts: [{ x0: 800, y0: 330, x1: 320, y1: 500, speed: 330, flip: true }], planks: 1, ink: 0,
    hint: { planks: [{ x: 394, y: 183, a: 0.31 }], live: [[0.2, 'flip']] },
  },
  {
    name: 'Sorting Office', say: 'Milk or white? TAP to send it there', blurb: 'Special delivery.',
    spouts: [spout(600, 220, { batches: [['milk', 45, 0], ['white', 75, 2.6], ['milk', 35, 5.8], ['white', 65, 8.4]] })],
    moulds: [cup(90, { c: 'white' }), cup(880, { c: 'milk' })], walls: [], secs: 20,
    belts: [{ x0: 330, y0: 400, x1: 870, y1: 400, speed: 420, flip: true }], planks: 2, ink: 0,
    hint: { planks: [], live: [[2.9, 'flip'], [6.2, 'flip'], [8.8, 'flip']] },
  },
];
