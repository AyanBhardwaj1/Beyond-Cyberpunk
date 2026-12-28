"""The lift: a small cabin behind the back wall and two sliding doors. One file fits every floor.

Usage: python build/lift_build.py bake [samples]        writes app/assets/floors/lift.bin and lift.json
       python build/lift_build.py preview <dir>
Its light is baked with the present room in front of it: the room lights the outside of the doors, the lamp in the cabin the inside.
"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import office_build as B
from office_build import bpy, bmesh, np, Vector, Matrix, box, tube, cyl
OUT = os.path.join(B.OUT, 'floors')
EX, W, H = B.EX, B.LIFT_W/2, B.LIFT_H
# own places in the table of materials (40 in the shader). doorL and doorR slide: the shader moves whatever wears them.
OWN = {'bronze': (34, (.30, .19, .105), .30, 1, 0, 0), 'mirror': (35, (.50, .46, .41), .22, 1, 0, 0), 'cabinglow': (36, (1., .86, .68), .5, 0, 3.4, 0), 'doorL': (37, (.46, .44, .42), .30, 1, 0, 0), 'doorR': (38, (.46, .44, .42), .30, 1, 0, 0), 'cabinfloor': (39, (.085, .080, .078), .30, 0, 0, 8)}
for k, v in OWN.items(): B.MATS[k] = v[1:]
B.MATLIST[:] = list(B.MATS)

def cut(o, step=.15):
    """Small faces, so that light kept at the corners looks smooth."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for a in range(3):
        c = [v.co[a] for v in bm.verts]; lo, hi = min(c), max(c); n = math.ceil((hi-lo)/step)
        for k in range(1, n):
            q = [0, 0, 0]; q[a] = lo+(hi-lo)*k/n; d = [0, 0, 0]; d[a] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=q, plane_no=d)
    bm.to_mesh(o.data); bm.free(); return o

def lift():
    keep = len(B.SMALL); d0, d1 = -.28, -1.98; cy = (d0+d1)/2; iw, ih = .95, 2.5; b = lambda *a, **k: cut(box(*a, small=True, **k))
    # the lining of the opening, with a slot for the doors to slide into
    for s in (-1, 1):
        for y0, y1 in ((.072, -.095), (-.155, d0)): b('bronze', EX+s*(W-.003), (y0+y1)/2, 0, .010, y0-y1, H, bevel=0)
    for y0, y1 in ((.072, -.095), (-.155, d0)): b('bronze', EX, (y0+y1)/2, H-.007, 2*W, y0-y1, .010, bevel=0)
    b('bronze', EX, (-.02+d0)/2, -.004, 2*W, .26, .009, bevel=0)
    for m, s in (('doorL', -1), ('doorR', 1)):
        b(m, EX+s*W/2, -.125, .008, W+.002, .032, H-.004, bevel=.003, seg=1)
        for z in (.62, 1.24, 1.86): b(m, EX+s*W/2, -.125, z, W-.10, .0345, .006, bevel=0)      # three fine lines across
    # cabin: walnut sides with bronze joints, smoked metal at the back above the rail, a bright ceiling
    b('cabinfloor', EX, cy, -.02, 2*iw, d0-d1, .02, bevel=0)
    for s in (-1, 1):
        for i in range(3): y = d0-(i+.5)*(d0-d1)/3; b('walnut', EX+s*(iw+.01), y, .10, .02, (d0-d1)/3-.012, ih-.10, bevel=.003, seg=1)
        b('black', EX+s*(iw+.02), cy, 0, .02, d0-d1, ih, bevel=0); b('bronze', EX+s*(iw-.002), cy, 0, .012, d0-d1, .10, bevel=.002, seg=1)
        b('bronze', EX+s*(W+(iw-W)/2), d0-.008, 0, iw-W, .016, ih, bevel=0)                         # beside the opening, inside
        tube('bronze', [(EX+s*(iw-.055), y, .95) for y in np.linspace(d0-.22, d1+.06, 16)], .016, 10)
        for y in (d0-.36, cy, d1+.2): tube('bronze', [(EX+s*(iw-.055), y, .95), (EX+s*iw, y, .95)], .008, 8)
    b('bronze', EX, d0-.008, H, 2*W, .016, ih-H, bevel=0)
    b('black', EX, d1-.02, 0, 2*iw, .02, ih, bevel=0); b('walnut', EX, d1-.008, .10, 2*iw-.012, .016, .80, bevel=.003, seg=1); b('bronze', EX, d1-.004, 0, 2*iw, .012, .10, bevel=.002, seg=1); b('mirror', EX, d1-.008, .912, 2*iw-.012, .012, ih-.93, bevel=.003, seg=1)
    tube('bronze', [(x, d1+.055, .95) for x in np.linspace(EX-iw+.12, EX+iw-.12, 18)], .016, 10)
    for x in (EX-.55, EX+.55): tube('bronze', [(x, d1+.055, .95), (x, d1, .95)], .008, 8)
    b('black', EX, cy, ih, 2*iw, d0-d1, .02, bevel=0)
    for x0, y0, sx, sy in ((EX, cy, 1.34, 1.14),): b('cabinglow', x0, y0, ih-.022, sx, sy, .02, bevel=0)
    for x0, y0, sx, sy in ((EX, cy-.60, 1.44, .05), (EX, cy+.60, 1.44, .05), (EX-.695, cy, .05, 1.2), (EX+.695, cy, .05, 1.2)): b('bronze', x0, y0, ih-.045, sx, sy, .045, bevel=.003, seg=1)
    # the plate with the buttons is on the right as you face the doors; its numbers are drawn live
    b('bronze', EX+iw-.006, d0-.42, .92, .014, .26, .66, bevel=.004, seg=1); b('black', EX, d0-.022, 2.235-.075+.10, .46, .012, .17, bevel=.002, seg=1)
    L = bpy.data.lights.new('cab', 'AREA'); L.shape = 'RECTANGLE'; L.size = 1.3; L.size_y = 1.1; L.energy = 26; L.color = (1, .84, .66); o = bpy.data.objects.new('cab', L); o.location = (EX, cy, ih-.05); B.scene.collection.objects.link(o)
    out = B.SMALL[keep:]; del B.SMALL[keep:]; return out

