// The wordmark, drawn here from one idea: a vertical line of light, the one on his helmet, cuts every letter.
// The O of BEYOND is the helmet itself. The line runs on down and splits HALF from LIGHT.
// Units: capitals are 100 high. LINE is where the light stands, measured from the left edge of the B.
export const LINE = 314, WIDE = 570, TALL = 150;
const B = 'M0 0H21V100H0Z M26 0H51C68 0 76 10 76 25.5C76 36 71 44 63 47.5C74 51.5 81 60.5 81 73C81 90 70 100 52 100H26Z M26 19V38.5H46.5C52.5 38.5 55 34.8 55 28.7C55 22.5 52.5 19 46.5 19Z M26 57V81H49C56 81 59.5 76.6 59.5 69C59.5 61.4 56 57 49 57Z';
const E = 'M0 0H21V100H0Z M26 0H67V20H26Z M26 39.5H60V58.5H26Z M26 80H67V100H26Z';
const Y = 'M0 0H25L44 37.5V100H33V60Z M93 0H68L49 37.5V100H60V60Z';
const N = 'M0 0H21V100H0Z M26 0H42L64 59V100H48L26 41Z M69 0H90V100H69Z';
const D = 'M0 0H21V100H0Z M26 0H47C75 0 88 18.5 88 50C88 81.5 75 100 47 100H26Z M26 20V80H44.5C60 80 66 70.5 66 50C66 29.5 60 20 44.5 20Z';
// the helmet: a smooth egg, a little fuller above the middle, in two halves either side of the light
export const EGG_L = 'M-4 -3C-32 -2 -48 18 -48 46C-48 76 -30 101 -4 103Z', EGG_R = 'M4 -3C32 -2 48 18 48 46C48 76 30 101 4 103Z';
const at = [[B, 0], [E, 95], [Y, 170], [N, 376], [D, 482]];
// second line: single strokes, 26 high
const S = { H: 'M0 0V26M17 0V26M0 13H17', A: 'M0 26L10 0L20 26M4 17H16', L: 'M0 0V26H14', F: 'M0 26V0H15M0 13H12', I: 'M0 0V26', G: 'M20 4.5C17.5 1.5 14.5 0 11.5 0C4.5 0 0 5.3 0 13C0 20.7 4.5 26 11.5 26C15 26 18 24.8 20.5 22.5V13.5H12', T: 'M0 0H19M9.5 0V26' };
const word = (s, x, gap) => { let o = ''; const w = { H: 17, A: 20, L: 14, F: 15, I: 0, G: 20.5, T: 19 }; for (const c of s) { o += `<path d="${S[c]}" transform="translate(${x} 0)"/>`; x += w[c]+gap; } return [o, x-gap]; };
export function wordmark() {
  const gap = 40.9, half = word('HALF', 0, gap), light = word('LIGHT', 0, gap);
  return `<svg class="mark" viewBox="-4 -6 ${WIDE+8} ${TALL+10}" role="img" aria-label="Beyond: Halflight"><defs>
<linearGradient id="hlA" gradientUnits="userSpaceOnUse" x1="0" x2="${WIDE}" y1="0" y2="0"><stop offset="0" stop-color="#8fa3a3"/><stop offset=".36" stop-color="#b9c0b8"/><stop offset="${LINE/WIDE-.002}" stop-color="#d9c7a6"/><stop offset="${LINE/WIDE}" stop-color="#ffe3b4"/><stop offset=".74" stop-color="#f6efe2"/><stop offset="1" stop-color="#f3ede2"/></linearGradient></defs>
<g fill="url(#hlA)" fill-rule="evenodd">${at.map(([d, x], i) => `<path class="ch c${i}" d="${shift(d, x)}"/>`).join('')}<path class="ch eggL" d="${shift(EGG_L, LINE)}"/><path class="ch eggR" d="${shift(EGG_R, LINE)}"/></g>
<g class="sub" fill="none" stroke-width="5.2" stroke-linejoin="miter"><g class="half" transform="translate(${LINE-22-half[1]} 122)">${half[0]}</g><g class="light" transform="translate(${LINE+22} 122)">${light[0]}</g></g></svg>`;
}
// moves an absolute path sideways, so one gradient can run across the whole word
function shift(d, x) { return d.replace(/([MLHVCZ])([^MLHVCZ]*)/g, (_, c, a) => { const n = a.trim() ? a.trim().replace(/(\d)-/g, '$1 -').split(/[\s,]+/).map(Number) : []; if (c === 'V' || c === 'Z') return c+n.join(' '); if (c === 'H') return c+n.map(q => q+x).join(' '); return c+n.map((q, i) => i%2 ? q : q+x).join(' '); }); }
