"""masks.py : fs12m and fsm = the two lab apps, but the skin of the face is drawn magenta and the rest black"""
import os, shutil
S='$WORK/ofaces/'
for a,b in (('fs12','fs12m'),('fs','fsm')):
    shutil.rmtree(S+b,ignore_errors=True); shutil.copytree(S+a,S+b,symlinks=True); p=S+b+'/app/office/people.js'; L=open(p).read().split('\n'); n=[i for i,l in enumerate(L) if l.startswith('const FS =')][0]
    for i in range(n,len(L)): L[i]=L[i].replace('o=vec4(c,1.);','o=M==0?vec4(9.,0.,9.,1.):vec4(0.,0.,0.,1.);').replace('o=vec4(c,strand>.5','o=vec4(vec3(0.),strand>.5')
    open(p,'w').write('\n'.join(L)); print(b,'ready')
