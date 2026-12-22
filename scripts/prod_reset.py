#!/usr/bin/env python3
"""Put the demo back to its starting state without the development harness, so it also works when the
production build is the one installed (production has no harness web trigger).

Everything goes through the site admin's API token (scripts/site.sh), as a Jira and Confluence admin would
do it by hand, and only inside our own containers: the service project LVG, the project LVG2 and the
Confluence space LVG. It:

  1. deletes the "Offboard an employee" requests for Ryan Lee in LVG (Last Day's delete trigger then drops
     their plans and schedules);
  2. gives back to Ryan Lee what a handover moved: the LVG2 project lead and its "Card payments" component
     (default assignee: the lead), both filters, the "Payments health" dashboard, the LVG-3 approval and
     the three runbook pages;
  3. leaves Ryan as the only person named in LVG2's Administrators role and in the LVG space's Admin role.

It never touches anything outside LVG, LVG2 and the LVG space, and it never deletes a page, filter or
dashboard. Usage:

  scripts/prod_reset.py            reset, then print the state
  scripts/prod_reset.py --check    only print what differs from the starting state (read-only)
"""
import json
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SECRETS = HERE.parent / '.secrets'
P = dict(line.split('\t')[:2] for line in (SECRETS / 'personas.tsv').read_text().splitlines() if '\t' in line)
RYAN = P['Ryan Lee']
OTHER_PEOPLE = {P[n] for n in ('Mitch Davis', 'Cassi Owens', 'Kevin Campbell', 'Alana Grant') if n in P}
NAME = {v: k for k, v in P.items()}

LVG2_ID, CARD_COMPONENT = '10236', '10217'
BOARD_FILTER, TRIAGE_FILTER, HEALTH_DASHBOARD = '10237', '10250', '10101'
SPACE_ID = '4358147'
PAGES = ['Card payments runbook', 'Refunds escalation', 'Payments on-call handbook']
FILM_BUG = 'Card capture retries fail after a timeout'
APPROVAL_KEY, APPROVERS_FIELD = 'LVG-3', 'customfield_10003'


def site(method, path, body=None, ok=('2',)):
    args = [str(HERE / 'site.sh'), method, path] + ([json.dumps(body)] if body is not None else [])
    out = subprocess.run(args, capture_output=True, text=True, timeout=120).stdout
    text, _, code = out.rpartition('__HTTP ')
    code = code.strip()
    if not code.startswith(ok):
        raise RuntimeError(f'{method} {path}: {code} {text[:400]}')
    return json.loads(text) if text.strip() else None


def who(account_id):
    return NAME.get(account_id, 'someone else')


