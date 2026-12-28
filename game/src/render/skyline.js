// The city that never ends: Halcyon Reach beyond the ward, built out of the flood. One instanced draw of plain blocks: low old quarters with a few lit floors, and black slabs with long upright light strips.
// A handful of building-high signs turn over slowly. Quay lights at their feet, beacons on top.
// South is open harbour with drowned towers. North, behind Tenfold, it stays low and pale so that the stump reads.
import { rng } from '../engine/math.js';
import { FOG, SEA } from './air.js';
const VS = `layout(location=0) in vec3 P;layout(location=1) in vec4 A;layout(location=2) in vec4 B;layout(location=3) in vec4 K;uniform mat4 vp;out vec3 wp,l;flat out vec3 n;flat out vec4 a,b,k;
void main(){float c=cos(B.w),s=sin(B.w);l=P*vec3(B.x,1.,B.z);l.y=(P.y+1.)*B.y;wp=A.xyz+vec3(l.x*c+l.z*s,l.y,l.z*c-l.x*s);vec3 m=abs(P.x)>abs(P.z)?vec3(1.,0.,0.):vec3(0.,0.,1.);n=vec3(c,0.,-s);a=A;b=B;k=K;gl_Position=vp*vec4(wp,1.);}`;
const FS = `uniform vec3 eye,fogCol,moonDir,moonCol;uniform float fogDen,time;${FOG}
in vec3 wp,l;flat in vec3 n;flat in vec4 a,b,k;out vec4 o;
float h(vec2 p){p=fract(p*vec2(.1031,.1130)+k.x*.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.);}
void main(){vec3 X=dFdx(wp),Y=dFdy(wp),N=normalize(cross(X,Y));if(dot(N,eye-wp)<0.)N=-N;float d=distance(wp,eye);
if(k.y>3.5){vec2 q=vec2((abs(l.x)>abs(l.z)?l.x/b.x:l.z/b.z),l.y/(2.*b.y));float T=time*.045+k.x*7.,S=floor(T),F=fract(T),A=b.y*2./max(b.x,b.z)*.5,m=mod(S+floor(k.x*3.),3.),e=fwidth(q.y)*A*1.5+.01;vec2 u=vec2(q.x,(q.y-.5)*A*2.);float g=0.;
// three slow pictures: a tide climbing in bars, a ring that opens, a column of drops
if(m<.5){float y=(q.y+F*.35)*9.,c=abs(fract(y)-.5);g=smoothstep(.30,.30-e*4.,c)*step(abs(q.x),.35+.45*abs(sin(floor(y)*1.9+k.x*30.)));}
else if(m<1.5){float r=length(u)*.9,R=.30+.42*F;g=smoothstep(.10,.10-e,abs(r-R))+smoothstep(.05,.05-e,abs(r-R*.45));}
else{float y=q.y*5.+F*2.;vec2 v=vec2(q.x*.9,(fract(y)-.5)*2.);g=smoothstep(.52,.52-e*2.,length(v)*(1.+.35*v.y));}
g*=smoothstep(0.,.06,F)*smoothstep(1.,.94,F);vec3 H=k.z<.4?vec3(.20,.80,.95):k.z<.7?vec3(1.,.34,.26):vec3(1.,.62,.26);float rim=smoothstep(.93,.96,max(abs(q.x),abs(q.y*2.-1.)*1.+.0));
o=vec4(mix(fogTint(normalize(wp-eye)),H*(.07+k.w*g+.30*rim)*mix(1.,.10+.75*dayK.y,dayK.x)+dayHor*dayK.x*.05,fogClear(wp)),1.);return;}
if(k.y>1.5){float on=k.y>2.5?1.:.25+.75*pow(.5+.5*sin(time*1.7+k.x*40.),6.);vec3 e=k.z<.33?vec3(1.,.50,.17):k.z<.66?vec3(1.,.32,.25):vec3(.22,.82,.95);o=vec4(mix(fogTint(normalize(wp-eye)),e*k.w*on*mix(1.,.08+.6*dayK.y,dayK.x)+dayHor*dayK.x*.06,fogClear(wp)),1.);return;}
float up=step(.7,N.y);vec3 c=mix(vec3(.013,.019,.025),vec3(.024,.022,.021),fract(k.x*7.3))*(a.w>.5?.55:1.);c=c*(.55+.45*up)+c*max(dot(N,normalize(moonDir)),0.)*moonCol*3.2;c*=1.-dayK.x;
vec3 dc=vec3(0.),da=vec3(0.),W3=normalize(wp-eye);float dk=dayK.x;                                                    // by day: pale stone or dark glass in sun and sky light
if(dk>0.){da=a.w>.5?vec3(.060,.075,.090):mix(vec3(.34,.35,.36),vec3(.46,.39,.31),fract(k.x*7.3));float t=fract(k.x*3.1);if(a.w<=.5)da=t>.74?vec3(.54,.49,.41):t>.52?vec3(.41,.26,.20):da;       // plaster in grey to sand, every fourth cream, every fifth brick
da*=.86+.28*fract(k.x*23.);
float nl=max(dot(N,daySun.xyz),0.);dc=da*(moonCol*(nl*.95+.040*max(daySun.y,0.)*(1.-.6*N.y))+mix(dayHor*.80,dayZen*1.1,max(N.y,0.)*.7)*(.72+.28*smoothstep(0.,40.,wp.y)));    // sun, what sunlit streets and walls throw back, sky
}
if(up<.5){float s=step(.5,abs(dot(N.xz,n.xz))),x=s>.5?l.z:l.x,y=wp.y-(${SEA.toFixed(2)});                       // which pair of sides this is
vec2 g=vec2(x/k.w,y/3.6),w=fwidth(g),i=floor(g),f=fract(g);float fine=clamp(1.35-max(w.x,w.y)*1.5,0.,1.),lit=k.z;float r=h(i+s*19.),row=h(vec2(i.y,3.)),on=step(r,row>1.-lit*.85?.72:lit*.16),tall=step(.86,h(vec2(i.x*3.,floor(i.y/9.))));
vec2 q=smoothstep(vec2(.16,.22)-w,vec2(.16,.22)+w,f)*(1.-smoothstep(vec2(.84,.80)-w,vec2(.84,.80)+w,f));float pane=q.x*q.y;
float t=h(i+7.);vec3 warm=mix(vec3(1.,.56,.24),vec3(1.,.74,.46),t),e=t>.88?vec3(.45,.80,.95):warm;
c+=mix(vec3(1.,.62,.32)*lit*.09,e*on*pane*(.30+.75*h(i+11.)*h(i+11.)),fine)*k.y*dayK.z;if(dk>0.&&k.y>.1){float rw=pane*fine+.42*(1.-fine),fr=.24+.60*pow(1.-abs(dot(N,W3)),3.);dc*=1.-.18*fine*(1.-smoothstep(.02,.10,f.y));dc=mix(dc,da*.10+dayAir(reflect(W3,N))*fr,rw*.85);}c*=1.-.25*tall;
if(a.w>.5){                                                                                                        // a slab: black glass with upright strips in clear rows
float hw=s>.5?b.z:b.x,m=max(1.,floor(hw/5.5)),u=(x/hw*.5+.5)*m,id=floor(u),px=fwidth(x),hl=max(.24,px*.6),dm=abs(fract(u)-.5)*2.*hw/m,ly=l.y/(2.*b.y),q=h(vec2(id+a.w*3.,s*7.+2.)),v=fract(k.x*13.7);
float strip=smoothstep(hl+px*.5,hl-px*.5,dm)*min(1.,.24/hl)*smoothstep(.02,.03,ly-.05-.42*q)*smoothstep(.02,.03,.99-.30*h(vec2(id,5.+s))-ly)*step(h(vec2(id,9.+s)),.74);
vec3 L=v<.70?vec3(.58,.84,1.):v<.88?vec3(1.,.66,.34):vec3(1.,.40,.32);c+=L*strip*dayK.y*(1.15+.35*sin(ly*5.-time*.35+k.x*30.));
vec3 V=normalize(wp-eye);float fr=pow(1.-abs(dot(N,V)),4.);c+=fogTint(reflect(V,N))*(.10+.75*fr)*(1.-dk);if(dk>0.){float fl=.86+.14*smoothstep(.06,.14,abs(fract(y/3.6)-.5));dc=mix(dc,(da*.3+dayAir(reflect(V,N))*(.16+.80*fr))*fl,.8);}}
float foot=max(y,0.);c+=dayK.y*(vec3(1.,.50,.18)*exp(-foot*.16)*.06+vec3(.045,.026,.013)*exp(-foot*.028)*.55);                                          // lamplight climbing out of the streets
float u=x/11.+k.x*9.,m=fwidth(u);c+=vec3(1.,.52,.19)*3.*dayK.y*mix(.10,smoothstep(.12+m,.02,abs(fract(u)-.5)),clamp(1.2-m*2.,0.,1.))*smoothstep(1.1,.2,abs(y-3.2));}
if(dk>0.){c=mix(c,dc+c*.8,dk);c=mix(fogTint(W3),c,exp(-d*.0010*dk));}          // the city beyond the water stands in more air than the ward
o=vec4(mix(fogTint(W3),c,fogClear(wp)),1.);}`;
export function createSkyline(W, C) {
  const { G } = W, { gl } = G, r = rng(90210), data = [], [x0, z0, x1, z1] = C.bounds, cx = (x0+x1)/2, cz = (z0+z1)/2, E = Math.max(x1-x0, z1-z0)/2+31;
  // kind: 0..1 brightness of windows, 2 blinking beacon, 3 steady sign
  const box = (x, y, z, hx, hy, hz, yaw, seed, kind, lit, bay, slab = 0) => data.push(x, y, z, slab, hx, hy, hz, yaw, seed, kind, lit, bay), mix = (a, b, t) => a+(b-a)*t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x-a)/(b-a))); return t*t*(3-2*t); };
  const hubs = [[430, 250, 190, 120], [-470, 130, 200, 105], [-380, -330, 150, 55], [520, -190, 170, 80], [-240, 640, 200, 95], [330, 640, 220, 115], [110, -690, 160, 62]], P = 52;       // clusters of tall towers: x, z, spread, extra height
  // nothing stands within RIM metres of the middle: the ward's paving ends at 236, the hero can fly out to 252, and 55 m of open water in front of the first houses read as sea, 22 m as a canal. A building goes as a whole, or its narrower top would hang in the air.
  // It is built first and taken away after, so the dice fall as before and everything else stays where it was
  const RIM = 290, whole = f => (...a) => { const from = data.length; f(...a); for (let i = from; i < data.length; i += 12) { const c = Math.abs(Math.cos(data[i+7])), q = Math.abs(Math.sin(data[i+7])), hx = data[i+4], hz = data[i+6]; if (Math.max(Math.abs(data[i])-hx*c-hz*q, Math.abs(data[i+2])-hx*q-hz*c) < RIM) { data.length = from; return; } } };
  const tower = whole((x, z, w, d, H, yaw, lit) => { const s = r(), base = SEA-1; let y = base, a = w, b = d, h = H; const parts = H > 60 ? 3 : H > 26 ? 2 : 1, bay = 2.4+r()*2.6, old = H < 24 && r() < .5;
    for (let i = 0; i < parts; i++) { const part = i === parts-1 ? h : h*(.42+r()*.25); box(x, y, z, a/2, part/2, b/2, yaw, s, .55+r()*.6, lit, bay); y += part; h -= part; if (i < parts-1) { a *= .62+r()*.24; b *= .62+r()*.24; } }
    if (old) box(x, y, z, a*.36, 1.2+r()*1.4, b*.36, yaw, s, 0, 0, bay);
    if (H > 46) { if (r() < .75) box(x+(r()-.5)*a*.4, y, z+(r()-.5)*b*.4, a*.14, 1.5+r()*2.2, b*.14, yaw, s, 0, 0, bay); if (r() < .7) { const m = 5+r()*H*.10; box(x, y, z, .34, m, .34, yaw, s, 0, 0, bay); box(x, y+m*2, z, .75, .75, .75, yaw, r(), 2, 0, 3.2); } }
    if (H > 20 && r() < .30) { const hh = 4+r()*H*.10, side = r() < .5 ? 1 : -1, face = r() < .5, c = Math.cos(yaw), q = Math.sin(yaw), lx = face ? w/2*side*1.02 : (r()-.5)*w*.6, lz = face ? (r()-.5)*d*.6 : d/2*side*1.02; box(x+lx*c+lz*q, base+H*(.18+r()*.2), z+lz*c-lx*q, face ? .4 : 1.5, hh, face ? 1.5 : .4, yaw, r(), 3, r(), 1.5+r()*1.6); } });
  // a slab of the heights: long, thin and black, in one or two blades of different height, sometimes with a great sign
  const best = []; const slab = (x, z, H, yaw) => { const s = r(), base = SEA-1, w = 24+r()*24, d = 9+r()*6, c = Math.cos(yaw), q = Math.sin(yaw), twin = r() < .5, face = (-(x-cx)*q-(z-cz)*c)/Math.hypot(x-cx, z-cz), put = (ox, oz, y, a, h, b, k, seed, kind, lit, bay, sl) => box(x+ox*c+oz*q, y, z+oz*c-ox*q, a/2, h/2, b/2, yaw, seed, kind, lit, bay, sl);
    const cut = H*(.62+r()*.3), lit = .05+r()*.08; put(0, 0, base, w, cut, d, 0, s, .8, lit, 3, 1); put(w*(r()-.5)*.35, 0, base+cut, w*(.40+r()*.3), H-cut, d*.8, 0, s, .8, lit, 3, 2);
    if (twin) { const h = H*(.55+r()*.35), o = (face > 0 ? -1 : 1)*(d+3+r()*5); put(w*(r()-.5)*.5, o, base, w*(.6+r()*.3), h, d*.8, 0, r(), .8, lit, 3, 3); }
    if (r() < .5) { put(0, 0, base+H, .7, 14+r()*16, .7, 0, s, 0, 0, 3); put(0, 0, base+H, 1.6, 1.6, 1.6, 0, r(), 2, 0, 3); }
    // one great sign to a cluster: on its tallest slab with a broad side that looks at the ward
    const hub = hubs.findIndex(h => Math.hypot(x-h[0], z-h[1]) < 150);
    if (H > 100 && hub >= 0 && Math.abs(face) > .62 && !(best[hub]?.H >= H)) { const sh = H*(.40+r()*.14), side = face > 0 ? 1 : -1, ox = w*(r()-.5)*.3, oz = side*(d/2+.6); best[hub] = { H, hub, seed: r(), yaw, sh, x: x+ox*c+oz*q, y: base+cut-sh-5, z: z+oz*c-ox*q }; } };
  for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) {
    const x = cx+(i+.5*(j&1)*.6)*P+(r()-.5)*10, z = cz+j*P+(r()-.5)*10, dx = x-cx, dz = z-cz, e = Math.max(Math.abs(dx), Math.abs(dz)), d = Math.hypot(dx, dz); if (d > 800 || e < E+13) { r(); continue; }
    const harbour = sm(-205, -262, dz)*sm(420, 250, Math.abs(dx)), gate = sm(150, 60, Math.abs(dx-dz*.02))*sm(200, 260, dz); if (r() < .08+harbour*.86) continue;                       // open water
    let H = 13+r()*r()*30+8*sm(-250, 250, dz); for (const [hx, hz, s, a] of hubs) H += a*Math.exp(-((dx-hx)**2+(dz-hz)**2)/(s*s))*(.35+r()*.9); H *= mix(1, .42, gate); H = Math.min(H, mix(210, 30, gate)); if (e < E+70) H = Math.min(H, 34+r()*22);
    const near = d < 520, n = near && H < 45 ? 2+(r() < .5) : 1, yaw = Math.round(r()*3-1)*.09+(r()-.5)*.05, lit = (.07+r()*.17)*mix(1, .6, gate);
    if (H > 62 && gate < .2) { slab(x, z, Math.min(H*1.35+Math.max(0, H-95)*1.3, 335), yaw+(r() < .5 ? 0 : 1.571)); if (r() < .5) tower(x+(r()-.5)*24, z+(r()-.5)*24, 12+r()*8, 12+r()*8, 14+r()*22, yaw, lit); }
    else if (n === 1) tower(x, z, 20+r()*16, 20+r()*16, H, yaw, lit); else for (let k = 0; k < n; k++) { const a = k/n*6.283+r(), q = 11; tower(x+Math.cos(a)*q, z+Math.sin(a)*q, 13+r()*8, 13+r()*8, H*(.55+r()*.7), yaw, lit); }
  }
  const signs = best.filter(Boolean); signs.forEach((g, i) => box(g.x, g.y, g.z, g.sh*.18, g.sh/2, .4, g.yaw, g.seed, 4, (i*.37+.1)%1, 1));
  // nearest first: the camera is always inside the ring, so a near block hides the ones behind it before they cost anything
  { const n = data.length/12, far = i => Math.hypot(data[i*12]-cx, data[i*12+2]-cz), order = Array.from({ length: n }, (_, i) => i).sort((a, b) => far(a)-far(b)), old = data.slice(); order.forEach((k, i) => { for (let j = 0; j < 12; j++) data[i*12+j] = old[k*12+j]; }); }
  const N = data.length/12, vao = gl.createVertexArray(), F = [], quad = (a, b, c, d) => F.push(...a, ...b, ...c, ...a, ...c, ...d); quad([1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]); quad([-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]); quad([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]); quad([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]); quad([-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(F), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i+1); gl.vertexAttribPointer(i+1, 4, gl.FLOAT, false, 48, i*16); gl.vertexAttribDivisor(i+1, 1); } gl.bindVertexArray(null);
  const prog = G.program('skyline', VS, FS); return { count: N, tris: N*10, signs, draw(common) { G.use(prog, common); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, N); } };
}
