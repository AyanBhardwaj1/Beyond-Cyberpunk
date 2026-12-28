// Every number that decides how the Lark flies, comes and is filmed. Metres, seconds, radians, m/s.
export const T = {
  speed: { cruise: 29, top: 45, coast: 9, back: 5, accel: 17, boost: 38, brake: 50, drag: .16, dive: .55 },   // coast: what it keeps by itself when nobody touches anything
  boost: { cost: 11, kick: 7, least: 6 },        // Lumen per second, speed given at once, and what must be left to light it
  turn: { slow: 2.7, mid: 1.95, fast: 1.45, look: 3.6, brake: 1.45, lean: 1.06, g: 20, k: 74, c: 13.5 },      // turn rates standing, at cruise, at top speed; how hard it follows the view; the lean as a damped spring
  climb: { up: .92, down: -1.12, rate: 2.5, k: 5.2, level: -.13, gain: 1.12 },      // path angles, how briskly the nose follows, and the view angle that counts as level
  grip: { slow: 5.5, fast: 4.4, brake: 2.6, keep: .9 },     // how fast it stops sliding sideways, and the share of that speed it keeps as forward speed
  sink: 9, hover: 1.05, cushion: 2.6,             // C sinks this fast; least height over ground, and where the cushion begins to be felt
  hull: { r: .56, at: [1.25, 0, -1.25], thin: .24, up: .16 },       // three balls along the keel; posts and rails only count at the thin core
  wall: { bounce: .22, rub: .8, head: .80, climb: 9, turn: 6.5 },  // rub: share of speed lost each second while scraping
  dodge: { secs: .85, k: 1.15 },                 // how far ahead, in seconds, it leans away from a wall by itself, and how hard
  near: { reach: 3.6, speed: 17, wait: .30, lumen: 2 },      // passing something this close pays a little light
  edge: { soft: 4, hard: 17, top: 250, turn: 2.4, home: .95, low: 4 },          // metres outside the district, and the highest it goes. turn (rad/s) brings the nose round until it is within home (rad) of the way back. low: over nothing it does not sink below this
  call: { air: 1.15, ground: 1.75, near: .60, far: 85, over: 34, catch: 1.5, cool: .35, keep: 45, leave: 75 },    // seconds until it is with him, falling and standing; how far off it first shows; how long it waits unused, and how far he may walk before it goes home
  seat: { drop: .55, blend: .20, hips: [0, .315, -.36] },   // his feet, if he stood, would be this far under the keel; where his hips lie
  leap: { up: 8.2, on: 3.5, open: .16, from: 13 },   // speed given by jumping off, and seconds until the wings open
  cam: { dist: 5.4, far: 8.4, height: 1.12, fov: 1.04, fast: 1.42, roll: .30, ahead: .055, after: .55, help: 2.4, pitch: -.20, in: 16, out: 3.2, r: .26, back: .42 },
  flood: { reach: 46, half: .20, squint: .55, secs: 1.6, drain: 1.2 },
  scan: { r: 70, secs: 9, wait: 1.1 },
  tow: { reach: 30, pull: 24, len: 9, whip: 1.0, winch: 14 },
  rail: { reach: 5.5, slow: 7, out: .78 },
};
