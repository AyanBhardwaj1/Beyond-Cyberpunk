// Every number of the motion layer. Metres, seconds, radians.
export const T = {
  // how much is done for whom, by distance to the camera
  near: 14,          // everything: feet on the real ground, hands that reach, weight, breath
  mid: 25,           // joints and planted feet on the flat, a little weight
  far: 45,           // joints only. Beyond this the pose makers' own work is shown untouched
  back: 1.5,         // whoever is this far behind the camera is seen by nobody: joints only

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
  arc: .07,          // a foot that is brought to its place from further away is lifted by up to this much
  clear: .04,        // in a rush, feet the clip leaves to themselves stay this far above the ground
  still: 1.6,        // a foot that moves slower than this over the ground carries weight
  skate: 5,          // faster than this in a strike is a leap: the feet leave the ground
  drift: .17,        // how far a planted foot may be from where the clip wants it while walking
  shuffle: .20,      // the same while standing: then it takes a small step
  pivot: .60,        // and how far it may be turned away
  ankle: 1.25,       // a foot never points further away from the hips than this
  follow: .40,       // in a blow the second foot may start when the first is this far on its way,
  push: .24,         // and up to this height of the pose it does not follow, because it is still pushing
  rise: .03,         // a foot whose clip changed does not swing higher than this above where it is or should be
  launch: .35,       // seconds after setting off in which one foot must stay on the ground
  trail: .004,       // and at once when its leg is this much too short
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
  give: .5,          // share of the falling speed that runs on into the legs when he lands,
  giveMost: 10,      // and the fastest fall that counts for it, metres a second
  toes: .5,          // how far a foot out of the air may still point down when it touches, radians
  climb: .75,        // share of a steady climb that the hips go along with at once

  // hands and feet that strike
  hit: .055,         // seconds before contact in which the limb is drawn to the opponent
  clasp: .10,        // seconds until two who hold each other by the wrists have met
  claspMax: .30,     // metres the one who is swung is moved towards the hands at most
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
  away: 14,          // how quickly he comes out of standing: his weight must be over his feet again when they set off
  breath: { slow: 1.6, fast: 4.2, chest: .040, arms: .035, tire: .055, rest: .075 },
};
// this figure, this step: seconds, seconds without the hit-stop, seconds of a wanted cut, its speed over the ground, how much the left and the right hand are held. In an array, because decimals given to a function become objects
// What he is busy with, 0 or 1 each, read once per body by busy() in motion.js: blows and reactions come in many shapes, and a big function that looks into them itself falls out of compiled code each time a new shape comes by.
//   ACT any act.  STRIKES a blow of his own.  SUFFERS a reaction.  FRESH the first moment of a hit.  LOOSE a movement in which no foot is planted.  LIES on the ground or in the air, his feet carry nothing.  RIDES on something
export const IS = new Uint8Array(7), ACT = 0, STRIKES = 1, SUFFERS = 2, FRESH = 3, LOOSE = 4, LIES = 5, RIDES = 6;
export const NOW = new Float64Array(13), DT = 0, REAL = 1, CUT = 2, SPEED = 3, HL = 4, HR = 5, DROP = 6, RY = 7, BY = 8, YAW = 9, COS = 10, SIN = 11, SCALE = 12;      // YAW, COS, SIN, SCALE: of the actor, read once, because every reading of a.yaw makes an object where actors of several kinds come by.  DROP: how far the hips go down for the feet.  RY: how far the body is still turned back.  BY: seconds until his blow lands

// How each suit stands. In this order: seconds on one leg, how quickly the weight goes over, metres to the side and down, radians of the hips' tilt, of their turn, of the head's look,
// seconds the eyes stay somewhere, how quickly the head goes there, breath in radians a second (1.5 is fourteen a minute), radians of the chest in a breath. `rest` is for everyone who has no row, `choir` for the opponents
// In arrays, because decimals read from such rows in every picture would otherwise become objects
const row = (...v) => Float64Array.from(v);
export const HOLD = 0, PACE = 1, SIDE = 2, SINK = 3, ROLL = 4, TWIST = 5, VIEW = 6, STAY = 7, QUICK = 8, BREATH = 9, DEEP = 10;
export const STAND = {
  rest:       row(8, 3.4, .046, .012, .070, .05, .60, 2.6, 9, 1.5, .020),  choir:      row(6, 3.6, .042, .012, .060, .06, .70, 2.2, 9, 1.6, .020),
  tideline:   row(6, 3.8, .056, .016, .085, .07, .75, 2.2, 10, 1.5, .020), quickstep:  row(3, 5.0, .050, .014, .075, .08, .80, 1.3, 13, 1.8, .022),      // a climber hangs in one hip, the racer cannot wait
  ironwake:   row(14, 2.0, .026, .006, .030, .02, .35, 4.0, 5, 1.2, .012), portcullis: row(15, 2.0, .024, .006, .028, .02, .40, 4.4, 5, 1.2, .014),     // a frame and two shields: broad, both feet, hardly a movement
  bellringer: row(12, 2.2, .034, .010, .040, .03, .40, 3.6, 6, 1.2, .022), mantle:     row(11, 2.6, .032, .008, .040, .03, .45, 3.8, 6, 1.3, .018),
  nightglass: row(10, 3.0, .036, .008, .055, .06, .55, 3.4, 12, 1.4, .012), longwatch: row(13, 2.6, .040, .010, .055, .04, .90, 4.2, 7, 1.2, .012),       // the one with the launcher looks far to both sides and long
  ashen:      row(10, 2.8, .036, .012, .050, .04, .50, 3.6, 7, 1.3, .016), soot:       row(9, 3.0, .034, .010, .045, .05, .85, 1.8, 12, 1.4, .012),
  murmur:     row(7, 3.4, .042, .012, .060, .06, .70, 1.6, 11, 1.5, .016), loom:       row(8, 3.2, .044, .014, .065, .07, .60, 2.6, 8, 1.5, .018),
  firstnight: row(5, 4.0, .054, .016, .080, .07, .80, 1.8, 10, 1.9, .028), vesper:     row(9, 3.0, .058, .012, .090, .08, .50, 3.0, 8, 1.4, .014),        // the first suit: no armour to hide his nerves
  plumbline:  row(8, 3.2, .046, .012, .065, .05, .60, 2.8, 8, 1.5, .018),  rime:       row(12, 2.6, .034, .008, .045, .03, .45, 4.0, 6, 1.1, .024),
};

// On the line (swing.js). from, full: the pull at which he begins to draw himself together and has done so. in, out, reach: how quickly. long: seconds he stays stretched after letting go. open, wide: metres a second upwards at which he begins to open again, and how many more until he is long. rising: share of the stretch he has then. The rest: radians
export const SWING = { from: .36, full: .72, in: 13, out: 9, open: 0, wide: 8, reach: 12, long: .30, rising: .8, spine: .12, chest: .10, thigh: .34, knee: .55, arm: .22, arch: .22, back: .16, straight: .30 };
