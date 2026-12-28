"""Where armour stands through a cape (seen from behind) or cuts into a folded wing, at rest: python wear_test.py <part for the back> <other part> ...
Looks in CAST_OUT first, then in KIT_PARTS (folder with the finished parts). The mount of a wing lies on the armour by design, so a few crossing triangles there are right."""
import bpy, os, sys, numpy as np
from mathutils.bvhtree import BVHTree; from mathutils import Vector
K=os.path.join(os.environ['KIT_PARTS'], ''); O=os.path.join(os.environ.get('CAST_OUT') or os.environ['KIT_PARTS'], '')
def read(f): raw=open(f,'rb').read(); nv,ni,st,_=(int(q) for q in np.frombuffer(raw,'<u4',4)); a=np.frombuffer(raw,np.uint8,nv*st,16).reshape(nv,st); return a[:,:12].copy().view('<f4').astype(float), np.frombuffer(raw,'<u4',ni,16+nv*st).reshape(-1,3).astype(int)
p=read((O if os.path.exists(O+sys.argv[1]+'.bin') else K)+sys.argv[1]+'.bin'); tp=BVHTree.FromPolygons(p[0].tolist(),p[1].tolist()); lo,hi=p[0].min(0),p[0].max(0)
for nm in sys.argv[2:]:
    B=read(K+nm+'.bin'); tb=BVHTree.FromPolygons(B[0].tolist(),B[1].tolist()); out=[]
    for x in np.arange(lo[0]+.01,hi[0]-.01,.01):
        for y in np.arange(max(lo[1],.7),hi[1]-.01,.01):
            r=tp.ray_cast(Vector((x,y,-.6)),Vector((0,0,1)),.60); q=tb.ray_cast(Vector((x,y,-.6)),Vector((0,0,1)),.60)
            if r[0] is not None and q[0] is not None and q[3]<r[3]-.0005 and r[3]-q[3]<.08: out.append((x,y,(r[3]-q[3])*1000))
    o=np.array(out) if out else np.zeros((0,3)); cut=len(tp.overlap(tb)); print(sys.argv[1],'x',nm,'| spots 1 cm apart where the armour stands behind it:',len(o),'' if not len(o) else 'worst %.0f mm at x %.2f y %.2f, x %.2f..%.2f y %.2f..%.2f'%(o[:,2].max(),*o[o[:,2].argmax()][:2],np.abs(o[:,0]).min(),np.abs(o[:,0]).max(),o[:,1].min(),o[:,1].max()),'| crossing triangles',cut)
