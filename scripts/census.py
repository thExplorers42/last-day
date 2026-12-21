"""Read-only census of person-owned objects on the demo site (prototype of the scanner).
Run: python3 -I scripts/census.py > research/raw/census.json   (no credentials are printed)
"""
import base64, json, os, sys, time, urllib.request, urllib.parse
from collections import defaultdict

def load_env(p=os.environ.get('LAST_DAY_ENV') or os.path.join(
        os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'codegeist-context', '.env')):
    env = {}
    for line in open(p):
        line = line.strip()
        if line and not line.startswith('#') and '=' in line:
            k, v = line.split('=', 1); env[k] = v.strip().strip('"').strip("'")
    return env
E = load_env(); SITE = 'https://' + E['FORGE_TEST_SITE']
AUTH = 'Basic ' + base64.b64encode(f"{E['FORGE_EMAIL']}:{E['FORGE_API_TOKEN']}".encode()).decode()

def call(method, path, body=None):
    url = path if path.startswith('https://') else SITE + path
    req = urllib.request.Request(url, method=method, headers={'Authorization': AUTH, 'Accept': 'application/json', 'Content-Type': 'application/json'},
                                 data=json.dumps(body).encode() if body is not None else None)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read() or b'null')
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(2 ** attempt); continue
            return {'__error': e.code, 'body': e.read()[:300].decode('utf8', 'replace')}
    return {'__error': 'retries'}

out = {'people': {}, 'by_person': defaultdict(lambda: defaultdict(list))}
users = call('GET', '/rest/api/3/users/search?maxResults=1000')
human = {u['accountId']: u for u in users if u['accountType'] == 'atlassian'}
def name(aid): u = human.get(aid); return (u['displayName'] + ('' if u['active'] else ' [inactive]')) if u else aid

# Filters
fs = call('GET', '/rest/api/3/filter/search?maxResults=100&expand=owner,sharePermissions,subscriptions,jql&overrideSharePermissions=true')
for f in fs.get('values', []):
    o = (f.get('owner') or {}).get('accountId')
    boards = call('GET', f"/rest/agile/1.0/board/filter/{f['id']}")
    out['by_person'][o]['filters'].append({'id': f['id'], 'name': f['name'], 'shares': [s['type'] for s in f.get('sharePermissions', [])],
        'subs': (f.get('subscriptions') or {}).get('size'), 'boards': [b.get('name') for b in (boards.get('values') or [])] if isinstance(boards, dict) else boards})
# Dashboards
ds = call('GET', '/rest/api/3/dashboard/search?maxResults=100&expand=owner,sharePermissions')
for d in ds.get('values', []):
    o = (d.get('owner') or {}).get('accountId')
    out['by_person'][o]['dashboards'].append({'id': d['id'], 'name': d['name'], 'shares': [s['type'] for s in d.get('sharePermissions', [])]})
# Projects + components
ps = call('GET', '/rest/api/3/project/search?maxResults=100&expand=lead')
for p in ps.get('values', []):
    full = call('GET', f"/rest/api/3/project/{p['key']}?expand=lead")
    lead = (full.get('lead') or {}).get('accountId')
    out['by_person'][lead]['project_lead'].append({'key': p['key'], 'name': p['name'], 'assigneeType': full.get('assigneeType'), 'type': p.get('projectTypeKey')})
    comps = call('GET', f"/rest/api/3/project/{p['key']}/components")
    for c in comps if isinstance(comps, list) else []:
        l = (c.get('lead') or {}).get('accountId')
        if l:
            out['by_person'][l]['component_lead'].append({'project': p['key'], 'name': c['name'], 'assigneeType': c.get('assigneeType'), 'valid': c.get('isAssigneeTypeValid')})
# Open work per assignee (approximate counts)
for aid in human:
    r = call('POST', '/rest/api/3/search/approximate-count', {'jql': f'assignee = "{aid}" AND statusCategory != Done'})
    if r.get('count'): out['by_person'][aid]['open_assigned'] = r['count']
out['by_person'] = {name(k) if k else 'None': v for k, v in out['by_person'].items()}
json.dump(out, sys.stdout, indent=1, default=list)
