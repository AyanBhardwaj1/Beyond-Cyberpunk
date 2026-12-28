# Test report

Kept by Pax (Quality). Nothing is listed as passing unless it was run. Times are UTC on 28 December 2026.
"Simulator" means `sim.mjs`: the real hero, city, combat and enemies in Node, without a browser.

## State at 04:23

**Release gate: not yet "good to ship".** The picture pass on the new city went through at 04:03. The part without a browser has been running since 04:05 on a frozen copy. It writes its results only at the end, so nothing is known about it yet.

Open, most important first:

| What | Where | With |
|---|---|---|
| Memory thrown away per frame, 450 to 740 kB at 03:53. Goal: 60 in a fight, 40 when running and flying | `sim.mjs garbage` | me, with the owner of each folder |
| The new traversal of the hero is not live yet | `src/hero` | movement |
| Civilians standing inside walls, seen once | pictures | owner not found yet |
| Passers-by walk through fights | pictures | folk |
| An enemy with a blade got stuck, once | soak, seeds 4 and 5 | enemies |
| The hint "Look around" breaks into two lines in a narrow window | picture of 04:03 | interface |

## Passes

| What | Result | How and when |
|---|---|---|
| Static check: parsing, imports, events, names, budgets | 44 passed, 0 failed, 3 to look at | `check.mjs`, 04:22 |
| Collision and maths | 19 of 19 | `unit.mjs`, 04:23 |
| Picture pass on the new city | 19 passed, 0 failed, WebGL error 0. I looked at all nine pictures: nothing black, everybody visible | browser, 04:03 |
| Fights with the new body animation: idle, mashing and parrying players | 27 of 27 | simulator, 04:22 |
| Running, jumping, spawn in 8 directions, with the new collision code | 24 of 24 | simulator, 04:02 |
| Trams: standing, landing and tethering on them | 7 of 7 | simulator, 04:02 |
| Drain and blackout | 9 of 9 | simulator, 03:53 |
| City: perches, lamps, patrols, drops, edges | 16 of 16 | simulator, 03:39, before the city was split into pieces |
| All 22 mission stages started cold | 5 of 5 checks | simulator, 02:32 |
| Missions played by the script | 14 of 15 at 02:47, "first" then 9 of 9 after its fix. 8 and 9 were not finished yet | simulator, **older files** |
| Playable within 5 s on a line with 40 ms and 50 Mbit/s | 3.69 s, unpacking and shaders not counted | simulator, 03:38 |
| Pause, resume, Escape, losing the mouse or the window | 15 of 15 | browser without drawing, 01:41, **older files** |
| Death and respawn from five places | 30 of 30 | simulator, 01:53, **older files** |
| Flight 25 of 25, camera 16 of 16, stealth 12 of 12 | all | simulator, 01:14 to 01:28, **older files**, running again in the gate |
| Five minutes of random play | seeds 1 to 3 without a fault; seeds 4 and 5 one fault each | simulator, 01:47 to 03:08, **older files** |

## Memory thrown away per frame

Measured in the whole game at 03:53, after 1,200 warm-up frames: fight against ten 536 kB, run through the market 447, flight at 35 m/s 744, skiff 580. One collection pause of 181 ms was seen on this machine. The limits are in `test/limits.json` and only ever go down.

**The whole game has not been measured since the parts below went live.** These numbers come from benches of single parts, old against new, with identical results unless noted:

| Part | kB a frame | By |
|---|---|---|
| `src/life`, street view | 118 to 4.6 | life |
| `src/ai`, ten fighters | 60 to 9 with one more line in `brain.js`, which is not live yet | enemies, me |
| `src/body.js`, ten bodies | 23.3 to 0.5 | me |
| `src/render/figures.js`, `src/engine/post.js` | 15.3 to 1.8 | picture finishing |
| `src/fx` | 14.9 to 1.9 | effects |
| `src/render/light.js`, `probes.js` | 3.2 to 0.01 | light |
| `src/engine/solid.js`, one step of a body | 4.7 to 0.34 | me |
| `src/city/stamp.js`, per vertex while a street is built | 119 to 0.8 bytes. 110 of 9.6 million normals differ by the smallest step | me |

Two causes explain nearly all of it. Decimals handed to small helper functions become objects. And fields added to an object after it was made turn it into another kind of object, after which every number in it is boxed. `sim.mjs garbage --late` will list such fields once it is live.

## Known, not holding a release back

- The lantern bearer's body is 2.09 m tall, but its collision is 1.8 m.
- Five suits take 4.4 MB. The cast is at 9.52 MB of 10, so twenty suits made the same way do not fit.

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

- **Speed on an M1 MacBook Air.** This machine draws in software, so GPU speed cannot be measured. I count draws, triangles, texture reads, uploads, garbage and script time instead.
- **Draws, triangles and uploads since the city draws in pieces.** The last count, 03:25: at most 152 draws, 827,000 triangles in a fight, 1.16 million in the worst view, 252 MB of GPU memory, uploads up to 15.6 MB in one frame. The city desk says it is now under 520,000 for the ward and one flight frame in 420 over 1 MB. **I have not measured that yet.** The new limit is 2 MB a frame.
- **How the game sounds.** Nobody has listened to it.
- **Browsers other than Chromium**, real trackpads, real gamepads, phones.
- **The game with machines and bosses in pictures** since their files changed. `src/foes` did not load at all from 04:15 to 04:21; tests from those minutes say nothing about machines.

## Do the checks themselves work?

I planted faults in a copy or a running game to see whether the checks notice:

- 11 of 11 in the static check.
- 8 of 8 while playing: broken health, exceptions, pushed under the floor, teleport, stuck feet, lost listeners, lost textures, kept memory.
- 2 of 2 in drawing, both of which had slipped through before build 10. The simulator now refuses missing shader values the way a browser does.

- 3 of 3 at 04:21: a name declared twice, a forbidden import and a folder that does not load.

Faults of my own that cost others time:

- The shared helper `lib/kit.js` was broken from 01:29:34 to about 01:31:05, so tests that failed then failed because of it.
- `check.mjs` waited in the simulator queue for 10 to 20 minutes, from about 03:40 to 04:22, because of one part that measures the loading time. That part now runs only in the gate or with `--load`.
- `check.mjs` reported the cast as too large with an outdated limit of 8 MB. ENGINE.md says 10.

## Running them

- `node game/test/ship.mjs <outdir>`: the release gate. Prints `BLOCKED` with reasons, or `GOOD TO SHIP`. Somebody still has to look at the pictures. With a busy machine it took 9.5 minutes.
- `node game/test/sim.mjs <scenario>`: one scenario without a browser. Three run at a time, the others wait for their turn.
- `node game/test/play.cjs <outdir> <scenario.js>`: in the browser, for pictures and interface.
- New: `starts` (every stage of every mission started cold), `missions` (the first two, with pictures in the browser).
