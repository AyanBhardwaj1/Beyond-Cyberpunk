// How large the picture may be. Measured on this computer instead of guessed: it starts small, goes straight to the size that fits when it is too slow, and tries a larger one only after ten steady seconds.
// Only numbers in here (px: dots in the picture, ms: time from one picture to the next), so it can be tested without a page. See scripts/pace.test.mjs
export const SLOW = 18.6, FAST = 17.9, STEADY = 10000;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function createPace({ start, least, most, tiers = 2 }) {
  let n = 0, sum = 0, worst = 0, good = 0, hold = 0, roof = most, before = null, stuck = 0, calm = 0, away = 0; const P = { px: clamp(start, least, most), tier: 0, changed: 0, get roof() { return roof; }, get stuck() { return stuck > 0; },
    // nothing counts for the next few pictures: something is being loaded, or the size has just changed
    pause(frames = 6) { hold = Math.max(hold, frames); n = sum = worst = 0; },
    // One picture came ms after the one before. True if the size or the tier is another one now
    feed(ms) {
      if (ms > 1000) { if (++away < 3) { P.pause(3); return false; } ms = 1000; } else away = 0;       // one long gap: the tab was away. Three in a row: this computer really is that slow
      if (hold > 0) { hold--; return false; } n++; sum += ms; worst = Math.max(worst, ms); if (sum < (n < 5 ? 900 : 420)) return false;
      const all = sum, m = n > 6 ? (sum-worst)/(n-1) : sum/n, had = P.px, tier = P.tier; n = sum = worst = 0; P.ms = m;       // one single hiccup in many is not the size's fault
      if (m > SLOW) { good = calm = 0;
        if (before && m > before.ms*.88) { stuck = m; P.px = Math.min(before.px, start); before = null; if (P.tier < tiers) P.tier++; }       // smaller did not help: something else is slow, so give the dots back and leave other things out
        else if (stuck && m < stuck*1.35) { if (P.tier < tiers) P.tier++; }
        else if (P.px > least*1.02) { before = { px: P.px, ms: m }; roof = P.px*.97; P.px = Math.max(least, P.px*clamp(15/m, .3, .92)); }
        else if (P.tier < tiers) P.tier++; }
      else { before = null; if (m < FAST) { stuck = 0; good += all; calm += all; if (calm > 120000 && roof < most) { roof = Math.min(most, roof*1.2); calm = 0; } if (good > STEADY) { good = 0; const to = Math.min(most, roof, P.px*1.2); if (to > P.px*1.005) P.px = to; else if (P.tier && calm > 60000) { P.tier--; calm = 0; } } } else good = 0; }
      if (P.px === had && P.tier === tier) return false; P.changed++; hold = 5; return true; } };
  return P;
}
