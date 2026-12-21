#!/usr/bin/env python3
"""The paths around the golden journey, run on the demo site with the same helpers.

  scripts/edge_cases.py unknown    HR names someone Jira does not know: the panel asks who is leaving;
                                   an admin chooses Ryan; HR cancels the request and the handover stops.
  scripts/edge_cases.py clock      A handover scheduled for a time already past runs on its own at the
                                   next five-minute check (the real scheduled trigger, not "Run now").
  scripts/edge_cases.py cleanup    Deletes the requests these checks raised.

Run scripts/demo_reset.py before "clock": it hands Ryan's things over for real.
"""
import sys
import time

import golden_journey as g

MARK = 'Jordan Example'


def transition_to(key, pattern):
    import re
    trans = g.site('GET', f'/rest/api/3/issue/{key}/transitions')[1]['transitions']
    t = next((t for t in trans if re.search(pattern, f"{t['name']} {t['to']['name']}", re.I)), None)
    if not t:
        sys.exit(f"{key}: no transition matching {pattern}: {[(x['name'], x['to']['name']) for x in trans]}")
    g.site('POST', f'/rest/api/3/issue/{key}/transitions', {'transition': {'id': t['id']}})
    print(f"{key}: {t['name']} → {t['to']['name']}")


def unknown():
    key = g.intake('2026-12-30', summary=MARK)
    p = g.wait_for(key, {'unknown-person', 'ready'})
    assert p['state'] == 'unknown-person', p['state']
    g.panel('chooseLeaver', key, {'accountId': g.RYAN})
    p = g.wait_for(key, {'ready', 'needs-attention'})
    assert p['leaver']['name'] == 'Ryan Lee', p['leaver']
    transition_to(key, r'cancel|declin|reject|withdr')
    time.sleep(12)
    p = g.wait_for(key, {'canceled'}, timeout=180)
    assert p['state'] == 'canceled', p['state']
    print(f'OK: {key} asked who is leaving, took the admin\'s choice and stopped when HR canceled it.')


def clock():
    key = g.intake('2026-12-18')
    g.wait_for(key, {'ready'})
    g.panel('schedule', key)
    p = g.plan(key, quiet=True)
    print(f"{key}: scheduled for {p['runAt']} (already past); waiting for the five-minute check")
    p = g.wait_for(key, {'handed-over', 'done', 'needs-attention'}, timeout=480)
    assert p['state'] in ('handed-over', 'done'), p['state']
    ran = [h for h in p.get('history', []) if 'Handover ran' in h['text']]
    assert ran, 'no run in the history'
    print(f'OK: {key} ran on its own at {ran[-1]["at"]} ({ran[-1]["text"]}).')


def cleanup():
    found = g.site('POST', '/rest/api/3/search/jql', {'jql': f'project = LVG AND summary ~ "\\"{MARK}\\"" ', 'fields': ['summary'], 'maxResults': 20})[1]
    for i in found.get('issues', []):
        if i['fields']['summary'] == MARK:
            g.site('DELETE', f"/rest/api/3/issue/{i['key']}")
            print(f"deleted {i['key']}")


if __name__ == '__main__':
    {'unknown': unknown, 'clock': clock, 'cleanup': cleanup}.get(sys.argv[1] if len(sys.argv) > 1 else '', lambda: print(__doc__))()
