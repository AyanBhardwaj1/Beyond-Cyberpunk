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
    brake: 24,         // slowing with the stick let go: two to three steps from a sprint
    brakeFight: 38,    // the same in a fight, where he has to stand at once
    catch: 190, catchFor: .7, catchLeft: .12,      // just landed and not pushing on, with the floor about to end: at most this hard (m/s²), for so long after the landing (s), and so much floor is left in front of him (m)
    backFrom: .35, backFor: 1.2, backStep: 2.4, backRoom: 3.5,      // the stick goes back as he comes down, or in the first backFrom seconds after it: that means stop, not run back. For so long (s) he only goes this fast (m/s) where the floor ends within this (m), and not over the edge. Letting go and pulling again runs
    brakeEdge: 60,     // and at most this hard when the floor ends before he would stand: he stops in front of the drop, if it can be done
    over: 3.2,         // slowing from above top speed (after a dash or a fast landing), gentle so speed is kept
    rampUp: .95,       // seconds of straight running from run to sprint
    rampDown: .30,     // seconds to lose the sprint
    turnSlow: 26,      // turning rate at a walk: next to instant
    turnFast: 6.2,     // turning rate at a sprint: you feel the weight
    cut: 8.7, cutBrake: 21, cutFrom: .5, cutFull: 1.3,      // a sharp turn costs speed: down to this, this quickly, from this angle still to go (radians) and fully from that one
    skidAngle: 2.1,    // turning further than this at speed plants a foot and pushes back
    spin: 15, spinFor: .34,   // turning round: radians per second of the hips, and how long he keeps to that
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
    coyote: .16,       // you may still jump this long after leaving an edge
    buffer: .25,       // jump, dash, line and slide pressed this early still count
    soon: .14,         // this close to the ground (seconds) a press means the next jump, higher up it means the wings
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

  dive: { pull: 8, max: 88,           // extra push towards the ground with crouch held, and the speed limit
    keep: .8,          // letting go of a dive opens the fins by itself and keeps this share of the speed the extra push gave. It carries him forward but never higher: climbing uses it up first
    fade: .16,         // and it fades by this share each second
    open: 5, from: 12, // least height and falling speed for the fins to open by themselves
  },

  pace: { fade: 20 },                 // his speed is remembered for a moment (lost at this rate per second): vaults, climbs and landings hand it back

  brush: { r: 2.6, floor: 2.2, push: 2.7, top: 34 },     // flying this close to a wall or a roof pushes him on (m/s each second), up to a speed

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
    fling: 2.4,        // speed added when he lets go on the way up
    glideAt: 9,        // let go faster than this, high enough, and the fins open by themselves
  },

  // a short tap on the line button, or any press while perched: the line takes hold of an edge in view and pulls him there in a straight line
  zip: { tap: .20, range: 52, near: 5.5, cone: .62, up: 26, down: 26, tries: 120,      // tries: how many edges he looks at before he gives up, most are hidden behind houses; seconds that still count as a tap, reach, least distance, how far off the view it may lie (radians), most height difference
    v: 34, from: 17, accel: 95, dry: 17, cost: 5,        // top speed, first speed, and the slow pull with an empty rig
    brake: 190,        // slowing into the perch
    exit: .82, hop: 5.2, jump: 9.6 },                    // stick held on arrival: this share of the speed is kept and he clears the edge; with jump he goes up as well

  // the line pulls him into something thin: how far to look for the way past it, in steps (m), how far beyond it must be free (m), how fast he goes aside and how much he still goes on (shares of his speed)
  slip: { give: .4,          // a line that brings him no nearer for so long (s) lets go
    step: .45, most: 1.8, ahead: 1.1, fast: .8, on: .4 },
  // suits with fly: 'cape'. The same line, longer and faster, and at the edge it throws him up past it instead of over it
  cape: { range: 78, near: 5.5, like: 38, cone: 1.15, up: 60, down: 34, tries: 120, v: 42, from: 22, accel: 130, dry: 34, cost: 0, brake: 190,      // like zip; like: the distance it likes best (m), tries: how many edges it looks at before it gives up, most are hidden behind houses
    exit: .74, hop: 19, jump: 22, free: .3,      // share of the speed kept forward, upward speed over the edge, the same with jump held (m/s), and how long he steers less (s)
    openAt: 3.5, openOver: 4.5,                  // the cape opens by itself when he rises no faster than this and has so much air under him
    diveTo: -1.15, diveRate: 4.2,                // held crouch in the glide: how steep he goes (radians) and how fast he tips over
    swoop: 1.8, swoopUp: .66, swoopFrom: 24, swoopEnd: 20,      // out of a dive faster than swoopFrom he pulls up by himself, so long, so steep at most (radians), until he has slowed to swoopEnd
    crest: .4 },                                 // H.crest: 1 when the cape opens at the top, gone after this (s); H.reel: 0..1 while the line pulls. Both only for looks

  // the line round a post: press it while steering towards a lamp post or pylon close by
  whirl: { reach: 4.2, from: 4.5, min: 1.35, max: 2.7, v: 12.5, gain: 5, top: 22, most: 5.6, fall: 4, exit: 1.07, hop: 3.2 },      // reach, least speed, radii, speed he is brought to, what the turn adds each second, most radians, gravity while he hangs out from it, speed and lift on letting go

  dash: {
    v: 25, time: .15, cost: 9, wait: .34,     // the rig throws him
    dryV: 14, dryWait: .62,                   // a plain sidestep when the rig is empty, always there for dodging
    exit: 14,          // speed left after a ground dash with the stick held
    glide: 8.5,        // speed added when dashing out of a glide
    safe: .22,         // seconds of being untouchable (H.safe, read by combat)
  },

  past: { leap: .75, leapSide: 2.6, leapEase: 6, leapTo: 7, bonk: 1.5, line: 4,      // jumping half behind a post: share of his speed that goes forward, most of it sideways (m/s), how fast that fades, up to which speed (m/s) a post beside him counts, and what a knock of his head against an edge may push him aside (m/s). line: leaping from car to car, how fast the drift across fades
    size: .8,        // things up to this half width (m) are small enough to walk round
    edge: .18,             // the corner of something big: this far (m) into it he still goes round
    spot: .35, spotFor: .7,      // stick held for so long (s) and not so far from the spot (m), though the way looks open: he tries another
    foot: 1.1,             // the low foot of a post, up to this half width (m): something stands on it, so he goes round
    gap: .05, ahead: .13,  // room he leaves beside them (m); how far ahead he looks, in seconds of running
    most: 1.1,             // running, he bends his way this much at most (rad); more than that and he runs up against it
    after: .1, free: .4,   // wedged for this long he looks for the way that is open, and keeps to it for so long (s)
    along: 1.25,           // up to this angle (rad) he goes along what stands in his way; further round only if his own way goes on behind it
    keep: .3 },            // the side he has chosen stays chosen this long (s)
  people: { r: .54,        // how far from the middle of a seated person he passes (m)
    knees: .12,            // that middle lies this far in front of the hips
    ahead: .2,             // seconds before he reaches one that he begins to bend his way
    patience: .3 },        // closed in by them for so long (s), he simply goes through

  slide: { under: .34,      // seconds ahead that he looks for something to slide under by himself
    from: 5.5, v: 11.6, brake: 6.4, end: 3.6, steer: 1.9, time: 1.25, wait: .7, jump: 1.06 },

  wall: { eave: 1.4, eaveV: 6.6, eaveUp: 4, eaveIn: 3,      // an eave or a balcony no deeper than this (m) does not end the way up: he goes round it at this speed. Up, In: how he leaves a balcony rail (m/s)
    underWait: .6, under: 3.2,      // his head meets something on the way up a wall: he pushes off with this (m/s)
    
    stand: .5, slant: .035, still: 5.7, roof: 1.2, slow: 1.8, slowV: 20,      // pushing against it from standing: after how long he slides along it or goes up, least slant for sliding, how high from standing, how deep the roof must be, and how fast he slides: slow with a small slant
    reach: .42,        // distance to a wall that still counts as touching
    from: 4.6,         // least speed along the wall
    v: 10.2, accel: 14,
    bleed: .16,        // above that he loses speed at this rate: a fast arrival stays fast
    lift: 3.4, g: 6.6, time: 1.8,            // the run is a shallow arc
    upV: 10.3, upG: 15.5, upTime: .62,        // running straight up
    fromRun: 9,        // running straight into a wall faster than this takes him up it
    turnUp: .62,       // share of the speed into a wall that becomes speed up it
    cling: .26, slip: 5.5,                   // hold on for a moment, then slip
    wait: .5,          // he holds on this much longer while light gathers for a launch
    kickOut: 7.8, kickUp: 9.9, kickKeep: 1,
    again: .38,        // seconds before the same wall can be used again
    maxSame: 2,        // runs up the same wall without touching ground
    coyote: .12,
    fast: 13,          // rising faster than this he does not take hold: a launch beside a wall carries him up along it
  },

  ledge: { feet: .45,      // hanging, his feet would be this close to a floor (m): too low to hang from
    hopFrom: 5, hopFall: -11, hopLow: .5,      // the same out of a jump or a fall: at least this fast, and not falling faster than this (m/s)
    skimT: .28, skimFree: .3, skimUp: 1.5, skimFrom: 8.5, skimTop: 24, skimSteep: -.75,      // gliding towards an edge that is up to skimUp (m) above his feet: so many seconds ahead he lifts himself over it, at least this fast, and keeps at most skimTop. skimFree: behind a parapet the way must be clear for so many seconds
    rush: 3,      // what he hangs from drives faster than this (m/s): what it passes does not shove him along the edge
    small: 4, smallK: 2.2, smallV: 3.4,      // a moving floor shorter than this (m) with nothing behind it: speed he comes up with per metre of floor, and at least
    reach: 2.62, low: .42, mantle: 1.5, grabV: 14, climb: .36, swift: .30, quick: .24, out: 5.2, keep: 14, shimmy: 3.0, jumpUp: 10.2, auto: .08, toward: .5, leave: .22, off: 8, offUp: 5 },       // toward: how squarely the stick must point at a wall before he takes hold of its edge. leave: held this long sideways at the end of a ledge or away from the wall, he springs off (off and up, m/s). out: speed after a climb with the stick held, keep: most speed a quick step up hands back
  vault: { deep2: 12, more: .37, side: .33, wide: 3.2, tall: 2.25, deep: .9, pull: .30, keep: .85, fast: 6, over: 5, press: .3, low: .5, high: 1.42, look: .13, time: .27, from: 3.2, drop: 2.4 },   // deep2: so high above water (m) he goes over a parapet by pushing, lower he stops. drop: a floor behind that is more than this much lower is a real drop. over: from this speed he goes over it all the same. press: slower than that, he goes once he has pressed against it this long

  perch: { snap: 1.7, drop: 2.6, jump: 1.18, out: 11 },

  land: {
    soft: 7, hard: 15, dive: 24,     // speeds into the ground that change the landing
    roll: .34, stop: .20, slam: .32, // seconds each takes out of your control
    onto: .60,                       // out of the air he is set onto an edge that is no higher than this above his feet, instead of glancing off it
    keep: .99,                       // share of sideways speed kept by a roll
    turn: .52, turnMax: 17,          // with the stick held, this share of the whole falling speed becomes running speed, up to turnMax
    ring: .16,                       // metres of shock ring for every m/s of a dive landing
  },

  drain: { rate: .62, many: 3, secs: 4.2, gain: 46, dark: .15, light: .45, hold: 28 },   // charge per second, least lamps at once, aim for a whole block in this time, Lumen in a whole block, blackout and relight levels, seconds a block stays dead before its lights begin to come back

  lumen: { max: 100, start: 60, floor: 24, trickle: 3.2 },   // he slowly recovers up to `floor`, so he is never stranded

  wing: { level: .06, steep: .52, from: .12, to: .80, ease: 5 },   // how far the ribs turn leading edge up (radians) in a level and in a steep glide, and the descent angles between
  air: { fade: .12 },                               // how fast he forgets the speed of the tram he jumped from, per second
  edge: { ease: 40, walk: 7, fly: 16, v: 13, vAir: 42, turn: 12, wind: 12 },     // the end of the district: metres he can stray out on foot and in the air, most outward speed at the line on foot and in the air (it sinks to nothing over those metres), how early a glide starts to turn back, over how many metres that turn grows to its full strength
  recover: { every: .35, below: -26, time: .62, cost: 8,   // safe places are remembered this often
    room: .5,          // ... and only where there is floor this far out on every side: not on a wall top, not on the rim
    again: 10,         // a second fall within this many seconds: he goes to the nearest wide floor instead, and pays no Lumen
    step: 1.5, far: 24, wide: 1.6 },   // looked for in rings this far apart, out to this far; so much floor on every side of it

  cam: {
    easeUp: 90, easeUpV: 5, settle: 70,                       // how fast the camera's own speed may change up and down (m/s2, and more for every m/s it lacks); how softly it comes down on a floor
    easeSide: 110, easeSideV: 7, catch: 10,                   // the same sideways, and how firmly it closes what it has fallen behind
    softShove: .3, softFar: 3,         // a wall sets the lens aside: more than this in one picture gives no speed (m), and it never strays further from its place than this (m)
    stairs: 18,     // on foot the camera follows his height through two dampings of this rate, so that it glides up a flight of stairs
    aimSide: .95, aimNear: .28, aimRate: 9,      // aiming a blaster, laser or launcher: how far to the side the lens stands (m), how much nearer (share), how fast it gets there
    soft: 650, softBack: 13, softHide: 24, softBlind: .07,   // the lens itself: most change of its speed (m/s2), how fast it goes back to its place; when he goes behind a corner: how fast it gives way (m/s) and how long he may be hidden for that (seconds)
    slack: .15,        // the point it hangs from may move this much in a frame (metres) before the boom gives way
    dist: 4.3, distAir: 5.0, distFly: 5.7, distFast: 8.4,     // how far back: running, jumping, gliding, very fast
    height: 1.56, heightFly: 1.0, shoulder: .42,
    fov: 1.02, fovFast: 1.40, fast0: 9, fast1: 42,            // view widens between these speeds
    ahead: .11, aheadMax: 3.4, aheadIn: 6.4,                                // looks ahead of travel
    roll: .30, rollWall: .13, rollRun: .035,
    pitchMin: -1.32, pitchMax: 1.12, rest: -.13, restFly: -.31,
    turnHelp: 1.55, helpAfter: .35,                           // turn towards travel when the hand is off the mouse: with keys alone he can run a whole route
    keepX: .44, keepY: .34, keepRate: 3.2,                                   // he never leaves this middle part of the picture (radians to the side, below)
    into: .15, intoRun: .035, intoMax: .17,                   // the picture looks a little into a turn (radians, by bank and by turning rate)
    flyHelp: 2.3, flyAfter: .38, flyTip: .55,                              // the same in flight, firmer, and from higher up (restFly) so the wings show
    out: 3.0, in: 17, feelIn: 9,                              // easing back out after an obstacle, pulling in, and drawing in before a corner
    radius: .24, min: .95,
    bend0: .45, bend1: 1.25, swing: 4.5, swingUp: 22, inUp: 900, blind: 1.5, foresee: .2, leadIn: 4.5, follow: .45,         // sliding along a wall: from which angle (radians) the distance shrinks and where it is nearly nothing, how fast the boom may swing round a corner, how much the view turns after him
    dip: .030, dipMax: .55, spring: 95, damp: 13, dipIn: 18,             // landing dip
    shake: .062, shakeRoll: .030, decay: 1.9, freq: 17,
    fight: 5.7, fightSide: .85, fightTurn: .5, fightR: 13, fightPull: .22, fightPitch: -.24,
  },
};
