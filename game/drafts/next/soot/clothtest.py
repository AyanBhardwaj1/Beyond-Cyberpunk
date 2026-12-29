"""clothtest.py <frames.json> [stiff]: the strips on the chains against his legs and boots, mesh against mesh, and how deep; `stiff`: chains held at rest, as a control"""
import bpy, json, re, sys, numpy as np
from mathutils.bvhtree import BVHTree; from mathutils import Vector
K='$WORK/suits/kit/parts/'
def read(f): raw=open(f,'rb').read(); nv,ni,st,_=(int(q) for q in np.frombuffer(raw,'<u4',4)); a=np.frombuffer(raw,np.uint8,nv*st,16).reshape(nv,st); return a[:,:12].copy().view('<f4').astype(float), np.frombuffer(raw,'<u4',ni,16+nv*st).reshape(-1,3).astype(int), a[:,20:24].astype(int), a[:,24:28]/255., a[:,16].astype(int)
e=json.load(open('out/rags_soot.json')); B,P,J=e['bones'],e['parents'],np.array(e['joints'],float).reshape(-1,3); R=read('out/rags_soot.bin'); shots=json.load(open(sys.argv[1]))['shots']; stiff='stiff' in sys.argv
own=np.where(R[2]>=48,R[3],0).sum(1); rt=R[1][(own[R[1]]>.5).all(1)]; chain=np.array([int(B[q][3]) if q>=48 else 0 for q in range(len(B))])[R[2][rt[:,0]][np.arange(len(rt)),R[3][rt[:,0]].argmax(1)]]
legs=[]; off=0
for f in ('body','boots_soft'):
    b=read(K+f+'.bin'); lim=[i for i,n in enumerate(B[:48]) if re.match(r'(thigh|shin|foot|toe|knee|leg|calf)',n)]; w=np.where(np.isin(b[2],lim),b[3],0).sum(1); legs.append((b,b[1][(w[b[1]]>.6).all(1)]))
def bones(m):
    G=[]
    for i,n in enumerate(B): G.append(m[n] if n in m and not (stiff and i>=48) else G[P[i]])
    return np.array(G)
def move(G,d): return np.einsum('nij,nj->ni',(G[d[2]]*d[3][...,None,None]).sum(1)[:,:3,:3],d[0])+(G[d[2]]*d[3][...,None,None]).sum(1)[:,:3,3]
if __name__=='__main__':
    sums={}
    print('legs',sum(len(t) for _,t in legs),'strips',len(rt),[n for n in B[:48] if n in [B[i] for i in lim]])
    for k,s in shots.items():
        G=bones({n:np.array(x).reshape(4,4).T for n,x in s['m'].items()}); x=move(G,R); t=BVHTree.FromPolygons(x.tolist(),rt.tolist()); hit=set(); deep=0
        for d,lt in legs:
            y=move(G,d); q=BVHTree.FromPolygons(y.tolist(),lt.tolist()); pairs=t.overlap(q); hit|={a for a,_ in pairs}
            for i in np.unique(rt[list({a for a,_ in pairs})]) if pairs else ():
                h=q.find_nearest(Vector(x[i])); 
                if h[0] is not None and (Vector(x[i])-h[0]).dot(h[1])<0: deep=max(deep,h[3])
        g=re.match(r'[a-z]+',k)[0]; r=sums.setdefault(g,[0,0,0,{},'']); r[0]+=1; r[1]+=bool(hit); 
        if deep>r[2]: r[2]=deep; r[4]=k
        for c in chain[list(hit)] if hit else (): r[3][int(c)]=r[3].get(int(c),0)+1
    for g,r in sums.items(): print(f'{g}: {r[1]} of {r[0]} frames cross, deepest {r[2]*1000:.0f} mm {r[4]}, by chain {dict(sorted(r[3].items()))}')
    if 'each' in sys.argv:
        for k,s in shots.items():
            if not re.match('jump|dash|run',k): continue
            G=bones({n:np.array(x).reshape(4,4).T for n,x in s['m'].items()}); x=move(G,R); t=BVHTree.FromPolygons(x.tolist(),rt.tolist()); out=[]
            for d,lt in legs:
                pr=t.overlap(BVHTree.FromPolygons(move(G,d).tolist(),lt.tolist()))
                if pr: b=np.array([d[2][lt[j]][0][d[3][lt[j]][0].argmax()] for _,j in pr]); y=np.array([x[rt[i]].mean(0) for i,_ in pr]); out.append(({B[q]:int((b==q).sum()) for q in np.unique(b)}, 'chain',sorted(set(chain[[i for i,_ in pr]].tolist())),'rest height',np.round([R[0][rt[i]][:,1].min() for i,_ in pr],2).min()))
            if out: print(k,s['state'],out)
