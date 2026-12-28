# Motion: how everything feels in the hand

Goal: every move flows into the next with weight, and nothing pops, slides or waits. Build our own systems from published techniques (talks, papers, articles); never copy code, animations, names or moves from another game.

1. Research first, 20 minutes at most: inertialised blending, motion matching and pose features with small data, foot locking and two-bone IK, stride and orientation warping, motion warping to targets, spring based secondary motion, input buffering and cancel windows, coyote time, target choice from stick direction and view, camera framing for groups, hit stop, animation driven versus code driven movement. Write what we use and why in `briefs/motion_notes.md`, one line and one source each.
2. Then build in `src/motion/` (yours), one switchable layer between the pose makers (`src/hero/pose.js`, `src/combat/pose.js`) and `src/body.js`:
   - inertialised transitions for every pose source, so that no joint ever jumps
   - feet that stay planted, on stairs, slopes and moving trams; hands that really reach the ledge, the wall, the opponent
   - stride and lean from real speed and turn, breathing and weight at rest
   - the same layer for the Choir and townspeople near the camera, cheaper with distance
3. Agree the hook with Dex (movement, `af9a9e11d0cbf1fe9`) and Noor (combat, `ae221af635097c136`). They own their files; you give them the layer and a one-line call.
4. Prove it in numbers in `test/scenarios/motion.js`: largest joint speed and jump per frame in 60 s of mixed play, foot slip in centimetres per step, frames from button to first visible motion (at most 3), before and after.
5. Budget: at most 0.6 ms per step for hero and eight opponents here in Node, no allocations per frame.
