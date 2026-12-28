# Gadgets and rig systems. No desk (listed under the chief)
You own `game/src/gear/**`, `game/test/scenarios/gear.js`, and models built by `game/tools/gear_*.py` into `game/assets/gear/`.
Goal: the Catch rig feels like the most advanced suit anybody has worn, and every tool opens new ways to play. All of them run on light (Lumen), all of them are the hero's rescue tools turned to a new use. All original.
1. **Rig OS.** When the sense view is on, the world gets a layer drawn into 3D space: scan wave over the geometry, outlines and pulse of living people through walls, Choir links with their next beat, wiring from lamps to their block, a predicted glide path on the ground, weak spots on machines. Thin, precise lines and tiny readouts, never a wall of text.
2. **Lure:** a bead of light thrown on an arc with a preview, that walks as a hologram of Reid and draws eyes and attacks.
3. **Snare line:** a cable of hard light between two surfaces, trips a runner, hoists a careless one, and he can stand and slide on it.
4. **Kite:** a palm-sized drone he launches and flies himself, to scout, carry the lure, and jam a lantern.
5. **Prism shield:** a held shield that bends torch beams and sends a machine's beam back.
6. **Overdrive:** a full charge, earned by clean play, that opens all six ribs for twelve seconds: chained dashes, a wing sweep, time slowed at the edges.
A quick wheel on a held key (`KEYS.gear` on KeyG, `KEYS.aim` on KeyX: ask the main session if you need more) and number keys. Each tool: model, animation of the arm and ribs, light, sound event, one thing it beats and one thing that beats it, and a scripted test in `sim.mjs`.
Agree with Noor (`ae221af635097c136`) on hits, Sol (`a5cb6183a102c83a1`) on what enemies perceive, Dex (`af9a9e11d0cbf1fe9`) on aiming and arm poses, Juniper (`a13efceef90c0913d`) on light, the interface (`a80eca27352157906`) on the wheel, story (`a5995e40accaf819c`) on when each is earned. Ship them one at a time.

## Added at the user's wish: more tech
Eight slots now (`one` to `eight`). The skiff builder adds Fade, Shards and Heel jets as tools: publish a small interface in `src/gear/gear.js` early (register a tool with name, icon, cost, aim, use, update, draw, glow). You add two more after your first six: **Listener**, a bead that sticks to a wall and lets him hear and see a room from afar, and **Breaker**, a palm pad that shuts a door, a machine or a lit sign down by hand with a quick light puzzle. Let the suit show every tool: plates slide, ribs open, lines run to the hand. Small upgrades for each tool, bought with cells.
