// Shared lighting. Every surface shader includes LIGHT and calls shade(); W.light.uniforms(focus) supplies the values for something at `focus`.
// Soft light comes from the baked probes (probes.js), hard light from the nearest lamps that can really see the focus.
// Moon shadows and layered fog are written in moon.js and air.js and joined in here, so one include gives a shader everything.
import { createProbes, SAMPLE } from './probes.js';
import { MOON } from './moon.js';
import { FOG } from './air.js';
import { COVER, createCover } from './cover.js';
export const MAXL = 16;
export const LIGHT = `
uniform vec3 eye,moonDir,moonCol,skyCol,groundCol,skyLean,lampSoft,lampLean,fogCol;uniform float fogDen,wet,time,moonSeen;uniform vec4 lampP[${MAXL}];uniform vec3 lampC[${MAXL}];uniform int lampN;uniform vec4 folk[8];uniform int folkN;
uniform float skyGain,poolKnee;uniform vec3 rimCol;
// how much brighter the baked skylight is shown than it was baked, on walls and people alike. W.light.skyGain
#define SKYGAIN skyGain
// soft lamp light keeps its strength where it is strong and falls away faster where it is weak, so lamps make pools and not an even wash. W.light.pools sets the knee, 0 is off
vec3 pools(vec3 e){float y=dot(e,vec3(.25,.6,.15));return e*(y*(1.+poolKnee)/(y+poolKnee+1e-5));}
// a hard, cold edge from above, as if from searchlights and light strips over the roofs, for trims, rails and tanks. open: 0 to 1, how much sky this point sees
vec3 coldRim(vec3 n,vec3 v,float open){float e=1.-max(dot(n,v),0.);return rimCol*open*smoothstep(-.2,.7,n.y)*e*e*e;}
${MOON}${COVER}
${FOG}
float D_(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d+1e-5);}
float V_(float nl,float nv,float a){float k=a*.5+.06;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
// wide: how large the lamp looks from here, so a sign leaves a broad gleam and not a pinprick
vec3 brdfW(vec3 n,vec3 v,vec3 l,vec3 alb,float rough,float metal,float wide){float nl=max(dot(n,l),0.);if(nl<=0.)return vec3(0.);vec3 h=normalize(v+l);float nv=max(dot(n,v),.02),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),b=max(rough*rough,.02),a=min(b+wide,1.);vec3 f0=mix(vec3(.04),alb,metal),F=f0+(1.-f0)*pow(1.-vh,5.);return (alb*(1.-metal)*(1.-F)/3.1416+F*D_(nh,a)*(b/a)*V_(nl,nv,a))*nl;}
vec3 brdf(vec3 n,vec3 v,vec3 l,vec3 alb,float rough,float metal){return brdfW(n,v,l,alb,rough,metal,0.);}
// soft light on a surface that faces n: a colour and the way it leans (length 0: from everywhere, 1: from one side). The same curves as the props in draw.js
vec3 ambient(vec3 n){float k=length(skyLean),j=length(lampLean),w=.5+.5*dot(n,skyLean)/max(k,1e-4);return SKYGAIN*mix(groundCol,skyCol,n.y*.5+.5)*((1.-k)*.25+k*w*w*.9)+pools(lampSoft*((1.-j)*.25+j*max(dot(n,lampLean)/max(j,1e-4)*.86+.14,0.)));}
// what a surface mirrors of its surroundings, already blurred by how rough it is
vec3 glossy(vec3 n,vec3 v,vec3 alb,float rough,float metal){float nv=max(dot(n,v),0.);vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return ambient(reflect(-v,n))*(mix(vec3(.04),alb,metal)*(r.z-1.04*a)+r.w+1.04*a);}
vec3 lamps(vec3 p,vec3 n,vec3 v,vec3 alb,float rough,float metal){vec3 c=vec3(0.);for(int i=0;i<lampN;i++){vec3 d=lampP[i].xyz-p;float r=lampP[i].w,q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);if(w<=0.)continue;float s=inversesqrt(q);c+=brdfW(n,v,d*s,alb,rough,metal,min(.12*s,.4))*lampC[i]*w*w/(q+.6);}return c;}
// How the people standing near p (folk: feet and height) take light from it. x: from lamps that shine along l (towards the light), y: from the open sky. 1 is untouched.
// Each person is one upright capsule: a soft cone towards the lamp for x, closeness for y. Far people cost one distance test
vec2 bodyShade(vec3 p,vec3 n,vec3 l){vec2 s=vec2(1.);for(int i=0;i<folkN;i++){float h=folk[i].w;vec3 o=p-folk[i].xyz;float q=dot(o,o);if(q>12.)continue;float f=1.-smoothstep(5.,12.,q),y=clamp(o.y,.12,h-.2);vec3 w=vec3(-o.x,y-o.y,-o.z);float d=dot(w,w);
s.y*=1.-.72*f*(.5+.5*dot(n,w)*inversesqrt(d+1e-4))*.10/(d+.10);
float a=dot(o,l),t=max((l.y*o.y-a)/max(1.-l.y*l.y,.03),0.);y=clamp(o.y+l.y*t,.2,h-.25);t=max(y*l.y-a,0.);float r=length(o+l*t-vec3(0.,y,0.));s.x*=1.-.78*f*(1.-smoothstep(-.35,1.,(r-.24)/(.10+.42*t)))*smoothstep(0.,.12,t);}return s;}
// moonlight at a point: the live shadow map near the hero, what this person was found to see farther out
float moonHere(vec3 p,vec3 n){return moonAt.w>0.?mix(moonSeen,moonlit(p,n)*cover(p).y,moonNear(p)):moonSeen;}
vec3 shade(vec3 p,vec3 n,vec3 v,vec3 alb,float rough,float metal,float ao){return (alb*(1.-metal)*ambient(n)+glossy(n,v,alb,rough,metal))*ao+brdf(n,v,moonDir,alb,rough,metal)*moonCol*moonHere(p,n)+lamps(p,n,v,alb,rough,metal);}
`;
// The cold edge on people: two lamps above and behind them as the camera sees it. In the open it is always there a little, like light from the towers; in the dark it is full, so a fight in a drained block can be read.
// dark, lit: light on the person at which it is full and at rest; rest: how much is left in lit places under open sky; near, far: metres from the camera; fill: extra skylight in the dark
export const EDGE = { dark: .02, lit: .07, rest: .2, power: 11, near: 15, far: 28, fill: 1.2 };
const VIEW = 40, NEAR = 26, RAYS = 2;                                                       // people remembered at once, lamps weighed for each, sight lines tested per person per frame
export function createLight(W) {
  const over = createCover(W.G), f32 = n => new Float32Array(n), P = f32(MAXL*4), C = f32(MAXL*3), S = f32(SAMPLE), near = new Array(NEAR).fill(null), raw = f32(NEAR), eff = f32(NEAR), order = new Int32Array(NEAR), near8 = f32(8);
  const U = { eye: null, skyGain: 1, poolKnee: 0, rimCol: null, fogDen: 0, wet: 1, time: 0, moonDir: null, moonCol: f32(3), skyCol: f32(3), groundCol: f32(3), skyLean: f32(3), lampSoft: f32(3), lampLean: f32(3), fogCol: null, moonSeen: 1, moonMap: W.post.black, moonVP: new Float32Array(16), moonAt: f32(4), coverMap: over.tex, lampP: P, lampC: C, lampN: 0, folk: f32(32), folkN: 0 };
  let views = null, probes = null, known = 0, wired = 0, checked = 0, n = 0, fx = 0, fy = 0, fz = 0;
  const setup = () => { probes = createProbes(W.city); known = W.city.solid.boxes.length; const c = wired = W.city.lamps.length; views = Array.from({ length: VIEW }, () => ({ x: 1e9, y: 0, z: 0, frame: -1e9, t: 0, moon: 1, moonTo: 1, ask: 0, S: f32(SAMPLE), see: f32(c), to: f32(c), when: new Int32Array(c) })); };
  // the strongest lamps around the focus, best first
  const consider = l => { if (l.power <= .01) return; const x = l.p[0]-fx, y = l.p[1]-fy, z = l.p[2]-fz, q = x*x+y*y+z*z; if (q > l.r*l.r) return; const s = l.power*l.gain/(q+4); if (n === NEAR && s <= raw[NEAR-1]) return; let i = n < NEAR ? n++ : NEAR-1; while (i > 0 && raw[i-1] < s) { raw[i] = raw[i-1]; near[i] = near[i-1]; i--; } raw[i] = s; near[i] = l; };
  // whose light is this? The view that was nearest a moment ago, else the one unused for longest
  const viewAt = () => { let best = null, bd = 9, old = views[0]; for (let i = 0; i < VIEW; i++) { const v = views[i]; if (v.frame < old.frame) old = v; if (v.frame < W.frame-30) continue; const x = v.x-fx, y = v.y-fy, z = v.z-fz, d = x*x+y*y+z*z; if (d < bd) { bd = d; best = v; } } if (best) return best; old.when.fill(-1e6); old.frame = -1e9; return old; };
  // can the focus see this lamp? Asked in turn from the chest, the hips and the head and averaged, so a passing post or stall dims the light a little instead of switching it.
  // The last stretch is skipped, because a lamp sits in or on its own housing
  const sight = (v, l, now, first) => { const h = first ? 0 : (v.ask++%3-1)*.6, dx = l.p[0]-fx, dy = l.p[1]-fy-h, dz = l.p[2]-fz, k = Math.max(0, 1-.55/Math.max(Math.sqrt(dx*dx+dy*dy+dz*dz), .01)), o = probes.blocked(fx, fy+h, fz, fx+dx*k, fy+h+dy*k, fz+dz*k) ? 0 : 1, id = l.id; if (first) v.see[id] = v.to[id] = o; else v.to[id] += (o-v.to[id])*.4; v.when[id] = now; };
  // the eight people nearest the camera, for bodyShade
  const crowd = () => { const c = W.cam.p, f = U.folk, d = near8; let k = 0; for (const a of W.actors) { if (a.hidden) continue; const x = a.p[0]-c[0], y = a.p[1]-c[1], z = a.p[2]-c[2], q = x*x+y*y+z*z; if (q > 6400) continue; let i = k; if (k < 8) k++; else { i = 0; for (let j = 1; j < 8; j++) if (d[j] > d[i]) i = j; if (d[i] <= q) continue; } d[i] = q; f[i*4] = a.p[0]; f[i*4+1] = a.p[1]; f[i*4+2] = a.p[2]; f[i*4+3] = (a.h ?? 1.8)*(a.crouch ? .7 : 1); } U.folkN = k; };
  const behind = [0, 0, 0], light = c => c[0]*.2+c[1]*.7+c[2]*.1, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); }, falloff = l => { const x = l.p[0]-fx, y = l.p[1]-fy, z = l.p[2]-fz, q = x*x+y*y+z*z, w = Math.max(0, 1-q*q/(l.r**4)); return w*w/(q+.6); };
  const put = (i, p, r, c, k) => { P[i*4] = p[0]; P[i*4+1] = p[1]; P[i*4+2] = p[2]; P[i*4+3] = r; C[i*3] = c[0]*k; C[i*3+1] = c[1]*k; C[i*3+2] = c[2]*k; };
  // moonDir is the direction the bake uses (MOON in tools/city_scene.py): keep the two the same, or baked and live shadows disagree
  // moonGain: how much brighter moonlight is shown than it was baked. It reaches walls, water and people through uniforms(); clouds and effects read moonCol itself
  const L = { skyGain: 1.1, pools: .05, rimCol: [.46, .80, 1], moonGain: 2.2, flashes: [], moonDir: [-.4607, .6801, .5704], moonCol: [.20, .30, .42], skyCol: [.030, .055, .085], groundCol: [.022, .020, .026], fogCol: [.020, .040, .058], fogDen: .0042, wet: 1,
    // short-lived lights (sparks, dashes, muzzle light): W.light.flash({p, color, r, power, life})
    flash: f => { L.flashes.push({ life: .2, age: 0, r: 8, power: 1, color: [1, .6, .25], ...f }); },
    update: dt => { let k = 0; for (let i = 0; i < L.flashes.length; i++) { const f = L.flashes[i]; f.age += dt; if (f.age < f.life) L.flashes[k++] = f; } L.flashes.length = k; crowd(); },
    // towers and roads above the ward that are not in the bake shade it: boxes { c, h (half sizes), yaw }. About 0.35 s for 70 boxes, so call it once, while loading
    cover: boxes => over.set(boxes, L.moonDir),
    // is there a clear line between two points, as far as light goes?
    clear: (a, b) => { if (!probes) setup(); return !probes.blocked(a[0], a[1], a[2], b[0], b[1], b[2]); },
    // baked soft light at a point: fills out (a Float32Array of 13, see probes.js), or returns false when there is no bake
    sample: (p, out) => { if (!probes) setup(); return probes.sample(p[0], p[1], p[2], out, false); },
    // the light for one person or thing at `focus` (chest height). world = true is for the city itself: plain nearest lamps, no sight lines, no probes.
    // Fixed arrays, nothing is allocated here: this runs once per actor per frame
    uniforms(focus, world = focus === W.hero?.p || focus === W.cam.p) {
      if (!views || W.city.lamps.length !== wired) setup(); else if (W.frame-checked > 300) { checked = W.frame; if (W.city.solid.boxes.length !== known) { known = W.city.solid.boxes.length; probes = createProbes(W.city); } }      // towers and decks may arrive after the ward
      fx = focus[0]; fy = focus[1]; fz = focus[2]; n = 0; W.city.eachLamp(focus, 34, consider); let v = null; const now = W.frame;
      if (!world) {
        v = viewAt(); const fresh = v.frame < now-30, x = v.x-fx, y = v.y-fy, z = v.z-fz, far = fresh || x*x+y*y+z*z > 2, first = v.frame !== now, e = fresh ? 1 : 1-Math.exp(-Math.min(.1, Math.max(0, W.time-v.t))*9); v.x = fx; v.y = fy; v.z = fz;
        // test the sight lines that were tested longest ago, and at once any lamp that is new here
        if (first && !fresh) for (let r = 0; r < RAYS; r++) { let o = -1, w = now-3; for (let i = 0; i < n; i++) if (v.when[near[i].id] < w) { w = v.when[near[i].id]; o = i; } if (o >= 0 && w > now-240) sight(v, near[o], now, false); }
        for (let i = 0; i < n; i++) { const id = near[i].id; if (v.when[id] <= now-240) sight(v, near[i], now, true); else v.see[id] += (v.to[id]-v.see[id])*e; }
        if (first) {
          if (fresh || (now&3) === 0) { const m = L.moonDir, h = fresh ? 0 : ((now>>2)%3-1)*.7, o = probes.blocked(fx, fy+h, fz, fx+m[0]*300, fy+h+m[1]*300, fz+m[2]*300) ? 0 : 1; if (fresh) v.moon = v.moonTo = o; else v.moonTo += (o-v.moonTo)*.45; }
          v.moon += (v.moonTo-v.moon)*e; if (probes.sample(fx, fy, fz, S)) { const a = far ? 1 : e; for (let i = 0; i < SAMPLE; i++) v.S[i] += (S[i]-v.S[i])*a; } }
        v.frame = now; v.t = W.time;
      }
      // weigh by what is seen, then keep the best. Each lamp fades towards the first one left out, so none pops in or out
      let c = 0; for (let i = 0; i < n; i++) { const s = raw[i]*(v ? v.see[near[i].id] : 1); if (s < 1e-5) continue; let j = c++; while (j > 0 && eff[j-1] < s) { eff[j] = eff[j-1]; order[j] = order[j-1]; j--; } eff[j] = s; order[j] = i; }
      const fl = Math.min(4, L.flashes.length), room = MAXL-fl-(v ? 2 : 0), cut = c > room ? eff[room] : 0; let m = 0, on = 0;
      for (let j = 0; j < c && j < room; j++) { const l = near[order[j]], k = l.power*l.gain*(v ? v.see[l.id] : 1)*Math.min(1, (eff[j]-cut)/(eff[j]*.3)); if (k > 0) { on += light(l.color)*k*falloff(l)/3.14; put(m++, l.p, l.r, l.color, k); } }
      for (let i = 0; i < fl; i++) { const f = L.flashes[L.flashes.length-1-i]; put(m++, f.p, f.r, f.color, (1-f.age/f.life)*f.power); }
      const q = v && probes.ready ? v.S : null, up = v && over.on ? over.sky(fx, fy, fz) : 1; let dim = 0;
      if (v) { const c = W.cam.p, x = fx-c[0], z = fz-c[2], d = Math.sqrt(x*x+z*z+(fy-c[1])*(fy-c[1])), sum = .25*(on+(q ? L.skyGain*up*(q[0]*.2+q[1]*.7+q[2]*.1)+q[6]*.2+q[7]*.7+q[8]*.1 : 4*light(L.skyCol)))+.12*light(L.moonCol)*L.moonGain*v.moon; dim = 1-smooth(EDGE.dark, EDGE.lit, sum); const open = q ? Math.min(1, q[1]/.10) : 1, rim = Math.max(dim, EDGE.rest*open)*(1-smooth(EDGE.near, EDGE.far, d)); dim *= 1-smooth(EDGE.near, EDGE.far, d);
        if (rim > .01) { const k = 1/Math.max(.2, Math.sqrt(x*x+z*z)), ax = x*k, az = z*k; for (let i = -1; i < 2; i += 2) { behind[0] = fx+ax*1.7+az*1.5*i; behind[1] = fy+2.9+i*.4; behind[2] = fz+az*1.7-ax*1.5*i; put(m++, behind, 7, L.rimCol, EDGE.power*rim*(i < 0 ? 1 : .55)); } } }
      const more = up*(1+dim*EDGE.fill); for (let i = 0; i < 3; i++) { U.moonCol[i] = L.moonCol[i]*L.moonGain; U.skyCol[i] = q ? q[i]*more : L.skyCol[i]*2.4; U.groundCol[i] = q ? q[i]*more : L.groundCol[i]*2.4; U.skyLean[i] = q ? q[3+i] : 0; U.lampSoft[i] = q ? q[6+i] : 0; U.lampLean[i] = q ? q[9+i] : 0; }
      U.skyGain = L.skyGain; U.poolKnee = L.pools; U.rimCol = L.rimCol; U.eye = W.cam.p; U.fogDen = L.fogDen; U.wet = L.wet; U.time = W.time; U.moonDir = L.moonDir; U.fogCol = L.fogCol; U.lampN = m; U.moonSeen = v ? v.moon : 1; const mu = W.city.sky?.moon?.uniforms; if (mu) { U.moonMap = mu.moonMap; U.moonVP = mu.moonVP; U.moonAt = mu.moonAt; } return U;
    } };
  return L;
}
