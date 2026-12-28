# Motion: what we use, and where the idea comes from

Ideas only: no code, clip or move was copied. The sources were read as search results and summaries, the pages themselves were not opened.

## In the layer (src/motion)

- **Inertialised transitions.** The new clip plays at once; only the difference to the pose on screen, with its speed, dies away. One clip is evaluated, not two. D. Bollo, GDC 2018: https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions
- **Critically damped springs with an exact solution,** so the result does not depend on the frame rate. D. Holden: https://theorangeduck.com/page/spring-roll-call
- **Limits on carried speed,** because a fast joint otherwise shoots past its target. On overshoot in inertialisation: https://arxiv.org/html/2602.21702
- **A bigger difference takes longer,** within limits, so that no joint has to whip round. D. Holden on the cost of a transition: https://theorangeduck.com/page/inertialization-transition-cost
- **Planted feet:** a slow foot near the ground gets a place in the world and keeps it until the clip lifts it. Contact by height and speed: https://docs.vulkan.org/tutorial/latest/Advanced_glTF/Procedural_Animation_IK/04_foot_placement.html
- **Ground under each foot, hips lowered for the lower one.** ozz-animation, foot IK sample: https://guillaumeblanc.github.io/ozz-animation/samples/foot_ik
- **Reaching moves the hand over from its own path** instead of replacing the path, so a strike lands on the body it is meant for. The idea of warping to a target: https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine
- **Weight from springs driven by real acceleration** on back, head, arms and fins, instead of more clips. D. Rosen, GDC 2014: https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach

## In the gait (src/motion/gait.js)

- **Steps grow first, then come quicker.** Up to about 7 m/s a runner gets faster mostly by longer steps, above that by more of them. Dorn, Schache and Pandy 2012: https://pubmed.ncbi.nlm.nih.gov/22573774/
- **Contact and rhythm at a sprint.** Aim: contact .08 to .10 s, air .11 to .13 s, about 4.7 steps a second. Ours at 11.2 m/s, measured on the clip: up to build 15 .108 s on the ground, from build 16 .094 s, 4.4 steps a second. The numbers come from a search summary that did not say which page has which number; one of the pages listed: https://pmc.ncbi.nlm.nih.gov/articles/PMC8580521
- **Upright at speed, leaning only to accelerate or in a curve.** On trunk position over the first steps: https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2022.1094163/pdf
- **Arms against legs, the turn of the trunk with them.** On what the arm swing does: https://www.nsca.com/education/articles/nsca-coach/training-the-arm-swing-for-high-performance
- **The clock follows the standing foot.** The phase is solved so that the foot that carries keeps its place while speed and stride change. Our own way of writing it; no source.
- **Joint angles over the swing** (hip, knee, foot) are our own estimate, judged on film strips. No table of measured angles could be opened, so they are not a finding.

- **In a sprint the foot lands nearer under the body** (from build 16): ball of the foot 48 cm ahead of the hips instead of 61, shin nearly upright, knee bent. That runners who land far ahead brake themselves is common knowledge in running; the distances are our own, judged on strips. No source could be opened.
- **The braking step** (from build 16): the front leg goes out nearly straight, heel first, hips high and behind it, the next step shorter, then a small one to settle. Seen from everyday stops, our own estimate; no source.

## In the feet, from build 16 (src/motion/feet.js)

- **Stairs: the ground is looked up under the ball of the foot too,** a little ahead of a swinging foot, so the toes do not go into the next stair. Our own addition to the foot placement above; no source.
- **A foot that has to step off is lifted first and then swung.** Found by measuring: an old height offset held it on the ground while it already moved. No source, a fault of ours repaired.
- **Numbers go through typed arrays between functions,** so a step leaves about 50 to 80 bytes for the garbage collector instead of 740. How the engine keeps decimals, from knowledge; no page was opened.

## In the skeleton (src/body.js, helper bones)

