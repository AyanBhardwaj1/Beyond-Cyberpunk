<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/banner.svg"><img src="docs/anim/banner.svg" alt="Beyond: Cyberpunk. The rooftops of Lantern Ward at night, in the rain, with neon signs. An open city at night. Light is your fuel, and darkness is your cover." width="100%"></picture></p>

**Beyond: Cyberpunk** is an original third-person open-city action game that runs in a browser tab. No download, no game engine, no plugins: the renderer, animation, physics, enemies and music are all written from scratch in plain JavaScript and WebGL2.

You are **Reid Calloway**, a night-shift flying rescue medic. A tower came down, the company that owned it buried the report and shut the rescue programme, and Reid kept the suit. On the street they call him **Blackline**.

<img src="docs/images/blackline.webp" alt="Reid in the suit Blackline glides over a canal in orange daylight, twelve blades of light spread from his back" width="100%">

<p align="center"><em>Blackline over the canal. A picture from the running game.</em></p>

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/clips/launch_still.webp"><source media="(max-width: 700px)" srcset="docs/clips/launch_small.webp"><img src="docs/clips/launch.webp" alt="Clip from the running game: Blackline gathers light in a street at night, shoots up between the houses, opens twelve blades of light and glides down the canal" width="100%"></picture>

<p align="center"><em>Hold jump, let go, open the wings. This and every other clip on this page was filmed in the running game.</em></p>

