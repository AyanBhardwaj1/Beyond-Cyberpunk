// Side stories while he roams. Belongs to the quest director; the story system (story.js) calls it, next to the street events (events.js).
//   createSide(W, X) -> { update(dt, call), marks(list), stop(), reset(), on }
//     update   every frame between missions, unless a street event is running. call is the mission that is ringing, or null
//     marks    adds its marks { id, kind, p, name } to the list of the interface
//     stop     a mission begins, or the game ends: put everything away at once
//     reset    the night starts over. X.save.side is an empty object again when this is called
//     on       '' or the name of the side story that holds him now: no mission, no call and no street event starts then
//   What must be remembered goes into X.save.side, followed by X.write().
export function createSide(W, X) { return { on: '', update() {}, marks() {}, stop() {}, reset() {} }; }
