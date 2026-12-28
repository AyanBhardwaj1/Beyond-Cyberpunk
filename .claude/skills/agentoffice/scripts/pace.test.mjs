// The rules for the size of the picture, against made-up computers. node scripts/pace.test.mjs
import { createPace } from '../app/office/pace.js';
let good = 0, bad = 0; const ok = (n, v, x = '') => { v ? good++ : bad++; console.log(v ? 'ok' : 'FAIL', n, v ? '' : JSON.stringify(x)); };
// a computer: ms for one picture = fixed + dots times per; the screen shows a new one every 1/hz
const machine = (fixed, per, hz = 60) => px => { const work = fixed+px/1e6*per, tick = 1000/hz; return work <= tick*1.02 ? tick : work; };
const run = (P, ms, secs, each) => { let t = 0; const log = []; while (t < secs*1000) { const d = ms(P.px, P.tier, t); t += d; if (P.feed(d)) log.push([Math.round(t), Math.round(P.px/1e3), P.tier]); each?.(t, P); } return log; };
const make = o => createPace({ start: .9e6, least: .27e6, most: 1.9e6, ...o });
{ const P = make(), l = run(P, machine(2, 5), 9); ok('quick computer: nothing happens in the first ten seconds', !l.length && P.px === .9e6, l); run(P, machine(2, 5), 60); ok('then it climbs to the top', P.px === 1.9e6, P.px); }
{ const P = make(), l = run(P, machine(4, 24), 3); ok('26 ms: one step within half a second', l[0]?.[0] <= 560, l); ok('and then it runs at 60', machine(4, 24)(P.px) < 17.9, P.px); }
{ const P = make(), l = run(P, machine(5, 105), 4); ok('100 ms: fits after two steps at most', l.length <= 3 && machine(5, 105)(P.px) < 40 && P.px <= .28e6, l); ok('and that within two and a half seconds', l.at(-1)[0] < 2500, l); }
{ const P = make({ start: 1.9e6 }), f = machine(3, 12); run(P, f, 1); const at = P.px; const l = run(P, f, 100); ok('after a fall it does not climb back to what was too slow', l.every(x => f(x[1]*1e3) < 25) && P.px >= at*.9, l); ok('and it does not go up and down all the time', l.length <= 8, l); }
{ const P = make(), l = run(P, machine(60, 1), 6); ok('the size is not what is slow: the dots come back and other things are left out', P.px > .8e6 && P.tier === 2, { l, px: P.px }); }
{ const P = make(), l = run(P, () => 33.4, 20); ok('a screen held at 30 pictures a second does not end in a tiny picture', P.px > .8e6, { l, px: P.px }); }
{ const P = make(); let k = 0; const l = run(P, () => ++k%40 ? 16.7 : 90, 30); ok('a hiccup now and then does not shrink the picture', P.px >= .9e6, l); }
{ const P = make({ start: 1.2e6 }), l = run(P, machine(1, 6, 120), 40); ok('a screen with 120 pictures a second climbs too', P.px > 1.2e6, l); }
{ const P = make(); ok('coming back to the tab counts for nothing', !P.feed(45000) && P.px === .9e6); }
{ const P = make(); run(P, machine(4, 40), 5); const low = P.px; ok('a busy minute: small', low < .5e6, low); run(P, machine(2, 5), 300); ok('later it finds its way up again', P.px > low*2, P.px); }
{ const P = make(); let n = 0; while (P.px > .3e6 && n < 40) { P.feed(2400); n++; } ok('a computer that needs seconds for a picture gets a small one too', n < 25, n); }
console.log(`${good} passed, ${bad} failed`); process.exitCode = bad ? 1 : 0;
