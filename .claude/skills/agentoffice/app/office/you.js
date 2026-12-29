// You: your own body in the office. Seen through your own eyes or from over the shoulder (B), and what your hands can do (G). The numbers belong to the desks, inside the open wheel to the gestures.
// How the body moves is in youbody.js, how it is made in build/you_build.py. main.js asks for the camera with look(), then moves the body with update().
import { loader } from '../engine/gl.js';
import { clamp, damp, lerp, smooth, wrap } from '../engine/math.js';
import { personMesh } from './people.js';
import { calm } from './prefs.js';
import { store } from './store.js';
import { $, btn, el } from './ui.js';
import { standAt } from './walk.js';
import { Body, GESTURES, matrix, stride } from './youbody.js';

// ---------------- what you can choose. The first of each is how he was made. Colours are light, not sRGB.
export const SKINS = [['Light brown', [.392, .206, .117]], ['Fair', [.640, .410, .305]], ['Tan', [.540, .335, .225]], ['Brown', [.270, .138, .080]], ['Dark brown', [.140, .066, .040]], ['Deep', [.070, .033, .022]]];
export const HAIRS = [['Dark brown', [.020, .013, .009]], ['Black', [.009, .008, .008]], ['Brown', [.070, .036, .018]], ['Blond', [.300, .190, .085]], ['Red', [.200, .062, .022]], ['Grey', [.260, .255, .250]]];
// T-shirt, trousers, shoes
export const CLOTHES = [['Slate', [.150, .205, .235], [.020, .024, .034], [.42, .41, .39]], ['White', [.560, .550, .520], [.030, .040, .070], [.42, .41, .39]], ['Black', [.022, .022, .024], [.075, .072, .068], [.45, .44, .42]], ['Green', [.060, .110, .075], [.130, .110, .085], [.40, .37, .31]], ['Rust', [.300, .085, .035], [.022, .026, .040], [.40, .39, .37]], ['Sand', [.420, .330, .220], [.055, .046, .038], [.045, .045, .048]]];
const LOOKS = { skin: SKINS, hair: HAIRS, clothes: CLOTHES };
// The wheel, beginning at the top and going round, also on 1 to 9 while it is open.
export const WHEEL = [['wave', 'Wave'], ['thumbs', 'Thumbs up'], ['highfive', 'High five'], ['pat', 'Pat on the back'], ['coffee', 'Hand over a coffee'], ['slow', 'Take your time'], ['clap', 'Clap'], ['point', 'Point'], ['knock', 'Knock on the desk']];
const ALIAS = { five: 'highfive', thumb: 'thumbs', thumbsup: 'thumbs', calm: 'slow', time: 'slow' }, NEAR = new Set(['highfive', 'pat', 'coffee']);
const FAR = [1.15, 5], TALL = 1.64, EYE = .10;                                        // how far the camera may stand off; the eyes' height, and how far they are in front of the body's middle

const CSS = `#youbar{position:fixed;z-index:3;right:calc(16px + var(--sr));bottom:calc(16px + var(--sb));display:none;gap:6px}.in.hasbody:not(.leaning,.paged,.talking,.monfull,.touring,.riding) #youbar{display:flex}
#youbar button{display:flex;align-items:center;gap:9px;min-height:44px;padding:0 13px 0 10px;border-radius:4px;background:var(--veil,rgba(28,18,12,.72));font-weight:600;font-size:.94rem}#youbar button:hover{background:#3a281d}#youbar svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;display:none}
.compact #youbar{flex-direction:column;top:calc(12px + var(--st));bottom:auto;right:calc(12px + var(--sr))}.compact:has(#skipup.on) #youbar{top:calc(66px + var(--st))}.compact #youbar button,.touch #youbar button{width:50px;height:50px;padding:0;justify-content:center}.compact #youbar svg,.touch #youbar svg{display:block}.compact #youbar span,.touch #youbar span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.compact #youbar kbd,.touch #youbar kbd{display:none}
#wheel{position:fixed;inset:0 0 var(--bar,0px);z-index:12;display:grid;place-items:center;background:radial-gradient(circle,rgba(16,10,7,.62) 0,rgba(16,10,7,.34) 260px,rgba(16,10,7,0) 520px);touch-action:none}#wheel .ring{position:relative;width:0;height:0}
#wheel button{position:absolute;left:0;top:0;width:128px;min-height:48px;margin:-24px 0 0 -64px;padding:6px 10px;border-radius:4px;background:#2b1d15;font-weight:600;font-size:.96rem;line-height:1.2;text-align:center}#wheel button i{font-style:normal;color:var(--dim);font-size:.85rem;margin-right:7px}.touch #wheel button i{display:none}
#wheel button.on{background:var(--sun);color:#21120a}#wheel button.on i{color:#21120a}#wheel button.off{opacity:.5}#wheel p{pointer-events:none;position:absolute;left:-84px;top:-32px;width:168px;height:64px;margin:0;display:grid;place-content:center;text-align:center;font-size:.92rem;line-height:1.3;color:var(--ink)}@media(max-width:560px){#wheel button{width:104px;min-height:56px;margin:-28px 0 0 -52px;font-size:.88rem}#wheel p{width:300px;left:-150px}}
.looks{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.looks label{position:relative;display:block;width:44px;height:44px;cursor:pointer}.looks input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.looks span{display:block;width:100%;height:100%;border-radius:50%;border:2px solid rgba(255,240,222,.25);overflow:hidden}.looks input:checked+span{border-color:var(--sun);box-shadow:0 0 0 2px var(--sun)}.looks input:focus-visible+span{outline:3px solid var(--sun);outline-offset:4px}`;
const CSS2 = `#prompts{transition:opacity .16s}.third:not(.compact) #prompts{left:72%}.acting #prompts,.acting #hint{opacity:0;pointer-events:none}#said{position:fixed;left:0;top:0;z-index:4;padding:6px 13px;border-radius:4px;background:var(--veil,rgba(28,18,12,.80));font-weight:600;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .2s}#said.on{opacity:1}`;
// What they say to it, now and then something else
const SAYS = { wave: ['Hi!', 'Hey, good to see you.', 'Hello!'], thumbs: ['Thanks!', 'Good to hear.'], highfive: ['Yes!', 'Nice one!'], pat: ['Thank you.', 'Thanks, that helps.'], coffee: ['Oh, thank you!', 'Just what I needed.'], slow: ['Okay, thanks.', 'Will do.'], clap: ['Thank you!', 'Oh, thanks!'], knock: ['Yes?', 'Come on in.'] };
const ICON = { hand: 'M8 13V5.8a1.6 1.6 0 0 1 3.2 0V11M11.2 11V4.4a1.6 1.6 0 0 1 3.2 0V11M14.4 11.4V5.6a1.6 1.6 0 0 1 3.2 0V14c0 4-2.3 7-6.3 7-3 0-4.7-1.5-6-4l-2-3.9c-.8-1.6 1.3-2.7 2.4-1.3L8 14', eye: 'M2.5 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', man: 'M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6.500 13c0-2 2.300-3 5.500-3s5.500 1 5.500 3v3h-2.300L14.500 22h-5l-.7-6H6.500Z' };
const svg = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[n]); s.append(p); return s; };

