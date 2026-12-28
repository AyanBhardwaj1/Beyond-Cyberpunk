"""The wardrobe of the crews: trousers, jackets, coats, hoods, boots, gloves, belts. Every garment is a cut (a distance field round the body), a place where it is held and an amount of spare cloth; crews_cloth.py hangs it.
Each function takes the Crew it dresses and the name of a palette entry, and draws the outer layers over the inner ones."""
import numpy as np
from crews_body import *
ax = lambda p: np.abs(p[..., 0])
wrist = lambda p, up=0.: (np.stack([ax(p), p[..., 1], p[..., 2]], -1)-(WR+unit(EL-WR)*up))@unit(WR-EL)      # < 0 above the wrist
arm_side = lambda p: ax(p)-np.interp(p[..., 1], [0, .78, 1.12, 1.32, 1.42, 1.50, 1.62], [.46, .38, .31, .240, .190, .180, .150])      # > 0 on the arm
def soft(p, r=.02): return (FORM(p)+FORM(p+V(0, r, 0))+FORM(p-V(0, r, 0)))/3
def tube_y(p, rows, z=-.012):
    """An upright oval that changes with height: rows (y, half width, half depth, shift to the front)."""
    y = p[..., 1]; R = np.array(sorted(rows)); a, b, c = (np.interp(y, R[:, 0], R[:, i]) for i in (1, 2, 3)); k = np.sqrt((p[..., 0]/a)**2+((p[..., 2]-z-c)/b)**2); return (k-1)*np.minimum(a, b)

def trousers(C, k, wide=.014, calf=.022, long=1.09, cuff=.078, tuck=False, tris=2300, top=.985, key=''):
    g = lambda p: np.interp(p[..., 1], [.05, .30, .52, .80, 1.05], [calf*1.1, calf, wide*.9, wide, .008]); f = lambda p: soft(p)-g(p); keep = lambda p: np.maximum(np.maximum(p[..., 1]-top, cuff-p[..., 1]), ax(p)-.34); boot = getattr(C, 'boot', None); under = [FORM] if boot is None or tuck else [FORM, lambda p: boot(np.stack([ax(p), p[..., 1], p[..., 2]], -1))-.002]
    hold = lambda v: np.maximum(step_(v[:, 1], top-.05, top-.01), step_(-v[:, 1], -cuff-.05, -cuff)*(1. if tuck else .55 if calf < .03 else .35)); room = lambda v: np.stack([np.full(len(v), 1.01), 1+(long-1)*np.interp(v[:, 1], [.1, .5, .85, .95], [1.7, 1., .7, 0]), np.full(len(v), 1.01)], 1)
    C.cloth('trousers', f, k, ((-.36, cuff-.03, -.26), (.36, 1.07, .24)), keep, tris=tris, hold=hold, room=room, under=under, seed=3, key=f'{wide}{calf}{long}{cuff}{tuck}{top}{getattr(C, "boot_key", "")}{"h36" if calf >= .03 else ""}{key}'); C.layers.append(lambda p: np.where((p[..., 1] < top+.01) & (ax(p) < .34), FORM(p)-wide-.010, 9.))
_skirt = skirt_for()
def coat_w(p): a = (step_(ax(p), .33, .38)*step_(p[:, 1], .70, .74))[:, None]; return _skirt(p)*(1-a)+weights_for(p)*a      # the ends of the sleeves hang lower than the waist: they belong to the arms, not to the skirt
def jacket(C, k, wide=.020, sleeve=.018, hem=.93, long=1.08, arms=1.13, neck=1.575, vee=0., open_=0., cuff=.012, band=True, tris=3600, short=None, key='', name='jacket', skirt=None, w=None):
    """hem: height of the lower edge. open_: half width of the gap in front, 0 = closed. short: metres of forearm (or more) left bare, no sleeve at all below 0. skirt: rows for tube_y, for coats."""
    def f(p):
        a = step_(arm_side(p), -.03, .05); g = wide*(1-a)+sleeve*a; y = p[..., 1]; g = g+np.where(a < .5, np.interp(y, [.9, 1.0, 1.25, 1.45, 1.56], [.006, .004, .004, -.004, -.010]), 0); d = soft(p, .03)-g
        return d if skirt is None else smin(d, np.maximum(tube_y(p, skirt), y-1.12), .05)
    low = (lambda p: hem-p[..., 1]) if skirt is None else (lambda p: hem-p[..., 1]); up = lambda p: p[..., 1]-neck+np.where(p[..., 2] > .0, vee*np.maximum(1-ax(p)/(.045+vee*.32), 0), 0)-.55*np.maximum(-p[..., 2]-.03, 0)-.10*np.minimum(ax(p), .1)
    def keep(p):
        arm = arm_side(p) > .0; r = np.where(arm & (p[..., 1] < 1.30), wrist(p, cuff if short is None else short), np.maximum(low(p), up(p)))
        if skirt is not None: r = np.where(ax(p) > .36, wrist(p, cuff if short is None else short), r)
        return r if not open_ else np.maximum(r, np.where(p[..., 2] > .0, open_-ax(p), -1.))
    def hold(v):
        a = arm_side(v); c = np.where(a > 0, step_(wrist(v, cuff if short is None else short), -.035, -.010)*.75, 0); s = step_(v[:, 1], neck-.035, neck-.005); b = np.where(a < 0, step_(-v[:, 1], -hem-.03, -hem-.005), 0)*(band and skirt is None)*.8; return np.maximum(np.maximum(c, s), b)
    def room(v): a = step_(arm_side(v), .0, .05); y = 1+(long-1)*np.interp(v[:, 1], [.9, 1.0, 1.3, 1.5], [1., 1.2, .8, 0]); r = 1+(arms-1)*np.ones(len(v)); return np.stack([1.012*(1-a)+r*a, y*(1-a)+r*a, 1.012*(1-a)+r*a], 1)
    box = ((-.64, min(hem, .97)-.05 if skirt is None else hem-.05, -.34), (.64, neck+.09, .34)); C.cloth(name, f, k, box, keep, tris=tris, hold=hold, room=room, under=[FORM, *C.layers], seed=5, hides=True, w=w or (weights_for if skirt is None else coat_w), key=f'{wide}{sleeve}{hem}{long}{arms}{neck}{vee}{open_}{cuff}{band}{short}{skirt}{len(C.layers)}{key}'); C.layers.append(lambda p: np.where(p[..., 1] > hem, FORM(p)-wide*.8, 9.))
