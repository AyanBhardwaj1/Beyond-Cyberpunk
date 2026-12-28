// Bones on their way to the graphics card: up to 64 in one figure, three rows each instead of four, because the fourth is always 0 0 0 1. That is 192 of the 256 uniform vectors every device with WebGL 2 has.
// Matrices stay as they are everywhere else: 16 numbers a bone, column by column, as body.write() and W.figures.matrices(a) give them. Only what a shader is sent is packed.
//
//   in the vertex shader   layout(location=3) in uvec4 B;layout(location=4) in vec4 K;${BONES}  and then  mat4 m=pose(B,K);
//   when drawing           Q.rows = rows(W.figures.matrices(a)); G.set(prog, Q);
//
// rows() always fills the same array, so send it before the next figure asks. Nothing is made anew per figure or picture. Shorter lists than 64 are fine, as long as the mesh uses no bone past their end.
export const MOST = 64;
export const BONES = `uniform vec4 rows[${MOST*3}];mat4 pose(uvec4 b,vec4 k){ivec4 i=ivec4(b)*3;return transpose(mat4(rows[i.x]*k.x+rows[i.y]*k.y+rows[i.z]*k.z+rows[i.w]*k.w,rows[i.x+1]*k.x+rows[i.y+1]*k.y+rows[i.z+1]*k.z+rows[i.w+1]*k.w,rows[i.x+2]*k.x+rows[i.y+2]*k.y+rows[i.z+2]*k.z+rows[i.w+2]*k.w,vec4(0.,0.,0.,1.)));}`;
const all = new Float32Array(MOST*12), part = Array.from({ length: MOST+1 }, (_, n) => all.subarray(0, n*12));
export function rows(skin) {
  const n = Math.min(MOST, skin.length >> 4); for (let i = 0; i < n; i++) { const s = i*16, o = i*12; for (let r = 0; r < 3; r++) { all[o+r*4] = skin[s+r]; all[o+r*4+1] = skin[s+4+r]; all[o+r*4+2] = skin[s+8+r]; all[o+r*4+3] = skin[s+12+r]; } } return part[n];
}
