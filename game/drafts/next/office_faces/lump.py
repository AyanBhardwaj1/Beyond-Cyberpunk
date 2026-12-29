import sys; sys.path.insert(0,'build'); import numpy as np, head as H, hair
from cast import PEOPLE
c=PEOPLE[sys.argv[1]]; F=H.Face(**c['face']); rng=np.random.default_rng(5); sc=hair.scalp(c, **c.get('hairline',{}))
S,sol=hair.STYLES[c['style']](F,c,rng,sc); cap=sol[-1][1]; v,t,n=cap[0],cap[1],cap[2]; from scipy.spatial import cKDTree; T=cKDTree(v)
for k,s in enumerate(S):
    P=s['p'].reshape(-1,3); q=(np.abs(P[:,0]+5)<30)&(P[:,2]>25)&(P[:,1]>70); d,i=T.query(P[q]); h=((P[q]-v[i])*n[i]).sum(1); print(k,s['p'].shape,'points on the front top',q.sum(),'above the shell',(h>0).sum(), 'height quantiles', np.round(np.quantile(h,[.1,.5,.9]),1) if q.any() else '')
q=(np.abs(v[:,0]+5)<30)&(v[:,2]>25)&(v[:,1]>70); print('shell points there',q.sum(),'y',v[q,1].min().round(1),v[q,1].max().round(1),'base distance',np.round(np.quantile(F.base(v[q]),[.1,.5,.9]),1))
