// Steps that work on the finished picture: bent air, waves that sweep the district, the sense view, water on the lens, speed lines, the closing of light.
import { FULL } from '../engine/gl.js';
import { BONES, rows } from '../engine/bones.js';
import { COMMON, DEPTH, CRACK } from './glsl.js';
import { m4 } from '../engine/math.js';
import { room } from './low.js';
// waves: A centre, radius. B colour, width. C darkness left behind, share of the wave still alive, reach, shape (0 round, 1 lozenge)
const FIELD_FS = `${DEPTH}uniform sampler2D cloud;uniform vec3 eye;uniform float T,sense,pulse;uniform vec3 heart;uniform vec4 wa[4],wb[4],wc[4];uniform int waves;uniform vec2 px;in vec2 uv;out vec4 o;
void main(){float z=metres(uv);vec3 p=worldAt(uv),c=vec3(0.);float a=0.;if(z<800.){
for(int i=0;i<waves;i++){vec3 d=p-wa[i].xyz;float r=wc[i].w>.5?(abs(d.x)+abs(d.z))*.8+length(d.xz)*.2:length(d.xz);r+=(texture(cloud,p.xz*.045+p.y*.03).x-.5)*3.2;float e=wa[i].w-r,w=wb[i].w,k=wc[i].y;
float line=exp(-e*e/(w*w*.02))*1.5+exp(-e*e/(w*w*.5))*.22+smoothstep(0.,w*3.5,e)*smoothstep(w*7.,0.,e)*.05;float cut=smoothstep(wc[i].z*1.05,wc[i].z*.8,r)*smoothstep(260.,60.,z);c+=wb[i].rgb*line*k*cut;a=max(a,wc[i].x*step(0.,e)*smoothstep(w*6.,0.,e)*k*cut);}
if(sense>.003){vec3 dx=dFdx(p),dy=dFdy(p),n=normalize(cross(dx,dy));float zl=metres(uv-vec2(px.x,0.)),zr=metres(uv+vec2(px.x,0.)),zu=metres(uv+vec2(0.,px.y)),zd=metres(uv-vec2(0.,px.y)),crease=smoothstep(.012,.05,(abs(zl+zr-2.*z)+abs(zu+zd-2.*z))/z);
float d=distance(p,heart),front=exp(-pow((d-pulse)*.45,2.))+exp(-pow((d-pulse)*.09,2.))*.25*step(d,pulse),lines=smoothstep(.06,.0,abs(fract(p.y*.3125)-.5)-.0)*(1.-abs(n.y))*.18;c+=vec3(.10,.42,.50)*sense*((crease*.30+lines*.12)*exp(-d*.018)*step(d,pulse+2.)+front*(.06+crease*.8+lines));a=max(a,sense*.62);}}
else if(sense>.003)a=sense*.62;o=vec4(c,a);}`;
// a ring or a pane of cracked glass that shifts the picture seen through it
const BEND_VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;${COMMON}out vec2 q;flat out vec4 b;out vec4 clip;
void main(){q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);b=B;float a=B.w*6.2832,x=B.x>.5?cos(a):1.,y=B.x>.5?sin(a):0.;gl_Position=vp*vec4(A.xyz+((camR*x+camU*y)*q.x+(camU*x-camR*y)*q.y)*A.w,1.);clip=gl_Position;}`;
const BEND_FS = `uniform sampler2D copy,depthMap;uniform float aspect;in vec2 q;flat in vec4 b;in vec4 clip;out vec4 o;${CRACK}
void main(){float r=length(q);if(r>1.)discard;vec2 uv=clip.xy/clip.w*.5+.5,off;float a;if(b.x<.5){float w=.20,k=(r-(1.-w))/w;a=smoothstep(1.,.55,abs(k));off=q/max(r,.01)*sin(k*3.1416)*.5;}
else{vec4 k=crack(q,b.w);off=vec2(ch(k.z+5.,b.w)-.5,ch(k.z+9.,b.w)-.5);a=smoothstep(1.,.55,r)*step(b.y*1.25,ch(k.z+3.,b.w)+.15);}
vec2 s=off*b.z*vec2(1.,aspect);vec3 c=textureLod(copy,uv+s,0.).rgb;o=vec4(c,a);}`;
// drops on the lens show the street upside down, small and bright
const LENS_VS = `${COMMON}uniform float wetness,aspect;out vec2 q,at;flat out vec3 k;
void main(){int i=gl_InstanceID;vec3 a=h3(i,21,2);float per=mix(1.6,4.2,a.x),t=T/per+a.y*5.,c=floor(t),f=t-c;vec3 r=h3(i,int(c),22);gl_Position=vec4(2.,2.,2.,1.);if(r.z>wetness)return;float s=mix(.010,.034,r.x*r.x*r.x+.05*a.z),run=r.x>.55?pow(f,2.2)*.55:f*.03;
at=vec2(r.x*7.13-floor(r.x*7.13),a.z*.3+r.y*.8);vec2 e=at*2.-1.;float rim=smoothstep(.25,1.05,length(e));if(r.y*.9>rim)return;at.y-=run;at.x+=sin(run*21.+r.x*30.)*.004;q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);k=vec3(s,(1.-smoothstep(.72,1.,f))*smoothstep(0.,.03,f),r.x>.55?1.+run*1.6:1.);
gl_Position=vec4((at+q*vec2(s/aspect,s*k.z))*2.-1.,0.,1.);}`;
const LENS_FS = `uniform sampler2D small;uniform float aspect;in vec2 q,at;flat in vec3 k;out vec4 o;void main(){float r=length(q*vec2(1.,q.y>0.?.86+.14*k.z*.5:1.));if(r>1.)discard;float z=sqrt(1.-r*r);vec2 s=clamp(at-q*vec2(.11,.17)*(1.2-z*.6),.002,.998);vec3 c=textureLod(small,s,0.).rgb;float edge=smoothstep(.62,1.,r);
c=c*(1.15-.75*edge)+c*smoothstep(.35,0.,length(q-vec2(-.34,.42)))*1.6+vec3(.05,.075,.09)*smoothstep(.20,.05,length(q-vec2(-.36,.46)));float a=smoothstep(1.,.80,r)*k.y;o=vec4(c*a,a*.92);}`;
// speed lines: thin, only near the edge of the frame, drawn from the point we are flying towards
const LINES_VS = `${COMMON}uniform vec2 aim;uniform float speed,aspect;out vec2 q;flat out float b;
void main(){int i=gl_InstanceID;float per=.16+.12*h3(i,30,1).x,t=T/per+h3(i,30,1).y*9.,c=floor(t),f=t-c;vec3 r=h3(i,int(c),31);float g=r.x*6.2832;vec2 d=vec2(cos(g),sin(g));q=vec2((gl_VertexID&1)*2-1,gl_VertexID>>1);float R=mix(.86,1.25,r.y)+f*.35,L=mix(.10,.34,r.z)*speed,w=mix(.0008,.0022,r.y);
vec2 p=d*(R+q.y*L);vec2 n=vec2(-d.y,d.x)*w*q.x*(.4+q.y);b=speed*(1.-abs(f*2.-1.))*mix(.25,.75,r.z);gl_Position=vec4(aim*.45+(p+n)*vec2(1.,aspect*.92),0.,1.);}`;
const LINES_FS = `in vec2 q;flat in float b;out vec4 o;void main(){o=vec4(vec3(.50,.52,.50)*b*(1.-q.x*q.x)*smoothstep(0.,.5,q.y)*.5,0.);}`;
// low health: the light closes in from the corners in the shape of the glider, and a thin line of the suit's light goes with it
// drawn as a frame with a hole: the middle of the picture, where nothing closes in, is never touched
const CLOSE_VS = `uniform float low,beat,hurt;out vec2 uv;void main(){const float n=1.18;float a=float(gl_VertexID>>1)*.19634954,e=mix(1.75,.98,low)-beat*.05*low,R=min(low>.02?e-.26:9.,hurt>.02?1.10:9.);vec2 d=vec2(cos(a),sin(a)),m=abs(d)*vec2(1.,.86);float k=pow(pow(m.x+1e-6,n)+pow(m.y+1e-6,n),1./n);vec2 p=d*((gl_VertexID&1)==0?R/k:4.);uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const CLOSE_FS = `uniform float low,beat,aspect,hurt;in vec2 uv;out vec4 o;void main(){vec2 p=abs(uv*2.-1.)*vec2(1.,.86);float n=1.18,d=pow(pow(p.x,n)+pow(p.y,n),1./n),e=mix(1.75,.98,low)-beat*.05*low;float a=smoothstep(e-.22,e+.62,d)*min(.93,low*1.35),l=smoothstep(.30,0.,abs(d-e-.06))*low*(.012+.030*beat);
// a blow: the outermost corners go dark for a moment with a thin warm edge. Never a wash of colour: warnings on the ground are red too
float c=hurt*smoothstep(1.12,1.95,d);o=vec4(vec3(1.,.42,.12)*l+vec3(.035,.007,.004)*c,1.-(1.-a)*(1.-.55*c));}`;
// people and lamps seen through walls
const GHOST_VS = `layout(location=0) in vec3 P;layout(location=1) in vec4 N;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;${BONES}uniform float swell;out vec3 wp,n;void main(){mat4 m=pose(B,K);n=mat3(m)*N.xyz;vec4 w=m*vec4(P,1.);w.xyz+=normalize(n)*swell;wp=w.xyz;gl_Position=vp*w;}`;
const GHOST_FS = `uniform vec3 eye,tint;uniform float ghost,T;in vec3 wp,n;out vec4 o;void main(){vec3 v=normalize(eye-wp);float f=pow(1.-abs(dot(normalize(n),v)),2.2),scan=.75+.25*smoothstep(.2,.5,abs(fract(wp.y*9.-T*.7)-.5));o=vec4(tint*(f*1.5+.055)*scan*ghost,0.);}`;
// the hero with light bent round him: the picture behind, shifted along his surface, and rain breaking on his outline
const VEIL_VS = `layout(location=0) in vec3 P;layout(location=1) in vec4 N;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;${BONES}out vec3 wp,n,b;void main(){mat4 m=pose(B,K);b=P;n=mat3(m)*N.xyz;vec4 w=m*vec4(P,1.);w.xyz+=normalize(n)*.006;wp=w.xyz;gl_Position=vp*w;}`;
// the lamps are added up here and not at the corners: with the bones they would need more numbers there than every device has room for
const VEIL_FS = `${COMMON}${DEPTH}uniform sampler2D copy;uniform vec2 res;uniform float veil,rain;in vec3 wp,n,b;out vec4 o;float h(vec3 p){return fract(sin(dot(p,vec3(41.7,97.3,17.9)))*4173.13);}
void main(){vec2 uv=gl_FragCoord.xy*res;vec3 e=wp-eye,v=normalize(e),N=normalize(n);float z=dot(e,camF),f=-dot(N,v);if(f<=0.||metres(uv)<z-.09)discard;float edge=1.-f,bend=edge*edge*(.030+.10/max(z,1.));vec2 s=clamp(uv+vec2(dot(N,camR),dot(N,camU))*bend,res,1.-res);vec3 c=texture(copy,s).rgb;
// beads of water: small cells on the suit that light up in turn, most of them where the outline turns away
vec3 g=b*58.,i=floor(g),q=fract(g)-.5;float r=h(i),t=fract(T*(.7+.9*r)+r*7.),bead=smoothstep(.36,.10,length(q))*step(1.-.55*rain,h(i+7.))*pow(1.-t,2.);float rim=pow(edge,3.2);vec3 l=lit(wp,1.6);
c=c*(1.-.30*rim)+(l+.016)*(rim*.55+bead*(.60+6.*edge*edge));o=vec4(c*veil,veil);}`;
const MARK_VS = `${COMMON}uniform float sense,pulse;uniform vec3 heart;uniform vec4 mk[24];uniform vec4 mc[24];out vec2 q;out vec4 c;void main(){vec4 m=mk[gl_InstanceID];gl_Position=vec4(2.,2.,2.,1.);if(m.w<=0.||distance(m.xyz,heart)>pulse)return;float d=distance(m.xyz,eye);q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);float s=max(.17,pix*d*7.);c=vec4(mc[gl_InstanceID].rgb*sense*exp(-d*.016),m.w);gl_Position=vp*vec4(m.xyz+(camR*q.x+camU*q.y*1.5)*s,1.);}`;
const MARK_FS = `in vec2 q;in vec4 c;out vec4 o;void main(){float d=abs(q.x)+abs(q.y);if(d>1.)discard;float line=smoothstep(.17,.03,abs(d-.84)),fill=step(q.y*.5+.5,c.w*.84+.08)*step(d,.62);o=vec4(c.rgb*(line*1.5+fill*.9+pow(1.-d,3.)*.5),0.);}`;

export function createScreen(W, common, cloud) {
  const { G } = W, { gl } = G, prog = { field: G.program('field', FULL, FIELD_FS), bend: G.program('bend', BEND_VS, BEND_FS), lens: G.program('lens', LENS_VS, LENS_FS), lines: G.program('lines', LINES_VS, LINES_FS), close: G.program('close', CLOSE_VS, CLOSE_FS), ghost: G.program('ghost', GHOST_VS, GHOST_FS), mark: G.program('mark', MARK_VS, MARK_FS), veil: null };
  try { prog.veil = G.program('veil', VEIL_VS, VEIL_FS); } catch (e) { console.error('the bent light could not start:', e); }
  const depth = { tex: null, target: gl.TEXTURE_2D }, hold = {}, rect = new Float64Array(4), nf = new Float32Array(2), res = new Float32Array(2); let fbo = null, seen = null;
  const wa = new Float32Array(16), wb = new Float32Array(16), wc = new Float32Array(16), waves = [0, 1, 2, 3].map(() => ({ on: false, r: 0, speed: 0, reach: 0, w: 1, dark: 0, p: [0, 0, 0], c: [0, 0, 0], shape: 0 })), bends = new Float32Array(8*6), slots = Array.from({ length: 6 }, () => ({ on: false, p: [0, 0, 0], r: 0, t: 0, life: 1, kind: 0, amt: 0, seed: 0 }));
  const bv = gl.createVertexArray(), bb = gl.createBuffer(); gl.bindVertexArray(bv); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, bends, gl.DYNAMIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  const u = { depthMap: depth, nearFar: nf, inv: null, res, px: res, cloud, aspect: 1.6, sense: 0, pulse: 0, heart: new Float32Array(3), wa, wb, wc, waves: 0, copy: null, small: null, wetness: 0, aim: new Float32Array(2), speed: 0, low: 0, beat: 0, hurt: 0, tint: null, ghost: new Float32Array(1), veil: 0, rain: 0, swell: 0, rows: null, mk: new Float32Array(96), mc: new Float32Array(96) };
  // widens rect (0..1 on the screen) by a ball in the world; a ball round the eye takes everything
  const around = (px, py, pz, r) => { const c = W.cam, e = common.eye, R = common.camR, V = common.camU, F = common.camF, x = px-e[0], y = py-e[1], z = pz-e[2], d = x*F[0]+y*F[1]+z*F[2]; if (d < -r) return; if (d < r*1.2) { rect[0] = rect[1] = 0; rect[2] = rect[3] = 1; return; }
    const ty = Math.tan(c.fov/2), tx = ty*u.aspect, a = (x*R[0]+y*R[1]+z*R[2])/tx, b = (x*V[0]+y*V[1]+z*V[2])/ty, n = d-r, q = r/tx, s = r/ty, m = .06; rect[0] = Math.min(rect[0], clamp01(.5+.5*Math.min((a-q)/n, (a-q)/(d+r))-m)); rect[2] = Math.max(rect[2], clamp01(.5+.5*Math.max((a+q)/n, (a+q)/(d+r))+m)); rect[1] = Math.min(rect[1], clamp01(.5+.5*Math.min((b-s)/n, (b-s)/(d+r))-m)); rect[3] = Math.max(rect[3], clamp01(.5+.5*Math.max((b+s)/n, (b+s)/(d+r))+m)); };
  const show = { k: 0, r: 25, tint: new Float32Array(3) }, near = new Array(8).fill(null), far = new Float64Array(8);
  const ghost = (F, a, d, tint) => { const mesh = a.body && F.far?.[a.figure] || F.meshOf(a); if (!mesh) return; u.tint = tint; u.rows = rows(F.matrices(a)); u.swell = .004+d*.0007; G.use(prog.ghost, common); G.set(prog.ghost, u); mesh.draw(); };
  const S = { u, waves, slots, prog, show,
    wave(p, reach, speed, r, g, b, { width = 1.6, dark = 0, shape = 0, from = 0 } = {}) { const w = waves.find(q => !q.on) ?? waves[0]; w.on = true; w.r = from; w.speed = speed; w.reach = reach; w.w = width; w.dark = dark; w.shape = shape; w.p[0] = p[0]; w.p[1] = p[1]; w.p[2] = p[2]; w.c[0] = r; w.c[1] = g; w.c[2] = b; },
    // small ones only in the best quality: each picture with one of them needs a copy to look through
    bend(x, y, z, r, life, amt, kind = 0, seed = 0) { if (W.settings.reduceMotion || r < 1.5 && W.settings.quality !== 'sharp') return; const s = slots.find(q => !q.on) ?? slots[0]; s.on = true; s.t = 0; s.r = r; s.life = life; s.amt = amt; s.kind = kind; s.seed = seed; s.p[0] = x; s.p[1] = y; s.p[2] = z; },
    update(dt) { for (const w of waves) if (w.on) { w.r += w.speed*dt; if (w.r > w.reach*1.08) w.on = false; } for (const s of slots) if (s.on && (s.t += dt) > s.life) s.on = false; },
    // the picture post.js has just resolved, without its depth attached, so depth can be read. begin() only takes note of it, target() points at it
    begin(c) { const sc = W.post.scene; if (seen !== sc) { seen = sc; fbo ??= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sc.tex.tex, 0); depth.tex = sc.depth.tex; res[0] = 1/sc.w; res[1] = 1/sc.h; u.aspect = sc.w/sc.h; } nf[0] = c.near; nf[1] = c.far; u.inv = c.inv; },
    target() { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, seen.w, seen.h); },
    // Copies of the picture to look through, taken before anything is drawn over it: that way the big picture is opened only once a frame.
    // Bent air and the bent light copy just the rectangle they need, water on the lens takes a small blurred one.
    grab(hero) { rect[0] = rect[1] = 1; rect[2] = rect[3] = 0; for (const s of slots) if (s.on) around(s.p[0], s.p[1], s.p[2], s.r+.4); if (hero) around(hero.p[0], hero.p[1]+1, hero.p[2], 1.7);
      if (rect[2] > rect[0] && rect[3] > rect[1]) { const copy = room(W, hold, 'fx through', seen.w, seen.h), x0 = Math.floor(rect[0]*seen.w), y0 = Math.floor(rect[1]*seen.h), x1 = Math.ceil(rect[2]*seen.w), y1 = Math.ceil(rect[3]*seen.h); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, copy.fbo); gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST); u.copy = copy.tex; }
      if (u.wetness > .01) { const w = Math.ceil(seen.w/4), h = Math.ceil(seen.h/4); const tiny = room(W, hold, 'fx lens', w, h); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, tiny.fbo); gl.blitFramebuffer(0, 0, seen.w, seen.h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR); u.small = tiny.tex; } },
    field() { let n = 0; for (const w of waves) if (w.on && n < 4) { const o = n++*4; wa[o] = w.p[0]; wa[o+1] = w.p[1]; wa[o+2] = w.p[2]; wa[o+3] = w.r; wb[o] = w.c[0]; wb[o+1] = w.c[1]; wb[o+2] = w.c[2]; wb[o+3] = w.w; wc[o] = w.dark; wc[o+1] = Math.min(1, 2.2*(1.08-w.r/w.reach)); wc[o+2] = w.reach; wc[o+3] = w.shape; } u.waves = n; if (!n && u.sense < .004) return; G.use(prog.field, common); G.set(prog.field, u); G.full(); },
    // Outlines of people through walls, the simple bodies will do. In the sense view everybody; else, while show.k is above 0, the eight nearest of the Choir within show.r metres of the hero.
    // show belongs to whoever writes it: { k strength 0..1, r metres, tint }
    ghosts() { const F = W.figures, c = W.cam, all = u.sense >= .004; if (!all && !(show.k > .004)) return; const h = W.hero?.p; let n = 0; if (!all && !h) return; u.ghost[0] = all ? u.sense : show.k;
      for (const a of W.actors) { if (a.hidden || a.dead || !all && a.team !== 'choir') continue; const q = all ? u.heart : h, x = a.p[0]-q[0], y = a.p[1]-q[1], z = a.p[2]-q[2], d = Math.sqrt(x*x+y*y+z*z); if (all ? d > u.pulse || d > 75 : d > show.r) continue; if ((a.p[0]-c.p[0])*c.dir[0]+(a.p[1]+1-c.p[1])*c.dir[1]+(a.p[2]-c.p[2])*c.dir[2] < -1) continue;
        if (all) ghost(F, a, d, a.team === 'choir' ? CHOIR : a.team === 'hero' ? HERO : CIV); else { let i = n < 8 ? n++ : 8; if (i === 8 && far[7] <= d) continue; if (i === 8) i = 7; while (i > 0 && far[i-1] > d) { far[i] = far[i-1]; near[i] = near[i-1]; i--; } far[i] = d; near[i] = a; } }
      if (!all) { for (let i = 0; i < n; i++) { ghost(F, near[i], far[i], show.tint); near[i] = null; } return; }
      G.use(prog.mark, common); G.set(prog.mark, u); gl.bindVertexArray(G.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 24); },
    bent() { let n = 0; for (const s of slots) if (s.on) { const o = n++*8, k = s.t/s.life, e = 1-(1-k)*(1-k)*(1-k); bends[o] = s.p[0]; bends[o+1] = s.p[1]; bends[o+2] = s.p[2]; bends[o+3] = s.kind ? s.r : s.r*e+.05; bends[o+4] = s.kind; bends[o+5] = k; bends[o+6] = s.amt*(1-k)*(s.kind ? 1-k*.5 : 1); bends[o+7] = s.seed ?? 0; } if (!n || !u.copy) return; gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bends, 0, n*8); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); G.use(prog.bend, common); G.set(prog.bend, u); gl.bindVertexArray(bv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); },
    veiled(a) { if (u.veil < .02 || a.hidden || !prog.veil) return; const mesh = W.figures.meshOf(a); if (!mesh || !u.copy) return; u.rows = rows(W.figures.matrices(a)); G.use(prog.veil, common); G.set(prog.veil, u); mesh.draw(); },
    front() { if (u.wetness > .01 && u.small) { G.use(prog.lens, common); G.set(prog.lens, u); gl.bindVertexArray(G.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 64); }
      if (u.speed > .01) { G.use(prog.lines, common); G.set(prog.lines, u); gl.bindVertexArray(G.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 46); }
      if (u.low > .02 || u.hurt > .02) { G.use(prog.close, common); G.set(prog.close, u); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 66); } } };
  return S;
}
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const CHOIR = new Float32Array([.16, 1.5, 1.8]), HERO = new Float32Array([.55, .24, .06]), CIV = new Float32Array([.9, .62, .30]);
