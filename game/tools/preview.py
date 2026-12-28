"""Renders figures from assets/cast with Cycles for checking. Not used by the game.

python preview.py out.png id[:yaw[:pose]] ... [--size WxH] [--look x,y,z] [--span metres] [--gap metres] [--spp n] [--night] [--clay] [--poses file.json]
"""
import warnings; warnings.filterwarnings("ignore")
import bpy, sys, os, json
import numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figure import read_bin
A = sys.argv[1:]; opt = {}; pos = []; i = 0
while i < len(A):
    if A[i] in ('--night', '--clay', '--ao'): opt[A[i][2:]] = True
    elif A[i].startswith('--'): opt[A[i][2:]] = A[i+1]; i += 1
    else: pos.append(A[i])
    i += 1
D = os.environ.get('CAST_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'cast'); C = json.load(open(f'{D}/cast.json'))['people']; W, H = map(int, opt.get('size', '1000x800').split('x')); gap = float(opt.get('gap', .95)); poses = json.load(open(opt['poses'])) if 'poses' in opt else {}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; night = 'night' in opt; mats = {}
def material(id, k, q):
    if (id, k) in mats: return mats[id, k]
    m = bpy.data.materials.new(f'{id}{k}'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); c = q['color']
    if 'clay' in opt: c = [.55, .55, .55]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = q['rough']; b.inputs['Metallic'].default_value = q['metal']; e = max(q['emit'])
    if e > 0: b.inputs['Emission Color'].default_value = (*[x/e for x in q['emit']], 1); b.inputs['Emission Strength'].default_value = e*(1 if night else .7)
    mats[id, k] = m; return m
n = len(pos)-1
for j, s in enumerate(pos[1:]):
    id, yaw, pose = (s.split(':')+['', ''])[:3]; c = C[id]; a, T = read_bin(f'{D}/{c["file"]}'); p, N = a['p'].astype(float), a['n']/127.
    if pose:
        M = np.array(poses[f'{id}.{pose}']).reshape(-1, 4, 4).transpose(0, 2, 1); w = a['w']/255.; Mv = (M[a['b']]*w[..., None, None]).sum(1); p = np.einsum('nij,nj->ni', Mv[:, :3, :3], p)+Mv[:, :3, 3]; N = np.einsum('nij,nj->ni', Mv[:, :3, :3], N)
    y = np.radians(float(yaw or 0)); R = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]]); p, N = p@R.T, N@R.T; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-6)[:, None]
    B = lambda q: np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1); p = B(p); p[:, 0] += (j-(n-1)/2)*gap; me = bpy.data.meshes.new(s); me.from_pydata(p.tolist(), [], T.tolist())
    for k, q in enumerate(c['palette']): me.materials.append(material(id, k, q))
    me.polygons.foreach_set('material_index', a['m'][T[:, 0], 0].astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.normals_split_custom_set_from_vertices(B(N).tolist()); o = bpy.data.objects.new(s, me); sc.collection.objects.link(o)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.02, .06, .08, 1) if night else (.42, .50, .60, 1); bg.inputs[1].default_value = .8 if night else .55
def area(loc, e, col, size, at=(0, 0, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.color = col; l.size = size; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(at)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
if night: area((-3, -2.5, 3.4), 130, (1, .62, .30), 1.0); area((3.2, 2.2, 2.6), 160, (.25, .85, .95), 1.2); area((2.6, -2.4, .6), 40, (1, .42, .36), 1.2)
else: area((-2.8, -3.4, 3.8), 260, (1, .90, .78), 1.4); area((3.4, 2.4, 3.0), 200, (.70, .84, 1), 1.6); area((3.5, -3, 1.4), 45, (.85, .9, 1), 2.5)
fl = bpy.data.meshes.new('f'); fl.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); fm = bpy.data.materials.new('f'); fm.use_nodes = True; b = next(q for q in fm.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.02, .035, .04, 1) if night else (.30, .31, .32, 1); b.inputs['Roughness'].default_value = .35 if night else .9; fl.materials.append(fm); fo = bpy.data.objects.new('f', fl); sc.collection.objects.link(fo); fo.location = (0, 0, float(opt.get('floor', 0)))
lk = [float(x) for x in opt.get('look', '0,.86,0').split(',')]; span = float(opt.get('span', 1.95)); cam = bpy.data.cameras.new('c'); cam.lens_unit = 'FOV'; cam.sensor_fit = 'VERTICAL'; cam.angle = .38; dist = span/2/np.tan(.19); el = float(opt.get('elev', 6))*np.pi/180
co = bpy.data.objects.new('c', cam); at = Vector((lk[0], -lk[2], lk[1])); co.location = at+Vector((0, -np.cos(el)*dist, np.sin(el)*dist)); co.rotation_euler = (at-co.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = int(opt.get('spp', 20)); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; r.threads_mode = 'FIXED'; r.threads = 2; r.resolution_x, r.resolution_y = W, H; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.filepath = pos[0]; r.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
