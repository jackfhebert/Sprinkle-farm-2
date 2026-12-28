# Sprinkle Farm — v2 PRD

**Status:** Milestones M0–M5 are built and live (version 0.22.2, December
2026). Features added after the original plan are in §12, and what's next is
in §13. The sections below were the plan; where the build differs, a
**Built:** note says how.
**Baseline:** [PRD-v1.md](PRD-v1.md) describes the shipped game. Anything not
changed here keeps its v1 behaviour.

---

## 1. Why v2

v1 is a fun toy that was produced as a one-off AI Studio export: a single
minified bundle, no source repo, no saves, and flat 2D graphics. v2 has four
themes:

1. **Make it a real project.** Normal GitHub repo, readable source, tests,
   repeatable deploys.
2. **Make it prettier.** An angled, top-down "2.5D" look with depth, so
   growing crops become the visual centrepiece.
3. **Make it kinder and a little richer.** Remove the Revolution, let helpers
   fight foxes, and add a *small* amount of new mechanics.
4. **Make the farm grow continuously.** Replace manual level selection with a
   single farm that grows outward into shapes.

## 2. Audience & principles

The players are two kids, **7 and 10**, on the **home computer's browser**
(mouse and keyboard first; touch is secondary).

Design principles, in priority order:

- **No losing.** Nothing wipes progress. Threats cost a crop or two at most.
- **Readable at a glance.** Big buttons, short labels, icons alongside words,
  and numbers shortened (1.2K, 3.4M), so a 7-year-old can play without
  reading help.
- **Every click feels good.** Visible, satisfying feedback for plow, plant,
  harvest and blast.
- **Simple rules, long tail.** New mechanics must be explainable in one
  sentence.
- **Kid requests are requirements.** The farmer keeps the **hat and pipe**.
  Helpers **candy-blast foxes**. **No Revolution.**

## 3. Goals & non-goals

### Goals

- G1. Repo and tooling that any contributor (human or agent) can clone, run,
  test and deploy.
- G2. Fix the v1 bugs and gaps listed in §5.
- G3. A 2.5D angled renderer with depth, shadows and animated crop growth.
- G4. Helpers defend the farm.
- G5. Continuous farm growth through a sequence of shapes.
- G6. Progress is saved automatically.

### Non-goals (v2)

