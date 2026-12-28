// A flat wing seen from the camera behind him is a line whenever it lies along the way one looks. So the open wing leans about the axis through his shoulders, front edge up, just as far as it takes to be seen.
//   const L = lean({ see: .56 (the least angle between the wing and the look at it, radians), most: .70 (the furthest it leans) });   L(M, c, eye, dt) -> radians    M: his bones, rest pose to world; c: offset of his chest in it
// Only while one looks at him from behind his feet, as in the glide: standing, in a launch and from the front it is 0.
export const lean = (o = {}) => { const see = o.see ?? .56, most = o.most ?? .70; let now = 0;
  return (M, c, eye, dt) => { let x = eye[0]-M[c+4]*1.4-M[c+12], y = eye[1]-M[c+5]*1.4-M[c+13], z = eye[2]-M[c+6]*1.4-M[c+14]; const l = Math.sqrt(x*x+y*y+z*z) || 1; x /= l; y /= l; z /= l;
    const back = -(x*M[c+8]+y*M[c+9]+z*M[c+10]), feet = -(x*M[c+4]+y*M[c+5]+z*M[c+6]), w = feet < .25 ? 0 : feet > .75 ? 1 : (feet-.25)*2, a = see-Math.asin(back > 1 ? 1 : back < -1 ? -1 : back), t = w*(a < 0 ? 0 : a > most ? most : a);
    return now += (t-now)*(1-Math.exp(-7*Math.min(.1, dt || .1))); }; };
