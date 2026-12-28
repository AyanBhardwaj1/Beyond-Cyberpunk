"""Joint tests for the base body: python flesh_test.py out_folder [pose,pose...] [--from folder/flesh_TAG] [--fist k] [--level near]

Poses the skin of flesh_skin.py with the real body.js (main bones) and the helper rules, and measures at elbow, knee, hip, shoulder and wrist
  volume    what is left of the flesh round the joint, against rest          section   the same for the cut through the crook of the joint
  deep      how far skin lies inside other skin, mm, and at how many points  stretch   longest and shortest edge against rest (1st and 99th of 100)
and once, without a pose, where the weights jump. One picture per pose: skin inside skin red, stretched yellow, squeezed blue. --from reads a finished skin instead of building one."""
import os, sys, json, subprocess, tempfile, time
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); TOOLS = os.environ.get('FLESH_TOOLS') or here; sys.path[:0] = [TOOLS]
import flesh_skin as fs; from scipy.spatial import cKDTree
unit = lambda v: np.asarray(v, float)/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

# ---- poses, through the game's own body.js
JS = r'''
import fs from 'fs'; const { Body, clips } = await import(process.argv[2]); const names = process.argv[4].split(','), cast = JSON.parse(fs.readFileSync(process.argv[3])), b = new Body({ ...cast, ...cast.people.halflight }), s = b.dim.scale, D = Math.PI/180;
const both = f => R => { f(R, 'L'); f(R, 'R'); };
const T = {
  rest: () => {}, run: R => clips.run(R, 0, { phase: .10, speed: 6.5 }), run2: R => clips.run(R, 0, { phase: .36, speed: 6.5 }), sneak: R => clips.crouchWalk(R, 0, { phase: .1, speed: 1.6 }), guard: R => clips.idle(R, 1, { guard: 1 }), idle: R => clips.idle(R, 1),
  crouch: R => { R.hips(0, -.52*s, -.10*s); R.rot('hips', .55); R.rot('spine', .30); R.rot('chest', .15); R.rot('head', -.5); R.foot('L', [.17*s, 0, .10*s], 0, .35); R.foot('R', [-.15*s, 0, -.22*s], .7, -.2); R.hand('L', [.30*s, .55*s, .35*s]); R.hand('R', [-.25*s, .30*s, .30*s]); },
  kick: R => { R.hips(-.04*s, -.02*s, 0); R.rot('hips', -.30, -.5, .15); R.rot('spine', -.12, .15); R.rot('chest', .1, .3); R.foot('R', [-.08*s, 0, 0], .25, -.6); R.rot('legL', -1.95, 0, .10); R.rot('shinL', .15); R.rot('footL', .5); R.arm('L', -.3, .7, 0, .9); R.arm('R', .9, .3, 0, 1.6); },
  raise: R => { R.rot('chest', -.08); R.arm('L', .2, 2.85, 0, .15); R.arm('R', 1.6, .25, 0, .1); }, hang: both((R, m) => R.arm(m, .10, 2.95, 0, .12)),
  sit: R => { R.hips(0, .44-R.dim.hipY+.07*s, -.12*s); for (const m of ['L', 'R']) { R.foot(m, [(m === 'L' ? 1 : -1)*.10*s, 0, .26*s]); R.arm(m, .35, .12, 0, .9); } },
  bend: R => { R.arm('L', .3, .2, 0, 2.3); R.arm('R', .2, 1.45, 0, 1.9); R.leg('L', 1.3, .1, 0, 2.2); },
};
for (const a of [90, 130, 150]) { T['elbow'+a] = both((R, m) => R.arm(m, .5, .35, 0, a*D)); T['knee'+a] = R => { R.leg('L', .9, .08, 0, a*D); R.leg('R', 0, .05, 0, a*D); }; }
const W = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), out = {}; for (const n of names) { if (!T[n]) { console.error('no pose '+n+', there are '+Object.keys(T).join(' ')); process.exit(1); } b.pose(T[n], 1, {}); out[n] = Array.from(b.write(W, new Float32Array(16*b.count))).slice(0, 320); }
process.stdout.write(JSON.stringify(out));
'''
ALL = 'rest,idle,run,run2,crouch,kick,raise,hang,guard,bend,sit,sneak,elbow90,elbow130,elbow150,knee90,knee130,knee150'; FIST = dict(guard=1, kick=1, run=.6, run2=.6, elbow130=1, elbow150=1, raise_=-1, hang=1)
def poses(names):
    with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False) as f: f.write(JS)
    try: r = subprocess.run(['node', f.name, os.environ.get('BODY_JS') or os.path.join(TOOLS, '../src/body.js'), os.path.join(TOOLS, '../assets/cast/cast.json'), ','.join(names)], capture_output=True, text=True)
    finally: os.unlink(f.name)
    if r.returncode: raise SystemExit(r.stderr[-600:])
    return {n: np.array(m).reshape(20, 4, 4).transpose(0, 2, 1) for n, m in json.loads(r.stdout).items()}

