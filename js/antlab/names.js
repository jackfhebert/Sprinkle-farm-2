// Sugar Ants: what each kind of ant is called on the screen (pure, no DOM).
// Every group is called out by name as it comes out, so the words always
// match the ants: a line about it the first time, just its name after that.
import { ANTS } from './round.js';

/** The next-wave line: "12 speedy". */
const WORD = {
  jamfox: 'pajama fox', pal: 'sleepy friend', moflin: 'moflin', sloth: 'rewind sloth', snorebee: 'snoring bee', echodino: 'echo dino',
  sketch: 'sketch ant', crane: 'crane-bee', hedge: 'chalk hedgehog', inksnail: 'paint snail', scrib: 'scribble', shape: 'loose shape', crayr: 'red crayon bee', crayy: 'yellow crayon bee', crayb: 'blue crayon bee', badger: 'BADGER',
  dot: 'tiny dot', bub: 'big bubble', bear: 'Water Bear', clump: 'bubble clump', mite: 'static mite', spore: 'foam spore', hiccup: 'HICCUP', tourant: 'tourist ant', tourbee: 'tourist bee',
  mouse: 'wind-up mouse', mechanic: 'mechanic', tank: 'tank-ant', marcher: 'ginger bot', tinbee: 'tin bee', gift: 'present', architect: 'architect', toyturret: 'toy turret', bigbot: 'CAPTAIN',
  barnacle: 'barnacle', kelpbee: 'kelp bee', gull: 'gull', bubblesub: 'bubble-sub', jellyfish: 'jellyfish', kelpdigger: 'kelp-digger', crab: 'crab', admiral: 'ADMIRAL',
  fox: 'fox', raccoon: 'raccoon', skunk: 'skunk', possum: 'opossum', owl: 'owl', crow: 'crow', bat: 'bat',
  worker: 'worker', runner: 'speedy', soldier: 'big', queen: 'QUEEN', fire: 'fire', flyer: 'flying', jelly: 'jelly', bean: 'jelly bean',
  tiny: 'tiny', leaf: 'leaf', digger: 'digger', sneaky: 'sneaky', hopper: 'hopper', beetle: 'beetle', king: 'GIANT', unfinished: 'unfinished', emperor: 'KING',
  scout: 'SCOUT', builder: 'builder', ladder: 'ladder', ram: 'RAM', catapult: 'CATAPULT',
  balloon: 'balloon', coat: 'trench-coat', band: 'marching band', snowball: 'SNOWBALL', bee: 'worker bee', judge: 'JUDGE HORNET', bomber: 'pollen-bomber', drone: 'wax-armor', tow: 'tether-tow', moth: 'receipt moth', syrup: 'fizzy syrup',
};
/** (any new kind falls back to its own name) */
export const antWord = (kind) => WORD[kind] ?? ANTS[kind]?.name.toLowerCase() ?? 'ant';