def coat(C, k, hem=.50, flare=1., open_=.02, tris=4600, key='', **q): return jacket(C, k, hem=hem, open_=open_, skirt=[(1.12, .165, .125, 0), (1.02, .185, .140, 0), (.80, .225*flare, .190*flare, 0), (.45, .275*flare, .245*flare, 0)], band=False, tris=tris, name='coat', key=key, **q)

# ---------------------------------------------------------------- head and neck. HO: middle of the head at the height of the eyes
HO = V(0, 1.735, .012); skull = ellipsoid(HO+V(0, .040, -.012), (.082, .098, .103))
def hood_up(C, k, room=.020, deep=.028, tris=1500, long=1.05, key='shut'):
    """A hood over the head with an opening in front, its foot lying on the shoulders."""
    core = lambda p: smin(ellipsoid(HO+V(0, .022, -.022), (.094+room, .128+room, .122+room))(p), smin(np.maximum(tube_y(p, [(1.66, .098, .105, -.02), (1.60, .105, .115, -.02), (1.54, .150, .135, -.02), (1.49, .200, .150, -.02), (1.40, .24, .165, -.02)]), p[..., 1]-1.72), FORM(p)-.022, .03), .045)
    mouth = lambda p: np.maximum(p[..., 2]-(.012+deep)-.05*np.abs(p[..., 1]-HO[1]-.02)*0, np.sqrt((p[..., 0]/.078)**2+((p[..., 1]-HO[1]+.012)/.112)**2)-1)      # < 0 in the opening once z is in front
    keep = lambda p: np.maximum(np.maximum(1.475-p[..., 1]-.25*np.minimum(ax(p), .14), ax(p)-.215), np.where(p[..., 2] > .02, -(np.sqrt((p[..., 0]/.080)**2+((p[..., 1]-HO[1]+.014)/.110)**2)-1)*.08, -1.))
    hold = lambda v: np.maximum(step_(-v[:, 1], -1.53, -1.49)*.9, np.where((v[:, 1] > 1.60) & (v[:, 2] > .055), .55, 0)); w = lambda p: (lambda h, W: row(len(p), dict(head=1.))*h[:, None]+W*(1-h)[:, None])(step_(p[:, 1], 1.585, 1.675), weights_for(np.where((p[:, 1] > 1.60)[:, None], np.stack([p[:, 0]*.4, np.full(len(p), 1.60), p[:, 2]*.4], 1), p)))
    C.cloth('hood', core, k, ((-.26, 1.40, -.24), (.26, 1.96, .24)), keep, h=.012, tris=tris, under=[FORM, skull, *C.layers], hold=hold, room=lambda v: np.full(len(v), long), gap=.010, steps=90, seed=7, w=w, hemmed=.010, key=f'{room}{deep}{long}{len(C.layers)}{key}')
def hood_down(C, k, tris=1000, key='', fat=1.):
    """The same hood pushed back: a loose roll on the shoulders and the bag of it on the back."""
    ring = lambda p: (lambda q: np.sqrt((np.sqrt((q[..., 0]/1.10)**2+q[..., 2]**2)-.100)**2+(q[..., 1]*.8)**2)-.030*fat)(p-V(0, 1.565, -.030)-np.stack([p[..., 0]*0, -.32*(p[..., 2]+.03)-.18*np.abs(p[..., 0]), p[..., 0]*0], -1)); bag = ellipsoid((0, 1.500, -.150), (.100, .070*fat, .038*fat)); f = lambda p: smin(ring(p), bag(p), .05)
    C.cloth('hood', f, k, ((-.22, 1.34, -.28), (.22, 1.70, .16)), lambda p: FORM(p)*-1-.02, h=.012, tris=tris, under=[FORM, *C.layers], hold=lambda v: np.where(v[:, 2] > -.02, .70, np.interp(v[:, 1], [1.42, 1.56], [.42, .62])), room=lambda v: np.full(len(v), 1.09), gap=.004, steps=50, seed=9, hemmed=0, w=lambda p: weights_for(p)*.5+row(len(p), dict(chest=.5)), key=f'{fat}{len(C.layers)}{key}')
