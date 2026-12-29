from clothtest import *
b=json.load(open(K+'body.json')); J=dict(zip(b['bones'],np.array(b['joints'],float).reshape(-1,3)))
for n in ('legL','shinL','footL'): print(n,J[n].round(3))
for (a,c) in (('legL','shinL'),('shinL','footL')):
    V=np.concatenate([d[0][np.unique(t)] for d,t in legs]); V=V[V[:,0]>0]; A,C=J[a],J[c]; u=(C-A)/np.linalg.norm(C-A); s=(V-A)@u/np.linalg.norm(C-A); g=V-A-((V-A)@u)[:,None]*u; r=np.linalg.norm(g,axis=1)
    for lo,hi in ((0,.25),(.25,.5),(.5,.75),(.75,1.)): i=(s>=lo)&(s<hi); o=i&(g[:,0]>.6*r); z=i&(g[:,2]<-.6*r); print(a,lo,hi,'all 50/90/100 %',np.percentile(r[i],(50,90,100)).round(3),'outside',np.percentile(r[o],(50,100)).round(3) if o.any() else '','behind',np.percentile(r[z],(50,100)).round(3) if z.any() else '')
