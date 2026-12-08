# Sprinkle Farm

A candy-themed farming game for kids, played in the browser. Plow the grass,
plant candy crops, harvest them for gold, and grow your farm into a chain of
shaped islands, from a heart to a Candy Castle. Scare off foxes and the
shadowy burglar, and keep the blackberry brambles from taking over.

**Status:** v2 is being built. v1 was a one-off prototype; this repo is its
rebuild as a proper project.

## Try it

- **Art lab** (`art-lab.html`): the v2 art style, every crop at every growth
  stage, the characters, and the farm growing island by island.
- The playable v2 game is coming in later milestones (see the PRD).

Once GitHub Pages is on, both are published from `main`.

## Run locally

No build step: it's plain HTML, CSS and JavaScript modules. Serve the folder
with any static server, for example:

```
npx serve .
```

then open the address it prints and go to `/art-lab.html`.

## Test

```
npm test
```

Runs the unit tests with Node's built-in test runner (Node 20 or newer).
They cover the farm-growth rules and check that every drawing runs cleanly
against a fake canvas. Tests also run automatically on every push and pull
request.

## Project layout

```
index.html           landing page
art-lab.html         art lab
js/version.js        APP_VERSION, shown on screen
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
