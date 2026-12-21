# Ghost ownership on real Jira sites (measured, not assumed)

"Ghost ownership" here means a project lead or an open work item that still points at an account Jira reports as deactivated (`active: false`).

- **Measured:** 20–21 Dec 2026 (UTC), anonymous and read-only.
- **Script:** `research/scripts/public_jira_probe.py`, driven by `research/scripts/run_round2.sh`. It uses GET only, sends no auth or cookies, and waits at least 1.1 s between requests to each host. It follows robots.txt, has a hard cap of 1,500 requests (243 used) and stops for good at the first 403/429 or bot check.
- **Privacy:** no personal data is stored. Each account is reduced to `active` plus a salted hash, used only to count distinct accounts.
- **Raw output:** `research/raw/public-jira/` (git-ignored). The summary is `summary.csv` in the same folder.

## Results

| Site (public tracker) | Jira | Projects whose lead is deactivated | Open assigned work items held by deactivated accounts | Those not updated for a year |
|---|---|---|---|---|
| jira.atlassian.com (Atlassian's own) | DC 10.3 | **22 of 56 (39%)**, 16 distinct accounts | not measurable (`inactiveUsers()` not available) | – |
| jira.mongodb.org | DC 11.3 | **4 of 35**. One deactivated account still leads 3 projects (PHPC, PHPLIB, PHPORM) | **472 of 8,643 (5.5%)** | 76.9%; median 803 days since last update (all 200 sampled) |
| jira.whamcloud.com (Lustre) | DC 11.3 | 0 of 2 | **168 of 4,109 (4.1%)** | 95.8%; median 2,338 days |
| jira.mariadb.org | DC 8.20 | 0 of 11 | 11 of 9,039 (0.1%) | 90.9%; median 2,166 days |
| jira.reactos.org | DC 9.4 | 1 of 7 (ARWINSS). Its default assignee is still **the project lead** | not measurable | – |
| jira.xwiki.org | DC 9.3 | 0 of 372 | 0 of 1,744 | – |
| issues.jenkins.io | DC 11.3 | 0 of 2 | not measurable | – |

The 22 Atlassian projects include Jira Platform Cloud (JRACLOUD), Confluence Cloud (CONFCLOUD), Jira Service Management Cloud (JSDCLOUD), Jira Cloud (JSWCLOUD), Jira Data Center (JRASERVER), Trello, Compass and Jira Product Discovery. There are 16 distinct deactivated accounts across those 22 projects. One of them still leads 3 projects (Atlassian Ecosystem, Atlassian Marketplace and Commerce), and four others lead 2 each. All 22 have default assignee "Unassigned", so on that site nothing fails at issue creation. It shows how normal it is for ownership to outlive the owner, even at Atlassian.

## What this does and does not show

- **These are public open-source and vendor trackers on Data Center, not company Cloud sites.** Every public `*.atlassian.net` site we tried answered with a bot check to anonymous requests, so we have **no public measurement of Cloud sites**. We blocked those hosts and did not retry: sakaiproject, ecosystem, hibernate, sonarsource, perconadev, qt-project, redhat, moodle, openmrs, opennms, liferay, dhis2, lf-onap and couchbase. bugs.openjdk.org answered 403, and jira.hl7.org asked for human verification.
- **Component leads:** these could not be measured. The paged component endpoint answers anonymously without lead data. The per-project endpoint (MariaDB) returned `isAssigneeTypeValid: false` for 339 of 341 components, which looks like an artefact of anonymous access rather than a real fault, so we do not use it.
- **Open work held by deactivated accounts is a real but different problem** (work in progress, not configuration). It matters for the product because those items sit untouched for years (median 803 to 2,338 days).
- **Missing measures:** filters, dashboards, filter subscriptions, automation rules and space permissions cannot be seen anonymously on any site. For those we rely on documented behaviour and practitioner reports (`research/VOICES.md`) and on our own demo-site census.

## The demo site (synthetic, for contrast)

The shared Codegeist demo site has 63 "Former user" accounts and 5 open work items assigned to deleted accounts (ITO-9626 to ITO-9629, EO-7). One demo persona owns 17 filters, 6 of the 9 dashboards and leads 12 projects and 62 components. Most boards are backed by that persona's filters. Source: `scripts/census.py`, run 21 Dec 2026; details are in `API-FINDINGS.md`.

## How to use these numbers

- Safe to say: "On Atlassian's own public Jira, 22 of 56 projects, including Jira Cloud and Confluence Cloud, still name a deactivated account as project lead (measured 21 Dec 2026)."
- Safe to say: "On MongoDB's public Jira, 472 open work items sit with deactivated accounts; three-quarters have not been touched in a year."
- Not safe to say: any percentage for "companies" or "Cloud sites". We did not measure those.
