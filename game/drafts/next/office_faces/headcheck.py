import json,struct,sys
d=sys.argv[1]; P=json.load(open(d+'/people.json'))['people']
for i in P:
    if i=='you': continue
    try: b=open(f'{d}/{i}.bin','rb').read()
    except FileNotFoundError: print(i,'NO FILE'); continue
    nv,ni,st,done=struct.unpack('<4I',b[:16]); p=P[i]; print(f"{i:8} head {nv} {ni//3} json {p['verts']} {p['tris']} split {p.get('split')} {'OK' if p['verts']==nv and p['tris']*3==ni else 'DIFFERENT'} under {done} far {b.count(b'FAR1')} {len(b)/1e6:.2f} MB")