**On this page:** [The game](#the-game) · [Play it](#play-it) · [How it works](#how-it-works) · [New moves](#fifteen-new-blows) · [The first two gangs](#the-first-two-gangs) · [Speed](#speed-before-and-after) · [Find your way around the code](#find-your-way-around-the-code) · [Where it stands](#where-it-stands) · [The office next door](#the-office-next-door)

## The game

### Light is fuel

Everything runs on one resource, **Lumen**.

- **Take it.** Skim past signs and lamps to charge up.
- **Spend it.** Launch off a street, dash, burst, use your suit's power.
- **Drain it.** Empty a block's signs and the block really goes dark. You can hide there, but enemies switch on torches and get nervous.

### What is in it

| | |
|---|---|
| **Movement** | Run, climb, wall-run and swing on a line of light, and then one of four ways to get around: a cape, wings, your own feet, or thrusters that simply fly. There is also a flying skiff, the Lark. |
| **Combat** | Strikes, bursts, throws, parries and finishers. The Choir, a gang that shares one nervous system, attacks in rhythm, so you fight on the beat. |
| **Fighting styles** | [Six](#combat-on-the-beat), chosen apart from the suit: street, boxing, Muay Thai, karate, Wing Chun and wrestling. Each has its own stance, blows and finishers, and since build 20 [fifteen more blows](#fifteen-new-blows) between them. |
| **Enemies** | The Choir's blades, brutes and lanterns, and five machines that were all built to help somebody: the Warden, the Mule, the Needle, the Cradle and the Conductor. The first two [street gangs](#the-first-two-gangs) have arrived too: the Scuffler of Loose Change, and the Gate of the Tollmen, who carries a lift door for a shield. 24 more kinds are being built and are not in the game yet. |
| **Gadgets** | [Eleven](#eleven-gadgets), from quick bolts of light to a laser on the forearm and three darts that find their own way. They run on Lumen. |
| **Free roam** | Walk the city at any hour and in any weather. Let the clock stand still, or let a whole day pass in 24 minutes. A radar shows robberies, getaways, hostages, gang fights, duels and boss hunts nearby, sixteen kinds of event in all. |
| **Loadout** | One page for suit, fighting style and gadgets. Reid stands beside it and wears or does what you are looking at. Press `L` on the title, in the pause menu or while you walk. |
| **Suits** | [Twenty](#the-twenty-suits), all open from the start. Each has its own way of moving, its own blows and its own power. Up to eight sit on the quick pick on `H`. |

### The twenty suits

<img src="docs/images/suits.webp" alt="Twenty pictures from the running game by daylight, one for each suit, all from behind: Mantle, Ashen, Eavesdrop, Portcullis, Tideline, Stormcoat, Blackline, Curfew, Overcast, Longwatch, Quickstep, Rime, Ironwake, Nightglass, Plumbline, Murmur, First Night, Soot, Pilot Light and Kiln" width="100%">

<p align="center"><em>All twenty, from the running game: same street, same hour, same camera.</em></p>

A suit is a style, never an upgrade. Six get around by cape and line, three have wings, nine trust the line and their own feet, and two fly on thrusters.

| Suit | How he gets around | His own power | His gadgets |
|---|---|---|---|
| **Cape and line** | | | |
| **Mantle**<br><em>Falls like a door. Hits like one too.</em> | The steepest dive and the most speed out of it, climbs walls by hand | Bulwark: the cape closes round him, takes everything and gives it back at once | As they are |
| **Ashen**<br><em>Nobody hears him land.</em> | Fast and silent on foot, hangs on walls, a short glide on his coat tails | Ember pins: they stick, they ring to draw a guard, they burst to dazzle him | Blaster: quiet bolts |
| **Eavesdrop**<br><em>He knew before you said it.</em> | A quick line, tight turns on a split cape, almost silent landings | Listen: he hears all through walls, and who has not seen him falls at once | Blaster: quiet bolts |
| **Portcullis**<br><em>Nobody gets past. Everybody gets home.</em> | A steep, heavy cape, and a dash on the ground that runs people over | Gate: a wall of light stops the Choir and their shots, then falls on them | Launcher: threads |
| **Tideline**<br><em>Never touches the ground if there is a wall.</em> | Longest swings, a second jump off every wall, vaults that gain speed | Undertow: the line sweeps a circle and pulls everybody in it off their feet | As they are |
| **Stormcoat**<br><em>Bad weather, on purpose.</em> | Glides on his coat; rising air and rain carry him further than anybody | Plants a rod where he looks and calls the lightning down on it | Launcher: bright heads |
| **Wings** | | | |
| **Blackline**<br><em>What is left when the lamps go out.</em> | Height from nothing: launches, glides, climbs on twelve blades of light | Fan: all twelve blades shoot out round him and come back | Laser: full circle |
| **Curfew**<br><em>When he comes, the street goes dark.</em> | Two stiff wings that sink slowly and climb on beats of light | Lights out: every lamp near him dies, and in the dark nobody finds him | Launcher: bright heads |
| **Overcast**<br><em>You will remember the weather, not him.</em> | Long narrow wings: far and fast, and they climb on beats of light | Whiteout: a cloud comes down. All in it are blind, and he still sees them | Blaster: cold bolts |
| **Line and feet** | | | |
| **Longwatch**<br><em>One look, five answers.</em> | A line from perch to perch, up to 120 m away | Marks five and resolves them in one breath | Blaster: quiet bolts |
| **Quickstep**<br><em>Stopping is the only mistake.</em> | On wheels: rides rails, kerbs, parapets and the tram beam | Never-ending line: speed builds flow, flow builds speed | Blaster: scatter |
| **Rime**<br><em>The rain does what he says.</em> | Skates on ice he makes himself, even across the canal | Freezes the rain over a square | Blaster: cold bolts |
| **Ironwake**<br><em>Built to lift trams off people.</em> | Hold jump and let go: a leap that shakes the street where he lands | Ram: tears cover loose and carries it before him | Blaster: slow heavy bolts |
| **Nightglass**<br><em>Never where you hit.</em> | Short dashes, cheap and close together; each leaves his image standing | Three standing reflections that fight one blow each | Blaster: scatter |
| **Plumbline**<br><em>Down is a matter of opinion.</em> | A wall is a floor to him: up it and along it, for as long as he likes | Turns the down of a small room | Blaster: slow heavy bolts |
| **Murmur**<br><em>He is never alone.</em> | Hold jump in the air and the swarm carries him, slowly and far | The swarm takes a shape: hand, wall, wave | Blaster: scatter |
| **First Night**<br><em>Overalls, a rope and no plan. How it began.</em> | Runs, climbs and jumps; his rope is short and costs no light | Whatever lies around breaks better in his hands | As they are |
| **Soot**<br><em>Something was here a moment ago.</em> | Every dash leaves a cloud, and a dash at a cloud is a step through it | Nobody home: fills a block with smoke, and only he sees in it | Blaster: quiet bolts |
| **Thrusters** | | | |
| **Pilot Light**<br><em>Always on. Never still.</em> | Flies wherever he looks, turns on a coin | Overburn: three seconds straight through everything in the way | Blaster: scatter |
| **Kiln**<br><em>Heavy things can fly. Ask him.</em> | Flies under full armour, lands hard and slides | Open door: both forearms open and one ray comes out, swept wherever he looks | Laser: full circle |

Some suits load a gadget with something else:

- **Blaster.** *Quiet bolts:* Nobody hears them. People who have not noticed you fall asleep, all but the biggest. *Cold bolts:* Whoever is hit stands stiff for a moment, after a charged shot for three seconds. The biggest half as long, machines never. *Scatter:* Five short bolts in a fan. Strong up close, nothing beyond nine metres. *Slow heavy bolts:* Less than half as many bolts, but each one pushes them back.
- **Launcher.** *Threads:* The darts pull threads behind them and tie people up for two and a half seconds. *Bright heads:* They burst into light. Whoever stands close by sees nothing for two seconds.
- **Laser.** *Full circle:* The line runs once all the way round you and hits everybody within nine metres.

<img src="docs/images/loadout.webp" alt="The Loadout page: Reid stands in Blackline on the left, and beside him are the list of suits, the fighting styles, the gadgets and what the suit can do" width="100%">

<p align="center"><em>The Loadout. Press <code>L</code>, pick a suit, a way of fighting and your gadgets, and see him wear it.</em></p>

### Eleven gadgets

Four of them sit on the keys `1` to `4`, and you choose which on the Loadout page. The others follow on `5` to `9`, `0` and `-`. In the story you earn the lure, the snare, the listener, the kite and the prism one night at a time. In free roam you have all of them.

| Gadget | What it does | Lumen |
|---|---|---|
| **Blaster** | Quick bolts of light from the plates of his forearm. Hold for one heavy shot that breaks a guard | 4 |
| **Laser** | One line of light, swept chest high over everybody in front of him, up to 13 m. Hold, and it stays on and follows your eyes for up to 1.3 seconds, which costs more light. It goes through people, not through walls | 12 |
| **Launcher** | Three darts from the wrist leave in a fan and find whoever you look at. Hold the key and look at somebody else while they fly, and they change their minds with you | 14 |
| **Lure** | A walking light in your shape. They go for it instead of you | 14 |
| **Snare** | A cable of light. Trips a runner, hoists a sleeper, carries you | 12 |
| **Kite** | A palm-sized flyer. Scouts, carries the lure, jams a lantern | 10 |
| **Prism** | A held pane that bends their light and sends it back | 4 |
| **Fade** | Light bends round you for 8 seconds. Rain and haste betray you | 28 |
| **Shards** | Discs of hard light that bounce. Hold to mark up to three | 9 |
| **Side burst** | A burst from the belt: jump again, sprint on walls, slam | 9 |
| **Listener** | A bead on a wall. Hear and see a room from afar | 8 |

**Overdrive** is not paid with light. Clean play earns it: a parry, a takedown without a fight, a long chain of lamps. Then hold `G` and press `X`: for up to twelve seconds dashes are free, and whoever he dashes past is swept aside.

### Nine missions

Teo, a dry and very tired dispatcher, is in your ear for all of them.

| | Mission | What they tell you |
|---|---|---|
| 1 | **First Call** | Reid Calloway. Flying medic. The last one. |
| 2 | **Counting In** | Thimble Court. One clerk. No lights. |
| 3 | **Light Feet** | Something of Reid's is leaving over the roofs. |
| 4 | **Market Time** | There is a clock with feet under the market lights. |
| 5 | **Where It Comes From** | Three small boxes. One large one. Follow the beat home. |
| 6 | **Knocking** | The arcades flood at ten past. There are people in them. |
| 7 | **Teo Goes Out** | Two hundred metres. He has done harder things. He cannot think of one. |
| 8 | **The Last Good Order** | A crane is only as kind as whoever is giving the orders. |
| 9 | **Nine** | He has one floor left to climb. |

<table>
  <tr>
    <td width="50%"><img src="docs/images/market.webp" alt="The night market in the rain, with stalls, lanterns and passers-by under umbrellas"></td>
    <td width="50%"><img src="docs/images/street.webp" alt="A wet stone street in Lantern Ward with lit windows and signs"></td>
  </tr>
</table>

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/clips/market_still.webp"><source media="(max-width: 700px)" srcset="docs/clips/market_small.webp"><img src="docs/clips/market.webp" alt="Clip from the running game: a walk down the aisle of the market in the late afternoon, with stalls on both sides and people shopping and talking" width="100%"></picture>

<p align="center"><em>The market at five in the afternoon. Everybody in it has somewhere to be.</em></p>

## Play it

You need a desktop browser with WebGL2 and Python 3 for a small local server.

```bash
git clone https://github.com/AyanBhardwaj1/GameCreate.git
cd GameCreate/game
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Gamepads work too.

| Key | Action | Key | Action |
|---|---|---|---|
| `W` `A` `S` `D` | Move | `J` or left click | Strike |
| `Space` | Jump. Hold to launch, to glide or, with thrusters, to take off | `K` or right click | Burst of light |
| `Shift` | Dash | `L` or `F` | Parry |
| `Q` | Tether | `R` | Drain light |
| `C` | Crouch | `V` | Sense |
| `H` | Change suit | `Z` | Suit power |
| `Tab` | Map | `B` | Call the skiff |
| `E` | Use. In a long flow: the finisher for a whole group | `L` | Loadout: suit, fighting style and gadgets |
| `Esc` | Pause | `1` to `4` | Your four gadgets: hold to aim, let go to use |

`L` opens the Loadout from the title and the pause menu. While you walk it does so too, as long as you strike with the mouse. If you fight on keys alone, or somebody is attacking you, it stays the parry.

## How it works

This is the long part, for people who like to know. Every section links to the file it talks about. The numbers are constants from the code or counts made from the game's own files, unless it says otherwise. Code excerpts are copied from the source and only wrapped or shortened.

| The ward in numbers | |
|---|---|
| Size | 410 × 410 m, 46 blocks. You can go on to a sea wall that runs round everything, 472 × 472 m |
| Solid boxes to stand on, run along and bump into | 11,277 |
| Lamps and signs, each with its own charge | 2,687 |
| Places to perch | 1,243 |
| Points that know how bright the air is | 52,215, one every 7 m |
| Cells the ward is cut into | 28 × 28, each 17.5 m wide and in 4 layers |
| Packages the game depends on | 0 |

Contents: [one picture](#one-picture-from-key-to-screen) · [the city](#drawing-a-city) · [windows](#a-room-behind-every-window) · [light](#light-that-can-be-taken-away) · [wet streets](#wet-streets-and-haze) · [day](#a-day-laid-over-the-night) · [smoothing and size](#a-picture-that-finds-its-own-size) · [movement](#movement) · [animation](#animation) · [figures](#people-near-and-far) · [combat](#combat-on-the-beat) · [the nerve](#one-nerve-for-the-whole-gang) · [the street](#a-busy-street-for-little-money) · [sound](#sound-from-nothing) · [free roam](#free-roam) · [testing](#a-player-made-of-code)

### One picture, from key to screen

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/frame.svg"><img src="docs/anim/frame.svg" alt="Animated diagram: the nine stops of one picture, from the simulation step through city, people, light, reflections, history and bloom to the final grade, and what each one adds to a street" width="100%"></picture>

The game always moves in steps of 1/60 s, up to four of them for one picture. Each step runs in a fixed order: input, city, people, enemies, hero, combat, story, effects, light, camera, sound. Then one picture is drawn. A fixed step means that a jump is the same height on every machine, and that a test can play the game without a screen and get the same game.

The loop fits into [about seventy lines](game/src/main.js). Systems never import each other. They hang on one object, `W`, and talk through two functions:

```js
W.on('beat', fn)          // listen
W.emit('beat', data)      // tell everybody, now, in order
```

Large parts such as the skiff, the story or the crowd are loaded one by one. One that fails to start is left out, says so in the console, and the rest of the game goes on. The same holds for a part that breaks while you play.

| Pass | What happens | What it costs |
|---|---|---|
| Send | Everybody who has something for the graphics chip sends it *before* the picture begins | At most 224 kB of city a picture |
| City, people, light | Drawn into one picture of half floats, near to far, so hidden walls cost no light | One draw call for many pieces, where the browser has multi-draw |
| Mirrors and haze | Traced and gathered at a third of the width and height, then laid on together | 10 steps a ray, one full-size pass |
| History | Mixes in what earlier pictures already know | 11 texture reads a pixel |
| Bloom | Four steps down from a quarter of the size | 1.9 |
| Grade | Exposure from 48 samples, film curve, sharpening, grain | 7 |

<details>
<summary><b>Deeper:</b> why nothing is uploaded in the middle of a picture, and other quiet rules</summary>

- Chips that draw in tiles have to put the picture down and pick it up again when data arrives half way. So the loop has a `prepare` phase for all modules, and only then `post.begin()`.
- Every change of render target on such a chip loads and stores the whole image. Each pass that covers everything says first that the old content is not needed, with `invalidateFramebuffer`.
- Every shader program draws once behind the loading screen ([`warm.js`](game/src/engine/warm.js)). Browsers finish compiling at the first draw, and that would otherwise be a hitch in play.
- Garbage is a budget too. V8 turns a decimal number into an object on the heap when it is handed to a function it does not inline, or stored in an object whose shape it does not know. Hot code passes places in typed arrays, and every collision box has the same fields in the same order ([`solid.js`](game/src/engine/solid.js)). Differently shaped boxes were a third of all garbage in a fight.
- Screens with 120 pictures a second get every second one. Screens that do not fit 1/60, such as 75, 90 and 144 Hz, get steps of their own length, always the same, so nothing has to be guessed between two of them.

</details>

### Drawing a city

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/cells.svg"><img src="docs/anim/cells.svg" alt="Animated diagram: a map of the ward from above. From the street most cells in view are hidden by houses and are not drawn. From above the roofs all of them are" width="100%"></picture>

The ward is stored as instances: a wall here, a window there, one of 85 kit pieces turned and coloured. It takes two forms in memory.

1. **A light version of everything**, one merged mesh that stands ready from the start.
2. **Full detail close by.** Cells nearer than 40 m are stamped into vertices while you move, up to a time budget of 1.5 ms a picture, and given back beyond 52 m. The pool they go into is made once and never grows.

What the houses hide is never sent. That is not worked out while you play. [`city_seen.mjs`](game/tools/city_seen.mjs) asks beforehand, for every cell you can stand in and eight heights of the eye, from how high up each part of the ward shows over the roofs. Every rounding goes to the side of "seen". In play the answer is one byte in a table. The numbers in the drawing come from that table.

<details>
<summary><b>Deeper:</b> one vertex in 32 bytes</summary>

[`stamp.js`](game/src/city/stamp.js) unpacks instances into this layout:

| Bytes | Content |
|---|---|
| 0–11 | Position, three floats |
| 12–15 | Normal, and how open the corner is to the sky, four signed bytes |
| 16–19 | Texture coordinates, two 16-bit numbers |
| 20–23 | Light map coordinates, two 16-bit numbers |
| 24–27 | Colour and material, four bytes |
| 28–31 | Which lamp or block owns it, and which light chart it uses |

The owner is what makes draining cheap. A glowing sign knows its lamp and a window knows its block, so darkness is a change in a small table and no vertex moves.

Near cells are drawn in rings of 45, 85, 150 and 260 m, near ones first, so the depth test throws away most of what is behind. Street clutter ends at 95 m.

</details>

### A room behind every window

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/window.svg"><img src="docs/anim/window.svg" alt="Animated diagram: as you walk past a window, the flat picture of a room behind it moves a little against the frame" width="100%"></picture>

64 rooms are painted once into one texture while the game loads. A window picks one. The picture sits a little behind the glass, so it has to shift as you walk by, and that is one line in the shader ([`smooth.js`](game/src/city/smooth.js)):

```glsl
vec2 t = .5 + (uv-.5)*.90 - clamp(vec2(dot(V,T), dot(V,B)) / max(nv,.2), -1.2, 1.2)*.05;
```

`V` points to the eye, `T` and `B` lie along the window, `nv` says how squarely you look at it. There is no room, no geometry and one texture read.

### Light that can be taken away

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/drain.svg"><img src="docs/anim/drain.svg" alt="Animated diagram: Lumen fills up while the lamps of a block go out one after another, the windows follow, guards switch on torches and see less far" width="100%"></picture>

Soft light in games is often baked, and baked light cannot be switched off. Here it can.

[`city_bake.py`](game/tools/city_bake.py) contains a small ray tracer in C. It follows light straight and over two bounces, and it keeps two kinds apart. Sky and moon go into one layer. Lamp light is stored **per block**: every patch of wall remembers its strongest blocks in slots. At run time each slot is multiplied by the power its block has right now. Drain a block and its lamps go, and so does the light they threw on the house across the street.

- Holding drain takes .62 of a charge a second, the nearest lamps first. A whole block takes about 4 seconds and gives 46 Lumen.
- A block counts as dark below .15 of its light and as lit again above .45. The gap keeps it from flickering between the two.
- Lamps recover on their own, .016 a second.
- People and enemies take their light from a grid of 59 × 59 × 15 points, so they go dark with the block.

### Wet streets and haze

A wet surface asks for a mirror by writing `alpha = 1 - mirror`. Nothing else is needed: people and effects write 1 and stay dry. Reflections are then traced through the finished picture at a third of its size, ten steps a ray, longer the farther it goes. Where the ray leaves the picture it falls back on a painted sky and the signs nearby. Puddles come from noise, and raindrops draw rings in them ([`wet.js`](game/src/render/wet.js)).

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/clips/rain_still.webp"><source media="(max-width: 700px)" srcset="docs/clips/rain_small.webp"><img src="docs/clips/rain.webp" alt="Clip from the running game: rain on a stone street at night. Lamps and signs are mirrored in the wet ground, and drops draw rings in the puddles" width="100%"></picture>

<p align="center"><em>The same mirror at work: rain, half past ten at night.</em></p>

The haze has layers: clear air in the street, a band between about 45 and 70 m that is lit from below, cold air above it, low cloud from about 200 m. How much haze lies between two heights has an exact formula, so nothing has to march through it ([`haze.js`](game/src/render/haze.js)).

### A day laid over the night

The ward is baked as a night. In free roam the day is laid over it. Switched off, every surface is exactly the night again, and the missions always play at night.

[`hours.js`](game/src/roam/hours.js) is one table. It says for a handful of hours what the sun, the sky, the horizon and the haze look like, how much of the electric light is still seen, how many windows are lit and how far the eye opens. Everything between two hours is blended.

- **The sky** keeps the shapes it was baked with, so a courtyard stays darker than a square. It only takes the colour of the hour.
- **The sun** has one shadow map for the whole ward, 2,048 points wide. It is drawn again only when the sun has moved a step, one part in each picture, and takes the place of the old one when it is complete. Reading it costs four texture reads a pixel ([`sun.js`](game/src/render/sun.js)).
- **Hiding and fuel** change as well. By day no street is dark. In return the sun slowly fills the suit, up to 70 of 100, wherever it reaches him ([`roam.js`](game/src/roam/roam.js)).

### A picture that finds its own size

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/pace.svg"><img src="docs/anim/pace.svg" alt="Animated diagram: when pictures take too long, the size drops at once to what fits, and it climbs back one step at a time after calm seconds" width="100%"></picture>

There is a ladder of picture sizes, from .35 to 1.2 million pixels, each with a tier of effects. All of them are built behind the loading screen, so a change costs nothing in play ([`pace.js`](game/src/engine/pace.js)).

- Four clearly late pictures in a row, or too slow on average for about .4 s: straight to the size that fits, by the measured ratio.
- Twenty calm seconds, ten on the lowest step: one step up. A step that fails is not tried again for a minute, then two, then four, up to ten.
- If a smaller picture does not help, pixels were not the problem, and the sharpness is given back.

Smaller pictures stay calm because of the history. The camera moves by less than a pixel each time, in a pattern of eight, and [`post.js`](game/src/engine/post.js) keeps 93 % of what it already knew about a point. When the city is drawn smaller than the window, the pattern has sixteen places and the picture is gathered at the full size: after sixteen pictures every pixel has had a sample of its own, and what stands still is sharp again. What it knew is pulled into the range of colours around that pixel today, so a lamp that has gone out does not leave a ghost.

<details>
<summary><b>Deeper:</b> texture reads for each pixel, by tier</summary>

Counted in the shaders, not measured.

| Tier | History | Bloom | Grade | Soft corner shadows | Together |
|---|---|---|---|---|---|
| 0 and 1 | 11 | 1.9 | 7 | off | 20 |
| 2 | 20 | 1.9 | 7 | 7, four looks at a quarter of the size | 36 |
| 3, only when you ask for "sharp" | 20 | 7.3 | 7 | 13, eight looks at half size | 47 |

The city's own surfaces went the same way. Five baked light maps became two sheets, which are laid out again one block a picture when lamps change. At night a wall now needs five texture reads at most, where it used to need fifteen to twenty-four. By day the shadow of the sun comes on top.

</details>

### Movement

Every suit runs, climbs, swings on the line and dashes. What it does about height is one of four things, and [`list.js`](game/src/suits/list.js) says which with one word:

| | Cape and line | Wings | Line and feet | Thrusters |
|---|---|---|---|---|
| **Up from the street** | The line pulls him to an edge up to 78 m away, at up to 42 m/s, and throws him up past it at 19 m/s, 22 with jump held | Launch: hold jump for .46 to 1.15 s, leave the street at 17 to 30 m/s | The same launch, lower: 21 to 24 m/s at most | Hold jump for .22 s and he takes off |
| **In the air** | The cape opens by itself at the top. Dive, pull up, throw the line again | Glides, and a beat of light gives 6.8 m/s upwards | Swings, falls, catches the next wall | Goes anywhere, stops anywhere |
| **What it costs** | The line to an edge is free | 12 to 26 Lumen a launch, 9 a beat | 12 to 26 Lumen a launch, less for Ironwake and First Night | .35 Lumen a second to hover, .85 to 1.8 in flight |

Everybody can hold the line and swing on it. A tap pulls a suit without a cape to an edge as well, but only from 52 m, at 34 m/s and for 5 Lumen.

The numbers are the common ones from [`tune.js`](game/src/hero/tune.js). A suit is a short list of factors on top of them. Tideline is the exception among the capes: he has nothing to glide on. He lives on a swing line of 54 m, where the other five have 30 to 36 m.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/flight.svg"><img src="docs/anim/flight.svg" alt="Animated diagram: a figure launches from a street, glides, dives, skims three lamps, swings on a tether and lands on a roof, while a chart shows height and speed trading places" width="100%"></picture>

Gliding obeys one law: **lift acts across the direction of travel**. It can bend a path, and it can never add energy. After each step the speed is not guessed but settled, from how far the body really moved up or down and what drag took ([`flight.js`](game/src/hero/flight.js)):

```js
// speed after a frame in which he really moved `dy` upwards: exact bookkeeping, so no energy appears
export const settle = (F, V, dy, dt, thrust = 0) => {
  const e = V*V - 2*A.g*dy - 2*F.drag*V*dt;
  F.speed = Math.sqrt(Math.max(1, e)) + thrust;
  return F.speed;
};
```

So a dive is a loan, and pulling up pays it back. New energy has a price in light: a launch, a beat, or a lamp that you pass within 3.1 m at 9 m/s or more. That one gives 7 Lumen and a push, and 14 % more for each lamp in a row. Below about 12 m/s Blackline stalls, Mantle already at 13, and the nose drops by itself until there is air to carry him again. The path in the drawing was computed with the game's own flight code and Blackline's numbers.

#### Thrusters

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/thrust.svg"><img src="docs/anim/thrust.svg" alt="Animated diagram: Pilot Light and Kiln get the same key presses. Both take off, hang in the air, fly, boost, brake and land. Pilot Light stops within about 12 metres, Kiln needs about 41. A chart shows their speed over time" width="100%"></picture>

Pilot Light and Kiln do not glide. Four nozzles, two at the shoulder blades and two at the hips, carry them wherever you look, and their hands stay free ([`thrust.js`](game/src/hero/thrust.js)). Fly past a lamp slowly and it fills the rig. With an empty rig there is no boost, but nobody falls out of the sky.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/clips/takeoff_still.webp"><source media="(max-width: 700px)" srcset="docs/clips/takeoff_small.webp"><img src="docs/clips/takeoff.webp" alt="Clip from the running game: Pilot Light rises from a street on blue flames, hangs in the air for a moment and shoots off over the roofs" width="100%"></picture>

<p align="center"><em>Pilot Light takes off, stops in the air and goes.</em></p>

| | Pilot Light | Kiln |
|---|---|---|
| Straight up | 13 m/s | 22 m/s |
| Forward, after a while | 34 m/s | 33 m/s |
| Boost, on `Shift` | 48 m/s | 60 m/s |
| Turning in flight | 4.4 radians a second | 2.1 |
| How far the boost still carries him when you let go | about 12 m | about 41 m |

- **The nozzles lean before the body does.** They point against the force he needs next, not against the speed he has. So you see a turn coming a moment before he makes it.
- **Walls push back softly.** For each metre that is left he may have 3.4 m/s towards the wall, and what is taken there he keeps along it. So he brushes past a corner instead of sticking to it.
- **`A` or `D` twice** is a barrel roll, and for .34 s nothing touches him.
- **`C` near a floor** lands him feet first: into a run if you hold a direction, over the shoulder out of a boost, otherwise into a slide of two to three metres with one hand trailing.
- **A boost into somebody** is a full blow. Into a row of them each one gets less.

The drawing is no sketch. A script pressed the same keys for both suits in the simulator, and this is where they went.

#### Climbing

Climbing works with probes. Rays look for the wall in front, its top edge, and room to stand above it. A ledge can be caught 2.62 m up. The hands then get a place on that edge, and the body follows them.

### Animation

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/inertia.svg"><img src="docs/anim/inertia.svg" alt="Animated diagram: a knee angle over time. A cross-fade mixes two clips and wobbles, the game's way plays the new clip at once and lets only the difference die away" width="100%"></picture>

The usual way to change from one clip to another is to play both and fade. Feet slide and knees go soft, because the average of two good poses is often a bad one. [`joints.js`](game/src/motion/joints.js) never mixes. The new clip plays at once. What is kept is the *difference* to the pose on screen, and the speed every joint had, and both die away on a critically damped spring:

```js
const y = rate[i], e = exp(-y*real);
for (let c = r; c < r+3; c++) {
  const j = v[c]+x[c]*y;
  x[c] = e*(x[c]+j*real); v[c] = e*(v[c]-j*y*real);
}
```

Most changes take .075 to .24 s, a hit .045 s. Strides follow the distance covered, not the clock. A foot that touches the ground and moves slower than 1.6 m/s carries weight, so it is nailed there. It is lifted and set down again once the clip wants it more than .17 m away.

Weight comes on top, on small springs of its own. When he lands, half of his falling speed runs on into the legs. On the line he hangs from one hand: where it pulls hardest he draws knees and belly together, on the way out he gets long again, and when he lets go he stays stretched for .3 s before he gathers himself ([`swing.js`](game/src/motion/swing.js)).

### Twenty suits you can tell apart

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/clips/suits_night_still.webp"><source media="(max-width: 700px)" srcset="docs/clips/suits_night_small.webp"><img src="docs/clips/suits_night.webp" alt="Animation: the twenty suits, five at a time, seen from behind while the street turns from day into night" width="100%"></picture>

<p align="center"><em>Five at a time, from noon to night. Same street, same camera.</em></p>

You look at his back for the whole game, so the back is where a suit has to be itself. Each one has a shape of its own, colours of its own, and at most one thing that glows.

| | You know him by |
|---|---|
| **Mantle** | A fire blanket with pale stripes over one shoulder |
| **Ashen** | A pale grey coat with an orange seam |
| **Eavesdrop** | An olive cape, split up to the shoulders, and a listening dish at one ear |
| **Portcullis** | A square hood and a stiff grey cape |
| **Tideline** | Sea green with a yoke in the colour of rope |
| **Stormcoat** | Brown oilskin, a row of insulators down the spine and a ringed hat |
| **Blackline** | Black, slate and grey canvas, pale rescue bands and his call number, 41 |
| **Curfew** | Two brass shutters with a gap between them |
| **Overcast** | Three greys that never quite line up |
| **Longwatch** | A short grey coat with a hood and red seams |
| **Quickstep** | Violet with a cream band across the back |
| **Rime** | Cold grey, a cooling pack and shards of ice on one shoulder |
| **Ironwake** | Dark red, pipes over the shoulders and hands made for lifting |
| **Nightglass** | Facets of glass: bronze by day, black by night |
| **Plumbline** | Blue, a brass spine and six small weights at the belt that glow |
| **Murmur** | A swarm of small lights that rests on one side |
| **First Night** | Green overalls with a rope across the back |
| **Soot** | A ragged coat in layers, the colour of ash |
| **Pilot Light** | Blue with an orange yoke |
| **Kiln** | Dark plates and pale firebricks behind the neck |

The light of the street at night is blue. It eats red and brown, and a coat that looks right in the Loadout can be a black hole outside. That happened to Mantle and Ashen. So a script puts on every suit, walks to the same spot at the same hour, and measures the back in the finished picture ([`cape_night.js`](game/test/scenarios/cape_night.js)). A cape or a long coat below 24 of 255 fails. Eavesdrop, the darkest cape, sits right on that line.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/backs.svg"><img src="docs/anim/backs.svg" alt="Animated chart. A bar for each of the twenty suits: the measured brightness of his back in a street at night, on a scale from 0 to 255. A line marks 24, the least a cape or a long coat may have. Mantle had 19 and Ashen 23 before they were changed; now every cape and coat is at the line or past it. Each bar has the colour that was measured." width="100%"></picture>

Two more scripts watch over the wardrobe. [`colours.js`](game/test/scenarios/colours.js) changes the hour, the mode and the suit, 250 checks in all, and wants every suit to keep its own colours. [`stage_pose.js`](game/test/scenarios/stage_pose.js) stands all twenty on the Loadout stage and looks for a number that is not a number: one missing value once made four suits invisible there.

### People near and far

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/levels.svg"><img src="docs/anim/levels.svg" alt="Animated diagram: the same enemy with 11,900, 5,600, 2,400 and 600 triangles. How tall he is in the picture decides which one is drawn" width="100%"></picture>

What counts is not how far away somebody is, but how tall in the picture. The coarser meshes are only new index lists over the same points, so there is nothing to bake again. [`lod.mjs`](game/tools/lod.mjs) finds them by collapsing one edge after another, the one that changes the surface least first. The drawing shows a real enemy from the game at its four levels.

### Combat on the beat

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/beat.svg"><img src="docs/anim/beat.svg" alt="Animated diagram: three attacks on a shared pulse. Each warning is stretched until the blow lands on a beat, with the windows for striking and parrying" width="100%"></picture>

The Choir shares one pulse. An attack is a row of data with a shortest warning, and [`choir.js`](game/src/combat/choir.js) stretches that warning until the blow lands on a beat:

```js
while (C.beatIn(n) < m.windup && n < 12) n++;   // the first beat far enough away
```

At most two ever land on the same beat. The light on the attacker says what to do: **cyan** can be parried, **pale gold** only with perfect timing, **coral** has to be avoided.

| Window | Length |
|---|---|
| Strike on the beat | .125 s either side |
| Parry | .28 s |
| Perfect parry | .105 s |
| Finishers | after 8 and 16 blows in an unbroken flow |

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/clips/fight_still.webp"><source media="(max-width: 700px)" srcset="docs/clips/fight_small.webp"><img src="docs/clips/fight.webp" alt="Clip from the running game: Reid fights a group of the Choir in Muay Thai, with elbows, knees and shins, and ends it with a finisher" width="100%"></picture>

<p align="center"><em>Muay Thai against a group of the Choir, played by a script, with the finisher that ends a long flow.</em></p>

A fighting style is one file: a stance, a chain of light blows, the heavy one, the answer to a parry, two finishers, and the poses for all of them ([`styles.js`](game/src/combat/styles.js)). Every pose lists only what differs from the stance. The suit adds its weight and its power on top, so style and suit can be chosen apart.

| Style | How it looks | Good at | Bad at |
|---|---|---|---|
| **Street** | Open hands, turns and trips | A little of everything, and throwing one into another | Nothing it does is the best of its kind |
| **Boxing** | Hands high, feet light | Short, clean punches that come faster than they can answer | No kicks and no throws, so a crowd has to be worked one by one |
| **Muay Thai** | Elbows, knees and shins from close up | The hardest light blows. Whoever is hit stays stunned | Short reach: he has to stand right in front of them |
| **Karate** | A long low stance, one fist in front and one at the hip. Few blows, every one of them whole | Long reach and hard single blows. One of them can end it | Slower than the others: whoever misses stands there |
| **Wing Chun** | Upright and very near, always up the middle. One hand holds their arm, the other one is already there | The most blows in a second, and the best answer to a parry. Made for one or two of them | One blow alone does little, and the heavy ones hardly feel it |
| **Wrestling** | Low, wide, hands open. He gets hold of somebody, and then they go where he wants | The hardest single blows, and one of them thrown takes the next one along | Slow hands, and while he holds somebody the others can hit him |

#### Fifteen new blows

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/clips/moves_still.webp"><source media="(max-width: 700px)" srcset="docs/clips/moves_small.webp"><img src="docs/clips/moves.webp" alt="Six short clips from the running game at reduced speed: the low circle, off the line, led round, the hook kick, the wing and past him" width="100%"></picture>

<p align="center"><em>Six of the fifteen, slowed down so that you can see the feet.</em></p>

A string that always ends the same way gets old. So each style has a second answer: a small list called `set` says which known blow a new one takes turns with, and it comes every second time ([`more.js`](game/src/combat/styles/more.js)). You press nothing new.

```js
set: { counter: 'st_wrist', both_palms: 'st_circle' }   // Street: after a parry, and at the end of a string
```

| Style | At the end of a string | On the beat | After a parry |
|---|---|---|---|
| **Street** | Low circle: down on one foot, once round, and the long leg takes the ankles | | Over the wrist: under their arm and down along it |
| **Boxing** | The long way round: up under the ribs | Off the line: turns out of the way and hooks | Off the shoulder |
| **Muay Thai** | Change of feet | Led round: by the neck, half a circle | Under the standing leg |
| **Karate** | Hook kick | Folding screen | Under the arm: one blow, on one knee |
| **Wing Chun** | Circling step: both palms | | The wing |
| **Wrestling** | | | Past him |

Wrestling has one more that starts from a step away: Ankle.

### The first two gangs

The Choir is one nervous system. These are people, and each kind asks for another answer ([`crews`](game/src/crews)).

| | Gang | What to know |
|---|---|---|
| **Scuffler** | Loose Change | Swings too far. Step off and they fall over their own fist. When their friends go down, the rest run. |
| **Gate** | The Tollmen | A lift door for a shield. Nothing gets through from the front: go round, over, burst it, or parry the shove and it swings open. |

26 kinds and 18 mixes of them are written down in [`kinds.js`](game/src/crews/kinds.js). Two kinds are switched on, and one line decides it:

```js
const TODAY = ['scuffler', 'gate'];
```

A new kind gets its word in that list when its fight has passed its test, not earlier. At most eight of them stand at once, which keeps a gang fight cheap to draw.

### One nerve for the whole gang

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/nerve.svg"><img src="docs/anim/nerve.svg" alt="Animated diagram: one enemy sees you, a wave runs through the streets at 26 metres a second, each of the others turns when it arrives, and their pulse rises" width="100%"></picture>

There is no alarm that everybody hears at once. A feeling starts at a body, waits .1 s and then spreads at 26 m/s, up to 46 m far ([`nerve.js`](game/src/ai/nerve.js)). You can see it run down a street. Seven kinds travel: seen, heard, hurt, down, parried, calm, and a head count. The Choir counts itself every 28 beats, and somebody who does not answer is missed.

Their pulse is 72 when they are calm, 88 when wary, 104 in a fight and up to 142 at the peak. It never jumps: 4 up or 2 down with each beat at most. The fight music is locked to the same clock.

How far they see depends on the light that falls on you. In full light it is 43 m. Walking in the dark it is about 9 m, crouched and still in the dark about 4 m. A torch finds movement: hold still and it slides over you, unless it is right on top of you. At most three of them think in one picture.

### A busy street for little money

- **The people close to you** can wear and carry anything, and all of them together are two draw calls. Every coat, hat and stool is cut into pieces of 24 triangles in one texture. An instance is nothing but a piece and the person it belongs to. Limbs of far people are updated ten times a second, but they walk on in every picture ([`folk/draw.js`](game/src/folk/draw.js)).
- **The crowd beyond them**, some nineteen hundred, is simpler. On a dry day they leave their umbrellas at home. At about 100 m a passer-by is handed from one system to the other, a few triangles at a time.
- **Residents** are the same person every time you meet them.
- **Trams** need no simulation. Six of them hang under the lantern line, and where each one is follows from the clock alone. They are solid boxes that move, so you can stand on one and be carried ([`tram.js`](game/src/life/tram.js)).

### Sound from nothing

There is not a single audio file in the game. [`bank.js`](game/src/sound/bank.js) computes 132 sounds, 19 of them loops, from noise and sine waves while the game loads: 208 seconds in all, worked out away from the main thread. A footstep on a wet street is a falling tone, two short bursts of filtered noise, a thin hiss for the film of water and nine single drops.

[`music.js`](game/src/sound/music.js) is a band with rules instead of a recording. One clock and one chord are shared by seven layers, for the street, for height, for speed, for hiding, for a fight, and they come and go with what you do. One theme belongs to Reid, "the fall and the catch": down a fourth, down another fourth, and it hangs. The second time it is thrown up past where it began. The sounds are tuned to the same chord, and the warning before a blow resolves into it when the blow lands.

### Free roam

Each kind of event is a generator function: a beginning you can walk in on, a middle that goes on without you, and an end either way ([`crimes.js`](game/src/roam/crimes.js)). It is advanced one step at a time, so a robbery reads like a short story with `yield` between the sentences.

The director knows up to eight cases at once. A far one is a dozen numbers: where, what, and how long it will last without you. It turns into people when you come within 100 m, falls asleep beyond 125 m and is over beyond 165 m. At most two are alive together, and quiet stretches are part of the rhythm.

<img src="docs/images/hours.webp" alt="The same canal at dawn, morning, noon, golden hour, dusk and night" width="100%">

<p align="center"><em>One canal at six times of day, all from the running game. In free roam you choose the hour.</em></p>

### A player made of code

[`sim.mjs`](game/test/sim.mjs) runs the real `main.js`, city, hero, combat and enemies in Node, without a browser. Graphics calls go nowhere, and pictures are skipped. A small script holds the stick and plays: all nine missions from start to end, fights, climbs, free roam.

```bash
cd game
node test/check.mjs          # static checks
node test/unit.mjs           # collision and maths against brute force
node test/sim.mjs story      # the missions, played by a script
```

89 scenarios stand ready in [`test/scenarios`](game/test/scenarios). Garbage has limits as well: one test plays a fight, a run, a flight and a ride, and fails when a picture throws away more memory than [`limits.json`](game/test/limits.json) allows. The limits only ever go down. What a simulator cannot see, such as looks, sound and real WebGL, goes through a browser script that draws and saves pictures.

### Speed, before and after

<picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/anim/still/speed.svg"><img src="docs/anim/speed.svg" alt="Animated bar chart: build 15 at 100 percent, build 16 at about half, build 17 between 20 and 28 percent of the drawing time, in software drawing on our build machine, not measured on a Mac" width="100%"></picture>

Build 17 brought the same street and the same fight, seen from the same camera, down to **between 20 and 28 percent of the drawing time of build 15**. Builds 18 to 20 cost about the same, with twenty suits, two gangs and fifteen blows more on board. That is software drawing on our build machine, which is busy with other work, so a range is the honest answer. It is not measured on a Mac, and it says nothing about pictures a second.

| | Build 15 | Build 16 | Build 17 |
|---|---|---|---|
| Drawing time, street and fight | 100 % | about half | between 20 and 28 % |
| Triangles, street / fight | | 588,000 / 868,000 | 280,000 / 319,000 |
| Draw calls, street / fight | | 136 / 161 | 75 / 102 |

What changed most: what houses hide is not drawn, the ward has a light version, five light maps became two sheets, the passes after the scene read fewer textures, and figures far away are coarser.

It has a price. Houses more than about 40 m away have lost their window frames and balconies. At the starting size the scene is drawn with one sample a pixel instead of four and without soft corner shadows, and reflections of near lamps on the ground are a little grainy.

## Find your way around the code

| Folder | What is in it |
|---|---|
| [`game/src/engine`](game/src/engine) | WebGL, the passes after the scene, picture size, input, collision, maths |
| [`game/src/city`](game/src/city), [`render`](game/src/render) | The ward, light, figures, water, haze, sky |
| [`game/src/hero`](game/src/hero), [`motion`](game/src/motion) | Movement, gliding, tether, camera, animation |
| [`game/src/combat`](game/src/combat), [`ai`](game/src/ai), [`foes`](game/src/foes), [`crews`](game/src/crews) | Blows and beats, senses and the nerve, machines and bosses, street gangs |
| [`game/src/suits`](game/src/suits) | The twenty suits: what each can do, how it is worn and how it looks |
| [`game/src/folk`](game/src/folk), [`life`](game/src/life) | People, crowd, trams, boats, traffic |
| [`game/src/story`](game/src/story), [`roam`](game/src/roam), [`world`](game/src/world) | Missions, free roam, things to find |
| [`game/src/sound`](game/src/sound), [`ui`](game/src/ui) | Sound bank, music, interface |
| [`game/assets`](game/assets) | Models, textures and baked light |
| [`game/tools`](game/tools) | The scripts that make those: models, surfaces, signs, light |
| [`game/test`](game/test) | Checks, the simulator and browser tests |
| [`game/DESIGN.md`](game/DESIGN.md) | World, characters and design rules |
| [`game/ENGINE.md`](game/ENGINE.md) | How the modules fit together |

## Where it stands

The game is playable and still in development. A steady 60 fps on an M1 MacBook Air is the goal, and speed comes before everything else.

**New in build 20**

- Suits you can tell apart from behind, by day and by night. Mantle, Ashen, Blackline, Tideline, Curfew and others got new shapes or colours.
- Fifteen more blows, so that a string does not always end the same way.
- The first two street gangs.
- The key hints now fit how the suit you wear moves: one that flies tells you how to fly.
- Mission nine no longer hangs when you play it in Soot.

**Coming next, and not in the game yet**

- More gangs, each switched on when its fight is good
- Landings that hold on narrow ledges
- Reactions that show where a blow has landed
- A better face for Reid, and new outlines for Soot, Curfew and Overcast
- Finer daylight

## The office next door

<img src="docs/images/plaza.webp" alt="The plaza in front of the Agent Office tower" width="100%">

Dozens of AI agents work on this game at the same time, so I made a place to see them. **Agent Office** is a first-person 3D office where each agent sits at a desk: you can look at what is on their screen, talk to them and give them suggestions. It is its own tool, separate from the game, and I plan to use it for other projects too.

---

Everything here is original: the hero and the other characters, the city, the story, the suits, the look and the music were made for this game.
