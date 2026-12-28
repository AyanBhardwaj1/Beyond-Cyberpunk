// Every blow of the crews, in combat's own format (see the top of src/combat/moves.js). Added to W.combat.moves when the crews load.
//   off    contact falls this share of a beat after the beat      own   its clock is run by the mind of that kind (a.crew.advance), not by combat
//   own moves are still seen by threats() and still go through W.combat.contact, so parry, dash and shield work the same way everywhere
const m = (by, windup, swing, o) => ({ by: ['crew_'+by], windup, swing, active: .08, recover: .6, reach: 1.7, arc: .9, range: [0, 2.8], step: 1, damage: 9, push: 3, stun: .35, kind: 'light', parry: 'yes', ...o });
export const MOVES = {
  // ---- street
  crew_haymaker: m('scuffler', .74, .28, { reach: 1.65, range: [0, 3.4], step: 2.2, recover: .85, damage: 8 }),
  crew_shove:    m('scuffler', .62, .20, { reach: 1.5, range: [0, 2.1], step: .8, damage: 3, push: 7.5, stun: .3 }),
  crew_bottle:   m('bottler', .80, .30, { reach: 1.25, range: [6, 14], step: 0, damage: 9, push: 3, stun: .4, own: true }),
  crew_poke:     m('bottler', .66, .18, { reach: 1.6, range: [0, 2.2], step: .7, damage: 5, push: 4 }),
  crew_pry:      m('prybar', 1.15, .30, { reach: 2.25, arc: .75, range: [0, 3.2], step: 1.3, recover: 1.5, damage: 21, push: 4, stun: .7, kind: 'heavy', parry: 'perfect', over: true }),
  crew_pryhook:  m('prybar', .86, .24, { reach: 2.0, range: [0, 2.7], step: .8, recover: .8, damage: 11, push: 3, hop: true }),
  // ---- gangs
  crew_door:     m('gate', .80, .24, { reach: 1.95, arc: 1.0, range: [0, 3.4], step: 2.0, recover: .7, damage: 9, push: 9, stun: .5 }),
  crew_doordrop: m('gate', 1.15, .28, { reach: 2.2, arc: 1.0, range: [0, 2.6], step: .5, recover: 1.1, damage: 18, push: 5, stun: .8, kind: 'heavy', parry: 'perfect', quake: 2.4, over: true }),
  crew_slap:     m('gate', .60, .18, { reach: 1.5, range: [0, 2.2], step: .8, damage: 5, push: 3 }),
  crew_whirl:    m('chainhand', 1.45, .30, { active: .5, recover: .9, reach: 4.2, arc: 3.2, range: [2, 5], step: 0, damage: 15, push: 7, lift: 3, stun: .7, kind: 'heavy', parry: 'no', own: true }),
  crew_lowchain: m('chainhand', 1.10, .28, { active: .2, recover: .8, reach: 4.0, arc: 3.2, range: [1.8, 4.6], step: 0, damage: 10, push: 2, lift: 2, stun: .6, kind: 'heavy', parry: 'no', hop: true, own: true }),
  crew_hook:     m('chainhand', .95, .26, { active: .1, recover: .9, reach: 9, arc: .16, range: [5, 9], step: 0, damage: 5, push: -11, stun: .55, parry: 'yes', own: true }),
  crew_burn:     m('stoker', .95, .30, { active: .5, recover: .8, reach: 4.0, arc: .45, range: [0, 4.4], step: 0, damage: 13, push: 5, stun: .5, kind: 'burst', parry: 'no', own: true }),
  crew_heat:     m('stoker', .5, .1, { reach: 1, damage: 6, push: 2, stun: .25, parry: 'no', own: true }),
  crew_blare:    m('barker', .90, .30, { active: .2, recover: .8, reach: 5.0, arc: .6, range: [0, 5.4], step: 0, damage: 4, push: 12, lift: 2, stun: .6, kind: 'heavy', parry: 'no', own: true }),
  // ---- professionals
  crew_charge:   m('breacher', 1.15, .30, { active: 1.4, recover: .7, reach: 1.45, arc: 1.2, range: [5, 17], step: 0, damage: 22, push: 13, lift: 4, stun: .9, kind: 'heavy', parry: 'no', own: true }),
  crew_elbow:    m('breacher', .82, .24, { reach: 1.8, range: [0, 2.8], step: 1.0, damage: 12, push: 8, stun: .5 }),
  crew_dart:     m('longeye', 1.75, .40, { active: .06, recover: .8, reach: 60, arc: .05, range: [8, 60], step: 0, damage: 17, push: 7, lift: 2, stun: .7, kind: 'heavy', parry: 'yes', own: true }),
  crew_butt:     m('longeye', .66, .2, { reach: 1.75, range: [0, 2.6], step: .8, damage: 8, push: 8, stun: .45 }),
  crew_push:     m('mender', .70, .22, { reach: 1.6, range: [0, 2.2], step: .6, damage: 4, push: 9, stun: .45 }),
  crew_hold:     m('bracket', .95, .30, { active: .12, recover: 1.1, reach: 1.45, arc: .7, range: [0, 3.4], step: 2.4, damage: 2, push: 0, stun: .2, parry: 'no', kind: 'light', own: true }),
  crew_strikein: m('bracket', .84, .24, { reach: 1.75, range: [0, 4.2], step: 2.6, damage: 13, push: 6, stun: .5 }),
  // ---- silent blades: between the beats
  crew_veilcut:  m('veil', .72, .22, { off: .5, reach: 1.7, range: [0, 5.2], step: 3.6, recover: .7, damage: 13, push: 3, stun: .4 }),
  crew_veiltwin: m('veil', .72, .18, { off: .5, reach: 1.7, range: [0, 3], step: 1.6, recover: .7, damage: 9, push: 2, stun: .3, blows: [1] }),
  crew_leap:     m('thread', .85, .30, { off: .5, active: .2, recover: .5, reach: 1.5, range: [2, 9], step: 0, damage: 10, push: 4, stun: .4, own: true }),
  crew_wire:     m('thread', 1.3, .30, { active: .25, recover: .1, reach: 1, damage: 12, push: 1, lift: 2.6, stun: .7, kind: 'heavy', parry: 'no', hop: true, own: true }),
  crew_quills:   m('thread', .95, .26, { off: .5, active: .06, recover: .6, reach: 18, range: [5, 18], step: 0, damage: 7, push: 2, stun: .3, own: true }),
  crew_twicecut: m('twice', .80, .22, { off: .5, reach: 1.7, range: [0, 4.4], step: 3.0, damage: 12, push: 3, stun: .4 }),
  crew_snuff:    m('snuffer', .90, .28, { reach: 2.4, range: [5, 13], step: 0, damage: 2, push: 0, stun: .2, parry: 'yes', own: true }),
  crew_flick:    m('snuffer', .70, .2, { off: .5, reach: 1.6, range: [0, 2.6], step: 1.0, damage: 9, push: 3 }),
  // ---- fight masters
  crew_answer:   m('answer', .42, .20, { reach: 1.75, range: [0, 3.2], step: 1.9, recover: .8, damage: 14, push: 6, stun: .5 }),
  crew_answer2:  m('answer', .42, .18, { reach: 1.75, range: [0, 3.2], step: 1.6, recover: .9, damage: 10, push: 4, stun: .35, blows: [1] }),
  crew_embrace:  m('anchor', 1.05, .32, { active: .16, recover: 1.3, reach: 1.75, arc: .8, range: [0, 3.6], step: 2.4, damage: 20, push: 10, lift: 4.6, stun: .9, kind: 'throw', parry: 'no' }),
  crew_stamp:    m('anchor', 1.20, .30, { reach: 2.0, arc: 3.2, range: [0, 5], step: 0, recover: .9, damage: 14, push: 4, lift: 3, stun: .8, kind: 'heavy', parry: 'no', hop: true, quake: 5.2, over: true }),
  crew_heel:     m('anchor', .85, .26, { reach: 1.9, range: [0, 2.8], step: 1.0, damage: 13, push: 9, stun: .5 }),
  crew_reelhigh: m('reel', .56, .20, { reach: 1.85, range: [0, 3.4], step: 1.9, recover: .5, damage: 9, push: 3, stun: .3 }),
  crew_reellow:  m('reel', .56, .20, { reach: 1.85, range: [0, 3.4], step: 1.9, recover: .5, damage: 9, push: 2, lift: 2.2, stun: .5, kind: 'heavy', parry: 'no', hop: true }),
  crew_reelend:  m('reel', .90, .26, { reach: 2.0, range: [0, 3.6], step: 2.0, recover: 1.7, damage: 16, push: 9, stun: .6, kind: 'heavy', parry: 'yes' }),
  crew_staff:    m('longstaff', .76, .22, { reach: 3.0, arc: .5, range: [1.6, 4.0], step: 1.0, recover: .55, damage: 12, push: 7, stun: .45 }),
  crew_staffsweep: m('longstaff', .90, .26, { reach: 3.0, arc: 1.4, range: [0, 3.6], step: .6, recover: .8, damage: 11, push: 2, lift: 2.4, stun: .6, kind: 'heavy', parry: 'no', hop: true }),
  crew_openhand: m('longstaff', .50, .18, { reach: 1.7, range: [0, 3], step: 1.7, recover: .45, damage: 10, push: 4, stun: .35, blows: [1] }),
  // ---- tech masters
  crew_mote:     m('hive', .95, .30, { active: .06, recover: .3, reach: 1.0, range: [3, 26], step: 0, damage: 7, push: 3, stun: .3, own: true }),
  crew_plate:    m('fuse', 1.25, .30, { active: .5, recover: .2, reach: 1, range: [2, 16], step: 0, damage: 14, push: 2, lift: 3, stun: .8, kind: 'heavy', parry: 'no', own: true }),
  crew_arc:      m('fuse', .80, .22, { reach: 2.0, range: [0, 2.8], step: .8, damage: 11, push: 6, stun: .6 }),
  crew_static:   m('jammer', .85, .24, { reach: 2.2, range: [0, 2.6], step: .4, damage: 5, push: 7, stun: .5 }),
  crew_drop:     m('downdraft', 1.35, .30, { active: .1, recover: .3, reach: 2.3, range: [0, 10], step: 0, damage: 15, push: 8, lift: 4, stun: .7, kind: 'heavy', parry: 'no', own: true }),
  crew_gust:     m('downdraft', 1.0, .32, { active: .35, recover: .5, reach: 8, arc: .5, range: [2, 8], step: 0, damage: 3, push: 13, lift: 3.4, stun: .5, kind: 'heavy', parry: 'no', own: true }),
  crew_haul:     m('ferro', 1.0, .30, { active: .9, recover: .8, reach: 11, arc: .5, range: [4, 11], step: 0, damage: 0, push: -9, stun: 0, parry: 'no', own: true }),
  crew_repel:    m('ferro', .85, .26, { active: .2, recover: .7, reach: 4.4, arc: .7, range: [0, 4.4], step: 0, damage: 7, push: 14, lift: 3, stun: .6, kind: 'heavy', parry: 'no', own: true }),
  crew_scrap:    m('ferro', 1.05, .30, { active: .06, recover: .6, reach: 1.2, range: [5, 18], step: 0, damage: 15, push: 8, lift: 2, stun: .6, kind: 'heavy', parry: 'yes', own: true }),
};
