# The loadout: suits, ways to fly, fighting styles, gadgets

The founder played the game on 28 December and asked for this. It comes before everything else except speed. Fast, and good.

What they said, in short:
- Speed is fair now, but it has to be a steady 60.
- The suits are not there, and the place to choose them cannot be found.
- Suits should look and feel like the great caped night heroes: dark, cowled, caped, winged.
- Three ways to get around, shown on each suit's card.
- A fighting style chosen on its own, apart from the suit.
- A gadget loadout with blasters and lasers. What is there now is good and stays.
- Getting around is still a little clunky.
- Daylight cannot be chosen in free roam.

## 1. One page: Loadout

- An entry of its own on the title and at the top of the pause menu, never hidden inside another page. Key: L. The first time a player pauses, it says that suits, fighting style and gadgets are there.
- Three tabs: **Suit**, **Fighting style**, **Gadgets**. The hero stands large on the left, turns, and wears what is being looked at.
- A suit's card shows, in this order: name, **how he gets around** (one of the three below, with its own sign and colour), what he is good at, what he is bad at, his own power, his finishes.
- All suits that are finished can be worn from the start. Nothing has to be earned.

## 2. Three ways to get around

| Kind | Feel | Data |
|---|---|---|
| **Cape and line** | Grapple to a ledge, be thrown up past it, open the cape, dive for speed, pull up, chain. Never gains height from nothing. | `fly: 'cape'` |
| **Wings** | What the game has now: launch, glide, climb on beats of light. | `fly: 'wings'` |
| **Thrusters** | Real free flight: take off from standing, hover, any direction, boost, brake, land running or on a fist. | `fly: 'thrust'` |

`W.hero.suit.fly` is the only thing other code asks. Nobody asks for a suit's name.

## 3. The look of the suits

The mood is the caped night hero, clearly and without shame: cowl and covered eyes, pointed lines on the head, capes and wings with pointed hems, dark plates over matt weave, gauntlets with fins, a full belt, one bright sign on the chest.

They are still our own suits:
- No emblem, name, logo or suit of an existing hero, and no bat on the chest. The sign is Reid's own: the bar of light, in a shape of its own for each suit.
- Pointed cowls, capes with a pointed hem and red are allowed again. What is not: the one combination that is somebody else's suit, for example all black with two tall upright ears, a red winged animal on the chest and red wings under the arms.
- Every cowl has its own points: swept back, short, split, a crest, one broken off, a collar that rises behind the head.

Every suit is built from one kit: one body, and exchangeable heads, shoulders, chest signs, gauntlets, capes or wings, boots and colours. At most 18,000 triangles near and 2,500 far, 700 KB, 12 moving parts.

## 4. Fighting styles

Chosen on their own, free from the suit: **Boxing**, **Muay Thai**, **Karate**, **Wing Chun**, **Wrestling**, and **Street** (what the game has now).

- A style changes the stance, the light chain, the heavy blow, the answer to a parry, the launcher, two finishers, reach and rhythm.
- The suit only adds: weight, its power, its gadgets.
- `W.style` holds the choice, saved with the player, changed in the loadout at any time outside a fight.

## 5. Gadgets

- Everything that exists stays. New: a blaster (quick bolts, charged shot), a laser (a line that is swept), and a wrist launcher.
- Four places to fill in the loadout. A suit may change one gadget: the same button, another effect, written on the card.
- Gadgets tie into chains: a blow, a gadget, a blow.

## 6. Daylight

Free roam offers the whole day, 0:00 to 24:00, with morning, noon, golden hour, dusk and night. It has to look right and must not cost more than the night.

## Rules for all of it

- Speed first: street and fight must not get heavier than build 17. No buffer is made while playing.
- Test in a copy, hand in a folder and the exact list of files, one owner per file.
- What is good goes online early. A suit that is not finished waits, the others do not.
