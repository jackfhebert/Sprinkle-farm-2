// Sugar Ants, The Emperor's 500: twenty lands of twenty-five levels, after everything else (pure data, no DOM).
//
// Nobody could draw 500 paths by hand, so each level is made from its number: the same number always makes the same
// level. LANDS says who lives where, SLOTS what kind of level each of a land's twenty-five is, and TOUGH how tough each
// one's ants are (worked out by letting a robot play every level: empiredata.js).
//
//   Every land's 10th level has the King Ant's Dad in it, its 20th the Emperor, and its 25th somebody grand on a big board.
//   The first level of every land is always open, so you can start wherever you like.
//
// Then eight lands more, The Deep Down (levels 777 to 1000). In six of them you go down the holes too: 23 tower levels each,
// with six sneaking ones in between (denmaps.js). SPOTS says what's at every place in the list, all 724 of them.
import { PATHS, TOUGH, PAR } from './empiredata.js';

export const LAND_SIZE = 25, FIRST_NUMBER = 277, OLD_LANDS = 20;

/** A small seeded random number maker (0..1). (round.js has one too, but it isn't ready yet when this runs.) */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- Who lives where ------------------------------------------------------------------------------------------------

// who: who comes, from the easy ones to the hard ones. first: five words for the names. boss: who's in the last level.
export const LANDS = Object.freeze([
  { name: 'The Wasp Nest', icon: '🐝', say: 'Bees, and their very zippy cousins', theme: 'grass', first: ['Buzzy', 'Stripy', 'Zippy', 'Hummy', 'Whizzy'], who: ['worker', 'bee', 'wasp', 'runner', 'soldier'], boss: 'waspqueen' },
  { name: 'Dad\'s Garden', icon: '🧔', say: 'The King Ant\'s Dad knows a LOT of jokes', theme: 'grass', first: ['Giggly', 'Jokey', 'Cheery', 'Grassy', 'Leafy'], who: ['worker', 'tiny', 'leaf', 'runner', 'wasp', 'soldier'], boss: 'kingdad' },
  { name: 'The Palace Picnic', icon: '🧺', say: 'Everybody grand has come for lunch', theme: 'blanket', first: ['Picnic', 'Jammy', 'Crumby', 'Checky', 'Buttery'], who: ['worker', 'jelly', 'runner', 'bee', 'soldier', 'fire'], boss: 'bigemp' },
  { name: 'The Honey Hall', icon: '🍯', say: 'Golden, sticky and full of bees', theme: 'hive', first: ['Honey', 'Golden', 'Sticky', 'Waxy', 'Drippy'], who: ['bee', 'wasp', 'drone', 'worker', 'bomber'], boss: 'waspqueen' },
  { name: 'The Royal Kitchen', icon: '🍳', say: 'Who left the lid off the sugar?', theme: 'kitchen', first: ['Sugary', 'Floury', 'Toasty', 'Bubbly', 'Crispy'], who: ['tiny', 'worker', 'sneaky', 'beetle', 'runner', 'wasp'], boss: 'king' },
  { name: 'Snowy Castle', icon: '⛄', say: 'Wrap up warm!', theme: 'snow', first: ['Snowy', 'Frosty', 'Chilly', 'Icy', 'Shivery'], who: ['worker', 'leaf', 'soldier', 'hopper', 'bee', 'beetle'], boss: 'kingdad' },
  { name: 'The Moonlit March', icon: '🌙', say: 'Tiptoe. The Emperor\'s asleep', theme: 'night', first: ['Moony', 'Starry', 'Sleepy', 'Dreamy', 'Twinkly'], who: ['worker', 'sneaky', 'runner', 'digger', 'wasp', 'leaf'], boss: 'bigemp', night: true },
  { name: 'Umbrella Kingdom', icon: '☔', say: 'Rain washes everybody back a bit', theme: 'rain', first: ['Rainy', 'Splashy', 'Puddly', 'Drizzly', 'Soggy'], who: ['worker', 'soldier', 'jelly', 'hopper', 'fire', 'tiny'], boss: 'king', rain: true },
  { name: 'The Sandy Empire', icon: '🏖️', say: 'Buckets, spades and beetles', theme: 'sand', first: ['Sandy', 'Sunny', 'Shelly', 'Toffee', 'Breezy'], who: ['digger', 'worker', 'beetle', 'runner', 'wasp', 'fire'], boss: 'kingdad' },
  { name: 'The Emperor\'s Toys', icon: '👑', say: 'He\'s got every toy there is', theme: 'tabletop', first: ['Bouncy', 'Wobbly', 'Clicky', 'Springy', 'Jumpy'], who: ['worker', 'hopper', 'tiny', 'jelly', 'coat', 'bee', 'band'], boss: 'bigemp' },
  { name: 'The Sweet Factory', icon: '🏭', say: 'Clank, clank, whoosh', theme: 'belt', first: ['Clanky', 'Steamy', 'Whirry', 'Rumbly', 'Squeaky'], who: ['unfinished', 'worker', 'runner', 'soldier', 'beetle', 'drone'], boss: 'king' },
  { name: 'Hornet Harbor', icon: '⚓', say: 'The wasps have found the seaside', theme: 'harbor', first: ['Salty', 'Wavy', 'Fishy', 'Foamy', 'Pearly'], who: ['wasp', 'bee', 'worker', 'tiny', 'bomber', 'leaf'], boss: 'waspqueen' },
  { name: 'The Market Square', icon: '🛍️', say: 'Three for one on lollipops!', theme: 'bazaar', first: ['Busy', 'Noisy', 'Fruity', 'Minty', 'Lemony'], who: ['tiny', 'worker', 'coat', 'sneaky', 'jelly', 'wasp', 'band'], boss: 'kingdad' },
  { name: 'Grandad\'s Storybook', icon: '📖', say: 'Once upon a time, there was an ant', theme: 'page', first: ['Inky', 'Scribbly', 'Papery', 'Dotty', 'Curly'], who: ['unfinished', 'leaf', 'runner', 'hopper', 'bee', 'soldier'], boss: 'bigemp' },
  { name: 'Castle in the Clouds', icon: '☁️', say: 'Mind the gap!', theme: 'sky', first: ['Cloudy', 'Fluffy', 'Floaty', 'Feathery', 'Airy'], who: ['leaf', 'bee', 'wasp', 'worker', 'bomber', 'tiny'], boss: 'waspqueen' },
  { name: 'The Royal Theater', icon: '🎭', say: 'Ladies and gentlemen: the King Ant!', theme: 'stage', first: ['Dancy', 'Sparkly', 'Tappy', 'Glittery', 'Twirly'], who: ['band', 'worker', 'runner', 'sneaky', 'jelly', 'coat', 'wasp'], boss: 'king' },
  { name: 'The Midnight Hive', icon: '🏮', say: 'Bees with bedtime lanterns', theme: 'night', first: ['Shadowy', 'Glowy', 'Snoozy', 'Whispery', 'Velvety'], who: ['bee', 'wasp', 'sneaky', 'drone', 'digger', 'bomber'], boss: 'waspqueen', night: true },
  { name: 'The Winter Palace', icon: '❄️', say: 'The Emperor\'s holiday home', theme: 'snow', first: ['Frozen', 'Sledgy', 'Mitteny', 'Cocoa', 'Woolly'], who: ['soldier', 'beetle', 'hopper', 'leaf', 'wasp', 'fire'], boss: 'bigemp' },
  { name: 'The Grand Parade', icon: '🎺', say: 'Everybody\'s marching', theme: 'blanket', first: ['Marchy', 'Trumpety', 'Flaggy', 'Drummy', 'Stompy'], who: ['band', 'soldier', 'runner', 'tiny', 'wasp', 'jelly', 'beetle'], boss: 'kingdad' },
  { name: 'The Emperor\'s Throne', icon: '🏰', say: 'Everybody grand, all in one room', theme: 'stage', first: ['Royal', 'Mighty', 'Shiny', 'Fancy', 'Grand'], who: ['soldier', 'wasp', 'beetle', 'drone', 'fire', 'jelly', 'band'], boss: 'everybody' },
  // The Deep Down. den: these have sneaking levels as well (which look: denmaps.js).
  { name: 'The Vegetable Patch', icon: '🥕', say: 'Carrots up top, and tunnels underneath', theme: 'grass', first: ['Carroty', 'Muddy', 'Rooty', 'Wormy', 'Pumpkin'], who: ['worker', 'digger', 'leaf', 'tiny', 'beetle', 'wasp'], boss: 'king', den: 0 },
  { name: 'The Crystal Caves', icon: '💎', say: 'Everything twinkles down here', theme: 'night', first: ['Crystal', 'Ruby', 'Glinty', 'Gemmy', 'Emerald'], who: ['worker', 'sneaky', 'digger', 'beetle', 'jelly', 'bee'], boss: 'waspqueen', night: true, den: 1 },
  { name: 'The Ice Cream Igloo', icon: '🍦', say: 'Mind you don\'t slip', theme: 'snow', first: ['Slippy', 'Vanilla', 'Penguin', 'Waffly', 'Melty'], who: ['worker', 'hopper', 'leaf', 'soldier', 'beetle', 'wasp'], boss: 'kingdad', den: 2 },
  { name: 'The Clockwork Burrow', icon: '⚙️', say: 'Tick, tock, tick, tock', theme: 'belt', first: ['Ticky', 'Tocky', 'Coggy', 'Rusty', 'Rattly'], who: ['unfinished', 'runner', 'soldier', 'worker', 'drone', 'beetle'], boss: 'bigemp', den: 3 },
  { name: 'The Dream Burrow', icon: '💤', say: 'Shhh. Even the ants are yawning', theme: 'night', first: ['Pillowy', 'Yawny', 'Cuddly', 'Snugly', 'Hushed'], who: ['leaf', 'worker', 'sneaky', 'bee', 'jelly', 'bomber'], boss: 'waspqueen', night: true, den: 4 },
  { name: 'The Emperor\'s Cellar', icon: '🗝️', say: 'So THIS is where he keeps his crowns', theme: 'stage', first: ['Secret', 'Crowny', 'Candlelit', 'Dusty', 'Creaky'], who: ['soldier', 'coat', 'runner', 'band', 'wasp', 'beetle'], boss: 'bigemp', den: 5 },
  { name: 'The Ant Circus', icon: '🎪', say: 'Roll up, roll up!', theme: 'bazaar', first: ['Tumbly', 'Juggly', 'Silly', 'Zany', 'Popcorn'], who: ['tiny', 'hopper', 'band', 'jelly', 'runner', 'bee', 'coat'], boss: 'kingdad' },
  { name: 'The Road to 1,000', icon: '🏆', say: 'The very last land. You can do it!', theme: 'blanket', first: ['Super', 'Mega', 'Giant', 'Awesome', 'Epic'], who: ['soldier', 'runner', 'wasp', 'beetle', 'jelly', 'fire', 'drone'], boss: 'everybody' },
]);

