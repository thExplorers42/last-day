# SPEC: Last Day

Last Day is a Forge app for Jira Service Management, Jira and Confluence. When HR raises an offboarding request, it finds what the leaver owns that other people depend on. It picks a new owner for each thing from evidence and, once an IT admin schedules it, hands everything over at the end of the leaver's last working day. It checks each change from the new owner's side and keeps the request from closing until nothing is left.

## User flow

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Atlassian Sans, Segoe UI, Helvetica Neue, Arial", "background": "#FFFFFF", "primaryColor": "#FFFFFF", "primaryTextColor": "#292A2E", "primaryBorderColor": "#1868DB", "secondaryColor": "#E9F2FE", "tertiaryColor": "#FFFFFF", "lineColor": "#292A2E", "textColor": "#292A2E", "edgeLabelBackground": "#FFFFFF", "clusterBkg": "#FFFFFF", "clusterBorder": "#DDDEE1", "titleColor": "#505258", "actorBkg": "#E9F2FE", "actorBorder": "#1868DB", "actorTextColor": "#292A2E", "actorLineColor": "#DDDEE1", "signalColor": "#292A2E", "signalTextColor": "#292A2E", "labelBoxBkgColor": "#E9F2FE", "labelBoxBorderColor": "#1868DB", "labelTextColor": "#292A2E", "loopTextColor": "#505258", "noteBkgColor": "#BAF3DB", "noteBorderColor": "#1F845A", "noteTextColor": "#292A2E", "sequenceNumberColor": "#FFFFFF", "transitionLabelColor": "#292A2E", "stateLabelColor": "#292A2E"}}}%%
flowchart TD
    A["HR raises Offboard an employee<br/>in the service desk"] --> B["Last Day finds what the<br/>leaver owns, in seconds"]
    B --> C["It picks a new owner for each<br/>thing and shows why"]
    C --> D["IT admin reviews the plan<br/>and schedules it"]
    D --> E["Last working day, 5:30 pm<br/>in the leaver's time zone"]
    H["HR moves the last day"] -.-> E
    E --> F["Last Day re-checks, hands over<br/>and verifies for each new owner"]
    F --> G["Receipt on the request,<br/>then it can be marked Done"]
