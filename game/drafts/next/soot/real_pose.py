"""real_pose.py <frames.json> <pose> ...: poses for pictures straight from the recorded frames, strips included, set down in the middle"""
import json, sys, numpy as np
e=json.load(open('out/soot_worn.json')); B,P,J=e['bones'],e['parents'],np.array(e['joints'],float).reshape(-1,3); s=json.load(open(sys.argv[1]))['shots']; out={}
for k in sys.argv[2:]:
    q=s[k]; m={n:np.array(x).reshape(4,4).T for n,x in q['m'].items()}; G=[]
    h=(m['hips']@np.append(J[B.index('hips')],1))[:3]; far=np.linalg.norm(h)>3; o=np.array(q['p']) if far else np.zeros(3); y=q['yaw'] if far else 0; c,t=np.cos(-y),np.sin(-y); F=np.eye(4); F[:3,:3]=[[c,0,t],[0,1,0],[-t,0,c]]; F[:3,3]=-F[:3,:3]@o
    for i,b in enumerate(B): G.append(F@m[b] if b in m else G[P[i]])
    print(k,q['state'],'hips',np.round((F@np.append(h,1))[:3],2),'missing',[b for b in B if b not in m]); out['soot_worn.'+k]=np.round(np.array(G).transpose(0,2,1),5).ravel().tolist()
json.dump(out,open('p_real.json','w'))
