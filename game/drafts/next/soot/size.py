import struct,sys
K='$WORK/suits/kit/parts/'; t=0; n=f=0
for p,d in (('body',K),('boots_soft',K),('hood_flue','out/'),('rags_soot','out/'),('sign_soot','out/')):
    for s in ('','_far'):
        v,i=struct.unpack('<2I',open(d+p+s+'.bin','rb').read(8)); t+=v*28+i*4; n+=i//3*(s==''); f+=i//3*(s!='')
print('whole suit: near',n,'far',f,'bytes',t+16)
