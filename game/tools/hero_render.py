"""Beauty shots of the hero: python hero_render.py out.png face|close|side|full|mask|back [WxH] [samples]"""
import warnings; warnings.filterwarnings('ignore')
import bpy, sys, os, numpy as np
from mathutils import Vector
import hero_form, hero_hair as hair
from hero_suit import *
from figure import tube, orient
out, shot = sys.argv[1:3]; W_, H_ = map(int, (sys.argv[3] if len(sys.argv) > 3 else '700x900').split('x')); SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 32
CACHE = os.environ.get('HERO_CACHE', '/tmp'); MASK = shot in ('mask', 'back'); CLOSE = shot in ('close', 'side'); FACE = shot == 'face' or CLOSE; YAW = {'face': -.42, 'close': -.40, 'side': -1.10, 'full': -.40, 'mask': .50, 'back': 2.55}[shot]; TURN = {'face': .30, 'close': .30, 'side': .10, 'full': .34, 'mask': -.30, 'back': -.62}[shot]; NOD = -.05
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rng = np.random.default_rng(4)
R = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
def place(v, n=None):                                          # turn the head on the neck, then the whole figure; engine axes to Blender axes
    k = np.clip((v[:, 1]-1.555)/.115, 0, 1); k = k*k*(3-2*k); a = TURN*k; c, s = np.cos(a), np.sin(a); z0 = -.022; rot = lambda q, o: np.stack([q[:, 0]*c+(q[:, 2]-o)*s, q[:, 1], -q[:, 0]*s+(q[:, 2]-o)*c+o], 1)
    v = rot(v, z0); v = v@R(YAW).T; b = lambda q: np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1); return b(v) if n is None else (b(v), b(rot(n, 0)@R(YAW).T))
# ---- materials
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; return m, t, next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
def pbr(name, col, rough, metal=0, coat=0, bump=None, spec=.5):
    m, t, b = nodes(name); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; b.inputs['Specular IOR Level'].default_value = spec
    if bump:
        co = t.nodes.new('ShaderNodeTexCoord'); vo = t.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = bump[0]; vo.inputs['Randomness'].default_value = bump[2]; r = t.nodes.new('ShaderNodeMapRange'); r.inputs[2].default_value = .14; bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump[1]; bu.inputs['Distance'].default_value = .0008
        t.links.new(co.outputs['Object'], vo.inputs['Vector']); t.links.new(vo.outputs['Distance'], r.inputs[0]); t.links.new(r.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
        no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 9; rr = t.nodes.new('ShaderNodeMapRange'); rr.inputs[3].default_value = rough-.09; rr.inputs[4].default_value = rough+.09; t.links.new(co.outputs['Object'], no.inputs['Vector']); t.links.new(no.outputs[0], rr.inputs[0]); t.links.new(rr.outputs[0], b.inputs['Roughness'])
    return m
def glow(name, col, e): m, t, b = nodes(name); b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = e; return m
AMBER = (1, .36, .055)
def skin():
    m, t, b = nodes('skin'); at = t.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'col'; co = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 55; n.inputs['Detail'].default_value = 6; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .22
    ra = t.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .35; ra.color_ramp.elements[0].color = (.62, .45, .40, 1); ra.color_ramp.elements[1].position = .62; t.links.new(co.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], ra.inputs[0]); t.links.new(at.outputs[0], mx.inputs[6]); t.links.new(ra.outputs[0], mx.inputs[7]); t.links.new(mx.outputs[2], b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value = .16; b.inputs['Subsurface Radius'].default_value = (1, .34, .18); b.inputs['Subsurface Scale'].default_value = .007; b.inputs['Roughness'].default_value = .46; b.inputs['Specular IOR Level'].default_value = .42; b.inputs['Coat Weight'].default_value = .06; b.inputs['Coat Roughness'].default_value = .35
    v = t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 900; n2 = t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 260; n2.inputs['Detail'].default_value = 5; n3 = t.nodes.new('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value = 34; n3.inputs['Detail'].default_value = 3; mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, .55, 2.2); t.links.new(co.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], n3.inputs['Vector']); bv = t.nodes.new('ShaderNodeBump'); bv.inputs['Strength'].default_value = .16; bv.inputs['Distance'].default_value = .004; t.links.new(n3.outputs[0], bv.inputs['Height']); ad = t.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .30; bu.inputs['Distance'].default_value = .0006
    for q in (v, n2): t.links.new(co.outputs['Object'], q.inputs['Vector'])
    t.links.new(v.outputs['Distance'], ad.inputs[0]); t.links.new(n2.outputs[0], ad.inputs[1]); t.links.new(ad.outputs[0], bu.inputs['Height']); t.links.new(bv.outputs[0], bu.inputs['Normal']); t.links.new(bu.outputs[0], b.inputs['Normal']); return m
MATS = {SUIT: pbr('suit', (.010, .013, .022), .50, .10, 0, (330, .55, 0)), PLATE: pbr('plate', (.012, .017, .032), .30, .45, .35, (46, .05, 1)), GUN: pbr('gun', (.075, .082, .100), .32, .95, 0, (60, .05, 1)), GLASS: pbr('glass', (.003, .004, .006), .05, 0, 1), SOLE: pbr('sole', (.010, .010, .012), .85), GLOW: glow('glow', AMBER, 11 if FACE else 26), SKIN: skin()}
# ---- geometry
def obj(name, v, f, mat, n=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist() if hasattr(f, 'tolist') else f); me.materials.append(mat); me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), smooth))
    if n is not None: me.normals_split_custom_set_from_vertices(n.tolist())
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
JOBS = {(n, st): (n, f, b, st, mir) for n, f, b, st, mir in jobs()}
def sculpt(name, step, mat, off=(0, 0, 0)):                    # HERO_STALE=1 takes whatever is in the cache, for quick looks while the suit is being worked on
    c = f'{CACHE}/{name}_{step}.npz'; z = np.load(c if os.environ.get('HERO_STALE') and os.path.exists(c) else bake(JOBS[name, step], CACHE)); v, t, n = z['v'], z['t'], z['n']
    if not len(v): print('EMPTY', name); return None, v
    p, q = place(v+np.array(off), n); return obj(name, p, t, mat, q), v
