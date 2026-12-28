// A boss of src/foes as a thing of the story: it lives on from one checkpoint to the next, and is made again at the right phase after a retry.
//   const B = boss(M, 'cradle', p, phase, fresh)   the boss itself, or null when the ward has none. Call it from a stage's set
//   aim(M, text, () => point)                      a goal whose mark follows something that moves. Returns a function that lets go of it
export function boss(M, kind, p, phase, fresh) {
  if (!fresh) M.forget('boss');
  const make = () => { const B = M.W.foes?.[kind]?.(p, { phase }) ?? null, b = { B, gone: false, remove() { if (b.gone) return; b.gone = true; if (!B) return; if (B.done && kind === 'cradle') M.cast.linger(p, 170, B.stop); else B.stop(); } }; return b; };
  let b = M.who('boss', make); if (b.B && (b.B.lost || b.B.phase < phase)) { M.forget('boss'); b = M.who('boss', make); } return b.B;
}
export function aim(M, text, at) { const p = [...(at() ?? M.H.p)]; let on = true; M.goal(text, p); M.guard(() => { const q = on && at(); if (q) { p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; } }); return () => { on = false; }; }
