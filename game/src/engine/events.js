// W.on('name', fn), W.emit('name', data). Listeners run immediately, in the order they were added.
export function events(W) { const m = new Map(); W.on = (n, f) => { if (!m.has(n)) m.set(n, []); m.get(n).push(f); return () => m.set(n, m.get(n).filter(x => x !== f)); }; W.emit = (n, d) => { for (const f of m.get(n) ?? []) f(d); }; }