// How many tower levels a land has, which is its first (counting from 0), and what comes where: { land, i } is its i-th towers
// level, { land, den } its den-th sneaking one.
const DEN_AFTER = [2, 6, 10, 13, 16, 20];
export const sizeOf = (land) => (LANDS[land].den == null ? LAND_SIZE : LAND_SIZE - 2);
export const firstOf = (land) => { let n = 0; for (let k = 0; k < land; k++) n += sizeOf(k); return n; };
export const SPOTS = Object.freeze(LANDS.flatMap((P, land) => Array.from({ length: sizeOf(land) }, (_, i) => [{ land, i, n: firstOf(land) + i }, ...(P.den != null && DEN_AFTER.includes(i) ? [{ land, den: DEN_AFTER.indexOf(i), n: P.den * 6 + DEN_AFTER.indexOf(i) }] : [])]).flat()));
export const EMPIRE_COUNT = LANDS.reduce((n, _, land) => n + sizeOf(land), 0);

// ---- What kind of level ----------------------------------------------------------------------------------------------

// roads: one path; two (another anthill, and the paths meet); fork (one anthill, two ways); apart (two baskets).
// names: what the level's called, after one of its land's words. say: the line in the list. tip: as it starts.
export const SLOTS = {
  start: { roads: 'one', names: ['Bend', 'Lane'], say: 'A nice easy one to start with' },
  walk: { roads: 'one', names: ['Path', 'Trail'], say: 'A long and winding path' },
  two: { roads: 'two', names: ['Meeting', 'Corner'], say: 'Two anthills! The paths meet up', tip: 'Two anthills! 🐜🐜 Build where the paths meet' },
  fork: { roads: 'fork', names: ['Fork', 'Split'], say: 'The path splits. Which way will they go?', tip: 'The path splits in two! Guard both ways' },
  apart: { roads: 'apart', names: ['Baskets', 'Pair'], say: 'Two baskets to look after', tip: 'TWO baskets! 🧺🧺 Guard them both' },
  rain: { roads: 'one', names: ['Shower', 'Splash'], say: 'Rain washes the ants back', tip: 'Rain! 🌧️ Every few seconds it washes them back a bit', rain: 9 },
  night: { roads: 'one', names: ['Night', 'Bedtime'], say: 'It gets dark. Pop up a lantern!', tip: 'It gets dark every other wave! 🌙 Lantern Lollies help towers see', night: true },
  few: { roads: 'one', names: ['Handful', 'Puzzle'], say: 'Only six towers. Pick good spots!', tip: 'You can only build SIX towers! Pick the best spots, and upgrade them', most: 6 },
  small: { roads: 'one', names: ['Teacup', 'Thimble'], say: 'No upgrades, so build lots', tip: 'No upgrades today! Build lots of towers', top: 1 },
  swarm: { roads: 'one', names: ['Swarm', 'Crowd'], say: 'So many! But they\'re only little', tip: 'So MANY of them! 😮 Fizzers splash a whole group', more: 1.7 },
  surprise: { roads: 'surprise', names: ['Surprise', 'Peekaboo'], say: 'A new anthill pops up!', tip: 'Something\'s rumbling under the grass... Save some sugar!' },
  rush: { roads: 'one', names: ['Dash', 'Rush'], say: 'Quick on the way in, slow on the way out', tip: 'They RUN to the candy! But they\'re slow going home', out: 1.5, home: 0.75 },
  side: { roads: 'one', names: ['Half', 'Hedge'], say: 'You can only build on one side', tip: 'You can only build on ONE side today', zone: true },
  rich: { roads: 'two', names: ['Treasure', 'Piggybank'], say: 'Lots of sugar, and lots of ants', tip: 'You\'ve got LOTS of sugar! 🤑 Spend it before they come', sugar: 90 },
  sky: { roads: 'one', names: ['Flight', 'Wings'], say: 'Everybody\'s got wings', tip: 'They\'ve ALL got wings! 🐝 Lollipops reach up high. Nets pull them down', wings: true },
  dig: { roads: 'one', names: ['Tunnel', 'Burrow'], say: 'Clever ants dig tunnels', tip: 'Clever ants! Pop lots in one spot, and they\'ll dig under it', dig: 1 },
  mix: { roads: 'fork', names: ['Muddle', 'Jumble'], say: 'A bit of everybody, both ways round', tip: 'Everybody at once, and two ways to go!' },
  big: { roads: 'two', names: ['Field', 'Kingdom'], say: 'A great BIG board', tip: 'A great big board, with two anthills!', large: true },
  raid: { roads: 'fork', names: ['Raid', 'Caper'], say: 'Now YOU\'RE the ants!', raid: true },
  horde: { roads: 'two', names: ['Horde', 'Stampede'], say: 'How long can you hold out?', tip: 'Build first! Then EVERYBODY comes, all at once', horde: true },
  gale: { roads: 'fork', names: ['Whirlwind', 'Hurry'], say: 'Everybody\'s in a hurry today', tip: 'Everybody\'s in a hurry! Caramel slows them down', speed: 1.25 },
  dad: { roads: 'one', names: ['Stroll', 'Joke'], say: 'The King Ant\'s Dad is out for a walk', tip: 'The King Ant\'s Dad is coming! 🧔 Nobody can stop him. But his jokes make ants stop and laugh', dad: true },
  emperor: { roads: 'one', names: ['Emperor', 'Trumpet'], say: 'Here comes the Emperor Ant!', tip: 'The Emperor Ant is coming! 👑 He\'s huge, and slow. Save up for some big towers', emperor: true },
  stampede: { roads: 'fork', names: ['Uproar', 'Hullabaloo'], say: 'The biggest crowd yet. Hold on!', tip: 'The BIG one\'s coming! How long can you hold out?', horde: true, large: true },
  boss: { roads: 'two', names: ['Finale', 'Showdown'], say: 'The last one here, and it\'s a GRAND one', boss: true, large: true },
};
const FIXED = { 0: 'start', 9: 'dad', 11: 'horde', 14: 'raid', 19: 'emperor', 23: 'stampede', 24: 'boss' };
const DEEP_FIXED = { 0: 'start', 9: 'dad', 11: 'horde', 14: 'raid', 18: 'emperor', 21: 'stampede', 22: 'boss' }; // (they've two fewer)
const REST = Object.keys(SLOTS).filter((k) => !Object.values(FIXED).includes(k));
const BOSS_SAY = {
  waspqueen: ['The Wasp Queen herself!', 'The WASP QUEEN is coming! 👑 When she buzzes, everybody with wings goes ZIP!'],
  kingdad: ['The King Ant AND his Dad!', 'The King Ant\'s brought his DAD! ☕🧔 Nobody can stop either of them. Stop all the others!'],
  king: ['The Giant Ant, and the Queen!', 'The GIANT Ant and the Queen are coming! 💪👑 Build the biggest towers you can'],
  bigemp: ['The Emperor Ant, and all his guards!', 'The EMPEROR\'s coming, with everybody he knows! 👑🎺 When he blows his trumpet, they all hurry'],
  everybody: ['The whole royal family, all at once!', 'The WHOLE royal family! 👑 The King, his Dad, the Queens, and the Emperor himself. You can do it!'],
};
const OUTROS = [
  'And off they go, home for tea.', 'The candy\'s safe! Somebody small says "Drat."', '"Same time tomorrow?" says a little voice.', 'Phew! Not a crumb out of place. Well, one or two.',
  'The last one waves a very tiny white flag.', '"We only wanted ONE," says an ant. They always say that.', 'Good job! The lollipops take a bow.', 'And everybody has a nice sit down.',
];
const GRAND_OUTRO = {
  waspqueen: 'The Wasp Queen bows, and buzzes off home. "Most impressive," she hums.', kingdad: '"That reminds me of a joke," says the King Ant\'s Dad. Everybody runs.', king: 'The Giant Ant sits down with a bump. "Is there any cake?"',
  bigemp: 'The Emperor takes off his crown to scratch his head. "Well played!"', everybody: 'What a day! 👑 The Emperor puts his very own crown on YOUR head. But what\'s that digging noise, down below?',
};
const LAST_OUTRO = 'ONE THOUSAND! 🏆👑 Every ant there ever was stands up and claps. The Emperor bows to YOU. You did it!';
const TITLES = [
  'The Wasp Queen', 'Two Kings Go Walking', 'Lunch with the Emperor', 'The Queen of Honey', 'The Giant in the Kitchen', 'Snowballs with Grandad', 'The Emperor Wakes Up', 'The Giant Puddle', 'Two Kings at the Seaside', 'The Emperor\'s Toybox',
  'The Giant Machine', 'The Pirate Wasp Queen', 'Two Kings Go Shopping', 'The Emperor\'s Story', 'The Queen of the Clouds', 'The Giant on the Stage', 'The Midnight Queen', 'The Emperor\'s Snowman', 'Two Kings on Parade', 'The Emperor\'s Crown',
  'The Giant and the Turnip', 'The Crystal Queen', 'Two Kings and One Ice Cream', 'The Clockwork Emperor', 'The Queen of Dreams', 'The Emperor\'s Best Hat', 'Two Kings on a Tightrope', 'Level One Thousand!',
];

