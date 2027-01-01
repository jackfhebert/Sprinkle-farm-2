// The sneaking levels (Into the Anthill and the ones under it) on the page: their keys and buttons, HUD
// lines and sounds, and remembering what you've found.
import * as N from './nest.js';
import { HIDE as NIGHT_HIDE } from './nestnight.js';
import { HIDE as WET_HIDE } from './nestsea.js';
import { HIDE as TOY_HIDE } from './nesttoy.js';
import { HIDE as DROP_HIDE } from './nestfizz.js';
import { HIDE as INK_HIDE } from './nestpaper.js';
import { HIDE as NAP_HIDE } from './nestdream.js';
import { HIDE as AIR_HIDE } from './nestcloud.js';
import { HIDE as SONG_HIDE } from './nestsong.js';
import { HIDE as FEAST_HIDE } from './nestparty.js';
import { music } from './nestmusic.js';
import { createNestScene } from './nestscene.js';
import { WALLS } from './nestart.js';
import { PLACES, SECRETS } from './world.js';
import { TRICKS, newPaddle, step as stepPaddle, takeEvents as paddleEvents } from './paddle.js';
import { courtAt, createFx, drawWatch } from './paddleart.js';
import * as M from './nestmap.js';

const HIDE = { ...NIGHT_HIDE, ...WET_HIDE, ...TOY_HIDE, ...DROP_HIDE, ...INK_HIDE, ...NAP_HIDE, ...AIR_HIDE, ...SONG_HIDE, ...FEAST_HIDE };
const KEYS = {
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'up', w: 'up', W: 'up', ' ': 'up', z: 'up', Z: 'up',
  ArrowDown: 'down', s: 'down', S: 'down', x: 'pogo', X: 'pogo', p: 'pogo', P: 'pogo', Shift: 'pogo', c: 'gum', C: 'gum', f: 'gum', F: 'gum',
};
export const SOUND = {
  faint: 'yip', getUp: 'harvest', duckFirst: 'rustle', glare: 'tick', chandelier: 'boom',
  jump: 'step', boing: 'whistle', thump: 'crunch', crunch: 'crunch', candy: 'harvest', key: 'unlock', cube: 'tick', door: 'plow', locked: 'rustle', lantern: 'ready',
  dressed: 'giggle', undressed: 'rip', antsOnly: 'rustle', hello: 'yip', hmm: 'tick', aboard: 'plow', roll: 'cannon', arrive: 'ready', lever: 'unlock', smash: 'boom',
  grab: 'step', plop: 'splash', splash: 'splash', bounce: 'whistle', crumbly: 'tick', crumble: 'crunch', monster: 'ufo', forgot: 'giggle', gum: 'pew', gummed: 'pop', splat: 'pop', noGum: 'rustle', blaster: 'unlock', secret: 'fanfare', baby: 'giggle', piece: 'unlock',
  tube: 'cannon', tubeOut: 'pop', slide: 'splash', whee: 'whistle', tumble: 'crunch', hotfoot: 'whistle', hopOn: 'pop', achoo: 'ufo', pearl: 'cannon', pearlIn: 'fanfare', music: 'giggle', clerk: 'harvest',
  castOff: 'whistle', docked: 'tick', puff: 'whistle', zapJump: 'pew', zip: 'ufo', ting: 'crystal', cranking: 'tick',
  pad: 'tick', squish: 'rustle', lullaby: 'crystal', alarm: 'ready', note: 'crystal',
  made: 'fanfare', noKey: 'rustle', liftGo: 'whistle', liftIn: 'ready', chime: 'crystal', soft: 'step', size: 'giggle', cling: 'step', sling: 'cannon', hoop: 'whistle', popped: 'pop', rubber: 'cannon', phew: 'harvest', pfft: 'rustle',
  twang: 'cannon', dull: 'tick', shard: 'unlock', poof: 'pop', achoo: 'yip', nearly: 'rustle', weight: 'unlock',
  spotted: 'yip', lost: 'rustle', bonk: 'pop', clonk: 'crystal', woke: 'yip', hide: 'rustle', caught: 'splash', queen: 'yip', queenLooks: 'whistle', out: 'splash', win: 'fanfare', notYet: 'rustle',
};

