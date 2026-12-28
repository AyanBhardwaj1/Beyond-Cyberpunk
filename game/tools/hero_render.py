"""Beauty shots of the hero: python hero_render.py out.png face|full|mask|back [WxH] [samples]"""
import warnings; warnings.filterwarnings('ignore')
import bpy, sys, os, numpy as np
from mathutils import Vector
from hero_suit import *
out, shot = sys.argv[1:3]; W_, H_ = map(int, (sys.argv[3] if len(sys.argv) > 3 else '700x900').split('x')); SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 32
CACHE = os.environ.get('HERO_CACHE', '/tmp'); MASK = shot in ('mask', 'back'); FACE = shot == 'face'; YAW = {'face': -.42, 'full': -.40, 'mask': .50, 'back': 2.55}[shot]; TURN = {'face': .30, 'full': .34, 'mask': -.30, 'back': -.62}[shot]; NOD = -.05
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
    v = t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 900; n2 = t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 260; n2.inputs['Detail'].default_value = 5; ad = t.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .30; bu.inputs['Distance'].default_value = .0006
    for q in (v, n2): t.links.new(co.outputs['Object'], q.inputs['Vector'])
    t.links.new(v.outputs['Distance'], ad.inputs[0]); t.links.new(n2.outputs[0], ad.inputs[1]); t.links.new(ad.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal']); return m
MATS = {SUIT: pbr('suit', (.010, .013, .022), .50, .10, 0, (330, .55, 0)), PLATE: pbr('plate', (.012, .017, .032), .30, .45, .35, (46, .05, 1)), GUN: pbr('gun', (.075, .082, .100), .32, .95, 0, (60, .05, 1)), GLASS: pbr('glass', (.003, .004, .006), .05, 0, 1), SOLE: pbr('sole', (.010, .010, .012), .85), GLOW: glow('glow', AMBER, 26), SKIN: skin()}
# ---- geometry
def obj(name, v, f, mat, n=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist() if hasattr(f, 'tolist') else f); me.materials.append(mat); me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), smooth))
    if n is not None: me.normals_split_custom_set_from_vertices(n.tolist())
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
JOBS = {(n, st): (n, f, b, st, mir) for n, f, b, st, mir in jobs()}
def sculpt(name, step, mat, off=(0, 0, 0)):
    z = np.load(bake(JOBS[name, step], CACHE)); v, t, n = z['v'], z['t'], z['n']
    if not len(v): print('EMPTY', name); return None, v
    p, q = place(v+np.array(off), n); return obj(name, p, t, mat, q), v
def paint(o, col): at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([col, np.ones((len(col), 1))], 1).astype(np.float32).ravel())
def ribbon(P, N, w, mat, off=(0, 0, 0), h=.0007): v, t, n = strip(P, N, w, h); p, q = place(v+np.array(off), n); obj('line', p, t, mat, q)
def strands(P, mat, radius, off=HO):                           # P: (strands, points, 3) in head space
    n, k, _ = P.shape; p = place((P.reshape(-1, 3)+np.array(off))); h = bpy.data.hair_curves.new('hair'); h.add_curves([k]*n); h.points.foreach_set('position', p.astype(np.float32).ravel()); r = np.tile(radius*np.linspace(1, .25, k), n); h.points.foreach_set('radius', r.astype(np.float32)); h.materials.append(mat); o = bpy.data.objects.new('hair', h); sc.collection.objects.link(o)
def hairmat(mel, red=.35): m = bpy.data.materials.new('hair'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); h = t.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'MELANIN'; h.inputs['Melanin'].default_value = mel; h.inputs['Melanin Redness'].default_value = red; h.inputs['Roughness'].default_value = .28; h.inputs['Radial Roughness'].default_value = .45; h.inputs['Random Color'].default_value = .25; h.inputs['Random Roughness'].default_value = .2; o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(h.outputs[0], o.inputs[0]); return m
def roots(n, test):
    d = rng.normal(size=(n*4, 3)); d /= length(d)[:, None]; r = np.full(len(d), .17); c = V(0, .01, -.005)
    for _ in range(14): r -= HEADF(c+d*r[:, None])*.92
    p = c+d*r[:, None]; p = p[test(p)][:n]; return p, normals(HEADF, p)
