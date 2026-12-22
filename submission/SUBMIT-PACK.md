# Last Day: Devpost submission pack (Codegeist 2026)

**Final form text (22 Dec 2026):** the story is [DEVPOST-SHORT.md](DEVPOST-SHORT.md), the pitch is `Quit at 5:30 and nothing breaks tomorrow.` and the bonus is Best apps with Teamwork Graph integration. Where the longer drafts below differ, those win.

Prepared on 21 Dec 2026 from the repo, the proof files and the real screenshots. Nothing here has been published. Each block below is ready to paste. **HUMAN** marks a step only a person can do.

Deadline as written: **22 Dec 2026, 20:00 UTC** (Devpost locks the form at that time). Have every field in by 19:30 UTC.

---

## 1. Name and elevator pitch

**Name:** Last Day

| # | Pitch | Words | Note |
|---|---|---|---|
| 1 | **Their last day ended at 5:30. Nothing else did.** | 9 | **Pick.** A concrete time and a small mystery. It is the film's closing line, and it is literally what the app does: at 5:30 pm on the last working day, in the leaver's own time zone, it hands everything over, so nothing they owned stops working. |
| 2 | HR moves the last day. The handover follows. | 8 | The twist no other entry has. Too abstract before you know what "the handover" is. |
| 3 | Someone left. Now Jira won't create work items. | 8 | The real error behind the problem (default assignee deactivated). Strong hook, but says nothing about the fix. |
| 4 | Is it safe to switch Ryan off? Not yet. | 9 | The MCP and Rovo question. Good for the bonus, but narrows the product to a check. |
| 5 | Their account goes at six. Their filters keep working. | 9 | Clear before-and-after. Lists one thing out of eight. |
| 6 | The offboarding request that can't close too early. | 8 | The Done check. True, but a side feature. |
| 7 | Offboarding that hands over everything on the last day. | 9 | Plain and accurate. No curiosity. |

Devpost's "elevator pitch" field takes up to 200 characters. Paste: `Their last day ended at 5:30. Nothing else did.`

---

## 2. Category and bonus prizes

**Category: Apps for Business Teams** (HR and IT operations). The trigger is the standard "Offboard an employee" request from Jira Service Management's HR template, and the people helped are HR, IT and the leaver's team. This matches the README and JUDGING-PLAN, and the final review advised keeping it.

**Bonus (the form takes one): Best apps with Teamwork Graph integration.** MCP and the Rovo agent stay in the story as working extras.
**Don't opt in to:** Marketplace (Last Day isn't listed).

### Bonus write-up: Best apps with Teamwork Graph integration (the form choice)

Last Day reads the Teamwork Graph, through Forge's Teamwork Graph API, to decide who takes over. The panel shows the reason on each row:
- `atlassianUserAssignedJiraWorkItems` finds who is assigned work in each project the leaver leads. In Ryan Lee's plan it makes Cassi Owens the project lead: *"Assigned 3 Payments Platform (LVG2) work items in the last 90 days (Teamwork Graph)"*. The project's admin role, two filters and a dashboard go with it. Without it, all five went to Ryan's manager.
- `confluencePageContributors` finds who else edits each page the leaver owns: *"Edited this page 2 times (Teamwork Graph contributor)"*.
- `atlassianTeamsBySpace` and `atlassianTeamMembers` find the team linked to a project or space: *"In the Payments on-call team, linked to the Payments runbooks (LVG) space (Teamwork Graph)"*. `atlassianUserInTeams` shows which teams the leaver is in.

When the graph has nothing, Last Day falls back to page history and Jira activity, then the manager, and says so. The background jobs read the graph as the admin who turned Last Day on (the graph answers for a user, not an app), so its permission rules still apply.

On production 2.17.0, Ryan Lee's plan logged: `scan 67157: ready, 14 items, 10 Teamwork Graph reads (all answered), 5 contributors the graph could not name, 4 new owners from its evidence`. The five are entries in the pages' contributor lists that the graph returns empty; Last Day skips them and uses the people it does name.

### Working extra: Atlassian MCP

Last Day's `rovo:mcp` module serves three read-only tools, `check-person`, `list-handovers` and `get-handover`, at `https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8`.

The job they are built for is the moment before an account is switched off. An identity provider's deprovisioning step calls `check-person` with the leaver's name and gets back one of two answers:
- `safeToDeactivate: false`, with what still belongs to the person and who takes over each thing;
- `true`, once the handover has run and every change was verified.