// ---------------- the shadow on the floor: soft and close under feet and body, and the long one the low sun throws where it shines in
const SHADE_VS = `uniform mat4 vp;uniform vec4 box;uniform vec2 ax;out vec3 P;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 a=ax,b=vec2(-ax.y,ax.x);vec2 p=box.xy+a*mix(-.75,box.z,q.x)+b*(q.y*2.-1.)*box.w;P=vec3(p.x,.004,p.y);gl_Position=vp*vec4(p.x,.027,p.y,1.);gl_Position.z-=.00035*gl_Position.w;}`;
const SHADE_FS = room => `${room}uniform vec4 foot[2],hip,cap[20];uniform vec2 yaw[2];uniform float far;in vec3 P;out vec4 o;
float seg(vec3 p,vec3 d,vec3 a,vec3 b,float r){vec3 e=b-a,w=p-a;float A=dot(d,d),B=dot(d,e),C=max(dot(e,e),1e-6),D=dot(d,w),E=dot(e,w),q=A*C-B*B,s=clamp(q<1e-7?0.:(A*E-B*D)/q,0.,1.),t=max((B*s-D)/A,0.);s=clamp((B*t+E)/C,0.,1.);float l=length(w+d*t-e*s),k=.010+t*.020;return smoothstep(r-k,r+k,l);}
void main(){float open=1.;for(int i=0;i<2;i++){vec2 q=P.xz-foot[i].xz;vec2 f=yaw[i];vec2 u=vec2(q.x*f.y-q.y*f.x,dot(q,f)-.045);float d=length(u/vec2(.062,.150)),h=foot[i].y;open*=1.-.80*exp(-d*d*.85/(1.+h*26.))/(1.+h*20.);open*=1.-.20*exp(-dot(u,u)/.055)/(1.+h*5.);}
vec2 b=P.xz-hip.xz;open*=1.-.26*exp(-dot(b,b)/.13);float s=sunAt(P+vec3(0.,.004,0.));if(s>.01&&far>0.){float v=1.;for(int i=0;i<10;i++)v*=seg(P,SUN,cap[i*2].xyz,cap[i*2+1].xyz,cap[i*2].w);open*=mix(1.,.36,(1.-v)*s*far);}
o=vec4(mix(vec3(.10,.075,.065),vec3(1.),open),1.);}`;
const CAPS = [['pelvis', 'chest', .135], ['chest', 'neck', .120], ['neck', 'head', .062], ['head', 'head', .098], ['thighL', 'shinL', .072], ['shinL', 'footL', .052], ['thighR', 'shinR', .072], ['shinR', 'footR', .052], ['armL', 'foreL', .045], ['armR', 'foreR', .045]];

// ---------------- what the camera cannot go through: the room's own triangles, as a coarse block of cells
const CELL = .1;
function createBlock() {
  let of = null, job = null, B = null;
  const make = room => { const { lo, hi } = room.meta.bounds, x0 = Math.max(lo[0], -1), y0 = 0, z0 = Math.max(lo[2], -16.5), nx = Math.ceil((Math.min(hi[0], 26)-x0)/CELL), ny = 38, nz = Math.ceil((Math.min(hi[2], 2.5)-z0)/CELL), c = new Uint8Array(nx*ny*nz); return { x0, y0, z0, nx, ny, nz, c }; };
  const set = (b, x, y, z, w) => { const i = (x-b.x0)/CELL|0, j = (y-b.y0)/CELL|0, k = (z-b.z0)/CELL|0; if (y > .16 && i >= 0 && j >= 0 && k >= 0 && i < b.nx && j < b.ny && k < b.nz) { const n = (k*b.ny+j)*b.nx+i; if (b.c[n] !== 1) b.c[n] = w; } };
  // a slice at a time, so that nobody notices
  function* fill(b, room, geo) { const { lo, hi } = room.meta.bounds, leaf = new Set((room.meta.materials ?? []).map((m, i) => /leaf|stem/.test(m.name) ? m.at ?? i : -1)), s = [0, 1, 2].map(k => (hi[k]-lo[k])/65535); let n = 0;
    for (const m of geo) { const v = new DataView(m.verts.buffer, m.verts.byteOffset, m.verts.byteLength), S = m.stride, ix = m.index, at = (i, k) => lo[k]+v.getUint16(i*S+k*2, true)*s[k];
      for (let t = 0; t < ix.length; t += 3) { const a = ix[t], p = ix[t+1], q = ix[t+2]; const kind = leaf.has(v.getUint16(a*S+6, true)) ? 2 : 1, ax = at(a, 0), ay = at(a, 1), az = at(a, 2), ux = at(p, 0)-ax, uy = at(p, 1)-ay, uz = at(p, 2)-az, wx = at(q, 0)-ax, wy = at(q, 1)-ay, wz = at(q, 2)-az, l = Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz), Math.hypot(ux-wx, uy-wy, uz-wz)), d = Math.ceil(l/(CELL*.8));
        for (let i = 0; i <= d; i++) for (let j = 0; j <= d-i; j++) { const f = d ? i/d : 0, g = d ? j/d : 0; set(b, ax+ux*f+wx*g, ay+uy*f+wy*g, az+uz*f+wz*g, kind); if (++n%50000 === 0) yield; } } }
    for (const [c, u, w] of room.glass ?? []) { const I = Math.ceil(Math.hypot(...u)/.08), J = Math.ceil(Math.hypot(...w)/.08); for (let i = -I; i <= I; i++) for (let j = -J; j <= J; j++) set(b, c[0]+u[0]*i/I+w[0]*j/J, c[1]+u[1]*i/I+w[1]*j/J, c[2]+u[2]*i/I+w[2]*j/J, 1); yield; } }
  return {
    // room: S.now.room of the floor you are on, or undefined where there is none or while nobody needs it. room.geo() reads the triangles once more, and only here: they are let go as soon as the block is done.
    tick(room) { if (room !== of) { of = room; B = room?.block ?? null; job = null; if (room?.geo && !B) room.geo().then(geo => { if (of === room && !job && !B) { const b = make(room); job = { b, it: fill(b, room, geo), room }; } }, () => {}); } if (job) { const q = job.it.next(); if (q.done) { B = job.room.block = job.b; job = null; } } },
    get ready() { return !!B; }, get busy() { return !!of?.geo && !B; },
    // leaves: do they count too
    solid(x, y, z, leaves) { const b = B, i = Math.floor((x-b.x0)/CELL), j = Math.floor((y-b.y0)/CELL), k = Math.floor((z-b.z0)/CELL); if (!(i >= 0 && j >= 0 && k >= 0 && i < b.nx && j < b.ny && k < b.nz)) return false; const c = b.c[(k*b.ny+j)*b.nx+i]; return c === 1 || leaves && c === 2; },
  };
}

