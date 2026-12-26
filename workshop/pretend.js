// A pretend Gemini, to try the page without a key: the first call is "busy",
// the second has one good item and one bad one, the third fixes it.
const item = (thing, demand, right, wrong) => ({ thing, demand, right, wrong: wrong.map(([say, reply]) => ({ say, reply })) });
const GOOD = [
  item('a snowman butler', 'AND a SNOWMAN BUTLER for the barn!', 'He brought me hot cocoa once. Now he\'s a puddle with a bow tie.',
    [['Snowmen are too slow.', 'So is your TEA, boss!'], ['It isn\'t cold enough.', 'Then open a WINDOW!']]),
  item('a reindeer taxi', 'AND a REINDEER TAXI to work!', 'It only stops on rooftops. You\'d be late AND stuck up a chimney.',
    [['Reindeer are very busy.', 'Only for ONE night!'], ['You can walk to work.', 'Walking doesn\'t have ANTLERS!']]),
  item('a bed made of marshmallow', 'AND a MARSHMALLOW BED for naps!', 'You\'d eat the pillow by bedtime and the bed by breakfast.',
    [['Beds are for home.', 'Naps are for EVERYWHERE!'], ['Hay is just as soft.', 'Hay is POKEY, boss!']]),
];

export function pretendFetch() {
  let call = 0, given = 0;
  const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
  return async () => {
    call++;
    await new Promise((r) => { setTimeout(r, 300); });
    if (call === 1) return reply(503, { error: { message: 'Pretend: the model is busy' } });
    const items = call === 2 ? [GOOD[given++], { ...GOOD[1], demand: 'Maybe a taxi?' }] : GOOD.slice(given);
    return reply(200, {
      candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ items }) }] } }],
      usageMetadata: { promptTokenCount: 700, candidatesTokenCount: 200 },
    });
  };
}
