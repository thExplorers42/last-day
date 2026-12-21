# STATUS: leaver-ghosts ("Last Day")

**Phase:** 1–2 done (user research, real data). Phase 3 (technical spike) is mostly done. Next: finish the spike, then JUDGING-PLAN.md and SPEC.md, then build.
**Blockers:** none. Paused at a clean point on 2026-12-21 ~05:50 UTC for an account move (vik is being retired).

## Resume here (exact next steps)
1. **Buddy watch:** check CRA per `../WATCH.md`. It had DONE.md at 05:06 UTC. Check again at the end of each phase.
2. **Finish the spike** (all through `scripts/harness.sh`; the dev app is installed on the demo site in Jira and Confluence):
   a. **Dashboard owner change as the impersonated admin.** Earlier it failed with "Only admin or owner" because `manage:jira-configuration` lacked `allowImpersonation`. The flag was added and deployed at ~05:45 UTC; flags take about 10 minutes to start working. Command:
      `scripts/harness.sh req '{"as":"@ME","method":"PUT","path":"/rest/api/3/dashboard/bulk/edit","body":{"action":"changeOwner","entityIds":[<id from .secrets/spike-dashboard-id>],"changeOwnerDetails":{"newOwner":"60ad2eb506bf0c006a432a17","autofixName":true}}}'`
      Success means `entityErrors` is `{}`. If it still fails, dashboards become an item that needs an admin's click in the panel (`asUser()` in a resolver).
   b. Add a `jira:workflowValidator` (expression on issue property `lastday.handover`, `evaluationContext: app`). Add it to LVG "Employee offboarding" transition 161 "Mark as done" via `POST /rest/api/3/workflows/update` (rule key `forge:expression-validator`; key format is in API-FINDINGS). Prove that it blocks and then allows the transition.
   c. Create a board from a filter (`POST /rest/agile/1.0/board`) and check board access as the successor.
   d. Teamwork Graph `confluencePageContributors` / `confluencePageOwners` on a page in our LVG space.
3. **Clean up spike objects** (all ours, named `[Last Day spike]`):
   - filter (`.secrets/spike-filter-id`, now owned by Mitch);
   - dashboard (`.secrets/spike-dashboard-id`, owned by Ryan);
   - page (`.secrets/spike-page-id`);
   - request LVG-1 (promotion approval test, approver now Mitch).
   Keep LVG2 and the LVG Confluence space: they are the demo base.
4. Write **JUDGING-PLAN.md** (category: Apps for Business Teams; bonuses: Agents, MCP, Teamwork Graph) and **SPEC.md** from DECISIONS 6–9 and the spike table. Then build (phase 5).

## What exists on the demo site (all ours)
- **Jira LVG** "People Ops (LVG)": JSM, HR template, service desk 23, project id 10213.
  - "Offboard an employee" is request type 407: summary = employee name, `customfield_10059` last working day, `customfield_10058` manager.
  - Workflow "LVG: Employee offboarding"; "Mark as done" is transition 161.
  - LVG-1 is a spike promotion request in "Waiting for approval".
- **Jira LVG2** "Payments Platform (LVG2)": company-managed Scrum, id 10236.
  - Lead Ryan Lee; default assignee = project lead.
  - Administrators role (10002) = Ryan only.
  - Components: "Card payments" (10217, lead Ryan, COMPONENT_LEAD) and "Refunds" (10218, lead Cassi).
- **Confluence space LVG** "Payments runbooks (LVG)": id 4358147, homepage 4358390. Ryan was given the space Admin role (role id 6820786b-…). Our account is also an admin; remove it when seeding the "only space admin" case.
- **Forge app "Last Day"**, id `318cbe77-0726-4a08-bb1a-9c1f1d3f95e8`, development environment.
  - Installation `661357b1-…` covers Jira (required) and Confluence.
  - Harness key and URL are in `.secrets/` (git-ignored). The encrypted variable `LD_HARNESS_KEY` is set in development.
- **Demo personas** (`.secrets/personas.tsv`): leaver Ryan Lee `60ad37a4ad76ea0070d7fdf8`, manager Mitch Davis `60ad2eb506bf0c006a432a17`, teammate Cassi Owens `60ad32ec411c2200684cd355`.

## What works
- Research: `research/VOICES.md` + `voices.csv`, `research/COMPETITION.md`, `research/GHOST-OWNERSHIP.md`, `research/API-FINDINGS.md` (spike table at the end). Synthesis in `USER.md`.
- Scripts:
  - `scripts/forge.sh`: Forge CLI with masked output; `@SITE` stands for the site.
  - `scripts/harness.sh`: calls the development harness. Ops: `ping`, `req`, `batch`, `twg`, `events`.
  - `scripts/site.sh`: REST as the admin, with masking.
  - `scripts/census.py`.
  - `research/scripts/public_jira_probe.py` and `run_round2.sh`.

## Product direction (decided, see DECISIONS 6–9)
"The last day runs itself":
1. The HR "Offboard an employee" request triggers an instant scan and plan.
2. Successors are suggested from evidence: manager from the request or Assets, teammates via Teamwork Graph, page co-editors.
3. The manager confirms only weak-evidence items.
4. The leaver gets a short list of what only they can do (filter subscriptions, their pending approvals).
5. One admin click schedules the run. It happens at the end of the last working day in the leaver's time zone, follows HR date changes, re-scans first, **acts as the approving admin** (never more than they could do), and checks every change as the new owner.
6. A validator blocks Done until nothing is left.
7. Unannounced deactivations are detected and get a request opened automatically.
8. A Rovo agent and MCP tools ("Is it safe to switch Ryan off?") serve admins and IT/IdP agents.

## Git
Local repo. Commits so far: research scaffolding, round-2 measurement, spike + USER.md (`dcaaf4e`). The leak scan of all committed files is clean.

_Last updated: 2026-12-21 ~05:50 UTC (before account move off vik)_
