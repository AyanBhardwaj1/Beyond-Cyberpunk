// 3. Light Feet. Somebody has taken the one thing Reid never listened to, and she knows the roofs better than he does.
const at = (x, y, z) => [x, y, z], leap = (x, y, z) => Object.assign([x, y, z], { leap: true });
const PERCH = [-39.5, 31.8, 54.5], ONE = [at(-30, 31.8, 46), at(-33, 31.8, 42.6), leap(-33.9, 25, 30.6), at(-33.5, 25, 16.4), leap(-34, 21.6, .4), at(-39.3, 21.6, -6.1), at(-38.4, 21.6, -13.6), leap(-37, 21, -22.6), at(-32, 21, -30), at(-33.4, 21.3, -41)], TWO = [at(-33.4, 21.3, -41), leap(-33, 10.2, -61.5), at(-32, 10.2, -77), leap(-30, 0, -85.5), at(-20, 0, -89), at(-19.4, 0, -98)], QUAY = [-19.4, 0, -99];
const tamsin = (M, p, yaw) => { const a = M.who('tamsin', () => { const b = M.foe('choir_blade', p, { hands: true, yaw, voice: 'Tamsin' }); b.hp = b.maxHp = 900; b.peace = true; return b; }); M.voice('Tamsin', a); if (!M.get('box') || M.get('box').gone) M.who('box', () => M.X.things.make('recorder', p)); M.X.things.ride(M.get('box'), a, [0, 1.16, -.25]); a.alert = 0; return a; };
// the chase itself. She slows when he is far, runs when he is near, and slips the first hand laid on her
const rest = (M, a, pts) => { const s = M.cast.live.get(a); return s?.how === 'course' && s.pts !== pts ? [...s.pts.slice(s.i), ...pts] : pts; }; // from wherever she is now, never from where the page says
function* chase(M, a, pts, slips, lines) {
  const { H, W, cast } = M; let burst = 0, free = 0, far = 0, said = 0, got = 0; const hit = () => { if (free > 0) return; got++; free = 3; burst = 1.6; }; M.on('hit', e => { if (e.to === a) hit(); });
  cast.course(a, pts, () => { const d = M.dist(a.p, H.p); return burst > 0 ? 12.5 : d > 48 ? 0 : d > 30 ? 6.4 : d > 14 ? 8.6 : 9.8; }); const s = cast.live.get(a);
  for (;;) {
    const dt = W.dt, d = M.dist(a.p, H.p); burst -= dt; free -= dt; a.hp = a.maxHp; a.alert = 0;
    if (d < 2.3 && free <= 0 && H.hp > 0) hit();
    if (got > slips) return true; if (got > said) { said = got; W.light.flash({ p: [a.p[0], a.p[1]+1.2, a.p[2]], color: [.3, .9, 1], r: 9, power: 30, life: .35 }); W.fx?.spark?.('parry', [a.p[0], a.p[1]+1.2, a.p[2]], [0, 1, 0]); W.emit('noise', { p: a.p, loud: .3, kind: 'slip' }); M.say(lines[got-1] ?? [], { after: .1 }); }
    if (d > 48) { cast.face(a, H.p); if (!M.X.radio.busy && far > 2 && far-dt <= 2) M.say('Tamsin: Take your time. I can wait.'); } far = d > 48 ? far+dt : 0; if (far > 22 || d > 130) { M.fail('She got away over the roofs.'); return false; }
    if (s.done && !(a.m.hop > 0)) return got >= slips; yield;
  }
}
// knocked off the quay she comes back up by herself, in one long jump
const ashore = (M, a) => { if (a.p[1] < QUAY[1]-1.6 && a.grounded && !a.act && M.cast.live.get(a)?.how !== 'course') M.cast.course(a, [leap(QUAY[0], QUAY[1], QUAY[2])], () => 6); }, dry = a => a.grounded && a.p[1] > QUAY[1]-1.6;
export const runner = {
  id: 'runner', spots: [...ONE, ...TWO, QUAY], name: 'Light Feet', line: "Something of Reid's is leaving over the roofs.", place: 'Dovetail', p: PERCH, r: 12, cells: 2, end: 'The recorder is back. So, a little, is Tamsin.', go: 'Dovetail. The roof over the locker.',
  call: ["Teo: Somebody's been in my locker. They left the sandwich.", 'Reid: What did they take?', 'Teo: Your recorder, Reid. The Tenfold one.', "Reid: Which way?"],
  after: ["Teo: It's back in the locker. I've put a second lock on. And a note.", 'Reid: What does the note say?', 'Teo: "Please."'],
  stages: [
    { at: [-40, 31.8, 54, 2.25], lumen: 80, set(M, fresh) { const a = tamsin(M, ONE[0], -1.57); if (!fresh) M.cast.put(a, ONE[0], { yaw: -1.57 }); },
      *run(M) {
        const { cast, H } = M, a = M.get('tamsin'); M.goal('The one with your recorder.', a.p); M.guard(() => { if (!cast.live.get(a)) M.attend(a); }); M.say(["Tamsin: You're him. Good. I thought it'd be somebody fast."], { after: .5 }); yield* M.until(() => M.dist(a.p, H.p) < 15, 4.2);
        M.goal('Catch her.', a.p); M.say(['Reid: That box is no use to you.', "Tamsin: It isn't for me."], { after: 1.2 }); const ok = yield* chase(M, a, ONE, 2, ['Tamsin: Ha. No.', "Tamsin: You're quicker than you look. You look awful."]); if (!ok && !M.X.radio.busy) M.say('Tamsin: Come on, then.'); } },
    { at: [-35.6, 21.3, -32.8, 3.1], lumen: 85, set(M, fresh) { const a = tamsin(M, TWO[0], 3.1); if (!fresh || M.cast.live.get(a)?.how !== 'course') M.cast.put(a, TWO[0], { yaw: 3.1 }); },
      *run(M) {
        const a = M.get('tamsin'); M.goal('Catch her.', a.p); M.say(["Teo: She's heading for the water. Everybody heads for the water.", "Tamsin: Is that your dispatcher? He sounds nice.", "Teo: I am nice. Tell her to stop."], { after: 1.5 });
        yield* chase(M, a, rest(M, a, TWO), 1, ['Tamsin: Get off!']); const { cast, H } = M, left = cast.live.get(a);
        if (M.flat(a.p, QUAY) > 6) { // caught on a roof: she stops running, but she will not talk up here
          M.goal('Follow her down.', a.p); M.say(["Tamsin: All right! All right. Not up here. Roofs have ears tonight.", 'Reid: Lead on, then.'], { after: .2 }); const go = left?.how === 'course' ? left.pts.slice(left.i) : TWO; const t0 = M.t; cast.course(a, go, () => M.dist(a.p, H.p) > 26 && M.t < t0+25 ? 0 : 6.6); const s = cast.live.get(a); yield* M.until(() => { a.hp = a.maxHp; return s.done && !(a.m.hop > 0); }); }
        cast.live.delete(a); yield* M.until(() => { ashore(M, a); return dry(a); }, 12); } },
    { at: [-19, 0, -92, 3.12], lumen: 70, set(M, fresh) { const cold = !M.get('tamsin'), a = tamsin(M, QUAY, 0); M.cast.live.delete(a); M.cast.stop(a); if (!fresh || cold) M.cast.put(a, QUAY, { yaw: 0 }); },
      *run(M) {
        const { cast, W } = M, a = M.get('tamsin'); if (a.act) a.act = null; cast.doing(a, 'folded'); let turn = true; M.guard(() => { a.hp = a.maxHp; ashore(M, a); if (turn) M.attend(a); }); M.goal('Hear her out.', a.p); yield* M.until(() => M.dist(a.p, M.H.p) < 6); cast.doing(a, 'talk');
        yield* M.hear(['Tamsin: All right. All right. Ow.', 'Reid: Are you in the count?', "Tamsin: No. My brother is. Ned. You carried him off Tenfold.", 'Reid: Eighth floor. He had a broken wrist and he apologised for it.', "Tamsin: He went back to them in spring. He said it was too quiet, just him in there.", 'Tamsin: Maren wants to hear the last nine minutes. She says you have them.', "Reid: I do. I've never played it."], { after: .4 });
        const box = M.get('box'); M.X.things.ride(box, M.H, [.12, 1.02, -.27]); W.emit('objective', { text: '', state: 'done' }); const p = M.stand([-19, 0, -118], 5), q = M.stand([-21, 0, -80], 5), men = [M.foe('choir_blade', p, { hands: true, yaw: 0 }), M.foe('choir_blade', M.stand([p[0]+2, p[1], p[2]-1.5]), { hands: true, yaw: 0 }), M.foe('choir_brute', q, { hands: true, yaw: 3 })]; M.voice('Choir', men[0]);
        cast.walk(men[0], [-19.6, 0, -106], 2.2, 1); cast.walk(men[1], [-18, 0, -108], 2.2, 1); cast.walk(men[2], [-20, 0, -89], 2, 1); M.say(["Choir: Tamsin. You're late, and you're loud.", "Tamsin: Oh no.", 'Reid: Stand behind me.', "Tamsin: You're the one they're looking at."], { after: .5 }); M.goal('Hold the quay.', a.p); yield* M.until(() => men.some(b => M.dist(b.p, M.H.p) < 7), 7);
        turn = false; cast.doing(a, 'cower'); M.fight(men); yield* M.until(() => men.filter(b => b.dead || b.gone).length >= 2, 60); const last = men.find(b => !b.dead && !b.gone);
        if (last) { M.say('Tamsin: Hey. Hey! Over here, you great lamp post.'); cast.doing(a, 'watch'); W.combat.stagger(last, 1.6, 0, 1); } yield* M.beaten(men); M.done('Held.'); cast.doing(a, 'talk'); turn = true;
        yield* M.hear(["Tamsin: That's going to be a whole conversation at home.", "Reid: You don't have to go back tonight.", "Tamsin: Ned's there. So I do. But listen. She's got boxes now, like a clock with feet. One's under the market lights.", "Tamsin: Near one of those they don't get tired, and they don't get hurt. Not unless you hit them on the count.", 'Teo: I heard that. I wish I hadn\'t.'], { after: .6 }); } },
  ],
};
