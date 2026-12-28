// Numbers and words of the machines, in one place. Metres, seconds, radians.
export const CUE = { yes: [.25, .85, 1], perfect: [1, .86, .55], no: [1, .30, .22] };                      // the same three colours as in combat
export const MOOD = { calm: [1, .74, .42], look: [1, .40, .06], hunt: [.16, .78, 1], no: [1, .20, .10], hurt: [1, .16, .08], off: [.10, .07, .05] };      // the light ring: cream, amber, cyan
export const LAMP = { state: 0, eye: 1, beacon: 2, joint: 3, hold: 4, belly: 5, extra: 6, spare: 7 };        // material 8..15 in the shader
// added to combat's table of moves when the machines load. Same fields as in combat/moves.js
export const MOVES = {
  warden_gust: { by: ['warden'], windup: .95, swing: .32, active: .30, recover: .55, reach: 8.5, arc: .50, range: [2.5, 7.5], step: 0, damage: 5, push: 12, lift: 3.2, stun: .5, kind: 'heavy', parry: 'no' },
  warden_grab: { by: ['warden'], windup: .90, swing: .36, active: .10, recover: .80, reach: 1.75, arc: 3.2, range: [2.5, 10], step: 9, damage: 5, push: 1, lift: 0, stun: .35, kind: 'light', parry: 'yes' },
};
export const TUNE = {
  warden: { hp: 92, cruise: 4.2, chase: 10.5, accel: 13, high: 5.6, hunt: 4.1, range: 27, angle: .23, keep: 6.2, rest: [1.5, 2.6], first: 1.3, reel: [2.3, 3.5], carry: 3.4, carryV: 8, presses: 5, ride: 5.2, rideV: 12.5, throwV: 25, blast: 3.6, stays: 50 },
};
export const WORDS = {
  warden: {
    roam: ['This is a Meridian rescue unit. Please show a light.', 'If you can hear me, knock three times.', 'This building is not safe. I can take two.'],
    look: ['Is someone there?', 'I heard you. Please wave.', 'Hold still. I am coming to look.'], hunt: ['Found you. Stay where you are.', 'One person. Awake. Moving.', 'Do not be frightened. I can see you now.'],
    gust: ['Stand clear of the fan.', 'Stand clear.'], grab: ['Give me your hands.', 'Arms up, please.'], carry: ['I have you. Do not let go.', 'You are being taken to your group.'], drop: ['Here we are. Mind your step.'],
    lost: ['Please show a light. Please show a light.', 'I had you. Where are you?'], ride: ['Rail in use. One passenger.', 'Please hold on with both hands.'], thrown: ['Overloaded. Overloaded.'],
    end: ['Everyone is down. You are safe. Hold the rail.', 'Last one out. Thank you for your patience.', 'No one left up here. Resting now.'] },
};
