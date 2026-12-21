#!/usr/bin/env python3
"""Seed the Last Day demo on the shared demo site, inside our own containers only:
Jira project LVG2 ("Payments Platform"), service project LVG, and the Confluence space LVG.

What it creates or sets (idempotent: run it again and it only fills gaps):
  - Ryan Lee leads LVG2 and its "Card payments" component, and is the only person named as an admin of
    LVG2 and of the LVG space (the shared account's explicit admin role on the space is removed; it keeps
    admin rights as a product admin).
  - Ryan owns the LVG2 board's filter, a shared "Payments triage" filter and a shared "Payments health"
    dashboard (created by impersonating Ryan).
  - Ryan owns three runbook pages in the LVG space. Cassi Owens edits the first twice, Kevin Campbell
    the second twice (by impersonation), so page history and the Teamwork Graph show who else worked on them.
  - Four Card payments work items resolved in LVG2 (three by Cassi, one by Kevin).
  - An "Initiate a promotion" request in LVG, raised by Kevin, waiting for Ryan's approval.

Synthetic data is marked in DATA.md. All calls go through the development harness (scripts/harness.sh),
whose output is masked. Usage: scripts/demo_setup.py
"""
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SECRETS = HERE.parent / '.secrets'
P = dict(line.split('\t')[:2] for line in (SECRETS / 'personas.tsv').read_text().splitlines() if '\t' in line)
RYAN, MITCH, CASSI, KEVIN = P['Ryan Lee'], P['Mitch Davis'], P['Cassi Owens'], P['Kevin Campbell']
ME = (SECRETS / 'me-account-id').read_text().strip()
LVG2_ID, CARD_COMPONENT = '10236', '10217'
SPACE_ID, SPACE_KEY, HOME_ID = '4358147', 'LVG', '4358390'
SERVICE_DESK, PROMOTION_TYPE = '23', '395'


def harness(op, body):
    out = subprocess.run([str(HERE / 'harness.sh'), op, json.dumps(body)], capture_output=True, text=True, timeout=170)
    try:
        return json.loads(out.stdout)
    except json.JSONDecodeError:
        sys.exit(f'harness {op} failed: {out.stdout[:300]} {out.stderr[:300]}')


def req(method, path, body=None, product='jira', as_='app', ok=(200, 201, 204)):
    r = harness('req', {'method': method, 'path': path, 'body': body, 'product': product, 'as': as_} if body is not None else {'method': method, 'path': path, 'product': product, 'as': as_})
    if r.get('status') not in ok:
        raise RuntimeError(f"{method} {path} as {'app' if as_ == 'app' else 'user'}: {r.get('status')} {json.dumps(r.get('body'))[:400]}")
    return r.get('body')


def site(method, path, body=None):
    """As the site admin (API token), for what a person would do in the portal: raising requests."""
    args = [str(HERE / 'site.sh'), method, path] + ([json.dumps(body)] if body is not None else [])
    out = subprocess.run(args, capture_output=True, text=True, timeout=120).stdout
    text, _, code = out.rpartition('__HTTP ')
    if not code.strip().startswith('2'):
        raise RuntimeError(f'{method} {path} as admin: {code.strip()} {text[:400]}')
    return json.loads(text) if text.strip() else None


def step(text):
    print(f'- {text}', flush=True)


# ---------------------------------------------------------------- Jira -----

def jira_roles():
    roles = req('GET', f'/rest/api/3/project/{LVG2_ID}/role')
    admin_url = next(v for k, v in roles.items() if k.lower().startswith('administrator'))
    role_id = admin_url.rstrip('/').split('/')[-1]
    role = req('GET', f'/rest/api/3/project/{LVG2_ID}/role/{role_id}')
    users = [a['actorUser']['accountId'] for a in role.get('actors', []) if a.get('actorUser')]
    if RYAN not in users:
        req('POST', f'/rest/api/3/project/{LVG2_ID}/role/{role_id}', {'user': [RYAN]})
    for u in users:
        if u != RYAN:
            req('DELETE', f'/rest/api/3/project/{LVG2_ID}/role/{role_id}?user={u}')
    step(f'LVG2 Administrators: Ryan only (removed {len([u for u in users if u != RYAN])})')


def leads():
    p = req('GET', f'/rest/api/3/project/{LVG2_ID}?expand=lead')
    if p['lead']['accountId'] != RYAN:
        req('PUT', f'/rest/api/3/project/{LVG2_ID}', {'leadAccountId': RYAN, 'assigneeType': 'PROJECT_LEAD'})
    c = req('GET', f'/rest/api/3/component/{CARD_COMPONENT}')
    if (c.get('lead') or {}).get('accountId') != RYAN or c.get('assigneeType') != 'COMPONENT_LEAD':
        req('PUT', f'/rest/api/3/component/{CARD_COMPONENT}', {'leadAccountId': RYAN, 'assigneeType': 'COMPONENT_LEAD'})
    step('LVG2 lead and Card payments component lead: Ryan (component work goes to the lead)')


