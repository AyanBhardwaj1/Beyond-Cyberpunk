// Where the side stories happen. Metres, world places. Found with a probe of the finished city, checked by test/scenarios/quests.js.
// A tall house on the edge of Ostler Row that looks north over the canal to the roofs of Sluice Side: three rows of three bay windows
export const WINDOWS = { n: [0, 0, 1], first: 4, list: [17.2, 21, 24.8].flatMap(y => [-163.4, -160, -156.6].map(x => [x, y, -119.6])) };
// The long bare wall of a lane in Ashlar Side. ax: the axis it runs along, c: where its face is, s: the side the lane is on, y: the ground
export const WALL = { ax: 2, c: -181.6, s: 1, from: 15.2, len: 43.2, y: 7 };
// a street corner in Moth Lane; the door looks along yaw
export const CALLBOX = { p: [-21.6, 0, -114.6], yaw: .8 };
// a crossing under Line 1, between Nine Doors and the court
export const ACTORS = { p: [146, 0, -84], from: [146, 0, -112], home: [146, 0, -52] };
