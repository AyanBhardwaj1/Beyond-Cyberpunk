"""heads.py: hood and cap against strips, body and burner in the turns of his clips (pitch: + looks down), and the chains against the legs; then lengths"""
import bpy, json, sys, numpy as np
from mathutils.bvhtree import BVHTree
K='$WORK/suits/kit/parts/'
def read(f): raw=open(f,'rb').read(); nv,ni,st,_=(int(q) for q in np.frombuffer(raw,'<u4',4)); a=np.frombuffer(raw,np.uint8,nv*st,16).reshape(nv,st); return a[:,:12].copy().view('<f4').astype(float), np.frombuffer(raw,'<u4',ni,16+nv*st).reshape(-1,3).astype(int), a[:,20:24].astype(int), a[:,24:28]/255.
e=json.load(open('out/rags_soot.json')); B=e['bones']; J=np.array(e['joints'],float).reshape(-1,3); h,nk=B.index('head'),B.index('neck')
def R(p,y): a,c=np.radians(p),np.radians(y); return np.array([[np.cos(c),0,np.sin(c)],[0,1,0],[-np.sin(c),0,np.cos(c)]])@np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
def pose(d,p,y,share=.4):
    v,_,b,w=d; Rn,Rh=R(p*share,y*share),R(p*(1-share),y*(1-share)); wn=np.where(b==nk,w,0).sum(1)[:,None]; wh=np.where(b==h,w,0).sum(1)[:,None]; n=(v-J[nk])@Rn.T+J[nk]; q=((v-J[h])@Rh.T+J[h]-J[nk])@Rn.T+J[nk]; return v*(1-wn-wh)+n*wn+q*wh
H=read('out/hood_flue.bin'); cap=(H[0][H[1]][:,:,1].min(1)>1.84)
for nm,f in (('strips','out/rags_soot.bin'),('body',K+'body.bin'),('burner','out/sign_soot.bin')):
    o=read(f); row=[]
    for p,y in ((0,0),(20,0),(-20,0),(-40,0),(-46,-20),(-14,-56),(-40,30),(10,60)):
        q=pose(H,p,y); t=BVHTree.FromPolygons(pose(o,p,y).tolist(),o[1].tolist()); row.append((p,y,len(BVHTree.FromPolygons(q.tolist(),H[1][cap].tolist()).overlap(t)),len(BVHTree.FromPolygons(q.tolist(),H[1][~cap].tolist()).overlap(t))))
    print(nm,'(down, side, cap crossings, hood crossings)',row)
r=read('out/rags_soot.bin'); f=np.array([0,1.565,.08]); 
for y in np.linspace(0,.10,6): q=f+[0,y,0]; hv=np.concatenate([H[0],r[0]]); print('flame at %.0f cm: nearest corner of hood or strips %.0f mm'%(y*100,np.linalg.norm(hv-q,axis=1).min()*1000),end='; ')
print()
for i in range(1,6):
    a,b=B.index(f'rag{i}A'),B.index(f'rag{i}B'); on=(np.where((r[2]==b),r[3],0).sum(1)>.6); ends=r[0][on]; print(f'rag{i}: joint A',J[a].round(3).tolist(),'B',J[b].round(3).tolist(),'A long %.3f'%np.linalg.norm(J[b]-J[a]),'B to its longest strip %.3f, to most of them %.3f'%(J[b][1]-ends[:,1].min(),J[b][1]-np.percentile(ends[:,1],20)))
from PIL import Image, ImageDraw
w=read('out/soot_worn.bin'); P=np.array(list(json.load(open('p_soot.json')).values())[1]).reshape(-1,4,4).transpose(0,2,1); im=Image.new('L',(1500,620),255); d=ImageDraw.Draw(im); run=np.einsum('nij,nj->ni',(P[w[2]]*w[3][...,None,None]).sum(1)[:,:3,:3],w[0])+(P[w[2]]*w[3][...,None,None]).sum(1)[:,:3,3]
for k,(v,yaw) in enumerate(((w[0],0),(w[0],40),(w[0],90),(run,90))):
    q=v@R(0,yaw).T; x=190+k*370+q[:,0]*290; y=590-q[:,1]*290
    for t in w[1]: d.polygon([(x[i],y[i]) for i in t],fill=0)
im.save('pics/outline.png')
