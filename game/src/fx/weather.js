// Rain, splashes, drips and the small bright motes that hang around signs. Positions are pure functions of time, worked out
// in the vertex shader, so the processor does nothing per drop.
import { MAXF, COMMON, SKY, TORCH } from './glsl.js';
export const RAIN = 3800, NEAR = 1100, SPLASH = 480, DRIPS = 64, MOTES = 72;
const RAIN_VS = `${COMMON}${SKY}${TORCH}uniform vec3 wind,camV;uniform float rain;out vec2 q;out vec3 col;
void main(){int i=gl_InstanceID;vec3 a=h3(i,1,0),b=h3(i,2,0);bool close=i<${NEAR};vec3 box=close?vec3(13.,10.,13.):vec3(44.,30.,44.);gl_Position=vec4(2.,2.,2.,1.);if(b.z>rain)return;
vec3 vel=vec3(wind.x+(b.x-.5)*.7,-mix(8.6,11.6,b.y),wind.z+(a.y-.5)*.7),c=eye+camF*vec3(1.,.55,1.)*box*.38,g=fract(a+(vel*T-c)/box)-.5,p=c+g*box;
if(p.y<skyAt(p.xz).x)return;
vec3 d=(vel-camV)*(1./19.);float l=length(d);d*=min(1.,1.9/l);vec3 p1=p-d;float dist=distance(p,eye),e=gl_VertexID<2?0.:1.;vec3 m=mix(p,p1,e),s=cross(d,m-eye);s/=max(length(s),1e-4);
float w0=close?.0017:.0036,w=max(w0,pix*dist*.62),k=w0/w*(1./(1.+l*.6));vec3 r=abs(g)*2.;float f=(1.-smoothstep(.72,1.,max(r.x,max(r.y,r.z))))*smoothstep(.9,3.,dist);
q=vec2((gl_VertexID&1)*2-1,e);vec3 L=lit(p,3.4)*(close?.58:1.35)+inTorch(p)*.60;L/=1.+.45*max(L.r,max(L.g,L.b));col=L*mix(.35,1.35,a.y*a.y)*k*f*clear(p);gl_Position=vp*vec4(m+s*w*q.x,1.);}`;
const RAIN_FS = `in vec2 q;in vec3 col;out vec4 o;// clamped: with multisampling thin quads are shaded at points outside them, and a negative falloff would draw black
void main(){float a=max(0.,1.-q.x*q.x)*smoothstep(1.,.25,q.y)*smoothstep(0.,.06,q.y);o=vec4(col*a,0.);}`;
// each slot: even instances are a ring lying on the ground, odd ones the little crown of water above it
const SPLASH_VS = `${COMMON}${SKY}${TORCH}uniform float rain;out vec2 q;flat out vec4 k;out vec3 col;
void main(){int i=gl_InstanceID>>1;bool ring=(gl_InstanceID&1)==0;vec3 a=h3(i,7,1);float per=mix(.42,.62,a.z),t=T/per+a.x*9.,cyc=floor(t),f=t-cyc;vec3 r=h3(i,int(cyc),5);gl_Position=vec4(2.,2.,2.,1.);if(r.z>rain)return;
float S=i<${SPLASH/2}?13.:30.;vec2 c=eye.xz+normalize(camF.xz+1e-4)*S*.40,xz=c+(fract(r.xy-c/S)-.5)*S;vec2 h=skyAt(xz);if(h.x<-900.||h.x>eye.y+1.)return;vec3 p=vec3(xz.x,h.x+.012,xz.y);float dist=distance(p,eye);if(dist>34.)return;
bool water=h.y>.5;vec2 g=abs(xz-c)/S*2.;float edge=1.-smoothstep(.8,1.,max(g.x,g.y));q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);
if(ring){float R=water?mix(.10,.42,sqrt(f)):mix(.02,mix(.05,.13,a.y),sqrt(f));k=vec4(0.,f,water?1.:0.,r.z*40.);p.xz+=q*R;col=(lit(p,1.2)+inTorch(p)*.5)*(water?.30:.20)*(1.-f)*(1.-f)*edge;}
else{float u=f*2.6;if(u>1.)return;float s=mix(.018,.046,a.y*a.y)*(water?1.5:1.),w=max(s,pix*dist*1.5);k=vec4(1.,u,a.y,r.z*40.);p+=camR*q.x*w+vec3(0.,(q.y*.5+.5)*w*1.7,0.);col=(lit(p,3.)*.75+inTorch(p)*.5)*(1.-u)*edge*(s/w);}
col*=clear(p);gl_Position=vp*vec4(p,1.);gl_Position.z-=.0004*gl_Position.w;}`;
const SPLASH_FS = `in vec2 q;flat in vec4 k;in vec3 col;out vec4 o;void main(){float a;
if(k.x<.5){float r=length(q),g=atan(q.y,q.x),w=max(fwidth(r)*1.2,.09),n=.55+.45*sin(g*2.+k.w)*sin(g*3.+k.w*1.7);a=smoothstep(w,0.,abs(r-.86))*n;if(k.z>.5)a+=.45*smoothstep(w,0.,abs(r-.45));}
else{float y=q.y*.5+.5,h=4.*k.y*(1.-k.y);vec2 d=vec2(q.x*7.,(y-h*.62)*2.6);a=exp(-dot(d,d))*.8;for(int i=0;i<3;i++){float n=float(i),x=sin(k.w*(1.3+n)+n*2.4)*(.25+.65*k.y),Y=h*(.45+.5*fract(k.w*(1.7+n)));d=(vec2(q.x,y)-vec2(x,Y))*vec2(8.,6.);a+=exp(-dot(d,d))*.9;}a+=exp(-dot(q,q)*3.-y*4.)*.35;}
o=vec4(col*a,0.);}`;
const DRIP_VS = `layout(location=0) in vec4 P;${COMMON}uniform float rain;out vec2 q;flat out float ring;out vec3 col;
void main(){uvec3 s=pcg(floatBitsToUint(P.xyz));vec3 a=vec3(s)*(1./4294967296.);float per=mix(1.1,3.6,a.x)/mix(.35,1.,rain),t=fract(T/per+a.y)*per,fall=sqrt(P.w/4.9),u=t-.55;q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);vec3 p=P.xyz;ring=0.;float dist=distance(p,eye);gl_Position=vec4(2.,2.,2.,1.);
if(u<0.){float g=smoothstep(0.,.55,t)*.006;g=max(g,pix*dist*.6);p+=camR*q.x*g+vec3(0.,q.y*g*1.5-g,0.);col=lit(p,3.)*.9;}
else if(u<fall){float y=4.9*u*u,l=clamp(9.8*u*.028,.012,.28),w=max(.0032,pix*dist*.6);col=lit(P.xyz-vec3(0.,y,0.),3.4)*1.3*(.0032/w);p.y-=y;p+=camR*q.x*w+vec3(0.,q.y*l,0.);}
else if(u<fall+.4){float f=(u-fall)/.4;ring=1.;p.y-=P.w-.014;p.xz+=q*mix(.03,.17,sqrt(f));col=lit(p,1.4)*.5*(1.-f);}
else return;col*=clear(p);gl_Position=vp*vec4(p,1.);gl_Position.z-=.0003*gl_Position.w;}`;
const DRIP_FS = `in vec2 q;flat in float ring;in vec3 col;out vec4 o;void main(){float r=length(q),a=ring>.5?smoothstep(max(fwidth(r)*1.2,.14),0.,abs(r-.82)):max(0.,1.-q.x*q.x)*max(0.,1.-q.y*q.y);o=vec4(col*a,0.);}`;
// motes: warm specks shaken loose by the hum of a sign. They rise, wander and wink out.
const MOTE_VS = `${COMMON}out vec2 q;out vec3 col;
void main(){int i=gl_InstanceID,L=i%${MAXF-4};vec4 l=lp[L];gl_Position=vec4(2.,2.,2.,1.);if(l.w<=0.)return;vec3 a=h3(i,3,9);float per=mix(2.6,5.2,a.x),t=T/per+a.y*7.,c=floor(t),f=t-c;vec3 r=h3(i,int(c),4);
vec3 p=l.xyz+(r-.5)*vec3(2.6,2.4,2.6)+vec3(0.,f*per*.22,0.)+vec3(sin(T*1.3+r.x*40.),sin(T*.9+r.y*40.)*.5,cos(T*1.1+r.z*40.))*.16;float d=distance(p,eye),s=mix(.0035,.0085,r.z*r.z),w=max(s,pix*d*.75),b=pow(.5+.5*sin(T*mix(3.,9.,r.y)+r.x*30.),3.);
q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);vec3 h=lc[L]/30.;col=h*5.5*b*sin(f*3.1416)*(s/w)*clear(p)*smoothstep(.6,1.6,d);gl_Position=vp*vec4(p+(camR*q.x+camU*q.y)*w,1.);}`;
const MOTE_FS = `in vec2 q;in vec3 col;out vec4 o;void main(){float r=dot(q,q);o=vec4(col*max(0.,1.-r)*(1.+2.*exp(-r*6.)),0.);}`;

