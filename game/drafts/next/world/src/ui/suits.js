// Suits (W.suits, see briefs/suits.md): a sign for each, and how each gets around. Their page is in loadout.js, the quick pick while H is held in pick.js.
export const esc = t => String(t ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const list = W => W.suits?.list ?? [];
// one tall plate in the suit's own cloth, and on it the way its light runs. Drawn from what the suit does: never an animal, a letter or a skull
const LIGHT = {
  blackline: 'M20 8V26M20 34V37M20 45V58', curfew: 'M20 12V34L28 43M20 55H20.1', eavesdrop: 'M13 21A12 12 0 0 1 13 43M19 13A20 20 0 0 1 19 51M9 32H9.1', overcast: 'M9 21H25M15 32H31M9 43H25', pilot: 'M20 11C29 23 28 35 20 39C12 35 11 23 20 11M20 48V57', kiln: 'M10 18H30V28H10ZM13 39H27M13 47H27M13 55H27',
  halflight: 'M20 7V34L9 58M20 34L31 58', mantle: 'M8 21H32M12 34V56M20 34V58M28 34V56', tideline: 'M31 8V29A11 11 0 1 1 20 18A7 7 0 1 1 13 27A4 4 0 0 1 20 26M20 47V58', ashen: 'M12 12V28M20 12V32M28 12V28M20 44V58',
  ironwake: 'M9 30V12H31V30M13 39H27M13 47H27M13 55H27', nightglass: 'M20 8L32 26L20 44L8 26ZM20 8V44M12 51L20 58L28 51', stormcoat: 'M13 46L33 53M17 36L31 41M21 26L30 29M27 27L30 18', longwatch: 'M11 21A9 9 0 1 0 29 21A9 9 0 1 0 11 21ZM20 37V43M20 50V58',
  quickstep: 'M11 26L29 13M11 41L29 28M11 56L29 43', bellringer: 'M17 11C10 14 11 34 7 44H17M23 11C30 14 29 34 33 44H23M20 51V58', vesper: 'M11 57L29 11M12 39L24 45', plumbline: 'M20 8V36M20 36L28 46L20 58L12 46Z',
  soot: 'M20 11C31 26 29 38 20 40C11 38 9 26 20 11ZM10 49H30M14 56H26', firstnight: 'M13 8V33M27 8V33M10 33H30V52H10Z', daybreak: 'M8 44H32M12 44A8 8 0 0 1 28 44M20 28V13M12 32L8 21M28 32L32 21', lattice: 'M20 12L31 19V33L20 40L9 33V19ZM20 40V57M9 33L20 26L31 33M20 26V12',
  rime: 'M20 9V57M20 24L10 15M20 24L30 15M20 42L10 51M20 42L30 51', loom: 'M12 10V56M20 10V56M28 10V56M8 20C14 16 26 24 32 20M8 33C14 37 26 29 32 33M8 46C14 42 26 50 32 46', portcullis: 'M17 10H9V44L17 56ZM23 10H31V44L23 56Z', murmur: 'M10 20H12M18 14H20M27 18H29M13 30H15M22 26H24M29 32H31M10 42H12M19 40H21M27 46H29M16 53H18' };
const CUT = 'M5 2H35L38 8V55L20 64L2 55V8Z', bare = id => String(id ?? '').toLowerCase().replace(/[^a-z]/g, '');
export const plate = q => { const [cloth, edge, light] = q.colours ?? []; return `<svg class="plate" viewBox="0 0 40 66" aria-hidden="true"><path d="${CUT}" fill="${esc(cloth ?? '#10181c')}" stroke="${esc(edge ?? '#8d948d')}" stroke-width="2"/><path d="${LIGHT[bare(q.id)] ?? 'M20 8V56'}" fill="none" stroke="${esc(light ?? '#ffb45c')}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
// how a suit gets around: a name, a colour, a sign, one line, and the light behind him in the loadout. A row of the list says which (fly: 'cape' | 'wings' | 'line' | 'thrust'); a row that does not say is one of the first two, and they climb on the line
export const FLY = {
  cape: { name: 'Cape and line', color: '#ffb45c', sign: 'M8.5 4.5L12 1.5L15.5 4.5M12 1.5V9M12 9C8 10.5 4.5 15 3.5 21.5C9 19.5 15 19.5 20.5 21.5C19.5 15 16 10.5 12 9Z', line: 'The line takes you up and across. Every fall becomes speed.', tone: [1, .5, .14] },
  wings: { name: 'Wings', color: '#6fe3e6', sign: 'M12 8V17M12 10C9 6 5 5 1.5 5.5C2 11 5 14.5 9.5 15.5M12 10C15 6 19 5 22.5 5.5C22 11 19 14.5 14.5 15.5', line: 'Launch from the street, glide, climb on beats of light.', tone: [.16, .82, .92] },
  line: { name: 'Line and feet', color: '#a6db83', sign: 'M20 3L11 12.5M14.5 3H20V8.5M2.5 21L7 16.5H11.5L15.5 21H21.5', line: 'Runs, climbs, swings on the line. No wings.', tone: [.36, .78, .26] },
  thrust: { name: 'Thrusters', color: '#8aabff', sign: 'M5 11L12 3L19 11M12 3V13M7 15V20M12 17V22M17 15V20', line: 'Free flight. Take off, hover, boost, brake, land running.', tone: [.22, .42, 1] } };
export const flyOf = q => FLY[q?.fly ?? 'cape'] ?? null;
export const flySign = f => f ? `<svg class="flysign" viewBox="0 0 24 24" aria-hidden="true" style="color:${f.color}"><path d="${f.sign}"/></svg>` : '';
export const shut = q => q.open === false;
// may he change at all? An open suit that he does not wear tells
export const barred = W => { const S = W.suits, q = list(W).find(o => o.id !== S.now?.id && !shut(o)); return q && S.can && !S.can(q.id) ? S.why || 'Not right now.' : ''; };
// the places on H, at most eight: what he put there, else the first open ones
export const quick = W => { const L = list(W), f = W.suits?.favourites; const own = Array.isArray(f) ? f.map(id => L.find(q => q.id === id)).filter(Boolean) : []; return (own.length ? own : L.filter(q => !shut(q))).slice(0, 8); };
export const swatch = c => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 2H22V22H2Z" fill="${esc(c?.[0])}"/><path d="M2 22L22 2V22Z" fill="${esc(c?.[1])}"/><path d="M12 5V19" stroke="${esc(c?.[2])}" stroke-width="3" stroke-linecap="round"/></svg>`;
