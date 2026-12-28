// Where a hand, a forearm or a socket of the model is in the world, with a model or without one.
//   const L = await X.part('limbs');   L.at(name, out) -> true     a socket of that name if the model has one, else the joint of the bone of that name
//   L.edge(side 'L'|'R', a, b, more)   the line of a forearm: a = hand, b = `more` metres beyond the hand (a blade, a cane, a beam)
export default (W, X) => {
  const { H } = X, p = [0, 0, 0], q = [0, 0, 0], L = {};
  L.at = (name, o) => { if (X.socket(name, o)) return true; const i = X.bone(name), J = X.joints(name); if (!(i >= 0) || !J || !H.body) { o[0] = H.p[0]; o[1] = H.p[1]+1.1; o[2] = H.p[2]; return false; } const m = W.figures.matrices(H); for (let c = 0; c < 3; c++) o[c] = m[i+c]*J[0]+m[i+4+c]*J[1]+m[i+8+c]*J[2]+m[i+12+c]; return true; };
  L.edge = (side, a, b, more) => { L.at('hand'+side, a); L.at('fore'+side, p); let l = 0; for (let c = 0; c < 3; c++) { q[c] = a[c]-p[c]; l += q[c]*q[c]; } l = more/(Math.sqrt(l) || 1); for (let c = 0; c < 3; c++) b[c] = a[c]+q[c]*l; };
  return L;
};