`list-handovers` and `get-handover` serve IT assistants and dashboards. The open skill [`offboarding-readiness`](../app/skills/offboarding-readiness/SKILL.md) (MIT) tells any agent how to call the tools and how to word the answer.

Called on the **production** build through Atlassian's MCP endpoint (21 Dec 2026). A real MCP client signed in with OAuth, listed the tools under their production names and called each one. `check-person` for Mitch Davis answered from his request LVG-17: "Ready to schedule", `safeToDeactivate: false`. `forge logs -e production`:
```
INFO 2026-12-21T11:43:30.932Z action check-person: ok (1601 ms)
INFO 2026-12-21T11:43:35.251Z action list-handovers: ok (1320 ms)
INFO 2026-12-21T11:43:39.427Z action get-handover: ok (1340 ms)
```

**For judges (one line):** switch the tools on once in admin.atlassian.com › Apps › Sites › (your site) › Connected apps › **Last Day** › View app details › **Expose tools to MCP-compatible apps** › Enable, then connect any MCP client to the URL above. For example: `claude mcp add --transport http last-day https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8`.

### Working extra: Agents

The Rovo agent **Last Day** uses the same three tools as actions, plus a reusable `rovo:skill`, **offboarding-readiness**. Only Jira admins get answers. On production (21 Dec, 11:51 UTC) its first starter, "Is it safe to deactivate Mitch Davis?", answered *"Not yet: Mitch Davis's handover has not run yet, and 115 things still belong to him"*. It listed who takes them over and the checks a person must still tick (`action check-person: ok (1602 ms)`). One number was off: it said 101 pages where the plan has 100. The tool returns the list, and the model counted it.

On the development build it also answered "What would break if Alana Grant left today?" with *"Not yet: Alana Grant owns at least 195 things other people depend on"*. First on its list were the 12 projects she leads, 4 of which assign new work items to her by default.

---

## 3. Devpost story ("About the project")

Paste everything between the markers into Devpost's story editor. Upload the images to the gallery first, then swap each local path for its Devpost URL.

<!-- STORY START -->

## Inspiration

When someone leaves, their account is switched off and things break the next morning: a locked board filter, a stuck approval, a project where Jira won't create work items.

## What it does

