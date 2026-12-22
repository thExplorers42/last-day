# Using Last Day, end to end

This guide follows Last Day the way a real team meets it: install and setup, the offboarding request, the plan, the schedule, the run, the receipt and the close. Then it covers the Rovo agent, the MCP tools, what runs without anyone clicking, how to reset, the limits, and what to do when something looks wrong.

**What was checked where.** Steps marked **(production)** were done on the production build, the one judges install, on the Codegeist demo site on 21 Dec 2026 (times UTC); the `forge logs` lines are in [section 10](#10-production-record) and in [submission/proof/production-judge-path.md](submission/proof/production-judge-path.md). Steps marked **(development build)** were checked only there; it runs the same code ([final-journey.md](submission/proof/final-journey.md), [scheduler.md](submission/proof/scheduler.md)).

**Checked again on 22 Dec, production 2.17.0 to 2.20.0.** The whole journey, including the run, the ticks and the close, was done on production with the demo limit on (requests LVG-28 to LVG-31). The labels, the pictures and the plan in section 3.3 are from that check. Times and MCP output quoted elsewhere are from LVG-20 on 21 Dec, when the plan still gave the project to Ryan's manager.

> **One thing to know about the demo site.** Seven apps share it, and every demo persona except Alana Grant, Mitch Davis and Ada Isadora is also an approver on ITO-9618, a demo request in another project. A run on production would have changed it. So for this check, production carried the same limit the development build always has (`LD_DEMO_SCOPE`: only the projects LVG and LVG2 and the Confluence space LVG). The code was the same. We stopped before the run itself (out of time), removed the limit, and redeployed production without it (2.8.0). On your own site there is no such limit.

## 1. Who uses it, and what for

- **HR** raises the usual "Offboard an employee" request. **A Jira admin** (usually IT) checks the plan Last Day puts on that request and schedules it. **IT staff, Rovo and identity tools** ask Last Day whether an account is safe to switch off.
- It gives everything a leaver owns that other people depend on a checked new owner, at the end of their last working day, and keeps the request from closing until nothing is left.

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

## 2. Install and set up

### What you need

| | Needed for |
|---|---|
| An Atlassian Cloud site with **Jira Service Management** | Required: the request, the panel and the Done check. |
| **Rovo** on that site | The Rovo agent. A Forge demo site (`forge site provision`) has Rovo, Confluence, Assets and Atlassian's demo data. A free Cloud developer site has no Rovo. |
| **Confluence** (optional) | Handing over page owners and space admin roles. Without it those are skipped. |
| **Assets** (optional) | The person's People record: their manager, and laptops to collect. |
| A **site admin** | Installing the app and switching on the MCP tools. |
| A **Jira admin** (the global "Administer Jira" permission) | Everything else: the admin page, the panel's actions, and answers from the agent and the MCP tools. |

### Install (the judge path)

1. Open the installation link. It is on the Devpost page and in [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md) ([Install Last Day (production)](https://developer.atlassian.com/console/install/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8?signature=AYABeEfLZDOw%2FoiY2YXVGYEq4isAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAABKm%2FlZl4ugtRenD4mshixP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLMsNjWEv6LPXad%2BdPfSKDhTte3YgiT8BEb%2BtvSUCMyhymQWDEl70XSo6SEqu8zKsCK1Ej4cw16s8lmLODPuIrNC6U%3D&product=jira&product=confluence)).
2. Choose your site, review the permissions and install. Keep **Confluence** selected if the screen offers it. If you installed into Jira only, open the link again and add Confluence.

Developers can install from source instead: `forge deploy` and `forge install`, as in the [README](README.md#develop).

### What Last Day sets up by itself

Nothing on your site changes at install. Last Day creates no project, field, request type, workflow or automation rule. It does only this, and only when a Jira admin asks:

- **The admin page lists your offboarding request types.** It looks in every service project for request types whose names mean someone is leaving ("offboard", "leaver", "leaving", "departure", "termination", "separation", "exit", but not "onboard", "interview" or "survey").
- **Watch** saves the request type, and records the Jira admin who turned it on. Background jobs read the Teamwork Graph as that admin, because the graph answers for a person, not for an app.
- **Add Done check** adds Last Day's check to that request type's workflow, on the transitions into a done status that is not "canceled", "declined" or similar. Jira validates the change before it is saved.
- **On each tracked request** Last Day keeps a plan in Forge storage, and sets one issue property, `lastday.handover`. The panel only shows where that property exists, and the Done check reads it.

### Turn it on (1 minute)

In Jira, open **Settings (gear) > Apps**, and under **Apps** in the left menu choose **Last Day**.

![Last Day's admin page on production: two offboarding request types; Watch is on for "Offboard an employee" in People Ops (LVG) and its Done check is On](submission/screens/08-admin.png)

1. On the **Settings** tab, under **Offboarding requests**, turn on **Watch** for your offboarding request type.
2. Click **Add Done check**. The column then says **On**.
3. Optional: under **Run time**, change the time (default **17:30**) and click **Save**. It is the time on the person's last working day, in their own time zone from their Atlassian profile.

The **Done check** column can say:

| It says | Meaning | What you can do |
|---|---|---|
| **On** | The check is on every transition into Done. | **Remove** |
| **Off** | Watched, but the check is not in the workflow yet. | **Add Done check** |
| **Broken** | A check left by an earlier install of Last Day. Jira refuses those transitions until it is fixed. | **Repair** or **Remove** |
| **No done step** | The workflow has no transition into a done status. | Nothing to add. |
| – | The request type is not watched. | Turn on **Watch**. |

Turning **Watch** off also takes the Done check off, unless another watched request type uses the same workflow. **Before you uninstall Last Day, click Remove**: Jira keeps an app's check in the workflow after the app is gone, and then refuses "Mark as done".

### Switch on the MCP tools (one step, site admin)

In **admin.atlassian.com > Apps > Sites > (your site) > Connected apps > Last Day > View app details**, find **Expose tools to MCP-compatible apps** and click **Enable tools**, then **Enable**. A reinstall turns this off again. Section 5 has the endpoint and the tools.

## 3. Every screen, in the order you meet it

The example is a request for **Ryan Lee**, an engineering manager in New York whose manager is Mitch Davis. On production it was LVG-20, raised at 16:15:31.

### 3.1 HR raises the request (production)

HR raises **Offboard an employee** (the Human Resources template's request type) from the help center or the agent view. The form asks for the employee's name, last working day, resignation date, location, employment type, job title and manager, "What software or hardware does the employee have?" and an optional resignation letter.

Last Day reads three things from it:

| Field | Used for |
|---|---|
| Employee's name (the summary) | Who is leaving. It must match exactly one active Atlassian account. A person field such as "Employee" or an Assets field such as "Leaving Employee" is used first when the form has one. |
| Last working day | When the handover runs: 5:30 pm that day in the person's time zone. |
| Employee's manager | The new owner when nothing better is known. Without it, Assets' People record can give the manager. |

LVG-20 was raised through JSM's request API, the call the portal form makes, on behalf of Alana Grant (HR). `forge logs` shows the plan was ready 16 seconds later: `request LVG-20: watched (Offboard an employee); planning` at 16:15:34, then `scan 67051: ready, 14 items` at 16:15:47. Nothing else changes on the request: Last Day adds one issue property and, later, internal notes.

### 3.2 Open the Ownership handover panel (production)

A Jira admin opens the request. Under the title is a row of app buttons; Last Day's is the blue calendar, **Ownership handover**. Click it once. To keep it open on every request, use the panel's **•••** menu and choose **Show for all work items** (the menu also has **Collapse** and **Remove**). The button appears only on requests Last Day tracks.

### 3.3 Read the plan (production)

![The Ownership handover panel on production: progress steps, the handover map, Schedule handover and the list of new owners](submission/usage/20-ready.png)

From top to bottom, the panel shows the status and time, the step the request is on, the **handover map** (who takes over how many things), one main button, and three tabs. The first visit opens a short tour; **Take the tour** replays it.

The status line says:

> **Ready to schedule.** Runs Wed 23 Dec at 5:30 pm New York time once scheduled.

On LVG-28 the plan was:

| New owner | Kind | Thing | Why it matters | Why this person |
|---|---|---|---|---|
| Cassi Owens | Project lead | Payments Platform (LVG2) | New work items in LVG2 are assigned to Ryan by default. | Assigned 3 Payments Platform (LVG2) work items in the last 90 days (Teamwork Graph) |
| | Only project admin | Payments Platform (LVG2) | Without Ryan, only Jira admins can change its settings. | Takes over Payments Platform (LVG2) |
| | Filter | Filter for LVG2 board | Drives the LVG2 board; shared with the LVG2 project. | Takes over Payments Platform (LVG2) |
| | Filter | Payments triage | Shared with the LVG2 project. | Takes over Payments Platform (LVG2) |
| | Dashboard | Payments health | Shared with the LVG2 project. | Takes over Payments Platform (LVG2) |
| | Component lead | Card payments | New Card payments work items go to Ryan automatically. | Resolved 3 of the 4 Card payments work items closed in the last 90 days |
| | Page | Card payments runbook | Page owner; 1 other person edited it. | Edited this page 2 times (Teamwork Graph contributor) |
| Kevin Campbell | Only space admin | Payments runbooks (LVG) | Without Ryan, only site admins can change its permissions. | In the Payments on-call team, linked to the Payments runbooks (LVG) space (Teamwork Graph) |
| | Page | Payments on-call handbook | Page owner in the space. | Takes over the Payments runbooks (LVG) space |
| | Page | Refunds escalation | Page owner; 1 other person edited it. | Edited this page 2 times (Teamwork Graph contributor) |
| Mitch Davis | Waiting for their approval | LVG-3 Promotion: Cassi Owens | Waiting for Ryan's approval. The request cannot move on until someone decides. | Ryan's manager (on the request) |

The **Manual checks** tab holds what Last Day cannot do: **Automation flows** ("Apps cannot see automation flows. In Jira admin settings > System > Global automation, filter Owned by Ryan Lee, then choose ••• > Transfer User", with an **Open automation** link) and the two laptops Assets lists for Ryan, each with **Open in Assets**. The **Activity** tab shows who is leaving, their manager, how Last Day found them, and every step with its time.

If a row has no usable new owner it says **Needs a new owner** with a **Choose** button, and the main button is **Choose new owner** until every row has one. That is what production showed before the demo limit, when Ryan's plan also held ITO-9618, another team's request raised by his manager.


### 3.4 Change a new owner (production: the dialog; the save was not checked on production)

Click **Change** on a row. The dialog **New owner for (thing)** says why it matters and shows who is **Selected** with the reason, then the **Suggested** people, each with **Select**, and **Someone else** (a people picker) with **Save**. On LVG-20, the space admin row had Kevin Campbell selected ("Edited 1 of Ryan's 3 pages in this space") and suggested Cassi Owens for the same reason. The Card payments row offered no one else, only the picker. We opened both and clicked **Cancel**. Saving a choice was checked on the development build: the row then says "Chosen by (the admin)", and a person's choice always wins over the evidence.

### 3.5 Schedule the handover (production)

Click **Schedule handover**. The dialog shows when it runs and how much goes to each new owner:

![The Schedule handover dialog on production: the time, and how many things go to each new owner](submission/usage/22-schedule-dialog.png)

Click **Schedule** in the dialog (16:39:35). The panel says **Scheduled**, "Runs Wed 23 Dec at 5:30 pm New York time, scheduled by you." and Activity gains "Scheduled by you for Wed 23 Dec at 5:30 pm New York time".

![The panel on production after scheduling: Scheduled, with Hand over now, Cancel schedule and Check again](submission/usage/23-scheduled.png)

The other buttons, each clicked on production between 16:39 and 16:41:

- **Hand over now** opens **Hand over now** with the same list. We clicked **Cancel**.
- **Cancel schedule** puts it back to **Ready to schedule**. Activity: "Schedule canceled by you".
- **Check again** scans again. Activity: "Checked again: nothing new". Anything new would be marked **New**.
- We then scheduled it again (16:40:41).

### 3.6 Until it runs, the request cannot close (production)

"Mark as done" on LVG-20 was refused with Last Day's message, HTTP 400 through the API. In the browser, Jira shows it in a **Transition failed** flag ([04-done-refused.png](submission/screens/04-done-refused.png), production, LVG-29 on 22 Dec). Before scheduling (16:32:12):

> Ryan Lee's handover has not run yet: 11 things still belong to Ryan (project lead of Payments Platform (LVG2), component Card payments, approval on LVG-3 Promotion: Cassi Owens and 8 more). Schedule it in the Ownership handover panel. Still to tick: automation flows, return of LAP-08-APP-8889 (laptop) and return of LAP-09-APP-2813 (laptop).

After scheduling (16:43:32), the same with "It runs Wed 23 Dec at 5:30 pm New York time." in place of "Schedule it…". **Mark as canceled** is never blocked.

### 3.7 HR moves the last day, and the schedule follows (production)

At 16:44:19 the last working day was changed to 24 Dec. Three seconds later `forge logs` showed `request LVG-20: last working day is now 2026-12-24`, and the panel said "Runs Thu 24 Dec at 5:30 pm New York time":


If the day is removed, the schedule is dropped. If the new day has already passed, the handover runs within 5 minutes.

### 3.8 The run, the receipt, the checks and the close (production, 22 Dec)

On LVG-28 we clicked **Hand over now** at 00:31:14, and all 11 things were handed over and verified by 00:31:40. The timed run at 5:30 pm was checked on the development build.

1. **The run.** At 5:30 pm on the last day the 5-minute scheduler queues it ([scheduler.md](submission/proof/scheduler.md)). Last Day checks that the scheduler is still a Jira admin, checks again what the person owns, hands each thing over as the app, and reads each change back from the new owner's side. The panel says **Handed over**, and each row says what was verified ([05-handed-over.png](submission/screens/05-handed-over.png)).
2. **The receipt**, an internal note on the request: "Ownership handover for Ryan Lee: 11 things handed over and checked.", with the previous owner of everything ([06-receipt.png](submission/screens/06-receipt.png)).
3. **The checks for a person.** A Jira admin or IT moves the automation flows with Transfer User and collects the laptops, then ticks each one. The last tick posts a closing note, "Ownership handover for Ryan Lee is complete.", and the panel says **Done** ([07-closing-note.png](submission/screens/07-closing-note.png), the panel).
4. **Close the request.** "Mark as done" now passes the Done check (00:32:24). A new Card payments bug made after the run went to Cassi Owens on its own.

What changes in Jira and Confluence: the LVG2 project lead and the Card payments component lead (and so the default assignees), the LVG2 Administrators role, the owners of the two filters and the dashboard, the Approvers on LVG-3, the LVG space's Admin role and the three page owners. Nothing else.

### 3.9 When Last Day cannot tell who is leaving (production)

At 16:24:06 we raised LVG-21 for "Jordan Example", a name no account has. The scan logged `unknown-person, 0 items`, and `get-handover` said **Who is leaving?** with "Last Day does not know who is leaving yet. Choose the person in the Ownership handover panel." The Done check blocks with the same words. In the panel, a Jira admin clicks **Select** next to a close match, or picks anyone under **Who is leaving?** and clicks **Start handover**; Last Day then plans for that person. (The panel's screen for this state was not taken on production.)

## 4. The Rovo agent

Open **Ask Rovo** (top bar), choose the agent **Last Day**, and ask. Its starters are "Is it safe to deactivate Mitch Davis?", "What would break if Alana Grant left today?" and "Which handovers are coming up?".

| Prompt | What it does | Checked |
|---|---|---|
| Is it safe to deactivate Mitch Davis? | `check-person`: "Not yet: … 115 things still belong to him", grouped by new owner, with the checks for a person | production, 11:51 ([11-rovo-mitch.png](submission/screens/11-rovo-mitch.png), [transcript](submission/proof/production-judge-path.md#8-one-question-to-the-rovo-agent)) |
| Is it safe to switch off Ryan Lee? (before the run) | `check-person`: "Not yet", 11 things grouped by new owner, and the checks for a person | production, 22 Dec ([09-rovo-ryan.png](submission/screens/09-rovo-ryan.png)) |
| What would break if Alana Grant left today? | `check-person` with no request: a read-only scan, counted by kind | development build ([10-rovo-alana.png](submission/screens/10-rovo-alana.png)) |
| What is the status of LVG-20? | `get-handover` | through MCP on production (section 5) |

It can only read: the three actions are `GET` actions, so Rovo never asks for a confirmation and the agent never changes anything. Every change goes through the panel, where a Jira admin confirms **Schedule** or **Hand over** in a dialog that lists each change. The agent answers Jira admins only; anyone else gets "Only Jira admins can ask Last Day what a person owns." It can miscount a long list (it said 101 pages where the plan had 100); the panel, the Done check and the MCP tools give exact numbers.

## 5. MCP

- **Endpoint:** `https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8` (Streamable HTTP; the client signs in with OAuth and the user accepts Atlassian's consent screen). Switch the tools on first (section 2).
- **Tools (production names):** `check-person {"person": "Ryan Lee"}`, `list-handovers {"filter": "upcoming" | "needs attention" | "done" | "canceled" | a name | a key}` (optional), `get-handover {"request": "LVG-20"}`. All read-only; Jira admins only.
- **Checked with** a small client on the official MCP TypeScript SDK (`apps/tools/mcp-client`).

Example, on production at 16:32:23, `check-person {"person": "Ryan Lee"}` (shortened):

```json
{
 "answer": "From the offboarding request Last Day is tracking.",
 "request": "LVG-20", "person": "Ryan Lee", "status": "Ready to schedule",
 "lastWorkingDay": "Wed 23 Dec", "safeToDeactivate": false,
 "stillOpen": "Ryan Lee's handover has not run yet: 11 things still belong to Ryan (project lead of Payments Platform (LVG2), component Card payments, approval on LVG-3 Promotion: Cassi Owens and 8 more). Schedule it in the Ownership handover panel. Still to tick: …",
 "planned": [
  {"newOwner": "Mitch Davis", "things": ["Project lead: Payments Platform (LVG2) (Ryan's manager (on the request))", "…5 more"]},
  {"newOwner": "Kevin Campbell", "things": ["Only space admin: Payments runbooks (LVG) (Edited 1 of Ryan's 3 pages in this space)", "…2 more"]},
  {"newOwner": "Cassi Owens", "things": ["Component lead: Card payments (Resolved 3 of the 4 Card payments work items closed in the last 90 days)", "…1 more"]}
 ],
 "checksForAPerson": ["Automation flows (moved with Jira's Transfer User): not ticked yet. …", "Return LAP-08-APP-8889 (laptop): not ticked yet. …", "Return LAP-09-APP-2813 (laptop): not ticked yet. …"],
 "counts": {"total": 14, "handedOver": 0, "open": 14}
}
```

`list-handovers {}` at 16:32:15 returned LVG-21 ("not known yet", Who is leaving?, Wed 30 Dec) and LVG-20 (Ryan Lee, Ready to schedule, Wed 23 Dec, 14 of 14 open). An identity tool would call `check-person` before switching an account off, and go ahead only when `safeToDeactivate` is `true` (after the run and the ticks; checked on the development build).

## 6. What runs without anyone clicking

| What | Forge module | When | What it does | Checked |
|---|---|---|---|---|
| Request raised | `trigger`, work item created | A request is created | If its project and request type are watched: makes the plan, sets the issue property, queues a scan. | production (16:15:34, 16:24:07) |
| Request changed | `trigger`, work item updated, with the filter `event.runtime.issue.properties['lastday.handover'].v == 1` | A tracked request changes | Last day changed: the schedule moves. Canceled or declined: nothing will run. Reopened: back to ready. Person changed: scan again. | production: statuses (16:16), last day (16:44:22) |
| Request deleted | `trigger`, work item deleted | A tracked request is deleted | Removes the plan and its schedule. | production (16:55, our two test requests) |
| Scheduler | `scheduledTrigger`, every 5 minutes | Always | Queues each handover whose time has come. | development build ([scheduler.md](submission/proof/scheduler.md)) |
| Jobs | `consumer` on the `lastday-jobs` queue (up to 900 s) | When a scan or run is queued | Scans and runs in the background. | production (scans) |
| Done check | `jira:workflowValidator` | Every transition into Done where it was added | Passes when nothing is open, or when Last Day does not track the request. | production (refused at 16:32 and 16:43; an untracked request closed at 11:19) |

**ignoreSelf.** None of Last Day's triggers sets `ignoreSelf`, so no event is dropped because the app caused it. Nothing Last Day must react to is made by Last Day: people change the request (date, status, person), and the app writes only the issue property and internal notes on it. The update handler acts only on changes to the last day, status, summary or person fields, so the app's own writes cannot start a loop. Its changes to other work items, such as the Approvers on LVG-3, never reach the code: the trigger's filter only passes requests that carry the `lastday.handover` property. Production's logs for the run show one line per change a person made and none for anything else.

## 7. Reset and demo data

The demo data is ours and small: the People Ops project (LVG, the offboarding requests), Payments Platform (LVG2) with the Card payments component, two filters, the Payments health dashboard, LVG-3 waiting for Ryan's approval, and the Payments runbooks space (LVG) with three pages ([DATA.md](DATA.md)).

- **Production:** `python3 scripts/prod_reset.py --check` reads the starting state and changes nothing; without `--check` it puts it back with admin REST calls only: it deletes Ryan Lee's offboarding requests in LVG, and gives back to Ryan the LVG2 lead (default assignee "project lead"), the Card payments lead, the only LVG2 admin seat, both filters, the dashboard, the approval on LVG-3, the LVG space's Admin role (removing Mitch, Cassi, Kevin and Alana from it) and the three page owners. It touches nothing outside LVG, LVG2 and the LVG space. Its check mode was run at 16:55:26 and said "Starting state." for every line; its write mode has not been run on production yet.
- **Development build:** `scripts/demo_setup.py` and `scripts/demo_reset.py` use the development harness, which production does not have.
- **Test requests:** delete them. The delete trigger drops their plans; check with `list-handovers`.

## 8. Limits and known gaps

- **Not checked on production:** the run started by the 5:30 pm timer (we used **Hand over now**), saving a different owner, dark mode, the view for people who are not Jira admins, and Rovo after a run.
- **No AI quota.** Last Day calls no AI model, so judges' runs share no Forge LLM quota. The Rovo agent uses the site's Rovo.
- **Dates.** It runs at 5:30 pm (settable) on the last working day, in the person's profile time zone, else the manager's, else UTC. The scheduler ticks every 5 minutes, so a run can start up to 5 minutes late. A last day in the past runs within 5 minutes of scheduling.
- **The Teamwork Graph can fail.** On 21 Dec at 16:15 and 16:40 it answered "Permission checks are temporarily unavailable" to all 6 reads, so the plan used page history and Jira activity instead (the same two people it had named from the graph at 11:54).
- **Forge queue hiccups.** At 16:15:35 the queue refused a push twice (400); the retry got it through.
- **Up to 100 pages, filters or dashboards of a kind per run.** The request stays open until a run finds none left.
- **Automation flows** cannot be seen by apps; a person moves them and ticks it. **Filter subscriptions and board admins** have no API. **Open work items** are not reassigned. **Atlassian Home goals** are not covered.
- **Departures nobody announced** are not detected.
- **This demo site:** every persona but three is an approver on ITO-9618, another team's request, so production could not run a handover here without the temporary demo limit.
- **The MCP switch** goes off again after a reinstall.

## 9. Troubleshooting

1. **No Ownership handover button on a request.** Last Day tracks only requests raised after **Watch** was turned on for that request type (production: LVG-16, raised before, had no panel and closed freely). Turn on Watch in Jira settings > Apps > Last Day and raise the request again.
2. **"Mark as done" fails with "we couldn't find validator 'handover-done-check'".** A check left by an earlier install. The admin page says **Broken**: click **Repair** (or **Remove**). Seen and fixed on production at 11:17.
3. **"Mark as done" fails with Last Day's message.** Working as designed: the message says what still belongs to the person and what is left to tick. Schedule or run the handover, then tick the checks.
4. **The panel says "Who is leaving?"** The summary does not match exactly one active person. Click **Select** or choose under **Who is leaving?**.
5. **The agent or an MCP client gets "Only Jira admins can ask Last Day what a person owns", or sees no tools.** Ask as a Jira admin. For MCP, switch on **Expose tools to MCP-compatible apps** again (a reinstall turns it off), and sign in again in the client.

## 10. Production record

`forge logs -e production`, 21 Dec 2026, production 2.7.0 with the temporary demo limit (`LD_DEMO_SCOPE` was set at 16:13:52, 2.7.0 deployed at about 16:14:50; the limit was removed and 2.8.0 deployed at about 16:56):

```
INFO 16:15:34.765Z request LVG-20: watched (Offboard an employee); planning
WARN 16:15:35.693Z queue push: 400 Bad Request; retrying in 1000 ms
WARN 16:15:36.818Z queue push: 400 Bad Request; retrying in 2000 ms
WARN 16:15:44.331Z Teamwork Graph answered with errors: {"message":"Permission checks are temporarily unavailable. Please retry after a short delay." …
INFO 16:15:47.329Z scan 67051: ready, 14 items, 6 Teamwork Graph reads (6 with errors), 0 new owners from its evidence, 6744 ms
INFO 16:16:17.977Z request LVG-20: status Waiting for approval
INFO 16:16:21.699Z request LVG-20: status In Review
INFO 16:16:27.077Z request LVG-20: status In Progress
INFO 16:24:07.492Z request LVG-21: watched (Offboard an employee); planning
INFO 16:24:11.388Z scan 67056: unknown-person, 0 items, 1756 ms
INFO 16:24:36.176Z action get-handover: ok (1399 ms)
INFO 16:32:10.411Z action get-handover: ok (1460 ms)
INFO 16:32:15.830Z action list-handovers: ok (1450 ms)
INFO 16:32:23.725Z action check-person: ok (1501 ms)
WARN 16:40:15.209Z Teamwork Graph answered with errors: {"message":"Permission checks are temporarily unavailable. …
INFO 16:40:18.710Z scan 67051: ready, 14 items, 6 Teamwork Graph reads (6 with errors), 0 new owners from its evidence, 7506 ms
INFO 16:44:22.057Z request LVG-20: last working day is now 2026-12-24
INFO 16:44:37.590Z action get-handover: ok (1357 ms)
```

Clean-up: LVG-20 and LVG-21 deleted at 16:55:14. `prod_reset.py --check` at 16:55:26: every line "ok", "Starting state."; LVG holds only LVG-3.
