// Shader pieces shared by every effect. All effects are premultiplied: colour adds light, alpha hides what is behind.
export const MAXF = 28;                        // lamps that light rain, spray and mist: 24 lamps and 4 flashes
// How much of a thing reaches the eye through the haze. Cut out of the one shared formula, so effects never sit in front of the city's fog.
import { FOG } from '../render/air.js';
export const CLEAR = /float fogLay[^\n]*\n(?:[^\n]*\n)*?float fogClear[^\n]*\n/.exec(FOG)?.[0] ?? 'float fogClear(vec3 p){return exp(-distance(p,eye)*fogDen*.6);}\n';
export const COMMON = `
uniform mat4 vp;uniform vec3 eye,camR,camU,camF,amb;uniform float T,fogDen,pix;uniform vec4 lp[${MAXF}];uniform vec3 lc[${MAXF}];
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(int a,int b,int c){return vec3(pcg(uvec3(a,b,c)))*(1./4294967296.);}
// light arriving at a drop of water or a wisp of mist. fwd: how much stronger it is with the lamp behind it.
vec3 lit(vec3 p,float fwd){vec3 d0=normalize(p-eye),c=amb;for(int i=0;i<${MAXF};i++){float r=lp[i].w;if(r<=0.)continue;vec3 d=lp[i].xyz-p;float q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);if(w<=0.)continue;float k=max(dot(d0,d*inversesqrt(q+1e-4)),0.);k*=k;c+=lc[i]*(w*w/(q+1.6)*(.45+fwd*k*k*k));}return c;}
${CLEAR}#define clear fogClear
`;
// The four nearest torches, for drops that fall through them. bp: lamp, reach. bd: direction, half angle. bc: colour.
export const TORCH = `uniform vec4 bp[4],bd[4];uniform vec3 bc[4];
vec3 inTorch(vec3 p){vec3 c=vec3(0.);for(int i=0;i<4;i++){float R=bp[i].w;if(R<=0.)continue;vec3 r=p-bp[i].xyz;float z=dot(r,bd[i].xyz);if(z<.05||z>R)continue;c+=bc[i]*smoothstep(1.,.35,length(r-bd[i].xyz*z)/(z*tan(bd[i].w)))*smoothstep(R,R*.5,z)/(1.+z*z*.035);}return c;}
`;
// Reads the "first surface under the sky" map: x height, y 1 when that surface is water.
export const SKY = `uniform sampler2D skyMap;uniform vec4 skyBox;
vec2 skyAt(vec2 xz){vec2 u=(xz-skyBox.xy)*skyBox.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec2(-999.,0.);return textureLod(skyMap,u,0.).xy;}
`;
// Scene depth to metres in front of the camera, and to a world position.
export const DEPTH = `uniform sampler2D depthMap;uniform vec2 nearFar;uniform mat4 inv;
float metres(vec2 uv){float d=textureLod(depthMap,uv,0.).r*2.-1.;return 2.*nearFar.x*nearFar.y/(nearFar.y+nearFar.x-d*(nearFar.y-nearFar.x));}
vec3 worldAt(vec2 uv){vec4 w=inv*vec4(vec3(uv,textureLod(depthMap,uv,0.).r)*2.-1.,1.);return w.xyz/w.w;}
`;
// Cracks running out from a blow: long jagged rays joined by a few short straight ones.
// Returns distance to the nearest ray, distance to the nearest cross crack, a number for the shard, and how far this ray reaches.
export const CRACK = `
float ch(float n,float s){return fract(sin(n*91.345+s*47.13)*4751.123);}
vec4 crack(vec2 q,float s){const float N=10.;float r=length(q),t=atan(q.y,q.x),z=r*6.+s*7.,y=floor(z),bend=mix(ch(y,s),ch(y+1.,s),z-y)-.5,g=(t+3.1416)/6.2832*N+bend*1.1*sin(t*4.+s*20.)*smoothstep(.04,.3,r),i=floor(g);if(g<i+.75*ch(mod(i,N),s))i-=1.;
float a=mod(i,N),b=mod(i+1.,N),A=i+.75*ch(a,s),B=i+1.+.75*ch(b,s),f=(g-A)/(B-A),w=.6283*r,near=f<.5?a:b,cell=0.,web=9.;
for(int m=0;m<3;m++){float n=float(m),R0=(.17+n*.26)*(.7+.6*ch(a+n*17.,s)),R1=(.17+n*.26)*(.7+.6*ch(b+n*17.,s)),R=1./mix(1./R0,1./R1,f);if(ch(a*3.+n*7.,s)>.42)web=min(web,abs(r-R));cell+=step(R,r);}
return vec4(min(g-A,B-g)*w,web,a+cell*11.,.45+.55*ch(near+40.,s));}
`;
