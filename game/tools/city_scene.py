"""Turns the layout into what the game draws: light charts and their atlas, facade panels, bars, props and light rows; runs the baker."""
import math, os, time, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ND
import city_mods, city_tex
from city_tex import INDEX as T
from city_ward import FH, GH
MOON, MOONCOL = (-.42, .62, .52), (.20, .30, .42)
# how each look is tinted, and how much light it gives back in the bake
LOOK = dict(pave=(.52, .53, .55), cut=(.70, .68, .62), plaster=(1, 1, 1), concrete=(1, 1, 1), tiles=(1, 1, 1), roof=(.62, .66, .70), metal=(.42, .47, .50), trim=(.86, .82, .74), bed=(.5, .55, .5), pier=(.74, .71, .64), step=(.62, .62, .60), wood=(1, 1, 1))
BASE = dict(pier='cut')
WALLS = dict(old=['plaster', 'plaster', 'plaster', 'brick', 'cut'], mid=['brick', 'brick', 'plaster', 'concrete'], slab=['concrete', 'concrete', 'panel'], glass=['panel'])
PANELS = dict(old=['old_a', 'old_a', 'old_b', 'old_c'], mid=['mid_a', 'mid_c', 'mid_b'], slab=['slab_a', 'slab_b'], glass=['glass_a', 'glass_b'])
SHOPS = dict(old=['shop_a', 'shop_b', 'shop_a', 'shop_shut'], mid=['shop_a', 'shop_b', 'shop_shut', 'lobby'], slab=['lobby', 'shop_a', 'shop_shut'], glass=['lobby', 'lobby', 'shop_a'])
FACES = [((1, 0, 0), 2, 1), ((-1, 0, 0), 2, 1), ((0, 1, 0), 0, 2), ((0, -1, 0), 0, 2), ((0, 0, 1), 0, 1), ((0, 0, -1), 0, 1)]
UV = [((0, 0, -1), (0, 1, 0)), ((0, 0, 1), (0, 1, 0)), ((1, 0, 0), (0, 0, -1)), ((1, 0, 0), (0, 0, 1)), ((1, 0, 0), (0, 1, 0)), ((-1, 0, 0), (0, 1, 0))]
SOLIDK = ('street', 'building', 'bridge', 'water')
enc = lambda x, top: np.clip(x/top, 0, 1)**(1/2.2)
SHOPLIKE = {'shop_a', 'shop_b', 'shop_shut', 'lobby', 'base'}
def compose(sty, bays, n, seed):
    """a front is made of vertical stacks, mirrored about its middle, with plant floors and a few exceptions. Also gives each window its flat: neighbours share one, so they light up together"""
    r = np.random.RandomState(seed); half = (bays+1)//2; c = lambda *a: a[r.randint(len(a))]
    if sty == 'old': main, other, ends, extra = c('old_a', 'old_b', 'old_c'), c('old_a', 'old_b', 'old_c'), 'old_blank', 'old_ac'
    elif sty == 'mid': main, other, ends, extra = c('mid_a', 'mid_c', 'mid_a'), c('mid_b', 'log_a', 'log_b', 'mid_b'), c('mid_blank', 'mid_c'), 'mid_ac'
    elif sty == 'slab': main, other, ends, extra = c('slab_b', 'slab_a', 'slab_b'), c('log_a', 'log_b', 'log_b'), c('slab_blank', 'slab_blank', 'log_a'), 'log_b'
    else: main, other, ends, extra = c('glass_a', 'glass_b'), c('glass_b', 'log_a', 'glass_a'), c('glass_b', 'slab_blank'), 'glass_b'
    step = c(2, 3, 3, 4); col = []
    for i in range(half): col.append(ends if i == 0 and bays > 3 else other if (i+(step == 2)) % step == 0 else main)
    service = r.randint(1, max(2, half)) if bays > 5 and r.rand() < .55 else -1; plant = c(7, 9, 11) if sty in ('slab', 'glass') and n > 9 else 0; plan, flats = [], []; cut = r.randint(1, 4)
    for fl in range(n):
        row = []; fs = []; f = r.randint(64); k = 0
        for i in range(bays):
            q = min(i, bays-1-i); m = col[q]
            if q == service and i < bays/2: m = 'pipes'
            elif plant and fl % plant == plant-1: m = 'louvre'
            elif r.rand() < (.13 if sty in ('old', 'mid') else .05): m = extra
            elif r.rand() < .05 and sty != 'glass': m = sty+'_blank'
            if (i+cut) % 3 == 0 or k > 3: f = r.randint(64); k = 0
            row.append(m); fs.append(f*4+k % 4); k += 1
        plan.append(row); flats.append(fs)
    return flats, plan
