import * as street from './street.js';
import * as gangs from './gangs.js';
import * as pros from './pros.js';
import * as blades from './blades.js';
import * as masters from './masters.js';
import * as tech from './tech.js';
import * as chiefs from './chiefs.js';
export const MINDS = {}; for (const m of [street, gangs, pros, blades, masters, tech, chiefs]) for (const n in m) MINDS[n.toLowerCase()] = m[n];
