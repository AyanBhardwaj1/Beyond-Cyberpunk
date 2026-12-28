// The night, in order. What each mission is, what it earns, and which machine appears. Builders of gear and foes: this table is the agreement.
//   n  id      kind of play                          tool earned at its end   machine
//   1  first   a rescue in the air                   lure                     none
//   2  court   stealth in a court without lights     snare                    none
//   3  runner  a chase over the roofs                listener                 none
//   4  beat    a fight only the beat can win         kite                     none
//   5  pulse   tracing the pulse to its source       overdrive                warden: two, at the very end, come for the relay
//   6  water   a search in arcades that fill up      prism                    warden, then one mule on the quay (rising water: flood.js)
//   7  home    walking Teo through the dark          none                     needle, on the roofs over his way
//   8  cradle  a climb                               none                     cradle (boss)
//   9  nine    the stump of Tenfold                  none                     conductor (boss)
// The sense layer is there from the start. No mission needs a tool or a machine to be finished: what is not loaded is left out or replaced by the Choir.
import { first } from './missions/first.js';
import { court } from './missions/court.js';
import { runner } from './missions/runner.js';
import { beat } from './missions/beat.js';
import { pulse } from './missions/pulse.js';
import { water } from './missions/water.js';
import { home } from './missions/home.js';
import { cradle } from './missions/cradle.js';
import { nine } from './missions/nine.js';
export const MISSIONS = [first, court, runner, beat, pulse, water, home, cradle, nine];
// skiff (the Lark), heel, fade and shards belong to src/skiff and its neighbours; has(id) answers for them in the same way
export const TOOLS = { skiff: 'court', heel: 'runner', fade: 'water', shards: 'home', lure: 'first', snare: 'court', listener: 'runner', kite: 'beat', overdrive: 'pulse', prism: 'water' };