def filters():
    board_filter = req('GET', '/rest/api/3/filter/10237?expand=owner&overrideSharePermissions=true')
    if board_filter['owner']['accountId'] != RYAN:
        req('PUT', '/rest/api/3/filter/10237/owner', {'accountId': RYAN})
    found = req('GET', '/rest/api/3/filter/search?filterName=Payments%20triage&overrideSharePermissions=true&expand=owner')
    mine = [f for f in found.get('values', []) if f['name'] == 'Payments triage']
    if not mine:
        req('POST', '/rest/api/3/filter', {
            'name': 'Payments triage',
            'description': 'Open Card payments work, highest priority first.',
            'jql': 'project = LVG2 AND component = "Card payments" AND statusCategory != Done ORDER BY priority DESC, created ASC',
            'sharePermissions': [{'type': 'project', 'project': {'id': LVG2_ID}}],
        }, as_=RYAN)
    elif mine[0]['owner']['accountId'] != RYAN:
        req('PUT', f"/rest/api/3/filter/{mine[0]['id']}/owner", {'accountId': RYAN})
    step('Filters owned by Ryan: the LVG2 board filter and "Payments triage" (shared with LVG2)')


def dashboards_named(name):
    found = req('GET', f"/rest/api/3/dashboard/search?dashboardName={name.replace(' ', '%20')}&expand=owner")
    return [d for d in found.get('values', []) if d['name'] == name]


def give_dashboard(dash_id, account_id):
    r = req('PUT', '/rest/api/3/dashboard/bulk/edit', {
        'action': 'changeOwner', 'entityIds': [int(dash_id)], 'extendAdminPermissions': True,
        'changeOwnerDetails': {'newOwner': account_id, 'autofixName': True},
    })
    if r and r.get('entityErrors'):
        raise RuntimeError(f'dashboard {dash_id} owner change: {json.dumps(r["entityErrors"])[:300]}')


def dashboard():
    found = dashboards_named('Payments health')
    if not found:
        req('POST', '/rest/api/3/dashboard', {
            'name': 'Payments health',
            'description': 'Card payments and refunds at a glance.',
            'sharePermissions': [{'type': 'project', 'project': {'id': LVG2_ID}}],
            'editPermissions': [],
        }, as_=RYAN)
    elif (found[0].get('owner') or {}).get('accountId') != RYAN:
        give_dashboard(found[0]['id'], RYAN)
    step('Dashboard owned by Ryan: "Payments health" (shared with LVG2)')


WORK = [
    ('Retry declined card captures after a network timeout', CASSI),
    ('Settlement file arrives late on Mondays', CASSI),
    ('3-D Secure challenge loops in Safari', CASSI),
    ('Card refunds show twice in the ledger export', KEVIN),
]


def resolved_work():
    have = req('POST', '/rest/api/3/search/jql', {'jql': f'project = LVG2 AND component = {CARD_COMPONENT}', 'fields': ['summary', 'status', 'resolution'], 'maxResults': 50})
    titles = {i['fields']['summary']: i for i in have.get('issues', [])}
    types = req('GET', f'/rest/api/3/project/{LVG2_ID}')['issueTypes']
    task = next(t['id'] for t in types if t['name'] in ('Task', 'Story') and not t.get('subtask'))
    for summary, who in WORK:
        issue = titles.get(summary)
        if not issue:
            created = req('POST', '/rest/api/3/issue', {'fields': {
                'project': {'id': LVG2_ID}, 'issuetype': {'id': task}, 'summary': summary,
                'components': [{'id': CARD_COMPONENT}], 'assignee': {'accountId': who},
            }})
            key = created['key']
        else:
            key = issue['key']
            if issue['fields'].get('resolution'):
                continue
        trans = req('GET', f'/rest/api/3/issue/{key}/transitions')['transitions']
        done = next((t for t in trans if t['to']['statusCategory']['key'] == 'done'), None)
        if done:
            req('POST', f'/rest/api/3/issue/{key}/transitions', {'transition': {'id': done['id']}}, as_=who)
    step('Card payments work resolved in LVG2: 3 by Cassi, 1 by Kevin')


def approval():
    found = req('POST', '/rest/api/3/search/jql', {'jql': 'project = LVG AND summary ~ "Promotion: Cassi Owens" ORDER BY created DESC', 'fields': ['summary', 'status'], 'maxResults': 5})
    issues = [i for i in found.get('issues', []) if i['fields']['summary'] == 'Promotion: Cassi Owens']
    if issues:
        key = issues[0]['key']
    else:
        r = site('POST', '/rest/servicedeskapi/request', {
            'serviceDeskId': SERVICE_DESK,
            'requestTypeId': PROMOTION_TYPE,
            'raiseOnBehalfOf': KEVIN,
            'requestFieldValues': {
                'summary': 'Promotion: Cassi Owens',
                'description': 'Cassi has led Card payments on-call since March and mentors two engineers. Proposed: Senior Engineer from 1 February.',
                'customfield_10857': 'Cassi',
                'customfield_10858': 'Owens',
                'customfield_10868': 'Senior Engineer, Payments Platform',
                'customfield_10003': [{'accountId': RYAN}],
            },
        })
        key = r['issueKey']
    approvers = req('GET', f'/rest/api/3/issue/{key}?fields=customfield_10003')['fields'].get('customfield_10003') or []
    if [u['accountId'] for u in approvers] != [RYAN]:
        req('PUT', f'/rest/api/3/issue/{key}', {'fields': {'customfield_10003': [{'accountId': RYAN}]}})
    status = req('GET', f'/rest/api/3/issue/{key}?fields=status')['fields']['status']['name']
    if status.lower() != 'waiting for approval':
        trans = req('GET', f'/rest/api/3/issue/{key}/transitions')['transitions']
        ready = next((t for t in trans if t['to']['name'].lower() == 'waiting for approval'), None)
        if ready:
            req('POST', f'/rest/api/3/issue/{key}/transitions', {'transition': {'id': ready['id']}})
    step(f'{key} "Promotion: Cassi Owens" waits for Ryan\'s approval (raised by Kevin)')
    return key


