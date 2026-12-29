"""install.py id... : puts finished people from full/ into the skill, files and people.json in one go. Everything else in people.json stays."""
import sys, os, json, shutil
O = '$WORK/ofaces/full'; D = os.environ.get('DEST', '/home/user/GameCreate/.claude/skills/agentoffice/app/assets/people'); a, b = json.load(open(f'{D}/people.json')), json.load(open(f'{O}/people.json')); assert a['bones'] == b['bones'] and a['parent'] == b['parent'] and a['version'] == b['version'], 'the skeleton differs'
for i in sys.argv[1:]:
    p = b['people'][i]; assert len(p['palette']) == 17 and len(p['joints']) == len(a['bones']) and set(a['people'].get(i, p)) <= set(p), i
    n = os.path.getsize(f'{O}/{i}.bin'); assert n > 16+p['verts']*28+p['tris']*3*(4 if p['wide'] else 2), i; a['people'][i] = p; shutil.copy(f'{O}/{i}.bin', f'{D}/.{i}.new')
open(f'{D}/.people.new', 'w').write(json.dumps(a, separators=(',', ':')))
for i in sys.argv[1:]: os.replace(f'{D}/.{i}.new', f'{D}/{i}.bin')
os.replace(f'{D}/.people.new', f'{D}/people.json'); print('in place:', *sys.argv[1:], '| all:', *a['people'])
