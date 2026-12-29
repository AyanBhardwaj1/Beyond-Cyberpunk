// Who there is to meet in free roam, in one list, whoever built them. createCast(W) -> { list, add(kind), pick(opt), bring(kind, p, opt), take(actor), room(n) }
// A new kind, from any module, at any time (also before free roam exists: (W.roamKinds ??= []).push({ .. }) ):
//   id, name            name is what the radar says
//   level 1..5          1 a nuisance .. 5 a boss          weight how often (1)          day, night  how much it goes about then (1, 1)
//   where               'street' | 'roof' | 'air' | 'water' | 'high'          size  metres of free room it needs (1.5)          group [least, most] that come together
//   model()             true once it can be seen          spawn(p, { yaw, calm, level, route, group, hands }) -> actor          remove(actor)
//   against             the id or the team it fights with ('choir'): gang fights are made of two that do not get on
//   with                [ids] who comes along          lines  [what Teo says when it turns up]
//   off                 the player does not want to meet it (set by roam.js from the panel)
//   The crews (src/crews) are kinds like all others, ids crew_*. Which of them are in the game is decided in one place, W.crews.only (null: all). Who comes together with whom is in W.crews.mixes, see gang() in director.js
//   boss                { name, hunt }: it becomes a boss hunt, with a trail that ends at it          event*(c)  a whole event of its own, a generator as in crimes.js
// `calm`: it does not know about him yet. `hands`: hold still until actor.scripted is false (only the Choir and people can).
export function createCast(W) {
  const list = [], byId = new Map(), owner = new Map(), rand = () => W.ai.rand?.() ?? Math.random();
  const C = { list, byId,
    add(k) { if (!k?.id || typeof k.spawn !== 'function') { console.warn('roam: a kind needs an id and spawn()'); return false; } const o = { level: 2, weight: 1, day: 1, night: 1, where: 'street', size: 1.5, group: [1, 2], name: k.id, ...k }; const i = list.findIndex(q => q.id === o.id); if (i >= 0) list[i] = o; else list.push(o); byId.set(o.id, o); C.changed?.(o); return true; },
    ok: k => { const only = W.crews?.only; if (only && k.id.startsWith('crew_') && !only.includes(k.id.slice(5))) return false; try { return !k.model || !!k.model(); } catch { return false; } },
    // one that fits: { where, level (about), max, boss, team, not }
    pick({ where = 'street', level = 2, max = 9, boss = false, not = null, test = null } = {}) { const day = W.light.day?.k ?? 0; let sum = 0, got = null; for (const k of list) { if (k.off || !!k.boss !== boss || k.where !== where || k.level > max || k.id === not || !C.ok(k) || test && !test(k)) continue; const d = Math.abs(k.level-level), w = k.weight*(k.day*day+k.night*(1-day))/(1+d*d*1.4); if (w <= 0) continue; sum += w; if (rand()*sum < w) got = k; } return got; },
    bring(k, p, o = {}) { if (typeof k === 'string') k = byId.get(k); if (!k) return null; let a = null; try { a = k.spawn(p, o); } catch (e) { console.warn(`roam: ${k.id} did not come: ${e.message}`); } if (a) { owner.set(a, k); a.roam = k.id; } return a; },
    take(a) { if (!a) return; const k = owner.get(a); owner.delete(a); if (a.gone) return; try { if (k?.remove) k.remove(a); else if (a.foe) W.foes.remove?.(a); else W.ai.remove(a); } catch (e) { console.warn('roam: could not take one away:', e.message); } },
    of: a => owner.get(a) ?? null, room: n => W.ai.room(n) };
  const choir = (id, name, figure, level, weight, group) => C.add({ id, name, level, weight, group, team: 'choir', mine: true, spawn: (p, o) => { const a = W.ai.spawn(figure, p, { yaw: o.yaw ?? 0, group: o.group }); a.story = true; if (o.hands) a.scripted = true; return a; } });
  choir('choir_blade', 'Choir blade', 'choir_blade', 1, 1.6, [2, 4]); choir('choir_brute', 'Choir brute', 'choir_brute', 2, .8, [1, 2]); choir('choir_lantern', 'Choir cantor', 'choir_lantern', 2, .6, [1, 1]);
  const machine = (id, name, level, where, size, weight, lines) => C.add({ id, name, level, where, size, weight, lines, group: [1, 1], team: 'machine', model: () => W.foes.here?.(id), spawn: (p, o) => W.foes.spawn(id, p, { yaw: o.yaw, calm: o.calm ?? true, route: o.route }), remove: a => W.foes.remove(a) });
  machine('warden', 'Warden', 3, 'street', 3, .7, ['Teo: That\'s a Warden. It used to help people across the road.', 'Teo: Warden about. It still says please. It doesn\'t mean it any more.']); machine('mule', 'Mule', 3, 'street', 3.4, .5, ['Teo: Mule. Two tonnes of delivery and nowhere to deliver to.']); machine('needle', 'Needle', 2, 'roof', 1.4, .7, ['Teo: Needle on a roof. It mended gutters once. Keep moving.']);
  C.add({ id: 'conductor', name: 'The Conductor', level: 5, where: 'roof', size: 9, group: [1, 1], boss: { name: 'The Conductor', hunt: 'Somebody is beating time on the roofs. Follow the beat.' }, model: () => !!W.figures?.defs?.choir_conductor && W.foes.here?.('stage') !== false, fight: (p, o) => W.foes.conductor(p, { phase: o.phase ?? 1 }), spawn: () => null });
  const seen = () => { const q = W.roamKinds; if (q?.length) for (const k of q.splice(0)) C.add(k); }; seen(); C.look = seen; return C;
}
