// HDR frame: multisampled scene -> resolve -> optional sun shafts -> bloom chain -> film grade to screen.
// The buffers are made once, for the largest picture this setting allows. part() says how much of them is drawn: a smaller picture costs nothing but a number.
import { FULL } from './gl.js';
// at: the part of the source that holds the picture, see G.part
const READ = `uniform sampler2D src;uniform vec4 at;uniform vec2 px;vec3 T(vec2 u){return texture(src,clamp(u*at.xy,.5*px*at.xy,at.zw)).rgb;}`;
// the first step takes four soft samples and holds back single glaring dots, so that nothing sparkles
const FIRST = `${READ}in vec2 uv;out vec4 o;vec3 s(float x,float y){vec3 c=min(T(uv+vec2(x,y)*px),vec3(60.));return c/(1.+max(c.r,max(c.g,c.b))*.12);}
void main(){o=vec4((s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.25,1.);}`;
const DOWN = `${READ}in vec2 uv;out vec4 o;vec3 s(float x,float y){return T(uv+vec2(x,y)*px);}
void main(){vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),k=s(1.,1.),l=s(-1.,-1.),m=s(1.,-1.);
o=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.);}`;
const UP = `${READ}in vec2 uv;out vec4 o;void main(){vec3 c=T(uv)*4.;
for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=T(uv+d*px);}
c+=2.*(T(uv+vec2(px.x,0.))+T(uv-vec2(px.x,0.))+T(uv+vec2(0.,px.y))+T(uv-vec2(0.,px.y)));o=vec4(c/16.,1.);}`;
// crisp: a smaller picture is stretched over the page, so its edges are drawn a little firmer
const GRADE = `${READ}uniform sampler2D bloom,shafts;uniform vec4 bat,sat4;uniform float time,exposure,bloomAmt,shaftAmt,vig,fade,sat,crisp;in vec2 uv;out vec4 o;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
vec3 film(vec3 x){x=max(x,0.);float l=dot(x,vec3(.25,.6,.15));x=mix(x,vec3(l),smoothstep(1.2,9.,l)*.55);return clamp((x*(2.43*x+.05))/(x*(2.31*x+.62)+.16),0.,1.);}
void main(){vec2 q=uv-.5;float r=dot(q,q);vec3 c=T(uv);
#ifdef LITE
if(crisp>0.){vec3 a=T(uv+vec2(px.x,0.)),b=T(uv-vec2(px.x,0.)),d=T(uv+vec2(0.,px.y)),e=T(uv-vec2(0.,px.y));c=clamp(c+(c-(a+b+d+e)*.25)*crisp,min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e))));}
#else
c.r=T(uv+q*r*.0035).r;c.b=T(uv-q*r*.0035).b;                       // faint lens fringe at the edges
c+=texture(shafts,min(uv*sat4.xy,sat4.zw)).rgb*shaftAmt;
#endif
c=mix(c,texture(bloom,min(uv*bat.xy,bat.zw)).rgb/6.,bloomAmt);
c*=exposure*(1.-vig*smoothstep(.12,.72,r*1.35));c=film(c);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c,c*vec3(.97,1.005,1.03),smoothstep(.35,0.,l));
c=pow(c,vec3(1./2.2));c+=(h(uv*917.+fract(time)*7.)-.5)*(.022*(1.-l)+.004);o=vec4(c*fade,1.);}`;

export function createPost(G) {
  const { gl } = G, first = G.program('first', FULL, FIRST), down = G.program('down', FULL, DOWN), up = G.program('up', FULL, UP), grades = {}, grade = lite => grades[lite] ??= G.program('grade', FULL, lite ? `#define LITE\n${GRADE}` : GRADE);
  let ms, scene, chain = [], half, tmp, W = 0, H = 0, w = 0, h = 0, S = 0, deep = null; const whole = new Float32Array([1, 1, 1, 1]), black = G.tex(1, 1, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, data: new Uint8Array([0, 0, 0, 255]) }), soft = (a, b) => G.target(G.tex(a, b, G.hdr)), BOTH = [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT], DEEP = [gl.DEPTH_ATTACHMENT];
  const P = { black, made: 0,
    // The buffers for pictures up to a x b. shafts: something reads the depth afterwards
    resize(a, b, samples = 2, shafts = false) { if (a === W && b === H && samples === S && !!deep === shafts) { P.part(a, b); return; } P.free(); W = a; H = b; S = samples; P.made++;
      ms = G.msaa(a, b, samples); if (shafts) deep = G.tex(a, b, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST }); scene = G.target(G.tex(a, b, G.hdr), deep); if (shafts) { half = G.target(G.tex(a>>1, b>>1)); tmp = G.target(G.tex(a>>1, b>>1)); }
      for (let i = 0, x = a>>1, y = b>>1; i < 6 && x > 8 && y > 8; i++, x >>= 1, y >>= 1) chain.push(soft(x, y)); P.scene = scene; P.half = half; P.tmp = tmp; P.ms = ms; P.part(a, b); },
    // How much of them the next picture fills
    part(a, b) { a = Math.max(16, Math.min(W, a)); b = Math.max(16, Math.min(H, b)); if (a === w && b === h && scene.at) return; P.w = w = a; P.h = h = b; G.part(ms, a, b); G.part(scene, a, b); if (half) { G.part(half, a>>1, b>>1); G.part(tmp, a>>1, b>>1); } for (const t of chain) G.part(t, a >>= 1, b >>= 1); },
    begin() { G.bind(ms); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearDepth(1); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); },
    resolve() { if (!deep) gl.invalidateFramebuffer(gl.FRAMEBUFFER, DEEP);       // nobody reads the depth again, so it never has to leave the graphics chip
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fbo); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (deep) gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, BOTH); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); },
    finish(opt) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); let src = scene;
      chain.forEach((t, i) => { G.bind(t, true); G.use(i ? down : first, { src: src.tex, at: src.at, px: [1/src.vw, 1/src.vh] }); G.full(); src = t; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = chain.length-1; i > 0; i--) { const t = chain[i]; G.bind(chain[i-1]); G.use(up, { src: t.tex, at: t.at, px: [1/t.vw, 1/t.vh] }); G.full(); } gl.disable(gl.BLEND);
      const lite = !opt.shafts, small = w/G.canvas.width; G.bind(null); G.use(grade(lite), { src: scene.tex, at: scene.at, px: [1/w, 1/h], bloom: chain[0].tex, bat: chain[0].at, shafts: opt.shafts ?? black, sat4: opt.shafts?.at ?? whole, time: opt.time, exposure: opt.exposure ?? 1, bloomAmt: opt.bloom ?? .10, shaftAmt: opt.shafts ? opt.shaftAmt ?? 1 : 0, vig: opt.vignette ?? .35, fade: opt.fade ?? 1, sat: opt.saturation ?? 1.06, crisp: small < .97 ? .5 : 0 }); G.full(); gl.depthMask(true); },
    free() { ms?.free(); G.free(scene); G.free(half); G.free(tmp); chain.forEach(G.free); ms = scene = half = tmp = deep = null; chain = []; w = h = W = H = 0; } };
  return P;
}
