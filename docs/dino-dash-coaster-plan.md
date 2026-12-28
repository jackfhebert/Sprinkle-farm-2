# Dino Dash: plan for levels 66 to 75, the roller coaster

Ten levels that turn the run into a candy roller coaster: loops first, then jumps, then launches through the air.
The dino hops into a cookie cart, and speed now comes from the hills: race down to go fast, climb and you slow down.
Two gauges show that trade as it happens.

Levels 1 to 65 are built and don't change. Names and details here can change once a level is playable.

## The new ideas

**Real coaster speed.** No fixed running speed. Going down makes the cart faster and going up makes it slower. A little
is lost to rubbing along the way, so each hill has to be a bit lower than the last, unless you boost.

**Two energy gauges.** Two candy-syrup tubes, side by side, always on screen:

- **Kinetic** (speed): fills as you go faster.
- **Potential** (height): fills as you go higher.

Syrup pours from one tube to the other on every hill. Both use the same scale, and a line marks the total, so he can see
that only a boost lifts the total for good (a hop nudges it up, then gives it back on landing). The gauges read the real numbers the cart runs on, not a pretend version.

**More physics.** A third tube, **Heat**, fills with what rubbing and soft landings take, so energy is never just gone.
A **Hill** line marks how much energy the next climb needs: red if the total is under it (boost!), green if there's
enough. Words pop up when the total changes, and each level ends with a one-line physics fact.

**Boost.** The Duck button becomes **Boost** in these levels. It uses fizz from a tank with three bubbles, and candy
fills the tank. Fizzy strips on the track give a free boost.

**Checkpoints.** Flags along the track. Miss a jump and a bubble carries the cart back to the last flag, which launches
it again at a good speed. No hearts here and no nap: you keep your candy and try again as often as you like. After three
misses at the same jump, the bubble carries you across.

**Never stuck.** Too slow for a hill or a loop? The cart rolls back down, the gauges swap back, it bounces off
the last flag, and the fizz tank fills up for another go. If that isn't enough, it gets a push. The cart holds on to the rails, so it never drops off a loop.

## The levels

### Batch 1: Loops (66 to 69)

| # | Level | Say line | The idea | New |
| --- | --- | --- | --- | --- |
| 66 | Cookie Cart | Zoom down, climb up! | Rolling hills to learn the gauges, ending in one big easy loop. Nothing to miss; tap to hop for candy. | Cart, gauges, a loop |
| 67 | Loop-de-Loop | Big hill, big loop! | Three loops, each bigger, each after a higher drop. High up means fast later. | Loop sizes |
| 68 | Fizz Boost | Tap Boost to go faster! | A hill just too tall to coast over, then a loop that needs a boost. | Boost, fizz tank |
| 69 | Loopy Lollipops | Loop after loop! Save your fizz! | Double and triple loops. Choose where to spend your fizz. | Mix of batch 1 |

### Batch 2: Jumps (70 to 72)

| # | Level | Say line | The idea | New |
| --- | --- | --- | --- | --- |
| 70 | Mind the Gap | Jump the gaps! Flags save your spot. | Short gaps in the track, with a flag before each one. | Jumps, checkpoints |
| 71 | The Big Drop | Race down the ramp, then jump! | Climb high, race down, and jump. The higher the climb, the wider the gap you can clear. | Speed makes long jumps |
| 72 | Loop and Leap | Round the loop, then jump! | A loop straight into a jump. A loop uses up some speed, so boost up the ramp to reach the next jump. | Mix of batches 1 and 2 |

### Batch 3: Launches (73 to 75)

| # | Level | Say line | The idea | New |
| --- | --- | --- | --- | --- |
| 73 | Candy Cannon | Hold tight! 3, 2, 1... whoosh! | Cannons fire the cart through the air by themselves, along arcs of candy, onto the next track. | Auto launch |
| 74 | Sky Track | Fly from track to track! | Bits of track up in the clouds: launch, land, loop, jump, launch again. | Launches in a chain |
| 75 | Thunder Fudge Mountain | The biggest coaster of all! | The finale: a huge climb, the longest drop, a giant loop, a jump and a last launch to the flag. | Everything |

### Batch 4: Try it and see (76 to 80)

Added after the first ten: change one thing, and see what it does.

| # | Level | Say line | The idea | New |
| --- | --- | --- | --- | --- |
| 76 | Moon Coaster | The Moon! Hops go high and far. | Gentle gravity: hop right over a hill, and one boost lifts you a long way. | Gravity |
| 77 | Jupiter Jumps | Jupiter pulls hard! Hops are short. | Strong gravity: fast drops, tiny hops, and boosts that barely lift you. | Strong gravity |
| 78 | Aim the Cannon | Tap to fire when the aim is right! | The cannon swings up and down. Too flat or too steep falls short. | Aiming |
| 79 | Sharp Shooter | High ledge? Aim steeper! | Ledges above and below, and only the start of the path is shown. | Targets at different heights |
| 80 | Moon Shot | Aim your cannon on the Moon! | A much weaker cannon still goes far. | Both together |

Miss with a cannon you aim, and a bubble brings the cart back to it with a tip (aim higher, or lower). After three misses
it aims itself.

Stars work as they do now, by how much candy you get. Going back to a flag doesn't cost stars.

## How it's built

- **Its own rules.** The track today is a height for each step to the right, so it can't fold back over itself in a
  loop. The coaster gets a real curved track in new files (`js/dinolab/coaster.js` for the rules, plus one for drawing),
  and Dino Dash picks the right one for each level.
- **Lighter gravity.** With today's gravity, the fastest run in the game would only coast up a hill about the height of
  the dino. The coaster uses about a third of it, and higher top speeds, so there's room for big hills and loops.
- **Soft landings.** Every flight ends on a big marshmallow, which soaks up the fall, so the next bit starts at a sensible speed.
- **Zooming camera.** It pulls back as the cart speeds up, so there's time to see the next jump. The cart turns round
  the loop; the picture stays the right way up.
- **Tracks made by hand**, from pieces (hill, drop, loop, gap, cannon, flag), not at random like the earlier levels.
- **Tests:** the energy total stays the same without boost or rubbing; a robot player finishes every level with 3 stars;
  every level from 68 on has a climb that needs Boost; every flag gives enough speed to reach the next one; auto launches always land.
- **On the farm:** the Dino Egg race follows on to the new levels. A farm that has already won level 65 wins it once
  more to open 66.

## Order of work

| Step | What | Status |
| --- | --- | --- |
| 1 | Level 66 alone: cart, hills, one loop, gauges. Play it and tune the feel. | Built |
| 2 | Rest of batch 1: boost, 67 to 69 | Built |
| 3 | Batch 2: jumps and checkpoints, 70 to 72 | Built |
| 4 | Batch 3: launches, 73 to 75 | Built |
| 5 | Batch 4: gravity and aiming, 76 to 80 | Built |

Each step is one release with its own pull request. **Hardest to get right:** jumps that feel fair at high speed, which
is why step 1 comes first and jumps wait until the speed feels good.
