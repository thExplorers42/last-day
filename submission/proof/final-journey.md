# Golden journey on the final development build (21 Dec 2026, 09:51–09:53 UTC)

`scripts/golden_journey.py all` on development 4.20.0 after `scripts/demo_reset.py`. Production 2.2.0 and development 4.22.0 have the same code plus one log line (the Teamwork Graph count). It took 2 min 11 s. `forge logs` for the run window has 8 lines from Last Day's own functions (harness calls left out), with 0 errors and 0 warnings.

The journey raises the request through the JSM API on behalf of a demo persona. It schedules the handover, tries to close the request early, moves the last day, has Ryan share a new dashboard during his notice, runs the handover with Run now (the real date is days away), ticks the three checks for a person and closes the request. The admin account's name is shown as "the admin".

## Steps

```
raised LVG-14 (Offboard an employee: Ryan Lee, last working day 2026-12-23)
LVG-14 is In Progress
LVG-14 blocked (400): Ryan Lee's handover has not run yet: 11 things still belong to Ryan (project lead of Payments Platform (LVG2), component Card payments, approval on LVG-3 Promotion: Cassi Owens and 8 more). It runs Wed 23 Dec at 5:30 pm New York time. Still to tick: automation flows, return of LAP-08-APP-8889 (laptop) and return of LAP-09-APP-2813 (laptop).
LVG-14: last working day set to 2026-12-24 (Jira tells Last Day within a few minutes)
Ryan shared a new dashboard: Q1 payments review (10108)
ticked Automation flows
ticked LAP-08-APP-8889 (laptop)
ticked LAP-09-APP-2813 (laptop)
LVG-14 moved to Done
```

## Final state of the plan

```
LVG-14: done · runs 2026-12-24T22:30:00.000Z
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
  · 2026-12-21T09:53 the admin ticked Automation flows
  · 2026-12-21T09:53 the admin ticked LAP-08-APP-8889 (laptop)
  · 2026-12-21T09:53 the admin ticked LAP-09-APP-2813 (laptop)
  · 2026-12-21T09:53 Everything has a new owner. Last Day posted a closing note on the request.
python3 scripts/golden_journey.py all  0.74s user 0.75s system 1% cpu 2:11.50 total
```

The dashboard Ryan made during his notice ("Q1 payments review") was found by the last check before the run. It went to Mitch Davis, following the project it is shared with, and the other owners stayed as approved (DECISIONS.md, entry 20).

## forge logs (development, Last Day's own lines)

```
INFO    2026-12-21T09:51:18.208Z 91c32766-08b3-427f-b8ab-f3bcd21039fc request LVG-14: watched (Offboard an employee); planning
INFO    2026-12-21T09:51:27.264Z b905335d-ba71-4b64-ac9f-99b02c4e3a8d scan 66933: ready, 14 items, 6800 ms
INFO    2026-12-21T09:51:36.549Z c0bba58d-c34c-4f47-bbc7-958e2b8414e9 request LVG-14: status Waiting for approval
INFO    2026-12-21T09:51:40.435Z a7c2d495-c7a7-43a6-9fe9-e26fe666cdf5 request LVG-14: status In Review
INFO    2026-12-21T09:51:45.844Z 99551147-06a3-4339-bc57-a0c722a5c4b0 request LVG-14: status In Progress
INFO    2026-12-21T09:51:50.129Z 341c2e29-5dda-4d43-97f7-f1c37e2f13fd request LVG-14: last working day is now 2026-12-24
INFO    2026-12-21T09:53:08.174Z 0cb6aa6b-5092-4abb-b460-a0ee8b1adfda run 66933 (now): handed-over, 13650 ms
INFO    2026-12-21T09:53:25.128Z be235d05-26c7-4690-b89c-b127362149d1 request LVG-14: status Done
```