```

## Golden journey (what the film and the golden-journey script both do)

1. **Intake.** An "Offboard an employee" request is raised in LVG for Ryan Lee, last working day Wed 23 Dec, manager Mitch Davis.
2. **Plan in seconds.** The request-created trigger queues a scan. The "Ownership handover" panel shows: Ryan is project lead and default assignee of Payments Platform, lead of the Card payments component and the project's only admin. He owns the "Payments triage" filter (which drives the Card payments board, with a daily e-mail subscription), the "Payments health" dashboard, 3 runbook pages, and is the only admin of the Payments runbooks space. One request waits for his approval, and Assets lists two laptops. Each row shows a new owner and why (for example "co-edited 2 of these pages", Teamwork Graph). Automation rules appear as a check for a person.
3. **One click.** The IT admin (a Jira admin) checks the plan, changes one new owner and clicks **Schedule handover**. The confirm dialog lists the changes and the time: Wed 23 Dec, 5:30 pm New York time (Ryan's time zone).
4. **Done is blocked.** Trying "Mark as done" now fails with Last Day's message: "Ryan Lee's handover has not run yet: 11 things still belong to him…".
5. **The date moves.** HR changes the last working day to Thu 24 Dec. The schedule follows, and the panel says why.
6. **Notice-period changes.** Ryan creates a new shared dashboard.
7. **The run.** At the scheduled time (or **Hand over now** in the film), Last Day checks that the approver is still a Jira admin. It re-scans Ryan, finds the new dashboard and gives it a new owner by the same rules. It hands over each item and verifies it (owner read-back, Jira and Confluence permission checks, the component's real assignee, the approval's approvers). Then it posts a receipt as an internal comment.
8. **Close.** The admin ticks the two manual checks (automation rules transferred, laptops returned). The Done check passes and the request is marked Done.
9. **Agents.** Over MCP, an IT agent asks "Is it safe to deactivate Ryan Lee?" and gets yes, with the receipt. In Rovo chat, "What would break if Alana Grant left today?" is answered from real demo data, read-only.

## Screens (UI Kit, native)

| Surface | Module | Who | First line answers |
|---|---|---|---|
| **Ownership handover** panel on the request | `jira:issuePanel` (shown when the request has Last Day's issue property) | Jira admins get the full plan and actions; other agents get a summary (DECISIONS 17) | "Is the handover ready, and what's left?" |
| **Last Day** settings | `jira:adminPage` (config and get-started) | Jira admins | "Which requests is Last Day watching, and is the Done check in place?" |
| Done check | `jira:workflowValidator` (expression on the issue property) | Whoever transitions the request | The message names what is left |
| Rovo agent "Last Day" | `rovo:agent` + 3 `action`s + `rovo:skill` | Admins in Rovo chat | "Is it safe to switch this person off?" |
| MCP tools | `rovo:mcp` (same 3 actions) | Outside agents | The same question |

### Panel states
`preparing` (scan running) · `ready` (plan made, not scheduled) · `needs an owner` (something has no possible new owner: scheduling waits) · `scheduled` · `running` · `handed over` (manual checks still open) · `done` · `needs attention` (a change failed or did not verify) · `canceled` (request canceled or declined).

### Panel layout (admin view)
1. Status lozenge plus one sentence with the date and time in the leaver's zone.
2. One line of counts: "Ryan Lee owns 11 things other people depend on: 9 hand over automatically, 2 need a person."
3. Primary action for the state (Schedule handover / Hand over now / nothing when done); secondary: Re-check, Cancel.
4. Groups by new owner ("Mitch Davis takes 5"), each row: the thing (link), why it matters, why this person, Change.
5. "Needs a person": automation rules (link to Atlassian's Transfer user screen), hardware to return (Assets); each with a tick.
6. After the run, the same list becomes the receipt: "Verified: Mitch Davis can edit it".

## What Last Day finds and does

| Thing | Found with | Handed over with | Verified with | New owner evidence (in order) |
|---|---|---|---|---|
| Project lead (and default assignee) | project search `expand=lead` | `PUT /project/{key}` `leadAccountId` | read-back + permission check ASSIGNABLE_USER | other project admins → most assigned work in the project, 90 days (Teamwork Graph) → team linked to the project (Teamwork Graph) → manager |
| Component lead (and default assignee) | components of all projects | `PUT /component/{id}` | `realAssignee` = new owner | most work resolved in the component (90 days) → the project's new lead → manager |
| Only project admin | bulk permission check, then role actors | add to Administrators role | permission check ADMINISTER_PROJECTS | the project's new lead → manager |
| Shared filter (+ boards, + subscriptions) | filter search by owner, boards by filter | `PUT /filter/{id}/owner` | owner read-back | the new lead of the project it serves → manager |
| Shared dashboard | dashboard search by owner | bulk edit `changeOwner` (`extendAdminPermissions`) | owner read-back | the new lead of the project it is shared with → manager |
| Confluence pages | CQL `owner = "<id>"` | v2 page update `ownerId` | content permission check (update) | most frequent other contributor (Teamwork Graph) → space's new admin → manager |
| Only space admin | space role assignments | space role assignment (Admin) | role read-back | team linked to the space (Teamwork Graph) → top contributor → manager |
| Pending approval | JQL on the Approvers field, then the request's approvals | edit the Approvers field | approval read-back: new owner pending | manager |
| Automation rules | not visible to Forge apps | person, in Atlassian's Transfer user screen | ticked by a person | — |
| Hardware | Assets AQL (objects referencing the person's People record) | person returns it | ticked by a person | — |

Private filters and dashboards that nothing else uses are counted ("left as is") but not handed over.

## Atlassian pieces used
- **JSM:** the standard HR template's "Offboard an employee" request type (also the demo data's "Employee offboarding"); request fields found by name; internal comments; the Approvers field.
- **Jira:** events (issue created and updated), projects, components, roles, filters, dashboards, boards, the bulk permission check, issue properties, the workflows API (to add the Done check).
- **Confluence:** CQL, v2 pages, space role assignments, the content permission check.
- **Assets:** AQL for the person's People record (manager) and their hardware.
- **Teamwork Graph:** `atlassianUserInTeams`, `atlassianTeamMembers`, `atlassianTeamsBySpace`, `confluencePageContributors`.
- **Rovo:** agent, actions, skill. **MCP:** `rovo:mcp`.
- **Forge platform:** UI Kit, KVS, async queue (`consumer`) for scans and runs, a 5-minute scheduled trigger for due handovers.

## Rules the product keeps
- Nothing changes without an admin's schedule or Hand over now. The plan shows every change first.
- Every new owner shows its evidence, can be changed, and the receipt keeps the previous owner.
- A run is idempotent: re-running skips what is already done and retries only what failed.
- Only Jira admins can schedule, run, change owners or use the agent tools that reveal what a person owns.
- Nothing leaves Atlassian; no outside calls.

## What is NOT built (and why)
- **Automation rule detection.** The Automation API refuses Forge apps (DECISIONS 2).
- **Reassigning open work items.** That is a team decision, not an ownership fix; we link to Jira's bulk change.
- **Board administrators and filter subscriptions.** There is no public API to change them; the filter's row tells the new owner to re-subscribe.
- **Atlassian Home goals and projects.** The Teamwork Graph returned nothing for them on the demo site (DECISIONS 7).
- **Detecting unannounced departures.** It cannot be tested on the shared site (we cannot deactivate anyone). Listed as next.
- **A manager decision step and anything sent to the leaver** (DECISIONS 10, 11).
- **Identity deprovisioning itself.** Last Day answers whether it is safe; the identity provider does the switch-off.

## Build order
1. Engine (pure, unit-tested): evidence ranking, plan building and merging, schedule time, messages, receipt.
2. Scanner and executors against the live APIs, through the development harness.
3. Intake trigger, queue consumer, KVS, issue property, Done check.
4. Panel and admin page (UI Kit).
5. Scheduler (5-minute trigger), date changes, cancellation.
6. Rovo agent, actions, skill, MCP.
7. Demo setup and reset scripts, golden-journey script, fresh-install test.
