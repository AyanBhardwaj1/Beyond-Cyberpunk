"""rags_pose.py <foot.json> <pose> ...: poses for pictures; the chains hang as parts/cloth.js would let them: by their weight, held off the legs, trailing at speed"""
import json, sys, numpy as np
O='out/'; e=json.load(open(O+'soot_worn.json')); B,P,J=e['bones'],e['parents'],np.array(e['joints'],float).reshape(-1,3); s=json.load(open(sys.argv[1]))['shots']; out={}; TIP=.30; unit=lambda v: v/np.linalg.norm(v)
def between(a,b):
    a,b=unit(a),unit(b); x=np.cross(a,b); n=np.linalg.norm(x)
    if n<1e-9: return np.eye(3)
    x/=n; t=np.arctan2(n,a@b); K=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
for k in sys.argv[2:]:
    m={n:np.array(x).reshape(4,4).T for n,x in s[k]['m'].items()}; G=[]; trail=.55 if k.startswith('run') else .12 if k.startswith('walk') else 0.
    legs=[(m[b]@np.append(J[B.index(b)],1))[:3] for b in ('shinL','shinR','footL','footR')]
    for i,b in enumerate(B):
        if not b.startswith('rag'): G.append(m[b] if b in m else G[P[i]]); continue
        M=G[P[i]]; p=(M@np.append(J[i],1))[:3]; end=J[B.index(b[:-1]+'B')] if b[-1]=='A' else J[i]+unit(J[i]-J[P[i]])*TIP; L=np.linalg.norm(end-J[i]); d0=M[:3,:3]@(end-J[i])/L; q=p+unit(.45*d0+.55*np.array([0,-1.,0])+np.array([0,.12,-1])*trail)*L
        for _ in range(12):
            for l in legs:
                g=q-l; n=np.linalg.norm(g)
                if n<.15: q=q+g/n*(.15-n)
            q=p+unit(q-p)*L
        R=between(M[:3,:3]@(end-J[i]),q-p)@M[:3,:3]; T=np.eye(4); T[:3,:3]=R; T[:3,3]=p-R@J[i]; G.append(T)
    out['soot_worn.'+k]=np.round(np.array(G).transpose(0,2,1),5).ravel().tolist()
json.dump(out,open('p_soot.json','w')); print(list(out))
