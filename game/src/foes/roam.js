// Which machines are about by themselves when no mission is on: a pair of Wardens over a roof once he can hold his own, never near where he stands.
export function createRoam(X, F) {
  const { W } = X; let wait = 6, won = 0, pair = null; W.on('encounter', e => { if (e?.state === 'done') won++; });
  const free = kind => { const S = W.story; return !S?.now && (!S?.on || !S.met || S.met(kind)); };
  const far = p => { const H = W.hero.p; return Math.hypot(p[0]-H[0], p[2]-H[2]); };
  return { get pair() { return pair; }, update(dt) {
    if ((wait -= dt) > 0) return; wait = 2; if (pair) { const left = pair.filter(a => !a.gone); if (!left.length) { pair = null; wait = 150; } else if (W.story?.now || left.every(a => far(a.p) > 170)) { for (const a of left) if (!(a.alert > .5)) F.remove(a); } return; }
    if (won+(W.ai.enc?.won ?? 0) < 2 && !W.story?.met?.('warden') || !free('warden') || F.list.length || W.combat.engaged) return;
    const spots = ROOFS.map(p => [p, far(p)]).filter(q => q[1] > 48 && q[1] < 130).sort((a, b) => a[1]-b[1]); if (!spots.length) return; const c = spots[0][0], y = W.city.solid.ground(c[0], c[1]+12, c[2], 40)?.p[1] ?? c[1]; pair = [];
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, route = [[c[0]+s*7, y, c[2]-5], [c[0]+s*3, y, c[2]+8], [c[0]-s*9, y, c[2]+4], [c[0]-s*4, y, c[2]-9]], a = F.spawn('warden', [route[0][0], y+6, route[0][2]], { calm: true, route }); if (a) pair.push(a); } } };
}
const ROOFS = [[37.9, 31.8, 47.7], [55.4, 35.4, 89.2], [131, 18, -174.4]];
