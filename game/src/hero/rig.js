// The Catch rig: light is fuel. Lumen, skimming past signs, draining a block, blackouts, rising air.
import { clamp } from '../engine/math.js';
import { T } from './tune.js';
export function createRig(W, H) {
  const R = { chain: 0, chainT: 0, thrust: 0, thrustT: 0, dark: [] }, L = T.lumen, again = [], hold = {}, from = [0, 0, 0], mid = [0, 0, 0]; let near = null, nearD = 9, slow = 0;
  H.lumen = L.start; H.chain = 0; H.draining = false;
  H.spend = n => { if (H.lumen < n) return false; H.lumen -= n; R.rest = .8; return true; };
  H.gain = n => { H.lumen = clamp(H.lumen+n, 0, L.max); };
  // ---- skimming: the closest moment of a pass is the moment it pays, so it lands on the "whoosh"
  let cx = 0, cy = 0, cz = 0, best = null, bestD = 9, wide = null, wideD = 9;
  const look = l => { if (l.kind === 'window' || l.charge < .12 || again[l.id] > W.time) return;
    const ax = from[0], ay = from[1], az = from[2], bx = cx-ax, by = cy-ay, bz = cz-az, m = bx*bx+by*by+bz*bz, k = m > 1e-6 ? clamp(((l.p[0]-ax)*bx+(l.p[1]-ay)*by+(l.p[2]-az)*bz)/m) : 1, d = Math.hypot(ax+bx*k-l.p[0], (ay+by*k-l.p[1])*.8, az+bz*k-l.p[2])-(l.reach ?? (l.kind === 'sign' ? .7 : 0));
    if (d < bestD) { bestD = d; best = l; } if (d < wideD) { wideD = d; wide = l; } };
  const pay = l => { const S = T.skim; R.chain = Math.min(S.chainMax, R.chainT > 0 ? R.chain+1 : 1); R.chainT = S.chain; again[l.id] = W.time+S.again; const close = clamp(1.25-nearD/S.r*.55, .5, 1), c = R.chain-1, gain = S.gain*close*(1+c*S.chainGain)*Math.min(1, l.charge*1.6); l.charge = Math.max(0, l.charge-S.take*close); H.gain(gain); H.chain = R.chain; if (H.speed < S.topSpeed) { R.thrust = S.thrust*close*(1+c*S.chainThrust)/S.over; R.thrustT = S.over; } H.flare = 1; W.emit('skim', { lamp: l, gain, chain: R.chain, p: H.p }); };
  R.skim = (dt, active) => {
    if (R.chainT > 0 && (R.chainT -= dt) <= 0) { R.chain = 0; H.chain = 0; }
    cx = H.p[0]; cy = H.p[1]+.9; cz = H.p[2]; best = wide = null; bestD = T.skim.r; wideD = T.skim.pullR;
    if (active && H.speed > T.skim.speed) { mid[0] = cx; mid[1] = cy; mid[2] = cz; W.city.eachLamp(mid, T.skim.pullR+2, look); if (near && best !== near) { pay(near); near = null; } if (best && best !== near) { near = best; nearD = bestD; } else if (near) { if (bestD > nearD || bestD < .9) { nearD = Math.min(nearD, bestD); pay(near); near = null; } else nearD = bestD; } } else near = null;
    from[0] = cx; from[1] = cy; from[2] = cz; R.pull = wide && wide !== near ? wide : null; R.pullD = wideD; H.near = near ?? wide; H.nearD = near ? nearD : wideD; };
  R.push = dt => { if (R.thrustT <= 0) return 0; R.thrustT -= dt; return R.thrust*dt; };            // metres per second to add this frame
  // ---- draining: the nearest lamps go first, a few at a time, so darkness spreads outwards from him
  const pick = [], active = new Set(), sorted = (a, b) => a.d-b.d; let block = null;
  const gather = l => { if (l.charge <= .02) return; const d = Math.hypot(l.p[0]-H.p[0], (l.p[1]-H.p[1])*.6, l.p[2]-H.p[2]); pick.push({ l, d }); };
  const list = () => { pick.length = 0; for (const l of block.lamps) gather(l); pick.sort(sorted); }, away = r => r ? Math.hypot(Math.max(r[0]-H.p[0], 0, H.p[0]-r[2]), Math.max(r[1]-H.p[2], 0, H.p[2]-r[3])) : 0;
  // The whole block he stands in goes, nearest lamps first, however far away they hang. Stepping over its border does not lose it; walking well into the next one, or finishing it, moves on.
  R.drain = (dt, on) => { H.draining = false; if (!on) { if (active.size) active.clear(); block = null; return; } if (!block) { block = W.city.blockAt(H.p); if (!block) return; R.gatherT = 0; }
    if ((R.gatherT -= dt) <= 0) { R.gatherT = .1; list(); const here = W.city.blockAt(H.p); if (here && here !== block && (!pick.length || away(block.rect) > 8)) { block = here; list(); } }
    const D = T.drain, all = block.lamps.length, many = Math.max(D.many, Math.ceil(all/(D.secs*D.rate))), each = D.gain/Math.max(6, all); let n = 0; for (const { l } of pick) { if (n >= many) break; if (l.charge <= .02) continue; n++; const t = Math.min(l.charge, D.rate*dt); l.charge -= t; H.gain(t*each); if (!active.has(l.id)) { active.add(l.id); W.emit('drain', { lamp: l }); } } H.draining = n > 0; };
  // ---- one place decides when a block has gone dark or come back, whoever caused it
  R.watch = dt => { if ((slow -= dt) > 0) return; slow = .12; for (const b of W.city.blocks) { if (R.dark[b.id] && b.id in hold && hold[b.id] > W.time) for (const l of b.lamps) if (l.charge > .05) l.charge = .05;
    if (!R.dark[b.id] && b.power < T.drain.dark) { R.dark[b.id] = true; hold[b.id] = W.time+T.drain.hold; W.emit('blackout', { block: b }); } else if (R.dark[b.id] && b.power > T.drain.light && !(hold[b.id] > W.time)) { R.dark[b.id] = false; W.emit('relight', { block: b }); } } };
  R.rest = 0; R.trickle = dt => { if (R.rest > 0) R.rest -= dt; else if (H.lumen < L.floor) H.lumen = Math.min(L.floor, H.lumen+L.trickle*dt); };
  // ---- rising air, if the city marks vents ({p, r, h, power} or plain points)
  R.lift = () => { const v = W.city.vents ?? W.city.points?.vents; if (!v) return 0; let up = 0; for (let i = 0; i < v.length; i++) { const c = v[i], p = c.p ?? c, r = c.r ?? T.vent.r, h = c.h ?? T.vent.h, y = H.p[1]-p[1]; if (y < -1 || y > h) continue; const d2 = (H.p[0]-p[0])**2+(H.p[2]-p[2])**2; if (d2 < r*r) up = Math.max(up, T.vent.up*(c.power ?? 1)*(1-(d2/(r*r))**2)*Math.min(1, (h-y)/6)); } return up; };      // metres per second
  return R;
}
