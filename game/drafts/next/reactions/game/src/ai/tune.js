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
  thrust: .45,              // the least anybody on burning thrusters shows (H.flying), even if he hangs still in the dark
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
// what they do about his fighting style: those who wait stand this much farther out (m), every second one this much more (m), how fast the ring turns, how far out they step after their own blow (times the ring), two at once this often, heavy ones picked this much more, keep out of this angle in front of him (rad), least angle between two who come together
const AS_IS = { ring: 0, step: 0, turn: 1, back: 1.15, two: 1, heavy: 1, front: 0, apart: 1.2 };
export const STYLE = { street: AS_IS, muaythai: { ...AS_IS, ring: .3, turn: 2.6, back: 1.35 }, boxing: { ...AS_IS, ring: .5 }, wrestling: { ...AS_IS, step: 1.1, two: .35, apart: 1.9 }, wingchun: { ...AS_IS, heavy: 1.8 }, karate: { ...AS_IS, front: .55 } };
export const AIR = { hop: 1, wait: 1.4, leash: 13, tired: 1.3, cover: 14, stay: 2.5, out: 1.4, darts: 3, throws: .8, path: 2.5, late: 1.4, luck: .25 };      // seconds in the air that still count as a jump; seconds before they look for cover; metres he may drift before the ring follows, each time it waits longer; how far to cover, how long in it and out of it; seconds between throws at him, how often; how close to the path of a boost they jump, how close is too late, and how many get away even then
export const FIRE = { fade: .45, cover: 1.5, most: 3.2, front: .4, bolt: { heat: .5, loud: .34, near: 1.3, jump: .45 }, charge: { heat: 1.3, loud: .6, near: 2, jump: .8 }, beam: { heat: .11, loud: .4, near: 1.1, jump: .25 }, dart: { heat: .35, loud: .3, near: .9, jump: .35 }, own: { blaster: 1, laser: 1, launcher: 1 } };      // how fast fear of shots fades, from where on they take cover, the angle they leave free while he aims; by shot: how much it adds, how loud, how close to its line they notice, how many jump. own: noises that come as a shot already
export const LOSE = { light: 4.2, dark: 2.0 };                                 // seconds without seeing you before they give up the chase
export const SEARCH = { time: 34, wary: 55 };                                  // seconds of searching, then seconds of staying wary
export const COUNT = 28;                                                        // a calm gang counts itself every this many beats, and notices who is missing
export const DOZE = { sleep: 1e9, wake: 54, minds: 3 };                          // metres from the hero beyond which a calm gang only stands there, and from which it lives again; how many people may think in one frame
export const TORCH = { range: 15, angle: .34, lamp: 25, lampAngle: .24, on: .30, off: .55 };  // share of LIGHT.bright that turns torches on and off
export const RELIGHT = { wait: 26, rate: .13 };                                 // seconds before a lantern starts on the lamps (a drained block stays dead for 28 s whatever anyone does), then charge per second it gives those around it
