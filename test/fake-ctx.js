// A fake CanvasRenderingContext2D for drawing tests. Every method is a no-op
// that records problems a real browser would hit: non-finite numbers,
// negative radii and bad gradient colours. Read them from ctx.__bad.
// (Not a *.test.js file, so the runner doesn't treat it as a test.)
export function fakeCtx() {
  const bad = [];
  const check = (name, args) => {
    args.forEach((a, i) => {
      if (typeof a === 'number' && !Number.isFinite(a)) bad.push(`${name} arg ${i} = ${a}`);
    });
    if (name === 'arc' && args[2] < 0) bad.push(`arc radius ${args[2]}`);
    if (name === 'ellipse' && (args[2] < 0 || args[3] < 0)) bad.push(`ellipse radii ${args[2]},${args[3]}`);
    if (name === 'roundRect') [].concat(args[4] ?? 0).forEach((r) => r < 0 && bad.push(`roundRect radius ${r}`));
  };
  const gradient = () => ({ addColorStop(o, c) { check('addColorStop', [o]); if (!/^(#[0-9a-f]{6}|rgba?\()/i.test(c)) bad.push(`bad colour ${c}`); } });
  return new Proxy({}, {
    get(target, prop) {
      if (prop === '__bad') return bad;
      if (prop in target) return target[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient')
        return (...a) => { check(prop, a); return gradient(); };
      return (...a) => check(String(prop), a);
    },
    set(target, prop, v) { target[prop] = v; return true; },
  });
}
