# Last Day

**Others transfer what a leaver owns; Last Day does it by itself at the end of the actual last day, follows HR's date changes, and proves it.**

When someone leaves, the things other people depend on quietly break once their account is switched off: the filter behind the team's board, the project's default assignee, the runbook pages, the approval nobody else can give. Last Day finds them as soon as HR raises the offboarding request. It hands them over at 5:30 pm on the last working day, in the person's own time zone, and moves with the request when HR changes the date. It checks each change from the new owner's side and keeps the request open until nothing is left.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Atlassian Sans, Segoe UI, Helvetica Neue, Arial", "background": "#FFFFFF", "primaryColor": "#FFFFFF", "primaryTextColor": "#292A2E", "primaryBorderColor": "#1868DB", "secondaryColor": "#E9F2FE", "tertiaryColor": "#FFFFFF", "lineColor": "#292A2E", "textColor": "#292A2E", "edgeLabelBackground": "#FFFFFF", "clusterBkg": "#FFFFFF", "clusterBorder": "#DDDEE1", "titleColor": "#505258", "actorBkg": "#E9F2FE", "actorBorder": "#1868DB", "actorTextColor": "#292A2E", "actorLineColor": "#DDDEE1", "signalColor": "#292A2E", "signalTextColor": "#292A2E", "labelBoxBkgColor": "#E9F2FE", "labelBoxBorderColor": "#1868DB", "labelTextColor": "#292A2E", "loopTextColor": "#505258", "noteBkgColor": "#BAF3DB", "noteBorderColor": "#1F845A", "noteTextColor": "#292A2E", "sequenceNumberColor": "#FFFFFF", "transitionLabelColor": "#292A2E", "stateLabelColor": "#292A2E"}}}%%
flowchart TD
    A["HR raises an <b>Offboard an employee</b> request"] --> B["Last Day finds what the person owns<br/>and picks a new owner for each thing"]
    B --> C["A Jira admin checks the <b>Ownership handover</b> panel<br/>and clicks <b>Schedule handover</b>"]
    C --> D["Last working day, 5:30 pm<br/>in the person's own time zone"]
    E["HR moves the last day"] -.->|the schedule follows| D
    D --> F["Last Day checks again, hands everything over<br/>and verifies each change for the new owner"]
    F --> G["A receipt on the request;<br/>the admin ticks the checks for a person"]
    G --> H["The Done check lets the request close"]
    classDef person fill:#E9F2FE,stroke:#1868DB,color:#292A2E
    classDef app fill:#FFFFFF,stroke:#1868DB,color:#292A2E
    classDef done fill:#BAF3DB,stroke:#1F845A,color:#292A2E
    class A,C,E person
    class B,D,F,G app
    class H done
