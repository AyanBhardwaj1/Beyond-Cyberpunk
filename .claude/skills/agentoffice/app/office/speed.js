// The speed report and the frame counter. The numbers come from the room (office.room.speed()), measured only while somebody moves:
// standing still the office draws less on purpose. Nothing here leaves the page by itself, the report only goes to the clipboard.
export const VERSION = 'office10';       // the release, changed when a version is frozen
const known = v => typeof v === 'number' && Number.isFinite(v), n1 = v => v.toFixed(1).replace(/\.0$/, ''), whole = v => Math.round(v).toLocaleString('en-US');
// "Chrome 131, macOS": enough to know what it ran on
export function browserName(ua = '', brands = []) {
  const own = brands.find(b => /Edge|Opera|Brave/.test(b.brand)) ?? brands.find(b => /Chrome/.test(b.brand)) ?? brands.find(b => /Chromium/.test(b.brand)), m = /(Edg|OPR|Firefox|CriOS|FxiOS|Chrome)\/(\d+)/.exec(ua) ?? (/Safari\//.test(ua) ? [0, 'Safari', /Version\/([\d.]+)/.exec(ua)?.[1] ?? ''] : null), names = { Edg: 'Edge', OPR: 'Opera', CriOS: 'Chrome', FxiOS: 'Firefox' };
  const on = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
  return [own ? `${own.brand} ${own.version}` : m ? `${names[m[1]] ?? m[1]} ${m[2]}`.trim() : 'unknown browser', on].filter(Boolean).join(', '); }
// q: what room.speed() gives, or null without the room. env: {ua, brands, w, h, ratio, quality, where, at}
export function speedText(q, env) {
  const s = q ?? {}, or = (v, f = n1) => known(v) ? f(v) : 'not known', out = [`Agent Office, speed report`, `Version: ${VERSION}, ${env.at ?? new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`, `Browser: ${browserName(env.ua, env.brands)}`, `Graphics chip: ${s.gpu || 'not given by the browser'}`, `Window: ${env.w} x ${env.h}, ${n1(env.ratio || 1)} dots per point`];
  if (!q) return [...out, 'The 3D room is not open, so there is nothing to measure.'].join('\n');
  out.push(`Picture: ${known(s.w) && known(s.h) ? `${s.w} x ${s.h}, ${whole(s.w*s.h/1000)} thousand dots` : 'not known'}, ${s.light ? 'light' : 'full'} drawing${known(s.samples) ? `, ${s.samples} edge samples` : ''}`, `Quality setting: ${env.quality}`); if (env.where) out.push(`Place: ${env.where}`);
  if (!known(s.fps) || !(s.secs >= 1)) out.push('Speed while moving: nobody has moved in the last minute, so it is not known.');
  else out.push(`Speed while moving: ${n1(s.fps)} pictures a second, measured over ${Math.round(s.secs)} s of the last minute`, `Time per picture: ${or(s.avg)} ms on average, middle ${or(s.mid)}, 95 of 100 within ${or(s.p95)}, worst ${or(s.worst)}`, `Pictures over 20 ms: ${known(s.over20) ? `${n1(s.over20*100)} of 100` : 'not known'}`, `Script per picture: ${or(s.script)} ms`);
  out.push(`Draws: ${or(s.draws, whole)}, triangles: ${or(s.tris, whole)}, people in the picture: ${or(s.people, whole)}`, `Size of the picture changed: ${or(s.changed ?? s.resized, whole)} times`); return out.join('\n'); }
// The words of the counter: the speed while you move, and an honest word when you do not
export const countText = q => !q ? '' : known(q.now) ? `${Math.round(q.now)} a second${known(q.mid) ? `, ${n1(q.mid)} ms` : ''}` : 'Standing still';
