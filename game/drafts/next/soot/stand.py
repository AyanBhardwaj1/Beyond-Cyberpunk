import json,sys,numpy as np
e=json.load(open('out/rags_soot.json')); J=dict(zip(e['bones'],np.array(e['joints'],float).reshape(-1,3))); s=json.load(open(sys.argv[1]))['shots']; U=lambda q:q/np.linalg.norm(q)
for k in sys.argv[2:]:
    m={n:np.array(x).reshape(4,4).T for n,x in s[k]['m'].items()}; h=np.linalg.inv(m['hips'])[:3,:3]; row=[]
    for i in range(1,6): d=U(J[f'rag{i}B']-J[f'rag{i}A']); row.append('%4d/%4d'%tuple(np.degrees(np.arcsin(np.clip((h@m[f'rag{i}{p}'][:3,:3]@d)[1],-1,1))) for p in 'AB'))
    print('%-7s'%k,s[k]['state'],'y %.1f v %.0f'%(s[k]['p'][1],s[k]['v'][1]),'body up %.2f'%m['hips'][1,1],'in body frame:',' '.join(row))
