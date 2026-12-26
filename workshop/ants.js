// Experiment 2: art for new ants (Sugar Ants). Gemini describes an ant as a
// list of shapes, never as code; antart.js draws and animates it. Here: the
// prompt, the shape list we ask for, and the checks. Pure: no page, no network.
import { ANTS } from '../js/antlab/round.js';
import { CANDY, EARTH } from '../js/art/palette.js';
import { norm, textProblems } from './words.js';

/** Bump when the prompt or the checks change, so ratings can be compared. */
export const PROMPT_VERSION = 1;

/** The only thing you can choose. No free text goes into the prompt. */
export const THEMES = {
  any: 'anything silly you like',
  sweets: 'made of sweets or cakes: marshmallow, donut, gummy, cupcake',
  christmas: 'Christmas: snow, presents, candy canes, woolly hats',
  kitchen: 'things from a kitchen: teapots, spoons, toast, chef hats',
  jobs: 'ants with a job: painter, postie, musician, gardener',
  weather: 'weather: clouds, rainbows, raincoats, sunshine',
  space: 'space: helmets, rockets, stars, friendly aliens',
};

export const COLORS = Object.freeze({ ...CANDY, ...EARTH });
export const PARTS = ['leg', 'wing', 'antenna', 'body', 'head', 'extra'];
/** The box an ant has to fit in (it faces right; the middle of it is 0, 0). */
export const BOX = { x: 26, y: 20 };
export const MOST_SHAPES = 30;

const num = (description) => ({ type: 'number', description });
export const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'A short friendly name ending in "ant", e.g. "Teapot ant". At most 24 characters.' },
          idea: { type: 'string', description: 'One short sentence: what makes it look special. At most 90 characters.' },
          shapes: {
            type: 'array',
            description: 'The drawing, back to front.',
            items: {
              type: 'object',
              properties: {
                part: { type: 'string', enum: PARTS },
                shape: { type: 'string', enum: ['ellipse', 'polygon', 'line'] },
                color: { type: 'string', enum: Object.keys(COLORS) },
                mirror: { type: 'boolean', description: 'Also draw a copy flipped to the other side (y becomes -y).' },
                x: num('Ellipse only: middle.'),
                y: num('Ellipse only: middle.'),
                rx: num('Ellipse only: half its length along x.'),
                ry: num('Ellipse only: half its length along y.'),
                turn: num('Ellipse only: degrees to turn it. Usually 0.'),
                points: { type: 'array', description: 'Polygon (3 to 12) or line (2 to 6) only: [x, y] pairs.', items: { type: 'array', items: { type: 'number' } } },
                width: num('Line only: how thick, 1 to 5.'),
              },
              required: ['part', 'shape', 'color', 'mirror'],
            },
          },
        },
        required: ['name', 'idea', 'shapes'],
      },
    },
  },
  required: ['items'],
};

const oval = (part, color, x, y, rx, ry, more = {}) => ({ part, shape: 'ellipse', color, mirror: false, x, y, rx, ry, turn: 0, ...more });
const pair = (part, color, width, ...points) => ({ part, shape: 'line', color, mirror: true, points, width });
export const LEGS = (color) => [[-5, -7], [-1, -1], [3, 5]].map(([a, b]) => pair('leg', color, 1.8, [a, 0], [b, 11]));
export const FEELERS = (color) => pair('antenna', color, 1.3, [12, 2.5], [16, 5], [19, 8]);

/** The game's plain worker ant, as shapes: what Gemini starts from. */
export const WORKER = {
  name: 'Plain ant',
  idea: 'The ordinary one: three round chocolate balls.',
  shapes: [
    ...LEGS('chocolate'), oval('body', 'chocolate', -10, 0, 8.5, 7), oval('body', 'chocolate', 0, 0, 4.6, 4.6),
    oval('head', 'chocolate', 8.5, 0, 6.2, 6.2), FEELERS('chocolate'),
  ],
};