```

A Forge app for Jira Service Management, Jira and Confluence. Built for Codegeist 2026: Apps for Business Teams. It is also entered for three bonus prizes: MCP, Teamwork Graph and Agents (Rovo). The production build is eligible for Runs on Atlassian: it calls nothing outside Atlassian.

- **Judges:** install and try it with [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md) (about 10 minutes).
- **Using it, end to end:** [USAGE-E2E.md](USAGE-E2E.md): install, every screen in order, the Rovo agent, MCP, what runs by itself, reset, limits and troubleshooting.
- **Proof:** [submission/proof/](submission/proof/) has the production build walked by hand the way a judge will use it ([production-judge-path.md](submission/proof/production-judge-path.md)), real MCP calls, a real Rovo chat, a scheduled run and the fresh-install test, each with `forge logs` lines.

## Why

Offboarding requests in Jira Service Management cover accounts and laptops. Nobody owns the question "what does this person own that other people depend on?" So the damage shows up after the switch-off, one ticket at a time:

> "something breaks, team raises a request, we fix that one." ([r/jira, 2026](https://www.reddit.com/r/jira/comments/1uio1u3/how_do_you_handle_jira_cleanup_when_someone/))

> "Our project manager has left the company and the filter he created are not editable anymore." ([Atlassian Community, 2021](https://community.atlassian.com/forums/discussion/1844504/access-filter-and-boards-from-deleted-user))

When a project's default assignee has left, Jira stops creating work items: *"We couldn't create the work item. The default assignee does NOT have ASSIGNABLE permission"* ([Atlassian KB](https://support.atlassian.com/jira/kb/user-is-not-able-to-create-jira-issue-in-a-project-even-with-the-required-permission-to-create-ticket/)). On Atlassian's own public Jira, **22 of 56 projects** (Jira Cloud and Confluence Cloud among them) still name a deactivated account as project lead. There it is cosmetic; on a project whose default assignee is the lead, Jira stops creating work items. On MongoDB's, **472 open work items** sit with deactivated accounts. We measured both on 21 Dec 2026 ([method](research/GHOST-OWNERSHIP.md)).

Finding and transferring what someone owns already exists in many tools. What is missing is **who does the work, and when**. Today an admin finds out after something breaks. With Last Day, the work starts when HR files the request, runs at the end of the actual last day, follows date changes, and proves the result ([USER.md](USER.md), [research/COMPETITION.md](research/COMPETITION.md)).

## What it does

1. **HR raises the standard "Offboard an employee" request** (Atlassian's HR template), naming the person and their last working day. Nobody does anything new.
2. **A plan in seconds.** The **Ownership handover** panel on the request lists what the person owns that others depend on:
   - project and component leads, which also make them the default assignee;
   - the only admin of a project or a Confluence space;
   - shared filters (and the boards built on them) and shared dashboards;
   - Confluence pages they own;
   - requests waiting for their approval;
   - their laptops in Assets.

   Each thing gets a new owner, with the evidence shown: "Assigned 3 Payments Platform (LVG2) work items in the last 90 days (Teamwork Graph)", "Edited this page 2 times (Teamwork Graph contributor)", "Resolved 3 of the 4 Card payments work items", "Ryan's manager (on the request)".
3. **One click.** A Jira admin reviews the plan, changes any new owner, and clicks **Schedule handover**. It runs at 5:30 pm on the last working day, in the leaver's own time zone.
4. **The request can't close early.** Last Day adds a Done check to the workflow. "Mark as done" fails with a message naming what still belongs to the person.
5. **It follows HR.** If HR moves the last day, the schedule moves with it. If the request is canceled, the schedule is dropped.
6. **The run.** At the time (or on **Hand over now** for a sudden departure), Last Day checks that the approver is still a Jira admin. Then it checks the person again: anything made during the notice period joins the plan by the same rules. It hands each thing over and verifies it from the new owner's side (read-back, Jira's and Confluence's own permission checks, the component's real assignee, the approval's approvers). Then it posts a receipt on the request as an internal note.
7. **Done.** Things an app cannot do are left to a person as ticks: automation flows (Jira's Transfer User screen) and laptops to return. The last tick posts a closing note, and the Done check lets the request close.
8. **Agents.** In Rovo chat, or from any MCP client, a Jira admin can ask "Is it safe to switch off Ryan Lee?" or "What would break if Alana Grant left today?". The answers come from the same plans and a read-only check.

## Screens

<table>
<tr>
<td colspan="2"><img src="submission/screens/00-request.png" alt="An Offboard an employee request in Jira Service Management with the Ownership handover panel open"><br><sub><b>0.</b> The offboarding request with Last Day's <b>Ownership handover</b> panel open. Nothing changes until a Jira admin schedules it.</sub></td>
</tr>
<tr>
<td width="50%"><img src="submission/screens/01-plan.png" alt="The Ownership handover panel: progress steps, a map from Ryan Lee to each new owner, and Schedule handover"><br><sub><b>1.</b> The plan at a glance: the step it is on, who takes over how much, and one button.</sub></td>
<td width="50%"><img src="submission/screens/02-why.png" alt="A table of things, each with its new owner and the reason they were picked"><br><sub><b>2.</b> Each new owner comes with the evidence: the manager, the project's new lead, people who edited the page.</sub></td>
</tr>
<tr>
<td><img src="submission/screens/03-approve.png" alt="The Schedule the handover dialog listing who takes over what"><br><sub><b>3.</b> One approval: who gets what, and when it runs.</sub></td>
<td><img src="submission/screens/04-done-refused.png" alt="Jira's Transition failed flag with Last Day's message"><br><sub><b>4.</b> "Mark as done" is refused while anything still belongs to the person.</sub></td>
</tr>
<tr>
<td><img src="submission/screens/05-handed-over.png" alt="The panel after the run, each item handed over with a Verified line"><br><sub><b>5.</b> After the run: every change verified from the new owner's side.</sub></td>
<td><img src="submission/screens/06-receipt.png" alt="The handover receipt posted as an internal note"><br><sub><b>6.</b> The receipt, posted on the request as an internal note.</sub></td>
</tr>
<tr>
<td><img src="submission/screens/07-closing-note.png" alt="The closing note listing the ticked checks"><br><sub><b>7.</b> The last tick posts a closing note, and the request can close.</sub></td>
<td><img src="submission/screens/08-admin.png" alt="Last Day's admin page with the request types it watches and the Done check"><br><sub><b>8.</b> Setup is one admin page: watch a request type, add the Done check. Work items Last Day does not track close as usual.</sub></td>
</tr>
</table>

<table>
<tr>
<td width="33%"><img src="submission/screens/09-rovo-ryan.png" alt="Rovo chat with the Last Day agent: Ryan Lee is safe to deactivate"><br><sub><b>9.</b> In Rovo chat after the run: "Is it safe to switch off Ryan Lee?" (<a href="submission/proof/rovo-chat.md">transcript</a>)</sub></td>
<td width="33%"><img src="submission/screens/10-rovo-alana.png" alt="Rovo chat with the Last Day agent: Alana Grant owns at least 195 things"><br><sub><b>10.</b> "What would break if Alana Grant left today?" A read-only check across the site.</sub></td>
<td width="33%"><img src="submission/screens/11-rovo-mitch.png" alt="Rovo chat with the Last Day agent: not yet, 115 things still belong to Mitch Davis"><br><sub><b>11.</b> "Is it safe to deactivate Mitch Davis?" "Not yet", from his request (<a href="submission/proof/production-judge-path.md">production</a>).</sub></td>
</tr>
</table>

Screens 0–3 and 8 show production 2.10.0 (21 Dec 2026, request LVG-23). Screens 4 and 11 are from production 2.5.0 and 2.6.0 the same day. Screens 5–7, 9 and 10 are from the development build, so screen 5 shows the panel before its redesign: on the shared demo site, a run on production would also change another team's request, on which Ryan is an approver. The signed-in admin's name is replaced with "the admin", and other teams' projects are hidden. Before and after pictures of the redesign are in [submission/ui-upgrade](submission/ui-upgrade).

## How it works

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Atlassian Sans, Segoe UI, Helvetica Neue, Arial", "background": "#FFFFFF", "primaryColor": "#FFFFFF", "primaryTextColor": "#292A2E", "primaryBorderColor": "#1868DB", "secondaryColor": "#E9F2FE", "tertiaryColor": "#FFFFFF", "lineColor": "#292A2E", "textColor": "#292A2E", "edgeLabelBackground": "#FFFFFF", "clusterBkg": "#FFFFFF", "clusterBorder": "#DDDEE1", "titleColor": "#505258", "actorBkg": "#E9F2FE", "actorBorder": "#1868DB", "actorTextColor": "#292A2E", "actorLineColor": "#DDDEE1", "signalColor": "#292A2E", "signalTextColor": "#292A2E", "labelBoxBkgColor": "#E9F2FE", "labelBoxBorderColor": "#1868DB", "labelTextColor": "#292A2E", "loopTextColor": "#505258", "noteBkgColor": "#BAF3DB", "noteBorderColor": "#1F845A", "noteTextColor": "#292A2E", "sequenceNumberColor": "#FFFFFF", "transitionLabelColor": "#292A2E", "stateLabelColor": "#292A2E"}}}%%
flowchart LR
    subgraph people["People"]
        agent(["IT agent or identity job<br/>outside Atlassian"])
        admin(["Jira admin<br/><b>approves the handover</b>"])
        hr(["HR coordinator"])
    end

    subgraph see["Where they work: Jira Service Management, Rovo"]
        chat["Rovo chat, and the MCP endpoint<br/><i>rovo:agent, rovo:skill, rovo:mcp</i>"]
        panel["<b>Ownership handover</b> panel<br/><i>jira:issuePanel</i><br/>settings <i>jira:adminPage</i>"]
        req["<b>Offboard an employee</b> request<br/>receipt and closing note<br/>Done check<br/><i>jira:workflowValidator</i>"]
    end

    subgraph app["Last Day on Forge: Runs on Atlassian, no outside calls"]
        jobs["<b>Scan and run jobs</b><br/>triggers and a queue,<br/>a scheduler every 5 minutes,<br/>plans in Forge storage"]
        acts["<b>3 read actions</b><br/>check a person,<br/>list handovers, get one"]
    end

    subgraph data["Atlassian data it reads and changes"]
        jira["<b>Jira</b><br/>project and component leads, admins,<br/>filters, dashboards, boards, approvals"]
        conf["<b>Confluence</b><br/>page owners, space admins"]
        assets["<b>Assets</b><br/>People record, manager, laptops"]
        twg["<b>Teamwork Graph</b><br/>teams, members, page contributors"]
    end

    agent -->|"is it safe to switch<br/>this person off?"| chat
    admin -->|"Schedule handover,<br/>Hand over now, change an owner,<br/>tick checks"| panel
    hr -->|raises| req
    chat --> acts
    panel --> jobs
    req -->|"created, last day moved,<br/>canceled"| jobs
    acts -->|reads| jira
    jobs -->|"hands over, reads back,<br/>checks as the new owner"| jira & conf
    jobs -->|reads| assets & twg

    classDef person fill:#E9F2FE,stroke:#1868DB,color:#292A2E
    classDef approve fill:#E9F2FE,stroke:#1868DB,stroke-width:3px,color:#292A2E
    classDef surface fill:#FFFFFF,stroke:#44546F,color:#292A2E
    classDef forge fill:#CFE1FD,stroke:#1868DB,color:#292A2E
    classDef source fill:#FFFFFF,stroke:#DDDEE1,stroke-width:2px,color:#292A2E
    class hr,agent person
    class admin approve
    class req,panel,chat surface
    class jobs,acts forge
    class jira,conf,assets,twg source
    style people fill:#FFFFFF,stroke:#DDDEE1,color:#505258
    style see fill:#FFFFFF,stroke:#DDDEE1,color:#505258
    style app fill:#FFFFFF,stroke:#DDDEE1,color:#505258
    style data fill:#FFFFFF,stroke:#DDDEE1,color:#505258
```

