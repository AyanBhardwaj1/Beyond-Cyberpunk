"""Checks the light baker on small scenes with a known answer. python city_light_check.py [spp]   prints one line per check, exits 1 on a failure."""
import os, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SPP = int(sys.argv[1]) if len(sys.argv) > 1 else 256
bad = 0
def ok(name, got, want, tol):
    global bad; got, want = np.asarray(got, float), np.asarray(want, float); e = float(np.max(np.abs(got-want)/np.maximum(np.abs(want), 1e-3))); good = e <= tol; bad += not good
    print('ok  ' if good else 'FAIL', f'{name:58s} got', np.round(got, 4), 'want', np.round(want, 4), f'off {e*100:.1f}% (allowed {tol*100:.0f}%)')
def box(c, h, kind='building', yaw=0.0): return dict(c=c, h=h, yaw=yaw, kind=kind)
def lamp(p, block=0, color=(1, 1, 1), r=14, gain=20, n=(0, -1, 0), size=(.01, .01, .3), kind='lamp'): return dict(p=p, n=n, color=color, r=r, gain=gain, kind=kind, block=block, size=size)
FACES = [((1, 0, 0), (0, 0, -1), (0, 1, 0)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (1, 0, 0), (0, 0, -1)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (-1, 0, 0), (0, 1, 0))]


def scene(solids, lamps, albedo=.5, tex=.5, emis=None, moon=(0, 0, 0)):
    """every face of every box gets one chart"""
    from city_bake import Baker
    ch, first, count = [], [], []
    for i, b in enumerate(solids):
        first.append([]); count.append([])
        for k, (n, u, v) in enumerate(FACES):
            n, u, v = (np.array(a, float) for a in (n, u, v)); h = np.array(b['h'], float); U, V = 2*abs(u@h), 2*abs(v@h); p = np.array(b['c'])+n*abs(n@h)-u*U/2-v*V/2
            first[-1].append(len(ch)); count[-1].append(1); ch.append(dict(p=p, u=u, v=v, n=n, U=U, V=V, w=max(2, round(U/tex)), h=max(2, round(V/tex)), emis=(emis or {}).get((i, k), (0, 0, 0)), block=0, albedo=(albedo,)*3))
    bk = Baker(solids, lamps, (0, 1, 0), moon, 2); return bk, ch, bk.charts(ch, first, count, SPP)
def at(ch, res, i, k, u=.5, v=.5):
    c = ch[i*6+k]; o = c['off']+min(c['h']-1, int(v*c['h']))*c['w']+min(c['w']-1, int(u*c['w'])); return [a[o] for a in (res[0], res[2], res[3], res[4])]
sky = lambda y: np.stack([.020+.060*(1-y)**5, .052+.064*(1-y)**5, .085+.062*(1-y)**5], -1)


