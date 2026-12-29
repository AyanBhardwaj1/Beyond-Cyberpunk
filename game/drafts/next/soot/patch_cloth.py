import sys, os
R=sys.argv[1]; p=R+'/src/suits/parts/cloth.js'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]); s=s.replace(a,b)
r("//   K.on()  after the suit was put on","//   o.legs: keeps every piece this far (m) from thighs and shins (a chain may bring its own as `leg`: less where it lies flat on the outside), not only its end from knees and feet; for chains that hang round his legs like a coat. It gives way outwards, the way the chain hangs from him, so it never jumps through a leg\n//   o.sky: how far an end may stand above its joint in the air, along his own body, as a share of the length. Below 0 it hangs heavily however he falls, the second piece 1.6 times as deep as the first; when he dives it trails along his legs; without it only the world counts, .75\n//   K.on()  after the suit was put on")
r("const LEGS = ['shinL', 'shinR', 'footL', 'footR']","const LINES = [0, 1, 3, 4], LIMBS = ['legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'], THICK = [.106, .080, .062, .106, .080, .062], LEGS = ['shinL', 'shinR', 'footL', 'footR']")
r("K = { list, real: false }, ends = [];","K = { list, real: false }, ends = [], leg = new Float64Array(18), limb = [];")
r("ends[s] = b; } const low","ends[s] = b; } if (o.legs) for (let s = 0; s < 6; s++) { const b = X.bone(LIMBS[s]), J = limb[s]; for (let i = 0; i < 3; i++) leg[s*3+i] = M[b+i]*J[0]+M[b+4+i]*J[1]+M[b+8+i]*J[2]+M[b+12+i]; } const low")
r("if (l.k < .5) for (let n = 0; n < 4; n++)","if (l.k < .5 && !o.legs) for (let n = 0; n < 4; n++)")
r("(H.grounded ? o.top ?? .10 : .75)","(H.grounded ? o.top ?? .10 : o.sky !== undefined ? 2 : .75)")
r("p[2] = c[2]+(v[2]*bc+ez/e*bs)*len; } }\n","""p[2] = c[2]+(v[2]*bc+ez/e*bs)*len; } }
              // off his thighs and shins: three places along the piece, each against the four bones as thick lines. Way out: from the line of the bone, and always a little the way the chain hangs from him
              if (o.legs) { const O = l.par, ox = a[O]*l.out[0]+a[O+8]*l.out[1], oy = a[O+1]*l.out[0]+a[O+9]*l.out[1], oz = a[O+2]*l.out[0]+a[O+10]*l.out[1], in_ = .06*len-((p[0]-c[0])*ox+(p[1]-c[1])*oy+(p[2]-c[2])*oz); if (in_ > 0) { p[0] += ox*in_; p[1] += oy*in_; p[2] += oz*in_; q[0] += ox*in_*.9; q[1] += oy*in_*.9; q[2] += oz*in_*.9; }
                if (!H.grounded && o.sky !== undefined) { const ux = a[O+4], uy = a[O+5], uz = a[O+6], e = (p[0]-c[0])*ux+(p[1]-c[1])*uy+(p[2]-c[2])*uz, up = Math.max(-.95, o.sky*(j ? 1.6 : 1))*len; if (e > up) { let hx = p[0]-c[0]-ux*e+ox*len*.5, hy = p[1]-c[1]-uy*e+oy*len*.5, hz = p[2]-c[2]-uz*e+oz*len*.5; const k = Math.sqrt(Math.max(0, len*len-up*up))/(len3(hx, hy, hz) || 1); for (let i = 0; i < 3; i++) g_[i] = p[i]; p[0] = c[0]+ux*up+hx*k; p[1] = c[1]+uy*up+hy*k; p[2] = c[2]+uz*up+hz*k; for (let i = 0; i < 3; i++) q[i] += p[i]-g_[i]; } }      // too high: sideways, not only down, or the length would stand it up again
                for (let k = 0; k < 12; k++) { const n = LINES[k&3], A = n*3, B = A+3, s_ = k < 4 ? 1 : k < 8 ? .7 : .4, x = c[0]+(p[0]-c[0])*s_, y = c[1]+(p[1]-c[1])*s_, z = c[2]+(p[2]-c[2])*s_, bx = leg[B]-leg[A], by = leg[B+1]-leg[A+1], bz = leg[B+2]-leg[A+2], t = Math.min(1, Math.max(0, ((x-leg[A])*bx+(y-leg[A+1])*by+(z-leg[A+2])*bz)/(bx*bx+by*by+bz*bz))), R = THICK[n]+(THICK[n+1]-THICK[n])*t+(l.leg ?? o.legs);
                  const gx = x-leg[A]-bx*t, gy = y-leg[A+1]-by*t, gz = z-leg[A+2]-bz*t, dd = gx*gx+gy*gy+gz*gz; if (dd >= R*R) continue; let nx = gx+ox*R*.8, ny = gy+oy*R*.8, nz = gz+oz*R*.8; const n_ = len3(nx, ny, nz) || 1; nx /= n_; ny /= n_; nz /= n_; const gn = gx*nx+gy*ny+gz*nz, push = (-gn+Math.sqrt(Math.max(0, gn*gn+R*R-dd)))/s_;
                  p[0] += nx*push; p[1] += ny*push; p[2] += nz*push; q[0] += nx*push*.9; q[1] += ny*push*.9; q[2] += nz*push*.9; } }
""")
r("l.legs = LEGS.map(n => J(n));","l.legs = LEGS.map(n => J(n)); if (o.legs) { const j = l.e[0].J, n = len2(j[0], j[2]) || 1; l.out = [j[0]/n, j[2]/n]; for (let s = 0; s < 6; s++) limb[s] = J(LIMBS[s]); }")
open(p,'w').write(s); p=R+'/src/suits/soot.js'; s=open(p).read(); r("top: -.1, floor: true })","top: -.1, floor: true, legs: .045, sky: -.5 })"); r("tip: i === 3 ? .435 : .35","tip: .28"); r("free: i === 1 || i === 5 }","free: i === 1 || i === 5, leg: i === 1 || i === 5 ? SIDE : .045 }"); s=s.replace('SIDE :', os.environ.get('SIDE','.024')+' :'); open(p,'w').write(s)
p=R+'/src/suits/look.js'; s=open(p).read(); a="L.every = fn => { jobs.push(fn); };"
if a in s: r(a,"L.every = fn => { if (!jobs.includes(fn)) jobs.push(fn); };"); open(p,'w').write(s)
