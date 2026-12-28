// 8. The Last Good Order. The office has sent the crane that built Tenfold to pull the stump down, with the Choir in it. It carried people out that night, until it was called in. So did he.
import { boss, aim } from './boss.js';
const MAST = [56, 37.7, 114], START = [60.6, 37.2, 110, -.86];
// the sealed box that is nearest to him
const seal = (M, B) => { let b = null, bd = 1e9; for (const l of B.locks) { if (!l.on) continue; const d = M.dist(l.at, M.H.p); if (d < bd) { bd = d; b = l.at; } } return b; };
export const cradle = {
  id: 'cradle', model: 'cradle', wip: true, name: 'The Last Good Order', line: 'A crane is only as kind as whoever is giving the orders.', place: 'The long roof below Tenfold', p: [56, 38, 112], r: 24, cells: 4, needs: W => !!W.foes?.cradle, end: 'The hook is down.', go: 'The long roof this side of Tenfold.',
  call: ["Brandt: Reid. Meridian have put in a demolition order. For the stump. For four o'clock.", 'Reid: There are people on it.', "Brandt: It says 'vacant'. I checked it twice. It says 'vacant'.", "Teo: There's a crane walking up the street. On its own. I'd like that noted."],
  after: ['Brandt: I have cancelled the order. My old password still works.', "Teo: What's the password?", "Brandt: 'Acceptable'. I was upset at the time."],
  stages: [
    { at: START, lumen: 90, set(M, fresh) { boss(M, 'cradle', MAST, 1, fresh); },
      *run(M) {
        const B = M.get('boss').B; if (!B) return; if (M.fresh) M.say(["Brandt: That's the Cradle. It carried people down from Tenfold, until they called it in.", 'Reid: They called us both in.', 'Brandt: Its orders are in three sealed boxes on the mast. Break them, and it has to think for itself.'], { after: .6 });
        aim(M, 'Break the three order boxes on its mast.', () => seal(M, B)); yield* M.until(() => B.phase > 1); } },
    { at: START, lumen: 95, set(M, fresh) { boss(M, 'cradle', MAST, 2, fresh); },
      *run(M) {
        const B = M.get('boss').B; if (!B) return; if (M.fresh) M.say(["Teo: It's stopped. Oh. No, it hasn't.", 'Brandt: It has gone back to its last good orders. That will be from the night itself.', 'Reid: What were they?', 'Brandt: Hold the floors apart. It is still trying to hold the floors apart.'], { after: 1 });
        aim(M, 'Three more boxes, on the far floors.', () => seal(M, B)); yield* M.until(() => B.phase > 2); } },
    { at: START, lumen: 95, set(M, fresh) { boss(M, 'cradle', MAST, 3, fresh); },
      *run(M) {
        const B = M.get('boss').B; if (!B) return; let down = false; M.on('boss', d => { if (d.id === 'cradle' && d.state === 'done') down = true; });
        if (M.fresh) M.say(["Teo: Who's giving it orders now?", "Reid: Nobody. It's only got the job left.", 'Brandt: There was a call, you know. The same for every rig and every crane. When everyone was safe, somebody knocked three times.', 'Reid: Nobody ever knocked.'], { after: 1 });
        const stop = aim(M, 'Up to its head. Knock three times.', () => B.head); yield* M.until(() => B.done); stop(); M.done(''); yield* M.until(() => down, 14); yield* M.wait(.8);
        yield* M.hear(["Teo: It's been waiting for that for fourteen months.", 'Reid: It thought it had left somebody up there.', 'Teo: Has it?', 'Reid: One.'], { after: .3 }); } },
  ],
};