def rot(b, v): c, s = math.cos(b['yaw']), math.sin(b['yaw']); return (v[0]*c+v[2]*s, v[1], -v[0]*s+v[2]*c)


def build(w, P, H, OUT):
    t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:6.1f}s', *a, flush=True); S = w.solids; quick = '--quick' in sys.argv; level = lambda z: 0 if z < -50 else 7 if z < 70 else 14
    def hidden(p, me): b = w.inside(p); return b is not None and b is not me and b['kind'] in SOLIDK or abs(p[0]) > 235 or abs(p[2]) > 235
    faces, charts, first, count, quads, bars = [], [], [[-1]*6 for _ in S], [[0]*6 for _ in S], [], []
    # ---------------- which boxes get light charts, and which are drawn as bars lit by rows
    for b in S:
        if b['mat'] is None or b.get('facade'): continue
        big = b['kind'] in ('street', 'building', 'bridge') and not b.get('course') and sorted(b['h'])[1] > 1.3 and (b['mat'] != 'step' or min(b['h'][0], b['h'][2]) > 1.5)
        if big or b.get('chart'): b['charted'] = True
        else: bars.append(b)
    def face(b, k, tex, mat, tint, emis=(0, 0, 0), whole=False):
        n, ua, va = FACES[k]; U, V = b['h'][ua]*2, b['h'][va]*2; N, u, v = rot(b, n), rot(b, UV[k][0]), rot(b, UV[k][1]); c = b['c']; ext = b['h'][k//2]; o = [c[i]+N[i]*ext-u[i]*U/2-v[i]*V/2 for i in range(3)]
        at = lambda x, y, e=.06: tuple(o[i]+u[i]*x+v[i]*y+N[i]*e for i in range(3)); W, HH = max(2, round(U/tex)), max(2, round(V/tex)); nx, ny = (1, 1) if whole else (max(1, math.ceil(U/21)), max(1, math.ceil(V/21)))
        first[b['id']][k] = len(charts); fc = dict(W=W, H=HH, charts=[]); gx, gy = [round(W*i/nx) for i in range(nx+1)], [round(HH*i/ny) for i in range(ny+1)]
        for j in range(ny):
            for i in range(nx):
                x0, x1, y0, y1 = gx[i], gx[i+1], gy[j], gy[j+1]
                if x1 <= x0 or y1 <= y0: continue
                p, a, d = at(x0/W*U, y0/HH*V, 0), (x1-x0)/W*U, (y1-y0)/HH*V; m, q = max(2, min(12, int(a/1.4)+1)), max(2, min(12, int(d/1.4)+1))
                if not whole and all(hidden(at((x0+(x1-x0)*(e+.5)/m)/W*U, (y0+(y1-y0)*(f+.5)/q)/HH*V), b) for e in range(m) for f in range(q)): continue
                fc['charts'].append(len(charts)); charts.append(dict(p=p, u=u, v=v, n=N, U=a, V=d, w=x1-x0, h=y1-y0, x=x0, y=y0, emis=emis, block=max(0, b['block']), albedo=[.45*z for z in tint]))
                if not whole: quads.append((len(charts)-1, mat, tint))
        count[b['id']][k] = len(charts)-first[b['id']][k]
        if fc['charts']: faces.append(fc); return fc['charts'][0]
        return -1
    for b in S:
        if b.get('charted'):
            m = b['mat']; tint = [a*c for a, c in zip(LOOK[m], b['tint'])]
            for k in range(6):
                if k == 3 and b['c'][1]-b['h'][1] < -6: continue
                side = m == 'pave' and k not in (2, 3); face(b, k, .40 if k == 2 else .5, T['cut' if side else BASE.get(m, m)], LOOK['cut'] if side else tint)
        elif b.get('facade') and b['mat'] == 'roof': face(b, 2, .6, T['roof'], LOOK['roof'])
    # ---------------- facades: one chart per wall, and a module for every bay and floor
    lib = city_mods.library(); names = list(lib); idx = {n: i for i, n in enumerate(names)}; F = []; cells = bytearray(); r = np.random.RandomState(9); npan = 0
    for q in w.facades:
        g, fw, h, n = q['f'], q['w'], q['h'], q['floors']; bays = max(1, round(fw/3.3)); bw = fw/bays; p = g.at(0, h/2, -.5); bb = None
        for b in w.grid.get((int(p[0]//12), int(p[2]//12)), ()):
            if b.get('facade') and abs(b['c'][1]+b['h'][1]-g.o[1]-h) < .2 and math.hypot(*(g.at(0, 0, 0)[i]-b['c'][i] for i in (0, 2))) < max(b['h'][0], b['h'][2])+.1: bb = b
        if bb is None: continue
        k = max((4, 0, 5, 1), key=lambda k: sum(a*c for a, c in zip(rot(bb, FACES[k][0]), g.dir(0, 1)))); sty = q['style']; wall = WALLS[sty][q['seed'] % len(WALLS[sty])]
        if all((e := w.inside(g.at((i+.5)/6*fw-fw/2, h*(j+.5)/4, .5))) is not None and e['kind'] == 'building' for i in range(6) for j in range(4)): continue
        c = face(bb, k, .55 if g.o[1]-level(g.o[2]) < 22 else .95, 0, q['tint'], (.10, .062, .030) if q['side'] else (.02, .012, .006), True); order = PANELS[sty]; pick = order[q['seed'] % len(order)]; alt = order[(q['seed'] >> 4) % len(order)]; y = 0; row = []; kindof, plan = compose(sty, bays, n, q['seed'])
        for fl in range(n):
            fh = GH if fl == 0 and q['ground'] else FH
            for i in range(bays):
                x = -fw/2+(i+.5)*bw; s = r.randint(256); flat = kindof[fl][i]; e = w.inside(g.at(x, y+1.6, .35)); wallside = lambda b: b is not None and b['kind'] in ('building', 'street')
                if wallside(e) and wallside(w.inside(g.at(x-bw*.45, y+3, .35))) and wallside(w.inside(g.at(x+bw*.45, y+3, .35))): row += [255, s]; continue
                if fl == 0 and q['ground']: m = SHOPS[sty][(q['seed']+i*7+s % 3) % len(SHOPS[sty])] if q['shop'] else ('base' if s < 200 else 'shop_b')
                else:
                    balc = w.inside(g.at(x, y-.09, .6)); m = plan[fl][i]
                    if not q['side'] and s < 110: m = 'pipes' if s < 30 else sty+'_blank' if sty != 'glass' else m
                    if balc is not None and balc['kind'] == 'ledge' and sty in ('old', 'mid'): m = 'old_c'
                    if m.startswith('log') and w.inside(g.at(x, y+1.2, .25)) is not None: m = 'old_c' if sty == 'old' else 'slab_b'
                    if m == 'mid_b' and e is not None: m = 'mid_a'
                row += [idx[m], flat if m not in SHOPLIKE else s]; npan += 1
            y += fh
        off = len(cells)//2; cells += bytes(row); F.append(([*g.o, g.a, fw, h], [off, c, bays, n], [T[wall], max(0, q['block']), 1 if q['ground'] else 0, dict(old=0, mid=1, slab=2, glass=3)[sty]], q['tint']))
    say(len(charts), 'charts', sum(c['w']*c['h'] for c in charts), 'texels', len(F), 'facades', npan, 'panels')
    # ---------------- rows: light at a point, for everything that is not a big flat wall
    rows, B, PR = [], [], []; far = city_mods.FAR
    for b in bars:
        h = b['h']; f = lambda *p: tuple(b['c'][i]+v for i, v in enumerate(rot(b, p))); a = int(np.argmax(h)); two = [i for i in (0, 2) if i != a and h[i] > .8]; n = max(1, min(14, math.ceil(h[a]*2/3.2))); base = len(rows); side = two[0] if two else -1
        for i in range(n+1):
            for s in ((-1, 1) if side >= 0 else (0,)):
                p = [0, -h[1]-.22 if b.get('under') else h[1]+.22, 0]; p[a] = (-h[a]+2*h[a]*i/n)*.985
                if side >= 0: p[side] = s*(h[side]+.16)
                rows.append(f(*p))
        m = b['mat']; B.append(([b['id'], base, n, a], [T[BASE.get(m, m)], side & 255, 1 if b.get('course') else 0], [x*y for x, y in zip(LOOK[m], b['tint'])]))
    for p in w.props:
        o = p['p']; c, s = math.cos(p['yaw']), math.sin(p['yaw']); g = lambda x, y, z: (o[0]+x*c+z*s, o[1]+y, o[2]-x*s+z*c); sx, sy, sz = p['scale']; m = p['mod']; base = len(rows); at = [(0, .3, 0)]
        if m == 'span': at = [((i/5-.5)*sx, -.9, 0) for i in range(6)]
        elif m == 'cable': at = [((i/3-.5)*sx, -.35, 0) for i in range(4)]
        elif m == 'arch': at = [((i/2-.5)*sx, sy*.45, -.95) for i in range(3)]
        elif m == 'lattice': at = [(-2.2, sy/2, 0), (2.2, sy/2, 0)]
        elif m == 'awning': at = [(0, -.55, sz+.3)]
        elif m in ('railing', 'board', 'blade'): at = [(0, sy*.5, sz+.3)]
        elif m in ('pipe', 'vending', 'door', 'bulkhead'): at = [(0, sy*.5, .95 if m == 'vending' else .4)]
        elif m == 'dial': at = [(0, sy*.5, sz+.5)]
        elif m == 'herons': at = [(0, 8.4, .4)]
        elif m == 'strip': at = [((i/2-.5)*sx*.9, 0, .4) for i in range(3)]
        elif m in ('vstrip', 'riser'): at = [(0, sy*q, .45) for q in ((.5,) if sy < 9 else (.2, .5, .8))]
        elif m == 'bundle': at = [((i/3-.5)*sx, -.8, 0) for i in range(4)]
        elif m == 'pylon': at = [(0, 5, 1.0)]
        elif m == 'ticker': at = [(0, sy*.5, sz+.35)]
        elif m in ('charger', 'pump', 'drone', 'dronepad'): at = [(0, dict(charger=1.0, pump=1.7, drone=.7, dronepad=.5)[m], .35)]
        elif m == 'datamast': at = [(0, 5, .9)]
        elif m == 'kite': at = [(0, 0, .8)]
        elif m in ('tank', 'chiller', 'crate', 'barrel', 'planter', 'skylight', 'vent', 'cabin', 'duct', 'glasshouse'): at = [(0, sy+.35, 0)]
        elif m in ('treebed', 'lamppost', 'stall', 'barge', 'laundry', 'pots'): at = [dict(treebed=(0, 3.4, 0), lamppost=(.4, 2.4, .4), stall=(0, 1.5, .9), barge=(0, 1.3, -1.5), laundry=(0, 1, 0), pots=(0, .3, .25))[m]]
        if m not in idx: print('no model for', m); continue
        rows += [g(*q) for q in at]; PR.append(([*o, p['yaw'], sx, sy, sz], [idx[m], base, len(at), p['lamp'] & 65535], [max(0, p['block']), p['seed'], p.get('art', 0), idx[far[m]] if m in far else 255], [min(1, x) for x in p['tint']]))
    say(len(B), 'bars', len(PR), 'props', len(rows), 'light rows'); assert len(rows) < 65535 and len(charts) < 65535
    # ---------------- bake
    from city_bake import Baker
    bk = Baker(S, w.lamps, MOON, MOONCOL, 2); ot, ob, dv, ms, va = bk.charts(charts, first, count, 16 if quick else 96); say('charts baked')
    pr = bk.points(np.array(rows, np.float32), 0, 24 if quick else 64); say('rows baked, stuck inside something:', int(pr[:, 19].sum()))
    gx, gz = np.arange(-206, 207, 7.0), np.arange(-206, 207, 7.0); gy = np.array([-3.2, .9, 3.2, 6, 8.3, 11.5, 15.3, 19, 24, 31, 40, 54, 74, 100, 134], float); G = np.array([(x, y, z) for y in gy for z in gz for x in gx], np.float32); pg = bk.points(G, 1, 16 if quick else 40); say('probes baked')
    sh = (len(gy), len(gz), len(gx)); bad = pg[:, 19].reshape(sh) > 0; ii = ND.distance_transform_edt(bad, sampling=(2.5, 1, 1), return_distances=False, return_indices=True); pg = pg.reshape(*sh, 20)[tuple(ii)].reshape(-1, 20)      # probes buried in a building borrow from an open neighbour
    # ---------------- atlas: put faces back together, smooth them, cut them out again with the neighbour's texels as a border
    AW = 2048; order = sorted(range(len(charts)), key=lambda i: (-charts[i]['h'], -charts[i]['w'])); x = y = tall = 0; pos = {}
    for i in order:
        W, HH = charts[i]['w']+2, charts[i]['h']+2
        if x+W > AW: x = 0; y += tall; tall = 0
        tall = max(tall, HH); pos[i] = (x, y); x += W
    used = y+tall; AH = next(h for h in (1024, 1536, 2048, 2560, 3072, 4096) if used <= h); say('atlas', AW, AH, 'used rows', used)
    A = np.zeros((5, AH, AW, 3), np.float32); A[4, ..., :2] = .5; Va = va > 0
    for fc in faces:
        W, HH = fc['W'], fc['H']; blocks = sorted({int(b) for i in fc['charts'] for b in ob[i] if b >= 0}); L = {('sky', 0): np.zeros((HH, W, 3), np.float32), ('dir', 0): np.zeros((HH, W, 3), np.float32), ('ms', 0): np.zeros((HH, W, 1), np.float32)}; L.update({('b', b): np.zeros((HH, W, 3), np.float32) for b in blocks}); ok = np.zeros((HH, W), bool)
        for i in fc['charts']:
            c = charts[i]; sl = (slice(c['y'], c['y']+c['h']), slice(c['x'], c['x']+c['w'])); o, n = c['off'], c['w']*c['h']; f = lambda a: a[o:o+n].reshape(c['h'], c['w'], -1); ok[sl] = f(Va)[..., 0]; L['sky', 0][sl] = f(ot[:, 0]); L['ms', 0][sl] = f(ms); L['dir', 0][sl] = f(dv)@np.array([c['u'], c['v'], c['n']], np.float32).T
            for z in range(3):
                if ob[i][z] >= 0: L['b', int(ob[i][z])][sl] = f(ot[:, 1+z])
        if not ok.any(): ok[:] = True
        near = None if ok.all() else ND.distance_transform_edt(~ok, return_distances=False, return_indices=True)
        for k in L:
            if near is not None: L[k] = L[k][near[0], near[1]]
            L[k] = np.pad(ND.gaussian_filter(L[k], (.55, .55, 0) if k[0] in ('b', 'dir') else (.95, .95, 0), mode='nearest'), ((1, 1), (1, 1), (0, 0)), 'edge')
        d = L['dir', 0]; L['dir', 0] = d/np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-6)
        for i in fc['charts']:
            c = charts[i]; X, Y = pos[i]; sl = (slice(c['y'], c['y']+c['h']+2), slice(c['x'], c['x']+c['w']+2)); D = (slice(Y, Y+c['h']+2), slice(X, X+c['w']+2)); A[(0, *D)] = enc(L['sky', 0][sl], .6)
            for z in range(3):
                if ob[i][z] >= 0: A[(1+z, *D)] = enc(L['b', int(ob[i][z])][sl], 4)
            A[(4, *D)] = np.concatenate([L['dir', 0][sl][..., :2]*.5+.5, L['ms', 0][sl][..., :1]], -1)
    for i, n in enumerate(('sky', 'a', 'b', 'c', 'dir')): a = A[i]+(np.random.RandomState(i).rand(AH, AW, 1)-.5)/255; Image.fromarray((np.clip(a, 0, 1)*255+.5).astype(np.uint8)).save(f'{OUT}/light_{n}.webp', quality=90 if i < 4 else 84, method=5)
    say('light maps written')
    # ---------------- rows and probes as 20 bytes: sky rgb, moon | sky direction, openness | lamp a rgb, block | lamp b rgb, block | lamp direction
    def pack(q):
        o = np.zeros((len(q), 20), np.uint8); u = lambda v: np.clip(v*255+.5, 0, 255).astype(np.uint8); s = q[:, :3]; sk = s.mean(1, keepdims=True)+1e-6; o[:, 0:3] = u(enc(s, 2.4)); o[:, 3] = u(q[:, 6]); o[:, 4:7] = u(np.clip(q[:, 3:6]/sk, -1, 1)*.5+.5); o[:, 7] = u(q[:, 18]); o[:, 8:11] = u(enc(q[:, 7:10], 8)); o[:, 12:15] = u(enc(q[:, 10:13], 8))
        lum = (q[:, 7:10].mean(1)+q[:, 10:13].mean(1)+1e-6)[:, None]; e = np.linalg.norm(q[:, 13:16], axis=1, keepdims=True); k = np.clip(e/lum*.8, 0, 1); o[:, 16:19] = u(q[:, 13:16]/np.maximum(e, 1e-6)*k*.5+.5); o[:, 11] = np.maximum(0, q[:, 16]); o[:, 15] = np.maximum(0, q[:, 17]); return o
    P.add('rows', pack(pr), 20); P.add('probes', pack(pg), 20); H['probeGrid'] = dict(x0=float(gx[0]), z0=float(gz[0]), step=7.0, nx=len(gx), nz=len(gz), y=gy.tolist())
    # ---------------- charts, quads, facades, bars, props
    col = lambda c: [int(np.clip(x*160, 0, 255)) for x in c]
    P.add('chart', np.array([[*c['p'], *c['u'], *c['v'], *c['n'], c['U'], c['V']] for c in charts], np.float32), 14); P.add('chartAt', np.array([[pos[i][0]+1, pos[i][1]+1, c['w'], c['h']] for i, c in enumerate(charts)], np.uint16), 4); P.add('chartBlock', np.array([[max(0, b) for b in ob[i]]+[0] for i in range(len(charts))], np.uint8), 4)
    P.add('quad', np.array([q[0] for q in quads], np.uint16)); P.add('quadLook', np.array([[q[1], *col(q[2])] for q in quads], np.uint8), 4)
    P.add('facade', np.array([f[0] for f in F], np.float32), 6); P.add('facadeAt', np.array([f[1] for f in F], np.uint32), 4); P.add('facadeLook', np.array([[*f[2], *col(f[3]), 0] for f in F], np.uint8), 8); P.add('panel', np.frombuffer(bytes(cells), np.uint8), 2)
    P.add('bar', np.array([b[0] for b in B], np.uint16), 4); P.add('barLook', np.array([[*b[1], 0, *col(b[2]), 0] for b in B], np.uint8), 8)
    P.add('prop', np.array([p[0] for p in PR], np.float32), 7); P.add('propAt', np.array([p[1] for p in PR], np.uint16), 4); P.add('propLook', np.array([[*p[2], *[int(x*255) for x in p[3]], 0] for p in PR], np.uint8), 8)
    # ---------------- the model kit, 32 bytes a vertex: position, normal and openness, uv, material, colour, tinted or not
    mv, mt, off, nv, nt = [], [], [], 0, 0
    for n in names:
        m = lib[n]; v, f, ao = m['v'], m['f'], m['ao']; q = np.zeros((len(v), 32), np.uint8); q[:, 0:12] = v[:, :3].astype('<f4').view(np.uint8).reshape(-1, 12); q[:, 12:15] = (np.clip(v[:, 3:6], -1, 1)*127).round().astype(np.int8).view(np.uint8); q[:, 15] = np.clip(ao*255, 0, 255); q[:, 16:24] = v[:, 6:8].astype('<f4').view(np.uint8).reshape(-1, 8)
        q[:, 24] = v[:, 8]; q[:, 25:28] = np.clip(v[:, 9:12]*127, 0, 255); q[:, 28] = v[:, 12]; mv.append(q); mt.append(f); g = v[np.isin(v[:, 8], (20, 24))]; pane = [float(x) for x in (g[:, 0].min(), g[:, 1].min(), g[:, 0].max(), g[:, 1].max())] if m['kind'] == 'panel' and len(g) else None; off.append([nv, len(v), nt, len(f), pane, int(g[0, 8]) if len(g) else 0]); nv += len(v); nt += len(f)*3
    P.add('kitV', np.concatenate(mv), 32); P.add('kitT', np.concatenate(mt).astype(np.uint16).ravel()); H['kit'] = off; H['kitNames'] = names; H['atlas'] = [AW, AH]; H['surfaces'] = [[n, m] for n, m in city_tex.SURF]; H['moon'] = [list(MOON), list(MOONCOL)]
    if '--notex' not in sys.argv: city_tex.surfaces(OUT); city_tex.signs(OUT); say('textures written')
    LIVE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'city'); H['files'] = {f: os.path.getsize(f'{q}/{f}') for q in (LIVE, OUT) if os.path.isdir(q) for f in sorted(os.listdir(q)) if f.endswith('.webp')}; say(H['files'])
