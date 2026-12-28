# Test report

Kept by Pax (Quality). Nothing is listed as passing unless it was run. Times are UTC on 28 December 2026.
"Simulator" means `sim.mjs`: the real hero, city, combat and enemies in Node, without a browser.

## State at 02:20

**Release gate: not yet "good to ship".** Its picture pass is waiting for the browser and has never been completed. Build 10 went online at 02:06 without it.

Open, most important first:

| What | Where | With |
|---|---|---|
| Mission "pulse", stage 1: the camera is 0.23 m away and the hero is not drawn | `sim.mjs starts` | story |
| Missions "pulse" and "home" cannot be finished by the scripted player, "runner" and "water" could not at 01:55 | `sim.mjs story` | story |
| A jump of 6.25 m in one frame at the end of a dash, once in five minutes, random play with seed 4 | `sim.mjs soak --seed=4` | being traced |
| Nobody can be made out in a fight in a drained block | pictures of 01:44 | changed by light at 02:10, **not looked at again yet** |

## Passes

| What | Result | How and when |
|---|---|---|
| Static check: parsing, imports, events, names, budgets | 44 passed, 0 failed | `check.mjs`, 01:52 |
| Collision and maths | 19 of 19 | `unit.mjs`, 01:52 |
| City: perches, lamps, patrols, drops, edges | 16 of 16 | simulator, 02:13 |
| Running, jumping, spawn in 8 directions, uneven frame rates | 24 of 24, twice | simulator, 02:05 |
| Launch, glide, dive, skim, tether | all | simulator, gate of 01:54 to 02:03 |
| Camera in lanes, under roofs, in flight, on edges | all | same gate |
| Drain and blackout | all | same gate |
| Fights: idle, mashing and parrying players | all | same gate |
| Stealth: light, dark, noise, losing them, takedown | all | same gate |
| Death and respawn from five places | 30 of 30 | simulator, 01:55 |
| First hit after coming back, with 2 to 4 enemies left 4 m away | after 2.8 to 4.7 s, 14 returns | simulator, 01:53 |
| Five minutes of random play, seeds 1 to 3 | no exceptions, never stuck, never outside | same gate |
| Missions "First Call" and "Counting In", start to end | 10 of 10 | simulator, 01:55. In the browser with 24 pictures on the files of 01:44 |
| 20 of 22 mission stages started cold: camera has room, hero visible | see "Open" for the other two | simulator, 02:09 |
| Hero, Choir, Warden, people, a lamp and all story items drawn in one frame | no errors | simulator, 02:09. **Not yet seen in a picture** |
| "Leave to title" and beginning again | works | browser, 01:41 |
| Pause, resume, Escape, losing the mouse or the window | 15 of 15 | browser without drawing, 01:41 |
| Five minutes of random play in the browser, without drawing | listeners, textures and buffers stay the same, memory settles near 64 MB | 01:22, older files |
| The tall mast | no lone black pixels in 4 views, 9 and 19 before | browser, about 02:00 |

## Known, not holding a release back

- The lantern bearer's body is 2.09 m tall, but its collision is 1.8 m.
- Dole can be walked out of the court, although the goal says "Fly him out".

## Reported and fixed

| Found | Fixed by | Retested |
|---|---|---|
| Kerbs of 0.4 m could not be climbed, stairs threw the hero into the air | main | yes |
| Holding forward at the start ended in the canal after 1.8 s | movement, city | yes |
| Holding drain darkened 5 of 26 blocks | movement | yes |
| Hiding still in a dark block got you seen | enemies | yes |
| An attack or guard in the middle of a climb threw the hero 80 m at the next ledge | movement | yes, seeds 1 to 3 |
| Bel was set down on an awning, 3.4 m above the yard | story | yes |
| An enemy jumped 30 m in one frame in "runner" | story | the owner says so, **not retested by me** |
| Mashing the strike button cost no health | combat, enemies | the owner measured it with my check; mine passed at 01:29 |
| The takedown prompt ran off the screen, mission titles came up in fights | interface | **not looked at yet** |
| City lights reflected in the shop glass of a drained block | city | **not looked at yet** |
| The torch beam burned the hero and the floor to white | effects | **not looked at yet** |

## Not tested

- **Speed on an M1 MacBook Air.** This machine draws in software, so GPU speed cannot be measured. I count draws, triangles, texture reads, uploads and script time instead.
- **Those counts for the finished city.** The last count, 00:57, was the coarse city without effects. The new one is waiting for the browser.
- **Gadgets and Wardens** beyond their own desks' checks, which are part of the gate.
- **How the game sounds.** Nobody has listened to it.
- **Browsers other than Chromium**, real trackpads, real gamepads.
- **Towers, townspeople and the skiff** were still empty stand-ins at 02:06.

## Do the checks themselves work?

I planted faults in a copy or a running game to see whether the checks notice:

- 11 of 11 in the static check.
- 8 of 8 while playing: broken health, exceptions, pushed under the floor, teleport, stuck feet, lost listeners, lost textures, kept memory.
- 2 of 2 in drawing, both of which had slipped through before build 10. The simulator now refuses missing shader values the way a browser does.

Faults of my own that cost others time: the shared helper `lib/kit.js` was broken from 01:29:34 to about 01:31:05, so tests that failed then failed because of it.

## Running them

- `node game/test/ship.mjs <outdir>`: the release gate. Prints `BLOCKED` with reasons, or `GOOD TO SHIP`. Somebody still has to look at the pictures. With a busy machine it took 9.5 minutes.
- `node game/test/sim.mjs <scenario>`: one scenario without a browser. It runs at low priority, so that the browser goes first.
- `node game/test/play.cjs <outdir> <scenario.js>`: in the browser, for pictures and interface.
- New: `starts` (every stage of every mission started cold), `missions` (the first two, with pictures in the browser).
