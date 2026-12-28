// Which machines are about by themselves when no mission is on: never where he stands, never two kinds at once, and only what he has had a chance to learn.
//   a pair of Wardens over a roof after two fights won, a Mule in a yard after four, a Needle over the streets after six. The story brings them in earlier: whatever he has met there may be about
const PLANS = [
  { kind: 'warden', after: 2, near: 48, far: 130, gone: 170, at: [[37.9, 31.8, 47.7], [55.4, 35.4, 89.2], [131, 18, -174.4]] },
  { kind: 'mule', after: 4, near: 45, far: 120, gone: 150, at: [[-91, 14, 164], [89, 7, 44], [-71, 7, 19], [24, 0, -151], [29, 14, 139], [-76, 0, -161], [84, 0, -161], [-141, 0, -126]] },
  { kind: 'needle', after: 6, near: 45, far: 120, gone: 160, at: [[37.9, 31.8, 47.7], [55.4, 35.4, 89.2], [131, 18, -174.4], [89, 15, 84], [-71, 7, 19], [84, 0, -161]] },
];
export function createRoam(X, F) {
  const { W } = X; let wait = 6, out = null, plan = null, last = '';
  const far = p => { const H = W.hero.p; return Math.hypot(p[0]-H[0], p[2]-H[2]); }, S = () => W.story;
  const may = q => F.here(q.kind) && ((W.ai.enc?.won ?? 0) >= q.after || !!S()?.met?.(q.kind)) && !S()?.now && (!S()?.on || !S().met || S().met(q.kind));
  return { get out() { return out; }, get kind() { return plan?.kind ?? ''; }, plans: PLANS, soon() { if (!out?.some(a => !a.gone)) out = null; wait = Math.min(wait, 2); }, update(dt) {
    if ((wait -= dt) > 0) return; wait = 2; if (out) { const left = out.filter(a => !a.gone); if (!left.length) { out = null; wait = 120; } else if (S()?.now || left.every(a => far(a.p) > plan.gone)) { for (const a of left) if (a.dead || !(a.alert > .5) || S()?.now) F.remove(a); } return; }
    if (F.list.length || W.combat.engaged) return; const open = PLANS.filter(may); if (!open.length) return; plan = open.length > 1 ? open.filter(q => q.kind !== last)[Math.floor(X.rand()*(open.length-1)) % open.length] ?? open[0] : open[0];
    const spots = plan.at.map(p => [p, far(p)]).filter(q => q[1] > plan.near && q[1] < plan.far); if (!spots.length) return; const c = spots[Math.floor(X.rand()*spots.length)][0], y = W.city.solid.ground(c[0], c[1]+6, c[2], 40)?.p[1] ?? c[1]; last = plan.kind; out = [];
    if (plan.kind === 'warden') for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, route = [[c[0]+s*7, y, c[2]-5], [c[0]+s*3, y, c[2]+8], [c[0]-s*9, y, c[2]+4], [c[0]-s*4, y, c[2]-9]], a = F.spawn('warden', [route[0][0], y+6, route[0][2]], { calm: true, route }); if (a) out.push(a); }
    else { const a = F.spawn(plan.kind, [c[0], y, c[2]], { calm: true, yaw: X.rand()*6.283 }); if (a) out.push(a); } } };
}
