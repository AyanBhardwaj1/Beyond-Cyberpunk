// The two moments the score is built round: he steps off a roof, and the last of them goes down.
// This file only decides when. What the band then does is in music.js (leap, caught, grounded, finish).
export function createDrama(W, M, mus) {
  const D = { leaps: 0, hops: 0, catches: 0, finishes: 0, drop: 0 }; let hop = null, fought = 0, downs = 0;
  const leap = drop => { D.drop = drop; hop = null; if (mus.leap()) { D.leaps++; return true; } return false; }, caught = () => { hop = null; if (mus.caught()) D.catches++; }; D.leap = leap; D.caught = caught;
  // will he come down on the next roof? Follows his arc through the world. A hop over an alley is not a leap, however deep the alley
  const lands = H => { const S = W.city.solid; if (!S?.ground) return false; let [x, y, z] = H.p, vy = H.v[1]; const y0 = y, d = .09; for (let i = 0; i < 24 && y > y0-9; i++) { vy -= (vy > 0 ? 20 : 26)*d; const n = y+vy*d; x += H.v[0]*d; z += H.v[2]*d; if (vy < 0 && i > 1 && S.ground(x, y+.7, z, y-n+.8)) return true; y = n; } return false; };
  // anybody of theirs left who is still in it?
  const alone = gone => { const H = W.hero; for (const a of W.actors) { if (a === gone || a.team !== 'choir' || a.dead || a.gone || a.hidden || (a.hp !== undefined && a.hp <= 0) || (a.alert ?? 0) < .5) continue; if (Math.hypot(a.p[0]-H.p[0], a.p[1]-H.p[1], a.p[2]-H.p[2]) < 70) return false; } return true; };
  const fell = e => { const a = e.actor ?? e.to; if (!a || a === W.hero || a.team === 'civ' || a.team === 'prop' || a === D.lastDown) return; D.lastDown = a; downs++; if ((fought > 4 || downs > 1) && fought > .5 && alone(a) && mus.finish()) D.finishes++; };
  D.on = { leap(e) { const H = W.hero; if (lands(H)) { hop = H.p[1]; D.hops++; } else leap(e.drop ?? 20); }, glide(e) { if (e.on ?? e === true) caught(); }, skim() { caught(); }, jump(e) { if (e.flap || e.launch > .3) caught(); }, land(e) { hop = null; mus.grounded(e.dive || e.slam || Math.abs(e.speed ?? 0) > 18); }, down: fell, takedown: fell, rescued() { mus.safe(false); },
    // she loses her place: the band drops. The crane only stops working: no blow, no drop, peace
    boss(e) { if (e.state !== 'done') return; if (e.id === 'cradle') { mus.cadence(); mus.safe(); } else if (mus.finish()) D.finishes++; } };
  D.update = (dt, G) => {
    const H = W.hero; if (!H || !G.playing) return; if (G.fight > .5 && G.foes > 0) fought += dt; else if (G.fight < .05) { fought = 0; downs = 0; }
    if (H.state === 'tether') caught(); if (H.grounded) { hop = null; mus.grounded(false); } else if (hop !== null && H.p[1] < hop-9 && !H.gliding) leap(20);                       // he missed it
  };
  return D;
}