- Real 3D / WebGL engine, 3D models, free camera rotation.
- Accounts, cloud saves, leaderboards, multiplayer, ads or purchases.
- Mobile-first design (it should *work* on a tablet, but isn't optimised for one).
- Day/night cycles, weather, seasons. (**Built anyway, in small ways:**
  helpers sleep at night and the Fox Round-Up has night, rainy, snowy, windy and foggy rounds;
  see §12.)

---

## 4. Workstream A — Repo & engineering cleanup

### A1. Repository

- Readable, unminified source checked in. **No framework and no build step:**
  plain HTML, CSS and ES-module JavaScript, the same approach as Memory-game.
  v1's React/Tailwind/framer-motion stack is dropped; the game is almost all
  canvas, and the HUD is a handful of buttons.
- Standard files: `README.md` (what it is, how to run and test it),
  `CLAUDE.md` (agent rules: never push to `main`, bump `APP_VERSION`, keep
  changes scoped, same as Memory-game), `.gitignore`, `LICENSE` (choice in
  §11), `docs/` (PRDs, design notes).
- **Built:** the layout ended up as `js/game/` (rules, save, render, HUD),
  `js/art/`, `js/farmgrowth.js` and one folder per side game; see the
  README's Project layout. No `LICENSE` file yet (§11).
- Suggested layout:

  ```
  index.html
  css/style.css
  js/
    main.js        – boot, game loop, input wiring
    state.js       – game state shape, new-game, save/load (localStorage)
    sim.js         – pure tick(state, dt) → state: growth, helpers, threats
    economy.js     – costs, crop table, unlock rules
    farmgrowth.js  – shape sequence and land expansion (§7)
    render/        – camera, tiles, crops, characters, effects
    hud.js         – DOM HUD and shop
    version.js     – APP_VERSION
  test/            – node --test unit tests for the pure modules
  docs/
  ```

- Game rules live in **pure, DOM-free modules** (`sim`, `economy`,
  `farmgrowth`, `state`) so they can be unit-tested; rendering and input are
  thin layers on top.

### A2. Version display

`APP_VERSION` in `js/version.js`, shown small on screen (e.g. on the title
card or in a corner), bumped with every behaviour change: patch for fixes,
minor for features. v2 launches as **2.0.0**. **Built:** shown on the
"Who's farming?" screen; still 0.x, as the 2.0.0 launch hasn't been called.

### A3. Testing

- `npm test` runs `node --test` over `test/*.test.js` and is the default
  check.
- Coverage targets: crop unlock rule, cost formulas, harvest value, growth
  timing, land expansion order, save/load round trip and migration, helper
  target selection, threat behaviour (with a seeded RNG).
- **Seedable RNG** in the simulation so threat and helper behaviour is
  deterministic in tests.
- An optional real-browser smoke check in GitHub Actions, run on demand only,
  mirroring Memory-game's `TESTING.md` policy.

### A4. CI & deploy

- GitHub Actions: run `npm test` on every push and PR.
- Deploy target: **GitHub Pages** (decided). A GitHub Actions workflow
  publishes the static site from `main` on every merge; no server or Docker
  needed. Because the game is static files with relative paths, it also runs
  from any static host or `npx serve` locally.
- The repo will be made **public** (decided) so Pages works on a free
  plan. Keep anything personal (names, photos, home details) out of the repo
  and the game.
- Remove the AI Studio service-worker and websocket shims.
- Page `<title>`: "Sprinkle Farm"; add a favicon.

---

## 5. Workstream B — v1 bug fixes & gaps

References are to PRD-v1 §11.

| v1 # | Issue | v2 resolution |
|---|---|---|
| 1 | No persistence | Autosave to `localStorage` every few seconds and on `visibilitychange`/`beforeunload`. Versioned save format with a migration hook. A "New farm" option in a small settings menu, behind a confirm. **Built**; in 0.104 progress never goes backwards: with the same farm open in two tabs, a tab in the background doesn't save over the other, the tab being played keeps whatever is further along in either save (mini game levels, disasters beaten, the Candy Collection, Plow, land), and a tab catches up when it's looked at again. |
| 2 | Level switching fires helpers | Levels removed entirely (§7). Helpers are never removed. |
| 3 | Undisclosed Revolution | Revolution removed (§6.3). |
| 4 | Burglars mislabelled | Keep the name "Burglar"; the code and any help text describe them honestly as crop tramplers (§6.2). |
| 5 | Sim tied to the tab | Crop growth uses timestamps, so crops keep growing while the tab is hidden or closed (they'll be ready on return). Helpers and threats **pause** while hidden, so nothing is eaten while the kids are away. |
| 6 | Late crops lack art | All 26 crops get distinct art in the new renderer (§8.4). |
| 7 | Uncapped growth / precision | Farm growth has a defined end state (§7.4). Large numbers display as 1.2K / 3.4M / 5.6B / 7.8T. Totals stay within safe integer range (max crop value × max plow level is around 10¹³). |
| 8 | Touch may double-fire | Use Pointer Events (`pointerdown`/`pointerup`) for all input, with one code path for mouse and touch. |
| 9 | Dead state fields | Removed in the new state model. |
| 10 | Default title / AI Studio shims | Fixed in A4. |
| 11 | No crop choice | Crop picker (§6.4). |
| 12 | Accessibility | Larger HUD text (minimum 14 px), high-contrast buttons, keyboard shortcuts for shop buttons, and an `aria-live` region for alerts. The canvas playfield stays mouse-driven. |

---

## 6. Workstream C — Gameplay changes

### 6.1 Helpers candy-blast foxes

- When a fox or burglar is on the farm, each idle helper drops its farm job and
  runs toward the **nearest** threat.
- On reaching it (within about 0.5 tiles) the helper does a **Candy Blast**:
  the same effect as the player's click, the threat is removed, and the
  bounty is paid.
- Helpers move at their normal speed (Speed upgrades help), and foxes enter at
  the edge, so a quick player click is usually faster. Clicking stays
  rewarding, while helpers are a safety net.
- A helper finishes any job it is midway through first, so crops aren't left
  half-done.
- Visual: the helper winds up and throws a burst of sprinkles toward the
  target.

### 6.2 Threats (tuned for kids)

- **Foxes:** unchanged in behaviour (eat crops, leave after 1–2). Spawn rates
  scale with **farm size** instead of level (§7).
- **Burglars** (name kept, decided): sneak in and trample up to 5 crops. No
  gold theft. Same bounty. The internal `goldStolen` counter becomes
  `cropsTrampled`.
- Keep the alert badges, with icons.
- Threat cap: at most one fox group and one burglar at a time (as in v1), and
  fox groups capped at 8 so large farms don't become overwhelming.

### 6.3 Remove the Revolution

The helper Revolution and its modal are deleted. There is no fail state.
Helper count gets a soft limit by cost instead: each helper costs more than
the last (`500 × 1.6^helpersOwned`), and there's a hard cap that scales with
farm size (for example 1 helper per 20 tiles) so the farm isn't a crowd.
(0.38.2: after the first 10, a helper never costs more than half a Grow
Farm chunk, since on big farms the 1.6× climb far outran the land.)

### 6.4 Small new mechanics

Each is a one-sentence rule. **Pick which ones make v2** (§11); the
recommended set is marked ★.

- ★ **Crop picker:** "Choose which candy you plant." A row of unlocked crop
  icons; the selected one is what clicks and helpers plant. Defaults to the
  best crop. Gives kids a choice (favourite crops) and turns the crop list into
  something to look at.
- ★ **Golden crops:** "Sometimes a crop grows golden and is worth 5×." About a
  5% chance at planting; the crop shimmers, and harvesting it plays a bigger
  effect.
- ★ **Candy Collection book:** "Harvest every candy to fill your book." A
  sticker-book page showing every crop, silhouetted until first harvested,
  with a count of each harvested. A long-term goal that doesn't need numbers.
- **Watering can (optional):** "Water a growing crop to make it grow faster."
  A click on a growing crop gives +25% growth, with a short cooldown per tile.
  Gives the kids something to do while waiting. Risk: more clicking and less
  idle; consider only if the game feels too passive.
- **Named helpers (optional):** "Name your helpers." Each new helper gets a
  random fun name shown on hover, and can be renamed. Pure flavour.

### 6.5 Blackberry Bramble (wild plant)

Requested by the family. The rule: **"Brambles creep over the farm, even
over your crops. Click one to rip it out."**

- **Not a crop.** It can't be planted or picked in the crop picker. It's a
  27th plant with its own art (`js/art/bramble.js`): arching thorny canes,
  white flowers, then berries going green → red → purple-black.
- **Arrival:** when no bramble is on the farm, a new one sprouts every
  **2–3 minutes** on a random empty tile at the farm's edge. Only once the farm
  has at least 12 tiles, so the tiny starting farm is left alone.
- **Growth:** grows like a crop (20 seconds to ripe berries).
- **Spreading:** a bramble that's at least 60% grown has a **50% chance every
  10 seconds** to spread to one random neighbouring tile (up, down, left,
  right) that isn't already a bramble: grass, plowed, **or a growing or ripe
  crop** (decided). Left alone, a patch takes over the whole farm.
- **Smothered crops pause, they aren't destroyed.** A crop that a bramble
  grows over stops growing and stays underneath, drawn dimmed and still,
  peeking out of the thicket. It can't be harvested while smothered. This
  keeps the "no losing" principle: ignoring brambles costs time and income,
  not crops. (If it proves too gentle, the knob is to destroy a crop smothered
  for more than about a minute.)
- **Ripping out:** clicking a bramble removes it at any stage. An empty tile is
  left **plowed**, ready to plant. A smothered crop comes back and resumes
  growing from where it stopped (a ripe one pops back, ready to harvest). If
  the bramble's berries were ripe, it pays **5 × Plow level** gold,
  deliberately less than even a Sprinkle Tree.
- **Helpers** pull brambles too. Helper priority: threats (§6.1) → ripe crops
  → brambles → grass → plowed tiles.
- **Looks:** neighbouring brambles reach their canes toward each other, so a
  patch reads as one tangled thicket, and bramble tiles get darker, overgrown
  ground with fallen leaves. A HUD badge shows the bramble count while any
  are on the farm.
- **Sound:** a leafy rustle-and-snip when ripped out (§8.8).
- Spread and arrival rates are tuning knobs. The art lab runs them faster
  (spreading every 4.5 s) so the behaviour is visible during review.

**Built:** crop picker (the Planting bar), golden crops and the Candy
Collection book. Watering can and named helpers were not built.

### 6.6 Unchanged from v1

Core loop (§4 of v1), crop values and the prime-number unlock rule, Plow and
Speed upgrade formulas, fox and burglar bounties, 20-second grow time.

---

## 7. Workstream D — Continuous farm growth: islands

Implemented and tested in `js/farmgrowth.js`; previewed in the art lab's
"Farm islands" section.

### 7.1 Concept (decided: islands)

There is **one farm** that never resets, made of a chain of **shaped
islands** floating in the sky. The player buys **land** and the current
island grows a few tiles at a time. When an island is complete, a
**candy-cane bridge** reaches out to the next island, which starts growing.
Tiles, and the crops on them, are never removed.
**Built (0.28.0):** the islands now sit in a candy-blue **sea** instead
of the sky, with foam where they meet the water. Now and then a candy
pirate ship, a whale or a friendly octopus passes by between them, or
more rarely a friendly sea legend (a smiling Kraken, Scylla's six silly
heads, Charybdis the burping whirlpool)
(`js/art/sea.js`, scheduled by `js/game/seavisitors.js`): scenery only,
never saved and never touching the farm.
**Built (0.29.0):** **moflins**, little fluffy furballs in four colours
(silver, gold, pink, blue). One joins the farm on reaching each of
islands 2, 4, 6 and 8 (a farm already past those gets them all at once),
with a "A pink moflin joined your farm!" banner. Each shuffles to a
neighbouring land tile every few seconds. A crop harvested within 2 tiles
of a moflin, by the player or a helper, is worth ×2; a soft glow shows
the area and "×2 moflin!" pops up. Where they are is saved
(`js/game/moflins.js`, art in `js/art/moflin.js`). 0.32 (kid feedback):
more of them (one on a new farm, then one per island up to island 9, eight
in all, two of each colour), slower (a shuffle every 9 to 22 seconds) and a bigger circle
(3 tiles).

Why islands: growing one blob that swallows each new shape doesn't work,
because wide and tall silhouettes (butterfly, rocket, USA) only contain each
other at enormous sizes (3,600–14,000 tiles in testing), and leaving old bits
poking out ruins the shapes. Islands keep every shape crisp, keep the size
in budget, and give kids a collection to show off.

### 7.2 Island sequence

| # | Island | Tiles |
|---|---|---:|
| 1 | Square (the 3×3 start, like v1) | 9 |
| 2 | Heart | 38 |
| 3 | Star | 54 |
| 4 | Ice Cream Cone | 80 |
| 5 | Cupcake | 118 |
| 6 | Fish | 153 |
| 7 | Lollipop | 154 |
| 8 | Butterfly | 220 |
| 9 | Rocket | 138 |
| 10 | Dinosaur | 219 |
| 11 | USA (kept from v1) | 275 |
| 12 | Candy Castle | 442 |
| 13–99 | 87 more shapes: Moon, Cloud, Mushroom, Candy Cane, Cat, Bunny, Whale, Turtle… | 72–236 each |
| 100 | "100" (finale) | |
| | **Total** | **14,908** (the first 12: 1,900) |

**Built:** islands 13–100 were added in 0.21.0 (decided: the younger kid
wanted many more islands, with 100 as the goal). Sizes grow from about 80
tiles to about 240 toward the end. The first 12 are unchanged.

v1's circle, triangle and globe are dropped. Star and USA stay.

- **Shapes** are built from simple geometry (circles, ellipses, rectangles,
  polygons) in a normalised box, then rasterised to tiles. Each shape gets
  1/DEPTH as many rows as its visual height, so it looks right from the
  angled camera. Stray bits not connected to the main body are dropped.
- **Layout** is deterministic: islands go out along a golden-angle spiral
  around the start, each pushed outward until it's at least 3 tiles of sky
  from every other island, then joined to the nearest existing island by a
  straight or L-shaped bridge.
- Shapes, order and sizes are easy to change. Tests check that each island is
  connected, islands never touch, the farm is always one connected piece,
  growth is deterministic, and the total stays in budget.

### 7.3 Buying land

- HUD button **"Grow Farm (+N tiles)"** with a cost. Each purchase adds the
  next N tiles to the current island, chosen among tiles touching what's
  already grown, closest to the island's centre (with a little deterministic
  jitter so edges fill in organically). Growth starts at the bridge landing,
  so an island fills in from the bridge outward.
- The first purchase on a new island also lays its whole bridge. Bridge tiles
  can be walked on by the farmer, helpers and threats, but not farmed.
- N starts at 3 and grows slowly with farm size, so late purchases feel as
  meaningful as early ones.
- Cost scales per tile owned (for example `25 × 1.07^tilesOwned` per chunk;
  to be tuned so the pace is roughly like v1's level costs).
  **Built** (`landCost` in `js/game/rules.js`): a chunk costs
  `LAND_CYCLES` (0.5) × tiles owned × "par", the value of one harvest of
  the crop and Plow level a player usually has at that size. Par climbs the
  crop ladder over the first 12 islands. Past the Candy Castle there are no
  new crops, so income levels off: land there costs `NEW_ISLAND_PRICE`
  (15%) of the castle's price, and chunks stop growing (22 tiles).
  Simulated time to island 100: about 4 hours for a perfect player and about
  8 for a kid (the castle takes about 1–2 of those). The knobs were halved
  twice in 0.22.x after play-testing felt too slow.
  In 0.26.1 the Candy Castle (island 12, the biggest, at the top of the
  curve) was cut to `CASTLE_PRICE` (40%) of the curve after a kid was stuck
  on it for an hour: about 4.6 whole-farm harvests instead of 11.5.
- New tiles **pop in** with a small rise-and-bounce animation and a puff of
  grass.
- An **island progress meter** in the HUD: island icon, name and percent
  ("Heart island: 60%").
- **Completing an island** plays a celebration (confetti, a banner such as
  "You grew a Heart island!") and pays a one-time bonus. **Built:** 3
  chunks' worth on the first 12 islands, 1 after that (with 3, small late
  islands paid for themselves). The next island's
  shape appears as a faint dotted outline in the sky as soon as its bridge is
  laid.

### 7.4 End state

After the last island the farm stops growing (the button reads "Farm
complete!"). **Built:** the last island is now island 100, the "100" island,
so the farm tops out at 14,908 farmable tiles.

### 7.5 Camera

- The archipelago is far too big to show at a playable tile size, so **pan
  and zoom are required** (no longer optional): mouse-wheel or buttons to
  zoom, drag to pan, and a "Whole farm" button.
- By default the camera frames the **island being grown** and glides to the
  next one when it starts. The minimum on-screen tile width for playing is
  about 14 px; "Whole farm" can go smaller just for looking.

### 7.6 Effects on other systems

- **Threats:** foxes and burglars arrive at the sky edge of an island that has
  crops, and walk across bridges like everyone else. Spawn rate and group size
  scale with **tiles owned** instead of level.
- **Brambles** (§6.5) sprout at the edge of any island and spread within
  islands; they don't spread across bridges.
- **Helpers** path over land and bridges (shortest walk), and the helper cap
  scales with tiles owned (§6.3).
- v1's "Level" and "Shape" stats are replaced by the island progress meter
  and a tile count.

---

## 8. Workstream E — 2.5D graphics

### 8.0 Art approach

**All art is drawn in code; nobody needs to draw.** Every tile, crop,
character and effect is a small Canvas 2D function written by Claude (or any
contributor). The family acts as **art directors**: reacting to what's on
screen, choosing between options, and supplying ideas or kid drawings as
references to translate into code.

Why code instead of image files:

- **Growth animates for free.** Each crop is drawn from a growth value
  0 → 1: stems lengthen, leaves unfurl and candy swells smoothly, with no
  frame-by-frame art.
- **Consistent by construction.** All drawings use one shared palette and kit
  of helpers, so 26 crops look like one family.
- **Cheap to change.** "Make the donuts pinker" is a one-line edit. No assets
  to license, host or load.
- **Swappable.** Each thing has its own draw function, so any one can later be
  replaced by a bitmap (a kid's drawing, a free CC0 sprite) without touching
  the rest of the game.

**Style guide** (every drawing follows it):

| Rule | Detail |
|---|---|
| Palette | One fixed set of candy pastels plus earth tones (`js/art/palette.js`); no ad-hoc colours |
| Light | Always from the top-left: lighter top, darker underside, white glossy highlight on round shapes |
| Outlines | Thin "sticker" outline in a darker shade of the fill colour, never pure black |
| Shapes | Round, chunky and friendly; higher-tier crops are taller and more elaborate |
| Shadows | Soft oval drop shadow under every upright object |
| Motion | Gentle sway with per-tile phase offset, squash-and-stretch "pop" on ready, sparkles |
| Exceptions | The **Burglar** is a pure black "shadow man" silhouette: no highlight, no face |

**Process:**

1. **Art lab** (`art-lab.html`): a page outside the game that shows the
   style guide, a sample farm patch, every crop at every growth stage, and
   every character. It's where art is built and reviewed.
2. **Style test first:** a small farm patch, 3 crops (Sprinkle Tree, Donut
   Bush, Gumdrop Flower), the farmer, the burglar and a fox. The family
   reviews and gives feedback, and the look is locked before the remaining
   crops are drawn.
3. **Scale out:** the remaining 23 crops use the agreed kit and style, reviewed
   in batches in the art lab.
4. Art code lives in `js/art/` and is used unchanged by the game renderer.

### 8.1 Projection

An **angled top-down (¾ / oblique) view**: the ground plane is drawn
foreshortened (squashed vertically, about 0.6×) and tilted, so the farm
looks seen from above and in front. Objects (crops, characters) stand
upright on it. This keeps a square grid, so the island shapes still
read correctly, and screen-to-tile picking stays simple. A rotated diamond
(true isometric) view is the alternative; see §11.

Implemented in **Canvas 2D**, with no 3D library. Depth is faked with:

- **Tile thickness:** each tile is a raised block with a visible front and
  side face (grass top over a soil edge). Farm edges show a cliff-like soil
  rim.
- **Plowed soil furrows** drawn as ridges, with planted tiles getting a
  mounded centre.
- **Painter's-order sorting:** all upright objects (crops, farmer, helpers,
  foxes, burglars) are drawn back-to-front by ground Y, so a fox can walk
  *behind* a tall Pretzel Palm.
- **Soft drop shadows** under every upright object, growing with height.
- **Light from one direction** (top-left): highlights and darker faces on
  crops, tiles and characters.
- Subtle ambient extras: grass tufts, small flowers on unplanted grass, a
  faint vignette.

### 8.2 Crop growth (the centrepiece)

Each crop grows through **visible stages** instead of v1's linear scaling:

1. **Seed** (0–10%): a small mound with a sparkle.
2. **Sprout** (10–40%): leaves unfurl.
3. **Growing** (40–90%): stem and body rise and fill out; candy parts begin
   to form, small and pale.
4. **Ready** (100%): full size, full colour, with a "pop" (squash and
   stretch), then a gentle idle sway and periodic sparkle. Candy parts glint.

Motion: everything sways slightly (per-tile phase offset so the field ripples,
not marches), and stage transitions animate rather than snap. Harvest: the
crop pops off with candy pieces arcing toward the gold counter, and coins
tick up.

### 8.3 Characters

- **Farmer (player cursor):** redrawn in 2.5D. **Must keep the hat and
  pipe** (kids' requirement), with little pipe-smoke puffs. Follows the
  hovered tile with a short hop, and plays a small tool animation (hoe,
  seed-scatter, basket) matching the action when the player clicks.
- **Helpers:** a distinct outfit from the farmer (v1: blue shirt, straw hat).
  Visible walk cycle, work animation, and a blast throw (§6.1).
- **Foxes:** walk cycle, bushy tail, babies smaller and bouncier. Cartoonish
  and cute, not scary. On blast they tumble away in a puff instead of
  vanishing.
- **Burglars:** keep v1's all-black **"shadow man"** silhouette (kept on
  purpose): a solid black figure with hat and dark mask band, no face
  details. In 2.5D it gets depth from its shape and a soft shadow, but stays
  pure silhouette, perhaps with a faint dark wisp trailing behind. Sneaky
  tiptoe walk; same tumble-away puff on blast.

### 8.4 Crop art

- All **26** crops get bespoke art (v1 had 12).
- Each crop is drawn by a small function from a shared kit (stem, leaves,
  candy shape, colour palette), so new art is cheap to add and stays visually
  consistent. Crops are also drawn as icons for the HUD, picker and collection
  book.
- Taller, more impressive silhouettes for higher tiers, so progress is
  visible from across the room.

### 8.5 Effects

- **Candy Blast:** sprinkle burst, short screen shake (very subtle), "CANDY
  BLAST!" text kept from v1.
- **Plow:** dirt puff. **Plant:** seed drop. **Golden crop:** shimmer
  particles.
- **Land growth:** tiles rise from below with a bounce.
- **Shape complete:** confetti.

### 8.6 HUD restyle

The same information as v1, plus the new controls: Gold, shape progress,
tile count, Active Crop picker, shop (Plow, Grow Farm, Hire Helper, Speed),
alerts, collection-book button, settings (sound on/off, New Farm).
Chunky, candy-coloured, rounded buttons with icons. Minimum 14 px text.

### 8.7 Performance

Target 60 fps on a typical home laptop at the maximum farm size
(about 1,950 tiles including bridges, plus 30 sprites). **Built:** with 100
islands the whole-farm view draws tiles under 8 px as flat squares
(`FLAT_T` in `js/art/tiles.js`), which keeps it about as fast as the
12-island farm was. Techniques: pre-render static tile
geometry to an offscreen canvas, redrawn only when tiles change; cull
off-screen objects; cap particle counts. Respect `prefers-reduced-motion` by
reducing sway, shake and particles.

### 8.8 Sound effects

Sound effects are **in v2** (decided). No background music in v2.

- **Synthesised with the Web Audio API** (short oscillator/noise blips), so
  there are no audio files to license, host or load. Recorded samples can be
  swapped in later if the synth sounds feel too thin.
- Sound set:

  | Event | Sound |
  |---|---|
  | Plow | soft dirt thunk |
  | Plant | light "pop" |
  | Crop ready | tiny twinkle (rate-limited so a big field doesn't chime nonstop) |
  | Harvest | coin "ching", pitch rising slightly on quick combos |
  | Golden harvest | bigger sparkly chime |
  | Buy upgrade / land | cheerful two-note "ka-ching" |
  | Land tiles pop in | bubbly pops |
  | Fox arrives | little "yip" |
  | Burglar arrives | sneaky low "dun-dun" |
  | Candy Blast (player or helper) | fizzy burst |
  | Rip out a bramble | leafy rustle and snip |
  | Shape complete | short fanfare |
  | Button click | soft tick |

- **Sound on/off toggle** always visible in the HUD (speaker icon), saved with
  the game. Default: on, at a moderate volume.
- Browsers block audio until the first user gesture; the **Start Farming**
  button unlocks the audio context.
- Limits: at most a few overlapping voices; repeated sounds (many helpers
  harvesting) are throttled so it never becomes noise.

---

## 9. Milestones

Each milestone is shippable and bumps `APP_VERSION`.

All six are done.

| # | Milestone | Contents | Acceptance |
|---|---|---|---|
| M0 | **Repo foundation** | README, CLAUDE.md, .gitignore, LICENSE, package.json, CI running `npm test`, deploy pipeline | CI green on an empty test; deploy serves a placeholder |
| M1 | **Faithful port** | v1 rebuilt in vanilla JS with pure sim modules and the v1 flat renderer; tests lock in v1 rules | Side-by-side play matches v1; rule tests pass |
| M2 | **Fixes & saves** | §5 fixes, autosave, timestamp growth, pointer events, revolution removed | Refresh keeps progress; no double-taps; tests for save/load |
| M3 | **Island farm** | §7 land buying, islands and bridges, progress meter, pan/zoom camera; levels removed | Farm grows from the 3×3 square to the Candy Castle without resets; growth tests (done in `js/farmgrowth.js`) |
| M4 | **2.5D renderer** | §8 projection, depth sort, shadows, staged crop growth, new characters (hat + pipe!) | Kids approve the look; 60 fps at max farm |
| M5 | **Helpers, mechanics & sound** | §6.1 helper blasting, §6.5 brambles, chosen §6.4 mechanics, crop art for all 26, §8.8 sound effects | Helpers clear threats; bramble spread and removal tested; chosen mechanics tested; sound toggle persists |

M3 and M4 are independent and can be done in either order.

## 10. Decisions

| Topic | Decision |
|---|---|
| Hosting | GitHub Pages (§A4) |
| Burglar | Keep the name and the black "shadow man" look (§6.2, §8.3) |
| Sound | Sound effects in v2, with an on/off toggle; no music (§8.8) |
| Land growth | Bought with a **Grow Farm** button (§7.3) |
| Farm shapes | A chain of shaped islands joined by candy-cane bridges: heart → … → Candy Castle (§7) |
| Repo visibility | Public, for free GitHub Pages (§A4) |
| Blackberry Bramble | Added: a wild plant that spreads until ripped out, including over crops, which pause underneath until freed; worth little gold (§6.5) |
| Small mechanics | Crop picker, golden crops, Candy Collection book (§6.4) |
| Projection | Oblique ¾ top-down (§8.1) |
| After the Candy Castle | 88 more islands, to island 100 (§7.2) |
| Land prices | Cheaper than first built: about 8 hours of kid play to island 100 (§7.3) |
| Players | Several farms, one per player, chosen on "Who's farming?" (§12) |
| Kid names | Never written in code, commits or docs; per-player features match a hash of the farm name (`js/game/strikefarm.js`) |

## 11. Open questions

1. **License:** MIT, all rights reserved, or none for now? (More relevant now
   the repo is public: with no license, others can view but not reuse the
   code.) Still no `LICENSE` file.
2. **v1 saves:** v1 had no saves, so nothing to migrate. Does anyone want a
   "start with a head start" option to skip the early game?
3. **The 2.0.0 launch:** when does 0.x become 2.0.0?

(Answered and moved to §10: which §6.4 mechanics, the projection, and what
comes after the Candy Castle.)

---

## 12. Added after the plan

Each came from a family request, and the README describes each one in more
detail. All follow §2: nothing wipes progress.

| Feature | Version | Where | In short |
|---|---|---|---|
| **Players** | before 0.9 | `js/game/players.js`, `picker.js` | "Who's farming?": one farm per player, with a name and a favourite-candy picture; rename, remove or start over. |
| **Fox Round-Up** | 0.9–0.19 | `fox-lab.html`, `js/foxlab/` | A bonus hide-and-seek game: spot hidden foxes in a candy field and catch them. Offered on the farm by some fox groups once a farm reaches its 2nd island; pays gold. Golden-hour, rainy, snowy (with footprints), windy (gusts blow tails out), foggy (puffs of breath) and night rounds; at night, skunks and opossums hide too and shouldn't be caught. |
| **The Big Table** (helper strikes) | 0.10–0.13 | `strike-lab.html`, `js/strikelab/` | Monkey Island–style negotiation: pick lines (4 at most), find out what each helper wants, then build a deal most of them vote for. On the farm, a crew of 4 goes on strike now and then once a farm has 4+ helpers; a "Skip: fair raise" button avoids the talking. Five difficulty levels. |
| **Big Table: haggling** | 0.23–0.24 | `strike-lab.html`, `js/strikelab/haggle.js`, `js/art/bigtable.js` | The rethink, replacing the version above on the lab page and the farm. Offers and counter-offers in rounds: the crew opens with a demand plus one silly thing (a gold tractor...), and comes down each round by how much you move (a little: they match it; nothing: they barely move; a lot: they slow down). "Last offer!" can be true or a bluff, with a tell. The silly demand is traded away (a wasted round) or laughed off with the right comeback. Deals mix costs (every payday, once, lost work) and the farm can ask for things back. A ledger shows the sums; stars come from gold left on the table against the best deal. On the farm: a no-strike promise delays the next strike, Festival Saturdays and singing speed the crew up (singers get music notes), and a Snack Shack or an agreed silly thing stands on a tile like a statue (one of each per farm). |
| **Bedtime** | 0.16–0.17 | `js/game/rules.js` | Helpers sleep 8 pm–6 am by the player's clock: no work, wages or strikes. |
| **Disasters** | 0.14–0.18, 0.36, 0.39 | `js/game/disasters.js`, `disasters3.js` | 34 silly disasters set off on purpose from the menu (UFO, Sugarquake, Gummy Monster, tornado, flood, meteors, snail, volcano, blob, robot, blizzard, lightning, dino egg, plus 20 more in `js/game/disasters3.js`: five each of giants, things falling, spills and swarms; 0.39 adds the Candy Pirates, a ship firing gumballs from the sea). Each is beaten by tapping, costs a few crops at most, and pays a bonus. Optional surprise disasters. |
| **Candy Factory** | 0.20–0.22 | `js/game/factory.js`, `factoryui.js` | A tiny Factorio-like puzzle beside the farm, for one player (matched by name hash). Every 4th harvest drops down a chute; lay belts around rocks to the shop, and use Glazers, Wrappers and a Splitter. Six orders teach it, the last two timed; then two bigger floors with new boulder layouts (the big hall, the crystal cave), three orders each. |
| **100 islands** | 0.21–0.22 | `js/farmgrowth.js` | §7.2–7.4. |
| **Lights On!** | 0.30 | `lights-on.html`, `js/lightson/` | The burglars' bonus game, the first in 3D (three.js, vendored; models built from code in palette colours). At night, burglars hide round the farmyard with sacks of candy; tap a spot to switch its lamp on and catch whoever is hiding there, or tap one tiptoeing past. Clues: wobbles, peeking hats, giggles, crunches and sprinkle trails; a lamp next door makes a burglar move. Offered on the farm by every 2nd or 3rd burglar once a farm reaches its 2nd island; pays per sack got back. 0.31: gentler for small hands (slower burglars, bigger tap areas, no hearing on the first 3 nights) and a guide arrow on the first night and whenever nobody has been caught for a while. 0.33: level 2, the big farm (once a night ends with every sack back): a walk at eye height (by itself) round a winding loop path, 22 spots facing it on both sides, 5 burglars, a 140-second night, banks of thick fog. 0.34: burglars avoid lamplight on both levels. 0.35: night creatures on the big farm as distractions (raccoon, sheep, bunny, a hedgehog that rustles a spot; bats and glowing eyes for looks). 0.37: the big farm becomes a web of paths to explore: the walk stops where paths meet and the farmer picks a way with arrows (or turns round); tall candy corn between the paths blocks the view and taps; 27 spots; a different start each night; a corner map with where you are and ripples at noises; a 170-second night; weather each night on the big farm: clear, foggy, or rainy and windy (recorded rain on a roof, gusts of wind and far-off thunder (free recordings in `sounds/`: the first recorded sounds, per §8.8), trails wash away faster). |
| **Candy Cannons** | 0.40–0.41 | `cannon-lab.html`, `js/cannonlab/`, `js/game/rules.js` | A side-on artillery game (tank-wars style) against the Candy Pirates. On the farm, the Candy Pirates disaster offers it ("Fire the cannons!" or "Not now"): yes sends the pirates off the farm and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star and opens the next level. You fire, they fire back, then their galleon sails closer. The ground is a heightmap: blasts dig craters in the island (a slice of layer cake under candy grass, which turns grey where it's blasted). Shots can't blow up the sea: they crystallize it into rock candy, and a reef that breaks the surface stops the ship until the pirates shoot it away. Six kinds of shot (gumball, jawbreaker, sprinkle bomb, bouncy jelly, rock candy, popping-candy mine), wind that changes every turn, and an aiming guide that only shows the start of the arc. Win by sinking the ship or holding it off until the tide turns; lose if it reaches the beach or the farmer's cheer runs out. A lost round costs nothing on the farm. Four levels (Calm Cove, Breezy Bay, Rough Water, The Boss Galleon), with up to 3 stars each. If the ship sinks, the crew paddle off in a little yellow dinghy. From 0.74, ten levels: then Windy Point (wind up to 2), Swift Sloop (a fast ship that starts further out; fewer turns to hold), Two Gunners (two shots a turn from a smaller ship), Stormy Seas (strong wind and big waves), Iron Hull (a much tougher hull, with 6 jawbreakers) and The Pirate Admiral (the toughest hull, two shots a turn, wind and waves; 5 jawbreakers and 3 popping candy mines). A robot player (also `?demo`) that knows the wind wins every level in the tests, even with its aim a little off. From 0.95, fifty levels. 11–30 are harder, one new thing at a time: Choppy Channel, Far Horizon, Short Sight (fewer aiming dots), Twin Gunners, The Patch-Up Crew (they mend their hull each turn), Squall Line, Quick Clipper, Sharpshooters, Ironclad, Captain Taffybeard (a boss who patches up), Big Swell, Gale Force, No Dots, Three Cannons, Close Quarters, Patchwork Hull, Night Raid (a moonlit sky), Fog Bank (fog over the pirates' half of the sea), Storm and Steel and The Pirate Queen. 31–50 are strange but beatable: Moon Cove (light gravity), Heavy Water (heavy gravity), Tiny Raft, Giant Galleon, Bumper Boat (a hit knocks the ship back out to sea), Jelly World (your shots bounce), Sprinkle Storm, Rock Wall and Popping Party (only one kind of ammo, as much as you like), Silent Ship (never fires, sails fast), Hurricane, Bouncy Castle, Feather Cannon, Pocket Pirates, Midnight Fog, Fix-It Pirates, Moon Storm, Topsy Tide, Everything Bounces and The Pirate King. The robot builds reefs or lays mines ahead of the bow on the one-ammo levels, and wins all fifty in the tests. |
| **Gumdrop Invaders** | 0.42–0.43 | `invaders-lab.html`, `js/invaderslab/`, `js/game/rules.js` | A space-invaders game against the Gumdrop UFO fleet. On the farm, the Gumdrop UFO disaster offers it ("Pop the fleet!" or "Not now"): yes sends the UFO off the farm (dropping any crops it took) and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the UFO, and opens the next level; a loss costs nothing. Rows of little gumdrop saucers march side to side, step down at the edges and speed up as they're popped; they drop jelly beans. The farmer runs along the field with a candy cane sprinkle blaster (hold and slide, or arrows and Space; one shot on screen at a time). Four cotton candy clouds give cover and get nibbled away; low saucers beam them up. The Gumdrop Mothership crosses the top now and then: hit it for 100–300 points and a power-up to catch (triple spray, rapid fire, gumball bubble). Win by popping them all; lose if they land or three beans splat you. Four levels (Sprinkle Skies, Gumdrop Fleet, Rainbow Rush, The Mothership), up to 3 stars each. From 0.73, fifteen levels: six harder normal ones (Jelly Storm: more and faster jelly beans; Tough Crowd: two rows of two-hit saucers; Thin Clouds: three clouds, already nibbled; Low Flyers: the fleet starts lower; Mothership Mania: motherships every few seconds, faster; Grand Fleet: the lot), then five dreamy, strange ones under a sky that slowly shifts through the rainbow round a turning lollipop sun (no flashing): Wavy Gravy (shots wiggle up in waves, leave rainbow trails and bounce off the walls; the fleet sways), Mirror Mirror (the fleet glides to sit opposite the farmer, with a ghostly echo across a mirror line, and sinks a row every few seconds), Kaleidoscope (saucers on three rings turning opposite ways round a sinking middle), Lava Lamp (wobbly blobs bob up and down above a sinking line; a big one pops into two smaller ones, the smallest pop for good, and two small ones that bump may merge, at most 4 times a round) and Far Out (a mandala of saucers that split in two, with wavy shots). A robot player (also `?demo`) wins every level in the tests, wide or on a phone. From 0.111, levels 16–30 are Saucer Landing, played as the fleet: tap a saucer (or press Space) to dive it, steer it by sliding or the arrow keys, and land it on the ground; up to 1–3 dive at once by level. A robot farmer runs and fires at the lowest diver (aiming a little off by level); a bonk sends the saucer back to its place, dizzy for 3 s, and a jelly bean on the farmer stops him shooting for a moment. The fleet never sinks and nothing is lost, so even a player who never steers lands them all in the end. Win by landing the level's goal (4–10); stars for time against par (3 within par, 2 within 1.6×). |
| **Sugar Ants** | 0.44–0.45, 0.50–0.51, 0.65 | `ants-lab.html`, `js/antlab/`, `js/game/rules.js` | A tower defense game against the Sugar Ants. On the farm, the Sugar Ants disaster offers it ("Build towers!" or "Not now"): yes sends the ants off the farm (dropping the crops they carry) and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the ants, and opens the next level; a loss costs nothing. Seen from above: the ants march from their anthill along a cookie-crumb path to the candy basket, grab a candy each and carry it home along the same path, so every ant passes the towers twice; popping a carrier puts its candy back. Four towers built on the grass beside the path with sugar cubes (lollipop: one ant, hard; soda fizzer: a splash; caramel pot: slows ants nearby; mint fan: blows them back), each upgradable twice or sold for 70% back. Popped ants and finished waves pay sugar. You send each wave when ready, with a ×2 speed button. Win by getting through every wave; lose if they carry off all 10 candies. Nine levels (Picnic Path, Garden Maze, Short Cut, The Queen; then, from 0.50, The Fork, Two Anthills, Three Ways, Both Sides, Queen's Return, where the path forks, a second anthill turns up or the basket sits in the middle: ants take turns down the routes, or a wave sends one down a named route; from 0.74.1 each ant picks a route at random, so the split varies from wave to wave). From 0.51 every game's layout changes: the level may be mirrored left to right and/or top to bottom, and candy rocks (2 on level 1, up to 6 on level 9) land on the grass, where nothing can be built; they take up to about a third of the path's inside corners (never all) and otherwise sit beside the path. Later waves and levels have tougher ants, and later levels' last waves bring Queen Ants. Stars: 3 for keeping every candy, 2 for losing 3 or fewer. From 0.65, levels 1 to 9 ramp up more evenly (Garden Maze a little harder, Two Anthills a little easier), and five more levels (14 in all) each bend the rules: Fire Ants!, Tunnel Trouble, Flying Ants, Jelly Jumble, Off the Rails. A fire ant stops beside a tower right next to the path and chews it for 3.5 s: the tower drops a level, or a level 1 tower is eaten up (one bite each; towers shoot a chewing ant first, and a fan gust stops the bite). On clever levels, ants leave their turn's route for one with clearly fewer pops (pops fade by half each wave), and on digging levels 10 pops close together on one route make them dig a tunnel under that spot: a new route that's underground for six tiles, where ants can't be hit. Flying ants fly a straight line from their anthill to the basket over the grass (you can build under it; caramel can't slow them). Jelly ants split into two fast jelly beans when popped. On Off the Rails a third anthill and its path appear when wave 4 is sent; towers on the new path are sold back for everything spent on them, and rocks on it roll away. From 0.90, 36 more levels (50 in all): new places (Picnic Blanket, Kitchen Floor, Sandpit where ants walk slower, Snowy Farm where they walk faster, Rainy Day where rain washes them back every few seconds, Conveyor Belt where the path carries them one way), new ants (tiny swarms; leaf cutters whose leaf soaks 3 hits; diggers that burrow and can't be hit away from the ends; sneaky ants seen only up close; hoppers that jump over caramel; candy beetles whose shell softens lollipop hits; the Giant Ant boss), and odd rules (two baskets, building on one side only, night waves where towers see less far, a sugar rush, Switcheroo where anthill and basket swap ends partway through, prebuilt towers you can only upgrade, only some tower kinds, extra sugar per pop, and surprise anthills that appear at the end of the wave before). A win with 1 to 3 stars opens the next level. From 0.91 six more towers: Honey Pot (cost 15; ants popped within its reach give ×2 sugar, ×2.5 and ×3 upgraded; first on Picnic Blanket), Jawbreaker (10; the only tower built on the path, not right by an anthill or basket; it bonks each ground ant that walks over it once, 4 bonks then it's used up, 6 and 8 upgraded; hoppers and flyers pass it; fire ants don't chew it; first on Kitchen Floor), Peppermint Spinner (13; hits every ant within a short reach; first on Tiny Swarm), Licorice Root (12; hits ants underground, in tunnels or burrowed, and goes for them first; first on Digger Ants), Lantern Lolly (12; towers in its light reach 30% further, 40% and 50% upgraded, with no night penalty, and sneaky ants in its light are seen at full range; first on Sneaky Ants) and Gumball Cannon (22; long reach, slow, a 14 hit that does ×1.5 to armoured beetles instead of less; first on Candy Beetles). Levels 1 to 14 keep the first four towers. The defenses vary by level: each level offers its own set (up to seven; the dock shows only those, keys 1 to 7), some cap how many towers can stand at once (a TOWERS count shows how many are left; selling frees a slot), and some cap upgrades (no upgrades, or one); the level's first hint names a new tower or the limits. Levels were re-tuned with the test robot so each stays beatable. In 0.102 there are 75 levels: 51-75 mix the places, ants and rules up (Snowy Sneaks, Beetle Beach, Kitchen Flyers, Jelly Belt, Under the Blanket, Night Switch, Right Side Only, Baskets at Night, Candy Shower, Upgrade by Night, Only Cannons, Only Fizzers, Just Four Towers, No Upgrades, Spin and Stick, Stormy Day, Zoomy Snow, The Long Belt, Five Anthills, Surprise Party, Queen Party, Fire Ant Kitchen, Two Giants, Everything at Night, The Giant Party). In 0.105 every ant has a name in the next-wave line (some showed "undefined"), and there are two new ants. Unfinished ants are half-drawn pencil sketches that stop every few seconds while a little pencil draws in more of them; they show up in six levels. Level 76, The King Ant, brings a King Ant twice the Queen's size. Towers can hit him but he never pops, and they only aim at him when no other ant is in reach. He never takes candy. Once a lap he wanders off the path, sips a coffee that fills him right back up, then carries the cup back. The wave ends without him, so you win by stopping all the other ants. In 0.109.1 levels 61–76 get harder: each sends more of every ant in a wave, closer together (never more Queens, Giant or King Ants), most have tougher ants, several have ants that dig round your towers or pick the quieter path, and No Upgrades, Queen Party and Everything at Night get a second basket to guard. From 0.109, levels 77–91 are the Ant Raid, played as the ants against towers already built: an insect dock (tiny, worker, speedy, big, leaf, fire, digger, flying, beetle, sneaky and jelly ants, a few per level) where each insect costs crumbs that come back when it gets home or is bonked home dizzy (its candy rolls back to the basket); tap a path to pick which way the ants go; Dig, then a path tile, makes a five-tile tunnel where towers can't see them (licorice still can), a set number per level. Fire ants chew towers (+3 crumbs for each eaten up), each candy home adds a crumb, and every bonk makes the colony braver (tougher), so a raid always ends in a win. Stars by time: 3 within the level's par, 2 within 1.6× par, else 1. From 0.114, levels 92 and 93 open the Underneath, drawn in 2.5D (a fixed tilt; the rules stay on the same grid): The Tipping (a flat level whose board tips up after wave 3 and loses its path) and No Path At All (open ground: ants take the shortest way round your towers, chew through if shut out, and hoppers jump over). A new Wafer Wall only stands in the way; packing towers up between waves is free there. From 0.115, levels 94 to 96: Melting Rain (showers melt lollipops, Umbrellas keep neighbours dry, puddles slow ants), Snail Town (tough snails whose slime speeds ants up, and a giant snail that carries two towers) and The Long Fall (ants float down and back up in the wind; build on falling furniture). From 0.116, levels 97 and 98: Big and Small (patches that make ants and towers big or tiny; tiny ants slip between towers that touch at the corners) and the finale, The Pop-Up Cake (a basket on a three-layer cake, stairs, an anthill at each corner, towers see further higher up; winning folds the world flat). From 0.117, levels 99 and 100, the way to space: The Sugar Rocket (test-fires hurry the ants along; it takes off when you win) and Lift-Off (gravity goes off now and then: ants float over towers, slowly, and hits knock them back). From 0.118, round worlds you drag to spin (`globe.js`, `roundworld.js`): Gumball Moon, a ball where ants come both ways round, and The Donut, a real torus where the way by the hole is shorter. From 0.119, Candy Rings (`orbit.js`, `ringworld.js`): towers ride two turning rings, and a button flips each one. From 0.120, Wormholes: islands joined only by swirls; the pink exit hops after each wave, and you move the blue entrance between waves. From 0.121, Moon Hop (ants leap between craters; a tower plugs one, a fan blows them back in mid-leap) and Hungry Black Hole (swallows ants that pass close, burps them out at the marked spot after a while or when tapped; about one ant in four slingshots round it and lands nearer where it was going) and Black Hole Waltz (three small holes over the board drift together during waves, the fullest pulling hardest, and merge into one). From 0.122 a popped carrier drops its candy where it was, on every level but The Long Fall and the Ant Raid: the next ant going out picks it up and turns for home, and what's left when the wave ends rolls back to the basket. Each group of ants is called out by name (with a picture) as it comes out. From 0.123, four big boards (22 x 14, drag to look around on phones): The River (one drawbridge to raise under them; later some ants wade a ford and builders lay planks), Clever Clogs (ants avoid where they got popped, once their scout gets through; gates, cookie crumbs and silly signs steer them), The Siege (ladder ants, battering rams, gumball catapults) and The Horde (one giant anthill with three doors; the last wave never ends and only gets bigger, stars are for how long you hold out, and the level is won when all the candy is gone, ready for levels inside the anthill). From 0.124, level 112, Into the Anthill (js/antlab/nest.js), is a one-off side-on platformer: the farmer runs, jumps, ducks, climbs and pogoes through the giant anthill to find all 10 candies, past patrolling ants with headlamps, sleepers that wake at noise, helmeted guards and the sleeping Queen. Being caught floats you to the last lantern in a bubble; everything found is kept, and saved. Stars are for being caught less often. From 0.130, levels 113–117 are more hordes: Endless Horde (one wave that never stops, with a saved record for time and ants squashed), Night Horde, Double Trouble (two giant anthills), Moon Horde and Ants Everywhere! (three anthills, four baskets, each with its own candy); the last four end with a wave to hold off for two minutes. Four new ants (js/antlab/crowd.js): balloon (floats over towers until it pops), trench coat (three ants), marching band (hurries ants near it) and snowball (rolls up small ants). From 0.131, levels 118 and 119 go under the anthill, with the same rules on new maps (js/antlab/nestmaps.js), and open once Into the Anthill is beaten: The Ant School (cardboard ant costumes, ants-only gates, and teachers who notice an ant that isn't marching) and The Mine Carts (carts, levers, low beams, and a jump from cart to cart). From 0.132, three more finish the story, levels 120–122: The Syrup Caves (dark, swimming, a tide, a forgetful monster), The Horde Factory (moving rides, a trench coat, drums that hide your noise, a bubblegum blaster) and The Ant King's Throne (four music box pieces, a lullaby, a party, and eyes in the dark for later). All six have ledge grabbing, a hidden room, a lost baby ant and signs in ant writing, and a walk-around map (js/antlab/nestmap.js) links them. From 0.133, levels 123 and 124 start Arc 1 of docs/sugar-ants-story-plan.md, The Wax Tax (js/antlab/arc1.js, rules in truce.js, art in truceart.js): the ants are on your side, and worker bees come for the candy. Fine Print at Dawn: wet bees walk, dry ones fly in but walk home with a candy, and the Ant Guardhouse's knights stop bees on foot. The Meadow Fence: bees fly over the garden wall unless a Pollen Net pulls them down to the path. From 0.134, levels 125 and 126: Honeycomb Overpass (bees on see-through wax bridges, ants on the path below) and The Sticky Audit (Judge Hornet stamps grass so nothing can be built there, and moves the candy after wave 4), with the Lullaby Boombox (slows bees, and sends some to sleep). From 0.135, levels 127 and 128 (js/antlab/pollen.js): Pollen Crosswind (Pollen-Bombers' dust slows towers until a Mint Fan clears it; Wax-Armor Drones need a Sun-Lamp or fizz) and Double-Signed Contract (two hives take turns, and ant couriers post CANCEL stamps that send bees packing). From 0.136, levels 129 and 130 (js/antlab/court.js): Tether Alley (Tether-Tow Bees share a chest of three candies; Bramble Snippers cut the strings) and The Wax Courthouse Steps (a tilted board of honeycomb stairs, no flying, and Wax Shields bees bounce off). From 0.137, levels 131 to 133 (js/antlab/tribunal.js): Night Audit (Receipt Moths bring a Late Fee that hurries the bees), Repo-Man's Gambit (tap the basket to send out ant decoys) and The Royal Comb Tribunal (five stamps in the gavel box, and the Queen Bee changes sides for the last two waves). From 0.138, levels 134 to 137 finish the arc, sneaking levels again (js/antlab/skymaps.js, art in nestsky.js): Up the Sticky Beanstalk (glide by holding jump, dewdrops to bounce on), The Hex-Script Post Office (honey-tubes to ride, bee writing and its poster), The Drone Choir Loft (a Buzz-Mask, and only moving while the choir sings) and The Empty Vault (a Wax-Melt Lantern for amber doors, a flooded basement with bubbles to ride, and Mumbles in a tiny wig). From 0.139, levels 138 to 148 are the tower half of Arc 2, The Midnight Tailors (js/antlab/arc2.js, night.js, nightart.js): foxes that swap paths, raccoons that pocket unspent sugar, skunks whose stink stops towers and opossums that play dead; then the truth comes out in The Laundry-Line Heist and you protect the critters instead, as they carry parcels to the barn past owls, crows and bats. New towers: Barn Spotlight, Fan-Vent, Stage Curtain, Decoy Basket, Button Launcher, Yarn Roller, Popcorn Kettle, Scarecrow, Firefly Jar, Thread Spool; every level has its own mix, and none is in more than half of them. 0.140.0: levels 149 to 152 are the arc's sneaking levels: The Moonlit Hedges (play dead with the Play-Dead Cloak), The Patchwork Clothesline (zip-ropes and a parachute), The Opossum Theater (applause levers drop chandeliers on the crows) and The Burglar's Attic (lamps you switch, and six sea monsters out of the window). 0.141.0: levels 153 to 163 are the start of the third arc, The Saltwater Postal Service. Boards are mostly water: floating towers go on the water, the others on land. Tides, a sailing candy barge, Captain Taffybeard's flag, the Kraken's letters, Scylla's sneezing head-bridges, and Charybdis with rafts that turn. After a message in a bottle, shivery reef bugs are warmed up with cocoa instead of popped. New towers: Buoy Turret, Clicky Clam, Swirly Straw, Kraken Hug, Stamp Octopus, Foghorn, Bubble Wand, Post-Cannon, Lighthouse, Cocoa Kettle. 0.142.0: levels 164 to 168 are the arc's five adventure levels: a rocking wreck with rolling barrels, the inside of a sleeping whale, a pearl room with valves and water slides, a brig full of pirates planning a surprise party (hide in a barrel), and a tall whirlpool to climb by raft, jellyfish and sneezy sea dragon. 0.143.0: levels 169 to 179 are The Toybox Coup's tower levels: wind-up toys, a shrink-ray that goes off in the middle of level 170, Program-Bots with three picture cards, rubber bands between two pins, and a last level that's a giant board game with dice. 0.144.0: levels 180 to 183 are that arc's sneaking levels: a dollhouse with button lifts, a cuckoo clock to climb, the kitten's yarn (push a ball off the edge and it's a bridge), and the shrink-ray's workbench. 0.145.0: levels 184 to 194 are The Sugar-Microbe Bazaar's tower levels: a market in a drop of syrup where you don't pop the shoppers, you sort them. Gates, magnets and prisms go where the path forks, and everybody has to get to the right stall. 0.146.0: levels 195 to 197 are that arc's sneaking levels: a floaty deep with sticky walls to twang off, a crystal vault where dewdrops make you tiny or heavy, and a ride up the inside of a teapot spout. 0.147.0: levels 198 to 208 are The Unfinished Margins' tower levels: a sketchbook full of ants that are only outlines. Paint them first, then pop them. You draw walls with a crayon, fold the page in half, and turn it over. 0.148.0: levels 209 to 213 are that arc's sneaking levels: platforms that are only outlines till you jump on a paint jar, a paper town that folds when you duck, a run from a giant rubber, a museum where every jump swaps the blocks, and a staircase of wet paint to dry. 0.149.0: levels 214 to 224 are The Backwards Harvest's tower levels: everybody's sleepwalking, and you wake them up and never pop them. Roosters ring, pillows catch, mirrors bounce a sunbeam about, and some waves run backwards from the basket. 0.150.0: levels 225 to 228 are that arc's sneaking levels: an orchard with an echo twin who copies you three seconds late, a pillow fort of sinking marshmallows, a chimney you put to sleep and wake up, and a crater that sings. 0.151.0: levels 229 to 239 are The Cloud-Whale Observatory's tower levels: an open sky with no path, where you turn wind chimes to steer friendly whales round the gardens and through an arch. 0.152.0: levels 240 to 243 are that arc's sneaking levels: a pirate galleon with balloon baskets and sails, a shearery where bouncing on sheep makes you frizzy, the inside of a hat full of teacups, and a mast with four brass lenses. 0.153.0: levels 244 to 254 are The Grand Orchestra of the Cracked Moon's tower levels: paths of sheet music that swoop or zigzag over a honeycomb, towers that play on the beat, notes in four colours, humming strings, and a wave when all the colour and sound goes. About thirty older levels get new shapes too: swoops (like Sugar Rush and Harbor of Stamps), honeycombs (like Tiny Swarm and Night Audit) or rounded corners (like Sandpit and Snowy Farm). 0.154.0: levels 255 to 259 are that arc's sneaking levels: golden tuning forks that fling you if you jump on the shimmer, organ pipes that puff in tune, giant clock hands to ride, a belfry with no sound or colour till you ring its four bells, and Clacksworth's dressing room, where you play him a duet. The games page's "Pick a level" list now names the sneaking levels too. 0.156.0: levels 260 to 270 are The Forever Picnic's tower levels, with a different picnic game on each: musical chairs, a race for the sandwiches, candyfloss fog, a wedding cake that spins, a relay, a tide with a crayon shortcut, silly photos, and the Royal Platypus, who never gets full. 0.157.0: levels 271 to 274 finish the story: a sunny run over the hills with every old toy, nine doors to nine old places, a trail of pickle crumbs to a hatch marked "101", and a tea party where the sun comes up on everybody. 0.158.0: Wax Shields work beside a path too (a bee hops back the way it came) and turn up on six more bee levels; once *The 100-Table Banquet* is won, "Keep the party going!" plays encores, each a bit tougher, till the candy's gone, and saves your record. |
| **Cheaper late Plow** | 0.45 | `js/game/rules.js` | The Plow still costs ×1.5 a level early on, but never more than (level + 2) harvests of the best crop at that level. Before, it ran away late (about 1,700 harvests a level at Plow 80, 1.3Q gold); now Plow 81 costs about 40T. |
| **Robot Rescue** | 0.46–0.47 | `robot-lab.html`, `js/robotlab/`, `js/game/rules.js` | A programming puzzle with the Gingerbread Robot. On the farm, the Gingerbread Robot disaster offers it ("Program it!" or "Not now"): yes stops the robot stomping and opens it over the farm at the farm's next puzzle; solving it pays 15 harvests of your current crop per star, counts as beating the robot, brings the robot back to help for a day, and opens the next puzzle; leaving costs nothing. Seen from above on a tray of tiles: lay picture cards (step, turn left, turn right, jump, and a repeat card that holds other cards and goes round 2–6 times, one level deep), press Go, and the robot does them in order, with the card it is on lit up. Pick up every cookie, then roll onto the charger. Rocks stop it (a jump can't clear one), chocolate puddles are sticky (jump them). A wrong program just stops, marks the card where it went wrong, and keeps the cards to fix. Ten puzzles, each with its own cards and a card limit; stars: 3 at par (the fewest cards possible, checked by a solver in the tests), 2 within three more. |
| **Dino Dash** | 0.48–0.49, 0.52–0.53 | `dino-lab.html`, `js/dinolab/`, `js/game/rules.js` | A runner game with the baby candy dino. On the farm, the Dino Egg disaster offers it ("Race it!" or "Not now"): yes hatches the egg and opens it over the farm at the farm's next level; reaching the flag pays 15 harvests of your current crop per star, counts as beating the Dino Egg, adds a pet dino (as catching it does), and opens the next level; a nap costs nothing. Side-on, the dino runs on its own: tap to jump (again in the air for a double jump), hold Duck to duck. Gumdrops, gumdrop towers and chocolate puddles to jump, flying lollipops to duck under; wrapped sweets to grab, and golden eggs (worth 5) up high that need a double jump. A bump costs one of three hearts and slows the dino for a moment; with no hearts left it needs a nap (try again, nothing lost). Ten levels (Meadow Dash, Puddle Path, Lolly Lane, Choc River, Castle Run; then, from 0.52, Gumball Alley, Double Hops, Bouncy Marsh, Choc Lake, Starry Sprint, with gumballs that roll at you once they're close, things in pairs close together (a double jump, or jump then duck), marshmallows that bounce up and down (jump them low, duck them high) and wide chocolate ponds; from 0.53 the ground changes too, one thing at a time from level 6: hills to run up and down, gaps to jump (fall in and the dino bounces out the far side, a heart down) and candy bridges, a high road with the candy over a low road with a thing in the way), each a fixed course that gets faster towards the flag, bringing in one new thing at a time; stars by the share of candy grabbed (3 at 70%). Endless mode speeds up until the dino is tired, for a best score. A robot player in the tests checks every level can be run clean, for 3 stars (at least 2 on Starry Sprint), by the high road or the low. From 0.70, five levels inside modern paintings (15 in all), each bending a rule: Melting Time (Dali: time runs slow then fast in waves, so the world glides then rushes while a jump still covers the same ground; soft clocks to jump and flying watches to duck), Mirror Room (Kusama: an upside-down dino on a mirror ceiling copies every move, and half the things hang from the ceiling in its way), Floating Rocks (Magritte: a day sky over a night street; weak gravity, long floaty jumps over wide open gaps between floating rocks; bowler hats and floating green apples), Boogie Grid (Mondrian: the floor's blocks come and go on the beat, taking turns, flickering just before they change) and The Gallery (the four in a row, through golden frames). A bump tip names the painting's things. From 0.83, five more levels (20 in all), back outside, where the track stops going left to right: Down the Hole (a hole too wide to jump drops the dino into a cosy candy cave with glowing rock-candy crystals; candy drips hang from its roof to duck under, things on its floor to jump, the roof stops a double jump softly; a spring mushroom at the far end sends it up a shaft and out), Flip Side (no jumping: a tap flips gravity, up to a candy ceiling and back, any time; half the things hang from the ceiling, with candy on the side away from each; the big button says Flip), Round the Bend (the track turns corners: the sky stays put while the track and the dino turn about it, so it runs up the screen, then upside down along the top, then down, and round to the start, one giant loop; a clear run round each corner; words stay the right way up), Rewind Run (a bump or a fall sends time back two seconds, played backwards under a soft lilac wash, instead of costing a heart; bump the same thing again and it lets you through, so it always gets to the flag) and The Long Way Home (caves, two bends, and a wall where the track turns right round, so it runs home right to left). The rules are the same runner underneath: the turns are the camera's. From 0.88, thirty more levels (50 in all), five to a world, still each a fixed course a robot player runs clean for 3 stars in the tests. Snowy Peaks: Snowy Hills (snowmen), Slippy Ice (ice patches speed you up by 40%, easing off after), Snowball Roll (snowballs roll at you like gumballs), Igloo Tunnels (long igloos to hold Duck all the way through) and Ski Jump (a ramp launches the dino high over a wide gap; a big friendly snowball rolls along behind, just for show). Under the Sea, where the big button says Swim: no jumping; a tap is a stroke up (as many as you like), gentle gravity sinks you, Duck sinks faster, and the surface is the top. Splash Down (coral and kelp to swim over), Fishy Friends (fish to swim over or run under), Jellyfish Bob (jellyfish bob up and down), Bubble Ride (swim into a bubble and it carries you up over everything for two seconds) and Deep Currents (stretches of current push you up or down). Space: Moon Hop (floaty jumps, as among the floating rocks), Upside Planets (rooms that flip gravity as in Flip Side, in turn with normal ones, with a clear run into each), Loop the Moon (the track loops twice round), Meteor Shower (marshmallow meteors fall and land ahead of you, then sit there to be jumped) and Space Walk (swimming, in space, past floating space rocks). Odd rules: Backwards Day (the camera turned right round from the start), Hide and Seek (things fade away as you get near, leaving a shadow), Twin Dinos (a twin on a shelf upstairs copies every move; half the things are up there in its way, with their candy), Grow and Shrink (the dino grows and shrinks in waves; tiny, lollipops pass over it; big, it's a bigger target) and Opposite Day (on the ground the dino bounces right back up; hold Duck to stay down until it's time to go). Even odder: Shadow Show (everything a dark shadow puppet on a glowing screen, the candy still bright), Pop-Up Book (things fold up out of the page as you near them), Giant Dino (a dino nearly twice as big stomps candy flat; only the crops bump it, so hop those), Pillow Dream (a bump turns the thing into a pillow: no heart lost, just a little slower) and Tippy Land (the world rocks like a boat; only the camera). The finale: Race Mama (Mama Dino runs alongside, sometimes ahead, and you pass her at the end), Egg Roll (you're the egg: faster downhill, slower up), Snow, Sea, Space (three rooms with their own rules), Mixed-Up Run (grow, bounce, twin, giant) and Home to the Nest (a long run through five times of day to Mama's nest at the flag). 0.125 adds levels 51–65: the Candy Fair (trampolines, belts, balloons, towers that need a double jump, magnets), Weather (wind, umbrellas for wide canyons, a dark wood with fireflies), and mixes. |
| **Gum Roll** | 0.54–0.55 | `gum-lab.html`, `js/gumlab/`, `js/game/rules.js` | A rolling game: the Bubblegum Blob rolled into a sticky gumball. On the farm, the Bubblegum Blob disaster offers it ("Roll it up!" or "Not now"): yes rolls the blob and all its gum off the farm and opens it over the farm at the farm's next level; reaching the level's size pays 15 harvests of your current crop per star, counts as beating the blob, and opens the next level; leaving costs nothing. Seen from above: hold a finger where to roll (or arrow keys). Things smaller than about two thirds of the ball stick on and it grows; bigger things are scenery it bumps into (nothing falls off). Twenty-one sizes of things, each about 1.75 times the last: sprinkles, jelly beans, gumdrops, sweets, marshmallows, cupcakes, lollipops, donuts, cakes, candy canes, gumball machines, gingerbread houses, lollipop trees, cotton candy trees, candy castles, jelly hills, rock candy, chocolate hills, soda volcanoes and mountains. The world is made up as you roll (the same every time) and never ends, but it's drawn as a planet seen from above the ball: as the camera pulls back the ground curves, then the horizon and space show, and the last level ends by rolling up the planet. Ten levels (Picnic Patch, Cupcake Corner, Gumdrop Town, Lollipop Woods, Candy Mountains, The Whole Planet, then in space: Star Candy Sky, Comet Chase, Moon Hop, Candy Galaxy), each starting at the size the last ended, from 2 cm to 300 km, about two minutes each; stars for time (3 at par). Boxed in by things too big to roll up, the gum squishes after a few seconds and squeezes out through the gaps, so it can never get stuck. After the planet the ball floats into space (0.55): star candy, space gumballs, space rocks, friendly aliens, rockets, comets, satellites, asteroids, flying saucers, moons, cookie planets, planets, ringed and jelly planets, giant planets, candy suns and galaxies, biggest drawn at the back. Free Roll goes from tiny to a galaxy with no clock, floating into space when the planet is rolled up. Five rule-bending levels (0.81), back on the ground and small again: Hot Day (the gum melts whenever it stops rolling things up, never below its start size), Shy Sweets (candy you could roll up runs away, tied to its spot so it can always be caught), Upside-Down Sticky (only things from about a third of the ball's size to a bit bigger than it stick; smaller ones roll under), Give It Back (an empty world; the ball starts big with 16 things stuck on, and rolling over each candy-shaped spot puts one back and shrinks it, with an arrow to the nearest spot) and Runaway Gumdrop (a giant gumdrop circles a big loop past the start; it's in the way until the ball is big enough, then catching it wins). From 0.89, 55 levels: 16-20 under the sea (shells, crabs, fish, turtles, dolphins, boats, islands, whales), 21-25 inside the house (crumbs, toys, teddies, the cat, furniture, cars, houses), 26-30 odd rules (Magnet Gum, Slippy Floor, Nap Time: only sleeping candy sticks, One Colour: the sticky colour changes every few seconds, Windy Day), 31-35 weather (Snowball, Rainbow Roll: colours in order, Foggy Day, Night Roll, Stormy Day: the wind turns), 36-40 puzzles (Gumdrops Only: count 75, Treasure Hunt: follow the arrow to 6 chests, Big Ones Only, Shadow Land: far things are only shadows, Bouncy Gum: sticks when it lands), 41-45 past the galaxy and back (galaxy clusters, nebulas, the cosmic web; Zoom Down and Tidy the House put things back), 46-50 the tiny world (Shrink Ray: drop your candy to shrink from crumb size to a cell, Cell City: bumped cells split in two, Wiggle Pond, Water Bears: catch the giant one, Back to Big), 51-55 the finale (Hot Beach, Shy Fish, Farm Fields, Runaway Tractor, Roll Up the Farm). From 0.103, 70 levels: 56-70 put the odd rules in the other worlds (Foggy Sea, Night Reef, Windy Shore, Upside-Down Sea, Bouncy Sea, Magnet Toys, Slippy Kitchen, Shy Toys, Shadow House, Melty Sofa, Farm Treasure, Rainbow Toys, Snowy Night, Stormy Farm, Windy Night). Things in front of the ball that would hide it go see-through. A robot player in the tests checks every level can be finished. |
| **Choc Drop** | 0.56–0.57 | `choc-lab.html`, `js/choclab/`, `js/game/rules.js` | A physics puzzle. On the farm, the Chocolate Flood disaster offers it ("Catch it!" or "Not now"): yes drains the flood and its chocolate off the farm and opens it over the farm at the farm's next level; a pour with at least one star pays 15 harvests of your current crop per star, counts as beating the flood, and opens the next level; leaving costs nothing. A leaky chocolate fountain pours onto the crops; before it pours, place wafer planks (click, drag, mouse wheel or Q/E to tilt) and draw candy-pen walls so it runs into the mould. The chocolate is a few hundred drops (sticky, no bounce) that pile and slosh. Stars for the share in the right mould (40/65/85%); nothing is lost, pour again as often as you like. Ten levels: First Pour, Zig Zag, Mind the Gap (pen), Marshmallow Hill, Fan Breeze, Pipe Dream, Two Fountains, Milk and White (each to its own mould), Spinning Lolly, The Big Bake. Each level has a "Show me" answer the tests check gets 3 stars. From 0.69, five rule-bending levels (15 in all): Bouncy Choc (the chocolate bounces off walls), Upside Down (it pours up from the ground and falls up into a mould hanging open at the bottom; too high and it floats off into the sky), Magic Holes (chocolate in the purple hole pops out of the blue one), Wobbly Gravity (gravity swings down, up and down again for a while under a candy lid, then settles down; an arrow shows it) and Topsy-Turvy (bouncy, wobbly and a magic hole). From 0.159, fifteen levels with a new toy each (30 in all; rules in `toys.js`): Seesaw Sam, The Big Wheel (the chocolate turns it), Open Sesame (fill a little cup and a door opens), Choo-Choo Cup (the mould's on a train), Jelly Boing, Crunchy Floor (biscuits that crumble), Strawberry Shower (makes it pink, for a pink mould), Flip Flop (tap a flipper while it pours), Fizz Rocket (a geyser), Share It Out (three hungry moflins), Swirly Whisk (milk and white make swirl), Little Moon (its own pull), Frosty Bridge (chocolate that freezes into a bridge), Tilt the Table (hold a side to lean it) and The Choc-o-Matic (nearly everything). From 0.160, levels 31 to 40 (rules in `tricks.js`; plan in `docs/choc-drop-plan.md`): toys you place yourself (jelly, fan, magnets), a sleepy moflin, balancing scales, a lift and catapult spoons. From 0.161, levels 41 to 50 (rules in `fizz.js`): cold chocolate, candles and ice, soda with floating cups and rafts, bubbles to pop, and conveyor belts. From 0.162, levels 51 to 60 (rules in `snap.js`): dominoes, a liquorice bridge, strings to snip and popping candy. |
| **Caterpillar Crawl** | 0.58 | `crawl-lab.html`, `js/crawllab/`, `js/game/rules.js` | A snake game. On the farm, the Hungry Caterpillars disaster offers it ("Crawl!" or "Not now"): yes sends them off the farm, dropping the crops they carried, and opens it over the farm at the farm's next level; a win pays 15 harvests of your current crop per star, counts as beating the caterpillars, and opens the next level; losing or leaving costs nothing. A 22 x 14 garden grid; arrow keys/WASD (swipe or arrow pad on touch). Leaves make it one longer; eat the level's goal (10 to 24) and it turns into a butterfly. Hedges, rocks and edges just stop it; its own tail or a ladybug costs one of 3 lives per try (back to the start, short, leaves kept). Stars for lives left. Ten levels: Leafy Lawn, Garden Rocks, Hedge Rows, Round and Round (wrapping edges), Two Leaves, Tunnel Garden, Ladybug Lane, The Maze, Speedy Spring, The Big Garden. A robot player in the tests finishes every level. From 0.71, five strange gardens (15 in all): Yesterday's Path (a see-through ghost caterpillar crawls your own path from a few seconds before; bumping it costs a life), Twisty Garden (the side edges join upside down, like a Möbius strip: off the right at the top, back on the left at the bottom, belly showing; matching coloured marks on the edges), Leafy Trail (now and then a seed drops behind the tail and grows into a leaf), Two Hearts (a mirror twin on the other side of a hedge does every move mirrored, and eats the leaves it reaches) and Metamorphosis (twisted edges and the ghost; after 8 leaves a cocoon, then a fast butterfly that flies over hedges and can't bump itself, while a wind that changes now and then blows the leaves along). |
| **Jawbreaker Bounce** | 0.59 | `bounce-lab.html`, `js/bouncelab/`, `js/game/rules.js` | A breakout game. On the farm, the Jawbreaker Hail disaster offers it ("Smash!" or "Not now"): yes sweeps the hail and its crumbs off the farm and opens it at the farm's next level; a win pays 15 harvests of your current crop per star, counts as beating the hail, and opens the next level; losing or leaving costs nothing. Mouse (or arrow keys, or drag) moves the wafer paddle; click or Space launches. Bricks: candy (1 hit), wrapped sweets (2), rock candy (3), licorice (never breaks), sparkly ones drop a treat (wide paddle, three jawbreakers, slow motion, extra try). 3 tries; stars for tries left. After 8 s with no hits and 6 or fewer bricks left, the paddle aims at a brick it can see. Ten levels; a robot player in the tests clears each. From 0.72, five strange levels (15 in all): Gumball Moon (a gumball moon pulls the jawbreaker, bending its path without changing its speed, and it bounces off the moon; after 5 s with no hits the moon dozes and pulls much less, so it can't hold the jawbreaker in orbit for ever), Shy Sweets (sweets with eyes that watch the jawbreaker; the first hit makes one hop to an empty spot away from it, the second breaks it), Snowball (the jawbreaker grows with every smash, up to nearly four times as big, and stays big after a miss), Round Room (a round room, the paddle curved round its edge and going to the side you point at, the arrow keys taking it round; a miss flies out of the room; treats float outwards; the paddle helps aim after 8 s with no hits, however many bricks are left) and Candy Planet (a round room with a moon in the middle and shy sweets round it). |
| **Sugar Blocks** | 0.59 | `blocks-lab.html`, `js/blockslab/`, `js/game/rules.js` | A falling-blocks game in a 10 x 20 well (the Sugarquake's crack). On the farm, the Sugarquake offers it ("Mend it!" or "Not now"): yes closes the cracks and opens it at the farm's next level; same reward and rules as the others. The seven four-block pieces come from a shuffled bag; slide, turn (with nudges off walls), soft and hard drop, a ghost and the next three. Full rows mend. Rubble rows at the start (0 to 8), aftershocks push up rubble (levels 5, 8, 10). Piling to the top shakes the well empty and costs one of 3 tries; rows mended still count. Stars for tries left. Ten levels from 6 to 25 rows; a robot that presses a key every few moments and holds down (like a child) mends each with all its tries in the tests. |
| **Snail Crossing** | 0.60 | `cross-lab.html`, `js/crosslab/`, `js/game/rules.js` | A road-crossing game on a 13-wide board. On the farm, the Giant Hungry Snail offers it ("Help him!" or "Not now"): yes sends the snail away and opens it at the farm's next level; same reward and rules as the others. Hop one square at a time over candy-cart roads and ride floating cookies and gummy turtles (which dip under, with a bubble warning) across the syrup river to the veggie garden; a grassy bank always sits under the garden. Each vegetable reached is eaten (3, or 5 on the last two levels); eat them all to win. A cart, the syrup or riding off the edge costs one of 3 tries and goes back to the start, veggies kept. Standing still by dropped candy for 3 seconds, he nibbles it (just for fun). Stars for tries left. Ten levels; a robot player wins each in the tests. From 0.67, five rule-bending levels (15 in all): Wobbly Carts (lanes that speed up and slow down), Ping-Pong River (cookies that swing back and forth), Boing Boing (jelly trampolines on the grass bounce him up two rows), Dancing Veggies (the veggies slide along the garden and wrap round; hop up when one is right above), and Topsy-Turvy (all of them at once). |
| **Fizz Pop** | 0.63 | `soda-lab.html`, `js/sodalab/`, `js/game/rules.js` | A bubble shooter on a 10-wide honeycomb. On the farm, the Soda Volcano offers it ("Pop them!" or "Not now"): yes cleans up the volcano's sticky splashes and opens it at the farm's next level; same reward and rules as the others. Aim with the mouse (or arrow keys, or drag on touch) and shoot; shots bounce off the walls; aiming dots show the path (shorter on later levels). Three or more of a flavour pop and anything left hanging drops; rocks only drop. A 7+ pop earns a fizz bomb (pops two rings round it). Swap in the next bubble any time. From level 6 the fizz rises a row after several shots that pop nothing (a few times a level). Bubbles past the pink line cost one of 3 tries and the bottom rows fizz away. Pop every flavour to win; stars for tries left. Ten levels from 3 to 6 flavours; a robot player wins each with every try in the tests. From 0.68, five rule-bending levels (15 in all): Rainbow Fizz (every few bubbles is a rainbow that matches any flavour it touches), Mood Bubbles (swirly bubbles change to the next flavour after every shot), Windy Sky (a wind sock shows a new wind each shot that curves it; the aiming dots curve too), Magic Walls (shots go through a side wall and come out the other side) and Fizz Party (all of them). |
| **Mouse Maze** | 0.64 | `maze-lab.html`, `js/mazelab/`, `js/game/rules.js` | A maze chase in a kitchen cupboard. On the farm, the Candy Mice offer it ("Find crumbs!" or "Not now"): yes sends the mice off with what they grabbed dropped, and opens it at the farm's next level; same reward and rules as the others. Steer the mouse with the arrow keys (or WASD, swipe, tap or the arrow pad); it runs until a wall and turns at the next gap. Eat every crumb to win. Sleepy kittens leave their basket one by one; one catching the mouse costs one of 3 tries (crumbs stay eaten). Cheese makes the kittens dizzy so the mouse can boop them home for a rest. Mouse holes link two spots (kittens don't fit); arrow doors go one way. Ten levels from 1 to 4 kittens; a robot player wins every level in the tests (not every try). From 0.66, five rule-bending levels (15 in all): Jelly Doors (jelly doors in two colours swap open and shut every few seconds, flashing just before), Runaway Cheese (the cheese rolls away when the mouse is near, slower than the mouse; corner it), Messy Kittens (kittens drop new crumbs now and then, up to a limit), Butter Floor (on butter the mouse slides straight on and can't turn or turn round), and Off the Shelf (all of them at once). From 0.110, levels 16–30 are Kitten Chase, on the same 15 mazes, played as the kittens: you steer one kitten (tap a kitten, Tab or 1–4 to swap) at a little over the mouse's speed, the others chase by themselves, and a robot mouse eats crumbs and runs from any kitten it can see (how far it sees grows by level; it uses mouse holes, and cheese still makes kittens dizzy so it can boop them home). Cuddle it 3 times (2 on the first level) to win; after each cuddle it's back at its spot and can't be caught for a moment. If it eats every crumb they come back, so nothing is lost. Stars for crumbs saved: 3 if it ate at most 60% of them, 2 if at most all of them once. |
| **Cocoa Pipes** | 0.75 | `pipe-lab.html`, `js/pipelab/`, `js/game/rules.js` | A pipe-connecting game on a snowy grid. On the farm, the Sprinkle Blizzard offers it ("Warm them up!" or "Not now"): yes stops the blizzard and melts its snow, and opens it at the farm's next level; same reward and rules as the others. A kettle pours cocoa when a countdown runs out (or Pour now!); it runs through a pipe in a few seconds and out of each other end; reaching a frozen crop thaws it. Thaw them all to win. No losing: cocoa at an open end waits, then spills (one spill 2 stars, more 1); fix the pipe and it runs on, and if nothing can fix it (a rock, the edge, a wet pipe the wrong way) or it goes round in a loop, it drains back and pours again a few seconds later (thawed crops stay thawed). Levels 1–2: the grid starts full of pipes, click to turn them. Levels 3–10: a line of the next 4 pipes; click a square to lay the first (on a dry pipe it swaps after a moment); T pipes split the cocoa, + pipes let it cross; candy rocks, bolted pipes, two kettles, up to four crops and faster cocoa. Five rule-bending levels: Rainbow Cocoa (red and blue kettles and crops; a pot mixes them to purple for a purple crop), Slippery Ice (flick pipes in from an edge; they slide until they bump into something; click to melt one), Pipe Rain (pipes fall like blocks: steer, turn, drop), Spin Cycle (the whole field turns a quarter every 15 s; crops stay upright) and Snow Globe (a round field in a turning rainbow snow globe). A robot player wins every level with no spills in the tests (`?demo` shows it). |
| **Achoo Flight** | 0.76 | `dragon-lab.html`, `js/dragonlab/`, `js/game/rules.js` | A side-scrolling flyer through a candy sky. On the farm, the Sneezy Sugar Dragon offers it ("Fly it home!" or "Not now"): yes sends the dragon off, gives back the crops it sneezed away, and opens it at the farm's next level; same reward and rules as the others. Hold to flap up, let go to glide down; the sky scrolls by itself. No losing: a bump is a wobble and a moment to get past (no bumps 3 stars, up to two 2, more 1). Pepper flowers give sneezes that smash rock-candy rocks. Levels 1–10 add clouds, a canyon, wind, gumdrop gates, a dark night with glowing sprinkles, soda bubbles, zappy thunderclouds and a long mixed cave. Five rule-bending levels: Flap Time (time only moves while you hold; the mouse aims), Tiny Planet (fly round a little world until every flower blooms), You Are the Wind (the dragon flies itself; click to puff it), Two Skies (one dragon in two skies, one upside down; both must be clear) and The Big Sneeze (fly up a giant dragon's nose, get sneezed back the whole way collecting what's left). A robot player wins every level in the tests (`?demo` shows it). |
| **Gumball Tower** | 0.77 | `tower-lab.html`, `js/towerlab/`, `js/game/rules.js` | A ladder-climbing game up a candy tower. On the farm, the Giant Gumball offers it ("Climb the tower!" or "Not now"): yes sends the gumball rolling off, gives back the crops it squashed, and opens it at the farm's next level; same reward and rules as the others. The gumball machine at the top rolls gumballs down sloping wafer planks; they drop off each plank's open end and sometimes roll down ladders. Arrows walk and climb, Space jumps; turn the crank by the machine to win. No losing: a bonk sends you back to where you last got to (no bonks 3 stars, up to two 2, more 1). Jumping a gumball and picking up sprinkles add sprinkles. Lollipop mallets smash gumballs for 9 s (no climbing while held). Levels 1–10 add broken ladders, taffy belts, lemon-drop lifts, bouncy gumballs, syrup puddles, big and little gumballs and a tall mixed tower. Five rule-bending levels: Ladder Maker (no ladders: click to build up to 6; gumballs use them too), Upside Down (a star flips gravity: walk under the planks and fall upwards off their ends), You Are the Gumball (steer the gumball, faster or slower, hop; three times into the jar without bonking the little climbers), Melting Tower (the floors melt into cotton candy cloud from the bottom; if it catches you it puffs you up, as a bonk) and Inside the Machine (hop up wobbly ledges of gumballs inside the glass globe). A robot player wins every level in the tests (`?demo` shows it). From 0.113, levels 16–30 are Gumball Roller, played as the machine: the machine rolls only when you tap Roll (or the machine, or Space), from a few gumballs that come back one at a time (at most 6 on the tower); later levels let you pick the kind (big, little, bouncy; 1–4). Tap a ladder to make it a chute (1–3 at once by level): gumballs crossing its top always roll down it. A robot climber heads for the crank, jumping gumballs some of the time by level; a bonk sends it down a floor. Win at the level's bonk goal. Reaching the crank sends it back to the bottom and makes it jump a little less well, so play never gets stuck; stars by how often it reached the crank (none 3, once 2). |
| **Piñata Bop** | 0.78 | `whack-lab.html`, `js/whacklab/`, `js/game/rules.js` | A whack-a-mole game in the candy garden. On the farm, the Runaway Piñata offers it ("Bop them!" or "Not now"): yes sends the piñata running off, gives back the crops it bumped, and opens it at the farm's next level; same reward and rules as the others. Little piñatas pop up out of a grid of holes in a set parade; click one while it's up to bop it for candy. No losing: the level ends when the parade does, and stars count misses (ones that duck away unbopped, plus helpers bopped by mistake: 85% or better 3 stars, 60% 2, else 1). Levels 1–10 add more holes, quicker ones, helpers not to bop, pairs, stripy ones that take three bops, peekaboo ones that duck and come back, golden ones (quick, worth five) and a dirt trail showing where the next one tunnels. Five rule-bending levels: You're the Piñata (click a hole to pop up there and grab the candy; duck the giant mallet, whose shadow warns where it lands; stars count bonks), Shh! (piñatas asleep in every hole; bop the drums that pop up between them, since a drum left banging or a bopped sleeper wakes one), Conveyor Belt (the rows of holes slide along), Giant Mallet (it grows with every bop until it covers helpers too) and The Whole Piñata (one giant piñata under the garden: its nose, paws and tail pop out of different holes; bop the nose 12 times). A robot player wins every level in the tests (`?demo` shows it). From 0.112, levels 16–30 are Peekaboo Team, played as the piñatas: tap a hole (or 1–9) to pop that piñata up and again to duck it. Up piñatas collect candy (0.2 a second each, gold holes 3×) until the level's goal. One to three robot farmers with foam lollipop mallets wander; each sees up piñatas in a wedge in front of it (shown on the grass), walks over and swings after a short wind-up; a piñata still up is bonked dizzy for 2.2 s (no candy lost), and one that hid leaves the farmer saying "Huh?". Farmers look round now and then, and on some levels nap; a drum (tap it, or D) calls them all over and then rests 4 s. Stars by bonks (3 within the level's ok, default 2). |
| **Storm Song** | 0.79 | `song-lab.html`, `js/songlab/`, `js/game/rules.js`, `js/game/sound.js` | A copy-the-tune game with the Lollipop Lightning Storm's clouds. On the farm, the storm offers it ("Sing with it!" or "Not now"): yes sends the storm floating off (no more zaps; it held nothing, so nothing comes back) and opens it at the farm's next level; same reward and rules as the others. Each cloud has its own colour and note (a pentatonic scale, so any order sounds nice; new note0–note8 sounds). The storm sings a tune, lighting each cloud with a smooth glow (no flashing); click the clouds in the same order (keys 1–8 count them left to right) and the tune grows a note until it reaches the level's length. No losing: a wrong note has the storm sing the same tune again; stars count wrong notes (none 3, up to two 2, more 1). Levels 1–10 go from two clouds to six, faster beats, drifting clouds, a quiet storm (lights only), a long song starting at five notes and a big fast drifting storm. Five rule-bending levels: Backwards (play it last note first), Duet (you start with any note, the storm copies and adds one, and you take turns to seven notes), Mirror Sky (a mirror down the sky: click the cloud on the other side), Sky Drawing (eight clouds in a ring; the tune draws a star in lightning, two lines more each time, which fades on your turn; drag cloud to cloud to draw it back) and Two at Once (each step is two clouds singing together; click both, either order). A robot player wins every level in the tests (`?demo` shows it). |
| **Lolly Match** | 0.96 | `match-lab.html`, `js/matchlab/`, `js/game/rules.js` | A match-three game, the Lollipop Lightning Storm's second choice: its offer card has "Match lollies!" beside "Sing with it!" (and "Not now"); either sends the storm off, and each game keeps its own level. Swap two side-by-side lollies to make a row of three or more the same colour; they pop, the rest fall and new ones drop in. Four in a row makes a lightning lolly (zaps its row or column when popped); five makes a rainbow swirl (swap it with a lolly to pop every lolly of that colour). Six colours, each its own shape (swirl, star, clover, drop, heart, flower). Goals: pop so many of a colour, clear sleepy storm clouds from squares (big ones take two pops), bring golden sun drops to the bottom (pop under them, or beside them to shake them down a square). No losing: no move limit, a swap that makes no match swaps back for free, a board with no matches shuffles itself; stars by moves (3 up to par, 2 up to half as many again). The sky clears and grows a rainbow as the goals fill. Twenty levels: Sunny Start, Two Colours, Lightning Lolly, Sleepy Clouds, Sun Drops, Rainbow Swirl, Big Sky, Grumpy Clouds, Heart Board, The Big Storm; then strange ones: Floaty Lollies (gravity up), Sideways Wind (gravity left), Ring Around, Topsy Turvy (gravity turns after every move), Diamond Sky, Rainbow Rain (special lollies fall in), Only Three (three colours), Twin Skies, Spinning Storm and The Rainbow Storm. A finish pays 15 harvests of your current crop per star, counts as beating the storm, and opens the next level. A robot player (also `?demo`) finishes every level in the tests. |
| **Lullaby Hop** | 0.82 | `lull-lab.html`, `js/lulllab/`, `js/game/rules.js`, `js/game/disasters.js` | A timing game with the Giant Jelly Bunny. On the farm, the bunny offers it ("Pat it to sleep!" or "Not now"): yes sends it off to bed with the crops it took given back, and opens it at the farm's next level; same reward and rules as the others. The bunny bounces on a jelly trampoline; click or press Space just as it lands (a ring closes in to show when; a pat just after the landing still counts) and the next bounce is lower, until it curls up asleep. No losing: a missed landing has it giggle and bounce a little higher, and a tap at the wrong time is only a miss; stars count misses (up to two 3, up to six 2, more 1). Each pat plays the next note of a little lullaby. Levels 1–10 add speed, wobbly bounces, two and three bunnies in their own rhythms, stars to catch at the top of a bounce, an alarm clock to click before it rings (ringing wakes everyone up a bit), and a queue of baby bunnies hopping on as others go to bed. Five rule-bending levels: Backwards Bounce (pat at the top, not the bottom), Pillow Fort (tap while it's up high to drop a pillow; never as it lands), You're the Bunny (stay awake: pats send you higher, up to the moon), Dream Hop (the dream's gravity drifts, so bounces stretch and squash in time) and The Giant Bunny (it hops across the farm, landing somewhere new each time: click its shadow). 0.125 adds levels 16–30: hopping between trampolines, twins, hiccups, a fading bunny, the moon, counting sheep, a choir, a ceiling bunny, a clock shop, one that speeds up, and mixes. A robot player wins every level in the tests (`?demo` shows it). |
| **Toasty Space** | 0.84 | `toast-lab.html`, `js/toastlab/`, `js/game/rules.js`, `js/game/disasters.js` | A space game with the Marshmallow Meteors. On the farm, the meteors offer it ("Toast them in space!" or "Not now"): yes stops them falling and opens it at the farm's next level; same reward and rules as the others. A little rocket floats after the mouse (or the arrow keys) and puffs warm air (click, or hold Space). A toasted meteor splits into two smaller ones, those into two tiny ones, and a tiny one pops into a s'more; everything wraps round the screen edges. No losing: a bump only makes the rocket sticky for a moment, with a short safe time after; stars count bumps (up to one 3, up to four 2, more 1). Levels 1–10 add speed, more waves, tiny swarms, big ones that take two puffs, comets that cross after a warning lane, and a space breeze. Five rule-bending levels: Cocoa Mug (a giant mug in the middle pulls everything in; dunk meteors in it, and a splash counts as a bump), Sticky Space (two of a size that touch clump into a bigger one), Twin Rockets (a mirror rocket copies you and puffs too), Puff Power (no engines: each puff pushes you backwards) and You're the Meteor (you're the marshmallow: float into the s'more bits to grab them while campfire stars puff flames). A robot player wins every level in the tests (`?demo` shows it). |
| **Snack Toss** | 0.85 | `snack-lab.html`, `js/snacklab/`, `js/game/rules.js`, `js/game/disasters.js` | A throwing game with the Gummy Monster. On the farm, the monster offers it ("Feed it snacks!" or "Not now"): yes sends it off for a nap and opens it at the farm's next level; same reward and rules as the others. Press, pull back and let go to lob a snack in an arc (a dotted line shows the path, shorter on later levels) into the monster's open mouth. Its tummy is see-through: eaten snacks pile up inside and it gets rounder until it's full and curls up asleep. Three snacks to pick from on a picnic cloth; each does something (a chilli gives hiccups, fizzy candy a burp, a lemon or pickle gets spat out). A thought bubble shows a craving, always in the tray, that fills it twice as fast. No losing: stars count misses (up to two 3, up to five 2, more 1). Levels 1–10 add a hopping monster, cravings, a far-off monster with a small mouth, a jelly wall, a picky eater (only what it craves), wind, two monsters and a walking monster. Five rule-bending levels: Upside Down (gravity pulls up), Snack Rain (no throwing: move the monster to catch falling snacks and dodge the sour ones), Bubble Burps (burp bubbles carry snacks off until you click to pop them), You're the Snack (fling yourself in, with one wiggle-hop in the air) and Bounce House (bouncy floor, ceiling and walls). A robot player wins every level in the tests (`?demo` shows it). |
| **Gust Glider** | 0.86 | `glide-lab.html`, `js/glidelab/`, `js/game/rules.js`, `js/game/disasters.js` | A flying game with the Cotton Candy Tornado. On the farm, the tornado offers it ("Fly up and catch them!" or "Not now"): yes sends it off with the crops it took given back, and opens it at the farm's next level; same reward and rules as the others. One button: hold (mouse or Space) to lift the glider's nose, let go and it settles back into a glide; holding on loops the loop, which is how you turn round. The tornado tosses crops up and they float down on fluff parachutes; fly into them to catch them. The tornado's funnel lifts you and swirls you sideways; the sky wraps at the sides; the grass bounces you back up. No losing: a crop that lands is just a miss, and a drippy cloud only makes you soggy and slow for a moment; stars count both (up to two 3, up to five 2, more 1). Levels 1–10 add loops, more crops at once, a wandering tornado, gust clouds, drippy clouds, a stronger spin, two tornadoes and a big storm. Five rule-bending levels: Topsy-Turvy (the whole sky flips over every few seconds), Kite Day (you're a kite on a string: the pointer moves you along the grass, hold to reel in), Twister Tag (the tornado chases you and spins you up if it catches you), Balloon Crops (the wind blows down and the crops float up on balloons) and You're the Twister (you're the tornado: hold to suck up spilled crops, three at a time, and let go over the field to plant them back). A robot player wins every level in the tests (`?demo` shows it). |
| **Cloud Hop** | 0.87 | `cloud-lab.html`, `js/cloudlab/`, `js/game/rules.js`, `js/game/disasters.js` | A bounce-upwards game with the Sky Whale. On the farm, the whale offers it ("Hop up to it!" or "Not now"): yes sends it off with the crops it slurped given back, and opens it at the farm's next level; same reward and rules as the others. A gummy bear bounces from cloud to cloud by itself; the mouse (or arrow keys) steers it left and right, and the sky wraps at the sides. Landing on the big cloud at the top pats the whale's nose and ends the level; crops on balloons along the way are a bonus. No losing: missing a cloud just drops you onto a lower one (or the haystack at the bottom), and every level is built so each cloud is within a bounce of the next. Stars count falls of more than a few clouds (up to two 3, up to five 2, more 1). Levels 1–10 add height, sliding clouds, pink puffs that pop after a bounce and grow back, springs, wind, little clouds and rain clouds you fall through. Five rule-bending levels: Down We Go (the whole sky upside down), Peekaboo Clouds (clouds only show when you're near), Sideways Sky (gravity pulls sideways; the mouse goes up and down), Whale Spout (clouds too far apart for a bounce, but landing as a baby whale spouts shoots you way up) and You're the Cloud (the bear bounces only on a cloud you move). 0.125 adds levels 16–30: bubbles, moon bounces, lift clouds, birds, clouds that take turns, rainbow rides, shrinking clouds, a rocking sky, Whale Tag (the whale floats off higher when tagged), a round sky about a tiny planet, and mixes. A robot player wins every level in the tests (`?demo` shows it). |
| **Popcorn Pinball** | 0.92 | `pinball-lab.html`, `js/pinlab/`, `js/game/rules.js`, `js/game/disasters.js` | A pinball game with the Popcorn Storm. On the farm the storm offers it ("Play pinball!" or "Not now"): yes stops the storm and wipes up its butter, and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the storm, and opens the next level; leaving costs nothing. A popcorn ball on a tilted table: hold to pull the plunger and let go to launch (left alone for 6 s it launches itself); two flippers (Z / ← and / / →, or tap a side); red corn-pot bumpers kick the ball away and add 1 popcorn each, top lanes 1 (all three lit +6), drop targets 2 (all down +8), the spinner 2. Fill the bucket to the level's goal to win. No fail state: a ball past the flippers comes back to the plunger and the popcorn stays (a roll-out within 4 s of a launch is free); stars: 3 for no roll-outs, 2 for up to two, else 1. A ball stuck still for 3 s gets a nudge. 15 levels: First Pops, Corn Lanes, Kernel Targets, Spinner, Busy Pots, Wiggly Pots, Little Flippers, Two Balls, Windy Table, Big Popper; then Moon Bounce (low gravity), Upside Down (the table drawn turned over), Growing Ball (each pop makes it bigger, up to a size that still fits the plunger lane), Tiny Triplets (three tiny balls) and Popcorn Party. The first two levels have a post between the flippers. A robot player that flips when the ball comes down checks every level can be won, even when it misses a third of its flips. |
| **Balloon Pop** | 0.97 | `balloon-lab.html`, `js/balloonlab/`, `js/game/rules.js`, `js/game/disasters.js` | A balloon-popping game like Pang, with the Runaway Balloons. On the farm the balloons offer it ("Pop them!" or "Not now"): yes sends the balloons off and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the disaster, and opens the next level; leaving costs nothing. Tap to walk the farmer there and shoot a licorice lace up (or ← / → and Space). A popped balloon splits into two smaller ones (four sizes); the smallest drop a candy to catch. No fail state: a bump makes the farmer dizzy for a moment, then safe for a bit; stars: 3 for no bumps, 2 for up to three, else 1. 15 levels: First Pop, Big Balloon, Two Balloons, Giant Balloon, Shelves (wafer shelves stop the lace), Balloon Party, Double Lace (two laces at once), Big Bunch; then Moon Balloons (low gravity), Windy Day, Sticky Lace (laces hang from the sky), Floaty Bubbles (drift in straight lines), Tiny Swarm, Rainbow Balloon (pop it to freeze the rest) and Balloon Parade. On an upright phone the field is 560 wide and the level squeezes to fit. A robot player that dodges and shoots checks every level can be won with 2 stars or more, at both widths. |
| **Star Lander** | 0.98 | `lander-lab.html`, `js/landerlab/`, `js/game/rules.js`, `js/game/disasters.js` | A lander game like Lunar Lander, with the Shooting Star Shower. On the farm the shower offers it ("Fetch them!" or "Not now"): yes stops the shower and sweeps up its stardust, and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the disaster, and opens the next level; leaving costs nothing. A gumdrop rocket over a candy moon: hold Puff! (Space / ↑, or touch the field) to fly up, ◀ ▶ (← →) to puff sideways; a gentle brake makes it easy to stop. It starts on the home pad; land gently (falling slower than 75, sideways under 60) on each star's pad to scoop the star, fly through floating stars, then land home by the flag. The feet glow green when it's slow enough. No fail state: setting down gently anywhere just rests; too fast, a rock or the cave roof is a bonk that bounces it off, then 1.5 s safe; stars: 3 for no bonks, 2 for up to three, else 1. 15 levels: First Landing, Two Stars, Hilltops, Little Pads, Floating Stars, Rocky Sky (drifting rocks), Windy Moon, Star Cave (a roof); then Floaty Moon (low gravity), Heavy Planet (strong gravity, strong puffs), Sliding Pads (floating cookie pads that slide, and carry you; you can fly up through them), Jelly Moon (the ground bounces you, no bonks), Upside-Down Sky (drawn turned over; the rules are the same), Dark Side (only round the rocket is lit; stars twinkle) and Star Party. The ground is the same for a level every time. On an upright phone the field is 560 wide and the level squeezes to fit. A robot pilot checks every level can be won with 2 stars or more, at both widths. |
| **Jelly Jar** | 0.99 | `jar-lab.html`, `js/jarlab/`, `js/game/rules.js`, `js/game/disasters.js` | A falling-capsule puzzle like Dr. Mario, with the Grape Jelly Ooze. On the farm the ooze offers it ("Clear the jar!" or "Not now"): yes scoops up the ooze and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the disaster, and opens the next level; leaving costs nothing. Jelly blobs are piled up from the bottom of the jar (no gaps under them, never three of a flavour in a line). Two-flavour jelly beans fall in one row per level-speed second; slide (◀ ▶, ← →), turn (⟳, ↑/X; nudges off a wall), hold ▼ / ↓ to fall faster, Space drops; tapping a column slides the bean there, tapping the bean turns it. Four or more of a flavour in a line (beans and blobs) clear; loose halves fall (a joined pair falls together, and stays up if one half is held); another line from the fall is a combo. A next-bean preview and a faint landing guide. Helping hand: 40% of bean halves take the flavour of a blob still in the jar. No fail state: when a new bean can't come in, the jar gets a shake and every loose bean pours out (blobs stay); stars: 3 for no spills, 2 for one, else 1. 15 levels: First Jar (2 flavours), Three Flavours, Bigger Jar, Busy Jar, Faster Beans, Tall Jar, Four Flavours, Big Party; then Rainbow Beans (match any flavour), Tough Blobs (two clears each), Sprinkle Bombs (a bomb in a line clears the 3×3 round it), Wiggle Jar (blobs hop to an empty spot beside them every few seconds), Skinny Jar (5 wide), Upside-Down Jar (drawn turned over; the rules are the same) and Jelly Party. A robot player that looks one bean ahead checks every jar can be cleared. |
| **Donut Defense** | 0.100 | `donut-lab.html`, `js/donutlab/`, `js/game/rules.js`, `js/game/disasters.js` | A missile-defence game like Missile Command, with the Donut Drop. On the farm the drop offers it ("Pop the donuts!" or "Not now"): yes stops the drop and sweeps up the glaze and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the disaster, and opens the next level; leaving costs nothing. Donuts fall toward six crop patches. A tap on the sky makes the nearest sprinkle tower (one, or three from level 4) fire a rocket there (at most 3 in the air per tower); it puffs into a sprinkle cloud that pops donuts it touches, and each popped donut puffs too (combos). Keys: arrows move an aiming ring, Space fires. A landed donut is a thud and squashes a patch for 7 s (it grows back). No fail state: the wave ends when every donut has popped or landed; stars: 3 for no thuds, 2 for up to 2, else 1. 15 levels: First Donuts, More Donuts, Two at Once, Three Towers, Faster Donuts, Donut Holes (small, quick), Splitting Donuts (two holes part way down), Wobbly Donuts, Rolling Pin (drops them from above), Windy Day, Giant Donuts (three puffs, shrinking), Sneaky Donuts (fade in and out), Night Bakery (dark, the donuts glow), Donut Storm and Donut Party. A robot player that leads its shots checks every level, wide and on a narrow phone field. |
| **Cupcake Rally** | 0.100 | `rally-lab.html`, `js/rallylab/`, `js/game/rules.js`, `js/game/disasters.js` | A bat-and-ball game like Pong, with the Cupcake Rain. On the farm the rain offers it ("Let's rally!" or "Not now"): yes stops the rain and wipes up the frosting and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the disaster, and opens the next level; leaving costs nothing. A long picnic table, upright on every screen: your tray at the near end follows a finger (or the mouse, or ← →); a friendly gummy bear's tray at the far end. Where the cupcake hits a tray sets its angle; it speeds up 6% a hit, up to the level's cap. Each cupcake is served toward the bear after a short wait, and the bear always returns a serve; otherwise it misjudges a level-set share of shots. Past the bear is a point; past you is a miss and the cupcake comes back. No fail state: reach the level's points to win; stars: 3 for up to 1 miss, 2 for up to 3, else 1. 15 levels: First Rally, Quicker Cupcake, Busy Bear, Gumdrop Bumpers, Two Cupcakes, Sprinkle Wall (bricks pop), Curly Cupcake (curls the way your tray slid), Windy Picnic, Sliding Gate (a wall with a moving gap; only your cupcakes bump it), Three Cupcakes, Sneaky Cupcake (fades in the middle), Wandering Bumpers, Jelly Middle (slows it), Speedy Rally and Cupcake Party. A robot player checks every level can be won. |
| **Monster Lemonade** | 0.101 | `lemon-lab.html`, `js/lemonlab/`, `js/game/rules.js`, `js/game/disasters.js` | A colour-mixing game at a lemonade stand, with the Lemonade Leak. On the farm the leak offers it ("Open a stand!" or "Not now"): yes mops up the leak and opens it over the farm at the farm's level; a win pays 15 harvests of your current crop per star, counts as beating the disaster, and opens the next level; leaving costs nothing. Monsters line up behind the counter, each drawn in the colour of the drink it wants (1 to 3 at once; tap one to serve it). Tap jars to add scoops: lemon, strawberry, blueberry and cream mix like paint between palette colours (yellow, red, blue; orange, green, purple; cream makes it paler); sugar and ice are counted and don't change the colour. The cup holds a level-set number of colour scoops; Tip out empties it. A drink is right when its colour mix has the same proportions as the order (2:2 is 1:1) and the sugar and ice are exact. A wrong drink is spat out in a spray of its colour with one hint (a fruit it doesn't want, one that's missing, more or less of one, sweeter or less sweet, more or less ice), and the monster waits for another. No fail state; stars: 3 for none spat out, 2 for up to 2, else 1. 15 levels: First Cups, Blueberries, Colour Mixing (colour only from here, mostly), Sugar Please, Two in Line, Just a Bit More (2:1 mixes), Creamy Colours, Ice Cold, Mystery Mixes, Chameleon (its colour swaps between two drinks every 4 s), Busy Stand, Night Stand, Upside-Down Stand, Giant Monster (a giant cup at the end) and Monster Party. A robot player checks every level. |
| **Syrup Shove** | 0.106 | `shove-lab.html`, `js/shovelab/`, `js/minilab/shell.js`, `js/game/rules.js`, `js/game/disasters.js` | A crate-pushing puzzle for the Syrup Spill (Sokoban-like). Syrup puddles can't be walked through; a crate pushed into one sinks and plugs it, leaving floor. Plug them all. Unlimited undo and start over; stars by steps against the fewest possible (found by a solver, which the tests check and the demo robot uses). 15 levels adding butter (crates slide), one-way toffee arrows, spare crates and strong arms (push a row). On the farm: "Plug it!" ends the spill; a win pays 15 harvests per star. |
| **Cream Surf** | 0.106 | `surf-lab.html`, `js/surflab/`, `js/minilab/shell.js`, `js/game/rules.js`, `js/game/disasters.js` | A one-touch surfing game for the Whipped Cream Wave: hold to press down the cream hills, let go to fly off the tops. Never stops (a minimum speed), so every ride finishes; stars by cherries, which hang along the robot's ride so all can be reached. 15 levels adding choppy and giant waves, bubbles, wind, low gravity, bouncy jelly cream, sunset and night. On the farm: "Surf it!" ends the wave; a win pays 15 harvests per star. |
| **Lighthouse Steer** | 0.106 | `fog-lab.html`, `js/foglab/`, `js/minilab/shell.js`, `js/game/rules.js`, `js/game/disasters.js` | A foggy boat-steering game for the Cotton Candy Fog. Steer to the dock; the boat's lantern clears fog nearby, the dock's light blinks through it (with an edge arrow), and lighthouses passed light up and clear fog for good. Rocks bonk the boat back; stars by bonks. Seas are generated once per level and always have a way through. 15 levels adding thick fog, small lanterns, currents, whirlpools, drifting icebergs, night, returning fog and a floating dock. On the farm: "Set sail!" lifts the fog; a win pays 15 harvests per star. |
| **Hive Herd** | 0.106 | `hive-lab.html`, `js/hivelab/`, `js/minilab/shell.js`, `js/game/rules.js`, `js/game/disasters.js` | A herding game for the Gummy Bees: bees near the flower you move follow it (round hedges along its trail) into their hive. Stars by time against a par. 15 levels adding wild flowers, wind, coloured hives, sleepy and shy bees, honey, night and mazes; the meadow turns on its side on tall phones. 0.125 adds levels 16–30: gates, paint puddles, dandelions, snail hives, rabbit holes, the Queen, butterflies, breezy lanes, dozy bees, and mixes. On the farm: "Herd them!" sends the bees off (dropping crops they took); a win pays 15 harvests per star. |
| **Fair Race** | 0.107 | `race-lab.html`, `js/racelab/`, `js/minilab/shell.js`, `js/game/rules.js` | A kart racing game, offered by the Farm Fair: a farm event, not a disaster (first about 4 minutes after the second island, then about every 20, only when nothing else is on). The kart drives itself and follows the road unless steered (point, drag or arrow keys); prize boxes give a boost, a gumball (spins the kart ahead) or syrup to drop. The others ease off or catch up so it stays a race; nobody gets lost and every racer finishes. Stars by place (1st 3, 2nd 2, else 1). 15 levels adding syrup, bumpers, jelly ramps, ice, a shortcut bridge, a figure-of-eight, night and a 3-lap Grand Prix. 0.129 adds levels 16–30: the moon, rolling gumballs, bubble and rocket prizes, conveyor belts, giant cupcakes, cannons, wind, teacups, a candy train, a race against the Ant King (fast, but stops for coffee), and mixes. A finish pays 15 harvests per star. |

## 13. Next / parked

- **Land price tuning:** revisit after more play (§7.3).
- Open questions in §11.
