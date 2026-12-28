// The people of the ward. createFolk(W, load) -> { update(dt), prepare(cam), draw(vp), glow(vp, right, up), drawDepth(vp), people, around, fear, busker, stats }
//   people   everybody who is alive around the hero: { p, name, role, f, .. }. They are not in W.actors: they cannot be hit, and nobody has to step around them but themselves
//   around   how many are within 30 m of the hero        fear 0..1        busker { p, on } | null
//   events   crowd { kind: 'gasp' | 'cheer' | 'scatter' | 'thank', p, n }, each at most four times a second
// Parts: draw.js one draw for everybody, clips.js what bodies do, figure.js one person as numbers, looks.js clothes, streets.js where they walk, places.js what is where, lives.js what they do, talk.js what they say.
import { createDraw, GLOW, LIVE, TURNS, BLOCK } from './draw.js';
import { createBake, CLIPS, LAYERS } from './clips.js';
import { createStage, O } from './figure.js';
import { createLooks, SLOTS } from './looks.js';
import { createStreets } from './streets.js';
import { createLives } from './lives.js';
import { market, around, square, cart, fit } from './places.js';
import { createTalk } from './talk.js';
import { PEOPLE } from './words.js';
const hypot = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot is many times slower
const DRAW = 96, { sin, cos } = Math;
const joint = (K, bone, o) => K.joints[K.bones.indexOf(bone)].map((v, i) => v+o[i]);
async function kitOf(W, load, R) {      // the crowd kit if it is there, else the one civilian
  const T = await load.json('./assets/folk/things.json'), tb = await load.bin('./assets/folk/things.bin', T.bytes), things = {}; let C = null, cb = null; try { C = await load.json('./assets/folk/crowd.json'); cb = await load.bin('./assets/folk/crowd.bin', C.bytes); } catch { C = null; }      // the coarser versions, by tools/folk_lod.py
  const coarse = r => R.mesh(cb.verts, cb.index, r); for (const k in T.things) { const l = T.things[k], c = C?.things[k], near = R.mesh(tb.verts, tb.index, l[0]), mid = c?.[0] ? coarse(c[0]) : near; things[k] = [near, mid, c?.[1] ? coarse(c[1]) : mid]; things[k].small = l.length === 2; }
  let K = null, b = null; try { K = await load.json('./assets/cast/kit.json'); b = await load.bin('./assets/cast/'+K.file, K.bytes); } catch { K = null; }
  if (K) { const pieces = {}; for (const k in K.parts) { const p = K.parts[k], c = C?.parts[k], one = l => R.mesh(b.verts, b.index, l); pieces[k] = c ? [one(p.near), coarse(c.mid), ...c.far ? [coarse(c.far)] : []] : [one(p.near), one(p.far)]; } return { ...K, pieces, things, farHands: C ? coarse(C.hands) : null, rod: { L: joint(K, 'handL', K.rod.L), R: joint(K, 'handR', K.rod.R) } }; }
  const D = W.figures.defs.civilian, e = (await load.json('./assets/cast/cast.json')).people.civilian; b = await load.bin('./assets/cast/civilian.bin', e.bytes); const map = D.palette.map(m => { const n = String(m.tint ?? m.name).replace(/\s/g, ''), i = SLOTS.indexOf(n === 'eyeswhite' || n === 'white' ? 'eyewhite' : n === 'eye' ? 'iris' : n); return i < 0 ? 2 : i; });
  return { bones: D.bones, parents: D.parents, joints: D.joints, height: D.height, pieces: { civilian: [R.mesh(b.verts, b.index, [0, b.nv, 0, b.index.length], { mat: map })] }, parts: {}, things, builds: null, rod: { L: [.470, .925, .030], R: [-.470, .925, .030] } };
}
export async function createFolk(W, load) {
  const R = createDraw(W), kit = await kitOf(W, load, R); R.build(); const bake = createBake(W.figures.Body, { ...kit }, kit.builds), stage = createStage(W, R, bake, kit), looks = createLooks(kit), streets = createStreets(W), M = market(), rest = around(W, streets), H = W.hero;
  // ---- which places are awake
  const all = [{ p: M.p, place: M }, ...rest.all], active = [], X = { stage, looks, streets, active, look: id => id ? PEOPLE[id]?.look : null, hidden: p => W.ai.civs?.hidden?.(p) ?? false, fighters: () => W.ai.ring?.list ?? [] }; let look = 0;
  const make = e => { try { e.place = e.cart ? cart(e.cart) : square(e.post, W.ai.nav, W.city.solid); if (e.post) e.place.arrive = e.fresh; } catch { e.place = null; } return e.place; };
  X.near = (p, reach, open, close) => { for (let k = 0; k < 60; k++) { const e = all[look = (look+1)%all.length]; if (e.place === null) continue; const x = e.p[0]-p[0], y = e.p[1]-p[1], z = e.p[2]-p[2], d = Math.sqrt(x*x+y*y+z*z)-(e.place ? e.place.r : 0); if (d < reach-8) { if (e.place?.on || X.mood === 'empty' || !W.ai.nav.has(e.p) || active.length > 60) continue; if (!e.post && !e.place && dim.size && dim.has(e.block ??= W.city.blockAt(e.p)?.id ?? -1)) continue; if (e.place === undefined && !(e.post || e.cart ? make(e) : rest.make(e))) continue; if (!e.place.known && !e.cart) fit(e.place, W.city.solid); active.push(e.place); open(e.place); lit(e.place); } else if (d > reach+6 && e.place?.on) { close(e.place); active.splice(active.indexOf(e.place), 1); } } };
  // blocks that the Choir holds are nearly empty; where a post has been cleared the neighbours come out for good (W.world.posts, by the open world)
  const posts = new Map(), dim = new Set(); let postT = 0; X.held = (x, z) => { if (!dim.size) return false; at[0] = x; at[2] = z; const b = W.city.blockAt(at); return !!b && dim.has(b.id); }; const at = [0, 0, 0];
  let carts = 0; const watch = () => { const S = W.life?.carts?.stalls; if (S) for (; carts < S.length; carts++) { const s = S[carts], p = [s.x, s.y, s.z]; streets.occupy(p, 1.6); all.push({ p, cart: s, place: undefined }); }
    for (const o of W.world?.posts?.list ?? []) { const was = posts.get(o.id); if (was === !!o.open) continue; posts.set(o.id, !!o.open); for (const b of o.site?.blocks ?? []) o.open ? dim.delete(b) : dim.add(b); if (o.open) all.push({ p: [...o.p], post: o, place: undefined, fresh: was === false }); else for (const e of all) if (!e.post && !e.place) e.block ??= W.city.blockAt(e.p)?.id ?? -1; } };
  // things that stand by themselves
  const thing = (t, seed) => { const L = looks.make('any', seed); return { size: (t.size ?? 1)+O, thing: t.thing, p: t.p, yaw: (t.yaw ?? 0)+O, smoke: t.smoke ?? null, low: false, colours: L.colours, seed: (seed*.37)%1+O, wet: .3, fade: 1+O, light: stage.make(L).light, slot: -1, ready: false, mark: 0, lod: 2, turn: seed%240, shade: { table: .5, brazier: .42, stool: .26 }[t.thing] ?? 0 }; }, lit = P => { P.stand ??= P.things.map((t, i) => thing(t, Math.abs(Math.floor(P.p[0]*31+P.p[2]*17))+i)); for (const s of P.stand) stage.relight(s); };
  X.thing = (name, p) => { const s = thing({ thing: name, p, yaw: 1, size: name === 'ladle' ? 1.6 : 1.2, lost: true }, 5); if (name === 'kiteling') s.colours.set([.42, .36, .06], 24); return s; };
  const homes = {}; for (const f of M.folk) if (f.name) homes[f.name] = f.p; for (const id in PEOPLE) if (PEOPLE[id].at) homes[id] = rest.named(id, PEOPLE[id].at); X.home = id => homes[id] ?? null;
  // one event for everybody who does the same in the same quarter of a second
  const mood = {}; let moodT = 0; X.crowd = (kind, p) => { (mood[kind] ??= { kind, p: [...p], n: 0 }).n++; };
  const V = createLives(W, X), K = createTalk(W, V, X), stats = { ms: .1, worst: .1, pose: .1, people: 0, seen: 0, hidden: 0, near: 0, middle: 0, posed: 0, sent: 0, tris: 0, over: 0, pieces: 0, draws: 0, glows: 0, shadow: 0, bytes: 0 }, F = { people: V.list, around: 0, fear: 0, busy: '', busker: null, host: true, stats, lives: V, talk: K, streets, bake, looks, places: active, market: M, loose: { stand: K.loose }, R, lab: { stage, looks, kit, thing, all } }, tune = { p: null, on: false };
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
  const air = R.sparks, NEARBY = new Float32Array(512), who = new Uint16Array(512), smoke = s => {
    const p = s.p, t = W.time, fire = s.smoke === 'fire'; if (fire) { R.glow(GLOW.FLAME, p[0], p[1]+.50, p[2], .20, 0, 0, 0, 1.9, .95, .36, .3); R.glow(GLOW.HALO, p[0], p[1]+.65, p[2], .9, 0, 0, 0, .26, .12, .04); R.glow(GLOW.POOL, p[0], p[1]+.02, p[2], 1.9, 0, 0, 0, .10, .048, .016); return; }
    for (let i = 0; i < 4; i++) { const o = R.spark(); if (o < 0) return; const u = t*.33+i*.25, a = u-Math.floor(u), w = sin(i*2.4+t*.4)*.10; air[o] = p[0]+w+a*.15; air[o+1] = p[1]+(s.smoke === 'wok' ? .85 : 1.12)+a*1.15; air[o+2] = p[2]+w*.7; air[o+3] = .16+a*.36; air[o+4] = air[o+5] = air[o+6] = 0; air[o+7] = GLOW.STEAM; air[o+8] = .10; air[o+9] = .085; air[o+10] = .066; air[o+11] = a; } if (s.smoke === 'wok') R.glow(GLOW.HALO, p[0], p[1]+.62, p[2]+.2, .55, 0, 0, 0, .22, .10, .03);
  };
  // light in somebody's hand. Q: where the hand is
  const Q = [.1, .1, .1], hand = (r, left) => { const f = r.f, p = f.p, m = left ? f.palmL : f.palmR, c = cos(f.yaw)*f.size, n = sin(f.yaw)*f.size; Q[0] = p[0]+m[0]*c+m[2]*n; Q[1] = p[1]+m[1]*f.size; Q[2] = p[2]-m[0]*n+m[2]*c; };
  const HAND = { phone: [GLOW.HALO, .05, .22, .05, .075, .10], torch: [GLOW.HALO, 0, .30, .55, .60, .66], lamp: [GLOW.HALO, .03, .50, .80, .48, .20], lampFloor: [GLOW.POOL, 0, 1.5, .15, .088, .036], torchFloor: [GLOW.POOL, 0, 1.15, .15, .16, .17] };
  const spot = (k, r, ahead, down) => { const o = R.spark(); if (o < 0) return -1; const h = HAND[k], y = r.f.yaw; air[o] = Q[0]+sin(y)*ahead; air[o+1] = down ? r.p[1]+.03 : Q[1]+h[1]; air[o+2] = Q[2]+cos(y)*ahead; air[o+3] = h[2]; air[o+4] = air[o+5] = air[o+6] = 0; air[o+7] = h[0]; air[o+8] = h[3]; air[o+9] = h[4]; air[o+10] = h[5]; air[o+11] = 0; return o; };
  const beam = r => { hand(r, true); spot('torch', r, .12, false); spot('torchFloor', r, 3.12, true); const o = R.spark(); if (o < 0) return; const x = sin(r.f.yaw), z = cos(r.f.yaw); air[o] = Q[0]+x*.12; air[o+1] = Q[1]; air[o+2] = Q[2]+z*.12; air[o+3] = .75; air[o+4] = Q[0]+x*3.72; air[o+5] = r.p[1]+.05; air[o+6] = Q[2]+z*3.72; air[o+7] = GLOW.BEAM; air[o+8] = .10; air[o+9] = .11; air[o+10] = .12; air[o+11] = 0; };
  // a lamp held up, not a torch pointed at the ground: when they come out for him
  const lamp = r => { hand(r, true); spot('lamp', r, 0, false); spot('lampFloor', r, 0, true); };
  // Who is behind a house? A few people a frame, in turn, and those who are hidden every second or third frame. Hidden is only somebody of whom nothing shows, nor an arm's length to either side, neither from where the camera is nor from where it will be in a moment, so that nobody appears late at a corner
  const eye = [.1, .1, .1], soon = [.1, .1, .1], was = [.1, .1, .1], sideL = [.1, .1, .1], sideR = [.1, .1, .1], chest = [.1, .1, .1], solid = W.city.solid, house = b => b.kind !== 'building'; let moves = false;
  const covered = r => {
    const c = W.cam.p, p = r.p, x = p[0]-c[0], z = p[2]-c[2], d = Math.sqrt(x*x+z*z); if (d < 14) return false; const a = z/d*.9, b = -x/d*.9; chest[0] = p[0]; chest[1] = p[1]+1.2; chest[2] = p[2]; sideL[0] = p[0]+a; sideL[1] = p[1]+1.7; sideL[2] = p[2]+b; sideR[0] = p[0]-a; sideR[1] = p[1]+1.1; sideR[2] = p[2]-b;
    return !(solid.clear(eye, chest, house) || solid.clear(eye, sideL, house) || solid.clear(eye, sideR, house) || moves && (solid.clear(soon, chest, house) || solid.clear(soon, sideL, house) || solid.clear(soon, sideR, house)));
  };
  let peek = 0, peek2 = 0; const veil = () => {
    const c = W.cam.p, l = V.list, n = l.length; let jump = 0; for (let i = 0; i < 3; i++) { const m = c[i]-was[i]; jump += m*m; eye[i] = c[i]; soon[i] = c[i]+m*8; was[i] = c[i]; } moves = jump > .0004; if (jump > 16) { for (let i = 0; i < n; i++) l[i].f.veil = false; return; } if (!n) return;
    for (let k = n, left = 14; k > 0 && left > 0; k--) { peek = peek+1 < n ? peek+1 : 0; const f = l[peek].f; if (f.veil) { left--; f.veil = covered(l[peek]); } }
    for (let k = n < 12 ? n : 12; k > 0; k--) { peek2 = peek2+1 < n ? peek2+1 : 0; const f = l[peek2].f; if (!f.veil && f.clip) f.veil = covered(l[peek2]); }
  };
  // whoever can be seen, nearest first: who[0..n), by NEARBY. Sorted here, because a comparison function hands out a decimal, and so an object, for every comparison. Whoever is drawn finely counts as a little nearer, so that nobody goes to and fro between two versions
  const gather = () => {
    const c = W.cam.p, l = V.list; let n = 0; for (let i = 0; i < l.length && n < 512; i++) { const r = l[i], f = r.f, p = r.p, x = p[0]-c[0], y = p[1]-c[1], z = p[2]-c[2], d = Math.sqrt(x*x+y*y+z*z); if (!f.clip || d > DRAW*1.3 || f.fade <= 0 || !R.shows(p, .9, 1.5)) continue; if (f.veil) { stats.hidden++; continue; } r.cam = d; NEARBY[i] = f.lod === 0 ? d*.90 : f.lod === 1 ? d*.95 : d; who[n++] = i; }
    for (let gap = n > 40 ? 40 : 13; gap > 0; gap = gap === 40 ? 13 : gap === 13 ? 4 : gap === 4 ? 1 : 0) for (let i = gap; i < n; i++) { const v = who[i], d = NEARBY[v]; let k = i; while (k >= gap && NEARBY[who[k-gap]] > d) { who[k] = who[k-gap]; k -= gap; } who[k] = v; } return n;
  };
  // rows of draw.js. Close and middle people get a row that is written every frame. Far people and things own one that is written every sixth frame; until its turn has come for the first time they use one of the others
  const owner = new Array(TURNS*BLOCK).fill(null), size = new Int32Array(TURNS); let turn = 0, live = 0, tick = 0;
  const take = f => { let b = 0; for (let i = 1; i < TURNS; i++) if (size[i] < size[b]) b = i; for (let i = b*BLOCK, e = i+BLOCK; i < e; i++) if (owner[i] === null) { owner[i] = f; f.slot = i; f.ready = false; size[b]++; return; } };
  const rowFor = (f, far) => { f.mark = tick; if (far) { if (f.slot < 0) take(f); if (f.ready) return LIVE+f.slot; } if (live >= LIVE) return -1; stage.pose(f, live); stats.posed++; return live++; };
  // this frame's sixth. Whoever is no longer far off or no longer seen gives the row back. Returns how many rows there are to send
  const block = () => { turn = turn+1 < TURNS ? turn+1 : 0; let top = 0; const from = turn*BLOCK; for (let i = 0; i < BLOCK; i++) { const f = owner[from+i]; if (f === null) continue; if (f.mark !== tick || f.lod < 2) { f.slot = -1; f.ready = false; owner[from+i] = null; size[turn]--; continue; } stage.pose(f, LIVE+from+i); stats.posed++; f.ready = true; top = i+1; } return top; };
  const things = P => {
    const l = P.stand; if (!l) return; const c = W.cam.p; for (let i = 0; i < l.length; i++) { const s = l[i], p = s.p, x = p[0]-c[0], y = p[1]-c[1], z = p[2]-c[2], d = Math.sqrt(x*x+y*y+z*z); if (d > 70 || !R.shows(p, .6, 1.6)) continue; if ((W.frame+s.turn)%240 === 0) stage.relight(s); stage.fadeLight(s.light); s.lod = 2; const row = rowFor(s, true); if (row < 0) continue; stage.place(s, row); stage.stand(s, row, d > 24 ? 2 : d > 7 ? 1 : 0); if (s.smoke && d < 45) smoke(s); }
  };
  // Before the picture: who is seen, their limbs, and one transfer to the graphics chip
  // metres from the camera and how many at most: the full figure (about 3,700 triangles), and the middle one (1,500). Everybody else has about 330. W.folk.fine, for the settings and for tests
  const fine = F.fine = { close: 12, closest: 8, mid: 30, middle: 26 }; let ready = false;
  F.prepare = c => {
    const t0 = performance.now(), wide = 1.05/W.cam.fov, close = fine.close*wide, mid = fine.mid*wide; R.begin(); R.look(c.vp); stats.posed = stats.hidden = 0; live = 0; tick++; veil(); const n = gather(); let near = 0, middle = 0, casts = 0;
    for (let i = 0; i < n; i++) {
      const r = V.list[who[i]], f = r.f, h = f.hold, d = NEARBY[who[i]], lod = d < close && near < fine.closest ? 0 : d < mid && middle < fine.middle ? 1 : 2, cast = casts < 12 && r.far < 22; f.lod = lod; if (lod === 0) near++; else if (lod === 1) middle++; const row = rowFor(f, lod === 2); if (row < 0) continue; if (cast) casts++;
      stage.place(f, row); stage.dress(f, row, lod, cast, d < 45); if (h.L === 'torch' && f.layer.L && f.layer.L.w > .5) { if (V.mood === 'lamps') lamp(r); else beam(r); } if (h.R === 'phone' && r.cam < 40) { hand(r, false); spot('phone', r, 0, false); }
    }
    const lost = F.loose.stand; if (lost.length) { const p = lost[0].p, c = W.cam.p, x = p[0]-c[0], y = p[1]-c[1], z = p[2]-c[2], k = .75+.25*sin(W.time*3); if (x*x+y*y+z*z < 8100) R.glow(GLOW.HALO, p[0], p[1]+.3, p[2], .8, 0, 0, 0, .5*k, .3*k, .08*k); }
    things(F.loose); for (let i = 0; i < active.length; i++) things(active[i]);
    const count = block(); R.send(live, LIVE+turn*BLOCK, count); ready = true; const S = R.stats; stats.tris = S.tris; stats.over = S.over; stats.pieces = S.pieces; stats.bytes = S.bytes; stats.sent = S.sent; stats.seen = n; stats.near = near; stats.middle = middle; stats.shadow = R.casting; stats.pose += (performance.now()-t0-stats.pose)*.05;
  };
  // main.js calls prepare() before it begins the picture; where it does not, this does
  F.draw = vp => { if (!ready) F.prepare(W.cam); ready = false; R.draw(vp); stats.draws = R.stats.draws; };
  F.glow = (vp, right, up) => { R.drawGlow(vp, right, up); stats.draws = R.stats.draws; stats.glows = R.stats.glows; }; F.drawDepth = vp => R.depth(vp); return F;
}