if __name__ == '__main__':
    t = time.time(); Y = (np.arange(20000)+.5)/20000; floor = box((0, -.5, 0), (30, .5, 30), 'street')
    # 1. an open floor sees the whole sky: light = integral of sky * 2y dy, over the upper half
    bk, ch, r = scene([floor], []); ok('open floor, sky light', at(ch, r, 0, 2)[0][0], (sky(Y)*2*Y[:, None]).mean(0), .02)
    q = bk.points([(0, 2, 0)], 1, SPP)[0]; ok('point over a floor, sky + floor glow (4 x mean)', q[:3], (sky(Y).mean(0)+.5*(sky(Y)*2*Y[:, None]).mean(0))*2, .05); ok('  its sky light comes from above', q[4] > 0, True, 0)
    # 2. one lamp over the floor: the same sum as lamps() in light.js
    L = lamp((0, 3, 0)); bk, ch, r = scene([floor], [L]); f = lambda d, r=14, g=20: (1-d**4/r**4)**2/(d*d+.6)*g/np.pi
    ok('lamp 3 m over the floor, straight below', at(ch, r, 0, 2, .501, .501)[0][1], [f(3)]*3, .04); d = np.hypot(3, 6.25); ok('  and 6 m to the side', at(ch, r, 0, 2, .6, .501)[0][1], [f(np.sqrt(d*d+.0625))*3/d]*3, .04)
    # 3. a wall between lamp and floor stops the light, and a lamp on the other side of a wall does not leak through
    wall = box((0, 3, 0), (.15, 3, 30)); bk, ch, r = scene([floor, wall], [lamp((-3, 2, 0))]); a, b = at(ch, r, 0, 2, .45, .5)[0][1].mean(), at(ch, r, 0, 2, .55, .5)[0][1:].sum(0).mean(); print('     beside the lamp', round(float(a), 4), ' behind the wall', round(float(b), 5)); ok('light that leaks through a 30 cm wall', b < a*.03, True, 0)
    # 4. two lamps of two blocks stay in their own slots
    bk, ch, r = scene([floor], [lamp((-4, 3, 0), 5, (1, 0, 0)), lamp((4, 3, 0), 9, (0, 1, 0))]); s = {int(b): i+1 for i, b in enumerate(r[1][2]) if b >= 0}; e = at(ch, r, 0, 2, .433, .5)[0]; ok('blocks 5 and 9 are both kept', sorted(s), [5, 9], 0); ok('  red lamp only in block 5', [e[s[5]][0] > .1, e[s[5]][1] < 1e-4, e[s[9]][0] < 1e-4], [1, 1, 1], 0)
    # 5. bounce: a closed white room. One bounce is what the baker promises, so expect albedo x the mean direct light
    W = [box((0, -.5, 0), (4, .5, 4), 'street'), box((0, 4.5, 0), (4, .5, 4)), box((-4.5, 2, 0), (.5, 3, 5)), box((4.5, 2, 0), (.5, 3, 5)), box((0, 2, -4.5), (4, 3, .5)), box((0, 2, 4.5), (4, 3, .5))]
    bk, ch, r = scene(W, [lamp((0, 2, 0), size=(.05, .05, .05))], tex=.25); ce = at(ch, r, 0, 2, .06, .06)[0]; Q = sum(c['U']*c['V'] for c in ch); print('     room corner, all lamp light', np.round(ce[1], 4), ' sky', np.round(ce[0], 5)); ok('no sky gets into a closed room', ce[0].max() < 1e-3, True, 0)
    # 6. noise: the same open spot in a street, texel to texel
    st = [floor, box((-8, 10, 0), (3, 10, 30)), box((8, 10, 0), (3, 10, 30))]; bk, ch, r = scene(st, [lamp((-3, 4, z), z % 3, (1, .6, .3)) for z in range(-24, 25, 8)], emis={(1, 0): (.1, .06, .03)}); c = ch[2]; g = r[0][c['off']:c['off']+c['w']*c['h']].reshape(c['h'], c['w'], 4, 3)[40:80, 54:66]
    for i, n in ((0, 'sky'), (1, 'strongest lamp block')): z = g[:, :, i].mean(-1); print(f'     noise in the {n} layer: {np.std(np.diff(z, axis=0))/np.sqrt(2)/z.mean()*100:.1f}% of the mean, texel to texel')
    n = 20000; P = np.stack([np.random.RandomState(1).uniform(-4.5, 4.5, n), np.random.RandomState(2).uniform(.5, 18, n), np.random.RandomState(3).uniform(-25, 25, n)], 1); u = time.time(); q = bk.points(P, 1, SPP); u = time.time()-u; print(f'     speed: {n*SPP*2/u/1e6:.1f} M rays/s on 2 threads in the small street')
    p = np.repeat([(0., 1.5, 0.)], 400, 0); q = bk.points(p, 1, SPP); print('     probe noise at one spot (std / mean): sky', np.round(q[:, 1].std()/q[:, 1].mean()*100, 1), '%  lamp', np.round(q[:, 7].std()/q[:, 7].mean()*100, 1), '%')
    print(f'{time.time()-t:.0f}s,', 'all good' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
