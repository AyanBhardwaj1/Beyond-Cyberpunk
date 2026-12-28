// The ward from above, north up, drawn once: water, streets, bridges and roofs, the higher the lighter. The board and the radar each keep one of their own size.
//   plan(W, n, tone) -> a canvas n pixels wide that covers extent(W)      tone: { water, street, bridge, low: [r, g, b], high: [r, g, b], edge }
// what the picture covers: as far as he can go. W.city.reach is set by src/world/rim.js; without it the ward ends at its bounds
export const extent = W => W.city.reach ?? W.city.bounds;
export const DEEP = { water: '#030d11', street: '#0b232a', bridge: '#15363e', low: [19, 49, 57], high: [43, 76, 83] };
// for a picture of a few centimetres: the streets are the light part, because they are what one follows, and the roofs are shapes between them
export const CLEAR = { water: '#061d2c', ripple: 'rgba(130,190,215,.16)', street: '#2f5a60', bridge: '#477a7c', low: [10, 32, 38], high: [25, 62, 69], edge: 'rgba(3,14,18,.85)' };
export function plan(W, n, tone = DEEP) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), [x0, z0, x1] = extent(W), k = n/(x1-x0), big = b => b.h[0]*b.h[2] > 1.5, all = W.city.solid.boxes;
  const put = (b, fill) => { g.save(); g.translate((b.c[0]-x0)*k, (b.c[2]-z0)*k); g.rotate(-(b.yaw || 0)); g.fillStyle = fill; g.fillRect(-b.h[0]*k, -b.h[2]*k, b.h[0]*2*k, b.h[2]*2*k); if (tone.edge && b.kind === 'building') { g.strokeStyle = tone.edge; g.lineWidth = .5*k; g.strokeRect(-b.h[0]*k, -b.h[2]*k, b.h[0]*2*k, b.h[2]*2*k); } g.restore(); };
  g.fillStyle = tone.water; g.fillRect(0, 0, n, n); if (tone.ripple) { g.fillStyle = tone.ripple; for (let y = 0, i = 0; y < n; y += 3.4*k, i++) for (let x = (i%3)*4*k; x < n; x += 12*k) g.fillRect(x, y, 6*k, .8*k); } for (const kind of ['water', 'street', 'bridge']) for (const b of all) if (b.kind === kind && big(b)) if (!(tone.ripple && kind === 'water')) put(b, tone[kind]);
  for (const b of all.filter(b => b.kind === 'building' && big(b)).sort((a, b) => a.c[1]+a.h[1]-b.c[1]-b.h[1])) { const t = Math.min(1, Math.max(0, (b.c[1]+b.h[1]-6)/46)); put(b, `rgb(${tone.low.map((v, i) => v+t*(tone.high[i]-v) | 0)})`); }
  return c;
}