// ---- Paths -------------------------------------------------------------------------------------------------------------

const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]], key = (c, r) => `${c},${r}`;
/** Paths are kept as letters, a pair for each corner: "abeb" is from (0, 1) to (4, 1). (empirepaths.js draws them.) */
const unpack = (text) => text.split(' ').map((q) => q.match(/../g).map((p) => [...p].map((x) => x.charCodeAt(0) - 97)));
/** Every tile along a path, from its corners. */
const tiles = (line) => line.flatMap(([c, r], i) => { if (!i) return [[c, r]]; const [x, y] = line[i - 1], n = Math.abs(c - x) + Math.abs(r - y); return Array.from({ length: n }, (_, k) => [x + Math.sign(c - x) * (k + 1), y + Math.sign(r - y) * (k + 1)]); });
/** Shuffle a list (always the same way, for the same rand). */
function mixUp(rand, list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- Who comes, and what you can build -----------------------------------------------------------------------------------

const WORTH = { tiny: 0.4, worker: 0.8, runner: 0.8, soldier: 2, leaf: 1.5, fire: 1.8, digger: 1.2, jelly: 1.6, sneaky: 1.1, hopper: 1.1, beetle: 2.6, bee: 0.8, wasp: 1, drone: 2, bomber: 1.6, coat: 2.2, band: 1.8, unfinished: 1 };
const WINGED = ['bee', 'wasp', 'drone', 'bomber'];
/** Some of these, some of those. */
function crowd(rand, who, worth) {
  const kinds = mixUp(rand, who).slice(0, rand() < 0.35 ? 1 : 2);
  return kinds.map((kind, i) => { const n = Math.max(kind === 'beetle' || kind === 'soldier' ? 2 : 3, Math.round(worth * (i ? 0.4 : 0.6 + (kinds.length < 2 ? 0.4 : 0)) / WORTH[kind])); return [kind, n, Math.round(Math.max(0.18, Math.min(1.2, 7 / n + 0.1)) * 100) / 100]; });
}
function waves(rand, who, count, land, kind) {
  const L = SLOTS[kind];
  const out = Array.from({ length: count }, (_, i) => crowd(rand, who.slice(0, Math.max(2, Math.ceil(who.length * (i + 2) / count))), (i ? 7 + i * 3.2 : 5) + land * 0.35));
  const last = out.at(-1);
  if (L.dad) { out[1].unshift(['kingdad', 1, 1]); if (land > 4) out[Math.min(3, count - 1)].unshift(['emperor', 1, 2]); }
  if (L.emperor) last.push(['bigemp', 1, 2]);
  if (L.boss) {
    const b = LANDS[land].boss;
    if (b === 'kingdad') { out[1].unshift(['kingdad', 1, 1]); out[2].unshift(['emperor', 1, 1]); last.push(['queen', 1, 2]); }
    if (b === 'waspqueen') { last.push(['waspqueen', 1, 2]); last.push(['wasp', 10, 0.4]); if (land > 10) out.at(-2).push(['judge', 1, 2]); }
    if (b === 'king') { out.at(-2).push(['queen', 1, 2]); last.push(['king', 1, 2]); }
    if (b === 'bigemp') { out.at(-2).push(['queen', 1, 2]); last.push(['bigemp', 1, 2], ['soldier', 6, 0.7]); }
    if (b === 'everybody') { out[1].unshift(['kingdad', 1, 1]); out[2].unshift(['emperor', 1, 1]); out.at(-3).push(['waspqueen', 1, 2]); out.at(-2).push(['queen', 1, 2], ['king', 1, 2]); last.push(['bigemp', 1, 2], ['wasp', 14, 0.35]); }
  }
  return out;
}
/** Lollipops always. Something for whoever's coming. And then whatever else fits in the tray. */
function tray(rand, who, dark, few) {
  const only = ['lollipop'], air = who.some((k) => WINGED.includes(k)), add = (k) => { if (!only.includes(k) && only.length < 6) only.push(k); };
  if (dark) add('lantern');
  if (air) add(rand() < 0.6 ? 'cannon' : 'net');
  if (who.includes('drone')) { add('lamp'); add('fizzer'); }
  if (who.includes('beetle')) add('cannon');
  if (who.includes('digger')) add('licorice');
  add(rand() < 0.6 ? 'fizzer' : 'spinner');
  const more = mixUp(rand, ['caramel', 'fizzer', 'spinner', 'fan', 'cannon', 'honey', 'licorice', 'guard', 'jawbreaker'].filter((k) => !few || !['honey', 'jawbreaker'].includes(k)));
  while (only.length < 5) add(more.shift());
  return only;
}

/** Some towers, for a raid: on the grass right by the paths, and spread out along them. */
function fort(rand, paths, cols, rows, n) {
  const on = new Set(paths.flat().map(String)), out = [], kinds = ['lollipop', 'fizzer', 'lollipop', 'caramel', 'spinner'];
  for (let i = 0; i < n * 12 && out.length < n; i++) {
    const path = paths[out.length % paths.length], [c, r] = path[Math.floor(path.length * ((Math.floor(out.length / paths.length) + 1) / (n / paths.length + 1.5) + (rand() - 0.5) * 0.15))] ?? path[5];
    const [dc, dr] = STEPS[Math.floor(rand() * 4)], x = c + dc, y = r + dr;
    if (x < 1 || y < 0 || x >= cols || y >= rows || on.has(key(x, y)) || out.some((t) => Math.abs(t[1] - x) + Math.abs(t[2] - y) < 2)) continue;
    out.push([kinds[out.length % kinds.length], x, y, 1 + Math.floor(rand() * 2)]);
  }
  return out;
}

// ---- And here they are ---------------------------------------------------------------------------------------------------

/** The kind of level each one in a land is. */
export function plan(land) {
  const rest = mixUp(rng(9000 + land), REST), fixed = LANDS[land].den == null ? FIXED : DEEP_FIXED;
  return Array.from({ length: sizeOf(land) }, (_, i) => fixed[i] ?? rest.shift());
}

function make(land, i, kind) {
  const P = LANDS[land], K = SLOTS[kind], n = firstOf(land) + i, [cols, rows] = K.large ? [20, 12] : [16, 10], rand = rng(7e5 + n * 101);
  const base = { extra: true, empire: true, land, slot: kind, theme: P.theme, bendy: true };
  if (K.large) base.size = [20, 12];
  const lines = unpack(PATHS[n]);
  if (K.roads === 'surprise') base.path = lines[0]; else if (lines.length > 1) base.paths = lines; else base.path = lines[0];
  const name = K.boss ? TITLES[land] : `${P.first[i % 5]} ${K.names[(land + i) % 2]}`;
  const tough = TOUGH[n] ?? 1, L = { name, ...base, tough, blurb: K.boss ? BOSS_SAY[P.boss][0] : K.say, outro: K.boss ? (land === LANDS.length - 1 ? LAST_OUTRO : GRAND_OUTRO[P.boss]) : OUTROS[(n * 5 + land) % OUTROS.length] };
  if (K.raid) {
    const bugs = [['worker', 'runner', 'soldier'], ['worker', 'leaf', 'beetle'], ['tiny', 'worker', 'soldier', 'leaf'], ['runner', 'jelly', 'beetle'], ['worker', 'digger', 'soldier']][land % 5];
    return { ...L, raid: true, insects: bugs, crumbs: 16, goal: 6, tunnels: land % 3 ? 0 : 1, speed: 1.5, sugar: 0, waves: [], par: PAR[land] ?? 90, towers: fort(rand, lines.map(tiles), cols, rows, 5 + Math.floor(land / 4)) };
  }
  const who = K.wings ? ['bee', 'wasp', ...P.who.filter((k) => WINGED.includes(k) && k !== 'bee' && k !== 'wasp')] : P.who, dark = P.night || K.night;
  if (dark) L.night = P.night && !K.night ? 'all' : true;
  if (K.rain || P.rain) L.rain = P.rain ? 8 : K.rain;
  for (const k of ['most', 'top', 'more', 'out', 'home', 'dig', 'speed']) if (K[k]) L[k] = K[k];
  if (K.zone) L.zone = tiles(lines[0]).filter(([c]) => c < 8).length * (0.7 + rand() * 0.6) > tiles(lines[0]).length / 2 ? 'left' : 'right'; // (whichever has more path in it, mostly)
  L.start = K.boss ? BOSS_SAY[P.boss][1] : i ? K.tip : `Welcome to ${P.name}! ${P.icon} ${P.say}`;
  if (!L.start) delete L.start;
  L.only = tray(rand, [...who, ...(K.boss && P.boss === 'waspqueen' ? ['wasp'] : [])], dark, K.most);
  L.sugar = (K.sugar ?? 45) + (lines.length > 1 && K.roads !== 'surprise' && !K.sugar ? 25 : 0) + (K.most ? 25 : 0) + (K.large ? 45 : 0) + land * 2;
  L.waves = waves(rand, who, K.horde ? 3 : K.boss ? 7 : i < 3 ? 4 : 5 + (n % 2), land, kind);
  if (K.roads === 'surprise') L.surprise = { wave: 3, early: true, path: lines[1] };
  if (K.horde) {
    const easy = who.filter((k) => WORTH[k] < 1.9), all = [...easy, ...who.filter((k) => !easy.includes(k))];
    L.waves.push([]); Object.assign(L, { endless: [45, 90], hold: 120, crowdOut: 90, tally: 'popped', foes: 'ants', outro: 'What a crowd! Everybody goes home for a lie down.' });
    L.pour = [...all.map((k, j) => [k, j * 9, Math.max(1, Math.round(4 / WORTH[k]))]), ['kingdad', 30, 1], ...(K.large ? [['waspqueen', 60, 1], ['bigemp', 85, 1]] : [])];
  }
  return L;
}

/** All of the tower ones. after: the page you have to beat first. (firstPage: the first one's page.) */
export function makeEmpire(firstPage) {
  const plans = LANDS.map((_, land) => plan(land));
  return Object.freeze(SPOTS.flatMap(({ land, i }, at) => (i == null ? [] : [{ ...make(land, i, plans[land][i]), number: FIRST_NUMBER + at, after: firstPage + at - 1, ...(!i && { always: true }) }])));
}
/** What the list needs to know about a sneaking one, by its place in SPOTS. */
export const denCard = (at, firstPage) => ({ empire: true, sneak: true, land: SPOTS[at].land, number: FIRST_NUMBER + at, after: firstPage + at - 1, blurb: DEN_SAY[SPOTS[at].den] });
const DEN_SAY = ['Down the hole! Sneak the candy back 🔦', 'A deep one! Two keys to find 🔦', 'It\'s dark down here. Bring your glow-bugs 🔦', 'Dress up as an ant 🔦', 'The deepest one yet 🔦', 'Shhh! Don\'t wake the Queen 🔦'];
