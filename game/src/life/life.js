// Everything that moves in the ward and is not a person he can fight: trams, and later boats, air traffic, crowds and signs.
// W.life.trams.nearest(p), W.life.stats. One renderer (draw.js) draws all of it.
import { createDraw, ANIM } from './draw.js';
import { createText } from './text.js';
import { createTrams } from './tram.js';
import { createBoats } from './boats.js';
import { createAir } from './air.js';
import { person } from './people.js';
export function createLife(W, load) {
  const text = createText(W.G), R = createDraw(W, text.tex), folk = R.add('people', [person(0), person(1), person(2), person(3)], { anim: ANIM.BODY }), trams = createTrams(W, R, text, folk), boats = createBoats(W, R, text, folk), air = createAir(W, R, text), parts = [trams, boats, air]; R.build();
  const life = { trams, boats, air, R, text, stats: R.stats, ms: 0 }; let last = 0, around = null; const cast = () => { for (const p of parts) p.depth?.(around); };
  life.update = dt => { const t = performance.now(); for (const p of parts) p.update(dt); trams.shine(); air.shine(); last = performance.now()-t; };
  life.drawDepth = (vp, at) => { around = at; R.depth(vp, cast); };
  life.draw = vp => { const t = performance.now(); R.begin(); R.look(vp); for (const p of parts) p.draw?.(); R.draw(vp); last += performance.now()-t; };
  life.glow = (vp, right, up) => { const t = performance.now(); for (const p of parts) p.glow?.(); R.drawGlow(vp, right, up); last += performance.now()-t; life.ms += (last-life.ms)*.05; };
  return life;
}