# ---- measuring
J, B = fs.J, fs.B; JOINTS = dict(elbow=('fore', 'arm', 'hand', .085), knee=('shin', 'leg', 'foot', .115), hip=('leg', None, 'shin', .150), shoulder=('arm', 'clav', 'fore', .120), wrist=('hand', 'fore', None, .060))
REACH = dict(hips=.36, spine=.32, chest=.36, clav=.30, hand=.16, fingers=.10, tips=.10, thumb=.10, thumbTip=.07, foot=.20, toe=.14, wrist=.10, elbow=.14, knee=.17, hip=.26, shoulder=.22)
def joint(k, side): b, a, c, r = JOINTS[k]; j = J[b+side]; up = j-(J[a+side] if a else j+np.array((0, .3, 0))); dn = J[c+side]-j if c else fs.HZ*np.array((1 if side == 'L' else -1, 1, 1)); return b+side, (fs.PARENTS[B[b+side]]), j, unit(up), unit(dn), r
def cut_area(p, t, j, n):                                      # area inside the line in which the plane through j cuts these triangles
    d = (p-j)@n; q = d[t]; s = (q > 0).sum(1); m = (s == 1) | (s == 2); t, q = t[m], q[m]
    if not len(t): return 0.
    odd = np.where((q > 0).sum(1) == 1, np.argmax(q > 0, 1), np.argmin(q > 0, 1)); i = np.arange(len(t)); o, a, b = t[i, odd], t[i, (odd+1) % 3], t[i, (odd+2) % 3]; f = lambda x, y: p[x]+(p[y]-p[x])*(d[x]/(d[x]-d[y]))[:, None]; P, Q = f(o, a)-j, f(o, b)-j; sg = np.where(d[o] > 0, 1., -1.); return abs((np.cross(P, Q)@n*sg).sum()/2)
def solid(p, t, j): a, b, c = (p[t[:, k]]-j for k in range(3)); return np.einsum('ij,ij->i', a, np.cross(b, c)).sum()/6
def inside(p, t, n, v, far=.12):                               # a ray outwards that leaves through a back face starts inside other skin; how deep = the way to the nearest skin that is not its own neighbour
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    tree = BVHTree.FromPolygons(p.tolist(), t.tolist()); g = unit(np.cross(p[t[:, 1]]-p[t[:, 0]], p[t[:, 2]]-p[t[:, 0]])); out = np.zeros(len(p)); s = np.sign(np.einsum('ij,ij->i', g, n[t].mean(1)).mean())
    for i in range(len(p)):
        d = n[i]; h = tree.ray_cast(Vector(p[i]+d*.0008), Vector(d), far)
        if h[0] is not None and s*(g[h[2]]@d) > 0: out[i] = h[3]
    q = np.flatnonzero(out); out[:] = 0
    if len(q): D, I = cKDTree(p).query(p[q], 400); own = np.linalg.norm(v[I]-v[q][:, None], axis=2) < 1.4*D+.008; D = np.where(own, 9., D).min(1); out[q] = np.where(D < 1, D, 0)
    return out

