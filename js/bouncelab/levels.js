// Jawbreaker Bounce: levels 16 to 97 (pure data, no DOM). Each is made from its number, so it's the same every time.
//
// 16 to 26 are more of the same, only bigger. From 27 on THE BOX HAS HOLES IN IT (gaps): if the jawbreaker flies out, that's a
// try gone. A little guard paddle slides up and down (or along the top) in front of each hole, and goes where you point.
// The holes get bigger, and there are more of them, right up to 97.
//   gaps: { l, r, t }: [from, to] of the hole in the left wall, the right wall and the top (board px).
//   guard: how long the guard paddles are.
export const FIRST_OPEN = 27, LAST_LEVEL = 97;
const COLS = 12;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const NAMES = [
  'Gumdrop Garden', 'Toffee Tower', 'Lemon Drops', 'Sherbet Slopes', 'Jelly Jumble', 'Mint Mountain', 'Cola Cubes', 'Fudge Fort', 'Peppermint Parade', 'Marzipan Maze', 'The Whole Sweetshop',
  'A Hole in the Box', 'Mind the Gap', 'Window Seat', 'Breezy Bonbons', 'Who Left That Open?', 'Fresh Air', 'Peekaboo Pops', 'Left a Bit', 'Right a Bit', 'Nougat Nook', 'Draughty Drops', 'Sugar Shutters', 'The Open Window',
  'Two Holes!', 'Both Sides Now', 'Honeycomb Hop', 'Bubblegum Breeze', 'Swiss Cheese Sweets', 'Truffle Tunnel', 'In and Out', 'Caramel Corners', 'Zigzag Zing', 'Sprinkle Storm', 'Cherry Chase', 'Butterscotch Bounce', 'Liquorice Lattice', 'Ping and Pong', 'Humbug Hollow',
  'Barn Door', 'No Wall at All', 'Wide Open', 'Candyfloss Cliff', 'Pear Drop Drop', 'Rhubarb Rumble', 'Side by Side', 'Popping Candy', 'Wobbly Walls', 'Rainbow Rows', 'Flying Saucers', 'Sour Apple Alley', 'Hold On Tight', 'Gobstopper Gulch', 'Edge of the World',
  'Double Doors', 'Nothing to Lean On', 'Wind Tunnel', 'Pixie Dust', 'Treacle Trap', 'Fizzy Fields', 'Strawberry Laces', 'Aniseed Avenue', 'The Long Way Round', 'Bonbon Boulevard', 'Quick Quick Slow', 'Chocolate Checkers', 'Swoosh', 'Turkish Delight', 'Sugar Mice',
  'Raise the Roof', 'Three Holes!', 'Up, Up and Away', 'Sky Light', 'Loose Lid', 'Pick and Mix', 'Jawbreaker Jamboree', 'Everything\'s Open', 'Box? What Box?', 'Dolly Mixture', 'Rocket Lollies', 'The Last Crumb', 'The Biggest Box of All',
];

/** Shapes: is there a brick at (r, c), and how deep in is it? (0: no brick; 1: the edge; 2 and up: further in.) */
const SHAPES = [
  (r, c, H) => (r < H ? 1 + (r % 2) : 0),                                                          // stripes
  (r, c, H) => { const d = Math.abs(c - 5.5) + Math.abs(r - (H - 1) / 2) * 1.6; return d < 6 ? (d < 2.6 ? 3 : d < 4.4 ? 2 : 1) : 0; }, // a diamond
  (r, c, H) => ((r + c) % 2 ? 0 : 1 + (r > H / 2 ? 1 : 0)),                                        // checkers
  (r, c, H) => { const d = Math.abs(c - 5.5); return d <= r + 1 ? (d <= r - 2 ? 2 : 1) : 0; },     // a hill
  (r, c, H) => { const d = Math.abs(c - 5.5); return d <= H - r ? (d <= H - r - 3 ? 2 : 1) : 0; }, // a hill upside down
  (r, c, H) => (Math.floor(c / 2) % 2 ? 0 : 1 + (r % 3 === 1 ? 1 : 0)),                            // columns
  (r, c, H) => (r === 0 || r === H - 1 || c === 0 || c === 11 ? 1 : r > 1 && r < H - 2 && c > 2 && c < 9 ? 2 : 0), // a box in a box
  (r, c) => ((c + r) % 4 < 2 ? 1 + (r % 2) : 0),                                                   // slanty stripes
  (r, c, H) => { const d = Math.hypot((c - 5.5) * 0.9, (r - (H - 1) / 2) * 1.2); return d < 5 && d > 2.2 ? 1 + (d < 3.6 ? 1 : 0) : d < 1.2 ? 3 : 0; }, // a ring
  (r, c, H) => (Math.abs(((c + 0.5) % 4) - 2) + (r % 4) / 2 < 2 ? 1 + (r % 2) : 0),                // little tents
  (r, c, H) => { const q = Math.min(c, 11 - c); return q <= 3 || r >= H - 2 ? (q === 0 ? 2 : 1) : 0; }, // a cup
  (r, c) => (Math.abs(c - 5.5) < 1 || r === 2 || Math.abs(c - 5.5) > 5 ? 2 : r % 2 ? 1 : 0),       // a big H
];

