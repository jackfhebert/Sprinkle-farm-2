// Draws an ant made of shapes (see ants.js) in the game's style, and makes it
// walk. Moves match drawAnt in js/antlab/scene.js, so the two can be compared.
import { ball, oval, poly, shade, shadow, tube } from '../js/art/kit.js';
import { eyes } from '../js/art/disasters.js';
import { COLORS, expand } from './ants.js';

/** The points of a leg or antenna at time t: the first stays put, the tip moves most. */
function swing(points, dx, dy) {
  const n = points.length - 1;
  return points.map(([x, y], i) => [x + dx * i / n, y + dy * i / n]);
}

/** An ant at (x, y) facing angle a, k times life size. t walks the legs. */
export function drawShapeAnt(ctx, x, y, a, k, ant, t) {
  shadow(ctx, x + 2 * k, y + 4 * k, 16 * k, 8 * k, 0.22);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(k, k);
  const all = expand(ant.shapes);
  let leg = 0;
  // Legs go underneath, whatever order they came in.
  for (const s of [...all.filter((q) => q.part === 'leg'), ...all.filter((q) => q.part !== 'leg')]) {
    const color = COLORS[s.color];
    ctx.save();
    if (s.part === 'wing') {
      ctx.globalAlpha *= 0.65;
      ctx.scale(1, 0.7 + Math.abs(Math.sin(t * 30)) * 0.3);
    }
    if (s.shape === 'ellipse') {
      oval(ctx, s.x, s.y, s.rx, s.ry, color, { rot: s.turn * Math.PI / 180, line: 1.2, glossy: s.part !== 'wing' && Math.min(s.rx, s.ry) > 3 });
    } else if (s.shape === 'polygon') {
      poly(ctx, s.points, color, 1.2);
    } else {
      let pts = s.points;
      if (s.part === 'leg') {
        const i = leg++, side = Math.sign(pts.at(-1)[1]) || 1;
        pts = swing(pts, Math.sin(t * 16 + Math.floor(i / 2) * 2.1) * 3 * side, 0);
      }
      if (s.part === 'antenna') pts = swing(pts, 0, Math.sin(t * 6 + Math.sign(pts.at(-1)[1])) * 1.5);
      const trace = () => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); };
      if (s.part === 'leg' || s.part === 'antenna') {
        ctx.strokeStyle = shade(color, 0.35);
        ctx.lineWidth = s.width;
        ctx.lineCap = ctx.lineJoin = 'round';
        trace();
        ctx.stroke();
        if (s.part === 'antenna') ball(ctx, ...pts.at(-1), 1.4, color, { glossy: false, line: 0.6 });
      } else tube(ctx, trace, color, s.width);
    }
    ctx.restore();
  }
  // The face goes on last, looking up at you whatever way it walks.
  const head = all.find((s) => s.part === 'head');
  ctx.translate(head.x + 1, head.y);
  ctx.rotate(-a);
  eyes(ctx, 0, -1, 2.2, 1.6, t);
  ctx.restore();
}
