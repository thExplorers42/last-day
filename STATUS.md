# STATUS: leaver-ghosts ("Last Day")

**Phase:** 1 of 8 (user research). Paused at a clean point on 2026-12-21 for the account move; resume on Claude-vik after 05:05 UTC.
**Blockers:** none.

## Where I am exactly
- Context fully rebuilt after the run-1 usage-limit stop. Verified API facts, demo-site facts and the partial real-world measurement are written down in `research/API-FINDINGS.md`. Read that first; no need to re-read the old thread.
- On the demo site I created only one thing: Jira project **LVG** "People Ops (LVG)" (JSM HR template, service desk 23, request type 407 "Offboard an employee"). Nothing else exists yet: no Forge app registered, no issues, no Confluence space.
- Repo: local git, first commit = research scaffolding. No app code yet.

## What works
- `scripts/site.sh` (REST helper; redacts host and email; gitignored) and `scripts/census.py` (read-only ownership census → `research/raw/census.json`).
- `research/scripts/public_jira_probe.py` (polite anonymous measurement of ghost ownership on public Jira sites; 82 of 1,500 requests used; partial results in API-FINDINGS.md).

## Next, in order
0. Read `apps/WATCH.md` (coordinator: I also look after one buddy thread).
1. Restart the two research tracks that died in run 1 (nothing of theirs is on disk), as background delegates, each writing its file as it goes:
   - **Voices** → `research/VOICES.md`: practitioner quotes with URLs on what breaks when an Atlassian Cloud user is deactivated (automation actor, filters/board filters, dashboards, project/component lead and default assignee, Confluence page/space ownership, JSM approvals, API tokens/integrations), Atlassian's documented deactivation behaviour, JAC suggestion ids with vote counts, how Jira admins offboard today (job ads, runbooks). Tip from round 3: Reddit search CLIs return junk; use the Arctic Shift archive, community.atlassian.com pages, the JAC REST API, a browser, HN.
   - **Competition** → `research/COMPETITION.md`: Devpost pages of Baton, Context Passport, Handover Sentinel, Loose Ends (what they detect, whether they fix, whether they gate the ticket, Rovo/MCP use), plus Marketplace apps that transfer filter/dashboard ownership or clean up after leavers.
2. Finish the public-Jira measurement myself (cheap, rate-limited): open-only counts (`assignee in inactiveUsers() AND resolution is EMPTY`), component leads with `isAssigneeTypeValid=false`, then `summarize` → `research/GHOST-OWNERSHIP.md`.
3. Technical spike (the main risk): register a minimal Forge app "Last Day", install on the demo site, and verify with `asApp()` from a function: filter search + owner change (on our own LVG filters only), dashboard owner change, project lead / component lead change, Confluence page owner change, Assets AQL from Forge, which Teamwork Graph curated queries return data (teams/members, page contributors, owned goals), `avi:jira:*:user` event payload, and whether a `jira:workflowValidator` can be attached to the LVG (JSM) workflow.
4. Write USER.md (from VOICES.md), DATA.md, JUDGING-PLAN.md, SPEC.md, then build.

## Product direction so far (to be confirmed in USER.md / SPEC.md)
- **Persona:** the Jira/Atlassian admin (often in IT ops) who works the HR offboarding ticket and today hunts through admin screens for what the leaver owns, or waits for complaints after switch-off.
- **Shift (who does the work, and when):** the app prepares the handover the moment the offboarding request arrives (from the request's employee and last-working-day fields), suggests successors from evidence (manager in Assets, other recent contributors on the same object, team members via Teamwork Graph), and **runs the handover on the last day**, re-scanning first so anything created during the notice period is included. A daily sweep catches leavers nobody announced (deactivated owners still holding shared things). The ticket cannot close while items remain (workflow validator on an issue property). Things Forge cannot see (automation rules, API tokens) are listed honestly as admin checks with links.
- **Rovo agent + MCP tools:** "Is it safe to switch Priya off?" / "What breaks if Priya leaves?" for admins in Rovo chat and for an IdP or IT agent before it deprovisions.
- **Category:** Apps for Business Teams (HR + IT offboarding in JSM), tentative. Bonus targets to decide in JUDGING-PLAN.md (Agents, MCP, Teamwork Graph all plausible).
- **Name:** "Last Day" (unused among ~1,390 entries). In-product wording stays plain: "Ownership handover".

_Last updated: 2026-12-21 (run 3, before account move)_
