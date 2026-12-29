"""far_edit.py <in people.js> <out>: far versions of the people: reads the short lists, picks one by distance, simple shader for them, noise from a picture in the full one."""
import sys
R = [
# ---- reading
("  const { gl } = G, ix = p.wide === 0 ? new Uint16Array(b.index.buffer, b.index.byteOffset, p.tris*3) : b.index, M = G.mesh(b.verts, ix, 28, ATTR(gl)); pores = G.pores ??= poreTile(G);",
 "  const { gl } = G, { ix, lod } = indices(b, p), M = G.mesh(b.verts, ix, 28, ATTR(gl)); pores = G.pores ??= poreTile(G); G.grain ??= grainTile(G);"),
("wide: p.wide === 0 ? 2 : 4, col:", "wide: p.wide === 0 ? 2 : 4, lod, col:"),
("export function personMesh(G, b, p) {",
"""// Behind the pictures lie two shorter lists of triangles for whoever is further away, written by build/far.mjs. lod: [{ first, count }] in the same buffer, the longer one first; null in a file without them.
function indices(b, p) {
  const W = p.wide === 0 ? Uint16Array : Uint32Array, n = p.tris*3, full = new W(b.index.buffer, b.index.byteOffset, n), buf = b.verts.buffer, dv = new DataView(buf); let o = b.verts.byteOffset+b.verts.byteLength+b.index.byteLength;
  for (let k = 0; k < 2 && o+4 <= buf.byteLength; k++) { const s = dv.getUint32(o, true); o += 4+s+(-s&3); } if (o+12 > buf.byteLength || dv.getUint32(o, true) !== 0x31524146) return { ix: full, lod: null };
  const a = dv.getUint32(o+4, true), c = dv.getUint32(o+8, true), S = W.BYTES_PER_ELEMENT, ix = new W(n+a+c); ix.set(full); ix.set(new W(buf.slice(o+12, o+12+(a+c)*S)), n); return { ix, lod: [{ first: n*S, count: a }, { first: (n+a)*S, count: c }] };
}
export function personMesh(G, b, p) {"""),
# ---- drawing
("export const peopleProgram = (G, room) => G.program('people', VS, FS(room));",
 "export const peopleProgram = (G, room) => { const p = G.program('people', VS, FS(room)); p.far = G.program('people far', '#define FAR\\n'+VS, '#define FAR\\n'+FS(room)); return p; };"),
("""// Draws everyone in view. s: { vp, eye, env, envC }""",
"""// Draws everyone in view. s: { vp, eye, env, envC, lod }. The whole figure is only for whoever you talk to and for the nearest one within LOD[0] metres; then come the two short ones, the second from LOD[1] on.
const LOD = [2.6, 12], FADE = 350;
const draw = (gl, U, p, m) => { const c = p.c, near = c.dist; U.bones = p.bones; U.sh = c.sh; U.pal = c.pal4 ??= new Float32Array(c.palette.flat()); U.lo = c.lo; U.hi = c.hi; U.org = c.org; U.hs = c.s; U.eyeC = c.eye; U.mouthP = c.mouth; U.hinge = c.hinge; U.lidMax = c.lid; U.face[0] = p.mouth; U.face[1] = p.smile; U.face[2] = p.wide; U.face[3] = p.lids; U.gazeA[0] = p.eyeY ?? 0; U.gazeA[1] = p.eyeP ?? 0; U.fill = p.fill; U.close = smooth(3.2, 1.6, near); U.colT = m.col; U.relT = m.rel; U.strand = 0; };
"""),
]
s = open(sys.argv[1]).read()
def once(a, b):
    global s
    if s.count(a) != 1: print('NOT FOUND ONCE', s.count(a), a[:90]); return
    s = s.replace(a, b)
