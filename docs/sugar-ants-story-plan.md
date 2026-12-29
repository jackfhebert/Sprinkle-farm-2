# Sugar Ants: The 10-Arc Story & Campaign Plan

> **Status:** High-level story plan locked in. Existing `js/antlab/` levels are finalized as **Act 0: The Sugar Wars** (122 pages, untouched). Arc 1's cutscene art (`4/4`) and Arc 2's opener (`1/4`) are generated and checked into `assets/story/`; the remaining 35 beats have locked-in prompts ready in [`assets/story/manifest.json`](../assets/story/manifest.json).

---

## Act 0: The Sugar Wars *(Existing — Locked In)*

All **122 existing pages** in `js/antlab/` remain exactly as they ship today:

- **Levels 1–76:** Classic path defense, culminating in *The King Ant* (who only wants coffee).
- **Levels 77–91:** *Ant Raid* — play as the ants invading towers and digging tunnels.
- **Levels 92–98:** *The Underneath* — tilted 2.5D open mazes, melting rain, snails, falling furniture, size zones, and the Pop-Up Cake.
- **Levels 99–107:** *The Way to Space & Candy Space* — sugar rocket, lift-off, spinning worlds, wormholes, and black holes.
- **Levels 108–116:** *The Big Boards & Hordes* — mega levels (*The River*, *Clever Clogs*, *The Siege*, *The Horde*, *Endless Horde*, *Night Horde*, *Double Trouble*, *Moon Horde*, *Ants Everywhere!*).
- **6 `NESTS` (Commander Keen-style side-scrolling stealth levels):** *Into the Anthill*, *The Ant School*, *The Mine Carts*, *The Syrup Caves* (introducing **Mumbles**), *The Horde Factory*, and *The Ant King's Throne* (4-piece music box).

**The existing cliffhanger Arc 1 launches directly from:**
- [`js/antlab/main.js`](../js/antlab/main.js): *"The King is asleep at last, and the ants say sorry. They only took your candy because somebody has been taking THEIRS…"*
- [`js/antlab/nestdeep.js`](../js/antlab/nestdeep.js): Two huge glowing yellow eyes blinking out of the dark above the victory party.

**Act 0 Bridge Cutscene Beats *(pending — prompts in `assets/story/manifest.json`)*:**
- `act0-01-lullaby` — `assets/story/act-00/01-lullaby.webp` (The Ant King finally falls asleep to the 4-piece music box.)
- `act0-02-apology` — `assets/story/act-00/02-apology.webp` (The ants apologize and point anxiously toward the empty candy shelf.)
- `act0-03-eyes` — `assets/story/act-00/03-eyes.webp` (Two huge yellow eyes blink down from the dark — with subtle brass-goggle rims!)

---

## Creative North Star: Never Repeat the Same Verb Twice

Instead of "Arc 2 = bees steal candy, Arc 3 = foxes steal candy, Arc 4 = pirates steal candy," every arc **flips the player's assumption** about *who is in charge, what "winning" means, and what genre rule bends next*.

- **Shifting Alliance:** Enemies regularly become teammates, comic suspects, or misunderstood tourists.
- **Role-Swapping TD:** Defending gives way to escorting decoys, sorting neutral cargo, protecting moving barges, painting invisible line-art, waking sleepwalkers, guiding migrating giants, syncing to a musical beat, and playing tug-of-war at a family picnic.
- **Escalating Mystery with Warm Comedy:** Every "big scary threat" pays off with a goofy, charming, storybook truth — and drops a stranger breadcrumb for the next arc.
- **Kid-Friendly Invariant (`CLAUDE.md`):** Nothing scary, no fail states that wipe progress, short readable labels, bright pastel candy palette.
- **Recurring Threads:** Ant Writing (joined by Bee Hex-Script, Pirate Flag-Code, and Music-Box Notes), **Mumbles** the forgetful catfish (cameos with progressively weirder hats), the Ant King's lullaby motif, and Sprinkle Farm's wider cast (`hivelab`, `disasters3.js`, `critters.js`, `seavisitors.js`, `moflins.js`).

---

## Master Arc Map

```mermaid
flowchart TD
  A0["Act 0 — The Sugar Wars (122 existing pages)\nFarmer vs. Ants -> Lullaby Truce & Blinking Eyes"]
  A1["Arc 1: The Wax Tax\n(Farmer + Ants vs. Bee Bailiffs)"]
  A2["Arc 2: The Midnight Tailors\n(Escort & Decoy with Night Critters)"]
  A3["Arc 3: The Saltwater Postal Service\n(Pirates & Sea Myths vs. Storm-Fleeing Bugs)"]
  A4["Arc 4: The Toybox Coup\n(Ant-Sized Tabletop & Wind-Up Loops)"]
  A5["Arc 5: The Sugar-Microbe Bazaar\n(Sorting Cargo Inside a Syrup Drop)"]
  A6["Arc 6: The Unfinished Margins\n(Paint-to-Exist Sketchbook & v1 Ruins)"]
  A7["Arc 7: The Backwards Harvest\n(Rewind Waves & Sleepwalking Moflins)"]
  A8["Arc 8: The Cloud-Whale Observatory\n(Guiding Giants & Riding Sky Whales)"]
  A9["Arc 9: The Grand Orchestra\n(Rhythm-Synced Encore vs. The Mutes)"]
  A10["Arc 10: The Forever Picnic\n(Role-Swap Mashup & Royal Platypus)"]

  A0 -->|"Yellow eyes = bee goggles!"| A1
  A1 -->|"Vault is empty & fizzy"| A2
  A2 -->|"Parachutes = giant sea chart"| A3
  A3 -->|"Soaked mail = Barn dollhouse blueprints"| A4
  A4 -->|"Shrink-ray keeps shrinking!"| A5
  A5 -->|"Sneezed sideways off the paper"| A6
  A6 -->|"Smudge moving backwards in time"| A7
  A7 -->|"Crater holds Grandpa Beekeeper's beacon"| A8
  A8 -->|"The 100 islands are a cosmic music box"| A9
  A9 -->|"Island 100 pops open: picnic table!"| A10
```