# ---- pictures: points on every triangle, nearest wins
def picture(p, t, n, col, yaw, W=360, H=620, span=2.10, c=None, fine=7):
    f = np.array((np.sin(yaw), .06, np.cos(yaw))); f = unit(f); r = unit(np.cross((0, 1, 0), f)); u = np.cross(f, r); c = np.array((0, (p[:, 1].min()+p[:, 1].max())/2, 0)) if c is None else c; g = [(i/fine, k/fine) for i in range(fine+1) for k in range(fine+1-i)]; Z = np.full(W*H, -9.); im = np.tile((.085, .10, .12), (W*H, 1)); key, fill = unit(f*.6+u*.6-r*.6), unit(f*.2+r*.9+u*.1)
    front = (n[t].mean(1)@f) > -.25; t = t[front]
    for a, b in g:
        w = np.array((a, b, 1-a-b)); q = np.einsum('k,ikj->ij', w, p[t])-c; m = unit(np.einsum('k,ikj->ij', w, n[t])); x, y, z = (q@r/span*H+W/2).astype(int), (H/2-q@u/span*H).astype(int), q@f; ok = (x >= 0) & (x < W) & (y >= 0) & (y < H); i = (y*W+x)[ok]; z = z[ok]; o = np.argsort(z, kind='stable'); i, z = i[o], z[o]; new = z > Z[i]; i, z, o = i[new], z[new], o[new]
        C = np.einsum('k,ikj->ij', w, col[t])[ok][o]; m = m[ok][o]; Z[i] = z; im[i] = C*(.14+.90*np.maximum(m@key, 0)+.30*np.maximum(m@fill, 0))[:, None]+.05*np.maximum(m@unit(key+f), 0)[:, None]**24
    return np.clip(im, 0, 1).reshape(H, W, 3)**(1/2)

