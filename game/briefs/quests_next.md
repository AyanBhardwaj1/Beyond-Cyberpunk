# Quests: how to go on after the speed pause

Written 28 Dec, about 08:05 UTC, last changed 11:02. For the quest director or whoever takes over. What is live and what is not: `quests_review.md`.

**The work is not loaded by the game.** A safe copy lies in `game/drafts/quests` (`missions`, `setpieces`, `side`). The working copy with its tools is in the team's scratch folder `quests/root`. Newer there than in the safe copy at 09:10: `side/callbox.js`, `side/goodnight.js`, `side/wall.js` (the cushion Teo speaks of), `side/nurse.js` and `side/sea.js` (see "cast.there" below), `missions/first.js` and the scripted player. The scripted player lies in the safe copy as `quests.scenario.js`; it is newer than the live `test/scenarios/quests.js`.

## For build 19: two side stories
Main wants two side stories, played from beginning to end in Mantle and in Tideline. Agreed with the story writer: **Good Night** (three visits, played by the quest director) and **The Call Box** (one visit, quiet and loud, played by the story writer). Nothing else of the side stories goes in; the other ten stay `wip` and are not loaded.

- Candidate: `./cand19.sh` builds `cand19` from the live folder plus `src/story/side/side.js` and `src/story/side/ward.js`. One new file, because the page may load 350. The words are in `ward.js` there; the source stays `side/words.js`.
- Play it: `SECS=1800 ./go19.sh gn_m quests ONLY=side:goodnight PERSON=1 LIMIT=150 FIRST_SUIT=mantle`, the same with `tideline`. For The Call Box `ONLY=side:callbox WAY=quiet,loud`.
- `PERSON=1` also walks up as somebody who knows nothing: a stroll, Teo's line, then only the dot, with troubles and street events on.
- Fixed while reading: the walls of the call box stayed in the street when a mission began and the box was gone. The run checks it.
- State at 11:02: **both stories were played to the end in both suits, and then I changed them once more, so the last run is still missing.** Good Night at 10:55: 25 passed, 0 failed in Mantle and in Tideline, all three visits, quiet and loud, also found by line and dot alone. The Call Box (story writer): Mantle 19 passed, Tideline 16 passed, 0 failed.
- Why changed again: the first pictures showed what no run can. The nine windows of Good Night glowed nearly as brightly dark as lit, so the signal could hardly be seen. Now dark is dark, and at the end of visit 3 all nine are on together for a moment (checked with node: 9 of 9). New pictures and a run of both stories in both suits (`gn6_m`, `gn6_t`) are in the queue.
- New rules, in `side/side.js`: free roam has a day since build 18, and these are stories of the night. By day no side story is there, no person, no dot. A story with `wet: true` (The Call Box: "You're soaked") is put there only while it rains; once he is there it stays, and so does what remains afterwards.
- The roof of visit 2, seven ways tried in each suit with real buttons: from the ledge at its foot with a full charge 3.4 s, from the roof behind the house 3.6 s; in Tideline also from the street with launch and line, 2.9 s. **Weak:** whoever holds the stick towards the wall while launching is stopped under the eaves at 26 m, 2 m below the edge, and hangs there. That is the house and the movement, not the story.
- One fault behind the green lines, fixed: on visit 2 he brushed the roof, fell, and the talk ran without him. They now talk only while he stands beside them.
- A green line does not say whether a scene was any good. The player now measures how far away he is when somebody speaks to him, and whether anything is said twice. `WAY=loud` in Good Night answers wrongly once and falls off the roof in the middle of the talk.
- On paper: the window is seen from 333 of 496 places in the street and 198 of 277 on the roofs opposite. The roof of visit 2 is 12.9 m above the next lower one, within one launch.

## Order
1. **pulse (mission 5), camera at stage 4.** Cause found on paper and fixed in the copy, not yet played. He started 2.0 m behind the middle of the car, and one of the arms that carry the car hangs at 2.6 m, so it stood 0.6 m behind his back, between him and the camera. With the real camera code and the two cars as boxes he was hidden in all 180 pictures. He now starts 0.6 m to the right and 1.6 m behind the middle: hidden in none, also when he lands a little off or turns a little (54 variations). `starts` has to confirm it: `./gocand.sh st_m starts FIRST_SUIT=mantle`.
2. pulse with Line 1, from beginning to end
3. court (mission 2) with the Count of Nine
4. runner (mission 3) with the boats
5. home (mission 7) with the Windows
6. first (mission 1) with the jib

The newer beat (mission 4) goes in with the first one that passes. Side stories come after all of these, see below.

## Before the first run
The scripted player gets up high by opening wings (`fly` in `test/scenarios/quests.js`). Tideline has none, and Mantle cannot gain height. It has to learn launch and tap line first, or a red run says nothing about the mission.

## Commands
All from the team's scratch folder `quests`. One run at a time.

| Step | Command |
|---|---|
| take over what others changed | `./sync.sh` |
| build the candidate from the live folder | `./cand.sh "beat pulse court runner home first" "line1 count boats windows jib"` |
| every start, camera, walls | `./gocand.sh st_m starts FIRST_SUIT=mantle` |
| pulse, court, runner or home | `./gocand.sh pulse_m quests ONLY=pulse FIRST_SUIT=mantle` |
| the same in the other suit | `./gocand.sh pulse_t quests ONLY=pulse FIRST_SUIT=tideline` |
| court, the loud way | add `WAY=loud` |
| first | `./gocand.sh first_m story ONLY=first FIRST_SUIT=mantle` |