| Arc | Title | Core TD Twist | Main Factions | TD | Mega | Keen | Media (Done/Total) |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **0** | The Sugar Wars *(existing)* | Classic → Raid → Open → Space → Hordes | Farmer vs. Ants | — | — | — | 0 / 3 *(bridge)* |
| **1** | The Wax Tax | Co-op defense + mobile Ant Raid guards | Farmer & Ants vs. Gummy Bee Bailiffs | 10 | 1 | 4 | **4 / 4** |
| **2** | The Midnight Tailors | Escort & decoy protection (save the critters!) | Foxes, Raccoons, Skunks, Opossums, Owls | 10 | 1 | 4 | **1 / 4** |
| **3** | The Saltwater Postal Service | Moving barges & buoy towers on shifting tides | Candy Pirates, Barnacle Ants, Kelp Bees, Scylla | 10 | 1 | 5 | 0 / 4 |
| **4** | The Toybox Coup | Card-programmed looping towers & wind-up springs | Gingerbread Robots, Clockwork Mice, Kittens | 10 | 1 | 4 | 0 / 4 |
| **5** | The Sugar-Microbe Bazaar | Split & sort neutral cargo (don't pop everyone!) | Tardigrades, Fizz-Microbes, Baby Sneezy Dragon | 10 | 1 | 3 | 0 / 3 |
| **6** | The Unfinished Margins | Paint line-art enemies to hit; folding mirror pages | Sketch Ants, Origami Cranes, Eraser Badgers | 10 | 1 | 5 | 0 / 4 |
| **7** | The Backwards Harvest | Rewind waves (un-steal candy!) & waking sleepers | Sleepwalking Moflins, Echo Dinos, Rewind Sloths | 10 | 1 | 4 | 0 / 4 |
| **8** | The Cloud-Whale Observatory | Peaceful guiding & building docks on moving whales | Sky Whales, Storm-Sheep, Airship Pirates | 10 | 1 | 4 | 0 / 4 |
| **9** | The Grand Orchestra | Rhythm-synced beats & color/sound restoration | All-Star Encores, Cosmic Crab, Mute Moths | 10 | 1 | 5 | 0 / 5 |
| **10** | The Forever Picnic | Event-per-level mashup & unified all-faction dock | Everybody + The Royal Platypus Dynasty | 10 | 1 | 4 | 0 / 4 |
| | **New Total** | | | **100** | **10** | **42** | **5 / 43** |

*Combined with Act 0's 122 pages, this takes Sugar Ants to **274 playable pages**.*

---

## Visual Style & Cutscene Media Standard

All cutscene art follows [`js/art/palette.js`](../js/art/palette.js) and [`js/art/characters.js`](../js/art/characters.js), stored as lightweight **1280×720 WebP** stills under `assets/story/arc-XX/` (~110–150 KB each; ~5 MB total once all 40 ship) with zero text baked into images (captions come from `manifest.json` so they stay readable, translatable, and crisp on phones!).

- **Palette:** sky blue `#7cc6ff`, bubblegum `#ff9fd2`, strawberry `#ff6f9c`, lemon `#ffd84a`, mint `#6fe0b4`, grape `#b48cff`, caramel `#e0954a`, lush grass `#8fd46a`, cream `#fff3d6`.
- **Farmer:** straw hat with red band, blue denim overalls, coral-red shirt, brown boots, rosy cheeks, tiny wooden bubble pipe puffing white clouds.
- **No runtime AI calls:** Matches [`docs/llm-experiments.md`](llm-experiments.md) — every asset is generated offline, reviewed, and committed as a plain static file.

---

## Arc 1 — The Wax Tax

![Arc 1 Intro: The bee bailiff seals the Ant King's sugar jar](../assets/story/arc-01/01-intro.webp)

### Story & Twist
Those glowing yellow eyes in the Throne Room weren't a monster at all — they were **giant brass magnifying goggles** worn by a tiny **Gummy Bee Tax Collector**! The bees haven't been *stealing* the ants' candy out of malice: they've been **repossessing it** because the exhausted Ant King signed a ridiculously unfair sticky contract written in fine-print Hex-Script while half-asleep.

The Farmer and the newly apologetic Ants form a clumsy, hilarious truce. Half the towers are classic candy contraptions; the other half are **Ant Volunteers** stationed right on the grass and path! You battle your way up from the garden wall to the floating Wax Courthouse to prove the contract is void — only to discover at the climax that **the Bee Queen's Treasury Vault is completely empty**, flooded with glowing, fizzy syrup from a mysterious hole punched right through the floor.

![Arc 1 Truce: Farmer and Ant shake hands in the candy meadow](../assets/story/arc-01/02-truce.webp)

### Gameplay Items
**Allies / Towers**
- **Sticky Pollen Net** (Farmer+Ant co-op) — catches airborne bees briefly and drops them to ground level where floor towers can hit them.
- **Ant Guardhouse** — spawns 2 tiny patrolling Ant Knights onto the path to block and bonk crawling/landed bees (uses *Ant Raid* troop types!).
- **Sun-Lamp Magnifier** — warms hardened beeswax armor on bees so lollipops can pop through (replaces raw cannon power with a light-beam setup).
- **Lullaby Boombox** — slows angry swarms inside its cone and makes tired drones drift off the path for a quick nap.
- **Bramble Snippers** — shears hovering tethers on *Contract-Cart Bees* towing candy away by string.

**Enemies & Variants**
- **Worker Bee (Bailiff)** — flies low in formation, ignores caramel on the grass, drops a stamped "PAID" slip when popped.
- **Wax-Armor Drone** — coated in golden wax that absorbs damage until warmed by a Sun-Lamp or cracked by Fizzers.
- **Pollen-Bomber Bee** — shakes sneezing dust over nearby towers, slowing their fire rate until a Mint Fan blows it away.
- **Tether-Tow Bee** — two bees carry a tiny wax crate *between* them; pop one and the other wobbles slowly under double weight.
- **Receipt Moth** — zips out after a wave carrying a "Late Fee" tag that buffs bees behind it if it reaches the vault.
- **Judge Hornet** — stern mini-boss waving a honey gavel; pauses waves briefly to "stamp" one random tile off-limits for building.

**Board & Keen Adventure Mechanics**
- **Hex-Tile Wax Walls** — sticky cells that bees can walk over freely, ants can climb slowly, and towers can melt away with heat.
- **Honey-Glider Leaf (Keen)** — glide horizontally off high comb ledges on wind updrafts.
- **Buzz-Mask Disguise (Keen)** — upgrade to the *Ant School* cardboard costume: wear striped paper wings and bob up and down in time with patrolling bees to pass Hex Gates.
- **Wax-Melt Lantern (Keen)** — softens amber-sealed doors and reveals hidden rooms inside hollow honeycomb walls.

### Levels
**Tower Defense (10)**
1. **Fine Print at Dawn** — First Farmer + Ant co-op map; Ant Guardhouses meet flying Worker Bailiffs.
2. **The Meadow Fence** — Bees skip over the garden wall unless Pollen Nets pull them down to the ants.
3. **Honeycomb Overpass** — Two-layer path: ground ants march below while bees buzz along transparent wax bridges overhead.
4. **The Sticky Audit** — *Switcheroo-style* mid-level event: Judge Hornet moves the goalposts (the wax receipt box!) after wave 4.
5. **Pollen Crosswind** — Gusts blow sneezing dust sideways; pair Mint Fans with Sun-Lamps to keep sightlines clear.
6. **Double-Signed Contract** — Two bee hives take turns attacking while you escort Ant Couriers carrying "CANCEL" stamps to a mailbox.
7. **Tether Alley** — First appearance of Tether-Tow Bees carrying triple-value wax chests down narrow gaps.
8. **The Wax Courthouse Steps** — Vertical tilted board (*Underneath*-style) climbing honeycomb stairs; bees bounce off angled wax shields.
9. **Night Audit** — Moonlight + bees with glowing headlamps; Lantern Lollies reveal Receipt Moths trying to sneak past.
10. **Repo-Man's Gambit** — Fast, frantic *raid-defense hybrid*: spend crumbs to launch Ant Decoys out of your base *while* building towers.

**Mega Level**
- **The Royal Comb Tribunal** — A sprawling 4-winged courthouse with **Judge Hornet** and the **Queen Bee** perched at opposite ends. Win by defending the Joint Sugar Vault *and* pushing 5 Ant Stampers into the Queen's gavel box to void the contract. (Surprise mid-fight turn: the Queen *joins your side* on the last two waves when the syrup starts gurgling up from below!)

![Arc 1 Mega: The golden floating Honeycomb Courthouse at sunset](../assets/story/arc-01/03-mega.webp)

**Commander Keen Adventure Levels (4)**
1. **Up the Sticky Beanstalk** — First daylight sky-climb out of the garden using Honey-Gliders and bouncing dewdrop cushions.
2. **The Hex-Script Post Office** — Learn Bee Hex-Script glyphs (matching a new poster wall!) while riding brass pneumatic honey-tubes.
3. **The Drone Choir Loft** — Wear the Buzz-Mask and hover on rhythm updrafts past singing bee teachers; humming off-beat gives you away.
4. **The Empty Vault** — Platform down inside a dripping, strangely quiet golden treasury — ending in a flooded basement where **fizzy glowing bubbles** float up through a cracked pipe (and **Mumbles** pokes his head out wearing a tiny barrister wig!).

![Arc 1 Cliffhanger: Empty vault, fizzy pink syrup, and Mumbles in a barrister wig](../assets/story/arc-01/04-cliffhanger.webp)

### Cutscene Beats
- `arc01-01-intro` — `assets/story/arc-01/01-intro.webp` *(generated)*
- `arc01-02-truce` — `assets/story/arc-01/02-truce.webp` *(generated)*
- `arc01-03-mega` — `assets/story/arc-01/03-mega.webp` *(generated)*
- `arc01-04-cliffhanger` — `assets/story/arc-01/04-cliffhanger.webp` *(generated)*

---

## Arc 2 — The Midnight Tailors

![Arc 2 Intro: Silly opossum shadow reveal in the barn](../assets/story/arc-02/01-intro.webp)

### Story & Twist
The Farmer, Ants, and newly allied Queen Bee investigate the empty vault and catch a **Fox, a masked Raccoon, a Skunk, and an Opossum** red-handed dragging sacks of golden wax across the moonlit fields! Naturally everyone assumes *they're* the thieves.

Wrong! Halfway through Arc 2, the truth tumbles out in a barn hideout: **The Night Shift critters didn't eat a single drop.** They've been borrowing wax and glowing sugar to **sew emergency parachutes, lanterns, and disguise cloaks**! Even weirder, the **Shadowy Burglar** from the main farm bursts in trembling — not to steal, but to *warn* everyone that something massive is circling outside the islands' fog wall, and the critters are desperately building a way to reach it first.

### Gameplay Items
**Allies / Towers**
- **Decoy Candy Basket** — cheap glowing fake that draws Foxes and Raccoons away from real cargo crates (explodes in harmless confetti when opened).
- **Barn Spotlight** (inspired by *Lights On!*) — sweeps back and forth like a lighthouse beam; freezes any sneaky critter caught inside, *or* reveals hidden Night Hazards!
- **Opossum Stage Curtain** — drops a velvet drape across a lane; enemies hit with "Stage Fright" pause to applaud before continuing.
- **Skunk Fan-Vent** — redirects stink clouds away from *friendly* towers and back onto pesky Owl Scouts.
- **Tailor's Button Launcher** — stitches two nearby path tiles together temporarily with glowing thread so escorting critters can take a shortcut.

**Enemies & Variants** *(shifting to **protecting** critters after Level 4!)*
- **Cheeky Fox** — dashes sideways to swap lanes; leaves fake arrow footprints to trick automated targeting.
- **Masked Raccoon** — carries a sewing bundle; steals *unused* sugar cubes off the ground to turn them into parachutes.
- **Skunk Sprayer** — releases a drifting green stink cloud that temporarily makes nearby towers hold their noses and stop firing.
- **Drama Opossum** — faints flat with fake stars the moment it takes 1 hit, becoming invisible to targeting for 4 seconds, then yells *"Ta-da!"* and sprints ahead.
- **Fog-Owl Lookout** — perched sentry that sweeps down from above during the *Escort* half of the arc; lights up fleeing critters and alerts swooping bats.
- **Snitch Crow** — caws loudly to double the speed of every critter chasing your parcel until popped.

**Board & Keen Adventure Mechanics**
- **Shifting Fog Banks** — pockets of thick mist drift across the map; towers see clearly inside their own circle, not through fog.
- **Play-Dead Cloak (Keen)** — duck and hit the "Faint" key like an Opossum to make Owl spotlights sweep harmlessly past you.
- **Clothesline Zip-Ropes (Keen)** — slide across moonlit laundry lines hung with giant patchwork parachutes (dodge flapping aprons!).
- **Spotlight Switch Levers (Keen)** — toggle barn lamps on/off to carve safe shadow alleys (nod to *Lights On!*).

### Levels
**Tower Defense (10)**
1. **Rustles in the Rye** — Classic opening chase: catch Foxes and Raccoons slipping between dark hedges under sweeping Barn Spotlights.
2. **Stink-Bomb Alley** — First Skunk Sprayers; position Fans smartly so your own towers don't get stuck holding their noses.
3. **Ta-Da! Just Kidding** — Drama Opossums flood a crooked farm path, forcing splash towers and timing over snipers.
4. **The Laundry-Line Heist** — A twist mid-level: halfway through wave 5, the Raccoons *drop a stitch plan*, and the Farmer realizes they're carrying *medicines & parachutes*, not candy snacks!
5. **Change of Heart** — **First Escort Level!** Now Owls and Snitch Crows chase the *Night Shift*. Protect 6 bundle-carrying Raccoons across the field to the barn!
6. **Three Decoys, One Sack** — Four critters enter from different sides; only one holds the real wax bundle. Lure Owl Spotlights onto Decoy Baskets.
7. **Stitch the Gap** — Use Button Launchers to sew moving fabric bridges over wide mud ditches as Skunks cover the flank.
8. **Burglar's Confession** — Night-raid reverse: you play as **Skunks & Opossums** sneaking *past* grumpy Barn Owls to drop warning letters at the Farmer's doorstep!
9. **Parachute Test Flight** — Open windy meadow where friendly critters float down on prototype canopies while Crows try to poke holes in them.
10. **Midnight Workshop** — Defend the lit Barn while Owls swoop from all 4 borders and Snitch Crows try to cut the power cord.

**Mega Level**
- **The Foggy Barn Siege** — A massive glowing barn at the center of a swirling fog ring. Waves of **Owl Lookouts, Snitch Crows, and Fog-Bats** try to intercept *friendly* Fox, Raccoon, Skunk, and Opossum runners delivering 12 stitched parachute panels from the outer fences to the barn roof. At dawn, the last panel locks in and the entire patchwork canvas unfolds into **a giant painted sea chart!**

**Commander Keen Adventure Levels (4)**
1. **The Moonlit Hedges** — Sneak along giant cornstalks using the Play-Dead Cloak while sleepy Barn Owls sweep lanterns across the grass.
2. **The Patchwork Clothesline** — High-altitude jumping across billowing bedsheets, giant safety-pins, and swinging wooden clothespins.
3. **The Opossum Theater** — A hilarious velvet-curtained hollow log where every trap is a prop; hit the right applause levers to drop chandeliers on grumpy crow stagehands.
4. **The Burglar's Attic** — Dusty rafters full of misplaced socks, glowing jars, and the shivering Burglar pointing a shaky flashlight out the round window — revealing **six glowing sea-monster silhouettes** winking in the fog over the bay!

### Cutscene Beats
- `arc02-01-intro` — `assets/story/arc-02/01-intro.webp` *(generated)*
- `arc02-02-reveal` — `assets/story/arc-02/02-reveal.webp` *(pending — prompt in `manifest.json`)*
- `arc02-03-mega` — `assets/story/arc-02/03-mega.webp` *(pending — prompt in `manifest.json`)*
- `arc02-04-cliffhanger` — `assets/story/arc-02/04-cliffhanger.webp` *(pending — prompt in `manifest.json`)*

---

## Arc 3 — The Saltwater Postal Service

### Story & Twist
Everyone sets sail expecting a boss battle with the **Candy Pirates** (*Captain Taffybeard*, the *Pirate Queen*, and the *Pirate King*) and the friendly sea legends (**Kraken**, **Scylla**, **Charybdis**). Instead, they find chaos: **the Pirates aren't raiding — they run the Inter-Island Candy Postal Service**, and their mailbags are bursting everywhere!

The culprits intercepting the ships turn out to be brand-new **Saltwater Variants**: **Barnacle Ants** and **Kelp Bees** living on drifting coral reefs! Wait — when you finally catch a Barnacle Ant captain mid-arc, **Charybdis burps up a glistening glass bottle** holding a frantic letter written in *both* Ant Writing and Hex-Script: the saltwater bugs aren't pirates at all — they're **refugees fleeing a sudden deep-sea cold snap**, stealing dry mail rafts to keep their eggs warm!

### Gameplay Items
**Allies / Towers**
- **Buoy Turret** — floats on open water tiles and bobs gently up/down with waves (shifts range rhythmically with the tide!).
- **Bottle-Rocket Post-Cannon** — fires harmless stamped tubes to *friendly* ships for bonus sugar, and bonks hijacking Kelp Bees.
- **Kraken-Hug Anchor** — temporarily invites a friendly tentacle up to hug/stall a drifting barge so nearby towers can clear its barnacles.
- **Lighthouse Sweeper** — cuts through sea spray and illuminates submerged *Kelp-Digger Ants* swimming beneath the waves.
- **Warm-Cocoa Kettle** — endgame arc tower! Heats nearby coral reefs so fleeing saltwater bugs stop shivering and happily hop onto peaceful rafts.

**Enemies & Variants**
- **Barnacle Ant** — heavy shelled sailor-ant; shrugs off water splash, crawls onto *floating barges* to weigh them down!
- **Kelp Bee** — translucent green-winged bee that dives briefly underwater like a flying fish to dodge surface cannons.
- **Message-Snatching Seagull** — swoops in specifically to steal floating mail envelopes and fly off-screen unless startled by loud Fizzers.
- **Bubble-Sub Ant** — rides inside a glowing kelp bubble; when popped, spills out two damp Tiny Worker Ants onto the nearest deck.
- **Chilly Jellyfish** — drifts passively with the current, freezing towers it bumps into for 3 seconds (friendly *or* enemy!).
- **Admiral Barnacle-Beard** — huge coral-encrusted beetle carrying a brass spyglass and a waterproof stamp; splits into a crab escort squad when cracked.

**Board & Keen Adventure Mechanics**
- **Shifting Tide Grid** — water rows alternately flood and drain every wave, turning dry sandbars into open sea (where only Buoy Turrets survive!).
- **Drifting Mail Barges** — your *candy basket* isn't stationary anymore; it sails steadily from left to right along lanes.
- **Snorkel Straw & Bubble Boots (Keen)** — dive into turquoise tide pools, bounce off giant pink anemones, and ride rising bubble geysers inside shipwrecks.
- **Moving Head Bridges (Keen)** — Scylla's 6 goofy sea-dragon heads act as bobbing platforms across deep chasms (sneeze alert: they bob away briefly when you tickle a nostril!).

### Levels
**Tower Defense (10)**
1. **Harbor of Stamps** — First floating map! Place Buoy Turrets around a calm wooden dock while Barnacle Ants swim in.
2. **Low Tide, High Mail** — Every odd wave drains the harbor into walkable mud flats; towers placed on sand stay put, buoys drop softly into sandbags.
3. **The Giggling Reef** — Kelp Bees dive under floating lilypads; Lighthouse Sweepers spot them before they surface beside the mail boat.
4. **Express Delivery** — Protect a *moving* mail barge weaving between rock-candy islands as Seagulls dive from overhead.
5. **Taffybeard's Detour** — *Pirate Ship Co-op!* Captain Taffybeard's galleon sails slowly down the center lane firing sugar-shells wherever you tap a target flag!
6. **Bubble-Sub Blockade** — Narrow reef strait packed with Bubble-Sub Ants and drifting Chilly Jellyfish that freeze the first tower they touch.
7. **Kraken Mail Sorting** — A friendly Kraken juggles three moving docks across three colors; route envelopes to matching hulls before waves collide.
8. **Cold Snap Message** — **The twist arrives!** After Charybdis coughs up the message bottle, stop *popping* the last three waves and use Warm-Cocoa Kettles to *thaw and welcome* shivering reef bugs!
9. **Scylla's Six Docks** — Six tiny island platforms arranged in a ring, each connected to the next by one silly bobbing sea-dragon head.
10. **The Soggy Blueprint** — Fast storm-lit rush defending the final waterproof mail crate while rescuing stranded Barnacle Ants onto warm tugboats.

**Mega Level**
- **The Six-Headed Harbor** — A huge twilight bay where **Scylla's six heads**, a rotating **Charybdis whirlpool**, and three **Pirate Mail Docks** all operate at once. Towers built on driftwood rafts slowly spin around the whirlpool while you balance fending off panic-stricken Kelp Bees, warming Barnacle Ants with Cocoa Kettles, and rescuing the glowing brass mailbag before it sinks!

**Commander Keen Adventure Levels (5)**
1. **Wreck of the S.S. Licorice** — Tilted decks, rolling candy barrels, and soggy plank ladders over gentle waves.
2. **Inside the Sunk Whale** — Warm, glowing, ribcage-cavern level filled with barnacle trampolines and a lost postal clerk humming beside a gramophone (plus Mumbles wearing a captain's bicorne!).
3. **The Pearl Sorting Room** — Underwater glass tubes where you flip pressure valves to launch pearls (and yourself!) down high-speed water slides.
4. **The Taffybeard Brig** — Comedic stealth infiltration where the pirates aren't actually locking anyone up — they're throwing a surprise birthday party and shushing you so you don't ruin it!
5. **The Whirlpool Elevator** — Spiral upward climb dodging swirling junk mail, bouncy jellyfish, and jumping across Scylla's snoring noses to reach the pier at dawn.

### Cutscene Beats *(all pending — prompts in `manifest.json`)*
- `arc03-01-intro`, `arc03-02-bottle`, `arc03-03-mega`, `arc03-04-cliffhanger`

---

## Arc 4 — The Toybox Coup

### Story & Twist
Back on the farm with everyone squeezed onto the veranda — Ants, Bees, Foxes, Pirates — they burst into the Barn loft to find the **Gingerbread Architect** (from *Robot Rescue*). No mastermind sits there: just a **wildly enthusiastic tabletop pretend war**!

A stray spark of honey-lightning hit the loft's wind-up box, bringing **every clockwork toy** to life: **Gingerbread Robots, Wind-Up Candy Mice, Porcelain Kittens, and stacks of Cardboard Ant School Costumes**. They aren't evil — they're playing "Biggest Castle Ever!" and accidentally wired the Ant King's lullaby parts into a **giant brass shrink-ray**. Zap! In Level 2, **the Farmer, Ant King, and Queen Bee are shrunk to button-size** on Grandmother's kitchen tabletop, where spilled jellybeans are boulders and a sleepy kitten's paw could flatten an entire tower line!

### Gameplay Items
**Allies / Towers**
- **Program-Bot Turret** (nod to *Robot Rescue!*) — slot **3 simple picture-cards** onto its hat (e.g., *Aim Left → Shoot → Spin* or *Boost → Step → Rest*) so it runs a custom rhythmic loop!
- **Rubber-Band Catapult** — stretches between two push-pins; deals bigger knockback the *wider* apart you anchor the pins!
- **Sleepy-Time Bell** — emits gentle chimes that lull giant background hazards (like the Kitten's twitching tail) back to sleep.
- **Domino Wall** — cheap block line; when tapped manually once per wave, tips forward in a chain-reaction bonk that flattens a whole lane of wind-up toys!
- **Spring-Winder Drone** — automatically hops to nearby friendly Program-Bots to keep their wind-up tension topped up.

**Enemies & Variants**
- **Clockwork Candy Mouse** — zooms fast along painted ruler tracks; *freezes dead* when its brass key stops spinning, unless another mouse dashes up to rewind it!
- **Cardboard Tank-Ant** — four flat cutout legs glued to a matchbox; shrugs off weak taps, folds flat under gusting fans.
- **Gingerbread Marching Bot** — marches in rigid 90-degree square turns (*step, step, turn left!*), dropping sugar sprinkles on corners.
- **Tin-Soldier Bee** — hovers on a visible bent coat-hanger wire clipped to a rolling wooden cart underneath! Pop the cart and the bee tips sideways harmlessly.
- **Jack-in-the-Box Beetle** — rolls silently as a wrapped gift box, then *BOINGS* forward 3 tiles when hit for the first time!
- **The Giant Porcelain Kitten (Boss/Hazard)** — naps beside the board; noisy towers wake her up, making her swat one row like a gentle dust-broom!

**Board & Keen Adventure Mechanics**
- **Tabletop Scale** — wooden rulers as bridges, inverted teacups as forts, spilled marbles as rolling hazards, giant salt-shakers as turrets.
- **Wind-Up Key Belt (Keen)** — collect brass keys and crank miniature toy escalators, drawbridges, and wind-up ferry cars.
- **Pendulum Swing (Keen)** — ride swinging brass clock-weights and cuckoo-bird platforms that spring out every 4 seconds on the chime!
- **Button-Shield Bounce (Keen)** — upgrade your pogo to a bouncy brass sewing button that flips giant playing cards upright.

### Levels
**Tower Defense (10)**
1. **Attic Spark** — Full-size warmup inside the Barn loft before the Shrink-Ray warms up; first Clockwork Mice freeze mid-lane when unwound.
2. **Zap! Button-Sized** — Mid-wave flash shrinks the entire battlefield! Suddenly wooden pencils are walls and dominoes are drawbridges.
3. **Three-Card Loop** — Introduces the **Program-Bot Turret**; solve a crisp lane intersection with smart 3-card looping routines.
4. **Rule the Ruler** — Battle across stacked yellow school rulers; knock Cardboard Tank-Ants off the cliff back into the carpet (instant harmless bounce-out!).
5. **Shh, Don't Wake the Kitten** — Loud Fizzers fill a giant "Purr/Wake" gauge beside the board; rely on quiet Domino Walls and Sleepy-Time Bells!
6. **Pins & Rubber Bands** — Anchor stretching Rubber-Band Catapults across huge gaps between cookie tins.
7. **Rewind Relay** — A wave of un-wound mice blocks the path like statues until fast Mechanic Mice dash out from the toybox to spin them back to life!
8. **Tin-Wire Armada** — Tin-Soldier Bees glide over walls while their rolling cart feet stick strictly to the checkerboard below.
9. **Gift-Box Surprise** — Jack-in-the-Box Beetles spring 3 tiles closer on their first hit — place blockers *behind* the first corner!
10. **The Brass Shrink-Ray** — Race to cool down the giant ticking brass lens while Gingerbread Architects rebuild toy turrets right onto your own path!

**Mega Level**
- **Grandmother's Tabletop** — The entire kitchen table turned into a colossal **board game!** Every wave, a pair of giant sugar-cubes rolls as **dice** (switching gravity toward the teacup, shifting a ruler bridge, spawning bonus Domino lines, or making the Giant Kitten roll over in her sleep to stir up a gentle fur-tornado!). Disarm the Shrink-Ray's 4 brass fuses while keeping the Ant King's lullaby parts safe.

**Commander Keen Adventure Levels (4)**
1. **Inside the Dollhouse** — Tiny spiral staircases, button elevators, and snoozing stuffed bears guarding lost sewing-needle keys.
2. **The Cuckoo Clock Tower** — Vertical climb dodging swinging brass pendulums, spinning wooden gears, and ducking hourly popping cuckoo birds!
3. **The Kitten's Yarn Labyrinth** — Soft, bouncy wool hallways where pushing giant yarn balls rolls new bridges across spilled milk saucers.
4. **The Shrink-Ray Workbench** — Final scramble up giant pencils and magnifying glasses to pull the red wooden plug — **except it doesn't reverse!** One bright pink flash *shrinks you again*, straight past sugar grains and right into a glistening golden **drop of syrup**!

### Cutscene Beats *(all pending — prompts in `manifest.json`)*
- `arc04-01-intro`, `arc04-02-shrunk`, `arc04-03-mega`, `arc04-04-cliffhanger`

---

## Arc 5 — The Sugar-Microbe Bazaar

### Story & Twist
Down inside a single drop of syrup (a nod to *Gum Roll*'s tiny cell world!), **size is everything**. To everyone's astonishment, there is no monster waiting — just a bustling, neon-glowing **Sugar-Microbe Bazaar** run by plump, polite **Water Bears (Tardigrades)** wearing tiny brass spectacles!

The Bazaar is in an uproar because a mysterious torrent of **"Heavy Sugar"** keeps splashing into the droplet from above, bending gravity sideways and scrambling customers' booths. Instead of *fighting* the microbes, you have to **sort and route neutral sugar cargo** past unruly bubble-clumps — and when you climb out to the rim of the droplet, you meet the culprit: a **single hiccuping Baby Sneezy Dragon** stuck inside a glass teapot on the kitchen counter, thinking the fizzy bubbles are new friends!

### Gameplay Items
**Allies / Towers**
- **Sieve Gate** — splits a mixed lane by *size*: tiny microbes zip straight through the holes while chubby bubbles bounce off onto a side track!
- **Magnet-Mite Post** — gently pulls/pushes metallic *Sugar-Crystal* cargo toward the glowing delivery dish matching its color.
- **Prism Splitter** — divides one big *Jelly-Macro* glob into two smaller droplets that fit down narrow bazaar stalls.
- **Soft-Bounce Amoeba** — a harmless gelatin pad that launches incoming globs neatly over stalled booths.
- **Tissue-Box Blower** — fires cool herbal mint gusts at the end of the arc to calm the Baby Dragon's tickly nose!

**Enemies & Variants** *(mostly **Unruly / Misplaced Cargo & Microbes**!)*
- **Tardigrade Shopkeeper** — neutral waddler who drops bonus sparkles when *un-bumped* cargo reaches his stall; gets dizzy if popped! (Do NOT hit!)
- **Split-Jelly Microbe** — bursts cleanly into 2 color-coded half-drops when nudged by a Prism Splitter; overflows lanes if left whole too long.
- **Static Magnet-Mite** — clings to passing metal-flecked sugar orbs, reversing their pull until a rival polarity shoves them off.
- **Heavy-Sugar Blob** — dense golden boulder that bends nearby lanes slightly downward with mini-gravity wells!
- **Fizz-Foam Spore** — harmless at first, but if popped directly by *wrong* towers, inflates into a giant soapy wall that blocks your own sightlines!
- **Hiccup Bubble (Mini-Boss)** — giant iridescent bubble exhaled by the Baby Dragon that swallows friendly and unruly globs alike until popped softly at the spout!

**Board & Keen Adventure Mechanics**
- **Sort-Not-Pop Rule** — *Wrongly* popping a customer orb costs a star; *routing* it to its matching colored dish earns double sugar!
- **Floating Droplet Physics (Keen)** — swim/bounce softly in low-gravity liquid pools where bubbles rise from the floor like moving staircases.
- **Sticky Membrane Walls (Keen)** — cling to translucent glowing cell walls and slingshot-jump across empty syrup gaps.
- **Size-Flip Dewdrops (Keen)** — eat a blue speck to shrink even smaller (squeeze between crystal teeth!) or a pink speck to puff up and weigh down pressure valves.

### Levels
**Tower Defense (10)**
1. **Welcome to the Drop** — First *Sorting* level! Use Sieve Gates to send tiny dots left and big bubbles right without popping Tardigrade customers.
2. **Stall Number Four** — Introduce Magnet-Mite Posts to curve drifting metal sugar crystals cleanly around glowing neon booths.
3. **Don't Pop the Foam!** — Fizz-Foam Spores drift through the market; aim carefully so stray splash shots don't accidentally seal off the alley.
4. **Two Halves Make a Deal** — Prism Splitters divide giant Jelly-Macros into twin ruby and sapphire drops bound for separate stalls.
5. **Wobbly Gravity** — A Heavy-Sugar Blob parks right in the middle of the bazaar, gently curving every floating lane around it like a tiny planet (*Gum Roll / Black Hole* echo!).
6. **Bazaar Rush Hour** — Four Tardigrade shopkeepers open stalls at once; redirect waves rapidly using toggling Sieve Gates.
7. **Lost Tourists** — Tiny button-sized Ants and Bees tumble through in bubble helmets! Guide them safely back to the exit membrane while blocking wild Fizz-Spores.
8. **Inside the Spout Rim** — Rising syrup steam turns half the board vertical; mix low-gravity Soft-Bounce Amoebas with horizontal Magnet lanes.
9. **The Tickly Nose** — First taste of the Baby Sneezy Dragon's *Hiccup Rhythms*: every 12 seconds, an enormous inhale pulls everything slightly upward!
10. **Bless You!** — Balance routing the last precious Tardigrade pearls while using Tissue-Box Blowers to soothe the Dragon's giant golden sneeze-meter.

**Mega Level**
- **The Teapot Boil** — Inside the roaring, sparkling teapot! A visible **Heat Gauge** cycles the entire arena between three phases: **Warm Syrup** (slow, heavy lanes), **Rolling Fizz** (bouncy vertical bubble columns), and **Steam Burst** (floating low-gravity lanes). Tardigrade merchants frantically slide their stalls across the board to stay dry while you keep calm, sort the glowing bubbles, and tickle the Baby Sneezy Dragon free!

**Commander Keen Adventure Levels (3)**
1. **The Blood-Orange Globules** — Springy neon-orange bounce-spheres drifting over a cozy turquoise abyss, dodging sparkling Fizz-Foam clouds.
2. **The Crystal Lattice Vault** — Use Size-Flip Dewdrops to shrink past lattice bars and grow heavy to press glowing Tardigrade switches (plus Mumbles floating inside a fishbowl-drop wearing round spectacles!).
3. **Up the Teapot Spout** — Pure kinetic joy-ride riding a massive upward geyser of fizzy steam beside the giggling Baby Sneezy Dragon — bursting straight *out* of the teapot, **sideways through a sudden paper-cutout tear in the sky!**

### Cutscene Beats *(all pending — prompts in `manifest.json`)*
- `arc05-01-intro`, `arc05-02-dragon`, `arc05-03-cliffhanger`

---

## Arc 6 — The Unfinished Margins

### Story & Twist
Remember the `unfinished` ants in `js/antlab/names.js` who keep stopping to draw themselves in? Turns out there's an **entire half-finished world living in the margins of the sketchbook**!

Half-drawn **Origami Butterflies, Chalk Hedgehogs, Crayon Bees, and grumpy Eraser Badgers** have been spilling into the farm — and when you explore inside the folded paper, you discover *why*: they aren't invading; **they're jealous because nobody ever colored them in!** Even wilder, half the ruins here look nostalgically like **early v1 flat-art prototypes** (a loving nod to `v1.html`!). Midway through the arc, you realize the fierce **Eraser Badger** isn't trying to destroy the game at all — he's frantically rubbing at a **weird, dark time-smudge** creeping across the very last page of the book!

### Gameplay Items
**Allies / Towers**
- **Paint-Blob Cannon** — fires bright cyan/cherry/lemon splatters; **hollow white line-art enemies take ZERO damage from normal towers until colored in!**
- **Crayon Pencil (Draw-a-Wall)** — borrowed from *Choc Drop*: before each wave, draw **one short hand-sketched bridge or wall segment** directly onto the graph paper!
- **Origami Fold-Fan** — folds flat paper traps up into temporary origami spike-boxes or soaring crane scouts.
- **Colour-Wheel Spinner** — slowly shifts nearby line-art towers' ink hues so they match incoming *Color-Locked* doodles!
- **Inkwell Reservoir** — refills nearby Paint-Blob Cannons and dries soggy watercolor puddles into crisp fast paths.

**Enemies & Variants**
- **Unfinished Sketch Ant** — returns from Level 76 as a full faction! Invisible to solid candy towers until painted in (stops mid-walk to sketch extra legs if missed).
- **Origami Crane-Bee** — starts flat on the page, then *folds itself upright* mid-lane to soar over drawn walls!
- **Chalk Hedgehog** — crumbles pastel dust behind it, temporarily erasing solid colors right off nearby towers!
- **Watercolor Slime-Snail** — bleeds runny color puddles across the graph paper, making towers on wet squares slowly slide sideways.
- **Scribble-Monster** — chaotic looping ball of black marker lines; breaks apart into neat geometric shapes when painted with three different hues!
- **The Eraser Badger (Rival → Ally!)** — stomps across the page *physically erasing path tiles, drawn walls, and the paint off towers behind him!*

**Board & Keen Adventure Mechanics**
- **Graph-Paper & Ink-Bleed Aesthetic** — crisp white notebook lines, spiral binding along the left border, red margin stripe, sticky-note UI tooltips!
- **Paint-to-Exist Rule** — monochrome enemies are *ghostly outlines* until splashed; monochrome **Keen platforms** don't hold your weight until you bounce a Paint Jar onto them!
- **Fold-Swap Mechanic (Keen)** — press a "Fold" button at dotted crease lines to *physically flip the room's right half over onto the left*, turning vertical walls into flat bridges!
- **Vanishing Eraser Chase (Keen)** — run ahead of a giant sliding pink school-eraser sweeping away the ground behind you.

### Levels
**Tower Defense (10)**
1. **The Red Margin Line** — Half the map is vivid candy; the other half is bare pencil graph paper! Paint-Blob Cannons bring hollow Sketch Ants into the real world.
2. **Draw Your Own Shortcut** — Use the Crayon Pencil each wave to sketch one custom wafer-line barrier across the notebook squares.
3. **Origami Crosswind** — Origami Crane-Bees march flat until crossing a dotted crease line, where they *pop up* into 3D flyers!
4. **Pastel Dust** — Chalk Hedgehogs wash colors straight off adjacent towers; pair Inkwells and Colour-Wheel Spinners to re-ink them quickly.
5. **Watercolor Spill** — Wet paint puddles gently drift towers off their graph squares unless dried by crisp paper fans.
6. **Three-Color Scribble** — Scribble-Monsters require cherry + lemon + sky splashes before solid cannons can pop their messy lines.
7. **The v1 Ruins** — Nostalgic throwback board styled cleanly in the retro flat-art charm of Sprinkle Farm v1, complete with classic blocky sugar paths!
8. **Pink Rubber Rampage** — First sighting of the **Eraser Badger**, steadily erasing your hand-drawn walls as he tunnels toward the candy!
9. **Crease Line** — Every 3 waves, the map folds in half horizontally along a dashed seam, temporarily stacking *two* lanes on top of each other!
10. **Stop the Smudge** — **The twist!** The Badger suddenly stops erasing *your* towers and starts furiously scrubbing a pulsing, ink-black **Shadow Smudge** oozing backwards from the page corner!

**Mega Level**
- **The Page-Turn Colosseum** — A huge double-page spread of a glowing sketchbook! Every two waves, the **entire page flips smoothly over** to its back side — where *your previous towers appear as ghostly grey ink-bleeds* that boost or block the new layout! Work *with* the Eraser Badger to color in the unfinished defenders while scrubbing away the spreading Shadow Smudge.

**Commander Keen Adventure Levels (5)**
1. **The Margin Scribbles** — Hop across bouncy spiral-notebook rings, paperclips, and hanging ruler margins while splashing blank platforms with paint cans to make them solid.
2. **Origami Rooftops** — Trigger dotted Fold Switches to turn floating flat triangles into giant leaping paper stairs and soaring crane gliders!
3. **The Rubber-Eraser Canyon** — Exhilarating side-scrolling sprint as a gigantic wobbling pink eraser wipes away the floor behind your boots — dodge bouncing graphite shavings!
4. **The v1 Prototype Ruins** — Charming secret museum room honoring early Sprinkle Farm doodles (plus a flat pixel-sketch **Mumbles** grinning from a margin sticky-note!).
5. **The Wet-Paint Staircase** — Climb iridescent wet-paint waterfalls and dry them solid with hair-dryer vents to reach the final smeared page corner — watching in awe as **black clock-hands crawl *backwards* out of the smudge!**

### Cutscene Beats *(all pending — prompts in `manifest.json`)*
- `arc06-01-intro`, `arc06-02-paint`, `arc06-03-mega`, `arc06-04-cliffhanger`

---

## Arc 7 — The Backwards Harvest

### Story & Twist
Jumping out of the smudge, everyone lands in **The Backwards Orchard** under a giant lavender harvest moon — and *every single rule of the game is flipped inside out!*

Remember the sweet, fluffy **Moflins** from the main farm (`js/game/moflins.js`) who normally shuffle around doubling your crop value? Under the humming purple moon, **they're sleepwalking** — and any animal they pass falls happily into a giant **Conga Line** swaying toward a singing crater! Meanwhile, **Rewind Sloths** march *backwards* out of your basket, **Echo Dinos** replay your *own* movements from 30 seconds ago as shimmering ghosts, and **you must NOT pop a single sleepy friend** — only gently *wake them up*!

### Gameplay Items
**Allies / Towers**
- **Alarm-Clock Rooster** — rings a cheerful morning *cock-a-doodle-doo* ripple that snaps sleepwalking critters out of the trance without harming them!
- **Pillow-Catcher Net** — cushions tumbling/sleepy critters softly so they roll safely off the Conga Line onto warm picnic quilts.
- **Sunbeam Mirror** — bounces tiny slivers of dawn sunlight across dark orchard corners, stopping moonsick Moflins from hypnotizing nearby scouts.
- **Toast-Smell Fan** — wafts irresistibly yummy warm breakfast smells across the board, pulling awakened critters politely toward the Safe Barn!
- **Echo-Marker Pedestal** — records what *you* do nearby for 10 seconds, then summons a translucent pastel **Time-Echo Tower** repeating it gratis!

**Enemies & Variants** *(tranced friends — **Wake, Don't Pop!**)*
- **Sleepwalking Moflin** (silver, gold, pink, blue!) — drifts serenely down lanes humming a lullaby, *accidentally* putting adjacent critters into the trance AND doubling their trance speed!
- **Rewind Sloth** — shuffles **backwards** from the crater holding a glowing "anti-candy"; intercept it gently with an Alarm-Clock before it un-picks a real berry from your basket!
- **Echo Dino** — baby candy dino variant that copies your *own* previous tower's firing pattern 15 seconds later as a drifting ghost obstacle!
- **Pajama Fox** — tiptoes wearing a striped nightcap and carrying a teddy bear; slips right under Pillow-Catchers unless woken twice.
- **Snoring Bee** — flies in sluggish loops puffing giant floating **"Zzz"** bubbles that momentarily lull *towers* to sleep!
- **Mama Dino (Stampede Event)** — stomps innocently down one marked lane every 3 waves chasing her sleepwalking baby, flattening puddles and accidentally shaking towers awake!

**Board & Keen Adventure Mechanics**
- **Reverse / Un-Steal Flow** — waves on several levels *start holding your candy* near the basket and march backward toward the burrow — stop them and return it!
- **Backward Physics Rooms (Keen)** — crumbling biscuits *assemble themselves back together* behind you, and spilled syrup *jumps up* into dripping pipes when you walk left!
- **Lullaby vs. Alarm Bell Switches (Keen)** — toggle between Sleepy (purple, silent, slow floaty time) and Awake (golden, bouncy, fast solid doors!) phases at will!
- **Echo Twin (Keen)** — a soft purple ghost copies your exact jump path 3 seconds behind you — use it to press two distant floor switches simultaneously!

### Levels
**Tower Defense (10)**
1. **The Lavender Moon** — First *Wake, Don't Pop* level! Ring Alarm-Clock Roosters to peel sleepwalking Pajama Foxes out of the Conga Line.
2. **Don't Let Them Un-Pick It** — First *Rewind Wave*: Rewind Sloths carry glowing berries *away* from your basket back toward the orchard gate!
3. **Fluffy Trouble** — Sleepwalking **Moflins** appear! Stop them from passing nearby awake ants, or they'll double-speed hypnotize the whole cluster.
4. **Snore Clouds** — Snoring Bees blow purple *Zzz* bubbles right over your towers; place Toast-Smell Fans to keep everyone bright-eyed.
5. **Echoes of Thirty Seconds Ago** — Every tower you place creates a shimmering **Echo Dino** shadow 2 waves later; plan ahead so you don't crowd your own lane!
6. **Mama's Shortcut** — Mama Dino rumbles horizontally across marked lanes every 20 seconds — time your Pillow-Catchers right behind her gentle stomp!
7. **Mirror Dawn** — Drag Sunbeam Mirrors to bounce one tiny morning ray across 4 angled hedges, illuminating the entire sleeping valley.
8. **Backwards Basket** — *Total flip*: start with 0 candies in your basket and 10 held by marching Sloths. *Un-steal* all 10 before dawn breaks!
9. **The Double-Switch Night** — Every odd wave runs forward (*normal time*); every even wave runs in *smooth reverse*, rewinding un-woken critters back to the start!
10. **Down to the Crater Rim** — Giant spiraling path where EVERY earlier faction (Bees, Ants, Foxes, Pirates, Bots, Tardigrades, Sketch Ants) sleepwalks together in cozy striped pajamas!

**Mega Level**
- **The Eclipse Conga** — A mesmerizing moonlit crater ring! Over **40+ sleepwalking characters** march in a grand interlocking double-spiral while glowing Moflins hum at the crossroads. Trigger dawn mirrors, toast fans, and giant ringing rooster bells to peel *every* friend out of the trance without losing a single yawn — until the moon dips, the crater cracks softly open, and **a giant glowing golden acorn hums into view!**

**Commander Keen Adventure Levels (4)**
1. **The Rewind Orchard** — Crushed apples *un-squash* into bouncy ladders, waterfalls rush *upward* into cloud buckets, and your own 3-second Echo Twin helps press twin gate buttons!
2. **Inside Mama Dino's Pillow Fort** — Cozy cavernous quilt-land with towering marshmallow pillows, soft snoring sound-waves, and giant sock-trampolines.
3. **The Moflin Lullaby Chimney** — Float gracefully up soft moonlight beams by toggling Sleepy/Awake switches — dodging dreamy **Zzz** clouds (plus **Mumbles** snoring inside a striped nightcap!).
4. **The Singing Crater** — Spiral descent toward the glowing golden acorn — opening its hatch to find **no villain at all**, just a warm little underground study with a steaming mug of honey-tea and **Grandpa Beekeeper** (who accidentally tuned his ham radio straight to *the clouds*!).

### Cutscene Beats *(all pending — prompts in `manifest.json`)*
- `arc07-01-intro`, `arc07-02-rewind`, `arc07-03-mega`, `arc07-04-cliffhanger`

---

## Arc 8 — The Cloud-Whale Observatory

### Story & Twist
Grandpa Beekeeper's humming golden acorn wasn't a doomsday machine — it was a **migration beacon**, and the entire annual herd of **Sky Whales** has arrived right above Sprinkle Farm!

With them sail **Static Storm-Sheep** (whose wool builds electric arcs between nearby towers — thrilling *and* risky!), **Sugar-Gliding Goats**, **Paper-Lantern Moths**, and **Airship Candy Pirates** (Taffybeard bolted giant striped balloons onto his galleon!). Best of all: **the Sky Whales aren't attacking.** Their grumpy, nearly-deaf elder leader — **Grandpa Cumulus**, sporting a teapot monocle — just thinks the farm's bright candy towers are *rival thunderclouds blocking their nesting valley!* Your job is **peaceful traffic control**: guide colossal gentle whales across a scrolling cloud sky while shooing pesky **Static Fleas** off their backs!

### Gameplay Items
**Allies / Towers**
- **Whale-Song Wind Chime** — hums gentle floating notes that steer Sky Whales smoothly *around* fragile floating cloud-crops and straight toward safe migration gates!
- **Woolly Grounding Rod** — safely absorbs electric arcs bouncing off passing Storm-Sheep and turns extra voltage into speed boosts for neighboring towers!
- **Whale-Back Dock** (evolves *Snail Town*'s giant snail!) — lets you build **2 miniature mobile towers right onto a drifting Sky Whale's back** as it crosses the sky!
- **Lantern Lure Flower** (echoes *Hive Herd*!) — drag one floating marigold beacon slowly with your finger to steer stray baby whales back to the pod!
- **Fluff-Cushion Bumper** — bouncy cotton-candy cloud pad that softly nudges drifting crates and stray airships back onto safe wind highways.

**Enemies & Variants**
- **Static Storm-Sheep** — floats in bouncy herds; links glowing lightning arcs between *any* two sheep within range (zaps ungrounded towers!).
- **Spark-Flea** — tiny neon bug hitching rides on Sky Whales' glowing fins; tickles the whale into sneezing sideways unless swept off!
- **Comet Moth** — swoops in drawn to bright beacons; briefly turns off Wind Chimes unless distracted by a Lantern Lure.
- **Tangle-Cloud Balloon** — stubborn puff of gray mist that slowly anchors itself over your best wind lane, stalling migration traffic.
- **Airship Pirate Scout** — friendly chaotic wildcard! Drops confetti parcels *and* accidentally bumps Storm-Sheep into new lanes unless gently shooed with Fluff-Bumpers!
- **Grandpa Cumulus (Colossal Ally/Hazard)** — enormous ancient Sky Whale spanning half the screen; deaf to soft whistles, needs *three harmonized Wind Chimes* at once to turn politely!

**Board & Keen Adventure Mechanics**
- **Multi-Layer Scrolling Cloud Sky** — translucent cumulus ridges drift underneath; lanes curve gently between floating islands rather than flat grass.
- **Mobile Whale-Back Platforms** — build on *moving real estate* that carries your defense across the entire screen!
- **Static-Charge Grapple (Keen)** — grab floating Woolly Rods during sheep lightning pulses to zip effortlessly between towering cloud-galleons!
- **Thermal Updraft Rings & Paper Gliders (Keen)** — soar across wide sunlit sunsets riding shimmering warm air currents.

### Levels
**Tower Defense (10)**
1. **First Fin Above the Barn** — Guide a single baby Sky Whale smoothly past 3 fragile cotton-candy gardens using Wind Chimes.
2. **Woolly Sparks** — Storm-Sheep drift across the lanes; place Grounding Rods to catch their arcing lightning and power up your neighboring chimes!
3. **All Aboard the Whale-Back!** — Place your first **Whale-Back Docks** right onto the back of a swimming Sky Whale to sweep Spark-Fleas off mid-flight!
4. **The Flower Drag** — *Hive Herd* homage! Actively tug one floating Lantern Lure Flower to herd lost baby whales back behind their mama.
5. **Comet Moth Night** — Starlight sky where Comet Moths rush straight for your brightest chimes; keep backups tucked inside dark cloud shadows!
6. **Airship Traffic Jam** — Captain Taffybeard's balloon fleet sails perpendicularly across the whale lanes — use Fluff-Cushion Bumpers to keep intersections collision-free!
7. **The Grumpy Monocle** — **Grandpa Cumulus** arrives! Soft chimes don't reach him; build a *trio* of harmonized notes right beside his path to gently steer his massive turn!
8. **Three Altitudes** — Transparent top, middle, and bottom cloud-layers; drop grounding chains vertically to protect lower tiers from storms above.
9. **Static Rodeo** — Chain Storm-Sheep lightning *intentionally* through 4 Grounding Rods to supercharge an instant clear-the-sky Spark-Flea sweep!
10. **Horizon Gate** — Keep all 5 migrating whales safe, happy, and flea-free through a dense swirling band of Tangle-Cloud Balloons right into the Sunset Arch!

**Mega Level**
- **The Migration Over Sprinkle Valley** — A breathtaking golden-hour sky scrolling slowly beneath **three colossal Sky Whales** swimming side by side! Build **mobile docks right on all three backs**, redirect Airship Pirates carrying spare snacks, harvest harmless Storm-Sheep energy, and open the towering Sunset Arch — until, from the peak of the Observatory above the clouds, everyone looks straight down… and gasps: **the 100 Sprinkle Farm islands aren't floating in a sea at all. They are giant golden brass pins arranged on a colossal cosmic music box — and *somebody* has just pulled the crank!**

**Commander Keen Adventure Levels (4)**
1. **Deck of the Cloud-Galleon** — Hop between gently swaying balloon-ships, billowing sails, and sliding cargo nets high over the patchwork farm below.
2. **The Thunder-Sheep Shearery** — Hilarious floating fluff-factory where bouncing on plump Storm-Sheep gives brief harmless hair-standing static-jumps across wide gaps!
3. **Inside Grandpa Cumulus's Hat** — Surreal cozy cavern perched inside an enormous floating bowler hat, packed with lost teacups, humming tuning forks, and **Mumbles** grinning from a brass cloud-tub!
4. **The Star-Compass Mast** — High-altitude windswept climb up glowing golden observatory ladders, aligning four brass lens rings to reveal the truth of the **100-Island Music Box** turning slowly below the waves!

### Cutscene Beats *(all pending — prompts in `manifest.json`)*
- `arc08-01-intro`, `arc08-02-sheep`, `arc08-03-mega`, `arc08-04-cliffhanger`

---

## Arc 9 — The Grand Orchestra of the Cracked Moon

### Story & Twist
The whole story locks together with one unforgettable reveal! Every "mysterious villain" across the last eight arcs — the empty vault, the terrified critters, the scrambled mail, the wind-up spark, the teacup dragon, the sketchbook smudge, the humming acorn — was caused by one dramatic, deeply lonely mastermind: **Clacksworth the Cosmic Crab Maestro**, wielding two glowing brass tuning-fork claws!

He wasn't trying to destroy Sprinkle Farm or hog its candy! **His 100-island Cosmic Music Box lost its harmony decades ago**, and he spent the whole campaign accidentally poking every faction just to get them all to *make enough noise together* to play the **Great Awakening Song**. Wait — right at the midpoint of Arc 9, Clacksworth's clumsy conducting backfires: a swarm of gray, silent **Mute Moths** crash the concert, **draining both sound AND color** right off the screen! Now Farmer, Ant King, Queen Bee, Foxes, Pirates, Bots, Tardigrades, Eraser Badger, Dinos, Sky Whales, *and* Clacksworth must unite to play the brightest, loudest symphony in candy history!

### Gameplay Items
**Allies / Towers**
- **Metronome Drum-Tower** (nod to *Storm Song*!) — pulses a crisp visible beat ring across the map; *every tower fired on the beat gets golden double-power!*
- **Prism-Beetle Split-Lens** — fires one glowing beam into a Prism Beetle's crystal back, splitting it into **4 color-coded harmony notes** (Red Cherry, Yellow Lemon, Blue Sky, Purple Grape).
- **Encore Bandstand** — houses rotating **All-Star Faction Musicians** (Symphony Ants, Brass Bees, Kazoo Foxes, Steel-Drum Pirates, Triangle Tardigrades, Cymbal Dinos!).
- **Bell-Clapper Striker** — blasts away creeping *Silence Fog* and instantly restores vibrant color tiles across drained terrain!
- **Tuning-Fork Resonance** — links two distant towers with a visible humming gold string; enemies crossing the string get plucked harmlessly back two tiles!

**Enemies & Variants**
- **Mute Moth** — pale flat-gray fluttering moth that *erases both sound effects and saturation* from every tile it touches!
- **Off-Beat Static-Crab** — marches *syncopated* (step, wait, double-jump!) to throw off rhythmic Metronome timing.
- **Volume-Gobbler Sponge** — soaks up musical notes from nearby towers, swelling larger until popped with a loud *harmonized* chord (2+ tower colors hitting at once!).
- **Broken-String Spider** — snips glowing Tuning-Fork links between towers unless startled by Cymbal Dinos.
- **Silent Maestro Echo (Mini-Boss)** — a dramatic shadowy grayscale copy of Clacksworth's claws conducting waves of Mute Moths directly against the beat!
- **Encore Variants (Friendly Allies!)** — *Symphony Ants*, *Brass Bees*, *Kazoo Foxes*, *Steel-Drum Pirates*, *Triangle Tardigrades*, *Cymbal Dinos* — each brings a signature musical attack when deployed!

**Board & Keen Adventure Mechanics**
- **Beat-Synced Gameplay** — optional cozy assist ring (no strict punishment! Hitting on-beat feels awesome and restores color faster).
- **Color-Channel Restoration** — boards start washed-out or half-sepia; clearing waves literally paints **one color channel back at a time** (Cherry Red → Lemon Yellow → Sky Blue → Full Rainbow!).
- **Pipe-Organ Jump Pads (Keen)** — brass pipes puff musical air columns in sequence (*do-re-mi-fa!*) — ride the melody upward across starry voids.
- **Total-Silence Stealth (Keen)** — one unforgettable quiet level where ALL sound drops out until you physically ring 4 giant golden bells to bring the music rushing back!

### Levels
**Tower Defense (10)**
1. **The Tuning-Fork Reveal** — Clacksworth dramatically conducts his crab orchestra as *every* past faction tries to catch his bouncing brass notes!
2. **Keep the Beat!** — Introduces the **Metronome Drum-Tower**; watch the glowing floor ring pulse and feel towers snap into golden rhythm.
3. **Prism Quartet** — Aim beams through stationary Prism Beetles to hit color-matched note blocks around the cracked moon!
4. **The Brass Section Arrives** — Deploy your first **All-Star Encore Bandstand**, combining Brass Bees, Symphony Ants, and Kazoo Foxes!
5. **The Mutes Crash the Show** — **The midpoint twist!** Wave 3 goes suddenly dead silent and pale gray — Mute Moths invade! Build Bell-Clappers to fight the color back!
6. **Pluck the String** — Weave glowing Tuning-Fork Resonance strings across narrow moon-arches to bounce Off-Beat Static-Crabs back to the start.
7. **Sponge-Swallow Symphony** — Volume-Gobbler Sponges soak solo shots; pair *two different colors* of Encore Musicians to burst them in dazzling rainbow confetti!
8. **Broken Strings** — Fast tactical round protecting interconnected golden resonance wires from snipping Broken-String Spiders.
9. **Clacksworth Joins the Band** — The humbled Cosmic Crab Maestro lends *his own giant claws* as two manual tap-to-clap shockwave buttons!
10. **Dress Rehearsal for a Planet** — A joyous crescendo weaving Beat-Synced Metronomes, Prism Splitters, and all 6 Encore Musicians into one roaring song!

**Mega Level**
- **The Un-Silencing Finale** — The single most unforgettable spectacle in the campaign! The arena opens in **hushed monochrome sepia** around the **Cracked Moon Amphitheater**, challenged by the **Silent Maestro Echo**. Each wave you break through restores **one physical instrument layer AND one color band** (Bass → Drums → Kazoo → Brass → Choir → Full Symphony; Red → Yellow → Blue → Full Prism Rainbow!) — climaxing in the **Great Awakening Song** ringing across all 100 Sprinkle Farm islands… **and making Island 100 physically pop open like a giant birthday gift box!**

**Commander Keen Adventure Levels (5)**
1. **The Tuning-Fork Bridge** — Vibrant starry causeway where golden bridge prongs hum and vibrate on every musical bar — jump strictly on the shimmer!
2. **The Brass-Section Pipe Organ** — Towering vertical symphony hall where gleaming copper organ pipes puff melodic gusts launching you from bass to treble!
3. **The Shattered Metronome** — Pendulum agility course riding gigantic ticking clock-hands while collecting scattered brass song-shards.
4. **The Mute Moth Belfry** — **Goosebumps-good quiet level!** Everything is chalk-white and silent — not even footsteps make a noise — until you ring each of 4 hanging golden bells, awakening a dazzling splash of color and instrument track every time!
5. **The Maestro's Green Room** — Hilarious cozy backstage dressing room with tiny crab bow ties, powdered wigs, framed posters of **Mumbles** singing opera, and Clacksworth sheepishly admitting he just wanted *one friend to play a duet with*!

### Cutscene Beats *(all pending — prompts in `manifest.json`)*
- `arc09-01-intro`, `arc09-02-mutes`, `arc09-03-mega`, `arc09-04-greenroom`, `arc09-05-cliffhanger`

---

## Arc 10 — The Forever Picnic *(The Surprise Mashup & Passing the Torch)*

### Story & Twist
After nine escalating mysteries, twists, conspiracies, and cosmic symphonies, players brace for a dark ultra-final super-boss… **and get hit with the most joyous curveball possible!**

Island 100 isn't a lair — it's an **Intergalactic Family Reunion & Bake-Off!** Word of the awakened Cosmic Music Box traveled across the Candy Galaxy, so **every faction's wildest vacationing cousins** (*Origami Kraken, Tardigrade Pirates, Sleepwalking Brass Bees, Clockwork Giant Snail, Backwards Candy Bears!*) arrive carrying beach umbrellas, potato salads, and lawn chairs! And the deadpan surprise "Final Rival"? **The Royal Platypus** — strolling in wearing swim goggles, flippers, and a crisp bow tie — NOT trying to conquer anything, just trying politely to swipe the **single extra-sparkly pickle-candy** on top of the 100-table cake!

### Gameplay Items
**Allies / Towers**
- **Unified All-Star Dock** — pick freely from the best iconic towers across ALL 9 previous arcs (Ant Guardhouse, Pollen Net, Barn Spotlight, Buoy Turret, Program-Bot, Sieve Gate, Paint-Blob Cannon, Alarm-Clock Rooster, Whale-Song Chime, Metronome Drum!).
- **Picnic-Blanket Swap-Pad** — lets you *relocate* any built tower instantaneously once per wave during Musical Chairs!
- **Bake-Off Oven** — cooks spare dropped candies into giant super-boost *Rainbow Cupcakes* that buff neighboring towers or distract hungry cousins.
- **Pickle-Candy Decoy** — shimmering green trophy bait that briefly convinces the **Royal Platypus** to strike a heroic tourist pose for a photo!
- **Camera Flash-Bulb** — *Click!* Snaps a real-feeling collectible **Polaroid snapshot** moment that freezes vacationing cousins mid-goofy pose!

**Enemies & Variants** *(Joyful Mashup Cousins!)*
- **Origami Kraken** — giant folded-paper sea legend gliding over land on dotted crease lines!
- **Tardigrade Pirate** — microscopic buccaneer wearing an oversized eyepatch inside a floating rum-barrel of lemonade!
- **Sleepwalking Brass Bee** — marches calmly in striped pajamas honking a tiny golden tuba off-key!
- **Clockwork Giant Snail** — leaves shiny brass gear-slime that speeds up *everybody* (friendly *and* rival!).
- **Backwards Candy Bear** — moonwalks gracefully toward the buffet table holding an empty plate!
- **The Royal Platypus** *(Ultimate "Boss"!)* — utterly unbothered, completely deadpan, wearing turquoise swim goggles and a polka-dot bow tie. Cannot be popped — only delayed, distracted with pickled treats, photographed, and politely outscored before reaching the top of the cake!

**Board & Keen Adventure Mechanics**
- **Event-Per-Level Genre Mashup** — *zero* filler: each of the 10 TD levels plays like a distinct wild Picnic Game!
- **ALL-Gadgets Belt (Keen)** — unlock every single tool from the whole saga at once (Pogo, Ant/Bee Disguise, Gum-Blaster, Honey-Glider, Play-Dead Cloak, Snorkel Straw, Wind-Up Keys, Size-Flip, Paint/Fold, Echo-Twin, Organ-Jump)!
- **Interactive Playable Credits (Keen Finale)** — stroll freely across a sunset sunrise tea party chatting with every character, playing mini-hoops with Clacksworth, and discovering **a tiny wooden door shaped like `"101"`!**

### Levels
**Tower Defense (10 — Wild Picnic Events!)**
1. **The Cousins Arrive** — Pure joyous introduction uniting the Unified All-Star Dock against vacationing origami, clockwork, and sleepy variants!
2. **Musical Chairs** — Every 20 seconds a giant brass whistle blows, and *all open tower pads teleport one spot clockwise*!
3. **Buffet Tug-of-War** — Simultaneous **TD + Ant Raid!** Both you *and* the rival Picnic Team race to grab the same pile of glowing sandwiches back to your own blankets!
4. **Blind-Taste-Test Fog** — Swirling cotton-candy mist hides incoming variant types until a single sniff from a Spotlight or Camera Flash reveals what's coming!
5. **The Three-Tier Bake-Off** — Classic *Pop-Up Cake* evolved into a spinning 3-layer wedding cake rotating in opposite directions!
6. **Relay Race** — Every two waves, **you swap playable factions!** (Defend as Bees → Raid as Ants → Guide as Whales → Sort as Tardigrades → Paint as Sketch Ants!)
7. **Grand Relay Remix** — Origami Kraken meets Storm-Sheep on shifting tide-flats with hand-drawn Crayon shortcuts!
8. **Smile for the Camera** — Win condition twist: score points by snapping **Flash-Bulb photos** of rare mashup cousins doing goofy poses right beside the cake!
9. **Goggles on the Horizon** — The **Royal Platypus** makes his deadpan entrance, calmly strolling past *everything* toward the sparkly pickle-candy!
10. **The Great Picnic Showdown** — Friendly, chaotic all-factions bake-off keeping the buffet stocked while tricking the Royal Platypus with Pickle Decoys until the dinner bell rings!

**Mega Level**
- **The 100-Table Banquet** — The grand endless-capable celebration map! A single panoramic festival uniting **open maze building + drifting Sky Whale docks + a syrup river drawbridge + rhythm-beat metronomes + pink/blue size patches + the Unified All-Star Dock**. Every past hero cheers from their own themed picnic table along the edges. Survive the Royal Platypus's final polite stroll around all 100 tables — and win the **Golden Sprinkle Spoon**!

**Commander Keen Adventure Levels (4 — Epilogue Odyssey)**
1. **The Lost Picnic Basket** — Pure sunlit joy-run across giant meadow hills using your *entire* ALL-Gadgets Belt at once — zero stress, tons of secret sparkle rooms and laughing cameos!
2. **Through All the Doors** — A breathtaking nostalgic gauntlet stitching **one signature micro-room from each of Arcs 1–9** together in a dazzling seamless dash!
3. **The Secret Behind the Barn** — Follow a sparkling trail of pickle crumbs behind the very first barn from Level 1 to find a tiny mossy brass hatch marked with a hand-painted **`"101"`** *(a wink to Sprinkle Farm's island 100 → beyond!)*
4. **Sunrise Tea Party** — Warm playable credits finale! Every single character — Farmer, Ant King (wide awake with coffee!), Queen Bee, Fox, Raccoon, Skunk, Opossum, Captain Taffybeard, Scylla (6 party hats!), Gingerbread Architect, Tardigrades, Baby Sneezy Dragon, Eraser Badger, Mama Dino, Sleepy Moflins, Grandpa Beekeeper, Grandpa Cumulus, Clacksworth, **The Royal Platypus**, and **Mumbles** *(who finally gasps: "OH! I remember your name!!")* — dances together as the full orchestra plays the Ant King's lullaby into sunrise.

### Cutscene Beats *(all pending — prompts in `manifest.json`)*
- `arc10-01-intro`, `arc10-02-platypus`, `arc10-03-mega`, `arc10-04-finale`

---

## Cross-Arc Running Gags & Narrative Payoffs

| Thread | Act 0 | Arcs 1–9 Evolution | Arc 10 Payoff |
| :--- | :--- | :--- | :--- |
| **Mumbles' Hats** | Forgetful catfish in *The Syrup Caves* | Barrister wig (1) → scarf (2) → bicorne (3) → paper boat (4) → spectacles (5) → doodle (6) → nightcap (7) → cloud-tub (8) → opera bowtie (9) | Party cone — *finally remembers your name!* |
| **Writing Systems** | Ant Writing + School Library key | Bee Hex-Script (1) → Pirate Flag-Code (3) → Music-Box Notes (9) | All scripts united on the `"101"` hatch |
| **Lullaby Motif** | Sleep-tune in *The Ant King's Throne* | Courthouse buzz (1) → whale migration song (8) → planet-awakening symphony (9) | Sunrise reprise with the whole cast |
| **Glowing Eyes** | Blinking eyes above the Act 0 party | Brass goggles (1) → owl props (2) → blushing sea-dragon (3) → baby dragon outside glass (5) → crab maestro (9) | Swim goggles on the deadpan Royal Platypus |
| **100 → 101** | Sprinkle Farm's island 100 | Cosmic music box made of 100 shaped islands (8–9) | Gift-box Island 100 + secret `"101"` hatch |

---

## Handoff Guide for Detailed Level Authoring (e.g. Claude)

This document intentionally defines the **high-level narrative, twists, mechanics, level names, and cutscene beats** without prescribing low-level wave arrays, HP tables, or tile coordinates. When implementing arcs:

1. **Preserve Act 0 untouched** — leave existing pages 0–121 in `js/antlab/round.js` and `js/antlab/nestmaps.js` working as-is; add a light chapter header or bridge card before Arc 1.
2. **Add an arc registry (`js/antlab/arcs.js`)** — group new content as `{ id, title, theme, tdIds, megaId, keenIds, mediaIds }` referencing [`assets/story/manifest.json`](../assets/story/manifest.json) by `id` (gracefully skipping any beat whose `status !== "generated"` so Arc 1 plays with full art immediately and later images drop in with zero code edits!).
3. **Keep rules pure & modular** — follow `CLAUDE.md` (pure logic modules with unit tests under `test/`, thin canvas rendering layers like `bigboard.js` and `nestdeep.js`, feature branch + PR, bump `APP_VERSION` on feature commits).
4. **Author one vertical slice per PR** — start with **Arc 1: The Wax Tax** (10 TD + *The Royal Comb Tribunal* + 4 Keen maps + cutscene viewer hook reading `assets/story/manifest.json`).

### Arc 1 build batches

Built in story order, one batch per PR (one full `npm test`, one version bump each). Cutscene images are left out for now and will be added later; note that `.github/workflows/pages.yml` doesn't copy `assets/` to the site yet.

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *Fine Print at Dawn*, *The Meadow Fence* | Worker Bee, Ant Guardhouse, Pollen Net, garden wall | Built (0.133.0) |
| 2 | *Honeycomb Overpass*, *The Sticky Audit* | Two-layer path, Judge Hornet, Lullaby Boombox | Built (0.134.0) |
| 3 | *Pollen Crosswind*, *Double-Signed Contract* | Pollen-Bomber, Wax-Armor Drone, Sun-Lamp, Ant Couriers | Built (0.136.0) |
| 4 | *Tether Alley*, *The Wax Courthouse Steps* | Tether-Tow Bee, Bramble Snippers, tilted board | Built (0.136.0) |
| 5 | *Night Audit*, *Repo-Man's Gambit* | Receipt Moth, Ant Decoys | Built (0.137.0) |
| 6 | *The Royal Comb Tribunal* | Queen Bee, Ant Stampers | Built (0.137.0) |
| 7 | *Up the Sticky Beanstalk*, *The Hex-Script Post Office* | Honey-Glider, honey-tubes | Built (0.138.0) |
| 8 | *The Drone Choir Loft*, *The Empty Vault* | Buzz-Mask, Wax-Melt Lantern | Built (0.138.0) |

Where things go: levels in `js/antlab/arc1.js`, bee and ally rules in `js/antlab/truce.js`, `js/antlab/pollen.js`, `js/antlab/court.js` and `js/antlab/tribunal.js`, their art in `js/antlab/truceart.js`, tests in `test/antwax.test.js`. The side-view maps are in `js/antlab/skymaps.js` (rules in `nest.js`), their art in `js/antlab/nestsky.js`, tests in `test/antsky.test.js` and `test/antvault.test.js`. New levels go on the end, so saved stars stay put.

### Arc 2 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *Rustles in the Rye* to *The Laundry-Line Heist* | Fox, Raccoon, Skunk, Opossum, Barn Spotlight, Fan-Vent, Stage Curtain, Yarn Roller, Popcorn Kettle, Thread Spool, the stitch plan | Built (0.139.0) |
| 2 | *Change of Heart* to *Midnight Workshop* | Friends carrying parcels, Fog-Owl, Snitch Crow, Fog-Bat, Decoy Basket, Button Launcher, Scarecrow, Firefly Jar, fog, parachutes, letters, power cord | Built (0.139.0) |
| 3 | *The Foggy Barn Siege* | Twelve panels, the sea chart | Built (0.139.0) |
| 4 | The four sneaking levels | Play-Dead Cloak, zip-ropes, parachute, applause levers, lamp levers, the six sea monsters | Built (0.140.0) |

Where things go: levels in `js/antlab/arc2.js`, rules in `js/antlab/night.js`, art in `js/antlab/nightart.js`, tests in `test/anttailors.test.js`. The sneaking levels: maps in `js/antlab/nightmaps.js`, art in `js/antlab/nestnight.js`, tests in `test/antnight.test.js` and `test/antzip.test.js`.

### Arc 3 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *Harbor of Stamps* to *Bubble-Sub Blockade* | Water and land, tide, lily pads, the sailing barge, Captain Taffybeard's flag, all eight swimmers, Buoy, Stamp Octopus, Clicky Clam, Lighthouse, Bubble Wand, Foghorn, Post-Cannon, Swirly Straw | Built (0.141.0) |
| 2 | *Kraken Mail Sorting* to *The Soggy Blueprint* | The Kraken's letters, Kraken Hug, the bottle, Cocoa Kettle, shivery bugs, Scylla's sneezing heads, lightning | Built (0.141.0) |
| 3 | *The Six-Headed Harbor* | Charybdis and her rafts, three mail docks, the brass mailbag | Built (0.141.0) |
| 4 | The five adventure levels | Rocking deck, rolling barrels, soggy ladders, Snorkel Straw, the whale's breath, barnacle trampolines, gramophones, bubble geyser, water slides, valves and pearls, hiding in a barrel, rafts, sneezy noses, the birthday party, the pier at dawn | Built (0.142.0) |

Where things go: levels in `js/antlab/arc3.js`, rules in `js/antlab/tide.js`, art in `js/antlab/tideart.js`, tests in `test/antsea.test.js`. The adventure levels: maps in `js/antlab/seamaps.js`, rules in `js/antlab/nestwet.js`, art in `js/antlab/nestsea.js`, tests in `test/antwreck.test.js`, `test/antpearl.test.js` and `test/antwhirl.test.js`.

### Arc 4 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *Attic Spark* to *Grandmother's Tabletop* | Wind-up mice that run down, cardboard tanks, marching gingerbread bots, tin bees, jack-in-the-boxes, toy turrets, Captain Gingersnap, the mid-wave ZAP, Program-Bot cards, Rubber Band pins, Domino Rows, Sleepy Bell and the kitten, Winder Drone, Salt Shaker, Fridge Magnet, the heating lens, sugar-cube dice, brass fuses | Built (0.143.0) |
| 2 | The four adventure levels | Button lifts, wind-up cranks, sleepy teddies, toys that stop when they run down, pendulums, turning gears, cuckoo perches and pop-out cuckoos, moving belts, yarn balls that unroll into bridges, woolly floors, the giant kitten, cards that flip up, the shrink-ray plug | Built (0.144.0) |

Where things go: levels in `js/antlab/arc4.js`, rules in `js/antlab/toys.js`, art in `js/antlab/toyart.js`, tests in `test/anttoys.test.js` and `test/anttoyplay.test.js` (a robot plays them all). The adventure levels: maps in `js/antlab/windmaps.js`, rules in `js/antlab/nestwind.js`, art in `js/antlab/nesttoy.js`, tests in `test/antwind.test.js`, and a robot explores them in `antdoll`, `antclock`, `antgears`, `antyarn` and `antbench`.

### Arc 5 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *Welcome to the Drop* to *The Teapot Boil* | Paths that fork, stalls and Water Bear shopkeepers, fusses (two mix-ups cost a pearl), Sieve Gate, Magnet, Prism, Amoeba, Sponge, Tissue Blower, foam walls to tap, static mites, dribbling jellies, the Heavy-Sugar Blob, stalls that open and shut, tourists in bubble helmets, stuck booths, the breath that lifts everybody, Hiccup Bubbles, a tickly nose, the boil that slides the stalls about | Built (0.145.0) |
| 2 | The three adventure levels | Floaty jumps, sticky walls to cling to and twang off, a moving staircase of bubbles, blood-orange globules, rolling foam, dew that makes you tiny or heavy, crystal bars and buttons, Mumbles in a fishbowl, fizz rings, a baby dragon, and out through a rip in the sky | Built (0.146.0) |

Where things go: levels in `js/antlab/arc5.js`, rules in `js/antlab/bazaar.js`, art in `js/antlab/dropart.js`, tests in `test/antbazaar.test.js` and `test/antbazaarplay.test.js` (a robot plays them all).

### Arc 6 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *The Red Margin Line* to *The Page-Turn Colosseum* | Outlines that candy can't touch till they're painted, Paint-Blob Cannon (tap to change colour), Fold-Fan, Colour Wheel, Inkwell, bare paper, crayon walls you draw, cranes that pop up at a dotted line, chalk dust, puddles that slide towers about, Scribble-Monsters that want three colours, towers that see in straight lines, the Eraser Badger (rival, then friend), a page that folds in half, smudges, a page that turns over with ghosts to build on, unfinished towers | Built (0.147.0) |
| 2 | The five adventure levels | Paint jars to jump on that colour the platforms in, ruler springboards, dotted lines to duck on that fold a paper town up, paper cranes to ride, a giant rubber to run from, blocks that swap with every jump, the first Mumbles on a sticky-note, hair-dryers to bump that dry the paint into stairs, slidy wet paint, and clock hands that crawl out backwards | Built (0.148.0) |

Where things go: levels in `js/antlab/arc6.js`, rules in `js/antlab/paper.js`, art in `js/antlab/paperart.js`, tests in `test/antpaper.test.js` and `test/antpaperplay.test.js` (a robot plays them all); the adventure levels' maps in `js/antlab/inkmaps.js`, rules in `js/antlab/nestink.js`, art in `js/antlab/nestpaper.js`, tests in `test/antink.test.js` and one file a map.

### Arc 7 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *The Lavender Moon* to *The Eclipse Conga* | Sleepwalkers you wake up and never pop, conga lines that hold hands, Alarm-Clock Rooster (a ring that rolls out), Pillow Catcher, Sunbeam Mirror (bounces a ray of dawn), Toast Fan (breakfast sugar), Echo Pedestal (does what it heard, two seconds later), foxes who want five more minutes, moflins that hum people back to sleep, sloths that start at the basket, Zzz bubbles to tap, Echo Dinos that shrug off the tower they copied, Mama Dino's stomping lane, hedges with mirrors to turn, a basket that starts empty, waves that run backwards, old friends from every arc in pajamas, the dawn bell, eclipses | Built (0.149.0) |
| 2 | The four adventure levels | Squashed apples that un-squash into ladders, waterfalls that go up, an Echo Twin who does what you did three seconds ago (so you can stand on two buttons), marshmallows that sink while you stand on them, Mama Dino's tummy to ride, springy odd socks, a music box and alarm clocks that put a whole chimney to sleep or wake it (clouds and moonbeams, or biscuits), a nightshirt to float down on, singing stones to touch in order, and Grandpa Beekeeper with his radio tuned to the clouds | Built (0.150.0) |

Where things go: levels in `js/antlab/arc7.js`, rules in `js/antlab/dream.js`, art in `js/antlab/dreamart.js`, tests in `test/antdream.test.js` and `test/antdreamplay.test.js` (a robot plays them all). The adventure levels: maps in `js/antlab/dreammaps.js`, rules in `js/antlab/nestnap.js`, art in `js/antlab/nestdream.js`, tests in `test/antnap*.test.js`.

### Arc 8 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *First Fin Above the Barn* to *The Migration Over Sprinkle Valley* | Open sky with no path at all, whales you steer and never pop, dotted lines that show where they'll swim, Wind Chimes (turn the arrow), Storm-Sheep lightning, Woolly Rods, docks built on a whale's back by tapping it, Spark-Fleas and sneezes, a flower you drag, lost babies, Comet Moths and dark clouds to hide in, pirate airships and Fluff Cushions, Grandpa Cumulus who needs three chimes, three altitudes, a rod rodeo, Tangle-Clouds to tap, and three colossal whales to build on | Built (0.151.0) |
| 2 | The four adventure levels | Balloon baskets that only set off with you in them, sails that throw you, a cargo net, storm-sheep to bounce on that make your hair frizzy (your next jump goes a very long way), woolly rods to zip along, tuning forks that float every teacup to a new height, Mumbles in a brass tub of cloud, wind to jump with, four brass lenses that make ladders of starlight, and the 100 islands turning out to be the pins of a music box | Built (0.152.0) |

Where things go: levels in `js/antlab/arc8.js`, rules in `js/antlab/pod.js`, art in `js/antlab/podart.js`, tests in `test/antpod.test.js` and `test/antpodplay.test.js` (a robot plays them all). The adventure levels: maps in `js/antlab/airmaps.js`, rules in `js/antlab/nestair.js`, art in `js/antlab/nestcloud.js`, tests in `test/antair*.test.js`.

### Arc 9 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *The Tuning-Fork Reveal* to *The Un-Silencing Finale* | Two new kinds of board (paths that swoop, and a honeycomb with six ways to go), a beat you can see and tap along to, Metronome Drums that make towers near them play right on it for double, a Catching Crew, Prism Beetles to turn so each colour hits its own note block, the six-act Encore Bandstand, Bell-Clappers, the big silence in wave three, humming strings that pluck people back two tiles, sponges that need two colours at once, spiders with scissors, Clacksworth's two claws to tap, a bonus for every different act on stage, and a finale that wins back an instrument and a colour with each wave | Built (0.153.0) |
| 2 | The five adventure levels | Golden forks that shimmer once a bar and fling you across, organ pipes that puff in turn from do to do, clock hands that tick you round an hour at a time, pendulums, a weight that slows every clock down, four song-shards, a belfry with no sound and no colour till you pull its bell ropes (and each bell brings back an instrument, a colour and a staircase), powder puffs that make everybody sneeze, a wig and bow tie to get past the stars-only gates, posters of Mumbles with secret ways behind them, a duet with Clacksworth, and an invitation from everybody | Built (0.154.0) |

Where things go: levels in `js/antlab/arc9.js`, rules in `js/antlab/song.js`, board shapes in `js/antlab/layout.js`, art in `js/antlab/songart.js`, tests in `test/antsong.test.js`, `test/antlayout.test.js` and `test/antsongplay.test.js` (a robot plays them all). The adventure levels: maps in `js/antlab/songmaps.js`, rules in `js/antlab/nestmusic.js`, art in `js/antlab/nestsong.js`, tests in `test/antsongmaps.test.js` and the other `test/antsong*.test.js` files. The new board shapes turn up in earlier arcs too (`curvy`, `hex` or `bendy` on a level).

### Arc 10 build batches

| Batch | Levels | New pieces | Status |
|---|---|---|---|
| 1 | *The Cousins Arrive* to *The 100-Table Banquet* | A different picnic game on every level: ten All-Star towers (one from each old arc, in party hats) plus Bake-Off Ovens, Pickle Decoys and Cameras, six silly cousins, chairs that everybody moves round when the whistle blows, a blanket that whisks a tower away once a wave, runners racing for the same sandwiches, candyfloss fog, a three-tier cake that spins both ways, a relay with a new team and captain every two waves, a tide with a crayon shortcut, photos to snap, the Royal Platypus who never gets full, two trays of towers, and a banquet with whales, a drawbridge and size patches (and, once it's won, encores that never end) | Built (0.156.0; encores 0.158.0) |
| 2 | The four adventure levels | A sunny run over six hills with a toy from every old arc, nine rooms joined by nine big doors (each drawn the way its own arc looks), a trail of pickle crumbs behind the very first barn down to moss that lights up under your boots, four stones in four old scripts and a brass hatch marked "101", spinning teacups you can ride, a cake to climb, moflins to bounce on, and a sunrise that comes up as you find the candies, with the whole cast dancing to the King's lullaby | Built (0.157.0) |

Where things go: levels in `js/antlab/arc10.js`, rules in `js/antlab/picnic.js`, art in `js/antlab/picnicart.js`, tests in `test/antpicnic.test.js` and `test/antpicnicplay.test.js` (a robot plays them all). The adventure levels: maps in `js/antlab/feastmaps.js` (long ones are made of parts, each drawn by the arc it's from), art in `js/antlab/nestparty.js`, tests in the `test/antfeast*.test.js` files. `test/antpage.test.js` opens every level on the page itself.

---

## Extra Levels: Hordes, Switching Sides & The Everything Horde *(built)*

Arcs 1–10 have no horde levels, and only Arc 2 has one where you play the other side (*Burglar's Confession*). This adds **20 levels**: 9 side-switching levels, 10 hordes and one last horde with every tower. That takes Sugar Ants from 274 pages to 294.

### Numbering: in-between levels

Each level has one page number today, and it does three jobs: where the level sits in the list, the number on screen, and where its stars are saved. Putting a level in the middle would move everyone's stars, records and farm progress. So the three jobs get split up:

| | What it is | Example: Arc 1's horde |
|---|---|---|
| **Save slot** | The page number used by stars, records, encores, `?level=` links and the farm. Never changes; new levels take the next free one | a slot from 274 up |
| **Place** | Where it comes in the list, and what "Next" goes to | just after *The Royal Comb Tribunal* |
| **Label** | What's shown on screen | **133B** |

- **Labels:** both extras come straight after their arc's mega level and borrow its number: **A** switches sides, **B** is the horde. No existing level changes its number.
- **Unlocking:** an extra opens when the story level before it is beaten. Extras never lock the story: the next story level only needs the *story* level before it.
- **The farm** keeps to the 274 story pages, so farms already part-way through carry on where they were. Extras are played from the Sugar Ants page.
- **Where it changes:** order and labels go in `js/antlab/round.js` (pure, unit-tested). The level list, "Next", the HUD and end cards in `js/antlab/main.js`, and the level picker in `games.html`, read them from there. `ANTS_LEVELS` in `js/game/rules.js` stays at 274, so its test has to compare it with the story pages only.

### The levels

| Arc | A: play the other side | B: horde |
|---|---|---|
| **1** | **133A Bailiffs on the Job** — You're the bees! Fly over nets and knights to collect the wax | **133B The Big Buzz** — The whole hive at once |
| **2** | *(already has 145, Burglar's Confession)* | **148B The Midnight Rush** — Every owl, crow and bat, while your friends keep running home |
| **3** | **163A Keep the Eggs Warm** — You're the Barnacle Ants and Kelp Bees, getting your eggs to a warm dock | **163B High Tide Horde** — The tide comes in, and so does everybody else |
| **4** | **179A Toys, March!** — You're the wind-up toys. Get home before your keys run down | **179B Toybox Tip-Out** — Somebody tipped out the whole toybox |
| **5** | **194A The Shopping List** — You're the shoppers. Pick the way to the right stall | **194B Everybody Shops!** — A giant rush to sort, not pop |
| **6** | **208A Colour Us In!** — You're the sketches. Find some paint before the Badger rubs you out | **208B Scribble Stampede** — Every doodle in the book, all needing colour |
| **7** | **224A Five More Minutes** — You're the sleepwalkers. Tiptoe past the roosters without waking up | **224B The Longest Conga** — One enormous line to wake up |
| **8** | **239A Follow That Whale** — You're the whale pod. Choose the winds and dodge the Tangle-Clouds | **239B Whale Rush Hour** — The biggest migration ever, to steer and not pop |
| **9** | **254A Shhh!** — You're the Mute Moths. Hush the band so a baby moth can nap | **254B The Loudest Night** — Everybody comes to dance, right on the beat |
| **10** | **270A Goggles On** — You're the Royal Platypus. Stroll politely to the pickle-candy | **270B Second Helpings** — All the cousins are still hungry |

Hordes follow each arc's own rules: if an arc wakes, sorts or steers instead of popping, so does its horde. Side-switching levels build on *Ant Raid* (`raid: true`).

### 275. The Everything Horde

- **Place:** the last level, after *Sunrise Tea Party* (274), so that stays the story's ending. It's at the end, so it gets a plain number.
- **Towers:** all **75** different towers (85 kinds in the code, less Arc 10's ten party-hat copies), in **one tray per arc**.
- **Board:** one huge map with grass, a harbor, a tabletop, a sketchbook page and a patch of sky, so every tower has somewhere it works. Any tower that would do nothing here gets a simple "works on anybody" version, as Arc 10's did.
- **Waves:** each arc's characters come in story order, and each arc's wave opens its tray. Then everybody comes at once, led by the Ant King, Judge Hornet, Admiral Barnacle-Beard and the Royal Platypus. They're hungry party guests, not baddies.
- **Ending:** it never stops, and you always win. Stars are for how long you held out, like *The Horde*.
- **Speed:** a cap on how many are out at once, so phones keep up.

### Build status

Built in one go in 0.166.0: the numbering, all 20 levels, and the simple rules they share.

- **Levels and words:** `js/antlab/extras.js`.
- **"Works on anybody" towers and the trays:** `js/antlab/plain.js` (used by the A levels and The Everything Horde; the B hordes keep their arc's own rules).
- **Switching sides** (the trick button, keys, paint, shopping list, wind...): `js/antlab/swap.js`, drawn in `js/antlab/swapart.js`.
- **Tests:** `test/antextra.test.js`, and `test/antextra-hordes.test.js` for the robots.
- **Hordes B** end after 2 minutes 30, with 2 stars for lasting 1 minute and 3 for 2 minutes. *The Everything Horde* never ends: 1 minute for 2 stars, 2 minutes 30 for 3.

*Relay Race* (Arc 10) was planned as a real change of sides every two waves, and was built as tower defense with a new set of towers each time. It stays as built; *Goggles On* covers switching sides in Arc 10.
