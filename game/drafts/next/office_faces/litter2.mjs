// litter.mjs people.js : kilobytes of garbage drawPeople leaves per picture, eleven people, pretend WebGL
import { readFileSync, copyFileSync } from 'node:fs'; const A = process.argv[3], file = `${A}/office/people.test${process.pid}.js`; copyFileSync(process.argv[2], file); const { drawPeople, Person } = await import(file); (await import('node:fs')).unlinkSync(file);
const P = JSON.parse(readFileSync(`${A}/assets/people/people.json`)), gl = new Proxy({}, { get: (_, k) => typeof k === 'string' && k === k.toUpperCase() ? k : () => 1 }), G = { gl, tex: () => ({ tex: 1, target: 1 }), program: () => ({ u: {} }), empty: 1, grain: { tex: 1, target: 1 } }, pr = { u: { strand: { loc: 1 } }, far: { u: {} } }, ids = Object.keys(P.people), all = [];
for (let i = 0; i < 11; i++) { const id = ids[i%ids.length], p = P.people[id]; const o = new Person({ id: id+i, ...p, look: id, desk: { seat: [i*2, 0, 3+i], yaw: 0 }, mesh: { lod: [{ first: 0, count: 9 }, { first: 9, count: 9 }], count: 30, split: 20, wide: 2, type: 5, col: { tex: 1, target: 1 }, rel: { tex: 1, target: 1 } }, sh: new Float32Array(27) }, P, i); o.idle = false; o.update(.05, 1, [0, 1.6, 0], false, true); o.visible = true; all.push(o); }
  let cur = null;
  // use(program, {uniform: value}). Textures are passed as {tex, target}.
  G.use = (P, vals) => { if (cur !== P) { gl.useProgram(P.p); cur = P; } if (vals) G.set(P, vals); return P; };
  G.set = (P, vals) => {
    for (const k in vals) {
      const u = P.u[k], v = vals[k]; if (!u) continue;
      switch (u.type) {
        case gl.FLOAT: u.size > 1 ? gl.uniform1fv(u.loc, v) : gl.uniform1f(u.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.loc, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.loc, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.loc, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.loc, false, v); break; case gl.INT: case gl.BOOL: gl.uniform1i(u.loc, v); break;
        default: gl.activeTexture(gl.TEXTURE0+u.unit); gl.bindTexture(v?.target, v?.tex); gl.uniform1i(u.loc, u.unit);
      }
    }
  };

const src = readFileSync(process.argv[2], 'utf8'), types = { float: 'FLOAT', vec2: 'FLOAT_VEC2', vec3: 'FLOAT_VEC3', vec4: 'FLOAT_VEC4', mat4: 'FLOAT_MAT4', sampler2D: 'T', samplerCube: 'T' }, names = {}; for (const m of src.matchAll(/uniform (\w+) ([^;]+);/g)) for (const q of m[2].split(',')) { const [, n, z] = q.match(/(\w+)(?:\[(\w+)\])?/); names[n] = { loc: { n }, type: types[m[1]] ?? 'T', size: z ? 9 : 1, unit: 1 }; } const uni = () => Object.fromEntries(Object.entries(names).map(([k, v]) => [k, { ...v }])); pr.u = uni(); pr.far.u = uni(); pr.u.strand ??= { loc: 1, type: 'FLOAT', size: 1 };
const s = { vp: new Float32Array(16), eye: [0, 1.6, 0], env: { tex: 1, target: 1 }, envC: [0, 1, 0], lod: [5, 14] }; for (let i = 0; i < 3000; i++) { s.eye[0] = i%20; drawPeople(G, pr, all, s); } gc(); const n = 400, a = process.memoryUsage().heapUsed; for (let i = 0; i < n; i++) { s.eye[0] = i*.05; drawPeople(G, pr, all, s); } console.log((process.memoryUsage().heapUsed-a > 0 ? (process.memoryUsage().heapUsed-a)/n/1024 : NaN).toFixed(2), 'kB a picture');
