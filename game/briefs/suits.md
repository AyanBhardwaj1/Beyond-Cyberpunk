# Suits: twenty ways to be Reid Calloway

**What counts now (from build 18 on).** The first eight suits and their looks are in `suits_new.md`, which goes before the table below wherever the two differ: Blackline, Mantle, Curfew, Pilot Light, Eavesdrop, Portcullis, Overcast, Kiln. Tideline stays. The other suits of the table are hidden.
- **First gate, before triangles and size:** name, outline, two colours and sign are our own. No upright ears, no arches along a hem, no animal on the chest, no colours of a known hero. Somebody of the team who does not know the suit is shown the black outline and the coloured front; if they name a known hero, head and cape are drawn anew.
- **Limits:** 18,000 triangles near, 2,500 far, 700 KB, 12 moving parts, 0.3 ms of script and 1 kB of garbage a frame.
- **Three ways to get around** (`fly` in `list.js`): `cape` line and glide, `wings` launch, glide and beats of light, `thrust` free flight. Other code asks `W.hero.suit.fly` and never for a suit's name.
- **Everything that is finished can be worn from the start.** Nothing has to be earned.
- **How he fights is chosen by the player** (`W.style`), not by the suit. A suit brings its way around, its power and its weakness.
- **Looking at a suit in the loadout:** `W.suits.try(id, finish)`, back with `try(null)`; `W.suits.tried` is what he shows. Wearing it is `set(id)`.
- **New shared parts:** `wings` (up to five blades a side), `cape` (up to five boards), `flames` (nozzles), `lean` (an open wing turns its face a little towards the camera), `smoke`, `marks`.

The founder wants an abundance of suits: 20, diverse, really good, each with its own combat style and abilities, in the mood of a dark city at night: capes, armour, gadgets, stealth. Same man in all of them: same face, build and voice.

**All twenty are ours.** No copy or near copy of any suit from a comic, film, show or game, also not with small changes: no bat, bird, spider, cat, crescent, letter or skull emblems, no upright ears, no scalloped cape, no red with green and yellow, no black with a red emblem, no all-white hooded cloak, no gold and red armour. Test for each: fill the outline black; if somebody could name a known hero, change shape and colour until they cannot.

**Off, do not build or polish any more: 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 16, 17, 18, 20 as they stand in this table.** Their new names, outlines, backs and moves are in `suits_new.md`, not yet released for building (after build 17, two at a time). 1 gets a new dark suit from the hero suit artist. Valid as written: 2, 3, 12, 14, 19.

| # | Suit | Look (shape, colours) | Moves | Fights | Own ability |
|---|---|---|---|---|---|
| 1 | Blackline (id `halflight`) | amber light line, faceted light wings | full flight | balanced strings | light wings, drain |
| 2 | Mantle | slate plates, brass edges, cape of five stiff overlapping panels | launches, glides without a wing beat, steepest dive | slow, heavy, breaks guards | dive slam, cape turns shots |
| 3 | Tideline | teal and white climber's kit, one shoulder guard with coiled light line | longest swings, wall double jump | fastest strings, two hooks on a line | pulls, trips, sweeps a group |
| 4 | Ashen | layered ash-grey work coat, copper seams, square collar over a slotted copper plate | quiet, short coat glide | strikes from the dark | ember pins that ring and dazzle |
| 5 | Ironwake | rust orange and gunmetal rescue frame, hydraulic arms, open cage over the shoulders | ground-shaking leaps, no glide | grabs, throws, lifts machines | tears cover loose and carries it as a ram |
| 6 | Nightglass | bottle green, furnace slag or smoke-and-pearl glass in large uneven broken pieces, dark edges, narrow, high waist | short dashes that leave a mirror image | parry and riposte, fragile | three standing reflections that fight one blow each |
| 7 | Stormcoat | indigo oilskin with pale yellow lining, tall storm collar, conductor rods down the spine | rides updrafts, climbs in the rain | open-hand chains that jump from wet foe to wet foe | calls the lightning into a rod he has planted |
| 8 | Longwatch | dark green and bone, long launcher on the back, one large lens | line from perch to perch over 120 m | distance: pins, nets, marks | marks five, resolves them in one breath |
| 9 | Quickstep | burgundy and cream racing leathers, wheels in the boots, visor band | grinds rails, tram wires and kerbs | the faster he comes, the harder it lands | never-ending line: speed builds flow |
| 10 | Bellringer | bronze and midnight green, two heavy gauntlets like bell halves | shock jumps | on the beat of the score | a struck bell that staggers a street |
| 11 | Vesper | plum tailcoat over fine mail, ivory gloves, folding cane | lamp-post swings, light feet | fencing: distance, feint, disarm | takes a weapon away and uses it once |
| 12 | Plumbline | navy and verdigris, weights on short chains at belt and wrists | walks on walls, falls sideways | pulls together, pins to the floor | turns the down of a small room |
| 13 | Soot | matte soot grey, one pale blue pilot flame at the throat, ragged hem | steps from smoke to smoke | fear: one vanishes, the rest lose their nerve | fills a block with smoke |
| 14 | First Night | denim overalls, rescue harness, taped work gloves, scratched motorcycle helmet | no light, only climbing and running | rough brawling with whatever is near | what lies around breaks better in his hands |
| 15 | Daybreak | coral and pale gold, broad light mantle, last to be earned | flight that leaves light behind | gives light instead of taking it | relights a street, foes lay down their arms |
| 16 | Lattice | dark olive with white-blue hard-light struts, hexagon pack | builds steps in the air as he runs | cages, walls, ramps in the middle of a fight | a bridge of light 40 m long |
| 17 | Rime | deep blue with frosted edges, breath mask, crystalline shoulder line | slides on the ice he makes | slows, freezes feet to the floor, shatters guards | freezes the rain over a square |
| 18 | Loom | ochre and dark plum wraps, spools at the forearms | sits in a loop of thread he has tied between two edges, pulls himself along it | ties foes together: what hits one hits all | a curtain of straight, parallel threads across a street |
| 19 | Portcullis | iron and moss green, two tall hinged shields on the arms | charges through, floats down on both shields | bashes, holds a line, protects people | a gate of light that nobody passes |
| 20 | Murmur | graphite and mint, cloak of forty small drones | carried by the swarm | conducts: points, the swarm strikes | the swarm takes a shape: hand, wall, wave |

