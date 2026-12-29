"""shade.py <in people.js> <out people.js>: my exact changes to the eye, skin and hair branches of the fragment shader."""
import sys
R = [
# eyes: warmer, darker white, shaded under the curve of the upper lid and into the corners
("vec3 sc=mix(vec3(.47,.462,.455),vec3(.58,.40,.36),smoothstep(.80,1.1,lat)*.7);sc=mix(sc,vec3(.52,.20,.16),vein*.30);sc*=vec3(.94,1.,1.10)*(1.-pal[3].w);",
 "vec3 sc=mix(vec3(.385,.365,.352),vec3(.40,.24,.21),smoothstep(.62,1.05,lat)*.75);sc=mix(sc,vec3(.42,.17,.14),vein*.22);sc*=1.-pal[3].w;"),
("float ly=H.y-eyeC.y,lid=mix(4.6,-3.8,clamp(face.w,0.,1.)),s=smoothstep(lid+1.2,lid-5.2,ly);ao=mix(.32,1.,s)*mix(1.,.5,smoothstep(9.5,15.,abs(EL.x)));",
 "float ly=H.y-eyeC.y,lx=(abs(H.x)-eyeC.x)/14.8,lid=mix(4.7*pow(max(1.-lx*lx,1e-5),.7),-3.8,clamp(face.w,0.,1.)),s=smoothstep(lid+.6,lid-4.4,ly);ao=mix(.16,1.,s)*mix(1.,.42,smoothstep(7.,14.5,abs(EL.x)));"),
# grey hairs: mixed in softly, not as white wires
("else if(r>1.-pc.w)alb=vec3(.25,.24,.23)*(.6+.6*h1(id+9.));", "else if(r>1.-pc.w*.7)alb=mix(alb,vec3(.25,.24,.23)*(.6+.6*h1(id+9.)),.16);"),
# skin: pores only where a pixel is finer than they are, so a cheek stays smooth from a few steps away
("float pk=close*(1.-smoothstep(.62,.9,gl));q+=", "float px=max(length(u1),length(u2))*50.,pk=close*(1.-smoothstep(.62,.9,gl))*smoothstep(.34,.07,px);q*=mix(.35,1.,smoothstep(.55,.12,px));q+="),
("gl*=mix(1.,.55+.55*po.b,close);", "gl*=mix(1.,.55+.55*po.b,pk);"),
# hair cap: its edge travels on its own; the length of an averaged direction collapses where hair parts or curls, which cut holes
("EL*=.05+max(aL,0.);}", "U=vec2(max(aL,0.),0.);}"),
("float eg=length(EL)-.05;", "float eg=U.x;"),
# skin: a soft light from the other side, so no half of a face falls into brown shadow
(" c+=alb*SUNC*sun*thin*vec3(.42,.12,.07)", " vec3 fl=normalize(v*.80-side*.72+vec3(0.,.10,0.));c+=alb*KEYC*vec3(.20,.180,.165)*clamp((vec3(dot(nr,fl))+vec3(.55,.42,.36))/vec3(1.55,1.42,1.36),0.,1.)*mix(.4,1.,ao);c+=alb*SUNC*sun*thin*vec3(.42,.12,.07)"),
]
s = open(sys.argv[1]).read()
for a, b in R:
    if s.count(a) != 1: print('NOT FOUND ONCE', s.count(a), a[:70]); continue
    s = s.replace(a, b)
open(sys.argv[2], 'w').write(s)
