"""How far a head with mask_dial may turn: crossings of the disc with body, chest and shoulders, for three shares the neck takes of the turn. python mask_test.py [down side]   (degrees; without them a row of cases)
KIT_PARTS: folder with the finished parts, CAST_OUT: where the mask was written. Exit code 1 if a given pair crosses while the neck takes a third or more."""
import bpy, json, os, sys, numpy as np
from mathutils.bvhtree import BVHTree
K=os.path.join(os.environ['KIT_PARTS'], ''); O=os.path.join(os.environ['CAST_OUT'], '')
def read(f): raw=open(f,'rb').read(); nv,ni,st,_=(int(q) for q in np.frombuffer(raw,'<u4',4)); a=np.frombuffer(raw,np.uint8,nv*st,16).reshape(nv,st); return a[:,:12].copy().view('<f4').astype(float), np.frombuffer(raw,'<u4',ni,16+nv*st).reshape(-1,3).astype(int), a[:,20:24].astype(int), a[:,24:28]/255.
e=json.load(open(O+'mask_dial.json')); B=e['bones']; J=np.array(e['joints'],float).reshape(-1,3); h,nk=B.index('head'),B.index('neck')
def R(p,y): a,c=np.radians(p),np.radians(y); return np.array([[np.cos(c),0,np.sin(c)],[0,1,0],[-np.sin(c),0,np.cos(c)]])@np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
def pose(v,b,w,Rn,Rh):
    wn=np.where(b==nk,w,0).sum(1)[:,None]; wh=np.where((b==h)|(b>=48),w,0).sum(1)[:,None]; n=(v-J[nk])@Rn.T+J[nk]; q=((v-J[h])@Rh.T+J[h]-J[nk])@Rn.T+J[nk]; return v*(1-wn-wh)+n*wn+q*wh
D=read(O+'mask_dial.bin'); disc=(D[0][D[1]][:,:,2].min(1)>.088)|(np.isin(D[2][D[1][:,0],0],[48]))
ask=[float(q) for q in sys.argv[1:3]]; cases=[(ask[0],ask[1]),(ask[0],-ask[1])] if len(ask)==2 else [(0,0),(10,0),(18,0),(25,0),(18,30),(18,60),(18,-60),(0,60)]; bad=0
for share in (0,.35,.5):
    for nm in ('body','chest_heavy','shoulders_light'):
        o=read(K+nm+'.bin'); out=[]
        for p,y in cases:
            Rn,Rh=R(p*share,y*share),R(p*(1-share),y*(1-share)); a=BVHTree.FromPolygons(pose(D[0],D[2],D[3],Rn,Rh).tolist(),D[1][disc].tolist()); b=BVHTree.FromPolygons(pose(o[0],o[2],o[3],Rn,Rh).tolist(),o[1].tolist()); out.append((p,y,len(a.overlap(b))))
        print('neck takes',share,nm,'(down, side, crossing pairs of disc triangles)',out); bad+=share>0 and any(q[2] for q in out)
sys.exit(1 if len(ask)==2 and bad else 0)
