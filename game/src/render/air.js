// What the sky, the far city, the haze and the wet streets share: two small tiling noise maps, the colour of distance, and fog in layers.
import { rng } from '../engine/math.js';
export const SEA = -4.48;                      // level of the drawn water, .12 m above the top of its collision box
// Free roam has days. dayK is (k, glow, win, stars): k 0 night .. 1 day, how much electric light is seen, lit windows, stars. Everything for the day is mixed in by k, so
// at k = 0, or where nobody sets these, a shader draws the night exactly as it was. Safe to include more than once. sky.js fills them, see there.
export const DAY = `
#ifndef DAY_IN
#define DAY_IN
uniform vec4 dayK;uniform vec3 dayZen,dayHor,dayB;
#endif
#ifndef DAY_AIR
#define DAY_AIR
uniform vec4 daySun;uniform vec3 dayGlow;
// the clear sky in a direction, without clouds and without the sun itself: deep above, bright near the horizon, warm around a low sun and cool and rosy opposite to it
vec3 dayAir(vec3 d){float y=max(d.y,0.),az=dot(normalize(d.xz+1e-5),normalize(daySun.xz+1e-5)),low=1.-smoothstep(.03,.45,daySun.y),m=max(dot(d,daySun.xyz),0.),m2=m*m,m4=m2*m2,m8=m4*m4,m16=m8*m8,z3=max(az,0.),e=exp(-y*mix(5.2,4.0,low));
vec3 H=dayHor*mix(.74,.40,low),h=H*mix(vec3(1.),vec3(.60,.66,.92),low*(.5-.5*az)*.85),c=mix(dayZen*mix(1.,.50,low),h,e);c+=vec3(.10,.035,.06)*H.r*low*(.5-.5*az)*exp(-(y-.16)*(y-.16)*60.);
return c+dayGlow*(.16*m4*m*(.35+.65*e)+.30*m16*m16*m16+low*.22*e*z3*z3*z3);}
#endif
`;
// The colour far things fade to, by direction. The sky's horizon is this same colour, so nothing ends in a hard line.
export const TINT = `${DAY}
// with a low sun the haze is warm towards it and cool away from it, so shade and distance do not all turn the same orange
vec3 dayLean(vec3 d){float az=dot(normalize(d.xz+1e-5),normalize(daySun.xz+1e-5)),low=1.-smoothstep(.03,.45,daySun.y);return mix(vec3(1.),mix(vec3(.64,.82,1.20),vec3(1.12,1.,.86),smoothstep(-.5,.95,az)),low);}
vec3 fogTint(vec3 d){float a=exp(-abs(d.y+.01)*6.5),g=.72+.28*dot(normalize(d.xz+1e-5),vec2(.83,.56));vec3 c=fogCol*mix(vec3(.50,.56,.64),vec3(1.10,1.02,.94),a)+vec3(.0125,.0070,.0030)*a*a*g;return dayK.x>0.?mix(c,mix(fogCol*dayLean(d),dayAir(vec3(d.x,max(d.y,.015),d.z)),.36),dayK.x):c;}
`;
// Drop-in fogged(): a thin haze everywhere, a little heavier in the streets. Uses eye, fogCol, fogDen. The haze band at 45 to 70 m, the low cloud from about 200 m and the
// searchlights are not in here: haze.js lays them over the finished picture by depth, so every solid thing gets them without doing anything.
export const FOG = `${TINT}
float fogLay(float y){return y<0.?y:30.*(1.-exp(-y/30.));}
${DAY}
float fogClear(vec3 p){float d=distance(p,eye),y=p.y-eye.y,l=abs(y)>.5?(fogLay(p.y)-fogLay(eye.y))/y:exp(-max(eye.y,0.)/30.);if(dayK.x>0.)d=mix(d,d*d/(d+90.),dayK.x);return exp(-d*fogDen*(.24+.50*l));}
vec3 fogged(vec3 c,vec3 p){return mix(fogTint(normalize(p-eye)),c,fogClear(p));}
`;
// Where a direction lies in the painted sky: compass bearing across, height above the horizon upwards, with more room near the horizon
export const PANO = `vec2 pano(vec3 d){return vec2(atan(d.x,d.z)*.15915494,clamp(pow(asin(clamp(d.y,0.,1.))*.63662,.62),.004,.996));}`;
// Value noise in 3D from one filtered read of the grain map
export const N3 = `uniform highp sampler2D grain;float n3(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 r=textureLod(grain,((p.xy+vec2(37.,17.)*p.z)+f.xy+.5)/256.,0.).rg;return mix(r.x,r.y,f.z);}`;
export function createAir(W) {
  const { G } = W, { gl } = G, N = 256, r = rng(7411), info = gl.getExtension('WEBGL_debug_renderer_info'), soft = /swiftshader|llvmpipe|software/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
  const R = new Uint8Array(N*N), grain = new Uint8Array(N*N*2); for (let i = 0; i < R.length; i++) R[i] = r()*256; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y*N+x)*2; grain[o] = R[y*N+x]; grain[o+1] = R[((y+17)&255)*N+((x+37)&255)]; }
  // ripple map: slope x, slope z, a slow cloudy pattern for puddles, a finer one for wear. All tile.
  const H = new Float32Array(N*N), B = new Float32Array(N*N), C = new Float32Array(N*N), layer = (out, cells, amp, seed) => { const q = rng(seed), g = new Float32Array(cells*cells); for (let i = 0; i < g.length; i++) g[i] = q(); for (let y = 0; y < N; y++) { const v = y/N*cells, j = Math.floor(v); let f = v-j; f = f*f*f*(f*(f*6-15)+10); const a = j%cells*cells, b = (j+1)%cells*cells; for (let x = 0; x < N; x++) { const u = x/N*cells, i = Math.floor(u); let e = u-i; e = e*e*e*(e*(e*6-15)+10); const k = i%cells, l = (i+1)%cells; out[y*N+x] += amp*((g[a+k]*(1-e)+g[a+l]*e)*(1-f)+(g[b+k]*(1-e)+g[b+l]*e)*f); } } };
  layer(H, 8, 1, 1); layer(H, 17, .55, 2); layer(H, 37, .28, 3); layer(H, 71, .13, 4); layer(B, 4, .5, 5); layer(B, 9, .28, 6); layer(B, 21, .14, 7); layer(B, 47, .08, 8); layer(C, 13, .5, 9); layer(C, 31, .3, 10); layer(C, 79, .2, 11);
  const px = new Uint8Array(N*N*4), b = v => Math.max(0, Math.min(255, Math.round(v*255))); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y*N+x, o = i*4; px[o] = b(.5+(H[y*N+((x+1)&255)]-H[y*N+((x-1)&255)])*3); px[o+1] = b(.5+(H[((y+1)&255)*N+x]-H[((y-1)&255)*N+x])*3); px[o+2] = b((B[i]-.5)*1.7+.5); px[o+3] = b((C[i]-.5)*1.7+.5); }
  const opt = { type: gl.UNSIGNED_BYTE, wrap: gl.REPEAT }; return { soft, grain: G.tex(N, N, { internal: gl.RG8, format: gl.RG, data: grain, ...opt }), ripple: G.tex(N, N, { internal: gl.RGBA8, data: px, mips: true, ...opt }) };
}