class Reset:
    def __init__(self, apply):
        self.apply = apply
        self.differs = []

    def check(self, label, ok, fix):
        if ok:
            print(f'  ok       {label}')
            return
        self.differs.append(label)
        if not self.apply:
            print(f'  DIFFERS  {label}')
            return
        fix()
        print(f'  reset    {label}')

    # ------------------------------------------------------------- requests --
    def requests(self):
        found = site('POST', '/rest/api/3/search/jql', {
            'jql': 'project = LVG AND summary ~ "\\"Ryan Lee\\"" ORDER BY created ASC',
            'fields': ['summary'], 'maxResults': 50,
        })
        keys = [i['key'] for i in found.get('issues', []) if i['fields']['summary'].strip() == 'Ryan Lee']
        for key in keys:
            self.check(f'{key}: offboarding request for Ryan Lee (deleted)', False, lambda key=key: site('DELETE', f'/rest/api/3/issue/{key}'))
        if not keys:
            print('  ok       no offboarding request for Ryan Lee in LVG')

    # ------------------------------------------------------- the film's bug --
    def film_bug(self):
        found = site('POST', '/rest/api/3/search/jql', {'jql': 'project = LVG2 ORDER BY created DESC', 'fields': ['summary'], 'maxResults': 50})
        keys = [i['key'] for i in found.get('issues', []) if i['fields']['summary'].strip() == FILM_BUG]
        if not keys:
            print('  ok       no bug left from the film in LVG2')

        def delete():  # only a project admin can delete here, so the site admin joins the role for a moment
            me = site('GET', '/rest/api/3/myself')['accountId']
            roles = site('GET', f'/rest/api/3/project/{LVG2_ID}/role')
            role = f'/rest/api/3/project/{LVG2_ID}/role/' + next(v for k, v in roles.items() if k.lower().startswith('administrator')).rstrip('/').split('/')[-1]
            site('POST', role, {'user': [me]})
            try:
                for key in keys:
                    site('DELETE', f'/rest/api/3/issue/{key}')
            finally:
                site('DELETE', f'{role}?user={me}')
        if keys:
            self.check(f'{", ".join(keys)}: the bug from the film (deleted)', False, delete)

    # ----------------------------------------------------------------- Jira --
    def project(self):
        p = site('GET', f'/rest/api/3/project/{LVG2_ID}?expand=lead')
        self.check(f'LVG2 project lead: {who(p["lead"]["accountId"])}, default assignee {p.get("assigneeType")}',
                   p['lead']['accountId'] == RYAN and p.get('assigneeType') == 'PROJECT_LEAD',
                   lambda: site('PUT', f'/rest/api/3/project/{LVG2_ID}', {'leadAccountId': RYAN, 'assigneeType': 'PROJECT_LEAD'}))
        c = site('GET', f'/rest/api/3/component/{CARD_COMPONENT}')
        lead = (c.get('lead') or {}).get('accountId')
        self.check(f'Card payments component lead: {who(lead)}, default assignee {c.get("assigneeType")}',
                   lead == RYAN and c.get('assigneeType') == 'COMPONENT_LEAD',
                   lambda: site('PUT', f'/rest/api/3/component/{CARD_COMPONENT}', {'leadAccountId': RYAN, 'assigneeType': 'COMPONENT_LEAD'}))
        roles = site('GET', f'/rest/api/3/project/{LVG2_ID}/role')
        role_id = next(v for k, v in roles.items() if k.lower().startswith('administrator')).rstrip('/').split('/')[-1]
        role = site('GET', f'/rest/api/3/project/{LVG2_ID}/role/{role_id}')
        users = [a['actorUser']['accountId'] for a in role.get('actors', []) if a.get('actorUser')]

        def fix_role():
            if RYAN not in users:
                site('POST', f'/rest/api/3/project/{LVG2_ID}/role/{role_id}', {'user': [RYAN]})
            for u in users:
                if u != RYAN:
                    site('DELETE', f'/rest/api/3/project/{LVG2_ID}/role/{role_id}?user={u}')
        self.check(f'LVG2 Administrators: {", ".join(who(u) for u in users) or "nobody"}', users == [RYAN], fix_role)

    def filters_and_dashboard(self):
        for fid in (BOARD_FILTER, TRIAGE_FILTER):
            f = site('GET', f'/rest/api/3/filter/{fid}?expand=owner&overrideSharePermissions=true')
            self.check(f'filter "{f["name"]}": owner {who(f["owner"]["accountId"])}', f['owner']['accountId'] == RYAN,
                       lambda fid=fid: site('PUT', f'/rest/api/3/filter/{fid}/owner', {'accountId': RYAN}))
        d = site('GET', f'/rest/api/3/dashboard/{HEALTH_DASHBOARD}')
        owner = (d.get('owner') or {}).get('accountId')

        def fix_dashboard():
            r = site('PUT', '/rest/api/3/dashboard/bulk/edit', {
                'action': 'changeOwner', 'entityIds': [int(HEALTH_DASHBOARD)], 'extendAdminPermissions': True,
                'changeOwnerDetails': {'newOwner': RYAN, 'autofixName': True},
            })
            if r and r.get('entityErrors'):
                raise RuntimeError(f'dashboard owner change: {json.dumps(r["entityErrors"])[:300]}')
        self.check(f'dashboard "{d["name"]}": owner {who(owner)}', owner == RYAN, fix_dashboard)

    def approval(self):
        i = site('GET', f'/rest/api/3/issue/{APPROVAL_KEY}?fields=summary,status,{APPROVERS_FIELD}')
        approvers = [u['accountId'] for u in (i['fields'].get(APPROVERS_FIELD) or [])]
        self.check(f'{APPROVAL_KEY} "{i["fields"]["summary"]}" ({i["fields"]["status"]["name"]}): approvers {", ".join(who(a) for a in approvers) or "nobody"}',
                   approvers == [RYAN],
                   lambda: site('PUT', f'/rest/api/3/issue/{APPROVAL_KEY}', {'fields': {APPROVERS_FIELD: [{'accountId': RYAN}]}}))

    # ----------------------------------------------------------- Confluence --
    def space_admins(self):
        roles = site('GET', '/wiki/api/v2/space-roles?limit=50')
        admin = next(r['id'] for r in roles['results'] if r['name'].lower() == 'admin')
        rows = site('GET', f'/wiki/api/v2/spaces/{SPACE_ID}/role-assignments?role-id={admin}&limit=100')['results']
        people = {a['principal']['principalId'] for a in rows if a['roleId'] == admin and a['principal']['principalType'] == 'USER'}
        named = [u for u in people if u == RYAN or u in OTHER_PEOPLE]

        def fix_space():
            if RYAN not in people:
                site('POST', f'/wiki/api/v2/spaces/{SPACE_ID}/role-assignments', [{'principal': {'principalType': 'USER', 'principalId': RYAN}, 'roleId': admin}])
            for u in people & OTHER_PEOPLE:
                # Omitting roleId removes that principal's role assignment.
                site('POST', f'/wiki/api/v2/spaces/{SPACE_ID}/role-assignments', [{'principal': {'principalType': 'USER', 'principalId': u}}])
        self.check(f'LVG space Admin role (demo people): {", ".join(sorted(who(u) for u in named)) or "nobody"}', named == [RYAN], fix_space)

    def pages(self):
        for title in PAGES:
            found = site('GET', f'/wiki/api/v2/spaces/{SPACE_ID}/pages?title={title.replace(" ", "%20")}&limit=5')
            page = next((p for p in found.get('results', []) if p['title'] == title), None)
            if not page:
                print(f'  MISSING  page "{title}" (run scripts/demo_setup.py with the development build)')
                self.differs.append(title)
                continue

            def fix_page(page=page, title=title):
                # The v2 API changes an owner only through a page update, so the body goes back unchanged.
                cur = site('GET', f"/wiki/api/v2/pages/{page['id']}?body-format=storage")
                site('PUT', f"/wiki/api/v2/pages/{page['id']}", {
                    'id': page['id'], 'status': 'current', 'title': title, 'ownerId': RYAN,
                    'body': {'representation': 'storage', 'value': cur['body']['storage']['value']},
                    'version': {'number': cur['version']['number'] + 1, 'message': 'Owner updated'},
                })
            self.check(f'page "{title}": owner {who(page.get("ownerId"))}', page.get('ownerId') == RYAN, fix_page)


def run(apply):
    r = Reset(apply)
    print('Offboarding requests in LVG')
    r.requests()
    if apply and r.differs:
        time.sleep(3)  # let the delete trigger drop the plans before ownership changes back
    print('Jira (LVG2, LVG-3)')
    r.film_bug()
    r.project()
    r.filters_and_dashboard()
    r.approval()
    print('Confluence (LVG space)')
    r.space_admins()
    r.pages()
    return r.differs


if __name__ == '__main__':
    apply = '--check' not in sys.argv[1:]
    differs = run(apply)
    if not apply:
        print('Starting state.' if not differs else f'{len(differs)} differ from the starting state. Run scripts/prod_reset.py to reset.')
        sys.exit(1 if differs else 0)
    if differs:
        print('\nAfter the reset:')
        left = run(False)
        sys.exit(1 if left else 0)
    print('Already in the starting state.')
