# DATA: what Last Day is grounded in

Last Day works on a customer's own Jira, Jira Service Management, Confluence and Assets data, read and changed inside Atlassian. It needs no outside dataset at runtime. The evidence behind the product comes from four kinds of real data, and the demo adds a small, labelled set of synthetic objects. Each source is below, with its licence or terms and exactly how we used it.

## 1. Real-world measurement: ownership that outlives the owner

| | |
|---|---|
| **What** | Project leads and open work items that still point at a deactivated account, on 7 public Jira trackers. |
| **Source** | The trackers' own public REST APIs, read anonymously: jira.atlassian.com, jira.mongodb.org, jira.whamcloud.com, jira.mariadb.org, jira.reactos.org, jira.xwiki.org, issues.jenkins.io. |
| **Terms** | Public pages that each site serves to anonymous visitors. GET only, robots.txt honoured, at least 1.1 s between requests per host, a hard cap of 1,500 requests (243 used), and a stop at the first 403/429 or bot check. Sites that answered with a bot check were blocked and never retried. |
| **What we kept** | Counts only. Each account is reduced to its `active` flag and a salted hash, used only to count distinct accounts. No names, e-mail addresses or issue text are stored. |
| **Result** | On Atlassian's own public Jira, **22 of 56 projects** (including Jira Cloud and Confluence Cloud) name a deactivated account as project lead. On MongoDB's, **472 open work items** sit with deactivated accounts, and three-quarters have not been touched for a year. |
| **Files** | Method and results: `research/GHOST-OWNERSHIP.md`. Scripts: `research/scripts/public_jira_probe.py`, `research/scripts/run_round2.sh`. Raw responses: `research/raw/public-jira/` (git-ignored). |
| **Limits** | These are public Data Center trackers, not company Cloud sites. Every public `*.atlassian.net` site we tried put up a bot check, so **we make no claim about Cloud sites or companies in general**. |

**Open datasets we considered.** We looked for an open dataset of Jira or Confluence ownership with account status. The closest is **The Public Jira Dataset** (Montgomery, Lüders and Maalej, MSR 2022; v7 published 23 June 2025, [doi:10.5281/zenodo.15719919](https://doi.org/10.5281/zenodo.15719919), CC BY 4.0). It is a 5.8 GB MongoDB dump of 16 public trackers crawled for the 2022 paper, and its user records are replaced by UUID4 masks. It cannot tell whether an owner's account is deactivated today, so we measured live instead. We did not download or use it. No dataset of filters, dashboards, subscriptions or Confluence page ownership exists publicly: those are only visible to a site's own admins.

## 2. Practitioner evidence: what breaks and how admins cope

| | |
|---|---|
| **What** | 56 verbatim quotes from 49 sources (Atlassian Community, Reddit r/jira and r/sysadmin, Atlassian KB articles) and 25 public Atlassian issues with their vote counts. |
| **Terms** | Short quotations for commentary, each with its URL and date. Vote counts read from jira.atlassian.com on 21 Dec 2026. |
| **Files** | `research/VOICES.md` (synthesis), `research/voices.csv` (one row per quote). Used in `USER.md`. |

## 3. Competitive landscape

`research/COMPETITION.md`: 14 Codegeist entries (Devpost pages, public repositories read with the GitHub CLI, demo videos), 18 Marketplace listings and Atlassian's native features. It is the basis for DECISIONS 6: we compete on timing and verification, not on inventory size.

## 4. The demo site's own data (real demo content, read-only)

The shared Forge demo site comes with Atlassian's demo data. Last Day reads it as a real customer site would:

- **Assets.** The "People" object type (134 records) with each person's manager, team and department, and "Laptops" (34) whose Owner points at a People record. The demo leaver's record (Ryan Lee, PPL-273) names his manager (Mitch Davis) and two laptops (Assets objects IEA-535 and IEA-536, named LAP-08-APP-8889 and LAP-09-APP-2813). Last Day uses these to suggest the manager and to answer the request form's question "What software or hardware does the employee have?".
- **People and teams.** Demo personas and their Atlassian teams, read through the Teamwork Graph.
- **Read-only scans of demo personas.** For example, Alana Grant owns 17 filters and 6 of the 9 dashboards and leads 12 projects and 62 components (`scripts/census.py`, `research/raw/census.json`). Last Day can scan anyone on the site without changing anything, which is how a judge can try it on their own demo site.

We never change demo-data objects we did not create (DECISIONS 4). The development build also refuses to hand over anything outside our own projects and space on this shared site (DECISIONS 15).

## 5. Synthetic demo objects (created by us, labelled)

So that a full handover can run without touching anyone else's work, the setup script creates a small, realistic set of things "owned" by the demo leaver, all inside our own containers:

| Container | What is in it | How it is labelled |
|---|---|---|
| Jira project **LVG** "People Ops (LVG)" | Atlassian's standard HR service management template, with its "Offboard an employee" request type. Demo offboarding requests are raised here. | The project is ours; its description says it holds demo data. |
| Jira project **LVG2** "Payments Platform (LVG2)" | Ryan Lee as project lead and default assignee, the only project admin, and lead of the "Card payments" component; shared filters, a board and a dashboard that Ryan owns; a request waiting for Ryan's approval. | Project and component descriptions say "Synthetic demo data created by Last Day's setup script". |
| Confluence space **LVG** "Payments runbooks (LVG)" | Runbook pages owned by Ryan, some co-edited by Cassi Owens; Ryan as the only space admin. | The space description says the same. |

Object names stay natural ("Payments triage", "Card payments runbook") so the screens read like a real site; the labels sit on the containers and in this file (DECISIONS 13). The objects are created as Ryan through Forge offline user impersonation, which only the development build can do (DECISIONS 8, 9). `scripts/demo_setup.py` creates them and `scripts/demo_reset.py` puts them back to the starting state.

## What the product itself reads and writes

At runtime Last Day only uses the customer's own site through Forge's product APIs (Jira, JSM, Confluence, Assets, Teamwork Graph). It keeps its plan in Forge storage and on the request itself. It calls no outside service and sends no data off Atlassian.
