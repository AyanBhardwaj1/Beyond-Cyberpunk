// The pointer, the city panel and the pause page. The browser's side is played here: a pointer granted late, and the news of its release, which always comes a moment after we let go of it
const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), U = W.ui, C = W.G.canvas, run = n => { for (let i = 0; i < n; i++) game.step(1/60); }; let el = null, due = false, asks = 0; const real = { exit: document.exitPointerLock, ask: C.requestPointerLock };
Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => el }); document.exitPointerLock = () => { if (el) { el = null; due = true; } }; C.requestPointerLock = () => { asks++; return Promise.resolve(); };
const tell = () => document.dispatchEvent(new Event('pointerlockchange')), grant = () => { el = C; tell(); }, news = () => { if (due) { due = false; tell(); } }, escape = () => { el = null; due = false; tell(); }, playing = () => { if (W.state !== 'play') { W.state = 'play'; run(3); } grant(); run(3); };
try {
  W.roam.start(); W.state = 'play'; run(200); playing(); const D = U.dials; T.ok('free roam, with the pointer', W.state === 'play' && el === C && W.input.locked, W.state);
  T.ok('the city panel opens and gives the pointer back', D.open() && !el, `${D.on}`); news(); run(3); T.ok('and it stays open', D.on && W.state === 'play', W.state);
  grant(); T.ok('granted late, with the panel open: given back at once, so clicks reach the panel', !el); news(); run(3); T.ok('and the panel stays, no pause', D.on && W.state === 'play', W.state);
  asks = 0; D.shut(); run(3); T.ok('closing asks for the pointer again', asks > 0 && W.state === 'play', `${asks}`); grant(); run(3);
  D.open(); news(); grant(); asks = 0; D.shut(); news(); run(3); T.ok('granted late and the panel closed at once: still in play, not paused', W.state === 'play' && asks > 0, `${W.state}, asked ${asks} times`);
  playing(); escape(); run(3); T.ok('Escape in play pauses', W.state === 'pause', W.state); grant(); T.ok('granted late on the pause page: given back', !el); news(); run(3); T.ok('and it stays the pause page', W.state === 'pause', W.state);
  playing(); D.open(); news(); D.shut(); grant(); run(3); escape(); run(3); T.ok('Escape pauses after the panel was used, too', W.state === 'pause', W.state);
} finally { delete document.pointerLockElement; document.exitPointerLock = real.exit; C.requestPointerLock = real.ask; }
return T.done();