def scarf(C, k, tris=900, up=0., fat=1., key=''):
    """Wound twice round the neck, high enough to hide a chin when `up` is given."""
    def f(p):
        q = p-V(0, 1.612+up, -.018); a = np.arctan2(q[..., 0], q[..., 2]); r = np.sqrt((q[..., 0])**2+(q[..., 2]*.92)**2); y = q[..., 1]-.030*q[..., 2]/.1; one_ = np.sqrt((r-.082)**2+((y-.018-.012*np.sin(a+1))*.62)**2)-.022*fat; two = np.sqrt((r-.094)**2+((y+.022+.014*np.sin(a*1.+3.4))*.66)**2)-.023*fat; return smin(one_, two, .012)
    C.cloth('scarf', f, k, ((-.17, 1.50, -.19), (.17, 1.74+up, .18)), lambda p: np.full(p.shape[:-1], -1.), h=.010, tris=tris, under=[FORM, *C.layers], hold=lambda v: np.full(len(v), .80), room=lambda v: np.full(len(v), 1.08), gap=.004, steps=80, seed=11, hemmed=0, w=lambda p: row(len(p), dict(neck=.55, head=.25, chest=.2)), key=f'{up}{fat}{len(C.layers)}{key}')
def beanie(C, k, low=.020, tall=.010, fold=True, tris=650, key=''):
    f = lambda p: smin(ellipsoid(HO+V(0, .036+tall, -.014), (.090, .108+tall, .112))(p), FORM(p)-.010, .02); keep = lambda p: HO[1]+low-p[..., 1]-.20*np.minimum(-p[..., 2], .1)*0+.22*np.minimum(p[..., 2], .06)*-1
    C.cloth('cap', f, k, ((-.14, 1.68, -.17), (.14, 1.96, .15)), keep, h=.010, tris=tris, under=[FORM, skull], hold=lambda v: step_(-v[:, 1], -HO[1]-low-.06, -HO[1]-low-.02), room=lambda v: np.full(len(v), 1.05), gap=.004, steps=50, seed=13, w='head', key=f'{low}{tall}{key}')
    if fold: g = lambda p: np.abs(f(p)-.004)-.0045; C.solid('capfold', both(g, lambda p: np.abs(p[..., 1]-HO[1]-low-.022-.22*np.minimum(p[..., 2], .06))-.021, .004), k, ((-.14, 1.68, -.17), (.14, 1.90, .15)), .005, 420, 'head', hard=False, key=f'fold{low}{tall}')
def shell(C, name, f, k, box, g=(.010, .016), tris=500, w='head', step=.005, r=.003, key='', base=None, **q):
    """A stiff layer between two distances from the body (or from `base`), only where f(p) < 0: masks, plates, pads."""
    b = base or FORM; a, e = g; C.solid(name, both(lambda p: np.maximum(b(p)-e, a-b(p)), f, r), k, box, step, tris, w, key=f'{g}{r}{key}', **q)

# ---------------------------------------------------------------- hands and feet
def boot_form(top, wide=1.):
    A_, T_ = J['footL'], J['toeL']; up = cone(A_+V(0, top-.092, -.002), A_+V(0, -.030, -.010), .058*wide, .050*wide); foot = union(ellipsoid(A_+V(.001, -.046, -.030), (.043*wide, .046, .046)), cone(A_+V(.003, -.026, .020), T_+V(-.002, .012, -.02), .044*wide, .038*wide), ellipsoid(T_+V(.002, .004, .008), (.051*wide, .037, .064)), k=.03); return lambda p: smin(np.maximum(up(p), p[..., 1]-top), foot(p), .022)
def boots(C, k, sole, top=.215, tris=420, wide=1., key=''):
    """Before the trousers, so that these can fall over them."""
    A_ = J['footL']; f = C.boot = boot_form(top, wide); C.boot_key = f'{top}{wide}'; lo, hi = A_+V(-.10, -.12, -.12), A_+V(.12, top-.05, .24)
    crease = lambda p: .0022*np.sin(p[..., 1]*150+4*np.sin(p[..., 0]*40+p[..., 2]*25))*np.exp(-((p[..., 1]-.115)/.045)**2); C.solid('boot', both(lambda p: f(p)-crease(p), lambda p: .020-p[..., 1], .003), k, (lo, hi), .006, tris, weights_for, True, hard=False, key=f'{top}{wide}{key}')
    s = lambda p: both(lambda q: f(np.stack([q[..., 0], np.maximum(q[..., 1], .030), q[..., 2]], -1))-.005, lambda q: np.maximum(q[..., 1]-.027, .001-q[..., 1]), .003)(p); C.solid('sole', s, sole, (lo, hi), .006, 150, weights_for, True, key=f'{top}{wide}{key}')
def gloves(C, k, cuff=.03, g=.0030, tris=900, key=''):
    f = lambda p: EXACT(p)-g
    end = lambda p: wrist(p, cuff)*-1; C.solid('glove', both(f, lambda p: np.maximum(end(p), .30-p[..., 0]), .003), k, (WR-V(.09, .24, .10), WR+V(.17, .09, .16)), .0045, tris, weights_for, True, hard=False, key=f'{cuff}{g}{key}')
def hands(C, k='skin', tris=800): gloves(C, k, .06, 0., tris, 'bare')
def head(C, k='skin', tris=1500, below=1.50): C.solid('head', both(EXACT, lambda p: np.maximum(below-p[..., 1], ax(p)-.14), .003), k, ((-.16, below-.03, -.17), (.16, 1.95, .17)), .0055, tris, weights_for, hard=False, key=f'head{below}')

