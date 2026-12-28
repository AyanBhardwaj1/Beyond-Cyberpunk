// The wings: three folding ribs a side with facets of amber hard light between them, like cut glass or folded paper. All edges are straight.
// Each side is a fan of four panels: inner back edge, rib 3, rib 2, rib 1, shoulder. The body's own ribs set the angles when it has them.
// The same facets closed into one small lozenge, turned to face an attack, are his shield.
import { COMMON } from './glsl.js';
import { damp, clamp, smooth } from '../engine/math.js';
const A = 2, R = 3, VERTS = 8*A*R*6;                          // facets per panel
const VS = `${COMMON}uniform vec3 C,X,Y,Z;uniform vec3 rb[5];uniform float open,sag,air;uniform vec2 og[5];out vec2 g;out vec3 wp,bc;flat out vec4 k;
vec3 at(int side,int s,int i,int j){float a=float(i)/${A}.,r=j==0?.05:j==1?.40:j==2?.73:1.,grow=smoothstep(0.,.75,open)*(1.+.10*sin(min(open,1.)*3.1416));vec3 h=h3(s*8+i,j,77)-.5;bool rib=i==0||i==${A};
if(!rib&&j<3)r+=h.x*.13;if(!rib)a+=h.y*.24;vec3 q=mix(rb[s],rb[s+1],a)*r*grow+vec3(mix(og[s],og[s+1],a),0.);q.x*=float(side);
float lift=q.z+(rib?0.:(j==3?.35:1.15)*r*sag*(.75+h.z)),flap=(sin(T*17.+abs(q.x)*3.1+float(s)*2.)*.012+sin(T*31.+q.y*5.)*.006)*r*air;return C+X*q.x+Y*q.y+Z*(lift+flap);}
void main(){int id=gl_VertexID,v=id%6,c=id/6,i=c%${A},j=c/${A}%${R},n=c/${A*R},side=n<4?1:-1,s=n%4;bool turn=((i+j)&1)==1;
ivec2 o=turn?(v==0?ivec2(0,0):v==1||v==3?ivec2(1,0):v==2||v==5?ivec2(0,1):ivec2(1,1)):(v==0||v==3?ivec2(0,0):v==1?ivec2(1,0):v==5?ivec2(0,1):ivec2(1,1));
vec3 p=at(side,s,i+o.x,j+o.y);int w=v%3;bc=vec3(w==0,w==1,w==2);int J=j+o.y;g=vec2(float(i+o.x)/${A}.,J==0?.05:J==1?.40:J==2?.73:1.);
k=vec4(float(id/3),distance(rb[s],rb[s+1]),min(length(rb[s]),length(rb[s+1])),float(s));wp=p;gl_Position=vp*vec4(p,1.);}`;
const FS = `in vec2 g;in vec3 wp,bc;flat in vec4 k;uniform vec3 eye;uniform float T,power,flare,front,fogDen,pix,ends;out vec4 o;
float h(float n){return fract(sin(n*12.9898+k.x*3.7)*43758.5453);}
void main(){vec3 V=eye-wp;float d=length(V);V/=d;vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+1e-7);float f=1.-abs(dot(N,V)),px=pix*d,rad=g.y;
bool in0=k.w<.5&&ends<.5,in3=k.w>2.5&&ends<.5;float r0=g.x*k.y*rad,r1=(1.-g.x)*k.y*rad,rib=min(in0?9.:r0,in3?9.:r1),bare=min(in0?r0:9.,in3?r1:9.),edge=min((1.-rad)*k.z,bare);
vec3 bw=bc/max(fwidth(bc),1e-5);float seam=smoothstep(1.3,.2,min(bw.x,min(bw.y,bw.z)))*.13;
float ribs=smoothstep(max(.012,px*1.1),0.,rib)*mix(1.,.6,rad)*min(1.,.012/px+.35),lead=smoothstep(max(.013,px*1.2),0.,edge)*min(1.,.013/px+.35),halo=exp(-rib*15.)*.13+exp(-edge*11.)*.17;
float cut=.10+.90*h(1.),beat=pow(.5+.5*sin(T*(1.1+h(2.))+h(3.)*6.28-rad*5.),4.),glint=pow(f,3.)*(.4+.9*h(4.)),film=(.035+.15*cut*cut)*(1.+.9*beat)+glint*.34+.10*(1.-rad)*(1.-rad);
float wipe=smoothstep(front+.02,front-.10,rad+h(5.)*.12),lip=exp(-pow((rad-front)*22.,2.))*step(front,1.02);
vec3 amber=vec3(1.,.40,.075),gold=vec3(1.,.60,.22);float near=smoothstep(.5,1.6,d);
vec3 c=amber*(film+halo)*.95+gold*(ribs*1.7+lead*3.0+seam*(.35+f));c=c*power*(1.+flare*1.8)*wipe+gold*lip*(2.+flare*2.4);o=vec4(c*near*exp(-d*fogDen*.7),(.10+.16*cut)*wipe*near*power);}`;
const BLADE = [.14, .28, .13], REST = [.20, .66, 1.50, 2.12, 2.72], LEN = [.50, 1.42, 2.02, 1.62, .42], PANE_ANG = [0, .66, 1.571, 2.48, Math.PI], PANE_LEN = [1.06, .74, .92, .74, 1.02];
export function createGlider(W, common, S) {
  const { G } = W, { gl } = G, P = G.program('glider', VS, FS), pane = () => ({ C: new Float32Array(3), X: new Float32Array(3), Y: new Float32Array(3), Z: new Float32Array(3), ang: new Float32Array(REST), len: new Float32Array(LEN), ends: 0, open: 0, sag: .10, slope: 0, rb: new Float32Array(15), og: new Float32Array(10), air: 0, power: 1, flare: 0, front: 0 }), own = pane(), guard = pane(); guard.power = .8; guard.ends = 1; guard.len.set(PANE_LEN); guard.slope = 0; own.og.set([.012, -.045, .022, -.030, .041, 0, .060, .030, .050, .045]);
  // the five straight edges of one side, from angles measured from straight down
  const edges = w => { for (let i = 0; i < 5; i++) { w.rb[i*3] = Math.sin(w.ang[i])*w.len[i]; w.rb[i*3+1] = -Math.cos(w.ang[i])*w.len[i]; w.rb[i*3+2] = Math.abs(w.rb[i*3])*w.slope; } };
  let want = 0, o = 0, vel = 0, t = 0, held = 0, was = 0, s = 0, pw = 1;
  const D = { own, guard, fins: new Float32Array(3), tilt: new Float32Array(3), reach: new Float32Array(3), spread: 0, hasFins: 0, get open() { return o; }, set(on) { on = on ? 1 : 0; if (on === want) return; want = on; t = 0; own.flare = 1; if (on) vel = Math.max(vel, 6); else D.chips(own, 22); },
    // a few chips of light break off the rim when it snaps shut
    chips(w, n, r = 2.6, g = 1.15, b = .28) { const { C, X, Y, Z } = w, v = W.hero.v, k = w.len[2]/2; S.style(S.CHIP, r, g, b, .020, 2.4, 5, 0); for (let i = 0; i < n; i++) { const a = Math.random()*6.283, q = (.5+Math.random()*1.1)*k, x = Math.sin(a)*q*1.4, y = Math.cos(a)*q*.8, e = 1.2; S.emit(C[0]+X[0]*x+Y[0]*y, C[1]+X[1]*x+Y[1]*y, C[2]+X[2]*x+Y[2]*y, v[0]*.75+(Y[0]*y+X[0]*x)*e+Z[0], v[1]*.75+(Y[1]*y+X[1]*x)*e+Z[1], v[2]*.75+(Y[2]*y+X[2]*x)*e+Z[2], .35+Math.random()*.4); } },
    update(dt, speed, lumen, shield) { t += dt; const k = want ? 210 : 420, c = want ? 17 : 34; for (let n = Math.ceil(dt/.008), h = dt/n, i = 0; i < n; i++) { vel += ((want-o)*k-vel*c)*h; o = Math.max(0, o+vel*h); } if (!want && o < .02) { o = 0; vel = 0; }
      own.open = o; own.front = want ? clamp(t*7.5)*1.25 : clamp(o*1.35)*1.25; own.flare = Math.max(0, own.flare-dt*4.5); own.air = damp(own.air, clamp(speed/30, .2, 1.4), 5, dt); own.sag = .13+.17*clamp(speed/24)*clamp(o); pw = damp(pw, lumen < 12 ? .62+.25*Math.sin(S.now*23)*Math.sin(S.now*7.3) : 1, 12, dt); own.power = pw;
      // with a body the sheets hang between its own ribs, half open in a fall and wide in a glide, where hard light runs on past the metal
      if (D.hasFins) { const e = D.spread; s = smooth(.10, .42, e); own.open = 1; own.power = pw*(.60+.40*clamp(o)); own.front = Math.max(own.front, s*1.25); for (let i = 0; i < 3; i++) { own.ang[i+1] = D.fins[2-i]; own.len[i+1] = D.reach[2-i]*(1+BLADE[i]*o); } own.ang[0] = Math.max(.03, own.ang[1]-.46*e); own.len[0] = .38*own.len[1]; own.ang[4] = own.ang[3]+.60*e; own.len[4] = .30*own.len[3]; }
      else { s = 0; for (let i = 0; i < 5; i++) own.ang[i] = REST[i]*Math.min(o, 1.06); }
      edges(own); if (D.hasFins) { const r = own.rb; for (let i = 0; i < 3; i++) { const z = D.tilt[2-i], k = Math.sqrt(Math.max(0, 1-z*z)); r[i*3+3] *= k; r[i*3+4] *= k; r[i*3+5] = z*own.len[i+1]; } r[2] = D.tilt[2]*own.len[0]; r[14] = D.tilt[0]*own.len[4]; }
      if (shield > .02 && was <= .02) guard.flare = 1; was = shield; held = shield; guard.open = held; guard.front = Math.min(1, held*1.3)*1.25; guard.flare = Math.max(0, guard.flare-dt*5); guard.air = .25; guard.sag = .11; for (let i = 0; i < 5; i++) { guard.ang[i] = PANE_ANG[i]*Math.min(1, held*1.1); } edges(guard); },
    draw() { const on = o >= .02 || s > .02; if (!on && held < .02) return; G.use(P, common); gl.bindVertexArray(G.empty); if (on) { G.set(P, own); gl.drawArrays(gl.TRIANGLES, 0, VERTS); } if (held >= .02) { G.set(P, guard); gl.drawArrays(gl.TRIANGLES, 0, VERTS); } } };
  return D;
}
