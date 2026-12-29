s=open('soot.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]); s=s.replace(a,b)
i=s.index("    LR, LY = .150, 1.922"); j=s.index("    # the stove window")
s=s[:i]+'''    LR, LY = .150, 1.918
    turned(F, HC, [(0, 0, LY), (.074, .074, LY), (.078, .078, LY-.007), (.092, .092, LY-.007), (.096, .096, LY), (LR-.010, LR-.010, LY), (LR-.007, LR-.007, LY-.009), (LR-.001, LR-.001, LY-.009), (LR, LR, LY-.005), (LR, LR, LY+.012), (LR-.005, LR-.005, LY+.017), (.030, .030, LY+.031), (.026, .026, LY+.037), (0, 0, LY+.038)] if fine else [(0, 0, LY), (LR, LR, LY-.007), (LR, LR, LY+.014), (0, 0, LY+.034)], 32 if fine else 14, [m.UNDER, m.UNDER, m.UNDER, m.UNDER, m.UNDER, m.UNDER, m.UNDER, m.EDGE, m.PLATE, m.EDGE, m.PLATE, m.EDGE, m.PLATE] if fine else [m.UNDER, m.PLATE, m.PLATE], 'head', 'cap')
    for q in np.radians((45, 135, 225, 315)):                    # four brackets: foot on the shoulder of the pipe, post, and a brace out to the plate
        d = V(np.sin(q), 0, np.cos(q)); t = np.cross(Y_, d); box(F, HC+d*.0835+Y_*((1.846+LY)/2), (t, Y_, d), (.0095, (LY-1.846)/2, .0048), m.PLATE, 'head', 'leg')
        if fine: p0, p1 = HC+d*.086+Y_*1.872, HC+d*.124+Y_*LY; e = unit(p1-p0); box(F, (p0+p1)/2, (t, e, np.cross(t, e)), (.0060, length(p1-p0)/2, .0038), m.UNDER, 'head', 'brace'); box(F, HC+d*.0905+Y_*1.850, (t, Y_, d), (.0150, .0040, .0100), m.EDGE, 'head', 'foot')
'''+s[j:]
r("def frame(P, out):",'''def slate(F, P, U, N, wide, w, name='slate', fine=True):          # a stiff plate of roof slate: P its upper and lower end; flat, with a broken edge, and it does not bend: one weight for all of it
    T = unit(P[1]-P[0]); U = unit(U-T*(U@T)); c = np.cross(U, T); N = unit(c)*np.sign(c@N); h, b = .0085, .0035; q = lambda o, i: np.array([P[0]-U*(wide/2-i)+T*i, P[0]+U*(wide/2-i)+T*i, P[1]+U*(wide/2-i)-T*i, P[1]-U*(wide/2-i)-T*i])+N*o; W = w(P[:1]*.7+P[1:]*.3)
    def quad(a, n, m): F.put(a, orient(a, np.array([(0, 1, 2), (0, 2, 3)]), np.repeat(n[None], 4, 0)), np.repeat(n[None], 4, 0), m, lambda x: np.repeat(W, len(x), 0), False, False, name)
    top, mid, low = q(h, b if fine else 0), q(h-b, 0), q(0, 0); quad(top, N, kit.PLATE); D_ = (-T, U, T, -U)
    for i in range(4):
        k = (i+1) % 4
        if fine and i: quad(np.array([top[i], top[k], mid[k], mid[i]]), unit(D_[i]+N), kit.EDGE if i == 2 else kit.PLATE)
        if i: quad(np.array([mid[i], mid[k], low[k], low[i]]), D_[i], kit.UNDER)
    if fine: quad(low, -N, kit.UNDER)
def brush(F, g, p, d, u, n, long, w, count=9):                   # a bundle of bristles out of a flat ferrule at p, along d, spread along u
    box(F, p-d*.010, (u, d, n), (.021, .012, .0045), kit.UNDER, w, 'brush')
    for i in range(count):
        x = (i-(count-1)/2)/(count-1)*2; a = p+u*x*.018+n*g.uniform(-.003, .003); e = unit(d+u*x*.16+u*g.uniform(-.05, .05)+n*g.uniform(-.07, .07)); l = long*g.uniform(.72, 1.05); h = .0021; v = np.array([a-u*h, a+u*h, a+e*l+u*h*.7, a+e*l-u*h*.7]); t = np.array([(0, 1, 2), (0, 2, 3)])
        for s_ in (1, -1): nn = np.repeat((n*s_)[None], 4, 0); F.put(v, orient(v, t, nn), nn, kit.ACCENT, w, False, False, 'brush')
def frame(P, out):''')
i=s.index("    # upper tier:"); j=s.index("    # lower tier\n")
s=s[:i]+'''    # upper tier: slates over shoulders, chest and back like a roof under its chimney; from under them long felt, all the way round, which falls over the upper ends of the lower tier
    def hem(P): Q = P.copy(); Q[:, 1] += .11*(1-step_(P[:, 1], .97, 1.07)); return body_(Q)      # the hem follows his waist, not his hips: it lifts when he bends
    for row, (y0, y1, lift, most) in enumerate(((1.290, .955, .010, 180), (1.360, 1.130, .019, 62))):
        full_ = most == 180; ring_ = np.linspace(14, 346, 25 if fine else 13) if full_ else np.concatenate([np.linspace(16, 60, 5 if fine else 2), np.linspace(120, 240, 10 if fine else 4), np.linspace(300, 344, 5 if fine else 2)])
        for deg in ring_:
            a = np.radians(deg+g.uniform(-2, 2)); d = V(np.sin(a), 0, np.cos(a)); at = lambda y, d=d, a=a: hang(a, y)+d*.016 if y < TOP else hit(V(0, y, -.030), d, .200); z0 = min(y0, 1.235) if 58 < deg < 122 or 238 < deg < 302 else y0
            s_ = np.linspace(z0, y1+g.uniform(-.030, .028)*(1 if full_ else 2), n_+(fine and full_)); u = (s_-z0)/(s_[-1]-z0); Q = np.array([at(x) for x in s_]); Q[1:-1] = (Q[:-2]+2*Q[1:-1]+Q[2:])/4; O = np.repeat(d[None], len(Q), 0); Q = Q+O*(lift+g.uniform(0, .005)+.022*u**1.6)[:, None]; U, N = frame(Q, O); strip(F, Q, U, N, (g.uniform(.036, .052) if fine else .090)*(1+.10*u), cloth(), hem, None, edge=fine)
    def tile(at, out, s0, s1, lift, wide): A, B_ = (at(x)+out(x)*q for x, q in ((s0, lift), (s1, lift+.013))); o = out((s0+s1)/2); U = np.cross(B_-A, o); a = g.uniform(-.05, .05); U = unit(U); T = unit(B_-A); L = length(B_-A); slate(F, np.array([A, A+(T*np.cos(a)+U*np.sin(a))*L]), U, o, wide, body_, fine=fine)
    for row, (y0, y1) in enumerate(((1.420, 1.300), (1.490, 1.375), (1.556, 1.448))):
        for deg in [*np.linspace(19+3*row, 58, 3 if fine else 2), *(np.linspace(118, 242, 9 if fine else 5)+(row % 2)*7-3), *-np.linspace(19+3*row, 58, 3 if fine else 2)]:
            a = np.radians(deg+g.uniform(-1.5, 1.5)); d = V(np.sin(a), 0, np.cos(a)); tile(lambda y, d=d: hit(V(0, y, -.030), d, .200), lambda y, d=d: unit(d+Y_*.35*step_(np.array(y), 1.42, 1.56)), y0, y1+g.uniform(-.016, .012), .012+.006*row, g.uniform(.056, .066) if fine else .092)
    for s in 'LR':
        o, e = AR[s]; L = length(e-o); ax = (e-o)/L; up = unit(np.cross(np.cross(ax, Y_), ax)); fw = np.cross(up, ax) if s == 'L' else np.cross(ax, up); fw = fw*np.sign(fw[2]); mid = lambda x, o=o, ax=ax, s=s: o+ax*x if x > 0 else o+V((x if s == 'L' else -x), .10*x, 0); aim = lambda x, d: d if x > 0 else unit(d*(1+x*5)+Y_*-x*5)
        for deg in np.linspace(-122, 122, 11 if fine else 5):    # felt down to the elbow
            a = np.radians(deg+g.uniform(-4, 4)); d = up*np.cos(a)+fw*np.sin(a); shingle(lambda x, d=d: hit(mid(x), d, .150), lambda x, d=d: d, .110, .300+g.uniform(-.050, .045), .007+g.uniform(0, .004), g.uniform(.034, .046) if fine else .080, None)
        for row, (s0, s1, most) in enumerate(((.085, .195, 104), (.005, .125, 92), (-.095, .035, 66))):
            for deg in np.linspace(-most, most, (6, 6, 5)[row] if fine else 3): a = np.radians(deg+g.uniform(-2, 2)); d = up*np.cos(a)+fw*np.sin(a); tile(lambda x, d=d: hit(mid(x), aim(x, d), .150), lambda x, d=d: aim(x, d), s0, s1+g.uniform(-.014, .014), .012+.004*row, g.uniform(.056, .066) if fine else .100)
    # the ember: one line between the two tiers, round his hips, under the hem; nobody sees it until the hem lifts
    q = np.radians(np.linspace(20, 340, 41 if fine else 15)); D_ = np.stack([np.sin(q), 0*q, np.cos(q)], 1); A, B_ = (np.array([hang(x, y) for x in q])+D_*.0255 for y in (1.012, 1.000)); k = np.arange(len(q)-1); z = len(q); v = np.concatenate([A, B_]); nn = np.concatenate([D_, D_]); t = np.concatenate([np.stack([k, k+1, k+z+1], 1), np.stack([k, k+z+1, k+z], 1)]); F.put(v, orient(v, t, nn), nn, kit.GLOW, 'hips', False, True, 'light')
'''+s[j:]
r("pick = lambda: mats[g.integers(4)]","pick = cloth = lambda: mats[g.integers(4)]"); assert s.count("pick(), chain_w(i), ash())")==1 and s.count("pick(), body_, ash())")==1; s=s.replace("pick(), chain_w(i), ash())","pick(), chain_w(i), None)").replace("pick(), body_, ash())","pick(), body_, None)")
r("(5 if fine else 2, .470, 0.), (5 if fine else 2, .690, .015)","(4 if fine else 2, .480, 0.), (4 if fine else 2, .700, .015)")
r("    for s in (1, -1):                                            # in front two","    for i, c in enumerate(CH):                                   # bristles hang out from under the felt\n        for q in ((-15, 13) if fine else ()): a = np.radians(c+q+g.uniform(-2, 2)); d = V(np.sin(a), 0, np.cos(a)); y = .560+g.uniform(-.04, .05); p, p1 = hang(a, y)-d*.006, hang(a, y-.1)-d*.006; e = unit(p1-p); u = unit(np.cross(e, d)); c_ = np.cross(u, e); brush(F, g, p, e, u, unit(c_)*np.sign(c_@d), .185, f'rag{i+1}B')\n    for s in (1, -1):                                            # in front two")
r("'eye light': np.array((.016, .017, .019)), 'amber seam': b_*.7+.01,","'eye light': np.array((.016, .017, .019)),")
i=s.index("    for i in range(3): h = (.095"); j=s.index("    for q in F.palette:",i); s=s[:i]+s[j:]
r("        if q['name'] == 'thruster light': q['color'] = [.40, .69, 1]; q['emit'] = [2.0, 3.9, 6.0]","        if q['name'] == 'amber seam': q['color'], q['emit'] = [1, .42, .10], [5., 1.7, .33]")
r("hood_flue=('head', hood, [], (1700, 300))","hood_flue=('head', hood, [], (2200, 300))")
r("sign_soot  the small burner under the pilot flame, which src/suits/soot.js draws at the throat","sign_soot  the small burner at the throat, gone out. His one light is the ember seam (`amber seam`) between the two tiers, seen when the hem lifts")
r("a flat rain cap clear above it on four legs\n","a thick flat rain cap clear above it on four brackets\n"); r("two tiers of felt strips like a sweep's brush: shoulders and upper arms, and from the belt to the knee; the lower ones","roof slates over shoulders, chest and back, felt strips below them in two tiers down to the knee, bristles at the hem; the lower strips")
open('soot.py','w').write(s)
