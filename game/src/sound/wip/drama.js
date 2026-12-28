// The two moments the score is built round: he steps off a roof, and the last of them goes down.
// This file only decides when. What the band then does is in music.js (leap, caught, grounded, finish).
import { clamp } from '../../engine/math.js';
const DEEP = 14;                                                                  // metres of air under him that make a jump a leap
export function createDrama(W, M, mus) {
  const D = { leaps: 0, catches: 0, finishes: 0, known: false, drop: 0 }; let stood = true, y0 = 0, since = 9, probe = 0, fought = 0, downs = 0;
  const leap = drop => { D.drop = drop; if (mus.leap()) { D.leaps++; return true; } return false; }, caught = () => { if (mus.caught()) D.catches++; }; D.leap = leap; D.caught = caught;
  // anybody of theirs left who is still in it?
  const alone = gone => { const H = W.hero; for (const a of W.actors) { if (a === gone || a.team !== 'choir' || a.dead || a.gone || a.hidden || (a.hp !== undefined && a.hp <= 0) || (a.alert ?? 0) < .5) continue; if (Math.hypot(a.p[0]-H.p[0], a.p[1]-H.p[1], a.p[2]-H.p[2]) < 70) return false; } return true; };
  const fell = e => { const a = e.actor ?? e.to; if (!a || a === W.hero || a.team === 'civ' || a.team === 'prop' || a === D.lastDown) return; D.lastDown = a; downs++; if ((fought > 4 || downs > 1) && fought > .5 && alone(a) && mus.finish()) D.finishes++; };
  D.on = { leap(e) { D.known = true; since = 9; leap(e.drop ?? DEEP); }, glide(e) { if (e.on ?? e === true) caught(); }, skim() { caught(); }, jump(e) { if (e.flap || e.launch > .3) caught(); }, land(e) { mus.grounded(e.dive || e.slam || Math.abs(e.speed ?? 0) > 18); }, down: fell, takedown: fell };
  D.update = (dt, G) => {
    const H = W.hero; if (!H || !G.playing) return; if (G.fight > .5 && G.foes > 0) fought += dt; else if (G.fight < .05) { fought = 0; downs = 0; }
    if (H.state === 'tether') caught(); if (H.grounded) { if (!stood) mus.grounded(false); stood = true; y0 = H.p[1]; return; }
    if (D.known) { stood = false; return; }                                       // the hero module says it itself, at the exact frame
    if (stood) { stood = false; since = 0; probe = 0; } since += dt; if (since > 1.4 || G.dead || H.act?.ride || H.state === 'wall' || H.state === 'ledge' || H.state === 'perch' || (probe -= dt) > 0) return; probe = .08;
    const x = H.p[0]+H.v[0]*.25, z = H.p[2]+H.v[2]*.25, g = W.city.solid?.ground?.(x, Math.min(H.p[1], y0)+.5, z, 60), d = g ? y0-g.p[1] : y0 > DEEP ? 60 : 0; if (d >= DEEP) { since = 9; leap(d); }
  };
  return D;
}
