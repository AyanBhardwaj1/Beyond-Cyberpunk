// Every number of the motion layer. Metres, seconds, radians.
export const T = {
  // how much is done for whom, by distance to the camera
  near: 14,          // everything: feet on the real ground, hands that reach, weight, breath
  mid: 30,           // joints and planted feet on the flat, a little weight
  far: 55,           // joints only. Beyond this the pose makers' own work is shown untouched

  // joints
  least: .075,       // a carried difference is never shorter than this
  punch: .045,       // seconds for the change into being hit: that must be felt
  hitSpin: 15,       // the same in the first moment of a hit: small changes come at once, a body that is flung round needs a few pictures
  spin: 21,          // a big difference takes longer, so that no joint has to turn faster than about this
  most: .24,         // and never longer than this
  pop: .30,          // a joint that turns further than this in one 60th without having been on its way jumped: that is carried over as well
  popFor: .085,      // seconds for such a jump inside a clip
  turnPop: 9,        // change of the body's heading (rad/s from one frame to the next) that counts as a jump
  turnFor: .15,
  step: .15,         // seconds in which the hips follow a kerb or a stair

  // feet
  still: 1.6,        // a foot that moves slower than this over the ground carries weight
  skate: 5,          // faster than this in a strike is a leap: the feet leave the ground
  drift: .17,        // how far a planted foot may be from where the clip wants it while walking
  shuffle: .20,      // the same while standing: then it takes a small step
  pivot: .60,        // and how far it may be turned away
  ankle: 1.25,       // a foot never points further away from the hips than this
  stepFor: .20,      // seconds for that step
  stretch: .55,      // a planted foot that is left further behind than this is dragged
  swing: .16,        // seconds in which a lifted foot finds back to the clip,
  swingFar: .60,     // or this many for every metre it is away,
  swingMost: .40,    // but never more than this
  ahead: .04, reachUp: .50,      // ground this much higher or lower than the feet still counts
  lift: .34,         // a foot this far from its place is brought there by the joints, not in a straight line
  takeOver: .15,     // seconds in which the ground takes over a foot that comes down
  sink: .34,         // how far the hips go down to let the lower foot stand
  pivotSink: .13,    // how far the hips go down over a foot he turns on
  whirl: 7,          // radians a second: turning faster than this, he turns on the foot that stands
  look: .13,         // seconds ahead at which he sees the next stair
  climb: .75,        // share of a steady climb that the hips go along with at once

  // hands and feet that strike
  hit: .055,         // seconds before contact in which the limb is drawn to the opponent
  hitOut: .10,       // and afterwards back
  hitMax: .26,       // the hand is never moved over by more than this: from further away a miss stays a miss
  jointMost: .45,    // the most an upper arm or a thigh is turned so that the elbow or the knee lands, radians

  // weight
  torso: { w: 12, z: .55, lean: .0050, side: .0075 },     // spring rate, damping, lean for every m/s2 along and across
  head: { w: 16, z: .50, lean: -.0032, side: -.0040 },
  arms: { w: 10.5, z: .42, lean: .0105, side: .0060, drop: .0060 },
  fins: { w: 19, z: .30, lean: .0060 },
  acc: 38,           // more than this many m/s2 count as this many
  hero: .55,         // share of the torso's lean for the hero, whose clips lean already
  shift: { side: .016, sink: .006, fore: .007, roll: .018, slow: .85, fast: 2.1, ease: 2.5 },      // standing: metres and radians the weight goes from leg to leg, radians a second
  breath: { slow: 1.6, fast: 4.2, chest: .040, arms: .035, tire: .055, rest: .075 },
};
// this figure, this step: seconds, seconds without the hit-stop, seconds of a wanted cut, its speed over the ground, how much the left and the right hand are held. In an array, because decimals given to a function become objects
export const NOW = new Float64Array(6);