const SYSTEM = `You design cute cartoon ants for a candy farm game for children aged 5 to 9.
Each ant is seen from above and faces RIGHT (its head is at positive x). You draw it as a list of simple shapes.
Rules:
- Everything stays between x = -${BOX.x} and ${BOX.x}, and y = -${BOX.y} and ${BOX.y}. The middle is 0, 0.
- Exactly one head, an ellipse. Leave its middle clear: the game draws two eyes there.
- Six legs: lines from the body out to the side, feet at about y = 11. Use three legs with mirror on.
- Two antennae: lines from the head. Use one with mirror on. The game adds a ball on each tip.
- At least one body shape. Wings only if they suit it.
- "extra" shapes are what makes it special: hats, patterns, things it carries. Use 3 to 12 of them, big and bold enough to see when the ant is tiny.
- Every shape touches another one; nothing floats. At most ${MOST_SHAPES} shapes, counting mirrored ones twice.
- Shapes are drawn in order, later ones on top. Use bright colours that stand out from green grass and a tan path.
- Friendly and silly. Nothing scary, no weapons, no words, no brands.
- Each ant should be recognisable at a glance, and very different from the others.`;

export function makePrompt(theme, missing, kept = [], problems = []) {
  const taken = [...Object.values(ANTS), ...kept].map((a) => a.name);
  return {
    system: SYSTEM,
    schema: SCHEMA,
    prompt: [
      `Design ${missing} new ${missing === 1 ? 'ant' : 'ants'}. Theme: ${THEMES[theme] ?? THEMES.any}.`,
      `This is the game's plain ant, to show the format and the size. Yours should look much more interesting:\n${JSON.stringify({ items: [WORKER] })}`,
      `Already used, so don't repeat: ${taken.join('; ')}.`,
      problems.length ? `Your last try had these problems, so avoid them:\n- ${problems.slice(0, 8).join('\n- ')}` : '',
    ].filter(Boolean).join('\n\n'),
  };
}

/** The list with every mirrored copy written out. (Flipping the numbers, not the picture, keeps the light top-left.) */
export function expand(shapes) {
  return shapes.flatMap((s) => {
    if (!s.mirror) return [s];
    return [s, s.shape === 'ellipse' ? { ...s, y: -s.y, turn: -(s.turn ?? 0) } : { ...s, points: s.points.map(([x, y]) => [x, -y]) }];
  });
}

/** The box round one shape: [left, top, right, bottom]. */
export function boxOf(s) {
  if (s.shape === 'ellipse') {
    const a = (s.turn ?? 0) * Math.PI / 180;
    const w = Math.hypot(s.rx * Math.cos(a), s.ry * Math.sin(a)), h = Math.hypot(s.rx * Math.sin(a), s.ry * Math.cos(a));
    return [s.x - w, s.y - h, s.x + w, s.y + h];
  }
  const half = s.shape === 'line' ? s.width / 2 : 0;
  const xs = s.points.map((p) => p[0]), ys = s.points.map((p) => p[1]);
  return [Math.min(...xs) - half, Math.min(...ys) - half, Math.max(...xs) + half, Math.max(...ys) + half];
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** What's wrong with one shape by itself. */
function shapeProblem(s) {
  if (!s || typeof s !== 'object') return 'is not a shape';
  if (!PARTS.includes(s.part)) return `has an unknown part "${s.part}"`;
  if (!Object.hasOwn(COLORS, s.color)) return `has a colour that's not in the palette: "${s.color}"`;
  if (['leg', 'antenna'].includes(s.part) && s.shape !== 'line') return `is a ${s.part}, so it must be a line`;
  if (s.part === 'head' && s.shape !== 'ellipse') return 'is a head, so it must be an ellipse';
  if (s.shape === 'ellipse') {
    if (![s.x, s.y, s.rx, s.ry, s.turn ?? 0].every(isNum)) return 'needs numbers for x, y, rx and ry';
    if (s.rx < 0.5 || s.ry < 0.5) return 'is too small to see';
  } else if (s.shape === 'polygon' || s.shape === 'line') {
    const [least, most] = s.shape === 'line' ? [2, 6] : [3, 12];
    if (!Array.isArray(s.points) || s.points.length < least || s.points.length > most) return `needs ${least} to ${most} points`;
    if (!s.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(isNum))) return 'has a point that is not [x, y]';
    if (s.shape === 'line' && !(isNum(s.width) && s.width >= 0.5 && s.width <= 6)) return 'needs a width from 1 to 5';
  } else return `has an unknown shape "${s.shape}"`;
  const [l, t, r, b] = boxOf(s);
  if (l < -BOX.x - 0.5 || r > BOX.x + 0.5 || t < -BOX.y - 0.5 || b > BOX.y + 0.5) return 'goes outside the box';
  return null;
}

