// Shared lighting. Every surface shader includes LIGHT and calls shade(); W.light.uniforms(focus) supplies the values for something at `focus`.
// Soft light comes from the baked probes (probes.js), hard light from the nearest lamps that can really see the focus.
// Moon shadows and layered fog are written in moon.js and air.js and joined in here, so one include gives a shader everything.
import { createProbes, SAMPLE } from './probes.js';
import { MOON } from './moon.js';
import { FOG } from './air.js';
import { COVER, createCover } from './cover.js';
import { SUN } from './sun.js';
export { createSun } from './sun.js';
export const MAXL = 16;
export const LIGHT = `
uniform vec3 eye,moonDir,moonCol,skyCol,groundCol,skyLean,lampSoft,lampLean,fogCol;uniform float fogDen,wet,time,moonSeen;uniform vec4 lampP[${MAXL}];uniform vec3 lampC[${MAXL}];uniform int lampN;uniform vec4 folk[8];uniform int folkN;
uniform vec3 skyGain,rimCol;uniform float poolKnee;
// how much brighter the baked skylight is shown than it was baked, on walls and people alike. W.light.skyGain
#define SKYGAIN skyGain
// soft lamp light keeps its strength where it is strong and falls away faster where it is weak, so lamps make pools and not an even wash. W.light.pools sets the knee, 0 is off
vec3 pools(vec3 e){float y=dot(e,vec3(.25,.6,.15));return e*(y*(1.+poolKnee)/(y+poolKnee+1e-5));}
// a hard, cold edge from above, as if from searchlights and light strips over the roofs, for trims, rails and tanks. open: 0 to 1, how much sky this point sees
vec3 coldRim(vec3 n,vec3 v,float open){float e=1.-max(dot(n,v),0.);return rimCol*open*smoothstep(-.2,.7,n.y)*e*e*e;}
${MOON}${SUN}${COVER}
${FOG}
float D_(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d+1e-5);}
float V_(float nl,float nv,float a){float k=a*.5+.06;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
// wide: how large the lamp looks from here, so a sign leaves a broad gleam and not a pinprick
vec3 brdfW(vec3 n,vec3 v,vec3 l,vec3 alb,float rough,float metal,float wide){float nl=max(dot(n,l),0.);if(nl<=0.)return vec3(0.);vec3 h=normalize(v+l);float nv=max(dot(n,v),.02),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),b=max(rough*rough,.02),a=min(b+wide,1.);vec3 f0=mix(vec3(.04),alb,metal),F=f0+(1.-f0)*pow(1.-vh,5.);return (alb*(1.-metal)*(1.-F)/3.1416+F*D_(nh,a)*(b/a)*V_(nl,nv,a))*nl;}
vec3 brdf(vec3 n,vec3 v,vec3 l,vec3 alb,float rough,float metal){return brdfW(n,v,l,alb,rough,metal,0.);}
// soft light on a surface that faces n: a colour and the way it leans (length 0: from everywhere, 1: from one side). The same curves as the props in draw.js
// By day (all of it is nothing at night). dayFill: the light thrown back by the streets, and at a low sun the gold of the horizon on what faces it. dayTint: strong light would wash pale stone and plaster out, so colours are taken deeper. dayPane: what a dark window mirrors
uniform vec3 dayGold;
vec3 dayFill(vec3 n,float open){return sqrt(sqrt(open))*(dayB*(.62-.30*n.y)+dayGold*(.55+.45*dot(n,moonDir)));}
vec3 dayTint(vec3 a){return dayK.x>0.?a*mix(vec3(1.),.2+sqrt(max(a,vec3(0.))),dayK.x):a;}
vec3 dayPane(vec3 r){return mix((dayHor*.30+dayZen*.22+dayB*.35)*.55,daySky(r),smoothstep(0.,.45,r.y));}
vec3 ambient(vec3 n){float k=length(skyLean),j=length(lampLean),w=.5+.5*dot(n,skyLean)/max(k,1e-4);return SKYGAIN*mix(groundCol,skyCol,n.y*.5+.5)*((1.-k)*.25+k*w*w*.9)+pools(lampSoft*((1.-j)*.25+j*max(dot(n,lampLean)/max(j,1e-4)*.86+.14,0.)))+dayFill(n,clamp(dot(skyCol,vec3(3.3)),0.,1.));}
// what a surface mirrors of its surroundings, already blurred by how rough it is
vec3 glossy(vec3 n,vec3 v,vec3 alb,float rough,float metal){float nv=max(dot(n,v),0.);vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return ambient(reflect(-v,n))*(mix(vec3(.04),alb,metal)*(r.z-1.04*a)+r.w+1.04*a);}
vec3 lamps(vec3 p,vec3 n,vec3 v,vec3 alb,float rough,float metal){vec3 c=vec3(0.);for(int i=0;i<lampN;i++){vec3 d=lampP[i].xyz-p;float r=lampP[i].w,q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);if(w<=0.)continue;float s=inversesqrt(q);c+=brdfW(n,v,d*s,alb,rough,metal,min(.12*s,.4))*lampC[i]*w*w/(q+.6);}return c;}
// How the people standing near p (folk: feet and height) take light from it. x: from lamps that shine along l (towards the light), y: from the open sky. 1 is untouched.
// Each person is one upright capsule: a soft cone towards the lamp for x, closeness for y. Far people cost one distance test
vec2 bodyShade(vec3 p,vec3 n,vec3 l){vec2 s=vec2(1.);for(int i=0;i<folkN;i++){float h=folk[i].w;vec3 o=p-folk[i].xyz;float q=dot(o,o);if(q>12.)continue;float f=1.-smoothstep(5.,12.,q),y=clamp(o.y,.12,h-.2);vec3 w=vec3(-o.x,y-o.y,-o.z);float d=dot(w,w);
s.y*=1.-.72*f*(.5+.5*dot(n,w)*inversesqrt(d+1e-4))*.10/(d+.10);
float a=dot(o,l),t=max((l.y*o.y-a)/max(1.-l.y*l.y,.03),0.);y=clamp(o.y+l.y*t,.2,h-.25);t=max(y*l.y-a,0.);float r=length(o+l*t-vec3(0.,y,0.));s.x*=1.-.78*f*(1.-smoothstep(-.35,1.,(r-.24)/(.10+.42*t)))*smoothstep(0.,.12,t);}return s;}
// moonlight at a point: the live shadow map near the hero, what this person was found to see farther out
float moonHere(vec3 p,vec3 n){if(dayK.x>0.)return sunSeen(p,n);return moonAt.w>0.?mix(moonSeen,moonlit(p,n)*cover(p).y,moonNear(p)):moonSeen;}
vec3 shade(vec3 p,vec3 n,vec3 v,vec3 alb,float rough,float metal,float ao){return (alb*(1.-metal)*ambient(n)+glossy(n,v,alb,rough,metal))*ao+brdf(n,v,moonDir,alb,rough,metal)*moonCol*moonHere(p,n)+lamps(p,n,v,alb,rough,metal);}
`;
// The cold edge on people: two lamps above and behind them as the camera sees it. In the open it is always there a little, like light from the towers; in the dark it is full, so a fight in a drained block can be read.
// dark, lit: light on the person at which it is full and at rest; rest: how much is left in lit places under open sky; near, far: metres from the camera; fill: extra skylight in the dark
export const EDGE = { dark: .02, lit: .07, rest: .2, power: 11, near: 15, far: 28, fill: 1.2 };
const VIEW = 40, NEAR = 26, RAYS = 2, FEW = 3;                                                       // people remembered at once, lamps weighed for each, sight lines tested per person per frame, lamps handed to a shader unless the setting is "Sharp"
export function createLight(W) {
  // No helper below takes or gives back a decimal number, and none is kept in a `let` outside a function: V8 makes a small object for each one, which was several kB a frame. Decimals go through fixed arrays.
  // The same holds for reading decimals from objects of many different makes, such as the lamps and flashes that every module adds, so those are copied into tables.
  // F: the place being lit. K: a result of cover.js. B: x, y, z, time, moon, moon wanted, of each remembered person. T: x, y, z, reach, gain, colour of each lamp. Z: x, y, z, reach, colour times strength of the newest flashes
  const over = createCover(W.G), f32 = n => new Float32Array(n), F = new Float64Array(3), K = new Float64Array(1), P = f32(MAXL*4), C = f32(MAXL*3), S = f32(SAMPLE), near = new Int32Array(NEAR), raw = new Float64Array(NEAR), Z = new Float64Array(4*7), eff = f32(NEAR), order = new Int32Array(NEAR), near8 = f32(8), M = new Float64Array(7);      // M: what the lamps left out add to the soft light: colour, direction, amount
  const U = { eye: null, skyGain: f32(3), dayK: f32(4), dayZen: f32(3), dayHor: f32(3), dayB: f32(3), dayGold: f32(3), sunMap: W.post.black, sunVP: new Float32Array(16), poolKnee: f32(1), rimCol: f32(3), fogDen: f32(1), wet: f32(1), time: f32(1), moonDir: null, moonCol: f32(3), skyCol: f32(3), groundCol: f32(3), skyLean: f32(3), lampSoft: f32(3), lampLean: f32(3), fogCol: null, moonSeen: f32(1), moonMap: W.post.black, moonVP: new Float32Array(16), moonAt: f32(4), coverMap: over.tex, lampP: P, lampC: C, lampN: 0, folk: f32(32), folkN: 0 };
  let views = null, probes = null, T = null, known = 0, wired = 0, checked = 0, n = 0, zf = -1, zn = 0;
  const setup = () => { probes = createProbes(W.city); known = W.city.solid.boxes.length; const c = wired = W.city.lamps.length; T = new Float64Array(c*8); for (const l of W.city.lamps) T.set([l.p[0], l.p[1], l.p[2], l.r, l.gain, l.color[0], l.color[1], l.color[2]], l.id*8); views = Array.from({ length: VIEW }, () => ({ B: new Float64Array([1e9, 0, 0, 0, 1, 1]), frame: -1e9, ask: 0, S: f32(SAMPLE), see: f32(c), to: f32(c), when: new Int32Array(c) })); };
  // the strongest lamps around the focus, best first
  const consider = l => { const w = l.power; if (w <= .01) return; const id = l.id, o = id*8, x = T[o]-F[0], y = T[o+1]-F[1], z = T[o+2]-F[2], q = x*x+y*y+z*z, r = T[o+3]; if (q > r*r) return; const s = w*T[o+4]/(q+4); if (n === NEAR && s <= raw[NEAR-1]) return; let i = n < NEAR ? n++ : NEAR-1; while (i > 0 && raw[i-1] < s) { raw[i] = raw[i-1]; near[i] = near[i-1]; i--; } raw[i] = s; near[i] = id; };
  // whose light is this? The view that was nearest a moment ago, else the one unused for longest
  const viewAt = () => { let best = null, bd = 9, old = views[0]; for (let i = 0; i < VIEW; i++) { const v = views[i]; if (v.frame < old.frame) old = v; if (v.frame < W.frame-30) continue; const B = v.B, x = B[0]-F[0], y = B[1]-F[1], z = B[2]-F[2], d = x*x+y*y+z*z; if (d < bd) { bd = d; best = v; } } if (best) return best; old.when.fill(-1e6); old.frame = -1e9; return old; };
  // can the focus see this lamp? Asked in turn from the chest, the hips and the head and averaged, so a passing post or stall dims the light a little instead of switching it.
  // The last stretch is skipped, because a lamp sits in or on its own housing
  const sight = (v, id, now, first) => { const h = first ? 0 : (v.ask++%3-1)*.6, o = id*8, R = probes.R, dx = T[o]-F[0], dy = T[o+1]-F[1]-h, dz = T[o+2]-F[2], k = Math.max(0, 1-.55/Math.max(Math.sqrt(dx*dx+dy*dy+dz*dz), .01)); R[0] = F[0]; R[1] = F[1]+h; R[2] = F[2]; R[3] = F[0]+dx*k; R[4] = F[1]+h+dy*k; R[5] = F[2]+dz*k; const a = probes.hit() ? 0 : 1; if (first) v.see[id] = v.to[id] = a; else v.to[id] += (a-v.to[id])*.4; v.when[id] = now; };
  // the eight people nearest the camera, for bodyShade
  const crowd = () => { const c = W.cam.p, f = U.folk, d = near8, all = W.actors; const most = L.sharp ? 8 : 4; let k = 0; for (let e = 0; e < all.length; e++) { const a = all[e]; if (a.hidden) continue; const p = a.p, x = p[0]-c[0], y = p[1]-c[1], z = p[2]-c[2], q = x*x+y*y+z*z; if (q > 6400) continue; let i = k; if (k < most) k++; else { i = 0; for (let j = 1; j < most; j++) if (d[j] > d[i]) i = j; if (d[i] <= q) continue; } d[i] = q; f[i*4] = p[0]; f[i*4+1] = p[1]; f[i*4+2] = p[2]; f[i*4+3] = (a.h ?? 1.8)*(a.crouch ? .7 : 1); } U.folkN = k; };
  // the four newest flashes, once a frame
  const flares = () => { const all = L.flashes; zf = W.frame; zn = Math.min(4, all.length); for (let i = 0; i < zn; i++) { const f = all[all.length-1-i], p = f.p, c = f.color, k = (1-f.age/f.life)*f.power, o = i*7; Z[o] = p[0]; Z[o+1] = p[1]; Z[o+2] = p[2]; Z[o+3] = f.r; Z[o+4] = c[0]*k; Z[o+5] = c[1]*k; Z[o+6] = c[2]*k; } };
  // moonDir is the direction the bake uses (MOON in tools/city_scene.py): keep the two the same, or baked and live shadows disagree
  // moonGain: how much brighter moonlight is shown than it was baked. It reaches walls, water and people through uniforms(); clouds and effects read moonCol itself
  const L = { skyTint: [1, 1, 1], day: { k: 0, glow: 1, win: 1, stars: 1, zen: [0, 0, 0], hor: [0, 0, 0], bounce: [0, 0, 0], size: 1 }, sun: null,      // daylight, only in free roam: see sun.js
    skyGain: 1.1, pools: .05, rimCol: [.46, .80, 1], moonGain: 2.2, flashes: [], moonDir: [-.4607, .6801, .5704], moonCol: [.20, .30, .42], skyCol: [.030, .055, .085], groundCol: [.022, .020, .026], fogCol: [.020, .040, .058], fogDen: .0042, wet: 1,
    // short-lived lights (sparks, dashes, muzzle light): W.light.flash({p, color, r, power, life})
    flash: f => { L.flashes.push({ life: .2, age: 0, r: 8, power: 1, color: [1, .6, .25], ...f }); },
    update: dt => { let k = 0; for (let i = 0; i < L.flashes.length; i++) { const f = L.flashes[i]; f.age += dt; if (f.age < f.life) L.flashes[k++] = f; } L.flashes.length = k; crowd(); },
    // towers and roads above the ward that are not in the bake shade it: boxes { c, h (half sizes), yaw }. About 0.35 s for 70 boxes, so call it once, while loading
    cover: boxes => { over.set(boxes, L.moonDir); L.covered++; }, covered: 0, coverMap: over.tex, moonBaked: [-.4607, .6801, .5704],
    // the setting "Sharp" asks for the full light on everything; else each surface takes its strongest lamps only and has the rest in its soft light
    get sharp() { return W.settings?.quality === 'sharp'; },
    // is there a clear line between two points, as far as light goes?
    clear: (a, b) => { if (!probes) setup(); const R = probes.R; R[0] = a[0]; R[1] = a[1]; R[2] = a[2]; R[3] = b[0]; R[4] = b[1]; R[5] = b[2]; return !probes.hit(); },
    // baked soft light at a point: fills out (a Float32Array of 13, see probes.js), or returns false when there is no bake
    sample: (p, out) => { if (!probes) setup(); const R = probes.R; R[0] = p[0]; R[1] = p[1]; R[2] = p[2]; return probes.sampleAt(out, false); },
    // the light for one person or thing at `focus` (chest height). world = true is for the city itself: plain nearest lamps, no sight lines, no probes.
    // Fixed arrays, nothing is allocated here: this runs once per actor per frame
    uniforms(focus, world = focus === W.hero?.p || focus === W.cam.p) {
      if (!views || W.city.lamps.length !== wired) setup(); else if (W.frame-checked > 300) { checked = W.frame; if (W.city.solid.boxes.length !== known) { known = W.city.solid.boxes.length; probes = createProbes(W.city); } }      // towers and decks may arrive after the ward
      const day = L.day, glow = day.glow, dark = 1-day.k; F[0] = focus[0]; F[1] = focus[1]; F[2] = focus[2]; n = 0; W.city.eachLamp(focus, 34, consider); let v = null; const now = W.frame, R = probes.R;
      if (!world) {
        v = viewAt(); const B = v.B, fresh = v.frame < now-30, x = B[0]-F[0], y = B[1]-F[1], z = B[2]-F[2], far = fresh || x*x+y*y+z*z > 2, first = v.frame !== now, e = fresh ? 1 : 1-Math.exp(-Math.min(.1, Math.max(0, W.time-B[3]))*9); B[0] = F[0]; B[1] = F[1]; B[2] = F[2];
        // test the sight lines that were tested longest ago, and at once any lamp that is new here
        if (first && !fresh) for (let r = 0; r < RAYS; r++) { let o = -1, w = now-3; for (let i = 0; i < n; i++) if (v.when[near[i]] < w) { w = v.when[near[i]]; o = i; } if (o >= 0 && w > now-240) sight(v, near[o], now, false); }
        for (let i = 0; i < n; i++) { const id = near[i]; if (v.when[id] <= now-240) sight(v, near[i], now, true); else v.see[id] += (v.to[id]-v.see[id])*e; }
        if (first) {
          if (fresh || (now&3) === 0) { const m = L.moonDir, h = fresh ? 0 : ((now>>2)%3-1)*.7; R[0] = F[0]; R[1] = F[1]+h; R[2] = F[2]; R[3] = F[0]+m[0]*300; R[4] = F[1]+h+m[1]*300; R[5] = F[2]+m[2]*300; const o = probes.hit() ? 0 : 1; if (fresh) B[4] = B[5] = o; else B[5] += (o-B[5])*.45; }
          B[4] += (B[5]-B[4])*e; R[0] = F[0]; R[1] = F[1]; R[2] = F[2]; if (probes.sampleAt(S, true)) { const a = far ? 1 : e, D = v.S; for (let i = 0; i < SAMPLE; i++) D[i] += (S[i]-D[i])*a; } }
        v.frame = now; B[3] = W.time;
      }
      // weigh by what is seen, then keep the best. Each lamp fades towards the first one left out, so none pops in or out
      let c = 0; for (let i = 0; i < n; i++) { const s = v ? raw[i]*v.see[near[i]] : raw[i]; if (s < 1e-5) continue; let j = c++; while (j > 0 && eff[j-1] < s) { eff[j] = eff[j-1]; order[j] = order[j-1]; j--; } eff[j] = s; order[j] = i; }
      if (zf !== W.frame || zn !== Math.min(4, L.flashes.length)) flares(); const few = !L.sharp, fl = few ? Math.min(2, zn) : zn, room = L.day.glow < .06 ? 0 /* by day nobody sees a street lamp */ : few ? FEW : MAXL-fl-(v ? 2 : 0), cut = c > room ? eff[room] : 0; let m = 0, on = 0; M.fill(0);
      for (let j = 0; j < c && (j < room || few && v); j++) {
        const id = near[order[j]], o = id*8, x = T[o]-F[0], y = T[o+1]-F[1], z = T[o+2]-F[2], q = x*x+y*y+z*z, r = T[o+3], all = raw[order[j]]*(q+4)*(v ? v.see[id] : 1)*glow, k = j < room ? all*Math.min(1, (eff[j]-cut)/(eff[j]*.3)) : 0;
        if (v) { const w = Math.max(0, 1-q*q/(r*r*r*r)), e = w*w/(q+.6)/3.1416, g = (few ? all : k)*e; on += (T[o+5]*.2+T[o+6]*.7+T[o+7]*.1)*g; if (few && all > k) { const s = (all-k)*e, y = s*(T[o+5]*.25+T[o+6]*.6+T[o+7]*.15), h = y/Math.sqrt(q+.01); M[0] += T[o+5]*s; M[1] += T[o+6]*s; M[2] += T[o+7]*s; M[3] += x*h; M[4] += (T[o+1]-F[1])*h; M[5] += z*h; M[6] += y; } }
        if (k <= 0) continue; P[m*4] = T[o]; P[m*4+1] = T[o+1]; P[m*4+2] = T[o+2]; P[m*4+3] = r; C[m*3] = T[o+5]*k; C[m*3+1] = T[o+6]*k; C[m*3+2] = T[o+7]*k; m++; }
      for (let i = 0; i < fl; i++, m++) { const o = i*7; P[m*4] = Z[o]; P[m*4+1] = Z[o+1]; P[m*4+2] = Z[o+2]; P[m*4+3] = Z[o+3]; C[m*3] = Z[o+4]; C[m*3+1] = Z[o+5]; C[m*3+2] = Z[o+6]; }
      const q = v && probes.ready ? v.S : null, a = L.skyCol, g = L.groundCol, b = L.moonCol; let more = 1;
      if (v) {
        if (over.on) { over.skyAt(F, K); more = K[0]; }
        // how lit is this person, how far from the camera, and so how strong an edge?
        const c = W.cam.p, x = F[0]-c[0], y = F[1]-c[1], z = F[2]-c[2], d = Math.sqrt(x*x+z*z+y*y), sum = .25*(on+(q ? L.skyGain*more*(q[0]*.2+q[1]*.7+q[2]*.1)+q[6]*.2+q[7]*.7+q[8]*.1 : 4*(a[0]*.2+a[1]*.7+a[2]*.1)))+.12*(b[0]*.2+b[1]*.7+b[2]*.1)*L.moonGain*v.B[4];
        const s = Math.min(1, Math.max(0, (sum-EDGE.dark)/(EDGE.lit-EDGE.dark))), t = Math.min(1, Math.max(0, (d-EDGE.near)/(EDGE.far-EDGE.near))), away = 1-t*t*(3-2*t), dim = 1-s*s*(3-2*s), rim = Math.max(dim, q ? EDGE.rest*Math.min(1, q[1]/.10) : EDGE.rest)*away*dark; more *= 1+dim*away*EDGE.fill*dark;
        if (rim > .01) { const k = 1/Math.max(.2, Math.sqrt(x*x+z*z)), ax = x*k, az = z*k, h = L.rimCol; for (let i = -1; i < (few ? 0 : 2); i += 2, m++) { const e = EDGE.power*rim*(i < 0 ? few ? 1.25 : 1 : .55); P[m*4] = F[0]+ax*1.7+az*1.5*i; P[m*4+1] = F[1]+2.9+i*.4; P[m*4+2] = F[2]+az*1.7-ax*1.5*i; P[m*4+3] = 7; C[m*3] = h[0]*e; C[m*3+1] = h[1]*e; C[m*3+2] = h[2]*e; } } }
      for (let i = 0; i < 3; i++) { U.moonCol[i] = b[i]*L.moonGain; U.skyCol[i] = q ? q[i]*more : a[i]*2.4; U.groundCol[i] = q ? q[i]*more : g[i]*2.4; U.skyLean[i] = q ? q[3+i] : 0; U.lampSoft[i] = q ? q[6+i]*glow : 0; U.lampLean[i] = q ? q[9+i] : 0; U.skyGain[i] = L.skyGain*L.skyTint[i]; U.rimCol[i] = L.rimCol[i]*dark; U.dayZen[i] = day.zen[i]; U.dayHor[i] = day.hor[i]; U.dayB[i] = day.bounce[i]; U.dayGold[i] = day.k > 0 ? 1.4*day.hor[i]*Math.max(0, day.hor[0]-day.hor[2]) : 0; }
      if (M[6] > 1e-6) { const y = U.lampSoft[0]*.25+U.lampSoft[1]*.6+U.lampSoft[2]*.15, s = 1/(y+M[6]); for (let i = 0; i < 3; i++) { U.lampSoft[i] += M[i]; U.lampLean[i] = (U.lampLean[i]*y+M[3+i]*.9)*s; } }
      U.dayK[0] = day.k; U.dayK[1] = glow; U.dayK[2] = day.win; U.dayK[3] = day.stars; if (L.sun) { U.sunMap = L.sun.map; U.sunVP = L.sun.vp; }
      U.poolKnee[0] = L.pools; U.eye = W.cam.p; U.fogDen[0] = L.fogDen; U.wet[0] = L.wet; U.time[0] = W.time; U.moonDir = L.moonDir; U.fogCol = L.fogCol; U.lampN = m; U.moonSeen[0] = v ? v.B[4] : 1; const mu = W.city.sky?.moon?.uniforms; if (mu) { U.moonMap = mu.moonMap; U.moonVP = mu.moonVP; U.moonAt = mu.moonAt; } return U;
    } };
  return L;
}