for a, b in R: once(a, b)
# the drawing loop
i = s.index("export function drawPeople(G, pr, persons, s) {"); j = s.index("  gl.disable(gl.CULL_FACE);\n  // whoever is on their feet")
s = s[:i]+"""export function drawPeople(G, pr, persons, s) {
  const { gl } = G, U = G.figure ??= { bones: null, sh: null, pal: null, lo: null, hi: null, org: null, hs: 0, eyeC: null, mouthP: null, hinge: null, lidMax: 0, face: new Float32Array(4), gazeA: new Float32Array(2), fill: 0, close: 0, colT: null, relT: null, poreT: pores, grainT: G.grain, strand: 0 }, L = s.lod ?? LOD, e = s.eye, now = performance.now(); let best = null, bd = 1e9, n = 0, short = 0, half = 0;
  for (const p of persons) { if (!p.visible) continue; const c = p.c, own = !p.org, h = own ? p.head : p.org, x = h[0]-e[0], y = (own ? h[1] : 1.27+p.rise)-e[1], z = h[2]-e[2]; c.dist = Math.sqrt(x*x+y*y+z*z); const d = c.fig === 0 ? c.dist*.85 : c.dist; if (c.mesh.lod && d < bd) { bd = d; best = p; } }
  // c.level: 0 the whole figure, 1 the long list, 2 the short one. It glides to the figure that is due, c.fig, so nobody changes at a stroke; whoever was out of sight has it at once
  for (const p of persons) { if (!p.visible) continue; const c = p.c, gap = now-(c.seen ?? -1e9); c.fig = !c.mesh.lod || p.focus || (p === best && bd < L[0]) ? 0 : c.dist < L[1]*(c.fig === 2 ? .94 : 1) ? 1 : 2; c.seen = now; c.level = gap > 400 ? c.fig : c.level < c.fig ? Math.min(c.fig, c.level+gap/FADE) : Math.max(c.fig, c.level-gap/FADE); c.level < 1 ? n++ : short++; if (c.level%1) half++; }
  gl.enable(gl.CULL_FACE);
  if (n) { G.use(pr, s); for (const p of persons) { const c = p.c; if (!p.visible || c.level >= 1) continue; const m = c.mesh; fill(U, p, m); G.set(pr, U); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.split, m.type, 0);
    if (m.count > m.split) { gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, false); gl.uniform1f(pr.u.strand.loc, 1.5-c.level); gl.drawElements(gl.TRIANGLES, m.count-m.split, m.type, m.split*m.wide); gl.colorMask(true, true, true, true); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.CULL_FACE); } } }
  if (short || half) { const f = pr.far; G.use(f, s); for (const p of persons) { const c = p.c; if (!p.visible || c.level < 1) continue; const m = c.mesh, l = m.lod[Math.floor(c.level)-1]; fill(U, p, m); G.set(f, U); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, l.count, m.type, l.first); }
    // between two figures: the simpler one over the other, first its depth three centimetres nearer, then its colour as far as it has come
    if (half) { const was = G.depthFn ??= gl.getParameter(gl.DEPTH_FUNC); gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); for (const p of persons) { const c = p.c, k = c.level%1; if (!p.visible || !k) continue; const m = c.mesh, l = m.lod[Math.floor(c.level)]; fill(U, p, m); G.set(f, U); gl.bindVertexArray(m.vao); gl.blendColor(k, k, k, k); gl.depthRange(0, 1-Math.min(.01, .0015/(c.dist*c.dist)));
      gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, l.count, m.type, l.first); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); gl.drawElements(gl.TRIANGLES, l.count, m.type, l.first); gl.depthFunc(was); } gl.depthRange(0, 1); gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } }
"""+s[j:]
once("const draw = (gl, U, p, m) =>", "const fill = (U, p, m) =>"); pass
# shoes' shadows without new objects
once("let on = false; for (const p of persons) { const T", "if (s.feet === false) return; let on = false; for (const p of persons) { if (p.c.dist > 9) continue; const T")
once("// Draws everyone in view. s: { vp, eye, env, envC, lod }.", "// Draws everyone in view. s: { vp, eye, env, envC, lod, feet }; feet false: the place draws the shadow under the shoes itself.")
once("G.use(G.footShade, { vp: s.vp, at: p.org, foot: a, body: p.plain ? 0 : .34 });", "const q = SPOT; q.vp = s.vp; q.at = p.org; q.foot = a; q.body = p.plain ? 0 : .34; G.use(G.footShade, q);")
once("const SHADE_VS = `", "const SPOT = { vp: null, at: null, foot: null, body: 0 };\nconst SHADE_VS = `")
# noise as a picture: one read is one value between eight grid points
once("// One centimetre of skin:", """// Noise: R holds a grid of chance values, G the same grid one layer further, so that one read gives a value between eight points
function grainTile(G) { const N = 256, { gl } = G, r = rng(11), a = Uint8Array.from({ length: N*N }, () => r()*256), o = new Uint8Array(N*N*2); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y*N+x; o[k*2] = a[k]; o[k*2+1] = a[((y+113)%N)*N+(x+37)%N]; } return G.tex(N, N, { internal: gl.RG8, format: gl.RG, type: gl.UNSIGNED_BYTE, data: o, wrap: gl.REPEAT }); }
// One centimetre of skin:""")
i = s.index("float h3(vec3 p){"); j = s.index("vec3 irr(vec3 n){")
s = s[:i]+"""float n3(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);vec2 g=textureLod(grainT,(i.xy+vec2(37.,113.)*i.z+f.xy+.5)/256.,0.).rg;return mix(g.x,g.y,f.z);}
float n2(vec2 x){vec2 i=floor(x),f=x-i;f=f*f*(3.-2.*f);return textureLod(grainT,(i+f+.5)/256.,0.).r;}
"""+s[j:]
once("uniform sampler2D colT,relT,poreT;", "uniform sampler2D colT,relT,poreT,grainT;")
once("for(int i=-3;i<4;i++)s1+=n3(H*2.1+e*float(i)*1.7);for(int i=-2;i<3;i++)s2+=n3(H*.42+e*float(i)*1.5+7.);s1=clamp((s1/7.-.5)*3.4+.5,0.,1.);s2=clamp((s2/5.-.5)*3.+.5,0.,1.);",
     "for(int i=-2;i<3;i++)s1+=n3(H*2.1+e*float(i)*2.3);for(int i=-1;i<2;i++)s2+=n3(H*.42+e*float(i)*2.4+7.);s1=clamp((s1/5.-.5)*3.+.5,0.,1.);s2=clamp((s2/3.-.5)*2.5+.5,0.,1.);")