/** What a pulled lever means: [as it was, the other way]. */
const LEVERS = {
  red: ['Clunk! The red cart goes to the Pump Room now', 'Clunk! The red cart goes to the Gem Room now'],
  green: ['Clunk! The green cart goes to Crystal Corner now', 'Clunk! The green cart goes to the Secret Seam now'],
};
/** The Night Shift's levers: what each one does, [off, on]. */
const NIGHT_LEVERS = {
  pearl: {
    gold: ['Squeak! The gold tube goes to the Sorting Floor', 'Squeak! The gold tube goes up to a high shelf'], green: ['Squeak! The green tube goes to the Pearl Shelves', 'Squeak! The green tube goes up to a high shelf'],
    white: ['Whoosh! There goes a white pearl', 'Whoosh! There goes a white pearl'], pink: ['Whoosh! There goes a pink pearl', 'Whoosh! There goes a pink pearl'],
  },
  stage: { red: ['Clap clap clap! CRASH! The crows are seeing stars', 'Clap clap clap! CRASH! The crows are seeing stars'] },
  attic: { red: ['Click! Lamp on by the sock pile, lamp off in the rafters', 'Click! Lamp off by the sock pile, but one\'s on in the rafters'], green: ['Click! Lamp on by the jars', 'Click! Lamp off by the jars'], gold: ['Click! Lamp on by the window', 'Click! Lamp off by the window'] },
};
/** What you can still hear in the silent belfry. */
const LOUD = new Set(['candy', 'lantern', 'made', 'secret', 'baby', 'caught', 'win']);
const DO = [262, 294, 330, 349, 392, 440, 494, 523], BELLS = [392, 0, 440, 494, 587, 0, 494, 0, 440, 0, 494, 440, 392, 330, 0, 294];
const GUM = '<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="5"/><path d="M16 12h5M15 7l4-2M15 17l4 2"/></svg>', STAR = '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L12 16.6 6.5 19.7l1.3-6.1L3.2 9.4l6.2-.7z"/></svg>';
/** First-time tips in each place. say(touch, keys): the one that fits what you're playing with. */
const TIPS = {
  hill(p, once, say, s) {
    if (p.hang) once('hang', 'You grabbed the ledge! Keep holding to climb up', 3000);
  if (p.x > 7 && p.y === 8) once('mush', say('See its light? Don\'t get in it! Hold the down button at a mushroom to hide', 'See its light? Don\'t get in it! Hold ↓ at a mushroom to hide'), 5000);
  if (p.x > 18.5 && p.x < 23 && p.y === 8) once('sleep', say('Shhh! It\'s asleep. Hold the down button and tiptoe past', 'Shhh! It\'s asleep. Hold ↓ and tiptoe past'), 4500);
  if (p.x > 28 && p.x < 40 && p.y <= 12) once('pogo', say('Too high? Tap the pogo, then hold the pink button for BIG bounces. But it\'s noisy!', 'Too high? Press X for your pogo, then hold Space for BIG bounces. But it\'s noisy!'), 6500);
  if (Math.abs(p.x - 33.5) < 1.2 && p.y === 12) once('rope', say('A liquorice rope! Hold the down button to climb down', 'A liquorice rope! Hold ↓ to climb down'), 4000);
  if (p.x > 18 && p.x < 20 && p.y === 20) once('crawl', 'A tiny tunnel! Ants don\'t fit, but you do if you duck', 4000);
  if (p.x > 49 && p.y === 22) once('vent', 'Hop into the fizz! It blows you up, up, up', 3600);
  if (N.roomAt(s, p.x, p.y)?.[4] === 'The Queen\'s Hall') once('queenRoom', 'The Queen is asleep! Crackers crunch, so tiptoe', 5000);
  },
  school(p, once, say) {
    if (p.x > 5.5 && p.x < 9 && p.y === 8 && !p.dressed) once('peg', 'An ant costume! Walk up to the peg to put it on', 4500);
    if (p.x > 15.5 && p.x < 18 && p.y === 8 && !p.dressed) once('gate', 'Only ants may come in here. Good thing there\'s a costume on a peg!', 4500);
    if (p.x > 36 && p.x < 38 && p.y === 8) once('ropeS', say('A liquorice rope! Hold the down button to climb down', 'A liquorice rope! Hold ↓ to climb down'), 4000);
    if (p.x > 18 && p.x < 20.5 && p.y === 20) once('crawl', 'A tiny tunnel! Duck to crawl in. The costume won\'t fit', 4000);
    if (p.x > 41 && p.y === 32) once('shh', 'It\'s the library. Shhh! Crackers crunch, so tiptoe', 4000);
    if (p.x < 34 && p.y > 24 && p.y <= 32) once('hall', 'Assembly! March past the teacher and don\'t stop', 4000);
  },
  mine(p, once, say) {
    if (p.x > 11 && p.x < 15 && p.y === 9) once('cart', 'A mine cart! Walk up to it and hop in', 4000);
    if (p.x > 41 && p.x < 50 && p.y <= 9) once('lever', 'See the lever up there? It sends the red cart somewhere else', 4500);
    if (p.x > 33 && p.x < 38 && p.y === 20) once('lever2', 'This lever changes where the green cart goes!', 4000);
    if (p.x > 53 && p.x < 59 && p.y === 28) once('bridge', 'The bridge is broken! Ride the cart, then jump to the other one', 4500);
    if (p.x > 64 && p.x < 72 && p.y === 28) once('ventM', 'Hop into the fizz! It blows you up, up, up', 3600);
  },
  caves(p, once, say, s) {
    if (p.x > 9 && p.x < 12 && p.y === 9) once('jar', say('Ants can see your light! Hold the down button to cover it up', 'Ants can see your light! Hold ↓ to cover it up'), 5000);
    if (p.x > 32.5 && p.x < 36 && p.y === 13) once('crumb', 'Crumbly biscuits! Jump off before they break', 4000);
    if (Math.abs(p.x - 36.5) < 1.4 && p.y === 13) once('ropeC', say('Hold the down button to climb down to the lake', 'Hold ↓ to climb down to the lake'), 4000);
    if (p.swim) once('swim', say('You\'re swimming! Down dives, and the pink button swims up. Jump at the top', 'You\'re swimming! ↓ dives, Space swims up. Jump out at the top'), 5500);
    if (p.swim && s.t > 20) once('tide', 'The syrup goes up and down. Wait for it to lift you!', 5000);
    if (p.x > 67 && p.y === 23) once('beetle', say('A jelly beetle! Land on his back, and hold the pink button for a BIG bounce', 'A jelly beetle! Land on his back, and hold Space for a BIG bounce'), 5000);
  },
  factory(p, once, say, s) {
    if (p.x > 13 && p.y === 9) once('balloon', 'Balloon ants! You can ride on top', 4000);
    if (p.x > 34 && p.x < 42 && p.y === 18) once('coat', 'A trench coat! Nobody will know it\'s you', 4000);
    if (p.x > 42 && p.x < 47 && p.y === 11) once('snow', 'Jump on the snowball and ride it!', 4000);
    if (p.x > 62 && p.y === 11) once('band', 'When the band plays, nobody can hear you. RUN! When it stops, tiptoe', 6000);
    if (s.gum) once('gum', say('A bubblegum blaster! Tap the pink gum to stick an ant down', 'A bubblegum blaster! Press C to stick an ant down'), 5000);
  },
  palace(p, once, say, s) {
    if (N.pieces(s) === 0 && s.t > 9) once('box', 'The four bits are all over the palace. Look for sparkles', 4500);
    if (p.x > 70 && p.x < 84 && p.y >= 13) once('bath', 'The Royal Bath! Something shiny is at the bottom', 4000);
    if (p.x > 53 && p.x < 59 && p.y === 25) once('bed', 'A jelly beetle in the bedroom? Boing!', 3500);
    if (N.roomAt(s, p.x, p.y)?.[4] === 'The Throne Room') once('king', 'He can\'t sleep! When the bar fills up, HIDE behind a mushroom', 6000);
  },
  sky(p, once, say) {
    if (p.x > 36 && p.y > 52) once('dew', say('A big dewdrop! Land on it, and hold the pink button for a BIG bounce', 'A big dewdrop! Land on it, and hold Space for a BIG bounce'), 5000);
    if (p.y < 52 && !p.ground) once('glide', say('You\'ve got leaf wings! Hold the pink button in the air to glide', 'You\'ve got leaf wings! Hold Space in the air to glide'), 5500);
    if (Math.abs(p.x - 23.5) < 2 && p.y === 56) once('vine', say('Climb the vine! Hold the pink button', 'Climb the vine! Hold ↑'), 4000);
    if (p.y === 38 && (p.x > 36 || p.x < 11)) once('breeze', 'A puff of wind! Hop in and it lifts you up', 4000);
    if (p.y === 24 && p.x > 34) once('leaf', 'A floating leaf! Hop on', 3500);
  },
  post(p, once, say) {
    if (p.x > 11 && p.y === 9 && p.x < 18) once('tube', say('A honey-tube! Stand on the end and tap the down button', 'A honey-tube! Stand on the end and press ↓'), 5500);
    if (p.x > 28 && p.x < 48 && p.y === 20) once('poster', 'Look, a poster! It tells you what the bee letters mean', 4500);
    if (p.x > 13 && p.x < 18 && p.y === 32) once('hot', 'Hot honey makes a warm breeze. Hop in and up you go', 4000);
  },
  choir(p, once, say, s) {
    if (p.x > 5 && p.y === 29 && p.x < 14 && !p.dressed) once('mask', 'A Buzz-Mask! Walk up to the peg to put it on', 4500);
    if (p.dressed && p.x > 15) once('beat', 'You\'re in the choir! Move while they SING. Stand still when they stop', 6500);
    if (Math.abs(p.x - 23.5) < 2.5 && p.y === 29) once('puff', 'The singing blows air up here! Wait for the song, then hop in', 5000);
  },
  hedge(p, once, say, s) {
    if (p.x > 5 && p.y === 18 && s.t > 9) once('cloak', say('You\'ve got a Play-Dead Cloak! Hold down, tap the star, and lie still till the owl looks away', 'You\'ve got a Play-Dead Cloak! Hold ↓, press F, and lie still till the owl looks away'), 7000);
    if (p.x > 27 && p.x < 30 && p.y === 18) once('corn', 'Giant corn! You can climb up high and go over the owls', 4000);
    if (Math.abs(p.x - 31.5) < 1.5 && p.y === 18) once('ditch', say('There\'s a ditch down there. Hold the down button to climb down', 'There\'s a ditch down there. Hold ↓ to climb down'), 4000);
  },
  line(p, once, say) {
    if (p.x > 5 && p.y <= 28 && !p.ground) once('chute', say('Hold the pink button in the air to float on your parachute', 'Hold Space in the air to float on your parachute'), 5000);
    if (p.x > 11 && p.x < 18 && p.y === 22) once('zip', 'A zip-rope! Walk up to the hanger and hold on tight', 4500);
    if (p.x > 28 && p.x < 34 && p.y === 32) once('drop', say('A big dewdrop! Land on it, and hold the pink button to bounce up high', 'A big dewdrop! Land on it, and hold Space to bounce up high'), 5000);
  },
  stage(p, once, say, s) {
    if (p.x > 17 && p.x < 24 && p.y > 11 && p.y <= 18) once('clap', 'See the lever up there? It sets off the clapping, and DOWN comes the chandelier on those crows!', 6500);
    if (p.x > 5 && p.y === 18 && s.t > 9 && p.x < 14) once('cloakS', say('You can still play dead! Hold down, then tap the star', 'You can still play dead! Hold ↓, then press F'), 4500);
    if (p.x > 49 && p.x < 53 && p.y === 8) once('wobbly', 'Cardboard shelves! Don\'t stand there too long', 3500);
  },
  attic(p, once, say, s) {
    if (p.x > 28 && p.x < 34.5 && p.y > 20) once('lamp', 'Don\'t stand in the lamplight! The lever up there switches it', 5500);
    if (p.y <= 16 && p.y > 6 && p.x < 30) once('moved', 'Switch one lamp off, and another one comes on. Look out!', 4500);
    if (p.x > 38 && p.y <= 16) once('window', N.ready(s) ? 'Who\'s that at the window?' : 'Somebody\'s shivering by the round window...', 4000);
  },
  vault(p, once, say, s) {
    if (p.x > 19 && p.x < 27 && p.y > 9 && p.y <= 15) once('empty', 'Where did all the gold go? There\'s only pink fizz...', 4500);
    if (p.x > 37 && p.x < 42 && p.y === 15 && !s.keys[0].got) once('amber', 'A door made of amber! Something warm would melt it', 4500);
    if (p.x < 9 && p.y === 28) once('stairs', 'More amber! Your lantern will melt it', 3500);
    if (p.y > 33) once('flood', 'It\'s flooded! The bubbles go up and down. Ride one', 5000);
    if (p.swim) once('swim', say('You\'re swimming! Down dives, and the pink button swims up. Jump at the top', 'You\'re swimming! ↓ dives, Space swims up. Jump out at the top'), 5500);
  },
};
Object.assign(TIPS, {
  wreck(p, once, say) {
    if (p.x > 5 && p.x < 12 && p.y === 30) once('tilt', say('The ship\'s rocking! Hold the down button to hang on', 'The ship\'s rocking! Hold ↓ to hang on'), 4500);
    if (p.x > 26 && p.x < 40 && p.y === 30) once('barrels', 'Barrels! Jump over them, or bounce on top. They only knock you over', 5500);
    if (Math.abs(p.x - 44.5) < 2 && p.y === 30) once('ladder', say('A soggy ladder! Hold the pink button to climb. Stop, and you slip', 'A soggy ladder! Hold ↑ to climb. Stop, and you slip'), 4500);
    if (p.swim) once('snorkel', say('You\'ve got a Snorkel Straw! Down dives, and the pink button swims up', 'You\'ve got a Snorkel Straw! ↓ dives, Space swims up'), 5000);
  },
  whale(p, once, say, s) {
    if (p.x > 5 && p.y === 29 && p.x < 14) once('breath', 'He breathes in, and out, and in... Feel it push you when you jump?', 5000);
    if (p.x > 25 && p.x < 34 && p.y === 29) once('barnacle', say('A barnacle trampoline! Land on it, and hold the pink button for a BIG bounce', 'A barnacle trampoline! Land on it, and hold Space for a BIG bounce'), 5500);
    if (p.x > 42 && p.x < 48 && p.y === 29) once('horn', 'A gramophone! Walk up to it, and everybody has to dance', 4500);
    if (p.x > 49 && p.x < 54 && p.y === 29) once('geyser', 'A bubble geyser! Wait for it to blow, then hop in', 4500);
    if (p.x > 57 && p.y >= 22 && p.y <= 28) once('tummy', 'Something in the water\'s wearing a very big hat...', 4000);
    if (p.swim) once('snorkelW', say('You\'ve got a Snorkel Straw! Down dives, and the pink button swims up', 'You\'ve got a Snorkel Straw! ↓ dives, Space swims up'), 5000);
  },
  pearl(p, once, say, s) {
    if (p.x > 39 && p.x < 45 && p.y === 14) once('slide', 'A water slide! Walk on to it, and WHEEE', 4500);
    if (p.x > 44.6 && p.x < 49 && p.y === 14 && !s.doors[0].open) once('shell', 'A shell door with no key? A white pearl would open it', 4500);
    if (p.x > 31 && p.x < 40 && p.y > 24) once('valve', 'See the white valve up there? Turn it, and see where the pearl goes!', 5000);
    if (p.x > 47 && p.x < 54 && p.y === 35) once('glass', say('A glass tube! Stand on the end and tap the down button. The gold valve changes where it goes', 'A glass tube! Stand on the end and press ↓. The gold valve changes where it goes'), 6500);
  },
  brig(p, once, say) {
    if (p.x > 5 && p.x < 12 && p.y === 16 && !p.dressed) once('barrel', 'An empty barrel! Walk up to it and hop in', 4500);
    if (p.dressed) once('inside', 'You\'re a barrel! Stand still when a pirate\'s looking. Barrels don\'t walk', 6000);
    if (p.x > 57 && p.y <= 16) once('balloons', 'Why have pirates got so many balloons?', 4000);
    if (p.x > 69 && p.x < 77 && p.y === 16) once('down', 'There\'s a hole in the floor! The balloons will bring you back up', 4500);
    if (p.x > 20 && p.x < 50 && p.y > 19) once('party', 'Wait... HAPPY BIRTHDAY? It\'s a surprise party! Don\'t spoil it!', 5500);
  },
  whirl(p, once, say) {
    if (p.x > 20 && p.y >= 68 && p.y <= 72) once('jelly', say('A bouncy jellyfish! Land on it, and hold the pink button', 'A bouncy jellyfish! Land on it, and hold Space'), 4500);
    if (p.y === 62) once('raft', 'Rafts, going round and round! Hop on one and ride it up', 4500);
    if (p.y > 44 && p.y <= 48 && p.ground) once('nose', 'It\'s Scylla, asleep! Stand on her nose... it tickles... ah... AH...', 5500);
    if (p.y < 40 && p.y > 31) once('mail', 'Junk mail! It\'s only paper, but it\'ll knock you over', 4000);
    if (p.y <= 10) once('pier', 'The pier! And look, the sun\'s coming up', 4000);
  },
});
Object.assign(TIPS, {
  doll(p, once, say, s) {
    if (p.x > 5 && p.x < 13 && p.y === 39) once('click', 'Wind-up toys! When one runs down, click, it can\'t see you. GO!', 5500);
    if (Math.abs(p.x - 14.5) < 1.6 && p.y === 39) once('spiral', say('A tiny spiral staircase! Hold the pink button to climb', 'A tiny spiral staircase! Hold ↑ to climb'), 4000);
    if (p.on != null && s.map.movers[p.on]?.lift) once('button', say('A button lift! The pink button goes up, and the down button goes down', 'A button lift! ↑ goes up, ↓ goes down'), 5500);
    if (p.x > 49 && p.x < 60 && p.y === 19) once('bears', say('Shhh! The bears are asleep. Hold the down button and tiptoe', 'Shhh! The bears are asleep. Hold ↓ and tiptoe'), 4500);
    if (Math.abs(p.x - 41) < 3 && p.y === 19) once('crank', 'See that box? Something winds up here, and a ladder comes down', 4500);
  },
  clock(p, once, say) {
    if (p.x > 6 && p.x < 13 && p.y === 80) once('duck', say('Listen for the chime! When a cuckoo pops out, hold the down button and DUCK', 'Listen for the chime! When a cuckoo pops out, hold ↓ and DUCK'), 5500);
    if (p.y === 71 || p.y === 74) once('swing', 'Hop on top of the big brass weight and swing across. Its side goes BONK!', 5500);
    if (p.y === 62) once('gears', 'The big gears turn. Step on a tooth and ride it round', 4500);
    if (p.y === 45) once('perch', 'Cuckoo perches! Red ones, then blue ones. They swap on every chime', 5500);
    if (p.y === 28) once('belt', 'The floor\'s moving! Walk against it, or let it carry you', 4000);
  },
  yarn(p, once, say, s) {
    if (p.x > 4 && p.x < 10 && p.y > 26) once('woolly', say('Woolly floor! It\'s bouncy. Hold the pink button for a BIG one', 'Woolly floor! It\'s bouncy. Hold Space for a BIG one'), 5000);
    if (p.x > 10 && p.x < 19 && p.y === 30 && !s.made.red) once('push', 'A giant ball of yarn! Push it off the edge and see what happens', 5000);
    if (p.swim) once('milk', 'Splosh! You\'re swimming in milk. The wool rope takes you back up', 4500);
    if (p.x > 43 && p.x < 48 && p.y === 30) once('up', say('A pincushion! Bounce on it, then hold the pink button to grab the wool', 'A pincushion! Bounce on it, then hold ↑ to grab the wool'), 5000);
    if (N.roomAt(s, p.x, p.y)?.[4] === 'The Kitten\'s Bed') once('kitten', say('The GIANT kitten! Pogos and thumps wake her. Tiptoe: hold the down button', 'The GIANT kitten! Pogos and thumps wake her. Tiptoe: hold ↓'), 6000);
  },
  bench(p, once, say, s) {
    if (p.x > 28 && p.x < 38 && p.y === 68 && !s.made.queen) once('card', say('A giant card! Your pogo\'s got a brass button on it. Tap the pogo and BOING on the card', 'A giant card! Your pogo\'s got a brass button on it. Press X and BOING on the card'), 6500);
    if (p.x > 9 && p.x < 30 && p.y === 54) once('belt', 'The floor\'s moving! Walk against it, or let it carry you', 4000);
    if (p.x > 12 && p.x < 32 && p.y === 40) once('lamp', 'Ride the swinging lamp up to the hole in the bench', 4500);
    if (p.y === 26) once('top', 'That\'s the shrink-ray! The red plug\'s right at the top', 4500);
  },
});
Object.assign(TIPS, {
  globs(p, once, say, s) {
    if (p.y === 29 && p.x > 7 && p.x < 16) once('up', say('The pink walls up there are STICKY. Jump at one and hold on', 'The pink walls up there are STICKY. Jump at one and hold on'), 4500);
    if (p.cling) once('cling', say('You\'re stuck on! Tap the pink button, and TWANG, off you go to the other side', 'You\'re stuck on! Press Space, and TWANG, off you go to the other side'), 5500);
    if (p.x > 17 && p.x < 24 && p.y > 24) once('glob', say('Blood-orange globules! Hold the pink button for a BIG bounce', 'Blood-orange globules! Hold Space for a BIG bounce'), 4500);
    if (p.swim) once('deep', 'Splosh! It\'s warm. The big bubbles are a moving staircase, so hop on one', 4500);
    if (p.on != null) once('bubble', 'Going up! It pops at the top, so jump off in time', 4000);
    if (N.roomAt(s, p.x, p.y)?.[4] === 'The Bubble Loft') once('bears', say('Water Bears like their naps. Tiptoe: hold the down button', 'Water Bears like their naps. Tiptoe: hold ↓'), 4500);
  },
  lattice(p, once, say, s) {
    if (p.x > 15 && p.x < 19 && p.y === 40 && !p.size) once('bars', 'Crystal bars! You\'d fit through if you were tiny. Touch the blue dewdrop', 5000);
    if (p.size < 0) once('tiny', 'You\'re TINY! Squeeze through the bars. A lantern puts you right again', 5000);
    if (p.size > 0) once('heavy', 'You\'re puffed up, and HEAVY! Stand on the big button', 5000);
    if (p.x > 27 && p.x < 34 && p.y === 40 && !s.made.ruby && !p.size) once('plate', 'A big button! It won\'t budge. You need to be heavier: find a pink dewdrop', 5000);
    if (p.x > 48 && p.y > 34 && p.x < 60) once('mumbles', 'Is that MUMBLES? In a fishbowl? In GLASSES?', 4500);
    if (p.cling) once('cling', say('Sticky! Tap the pink button to TWANG across to the other side', 'Sticky! Press Space to TWANG across to the other side'), 4500);
  },
  spout(p, once, say, s) {
    if (p.x > 6 && p.x < 14 && p.y === 90) once('ring', 'Jump into a fizz ring, and it shoots you the way the arrows point!', 5000);
    if (p.hoop != null) once('whee', 'WHEEE! Steer while you\'re flying', 2600);
    if (p.y === 67) once('geyser', 'The baby dragon\'s hiccups! Stand on a geyser and wait for the next one', 5000);
    if (p.x > 15 && p.x < 21 && p.y < 54 && p.y > 40) once('cling', say('Sticky pink posts! Jump at one, then TWANG to the other', 'Sticky pink posts! Jump at one, then TWANG to the other'), 5000);
    if (p.y === 22) once('nearly', 'Nearly at the top! It\'s giggling so much the whole pot\'s shaking', 4000);
    if (N.ready(s)) once('pour', 'That\'s everything! Into the green fizz at the top, and hold on to your hat', 4500);
  },
});
/** What happens when you make something. */
Object.assign(TIPS, {
  margin(p, once, say, s) {
    if (p.x > 13 && !s.made.cherry) once('jar', say('A paint jar! Jump ON TOP of it, and the red platforms get coloured in', 'A paint jar! Jump ON TOP of it, and the red platforms get coloured in'), 5000);
    if (p.x > 26 && p.x < 40 && !s.made.sky && s.made.cherry) once('blue', 'Those blue ones are still only outlines. There\'s a blue jar in the drawer', 4500);
    if (p.y === 18 && p.x > 41) once('ruler', 'A ruler! Walk right to the end of it, then jump. BOIIING!', 5000);
  },
  roofs(p, once, say, s) {
    if (p.x > 6 && p.x < 13 && p.y === 22) once('fold', say('A dotted line! Hold the down button on it, and the page folds', 'A dotted line! Hold ↓ on it, and the page folds'), 5000);
    if (s.made.bridge) once('bridge', 'The wall fell down flat. It\'s a bridge!', 3600);
    if (p.on != null) once('crane', 'You\'re riding a paper crane!', 3000);
    if (p.y === 30) once('street', 'Down in the street! Hop up the awnings to get back', 4000);
  },
  canyon(p, once, say) {
    if (p.x > 8 && p.x < 13 && p.y < 13) once('line', 'Cross that pink line, and something BIG wakes up. Keep running, and hop over the bumps!', 5500);
    if (p.x > 49 && p.x < 60 && p.y < 13) once('phew', 'Phew! Everything behind you\'s been rubbed out... but it draws itself back in', 4500);
  },
  ruins(p, once, say) {
    if (p.x > 18 && p.x < 24 && p.y === 36) once('swap', 'Hop! Red blocks. Hop! Blue blocks. Every JUMP swaps them over', 5500);
    if (p.x > 45 && p.y > 30) once('mumbles', 'Aww. It\'s the very first Mumbles, on a sticky-note!', 4500);
    if (p.x < 18 && p.y === 22) once('farm', 'The first farm of all! Everybody was square then', 4500);
  },
  stairs(p, once, say, s) {
    if (p.x > 8 && p.y === 80) once('dryer', 'A hair-dryer! Jump up and bump it with your head. It\'ll dry the paint into steps', 5500);
    if (N.slippy(s)) once('slick', 'Wheee! Wet paint. It\'s ever so slidy', 3600);
    if (p.y === 52 && p.x > 20) once('vent', 'Stand in the warm air, and up you go!', 4000);
    if (p.y === 14) once('corner', 'The last corner of the page... what IS that smudge doing?', 4500);
  },
});
Object.assign(TIPS, {
  rewind(p, once, say, s) {
    if (p.x > 5 && p.x < 12 && p.y > 24 && !s.made.cherry) once('apple', 'Somebody trod on that apple. JUMP on it, and it un-squashes!', 5000);
    if (p.x > 32 && p.y <= 25 && p.x < 38) once('falls', 'The waterfall\'s going UP! Step in, and up you go', 4500);
    if (p.x > 38 && p.x < 50 && !s.made.gate) once('twin', 'Two buttons! Your ECHO TWIN copies you, 3 seconds late. Stand on 1, then run to 2 and wait', 7000);
    if (p.x < 31 && p.x > 19 && p.y <= 14 && !s.made.loft) once('twin2', 'More buttons! Stand on 1, then hop across to 2, and wait for your twin', 6000);
  },
  fort(p, once, say) {
    if (p.x > 15 && p.x < 23 && p.y >= 27) once('soft', say('Marshmallow pillows! Hold the pink button when you land for a BIG bounce', 'Marshmallow pillows! Hold Space when you land for a BIG bounce'), 5000);
    if (p.sink) once('sink', 'Sinking... Stand still, and it takes you all the way down', 4500);
    if (p.x > 37 && p.x < 53 && p.y === 30) once('tummy', 'That\'s Mama\'s tummy, going up and down. Hop on when it\'s low!', 5000);
    if (p.x > 55 && p.y === 30) once('sock', say('Springy socks! Land on one, and hold the pink button', 'Springy socks! Land on one, and hold Space'), 4500);
    if (p.y === 39) once('quilt', 'You\'re under the quilt! The sock at the far end bounces you out', 4500);
  },
  lullaby(p, once, say) {
    if (p.y === 74) once('hush', 'Wind the MUSIC BOX, and everybody nods off. Then the moonbeams wake up!', 5500);
    if (p.y === 62) once('wake', 'Ring the ALARM CLOCK! Awake, the biscuits put themselves back together', 5500);
    if (p.y === 38 && p.odd) once('clouds', 'When it\'s asleep, you can walk on the clouds', 4000);
    if (p.y === 14) once('mumbles', 'It\'s Mumbles, in a stripy nightcap! Shhhh', 4000);
  },
  crater(p, once, say, s) {
    if (p.y === 14 && p.x > 9 && p.x < 15) once('float', say('Hold the pink button in the air, and your nightshirt floats you down', 'Hold Space in the air, and your nightshirt floats you down'), 5500);
    if (Math.abs(p.x - 23.5) < 1 && p.y < 60) once('song', say('The song lifts you up! Hold the down button to drop', 'The song lifts you up! Hold ↓ to drop'), 5000);
    if (p.x > 20 && p.x < 27 && p.y === 60 && !s.made.acorn) once('acorn', 'A giant golden ACORN! It wants a song. Touch the singing stones: 1, 2, 3', 5500);
    if (p.y > 61) once('grandpa', 'It\'s only Grandpa Beekeeper! He\'s been playing with his radio', 5000);
  },
});
/** In The Deep Down everything has moved about, so tips go by what you're next to. */
function denTips(p, once, say, s) {
  const m = s.map, by = (x, y, near = 1.4) => Math.abs(p.x - x - 0.5) < near && Math.abs(p.y - y) < 0.5;
  if (m.ropes.some(([x, top]) => by(x, top))) once('denRope', say('A liquorice rope! Hold the down button to climb down', 'A liquorice rope! Hold ↓ to climb down'), 4000);
  if (m.vents.some(([x, y]) => by(x, y, 2.4))) once('denVent', m.hot ? 'A popcorn popper! Hop in, and POP!' : m.look === 'circus' || m.look === 'giant' ? 'A CANNON! Hop in. 3, 2, 1... WHEE!' : 'Hop into the fizz! It blows you up, up, up', 3600);
  if (m.pegs?.some(([x, y]) => by(x, y, 3)) && !p.dressed) once('denPeg', m.costume === 'clown' ? 'A clown costume! Walk up to the peg to put it on' : 'An ant costume! Walk up to the peg to put it on', 4500);
  const ride = m.movers?.find((_, i) => { const q = N.moverAt(s, i); return Math.abs(q.x - p.x) < 5 && Math.abs(q.y - p.y) < 4; })?.look;
  if (ride) once(`den${ride}`, { trapeze: 'A trapeze! Jump on when it swings your way', neck: 'Hop on the long-neck\'s head, and up you go!', ptero: 'Pterosaurs give rides! Hop on its back', satellite: 'A satellite! Step on as it goes round', mallow: 'A toasty marshmallow raft! Hop on', spout: 'A marshmallow on a spout of syrup! Ride it up', dragon: 'A baby dragon! Hop on its back' }[ride], 4500);
  if (m.pools?.some(([x, y, w]) => p.y === y && p.x > x - 2 && p.x < x + w + 2)) once('hotPool', 'Hot syrup! It makes you HOP. Ride over it, or hop across', 5000);
  if (m.flames?.some(([x, y]) => by(x, y, 3))) once('hotFire', 'When it glows, WAIT. Fire goes up, fire goes down, then GO!', 5000);
  if (m.hot && m.beetles?.some(([x, y]) => by(x, y, 3.5))) once('denCorn', 'Bounce on the giant popcorn! BOING', 4500);
  else if (m.beetles?.some(([x, y]) => by(x, y, 3.5))) once('denBall', say('Bounce on the big ball! Hold the pink button for a BIG one', 'Bounce on the big ball! Hold Space for a BIG one'), 5000);
  if (m.queen && N.roomAt(s, p.x, p.y)?.[4] === N.roomAt(s, m.queen.x, m.queen.y - 1)?.[4]) once('denQueen', m.queen.dragon ? 'A mummy dragon, fast asleep! Crackers crunch, so tiptoe' : 'The Queen is asleep! Crackers crunch, so tiptoe', 5000);
  if (m.dark && s.t > 9 && s.ants.some((a) => Math.abs(a.x - p.x) < 9 && Math.abs(a.y - p.y) < 1)) once('denJar', say('Ants can see your light! Hold the down button to cover it up', 'Ants can see your light! Hold ↓ to cover it up'), 5000);
}
Object.assign(TIPS, {
  galleon(p, once, say) {
    if (p.x > 9 && p.x < 13 && p.y === 28) once('basket', 'Step into the basket! It waits for you, then off it floats', 4500);
    if (p.x > 28 && p.x < 34 && p.y === 28) once('sail', 'RUN into that sail! The wind throws you over to the galleon', 4500);
    if (p.x > 54 && p.x < 58 && p.y >= 23 && p.y <= 27) once('net', 'The cargo net goes up and down. Hop on when it\'s near', 4200);
    if (p.y === 34 && p.x > 12) once('cloudy', 'Fell off? No worries, it\'s all clouds! Warm air lifts you back up', 4500);
    if (p.x > 62 && p.y === 24) once('mast', say('Hold the pink button by the rope to climb to the lookout', 'Hold ↑ by the rope to climb to the lookout'), 4200);
  },
  shearery(p, once, say) {
    if (p.x > 13 && p.y === 34 && p.x < 22) once('sheep', say('Bounce on the sheep! Hold the pink button for a BIG one', 'Bounce on the sheep! Hold Space for a BIG one'), 5000);
    if (p.fuzz && p.ground) once('fuzz', 'FRIZZY! Your next jump goes a very long way. Point yourself across the gap!', 5000);
    if (p.x > 35 && p.x < 41 && p.y === 28) once('rod', 'With frizzy hair, touch a woolly rod and ZIP! Up you go', 5000);
    if (p.x > 28 && p.x < 36 && p.y === 34) once('pit', 'There\'s wool to climb back out on, over on the left', 4000);
  },
  hat(p, once) {
    if (p.y === 58 && p.x > 4) once('fork', 'Stand by a tuning fork! LOW, MIDDLE or HIGH: every teacup floats to that note', 6500);
    if (p.y === 46) once('fork2', 'One of these notes makes a staircase of cups. Which one?', 4500);
    if (p.y === 10 && p.x < 17) once('mumbles', 'It\'s Mumbles! In a brass bathtub! Full of CLOUD!', 4500);
  },
  mast(p, once, say, s) {
    if (p.x > 28 && p.y === 78 && !s.made.cherry) once('lens', say('A brass lens! Hold the down button next to it, to turn it', 'A brass lens! Hold ↓ next to it, to turn it'), 6000);
    if (p.x < 8 && p.y === 78 && s.made.cherry) once('star', say('A ladder of starlight! Hold the pink button to climb', 'A ladder of starlight! Hold ↑ to climb'), 4500);
    if (p.y === 65) once('wind', 'Look at the flags! Jump the way the wind blows, and it carries you over', 5000);
    if (p.x < 15 && p.y === 26) once('up', 'Bounce on the sheep, then touch the rod. Zip!', 4500);
    if (p.y === 12) once('scope', 'The biggest telescope in the sky. And it\'s pointing DOWN...', 4500);
  },
  prongs(p, once) {
    if (p.x > 11 && p.y === 20) once('prong', 'Watch the little lamps fill up. When the fork SHIMMERS, jump!', 5500);
    if (p.y === 32) once('net', 'Down you go, all safe on the moon dust. There are ropes back up', 4500);
    if (p.y === 18 && p.x > 41) once('half', 'Half way! The forks shimmer one after another, like a wave', 4500);
    if (p.y === 14 && p.x > 69) once('back', 'The way out\'s back over the top! Forks can fling you left, too', 5000);
  },
  organ(p, once, say) {
    if (p.x > 17 && p.y === 76) once('pipe', 'Stand on DO, and wait. PUFF! Then RE, MI, FA... the pipes go in order', 6000);
    if (p.y === 64) once('stay', say('The arrow shows which way a pipe puffs you. Hold the down button to stay put', 'The arrow shows which way a pipe puffs you. Hold ↓ to stay put'), 5500);
    if (p.y === 52) once('steer', 'You can steer a bit while you fly', 4000);
    if (p.y === 8) once('organist', 'It\'s the organist! He\'s been playing the same tune since Tuesday', 4500);
  },
  tempo(p, once, say, s) {
    if (p.y === 58 && p.x < 20 && p.x > 6) once('hand', 'Jump on the end of the clock hand, and ride it round to 12', 5500);
    if (p.y === 58 && p.x > 19) once('weight', 'Too fast? Touch the SLOW weight, and all the clocks slow down', 5000);
    if (p.y === 39) once('swing', 'Hop on the pendulum when it swings your way', 4500);
    if (p.y === 9 && !N.ready(s)) once('statue', 'The metronome\'s in bits! It needs four SONG-SHARDS: do, mi, so and ti', 5500);
  },
  belfry(p, once, say, s) {
    const n = Math.round(music(s) * 4);
    if (n === 0 && p.x > 7) once('hush', '(No sound. No colour. Not even your boots. You can be as noisy as you like!)', 6000);
    if (n === 0 && p.x > 30 && p.y > 58) once('rope9', '(A golden bell! Jump up and pull its rope)', 5000);
    if (n === 1 && p.y === 48) once('moths', 'The chalk stairs turned real! But careful: now the moths can hear you, a little', 5500);
    if (n === 3) once('three', 'Hear that? One more bell, and it\'s a whole band', 4500);
  },
  green(p, once) {
    if (p.x > 7 && p.y === 26) once('puff9', 'Jump and land on the powder puff. AH-CHOO! Nobody can see you in the cloud', 6000);
    if (p.x > 15 && p.x < 21 && p.y === 26 && !p.dressed) once('star', 'Only STARS may go in! Put on the wig and bow tie from the peg', 5000);
    if (p.x > 56 && p.x < 61 && p.y === 26) once('poster', 'It\'s Mumbles, singing opera! Duck in front of his poster... there\'s a way through', 5500);
    if (p.x > 66 && p.y === 26) once('duet', 'It\'s Clacksworth. He only wanted a friend to play a duet with! Step on the key that lights up', 7000);
  },
});
const BELL_MADE = ['DONGGG! Red, and a big slow bass 🔔', 'DONGGG! Yellow, and here come the drums 🥁', 'DONGGG! Blue, and somebody\'s playing a tune 🎶', 'DONGGG! Every colour, and the WHOLE band! Even the moths are dancing 🎉'];
const LENS_MADE = { cherry: 'Click! The red star lines up, and there\'s a ladder of starlight 🌟', lemon: 'Click! Two lenses. Up you go again! 🌟', sky: 'Click! Three! Just one more lens 🌟', mint: 'Click! That\'s all four lenses! Now, what can you see from the top? 🔭' };
const NAP_MADE = { cherry: 'Un-squashed! And up grows a ladder of apples 🍎', lemon: 'Un-squashed! Another apple ladder 🍏', sky: 'Un-squashed! Up to the top of the loft 🍏', gate: 'You did it, both of you! The gate\'s open 👯', loft: 'Click, click! The way to the cider loft\'s open 👯', acorn: 'La, la, LAAAA! The golden acorn\'s opening! 🌰' };
const MADE = {
  cherry: 'All the red ones are painted in! 🔴', sky: 'All the blue ones are painted in! 🔵', lemon: 'All the yellow ones are painted in! 🟡', bridge: 'Fold! The paper wall\'s a bridge now', stairs: 'Fold! Up pop some paper steps', tower: 'Fold! More steps, up to the cranes', hat: 'Fold! Down comes the great big wall',
  ruby: 'CLUNK! The red crystals melted away!', mint: 'CLUNK! The green crystals melted away!', gold: 'CLUNK! The gold crystals melted away!',
  attic: 'Crank, crank, crank... a ladder to the roof!', red: 'Down it rolls... and it\'s a red bridge! 🧶', blue: 'Plop! A blue bridge! 🧶', green: 'And a green bridge! 🧶',
  queen: 'BOING! The Queen of Hearts stands up. Climb her! ♥', jack: 'BOING! Up jumps the Jack. Climb him! ♠', bridge: 'Crank, crank, crank... down comes a pencil ladder!',
};
const PIECE = { lid: 'the lid', comb: 'the comb', drum: 'the drum', crank: 'the handle' };
// ---- The Forever Picnic's ----
/** Which part of a big joined-up map you're in, and how far along it. */
const partAt = (s, p) => { const i = s.map.parts.findIndex((v) => p.x >= v.x0 && p.x < v.x1); return [i, i < 0 ? 0 : p.x - s.map.parts[i].x0]; };
Object.assign(TIPS, {
  meadow(p, once, say, s) {
    const [i, x] = partAt(s, p);
    if (i === 0 && x > 4) once('m0', 'Boing on the woolly sheep! Zzzip along the golden rod!', 4500);
    if (i === 1 && x > 2) once('m1', 'Splosh in the red jar, and the red lines turn into steps', 4500);
    if (i === 2 && x > 3) once('m2', 'The big button goes up and down. Hop on!', 4200);
    if (i === 3 && x > 1.5) once('m3', 'Blue drops make you tiny, for tiny doors. Pink makes you big', 4800);
    if (i === 4 && x > 1.5) once('m4', 'RUN into the red sail! Then step into the balloon', 4500);
    if (i === 5 && x > 1.5) once('m5', say('Jump off the golden fork when it SHIMMERS', 'Jump off the golden fork when it SHIMMERS'), 4500);
  },
  doors(p, once, say, s) {
    const i = partAt(s, p)[0]; // one small reminder in every room
    if (i >= 0) once(`d${i}`, ['The Wax Kingdom! 🐝 Down the honey pipe we go', 'The Moonlit Loft! 🌙 Catch a ride on the peg', 'Inside the Whale! 🐋 Bounce, then wheeee down the slide', 'The Wool Basket! 🧶 Push the red ball for a bridge', 'The Crystal Drop! 💧 Get tiny, and squeeze through the bars', 'The Blank Page! ✏️ Splosh in the blue, then hop up the lines', 'The Dream Orchard! 🌳 Stand on 1, then 2. The old you helps!', 'The Cloud Barn! 🐑 Bounce on a sheep and grab the rod', 'The Moon Organ! 🎹 Ride the pipes all the way up'][i], 4600);
  },
  barn(p, once, say) {
    if (p.x > 22 && p.y === 12) once('hole', say('A hole behind the barn! Hold the pink button by the rope to climb down', 'A hole behind the barn! Hold ↓ by the rope to climb down'), 4600);
    if (p.y === 20) once('cellar', 'The root cellar! Shhh, they\'re having a nap', 3600);
    if (p.y === 28 && p.x < 24) once('moss', 'Ooh! The moss lights up wherever you walk', 4000);
    if (p.x > 31 && p.y > 24) once('well', 'An old well! The bubbles in the corner float you up', 4200);
    if (p.x < 26 && p.y > 34) once('quiet', 'Something\'s glowing in the moss...', 3600);
  },
  tea(p, once, say, s) {
    const [i, x] = partAt(s, p);
    if (i === 0 && x > 7) once('t0', 'All your friends are here! Go and say hello', 4200);
    if (i === 1 && x > 3) once('t1', 'Hop in a teacup! Round and round and up you go', 4200);
    if (i === 2) once('t2', 'It\'s the BIGGEST cake. You\'re allowed to climb it', 4000);
    if (i === 3 && x > 2) once('t3', 'Bounce on a moflin, and fly through the hoops!', 4200);
    if (i === 4 && x > 2) once('t4', 'Ride the organ pipe up on to the stage', 4000);
  },
});
/** The lullaby, for the King (note numbers, one every third of a second). */
const TUNE = [4, 2, 4, 7, 4, 2, 4, 7, 5, 4, 2, 0, 2, 4, 0, 0, 4, 5, 7, 7, 5, 4, 5, 8, 7, 5, 4, 2, 0, 2, 0];