function draw(rand, n, k) {
  const shape = SHAPES[(n * 5 + (n > 60 ? 3 : 0)) % SHAPES.length], H = 5 + (n % 3) + (k > 0.6 && n % 2 ? 1 : 0), rows = [];
  for (let r = 0; r < H; r++) {
    let half = '';
    for (let c = 0; c < COLS / 2; c++) {
      const deep = shape(r, c, H), q = rand();
      half += !deep ? '.' : q < 0.09 ? '*' : n % 7 === 4 && q < 0.22 ? 's' : deep >= 3 ? '3' : deep === 2 ? (q < 0.25 + k * 0.4 ? '2' : '1') : q > 0.97 - k * 0.12 ? '2' : '1';
    }
    rows.push(half + [...half].reverse().join(''));
  }
  if (!rows.some((q) => q.includes('*'))) rows[1] = rows[1].replace('1', '*');
  // A few bits of licorice underneath, with plenty of room to get past.
  if (n % 5 === 0) rows.push('............', n % 2 ? '..#......#..' : '....#..#....');
  return rows;
}

/** The holes in the box for a level: small ones on one side to start with, and by the end they're nearly all hole. */
function holes(n) {
  const low = (size) => { const y = 470 - size; return [y, y + size]; };
  if (n < 40) { const h = low(210 + (n - 27) * 7); return n % 2 ? { l: h } : { r: h }; }
  if (n < 55) { const h = low(210 + (n - 40) * 7); return { l: h, r: h }; }
  if (n < 70) { const h = low(290 + (n - 55) * 7), small = low(210); return n % 2 ? { l: h, r: small } : { l: small, r: h }; }
  if (n < 82) { const h = low(290 + (n - 70) * 8); return { l: h, r: h }; }
  const h = low(290 + (n - 82) * 7), w = 90 + (n - 82) * 7;
  return { l: h, r: h, t: [480 - w, 480 + w] };
}

function make(n) {
  const rand = rng(n * 77 + 5), k = (n - 16) / 81, open = n >= FIRST_OPEN;
  const L = { name: NAMES[n - 16], rows: draw(rand, n, k), speed: Math.round((open ? 350 : 400) + (open ? (n - 27) * 1.3 : (n - 16) * 6)) };
  if (n % 9 === 4) { L.grow = 0.4; L.twist = 'Every smash makes it bigger!'; }
  if (n % 11 === 3) { L.moon = { x: 480, y: 190, r: 40, pull: 7e6 }; L.twist = 'A gumball moon pulls it round!'; }
  if (!open) return { ...L, say: L.twist ?? 'More bricks! Smash them all!', blurb: L.twist ?? 'More and more bricks.' };
  L.gaps = holes(n); L.guard = n < 40 ? 140 : n < 70 ? 135 : 130;
  L.say = n === 27 ? 'There\'s a HOLE in the box! Move up and down to guard it' : n === 40 ? 'Two holes now! If it flies out, you lose a try' : n === 82 ? 'There\'s a hole in the TOP as well!' : L.twist ?? 'Don\'t let it fly out of the box!';
  const count = Object.keys(L.gaps).length;
  L.blurb = L.twist ?? ['', 'A hole in the box!', 'Two holes to guard.', 'Three holes!'][count];
  return L;
}
export const MORE = Array.from({ length: LAST_LEVEL - 15 }, (_, i) => make(i + 16));
