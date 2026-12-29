"""recast.py : writes the seven tones of office 12 and the individual bones into build/cast.py (from keep1/cast.py)"""
import re
S='$WORK/ofaces/'; s=open(S+'keep1/cast.py').read()
old=dict(iris=(.430,.226,.168),dex=(.094,.039,.020),noor=(.356,.161,.087),sol=(.295,.129,.067),juniper=(.513,.264,.202),pax=(.417,.212,.139),chief=(.202,.085,.046))
new=dict(iris=(.483,.291,.220),dex=(.114,.051,.029),noor=(.407,.225,.144),sol=(.338,.175,.106),juniper=(.534,.322,.254),pax=(.465,.282,.196),chief=(.227,.109,.066))
face=dict(
 iris="dict(W, fem=.92, width=.965, height=1.03, length=1.01, cheekout=3.2, cheek=.2, hollow=3.4, jaw=-2.2, chinw=-1.8, chindrop=2.2, nose=2.6, nosel=2.6, nosew=.86, hump=1.9, tip=-.4, ipd=31., eyeh=.95, hood=.75, bag=.45, fold=.65, upper=.72, lower=.82, mouthw=25.8)",
 dex="dict(M, width=.985, height=1.03, cheekout=3., hollow=1.2, jaw=-.5, chinw=.6, chindrop=2., nose=-1., nosel=1., nosew=1.36, bridge=-2.6, bridgew=1.2, tipr=1.16, upper=1.50, lower=1.32, lipz=1.18, mouthw=28.6, brow=-.6, ipd=33., eyeh=1.04, eyew=1.05, tilt=2.4)",
 noor="dict(W, width=.97, cheekout=1.2, full=.2, nose=3.4, hump=2.4, nosel=2.2, nosew=1.02, bridge=2.2, tip=-1., upper=.94, lower=1.2, mouthw=23.8, eyeh=1.16, eyew=1.12, tilt=2.8, ipd=31.2, jaw=-3., chinw=-1.8, chindrop=1.6)",
 sol="dict(M, width=1.07, jaw=5.6, jawdrop=1., full=3.4, cheek=2.2, nosew=1.26, nose=1.8, nosel=1.2, tipr=1.16, hump=1.6, eyeh=.92, hood=.55, bag=.45, fold=.3, neck=1.14, chinw=3.4, mouthw=28., ipd=32.8, browdrop=1.2)",
 juniper="dict(W, width=1.045, height=.975, length=.985, full=4.2, cheek=3., nose=-3., nosel=-2.8, nosew=1.04, tip=2.4, tipr=1.08, bridge=-2., eyeh=1.17, eyew=1.09, tilt=.4, ipd=33., upper=1.02, lower=1.16, mouthw=24., chin=-1., chinw=1., chindrop=-3.8, jaw=-1., corner=3.)",
 pax="dict(M, width=1.05, cheekout=4., brow=-2.4, bridge=-4., nose=-2.6, nosel=-1.2, nosew=1.10, epi=.9, crease=.5, creasey=-1.2, orbit=2.6, eyeh=.93, tilt=3.4, full=1.6, jaw=-.4, chinw=-1.4, chindrop=-1.4, mouthw=24.2, upper=1.10, lower=1.12, ipd=32.8)",
 chief="dict(W, fem=.88, width=1.025, height=.98, cheekout=4.4, cheek=1., hollow=2.6, jaw=3.8, chinw=2.8, chindrop=.6, nose=.4, nosel=.6, nosew=1.30, bridge=-.6, hump=.8, tipr=1.10, upper=1.24, lower=1.16, lipz=1.06, mouthw=28.2, tilt=2., hood=.45, bag=.35, fold=.45, eyeh=1.)",
 amara="dict(W, width=1.0, height=1.05, cheekout=1.4, full=1.8, cheek=3., nose=-2.6, nosel=-2.2, nosew=1.30, bridge=-3., bridgew=1.16, tipr=1.1, tip=1.4, upper=1.48, lower=1.34, lipz=1.18, eyeh=1.21, eyew=1.11, tilt=3., ipd=33.4, mouthw=24.8, jaw=-3.8, chinw=-2.8, chindrop=-1.4)",
 theo="dict(M, width=.958, height=1.03, length=1.02, jaw=2.4, jawdrop=1.5, cheekout=-.4, nose=2.6, nosel=2.8, nosew=.92, hump=1., hollow=2., eyeh=.94, ipd=30.6, orbit=-1.4, chinw=4., chindrop=4., upper=.78, lower=.93, brow=1.5, browdrop=.6, mouthw=26.6)",
 priya="dict(W, height=.99, cheekout=1., full=2.6, cheek=1.6, nosew=1.10, nose=1., nosel=.6, hump=.9, tipr=1.06, eyeh=1.22, eyew=1.13, tilt=1.6, ipd=32., upper=1.16, lower=1.26, mouthw=25.6, chinw=-2., chindrop=-1.8, jaw=-2.4)",
 mateo="dict(M, width=1.01, height=1.01, jaw=3.4, chinw=1.2, chindrop=2.4, cheekout=2.6, hollow=1.4, nosew=1.10, nose=2.8, nosel=1.8, hump=2.2, tip=-1.2, eyeh=.94, hood=.35, bag=.45, fold=.45, tilt=.6, ipd=31.2, upper=.92, lower=1.14, mouthw=27.6, brow=.6)",
 hana="dict(W, width=1.03, full=2.2, cheek=2., cheekout=2.2, bridge=-3.8, nose=-2.8, nosel=-1.6, nosew=1.02, epi=.9, crease=.5, creasey=-1., orbit=2.4, eyeh=1.02, eyew=1.06, tilt=3., ipd=32.9, chinw=-2.4, jaw=-3., mouthw=22.8, upper=1.14, lower=1.10, tip=1.2, chindrop=-2.6)",
 elliot="dict(M, width=.965, height=1.045, length=1.02, hollow=3.2, cheekout=2.2, temple=-1.6, nose=2.8, hump=1.8, nosel=3.8, nosew=1.06, tipr=1.08, eyeh=.92, hood=.7, bag=.55, fold=.65, upper=.70, lower=.85, chinw=1., chindrop=1.6, jaw=-1.8, ipd=31., mouthw=27.)",
 zara="dict(W, width=.985, cheekout=4.6, cheek=.6, hollow=2., jaw=-3., chinw=-1., chindrop=.8, nose=1.8, hump=1.4, nosel=1., nosew=.92, bridge=1.4, eyeh=1.08, eyew=1.14, tilt=4., ipd=31.6, upper=1.08, lower=1.10, mouthw=25.8)")
