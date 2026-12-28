// Who wears what. With the crowd kit (assets/cast/kit.json, by the character artist) a person is put together from its parts; without it everybody is the one civilian in different colours.
import { rng } from '../engine/math.js';
export const SLOTS = 'skin hair top trim bottom shoes accent eyewhite iris lips metal umbrella strip leather hat bag'.split(' ');
const I = Object.fromEntries(SLOTS.map((s, i) => [s, i]));
// linear light. No coral or orange: that is how the player tells the Choir from a neighbour
const C = {
  skin: [[.60, .40, .30], [.50, .31, .21], [.40, .215, .135], [.29, .15, .09], [.17, .085, .052], [.105, .052, .032], [.54, .35, .23], [.44, .25, .16]],
  hair: [[.012, .010, .010], [.03, .018, .012], [.06, .032, .018], [.13, .060, .026], [.02, .02, .03], [.05, .022, .012]], grey: [[.30, .29, .28], [.20, .19, .18], [.42, .41, .39]],
  top: [[.050, .075, .140], [.085, .115, .070], [.120, .030, .055], [.030, .120, .125], [.150, .150, .155], [.300, .270, .210], [.028, .028, .032], [.190, .150, .060], [.085, .060, .130], [.17, .27, .36], [.045, .170, .110], [.36, .33, .29], [.22, .20, .055], [.07, .10, .19]],
  bottom: [[.060, .058, .066], [.035, .045, .080], [.090, .075, .058], [.022, .022, .026], [.110, .110, .110], [.10, .115, .085], [.13, .10, .13]], shoes: [[.075, .055, .045], [.020, .020, .020], [.260, .250, .230], [.06, .035, .03]],
  accent: [[.420, .330, .120], [.060, .230, .260], [.330, .300, .260], [.120, .180, .070], [.200, .060, .130], [.050, .050, .060], [.46, .44, .38]], umbrella: [[.10, .22, .24], [.34, .06, .10], [.42, .33, .07], [.028, .030, .036], [.23, .11, .21], [.44, .42, .38], [.06, .11, .24], [.10, .26, .16]],
  hat: [[.10, .09, .10], [.045, .17, .175], [.33, .30, .25], [.040, .058, .105], [.11, .135, .062], [.30, .26, .08]], bag: [[.16, .12, .08], [.040, .058, .105], [.12, .05, .07], [.30, .29, .26], [.11, .135, .062], [.045, .17, .175]]
};
// What a role puts on. Lists of part names, tried in order of taste; a part the kit does not have (yet) is passed over, so new batches of the kit turn up in the street by themselves
const ANY = { head: /^head_/, hair: /^(hair|hat)_/, top: /^top_(?!apron|bib)/, bottom: /^bottom_/, shoes: /^shoes_/, bag: /^bag_|^pack|satchel/ };
const WEAR = {
  vendor: { top: ['apron', 'apron', 'apron', 'bib', 'sweater'] }, cook: { top: ['apron'], hair: ['cap', 'bun', 'scarf', 'short', 'beanie'] }, server: { top: ['apron', 'sweater', 'tunic'], bottom: ['trousers', 'slim', 'skirt'], shoes: ['low'] },
  sweeper: { top: ['raincoat'], hair: ['rain', 'cap'], bottom: ['loose', 'trousers'], shoes: ['boots'], colours: { top: [.40, .42, .11], trim: [.028, .030, .036] } }, fitter: { top: ['work', 'bib'], hair: ['hard', 'cap'], bottom: ['trousers', 'loose'], shoes: ['boots'], colours: { top: [.045, .125, .150], hat: [.42, .40, .12] } },
  courier: { top: ['hoodie', 'work', 'raincoat'], hair: ['cap', 'beanie', 'short'], bottom: ['slim', 'trousers'], bag: ['box', 'pack', 'satchel'] }, busker: { top: ['long', 'sweater', 'work'], hair: ['scarf', 'bob', 'curls', 'long'], bottom: ['loose', 'trousers'] }, dancer: { top: ['sweater', 'tunic', 'raincoat', 'work'], bottom: ['skirt', 'skirt', 'trousers', 'slim'], shoes: ['low'] },
  old: { hair: ['bun', 'thin', 'bob', 'scarf', 'thin', 'cap', 'short'], bottom: ['loose', 'skirt', 'trousers'] }, docker: { top: ['work', 'work', 'bib', 'hoodie'], hair: ['cap', 'beanie', 'short', 'hard'], bottom: ['trousers', 'loose'], shoes: ['boots'] },
  child: { top: ['raincoat', 'hoodie', 'sweater', 'work'], hair: ['bob', 'short', 'bun', 'cap', 'curls'], bottom: ['trousers', 'loose'] }, small: { top: ['raincoat', 'hoodie'], hair: ['rain', 'bob', 'beanie'], bottom: ['loose'], shoes: ['boots'] }, any: { top: ['raincoat', 'raincoat', 'hoodie', 'hoodie', 'sweater', 'sweater', 'long', 'long', 'tunic', 'work'] }
};
const AS = { child: 'child', small: 'small_child', old: 'elder' }, BODIES = ['average', 'average', 'slim', 'curvy', 'broad', 'heavy'], ROD = new Set(['umbrella', 'broom', 'ladle', 'torch', 'cane', 'sticks', 'sack', 'kiteling']);
// what still looks right on a chair: a skirt or a long coat does not
const SEAT = { top: ['work', 'hoodie', 'sweater', 'bib'], bottom: ['trousers', 'loose', 'slim'] };
export const grips = thing => ROD.has(thing);
export function createLooks(kit) {
  const K = kit.colours ?? {}, names = Object.keys(kit.parts ?? {}), full = names.length > 0, by = {}; for (const s in ANY) by[s] = names.filter(n => ANY[s].test(n)); const L = { by };
  const has = (slot, word) => by[slot].find(n => n.split('_').slice(1).join('_') === word || n.includes(word)), old = by.head.filter(n => kit.parts[n].age === 'old'), young = by.head.filter(n => kit.parts[n].age === 'child'), grown = by.head.filter(n => !old.includes(n) && !young.includes(n));
  L.make = (role, seed, over = {}) => {
    const r = rng(Math.imul(seed+1, 2654435761)>>>0), pick = l => l[Math.floor(r()*l.length)], W = WEAR[role] ?? WEAR.any; r(); let build = over.build ?? AS[role] ?? pick(BODIES); const kid = build === 'child' || build === 'small_child', shrink = kid && !kit.builds?.[build], size = (over.size ?? .955+r()*.09)*(shrink ? build === 'child' ? .74 : .60 : 1);
    const heads = kid ? young : build === 'elder' ? old : grown, pieces = [], hands = full ? { L: ['handL_open', 'handL_grip'].map(n => kit.pieces[n]), R: ['handR_open', 'handR_grip'].map(n => kit.pieces[n]) } : null, worn = {}; let head = null;
    if (full) { for (const slot of ['head', 'hair', 'top', 'bottom', 'shoes', 'bag']) { if (slot === 'bag' && !W.bag && (kid || r() > .16)) continue; let n = over.parts?.[slot] && has(slot, over.parts[slot]); if (!n && over.seat && SEAT[slot]) { const l = SEAT[slot].filter(w => !W[slot] || W[slot].includes(w)), m = (l.length ? l : SEAT[slot]).map(w => has(slot, w)).filter(Boolean); n = m.length ? pick(m) : null; } if (!n && W[slot]) { const l = W[slot].map(w => has(slot, w)).filter(Boolean); n = l.length ? pick(l) : null; } n ??= pick(slot === 'head' && heads.length ? heads : by[slot]); if (!n) continue; worn[slot] = n; pieces.push(kit.pieces[n]); if (slot === 'head') head = kit.parts[n]; } } else pieces.push(kit.pieces.civilian);
    if (!kit.builds?.[build]) build = 'average'; const age = head?.age === 'old' || build === 'elder', out = new Float32Array(64), set = (s, c, j = 1, w = 0) => { const o = I[s]*4; for (let k = 0; k < 3; k++) out[o+k] = c[k]*j; out[o+3] = w; }, tone = () => .82+r()*.36;
    (kit.palette ?? []).forEach((p, i) => set(SLOTS[i], p.color)); if (!full) { set('eyewhite', [.62, .60, .56]); set('iris', [.05, .03, .02]); set('metal', [.34, .34, .35]); set('strip', [.74, .74, .66]); set('leather', [.06, .038, .028]); set('trim', [.075, .085, .10]); }
    // a head keeps its own skin most of the time; the rest take a neighbouring one, so that few heads make many people
    const s0 = head?.skin, near = s0 ? C.skin.filter(c => Math.abs(Math.log(c[0]/s0[0])) < .55) : C.skin, skin = over.skin ?? (s0 && (r() < .4 || !near.length) ? s0 : pick(near)), sk = .94+r()*.12; set('skin', skin, sk); set('lips', [skin[0]*.86, skin[1]*.60, skin[2]*.62], sk); set('iris', pick([[.05, .03, .02], [.09, .05, .025], [.03, .02, .015], [.06, .075, .05], [.05, .07, .09]]));
    set('hair', age ? pick(K.grey ?? C.grey) : pick(r() < .5 ? C.hair : K.hair ?? C.hair)); const want = { ...W.colours, ...over.colours }; for (const s of ['top', 'bottom', 'shoes', 'accent', 'umbrella', 'hat', 'bag']) set(s, want[s] ?? pick(C[s]), want[s] ? 1 : tone()); set('trim', want.trim ?? pick(K.trim ?? [[.075, .085, .10]]), tone());
    const w = r(), coat = /raincoat/.test(worn.top ?? ''); out[I.top*4+3] = coat || W.colours?.top ? 0 : w < .52 ? 0 : w < .64 ? 1 : w < .82 ? 2 : 4; if (r() < .12) out[I.bottom*4+3] = 2; return { build, size, pieces, hands, colours: out, worn, sits: !/skirt/.test(worn.bottom ?? '') && !/raincoat|long|tunic|apron/.test(worn.top ?? ''), id: Object.values(worn).join('+')+build, age, kid };
  };
  return L;
}
