# Quests: how to go on after the speed pause

Written 28 Dec, about 07:55 UTC. For the quest director or whoever takes over. What is live and what is not: `quests_review.md`.

**The work is not loaded by the game.** A safe copy lies in `game/drafts/quests` (`missions`, `setpieces`, `side`). The working copy with its tools is in the team's scratch folder `quests/root`.

## Order
1. **pulse (mission 5), camera at stage 4.** The scenario `starts` says something is between him and the camera at [0, 22.7, 10.9]. Checked on paper: no wall of the ward or the high city is within 6 m in front of him or behind him there. So look at what moves: the cars of the train first.
2. pulse with Line 1, from beginning to end
3. court (mission 2) with the Count of Nine
4. runner (mission 3) with the boats
5. home (mission 7) with the Windows
6. first (mission 1) with the jib

The newer beat (mission 4) goes in with the first one that passes. Side stories come after all of these, one at a time.

## Before the first run
The scripted player gets up high by opening wings (`fly` in `test/scenarios/quests.js`). Tideline has none, and Mantle cannot gain height. It has to learn launch and tap line first, or a red run says nothing about the mission.

## Commands
All from `scratch folder: quests`. One run at a time.

| Step | Command |
|---|---|
| take over what others changed | `./sync.sh` |
| build the candidate from the live folder | `./cand.sh "beat pulse court runner home first" "line1 count boats windows jib"` |
| every start, camera, walls | `./gocand.sh st_m starts FIRST_SUIT=mantle` |
| pulse, court, runner or home | `./gocand.sh pulse_m quests ONLY=pulse FIRST_SUIT=mantle` |
| the same in the other suit | `./gocand.sh pulse_t quests ONLY=pulse FIRST_SUIT=tideline` |
| court, the loud way | add `WAY=loud` |
| first | `./gocand.sh first_m story ONLY=first FIRST_SUIT=mantle` |

The log is `r_<name>.txt`. `cand.sh` ends with the check of the files; at 07:55 it said 43 passed, 0 failed, with all six missions in it. That check does not play anything.

## A green run shows
- no line with `FAIL`
- under `PLAYED TO THE END` the name of the mission, started at stage 0
- no "went back", so no stage was repeated. The last pulse run had two repeats and does not count
- both suits, on the same candidate
- `starts` without a failure for that mission

Then once in the browser: pulse on the roof, home in the dark street (made darker, not seen since), the middle sheet in court. After that copy only the files in `cand.list`, tell Pax, the story writer and main.

## What changed
Live:
- Story page "Moth Lane, the long roof": now on a roof at 14.6 m, (-42, -126). Moved by the story writer.

Only in the copy:
- court: "Keep them off him." when pursuers are still there at the end
- pulse: the prompt to throw the light out stays until 33 lumen; the rest runs out below 34
- home: "Knock on the wall" from under a balcony; he can go to the first door while they still talk
- side story Overtime: he has to be up high at three places. Goals now "The market, from above." and "Kite Row, from above. Slowly."
- side story Page Two: the middle page waits beside a roof, not in open air
- less work and less garbage per frame in all set pieces and side stories, and in beat

## Known weak
- 16 of 19 side story visits that were tried did not end within 100 s (run of 05:01). Three stories have no result.
- Line 1 still makes about 0.6 kB of garbage a frame.
- All names, places and stories are our own. Keep it so when something is rewritten.