def own(name, f, box, step):                                   # the same cache for the pieces made here, keyed by the form file alone
    c = f'{CACHE}/{name}_{step}.npz'
    if not os.path.exists(c) or os.path.getmtime(c) < os.path.getmtime(hero_form.__file__): v, t = mesh(f, *box, step, slack=1.2); v = snap(f, v, 2, step); np.savez(c, v=v, t=orient(v, t, normals(f, v, step*.45)), n=normals(f, v, step*.45))
    z = np.load(c); return z['v'], z['t'], z['n']
def paint(o, col): at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([col, np.ones((len(col), 1))], 1).astype(np.float32).ravel())
def ribbon(P, N, w, mat, off=(0, 0, 0), h=.0007): v, t, n = strip(P, N, w, h); p, q = place(v+np.array(off), n); obj('line', p, t, mat, q)
def strands(P, mat, radius, off=HO):                           # P: (strands, points, 3) in head space
    n, k, _ = P.shape; p = place((P.reshape(-1, 3)+np.array(off))); h = bpy.data.hair_curves.new('hair'); h.add_curves([k]*n); h.points.foreach_set('position', p.astype(np.float32).ravel()); r = np.tile(radius*np.interp(np.linspace(0, 1, k), [0, .6, 1], [1, .9, .22]), n); h.points.foreach_set('radius', r.astype(np.float32)); h.materials.append(mat); o = bpy.data.objects.new('hair', h); sc.collection.objects.link(o)
