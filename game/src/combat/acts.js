// What somebody is doing: one blow, one reaction. All of them have the same fields in the same order. The code that reads them every frame then stays compiled,
// and numbers are read in place; with a new shape for every kind of act each number read cost a piece of memory, and a fight left kilobytes of it behind every frame.
// A field that is undefined was never set: near, hitAt, stop, phase, y0 and aim are asked for that way.
export class Act {
  constructor() {
    this.t = 0; this.left = 0; this.wind = 0; this.dx = 0; this.dz = 0; this.on = 0; this.secs = 0; this.blend = 0; this.blendT = 9; this.air = 0; this.push = 0; this.gx = 0; this.gz = 0; this.twist = 0; this.force = 0; this.face = 1; this.ux = 0; this.uz = 0; this.th = undefined;
    this.move = undefined; this.react = false; this.role = undefined; this.name = ''; this.clip = undefined; this.mirror = false; this.target = null; this.free = false; this.feint = false; this.met = false; this.hit = false; this.blow = 0; this.swung = false; this.missed = false; this.struck = false; this.beat = false; this.still = false; this.posed = false;
    this.gravity = undefined; this.phase = undefined; this.near = undefined; this.hitAt = undefined; this.stop = undefined; this.y0 = undefined; this.aim = undefined; this.place = undefined; this.seen = null; this.bowl = null; this.line = null; this.by = undefined; this.float = undefined; this.rest = undefined; this.pinned = undefined; this.smashed = undefined; this.vault = undefined; this.hopped = undefined; this.told = undefined; this.said = undefined;
    this.at = undefined; this.fly = false; this.up = false; this.behind = false; this.to = undefined; this.since = undefined; this.window = undefined; this.spent = false; this.perfect = false; this.yielded = undefined; this.again = false; this.towards = undefined; this.from = undefined; this.keeper = undefined; this.hush = false; this.off = undefined; this.keep = undefined; this.fizz = false; this.list = undefined; this.laid = undefined; this.crew = undefined; this.grip = null; this.goal = null; this.n = 0;
  }
}
// the first one has a fraction in every field that is ever to hold one, so that no later one changes the shape for all
{ const a = new Act(); for (const k of ['t', 'left', 'wind', 'dx', 'dz', 'on', 'secs', 'blend', 'blendT', 'air', 'push', 'gx', 'gz', 'twist', 'force', 'face', 'ux', 'uz']) a[k] = .5; }
