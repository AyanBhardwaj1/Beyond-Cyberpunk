// Puts people from the crowd kit together and writes them as ordinary figures, so preview.py and pose_dump.mjs can show them.
//   node kit_dump.mjs <kit dir> <out dir> <look[:seed[:far]]> ...
import fs from 'node:fs';
const [kd, od, ...list] = process.argv.slice(2), kit = JSON.parse(fs.readFileSync(kd+'/kit.json', 'utf8')), raw = fs.readFileSync(kd+'/kit.bin'), [nv, ni, S] = [0, 4, 8].map(o => raw.readUInt32LE(o)), people = {}; fs.mkdirSync(od, { recursive: true });
for (const q of list.length ? list : Object.keys(kit.looks)) {
  const [name, seed = '1', far] = q.split(':'), look = kit.looks[name], id = q.replace(/:/g, '_'), V = [], X = []; let n = 0, r = +seed*2654435761 >>> 0; const rnd = () => (r = Math.imul(r^r >>> 15, 0x2c1b3c6d)+0x6D2B79F5 >>> 0)/4294967296, pick = l => l[Math.floor(rnd()*l.length)];
  for (const p of Object.values(look.parts)) { const [v0, vc, i0, ic] = kit.parts[p][far ? 'far' : 'near']; V.push(raw.subarray(16+v0*S, 16+(v0+vc)*S)); for (let i = 0; i < ic; i++) X.push(raw.readUInt32LE(16+nv*S+(i0+i)*4)+n); n += vc; }
  const face = kit.parts[look.parts.head], palette = kit.palette.map(p => ({ ...p, color: look.colours[p.name] ?? (p.name === 'skin' ? face.skin : p.name === 'hair' && face.age === 'old' ? pick(kit.colours.grey) : kit.colours[p.name] ? pick(kit.colours[p.name]) : p.color) })), s = palette[0].color; palette[9].color = [s[0]*.86, s[1]*.60, s[2]*.62];
  const h = Buffer.alloc(16); [n, X.length, S, 0].forEach((x, i) => h.writeUInt32LE(x, i*4)); fs.writeFileSync(`${od}/${id}.bin`, Buffer.concat([h, ...V, Buffer.from(Uint32Array.from(X).buffer)]));
  people[id] = { file: id+'.bin', bones: kit.bones, parents: kit.parents, joints: kit.joints, props: [], helpers: {}, palette, build: kit.builds[look.build], vertices: n, triangles: X.length/3 }; console.log(id.padEnd(20), 'tris', X.length/3, 'verts', n);
}
fs.writeFileSync(od+'/cast.json', JSON.stringify({ people }));
