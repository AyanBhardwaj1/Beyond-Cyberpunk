"""skin.py <figures.js in> <out>: pores, uneven colour, beard, brows and soft hairline on skin. Reads two bytes of a point that are 0 on every older mesh"""
import sys; s = open(sys.argv[1]).read()
def r(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
r("-N*dot(vec3(P.x*1.5,-.55,-1.),N)):vec3(0.);gl_Position", "-N*dot(vec3(P.x*1.5,-.55,-1.),N)):vec3(float(M.z)/255.,0.,0.);gl_Position")
r("if(kind==11)alb=mix(alb,g.rgb,clamp(part,0.,1.));\n", """if(kind==11)alb=mix(alb,g.rgb,clamp(part,0.,1.));
// skin: uneven in colour, with pores from near. part: up to .5 a day of beard, above it hair (brows, the edge of the hair); strand.x: how red. Single hairs only while the eye can tell them apart, a soft tone from further away
#ifdef FINE
vec2 sq=vec2(0.);if(kind==1){vec3 b=abs(rn);sq=b.x>b.y&&b.x>b.z?rp.zy:b.y>b.z?rp.xz:rp.xy;float big=wave(sq*95.+7.),mid=wave(sq*420.),clo=smoothstep(.0011,.0004,fw),po=0.;if(clo>0.){po=wave(sq*1350.);po*=po;}alb*=(1.+(big-.5)*vec3(-.10,-.24,-.22)+(mid-.5)*vec3(.05,.10,.10))*(1.-.20*clo*po);rough=clamp(rough+.14*(mid-.5)+clo*.22*(po-.3),.2,1.);}
#endif
if(kind==1&&part+strand.x>0.){float be=smoothstep(.02,.50,part),bw=smoothstep(.50,.97,part),k=0.,one=0.;
#ifdef FINE
k=smoothstep(.00075,.0003,fw);if(k>0.&&part>.02){float h=wave(vec2((abs(sq.x)*.92+sq.y*.38)*300.,(sq.y*.92-abs(sq.x)*.38)*3300.));bw=mix(bw,smoothstep(h-.27,h+.27,bw*1.16)*smoothstep(.02,.16,bw),.72*k);vec2 c=(sq+vec2(.77,.31))*vec2(1050.,430.);c.y+=7.*hash(vec2(floor(c.x),3.));vec2 i=floor(c),e=c-i-.5;float u=hash(i),v=hash(i+17.),l=hash(i+31.);one=smoothstep(.17,.05,abs(e.x+(u-.5)*.62+e.y*(v-.5)*1.5))*smoothstep(.18+.27*l,.02+.27*l,abs(e.y+(u-.5)*.24))*step(v*.95+.03,be)*step(.22,fract(l*7.));}
#endif
alb*=(1.+strand.x*vec3(.05,-.15,-.17))*(1.-be*vec3(.39,.38,.32)*(1.-.45*k))*(1.-.62*k*one)*mix(vec3(1.),vec3(.069,.066,.053),bw);rough=mix(min(rough+.2*strand.x,1.),1.,bw);}
""")
r("if(kind==7)str=wave(vec2(atan(rp.x,rp.z+.02)*46.,rp.y*9.))-.5;", "if(kind==7){str=wave(vec2(atan(rp.x,rp.z+.02)*46.,rp.y*9.))-.5;alb*=1.+.44*str;}")
r("Others ignore it.", "Others ignore it, except skin: there it is beard and hair, and the third byte is redness (tools/hero_hair.py, paint).")
open(sys.argv[2], 'w').write(s)
