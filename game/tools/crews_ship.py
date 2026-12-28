"""Puts baked people into the game: python crews_ship.py <folder with cast.json>. Copies crew_*.bin and writes assets/crews/crews.json = { body: the skeleton all share, people: { crew_x: file, bytes, far, palette, finishes, extra bones } }."""
import sys, os, json, shutil
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'crews'); os.makedirs(OUT, exist_ok=True); P = {k: v for k, v in json.load(open(f'{SRC}/cast.json'))['people'].items() if k.startswith('crew_')}; J = f'{OUT}/crews.json'; old = json.load(open(J)) if os.path.exists(J) else {'people': {}}; S = ('bones', 'parents', 'joints', 'helpers', 'height', 'props'); body = old.get('body') or {k: P[next(iter(P))][k] for k in S}; people = old['people']
for id, e in P.items():
    for f in (e['file'], e['far']['file']): shutil.copyfile(f'{SRC}/{f}', f'{OUT}/{f}.tmp'); os.replace(f'{OUT}/{f}.tmp', f'{OUT}/{f}')
    if e['bytes'] > 700*1024: raise SystemExit(f'{id} has {e["bytes"]//1024} KB, 700 are allowed')
    people[id] = {k: v for k, v in e.items() if k not in S or v != body[k]}
json.dump({'body': body, 'people': people}, open(J+'.tmp', 'w')); os.replace(J+'.tmp', J); print(len(people), 'people,', sum(e['bytes']+e['far']['bytes'] for e in people.values())//1024, 'KB; crews.json', os.path.getsize(J)//1024, 'KB')
