# Engine contract

Read DESIGN.md first (vision and the originality rule), then this. Each module has one owner. Change only what you own. If you need something from another module, use what is written here; if it is missing, message the owner or the main session rather than editing their file.

Units: metres, seconds, radians. y is up. Colours are linear, HDR. `yaw = 0` faces +z; forward is `[sin(yaw), 0, cos(yaw)]`. Plain ES modules, WebGL2, no packages, no bundler, no server.

## Owners
| Path | Owner |
|---|---|
| `src/main.js`, `src/engine/**` except post, `index.html`, this file | main session |
| `src/engine/post.js`, `src/render/figures.js` | image finishing |
| `src/city/**`, `src/render/**` except figures, `tools/city_*.py`, `assets/city/**` | city (Iris shares these out to the light and sky engineers) |
| `src/hero/**` | movement |
| `src/combat/**` | combat |
| `src/ai/**` | enemies and stealth |
| `src/fx/**` | weather and effects |
| `src/sound/**` | sound and music |
| `src/ui/**` | interface |
| `src/story/**` | story and missions |
| `src/gear/**` | gadgets and rig systems |
| `src/life/**` | traffic, crowds, moving city |
| `src/foes/**` | machine enemies and bosses |
| `src/heights/**`, `tools/heights_*.py`, `assets/heights/**` | city above the roofs |
| `src/folk/**`, `tools/folk_*.py`, `assets/folk/**` | people of the ward |
| `src/skiff/**`, `tools/skiff_*.py`, `assets/skiff/**` | the flying skiff |
| `src/world/**` | open-world activities |
| `src/body.js`, `assets/cast/**` except the hero, `tools/{figure,rig,cast_build,preview}.py` | characters |
| `assets/cast/halflight.bin` and its entry in `cast.json`, `tools/hero_{suit,cast}.py` | hero suit |
| `tools/hero_{form,hair,render,clay}.py` | hero head |
| `test/**` | quality |

## W, the shared world
`W.time, W.dt, W.frame, W.slow` (1 normal, .3 slow motion), `W.freeze` (seconds of hit-stop), `W.state` (`title|play|pause|dead`), `W.G` (gl helpers), `W.input`, `W.cam {p, dir, fov, roll, exposure, vp, inv}`, `W.actors`, `W.hero`, `W.city`, `W.combat`, `W.ai`, `W.fx`, `W.sound`, `W.ui`, `W.light`, `W.figures`, `W.grade` (overrides for post.finish), `W.settings`, `W.stats {fps, ms, scale}`, `W.on(name, fn)`, `W.emit(name, data)`.

Modules never import each other, only `engine/*`, `render/light.js`, `body.js` and `motion/gait.js` (a pure library like `body.js`). The city may import all of `render/*` except figures, because one team owns both. Every module exports `createX(W, load)` and returns `{ update(dt), draw?(vp, right, up) }`. `dt` is 0 when not in play. Update order: city, ai, hero, combat, fx, light, camera, sound, ui. Draw order: city, figures, fx (blended, HDR), then post.

## Actor
`{ id, team: 'hero'|'choir'|'civ', figure: 'halflight'|'choir_blade'|'choir_brute'|'choir_lantern'|'civilian', p: feet [x,y,z], v, yaw, r, h, hp, maxHp, grounded, wall, body, hidden, flash 0..1 (white hit flash), seams (glow multiplier), state, stun (seconds), dead }`
- Move any actor with `moveActor(W.city.solid, actor, dt, {gravity})` from `engine/solid.js`.
- `actor.body` is a `Body` (see the comment at the top of `src/body.js`), or undefined until the cast exists. Code must work without it: guard every use.
- Whoever moves an actor poses it: hero module poses the hero except while `actor.act` is set, then combat does. AI poses enemies except while `actor.act` is set. Blend in and out, never snap.

## City
- `W.city.solid`: `ray(o, unitDir, max, skip) -> {t, p, n, box}|null`, `clear(a, b)` line of sight, `push(p, r, h)`, `ground(x, y, z, down)`. `box.kind`: `street building ledge sign post canopy bridge rail water crate`. `box.block` is a block index.
- `W.city.lamps[]`: `{id, p, n, color, r, gain, power (what is shown, 0..1), charge (0..1, what can be drained), kind: 'sign'|'lamp'|'lantern'|'window', block}`. To drain: lower `charge`; `power` follows. It recovers slowly on its own.
- `W.city.blocks[]`: `{id, name, c, r, power}`. `blockAt(p)`, `lightAt(p)` (0 dark, 1 bright), `eachLamp(p, radius, fn)`.
- `W.city.points`: `perches`, `patrols` (loops of points), `encounters`. `W.city.spawn {p, yaw}`, `W.city.bounds [x0,z0,x1,z1]`.