def hairmat(mel, red=.35): m = bpy.data.materials.new('hair'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); h = t.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'MELANIN'; h.inputs['Melanin'].default_value = mel; h.inputs['Melanin Redness'].default_value = red; h.inputs['Roughness'].default_value = .28; h.inputs['Radial Roughness'].default_value = .45; h.inputs['Random Color'].default_value = .25; h.inputs['Random Roughness'].default_value = .2; o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(h.outputs[0], o.inputs[0]); return m
# ---- the head
_NK = ax(union(cone((0, 1.700, -.026), (0, 1.560, -.038), .0555, .0625), cone((.056, 1.728, -.022), (.013, 1.560, .024), .0110, .0095), cone((.036, 1.715, -.070), (.052, 1.570, -.062), .0240, .0300), ellipsoid((0, 1.636, .0315), (.0105, .0130, .0100)), k=.018))
skinf = lambda p: smin(HEADF(p), _NK(p+HO), .018)             # head and neck in one skin; the collar hides where it ends
def tint(v):                                                   # skin colour of every point
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; g = lambda c, r: np.exp(-((x-c[0])**2+(y-c[1])**2+(z-c[2])**2)/r**2); col = np.tile(V(.600, .372, .268), (len(v), 1))
    def mix(c, k): nonlocal col; k = np.clip(k, 0, 1)[:, None]; col = col*(1-k)+V(*c)*k
    e = hair.edge(v); ear = EAR(np.stack([x, y, z], 1)) < .0015
    mix((.66, .44, .33), .45*g((0, .045, .085), .040)); mix((.590, .270, .195), .42*np.maximum(np.maximum(g((.044, -.028, .066), .022), g((0, -.034, .104), .012)), .9*g((.012, -.038, .090), .009))); mix((.60, .26, .19), .40*ear)
    mix((.44, .235, .190), .34*g((.0318, -.012, .069), .010)); mix((.42, .22, .175), .30*g((.0318, .0085, .070), .009)); mix((.50, .29, .22), .25*g((.018, -.004, .070), .008))
    mix((.275, .212, .195), .56*hair.stubble(v)); blot = np.sin(v[:, 0]*310+4*np.sin(y*170))*np.sin(y*260+3*np.sin(v[:, 0]*210)); mix((.62, .30, .215), .10*np.clip(blot, 0, 1)*(1-hair.S_(e, -.004, .002))); mix((.66, .47, .34), .10*np.clip(-blot, 0, 1)); bx = np.interp(x, hair.BROW[:, 0], hair.BROW[:, 1]); bh = np.interp(x, hair.BROW[:, 0], hair.BROW[:, 2], .0002, .0002); mix((.17, .11, .09), .45*np.clip(1.25-np.abs(y-bx)/bh, 0, 1)*(z > .035)*np.clip((.0555-x)/.004, 0, 1)*np.clip((x-.0105)/.002, 0, 1)); mix((.080, .060, .055), .88*hair.S_(e, -.0015, .006)*~ear)
    X_, dy, u, l = lipco(v); t = np.where(dy > 0, u, l); k = np.clip((1.06-t)/.16, 0, 1)*np.clip((.0268-x)/.003, 0, 1)*(z > .06)*(np.abs(dy) < .02); mix((.485, .200, .170), .74*k); mix((.20, .060, .055), .70*np.exp(-(dy/.0009)**2)*np.clip((.0268-x)/.002, 0, 1)*(z > .06))
    q = np.stack([x, y, z], 1); a = aperture(q); mix((.52, .215, .185), .75*np.clip(1-a/.0007, 0, 1)*(np.abs(y) < .009)*(z > .045)); n_ = g((.0066, -.0425, .092), .0040); mix((.16, .05, .04), .9*n_*(y < -.040)); return np.clip(col, 0, 1)
