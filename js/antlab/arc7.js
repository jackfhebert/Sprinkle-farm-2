// Sugar Ants, Arc 7: The Backwards Harvest (docs/sugar-ants-story-plan.md).
// The levels only: plain data, on the end of LEVELS in round.js, after The Unfinished Margins.
// The rules for sleepwalkers, roosters and sunbeams are in dream.js.
//
//   sun: { at, dir }: where the first ray of dawn comes in, and which way it's going. Mirrors turn it.
//   hedges: [col, row, turn]: hedges with a mirror in already. Tap one to turn it.
//   mama: { path, every, first }: Mama Dino's lane, and how often she comes stomping down it.
//   bell: { at, need }: the big dawn bell. So many friends woken up, and you can ring it.
//   echoes: every tower you build sends an Echo Dino, two waves later.
//   unsteal: the basket's empty, and the sloths have got all your candy. flip: every other wave runs backwards.
//   eclipse: { on, off }: how long the sun's out, and how long the moon's in the way.
//   plan: what the test robot builds, in order.

const w = (...groups) => groups;
const NIGHT = { dream: true, theme: 'dream', foe: 'sleepwalker', foes: 'sleepwalkers' };

export const ARC7 = Object.freeze([
  {
    name: 'The Lavender Moon', ...NIGHT, look: 'moon', only: ['rooster', 'pillow'], sugar: 40, tough: 2.4,
    start: 'Shhh! They\'re all ASLEEP! 😴 Don\'t pop anybody. WAKE them up with an ALARM-CLOCK ROOSTER',
    outro: 'The foxes blink, look at their pajamas, and laugh till they fall over. "Were we DANCING?" 🦊',
    path: [[0, 2], [4, 2], [4, 7], [9, 7], [9, 2], [15, 2]], plan: ['rooster', 'pillow'],
    waves: [
      w(['jamfox', 4, 2]),
      w(['jamfox', 7, 1.4]),
      w(['pal', 5, 1.2], ['jamfox', 6, 1.1]),
      w(['jamfox', 10, 0.9], ['pal', 6, 0.9]),
      w(['pal', 8, 0.6], ['jamfox', 14, 0.7]),
    ],
  },
  {
    name: 'Don\'t Let Them Un-Pick It', ...NIGHT, look: 'orchard', only: ['rooster', 'pillow'], sugar: 48, tough: 3.2,
    start: 'REWIND SLOTHS! 🦥 They start at the BASKET with a candy, and walk BACKWARDS. Build by the basket!',
    outro: 'The last sloth puts its candy back, very... very... slowly. "Sorry," it says. It takes a minute. 🍬',
    path: [[0, 8], [3, 8], [3, 3], [7, 3], [7, 7], [12, 7], [12, 2], [15, 2]], plan: ['rooster', 'pillow'],
    waves: [
      w(['sloth', 3, 3]),
      w(['sloth', 4, 2.2], ['jamfox', 5, 1.3]),
      w(['pal', 8, 1], ['sloth', 4, 2]),
      w(['sloth', 7, 1.6], ['jamfox', 7, 1]),
      w(['pal', 10, 0.7], ['sloth', 9, 1.2], ['jamfox', 5, 0.9]),
    ],
  },
  {
    name: 'Fluffy Trouble', ...NIGHT, look: 'fluff', only: ['rooster', 'pillow', 'sunmirror'], sugar: 58, tough: 3.6,
    start: 'Oh no, MOFLINS! 🐹 Their humming sends everybody back to sleep. But they can\'t hum in SUNSHINE: bounce it with a MIRROR',
    outro: 'A silver moflin shuffles up, sneezes, and falls asleep again. That one\'s just tired. 💤',
    path: [[0, 1], [6, 1], [6, 5], [2, 5], [2, 8], [11, 8], [11, 3], [15, 3]], sun: { at: [8, 0], dir: [0, 1] }, plan: ['rooster', 'sunmirror', 'pillow', 'rooster'],
    waves: [
      w(['moflin', 1, 1], ['jamfox', 5, 1.3]),
      w(['pal', 5, 0.9], ['moflin', 2, 2.4], ['pal', 5, 0.9]),
      w(['jamfox', 5, 1], ['moflin', 3, 2], ['jamfox', 5, 1]),
      w(['moflin', 2, 1.6], ['pal', 12, 0.6], ['moflin', 2, 1.6]),
      w(['jamfox', 7, 0.8], ['moflin', 5, 1.4], ['pal', 10, 0.6]),
    ],
  },
  {
    name: 'Snore Clouds', ...NIGHT, look: 'clouds', only: ['rooster', 'pillow', 'toast'], sugar: 60, tough: 3.6,
    start: 'SNORING BEES blow big Zzz bubbles at your towers! 🫧 TAP a bubble to pop it. The smell of TOAST keeps everybody awake',
    outro: 'Breakfast for forty! The bees bring the honey. Nobody can find the butter. 🍞',
    path: [[0, 5], [3, 5], [3, 1], [7, 1], [7, 8], [12, 8], [12, 4], [15, 4]], plan: ['rooster', 'toast', 'pillow', 'rooster'],
    waves: [
      w(['snorebee', 2, 3], ['pal', 5, 1.1]),
      w(['jamfox', 6, 1], ['snorebee', 3, 2.2]),
      w(['snorebee', 4, 1.7], ['pal', 9, 0.7]),
      w(['moflin', 2, 2], ['jamfox', 7, 0.8], ['snorebee', 4, 1.5]),
      w(['snorebee', 7, 1.2], ['pal', 10, 0.55], ['jamfox', 7, 0.7]),
    ],
  },
  {
    name: 'Echoes of Thirty Seconds Ago', ...NIGHT, look: 'echo', only: ['rooster', 'pillow', 'toast', 'sunmirror'], sugar: 64, tough: 3.6, echoes: true,
    start: 'Every tower you build sends an ECHO DINO, two waves later! 🦕 It hardly notices the tower on its back. So MIX them up',
    outro: '"Bye!" you shout. "Bye!" say the dinos, thirty seconds later. 👋',
    path: [[0, 8], [6, 8], [6, 4], [2, 4], [2, 1], [10, 1], [10, 6], [15, 6]], sun: { at: [15, 3], dir: [-1, 0] }, plan: ['rooster', 'pillow', 'sunmirror', 'toast', 'rooster', 'pillow'],
    waves: [
      w(['jamfox', 5, 1.3]),
      w(['pal', 9, 0.9]),
      w(['jamfox', 7, 1]),
      w(['sloth', 4, 1.8], ['pal', 7, 0.8]),
      w(['moflin', 3, 1.8], ['jamfox', 8, 0.8]),
      w(['pal', 14, 0.5], ['sloth', 5, 1.4]),
    ],
  },
  {
    name: 'Mama\'s Shortcut', ...NIGHT, look: 'mama', only: ['pillow', 'rooster', 'toast'], sugar: 48, tough: 3.9,
    start: 'STOMP, STOMP! 🦖 Mama Dino comes down her own lane, and her stomps wake EVERYBODY nearby. Hold them there with PILLOWS',
    outro: 'Mama finds her baby, asleep in your hat. She licks you both. It\'s very wet. 🥰',
    path: [[0, 7], [5, 7], [5, 2], [10, 2], [10, 7], [15, 7]], mama: { path: [[0, 4], [15, 4]], every: 14, first: 9 }, plan: ['pillow', 'pillow', 'rooster', 'pillow'],
    waves: [
      w(['pal', 7, 1.4]),
      w(['jamfox', 8, 1.1]),
      w(['moflin', 2, 2], ['pal', 10, 0.8]),
      w(['sloth', 5, 1.8], ['jamfox', 9, 0.8]),
      w(['snorebee', 4, 1.6], ['pal', 14, 0.5], ['moflin', 3, 1.6]),
    ],
  },
  {
    name: 'Mirror Dawn', ...NIGHT, look: 'dawn', only: ['sunmirror', 'rooster'], sugar: 40, tough: 3.4,
    start: 'One tiny ray of DAWN, and four hedges with mirrors in! 🌅 TAP a hedge to turn it, and light up the whole path',
    outro: 'The light goes all the way round the valley and tickles the moon. The moon giggles! 🌙',
    path: [[0, 2], [5, 2], [5, 7], [10, 7], [10, 2], [15, 2]], sun: { at: [0, 5], dir: [1, 0] }, hedges: [[3, 5, 0], [3, 7, 0], [12, 7, 1], [12, 4, 0]], plan: ['sunmirror', 'rooster', 'sunmirror'],
    waves: [
      w(['pal', 6, 1.5]),
      w(['moflin', 3, 2], ['pal', 6, 1]),
      w(['jamfox', 10, 0.9]),
      w(['sloth', 4, 1.8], ['moflin', 4, 1.4], ['pal', 7, 0.7]),
      w(['pal', 16, 0.5], ['moflin', 4, 1.2], ['jamfox', 8, 0.8]),
    ],
  },
  {
    name: 'Backwards Basket', ...NIGHT, look: 'backwards', only: ['rooster', 'pillow', 'toast', 'pedestal'], sugar: 66, tough: 3.8, unsteal: true,
    start: 'Everything\'s BACKWARDS! 🙃 Your basket is EMPTY, and the sloths have got all TEN candies. Wake them, and get it all back!',
    outro: 'Ten candies in the basket, right where they started. Or ended. It\'s hard to tell tonight. 🍭',
    path: [[0, 1], [3, 1], [3, 6], [7, 6], [7, 2], [11, 2], [11, 8], [15, 8]], plan: ['rooster', 'pillow', 'pedestal', 'rooster', 'toast'],
    waves: [
      w(['sloth', 2, 3.5]),
      w(['sloth', 3, 2.4], ['pal', 5, 1]),
      w(['sloth', 3, 2], ['jamfox', 7, 1]),
      w(['snorebee', 3, 2], ['sloth', 4, 1.8]),
      w(['sloth', 8, 1.3], ['moflin', 3, 1.8], ['pal', 8, 0.6]),
    ],
  },
  {
    name: 'The Double-Switch Night', ...NIGHT, look: 'switch', only: ['rooster', 'pillow', 'toast', 'pedestal', 'sunmirror'], sugar: 72, tough: 4, flip: true,
    start: 'Tonight runs both ways! ⏪ Every OTHER wave starts at the basket and goes BACKWARDS. Guard both ends',
    outro: '"!thgin dooG" says somebody. ⏩',
    path: [[0, 4], [2, 4], [2, 1], [8, 1], [8, 8], [13, 8], [13, 5], [15, 5]], sun: { at: [5, 9], dir: [0, -1] }, plan: ['rooster', 'pillow', 'rooster', 'pedestal', 'sunmirror', 'toast'],
    waves: [
      w(['pal', 7, 1.1]),
      w(['jamfox', 7, 1.2]),
      w(['snorebee', 3, 2], ['pal', 10, 0.7]),
      w(['moflin', 3, 1.8], ['jamfox', 7, 0.9]),
      w(['pal', 12, 0.55], ['jamfox', 8, 0.8], ['snorebee', 3, 1.6]),
      w(['pal', 14, 0.5], ['moflin', 4, 1.4], ['jamfox', 7, 0.8]),
    ],
  },
  {
    name: 'Down to the Crater Rim', ...NIGHT, look: 'rim', only: ['rooster', 'pillow', 'toast', 'pedestal', 'sunmirror'], sugar: 80, tough: 5.6, bell: { at: [8, 5], need: 12 },
    start: 'EVERYBODY you ever met is here, in pajamas! 🥱 Wake twelve friends, and you can TAP the big DAWN BELL',
    outro: 'Bees, pirates, robots and doodles all wave, and go off to find breakfast. But the crater is still singing... 🎶',
    path: [[0, 1], [14, 1], [14, 8], [2, 8], [2, 3], [12, 3], [12, 6], [5, 6]], sun: { at: [9, 0], dir: [0, 1] }, plan: ['rooster', 'pillow', 'sunmirror', 'rooster', 'pedestal', 'toast'],
    waves: [
      w(['pal', 14, 0.8]),
      w(['jamfox', 8, 0.9], ['pal', 10, 0.6]),
      w(['pal', 12, 0.5], ['moflin', 4, 1.4], ['pal', 8, 0.5]),
      w(['snorebee', 6, 1.3], ['pal', 16, 0.45]),
      w(['sloth', 5, 1.5], ['jamfox', 12, 0.6], ['moflin', 4, 1.3]),
      w(['pal', 30, 0.3], ['snorebee', 5, 1.2], ['jamfox', 10, 0.5], ['moflin', 4, 1]),
    ],
  },
  {
    name: 'The Eclipse Conga', ...NIGHT, look: 'eclipse', size: [19, 12], only: ['rooster', 'pillow', 'toast', 'pedestal', 'sunmirror'], sugar: 130, tough: 5.2, bell: { at: [9, 6], need: 14 },
    start: 'The biggest CONGA LINE in the world! 💃 The moon keeps getting in front of the sun. Wake every last friend before dawn!',
    outro: 'The moon dips. The crater cracks softly open... and up comes a giant GOLDEN ACORN. It\'s humming! 🌰',
    paths: [[[0, 1], [17, 1], [17, 10], [3, 10], [3, 4], [14, 4], [14, 8], [6, 8], [6, 6], [8, 6]], [[18, 7], [17, 7], [17, 10], [3, 10], [3, 4], [14, 4], [14, 8], [6, 8], [6, 6], [8, 6]]],
    sun: { at: [10, 0], dir: [0, 1] }, eclipse: { on: 17, off: 8 }, most: 20, plan: ['rooster', 'pillow', 'sunmirror', 'rooster', 'toast', 'pedestal'],
    waves: [
      w(['pal', 16, 0.7, 0]),
      w(['jamfox', 8, 0.9, 1], ['pal', 12, 0.5, 0]),
      w(['moflin', 4, 1.6, 0], ['pal', 14, 0.5, 1]),
      w(['sloth', 6, 1.4, 0], ['snorebee', 6, 1.2, 1], ['pal', 10, 0.5, 0]),
      w(['jamfox', 14, 0.6, 0], ['moflin', 5, 1.3, 1], ['pal', 14, 0.4, 0]),
      w(['snorebee', 8, 1, 0], ['pal', 22, 0.35, 1], ['sloth', 6, 1.2, 0]),
      w(['pal', 40, 0.3, 0], ['moflin', 6, 1, 1], ['jamfox', 14, 0.5, 1], ['snorebee', 6, 1, 0]),
    ],
  },
]);
