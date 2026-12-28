// node game/tools/body_test.mjs [id]   Checks body.js against the cast. Exits 1 on failure.
import fs from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const here = path.dirname(fileURLToPath(import.meta.url)), M = await import(path.join(here, '../src/body.js')), { Body, idle, walk, run, crouchIdle, crouchWalk, strideOf } = M;
const cast = JSON.parse(fs.readFileSync(path.join(here, '../assets/cast/cast.json'))), people = cast.people || cast.cast, ids = process.argv[2] ? [process.argv[2]] : Object.keys(people); let bad = 0;
const ok = (n, v, lim, unit = '') => { const good = v <= lim; if (!good) bad++; console.log((good ? '  ok   ' : '  FAIL ')+n.padEnd(46)+v.toFixed(5)+unit+' (limit '+lim.toFixed(4)+')'); }, dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
const at = (z, y = 0) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1]);
for (const id of ids) {
  const def = { ...cast, ...people[id] }, b = new Body(def), out = new Float32Array(16*b.count), s = b.dim.scale; console.log(id, b.count, 'bones', 'scale', s.toFixed(3));
  b.pose(() => {}, 0); b.write(at(0), out); let e = 0; for (let i = 0; i < b.count; i++) for (let k = 0; k < 16; k++) e = Math.max(e, Math.abs(out[i*16+k]-(k%5 ? 0 : 1))); ok('rest pose is the identity', e, 1e-5);
  // Planted contact points must not move in the world. Heel counts while the foot rolls on it or lies flat, ball while flat or rolling over it.
  for (const [name, fn, speeds] of [['walk', walk, [.8, 1.4, 2]], ['run', run, [4, 6.5, 9]], ['crouchWalk', crouchWalk, [.9, 1.8]]]) for (const v of speeds) {
    let slide = 0, under = 0, planted = 0; const S = strideOf(name, v, b), first = {}; for (let i = 0; i <= 400; i++) {
      const ph = i/200, z = ph*S; b.pose(fn, ph, { phase: ph, speed: v }); b.write(at(z), out);
      for (const side of ['L', 'R']) { const c = { ball: b.socket('foot'+side, [0, -b.ankle, b.ball]), heel: b.socket('foot'+side, [0, -b.ankle, -b.heel]) };
        for (const k in c) { under = Math.max(under, -c[k][1]); const n = side+k; if (c[k][1] < .0012*s) { planted++; first[n] ??= c[k]; slide = Math.max(slide, Math.hypot(c[k][0]-first[n][0], c[k][2]-first[n][2])); } else first[n] = null; } }
    }
    ok(`${name} ${v} m/s: drift of a planted foot`, slide, .02*s, ' m'); ok(`${name} ${v} m/s: feet below ground`, under, .012*s, ' m'); ok(`${name} ${v} m/s: contact samples missing`, planted > 100 ? 0 : 1, 0);
  }
  // IK reaches what it can reach, with any body attitude
  let miss = 0; const r = b.dim.arm*.8, sh = b.def.joints[b.index.armL]; for (let i = 0; i < 300; i++) { const a = i*2.39996, y = 1-2*(i+.5)/300, q = Math.sqrt(1-y*y), T = [sh[0]+r*q*Math.cos(a), sh[1]+r*y, sh[2]+r*q*Math.sin(a)]; b.pose(R => { R.hand('L', T); }, 0); b.write(at(0), out); miss = Math.max(miss, dist(b.socket('handL'), T)); } ok('hand IK miss', miss, .004*s, ' m');
  miss = 0; for (let i = 0; i < 60; i++) { const T = [.15*s, .10*s+.25*s*Math.abs(Math.sin(i)), .3*s*Math.cos(i*1.7)]; b.pose(R => { R.hips(0, -.2*s, 0); R.rot('hips', .4*Math.sin(i), .3, .1); R.foot('L', T, 0); }, 0); b.write(at(0), out); miss = Math.max(miss, dist(b.socket('footL', [0, -b.ankle, 0]), T)); } ok('foot IK miss', miss, .004*s, ' m');
  b.pose(R => { R.hips(0, -.3*s, 0); R.foot('L', [.12*s, 0, 0]); R.foot('R', [-.12*s, 0, 0]); }, 0); ok('knee points forward in a squat', b.bone('hips').p[2]+.15*s-b.bone('shinL').p[2], 0);
  b.pose(R => { R.arm('L', 0, 0, 0, 1.57); }, 0); ok('R.arm bend brings the forearm forward', b.bone('foreL').p[2]+.15*s-b.bone('handL').p[2], 0); b.pose(R => { R.rot('foreR', -1.57); }, 0); ok('R.rot(fore, -x) brings the forearm forward', b.bone('foreR').p[2]+.12*s-b.bone('handR').p[2], 0);
  // no pops in any clip or blend
  let jump = 0; const prev = {}; for (let i = 0; i <= 2000; i++) { const ph = i/500, w = (1-Math.cos(i/300))/2, v = 1.2+5*w, x = b.pose(walk, ph, { phase: ph, speed: v }), y = b.pose(run, ph, { phase: ph, speed: v }); b.blend(x, y, w); b.write(at(0), out); for (const n of ['handL', 'shinR', 'footL', 'toeR', 'foreR']) { const p = b.socket(n); if (prev[n]) jump = Math.max(jump, dist(p, prev[n])); prev[n] = p; } } ok('largest move between 1/500 cycle samples', jump, .05*s, ' m');
  const p0 = b.pose(crouchIdle, 1), p1 = b.pose(idle, 1), m = b.blend(p0, p1, .5); b.mask(m, p0, 1, b.UPPER); ok('blend keeps a planted foot down', Math.abs(b.socket('footL', [0, -b.ankle, 0])[1]), .004*s, ' m');
  b.pose(R => { R.quat('head', [0, .7071, 0, .7071]); }, 0); const h = b.bone('head').q; ok('R.quat is taken as given', Math.abs(h[1]-.7071)+Math.abs(h[3]-.7071), 1e-4);
  if (out.some(Number.isNaN)) { bad++; console.log('  FAIL NaN in matrices'); } const t0 = performance.now(); for (let i = 0; i < 2000; i++) { const x = b.pose(walk, i, { phase: i/97, speed: 2 }), y = b.pose(run, i, { phase: i/97, speed: 2 }); b.blend(x, y, .4); b.write(at(0), out); } console.log('  two clips, a blend and a write:', ((performance.now()-t0)/2000*1000).toFixed(0), 'us');
}
process.exit(bad ? 1 : 0);
