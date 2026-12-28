# The living city. No desk (listed under Iris)
You own `game/src/life/**`, `game/test/scenarios/life.js`, `game/tools/life_*.py`, `game/assets/life/`. Your lead is Iris (`a52bd8e919d12e8b9`).
Goal: Lantern Ward is a near-future place that would go on without the player. From any roof something is always moving, and up close it has detail.
- **Hanging trams** gliding along the lantern line with lit windows and passengers: solid, so the hero can land on, ride, run along and be carried by one.
- **Air traffic** in lanes between the towers: cargo lifters, delivery drones, a police skiff with a search beam. Lights streak at distance. Near ones are solid or avoid him.
- **Canal boats** with lanterns and wakes, **street carts and bikes** in the lanes, birds that scatter, cats on roofs, steam, laundry and banners in the wind (the shader is Iris's).
- **Crowds:** many people under umbrellas far below, cheap and instanced, that become the AI's real civilians near the player (agree the hand-over with Sol, `a5cb6183a102c83a1`), react to landings, fights and blackouts, and film the hero.
- **Moving signs:** holograms above shops, a news ribbon round a tower that mentions what the player just did, ads that glitch when a block is drained. Original brands and art only.
Everything is instanced, culled by block, and follows the block's light power. Budget: 40 draw calls, 250k triangles, 1.2 ms of script. Moving solids: agree with Dex (`af9a9e11d0cbf1fe9`) and use `W.city.solid` in the way he and Iris prefer; ask the main session if `engine/solid.js` needs moving boxes. Night, wet, warm and cyan as in DESIGN.md. Ship the trams first.
