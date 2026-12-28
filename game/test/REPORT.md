# Test report

Kept by Pax (Quality). Nothing is listed as passing unless it was run. Times are UTC on 28 December 2026.
"Simulator" means `sim.mjs`: the real hero, city, combat and enemies in Node, without a browser.

## State at 01:27

**Release gate: not yet "good to ship".** Everything that runs without a browser passes. The gate's picture pass has not run on the current city, because the one browser had 17 runs waiting.

## Passes

| What | Result | How and when |
|---|---|---|
| Static check: parsing, imports, events, names, budgets | 43 passed, 0 failed | `check.mjs`, 01:19 |
| Collision and maths | 16 of 16 | `unit.mjs`, 01:17 |
| City: perches, lamps, patrols, drops, edges | 16 of 16 | simulator, 01:17 |
| Running, jumping, spawn in 8 directions, uneven frame rates | 24 of 24 | simulator, 01:17 |
| Launch, glide, dive, skim, tether | 25 of 25 | simulator, 01:17 |
| Camera in lanes, under roofs, in flight, on edges | 16 of 16 | simulator, 01:17 |
| Drain and blackout, in 26 blocks | 9 of 9 | simulator, 01:17 |
| Fights: idle, mashing and parrying players | all | simulator, 01:17 |
| Stealth: seen in light, hidden in the dark, noise, losing them, takedown | all | simulator, 01:17 |
| Death and respawn from five places | 30 of 30 | simulator, 01:17 |
| Five minutes of random play, three seeds | no exceptions, never stuck, never outside | simulator, 01:17 |
| Five minutes of random play in the browser, without drawing | listeners 48 to 48, textures 29 to 29, buffers 87 to 87, memory settles near 64 MB | `--blind --probe`, 01:22 |
| Pause, resume, Escape, losing the mouse or the window | 15 of 15 | `--blind`, 01:20 |
| Sounds end and do not pile up | 31 playing 10 s after a busy minute, and it stays there | `--blind`, 01:26 |
| Enemy bodies: footing, weapons in hands during real attacks | pass, and looked at in pictures | 01:07 (simulator) and 01:15 (pictures, files of 01:09) |

## Known, not holding a release back

- The lantern bearer's body is 2.09 m tall, but its collision is 1.8 m.
- A player who only mashes the strike button is hurt once or not at all, and wins or runs out of time. This is a balance question.

## Reported and fixed

| Found | Fixed by | Retested |
|---|---|---|
| Kerbs of 0.4 m could not be climbed, stairs threw the hero into the air | main | 16 of 16 unit checks |
| Holding forward at the start ended in the canal after 1.8 s | movement, city | forward now runs 128 m |
| Holding drain darkened 5 of 26 blocks | movement | 26 of 26 |
| Posts hid the hero, the picture jumped under roofs | movement | 16 of 16 in the simulator, not looked at again |
| `light.js` made 116 kB of garbage a frame | light | gone from the top ten at 00:57 |
| Hiding still in a dark block got you seen, because torches counted as full light | enemies | passes in the simulator |
| The torch beam burned the hero and the floor to white | effects | **not looked at again yet** |

## Not tested

- **Speed on an M1 MacBook Air.** This machine draws in software, so GPU speed cannot be measured. I count draws, triangles, texture reads, uploads and script time instead.
- **Those counts for the new city.** The last count, 00:57, was the coarse city without effects: at most 112 draws and 167,000 triangles, against a budget of 350 and 900,000. The new one has to be counted again.
- **Garbage per frame** was 72 kB at 00:57, over my own limit of 60 kB. To be measured again.
- **How the game sounds.** Nobody has listened to it.
- **Browsers other than Chromium**, real trackpads, real gamepads.
- **Story and missions**: files are still arriving.
- **Civilians**: the body is there, but I have not looked at it.

## Do the checks themselves work?

I planted faults in a copy or a running game to see whether the checks notice:

- 11 of 11 in the static check.
- 8 of 8 while playing: broken health, exceptions, pushed under the floor, teleport, stuck feet, lost listeners, lost textures, kept memory.

## Running them

- `node game/test/ship.mjs <outdir>`: the release gate. Prints `BLOCKED` with reasons, or `GOOD TO SHIP`. Somebody still has to look at the pictures.
- `node game/test/sim.mjs <scenario>`: one scenario without a browser, 2 to 15 s.
- `node game/test/play.cjs <outdir> <scenario.js>`: in the browser, for pictures and interface.
