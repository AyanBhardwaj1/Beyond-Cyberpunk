"""skinlight.py : the average colour of the face as it is seen, old and new, same light and place (linear, from the finished picture)"""
import numpy as np
from PIL import Image
O='$WORK/ofaces/pw/'; f=lambda n: np.asarray(Image.open(O+n).convert('RGB'),float)/255; W,H=280,330; ids='iris chief pax sol dex juniper noor theo amara priya mateo hana elliot zara'.split(); D={}
for k in ('old','new'):
    c,m=f(f'cmp_{k}.png')[:H]**2.2,f(f'msk_{k}.png'); D[k]={}
    for i in range(m.shape[1]//W): M=m[:,i*W:(i+1)*W]; q=(M[...,0]>.8)&(M[...,1]<.2)&(M[...,2]>.8); D[k][ids[i]]=(c[:,i*W:(i+1)*W][q].mean(0),q.sum())
l=np.array([.2126,.7152,.0722])
for i,(c,n) in D['new'].items():
    o=D['old'].get(i); print(f"{i:8}", 'old',o[0].round(3) if o else '   -   ', 'new',c.round(3), f"brightness {(c@l/(o[0]@l)-1)*100:+.0f} %  red/green old {o[0][0]/o[0][1]:.2f} new {c[0]/c[1]:.2f}" if o else '', f'({n} points)')
