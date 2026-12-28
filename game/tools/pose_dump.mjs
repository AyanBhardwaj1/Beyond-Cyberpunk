// node pose_dump.mjs out.json id pose[,pose...]   Skin matrices from the real body.js, for preview.py --poses. CAST_OUT and BODY_JS override the defaults.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), M = await import(process.env.BODY_JS || path.join(here, '../src/body.js')), { Body, clips } = M, [, , out, id, names] = process.argv;
const cast = JSON.parse(fs.readFileSync(path.join(process.env.CAST_OUT || path.join(here, '../assets/cast'), 'cast.json'))), b = new Body({ ...cast, ...cast.people[id] }), s = b.dim.scale, a = b.dim.arm/.518;
const T = {
  rest: () => {}, idle: R => clips.idle(R, 1), walk: R => clips.walk(R, 0, { phase: .06, speed: 1.5 }), walk2: R => clips.walk(R, 0, { phase: .32, speed: 1.5 }), run: R => clips.run(R, 0, { phase: .10, speed: 6.5 }), run2: R => clips.run(R, 0, { phase: .36, speed: 6.5 }), sneak: R => clips.crouchWalk(R, 0, { phase: .1, speed: 1.6 }), guard: R => clips.idle(R, 1, { guard: 1 }),
  crouch: R => { R.hips(0, -.52*s, -.10*s); R.rot('hips', .55); R.rot('spine', .30); R.rot('chest', .15); R.rot('head', -.5); R.foot('L', [.17*s, 0, .10*s], 0, .35); R.foot('R', [-.15*s, 0, -.22*s], .7, -.2); R.hand('L', [.30*s, .55*s, .35*s]); R.hand('R', [-.25*s, .30*s, .30*s]); },
  kick: R => { R.hips(-.04*s, -.02*s, 0); R.rot('hips', -.30, -.5, .15); R.rot('spine', -.12, .15); R.rot('chest', .1, .3); R.foot('R', [-.08*s, 0, 0], .25, -.6); R.rot('legL', -1.95, 0, .10); R.rot('shinL', .15); R.rot('footL', .5); R.arm('L', -.3, .7, 0, .9); R.arm('R', .9, .3, 0, 1.6); },
  raise: R => { R.foot('L', [.11*s, 0, 0]); R.foot('R', [-.11*s, 0, 0]); R.rot('chest', -.08); R.arm('L', .2, 2.85, 0, .15); R.arm('R', 1.6, .25, 0, .1); },
  sit: R => { R.hips(0, .44*1-R.dim.hipY+.07*s, -.12*s); for (const m of ['L', 'R']) { const q = m === 'L' ? 1 : -1; R.foot(m, [q*.10*s, 0, .26*s]); R.arm(m, .35, .12, 0, .9); } },
  bend: R => { R.arm('L', .3, .2, 0, 2.3); R.arm('R', .2, 1.45, 0, 1.9); R.leg('L', 1.3, .1, 0, 2.2); },
};
const d = {}, W = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); for (const n of names.split(',')) { b.pose(T[n], 1, {}); d[id+'.'+n] = Array.from(b.write(W, new Float32Array(16*b.count))); }
const old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : {}; fs.writeFileSync(out, JSON.stringify({ ...old, ...d })); console.log(Object.keys(d).join(' '));