# ---------------------------------------------------------------- things to carry things
def belt(C, k, buckle=None, y=1.005, wide=.040, on=('trousers', 'jacket'), key=''):
    a = np.linspace(0, 2*np.pi, 61); C.line(on, np.stack([np.sin(a)*.22, np.full(61, y)+.008*np.cos(a), np.cos(a)*.17-.012], 1), wide, k, .003, .028, name='belt', high=.004)
    if buckle: box_at(C, 'buckle', buckle, (0, y+.008, .19), (0, 0, 1), (.024, .019, .005), on)
def box_at(C, name, k, p, out, size, on=('jacket',), r=.004, w=None, mirror=False, sink=.004, tris=44):
    """A small box that sits on what is already there: pouches, buckles, radios."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    L = [q for q in C.buf if any(q[6].startswith(o) for o in on)]; b = np.cumsum([0]+[len(q[0]) for q in L]); P, T, W = np.concatenate([q[0] for q in L]), np.concatenate([q[1]+o for q, o in zip(L, b)]), np.concatenate([q[4] for q in L]); at, n, i, _ = BVHTree.FromPolygons(P.tolist(), T.tolist()).find_nearest(Vector(p)); z = unit(np.asarray(out, float)); x = unit(np.cross((0, 1, 0), z)); R = np.stack([x, np.cross(z, x), z], 1); s = V(*size)
    from human import bevel_box
    q = bevel_box(np.array(at)+z*(s[2]-sink), s, r, R); G = W[T[i][0]]; C.put(name, *q, k, (lambda _: np.repeat(G[None], len(q[0]), 0)) if w is None else w, mirror)

# ---------------------------------------------------------------- what they put on their faces and over everything
FACE = ((-.13, 1.60, -.16), (.13, 1.94, .17)); hx = lambda p: (p-HO)
def half_mask(C, k, filters=None, key=''):
    """Covers nose, mouth and chin; two filters at the sides when a second colour is given."""
    f = lambda p: (lambda q: np.maximum(np.maximum(q[..., 1]+.030-.018*np.exp(-(q[..., 0]/.022)**2), -.125-q[..., 1]), .012-q[..., 2]+.25*np.maximum(-q[..., 1]-.07, 0)))(hx(p)); b = lambda p: smin(EXACT(p), cone(HO+V(0, -.045, .070), HO+V(0, -.085, .068), .024, .026)(p), .03); shell(C, 'mask', f, k, FACE, (.002, .011), 420, key='half'+key, base=b)
    if filters: C.solid('filter', cone(HO+V(.044, -.078, .066), HO+V(.076, -.086, .088), .024, .026), filters, ((0, 1.60, .02), (.13, 1.72, .15)), .005, 160, 'head', True, key='filter')
def goggles(C, k, glass, up=0., wide=.030, key=''):
    """Two round glasses in a soft frame. up: metres pushed up onto the forehead."""
    lift = V(0, up, -.22*up); fr = lambda p: (lambda q: np.maximum(np.abs(q[..., 1]-.002)-.031, -.01-q[..., 2]))(hx(p-lift)); shell(C, 'frame', fr, k, ((-.12, 1.66+up, -.03), (.12, 1.82+up, .17)), (.001, .013), 300, key=f'gog{up}', base=EXACT)
    c = HO+V(.033, .002, .098)+lift; C.solid('rim', cone(c-V(0, 0, .022), c+V(.004, 0, .012), wide, wide-.002), k, (c-.06, c+.06), .005, 140, 'head', True, key=f'rim{up}{wide}'); C.solid('glass', ellipsoid(c+V(.004, 0, .034), (wide-.006, wide-.006, .013)), glass, (c-.05, c+.07), .005, 90, 'head', True, hard=False, key=f'lens{up}{wide}')
def visor(C, k, low=-.050, high=.045, key=''):
    f = lambda p: (lambda q: np.maximum(np.maximum(q[..., 1]-high, low-q[..., 1]), .0-q[..., 2]))(hx(p)); shell(C, 'visor', f, k, FACE, (.004, .012), 420, key=f'vis{low}{high}{key}', base=ellipsoid(HO+V(0, -.004, -.004), (.083, .115, .108)), hard=False)
def veil(C, k, lamp, tris=520, at=(.016,)):
    """Cloth over the whole face, drawn tight, with one upright line of light a little beside the middle, like a door left ajar. No eyes: that is the mark of the Unlit."""
    b = lambda p: smin(EXACT(p), ellipsoid(HO+V(0, -.02, .030), (.070, .100, .070))(p), .03); f = lambda p: np.maximum(-.11-hx(p)[..., 1], np.maximum(hx(p)[..., 1]-.085, -.02-hx(p)[..., 2])); shell(C, 'veil', f, k, FACE, (.004, .009), tris, key='veil', base=b, hard=False); a = np.linspace(0, 1, 13)
    for i, x in enumerate(at): C.line(['veil'], np.stack([np.full(13, x), HO[1]+.050-a*.128, np.full(13, .2)], 1), .0056, lamp, .0014, .006, name=f'eyes{i}' if i else 'eyes')
def full_helmet(C, k, dark, line=None, key='', slit=.013):
    """A closed helmet of three plates: crown, cheeks, jaw, and one narrow window."""
    core = lambda p: smin(ellipsoid(HO+V(0, .020, -.010), (.104, .128, .128))(p), smin(ellipsoid(HO+V(0, -.072, .034), (.080, .062, .086))(p), cone(HO+V(0, -.08, -.045), HO+V(0, -.04, -.04), .078, .085)(p), .03), .035); win = lambda p: np.maximum(np.abs(hx(p)[..., 1]-.002+.12*ax(p))-slit, .035-hx(p)[..., 2]); seam = lambda p: np.minimum(np.abs(hx(p)[..., 1]+.042-.10*ax(p)), np.abs(hx(p)[..., 1]-.052))-.0018
    out = lambda p: (lambda c: np.maximum(np.maximum(c, -np.minimum(win(p), np.maximum(seam(p), -c-.006))), HO[1]-.128-p[..., 1]))(core(p)); C.solid('helmet', out, k, ((-.13, 1.58, -.17), (.13, 1.92, .16)), .0048, 1100, 'head', key='full'+key); C.solid('inner', lambda p: np.maximum(core(p)+.007, .02-hx(p)[..., 2]), dark, ((-.12, 1.68, .0), (.12, 1.80, .16)), .006, 160, 'head', hard=False, key='inner'+key)
    if line: a = np.linspace(-1, 1, 11); C.line(['inner'], np.stack([a*.060, HO[1]+.002-.12*np.abs(a*.060), np.full(11, .2)], 1), .0045, line, .002, .01, name='eyes')
def open_helmet(C, k, key=''):
    core = ellipsoid(HO+V(0, .030, -.012), (.106, .122, .130)); C.solid('helmet', lambda p: np.maximum(np.abs(core(p))-.004, HO[1]+.030-p[..., 1]-np.interp(p[..., 2], [-.13, -.03, .05], [.085, .070, -.012])), k, ((-.13, 1.66, -.17), (.13, 1.91, .15)), .005, 700, 'head', key='open'+key)
def hat(C, k, band=None, wide=.085, tall=.085, key=''):
    """Round crown, flat brim that droops a little."""
    y0 = HO[1]+.058; crown = lambda p: np.maximum(tube_y(p, [(y0-.02, .090, .108, .002), (y0+tall*.6, .086, .102, .002), (y0+tall, .076, .090, .002)]), np.maximum(p[..., 1]-y0-tall, y0-.012-p[..., 1])); br = lambda p: np.maximum(np.abs(p[..., 1]-y0+.004+2.7*np.maximum(ax(p)-.06, 0)**2+.10*np.maximum(p[..., 2]-.08, 0))-.0035, np.sqrt((p[..., 0]/.90)**2+(p[..., 2]+.010)**2)-.108-wide); C.solid('hat', lambda p: smin(crown(p), br(p), .012), k, ((-.22, y0-.06, -.25), (.22, y0+tall+.03, .22)), .0055, 760, 'head', hard=False, key=f'hat{wide}{tall}{key}')
    if band: C.solid('hatband', lambda p: np.maximum(tube_y(p, [(y0-.02, .0935, .1115, .002), (y0+.05, .091, .108, .002)]), np.abs(p[..., 1]-y0-.018)-.011), band, ((-.12, y0-.02, -.14), (.12, y0+.05, .13)), .0055, 200, 'head', key=f'band{tall}{key}')
def peak(C, k, key=''): C.solid('peak', lambda p: np.maximum(np.abs(hx(p)[..., 1]-.050+.42*np.maximum(hx(p)[..., 2]-.085, 0)+2.7*p[..., 0]**2)-.0032, np.maximum(np.sqrt(p[..., 0]**2*1.25+(hx(p)[..., 2]-.055)**2)-.098, .06-hx(p)[..., 2])), k, ((-.12, 1.70, .04), (.12, 1.84, .20)), .0045, 200, 'head', key='peak'+key)
def hair(C, k, tris=700, back=.0, knot=False, key=''):
    line = lambda p: (lambda q: -(q[..., 1]-.052+np.where(q[..., 2] < .02, np.interp(q[..., 2], [-.12, -.05, .02], [.125, .100, .045]), 0)))(hx(p)); f = lambda p: EXACT(p)-.011-.0035*np.sin(p[..., 0]*170+3*np.sin(p[..., 1]*40))*np.clip((p[..., 1]-1.70)/.1, 0, 1)-back; g = both(f, line, .012); h = (lambda p: smin(g(p), ellipsoid(HO+V(0, .085, -.118), (.040, .038, .042))(p), .02)) if knot else g; C.solid('hair', h, k, ((-.13, 1.62, -.21), (.13, 1.96, .15)), .0055, tris, 'head', hard=False, key=f'hair{back}{knot}{key}')
def plate(C, name, k, at, size, g=(.020, .034), w=None, mirror=True, tris=220, r=.005, key=''):
    """A stiff pad over whatever lies there: a rounded box in space cuts it out of a shell round the body."""
    a, s = V(*at), V(*size); shell(C, name, rbox(at, size, min(size)*.45), k, (a-s-.03, a+s+.03), g, tris, w or weights_for, .0060, r, f'{name}{at}{size}{key}', FORM, mirror=mirror)
def chest_plate(C, k, g=(.026, .040), key=''): plate(C, 'plate', k, (0, 1.330, .10), (.135, .135, .09), g, mirror=False, tris=420, key=key); plate(C, 'backplate', k, (0, 1.340, -.13), (.135, .145, .09), g, mirror=False, tris=300, key=key)
def shoulders(C, k, g=(.026, .038), key=''): plate(C, 'pad', k, SH+V(.045, -.020, 0), (.062, .080, .085), g, tris=260, key=key, w=lambda p: row(len(p), dict(armL=.75, chest=.25)))
def bumper(C, k, g=(.050, .072), key=''):
    """One great pad, on the shoulder that goes first. The other stays bare: a lopsided outline."""
    c = SH+V(.022, -.004, .002); f = lambda p: np.maximum(np.maximum(ellipsoid(c, (.118, .124, .122))(p), -ellipsoid(c, (.100, .106, .104))(p)), np.maximum(SH[1]-.052-.25*(p[..., 0]-SH[0])-p[..., 1], SH[0]-.060-p[..., 0]))
    C.solid('pad', f, k, (c-.16, c+.16), .0065, 460, lambda p: row(len(p), dict(armL=.6, chest=.4)), key='dome'+key)
smin_all = lambda l: np.min(np.stack(l), 0)
def headward(p, lo=1.45, hi=1.68): h = step_(p[:, 1], lo, hi); W = row(len(p), dict(head=1.))*h[:, None]; return W+row(len(p), dict(chest=.7, neck=.3))*(1-h)[:, None]
def tail(C, k, long=.62, thick=.036, key=''):
    """The point of a hood drawn out into a long soft tail that lies on the head and down the back."""
    t = np.linspace(0, 1, 14); r = thick*(1.30-.80*t); under = np.concatenate([q[0] for q in C.buf if q[6] in ('hood', 'jacket')]); top = under[np.abs(under[:, 0]) < .05][:, 1].max(); y = top-.030-long*t**1.1; c = []
    for x_, y_, r_ in zip(.012*np.sin(t*7), y, r): m = under[(np.abs(under[:, 0]-x_) < .045) & (np.abs(under[:, 1]-y_) < .030)]; c.append(V(x_, y_, m[:, 2].min()-r_*.45))
    c = np.array(c); c[0, 2] = min(c[0, 2]+.05, -.03)
    for _ in range(2): c[1:-1] = (c[:-2]+c[1:-1]*2+c[2:])/4
    f = lambda p: smin_all([cone(c[i], c[i+1], r[i], r[i+1])(p) for i in range(13)])-.003*np.sin(p[..., 1]*120); C.solid('tail', f, k, (c.min(0)-.07, c.max(0)+.07), .0085, 320, headward, hard=False, key=f'tail3{long}{thick}{key}')
def ribbons(C, k, long=.46, key=''):
    """A knot at the back of the head and two broad ends that fall between the shoulders."""
    c = V(0, HO[1]+.030, -.128); C.solid('headknot', ellipsoid(c, (.034, .028, .026)), k, (c-.06, c+.06), .007, 100, 'head', hard=False, key='headknot'+key)
    for s, l in ((1, long), (-1, long*.78)):
        n = 11; t = np.linspace(0, 1, n); m = np.stack([s*(.012+.060*t+.010*np.sin(t*6)), c[1]-.01-l*t, c[2]-.022-.050*np.sin(np.minimum(t*2.6, 1.57))-.012*np.sin(t*8+s)], 1); g = s*(.35+1.1*t); R = np.stack([np.cos(g), .1*s+0*t, np.sin(g)], 1)*.028*(1+.45*t[:, None]); v = np.concatenate([m-R, m+R]); q = np.arange(n-1); T = np.concatenate([np.stack([q, q+1, q+n+1], 1), np.stack([q, q+n+1, q+n], 1)]); nn = np.tile(np.stack([np.sin(g), 0*t+.1, -np.cos(g)], 1), (2, 1)); nn /= length(nn)[:, None]; T = orient(v, T, nn); v = np.concatenate([v+nn*.0025, v-nn*.0025]); T = np.concatenate([T, T[:, ::-1]+2*n]); C.put('ribbon', v, T, np.concatenate([nn, -nn]), k, headward)
def knees(C, k, g=(.022, .036), key=''): plate(C, 'knee', k, J['shinL']+V(0, .005, .07), (.052, .072, .05), g, tris=200, key=key, w=lambda p: row(len(p), dict(shinL=.55, legL=.45)))
def shins(C, k, g=(.022, .032), key=''): plate(C, 'shin', k, (J['shinL']+J['footL'])/2+V(0, .02, .055), (.045, .115, .05), g, tris=180, key=key, w='shinL')
def forearms(C, k, g=(.014, .026), long=.60, tris=260, key='', name='bracer', to=.03): d = unit(WR-EL); L = np.linalg.norm(WR-EL); c = (EL+WR)/2; shell(C, name, lambda p: np.maximum(np.maximum((p-WR)@d+to, -(p-WR)@d-L*long), .25-p[..., 0]), k, (c-.17, c+.17), g, tris, weights_for, .006, .004, f'{name}{long}{to}{key}', FORM, mirror=True)
def wraps(C, k, turns=7, key=''):
    """Strips wound round the forearm."""
    d = unit(WR-EL); L = np.linalg.norm(WR-EL); c = (EL+WR)/2; groove = lambda p: .0022*np.sin(((p-WR)@d)*2*np.pi/(L*.72)*turns+1.4*np.arctan2(p[..., 2]-WR[2], p[..., 0]-WR[0])); shell(C, 'wrap', lambda p: np.maximum(np.maximum((p-WR)@d+.004, -(p-WR)@d-L*.72), .25-p[..., 0]), k, (c-.17, c+.17), (.0015, .0075), 420, weights_for, .0055, .002, f'wrap{turns}{key}', lambda p: FORM(p)-groove(p), mirror=True, hard=False)
def sash(C, k, ends=.34, y=1.02, tall=.045, side=1, key=''):
    """A broad cloth belt with a knot at the hip and two loose ends."""
    f = lambda p: np.maximum(np.abs(FORM(p)-.026-.0035*np.sin(p[..., 1]*230+4*np.sin(p[..., 0]*14)))-.006, np.maximum(np.abs(p[..., 1]-y-.05*p[..., 2])-tall, ax(p)-.24)); C.solid('sash', f, k, ((-.25, y-.08, -.20), (.25, y+.08, .20)), .0075, 620, weights_for, hard=False, key=f'sash{y}{tall}'); c = V(side*.105, y-.005, .135); C.solid('knot', ellipsoid(c, (.034, .030, .024)), k, (c-.06, c+.06), .007, 90, 'hips', hard=False, key=f'knot{side}{y}')
    for i, (dx, l) in enumerate(((.0, ends), (.040, ends*.78))): n = 9; t = np.linspace(0, 1, n); m = np.stack([side*(.102+dx+.05*t+.012*np.sin(t*7+i)), y-.02-l*t, .148-.035*t+.014*np.sin(t*6+i*2)], 1); R = unit(V(1, 0, .35*side))*.030*(1+.25*t[:, None]); v = np.concatenate([m-R, m+R]); q = np.arange(n-1); T = np.concatenate([np.stack([q, q+1, q+n+1], 1), np.stack([q, q+n+1, q+n], 1)]); nn = np.tile(unit(V(-.35*side, .1, 1)), (2*n, 1)); C.put('ends', v, orient(v, T, nn), nn, k, skirt_for(1.02, .60, .8))
def cape_w(p): y = p[:, 1]; s = step_(p[:, 0], -.12, .12); a = step_(ax(p), .16, .36)*step_(-y, -1.55, -1.30)*.62; W = weights_for(np.stack([p[:, 0]*.35, np.clip(y, 1.18, 1.60), p[:, 2]*.6], 1))*(1-a)[:, None]; W[:, B['armL']] += a*s; W[:, B['armR']] += a*(1-s); return W
def cape(C, k, hem=.86, wide=1., tris=1900, key='', open_=.03, neck=1.55):
    """Hangs from the shoulders over both arms, open in front."""
    f = lambda p: smin(tube_y(p, [(1.60, .10, .10, -.01), (1.545, .165, .130, -.01), (1.50, .245, .150, -.01), (1.40, .33*wide, .185, -.005), (1.10, .43*wide, .235, 0), (.70, .50*wide, .275, 0)]), FORM(p)-.030, .02); keep = lambda p: np.maximum(np.maximum(hem-p[..., 1], p[..., 1]-neck-.3*np.maximum(-p[..., 2], 0)), np.where(p[..., 2] > 0, open_+.10*np.maximum(1.45-p[..., 1], 0)-ax(p), -1.)); C.cloth('cape', f, k, ((-.60, hem-.05, -.36), (.60, 1.64, .34)), keep, h=.015, tris=tris, under=[FORM, *C.layers], hold=lambda v: step_(v[:, 1], 1.46, 1.52)*.9, room=lambda v: np.full(len(v), 1.03), gap=.012, steps=80, seed=17, hemmed=.010, w=cape_w, key=f'{hem}{wide}{open_}{neck}{len(C.layers)}{key}')
def apron(C, k, low=.62, tris=700, key=''):
    f = lambda p: np.minimum(soft(p, .03)-.034, np.maximum(tube_y(p, [(1.10, .165, .130, 0), (.95, .200, .155, 0), (low, .235, .180, .01)]), p[..., 1]-1.05)); keep = lambda p: np.maximum(np.maximum(low-p[..., 1], p[..., 1]-1.40), np.maximum(ax(p)-np.interp(p[..., 1], [.6, 1.05, 1.2, 1.40], [.17, .165, .13, .10]), .03-p[..., 2])); C.cloth('apron', f, k, ((-.22, low-.04, -.02), (.22, 1.45, .32)), keep, tris=tris, under=[FORM, *C.layers], hold=lambda v: np.maximum(step_(v[:, 1], 1.34, 1.39), np.exp(-((v[:, 1]-1.03)/.03)**2)*.8), gap=.010, steps=80, seed=19, hemmed=.010, w=skirt_for(1.0, .62, .7), key=f'{low}{len(C.layers)}{key}')
def strap(C, k, a=1, width=.040, on=('jacket', 'coat', 'cape')):
    """From one shoulder across to the other hip and round the back."""
    t = np.linspace(0, 2*np.pi, 49); C.line(on, np.stack([a*.155*np.cos(t), 1.285+.235*np.cos(t), .19*np.sin(t)], 1), width, k, .003, .030, name='strap', high=.004)
def pouches(C, k, at, on=('belt', 'jacket', 'trousers'), size=(.030, .038, .018)):
    for q in at: a = np.radians(q); box_at(C, 'pouch', k, (np.sin(a)*.21, .985, np.cos(a)*.16), (np.sin(a), 0, np.cos(a)), size, on, w='hips')
def ears(C, k, light=None, key=''):
    """Headphones: two cups and a band over the crown."""
    c = HO+V(.092, -.006, -.012); C.solid('cup', cone(c-V(.014, 0, 0), c+V(.020, 0, 0), .036, .033), k, (c-.06, c+.06), .005, 150, 'head', True, key='cup'+key); a = np.linspace(-1.45, 1.45, 15); r = .024
    p = np.stack([np.sin(a)*.112, HO[1]+.012+np.cos(a)*.136, np.full(15, -.016)], 1); m = unit(np.stack([np.sin(a), np.cos(a), np.zeros(15)], 1)); z = np.tile(V(0, 0, 1.), (15, 1))*.012; v = np.concatenate([p-z, p-z+m*.005, p+z+m*.005, p+z]); i = np.arange(14); T = np.concatenate([np.concatenate([np.stack([i+a_*15, i+1+a_*15, i+16+a_*15], 1), np.stack([i+a_*15, i+16+a_*15, i+15+a_*15], 1)]) for a_ in range(3)]); n = np.concatenate([unit(m-z*40), unit(m*2-z*40), unit(m*2+z*40), unit(m+z*40)]); C.put('band', v, orient(v, T, n), n, k, 'head')
    if light: C.solid('ring', ellipsoid(c+V(.021, 0, 0), (.004, .018, .018)), light, (c-.05, c+.06), .004, 60, 'head', True, hard=False, key='ring'+key)
def bag(C, k, side=1, size=(.105, .080, .045), y=.99, key=''):
    """A satchel at the hip."""
    c = V(side*.225, y-.06, -.02); C.solid('bag', lambda p: rbox(c, (size[2], size[1], size[0]), .024)(p)-.004*np.sin(p[..., 1]*60)*np.sin(p[..., 2]*30), k, (c-.15, c+.15), .009, 260, 'hips', hard=False, key=f'bag{side}{size}{y}{key}')
def roll(C, k, key=''):
    """A coil of cable over one shoulder."""
    t = np.linspace(0, 2*np.pi, 37)[:-1]; c = np.stack([.05+.175*np.cos(t), 1.30+.265*np.sin(t), -.012+.0*t+.150*np.cos(t*1.+2.2)*np.abs(np.sin(t))*.6], 1); d = lambda p: np.min(length(p[:, None]-c[None]), 1); C.solid('coil', lambda p: d(p.reshape(-1, 3)).reshape(p.shape[:-1])-.026-.004*np.sin(p[..., 0]*220+p[..., 1]*160), k, ((-.20, .98, -.26), (.30, 1.62, .26)), .010, 420, weights_for, hard=False, key='roll'+key)
def collar(C, k, tall=.075, key=''):
    """Stands up round the neck, open in front."""
    f = lambda p: np.maximum(np.abs(tube_y(p, [(1.56, .092, .098, -.016), (1.70, .098, .112, -.020)]))-.0045, np.maximum(np.abs(p[..., 1]-1.590-.25*np.maximum(-p[..., 2], 0))-tall*.6, np.where(p[..., 2] > .02, .034-ax(p), -1.))); C.solid('collar', f, k, ((-.13, 1.50, -.17), (.13, 1.74, .13)), .006, 300, lambda p: row(len(p), dict(chest=.6, neck=.4)), hard=False, key=f'collar{tall}{key}')
def full_mask(C, k, slots=0, key=''):
    """A blank face, smooth as a bowl. slots: 1 a narrow line across the eyes, 2 one line from brow to chin."""
    b = lambda p: smin(EXACT(p), ellipsoid(HO+V(0, -.028, .016), (.074, .112, .088))(p), .035); hole = {0: lambda q: np.full(q.shape[:-1], 9.), 1: lambda q: np.maximum(np.abs(q[..., 1]-.004)-.0055, ax(q)-.062), 2: lambda q: np.maximum(np.abs(q[..., 0])-.0045, np.abs(q[..., 1]+.030)-.075)}[slots]; f = lambda p: np.maximum(np.maximum(np.maximum(-.138-hx(p)[..., 1], hx(p)[..., 1]-.092), -.004-hx(p)[..., 2]), -hole(hx(p))); shell(C, 'mask', f, k, FACE, (.004, .012), 620, key=f'full{slots}{key}', base=b)
    if slots: C.solid('dark', lambda p: np.maximum(np.maximum(b(p)-.004, .0015-b(p)), np.maximum(ax(p)-.066, .02-hx(p)[..., 2])), 0 if 'inside' not in C.names else 'inside', FACE, .005, 150, 'head', hard=False, key=f'dark{slots}')
def gauntlet(C, k, key=''):
    """Far too big for the arm inside it: coils and a square cuff."""
    forearms(C, k, (.016, .046), .78, 420, 'big'+key, 'gauntlet', .0)
def patchwork(C, k, n=16, seed=4, on=('coat',)):
    """Paper strips pinned to a coat."""
    r = np.random.default_rng(seed)
    for i in range(n): a = r.uniform(-2.9, 2.9); y = r.uniform(.70, 1.42); s = r.uniform(-.25, .25); t = np.linspace(-.032, .032, 4); C.line(on, np.stack([np.sin(a)*.26+t*np.cos(a)*np.cos(s), y+t*np.sin(s)*1.0+t*.3, np.cos(a)*.24-t*np.sin(a)*np.cos(s)], 1), r.uniform(.020, .030), k[i%len(k)], .0022, .02, name='strips')
