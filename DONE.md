# DONE: Last Day (leaver-ghosts)

Last Day is built, tested on the demo site and ready to submit. What is left needs a person: one admin switch, the installation link, the film and Devpost. Those steps are in [BLOCKERS.md](BLOCKERS.md) and at the end of this file.

_21 Dec 2026, 10:05 UTC. Development 4.22.0 (installed on the demo site), production 2.2.0 (same code, eligible for Runs on Atlassian)._

## The definition of done, with proof

| Requirement | Result | Proof |
|---|---|---|
| A fresh install runs the golden journey without errors | Passed. Uninstall, install (Jira, then Confluence), setup on the admin page in the browser, then the journey in 2 min 21 s. 12 things were handed over and verified, with no errors in `forge logs`. It passed again on the final build (2 min 11 s, 0 errors, 0 warnings). | [fresh-install.md](submission/proof/fresh-install.md), [final-journey.md](submission/proof/final-journey.md) |
| `forge lint` is clean | "No issues found" for development and for the production manifest | [production.md](submission/proof/production.md) |
| Teamwork Graph bonus | Page co-editors pick the new owners of pages and of a space: "6 Teamwork Graph reads, 3 new owners from its evidence" | [teamwork-graph.md](submission/proof/teamwork-graph.md), [screens/02-why.png](submission/screens/02-why.png) |
| Agents bonus | A real Rovo chat with the Last Day agent: three questions, answered from the real plans, with `check-person` and `list-handovers` in `forge logs` | [rovo-chat.md](submission/proof/rovo-chat.md), [screens/09](submission/screens/09-rovo-ryan.png), [screens/10](submission/screens/10-rovo-alana.png) |
| MCP bonus | A real MCP client (OAuth, Streamable HTTP) listed and called all three tools through Atlassian's MCP endpoint | [mcp-tools.md](submission/proof/mcp-tools.md) |
| The handover runs on its own at the scheduled time | The 5-minute scheduler queued a due handover, and the run handed over 11 things | [scheduler.md](submission/proof/scheduler.md) |
| UI pass | Every panel state, both dialogs, the Done check's "Transition failed" flag, the receipt, the closing note and the admin page, checked in the real Jira. Ten cropped screens are in the README. | [submission/screens/](submission/screens/), [README.md#screens](README.md#screens) |
| Submission kit | README with a user-flow diagram at the top and an architecture diagram in "How it works"; judge install steps (with MCP); Devpost text; 3-minute demo script; architecture notes; diagrams as `.mmd`, `.svg` and `.png` | [README.md](README.md), [submission/](submission/) |
| Production | 2.2.0 deployed and eligible for Runs on Atlassian. It calls nothing outside Atlassian. | [production.md](submission/proof/production.md) |
| Unit tests | 24 of 24 pass (`cd app && npm test`) | `app/test/` |

## Found and fixed in the last round of testing

- **An approved owner could change at the last check** (DECISIONS 20). The confirm dialog showed Cassi Owens as the new space admin. A page the first scan had missed then turned up, and the run gave the space to Kevin Campbell. Now owners stay as approved once a plan is scheduled or has run, and three new unit tests cover it. The screens and the final journey were taken after the fix.
- **The Rovo agent said a check was "Completed by Ryan Lee"** when the admin had ticked it (DECISIONS 30). The agent's data now says who ticked each check.
- **The admin page said "Jira spaces"** where Last Day says "project" everywhere else (DECISIONS 18).

## State of the demo site

- **Film start:** `scripts/demo_reset.py` ran at 10:01 UTC. Ryan Lee owns his 11 demo things again, and no offboarding request for him is open. Run the reset again before filming. It is safe to repeat.
- **Admin setup:** Last Day watches "Offboard an employee" in People Ops (LVG), and the Done check is on in that workflow.
- **Scope:** only Jira projects LVG and LVG2 and the Confluence space LVG were changed. Development refuses anything else (`LD_DEMO_SCOPE`, DECISIONS 15).

## What a person still has to do (BLOCKERS.md)

1. **Turn MCP on again** (coordinator, 1 minute). The fresh-install test reset Last Day's "Expose tools to MCP-compatible apps" switch. This matters only for the MCP shot in the film; the MCP proof was captured before.
2. **The installation link** (user, developer console → Last Day → Distribution). Paste it where the Devpost and judge docs say `INSTALL-LINK`. Production 2.2.0 is the build to share.
3. **The film** (coordinator, FINISH-PLAN), from [submission/DEMO-SCRIPT.md](submission/DEMO-SCRIPT.md). Blur the admin's display name where it appears (receipt, closing note, user picker, request history).
4. **Devpost** (user): the text in [submission/DEVPOST.md](submission/DEVPOST.md), the images in `submission/screens/` and `submission/diagrams/`, the teammate, and the video, repo and installation links (`VIDEO-LINK`, `REPO-LINK`, `INSTALL-LINK`).

## Limits (also in the README)

Automation flows and filter e-mail subscriptions have no API an app can use, so they stay with a person (ticks and a note on the filter's row). Open work items are not reassigned. Departures nobody announced are not detected.
