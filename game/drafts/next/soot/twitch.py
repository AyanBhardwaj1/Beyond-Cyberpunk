import json,sys,numpy as np
for f in sys.argv[1:]:
    s=json.load(open(f))['shots']
    for g in ('run','idle','fall','jump'):
        d=[]; ks=[k for k in s if k.startswith(g)]
        for a,b in zip(ks,ks[1:]):
            q=[]
            for k in (a,b): m={n:np.array(x).reshape(4,4).T for n,x in s[k]['m'].items()}; q.append([np.linalg.inv(m['hips'])[:3,:3]@m[f'rag{i}{p}'][:3,:3] for i in range(1,6) for p in 'AB'])
            for x,y in zip(*q): d.append(np.degrees(np.arccos(np.clip((np.trace(x.T@y)-1)/2,-1,1))))
        print(f,g,'turn per frame median %.0f, 90 %% %.0f, max %.0f degrees'%(np.median(d),np.percentile(d,90),max(d)))