def head_parts():
    o, v = sculpt('head', .0013 if FACE else .0019, MATS[SKIN], HO)
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; g = lambda c, r: np.exp(-((x-c[0])**2+(y-c[1])**2+(z-c[2])**2)/r**2)[:, None]; col = np.tile(V(.560, .335, .235), (len(v), 1)); mix = lambda c, k: col*(1-k)+V(*c)*k
    col = mix((.56, .24, .17), .42*np.clip(g((.045, -.030, .065), .022)+g((0, -.032, .100), .013)+g((.075, 0, -.015), .025), 0, 1)); col = mix((.40, .21, .17), .35*g((.030, -.013, .080), .011)); col = mix((.64, .41, .30), .35*g((0, .055, .080), .040))
    shade = np.clip((-.046-y)/.020, 0, 1)*np.clip((z+.010)/.030, 0, 1)*np.clip((y+.150)/.035, 0, 1); shade = np.maximum(shade, 0)[:, None]; col = mix((.300, .200, .165), .40*shade)
    lip = np.clip(1-np.maximum(np.maximum((y+.0572+.10*np.maximum(x-.006, 0)), (-.0788+.13*x-y)), (x-.0262)*.6)/.0012, 0, 1)*(z > .07); col = mix((.44, .175, .150), .72*lip[:, None]); paint(o, col)
    for s in (1, -1):                                          # eyes: painted ball under a clear cornea
        v, t = mesh(sphere((0, 0, 0), .0129), (-.016,)*3, (.016,)*3, .0008); t = t[:, ::-1]; n = v/length(v)[:, None]; look = V(-.10*s-.06, -.015, 1); look = look/np.linalg.norm(look); a = np.arccos(np.clip(n@look, -1, 1))*.0129; ang = np.arctan2(n[:, 1], n[:, 0]); e = V(*EYE)*V(s, 1, 1)+HO; fib = .5+.5*np.sin(ang*46+3*np.sin(ang*11)); c = np.tile(V(.70, .66, .63), (len(v), 1)); iris = V(.075, .190, .330)*(.55+.75*fib[:, None])*(.55+.9*np.clip((a/.0060), 0, 1)[:, None]); st = lambda q, w: np.clip((q-a)/w, 0, 1)[:, None]
        c = c*(1-st(.0064, .0004))+V(.012, .024, .040)*st(.0064, .0004); c = c*(1-st(.0058, .0008))+iris*st(.0058, .0008); c = c*(1-st(.0025, .0003)); p, q = place(v+e, n); m, tr, b = nodes('eye'); vc = tr.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'col'; tr.links.new(vc.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .35; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .02; o = obj('eye', p, t, m, q); paint(o, np.clip(c, 0, 1))
    # hair: short dark sides, longer top swept up, back and to his left
    def scalp(p): x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; line = np.where(z > .020, .060+.012*np.clip((x-.026)/.022, 0, 1)-.030*np.clip((x-.052)/.014, 0, 1), np.where(z > -.004, -.012, np.where(z > -.034, .034, -.066))); ear_ = (x > .066) & (y < .030) & (z < .006) & (z > -.040); return (y > line) & ~ear_
    K = 1 if FACE else .55; p, n = roots(int(34000*K), scalp); N_ = len(p); top = np.clip((p[:, 1]-.066)/.028, 0, 1); top = top*top*(3-2*top); fr = np.clip((p[:, 2]-.0)/.075, 0, 1); part = np.clip((p[:, 0]+.032)/.02, -1, 1)
    cl = rng.integers(0, 420, N_); cx = np.stack([rng.uniform(-.08, .08, 420), rng.uniform(-.10, .09, 420)], 1); cl = np.argmin(((p[:, None, [0, 2]]-cx[None])**2).sum(-1), 1) if N_ < 60000 else cl; crand = rng.normal(size=(420, 3)); L = (.0085+.006*rng.random(N_))*(1-top)+top*(.050+.022*fr+.010*rng.random(N_)); k = 10; Q = np.empty((N_, k, 3)); q = p-n*.001; back = V(.0, -.05, -1)
    side = np.stack([part*.55+.15, 0*part, 0*part], 1); d0 = n*(.55+.75*fr[:, None])+V(0, .55, .10)*fr[:, None]+side*.6+back*.25; ds = np.stack([0*part, -.62+0*part, -.55+0*part], 1)+n*.45
    for i in range(k):
        Q[:, i] = q; s = i/(k-1); a = d0*(1-s)**1.3+(back*1.05+side*1.0+V(0, -.32, 0)*s)*s**.8+crand[cl]*.20; dr = a*top[:, None]+ds*(1-top[:, None])+rng.normal(size=(N_, 3))*.07; dr /= length(dr)[:, None]; q = q+dr*(L/(k-1))[:, None]; dep = HEADF(q); q = q+normals(HEADF, q, .003)*np.maximum(.0016-dep, 0)[:, None]
    hm = hairmat(.93, .30); strands(Q, hm, .000075 if FACE else .00012)
    def brow(n):
        t = rng.random(n); x = .0105+t*.0440; y = .0165+.0100*np.sin(np.clip(t*1.25, 0, 1.25)*1.45)-.0085*np.clip((t-.62)/.38, 0, 1)**1.4+rng.normal(size=n)*(.0019*(1-t*.62)); s = np.where(rng.random(n) < .5, 1, -1); z = np.full(n, .13); 
        for _ in range(60): z -= np.maximum(HEADF(np.stack([x, y, z], 1)), 1e-6)*.8
        p = np.stack([x*s, y, z], 1); n_ = normals(HEADF, p); d = np.stack([s*(.45+.65*t), .75-1.05*t, 0*t], 1)+n_*.28+rng.normal(size=(n, 3))*.14; d /= length(d)[:, None]; ln = .0068+.0025*rng.random(n); return np.stack([p-n_*.0004+d*(ln*i/4)[:, None]-n_*(.0010*(i/4)**2) for i in range(5)], 1)
    strands(brow(int(1500*(1 if FACE else .7))), hm, .000075 if FACE else .00012)
    def lash(n, up):
        x = rng.uniform(-.92, .95, n); s = np.where(rng.random(n) < .5, 1, -1); y = (.0046*(1-np.abs(x)**2.4) if up else -.0044*(1-np.abs(x)**2))+.0012*x; X_ = x*.0138; z = np.sqrt(np.maximum(.0148**2-X_**2-y**2, 1e-6)); p = np.stack([(EYE[0]+X_)*s, EYE[1]+y, EYE[2]+z], 1); d = np.stack([s*x*.75, np.full(n, .55 if up else -.45), np.full(n, .85)], 1)+rng.normal(size=(n, 3))*.10; d /= length(d)[:, None]; ln = .0068 if up else .0036; return np.stack([p+d*(ln*i/4)+np.array([0, (.0022 if up else -.0006)*(i/4)**2, 0]) for i in range(5)], 1)
    strands(lash(420, True), hm, .00006); strands(lash(200, False), hm, .000045)
    if FACE:                                                   # a day of stubble
        def beard(p): x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; lipz = (y < -.056) & (y > -.080) & (x < .028) & (z > .06); return (y < -.044-.0*x) & (y > -.128) & (z > -.004) & ~lipz & ((y < -.056+.50*(x-.02)) | ((y < -.045) & (x < .026)))
        p, n = roots(9000, beard); d = n*.8+V(0, -.6, .1)+rng.normal(size=n.shape)*.15; d /= length(d)[:, None]; strands(np.stack([p, p+d*.0006, p+d*.0011], 1), hm, .000042)
for nm, f, box, st, m in PARTS:
    if FACE and box[1][1] < 1.40: continue
    if FACE and nm in ('gloves',): continue
    if nm == 'suit' and FACE: nm = 'suitF'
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
if FACE: at = (0, 0, 1.715); area((-.85, -1.05, 2.15), 15, (1, .84, .68), .55, at); area((1.05, .55, 1.95), 26, (.36, .74, 1), .5, at); area((.55, -1.3, 1.35), 2.2, (1, .60, .35), .8, at); cam, look, fov, fs = (.0, -2.3, 1.735), (.0, 0, 1.700), .215, 2.2
elif shot == 'mask': at = (0, 0, 1.6); area((-1.1, -1.6, 2.5), 42, (1, .80, .62), .7, at); area((1.5, .8, 2.3), 75, (.30, .72, 1), .7, at); area((-1.4, .9, 1.9), 38, (1, .45, .16), .6, at); cam, look, fov, fs = (0, -3.4, 1.62), (0, 0, 1.625), .30, 2.4
else: at = (0, 0, 1.15); area((-2.0, -3.0, 3.5), 150, (1, .82, .66), 1.1, at); area((2.4, 1.7, 2.8), 260, (.30, .72, 1), 1.0, at); area((-2.3, 1.6, 2.2), 120, (1, .45, .16), .9, at); area((0, -3.4, .6), 14, (.55, .75, 1), 2.4, at); cam, look, fov, fs = (0, -7.4, .92), (0, 0, 1.17), .345, 1.6
if MASK: SPP = max(SPP, 24)
c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.lens_unit = 'FOV'; c.angle = fov; c.dof.use_dof = True; c.dof.focus_distance = np.linalg.norm(np.array(cam)-np.array(look))-(.09 if FACE else 0); c.dof.aperture_fstop = fs; o = bpy.data.objects.new('c', c); o.location = cam; o.rotation_euler = (Vector(look)-Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o
r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 10; sc.cycles.sample_clamp_indirect = 4; r.resolution_x, r.resolution_y = W_, H_; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('T', 2)); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35; r.filepath = out; bpy.ops.render.render(write_still=True); print('RENDERED', out)