# ----------------------------------------------------------- Confluence -----

PAGES = [
    ('Card payments runbook', CASSI, [
        '<h2>When card captures fail</h2><p>Check the acquirer status page, then the capture retry queue.</p>',
        '<h2>Escalation</h2><p>Page the payments on-call engineer if the decline rate is above 5% for 15 minutes.</p>',
    ]),
    ('Refunds escalation', KEVIN, [
        '<h2>Chargebacks</h2><p>Chargebacks over 1,000 EUR go to the finance lead the same day.</p>',
        '<h2>Duplicate refunds</h2><p>Compare the ledger export with the acquirer report before reversing anything.</p>',
    ]),
    ('Payments on-call handbook', None, []),
]

BODY = '<p>Owner: Payments Platform team. Last reviewed in December 2026.</p><h2>Purpose</h2><p>{title} for the Payments Platform team.</p>'


def space_admins():
    roles = req('GET', '/wiki/api/v2/space-roles?limit=50', product='confluence')
    admin = next(r['id'] for r in roles['results'] if r['name'].lower() == 'admin')
    rows = req('GET', f'/wiki/api/v2/spaces/{SPACE_ID}/role-assignments?role-id={admin}&limit=100', product='confluence')['results']
    users = {a['principal']['principalId'] for a in rows if a['roleId'] == admin and a['principal']['principalType'] == 'USER'}
    if RYAN not in users:
        req('POST', f'/wiki/api/v2/spaces/{SPACE_ID}/role-assignments', [{'principal': {'principalType': 'USER', 'principalId': RYAN}, 'roleId': admin}], product='confluence')
    removed = []
    for person in (ME, CASSI, KEVIN, MITCH):
        if person in users:
            # Omitting roleId removes that principal's role assignment.
            req('POST', f'/wiki/api/v2/spaces/{SPACE_ID}/role-assignments', [{'principal': {'principalType': 'USER', 'principalId': person}}], product='confluence')
            removed.append(person)
    step(f'LVG space: Ryan is the only person named as admin (product admins keep access; removed {len(removed)})')


def pages():
    for title, editor, edits in PAGES:
        found = req('GET', f'/wiki/api/v2/spaces/{SPACE_ID}/pages?title={title.replace(" ", "%20")}&limit=5', product='confluence')
        page = next((p for p in found.get('results', []) if p['title'] == title), None)
        if not page:
            page = req('POST', '/wiki/api/v2/pages', {
                'spaceId': SPACE_ID, 'status': 'current', 'title': title, 'parentId': HOME_ID,
                'body': {'representation': 'storage', 'value': BODY.format(title=title)},
            }, product='confluence', as_=RYAN)
        if page.get('ownerId') not in (None, RYAN):
            # The v2 API changes an owner only through a page update, so the body goes back unchanged.
            cur = req('GET', f"/wiki/api/v2/pages/{page['id']}?body-format=storage", product='confluence')
            req('PUT', f"/wiki/api/v2/pages/{page['id']}", {'id': page['id'], 'status': 'current', 'title': title, 'ownerId': RYAN,
                'body': {'representation': 'storage', 'value': cur['body']['storage']['value']},
                'version': {'number': cur['version']['number'] + 1, 'message': 'Demo reset: owner back to Ryan Lee'}}, product='confluence')
        if editor:
            versions = req('GET', f"/wiki/api/v2/pages/{page['id']}/versions?limit=50", product='confluence')['results']
            done = len([v for v in versions if v.get('authorId') == editor])
            for extra in edits[done:]:
                cur = req('GET', f"/wiki/api/v2/pages/{page['id']}?body-format=storage", product='confluence')
                req('PUT', f"/wiki/api/v2/pages/{page['id']}", {
                    'id': page['id'], 'status': 'current', 'title': title,
                    'body': {'representation': 'storage', 'value': cur['body']['storage']['value'] + extra},
                    'version': {'number': cur['version']['number'] + 1, 'message': 'Added a section'},
                }, product='confluence', as_=editor)
    step('Pages owned by Ryan in the LVG space: 3 (Cassi edited one twice, Kevin another twice)')


if __name__ == '__main__':
    jira_roles()
    leads()
    filters()
    dashboard()
    resolved_work()
    approval()
    space_admins()
    pages()
    print('Demo data ready.')
