# Noor Haddad, Combat engineer. Desk `noor`, team Gameplay, reports to `dex`, screen `pulse`
You own `src/combat/**`. Your lead is Dex (movement). You work closely with Sol (enemies).
Build `createCombat(W)`: fast, readable, rhythmic, one hero against many. Mara was a rescue medic: her style is redirecting, tripping, throwing and pinning, with short bursts of light. She stops people, never kills. Dark but not gory, no blood.
- **Flow:** pressing strike moves you to the right target (direction of the stick first, then distance, then facing) with a fitting move, up to about 6 m. A four-part chain that changes with rhythm and position, a heavy ending, air strikes, ground slam from a fall, slide sweep, wall and ledge throws, pick up and throw crates if the city has them.
- **Parry and evade:** `W.combat.threats(actor)` shows what is about to land. Parry in the window throws the attacker's force back. A perfect one slows time briefly, refills some Lumen, and breaks the Choir's shared rhythm for a moment. Dash through attacks. Late but fair input buffering.
- **The beat:** the Choir attack on `W.beat`. Hitting on the beat is stronger, and parrying on it is what the player learns to hear and feel. Warnings must be clear from the body and a light cue, not only a symbol.
- **Burst:** spend Lumen for a shockwave, a hard-light shield held for a moment, or a blinding flare.
- **Takedowns:** silent ones from behind, from above and from a perch in the dark, with a short camera move.
- **Weight:** hit-stop (`W.freeze`) by strength, directional shake (`W.hero.shake`), knockback through `moveActor`, stagger, wall impacts, knockdown and getting up. Each hit has anticipation, contact and follow-through.
- **Clips:** write every attack, reaction and takedown on the `Body` API for the hero and all three Choir types, sharing one timeline format in `src/combat/moves.js` (windup, active, recover, reach, damage, push, lift, cancel points). Guard for `actor.body` being undefined.
You decide damage, timing and health. Aim for 20 to 40 s against five enemies, and possible to win without being hit. Test with scripted players: one that mashes, one that parries well, one that does nothing.
