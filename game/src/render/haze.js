// The air of the city, in layers. Street level is clear. From about 45 to 70 m lies a band of haze, lit from below in the colours of the streets under it.
// Above it the air is cold and clear, and from about 200 m tower tops go into low cloud. Lamps have halos, and searchlights cut through all of it.
// Everything here is laid over the finished picture by depth, so any solid thing in the game gets it for free: draw with LIGHT and end with fogged().
// What it costs: a picture a third as wide and high gathers light (band, beams, and one small patch per lamp for its halo), a second of that size puts it together with the reflections of wet.js,
// mist, low cloud and the soft effects, then one full-size pass lays the result over: three reads for most pixels, five more where a near thing stands before a far one. Nothing marches, nothing needs noise or smoothing over time.
import { FULL } from '../engine/gl.js';
import { TINT, PANO } from './air.js';
export const NH = 48, NB = 4, THIRD = 3;
const MID = 57, THICK = 12;                    // the band: middle and half thickness, metres
const ROOF0 = 188, ROOF1 = 288, MIST0 = -5.3, MISTH = 7.4;                       // low cloud thickens evenly between these heights; mist lies below, thinning over MISTH
// how much haze lies below a height, for each layer. The same three stand in JS (rise, here) for the height of the eye
const LAYERS = `float bandF(float y){float x=(y-${MID}.)/${THICK}.;return ${THICK}.*x*inversesqrt(1.+x*x);}
float roofF(float y){float t=clamp((y-${ROOF0}.)*${(1/(ROOF1-ROOF0)).toFixed(4)},0.,1.);return ${((ROOF1-ROOF0)/2).toFixed(1)}*t*t+max(y-${ROOF1}.,0.);}
float mistF(float y){float t=clamp((y+${-MIST0})/${MISTH.toFixed(1)},0.,1.);return min(y+${-MIST0},0.)+${MISTH.toFixed(1)}*(t-.5*t*t);}`;
const F = { band: y => { const x = (y-MID)/THICK; return THICK*x/Math.sqrt(1+x*x); }, roof: y => { const t = Math.max(0, Math.min(1, (y-ROOF0)/(ROOF1-ROOF0))); return (ROOF1-ROOF0)/2*t*t+Math.max(y-ROOF1, 0); }, mist: y => { const t = Math.max(0, Math.min(1, (y-MIST0)/MISTH)); return Math.min(y-MIST0, 0)+MISTH*(t-.5*t*t); } };
const EYE = `uniform vec3 rise,here;
#define ALONG(F,i) (iy!=0.?(F(P.y)-rise[i])*iy:here[i]*d)
`;
// band and searchlights. Alpha is the distance, for the pass that lays this over the picture
const GLOW = `uniform highp sampler2D depthMap;uniform sampler2D streets,ripple;uniform mat4 inv;uniform vec2 full;uniform vec3 eye,fogCol;uniform float time,band;uniform vec4 bo[${NB}],ba[${NB}];uniform vec3 bc[${NB}];out vec4 o;${TINT}${LAYERS}${EYE}
void main(){ivec2 px=min(ivec2(gl_FragCoord.xy)*${THIRD}+1,ivec2(full)-1);float z=texelFetch(depthMap,px,0).r;vec4 w=inv*vec4(vec3((vec2(px)+.5)/full,z)*2.-1.,1.);vec3 P=w.xyz/w.w,r=P-eye;float d=length(r);r/=d;if(z>=1.){d=1400.;P=eye+r*d;}vec3 c=vec3(0.);
float y=P.y-eye.y,iy=abs(y)>.4?d/y:0.,A=ALONG(bandF,0)*.0074*band;
// the band: how much of it lies on the way is known exactly; its light is looked up at two places, near and halfway in
if(A>.004){float iv=1./(abs(r.y)<1e-4?1e-4:r.y),t0=(${MID-22}.-eye.y)*iv,t1=(${MID+22}.-eye.y)*iv,lo=clamp(min(t0,t1),0.,d),L=clamp(max(t0,t1),0.,d)-lo;vec3 cold=fogCol*vec3(.30,.47,.50),l=vec3(0.);float a=lo+min(L*.2,30.),b=lo+min(L*.55,150.);
for(int i=0;i<2;i++){float t=i==0?a:b;vec3 p=eye+r*t,s=textureLod(streets,p.xz/512.+.5,0.).rgb;l+=s*smoothstep(.25,1.5,max(s.r,max(s.g,s.b)))*mix(.125,.006,smoothstep(-2.,.4,(p.y-${MID}.)/${THICK}.))*exp(-t*.013);}l*=dayK.y;if(dayK.x>0.)cold=mix(cold,fogTint(r)*.96,dayK.x);          // by day the band is a thin bright veil in the colour of the air
vec3 q=eye+r*b;float n=textureLod(ripple,q.xz*.0031+time*.0002,0.).b;l=mix(l*.5+cold,fogTint(r)*1.04,smoothstep(240.,820.,b*2.));c=l*(1.-exp(-A*mix(.55+.9*n,1.,smoothstep(120.,400.,b))));}
// searchlights: how near each line of sight passes the beam, and how thick the air is there; and a pool of light where one lands
for(int i=0;i<${NB};i++){if(bo[i].w<=0.)continue;vec3 X=ba[i].xyz,v=eye-bo[i].xyz;float ad=dot(X,r),k=max(1.-ad*ad,.002),a=dot(v,X),b=dot(v,r),s=clamp((a-b*ad)/k,0.,ba[i].w),t=clamp(s*ad-b,0.,d);s=clamp(a+t*ad,0.,ba[i].w);vec3 q=v+r*t-X*s;float R=1.6+s*.020,h=dot(q,q)/(R*R);
if(h<3.4){float y=eye.y+r.y*t,g=(y-${MID}.)/${THICK+4}.,air=.22+1.5*band/(1.+g*g*g*g)+1.2*smoothstep(170.,330.,y),m=max(-ad,0.);m*=m*m;c+=bc[i]*exp(-h*1.6)*min(R*1.6*inversesqrt(k),40.)*(2.6/(R+1.))*air*(1.+2.5*m*m)*exp(-t*.0016)*smoothstep(0.,X.y<0.?120.:14.,s)*smoothstep(ba[i].w+1.,ba[i].w*.86,s);}
if(z<1.){vec3 e=P-bo[i].xyz;float s=dot(e,X);if(s>0.&&s<ba[i].w+9.){float g=length(e-X*s)/(1.6+s*.020);if(g<1.15)c+=vec3(.034,.046,.055)*smoothstep(1.15,.75,g)*bo[i].w;}}}
o=vec4(c,d);}`;
// one patch per lamp; the light along the line of sight is summed up exactly. The patch reaches only as far as the light is stronger than the eye can tell (LEAST by night, ten times that against a bright day), and fades out over its last part.
// Its size is searched here, four corners a lamp, so that no pixel is painted for nothing. A lamp too weak to be seen gets no patch at all
const LEAST = '.0006';
const HALO_VS = `uniform mat4 vp;uniform vec4 dayK;uniform vec3 eye;uniform vec4 hp[${NH}];uniform vec3 hc[${NH}],hn[${NH}];uniform float fogDen;out vec3 v;flat out vec4 q;flat out vec3 c,n;flat out float far;
float most(float h,float R){float H=h*h+.55,k=1.-h*h/(R*R);return 2.*(1./H+.022*inversesqrt(H+2.))*k*k;}
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;int i=gl_InstanceID;vec3 f=hp[i].xyz-eye;float R=hp[i].w,l=length(f);n=hn[i];c=hc[i]*exp(-l*fogDen*1.2)*dayK.y;
float C=max(c.r,max(c.g,c.b)),E=${LEAST}*(1.+9.*dayK.x),lo=0.,hi=R;if(C*most(0.,R)<=E){gl_Position=vec4(2.,2.,2.,1.);return;}for(int j=0;j<7;j++){float m=(lo+hi)*.5;if(C*most(m,R)>E)lo=m;else hi=m;}far=hi*hi;float e=sqrt(max(l*l-far,l*l*.04));vec3 z=f/max(l,1e-3),x=normalize(abs(z.y)>.99?vec3(1.,0.,0.):vec3(z.z,0.,-z.x)),y=cross(z,x);
q=vec4(f,R);v=f+(x*k.x+y*k.y)*hi*l/e;gl_Position=vp*vec4(eye+v,1.);}`;
const HALO = `uniform highp sampler2D depthMap;uniform vec2 full,nearFar;uniform vec3 look;in vec3 v;flat in vec4 q;flat in vec3 c,n;flat in float far;out vec4 o;
void main(){vec3 d=normalize(v);float R=q.w,b=dot(q.xyz,d),h2=dot(q.xyz,q.xyz)-b*b;if(h2>=far)discard;float z=texelFetch(depthMap,min(ivec2(gl_FragCoord.xy)*${THIRD}+1,ivec2(full)-1),0).r,D=min(nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x))/max(dot(d,look),.05),150.);if(D<b-R)discard;
float H=max(h2,0.)+.55,e=D-b,I=(e*inversesqrt(H+e*e)+b*inversesqrt(H+b*b))*(1./H+.022*inversesqrt(H+2.)),k=1.-h2/(R*R);vec3 l=d*clamp(b,0.,D)-q.xyz;o=vec4(c*max(I,0.)*k*k*min(1.,(1.-h2/far)*3.)*(.60+.40*dot(l,n)/(length(l)+.4)),0.);}`;
// all that lies between the eye and a thing, for one small pixel: air, reflections, low cloud, mist and the soft effects. rgb is light to add, a what the thing behind is multiplied by
const VEIL = `uniform highp sampler2D air;uniform sampler2D wetMap,soft,streets,domeA,domeB,ripple;uniform int softOn;uniform mat4 inv;uniform vec3 eye,fogCol;uniform vec2 full;uniform float phase,band,roof,roofSky,mist,time;out vec4 o;${TINT}${PANO}${LAYERS}${EYE}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),px=min(p*${THIRD}+1,ivec2(full)-1);vec4 w=inv*vec4((vec2(px)+.5)/full*2.-1.,0.,1.),s=texelFetch(air,p,0);vec3 r=normalize(w.xyz/w.w-eye),c=s.rgb,m=texelFetch(wetMap,p,0).rgb;float d=s.a;bool sky=d>=1399.;vec3 P=eye+r*d;vec4 q=softOn>0?texelFetch(soft,p,0):vec4(0.,0.,0.,1.);
float y=P.y-eye.y,iy=abs(y)>.4?d/y:0.,A=ALONG(bandF,0)*.0066*band,T=1.;
if(max(P.y,eye.y)>${ROOF0}.){float K=ALONG(roofF,1)*(sky?roofSky:roof*.019);if(K>.002){vec2 e=pano(r);vec4 s=mix(textureLod(domeA,e,0.),textureLod(domeB,e,0.),phase);T=exp(-A);vec3 up=fogCol*.45*s.a+s.rgb+vec3(.006,.008,.010);if(dayK.x>0.)up=mix(up,s.rgb+dayAir(r)*s.a,dayK.x);c+=mix(up,fogTint(r),exp(-max(r.y,0.)*9.))*(1.-exp(-K))*T;A+=K;}}
if(mist>.01){float e=exp(-ALONG(mistF,2)*mist*.085*(.35+1.3*textureLod(ripple,P.xz*.011+time*.004,0.).b));c+=mix(textureLod(streets,P.xz/512.+.5,0.).rgb*.055*dayK.y+mix(fogCol*.6,dayHor*.45+dayGlow*.05,dayK.x),fogTint(r),smoothstep(120.,480.,d))*(1.-e);T=exp(-A)*e;}else T=exp(-A);
c+=m*T;
// steam, smoke and torch light of the effects: q.rgb is light to add, q.a what everything behind is multiplied by, over 1 in the light of a torch
if(softOn>0){float k=q.a>1.?1.+1.15*(1.-exp((1.-q.a)*.78)):q.a;c=c*k+q.rgb;T*=k;}o=vec4(c,T);}`;
// one read of depth and two of the small pictures for most pixels, five more where a near thing stands before a far one. Nothing is worked out here, so another pass that touches every pixel can take it over
const LAY = `uniform highp sampler2D air,depthMap;uniform sampler2D veil;uniform vec2 full,low,nearFar,slope;out vec4 o;
void main(){vec2 f=gl_FragCoord.xy,u=f/(${THIRD}.*low),t=(f/full*2.-1.)*slope;float z=texelFetch(depthMap,ivec2(f),0).r,d=z>=1.?1400.:nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x))*sqrt(1.+dot(t,t));
if(abs(textureLod(air,u,0.).a-d)<.10*d+.05){o=textureLod(veil,u,0.);return;}
ivec2 a=ivec2(f/${THIRD}.-.5),M=ivec2(low)-1,g=a;float e=1e9;for(int k=0;k<4;k++){ivec2 b=clamp(a+ivec2(k&1,k>>1),ivec2(0),M);float q=abs(texelFetch(air,b,0).a-d);if(q<e){e=q;g=b;}}o=texelFetch(veil,g,0);}`;
// a small target of our own: from the picture's stock where there is one, so that nothing is built while playing
const PLAIN = {}; export const small = (W, hold, name, w, h, opt = PLAIN) => { if (W.post.keep) return W.post.keep(name, w, h, opt); const t = hold[name]; if (t && t.w === w && t.h === h) return t; W.G.free(t); return hold[name] = W.G.target(W.G.tex(w, h, opt)); };
export const fresh = gl => gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
export function createHaze(W, C, air) {
  const { G } = W, { gl } = G, f32 = n => new Float32Array(n), glow = G.program('haze', FULL, GLOW), halo = G.program('halos', HALO_VS, HALO), veil = G.program('hazeVeil', FULL, VEIL), lay = G.program('hazeLay', FULL, LAY), hold = {}, hp = f32(NH*4), hc = f32(NH*3), hn = f32(NH*3), pick = new Array(NH).fill(null), score = f32(NH);
  // light rising from the streets, 8 m to a cell over 512 m. A slice of the lamps is summed each frame, so it follows drained blocks within a second
  const M = 64, sum = f32(M*M*3), px = f32(M*M*4), kern = [-2, -1, 0, 1, 2].map(i => Math.exp(-i*i*64/300)); let turn = 0; const FAR = [.62, .42, .27];
  const gather = n => { for (; n-- > 0;) { const l = C.lamps[turn++]; if (l) { const k = l.power*l.gain*(l.p[1] > 75 ? .25 : 1)/150, x = Math.floor(l.p[0]/8)+M/2, z = Math.floor(l.p[2]/8)+M/2; if (k > 0) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = x+i, b = z+j; if (a < 1 || b < 1 || a > M-2 || b > M-2) continue; const o = (b*M+a)*3, w = k*kern[i+2]*kern[j+2]; sum[o] += l.color[0]*w; sum[o+1] += l.color[1]*w; sum[o+2] += l.color[2]*w; } }
      if (turn >= C.lamps.length) { turn = 0; for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) { const o = b*M+a, e = Math.min(1, Math.max(0, (Math.max(Math.abs(a-31.5), Math.abs(b-31.5))-25)/5)); for (let q = 0; q < 3; q++) px[o*4+q] = Math.min(2.5, sum[o*3+q])*(1-e)+FAR[q]*e; } sum.fill(0); if (streets) { gl.bindTexture(gl.TEXTURE_2D, streets.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, M, M, gl.RGBA, gl.FLOAT, px); } return; } } };
  let streets = null; gather(C.lamps.length+1); streets = G.tex(M, M, { type: gl.FLOAT, data: px });
  // searchlights. Two look down from the heights, two up from the far city. aim(p) turns one on a point, aim(null) lets it wander again
  // What changes every frame stands in typed arrays and locals, so that steering them makes no garbage
  const P = new Float64Array(NB*3), D = new Float64Array(NB*3), LEN = new Float64Array(NB).fill(400), WANT = new Float64Array(NB).fill(400), ON = new Float64Array(NB).fill(1), then = new Float64Array(1), aimed = [0, .5, 0];
  const beams = [[[-238, 236, 70], 1, 0], [[150, 262, 190], 1, 2.1], [[455, 118, 300], -1, 4.4], [[-470, 104, 60], -1, 1.2]].map(([p, down, w], i) => { P.set(p, i*3); D[i*3+1] = -1; return { p, down: down > 0, w, d: D.subarray(i*3, i*3+3), get len() { return LEN[i]; }, power: 1, next: null, target: null, color: [.62, .84, 1], aim(q) { this.target = q; } }; });
  const bo = f32(NB*4), ba = f32(NB*4), bc = f32(NB*3), own = { depthMap: null, ripple: air.ripple, streets, hp, hc, hn, hN: 0, air: null, wetMap: null, soft: null, softOn: 0, veil: null, slope: f32(2), full: f32(2), low: f32(2), look: f32(3), rise: f32(3), here: f32(3), bo, ba, bc, band: 1, roof: 1, roofSky: 0, mist: 0 }; let n = 0, cam = null, tick = 0;
  const steer = () => {
    const now = W.time; let dt = now-then[0]; then[0] = now; dt = dt > .1 ? .1 : dt > 0 ? dt : 0;
    for (let i = 0; i < NB; i++) {
      const b = beams[i], g = b.target, T = now*.10+b.w*3, i3 = i*3, i4 = i*4; let jump = false, f = dt*(b.next ? 7 : 3); ON[i] += ((b.next ? 0 : 1)-ON[i])*(f < 1 ? f : 1);
      if (b.next && ON[i] < .04) { P.set(b.next, i3); b.p = b.next; b.next = null; jump = true; }
      const px = P[i3], py = P[i3+1], pz = P[i3+2]; let x, y, z; if (g) { x = g[0]-px; y = g[1]-py; z = g[2]-pz; } else if (b.down) { x = Math.cos(T)*130-px; y = 4-py; z = Math.sin(T*.77+b.w)*150-pz; } else { x = Math.cos(T*.9)*.55-(px > 0 ? .25 : -.25); y = 1; z = Math.sin(T*.7)*.55; }
      const l = Math.sqrt(x*x+y*y+z*z) || 1, e = jump ? 1 : 1-Math.exp(-dt*(g ? 2.4 : .8)); let dx = D[i3], dy = D[i3+1], dz = D[i3+2]; dx += (x/l-dx)*e; dy += (y/l-dy)*e; dz += (z/l-dz)*e; const q = 1/(Math.sqrt(dx*dx+dy*dy+dz*dz) || 1); D[i3] = dx *= q; D[i3+1] = dy *= q; D[i3+2] = dz *= q;
      if (jump || (tick&15) === i*4) { WANT[i] = 640; if (b.down || g) { aimed[0] = dx; aimed[1] = dy; aimed[2] = dz; const h = C.solid.ray(b.p, aimed, 640, glassy); if (h) WANT[i] = h.t; } }
      f = dt*9; LEN[i] += (WANT[i]-LEN[i])*(f < 1 ? f : 1); const k = H.beams*(C.sky?.day?.dayK[1] ?? 1)*b.power*ON[i], c = b.color, o = k*.0080;
      bo[i4] = px; bo[i4+1] = py; bo[i4+2] = pz; bo[i4+3] = k; ba[i4] = dx; ba[i4+1] = dy; ba[i4+2] = dz; ba[i4+3] = LEN[i]; bc[i3] = c[0]*o; bc[i3+1] = c[1]*o; bc[i3+2] = c[2]*o;
    } };
  const mid = [0, 0, 0], consider = l => { if (l.power < .02 || l.kind === 'window') return; const p = cam.p, x = l.p[0]-p[0], y = l.p[1]-p[1], z = l.p[2]-p[2], b = x*cam.dir[0]+y*cam.dir[1]+z*cam.dir[2], q = x*x+y*y+z*z; if (b < -l.r) return; const s = l.power*l.gain*l.r/(q+160)*(b < 0 ? .5 : 1); if (n === NH && s <= score[NH-1]) return; let j = n < NH ? n++ : NH-1; while (j > 0 && score[j-1] < s) { score[j] = score[j-1]; pick[j] = pick[j-1]; j--; } score[j] = s; pick[j] = l; };
  const H = { amount: 1, band: .95, roof: 1, mist: 0, beams: 1, lights: beams,
    // turns the best searchlight on a point [x, y, z]: one with a clear line to it, those above the ward first. If towers stand in every way, one light goes out and comes back from a free place in the clouds. Returns that light; light.aim(null) lets it go, light.aim(p) follows
    aim(p) { const free = beams.filter(b => !b.target), seen = q => C.solid.clear(q, [p[0], p[1]+1.2, p[2]], glassy); let b = free.find(b => seen(b.p)); if (!b) { b = free[0] ?? beams[0]; for (let i = 0; i < 24 && !b.next; i++) { const a = i*2.4, r = 60+i*7, q = [p[0]+Math.cos(a)*r, 250, p[2]+Math.sin(a)*r]; if (seen(q)) b.next = q; } } b.aim(p); return b; }, get count() { return own.hN; },
    update(c) {
      cam = c; n = 0; tick++; gather(Math.ceil(C.lamps.length/50)); steer(); own.band = H.band*(1-.84*(C.sky?.day?.dayK[0] ?? 0)); own.roof = H.roof; own.mist = H.mist; for (let i = 0; i < 3; i++) mid[i] = c.p[i]+c.dir[i]*38; C.eachLamp(mid, 58, consider);
      const cut = n === NH ? score[NH-1] : 0, F = W.light.flashes; for (let i = 0; i < n; i++) { const l = pick[i], k = .0010*H.amount*l.power*l.gain*Math.min(1, (score[i]-cut)/(score[i]*.35)); for (let a = 0; a < 3; a++) { hp[i*4+a] = l.p[a]; hc[i*3+a] = l.color[a]*k; hn[i*3+a] = l.n[a]; } hp[i*4+3] = l.r*.92; }
      // flash power is in the same unit as lamp gain
      if (F) for (let j = 0; j < 2 && j < F.length && n > 4; j++) { const f = F[F.length-1-j], i = n < NH ? n++ : NH-1-j, k = .0010*H.amount*Math.min(30, f.power)*(1-f.age/f.life); for (let a = 0; a < 3; a++) { hp[i*4+a] = f.p[a]; hc[i*3+a] = f.color[a]*k; hn[i*3+a] = 0; } hp[i*4+3] = Math.min(f.r, 7); } own.hN = n; },
    // into: the colour of the resolved picture, without its depth. wetMap: the reflections, a third of the size, already multiplied by how much each place mirrors
    after(common, scene, into, wetMap) {
      const w = Math.max(1, Math.floor(scene.w/THIRD)), h = Math.max(1, Math.floor(scene.h/THIRD)), t = small(W, hold, 'haze', w, h), e = common.eye[1], g = cam.dir, l = 1/(Math.sqrt(g[0]*g[0]+g[1]*g[1]+g[2]*g[2]) || 1), u = Math.max(0, Math.min(1, (e-205)/45));
      own.depthMap = scene.depth; own.full[0] = scene.w; own.full[1] = scene.h; own.low[0] = w; own.low[1] = h; own.look[0] = g[0]*l; own.look[1] = g[1]*l; own.look[2] = g[2]*l; own.roofSky = own.roof*.019*u*u*(3-2*u);
      own.rise[0] = F.band(e); own.rise[1] = F.roof(e); own.rise[2] = F.mist(e); own.here[0] = (F.band(e+.2)-F.band(e-.2))*2.5; own.here[1] = (F.roof(e+.2)-F.roof(e-.2))*2.5; own.here[2] = (F.mist(e+.2)-F.mist(e-.2))*2.5;
      gl.disable(gl.BLEND); G.bind(t); fresh(gl); G.use(glow, common); G.set(glow, own); G.full(); gl.enable(gl.BLEND);
      if (own.hN && common.dayK[1] > .01) { gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); G.use(halo, common); G.set(halo, own); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, own.hN); }
      // the soft effects, painted by fx in the same small size. They read the distance from our alpha. null: nothing soft in view
      const soft = W.fx?.soften?.(cam, t, w, h) ?? null; own.softOn = soft ? 1 : 0; own.soft = soft ?? W.post.black; gl.enable(gl.BLEND);
      own.air = t.tex; own.wetMap = wetMap; const q = small(W, hold, 'veil', w, h), m = common.vp; gl.disable(gl.BLEND); G.bind(q); fresh(gl); G.use(veil, common); G.set(veil, own); G.full();
      own.veil = q.tex; own.slope[0] = 1/Math.sqrt(m[0]*m[0]+m[4]*m[4]+m[8]*m[8]); own.slope[1] = 1/Math.sqrt(m[1]*m[1]+m[5]*m[5]+m[9]*m[9]); gl.enable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, scene.w, scene.h); gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE); G.use(lay, common); G.set(lay, own); G.full(); gl.disable(gl.BLEND); } };
  return H;
}
const glassy = b => b.kind === 'sign' || b.kind === 'rail' || b.kind === 'post';
