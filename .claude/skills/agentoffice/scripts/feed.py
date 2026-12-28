"""What every agent of a session is doing right now, read from the record the session keeps of its own steps. Standard library only.

Nobody has to report anything for this: each agent gets a desk, a name, a job and a line that says what they do this moment.
crew.json (beside status.json) can say more about them: { "<agent id>": {"desk": "dex", "job": "engineer", "team": "Movement", "title": "...", "reportsTo": "chief"} }
"""
import datetime as dt, glob, hashlib, json, os, re, time
from pathlib import Path
from work import BLOCK, NEVER, Cover
_cover = Cover()
def hush(s): return _cover(str(s))

HERE = Path(__file__).resolve().parent
RECENT, KEEP, FIRST = 9, 60, 3_000_000
IMAGE = re.compile(r'\.(png|jpe?g|webp|gif|svg)$', re.I)
FILE = r'[\w./~$@+-]*[\w-]+\.(?:js|mjs|cjs|ts|tsx|jsx|css|html|py|json|md|txt|sh|sql|go|rs|java|kt|swift|c|cc|cpp|h|rb|php|vue|svelte|yml|yaml|toml|glsl|csv)\b'

# ---------------------------------------------------------------- one step in plain words
def base(p): return os.path.basename(str(p).rstrip('/')) or 'a file'
def short(s, n=140):
    s = re.sub(r'\s+', ' ', hush(str(s or ''))).strip()
    return s if len(s) <= n else s[:n-1].rstrip()+'…'
def snippet(text, n=16):
    if BLOCK.search(str(text or '')): return []
    rows = [hush(r.replace('\t', '  '))[:150].rstrip() for r in str(text or '').split('\n')[:400]]
    while rows and not rows[0].strip(): rows.pop(0)
    return rows[:n]
def shell(cmd):
    """(kind, sentence, code) for a shell command."""
    c = re.sub(r'\\\n', ' ', cmd)
    m = re.search(r'\bcat\s*>+\s*["\']?([^\s"\'<|;&]+)["\']?\s*<<-?\s*["\']?(\w+)["\']?[^\n]*\n([\s\S]*?)(?:\n\2\b|$)', c) or re.search(r'\bcat\s*<<-?\s*["\']?(?P<e>\w+)["\']?\s*>+\s*(\S+)', c)
    if m and 'e' not in m.groupdict(): return 'edit', f'Writing {base(m[1])}', {'file': base(m[1]), 'lines': snippet(m[3])}
    if m: return 'edit', f'Writing {base(m[2])}', None
    here = re.search(r'python3?\b[^\n]*<<-?\s*["\']?(\w+)["\']?[^\n]*\n([\s\S]*?)(?:\n\1\b|$)', c)
    if here and re.search(r"\.write\(|write_text|json\.dump\(", here[2]):
        f = re.search(r'["\']('+FILE+r')["\']', here[2])
        if f: return 'edit', f'Editing {base(f[1])}', None
    m = re.search(r'\bsed\s+(?:-\w+\s+)*-i\b[^\n;|&]*?\s('+FILE+')', c)
    if m: return 'edit', f'Editing {base(m[1])}', None
    if re.search(r'\bfor \w+ in \$\(seq|\buntil\b|\bwhile\b', c) and re.search(r'\bsleep\b', c): return 'wait', 'Waiting for a run to finish', None
    m = re.search(r'\bsim\.mjs\s+([\w-]+)', c)
    if m: return 'run', f'Testing: {m[1]}', None
    if re.search(r'\b(pytest|jest|vitest|npm (run )?test|yarn test|go test|cargo test|check\.mjs|phpunit|rspec)\b', c): return 'run', 'Running the tests', None
    m = re.search(r'\b([\w-]+[._]tests?)\.\w+|\btests?/([\w-]+)\.(?:mjs|cjs|js|py)\b', c)
    if m and re.search(r'\b(node|python3?|deno|bun)\b', c) and not re.search(r'\b(shot|play|look)\b', m[0]): return 'run', f'Running the test {(m[1] or m[2]).split(".")[0]}', None
    if re.search(r'\b(shot|play|look\w*|pic\w*|screenshot)\.(c|m)?js\b|playwright|screenshot', c): return 'look', 'Taking pictures of the running page', None
    if re.search(r'\bgit (commit|push|add)\b', c): return 'run', 'Saving the work', None
    if re.search(r'\bgit (diff|log|status|show|blame)\b', c): return 'read', 'Looking at the changes', None
    if re.search(r'\bsleep\s+\d{2,}', c): return 'wait', 'Waiting for a run to finish', None
    m = re.search(r'(?:\bnode|\bpython3?|\$PY|/python|\bbash|\bsh)\s+(?:-[\w=-]+\s+)*(\S+\.(?:py|mjs|cjs|js|sh))\b', c)
    if m: return 'run', f'Running {base(m[1])}', None
    if re.search(r'\b(npm|yarn|pnpm|pip|cargo|make|docker|go build)\b', c): return 'run', 'Building the project', None
    if re.search(r'\bconvert\b|\bmontage\b|\bffmpeg\b', c): return 'look', 'Putting pictures together', None
    f = re.findall(FILE, c)
    if re.search(r'\b(grep|rg|ag)\b', c): return 'read', f'Searching {base(f[-1])}' if f else 'Searching the code', None
    if f and re.search(r'\b(sed -n|cat|head|tail|less|wc|cut|awk)\b', c): return 'read', f'Reading {base(f[0])}', None
    if here: return 'run', 'Checking numbers', None
    if re.search(r'\b(ls|find|ps|du|stat|tree)\b', c): return 'read', 'Looking through the files', None
    return 'run', 'Running a command', None
