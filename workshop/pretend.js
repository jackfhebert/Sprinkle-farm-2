// A pretend Gemini, to try the page without a key: the first call is "busy",
// the second has one good item and one bad one, the third fixes it.
import { LEGS, FEELERS } from './ants.js';

const item = (thing, demand, right, wrong) => ({ thing, demand, right, wrong: wrong.map(([say, reply]) => ({ say, reply })) });
const DEMANDS = [
  item('a snowman butler', 'AND a SNOWMAN BUTLER for the barn!', 'He brought me hot cocoa once. Now he\'s a puddle with a bow tie.',
    [['Snowmen are too slow.', 'So is your TEA, boss!'], ['It isn\'t cold enough.', 'Then open a WINDOW!']]),
  item('a reindeer taxi', 'AND a REINDEER TAXI to work!', 'It only stops on rooftops. You\'d be late AND stuck up a chimney.',
    [['Reindeer are very busy.', 'Only for ONE night!'], ['You can walk to work.', 'Walking doesn\'t have ANTLERS!']]),
  item('a bed made of marshmallow', 'AND a MARSHMALLOW BED for naps!', 'You\'d eat the pillow by bedtime and the bed by breakfast.',
    [['Beds are for home.', 'Naps are for EVERYWHERE!'], ['Hay is just as soft.', 'Hay is POKEY, boss!']]),
];

const oval = (part, color, x, y, rx, ry, more = {}) => ({ part, shape: 'ellipse', color, mirror: false, x, y, rx, ry, turn: 0, ...more });
const poly = (color, ...points) => ({ part: 'extra', shape: 'polygon', color, mirror: false, points });
const line = (color, width, ...points) => ({ part: 'extra', shape: 'line', color, mirror: false, points, width });
const ANTS = [
  {
    name: 'Donut ant', idea: 'Its back is a big pink donut with sprinkles.',
    shapes: [
      ...LEGS('cookie'), oval('body', 'cookie', 0, 0, 4.6, 4.6), oval('body', 'cookie', -11, 0, 12, 11.5), oval('extra', 'bubblegum', -11, 0, 10, 9.5),
      oval('extra', 'darkChocolate', -11, 0, 3.2, 3), line('sky', 1.2, [-18, -3], [-16, -5]), line('lemon', 1.2, [-10, -7], [-7, -6]),
      line('mint', 1.2, [-5, 2], [-4, 5]), line('cherry', 1.2, [-14, 6], [-11, 7]), oval('head', 'cookie', 8.5, 0, 6.2, 6.2), FEELERS('bubblegum'),
    ],
  },
  {
    name: 'Snowman ant', idea: 'Three snowballs, a red scarf and coal buttons.',
    shapes: [
      ...LEGS('bark'), oval('body', 'cream', -11, 0, 10, 9), oval('body', 'cream', 0, 0, 6.5, 6.5), oval('extra', 'licorice', -14, 0, 1.4, 1.4),
      oval('extra', 'licorice', -9, 0, 1.4, 1.4), oval('head', 'cream', 9, 0, 6.5, 6.5), line('cherry', 2.6, [3.5, -6], [2.5, 0], [3.5, 6]),
      line('cherry', 2.4, [3.5, 6], [-3, 10]), poly('tangerine', [14, -1.3], [21, 0], [14, 1.3]), FEELERS('bark'),
    ],
  },
  {
    name: 'Ladybird ant', idea: 'A shiny red shell with chocolate spots and see-through wings.',
    shapes: [
      ...LEGS('darkChocolate'), oval('wing', 'sky', -13, 9, 8, 5, { mirror: true, turn: -20 }), oval('body', 'darkChocolate', 0, 0, 5, 5),
      oval('body', 'cherry', -10, 0, 11, 9.5), line('darkChocolate', 1, [-20, 0], [0, 0]), oval('extra', 'darkChocolate', -14, 4.5, 2, 2, { mirror: true }),
      oval('extra', 'darkChocolate', -6, 4.5, 2, 2, { mirror: true }), oval('head', 'chocolate', 8.5, 0, 6.2, 6.2), FEELERS('lemon'),
    ],
  },
];
/** What each experiment's pretend replies are made of: good ones, and a bad one. */
const REPLIES = {
  wilds: [DEMANDS, { ...DEMANDS[1], demand: 'Maybe a taxi?' }],
  ants: [ANTS, { ...ANTS[1], shapes: ANTS[1].shapes.slice(1) }],
};

export function pretendFetch(what = 'wilds') {
  const [good, bad] = REPLIES[what];
  let call = 0, given = 0;
  const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
  return async () => {
    call++;
    await new Promise((r) => { setTimeout(r, 300); });
    if (call === 1) return reply(503, { error: { message: 'Pretend: the model is busy' } });
    const items = call === 2 ? [good[given++], bad] : good.slice(given);
    return reply(200, {
      candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ items }) }] } }],
      usageMetadata: { promptTokenCount: 700, candidatesTokenCount: 200 },
    });
  };
}
