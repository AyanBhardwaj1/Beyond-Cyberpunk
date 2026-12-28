// Rigid parts of a machine, posed in world space without making garbage. Limb segments are modelled hanging down (-y) with their front at +z, see tools/foes_kit.py.
//   root(i, x, y, z, yaw, pitch, roll)      child(i, parent, rx, ry, rz)  turns about the parent's axes (x, then y, then z applied first)
//   limb(i, x, y, z, dx, dy, dz, ux, uy, uz)  a segment at x, y, z pointing along d with its front towards u
//   reach(up, lo, end, parent, tx, ty, tz, px, py, pz)  two segments from their socket on `parent` to a point; p is the way the elbow goes. Returns how far it fell short
//   at(i, x, y, z, out)  a model-space point carried by bone i      free(i, x, y, z)  a loose part: keeps its rotation in R, put anywhere
export class Rig {
  constructor(def) { this.def = def; this.n = def.bones.length; this.index = {}; def.bones.forEach((b, i) => { this.index[b] = i; }); this.J = new Float32Array(this.n*3); def.pivot.forEach((p, i) => this.J.set(p, i*3)); this.R = new Float32Array(this.n*9); this.w = new Float32Array(this.n*3); this.m = new Float32Array(40*16); this.size = new Float32Array(this.n).fill(1); for (let i = 0; i < this.n; i++) { this.R[i*9] = this.R[i*9+4] = this.R[i*9+8] = 1; this.w.set(def.pivot[i], i*3); this.done(i); } }
  done(i) { const R = this.R, a = i*9, m = this.m, o = i*16, J = this.J, j = i*3, s = this.size[i], x = J[j], y = J[j+1], z = J[j+2], w = this.w; for (let c = 0; c < 3; c++) { m[o+c*4] = R[a+c]*s; m[o+c*4+1] = R[a+3+c]*s; m[o+c*4+2] = R[a+6+c]*s; } for (let r = 0; r < 3; r++) m[o+12+r] = w[j+r]-(R[a+r*3]*x+R[a+r*3+1]*y+R[a+r*3+2]*z)*s; m[o+15] = 1; }
  // rotation y, then x, then z, as a row-major 3x3 at T
  euler(T, o, x, y, z) { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); T[o] = c*e+d*b*f; T[o+1] = -c*f+d*b*e; T[o+2] = d*a; T[o+3] = a*f; T[o+4] = a*e; T[o+5] = -b; T[o+6] = -d*e+c*b*f; T[o+7] = d*f+c*b*e; T[o+8] = c*a; }
  root(i, x, y, z, yaw, pitch = 0, roll = 0) { const j = i*3; this.w[j] = x; this.w[j+1] = y; this.w[j+2] = z; this.euler(this.R, i*9, pitch, yaw, roll); this.done(i); }
  socket(i, p) { const J = this.J, w = this.w, R = this.R, j = i*3, k = p*3, a = p*9, x = J[j]-J[k], y = J[j+1]-J[k+1], z = J[j+2]-J[k+2]; w[j] = w[k]+R[a]*x+R[a+1]*y+R[a+2]*z; w[j+1] = w[k+1]+R[a+3]*x+R[a+4]*y+R[a+5]*z; w[j+2] = w[k+2]+R[a+6]*x+R[a+7]*y+R[a+8]*z; }
  child(i, p, x = 0, y = 0, z = 0) { this.socket(i, p); this.euler(T9, 0, x, y, z); const R = this.R, a = p*9, o = i*9; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R[o+r*3+c] = R[a+r*3]*T9[c]+R[a+r*3+1]*T9[3+c]+R[a+r*3+2]*T9[6+c]; this.done(i); }
  limb(i, x, y, z, dx, dy, dz, ux, uy, uz) {
    let l = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1; const Y0 = -dx/l, Y1 = -dy/l, Y2 = -dz/l; let k = ux*Y0+uy*Y1+uz*Y2, a = ux-Y0*k, b = uy-Y1*k, c = uz-Y2*k; l = Math.sqrt(a*a+b*b+c*c); if (l < 1e-4) { a = Y1; b = -Y0; c = 0; l = Math.sqrt(a*a+b*b) || 1; } a /= l; b /= l; c /= l;
    const R = this.R, o = i*9, j = i*3; this.w[j] = x; this.w[j+1] = y; this.w[j+2] = z; R[o] = Y1*c-Y2*b; R[o+3] = Y2*a-Y0*c; R[o+6] = Y0*b-Y1*a; R[o+1] = Y0; R[o+4] = Y1; R[o+7] = Y2; R[o+2] = a; R[o+5] = b; R[o+8] = c; this.done(i); }
  reach(up, lo, end, parent, tx, ty, tz, px, py, pz) {
    if (parent >= 0) this.socket(up, parent); const J = this.J, w = this.w, a = up*3, len = (i, k) => Math.sqrt((J[i*3]-J[k*3])**2+(J[i*3+1]-J[k*3+1])**2+(J[i*3+2]-J[k*3+2])**2), A = len(up, lo), B = len(lo, end), sx = w[a], sy = w[a+1], sz = w[a+2]; let dx = tx-sx, dy = ty-sy, dz = tz-sz; const D = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1e-4, d = Math.min(D, (A+B)*.999), e = Math.max(d, Math.abs(A-B)*1.01); dx /= D; dy /= D; dz /= D;
    const t = (A*A-B*B+e*e)/(2*e), h = Math.sqrt(Math.max(0, A*A-t*t)), k = px*dx+py*dy+pz*dz; let qx = px-dx*k, qy = py-dy*k, qz = pz-dz*k; const q = Math.sqrt(qx*qx+qy*qy+qz*qz) || 1; qx /= q; qy /= q; qz /= q; const ex = sx+dx*t+qx*h, ey = sy+dy*t+qy*h, ez = sz+dz*t+qz*h, hx = sx+dx*e, hy = sy+dy*e, hz = sz+dz*e;
    this.limb(up, sx, sy, sz, ex-sx, ey-sy, ez-sz, qx, qy, qz); this.limb(lo, ex, ey, ez, hx-ex, hy-ey, hz-ez, qx, qy, qz); w[end*3] = hx; w[end*3+1] = hy; w[end*3+2] = hz; return D-e; }
  free(i, x, y, z) { const j = i*3; this.w[j] = x; this.w[j+1] = y; this.w[j+2] = z; this.done(i); }
  spin(i, x, y, z) { this.euler(T9, 0, x, y, z); const R = this.R, o = i*9; for (let c = 0; c < 3; c++) { const a = R[o+c], b = R[o+3+c], d = R[o+6+c]; for (let r = 0; r < 3; r++) R[o+r*3+c] = T9[r*3]*a+T9[r*3+1]*b+T9[r*3+2]*d; } }      // turns a loose part about the world's axes
  at(i, x, y, z, out) { const m = this.m, o = i*16; out[0] = m[o]*x+m[o+4]*y+m[o+8]*z+m[o+12]; out[1] = m[o+1]*x+m[o+5]*y+m[o+9]*z+m[o+13]; out[2] = m[o+2]*x+m[o+6]*y+m[o+10]*z+m[o+14]; return out; }
}
const T9 = new Float32Array(9);
