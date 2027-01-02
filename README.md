# Sprinkle Farm

A candy-themed farming game for kids, played in the browser. Plow the grass,
plant candy crops, harvest them for gold, and grow your farm into a chain of
shaped islands: a heart, a Candy Castle, an octopus, a pirate ship… all the
way to island 100, shaped like a giant "100". Scare off foxes and the
shadowy burglar, and keep the blackberry brambles from taking over.

**Status:** v2 is built and live (0.x versions until the 2.0.0 launch). v1
was a one-off prototype; this repo is its rebuild as a proper project. What
was planned, what was added since and what's next are in
[docs/PRD-v2.md](docs/PRD-v2.md).

## Try it

Live at **https://jackfhebert.github.io/Sprinkle-farm-2/**, published from
`main`.

- **Play** (`play.html`): the game, in an angled 2.5D view. The islands
  sit in a candy-blue sea, and every minute or so a pirate ship, a whale
  or a friendly octopus passes by between them, or more rarely a sea
  legend made friendly: a smiling Kraken with a toy boat, Scylla's six
  silly sea-dragon heads, or Charybdis the whirlpool, burping bubbles
  (just scenery). Fluffy **moflins** (silver, gold, pink and blue; one
  joins a new farm straight away and one more with each new island, eight
  in all, two of each colour) shuffle slowly about the farm, and any crop picked within 3 tiles
  of one is worth double. It opens on
  "Who's farming?": each player has their own farm, a name and a
  favourite-candy picture, and can be renamed, removed or started over
  without touching anyone else's farm. "Move farms to another computer…"
  there gives one short code for every farm (names, farm size, gold,
  upgrades, helpers, collection and game levels; crops start fresh) to
  paste into the game on another computer or web address, or open
  `play.html#farms=<code>` there. Each farm grows island by island (Grow Farm), saves by itself, and keeps crops
  growing while you're away. Helpers candy-blast foxes and burglars,
  blackberry brambles creep in, some crops grow golden, and the Candy
  Collection book fills up as you harvest. Pick which candy to plant in the
  Planting bar. There are 36 crops: the Plow unlocks a new one at each
  prime level, from the Sprinkle Tree to Ganache Grove (Plow 97) on the
  classic islands, then ten more past them, from the Gummy Bear Bush
  (Plow 101) to the Rainbow Cake Tower (Plow 149). Land past the classic
  islands gets dearer as they arrive, then levels off. Sound effects, with a mute button. Drag to look around,
  scroll or use the buttons to zoom. Keyboard: G grow, P plow, H helper,
  S speed, B book, F my island, 0 whole farm.
- **Original v1** (`v1.html`): a faithful rebuild of the first version, kept
  for comparison.
- **Art lab** (`art-lab.html`): the v2 art style, every crop at every growth
  stage, the characters, and the farm growing island by island.
