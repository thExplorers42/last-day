# DONE: Last Day (leaver-ghosts)

Last Day is built, tested on the demo site and ready to submit. The production build, the one judges install, is installed there and was walked by hand the way a judge will meet it. What is left needs a person: the installation link, the film and Devpost. Those steps are in [BLOCKERS.md](BLOCKERS.md) and at the end of this file.

_Updated 21 Dec 2026, 23:10 UTC. Production 2.10.0 (the redesign) is installed on the demo site and eligible for Runs on Atlassian. Development 4.25.0 has the same code except the last spacing fixes and is not installed; install it again only to film the run (BLOCKERS.md §3)._

## The definition of done, with proof

| Requirement | Result | Proof |
|---|---|---|
| Production works the way a judge meets it | Production replaced the development build on the demo site (11:10 UTC). We followed JUDGE-INSTALL by hand as its persona, Mitch Davis, and stopped before **Schedule handover**. The admin page had no demo banner. The Done check was repaired and switched on. A request was raised, and 17 s later the plan listed 121 things, with every automatic one given a new owner. We opened the Schedule dialog and cancelled it, and the Done check refused to close the request. The three MCP tools answered under their production names, and Rovo answered one question. | [production-judge-path.md](submission/proof/production-judge-path.md) |
| The Done check blocks only requests Last Day tracks | With the check on, an untracked request in the same workflow moved to Done (HTTP 204, and no Last Day log line). Mitch's tracked request was refused with Last Day's message. The admin page can **Repair** a check left by another install, or **Remove** it. Turning Watch off removes it too. | [production-judge-path.md §2–3](submission/proof/production-judge-path.md) |
| A fresh install runs the golden journey without errors | Passed on the development build. We uninstalled, installed (Jira, then Confluence), set up on the admin page in the browser, then ran the journey in 2 min 21 s. 12 things were handed over and verified, with no errors in `forge logs`. It passed again on a later build (2 min 11 s, 0 errors, 0 warnings). | [fresh-install.md](submission/proof/fresh-install.md), [final-journey.md](submission/proof/final-journey.md) |
| `forge lint` is clean | "No issues found" for development and for the production manifest | [production.md](submission/proof/production.md) |
| MCP bonus (the lead bonus) | On production, `apps/tools/mcp-enable "Last Day"`, then a real MCP client (OAuth, Streamable HTTP) listed the three tools through Atlassian's MCP endpoint and called each one: `check-person`, `list-handovers` and `get-handover`. `check-person` answers `safeToDeactivate: false` and lists what is left. The same calls on development are in `forge logs`. | [production-judge-path.md §7](submission/proof/production-judge-path.md), [mcp-tools.md](submission/proof/mcp-tools.md) |
| Teamwork Graph bonus | Page co-editors pick the new owners of pages. Since 2.6.0, the log counts only owners the graph itself supported, and it records graph errors. Ryan's plan on production: "6 Teamwork Graph reads (3 with errors), 2 new owners from its evidence". The earlier development figure (3 owners) also counted owners chosen from page history. | [teamwork-graph.md](submission/proof/teamwork-graph.md), [screens/02-why.png](submission/screens/02-why.png) |
| Agents bonus | On production, Rovo answered "Is it safe to deactivate Mitch Davis?" from the real plan, with `check-person` in `forge logs`. One number was wrong: it said 101 pages where the plan has 100. On development, it answered three questions, with `check-person` and `list-handovers` in the logs. | [production-judge-path.md §8](submission/proof/production-judge-path.md), [rovo-chat.md](submission/proof/rovo-chat.md), screens [09](submission/screens/09-rovo-ryan.png), [10](submission/screens/10-rovo-alana.png), [11](submission/screens/11-rovo-mitch.png) |
| The handover runs on its own at the scheduled time | On development, the 5-minute scheduler queued a due handover, and the run handed over 11 things. | [scheduler.md](submission/proof/scheduler.md) |
| UI pass | We checked every panel state, both dialogs, the Done check's "Transition failed" flag, the receipt, the closing note and the admin page in the real Jira. The README has twelve screens. Six are from production: 00 (the whole request with the panel open), 01, 02, 04, 08 and 11. The other six are from development: the scheduled plan (03), the run and what follows it (05–07), and the Rovo chats (09–10). Production must not run a handover on this shared site, and the README says so. | [submission/screens/](submission/screens/), [README.md#screens](README.md#screens) |
| Submission kit | The README has the *when* line under the title, a user-flow diagram at the top and an architecture diagram in "How it works". There are judge install steps (with MCP, and with removing the Done check before uninstalling) and Devpost text with MCP as the lead bonus. There is also a 3-minute demo script, architecture notes and the diagrams as `.mmd`, `.svg` and `.png`. The code is under an MIT LICENSE. | [README.md](README.md), [submission/](submission/), [LICENSE](LICENSE) |
| Production | 2.10.0 is deployed, installed and eligible for Runs on Atlassian. It calls nothing outside Atlassian. | [production.md](submission/proof/production.md) |
| Unit tests | 25 of 25 pass (`cd app && npm test`) | `app/test/` |

