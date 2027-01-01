// Every mini game, for the game picker (games.html): its page, the
// disaster that brings it to the farm, a one-line "what you do", and where
// its own page keeps its best stars (localStorage: { best: [stars per
// level] }), its genre, and the classic it's a candy take on (like: null
// when it isn't one), for the pages' search text. In the order they were
// made; the three without levels last.
// test/gamelist.test.js checks the pages exist and the level counts.

export const GAME_LIST = Object.freeze([
  { name: 'Candy Cannons', file: 'cannon-lab.html', icon: '⛵', from: 'Candy Pirates', what: 'Aim the cannons at the pirate galleon.', save: 'sprinkle-cannon-lab', levels: 50, genre: 'artillery game', like: 'Scorched Earth' },
  { name: 'Gumdrop Invaders', file: 'invaders-lab.html', icon: '🛸', from: 'Gumdrop UFO', what: 'Zap the gumdrop fleet before it lands.', save: 'sprinkle-invaders-lab', levels: 30, genre: 'shoot-em-up', like: 'Space Invaders' },
  { name: 'Sugar Ants', file: 'ants-lab.html', icon: '🐜', from: 'Sugar Ants', what: 'Build towers to keep the ants off the candy.', save: 'sprinkle-ants-lab', levels: 1044, genre: 'tower defense game', like: 'Bloons Tower Defense' },
  { name: 'Robot Rescue', file: 'robot-lab.html', icon: '🤖', from: 'Gingerbread Robot', what: 'Lay picture cards to program the robot.', save: 'sprinkle-robot-lab', levels: 10, genre: 'coding puzzle', like: 'Lightbot' },
  { name: 'Dino Dash', file: 'dino-lab.html', icon: '🦖', from: 'Dino Egg', what: 'Run and jump with the baby dino.', save: 'sprinkle-dino-lab', levels: 80, genre: 'endless runner', like: 'the Chrome dinosaur game' },
  { name: 'Gum Roll', file: 'gum-lab.html', icon: '🫧', from: 'Bubblegum Blob', what: 'Roll up candy into a giant gumball.', save: 'sprinkle-gum-lab', levels: 70, genre: 'rolling game', like: 'Katamari Damacy' },
  { name: 'Choc Drop', file: 'choc-lab.html', icon: '🍫', from: 'Chocolate Flood', what: 'Put out planks to steer the chocolate.', save: 'sprinkle-choc-lab', levels: 60, genre: 'physics puzzle', like: 'Where\'s My Water?' },
  { name: 'Caterpillar Crawl', file: 'crawl-lab.html', icon: '🐛', from: 'Hungry Caterpillars', what: 'Steer a caterpillar to the leaves.', save: 'sprinkle-crawl-lab', levels: 15, genre: 'snake game', like: 'Snake' },
  { name: 'Jawbreaker Bounce', file: 'bounce-lab.html', icon: '🍬', from: 'Jawbreaker Hail', what: 'Bounce the jawbreaker and break the blocks.', save: 'sprinkle-bounce-lab', levels: 175, genre: 'brick breaker', like: 'Breakout' },
  { name: 'Sugar Blocks', file: 'blocks-lab.html', icon: '🧱', from: 'Sugarquake', what: 'Fit falling blocks to mend the ground.', save: 'sprinkle-blocks-lab', levels: 10, genre: 'falling-block puzzle', like: 'Tetris' },
  { name: 'Snail Crossing', file: 'cross-lab.html', icon: '🐌', from: 'Giant Hungry Snail', what: 'Hop the snail over the roads to the veggies.', save: 'sprinkle-cross-lab', levels: 15, genre: 'road-crossing game', like: 'Frogger' },
  { name: 'Fizz Pop', file: 'soda-lab.html', icon: '🌋', from: 'Soda Volcano', what: 'Shoot bubbles to pop the matching colours.', save: 'sprinkle-soda-lab', levels: 15, genre: 'bubble shooter', like: 'Puzzle Bobble' },
  { name: 'Mouse Maze', file: 'maze-lab.html', icon: '🐭', from: 'Candy Mice', what: 'Eat the crumbs, dodge the sleepy kittens.', save: 'sprinkle-maze-lab', levels: 30, genre: 'maze chase', like: 'Pac-Man' },
  { name: 'Cocoa Pipes', file: 'pipe-lab.html', icon: '❄️', from: 'Sprinkle Blizzard', what: 'Lay pipes to bring warm cocoa to the crops.', save: 'sprinkle-pipes-lab', levels: 15, genre: 'pipe puzzle', like: 'Pipe Mania' },
  { name: 'Achoo Flight', file: 'dragon-lab.html', icon: '🐉', from: 'Sneezy Sugar Dragon', what: 'Fly the dragon home through the candy sky.', save: 'sprinkle-dragon-lab', levels: 15, genre: 'flappy flying game', like: 'Flappy Bird' },
  { name: 'Gumball Tower', file: 'tower-lab.html', icon: '🔴', from: 'Giant Gumball', what: 'Climb the ladders and jump the gumballs.', save: 'sprinkle-tower-lab', levels: 30, genre: 'ladder-climbing platformer', like: 'Donkey Kong' },
  { name: 'Piñata Bop', file: 'whack-lab.html', icon: '🪅', from: 'Runaway Piñata', what: 'Bop the piñatas as they pop up.', save: 'sprinkle-whack-lab', levels: 30, genre: 'whack-a-mole game', like: 'Whac-A-Mole' },
  { name: 'Storm Song', file: 'song-lab.html', icon: '⛈️', from: 'Lollipop Lightning Storm', what: 'Sing the clouds\' song back to them.', save: 'sprinkle-song-lab', levels: 15, genre: 'memory game', like: 'Simon' },
  { name: 'Lolly Match', file: 'match-lab.html', icon: '🍭', from: 'Lollipop Lightning Storm', what: 'Swap the storm\'s lollies into rows of three.', save: 'sprinkle-match-lab', levels: 20, genre: 'match-three puzzle', like: 'Bejeweled' },
  { name: 'Lullaby Hop', file: 'lull-lab.html', icon: '🐰', from: 'Giant Jelly Bunny', what: 'Pat the bouncing bunny to sleep.', save: 'sprinkle-lull-lab', levels: 30, genre: 'timing game', like: null },
  { name: 'Toasty Space', file: 'toast-lab.html', icon: '🚀', from: 'Marshmallow Meteors', what: 'Fly a rocket and toast floating marshmallows.', save: 'sprinkle-toast-lab', levels: 15, genre: 'space flying game', like: 'Asteroids' },
  { name: 'Snack Toss', file: 'snack-lab.html', icon: '🍭', from: 'Gummy Monster', what: 'Throw snacks into the hungry monster\'s mouth.', save: 'sprinkle-snack-lab', levels: 15, genre: 'slingshot game', like: 'Angry Birds' },
  { name: 'Gust Glider', file: 'glide-lab.html', icon: '🪁', from: 'Cotton Candy Tornado', what: 'Ride the gusts and catch the tossed-up crops.', save: 'sprinkle-glide-lab', levels: 15, genre: 'flying game', like: 'the Helicopter Game' },
  { name: 'Cloud Hop', file: 'cloud-lab.html', icon: '☁️', from: 'Sky Whale', what: 'Bounce up the clouds to pat the whale.', save: 'sprinkle-cloud-lab', levels: 30, genre: 'jumping game', like: 'Doodle Jump' },
  { name: 'Popcorn Pinball', file: 'pinball-lab.html', icon: '🍿', from: 'Popcorn Storm', what: 'Flip the popcorn ball into the corn pots.', save: 'sprinkle-pinball-lab', levels: 15, genre: 'pinball game', like: 'Space Cadet Pinball' },
  { name: 'Balloon Pop', file: 'balloon-lab.html', icon: '🎈', from: 'Runaway Balloons', what: 'Pop the runaway balloons with a licorice lace.', save: 'sprinkle-balloon-lab', levels: 15, genre: 'balloon-popping arcade game', like: 'Pang' },
  { name: 'Star Lander', file: 'lander-lab.html', icon: '🚀', from: 'Shooting Star Shower', what: 'Fly a gumdrop rocket and land gently on the fallen stars.', save: 'sprinkle-lander-lab', levels: 15, genre: 'lander game', like: 'Lunar Lander' },
  { name: 'Jelly Jar', file: 'jar-lab.html', icon: '🍇', from: 'Grape Jelly Ooze', what: 'Drop two-flavour jelly beans and line up four to clear the jelly.', save: 'sprinkle-jar-lab', levels: 15, genre: 'falling-capsule puzzle game', like: 'Dr. Mario' },
  { name: 'Donut Defense', file: 'donut-lab.html', icon: '🍩', from: 'Donut Drop', what: 'Tap the sky to pop the giant donuts before they land.', save: 'sprinkle-donut-lab', levels: 15, genre: 'missile-defence game', like: 'Missile Command' },
  { name: 'Cupcake Rally', file: 'rally-lab.html', icon: '🧁', from: 'Cupcake Rain', what: 'Bat a cupcake back and forth with a friendly gummy bear.', save: 'sprinkle-rally-lab', levels: 15, genre: 'bat-and-ball game', like: 'Pong' },
  { name: 'Monster Lemonade', file: 'lemon-lab.html', icon: '🍋', from: 'Lemonade Leak', what: 'Mix lemonade the same colour as each thirsty monster.', save: 'sprinkle-lemon-lab', levels: 15, genre: 'colour-mixing game', like: null },
  { name: 'Syrup Shove', file: 'shove-lab.html', icon: '🥞', from: 'Syrup Spill', what: 'Push candy crates into the syrup puddles to plug them.', save: 'sprinkle-shove-lab', levels: 15, genre: 'crate-pushing puzzle', like: 'Sokoban' },
  { name: 'Cream Surf', file: 'surf-lab.html', icon: '🏄', from: 'Whipped Cream Wave', what: 'Surf the whipped cream wave and fly off the hills for cherries.', save: 'sprinkle-surf-lab', levels: 15, genre: 'wave-surfing game', like: 'Tiny Wings' },
  { name: 'Lighthouse Steer', file: 'fog-lab.html', icon: '⛵', from: 'Cotton Candy Fog', what: 'Steer a little boat through the cotton candy fog to the dock.', save: 'sprinkle-fog-lab', levels: 15, genre: 'foggy boat-steering game', like: null },
  { name: 'Hive Herd', file: 'hive-lab.html', icon: '🐝', from: 'Gummy Bees', what: 'Lead the buzzing gummy bees home to their hive with a flower.', save: 'sprinkle-hive-lab', levels: 30, genre: 'bee-herding game', like: null },
  { name: 'Fair Race', file: 'race-lab.html', icon: '🏎️', from: 'The Farm Fair', what: 'Race candy karts round the fairground, with prize boxes, boosts and gumballs.', save: 'sprinkle-race-lab', levels: 30, genre: 'kart racing game', like: null },
  { name: 'Fox Round-Up', file: 'fox-lab.html', icon: '🦊', from: 'Fox swarm', what: 'Spot the hiding foxes and catch them.', genre: 'hide-and-seek game', like: null },
  { name: 'Lights On!', file: 'lights-on.html', icon: '🔦', from: 'A burglar', what: 'Find the burglars hiding in the dark.', genre: '3D hide-and-seek game', like: null },
  { name: 'The Big Table', file: 'strike-lab.html', icon: '🤝', from: 'Helper strike', what: 'Talk the helpers round, with silly offers.', genre: 'silly haggling game', like: null },
]);

