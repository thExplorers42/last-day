# API and demo-site findings (verified so far)

Collected 2026-12-20 23:00–23:20 UTC (run 1) and re-checked from the thread record on 2026-12-21.
"Verified" means a live call or the official docs page said so. Anything marked **to verify** is not proven yet.

## What a Forge app can and cannot see
| Object | Can Forge see who owns it? | Source / how verified |
|---|---|---|
| Automation rules (actor, owner) | **No.** The Automation REST API says "Forge and OAuth2 apps cannot access this REST resource." | https://developer.atlassian.com/cloud/automation/rest/api-group-rule-management/ (read 2026-12-20). Do not fake this: list it as a check the admin must do, with a deep link. |
| Filters (owner, shares, subscriptions, board use) | Yes. `GET /rest/api/3/filter/search?expand=owner,sharePermissions,subscriptions,jql&overrideSharePermissions=true` (admin), boards via `GET /rest/agile/1.0/board/filter/{id}` | Live on demo site (basic auth as admin). Forge `asApp()` behaviour **to verify** in the spike. |
| Dashboards (owner, shares) | Yes. `GET /rest/api/3/dashboard/search?expand=owner,sharePermissions` (note: `expand=popularity,isFavourite` gave HTTP 400) | Live on demo site |
| Project lead + default assignee | Yes. `GET /rest/api/3/project/{key}?expand=lead` → `lead`, `assigneeType` | Live |
| Component lead + default assignee | Yes. `GET /rest/api/3/project/{key}/components` → `lead`, `assigneeType`, `isAssigneeTypeValid` | Live |
| Open issues assigned | Yes. JQL; `POST /rest/api/3/search/approximate-count`; `POST /rest/api/3/search/jql` | Live |
| Inactive owners site-wide | Yes. JQL `assignee in inactiveUsers()` works on Cloud | Live: 5 open issues on the demo site are assigned to deleted accounts (ITO-9626..9629, EO-7) |
| Confluence spaces, page owner | Yes. `GET /wiki/api/v2/spaces`, `/wiki/api/v2/spaces/{id}/pages` (`ownerId`, `authorId`), `/wiki/api/v2/spaces/{id}/permissions` | Live. Page owner change endpoint **to verify**. |
| JSM approvals pending | JQL `approval = pending()` works (0 on demo data) | Live |
| Assets (people, laptops) | Yes. Workspace via `GET /rest/servicedeskapi/assets/workspace`; AQL via `POST https://api.atlassian.com/jsm/assets/workspace/{ws}/v1/object/aql` | Live (basic auth). Forge access path and scopes **to verify**. |
| User deactivation events | Forge Jira events list includes user events (`avi:jira:updated:user`, `avi:jira:deleted:user` per run-1 reading of https://developer.atlassian.com/platform/forge/events-reference/jira/) | Exact payload (does it carry `active:false`?) **to verify**. A daily `scheduledTrigger` sweep does not depend on it. |
| Rovo agent assignment to work items | Documented only for `rovo:agentConnector` (remote agents). `rovo:agent` has no assignment property. | https://community.developer.atlassian.com/t/103995 and module docs. Agents can be added to workflow transitions / Automation. |
| Agents run from Automation | Can only run **GET** actions | rovo-action docs in the pack |
| Workflow gate | `jira:workflowValidator` (preview) with a Jira expression can read an issue entity property, so the app keeps a counter property on the ticket and the validator checks it | https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-workflow-validator/ . Validators work in company-managed projects; LVG is a JSM project, **to verify** that the validator can be attached there. |
| Teamwork Graph | Curated queries or persisted Cypher only (raw Cypher unavailable to new apps). A missing scope returns empty, not an error. Candidate curated queries: user's teams → members (successors), page owner/contributors, goals/Home projects a user owns | pack: `atlassian-forge/docs/platform/teamwork-graph/*.md`. Which queries return data on the demo site **to verify**. |

## Demo site facts (shared site; read-only except our LVG project)
- **Our project:** `LVG` "People Ops (LVG)", id 10213, JSM, template `com.atlassian.servicedesk:simplified-hr-service-desk`, lead = our account, created 2026-12-20. Service desk id **23**.
  - Request type **407 "Offboard an employee"** (issue type 10015 "Employee offboarding"). Fields: `summary` Employee's name; `customfield_10059` Last working day (date, required); `customfield_10060` Resignation date; `customfield_10055` Employee's location; `customfield_10056` Employment type (select); `customfield_10057` Employee's job title; `customfield_10058` Employee's manager (multi-user picker); `description` "What software or hardware does the employee have?" (free text the requester types by hand); `attachment` Resignation letter.
  - Request type 406 "Conduct an exit interview".
  - Offboarding statuses: Waiting for approval, Declined, In Progress, Canceled, In Review, To Do, Done.
- **Existing demo HR project (do not touch):** service desk 4, request type 40 "Employee offboarding" with `customfield_10137` "Leaving Employee" (Assets object) and `customfield_10059` last working day. HR default assignee = project lead (Alana Grant). Existing requests HR-80, HR-79, HR-50... have the Assets field empty.
- **Assets workspace** `841170ed-139b-4453-bace-a2c81964e261`. Schemas include A_PEOP a_people (538 objects), PPL People (134), IEA IT Employee Assets (Laptops 34), APM Application Portfolio. People records carry manager, team, department; laptops reference the person (e.g. Emma Paris reports to Alana Grant and has LAP-04-APP-6444).
- **Ownership census** (`research/raw/census.json`, from `scripts/census.py`): Alana Grant owns 17 filters, 6 of 9 dashboards, leads 12 projects and 62 components, 2,447 open assigned issues. Ada Isadora: 3 filters, 2 dashboards, 1 project, 3 components, owns many ITS how-to pages. Mitch Davis: 6 filters, 4 projects (PLAT, MOBL default assignee = project lead), 1,300 open issues.
- All seven Codegeist apps use the **same Atlassian account** ("Saurabh Gupta"), so that account also owns other apps' filters and projects. Never scan-and-fix that account.
- Confluence: 13 spaces; space admins are several users plus groups (no sole-admin case found).
- Service desks with offboarding-adjacent request types: HR (Employee offboarding), HAM (Return hardware), ITS/INV (Decommission laptop), FAC (Pick up Equipment).

## Real-world measurement (anonymous, public Jira sites)
Script: `research/scripts/public_jira_probe.py` (read-only, anonymous GET, ≥1.1 s/host, robots.txt honoured, 1,500-request cap, no personal data stored: accounts are salted hashes). 82 requests used so far. Raw in `research/raw/public-jira/` (gitignored).

| Instance | Projects | Lead account inactive | Issues assigned to inactive users (all statuses) |
|---|---|---|---|
| jira.atlassian.com | 56 | **22** | `inactiveUsers()` not available (Data Center) |
| jira.mongodb.org | 35 | 4 | 60,834 |
| jira.reactos.org | 7 | 1 | n/a |
| jira.mariadb.org | 11 | 0 | 7,707 |
| jira.whamcloud.com | 2 | 0 | 4,781 |
| jira.xwiki.org | 372 | 0 | 0 |
| issues.jenkins.io | 2 | 0 | n/a |
Snapshot 2026-12-20 23:15–23:20 UTC. Still to do: open-only issue counts (`AND resolution is EMPTY`), component leads (`isAssigneeTypeValid`), remaining instances, then `summarize`. Blocked or bot-walled hosts are in `_blocked.json` (do not retry them).

## Competing entries (names only so far)
From `codegeist-context/research/round3/_shared/entries.tsv`: **Baton** (knowledge-risk ranking before last day), **Context Passport** (handover passports for at-risk tickets, Rovo + MCP), **Handover Sentinel** (locks handover until every issue/page has an owner or a waiver), **Loose Ends** (closest: find what breaks, move it, keep the offboarding ticket open). Detailed comparison not done yet.

## Forge spike results (21 Dec 2026, app "Last Day" 318cbe77…, development, demo site)

All calls go through the development harness web trigger (`scripts/harness.sh`). "As app" means `asApp()`. "As X" means offline impersonation, `asUser(accountId)`.

| Capability | Result | Notes |
|---|---|---|
| Filter search by owner | ✅ as app | `GET /rest/api/3/filter/search?accountId=…&overrideSharePermissions=true&expand=owner,sharePermissions,subscriptions,favouritedCount,approximateLastUsed`. `sharedUsers.size` (22 on a project-shared filter) and `approximateLastUsed` give impact and usage signals. |
| Filter owner change | ✅ as app (204) | `PUT /rest/api/3/filter/{id}/owner {accountId}` |
| Check as the new owner | ✅ | `GET /rest/api/3/filter/{id}` as successor returns `isWritable: true` |
| Dashboard owner change | ✅ as app with `extendAdminPermissions: true` | `PUT /rest/api/3/dashboard/bulk/edit {action:"changeOwner", entityIds:[id], extendAdminPermissions:true, changeOwnerDetails:{newOwner, autofixName:true}}` → `entityErrors: {}`; read-back shows the new owner (21 Dec 05:59 UTC). Without the flag, both the app and the impersonated admin get "Only admin or owner of dashboard can change owner." (the API-token admin has ADMINISTER but not SYSTEM_ADMIN). No impersonation needed. |
| Project lead change | ✅ as app | `PUT /rest/api/3/project/{key} {leadAccountId}` |
| Component lead change | ✅ as app | `PUT /rest/api/3/component/{id} {leadAccountId}`. The response's `realAssignee` shows where new work will go. |
| Project role actor add | ✅ as app | `POST /rest/api/3/project/{key}/role/{id} {user:[…]}` |
| Successor assignable? | ✅ | `GET /rest/api/3/user/assignable/search?project=KEY&accountId=…` |
| Confluence page owner change | ✅ as app | v2 `PUT /wiki/api/v2/pages/{id}` with `ownerId` (body and version+1 required; version message "Ownership handover") |
| Check page as the new owner | ✅ | v2 `GET /pages/{id}/operations` as successor includes `update:page` |
| Confluence space admin | ✅ as app via space roles | Site is in `ROLES_TRANSITION` mode. `POST /wiki/api/v2/spaces/{id}/role-assignments [{principal:{principalType:USER,principalId}, roleId:<Admin>}]`. v1 `POST /space/{key}/permission` needs "read space" added first. `spaceOwnerId` exists but no API changes it. |
| Pending JSM approvals: detect | ⚠️ JQL approval functions return nothing | `approval = pendingBy(id)` and `approval = pending()` returned 0 rows even with LVG-1 pending (same as Loose Ends' log). **Works:** `cf[10003] in (id) AND statusCategory != Done` (Approvers field), then confirm with `GET /rest/servicedeskapi/request/{key}/approval`. |
| Pending JSM approvals: replace approver | ✅ as app | Editing Approvers (`customfield_10003`) during the approval step moves the pending approval to the new person (verified on LVG-1). |
| Assets | ✅ as app | `POST /jsm/assets/workspace/{ws}/v1/object/aql`. People record PPL-273 (Ryan Lee) gives manager "Mitch Davis" (attr 962) and status. `object HAVING outboundReferences(Key = "PPL-273")` finds laptops IEA-535/536 (Laptops.Owner → People), access policies and a product family. |
| Teamwork Graph | ✅ teams and members; ❌ Home goals/projects | `atlassianUserInTeams` and `atlassianTeamMembers` work when impersonating the admin. `atlassianUserGoalsAndProjects` returned 0 rows or "Permission checks are temporarily unavailable" for all 9 personas. The operation name must match `company_operation` (operation ≥ 4 characters). |
| Offline impersonation | ✅ reads; ✅ writes after propagation | `allowImpersonation` flags added after the first deploy took about 10 minutes to start working, even after a reinstall. Until then: `401 IMPERSONATED_USER_UNAUTHORIZED`. |
| Multi-product install | ✅ | `app.compatibility: {jira: {required: true}, confluence: {required: false}}`. Install Jira, then `forge install -p Confluence`. One installation id. |
| Web trigger | ✅, but ❌ Runs on Atlassian | `forge eligibility`: "App is using a webtrigger module that can egress data". Strip it from production. |
| Workflow | LVG "Employee offboarding" (company-managed, global scope) | "Mark as done" is transition 161 (In Progress → Done). A Forge validator can be added through `POST /rest/api/3/workflows/update` with `ruleKey: forge:expression-validator` and `parameters.key = ari:cloud:ecosystem::extension/{appId}/{environmentId}/static/{moduleKey}`. |

### Spike, part 2 (21 Dec 2026, 05:50–06:10 UTC, on the yog account)

| Capability | Result | Notes |
|---|---|---|
| Add our Done check to a workflow (no workflow editor) | ✅ as app | `GET /rest/api/3/workflows/capabilities?workflowId=…` lists our validator under `forgeRules` with `ruleKey: forge:expression-validator` and `id: ari:cloud:ecosystem::extension/{appId}/{environmentId}/static/handover-done-check`, so the app can find its own id at runtime. Read the workflow with `POST /rest/api/3/workflows?expand=workflows.usages,statuses.usages` (without the expand the statuses' `approvalConfiguration` is missing), append `{ruleKey, parameters:{key:<id>}}` to the transition's `validators`, check with `POST /rest/api/3/workflows/update/validation {payload}`, then `POST /rest/api/3/workflows/update`. The approval configuration on "Waiting for approval" was still intact afterwards. |
| Done check blocks and allows | ✅ | On LVG-2 ("Mark as done", 161): no `lastday.handover` property → 400 with "Last Day has not checked what this person owns yet…"; property `{open:2, message:"2 of Ryan Lee's things still need a new owner: …"}` → 400 with exactly that message; `{open:0}` → 204 and the request is Done. The expression returns the message string, which Jira shows as the error. |
| Offboarding workflow (HR template) | To Do → Start → **Waiting for approval** → Approved → In Review → Approved → In Progress → Mark as done → Done | The approval reads the **Approvers** field (`customfield_10003`), needs 100%, and **excludes the reporter**. The portal form does not ask for approvers, so an agent must fill the field or the request waits forever with an empty approver list. |
| Offboarding form | 8 required fields | Employee's name (summary, free text), last working day, resignation date, location, employment type (Full Time 10110 / Part Time 10111 / Contract 10112 / Casual 10113), job title, manager (multi-user picker), and **"What software or hardware does the employee have?"** (description, typed by hand). |
| Jira permission check for another user | ✅ as app | `POST /rest/api/3/permissions/check {accountId, projectPermissions:[{permissions:[…], projects:[id]}], globalPermissions:[…]}`. Mitch: BROWSE_PROJECTS and ASSIGNABLE_USER on LVG2, ADMINISTER_PROJECTS on none, global ADMINISTER yes. Verifies a new project admin or default assignee without impersonating them. |
| Confluence permission check for another user | needs `read:content.permission:confluence` | v1 `POST /wiki/rest/api/content/{id}/permission/check {subject:{type:user,identifier}, operation:update}` answered 401 "scope does not match" before the scope was added (added in 3.0.0; to re-test). |
| Boards | ✅ as app with `read:board-scope:jira-software`, `read:board-scope.admin:jira-software`, `read:project:jira` | `GET /rest/agile/1.0/board?projectKeyOrId=LVG2` → board 213; `GET /rest/agile/1.0/board/213/configuration` → its filter 10237 (shared with the project); `GET /rest/agile/1.0/board/filter/10237` → the boards a filter drives. There is no public API for board administrators. |
| Teamwork Graph page contributors and owners | ✅ as the impersonated admin | `confluencePageContributors(id: "ari:cloud:confluence:{cloudId}:page/{id}")` and `confluencePageOwners`. The user type is `AtlassianUser` with fields `id`, `accountId`, `name`, `email`. Edges can include a null node (an error with partial data), so read `data` even when `errors` is present. The owner reflects a change made a few minutes earlier (Mitch). |
| User events | none recorded yet | `dev:user-events` is empty: no user was created, changed or deactivated on the site since the trigger was deployed. |