## Rules
- A suit is a style, not an upgrade. Every mission is possible in every suit. Where one cannot cross, it calls the Lark or takes a line.
- Six open from the start (1, 2, 3, 4, 5, 9). The others are earned by missions, side quests, posts and lamp runs, with the way shown on the suit page. A setting "all suits open" gives everything at once and is ON while the founder tests.
- Every suit: own stance, idle, run, at least 8 blows of its own, 2 finishers, 1 takedown, 1 counter, its ability with sound and light, 3 colour finishes. Build them on shared parts, not 20 separate systems.
- Switch at any time out of a fight: suit page in the pause menu, hold H for a quick pick of up to eight favourites. Under a second, no loading stop. A suit's files are fetched only when it is first chosen. The choice is remembered.
- Budget: Blackline plus one more suit in memory. Per suit at most 1.0 MB and 40,000 triangles near, a far version. Shared base body and skeleton, suits as parts on top.

## Who does what
- Framework, switching, page data, balance and suits 2, 3, 4, 5, 7, 9, 12, 14, 19: suits engineer `a9d5317656dd16470`.
- Powers and styles of 6, 8, 10, 11, 13, 15, 16, 17, 18, 20: second suits engineer.
- Models 2, 3, 4, 7, 11, 13, 18 (cloth): character artist `ad0eeea1e3dbba12e`. Models 5, 8, 9, 10, 12, 19 (hard shells): armour artist. Models 6, 14, 15, 16, 17, 20 (glass, light, drones, denim): light artist.
- Order: 2, 3, 4, 5 first and complete, then in batches of four. A finished suit is worth more than five half ones; an unfinished suit stays hidden (`wip: true`).

## How a suit is built
The full contract is the header of `src/suits/suits.js`; this is the short way through.
- **One row** in `src/suits/list.js`: name, one sentence, moves, fights, weak at, ability, three finishes, and `free` or the way to earn it. `wip: true` keeps it out of the game. For testing, `W.suits.peek(true)` shows the hidden ones until the next reload.
- **One file** `src/suits/<id>.js`, fetched when he first chooses the suit. It returns what is worn (`wear`: glide, noise, how easily he is seen, bearing), the movement numbers (`tune`: functions of the normal value, so that new values of the movement engineer carry over), the blows and their poses (`moves`, `clips`), which normal blow each one replaces (`set`) and the `ability`. Taking the suit off puts every number back.
- **Shared parts** in `src/suits/parts/`: `draw` lines and panes, `throws` things in flight, `areas` rings, sweeps and everybody in reach, `cloth` boards and tails, `rails` edges to ride on, `platforms`, `threads`, `decoys`, `limbs`. Length of a vector per frame: `len.js`, because Math.hypot makes garbage.
- **The model** is an entry under `suits` in `assets/cast/cast.json`, always `mesh` and `size`, never `file` and `bytes`. Near and far version lie in one file. Bones the hero does not have become moving parts. There is room for `W.figures.most` bones in all (40, soon 64), minus his own; the six of his fins are free too in a suit without wings. A part that is ever hidden (`X.extra(name).show = 0`) must not share a triangle with its neighbour, or that triangle stretches to the middle of the map. A part may also be placed freely (`m`, 16 numbers): Plumbline's weights fly that way, in the same draw as he does. Sockets and the ends of links are measured from the joint of their bone. The three finishes stand in the same order as in the row.
- **Key** Z, on the pad Drain held plus Burst: the ability, `W.suits.power` for the interface. `loose: true` in the ability lets him change suits while it lasts, for one that waits for a second press.
- **Open a suit** (take `wip` away) only after somebody has seen it working in a picture from the game.
- **Earning**: `earn: { count, to }` or `earn: { mission }`. Counted from the first day, also while all suits are open: perfect, beat, hush, rescued, line, wet, plunge, clean, perch, vent, run and post (each run and each post once).

## Tests
- What a suit may cost in a frame: 0.3 ms of script and 1 kB of garbage. Many lines or panes: `parts/pen.js` (fill Q, then stroke or pane), never D.seg or D.tri in a loop.
- Mantle and Tideline launch like the hero (held jump), because players start in Mantle and some places can only be reached that way. No wings of light in either.
- `SUIT=mantle ONLY=change,move,blows,fight,sloppy node test/sim.mjs suits`: changing 200 times without leaks, movement in numbers, every own blow, garbage per frame, a fight against five for a good player, and three for one who parries every other blow.
- `ONLY=lattice PART=cross,mission node test/sim.mjs suits_b`: a way across the ward and mission 1 from start to end.