export function createWeather(W, sky, common) {
  const { G } = W, { gl } = G, rain = G.program('rain', RAIN_VS, RAIN_FS), splash = G.program('splash', SPLASH_VS, SPLASH_FS), drip = G.program('drip', DRIP_VS, DRIP_FS), mote = G.program('mote', MOTE_VS, MOTE_FS);
  // drip points along the lower edges of anything that hangs over a street
  const pts = []; for (const b of W.city.solid.boxes) { const n = b.kind === 'ledge' || b.kind === 'canopy' || b.kind === 'bridge' ? 5 : b.kind === 'sign' ? 1 : 0; if (!n || b.off) continue; const long = b.h[0] > b.h[2] ? 0 : 2, L = b.h[long], S = b.h[2-long], m = Math.min(n, Math.max(1, Math.round(L*.7)));
    for (let k = 0; k < m; k++) for (let s = -1; s < 2; s += 2) { const u = ((k+.5)/m*2-1+Math.sin(b.id*7.3+k*3.1+s)*.3/m)*L, v = s*S*.98, lx = long ? v : u, lz = long ? u : v; pts.push(b.c[0]+lx*b.cos+lz*b.sin, b.c[1]-b.h[1]-.01, b.c[2]-lx*b.sin+lz*b.cos, NaN); } }
  const all = new Float32Array(pts), data = new Float32Array(DRIPS*4), vao = gl.createVertexArray(), buf = gl.createBuffer(); let drips = 0, tick = 0, scan = 0;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null);
  const own = { wind: new Float32Array([.8, 0, .35]), camV: common.camV, rain: .6, skyMap: sky.tex, skyBox: sky.box, bp: new Float32Array(16), bd: new Float32Array(16), bc: new Float32Array(12) }, near = new Float32Array(4), pick = new Int32Array(4);
  // the torches that light the rain: the nearest four of the beams drawn this frame
  const torches = (list, m) => { const c = W.cam.p; let n = 0; for (let i = 0; i < m; i++) { const o = i*12, q = (list[o]-c[0])**2+(list[o+1]-c[1])**2+(list[o+2]-c[2])**2; let j = n < 4 ? n++ : q < near[3] ? 3 : -1; if (j < 0) continue; while (j > 0 && near[j-1] > q) { near[j] = near[j-1]; pick[j] = pick[j-1]; j--; } near[j] = q; pick[j] = o; }
    for (let i = 0; i < 4; i++) { if (i >= n) { own.bp[i*4+3] = 0; continue; } const o = pick[i]; for (let k = 0; k < 4; k++) { own.bp[i*4+k] = list[o+k]; own.bd[i*4+k] = list[o+4+k]; } for (let k = 0; k < 3; k++) own.bc[i*3+k] = list[o+8+k]; } };
  // look for drip points round the camera a slice at a time; the nearest are kept
  const seek = () => { const c = W.cam.p, n = all.length/4; if (!n) return; let dirty = false; for (let k = Math.min(n, 400); k--;) { const i = scan++%n*4, dx = all[i]-c[0], dy = all[i+1]-c[1], dz = all[i+2]-c[2]; if (dx*dx+dy*dy+dz*dz > 484) continue; let have = false; for (let j = 0; j < DRIPS*4; j += 4) if (data[j] === all[i] && data[j+1] === all[i+1] && data[j+2] === all[i+2]) { have = true; break; } if (have) continue;
      let at = -1, far = 500; for (let j = 0; j < DRIPS; j++) { if (j >= drips) { at = j; break; } const q = (data[j*4]-c[0])**2+(data[j*4+1]-c[1])**2+(data[j*4+2]-c[2])**2; if (q > far) { far = q; at = j; } } if (at < 0) continue;
      if (all[i+3] !== all[i+3]) { const g = W.city.solid.ground(all[i], all[i+1]-.02, all[i+2], 60); all[i+3] = g ? g.t : 0; } if (all[i+3] < .8) continue; for (let m = 0; m < 4; m++) data[at*4+m] = all[i+m]; drips = Math.max(drips, at+1); dirty = true; }
    if (dirty) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); } };
  return { own, get drips() { return drips; }, points: all.length/4, torches,
    update() { if (tick++%4 === 0) seek(); },
    draw() {
      if (own.rain > .01) { const less = W.settings?.quality === 'fast'; G.use(rain, common); G.set(rain, own); gl.bindVertexArray(G.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, less ? NEAR+(RAIN-NEAR >> 1) : RAIN); G.use(splash, common); G.set(splash, own); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, less ? SPLASH : SPLASH*2); }
      if (drips && own.dripping !== false) { G.use(drip, common); G.set(drip, own); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, drips); }
      if ((W.light.day?.glow ?? 1) < .1) return;                     // no warm specks at signs that are out
      G.use(mote, common); gl.bindVertexArray(G.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, MOTES); } };
}
