#!/usr/bin/env python3
"""Take Last Day's Done check off LVG's offboarding workflow, so the fresh-install test can add it again
from the admin page, as a judge on a new site would.

An uninstall leaves the validator in the workflow (it points at the app's module, not at the installation),
so a reinstall on this site finds it "On" straight away. Only validators whose key ends with
/static/handover-done-check are removed, and only from the workflow "LVG: Employee offboarding".

Usage: scripts/remove_done_check.py
"""
import demo_setup as d

WORKFLOW = 'LVG: Employee offboarding'
SUFFIX = '/static/handover-done-check'


def ours(v):
    return v.get('ruleKey') == 'forge:expression-validator' and str((v.get('parameters') or {}).get('key', '')).endswith(SUFFIX)


def main():
    wf = d.req('POST', '/rest/api/3/workflows?expand=workflows.usages,statuses.usages', {'workflowNames': [WORKFLOW]})
    workflow, statuses = wf['workflows'][0], wf.get('statuses', [])
    assert workflow['name'] == WORKFLOW
    hit = [t['name'] for t in workflow['transitions'] if any(ours(v) for v in t.get('validators') or [])]
    if not hit:
        print('No Done check on the workflow; nothing to remove.')
        return
    body = {
        'statuses': [{'id': s['id'], 'name': s['name'], 'statusReference': s.get('statusReference'), 'statusCategory': s['statusCategory'], 'description': s.get('description') or ''} for s in statuses],
        'workflows': [{
            'id': workflow['id'],
            'version': workflow['version'],
            'description': workflow.get('description') or '',
            'startPointLayout': workflow.get('startPointLayout'),
            'statuses': workflow['statuses'],
            'transitions': [{**t, 'validators': [v for v in (t.get('validators') or []) if not ours(v)]} for t in workflow['transitions']],
        }],
    }
    check = d.req('POST', '/rest/api/3/workflows/update/validation', {'payload': body})
    errors = [e for e in (check or {}).get('errors', []) if e.get('level', 'ERROR') == 'ERROR']
    if errors:
        raise SystemExit(f"Jira would not accept the change: {errors}")
    d.req('POST', '/rest/api/3/workflows/update', body)
    print(f"Removed the Done check from: {', '.join(hit)}")


if __name__ == '__main__':
    main()
