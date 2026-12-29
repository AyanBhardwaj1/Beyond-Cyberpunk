"""Last step for the bodies of the crews, after crews_build, lean, ship and crews_mend: near and far of one body go into one file, because they are always fetched together.
    python crews_pack.py <folder with crews.json and the single files> <out>
One file is the word CRW2, how many records, then one or two records, one after the other: points, indices, bytes per point, 2 (indices of two bytes) | points | indices, filled up to four bytes. src/crews/looks.js reads them.
crews.json: `bytes` is the whole file and `far` is only true. To work on the bodies again start from the single files, or take a packed one apart with unpack()."""
import json, math, os, struct, sys, array
HEAD = b'CRW2'      # check.mjs would otherwise read it as an ordinary model; so whatever it checks there is checked here
def record(b):
    nv, ni, stride, wide = struct.unpack('<4I', b[:16]); at = 16+nv*stride; idx = array.array('I'); idx.frombytes(b[at:at+ni*4]); assert len(idx) == ni and max(idx) < nv < 65536 and stride == 28 and not wide and ni % 3 == 0 and at+ni*4 == len(b); assert all(math.isfinite(x) for i in range(nv) for x in struct.unpack_from('<3f', b, 16+i*stride))
    out = struct.pack('<4I', nv, ni, stride, 2)+b[16:at]+array.array('H', idx).tobytes(); return out+b'\0'*(-len(out) % 4)
def unpack(b):
    assert b[:4] == HEAD; r, at = [], 8
    while at < len(b): nv, ni, stride, w = struct.unpack('<4I', b[at:at+16]); p = at+16+nv*stride; idx = array.array('H'); idx.frombytes(b[p:p+ni*2]); r.append(struct.pack('<4I', nv, ni, stride, 0)+b[at+16:p]+array.array('I', idx).tobytes()); at = p+ni*2; at += -at % 4
    return r
if __name__ == '__main__':
    src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); d = json.load(open(f'{src}/crews.json')); was = now = 0
    for n, q in d['people'].items():
        parts = [open(f'{src}/{q["file"]}', 'rb').read()]+([open(f'{src}/{q["far"]["file"]}', 'rb').read()] if q.get('far') else []); b = HEAD+struct.pack('<I', len(parts))+b''.join(map(record, parts)); assert unpack(b) == parts, n
        open(f'{out}/{q["file"]}', 'wb').write(b); q['bytes'] = len(b); q['far'] = len(parts) > 1; was += sum(map(len, parts)); now += len(b)
    json.dump(d, open(f'{out}/crews.json', 'w'), separators=(',', ':')); print(len(d['people']), 'bodies,', was//1024, 'KB before,', now//1024, 'KB now')