once("o=vec4(c,strand>.5?a:1.);return;}", "o=vec4(c,strand>.5?a*(strand-.5):1.);return;}")
# ---- the short figures: no face moves, one simple formula
once("float hd=(aB.x==5u?aW.x:0.)", "#ifndef FAR\nfloat hd=(aB.x==5u?aW.x:0.)")
once("  p=mix(p,org+h*hs,min(hd,1.));}}\n", "  p=mix(p,org+h*hs,min(hd,1.));}}\n#else\nif(M==3){float c=org.x+(p.x<org.x?-1.:1.)*eyeC.x*hs;p.x=c+(p.x-c)*1.17;}\n#endif\n")
once("void main(){vec3 v=normalize(eye-P),n=normalize(N+1e-6),d=normalize(D+n*.01);vec4 pc=pal[M];", """#ifdef FAR
// Everybody further away: the same light, no fibres, no pores, no mirror image
void main(){vec3 v=normalize(eye-P),n=normalize(N+1e-6),d=normalize(D+n*.01);vec4 pc=pal[M];vec3 alb=pc.rgb,ta=vec3(1.),ts=vec3(1.);float ao=clamp(O,.02,1.),w=.12,ks=.9,sh_=.3,sp=.05,g=10.;
vec3 key=normalize(v*.78+vec3(0.,.66,0.)+normalize(cross(v,vec3(0.,1.,0.)))*.78);
if(M==0||M==10){if(M==0)alb=pow(texture(colT,vec2(U.x,1.-U.y)).rgb,vec3(2.2))*.87;else alb*=mix(vec3(1.),vec3(1.10,.80,.74),(T-.5)*1.6);ta=vec3(.76,.82,.92);ts=vec3(.86,.98,1.22);w=.25;ks=.86;sh_=.12;sp=.10;}
else if(M==3){vec2 q=vec2(abs(H.x)-eyeC.x,H.y-eyeC.y);float r=length(q)/5.85;alb=mix(mix(vec3(.003),alb*1.25,smoothstep(.36,.48,r)),vec3(.40,.39,.385)*(1.-pc.w),smoothstep(.90,1.08,r));ao=mix(.32,1.,smoothstep(5.8,-.6,q.y));ks=.75;sh_=0.;sp=.4;g=60.;}
else{alb*=T*2.*.98;if(M==2||M==12||M==15){if(M==2){n=d;if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.4);alb*=.78+.44*h1(floor(U.x*256.+.03));}else if(M==15){alb*=.92;ao*=.80;}alb=mix(alb,vec3(.22,.21,.20),pc.w);w=.35;ks=.60;sh_=.25;sp=.05;g=16.;}else if(M==13){sh_=0.;sp=1.2;g=40.;}else if(M>4&&M!=9&&M!=14&&M!=7){sh_=0.;sp=.12;g=40.;}}
float f=1.-max(dot(n,v),0.),sv=sunAt(P+d*.02)*vis(d,ao,SUN),kv=mix(.35,1.,vis(d,ao,key));f*=f*f;vec3 am=irr(n),K=KEYC_*fill*kv*ks,S=SUNC*sv*ts;
vec3 c=alb*(am*ao*ta*(1.+sh_*f)+S*clamp((dot(n,SUN)+w)/(1.+w),0.,1.)*mix(1.,ao,.35)+K*clamp((dot(n,key)+w)/(1.+w),0.,1.)*mix(1.,ao,.35)+sh_*f*(S+K)*.5);
vec3 hl=M==13||M==2||M==15?alb*4.:vec3(1.);c+=hl*(sp*K*pow(max(dot(n,normalize(key+v)),1e-4),g)+am*(.03+.18*f)*ao)*ao;o=vec4(c,1.);}
#else
void main(){vec3 v=normalize(eye-P),n=normalize(N+1e-6),d=normalize(D+n*.01);vec4 pc=pal[M];""")
s = s.replace("KEYC_*fill", "vec3(1.02,.96,.92)*fill")
once("*ao*(met>.5?1.1:.7);o=vec4(c,1.);}`;", "*ao*(met>.5?1.1:.7);o=vec4(c,1.);}\n#endif\n`;")
open(sys.argv[2], 'w').write(s)
