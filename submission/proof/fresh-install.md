# Proof: a fresh install runs the golden journey without errors

21 December 2026, UTC. Development environment on the shared Codegeist demo site. Script output is copied as it came out, except that the shared account's display name is shown as "the admin". Site names and e-mail addresses are masked by the scripts.

## What was done

| Time (UTC) | Step | Result |
|---|---|---|
| 08:40:54–08:41:35 | `scripts/edge_cases.py cleanup`, `scripts/demo_reset.py` | Old test requests deleted. Every demo object is back with Ryan Lee. |
| 08:41:49–08:43:02 | `forge uninstall -e development` | "Uninstalled from the development environment in Jira". `forge install list`: "The app is not installed anywhere." |
| 08:43 | Read LVG's workflow | The Done check stayed on "Mark as done" after the uninstall. The validator points at the app's module, not at the installation. |
| 08:43:19–08:44:40 | `forge install -p jira`, then `forge install -p confluence` | A new installation, connected to Jira (required) and Confluence (optional). |
| 08:44:55 | New development harness URL (development only) | The app's storage was empty: no request types watched, no acting admin, no plans and nothing scheduled. |
| 08:45:45 | Browser: Jira settings > Apps > **Last Day** | Lists "Human Resources (HR) / Employee offboarding" and "People Ops (LVG) / Offboard an employee", both "Watch it first". It shows the development build's "Demo scope" note. |
| 08:45:56 | Browser: turned **Watch** on for People Ops (LVG) | Done check: "On" (it found the validator left from before). |
| 08:46–08:47 | `scripts/remove_done_check.py`, then the page again | Done check: "Not added", with an **Add Done check** button. This is what a judge on a new site sees. |
| 08:47:24 | Browser: clicked **Add Done check** | Done check: "On". The workflow's "Mark as done" transition has the validator again. |
| 08:47:38–08:49:59 | `scripts/golden_journey.py all` | All steps passed in 2 min 21 s (below). |
| 08:50:27–08:55:17 | `scripts/edge_cases.py unknown`, then `clock` | An unknown person, chosen by the admin, then canceled (LVG-10). A handover that the 5-minute scheduler started on its own at 08:55:15 (LVG-11). |
| 08:43–08:56 | `forge logs -e development` | 148 lines: **0 errors, 0 warnings**. |

## The golden journey on the fresh install (LVG-9)

```
2026-12-21T08:47:38Z
raised LVG-9 (Offboard an employee: Ryan Lee, last working day 2026-12-23)
LVG-9: ready
LVG-9: scheduled · runs 2026-12-23T22:30:00.000Z
LVG-9 is In Progress
LVG-9 blocked (400): Ryan Lee's handover has not run yet: 11 things still belong to Ryan (project lead of Payments Platform (LVG2), component Card payments, approval on LVG-3 Promotion: Cassi Owens and 8 more). It runs Wed 23 Dec at 5:30 pm New York time. Still to tick: automation flows, return of LAP-08-APP-8889 (laptop) and return of LAP-09-APP-2813 (laptop).
LVG-9: last working day set to 2026-12-24 (Jira tells Last Day within a few minutes)
Ryan shared a new dashboard: Q1 payments review (10105)
LVG-9: scheduled · runs 2026-12-24T22:30:00.000Z
LVG-9: handed-over · runs 2026-12-24T22:30:00.000Z
ticked Automation flows
ticked LAP-08-APP-8889 (laptop)
ticked LAP-09-APP-2813 (laptop)
LVG-9 moved to Done
LVG-9: done · runs 2026-12-24T22:30:00.000Z
EXIT 0
2026-12-21T08:49:59Z
```

The plan at the end:

