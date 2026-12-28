// Numbers and words of the machines, in one place. Metres, seconds, radians.
export const CUE = { yes: [.25, .85, 1], perfect: [1, .86, .55], no: [1, .30, .22] };                      // the same three colours as in combat
export const MOOD = { calm: [1, .74, .42], look: [1, .40, .06], hunt: [.16, .78, 1], no: [1, .20, .10], hurt: [1, .16, .08], off: [.10, .07, .05] };      // the light ring: cream, amber, cyan
export const LAMP = { state: 0, eye: 1, beacon: 2, joint: 3, hold: 4, belly: 5, extra: 6, spare: 7 };        // material 8..15 in the shader
// added to combat's table of moves when the machines load. Same fields as in combat/moves.js
export const MOVES = {
  warden_gust: { by: ['warden'], windup: .95, swing: .32, active: .30, recover: .55, reach: 8.5, arc: .50, range: [2.5, 7.5], step: 0, damage: 5, push: 12, lift: 3.2, stun: .5, kind: 'heavy', parry: 'no' },
  warden_grab: { by: ['warden'], windup: .90, swing: .36, active: .10, recover: .80, reach: 1.75, arc: 3.2, range: [2.5, 10], step: 9, damage: 5, push: 1, lift: 0, stun: .35, kind: 'light', parry: 'yes' },
  mule_stamp: { by: ['mule'], windup: 1.05, swing: .30, active: .08, recover: .95, reach: 5.2, arc: 3.2, range: [0, 5], step: 0, damage: 18, push: 8, lift: 4, stun: .9, kind: 'heavy', parry: 'no', hop: true },
  mule_charge: { by: ['mule'], windup: 1.15, swing: .30, active: 1.7, recover: .7, reach: 1.55, arc: 1.2, range: [6, 19], step: 0, damage: 24, push: 13, lift: 4.4, stun: 1, kind: 'heavy', parry: 'no' },
  mule_shove: { by: ['mule'], windup: .74, swing: .28, active: .10, recover: .55, reach: 2.5, arc: 1.0, range: [0, 3.2], step: 1.2, damage: 12, push: 9, lift: 2.8, stun: .7, kind: 'heavy', parry: 'yes' },
  needle_shot: { by: ['needle'], windup: 1.75, swing: .42, active: .06, recover: .7, reach: 48, arc: .05, range: [6, 46], step: 0, damage: 20, push: 9, lift: 3, stun: .7, kind: 'heavy', parry: 'yes' },
  needle_sweep: { by: ['needle'], windup: .74, swing: .26, active: .08, recover: .5, reach: 2.9, arc: 1.4, range: [0, 3.2], step: 0, damage: 11, push: 10, lift: 2.6, stun: .6, kind: 'heavy', parry: 'yes' },
  cond_sweep: { by: ['choir_conductor'], windup: .62, swing: .24, active: .10, recover: .50, reach: 2.5, arc: 1.5, range: [0, 3.6], step: 1.3, damage: 9, push: 5, lift: 0, stun: .4, kind: 'light', parry: 'yes', blows: [1, 1] },
  cond_thrust: { by: ['choir_conductor'], windup: .70, swing: .26, active: .10, recover: .70, reach: 2.9, arc: .55, range: [1.4, 5.4], step: 2.6, damage: 13, push: 8, lift: 2.6, stun: .6, kind: 'heavy', parry: 'yes' },
  cond_drop: { by: ['choir_conductor'], windup: 1.05, swing: .30, active: .08, recover: 1.0, reach: 2.2, arc: 3.2, range: [0, 5], step: .8, damage: 16, push: 8, lift: 4, stun: .8, kind: 'heavy', parry: 'no', hop: true, quake: 5.4 },
  cond_string: { by: ['lamp'], windup: 2.2, swing: .30, active: .10, recover: .3, reach: 14, arc: 3.2, range: [0, 14], step: 0, damage: 12, push: 5, lift: 0, stun: .4, kind: 'light', parry: 'no', hop: true },
  cond_stone: { by: ['lamp'], windup: 1.4, swing: .30, active: .10, recover: .3, reach: 1.7, arc: 3.2, range: [0, 9], step: 0, damage: 13, push: 5, lift: 2.4, stun: .5, kind: 'heavy', parry: 'no' },
  cradle_lift: { by: ['cradle'], windup: 1.7, swing: .45, active: .08, recover: .6, reach: 1.35, arc: 3.2, range: [0, 16], step: 0, damage: 0, push: 0, lift: 0, stun: .3, kind: 'light', parry: 'yes' },
  cradle_set: { by: ['cradle'], windup: 1.6, swing: .34, active: .08, recover: .6, reach: 1.75, arc: 3.2, range: [0, 16], step: 0, damage: 19, push: 8, lift: 3, stun: .7, kind: 'heavy', parry: 'no' },
};
export const TUNE = {
  cradle: { lock: 64, rise: 1.34, first: 1.6, turn: .908, near: 3.2, wide: [1.5, 1.4], far: 8.8, meet: 2.8, slide: .9, rim: 3.2, every: [3.1, 3.6, 2.3], lift: [9, 11, 7.5], linger: 3.4, slew: 1.5, knocks: 3, top: 14.42, falls: 6 },
  conductor: { hp: 540, borders: [.68, .36], bpm: [96, 108, 132], closed: .30, open: 1.25, breath: 3, parried: 4, perfect: 6, circle: 2.7, lamp: 24, dark: 13, chord: 3, fallen: 9, hang: 10, catch: 1.6, saves: 3 },
  needle: { hp: 270, side: .55, top: 1.5, open: 1.5, over: 2, crawl: 2.6, quick: 6.2, zip: 21, range: 46, sight: 32, angle: .24, rest: [1.2, 2.1], shots: 3, pull: 27, dazed: [2.6, 3.4], stays: 90 },
  mule: { hp: 330, plate: 46, thick: .10, bare: 1.1, open: 1.7, walk: 2.3, stalk: 3.4, turn: 1.7, charge: 14.5, run: 21, range: 24, angle: .30, rest: [.9, 1.8], dazed: 3.8, parried: [2.2, 3.2], patience: 2.0, stays: 90 },
  warden: { hp: 92, cruise: 4.2, chase: 10.5, accel: 13, high: 5.6, hunt: 4.1, range: 27, angle: .23, keep: 6.2, rest: [1.5, 2.6], first: 1.3, reel: [2.3, 3.5], carry: 3.4, carryV: 8, presses: 5, ride: 5.2, rideV: 12.5, throwV: 25, blast: 3.6, stays: 50 },
};
export const WORDS = {
  cradle: {
    p1: ['Person on the edge. Stay where you are. I am building you a floor.', 'Floor one. Floor two. Mind the gap.'], p2: ['Orders lost. Continuing with the last good ones.', 'I will hold the floors apart. Nobody is to go near the edge.'], p3: ['No more orders. Forty people. I counted thirty-one.', 'I am still listening. Is there anyone?'],
    pull: 'Pull up to the light',
    lift: ['I have you in sight. Do not jump.', 'Basket coming down.', 'Step in, please.'], grab: ['There. I have you.', 'One person. Going down.'], put: ['You are safe here. Please wait for the others.'], set: ['Setting a floor. Stand clear.', 'Mind your heads.'], loose: ['That was holding something.', 'I do not need that to lift.'], fetch: ['Falling. Falling. I have you.'], under: ['There is a floor under you.', 'Floor here. Step on.'],
    knock: ['One.', 'Two. I hear you.', 'Three knocks. That is the call. Everyone is down?'], end: ['Then I can set the hook down. Thank you for telling me.'] },
  conductor: {
    p1: ['You came. Fourteen months late, and you came.', "Keep the time. That's all I ever asked of anyone."], p2: ['Listen to them. Not one of them is frightened.', "I'll put you between two people you like."], p3: ['It held before. It held till nine.', "Don't let go. Nobody let go."],
    count: ['Two. Three. Four.', 'And again. From the top.', 'You are rushing.'], open: ['One moment.', 'Where were we?', 'No. From one.'], chord: ['They have stopped. Why have they stopped?', 'Sing. Please.'], save: ['You caught them.', 'That is two people. Two.', 'All of them. You caught all of them.'], end: ["Nine. Nine. What's after nine?"], hang: ["I can't hold it!", 'It is slipping!', 'Please. Underneath me!'] },
  needle: {
    roam: ['Is there anyone at the window?', 'Line team, north side. Show me a hand.', 'Please stand where I can see you.'], look: ['A light. Wait there.', 'I think someone is on the edge.'], hunt: ['Found you. A line is coming over.', 'Please stay on the ledge.'],
    shot: ['Line coming over.', 'Hold out your hands.', 'Catch it, please.'], caught: ['Good catch. Pulling you in.', 'Line is tight. Hold on.'], close: ['Too close to the drum, please.'], open: ['The drum is hot. Do not touch the drum.', 'Winch fault. Winch fault.'], move: ['Changing sides.', 'Next window.'], lost: ['The ledge is empty. Good.'],
    end: ['The line is fast. One at a time, please.', 'You can cross now. I will hold it.'] },
  mule: {
    roam: ['Water and blankets. Water and blankets.', 'Please keep to the left of the carrier.', 'Next stop, Tenfold. Next stop, Tenfold.'], look: ['Is somebody in the road?', 'Please step where I can see you.'], hunt: ['The way is blocked. Clearing the way.', 'Obstacle. One.'],
    charge: ['Coming through. Coming through.', 'Mind yourselves, please.'], stamp: ['Checking the ground.', 'Please keep clear of the legs.'], open: ['Cover lost. Joints exposed.', 'Service needed. Service needed.'], back: ['One seated. Please hold the rail.'], lost: ['Way is clear. Thank you.'],
    end: ['Load delivered. Step up, please, there is room.', 'This is my stop. Blankets are on the left.'] },
  warden: {
    roam: ['This is a Meridian rescue unit. Please show a light.', 'If you can hear me, knock three times.', 'This building is not safe. I can take two.'],
    look: ['Is someone there?', 'I heard you. Please wave.', 'Hold still. I am coming to look.'], hunt: ['Found you. Stay where you are.', 'One person. Awake. Moving.', 'Do not be frightened. I can see you now.'],
    gust: ['Stand clear of the fan.', 'Stand clear.'], grab: ['Give me your hands.', 'Arms up, please.'], carry: ['I have you. Do not let go.', 'You are being taken to your group.'], drop: ['Here we are. Mind your step.'],
    lost: ['Please show a light. Please show a light.', 'I had you. Where are you?'], ride: ['Rail in use. One passenger.', 'Please hold on with both hands.'], thrown: ['Overloaded. Overloaded.'],
    end: ['Everyone is down. You are safe. Hold the rail.', 'Last one out. Thank you for your patience.', 'No one left up here. Resting now.'] },
};
