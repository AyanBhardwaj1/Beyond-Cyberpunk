// Every number that decides how Reid moves, flies and is filmed. Metres, seconds, radians, m/s.
// Change these first when something feels wrong.
export const T = {
  body: { r: .34, h: 1.84, crouchH: 1.18, slideH: .95 },   // capsule: radius, standing, crouched and sliding height

  ground: {
    run: 7.6,          // speed with the stick held, reached almost at once
    sprint: 11.2,      // speed after holding a line for a while, or at once with dash held
    crouch: 2.7,       // quiet speed
    drainWalk: 2.4,    // speed while pulling light out of lamps
    accel: 52,         // push off from standing
    accelTop: 7,       // push left when close to top speed: the last few m/s have to be earned
    brake: 38,         // slowing with the stick let go
    over: 9,           // slowing from above top speed (after a dash or a fast landing), gentle so speed is kept
    rampUp: .95,       // seconds of straight running from run to sprint
    rampDown: .30,     // seconds to lose the sprint
    turnSlow: 26,      // turning rate at a walk: next to instant
    turnFast: 6.2,     // turning rate at a sprint: you feel the weight
    skidAngle: 2.1,    // turning further than this at speed plants a foot and pushes back
    skidSpeed: 6.5, skidBrake: 62,
    step: .48,         // kerbs and stairs up to this height are simply walked
  },

  jump: { keep: .4,      // seconds a press is remembered while a blow or a strike still holds him
    leap: 14,      // metres of air under him that make it a real leap (event 'leap')
   
    v: 9.7,            // take-off speed
    gUp: 20,           // gravity while rising with the button held
    gCut: 46,          // gravity while rising after the button was let go: a tap is a small hop
    gDown: 26,         // gravity on the way down, heavier than on the way up so jumps land with intent
    gLong: 15,         // gravity once a fall is long: the drop opens out and becomes flight
    longFrom: 13, longTo: 26,    // fall speeds between which gDown fades into gLong
    coyote: .12,       // you may still jump this long after leaving an edge
    buffer: .15,       // a jump pressed this early before landing still counts
    air: 26, airTurn: 3.4,       // steering in the air, and how fast a quick flight bends
    airSpeed: 8.6,     // what steering alone can reach in the air. Speed above it is kept, not cut
    dragAir: .10,      // share of sideways speed lost each second with no input
    run: .055,         // extra take-off speed for every m/s of running
    maxFall: 62,
  },

  launch: {            // hold jump: he hangs on the light. Let go: it throws him
    from: .30,         // seconds held before light gathers
    arm: .46,          // seconds held before letting go launches (less is a plain jump)
    full: 1.15,        // seconds held for full power
    vMin: 17, vMax: 30, tilt: 7.5,    // upward speed by charge, sideways speed from the stick
    costMin: 12, costMax: 26,         // Lumen
    hang: .30, hangFor: .9,           // share of gravity while hanging, and for how long
    dry: 10.5,         // the weak hop you get with an empty rig
  },

  glide: {
    g: 13,             // gravity in all flight. Every flying state uses the same one, so height and speed trade fairly
    k: .0640,          // wing size: lift = k * speed^2 * lift coefficient
    clMax: 1.42,       // most lift the wing gives before it stalls. Stall speed = sqrt(g / (k * clMax)), about 12 m/s
    cd0: .036,         // drag of the open wing itself
    ck: .058,          // drag paid for lift: hard pulls and tight turns cost speed
    cdFold: .019,      // drag with the fins folded in a dive
    trim: -.120,       // path with hands off: shallow, near the best glide ratio
    down: -1.18, up: 1.0,             // path angles asked for by full stick
    rate: 3.2, rateMax: 2.3,          // how briskly the path follows, and its limit (rad/s)
    bank: 1.18, bankRate: 6.5,        // most bank, and how fast he rolls into it
    rudder: .42,       // extra turn rate at full bank, costs no energy: keeps corners inside a street
    open: .20,         // seconds for the fins to open and take the load
    minOpen: 2.2,      // least height above ground for the fins to open
    flapUp: 6.8, flapFwd: 2.6, flapCost: 9, flapWait: .42,   // jump while gliding: a beat of light
    crash: 13,         // hitting a wall faster than this straight on ends the glide
    mouse: 2.4,        // how firmly the flight follows the camera while you steer with it
  },

  dive: { pull: 8, max: 88 },         // extra push towards the ground with crouch held, and the speed limit

  skim: {
    r: 3.1,            // distance from a sign or lamp that counts
    speed: 9,          // least speed that counts
    take: .34,         // charge taken from the lamp by a pass
    gain: 7,           // Lumen for a perfect pass
    thrust: 1.7,       // speed added by a perfect pass, given over `over` seconds
    over: .34,
    chain: 2.6,        // seconds to reach the next one
    chainMax: 6, chainGain: .14, chainThrust: .10,    // each link adds this share, up to chainMax links
    again: 3.5,        // seconds before the same lamp pays again
    topSpeed: 36,      // skims stop adding speed here
    pull: 3.2, pullR: 6.5,   // a slight draw towards a sign you are already passing close to
  },

  vent: { up: 11, r: 8.5, h: 30, ease: 7 },    // rising air over a vent: how fast the air climbs, how wide and how high it reaches, how quickly the fins feel it

  tether: {
    range: 36, minUp: 3.5, ahead: 11, over: 13,    // reach, least height of the hold, and where the ideal hold would be
    out: 2.2,          // the pivot sits this far out from the wall so he does not scrape it
    clear: 2.4,        // he is reeled in to clear the ground by this much
    reel: 12, min: 5,  // reel speed and shortest line
    winch: 1.6,        // Lumen for every metre he is lifted when there is no speed to trade for height
    steer: 7,          // sideways steering while swinging
    thrust: 5, burn: 7,   // push along the swing with the stick forward, and its Lumen per second
    loss: .035,        // share of energy lost each second
    cost: 4, top: 34,
    glideAt: 9,        // let go faster than this, high enough, and the fins open by themselves
  },

  dash: {
    v: 25, time: .15, cost: 9, wait: .34,     // the rig throws him
    dryV: 14, dryWait: .62,                   // a plain sidestep when the rig is empty, always there for dodging
    exit: 11.5,        // speed left after a ground dash with the stick held
    glide: 8.5,        // speed added when dashing out of a glide
    safe: .22,         // seconds of being untouchable (H.safe, read by combat)
  },

  slide: { from: 5.5, v: 11.6, brake: 6.4, end: 3.6, steer: 1.9, time: 1.25, wait: .7, jump: 1.06 },

  wall: {
    reach: .42,        // distance to a wall that still counts as touching
    from: 4.6,         // least speed along the wall
    v: 10.2, accel: 14,
    lift: 3.4, g: 7.6, time: 1.5,            // the run is a shallow arc
    upV: 10.3, upG: 15.5, upTime: .62,        // running straight up
    cling: .26, slip: 5.5,                   // hold on for a moment, then slip
    kickOut: 7.8, kickUp: 9.9, kickKeep: .92,
    again: .38,        // seconds before the same wall can be used again
    maxSame: 2,        // runs up the same wall without touching ground
    coyote: .12,
  },

  ledge: { reach: 2.42, low: .5, mantle: 1.42, grabV: 13, climb: .46, quick: .30, shimmy: 1.9, jumpUp: 10.2, auto: .10 },
  vault: { low: .5, high: 1.42, look: .13, time: .27, from: 3.2, drop: 2.4 },   // drop: he only hops over by himself when the floor behind is at most this much lower

  perch: { snap: 1.7, drop: 2.6, jump: 1.18 },

  land: {
    soft: 7, hard: 15, dive: 24,     // speeds into the ground that change the landing
    roll: .42, stop: .34, slam: .46, // seconds each takes out of your control
    keep: .92,                       // share of sideways speed kept by a roll
    ring: .16,                       // metres of shock ring for every m/s of a dive landing
  },

  drain: { rate: .62, many: 3, secs: 4.2, gain: 46, dark: .15, light: .45, hold: 28 },   // charge per second, least lamps at once, aim for a whole block in this time, Lumen in a whole block, blackout and relight levels, seconds a block stays dead before its lights begin to come back

  lumen: { max: 100, start: 60, floor: 24, trickle: 3.2 },   // he slowly recovers up to `floor`, so he is never stranded

  wing: { level: .06, steep: .52, from: .12, to: .80, ease: 5 },   // how far the ribs turn leading edge up (radians) in a level and in a steep glide, and the descent angles between
  air: { fade: .12 },                               // how fast he forgets the speed of the tram he jumped from, per second
  edge: { walk: 7, fly: 20, v: 13, turn: 12 },     // the end of the district: metres he can stray out on foot and in the air, most outward speed at the line, how early a glide starts to turn back
  recover: { every: .35, below: -26, time: .62, cost: 8 },   // safe places are remembered this often

  cam: {
    dist: 4.3, distAir: 5.0, distFly: 5.7, distFast: 8.4,     // how far back: running, jumping, gliding, very fast
    height: 1.56, heightFly: 1.0, shoulder: .42,
    fov: 1.02, fovFast: 1.34, fast0: 10, fast1: 48,           // view widens between these speeds
    ahead: .11, aheadMax: 3.4,                                // looks ahead of travel
    roll: .30, rollWall: .13, rollRun: .035,
    pitchMin: -1.32, pitchMax: 1.12, rest: -.13, restFly: -.31,
    turnHelp: 1.15, helpAfter: .9,                            // slow turn towards travel when the mouse is still
    flyHelp: 2.3, flyAfter: .38, flyTip: .55,                              // the same in flight, firmer, and from higher up (restFly) so the wings show
    out: 3.0, in: 17, feelIn: 9,                              // easing back out after an obstacle, pulling in, and drawing in before a corner
    radius: .24, min: .95,
    bend0: .45, bend1: 1.25, swing: 4.5, follow: .45,         // sliding along a wall: from which angle (radians) the distance shrinks and where it is nearly nothing, how fast the boom may swing round a corner, how much the view turns after him
    dip: .030, dipMax: .55, spring: 95, damp: 13,             // landing dip
    shake: .062, shakeRoll: .030, decay: 1.9, freq: 17,
    fight: 5.7, fightSide: .85, fightTurn: .5, fightR: 13, fightPull: .22, fightPitch: -.24,
  },
};
