# The first eight suits, built from one kit

## What makes the caped night heroes work (looked up 28 December, words only)
1. **One read from far away.** Black shape first, detail second: points on the head, wide shoulders, narrow waist, a cape or a wing. If the outline alone does not say who it is, no detail helps.
2. **Proportions.** Shoulders about three heads wide, waist half of that, long legs. Drawn versions push it further than filmed ones; the future one is lean, an athlete and not a tank.
3. **The cowl frames the jaw.** Either the cheeks are cut so that only mouth and chin show, the lower edge running from the cheekbone to under the ear, or the whole face is closed. Nothing in between.
4. **The points belong to the skull.** They grow out of the brow and side planes in one line and are never set on. Their length and lean are what changes most from one version to the next.
5. **Eyes.** Narrow, slanted down to the nose, deep under a heavy brow, no pupils: pale lenses in the drawn ones, dark sockets in the filmed ones.
6. **The neck.** Early film cowls were one piece with the shoulders and he could not turn his head. The later ones part cowl and collar and hide the gap. Ours turn.
7. **The cape falls from the shoulders, not from the neck**, closes round him when he stands and makes him a column; it opens only when he moves. Lengths from knee to ground.
8. **The hem** is a row of points, and each point is the end of a rib (theirs is an even row of arches, ours never). The same ribs carry the open wing: that is why hem and glide look like one idea.
9. **Armour ends where he bends.** Plates on chest, shoulders, forearms, shins; weave at neck, armpits, belly sides, inside of elbows, hips, back of the knees. Many small plates on a mesh, not one shell.
10. **Hardly any colour.** Greys and mixed blacks, not one flat black, or he vanishes in the night picture. One accent, under a tenth of the surface.
11. **The sign** sits high on the breastbone, a third of the chest wide or right across it, never in the middle of the belly. It is the brightest or the only coloured thing on the front.
12. **The belt** is the one horizontal line. Pouches, not decoration. The future one has a plain thin one.
13. **Forearms** have three fins pointing back, the same line as the points on the head.
14. **The future one**: no cape, closed face, one smooth skin, thin wings that are not there until they open, flames under the boots, a single red. It says a lot by leaving things out.
15. **Glider and flyer differ.** A glider is cloth and ribs, heavy at the shoulders, and hangs below its wing. A flyer is smooth, its weight at hips and boots, light comes out of it, and it lies on its thrust.

Lines 4, 6, 9, 10, 14 rest partly on what the search showed (evolution overviews, interviews with film costume makers); the others are general knowledge of these films, series and comics. The pages themselves could not be opened from here, only the search results.

**What we never take:** the animal, its emblem, its name, or one version's whole combination. Not allowed for us, for example: all black with two tall upright points, a red winged sign and red wings under the arms; grey suit with black cowl, black cape and yellow belt; white hood with white cape; red and gold armour with a round light in the chest.
**First gate, before triangles and size (main, 28 December):** our suits are our own designs. Mood yes: night, gothic, dark armour, big wings and capes, high tech. Copies no: no outline, emblem, colour scheme, cowl, cape edge or gadget taken from a known hero, film, series, game or comic, also not with small changes. So: no pair of points on a head, upright or laid back; no arched or pointed lower edge on a cape or wing; no animal; no black suit with red sign and red wings; no grey with a yellow belt; no red and gold flying armour with a light in the chest; no row of three points on the forearm.
Each suit has four things of its own: name, outline, two colours, sign. **Test:** the black outline and the coloured front are shown to somebody in the team who does not know the suit. If they name a known hero, head and cape are drawn anew.
**Our own sign:** the bar of light, in another shape for every suit (table).