/** The page title search engines show: name, genre, and the classic it's like. */
export const seoTitle = (g) => `${g.name}: a free ${g.genre} for kids${g.like ? `, like ${g.like}` : ''} | Sprinkle Farm`;
/** The page's search description: what you do, the classic, and that it's free and kid-safe. */
export const seoDescription = (g) => `${g.what} ${g.like ? `A free, kid-safe candy take on ${g.like}` : `A free, kid-safe ${g.genre}`} from Sprinkle Farm. Plays in the browser on computers, tablets and phones: no ads, no sign-up, no chat.`;

const escHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/**
 * A game's card for games.html, as plain HTML: written into the page itself
 * so search engines read it without running the script (which then adds the
 * stars). test/gamelist.test.js keeps the page in step with this list.
 */
export const cardHtml = (g) => `<li><a href="${g.file}"><span class="icon" aria-hidden="true">${g.icon}</span><b class="name">${escHtml(g.name)}</b><span class="what">${escHtml(g.what)}</span>${g.like ? `<span class="like">Like ${escHtml(g.like)}</span>` : ''}<span class="from">On the farm: ${escHtml(g.from)}</span></a></li>`;

/** Best stars on each level (0 to 3), from a game's saved progress (JSON text, or null). */
export function starsByLevel(text, levels) {
  let best = [];
  try { best = JSON.parse(text || '{}')?.best; } catch { best = []; }
  if (!Array.isArray(best)) best = [];
  return Array.from({ length: Math.max(0, levels | 0) }, (_, i) => Math.max(0, Math.min(3, Math.floor(Number(best[i])) || 0)));
}

/** A link straight into one level of a game (every level open, so nobody has to start over). */
export const levelHref = (g, i) => `${g.file}?level=${Math.max(0, i | 0)}&play&all`;

/** Stars won so far in a game, from its saved progress (JSON text, or null). */
export function starsFrom(text, levels) {
  try {
    const best = JSON.parse(text || '{}')?.best;
    if (!Array.isArray(best)) return 0;
    return best.slice(0, levels).reduce((a, n) => a + Math.max(0, Math.min(3, Math.floor(Number(n)) || 0)), 0);
  } catch {
    return 0;
  }
}

/** What a link to a game's level picker is called: games.html#ants. */
export const linkName = (g) => g.file.replace(/(-lab)?\.html$/, '');
/** The game whose level picker a link (location.hash) is for, if there is one. */
export const linkedGame = (hash) => GAME_LIST.find((g) => g.levels && `#${linkName(g)}` === String(hash).toLowerCase());
