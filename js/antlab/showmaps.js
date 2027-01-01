// The places after level 1,000: Dino Dig, The Big Top, Moon Base, and the Baby Ants' Playroom, which is a secret (pure, no DOM). And under all of it, one that's a secret too: The Giant Burrow.
// Six sneaking levels in each, made by denmaps.js like The Deep Down's. What's different is act: the biggest hall on the
// first two floors gets something to ride on, and the best things are up where only that can take you.
/** How strongly Moon Base pulls you down, next to everywhere else. */
const HALF_G = 0.45;

/** The widest clear bit of a hall: [left, how wide], between whatever's in the way already. */
function clear(p) {
  const { q, h } = p, stops = [h.x, ...q.busy.filter((b) => b > h.x && b < h.x + h.w).flatMap((b) => [b - 1, b + 2]), h.x + h.w].sort((a, b) => a - b);
  let best = [0, 0]; for (let i = 0; i + 1 < stops.length; i += 2) if (stops[i + 1] - stops[i] > best[1]) best = [stops[i], stops[i + 1] - stops[i]];
  return best;
}
/** An act this wide, in the middle of the clear bit. put(x, y): x0 is its left side, y the floor. */
const act = (wide, put) => (m, p, rand) => {
  const [x, w] = clear(p); if (w < wide || p.h.h < 8) return false;
  const x0 = x + Math.floor(rand() * (w - wide + 1)), y = p.q.y;
  const shelf = (dx, up, n) => { m.shelves.push([x0 + dx, y - up, n]); p.spots.push([x0 + dx + n / 2, y - up, n]); };
  put(m, x0, y, shelf, (dx) => p.q.busy.push(x0 + dx));
  return true;
};

