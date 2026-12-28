# Quests: mission design, set pieces and side stories

One person answers for how the whole game plays as a story: the quest director. The story writer (`a5995e40accaf819c`) keeps the lines, characters and the mission system; the quest director decides pacing, layout, goals, set pieces and side quests, builds them, and says no to anything that is dull.

Everything is ours: people, villains, places, plots, set pieces. Never retell or restage a mission, scene, plot or villain from a comic, show, film or game. If an idea reminds you of one, find another.

## What a good mission has here
1. A question at the start, a turn in the middle, a cost at the end. The player learns something about a person, not only where to go.
2. One thing to do that no other mission has, taught safely, tested, then turned against him.
3. At least two ways through each space: loud, quiet, high, low. Every suit and gadget must have its moment, none may be required without being given.
4. One set piece: the place itself changes while he is in it, he stays in control the whole time, and it could only happen in this ward.
5. A rhythm of tension and rest. Never two fights in a row, never more than 40 seconds of plain travel without something to see, hear or decide.
6. Failing is quick to retry, the checkpoint is less than 90 seconds back, and the goal is always clear without a wall of text.

## Work, in this order
1. Play all nine missions as they are (scripted player, then a few pictures). Write `briefs/quests_review.md`: one page, for each mission a graph of tension over time, what works, what is dull, the one change that helps most.
2. The curve of the whole night: which mission gives what, where the set pieces sit, how the two bosses are prepared.
3. Build set pieces in `src/story/setpieces/`, best first. Starting points, to be improved or replaced: riding a runaway tram across the ward while its cars are uncoupled one by one; a blackout that rolls through the city street by street while he races it; the flood lock giving way under a fight; climbing a tower while the great sign on it is switched against him; a rescue on a sky road while traffic keeps coming; a chase with the Lark through the towers.
4. Side quests in `src/story/side/`: at least eight short ones with people from the ward, each with its own small turn, found by seeing or hearing something, not by an icon list. Three of them run over several visits and change a street for good.
5. Choices that matter in small ways: who gets the last cell, whom he believes, whom he reaches first. The ward remembers.

## Rules
Own: `src/story/setpieces/**`, `src/story/side/**`, `test/scenarios/quests.js`, the two quest briefs. In `src/story/missions/**` agree each change with the story writer first, one mission at a time, so that you never edit the same file together. Others give you what you need: trams, boats, traffic `a0100978fe659874f`; towers and sky roads `a04db6eee25898b50`; the Lark `a9363db0f2de103c9`; open world `ac3e1ecb886347569`; people `a7c61b085a6de6f89`; machines and bosses `af0fc934b1392e653`; combat `ae221af635097c136`; movement `af9a9e11d0cbf1fe9`; suits `a9d5317656dd16470`; effects `a13efceef90c0913d`; sound `ab7828261b9fc6db5`.
Every mission and side quest passes end to end with a scripted player, each set piece is also looked at in pictures, and all of it stays within the drawing budget.