brow=dict(iris="dict(y=.2, th=3.1, arch=1.9, ink=.55, hairs=1.4)", dex="dict(th=4.4, arch=1.6)", noor="dict(th=4.1, arch=1.9, slope=1.4)", sol="dict(th=5.5, arch=1.0, y=-.8, slope=1.2)", juniper="dict(th=3.0, arch=2.3, y=.9, slope=1.0, ink=.36)", pax="dict(th=4.3, arch=.8, slope=1.8)", chief="dict(th=3.5, arch=2.6)", amara="dict(th=3.3, arch=2.2, y=.6)", theo="dict(th=4.5, arch=1.0, y=-.4, slope=1.0, ink=.34)", priya="dict(th=3.9, arch=2.3)", mateo="dict(th=4.9, arch=1.7)", hana="dict(th=3.4, arch=1.2)", elliot="dict(th=4.8, arch=1.4)", zara="dict(th=3.8, arch=2.6)")
age=dict(iris=.85, chief=.6, sol=.5, mateo=.6, elliot=.9)
def block(i): a=s.index(f"    '{i}': dict("); b=s.find("\n    '", a+5); return a, (b if b>0 else len(s))
def swap(t, key):                                              # the end of `key=dict(...)` with its brackets
    a=t.index(key+'=dict('); k=a+len(key)+6; n=1
    while n: n+=(t[k]=='(')-(t[k]==')'); k+=1
    return a,k
for i in brow:
    a,b=block(i); t=s[a:b]
    if i in face: x,y=swap(t,'face'); t=t[:x]+'face='+face[i]+t[y:]
    x,y=swap(t,'brow') if 'brow=dict(' in t else (0,0); t=t[:x]+'brow='+brow[i]+t[y:]
    if i in old: m=re.search(r'tone=\(([^)]*)\)',t); c=[float(q) for q in m[1].split(',')]; c=[round(q*o/n,4) for q,o,n in zip(c,old[i],new[i])]; t=t[:m.start()]+f'tone=({c[0]}, {c[1]}, {c[2]})'+t[m.end():]; print(i,'tone',c)
    if i in age: t=re.sub(r'age=[\d.]+',f'age={age[i]}',t,count=1)
    s=s[:a]+t+s[b:]
def once(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
once("hairopt=dict(part=17., top=13., end=-88., ys=(30, -30, -80), rx=(79, 84, 79), rz=(92, 92, 82), open=(30, 22, 12), wave=.8, wl=95.,","hairopt=dict(part=17., top=19., lift=6., end=-90., ys=(30, -30, -80), rx=(86, 95, 90), rz=(97, 99, 90), open=(30, 20, 8), wave=1.6, wl=90.,")
once("'dex': dict(size=1.045, build=1.02, style='locs',","'dex': dict(size=1.045, build=1.02, style='locs', band=1,")
once("tone=(.60, .405, .32), red=1.05, age=.2","tone=(.555, .345, .262), red=1.0, age=.2")
once("'noor': dict(size=1.045, build=.98, style='braid',","'noor': dict(size=1.045, build=.98, far=2800, style='braid',")
once('lip=(.33, .125, .10)','lip=(.272, .100, .074)')
once('browc=(.19, .17, .16)','browc=(.115, .10, .092)')
for x, y in (('tone=(.31, .172, .105)', 'tone=(.285, .142, .078)'), ('tone=(.455, .275, .18)', 'tone=(.40, .205, .118)'), ('tone=(.61, .42, .325)', 'tone=(.545, .335, .24)'), ('tone=(.57, .375, .295)', 'tone=(.50, .295, .222)'), ('tone=(.53, .335, .235)', 'tone=(.455, .245, .155)')): once(x, y)
open(S+'build/cast.py','w').write(s)
