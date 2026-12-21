# STATUS: leaver-ghosts ("Last Day")

**Phase:** 6 (fresh-install test) and 8 (submission kit). Phases 1–5 and 7 (UI pass) are done.
**Blockers:** none for building. The human-only steps are in BLOCKERS.md.
**Account:** Claude-yog.

## Done and verified on the demo site
- **Build (phase 5):** engine, scanner, executors, intake trigger, queue, scheduler, panel, admin page, Done check, Rovo agent, actions, skill and MCP. Unit tests: 20/20 pass. `forge lint`: no issues.
- **Golden journey** (`scripts/golden_journey.py`): LVG-5 ran clean. 12 things were handed over and verified on the first run. The Done check blocked and then passed, the date move shifted the schedule, and the re-check found the dashboard made during the notice period.
- **Edge cases** (`scripts/edge_cases.py`):
  - LVG-6: unknown person, then chosen by the admin, then canceled.
  - LVG-7: ran on its own from the 5-minute scheduler (`submission/proof/scheduler.md`).
- **MCP:** real calls through Atlassian's MCP endpoint, with `forge logs` lines (`submission/proof/mcp-tools.md`).
- **UI pass in the real Jira** (LVG-8, screenshots in `.dev/ui/`): every panel state and dialog, the Jira "Transition failed" flag from the Done check, the receipt, the closing note, and Done.
  - Fixes: past-tense summary after a run; "Checking again…" no longer sticks; "Ticked by you" and "Chosen by you" for the viewer; automation wording matches Jira's "Global automation" page; button layout.
  - New: a closing note when the last check for a person is ticked.
- **Production 2.0.0** is deployed (harness stripped) and eligible for Runs on Atlassian.

## Next
1. The fresh-install test: uninstall and reinstall development, set up from the admin page in the browser, then run the golden journey and edge cases.
2. The README with diagrams, and the `submission/` kit (judge install, Devpost text, demo script, architecture).
3. A Rovo chat in the browser for proof.
4. DONE.md, then reset the demo to the film's starting state.

_Last updated: 2026-12-21 ~08:55 UTC_
