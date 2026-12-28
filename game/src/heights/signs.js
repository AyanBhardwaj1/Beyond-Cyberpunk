// The great signs: panels as high as a house, drawn in the shader from one small sheet of shapes (tools/heights_art.py), big lettering, painted numbers, and a heron made of light.
// Our own brands and the ward's own shops only. Everything here is one buffer and three draw calls: panels, letters, holograms.
import { LIGHT } from '../render/light.js';
import { TINT, TINTS } from './shade.js';
export const KIND = { sella: 0, moth: 1, eel: 2, globe: 3, clock: 4, bars: 5, letter: 10, paint: 11, heron: 12 };
const VS = `layout(location=0) in vec3 P;layout(location=1) in vec4 Q;layout(location=2) in vec4 K;uniform mat4 vp;out vec3 wp;out vec2 q;flat out vec2 sz;flat out vec4 k;void main(){wp=P;q=Q.xy;sz=Q.zw;k=K;gl_Position=vp*vec4(P,1.);}`;
const HEAD = `${TINT}in vec3 wp;in vec2 q;flat in vec2 sz;flat in vec4 k;out vec4 o;uniform sampler2D art;uniform float clock;
const vec2 SHEET=vec2(2048.,1728.);float pic(int n,int layer,vec2 u){if(min(min(u.x,u.y),min(1.-u.x,1.-u.y))<0.)return 0.;vec2 c=vec2(float(n%2*2+layer)*512.,192.+float(n/2)*768.);return texture(art,(c+clamp(vec2(u.x,1.-u.y),.002,.998)*vec2(512.,768.))/SHEET).r;}
float on(float d,float s){return smoothstep(.5-s,.5+s,d);}`;
// q: 0..1 across and up, sz: metres. Every picture has one colour and much black
const PANEL = `${LIGHT}${HEAD}
void main(){int kind=int(k.x);vec3 t=TINTS[int(k.y)],c=vec3(0.);float T=clock+k.z*7.3;vec2 p=q*sz,px=fwidth(p);float a=sz.x/sz.y,s=.06+max(px.x,px.y)*.02;
if(kind==0){ // SELLA TIDE: her hair is the tide
 float w=sz.x,hh=w*1.5;vec2 u=vec2(q.x,(p.y-(sz.y-hh))/hh);float left=smoothstep(.62,.0,u.x);vec2 f=u+vec2(0.,sin(u.x*26.-T*1.5+u.y*5.)*.012*left+sin(u.x*11.+T*.7)*.010*left);
 float body=pic(0,0,u),lines=pic(0,1,f),in_=on(body,s);float rim=in_*(1.-smoothstep(.5,.80,body));c=t*(in_*(.16+.50*smoothstep(.2,1.,u.x)*smoothstep(1.,.35,u.y))+rim*.75);c+=mix(t,vec3(1.,.93,.86),.72)*on(lines,s)*(1.5+.7*sin(u.x*9.-T*2.2+u.y*13.));
 float sea=sz.y-hh;if(p.y<sea+5.){float y=p.y/1.35,r=floor(y),v=sin(p.x*.55+r*1.7+T*(.5+.13*mod(r,3.)))*.32+.5;c+=mix(t,vec3(1.),.25)*smoothstep(.11+px.y/1.35,.05,abs(fract(y)-v))*.55*smoothstep(sea+5.,sea-2.,p.y);}
 c+=t*.012*smoothstep(.0,1.,q.y);}
else if(kind==1){ // NIGHTMILK: a moth, a thin moon, a cup
 float w=sz.x,hh=w*1.5;vec2 u=vec2(q.x,(p.y-(sz.y-hh)*.72)/hh);float beat=.70+.30*cos(T*2.1+.6*sin(T*.7)),wing=step(.445,u.y);vec2 f=vec2(.5+(u.x-.5)/mix(1.,beat,wing*smoothstep(.02,.10,abs(u.x-.5))),u.y+.010*sin(T*2.1)*wing);
 float A=on(pic(1,0,f),s),L=on(pic(1,1,f),s);vec3 cream=vec3(1.,.90,.74);c=A*mix(mix(t,cream,.55)*(.40+.55*smoothstep(.95,.5,u.y)),cream*1.5,1.-wing)*(.55+.45*beat);c=mix(c,vec3(.02),L*.9*wing)+L*(1.-wing)*cream;c+=vec3(1.,.55,.18)*L*.30*wing;
 float thread=smoothstep(.02,.0,abs(u.x-.485))*step(.10,u.y)*step(u.y,.21);c+=cream*thread*1.4*step(.5,fract(u.y*30.+T*3.));float r=length((u-vec2(.5,.30))*vec2(1.,1.5));c+=t*.05*exp(-r*5.)+t*.008;}
else if(kind==2){ // EEL COUNTER: it winds up the wall and never arrives
 float n=max(1.,floor(sz.y/(sz.x*1.5)+.5));vec2 u=vec2(q.x+sin(q.y*sz.y*.21-T*1.4)*.035,fract(q.y*n));float A=pic(3,0,u),L=pic(3,1,u);float in_=on(A,s);c=t*in_*(.35+.9*(1.-smoothstep(.5,.85,A)))+mix(t,vec3(1.),.6)*on(L,s)*1.6;float up=fract(q.y*1.3-T*.16);c*=.55+.9*smoothstep(.75,1.,up);c+=t*.010;}
else if(kind==3){ // MERIDIAN LIFT: a turning globe of thin lines, and one car that goes straight up through it
 vec2 g=(p-vec2(sz.x*.5,sz.y*.58))/(sz.x*.40);float r=length(g),w=max(px.x/(sz.x*.40),.006)*1.2;vec3 l=vec3(0.);if(r<1.){float z=sqrt(1.-r*r),lon=atan(g.x,z)+T*.16,lat=asin(g.y),fl=fwidth(lon),e=max(cos(lat),.12);float m=abs(fract(lon*3.8197)-.5)/3.8197*e*z*0.+abs(fract(lon*3.8197)-.5)/3.8197,b=abs(fract(lat*3.8197)-.5)/3.8197;l+=t*(smoothstep(.030+min(fl,.2),.012,m)*.8*z+smoothstep(.026+w*2.,.010,b)*.45*z)+t*.05*z;}
 l+=t*1.3*smoothstep(.022+w,.010,abs(r-1.));float x=abs(p.x-sz.x*.5),lane=smoothstep(.42+px.x,.30,x);l=mix(l,t*.9,lane*.8);float H=sz.y+16.,y=fract(T*.055)*H-8.,car=smoothstep(2.6+px.y,2.3,abs(p.y-y))*smoothstep(1.25+px.x,1.1,x);l=mix(l,vec3(1.,.97,.9)*3.6,car);l+=t*1.6*lane*exp(-max(y-p.y,0.)*.09)*step(p.y,y);c=l+t*.015;}
else if(kind==4){ // ANSEL CLOCKS: the right time of the night
 vec2 g=(p-vec2(sz.x*.5,sz.y-sz.x*.5))/(sz.x*.46);float r=length(g),an=atan(g.x,g.y)/6.2831853,w=max(px.x,px.y)/(sz.x*.46)*1.3;float h=fract(an*12.+.5)-.5,m=fract(an*60.+.5)-.5;c+=t*1.1*smoothstep(.028+w,.018,abs(r-.97));c+=t*1.7*smoothstep(.030+w,.020,abs(h)*r*.5236)*smoothstep(.70-w,.70,r)*smoothstep(.88+w,.88,r);c+=t*.5*smoothstep(.009+w,.004,abs(m)*r*.1047)*step(.82,r)*step(r,.88);
 float now=7800.+clock,am=fract(now/3600.),ah=fract(now/43200.),as=fract(floor(now)/60.);vec2 dm=vec2(sin(am*6.2831853),cos(am*6.2831853)),dh=vec2(sin(ah*6.2831853),cos(ah*6.2831853)),ds=vec2(sin(as*6.2831853),cos(as*6.2831853));
 float hm=smoothstep(.030+w,.022,abs(dot(g,vec2(dm.y,-dm.x))))*step(-.12,dot(g,dm))*step(dot(g,dm),.80),hh=smoothstep(.045+w,.036,abs(dot(g,vec2(dh.y,-dh.x))))*step(-.10,dot(g,dh))*step(dot(g,dh),.52),hs=smoothstep(.010+w,.005,abs(dot(g,vec2(ds.y,-ds.x))))*step(-.2,dot(g,ds))*step(dot(g,ds),.86);c=mix(c,vec3(1.,.95,.85)*2.4,max(hm,hh));c+=vec3(1.,.4,.2)*hs*2.;c+=t*.05*step(r,.97)+t*.02;}
else{ // rows of slow bars, for boards over the road
 float r=floor(q.y*5.),x=fract(q.x*1.4-T*(.05+.03*r)+r*.37);c=t*step(x,.55)*smoothstep(.42,.36,abs(fract(q.y*5.)-.5))*1.1;}
// rows of lamps, seen from near only
vec2 g=abs(fract(p/.22)-.5);float near=clamp(1.5-max(px.x,px.y)/.09,0.,1.);c*=mix(1.,smoothstep(.50,.30,max(g.x,g.y))*1.9,near);vec2 b=min(p,sz-p);c*=smoothstep(.25,.35,min(b.x,b.y));float tear=step(.985,fract(sin(floor(clock*9.)+k.z*37.)*4375.5));c*=1.-.5*tear*step(.5,fract(q.y*7.+clock));
vec3 V=normalize(eye-wp),N=normalize(cross(dFdx(wp),dFdy(wp)));if(dot(N,V)<0.)N=-N;c=c*k.w*mix(.03,1.,dayK.y)+vec3(.010,.013,.016)*(ambient(N)*4.+.2)+fogTint(reflect(-V,N))*(.04+.6*pow(1.-max(dot(N,V),0.),5.));o=vec4(fogged(c,wp),1.);}`;
const LETTER = `${LIGHT}${HEAD}
void main(){if(!gl_FrontFacing)discard;float d=texture(art,q/SHEET).r,s=clamp(fwidth(d)*.7,.02,.5);vec3 t=TINTS[int(k.y)];int kind=int(k.x);float a=smoothstep(.5-s,.5+s,d);
if(kind==${KIND.paint}){a*=k.w;o=vec4(fogged(vec3(.012,.014,.016),wp)*a,a);return;}
float halo=smoothstep(.05,.5,d);vec3 c=mix(t,vec3(1.),.35*smoothstep(.62,.95,d))*k.w*mix(.04,1.,dayK.y);float fc=fogClear(wp);o=vec4((mix(fogTint(normalize(wp-eye)),c,fc)*a+t*halo*halo*.10*k.w*fc*(1.-a)),a);}`;
// a heron of light, forty metres high, that lifts its feet out of the canal. The picture turns with the viewer about its own axis
const HOLO_VS = `layout(location=0) in vec3 P;layout(location=1) in vec4 Q;layout(location=2) in vec4 K;uniform mat4 vp;uniform vec3 eye;out vec3 wp;out vec2 q;flat out vec2 sz;flat out vec4 k;void main(){vec2 d=normalize(eye.xz-P.xz);wp=vec3(P.x+d.y*(Q.x-.5)*Q.z,P.y+Q.y*Q.w,P.z-d.x*(Q.x-.5)*Q.z);q=Q.xy;sz=Q.zw;k=K;gl_Position=vp*vec4(wp,1.);}`;
const HOLO = `${LIGHT}${HEAD}uniform vec4 him;
void main(){vec3 t=TINTS[int(k.y)];float T=clock,y=q.y,d=distance(wp,eye),near=distance(wp,him.xyz),stir=smoothstep(9.,2.,near);float row=floor(y*sz.y/.42),j=h1(row+floor(T*11.))-.5;vec2 u=q;u.x+=j*(.004+.16*stir)+step(.988,h1(floor(y*9.)+floor(T*5.)))*.05*j*4.;
float sway=sin(T*.45),step_=max(0.,sin(T*.9));u.x+=(.012*sway)*smoothstep(.2,1.,y);if(u.x>.55&&y<.45)u.y-=step_*.035*smoothstep(.45,.2,y);
float A=pic(2,0,u),L=pic(2,1,u),e=.05,in_=smoothstep(.5-e,.5+e,A),rim=in_*(1.-smoothstep(.5,.72,A));vec3 c=t*(in_*(.10+.12*y)+rim*.85)+mix(t,vec3(1.),.6)*smoothstep(.45,.55,L)*.9;float px=fwidth(y*sz.y);c*=mix(1.,.55+.75*smoothstep(.2,.5,abs(fract(y*sz.y/.42-T*.6)-.5)),clamp(1.4-px*3.,0.,1.));
float cone=smoothstep(.5,.0,abs(q.x-.5)/(.10+.9*y))*exp(-y*3.2)*.10;c+=t*cone;c*=k.w*mix(.05,1.,dayK.y)*(.9+.1*sin(T*31.))*smoothstep(1.5,6.,d);o=vec4(c*fogClear(wp),0.);}`;
export async function loadArt(W, load) {
  const { G } = W, { gl } = G, J = await load.json('./assets/heights/art.json'), img = await load.image('./assets/heights/art.webp', J.bytes); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const tex = G.tex(img.width, img.height, { internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE, data: img, mips: true }); img.close?.(); return { J, tex };
}
export function signBook(J) {
  const lists = [[], [], []], places = [], B = { places };
  const spot = (F, side, p, s, y) => side === 'x+' ? F.at(p, y, -s) : side === 'x-' ? F.at(p, y, s) : side === 'z+' ? F.at(s, y, p) : F.at(-s, y, p);
  const quad = (l, a, b, c, d, uv, w, h, k) => { const i = [[a, uv[0], uv[1]], [b, uv[2], uv[1]], [c, uv[2], uv[3]], [d, uv[0], uv[3]]]; for (const j of [0, 1, 2, 0, 2, 3]) { const [p, u, v] = i[j]; lists[l].push(p[0], p[1], p[2], u, v, w, h, ...k); } };
  // a panel on a wall. s0, s1: from left to right as seen from outside, measured along the wall from the middle of the tower
  B.panel = (F, side, p, s0, s1, y0, y1, kind, tint, power = 1.5, seed = places.length) => { quad(0, spot(F, side, p, s0, y0), spot(F, side, p, s1, y0), spot(F, side, p, s1, y1), spot(F, side, p, s0, y1), [0, 0, 1, 1], s1-s0, y1-y0, [KIND[kind], tint, seed, power]); const g = side[1] === '+' ? 1 : -1, n = side[0] === 'x' ? F.at(g, 0, 0) : F.at(0, 0, g), c = spot(F, side, p, (s0+s1)/2, (y0+y1)/2); places.push({ kind, c, n: [n[0]-F.ox, 0, n[2]-F.oz], w: s1-s0, h: y1-y0, tint, power }); };
  // writing, seen from its own side only: a word that stands free needs a second one that looks the other way. size: height of a capital. down: letters below each other. The place (s, y) is the middle of the first line or letter
  B.text = (F, side, p, s, y, size, str, { tint = 0, power = 2, down = false, paint = false, space = 1 } = {}) => {
    const cell = size*J.cell/58, g = [...str], wide = c => c === ' ' ? .42 : (J.glyphs[c]?.[1] ?? .5)*1.12*space, total = g.reduce((a, c) => a+wide(c)*cell, 0); let x = s-total/2;
    g.forEach((c, i) => { const w = wide(c)*cell, k = J.glyphs[c]?.[0]; const cx = down ? s : x+w/2, cy = down ? y-i*size*1.42*space : y; x += w; if (k === undefined) return; const X = k%J.cols*J.cell, Y = Math.floor(k/J.cols)*J.cell, e = cell/2; quad(1, spot(F, side, p, cx-e, cy-e), spot(F, side, p, cx+e, cy-e), spot(F, side, p, cx+e, cy+e), spot(F, side, p, cx-e, cy+e), [X, Y+J.cell, X+J.cell, Y], 1, 1, [paint ? KIND.paint : KIND.letter, tint, 0, power]); }); return total; };
  B.holo = (x, y, z, w, h, tint, power = 1) => { const p = [x, y, z]; quad(2, p, p, p, p, [0, 0, 1, 1], w, h, [KIND.heron, tint, 0, power]); };
  B.finish = (W, art) => {
    const { G } = W, { gl } = G, all = new Float32Array(lists.flat()), n = lists.map(l => l.length/11), prog = [G.program('great signs', VS, PANEL), G.program('letters', VS, LETTER), G.program('hologram', HOLO_VS, HOLO)], vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW); [[3, 0], [4, 12], [4, 28]].forEach(([k, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 44, o); }); gl.bindVertexArray(null);
    const U = { vp: null, art: art.tex, clock: 0, him: new Float32Array(4) }, first = [0, n[0], n[0]+n[1]]; const go = i => { if (!n[i]) return; G.use(prog[i], W.light.uniforms(W.cam.p, true)); G.set(prog[i], U); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, first[i], n[i]); gl.bindVertexArray(null); };
    return { count: n, bytes: all.byteLength, draw(vp) { U.vp = vp; U.clock = W.time; gl.disable(gl.BLEND); go(0); gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); go(1); gl.disable(gl.BLEND); gl.depthMask(true); },
      glow(vp) { U.vp = vp; U.clock = W.time; const h = W.hero?.p; if (h) { U.him[0] = h[0]; U.him[1] = h[1]+1; U.him[2] = h[2]; } gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); go(2); gl.disable(gl.BLEND); gl.depthMask(true); } }; };
  return B;
}
