// Small signs for what happens in the streets, all in one hand: strokes in a box from -8 to 8, y down. The radar draws them on its canvas,
// the lists and the panel as SVG, so that a sign means the same thing everywhere.
const dot = (x, y, r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 ${-r*2} 0`;
export const SIGN = {
  crime: 'M0 -6.5L6.5 0L0 6.5L-6.5 0Z', robbery: 'M-2.4 -3.4C-3 -.8 -6.4 .8 -5.4 6H5.4C6.4 .8 3 -.8 2.4 -3.4ZM-3.6 -6.4L-2.4 -3.4H2.4L3.6 -6.4Z', shakedown: 'M0 -7V1.4M-4.4 -3L0 1.4L4.4 -3M-6.4 5.8H6.4', chase: 'M-6 -5.4L-.6 0L-6 5.4M.6 -5.4L6 0L.6 5.4',
  vehicle: `M-7 2.4H7V-.6L5.2 -3.8H2.2V2.4M-3 -.6V-6.4M-6 -4.6L-4.8 -3.8M0 -4.6L-1.2 -3.8${dot(-4.2, 5, 1.7)}${dot(4.2, 5, 1.7)}`, breakin: 'M-6.4 -6.4H6.4V6.4H-6.4ZM0 -6.4V6.4M-6.4 0H6.4M2 2L4.6 4.6M4.6 2L2 4.6', drone: `M-3 -3L3 3M3 -3L-3 3${dot(-4.8, -4.8, 2)}${dot(4.8, -4.8, 2)}${dot(-4.8, 4.8, 2)}${dot(4.8, 4.8, 2)}`,
  hostage: `${dot(0, -4.4, 2.4)}M-5.4 6.6C-5.4 -.6 5.4 -.6 5.4 6.6M-6.6 3.4H6.6`, gang: `${dot(0, -3.8, 2.4)}${dot(-4.4, 3.6, 2.4)}${dot(4.4, 3.6, 2.4)}`, ambush: 'M0 -6.6V1.6M0 5.6V6', duel: 'M-6 6L5.6 -5.6M6 6L-5.6 -5.6M-6.4 1.6L-1.6 6.4M6.4 1.6L1.6 6.4', patrol: 'M-5.4 0L0 -5.4L5.4 0M-5.4 6L0 .6L5.4 6',
  boss: 'M-6 6.6V-.6C-6 -8.4 6 -8.4 6 -.6V6.6L0 2.6Z', rescue: 'M0 6.2C-10 -.4 -4.6 -8 0 -2.8C4.6 -8 10 -.4 0 6.2Z', foe: dot(0, 0, 3.4) };
const LIKE = { help: 'rescue', move: 'chase', drones: 'drone', gangs: 'gang', thieves: 'robbery', courier: 'drone', trouble: 'rescue' };      // the last five are ids of free roam's cases, whose spots carry these signs
// the sign for a spot of W.roam: its own kind, else the family it names in `icon`
export const signOf = s => SIGN[s?.kind] ? s.kind : LIKE[s?.kind] ?? (SIGN[s?.icon] ? s.icon : LIKE[s?.icon] ?? 'crime');
export const known = kind => !!(SIGN[kind] || LIKE[kind]);
export const sign = (name, cls = '') => `<svg class="sg ${cls}" viewBox="-9 -9 18 18" aria-hidden="true"><path d="${SIGN[name] ?? SIGN.crime}"/></svg>`;
// how grave it is: up to three small strokes of light
export const grave = level => { const n = Math.max(1, Math.min(3, Math.ceil((level ?? 1)*.6))); return `<i class="gv" data-n="${n}">${'<u></u>'.repeat(n)}</i>`; };
export const tint = s => s.state === 'won' ? '#ffe3b4' : s.state === 'lost' || s.state === 'fading' ? '#9fb0ad' : s.kind === 'boss' || s.state === 'hot' || (s.level ?? 1) >= 4 ? '#ff8169' : '#ffb45c';