The log is `r_<name>.txt`. `cand.sh` ends with the check of the files; at 08:02 it said 43 passed, 0 failed, with all six missions and the side stories in it. That check does not play anything.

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
- pulse: the start of stage 4, see above
- first: Teo's first words are "Blackline 41, Teo here.", as in the live file. The number is heard only there and in the last call after mission 9, nowhere in the side stories
- side stories: a held post no longer holds them up from 68 m away
- side stories: a line for every visit, a quiet dot, the task line comes back, the beam above the tram counts. See below
- less work and less garbage per frame in all set pieces and side stories, and in beat

## Side stories
**Rule from main:** a side story stays out of the game until the scripted player has played it from beginning to end with real buttons, in Mantle and in Tideline. One at a time, in this order:

1. Good Night, visit 3
2. The Call Box
3. Lights Out
4. The Wall
5. Page Two
6. To the Sea
7. Not the Face (passed once, in the old suit; needs both)
8. One Cell
9. Two at Once
10. Potatoes
11. Overtime (needs the crane)
12. The Streets We Owe (needs the tram)

One Cell, Two at Once and Potatoes have never given a result in a run.

### First question: is the beginning marked badly, or is the script wrong?
Mostly neither. In 7 of the 10 visits where the beginning was "never found", the log and the distances say he was already there, and the game did not let the story begin. This is read from the log of 05:01 and the code. It has not been played again.

| Visits | What kept it from beginning | State |
|---|---|---|
| Good Night 3, To the Sea 4 | Some trouble elsewhere in the city was going on. The old rule held every story back until it was over | rule changed at 05:03, after that run, to troubles within 45 m |
| The Wall 1 to 3, Page Two 2, The Streets We Owe 2 | A post that is still held had noticed him. It notices at 42 m and lets go at 68 m, and the woman at the wall is 52 m from Crier's Yard | now only within the circle of the post plus 12 m. In the copy, not played |
| Overtime 1 | He did not get up to the crane | start of the script moved since; needs launch |
| The Streets We Owe 1 and 3 | He landed on the beam above the tram, 2.5 m over its roof. The story wants him on the roof | the beam now counts for the beginning. In the copy, not played |

The same hold-up explains the late beginning of The Call Box: he stood 3 m from the box for 55 s until a rescue somewhere else was over.

**A person would have had the same trouble.** In that run nothing was on the radar before a story began, Teo's line was spoken once or not at all, and nine visits had neither word nor mark.

### How a person finds them now
Decided by main, written in the copy, checked with node on the real city data. **Not played, not seen.**
- **A line for every visit.** Teo says one when he comes near and nothing else is going on (60 to 95 m, Overtime 175 m). New ones: Good Night 2 and 3, The Wall 1 to 3, Page Two 2 (one for each way it can go), One Cell 2, Two at Once 2, Not the Face. The story writer has read all ten and changed three; the changes are in the copy. Two at Once 1 has no line before it, because it begins by itself with Teo's call.
- **A quiet dot.** From that line on the place is on the radar until the story begins. Two at most, the nearest first, none while a mission or a side story runs. It lies where the person or the thing is, not in the middle of the area. It is not saved: after a new start Teo says his line again.
- **The mark has the new kind `tale`.** The interface engineer has added it to `radar.js` for build 18 (not in build 17).
- **At the rim.** Inside the radar's range the dot is drawn in its place, outside it faintly at the rim in the right direction, up to 200 m on the ground. That is needed: at range 90 the radar shows 79 m ahead but only 39 m behind, and Teo speaks at 60 to 95 m (Overtime 175 m). The interface engineer tested it in the browser with marks set by hand, not with a side story, and nobody has seen it in a picture.

### The one task line
The story's line lies below, and a post, a trouble or a street fight may speak over it. It comes back at once when the other ends without a word, after 3.5 s when the other has a last word, and after 7 s when the other just goes on. The call is `W.emit('objective', { text, state: 'start', p, id: 'side', back: true })`. `back: true` means: it was there before, so no chime and no entrance. The interface knows it from build 18 on, and there a post that opens leaves a line with the id `side` alone. The sound does not know it yet (`src/sound/rig.js`, line 33), so the line comes back with its chime.

### The beam above the tram
It counts as the roof for the beginning if he stands on the beam no more than 1.5 m beside or past the ends of a car. The beam is fixed and the tram moves under it, so the tram waits and the task line says "Step down onto the roof." On the roof the name of the street comes back.

### What a run has to show
- The script knows the exact place of every story, so a green run does not prove that a person finds it. Judge that by Teo's line and the dot: walk in from 90 m and follow only those.
- The script switches city troubles off. Run each story once more with `TROUBLE=1`, or the hold-up above stays hidden.
- Posts stay on. The Wall has to begin when he comes from Crier's Yard as well.
- Many visits need longer than 100 s. A visit that began and ran out of time is not a broken story, but it is not a pass either.

Commands: `./cand.sh "beat pulse court runner home first" "line1 count boats windows jib" side`, then `./gocand.sh wall_m quests ONLY=side:wall FIRST_SUIT=mantle`, and the same with `tideline`. The names are goodnight, callbox, nurse, wall, letter, sea, cat, streets, cell, both, ned, actors.

### Never wait for `cast.there(...)` alone
Found in mission nine by Pax: it stays false for ever when somebody stands where a person has to walk, and the story hangs. Always add "near enough" or a time limit. My six missions do not use it. Lights Out waited for it at every door, To the Sea nearly so; both now have a way out in the copy. Checked with node only, with a small stand-in for the walk, not played.

## Known weak
- 16 of 19 side story visits that were tried did not end within 100 s (run of 05:01). Three stories have no result. Causes above.
- The task line of a mission can be wiped by a post in the same way. Only side stories give theirs back so far.
- Line 1 still makes about 0.6 kB of garbage a frame.
- All names, places and stories are our own. Keep it so when something is rewritten.