/** The first time one comes out on a level: what's special about it. */
const TIPS = {
  jamfox: 'Pajama Foxes! 🦊 They slip under the first pillow, and always want five more minutes',
  pal: 'Sleepy Friends! 😴 Holding hands in a conga line makes them harder to wake',
  moflin: 'Sleepwalking Moflins! 🐹 Humming sends friends back to sleep. Sunshine stops it',
  sloth: 'Rewind Sloths! 🦥 They walk backwards, from the basket, with your candy',
  snorebee: 'Snoring Bees! 🐝 TAP their Zzz bubbles before they reach a tower',
  echodino: 'Echo Dinos! 🦕 The tower on its back hardly wakes it. Use a different one',
  sketch: 'Sketch Ants! ✏️ Only outlines. Paint them, or they\'ll draw more legs and get faster',
  crane: 'Crane-Bees! 🕊️ Flat till the dotted line, then up they fly',
  hedge: 'Chalk Hedgehogs! 🦔 Their dust turns your towers white for a bit',
  inksnail: 'Watercolour Snails! 🐌 Towers slide about on their puddles',
  scrib: 'Scribble-Monsters! 🌀 They want red AND yellow AND blue',
  shape: 'Loose Shapes! 🔺 Neat and tidy, and easy to pop',
  crayr: 'Red Crayon Bees! 🔴 Only RED paint will do',
  crayy: 'Yellow Crayon Bees! 🟡 Only YELLOW paint will do',
  crayb: 'Blue Crayon Bees! 🔵 Only BLUE paint will do',
  badger: 'Eraser Badger! 🦡 He rubs out walls, and the paint on your towers',
  dot: 'Tiny Dots! 🟢 They want the TINY stall',
  bub: 'Big Bubbles! 🫧 They want the BIG stall',
  bear: 'Water Bear! 🐻 Any stall will do. Don\'t bump it, and it pays extra',
  parcel: 'Parcels! 📦 Send them to whichever stall is OPEN',
  gemr: 'Ruby Crystals! 🔴 Six sides. A ruby magnet pulls them',
  gemb: 'Blue Crystals! 🔵 Shaped like a drop. A blue magnet pulls them',
  gemg: 'Mint Crystals! 🟢 Shaped like a kite. A mint magnet pulls them',
  gemy: 'Lemon Crystals! ⭐ Shaped like a star',
  pearlp: 'Pink Pearls! 🩷 With a swirl. Gently now',
  pearlw: 'White Pearls! 🤍 With two stripes. Gently now',
  macrorb: 'Ruby-Blue Jelly! 🔺 Two colours stuck together. Split it with a prism',
  macrory: 'Ruby-Lemon Jelly! 🔺 Split it, then sort the halves',
  macroyb: 'Lemon-Blue Jelly! 🔺 Split it, then sort the halves',
  tourant: 'Tourist Ants! 🐜 All lost. Send them OUT',
  tourbee: 'Tourist Bees! 🐝 "Is this the way out?"',
  bag: 'Suitcases! 🧳 They\'re BIG, so they go to BIG',
  clump: 'Bubble Clumps! 😠 These ones ARE trouble. Pop them!',
  mite: 'Static Mites! 🧲 They cling to crystals, and magnets work backwards! Pop them off',
  spore: 'Foam Spores! 🧼 Splash them, and they swell into a wall. Leave them, or use a sponge',
  hiccup: 'Hiccup Bubble! 🫧 It gulps down everybody it meets. Pop it to let them out!',
  barnacle: 'Barnacle Ants! 🐚 Slow, with a thick shell. Splashes just wash off!',
  kelpbee: 'Kelp Bees! 🐝 They dive under the water, and most towers lose them',
  gull: 'Message Gulls! 🐦 They fly straight at the candy. Loud noises scare them off!',
  bubblesub: 'Bubble-Sub Ants! 🫧 Pop one, and two damp little ants fall out',
  jellyfish: 'Chilly Jellyfish! 🪼 They freeze the first tower they bump into',
  kelpdigger: 'Kelp-Digger Ants! 🤿 Under the water all the way, with a snorkel straw',
  crab: 'Crab Escorts! 🦀 Click clack, quick on their feet',
  mouse: 'Clockwork Mouse parade! 🗝️ Very fast, till the key runs down. Click!',
  mechanic: 'Mechanic Mouse! 🔧 It winds up everybody it runs past',
  tank: 'Cardboard Tank-Ants! 📦 Little taps bounce off. Wind folds them flat!',
  marcher: 'Gingerbread Bots! 🍪 Step, step, stop. They spill sprinkles on corners',
  tinbee: 'Tin-Soldier Bees! 🐝 The bee guards one side of its cart, then the other',
  gift: 'Presents! 🎁 What\'s in them? Bonk one, and BOING!',
  architect: 'Gingerbread Architects! 📐 They build toy turrets on the path',
  toyturret: 'Toy Turret! It shoots corks',
  bigbot: 'Captain Gingersnap! 🍪 Four mice are hiding inside him!',
  admiral: 'Admiral Barnacle-Beard! ⚓ Crack his shell, and four crabs jump out!',
  fox: 'Cheeky Foxes! 🦊 They dash, and hop from path to path. Freeze them in a spotlight!',
  raccoon: 'Masked Raccoons! 🦝 They pocket sugar you haven\'t spent. Pop them to get it back!',
  skunk: 'Skunk Sprayers! 🦨 Towers stop in their stink. Fan-Vents blow it back!',
  possum: 'Drama Opossums! 🎭 One bonk and they play dead. Then... TA-DA!',
  owl: 'Fog-Owl Lookouts! 🦉 When they hoot, all the bats hurry. Hoo-HOO!',
  crow: 'Snitch Crows! 🐦 Caw! Everybody else goes faster until you pop them!',
  bat: 'Fog-Bats! 🦇 Tiny, quick, and lots of them!',
  runner: 'Speedy ants! Red headbands and quick feet.',
  soldier: 'Big ants! Slow, but hard to pop.',
  queen: 'The Queen Ant! 👑 She can carry three candies!',
  fire: 'Fire ants! 🔥 They chew towers next to the path. Pop them fast!',
  flyer: 'Flying ants! 🪽 They fly straight over the grass. Caramel can\'t catch them!',
  jelly: 'Jelly ants! Pop one and it splits into two jelly beans.',
  tiny: 'Tiny ants! So many, so fast. Fizzers splash lots at once!',
  leaf: 'Leaf ants! 🍃 Their leaf takes the first few hits.',
  digger: 'Digger ants pop under the ground now and then. Catch them when they pop up!',
  sneaky: 'Sneaky ants! 🥷 Towers only see them up close.',
  hopper: 'Hopper ants jump right over caramel!',
  beetle: 'Candy beetles! Lollipops bounce off their shells. Try fizzers!',
  king: 'The Giant Ant! 💪 Pop it before it gets the candy!',
  scout: 'Scout ant! 🔭 It found a better way. Pop it, and nobody else will know!',
  builder: 'Builder ants! 👷 They\'re laying a bridge of crackers. Pop them first!',
  ladder: 'Ladder ants! 🪜 They climb right over wafer walls.',
  ram: 'Candy cane ram! It smashes straight through wafer walls!',
  catapult: 'Gumball catapult! It knocks towers down a level from far away!',
  balloon: 'Balloon ants! 🎈 They float over your towers until the balloon pops!',
  coat: 'Trench-coat ants... Wait a minute. Is that THREE ants in there?!',
  band: 'Marching band ants! 🥁 Everybody near them goes faster!',
  snowball: 'Snowball ants! ⛄ They roll up other ants and get bigger and bigger!',
  bee: 'Worker bees! 🐝 Up in the air, only lollipops can reach them. On foot, anything can!',
  judge: 'Judge Hornet! 🔨 He stamps the grass so you can\'t build there. Pop him and the stamps rub off!',
  tow: 'Tether-Tow Bees! 📦 Two bees, one chest of THREE candies. Snip the strings, or pop one to slow the other!',
  moth: 'Receipt Moths! 🧾 Hard to see in the dark. If one gets to the candy, all the bees speed up!',
  syrup: 'Fizzy Syrup Blobs! 🫧 Glub! They bubble up through the floor. But the Queen Bee will help you now!',
  bomber: 'Pollen-Bomber Bees! 🤧 Their dust makes towers sneeze and slow down. Mint Fans blow it away!',
  drone: 'Wax-Armor Drones! Melt the wax with a Sun-Lamp, or crack it with fizz!',
  snail: 'Snails! 🐌 A hit sends them into their shell. Ants zoom along their slime!',
  unfinished: 'Unfinished ants! ✏️ They stop to draw themselves in.',
  emperor: 'The King Ant! ☕ He can\'t be stopped, but he only wants coffee. Stop the others!',
};
const PLURAL = { bag: 'Suitcases!',  mouse: 'Clockwork Mouse parade!', mechanic: 'Mechanic Mouse!', gift: 'Presents! 🎁', jellyfish: 'Chilly Jellyfish!', fox: 'Cheeky Foxes!' };
const ONE = { bigbot: 'Captain Gingersnap! 🍪', queen: 'The Queen Ant! 👑', scout: 'Scout ant! 🔭 Pop it!', king: 'The Giant Ant! 💪', judge: 'Judge Hornet! 🔨', emperor: 'The King Ant! ☕' };

/** What to say when a new kind starts coming out: { text, ms }. first: the first time on this level. */
export function callOut(s, kind, first) {
  if (first && kind === 'hopper' && s.open) return { text: s.heights ? 'Hopper ants! They jump straight up the cake!' : 'Hopper ants! They jump right over your walls!', ms: 3600 };
  if (first && kind === 'fire' && s.open) return { text: 'Fire ants! 🔥 They chew towers next to them. Pop them fast!', ms: 3600 };
  if (first && kind === 'flyer' && s.open) return { text: 'Flying ants! 🪽 They fly over everything. Caramel can\'t catch them!', ms: 3600 };
  if (s.level.cold && s.wave >= s.level.cold.from && (s.level.cold.kinds ?? [kind]).includes(kind) && ANTS[kind].sea) return { text: first ? `Shivery ${ANTS[kind].name}s! 🥶 They're only cold. Warm them up with cocoa!` : `Shivery ${ANTS[kind].name}s!`, ms: first ? 3600 : 2000 };
  if (first && TIPS[kind]) return { text: TIPS[kind], ms: 3600 };
  return { text: ONE[kind] ?? PLURAL[kind] ?? `${ANTS[kind].name}s!`, ms: 2000 };
}
