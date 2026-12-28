// A place to run in, for everything that plays the game in Node. The machine has 4 cores, so 3 runs go at a time over all desks and the others wait in line, first come, first served.
//   take()            waits until a place is free and takes it. take({ release: true }) uses the one place kept for release checks
//   turn(ms)          call it now and then: after `ms` with others waiting it gives the place away and waits for the next one. Returns the milliseconds it waited
//   leave()           gives the place back; the end of the process does the same, and the place of a process that died is free at once
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const dir = process.env.BEYOND_PLACES ?? path.join(os.tmpdir(), 'beyond-sim'), PLACES = 3, bell = new Int32Array(new SharedArrayBuffer(4)), sleep = ms => { Atomics.wait(bell, 0, 0, ms); }, gone = f => { try { fs.unlinkSync(f); } catch {} }, read = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
// a number can be given to another program later, so a process counts as alive only with the start time it wrote down
const born = pid => { const s = read(`/proc/${pid}/stat`); return s ? s.slice(s.lastIndexOf(')')+2).split(' ')[19] : ''; }, me = `${process.pid} ${born(process.pid)}`, alive = s => { const [pid, at] = s.split(' '); return !!pid && born(pid) === at && !!at; };
let mine = null, ticket = null, since = 0, looked = 0;
const line = kind => { let l = []; try { l = fs.readdirSync(dir).filter(f => f.startsWith(`wait-${kind}-`)).sort(); } catch {} return l.filter(f => { const s = read(path.join(dir, f)); if (alive(s)) return true; if (s || f !== ticket) gone(path.join(dir, f)); return false; }); };
export function take({ release = false, say = console.log } = {}) {
  fs.mkdirSync(dir, { recursive: true }); const kind = release ? 'release' : 'run', slots = release ? ['release'] : Array.from({ length: PLACES }, (_, i) => `run-${i}`), t0 = Date.now(); ticket = `wait-${kind}-${String(t0).padStart(15, '0')}-${process.pid}`; fs.writeFileSync(path.join(dir, 'new-'+process.pid), me); fs.renameSync(path.join(dir, 'new-'+process.pid), path.join(dir, ticket)); let told = false;
  for (;;) { const l = line(kind), at = Math.max(0, l.indexOf(ticket)), free = slots.filter(s => { const f = path.join(dir, `place-${s}`), o = read(f); if (!fs.existsSync(f)) return true; if (alive(o)) return false; if (Date.now()-(fs.statSync(f, { throwIfNoEntry: false })?.mtimeMs ?? 0) < 1000 && !o) return false; if (read(f) === o) gone(f); return true; });
    if (at < free.length) { const f = path.join(dir, `place-${free[at]}`); try { fs.writeFileSync(f, me, { flag: 'wx' }); sleep(40); if (read(f) === me) { mine = f; break; } } catch (e) { if (e.code !== 'EEXIST') throw e; } }
    if (!told && at >= free.length) { told = true; say(`waiting for a place: ${slots.length === 1 ? "one is" : slots.length+" are"} running, ${at} before this one. Waiting does not count as running time`); } sleep(at < 4 ? 250 : 700); }
  gone(path.join(dir, ticket)); ticket = null; since = Date.now(); return Date.now()-t0;
}
export function leave() { if (mine && read(mine) === me) gone(mine); mine = null; if (ticket) gone(path.join(dir, ticket)); ticket = null; }
export function turn(ms, o = {}) { const now = Date.now(); if (!mine || now-since < ms || now-looked < 2000) return 0; looked = now; if (!line(o.release ? 'release' : 'run').length) return 0; o.say?.(`${Math.round((now-since)/1000)} s are over and others are waiting: it gives its place away and goes on when the next one is free`); leave(); return take({ ...o, say: () => {} }); }
process.on('exit', leave); // no signal handlers on purpose: a scenario never lets one run, so they would only make a run impossible to stop. The place of a stopped run is seen to be free at once
