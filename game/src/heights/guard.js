// The Choir on the landing decks. The decks join the list of places it holds, so that everything else (waking, patrols, the task line, winning) is the ward's own.
export function createGuards(W, decks) {
  let left = 2; const names = decks.filter(d => d.guard);
  return { update() {
    if (!left || !W.ai?.encounters) return; if (--left) return;                       // one frame after the people are there
    const L = W.ai.encounters; let id = L.reduce((m, e) => Math.max(m, e.id), -1); for (const d of names) L.push({ id: ++id, p: [d.p[0], d.y, d.p[2]], point: -1, place: 'roof', name: 'the landing deck of '+d.name.split(',')[0], block: -1, state: 'wait', group: null, captive: null, t: 0, left: 0, level: 0, rest: 0, heights: true });
  } };
}
