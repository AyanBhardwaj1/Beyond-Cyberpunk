"""Quick clay check of the hero's form: python hero_clay.py out.png [face|body]"""
import warnings; warnings.filterwarnings('ignore')
import bpy, sys, numpy as np
from mathutils import Vector
from hero_form import *
def build(name, f, lo, hi, st, off=(0, 0, 0), yaw=0, x=0):
    v, t = mesh(f, lo, hi, st); t = t[:, ::-1]; v = snap(f, v, 2, st); n = normals(f, v, st*.5); v = v+np.array(off); c, s = np.cos(yaw), np.sin(yaw); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); v, n = v@R.T, n@R.T
    me = bpy.data.meshes.new(name); me.from_pydata(np.stack([v[:, 0]+x, -v[:, 2], v[:, 1]], 1).tolist(), [], t.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(t), bool)); me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
out, mode = sys.argv[1], sys.argv[2]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
m = bpy.data.materials.new('c'); m.use_nodes = True; b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.50, .42, .37, 1); b.inputs['Roughness'].default_value = .5
e = bpy.data.materials.new('e'); e.use_nodes = True; b = next(q for q in e.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.8, .8, .8, 1); b.inputs['Roughness'].default_value = .1
def area(loc, en, col, size, at): l = bpy.data.lights.new('a', 'AREA'); l.energy = en; l.color = col; l.size = size; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(at)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .12, .15, 1)
if mode == 'face':
    for i, a in enumerate((0, -.75, -1.5)):
        x = (i-1)*.26; build('h', HEADF, (-.105, -.135, -.125), (.105, .13, .125), .0013, yaw=a, x=x).data.materials.append(m); 
        for s in (1, -1): build('e', sphere(EYE*V(s, 1, 1), .0128), EYE*V(s, 1, 1)-.02, EYE*V(s, 1, 1)+.02, .0016, yaw=a, x=x).data.materials.append(e)
    at, dist, fov, res = (0, 0, 0), 2.0, .16, (1500, 620); area((-.7, -1.1, .8), 14, (1, .95, .9), .35, (0, 0, 0)); area((1.0, .3, .5), 12, (.7, .85, 1), .4, (0, 0, 0))
else:
    for i, a in enumerate((0, -.8, 3.14)):
        x = (i-1)*.95; build('b', BODY, (-.42, -.02, -.22), (.42, 1.72, .22), .005, yaw=a, x=x).data.materials.append(m); build('hd', ax(HAND), (-.42, .82, -.05), (.42, 1.02, .16), .003, yaw=a, x=x).data.materials.append(m); build('h', HEADF, (-.105, -.135, -.125), (.105, .13, .125), .0025, off=HO, yaw=a, x=x).data.materials.append(m)
    at, dist, fov, res = (0, 0, .95), 9, .23, (1500, 1050); area((-3, -4, 4.5), 330, (1, .95, .9), 1.0, (0, 0, 1)); area((3.5, 2, 3), 260, (.7, .85, 1), 1.2, (0, 0, 1))
c = bpy.data.cameras.new('c'); c.angle_y = fov; c.sensor_fit = 'VERTICAL'; c.angle = fov; co = bpy.data.objects.new('c', c); co.location = (at[0], at[1]-dist, at[2]+dist*.02); co.rotation_euler = (Vector(at)-co.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 14; sc.cycles.use_denoising = True; r.resolution_x, r.resolution_y = res; r.threads_mode = 'FIXED'; r.threads = 4; sc.view_settings.view_transform = 'AgX'; r.filepath = out; bpy.ops.render.render(write_still=True)
