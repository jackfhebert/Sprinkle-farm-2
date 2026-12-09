# Sprinkle Farm

A candy-themed farming game for kids, played in the browser. Plow the grass,
plant candy crops, harvest them for gold, and grow your farm into a chain of
shaped islands, from a heart to a Candy Castle. Scare off foxes and the
shadowy burglar, and keep the blackberry brambles from taking over.

**Status:** v2 is being built. v1 was a one-off prototype; this repo is its
rebuild as a proper project.

## Try it

Live at **https://jackfhebert.github.io/Sprinkle-farm-2/**, published from
`main`.

- **Play** (`play.html`): the game. For now it's a faithful rebuild of v1
  (milestone M1), so it plays like the original, Revolution and all. The v2
  changes arrive in later milestones (see the PRD).
- **Art lab** (`art-lab.html`): the v2 art style, every crop at every growth
  stage, the characters, and the farm growing island by island.

## Run locally

No build step: it's plain HTML, CSS and JavaScript modules. Serve the folder
with any static server, for example:

```
npx serve .
```

then open the address it prints and go to `/play.html` or `/art-lab.html`.

## Test

```
npm test
```

Runs the unit tests with Node's built-in test runner (Node 20 or newer).
They lock in the game rules (v1's formulas, unlocks, raiders, helpers),
cover the farm-growth rules, and check that every drawing runs cleanly
against a fake canvas. Tests also run automatically on every push and pull
request.

## Project layout

```
index.html           landing page
play.html            the game
art-lab.html         art lab
js/version.js        APP_VERSION, shown on screen
js/v1/               the v1 port: rules.js (pure rules), view.js (layout and
                     hit-testing), render.js + crop-art.js (v1 drawings),
                     main.js (loop, input, HUD)
js/farmgrowth.js     island farm layout and growth (pure)
js/art/              all art, drawn in code
test/                unit tests
docs/PRD-v1.md       what v1 was (retrospective)
docs/PRD-v2.md       what v2 will be
```

## Contributing

See [CLAUDE.md](CLAUDE.md) for the working rules (also used by Claude Code):
feature branches and pull requests, `npm test` before committing, and an
`APP_VERSION` bump with every behaviour change.
