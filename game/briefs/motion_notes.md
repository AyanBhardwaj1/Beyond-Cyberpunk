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

## For the lists to Dex and Noor

- **Buffered buttons and a moment of grace after an edge.** https://bugnet.io/blog/coyote-time-and-input-buffering-explained
- **Windows in which a move may be broken off.** https://medium.com/@yosispring/input-buffering-action-canceling-and-also-forbidden-knowledge-47a3f8a95151
- **Hit-stop by the strength of the blow.** https://ssbwiki.com/Hitlag
- **Whom a strike is meant for, from stick and view.** https://ravenwhisp.github.io/Ravenwhisp/blog/implementing-directional-target-selection-for-player-combat
- **A camera that keeps a group in the picture.** https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineGroupFraming.html

## Looked at and left out

- **Motion matching.** It needs a large library of recorded movement; we have a few dozen written clips. https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching
- **Movement driven by the animation.** Movement here is code and stays so: buttons answer at once and the pose follows. No source, our own choice.
- **A limit of 100 ms from button to picture** is often quoted; no source was found, so our limit of 3 pictures is the brief's, not a finding.
