// Every attack, reaction and takedown as data. One timeline format for the hero and the Choir.
//
// A move has three parts: windup -> CONTACT -> active -> recover. Seconds, metres, radians.
//   by       which figures may use it ('halflight', 'choir_blade', 'choir_brute', 'choir_lantern')
//   windup   from start to contact. For the Choir this is the SHORTEST warning: combat stretches it so contact falls on W.beat
//   swing    (Choir) the last part of the windup, always this long: the visible commitment. Before it they hold, ready
//   active   contact stays live this long        recover  back to neutral after that
//   free     seconds after contact when the hero may cancel into anything else (chain, parry, dash, jump)
//   reach    distance between the two bodies' centres at contact        arc  half angle it covers
//   range    (Choir) [min, max] distance to the target at which starting it makes sense (AI reads it through W.combat.options)
//   step     (Choir) metres it may travel by itself during the swing
//   damage, push (m/s along the hit), lift (m/s up), stun (s)
//   kind     light | heavy | burst | throw | takedown        effect  stagger | trip | down | launch | fling | pin | blind | hoist
//   blows    (Choir) beats after the first contact at which it strikes again, e.g. [1]
//   off      (enemies without the Choir's rhythm) 0..1: contact this part of a beat after the beat, e.g. .5        over  parried over the top, like a brute's blow
//   parry    'yes' | 'perfect' (only a perfect parry works) | 'no' (evade it)
//   hop      (Choir) low enough to jump over        quake  (Choir) metres of ground wave, felt only with feet on the ground
//   place    high | mid | low: where it lands, for the way the other body gives. If missing it follows from kind and reach
//   like     (moves of a suit) the normal move in whose place it stands, e.g. 'reap'. H.suit.set = { reap: 'my_reap' } makes the swap; the role decides all special cases
//   at, hit  (moves of a suit) functions: at(H, act, m) once at contact, also when nobody is there; hit(H, to, act, m) after it has landed on somebody
//   limb     what touches the other at contact: handR footR elbowR kneeR hands feet, or 'hold' (he has hold of them). Named for the clip as written: with act.mirror it is the other side
//   safe     the hero cannot be hurt during it        back  thrown behind him        clip  name in clips.js if not the move's own        mirror  play it left-right
export const MOVES = {
  // ---- Halflight: the chain. Open hands, turns and trips: he moves people, he does not batter them
  palm:        { by: ['halflight'], place: 'high', limb: 'handR', windup: .10, active: .05, recover: .24, free: .05, reach: 1.25, arc: 1.0, damage: 9,  push: 2.2, lift: 0,   stun: .50, kind: 'light', effect: 'stagger' },
  palm_off:    { by: ['halflight'], place: 'high', limb: 'handR', windup: .10, active: .05, recover: .24, free: .05, reach: 1.25, arc: 1.0, damage: 9,  push: 2.2, lift: 0,   stun: .50, kind: 'light', effect: 'stagger', clip: 'palm', mirror: true },
  turn:        { by: ['halflight'], place: 'high', limb: 'handR', windup: .13, active: .06, recover: .24, free: .06, reach: 1.20, arc: 1.4, damage: 10, push: 2.8, lift: 0,   stun: .60, kind: 'light', effect: 'stagger' },
  reap:        { by: ['halflight'], place: 'low', limb: 'footR', windup: .14, active: .07, recover: .26, free: .07, reach: 1.25, arc: 1.3, damage: 10, push: 1.2, lift: 1.5, stun: .90, kind: 'light', effect: 'trip' },
  elbow_back:  { by: ['halflight'], place: 'mid', limb: 'elbowR', windup: .10, active: .05, recover: .24, free: .05, reach: 1.20, arc: 1.2, damage: 10, push: 2.6, lift: 0,   stun: .55, kind: 'light', effect: 'stagger', back: true },
  heel_back:   { by: ['halflight'], place: 'mid', limb: 'footR', windup: .12, active: .06, recover: .26, free: .06, reach: 1.50, arc: 1.0, damage: 12, push: 5.0, lift: 0,   stun: .65, kind: 'light', effect: 'stagger', back: true },
  // closing the gap
  step_palm:   { by: ['halflight'], place: 'mid', limb: 'handR', windup: .15, active: .06, recover: .24, free: .06, reach: 1.30, arc: 1.0, damage: 10, push: 3.5, lift: 0,   stun: .55, kind: 'light', effect: 'stagger' },
  leap_knee:   { by: ['halflight'], place: 'high', limb: 'kneeR', windup: .21, active: .08, recover: .28, free: .07, reach: 1.25, arc: 1.0, damage: 12, push: 5.5, lift: 1.0, stun: .75, kind: 'light', effect: 'stagger', leap: 1 },
  // endings: which one depends on rhythm (on the beat, held back, or neither) and on what is around
  both_palms:  { by: ['halflight'], place: 'mid', limb: 'hands', windup: .19, active: .08, recover: .34, free: .11, reach: 1.45, arc: 1.2, damage: 20, push: 9,   lift: 3.2, stun: 1.2, kind: 'heavy', effect: 'down' },
  over:        { by: ['halflight'], limb: 'hold', windup: .21, active: .10, recover: .34, free: .13, reach: 1.20, arc: 1.4, damage: 21, push: 12,  lift: 4.2, stun: 1.5, kind: 'throw', effect: 'fling', safe: true },
  lift_palm:   { by: ['halflight'], place: 'high', limb: 'handR', windup: .18, active: .08, recover: .30, free: .09, reach: 1.30, arc: 1.2, damage: 14, push: 1.0, lift: 8.2, stun: 1.3, kind: 'heavy', effect: 'launch', rise: 6.8 },
  wall_throw:  { by: ['halflight'], limb: 'hands', windup: .20, active: .10, recover: .34, free: .12, reach: 1.20, arc: 1.4, damage: 18, push: 13,  lift: 1.8, stun: 1.6, kind: 'throw', effect: 'fling', clip: 'both_palms', safe: true },
  ledge_throw: { by: ['halflight'], limb: 'hold', windup: .22, active: .10, recover: .34, free: .13, reach: 1.20, arc: 1.4, damage: 10, push: 9,   lift: 3.0, stun: 1.6, kind: 'throw', effect: 'fling', clip: 'over', safe: true },
  counter:     { by: ['halflight'], limb: 'hold', windup: .16, active: .09, recover: .30, free: .10, reach: 1.25, arc: 1.6, damage: 26, push: 11,  lift: 3.4, stun: 1.5, kind: 'throw', effect: 'fling', safe: true },
  pin:         { by: ['halflight'], limb: 'hands', windup: .22, active: .10, recover: .30, free: .09, reach: 1.15, arc: 3.2, damage: 21, push: 0,   lift: 0,   stun: 1.6, kind: 'heavy', effect: 'pin', low: true, safe: true },
  // endings that use what is there: a wall behind them, a wall behind him, a rail, a crate
  wall_turn:   { by: ['halflight'], limb: 'hold', windup: .22, active: .10, recover: .32, free: .12, reach: 1.20, arc: 1.4, damage: 19, push: 13,  lift: 1.4, stun: 1.6, kind: 'throw', effect: 'fling', clip: 'counter', safe: true, how: 'wall' },
  wall_spring: { by: ['halflight'], limb: 'feet', windup: .46, active: .08, recover: .30, free: .12, reach: 1.45, arc: 3.2, damage: 26, push: 12,  lift: 3.5, stun: 1.6, kind: 'heavy', effect: 'fling', safe: true, over: true, how: 'spring' },
  rail_fold:   { by: ['halflight'], limb: 'hold', windup: .22, active: .10, recover: .32, free: .13, reach: 1.20, arc: 1.4, damage: 20, push: 4.2, lift: 7.4, stun: 1.6, kind: 'throw', effect: 'fling', safe: true, how: 'rail', over_rail: true },
  prop_throw:  { by: ['halflight'], limb: 'hold', windup: .21, active: .10, recover: .32, free: .13, reach: 1.20, arc: 1.4, damage: 18, push: 11,  lift: 1.6, stun: 1.5, kind: 'throw', effect: 'fling', clip: 'over', safe: true, how: 'crate' },
  // nobody in reach: two quick steps towards them, and the blow follows by itself
  close_in:    { by: ['halflight'], windup: .16, active: 0, recover: .16, free: 0, reach: 1.3, kind: 'step' },
  // finishers for a group, earned by an unbroken flow: 8 blows for the first, 16 for the second
  carousel:    { by: ['halflight'], limb: 'hold', windup: .22, active: .86, recover: .34, free: .98, reach: 1.15, arc: 3.2, damage: 28, push: 13, lift: 3.4, stun: 1.6, kind: 'throw', effect: 'fling', safe: true, group: 1, sweep: 2.7 },
  undertow:    { by: ['halflight'], limb: 'hands', windup: .34, active: .62, recover: .42, free: .74, reach: 8.5, arc: 3.2, damage: 52, push: 4.5, lift: 4.6, stun: 2.0, kind: 'heavy', effect: 'down', safe: true, group: 2, most: 7 },
  // a tool thrown in between two blows
  weave:       { by: ['halflight'], limb: 'handL', windup: .10, active: .05, recover: .22, free: .06, reach: 6, kind: 'gear' },
  // air
  air_palm:    { by: ['halflight'], place: 'high', limb: 'handR', windup: .11, active: .06, recover: .22, free: .06, reach: 1.45, arc: 1.4, damage: 8, push: 1.2, lift: 3.4, stun: .80, kind: 'light', effect: 'launch', air: true },
  air_turn:    { by: ['halflight'], place: 'high', limb: 'footR', windup: .13, active: .07, recover: .24, free: .07, reach: 1.45, arc: 1.6, damage: 10, push: 1.6, lift: 3.4, stun: .80, kind: 'light', effect: 'launch', air: true },
  air_drive:   { by: ['halflight'], limb: 'hands', windup: .16, active: .08, recover: .30, free: .11, reach: 1.45, arc: 1.6, damage: 18, push: 3,   lift: -13, stun: 1.5, kind: 'heavy', effect: 'fling', air: true },
  swoop:       { by: ['halflight'], limb: 'feet', windup: .30, active: .08, recover: .32, free: .11, reach: 1.35, arc: 1.4, damage: 17, push: 9,   lift: 2.6, stun: 1.2, kind: 'heavy', effect: 'down', air: true },
  air_wheel:   { by: ['halflight'], limb: 'feet', windup: .16, active: .22, recover: .26, free: .16, reach: 1.50, arc: 3.2, damage: 11, push: 3.0, lift: 3.6, stun: .9, kind: 'light', effect: 'launch', air: true, wheel: 2.3 },
  slam:        { by: ['halflight'], windup: .16, active: .10, recover: .42, free: .26, reach: 4.5,  arc: 3.2, damage: 24, push: 6.5, lift: 3.6, stun: 1.2, kind: 'heavy', effect: 'down', drop: true, safe: true },
  sweep:       { by: ['halflight'], limb: 'footR', windup: .10, active: .34, recover: .28, free: .22, reach: 1.45, arc: 1.9, damage: 12, push: 2.4, lift: 2.6, stun: 1.0, kind: 'light', effect: 'down', slide: 9 },
  // guard
  guard:       { by: ['halflight'], windup: 0, active: .24, recover: .18, free: .24, kind: 'guard' },
  parry_side:  { by: ['halflight'], windup: 0, active: .10, recover: .26, free: .05, kind: 'guard', safe: true },
  parry_over:  { by: ['halflight'], windup: 0, active: .10, recover: .28, free: .06, kind: 'guard', safe: true },
  parry_back:  { by: ['halflight'], windup: 0, active: .16, recover: .24, free: .10, kind: 'guard', safe: true },      // from behind: he takes the arm over his shoulder and they land in front of him
  parry_two:   { by: ['halflight'], windup: 0, active: .16, recover: .26, free: .10, kind: 'guard', safe: true },      // from two sides: he drops, and they meet each other
  parry_catch: { by: ['halflight'], windup: 0, active: .22, recover: .22, free: .16, kind: 'guard', safe: true },      // something thrown: caught, once round, and back where it came from
  // bursts of light. cost is Lumen
  gather:      { by: ['halflight'], windup: .17, active: 0, recover: .25, free: .17, kind: 'burst', cost: 0 },
  wave:        { by: ['halflight'], windup: .08, active: .10, recover: .36, free: .20, reach: 4.6, arc: 3.2, damage: 8,  push: 9, lift: 3.0, stun: 1.0, kind: 'burst', effect: 'down', cost: 24, safe: true },
  shield:      { by: ['halflight'], windup: 0, active: 2.2, recover: .22, free: 0, kind: 'burst', cost: 6, drain: 16 },
  flare:       { by: ['halflight'], windup: .20, active: .10, recover: .34, free: .16, reach: 9, arc: 3.2, damage: 0, push: 0, lift: 0, stun: 2.8, kind: 'burst', effect: 'blind', cost: 20 },
  // silent takedowns
  hush_back:   { by: ['halflight'], windup: .50, active: .60, recover: .36, free: .55, reach: 1.0, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .62, safe: true, loud: 0, how: 'behind' },
  hush_drop:   { by: ['halflight'], windup: .55, active: .20, recover: .45, free: .40, reach: 1.2, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .25, safe: true, loud: 3, how: 'above' },
  hush_hoist:  { by: ['halflight'], windup: .55, active: .90, recover: .35, free: .85, reach: 9,   arc: 3.2, damage: 999, kind: 'takedown', effect: 'hoist', safe: true, loud: 0, how: 'perch' },
  // crates, only if the city offers them
  crate_lift:  { by: ['halflight'], windup: .20, active: .24, recover: .10, free: .24, kind: 'throw' },
  crate_hurl:  { by: ['halflight'], windup: .20, active: .08, recover: .30, free: .16, damage: 26, push: 9, lift: 3, stun: 1.45, kind: 'throw', effect: 'down' },

  // ---- The Choir. Contact always lands on the beat; the body tells you first, then the cords brighten
  blade_cut:   { by: ['choir_blade'], either: true,   windup: .62, swing: .17, active: .07, recover: .52, reach: 1.75, arc: .85, range: [0, 2.6],   step: 1.1, damage: 11, push: 3.0, stun: .32, kind: 'light', parry: 'yes' },
  blade_low:   { by: ['choir_blade'], either: true,   windup: .66, swing: .18, active: .07, recover: .56, reach: 1.75, arc: .9,  range: [0, 2.4],   step: .9,  damage: 10, push: 2.0, stun: .36, kind: 'light', parry: 'yes', hop: true },
  blade_lunge: { by: ['choir_blade'], either: true,   windup: .78, swing: .20, active: .08, recover: .70, reach: 1.70, arc: .55, range: [2.2, 4.8], step: 3.4, damage: 12, push: 4.5, stun: .40, kind: 'light', parry: 'yes' },
  blade_twin:  { by: ['choir_blade'], either: true,   windup: .66, swing: .16, active: .07, recover: .66, reach: 1.75, arc: .85, range: [0, 2.4],   step: .9,  damage: 9,  push: 2.0, stun: .28, kind: 'light', parry: 'yes', blows: [1] },
  blade_cross: { by: ['choir_blade'],   windup: .74, swing: .18, active: .07, recover: .68, reach: 1.65, arc: 1.1, range: [0, 2.5],   step: 1.2, damage: 12, push: 3.6, stun: .38, kind: 'light', parry: 'yes' },      // arms wide open, then both batons close from the two sides
  blade_dart:  { by: ['choir_blade'], either: true,   windup: .86, swing: .36, active: .05, recover: .60, reach: 12.5, arc: .5, range: [3.4, 11],  step: 0,   damage: 8,  push: 2.0, stun: .28, kind: 'light', parry: 'yes', ray: true, toss: true },      // a splinter of cord light, thrown
  brute_swing: { by: ['choir_brute'], either: true,   windup: .95, swing: .26, active: .10, recover: .85, reach: 2.15, arc: 1.3, range: [0, 3.0],   step: 1.2, damage: 17, push: 7.5, stun: .55, kind: 'heavy', parry: 'yes' },
  brute_heave: { by: ['choir_brute'], either: true, windup: 1.05, swing: .28, active: .10, recover: .95, reach: 2.0, arc: .9, range: [0, 2.8],   step: 1.4, damage: 18, push: 3.2, lift: 4.4, stun: .60, kind: 'heavy', parry: 'yes' },      // from the floor upwards: he is lifted, not flung away
  brute_crush: { by: ['choir_brute'],   windup: 1.2, swing: .28, active: .10, recover: 1.1, reach: 2.40, arc: 1.1, range: [0, 3.2],   step: 1.0, damage: 24, push: 5.0, stun: .80, kind: 'heavy', parry: 'perfect', quake: 2.6 },
  brute_haul:  { by: ['choir_brute'],   windup: 1.0, swing: .30, active: .12, recover: 1.0, reach: 1.70, arc: .7,  range: [.8, 3.4],  step: 2.0, damage: 16, push: 10,  lift: 4.5, stun: .90, kind: 'throw', parry: 'no' },
  lantern_jab: { by: ['choir_lantern'], windup: .70, swing: .18, active: .07, recover: .62, reach: 2.05, arc: .6,  range: [0, 2.7],   step: .7,  damage: 8,  push: 6.0, stun: .34, kind: 'light', parry: 'yes' },
  lantern_glare: { by: ['choir_lantern'], windup: 1.3, swing: .30, active: .12, recover: .80, reach: 14, arc: .35, range: [4, 13],    step: 0,   damage: 7,  push: 1.0, stun: .45, kind: 'burst', parry: 'yes', ray: true },
};

