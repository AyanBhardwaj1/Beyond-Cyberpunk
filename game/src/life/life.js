// Everything that moves in the ward and is not a person he can fight or talk to: trams, boats, air traffic, road traffic on the sky roads, the far crowd,
// signs, birds and cats. One renderer (draw.js) draws all of it. For other modules, always with ?.:
//   W.life.trams.nearest(p), .list, .run      W.life.air.list, .open(lane, on)      W.life.boats.list, .dark, .run      W.life.roads.cars, .run
//   W.life.crowd.take(p, r, fn), .give, .fill, .mood, .n      W.life.signs.say(text): a line on the news board over the Cut      W.life.stats, .ms
import { createDraw, ANIM } from './draw.js';
import { createText } from './text.js';
import { createTrams } from './tram.js';
import { createBoats } from './boats.js';
import { createAir } from './air.js';
import { createRoads } from './road.js';
import { createCrowd } from './crowd.js';
import { createCarts } from './carts.js';
import { createSigns } from './signs.js';
import { createSmall } from './small.js';
import { createMood } from './mood.js';
import { person } from './people.js';
export function createLife(W, load) {
  const text = createText(W.G), R = createDraw(W, text.tex), folk = R.add('people', [person(0), person(1), person(2), person(3)], { anim: ANIM.BODY });
  const trams = createTrams(W, R, text, folk), boats = createBoats(W, R, text, folk), air = createAir(W, R, text), roads = createRoads(W, R, text), crowd = createCrowd(W, R, folk), carts = createCarts(W, R, text, folk, crowd), signs = createSigns(W, R, text), small = createSmall(W, R), life = { trams, boats, air, roads, crowd, carts, signs, small, R, text, stats: R.stats, ms: 0 }, mood = life.mood = createMood(W, life), parts = [trams, boats, air, roads, crowd, carts, signs, small]; R.build();
  let last = 0, around = null; const cast = () => { for (const p of parts) p.depth?.(around); };
  life.update = dt => { const t = performance.now(); mood.update(dt); for (const p of parts) p.update(dt); trams.shine(); air.shine(); last = performance.now()-t; };
  life.drawDepth = (vp, at) => { around = at; R.depth(vp, cast); };
  life.draw = vp => { const t = performance.now(); R.begin(); R.look(vp); for (const p of parts) p.draw?.(); R.draw(vp); last += performance.now()-t; };
  life.glow = (vp, right, up) => { const t = performance.now(); for (const p of parts) p.glow?.(); R.drawGlow(vp, right, up); last += performance.now()-t; life.ms += (last-life.ms)*.05; };
  return life;
}
