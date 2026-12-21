# Devpost: Last Day

**Project name:** Last Day

**Elevator pitch (under 200 characters):** Others transfer what a leaver owns. Last Day does it by itself at the end of the actual last day, follows HR's date changes, and proves every change.

**Category:** Apps for Business Teams
**Bonus prizes:** Best app with Atlassian MCP · Best Teamwork Graph integration · Best Agents

**Try it out:** installation link [Install Last Day (production)](https://developer.atlassian.com/console/install/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8?signature=AYABeEfLZDOw%2FoiY2YXVGYEq4isAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAABKm%2FlZl4ugtRenD4mshixP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLMsNjWEv6LPXad%2BdPfSKDhTte3YgiT8BEb%2BtvSUCMyhymQWDEl70XSo6SEqu8zKsCK1Ej4cw16s8lmLODPuIrNC6U%3D&product=jira&product=confluence) (production, eligible for Runs on Atlassian) · code `REPO-LINK` · install steps: `submission/JUDGE-INSTALL.md`

**Built with:** forge, forge-ui-kit, jira-service-management, jira, confluence, assets, teamwork-graph, rovo, mcp, forge-storage, forge-async-events, javascript, node.js

**Video:** `VIDEO-LINK`

**Images to upload:** gallery, in this order: `screens/00-request.png` (the request with the panel open), `screens/01-plan.png` to `screens/08-admin.png`, `screens/11-rovo-mitch.png`, then `diagrams/user-flow.png` and `diagrams/architecture.png`. The story below also uses `diagrams/states.png`, `diagrams/run-sequence.png` and four of the screens. Screens 00–02, 04, 08 and 11 are from the production build; 03, 05–07, 09 and 10 from the development build, because a run on production would change another team's request on the shared demo site (README, Screens). The screens are cropped or painted over: no other teams' projects, and the admin account's name shows as "the admin".

---

## Inspiration

HR raises an "Offboard an employee" request. IT collects the laptop and switches the account off at six. The next morning:
- the team's board filter can no longer be edited;
- a runbook has no owner;
- an approval is stuck on someone who has gone;
- Jira refuses to create work items, because the project's default assignee has left: *"We couldn't create the work item. The default assignee does NOT have ASSIGNABLE permission."*

Admins describe the routine plainly: *"something breaks, team raises a request, we fix that one"* (r/jira, 2026). We measured how normal this is. On Atlassian's own public Jira, **22 of 56 projects**, Jira Cloud and Confluence Cloud among them, still name a deactivated account as project lead. There it is cosmetic; on a project whose default assignee is the lead, Jira stops creating work items. On MongoDB's public Jira, **472 open work items** sit with deactivated accounts.

Tools to list and transfer what someone owns already exist. What they leave to people is the hard part: **remembering to run them, on the right day, and knowing it worked.** The offboarding request already knows the deadline, so we built the handover into the request itself. **Others transfer what a leaver owns; Last Day does it by itself at the end of the actual last day, follows HR's date changes, and proves it.**

## What it does

![User flow](diagrams/user-flow.png)

1. **HR raises the standard request.** Nothing new to learn.
2. **A plan in seconds.** The **Ownership handover** panel on the request lists what the person owns that others depend on:
   - project and component leads, which also make them the default assignee;
   - the only admin of a project or a space;
   - shared filters (and the boards built on them) and shared dashboards;
   - Confluence pages they own;
   - approvals waiting on them;
   - their laptops in Assets.

   Each thing gets a new owner and the evidence for that choice: "Edited this page 2 times (Teamwork Graph contributor)", "Resolved 3 of the 4 Card payments work items", "Ryan's manager (on the request)".

   ![The plan on the request, ready to schedule](screens/01-plan.png)
3. **One click.** A Jira admin reviews it and clicks **Schedule handover**. It runs at 5:30 pm on the last working day, in the person's own time zone.
4. **It can't close early.** Last Day adds a Done check to the workflow. "Mark as done" is refused with a message that names what is left.

   ![Jira refuses Mark as done and says what is left](screens/04-done-refused.png)
5. **It follows HR.** If the last day moves, the schedule moves. If the request is canceled, the schedule is dropped.
6. **The run.** It checks the person again, so a dashboard made during the notice period is included. It hands each thing over, and verifies it from the new owner's side: read-back, Jira's and Confluence's own permission checks, the component's real assignee, the approval's approvers. Then it posts a receipt on the request.

   ![The receipt on the request](screens/06-receipt.png)
7. **Done, honestly.** Things an app cannot do (automation flows and laptops) are left to a person as ticks. The last tick posts a closing note, and the request can close.
8. **Agents.** "Is it safe to switch off Ryan Lee?" works in Rovo chat and over MCP, from the same plans.

## How we built it

![Architecture](diagrams/architecture.png)

Last Day is a Forge app: UI Kit, Forge storage, a Forge queue and triggers. The production build calls nothing outside Atlassian, and `forge eligibility` says it is eligible for **Runs on Atlassian**.

- **Intake:** triggers on work item created, updated (with a filter expression) and deleted. A watched request queues a scan. A changed last day moves the schedule, and a canceled request drops it.
- **Scan:** reads the site through Jira, JSM, Confluence, Assets and Teamwork Graph APIs, in a queue consumer, with stated caps ("100 or more pages") so large sites stay fast and honest.
- **Plan:** a pure, unit-tested engine ranks evidence for each new owner. The order is a person's own choice, then strong evidence (another admin, a linked team, recent work in a component, co-editing), then the new owner of the related thing (a filter follows its project), then the manager.
- **Run:** a 5-minute scheduled trigger queues due handovers. The run checks that the approver is still a Jira admin and scans again. Each change is idempotent and verified, and failures stay visible and can be retried.
- **Done check:** a `jira:workflowValidator` with a Jira expression on the request's issue property. The admin page adds it to the workflow with Jira's workflows API.
- **Panel:** a `jira:issuePanel` with an `entityPropertyExists` display condition, so it only appears on requests Last Day tracks. Jira admins get the plan and actions. Other agents see a summary without item titles, which can be sensitive.

![Panel states](diagrams/states.png)

![The run](diagrams/run-sequence.png)

### MCP
The same three tools are served with `rovo:mcp`, so an agent outside Atlassian can ask the one question that matters before an account is switched off: is it safe? The job they are built for is an identity provider's deprovisioning step. It calls `check-person` with the person's name and gets `safeToDeactivate: false` with what still belongs to them and who takes each thing over, or `true` once the handover has run and every change was verified. `list-handovers` and `get-handover` serve IT assistants and dashboards. The skill **offboarding-readiness** (MIT) tells any agent how to call them and how to phrase the answer.

We installed the production build on the demo site, switched the tools on in admin, and called all three from a real MCP client through Atlassian's MCP endpoint under their production names. `check-person` for Mitch Davis answered from his offboarding request: `safeToDeactivate: false`, 115 things still his, each with its planned new owner. The `forge logs` lines are in our proof.

### Teamwork Graph
The Teamwork Graph decides who takes over when there is evidence for it:
- `confluencePageContributors` finds who co-edited a page;
- `atlassianTeamsBySpace` and `atlassianTeamMembers` find the teams linked to a project or a space, and their members;
- `atlassianUserInTeams` shows which teams the person leaving is in.

Each row says which source it used. When the graph has nothing, Last Day falls back to Jira activity and then the manager, and says so. Background jobs read the graph as the admin who turned Last Day on, so the graph's own permission rules apply.

### Agents (Rovo)
The **Last Day** agent has three read-only actions: check a person, list handovers, get a handover. It answers:
- "Is it safe to deactivate Mitch Davis?" Its first starter, asked on production: "Not yet", with the 115 things still his, who takes them over and the checks a person must still tick.
- "Is it safe to deactivate Ryan Lee?" After his handover: what was handed over, what was verified and what is still open.
- "What would break if Alana Grant left today?" A read-only check across the site, before anyone raises a request.

A reusable `rovo:skill`, **offboarding-readiness**, lets any agent run the same check before switching an account off. Only Jira admins get answers.

![Rovo chat with the Last Day agent](screens/09-rovo-ryan.png)

In the real Rovo chat ([transcript](proof/rovo-chat.md)), the answer for Alana Grant began "Not yet: Alana Grant owns at least 195 things other people depend on". First on the list were the 12 projects she leads, 4 of which assign new work items to her by default.

## Challenges we ran into
- **Automation flows are invisible to apps.** The Automation API refuses Forge apps. Rather than guess, Last Day says so and links to Jira's Global automation page, where an admin uses Transfer User. A person ticks it off.
- **Proving a change worked for someone else** without acting as them. We used the products' own permission checks for another user: Jira's bulk permission check and Confluence's content permission check. For components, we read the real assignee back.
- **Time.** The handover runs at 5:30 pm in the leaver's zone, not the admin's. It follows date changes made hours before, and re-checks just before it runs.
- **Search lag.** Confluence's owner search can lag behind a change by a minute. The pre-run check catches anything the first scan missed.
- **A shared demo site.** Seven apps share one site, so the development build refuses to change anything outside our own projects and space. The production build has no such limit, so on the shared site we tested it as a judge would but stopped before any run: Ryan Lee is also an approver on another team's request.
- **A bug only production showed.** Without the development limit, a person with 377 Confluence pages exposed that Confluence's search ignores its offset parameter and pages with a cursor. Each page was counted twice. We fixed it, and a list that stops at its limit now keeps the request open until a run finds no more.

## Accomplishments we're proud of
- **Tested the way a judge will meet it.** The production build, installed in place of the development one and walked by hand: setup, a request, the plan, the Done check refusing a tracked request while an untracked one closes as usual, the MCP tools and a Rovo question.
- **A fresh install runs the whole journey without errors.** Uninstall, install, set up from the admin page, then the golden journey: 2 min 21 s, 12 things handed over and verified, and 0 errors in `forge logs`.
- Every handover is **verified from the new owner's side**, and the receipt keeps the previous owner of everything.
- It **removes steps**. HR does nothing new, managers don't get another task, and the admin's job is one review and one click.

## What we learned
The hard part of offboarding is not finding things. It is **who does the work, and when**. Moving the work to the moment HR files the request, and the change to the end of the actual last day, turned a cleanup chore into a handover with a receipt.

## What's next
- Detect departures nobody announced, and open the request automatically.
- Automation flows, as soon as Atlassian lets apps read them.
- Board administrators and filter subscriptions, when APIs exist.
- A Marketplace listing.

## Data and honesty notes
- The demo runs on Atlassian's demo personas (Ryan Lee, Mitch Davis, Cassi Owens, Kevin Campbell, Alana Grant).
- The project LVG2, its filters, dashboards and board, and the Confluence space LVG are synthetic demo data created by our setup script and labelled as such.
- The practitioner quotes link to their sources. The public-Jira measurement was read-only, kept counts only, and stored no personal data (`DATA.md`, `research/GHOST-OWNERSHIP.md`).