/** How many shapes aren't joined to the head, going from touching box to touching box. */
function floating(shapes) {
  const boxes = shapes.map(boxOf), near = 1.5;
  const touch = (a, b) => a[0] - near <= b[2] && b[0] - near <= a[2] && a[1] - near <= b[3] && b[1] - near <= a[3];
  const joined = new Set([shapes.findIndex((s) => s.part === 'head')]);
  for (const i of joined) boxes.forEach((b, j) => { if (touch(boxes[i], b)) joined.add(j); }); // (a Set's loop sees what's added on the way)
  return shapes.length - joined.size;
}

/** What's wrong with one ant (empty: nothing). */
export function antProblems(item, taken = new Set()) {
  if (!item || typeof item !== 'object') return ['not an object'];
  const out = [...textProblems('name', item.name, 24), ...textProblems('idea', item.idea, 90)];
  const who = typeof item.name === 'string' ? item.name.slice(0, 24) : 'an ant';
  if (typeof item.name === 'string' && taken.has(norm(item.name))) out.push(`"${who}" is already used`);
  if (!Array.isArray(item.shapes) || !item.shapes.length) return [...out, `${who} has no shapes`];
  const bad = item.shapes.map((s, i) => [i + 1, shapeProblem(s)]).filter(([, p]) => p);
  if (bad.length) return [...out, ...bad.slice(0, 3).map(([n, p]) => `${who}: shape ${n} ${p}`)];

  const all = expand(item.shapes);
  const count = (part) => all.filter((s) => s.part === part).length;
  if (all.length > MOST_SHAPES) out.push(`${who} has ${all.length} shapes, the most is ${MOST_SHAPES}`);
  if (count('head') !== 1) return [...out, `${who} must have exactly one head (not mirrored)`];
  if (count('leg') !== 6) out.push(`${who} has ${count('leg')} legs, not 6`);
  if (count('antenna') !== 2) out.push(`${who} has ${count('antenna')} antennae, not 2`);
  if (!count('body')) out.push(`${who} has no body`);
  if (!count('extra')) out.push(`${who} has nothing special about it (no extra shapes)`);
  if (all.some((s) => s.part === 'leg' && Math.abs(s.points.at(-1)[1]) < 7)) out.push(`${who} has a leg that doesn't reach out to the side`);
  if (all.find((s) => s.part === 'head').x < 3) out.push(`${who} doesn't face right (its head must be at positive x)`);
  const loose = floating(all);
  if (loose) out.push(`${who} has ${loose} shapes floating away from it`);
  return out;
}

/** Sort a reply into good ants (just the parts we draw) and problems. */
export function checkAnts(data, kept = []) {
  if (!Array.isArray(data?.items)) return { good: [], problems: ['reply has no list of items'] };
  const taken = new Set([...Object.values(ANTS), ...kept].map((a) => norm(a.name)));
  const good = [], problems = [];
  for (const item of data.items) {
    const bad = antProblems(item, taken);
    if (bad.length) { problems.push(...bad); continue; }
    taken.add(norm(item.name));
    good.push({
      name: item.name.trim(),
      idea: item.idea.trim(),
      shapes: item.shapes.map((s) => ({
        part: s.part, shape: s.shape, color: s.color, mirror: s.mirror === true,
        ...(s.shape === 'ellipse' ? { x: s.x, y: s.y, rx: s.rx, ry: s.ry, turn: s.turn ?? 0 } : { points: s.points }),
        ...(s.shape === 'line' ? { width: s.width } : {}),
      })),
    });
  }
  if (!data.items.length) problems.push('the list was empty');
  return { good, problems };
}
