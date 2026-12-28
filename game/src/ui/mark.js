// The wordmark, drawn here from one idea: a black line edged with light, the one on his helmet, cuts every letter. It is his name, too: Blackline.
// The O of BEYOND is the helmet itself. The line runs on down and splits the second word.
// Units: capitals are 100 high. LINE is where the light stands, measured from the left edge of the B.
// The second word, in two halves: left and right of the line. Another name is a change here and nowhere else in the interface: every letter is drawn below and the spacing fits itself
export const SECOND = ['CYBER', 'PUNK'];
export const LINE = 314, WIDE = 570, TALL = 150;
const B = 'M0 0H21V100H0Z M26 0H51C68 0 76 10 76 25.5C76 36 71 44 63 47.5C74 51.5 81 60.5 81 73C81 90 70 100 52 100H26Z M26 19V38.5H46.5C52.5 38.5 55 34.8 55 28.7C55 22.5 52.5 19 46.5 19Z M26 57V81H49C56 81 59.5 76.6 59.5 69C59.5 61.4 56 57 49 57Z';
const E = 'M0 0H21V100H0Z M26 0H67V20H26Z M26 39.5H60V58.5H26Z M26 80H67V100H26Z';
const Y = 'M0 0H25L44 37.5V100H33V60Z M93 0H68L49 37.5V100H60V60Z';
const N = 'M0 0H21V100H0Z M26 0H42L64 59V100H48L26 41Z M69 0H90V100H69Z';
const D = 'M0 0H21V100H0Z M26 0H47C75 0 88 18.5 88 50C88 81.5 75 100 47 100H26Z M26 20V80H44.5C60 80 66 70.5 66 50C66 29.5 60 20 44.5 20Z';
// the helmet: a smooth egg, a little fuller above the middle, in two halves either side of the light
export const EGG_L = 'M-6 -3C-32 -2 -48 18 -48 46C-48 76 -30 101 -6 103Z', EGG_R = 'M6 -3C32 -2 48 18 48 46C48 76 30 101 6 103Z';
const at = [[B, 0], [E, 95], [Y, 170], [N, 376], [D, 482]];
// second line: single strokes, 26 high
const S = { A: ['M0 26L10 0L20 26M4 17H16', 20], B: ['M0 0V26H10C15.5 26 18 23.6 18 19.4C18 15.2 15.5 12.8 10 12.8H0M10 12.8C14 12.8 16 10.6 16 6.4C16 2.2 14 0 10 0H0', 18], C: ['M20 4.5C17.5 1.5 14.5 0 11.5 0C4.5 0 0 5.3 0 13C0 20.7 4.5 26 11.5 26C14.5 26 17.5 24.5 20 21.5', 20], D: ['M0 0V26H8C15.5 26 20 21.4 20 13C20 4.6 15.5 0 8 0Z', 20], E: ['M15 0H0V26H15M0 13H12', 15], F: ['M0 26V0H15M0 13H12', 15], G: ['M20 4.5C17.5 1.5 14.5 0 11.5 0C4.5 0 0 5.3 0 13C0 20.7 4.5 26 11.5 26C15 26 18 24.8 20.5 22.5V13.5H12', 20.5], H: ['M0 0V26M17 0V26M0 13H17', 17], I: ['M0 0V26', 0], J: ['M12 0V18.5C12 23.6 9.6 26 6 26C2.4 26 0 23.8 0 19.5', 12], K: ['M0 0V26M17 0L0 15M6.5 9.5L18 26', 18], L: ['M0 0V26H14', 14], M: ['M0 26V0L11 15L22 0V26', 22], N: ['M0 26V0L18 26V0', 18], O: ['M11.5 0C4.5 0 0 5.3 0 13C0 20.7 4.5 26 11.5 26C18.5 26 23 20.7 23 13C23 5.3 18.5 0 11.5 0Z', 23], P: ['M0 26V0H10C15 0 17.5 2.8 17.5 7.6C17.5 12.4 15 15.2 10 15.2H0', 17.5], Q: ['M11.5 0C4.5 0 0 5.3 0 13C0 20.7 4.5 26 11.5 26C18.5 26 23 20.7 23 13C23 5.3 18.5 0 11.5 0ZM14 18L22 27', 23], R: ['M0 26V0H10C15 0 17.5 2.6 17.5 7.2C17.5 11.8 15 14.4 10 14.4H0M9.5 14.4L18.5 26', 18.5], S: ['M16.5 4C14.5 1.4 12 0 8.8 0C4.4 0 1.5 2.4 1.5 6.2C1.5 14.6 17 10.6 17 19.4C17 23.4 13.8 26 9 26C5.2 26 2 24.4 0 21.2', 17], T: ['M0 0H19M9.5 0V26', 19], U: ['M0 0V16C0 22.6 3.6 26 9 26C14.4 26 18 22.6 18 16V0', 18], V: ['M0 0L10 26L20 0', 20], W: ['M0 0L7 26L14 5L21 26L28 0', 28], X: ['M0 0L19 26M19 0L0 26', 19], Y: ['M0 0L10 13.5L20 0M10 13.5V26', 20], Z: ['M0 0H17L0 26H17', 17] };
// one half: as wide apart as its side of the line allows, at most 46
const word = (s, room) => { const own = [...s].reduce((n, c) => n+S[c][1], 0), gap = Math.min(46, (room-own)/Math.max(1, s.length-1)); let o = '', x = 0; for (const c of s) { o += `<path d="${S[c][0]}" transform="translate(${x.toFixed(1)} 0)"/>`; x += S[c][1]+gap; } return [o, x-gap]; };
export function wordmark() {
  const half = word(SECOND[0], 244), light = word(SECOND[1], 234);
  return `<svg class="mark" viewBox="-4 -6 ${WIDE+8} ${TALL+10}" role="img" aria-label="Beyond: ${SECOND[0][0]+(SECOND[0].slice(1)+SECOND[1]).toLowerCase()}"><defs>
<linearGradient id="hlA" gradientUnits="userSpaceOnUse" x1="0" x2="${WIDE}" y1="0" y2="0"><stop offset="0" stop-color="#8fa3a3"/><stop offset=".36" stop-color="#b9c0b8"/><stop offset="${LINE/WIDE-.002}" stop-color="#d9c7a6"/><stop offset="${LINE/WIDE}" stop-color="#ffe3b4"/><stop offset=".74" stop-color="#f6efe2"/><stop offset="1" stop-color="#f3ede2"/></linearGradient></defs>
<g fill="url(#hlA)" fill-rule="evenodd">${at.map(([d, x], i) => `<path class="ch c${i}" d="${shift(d, x)}"/>`).join('')}<path class="ch eggL" d="${shift(EGG_L, LINE)}"/><path class="ch eggR" d="${shift(EGG_R, LINE)}"/></g>
<g class="sub" fill="none" stroke-width="5.2" stroke-linejoin="miter" stroke-miterlimit="3"><g class="half" transform="translate(${LINE-22-half[1]} 122)">${half[0]}</g><g class="light" transform="translate(${LINE+22} 122)">${light[0]}</g></g></svg>`;
}
// moves an absolute path sideways, so one gradient can run across the whole word
function shift(d, x) { return d.replace(/([MLHVCZ])([^MLHVCZ]*)/g, (_, c, a) => { const n = a.trim() ? a.trim().replace(/(\d)-/g, '$1 -').split(/[\s,]+/).map(Number) : []; if (c === 'V' || c === 'Z') return c+n.join(' '); if (c === 'H') return c+n.map(q => q+x).join(' '); return c+n.map((q, i) => i%2 ? q : q+x).join(' '); }); }
