// Every mini game, for the game picker (games.html): its page, the
// disaster that brings it to the farm, a one-line "what you do", and where
// its own page keeps its best stars (localStorage: { best: [stars per
// level] }). In the order they were made; the three without levels last.
// test/gamelist.test.js checks the pages exist and the level counts.

export const GAME_LIST = Object.freeze([
  { name: 'Candy Cannons', file: 'cannon-lab.html', icon: '⛵', from: 'Candy Pirates', what: 'Aim the cannons at the pirate galleon.', save: 'sprinkle-cannon-lab', levels: 10 },
  { name: 'Gumdrop Invaders', file: 'invaders-lab.html', icon: '🛸', from: 'Gumdrop UFO', what: 'Zap the gumdrop fleet before it lands.', save: 'sprinkle-invaders-lab', levels: 15 },
  { name: 'Sugar Ants', file: 'ants-lab.html', icon: '🐜', from: 'Sugar Ants', what: 'Build towers to keep the ants off the candy.', save: 'sprinkle-ants-lab', levels: 50 },
  { name: 'Robot Rescue', file: 'robot-lab.html', icon: '🤖', from: 'Gingerbread Robot', what: 'Lay picture cards to program the robot.', save: 'sprinkle-robot-lab', levels: 10 },
  { name: 'Dino Dash', file: 'dino-lab.html', icon: '🦖', from: 'Dino Egg', what: 'Run and jump with the baby dino.', save: 'sprinkle-dino-lab', levels: 50 },
  { name: 'Gum Roll', file: 'gum-lab.html', icon: '🫧', from: 'Bubblegum Blob', what: 'Roll up candy into a giant gumball.', save: 'sprinkle-gum-lab', levels: 55 },
  { name: 'Choc Drop', file: 'choc-lab.html', icon: '🍫', from: 'Chocolate Flood', what: 'Put out planks to steer the chocolate.', save: 'sprinkle-choc-lab', levels: 15 },
  { name: 'Caterpillar Crawl', file: 'crawl-lab.html', icon: '🐛', from: 'Hungry Caterpillars', what: 'Steer a caterpillar to the leaves.', save: 'sprinkle-crawl-lab', levels: 15 },
  { name: 'Jawbreaker Bounce', file: 'bounce-lab.html', icon: '🍬', from: 'Jawbreaker Hail', what: 'Bounce the jawbreaker and break the blocks.', save: 'sprinkle-bounce-lab', levels: 15 },
  { name: 'Sugar Blocks', file: 'blocks-lab.html', icon: '🧱', from: 'Sugarquake', what: 'Fit falling blocks to mend the ground.', save: 'sprinkle-blocks-lab', levels: 10 },
  { name: 'Snail Crossing', file: 'cross-lab.html', icon: '🐌', from: 'Giant Hungry Snail', what: 'Hop the snail over the roads to the veggies.', save: 'sprinkle-cross-lab', levels: 15 },
  { name: 'Fizz Pop', file: 'soda-lab.html', icon: '🌋', from: 'Soda Volcano', what: 'Shoot bubbles to pop the matching colours.', save: 'sprinkle-soda-lab', levels: 15 },
  { name: 'Mouse Maze', file: 'maze-lab.html', icon: '🐭', from: 'Candy Mice', what: 'Eat the crumbs, dodge the sleepy kittens.', save: 'sprinkle-maze-lab', levels: 15 },
  { name: 'Cocoa Pipes', file: 'pipe-lab.html', icon: '❄️', from: 'Sprinkle Blizzard', what: 'Lay pipes to bring warm cocoa to the crops.', save: 'sprinkle-pipes-lab', levels: 15 },
  { name: 'Achoo Flight', file: 'dragon-lab.html', icon: '🐉', from: 'Sneezy Sugar Dragon', what: 'Fly the dragon home through the candy sky.', save: 'sprinkle-dragon-lab', levels: 15 },
  { name: 'Gumball Tower', file: 'tower-lab.html', icon: '🔴', from: 'Giant Gumball', what: 'Climb the ladders and jump the gumballs.', save: 'sprinkle-tower-lab', levels: 15 },
  { name: 'Piñata Bop', file: 'whack-lab.html', icon: '🪅', from: 'Runaway Piñata', what: 'Bop the piñatas as they pop up.', save: 'sprinkle-whack-lab', levels: 15 },
  { name: 'Storm Song', file: 'song-lab.html', icon: '⛈️', from: 'Lollipop Lightning Storm', what: 'Sing the clouds\' song back to them.', save: 'sprinkle-song-lab', levels: 15 },
  { name: 'Lullaby Hop', file: 'lull-lab.html', icon: '🐰', from: 'Giant Jelly Bunny', what: 'Pat the bouncing bunny to sleep.', save: 'sprinkle-lull-lab', levels: 15 },
  { name: 'Toasty Space', file: 'toast-lab.html', icon: '🚀', from: 'Marshmallow Meteors', what: 'Fly a rocket and toast floating marshmallows.', save: 'sprinkle-toast-lab', levels: 15 },
  { name: 'Snack Toss', file: 'snack-lab.html', icon: '🍭', from: 'Gummy Monster', what: 'Throw snacks into the hungry monster\'s mouth.', save: 'sprinkle-snack-lab', levels: 15 },
  { name: 'Gust Glider', file: 'glide-lab.html', icon: '🪁', from: 'Cotton Candy Tornado', what: 'Ride the gusts and catch the tossed-up crops.', save: 'sprinkle-glide-lab', levels: 15 },
  { name: 'Cloud Hop', file: 'cloud-lab.html', icon: '☁️', from: 'Sky Whale', what: 'Bounce up the clouds to pat the whale.', save: 'sprinkle-cloud-lab', levels: 15 },
  { name: 'Popcorn Pinball', file: 'pinball-lab.html', icon: '🍿', from: 'Popcorn Storm', what: 'Flip the popcorn ball into the corn pots.', save: 'sprinkle-pinball-lab', levels: 15 },
  { name: 'Fox Round-Up', file: 'fox-lab.html', icon: '🦊', from: 'Fox swarm', what: 'Spot the hiding foxes and catch them.' },
  { name: 'Lights On!', file: 'lights-on.html', icon: '🔦', from: 'A burglar', what: 'Find the burglars hiding in the dark.' },
  { name: 'The Big Table', file: 'strike-lab.html', icon: '🤝', from: 'Helper strike', what: 'Talk the helpers round, with silly offers.' },
]);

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
