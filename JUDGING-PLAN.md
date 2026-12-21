# JUDGING PLAN: Last Day

**Category:** Apps for Business Teams (HR and IT operations: offboarding in Jira Service Management).
**Bonus prizes targeted, in order:** Best Teamwork Graph integration, Best Agents, Best app with Atlassian MCP. All three are designed into the main journey, not added beside it. Marketplace is out of scope (SHARED-BRIEF §3).

**One-line pitch (video and Devpost only):** When someone leaves, the things they own quietly break after their account is switched off. Last Day hands them over on their last day, by itself, and proves each one works for the new owner.

## The five criteria

### 1. Technological implementation (tie-break #1)
**What a judge sees or does:** installs from the link, turns Last Day on for their demo HR project's offboarding request type, and raises a request for a demo persona. Within seconds the request shows a real plan built from their own site: filters, dashboards, project and component leads, pages, space admins, pending approvals and the person's laptops from Assets. Nothing on their site is changed until an admin schedules it.

**Why it scores:**
- Real, varied integration, all verified live on the demo site (`research/API-FINDINGS.md`): Jira platform, Jira Software (boards), JSM (requests, approvals), Confluence v1 and v2 (pages, CQL `owner =`, space roles, permission checks), Assets AQL and Teamwork Graph curated queries.
- Non-trivial logic that a shallow wrapper would not have: evidence-ranked successors; the time zone of the leaver's last working day; a scheduler that follows the HR date; a re-scan merged into the approved plan just before the run; idempotent, per-item execution with read-back verification; and a workflow validator the app installs on its own through the workflows API.
- Robust behaviour: paged scans with stated caps, partial results shown as partial, retries without duplicate writes, readable errors, and a development guard against touching other teams' objects on the shared site.
- Proof: unit tests for the engine, a golden-journey script against the live site, a fresh-install run, `forge lint` clean, and `forge logs` lines for every Rovo and MCP call.

### 2. Design
**What a judge sees:** one native panel on the HR request (UI Kit) whose first line answers "is this person's handover ready, and what's left?". Below it is a short list grouped by new owner, with the reason for each and one button. Atlassian's own language is used throughout: request, work item, filter, dashboard, project lead, space admin. There are no new dashboards, and nothing to learn.

**Why it scores:**
- It removes steps instead of adding them. HR files the same standard request as today. The manager does nothing unless they want to change something. The admin's whole job is one review and one click.
- The calm states are designed: preparing, ready to schedule, scheduled (with the time in the leaver's zone), date moved, running, handed over, needs a person, canceled. Empty, loading and error states are written in plain words.
- People can take over at any moment: change any new owner, run now, cancel. Every change shows its source (why this person), is verified, and is listed in a receipt.
- A dedicated UI pass happens on the real site (Safari screenshots in `.dev/`), compared with Atlassian's own panels.

### 3. Potential impact
**What a judge hears and sees:** real people and real numbers, not invented statistics.
- *"something breaks, team raises a request, we fix that one"* (r/jira, 2026); *"Our project manager has left the company and the filter he created are not editable anymore"*; Atlassian's own issue AUTO-2008 (218 votes) and JRACLOUD-84210 ("we just lost half a days productivity").
- Our own measurement: on Atlassian's public Jira, 22 of 56 projects (including Jira Cloud and Confluence Cloud) are still led by deactivated accounts; on MongoDB's, 472 open work items sit with deactivated accounts.
- The before and after on screen: the error "We couldn't create the work item" when a project's default assignee has left, and then the same project the morning after a Last Day handover.
- Who benefits: the IT/Jira admin (no after-the-fact firefighting), the team (nothing breaks), HR (sees it done before the date).

### 4. Innovation
**The moment no one has shown:** HR moves the last day on the morning of departure and nobody tells IT. Last Day moves the handover with it. At 5:30 pm in the leaver's own time zone it re-checks, finds the dashboard he made yesterday, hands everything over, checks each change from the new owner's side, and the request's Done check turns green.

**Why it is different** (`research/COMPETITION.md`): inventory-and-transfer exists in a dozen entries and 18 Marketplace apps. Last Day changes *who does the work and when*:
- it starts at intake, from the HR request itself, not from an admin's scan;
- it runs at the actual end of the last working day and follows date changes and cancellations;
- it re-checks just before running, so things created during the notice period are not missed;
- it proves the result for the new owner and blocks closure until nothing is left;
- the evidence for each new owner comes from the Teamwork Graph and Assets, not a guess.

### 5. Presentation
**The film** (story-first, about 3 minutes): Ryan's last day at a payments team. A cold open on the morning after, without Last Day: work items fail to create and the team's board filter is locked. Then the same day with Last Day: the request, the plan in seconds, one click, the date change, the 5:30 pm run, the receipt and Done. A short agents segment: an IT agent asks over MCP "is it safe to switch Ryan off?" and gets "yes, here is the receipt", and Rovo answers "what would break if Alana left today?" from real demo data. It ends with the measured numbers.
- The whole journey is shown within the first 2 minutes. It is recorded on the real demo site, without mock screens.
- The README opens with a user-flow diagram; "How it works" has an architecture diagram (Mermaid, render-checked, exported to PNG for Devpost).

## Bonus prizes

| Bonus | What is built | Where a judge sees it |
|---|---|---|
| **Teamwork Graph** | Successors come from the graph: the teams linked to a project or space (`atlassianTeamsBySpace`), the leaver's teams and their members (`atlassianUserInTeams`, `atlassianTeamMembers`) and who co-edited a page (`confluencePageContributors`). Each suggestion shows which of these it used. | The "why this person" text on every row; the bonus write-up explains each query and its fallback. |
| **Agents** | A Rovo agent "Last Day" with three read actions (check a person, list handovers, get a handover), plus a reusable `rovo:skill` "offboarding readiness" that any agent can use before switching an account off. | Rovo chat: "Is it safe to switch off Ryan Lee's account?" and "What would break if Alana Grant left today?"; `forge logs` shows the action calls. |
| **MCP** | `rovo:mcp` exposes the same three tools, plus an open `skill.md` for outside agents (for example an identity-provider deprovisioning job) to call before deactivating an account. | Claude Code connected to the app's MCP endpoint asks the deactivation question; `forge logs` shows the tool calls. Judges must enable MCP tools once in admin (in the install notes). |

## Risks and how we handle them

| Risk | Handling |
|---|---|
| Judges' sites differ from ours (field ids, request types, approvals field). | Request types, the last-working-day field, the manager field and the Approvers field are found by name and schema at runtime, not hard-coded; the admin page shows what was found. |
| A judge can only sign in as an admin, not as the leaver or manager. | The journey needs only an admin; scanning a persona is read-only and works on their demo data. |
| Automation rules can't be seen by Forge apps. | Said plainly in the product, with a link to Atlassian's Transfer user screen and a check that a person ticks. |
| Teamwork Graph data is sparse on demo sites. | Every suggestion has a fallback (project admins, component activity, manager) and says which one it used. |
| Waiting for 5:30 pm in a film. | "Run now" for sudden departures; the film shows the scheduled run with real timestamps. |
