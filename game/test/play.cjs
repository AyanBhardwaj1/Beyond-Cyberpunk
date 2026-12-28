// Plays the game headlessly, with no server: node game/test/play.cjs <outdir> <scenario.js|-> [WxH] [--probe] [--profile] [--limit=240] [--json=file]
// The scenario is an async function body run in the page with `game`, `W` and `shot(name)`; its return value is printed.
// It may load helpers: const { kit } = await import('/test/lib/kit.js').
// --probe counts WebGL calls, listeners and audio nodes (test/lib/probe.js, as window.__probe).
// --profile gives the page window.__profile(fn): script time and memory use by file, from the browser's own profiler.
// --limit is the longest the page may run, in seconds. A scenario that hangs is stopped, so it cannot hold the browser lock.
// Only one browser runs at a time on this machine (lock file), because rendering here is done in software.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os');
const flags = {}, args = process.argv.slice(2).filter(a => { const m = /^--(\w+)(?:=(.*))?$/.exec(a); if (m) flags[m[1]] = m[2] ?? true; return !m; });
const [out, file, size = '960x540'] = args, root = path.join(__dirname, '..'), [w, h] = size.split('x').map(Number), lock = path.join(os.tmpdir(), 'beyond-browser.lock'), limit = (+flags.limit || 240)*1000;
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', json: 'application/json', webp: 'image/webp', bin: 'application/octet-stream' }, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  // first come, first served: a ticket each, and only the oldest living ticket may take the lock
  const line = path.join(os.tmpdir(), 'beyond-queue'), ticket = path.join(line, String(Date.now()).padStart(15, '0')+'-'+process.pid), alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }, gone = f => { try { fs.unlinkSync(f); } catch {} };
  fs.mkdirSync(line, { recursive: true }); fs.writeFileSync(ticket, ''); process.on('exit', () => gone(ticket)); process.on('SIGTERM', () => process.exit(1)); process.on('SIGINT', () => process.exit(1));
  const ahead = () => { let n = 0; for (const f of fs.readdirSync(line).sort()) { if (f === path.basename(ticket)) break; if (alive(+f.split('-')[1])) n++; else gone(path.join(line, f)); } return n; };
  for (let i = 0; ; i++) { const n = ahead(); if (!n) try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); break; } catch { let pid = 0; try { pid = +fs.readFileSync(lock, 'utf8'); } catch {} if (pid && !alive(pid)) gone(lock); } if (i && i%240 === 0) console.log(`waiting for the browser, ${n} ahead`); if (i > 7200) throw new Error('browser lock is busy'); await sleep(250); } gone(ticket);
  process.on('exit', () => gone(lock));
  fs.mkdirSync(out, { recursive: true }); const chromeArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']; if (flags.probe || flags.profile) chromeArgs.push('--enable-precise-memory-info', '--js-flags=--expose-gc');
  const b = await chromium.launch({ args: chromeArgs }), p = await b.newPage({ viewport: { width: w, height: h } }); let bad = 0, failed = null; const errors = [], served = {};
  const stop = async (why, code) => { console.log(why); if (flags.json) fs.writeFileSync(flags.json, JSON.stringify({ ok: false, stopped: why, errors, served })); await Promise.race([b.close(), sleep(3000)]); process.exit(code); };
  p.on('pageerror', e => { bad++; const t = 'PAGE ERROR '+e.message+' '+((e.stack ?? '').split('\n')[1] ?? ''); errors.push(t); failed ??= Date.now(); console.log(t); });
  p.on('console', m => { const t = m.text(); if (/GPU stall|ERR_FAILED/.test(t)) return; if (m.type() === 'error') { bad++; const at = m.location()?.url ?? ''; errors.push(t+(/Failed to load/.test(t) ? ' '+at : '')); if (!/Failed to load/.test(t)) failed ??= Date.now(); if (/Failed to load/.test(t)) return console.log('error', t, at); } console.log(m.type(), t); });
  p.on('crash', () => stop('PAGE CRASHED', 3));
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'beyond.test') return r.abort(); const f = path.join(root, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); const body = fs.readFileSync(f); if (!u.pathname.startsWith('/test/')) served[u.pathname] = body.length; return r.fulfill({ body, contentType: types[f.split('.').pop()] ?? 'application/octet-stream' }); });
  await p.addInitScript(() => { window.__manual = true; }); if (flags.probe) await p.addInitScript({ path: path.join(__dirname, 'lib', 'probe.js') });
  await p.exposeFunction('__shot', async n => { fs.writeFileSync(path.join(out, n+'.png'), await p.screenshot()); }); await p.exposeFunction('__served', () => served);
  if (flags.profile) { const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('HeapProfiler.enable');
    await p.exposeFunction('__prof', async on => { if (on) { await cdp.send('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await cdp.send('Profiler.start'); return; }
      const cpu = (await cdp.send('Profiler.stop')).profile, heap = (await cdp.send('HeapProfiler.stopSampling')).profile, name = u => { try { return new URL(u).pathname.replace('/src/', ''); } catch { return u ? 'other' : '(browser)'; } }, files = {}, fns = {};
      const at = (f, n) => { files[f] ??= { ms: 0, bytes: 0 }; const k = f+' '+(n || '(anonymous)'); fns[k] ??= { ms: 0, bytes: 0 }; return [files[f], fns[k]]; };
      const node = new Map(cpu.nodes.map(n => [n.id, n])); cpu.samples.forEach((s, i) => { const c = node.get(s).callFrame; if (/^\((idle|program)\)$/.test(c.functionName)) return; const t = (cpu.timeDeltas[i] ?? 0)/1000; for (const o of at(name(c.url), c.functionName+(c.url ? ':'+(c.lineNumber+1) : ''))) o.ms += t; });
      const walk = n => { for (const o of at(name(n.callFrame.url), n.callFrame.functionName+(n.callFrame.url ? ':'+(n.callFrame.lineNumber+1) : ''))) o.bytes += n.selfSize; n.children.forEach(walk); }; walk(heap.head); return { files, fns }; }); }
  // stop early when boot fails, instead of holding the browser for two minutes
  const t = Date.now(); await p.goto('http://beyond.test/'); for (;;) { if (await p.evaluate(() => !!window.game?.W?.ai).catch(() => false)) break; if (failed && Date.now()-failed > 4000) await stop('BOOT FAILED, see the errors above', 1); if (Date.now()-t > 120000) await stop('BOOT TIMED OUT after 120 s', 1); await sleep(40); } const ready = Date.now()-t; console.log('ready in', ready, 'ms');
  if (flags.profile) await p.evaluate(() => { window.__profile = async (fn, n = 1) => { await window.__prof(true); const t0 = performance.now(); await fn(); const ms = performance.now()-t0, r = await window.__prof(false); return { ...r, wall: ms, n }; }; });
  const code = file === '-' ? "W.state='play';game.run(30);await shot('start');" : fs.readFileSync(file, 'utf8'); const guard = setTimeout(() => stop(`SCENARIO STOPPED after ${limit/1000} s`, 2), limit);
  const r = await p.evaluate(c => new (Object.getPrototypeOf(async function () {}).constructor)('game', 'W', 'shot', c)(window.game, window.game.W, async n => { window.game.render(); await window.__shot(n); }), code).catch(e => { bad++; errors.push('SCENARIO ERROR '+e.message); return 'SCENARIO ERROR '+e.message; }); clearTimeout(guard);
  if (r !== undefined) console.log(typeof r === 'string' ? r : r?.text ?? JSON.stringify(r, null, 1)); const glError = await p.evaluate(() => game.W.G.gl.getError()); console.log('gl error', glError); if (r?.failed) bad++;
  if (flags.json) fs.writeFileSync(flags.json, JSON.stringify({ ok: !bad && !glError, result: r, errors, served, ready, glError })); await b.close(); process.exit(bad ? 1 : 0);
})();