def step(name, i):
    """(kind, sentence, code) for one tool use, or None when it says nothing about the work."""
    i = i if isinstance(i, dict) else {}; f = i.get('file_path') or i.get('notebook_path') or i.get('path') or ''
    if name == 'Bash':
        k, t, code = shell(str(i.get('command') or '')); d = short(i.get('description'))
        return k, d or t, code
    if name in ('Edit', 'MultiEdit', 'NotebookEdit'):
        e = i.get('edits') or [i]; new = e[-1].get('new_string') or i.get('new_source') or ''
        return 'edit', f'Editing {base(f)}', {'file': base(f), 'lines': snippet(new)}
    if name == 'Write': return 'edit', f'Writing {base(f)}', {'file': base(f), 'lines': snippet(i.get('content'))}
    if name == 'Read': return ('look', f'Looking at the picture {base(f)}', None) if IMAGE.search(str(f)) else ('read', f'Reading {base(f)}', None)
    if name in ('Grep', 'Glob'): return 'read', f'Searching for {short(i.get("pattern"), 60)}', None
    if name in ('WebSearch', 'WebFetch'): return 'read', f'Looking up {short(i.get("query") or i.get("url"), 90)}', None
    if name == 'Agent' or name == 'Task': return 'talk', f'Starting a helper: {short(i.get("description"), 90)}', None
    if name == 'SendMessage': return 'talk', f'Sending word: {short(i.get("summary"), 100)}' if i.get('summary') else 'Sending word to a colleague', None
    if name == 'Workflow': return 'run', 'Starting a group of helpers', None
    if name == 'Skill': return 'read', f'Opening the guide {short(i.get("skill"), 60)}', None
    if name in ('ToolSearch', 'TaskUpdate', 'TaskCreate', 'TaskList', 'TaskGet', 'TodoWrite', 'SubagentHandback') or '__db_' in name or 'memory' in name: return None
    if name.endswith(('publish_files', 'publish_version', 'edit_version')): return 'run', 'Putting the page online', None
    if name.startswith('mcp__'): return 'run', f'Using {name.split("__")[-1].replace("_", " ")}', None
    return 'run', f'Using {name}', None

# ---------------------------------------------------------------- the record of a session
def session_dir(given=None):
    if given: return Path(given)
    root = Path(os.environ.get('CLAUDE_CONFIG_DIR') or Path.home()/'.claude')/'projects'; sid = os.environ.get('CLAUDE_CODE_SESSION_ID') or os.environ.get('CLAUDE_SESSION_ID')
    if sid:
        hit = glob.glob(str(root/'*'/sid)) or [p[:-6] for p in glob.glob(str(root/'*'/f'{sid}.jsonl'))]
        if hit: return Path(hit[0])
    here = Path.cwd().resolve()
    for p in (here, *here.parents):
        logs = sorted((root/re.sub(r'[^A-Za-z0-9]', '-', str(p))).glob('*.jsonl'), key=os.path.getmtime)
        if logs: return logs[-1].with_suffix('')
    return None
