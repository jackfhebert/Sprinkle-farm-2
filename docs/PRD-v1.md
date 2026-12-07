# Sprinkle Farm — v1 PRD (retrospective)

**Status:** Shipped. This document records v1 *as built*, reverse-engineered
from the deployed app's production bundle (Google AI Studio export, Cloud Run).
It is the baseline for v2 work in this repo.

**Source of truth:** the deployed bundle as of 2026-12-07. Where the code and
its naming disagree (e.g. burglars' `goldStolen`), this doc describes what the
code *does*.

---

## 1. Summary

Sprinkle Farm is a single-screen, click-driven idle/incremental farming game
with a candy theme. The player plows grass, plants candy crops, and harvests
them for gold. Gold buys upgrades that multiply income, unlock better crops,
open larger and stranger-shaped farms, and hire automated helpers. Foxes and
burglars periodically raid the crops; clicking them scares them off for a
bounty. Over-expanding the helper workforce while hoarding gold triggers a
"revolution" that wipes the farm.

## 2. Goals (v1)

- A toy that's instantly understandable: one action (click a tile) drives the
  whole core loop.
- A long incremental tail: exponential crop values and upgrade costs give
  something to buy for a long time.
- Light interruption gameplay (foxes/burglars) so the screen never goes fully
  idle.
- A joke "hubris" punishment for over-automation.

### Non-goals (v1)

- Persistence / save games.
- Sound, music, accessibility features, settings.
- Accounts, leaderboards, multiplayer, monetization.

## 3. Platform & tech

| Aspect | v1 |
|---|---|
| Delivery | Static web app (Vite build) served from Google Cloud Run |
| Stack | React 19, Tailwind CSS, framer-motion (UI animation), lucide-react (icons) |
| Rendering | Farm, crops and characters drawn on one full-screen `<canvas>` via `requestAnimationFrame`; HUD/shop is React DOM layered on top |
| Simulation | One `setInterval` tick every **100 ms** updating the whole game state |
| Input | Mouse (hover + click) and touch (`touchstart`) |
| Layout | Full viewport; HUD stacks on mobile, splits left/right on `md:` and up |
| Extras | AI Studio's service worker + websocket interceptor scripts are injected; page `<title>` is the AI Studio default ("My Google AI Studio App") |

## 4. Core loop

Each tile cycles through states on click:

```
GRASS ──click──▶ PLOWED ──click──▶ PLANTED → GROWING → READY ──click──▶ PLOWED (+gold)
```

- **Plow:** grass → plowed. Free.
- **Plant:** plowed → planted with the player's current **Active Crop**
  (always the best unlocked crop). Free.
- **Grow:** planted/growing tiles gain **0.5% per tick** → 100% in
  **20 seconds**. All crops grow at the same rate.
- **Harvest:** ready → plowed; awards `cropValue × plowLevel` gold.

Clicking a tile in any other state (planted/growing) does nothing.

## 5. Economy

### 5.1 Starting state

Gold 0 · Level 1 · Plow Lv 1 · Helper Speed Lv 1 · no helpers · 3×3 square
farm, all grass.

### 5.2 Upgrades (HUD shop)

Buttons are disabled while the player can't afford them. Costs are floored.

| Upgrade | Cost formula | Effect |
|---|---|---|
| **Plow** | `10 × 1.5^(plowLevel−1)` | +1 Plow level: multiplies all harvest income and may unlock a new crop (§5.3) |
| **Level N+1** | `50 × 2^(unlockedLevel−1)` | Unlocks the next farm level (does **not** switch to it) |
| **Helper** | `500` flat, each | Adds one automated helper to the current farm |
| **Speed** | `200 × 2^(helperSpeedLevel−1)` | +1 helper speed level (movement and work speed) |

### 5.3 Crops

26 crops. A crop's base value is roughly 2.5× the previous one.

**Unlock rule:** the crop tier equals the number of primes ≤ `plowLevel`.
New crops arrive at Plow levels 2, 3, 5, 7, 11, 13, 17, 19, 23, … (the 26th
crop needs Plow Lv 97). Planting always uses the highest unlocked crop; there
is no crop picker.

| # | Crop | Base value | Unlocks at Plow Lv |
|---|---|---:|---:|
| 1 | Sprinkle Tree | 10 | 1 |
| 2 | Donut Bush | 25 | 2 |
| 3 | Cake Vine | 60 | 3 |
| 4 | Lollipop Sunflower | 150 | 5 |
| 5 | Brownie Tree | 400 | 7 |
| 6 | Macaron Mushroom | 1,000 | 11 |
| 7 | Cookie Cactus | 2,500 | 13 |
| 8 | Gumdrop Flower | 6,000 | 17 |
| 9 | Cotton Candy Cloud | 15,000 | 19 |
| 10 | Jelly Bean Stalk | 40,000 | 23 |
| 11 | Pretzel Palm | 100,000 | 29 |
| 12 | Marshmallow Mound | 250,000 | 31 |
| 13 | Licorice Ladder | 600,000 | 37 |
| 14 | Taffy Tulip | 1.5M | 41 |
| 15 | Caramel Cane | 4M | 43 |
| 16 | Peppermint Pillar | 10M | 47 |
| 17 | Fudge Fern | 25M | 53 |
| 18 | Sorbet Shrub | 60M | 59 |
| 19 | Truffle Tree | 150M | 61 |
| 20 | Nougat Nettle | 400M | 67 |
| 21 | Praline Poplar | 1B | 71 |
| 22 | Sherbet Shelf | 2.5B | 73 |
| 23 | Marzipan Maple | 6B | 79 |
| 24 | Toffee Thistle | 15B | 83 |
| 25 | Brittle Bush | 40B | 89 |
| 26 | Ganache Grove | 100B | 97 |

Crops 1–12 have bespoke canvas art that grows with progress and gains a
"ready" flourish (e.g. sprinkles on the Sprinkle Tree, frosting on donuts,
orbiting crumbs on the Brownie Tree). Crops 13–26 share a generic
hue-shifted star/hexagon that glows when ready.

### 5.4 Other income

| Source | Gold |
|---|---:|
| Scare adult fox | 50 |
| Scare baby fox | 20 |
| Catch burglar | 100 |

## 6. Levels & farm shapes

- Unlocked levels appear as numbered buttons in the **Levels** panel; clicking
  one (including the current one) starts that level.
- **Starting a level resets the farm:** new tile layout, all grass, and all
  foxes, burglars **and helpers are removed**. Gold and all upgrade levels
  carry over.
- Shape cycles every 6 levels: `(level−1) mod 6`.
- Size is `3 + (level−1)` tiles square, except USA and Globe, which are fixed.

| Level | Shape | Grid |
|---|---|---|
| 1, 7, 13… | Square | 3, 9, 15… |
| 2, 8, 14… | Circle | 4, 10, 16… |
| 3, 9, 15… | Star (5-point) | 5, 11, 17… |
| 4, 10, 16… | Triangle | 6, 12, 18… |
| 5, 11, 17… | USA (bitmap) | 15×15 |
| 6, 12, 18… | Globe (bitmap, 3 balloon shapes) | 45×45 |

Square/circle/star/triangle edges get a small sine/cosine wobble so outlines
look organic. Level count is uncapped.

**Tile size** scales with grid: 48 px (≤15), 24 px (16–30), 16 px (31–50),
12 px (>50). At ≤20 px tiles render as circles instead of rounded squares.

## 7. Helpers

- Hired for 500 gold; spawn at the farm centre.
- AI each tick, when idle: pick a random **READY** tile; if none, a random
  **GRASS** tile; if none, a random **PLOWED** tile.
- Walk toward the target at `0.1 × helperSpeedLevel` tiles/tick.
- On arrival, work for `max(5, floor(20 / helperSpeedLevel))` ticks, then apply
  the same action a click would (plow / plant best crop / harvest for
  `value × plowLevel`).
- A pulsing ring is drawn around a working helper.
- Helpers ignore foxes and burglars.

## 8. Threats

Only one fox group and one burglar can be on the farm at a time; new spawns
are rolled only while none are present.

### 8.1 Foxes

- **Spawn chance per tick:** `0.005 + 0.0005 × level` (≈5%/s at level 1).
- **Group:** 20% chance of a family (1 adult + 5 babies), otherwise a single
  adult. Above level 5, add `(level−5)` extra foxes (×3 for families).
- Enter from the **left** edge at 0.15–0.20 tiles/tick.
- Each fox targets a random planted/growing/ready tile, walks to it, and
  **eats** it (tile → PLOWED, crop lost). Adults leave after 2 crops, babies
  after 1. They also leave when no crops remain.
- **Click/tap a fox** (30 px radius; 20 px for babies) to remove it for a
  bounty. A "CANDY BLAST!" burst plays.
- HUD shows an orange **"Fox Alert! N Foxes!"** badge while any are present.

### 8.2 Burglars

- **Spawn chance per tick:** `0.0016 + 0.0002 × level` (≈1.8%/s at level 1).
- Enter from the **right** edge at 0.1 tiles/tick.
- Behaves like a fox but destroys up to **5** crops before leaving. Despite
  the `goldStolen` field name, burglars **never take gold**.
- Click/tap (30 px radius) for 100 gold and the same burst effect.
- HUD shows a black **"Burglar Alert!"** badge.

## 9. Helper Revolution (fail state)

Checked every tick: if the player has **more than 10 helpers (11+) and more
than 1,000,000 gold**:

- Gold → 0; all helpers, foxes and burglars removed; every tile → grass.
- Upgrade levels, unlocked levels and the current farm shape are kept.
- Full-screen red modal: **"Revolution!"** — *"THE HELPERS HAVE REVOLTED!
  They've taken your gold, your crops, and left for a better life!"* —
  dismissed with **"I understand my hubris."**

The rule is not explained anywhere in the UI beforehand.

## 10. UI

- **Intro modal** on load: "Sprinkle Farm — Welcome to the sweetest farm
  ever! Plow the grass, Plant sprinkle trees, and Harvest them for gold!"
  → **Start Farming**. The simulation runs behind it.
- **Stats bar** (top-left): Gold (locale-formatted), Level, Shape, Active Crop.
- **Alerts** under the stats bar (fox / burglar).
- **Shop** (top-right; horizontal scroll row on mobile): Plow, Level N+1,
  Helper, Speed, then the Levels panel.
- **Hint pill** (bottom centre): "Click tiles to Plow → Plant → Harvest |
  Click Fox to scare it!"
- **Hover cursor:** on desktop the hovered tile shows a little farmer
  (blue shirt, yellow hat, pipe) and a highlight outline.
- **Palette:** grass `#86efac`, plowed `#78350f`, planted soil `#451a03` on a
  stone-100 background; white translucent cards with amber accents.

## 11. Known issues & gaps in v1

Recorded so v2 can decide what to keep, fix or drop.

1. **No persistence:** refresh loses everything.
2. **Level switching fires your helpers** without warning, and re-clicking the
   current level wipes the farm.
3. **Revolution is undisclosed** and can trigger instantly on purchase of the
   11th helper if gold is already over 1M.
4. **Burglars are mislabelled:** code and theme imply gold theft, but they
   only destroy crops.
5. **Simulation is tied to the tab:** the 100 ms interval throttles or stops
   in background tabs; no offline progress.
6. **Late crops lack art:** 14 of 26 crops use a generic shape.
7. **Uncapped growth:** farms grow forever (level 50 is a 52×52 grid at 12 px
   tiles); costs and values eventually exceed safe integer precision
   (Ganache Grove × high Plow levels).
8. **Touch input may double-fire:** `touchstart` acts on the tile and a
   synthesized click may act again. Needs verification on device.
9. **Dead state:** `playerPosition` and per-tile `lastUpdate` are stored but
   unused; helper `speed` is always 0.1.
10. **Default page title** "My Google AI Studio App"; AI Studio service-worker
    and websocket shims ship in production.
11. **No crop choice:** planting always uses the newest crop, so there's no
    decision to make once a crop unlocks.
12. **Accessibility:** canvas-only playfield, no keyboard input, no
    screen-reader text, tiny HUD text on mobile (8–10 px).
