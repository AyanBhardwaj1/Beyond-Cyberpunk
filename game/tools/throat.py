"""For heads that leave the jaw free: takes the flap under the chin off the body.   python3 throat.py <body.bin> <out.bin>
The flap lies flat at 1.60 m and reaches 5 cm forward of the neck. It belongs to the closed helmets, which hide it; under a free jaw one looks through its back into the collar. The neck itself meets the head without it."""
import struct, sys, numpy as np
def loose(p, t):
    """which triangles are the flap: those with a point that lies flat at the cut and outside the rim of the neck. The rim itself (0, 1.601, .049) stays, and so does everything that reaches below the cut"""
    q = (p[:, 1] > 1.5995) & (p[:, 1] < 1.603) & (p[:, 2] > .0425) & ~((np.abs(p[:, 0]) < .004) & (p[:, 2] < .052)); return q[t].any(1) & (p[t][..., 1].min(1) > 1.5995)
def cut(src, dst):
    b = open(src, 'rb').read(); nv, ni, st = struct.unpack('<3I', b[:12]); v = np.frombuffer(b, np.uint8, nv*st, 16).reshape(nv, st); p = v[:, :12].copy().view('<f4').reshape(-1, 3); t = np.frombuffer(b, np.uint32, ni, 16+nv*st).reshape(-1, 3); k = loose(p, t); t = t[~k]; used, new = np.unique(t, return_inverse=True)
    open(dst, 'wb').write(struct.pack('<3I', len(used), t.size, st)+b[12:16]+v[used].tobytes()+new.reshape(-1).astype('<u4').tobytes()+b[16+nv*st+ni*4:]); print(f'{src.split("/")[-1]}: {k.sum()} triangles off, {len(t)} left, {nv-len(used)} points fewer')
if __name__ == '__main__': cut(*sys.argv[1:3])