![User flow: HR raises an Offboard an employee request; Last Day finds what the person owns and picks a new owner for each thing; a Jira admin checks the Ownership handover panel and clicks Schedule handover; at 5:30 pm on the last working day, in the person's own time zone (the schedule follows if HR moves the last day), Last Day checks again, hands everything over and verifies each change; a receipt goes on the request; the Done check lets the request close](devpost/diagram-user-flow.png)

HR raises the usual **Offboard an employee** request. Within seconds, Last Day's panel lists what the person owns that others depend on: leads, sole admin roles, shared filters and dashboards, pages, approvals, laptops. Each gets a new owner, with the evidence. A Jira admin clicks **Schedule handover**. At 5:30 pm on the last working day, in the leaver's time zone, Last Day checks again, hands everything over, verifies each change from the new owner's side, and posts a receipt. If HR moves the date, the schedule follows. Until it's done, the request can't close. Rovo and MCP clients can ask: "Is it safe to switch them off?"

![The Ownership handover panel: a map of the 14 things Ryan Lee owns and who takes each over](devpost/gallery-1-request.png)

![Each thing with its new owner and the reason, from the Teamwork Graph: project work, linked teams and page editors](devpost/gallery-2-why.png)

![Jira's Transition failed flag: Mark as done is refused while 11 things still belong to Ryan](devpost/gallery-3-done-check.png)

![The receipt on the request: every change handed over and verified](devpost/gallery-4-receipt.png)

## How we built it

![Architecture: HR, a Jira admin and an outside identity job reach the request, the Ownership handover panel and Rovo or MCP; Last Day's Forge jobs and three read-only tools read and change Jira, Confluence, Assets and the Teamwork Graph](devpost/diagram-architecture.png)

A Forge app with no outside calls: UI Kit panel and admin page, triggers, a queue, a 5-minute scheduler, Forge storage, a workflow validator, a Rovo agent and `rovo:mcp`. A unit-tested engine ranks each new owner's evidence.

## How it meets the Forge requirement

- Last Day is built only on Forge. Its manifest declares these modules:
  - `jira:issuePanel` (UI Kit, with the handover map in a Frame), shown only on requests Last Day tracks;
  - `jira:adminPage`: the settings page;
  - `jira:workflowValidator`: the Done check;
  - `trigger` on work item created, updated and deleted;
  - `scheduledTrigger`, every 5 minutes;
  - `consumer` on a Forge queue;
  - `rovo:agent`, `rovo:skill`, three `action` modules and `rovo:mcp`.
- It integrates with:
  - Jira Service Management: requests and approvals;
  - Jira: projects, components, roles, filters, dashboards, boards and workflows;
  - Confluence: pages, space roles and permission checks;
  - Assets: People records and laptops;
  - the Teamwork Graph and Rovo.
- Plans live in Forge storage and in an issue property on the request. There is no remote backend and no egress. `forge eligibility` says production 2.10.0 is eligible for Runs on Atlassian.
- It was built during the submission period. The first commit is from 20 Dec 2026, 23:35 UTC.

## Challenges we ran into

- **Automation flows are invisible to apps.** The Automation API refuses Forge apps. Rather than guess, Last Day says so, links to Jira's Transfer User screen, and a person ticks it off.
- **Proving a change worked for someone else, without acting as them.** We used the products' own permission checks for another user (Jira's bulk permission check, Confluence's content permission check), and we read back the component's real assignee.
- **A bug only production showed.** Confluence's search ignores its `start` parameter and pages with a cursor, so Mitch Davis's first 50 pages were listed twice and the rest never. We fixed it, and a list that stops at its limit now keeps the request open. Without that, 277 of his 377 pages would have stayed his.
- **A shared demo site.** Seven apps share one site, so the development build refuses to change anything outside our own projects. We walked production by hand as a judge would, and stopped before a run.

## Accomplishments that we're proud of

- **Tested the way a judge meets it.** On production we raised a request for Mitch Davis. 17 s later the plan listed 121 things, each with a new owner or a check for a person. "Mark as done" was refused on that request, while a request Last Day doesn't track closed as usual. The MCP tools and Rovo answered too.
- **A fresh install runs the whole journey.** We uninstalled, reinstalled and set it up from the admin page. The golden journey then took 2 min 21 s: 12 things handed over and verified, and 0 errors in `forge logs`.
- **We measured the problem.** On Atlassian's own public Jira, **22 of 56 projects**, Jira Cloud and Confluence Cloud among them, still name a deactivated account as project lead. There it is cosmetic. On a project whose default assignee is the lead, Jira stops creating work items. On MongoDB's public Jira, **472 open work items** sit with deactivated accounts.

## What's next

Detect departures nobody announced, and hand over automation flows once Atlassian lets apps read them.

## Bonus prize: Teamwork Graph

Last Day reads the Teamwork Graph to decide who takes over, and the panel shows its reason. For Ryan's project it finds who is assigned the work now: Cassi, "Assigned 3 Payments Platform (LVG2) work items in the last 90 days (Teamwork Graph)". Cassi becomes project lead, and the admin role, two filters and a dashboard go with it. For each page it finds who else edits it. For a space, it finds the linked team: Kevin, "In the Payments on-call team", becomes the runbooks' admin.

Also working:

- **MCP:** an identity provider asks `check-person` before it switches an account off, and gets `safeToDeactivate` with what is left. To try it, switch the tools on once: admin.atlassian.com › Apps › Sites › your site › Connected apps › Last Day › View app details › **Expose tools to MCP-compatible apps** › Enable. Then connect an MCP client to `https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8`.
- **Agents:** the Rovo agent Last Day and the reusable skill offboarding-readiness answer "Is it safe to switch off Ryan Lee?" from the real plan.

![Rovo chat: is it safe to switch off Ryan Lee? Not yet, 11 things still belong to Ryan](devpost/gallery-5-agent.png)

## Try it

- **Install:** [Install Last Day (production)](https://developer.atlassian.com/console/install/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8?signature=AYABeEfLZDOw%2FoiY2YXVGYEq4isAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAABKm%2FlZl4ugtRenD4mshixP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLMsNjWEv6LPXad%2BdPfSKDhTte3YgiT8BEb%2BtvSUCMyhymQWDEl70XSo6SEqu8zKsCK1Ej4cw16s8lmLODPuIrNC6U%3D&product=jira&product=confluence)
- **Judge guide (about 10 minutes):** https://github.com/thexplorers42/last-day/blob/main/submission/JUDGE-INSTALL.md
- **Testing note:** use a site with Jira Service Management **and Rovo**. A Forge demo site (`forge site provision`) has both, plus Confluence and Atlassian's demo data. Cloud developer sites have no Rovo.
  1. In Jira settings › Apps › Last Day, turn on **Watch** for the offboarding request type and click **Add Done check**.
  2. Raise "Offboard an employee" for **Mitch Davis**, with Alana Grant as his manager.

  Nothing on your site changes until you click **Schedule handover** or **Hand over now**. Before you uninstall, click **Remove** in the Done check column.
- **Code:** https://github.com/thexplorers42/last-day

## AI assistance

We built Last Day with AI coding agents (Claude Code) that the entrant directed and reviewed: the research scripts, the code, the tests, the documents and the diagrams. The app itself calls no AI model; the Rovo agent runs on Atlassian's own models. No pre-existing project code was used. The libraries are the Forge SDKs and React.

<!-- STORY END -->

Word counts against the skill's targets: Inspiration 29, What it does 107 (including the agent sentence), How we built it 37.

---

## 4. Built with (Devpost tags)

`atlassian-forge`, `forge`, `forge-ui-kit`, `jira-service-management`, `jira`, `confluence`, `assets`, `teamwork-graph`, `rovo`, `mcp`, `forge-storage`, `forge-async-events`, `react`, `javascript`, `node.js`, `python`, `mermaid`

Each one is used in the repo:
- `forge-storage` is `@forge/kvs`, and `forge-async-events` is `@forge/events` (the queue).
- `react` is UI Kit (`@forge/react`).
- Python is the demo, journey and research scripts in `scripts/` and `research/scripts/`.
- Mermaid is the diagrams.

---

## 5. Judge install link

**DONE:** the installation link is [Install Last Day (production)](https://developer.atlassian.com/console/install/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8?signature=AYABeEfLZDOw%2FoiY2YXVGYEq4isAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAABKm%2FlZl4ugtRenD4mshixP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLMsNjWEv6LPXad%2BdPfSKDhTte3YgiT8BEb%2BtvSUCMyhymQWDEl70XSo6SEqu8zKsCK1Ej4cw16s8lmLODPuIrNC6U%3D&product=jira&product=confluence), pasted into the story, JUDGE-INSTALL.md and DEVPOST.md. How it was made (the owner of the Forge developer account):
1. Production 2.10.0 is already deployed and installed on the demo site. Don't redeploy unless the code changes (`scripts/deploy_prod.sh`).
2. Open developer.atlassian.com › Developer console (`/console/myapps/`) › **Last Day**.
3. Left menu › **Distribution** › Distribution controls › **Edit**.
4. Choose **Sharing**, not "Sharing within organization", because judges are outside the org. Fill in the app details (BLOCKERS.md §2: plans are kept in Forge storage and on the request, and nothing leaves Atlassian), then **Save changes**.
5. Choose the products to install on: **Jira**, plus Confluence if the form offers it. Jira is required. Confluence is optional, and without it pages and space admins aren't handed over.
6. Copy the **installation link** for the production environment. Paste it in:
   - Devpost's "Try it out";
   - the story's "Try it", in place of INSTALL-LINK;
   - `submission/JUDGE-INSTALL.md` and `submission/DEVPOST.md`, where they say `INSTALL-LINK`.

Note: an app that has a licence in its manifest, or that was submitted to the Marketplace, can't be shared by link. Last Day has neither.

---

## 6. Video

**VIDEO: none yet.** The user records it from [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md).

For when it exists (Unlisted, not Private):
- **TITLE:** `Last Day · their last day ended at 5:30, nothing else did`
- **DESCRIPTION:**
  ```
  When someone leaves, the project leads, filters, dashboards, pages and approvals they own stay behind, and teams find out one broken thing at a time. Last Day reads the offboarding request HR already files, shows everything the person owns on a handover map, and picks a new owner for each thing, with a reason. A Jira admin confirms once. At 5:30 pm on the actual last working day, it hands everything over and checks each change from the new owner's side. If HR moves the date, the handover moves too. The request can't close until nothing is left. A Rovo agent and MCP tools answer "is it safe to switch this person off?"

  Built on Atlassian Forge for Codegeist 2026. Eligible for Runs on Atlassian.

  Code and install guide: https://github.com/thexplorers42/last-day

  About this video: the opening scenes (chat, spreadsheet, email, sticky notes) are re-enactments with invented names. The app is the real production build on a shared Codegeist demo site, limited to our own demo projects while filming. The people are Atlassian's demo personas, and the Payments project, its filters, dashboards and pages are sample data we made. The handover was started with "Hand over now" instead of waiting until 5:30 pm; the scheduled run does the same thing. Waiting time is cut or sped up.

  Quote: r/jira, 2026: https://www.reddit.com/r/jira/comments/1uio1u3/how_do_you_handle_jira_cleanup_when_someone/
  ```
- **CREDITS** (fill in from the real edit):
  ```
  Music: <track> by <artist> (<source>), licensed under <licence>  |  or "Music generated with <tool>"
  Voice: <the narrator's name, or "text-to-speech generated with <tool>">
  Quotes: r/jira (2026) and Atlassian Community (2021), linked in the README
  ```

---

## 7. Repo readiness: `github.com/thexplorers42/last-day`

**Proposed name:** `last-day`. It matches the product name and is free in the org (checked 21 Dec).

**What the scan covered:**
- Every blob ever committed on `main` (18 commits before this pack, 20 with it) and on all local refs (148 commits, including T3 Code checkpoints), plus commit messages and author/committer fields.
- Known values, checked without printing them: the Forge API token, the Forge account email and the demo-site host from the context pack's `.env`, plus this app's `.secrets/` values (the development harness key and web-trigger URL, the admin's account id and the site's cloud id).
- Patterns: API keys, JWTs, private keys, web-trigger URLs, real-looking emails, sensitive file names and files over 20 MB.

| Check | Result |
|---|---|
| Forge API token, Forge account email, demo-site host, harness key, web-trigger URL, admin account id, cloud id | Not found anywhere in history |
| `.env`, `.secrets/`, `.dev/` (screenshots), `research/raw/`, `node_modules` | Never committed; all ignored by `.gitignore` |
| Real-looking emails in files | None on `main` |
| Commit metadata | Every commit on `main`, including this pack's, is by `Codegeist build <noreply@example.invalid>`. **No rewrite needed.** |
| Files over 20 MB, videos | None. The biggest file is `submission/screens/00-request.png` (0.38 MB). |
| Other `*.atlassian.net` hosts | Five public trackers in the blocklist of `research/scripts/public_jira_probe.py` (sakaiproject, ecosystem, hibernate, sonarsource, perconadev). `research/GHOST-OWNERSHIP.md` names them too. Public, and fine. |
| Display names | Screens and proof write "the admin" in place of the shared account's name. Personas are Atlassian's demo personas. |
| Local paths | `BRIEF.md` (the original task brief) has one absolute local path that shows the Mac's user folder name. It is not a secret, so it was left as written. `scripts/census.py` and the git-ignored `scripts/site.sh` had the same path. Both now read `LAST_DAY_ENV`, with a relative default, and `site.sh` is now committed so the demo scripts work from a clone. |
| `.gitignore` | Covers `node_modules/`, `.env`, `*.log`, `.DS_Store`, `/research/raw/`, `__pycache__/`, `*.pyc`, `.secrets/` and `.dev/` |
| `REVIEW-FINAL.md` | Untracked and left out on purpose. It is an internal judge-style review with draft scores. Arrivals did commit its own, so adding this one is the coordinator's call. |
| README from scratch | Yes. "Develop" has `npm ci`, `npm test`, `forge register`, `forge deploy` and both `forge install` commands, then the admin page. It now also says how to install and sign in to the Forge CLI, and what the demo scripts need (an env file named by `LAST_DAY_ENV`, and `.secrets/`). |
| LICENSE | Present: MIT ("the Last Day contributors"). `app/package.json` says MIT. |
| Tests | `npm test` re-run on 21 Dec: 25 of 25 pass (69 ms) |

**Done locally on 21 Dec 2026:**
- The repo-local `git config user.name` and `user.email` are now `Codegeist build` and `noreply@example.invalid`, matching the existing commits. Before this, a commit made in this repo would have used the global personal address.
- Committed this pack and the images, the portable `site.sh` and `census.py`, and the README notes.
- No history rewrite was needed (no secrets, no personal emails, no videos), so there is no `backup/pre-public` branch here.
- **PUSH-READY: yes.**

**Push instructions (coordinator):**
- Push only `main`: `git push -u origin main`. `gh repo create … --push` pushes the current branch, so check that `main` is checked out.
- Never use `--all` or `--mirror`. The local `refs/t3/*` checkpoint refs are T3 Code's own snapshots and must stay local.

---

## 8. Images (`submission/devpost/`)

Colours, type and layout follow [THEME.md](THEME.md); `python3 submission/theme/render.py` rebuilds everything here except the thumbnails, which are drawn in `thumbnail.html` and `thumbnail-youtube.html`. The gallery images are crops of real screenshots, with no edits to the UI.

| File | Size | Use | What it shows |
|---|---|---|---|
| `thumbnail.png` | 1500×1000 | Devpost thumbnail | Two relay runners passing the handover; the clock says 5:30 |
| `thumbnail-youtube.png` | 1280×720 | YouTube thumbnail | The same drawing |
| `gallery-1-request.png` | 1400×900 | Gallery 1, story | The panel with the progress steps, the handover map and Schedule handover (production, 22 Dec) |
| `gallery-2-why.png` | 1400×780 | Gallery 2, story | New owners and reasons, two scroll positions of the same table joined (production, 22 Dec) |
| `gallery-3-done-check.png` | 1400×830 | Gallery 3, story | Jira's "Transition failed" flag with Last Day's message (production 2.18.0, LVG-29) |
| `gallery-4-receipt.png` | 1400×810 | Gallery 4, story | The receipt: 11 things handed over and checked (production, 22 Dec) |
| `gallery-5-agent.png` | 1400×1000 | Gallery 5, story | Rovo: "Is it safe to switch off Ryan Lee?" "Not yet", 11 things (production 2.18.0, LVG-29) |
| `diagram-user-flow.png` | 1096×2204 | Story | The README's user-flow diagram (already readable at Devpost's width) |
| `diagram-architecture.png` | 1844×1854 | Story | A top-to-bottom version of the README's architecture, with larger text. The README's left-to-right version is 1568×564 and too small at Devpost's width. |

The `.mmd` sources are next to the diagrams. Gallery order: 1 to 5, then optionally the two diagrams.

**Why this crop:** `04-done-refused.png` shows only Jira's message. Jira itself cuts the message off after five lines.

---

## 9. Final checklist

Done (local, 21 Dec 2026):
- [x] Name, pitch options and the pick
- [x] Category (Business Teams) and bonus opt-ins (MCP lead, Teamwork Graph, Agents), with three write-ups and the judge line for the MCP switch
- [x] The story, with the Forge requirement, the testing note (needs Rovo) and the AI disclosure. Numbers were cross-checked against `submission/proof/`, `DONE.md` and `research/GHOST-OWNERSHIP.md`, and the 25 tests of that build were re-run.
- [x] Built-with tags
- [x] Thumbnails (1500×1000 and 1280×720), 5 gallery images from real screens, and 2 Devpost-sized diagrams
- [x] Repo scanned: no secrets, no personal emails and no videos in any history. LICENSE present, README prerequisites, script setup and AI-assistance section added, portable `site.sh` and `census.py`, repo-local identity set. Committed locally.

Needs a person:
- [x] **DONE:** create the installation link (section 5) and paste it in 4 places
- [ ] **Coordinator:** create `thexplorers42/last-day` (public) and push `main` only
- [ ] **HUMAN:** the Devpost form:
  - name, pitch and story (upload the images to the gallery first and swap in their URLs);
  - built-with tags and the try-it links (install link and repo);
  - category and the three bonus opt-ins, plus any extra questions;
  - tick the rules boxes and **Submit**. Check that My projects shows it Submitted exactly once.
- [ ] **HUMAN (with the user's OK):** invite teammate Shiwani Mishra on Devpost (her email is in the hackathon-submit skill)
- [ ] **Coordinator:** film from `submission/DEMO-SCRIPT.md` (BLOCKERS.md §3):
  - install the development build for the shoot, then put production back;
  - blur the admin's name in the receipt, the closing note, the user picker and the request history;
  - after any reinstall, run `apps/tools/mcp-enable "Last Day"` again.
- [ ] **HUMAN:** the video (none yet). When it exists, upload it Unlisted to YouTube and put the link in Devpost and the README.

If the form asks:
- **Atlassian products used:** Jira Service Management, Jira, Confluence, Assets, Rovo (agent, skill, actions, MCP), Teamwork Graph
- **App name in admin:** Last Day
- **Forge app id:** `318cbe77-0726-4a08-bb1a-9c1f1d3f95e8`
