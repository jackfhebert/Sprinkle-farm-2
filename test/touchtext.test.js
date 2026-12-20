// Touch-screen wording for the mini games' tips.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { touchText } from '../js/touchtext.js';

test('touch wording: taps, swipes and the on-screen buttons instead of mouse and keys', () => {
  const cases = [
    ['Click to launch the jawbreaker!', 'Tap to launch the jawbreaker!'],
    ['Watch and listen, then click the clouds the same!', 'Watch and listen, then tap the clouds the same!'],
    ['Click (or press Space) just as the bunny lands!', 'Tap just as the bunny lands!'],
    ['Aim with the mouse, click to shoot!', 'Drag to aim, let go to shoot!'],
    ['Move the mouse to steer the bear!', 'Move your finger to steer the bear!'],
    ['Press an arrow key to hop!', 'Swipe to hop!'],
    ['Arrow keys to run. Eat all the crumbs!', 'Swipe to run. Eat all the crumbs!'],
    ['Hop across to the veggies! Arrow keys.', 'Hop across to the veggies! Swipe to hop.'],
    ['Arrows to walk and climb, Space to jump!', 'Use the buttons to walk, climb and jump!'],
    ['Space to jump over the gumballs!', 'Tap Jump to jump over the gumballs!'],
    ['A pepper flower! Right click (or X) to sneeze.', 'A pepper flower! Tap Achoo! to sneeze.'],
    ['Move to steer, click to turn, right click to drop!', 'Tap a column to steer, tap the pipe to turn it, then Drop!'],
    ['Hold Space, let go to launch!', 'Hold, then let go to launch!'],
  ];
  for (const [from, to] of cases) assert.equal(touchText(from), to, from);
});

test('touch wording leaves other tips alone, and is settled after one pass', () => {
  for (const s of ['Hold to flap up, let go to glide!', 'Swipe to run!', 'Everything! Good luck, little mouse!', 'Snow, Sea, Space', '']) {
    assert.equal(touchText(s), s);
  }
  const once = touchText('Click a pipe to turn it!');
  assert.equal(touchText(once), once);
});
