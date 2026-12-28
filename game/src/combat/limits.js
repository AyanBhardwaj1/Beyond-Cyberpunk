// No arm and no leg turns faster than an eye can follow. Key poses are mixed by hand positions, and a hand whose straight way leads close past the shoulder
// turns the whole arm over within one picture. So every blow is looked at once: outwards from the moment of contact, which stays exactly as it is, each upper
// and lower limb may turn by LIMIT per picture at most. Where the clip asks for more, the limb sets off earlier (before contact) or settles later (after it).
// The rest of the clip is not touched, and a blow with nothing to mend costs one look into a map.
import { Body } from '../body.js';
const IKN = 12;      // numbers per limb in the hand and foot targets of body.js, the weight first
const { sin, cos, acos, abs, sqrt, min, max } = Math, RATE = 120, LIMIT = 43*Math.PI/180*60/RATE, FALL = 14/60, Q = new Float32Array(8), O = new Float32Array(4), Y = new Float64Array(3);      // Y: sine and cosine of half the turn, and the share to mix, so that no number has to be wrapped up for a call
const angle = (a, i, b, j) => 2*acos(min(1, abs(a[i]*b[j]+a[i+1]*b[j+1]+a[i+2]*b[j+2]+a[i+3]*b[j+3])));
function mix(o, i, a, j, b, k) {
  const t = Y[2]; let d = a[j]*b[k]+a[j+1]*b[k+1]+a[j+2]*b[k+2]+a[j+3]*b[k+3], g = 1; if (d < 0) { d = -d; g = -1; } let p = 1-t, r = t; if (d < .9995) { const w = acos(d), s = 1/sin(w); p = sin(p*w)*s; r = sin(r*w)*s; } r *= g;
  const x = a[j]*p+b[k]*r, y = a[j+1]*p+b[k+1]*r, z = a[j+2]*p+b[k+2]*r, w = a[j+3]*p+b[k+3]*r, l = 1/sqrt(x*x+y*y+z*z+w*w); o[i] = x*l; o[i+1] = y*l; o[i+2] = z*l; o[i+3] = w*l;
}
// o = the turn about the upright axis in Y, then b
function turned(o, i, b, j) { const s = Y[0], c = Y[1], x = b[j], y = b[j+1], z = b[j+2], w = b[j+3]; o[i] = c*x+s*z; o[i+1] = c*y+s*w; o[i+2] = c*z-s*x; o[i+3] = c*w-s*y; }

export function createLimits(W, pose, phaseOf) {
  const known = new Map(), queue = []; let B = null, wait = 0;
  // one blow at its own speed: the way of every limb without the turn of the whole body, then the limit, from contact outwards
  function look(m) {
    const t = { w: m.windup, a: m.active, ph: null, limb: [null, null, null, null] }, def = W.figures?.defs?.halflight; if (!def) return t; known.set(m.style ? m.clip : m, t); if (!(m.windup > 0) || !(m.active > 0) || m.kind === 'guard' || m.name === 'shield') return t; B ??= new Body(def);
    const act = { move: m, wind: m.windup, left: 0, t: 0, near: undefined, hitAt: undefined }, hit = m.windup+(m.drop ? FALL : 0), at = Math.floor(hit*RATE), n = at+Math.ceil((m.active+(m.recover ?? 0))*RATE)+1, ph = new Float32Array(n), way = [0, 1, 2, 3].map(() => new Float32Array(n*8));
    for (let i = 0; i < n; i++) {
      const s = act.t = hit+(i-at)/RATE; act.left = i === at ? 0 : m.windup-s; if (m.drop) { act.left = .02; act.near = s >= m.windup ? max(0, hit-s) : undefined; if (i >= at) { act.hitAt = hit; act.left = hit-s; } }
      const p = ph[i] = phaseOf(act), yaw = pose(B, act, p, m.clip ?? m.name); B.evaluate(); Y[0] = sin(-yaw/2); Y[1] = cos(yaw/2); for (let l = 0; l < 4; l++) { const L = B.limb[l]; turned(way[l], i*8, B.wq, L.A*4); turned(way[l], i*8+4, B.wq, L.C*4); }
    }
    t.ph = ph; for (let l = 0; l < 4; l++) {
      const q = way[l], on = new Uint8Array(n); let any = false;
      for (const d of [-1, 1]) for (let i = at+d; i >= 0 && i < n; i += d) for (let b = 0; b < 8; b += 4) { const w = angle(q, (i-d)*8+b, q, i*8+b); if (w > LIMIT) { Y[2] = LIMIT/w; mix(q, i*8+b, q, (i-d)*8+b, q, i*8+b); on[i] = 1; any = true; } }
      if (any) t.limb[l] = { q, on };
    }
    if (!t.limb.some(Boolean)) t.ph = null; return t;
  }
  const of = m => { const t = known.get(m.style ? m.clip : m); return t && t.w === m.windup && t.a === m.active ? t : look(m); };
  const seen = m => m.style ? known.get(m.clip)?.w === m.windup : known.has(m), now = new Float64Array(2);      // the phase and the turn of the hips, for mend
  return { of, known, now,
    mend(b, p, act) {
      const t = of(act.move), P = t.ph; if (!P) return; const ph = now[0]; let i = 0, j = P.length-1; while (j-i > 1) { const c = (i+j) >> 1; if (P[c] <= ph) i = c; else j = c; } Y[0] = sin(now[1]/2); Y[1] = cos(now[1]/2); Y[2] = P[j] > P[i] ? max(0, min(1, (ph-P[i])/(P[j]-P[i]))) : 0;
      for (let l = 0; l < 4; l++) {
        const T = t.limb[act.mirror ? l^1 : l]; if (!T || !(T.on[i] || T.on[j])) continue; const L = b.limb[l], A = L.A, C = L.C;
        for (let c = 0; c < 8; c += 4) { mix(Q, c, T.q, i*8+c, T.q, j*8+c); if (act.mirror) { Q[c+1] = -Q[c+1]; Q[c+2] = -Q[c+2]; } }
        turned(O, 0, Q, 0); b.local(p.q, A, b.parent[A], O); b.wq.set(O, A*4); turned(O, 0, Q, 4); b.local(p.q, C, A, O); b.wq.set(O, C*4); p.ik[L.li*IKN] = 0; b.stale = true;
      }
    },
    // the blows nobody has struck yet, one now and then, so that none has to be looked at in the middle of a fight
    warm(moves, busy) { if (busy || --wait > 0 || !W.figures?.defs) return; wait = 6; if (!queue.length) { for (const k in moves) if (!seen(moves[k])) queue.push(moves[k]); if (!queue.length) { wait = 120; return; } } const m = queue.pop(); if (!seen(m)) look(m); },
  };
}
