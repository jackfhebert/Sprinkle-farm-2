// Short numbers for the HUD: 950, 1.2K, 3.4M, 5.6B, 7.8T (PRD v2 §5 #7).
const UNITS = [[1e21, 'Sx'], [1e18, 'Qi'], [1e15, 'Q'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];

export function fmt(n) {
  if (!Number.isFinite(n)) return '∞';
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a >= 1e24) return sign + a.toExponential(1).replace('+', '');
  for (const [v, u] of UNITS) {
    if (a >= v) {
      const x = a / v;
      // 1.2K, 12K, 123K: never more than 3 digits.
      const s = x >= 100 ? Math.floor(x).toString() : (Math.floor(x * 10) / 10).toString();
      return sign + s + u;
    }
  }
  return sign + Math.floor(a).toString();
}
