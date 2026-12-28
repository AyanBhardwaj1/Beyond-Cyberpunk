"""The things people of the ward hold, push and sit on: python folk_build.py [thing ...] -> assets/folk/things.bin, things.json
Bodies and clothes are the character artist's (tools/kit.py). Same 28-byte vertices as assets/cast; three levels of detail each (two for small things).
   RAYS=12 is quick shading. Uses the character artist's sculpting tools, changes none of them."""
import os, sys, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *
from figure import occlusion, write_bin, tube, orient
OUT_ = os.environ.get('FOLK_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'folk'); RAYS = int(os.environ.get('RAYS', 40))
# colours that belong to the person carrying it (slots of the crowd kit), then fixed ones, the same list as THINGS in src/folk/draw.js
TOP, ACCENT, CANOPY, HAT, GEAR = 2, 6, 11, 14, 15; DARK, WOOD, STEEL, PAPER, BRASS, RUBBER, SCREEN, EMBER, GREEN, CLAY = range(16, 26)
PROPL, PROPR, MID, WHEEL = 20, 21, 22, 23       # bones of things: in the left palm, in the right, between both, and a pair of wheels
class Bag:         # collects the pieces of one thing
    def __init__(s): s.buf = []
    def put(s, v, t, n, m, w, ao=True, name=''): s.buf.append((np.asarray(v, float), np.asarray(t), np.asarray(n, float), m, w(v), ao, name))
class Ones:       # weights entirely on one bone, given by number
    def __init__(s, b): s.b = b
    def __call__(s, v): w = np.zeros((len(v), 24)); w[:, s.b] = 1; return w

# ---------------------------------------------------------------- things. Drawn in the frame of their bone: origin in the palm (or on the ground for bone 0), y along the thing, z away from its owner
def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rod(F, a, b, r, m, bone, seg=5, r1=None): v, t, n = tube([a, tuple((np.array(a)+np.array(b))/2), b], [r, (r+(r1 or r))/2, r1 or r], seg); F.put(v, orient(v, t, n), n, m, Ones(bone), name='rod')
def block(F, o, h, m, bone, b=0, R=np.eye(3), ao=True): F.put(*(bevel_box(o, h, b, R) if b else box_mesh(V(*o), V(*h), R)), m, Ones(bone), ao=ao, name='block')
def turn(F, pts, m, bone, seg=10, at=(0, 0, 0), ao=True, R=np.eye(3), flip=None):
    """A turned shape: pts = (radius, height) from bottom to top, spun around y, then rotated by R and moved to `at`."""
    a = np.arange(seg)*2*np.pi/seg; P = np.array([[(np.sin(q)*r, y, np.cos(q)*r) for q in a] for r, y in pts]); v, t, n = grid(P, closed=True, edges=(0, 0, 0, 0), flip=flip); F.put(v@R.T+V(*at), t, n@R.T, m, Ones(bone), ao=ao, name='turned')
def umbrella(F, q):
    n = (16, 8, 6)[q]; a = np.arange(n)*2*np.pi/n; rows = [(.012, 1.045, 0), (.24, 1.010, .0), (.46, .900, .02), (.60, .770, .075)] if q < 2 else [(.012, 1.045, 0), (.60, .775, 0)]
    P = np.array([[(np.sin(b)*r*(1-k*(i % 2)), y+k*(i % 2)*.42, np.cos(b)*r*(1-k*(i % 2))) for i, b in enumerate(a)] for r, y, k in rows]); F.put(*grid(P, closed=True, edges=(0, 0, 0, 0), flip=V(0, 0, 0)), CANOPY, Ones(PROPR), ao=False, name='canopy')
    if q < 2: rod(F, (0, -.10, 0), (0, 1.09, 0), .0085, DARK, PROPR, 4); rod(F, (0, -.13, 0), (0, -.02, 0), .015, WOOD, PROPR, 5)
def phone(F, q): block(F, (0, .03, .0), (.036, .076, .0045), DARK, PROPR); block(F, (0, .03, -.0052), (.032, .070, .0006), SCREEN, PROPR, ao=False)
def cup(F, q): turn(F, [(.004, -.045), (.028, -.045), (.036, .050), (.032, .050), (.026, -.020)], CLAY, PROPR, 8)
def bowl(F, q): turn(F, [(.004, -.010), (.030, -.012), (.066, .040), (.070, .052), (.062, .046), (.0, .034)], CLAY, PROPL, 10); turn(F, [(.0, .046), (.060, .041)], PAPER, PROPL, 8)
def sticks(F, q): [rod(F, (x, -.02, .0), (x*.4, .19, .02), .0032, WOOD, PROPR, 3) for x in (.006, -.006)]
def parcel(F, q): block(F, (0, .06, .02), (.19, .125, .14), PAPER, MID, 0 if q else .008); block(F, (0, .06, .02), (.192, .014, .142), GEAR, MID); block(F, (.05, .06, .02), (.014, .127, .142), GEAR, MID)
def tray(F, q):
    block(F, (0, .012, .02), (.23, .010, .15), WOOD, MID)
    if not q: [turn(F, [(.022, .022), (.034, .095), (.028, .095), (.0, .080)], CLAY, MID, 7, (x, 0, z)) for x, z in ((-.13, .06), (-.02, -.02), (.11, .05), (.13, -.06))]
def sack(F, q): turn(F, [(.0, -.40), (.085, -.395), (.105, -.30), (.090, -.16), (.050, -.12)], GEAR, PROPL, 8); [rod(F, (x, -.13, 0), (x*.3, .0, 0), .005, GEAR, PROPL, 3) for x in (.055, -.055)]
def broom(F, q): rod(F, (0, -.93, 0), (0, .50, 0), .012, WOOD, PROPR, 5); block(F, (0, -.98, 0), (.150, .028, .024), WOOD, PROPR); block(F, (0, -1.06, 0), (.165, .055, .020), CLAY, PROPR)
def ladle(F, q): rod(F, (0, -.10, 0), (0, .30, 0), .007, WOOD, PROPR, 4); turn(F, [(.0, -.03), (.035, -.02), (.048, .012), (.040, .010), (.0, -.015)], STEEL, PROPR, 8, (0, .31, .02))
def cards(F, q): [block(F, (np.sin(a)*.055, np.cos(a)*.055+.02, i*.0012), (.026, .040, .0004), PAPER, PROPL, 0, rz(-a)) for i, a in enumerate((-.5, -.17, .17, .5))]
def news(F, q): [block(F, (s*.150, .115, .030), (.148, .195, .0012), PAPER, MID, 0, ry(s*.22)) for s in (1, -1)]
def torch(F, q): rod(F, (0, -.06, 0), (0, .11, 0), .0145, DARK, PROPL, 6, .021); turn(F, [(.0, .112), (.021, .112)], SCREEN, PROPL, 7, ao=False, flip=V(0, 0, 0))
def cane(F, q): rod(F, (0, -.80, 0), (0, .0, 0), .0105, WOOD, PROPR, 5); rod(F, (0, .005, -.05), (0, .005, .06), .0135, WOOD, PROPR, 5)
def squeezebox(F, q):
    for s in (1, -1): turn(F, [(.0, 0), (.088, 0), (.092, .012), (.092, .040), (.088, .046), (.0, .046)], WOOD, MID, 6, (s*.155, 0, 0), R=rz(-s*np.pi/2))
    k = 9; a = np.arange(6)*2*np.pi/6; P = np.array([[(-.155+.31*i/(k-1), np.cos(b)*(.078 if i % 2 else .058), np.sin(b)*(.078 if i % 2 else .058)) for b in a] for i in range(k)]); F.put(*grid(P, closed=True, edges=(0, 0, 0, 0), flip=V(0, 0, 0)), ACCENT, Ones(MID), name='bellows')
def ring_(F, m, bone, prof, n, s, at=(0, 0, 0)):      # a wheel standing in the y-z plane: prof = (radius, sideways)
    a = np.arange(n)*2*np.pi/n; P = np.array([[(at[0]+s*x, at[1]+np.cos(b)*r, at[2]+np.sin(b)*r) for b in a] for r, x in prof]); F.put(*grid(P, closed=True, edges=(0, 0, 0, 0), flip=V(at[0], at[1], at[2])), m, Ones(bone), name='wheel')
def wheelchair(F, q):
    block(F, (0, .475, -.02), (.215, .022, .210), GEAR, 0, .010); block(F, (0, .72, -.250), (.205, .200, .016), GEAR, 0, .010, rx(-.10)); n = 10 if q else 20
    for s in (1, -1):
        rod(F, (s*.225, .46, -.24), (s*.225, 1.0, -.31), .012, STEEL, 0, 4); rod(F, (s*.225, 1.0, -.31), (s*.225, 1.0, -.42), .015, RUBBER, 0, 5); rod(F, (s*.235, .68, -.24), (s*.235, .68, .14), .016, DARK, 0, 4); rod(F, (s*.225, .47, .20), (s*.165, .12, .44), .011, STEEL, 0, 4); block(F, (s*.105, .105, .46), (.075, .008, .080), STEEL, 0, 0, rx(.12)); ring_(F, RUBBER, 0, [(.040, -.012), (.064, -.010), (.064, .010), (.040, .012)], 8, s, (s*.20, .064, .27))
        ring_(F, RUBBER, WHEEL, [(.284, -.014), (.306, -.008), (.306, .008), (.284, .014)], n, s, (s*.262, 0, 0)); ring_(F, STEEL, WHEEL, [(.250, .024), (.260, .034), (.250, .044)], n, s, (s*.262, 0, 0))
        if not q: [rod(F, (s*.262, 0, 0), (s*.262, np.cos(b)*.290, np.sin(b)*.290), .0035, STEEL, WHEEL, 3) for b in np.arange(8)*np.pi/4]
def cart(F, q):
    block(F, (0, .40, .78), (.30, .018, .46), WOOD, 0); block(F, (0, .60, 1.20), (.30, .18, .014), WOOD, 0); [block(F, (s*.30, .47, .78), (.012, .06, .46), WOOD, 0) for s in (1, -1)]; [rod(F, (s*.27, .42, .36), (s*.24, .98, .27), .013, STEEL, 0, 4) for s in (1, -1)]; rod(F, (-.26, .98, .27), (.26, .98, .27), .016, RUBBER, 0, 5)
    block(F, (-.10, .56, .92), (.17, .14, .20), PAPER, 0, .008); block(F, (.14, .52, .62), (.12, .10, .14), CLAY, 0, .008); block(F, (-.08, .80, .95), (.13, .095, .14), GEAR, 0, .008); block(F, (.16, .50, 1.02), (.10, .08, .10), PAPER, 0)
    for s in (1, -1): ring_(F, RUBBER, WHEEL, [(.0, -.012), (.17, -.012), (.205, -.02), (.205, .02), (.17, .012), (.0, .012)], 12, s, (s*.335, 0, 0))
def ladder(F, q):
    for s in (1, -1): rod(F, (s*.27, 0, .10), (s*.19, 2.30, -.42), .022, WOOD, 0, 4); rod(F, (s*.24, 0, -1.02), (s*.17, 2.30, -.48), .017, WOOD, 0, 4)
    for i in range(1, 8): t = i/7.7; block(F, (0, 2.30*t, .10-.52*t), (.265-.075*t, .013, .042), WOOD, 0)
def stool(F, q): turn(F, [(.0, .405), (.160, .405), (.170, .425), (.165, .440), (.0, .440)], WOOD, 0, 9); [rod(F, (np.sin(a)*.17, 0, np.cos(a)*.17), (np.sin(a)*.11, .41, np.cos(a)*.11), .013, WOOD, 0, 4) for a in (.8, 2.37, 3.94, 5.51)]
def table(F, q):
    turn(F, [(.0, .625), (.40, .625), (.41, .645), (.40, .660), (.0, .660)], WOOD, 0, 14); turn(F, [(.22, .0), (.20, .03), (.045, .06), (.045, .63)], DARK, 0, 8)
    for x, z, a in ((.02, .03, .3), (-.06, -.05, 1.1), (.10, -.06, 2.0), (-.02, .10, .8), (.20, .12, .1)): block(F, (x, .663+abs(a)*.0008, z), (.026, .0008, .040), PAPER, 0, 0, ry(a))
    for x, z in ((.29, .05), (-.27, .12), (-.05, -.30)): turn(F, [(.022, .662), (.034, .730), (.028, .730), (.0, .715)], CLAY, 0, 7, (x, 0, z))
def steamer(F, q):       # on a counter, y = 0 is the counter
    turn(F, [(.20, 0), (.20, .10), (.23, .10), (.23, .13)], STEEL, 0, 12)
    for i in range(3): turn(F, [(.205, .13+i*.105), (.212, .14+i*.105), (.212, .222+i*.105), (.200, .232+i*.105)], WOOD, 0, 12)
    turn(F, [(.205, .445), (.19, .475), (.0, .50)], CLAY, 0, 12)
def wok(F, q): turn(F, [(.17, 0), (.15, .02), (.15, .15), (.19, .16)], DARK, 0, 9); turn(F, [(.0, .10), (.13, .13), (.23, .215), (.225, .218), (.12, .145), (.0, .118)], STEEL, 0, 14); rod(F, (.0, .20, -.21), (.0, .26, -.42), .013, WOOD, 0, 5); turn(F, [(.125, .150), (.10, .160), (.0, .164)], GREEN, 0, 9); turn(F, [(.151, .05), (.152, .10)], EMBER, 0, 9, ao=False)
def bowls(F, q):
    for x, z, n in ((0, 0, 4), (.17, .02, 3), (.08, .16, 2)): [turn(F, [(.030, i*.022), (.066, .048+i*.022), (.070, .058+i*.022), (.0, .040+i*.022)], CLAY if x else PAPER, 0, 9, (x, 0, z)) for i in range(n)]
def goods(F, q):         # heaps in shallow boxes: roots, fruit, something green
    r = np.random.default_rng(5)
    for x, m in ((-.36, GREEN), (0., CLAY), (.36, BRASS)): block(F, (x, .045, 0), (.165, .045, .21), WOOD, 0); [turn(F, [(.0, -.035), (.036, -.010), (.034, .018), (.0, .036)], m, 0, 6, (x+(r.random()-.5)*.24, .105+r.random()*.03, (r.random()-.5)*.32)) for _ in range(9)]
def cloths(F, q):
    for i, (x, m) in enumerate(((-.34, ACCENT), (-.12, GEAR), (.11, HAT), (.34, TOP))): [block(F, (x, .03+k*.052, (k % 2)*.012), (.095, .024, .17), [m, PAPER, GEAR, ACCENT][k % 4] if k else m, 0, .010) for k in range(2+i % 3)]
def lamps_(F, q):
    for i, (x, z) in enumerate(((-.36, .02), (-.18, -.08), (.0, .05), (.19, -.05), (.37, .06))): turn(F, [(.055, 0), (.055, .02), (.03, .02)], BRASS, 0, 8, (x, 0, z)); turn(F, [(.032, .02), (.062, .09), (.060, .15), (.034, .19)], EMBER if i % 2 else SCREEN, 0, 8, (x, 0, z), False); turn(F, [(.040, .19), (.036, .215), (.0, .225)], BRASS, 0, 8, (x, 0, z))
def fish(F, q):
    block(F, (0, .035, 0), (.52, .035, .24), PAPER, 0); r = np.random.default_rng(3); flat = rx(np.pi/2)@np.diag([.55, 1, 1.])
    for i in range(9): turn(F, [(.0, -.17), (.030, -.09), (.034, .0), (.012, .11), (.030, .15)], STEEL, 0, 6, (-.42+i*.105, .088, (r.random()-.5)*.10), R=flat)
def brazier(F, q): turn(F, [(.23, .0), (.25, .02), (.25, .56), (.27, .60), (.24, .60), (.23, .50)], DARK, 0, 12); turn(F, [(.225, .505), (.0, .515)], EMBER, 0, 9, ao=False); [block(F, (np.sin(a)*.1, .55, np.cos(a)*.1), (.025, .11, .025), WOOD, 0, 0, rz(a*.3)@rx(.5*np.cos(a))) for a in (0, 2.1, 4.2)]
def coins(F, q): turn(F, [(.165, .040), (.165, .046), (.095, .055), (.090, .062), (.070, .016), (.0, .018)], HAT, 0, 12); [turn(F, [(.011, .020+i*.004), (.011, .024+i*.004), (.0, .025+i*.004)], BRASS, 0, 6, (x, 0, z)) for i, (x, z) in enumerate(((.02, .01), (-.03, .02), (.0, -.03), (.035, -.025)))]
def kiteling(F, q): block(F, (0, 0, 0), (.001, .16, .16), ACCENT, PROPR, 0, rx(np.pi/4)); rod(F, (0, -.55, 0), (0, .16, 0), .005, WOOD, PROPR, 3)

THINGS = dict(umbrella=umbrella, phone=phone, cup=cup, bowl=bowl, sticks=sticks, parcel=parcel, tray=tray, sack=sack, broom=broom, ladle=ladle, cards=cards, news=news, torch=torch, cane=cane, squeezebox=squeezebox, wheelchair=wheelchair, cart=cart, ladder=ladder, stool=stool, table=table, steamer=steamer, wok=wok, bowls=bowls, goods=goods, cloths=cloths, lamps=lamps_, fish=fish, brazier=brazier, coins=coins, kiteling=kiteling)
SMALL = {'phone', 'cup', 'bowl', 'sticks', 'cards', 'coins', 'torch', 'ladle'}      # not worth a triangle from far away
STANDS = {'wheelchair', 'cart', 'ladder', 'stool', 'table', 'brazier', 'steamer', 'wok', 'goods', 'cloths', 'lamps', 'fish', 'bowls', 'coins'}

def main(only):
    os.makedirs(OUT_, exist_ok=True); t0 = time.time(); Vs, meta, nv, ni = [[] for _ in range(6)], {}, 0, 0
    for name in THINGS:
        if only and name not in only: continue
        meta[name] = []
        for q in range(2 if name in SMALL else 3):
            F = Bag(); THINGS[name](F, q); P, N, M, W, T, A, b = [], [], [], [], [], [], 0
            for v, t, n, m, w, ao, _ in F.buf: P.append(v); N.append(n); M.append(np.full(len(v), m)); W.append(w); T.append(t+b); A.append(np.full(len(v), ao)); b += len(v)
            P, N, M, W, T, A = map(np.concatenate, (P, N, M, W, T, A)); g = np.array([[-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2]], float); g[:, 1] -= 0 if name in STANDS else 9; O = np.ones(len(P))
            if A.any(): O[A] = occlusion(P[A]+N[A]*.0015, N[A], np.concatenate([P, g]), np.concatenate([T, np.array([[0, 2, 1], [0, 3, 2]])+len(P)]), RAYS, .22)
            for L, x in zip(Vs, (P, N, O, M, W, T)): L.append(x)
            meta[name].append([nv, len(P), ni, len(T)*3]); nv += len(P); ni += len(T)*3
        print(f'{name:12s}', ' '.join(str(l[3]//3) for l in meta[name]), f'{time.time()-t0:.0f}s', flush=True)
    f = f'{OUT_}/things.bin'; write_bin(f+'.tmp', *map(np.concatenate, Vs)); os.replace(f+'.tmp', f)
    with open(f'{OUT_}/things.json.tmp', 'w') as h: json.dump(dict(about='things: [first vertex, vertices, first index, indices] for each level of detail; indices count from the first vertex of their own piece. See tools/folk_build.py', file='things.bin', bytes=os.path.getsize(f), stride=28, things=meta), h, separators=(',', ':'))
    os.replace(f'{OUT_}/things.json.tmp', f'{OUT_}/things.json'); print('vertices', nv, 'triangles', ni//3, 'bytes', os.path.getsize(f), f'{time.time()-t0:.0f}s')
if __name__ == '__main__': main(sys.argv[1:])
