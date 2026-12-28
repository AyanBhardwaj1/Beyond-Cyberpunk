// Shared lighting. Every surface shader includes LIGHT and calls shade(); W.light.uniforms(focus) supplies the values.
export const MAXL = 16;
export const LIGHT = `
uniform vec3 eye,moonDir,moonCol,skyCol,groundCol,fogCol;uniform float fogDen,wet,time;uniform vec4 lampP[${MAXL}];uniform vec3 lampC[${MAXL}];uniform int lampN;
float D_(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d+1e-5);}
float V_(float nl,float nv,float a){float k=a*.5+.06;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 brdf(vec3 n,vec3 v,vec3 l,vec3 alb,float rough,float metal){float nl=max(dot(n,l),0.);if(nl<=0.)return vec3(0.);vec3 h=normalize(v+l);float nv=max(dot(n,v),.02),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),a=max(rough*rough,.02);vec3 f0=mix(vec3(.04),alb,metal),F=f0+(1.-f0)*pow(1.-vh,5.);return (alb*(1.-metal)*(1.-F)/3.1416+F*D_(nh,a)*V_(nl,nv,a))*nl;}
vec3 ambient(vec3 n){return mix(groundCol,skyCol,n.y*.5+.5);}
vec3 lamps(vec3 p,vec3 n,vec3 v,vec3 alb,float rough,float metal){vec3 c=vec3(0.);for(int i=0;i<lampN;i++){vec3 d=lampP[i].xyz-p;float r=lampP[i].w,q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);if(w<=0.)continue;c+=brdf(n,v,d*inversesqrt(q),alb,rough,metal)*lampC[i]*w*w/(q+.6);}return c;}
vec3 shade(vec3 p,vec3 n,vec3 v,vec3 alb,float rough,float metal,float ao){vec3 a=ambient(n);return alb*(1.-metal*.7)*a*ao+brdf(n,v,moonDir,alb,rough,metal)*moonCol+lamps(p,n,v,alb,rough,metal)+a*ao*.35*pow(1.-max(dot(n,v),0.),4.)*(1.-rough);}
vec3 fogged(vec3 c,vec3 p){float d=distance(p,eye),f=1.-exp(-d*fogDen*mix(1.,.35,smoothstep(0.,120.,p.y)));return mix(c,fogCol,f);}
`;
export function createLight(W) {
  const P = new Float32Array(MAXL*4), C = new Float32Array(MAXL*3);
  const score = new Float32Array(MAXL), U = { lampP: P, lampC: C, lampN: 0 }; let n = 0, fx = 0, fy = 0, fz = 0;
  // keep the MAXL best: fill first, then replace the weakest
  const put = (s, p, r, c, k) => { let i = n; if (n < MAXL) n++; else { i = 0; for (let j = 1; j < MAXL; j++) if (score[j] < score[i]) i = j; if (score[i] >= s) return; } score[i] = s; P[i*4] = p[0]; P[i*4+1] = p[1]; P[i*4+2] = p[2]; P[i*4+3] = r; C[i*3] = c[0]*k; C[i*3+1] = c[1]*k; C[i*3+2] = c[2]*k; };
  const consider = l => { if (l.power <= .01) return; const x = l.p[0]-fx, y = l.p[1]-fy, z = l.p[2]-fz, k = l.power*l.gain; put(k/(x*x+y*y+z*z+4), l.p, l.r, l.color, k); };
  // short-lived lights (sparks, dashes, muzzle light): W.light.flash({p, color, r, power, life})
  const L = { flashes: [], moonDir: [-.42, .80, .43], moonCol: [.16, .24, .34], skyCol: [.030, .055, .085], groundCol: [.022, .020, .026], fogCol: [.020, .040, .058], fogDen: .0042, wet: 1,
    flash: f => { L.flashes.push({ life: .2, age: 0, r: 8, power: 1, color: [1, .6, .25], ...f }); },
    update: dt => { for (const f of L.flashes) f.age += dt; L.flashes = L.flashes.filter(f => f.age < f.life); },
    // the lamps that matter most around a point. Fixed arrays, nothing is allocated here: this runs once per actor per frame
    uniforms(focus) {
      n = 0; fx = focus[0]; fy = focus[1]; fz = focus[2]; W.city.eachLamp(focus, 34, consider);
      for (let i = 0; i < L.flashes.length; i++) { const f = L.flashes[i], k = (1-f.age/f.life)*f.power, x = f.p[0]-fx, y = f.p[1]-fy, z = f.p[2]-fz; put(k*20/(x*x+y*y+z*z+4), f.p, f.r, f.color, k); }
      U.eye = W.cam.p; U.fogDen = L.fogDen; U.wet = L.wet; U.time = W.time; U.moonDir = L.moonDir; U.moonCol = L.moonCol; U.skyCol = L.skyCol; U.groundCol = L.groundCol; U.fogCol = L.fogCol; U.lampN = n; return U;
    } };
  return L;
}
