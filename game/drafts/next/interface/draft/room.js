// The small room behind the loadout: Reid alone, large, turning, in the suit that is being looked at. No city is drawn meanwhile, so it costs little.
// render() in main.js asks W.ui.room.on and then leaves the whole picture to draw(). Everything borrowed for that picture (camera, time, light, how he stands) is back in its place before draw() returns.
//   open(view)  the element he should stand in        shut()        aim()  after a change of layout
//   show({ tone, near, style, demo })   the colour of the light behind him [r, g, b], how close (0 all of him, 1 head and arms), the id of a fighting style to stand in, and blows to show, one after another: [{ clip, windup, active, recover, mirror }]
//   turn(radians)  somebody turns him by hand        live  true once a picture was really drawn: until then the page shows the suit's plate in his place
import { m4 } from '../engine/math.js';
import { FULL } from '../engine/gl.js';
import { idle } from '../body.js';
const FOV = .40, TALL = 2.06, CLOSE = 1.22, SPEED = .42, HOLD = 2.6;      // the lens is long, so that he is not bent at the edge of the picture. Metres that fill the height of the element; radians a second; seconds of rest after a hand has turned him
// the wall behind him with one tall light, seams in the panels, and a floor that mirrors them
const FS = `in vec2 uv;out vec4 o;uniform mat4 inv;uniform vec3 eye,feet,tone;uniform float at;
vec3 wall(vec2 p,float s){p.x-=at;float d=abs(p.x),w=.030+s,q=abs(fract(p.x/1.18+.5)-.5)*1.18,r=abs(fract(p.y/1.9)-.5)*1.9;vec3 c=mix(vec3(.010,.030,.036),vec3(.0022,.0070,.0090),smoothstep(-.2,3.4,p.y))*(.42+.58*exp(-p.x*p.x*.10));
c*=1.-.55*smoothstep(.022+s,.004,q)*smoothstep(0.,.3,d)-.30*smoothstep(.016+s,.003,r);
float on=smoothstep(2.62+s*3.,2.56-s*3.,p.y)*smoothstep(-.05,.05,p.y+s);return c+tone*on*(2.6*.030/w*exp(-d*d/(w*w))+.16*exp(-d*4.2)+.045*exp(-d*1.1))+tone*.020*exp(-length(p-vec2(0.,1.3))*.9);}
void main(){vec4 h=inv*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(h.xyz/h.w-eye),p=eye-feet;float back=-2.7,t=(back-p.z)/min(d.z,-1e-4),f=d.y<-1e-4?-p.y/d.y:1e9;vec3 c;
if(f<t){vec3 q=p+d*f;float r=length(q.xz),u=(back-q.z)/min(d.z,-1e-4);c=vec3(.0030,.0085,.0105)+wall(vec2(q.x+d.x*u,-d.y*u),.03+.05*u)*(.10+.62*pow(1.-abs(d.y),5.));
c+=vec3(.030,.027,.022)*exp(-r*r*1.1)+tone*.55*exp(-pow((r-.86)/.0075,2.));c*=1.-.86*exp(-r*r*9.);}else c=wall((p+d*t).xy,0.);
o=vec4(c,1.);}`;
// He alone is drawn twice as fine, in a box of his own, and four points become one. A bright point counts less than its neighbours, or a seam thinner than a pixel breaks into white dots
const DOWN = `uniform sampler2D him;uniform highp sampler2D deep;uniform ivec2 from;out vec4 o;void main(){ivec2 p=(ivec2(gl_FragCoord.xy)-from)*2;vec4 s=vec4(0.);float n=0.,z=1.;for(int i=0;i<4;i++){ivec2 q=p+ivec2(i&1,i>>1);vec4 c=texelFetch(him,q,0);if(c.a>.01){float w=1./(1.+max(c.r,max(c.g,c.b)));s+=vec4(c.rgb,1.)*w;n+=.25;}z=min(z,texelFetch(deep,q,0).r);}if(n==0.)discard;o=vec4(s.rgb/s.a*n,n);gl_FragDepth=z;}`;
export function createRoom(W) {
  const R = { on: false, live: false, fine: true }, f32 = n => new Float32Array(n), vp = f32(16), mode = { tone: [1, .5, .14], near: 0, style: null, demo: null }, tone = f32([1, .5, .14]), rect = { x: .28, y: .5, h: .8 };
  let view = null, prog = null, light = null, was = 0, clock = 0, yaw = 0, rest = 0, near = 0, first = true, step = 0, at = 0, from = null, mix = 1, said = '';
  let down = null, him = null, late = 0; const cut = f32(16);
  // only where the machine has room to spare: engine/pace.js would otherwise make the city coarser too. `late` counts slow pictures and gives the box up until the page is opened again. fine: 'always' is for tests
  const spare = () => { const S = W.pace, w = W.post.scene?.w ?? 1e9; return !!down && !!R.fine && w <= innerWidth*1.4 && (R.fine === 'always' || (late < 12 && W.post.tier > 0 && !S?.limit && (!S?.rungs || S.at === S.rungs.length-1))); };
  // x0, y0, bw, bh: his box in points of the picture
  const finely = (U, H) => { const { G, post: P } = W, { gl } = G, to = P.ms ?? P.scene, w = to.w, h = to.h;
    const bh = Math.min(h, Math.ceil(rect.h*h*1.12)), bw = Math.min(w, Math.ceil(bh*.78)), x0 = Math.max(0, Math.min(w-bw, Math.round(rect.x*w-bw/2))), y0 = Math.max(0, Math.min(h-bh, Math.round((1-rect.y)*h-bh/2)));
    if (!him || him.w !== bw*2 || him.h !== bh*2) { G.free(him); him = G.target(G.tex(bw*2, bh*2), G.tex(bw*2, bh*2, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST })); }
    const sx = w/bw, sy = h/bh, nx = (x0+bw/2)/w*2-1, ny = (y0+bh/2)/h*2-1; for (let i = 0; i < 4; i++) { const k = i*4; cut[k] = (vp[k]-nx*vp[k+3])*sx; cut[k+1] = (vp[k+1]-ny*vp[k+3])*sy; cut[k+2] = vp[k+2]; cut[k+3] = vp[k+3]; }
    G.bind(him); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); W.figures.draw(cut, one(H));
    G.bind(to); gl.viewport(x0, y0, bw, bh); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.colorMask(true, true, true, false); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.ALWAYS);
    G.use(down, { him: him.tex, deep: him.depth, from: [x0, y0] }); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.viewport(0, 0, w, h); };
  const make = () => { prog ??= W.G.program('room', FULL, FS); down ??= W.G.program('room-down', FULL, DOWN); }; W.warm?.add(make);      // translated behind the loading screen, so that the page opens without a hitch
  const kept = new Map(), lampP = f32(64), lampC = f32(48), zero = f32(4);
  const aim = () => { const r = view?.getBoundingClientRect(); if (!r?.height || !innerWidth) return; rect.x = (r.x+r.width/2)/innerWidth; rect.y = (r.y+r.height/2)/innerHeight; rect.h = r.height/innerHeight; };
  // the room has its own light: one warm lamp in front of him, the tall light and a cold one behind him, so that dark cloth stands out from a dark wall
  const lit = H => { const set = (i, x, y, z, r, g, b) => { lampP[i*4] = H.p[0]+x; lampP[i*4+1] = H.p[1]+y; lampP[i*4+2] = H.p[2]+z; lampP[i*4+3] = 26; lampC[i*3] = r; lampC[i*3+1] = g; lampC[i*3+2] = b; };
    set(0, 1.7, 2.7, 2.5, 21, 18, 14.5); set(1, -1.9, 2.3, -1.5, 9+tone[0]*9, 15+tone[1]*7, 18+tone[2]*7); set(2, 1.9, 2.2, -1.6, 6+tone[0]*17, 6+tone[1]*17, 6+tone[2]*17); set(3, -2.5, 1.3, 2.3, 3.4, 5, 5.8);
    light ??= { ...W.light.uniforms(H.p), lampP, lampC, lampN: 4, folkN: 0, fogDen: 0, wet: 0, moonSeen: 0, moonAt: zero, dayK: f32([0, 1, 1, 1]), skyGain: f32([1, 1, 1]), skyCol: f32([.040, .054, .064]), groundCol: f32([.018, .018, .018]), skyLean: f32(3), lampSoft: f32(3), lampLean: f32(3) }; light.eye = W.cam.p; for (let i = 0; i < 3; i++) light.lampSoft[i] = tone[i]*.02; return light; };
  // a small turn on top of a finished pose, as in hero/pose.js: some suits have a bearing of their own
  const also = B => (bone, x, y, z) => { const q = B.cur.q, i = B.index[bone]*4; if (!(i >= 0)) return; const { cos, sin } = Math, cx = cos(x/2), sx = sin(x/2), cy = cos(y/2), sy = sin(y/2), cz = cos(z/2), sz = sin(z/2), ax = cy*sx, ay = sy*cx, az = -sy*sx, aw = cy*cx, X = ax*cz+ay*sz, Y = ay*cz-ax*sz, Z = aw*sz+az*cz, U = aw*cz-az*sz, bx = q[i], by = q[i+1], bz = q[i+2], bw = q[i+3]; q[i] = U*bx+X*bw+Y*bz-Z*by; q[i+1] = U*by-X*bz+Y*bw+Z*bx; q[i+2] = U*bz+X*by-Y*bx+Z*bw; q[i+3] = U*bw-X*bx-Y*by-Z*bz; };
  function pose(H, dt) { const B = H.body, P = W.combat?.pose, S = mode.style, loop = S && W.combat.clips?.[`stance_${S}`]; if (!B) return; let p;
    if (S && P?.preview && loop) { const d = mode.demo, c = d?.[step]; let ph = null;
      if (c) { at += dt*.85; const w = c.windup || 0, a = c.active || .1, r = c.recover || .3, last = step === d.length-1; ph = at < w ? at/w : at < w+a ? 1+(at-w)/a : 2+(at-w-a)/r; if (ph >= (last ? 3 : 2.3)) { from = B.keep(); mix = 0; at = 0; step++; ph = null; } } else if (d) { at += dt; if (at > .75) { step = 0; at = 0; from = B.keep(); mix = 0; R.round = (R.round ?? 0)+1; } }
      const n = d?.[step]; p = ph !== null ? P.preview(B, c.clip, ph, c.mirror) : n && at === 0 ? P.preview(B, n.clip, n.windup ? 0 : 1, n.mirror) : P.preview(B, `stance_${S}`, (clock/(loop.loop || 1.2))%1, false); }
    else { p = B.pose(idle, clock, {}); const k = W.suits?.kit?.(W.suits.tried ?? W.suits.now?.id); try { k?.suit?.gait?.idle?.(B.rig, clock, {}, also(B)); } catch {} }
    if (from && mix < 1) { mix = Math.min(1, mix+dt/.13); if (from.q.length === B.cur.q.length) B.blend(from, p, mix*mix*(3-2*mix)); else mix = 1; } }
  R.aim = aim; addEventListener('resize', () => { if (R.on) aim(); });
  R.open = el => { view = el; aim(); if (R.on) return; const H = W.hero; if (!H?.body || !W.figures?.draw || !W.post?.finish) return; R.on = true; R.live = R.finer = false; late = 0; first = true; was = 0; yaw = .5; rest = 0; kept.clear(); };
  R.shut = () => { if (!view) return; view = null; const H = W.hero; if (R.live) W.post.cut?.();      // main.js may have put `on` out by itself after a fault, so it is not what counts here
    R.on = R.live = false; const p = kept.get(H.body); if (p) H.body.use(p); kept.clear(); from = null; };
  R.show = o => { const demo = o.demo?.length ? o.demo : null, key = `${o.style}/${o.key ?? ''}`; mode.tone = o.tone ?? mode.tone; mode.near = o.near ?? 0; mode.style = o.style ?? null; mode.demo = demo; if (key !== said) { said = key; step = at = 0; if (R.live && W.hero.body) { from = W.hero.body.keep(); mix = 0; } } };
  R.turn = a => { yaw += a; rest = HOLD; };
  R.draw = () => {
    const { G, post: P, cam: c, hero: H } = W, { gl, canvas } = G, now = performance.now()/1000, gap = was ? now-was : 1/60, dt = Math.min(.05, gap); was = now; if (R.finer) late = gap > .024 ? late+1 : Math.max(0, late-1); clock += dt; const still = W.settings.reduceMotion;
    rest -= dt; if (rest <= 0 && !still) yaw = mode.style ? yaw+(Math.sin(clock*.5)*.55+.35-yaw+Math.round((yaw-.35)/6.2832)*6.2832)*Math.min(1, dt*3) : yaw+dt*SPEED; near += (mode.near-near)*(still ? 1 : Math.min(1, dt*5)); for (let i = 0; i < 3; i++) tone[i] += (mode.tone[i]-tone[i])*Math.min(1, dt*6);
    // borrowed until the end of this picture
    const old = { p: c.p, dir: c.dir, fov: c.fov, roll: c.roll, inv: c.inv, vp: c.vp, time: W.time, yaw: H.yaw, hidden: H.hidden, faded: H.faded, flash: H.flash, seams: H.seams, lens: P.lens, light: W.light.uniforms, taa: P.on.taa };
    try {
      if (!kept.has(H.body)) kept.set(H.body, H.body.keep());      // how he stood when the page was opened
      const tall = (TALL+(CLOSE-TALL)*near)/Math.max(.1, rect.h), d = tall/2/Math.tan(FOV/2), wide = tall*canvas.width/canvas.height, tip = .055*(1-near*.5), cy = (.955+near*.40)+(rect.y-.5)*tall, dir = [0, -Math.sin(tip), -Math.cos(tip)];
      c.p = [H.p[0]-(rect.x-.5)*wide, H.p[1]+cy+Math.sin(tip)*d, H.p[2]+Math.cos(tip)*d]; c.dir = dir; c.fov = FOV; c.roll = 0; c.vp = vp; m4.mul(m4.perspective(FOV, canvas.width/canvas.height, c.near, c.far), m4.view(c.p, dir, [0, 1, 0]), vp); c.inv = m4.inv(vp);
      W.time = clock; H.yaw = yaw; H.hidden = false; H.faded = 0; H.flash = 0; H.seams = 1; P.lens = { focus: d, blur: 0 }; if (first) { first = false; P.cut?.(); }
      pose(H, dt); const U = lit(H); W.light.uniforms = () => U; make();
      W.figures.prepare?.(c); const fine = R.finer = spare(); if (fine) P.on.taa = false; P.begin(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); G.use(prog, { inv: c.inv, eye: c.p, feet: H.p, tone, at: (H.p[0]-c.p[0])*2.7/d+.16 }); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      if (fine) finely(U, H); else W.figures.draw(vp, one(H)); P.resolve(); P.finish({ time: clock, exposure: 1.5, meter: { mid: 0, lo: 1, hi: 1 }, bloom: .13, vignette: 0, saturation: 1.06 }); R.live = true; R.empty = !W.figures.meshes?.[H.figure];      // his model is still on its way: the light is on, but nobody stands in it
    } finally { c.p = old.p; c.dir = old.dir; c.fov = old.fov; c.roll = old.roll; c.vp = old.vp; c.inv = old.inv; W.time = old.time; H.yaw = old.yaw; H.hidden = old.hidden; H.faded = old.faded; H.flash = old.flash; H.seams = old.seams; P.lens = old.lens; P.on.taa = old.taa; W.light.uniforms = old.light; }
  };
  const alone = [null], one = H => { alone[0] = H; return alone; };
  return R;
}