def read_new(path, st):
    """Follow one record from where we stopped, keep only short plain lines."""
    size = os.path.getsize(path); pos = st.get('pos')
    if pos is None or pos > size: pos = max(0, size-FIRST); st.update(steps=[], open={}, files=[], code=None, words=None)
    with open(path, 'rb') as h: h.seek(pos); raw = h.read()
    if pos and 'pos' not in st: k = raw.find(b'\n')+1; raw = raw[k:]; pos += k
    cut = raw.rfind(b'\n')+1; st['pos'] = pos+cut                          # not from the size: the record can grow while it is read
    for row in raw[:cut].split(b'\n'):
        if b'"tool_result"' in row[:200000] and b'"tool_use_id"' in row:
            for t in re.findall(rb'"tool_use_id"\s*:\s*"([^"]+)"', row[:400000]): st['open'].pop(t.decode(), None)
            continue
        if b'"assistant"' not in row or len(row) > 2_000_000: continue
        try: d = json.loads(row)
        except ValueError: continue
        if d.get('type') != 'assistant': continue
        at = str(d.get('timestamp') or '')[:19]+'Z'
        for x in (d.get('message') or {}).get('content') or []:
            if not isinstance(x, dict): continue
            if x.get('type') == 'tool_use':
                s = step(x.get('name') or '', x.get('input'))
                if not s: continue
                k, t, code = s; st['steps'].append([at, k, t]); st['open'][x.get('id') or at] = at
                m = re.match(r'(?:Editing|Writing) (\S+)$', t) if k == 'edit' else None; f = code['file'] if code else m and m[1]
                if f: st['files'] = ([f]+[q for q in st['files'] if q != f])[:8]
                if code and code['lines'] and not NEVER.search(code['file']): st['code'] = {**code, 'at': at}          # never the inside of a file that holds secrets
            elif x.get('type') == 'text' and str(x.get('text')).strip(): st['words'] = [at, short(re.split(r'(?<=[.!?])\s|\n', x['text'].strip())[0], 180)]
            elif x.get('type') == 'thinking': st['think'] = at
    st['steps'] = st['steps'][-KEEP*4:]; st['open'] = dict(list(st['open'].items())[-6:])
    return st
def born(path):
    """When this agent started: the first time in its record. It decides who gets which desk, so it may never change."""
    with open(path, 'rb') as h:
        for _ in range(12):
            m = re.search(rb'"timestamp"\s*:\s*"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)', h.readline())
            if m: return m[1].decode()+'Z'
    return ''
def secs(at):
    try: return dt.datetime.fromisoformat(at.replace('Z', '+00:00')).timestamp()
    except ValueError: return 0
def person(st, now, ended):
    steps = st['steps']; last = steps[-1] if steps else None; o = {'recent': [{'at': a, 'kind': k, 'text': t} for a, k, t in steps[-RECENT:]][::-1], 'hour': sum(1 for s in steps if now-secs(s[0]) < 3600), 'files': st['files']}
    at = max([s for s in (last and last[0], st.get('think'), (st.get('words') or [''])[0]) if s] or [''])
    if not at: return None
    kind, text = (last[1], last[2]) if last else ('think', 'Getting started')
    if last and not st['open']:                                         # the last step is over: thinking about what comes next
        if st.get('words') and st['words'][0] >= last[0]: kind, text = 'think', st['words'][1]
        elif now-secs(last[0]) > 4 and st.get('think', '') >= last[0]: kind, text = 'think', f'Thinking about the next step'
    if ended: kind, text = 'done', 'Finished'
    o.update(at=at, kind=kind, now=text)
    if st['open'] and last: o['since'] = min(st['open'].values())
    if st.get('code') and now-secs(st['code']['at']) < 1800: o['code'] = st['code']
    return o

# ---------------------------------------------------------------- who they are
JOBS = [('pm', r'product manager|roadmap|backlog|wish list'), ('cse', r'chief (software )?engineer|architect'), ('fde', r'forward deployed|customer|as the user|try it like'), ('frontdesk', r'front desk|live feed'), ('hr', r'people partner|\bhr\b|onboard'),
        ('qa', r'\btest|quality|\bqa\b|verify|audit'), ('security', r'securit|vulnerab|pentest'), ('release', r'release|deploy|publish|\bci\b'), ('review', r'\breview'), ('data', r'\bdata|machine learning|\bml\b|analy|model training'),
        ('artist', r'sculpt|paint|texture|3d|model (six|the|a)|bake|\bart\b|animation|suit'), ('designer', r'design|interface|\bui\b|\bux\b|layout|style'), ('sound', r'sound|music|audio'), ('writer', r'write|story|docs|copy|quest|mission'),
        ('research', r'research|explore|search|investigat'), ('engineer', r'.')]
