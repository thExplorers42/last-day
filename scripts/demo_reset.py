#!/usr/bin/env python3
"""Put the demo back to the moment before the golden journey, so it can run (and be filmed) again.

  1. Deletes the "Offboard an employee" requests for Ryan Lee in LVG. Last Day's delete trigger then
     drops its plan and any schedule; the script also clears them itself in case the trigger is late.
  2. Deletes the "Q1 payments review" dashboard that Ryan makes during his notice period
     (scripts/golden_journey.py notice).
  3. Gives everything the handover moved back to Ryan, by running scripts/demo_setup.py: project and
     component lead, LVG2 Administrators, both filters, the dashboard, the LVG-3 approval, the three
     pages and the LVG space admin role.

Nothing outside LVG, LVG2 and the LVG space is touched. Usage: scripts/demo_reset.py
"""
import time

import demo_setup as d


def journey_requests():
    found = d.req('POST', '/rest/api/3/search/jql', {
        'jql': 'project = LVG AND summary ~ "\\"Ryan Lee\\"" ORDER BY created ASC',
        'fields': ['summary', 'issuetype'], 'maxResults': 50,
    })
    return [(i['id'], i['key']) for i in found.get('issues', []) if i['fields']['summary'].strip() == 'Ryan Lee']


def delete_requests():
    gone = []
    for issue_id, key in journey_requests():
        d.site('DELETE', f'/rest/api/3/issue/{key}')
        gone.append((issue_id, key))
    time.sleep(3 if gone else 0)
    for issue_id, _ in gone:
        # Normally the delete trigger has already done this; it is harmless to repeat.
        d.subprocess.run([str(d.HERE / 'harness.sh'), 'deletePlan', d.json.dumps({'issueId': issue_id})], capture_output=True, text=True, timeout=170)
    left = [r for r in d.harness('due', {}) if isinstance(r, dict) and r.get('issueId') in {i for i, _ in gone}]
    if left:
        raise RuntimeError(f'{len(left)} schedules are still due for deleted requests')
    d.step(f"Offboarding requests for Ryan Lee deleted: {', '.join(k for _, k in gone) or 'none'} (and their plans)")


def delete_notice_dashboard():
    found = d.dashboards_named('Q1 payments review')
    for dash in found:
        owner = (dash.get('owner') or {}).get('accountId') or d.RYAN
        d.req('DELETE', f"/rest/api/3/dashboard/{dash['id']}", as_=owner)
    d.step(f'"Q1 payments review" dashboard deleted ({len(found)})')


if __name__ == '__main__':
    delete_requests()
    delete_notice_dashboard()
    d.jira_roles()
    d.leads()
    d.filters()
    d.dashboard()
    d.approval()
    d.space_admins()
    d.pages()
    print('Demo reset: Ryan owns everything again and no offboarding request is open.')
