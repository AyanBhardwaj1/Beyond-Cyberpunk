// How to play, taught one thing at a time: a hint appears when its moment comes and goes for good once it has been done.
// `when` sees a small picture of the situation, `done` is an event or a test. The order here is the order of importance.
const HINTS = [
  { id: 'parry', duel: 1, when: c => c.blow < 1.1, done: 'parry', text: g => `${g('parry')} Parry, just as the falling line turns white` },
  { id: 'takedown', when: c => c.prey && !c.fight, done: 'takedown', text: g => `${g('strike')} Take them down now, while they can't see you` },
  { id: 'strike', duel: 1, when: c => c.fight && c.foe < 7, done: c => c.struck, text: g => `${g('strike')} Strike as the mark closes, right on the beat` },
  { id: 'move', when: c => c.time > .8 && c.ground, done: c => c.gone > 3, text: (g, d) => d === 'keys' || d === 'pad' ? `${g('move')} Run<br>${g('look')} Look\u00a0around` : `${g('move')} Run<br>${d === 'mouse' ? 'Move the mouse' : 'Slide on the trackpad'} to look around` },
  { id: 'jump', needs: 'move', when: c => c.ground && !c.fight, done: 'jump', text: g => `${g('jump')} Jump` },
  { id: 'launch', needs: 'jump', when: c => c.ground && !c.fight && c.lumen > 20, done: c => c.rise > 14, text: g => `Hold ${g('jump')} until the light gathers, then let go` },
  { id: 'glide', needs: 'jump', when: c => c.drop > 6 && !c.gliding, done: 'glide', text: (g, d) => d === 'pad' ? `Hold ${g('glide')} in the air to open the fins` : `${g('jump')} again in the air opens the fins` },
  { id: 'dive', needs: 'glide', when: c => c.gliding && c.drop > 9 && c.air > 1.5, done: c => c.dived, text: g => `Hold ${g('crouch')} to dive. Let go and pull back to climb` },
  { id: 'skim', needs: 'glide', when: c => c.gliding && c.lumen < 97, done: 'skim', text: () => 'Pass close to a sign or a lamp to drink its light' },
  { id: 'lark', needs: 'glide', when: c => c.skiff && c.drop > 14, done: 'skiff', kind: 'call', text: g => `${g('skiff')} calls the Lark, your skiff. Even up here` },
  // on the skiff these four and nothing else (`ride`)
  { id: 'fly', ride: 1, when: () => true, done: c => c.rode > 6 && c.fast > 12, text: g => `${g('ahead')} Faster ${g('back')} Slower<br>It goes where you look` },
  { id: 'spur', ride: 1, needs: 'fly', when: c => c.rode > 8 && c.lumen > 30, done: 'skiff', kind: 'boost', text: g => `Hold ${g('dash')} to burn light for speed` },
  { id: 'leap', ride: 1, needs: 'spur', when: c => c.rode > 14 && c.fast > 20 && c.high > 12, done: 'skiff', kind: 'leap', text: g => `${g('jump')} Leap off. The fins open by themselves` },
  { id: 'tow', ride: 1, needs: 'leap', when: c => c.foe < 22, done: 'skiff', kind: 'tow', text: g => `${g('tether')} Take one of them in tow` },
  { id: 'dials', roam: 1, when: c => c.roam > 6 && c.ground, done: 'dials', text: g => `${g('city')} The city panel: hour, weather, traffic, trouble` },
  { id: 'range', roam: 1, needs: 'dials', when: c => c.roam > 25, done: 'range', text: g => `${g('range')} Let the radar see further` },
  { id: 'suit', needs: 'glide', when: c => c.suits && c.ground && c.time > 150, done: 'suit', text: g => `Hold ${g('suit')} to change your suit` },
  { id: 'power', needs: 'glide', when: c => !!c.power && c.ground, done: 'power', text: (g, d, c) => `${g('power')} ${c.power}, the power of this suit` },
  { id: 'drain', needs: 'jump', when: c => c.lamp < 11 && c.ground && !c.fight && (c.calm || c.lumen < 45), done: 'drain', text: g => `Hold ${g('drain')} near a lamp to drain it. A dark block is a place to hide` },
];
export function createHints(W, hud, keys, store) {
  const c = { time: 0, gone: 0, blow: 9, foe: 99, fight: false, calm: false, prey: false, ground: true, drop: 0, gliding: false, lumen: 60, rise: 0, lamp: 99, struck: false, dived: false, air: 0, skiff: false, ride: false, rode: 0, fast: 0, high: 0, suits: false, power: '', roam: 0 }, last = [0, 0, 0], rest = {}, shows = {}; let now = null, age = 0, gap = 1, poll = 0, dev = '', bye = 0, fresh = true;
  const learn = h => { if (store.seen.has(h.id)) return; store.learned(h.id); if (h === now) { hud.learned(); bye = .55; } }; for (const h of HINTS) if (typeof h.done === 'string') W.on(h.done, e => { if (W.state !== 'play' || (h.done === 'glide' && !e?.on) || (h.kind && e?.kind !== h.kind)) return; learn(h); });
  W.on('hit', e => { if (e?.from === W.hero) c.struck = true; });
  const look = () => { const H = W.hero, L = W.skiff; c.roam = W.roam?.on ? c.roam+.12 : 0; c.ride = !!L?.on; c.rode = c.ride ? c.rode+.12 : 0; c.skiff = !!L?.ready; c.fast = c.ride && L.v ? Math.hypot(L.v[0], L.v[1], L.v[2]) : 0; c.high = L?.above ?? 0; const pw = W.suits?.power; c.power = pw && (pw.ready ?? 1) >= 1 && c.lumen >= (pw.cost ?? 0) ? pw.name : ''; c.suits = (W.suits?.list?.length ?? 0) > 1; c.lumen = H.lumen ?? 60; c.ground = !!H.grounded; c.gliding = H.gliding || H.state === 'glide'; c.rise = H.v[1]; c.foe = 99; c.calm = c.prey = false; let near = 99; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden || a.state === 'down') continue; const dx = a.p[0]-H.p[0], dy = a.p[1]-H.p[1], dz = a.p[2]-H.p[2], d = Math.hypot(dx, dy, dz); if (d < c.foe) c.foe = d; if (d < 30 && (a.alert ?? 0) < .5) c.calm = true; if (W.combat?.prompt === undefined && d < 3.2 && (a.alert ?? 0) < .3 && dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw) > 0) c.prey = true; }
    if (W.combat?.prompt?.kind?.startsWith('hush')) c.prey = true; c.fight = hud.fighting; c.dived = !!H.diving && c.gliding; c.air = c.gliding ? c.air+.12 : 0; const T = c.foe < 12 ? W.combat?.threats?.(H) : null; c.blow = 9; if (T) for (const t of T) if (t.t < c.blow) c.blow = t.t; W.city.eachLamp?.(H.p, 12, l => { if (l.kind === 'window' || l.charge < .3) return; const d = Math.hypot(l.p[0]-H.p[0], l.p[1]-H.p[1], l.p[2]-H.p[2]); if (d < near) near = d; }); c.lamp = near;
    c.drop = 0; if (!H.grounded && H.above !== undefined) c.drop = H.v[1] < 2 || c.gliding ? H.above : 0; else if (!H.grounded && H.v[1] < 2) { const g = W.city.solid?.ground?.(H.p[0], H.p[1], H.p[2], 60); const y = typeof g === 'number' ? g : g?.y ?? g?.p?.[1]; c.drop = y === undefined || y === null || !Number.isFinite(y) ? 60 : H.p[1]-y; } };
  const put = h => { dev = keys.device(); hud.hint(h.text(a => keys.glyph(a, dev), dev, c)); };
  return { get now() { return now?.id ?? ''; }, stop() { now = null; hud.hint(''); gap = 1; fresh = true; },
    update(dt, talk = false) { const H = W.hero, d = Math.hypot(H.p[0]-last[0], H.p[2]-last[2]); last[0] = H.p[0]; last[1] = H.p[1]; last[2] = H.p[2]; c.time += dt; if (!fresh && d < 3) c.gone += d; fresh = false; if (!W.settings.hints) { if (now) this.stop(); return; }
      if (bye > 0) { bye -= dt; if (bye <= 0) { now = null; hud.hint(''); gap = 1.6; } return; } gap -= dt; if ((poll -= dt) > 0) return; poll = .12; look();
      for (const h of HINTS) if (typeof h.done === 'function' && !store.seen.has(h.id) && h.done(c)) { learn(h); if (bye > 0) return; } c.struck = false;
      if (now) { age += .12; const keep = !!now.ride === c.ride && (age < 1.6 || now.when(c)) && (now.duel || (!c.fight && !talk)); if (!keep || age > 8) { rest[now.id] = c.time+(shows[now.id] > 3 ? 180 : keep ? 24 : 5); now = null; hud.hint(''); gap = 1; } else if (keys.device() !== dev) put(now); }
      const urgent = now ? HINTS.indexOf(now) : 99; for (let i = 0; i < HINTS.length; i++) { const h = HINTS[i]; if (i >= urgent || (!now && gap > 0 && i > 2)) break; if (store.seen.has(h.id) || !!h.ride !== c.ride || (h.roam && !c.roam) || ((c.fight || talk) && !h.duel) || (h.needs && !store.seen.has(h.needs)) || (rest[h.id] ?? 0) > c.time || !h.when(c)) continue; now = h; age = 0; shows[h.id] = (shows[h.id] ?? 0)+1; put(h); break; } } };
}