// Reactions. secs is how long they last when nothing else decides it (stun does, for staggers)
export const REACTIONS = {
  hurt_front: { secs: .5 }, hurt_back: { secs: .5 }, hurt_left: { secs: .5 }, hurt_right: { secs: .5 },
  falter:    { secs: .8 },     // the shared rhythm broke: hands to the head, a step lost
  parried:   { secs: 1.2 },    // own force sent past them
  dazzled:   { secs: 2.8 },
  tripped:   { secs: .55 },    // on the way down, close to the ground
  thrown:    { secs: 9 },      // in the air until something stops it
  splat:     { secs: .45 },    // pressed against a wall for a moment
  lying:     { secs: 1.4 },    // on the ground, can be pinned
  rise:      { secs: .75 },
  asleep:    { secs: 9 },      // the pose for someone pinned or put to sleep: the recovery position. He is a medic
  swung:     { secs: 9 },      // held by the wrists and whirled round
  roped:     { secs: 9 },      // a line of light has them
  held:      { secs: 9 },      // during a takedown the hero places them
  hoisted:   { secs: 9 },
  hanging:   { secs: 9 },      // caught by a line of light
  out:       { secs: 9 },      // out of the fight, asleep or pinned
};

// Health and how hard each figure is to move. poise: stagger needed before light hits interrupt an attack
// big ones: thrown and turned less, answered over the top
export const bigOf = a => a.figure === 'choir_brute' || a.crew?.big === true;
export const FIGURES = {
  // thick: how far the body rests above the pose when it lies on the ground, metres
  halflight:     { hp: 100, poise: 0,   weight: 1, thick: .02 },
  choir_blade:   { hp: 105, poise: 0,   weight: 1, thick: .03 },
  choir_brute:   { hp: 250, poise: 1.5, weight: 1.75, thick: .11 },
  choir_lantern: { hp: 80,  poise: 0,   weight: .95, thick: .04 },
};

// what the AI chooses from: [{ name, min, max, windup }] in metres and seconds. The move somebody used last is left out,
// so nobody does the same thing twice running. Lists are made once and shared: read only
export const optionsOf = (figure, last) => { const l = LISTS[figure]; return l ? l.without[last] ?? l : NONE; };
const NONE = [], LISTS = {};
export const roleOf = m => m.like ?? m.name;
for (const n in MOVES) { const m = MOVES[n]; m.name = n; m.clip ??= n; for (const f of m.by) if (f !== 'halflight') (LISTS[f] ??= []).push({ name: n, min: m.range[0], max: m.range[1], windup: m.windup }); }
for (const f in LISTS) { const l = LISTS[f]; l.without = {}; if (l.length > 1) for (const o of l) l.without[o.name] = l.filter(q => q !== o); }
for (const n in REACTIONS) REACTIONS[n].name = n;
