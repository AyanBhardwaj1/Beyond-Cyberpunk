import sys, json; sys.path.insert(0,'$WORK/ofaces'); import binview as b, numpy as np
N={0:'skin',1:'cloth',2:'hair',3:'eye',4:'pants',5:'shoe',6:'mouth',7:'chair',8:'frame',9:'gear?',10:'hand',12:'lock',15:'cap',16:'cup'}
for i in sys.argv[1:]:
    m,a,I,P,im=b.load(i); t=np.bincount(a['m'][I[:,0]],minlength=17); v=np.bincount(a['m'],minlength=17); print(i, len(a), 'verts', len(I), 'tris wide', m['wide'], {N.get(k,k):(int(v[k]),int(t[k])) for k in range(17) if v[k]})
