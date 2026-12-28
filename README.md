<p align="center"><img src="docs/images/banner.webp" alt="Beyond: Cyberpunk. The rooftops of Lantern Ward at night, with neon signs and rain" width="100%"></p>

**Beyond: Cyberpunk** is an original third-person open-city action game that runs in a browser tab. No download, no game engine, no plugins: the renderer, animation, physics, enemies and music are all written from scratch in plain JavaScript and WebGL2.

You are **Reid Calloway**, a night-shift flying rescue medic. A tower came down, the company that owned it buried the report and shut the rescue programme, and Reid kept the suit. On the street they call him **Blackline**.

<table>
  <tr>
    <td width="50%"><img src="docs/images/market.webp" alt="The night market in the rain, with stalls, lanterns and passers-by under umbrellas"></td>
    <td width="50%"><img src="docs/images/street.webp" alt="A wet stone street in Lantern Ward with lit windows and signs"></td>
  </tr>
</table>

## Light is fuel

Everything runs on one resource, **Lumen**.

- **Take it.** Skim past signs and lamps to charge up.
- **Spend it.** Launch off a street, dash, burst, use your suit's power.
- **Drain it.** Empty a block's signs and the block really goes dark. You can hide there, but enemies switch on torches and get nervous.

## What is in the game

| | |
|---|---|
| **Movement** | Run, climb, wall-run, launch, swing on a tether, glide and dive between towers. There is also a flying skiff. |
| **Combat** | Strikes, bursts, throws and parries. The Choir, a gang that shares one nervous system, attacks in rhythm, so you fight on the beat. |
| **Enemies** | The Choir's blades, brutes and lanterns, and machines and bosses such as the Warden, the Mule and the Cradle. 26 more kinds, from street thugs to blade masters and drone pilots, are being built and are not in the game yet. |
| **Story** | Nine missions, with Teo, a dry and very tired dispatcher, in your ear. |
| **Free roam** | Walk the city by night, in any weather. Daylight is being finished. A radar shows robberies, getaways, hostages, gang fights, duels and boss hunts nearby. |
| **Suits** | Twenty are designed, each with its own way of moving and fighting. The first ones are playable, the rest are being built. |

<img src="docs/images/hours.webp" alt="The same canal at dawn, morning, noon, golden hour, dusk and night" width="100%">

<p align="center"><em>One canal at six times of day, all from the running game.</em></p>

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
| `Space` | Jump, hold to launch or glide | `K` or right click | Burst of light |
| `Shift` | Dash | `L` or `F` | Parry |
| `Q` | Tether | `R` | Drain light |
| `C` | Crouch | `V` | Sense |
| `H` | Change suit | `Z` | Suit power |
| `Tab` | Map | `B` | Call the skiff |

## How it is made

<img src="docs/images/roofs.webp" alt="Looking down from a rooftop over the ward, with the Wren Rooms sign in front" width="100%">

- **No dependencies.** Plain ES modules and WebGL2, no bundler and no packages.
- **Generated assets.** The models, textures and baked light come from the scripts in [`game/tools`](game/tools).
- **Computed sound.** The sound effects are worked out from noise and sine waves, not recordings.
- **Tested without a screen.** A simulator plays the real missions and fights in Node, thousands of steps at a time.

| Folder | What is in it |
|---|---|
| [`game/src`](game/src) | The game: engine, city, hero, combat, enemies, story, sound |
| [`game/assets`](game/assets) | Models, textures and baked light |
| [`game/test`](game/test) | Checks, the simulator and browser tests |
| [`game/DESIGN.md`](game/DESIGN.md) | World, characters and design rules |
| [`game/ENGINE.md`](game/ENGINE.md) | How the modules fit together |

```bash
cd game
node test/check.mjs
```

## Where it stands

The game is playable and still in development. Right now the work is on speed, with a steady 60 fps on an M1 MacBook Air as the goal, on opening every part of the city, and on the new design of Reid's own suit.

## The office next door

<img src="docs/images/plaza.webp" alt="The plaza in front of the Agent Office tower" width="100%">

Dozens of AI agents work on this game at the same time, so I made a place to see them. **Agent Office** is a first-person 3D office where each agent sits at a desk: you can look at what is on their screen, talk to them and give them suggestions. It is its own tool, separate from the game, and I plan to use it for other projects too. [See how it works](.claude/skills/agentoffice/SKILL.md).

---

Everything here is original: the characters, city, story, suits and music were made for this game.
