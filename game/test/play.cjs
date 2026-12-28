// Plays the game headlessly, with no server: node game/test/play.cjs <outdir> <scenario.js|-> [WxH]
// The scenario is an async function body run in the page with `game`, `W` and `shot(name)`; its return value is printed.
// Only one browser runs at a time on this machine (lock file), because rendering here is done in software.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os');
const [out, file, size = '960x540'] = process.argv.slice(2), root = path.join(__dirname, '..'), [w, h] = size.split('x').map(Number), lock = path.join(os.tmpdir(), 'beyond-browser.lock');
const types = { js: 'text/javascript', html: 'text/html', json: 'application/json', webp: 'image/webp', bin: 'application/octet-stream' }, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (let i = 0; ; i++) { try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); break; } catch { let pid = 0; try { pid = +fs.readFileSync(lock, 'utf8'); process.kill(pid, 0); } catch { if (pid) try { fs.unlinkSync(lock); } catch {} } if (i > 1200) throw new Error('browser lock is busy'); await sleep(500); } }
  const done = () => { try { fs.unlinkSync(lock); } catch {} }; process.on('exit', done); process.on('SIGTERM', () => process.exit(1)); process.on('SIGINT', () => process.exit(1));
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } }); let bad = 0;
  p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.message, (e.stack ?? '').split('\n')[1] ?? ''); }); p.on('console', m => { if (/GPU stall|ERR_FAILED/.test(m.text())) return; if (m.type() === 'error') bad++; console.log(m.type(), m.text()); });
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'beyond.test') return r.abort(); const f = path.join(root, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: types[f.split('.').pop()] ?? 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); });
  await p.addInitScript(() => { window.__manual = true; }); await p.exposeFunction('__shot', async n => { fs.writeFileSync(path.join(out, n+'.png'), await p.screenshot()); });
  const t = Date.now(); await p.goto('http://beyond.test/'); await p.waitForFunction(() => window.game?.W?.ai, null, { timeout: 120000 }); console.log('ready in', Date.now()-t, 'ms');
  const code = file === '-' ? "W.state='play';game.run(30);await shot('start');" : fs.readFileSync(file, 'utf8');
  const r = await p.evaluate(c => new (Object.getPrototypeOf(async function () {}).constructor)('game', 'W', 'shot', c)(window.game, window.game.W, async n => { window.game.render(); await window.__shot(n); }), code).catch(e => { bad++; return 'SCENARIO ERROR '+e.message; });
  if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); console.log('gl error', await p.evaluate(() => game.W.G.gl.getError())); await b.close(); process.exit(bad ? 1 : 0);
})();
