// Making a burrow hot (pure, no DOM): where the grates go, and what rolls along (nesthot.js has the rules).
/** Put the grates, and things that roll, in a map that's all done but for those. heat: 1 to 4. */
export function warmUp(m, heat, rand) {
  m.flames = []; m.rollers = [];
  // (Nobody lives in the syrup: whoever marches up and down keeps to the longer dry end.)
  m.folk = m.folk.flatMap(([who, x, y, lo = x, hi = x, d]) => {
    const q = m.pools.find(([a, b, w]) => b === y && lo < a + w + 0.5 && hi > a - 0.5); if (!q) return [d ? [who, x, y, lo, hi, d] : [who, x, y]];
    const left = [lo, q[0] - 0.8], right = [q[0] + q[2] + 0.8, hi], [a, b] = left[1] - left[0] > right[1] - right[0] ? left : right;
    return d && b - a >= 3 ? [[who, (a + b) / 2, y, a, b, d]] : [];
  });
  const floors = [...new Set(m.rooms.map(([, y, , h]) => y + h))], inside = (x, [a, , w]) => x >= a && x < a + w, start = m.lanterns[0];
  for (const fy of floors) {
    const free = m.rooms.filter((r) => r[3] >= 5 && r[1] + r[3] === fy && !(inside(start[0], r) && start[1] === fy) && !(m.queen && m.queen.y === fy && inside(m.queen.x, r)) && !m.pools.some((q) => q[1] === fy && inside(q[0], r)));
    const roll = heat > 1 && free.length > 1 ? free.reduce((a, b) => (b[2] > a[2] ? b : a)) : null;
    if (roll) { const ends = [[roll[0] + 0.8, fy], [roll[0] + roll[2] - 0.8, fy]]; m.rollers.push({ kind: heat === 2 ? 'popcorn' : 'cinnamon', every: 9 - heat * 0.5, speed: 2 + heat * 0.15, pts: rand() < 0.5 ? ends : ends.reverse() }); }
    const near = [...m.lanterns.map(([x, y]) => [x, y, 4]), ...m.ropes.flatMap(([x, a, b]) => [[x, a, 2], [x, b, 2]]), ...m.doors.map((d) => [d.x, d.y + d.high, 2]), ...(m.gates ?? []).map((g) => [g.x, g.y + g.high, 2]), ...[...m.mushrooms, ...m.vents, ...(m.pegs ?? [])].map(([x, y]) => [x, y, 2]), [m.chute.x, m.chute.y, 3]].filter((q) => q[1] === fy);
    for (const r of free) if (r !== roll) for (let n = heat > 2 && r[2] > 13 ? 2 : 1, go = 0; n && go < 30; go++) {
      const x = r[0] + 2 + Math.floor(rand() * (r[2] - 4)); if (near.some(([a, , far]) => Math.abs(a - x) < far)) continue;
      m.flames.push([x, fy, 5 - heat * 0.3, Math.round(rand() * 40) / 10]); near.push([x, fy, 5]); n--;
    }
  }
}
