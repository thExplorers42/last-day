#!/usr/bin/env python3
"""Raise the offboarding request used in the film, on the production install (submission/SHOOT-SCRIPT.md).
  scripts/film_request.py 2026-12-23     raise "Offboard an employee" for Ryan Lee and move it to In Progress
Mitch Davis is the manager. Uses only project LVG.
"""
import json, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PEOPLE = dict(l.split('\t')[:2] for l in (ROOT / '.secrets/personas.tsv').read_text().splitlines() if '\t' in l)
ME = (ROOT / '.secrets/me-account-id').read_text().strip()


def site(method, path, body=None):
    cmd = [str(ROOT / 'scripts/site.sh'), method, path] + ([json.dumps(body)] if body is not None else [])
    text, _, code = subprocess.run(cmd, capture_output=True, text=True, timeout=120).stdout.rpartition('__HTTP ')
    if not code.strip().startswith('2'):
        raise RuntimeError(f'{method} {path}: {code.strip()} {text[:400]}')
    return json.loads(text) if text.strip() else None


def main(day):
    key = site('POST', '/rest/servicedeskapi/request', {
        'serviceDeskId': '23', 'requestTypeId': '407', 'raiseOnBehalfOf': PEOPLE['Alana Grant'],
        'requestFieldValues': {
            'summary': 'Ryan Lee', 'customfield_10059': day, 'customfield_10060': '2026-12-09',
            'customfield_10055': 'New York office', 'customfield_10056': {'id': '10110'},
            'customfield_10057': 'Engineering manager, Payments Platform',
            'customfield_10058': [{'accountId': PEOPLE['Mitch Davis']}],
            'description': 'Two laptops: LAP-08-APP-8889 and LAP-09-APP-2813.',
        },
    })['issueKey']
    print(f'{key}: raised, last working day {day}')
    for _ in range(8):
        status = site('GET', f'/rest/api/3/issue/{key}?fields=status')['fields']['status']['name']
        if status.lower() == 'in progress':
            print(f'{key}: In Progress. Open it in Jira.')
            return
        if status.lower() == 'waiting for approval':
            site('PUT', f'/rest/api/3/issue/{key}', {'fields': {'customfield_10003': [{'accountId': ME}]}})
            pending = [a for a in site('GET', f'/rest/servicedeskapi/request/{key}/approval')['values'] if a['finalDecision'] == 'pending']
            if pending:
                site('POST', f"/rest/servicedeskapi/request/{key}/approval/{pending[0]['id']}", {'decision': 'approve'})
        else:
            moves = site('GET', f'/rest/api/3/issue/{key}/transitions')['transitions']
            move = next(t for t in moves if t['name'].lower() in ('start', 'approved', 'start progress', 'in progress'))
            site('POST', f'/rest/api/3/issue/{key}/transitions', {'transition': {'id': move['id']}})
        time.sleep(3)
    sys.exit(f'{key}: not In Progress yet; move it by hand in Jira.')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
