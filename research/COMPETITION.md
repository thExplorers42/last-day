# Last Day competitive research

Reviewed 21 December 2026. Scope is the fourteen specified Codegeist entries, selected Marketplace alternatives and native Cloud controls. **Loose Ends already pitches and implements most of Last Day.** The key distinction to test is what actually happens at departure time.

## 1. Per-entry notes

Each title links to its Devpost submission. Unless marked as a source check, descriptions are the submitter’s claims. A video link identifies the demo, not evidence that every feature worked. Code checks are static reads of public default branches via GitHub CLI, with no installation or execution. Missing means no evidence in the material reviewed, never proof of absence. “Gate” means an enforceable workflow transition check, not a warning, progress bar, acceptance button or newly created ticket. “Home” means Atlassian goals/projects, distinct from Jira projects. An issue component used to rank people is not a component lead check. Unless listed, there is no evidence of other requested object classes, a JSM portal, a Forge LLM call, or an automatic final-day transfer.

### [Loose Ends](https://devpost.com/software/loose-ends-h83unt) · direct substitute

Find what a departure would break, explain and transfer it, verify the changes and refuse Done until ready.

- **What it reads.** The pitch says 24 surfaces. The [implementation ledger](https://github.com/vivramkrishna/looseends/blob/main/docs/SURFACES.md) separates collectors, engine rules, checklists and writes. [Jira collectors](https://github.com/vivramkrishna/looseends/blob/main/src/forge/collectors/jira.ts) cover owned filters, group subscriptions, other filters’ JQL references, visible owned dashboards, gadgets using filters, boards’ underlying filter IDs, project/component leads including default routing, open work and user pickers, sole role actors, direct permission grants, security/notification references and pending JSM approvals. Sole role membership is a proxy for losing admin coverage. Board dependency is distinct from board administration. Query caps include 500 boards, 50 projects for roles and the first 100 pending approvals. Coverage can be partial, denied or skipped.
- **Beyond Jira.** [Confluence](https://github.com/vivramkrishna/looseends/blob/main/src/forge/collectors/confluence.ts) includes owned pages, view/edit locks, personal-space runbooks, sole authorship, mentions, tasks, sole space administration, whiteboards and databases. Invisible pages remain a blind spot. Teams and [Assets user attributes](https://github.com/vivramkrishna/looseends/blob/main/src/forge/collectors/assets.ts) are evidence/reporting, not equipment recovery. **Home goals/projects are engine-only** (X2). Graph scopes exist but no verified collector. Automation is [export parsing](https://github.com/vivramkrishna/looseends/tree/main/src/engine/automation) for actor, assignments, notifications and references, with manual instructions and re-export verification. Board admins, tokens/integrations and on-call are checklist items.
- **What it changes.** Scores and explains risk, ranks eligible successors from role, work, filter, page and teammate signals. Bulk by project/space or pick individually, approve plan, dry-run, execute, read back, retry and undo while the leaver is active. [Adapters](https://github.com/vivramkrishna/looseends/tree/main/src/forge/executor) change filter/dashboard ownership, project/component leads, assignees and user fields, add role actors/permissions, change page owners/restrictions, create tasks. Boards are addressed via the filter. Space admin is manual then verified. [Approvals](https://github.com/vivramkrishna/looseends/blob/main/src/engine/findings/rules.ts) use an editable matching field if found, otherwise manual. The collector explicitly excludes JSM Approvers from ordinary custom-field search. No general approval delegation proven. Publishes a Confluence runbook. The [video description](https://youtu.be/IN_x4nMTcKE) says “moves everything” but the source and submission qualify that substantially.
- **When and gate.** [Configured Jira issue creation](https://github.com/vivramkrishna/looseends/blob/main/src/forge/offboarding.ts) matches project, issue type and user picker. It opens a confidential **unscanned** case. An admin initiates scanning. [Scheduled jobs](https://github.com/vivramkrishna/looseends/blob/main/src/forge/triggers.ts) purge old cases daily and sweep inactive filter/dashboard owners and project/component leads weekly. There is also a pre-departure continuity view. No scheduled day-of execution. A [workflow validator](https://github.com/vivramkrishna/looseends/blob/main/src/forge/validator.ts) checks linked ticket identity and stored verdict or admin override. The separate visibility condition uses a property. The validator trusts stored readiness, without a new site scan at transition. This blocks configured Jira transitions, not account deactivation itself. One-click gate setup is documented for the isolated demo workflow.
- **Technology and evidence.** [Source](https://github.com/vivramkrishna/looseends/tree/1439a558563bcb350f49944fce827251093ff18f) · [manifest](https://github.com/vivramkrishna/looseends/blob/main/manifest.yml). Jira admin console, Incoming global page, issue panel, read-only Rovo agent and `rovo:mcp` with the same three tools. Jira read/write/manage, board access, service request and CMDB reads, Confluence read/write and graph scopes. Three persisted Teamwork Graph queries per submission, REST for confirmation, deterministic engine without Forge LLM. [Judge guide](https://github.com/vivramkrishna/looseends/blob/main/docs/JUDGES.md) seeds real site objects and offers a simulated successor that skips writes. Authors report 30/30 planted problems and 48 verified changes. Their 544/544 result is synthetic. No independent reproduction.
- **Demo materials.** [Submission and description](https://youtu.be/IN_x4nMTcKE) · [judges](https://youtu.be/VxPEugdfaj0) · [feature tour](https://youtu.be/oInfJUa896k) · [architecture](https://youtu.be/vqsQG5DssNY) · [without the app](https://youtu.be/CyngFkKvd24) · [site](https://vivramkrishna.github.io/looseends/). The [production notes](https://github.com/vivramkrishna/looseends/blob/main/docs/submission/VIDEOS.md) identify recorded demo-site sequences and cards for MCP, tamper test and Rovo. I read the description and project materials, without reviewing videos frame by frame.

### [Handover](https://devpost.com/software/handover-gx9ko1) · bano1397

Inventory responsibilities by area and propose an auditable transfer or temporary cover with hand-back.

- **Scope and action.** Open assigned, reported and watched issues, completed work for history, pending JSM approvals, filters, dashboards, project/component leads and Confluence ownership/authorship/activity. Ranks three successors using shared items, activity, teams, leadership and workload. Approve changes as user. Only issue reassignment and filter ownership have transfer calls in [changes.ts](https://github.com/bano1397/handover/blob/main/src/scan/changes.ts). Other moves become manual tasks. Can write/update a Confluence transition plan. Return from leave requires approval too. No workflow gate, scheduled move or inactive sweep.
- **Source check.** [Repo](https://github.com/bano1397/handover/tree/14625ae4f5f2edb518eaf3773c2d1a9ff000c8e6) · [manifest](https://github.com/bano1397/handover/blob/main/manifest.yml) · [demo](https://youtu.be/IdKMtn9VaEs). Jira global Custom UI, queued scans, Rovo agent/skill, read MCP, Teamwork Graph same-team lookup with fallback, explicitly no Forge LLM. Impersonated Jira, service request, Confluence and graph reads, Jira work/page writes and storage. Live REST plus claimed free-site test. [Collectors](https://github.com/bano1397/handover/tree/main/src/collectors) request only the first 100 filters/dashboards each and trust the account filter. JSM defaults to three English status names, up to 200 candidates and approval detail checks. Invalid status JQL can yield an empty result. Page watchers explicitly unevaluated. No general dashboard transfer despite dashboard inventory.

### [Handover Hub](https://devpost.com/software/handover-hub)

Move a departing person’s Jira portfolio to colleagues with project experience and capacity.

- Claims confirmed one-click transfers of open issues (batches of 60), project and component leads, owned filters and dashboards, with progress, log and Markdown checklist. Runs as viewer. Before departure/leave. No gate. Scheduled start, auto-return, boards, automation rules, Confluence and Teamwork Graph are explicitly future work.
- Jira global UI Kit page, read-only Rovo assistant and three `rovo:mcp` actions. Claims Jira REST on a 24-project demo site with 2,447 open issues for one person. No independent write check. [Demo](https://youtu.be/g5Uln1V2V00) · [listing/install site](https://mertbatis.github.io/kronides-apps/handover-hub/). Linked [site folder](https://github.com/mertbatis/kronides-apps/tree/main/handover-hub) has landing/install files only. No app repo located.

### [Handover Map](https://devpost.com/software/handover-map)

Map Jira and Home responsibilities, transfer work and pages, then track each recipient.

- Open assigned issues, current/archived owned pages and co-editors, sole-member teams, Home goals/projects. Six Teamwork Graph queries plus JQL and page-list fallback, with reported caps of 300 work items and 2,000 pages. Authors say the dedicated Home ownership query failed on their site and they used the work query. Graph gaps and seeded Jira assignments are explicitly disclosed.
- One button reassigns issues and changes page owner, creates a parent and tasks per recipient. Teams/goals/projects are checklist work. Task closure can count those as done. Live recheck for issues/pages, retry and drift-aware undo. Last day is a task due date. No transition gate. Jira and Confluence global pages. Rovo, filters, dashboards and space roles are roadmap. No MCP shown. [Demo](https://youtu.be/ng_TtVOWc0g) · [linked gist](https://gist.github.com/khj1222/bdc6427b3f975eb9f9c66a90501c491c) contains setup and privacy only, despite Devpost’s GitHub label.

### [Handover Sentinel](https://devpost.com/software/handover-sentinel-zero-drop-jira-confluence-offboarding)

Require a confirmed recipient or countersigned waiver for every blocker and seal the outcome in Confluence.

- Single-owner Jira work, renewals, Confluence approval pages and knowledge gaps, including unanswered Rovo questions. No evidence of JSM approval objects or page-owner writes. Seeded real-site scenario has five issues, three approval pages and one knowledge gap. Teamwork Graph where available, JQL/CQL fallback.
- **Internal transfer lock only.** Optional receiver-only sign-off, freshness check (10 minutes), re-lock on new work, bulk Jira reassignment after confirmation, frozen receipt with tamper and live drift checks. Before departure, no departure job. Jira issue panel, Rovo agent with gap logging, three read-only MCP tools. [Demo](https://youtu.be/BtSAWWlv9MU). No public source linked.

### [Ripple](https://devpost.com/software/ripple-idmlsa)

Simulate how losing one or several people stalls work across projects.

- Open issues, dependency links, epics, due windows and prior resolution activity. Capacity-limited replacements or a hiring gap. Confirm bulk Jira reassignment with comments and undo. No gate. Simulates departures and dated absences, alerts on risky assignments, schedules weekly Confluence reports only.
- Jira global map, issue panel, dashboard gadget, Rovo Analyst, Confluence report. Real viewer-scoped Jira REST graph or read-only Halcyon Robotics sample. Dashboard and page are outputs. Teamwork Graph is roadmap. No MCP shown. [Demo](https://youtu.be/ffcGUt4mS38). No public source linked.

### [Bus Factor](https://devpost.com/software/focusbrief-ai)

Measure concentrated expertise and let a Rovo interviewer turn it into backup training.

- Twelve months of Jira activity by component, label or epic, manual away flag, related Confluence pages via Teamwork Graph. No lead or page-owner audit. Confirm creation of a new epic and assigned child tasks. No transfer of existing assets or transition gate. Daily scan and weekly privacy job, no scheduled handoff.
- [Repo](https://github.com/Alafedoyinsola/busfactor/tree/031d9aa3d625c9603d90c327e2919fe8ea3558fb) · [manifest](https://github.com/Alafedoyinsola/busfactor/blob/main/manifest.yml) · [demo](https://youtu.be/HkoTdPeqIkY). Jira project page, Rovo and MCP expose report, context and plan creation. Jira work read/write, user read, storage, privacy reporting, graph users/pages/issues. [Handover source](https://github.com/Alafedoyinsola/busfactor/blob/main/src/handover.js) creates issues and bulk tasks. Real REST, optional 51-issue seed.

### [Pull the Plug](https://devpost.com/software/pull-the-plug-lkt187)

Interview the only visible contributor and archive answers before moving selected issues.

- Team view is open Jira issues. Person drill covers Jira and Confluence activity, classifying sole, dominant and unverified evidence. Suggests from activity or offers assignable people and load where evidence is missing. No confirmed page-owner transfer. Separate confirmations for the Confluence record and selected sole-work Jira reassignments/comments. Tracks skipped questions as tasks. No ticket gate or timed execution.
- Rovo conversation with nine actions. No MCP or Teamwork Graph evidenced. Claims nine seeded issues and one page on a real site, with additional live development write tests. [Demo](https://youtu.be/s0WFleNy7P4). No public source linked.

### [Context Passport](https://devpost.com/software/context-passport-leave-no-ticket-behind)

Score unfinished issues for missing context, suggest a successor and save a handover record.

- Jira issue content, comments, staleness, missing documentation links and similar work. Preview and confirm Confluence publication with Jira comment or Markdown fallback. Authors report Confluence authorization trouble on the demo site. No demonstrated ownership move or workflow gate. On demand before handover.
- Global/project scan page, issue panel and generator, Passport Keeper Rovo agent/skill, three read MCP tools. No Teamwork Graph shown. Claims live deployment and optional sample issue creation. [Demo](https://youtu.be/AWMDkM6EY_0). No public source linked.

### [Relay](https://devpost.com/software/relay-handover-agent-for-jira)

Rescue open Jira issues when someone is marked away.

- Manually flagged absence or exit, open work, staleness, priority, past project/component resolution and collaborator signals. Ranked replacements, workload packet, one-click issue reassignment with comment or confirmed Rovo action. Issue-updated trigger, no timed transfer, inactive audit or workflow gate.
- [Demo and source link](https://youtu.be/29rT7MlTKg4) · [repo](https://github.com/receh0910/relay-codegeist-2026/tree/37e3354a8c0f75a8466e58957fbe2ce894fb0cb8) · [manifest](https://github.com/receh0910/relay-codegeist-2026/blob/main/manifest.yml). Jira global radar and issue panel, Rovo and four MCP actions. Storage, Jira work read/write, user read and graph team/user scopes. [Graph source](https://github.com/receh0910/relay-codegeist-2026/blob/main/src/services/twg.js) distinguishes a conditional connector lookup from its three-hop ranking built from Jira activity. Do not credit native three-hop Teamwork Graph traversal. Live Jira and MCP claimed, fake API tests.

### [Cover Radar](https://devpost.com/software/cover-radar)

Simulate leave coverage and post a reviewed briefing on the riskiest issue.

- First 300 visible open issues, dates, links, documentation gaps, workload and an assumed absence window. Backup impact is simulated. Only confirmed Jira comment posting, no reassignment, scheduling, monitoring or gate. The sample HR approver is scenario content.
- [Repo](https://github.com/islandwu16/cover-radar/tree/412a5240491c7933a0b3da5b80fea6499c9e5f6c) · [manifest](https://github.com/islandwu16/cover-radar/blob/main/manifest.yml) · [demo](https://youtu.be/wfo98MLcx00). Global page, issue panel, three Rovo actions. Jira work read/write and user read only. [Source](https://github.com/islandwu16/cover-radar/blob/main/src/index.js) shows search and comment paths. Auto-loaded 25-issue sample and live mode. No MCP, Teamwork Graph or Forge LLM.

### [Handover Guardian](https://devpost.com/software/handover-guardian)

Read-only readiness score and checklist for a Jira project.

- Open issues, unassigned/overdue/stale/blocked work, missing context and decision trail, concentration by assignee. Checklist only. A low readiness score has no workflow effect. On demand before handover, per-person simulation is future work.
- Rovo agent, skill and four MCP tools. Claims only Jira work read access, as-user JQL, a live six-issue OPS demo and local CLI demo. No separate UI, Teamwork Graph or source repo shown. [Demo](https://youtu.be/b8z0D_qQ5rg).

### [Baton](https://devpost.com/software/baton-rs4z0d)

Start a departure or leave case from Jira Automation, interview the leaver and publish a recipient-specific plan.

- Assigned/reported work, linked Bitbucket PRs, owned/created Confluence pages, teams and owned Home goals/projects. Ranks by collaboration, membership and workload. [Graph source](https://github.com/why-aditi/Baton/tree/main/app/src/graph) calls the goals/projects query and checks owner IDs locally, excluding archived and completed projects. Reads page relationships using a persisted query. Strong counterexample to claiming Home discovery as unique.
- User enters last day for risk scoring, or an Automation action starts the handover. **This is not an audit of automation actors.** Confirm owners and Jira reassignment, publish Confluence narrative with mentions, then re-read for changes. No Home/PR/page ownership writes found, no transition validator or timed execution. [Jira and Confluence adapter](https://github.com/why-aditi/Baton/blob/main/app/src/forge/atlassian.ts).
- [Demo description](https://youtu.be/Mz75xo6W-gU) links [repo](https://github.com/why-aditi/Baton/tree/9e7ccaa6ac1f5b8ffdc77200d72d14307c3d761c). [App manifest](https://github.com/why-aditi/Baton/blob/main/app/manifest.yml) has Jira global page, issue panel, Automation provider, Rovo with two skills, MCP and LLM. Graph reads across listed objects, Jira work read/write, user and space reads, page write and storage. Forge LLM for language with pseudonyms. Authors describe real calls with seeded Northwind Pay data. Repo also contains UI fixtures and a separate spike.

### [Handover · bus-factor radar and instant handover kit](https://devpost.com/software/handover-bus-factor-radar-and-instant-handover-kit)

Find Jira knowledge silos and publish a dated absence kit with backup tasks.

- Components as expertise areas, active issues, decisions in comments and relevant Confluence pages. **“Unowned” is a heuristic.** [Collector](https://github.com/seunghyeon1004/handover-codegeist/blob/master/src/engine/collect.js) parses account mentions from body paragraphs headed owner, maintainer, DRI or owned by. It does not establish native page ownership. Teamwork Graph cross-checks Jira assignment.
- Publish creates a Confluence kit and Jira follow-ups and records absence. Weekly report and pairing tasks, no underlying ownership transfer, validator or day-of job. Jira global and issue context, Rovo agent and six MCP actions. Authors say the demo used in-app action tests because chat was unavailable. Real REST paths and demo seed scripts.
- [Repo](https://github.com/seunghyeon1004/handover-codegeist/tree/ee7b2906405bbc8fff54522c7ed6bdef6e2a62c3) · [manifest](https://github.com/seunghyeon1004/handover-codegeist/blob/master/manifest.yml) · [demo](https://youtu.be/4RExDCLApl8). Storage, Jira work read/write, user read, Confluence page read/write, label and space reads, graph issue/user/page reads.

## 2. Comparison matrix

✓ means documented or present in source. — means no evidence found. MCP refers to app-exposed tools. Unless qualified, rows describe on-demand work before departure or leave. No entry demonstrated scheduled execution on the last day. No JSM customer portal surfaced. Only Loose Ends showed a Jira workflow validator or Assets references. No demonstrated hardware-return process among these entries.

| Entry | Object types detected | Fix | Gate | Timing | Rovo | MCP | Teamwork Graph |
|---|---|---|---|---|---|---|---|
| Loose Ends | Filters, dashboard gadgets, boards via filters, both leads, roles, grants, work, JSM approvals, automation export, pages/locks, space admins, teams, Assets | Approved bulk, verify, undo, manual exceptions | Jira validator + override | Ticket opens case, admin scans, weekly inactive sweep | ✓ | ✓ | ✓ |
| Handover gx9ko1 | Issues, approvals, filters, dashboards, both leads, pages | Approved issues + filters, plan | — | Before + approved hand-back | ✓ | ✓ | Team signal |
| Handover Hub | Issues, filters, dashboards, both leads | Confirmed all five | — | Before | ✓ | ✓ | Roadmap |
| Handover Map | Issues, owned pages, teams, Home goals/projects | Bulk issues/pages, tasks, undo | — | Last-day due date | Roadmap | — | ✓ |
| Sentinel | Issues, Confluence approvals, knowledge gaps | Jira bulk + receipt | Internal transfer only | Before, recheck | ✓ | ✓ | Fallback |
| Ripple | Issues, blockers, epics, project impact | Bulk, comments, undo | — | Absence windows, weekly reports | ✓ | — | Jira-derived only |
| Bus Factor | Issue history by area, related docs | Epic and training tasks | — | Daily scan | ✓ | ✓ | ✓ |
| Pull the Plug | Jira and page activity | Confirm page then selected issues | — | Before | ✓ | — | — |
| Context Passport | Unfinished issues, links, comments | Publish or comment | — | Before | ✓ | ✓ | — |
| Relay | Away assignees’ open work | Issue + comment | — | Away flag | ✓ | ✓ | Conditional connector |
| Cover Radar | Open issues, blockers, due dates | Comment only | — | Simulated window | ✓ | — | — |
| Handover Guardian | Project issues, context gaps | Read-only pack | — | Before | ✓ | ✓ | — |
| Baton | Issues, PRs, pages, teams, Home goals/projects | Confirm issues, publish, recheck | — | Automation start, last-day input | ✓ | ✓ | ✓ |
| Handover kit | Issue history, component silos, page body markers | Publish + follow-up tasks | — | Dated leave, weekly report | ✓ | ✓ | Assignment check |


## 3. Marketplace incumbents and native features

### Marketplace

Direct listing snapshot. Coverage is vendor-described. Figures are displayed installs and rating out of 5 (review count), potentially across editions. “—” means no install total shown, not zero. NR means no reviews shown. Trial indicates a trial offer, not a free plan. The overview pages reviewed did not display numeric subscription prices. DC = Data Center. A vendor listing multiple hosts may offer different features on each.

| App and vendor | Hosting | Relevant coverage and limits | Installs · rating · price signal |
|---|---|---|---|
| [TeamBit Steward](https://marketplace.atlassian.com/apps/1213107504/teambit-steward) · TeamBit | Cloud | **Closest scheduling incumbent.** Jira/Confluence risk scan, work, filters, leads, watches, project admin roles, space admins. Bulk fixes, 180-day log, scheduled scans and unattended handover as a designated admin on a chosen date. Directs users to Confluence for page/space fixes. | 2 · 5 (1) · trial |
| [Successor](https://marketplace.atlassian.com/apps/1237194117/successor-offboarding-ownership-transfer-for-jira) · Rigel Apps | Cloud | Claims 15 Jira areas including private filters, board filters and pre-suspension board admins. Before/after scan, single approval, read-back, manual checklist and CSV. Approval risk is mentioned, actual JSM reassignment unclear. | — · NR · trial |
| [Handover: Offboarding & Task Reassignment](https://marketplace.atlassian.com/apps/3785058445/handover-offboarding-task-reassignment-for-jira) · LineXa Consulting | Cloud | Pre/post inventory. Silent bulk issues, user fields, filters, dashboards, leads, release drivers, roles, watchers, request participants, suggested successor and retries. Daily detection opens a Jira ticket and later closes it. No demonstrated validator on an existing HR request. | 2 · NR · trial |
| [Offboarding Map](https://marketplace.atlassian.com/apps/149495416/offboarding-map-for-jira) · Quietfail Apps | Cloud | Pre-deactivation Jira leads/roles, filters and dashboards plus Confluence sole admins and restricted pages in one scan. No writes established. | — · NR · trial |
| [Leaver Guard](https://marketplace.atlassian.com/apps/3575649846/leaver-guard-for-jira) · NoeApps | Cloud | Planned and inactive users, open assignments, both leads, visible filters/dashboards. Per-item confirmation and read-back, weekly reports only. | — · NR · trial |
| [Offboarding Transfer Utility](https://marketplace.atlassian.com/apps/2676798432/offboarding-transfer-utility) · Abenezer Anglo | Cloud | Selected issue, filter, dashboard, project lead and component lead transfers, confirmation and 180-day admin audit. | — · NR · trial |
| [Seatwise](https://marketplace.atlassian.com/apps/417237412/seatwise-inactive-user-management-licenses-for-jira) · Unitlane Apps | Cloud | Reclaims group-based seats, transfers filters, dashboards, work, Jira space/component leads and marks readiness for deletion. | 1 · NR · trial |
| [Leaver Cleanup & Owner Reassignment](https://marketplace.atlassian.com/apps/1482306864) · Wayflare | Cloud | Departed owners’ issues, filters and both lead roles. Validated replacement, dry run, retry and CSV. | — · NR · trial |
| [Orphaned-Owner Cleanup](https://marketplace.atlassian.com/apps/2038592087/orphaned-owner-cleanup) · Katabarwa Labs | Cloud | Daily post-deactivation reports by owner for filters, dashboards, issues and project leads. CSV and coverage limits. No transfer demonstrated. | — · NR · trial |
| [ExtendKit](https://marketplace.atlassian.com/apps/4255751467/extendkit-for-jira) · BlackLogic | Cloud | References across workflows, schemes, queues, board quick filters, filters and dashboards. Transfers filter/dashboard ownership. | 14 · NR · trial |
| [Smart Filter Manager](https://marketplace.atlassian.com/apps/1235183) · TechLead | Cloud | Audit invalid, duplicate or orphaned JQL filters and bulk transfer/delete. | 10 · NR · trial |
| [Filter & Dashboard Manager](https://marketplace.atlassian.com/apps/1216249/filter-dashboard-manager-for-jira?hosting=datacenter) · votazz | DC | Shared/private dashboards, filter dependencies, dashboard owner changes, bulk filter owner edits. | 79 · 4.8 (13) · 30-day trial |
| [Admin Toolbox](https://marketplace.atlassian.com/apps/1214246) · Decadis AG | Cloud, DC | Cloud workflow copying. [DC edition](https://marketplace.atlassian.com/apps/1214246/admin-toolbox-for-jira?hosting=datacenter) offers bulk users, roles and components across projects. Adjacent admin utility. | 639 · 5 (53) · Cloud free, DC 30-day trial |
| [User Management and License Optimizer](https://marketplace.atlassian.com/apps/1211109/user-deactivator-jira?hosting=datacenter) · resolution Reichert Network Solutions GmbH | Cloud, DC | DC listing filters accounts by activity, groups and access for deactivation and license cleanup. | 315 · 4.4 (9) · DC 30-day trial |
| [User Management & Auto-deactivation](https://marketplace.atlassian.com/apps/1224360/mo-bulk-user-management-for-jira?hosting=datacenter) · miniOrange | Cloud, DC | DC listing covers timed inactivity deactivation, bulk account changes and access cleanup. | 220 · 5 (8) · DC 30-day trial |
| [User Management for Jira](https://marketplace.atlassian.com/apps/1215285/user-management-for-jira?hosting=cloud) · TechTime Initiative Group Limited | Cloud, DC | Cloud bulk suspension, group changes and scheduled employee/contractor access rules. | 766 · 4.8 (25) · trial |
| [Page Owner Manager](https://marketplace.atlassian.com/apps/1085075827/page-owner-manager-for-confluence) · Aptify Tech | Cloud | Site-wide deactivated/deleted/unlicensed Confluence owner search, preview, bulk page transfer, per-page results and CSV. | 2 · NR · trial |
| [Space Content Manager](https://marketplace.atlassian.com/apps/1226657/space-content-manager-for-confluence-bulk-edit-pages) · Easy Apps | Cloud | Find inactive or unknown page owners and change them across spaces in bulk, plus broader content maintenance. | 185 · 4.7 (8) · trial |

### Native Atlassian Cloud

- **Jira administration.** Admins can change ownership of [shared filters](https://support.atlassian.com/jira-cloud-administration/docs/manage-shared-filters/) and [dashboards](https://support.atlassian.com/jira-cloud-administration/docs/manage-shared-dashboards/). Atlassian’s [user transfer guide](https://support.atlassian.com/jira/kb/transfer-user-data-to-another-user-including-assigned-issue/) also covers bulk issue edits, reporters and watchers. [Board administrators](https://support.atlassian.com/jira-software-cloud/docs/configure-a-company-managed-board/) are separately editable. Changing the board’s filter owner alone does not demonstrate who can administer the board. A named inactive owner alone is insufficient proof that every dependent view stops working.
- **Automation.** The [Transfer User guide](https://support.atlassian.com/cloud-automation/docs/transfer-jira-automation-rules-from-one-user-to-another/) documents a global admin preview and replacement across flows, including actors, owners and user-picker references. **Connection owners are excluded.** The [actor versus owner KB](https://support.atlassian.com/automation/kb/automation-rule-actor-vs-automation-rule-owner/) distinguishes execution permissions from error notifications but conflicts on bulk actor editing. Prefer the specific transfer guide and verify on the target tenant. This describes native UI capability, with no conclusion about Forge API support.
- **Confluence.** [Individual change owner](https://support.atlassian.com/confluence-cloud/docs/transfer-ownership-of-your-content-item/) covers pages, live docs, whiteboards, databases and more, excluding space overview pages and blogs. [Content Manager](https://support.atlassian.com/confluence-cloud/docs/manage-your-content-tree) on Premium/Enterprise offers space admins deactivated-owner filtering and bulk owner changes.
- **JSM.** The [JQL guide](https://support.atlassian.com/jira-service-management-cloud/docs/jql-functions/) distinguishes `pendingApprovalBy(user)` from general approver history. [Agents can edit approvers](https://support.atlassian.com/jira-service-management-cloud/docs/what-are-the-differences-in-classic-and-next-gen-approvals/) during a company-managed approval step. Approval configuration varies by project type.
- **Atlassian Administration.** [Managed account deactivation](https://support.atlassian.com/user-management/docs/deactivate-a-managed-account/) documents Directory → Users, immediate access loss across organizations, the deactivated label, a user email and an admin email for linked Opsgenie deactivation. Identity-provider managed users should be handled there. The article says to follow prompts. It does **not document** a per-object ownership warning or transfer gate. No signed-in deactivation dialog was inspected, so whether extra warnings appear remains unknown.


## 4. Gaps we can own

These are opportunities inferred from the reviewed evidence. No market-wide exclusivity or working Last Day feature is implied.

1. **Start the actual work at intake.** Bind the JSM request to a confirmed account ID, last working day and responsible manager. Scan and prepare a reviewable plan when the request arrives. Loose Ends creates an unscanned case. Baton can start a handover from Automation. Show what is ready before anyone opens an admin console. Never act on a matching display name alone.
2. **Execute the approved plan on the current HR date.** Demonstrate a postponed or canceled departure, lost successor eligibility and a retry without duplicate writes. TeamBit already offers scheduled transfers. The distinction is keeping the plan synchronized with the existing request and requiring fresh approval if the scope changes.
3. **Prove readiness at closure.** Bind the workflow decision to recent evidence, invalidate it when new dependencies appear and show a late blocker reopening the original case. Loose Ends validates a stored verdict. Sentinel rechecks before transfer inside its app. Combine those strengths on the actual JSM transition, with explicit treatment for denied, partial or stale reads. A Jira gate cannot stop an independent identity-provider deactivation.
4. **Resolve a real pending approval.** Show a multi-approver request where the leaver has already voted versus one genuinely waiting on them. Confirm replacement or guide the agent, then re-read the pending step. Loose Ends’ [verification log](https://github.com/vivramkrishna/looseends/blob/main/docs/VERIFY-LOG.md) records a successful query returning zero J14 items. Handover depends on status names. Demonstrate a positive case and a negative control using [pendingApprovalBy](https://support.atlassian.com/jira-service-management-cloud/docs/jql-functions/).
5. **Verify that the replacement can do the job.** For a real board/filter chain, test effective access for the recipient and continued visibility for the intended audience where permitted. For default leads, prove routing with a test work item. For automation, separate actor, owner and connection ownership and require evidence for unresolved credentials. Native bulk transfer misses connections. [Automation REST](https://developer.atlassian.com/cloud/automation/rest/api-group-rule-management/) excludes Forge from rule listing/search. Use supported evidence and mark inaccessible checks unknown. An export alone matches Loose Ends.

**Already common or directly matched.** An inventory, “what breaks” score, graph-based suggestions, filter-to-board linkage, both default leads, sole-role warnings, page ownership, dry run, read-back, undo, audit log, runbook, inactive sweep, Rovo/MCP and a closure validator all have precedent. Home inventory also appears in Baton and Handover Map. Detecting Assets user attributes is already in Loose Ends. Standalone scheduling is already sold. The strongest demo would follow one real HR request from creation through a changed departure date, a newly discovered blocker, verified repair and successful closure.

