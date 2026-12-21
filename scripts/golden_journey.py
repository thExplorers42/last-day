#!/usr/bin/env python3
"""The golden journey, step by step, on the demo site (what the film shows).

  scripts/golden_journey.py intake [last-day]     HR raises "Offboard an employee" for Ryan Lee (default 2026-12-23)
  scripts/golden_journey.py plan KEY              print the plan Last Day made
  scripts/golden_journey.py schedule KEY          a Jira admin schedules the handover (panel action)
  scripts/golden_journey.py try-done KEY          try "Mark as done": the Done check blocks it
  scripts/golden_journey.py move-day KEY DATE     HR changes the last working day
  scripts/golden_journey.py notice                Ryan shares a new dashboard during his notice period
  scripts/golden_journey.py run-now KEY           a Jira admin runs the handover now (panel action)
  scripts/golden_journey.py tick KEY              the admin ticks the manual checks
  scripts/golden_journey.py walk KEY              move the request along its workflow up to In Progress
  scripts/golden_journey.py all                   everything above in order, waiting where needed

To run it again, put the demo back first: scripts/demo_reset.py

Requests are raised and edited as the site admin (what HR does in the portal and the agent view);
panel actions run as the site admin, who is a Jira admin. Nothing leaves LVG, LVG2 or the LVG space.
"""
import json
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SECRETS = HERE.parent / '.secrets'
P = dict(line.split('\t')[:2] for line in (SECRETS / 'personas.tsv').read_text().splitlines() if '\t' in line)
RYAN, MITCH, ALANA = P['Ryan Lee'], P['Mitch Davis'], P['Alana Grant']
ME = (SECRETS / 'me-account-id').read_text().strip()
LVG2_ID = '10236'


def harness(op, body):
    out = subprocess.run([str(HERE / 'harness.sh'), op, json.dumps(body)], capture_output=True, text=True, timeout=170)
    try:
        return json.loads(out.stdout)
    except json.JSONDecodeError:
        sys.exit(f'harness {op} failed: {out.stdout[:300]} {out.stderr[:300]}')


def site(method, path, body=None, ok_codes=('2',)):
    args = [str(HERE / 'site.sh'), method, path] + ([json.dumps(body)] if body is not None else [])
    out = subprocess.run(args, capture_output=True, text=True, timeout=120).stdout
    text, _, code = out.rpartition('__HTTP ')
    code = code.strip()
    if not code.startswith(ok_codes):
        raise RuntimeError(f'{method} {path}: {code} {text[:500]}')
    return code, (json.loads(text) if text.strip() else None)


def issue_id(key):
    return site('GET', f'/rest/api/3/issue/{key}?fields=summary')[1]['id']


def plan(key, quiet=False):
    p = harness('plan', {'issueId': issue_id(key)})
    if quiet or not p:
        return p
    print(f"{key}: {p['state']}" + (f" · runs {p.get('runAt')}" if p.get('runAt') else '') + (f" · {p.get('progress')}" if p.get('progress') else ''))
    if p.get('leaver'):
        print(f"  leaving: {p['leaver']['name']} ({p['leaver'].get('timeZone')}) · {p.get('leaverHow')} · manager {(p.get('manager') or {}).get('name')}")
    for i in p.get('items', []):
        s = i.get('successor') or {}
        r = (i.get('result') or {}).get('text', '')
        print(f"  [{i['status']:<11}] {i['kind']:<15} {i['title'][:38]:<38} → {s.get('name', '-'):<15} {s.get('reason', '')[:60]} {r[:90]}")
    for n in p.get('notes', []):
        print(f'  note: {n}')
    for h in (p.get('history') or [])[-4:]:
        print(f"  · {h['at'][:16]} {h['text']}")
    return p


def wait_for(key, states, timeout=240):
    t0 = time.time()
    while time.time() - t0 < timeout:
        p = plan(key, quiet=True)
        if p and p['state'] in states and not p.get('progress'):
            return plan(key)
        time.sleep(8)
    print(f'timed out waiting for {states}')
    return plan(key)


def panel(fn, key, payload=None):
    r = harness('invoke', {'fn': f'panel.{fn}', 'args': [{'issueId': issue_id(key), 'accountId': ME, 'payload': payload or {}}]})
    if isinstance(r, dict) and r.get('error'):
        raise RuntimeError(f'panel.{fn}: {r["error"]}')
    return r


def intake(last_day='2026-12-23', summary='Ryan Lee'):
    _, r = site('POST', '/rest/servicedeskapi/request', {
        'serviceDeskId': '23',
        'requestTypeId': '407',
        'raiseOnBehalfOf': ALANA,
        'requestFieldValues': {
            'summary': summary,
            'customfield_10059': last_day,
            'customfield_10060': '2026-12-09',
            'customfield_10055': 'Mountain View office',
            'customfield_10056': {'id': '10110'},
            'customfield_10057': 'Product Manager',
            'customfield_10058': [{'accountId': MITCH}],
            'description': 'Two laptops: LAP-08-APP-8889 and LAP-09-APP-2813.',
        },
    })
    print(f"raised {r['issueKey']} (Offboard an employee: {summary}, last working day {last_day})")
    return r['issueKey']