def eyeball(s):                                                # rings round the line of sight, so the edges of iris and pupil stay clean
    nr, ns = 150, 160; a = np.concatenate([np.linspace(0, .55, 110), np.linspace(.56, 2.3, nr-110)]); th = np.arange(ns)*2*np.pi/ns; A_, T = np.meshgrid(a, th, indexing='ij'); d = a[:, None]*ER; look = V(.055 if FACE else .03, -.012, 1.); look /= np.linalg.norm(look); sx = np.cross(V(0, 1, 0), look); sx /= np.linalg.norm(sx); sy = np.cross(look, sx)
    r = ER+.00115*np.clip(1-(d/.0066)**2, 0, 1)**1.15; P = (np.sin(A_)*np.cos(T))[..., None]*sx+(np.sin(A_)*np.sin(T))[..., None]*sy+np.cos(A_)[..., None]*look; dr = np.gradient(r[:, 0], a)[:, None, None]; tn = (np.cos(A_)*np.cos(T))[..., None]*sx+(np.cos(A_)*np.sin(T))[..., None]*sy-np.sin(A_)[..., None]*look; n = P*r[..., None]-tn*dr; n /= length(n)[..., None]; P = P*r[..., None]
    f = [(i*ns+j, (i+1)*ns+j, (i+1)*ns+(j+1) % ns, i*ns+(j+1) % ns) for i in range(nr-1) for j in range(ns)]; d = np.broadcast_to(d, A_.shape); R_, PU = .0060, .0023; q = np.clip((d-PU)/(R_-PU), 0, 1); fib = .5+.5*np.sin(T*37+2.5*np.sin(T*9+s)+q*3); fib = .55*fib+.45*(.5+.5*np.sin(T*83+3*np.sin(T*13)-q*5)); st = lambda e, w: np.clip((e-d)/w+.5, 0, 1)[..., None]
    c = V(.74, .69, .655)-V(.05, .20, .19)*np.clip((d-.0085)/.007, 0, 1)[..., None]; iris = V(.070, .175, .330)*(1-.55*fib[..., None]*0)+V(.150, .200, .200)*(fib*(1-.5*q))[..., None]; iris = iris*(1-.72*np.clip((q-.72)/.28, 0, 1)[..., None]**1.3)+V(.16, .13, .07)*(np.exp(-(q/.16)**2)*.6)[..., None]; c = c*(1-st(R_, .0007))+iris*st(R_, .0007); c = c*(1-st(PU, .00022))+V(.002, .002, .003)*st(PU, .00022)
    lx = P[..., 0]*s; sh = UPL(np.clip(lx, -.0154, .0156))-P[..., 1]; sh = np.where(P[..., 2] > 0, .68*np.exp(-(np.maximum(sh-.0001, 0)/.0021)**1.5), 0)+.30*np.clip((np.abs(lx)-.0075)/.006, 0, 1); c = c*(1-np.clip(sh, 0, .8))[..., None]
    e = EYE*V(s, 1, 1)+HO; p, m_ = place(P.reshape(-1, 3)+e, n.reshape(-1, 3)); m, tr, b = nodes('eye'); vc = tr.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'col'; tr.links.new(vc.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .30; b.inputs['Subsurface Weight'].default_value = .05; b.inputs['Subsurface Scale'].default_value = .002; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .015; b.inputs['Coat IOR'].default_value = 1.45; o = obj('eye', p, f, m, m_); paint(o, np.clip(c.reshape(-1, 3), 0, 1))
    x = np.linspace(-.0118, .0128, 24); y = LOL(x)+.00025; L_ = np.stack([x, y, np.sqrt(np.maximum((ER+.0001)**2-x**2-y**2, 1e-6))], 1)*V(1, 1, 1)+EYE; v, t, n = tube(L_*V(s, 1, 1), .00042*np.sin(np.linspace(.25, 2.9, 24)), 8); p, n = place(v+HO, n); obj('tear', p, t, pbr('tear', (.60, .40, .36), .06, 0, 1), n)
    v, t = mesh(ellipsoid((-.0136, -.0018, .0062), (.0024, .0019, .0022)), (-.018, -.006, .002), (-.009, .003, .010), .0005); v = (v+EYE)*V(s, 1, 1); p = place(v+HO); obj('caruncle', p, t, pbr('car', (.56, .25, .21), .22, 0, .6))
def head_parts():
    st = float(os.environ.get('HEAD_STEP', .0011 if FACE else .0018)); v, t, n = own('skin', skinf, ((-.125, -.175, -.135), (.125, .125, .125)), st); v2 = v+HO; keep = COLLAR(v2) > -.012; t = t[keep[t].any(1)]; p, q = place(v2, n); o = obj('head', p, t, MATS[SKIN], q); paint(o, tint(v))
    for s in (1, -1): eyeball(s)
    K = float(os.environ.get('HAIR', 1 if FACE else .5)); r = np.random.default_rng(11); w = .000066/np.sqrt(K); hm = hairmat(.96, .22)
    for q in hair.strands(r, int(26000*K), int(16000*K)): strands(q, hm, w)
    strands(hair.fine(r, int(2600*K)), hairmat(.90, .30), .000042); strands(hair.brows(r, int(2600*min(1, K*1.3))), hairmat(.90, .35), w*.95); strands(hair.lashes(r, True, 320), hm, .000062); strands(hair.lashes(r, False, 170), hm, .000045)
    if FACE: strands(hair.beard(r, 11000), hairmat(.85, .4), .000040)
for nm, f, box, st, m in PARTS:
    if FACE and box[1][1] < 1.40: continue
    if FACE and nm in ('gloves',): continue
    if nm == 'suit' and FACE: nm = 'suitF'
    if nm == 'collar' and FACE:                                 # open at the throat
        v, t, n = own('collarF', both(both(cone((0, 1.700, -.024), (0, 1.560, -.036), .0690, .0840), lambda p: p[..., 1]-1.612+.34*np.maximum(p[..., 2]+.02, 0), .003), lambda p: 1.560-.20*p[..., 2]-p[..., 1], .003), ((-.12, 1.53, -.16), (.12, 1.68, .10)), .0022); obj(nm, place(v), t, MATS[m], place(v, n)[1]); continue
    sculpt(nm, st, MATS[m])
for P, N, w in lines():
    if not FACE or P[:, 1].max() > 1.36: ribbon(P, N, w, MATS[GLOW])
if MASK:
    for nm, (f, m) in HELMET.items(): sculpt('h_'+nm, .0018, MATS[m], HO)
    for P, N, w in helmet_lines(): ribbon(P, N, w, MATS[GLOW], HO)
else: head_parts()
if not FACE:
    sculpt('hub', .004, MATS[GUN]); m, t, b = nodes('sheet'); uvn = t.nodes.new('ShaderNodeUVMap'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(uvn.outputs[0], sp.inputs[0])
    def mth(op, a, b_=None, c=None):
        q = t.nodes.new('ShaderNodeMath'); q.operation = op
        for i, u in enumerate((a, b_, c)):
            if u is None: continue
            if isinstance(u, (int, float)): q.inputs[i].default_value = u
            else: t.links.new(u, q.inputs[i])
        return q.outputs[0]
    U, T_ = sp.outputs[0], sp.outputs[1]; edge = mth('POWER', mth('ABSOLUTE', mth('SUBTRACT', mth('MULTIPLY', U, 2.), 1.)), 5.); rim = mth('POWER', T_, 14.); tri = lambda e, k: mth('POWER', mth('ABSOLUTE', mth('SINE', mth('MULTIPLY', e, k))), 60.); g1, g2, g3 = tri(mth('ADD', U, mth('MULTIPLY', T_, 1.6)), 12.), tri(mth('SUBTRACT', U, mth('MULTIPLY', T_, 1.6)), 12.), tri(T_, 19.2)
    val = mth('ADD', mth('ADD', mth('MULTIPLY', edge, 2.2), mth('MULTIPLY', rim, 4.5)), mth('ADD', mth('MULTIPLY', mth('ADD', mth('ADD', g1, g2), g3), .55), .16)); em = t.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*AMBER, 1); t.links.new(mth('MULTIPLY', val, 1.5), em.inputs[1]); tr = t.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.92, .86, .80, 1); ad = t.nodes.new('ShaderNodeAddShader'); t.links.new(em.outputs[0], ad.inputs[0]); t.links.new(tr.outputs[0], ad.inputs[1]); t.links.new(ad.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
    for i in range(3): sculpt(f'rib{i}', .0065, MATS[GUN])
    for i in range(2):
        for s in (1, -1):
            P, f, uv = panel(i); o = obj('sheet', place(P*V(s, 1, 1)), f, m); l = o.data.uv_layers.new(); idx = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', idx); l.data.foreach_set('uv', uv[idx].astype(np.float32).ravel())
# ---- place: wet roof at night, city lights far out of focus
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']; tc = t.nodes.new('ShaderNodeTexCoord'); se = t.nodes.new('ShaderNodeSeparateXYZ'); ra = t.nodes.new('ShaderNodeValToRGB'); t.links.new(tc.outputs['Generated'], se.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.15; mr.inputs[2].default_value = .5; t.links.new(se.outputs[2], mr.inputs[0]); t.links.new(mr.outputs[0], ra.inputs[0]); e = ra.color_ramp.elements; e[0].color = (.050, .040, .034, 1); e[1].color = (.004, .010, .020, 1); q = e.new(.22); q.color = (.040, .062, .078, 1); t.links.new(ra.outputs[0], bg.inputs[0])
fm = pbr('floor', (.012, .015, .019), .16, 0, .6, (3.0, .25, 1)); obj('floor', np.array([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], float), [(0, 1, 2, 3)], fm)
cols = [(1, .42, .12), (1, .55, .22), (1, .20, .13), (.12, .75, .95), (1, .75, .45)]; gm = [glow(f'b{i}', c, 7) for i, c in enumerate(cols)]
for i in range(210): x, y, z = rng.uniform(-26, 26), rng.uniform(20, 46), abs(rng.normal())*6-1.5; s = rng.uniform(.05, .17); obj('b', np.array([(x-s, y, z-s), (x+s, y, z-s), (x+s, y, z+s), (x-s, y, z+s)]), [(0, 1, 2, 3)], gm[rng.choice(5, p=[.34, .28, .12, .12, .14])])
def area(loc, en, col, size, at): l = bpy.data.lights.new('a', 'AREA'); l.energy = en; l.color = col; l.size = size; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(at)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; sc.collection.objects.link(o)
if FACE: at = (0, 0, 1.715); area((-.85, -1.05, 2.15), 15, (1, .84, .68), .55, at); area((1.05, .70, 1.95), 13, (.42, .74, 1), .5, at); area((.55, -1.3, 1.35), 2.2, (1, .60, .35), .8, at); cam, look, fov, fs = (.0, -2.3, 1.735), (.0, 0, 1.700), .215, 3.6
elif shot == 'mask': at = (0, 0, 1.6); area((-1.1, -1.6, 2.5), 42, (1, .80, .62), .7, at); area((1.5, .8, 2.3), 75, (.30, .72, 1), .7, at); area((-1.4, .9, 1.9), 38, (1, .45, .16), .6, at); cam, look, fov, fs = (0, -3.4, 1.62), (0, 0, 1.625), .30, 2.4
else: at = (0, 0, 1.15); area((-2.0, -3.0, 3.5), 150, (1, .82, .66), 1.1, at); area((2.4, 1.7, 2.8), 260, (.30, .72, 1), 1.0, at); area((-2.3, 1.6, 2.2), 120, (1, .45, .16), .9, at); area((0, -3.4, .6), 14, (.55, .75, 1), 2.4, at); cam, look, fov, fs = (0, -7.4, .92), (0, 0, 1.17), .345, 1.6
if CLOSE: look, fov, cam = (0, 0, 1.742), .142, (0, -2.3, 1.752)
if MASK: SPP = max(SPP, 24)
c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.lens_unit = 'FOV'; c.angle = fov; c.dof.use_dof = True; c.dof.focus_distance = np.linalg.norm(np.array(cam)-np.array(look))-(.09 if FACE else 0); c.dof.aperture_fstop = fs; o = bpy.data.objects.new('c', c); o.location = cam; o.rotation_euler = (Vector(look)-Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o
r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 10; sc.cycles.sample_clamp_indirect = 4; r.resolution_x, r.resolution_y = W_, H_; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('T', 2)); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35; r.filepath = out; bpy.ops.render.render(write_still=True); print('RENDERED', out)
