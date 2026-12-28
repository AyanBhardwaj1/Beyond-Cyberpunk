// Every number that shapes how the Choir and the people of the ward behave.
export const hypot = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot makes garbage in hot loops
export const TYPE = {
  // bare: empty hands, carries no torch
  //           size          walk  wary  run  accel turn (rad/s)  ring radius, how often it is picked to attack, how far it sees
  choir_blade:   { r: .34, h: 1.76, hp: 60,  walk: 1.45, wary: 1.15, run: 5.6, acc: 17, turn: 8.5, ring: 3.5, pick: 1,   eye: 1,    weight: 1 },
  choir_brute:   { r: .46, h: 2.04, hp: 140, walk: 1.15, wary: .95,  run: 3.7, acc: 8,  turn: 4.2, ring: 4.3, pick: .75, eye: .85,  weight: 2.4, bare: true },
  choir_lantern: { r: .34, h: 1.80, hp: 50,  walk: 1.25, wary: 1.05, run: 4.3, acc: 12, turn: 5.5, ring: 8.5, pick: .45, eye: 1.25, weight: .9 },
  civilian:      { r: .30, h: 1.74, hp: 30,  walk: 1.30, wary: 1.60, run: 4.7, acc: 9,  turn: 6,   ring: 0,   pick: 0,   eye: 1,    weight: .8 },
};
export const LIGHT = { black: .06, bright: .30, auto: .72 };                     // W.city.lightAt values that count as darkness and as full light. auto: at boot, take bright from this share of the patrol points, so a retuned city still plays the same (0 = off)
export const SEE = {
  near: 5, far: 38,         // sight range = near + far * exposure, metres. Near halves for somebody who can hardly be seen
  dark: .13,                // exposure left in total darkness
  crouch: .52, still: .62,  // multipliers for crouching and for standing still
  beam: .08, touch: 2.6,      // share of torch light that counts on somebody who holds still, and how near (metres) a torch shows them anyway
  glide: 1.25,              // the open fins shine
  front: .62, side: 1.75,   // full sight inside this angle from the nose, none past the second (radians)
  gain: 2.5, floor: .22,    // suspicion per second at full view, and the least once they see anything
  calm: .62, wary: 1.15,    // how fast suspicion grows when at ease, and after they have been stirred up
  hold: 1.1, fade: .13,     // seconds before suspicion starts to fade, and how fast
  veil: .55, vague: .16, bump: .8,   // H.veil 0..1 (light bent round the suit): share of the sight range it takes, how much less a hunter makes of a glimpse, and the distance (metres) at which it hides nothing
  curious: .28, go: .52,    // suspicion that makes them stop and look, and walk over
};
export const HEAR = { range: 24, wall: .55, dark: 1.25, cap: .86 };           // metres at loudness 1; through walls; sharper in the dark; hearing alone never starts a fight
export const NERVE = { speed: 26, lag: .10, reach: 46 };                       // how fast a feeling travels through the Choir (m/s), the least delay, how far
export const BEAT = { calm: 72, wary: 88, fight: 104, peak: 142, up: 4, down: 2 };  // bpm, and the most it changes on one beat
// the ring. All in seconds: feints while he is busy with somebody (chance per beat), quiet spell after which the nearest goes at once, and after which somebody throws; least time between two throws; two on one beat from this many fighters on
export const PACE = { feint: .16, busy: .55, quiet: 1.9, dart: 2.5, darts: 6, two: 6, twoOdds: .4 };
export const LOSE = { light: 4.2, dark: 2.0 };                                 // seconds without seeing you before they give up the chase
export const SEARCH = { time: 34, wary: 55 };                                  // seconds of searching, then seconds of staying wary
export const COUNT = 28;                                                        // a calm gang counts itself every this many beats, and notices who is missing
export const DOZE = { sleep: 1e9, wake: 54, minds: 3 };                          // metres from the hero beyond which a calm gang only stands there, and from which it lives again; how many people may think in one frame
export const TORCH = { range: 15, angle: .34, lamp: 25, lampAngle: .24, on: .30, off: .55 };  // share of LIGHT.bright that turns torches on and off
export const RELIGHT = { wait: 26, rate: .13 };                                 // seconds before a lantern starts on the lamps (a drained block stays dead for 28 s whatever anyone does), then charge per second it gives those around it