def try_done(key):
    trans = site('GET', f'/rest/api/3/issue/{key}/transitions')[1]['transitions']
    t = next((t for t in trans if t['name'].lower() == 'mark as done'), None)
    if not t:
        print(f"'Mark as done' is not available from this status ({[x['name'] for x in trans]}). Run 'walk' first.")
        return None
    code, body = site('POST', f'/rest/api/3/issue/{key}/transitions', {'transition': {'id': t['id']}}, ok_codes=('2', '4'))
    if code.startswith('2'):
        print(f'{key} moved to Done')
    else:
        print(f'{key} blocked ({code}): {" ".join((body or {}).get("errorMessages", [])) or body}')
    return code


def walk(key):
    """To Do → Start → (approval by Mitch) → In Review → Approved → In Progress."""
    for _ in range(6):
        status = site('GET', f'/rest/api/3/issue/{key}?fields=status')[1]['fields']['status']['name']
        if status.lower() == 'in progress':
            print(f'{key} is In Progress')
            return
        if status.lower() == 'waiting for approval':
            # The approval reads the Approvers field and excludes the reporter; Mitch approves as Ryan's manager.
            site('PUT', f'/rest/api/3/issue/{key}', {'fields': {'customfield_10003': [{'accountId': ME}]}})
            approvals = site('GET', f'/rest/servicedeskapi/request/{key}/approval')[1]['values']
            pending = next((a for a in approvals if a['finalDecision'] == 'pending'), None)
            if pending:
                site('POST', f"/rest/servicedeskapi/request/{key}/approval/{pending['id']}", {'decision': 'approve'})
                time.sleep(3)
            continue
        trans = site('GET', f'/rest/api/3/issue/{key}/transitions')[1]['transitions']
        nxt = next((t for t in trans if t['name'].lower() in ('start', 'approved', 'start progress', 'in progress')), None)
        if not nxt:
            print(f'{key}: no forward transition from {status}: {[t["name"] for t in trans]}')
            return
        site('POST', f'/rest/api/3/issue/{key}/transitions', {'transition': {'id': nxt['id']}})
        time.sleep(2)


def move_day(key, day):
    site('PUT', f'/rest/api/3/issue/{key}', {'fields': {'customfield_10059': day}})
    print(f'{key}: last working day set to {day} (Jira tells Last Day within a few minutes)')


def notice():
    body = {'name': 'Q1 payments review', 'description': 'Numbers for the January review.', 'sharePermissions': [{'type': 'project', 'project': {'id': LVG2_ID}}], 'editPermissions': []}
    r = harness('req', {'method': 'POST', 'path': '/rest/api/3/dashboard', 'body': body, 'as': RYAN})
    if r.get('status') not in (200, 201):
        sys.exit(f"creating the dashboard failed: {r.get('status')} {json.dumps(r.get('body'))[:300]}")
    print(f"Ryan shared a new dashboard: {r['body'].get('name')} ({r['body'].get('id')})")


def tick(key):
    p = plan(key, quiet=True)
    for i in p['items']:
        if i['kind'] in ('automation', 'hardware') and i['status'] != 'checked':
            panel('tick', key, {'itemId': i['id'], 'checked': True})
            print(f"ticked {i['title']}")


if __name__ == '__main__':
    cmd, args = (sys.argv[1] if len(sys.argv) > 1 else 'help'), sys.argv[2:]
    if cmd == 'intake':
        intake(*args)
    elif cmd == 'plan':
        plan(args[0])
    elif cmd == 'wait':
        wait_for(args[0], set(args[1].split(',')) if len(args) > 1 else {'ready', 'unknown-person', 'needs-attention'})
    elif cmd == 'schedule':
        panel('schedule', args[0])
        plan(args[0])
    elif cmd == 'unschedule':
        panel('unschedule', args[0])
        plan(args[0])
    elif cmd == 'try-done':
        try_done(args[0])
    elif cmd == 'walk':
        walk(args[0])
    elif cmd == 'move-day':
        move_day(args[0], args[1])
    elif cmd == 'notice':
        notice()
    elif cmd == 'run-now':
        panel('runNow', args[0])
        wait_for(args[0], {'handed-over', 'done', 'needs-attention'}, timeout=600)
    elif cmd == 'recheck':
        panel('recheck', args[0])
        wait_for(args[0], {'ready', 'scheduled', 'needs-attention', 'handed-over', 'done'})
    elif cmd == 'tick':
        tick(args[0])
        plan(args[0])
    elif cmd == 'all':
        key = intake(*(args[:1] or []))
        wait_for(key, {'ready', 'unknown-person'})
        panel('schedule', key)
        plan(key)
        walk(key)
        try_done(key)
        move_day(key, '2026-12-24')
        notice()
        time.sleep(60)
        plan(key)
        panel('runNow', key)
        wait_for(key, {'handed-over', 'done', 'needs-attention'}, timeout=600)
        tick(key)
        try_done(key)
        plan(key)
    else:
        print(__doc__)
