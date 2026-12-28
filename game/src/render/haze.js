// The air of the city, in layers. Street level is clear. From about 45 to 70 m lies a band of haze, lit from below in the colours of the streets under it.
// Above it the air is cold and clear, and from about 200 m tower tops go into low cloud. Lamps have halos, and searchlights cut through all of it.
// Everything here is laid over the finished picture by depth, so any solid thing in the game gets it for free: draw with LIGHT and end with fogged().
// Two passes: a quarter-size one gathers light (halos, band, beams), a full-size one lays it over and hides what lies behind haze and cloud.
import { FULL } from '../engine/gl.js';
import { N3, TINT, PANO } from './air.js';
export const NH = 48, NB = 4;
const MID = 57, THICK = 12;                    // the band: middle and half thickness, metres
// how much haze lies between the eye and a point, for a layer whose summed-up height profile is F
const LAYERS = `float bandF(float y){return ${THICK}.*tanh(clamp((y-${MID}.)/${THICK}.,-9.,9.));}
float roofF(float y){float x=(y-238.)/20.;return 20.*(x>30.?x:log(1.+exp(x)));}
float mistF(float y){float x=(y+1.2)/1.1;return y-1.1*(x>30.?x:log(1.+exp(x)));}`;
const GLOW = `uniform highp sampler2D depthMap;uniform sampler2D streets;uniform mat4 inv;uniform vec2 nearFar;uniform vec3 eye,fogCol;uniform float fogDen,time,band,turn;uniform vec4 hp[${NH}];uniform vec3 hc[${NH}],hn[${NH}];uniform int hN;uniform vec4 bo[${NB}],ba[${NB}];uniform vec3 bc[${NB}];in vec2 uv;out vec4 o;${N3}${TINT}
void main(){float z=textureLod(depthMap,uv,0.).r;vec4 w=inv*vec4(vec3(uv,z)*2.-1.,1.);vec3 d=w.xyz/w.w-eye;float far=length(d),D=min(far,150.),D2=z>=1.?1400.:far,j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*turn,vec2(.06711056,.00583715))));d/=far;vec3 c=vec3(0.);
for(int i=0;i<hN;i++){vec3 q=hp[i].xyz-eye;float R=hp[i].w,b=dot(q,d),h2=dot(q,q)-b*b;if(h2>R*R||b<-R)continue;float H=max(h2,0.)+.55,e=D-b,I=(e/sqrt(H+e*e)+b/sqrt(H+b*b))*(1./H+.022/sqrt(H+2.)),k=1.-h2/(R*R);vec3 x=eye+d*clamp(b,0.,D),l=x-hp[i].xyz;
c+=hc[i]*I*k*k*(.60+.40*dot(l,hn[i])/(length(l)+.4))*mix(1.5,.75,smoothstep(-5.,30.,x.y))*exp(-max(b,0.)*fogDen*1.2);}
vec3 m=eye+d*min(D,16.);c*=.55+.9*(n3(m*.16+vec3(time*.10,-time*.03,time*.05))*.6+n3(m*.42-vec3(time*.13,0.,0.))*.4);
vec3 far0=fogTint(d)*1.04,cold=fogCol*vec3(.30,.47,.50);
// the band: seven steps through the slab it fills, each lit by the streets straight below
float iy=1./(abs(d.y)<1e-4?1e-4:d.y),t0=(${MID-26}.-eye.y)*iy,t1=(${MID+26}.-eye.y)*iy,lo=max(min(t0,t1),0.),hi=min(max(t0,t1),D2),T=1.;
if(hi>lo&&band>.01){float L=hi-lo,u0=0.;for(int i=0;i<7;i++){float u=(float(i)+j)/7.;u*=u*.6+.4;float t=lo+L*u,dt=L*(float(i)+1.)/7.;dt=L*((float(i)+1.)/7.*((float(i)+1.)/7.*.6+.4))-u0;u0+=dt;vec3 p=eye+d*t;float s=(p.y-${MID}.)/${THICK}.,g=1./cosh(clamp(s,-8.,8.));
float n=n3(vec3(p.x*.016+time*.021,p.y*.05,p.z*.016+time*.012))*.62+n3(vec3(p.x*.055+time*.05,p.y*.11,p.z*.055))*.38,a=g*g*.0074*band*mix(smoothstep(.22,.78,n)*1.9,1.,smoothstep(160.,520.,t));
vec3 w=textureLod(streets,p.xz/512.+.5,0.).rgb;float b=max(w.r,max(w.g,w.b));                      // warm only close above bright streets, deep teal with height and distance
vec3 l=w*smoothstep(.25,1.5,b)*mix(.125,.006,smoothstep(-2.,.4,s))*exp(-t*.013)+cold;l=mix(l,far0,smoothstep(240.,820.,t));float k=exp(-a*dt);c+=l*T*(1.-k);T*=k;}}
// searchlights: how near each line of sight passes the beam, and how thick the air is there
for(int i=0;i<${NB};i++){if(bo[i].w<=0.)continue;vec3 A=ba[i].xyz,v=eye-bo[i].xyz;float ad=dot(A,d),k=max(1.-ad*ad,.002),a=dot(v,A),b=dot(v,d),s=clamp((a-b*ad)/k,0.,ba[i].w),t=clamp(s*ad-b,0.,D2);s=clamp(a+t*ad,0.,ba[i].w);vec3 q=v+d*t-A*s;float r=1.6+s*.020,e=exp(-dot(q,q)/(r*r)*1.6);if(e<.004)continue;
float y=eye.y+d.y*t,g=(y-${MID}.)/${THICK+4}.,air=.22+1.5*band/(1.+g*g*g*g)+1.2*smoothstep(170.,330.,y);c+=bc[i]*e*min(r*1.6/sqrt(k),40.)*(2.6/(r+1.))*air*(1.+2.5*pow(max(-ad,0.),6.))*exp(-t*.0016)*smoothstep(0.,A.y<0.?120.:14.,s)*smoothstep(ba[i].w+1.,ba[i].w*.86,s);}
o=vec4(c,far);}`;
const LAY = `uniform highp sampler2D src,depthMap;uniform sampler2D streets,domeA,domeB,ripple;uniform mat4 inv;uniform vec3 eye,fogCol;uniform vec2 px;uniform float phase,band,roof,mist,time;uniform vec4 bo[${NB}],ba[${NB}];in vec2 uv;out vec4 o;${TINT}${PANO}${LAYERS}
void main(){float z=textureLod(depthMap,uv,0.).r;vec4 w=inv*vec4(vec3(uv,z)*2.-1.,1.);vec3 P=w.xyz/w.w,r=P-eye;float d=length(r);vec2 u=uv/px-.5,f=fract(u);ivec2 i=ivec2(floor(u)),m=textureSize(src,0)-1;vec3 c=vec3(0.);float n=0.;
for(int k=0;k<4;k++){ivec2 a=ivec2(k&1,k>>1);vec4 s=texelFetch(src,clamp(i+a,ivec2(0),m),0);float g=(a.x==1?f.x:1.-f.x)*(a.y==1?f.y:1.-f.y)/(.02+abs(s.a-d)/d)+1e-5;c+=s.rgb*g;n+=g;}c/=n;
r/=d;bool sky=z>=1.;if(sky){d=1400.;P=eye+r*d;}float y=P.y-eye.y,iy=abs(y)>.4?d/y:0.;
#define ALONG(F) (iy!=0.?(F(P.y)-F(eye.y))*iy:(F(eye.y+.2)-F(eye.y-.2))*2.5*d)
float T=exp(-ALONG(bandF)*.0066*band),a=roof*.019*(sky?smoothstep(205.,250.,eye.y):1.),K=exp(-ALONG(roofF)*a);
if(K<.998){vec2 q=pano(r);vec4 s=mix(textureLod(domeA,q,0.),textureLod(domeB,q,0.),phase);vec3 up=mix(fogCol*.45*s.a+s.rgb+vec3(.006,.008,.010),fogTint(r),exp(-max(r.y,0.)*9.));c+=up*(1.-K)*T;}
// mist lies on the canal and reaches the ankles in the low streets. Even at 1 about 60 % of the light is left after 90 m at eye height
if(mist>.01){float e=exp(-ALONG(mistF)*mist*.085*(.35+1.3*texture(ripple,P.xz*.011+time*.004).b));c+=(textureLod(streets,P.xz/512.+.5,0.).rgb*.055+fogCol*.6)*(1.-e);T*=e;}
// where a searchlight lands, things simply get brighter
float lit=1.;for(int k=0;k<${NB};k++){if(bo[k].w<=0.||sky)continue;vec3 v=P-bo[k].xyz;float s=dot(v,ba[k].xyz);if(s<0.||s>ba[k].w+9.)continue;float q=length(v-ba[k].xyz*s)/(1.6+s*.020);float e=smoothstep(1.15,.75,q)*bo[k].w;lit+=e*2.6;c+=vec3(.010,.013,.015)*e*T*K;}
o=vec4(c,T*K*lit);}`;
export function createHaze(W, C, air) {
  const { G } = W, { gl } = G, f32 = n => new Float32Array(n), glow = G.program('haze', FULL, GLOW), lay = G.program('hazeLay', FULL, LAY), hp = f32(NH*4), hc = f32(NH*3), hn = f32(NH*3), pick = new Array(NH).fill(null), score = f32(NH);
  // light rising from the streets, 8 m to a cell over 512 m. A slice of the lamps is summed each frame, so it follows drained blocks within a second
  const M = 64, sum = f32(M*M*3), px = f32(M*M*4), kern = [-2, -1, 0, 1, 2].map(i => Math.exp(-i*i*64/300)); let turn = 0; const FAR = [.62, .42, .27];
  const gather = n => { for (; n-- > 0;) { const l = C.lamps[turn++]; if (l) { const k = l.power*l.gain*(l.p[1] > 75 ? .25 : 1)/150, x = Math.floor(l.p[0]/8)+M/2, z = Math.floor(l.p[2]/8)+M/2; if (k > 0) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = x+i, b = z+j; if (a < 1 || b < 1 || a > M-2 || b > M-2) continue; const o = (b*M+a)*3, w = k*kern[i+2]*kern[j+2]; sum[o] += l.color[0]*w; sum[o+1] += l.color[1]*w; sum[o+2] += l.color[2]*w; } }
      if (turn >= C.lamps.length) { turn = 0; for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) { const o = b*M+a, e = Math.min(1, Math.max(0, (Math.max(Math.abs(a-31.5), Math.abs(b-31.5))-25)/5)); for (let q = 0; q < 3; q++) px[o*4+q] = Math.min(2.5, sum[o*3+q])*(1-e)+FAR[q]*e; } sum.fill(0); if (streets) { gl.bindTexture(gl.TEXTURE_2D, streets.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, M, M, gl.RGBA, gl.FLOAT, px); } return; } } };
  let streets = null; gather(C.lamps.length+1); streets = G.tex(M, M, { type: gl.FLOAT, data: px });
  // searchlights. Two look down from the heights, two up from the far city. aim(p) turns one on a point, aim(null) lets it wander again
  // What changes every frame stands in typed arrays and locals, so that steering them makes no garbage
  const P = new Float64Array(NB*3), D = new Float64Array(NB*3), LEN = new Float64Array(NB).fill(400), WANT = new Float64Array(NB).fill(400), ON = new Float64Array(NB).fill(1), then = new Float64Array(1), aimed = [0, .5, 0];
  const beams = [[[-238, 236, 70], 1, 0], [[150, 262, 190], 1, 2.1], [[455, 118, 300], -1, 4.4], [[-470, 104, 60], -1, 1.2]].map(([p, down, w], i) => { P.set(p, i*3); D[i*3+1] = -1; return { p, down: down > 0, w, d: D.subarray(i*3, i*3+3), get len() { return LEN[i]; }, power: 1, next: null, target: null, color: [.62, .84, 1], aim(q) { this.target = q; } }; });
  const bo = f32(NB*4), ba = f32(NB*4), bc = f32(NB*3), own = { depthMap: null, grain: air.grain, ripple: air.ripple, streets, hp, hc, hn, hN: 0, src: null, px: f32(2), bo, ba, bc, band: 1, roof: 1, mist: 0, turn: 0 }; let t = null, n = 0, cam = null, W0 = 0, H0 = 0, tick = 0;
  const steer = () => {
    const now = W.time; let dt = now-then[0]; then[0] = now; dt = dt > .1 ? .1 : dt > 0 ? dt : 0;
    for (let i = 0; i < NB; i++) {
      const b = beams[i], g = b.target, T = now*.10+b.w*3, i3 = i*3, i4 = i*4; let jump = false, f = dt*(b.next ? 7 : 3); ON[i] += ((b.next ? 0 : 1)-ON[i])*(f < 1 ? f : 1);
      if (b.next && ON[i] < .04) { P.set(b.next, i3); b.p = b.next; b.next = null; jump = true; }
      const px = P[i3], py = P[i3+1], pz = P[i3+2]; let x, y, z; if (g) { x = g[0]-px; y = g[1]-py; z = g[2]-pz; } else if (b.down) { x = Math.cos(T)*130-px; y = 4-py; z = Math.sin(T*.77+b.w)*150-pz; } else { x = Math.cos(T*.9)*.55-(px > 0 ? .25 : -.25); y = 1; z = Math.sin(T*.7)*.55; }
      const l = Math.sqrt(x*x+y*y+z*z) || 1, e = jump ? 1 : 1-Math.exp(-dt*(g ? 2.4 : .8)); let dx = D[i3], dy = D[i3+1], dz = D[i3+2]; dx += (x/l-dx)*e; dy += (y/l-dy)*e; dz += (z/l-dz)*e; const q = 1/(Math.sqrt(dx*dx+dy*dy+dz*dz) || 1); D[i3] = dx *= q; D[i3+1] = dy *= q; D[i3+2] = dz *= q;
      if (jump || (tick&15) === i*4) { WANT[i] = 640; if (b.down || g) { aimed[0] = dx; aimed[1] = dy; aimed[2] = dz; const h = C.solid.ray(b.p, aimed, 640, glassy); if (h) WANT[i] = h.t; } }
      f = dt*9; LEN[i] += (WANT[i]-LEN[i])*(f < 1 ? f : 1); const k = H.beams*b.power*ON[i], c = b.color, o = k*.0080;
      bo[i4] = px; bo[i4+1] = py; bo[i4+2] = pz; bo[i4+3] = k; ba[i4] = dx; ba[i4+1] = dy; ba[i4+2] = dz; ba[i4+3] = LEN[i]; bc[i3] = c[0]*o; bc[i3+1] = c[1]*o; bc[i3+2] = c[2]*o;
    } };
  const mid = [0, 0, 0], consider = l => { if (l.power < .02 || l.kind === 'window') return; const p = cam.p, x = l.p[0]-p[0], y = l.p[1]-p[1], z = l.p[2]-p[2], b = x*cam.dir[0]+y*cam.dir[1]+z*cam.dir[2], q = x*x+y*y+z*z; if (b < -l.r) return; const s = l.power*l.gain*l.r/(q+160)*(b < 0 ? .5 : 1); if (n === NH && s <= score[NH-1]) return; let j = n < NH ? n++ : NH-1; while (j > 0 && score[j-1] < s) { score[j] = score[j-1]; pick[j] = pick[j-1]; j--; } score[j] = s; pick[j] = l; };
  const H = { amount: 1, band: .95, roof: 1, mist: 0, beams: 1, lights: beams,
    // turns the best searchlight on a point [x, y, z]: one with a clear line to it, those above the ward first. If towers stand in every way, one light goes out and comes back from a free place in the clouds. Returns that light; light.aim(null) lets it go, light.aim(p) follows
    aim(p) { const free = beams.filter(b => !b.target), seen = q => C.solid.clear(q, [p[0], p[1]+1.2, p[2]], glassy); let b = free.find(b => seen(b.p)); if (!b) { b = free[0] ?? beams[0]; for (let i = 0; i < 24 && !b.next; i++) { const a = i*2.4, r = 60+i*7, q = [p[0]+Math.cos(a)*r, 250, p[2]+Math.sin(a)*r]; if (seen(q)) b.next = q; } } b.aim(p); return b; }, get count() { return own.hN; },
    update(c) {
      cam = c; n = 0; tick++; gather(Math.ceil(C.lamps.length/50)); steer(); own.band = H.band; own.roof = H.roof; own.mist = H.mist; for (let i = 0; i < 3; i++) mid[i] = c.p[i]+c.dir[i]*38; C.eachLamp(mid, 58, consider);
      const cut = n === NH ? score[NH-1] : 0, F = W.light.flashes; for (let i = 0; i < n; i++) { const l = pick[i], k = .0010*H.amount*l.power*l.gain*Math.min(1, (score[i]-cut)/(score[i]*.35)); for (let a = 0; a < 3; a++) { hp[i*4+a] = l.p[a]; hc[i*3+a] = l.color[a]*k; hn[i*3+a] = l.n[a]; } hp[i*4+3] = l.r*.92; }
      // flash power is in the same unit as lamp gain
      if (F) for (let j = 0; j < 2 && j < F.length && n > 4; j++) { const f = F[F.length-1-j], i = n < NH ? n++ : NH-1-j, k = .0010*H.amount*Math.min(30, f.power)*(1-f.age/f.life); for (let a = 0; a < 3; a++) { hp[i*4+a] = f.p[a]; hc[i*3+a] = f.color[a]*k; hn[i*3+a] = 0; } hp[i*4+3] = Math.min(f.r, 7); } own.hN = n; },
    after(common, scene, into) {
      const w = scene.w>>2, h = scene.h>>2; if (!t || w !== W0 || h !== H0) { G.free(t); t = G.target(G.tex(w, h, { filter: gl.NEAREST })); W0 = w; H0 = h; } own.depthMap = scene.depth; own.px[0] = 1/w; own.px[1] = 1/h;
      // the march starts elsewhere every frame, which the smoothing over time averages out. Without that smoothing it must stand still
      const P = W.post; own.turn = P.on?.taa && P.level !== 7 ? (P.frames ?? 0)%8 : 0; G.bind(t); G.use(glow, common); G.set(glow, own); G.full(); own.src = t.tex; gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, scene.w, scene.h); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE); G.use(lay, common); G.set(lay, own); G.full(); gl.disable(gl.BLEND); } };
  return H;
}
const glassy = b => b.kind === 'sign' || b.kind === 'rail' || b.kind === 'post';
