# Production, walked by hand the way a judge will (21 Dec 2026)

The production build replaced the development build on the demo site, and we followed [JUDGE-INSTALL.md](../JUDGE-INSTALL.md) by hand in the browser, as the persona it suggests (Mitch Davis). We stopped before **Schedule handover**: on this shared site, a run would change projects and pages that belong to the demo data every team uses. Times are UTC. The admin account's name is written "the admin".

## 1. Install

| Time | Step |
|---|---|
| 11:09–11:10 | The development installation was uninstalled. |
| 11:10–11:11 | Production 2.3.0 installed on the site, for Jira and Confluence (one installation, `bc7e9199-…`). |
| about 11:15 | Production 2.4.0 deployed: the admin page finds a Done check left by another install and repairs it (section 2). |
| about 11:28 | Production 2.5.0 deployed with the page-search fix in section 5. Minor versions reach the installation by themselves ("Up-to-date" in `forge install list`). |
| 11:54 | Production 2.6.0 deployed with the two fixes in section 6. |

`forge eligibility`: 2.5.0 and 2.6.0 are eligible for Runs on Atlassian. `forge lint`: no issues.

## 2. Admin page

Jira settings > Apps > **Last Day** shows no "Demo scope" banner on production. The site has two offboarding request types:

- "Employee offboarding" in Human Resources (HR), from the demo data. We left it alone: that project belongs to everyone on this shared site, and a judge on their own site would use either.
- "Offboard an employee" in People Ops (LVG), our own project.

The LVG row's Done check said **Broken**: the uninstalled development build had left its check in LVG's workflow. We turned **Watch** on and clicked **Repair**, and the column said **On** (11:17). Screen: [08-admin.png](../screens/08-admin.png).

Before the repair, that leftover check made Jira refuse "Mark as done" on every request in LVG: *"The transition failed because we couldn't find validator 'handover-done-check'. Check if the app that provided it is still installed…"*. The admin page now finds such a check and offers Repair and Remove ([DECISIONS 35](../../DECISIONS.md)).

## 3. The Done check: an untracked request closes, a tracked one is refused