## Hero
Read by others: `p, v, yaw, state` (`ground air glide wall ledge dash slide perch tether attack down`), `lumen` 0..100, `hp`, `crouch`, `stealth` (0 seen, 1 hidden), `speed`, `gliding`. Methods: `H.spend(n) -> bool`, `H.gain(n)`, `H.impulse(v)`, `H.shake(amount)`, `H.lookAt(p)` (soft camera help).

## Combat
`W.combat.hit(from, to, {damage, dir, push, lift, stun, kind: 'light'|'heavy'|'burst'|'throw'|'takedown'})`, `W.combat.attack(actor, name)` starts an attack timeline for any actor and returns false if it cannot, `W.combat.threats(actor)` lists attacks about to land on it `{from, t}`. Enemies ask through `attack`; the beat below decides when it lands.

## AI
`W.ai.spawn(figure, p, opt) -> actor`, `W.ai.clearAll()`, `W.ai.noise(p, loudness, kind)`, `actor.alert` (0 calm, 1 fighting), `actor.mode`. `W.beat {bpm, phase 0..1, count}` is the Choir's shared pulse: combat, sound, effects and enemies all follow it.

## Extra modules
`W.heights`, `W.life`, `W.folk`, `W.foes`, `W.gear`, `W.skiff`, `W.world`, `W.story` are created in that order after the AI, right before `ready`. One that fails to load or start is left out with a warning, so look for "is not running" in the console. Each is `createX(W, load)` (may be async) returning `{ update(dt), draw?(vp, right, up), glow?(vp, right, up) }`. `update` runs only while playing, `draw` is for solid things (depth on), `glow` for blended light just before the effects. Update order: city, heights, life, folk, ai, foes, hero, gear, skiff, combat, world, story, fx. Everything they add must cost nothing while it is not on screen.

## Interface
`W.ui.boss({ name, hp 0..1, phases, phase, marks, open })` every frame of a boss fight, simply stop calling it at the end. `W.ui.loading()` shows the loading page. `W.city.points.overlook` are the lookouts shown on the map.

`W.settings {fov (multiplier), cameraMotion 0|.5|1, reduceMotion, music, effects, voice (0..1), quality 'auto'|'sharp'|'fast'}`; mouse sensitivity and inverted look are already applied in `W.input`. The hero camera starts with `if (W.ui.camera?.(dt)) return;` so the title can hold the view. `W.ui.prompt(action, text, p)` shows a key hint, call it every frame while it applies. `W.combat.target` (actor or null) gets the on-screen mark, `W.combat.prompt` is `{kind, actor}` or null. Set `W.fx.lowHealth = true` if effects draw the low-health look themselves.
Death: whoever sees the hero's hp reach 0 emits `died` once. The interface sets the state to `dead` and later emits `respawn`; the hero module moves him to the last safe place and refills hp; the interface sets `play`.

## Events
`ready, lock, click, step {p, loud}, jump, land {p, speed}, dash, glide on/off as {on}, skim {lamp, gain}, drain {lamp}, blackout {block}, relight {block}, hit {from, to, damage, kind, p, dir}, parry {from, to, p}, takedown {to, p}, down {actor}, hurt {damage, from}, spotted {actor}, lost {actor}, noise {p, loud}, beat {count}, start, pause, resume, died, respawn, objective {text}, say {who, text, secs}, story {kind, id, name, line, cells}, gear {id, kind, p}, machine {kind, what, k, p, actor}, ridden {actor}, setdown {actor, p}, bumped {p, speed, box}`. Combat also emits `tell, swing, evade, blocked, shield, burst, quake, slammed, floored, caught, pinned, swish, empty, crate`, described at the top of `src/combat/combat.js`. Enemies also emit `encounter, rescued, taken`.

## Budgets (M1 MacBook Air, 1440x900 at 60 fps)
City 4.5 ms GPU, figures 1.5, effects 1.5, post 2. All JavaScript under 5 ms per frame with 10 enemies: no per-frame allocation in hot loops. Downloads: whole game under 45 MB, at most 200 files. City 24 MB, cast 10 MB, sound is synthesised.

## Testing
**First choice: `node game/test/sim.mjs <scenario or file>`** runs the real hero, city, combat and enemies in Node with no browser and no queue, mostly in 2 to 15 s. Use the browser below only to judge looks, interface, sound or WebGL, and take several pictures in one run.

`node game/test/play.cjs <outdir> <scenario.js> 960x540` runs a scenario headlessly, with `game.run(frames)`, `game.press/release/tap(action)`, `game.move(x, z)`, `W`, `await shot(name)`. Software rendering here is slow and says nothing about M1 speed. The machine has 4 cores shared by everyone: one browser at a time (the script takes a lock), Blender with `nice -n 10`, small previews. Look at your own screenshots before calling anything finished.
