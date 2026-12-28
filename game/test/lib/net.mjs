// A line with a delay and a width, on a clock of its own: node game/test/sim.mjs world --net=40,50   (ms per request, Mbit per second)
// The real main.js asks for the real files in its real order. The clock only moves while the game waits for the line, so a busy machine changes nothing.
// Counted: every request of the page until W.ready, text packed with gzip as web hosts do. Not counted: unpacking, script and shader time, setting up the connection.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL, fileURLToPath } from 'node:url';
export function network(root, delay, mbit) {
  const perMs = mbit*1e6/8/1000, wait = [], done = new Set(), log = []; let now = 0, free = 0, moves = 0, on = true;
  const size = f => { const b = fs.readFileSync(f); return /\.(js|mjs|json|html|css|svg)$/.test(f) ? zlib.gzipSync(b).length : b.length; };
  const ask = f => new Promise(res => { const n = size(f), at = Math.max(now+delay, free); free = at+n/perMs; moves++; wait.push({ f, res, end: free }); log.push({ f: path.relative(root, f), n, from: now, end: free }); });
  // whoever waits is served in turn, once nobody has anything left to compute
  (async () => { while (on) { let seen = -1; while (seen !== moves) { seen = moves; for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r)); await new Promise(r => setTimeout(r, 4)); } if (!wait.length) { await new Promise(r => setTimeout(r, 5)); continue; } wait.sort((a, b) => a.end-b.end); const q = wait.shift(); now = Math.max(now, q.end); moves++; q.res(); } })();
  const deps = f => { const s = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1'), l = []; for (const m of s.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w*{][^'"`;]*?from\s*)?(['"])([^'"\n]+)\1/g)) if (m[2].startsWith('.')) l.push(path.resolve(path.dirname(f), m[2])); return l; };
  // a module, and then everything it names, which the browser only learns once it has the file
  let deepest = 0; const module = async (f, depth = 1) => { if (done.has(f) || !fs.existsSync(f)) return done.get?.(f); done.add(f); deepest = Math.max(deepest, depth); const p = ask(f); all.push(p); await p; await Promise.all(deps(f).map(d => module(d, depth+1))); }, all = [];
  const N = { module, get now() { return now; }, get deepest() { return deepest; }, log, stop() { on = false; },
    async page() { const html = path.join(root, 'index.html'); await ask(html); const s = fs.readFileSync(html, 'utf8'), links = [...s.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)].map(m => path.join(root, m[1])).filter(f => fs.existsSync(f)); const early = links.map(f => { done.add(f); return ask(f); }); const main = [...s.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g)].map(m => path.join(root, m[1])); await Promise.all([...early, ...main.map(f => module(f)), ...links.flatMap(f => deps(f)).map(f => module(f, 2))]); N.modules = now; N.moduleCount = done.size; },
    fetch: real => async u => { const f = path.join(root, new URL(String(u), 'http://beyond.test/').pathname); if (fs.existsSync(f)) await ask(f); else { now += delay; } return real(u); },
    async import(from, spec) { const f = fileURLToPath(new URL(spec, from)); await module(f); await Promise.all(all); return import(pathToFileURL(f).href); } };
  return N;
}