if __name__ == '__main__':
    stage = sys.argv[1]; B.build(); parts = lift(); B.scene.render.threads_mode = 'FIXED'; B.scene.render.threads = 1
    if stage == 'preview':
        B.cycles(24); B.scene.cycles.use_denoising = True; B.scene.render.threads_mode = 'FIXED'; B.scene.render.threads = 1; B.scene.render.resolution_x, B.scene.render.resolution_y = 640, 400
        for i, (a, l) in enumerate((((2.6, 2.4, 1.6), (2.6, 0, 1.3)), ((2.6, -1.8, 1.6), (2.6, 0, 1.4)), ((2.3, -.45, 1.6), (2.9, -1.9, 1.3)))): B.camera(a, l, 80); B.scene.render.filepath = f'{sys.argv[2]}/lift{i}.png'; bpy.ops.render.render(write_still=True)
        sys.exit()
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 200; os.makedirs(OUT, exist_ok=True)
    for o in parts: B.set_uv0(o)
    for o in parts: o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)
    big = B.join(parts, 'lift'); ca = big.data.color_attributes.new('L', 'FLOAT_COLOR', 'CORNER'); big.data.color_attributes.active_color = ca; B.activate(big)
    for sl in big.data.materials: next(q for q in sl.node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs['Metallic'].default_value = 0      # metal takes no diffuse light, and the page wants to know how bright it is there
    B.cycles(n); B.scene.cycles.use_adaptive_sampling = False; B.scene.render.threads_mode = 'FIXED'; B.scene.render.threads = 1
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    L = np.empty(len(big.data.loops)*4, np.float32); ca.data.foreach_get('color', L); L = L.reshape(-1, 4)[:, :3]
    # every corner at one place with one direction gets the same light, which also calms the noise
    co = np.empty(len(big.data.vertices)*3); big.data.vertices.foreach_get('co', co); lv = np.empty(len(big.data.loops), np.int32); big.data.loops.foreach_get('vertex_index', lv); nr = np.empty(len(big.data.loops)*3); big.data.corner_normals.foreach_get('vector', nr)
    key = np.round(np.concatenate([co.reshape(-1, 3)[lv]*500, nr.reshape(-1, 3)*4], 1)).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); s = np.zeros((inv.max()+1, 3)); np.add.at(s, inv, L); L = (s/np.bincount(inv)[:, None])[inv].astype(np.float32)
    print('light', L.min(), np.percentile(L, 50), L.max())
    B.OUT = OUT; order = B.MATLIST[:]; B.MATLIST[:] = [next((k for k, v in OWN.items() if v[0] == i), order[i] if i < len(order)-len(OWN) else '-') for i in range(40)]; bounds = B.export(big, 'lift', L, (1.4, -.2, -.3), (3.8, 2.8, 2.2))
    json.dump(dict(bounds=bounds, x=EX, w=B.LIFT_W, h=H, cabin=dict(lo=[EX-.95, 0, .28], hi=[EX+.95, 2.5, 1.98]), materials=[dict(at=v[0], name=k, color=v[1], rough=v[2], metal=v[3], emit=v[4], tex=v[5]) for k, v in OWN.items()]+[dict(at=1, name='walnut', color=[.19, .098, .05], rough=.38, metal=0, emit=0, tex=2), dict(at=13, name='black', color=[.012, .011, .01], rough=.45, metal=0, emit=0, tex=0)]), open(f'{OUT}/lift.json', 'w'), indent=1)