| Part | Forge module | What it does |
|---|---|---|
| Intake | `trigger` on work item created, updated and deleted (the update trigger has a filter expression) | A new request in a request type Last Day watches queues a scan. A changed last day moves the schedule, a canceled request drops it, and a deleted one removes the plan. |
| Scan and run | `consumer` on a Forge queue | Scans run in the background (up to minutes on large sites). Runs are idempotent: done items are skipped and failed ones retried. |
| Scheduler | `scheduledTrigger` (every 5 minutes) | Queues every handover whose time has come. Verified to start a run on its own ([proof](submission/proof/scheduler.md)). |
| Panel | `jira:issuePanel` (UI Kit) with an `entityPropertyExists` display condition | It shows only on requests Last Day tracks. Jira admins get the plan and the actions. Other agents see the state, the date and the counts, not the item titles. |
| Done check | `jira:workflowValidator` (a Jira expression on the request's issue property) | Blocks "Mark as done" with a message that names what is left. The admin page adds it to the workflow with Jira's workflows API. |
| Settings | `jira:adminPage` | Choose which offboarding request types to watch, add the Done check, and set the run time. |
| Agents | `rovo:agent`, `rovo:skill`, 3 `action`s, `rovo:mcp` | Read-only: check a person, list handovers, get a handover. Only Jira admins get answers. |
| Storage | Forge KVS, plus an issue property on the request | Plans, schedule and history. The issue property drives the panel's display condition and the Done check. |

### What it finds, hands over and verifies

| Thing | Found with | Handed over with | Verified with | Evidence for the new owner, in order |
|---|---|---|---|---|
| Project lead (default assignee) | project search with leads | `PUT /project/{key}` lead | read-back, and the assignable permission for the new lead | another admin of the project, who is assigned the most work there or a team linked to it (both Teamwork Graph), then the manager |
| Component lead (default assignee) | components of every project | `PUT /component/{id}` | the component's real assignee is the new lead | who resolved most of its work items in the last 90 days, then the project's new lead, then the manager |
| Only project admin | bulk permission check, then role actors | add to the Administrators role | Jira's permission check for the new admin | the project's new lead, then the manager |
| Shared filter (and its boards) | filter search by owner, boards by filter | `PUT /filter/{id}/owner` | owner read-back; the board still uses it | the new lead of the project it is shared with, then the manager |
| Shared dashboard | dashboard search by owner | bulk edit `changeOwner` | owner read-back | the new lead of the project it is shared with, then the manager |
| Confluence page | CQL `owner = "<accountId>"` | v2 page update `ownerId` | Confluence's content permission check (update) | its most frequent other editor (Teamwork Graph), then the space's new admin, then the manager |
| Only space admin | space role assignments | space role assignment (Admin) | role read-back | whoever edited their pages in that space, or a team linked to the space (Teamwork Graph), then the manager |
| Request waiting for their approval | JQL on the Approvers field | edit the Approvers field | the approval now waits for the new approver | the manager (never the person who raised the request) |
| Automation flows | apps cannot list them | a person: Global automation > Transfer User | ticked by a person | |
| Laptops | Assets AQL on the person's People record | a person collects them | ticked by a person | |

A choice made by a person always wins. Private filters and dashboards that nobody else uses are left as they are.

### The panel's states

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Atlassian Sans, Segoe UI, Helvetica Neue, Arial", "background": "#FFFFFF", "primaryColor": "#FFFFFF", "primaryTextColor": "#292A2E", "primaryBorderColor": "#1868DB", "secondaryColor": "#E9F2FE", "tertiaryColor": "#FFFFFF", "lineColor": "#292A2E", "textColor": "#292A2E", "edgeLabelBackground": "#FFFFFF", "clusterBkg": "#FFFFFF", "clusterBorder": "#DDDEE1", "titleColor": "#505258", "actorBkg": "#E9F2FE", "actorBorder": "#1868DB", "actorTextColor": "#292A2E", "actorLineColor": "#DDDEE1", "signalColor": "#292A2E", "signalTextColor": "#292A2E", "labelBoxBkgColor": "#E9F2FE", "labelBoxBorderColor": "#1868DB", "labelTextColor": "#292A2E", "loopTextColor": "#505258", "noteBkgColor": "#BAF3DB", "noteBorderColor": "#1F845A", "noteTextColor": "#292A2E", "sequenceNumberColor": "#FFFFFF", "transitionLabelColor": "#292A2E", "stateLabelColor": "#292A2E"}}}%%
stateDiagram-v2
    direction LR
    [*] --> Preparing: request raised
    Preparing --> Ready: plan made
    Preparing --> WhoIsLeaving: no clear match
    WhoIsLeaving --> Preparing: admin chooses the person
    Ready --> Scheduled: Schedule handover
    Scheduled --> Ready: Cancel schedule
    Scheduled --> Scheduled: HR moves the last day
    Scheduled --> HandingOver: 5:30 pm on the last day, or Hand over now
    HandingOver --> HandedOver: every change verified
    HandingOver --> NeedsAttention: a change failed
    NeedsAttention --> HandingOver: Try again
    HandedOver --> Done: the last check for a person is ticked
    Ready --> Canceled: request canceled
    Scheduled --> Canceled: request canceled
    Done --> [*]
    Canceled --> [*]
    WhoIsLeaving: Who is leaving?
    Ready: Ready to schedule
    HandingOver: Handing over
    HandedOver: Handed over
    NeedsAttention: Needs attention
```

### The run

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Atlassian Sans, Segoe UI, Helvetica Neue, Arial", "background": "#FFFFFF", "primaryColor": "#FFFFFF", "primaryTextColor": "#292A2E", "primaryBorderColor": "#1868DB", "secondaryColor": "#E9F2FE", "tertiaryColor": "#FFFFFF", "lineColor": "#292A2E", "textColor": "#292A2E", "edgeLabelBackground": "#FFFFFF", "clusterBkg": "#FFFFFF", "clusterBorder": "#DDDEE1", "titleColor": "#505258", "actorBkg": "#E9F2FE", "actorBorder": "#1868DB", "actorTextColor": "#292A2E", "actorLineColor": "#DDDEE1", "signalColor": "#292A2E", "signalTextColor": "#292A2E", "labelBoxBkgColor": "#E9F2FE", "labelBoxBorderColor": "#1868DB", "labelTextColor": "#292A2E", "loopTextColor": "#505258", "noteBkgColor": "#BAF3DB", "noteBorderColor": "#1F845A", "noteTextColor": "#292A2E", "sequenceNumberColor": "#FFFFFF", "transitionLabelColor": "#292A2E", "stateLabelColor": "#292A2E"}}}%%
sequenceDiagram
    autonumber
    participant S as Scheduler (every 5 min)
    participant J as Last Day job
    participant A as Jira, Confluence, Teamwork Graph
    participant R as The request
    S->>J: Ryan's handover is due (Wed 23 Dec, 5:30 pm New York)
    J->>A: Is the approver still a Jira admin?
    J->>A: Check Ryan again
    A-->>J: 1 new thing: the dashboard he made yesterday
    loop each thing in the plan
        J->>A: Change the owner, lead or admin
        J->>A: Read it back, check it as the new owner
    end
    J->>R: Receipt as an internal note, plan on the request
    Note over J,R: The Done check passes once the checks for a person are ticked
```

### Rules it keeps

- Nothing changes until a Jira admin clicks **Schedule handover** or **Hand over now**. The plan shows every change first, with the reason for each new owner, and any owner can be changed.
- Only Jira admins can schedule, run, change owners, tick checks, or ask the agent what a person owns. This is checked on the server for every call, and the approver is checked again when the run starts.
- Changes run as the app, not as a person. Every change is read back and verified. The receipt keeps the previous owner of everything.
- Things created during the notice period are found by a check just before the run.
- Nothing leaves Atlassian. The production manifest has no outside egress and no web trigger, so it is eligible for Runs on Atlassian.

### Bonus: Teamwork Graph

Last Day reads Atlassian's Teamwork Graph, through Forge's Teamwork Graph API, to decide who takes over. Every row on the panel shows the reason. In Ryan Lee's plan on production, the graph picks 4 of the 11 new owners directly, and 5 more follow those picks. Last Day only reads the graph; it adds nothing to it.

| Question | Teamwork Graph query | What it decided for Ryan Lee |
|---|---|---|
| Who works in this project now? | `atlassianUserAssignedJiraWorkItems`, for the five people who resolved the most work there, counting the items updated in the last 90 days | Cassi Owens becomes project lead: "Assigned 3 Payments Platform (LVG2) work items in the last 90 days (Teamwork Graph)". The project's admin role, two filters and a dashboard go with it. |
| Who else edits this page? | `confluencePageContributors` | Cassi gets the Card payments runbook, Kevin Campbell gets Refunds escalation: "Edited this page 2 times (Teamwork Graph contributor)". |
| Which team is linked to this project or space? | `atlassianTeamsBySpace`, `atlassianTeamMembers` | Kevin becomes the admin of the runbooks space, and gets the on-call handbook too: "In the Payments on-call team, linked to the Payments runbooks (LVG) space (Teamwork Graph)". |

Before the first query, the five project things went to Ryan's manager, for want of anything better. The graph answers for a person, so Last Day reads it as the Jira admin who turned it on, and that admin's permissions apply. When it has nothing, Last Day uses page history and Jira activity, then the manager, and says so. Each scan logs its reads: on production 2.17.0, 10 reads, all answered ([proof](submission/proof/teamwork-graph.md)).

### Also works with

- **MCP.** The three read-only tools, `check-person`, `list-handovers` and `get-handover`, are served from `https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8` to agents outside Atlassian. The job they are built for: an identity provider's deprovisioning step asks `check-person` before it switches an account off, and gets `safeToDeactivate: false` with the list of what still belongs to the person, or `true` once the handover is done. The skill [`offboarding-readiness`](app/skills/offboarding-readiness/SKILL.md) (MIT) tells any agent how to call them and how to answer. Called on the production build: [submission/proof/production-judge-path.md](submission/proof/production-judge-path.md) (earlier development-build calls: [mcp-tools.md](submission/proof/mcp-tools.md)).
- **Agents.** The Rovo agent **Last Day** uses the same three tools as actions to answer "Is it safe to switch off this person?", "What would break if this person left today?" and "Which handovers are due this week?" ([transcript](submission/proof/rovo-chat.md)).

## Develop

Requirements: Node 24 (`mise install` uses [mise.toml](mise.toml)), the Forge CLI 12 or later (`npm install -g @forge/cli`, then `forge login`), and an Atlassian Cloud site with Jira Service Management, Confluence and Assets.

```bash
cd app
npm ci
npm test                      # 35 unit tests (plan, schedule, receipt, screens)
forge register                # only if you fork it: gives the app your own id
forge deploy -e development
forge install -e development -p jira --site <your-site>.atlassian.net
forge install -e development -p confluence --site <your-site>.atlassian.net
```

Then open Jira settings > Apps > **Last Day**, turn on an "Offboard an employee" request type and click **Add Done check** (details: [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md)).

Development-only settings (`forge variables set -e development ...`):

| Variable | Use |
|---|---|
| `LD_DEMO_SCOPE` | Limits what the app may change, for example `jira:LVG,LVG2;confluence:LVG`. On the shared demo site it keeps Last Day inside its own projects and space ([DECISIONS 15](DECISIONS.md)). |
| `LD_DEMO_PROTECT` | Account ids that must never be planned as leavers (the shared admin account). |
| `LD_HARNESS_KEY` (encrypted) | The key for the development harness web trigger that the scripts below call. |

**Production:** `scripts/deploy_prod.sh` builds a manifest without the development harness web trigger and the test-only user-event recorder, lints it, deploys it and runs `forge eligibility` (Runs on Atlassian: eligible). The scopes keep `allowImpersonation` because scans read the Teamwork Graph as the Jira admin who set Last Day up (the graph answers for a user, not for an app). Every change is made as the app.

### Scripts (development environment, demo site)

The scripts call your site with an Atlassian API token. Put `FORGE_EMAIL`, `FORGE_API_TOKEN` and `FORGE_TEST_SITE` (the site's host name) in an env file outside the repo, and set `LAST_DAY_ENV` to its path. They also read `.secrets/` (git-ignored): `personas.tsv` (each demo persona's name and account id, tab-separated), and for the development harness `harness.key` (the value of `LD_HARNESS_KEY`) and `url-dev-harness` (from `forge webtrigger create`). `scripts/harness.sh` fills in `me-account-id`.

| Script | What it does |
|---|---|
| `scripts/demo_setup.py` | Creates the synthetic demo objects that Ryan Lee owns in LVG2 and the LVG space ([DATA.md](DATA.md) §5). Safe to run again. |
| `scripts/golden_journey.py all` | The whole journey against the live site: intake, plan, schedule, Done blocked, date moved, a dashboard made during the notice period, run, verify, ticks, Done. |
| `scripts/edge_cases.py unknown`, `clock` | An unknown person chosen by the admin, then canceled. A handover started by the 5-minute scheduler on its own. |
| `scripts/demo_reset.py` | Puts the demo back to the moment before the journey. |
| `scripts/remove_done_check.py` | Takes the Done check off LVG's workflow, for the fresh-install test. |
| `scripts/deploy_prod.sh` | The production deploy described above. |

## Tested

- **Unit tests:** 25, for the engine (`npm test`), including a re-check that must not change an owner the admin already approved, and a list that stopped at its limit keeping the request open.
- **Production judge path** (21 Dec 2026, builds 2.3.0 to 2.6.0): installed in place of the development build, then walked by hand as the judge guide says: admin page, a request for Mitch Davis, the plan, the Schedule dialog, "Mark as done" refused, a request Last Day does not track closing as usual, the MCP tools under their production names and a Rovo question ([proof](submission/proof/production-judge-path.md)).
- **Fresh install** (21 Dec 2026): uninstalled, reinstalled, set up from the admin page in the browser, then the golden journey. It finished in 2 min 21 s with 12 things handed over and verified, and no errors in `forge logs` ([proof](submission/proof/fresh-install.md)).
- **Edge cases:** an unknown person, a canceled request, a scheduled run started by the scheduler on its own, and capped counts on a large scan.
- **Real UI:** every panel state and dialog was checked in the real Jira, including the "Transition failed" flag from the Done check ([screens](#screens)).
- `forge lint`: no issues. `forge eligibility` (production): eligible for Runs on Atlassian.

## Limits

- **Automation flows** can't be seen by Forge apps (the Automation API refuses them). Last Day says so and links to Jira's Global automation page, where an admin uses Transfer User. A person ticks it off.
- **Filter e-mail subscriptions** and **board administrators** have no public API. The filter's row tells the new owner to subscribe again.
- **Open work items** are not reassigned. That is a team decision, not an ownership fix.
- **Atlassian Home goals and projects** returned nothing from the Teamwork Graph on the demo site, so they are not covered.
- **Very large owners:** each run takes up to 100 pages, filters or dashboards of a kind. The panel says so, the request stays open, and **Hand over now** takes the next ones.
- **Departures nobody announced** are not detected yet. That would need deactivating real accounts on a shared site.

## Repository

```
app/                 the Forge app
  manifest.yml       modules and scopes
  src/engine/        pure logic, unit-tested: plan, evidence ranking, schedule, receipt
  src/backend/       scanner, executors, triggers, queue, panel and admin resolvers, Rovo actions
  src/frontend/      UI Kit: the panel, the admin page and the first-run tour
  src/map/           the handover map, shown with UI Kit's Frame (npm run build:map)
  prompts/, skills/  the Rovo agent's prompt and the offboarding-readiness skill
  test/              unit tests
scripts/             demo setup and reset, golden journey, edge cases, production deploy
research/            evidence: practitioner quotes, our measurement, competition, API findings
submission/          judge install, Devpost text, demo script, diagrams, proof
USER.md, DATA.md, JUDGING-PLAN.md, SPEC.md, DECISIONS.md   how the product was decided
```

## Data

Last Day works only on the customer's own Atlassian data. The evidence behind it (practitioner quotes with links, our measurement of public trackers) and the synthetic demo objects are described, with their licences and terms, in [DATA.md](DATA.md).

## AI assistance

We built Last Day with AI coding agents (Claude Code) that the entrant directed and reviewed: the research scripts, the code, the tests, the documents and the diagrams. The app itself calls no AI model; the Rovo agent runs on Atlassian's own models. No pre-existing project code was used. The libraries are the Forge SDKs and React. Development started on 20 Dec 2026, 23:35 UTC (see the commit history).

## License

MIT ([LICENSE](LICENSE)), including the `offboarding-readiness` skill.