```
LVG-9: done · runs 2026-12-24T22:30:00.000Z
  leaving: Ryan Lee (America/New_York) · The only active person named Ryan Lee · manager Mitch Davis
  [done       ] project-lead    Payments Platform (LVG2)               → Mitch Davis     Ryan's manager (on the request) Verified: Mitch Davis is the project lead and can be assigned new LVG2 work.
  [done       ] component-lead  Card payments                          → Cassi Owens     Resolved 3 of the 4 Card payments work items closed in the l Verified: new Card payments work now goes to Cassi Owens.
  [done       ] approval        LVG-3 Promotion: Cassi Owens           → Mitch Davis     Ryan's manager (on the request) Verified: the approval now waits for Mitch Davis.
  [done       ] filter          Filter for LVG2 board                  → Mitch Davis     Takes over Payments Platform (LVG2) Verified: Mitch Davis owns it. The LVG2 board still uses it.
  [done       ] filter          Payments triage                        → Mitch Davis     Takes over Payments Platform (LVG2) Verified: Mitch Davis owns it.
  [done       ] dashboard       Payments health                        → Mitch Davis     Takes over Payments Platform (LVG2) Verified: Mitch Davis owns it.
  [done       ] dashboard       Q1 payments review                     → Mitch Davis     Takes over Payments Platform (LVG2) Verified: Mitch Davis owns it.
  [done       ] project-admin   Payments Platform (LVG2)               → Mitch Davis     Takes over Payments Platform (LVG2) Verified: Mitch Davis can administer LVG2.
  [done       ] space-admin     Payments runbooks (LVG)                → Kevin Campbell  Edited 1 of Ryan's 3 pages in this space Verified: Kevin Campbell is an admin of the space.
  [done       ] page            Card payments runbook                  → Cassi Owens     Edited this page 2 times (Teamwork Graph contributor) Verified: Cassi Owens owns it and can edit it.
  [done       ] page            Payments on-call handbook              → Kevin Campbell  Takes over the Payments runbooks (LVG) space Verified: Kevin Campbell owns it and can edit it.
  [done       ] page            Refunds escalation                     → Kevin Campbell  Edited this page 2 times (Teamwork Graph contributor) Verified: Kevin Campbell owns it and can edit it.
  [checked    ] automation      Automation flows                       → -                Ticked by the admin
  [checked    ] hardware        LAP-08-APP-8889 (laptop)               → -                Ticked by the admin
  [checked    ] hardware        LAP-09-APP-2813 (laptop)               → -                Ticked by the admin
  · 2026-12-21T08:49 the admin ticked Automation flows
  · 2026-12-21T08:49 the admin ticked LAP-08-APP-8889 (laptop)
  · 2026-12-21T08:49 the admin ticked LAP-09-APP-2813 (laptop)
  · 2026-12-21T08:49 Everything has a new owner. Last Day posted a closing note on the request.
```

## Edge cases on the fresh install

```
raised LVG-10 (Offboard an employee: Jordan Example, last working day 2026-12-30)
LVG-10: unknown-person
LVG-10: ready
LVG-10: Mark as canceled → Canceled
LVG-10: canceled
OK: LVG-10 asked who is leaving, took the admin's choice and stopped when HR canceled it.
EXIT unknown 0
raised LVG-11 (Offboard an employee: Ryan Lee, last working day 2026-12-18)
LVG-11: ready
LVG-11: scheduled for 2026-12-18T22:30:00.000Z (already past); waiting for the five-minute check
LVG-11: handed-over · runs 2026-12-18T22:30:00.000Z
OK: LVG-11 ran on its own at 2026-12-21T08:55:15.062Z (Handover ran: 0 handed over and checked).
EXIT clock 0
```

## forge logs (08:43–08:56 UTC): every scan, run, scheduler tick and action

```
INFO    2026-12-21T08:47:51.506Z  scan 66904: ready, 14 items, 6124 ms
INFO    2026-12-21T08:49:41.969Z  run 66904 (now): handed-over, 14206 ms
INFO    2026-12-21T08:50:32.942Z  scan 66905: unknown-person, 0 items, 1041 ms
INFO    2026-12-21T08:50:47.281Z  scan 66905: ready, 3 items, 3346 ms
INFO    2026-12-21T08:51:19.184Z  scan 66906: ready, 3 items, 3571 ms
INFO    2026-12-21T08:55:11.274Z  scheduler: 1 handover due
INFO    2026-12-21T08:55:15.631Z  run 66906 (scheduled): handed-over, 3768 ms
INFO    2026-12-21T08:55:39.803Z  action list-handovers: ok (1541 ms)
INFO    2026-12-21T08:55:40.901Z  action list-handovers: ok (208 ms)
INFO    2026-12-21T08:55:41.879Z  action list-handovers: ok (184 ms)
INFO    2026-12-21T08:55:42.852Z  action list-handovers: ok (185 ms)
INFO    2026-12-21T08:55:43.693Z  action list-handovers: ok (263 ms)
INFO    2026-12-21T08:55:44.404Z  action list-handovers: ok (175 ms)
```

`scan 66904` is LVG-9, `66905` is LVG-10 and `66906` is LVG-11. The `list-handovers` calls at 08:55 tested its new filter (all, upcoming, done, canceled, a name, a request key).
