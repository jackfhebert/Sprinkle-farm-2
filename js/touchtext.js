// Phone and tablet wording for the mini games' tips. The games write their
// hints and status lines for a mouse and keyboard ("Click…", "Press an arrow
// key…"); on a touch screen this swaps those words for taps, swipes and the
// on-screen buttons. Pure rewrite rules plus a tiny installer.

/** [pattern, replacement], tried in order. Each leaves already-touch text alone. */
export const TOUCH_RULES = [
  [/Click \(or press Space\) just as/g, 'Tap just as'],
  [/Right click \(or X\) to sneeze/g, 'Tap Achoo! to sneeze'],
  [/\(right click\)/g, '(tap Achoo!)'],
  [/Move to steer, click to turn, right click to drop!/g, 'Tap a column to steer, tap the pipe to turn it, then Drop!'],
  [/Aim with the mouse[,.] [Cc]lick to shoot!/g, 'Drag to aim, let go to shoot!'],
  [/Move the mouse/g, 'Move your finger'],
  [/Press an arrow key to/g, 'Swipe to'],
  [/Arrow keys to (\w+)/g, 'Swipe to $1'],
  [/! Arrow keys\./g, '! Swipe to hop.'],
  [/Arrows to walk and climb, Space to jump!/g, 'Use the buttons to walk, climb and jump!'],
  [/Space to (jump|hop)/g, 'Tap Jump to $1'],
  [/Hold Space, let go to launch!/g, 'Hold, then let go to launch!'],
  [/Pour! \(Space\)/g, 'Pour!'],
  [/Paused\. Press Space to go on/g, 'Paused'],
  [/\bClick\b/g, 'Tap'],
  [/\bclick\b/g, 'tap'],
];

/** The touch-screen version of a tip. */
export function touchText(text) {
  return TOUCH_RULES.reduce((s, [re, to]) => s.replace(re, to), String(text ?? ''));
}

/** On a touch screen, keep these elements' text in touch wording as the game changes it. */
export function installTouchText(ids = ['hint', 'status']) {
  if (typeof document === 'undefined' || !globalThis.matchMedia?.('(pointer: coarse)').matches) return;
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    const fix = () => {
      const to = touchText(el.textContent);
      if (to !== el.textContent) el.textContent = to;
    };
    fix();
    new MutationObserver(fix).observe(el, { childList: true, characterData: true, subtree: true });
  }
}
