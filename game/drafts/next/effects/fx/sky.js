// "First surface under the sky" for the whole district, drawn once from the collision boxes: where rain stops and splashes land.
// It reaches 40 m beyond the bounds of the ward, so also over the outer street and the sea wall.
// Drawn water lies .12 m above the top of its collision box.
export function createSky(W) {
  const { G } = W, { gl } = G, [x0, z0, x1, z1] = W.city.bounds, pad = 40, X = x0-pad, Z = z0-pad, w = x1-x0+pad*2, d = z1-z0+pad*2, cell = Math.max(.5, Math.max(w, d)/1024), nx = Math.ceil(w/cell), nz = Math.ceil(d/cell), H = new Float32Array(nx*nz*2);
  const raster = () => { for (let i = 0; i < H.length; i += 2) { H[i] = -999; H[i+1] = 0; }
    for (const b of W.city.solid.boxes) { if (b.off || b.kind === 'rail') continue; const water = b.kind === 'water' ? 1 : 0, top = b.c[1]+b.h[1]+water*.12, i0 = Math.max(0, Math.floor((b.c[0]-b.ex-X)/cell)), i1 = Math.min(nx-1, Math.ceil((b.c[0]+b.ex-X)/cell)), j0 = Math.max(0, Math.floor((b.c[2]-b.ez-Z)/cell)), j1 = Math.min(nz-1, Math.ceil((b.c[2]+b.ez-Z)/cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = (j*nx+i)*2; if (H[o] >= top) continue; const wx = X+(i+.5)*cell-b.c[0], wz = Z+(j+.5)*cell-b.c[2]; if (Math.abs(wx*b.cos-wz*b.sin) > b.h[0] || Math.abs(wx*b.sin+wz*b.cos) > b.h[2]) continue; H[o] = top; H[o+1] = water; } } };
  raster(); const tex = G.tex(nx, nz, { internal: gl.RG16F, format: gl.RG, type: gl.FLOAT, filter: gl.NEAREST, data: H });
  const S = { tex, box: new Float32Array([X, Z, 1/(nx*cell), 1/(nz*cell)]),
    at(x, z) { const i = Math.floor((x-X)/cell), j = Math.floor((z-Z)/cell); return i < 0 || j < 0 || i >= nx || j >= nz ? -999 : H[(j*nx+i)*2]; },
    water(x, z) { const i = Math.floor((x-X)/cell), j = Math.floor((z-Z)/cell); return i >= 0 && j >= 0 && i < nx && j < nz && H[(j*nx+i)*2+1] > .5; },
    // height of the surface below a point: free in the open, one ray when something is overhead
    floor(x, y, z) { const h = S.at(x, z); if (h > -900 && h <= y+.6) return h; const g = W.city.solid.ground(x, y+.3, z, 60); return g ? g.p[1] : y-60; },
    refresh() { raster(); gl.bindTexture(gl.TEXTURE_2D, tex.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, nz, gl.RG, gl.FLOAT, H); } };
  return S;
}
