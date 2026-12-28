// Suits (W.suits, see briefs/suits.md): a sign for each, and their page in the loadout (loadout.js): all of them on a rack, the one he looks at beside it.
// The quick pick while H is held is in pick.js.
export const esc = t => String(t ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const list = W => W.suits?.list ?? [];
// one tall plate in the suit's own cloth, and on it the way its light runs. Drawn from what the suit does: never an animal, a letter or a skull
const LIGHT = {
  halflight: 'M20 7V34L9 58M20 34L31 58', mantle: 'M8 21H32M12 34V56M20 34V58M28 34V56', tideline: 'M31 8V29A11 11 0 1 1 20 18A7 7 0 1 1 13 27A4 4 0 0 1 20 26M20 47V58', ashen: 'M12 12V28M20 12V32M28 12V28M20 44V58',
  ironwake: 'M9 30V12H31V30M13 39H27M13 47H27M13 55H27', nightglass: 'M20 8L32 26L20 44L8 26ZM20 8V44M12 51L20 58L28 51', stormcoat: 'M20 8V58M11 18H29M13 27H27M16 36H24', longwatch: 'M11 21A9 9 0 1 0 29 21A9 9 0 1 0 11 21ZM20 37V43M20 50V58',
  quickstep: 'M11 26L29 13M11 41L29 28M11 56L29 43', bellringer: 'M17 11C10 14 11 34 7 44H17M23 11C30 14 29 34 33 44H23M20 51V58', vesper: 'M11 57L29 11M12 39L24 45', plumbline: 'M20 8V36M20 36L28 46L20 58L12 46Z',
  soot: 'M20 11C31 26 29 38 20 40C11 38 9 26 20 11ZM10 49H30M14 56H26', firstnight: 'M13 8V33M27 8V33M10 33H30V52H10Z', daybreak: 'M8 44H32M12 44A8 8 0 0 1 28 44M20 28V13M12 32L8 21M28 32L32 21', lattice: 'M20 12L31 19V33L20 40L9 33V19ZM20 40V57M9 33L20 26L31 33M20 26V12',
  rime: 'M20 9V57M20 24L10 15M20 24L30 15M20 42L10 51M20 42L30 51', loom: 'M12 10V56M20 10V56M28 10V56M8 20C14 16 26 24 32 20M8 33C14 37 26 29 32 33M8 46C14 42 26 50 32 46', portcullis: 'M17 10H9V44L17 56ZM23 10H31V44L23 56Z', murmur: 'M10 20H12M18 14H20M27 18H29M13 30H15M22 26H24M29 32H31M10 42H12M19 40H21M27 46H29M16 53H18' };
const CUT = 'M5 2H35L38 8V55L20 64L2 55V8Z', bare = id => String(id ?? '').toLowerCase().replace(/[^a-z]/g, '');
export const plate = q => { const [cloth, edge, light] = q.colours ?? []; return `<svg class="plate" viewBox="0 0 40 66" aria-hidden="true"><path d="${CUT}" fill="${esc(cloth ?? '#10181c')}" stroke="${esc(edge ?? '#8d948d')}" stroke-width="2"/><path d="${LIGHT[bare(q.id)] ?? 'M20 8V56'}" fill="none" stroke="${esc(light ?? '#ffb45c')}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
const shut = q => q.open === false, line = q => q.line ?? q.about ?? '';
// may he change at all? An open suit that he does not wear tells
export const barred = W => { const S = W.suits, q = list(W).find(o => o.id !== S.now?.id && !shut(o)); return q && S.can && !S.can(q.id) ? S.why || 'Not right now.' : ''; };
// the places on H, at most eight: what he put there, else the first open ones
export const quick = W => { const L = list(W), f = W.suits?.favourites; const own = Array.isArray(f) ? f.map(id => L.find(q => q.id === id)).filter(Boolean) : []; return (own.length ? own : L.filter(q => !shut(q))).slice(0, 8); };
const swatch = c => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 2H22V22H2Z" fill="${esc(c?.[0])}"/><path d="M2 22L22 2V22Z" fill="${esc(c?.[1])}"/><path d="M12 5V19" stroke="${esc(c?.[2])}" stroke-width="3" stroke-linecap="round"/></svg>`;
// how a suit gets around: a sign, a colour and one line for each kind. A row of the list says it itself (fly: 'cape' | 'wings' | 'thrust'); until all rows do, these two stand here
const FLY = {
  cape: ['Cape and line', '#ffb45c', 'M12 3C8 5 5 11 3 20L7.5 17.5L9.5 21L12 17.5L14.5 21L16.5 17.5L21 20C19 11 16 5 12 3ZM12 7V14'],
  wings: ['Wings', '#6fe3e6', 'M12 8V17M12 10C9 6 5 5 1.5 5.5C2 11 5 14.5 9.5 15.5M12 10C15 6 19 5 22.5 5.5C22 11 19 14.5 14.5 15.5'],
  thrust: ['Thrusters', '#ff8169', 'M5 11L12 3L19 11M12 3V13M7 15V20M12 17V22M17 15V20'],
  line: ['Line and walls', '#f3ede2', 'M4 2V22M4 6L9 9M20 3C20 11 16 17 8 18M8 18L11 14.5M8 18L12 20.5'] }, MEAN = { mantle: 'cape', tideline: 'line' };
export const flyOf = q => FLY[q?.fly ?? MEAN[q?.id]] ?? null;
export const flySign = f => f ? `<svg class="flysign" viewBox="0 0 24 24" aria-hidden="true" style="color:${f[1]}"><path d="${f[2]}"/></svg>` : '';
const badge = q => { const f = flyOf(q); return f ? `<p class="fly" style="--c:${f[1]}">${flySign(f)}<span><b>${f[0]}</b>${esc(q.ways?.[0] ?? '')}</span></p>` : ''; };
const WAYS = ['Moves', 'Fights', 'Weak at'];

export function createSuitPage(W, el) {
  let eye = null, word = ''; const rack = el.children[0], sheet = el.children[1], S = () => W.suits, find = id => list(W).find(q => String(q.id) === String(id)), worn = () => S().chosen ?? S().now?.id;
  function sheetOf() { const q = find(eye); if (!q) { sheet.innerHTML = colours(); return; } const on = q.id === worn(), kept = quick(W).includes(q), no = shut(q) ? '' : barred(W), F = q.finishes ?? [];
    sheet.innerHTML = `<div class="who">${plate(q)}<div><h3>${esc(q.name)}</h3><p>${esc(line(q))}</p></div></div>${badge(q)}
<p class="ways">${WAYS.map((w, i) => q.ways?.[i] && (i || !flyOf(q)) ? `<em>${w}</em><span>${esc(q.ways[i])}</span>` : '').join('')}${q.ability ? `<em>Its own</em><span>${esc(q.ability)}</span>` : ''}</p>
${shut(q) ? `<p class="lock">Not yours yet. ${esc(q.how ?? '')}</p>` : `<p class="acts">${on ? `<b>${q.id === S().now?.id ? 'You are wearing it' : 'It goes on when you go on'}</b>` : `<button class="act main" data-do="suit"${no ? ' disabled' : ''}>Wear it</button>`}${S().favour ? `<button class="act" data-do="favour" aria-pressed="${kept}">${kept ? 'Take it off the quick pick' : 'Put it on the quick pick'}</button>` : ''}</p>${word || (no && !on) ? `<p class="lock" role="status">${esc(word || no)}</p>` : ''}
${F.length > 1 ? `<div class="cloths" role="radiogroup" aria-label="Colours">${F.map((f, i) => `<label><input type="radio" name="hl-finish" value="${i}"${i === (q.finish ?? 0) ? ' checked' : ''}><span>${swatch(f.colours)}${esc(f.name)}</span></label>`).join('')}</div>` : ''}`}${list(W).indexOf(q) === 0 ? colours() : ''}`; }
  // colours that the ward gave him (W.world.finishes): they go on his first suit
  function colours() { const F = W.world?.finishes; return F?.filter(q => q.have).length > 1 || F?.length && !list(W).length ? `<h3 class="more">Won in the ward</h3>${F.map(q => `<div class="part${q.on ? ' have' : q.have ? '' : ' far'}"><span>${esc(q.name)}<small>${esc(q.how ?? '')}</small></span>${q.on ? '<i>Worn</i>' : q.have ? `<button class="act" data-do="wear" data-id="${esc(q.id)}">Wear</button>` : '<i>Not won yet</i>'}</div>`).join('')}` : ''; }
  function rackOf() { const L = list(W), all = S()?.all; rack.innerHTML = L.length < 2 ? '' : `<div class="hooks${L.length < 5 ? ' few' : ''}" style="--n:${L.length}" role="radiogroup" aria-label="Suits">${L.map(q => `<label class="${shut(q) ? 'far' : ''}${q.id === worn() ? ' have' : ''}"><input type="radio" name="hl-suit" value="${esc(q.id)}"${String(q.id) === String(eye) ? ' checked' : ''}><span>${plate(q)}${esc(q.name)}${flyOf(q) ? `<small>${flySign(flyOf(q))}${flyOf(q)[0]}</small>` : ''}</span></label>`).join('')}</div>${typeof all === 'boolean' && S().openAll && L.some(q => !q.free) ? `<div class="row" data-k="allSuits"><span id="hl-allSuits">All suits open<small>Off: they are earned one by one.</small></span><span class="pick" role="radiogroup" aria-labelledby="hl-allSuits">${[[false, 'Off'], [true, 'On']].map(([v, t]) => `<label><input type="radio" name="hl-allSuits" value="${v}"${v === all ? ' checked' : ''}><span>${t}</span></label>`).join('')}</span></div>` : ''}`; el.classList.toggle('alone', L.length < 2); }
  const show = () => { if (list(W).length < 2) eye = null; else if (!find(eye)) eye = worn() ?? list(W)[0].id; rackOf(); sheetOf(); };
  return { show, forget() { eye = null; word = ''; }, look(id) { eye = id; word = ''; sheetOf(); },
    // each says where the focus should go afterwards
    put() { const q = find(eye); if (q && !S().set?.(q.id)) word = S().why || 'Not right now.'; else word = ''; show(); return '[data-do=favour]'; },
    favour() { const q = find(eye); if (q && S().favour?.(q.id, !quick(W).includes(q)) === false) word = S().why || 'The quick pick is full. Take one off first.'; else word = ''; show(); return '[data-do=favour]'; },
    cloth(n) { const q = find(eye); if (q) S().finish?.(q.id, +n); show(); return '[name=hl-finish]:checked'; }, all(v) { S().openAll?.(v); show(); return '[name=hl-allSuits]:checked'; } };
}
