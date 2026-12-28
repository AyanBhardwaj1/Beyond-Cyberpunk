// 4. Market Time. A box that keeps a crowd in step, and people who do not tire while it runs. The only blows it feels are the ones on its own beat.
const BOX = [60, 0, -119], GATE = [58.6, 0, -134.6], CY = [.25, 1.5, 1.8], AMBER = [2.4, 1.15, .3];
const WAVES = [['choir_blade', 'choir_blade', 'choir_blade'], ['choir_brute', 'choir_blade'], ['choir_blade', 'choir_blade']], NIGHT = [['choir_lantern', 'choir_blade'], ['choir_blade', 'choir_blade'], ['choir_brute']], DOORS = [[80, 0, -113], [36, 0, -113], [62, 0, -138], [34, 0, -132]];
const box = M => { const b = M.who('box', () => M.X.things.make('relay', BOX, { scale: 1.35 })); b.p[0] = BOX[0]; b.p[1] = BOX[1]; b.p[2] = BOX[2]; return b; };
const ring = (M, k = 1) => { const b = M.get('box'); if (!b || b.gone) return; b.seams = 1.9*k; M.W.fx?.wave?.(b.p, 17*k, 27, CY, { width: .8 }); if (k > .5) M.W.light.flash({ p: [b.p[0], 1.6, b.p[2]], color: [.3, .9, 1], r: 9, power: 13*k, life: .28 }); };
// the fight round the box, shared by both halves: who comes, what counts, what the box shows
function fight(M, ringed, wave = 0) {
  const { H, W } = M, b = M.get('box'), F = { b, all: [...ringed], load: 0, broke: false, mute: false, glow: 0, twice: 0, kinds: 0, keep: 0, miss: n => n, hit: () => {} }; let off = 0, gap = 0, last = -9, p0 = -9, p1 = -9, lost = 0;      // a blow counts when it lands on the step and was the only one asked for in that step: beating away at them is not keeping time. Whoever cannot find it gets more room after a while, nobody is shut in here
  M.fight(F.all); M.undo(() => { W.combat.numb = 0; W.beat.hold = 0; });
  M.on('beat', () => { if (F.broke || F.mute) return; ring(M, 1-F.load*.03); if (F.glow) W.light.flash({ p: [b.p[0], 2.2, b.p[2]], color: [.3, .9, 1], r: 30, power: 34, life: .42 }); }); M.guard(dt => { if (W.input.hit('strike')) { p0 = p1; p1 = W.time; } if (!F.broke) W.combat.numb = 1; b.seams = Math.max(F.broke || F.mute ? 0 : .3, b.seams-dt*3.2); });
  const feel = n => { F.load += n; off = lost = 0; W.fx?.spark?.('burst', [b.p[0], 1.35, b.p[2]], [0, 1, 0]); F.hit(F.load); };
  M.on('hit', e => { if (F.broke || e.from !== H || e.to?.team !== 'choir') return; const since = W.time-last; if (since < .06) return; last = W.time; const step = 60/(W.beat.bpm || 96); if (e.beat && since > step*.6 && p1-p0 > step*(lost < 24 ? .8 : .45)) feel(1); else { lost++; off = F.miss(off+1); if (!F.mute) b.seams = .12; } }); M.on('parry', e => { if (!F.broke && e.perfect) feel(1.5); });
  // never fewer than two of them, and never the same two
  F.fill = least => { const up = F.all.filter(a => !a.dead && !a.gone).length; gap -= W.dt; if (up >= least || gap > 0 || W.actors.length > 25) return; gap = 3.2; const list = F.kinds ? NIGHT : WAVES, w = list[wave%list.length], d = DOORS[wave%DOORS.length]; wave++; const l = w.map((f, i) => M.foe(f, M.stand([d[0]+i*1.4, d[1], d[2]+i]))); F.all.push(...l); M.fight(l); };
  // a part is over when it has had enough and has also been heard out: a quick player must not outrun the story by more than one line
  F.enough = (n, more = () => true) => { let full = 0; return () => { F.fill(2); if (F.load < n) return false; full += W.dt; return more() && (!M.X.radio.busy || full > 14); }; };
  return F;
}
export const beat = {
  id: 'beat', played: 'quests', spots: [GATE], name: 'Market Time', line: 'There is a clock with feet under the market lights.', place: 'Halyard Market', p: [60, 3, -130], r: 17, cells: 3, end: 'The box has stopped. So has the market.', go: 'Halyard Market. The box under the lights.',
  call: ["Teo: I can hear Tamsin's box from here. The whole market's tapping its feet. The fishmonger's in tears.", 'Reid: How many Choir?', "Teo: All of them, I think. They don't get tired, she said. You do. I've got it in writing."],
  after: ["Teo: Bel's had the back off that box. She's made a face I haven't seen before.", "Bel: There's a lifting motor in here the size of a plum. I've put wings on it. It answers to the rig, mostly."],
  stages: [
    { at: [52, 0, -138, 0.4], lumen: 75, set(M) { box(M); if (!M.get('ring')?.some(a => !a.gone)) M.set('ring', [0, 1, 2].map(i => { const an = i*2.094+.5, p = [BOX[0]+Math.sin(an)*2.5, 0, BOX[2]+Math.cos(an)*2.5], a = M.foe('choir_blade', p, { hands: true, yaw: an+Math.PI }); M.cast.doing(a, 'count'); return a; })); },
      *run(M) {
        const l = M.get('ring'), b = M.get('box'); M.on('beat', () => ring(M, .8)); M.guard(dt => { b.seams = Math.max(.35, b.seams-dt*3.2); for (const a of l) M.cast.face(a, b.p); }); M.voice('Choir', l[0]); M.goal('The box they are standing round.', b.p);
        M.say(["Teo: That's her clock, then. With feet.", "Reid: It's a Meridian box.", "Teo: You can't see that from there.", 'Reid: I wore one.'], { after: .6 }); yield* M.until(() => l.some(a => M.dist(a.p, M.H.p) < 6 || a.hp < a.maxHp), 60); } },
    // ---- it is felt for the first time: only what lands on the ring counts
    { at: [60, 0, -131.4, 0], lumen: 75, set(M, fresh) { box(M).seams = 1; if (!fresh || !M.get('ring')?.some(a => !a.gone)) M.set('ring', WAVES[0].map((f, i) => M.foe(f, M.stand([BOX[0]+(i-1)*3, 0, BOX[2]+2.5])))); },
      *run(M) {
        const F = fight(M, M.get('ring')); M.W.beat.hold = 96; M.goal('Hit when the box does.', F.b.p); if (M.fresh) M.say(['Choir: You are late, and you are loud.', "Reid: I've been told."], { after: .1 });
        let nag = 0; F.miss = n => { if (n === 9 && ++nag < 3) { M.say(nag === 1 ? "Teo: Not when you want to. When it wants to. Listen to its feet." : 'Teo: Wait for the ring to leave the box. Then hit.'); return 0; } return n; }; F.hit = n => { if (n === 1) M.say('Reid: There. It felt that.'); };
        yield* M.until(F.enough(5)); M.set('ring', F.all.filter(a => !a.dead && !a.gone)); } },
    // ---- it learns. It changes its time, then it puts the market out, and at the end it says nothing at all
    { at: [58, 0, -130, 0], lumen: 85, set(M, fresh) { box(M).seams = 1; if (!fresh || !M.get('ring')?.some(a => !a.gone)) M.set('ring', ['choir_blade', 'choir_blade'].map((f, i) => M.foe(f, M.stand([BOX[0]+(i-.5)*4, 0, BOX[2]+3])))); },
      *run(M) {
        const F = fight(M, M.get('ring'), 1), { H, W } = M, b = F.b, beat = W.beat, lamps = W.city.lamps.filter(l => l.kind !== 'window' && M.flat(l.p, BOX) < 62), far = lamps.map(l => M.flat(l.p, BOX)); let out = false, gone = 0; M.undo(() => { if (!F.broke) for (const l of lamps) l.charge = 1; });
        // it changes its time every eight steps, and gives itself away one step before: two rings, close together
        const TIMES = [132, 84, 120, 72, 108]; let at = 0, steps = 0, free = true; beat.hold = TIMES[0]; ring(M, 1.2);
        M.on('beat', () => { if (F.broke || !free) return; if (++steps%8 === 7) F.twice = .17; if (steps%8 === 0) beat.hold = TIMES[++at%TIMES.length]; }); M.guard(dt => { if (F.twice > 0 && (F.twice -= dt) <= 0) ring(M, .9); if (!out || F.broke) return; gone = Math.min(1, gone+dt*.8); for (let i = 0; i < lamps.length; i++) if (far[i] < 6+gone*60 && lamps[i].charge > 0) lamps[i].charge = Math.max(0, lamps[i].charge-dt*3.5); });
        M.goal("It's changed its time.", b.p); M.say(M.fresh ? ["Teo: That's not ninety-six. That's not anything.", "Reid: It's noticed me.", 'Teo: Two rings, and then it jumps. Did you hear that?'] : ['Teo: Two rings, then it jumps.'], { after: .2 }); yield* M.until(F.enough(5, () => at >= 2));
        // the lamps go into the box, from the middle outwards. What is left to see by is the ring
        out = true; F.glow = 1; steps = 0; W.combat.slowmo(.4, .6); H.shake?.(.35, [0, -1, 0]); W.emit('noise', { p: b.p, loud: 14, kind: 'hum' }); M.goal('Only the ring is left.', b.p); if (M.fresh) M.say(["Teo: I've lost the market. Reid? It's drunk the whole market.", "Reid: Good. Now I can see it."], { after: .5 }); F.kinds = 2; { const from = F.load, was = at; yield* M.until(F.enough(from+5, () => at >= was+2)); }
        // and then it is silent. The step goes on. He has to keep it himself
        free = false; beat.hold = 96; F.mute = true; b.seams = 0; let kept = 0; F.keep = 0; M.goal('Keep the time yourself.', b.p); if (M.fresh) M.say(["Teo: It's stopped.", "Reid: It hasn't. It's hiding it.", 'Teo: Then how do you...', 'Reid: Ninety-six. Like everybody else.'], { after: .7 }); else M.say('Reid: Ninety-six.');
        F.miss = n => { if (n >= 5) { ring(M, 1); if (++kept === 1) M.say('Teo: There, it slipped. Take it from there.'); return 0; } return n; }; F.hit = () => { F.keep++; const p = [b.p[0], 1.3, b.p[2]]; W.light.flash({ p, color: [1, .62, .25], r: 26, power: 46, life: .5 }); W.fx?.wave?.(b.p, 24, 30, AMBER, { width: 1.4 }); H.shake?.(.2, [0, -1, 0]); if (F.keep === 1 && M.fresh) M.say('Teo: Again.'); };
        { let t = 0; yield* M.until(() => { F.fill(2); t += W.dt; return F.keep >= 4 && (t > 11 || !M.X.radio.busy); }); }
        // it stops, and with it everything it was holding up. The lamps come back to a market where nobody is in step
        F.broke = true; out = false; W.combat.numb = 0; beat.hold = 0; M.done('It stopped.'); W.combat.slowmo(.25, .9); W.fx?.wave?.(b.p, 60, 30, AMBER, { width: 2.4 }); W.light.flash({ p: [b.p[0], 2, b.p[2]], color: [1, .62, .25], r: 24, power: 70, life: 1 }); H.shake?.(.5, [0, -1, 0]); H.gain?.(30); for (const a of F.all) if (!a.dead && !a.gone) { const x = a.p[0]-b.p[0], z = a.p[2]-b.p[2], d = Math.hypot(x, z) || 1; W.combat.stagger(a, 2.6, x/d, z/d); }
        let back = 0; M.guard(dt => { back += dt*26; for (let i = 0; i < lamps.length; i++) if (far[i] < back && lamps[i].charge < 1) lamps[i].charge = Math.min(1, lamps[i].charge+dt*2.5); }); M.say(["Teo: Oh, that's horrible. That's what quiet sounds like."], { after: .8 }); yield* M.wait(1); const up = () => F.all.filter(a => !a.dead && !a.gone); if (up().length > 1) M.goal('Finish it.', b.p); yield* M.until(() => up().length <= 1, 70); const last = up(); M.calm(last); M.set('last', last[0] ?? null); } },
    { at: [57.4, 0, -126.6, .35], lumen: 75, set(M) { box(M).seams = 0; let a = M.get('last'); if (!a || a.gone) { a = M.set('last', M.foe('choir_blade', M.stand([57, 0, -121]), { hands: true })); a.peace = true; } a.team = 'civ'; M.voice('Choir', a); M.cast.doing(a, 'kneel'); },
      *run(M) {
        const { cast, H } = M, a = M.get('last'), b = M.get('box'); M.done(''); M.guard(() => M.attend(a)); M.goal('One of them is still here.', a.p); yield* M.until(() => M.dist(a.p, H.p) < 4.5, 40); M.done('');
        yield* M.hear(["Choir: I can't hear them. Where did they go?", "Reid: They're all still there. So are you.", 'Choir: My feet have stopped.', "Reid: That's allowed.", 'Choir: What do I do now?', 'Reid: Sit down. Be cold for a bit. Then go home.'], { after: .3 });
        cast.doing(a, 'idle'); a.peace = true; M.goal('Look at the box.', b.p); yield* M.hold(b, 'Turn it over', .9, 2.6); yield* M.hear(["Reid: 'Meridian Lift. Crew coordination. Unit four of four.'", 'Teo: They told the hearing those were scrapped.', 'Reid: They told the hearing a lot of things.', "Teo: So there's three more. Where do you even start looking?", "Reid: You don't look. You listen."], { after: .4 }); } },
  ],
};
