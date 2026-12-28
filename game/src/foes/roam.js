// Which machines are about by themselves when no mission is on: never where he stands, never two kinds at once, and only what he has had a chance to learn.
//   a pair of Wardens over a roof after two fights won, a Mule in a yard after four, a Needle over the streets after six. The story brings them in earlier: whatever he has met there may be about
const PLANS = [
  { kind: 'warden', after: 2, near: 48, far: 130, gone: 170, at: [[37.9, 35.2, 47.7], [158, 23, -129], [32, 24, -31], [109, 22.8, -38], [-38, 20.2, -31], [-59, 34.8, 116], [-66, 12.4, -73]] },
  { kind: 'mule', after: 4, near: 45, far: 120, gone: 150, at: [[-91, 14, 164], [89, 7, 44], [-71, 7, 19], [24, 0, -151], [29, 14, 139], [-76, 0, -161], [84, 0, -161], [-141, 0, -126]] },
  { kind: 'needle', after: 6, near: 45, far: 120, gone: 160, at: [[37.9, 35.2, 47.7], [55.4, 43.1, 89.2], [158, 23, -129], [109, 22.8, -38], [-94, 30.8, -31], [89, 14.5, 84], [-71, 7, 19], [84, 0, -161]] },
];
// The city keeps growing, so a place is only a wish: of all floors above and below that point, the open one nearest to the height that was meant. Null when a house or a road has taken it
export function standing(solid, c, room = 7, wide = 2.6) {
  let best = null, gap = 1e9, y = 200; const p = [0, 0, 0], up = [0, 1, 0];
  const free = (x, py, z) => { let ok = true; solid.near(x, z, .1, b => { if (b.off || b.kind === 'water') return; const dx = x-b.c[0], dz = z-b.c[2]; if (Math.abs(dx*b.cos-dz*b.sin) < b.h[0] && Math.abs(dx*b.sin+dz*b.cos) < b.h[2] && Math.abs(py-b.c[1]) < b.h[1]) ok = false; }); return ok; };
  for (let i = 0; i < 14; i++) { const g = solid.ground(c[0], y, c[2], y+20); if (!g) break; const h = g.p[1]; y = h-.05; const d = Math.abs(h-c[1]); if (d >= gap || d > 14 || g.box.kind === 'water' || g.box.kind === 'canopy' || !free(c[0], h+.7, c[2])) continue; p[0] = c[0]; p[1] = h+.3; p[2] = c[2]; if (solid.ray(p, up, room)) continue;
    let flat = true; for (let k = 0; k < 6 && flat; k++) { const w = k*Math.PI/3, x = c[0]+Math.sin(w)*wide, z = c[2]+Math.cos(w)*wide, e = solid.ground(x, h+1.2, z, 2.4); flat = !!e && Math.abs(e.p[1]-h) < 1 && free(x, h+1.4, z); } if (flat) { best = h; gap = d; } }
  return best;
}
export function createRoam(X, F) {
  const { W } = X; let wait = 6, out = null, plan = null, last = '';
  const far = p => { const H = W.hero.p; return Math.hypot(p[0]-H[0], p[2]-H[2]); }, S = () => W.story, S0 = () => W.city.solid;
  const may = q => F.here(q.kind) && ((W.ai.enc?.won ?? 0) >= q.after || !!S()?.met?.(q.kind)) && !S()?.now && (!S()?.on || !S().met || S().met(q.kind));
  return { get out() { return out; }, get kind() { return plan?.kind ?? ''; }, plans: PLANS, soon() { if (!out?.some(a => !a.gone)) out = null; wait = Math.min(wait, 2); }, update(dt) {
    if ((wait -= dt) > 0) return; wait = 2; if (out) { const left = out.filter(a => !a.gone); if (!left.length) { out = null; wait = 120; } else if (S()?.now || left.every(a => far(a.p) > plan.gone)) { for (const a of left) if (a.dead || !(a.alert > .5) || S()?.now) F.remove(a); } return; }
    if (F.list.length || W.combat.engaged) return; const open = PLANS.filter(may); if (!open.length) return; plan = open.length > 1 ? open.filter(q => q.kind !== last)[Math.floor(X.rand()*(open.length-1)) % open.length] ?? open[0] : open[0];
    const spots = plan.at.map(p => [p, far(p)]).filter(q => q[1] > plan.near && q[1] < plan.far); if (!spots.length) return; const c = spots[Math.floor(X.rand()*spots.length)][0], y = standing(S0(), c); if (y === null) return; last = plan.kind; out = [];
    if (plan.kind === 'warden') { const round = (s, k) => [[c[0]+s*7*k, y, c[2]-5*k], [c[0]+s*3*k, y, c[2]+8*k], [c[0]-s*9*k, y, c[2]+4*k], [c[0]-s*4*k, y, c[2]-9*k]], open = r => r.every((p, i) => { const n = r[(i+1)%4]; for (const h of [3, 6]) if (!S0().clear([c[0], y+h, c[2]], [p[0], y+h, p[2]]) || !S0().clear([p[0], y+h, p[2]], [n[0], y+h, n[2]])) return false; return true; });
      for (const s of [-1, 1]) { const k = [1, .7, .45].find(k => open(round(s, k))); if (!k) continue; const route = round(s, k), a = F.spawn('warden', [route[0][0], y+6, route[0][2]], { calm: true, route }); if (a) out.push(a); } if (!out.length) { out = null; return; } }
    else { const a = F.spawn(plan.kind, [c[0], y, c[2]], { calm: true, yaw: X.rand()*6.283 }); if (a) out.push(a); } } };
}
