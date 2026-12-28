// The people of the ward from far away, and the passengers in the trams. One small figure made for thousands: coat, legs that walk in the
// vertex shader, an umbrella it can close, a phone it can hold up. Close to the hero a real actor (ai/civ.js) takes the place of a figure and
// keeps its clothes: look(code) gives the six colours in the form W.ai.spawn takes.
import { Mesh, M } from './mesh.js';
// a linear colour as one number, four bytes, square-root coded
export const rgb = (r, g, b, a = 1) => { const c = x => Math.max(0, Math.min(255, Math.round(Math.sqrt(x)*255))); return (c(r) | c(g) << 8 | c(b) << 16 | Math.round(a*255) << 24) >>> 0; };
// The same lists as CLOTHES in ai/civ.js. No coral and no orange: those belong to the Choir
export const CLOTHES = {
  skin: [[.60, .40, .30], [.50, .31, .21], [.40, .215, .135], [.29, .15, .09], [.17, .085, .052], [.54, .35, .23]],
  hair: [[.012, .010, .010], [.03, .018, .012], [.06, .032, .018], [.13, .052, .022], [.30, .29, .28], [.02, .02, .03]],
  top: [[.050, .075, .140], [.085, .115, .070], [.120, .030, .045], [.030, .120, .125], [.150, .150, .155], [.300, .270, .210], [.028, .028, .032], [.190, .140, .055], [.085, .060, .130]],
  bottom: [[.060, .058, .066], [.035, .045, .080], [.090, .075, .058], [.022, .022, .026], [.110, .110, .110]],
  shoes: [[.075, .055, .045], [.020, .020, .020], [.260, .250, .230], [.100, .035, .030]],
  accent: [[.420, .300, .120], [.060, .230, .260], [.330, .300, .260], [.120, .180, .070], [.240, .060, .100], [.050, .050, .060]]
};
const N = { skin: 6, hair: 6, bottom: 5, shoes: 4 };
export const code = rand => Math.floor(rand()*N.skin*N.hair*N.bottom*N.shoes);                                          // one whole number holds skin, hair, trousers and shoes
export const look = (n, top, accent) => ({ skin: CLOTHES.skin[n%6], hair: CLOTHES.hair[Math.floor(n/6)%6], bottom: CLOTHES.bottom[Math.floor(n/36)%5], shoes: CLOTHES.shoes[Math.floor(n/180)%4], top: CLOTHES.top[top], accent: CLOTHES.accent[accent] });
export const COATS = CLOTHES.top.map(c => rgb(...c)), COATS_SHUT = CLOTHES.top.map(c => rgb(...c, 0)), SHADES = [[.030, .035, .045], [.055, .165, .175], [.20, .19, .17], [.035, .06, .13], [.11, .16, .07], [.16, .035, .07], [.34, .30, .20]].map(c => rgb(...c));       // coats with the umbrella up, and with it closed
// the lists as GLSL, so the shader dresses a figure from the same number
const vec = c => `vec3(${c.map(x => x.toFixed(4)).join(',')})`, arr = (n, l) => `const vec3 ${n}[${l.length}]=vec3[](${l.map(vec).join(',')});`;
export const DRESS = arr('SKIN', CLOTHES.skin)+arr('HAIR', CLOTHES.hair)+arr('LEGS', CLOTHES.bottom)+arr('SHOE', CLOTHES.shoes);
// part of the clothes, kept in the green of the vertex colour. red: shade
const PART = { top: 0, bottom: .2, skin: .4, hair: .6, shoes: .8, shade: 1 }, HIP = .88, ARM = 1.40;
const ring = (y, rx, rz, n, z = 0, x = 0) => Array.from({ length: n }, (_, i) => { const t = -i/n*Math.PI*2; return [x+Math.cos(t)*rx, y, z+Math.sin(t)*rz]; });
export function person(lod) {
  const m = new Mesh(), n = [9, 5, 4, 3][lod], part = (p, limb, joint, k = 1) => m.use(M.BODY, [k, PART[p], 0], [limb, joint]);
  if (lod === 3) { const six = (r, y) => Array.from({ length: 6 }, (_, i) => { const t = -i/6*Math.PI*2; return [-.12+Math.cos(t)*r, y, .13+Math.sin(t)*r]; }); part('bottom', 0, 0); m.skin([ring(0, .09, .10, 3), ring(.74, .13, .11, 3)]); part('top', 0, 0); m.skin([ring(.70, .22, .17, 4), ring(1.46, .15, .10, 4)]); part('hair', 0, 0); m.skin([ring(1.46, .08, .09, 3), ring(1.76, .06, .07, 3)]); part('shade', 5, 1.02); m.skin([six(.58, 1.93), six(.01, 2.16)]); return m; }
  // coat: hem, waist, chest, shoulders
  part('top', 0, 0); m.skin([ring(.70, .215, .165, n, -.01), ring(.95, .175, .135, n), ring(1.22, .20, .135, n), ring(1.38, .205, .115, n, -.01), ring(1.47, .085, .075, n)]);
  if (!lod) { part('top', 0, 0, .8); m.skin([ring(1.44, .11, .10, 8, -.01), ring(1.52, .095, .085, 8, -.005)]); m.box(-.012, .78, .128, .012, 1.34, .145); }
  part('skin', 0, 0); m.skin([ring(1.45, .055, .055, n), ring(1.54, .062, .072, n, .008), ring(1.62, .078, .092, n, .012), ring(1.70, .072, .088, n, .008)]);
  part('hair', 0, 0); m.skin([ring(1.585, .080, .070, n, -.030), ring(1.67, .091, .098, n, -.012), ring(1.74, .070, .080, n, -.006), ring(1.775, .015, .02, n, -.004)]);
  for (const [k, e] of [[1, 1], [2, -1]]) { const x = .092*e; part('bottom', k, HIP); m.skin(lod ? [ring(.07, .05, .058, 4, 0, x), ring(.92, .082, .092, 4, 0, x)] : [ring(.07, .052, .060, 6, -.005, x), ring(.44, .056, .064, 6, .004, x), ring(.48, .058, .066, 6, .004, x), ring(.92, .082, .092, 6, 0, x)]); if (lod < 2) { part('shoes', k, HIP); m.box(x-.048, 0, -.075, x+.048, .085, .165, lod ? 0 : .02); } }
  if (lod < 2) for (const [k, e] of [[3, 1], [4, -1]]) { const x = .235*e; part('top', k, ARM); m.skin([ring(.90, .037, .042, lod ? 4 : 6, .03, x), ring(1.14, .046, .050, lod ? 4 : 6, -.01, x), ring(1.40, .056, .060, lod ? 4 : 6, -.01, x-.02*e)]); part('skin', k, ARM); m.box(x-.026, .81, .005, x+.026, .91, .065, lod ? 0 : .015); }
  if (!lod) { part('shoes', 7, ARM); m.box(.20, .765, .02, .275, .915, .035); part('skin', 7, ARM); m.quad([.27, .772, .019], [.205, .772, .019], [.205, .908, .019], [.27, .908, .019]); }
  // umbrella: eight ribs, a hem that rises between them, a stick to the hand
  const h = 1.02, tx = -.12, tz = .13, s = [16, 8, 5][lod], R = .60, dome = (r, y, wave) => Array.from({ length: s }, (_, i) => { const t = -i/s*Math.PI*2, w = 1-(lod ? 0 : wave*(.5-.5*Math.cos(t*8))); return [tx+Math.cos(t)*r*w, y+(1-w)*.35, tz+Math.sin(t)*r*w]; });
  part('shade', 5, h); m.skin(lod < 2 ? [dome(R, 1.92, .10), dome(R*.72, 2.06, .03), dome(R*.36, 2.145, 0), dome(.012, 2.17, 0)] : [dome(R, 1.93, 0), dome(.012, 2.16, 0)]);
  if (!lod) { part('shoes', 5, h); m.tube([-.215, .98, .38], [tx, 2.24, tz], .009, 4); }
  return m;
}