## Found and fixed in the final round (21 Dec, production 2.3.0–2.6.0)

- **The Done check blocked requests Last Day does not track** (DECISIONS 34). Now a work item without Last Day's property passes, so a judge's other requests close as usual.
- **A Done check left behind by an uninstalled build made Jira refuse every "Mark as done" in LVG** ("couldn't find validator 'handover-done-check'"). The admin page now marks it **Broken** and offers Repair and Remove. Turning Watch off removes the check (DECISIONS 35).
- **Confluence page search listed each of Mitch's first 50 pages twice and never saw the rest.** It ignores `start`, so the scan now follows the cursor and drops duplicates (DECISIONS 37). Only production showed this, because the development build's scope held fewer than 50 pages.
- **A list that stopped at 100 could let the request close early**, with 277 of Mitch's 377 pages still his. Now the request stays open until a run finds no more. The panel says so, and a new unit test covers it (DECISIONS 38).
- **ITO-9618, an approval with no new owner, did not say why.** Now the row reads "Mitch Davis raised this request, so cannot approve it." The approval belongs to another team, and Ryan, the film persona, is an approver on it.
- **The scan's log overstated Teamwork Graph evidence** by counting owners chosen from page history. It now counts only graph-backed owners and logs graph errors.
- **Handed-over rows kept their present-tense reason.** It is now hidden after the change, and the row shows the result and how it was verified (DECISIONS 39).
- **The first Rovo starter asked about Ryan Lee**, who owns nothing on a judge's site. It now asks about Mitch Davis (DECISIONS 40).

Earlier rounds fixed an approved owner changing at the last check (DECISIONS 20), the agent saying "Completed by Ryan Lee" when the admin had ticked it (30), and "Jira spaces" on the admin page (18).

## From the final review, not done

- **An evidence-strength floor for space-admin picks** (P2). One edit can still make someone the new space admin. The row shows the evidence, and the admin approves every owner before anything runs (DECISIONS 42).
- **Linked Atlassian teams shown live** (P1, Teamwork Graph). This path is unit-tested only, because no team is linked to LVG2 or the LVG space (DECISIONS 42).
- **The demo HR "Employee offboarding" type was not watched.** That project belongs to everyone on this shared site, so the untracked-request check ran in our own project, LVG, which uses the same mechanism.

## State of the demo site

- **Build:** production 2.10.0 is installed for Jira and Confluence. It watches "Offboard an employee" in People Ops (LVG), the Done check is on in that workflow, and the MCP tools are switched on.
- **Requests:** the four test requests from the production walk (LVG-16 to LVG-19) were deleted at 12:03 UTC. LVG holds only the demo approval LVG-3.
- **Ryan Lee:** checked at 12:12 UTC. He still leads LVG2 and the Card payments component, and the notice-period dashboard does not exist. That is the film's starting state.
- **Scope:** production has no demo limit, so no handover was run with it on this shared site. Before filming, install development again; it refuses anything outside LVG, LVG2 and the LVG space (`LD_DEMO_SCOPE`, DECISIONS 15). The steps are in BLOCKERS.md §3.
- Nothing outside LVG was changed. The HR project, ITO-9618 and every page and project in Mitch's plan were only read.

## What a person still has to do (BLOCKERS.md)

1. **The installation link** (user, developer console → Last Day → Distribution). Paste it where the Devpost and judge docs say `INSTALL-LINK`. Share production 2.6.0.
2. **The film** (coordinator, FINISH-PLAN), from [submission/DEMO-SCRIPT.md](submission/DEMO-SCRIPT.md):
   - install the development build first (BLOCKERS.md §3), then run `scripts/demo_reset.py`;
   - put production back afterwards;
   - blur the admin's display name where it appears (receipt, closing note, user picker, request history).
3. **Devpost** (user):
   - the text in [submission/DEVPOST.md](submission/DEVPOST.md);
   - the images in `submission/screens/` and `submission/diagrams/`;
   - the teammate;
   - the video, repo and installation links (`VIDEO-LINK`, `REPO-LINK`, `INSTALL-LINK`).

## Limits (also in the README)

- Automation flows and filter e-mail subscriptions have no API an app can use. They stay with a person, as ticks and a note on the filter's row.
- Each run lists at most 100 pages, filters or dashboards. Later runs take the next ones, and the request stays open until none are left.
- Open work items are not reassigned.
- Departures nobody announced are not detected.
