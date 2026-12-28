// Keyboard, mouse or trackpad, and gamepad turned into named actions.
// input.down('jump') held, input.hit('jump') pressed this frame, input.up('jump') released this frame,
// The mouse steers through pointer lock. Where a page refuses that, clicks still act, moving the mouse turns the view, and holding it near an edge keeps turning (input.refused).
// input.whole: while it is on (main.js, for the interface), hit and any answer for the whole picture and not for the last step alone.
// input.move [x, z] (-1..1, z forward), input.look [dx, dy] radians this frame.
export const KEYS = { jump: ['Space'], dash: ['ShiftLeft', 'ShiftRight'], crouch: ['KeyC', 'ControlLeft'], strike: ['KeyJ', 'Mouse0'], burst: ['KeyK', 'Mouse2'], parry: ['KeyL', 'KeyF'], use: ['KeyE'], tether: ['KeyQ'], drain: ['KeyR'], sense: ['KeyV'], map: ['KeyM', 'Tab'], pause: ['Escape', 'KeyP'], lock: ['KeyT'], gear: ['KeyG'], aim: ['KeyX'], one: ['Digit1'], two: ['Digit2'], three: ['Digit3'], four: ['Digit4'], five: ['Digit5'], six: ['Digit6'], seven: ['Digit7'], eight: ['Digit8'], skiff: ['KeyB'], suit: ['KeyH'], power: ['KeyZ'], city: ['KeyN'], range: ['KeyY'], nine: ['Digit9'], ten: ['Digit0'], eleven: ['Minus'] };
const PAD = { jump: 0, dash: 1, strike: 2, burst: 3, parry: 4, tether: 5, crouch: 10, drain: 6, glide: 7, use: 13, sense: 12, lock: 11, map: 8, pause: 9, skiff: 14, suit: 15 };
export function createInput(canvas, opt = {}) {
  const raw = new Set(), taps = new Set(), id = new Map(), names = Object.keys(KEYS), codes = names.map(a => KEYS[a]), pads = Object.keys(PAD), buttons = pads.map(a => PAD[a]), act = new Uint8Array(64), prev = new Uint8Array(64), news = new Uint8Array(64);      // one place for every action: held now, held a step ago, pressed in this picture
  const place = a => { let i = id.get(a); if (i === undefined) { i = id.size; if (i > 63) return 63; id.set(a, i); } return i; }; names.forEach(place); pads.forEach(place); const padAt = pads.map(place), hold = a => { act[place(a)] = 1; }, on = c => raw.has(c) || taps.has(c), edge = v => Math.sign(v)*Math.max(0, Math.abs(v)-.72)/.28, dead = v => Math.abs(v) < .14 ? 0 : (v-Math.sign(v)*.14)/.86, standard = p => p && p.mapping === 'standard'; let pad = 0;
  addEventListener('gamepadconnected', () => { pad++; }); addEventListener('gamepaddisconnected', () => { pad = Math.max(0, pad-1); });
  let old = true, wide = globalThis.innerWidth ?? 1, high = globalThis.innerHeight ?? 1, mx = 0, my = 0, px = 0, py = 0; const I = { move: [0, 0], look: [0, 0], sensitivity: opt.sensitivity ?? .0024, invertY: false, whole: false, locked: false, refused: false, virtual: new Set(), virtualMove: null, pad: false, enabled: true };
  const press = c => { raw.add(c); taps.add(c); };
  addEventListener('keydown', e => { if (e.repeat) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) && I.enabled) e.preventDefault(); press(e.code); I.pad = false; });
  addEventListener('keyup', e => raw.delete(e.code)); addEventListener('blur', () => raw.clear());
  canvas.addEventListener('mousedown', e => { const play = opt.playing?.() ?? false; if (I.locked || play) press('Mouse'+e.button); if (!I.locked) opt.onClick?.(); }); addEventListener('mouseup', e => raw.delete('Mouse'+e.button)); canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (I.locked || (I.refused && opt.playing?.())) { mx += e.movementX; my += e.movementY; } px = e.clientX/wide*2-1; py = e.clientY/high*2-1; }); addEventListener('resize', () => { wide = innerWidth; high = innerHeight; });      // asked for once: reading them makes the page work out its layout
  document.addEventListener('mouseleave', () => { px = py = 0; }); document.addEventListener('pointerlockerror', () => { if (!I.locked) I.refused = true; });
  document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement === canvas; if (I.locked) I.refused = false; opt.onLock?.(I.locked); });
  I.lock = () => { try { const p = canvas.requestPointerLock({ unadjustedMovement: true }); p?.catch?.(() => { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} }); } catch { try { canvas.requestPointerLock(); } catch {} } };
  I.update = (dt, left = 0) => {      // left: steps of this picture still to come. The way the mouse went is shared out among them, a press counts in the first
    prev.set(act); act.fill(0); let x = 0, z = 0; const dx = mx/(left+1), dy = my/(left+1); let lx = dx*I.sensitivity, ly = dy*I.sensitivity; mx -= dx; my -= dy; if (I.refused && !I.locked) { lx += edge(px)*2.4*dt; ly += edge(py)*1.4*dt; }
    if (on('KeyD')) x++; if (on('KeyA')) x--; if (on('KeyW')) z++; if (on('KeyS')) z--; if (on('ArrowLeft')) lx -= 2.2*dt; if (on('ArrowRight')) lx += 2.2*dt; if (on('ArrowUp')) ly -= 1.6*dt; if (on('ArrowDown')) ly += 1.6*dt;
    for (let i = 0; i < names.length; i++) { const k = codes[i]; for (let j = 0; j < k.length; j++) if (on(k[j])) act[i] = 1; } if (I.virtual.size) I.virtual.forEach(hold); if (taps.size) taps.clear();
    const g = pad ? navigator.getGamepads?.().find?.(standard) : null; if (g) { const gx = dead(g.axes[0]), gz = -dead(g.axes[1]), rx = dead(g.axes[2]), ry = dead(g.axes[3]); if (gx || gz) { x = gx; z = gz; I.pad = true; } lx += rx*Math.abs(rx)*3.4*dt; ly += ry*Math.abs(ry)*2.4*dt; for (let i = 0; i < pads.length; i++) if (g.buttons[buttons[i]]?.pressed) { act[padAt[i]] = 1; I.pad = true; } }
    if (I.virtualMove) { x = I.virtualMove[0]; z = I.virtualMove[1]; } const l = Math.sqrt(x*x+z*z); if (l > 1) { x /= l; z /= l; } if (old) news.fill(0); old = !left; for (let i = 0; i < id.size; i++) if (act[i] && !prev[i]) news[i] = 1; const e = I.enabled, m = I.move, q = I.look; m[0] = e ? x : 0; m[1] = e ? z : 0; q[0] = e ? lx : 0; q[1] = e ? (I.invertY ? -ly : ly) : 0;
  };
  const now = a => act[id.get(a) ?? 63] === 1, was = a => prev[id.get(a) ?? 63] === 1, fresh = a => news[id.get(a) ?? 63] === 1;
  I.down = a => I.enabled && now(a); I.hit = a => I.enabled && (I.whole ? fresh(a) : now(a) && !was(a)); I.up = a => !now(a) && was(a); I.any = a => I.whole ? fresh(a) : now(a) && !was(a);
  return I;
}
