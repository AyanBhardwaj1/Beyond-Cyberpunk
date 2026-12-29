"""Blackline, the dark main suit of Reid: hero_night.py with the head of hero_heads.rescue in place of the first helmet.   CAST_OUT=<folder> python suit_blackline.py [keep]
Writes suit_blackline.bin, _far.bin, .json. Only the thread and its pilot lamp shine (amber seam), the line in the visor weaker. Behind the colours of hero_night come the graphite of the mask and the lens of the lamp; in place of three lights of its open wings stand the matt copper of the call number on the pack, the light of the visor and the matt copper of all other lines."""
import hero_night as hn, hero_heads as heads, suit_flesh as sf
from hero_night import *
def build(keep=False):
    hn.SEAM, hn.NUMBER = hn.DIM, hn.BLADE; hn.DIGIT = (.226, .0140, .0495, .0192, .0150); hn.PAL = [*hn.PAL[:10], mat('call number', (.56, .270, .115), .90), hn.PAL[11], mat('visor light', (1, .42, .08), .4, 0, (1.5, .47, .05)), mat('copper seam', (.078, .042, .025), .68, .30), mat('mask graphite', (.040, .040, .042), .86), mat('pale cloth', (.50, .48, .42), .80)]; hn.helmet = heads.rescue; hn.HEADCUT = ((-.046, .112, .10), (-.074, .062, .06), .0052)
    F = hn.build(False, keep); import suit_joints; suit_joints.rescue(F); F.id = 'suit_blackline'; sf.unseen(F, hn.WHOLE+('recess', 'mark')); hn.share(F); F.buf.sort(key=on_head); return F
TAKEN = ('helmet', 'hood', 'visor', 'mask', 'gauge', 'hinge', 'filter', 'lamp', 'recess')
def on_head(q): return q[6] in TAKEN or q[6] in ('light', 'scar') and q[0][:, 1].mean() > 1.592      # what he takes off for a talk: helmet, mask, lamp and the thread as far as the neck. It lies at the end of the file, so that the game can leave it out
def note(F):                                                   # suit_blackline.json: helmet = [first index, number of indices] in the near triangles
    p = f'{OUT}/suit_blackline.json'; e = json.load(open(p)); a, b = (3*sum(len(q[1]) for q in F.buf if on_head(q) == k) for k in (False, True)); e['helmet'] = [a, b]; json.dump(e, open(p, 'w')); say('helmet', e['helmet'])
# ---------------------------------------------------------------- without the helmet, for talks:   python suit_blackline.py keep bare   -> blackline_bare.bin and .json
# One mesh with the bones of the suit in the same order, so the game can draw it in place of the suit. Only three of the shut blades under the lid, which nobody sees, make room for eyes and lids (json: slots).
# It has its own table of 16 colours: what belongs to helmet and open wings makes room for the face, which is Reid's own (assets/cast/reid_head.bin), untouched.
SLOTS = dict(eyeL='bladeL4', eyeR='bladeL5', lids='bladeL6'); ROOM = {6: 'skin', 8: 'brow', 9: 'lips', 11: 'hair', 12: 'hair sheen', 14: 'eye white', 15: 'iris'}; MOVED = {8: 13, 9: 1}; PUPIL = 4      # colour places of the face; what lay there moves: repair to copper seam, sole to knit suit; the pupil takes the dark of the armour below
HERE = os.path.dirname(os.path.abspath(__file__))
FACE = os.environ.get('REID_HEAD') or HERE+'/../assets/cast'      # the folder with reid_head.bin and .json
def face_():
    raw = open(FACE+'/reid_head.bin', 'rb').read(); nv, ni = (int(q) for q in np.frombuffer(raw, '<u4', 2)); return np.frombuffer(raw, sf.VTX, nv, 16).copy(), np.frombuffer(raw, '<u4', ni, 16+nv*28).reshape(-1, 3), json.load(open(FACE+'/reid_head.json'))
