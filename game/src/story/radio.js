// Lines that wait their turn. radio.say(['Teo: text', 'Reid: text'], {gap, after}) queues; hush() drops what has not been said.
// A line is short enough to be read in flight, so its time on screen follows its length.
export const secsOf = t => 1.35+t.length*.052;
export function createRadio(W) {
  const queue = []; let left = 0, wait = 0; const who = new Map();
  const R = { get busy() { return left > 0 || queue.length > 0; }, get left() { let s = left+wait; for (const q of queue) s += secsOf(q.text)+q.gap; return s; }, who,
    say(lines, { gap = .28, after = 0 } = {}) { let first = true; for (const l of [lines].flat()) { const i = l.indexOf(': '); queue.push({ who: l.slice(0, i), text: l.slice(i+2), gap: first ? after : gap }); first = false; } },
    hush() { queue.length = 0; left = 0; wait = 0; },
    update(dt) { if (left > 0) { left -= dt; if (left > 0) return; wait = 0; } if (!queue.length) return; const q = queue[0]; if ((wait += dt) < q.gap) return; queue.shift(); const a = who.get(q.who), secs = secsOf(q.text); left = secs; wait = 0; if (a?.n) { a.n.speakT = secs; a.n.talk = 1; for (const b of who.values()) if (b !== a && b.n) b.n.talk = 0; } W.emit('say', { who: q.who, text: q.text, secs: secs+.15, actor: a, p: a?.p, story: true }); } };
  return R;
}
