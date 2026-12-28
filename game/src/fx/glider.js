// The glider: a lozenge of amber hard light stretched between six ribs, fanned open from the tail like a paper kite.
// Two mirrored halves of four panels each: tail, fin 3, fin 2, fin 1, nose. The body's own fins set the angles when it has them.
// The same wing, small and turned to face an attack, is her shield.
import { COMMON } from './glsl.js';
import { damp, clamp } from '../engine/math.js';
const A = 7, R = 7, VERTS = 8*A*R*6;                          // grid per panel
const VS = `${COMMON}uniform vec3 C,X,Y,Z;uniform float ang[5],len[5],open,sag,air;out vec2 g;out vec3 wp,nn;out float edge,rib,rad;flat out float panel;
vec3 at(int side,int s,float a,float r){float A0=ang[s],A1=ang[s+1],L0=len[s],L1=len[s+1],grow=smoothstep(0.,.75,open)*(1.+.10*sin(min(open,1.)*3.1416));vec2 q=mix(vec2(sin(A0),-cos(A0))*L0,vec2(sin(A1),-cos(A1))*L1,a)*(1.-.075*sin(a*3.1416))*r*grow;q.x*=float(side);
float belly=sin(a*3.1416)*r*(1.15-r*.5)*sag,lift=q.x*q.x*.085,flap=(sin(T*17.+q.x*3.1+float(s)*2.)*.012+sin(T*31.+q.y*5.)*.006)*r*air;return C+X*q.x+Y*q.y+Z*(belly+lift+flap);}
void main(){int id=gl_VertexID,v=id%6,c=id/6,i=c%${A},k=c/${A}%${R},s=c/${A*R},side=s<4?1:-1;s=s%4;ivec2 o=v==0?ivec2(0,0):v==1||v==3?ivec2(1,0):v==2||v==5?ivec2(0,1):ivec2(1,1);float a=float(i+o.x)/${A}.,r=float(k+o.y)/${R}.;r=mix(.035,1.,r);
vec3 p=at(side,s,a,r),pa=at(side,s,a+.02,r),pr=at(side,s,a,r+.02);nn=cross(pa-p,pr-p);vec3 e0=at(side,s,0.,r),e1=at(side,s,1.,r);float w=distance(e0,e1);rib=min(a,1.-a)*w;edge=(1.-r)*mix(len[s],len[s+1],a);rad=r;g=vec2(a,r);panel=float(s)+(side<0?4.:0.);wp=p;gl_Position=vp*vec4(p,1.);}`;
const FS = `in vec2 g;in vec3 wp,nn;in float edge,rib,rad;flat in float panel;uniform vec3 eye;uniform float T,power,flare,front,fogDen,pix,open;out vec4 o;
float h(float n){return fract(sin(n*12.9898+panel*3.7)*43758.5453);}
void main(){vec3 V=eye-wp;float d=length(V);V/=d;float f=1.-abs(dot(normalize(nn+1e-6),V)),px=pix*d;
float ribs=smoothstep(max(.013,px*1.1),0.,rib)*mix(.55,1.,rad)*min(1.,.013/px+.35),lead=smoothstep(max(.017,px*1.2),0.,edge)*min(1.,.017/px+.35),halo=exp(-rib*17.)*.16+exp(-edge*13.)*.26;
float cell=g.x*46.,fi=floor(cell),fib=mix(.55,1.35,mix(h(fi),h(fi+1.),fract(cell))),run=fract(rad*2.2-T*.85+h(3.)*.15),wave=pow(run,7.)*.55,chord=smoothstep(.055,0.,abs(fract(rad*5.)-.5))*.22;     // paper grain, light running out along the ribs, cross threads
float film=(.055+.40*f*f*f)*fib+wave*.13+chord*.35*(1.-smoothstep(.004,.016,px));
float wipe=smoothstep(front+.02,front-.10,rad),lip=exp(-pow((rad-front)*22.,2.))*step(front,1.02);
vec3 amber=vec3(1.,.40,.075),gold=vec3(1.,.60,.22);float near=smoothstep(.5,1.6,d);
vec3 c=amber*(film+halo)*.85+gold*(ribs*1.9+lead*2.9);c=c*power*(1.+flare*2.2)*wipe+gold*lip*(2.4+flare*3.);o=vec4(c*near*exp(-d*fogDen),.05*wipe*near*power);}`;
const REST = [0, .62, 1.52, 2.42, Math.PI], LEN = [1.22, 1.10, 1.98, 1.10, 1.16];
export function createGlider(W, common, S) {
  const { G } = W, { gl } = G, P = G.program('glider', VS, FS), pane = () => ({ C: new Float32Array(3), X: new Float32Array(3), Y: new Float32Array(3), Z: new Float32Array(3), ang: new Float32Array(REST), len: new Float32Array(LEN), open: 0, sag: .16, air: 0, power: 1, flare: 0, front: 0 }), own = pane(), guard = pane(); guard.power = .62;
  let want = 0, o = 0, vel = 0, t = 0, held = 0, was = 0;
  const D = { own, guard, fins: new Float32Array(3), hasFins: 0, get open() { return o; }, set(on) { on = on ? 1 : 0; if (on === want) return; want = on; t = 0; own.flare = 1; if (on) vel = Math.max(vel, 6); else D.chips(own, 22); },
    // a few chips of light break off the rim when it snaps shut
    chips(w, n, r = 2.6, g = 1.15, b = .28) { const { C, X, Y, Z } = w, v = W.hero.v, k = w.len[2]/1.98; S.style(S.CHIP, r, g, b, .020, 2.4, 5, 0); for (let i = 0; i < n; i++) { const a = Math.random()*6.283, q = (.5+Math.random()*1.1)*k, x = Math.sin(a)*q*1.4, y = Math.cos(a)*q*.8, e = 1.2; S.emit(C[0]+X[0]*x+Y[0]*y, C[1]+X[1]*x+Y[1]*y, C[2]+X[2]*x+Y[2]*y, v[0]*.75+(Y[0]*y+X[0]*x)*e+Z[0], v[1]*.75+(Y[1]*y+X[1]*x)*e+Z[1], v[2]*.75+(Y[2]*y+X[2]*x)*e+Z[2], .35+Math.random()*.4); } },
    update(dt, speed, lumen, shield) { t += dt; const k = want ? 210 : 420, c = want ? 17 : 34; for (let n = Math.ceil(dt/.008), h = dt/n, i = 0; i < n; i++) { vel += ((want-o)*k-vel*c)*h; o = Math.max(0, o+vel*h); } if (!want && o < .02) { o = 0; vel = 0; }
      own.open = o; own.front = want ? clamp(t*7.5)*1.25 : clamp(o*1.35)*1.25; own.flare = Math.max(0, own.flare-dt*4.5); own.air = damp(own.air, clamp(speed/30, .2, 1.4), 5, dt); own.sag = .10+.11*clamp(speed/28); own.power = damp(own.power, lumen < 12 ? .62+.25*Math.sin(S.now*23)*Math.sin(S.now*7.3) : 1, 12, dt);
      for (let i = 0; i < 5; i++) own.ang[i] = REST[i]*Math.min(o, 1.06); for (let i = 0; i < 3; i++) if (D.hasFins) own.ang[i+1] += (D.fins[2-i]-own.ang[i+1])*.85*Math.min(1, o);
      if (shield > .02 && was <= .02) guard.flare = 1; was = shield; held = shield; guard.open = held; guard.front = Math.min(1, held*1.3)*1.25; guard.flare = Math.max(0, guard.flare-dt*5); guard.air = .25; guard.sag = -.10; for (let i = 0; i < 5; i++) { guard.ang[i] = REST[i]*Math.min(1, held*1.1); guard.len[i] = LEN[i]*(i === 2 ? .46 : i%4 ? .68 : .88); } },
    draw() { if (o < .02 && held < .02) return; G.use(P, common); gl.bindVertexArray(G.empty); if (o >= .02) { G.set(P, own); gl.drawArrays(gl.TRIANGLES, 0, VERTS); } if (held >= .02) { G.set(P, guard); gl.drawArrays(gl.TRIANGLES, 0, VERTS); } } };
  return D;
}
