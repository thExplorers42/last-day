# Last Day: architecture

![Architecture](diagrams/architecture.png)

Mermaid sources: `diagrams/*.mmd`. Each was rendered with mermaid-cli 11 into the `.svg` and `.png` next to it; the same diagrams are in the README.

## Modules (app/manifest.yml)

| Module | Key | Purpose |
|---|---|---|
| `trigger` | `request-created`, `request-updated` (its filter expression passes only requests that carry Last Day's issue property), `request-deleted` | Intake from the offboarding request. A changed last working day moves the schedule, a canceled request drops it, and a deleted request removes the plan. |
| `consumer` and a queue | `lastday-jobs` | Scans and runs happen in the background, with a lock per request. |
| `scheduledTrigger` | `handover-clock`, every 5 minutes | Queues the handovers that are due. |
| `jira:issuePanel` | `ownership-handover` | UI Kit. Shown only where the request has the `lastday.handover` issue property (`entityPropertyExists`). |
| `jira:workflowValidator` | `handover-done-check` | A Jira expression on that issue property. It refuses "Mark as done" while anything is open, and the error message says what. |
| `jira:adminPage` | Last Day settings | Watch request types, add the Done check, set the run time, see recent handovers. |
| `rovo:agent`, `rovo:skill`, `action` ×3 | Last Day, offboarding-readiness | Read-only questions in Rovo chat. |
| `rovo:mcp` | last-day-mcp | The same three actions as MCP tools. |
| `webtrigger` | dev-harness | **Development only.** `scripts/deploy_prod.sh` removes it, so production is eligible for Runs on Atlassian. |

## Code

| Folder | What is in it |
|---|---|
| `app/src/engine/` | Pure functions, unit-tested (33 tests, with the screen logic): evidence ranking and plan building (`plan.js`), merging a new scan into a plan (owners stay fixed once approved), the run time in the leaver's zone (`schedule.js`), and the receipt and closing note (`receipt.js`). |
| `app/src/backend/scan.js` | Finds what a person owns: projects, components, roles, filters and boards, dashboards, approvals, Confluence pages and space roles, Assets records, and Teamwork Graph evidence. Big sites are capped per kind, and the cap is shown. |
| `app/src/backend/handover.js` | One executor and one verifier per kind of thing. Every change is read back. Jira's bulk permission check and Confluence's content permission check confirm the new owner's access. |
| `app/src/backend/flow.js` | The plan's life: scan, schedule, date change, cancel, run, receipt, ticks, closing note. Every step adds a line to the plan's history. |
| `app/src/backend/guard.js` | The development guard. `LD_DEMO_SCOPE` keeps changes inside our own projects and space on the shared site, and `LD_DEMO_PROTECT` protects the shared admin account. |
| `app/src/frontend/` | UI Kit: `panel.jsx` and `admin.jsx`. |

## Data it keeps

| Where | What | When it goes |
|---|---|---|
| Forge storage `plan:<issueId>` | The plan: the person, each thing with its new owner, the evidence, the result and the history. | When the request is deleted, or the app is uninstalled. |
| Forge storage `due:<time>:<issueId>` | The schedule index the 5-minute trigger reads. | When the run starts, or the schedule is canceled or moved. |
| Forge storage `recent`, `lock:<issueId>` | The list of recent handovers for the admin page and the agent. A 15-minute lock stops two jobs working on one request. | Kept to the most recent entries. The lock expires by itself. |
| Forge storage `tour:<accountId>` | When that person first saw the panel's tour and the admin page's tour, so each opens by itself only once. | On uninstall. |
| Forge storage `config` | Watched request types, the run time, and the admin who turned Last Day on. That admin's account is used to read the Teamwork Graph in background jobs. | On uninstall. |
| Issue property `lastday.handover` | The state and the open count, for the panel's display condition and the Done check. | With the request. |
| Internal notes on the request | The receipt after a run, and the closing note. | With the request. |

Nothing is sent outside Atlassian. There is no `external` egress in the manifest.

## Safety

- **Only Jira admins act.** Every resolver and action checks the caller with Jira's permission check on the server. The approver is checked again when the run starts.
- **Nothing changes without a person.** A plan only reads. Changes start with **Schedule handover** or **Hand over now**.
- **Changes run as the app.** They are verified, and the receipt keeps the previous owner of everything.
- **Runs are idempotent.** Done items are skipped, failed items are retried, and a lock stops two runs of one request.
- **Other agents can't see the titles.** People without Jira admin rights see the state and counts on the panel, not the titles of the person's filters, dashboards or pages.