def gaiter(F):                                                 # the collar of the knit suit goes on up and lies close round his neck, a finger's breadth over the edge where the bare neck ends, with a rolled rim
    from scipy.spatial import cKDTree
    a, _, e = face_(); k = (a['m'][:, 0] == 0) & (a['p'][:, 1] < 1.66); P, W = a['p'][k], np.zeros((int(k.sum()), len(F.bones))); near = cKDTree(P)
    for c in range(4): np.add.at(W, (np.arange(len(P)), np.array([F.B.get(b, F.B['head']) for b in e['bones']])[a['b'][k][:, c]]), a['w'][k][:, c]/255.)
    def w(v): d, j = near.query(v, 6); h = (W[j]/(d+1e-4)[..., None]).sum(1); h /= h.sum(1, keepdims=True); t = step_(v[:, 1], 1.572, 1.596)[:, None]; return h*t+F.body_w(v)*(1-t)
    top = lambda q: np.interp(np.degrees(np.arctan2(np.abs(q[..., 0]), q[..., 2]+.034)), [0, 30, 60, 90, 120, 150, 180], [1.6070, 1.6070, 1.6090, 1.6150, 1.6200, 1.6250, 1.6260]); g0 = heads.form(g=.0040, face=False, ears=.006, low=1.560); q = P[P[:, 1] < top(P)+.004]; out = float(np.clip(g0(q).max()+.0024, 0, .008)); g = lambda p: g0(p)-out; say('gaiter lies', round(1000*(.004+out), 1), 'mm off the form of the head, so that no skin comes through')
    F.add('gaiter', lambda p: np.maximum(g(p), p[..., 1]-top(p)), KNIT, (V(-.13, 1.550, -.14), V(.13, 1.640, .12)), .0028, 620, w, hard=True)
    b = np.radians(np.linspace(0, 360, 41)); D = np.stack([np.sin(b), 0*b, np.cos(b)], 1); C = V(0, 0, -.034)+D*.03; C[:, 1] = top(D*.1+V(0, 0, -.034))-.0034; Q = march(lambda p: g(p), C, D, .0008, .12); d_ = ((Q-C)*D).sum(1)[:-1]; d_ = np.maximum(d_, (np.roll(d_, 1)+d_*2+np.roll(d_, -1))/4); d_ = (np.roll(d_, 1)+d_*2+np.roll(d_, -1))/4; Q = C+D*np.append(d_, d_[0])[:, None]; F.ribbon(Q, D, np.full(41, .0072), .0026, SUIT, w, taper=False, name='gaiter')
def bare(keep=False):
    old = heads.rescue; heads.rescue = lambda F: (old(F), gaiter(F)); hidden = [f'blade{s}{i}' for s in 'LR' for i in range(2, 7)]
    F = build(keep); heads.rescue = old; H = [F.B[b] for b in hidden]; F.buf[:] = [(*q[:3], MOVED.get(q[3], q[3]) if np.ndim(q[3]) == 0 else np.vectorize(lambda m: MOVED.get(m, m))(q[3]), *q[4:]) for q in F.buf if not on_head(q) and q[4][:, H].sum() < .5]; F.id = 'blackline_bare'; sf.save(F, far=1500, skip=('scar', 'rivet', 'slot'))
    a, t, e = face_(); raw = open(f'{OUT}/{F.id}.bin', 'rb').read(); nv, ni = (int(q) for q in np.frombuffer(raw, '<u4', 2)); b = np.frombuffer(raw, sf.VTX, nv, 16); x = np.frombuffer(raw, '<u4', ni, 16+nv*28); assert not set(np.unique(b['m'][:, 0])) & set(ROOM)
    names = [q['name'] for q in e['palette']]; ink = np.array([PUPIL if n == 'pupil' else {v: k for k, v in ROOM.items()}[n] for n in names]); to = np.array([F.B[SLOTS.get(n, n)] for n in e['bones']]); a['m'][:, 0] = ink[a['m'][:, 0]]; a['b'] = to[a['b']]
    with open(f'{OUT}/{F.id}.bin', 'wb') as h: h.write(np.array([nv+len(a), ni+t.size, 28, 0], '<u4').tobytes()+b.tobytes()+a.tobytes()+x.tobytes()+(t+nv).astype('<u4').tobytes())
    pal = [{**e['palette'][names.index(ROOM[i])]} if i in ROOM else q for i, q in enumerate(F.palette)]; j = dict(mesh=F.id+'.bin', size=os.path.getsize(f'{OUT}/{F.id}.bin'), vertices=nv+len(a), triangles=(ni+t.size)//3, head=[ni, int(t.size)], slots={k: F.B[v] for k, v in SLOTS.items()}, joints=e['joints'], shut=e['shut'], palette=pal); json.dump(j, open(f'{OUT}/{F.id}.json', 'w'))
    c = f'{OUT}/cast.json'; k = json.load(open(c)); k['people'][F.id].update(palette=pal, triangles=j['triangles']); json.dump(k, open(c, 'w')); say(F.id, j['triangles'], 'triangles', j['size'], 'bytes, slots', j['slots'])
if __name__ == '__main__' and 'bare' in sys.argv: bare('keep' in sys.argv)
elif __name__ == '__main__':
    F = build('keep' in sys.argv); sf.save(F, far=1950, skip=('scar', 'rivet', 'slot'), finishes=[('Blackline', {})], moves=hn.moves()); note(F)
    if os.environ.get('POSES'): sf.poses(F, os.environ['POSES']); hn.bent(F)
