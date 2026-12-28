// Teo Adeyemi-Lind on the radio. Dry, tired, on Reid's side. He has never done anything braver than stay on shift.
// Each key is an event from ENGINE.md, or one of the moments ui.js works out for itself (marked *).
// once: only the first time in a sitting. wait: seconds before that key may speak again. odds: chance of speaking at all.
export const LINES = {
  start: { once: 1, text: ["Teo here. Wet night, and you're my whole board."] },
  glide: { once: 1, text: ['And there you go, gliding. I looked away for one second.'] },
  skim: { once: 1, text: ["That sign got dimmer and you got faster. I'm choosing not to do the maths."] },
  chain: { wait: 420, text: ["Five signs without touching the ground. The power company thinks you're weather.", 'Still going. I had to stand up to watch this.'] },          // * five skims in a row
  fast: { once: 1, text: ["You're doing a hundred and forty down a street I live near."] },                                                        // * over 40 m/s
  high: { once: 1, text: ["You're above the rain gauges. How's the view? I have a wall."] },                                                        // * high over the ward
  tether: { once: 1, text: ["You're on a string now. Fine. Nobody tells me anything."] },                                                           // * first swing
  slam: { wait: 300, text: ["I felt that landing from here, and I'm sitting down.", 'Knees, Reid. You only get the two.'] },                        // * a very hard landing
  lowLight: { wait: 200, text: ["You're nearly out of light. Find a sign. Find a toaster. Anything.", 'Running dim again. Go and stand near something bright.'] },   // *
  drain: { once: 1, text: ["Careful with that lamp. Somebody's reading under it."] },
  blackout: { wait: 240, text: ["Whole block's dark. Nine calls so far. I've told them it's romantic.", "There goes the block. I'm going to stop answering this phone."] },
  relight: { once: 1, text: ["Lights are back. Somebody cheered. Let's say it was for us."] },
  spotted: { wait: 260, text: ["One of them saw you, so all of them saw you. That's how they work.", "They know. I'd stop tiptoeing."] },
  lost: { wait: 200, text: ["They've lost you. Stay boring for a minute.", "They're looking in the wrong place. Let them."] },
  parry: { once: 1, text: ["Was that on purpose? Say yes. I'm writing it down as yes."] },
  takedown: { once: 1, text: ['Very quiet. The only thing I heard was the humming stop.'] },
  lowHealth: { wait: 150, text: ['Your pulse just rang my desk. Get out of there, please.', "I don't like this number, Reid. Move."] },                    // *
  won: { wait: 120, text: ["That's all of them. How are your hands? Check your hands.", "All down, all breathing. I'll send somebody with blankets."] },   // * the last one drops
  idle: { wait: 600, text: ["No rush. I'm paid by the hour. Badly, but by the hour."] },                                                            // * standing about
  shift: { once: 1, text: ["Quiet stretch. I had soup. It went cold in nineteen minutes. That's the news."] },                                      // * ten minutes in
  wet: { wait: 240, text: ["That's canal water. Don't swallow. Don't ask me why.", 'Out you come. I have a towel. It is over here, though.'] },                                  // * pulled out of the canal
  back: { wait: 300, text: ["You're back. I kept your seat. It's a roof."] },                                                                       // * a long pause ends
};
// one of these when the light closes. No game over: he brings Reid back.
export const RETURNS = ["I've got you. Breathe in. You're back where it was quiet.", "That one hurt, and I wasn't even there. Again, when you're ready.", "You went dark for a minute. I didn't enjoy it. Up you get.", "We'll call that a rest. You're allowed a rest.", 'Still with me? Good. The form for this is eleven pages long.'];

// Decides when he speaks: never over somebody else, never twice in a hurry.
export function createRadio(W) {
  const next = {}, turn = {}; let quiet = 0, pending = null, clock = 0, fallen = 0, still = 0, dimmed = false, hurt = false, wasFight = false, downs = 0, links = 0, linkT = 0, paused = 0;
  const say = text => W.emit('say', { who: 'Teo', text, secs: 1.1+text.length*.05 });
  const TASK = new Set(['lowLight', 'lowHealth', 'spotted', 'wet', 'slam', 'blackout']);     // while a mission runs it has the radio, and only these may cut in
  function moment(key) { const l = LINES[key]; if (!l || (W.story?.list && key === 'start') || (W.story?.now && !TASK.has(key)) || (next[key] ?? 0) > clock || pending) return; next[key] = l.once ? Infinity : clock+l.wait; pending = { key, age: 0 }; }
  for (const k of ['skim', 'drain', 'blackout', 'relight', 'spotted', 'lost', 'parry', 'takedown']) W.on(k, () => moment(k));
  W.on('respawn', e => { if (e?.wet) moment('wet'); }); W.on('glide', e => { if (e?.on) moment('glide'); }); W.on('land', e => { if ((e?.speed ?? 0) > 26) moment('slam'); }); W.on('down', e => { if (e?.actor?.team === 'choir') downs++; }); W.on('skim', () => { links = linkT > 0 ? links+1 : 1; linkT = 3; if (links === 5) moment('chain'); });
  W.on('say', d => { quiet = Math.max(quiet, (d?.secs ?? 3)+(d?.who === 'Teo' ? 7 : 1)); }); W.on('pause', () => { paused = performance.now(); }); W.on('resume', () => { if (paused && performance.now()-paused > 9e4) moment('back'); });
  return { moment, returned: () => RETURNS[fallen++%RETURNS.length], forget() { pending = null; wasFight = false; downs = 0; },
    update(dt, fight) { const H = W.hero; clock += dt; quiet -= dt; linkT -= dt; const hp = (H.hp ?? 100)/(H.maxHp || 100), l = H.lumen ?? 60, sp = Math.hypot(H.v[0], H.v[1], H.v[2]);
      if (l > 40) dimmed = false; else if (l < 9 && !dimmed) { dimmed = true; moment('lowLight'); } if (hp > .6) hurt = false; else if (hp < .3 && !hurt) { hurt = true; moment('lowHealth'); }
      if (wasFight && !fight && downs) { moment('won'); downs = 0; } if (fight && !wasFight) downs = 0; wasFight = fight;
      if (sp > 40) moment('fast'); if (H.p[1] > 70) moment('high'); if (H.state === 'tether') moment('tether'); still = sp > .5 || fight ? 0 : still+dt; if (still > 50) { still = 0; moment('idle'); } if (clock > 600 && !fight) moment('shift');
      if (pending) { pending.age += dt; if (quiet <= 0 && pending.age > .7) { const t = LINES[pending.key].text, i = turn[pending.key] ?? 0; turn[pending.key] = i+1; const text = t[i%t.length]; pending = null; say(text); } else if (pending.age > 5) pending = null; } } };
}