def job_of(text): return next(j for j, r in JOBS if re.search(r, text, re.I))
def names():
    src = (HERE.parent/'app'/'office'/'names.js').read_text('utf-8'); return json.loads(src[src.index('['):src.rindex(']')+1])
def someone(desk, used):
    """A name and a look for somebody new. The same desk gets the same person as long as nobody else has the name."""
    pool = names(); h = int(hashlib.md5(desk.encode()).hexdigest(), 16); p = next((q for q in (pool[(h+k) % len(pool)] for k in range(len(pool))) if q['name'] not in used), pool[h % len(pool)]); return {'name': p['name'], 'look': p['look']}
def slug(text):
    words = [w for w in re.findall(r'[a-z0-9]+', text.lower()) if w not in ('the', 'a', 'an', 'and', 'of', 'to', 'for', 'build', 'make', 'office', 'with', 'in')]; return '-'.join(words[:3])[:28] or 'agent'
def collect(folder, home, now=None, seated=None):
    """Returns (feed document, {desk id: desk document} for everybody with steps). seated: the desks people reported from by themselves; whoever has a name there keeps it."""; seated = seated or {}
    now = now or time.time(); folder = Path(folder); keep = home/'feed_state.json'; crewf = home/'crew.json'
    def load(p):
        try: return json.loads(p.read_text('utf-8'))
        except (OSError, ValueError): return {}
    state, crew = load(keep), load(crewf); people, desks, ended = {}, {}, []
    logs = [('main', folder.with_suffix('.jsonl') if folder.with_suffix('.jsonl').exists() else Path(str(folder)+'.jsonl'), {'description': 'Runs the project and joins the parts together'})]
    for f in sorted(folder.glob('subagents/agent-*.jsonl'), key=os.path.getmtime): logs.append((f.stem[6:], f, load(f.with_suffix('.meta.json'))))
    seen = set()
    for c in crew.values():                                             # never two people with one name
        if c.get('name') in seen: c.pop('name'); c.pop('look', None)
        elif c.get('name'): seen.add(c['name'])
    used = seen | {d.get('name') for d in seated.values() if d.get('name')}
    for aid, f, meta in logs:
        if not f.exists() or now-os.path.getmtime(f) > 3*3600: continue
        c = crew.get(aid)
        if c is None:
            what = str(meta.get('description') or 'Helper'); c = {'desk': 'chief'} if aid == 'main' else {'job': job_of(what)}
            if aid != 'main':
                sid = slug(what); taken = {q.get('desk') for q in crew.values()}; c['desk'] = sid if sid not in taken else f'{sid}-{aid[:4]}'
            crew[aid] = c
        if aid != 'main' and not c.get('name') and c['desk'] not in ('chief', 'iris', 'dex', 'noor', 'sol', 'juniper', 'pax'):
            own = seated.get(c['desk']) or {}; c.update({'name': own['name'], 'look': own.get('look')} if own.get('name') else someone(c['desk'], used)); used.add(c['name'])
        st = state.get(aid) or {}
        try: state[aid] = st = read_new(f, st)
        except OSError: continue
        over = bool(meta.get('finished')) and now-os.path.getmtime(f) > 60; p = person(st, now, over)
        if not p: continue
        d = c['desk']
        if not c.get('startedAt'): c['startedAt'] = born(f) or p['at']
        if d in people and p['at'] <= people[d]['at']: continue             # two agents at one desk: whoever worked last
        people[d] = p; ended = [e for e in ended if e != d]+([d] if over else [])
        # Everybody with steps has a desk, the first seven too. In the page their own report comes first as long as it is from today.
        desks[d] = {'id': d, 'agent': aid, **({'name': c['name'], 'look': c.get('look')} if c.get('name') else {}), 'job': c.get('job') or ('chief' if aid == 'main' else 'engineer'), 'task': c.get('task') or short(re.sub(r'^[A-Z][a-z]+: ', '', str(meta.get('description') or '')), 120).capitalize(), 'state': 'done' if over else 'working', 'updatedAt': p['at'], 'startedAt': c['startedAt'],
                    **{k: c[k] for k in ('team', 'title', 'reportsTo', 'level', 'detail', 'next', 'project', 'floor', 'pace') if c.get(k)}}
    home.mkdir(parents=True, exist_ok=True)
    for path, data in ((keep, state), (crewf, crew)): t = path.with_suffix('.tmp'); t.write_text(json.dumps(data, ensure_ascii=False, indent=1 if path is crewf else None), 'utf-8'); os.replace(t, path)
    return {'at': dt.datetime.fromtimestamp(now, dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'people': people, 'ended': sorted(set(ended))}, desks