| Time | Request | What happened |
|---|---|---|
| 11:12 | LVG-16, raised before the request type was watched, so Last Day does not track it (its only properties are Jira's `request.channel.type` and `request.public-activity.lastupdated`) | Moved to In Progress. |
| 11:19:11 | LVG-16, with the Done check **On** | "Mark as done": HTTP 204, status **Done**. Production's `forge logs` has no line for LVG-16 at all: the update trigger's filter ignores untracked requests. |
| 11:22 | LVG-17, Mitch Davis's tracked request (section 4), In Progress | "Mark as done" in the browser: Jira's **Transition failed** flag with Last Day's message, *"Mitch Davis's handover has not run yet: 115 things still belong to Mitch (project lead of Facilities, project lead of IT Operations, project lead of Mobile Dev and 112 more). Schedule it in the Ownership handover panel. Still to tick: automation flows, return of LAP-01-APP-2939 (laptop), return of LAP-02-APP-4569 (laptop) and 3 more."* The request stayed In Progress. |

## 4. A request for Mitch Davis, and the plan

At 11:20:31 we raised LVG-17, "Offboard an employee", the way the form asks: employee Mitch Davis, last working day Wed 23 Dec, Employee's manager Alana Grant (his manager in Assets, PPL-271), raised on behalf of Alana. It went in through the JSM REST API, which makes the same request as the portal form. Everything after that was done in the browser.

The plan was ready 17 seconds later (`scan 66964: ready, 121 items, 45 Teamwork Graph reads`). The panel said:

> **Ready to schedule.** Not scheduled yet. If you schedule it, it runs Wed 23 Dec at 5:30 pm New York time.
>
> **Mitch Davis** owns 121 things other people depend on: 115 hand over automatically, 6 need a person. Last working day: Wed 23 Dec (New York time).
>
> The only active person named Mitch Davis. Assets: PPL-271. Mitch's manager: Alana Grant (on the request).

| Kind | Rows | New owner and reason |
|---|---|---|
| Project lead | Facilities, IT Operations | Alana Grant: "Also an admin of Facilities" (and of IT Operations) |
| Project lead | Mobile Dev, Platform Development ("New work items in MOBL are assigned to Mitch by default") | Alana Grant: "Mitch's manager (on the request)" |
| Component lead | Mobile, in Platform Development | Alana Grant: "Takes over Platform Development" |
| Waiting for their approval | FAC-180, FAC-187, FAC-268, HR-73 | Alana Grant: the manager |
| Filter | 6, each driving a board (two pairs share a name; they are different filters, checked by id) | Alana Grant: the project's new lead, or the manager |
| Page | the first 100 of his 377 pages in the Tally KB space | Alana Grant: the manager |
| For a person | Automation flows; 4 laptops and a monitor from Assets | A Jira admin ticks them |

**No row said "Needs a new owner"**, because the request names his manager. So Mitch stays the persona in JUDGE-INSTALL.md, with the counts above.

We clicked **Schedule handover**. The dialog said *"Schedule the handover? On Wed 23 Dec at 5:30 pm New York time, Last Day checks again what Mitch owns, then hands over: Alana Grant: project lead of Facilities, project lead of IT Operations, …"* and listed every change (still with the duplicate pages of section 5). We clicked **Cancel**, and the plan stayed "Ready to schedule". Production screens of the same steps for Ryan Lee, the film's persona: [00-request](../screens/00-request.png), [01-plan](../screens/01-plan.png), [02-why](../screens/02-why.png), [04-done-refused](../screens/04-done-refused.png) (section 6).

## 5. A bug only production showed, fixed in 2.5.0

The 100 page rows were 50 pages, each listed twice. Confluence's search (`/wiki/rest/api/search`) ignores its `start` parameter and pages with a cursor in `_links.next`. Checked against the live API with Mitch's query: `totalSize` 377; `start=50` returned the same 50 ids as the first call, and the cursor returned 50 new ones. The development build never showed it, because its scope held fewer than 50 pages.

2.5.0 follows the cursor and drops duplicates ([DECISIONS 37](../../DECISIONS.md)). It also closes a gap the bug exposed: lists stop at 100 pages, filters or dashboards per run, and a run that stopped at a limit now keeps the request open until a run finds no more. Without that, the Done check would have passed with 277 of Mitch's pages still his ([DECISIONS 38](../../DECISIONS.md), a new unit test).

After 2.5.0 reached the site, **Check again** on LVG-17 (11:48) found the 50 pages the first scan never saw. History: *"Checked again: 50 new things found (How Much Does It Cost To Withdraw Cash With My Tally Card, …)"*. The stored plan now has 100 different pages (checked through `get-handover`: 115 planned things, 100 pages, no duplicates), and the panel says:

> Mitch owns more than 100 pages. Last Day lists the first ones; each run then finds the next ones, and the request stays open until none are left.

The panel that was already open kept showing the old duplicate rows until the page was reloaded, because they had the same React key. Plans scanned by 2.5.0 or later have no duplicates, so they cannot show this.

## 6. Ryan Lee on production, and two smaller fixes in 2.6.0

Ryan Lee is the film's persona. We raised requests for him on production too (LVG-18 at 11:30, LVG-19 at 11:54). On production his plan has 12 things, one more than on the development build: he is also an approver on **ITO-9618**, another team's request in IT Operations. That row says **Needs a new owner**, and scheduling waits until someone is chosen. That is correct: Mitch Davis, the usual fallback as Ryan's manager, raised ITO-9618, and its approval step does not let the person who raised a request approve it. This is also why no handover was run on production: it would change that request.

2.6.0 (deployed at 11:54) adds two things found here:

- The row now says why: *"Mitch Davis raised this request, so cannot approve it."* ([01-plan.png](../screens/01-plan.png)).
- The scan's log line counted page-history evidence as Teamwork Graph evidence. It now counts only owners the graph itself supported, and it logs graph errors. On LVG-19: *"6 Teamwork Graph reads (3 with errors), 2 new owners from its evidence"*. The errors are the graph's own: when one contributor on a page cannot be resolved, GraphQL drops that page's whole contributor list (*"The field at path '/confluencePageContributors/edges[2]/node' was declared as a non null type, but … returned a null value"*). Those pages fall back to page history, which named the same people. The two graph-backed owners show it in the panel: *"Why Kevin: Edited this page 2 times (Teamwork Graph contributor)"* and the same for Cassi ([02-why.png](../screens/02-why.png)).

"Mark as done" on LVG-18 was refused with *"Ryan Lee's handover has not run yet: 12 things still belong to Ryan (project lead of Payments Platform (LVG2), component Card payments, approval on ITO-9618 urgent upgrade for xyz and 9 more)…"* ([04-done-refused.png](../screens/04-done-refused.png)).

## 7. The MCP tools under their production names

| Time | Call | Result |
|---|---|---|
| 11:43:10 | `apps/tools/mcp-enable "Last Day"` | "Last Day: MCP tools Enabled". A reinstall turns the switch off. |
| 11:43:17 | `list` through `https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8` | `check-person`, `list-handovers`, `get-handover`, without the development build's `_development` suffix |
| 11:43:26 | `check-person {"person": "Mitch Davis"}` | "From the offboarding request Last Day is tracking." `request: LVG-17`, `status: Ready to schedule`, `safeToDeactivate: false`, the same "still open" text as the Done check, and every planned change grouped by new owner, each with its reason |
| 11:43:31 | `list-handovers {}` | LVG-18 Ryan Lee and LVG-17 Mitch Davis, both "Ready to schedule", last working day Wed 23 Dec, open 15 of 15 and 121 of 121 |
| 11:43:35 | `get-handover {"request": "LVG-17"}` | The full plan for LVG-17, as above |

The client signed in with OAuth and accepted its own consent screen (`apps/tools/mcp-client/client.mjs`).

## 8. One question to the Rovo agent

At 11:51, in Rovo chat on LVG-17, we chose the **Last Day** agent and asked its first starter, *"Is it safe to deactivate Mitch Davis?"*. `forge logs` shows `action check-person: ok (1602 ms)` at 11:51:36. The answer ([11-rovo-mitch.png](../screens/11-rovo-mitch.png)):

> Not yet: Mitch Davis's handover has not run yet, and 115 things still belong to him.
>
> According to offboarding request LVG-17: Mitch Davis, his last working day is Wednesday, December 23. You can schedule the handover in the Ownership handover panel on that request.
>
> **Planned for Alana Grant.** Alana is Mitch's manager and is set to take over 115 items, including: Project leadership: Facilities, IT Operations, Mobile Dev, and Platform Development. Approvals: pending requests like FAC-180 (Office request) and HR-73 (Kudos Request) will go to Alana. Knowledge base: 101 Confluence pages (e.g., "How Tally Keeps Your Money Safe") and several filters. Components: Lead for the Mobile component.
>
> **Still to do.** The following checks must be performed and ticked in the panel by a Jira admin or IT: Automation flows: these need to be moved using Jira's Transfer User tool. Hardware: return of four laptops (LAP-01-APP-2939, LAP-02-APP-4569, LAP-18-APP-3811, LAP-70-APP-1048) and one monitor (MON-01-E273-1398).

Everything in it matches the plan except one number: the plan has **100** pages, not 101. The tool returns the list, and the model counted it. The Done check, the panel and the MCP tools give the exact numbers.

## 9. `forge logs -e production`

```
INFO 2026-12-21T11:20:33.038Z request LVG-17: watched (Offboard an employee); planning
INFO 2026-12-21T11:20:48.510Z scan 66964: ready, 121 items, 45 Teamwork Graph reads, 0 new owners from its evidence, 12685 ms
INFO 2026-12-21T11:21:18.753Z request LVG-17: status Waiting for approval
INFO 2026-12-21T11:21:25.552Z request LVG-17: status In Review
INFO 2026-12-21T11:21:32.290Z request LVG-17: status In Progress
INFO 2026-12-21T11:30:08.939Z request LVG-18: watched (Offboard an employee); planning
INFO 2026-12-21T11:30:19.627Z scan 66975: ready, 15 items, 6 Teamwork Graph reads, 3 new owners from its evidence, 7803 ms
INFO 2026-12-21T11:30:45.256Z request LVG-18: status Waiting for approval
INFO 2026-12-21T11:30:49.515Z request LVG-18: status In Review
INFO 2026-12-21T11:30:54.888Z request LVG-18: status In Progress
INFO 2026-12-21T11:43:30.932Z action check-person: ok (1601 ms)
INFO 2026-12-21T11:43:35.251Z action list-handovers: ok (1320 ms)
INFO 2026-12-21T11:43:39.427Z action get-handover: ok (1340 ms)
INFO 2026-12-21T11:48:53.490Z scan 66964: ready, 121 items, 45 Teamwork Graph reads, 0 new owners from its evidence, 12802 ms
INFO 2026-12-21T11:51:01.550Z action get-handover: ok (1299 ms)
INFO 2026-12-21T11:51:36.323Z action check-person: ok (1602 ms)
INFO 2026-12-21T11:54:38.307Z request LVG-19: watched (Offboard an employee); planning
WARN 2026-12-21T11:54:46.728Z Teamwork Graph answered with errors: {"message":"The field at path '/confluencePageContributors/edges[2]/node' was declared as a non null type, but the code involved in retrieving data has wrongly returned a null value.  The graphql specification requires that the parent field be set to null, or if  …
INFO 2026-12-21T11:54:49.058Z scan 66996: ready, 15 items, 6 Teamwork Graph reads (3 with errors), 2 new owners from its evidence, 8359 ms
INFO 2026-12-21T11:55:24.625Z action get-handover: ok (1399 ms)
```

## 10. Clean-up

At 12:03:43–12:03:50 we deleted the four test requests, LVG-16 to LVG-19. All were ours and none was scheduled; production's work-item-deleted trigger drops their plans. A search for LVG requests created in the last two hours then returned none.

Production 2.6.0 stays installed. It watches "Offboard an employee" in People Ops (LVG), the Done check is on in that workflow, and the MCP tools are switched on. Nothing outside LVG was changed: the HR project, ITO-9618 and every page and project in Mitch's plan were only read.
