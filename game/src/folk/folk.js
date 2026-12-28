// The people of the ward. createFolk(W, load) -> { update(dt), draw(vp), glow(vp, right, up), drawDepth(vp), people, around, fear, busker, stats }
//   people   everybody who is alive around the hero: { p, name, role, f, .. }. They are not in W.actors: they cannot be hit, and nobody has to step around them but themselves
//   around   how many are within 30 m of the hero        fear 0..1        busker { p, on } | null
//   events   crowd { kind: 'gasp' | 'cheer' | 'scatter' | 'thank', p, n }, each at most four times a second
// Parts: draw.js one draw for everybody, clips.js what bodies do, figure.js one person as numbers, looks.js clothes, streets.js where they walk, places.js what is where, lives.js what they do, talk.js what they say.
import { createDraw, GLOW } from './draw.js';
import { createBake, CLIPS, LAYERS } from './clips.js';
import { createStage } from './figure.js';
import { createLooks, SLOTS } from './looks.js';
import { createStreets } from './streets.js';
import { createLives } from './lives.js';
import { market, around, square, cart } from './places.js';
import { createTalk } from './talk.js';
import { PEOPLE } from './words.js';
const hypot = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot is many times slower
const NEAR = 18, MAXNEAR = 26, DRAW = 96, { sin, cos } = Math;
const joint = (K, bone, o) => K.joints[K.bones.indexOf(bone)].map((v, i) => v+o[i]);
async function kitOf(W, load, R) {      // the crowd kit if it is there, else the one civilian
  const T = await load.json('./assets/folk/things.json'), tb = await load.bin('./assets/folk/things.bin', T.bytes), things = {}; for (const k in T.things) things[k] = T.things[k].map(r => R.mesh(tb.verts, tb.index, r));
  let K = null, b = null; try { K = await load.json('./assets/cast/kit.json'); b = await load.bin('./assets/cast/'+K.file, K.bytes); } catch { K = null; }
  if (K) { const pieces = {}; for (const k in K.parts) pieces[k] = [R.mesh(b.verts, b.index, K.parts[k].near), R.mesh(b.verts, b.index, K.parts[k].far)]; return { ...K, pieces, things, rod: { L: joint(K, 'handL', K.rod.L), R: joint(K, 'handR', K.rod.R) } }; }
  const C = W.figures.defs.civilian, e = (await load.json('./assets/cast/cast.json')).people.civilian; b = await load.bin('./assets/cast/civilian.bin', e.bytes); const map = C.palette.map(m => { const n = String(m.tint ?? m.name).replace(/\s/g, ''), i = SLOTS.indexOf(n === 'eyeswhite' || n === 'white' ? 'eyewhite' : n === 'eye' ? 'iris' : n); return i < 0 ? 2 : i; });
  return { bones: C.bones, parents: C.parents, joints: C.joints, height: C.height, pieces: { civilian: [R.mesh(b.verts, b.index, [0, b.nv, 0, b.index.length], { mat: map })] }, parts: {}, things, builds: null, rod: { L: [.470, .925, .030], R: [-.470, .925, .030] } };
}
export async function createFolk(W, load) {
  const R = createDraw(W), kit = await kitOf(W, load, R); R.build(); const bake = createBake(W.figures.Body, { ...kit }, kit.builds), stage = createStage(W, R, bake, kit), looks = createLooks(kit), streets = createStreets(W), M = market(), rest = around(W, streets), H = W.hero;
  // ---- which places are awake
  const all = [{ p: M.p, place: M }, ...rest.all], active = [], X = { stage, looks, streets, active, look: id => id ? PEOPLE[id]?.look : null, hidden: p => W.ai.civs?.hidden?.(p) ?? false, fighters: () => W.ai.ring?.list ?? [] }; let look = 0;
  const make = e => { try { e.place = e.cart ? cart(e.cart) : square(e.post, W.ai.nav, W.city.solid); if (e.post) e.place.arrive = e.fresh; } catch { e.place = null; } return e.place; };
  X.near = (p, reach, open, close) => { for (let k = 0; k < 60; k++) { const e = all[look = (look+1)%all.length]; if (e.place === null) continue; const d = hypot(e.p[0]-p[0], e.p[1]-p[1], e.p[2]-p[2])-(e.place?.r ?? 0); if (d < reach-8) { if (e.place?.on || X.mood === 'empty' || !W.ai.nav.has(e.p) || active.length > 60) continue; if (!e.post && !e.place && dim.size && dim.has(e.block ??= W.city.blockAt(e.p)?.id ?? -1)) continue; if (e.place === undefined && !(e.post || e.cart ? make(e) : rest.make(e))) continue; active.push(e.place); open(e.place); lit(e.place); } else if (d > reach+6 && e.place?.on) { close(e.place); active.splice(active.indexOf(e.place), 1); } } };
  // blocks that the Choir holds are nearly empty; where a post has been cleared the neighbours come out for good (W.world.posts, by the open world)
  const posts = new Map(), dim = new Set(); let postT = 0; X.held = (x, z) => { if (!dim.size) return false; at[0] = x; at[2] = z; const b = W.city.blockAt(at); return !!b && dim.has(b.id); }; const at = [0, 0, 0];
  let carts = 0; const watch = () => { const S = W.life?.carts?.stalls; if (S) for (; carts < S.length; carts++) { const s = S[carts], p = [s.x, s.y, s.z]; streets.occupy(p, 1.6); all.push({ p, cart: s, place: undefined }); }
    for (const o of W.world?.posts?.list ?? []) { const was = posts.get(o.id); if (was === !!o.open) continue; posts.set(o.id, !!o.open); for (const b of o.site?.blocks ?? []) o.open ? dim.delete(b) : dim.add(b); if (o.open) all.push({ p: [...o.p], post: o, place: undefined, fresh: was === false }); else for (const e of all) if (!e.post && !e.place) e.block ??= W.city.blockAt(e.p)?.id ?? -1; } };
  // things that stand by themselves
  const thing = (t, seed) => { const L = looks.make('any', seed); return { size: 1, ...t, colours: L.colours, seed: (seed*.37)%1, wet: .3, fade: 1, light: stage.make(L).light, shade: { table: .5, brazier: .42, stool: .26 }[t.thing] ?? 0 }; }, lit = P => { P.stand ??= P.things.map((t, i) => thing(t, Math.abs(Math.floor(P.p[0]*31+P.p[2]*17))+i)); for (const s of P.stand) stage.relight(s); };
  X.thing = (name, p) => { const s = thing({ thing: name, p, yaw: 1, size: name === 'ladle' ? 1.6 : 1.2, lost: true }, 5); if (name === 'kiteling') s.colours.set([.42, .36, .06], 24); return s; };
  const homes = {}; for (const f of M.folk) if (f.name) homes[f.name] = f.p; for (const id in PEOPLE) if (PEOPLE[id].at) homes[id] = rest.named(id, PEOPLE[id].at); X.home = id => homes[id] ?? null;
  // one event for everybody who does the same in the same quarter of a second
  const mood = {}; let moodT = 0; X.crowd = (kind, p) => { (mood[kind] ??= { kind, p: [...p], n: 0 }).n++; };
  const V = createLives(W, X), K = createTalk(W, V, X), stats = { ms: 0, pose: 0, people: 0, seen: 0, near: 0 }, F = { people: V.list, around: 0, fear: 0, busy: '', busker: null, host: true, stats, lives: V, talk: K, streets, bake, looks, places: active, market: M, loose: { stand: K.loose }, R, lab: { stage, looks, kit, thing, all } }, tune = { p: null, on: false };
  // the clips everybody needs are ready before the first frame, the others follow one a frame, so that nobody has to wait for them later
  const kids = new Set(['child', 'small_child']), KID = ['walk', 'skip', 'stand', 'flee', 'cower', 'reach', 'wave', 'cheer', 'gasp', 'talk', 'listen', 'dance', 'recoil', 'hug'], builds = Object.keys(kit.builds ?? { average: 1 }), first = ['stand', 'sit', 'walk', 'amble', 'pockets', 'folded', 'talk', 'listen'], warm = []; for (const b of builds) { for (const c of kids.has(b) ? ['walk', 'stand'] : first) bake.get(b, c); }
  for (const c of [...Object.keys(CLIPS), ...Object.keys(LAYERS)]) for (const b of builds) if (!kids.has(b) || KID.includes(c)) warm.push([b, c]);
  // most of the baking is done behind the title, a few milliseconds at a time; whatever is left goes on during play, one clip a frame
  const idle = () => { if (W.state === 'play' || !warm.length) return; const t0 = performance.now(); do bake.get(...warm.pop()); while (warm.length && performance.now()-t0 < 4); setTimeout(idle, 24); }; if (globalThis.setTimeout) setTimeout(idle, 400);
  F.update = dt => {
    const t0 = performance.now(), had = bake.made; if ((postT -= dt) <= 0) { postT = .5; watch(); } { const now = W.story?.now, id = now?.id; V.setMood(id === 'home' ? (now.stage ?? 0) < 2 ? 'empty' : 'lamps' : id === 'nine' ? 'lamps' : ''); } streets.grow(H.p, streets.count < 700 ? 60 : 16); V.update(dt); K.update(dt); while (warm.length && bake.made === had) bake.get(...warm.pop()); if ((moodT -= dt) <= 0) { moodT = .25; for (const k in mood) if (mood[k]) { W.emit('crowd', mood[k]); mood[k] = null; } }
    F.around = V.around; F.fear = V.fear; F.busy = K.busy(); const b = M.busker.is; if (M.on && b && !b.dead) { tune.p = b.p; tune.on = b.act?.c === 'play' && b.scare <= 0; F.busker = tune; } else F.busker = null; const ms = performance.now()-t0; stats.ms += (ms-stats.ms)*.05; stats.worst = Math.max(ms, (stats.worst ?? 0)*.995); stats.people = V.list.length;
  };
  // ---- pictures
  const order = [], smoke = (kind, p, t) => {
    if (kind === 'fire') { R.glow(GLOW.FLAME, p[0], p[1]+.50, p[2], .20, 0, 0, 0, 1.9, .95, .36, .3); R.glow(GLOW.HALO, p[0], p[1]+.65, p[2], .9, 0, 0, 0, .26, .12, .04); R.glow(GLOW.POOL, p[0], p[1]+.02, p[2], 1.9, 0, 0, 0, .10, .048, .016); return; }
    for (let i = 0; i < 4; i++) { const a = (t*.33+i*.25)%1, s = sin(i*2.4+t*.4)*.10; R.glow(GLOW.STEAM, p[0]+s+a*.15, p[1]+(kind === 'wok' ? .85 : 1.12)+a*1.15, p[2]+s*.7, .16+a*.36, 0, 0, 0, .10, .085, .066, a); } if (kind === 'wok') R.glow(GLOW.HALO, p[0], p[1]+.62, p[2]+.2, .55, 0, 0, 0, .22, .10, .03);
  };
  const Q = [0, 0, 0], hand = (r, s) => { const m = s === 'L' ? r.f.palmL : r.f.palmR, c = cos(r.f.yaw)*r.f.size, n = sin(r.f.yaw)*r.f.size; Q[0] = r.p[0]+m[0]*c+m[2]*n; Q[1] = r.p[1]+m[1]*r.f.size; Q[2] = r.p[2]-m[0]*n+m[2]*c; return Q; };
  const beam = r => { const p = hand(r, 'L'), x = sin(r.f.yaw), z = cos(r.f.yaw), px = p[0]+x*.12, py = p[1], pz = p[2]+z*.12; R.glow(GLOW.BEAM, px, py, pz, .75, px+x*3.6, r.p[1]+.05, pz+z*3.6, .10, .11, .12); R.glow(GLOW.HALO, px, py, pz, .30, 0, 0, 0, .55, .60, .66); R.glow(GLOW.POOL, px+x*3.0, r.p[1]+.03, pz+z*3.0, 1.15, 0, 0, 0, .15, .16, .17); };
  // a lamp held up, not a torch pointed at the ground: when they come out for him
  const lamp = r => { const p = hand(r, 'L'); R.glow(GLOW.HALO, p[0], p[1]+.03, p[2], .50, 0, 0, 0, .80, .48, .20); R.glow(GLOW.POOL, p[0], r.p[1]+.03, p[2], 1.5, 0, 0, 0, .15, .088, .036); };
  F.draw = vp => {
    const t0 = performance.now(), c = W.cam.p, zoom = 1.05/W.cam.fov; R.begin(); R.look(vp); let row = 0, near = 0, casts = 0; order.length = 0;
    for (const r of V.list) { const d = hypot(r.p[0]-c[0], r.p[1]-c[1], r.p[2]-c[2]); if (!r.f.clip || d > DRAW*1.3 || r.f.fade <= 0 || !R.sees(r.p[0], r.p[1]+.9, r.p[2], 1.5)) continue; r.cam = d; order.push(r); } order.sort((a, b) => a.cam-b.cam);
    for (const r of order) { if (row >= 176) break; const lod = r.cam > NEAR*zoom || near >= MAXNEAR ? 1 : 0; if (!lod) near++; const cast = casts < 24 && r.far < 28; if (cast) casts++; stage.put(r.f, row++, lod, cast); const h = r.f.hold; if (h.L === 'torch' && r.f.layer.L?.w > .5) { if (V.mood === 'lamps') lamp(r); else beam(r); } if (h.R === 'phone' && r.cam < 40) { const p = hand(r, 'R'); R.glow(GLOW.HALO, p[0], p[1]+.05, p[2], .22, 0, 0, 0, .05, .075, .10); } }
    if (F.loose.stand.length) { const s = F.loose.stand[0], k = .75+.25*sin(W.time*3); if (hypot(s.p[0]-c[0], s.p[1]-c[1], s.p[2]-c[2]) < 90) R.glow(GLOW.HALO, s.p[0], s.p[1]+.3, s.p[2], .8, 0, 0, 0, .5*k, .3*k, .08*k); }
    for (const P of [F.loose, ...active]) for (const s of P.stand ?? []) { const d = hypot(s.p[0]-c[0], s.p[1]-c[1], s.p[2]-c[2]); if (d > 70 || row >= 255 || !R.sees(s.p[0], s.p[1]+.6, s.p[2], 1.6)) continue; if ((W.frame+row)%240 === 0) stage.relight(s); stage.fadeLight(s.light, W.dt || .016); stage.stand(s, row++, d > 26 ? 2 : d > 11 ? 1 : 0); if (s.smoke && d < 55) smoke(s.smoke, s.p, W.time); }
    R.send(); R.draw(vp); Object.assign(stats, R.stats); stats.seen = order.length; stats.near = near; stats.shadow = R.casting; stats.pose += (performance.now()-t0-stats.pose)*.05;
  };
  F.glow = (vp, right, up) => { R.drawGlow(vp, right, up); stats.draws = R.stats.draws; stats.glows = R.stats.glows; }; F.drawDepth = vp => R.depth(vp); return F;
}