/** What the drone choir sings. */
const SONG = [0, 2, 4, 5, 7, 5, 4, 2, 4, 5, 7, 8, 7, 4];

/** $: get an element. status, sound, onWin: the page's. save: how to keep where you are. extra: things
 * to remember for good ({ babies: [maps], letters }), and keep() to do it. */
export function createNestPage({ $, status, sound, onWin, save, extra = { babies: [], letters: false, hexes: false }, keep = () => {}, when = () => true }) {
  const scene = createNestScene();
  const held = new Map(); // who's holding what: a key, or a finger
  const tapped = new Set(); // pressed since the last frame: a quick tap counts, even if it's over before the next one
  const press = (who, k) => { held.set(who, k); if (k !== 'left' && k !== 'right') tapped.add(k); };
  let game = null, fx = null, finger = null; // (Paddle Ants, while he's looking at his watch: the level waits)
  let s = null, map = null, pick = null, leave = null, told = {}, touch = matchMedia('(pointer: coarse)').matches, hudAt = 0, noted = -1, drummed = -1, barred = -1;
  const room = (W, H) => ({ top: W <= 560 ? 112 : 62, bottom: touch && W < H ? 100 : 10 }); // (for the watch)
  const keys = () => Object.fromEntries([...held.values()].map((k) => [k, true]));
  const once = (id, text, ms = 3600) => { if (told[id]) return; told[id] = true; status(text, ms); };

  /** In at a door on the map, if it's open. */
  function knock(i) { if (M.visit(map, i)) return; sound.play('rustle'); const d = map.doors[i]; status(d.babies ? `Shhh, it's a secret! Find ${d.babies} more baby ant${d.babies === 1 ? '' : 's'} to wake it up 🤫` : `${map.place === 'world' ? 'Shhh, it\'s still asleep!' : 'That door\'s still shut!'} Beat level ${d.need} first`, d.babies ? 4200 : 2600); }
  /** Look at the watch, or stop looking. */
  function watch(on = !game) {
    if (on && !(s?.phase === 'play')) return;
    game = on ? newPaddle(Math.min(extra.paddle ?? 0, TRICKS.length - 1)) : null; fx = createFx(); finger = null; held.clear(); tapped.clear(); showTouch();
    sound.play(on ? 'ready' : 'tick'); if (on) { $('waveLine').textContent = 'Paddle Ants!'; $('nextLine').textContent = 'The level\'s waiting for you'; status(touch ? 'Paddle Ants! Slide your finger to move. First to 3 wins' : 'Paddle Ants! ← and → or the mouse to move. First to 3 wins', 4200); } else hud();
  }
  const TOCK = { tock: 'step', tuck: 'step', smash: 'pop', clink: 'tick', bop: 'yip', pop: 'pop', blow: 'rustle', gift: 'harvest', wig: 'giggle', nap: 'giggle', splosh: 'splash', stuck: 'plow', built: 'plant', point: 'ready', won: 'fanfare', lost: 'giggle' };
  function playGame(dt) {
    const hold = { ...keys(), up: keys().up || tapped.has('up') }; tapped.clear(); if (finger != null) { if (hold.left || hold.right) finger = null; else hold.x = finger; }
    for (let i = 0; i < 4; i++) stepPaddle(game, hold, dt / 4); fx.step(dt);
    for (const e of paddleEvents(game)) { fx.show(e); if (TOCK[e.type]) sound.play(e.type === 'point' && e.who === 'him' ? 'sneak' : TOCK[e.type]); if (e.type === 'won' && e.round + 1 > (extra.paddle ?? 0)) { extra.paddle = e.round + 1; keep(); } }
  }
  function showTouch() { $('mapBack').hidden = !map; $('watchBtn').hidden = !s; $('watchBtn').textContent = game ? '✖ Back' : '⌚ Play'; $('watchBtn').classList.toggle('on', Boolean(game)); document.body.classList.toggle('watching', Boolean(game)); $('nestPad').hidden = !s || !touch; if (!$('gumBtn')) return; $('gumBtn').hidden = !s?.map.blasters && !s?.map.cloak; if (s) { $('gumBtn').innerHTML = s.map.cloak ? STAR : GUM; $('gumBtn').ariaLabel = s.map.cloak ? 'Play dead (while you duck)' : 'Bubblegum blaster'; } }
  for (const b of document.querySelectorAll('#nestPad button')) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); press(`f${e.pointerId}`, b.dataset.key); b.classList.add('on'); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, (e) => { held.delete(`f${e.pointerId}`); b.classList.remove('on'); });
    // Slide from one arrow to the other without lifting your thumb.
    b.addEventListener('pointermove', (e) => {
      if (!held.has(`f${e.pointerId}`) || !['left', 'right'].includes(held.get(`f${e.pointerId}`))) return;
      const o = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#nestPad button');
      if (o && ['left', 'right'].includes(o.dataset.key) && o.dataset.key !== held.get(`f${e.pointerId}`)) { for (const q of document.querySelectorAll('#nestPad .walk button')) q.classList.toggle('on', q === o); held.set(`f${e.pointerId}`, o.dataset.key); }
    });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  window.addEventListener('pointerdown', (e) => { if (s && e.pointerType === 'touch' && !touch) { touch = true; showTouch(); } }, { passive: true });
  window.addEventListener('blur', () => held.clear());

  function handle(e) {
    if (SOUND[e.type] && !(s.map.hush && !music(s) && !LOUD.has(e.type))) sound.play(SOUND[e.type]); // (in the belfry, not a sound)
    scene.show(e, s);
    const left = N.CANDIES - N.found(s);
    if (e.type === 'candy') status(left ? `Got one! ${left} more to find` : N.ready(s) || s.map.shards ? (s.map.shards && !N.ready(s) ? 'That\'s all the candy! Now the song-shards' : s.map.pieces ? 'That\'s everything! Take it to the music box in the Throne Room 🎵' : `That's ALL the candy! Now get OUT by the ${s.map.queen ? 'Queen\'s ' : ''}fizz chute!`) : `That's all the candy! Now find ${s.map.pieces.length - N.pieces(s)} more of the music box`, left ? 2000 : 6000);
    if (e.kind === 'amber') status(e.type === 'key' ? 'The Wax-Melt Lantern! It melts amber doors 🔥' : e.type === 'door' ? 'Drip, drip... the amber melted!' : 'It\'s solid amber! You need the Wax-Melt Lantern to melt it', 3200);
    else if (e.kind === 'pearl' || e.kind === 'rosy') { if (e.type === 'pearlIn') status(`Clonk! The ${e.kind === 'pearl' ? 'white' : 'pink'} shell door is open!`, 3000); else if (e.type === 'locked') status(`This door opens with a ${e.kind === 'pearl' ? 'white' : 'pink'} pearl. Find the valve that sends one!`, 3200); }
    else if (e.type === 'key') status(`A ${e.kind} key! It opens the ${e.kind} door`, 3000);
    else if (e.type === 'door') status(`The ${e.kind} door is open!`, 2000);
    else if (e.type === 'locked') status(`This door needs the ${e.kind} key 🗝️`, 2600);
    if (e.type === 'notYet' && s.map.shards && e.pieces) status(`${s.map.feast ? 'The hatch' : 'The metronome'} needs ${[e.left && `${e.left} more ${e.left === 1 ? 'candy' : 'candies'}`, `${e.pieces} more ${s.map.feast ? 'script-stone' : 'song-shard'}${e.pieces === 1 ? '' : 's'}`].filter(Boolean).join(' and ')}`, 3400);
    else if (e.type === 'notYet' && s.map.pieces) status(`The music box! It needs ${[e.left && `${e.left} more ${e.left === 1 ? 'candy' : 'candies'}`, e.pieces && `${e.pieces} more ${e.pieces === 1 ? 'bit' : 'bits'}`].filter(Boolean).join(' and ')}`, 3400);
    else if (e.type === 'notYet') status(`This is the way out! ${e.left} more ${e.left === 1 ? 'candy' : 'candies'} to find first`, 3000);
    if (e.type === 'noPogo') status('Pogos don\'t work in the syrup! Swim out first', 2200);
    if (e.type === 'lantern') status('Lantern lit! You\'re safe in its glow', 2200);
    if (e.type === 'caught') status(e.by === 'rubber' ? 'Squeak! You got a bit rubbed out. Back you float. You keep everything' : e.by === 'lamp' ? 'The lamplight found you! Back you float. You keep everything' : e.by === 'king' ? 'The King saw you! Back you float. You keep everything' : e.by === 'monster' ? 'Gulp! …Ptooey! He doesn\'t like farmers. Back you float' : e.by === 'queen' && s.map.queen.kitten ? 'Pat, pat! She only wants to play. Back you float. You keep everything' : e.by === 'queen' && s.map.queen.dragon ? 'She saw you, and blew you a smoke ring! Back you float. You keep everything' : e.by === 'queen' ? 'The Queen saw you! Back you float. You keep all your candy' : e.by === 'beam' ? 'Bonk! Duck under the stripy beams (hold down)' : e.by === 'crash' ? 'Crash! Jump into the other cart before the rails run out' : s.map.look === 'brig' ? 'Shhh! They popped you back outside, very politely. You keep all your candy' : 'Caught! Back you float. You keep all your candy', 2600);
    if (e.type === 'made') status(e.how === 'dryer' ? 'VRRRR! The paint\'s dry. It\'s a staircase! 💨' : (e.how === 'bell' && BELL_MADE[Math.round(music(s) * 4) - 1]) || (e.how === 'duet' && 'A real duet! And up pops a staircase of music 🎹') || (s.map.lenses && LENS_MADE[e.kind]) || (s.map.nap && NAP_MADE[e.kind]) || (MADE[e.kind] ?? 'You did it!'), 3600);
    if (e.type === 'rubber') status('RUN! 🩷 Here comes the giant rubber!', 2600);
    if (e.type === 'ting') status(['Doooong! All the cups float to LOW 🫖', 'Diiing! All the cups float to MIDDLE 🫖', 'Ting! All the cups float to HIGH 🫖'][e.n], 2400);
    if (e.type === 'twang') once('twang', 'TWANGGG! Right on the shimmer', 2000);
    if (e.type === 'dull') once('dull', 'Tunk. Just a jump! Wait for the SHIMMER', 3000);
    if (e.type === 'weight') status(e.to < 1 ? 'Tick...... tock...... Nice and slow 🐌' : 'Tick, tock, tick, tock! Full speed ⏰', 2400);
    if (e.type === 'shard' && s.map.feast) status(N.pieces(s) < 4 ? `A script-stone! ${{ ant: 'That\'s ant writing', bee: 'That\'s bee writing', flag: 'Those are pirate flags', tune: 'That\'s a tune' }[e.kind]}. ${4 - N.pieces(s)} to go` : 'Four stones, four old scripts. The hatch is CLICKING! 🥒', 3200);
    else if (e.type === 'shard') status(N.pieces(s) < 4 ? `A song-shard! It sings "${e.kind}". ${4 - N.pieces(s)} to go` : 'Do, mi, so, ti! That\'s all four song-shards 🎵', 3200);
    if (e.type === 'poof') once('poof', 'Poof! Go on, while they\'re sneezing', 2600);
    if (e.type === 'yours' && e.n < e.of) status(['', 'He\'s smiling! ♪', 'Lovely! ♫', 'Keep going! ♪', 'He\'s got a tear in his eye ♫', 'One more! ♪'][e.n], 1800);
    if (e.type === 'nearly') status('Nearly! Look for the key that\'s lit up', 2000);
    if (e.type === 'toot' || e.type === 'pipe') sound.note?.(DO[e.n], { dur: 0.3, type: 'square', vol: e.type === 'toot' ? 0.05 : 0.018 });
    if (e.type === 'his' || e.type === 'yours') sound.note?.(DO[e.key * 2], { dur: 0.45, type: e.type === 'his' ? 'sawtooth' : 'triangle', vol: e.type === 'his' ? 0.04 : 0.16 });
    if (e.type === 'pad') once('pad', 'Click! Wait a moment... now run to the other one', 3000);
    if (e.type === 'lullaby') status('Hush... everybody\'s asleep. Moonbeams and clouds are ON 🌙', 2800);
    if (e.type === 'alarm') status('BRRRING! Everybody\'s awake. Biscuits are ON 🍪', 2800);
    if (e.type === 'note') status(e.right ? e.n < e.of ? `♪ Lovely! Now stone ${e.n + 1}` : '♪ That\'s the whole tune!' : 'It wants to go 1, 2, 3. Start with stone 1', 2600);
    if (e.type === 'phew') once('phewed', 'Phew! It\'s rolled away', 2200);
    if (e.type === 'noKey') status('A wind-up box! It needs a gold key to turn it 🗝️', 3000);
    if (e.type === 'tumble') once(`tumble${e.kind}`, e.kind === 'fire' ? 'Toasty trousers! You\'re all right. Wait till the fire goes down' : e.kind === 'cuckoo' ? 'Cuckoo! You\'re all right. Duck for the next one!' : e.kind === 'swing' ? 'Bonk! You\'re all right. Get on top of it, or run past' : 'Oof! You\'re all right. Jump over the next one!', 2800);
    if (e.type === 'hopOn') once('hopOn', 'Boing! Right on top', 1800);
    if (e.type === 'music') status('Everybody DANCE! 🎶 Go, go, go!', 2600);
    if (e.type === 'clerk') status('You found the lost postal clerk! He\'s been in here since Tuesday', 4200);
    if (e.type === 'spotted') once('spotted', s.map.look === 'brig' ? 'SHHH! He thinks you\'ll spoil it! Run, or get in a barrel!' : s.map.night || s.map.wet ? `It saw you! Run away, or duck behind ${HIDE[s.map.look]}!` : 'It saw you! Run away, or hide behind a mushroom!');
    if (e.type === 'woke') once('woke', 'You woke it up! Tiptoe past sleepers (hold down)');
    if (e.type === 'clonk') once('clonk', 'Clonk! Helmets are too hard to bop. Sneak past!');
    if (e.type === 'bonk') once('bonk', 'Bop! That one\'s dizzy for a bit', 2000);
    if (e.type === 'hide') once('hide', 'Nobody can see you here!', 2000);
    if (e.type === 'stir') once('stir', 'Shhh! Crackers crunch. Tiptoe! (hold down)');
    if (e.type === 'queen') status(s.map.queen.kitten ? 'She\'s waking up! She\'ll want to PLAY. HIDE!' : s.map.queen.king ? 'He\'s opening his eyes! HIDE!' : 'She\'s waking up! HIDE!', 2200);
    if (e.type === 'queenSleeps') status(s.map.queen.kitten ? 'Phew. She\'s curled up again' : s.map.queen.king ? 'Phew. He\'s shut his eyes' : 'Phew. She\'s asleep again', 1800);
    if (e.type === 'dressed') once('dressed', s.map.costume === 'clown' ? 'HONK! You\'re a clown! Walk right past them. Jump, and your nose falls off' : s.map.costume === 'star' ? 'What a STAR! Walk right past them. Jump, and your wig falls off' : s.map.costume === 'barrel' ? 'You\'re a barrel! Walk when nobody\'s looking, and stand still when they are' : s.map.choir ? 'Bzzz! You\'re a bee now! Move while they SING, and stand still when they stop' : s.map.costume ? 'You\'re three ants in a coat! Walk right past them. Jump, and it falls off' : 'You\'re an ant now! March slowly right past them. Jump, and it falls off', 5000);
    if (e.type === 'undressed') once('undressed', s.map.costume === 'clown' ? 'Oops, your red nose fell off! There are more on the pegs' : s.map.costume === 'star' ? 'Oops, there goes the wig! There are more on the pegs' : s.map.costume === 'barrel' ? 'Out you pop! There are more barrels about' : s.map.choir ? 'You hummed off the beat! There are more masks on the pegs' : 'Oops, the costume fell off! There are more on the pegs', 3000);
    if (e.type === 'antsOnly') status(s.map.costume === 'clown' ? 'CLOWNS ONLY! Find a red nose to get in 🤡' : s.map.costume === 'star' ? 'STARS ONLY! Find a wig and a bow tie to get in 🎩' : s.map.choir ? 'Choir bees only! Find a Buzz-Mask to get in 🐝' : 'Ants only! Find a costume to get in 🐜', 2800);
    if (e.type === 'hmm') once('hmm', s.map.costume === 'barrel' ? 'Stand still! Barrels don\'t walk' : s.map.choir ? 'Shhh! The song stopped. Stand still!' : 'Teachers are clever! Keep marching while they look at you', 4000);
    if (e.type === 'lever') { const q = NIGHT_LEVERS[s.map.look]; status((q ? q[e.kind] ?? q.red : LEVERS[e.kind])[e.on], 3200); }
    if (e.type === 'faint') once('faint', 'You\'re playing dead! They look right past you. Walk or jump to get up', 4500);
    if (e.type === 'duckFirst') status(touch ? 'Hold the down button, then tap the star to play dead' : 'Hold ↓, then press F to play dead', 2600);
    if (e.type === 'glare') once('glare', 'The light\'s on you! Get out of it, quick!', 2600);
    if (e.type === 'aboard') { if (s.map.zips) once('aboard', touch ? 'Wheee! Hold the down button to tuck up under the aprons' : 'Wheee! Hold ↓ to tuck up under the aprons', 4500); else if (s.map.tracks[e.track].crash) status('These rails are broken! When the other cart comes, JUMP ahead into it!', 4500); else once('aboard', 'Hold on! Duck under stripy beams, and jump for candy', 4000); }
    if (e.type === 'out') { $('watchBtn').hidden = true; if (s.map.pieces) status('Shhh… listen… 🎵', 4200); else if (s.map.ending) status(s.map.ending === 'hatch' ? 'Click. Click. Click. CLICK... 🥒' : s.map.ending === 'sunrise' ? 'Here comes the sun! Everybody DANCE! ☀️' : s.map.ending === 'duet' ? 'Shall we? One, two, three... 🎹' : s.map.ending === 'musicbox' ? 'Look down there... what IS that? 🔭' : s.map.ending === 'grandpa' ? 'No baddie at all! Just a warm little room 🍯' : s.map.ending === 'clock' ? 'You made it to the corner. But... listen. Tick, tock... 🕰️' : s.map.ending === 'tear' ? 'Hold on to your haaaaat! 🫖' : s.map.ending === 'party' ? 'Quick, everybody hide! He\'s coming! 🎉' : 'Up you come! What a morning 🌅', 4000); else if (s.map.window) status('It\'s the Burglar! What\'s that, out in the fog? 👀', 5000); else status('Wheeeeee!', 2600); }
    if (e.type === 'secret') status('A SECRET ROOM! 🤫', 3000);
    if (e.type === 'baby') { const fresh = !extra.babies.includes(s.which); if (fresh) { extra.babies.push(s.which); keep(); } const n = extra.babies.length; const next = SECRETS.map((i) => PLACES[i].babies).find((q) => q >= n); status(fresh && n === next ? `${n} baby ants! Something's waking up on the world map... 🤫` : fresh && next ? `You found a lost baby ant! ${next - n} more, and a secret wakes up 🤫` : 'You found a lost baby ant! It\'s coming with you', fresh && next ? 5200 : 3600); }
    if (e.type === 'piece') status(N.pieces(s) < s.map.pieces.length ? `You found ${PIECE[e.kind]} of the music box! ${s.map.pieces.length - N.pieces(s)} to go` : 'That\'s the whole music box! 🎵', 3200);
    if (e.type === 'blaster') status(`Bubblegum! ${N.SHOTS} shots`, 2000);
    if (e.type === 'gummed') once('gummed', 'Stuck fast! Go, go, go!', 2000);
    if (e.type === 'noGum') status('No bubblegum left. Look for another blaster', 2000);
    if (e.type === 'monster') once('monster', 'It\'s Mumbles! Swim away. He forgets things quickly', 4000);
    if (['candy', 'key', 'shard', 'made', 'door', 'lantern', 'caught', 'cube', 'lever', 'piece', 'baby', 'secret', 'blaster', 'gummed'].includes(e.type)) save(N.saveOf(s));
    if (e.type === 'win') { save(null); onWin(N.summary(s)); }
  }
  /** First-time tips, when you get to the thing they're about. */
  function tips() {
    if (s.t > 40 && !extra.watchTold && N.found(s)) { extra.watchTold = true; keep(); status(touch ? 'Want a break? Tap ⌚ to play Paddle Ants on your watch!' : 'Want a break? Press G to play Paddle Ants on your watch! ⌚', 5000); }
    const p = s.me, say = (t, m) => (touch ? t : m);
    if (s.t > 0.6) once('start', s.map.start ?? 'Ants steal, farmers sneak! Find all 10 candies 🍬', 3600);
    if (s.t > 4.6 && N.found(s) === 0) once('move', say('Tap the arrows to walk, and the pink button to jump', 'Arrow keys to walk, Space to jump'), 3400);
    (s.map.den ? denTips : TIPS[s.map.look])(p, once, say, s);
    const [ax, ay] = s.map.alphabet ?? [-99, 0];
    if (Math.abs(p.x - ax) < 4.5 && Math.abs(p.y - 2 - ay) < 4 && s.map.hexes) { scene.hexes = true; if (!extra.hexes) { extra.hexes = true; keep(); status('Bee Hex-Script! Now you can work out what their signs say', 5000); } }
    else if (Math.abs(p.x - ax) < 4.5 && Math.abs(p.y - 2 - ay) < 4) { scene.letters = true; if (!extra.letters) { extra.letters = true; keep(); status('Ant writing! Now you can work out what their signs say', 5000); } }
  }
  function hud() {
    $('candies').textContent = N.found(s); $('candyWord').textContent = `OF ${N.CANDIES}`;
    $('sugar').textContent = s.cubes.filter((c) => c.got).length; $('sugarWord').textContent = 'SUGAR';
    $('capStat').hidden = $('spinL').hidden = $('spinR').hidden = true;
    const have = s.keys.filter((k) => k.got && !s.map.pieces?.includes(k.kind) && s.doors.some((d) => d.kind === k.kind && !d.open)).map((k) => (k.kind === 'amber' ? 'Wax-Melt Lantern' : `${k.kind} key`));
    const room = s.me.bubble ? null : N.roomAt(s, s.me.x, s.me.y);
    if (room) $('waveLine').textContent = room[4];
    $('nextLine').dataset.line = 'nest'; $('nextLine').textContent = s.me.faint ? 'Playing dead... 🤫' : s.map.choir && s.me.dressed ? (N.loud(s) ? 'La la laaa! MOVE! 🎶' : 'Shhh... stand still! 🤫') : have.length ? `You have the ${have.join(' and the ')} 🗝️` : s.map.choir ? 'Find a Buzz-Mask 🐝' : N.loud(s) ? 'BOOM BOOM! Nobody can hear you 🥁' : s.gum ? `Bubblegum: ${s.gum}${touch ? '' : ' (press C)'}` : s.map.hush && music(s) < 1 ? `Bells: ${Math.round(music(s) * 4)} of 4 🔔` : s.map.shards && N.pieces(s) < 4 ? `Song-shards: ${N.pieces(s)} of 4 🎵` : s.map.pieces && !N.ready(s) ? `Music box: ${N.pieces(s)} of ${s.map.pieces.length} 🎵` : s.me.dressed ? (s.map.costume === 'barrel' ? (s.ants.some((a) => a.see > 0.05) ? 'Freeze! You\'re a barrel 🛢️' : 'You\'re a barrel. Tiptoe... 🛢️') : s.map.costume === 'star' ? 'You\'re a STAR 🌟' : 'You\'re dressed as an ant 🐜') : 'Find all the candy, then get out';
  }

  return {
    scene, watch,
    get watching() { return Boolean(game); },
    get game() { return game; },
    /** Where his finger (or the mouse) is, for the bat on the watch. */
    point(W, H, x) { const c = courtAt(W, H, room(W, H)); finger = (x - c.x) / c.k; },
    get on() { return Boolean(s || map); },
    get state() { return s; },
    /** which: the map. number: its level, for the top of the page. */
    start(saved, number, which = 0) {
      map = null; scene.babies = extra.babies.length; scene.letters = extra.letters; scene.hexes = extra.hexes;
      s = N.newNest(saved, which); game = null; told = {}; held.clear(); tapped.clear();
      scene.reset(); showTouch();
      document.body.classList.add('nest'); $('dock').hidden = true;
      $('lvlName').textContent = `${number}. ${s.map.name}`;
      hud();
      if (N.found(s)) { told.start = told.move = true; status(`Welcome back! ${N.CANDIES - N.found(s)} more to find`, 3000); }
    },
    /**
     * A walk-around map. doors: [{ name, stars, open, baby, need }] (need: the level to beat first). at: which he's by.
     * place: which one of world.js's places, or 'world'. go: what to do with the one picked. back: the way out of it.
     */
    openMap({ doors, at, place, title, babies }, go, back) {
      s = null; game = null; map = M.newMap(doors, at, place); pick = go; leave = back; held.clear(); showTouch();
      document.body.classList.add('nest'); $('dock').hidden = true;
      const word = place === 'world' ? 'place' : 'door';
      $('lvlName').textContent = title; $('waveLine').textContent = touch ? `Tap a ${word} to go in` : 'Arrows to walk, Space to go in'; $('nextLine').dataset.line = 'nest'; $('nextLine').textContent = '';
      $('capStat').hidden = $('spinL').hidden = $('spinR').hidden = true;
      $('mapBack').textContent = place === 'world' ? '📋 Levels' : '🌍 World map';
      $('candies').textContent = doors.reduce((n, d) => n + d.stars, 0); $('candyWord').textContent = 'STARS'; $('sugar').textContent = babies; $('sugarWord').textContent = 'BABIES';
    },
    get map() { return map; },
    /** A tap on the map. */
    tap(W, H, x, y) { const i = map ? M.doorAt(W, H, x, y, map) : -1; if (i >= 0) knock(i); },
    /** Out of a place to the world map, or out of that to the list. */
    back() { if (map) leave(); },
    stop() { s = null; map = null; game = null; held.clear(); showTouch(); document.body.classList.remove('nest'); $('dock').hidden = false; },
    /** Back to the last lantern, any time you like. */
    goBack() { if (game) { watch(false); return; } if (s?.phase === 'play' && !s.me.bubble) { N.goBack(s); status('Back to the last lantern!', 1600); } },
    key(e, down) {
      if (!down) return held.delete(e.code); // (by where the key is: its letter can change while it's held)
      const k = KEYS[e.key];
      if (map) {
        if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) knock(map.to ?? map.at); return true; }
        if (e.key === 'Escape') { if (!e.repeat) leave(); return true; }
        const way = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k];
        if (way && M.push(map, ...way, M.layoutFor(innerWidth, innerHeight, map))) sound.play('step');
        return Boolean(way);
      }
      if (s && !e.repeat && when() && (e.key === 'g' || e.key === 'G' || (game && e.key === 'Escape'))) { watch(); return true; }
      if (!k) return false;
      if (!e.repeat) press(e.code, k);
      return true;
    },
    frame(ctx, W, H, now, dt, paused) {
      if (map) {
        const i = paused ? null : M.walk(map, dt, M.layoutFor(W, H, map));
        M.drawMap(ctx, map, W, H, now / 1000, WALLS);
        if (i != null) { sound.play('plow'); pick(i); }
        return;
      }
      if (paused) tapped.clear();
      if (game) {
        if (!paused) playGame(dt);
        scene.draw(ctx, s, W, H, now / 1000, 0, { top: W <= 560 ? 110 : 60, bottom: touch ? (W < H ? 170 : 40) : 10 });
        drawWatch(ctx, game, W, H, now / 1000, room(W, H), extra.paddle ?? 0, fx);
        return;
      }
      if (!paused && s.phase !== 'won') {
        const n = Math.max(tapped.size ? 3 : 1, Math.round(dt / (1 / 120))), holding = keys(), taps = [...tapped]; tapped.clear();
        // (a tap is let go first, then pressed: so it's a new press, even if it was down a moment ago)
        const up = { ...holding, ...Object.fromEntries(taps.map((k) => [k, false])) }, down = { ...holding, ...Object.fromEntries(taps.map((k) => [k, true])) };
        for (let i = 0; i < n; i++) N.step(s, taps.length && i < 2 ? (i ? down : up) : holding, dt / n);
        for (const e of N.takeEvents(s)) handle(e);
        tips();
        // The King's lullaby, and the band's big drums.
        const note = s.phase === 'out' && (s.map.pieces || s.map.ending === 'sunrise') ? Math.floor(s.outT / 0.33) : -1;
        if (note > noted && TUNE[note] != null) sound.play(`note${TUNE[note]}`);
        if (!s.map.choir) noted = note;
        const sung = s.map.choir && N.loud(s) ? Math.floor(s.t / 0.36) : -1;
        if (sung > noted && s.phase === 'play') { sound.play(`note${SONG[sung % SONG.length]}`); }
        if (s.map.choir) noted = sung;
        const beat = N.loud(s) && s.ants.some((a) => a.kind === 'band' && Math.hypot(a.x - s.me.x, a.y - s.me.y) < 22) ? Math.floor(s.t / 0.42) : -1;
        if (beat > drummed && s.phase === 'play') sound.play(beat % 4 === 3 ? 'pop' : 'step');
        drummed = beat;
        // The belfry's band: every bell you ring brings an instrument back.
        const band = s.map.hush && s.phase === 'play' ? Math.round(music(s) * 4) : 0, bar = band ? Math.floor(s.t / 0.28) : -1;
        if (bar > barred && sound.note) {
          const i = bar % 16;
          if (i % 4 === 0) sound.note([98, 131, 147, 98][i / 4], { dur: 0.5, type: 'triangle', vol: 0.13 });
          if (band > 1) sound.note(i % 4 === 2 ? 230 : 80, { dur: 0.07, type: 'sine', vol: i % 2 ? 0.05 : 0.16, slide: 0.5 });
          if (band > 2 && BELLS[i]) sound.note(BELLS[i], { dur: 0.25, type: 'triangle', vol: 0.09 });
          if (band > 3) { sound.note((BELLS[i] || 392) * 1.5, { dur: 0.16, type: 'square', vol: 0.02 }); if (i % 8 === 0) sound.note(1568, { dur: 0.6, type: 'sine', vol: 0.05 }); }
        }
        barred = bar;
        if (now - hudAt > 120) { hudAt = now; hud(); }
      }
      scene.draw(ctx, s, W, H, now / 1000, paused ? 0 : dt, { top: W <= 560 ? 110 : 60, bottom: touch ? (W < H ? 170 : 40) : 10 });
    },
  };
}