const PLACES_OF = [
  {
    look: 'dino', extra: { movers: [] },
    names: ['The Fossil Shop', 'The Long-Neck\'s Lift', 'The Dark Dig', 'The Bone Museum', 'Pterosaur Pass', 'The Sleeping Queen\'s Dino'],
    rooms: ['The Dig', 'Fossil Corner', 'Egg Alley', 'The Bone Store', 'Footprint Hall', 'The Brush Cupboard', 'Fern Court', 'The Big Skull', 'Claw Street', 'Amber Nook', 'The Tooth Shelf', 'Nest Number Nine'],
    starts: ['The dinosaurs are friendly! Ride up on the long-neck\'s head 🦕', 'Long-neck up, pterosaur across! Find all 10 candies 🦕', 'It\'s dark down here. Follow your glow-bugs 🫙', 'Pssst! There\'s an ant costume on a peg 🐜', 'All aboard the pterosaur! Two keys to find 🗝️', 'Shhh! The Queen\'s asleep, and so is her dinosaur 😴'],
    // Up on a long-neck's head, and across on a pterosaur's back.
    act: act(18, (m, x, y, shelf, keep) => {
      m.movers.push({ from: [x + 1.6, y - 1.3], to: [x + 1.6, y - 5.3], period: 7, wide: 2.4, look: 'neck', floor: y }); keep(1);
      shelf(3, 6, 3); m.movers.push({ from: [x + 7.6, y - 4.6], to: [x + 12.4, y - 4.6], period: 7, wide: 2.6, look: 'ptero' }); shelf(14, 5, 3);
    }),
  },
  {
    look: 'circus', extra: { costume: 'clown', movers: [] },
    names: ['The Ticket Office', 'Trapeze Tunnels', 'Lights Out at the Big Top', 'Send In the Clowns', 'The Cannon Room', 'The Grand Finale'],
    rooms: ['The Ring', 'Popcorn Corner', 'The Juggling Hall', 'Ticket Street', 'The Hoop Store', 'Custard Pie Corner', 'The Tightrope Loft', 'Unicycle Alley', 'The Drum Stand', 'Balloon Bay', 'The Wobbly Mirrors', 'Strongman\'s Shelf'],
    starts: ['Roll up! Jump on the trapeze and swing to the candy 🎪', 'Swing, jump, swing! Find all 10 candies 🎪', 'Somebody\'s turned the lights out! Follow your glow-bugs 🫙', 'Ants only let CLOWNS in. Find a red nose! 🤡', 'Hop in the cannon. 3, 2, 1... WHEE! 💥', 'The Queen fell asleep in the front row. Shhh! 😴'],
    // A trapeze between two high shelves, and a cannon.
    act: act(20, (m, x, y, shelf, keep) => {
      shelf(0, 5, 3); shelf(12, 5, 3); m.movers.push({ swing: [x + 7.5, y - 7.8, 5.5, 0.75], period: 4.6, wide: 2.4, look: 'trapeze' });
      m.vents.push([x + 17, y, 6]); keep(17); shelf(18, 2, 2);
    }),
  },
  {
    look: 'base', extra: { floaty: HALF_G, movers: [] },
    names: ['The Airlock', 'Satellite Street', 'The Dark Side of the Moon', 'The Space Suit Room', 'Crater Corner', 'The Queen\'s Rocket'],
    rooms: ['Mission Control', 'The Airlock', 'Cheese Corner', 'The Moon Garden', 'Rocket Row', 'The Star Window', 'Helmet Hall', 'The Buggy Shed', 'Comet Corner', 'The Floaty Kitchen', 'Crater Court', 'The Telescope'],
    starts: ['You\'re on the MOON! One hop goes up, up, up 🌙', 'Step onto a satellite as it goes round 🛰️', 'No lights on this side! Follow your glow-bugs 🫙', 'Pssst! There\'s an ant costume on a peg 🐜', 'Jump high, float down. Find two keys 🗝️', 'The Queen\'s asleep in her rocket. Tiptoe! 😴'],
    // Two satellites going round and round.
    act: act(17, (m, x, y, shelf) => {
      shelf(0, 6, 2); shelf(7, 4, 3); shelf(15, 6, 2);
      for (const phase of [0, 0.5]) m.movers.push({ ring: [x + 8.5, y - 4, 5, 1.7], period: 10, phase, wide: 2.3, look: 'satellite' });
    }),
  },
  {
    look: 'nursery', secret: true, extra: { beetles: [] },
    names: ['The Secret Playroom', 'The Bouncy Room', 'After Bedtime', 'The Dressing-Up Box', 'The Toy Mountain', 'The Queen\'s Bedtime Story'],
    rooms: ['The Ball Pit', 'Cot Corner', 'The Rattle Room', 'Bib Alley', 'The Nap Nook', 'Building Blocks', 'The Milk Bar', 'Crayon Corner', 'The Toy Box', 'Peekaboo Place', 'The Bath Ducks', 'Wobble Hall'],
    starts: ['You found the secret playroom! 🍼 The balls are for bouncing on', 'BOING! Hold jump on a ball for a really big bounce', 'Everybody\'s in bed. Follow your glow-bugs 🫙', 'Dress up as an ant, and join in 🐜', 'Two keys, 10 candies and a LOT of toys 🧸', 'Shhh! The Queen fell asleep reading the story 😴'],
    // Big bouncy balls, and shelves only a ball can get you to.
    act: act(17, (m, x, y, shelf, keep) => {
      shelf(0, 6, 3); m.beetles.push([x + 5, y]); keep(5); shelf(7, 6, 3); m.beetles.push([x + 12, y]); keep(12); shelf(14, 5, 3);
    }),
  },
];
/** The Giant Burrow goes under everywhere: seven floors, every one done up like a different place, with everybody's rides in it. */
export const GIANT_LOOKS = ['garden', 'dino', 'circus', 'crystal', 'nursery', 'frost', 'royal'];
export const SHOWS_OF = Object.freeze([...PLACES_OF, {
  look: 'giant', secret: true, floors: 7, cols: 92, extra: { movers: [], beetles: [] }, names: Array(6).fill('The Giant Burrow'),
  rooms: ['The Biggest Hall', 'Under Everything', 'The Long Way Down', 'Old Root Road', 'Grandma\'s Pantry', 'The Ten Thousand Beds', 'The Sock Mountain', 'Lost Property', 'The Bottom of the Sea', 'Under the Moon', 'The Crumb Bank', 'The Ant Museum', 'Echo Hall', 'The Warm Bit', 'The Very Long Table', 'Nearly There', 'Spare Candy', 'The Oldest Tunnel', 'The Jam Lake Path', 'Somebody\'s Kitchen', 'The Map Room', 'The Quiet Mile', 'The Big Snore', 'Left Foot Lane', 'Right Foot Road', 'The Button Hoard', 'The Secret Secret', 'Halfway House', 'The Wobbly Stairs', 'World\'s End'],
  starts: Array(6).fill('It goes under the WHOLE WORLD! 🌍 Seven floors, all the way down'),
  act: (m, p, rand) => PLACES_OF[p.f % 4].act(m, p, rand),
}]);
