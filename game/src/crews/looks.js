// The bodies. Each kind wears its own (assets/crews, made by tools/crews_build.py), fetched the first time somebody asks for the kind, one after the other. Until it is there, or if it never comes,
// a figure of the game stands in, in a plain coat of theirs: nothing waits for a model, and whoever is already in the street keeps the body he came with.
// A kind may have several bodies (crew_scuffler, crew_scuffler_b ..) and every body several colourings: they are handed out in turn, so that a group is five people and not one person five times.
//   figure(kind, K) -> name of the figure to spawn, and the kind is fetched if it is not here      wear(a) gives them the next colouring      here(kind) true: there is nothing more to wait for      ready(kinds) -> promise
const URL = './assets/crews/', AT_ONCE = 1;
export const MORE = ['_plain', '_b', '_c', '_d', '_e'];      // endings of figure names that are the same kind
// near and far of a body are one file, two records one after the other (tools/crews_pack.py), after eight bytes with the word CRW2 and how many they are: points, indices, bytes per point, 2 for short indices | points | indices, filled up to four bytes
function record(b, at) { const [nv, ni, stride] = new Uint32Array(b, at, 4), p = at+16+nv*stride, end = p+ni*2; return { nv, stride, verts: new Uint8Array(b, at+16, nv*stride), index: new Uint16Array(b.slice(p, end)), end: end+3 & ~3 }; }
export function createLooks(W, load, S) {
  const F = W.figures, have = new Set(), gone = new Set(), line = [], waits = new Map(), L = { have, gone, line, book: null, bytes: 0 }, bodies = new Map(), turn = new Map(); let busy = 0;
  const open = async () => { if (L.book) return L.book; try { const r = await fetch(URL+'crews.json'); if (!r.ok) throw new Error(`status ${r.status}`); L.book = await r.json(); } catch (e) { L.book = { people: {} }; console.warn('crews: no models of their own yet,', e.message); } return L.book; };
  const settle = kind => { for (const f of waits.get(kind) ?? []) f(); waits.delete(kind); };
  async function fetchOne(kind) {
    busy++; const id = 'crew_'+kind; try {
      const q = await open(); if (!q.people[id]) { gone.add(kind); return; }
      for (const end of ['', ...MORE]) { const n = id+end, d = q.people[n]; if (!d || F.defs[n]) continue; const b = await load.bytes(URL+d.file, d.bytes), near = record(b, 8), mesh = F.mesh(near), far = d.far ? record(b, near.end) : null; if (far) await new Promise(f => setTimeout(f, 30));      // one upload at a time, never two in one picture
        if (far) F.far[n] = F.mesh(far); F.meshes[n] = mesh; F.defs[n] = { ...q.body, ...d, id: n }; same(id, n); L.bytes += near.verts.byteLength+near.index.byteLength+(far ? far.verts.byteLength+far.index.byteLength : 0); if (!bodies.has(kind)) bodies.set(kind, []); bodies.get(kind).push(n); if (!end) { have.add(kind); settle(kind); } }
    } catch (e) { gone.add(kind); console.warn(`crews: no body for ${kind}, a stand-in stays (${e.message})`); } finally { busy--; settle(kind); next(); } }
  const next = () => { while (busy < AT_ONCE && line.length) fetchOne(line.shift()); }, want = (kind, first) => { if (have.has(kind) || gone.has(kind)) return; const i = line.indexOf(kind); if (i > 0 && first) { line.splice(i, 1); line.unshift(kind); } else if (i < 0 && !(waits.has(kind))) { waits.set(kind, []); if (first) line.unshift(kind); else line.push(kind); } next(); };
  const same = (id, n) => { const t = W.combat?.figures; if (t?.[id]) t[n] = t[id]; };      // what combat knows about the kind holds for every body of it
  // the mesh of an existing figure under a new name, in their colours and without the Choir's light
  const stand = (kind, K) => {
    const id = K.id+'_plain'; if (F.defs[id]) return id; const from = F.defs[K.base] ? K.base : 'choir_blade', d = F.defs[from]; if (!d) return from; const [A, B, C] = K.coat, dark = k => B.map(x => x*k), to = { 'bone cloth': A, 'coral cloth': A.map(x => x*.7), 'dark cloth': B, leather: B, porcelain: dark(1.4), wrap: B, stitching: C, metal: C.map(x => x*.6), top: A, bottom: B, shoes: dark(.6), accent: C }, pal = (d.palette ?? []).map(p => { const c = to[p.name]; return c ? { ...p, color: c, tint: undefined } : p.name === 'cord' ? { ...p, color: B, emit: C.map(x => x*.5) } : p.name === 'lamp' ? { ...p, color: B, emit: [0, 0, 0] } : p; });
    F.defs[id] = { ...d, palette: pal }; F.meshes[id] = F.meshes[from]; if (F.far[from]) F.far[id] = F.far[from]; same(K.id, id); return id;
  };
  const next1 = (key, n) => { const i = (turn.get(key) ?? Math.floor(Math.random()*n)); turn.set(key, i+1); return i%n; };
  L.wear = a => { const d = F.defs[a.figure], f = d?.finishes; if (!f?.length) return; const i = next1(a.figure+' colours', f.length+1); if (!i) return; F.palette(a); d.palette.forEach((p, k) => { const c = f[i-1][p.name]; if (c) for (let j = 0; j < 3; j++) a.pal[k*4+j] = c[j]; }); };
  L.figure = (kind, K) => { const b = bodies.get(kind); if (have.has(kind) && b) return b[next1(kind, b.length)]; want(kind, true); return stand(kind, K); };
  L.here = kind => { if (have.has(kind) || gone.has(kind)) return true; if (line.length < 3) want(kind, false); return false; };
  L.ready = kinds => Promise.all((Array.isArray(kinds) ? kinds : kinds ? [kinds] : []).map(k => have.has(k) || gone.has(k) ? null : new Promise(f => { want(k, true); (waits.get(k) ?? waits.set(k, []).get(k)).push(f); })));
  return L;
}
