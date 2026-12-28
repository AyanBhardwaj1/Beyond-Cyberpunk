// 3. Light Feet. Somebody has taken the one thing Reid never listened to, and she knows the roofs better than he does.
import { boats, clearWay } from '../setpieces/boats.js';
const at = (x, y, z) => [x, y, z], leap = (x, y, z) => Object.assign([x, y, z], { leap: true });
const PERCH = [-39.5, 31.8, 54.5], ONE = [at(-30, 31.8, 46), at(-33, 31.8, 42.6), leap(-33.9, 25, 30.6), at(-33.5, 25, 16.4), leap(-34, 21.6, .4), at(-39.3, 21.6, -6.1), at(-38.4, 21.6, -13.6), leap(-37, 21, -22.6), at(-32, 21, -30), at(-33.4, 21.3, -41)], TWO = [at(-33.4, 21.3, -41), leap(-33, 10.2, -61.5), at(-32, 10.2, -77), leap(-30, 0, -85.5), at(-20, 0, -89), at(-19.4, 0, -98)], QUAY = [-19.4, 0, -99], JETTY = [-107, -3.9, -108.4];
// ally: she is on his side now, nobody strikes her or takes her down by mistake
const tamsin = (M, p, yaw, ally = true) => { const a = M.who('tamsin', () => { const b = M.foe('choir_blade', p, { hands: true, yaw, voice: 'Tamsin' }); b.hp = b.maxHp = 900; b.peace = true; return b; }); M.voice('Tamsin', a); if (!M.get('box') || M.get('box').gone) M.who('box', () => M.X.things.make('recorder', p)); M.X.things.ride(M.get('box'), a, [0, 1.16, -.25]); a.alert = 0; a.team = ally ? 'civ' : 'choir'; return a; };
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
// she jumps to the next boat as soon as he is on hers, or nearly
function* lead(M, Q, i) { const { H } = M; yield* M.until(() => Q.fly === null && (Q.on() === Q.here || Q.on() >= 0 && Q.on() === i-1)); yield* M.wait(.55); Q.leap(i); M.goal('Follow her feet.', M.get('tamsin').p); yield* M.until(() => Q.fly === null && Q.here === i, 4); yield* M.until(() => Q.on() === i); }
// six of the Choir on the quay, or three on the bridge
const crew = (M, over = false) => { const key = over ? 'over' : 'men'; if (M.get(key)?.some(a => !a.gone && !a.dead)) return M.get(key); return M.set(key, (over ? [[-74.5, -86], [-76.3, -86.5], [-78, -86]] : [[-17, -118], [-19, -119.5], [-21, -118.5], [-17, -76], [-19.5, -75], [-21.5, -76.5]]).map(([x, z], i) => { const a = M.foe(!over && i === 1 ? 'choir_brute' : 'choir_blade', M.stand([x, 0, z], 5), { hands: true, yaw: z < -100 ? 0 : 3.14 }); a.alert = 0; return a; })); };
export const runner = {
  id: 'runner', played: 'quests', spots: [...ONE, ...TWO, QUAY, JETTY], name: 'Light Feet', line: "Something of Reid's is leaving over the roofs.", place: 'Dovetail', p: PERCH, r: 12, cells: 2, end: 'The recorder is back. So, a little, is Tamsin.', go: 'Dovetail. The roof over the locker.',
  call: ["Teo: Somebody's been in my locker. They left the sandwich.", 'Reid: What did they take?', 'Teo: Your recorder, Reid. The Tenfold one.', "Reid: Which way?"],
  after: ["Teo: It's back in the locker. I've put a second lock on. And a note.", 'Reid: What does the note say?', 'Teo: "Please."'],
  stages: [
    { at: [-40, 31.8, 54, 2.25], lumen: 80, set(M, fresh) { const a = tamsin(M, ONE[0], -1.57, false); if (!fresh) M.cast.put(a, ONE[0], { yaw: -1.57 }); },
      *run(M) {
        clearWay(M); const { cast, H } = M, a = M.get('tamsin'); M.goal('The one with your recorder.', a.p); M.guard(() => { if (!cast.live.get(a)) M.attend(a); }); M.say(["Tamsin: You're him. Good. I thought it'd be somebody fast."], { after: .5 }); yield* M.until(() => M.dist(a.p, H.p) < 15, 4.2);
        M.goal('Catch her.', a.p); M.say(['Reid: That box is no use to you.', "Tamsin: It isn't for me."], { after: 1.2 }); const ok = yield* chase(M, a, ONE, 2, ['Tamsin: Ha. No.', "Tamsin: You're quicker than you look. You look awful."]); if (!ok && !M.X.radio.busy) M.say('Tamsin: Come on, then.'); } },
    { at: [-35.6, 21.3, -32.8, 3.1], lumen: 85, set(M, fresh) { const a = tamsin(M, TWO[0], 3.1, false); if (!fresh || M.cast.live.get(a)?.how !== 'course') M.cast.put(a, TWO[0], { yaw: 3.1 }); },
      *run(M) {
        clearWay(M); const a = M.get('tamsin'); M.goal('Catch her.', a.p); M.say(["Teo: She's heading for the water. Everybody heads for the water.", "Tamsin: Is that your dispatcher? He sounds nice.", "Teo: I am nice. Tell her to stop."], { after: 1.5 });
        yield* chase(M, a, rest(M, a, TWO), 1, ['Tamsin: Get off!']); const { cast, H } = M, left = cast.live.get(a);
        if (M.flat(a.p, QUAY) > 6) { // caught on a roof: she stops running, but she will not talk up here
          M.goal('Follow her down.', a.p); M.say(["Tamsin: All right! All right. Not up here. Roofs have ears tonight.", 'Reid: Lead on, then.'], { after: .2 }); const go = left?.how === 'course' ? left.pts.slice(left.i) : TWO; const t0 = M.t; cast.course(a, go, () => M.dist(a.p, H.p) > 26 && M.t < t0+25 ? 0 : 6.6); const s = cast.live.get(a); yield* M.until(() => { a.hp = a.maxHp; return s.done && !(a.m.hop > 0); }); }
        cast.live.delete(a); yield* M.until(() => { ashore(M, a); return dry(a); }, 12); } },
    { at: [-19, 0, -92, 3.12], lumen: 70, set(M, fresh) { const cold = !M.get('tamsin'), a = tamsin(M, QUAY, 0); M.cast.live.delete(a); M.cast.stop(a); if (!fresh || cold) M.cast.put(a, QUAY, { yaw: 0 }); },
      *run(M) {
        const { cast, W } = M, a = M.get('tamsin'); if (a.act) a.act = null; cast.doing(a, 'folded'); let turn = true; M.guard(() => { a.hp = a.maxHp; ashore(M, a); if (turn) M.attend(a); }); M.goal('Hear her out.', a.p); yield* M.until(() => M.dist(a.p, M.H.p) < 6); cast.doing(a, 'talk');
        yield* M.hear(['Tamsin: All right. All right. Ow.', 'Reid: Are you in the count?', "Tamsin: No. My brother is. Ned. You carried him off Tenfold.", 'Reid: Eighth floor. He had a broken wrist and he apologised for it.', "Tamsin: He went back to them in spring. He said it was too quiet, just him in there.", 'Tamsin: Maren wants to hear the last nine minutes. She says you have them.', "Reid: I do. I've never played it."], { after: .4 });
        const box = M.get('box'); M.X.things.ride(box, M.H, [.12, 1.02, -.27]); M.done(''); turn = false; yield* M.wait(.4); } },
    // the Choir on both ends of the quay, and one way that is neither: she goes first
    { at: [-20.5, 0, -97, -1.6], lumen: 70, set(M, fresh) { const cold = !M.get('tamsin'), a = tamsin(M, QUAY, 0); M.cast.live.delete(a); M.cast.stop(a); if (!fresh || cold) M.cast.put(a, QUAY, { yaw: -1.57 }); M.X.things.ride(M.get('box'), M.H, [.12, 1.02, -.27]); boats(M).a = a; crew(M); },
      *run(M) {
        clearWay(M);
        const { cast, H, W } = M, a = M.get('tamsin'), Q = M.get('boats'), men = M.get('men'); cast.doing(a, 'look'); M.voice('Choir', men[0]); men.forEach((b, i) => cast.walk(b, i < 3 ? [-17-i*1.7, 0, -104.5-i] : [-17-(i-3)*1.7, 0, -88+i-3], 1.9, 1));
        M.goal('Stay with her.', a.p); yield* M.hear(["Choir: Tamsin. You're late, and you're loud.", 'Tamsin: Oh no. There are six of them.', 'Reid: Stand behind me.', "Tamsin: Or. How well do you swim?", 'Reid: I sink.', 'Tamsin: Then do what I do, when I do it.'], { after: .3, or: () => M.flat(H.p, a.p) > 30 });
        // he may stay and fight, all six of them: then she comes back for the rest
        let t = 0, fought = false; const down = () => men.every(b => b.dead || b.gone); M.on('hit', e => { if (e.from === H && men.includes(e.to) && !fought) { fought = true; M.fight(men); } });
        Q.leap(0); M.goal('Follow her feet.', a.p); yield* M.until(() => { if (Q.on() >= 0) return true; t += W.dt; if (t > 9 && !fought) { fought = true; M.fight(men); M.say('Tamsin: In your own time!'); } return down(); });
        if (down()) { M.say("Tamsin: Or that. That works too. Come on, there'll be more."); yield* M.until(() => Q.on() >= 0); }
        // on land they come no further than the edge
        for (const b of men) if (!b.dead && !b.gone) { cast.stop(b); b.scripted = true; b.peace = true; b.mode = 'calm'; b.alert = 0; cast.doing(b, 'look'); } W.ai.brain.settle?.();
        yield* M.until(() => Q.on() === 0 || Q.on() === 1, 3); M.say(["Tamsin: They don't hold you for long. Keep moving."], { after: .2 });
        for (const i of [1, 2, 3]) yield* lead(M, Q, i);
        M.say(["Choir: Leave her. She comes back.", 'Choir: They all come back.'], { after: .4 }); yield* M.wait(.8);
        // one that swings on its rope: this time it is not about being quick
        M.goal('Wait for her call.', a.p); yield* M.until(() => Q.on() === 3, 12); M.say(["Tamsin: That one's on a rope. Wait."]); const near = () => { const b = Q.list[4], c = Q.list[3]; return Math.hypot(b.x-c.x, b.z-c.z) < 8.7 && b.near < -.35; }; yield* M.wait(1.4); yield* M.until(() => near(), 11); M.hush(); M.say('Tamsin: Now!'); Q.leap(4); M.goal('Now!', a.p); yield* M.until(() => Q.on() >= 4 || Q.here === 4 && M.dist(a.p, H.p) > 14, 9); M.goal('Follow her feet.', a.p); yield* M.until(() => Q.on() >= 4); M.say('Tamsin: You do listen.', { after: .2 }); yield* lead(M, Q, 5); } },
    // under the bridge on a lighter, with their feet overhead, and what happens on the other side
    { at: [-64, 0, -86, -1.57], lumen: 70, set(M, fresh) { const Q = M.get('boats'), a = tamsin(M, [-65.8, -3.6, -98.4], -1.57), cold = !Q || !fresh; M.X.things.ride(M.get('box'), M.H, [.12, 1.02, -.27]); crew(M, true); if (cold) { M.cast.put(a, [-65.8, -3.6, -98.4], { yaw: -1.57 }); M.cast.live.delete(a); } const b = boats(M, cold ? 5 : -2); b.a = a; if (cold) M.X.run.place([-64.2, -3.6, -100.2, -1.57]); },
      *run(M) {
        const { cast, H, W } = M, a = M.get('tamsin'), Q = M.get('boats'), men = M.get('over'), raft = Q.list[5]; Q.loose(5); M.goal('Stay low. Not a word.', a.p); cast.doing(a, 'huddle'); M.say(['Tamsin: Down. Not a word.'], { after: .2 });
        // they walk across above him, in step: dust comes down between the planks
        men.forEach((b, i) => { cast.walk(b, [-74.5-i*1.6, 0, -112], 1.5, .8); b.alert = 0; }); M.voice('Choir', men[0]); M.on('beat', () => { if (raft.x < -70 && raft.x > -85) { const p = [-77+Math.random()*6-3, -.7, -99+Math.random()*6-3]; W.fx?.spark?.('light', p, [0, -1, 0]); W.emit('noise', { p: [-77, 0, -99], loud: .3, kind: 'step' }); } });
        yield* M.until(() => raft.x < -75, 14); M.say(['Choir: Seven. Eight. Nine.', 'Choir: One.'], { after: .1 }); yield* M.until(() => raft.x < -84.5, 16); cast.doing(a, 'idle'); yield* M.hear(['Tamsin: Ned used to hold my hand under here.', 'Reid: The dark?', 'Tamsin: The spiders.'], { after: .4 });
        // the last boat takes her foot, and goes down with it
        yield* M.until(() => raft.x < -88.5, 10); const b = Q.list[6]; Q.leap(6); M.goal('Follow her feet.', a.p); yield* M.until(() => Q.here === 6, 5); yield* M.wait(.5); b.held = .02; let left = 13; W.fx?.spark?.('burst', [b.x, b.y, b.z], [0, 1, 0]); cast.doing(a, 'cower'); M.say(["Tamsin: My foot. It's got my foot. Go on. Go!", 'Reid: No.'], { after: .1 }); M.goal('Get her loose.', a.p);
        M.guard(dt => { if (!b.held) return; left -= dt; b.held = Math.min(1.25, b.held+dt*.085); b.load = Math.min(b.load, 2); if (left < 0) { b.held = 0; M.fail('The boat went down too soon.'); } }); yield* M.hold(a, 'Pull her loose', 1.2, 2.5); b.held = 0; M.H.shake?.(.3, [0, 1, 0]); W.fx?.wave?.(a.p, 8, 14, [.5, 1.1, 1.2], { width: .5 }); cast.doing(a, 'idle'); M.done('');
        M.say(["Tamsin: You'd already got your box back. You could have gone.", "Reid: I wasn't short of a box."], { after: .5 }); yield* M.wait(1.1); yield* lead(M, Q, 7); yield* M.wait(.4); Q.leap(-1, JETTY); M.goal('Dry land.', a.p); yield* M.until(() => M.flat(a.p, JETTY) < 1.6 && a.grounded, 5); yield* M.until(() => M.dist(H.p, JETTY) < 5.5 && H.grounded && Q.on() < 0, 40); Q.home = false; M.done('Both dry.'); } },
    { at: [-105.6, -3.9, -108.2, -1.5], lumen: 70, set(M, fresh) { const cold = !M.get('tamsin'), a = tamsin(M, JETTY, 0); M.cast.live.delete(a); M.cast.stop(a); if (!fresh || cold) M.cast.put(a, JETTY, { yaw: 1.5 }); M.X.things.ride(M.get('box'), M.H, [.12, 1.02, -.27]); },
      *run(M) {
        const { cast } = M, a = M.get('tamsin'); cast.doing(a, 'talk'); M.guard(() => { a.hp = a.maxHp; M.attend(a); });
        yield* M.hear(["Tamsin: That's going to be a whole conversation at home.", "Reid: You don't have to go back tonight.", "Tamsin: Ned's there. So I do. But listen. She's got boxes now, like a clock with feet. One's under the market lights.", "Tamsin: Near one of those they don't get tired, and they don't get hurt. Not unless you hit them on the count.", 'Teo: I heard that. I wish I hadn\'t.'], { after: .6 }); } },
  ],
};