## Rules added on 28 December, after looks from outside (they win over anything older in this file)
- **Heads:** never a bare jaw under a dark cowl with two slanted glowing eyes. Closed, or open in a way of its own. No points.
- **One thing glows** on a suit, and it means something: it shows how much light he has left (`lamp` in the suit's file: which palette entries dim; for Curfew the hand of the gauge). Every other line is matt.
- **Thrusters:** four nozzles that swivel, two at the shoulder blades, two at the hips. Never from hands or soles, no fist on the ground when he lands. A ray comes out of a plate on the outside of the forearm, never out of a palm. Not used on any suit: `gauntlets_saw_palm`, `boots_thrust`, `jetpack`.
- **Look from outside before a build:** outline from front, side and behind plus the coloured front, without a name, to somebody who does not know the suit (`kit/outline.py`). Questions: whom does it remind you of and through what, weak resemblances, what can he do. Whatever is named strongly is redrawn.
- What had to go, so that nobody brings it back: yellow lining, white cloak, blue-grey with a belt buckle, muscle plates on the chest (Mantle); white dome with a dark band, a band of light all round, a yellow crack like lightning (Kiln); violet, and a clock for a face (Curfew); glowing lines all over the body, long and short curved blades (Blackline).
- Three sizes in one file: near at most 18,000 triangles, middle 9,000 (`node game/tools/lod.mjs suits <id>` after every new model), far 2,500.

## The eight
| | id | Name | Gets around | Head | Body | Cape or wings | Glows | Colours | Own power |
|---|---|---|---|---|---|---|---|---|---|
| 1 | blackline | **Blackline** | wings | rescue helmet with a lamp, breathing mask, level visor | thin plates, matt copper seams, scratches, repairs | twelve straight slats of light, six a side, out of a flat pack with the number 41 and a handle | one thread from the visor over his right cheek to a small lamp on the breastbone | black, copper; amber light | **Fan** |
| 2 | mantle | **Mantle** | cape | closed helmet with one level band, dark | layered shoulders, plain level plates, no belt | five stiff boards, inside cork and slate by turns, cut off level in steps, longest on his left; a cork stripe along the hem, 10 cm, also outside, so that one knows him from behind at night | the upright bar on the chest | grey-green slate, cork | **Bulwark** |
| 3 | curfew | **Curfew** | wings | a gauge for a face: ring open from bottom right to bottom, one hand that stands at full at the bottom right, last sixth of the ring in olive | plain plates, light shoulders | two broad window shutters, six panels a side, square ends, upper corners sloped | ring and hand | warm asphalt, olive; pale radium green | **Lights out** |
| 4 | pilot | **Pilot Light** | thrusters | closed heat shield, blank, one small upright slot low on his left side | light, narrow hips | none, four slim nozzles | the slot, a gas flame | dark gas blue, steel | **Overburn** |
| 5 | eavesdrop | **Eavesdrop** | cape | smooth round shell without a face; one large listening disc on his left, turned to the front | plain dark plates | two tails, cut off straight at the same slant | the ring in the disc | Bakelite brown, dull brass; cold white light | **Listen** |
| 6 | portcullis | **Portcullis** | cape | closed, flat on top, bars over the face | heavy | five boards to the ground, level hem, square teeth | one of the three bars | dark iron, stone | **Gate** |
| 7 | overcast | **Overcast** | wings | deep hood with a cap, slanting rim, one slit off the middle | layered, slim | long, narrow, three jointed panels a side | the slit | storm grey, bone only in the lining | **Whiteout** |
| 8 | kiln | **Kiln** | thrusters | dark oven dome, slot lit on his right side only, crack mended with porcelain; level collar, higher on his left | heavy, two porcelain bars across the belly | none, back plates and four heavy nozzles | the slot | charcoal, porcelain; orange light | **Open door** |

The one gadget each suit changes (`gear` in list.js, words from the gadget engineer): blackline laser round; mantle and First Night none (the usual blaster); curfew launcher flash; pilot blaster scatter; eavesdrop blaster hush; portcullis launcher net; overcast blaster frost; kiln laser round.

Names looked up on 28 December (search results only, no trademark check): Curfew, Overcast, Eavesdrop, Pilot Light, Kiln: no hero or suit of that name found. Tideline stays as it is.
Order: Blackline in 18.1; the new Mantle and the nine of the next table in 18.2; Kiln, Curfew, Pilot Light, Eavesdrop, Portcullis, Overcast and the new Tideline in 19; then Stormcoat and Soot, which makes twenty.

## The nine that came in 18.2
All open from the start. Those with `fly: 'line'` have no wings and no cape: they run, climb, swing, and leap about 13 m from the ground on a held jump (Murmur 19 m, carried by the swarm). Nobody may be without a leap: without one, First Night could not finish missions one, five and nine.

| id | Gets around | Blaster | What is his own |
|---|---|---|---|
| ashen | coat (cape) | hush | a short glide on his coat tails, unseen he hits nearly twice as hard, ember pins |
| ironwake | line | heavy | a leap that shakes the street, heavy hands, tears cover loose |
| nightglass | line | scatter | short cheap dashes that leave his image standing, three reflections |
| longwatch | line | hush | a line up to 120 m, pins and nets from afar, marks five |
| quickstep | line | scatter | on wheels, rides rails and kerbs, hits harder the faster he comes |
| plumbline | line | heavy | walks on walls, weights on chains, turns the down of a small room |
| firstnight | line | usual | a short rope that costs no light, whatever lies around is a weapon |
| rime | line | frost | skates on his own ice, cold that adds up to ice, freezes the rain |
| murmur | line | scatter | a swarm that carries him, strikes with him and takes a shape |

They are older than the kit: 14,400 to 29,000 triangles near, up to 3,400 far, no middle version. Above the numbers below, accepted for 18.2, to be brought down later.

## The kit: how parts fit together
- Every part is a file of its own in the game's own form, exactly what `suit_lib.save` writes: `<part>.bin` near, `<part>_far.bin` far, `<part>.json` (bones, parents, joints, props, palette, sockets, moves). Folder: `scratch/suits/kit/parts/`. Put together by `kit.py` one folder up (suits engineer) in seconds, no heavy build. A part can be redone without touching another.
- One body, the one of Blackline: the 48 bones and rest pose of `suit_flesh.py`, 1.88 m. Everything sits on its surface (`FORMP`).
- **Colours by name**, never by number, and only these sixteen, because the shader has no more: `matt suit` `knit suit` `armour` `worn edge` `armour below` `amber seam` (any glowing seam) `cape cloth` (also stiff wings, outside) `bright metal` `second colour` `sole` `cape lining` (also stiff wings, inside) `eye light` `sign light` `thruster light` `skin` `lips`. What they look like is a table per suit in `kit.py`. `worn edge` only on real edges and no wider than 3 mm, no pale outline round every plate. Straps and pouches: `matt suit` or `armour below`; dark lenses: `armour below`.
- **Triangles near / far**: body 6,500 / 900. Head 2,500 / 350. Sign 200 / 40. All armour 6,500 / 800. Cape, wings or pack 2,000 / 400. Together at most 18,000 / 2,500 and 700 KB.
- **Moving joints**: at most 12 in a whole suit, 10 for a cape or a pair of wings, 2 for the jet pack. Names: `cape1A`.. as in Mantle, `wingL1`.. and `wingR1`.., `packL`, `packR`.
- Sockets: `jetL` `jetR` `palmL` `palmR` `packL` `packR` for flames, as the armour artist has laid down.
- Place of the sign: 12 mm in front of the body, between 1.36 m and 1.50 m, 0.11 m to each side. Chest plates leave that place flat and stay behind it.
- Neck: heads end at 1.60 m, collars and capes stay outside 0.10 m round the neck axis, or the head cannot turn.
- **From behind is what the player sees.** A wing is never flat to the ground in the glide: every panel tilts at least 25 degrees towards the camera behind him, or it vanishes edge-on.