def main():
    a = sys.argv[1:]; opt = {k: a[a.index(k)+1] for k in ('--from', '--fist', '--level') if k in a}; pos = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or not a[i-1].startswith('--'))]; out = pos[0]; names = (pos[1] if len(pos) > 1 else ALL).split(','); lv = opt.get('--level', 'near'); os.makedirs(out, exist_ok=True); t0 = time.time()
    if '--from' in opt: L = lambda k: (lambda z: [z[f'a{i}'] for i in range(len(z.files))])(np.load(f'{opt["--from"]}_{k}.npz')); (v, t, n), w = L('skin_'+lv), L('w_'+lv)[0]
    else: v, t, n = fs.skin(lv); w = fs.skin_weights(lv)
    v, n, w = np.asarray(v, float), np.asarray(n, float), np.asarray(w, float); t = np.asarray(t); print(f'{len(v)} points, {len(t)} triangles, {time.time()-t0:.0f} s'); e = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); l0 = np.linalg.norm(v[e[:, 0]]-v[e[:, 1]], axis=1); rep = dict(poses={}, jumps=[])
    jump = np.abs(w[e[:, 0]]-w[e[:, 1]]); g = jump.max(1); seen = []                                                 # weight jumps: more than half a share from one point to the next
    for i in np.argsort(-g):
        m = (v[e[i, 0]]+v[e[i, 1]])/2
        if g[i] < .30 or len(seen) >= 10: break
        if m[0] >= -1e-6 and all(np.linalg.norm(m-s) > .03 for s in seen): seen.append(m); rep['jumps'].append((fs.BONES[int(jump[i].argmax())], round(float(g[i]), 2), round(float(l0[i]*1e3), 1), m.round(3).tolist()))
    away = []
    for i, b in enumerate(fs.BONES):
        far = np.linalg.norm(v-J[b], axis=1); m = (w[:, i] > .10) & (far > REACH.get(b.rstrip('LR'), .45))
        if m.any(): k_ = np.flatnonzero(m)[w[m, i].argmax()]; away.append((b, int(m.sum()), round(float(w[k_, i]), 2), v[k_].round(3).tolist()))
    rep['away'] = away; print('shares above .10 far from their bone (bone, points, largest, place):', *away or ['none'], sep='\n   ')
    print('weight jumps along one edge (bone, share, edge mm, place):', *rep['jumps'] or ['none above .30'], sep='\n   '); P = poses(names); base = inside(v, t, n, v); print(f'   at rest {int((base > .002).sum())} points already lie inside other skin, not counted below'); from skimage import io
    for nm in names:
        k = float(opt.get('--fist', FIST.get(nm, FIST.get(nm+'_', 0)))); O = fs.drive(P[nm], k); p, q = fs.bent(v, n, w, O); deep = np.maximum(inside(p, t, q, v)-base, 0); le = np.linalg.norm(p[e[:, 0]]-p[e[:, 1]], axis=1)/np.maximum(l0, 1e-6); row = {}
        for jn in JOINTS:
            for side in 'LR':
                b, par, j, up, dn, r = joint(jn, side); near = np.linalg.norm(v-j, axis=1) < r; near &= (v[:, 0] > -1e-6) if side == 'L' else (v[:, 0] < 1e-6); tt = t[near[t].all(1)]; M, Q = O[B[b]], O[B[par]]; j1 = M[:3, :3]@j+M[:3, 3]; u1, d1 = Q[:3, :3]@up, M[:3, :3]@dn
                ang = np.degrees(np.arccos(np.clip(u1@d1, -1, 1))); ee = near[e].all(1); s = unit(u1+d1) if np.linalg.norm(u1+d1) > .2 else u1; a0 = cut_area(v, tt, j, unit(up+dn)); row[jn+side] = dict(bend=round(float(ang)), volume=round(float(solid(p, tt, j1)/solid(v, tt, j)), 2), section=round(float(cut_area(p, tt, j1, s)/max(a0, 1e-9)), 2), deep=round(float(deep[near].max()*1e3), 1), points=int((deep[near] > .002).sum()), stretch=[round(float(np.percentile(le[ee], x)), 2) for x in (1, 99)])
        rep['poses'][nm] = dict(fist=k, deep=round(float(deep.max()*1e3), 1), points=int((deep > .002).sum()), joints=row); print(f'{nm:9s} fist {k:4.1f}  skin inside skin: {int((deep > .002).sum())} points, deepest {deep.max()*1e3:.0f} mm')
        for jn, x in row.items():
            bad = [y for y, z in (('VOLUME', not .90 <= x['volume'] <= 1.12), ('SECTION', x['section'] < .82), ('DEEP', x['deep'] > 8), ('STRETCH', x['stretch'][1] > 1.9 or x['stretch'][0] < .25)) if z]
            if bad: print(f"     {jn:10s} bend {x['bend']:3d}  volume {x['volume']:.2f}  section {x['section']:.2f}  deep {x['deep']:.0f} mm at {x['points']}  stretch {x['stretch'][0]}-{x['stretch'][1]}   {' '.join(bad)}")
        s = np.zeros(len(v)); c = np.zeros(len(v)); np.add.at(s, e.ravel(), np.repeat(le, 2)); np.add.at(c, e.ravel(), 1); s /= c; mix = lambda col, to, x: col*(1-x[:, None])+np.array(to)*x[:, None]; col = np.tile((.52, .43, .37), (len(v), 1)); col = mix(col, (.95, .80, .10), np.clip((s-1.35)/.6, 0, 1)); col = mix(col, (.12, .35, .95), np.clip((.60-s)/.35, 0, 1)); col = mix(col, (.95, .08, .06), np.clip(deep/.004, 0, 1))
        io.imsave(f'{out}/{nm}.png', (np.concatenate([picture(p, t, q, col, y) for y in (.45, 2.0, 3.6)], 1)*255).astype(np.uint8), check_contrast=False)
    json.dump(rep, open(f'{out}/report.json', 'w')); print(f'pictures and report.json in {out}, {time.time()-t0:.0f} s')
if __name__ == '__main__': main()