- **Turn and bend taken apart,** so that a forearm or upper arm twists along its length and does not pinch. Known as swing-twist decomposition. Written from knowledge, no page was opened.
- **Folded fins have a length of their own** (`rest`), so a rib can lie short on the back and grow when it opens. Asked for by the suit artist; no source.

## For the lists to Dex and Noor

- **Buffered buttons and a moment of grace after an edge.** https://bugnet.io/blog/coyote-time-and-input-buffering-explained
- **Windows in which a move may be broken off.** https://medium.com/@yosispring/input-buffering-action-canceling-and-also-forbidden-knowledge-47a3f8a95151
- **Hit-stop by the strength of the blow.** https://ssbwiki.com/Hitlag
- **Whom a strike is meant for, from stick and view.** https://ravenwhisp.github.io/Ravenwhisp/blog/implementing-directional-target-selection-for-player-combat
- **A camera that keeps a group in the picture.** https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineGroupFraming.html

## Hits

- **A blow comes through quickly, but not within one picture:** small changes at once, big ones over a few pictures (`punch`, `hitSpin`). Our own values, checked by `PART=hits` in the test.

- **Feet stay out of the ground in every movement**, also while getting up, and a foot that is brought to its place goes there in a small arc (`clear`, `arc`; from build 17). Our own work, no source.
- **Two who hold each other meet halfway between their shoulders,** each arm by its own length, and the one who is swung hangs from the hands (`clasp`; from build 17). Built on the two-bone reaching named above.

## Setting off, braking and standing (builds 18 and 19)

- **One foot stays on the ground when he sets off:** the one further back pushes until its leg runs out, the other is lifted from where it is shown and not from where the clip has it. Our own work, found by measuring many starts; no source.
- **A leg that is too short steps, it is not dragged,** in a blow and when he walks off out of a stop. Our own work, no source.
- **While a movement blends over several pictures, the old swing of a foot is taken over once** and fades, it is not added again in every picture. Before that a leg could flip while he braked. A fault of ours repaired.
- **What stairs, kerbs and weight do to the hips is left out when a change of movement is carried,** because it goes on by itself. Counted twice it threw the hips down on every stair (build 19). A fault of ours repaired.
- **Standing: the weight rests on one leg and changes sides,** the chest works against the hips, he breathes and looks around (`src/motion/stand.js`). Written from general knowledge of how people stand, no page was opened.
- **The heel stays out of the stair behind it when he goes down:** the foot stands a little further out. Our own work, no source.

## Jumping, landing and keeping the flow (build 19)

- **A fall runs on into the legs:** half of the falling speed goes into the bend of hips and knees when he lands, instead of stopping in one picture. Soft landings bend the knee by about 55 degrees, stiff ones by about 37; read as a search summary only, the pages themselves were not reachable: https://pubmed.ncbi.nlm.nih.gov/21602566
- **He lands on the leg that is under him:** the clock of the steps is set to that leg in the same picture, not in the next one. A fault of ours repaired.
- **A foot that points past straight down is read the right way round,** the back foot of a runner does that in every step. A fault of ours repaired.
- **A change of movement never costs a picture:** at a jump, an opening wing or a slide he covers his way in that same picture. Before, he stood still for one, 19 cm at a full run. A fault of ours repaired; `PART=flow` in the motion test watches it.

## Looked at and left out

- **The two big hero games as a yardstick** (asked for by the founder): only their published principles, never their moves. Read as search summaries only, the pages themselves were not reachable: a movement starts out of the pose that is there, its length follows the distance, strikes run into each other. https://amara.org/subtitles/969aFDROorFp/en/1/download/Spider-Mans%20Animation%20The%20Zip%20To%20Point.en.txt
- **Motion matching.** It needs a large library of recorded movement; we have a few dozen written clips. https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching
- **Movement driven by the animation.** Movement here is code and stays so: buttons answer at once and the pose follows. No source, our own choice.
- **A limit of 100 ms from button to picture** is often quoted; no source was found, so our limit of 3 pictures is the brief's, not a finding.
