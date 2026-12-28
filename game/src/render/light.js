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
  // short-lived lights (sparks, dashes, muzzle light): W.light.flash({p, color, r, power, life})
  const L = { flashes: [], moonDir: [-.42, .80, .43], moonCol: [.16, .24, .34], skyCol: [.030, .055, .085], groundCol: [.022, .020, .026], fogCol: [.020, .040, .058], fogDen: .0042, wet: 1,
    flash: f => { L.flashes.push({ life: .2, age: 0, r: 8, power: 1, color: [1, .6, .25], ...f }); },
    update: dt => { for (const f of L.flashes) f.age += dt; L.flashes = L.flashes.filter(f => f.age < f.life); },
    // the lamps that matter most around a point, brightest first
    uniforms(focus) {
      const list = []; W.city.eachLamp(focus, 34, l => { if (l.power <= .01) return; const d = (l.p[0]-focus[0])**2+(l.p[1]-focus[1])**2+(l.p[2]-focus[2])**2; list.push([l.power*l.gain/(d+4), l.p, l.r, l.color, l.power*l.gain]); });
      for (const f of L.flashes) { const k = (1-f.age/f.life)*f.power, d = (f.p[0]-focus[0])**2+(f.p[1]-focus[1])**2+(f.p[2]-focus[2])**2; list.push([k*20/(d+4), f.p, f.r, f.color, k]); }
      list.sort((a, b) => b[0]-a[0]); const n = Math.min(MAXL, list.length); for (let i = 0; i < n; i++) { const [, p, r, c, k] = list[i]; P.set([p[0], p[1], p[2], r], i*4); C.set([c[0]*k, c[1]*k, c[2]*k], i*3); }
      return { eye: W.cam.p, moonDir: L.moonDir, moonCol: L.moonCol, skyCol: L.skyCol, groundCol: L.groundCol, fogCol: L.fogCol, fogDen: L.fogDen, wet: L.wet, time: W.time, lampP: P, lampC: C, lampN: n };
    } };
  return L;
}