// o: app, G, S, me, people (of this floor), room (the light's shader text), canvas, signal, floor(), area(), near(), walk(to, {act}), halt(), idle(), locked(), nameOf(person), audio
export function createYou(o) {
  const { app, G, S, me, people, canvas, signal } = o, { gl } = G, block = createBlock(), body = { b: null }, capV = new Float32Array(80), footV = new Float32Array(8), yawV = new Float32Array(4); let J = null, base = null, cam3 = null, cam1 = null, dead = false, shade = null;
  const saved = store.get('you') ?? {}, pickOf = k => clamp(Math.round(+saved[k] || 0), 0, LOOKS[k].length-1), look = { view: saved.view === 'third' ? 'third' : 'first', far: clamp(+saved.far || 2.95, ...FAR), skin: pickOf('skin'), hair: pickOf('hair'), clothes: pickOf('clothes') }, keepIt = () => store.set('you', look);
  if (!$('youcss')) { const s = el('style', '', CSS+CSS2); s.id = 'youcss'; document.head.append(s); }

  // ---------------- the man, as somebody people.js can draw
  const person = c => ({ visible: false, head: [0, TALL, 0], c, bones: null, mouth: 0, smile: .2, wide: 0, lids: 0, eyeY: 0, eyeP: 0, fill: .16 });
  const them = person(null), cup = person(null), pad = person(null), left = [], all = [], sh = new Float32Array(27), one = q => { q.bones = new Float32Array(56*16); return q; };
  const inHand = (q, p, r) => { matrix(q.bones, 0, p, r, [0, 0, 0]); q.head[0] = p[0]; q.head[1] = p[1]; q.head[2] = p[2]; q.visible = true; };
  // people.json says with "you": true that this copy of the office has a body for the visitor. Without it nothing is asked for and the buttons stay away
  const ready = (async () => { if (!S.people?.you) return false; const L = loader(), get = async f => { for (let n = 0; ; n++) try { return await f(); } catch (e) { if (n >= 2) throw e; await new Promise(r => setTimeout(r, 900*(n+1))); } };
    const [j, b] = await Promise.all([get(() => L.json('assets/people/you.json')), get(() => L.bin('assets/people/you.bin', 1.4e6))]); if (dead) return false; J = j; const m = j.man; base = m.palette.map(c => [...c]); m.mesh = personMesh(G, b, m); m.sh = sh; await m.mesh.ready; if (dead) return false; m.mesh.col0 = m.mesh.col; cam3 = m; cam1 = { ...m, mesh: { ...m.mesh, split: m.near, count: m.near } };
    const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), plain = m.palette.map(c => [...c]), prop = p => { const mesh = personMesh(G, { verts: un(p.verts), index: new Uint32Array(new Uint16Array(un(p.index).buffer)) }, { palette: plain, wide: 4, tris: p.tris, split: p.tris*3 }); return { ...m, mesh, palette: plain, pal4: undefined, lo: p.lo, hi: p.hi }; };
    cup.c = prop(j.props.cup); pad.c = prop(j.props.tablet); one(cup); one(pad); body.b = new Body(j); them.bones = body.b.bones; them.c = cam3; dress(); document.body.classList.add('hasbody'); return true; })().catch(e => { console.warn('Your own body did not load:', e.message); return false; });

  // Other colours: the painted skin of the face is turned into the other tone once, the rest is a table
  function dress() { if (!J) return; const p = base.map(c => [...c]), tone = SKINS[look.skin][1], own = base[10], k = tone.map((x, i) => x/own[i]), same = k.every(x => Math.abs(x-1) < .02), [, shirt, legs, shoes] = CLOTHES[look.clothes], put = (i, c) => { p[i] = [...c, p[i][3]]; }; put(0, tone.map((x, i) => lerp(x, [.80, .60, .52][i], .30))); put(10, tone); if (look.hair) for (const i of [2, 12, 15]) put(i, HAIRS[look.hair][1]); put(1, shirt); put(4, legs); put(5, shoes); cam3.palette = cam1.palette = p; cam3.pal4 = cam1.pal4 = undefined; const m = cam3.mesh; if (m.col !== m.col0) G.free(m.col); m.col = same ? m.col0 : tinted(m.col0, k); cam1.mesh.col = m.col; }
  let tint = null;
  function tinted(from, k) { tint ??= G.program('tint', `out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,1.,1.);}`, `uniform sampler2D img;uniform vec3 k;in vec2 uv;out vec4 o;void main(){vec3 c=pow(textureLod(img,uv,0.).rgb,vec3(2.2))*k;o=vec4(pow(c,vec3(1./2.2)),1.);}`); const t = G.tex(from.w, from.h, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, min: gl.LINEAR_MIPMAP_LINEAR }), f = G.target(t);
    G.bind(f); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); G.use(tint, { img: from, k }); G.full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f.fbo); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D); return t; }

  // ---------------- light: what reaches the desks is known; more places are measured when you stand still there, because it holds up the picture for a moment
  let spots = [], spotsOf = null, nextSpot = 0, lit = false; const want = new Float32Array(27);
  function brighten(dt, x, z) {
    if (spotsOf !== S.now) { spotsOf = S.now; spots = []; lit = false; nextSpot = .4; if (job) drop(); } want.fill(0); let n = 0; const add = (px, pz, c, w) => { const d = w/(.25+(px-x)**2+(pz-z)**2)**1.5; for (let i = 0; i < 27; i++) want[i] += c[i]*d; n += d; };
    if (S.place) { const c = S.place.light?.(x, z); if (c) { want.set(c); n = 1; } } if (!n) { for (const p of people) if (p.c.sh) add(p.c.desk.seat[0], p.c.desk.seat[2], p.c.sh, .5); for (const s of spots) add(s.x, s.z, s.sh, 1); }
    if (!n) { for (let i = 0; i < 3; i++) { want[i] = [.34, .27, .21][i]; want[3+i] = [.06, .05, .05][i]; } n = 1; } const k = lit ? 1-Math.exp(-6*dt) : 1; lit = true; for (let i = 0; i < 27; i++) sh[i] += (want[i]/n-sh[i])*k;
    nextSpot = body.b.v > .05 ? Math.max(nextSpot, .3) : nextSpot-dt; if (nextSpot < 0 && S.probeAt && !S.place && view3 > .99 && spots.length < 40) { nextSpot = 1; const gx = Math.floor(x/2.4), gz = Math.floor(z/2.4); if (!spots.some(s => s.gx === gx && s.gz === gz)) { const px = clamp(x, .6, 23.4), pz = clamp(z, -14.4, -.6), c = S.probeAt(px, pz); if (c) spots.push({ gx, gz, x: px, z: pz, sh: c }); } }
  }

  // ---------------- the camera
  let facing = null, view3 = 0, dist = look.far, side = .36, first = true, pivot = null, turnAt = 0, turnV = 0; const P1 = [0, TALL, 0], glide = { x: 0, z: 0, fx: 0, fz: 0, tx: 0, tz: 0, t: 1, T: 1 }, slide = (x, z, T) => { Object.assign(glide, { fx: glide.x, fz: glide.z, tx: x, tz: z, t: 0, T: Math.max(T, .05) }); };
  const third = () => look.view === 'third' && !!body.b;
  // where somebody is right now: at their desk, or wherever they have walked to
  const where = p => p.org ?? p.c.desk.seat;
  const blocked = (x, y, z, l) => { const a = o.area(); if (x < a.x0+.14 || x > a.x1-.14 || z > a.z1-.12 || z < a.z0+.14 || y < .20 || y > (S.place?.tall ?? 3.5)) return true; for (const p of people) { const s = where(p); if (y < 1.52+.33*(p.rise ?? 0) && Math.hypot(x-s[0], z-s[2]) < .40) return true; }
    if (!block.ready) { for (const [x0, z0, x1, z1] of S.meta.collide) if (x > x0-.12 && x < x1+.12 && z > z0-.12 && z < z1+.12) return true; return false; } const r = .13; return block.solid(x, y, z, l) || block.solid(x+r, y, z, l) || block.solid(x-r, y, z, l) || block.solid(x, y+r, z, l) || block.solid(x, y-r, z, l) || block.solid(x, y, z+r, l) || block.solid(x, y, z-r, l); };
  const AHEAD = [.12, .27, .42], free = (a, d, l, leaves) => { const n = Math.ceil(l/.07); for (let i = 1; i <= n; i++) { const t = l*i/n; if (blocked(a[0]+d[0]*t, a[1]+d[1]*t, a[2]+d[2]*t, leaves && t > .55)) return Math.max(0, l*(i-1)/n-.04); } return l; };
  // I: { p, yaw, pitch, fov } as seen by your own eyes; talk, lean, started, riding; dt. Gives back the picture's camera.
  const state = { talk: null, lean: null, started: false }, out = { p: [0, 0, 0], yaw: 0, pitch: 0, fov: 1 };
  function lookFrom(q) {
    const { dt } = q; if (glide.t < 1) { glide.t = Math.min(1, glide.t+dt/glide.T); const e = smooth(0, 1, glide.t); glide.x = lerp(glide.fx, glide.tx, e); glide.z = lerp(glide.fz, glide.tz, e); }
    if (q.lean) { if (job) drop(); if (body.b?.g) { body.b.loosen(); body.b.g = null; } if (glide.t < 1 || glide.x || glide.z) Object.assign(glide, { x: 0, z: 0, tx: 0, tz: 0, t: 1 }); } P1[0] = q.p[0]+glide.x; P1[1] = q.p[1]; P1[2] = q.p[2]+glide.z; const away = q.talk || q.lean || q.riding || !q.started, on = third() && !away; view3 = away ? 0 : calm() ? +on : clamp(view3+(on ? dt : -dt)/.45); state.talk = q.talk; state.lean = q.lean; state.started = q.started;
    out.p[0] = P1[0]; out.p[1] = P1[1]; out.p[2] = P1[2]; out.yaw = q.yaw; out.pitch = q.pitch; out.fov = q.fov; if (view3 <= 0) { pivot = null; dist = Math.min(dist, look.far); return out; }
    const x = me.p[0]+glide.x, z = me.p[2]+glide.z; if (!pivot || Math.hypot(pivot[0]-x, pivot[2]-z) > 2.5) pivot = [x, 1.50, z]; pivot[0] = damp(pivot[0], x, 13, dt); pivot[2] = damp(pivot[2], z, 13, dt);
    const pitch = clamp(q.pitch-.11, -1.2, .55), sy = Math.sin(q.yaw), cy = Math.cos(q.yaw), cp = Math.cos(pitch), f = [sy*cp, Math.sin(pitch), cy*cp], r = [-cy, 0, sy], wide = (.20+.20*clamp((look.far-FAR[0])/1.6))*(facing ? 1.95 : 1), s = Math.max(0, free(pivot, r, wide+.10)-.10); side = damp(side, s, s < side ? 20 : 4, dt);
    const a = [pivot[0]+r[0]*side, pivot[1]+.14, pivot[2]+r[2]*side], back = [-f[0], -f[1], -f[2]], room = free(a, back, look.far), clear = Math.min(room, free(a, back, look.far, true));
    // where you and the camera will be in a moment: it begins to come closer before the wall is there, and goes back out slowly
    turnV = damp(turnV, clamp(wrap(q.yaw-turnAt)/Math.max(dt, .004), -5, 5), 18, dt); turnAt = q.yaw; let soon = clear; for (const T of AHEAD) { const w = q.yaw+turnV*T, sw = Math.sin(w), cw = Math.cos(w), b = [-sw*cp, back[1], -cw*cp], n = [pivot[0]+me.v[0]*T-cw*side, a[1], pivot[2]+me.v[1]*T+sw*side]; soon = Math.min(soon, blocked(n[0], n[1], n[2]) ? clear : free(n, b, look.far)); }
    dist = Math.min(Math.max(damp(dist, soon, soon < dist ? 11 : 2.2, dt), dist-5*dt), room+.12); const e = smooth(0, 1, view3); for (let i = 0; i < 3; i++) out.p[i] = lerp(P1[i], a[i]-f[i]*dist, e); out.pitch = lerp(q.pitch, pitch, e); return out;
  }

  // ---------------- one frame of the body, after the camera has found its place. q: { cam, dt, asp, fov, holds }
  const I = { x: 0, z: 0, yaw: 0, pitch: 0, fp: true, eye: null, bob: 0, setBob: b => { me.bob = b; return b; }, low: 0, face: null, look: null, sx: 1, sy: 1, stoop: 0 }, eyeAt = [0, TALL, 0]; let stoop = 0, leanT = 0;
  function update(q) {
    const { cam, dt } = q, b = body.b; block.tick(third() ? S.now?.room : undefined); if (!b) return; ui(); if (!state.started) { them.visible = cup.visible = pad.visible = false; return; }
    const fp = view3 <= 0 && Math.hypot(cam.p[0]-P1[0], cam.p[1]-P1[1], cam.p[2]-P1[2]) < .42 && !state.lean; if (fp !== first) b.fresh = true; first = fp;
    I.yaw = fp ? cam.yaw : me.yaw; I.pitch = fp ? cam.pitch : me.pitch; I.fp = fp; I.eye = cam.p; I.bob = me.bob; I.face = I.look = null; I.low = fp ? clamp(TALL-cam.p[1], 0, .6) : 0; I.stoop = stoop;
    if (fp) { I.x = cam.p[0]-Math.sin(cam.yaw)*EYE; I.z = cam.p[2]-Math.cos(cam.yaw)*EYE; I.sy = Math.tan(q.fov/2)/Math.tan(1.13/2); I.sx = I.sy*Math.min(1, q.asp/1.45)**.7; } else { I.x = me.p[0]+glide.x; I.z = me.p[2]+glide.z; }
    act(dt); words(dt, q); if (acting !== (!!b.g || !!job && !/walk|late/.test(job.stage))) document.body.classList.toggle('acting', acting = !acting); const who = facing = fp ? null : job?.person ?? o.near(); if (who) { I.look = who.head; if (job?.touch && job.stage !== 'walk' && job.stage !== 'late') I.face = Math.atan2(where(who)[0]-I.x, where(who)[2]-I.z); } b.hold(q.holds ? 'tablet' : null);
    b.step(dt, I); them.smile = b.smile; them.lids = b.lids; them.eyeY = b.eyeY; them.eyeP = b.eyeP; const h = b.P[b.B.head]; them.head[0] = h[0]; them.head[1] = h[1]+.07; them.head[2] = h[2]; for (let i = 0; i < 3; i++) eyeAt[i] = fp ? cam.p[i] : them.head[i];
    const flat = Math.hypot(cam.p[0]-h[0], cam.p[2]-h[2]), close = Math.hypot(flat, cam.p[1]-h[1]-.05); leanT = state.lean ? leanT+dt : 0; them.c = fp ? cam1 : cam3; them.visible = fp ? cam.pitch < -.26 || !!b.g || b.heldK > .01 || b.run > .2 || b.hand.R.dk > 0 : close > .46 && !(flat < .30 && cam.p[1] < 1.9 && cam.p[1] > .2) && leanT < (look.view === 'third' ? .35 : .001); them.fill = fp ? .26 : .20;
    const g = b.g; cup.visible = false; if (g?.def.prop === 'cup' && g.t < g.def.until && them.visible) { const c = b.grip('R', .047, .088); inHand(cup, [c[0], c[1]-.050, c[2]], [0, Math.sin(b.yaw/2+.6), 0, Math.cos(b.yaw/2+.6)]); }
    pad.visible = false; if (b.heldK > .3 && b.heldName === 'tablet' && them.visible) { const l = b.grip('L', .030, .10), r = b.grip('R', .030, .10); inHand(pad, [(l[0]+r[0])/2, (l[1]+r[1])/2, (l[2]+r[2])/2], tilt(I.yaw, 1.02)); }
    for (let i = left.length; i--;) { left[i].age += dt; if (left[i].age > 150 || left[i].floor !== S.now) left.splice(i, 1); } brighten(dt, I.x, I.z);
  }
  const tilt = (y, x) => { const a = Math.sin(y/2), b = Math.cos(y/2), c = Math.sin(-x/2), d = Math.cos(-x/2); return [b*c, a*d, -a*c, b*d]; };
  // Everybody the room has to draw: them, you, and what you hold or left behind
  function list(others) { all.length = 0; for (const p of others) all.push(p); if (them.visible) all.push(them); if (cup.visible) all.push(cup); if (pad.visible) all.push(pad); for (const c of left) all.push(c); return all; }

  function shadow({ vp }) {
    const b = body.b; if (!b || !state.started || state.lean || S.lift?.only || (first ? me.pitch > -.2 : !them.visible)) return; shade ??= G.program('shade', SHADE_VS, SHADE_FS(o.room)); const l = Math.hypot(.80, .55), long = S.place || first ? 0 : 1;
    for (let i = 0; i < 2; i++) { const f = b.feet[i], a = b.P[b.leg[f.s].k], t = b.P[b.B['toe'+f.s]]; footV[i*4] = a[0]; footV[i*4+1] = Math.max(0, Math.min(a[1]-.088, t[1]-.028)); footV[i*4+2] = a[2]; yawV[i*2] = Math.sin(f.yaw); yawV[i*2+1] = Math.cos(f.yaw); }
    for (let i = 0; i < CAPS.length; i++) { const [p, q, r] = CAPS[i], A = b.P[b.B[p]], E = b.P[b.B[q]], k = i*8, up = p === 'head' ? .075 : 0; capV[k] = A[0]; capV[k+1] = A[1]+up; capV[k+2] = A[2]; capV[k+3] = r; capV[k+4] = E[0]; capV[k+5] = E[1]+(up ? .10 : 0); capV[k+6] = E[2]; }
    const c = b.P[b.B.pelvis]; gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.blendFunc(gl.DST_COLOR, gl.ZERO); G.use(shade, { vp, box: [c[0], c[2], long ? 7.2 : .8, .85], ax: [-.80/l, .55/l], foot: footV, yaw: yawV, hip: [c[0], 0, c[2], 0], cap: capV, far: long }); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND);
  }

  // ---------------- gestures
  let job = null; const aim = [0, 0, 0];
  // where a joint of somebody is in the room
  const joint = (p, name) => { const i = S.people.bones.indexOf(name), r = (p.c.joints ?? p.rest)?.[i], M = p.bones, k = i*16; if (!r || i < 0) return null; const q = [0, 1, 2].map(n => M[k+n]*r[0]+M[k+4+n]*r[1]+M[k+8+n]*r[2]+M[k+12+n]); return q.every(Number.isFinite) ? q : null; };
  const shoulder = (p, x, z) => { const a = joint(p, 'armL'), b = joint(p, 'armR'); if (!a || !b) return [p.head[0], 1.07, p.head[2]]; const n = Math.hypot(b[0]-x, b[2]-z) < Math.hypot(a[0]-x, a[2]-z) ? b : a; n[1] += .062; return n; };
  const nearest = far => { let best = null, least = 1e9; for (const p of people) { const s = where(p), dx = s[0]-me.p[0], dz = s[2]-me.p[2], d = Math.hypot(dx, dz), c = d*(1+.45*Math.abs(wrap(Math.atan2(dx, dz)-me.yaw))); if (d < far && c < least) { best = p; least = c; } } return best; };
  // The edge of a desk within reach, for knocking on it
  const desk = () => { let best = null; for (const id of S.ids) { const d = S.meta.desks[id]; for (const [x0, z0, x1, z1] of S.meta.collide) { if (d.kb[0] < x0-.2 || d.kb[0] > x1+.2 || d.kb[2] < z0-.2 || d.kb[2] > z1+.2) continue; const x = clamp(me.p[0], x0+.09, x1-.09), z = clamp(me.p[2], z0+.09, z1-.09), l = Math.hypot(x-me.p[0], z-me.p[2]); if (l < 1.5 && (!best || l < best.l)) best = { l, p: [x, d.top ?? .752, z] }; } } return best; };
  const drop = () => { if (!job) return; const j = job; job = null; if (glide.tx || glide.tz) slide(0, 0, .6); j.resolve(null); };
  // Does it, and tells when the moment comes that counts: hands touch, or the gesture is at its height. person: somebody of this floor; pat, high five and coffee find the nearest one themselves.
  function gesture(name, person = null) {
    name = ALIAS[name] ?? name; if (!GESTURES[name]) { person?.react?.(name); return Promise.resolve(person ? { name, person } : null); } drop(); const touch = NEAR.has(name); if (touch && !person) person = nearest(6.5);
    if (touch && !person) { app.tell?.('Nobody is close enough. Walk up to somebody first.'); return Promise.resolve(null); }
    if (!body.b || state.lean) { person?.react?.(name); return Promise.resolve({ name, person }); }
    return new Promise(resolve => { const s = person && where(person), j = job = { name, person, resolve, touch, t: 0, stage: 'go' };
      if (touch && !state.talk && Math.hypot(s[0]-me.p[0], s[2]-me.p[2]) > 2.1) { person.recall?.(); const to = standAt(person.c.desk, o.floor()); if (to) { j.stage = 'walk'; o.walk(to, { name: o.nameOf(person), act: () => { if (job === j) { j.stage = 'late'; j.t = 0; } }, stopped: () => job === j && drop() }); return; } } begin(j); });
  }
  function begin(j) {
    const def = j.def = GESTURES[j.name], T = state.talk, bx = T ? P1[0]-glide.x : me.p[0], bz = T ? P1[2]-glide.z : me.p[2]; j.stage = 'go'; j.t = j.wait = 0; let to = null;
    if (j.name === 'pat') to = shoulder(j.person, bx, bz);
    else if (j.touch) { const s = where(j.person), f = Math.atan2(bx-s[0], bz-s[2]), r = j.person.react?.(j.name) ?? null; j.answered = true; if (!state.talk) say(j.person, j.name, (r?.at ?? def.peak)+.3); if (r?.p) { to = [...r.p]; j.wait = Math.max(0, r.at-def.peak); j.taken = true; } else to = [s[0]+Math.sin(f)*.42, j.name === 'coffee' ? 1.0 : 1.30, s[2]+Math.cos(f)*.42]; }
    else if (j.name === 'knock') { const q = desk(); if (q) { to = q.p; j.fix = Math.atan2(to[0]-bx, to[2]-bz); } }
    if (to && j.person && Math.hypot(to[0]-bx, to[2]-bz) > 1.8) { to = null; j.touch = false; j.wait = 0; }                        // too far off to touch: just the gesture, nobody glides across the room
    if (!to) return; j.to = to; let ux = bx-to[0], uz = bz-to[2]; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; const yaw = j.yaw = Math.atan2(-ux, -uz), fall = Math.max(0, (T ? 1.12 : 1.40)-to[1]), R = Math.sqrt(Math.max(.05, (def.reach+(first && j.name === 'pat' ? .07 : 0))**2-fall*fall*.55))+(T || first ? EYE*(j.name === 'pat' ? .6 : -1) : 0);
    // where to put the feet: an arm's length away, the right shoulder in line with the place to touch, and not inside a desk
    let cx = to[0]+ux*R+Math.cos(yaw)*.17, cz = to[2]+uz*R-Math.sin(yaw)*.17, k = 0; const least = first ? -.42 : -.20, fl = o.floor(); while (fl.space(cx, cz) < least && k < .6) { k += .04; cx += ux*.04; cz += uz*.04; } if (l < R+.10) { cx = bx+Math.cos(yaw)*.12; cz = bz-Math.sin(yaw)*.12; }
    j.lean = clamp(k/.75, 0, .5); const time = clamp(Math.hypot(cx-bx-glide.x, cz-bz-glide.z)/1.5, .25, .8); slide(cx-bx, cz-bz, time); j.wait = Math.max(j.wait, time-.30);
  }
  // They notice it and answer. Somebody you wave at has to turn round first, so they begin while the hand is still going up.
  const answer = j => { j.answered = true; const p = j.person; if (!p) return; const r = p.react?.(j.name); if (!state.talk) say(p, j.name, clamp(r?.at ?? .35, .2, 1.4)); };
  // Follows the gesture that is going on: when to start it, where the hand has to be now, and what happens at the moment it touches
  function act(dt) {
    const j = job, b = body.b; stoop = damp(stoop, j?.stage === 'do' ? j.lean ?? 0 : 0, 6, dt); if (j?.stage === 'late') { j.t += dt; if (!j.person.trip || j.t > 6) begin(j); return; } if (!j?.def || j.stage === 'walk') return; j.t += dt;
    if (j.touch && !state.talk && first && !j.done) { me.yaw = wrap(me.yaw+wrap(j.yaw-me.yaw+(innerWidth < innerHeight ? .035 : .10))*(1-Math.exp(-7*dt))); me.pitch = damp(me.pitch, clamp(Math.atan2(j.to[1]-P1[1], Math.max(.25, Math.hypot(j.to[0]-P1[0], j.to[2]-P1[2])))+.27, -.62, .05), 6, dt); } if (j.fix !== undefined) I.face = j.fix;
    if (j.stage === 'go') { if (j.t < j.wait) return; j.stage = 'do'; j.g = b.start(j.name, { toward: j.name === 'point' ? target(j.person) : null, on: (what, n) => {
      if (what === 'peak') { j.done = true; if (!j.answered) answer(j); if (j.touch) tap(j.name); j.resolve({ name: j.name, person: j.person, at: j.to ? [...aim] : null }); }
      if (what === 'sound') tap(j.name, n); if (what === 'gave' && !j.taken && j.person && Math.hypot(j.person.c.desk.seat[0]-I.x, j.person.c.desk.seat[2]-I.z) < 2.4) leave(j.person); if (what === 'end' && job === j) job = null; } }); }
    const g = b.g; if (!g || g !== j.g) return; if (!j.answered && !j.touch && g.t > .14) answer(j); if (!j.to) return; const t = g.t, D = g.def; if (j.name === 'pat') { const s = shoulder(j.person, I.x, I.z); for (let i = 0; i < 3; i++) j.to[i] = damp(j.to[i], s[i], 14, dt); }
    let up = 0, back = 0; if (j.name === 'pat') up = .085*(1-smooth(.32, .46, t)+smooth(.46, .60, t)-smooth(.60, .74, t)); else if (j.name === 'knock') { up = .075; for (const x of D.sound) up *= Math.min(1, Math.abs(t-x)/.095)**.8; } else if (j.name === 'highfive') back = .20*(1-smooth(.30, D.peak, t))+.10*smooth(D.peak+.03, .80, t);
    const y = j.yaw; aim[0] = j.to[0]-Math.sin(y)*back; aim[1] = j.to[1]+up; aim[2] = j.to[2]-Math.cos(y)*back; g.aim = aim; g.aimK = smooth(.06, D.peak*.86, t)*(1-smooth(D.out-.02, D.out+.22, t)); if (t > D.out && !j.back) { j.back = true; slide(0, 0, .75); }
  }
  // What you point at: their screen, or else whatever you are looking at
  const target = p => { const c = p && o.screenOf(p); if (c) return [...c]; const f = [Math.sin(me.yaw)*Math.cos(me.pitch), Math.sin(me.pitch), Math.cos(me.yaw)*Math.cos(me.pitch)]; return P1.map((x, i) => x+f[i]*5); };
  // Nobody took the cup: it stands on their desk, and stays there for a while
  function leave(p) { const d = p.c.desk, f = d.yaw+Math.PI, c = Math.cos(f), s = Math.sin(f), x = -.34, z = .52, q = one(person({ ...cup.c, sh: p.c.sh ?? sh })); inHand(q, [d.seat[0]+x*c+z*s, d.top ?? .7525, d.seat[2]-x*s+z*c], [0, Math.sin(1), 0, Math.cos(1)]); q.age = 0; q.floor = S.now; left.push(q); if (left.length > 5) left.shift(); }
  // hands on hands, on a shoulder, on wood; a cup set down
  const tap = name => o.audio.node?.((ac, to, noise) => { const t = ac.currentTime, puff = (f, q, v, d) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t+d); s.connect(b).connect(g).connect(to); s.start(t, Math.random()*.5, d+.02); }, ring = (f, v, d) => { const s = ac.createOscillator(), g = ac.createGain(); s.frequency.setValueAtTime(f*1.06, t); s.frequency.exponentialRampToValueAtTime(f, t+.02); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t+d); s.connect(g).connect(to); s.start(t); s.stop(t+d+.02); }, w = .92+Math.random()*.16;
    if (name === 'highfive') { puff(1500*w, .8, .34, .09); puff(620*w, 1, .20, .07); } else if (name === 'clap') { puff(1250*w, .9, .20, .07); puff(540*w, 1.2, .10, .06); } else if (name === 'pat') { puff(300*w, .9, .22, .08); ring(120*w, .10, .07); } else if (name === 'knock') { ring(210*w, .22, .07); ring(465*w, .07, .05); puff(900*w, 1.4, .10, .03); } else if (name === 'coffee') { ring(1850*w, .020, .10); puff(2600, 3, .03, .04); } });

  // A word above their head
  const said = $('said') ?? el('div', ''), word1 = { p: null, t: 0, n: 0, text: '', x: -1, y: -1 }; said.id = 'said'; said.setAttribute('role', 'status'); if (!said.isConnected) document.body.append(said);
  function say(p, name, wait = .35) { const w = SAYS[name]; if (!w) return; Object.assign(word1, { p, t: -wait, text: w[word1.n++%w.length] }); }
  function words(dt, { cam, fov, asp }) {
    const w = word1; if (!w.p) return; w.t += dt; const h = w.p.head, dx = h[0]-cam.p[0], dy = h[1]+.24-cam.p[1], dz = h[2]-cam.p[2], sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), z = dx*sy*cp+dy*sp+dz*cy*cp, k = Math.tan(fov/2)*Math.max(z, .01), on = w.t > 0 && w.t < 2.4 && z > .2 && !state.talk && !state.lean && people.includes(w.p);
    if (on && !said.classList.contains('on')) { said.textContent = w.text; w.w = said.offsetWidth/2+10; } if (said.classList.contains('on') !== on) said.classList.toggle('on', on); if (w.t > 2.8 || !people.includes(w.p)) { w.p = null; said.classList.remove('on'); return; } if (!on) return;
    const x = Math.round(clamp(((-dx*cy+dz*sy)/(k*asp)*.5+.5)*innerWidth, w.w, innerWidth-w.w)), y = Math.round(clamp((.5-(-dx*sy*sp+dy*cp-dz*cy*sp)/k*.5)*innerHeight, 40, innerHeight*.7)); if (x !== w.x || y !== w.y) { w.x = x; w.y = y; said.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
  }
  let acting = false;

  // ---------------- buttons, wheel, keys
  const wave = btn(null, () => wheel.open ? shut() : open(true)), swap = btn(null, () => view()), bar = $('youbar') ?? el('div', ''), swapWord = el('span', ''); let swapIcon = svg('man'), shownView = ''; bar.id = 'youbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'You'); wave.append(svg('hand'), el('kbd', '', 'G'), el('span', '', 'Gestures')); swap.append(swapIcon, el('kbd', '', 'B'), swapWord); bar.replaceChildren(wave, swap); if (!bar.isConnected) document.body.insertBefore(bar, $('going') ?? null);
  function ui() { if (shownView === look.view) return; shownView = look.view; const t = look.view === 'third', s = svg(t ? 'eye' : 'man'); swapWord.textContent = t ? 'Through your eyes' : 'See yourself'; swap.setAttribute('aria-label', t ? 'Look through your own eyes' : 'See yourself from behind'); swapIcon.replaceWith(s); swapIcon = s; document.body.classList.toggle('third', t); }
  // view('first'), view('third'), or view() for the other one
  function view(v = look.view === 'third' ? 'first' : 'third') { if (!/^(first|third)$/.test(v)) return look.view; if (v !== look.view) { look.view = v; keepIt(); ui(); sync(); } return v; }

  const wheel = { open: false, x: 0, y: 0, at: -1, tapped: false, since: 0, who: null }, box = $('wheel') ?? el('div', ''), word = el('p', ''); box.id = 'wheel'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Gestures');
  const items = WHEEL.map(([, label], i) => { const b = btn(null, e => { e.stopPropagation(); wheel.at = i; choose(); }); b.append(el('i', '', String(i+1)), label); b.onpointerenter = b.onfocus = () => point(i); return b; }); box.replaceChildren(el('div', 'ring', word, ...items)); if (!box.isConnected) document.body.append(box);
  const point = i => { wheel.at = i; items.forEach((b, k) => b.classList.toggle('on', k === i)); const n = i >= 0 ? WHEEL[i][0] : ''; word.textContent = i < 0 ? 'Pick what you want to do' : NEAR.has(n) ? wheel.who ? `To ${o.nameOf(wheel.who)}` : 'Nobody is close by' : n === 'knock' && !desk() ? 'No desk within reach' : ''; };
  function open(tapped) { if (wheel.open || !body.b || !o.idle()) return; Object.assign(wheel, { open: true, x: 0, y: 0, tapped, since: performance.now(), who: nearest(6.5) }); box.hidden = false; const w = box.clientWidth, h = box.clientHeight, thin = w <= 560, grid = thin || h < 316, R = Math.min(212, w/2-68), H = Math.min(172, h/2-30), dx = thin ? Math.min(112, w/3-2) : 138, dy = thin ? 64 : 58;       // a ring where nine fit without touching, otherwise three rows of three
    word.style.transform = grid ? `translateY(${-2*dy}px)` : ''; items.forEach((b, i) => { const a = i/items.length*Math.PI*2; b.style.transform = grid ? `translate(${(i%3-1)*dx}px,${(Math.floor(i/3)-1)*dy}px)` : `translate(${Math.sin(a)*R}px,${-Math.cos(a)*H}px)`; b.classList.toggle('off', NEAR.has(WHEEL[i][0]) && !wheel.who); }); point(-1); app.panels.open(box, { close: shut, modal: false, focus: false }); }
  function shut() { if (!wheel.open) return; wheel.open = false; box.hidden = true; app.panels.shut(box, false); }
  function choose() { const i = wheel.at; shut(); if (i >= 0) go(WHEEL[i][0]); }
  const go = name => gesture(name, NEAR.has(name) ? null : o.near()), on = (t, n, f, q) => t.addEventListener(n, f, { signal, ...q });
  on(box, 'pointerdown', e => { if (e.target === box) shut(); });
  on(document, 'mousemove', e => { if (!wheel.open || !o.locked()) return; wheel.x += e.movementX; wheel.y += e.movementY; const l = Math.hypot(wheel.x, wheel.y); if (l > 120) { wheel.x *= 120/l; wheel.y *= 120/l; } point(l < 26 ? -1 : Math.round((Math.atan2(wheel.x, -wheel.y)+Math.PI*2)/(Math.PI*2)*items.length)%items.length); });
  on(window, 'keyup', e => { if (e.code !== 'KeyG' || !wheel.open || wheel.tapped) return; if (wheel.at >= 0) choose(); else if (performance.now()-wheel.since < 260) wheel.tapped = true; else shut(); }); on(window, 'blur', shut);
  on(canvas, 'wheel', e => { if (!third() || !o.idle()) return; e.preventDefault(); look.far = clamp(look.far*Math.exp(clamp(e.deltaY*(e.deltaMode === 1 ? 24 : 1), -240, 240)*.0011), ...FAR); keepIt(); }, { passive: false });
  // two fingers on the picture: closer and further away
  const touches = new Map(), span = () => { const [a, b] = touches.values(); return Math.hypot(a[0]-b[0], a[1]-b[1]); }; let pinch = 0;
  on(canvas, 'pointerdown', e => { if (e.pointerType !== 'touch' || !third()) return; touches.set(e.pointerId, [e.clientX, e.clientY]); pinch = touches.size === 2 && [...touches.values()].every(t => t[0] > innerWidth*.45 || t[1] < innerHeight*.34) ? span() : 0; });
  on(canvas, 'pointermove', e => { const t = touches.get(e.pointerId); if (!t) return; t[0] = e.clientX; t[1] = e.clientY; if (touches.size === 2 && pinch) { const n = Math.max(span(), 1); look.far = clamp(look.far*pinch/n, ...FAR); pinch = n; } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(canvas, n, e => { if (touches.delete(e.pointerId)) { pinch = 0; keepIt(); } });
  // A key while you are on your feet. True if it meant something here.
  function key(e) { if (!body.b || e.repeat) return false; if (e.code === 'KeyB') { view(); return true; } if (e.code === 'KeyG') { open(false); return true; } return false; }
  // and while the wheel is open
  on(window, 'keydown', e => { if (!wheel.open) return; const n = items.length; if (/^Arrow(Right|Down)$/.test(e.code)) point((wheel.at+1)%n); else if (/^Arrow(Left|Up)$/.test(e.code)) point((wheel.at < 0 ? n : wheel.at)-1 < 0 ? n-1 : (wheel.at < 0 ? n : wheel.at)-1); else if (/^(Enter|Space)$/.test(e.code) && wheel.at >= 0) choose(); else if (e.code === 'KeyG') { if (wheel.tapped && !e.repeat) shut(); } else if (/^Digit[1-9]$/.test(e.code) && +e.code[5] <= n) { wheel.at = +e.code[5]-1; choose(); } else return; e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });

  // ---------------- in the settings: how you look, and which view
  const hex = c => `#${c.map(x => Math.round(255*clamp(x)**(1/2.2)).toString(16).padStart(2, '0')).join('')}`, radios = [], sync = () => radios.forEach(f => f());
  const choices = (k, title, all, paint) => { const g = el('div', 'looks'); all.forEach((c, i) => { const q = el('input'), s = el('span'); q.type = 'radio'; q.name = `you-${k}`; q.setAttribute('aria-label', c[0]); q.title = c[0]; s.style.background = paint(c); q.onchange = () => { look[k] = i; keepIt(); dress(); }; radios.push(() => { q.checked = look[k] === i; }); g.append(el('label', '', q, s)); }); return el('fieldset', 'set', el('legend', '', title), g); };
  const seg = el('div', 'pick'); for (const [v, name] of [['first', 'Your own eyes'], ['third', 'From behind']]) { const q = el('input'); q.type = 'radio'; q.name = 'you-view'; q.value = v; q.onchange = () => view(v); radios.push(() => { q.checked = look.view === v; }); seg.append(el('label', '', q, el('span', '', name))); }
  const sheet = $('settings')?.querySelector('.panel'), part = el('div', '', el('fieldset', 'set', el('legend', '', 'How you see the office'), seg), choices('skin', 'Your skin', SKINS, c => hex(c[1])), choices('hair', 'Your hair', HAIRS, c => hex(c[1])), choices('clothes', 'Your clothes', CLOTHES, c => `linear-gradient(${hex(c[1])} 58%, ${hex(c[2])} 58%)`)); $('yousettings')?.remove(); part.id = 'yousettings'; if (sheet) sheet.insertBefore(part, sheet.querySelector(':scope > .plain')); sync();

  return { ready, look: lookFrom, update, list, shadow, gesture, view, key, stride, open: () => open(true), stop: drop, get choosing() { return wheel.open; }, get current() { return look.view; }, get third() { return view3 > .5; }, get busy() { return !!body.b?.g || glide.t < 1 || !!job || (view3 > 0 && view3 < 1); }, get body() { return body.b; }, get choice() { return look; }, set(k, i) { if (LOOKS[k]?.[i]) { look[k] = i; keepIt(); dress(); sync(); } }, eyes: c => first ? c : eyeAt, block, get job() { return job; }, cup, left, get spots() { return spots; },
    dispose() { dead = true; drop(); shut(); said.classList.remove('on'); document.body.classList.remove('hasbody', 'third', 'acting'); } };
}
