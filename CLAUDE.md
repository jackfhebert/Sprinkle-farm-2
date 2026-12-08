# Instructions for Claude Code in this repo

- **Never push to `main`.** Work on a feature branch, push it, and open a pull
  request for the owner to merge. Don't merge or push to `main` unless asked in
  the current session; approval from an earlier session doesn't carry over.
- **`npm test` is the default check.** Run it before every commit. Don't run
  real-browser checks (Playwright/Puppeteer/etc.) inside an agent sandbox;
  ask first if a change genuinely needs browser verification.
- **Bump `APP_VERSION`** (`js/version.js`, shown on screen) in the same commit
  as any fix or feature, so a deploy can be checked from the running page.
  Small fix → bump the last number. New feature → bump the middle number and
  reset the last to 0. Pre-launch versions stay at 0.x; the v2 launch sets
  2.0.0. Doc-only, test-only or other no-behaviour changes don't need a bump.
- **Keep changes scoped** to what was asked. Don't rewrite the PRDs or other
  docs to "fix" inconsistencies you notice; flag them and ask first.
- **Art is drawn in code** (`js/art/`). Follow the style guide in
  `docs/PRD-v2.md` §8.0: palette colours only, light from the top-left,
  darker-shade outlines, soft shadows. Check new art in `art-lab.html`.
- **Game rules live in pure modules** (no DOM) so they can be unit-tested;
  rendering and input stay thin layers on top.
- This is a game for young kids: no fail states that wipe progress, short
  readable labels, and nothing scary.
