// The Choir on the landing decks. The decks join the list of places it holds, so that everything else (waking, patrols, the task line, winning) is the ward's own.
// Only two places are awake at a time, so a deck sleeps ('off') until he is up there himself: it must not take the place of a street he walks in.
const REACH = 32;
export function createGuards(W, decks) {
  let left = 2, wait = 0; const names = decks.filter(d => d.guard), mine = [];
  return { list: mine, update(dt) {
    if (!W.ai?.encounters) return;
    if (left) { if (--left) return;                                                  // one frame after the people are there
      const L = W.ai.encounters; let id = L.reduce((m, e) => Math.max(m, e.id), -1); for (const d of names) { const e = { id: ++id, p: [d.p[0], d.y, d.p[2]], point: -1, place: 'roof', name: 'the landing deck of '+d.name.split(',')[0], block: -1, state: 'off', group: null, captive: null, t: 0, left: 0, level: 0, rest: 0, heights: true, low: true }; L.push(e); mine.push(e); } }
    if ((wait -= dt) > 0) return; wait = .4; const y = W.hero?.p[1] ?? 0, busy = !!W.story?.now;
    // low: put to sleep here. Places that a mission (muted) or a post (world) has switched off are theirs
    for (const e of mine) { if (e.world || e.muted) { e.low = false; continue; } const near = Math.abs(y+1-e.p[1]) < REACH; if (e.state === 'wait' && !near) { e.state = 'off'; e.low = true; } else if (e.state === 'off' && e.low && near && !busy) { e.state = 'wait'; e.low = false; } }
  } };
}