- **Fox Round-Up** (`fox-lab.html`): a bonus game for bigger farms. Cheeky foxes hide in a candy field at golden hour. Spot them by
  rustles, peeks, tails and snores, tap a clump to look inside, and tap a fox
  you can see to whistle. It freezes, so you can walk over and catch it. Caught
  foxes float home in candy bubbles. An illustrated How to play (with
  little animated examples) opens first, and again from the ? button.
  In the farm game it comes as an offer: once a farm has reached its second
  island, every 2nd or 3rd fox group asks "Round them up?" (with at least
  3 minutes' rest after each Round-Up or "Not now"). Yes opens the Round-Up
  over the farm, which waits. A farm's first Round-Up has 6 foxes instead of 9. Coming back pays gold for the foxes found and
  the candy saved. The offer stays until someone answers it, wiggling (with
  a fox yip) every 15 seconds so it isn't missed.
  Each round has its own weather (`js/foxlab/weather.js`). Before 7 in the
  morning or from 5 in the evening (by the player's own clock) it's a
  moonlit **night** Round-Up: stars, fireflies, and the farmer carries a
  lantern. In the daytime it's golden hour 40% of the time, and 15% each
  **rainy** (grey clouds, puddles, and a rainbow when the rain stops at the
  end), **snowy** (falling snow, frosted crops, and footprints: paw prints
  where the foxes ran, which lead to where they hid, and the farmer's boot
  prints, all slowly filling in with snow), **windy** (an autumn day with
  leaves tumbling past; every few seconds a gust sweeps across, the crops
  lean over and a hidden fox's tail blows out of its clump) and **foggy**
  (a mist that's clear round the farmer and thick further off; hidden
  foxes puff out little clouds of breath, and now and then their eyes
  twinkle through the mist). Each weather has its own tip as the round
  starts. `fox-lab.html?weather=fog` (or `wind`, `snow`, `rain`, `night`,
  `golden`) picks one to try out.
  At night, two **skunks** and two **opossums** (`js/art/critters.js`) hide
  in the crops too, so grabbing every rustle doesn't pay: look first, and
  only catch the foxes. Bump into a skunk and it sprays (PEE-YOO!): the
  farmer is stuck holding his nose for a few seconds, and every fox nearby
  says "Ew, stinky!" and runs off the field for the rest of the round.
  Bump into an opossum and it faints dramatically, then springs up
  ("Ta-da! Just kidding!"); while the farmer stands there puzzled, the
  nearest fox tiptoes off with a candy. Critters waddle to new clumps now
  and then. The end card says how many times you got skunked.
- **Lights On!** (`lights-on.html`): the burglars' bonus game, in 3D
  (three.js, vendored in `js/vendor/`). It's night on the farm, and sneaky
  burglars are hiding round the farmyard with sacks of candy: behind the
  barn, in the haystack, behind the shed, the candy cart, the gumdrop bush,
  the well, the crates and the tractor. Each spot has a lamp: tap a spot to
  switch it on, and a burglar hiding there is caught in the light. He leaps
  out ("Eep!"), drops his sack (the candy bursts out) and scampers off
  home. Tap one you can see tiptoeing between spots to catch him with the
  farmer's torch. Clues: a spot wobbling, a hat peeking over the top, a
  giggle, a crunch (a snacker munching the candy) and the sprinkle trail
  his sack leaks as he goes. Light a lamp next to a burglar's spot and he
  hears the click and tiptoes off. Sometimes a lamp finds a cat, an owl or
  a frog instead. A lit lamp needs a moment before it clicks on again. Only one lamp
  is on at a time: switching one on switches the others off.
  Moonlight, real lamplight with shadows, glowing bulbs, fireflies, mist and
  twinkling stars; the sky warms up as morning comes. The night lasts
  90 seconds: at dawn any burglar still about runs home with his sack.
  Made for small hands: burglars tiptoe slowly, a tap near one in the open
  still catches him, and a lamp catches anyone walking close by. On the
  first 3 nights they don't hear lamps next door. On a first night, a
  bouncing arrow and "He's hiding behind the barn! Tap there!" show where
  the first one hid a few seconds after he hides; on any night the arrow
  comes back if nobody has been caught for 15 seconds, and the burglar it
  points at stays put until he's caught.
  **Level 2, the big farm**: once a night ends with every sack back, the
  next nights are on the big farm, a web of paths to explore: we walk (by
  ourselves, at eye height, like sneaking round in Thief) along the paths,
  round the bends, and just before paths meet (with the crossing still in
  view) we stop and the farmer picks a way with big arrows (or the arrow
  keys; "Turn round" goes back any time). The view turns into a bend, or
  the way picked, a few steps before the corner. Dragging looks round side
  to side (the view drifts back ahead once let go); on the big farm a tap
  acts when the finger lifts without having dragged (a quick tap that
  slides a little still counts). A burglar you can see can be tapped:
  out and about (even between the corn plants, or far off in the mist as
  long as he can still be made out), or peeking out of his hiding spot.
  Between the paths are fields of candy corn taller than the farmer, so you
  only see down the lanes (and can't tap through the corn), and a few open
  meadows. There's a hiding spot by every path (27), a fence, farmhouses
  and gumdrop trees all round. The layout is the same every night; where
  we start, and where the burglars go, changes. A little map in the corner
  shows where we are and ripples where a noise comes from (a burglar
  climbing in, a giggle, a crunch), but not the paths. Each night has its
  weather: clear (a little mist, four banks of thick fog), foggy (thick fog
  everywhere, still air) or rainy and windy (clouds over the moon, rain
  streaking down with the sound of real rain on a roof, the corn blowing
  about in gusts of wind, thunder rolling far away now and then, and
  sprinkle trails washing away faster; the rain, wind and thunder are free
  recordings in `sounds/`, see its CREDITS.md). `?weather=clear|fog|rain` picks one for testing. When the
  guide shows a spot, the way to it glows at each fork (if the farmer
  hasn't picked a way after 5 seconds) and the walk stops
  by it. 5 burglars, two about at once, creep in over the nearest fence and
  run off that way. The night lasts 2 minutes 50. Taps work just the same.
  Night creatures get in the way on the big farm: a raccoon (masked, just
  like a burglar) and two sheep wander about, a bunny hops across the path
  ahead now and then, and a hedgehog makes a free spot wobble and rustle
  like a hiding burglar (the lamp finds him: "snuffle!"). Tapping one costs
  nothing ("Not me!", "Baa!", "Boing!"). Bats circle overhead and swoop
  across, and glowing eyes blink in the dark.
  Far off, everything fades into the fog, and taps only reach what you
  can see (about 20 away, less in a fog bank).
  Burglars aren't daft: they never head for a spot whose lamp is on, and
  never step into a lamp's light; they wait at the edge for it to go out
  (or go elsewhere). Switching a lamp on right by one still catches him.
  On the farm, once a farm has reached its second island, every 2nd or 3rd
  burglar asks "Catch him?" (at least 3 minutes apart, and never while a
  Round-Up offer is waiting). Yes opens Lights On! over the farm, which
  waits; a farm's first night has 3 burglars, later ones 4. Each sack got
  back pays 15 harvests of your current crop.
- **Candy Cannons** (`cannon-lab.html`): a prototype artillery game,
  side-on, against the Candy Pirates. Drag back from anywhere and let go to
  fire (or arrow keys and Space; 1–6 pick the ammo). You fire, they fire,
  then their galleon sails closer. Blasts dig craters in the island; shots
  that land in the sea turn it into rock candy, and a reef above the water
  stops the ship. Sink it, or hold it off until the tide turns. Fifty
  levels, unlocked one by one (`?all` opens them all, `?level=2&play`
  starts one, counting from 0, `?demo` for a robot player): after the
  first four, a very windy one, a fast little sloop, two cannons on a
  smaller ship, a storm with big waves, a tough iron hull (with extra
  jawbreakers) and the Pirate Admiral. Levels 11–30 get harder: fewer or
  no aiming dots, pirates who patch their ship each turn, sharper aim,
  three cannons, gales, night and fog, Captain Taffybeard and the Pirate
  Queen. Levels 31–50 get strange: moon gravity and heavy water, a tiny
  raft and a giant galleon, bumper boats that a hit knocks back out to
  sea, bouncy shots, only one kind of ammo (as much as you like), a ship
  that never fires but sails fast, and the Pirate King.
  On the farm, the Candy Pirates disaster asks "Fire the cannons?". Yes
  sends the pirates off the farm (their gumballs are tidied) and opens
  Candy Cannons over the farm, which waits, at that farm's level; "Not
  now" leaves the disaster as usual. A win pays 15 harvests of your
  current crop per star and opens the next level; losing costs nothing.
- **Gumdrop Invaders** (`invaders-lab.html`): a prototype space-invaders
  game against the Gumdrop UFO fleet. Hold on the screen and slide to run
  (you fire while holding), or arrow keys and Space. Saucers march, step
  down at the edges and drop jelly beans; cotton candy clouds give cover
  and get nibbled away. Hit the Mothership for a power-up (triple spray,
  rapid fire, gumball bubble). Pop them all to win; lose if they land or
  three beans splat you. Fifteen levels, unlocked one by one (`?all`,
  `?level=2&play`, `?demo` for a robot player). Levels 5 to 10 get harder
  (a jelly bean storm, two tough rows, fewer and nibbled clouds, a fleet
  that starts low, motherships everywhere, the biggest fleet). Levels 11
  to 15 are dreamy and strange, under a sky that slowly drifts through the
  rainbow: Wavy Gravy (shots wiggle up in waves with rainbow trails and
  bounce off the walls; the fleet sways), Mirror Mirror (the fleet glides
  the opposite way to you, with a ghostly echo across a mirror line),
  Kaleidoscope (a turning mandala of saucers), Lava Lamp (wobbly blobs
  that split in two when popped, and sometimes merge) and Far Out (a
  mandala of saucers that split, with wavy shots).
  On the farm, the Gumdrop UFO disaster asks "Pop the fleet?". Yes sends
  the UFO off the farm (dropping any crops it took) and opens Gumdrop
  Invaders over the farm, which waits, at that farm's level; "Not now"
  leaves the disaster as usual. A win pays 15 harvests of your current
  crop per star and opens the next level; losing costs nothing.
  Levels 16 to 30 are Saucer Landing: now you're the gumdrops. Tap a
  saucer to send it diving, then steer it past a robot farmer's sprinkle
  shots to land on the farm. A bonk just sends it back up, dizzy, and a
  jelly bean makes the farmer sticky for a moment. Land them all to win;
  stars for how fast.
- **Sugar Ants** (`ants-lab.html`): a prototype tower defense game. The
  ants march from their hill along a crumb path to your candy basket, grab
  a candy and carry it home; pop one on the way back and the candy rolls
  back. Pick a tower (lollipop, soda fizzer, caramel pot, mint fan; keys
  1–4) and tap the grass to build; tap a tower to upgrade or sell it.
  Send each wave when you're ready (Space), ×2 to speed up (F). Win by
  getting through every wave; lose if they carry off all 10 candies.
  Seventy-five levels (`?all`, `?level=2&play`): from level 5 the path forks, a
  second anthill turns up, or the basket sits in the middle, and each ant
  takes its own route. Levels 10 to 14 bend the rules, one new trick
  each: fire ants stop beside a tower and chew it (down a level, or a
  level 1 tower is eaten up; towers shoot a chewing ant first, and a fan
  blows it off); clever colonies pick the route where fewest got popped
  and dig a tunnel under a spot where lots did (ants underground can't be
  hit); flying ants skip the path and fly straight to the basket (caramel
  can't catch them); jelly ants split into two jelly beans when popped; and
  on Off the Rails a new anthill pops up partway through (towers in its way
  are sold back in full). Levels 15 to 50 (0.90) keep going: new places
  (a picnic blanket, the kitchen floor, sand that slows ants, snow that
  speeds them up, rain that washes them back, a conveyor belt), new ants
  (tiny swarms, leaf cutters whose leaf soaks a few hits, diggers that
  burrow under the path, sneaky ants towers only see up close, hoppers
  that jump over caramel, armoured candy beetles), and odd rules (two
  baskets, build on one side only, night waves where towers see less, a
  sugar rush, Switcheroo where anthill and basket swap ends, upgrade
  only, one tower kind only, surprise anthills), ending with The Giant
  Ant and The Big Picnic. Levels 51 to 75 (0.102) mix it all up:
  places with new ants (sneaky ants in the snow, beetles on the beach,
  flyers in the kitchen, jelly ants on the belt), mixed-up rules (night
  plus Switcheroo, right side only, two baskets at night), puzzles (only
  cannons, only fizzers, four towers at most, no upgrades), weird ones (a
  storm, zoomy snow, five anthills on one trail, three surprise
  anthills) and a finale ending with Two Giants and The Giant Party.
  From 0.91 there are six more towers, each
  first met on the level whose ants it answers: the Honey Pot (ants
  popped near it give double sugar), the Jawbreaker (the one thing you
  put on the path: it bonks the ants that walk over it, then it's used
  up; hoppers jump it), the Peppermint Spinner (hits every ant close
  by), the Licorice Root (reaches ants underground), the Lantern Lolly
  (towers in its light see further, even at night, and sneaky ants in
  it are spotted) and the Gumball Cannon (slow, long reach, one big hit
  that cracks beetle shells). Each level offers its own set of towers
  (up to seven; keys 1 to 7 pick from those shown), a few cap how many
  you can build (sell one to make room) or how far they upgrade, and
  the first hint of a level says what's new or different. Every game the layout changes: the level may be mirrored,
  and candy rocks land on some of the grass (often on the best inside
  corners, never all of them), where nothing can be built. On a phone
  held upright the board is turned on its side.
  Unfinished ants are half-drawn sketches that keep stopping to draw in
  a bit more of themselves. On level 76, The King Ant, a King Ant twice
  the Queen's size strolls about: towers can hit him but he never pops,
  he never takes candy, and once a lap he wanders off the path for a
  coffee that perks him right back up. Stop all the other ants to win.
  Levels 77 to 91 are the Ant Raid: now you're the ants. The towers are
  already built; tap an insect in the dock to send it (each costs crumbs,
  which come back when it gets home or gets bonked home dizzy), tap a path
  to send ants that way, and tap Dig, then the path, to dig a tunnel where
  towers can't see your ants (only licorice reaches them). Fire ants chew
  towers up for extra crumbs. Bring the candy home to win; every bonk makes
  the colony a little braver (tougher), so any plan wins in the end, and
  a quick raid gets 3 stars.
  Levels 92 on are the Underneath, a tilted 2.5D world with no paths. The
  Tipping starts as a plain flat picnic; after wave 3 the ants dig one hole
  too many, the ground tips up and the path crumbles away. From then on (and
  all through No Path At All) ants take the shortest way over open ground,
  round your towers, so what you build is the maze. A trail of crumbs shows
  the way they'll go. Wafer Walls are cheap and just stand in the way; shut
  the ants out completely and they chew through. Hopper ants jump right over.
  Between waves, packing a tower up gives back all its sugar.
  Melting Rain: showers melt lollipops a level at a time until they wash
  away, umbrellas keep the towers round them dry, and puddles slow ants.
  Snail Town: snails are slow and very tough, hide in their shells when hit,
  and leave slime that ants hurry along; two towers can ride the giant snail.
  The Long Fall: ants float down on parasols and back up on balloons, blown
  about by a wind you're told about before each wave, and towers only go on
  the falling furniture.
  Big and Small: pink patches make ants and towers huge, blue ones make them
  tiny, and tiny ants squeeze through gaps between towers.
  The Pop-Up Cake, the last one: guard a basket on top of a three-layer cake
  with an anthill at each corner. Win, and the world folds flat again.
  Levels 99 and 100 are the way to space: The Sugar Rocket test-fires and
  hurries the ants along, and in Lift-Off the gravity keeps going off, so
  ants float over your walls (but every hit knocks them back).
  Levels 101 and 102 are whole worlds you can spin: Gumball Moon (a ball) and
  The Donut (around the outside, or the short way by the hole). In level 103,
  Candy Rings, your towers ride two rings that turn around a planet. In 104,
  Wormholes, ants jump between islands through swirls, and you move one. In 105, Moon Hop, they
  leap from crater to crater, and in 106 a Hungry Black Hole slurps them up
  and burps them out again
  (a few slingshot right around it). In 107, Black Hole Waltz, three small
  ones pull each other together and merge.
  Levels 108–111 are the big boards: The River (tap the bridge to dunk ants,
  until they learn to wade and lay planks), Clever Clogs (ants remember where
  they got popped; steer them with gates, crumbs and silly signs), The Siege
  (ladders, battering rams and catapults), and The Horde (one giant anthill,
  and a last wave that never stops until all the candy is gone).
  Level 112, Into the Anthill, is a one-off platformer: you're the farmer,
  sneaking past ants as big as you to get all 10 candies back.
  Levels 113–117 are more hordes. Endless Horde never stops: new kinds of ants
  keep turning up, and it remembers the record (how long, and how many ants).
  In Night Horde, Double Trouble (two giant anthills), Moon Horde and Ants
  Everywhere! (three anthills, four baskets) the last wave has to be held off
  for two minutes. New ants: balloon, trench-coat, marching band and snowball.
  Levels 118 and 119 go deeper under the anthill, as the farmer again. In The
  Ant School you dress up as an ant and march past the teachers; in The Mine
  Carts you ride carts, pull levers and duck. They open after Into the Anthill.
  All 113 of these sneaking levels are on the World map, at the top of the level
  list: 22 places along one path, each with its own map of doors. Places he
  hasn't got to are asleep; finished ones get a flag.
  **Spoiler:** after the very last burrow come the Dragon Castles (`castle.js`,
  `castlemaps.js`): 28 levels in seven castles, flown on a dragon and then run
  and jumped. They're a surprise, so nothing in the game mentions them until
  he's past the mother dragon. To look first: `ants-lab.html?all`.
  Then come The Syrup Caves (dark, with a syrup lake that rises and falls, and
  Mumbles, who chases you and forgets why), The Horde Factory (ride balloons
  and snowballs, wear a trench coat, run while the band plays, stick ants down
  with bubblegum) and The Ant King's Throne (find the four bits of his music
  box and play him to sleep). Every anthill level has ledges to grab, a hidden
  room, a lost baby ant, and signs in ant writing; the key is in the school
  library. The Anthill map has a door to each of them.
  The Emperor's 500 (levels 277 to 776, `js/antlab/empire.js`) are twenty
  lands of 25 levels each, made from their numbers; the first level of every
  land is always open. New in them (`royals.js`): wasps, the Wasp Queen, the
  King Ant's Dad (can't be popped, but his jokes stop everybody) and the
  Emperor Ant. After them come eight more lands, The Deep Down (levels 777 to
  1000). Six of those have six sneaking levels each in among the towers, made
  from numbers too (`denmaps.js`, drawn by `nestden.js`). After level 1,000
  come three places that are all sneaking (`showmaps.js`, `showart.js`), each
  open from the start: Dino Dig, The Big Top and Moon Base. A fourth, the
  Secret Playroom, only wakes up when you've found ten baby ants,
  and at 25 so does The Giant Burrow: one huge level, under the whole map.
  Under that are four more hidden burrows, each hotter than the last, right
  down to a sleeping dragon. Each one shows up when he beats the one above.
  In any sneaking level the ⌚ button (or G) opens Paddle Ants on the farmer's
  watch (`paddle.js`, `paddleart.js`): bat and ball with Mumbles, with bricks,
  surprises and a new trick every round. The level waits.
  On the farm, the Sugar Ants disaster asks "Build towers?". Yes sends
  the ants off the farm (dropping the crops they carry) and opens Sugar
  Ants over the farm, which waits, at that farm's level; "Not now" leaves
  the disaster as usual. A win pays 15 harvests of your current crop per
  star and opens the next level; losing costs nothing.
- **Robot Rescue** (`robot-lab.html`): a prototype programming puzzle.
  Lay picture cards in a row (step, turn left, turn right, jump, and a
  repeat card that holds other cards), press Go, and the Gingerbread
  Robot does them in order: pick up every cookie, then roll onto the
  charger. Rocks stop it and chocolate puddles are sticky (jump them).
  A wrong program just stops; the red card shows where, and the cards
  stay so you can fix them. Stars for using few cards. Ten puzzles
  (`?all`, `?level=4&play`); keys: arrows, J, R, Enter, Backspace.
  On the farm, the Gingerbread Robot disaster asks "Program it?". Yes
  stops the robot stomping and opens Robot Rescue over the farm, which
  waits, at that farm's next puzzle; "Not now" leaves the disaster as
  usual. Solving it pays 15 harvests of your current crop per star, brings
  the robot back to help on the farm for a day, and opens the next
  puzzle; leaving costs nothing.
- **Dino Dash** (`dino-lab.html`): a prototype runner game. The baby
  candy dino runs along a side-on track: tap (or Space) to jump, tap again
  in the air to jump higher, hold Duck (or Down) to duck. Jump the
  gumdrops, gumdrop towers and chocolate puddles, duck the flying
  lollipops, grab the candy (golden eggs up high are worth 5). A bump
  costs a heart and slows the dino; three and it needs a nap (try
  again). Reach the flag to win; stars for the candy. Ten levels plus
  an Endless run for a high score (`?all`, `?level=2&play`). Levels 6–10
  bring rolling gumballs, things in pairs, bouncing marshmallows (jump
  them low, duck them high) and wide chocolate ponds, faster each time,
  and the ground changes too: hills, gaps to jump (fall in and the dino
  bounces out the far side, a heart down) and candy bridges, a high road
  with the candy over a low road with things in the way. Levels 11–15
  step inside paintings, each bending a rule: Melting Time (soft clocks;
  time slows to a glide and rushes, in waves), Mirror Room (a dark room of
  glowing dots; an upside-down dino on the ceiling copies you, and the
  spotty pumpkins hanging up there bump it), Floating Rocks (a day sky over
  a night street; weak gravity and long floaty jumps between floating
  rocks, over bowler hats and green apples), Boogie Grid (black lines and
  red, yellow and blue blocks; the floor's blocks come and go on the beat)
  and The Gallery (all four in a row, through golden frames). Then five
  more, back outside, where the track stops going politely left to right:
  Down the Hole (holes too big to jump drop the dino into glowing candy
  caves; duck the candy drips; a spring mushroom pops it back out), Flip
  Side (no jumping: a tap flips gravity and the dino runs upside down on a
  candy ceiling), Round the Bend (the track turns corners: up the screen,
  upside down along the top, down, and round: one giant loop), Rewind Run
  (a bump sends time back two seconds instead of costing a heart; the same
  thing twice lets you through) and The Long Way Home (caves, bends, and a
  wall where it turns right round and runs home the other way).
  Levels 51-65 are a candy fair (trampolines, conveyor belts, balloons,
  block towers, a candy magnet), weather (wind, umbrellas to glide over
  canyons with, a dark wood lit by fireflies) and mixes of it all.
  Levels 66-80 are a roller coaster: the dino rides a cookie cart, with no
  hearts to lose. Racing down makes it faster, climbing slower, and two
  gauges show kinetic and potential energy trading places. A third shows energy lost as heat, a line
  marks what the next hill needs, and each level ends with a short
  physics fact. Tap to hop.
  Levels 76-80 try things out: the Moon (gentle gravity: long floaty
  hops), Jupiter (strong gravity: short ones), and cannons you aim
  (they swing; tap to fire; too flat or too steep falls short).
  First loops, and a Boost button (candy fills its fizz tank); then gaps
  to hop, with checkpoint flags (miss, and a bubble carries you back; the
  third time, it carries you over); then cannons that fire the cart
  through the air to the next bit of track.
  Levels 21-50 go five to a world. Snowy Peaks: snowmen,
  slippy ice that speeds you up, rolling snowballs, igloos to duck all
  the way through, and ski ramps that fling you over a gap (with a big
  friendly snowball rolling along behind). Under the Sea: no jumping,
  tap to swim up and sink back down, over the coral and kelp, over or
  under the fish and bobbing jellyfish; bubbles to ride; currents that
  push you up or down. Space: floaty moon hops, planets that flip you
  upside down, a track that loops twice round a moon, meteors that land
  ahead of you, and a space walk. Odd rules: Backwards Day, Hide and Seek
  (things vanish as you get near; a shadow stays), Twin Dinos (a twin on
  a shelf upstairs copies you, with its own things to jump), Grow and
  Shrink (tiny, lollipops fly over you; big, a bigger target) and
  Opposite Day (the dino bounces all the time: hold Duck to stay down).
  Even odder: a Shadow Show (shadow puppets on a glowing screen), a
  Pop-Up Book, a Giant Dino (stomp the candy flat, just hop the crops), a
  Pillow Dream (bumps turn things into pillows: no hearts lost) and Tippy
  Land (the world rocks like a boat). And the finale: Race Mama (Mama
  Dino runs alongside), Egg Roll (you're the egg: faster downhill),
  Snow, Sea, Space (all three in a row), Mixed-Up Run (big and tiny,
  bouncy, twins, giant) and Home to the Nest, where Mama waits.
  On the farm, the Dino Egg disaster asks "Race it?". Yes hatches the
  egg and opens Dino Dash over the farm, which waits, at that farm's next
  level; "Not now" leaves the disaster as usual. Reaching the flag pays
  15 harvests of your current crop per star, adds a pet dino (as catching
  it does), and opens the next level; a nap costs nothing.
- **Gum Roll** (`gum-lab.html`): a prototype rolling game. The Bubblegum
  Blob rolls itself up into a sticky gumball, seen from above. Hold a
  finger where you want it to roll (or the arrow keys / WASD). Anything
  smaller than the ball sticks on and it grows; much bigger things
  (cakes, houses, trees, mountains) are scenery it bumps into until it's
  big enough to roll them up too. The world is made up as you roll, so it
  goes on for ever, but it's really a little planet: once the ball is
  huge the ground curves away, the horizon shows with space around it,
  and level 6 ends by rolling up the planet. Then the ball floats off into
  space: star candy, space rocks, friendly aliens, rockets, comets,
  satellites, flying saucers, moons, cookie and ringed planets, candy suns
  and galaxies. Ten levels, each starting the size the last one ended
  (2 cm up to 300 km, about two minutes each), stars for time, plus a Free Roll from tiny all the
  way to a galaxy with no clock (`?all`,
  `?level=3&play`, `?demo` for a robot player). If the ball is ever boxed
  in by things too big to roll up, the gum squishes after a few seconds
  and squeezes out through the gaps. Then five rule-bending levels, back
  on the ground: Hot Day (stop rolling things up and the gum melts),
  Shy Sweets (candy runs away from you, but never far), Upside-Down
  Sticky (only big things stick; little ones roll under), Give It Back
  (start big and covered in candy, and roll over the spots on the empty
  ground to put each thing back, shrinking as you go) and Runaway Gumdrop
  (a giant gumdrop rolls round a big loop: grow big enough, then catch
  it).
  Levels 16-55 (0.89) go further: under the sea (shells up to whales),
  inside the house (crumbs up to the whole house), odd rules (a magnet,
  a slippy floor, nap time, one colour at a time, wind), weather (a
  snowball, a rainbow in order, fog, night, a storm), puzzles (gumdrops
  only, a treasure hunt, big ones only, shadows, bouncy gum), past the
  galaxy and back down, a tiny world as small as a cell (shrink down by
  dropping your candy, cells that split when bumped, a wiggly pond, a
  water bear to catch, then grow back to crumb size), and a finale on
  the beach and the farm (a runaway tractor, then the whole farm).
  Levels 56-70 (0.103) mix the worlds with the odd rules: a foggy sea, a
  night reef, a windy shore, an upside-down sea, a bouncy sea, magnet
  toys, a slippy kitchen, shy toys, a shadow house, a melty sofa, a farm
  treasure hunt, rainbow toys, a snowball at night, a stormy farm, and a
  dark and windy night.
  On the farm, the Bubblegum Blob disaster asks "Roll it up?". Yes rolls
  the blob (and all its gum) off the farm and opens Gum Roll over the
  farm, which waits, at that farm's next level; "Not now" leaves the
  disaster as usual. Reaching the level's size pays 15 harvests of your
  current crop per star, counts as beating the blob, and opens the next
  level; leaving early costs nothing.
- **Choc Drop** (`choc-lab.html`): a prototype physics puzzle. The
  chocolate fountain is leaking onto the crops! Before it pours, click to
  put down wafer planks, drag them, tilt them with the mouse wheel (or Q/E,
  or the yellow knobs on touch), and on some levels draw a wall with the
  candy pen. Then pour (Space): the chocolate is hundreds of little drops
  that run, pile up and slosh. Stars for how much lands in the mould (40%,
  65%, 85%); nothing is lost, so move things and pour again (R). Ten
  levels: planks, a pen bridge, a marshmallow, a fan, a pipe, two leaks,
  milk and white chocolate with their own moulds, a spinning lolly, and
  everything at once. Then five weird ones: bouncy chocolate, chocolate
  that falls up, magic holes, gravity that wobbles down, up and down
  again, and a topsy-turvy finale. Then fifteen with a new toy each: a
  seesaw, a paddle wheel, a door opened by filling a little cup, a cup on
  a train, bouncy jelly, crumbling biscuits, a pink shower, a flipper,
  a fizzy geyser, three hungry moflins, milk and white whisked into
  swirl, a moon with a pull of its own, chocolate that freezes into a
  bridge, a table you lean, and a machine with nearly all of them. The
  flipper and the table are played while it pours. Levels 31 to 40 let
  you place toys of your own (a jelly, a fan, magnets), and add a sleepy
  moflin who rolls over when he's dripped on, balancing scales, a cup
  that lifts a gate, and catapult spoons. Levels 41 to 50 add cold
  chocolate, candles and ice, cups that float on soda, bubbles to pop
  and conveyor belts to turn round. Levels 51 to 60 add dominoes, a
  liquorice bridge, strings to snip and popping candy. "Show me" puts down a way that works (the tests
  check every level's hint gets 3 stars). `?all` unlocks every level,
  `?level=3&play` jumps straight in.
  On the farm, the Chocolate Flood disaster asks "Catch it?". Yes drains
  the flood (and all its chocolate) off the farm and opens Choc Drop over
  the farm, which waits, at that farm's next level; "Not now" leaves the
  disaster as usual. A pour with at least one star pays 15 harvests of
  your current crop per star, counts as beating the flood, and opens the
  next level; leaving costs nothing.
- **Caterpillar Crawl** (`crawl-lab.html`): a prototype snake game. Steer
  the hungry caterpillar round a garden grid with the arrow keys or WASD
  (swipe, tap or the arrow pad on touch). Each leaf makes it a segment
  longer; eat enough and it curls into a cocoon and a butterfly flies out.
  Hedges, rocks and the edge just stop it; crawling into its own tail or a
  ladybug costs one of 3 lives (it pops back to the start, short again,
  leaves still counted). Out of lives, try again. Stars for lives left.
  Ten levels: open lawn, rocks, hedge rows, wrap-around edges, two leaves
  at once, tunnels, ladybugs, a hedge maze, a faster one, and everything.
  Boxed in nose-first, press back to turn round. `?all`, `?level=3&play`,
  `?demo` for a robot player (the tests check it finishes every level).
  Then five strange gardens where the rules bend: Yesterday's Path (a
  see-through caterpillar crawls your own path from a few seconds ago; bump
  it and lose a life), Twisty Garden (crawl off one side and come back on
  the other upside down, belly showing; coloured marks show where each row
  comes out), Leafy Trail (seeds drop behind you and grow into new leaves),
  Two Hearts (a blue mirror twin copies you on the other side of a hedge,
  turning the other way, and eats leaves for you) and Metamorphosis
  (halfway through you wrap up in a cocoon and come out a butterfly that
  flies over hedges and itself, while the wind blows the leaves about).
  On the farm, the Hungry Caterpillars disaster asks "Crawl?". Yes sends
  them off the farm (dropping the crops they carried) and opens
  Caterpillar Crawl over the farm, which waits, at that farm's next level;
  "Not now" leaves the disaster as usual. A win pays 15 harvests of your
  current crop per star, counts as beating the caterpillars, and opens the
  next level; running out of lives or leaving costs nothing.
- **Jawbreaker Bounce** (`bounce-lab.html`): a prototype breakout game.
  Move the mouse (or the arrow keys, or drag on touch) to move the wafer
  paddle; click or Space launches the jawbreaker. Where it hits the paddle
  sets the angle. Candy bricks break in one hit, wrapped sweets two, rock
  candy three; licorice never breaks. Sparkly bricks drop a treat to catch
  (a wide paddle, three jawbreakers, slow motion, an extra try). Missing
  costs one of 3 tries; stars for tries left. Stuck on the last few bricks
  for a while, the paddle helps aim. Ten levels, then five strange ones:
  Gumball Moon (a moon in the middle pulls the jawbreaker round in curves;
  it dozes off, and pulls less, when nothing's been hit for a while), Shy
  Sweets (sweets with eyes hop to an empty spot the first time they're
  hit), Snowball (the jawbreaker grows with every smash, up to a giant),
  Round Room (a round room with the paddle going round its edge; point
  where you want it, and treats float outwards) and Candy Planet (shy
  sweets round a moon in a round room). Levels 16 to 175 are made in
  `js/bouncelab/levels.js`; from 27 on the box has holes in its walls (and,
  from 82, its top): fly out of one and that's a try gone, unless a guard
  paddle, which follows your pointer (or the up and down arrows), stops it. On the farm, the
  Jawbreaker Hail disaster asks "Smash?". Yes sweeps the hail and its
  crumbs off the farm and opens it over the farm at that farm's next level;
  a win pays 15 harvests of your current crop per star.
- **Sugar Blocks** (`blocks-lab.html`): a prototype falling-blocks game.
  The Sugarquake cracked the ground: slide (left/right, hold to keep
  going), turn (up or X; Z turns back), drop faster (down) or straight down
  (Space). A whole row mends and melts away; mend the level's rows to win.
  Some levels start with cracked rubble, later ones have aftershocks that
  push up a row of rubble. Piled up to the top, the ground shakes it all
  off and it costs one of 3 tries (rows mended still count). A see-through
  ghost shows where the blocks land; the next three wait at the side.
  Touch buttons on phones and tablets. Ten levels. On the farm, the
  Sugarquake asks "Mend it?". Yes closes the cracks and opens it over the
  farm at that farm's next level; a win pays 15 harvests per star.
- **Snail Crossing** (`cross-lab.html`): a prototype road-crossing game.
  The Giant Hungry Snail would rather eat veggies than our candy: hop him
  (arrow keys or WASD, swipe or tap on touch) over the candy-cart roads and
  ride the floating cookies and gummy turtles (they dip under!) across the
  syrup river to each vegetable in the garden at the top. A cart, the syrup
  or riding off the edge costs one of 3 tries and sends him back to the
  start (veggies eaten stay eaten). Stand still next to dropped candy for a
  few seconds and he nibbles it up. Fifteen levels: 11 to 15 bend the
  rules (wobbly carts, cookies that swing back and forth, jelly
  trampolines that bounce him up two rows, dancing veggies that slide along
  the garden, and all of them at once). On the farm, the Giant
  Hungry Snail asks "Help him?". Yes sends the snail off the farm and opens
  it over the farm at that farm's next level; a win pays 15 harvests per
  star.
- **Fizz Pop** (`soda-lab.html`): a prototype bubble shooter. The Soda
  Volcano flung fizzy bubbles everywhere: aim the little candy volcano with
  the mouse (or arrow keys) and click to shoot, bouncing off the walls.
  Three or more of a flavour pop, and bubbles left hanging drop. X or a
  right click swaps in the next bubble; a big pop earns a fizz bomb. Rocks
  only drop. Later levels have fewer aiming dots and the fizz rises after
  missed shots; bubbles past the pink line cost one of 3 tries (the bottom
  rows fizz away). Ten levels, then five weird ones: rainbow bubbles,
  swirly bubbles that change flavour, wind that curves shots, magic walls
  to shoot through, and a party with all of it. On the farm, the Soda Volcano asks "Pop
  them?". Yes cleans up its sticky splashes and opens it over the farm at
  that farm's next level; a win pays 15 harvests per star.
- **Mouse Maze** (`maze-lab.html`): a prototype maze chase. Steer a little
  candy mouse round a cupboard maze with the arrow keys (or WASD, or swipe)
  to eat every crumb. Sleepy kittens wander out of their basket wanting a
  cuddle: one catching the mouse costs one of 3 tries (crumbs eaten stay
  eaten). A cheese makes the kittens dizzy for a while, so the mouse can
  boop them back to the basket. Later levels add mouse holes (in one, out
  the other; kittens don't fit), one-way arrow doors and more kittens.
  Fifteen levels: 11 to 15 bend the rules (jelly doors that take turns
  opening, runaway cheese to chase into a corner, messy kittens that spill
  new crumbs, slippery butter you can't turn on, and all of them at once). On the farm, the Candy Mice ask "Find crumbs?". Yes sends the
  mice off (dropping what they grabbed) and opens it over the farm at that
  farm's next level; a win pays 15 harvests per star.
  Levels 16 to 30 are Kitten Chase: now you're the kittens. You steer
  one kitten (tap another kitten, or press Tab, to swap) and the others
  help by themselves, while a clever mouse eats crumbs and runs. Cuddle
  it 3 times to win; if it eats every crumb they come back, so there's
  no losing. Stars for how many crumbs you saved.
- **Cocoa Pipes** (`pipe-lab.html`): a prototype pipe-connecting game. The
  Sprinkle Blizzard froze the crops: lay candy pipes so warm cocoa runs
  from the kettle to every frozen crop. The cocoa pours when a countdown
  runs out (or press Pour now!). Levels 1 and 2 start full of pipes to
  click and turn; from level 3 the NEXT pipes wait in a line and you click
  where each goes (clicking a dry pipe swaps it). Later levels add T pipes,
  candy rocks, crossing pipes, bolted pipes, two kettles and faster cocoa.
  No losing: cocoa at an open end waits, then spills (a star fewer); fix it
  and it runs on, or it drains back to pour again. Levels 11 to 15 get
  strange: red and blue cocoa that mix to purple in a pot, slippery ice
  (flick pipes in from the edge and they slide), pipe rain (steer and turn
  falling pipes), a field that turns round now and then, and a spinning
  rainbow snow globe. On the farm, the Sprinkle Blizzard asks "Warm them
  up?". Yes stops the blizzard and melts its snow, and opens it over the
  farm at that farm's next level; a win pays 15 harvests per star.
- **Achoo Flight** (`dragon-lab.html`): a prototype side-scrolling flyer.
  Fly the Sneezy Sugar Dragon home through the candy sky: hold (mouse,
  Space or a finger) to flap up, let go to glide down. Bumping a cloud is
  just an oof (the stars count bumps); nothing ends the flight. Pepper
  flowers give sneezes that smash rock-candy rocks (right click or X).
  Levels add a canyon, wind, gumdrop gates, a dark night, soda bubbles and
  zappy thunderclouds. Five rule-bending levels: Flap Time (time only moves
  while you hold), Tiny Planet (round and round a little world, blooming
  every flower), You Are the Wind (the dragon flies itself; click to puff
  it along), Two Skies (one dragon in two skies at once) and The Big
  Sneeze (fly into a giant dragon's nose and get sneezed all the way
  back). On the farm, the Sneezy Sugar Dragon asks "Fly it home?". Yes
  sends it off with the crops it sneezed away given back, and opens it over
  the farm at that farm's next level; a win pays 15 harvests per star.
- **Gumball Tower** (`tower-lab.html`): a prototype ladder-climbing game.
  The Giant Gumball's machine sits at the top of a candy tower, rolling
  gumballs down the sloping planks. Walk with the arrows, climb ladders
  with up and down, Space to jump the gumballs, and turn the crank at the
  top to switch the machine off. A bonk sends you back to where you got
  to (the stars count bonks); nothing ends the climb. Lollipop mallets
  smash gumballs for a while (no climbing while you hold one). Levels add
  broken ladders, taffy belts, lifts, bouncy gumballs, syrup and big and
  little gumballs. Five rule-bending levels: Ladder Maker (no ladders: click
  to build them, and the gumballs use them too), Upside Down (a star flips
  you under the planks; fall upwards off their ends), You Are the Gumball
  (roll down to the jar three times without bonking the climbers), Melting
  Tower (the floors melt into cotton candy cloud below you) and Inside the
  Machine (hop up ledges of gumballs inside the glass globe). On the farm,
  the Giant Gumball asks "Climb the tower?". Yes sends it rolling off with
  the crops it squashed given back, and opens it over the farm at that
  farm's next level; a win pays 15 harvests per star.
  Levels 16 to 30 are Gumball Roller: now you roll the gumballs. Tap
  Roll (or Space) to send one out of the machine, pick big, little or
  bouncy ones, and tap ladders to make chutes the gumballs roll down. A
  robot climber heads for the crank; a bonk sends it down a floor. If it
  reaches the crank it just starts again (a bit tired), so there's no losing.
- **Piñata Bop** (`whack-lab.html`): a prototype whack-a-mole game. The
  Runaway Piñata has gone underground, and little piñatas pop up out of
  the holes in the candy garden: click one while it's up to bop it and out
  comes candy. They come in a set parade and the level ends when it's
  over; the stars count misses (ones that ducked away, and helpers bopped
  by mistake). Levels add more holes, quick ones, helpers not to bop, two
  at once, stripy ones that take three bops, peekaboo ones, golden ones
  worth five and a dirt trail that shows where the next one is coming.
  Five rule-bending levels: You're the Piñata (pop up by the candy and
  duck the giant mallet), Shh! (piñatas asleep in every hole: bop the
  noisy drums, not the sleepers), Conveyor Belt (the holes slide along),
  Giant Mallet (it grows with every bop) and The Whole Piñata (one giant
  piñata under the whole garden: bop its nose, not its paws or tail). On
  the farm, the Runaway Piñata asks "Bop them?". Yes sends it off with the
  crops it bumped given back, and opens it over the farm at that farm's
  next level; a win pays 15 harvests per star.
  Levels 16 to 30 are Peekaboo Team: now you're the piñatas. Tap a hole
  to pop that piñata up for candy (tap again to hide) while a farmer with
  a foam lollipop mallet walks about. It only sees piñatas in front of it,
  and a bonk just makes one dizzy for a moment. Later levels add a drum
  that calls the farmers over, golden holes, naps and more farmers.
- **Storm Song** (`song-lab.html`): a prototype copy-the-tune game. The
  Lollipop Lightning Storm's clouds each sing their own note in their own
  colour. The storm sings a tune, lighting its clouds one by one; click
  them in the same order (or press 1-8) and the tune grows a note, until
  the song is long enough and the clouds turn into happy rain clouds under
  a rainbow. A wrong note just has the storm sing it again; the stars
  count wrong notes. Levels add clouds, speed, drifting clouds, a quiet
  storm that only lights up, and a long song. Five rule-bending levels:
  Backwards (last note first), Duet (you start; take turns adding a note
  each), Mirror Sky (click the cloud across the mirror), Sky Drawing (the
  tune draws a star in lightning round a ring of clouds; drag to draw it
  back) and Two at Once (two clouds sing together; click both). On the
  farm, the storm asks "Sing with it?". Yes sends it floating off (no more
  zaps) and opens it over the farm at that farm's next level; a win pays
  15 harvests per star.
- **Lolly Match** (`match-lab.html`): a prototype match-three game, the
  storm's other choice. Drag a lolly onto a neighbour (or click one, then
  the other; arrow keys and Space work too) to make a row of three the
  same, and they pop. Four in a row makes a lightning lolly that zaps its
  row or column; five makes a rainbow swirl that pops every lolly of the
  colour you swap it with. Each lolly colour has its own shape. Goals:
  pop so many of a colour, wake the sleepy storm clouds on some squares
  (big ones need two pops), and bring golden sun drops down to the bottom
  (pop under or beside them). No losing: no move limit, a swap that
  doesn't match just swaps back, and a board with no matches shuffles
  itself; fewer moves, more stars. Twenty levels, `?all`, `?level=3&play`
  (from 0), `?demo`. The last ten bend the rules: lollies that float up,
  wind that blows them sideways, ring, heart, diamond and twin boards,
  gravity that turns after every move, special lollies raining down, and
  only three colours. On the farm, the storm's card has a "Match lollies!"
  button next to "Sing with it!"; either sends the storm off. A finish
  pays 15 harvests per star and opens the next level; each game keeps its
  own level.
- **Lullaby Hop** (`lull-lab.html`): a prototype timing game. The Giant
  Jelly Bunny won't stop bouncing on its jelly trampoline. Click (or press
  Space) just as it lands, when the ring closes in, to pat it: each pat
  makes the next bounce lower and its eyes sleepier, until it curls up
  asleep. A missed landing just makes it giggle and bounce a bit higher;
  the stars count misses. Levels add speed, wobbly bounces, two and three
  bunnies in their own rhythms, stars to catch at the top, an alarm clock
  to click before it rings, and baby bunnies hopping on. Five rule-bending
  levels: Backwards Bounce (pat at the top), Pillow Fort (drop pillows
  while it's up high, never as it lands), You're the Bunny (pats send you
  higher, up to the moon), Dream Hop (the dream's gravity drifts, so the
  bounces stretch and squash) and The Giant Bunny (it hops across the farm;
  click its shadow as it lands). Fifteen more: hopping from trampoline to
  trampoline, twins, hiccups, a bunny that fades away, the moon, counting
  sheep, a choir, a bunny on the ceiling, lots of clocks, one that speeds
  up, and mixes of them all. On the farm, the Giant Jelly Bunny asks
  "Pat it to sleep?". Yes sends it off to bed with the crops it took given
  back, and opens it over the farm at that farm's next level; a win pays
  15 harvests per star.
- **Toasty Space** (`toast-lab.html`): a prototype space game. Fly a little
  rocket after the mouse (or steer with the arrow keys) and click or hold
  Space to puff warm air. A toasted marshmallow meteor splits in two, then
  in two again, and the tiny ones pop into s'mores. Everything floats off
  one edge and back in at the other. A bump only makes the rocket sticky
  for a moment; the stars count bumps. Levels add speed, waves, tiny
  swarms, big ones that take two puffs, comets that whizz across (a lane
  shows where first) and a space breeze. Five rule-bending levels: Cocoa
  Mug (a giant mug pulls everything in, so dunk the meteors), Sticky Space
  (two of a size that touch clump into a bigger one), Twin Rockets (a
  mirror rocket copies you, the other way round), Puff Power (no engines:
  each puff whooshes you backwards) and You're the Meteor (you're a
  marshmallow: grab the s'more bits and dodge the campfire flames). On the
  farm, the Marshmallow Meteors ask "Fly up and toast them?". Yes stops
  them falling and opens it over the farm at that farm's next level; a win
  pays 15 harvests per star.
- **Snack Toss** (`snack-lab.html`): a prototype throwing game. Press
  anywhere, pull back and let go to lob a snack into the Gummy Monster's
  open mouth (dots show where it'll go). Its tummy is see-through, so the
  snacks pile up inside as it gets rounder, until it's full and falls
  asleep. Pick from three snacks on a picnic cloth: a chilli gives it
  hiccups, fizzy candy makes it burp, and a lemon or pickle gets spat
  back out. A thought bubble shows a craving, which fills it twice as
  fast. The stars count misses. Levels add a hopping monster, a far-off
  one with a little mouth, a jelly wall to lob over, a picky eater, wind,
  two monsters and a walking one. Five rule-bending levels: Upside Down
  (things fall up), Snack Rain (no throwing: move the monster to catch
  what falls), Bubble Burps (its burps are bubbles that carry snacks off
  until you pop them), You're the Snack (fling yourself in; click in the
  air to wiggle) and Bounce House (everything bounces). On the farm, the
  Gummy Monster asks "Throw it snacks till it's full?". Yes sends it off
  for a nap and opens it over the farm at that farm's next level; a win
  pays 15 harvests per star.
- **Gust Glider** (`glide-lab.html`): a prototype flying game. The Cotton
  Candy Tornado is tossing the crops about the sky. Hold the mouse button
  (or Space) to lift the glider's nose and let go to glide down; keep
  holding to loop the loop and turn round. The tornado's swirl lifts you,
  the sky wraps round at the sides, and the grass just bounces you back
  up. Fly into the crops before they float down; the stars count drops
  and drippy-cloud soakings. Levels add loops, more crops at once, a
  wandering tornado, gust clouds, drippy clouds, a stronger spin, two
  tornadoes and a big storm. Five rule-bending levels: Topsy-Turvy (the
  sky flips over), Kite Day (you're a kite: move along the grass and hold
  to reel in), Twister Tag (it chases you), Balloon Crops (the crops float
  up) and You're the Twister (suck up spilled crops and plant them back).
  On the farm, the tornado asks "Fly up and catch them?". Yes sends it
  off with the crops it took given back, and opens it over the farm at
  that farm's next level; a win pays 15 harvests per star.
- **Cloud Hop** (`cloud-lab.html`): a prototype bouncing game. A little
  gummy bear bounces up from cloud to cloud by itself; move the mouse (or
  the arrow keys) to steer it, and the sky wraps round at the sides. Land
  on the big cloud at the top to pat the Sky Whale's nose, grabbing crops
  on balloons on the way. Miss a cloud and you just land on a lower one
  (or the haystack); the stars count long falls. Levels add higher skies,
  wobbly clouds, pink puffs that pop (and grow back), springs, wind,
  little clouds and rain clouds you fall through. Five rule-bending
  levels: Down We Go (everything upside down), Peekaboo Clouds (they only
  show up when you're near), Sideways Sky (gravity pulls sideways), Whale
  Spout (land as a baby whale spouts to shoot way up) and You're the
  Cloud (move a cloud under the bear). Fifteen more: bubbles to float up
  in, the moon, lift clouds, birds to bounce on, clouds that take turns,
  rainbows to ride, shrinking clouds, a rocking sky, playing tag with the
  whale, a sky that goes round a tiny planet, then all of it mixed up. On
  the farm, the Sky Whale asks
  "Hop up the clouds and pat its nose?". Yes sends it off with the crops
  it slurped given back, and opens it over the farm at that farm's next
  level; a win pays 15 harvests per star.
- **Popcorn Pinball** (`pinball-lab.html`): a prototype pinball game. Hold
  Space (or press and hold) to pull the plunger, let go to launch the
  popcorn ball; Z / ← and / / → work the flippers (or tap the left or right
  side). Red corn-pot bumpers pop popcorn into the bucket; fill it to win.
  If the ball rolls out past the flippers it comes back to the plunger
  with the popcorn kept (a roll-out just after a launch is free); stars
  count roll-outs. Levels add top lanes, drop targets, a spinner, five
  pots, sliding pots, little flippers, two balls and wind. Five
  rule-bending levels: Moon Bounce (low gravity), Upside Down (the table
  is turned over, so the ball falls up), Growing Ball (every pop makes it
  bigger), Tiny Triplets (three tiny balls) and Popcorn Party. On the farm,
  the Popcorn Storm asks "Play pinball with it?". Yes stops the storm and
  wipes up its butter, and opens it over the farm at that farm's next
  level; a win pays 15 harvests per star.
- **Balloon Pop** (`balloon-lab.html`): a prototype balloon-popping game,
  like Pang. Tap where you want the farmer to go and they walk there and
  shoot a licorice lace straight up (or ← / → to walk, Space to shoot). A
  popped balloon splits into two smaller ones; the smallest let go of
  their candy, which falls for the farmer to catch. A balloon that bumps
  the farmer just makes them dizzy for a moment (stars count bumps: 3 for
  none, 2 for up to three). Levels add bigger balloons, wafer shelves that
  stop the lace, and two laces at once; then strange skies: Moon Balloons
  (low gravity), Windy Day, Sticky Lace (laces hang from the sky), Floaty
  Bubbles (they drift in straight lines), Tiny Swarm, Rainbow Balloon (pop
  it to freeze the rest) and Balloon Parade. On a phone held upright the
  field is narrower. On the farm, the Runaway Balloons ask "Pop them!".
  Yes sends the balloons off, and opens it over the farm at that farm's
  next level; a win pays 15 harvests per star.
- **Star Lander** (`lander-lab.html`): a prototype lander game, like Lunar
  Lander. The shooting stars fell onto the candy moon; fly a gumdrop
  rocket out to fetch them. Hold Puff! (or Space / ↑) to fly up, ◀ ▶ (or
  ← →) to puff sideways; touching the field puffs up too. Land gently on
  a star's pad to scoop it up (the rocket's feet glow green when it's slow
  enough), fly through floating stars, then land home by the flag. Coming
  down too fast, or touching a rock or the cave roof, is just a bonk: it
  bounces off (stars count bonks: 3 for none, 2 for up to three). Levels
  add hills, little pads, floating stars, drifting rocks, wind and a cave;
  then strange skies: Floaty Moon (low gravity), Heavy Planet, Sliding
  Pads, Jelly Moon (bouncy ground, no bonks), Upside-Down Sky (drawn
  turned over), Dark Side (only near the rocket is lit) and Star Party. On
  the farm, the Shooting Star Shower asks "Fetch them!". Yes stops the
  shower and sweeps up its stardust, and opens it over the farm at that
  farm's next level; a win pays 15 harvests per star.
- **Jelly Jar** (`jar-lab.html`): a prototype falling-capsule puzzle, like
  Dr. Mario. Grape jelly blobs (with happy faces) sit at the bottom of a
  candy jar; jelly beans drop in, each with two flavours. Slide them with
  ◀ ▶ (← →), turn with ⟳ (↑), hold ▼ (↓) to drop faster, Space to drop;
  or tap a column to slide the bean there and tap the bean to turn it.
  Line up 4 of a flavour, across or down, beans and blobs together, and
  they clear; loose halves fall, and a clear that makes another is a combo.
  Clear every blob to win. No losing: if the beans pile up to the top the
  jar gets a shake and the loose beans pour out (the blobs stay); stars
  count spills. A kind helping hand gives bean halves the flavour of a blob
  still in the jar quite often. Levels add flavours, bigger and taller
  jars and faster beans; then strange jars: Rainbow Beans (match any
  flavour), Tough Blobs (two clears each), Sprinkle Bombs (clear the cells
  round them), Wiggle Jar (blobs hop about), Skinny Jar, Upside-Down Jar
  (drawn turned over) and the Jelly Party. On the farm, the Grape Jelly
  Ooze asks "Clear the jar!". Yes scoops up the ooze, and opens it over
  the farm at that farm's next level; a win pays 15 harvests per star.
- **Donut Defense** (`donut-lab.html`): a prototype missile-defence game,
  like Missile Command. Giant donuts with happy faces drift down toward six
  crop patches. Tap (or click) the sky and the nearest candy-cane sprinkle
  tower fires a sprinkle rocket there; it puffs into a cloud of sprinkles
  that pops any donut it touches, and a popped donut puffs too, so one tap
  can pop a few (a combo). With keys, the arrows move an aiming ring and
  Space fires. A donut that lands goes thud and squashes a patch, which
  grows back; there's no losing, and stars count the thuds. Levels add
  donuts, three towers and speed; then strange ones: Donut Holes (small
  and quick), Splitting Donuts, Wobbly Donuts, a Rolling Pin that drops
  them, a Windy Day, Giant Donuts (three puffs each), Sneaky Donuts (they
  fade), a Night Bakery, a Donut Storm and the Donut Party. On the farm,
  the Donut Drop asks "Pop the donuts!"; yes stops the drop, and a win pays
  15 harvests per star.
- **Cupcake Rally** (`rally-lab.html`): a prototype bat-and-ball game, like
  Pong. A cupcake bounces down a long picnic table between your mint tray
  and a friendly gummy bear's wafer tray. Slide a finger (or move the
  mouse, or ← →) to move the tray; the ends of the tray send it off to the
  side, and it speeds up with each hit. Past the bear is a point; past you
  is a miss, and it just comes back. Reach the level's points to win;
  stars count the misses. Levels speed up the cupcake and the bear; then
  strange tables: Gumdrop Bumpers, Two and Three Cupcakes, a Sprinkle Wall
  to pop through, a Curly Cupcake (it curls the way your tray slid), a
  Windy Picnic, a Sliding Gate, a Sneaky Cupcake (it fades in the middle),
  Wandering Bumpers, a Jelly Middle, a Speedy Rally and the Cupcake Party.
  On the farm, the Cupcake Rain asks "Let's rally!"; yes stops the rain,
  and a win pays 15 harvests per star.
- **Monster Lemonade** (`lemon-lab.html`): a prototype colour-mixing game
  at a lemonade stand. Friendly blobby monsters line up at the counter,
  each the colour of the drink it wants. Tap the jars to scoop lemon
  (yellow), strawberry (red), blueberry (blue) or cream (paler) into the
  cup, which mixes like paint (lemon + blueberry is green), plus sugar and
  ice to count; then Serve! (or Tip out). The mix is what counts, not the
  size. A wrong drink gets spat out in a silly spray with a hint ("More
  blueberry!", "Too sweet!"), and you try again; stars count the drinks
  spat out. Early levels show the recipe in the order bubble; later ones
  just the colour. Then: sugar, two and three in line (tap who to serve),
  two-of-one mixes, cream, ice, a chameleon whose colour keeps changing,
  a night stand, an upside-down stand, a giant monster and a Monster Party.
  On the farm, the Lemonade Leak asks "Open a stand!"; yes mops up the
  leak, and a win pays 15 harvests per star.
- **Syrup Shove** (`shove-lab.html`): a prototype crate-pushing puzzle.
  A pancake chef walks a kitchen floor (arrow keys, a swipe, or a tap
  beside the chef). Syrup puddles are too sticky to walk through; push a
  candy crate into one and it sinks in and plugs it, and the spot is floor
  again. Plug every puddle. Undo and Start over always work, and stars count
  steps against the fewest possible. Later levels add butter (crates slide
  across it), one-way toffee arrows, spare crates, and strong arms (push a
  whole row of crates). On the farm, the Syrup Spill asks "Plug it!".
- **Cream Surf** (`surf-lab.html`): a prototype wave-surfing game. A gummy
  bear rides a wafer board over a rolling whipped-cream wave: hold to press
  down and speed down the hills, let go to fly off the tops and grab the
  cherries. You never stop or fall, so every ride reaches the cone at the
  end; stars count cherries (hung along a good ride, so all can be
  reached). Later levels: choppy cream, big swells, bubbles that boing you
  up, wind both ways, low gravity, jelly cream that bounces, sunset and
  night. On the farm, the Whipped Cream Wave asks "Surf it!".
- **Lighthouse Steer** (`fog-lab.html`): a prototype foggy boat-steering
  game. Hold or drag on the sea (or arrow keys) to sail a little boat to the
  dock through pink cotton candy fog. The lantern clears the fog around the
  boat, the dock's light blinks through it (an arrow at the edge points to
  it), and lighthouses light up as you pass and clear the fog around them
  for good. Rock candy rocks just bonk the boat back; stars count bonks.
  Each level's sea is the same every try. Later levels: thick fog, a small
  lantern, currents, whirlpools, drifting marshmallow icebergs, night, fog
  that rolls back in, and a floating dock. On the farm, the Cotton Candy
  Fog asks "Set sail!".
- **Hive Herd** (`hive-lab.html`): a prototype bee-herding game. Move a
  big flower (drag, the mouse, or arrow keys) and the gummy bees near it
  follow; lead them into their hive. Bees go round hedges by following the
  flower's trail, and head in by themselves once near their own hive.
  Stars count time against a par. Later levels: wild flowers that tempt
  bees away, wind, coloured bees for coloured hives, sleepy bees (get close
  to wake them), shy bees, sticky honey, night and a hedge maze. On a tall
  phone the meadow lies on its side. Levels 16-30: swinging gates, paint
  puddles that change a bee's colour, puffing dandelions, hives on snails,
  rabbit holes, a Queen the bees follow, bee-stealing butterflies, breezy
  lanes and dozy bees, then mixes. On the farm, the Gummy Bees ask "Herd
  them!".

- **Fair Race** (`race-lab.html`): a prototype kart racing game. Candy karts
  driven by a bear, a bunny, a frog, a pig and a cat race round a fairground
  track seen from above. Your kart goes by itself and follows the road when
  you let go; hold or drag where you want to go (or the arrow keys) to grab
  prize boxes and zoom over sprinkle pads. A prize is a sprinkle boost, a
  gumball that bumps the kart ahead (it spins and giggles), or a syrup
  puddle to drop behind; press Use it! (or Space). Nobody can get lost (the
  grass nudges you back) and every racer finishes; stars come from your
  place. Later levels add syrup, gumdrop bumpers, jelly ramps, an ice cream
  road, a wafer-bridge shortcut, a figure-of-eight, a night race and a
  three-lap Grand Prix. Levels 16-30: floaty jumps on the moon, rolling
  gumballs, conveyor belts, giant cupcakes that make you huge, a candy
  cannon, wind, teacups, a train crossing, two new prizes (a bubble shield
  and a rocket that steers itself), and a race against the Ant King, who is
  fast but stops for coffee. On the farm it isn't a disaster: once you reach the
  second island, the Farm Fair comes every so often and asks "Race!".

  These five share one page shell (`js/minilab/shell.js`: levels, stars,
  sound, pause, and the hand-back to the farm); each brings its rules,
  drawing and controls. A win pays 15 harvests per star.
- **The Big Table** (`strike-lab.html`): helper strikes, as a haggle,
  Monkey Island style. Pick what to say from a short list of lines (never
  more than 4; some open a smaller list, and you can tap a helper to talk to
  them). The spokes-helper opens with a big demand plus one silly thing (a
  solid gold tractor, a pet dragon, a chocolate river, a trampoline on the
  roof...). Then it's offers and counter-offers: every "no" comes with
  their own offer, a bit lower. Give a little and they give more; don't
  budge and they barely move (and get cross); give a lot at once and they
  slow right down; go backwards and they won't move at all. "That's our
  LAST offer!" is sometimes true (they all nod) and sometimes a bluff
  (someone looks away). The silly demand can be traded away (which wastes
  a round) or laughed off with the right comeback; comebacks that worked
  get a star next time.
  Deals mix things that cost the farm differently (a raise every payday, a
  bonus or a Snack Shack once, breaks in lost work, fancy hats, a Foreman),
  and the farm can ask for things back (no strikes for 10 paydays, Festival
  Saturdays, singing at work). A ledger shows every line in gold per
  payday, and their faces show who'd vote yes (most must). Each helper
  secretly cares about different things and has a hidden bottom line: ask
  them (it all goes in the notebook, with the haggle round by round), build
  trust with kind words and jokes (friends settle for less), and watch the
  patience candle: every line burns it, and if it burns out they all go
  home. The end card shows the best deal they'd have taken and the gold
  per payday left on the table, which sets the stars.
  Every game is different: a crew of 3 to 5 from a big cast (any of them
  can be the spokes-helper), each with their own tastes, maybe a quirk
  (hates hats, loves bad jokes, a chatterbox, holds a grudge...), a week
  that changes things (a heatwave, a rainy week, a tight budget, a rival
  farm hiring, the Harvest Festival...), three of nine jokes, and a
  surprise partway through. On its own the page has five levels, from Easy
  Crew to The Toughest Crew in Candy Land: 3 stars opens the next one.
  On the farm, strikes are part of every farm (from 0.93.0, older farms
  too). With 4
  or more helpers, a crew of 4 stops work after about 5 minutes, then
  about every 8: they put down their tools and hold up signs. A card
  invites you to play at the Big Table over the farm (which waits). "Not
  now" sends everyone back to work at normal speed with a fair raise of
  4. A bigger farm brings a tougher crew. The deal sets each helper's pace and wage (paid every minute,
  shown under Gold, growing with the farm), and gives top hats and a
  Foreman's star. What the farm asked for counts too: a no-strike promise
  puts the next strike off by 10 minutes, and Festival Saturdays and
  singing make the crew work a bit harder (singers get music notes). A
  Snack Shack, or any silly thing you agreed to, goes up on the farm on a
  tile of its own, like a gummy statue (tap it and it wobbles); a farm only
  ever gets one of each, so the next crew demands something else. Helpers
  who quit leave the farm.
- **Bedtime**: helpers sleep from 8 pm to 6 am by the player's own clock.
  They nap where they stand, tucked in with a nightcap: no farm work, no
  chasing raiders, no wages and no strikes. The farmer's own taps still
  work, and the helpers get back to work in the morning.
- **Candy Factory** (`js/game/factory.js`, panel in `factoryui.js`): a
  conveyor-belt puzzle factory at the bottom right of the farm screen, for
  one farmer (matched by name hash in `strikefarm.js`, like the strikes).
  Candy drops down a chute onto an 8×5 floor with rock-candy boulders in
  the way; drag to lay belts (free; tap to turn) to the shop, which sells
  whatever arrives. Machines cost 25 harvests of your best crop (the Eraser
  gives the gold back): **Glazer** (1 candy → glazed, ×1.5, 3 s each),
  **Wrapper** (3 candies → a gift box, ×5/3; a box of glazed candy is
  "fancy") and **Splitter** (left, right, left, right). Six **orders** are
  the puzzles: each brings its own candy down the chute, pays a reward and
  unlocks the next tool; the last two are against the clock and need a
  Splitter and two Glazers (one is too slow: the bottleneck). Every order
  has a Hint, "?" opens How it works (shown the first time), and on the
  first order the Hint also shows dotted arrows along the belt route (the
  floor starts empty apart from the rocks). After those six, the factory
  moves up to bigger floors with new boulder layouts and the chute and shop
  on different rows: **The big hall** (9×6, three orders, the timed ones
  need two Glazers) and **The crystal cave** (10×7, three orders, the
  timed ones need three Glazers and two Splitters). "Go up!" packs up the
  old floor (machines are paid back); bigger floors get smaller squares so
  the panel stays the same width. Every 4th harvest also rides the belts
  while one is connected to the chute; a jammed chute sends harvests
  straight to gold, so nothing is lost.
- **Disasters** (in the farm's menu, for every farmer): silly candy
  disasters to set off on purpose, one at a time, on the island with the
  most crops. A **Gumdrop UFO** beams up crops (tap it 10 times and it
  gives them all back, ripe and golden). A **Sugarquake** cracks 5 tiles
  (tap each crack 3 times to mend it, or let the helpers rush over; one
  hides a treasure chest). A **Gummy Monster** stomps along a row
  squishing crops (feed it 12 gummies by tapping and it curls up into a
  gummy statue that stays, up to 3). Then ten more: a **Cotton Candy
  Tornado** (tap it 10 times and the crops it sucked up rain back as
  candy), a **Chocolate Flood** (slurp it all up and the soaked crops come
  back golden), **Marshmallow Meteors** (toast them before they land), a
  **Giant Hungry Snail** (tap tiles to put down lettuce; 4 fill it up), a
  **Soda Volcano** (pop its bubbles in the air), a **Bubblegum Blob** (pop
  every bit before it spreads), a **Gingerbread Robot** (tap it when a
  button glows, 4 times, and it helps on the farm for a day), a **Sprinkle
  Blizzard** (shovel the snow for snow candy), **Lollipop Lightning** (tap
  the clouds into rain clouds that ripen crops; a zap sometimes turns a
  crop golden) and a **Dino Egg** (catch the baby dino 3 times and it
  follows the farmer around as a pet, as many as you catch; a big herd parades in a widening block, and near an island's edge they gather on the land around the farmer instead of floating). Helpers help clean up
  floods, snow, gum and goo. And twenty more, in four kinds: **giants**
  that wander about taking crops until you tap them enough (a Sky Whale,
  a Runaway Piñata, a Giant Jelly Bunny, a Sneezy Sugar Dragon and a Giant
  Gumball; they give it all back as candy); things **falling from the sky**
  to catch before they land (Cupcake Rain, Jawbreaker Hail, a Popcorn
  Storm, a Donut Drop and Shooting Stars; ones that land leave a mess);
  **spills** to clean up tile by tile (Syrup, Whipped Cream, Grape Jelly,
  Lemonade and Cotton Candy Fog); and **swarms** of little critters that
  run off with a crop each until you shoo them (Gummy Bees, Sugar Ants,
  Hungry Caterpillars, Runaway Balloons and Candy Mice; a shooed one drops
  its crop back, ripe and golden). And **from the sea**, the Candy
  Pirates: a jolly ship sails up and down off an island firing gumball
  cannonballs at it. Catch them in the air (one that lands squashes a
  crop and leaves gumballs to tidy), or tap the ship 8 times and they
  sail away for good. Each lasts under a minute and only
  costs some crops: never land, helpers or gold. Beating one pays a bonus
  and counts on the menu. "Surprise disasters" (off by default) brings one
  every 6–12 minutes.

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
They lock in the game rules (v2 and the v1 port), saving and loading,
the camera maths and the farm-growth rules, and check that every drawing
runs cleanly against a fake canvas. Tests also run automatically on every push and pull
request.

## Project layout

```
index.html           landing page
games.html           mini game picker (linked from the landing page; list in js/gamelist.js). Each game has a
                     "Pick a level" list: every level open, with its best stars, so nobody has to start over
robots.txt, sitemap.xml  for search engines (sprinkle.farm)
play.html            the game
v1.html              the original v1, rebuilt
art-lab.html         art lab
fox-lab.html         Fox Round-Up prototype
strike-lab.html      The Big Table (helper strike haggling; the farm opens it too)
lights-on.html       Lights On! (the burglars' 3D bonus game; the farm opens it too)
cannon-lab.html      Candy Cannons (artillery against the pirates; the farm opens it too)
invaders-lab.html    Gumdrop Invaders (space invaders against the UFO fleet; the farm opens it too)
ants-lab.html        Sugar Ants (tower defense against the ants; the farm opens it too)
robot-lab.html       Robot Rescue (card programming against the robot; the farm opens it too)
dino-lab.html        Dino Dash (a runner with the baby dino; the farm opens it too)
gum-lab.html         Gum Roll (roll up candy, then the planet; the farm opens it too)
choc-lab.html        Choc Drop (planks and pen lines steer a chocolate pour; the farm opens it too)
crawl-lab.html       Caterpillar Crawl (a snake game; the farm opens it too)
bounce-lab.html      Jawbreaker Bounce (breakout; the farm opens it too)
blocks-lab.html      Sugar Blocks (falling blocks; the farm opens it too)
cross-lab.html       Snail Crossing (a road-crossing game; the farm opens it too)
soda-lab.html        Fizz Pop (a bubble shooter; the farm opens it too)
maze-lab.html        Mouse Maze (a maze chase; the farm opens it too)
pipe-lab.html        Cocoa Pipes (pipe connecting; the farm opens it too)
dragon-lab.html      Achoo Flight (a side-scrolling flyer; the farm opens it too)
tower-lab.html       Gumball Tower (a ladder climber; the farm opens it too)
whack-lab.html       Piñata Bop (whack-a-mole; the farm opens it too)
song-lab.html        Storm Song (copy the tune; the farm opens it too)
match-lab.html       Lolly Match (match three lollies; the farm opens it too)
lull-lab.html        Lullaby Hop (a timing game; the farm opens it too)
toast-lab.html       Toasty Space (a space game; the farm opens it too)
snack-lab.html       Snack Toss (a throwing game; the farm opens it too)
glide-lab.html       Gust Glider (a flying game; the farm opens it too)
cloud-lab.html       Cloud Hop (a bouncing game; the farm opens it too)
pinball-lab.html     Popcorn Pinball (a pinball game; the farm opens it too)
balloon-lab.html     Balloon Pop (a balloon-popping game; the farm opens it too)
lander-lab.html      Star Lander (a lander game; the farm opens it too)
jar-lab.html         Jelly Jar (a falling-capsule puzzle; the farm opens it too)
donut-lab.html       Donut Defense (a missile-defence game; the farm opens it too)
rally-lab.html       Cupcake Rally (a bat-and-ball game; the farm opens it too)
lemon-lab.html       Monster Lemonade (a colour-mixing game; the farm opens it too)
shove-lab.html       Syrup Shove (a crate-pushing puzzle; the farm opens it too)
surf-lab.html        Cream Surf (a wave-surfing game; the farm opens it too)
fog-lab.html         Lighthouse Steer (a foggy boat-steering game; the farm opens it too)
hive-lab.html        Hive Herd (a bee-herding game; the farm opens it too)
race-lab.html        Fair Race (a kart racing game; the Farm Fair opens it)
js/version.js        APP_VERSION, shown on screen
js/analytics.js      counting plays with GoatCounter (no cookies, no names or
                     saves: page views, devices, bonus games started/won)
js/game/             the game: rules.js (pure rules), save.js (autosave),
                     camera.js (pan/zoom maths), render.js (2.5D drawing
                     with js/art), sound.js (Web Audio effects),
                     format.js (1.2K, 3.4M…), players.js (one farm
                     per player), picker.js ("Who's farming?"),
                     movefarms.js (the "Move farms" code),
                     main.js (loop, input, HUD)
js/v1/               the v1 port: rules.js (pure rules), view.js (layout and
                     hit-testing), render.js + crop-art.js (v1 drawings),
                     main.js (loop, input, HUD)
js/farmgrowth.js     island farm layout and growth (pure): 100 islands
                     (land prices are in js/game/rules.js: they climb the
                     crop ladder over the first 12 islands, then drop to a
                     flat, cheaper price; the whole-farm view draws tiles flat)
js/foxlab/           the Fox Round-Up prototype: round.js (pure rules),
                     scene.js (golden-hour diorama drawing), howto.js
                     (How to play pages and demos), main.js
js/strikelab/        the Big Table: haggle.js (pure rules: dialog, offers
                     and counter-offers, votes, the ledger), scene.js (the
                     barn), haggle-main.js (the page)
js/cannonlab/        Candy Cannons: round.js (pure rules: heightmap
                     ground, shots, craters, rock candy, the pirates' aim),
                     scene.js (side-on drawing), main.js (the page)
js/invaderslab/      Gumdrop Invaders: round.js (pure rules: the fleet,
                     clouds, beans, mothership, power-ups), scene.js, main.js
js/antlab/           Sugar Ants: round.js (pure rules: path, waves, towers,
                     ants), scene.js (top-down board), main.js; the story
                     arcs: arc1.js (levels), truce.js (bees and allies),
                     pollen.js (dust, wax, couriers), court.js (tow bees, courthouse steps),
                     tribunal.js (moths, decoys, the Queen Bee), truceart.js (drawing them),
                     skymaps.js (the arc's sneaking levels), nestsky.js (drawing those);
                     arc2.js (levels), night.js (Night Shift critters, owls, parcels),
                     nightart.js (drawing them), nightmaps.js (the arc's
                     sneaking levels), nestnight.js (drawing those);
                     arc3.js (levels), tide.js (water, tides, ships and sea
                     legends), tideart.js (drawing them), seamaps.js (the
                     arc's adventure levels), nestwet.js (their rules),
                     nestsea.js (drawing those);
                     arc4.js (levels), toys.js (wind-up toys, cards, pins
                     and dominoes), toyart.js (drawing them), windmaps.js (the
                     arc's adventure levels), nestwind.js (their rules),
                     nesttoy.js (drawing those);
                     arc5.js (levels), bazaar.js (sorting shoppers: gates,
                     magnets, prisms, foam), dropart.js (drawing them),
                     dropmaps.js (the arc's adventure levels), nestdrop.js
                     (their rules), nestfizz.js (drawing those);
                     arc6.js (levels), paper.js (outlines, paint, crayon
                     walls, folds), paperart.js (drawing them), inkmaps.js
                     (the arc's adventure levels), nestink.js (their
                     rules), nestpaper.js (drawing those);
                     arc7.js (levels), dream.js (sleepwalkers, roosters,
                     sunbeams), dreamart.js (drawing them), dreammaps.js
                     (the arc's adventure levels), nestnap.js (their
                     rules), nestdream.js (drawing those);
                     arc8.js (levels), pod.js (steering whales about an
                     open sky), podart.js (drawing them), airmaps.js (the
                     arc's adventure levels), nestair.js (their rules),
                     nestcloud.js (drawing those);
                     layout.js (swooping paths and honeycomb boards),
                     arc9.js (levels), song.js (the beat, coloured notes,
                     strings and silence), songart.js (drawing them),
                     songmaps.js (the arc's adventure levels), nestmusic.js
                     (their rules), nestsong.js (drawing those);
                     arc10.js (levels), picnic.js (a different picnic game
                     on every level), picnicart.js (drawing them),
                     feastmaps.js (its adventure maps, joined up from parts),
                     nestparty.js (drawing those)
js/robotlab/         Robot Rescue: round.js (pure rules: levels, cards,
                     running a program, the fewest-cards solver),
                     scene.js (the board and robot), main.js
js/dinolab/          Dino Dash: round.js (pure rules: the course, jumps,
                     bumps, candy, a robot player), scene.js (side-on
                     parallax drawing), coaster.js (the roller coaster's
                     rules: curved track, energy) and coasterscene.js
                     (its drawing), main.js
js/gumlab/           Gum Roll: round.js (pure rules: the endless world,
                     rolling, sticking, growing, a robot player),
                     scene.js (top-down drawing on a planet),
                     worlds.js (the sea, house, tiny world, farm and
                     cosmos art), main.js
js/lightson/         Lights On!: round.js (pure rules), world.js (the 3D
                     farmyard, built from code with three.js), main.js
js/vendor/           three.js (MIT), bundled and minified into one file
js/art/              all art, drawn in code
workshop/            the owner's debug page (not linked from the game): Gemini
                     makes content to rate
                     (see docs/llm-experiments.md)
test/                unit tests
docs/PRD-v1.md       what v1 was (retrospective)
docs/PRD-v2.md       v2: the plan, what was added since (§12), what's next (§13)
```

## Contributing

See [CLAUDE.md](CLAUDE.md) for the working rules (also used by Claude Code):
feature branches and pull requests, `npm test` before committing, and an
`APP_VERSION` bump with every behaviour change.
