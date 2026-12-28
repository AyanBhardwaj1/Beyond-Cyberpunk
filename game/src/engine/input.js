// Keyboard, mouse or trackpad, and gamepad turned into named actions.
// input.down('jump') held, input.hit('jump') pressed this frame, input.up('jump') released this frame,
// The mouse steers through pointer lock. Where a page refuses that, clicks still act, moving the mouse turns the view, and holding it near an edge keeps turning (input.refused).
// input.whole: while it is on (main.js, for the interface), hit and any answer for the whole picture and not for the last step alone.
// input.move [x, z] (-1..1, z forward), input.look [dx, dy] radians this frame.
export const KEYS = { jump: ['Space'], dash: ['ShiftLeft', 'ShiftRight'], crouch: ['KeyC', 'ControlLeft'], strike: ['KeyJ', 'Mouse0'], burst: ['KeyK', 'Mouse2'], parry: ['KeyL', 'KeyF'], use: ['KeyE'], tether: ['KeyQ'], drain: ['KeyR'], sense: ['KeyV'], map: ['KeyM', 'Tab'], pause: ['Escape', 'KeyP'], lock: ['KeyT'], gear: ['KeyG'], aim: ['KeyX'], one: ['Digit1'], two: ['Digit2'], three: ['Digit3'], four: ['Digit4'], five: ['Digit5'], six: ['Digit6'], seven: ['Digit7'], eight: ['Digit8'], skiff: ['KeyB'], suit: ['KeyH'], power: ['KeyZ'], city: ['KeyN'], range: ['KeyY'] };
const PAD = { jump: 0, dash: 1, strike: 2, burst: 3, parry: 4, tether: 5, crouch: 10, drain: 6, glide: 7, use: 13, sense: 12, lock: 11, map: 8, pause: 9, skiff: 14, suit: 15 };
export function createInput(canvas, opt = {}) {
  const raw = new Set(), act = new Set(), prev = new Set(), taps = new Set(), news = new Set(); let old = true, wide = globalThis.innerWidth ?? 1, high = globalThis.innerHeight ?? 1, mx = 0, my = 0, px = 0, py = 0; const I = { move: [0, 0], look: [0, 0], sensitivity: opt.sensitivity ?? .0024, invertY: false, whole: false, locked: false, refused: false, virtual: new Set(), virtualMove: null, pad: false, enabled: true };
  const press = c => { raw.add(c); taps.add(c); };
  addEventListener('keydown', e => { if (e.repeat) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) && I.enabled) e.preventDefault(); press(e.code); I.pad = false; });
  addEventListener('keyup', e => raw.delete(e.code)); addEventListener('blur', () => raw.clear());
  canvas.addEventListener('mousedown', e => { const play = opt.playing?.() ?? false; if (I.locked || play) press('Mouse'+e.button); if (!I.locked) opt.onClick?.(); }); addEventListener('mouseup', e => raw.delete('Mouse'+e.button)); canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (I.locked || (I.refused && opt.playing?.())) { mx += e.movementX; my += e.movementY; } px = e.clientX/wide*2-1; py = e.clientY/high*2-1; }); addEventListener('resize', () => { wide = innerWidth; high = innerHeight; });      // asked for once: reading them makes the page work out its layout
  document.addEventListener('mouseleave', () => { px = py = 0; }); document.addEventListener('pointerlockerror', () => { if (!I.locked) I.refused = true; });
  document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement === canvas; if (I.locked) I.refused = false; opt.onLock?.(I.locked); });
  I.lock = () => { try { const p = canvas.requestPointerLock({ unadjustedMovement: true }); p?.catch?.(() => { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} }); } catch { try { canvas.requestPointerLock(); } catch {} } };
  I.update = (dt, left = 0) => {      // left: steps of this picture still to come. The way the mouse went is shared out among them, a press counts in the first
    prev.clear(); act.forEach(a => prev.add(a)); act.clear(); let x = 0, z = 0, dx = mx/(left+1), dy = my/(left+1), lx = dx*I.sensitivity, ly = dy*I.sensitivity; mx -= dx; my -= dy; if (I.refused && !I.locked) { const e = v => Math.sign(v)*Math.max(0, Math.abs(v)-.72)/.28; lx += e(px)*2.4*dt; ly += e(py)*1.4*dt; } const on = c => raw.has(c) || taps.has(c);
    if (on('KeyD')) x++; if (on('KeyA')) x--; if (on('KeyW')) z++; if (on('KeyS')) z--; if (on('ArrowLeft')) lx -= 2.2*dt; if (on('ArrowRight')) lx += 2.2*dt; if (on('ArrowUp')) ly -= 1.6*dt; if (on('ArrowDown')) ly += 1.6*dt;
    for (const a in KEYS) if (KEYS[a].some(on)) act.add(a); I.virtual.forEach(a => act.add(a)); taps.clear();
    const g = navigator.getGamepads?.().find?.(p => p && p.mapping === 'standard'); if (g) { const d = v => Math.abs(v) < .14 ? 0 : (v-Math.sign(v)*.14)/.86; const gx = d(g.axes[0]), gz = -d(g.axes[1]), rx = d(g.axes[2]), ry = d(g.axes[3]); if (gx || gz) { x = gx; z = gz; I.pad = true; } lx += rx*Math.abs(rx)*3.4*dt; ly += ry*Math.abs(ry)*2.4*dt; for (const a in PAD) if (g.buttons[PAD[a]]?.pressed) { act.add(a); I.pad = true; } }
    if (I.virtualMove) [x, z] = I.virtualMove; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } if (old) news.clear(); old = !left; act.forEach(a => { if (!prev.has(a)) news.add(a); }); I.move = I.enabled ? [x, z] : [0, 0]; I.look = I.enabled ? [lx, I.invertY ? -ly : ly] : [0, 0];
  };
  I.down = a => I.enabled && act.has(a); I.hit = a => I.enabled && (I.whole ? news.has(a) : act.has(a) && !prev.has(a)); I.up = a => !act.has(a) && prev.has(a); I.any = a => I.whole ? news.has(a) : act.has(a) && !prev.has(a);
  return I;
}
