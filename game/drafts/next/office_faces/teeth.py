import sys; sys.path[:0]=['$WORK/ofaces']
import binview as b, numpy as np, os
b.D=b.os.environ['OUT']; ld=b.load
def only(id):
    m,a,I,P,im=ld(id); mt=a['m'][I[:,0]]; T=a['c'][I[:,0]]/255.; k=(mt==11)&(T>float(os.environ.get('TMIN','.6')))&(T<1.01); return m,a,I[k],P,im
b.load=only
R=[b.frame('iris',y,.16,1.187,.36,420,300) for y in (0,.5,1.)]
from PIL import Image; Image.fromarray(np.concatenate(R,1)).save('teeth.png')
m,a,I,P,im=only('iris'); q=P[I].reshape(-1,3); print(len(I), q.min(0), q.max(0))
