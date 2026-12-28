// What the missions ask of the city. Reads W.story.now and sets the switches of the other parts; when no mission runs, everything goes back to a normal night.
//   first   the sky over the Cut is empty, so nothing flies through the rescue        water  boats moored without lamps, the ward patrol sweeps the canal
//   home    empty streets, then from stage 2 people come out with lamps and stand     nine   trams stopped, sky empty, people stand and look
export function createMood(W, { trams, boats, air, crowd }) {
  const mid = Object.keys(air.lanes).filter(n => air.lanes[n].mid), all = Object.keys(air.lanes), S = { id: null, lanes: undefined }; let fill = 1, was = '';
  const sky = (names, on) => { for (const n of names) if (!air.lanes[n].shut) air.open(n, on); };
  S.update = dt => { const now = W.story?.now, id = now?.id ?? null, stage = now?.stage ?? 0, key = `${id} ${id === 'home' ? stage >= 2 : 0}`;
    const R = W.roam, free = !!R?.on && !id; if (free) { fill = R.fill ?? 1; const n = R.lanes ?? 8; if (n !== S.lanes) { S.lanes = n; let i = 0; for (const l of all) if (l !== 'low') air.open(l, i++ < n); } } else if (S.lanes !== undefined) { S.lanes = undefined; was = null; }      // free roam: as many as its settings say
    if (key !== was) { if (free) S.lanes = undefined; was = key; S.id = id; sky(all, true); air.open('low', false); trams.run = 1; boats.dark = false; boats.run = 1; fill = 1; if (crowd) crowd.mood = '';
      if (id === 'first') sky(mid, false); if (id === 'water') { boats.dark = true; boats.run = 0; air.open('low', true); } if (id === 'home') { if (stage < 2) { fill = .03; if (crowd) crowd.fill = .03; } else { fill = .8; if (crowd) crowd.mood = 'lamps'; } } if (id === 'nine') { trams.run = 0; sky(all, false); fill = .6; if (crowd) crowd.mood = 'lamps'; } }
    if (crowd) crowd.dry = free && W.light.day?.k > .6 && !(W.fx?.rain > .03);
    if (crowd && crowd.fill !== fill) { const d = fill-crowd.fill, s = dt*(free ? .3 : .04); crowd.fill = Math.abs(d) < s ? fill : crowd.fill+Math.sign(d)*s; } };
  return S;
}
